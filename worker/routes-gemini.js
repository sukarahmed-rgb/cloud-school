// /api/gemini/:model — the AI proxy with a response cache and a per-key quota.

import { checkRateLimit, RATE_LIMIT_GEMINI_MAX, RATE_LIMIT_WINDOW } from './limits.js';

const GEMINI_CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MODELS = {
  text: 'gemini-2.5-flash-preview-09-2025',
  vision: 'gemini-2.5-flash-preview-09-2025',
  tts: 'gemini-2.5-flash-preview-tts',
  transcribe: 'gemini-2.5-flash-preview-09-2025',
};

async function promptHash(bodyText) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(bodyText));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** A cached answer, when one exists and is still inside the TTL. */
async function readCache(env, hash) {
  try {
    const cutoff = new Date(Date.now() - GEMINI_CACHE_TTL_MS).toISOString();
    const cached = await env.DB.prepare(
      'SELECT response FROM gemini_cache WHERE prompt_hash = ? AND created_at >= ?',
    )
      .bind(hash, cutoff)
      .first();
    return cached ? JSON.parse(cached.response) : null;
  } catch (dbErr) {
    return null;
  }
}

/** Store a successful answer and drop the entries that fell out of the TTL. */
async function writeCache(env, hash, bodyText, data) {
  try {
    await env.DB.prepare(
      'INSERT OR REPLACE INTO gemini_cache (prompt_hash, prompt, response, created_at) VALUES (?, ?, ?, ?)',
    )
      .bind(hash, bodyText, JSON.stringify(data), new Date().toISOString())
      .run();
    await env.DB.prepare('DELETE FROM gemini_cache WHERE created_at < ?')
      .bind(new Date(Date.now() - GEMINI_CACHE_TTL_MS).toISOString())
      .run();
  } catch (dbErr) {
    // A cache write must never fail the user's request.
  }
}

/** Call Gemini with the key in a header, so it cannot leak through a URL log. */
async function callGemini(model, apiKey, bodyText) {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: bodyText,
    },
  );
  return { status: response.status, data: await response.json() };
}

async function resolveKey(env) {
  return env.GEMINI_API_KEY || (await env.CONFIG.get('gemini_key'));
}

export async function geminiRoute(request, env, respond, requireAuth, rateKey) {
  const path = new URL(request.url).pathname;
  if (!path.startsWith('/api/gemini/') || request.method !== 'POST') {
    return null;
  }
  if (!(await checkRateLimit(env, `gemini:${rateKey}`, RATE_LIMIT_GEMINI_MAX, RATE_LIMIT_WINDOW))) {
    return respond({ error: 'Rate limit exceeded for AI requests. Try again later.' }, 429);
  }
  const session = await requireAuth();
  if (!session) {
    return respond({ error: 'Authentication required to use AI features' }, 401);
  }
  const apiKey = await resolveKey(env);
  if (!apiKey) {
    return respond({ error: 'Gemini API key is not configured on the server.' }, 400);
  }
  const model = MODELS[path.replace('/api/gemini/', '')];
  if (!model) {
    return respond({ error: 'Unknown model' }, 400);
  }
  return answer(env, respond, model, apiKey, request);
}

/** Cache first, then Gemini, then cache the answer when it succeeded. */
async function answer(env, respond, model, apiKey, request) {
  try {
    const bodyText = JSON.stringify(await request.json());
    const hash = await promptHash(bodyText);
    const cached = await readCache(env, hash);
    if (cached) {
      return respond(cached);
    }
    const { status, data } = await callGemini(model, apiKey, bodyText);
    if (status === 200 && data) {
      await writeCache(env, hash, bodyText, data);
    }
    return respond(data, status);
  } catch (err) {
    return respond({ error: 'Failed to reach Gemini API' }, 502);
  }
}
