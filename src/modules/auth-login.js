// The login form: Firebase sign-in, then the API session when the server is up.

import { ctx, warn, clearWarning, authErrorMessage } from './auth-context.js';
import { enterApp } from './auth-session.js';

function readLoginInput() {
  const email = /** @type {HTMLInputElement} */ (
    document.getElementById('login-username')
  ).value.trim();
  const password = /** @type {HTMLInputElement} */ (
    document.getElementById('login-password')
  ).value.trim();
  return { email, password };
}

/** A session for a user Firebase knows but the API does not. */
function localSession(email, uid) {
  return {
    name: email.split('@')[0],
    contact: email,
    role: 'student',
    userId: uid,
    serverAuth: false,
  };
}

/** Open the API session for a signed-in Firebase user, or fall back to local. */
async function openSession(cred, email) {
  if (!ctx.serverAvailable || !cred.user) {
    return localSession(email, cred.user.uid);
  }
  try {
    const idToken = await cred.user.getIdToken();
    const user = await ctx.serverLoginFirebase(idToken);
    ctx.syncDataFromServer();
    return {
      name: user.name || email,
      contact: email,
      role: user.role || 'student',
      serverId: user.id || cred.user.uid,
      serverAuth: true,
    };
  } catch (err) {
    console.warn('Proxy session after Firebase login failed:', err.message);
    return localSession(email, cred.user.uid);
  }
}

export async function handleLoginSubmit(e) {
  if (!ctx) {
    return;
  }
  e.preventDefault();
  const { email, password } = readLoginInput();
  clearWarning();
  if (!email || !password) {
    warn(ctx.__('loginRequired'));
    return;
  }
  if (typeof firebase === 'undefined' || !firebase.auth) {
    warn(ctx.__('errorNetwork'));
    return;
  }
  try {
    const cred = await firebase.auth().signInWithEmailAndPassword(email, password);
    enterApp(await openSession(cred, email));
  } catch (err) {
    console.error('Login error:', err);
    warn(authErrorMessage(err));
  }
}
