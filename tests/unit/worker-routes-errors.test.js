/**
 * @jest-environment node
 */

import worker from '../../worker/index.js';
import {
  resetIds,
  mockFetch,
  makeRequest,
  makeSessionCookie,
  respondJson,
  startServer,
} from './support/worker-harness.js';

describe('Worker Routes - error handling and payload limits', () => {
  const ctx = { waitUntil: jest.fn() };

  beforeEach(() => {
    resetIds();
    jest.restoreAllMocks();
    mockFetch(() => Promise.resolve(new Response(JSON.stringify({}), { status: 200 })));
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Error handling', () => {
    test('500 responses use a generic error and pinned CORS origin', async () => {
      const session = {
        userId: 'u4',
        email: 'd@b.com',
        name: 'D',
        role: 'admin',
        expiresAt: Date.now() + 999999,
      };
      const { env, token } = startServer(session);
      env.SESSIONS._store.set(`sess:${token}`, JSON.stringify(session));
      // First prepare call is the rate-limit bump (must succeed so the
      // request reaches a route); the next one blows up outside any
      // local try/catch, triggering the top-level error handler.
      let calls = 0;
      env.DB.prepare.mockImplementation((sql) => {
        if (sql.startsWith('SELECT token_hash FROM revoked_sessions')) {
          return { bind: () => ({ first: async () => null }) };
        }
        if (sql.includes('FROM account_security')) {
          return { bind: () => ({ first: async () => ({ session_version: 0, suspended: 0 }) }) };
        }
        if (sql === 'SELECT role FROM users WHERE id=?') {
          return { bind: () => ({ first: async () => ({ role: 'admin' }) }) };
        }
        calls++;
        if (calls > 1) {
          throw new Error('secret internal detail: users table missing');
        }
        return env.DB;
      });

      const req = makeRequest('/api/data/curriculum_modules/m1', {
        headers: { Cookie: makeSessionCookie(token), Origin: 'https://evil.com' },
      });
      const resp = await worker.fetch(req, env, ctx);
      const body = await resp.json();
      expect(resp.status).toBe(500);
      expect(body.error).toBe('Internal Server Error');
      expect(JSON.stringify(body)).not.toContain('secret');
      expect(resp.headers.get('Access-Control-Allow-Origin')).not.toBe('https://evil.com');
      expect(resp.headers.get('Access-Control-Allow-Origin')).toBe(env.CORS_ORIGIN);
    });
  });

  describe('Payload size limit', () => {
    test('returns 413 for oversized JSON bodies', async () => {
      const session = {
        userId: 'u5',
        email: 'e@b.com',
        name: 'E',
        role: 'teacher',
        expiresAt: Date.now() + 999999,
      };
      const { env, token } = startServer(session);
      env.SESSIONS._store.set(`sess:${token}`, JSON.stringify(session));

      const bigBody = JSON.stringify({ title: 'x'.repeat(70000) });
      const req = makeRequest('/api/data/curriculum_modules', {
        method: 'POST',
        body: bigBody,
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': String(bigBody.length),
          Cookie: makeSessionCookie(token),
          Origin: 'http://localhost:8080',
        },
      });
      const { status, body } = await respondJson(await worker.fetch(req, env, ctx));
      expect(status).toBe(413);
      expect(body.error).toContain('too large');
    });
  });

  describe('CORS on all responses', () => {
    test('every response has CORS headers', async () => {
      const { env } = startServer();
      const req = makeRequest('/api/health', { headers: { Origin: 'http://localhost:8080' } });
      const resp = await worker.fetch(req, env, ctx);
      expect(resp.headers.get('Access-Control-Allow-Origin')).toBe('http://localhost:8080');
    });
  });
});
