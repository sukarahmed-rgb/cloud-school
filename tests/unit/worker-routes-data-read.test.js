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

describe('Worker Routes - reading data', () => {
  const ctx = { waitUntil: jest.fn() };

  beforeEach(() => {
    resetIds();
    jest.restoreAllMocks();
    mockFetch(() => Promise.resolve(new Response(JSON.stringify({}), { status: 200 })));
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const now = Date.now() + 999999;
  const adminSession = {
    userId: 'a1',
    email: 'admin@x.com',
    name: 'Admin',
    role: 'admin',
    expiresAt: now,
  };
  const studentSession = {
    userId: 's1',
    email: 'stu@x.com',
    name: 'Stu',
    role: 'student',
    expiresAt: now,
  };
  const teacherSession = {
    userId: 't1',
    email: 'tch@x.com',
    name: 'Tch',
    role: 'teacher',
    expiresAt: now,
  };

  describe('GET /api/data/:collection (list)', () => {
    test('admin can list all items', async () => {
      const { env, token } = startServer(adminSession);
      env.SESSIONS._store.set(`sess:${token}`, JSON.stringify(adminSession));
      env.DB.first.mockResolvedValueOnce(null); // rate limit bump
      env.DB.all.mockResolvedValueOnce({
        results: [{ id: 'm1', data: JSON.stringify({ title: 'Math' }), created_by: 'a1' }],
      });
      const req = makeRequest('/api/data/curriculum_modules', {
        headers: { Cookie: makeSessionCookie(token), Origin: 'http://localhost:8080' },
      });
      const { body } = await respondJson(await worker.fetch(req, env, ctx));
      expect(Array.isArray(body)).toBe(true);
      expect(body.length).toBe(1);
      expect(body[0].title).toBe('Math');
      expect(env.DB.prepare.mock.calls.some(([sql]) => sql.includes('LIMIT ? OFFSET ?'))).toBe(
        true,
      );
    });

    test('student gets 403 for students collection', async () => {
      const { env, token } = startServer(studentSession);
      env.SESSIONS._store.set(`sess:${token}`, JSON.stringify(studentSession));
      const req = makeRequest('/api/data/students', {
        headers: { Cookie: makeSessionCookie(token), Origin: 'http://localhost:8080' },
      });
      const { status, body } = await respondJson(await worker.fetch(req, env, ctx));
      expect(status).toBe(403);
    });

    test('returns error for unknown collection', async () => {
      const { env, token } = startServer(adminSession);
      env.SESSIONS._store.set(`sess:${token}`, JSON.stringify(adminSession));
      const req = makeRequest('/api/data/secret_stuff', {
        headers: { Cookie: makeSessionCookie(token), Origin: 'http://localhost:8080' },
      });
      const { status, body } = await respondJson(await worker.fetch(req, env, ctx));
      expect(status).toBe(400);
      expect(body.error).toBe('Unknown collection');
    });
  });

  describe('GET /api/data/:collection/:id (single)', () => {
    test('returns item when found', async () => {
      const { env, token } = startServer(adminSession);
      env.SESSIONS._store.set(`sess:${token}`, JSON.stringify(adminSession));
      env.DB.first.mockResolvedValueOnce(null); // rate limit bump
      env.DB.first.mockResolvedValueOnce({
        id: 'm1',
        data: JSON.stringify({ title: 'Physics' }),
        created_by: 't1',
      });
      const req = makeRequest('/api/data/curriculum_modules/m1', {
        headers: { Cookie: makeSessionCookie(token), Origin: 'http://localhost:8080' },
      });
      const { body } = await respondJson(await worker.fetch(req, env, ctx));
      expect(body.title).toBe('Physics');
    });

    test('returns 404 when not found', async () => {
      const { env, token } = startServer(teacherSession);
      env.SESSIONS._store.set(`sess:${token}`, JSON.stringify(teacherSession));
      const req = makeRequest('/api/data/curriculum_modules/nonexist', {
        headers: { Cookie: makeSessionCookie(token), Origin: 'http://localhost:8080' },
      });
      const { status, body } = await respondJson(await worker.fetch(req, env, ctx));
      expect(status).toBe(404);
    });
  });
});
