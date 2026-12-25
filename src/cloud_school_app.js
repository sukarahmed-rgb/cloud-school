// @ts-check
// The app controller: it owns start-up order and the public surface the legacy
// inline scripts and the tests import. Everything else lives in ./app/*.

import { userId as fbUserId } from './modules/firebase-client.js';
import { isInitRan, markInitRan, dismissSplashScreen } from './modules/app-init.js';
import { speak } from './modules/speech.js';
import { __ } from './modules/i18n.js';
import { updateNotifBadge } from './modules/notifications.js';
import { configureModules } from './app/wiring.js';
import { runInitSteps } from './app/init-steps.js';
import { setupOfflineDetection } from './app/offline.js';
import { bindAllEvents } from './app/events.js';
import { printStudentReport } from './app/report-views.js';

// Firebase userId exposed on window for legacy inline script access
Object.defineProperty(window, 'userId', {
  get() {
    return fbUserId;
  },
  set(val) {
    /* read-only from module */
  },
});

/**
 * Announce the first section that opens, so a screen reader lands on its title
 * instead of the top of the page.
 */
function focusOpenedSection() {
  document.addEventListener('section-opened', function () {
    const sectionTitle = document.getElementById('student-section-title');
    if (sectionTitle) {
      setTimeout(function () {
        sectionTitle.focus();
      }, 100);
    }
  });
}

/** The last start-up step: status badge, offline banner, welcome, splash. */
function finishInit() {
  updateNotifBadge();
  setupOfflineDetection();
  focusOpenedSection();
  try {
    speak(__('welcomeMessage'));
  } catch (e) {
    console.error('Speak error:', e);
  }
  dismissSplashScreen();
}

/** @returns {void} */
function runInit() {
  if (isInitRan()) {
    return;
  }
  markInitRan();
  configureModules();
  runInitSteps();
  finishInit();
}

// Boot: run on load
window.onload = function () {
  runInit();
};
if (document.readyState === 'complete') {
  setTimeout(runInit, 0);
}

export { bindAllEvents, runInit, printStudentReport, setupOfflineDetection };

// Locally-defined wrappers and the modules re-exported for the legacy globals
export {
  startAiStoryRound,
  analyzeImageWithGemini,
  askAITutor,
  generateAIQuiz,
  startAITutorSpeech,
  speakAITutorResponse,
  gradeSubmissionWithAI,
} from './app/lazy-ai.js';
export { toggleAudioRecording } from './modules/recording.js';
export { recordGameScore } from './modules/analytics.js';
export {
  renderGradeDistribution,
  renderStudentPerformanceTable,
  generateTeacherReport,
  renderParentDashboard,
  handleAdminCreateStudent,
  renderAdminDashboard,
} from './modules/app-dashboards.js';

// Re-export all module APIs
export * from './modules/app-exports.js';
