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

describe('Worker Routes - creating data', () => {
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

  describe('POST /api/data/:collection (create)', () => {
    test('teacher can create curriculum module', async () => {
      const { env, token } = startServer(adminSession);
      env.SESSIONS._store.set(`sess:${token}`, JSON.stringify(adminSession));
      env.DB.first.mockResolvedValueOnce(null); // rate limit bump
      env.DB.first.mockResolvedValueOnce({ total: 5 });
      env.DB.first.mockResolvedValueOnce({
        id: 'new-m1',
        data: JSON.stringify({ title: 'NewModule' }),
        created_by: 't1',
      });
      const req = makeRequest('/api/data/curriculum_modules', {
        method: 'POST',
        body: JSON.stringify({ title: 'NewModule', content: 'stuff' }),
        headers: {
          'Content-Type': 'application/json',
          Cookie: makeSessionCookie(token),
          Origin: 'http://localhost:8080',
        },
      });
      const { status, body } = await respondJson(await worker.fetch(req, env, ctx));
      expect(status).toBe(201);
    });

    test('student cannot create curriculum module', async () => {
      const { env, token } = startServer(studentSession);
      env.SESSIONS._store.set(`sess:${token}`, JSON.stringify(studentSession));
      const req = makeRequest('/api/data/curriculum_modules', {
        method: 'POST',
        body: JSON.stringify({ title: 'NewModule' }),
        headers: {
          'Content-Type': 'application/json',
          Cookie: makeSessionCookie(token),
          Origin: 'http://localhost:8080',
        },
      });
      const { status, body } = await respondJson(await worker.fetch(req, env, ctx));
      expect(status).toBe(403);
    });

    test('student exam result creation passes authorization', async () => {
      const { env, token } = startServer(studentSession);
      env.DB.first.mockResolvedValueOnce({ count: 1 });
      env.DB.first.mockResolvedValueOnce({ user_id: 'stu' });
      env.DB.first.mockResolvedValueOnce({ total: 0 });
      env.DB.first.mockResolvedValueOnce({ id: 'new-result', data: '{}' });
      env.SESSIONS._store.set(`sess:${token}`, JSON.stringify(studentSession));
      const req = makeRequest('/api/data/exam_results', {
        method: 'POST',
        body: JSON.stringify({ answers: ['a'], classId: 'class-a' }),
        headers: {
          'Content-Type': 'application/json',
          Cookie: makeSessionCookie(token),
          Origin: 'http://localhost:8080',
        },
      });
      const { status } = await respondJson(await worker.fetch(req, env, ctx));
      expect(status).toBe(201);
    });

    test('rejects mutation from invalid origin', async () => {
      const { env, token } = startServer(teacherSession);
      env.SESSIONS._store.set(`sess:${token}`, JSON.stringify(teacherSession));
      const req = makeRequest('/api/data/curriculum_modules', {
        method: 'POST',
        body: JSON.stringify({ title: 'X' }),
        headers: {
          'Content-Type': 'application/json',
          Cookie: makeSessionCookie(token),
          Origin: 'https://evil.com',
        },
      });
      const { status, body } = await respondJson(await worker.fetch(req, env, ctx));
      expect(status).toBe(403);
      expect(body.error).toBe('Forbidden');
    });
  });
});
