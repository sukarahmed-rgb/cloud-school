// @ts-check
// Registration form: which fields a chosen role shows.
import { checkAgeLimitations } from './auth.js';

/**
 * Which fields each role shows. `null` leaves a required flag untouched.
 * @type {Record<string, {age: boolean, student: boolean, parent: boolean, ageRequired: boolean|null, parentRequired: boolean|null, checkAge?: boolean}>}
 */
const ROLE_FIELDS = {
  student: {
    age: true,
    student: true,
    parent: false,
    ageRequired: null,
    parentRequired: null,
    checkAge: true,
  },
  parent: { age: false, student: false, parent: true, ageRequired: null, parentRequired: false },
  admin: { age: false, student: false, parent: false, ageRequired: false, parentRequired: false },
  teacher: { age: true, student: false, parent: false, ageRequired: true, parentRequired: false },
};

/** @param {string} id @param {boolean} shown */
function showField(id, shown) {
  document.getElementById(id).classList.toggle('hidden', !shown);
}

/** Toggle registration form fields based on selected role */
export function toggleRegFields() {
  const role = /** @type {HTMLSelectElement} */ (document.getElementById('reg-role')).value;
  const fields = ROLE_FIELDS[role] || ROLE_FIELDS.teacher;
  showField('age-field-container', fields.age);
  showField('student-linked-fields', fields.student);
  showField('parent-linked-fields', fields.parent);
  if (fields.ageRequired !== null) {
    /** @type {HTMLInputElement} */ (document.getElementById('reg-age')).required =
      fields.ageRequired;
  }
  if (fields.parentRequired !== null) {
    /** @type {HTMLInputElement} */ (document.getElementById('reg-parent-contact')).required =
      fields.parentRequired;
  }
  if (fields.checkAge) {
    checkAgeLimitations();
  }
}
