// /api/access/* — the school access surface: who may see and change what.
// The predicates live in access-policy.js; this module only routes.

import { teacherApproved } from './access-policy.js';
import { readJsonObject } from './http.js';
import { handleAdminAccess } from './access-admin.js';
import { handleGuardianAccept } from './access-guardian.js';

async function handleStatus(env, session, respond) {
  const classes = await env.DB.prepare(
    'SELECT c.id,c.name FROM school_classes c JOIN class_memberships m ON m.class_id=c.id WHERE m.user_id=?',
  )
    .bind(session.userId)
    .all();
  return respond({
    teacherApproved: session.role === 'teacher' ? await teacherApproved(env, session.userId) : null,
    classes: classes.results || [],
  });
}

async function handleDirectory(env, session, respond) {
  if (session.role !== 'admin') {
    return respond({ error: 'Administrator required' }, 403);
  }
  const users = await env.DB.prepare(
    'SELECT id,name,email,role FROM users ORDER BY name LIMIT 500',
  ).all();
  const classes = await env.DB.prepare('SELECT id,name FROM school_classes ORDER BY name').all();
  const memberships = await env.DB.prepare('SELECT * FROM class_memberships').all();
  const approvals = await env.DB.prepare('SELECT user_id,approved FROM teacher_approvals').all();
  return respond({
    users: users.results,
    classes: classes.results,
    memberships: memberships.results,
    approvals: approvals.results,
  });
}

/** Returns a response for the access routes, or null to keep matching. */
export async function accessRoutes(request, env, session, respond) {
  const path = new URL(request.url).pathname;
  if (!path.startsWith('/api/access/')) {
    return null;
  }
  if (!session) {
    return respond({ error: 'Not authenticated' }, 401);
  }
  if (path === '/api/access/status' && request.method === 'GET') {
    return handleStatus(env, session, respond);
  }
  if (path === '/api/access/directory' && request.method === 'GET') {
    return handleDirectory(env, session, respond);
  }
  if (request.method !== 'POST') {
    return respond({ error: 'Method not allowed' }, 405);
  }
  const parsed = await readJsonObject(request, respond);
  if (parsed.response) {
    return parsed.response;
  }
  if (path === '/api/access/accept-guardian') {
    return handleGuardianAccept(env, session, parsed.body, respond);
  }
  if (session.role !== 'admin') {
    return respond({ error: 'Administrator required' }, 403);
  }
  return handleAdminAccess(path, env, session, parsed.body, respond);
}
