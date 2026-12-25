// Session lifecycle: cookie name and TTL, constant-time comparison, KV-backed
// sessions validated against the D1 security control plane.

import { securityState, validateSecuritySession } from './security-controls.js';
import { setCookie } from './http.js';
import { generateId } from './ids.js';

export const SESSION_COOKIE = 'cloud_school_sid';
export const SESSION_TTL = 86400;

export async function constantTimeCompare(a, b) {
  const bufA = new TextEncoder().encode(a || '');
  const bufB = new TextEncoder().encode(b || '');
  if (bufA.length !== bufB.length) {
    await crypto.subtle.digest('SHA-256', bufA);
    return false;
  }
  const hashA = new Uint8Array(await crypto.subtle.digest('SHA-256', bufA));
  const hashB = new Uint8Array(await crypto.subtle.digest('SHA-256', bufB));
  let diff = 0;
  for (let i = 0; i < hashA.length; i++) {
    diff |= hashA[i] ^ hashB[i];
  }
  return diff === 0;
}

export async function safeGetSession(env, token) {
  if (!token) {
    return null;
  }
  try {
    const raw = await env.SESSIONS.get(`sess:${token}`);
    if (!raw) {
      return null;
    }
    const session = JSON.parse(raw);
    if (
      !Number.isFinite(session.expiresAt) ||
      session.expiresAt < Date.now() ||
      !session.userId ||
      !['student', 'teacher', 'parent', 'admin'].includes(session.role)
    ) {
      await env.SESSIONS.delete(`sess:${token}`);
      return null;
    }
    return await validateSecuritySession(env, session, token);
  } catch (err) {
    return null;
  }
}

/**
 * Write a new session for a signed-in user and return its token.
 * The security version ties the session to the account's current control state,
 * so revoking sessions or suspending the account invalidates it immediately.
 */
export async function startSession(env, user, security) {
  const token = generateId();
  const session = {
    securityVersion: security.session_version,
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role || 'student',
    ageGroup: user.age_group || '7-12',
    createdAt: Date.now(),
    expiresAt: Date.now() + SESSION_TTL * 1000,
  };
  await env.SESSIONS.put(`sess:${token}`, JSON.stringify(session), {
    expirationTtl: SESSION_TTL,
  });
  return token;
}

/** The Set-Cookie attributes the API uses for the session cookie. */
export function sessionCookieOptions() {
  return { httpOnly: true, sameSite: 'none', secure: true, path: '/', maxAge: SESSION_TTL };
}

/**
 * Sign a user in: check the account is not suspended, open a session and return
 * the response that carries the session cookie.
 * @returns {Promise<{response: Response}>}
 */
export async function signInUser(env, user, respond, status = 200) {
  const security = await securityState(env, user.id);
  if (security.suspended) {
    return { response: respond({ error: 'Account unavailable. Contact school administration.' }, 403) };
  }
  env.__securityContext.actorId = user.id;
  const token = await startSession(env, user, security);
  const response = respond(
    {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      ageGroup: user.age_group,
    },
    status,
  );
  response.headers.append(
    'Set-Cookie',
    setCookie(SESSION_COOKIE, token, sessionCookieOptions()),
  );
  return { response };
}

/**
 * Record the verified-email flag on the profile after a successful sign-in or
 * registration. The flag comes from Firebase, never from the client.
 */
export async function markEmailVerified(env, user, fbUser) {
  const profileData = JSON.parse(user.data || '{}');
  profileData.emailVerified = fbUser.emailVerified === true;
  await env.DB.prepare('UPDATE users SET data = ? WHERE id = ?')
    .bind(JSON.stringify(profileData), user.id)
    .run();
}
