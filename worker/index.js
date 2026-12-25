// The API router: pre-flight, then one chain of route modules.
// Each route module returns a Response, or null when the path is not its own.

import { ALLOWED_ORIGINS, corsHeaders, createResponder, isValidOrigin } from './http.js';
import { makeRequireAuth, preflight, rateLimitKey } from './preflight.js';
import { auditEvent, auditTarget, securityRoutes } from './security-controls.js';
import { accessRoutes } from './access-routes.js';
import { adminRoutes } from './routes-admin.js';
import { authSessionRoutes } from './routes-auth.js';
import { firebaseLoginRoute } from './routes-auth-login.js';
import { firebaseRegisterRoute } from './routes-auth-register.js';
import { dataRoutes } from './data-routes.js';
import { geminiRoute } from './routes-gemini.js';
import { reportErrorToSentry } from './observability.js';

/** The auth and admin surface, in the order the router has always matched it. */
async function authChain(ctx) {
  const { request, env, respond, requireAuth } = ctx;
  if (new URL(request.url).pathname.startsWith('/api/security/')) {
    return securityRoutes(request, env, await requireAuth(), respond);
  }
  return (
    (await authSessionRoutes(request, env, respond, requireAuth)) ||
    (await firebaseLoginRoute(request, env, respond)) ||
    (await firebaseRegisterRoute(request, env, respond)) ||
    (await adminRoutes(request, env, respond, requireAuth))
  );
}

/** The data, access and AI surface. */
async function dataChain(ctx) {
  const { request, env, respond, requireAuth } = ctx;
  if (new URL(request.url).pathname.startsWith('/api/access/')) {
    return accessRoutes(request, env, await requireAuth(), respond);
  }
  return (
    (await dataRoutes(request, env, respond, requireAuth)) ||
    (await geminiRoute(request, env, respond, requireAuth, rateLimitKey(request)))
  );
}

async function route(request, env) {
  const url = new URL(request.url);
  const cors = corsHeaders(request.headers.get('Origin') || env.CORS_ORIGIN || ALLOWED_ORIGINS[0]);
  const respond = createResponder(cors);
  const prepared = await preflight(request, env, respond, url, cors);
  if (prepared.response) {
    return prepared.response;
  }
  const ctx = {
    request: prepared.request,
    env,
    respond,
    requireAuth: makeRequireAuth(prepared.request, env),
  };
  return (await authChain(ctx)) || (await dataChain(ctx)) || respond({ error: 'Not found' }, 404);
}

const handler = {
  async fetch(request, env, ctx) {
    try {
      return await route(request, env, ctx);
    } catch (err) {
      ctx.waitUntil(reportErrorToSentry(err, request, env));
      const pinnedOrigin = isValidOrigin(env.CORS_ORIGIN || '')
        ? env.CORS_ORIGIN
        : ALLOWED_ORIGINS[0];
      return new Response(JSON.stringify({ error: 'Internal Server Error' }), {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': pinnedOrigin,
          'Access-Control-Allow-Credentials': 'true',
        },
      });
    }
  },
};

export default {
  async fetch(request, env, ctx) {
    const requestId = crypto.randomUUID();
    const context = { actorId: null };
    const scopedEnv = { ...env, __securityContext: context };
    const response = await handler.fetch(request, scopedEnv, ctx);
    response.headers.set('X-Request-ID', requestId);
    response.headers.set('Cache-Control', 'no-store');
    response.headers.set('X-Content-Type-Options', 'nosniff');
    const path = new URL(request.url).pathname;
    // Never store bodies, answers, emails, tokens, IPs or query strings.
    if (
      path.startsWith('/api/') &&
      path !== '/api/health' &&
      request.method !== 'OPTIONS' &&
      !(response.status === 429 && !context.actorId)
    ) {
      try {
        await auditEvent(env, {
          actorId: context.actorId,
          ...auditTarget(path, request.method),
          outcome: response.status,
          requestId,
        });
      } catch {
        // Effects may already be committed. Do not turn success into an ambiguous retry.
        console.error(JSON.stringify({ event: 'security_audit_unavailable', requestId }));
        response.headers.set('X-Security-Audit', 'degraded');
      }
    }
    return response;
  },
};
