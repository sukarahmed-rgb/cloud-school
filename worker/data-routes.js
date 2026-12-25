// Dispatcher for /api/data/:collection/:id — authentication, collection check,
// the mutating-origin guard and the per-method handlers.

import { ALLOWED_COLLECTIONS, collectionPermissions } from './permissions.js';
import { collectionToTable } from './db-mapping.js';
import { isValidOrigin } from './http.js';
import { MAX_ARRAY_ITEMS } from './limits.js';
import { handleList, handleGetOne } from './data-read.js';
import { handleCreate } from './data-create.js';
import { handleUpdate } from './data-update.js';
import { handleDelete } from './data-delete.js';

const DATA_PATH = /^\/api\/data\/([^/]+)(?:\/([^/]+))?$/;

/** The shared, explicit context every data handler receives. */
function createContext({ request, env, session, respond, collection, id, method, url }) {
  return {
    request,
    env,
    session,
    respond,
    collection,
    id,
    method,
    url,
    role: session.role,
    perms: collectionPermissions(collection),
    table: collectionToTable(collection),
    maxItems: MAX_ARRAY_ITEMS,
  };
}

/** Writes must come from an origin this API serves; reads are unrestricted. */
function rejectsMutatingOrigin(ctx) {
  if (!['POST', 'PUT', 'DELETE'].includes(ctx.method)) {
    return false;
  }
  return !isValidOrigin(ctx.request.headers.get('Origin'));
}

function route(ctx) {
  const { method, id } = ctx;
  if (!id && method === 'GET') {
    return handleList(ctx);
  }
  if (id && method === 'GET') {
    return handleGetOne(ctx);
  }
  if (!id && method === 'POST') {
    return handleCreate(ctx);
  }
  if (id && method === 'PUT') {
    return handleUpdate(ctx);
  }
  if (id && method === 'DELETE') {
    return handleDelete(ctx);
  }
  return ctx.respond({ error: 'Not found' }, 404);
}

/**
 * Returns a response for any /api/data path, or null when the path is not a
 * data route so the caller can keep matching.
 */
export async function dataRoutes(request, env, respond, requireAuth) {
  const url = new URL(request.url);
  const match = url.pathname.match(DATA_PATH);
  if (!match) {
    return null;
  }
  const session = await requireAuth();
  if (!session) {
    return respond({ error: 'Not authenticated' }, 401);
  }
  const collection = match[1];
  if (!ALLOWED_COLLECTIONS.has(collection)) {
    return respond({ error: 'Unknown collection' }, 400);
  }
  const ctx = createContext({
    request,
    env,
    session,
    respond,
    collection,
    id: match[2],
    method: request.method,
    url,
  });
  if (rejectsMutatingOrigin(ctx)) {
    return respond({ error: 'Forbidden' }, 403);
  }
  return route(ctx);
}
