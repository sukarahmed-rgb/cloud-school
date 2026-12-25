// Create handler for the data API.

import { canCreate } from './permissions.js';
import { stripMetaFields } from './limits.js';
import { readJsonObject } from './http.js';
import { generateId, mutationId } from './ids.js';
import { extractTypedFields, rowToItem } from './db-mapping.js';
import { applyCreateDomain } from './data-domain.js';
import {
  invalidPublicationStatus,
  isOwnOnlyWriter,
  restrictStudentFields,
} from './data-fields.js';

/** Validate and shape the body before any domain check runs. */
function prepareBody(ctx, body) {
  const { collection, perms, role, respond } = ctx;
  let safeBody = stripMetaFields(body);
  if (invalidPublicationStatus(collection, safeBody)) {
    return { response: respond({ error: 'Invalid publication status' }, 400) };
  }
  safeBody = restrictStudentFields(perms, role, collection, safeBody);
  if (isOwnOnlyWriter(perms, role)) {
    if (collection === 'submissions') {
      safeBody.assignment_id =
        safeBody.assignmentId || safeBody.assignment_id || safeBody.quizId || '';
    }
    safeBody.student_id = ctx.session.userId;
    safeBody.created_by = ctx.session.userId;
  }
  return { body: safeBody };
}

/**
 * The row id: a client retry id makes the write idempotent, and a replay of an
 * id that already exists returns the stored row instead of creating a second.
 */
async function resolveCreateId(ctx, mutation) {
  const { env, session, collection, table, respond } = ctx;
  if (mutation === undefined) {
    return { newId: generateId() };
  }
  if (typeof mutation !== 'string' || !/^[a-zA-Z0-9-]{8,120}$/.test(mutation)) {
    return { response: respond({ error: 'Invalid retry identifier' }, 400) };
  }
  const newId = await mutationId(session.userId, collection, mutation);
  const replay = await env.DB.prepare(`SELECT * FROM ${table} WHERE id=?`).bind(newId).first();
  if (!replay) {
    return { newId };
  }
  if (replay.created_by !== session.userId) {
    return { response: respond({ error: 'Forbidden' }, 403) };
  }
  return { response: respond(rowToItem(replay), 200) };
}

/** Insert the row with its typed columns and return the stored record. */
async function insertItem(ctx, newId, safeBody) {
  const { env, session, table, respond } = ctx;
  const { total } = await env.DB.prepare(`SELECT COUNT(*) as total FROM ${table}`).first();
  if (total >= ctx.maxItems) {
    return { response: respond({ error: 'Collection size limit exceeded' }, 413) };
  }
  const now = new Date().toISOString();
  const columns = ['id', 'data', 'created_by', 'created_at', 'updated_at'];
  const values = [newId, JSON.stringify(safeBody), session.userId, now, now];
  for (const [column, value] of Object.entries(extractTypedFields(table, safeBody))) {
    columns.push(column);
    values.push(value);
  }
  const placeholders = columns.map(() => '?');
  await env.DB.prepare(
    `INSERT OR IGNORE INTO ${table} (${columns.join(', ')}) VALUES (${placeholders.join(', ')})`,
  )
    .bind(...values)
    .run();
  const created = await env.DB.prepare(`SELECT * FROM ${table} WHERE id = ?`).bind(newId).first();
  return { row: created };
}

export async function handleCreate(ctx) {
  const { request, session, collection, respond } = ctx;
  if (!canCreate(session, collection)) {
    return respond({ error: 'Forbidden' }, 403);
  }
  const parsed = await readJsonObject(request, respond);
  if (parsed.response) {
    return parsed.response;
  }
  const prepared = prepareBody(ctx, parsed.body);
  if (prepared.response) {
    return prepared.response;
  }
  const domain = await applyCreateDomain(ctx, prepared.body);
  if (domain.response) {
    return domain.response;
  }
  const id = await resolveCreateId(ctx, parsed.body.clientMutationId);
  if (id.response) {
    return id.response;
  }
  const saved = await insertItem(ctx, id.newId, domain.body);
  if (saved.response) {
    return saved.response;
  }
  return respond(rowToItem(saved.row), 201);
}
