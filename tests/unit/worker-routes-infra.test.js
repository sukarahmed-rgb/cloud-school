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

describe('Worker Routes - infrastructure routes', () => {
  const ctx = { waitUntil: jest.fn() };

  beforeEach(() => {
    resetIds();
    jest.restoreAllMocks();
    mockFetch(() => Promise.resolve(new Response(JSON.stringify({}), { status: 200 })));
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('CORS (OPTIONS)', () => {
    test('returns 204 with CORS headers', async () => {
      const { env } = startServer();
      const req = new Request('http://localhost/api/health', {
        method: 'OPTIONS',
        headers: { Origin: 'http://localhost:8080' },
      });
      const resp = await worker.fetch(req, env, ctx);
      expect(resp.status).toBe(204);
      expect(resp.headers.get('Access-Control-Allow-Origin')).toBe('http://localhost:8080');
      expect(resp.headers.get('Access-Control-Allow-Methods')).toContain('GET');
    });
  });

  describe('GET /api/health', () => {
    test('returns ok status', async () => {
      const { env } = startServer();
      const req = makeRequest('/api/health');
      const { status, body } = await respondJson(await worker.fetch(req, env, ctx));
      expect(status).toBe(200);
      expect(body.status).toBe('ok');
      expect(body.timestamp).toBeDefined();
    });
  });

  describe('404 handling', () => {
    test('returns 404 for unknown route', async () => {
      const { env } = startServer();
      const req = makeRequest('/api/unknown');
      const { status, body } = await respondJson(await worker.fetch(req, env, ctx));
      expect(status).toBe(404);
      expect(body.error).toBe('Not found');
    });
  });
});
