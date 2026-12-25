/**
 * @jest-environment node
 */

import worker from '../../worker/index.js';
import {
  resetIds,
  mockFetch,
  makeRequest,
  respondJson,
  startServer,
} from './support/worker-harness.js';

describe('Worker Routes - Firebase register', () => {
  const ctx = { waitUntil: jest.fn() };

  beforeEach(() => {
    resetIds();
    jest.restoreAllMocks();
    mockFetch(() => Promise.resolve(new Response(JSON.stringify({}), { status: 200 })));
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('POST /api/auth/firebase-register', () => {
    const fbUser = { localId: 'fb1', email: 'new@example.com', displayName: 'NewUser' };
    const fbResponse = { users: [fbUser] };

    test('returns 400 without idToken', async () => {
      const { env } = startServer();
      const req = makeRequest('/api/auth/firebase-register', {
        method: 'POST',
        body: JSON.stringify({}),
        headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:8080' },
      });
      const { status, body } = await respondJson(await worker.fetch(req, env, ctx));
      expect(status).toBe(400);
    });

    test('registers new user', async () => {
      mockFetch(() => Promise.resolve(new Response(JSON.stringify(fbResponse), { status: 200 })));
      const { env } = startServer();
      env.DB.first.mockResolvedValueOnce(null);
      env.DB.first.mockResolvedValueOnce(null);
      env.DB.first.mockResolvedValueOnce(null);
      env.DB.first.mockResolvedValueOnce({
        id: 'new-u2',
        data: JSON.stringify({}),
        email: 'new@example.com',
        name: 'NewUser',
        role: 'student',
      });

      const req = makeRequest('/api/auth/firebase-register', {
        method: 'POST',
        body: JSON.stringify({ idToken: 'valid-token', name: 'NewUser', role: 'student', age: 14 }),
        headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:8080' },
      });
      const resp = await worker.fetch(req, env, ctx);
      const { status, body } = await respondJson(resp);
      expect(status).toBe(201);
      expect(resp.headers.get('Set-Cookie')).toContain('cloud_school_sid=');
    });

    test('returns 409 if email already registered', async () => {
      mockFetch(() => Promise.resolve(new Response(JSON.stringify(fbResponse), { status: 200 })));
      const { env } = startServer();
      env.DB.first.mockResolvedValueOnce(null);
      env.DB.first.mockResolvedValueOnce(null);
      env.DB.first.mockResolvedValueOnce({ id: 'existing' });

      const req = makeRequest('/api/auth/firebase-register', {
        method: 'POST',
        body: JSON.stringify({ idToken: 'valid-token', name: 'Dup', role: 'student', age: 14 }),
        headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:8080' },
      });
      const { status, body } = await respondJson(await worker.fetch(req, env, ctx));
      expect(status).toBe(409);
      expect(body.error).toContain('already registered');
    });
  });
});
