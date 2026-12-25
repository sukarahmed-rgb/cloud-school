// /api/auth/session, /api/auth/logout and /api/auth/me.

import { parseCookies, clearCookie } from './http.js';
import { SESSION_COOKIE, safeGetSession } from './session.js';
import { tokenHash } from './security-controls.js';

async function handleSession(respond, requireAuth) {
  const session = await requireAuth();
  if (!session) {
    return respond({ authenticated: false });
  }
  return respond({
    authenticated: true,
    user: {
      id: session.userId,
      email: session.email,
      name: session.name,
      role: session.role,
    },
  });
}

/**
 * Logging out revokes the token in D1 as well as deleting the KV session, so a
 * copy of the cookie cannot be replayed after the browser forgets it.
 */
async function handleLogout(request, env, respond) {
  const token = parseCookies(request.headers.get('Cookie'))[SESSION_COOKIE];
  if (token) {
    const session = await safeGetSession(env, token);
    if (session) {
      env.__securityContext.actorId = session.userId;
      await env.DB.prepare(
        'INSERT OR REPLACE INTO revoked_sessions (token_hash,expires_at) VALUES (?,?)',
      )
        .bind(await tokenHash(token), session.expiresAt)
        .run();
    }
    await env.SESSIONS.delete(`sess:${token}`);
  }
  const response = respond({ success: true });
  response.headers.append('Set-Cookie', clearCookie(SESSION_COOKIE));
  return response;
}

async function handleMe(respond, requireAuth) {
  const session = await requireAuth();
  if (!session) {
    return respond({ error: 'Not authenticated' }, 401);
  }
  return respond({
    id: session.userId,
    email: session.email,
    name: session.name,
    role: session.role,
    ageGroup: session.ageGroup,
  });
}

/** Returns a response for the session routes, or null to keep matching. */
export async function authSessionRoutes(request, env, respond, requireAuth) {
  const path = new URL(request.url).pathname;
  const method = request.method;
  if (path === '/api/auth/session' && method === 'GET') {
    return handleSession(respond, requireAuth);
  }
  if (path === '/api/auth/logout' && method === 'POST') {
    return handleLogout(request, env, respond);
  }
  if (path === '/api/auth/me' && method === 'GET') {
    return handleMe(respond, requireAuth);
  }
  return null;
}
