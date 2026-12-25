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

describe('Worker Routes - the admin Gemini key', () => {
  const ctx = { waitUntil: jest.fn() };

  beforeEach(() => {
    resetIds();
    jest.restoreAllMocks();
    mockFetch(() => Promise.resolve(new Response(JSON.stringify({}), { status: 200 })));
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('GET /api/admin/gemini-key', () => {
    test('returns configured: false when no key', async () => {
      const session = {
        userId: 'u1',
        email: 'a@b.com',
        name: 'A',
        role: 'admin',
        expiresAt: Date.now() + 999999,
      };
      const { env, token } = startServer(session);
      env.SESSIONS._store.set(`sess:${token}`, JSON.stringify(session));
      const req = makeRequest('/api/admin/gemini-key', {
        headers: { Cookie: makeSessionCookie(token), Origin: 'http://localhost:8080' },
      });
      const { body } = await respondJson(await worker.fetch(req, env, ctx));
      expect(body.configured).toBe(false);
    });

    test('returns 401 without auth', async () => {
      const { env } = startServer();
      const req = makeRequest('/api/admin/gemini-key');
      const { status } = await respondJson(await worker.fetch(req, env, ctx));
      expect(status).toBe(401);
    });
  });

  describe('POST /api/admin/gemini-key', () => {
    test('teacher cannot update the key (admin only)', async () => {
      const session = {
        userId: 'u1',
        email: 'a@b.com',
        name: 'A',
        role: 'teacher',
        expiresAt: Date.now() + 999999,
      };
      const { env, token } = startServer(session);
      env.SESSIONS._store.set(`sess:${token}`, JSON.stringify(session));
      const req = makeRequest('/api/admin/gemini-key', {
        method: 'POST',
        body: JSON.stringify({ apiKey: 'abc123' }),
        headers: {
          'Content-Type': 'application/json',
          Cookie: makeSessionCookie(token),
          Origin: 'http://localhost:8080',
        },
      });
      const { status, body } = await respondJson(await worker.fetch(req, env, ctx));
      expect(status).toBe(403);
      expect(env.CONFIG._store.get('gemini_key')).toBeUndefined();
    });

    test('student cannot update the key', async () => {
      const session = {
        userId: 'u1',
        email: 'a@b.com',
        name: 'A',
        role: 'student',
        expiresAt: Date.now() + 999999,
      };
      const { env, token } = startServer(session);
      env.SESSIONS._store.set(`sess:${token}`, JSON.stringify(session));
      const req = makeRequest('/api/admin/gemini-key', {
        method: 'POST',
        body: JSON.stringify({ apiKey: 'abc123' }),
        headers: {
          'Content-Type': 'application/json',
          Cookie: makeSessionCookie(token),
          Origin: 'http://localhost:8080',
        },
      });
      const { status, body } = await respondJson(await worker.fetch(req, env, ctx));
      expect(status).toBe(403);
    });
  });
});
