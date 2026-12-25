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

describe('Worker Routes - Firebase login', () => {
  const ctx = { waitUntil: jest.fn() };

  beforeEach(() => {
    resetIds();
    jest.restoreAllMocks();
    mockFetch(() => Promise.resolve(new Response(JSON.stringify({}), { status: 200 })));
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('POST /api/auth/firebase-login', () => {
    const fbUser = {
      localId: 'fb1',
      email: 'test@example.com',
      displayName: 'Test',
      emailVerified: true,
    };
    const fbResponse = { users: [fbUser] };

    test('returns 400 without idToken', async () => {
      const { env } = startServer();
      const req = makeRequest('/api/auth/firebase-login', {
        method: 'POST',
        body: JSON.stringify({}),
        headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:8080' },
      });
      const { status, body } = await respondJson(await worker.fetch(req, env, ctx));
      expect(status).toBe(400);
      expect(body.error).toBe('Firebase ID token is required');
    });

    test('creates new user on first login', async () => {
      mockFetch(() => Promise.resolve(new Response(JSON.stringify(fbResponse), { status: 200 })));
      const { env } = startServer();
      // Two rate-limit bumps, UID lookup, then legacy email lookup
      env.DB.first.mockResolvedValueOnce(null);
      env.DB.first.mockResolvedValueOnce(null);
      env.DB.first.mockResolvedValueOnce(null);
      env.DB.first.mockResolvedValueOnce(null);
      env.DB.first.mockResolvedValueOnce({
        id: 'new-u1',
        data: JSON.stringify({ name: 'Test', email: 'test@example.com' }),
        email: 'test@example.com',
        name: 'Test',
        role: 'student',
      });

      const req = makeRequest('/api/auth/firebase-login', {
        method: 'POST',
        body: JSON.stringify({ idToken: 'valid-token' }),
        headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:8080' },
      });
      const resp = await worker.fetch(req, env, ctx);
      const { status, body } = await respondJson(resp);
      expect(status).toBe(200);
      expect(body.name).toBe('Test');
      expect(resp.headers.get('Set-Cookie')).toContain('cloud_school_sid=');
      expect(env.DB.prepare).toHaveBeenCalledWith(expect.stringContaining('INSERT INTO users'));
    });

    test('logs in existing user', async () => {
      mockFetch(() => Promise.resolve(new Response(JSON.stringify(fbResponse), { status: 200 })));
      const { env } = startServer();
      env.DB.first.mockResolvedValueOnce(null);
      env.DB.first.mockResolvedValueOnce(null);
      env.DB.first.mockResolvedValueOnce({
        id: 'existing-u1',
        data: JSON.stringify({ name: 'Existing', email: 'test@example.com' }),
        email: 'test@example.com',
        name: 'Existing',
        role: 'student',
        firebase_uid: 'fb1',
      });

      const req = makeRequest('/api/auth/firebase-login', {
        method: 'POST',
        body: JSON.stringify({ idToken: 'valid-token' }),
        headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:8080' },
      });
      const { status, body } = await respondJson(await worker.fetch(req, env, ctx));
      expect(status).toBe(200);
      expect(body.name).toBe('Existing');
    });
  });
});
