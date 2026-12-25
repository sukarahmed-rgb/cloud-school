// @ts-check
// Role switching and the student section panels.
import { switchRole } from '../role-switcher.js';
import { openStudentSection, closeStudentSection } from '../router.js';

export function bindNavigation() {
  document.querySelectorAll('[data-role-switch]').forEach((btn) => {
    const b = /** @type {HTMLElement} */ (btn);
    b.addEventListener('click', () => switchRole(b.dataset.roleSwitch));
  });
  document.querySelectorAll('[data-student-section]').forEach((btn) => {
    const b = /** @type {HTMLElement} */ (btn);
    b.addEventListener('click', () => openStudentSection(b.dataset.studentSection));
  });
  document
    .querySelector('[data-action="close-section"]')
    ?.addEventListener('click', closeStudentSection);
}
