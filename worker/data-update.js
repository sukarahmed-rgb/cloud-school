// Update handler for the data API.

import { canWrite } from './permissions.js';
import { stripMetaFields } from './limits.js';
import { readJsonObject } from './http.js';
import { extractTypedFields, rowToItem, snakeToCamel } from './db-mapping.js';
import { recordAllowed } from './access-policy.js';
import { assertLessonLink } from './data-domain.js';
import {
  invalidGrade,
  invalidPublicationStatus,
  restrictStudentFields,
  withoutScopeKeys,
} from './data-fields.js';

const SCOPE_COLUMNS = ['created_by', 'student_id', 'class_id', 'assignment_id'];

/** Validate and shape the incoming body. */
function prepareBody(ctx, body) {
  const { collection, perms, role, respond } = ctx;
  const safeBody = stripMetaFields(body);
  if (invalidPublicationStatus(collection, safeBody)) {
    return { response: respond({ error: 'Invalid publication status' }, 400) };
  }
  return { body: restrictStudentFields(perms, role, collection, safeBody) };
}

/** Load the row and refuse the write when the session may not touch it. */
async function loadWritable(ctx) {
  const { env, session, collection, table, id, respond } = ctx;
  const existing = await env.DB.prepare(`SELECT * FROM ${table} WHERE id = ?`).bind(id).first();
  if (!existing) {
    return { response: respond({ error: 'Item not found' }, 404) };
  }
  const allowed =
    canWrite(session, collection, existing) &&
    (await recordAllowed(env, session, collection, existing));
  if (!allowed) {
    return { response: respond({ error: 'Forbidden' }, 403) };
  }
  if (session.role === 'student' && existing.status === 'graded') {
    return {
      response: respond(
        { error: 'Graded submissions cannot be edited. Submit a new answer if permitted.' },
        409,
      ),
    };
  }
  return { existing };
}

/** Merge the edit into the stored data without letting it move the record. */
function mergeBody(ctx, existing, safeBody) {
  let existingData;
  try {
    existingData = JSON.parse(existing.data || '{}');
  } catch (_e) {
    existingData = {};
  }
  const body = ctx.session.role === 'admin' ? safeBody : withoutScopeKeys(safeBody);
  const merged = { ...existingData, ...body };
  // An ordinary edit must not reinterpret legacy JSON as new typed scope.
  for (const column of SCOPE_COLUMNS) {
    if (Object.prototype.hasOwnProperty.call(existing, column)) {
      merged[column] = existing[column];
      merged[snakeToCamel(column)] = existing[column];
    }
  }
  return merged;
}

async function persist(ctx, merged) {
  const { env, table, id } = ctx;
  const setClauses = ['data = ?', 'updated_at = ?'];
  const params = [JSON.stringify(merged), new Date().toISOString()];
  for (const [column, value] of Object.entries(extractTypedFields(table, merged))) {
    setClauses.push(`${column} = ?`);
    params.push(value);
  }
  params.push(id);
  await env.DB.prepare(`UPDATE ${table} SET ${setClauses.join(', ')} WHERE id = ?`)
    .bind(...params)
    .run();
  return env.DB.prepare(`SELECT * FROM ${table} WHERE id = ?`).bind(id).first();
}

/** An assignment may only point at a lesson from its own class. */
async function applyLessonRule(ctx, existing, merged) {
  if (ctx.collection !== 'assignments' || !merged.lessonId) {
    return null;
  }
  return assertLessonLink(ctx.env, ctx.session, existing.class_id, merged.lessonId, ctx.respond);
}

export async function handleUpdate(ctx) {
  const { request, collection, role, respond } = ctx;
  const parsed = await readJsonObject(request, respond);
  if (parsed.response) {
    return parsed.response;
  }
  const prepared = prepareBody(ctx, parsed.body);
  if (prepared.response) {
    return prepared.response;
  }
  const loaded = await loadWritable(ctx);
  if (loaded.response) {
    return loaded.response;
  }
  if (invalidGrade(collection, role, prepared.body)) {
    return respond({ error: 'Grade must be between 0 and 100' }, 400);
  }
  const merged = mergeBody(ctx, loaded.existing, prepared.body);
  const refused = await applyLessonRule(ctx, loaded.existing, merged);
  if (refused) {
    return refused;
  }
  const updated = await persist(ctx, merged);
  return respond(rowToItem(updated));
}
