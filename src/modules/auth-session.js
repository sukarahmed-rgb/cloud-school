// Entering and leaving the app: the authenticated shell and the full reset.

import { ctx } from './auth-context.js';

/** Switch the visible shell from the auth card to the signed-in app. */
export function enterApp(session) {
  if (!ctx) {
    return;
  }
  ctx.setCurrentUserSession(session);
  document.getElementById('auth-gate').classList.add('hidden');
  document.getElementById('dev-role-bar').classList.add('hidden');
  document.querySelector('[data-action="logout"]')?.classList.remove('hidden');
  document.getElementById('active-user-badge').textContent = ctx.__(
    'userBadge',
    session.name,
    ctx.getArabicRoleName(session.role),
  );
  ctx.switchRole(session.role);
  ctx.showToast(ctx.__('loginSuccess', session.name));
  if (session.serverAuth) {
    ctx.syncDataFromServer();
  }
}

/** Sign out of Firebase when it is present; a failure there is not fatal. */
function signOutOfFirebase() {
  if (typeof firebase === 'undefined' || !firebase.auth) {
    return;
  }
  firebase
    .auth()
    .signOut()
    .catch(function (e) {
      console.warn('Firebase signOut error:', e);
    });
}

/** Reset the shell back to the login card. */
export function logout() {
  if (!ctx) {
    return;
  }
  const session = ctx.getCurrentUserSession();
  if (session?.serverAuth) {
    ctx.serverLogout();
  }
  signOutOfFirebase();
  ctx.setCurrentUserSession(null);
  ctx.setUserId(null);
  ctx.setIsAuthReady(false);
  ctx.clearAllTimers();
  document.getElementById('auth-gate').classList.remove('hidden');
  document.getElementById('dev-role-bar').classList.add('hidden');
  document.querySelector('[data-action="logout"]')?.classList.add('hidden');
  document.getElementById('login-form-container').classList.remove('hidden');
  document.getElementById('register-form-container').classList.add('hidden');
  /** @type {HTMLInputElement} */ (document.getElementById('login-username')).value = '';
  /** @type {HTMLInputElement} */ (document.getElementById('login-password')).value = '';
  ctx.speak(ctx.__('logoutSuccess'));
}
