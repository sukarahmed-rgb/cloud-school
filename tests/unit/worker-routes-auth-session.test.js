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

describe('Worker Routes - session and logout', () => {
  const ctx = { waitUntil: jest.fn() };

  beforeEach(() => {
    resetIds();
    jest.restoreAllMocks();
    mockFetch(() => Promise.resolve(new Response(JSON.stringify({}), { status: 200 })));
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('GET /api/auth/session', () => {
    test('returns authenticated: false without cookie', async () => {
      const { env } = startServer();
      const req = makeRequest('/api/auth/session');
      const { body } = await respondJson(await worker.fetch(req, env, ctx));
      expect(body.authenticated).toBe(false);
    });

    test('returns authenticated: true with valid session', async () => {
      const session = {
        userId: 'u1',
        email: 'a@b.com',
        name: 'A',
        role: 'student',
        expiresAt: Date.now() + 999999,
      };
      const { env, token } = startServer(session);
      env.SESSIONS._store.set(`sess:${token}`, JSON.stringify(session));
      const req = makeRequest('/api/auth/session', {
        headers: { Cookie: makeSessionCookie(token), Origin: 'http://localhost:8080' },
      });
      const { body } = await respondJson(await worker.fetch(req, env, ctx));
      expect(body.authenticated).toBe(true);
      expect(body.user.id).toBe('u1');
      expect(body.user.role).toBe('student');
    });
  });

  describe('POST /api/auth/logout', () => {
    test('clears session and returns Set-Cookie', async () => {
      const token = 'test-token';
      const session = {
        userId: 'u1',
        email: 'a@b.com',
        name: 'A',
        role: 'student',
        expiresAt: Date.now() + 999999,
      };
      const { env } = startServer(session);
      env.SESSIONS._store.set(`sess:${token}`, JSON.stringify(session));
      const req = makeRequest('/api/auth/logout', {
        method: 'POST',
        headers: { Cookie: makeSessionCookie(token), Origin: 'http://localhost:8080' },
      });
      const resp = await worker.fetch(req, env, ctx);
      const { body } = await respondJson(resp);
      expect(body.success).toBe(true);
      expect(resp.headers.get('Set-Cookie')).toContain('cloud_school_sid=');
      expect(resp.headers.get('Set-Cookie')).toContain('Max-Age=0');
      expect(env.SESSIONS._store.has(`sess:${token}`)).toBe(false);
    });
  });

  describe('GET /api/auth/me', () => {
    test('returns 401 without session', async () => {
      const { env } = startServer();
      const req = makeRequest('/api/auth/me');
      const { status, body } = await respondJson(await worker.fetch(req, env, ctx));
      expect(status).toBe(401);
      expect(body.error).toBe('Not authenticated');
    });

    test('returns user data with session', async () => {
      const session = {
        userId: 'u1',
        email: 'a@b.com',
        name: 'A',
        role: 'teacher',
        ageGroup: '13-17',
        expiresAt: Date.now() + 999999,
      };
      const { env, token } = startServer(session);
      env.SESSIONS._store.set(`sess:${token}`, JSON.stringify(session));
      const req = makeRequest('/api/auth/me', {
        headers: { Cookie: makeSessionCookie(token), Origin: 'http://localhost:8080' },
      });
      const { body } = await respondJson(await worker.fetch(req, env, ctx));
      expect(body.id).toBe('u1');
      expect(body.role).toBe('teacher');
      expect(body.ageGroup).toBe('13-17');
    });
  });
});
