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

describe('Worker Routes - the Gemini proxy', () => {
  const ctx = { waitUntil: jest.fn() };

  beforeEach(() => {
    resetIds();
    jest.restoreAllMocks();
    mockFetch(() => Promise.resolve(new Response(JSON.stringify({}), { status: 200 })));
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Gemini Proxy', () => {
    const session = {
      userId: 'u1',
      email: 'a@b.com',
      name: 'A',
      role: 'student',
      expiresAt: Date.now() + 999999,
    };

    test('POST /api/gemini/text returns cached response', async () => {
      const { env, token } = startServer(session);
      env.SESSIONS._store.set(`sess:${token}`, JSON.stringify(session));
      env.GEMINI_API_KEY = 'test-gemini-key';
      env.DB.first.mockResolvedValueOnce(null); // general rate limit bump
      env.DB.first.mockResolvedValueOnce(null); // gemini rate limit bump
      env.DB.first.mockResolvedValueOnce({
        response: JSON.stringify({ candidates: [{ content: { parts: [{ text: 'cached' }] } }] }),
      });

      const req = makeRequest('/api/gemini/text', {
        method: 'POST',
        body: JSON.stringify({ contents: [{ parts: [{ text: 'hello' }] }] }),
        headers: {
          'Content-Type': 'application/json',
          Cookie: makeSessionCookie(token),
          Origin: 'http://localhost:8080',
        },
      });
      const { body } = await respondJson(await worker.fetch(req, env, ctx));
      expect(body.candidates[0].content.parts[0].text).toBe('cached');
    });

    test('POST /api/gemini/text proxies to Gemini API', async () => {
      const geminiBody = { candidates: [{ content: { parts: [{ text: 'hello back' }] } }] };
      mockFetch(() => Promise.resolve(new Response(JSON.stringify(geminiBody), { status: 200 })));
      const { env, token } = startServer(session);
      env.SESSIONS._store.set(`sess:${token}`, JSON.stringify(session));
      env.GEMINI_API_KEY = 'test-gemini-key';
      env.DB.first.mockResolvedValueOnce(null); // general rate limit bump
      env.DB.first.mockResolvedValueOnce(null); // gemini rate limit bump
      env.DB.first.mockResolvedValueOnce(null); // cache miss

      const req = makeRequest('/api/gemini/text', {
        method: 'POST',
        body: JSON.stringify({ contents: [{ parts: [{ text: 'hi' }] }] }),
        headers: {
          'Content-Type': 'application/json',
          Cookie: makeSessionCookie(token),
          Origin: 'http://localhost:8080',
        },
      });
      const { body } = await respondJson(await worker.fetch(req, env, ctx));
      expect(body.candidates[0].content.parts[0].text).toBe('hello back');
      // The API key must travel in a header, never in the URL
      const calledUrl = globalThis.fetch.mock.calls[0][0];
      expect(calledUrl).not.toContain('test-gemini-key');
    });

    test('returns 400 for unknown model', async () => {
      const { env, token } = startServer(session);
      env.SESSIONS._store.set(`sess:${token}`, JSON.stringify(session));
      env.GEMINI_API_KEY = 'key';
      const req = makeRequest('/api/gemini/unknown-model', {
        method: 'POST',
        body: JSON.stringify({}),
        headers: {
          'Content-Type': 'application/json',
          Cookie: makeSessionCookie(token),
          Origin: 'http://localhost:8080',
        },
      });
      const { status, body } = await respondJson(await worker.fetch(req, env, ctx));
      expect(status).toBe(400);
      expect(body.error).toBe('Unknown model');
    });
  });
});
