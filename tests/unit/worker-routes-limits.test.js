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

describe('Worker Routes - rate limiting', () => {
  const ctx = { waitUntil: jest.fn() };

  beforeEach(() => {
    resetIds();
    jest.restoreAllMocks();
    mockFetch(() => Promise.resolve(new Response(JSON.stringify({}), { status: 200 })));
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Rate Limiting', () => {
    test('returns 429 when rate limit exceeded', async () => {
      const session = {
        userId: 'u1',
        email: 'a@b.com',
        name: 'A',
        role: 'admin',
        expiresAt: Date.now() + 999999,
      };
      const { env, token } = startServer(session);
      env.SESSIONS._store.set(`sess:${token}`, JSON.stringify(session));
      // Atomic upsert returns the incremented count; 61 > RATE_LIMIT_MAX (60)
      env.DB.first.mockResolvedValueOnce({ count: 61 });

      const req = makeRequest('/api/auth/me', {
        headers: { Cookie: makeSessionCookie(token), Origin: 'http://localhost:8080' },
      });
      const { status, body } = await respondJson(await worker.fetch(req, env, ctx));
      expect(status).toBe(429);
      expect(body.error).toContain('Rate limit');
    });

    test('rate limiter allows requests under the limit', async () => {
      const session = {
        userId: 'u2',
        email: 'b@b.com',
        name: 'B',
        role: 'admin',
        expiresAt: Date.now() + 999999,
      };
      const { env, token } = startServer(session);
      env.SESSIONS._store.set(`sess:${token}`, JSON.stringify(session));
      env.DB.first.mockResolvedValueOnce({ count: 1 });

      const req = makeRequest('/api/auth/me', {
        headers: { Cookie: makeSessionCookie(token), Origin: 'http://localhost:8080' },
      });
      const { status } = await respondJson(await worker.fetch(req, env, ctx));
      expect(status).toBe(200);
    });

    test('rate limiter fails closed when D1 is down', async () => {
      const session = {
        userId: 'u3',
        email: 'c@b.com',
        name: 'C',
        role: 'admin',
        expiresAt: Date.now() + 999999,
      };
      const { env, token } = startServer(session);
      env.SESSIONS._store.set(`sess:${token}`, JSON.stringify(session));
      // The rate limiter swallows D1 errors and fails open...
      env.DB.prepare.mockImplementation(() => {
        throw new Error('D1 unavailable');
      });

      const req = makeRequest('/api/auth/me', {
        headers: { Cookie: makeSessionCookie(token), Origin: 'http://localhost:8080' },
      });
      const { status } = await respondJson(await worker.fetch(req, env, ctx));
      expect(status).toBe(429);
    });
  });
});
