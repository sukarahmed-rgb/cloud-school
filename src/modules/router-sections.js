// @ts-check
// Opening and closing the student section panels.
import { focusElement } from './ui-core.js';
import { __ } from './i18n.js';
import { speak, setupAccessibleVoices } from './speech.js';
import { renderStudentBooks, controlAudiobook } from './books.js';
import { renderStudentAssignments } from './quizzes.js';
import { renderStudentDashboard } from './dashboards/student-dashboard.js';

/** The sub-panel each section shows, and the renderer it needs. */
const SECTIONS = {
  books: { sub: 'student-sub-books', title: 'sectionBooks', render: renderStudentBooks },
  assignments: {
    sub: 'student-sub-assignments',
    title: 'sectionAssignments',
    render: renderStudentAssignments,
  },
  'image-describer': { sub: 'student-sub-image-describer', title: 'sectionVision' },
  games: { sub: 'student-sub-games', title: 'sectionGames' },
  'ai-tutor': { sub: 'student-sub-ai-tutor', title: 'sectionTutor' },
  'dialogic-classroom': { sub: 'student-sub-dialogic-classroom', title: 'sectionDialogic' },
  'study-group': { sub: 'student-sub-study-group', title: 'sectionStudyGroup' },
  dashboard: {
    sub: 'student-sub-dashboard',
    title: 'sectionDashboard',
    render: renderStudentDashboard,
  },
};

const SUB_PANELS = [
  'student-sub-books',
  'student-sub-assignments',
  'student-sub-image-describer',
  'student-sub-games',
  'student-sub-ai-tutor',
  'student-sub-dialogic-classroom',
  'student-sub-study-group',
  'student-sub-dashboard',
];

function hideSubPanels() {
  SUB_PANELS.forEach((id) => document.getElementById(id)?.classList.add('hidden'));
}

/** Move focus into the opened section, unless a dialog already holds it. */
function focusSection(section) {
  setupAccessibleVoices();
  const activeEl = document.activeElement;
  const inDialog =
    activeEl instanceof HTMLElement &&
    Boolean(activeEl.closest('[role="dialog"], [aria-modal="true"]'));
  if (inDialog) {
    return;
  }
  const sectionEl = document.getElementById(`student-sub-${section}`);
  const firstBtn = sectionEl?.querySelector('button, [tabindex="0"], input, select, textarea, a');
  if (firstBtn) {
    /** @type {HTMLElement} */ (firstBtn).focus();
    return;
  }
  focusElement('student-section-title');
}

export function openStudentSection(section) {
  hideSubPanels();
  const container = document.getElementById('student-section-container');
  container.classList.remove('hidden');
  const config = SECTIONS[section];
  if (config) {
    document.getElementById('student-section-title').textContent = __(config.title);
    document.getElementById(config.sub)?.classList.remove('hidden');
    if (config.render) {
      config.render();
    }
    speak(__('sectionOpened', __(config.title)));
  }
  container.scrollIntoView({ behavior: 'smooth' });
  setTimeout(() => focusSection(section), 200);
}

export function closeStudentSection() {
  document.getElementById('student-section-container').classList.add('hidden');
  controlAudiobook('stop');
  const activeBtn = /** @type {HTMLElement|null} */ (
    document.querySelector('[data-student-section].bg-yellow-400')
  );
  if (activeBtn) {
    activeBtn.focus();
  } else {
    const mainContent = document.getElementById('main-content');
    if (mainContent) {
      mainContent.setAttribute('tabindex', '-1');
      mainContent.focus();
    }
  }
  speak(__('sectionClosed'));
}
