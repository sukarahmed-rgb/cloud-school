// The ordered start-up steps. Each step is isolated by safeInit, so one failing
// module reports itself without stopping the rest of the app from loading.

import { safeInit } from '../modules/app-init.js';
import { __ } from '../modules/i18n.js';
import { setupGlobalErrorHandler } from '../modules/error-handler.js';
import { loadTheme, loadTextSize, toggleRegFields, setupAgeLevel } from '../modules/accessibility.js';
import { initFirebase } from '../modules/firebase-client.js';
import { initServerBackend } from '../modules/server-backend.js';
import { setupAccessibleVoices } from '../modules/speech.js';
import { setupPerkinsKeyboard } from './lazy-ai.js';
import { setupKeyboardShortcuts } from '../modules/router.js';
import { initI18n } from '../modules/i18n.js';
import { bindAllEvents } from './events.js';

/** The functions the step table refers to, by name. */
function stepFunctions() {
  return {
    setupGlobalErrorHandler,
    loadTheme,
    loadTextSize,
    initFirebase,
    initServerBackend,
    setupAccessibleVoices,
    setupPerkinsKeyboard,
    toggleRegFields,
    setupKeyboardShortcuts,
    setupAgeLevel,
    initI18n,
    bindAllEvents,
  };
}

/** The order start-up runs in, with the label each step reports. */
function stepTable() {
  return [
    ['setupGlobalErrorHandler', __('initStepErrorHandler')],
    ['loadTheme', __('initStepThemes')],
    ['loadTextSize', __('initStepFontSize')],
    ['initFirebase', 'Firebase'],
    ['initServerBackend', __('initStepServer')],
    ['setupAccessibleVoices', __('initStepAudio')],
    ['setupPerkinsKeyboard', __('initStepBraille')],
    ['toggleRegFields', __('initStepFields')],
    ['setupKeyboardShortcuts', __('initStepShortcuts')],
    ['setupAgeLevel', __('initStepAge')],
    ['initI18n', __('initStepI18n')],
    ['bindAllEvents', __('initStepButtons')],
  ];
}

/** Run every start-up step once, in order. A missing step is skipped, not fatal. */
export function runInitSteps() {
  const functions = stepFunctions();
  for (const [name, label] of stepTable()) {
    const fn = functions[name];
    if (typeof fn === 'function') {
      safeInit(fn, label);
    } else {
      console.warn(`[CS] Skipping ${label}: ${name} not found`);
    }
  }
}
