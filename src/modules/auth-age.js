// Age policy on the registration form: who may sign up, and when a parent
// contact becomes mandatory.

import { ctx, warn, clearWarning } from './auth-context.js';

/** The youngest age that may register without a guardian. */
export const MINIMUM_AGE = 12;

function fieldValue(id) {
  return /** @type {HTMLInputElement} */ (document.getElementById(id)).value;
}

function setSubmitEnabled(enabled) {
  const button = /** @type {HTMLButtonElement} */ (document.getElementById('btn-auth-submit'));
  button.disabled = !enabled;
  button.classList.toggle('opacity-50', !enabled);
  button.classList.toggle('cursor-not-allowed', !enabled);
}

/** Under the minimum age the form refuses; otherwise a guardian is required. */
function applyAgePolicy(age) {
  const parentContactInput = /** @type {HTMLInputElement} */ (
    document.getElementById('reg-parent-contact')
  );
  const label = document.getElementById('label-parent-contact');
  if (age < MINIMUM_AGE) {
    setSubmitEnabled(false);
    warn(ctx.__('ageUnder12'));
    return;
  }
  setSubmitEnabled(true);
  parentContactInput.required = true;
  parentContactInput.setAttribute('required', 'required');
  label.innerHTML = ctx.__('parentContactLabel');
  ctx.speak(ctx.__('ageConfirm12'));
}

export function checkAgeLimitations() {
  if (!ctx) {
    return;
  }
  const role = /** @type {HTMLSelectElement} */ (document.getElementById('reg-role')).value;
  if (role !== 'student') {
    return;
  }
  clearWarning();
  const parentContactInput = /** @type {HTMLInputElement} */ (
    document.getElementById('reg-parent-contact')
  );
  parentContactInput.required = false;
  const age = parseInt(fieldValue('reg-age'), 10);
  if (isNaN(age)) {
    return;
  }
  applyAgePolicy(age);
}
