// The auth context injected by the app controller, plus the warning banner the
// login and registration forms share.

/** @type {any} */
export let ctx = null;

/**
 * Configure the auth module with dependencies from the main app controller.
 * This dependency injection pattern prevents circular imports.
 */
export function configureAuth(context) {
  ctx = context;
}

/** Show a warning in the auth card, speak it, and optionally focus a field. */
export function warn(message, focusId) {
  const box = document.getElementById('auth-warning-box');
  const text = document.getElementById('auth-warning-text');
  if (text) {
    text.textContent = message;
  }
  if (box) {
    box.classList.remove('hidden');
  }
  ctx.speak(message);
  if (focusId) {
    document.getElementById(focusId)?.focus();
  }
}

/** Hide the warning banner before a new attempt. */
export function clearWarning() {
  document.getElementById('auth-warning-box')?.classList.add('hidden');
}

/** The message a Firebase auth error should show. */
export function authErrorMessage(err) {
  if (err && err.code === 'auth/too-many-requests') {
    return ctx.__('loginTooMany');
  }
  return ctx.__('loginFailed');
}
