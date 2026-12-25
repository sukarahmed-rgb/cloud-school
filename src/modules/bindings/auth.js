// @ts-check
// The login and registration card.
import { speak } from '../speech.js';
import { __ } from '../i18n.js';
import { handleLoginSubmit, checkAgeLimitations, handleRegistrationSubmit } from '../auth.js';
import { toggleRegFields } from '../accessibility.js';

/** Show one card and hide the other. */
function showCard(showId, hideId, messageKey) {
  document.getElementById(hideId).classList.add('hidden');
  document.getElementById(showId).classList.remove('hidden');
  document.getElementById('auth-warning-box').classList.add('hidden');
  speak(__(messageKey));
}

export function bindAuth() {
  document
    .querySelector('[data-action="login-form"]')
    ?.addEventListener('submit', handleLoginSubmit);
  document.getElementById('btn-show-register')?.addEventListener('click', () => {
    showCard('register-form-container', 'login-form-container', 'registerFormOpen');
  });
  document.getElementById('btn-show-login')?.addEventListener('click', () => {
    showCard('login-form-container', 'register-form-container', 'backToLogin');
  });
  /** @type {HTMLSelectElement|null} */ (document.getElementById('reg-role'))?.addEventListener(
    'change',
    toggleRegFields,
  );
  document.getElementById('reg-age')?.addEventListener('input', checkAgeLimitations);
  document
    .querySelector('[data-action="auth-form"]')
    ?.addEventListener('submit', handleRegistrationSubmit);
}
