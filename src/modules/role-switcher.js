// @ts-check
import { __ } from './i18n.js';
import { speak, setupAccessibleVoices } from './speech.js';
import { renderStudentStats } from './dashboards/student-dashboard.js';
import { renderTeacherDashboard, renderTeacherSubmissions } from './teacher-management.js';
import { renderParentDashboard, renderAdminDashboard } from './app-dashboards.js';

/** @type {string} */
export let activeRole = 'student';

/** Reload the panels this role's view shows. */
function refreshRolePanels() {
  import('./security-panel.js').then((m) => m.renderSecurityPanel()).catch(console.warn);
  document.getElementById('journey-reader')?.remove();
  import('./learning-journey.js').then((m) => m.renderLearningJourney()).catch(console.warn);
  import('./content-studio.js').then((m) => m.renderContentStudio()).catch(console.warn);
  import('./access-controls.js')
    .then(({ refreshAccessControls }) => refreshAccessControls())
    .catch(console.warn);
}

/** Hide every view, then mark the chosen role button. */
function highlightRoleButtons(role) {
  ['student', 'teacher', 'parent', 'admin'].forEach((r) => {
    const btn = document.getElementById(`role-btn-${r}`);
    if (!btn) {
      return;
    }
    btn.className =
      r === role
        ? 'px-3 py-1 rounded bg-black text-white font-black border-2 border-yellow-400'
        : 'px-3 py-1 rounded bg-gray-200 text-black hover:bg-gray-300 transition';
  });
}

/** Show the chosen view and fill it. */
function showRoleView(role) {
  document.getElementById(`view-${role}`).classList.remove('hidden');
  if (role === 'student') {
    renderStudentStats();
  } else if (role === 'teacher') {
    renderTeacherDashboard();
    renderTeacherSubmissions();
  } else if (role === 'parent') {
    renderParentDashboard();
  } else if (role === 'admin') {
    renderAdminDashboard();
  }
  speak(__(`${role}ViewActive`));
}

/** True when a dialog holds focus, or focus moved since the role switch. */
function focusMoved(focusWhenScheduled) {
  const activeEl = document.activeElement;
  const inDialog =
    activeEl instanceof HTMLElement &&
    Boolean(activeEl.closest('[role="dialog"], [aria-modal="true"]'));
  if (inDialog) {
    return true;
  }
  // If focus moved since the role switch (the user opened a dialog, clicked
  // a control, or a dialog just restored focus), do not yank it back to the
  // role heading. Only auto-focus when focus is still where the switch left it.
  return activeEl !== focusWhenScheduled;
}

/** Put focus on the view's heading, unless focus moved or a dialog holds it. */
function focusViewHeading(role, focusWhenScheduled) {
  setTimeout(() => {
    setupAccessibleVoices();
    if (focusMoved(focusWhenScheduled)) {
      return;
    }
    const viewMap = {
      student: 'student-welcome-msg',
      teacher: 'teacher-dashboard-heading',
      parent: 'parent-dashboard-heading',
      admin: 'admin-dashboard-heading',
    };
    const targetId = viewMap[role];
    if (targetId) {
      const el = document.getElementById(targetId);
      if (el && typeof el.focus === 'function') {
        el.focus();
      }
    }
  }, 200);
}

/**
 * @param {string} role
 */
export function switchRole(role) {
  activeRole = role;
  refreshRolePanels();
  ['student', 'teacher', 'parent', 'admin'].forEach((r) =>
    document.getElementById(`view-${r}`).classList.add('hidden'),
  );
  highlightRoleButtons(role);
  showRoleView(role);
  focusViewHeading(role, document.activeElement);
}
