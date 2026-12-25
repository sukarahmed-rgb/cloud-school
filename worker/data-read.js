// Read side of the data API: the role-scoped list query and the two readers.

import { canRead } from './permissions.js';
import { recordAllowed } from './access-policy.js';
import { scopeFilter } from './scope.js';
import { rowToItem, rowsToItems } from './db-mapping.js';

const PUBLISHED_ONLY =
  "CASE WHEN json_valid(data) THEN COALESCE(json_extract(data, '$.publicationStatus'), 'published') != 'draft' ELSE 0 END";

/** Newest first, 100 per page by default, never more than 200. */
export function pagination(url) {
  let limit = parseInt(url.searchParams.get('limit') || '', 10);
  if (!Number.isFinite(limit) || limit <= 0) {
    limit = 100;
  }
  let offset = parseInt(url.searchParams.get('offset') || '', 10);
  if (!Number.isFinite(offset) || offset < 0) {
    offset = 0;
  }
  return { limit: Math.min(limit, 200), offset };
}

/** Whether draft content must be hidden from this role on this collection. */
export function hidesDrafts(role, collection) {
  return (
    ['student', 'parent'].includes(role) && ['curriculum_modules', 'assignments'].includes(collection)
  );
}

/** Build the role-scoped list query. Values are bound, never interpolated. */
export function buildListQuery(ctx) {
  const { session, collection, role, table, url } = ctx;
  const params = [];
  const conditions = [];
  const scope = scopeFilter(session, collection);
  conditions.push(scope.sql);
  params.push(...scope.args);
  if (hidesDrafts(role, collection)) {
    conditions.push(PUBLISHED_ONLY);
  }
  const { limit, offset } = pagination(url);
  const sql = `SELECT * FROM ${table} WHERE ${conditions.join(' AND ')} ORDER BY created_at DESC LIMIT ? OFFSET ?`;
  params.push(limit, offset);
  return { sql, params };
}

/** Draft filtering the SQL cannot express (rows stored without valid JSON). */
function applyRoleView(ctx, items) {
  const { role, collection } = ctx;
  let view = items;
  if (hidesDrafts(role, collection)) {
    view = view.filter((item) => item.publicationStatus !== 'draft');
  }
  if (collection === 'assignments' && ['student', 'parent'].includes(role)) {
    for (const item of view) {
      delete item.correct;
      delete item.ideal;
    }
  }
  return view;
}

export async function handleList(ctx) {
  const { env, session, collection, respond } = ctx;
  if (!canRead(session, collection)) {
    return respond({ error: 'Forbidden' }, 403);
  }
  const { sql, params } = buildListQuery(ctx);
  const { results } = await env.DB.prepare(sql)
    .bind(...params)
    .all();
  return respond(applyRoleView(ctx, rowsToItems(results)));
}

export async function handleGetOne(ctx) {
  const { env, session, collection, table, id, respond } = ctx;
  if (!canRead(session, collection)) {
    return respond({ error: 'Forbidden' }, 403);
  }
  const row = await env.DB.prepare(`SELECT * FROM ${table} WHERE id = ?`).bind(id).first();
  if (!row) {
    return respond({ error: 'Item not found' }, 404);
  }
  const item = rowToItem(row);
  const allowed = canRead(session, collection) && (await recordAllowed(env, session, collection, row));
  if (!allowed) {
    return respond({ error: 'Forbidden' }, 403);
  }
  if (collection === 'assignments' && ['student', 'parent'].includes(ctx.role)) {
    delete item.correct;
    delete item.ideal;
  }
  return respond(item);
}
