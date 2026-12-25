// @ts-check
// Public surface of the content studio. The pieces live in the sibling modules.
import { getCurrentUserSession } from './app-state.js';
import { readContentFields, buildContentFields, fillLessonOptions } from './content-fields.js';
import { buildStudioSection } from './content-studio-section.js';

export { el, btn } from './content-dom.js';
export { readContentFields };

window.addEventListener('school-account-changed', () => {
  document.querySelectorAll('[data-content-fields]').forEach((group) => group.remove());
});

export function refreshContentViews() {
  renderContentStudio();
  import('./learning-journey.js').then((m) => m.renderLearningJourney()).catch(console.warn);
}

export function renderContentStudio() {
  document.getElementById('content-studio')?.remove();
  const session = getCurrentUserSession();
  if (!['teacher', 'admin'].includes(session?.role)) {
    return;
  }
  buildContentFields();
  fillLessonOptions();
  buildStudioSection(session, renderContentStudio);
}
