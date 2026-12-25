// HTTP plumbing: allowed origins, CORS, JSON responses and cookie serialisation.

export const ALLOWED_ORIGINS = [
  'https://cloud-school-6251a.web.app',
  'https://cloud-school-6251a.firebaseapp.com',
  'http://localhost:8080',
  'http://127.0.0.1:8080',
  'http://localhost:3001',
];

export function isValidOrigin(origin) {
  return origin && ALLOWED_ORIGINS.some((o) => origin === o || origin === o.replace(/\/$/, ''));
}

export function corsHeaders(origin) {
  const allowed = isValidOrigin(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-CSRF-Token',
    'Access-Control-Max-Age': '86400',
  };
}

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/**
 * The response builder every route uses: JSON plus the security headers the API
 * promises, with the CORS headers of the request's origin.
 * @param {Record<string, string>} cors
 */
export function createResponder(cors) {
  return function respond(data, status = 200) {
    const resp = json(data, status);
    resp.headers.set('Cache-Control', 'no-store');
    resp.headers.set('X-Content-Type-Options', 'nosniff');
    for (const [key, value] of Object.entries(cors)) {
      resp.headers.set(key, value);
    }
    return resp;
  };
}

export function parseCookies(header) {
  const cookies = {};
  (header || '').split(';').forEach((pair) => {
    const [key, ...val] = pair.trim().split('=');
    if (key) {
      try {
        cookies[key.trim()] = decodeURIComponent(val.join('='));
      } catch {
        // A malformed cookie is not an authenticated token; skip it.
      }
    }
  });
  return cookies;
}

export function setCookie(name, value, opts = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`];
  if (opts.httpOnly) {
    parts.push('HttpOnly');
  }
  if (opts.secure) {
    parts.push('Secure');
  }
  if (opts.sameSite) {
    parts.push(`SameSite=${opts.sameSite}`);
  }
  if (opts.path) {
    parts.push(`Path=${opts.path}`);
  }
  if (opts.maxAge) {
    parts.push(`Max-Age=${opts.maxAge}`);
  }
  return parts.join('; ');
}

export function clearCookie(name) {
  return `${name}=; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=0`;
}

/**
 * Parse a JSON object body, or return the response that refuses it.
 * Arrays and primitives are refused: every write in this API is an object.
 */
export async function readJsonObject(request, respond) {
  let body;
  try {
    body = await request.json();
  } catch {
    return { response: respond({ error: 'Invalid JSON' }, 400) };
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { response: respond({ error: 'JSON object required' }, 400) };
  }
  return { body };
}
