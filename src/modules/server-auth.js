// @ts-check
// Firebase sign-in and registration against the backend, plus session lookup.
import { SERVER_BASE, serverAvailable } from './server-http.js';

/** @returns {Promise<UserSession|null>} */
export async function checkServerSession() {
  if (!serverAvailable) {
    return null;
  }
  try {
    const r = await fetch(`${SERVER_BASE}/api/auth/session`, { credentials: 'include', cache:'no-store' });
    const data = await r.json();
    if (data.authenticated) {
      return data.user;
    }
  } catch (e) {
    // Fail closed: no session is trusted on a failed check, but the failure is recorded.
    console.error('[server] session check failed:', e.message);
  }
  return null;
}

/**
 * @param {string} idToken
 * @returns {Promise<Object>}
 */
export async function serverLoginFirebase(idToken) {
  const r = await fetch(`${SERVER_BASE}/api/auth/firebase-login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
    credentials: 'include',
  });
  if (!r.ok) {
    const err = await r.json();
    throw new Error(err.error || 'Firebase login failed');
  }
  return await r.json();
}

/**
 * @param {string} idToken
 * @param {string} name
 * @param {string} role
 * @param {number} [age]
 * @param {string} [parentContact]
 * @param {string} [adminInviteCode]
 * @returns {Promise<Object>}
 */
export async function serverRegisterFirebase(
  idToken,
  name,
  role,
  age,
  parentContact,
  adminInviteCode,
) {
  const r = await fetch(`${SERVER_BASE}/api/auth/firebase-register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      idToken,
      name,
      role,
      age: age || 0,
      parentContact: parentContact || '',
      adminInviteCode: adminInviteCode || '',
    }),
    credentials: 'include',
  });
  if (!r.ok) {
    const err = await r.json();
    throw new Error(err.error || 'Firebase registration failed');
  }
  return await r.json();
}
