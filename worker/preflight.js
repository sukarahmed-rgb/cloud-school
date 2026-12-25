// Request preparation that runs before any route: pre-flight, health, origin,
// body size, the global quota, and the session lookup every route shares.

import { isValidOrigin } from './http.js';
import { parseCookies } from './http.js';
import {
  GEMINI_MEDIA_LIMIT,
  MAX_BODY_SIZE,
  RATE_LIMIT_MAX,
  RATE_LIMIT_WINDOW,
  checkRateLimit,
  readLimitedBody,
} from './limits.js';
import { SESSION_COOKIE, safeGetSession } from './session.js';

/** Per-IP quota key. The IP is truncated; it never reaches a log or a row. */
export function rateLimitKey(request) {
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  return ip.slice(0, 64);
}

/** Methods that change state must come from an origin this API serves. */
function originRefused(request) {
  if (!['POST', 'PUT', 'DELETE'].includes(request.method)) {
    return false;
  }
  return !isValidOrigin(request.headers.get('Origin'));
}

/** The body has to be read once anyway; this reads it inside the size limit. */
async function enforceBodyLimit(request, url, respond) {
  const limit = url.pathname.startsWith('/api/gemini/') ? GEMINI_MEDIA_LIMIT : MAX_BODY_SIZE;
  const limited = await readLimitedBody(request, limit, respond);
  if (limited.response) {
    return limited;
  }
  const declared = Number(request.headers.get('content-length') || '0');
  if (['POST', 'PUT'].includes(request.method) && declared > MAX_BODY_SIZE) {
    return { response: respond({ error: 'Payload too large' }, 413) };
  }
  return { request: limited.request };
}

/**
 * Run the checks that precede every route. Returns either the response to send
 * or the request to hand to the router.
 */
export async function preflight(request, env, respond, url, cors) {
  if (request.method === 'OPTIONS') {
    return { response: new Response(null, { status: 204, headers: cors }) };
  }
  if (url.pathname === '/api/health' && request.method === 'GET') {
    return { response: respond({ status: 'ok', timestamp: new Date().toISOString() }) };
  }
  if (originRefused(request)) {
    return { response: respond({ error: 'Forbidden' }, 403) };
  }
  const limited = await enforceBodyLimit(request, url, respond);
  if (limited.response) {
    return limited;
  }
  const key = `gen:${rateLimitKey(request)}`;
  if (!(await checkRateLimit(env, key, RATE_LIMIT_MAX, RATE_LIMIT_WINDOW))) {
    return { response: respond({ error: 'Rate limit exceeded. Try again later.' }, 429) };
  }
  return { request: limited.request };
}

/** Resolve the session for a request, recording the actor for the audit log. */
export function makeRequireAuth(request, env) {
  return async function requireAuth() {
    const cookies = parseCookies(request.headers.get('Cookie'));
    const session = await safeGetSession(env, cookies[SESSION_COOKIE]);
    if (session) {
      env.__securityContext.actorId = session.userId;
    }
    return session;
  };
}
