// /api/admin/* — the Gemini key and the legacy KV-to-D1 import.

import { readJsonObject } from './http.js';
import { stripMetaFields } from './limits.js';
import { extractTypedFields } from './db-mapping.js';

const LEGACY_COLLECTIONS = [
  'users',
  'curriculum_modules',
  'assignments',
  'submissions',
  'notifications',
  'exam_results',
];

/** Admin-only guard shared by every route in this module. */
async function requireAdmin(respond, requireAuth, message) {
  const session = await requireAuth();
  if (!session) {
    return { response: respond({ error: 'Not authenticated' }, 401) };
  }
  if (session.role !== 'admin') {
    return { response: respond({ error: message }, 403) };
  }
  return { session };
}

async function handleGeminiKeyGet(env, respond, requireAuth) {
  const session = await requireAuth();
  if (!session) {
    return respond({ error: 'Not authenticated' }, 401);
  }
  const configured = !!(env.GEMINI_API_KEY || (await env.CONFIG.get('gemini_key')));
  return respond({ configured });
}

async function handleGeminiKeyPost(request, env, respond, requireAuth) {
  const guard = await requireAdmin(respond, requireAuth, 'Only admins can update the API key');
  if (guard.response) {
    return guard.response;
  }
  const parsed = await readJsonObject(request, respond);
  if (parsed.response) {
    return parsed.response;
  }
  const { apiKey } = parsed.body;
  if (!apiKey || typeof apiKey !== 'string') {
    return respond({ error: 'API key is required' }, 400);
  }
  await env.CONFIG.put('gemini_key', apiKey.replace(/[^a-zA-Z0-9_-]/g, ''));
  return respond({ success: true });
}

/** Write one legacy KV item into its D1 table, typed columns included. */
async function insertMigratedRow(env, name, item, session) {
  const safeBody = stripMetaFields(item);
  const now = new Date().toISOString();
  const columns = ['id', 'data', 'created_by', 'created_at', 'updated_at'];
  const values = [
    item.id,
    JSON.stringify(safeBody),
    item._createdBy || session.userId,
    item._createdAt || now,
    item.updatedAt || now,
  ];
  for (const [column, value] of Object.entries(extractTypedFields(name, safeBody))) {
    columns.push(column);
    values.push(value);
  }
  const placeholders = columns.map(() => '?');
  await env.DB.prepare(
    `INSERT OR REPLACE INTO ${name} (${columns.join(', ')}) VALUES (${placeholders.join(', ')})`,
  )
    .bind(...values)
    .run();
}

/** Import one legacy KV collection into D1 and report how many rows landed. */
async function migrateCollection(env, name, session) {
  const raw = await env.DATA.get(`col:${name}`);
  if (!raw) {
    return 0;
  }
  let items;
  try {
    items = JSON.parse(raw);
  } catch {
    items = [];
  }
  let count = 0;
  for (const item of items) {
    if (!item || !item.id) {
      continue;
    }
    await insertMigratedRow(env, name, item, session);
    count++;
  }
  return count;
}

async function handleMigrate(env, respond, requireAuth) {
  if (env.ENABLE_LEGACY_MIGRATION !== 'true') {
    return respond(
      { error: 'Legacy import is disabled. Use the approved offline migration procedure.' },
      403,
    );
  }
  const guard = await requireAdmin(respond, requireAuth, 'Only admins can trigger data migration');
  if (guard.response) {
    return guard.response;
  }
  const report = {};
  for (const name of LEGACY_COLLECTIONS) {
    try {
      report[name] = await migrateCollection(env, name, guard.session);
    } catch (err) {
      report[name] = `Error: ${err.message}`;
    }
  }
  return respond({ success: true, report });
}

/** Returns a response for the admin routes, or null to keep matching. */
export async function adminRoutes(request, env, respond, requireAuth) {
  const path = new URL(request.url).pathname;
  const method = request.method;
  if (path === '/api/admin/gemini-key' && method === 'GET') {
    return handleGeminiKeyGet(env, respond, requireAuth);
  }
  if (path === '/api/admin/gemini-key' && method === 'POST') {
    return handleGeminiKeyPost(request, env, respond, requireAuth);
  }
  if (path === '/api/admin/migrate' && method === 'POST') {
    return handleMigrate(env, respond, requireAuth);
  }
  return null;
}
