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

describe('Worker Routes - updating and deleting data', () => {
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

  describe('PUT /api/data/:collection/:id (update)', () => {
    test('teacher can update own item', async () => {
      const { env, token } = startServer(adminSession);
      env.SESSIONS._store.set(`sess:${token}`, JSON.stringify(adminSession));
      env.DB.first.mockResolvedValueOnce(null); // rate limit bump
      env.DB.first.mockResolvedValueOnce({
        id: 'm1',
        data: JSON.stringify({ title: 'Old' }),
        created_by: 't1',
      });
      env.DB.first.mockResolvedValueOnce({
        id: 'm1',
        data: JSON.stringify({ title: 'Updated' }),
        created_by: 't1',
      });
      const req = makeRequest('/api/data/curriculum_modules/m1', {
        method: 'PUT',
        body: JSON.stringify({ title: 'Updated' }),
        headers: {
          'Content-Type': 'application/json',
          Cookie: makeSessionCookie(token),
          Origin: 'http://localhost:8080',
        },
      });
      const { body } = await respondJson(await worker.fetch(req, env, ctx));
      expect(body.title).toBe('Updated');
    });

    test('student cannot update others submission', async () => {
      const { env, token } = startServer(studentSession);
      env.SESSIONS._store.set(`sess:${token}`, JSON.stringify(studentSession));
      env.DB.first.mockResolvedValueOnce(null); // rate limit bump
      env.DB.first.mockResolvedValueOnce({
        id: 'sub1',
        data: JSON.stringify({ content: 'x' }),
        created_by: 's2',
      });
      const req = makeRequest('/api/data/submissions/sub1', {
        method: 'PUT',
        body: JSON.stringify({ content: 'y' }),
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

  describe('DELETE /api/data/:collection/:id', () => {
    test('admin can delete any item', async () => {
      const { env, token } = startServer(adminSession);
      env.SESSIONS._store.set(`sess:${token}`, JSON.stringify(adminSession));
      env.DB.first.mockResolvedValueOnce(null); // rate limit bump
      env.DB.first.mockResolvedValueOnce({ id: 'm1', data: '{}', created_by: 't1' });
      const req = makeRequest('/api/data/curriculum_modules/m1', {
        method: 'DELETE',
        headers: { Cookie: makeSessionCookie(token), Origin: 'http://localhost:8080' },
      });
      const { body } = await respondJson(await worker.fetch(req, env, ctx));
      expect(body.success).toBe(true);
    });

    test('returns 404 for missing item', async () => {
      const { env, token } = startServer(adminSession);
      env.SESSIONS._store.set(`sess:${token}`, JSON.stringify(adminSession));
      const req = makeRequest('/api/data/curriculum_modules/nonexist', {
        method: 'DELETE',
        headers: { Cookie: makeSessionCookie(token), Origin: 'http://localhost:8080' },
      });
      const { status, body } = await respondJson(await worker.fetch(req, env, ctx));
      expect(status).toBe(404);
    });
  });
});
