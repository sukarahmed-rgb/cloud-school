// Request size limits, string sanitising and the D1-backed rate limiter.

export const MAX_BODY_SIZE = 65536;
export const MAX_STRING_LENGTH = 10000;
export const MAX_ARRAY_ITEMS = 2000;
export const RATE_LIMIT_WINDOW = 60;
export const RATE_LIMIT_MAX = 60;
export const RATE_LIMIT_GEMINI_MAX = 10;
export const GEMINI_MEDIA_LIMIT = 8 * 1024 * 1024;

export function sanitizeString(str) {
  if (typeof str !== 'string') {
    return '';
  }
  return str
    .replace(/[<>&"'`]/g, '')
    .trim()
    .slice(0, MAX_STRING_LENGTH);
}

export function stripMetaFields(obj) {
  const safe = {};
  for (const [key, value] of Object.entries(obj)) {
    if (!key.startsWith('_') && key !== 'id') {
      safe[key] = typeof value === 'string' ? value.slice(0, MAX_STRING_LENGTH) : value;
    }
  }
  return safe;
}

/**
 * Atomic fixed-window rate limiting backed by D1.
 * A single upsert statement is serialized by SQLite, so concurrent requests
 * cannot race past the limit (unlike the previous KV read-modify-write).
 */
export async function bumpRateLimit(env, key, windowSec) {
  const now = Math.floor(Date.now() / 1000);
  const windowStart = Math.floor(now / windowSec);
  try {
    const row = await env.DB.prepare(
      `INSERT INTO rate_limits (key, count, window_start)
       VALUES (?, 1, ?)
       ON CONFLICT(key) DO UPDATE SET
         count = CASE WHEN window_start < excluded.window_start THEN 1 ELSE count + 1 END,
         window_start = excluded.window_start
       RETURNING count`,
    )
      .bind(key, windowStart)
      .first();
    if (Math.random() < 0.01) {
      await env.DB.prepare('DELETE FROM rate_limits WHERE window_start < ?')
        .bind(windowStart - 10)
        .run();
    }
    return row ? Number(row.count) : 1;
  } catch (err) {
    console.error('rate limit check failed:', err && err.message);
    return null;
  }
}

export async function checkAuthRateLimit(env, ip, max, windowSec) {
  const count = await bumpRateLimit(env, `authrl:${ip}`, windowSec);
  // Authentication must stop rather than silently dropping abuse controls.
  return count !== null && count <= max;
}

export async function checkRateLimit(env, key, max, windowSec) {
  const count = await bumpRateLimit(env, `rl:${key}`, windowSec);
  return count !== null && count <= max;
}

/**
 * Read the body while counting the bytes that actually arrived, so a forged or
 * missing Content-Length cannot smuggle a large payload past the limit.
 * Returns either a replacement request or the response to send instead.
 */
async function collect(reader, limit) {
  const chunks = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      return { tooLarge: true };
    }
    chunks.push(value);
  }
  return { chunks, size };
}

export async function readLimitedBody(request, limit, respond) {
  const reader = request.body?.getReader();
  if (!reader) {
    return { request };
  }
  const collected = await collect(reader, limit);
  if (collected.tooLarge) {
    return { response: respond({ error: 'Payload too large' }, 413) };
  }
  const { chunks, size } = collected;
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return {
    request: new Request(request.url, {
      method: request.method,
      headers: request.headers,
      body: bytes,
    }),
  };
}
