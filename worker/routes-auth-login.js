// /api/auth/firebase-login — exchange a Firebase ID token for an API session.

import { readJsonObject } from './http.js';
import { generateId } from './ids.js';
import { checkAuthRateLimit } from './limits.js';
import { markEmailVerified, signInUser } from './session.js';
import { verifyFirebaseToken } from './firebase.js';

/** Find the account for this Firebase identity, creating it on first sign-in. */
async function findUser(env, fbUser, email) {
  const user = await env.DB.prepare('SELECT * FROM users WHERE firebase_uid = ?')
    .bind(fbUser.localId)
    .first();
  if (user) {
    return { user };
  }
  const legacy = await env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(email).first();
  if (!legacy) {
    return { user: null };
  }
  // Never take over an account bound to another provider UID. Legacy linking
  // needs a verified email; the record is preserved when the link is refused.
  if (legacy.firebase_uid || fbUser.emailVerified !== true) {
    return { refused: true };
  }
  return { user: legacy };
}

/** Create the first record for a brand-new Firebase identity. */
async function createUser(env, fbUser, email) {
  const newId = generateId();
  const now = new Date().toISOString();
  const name = fbUser.displayName || email.split('@')[0] || 'User';
  const data = JSON.stringify({ name, email, firebaseUid: fbUser.localId });
  await env.DB.prepare(
    `INSERT INTO users (id, data, firebase_uid, email, name, role, age_group, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'student', '7-12', ?, ?)`,
  )
    .bind(newId, data, fbUser.localId, email, name, now, now)
    .run();
  return env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(newId).first();
}

/** Attach the Firebase uid to a legacy record that never had one. */
async function linkUid(env, user, fbUser) {
  const existingData = JSON.parse(user.data || '{}');
  existingData.firebaseUid = fbUser.localId;
  await env.DB.prepare('UPDATE users SET firebase_uid = ?, data = ?, updated_at = ? WHERE id = ?')
    .bind(fbUser.localId, JSON.stringify(existingData), new Date().toISOString(), user.id)
    .run();
  return user;
}

async function resolveUser(env, fbUser, email, respond) {
  const found = await findUser(env, fbUser, email);
  if (found.refused) {
    return { response: respond({ error: 'Account linking requires administrator review' }, 409) };
  }
  if (found.user) {
    const user = found.user.firebase_uid ? found.user : await linkUid(env, found.user, fbUser);
    return { user };
  }
  const created = await createUser(env, fbUser, email);
  if (!created) {
    return { response: respond({ error: 'User not found after registration' }, 500) };
  }
  return { user: created };
}

export async function firebaseLoginRoute(request, env, respond) {
  if (new URL(request.url).pathname !== '/api/auth/firebase-login' || request.method !== 'POST') {
    return null;
  }
  try {
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (!(await checkAuthRateLimit(env, `login:${ip}`, 10, 3600))) {
      return respond({ error: 'Login rate limit exceeded. Try again later.' }, 429);
    }
    const parsed = await readJsonObject(request, respond);
    if (parsed.response) {
      return parsed.response;
    }
    const { idToken } = parsed.body;
    if (!idToken || typeof idToken !== 'string') {
      return respond({ error: 'Firebase ID token is required' }, 400);
    }
    const fbUser = await verifyFirebaseToken(idToken, env.FIREBASE_API_KEY || '');
    const email = (fbUser.email || '').toLowerCase();
    const resolved = await resolveUser(env, fbUser, email, respond);
    if (resolved.response) {
      return resolved.response;
    }
    await markEmailVerified(env, resolved.user, fbUser);
    return (await signInUser(env, resolved.user, respond)).response;
  } catch (err) {
    return respond({ error: 'Firebase authentication failed' }, 401);
  }
}
