// DOM event wiring that the router's setup step runs once.

import { bindAllEvents as bindAllEventsModule } from '../modules/event-bindings.js';
import { summarizeCurriculumBookWithAI, translateAndEvaluateBrailleWithAI } from '../modules/ai-utils.js';
import { localData } from '../modules/app-state.js';
import { handleAdminCreateStudent } from '../modules/app-dashboards.js';
import { printStudentReport } from './report-views.js';

/** @returns {void} */
export function bindAllEvents() {
  bindAllEventsModule({
    summarizeCurriculumBookWithAI: () => summarizeCurriculumBookWithAI({ books: localData.books }),
    translateAndEvaluateBrailleWithAI,
    handleAdminCreateStudent,
  });
  // Inline onclick attributes are blocked by the deployed Content-Security-Policy
  // (script-src has no 'unsafe-inline'), so this button is bound here instead.
  document.getElementById('btn-print-report')?.addEventListener('click', printStudentReport);
}

// ==================== طھظ‡ظٹط¦ط© ط§ظ„طھط·ط¨ظٹظ‚ ====================
