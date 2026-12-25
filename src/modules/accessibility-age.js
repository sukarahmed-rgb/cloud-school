// @ts-check
// Age level: the reading/writing tone used for AI answers and speech.
import { __ } from './i18n.js';
import { speak } from './speech.js';
import { getCurrentUserSession } from './app-state.js';

/** @type {string} */
export let currentAgeLevel = localStorage.getItem('cloudSchoolAgeLevel') || 'auto';

/** Initialize the age level toggle button */
export function setupAgeLevel() {
  const btn = document.getElementById('btn-age-level');
  if (!btn) {
    return;
  }
  updateAgeLevelButton();
  btn.addEventListener('click', function () {
    toggleAgeLevel();
  });
}

/** Cycle to the next age level */
export function toggleAgeLevel() {
  const levels = ['auto', 'child', 'teen', 'adult'];
  const labels = {
    auto: __('ageLevelAuto'),
    child: __('ageLevelChild'),
    teen: __('ageLevelTeen'),
    adult: __('ageLevelAdult'),
  };
  const idx = levels.indexOf(currentAgeLevel);
  currentAgeLevel = levels[(idx + 1) % levels.length];
  localStorage.setItem('cloudSchoolAgeLevel', currentAgeLevel);
  updateAgeLevelButton();
  speak(__('ageSet', labels[currentAgeLevel]));
}

/** Update the age level button label */
export function updateAgeLevelButton() {
  const btn = document.getElementById('btn-age-level');
  const labels = {
    auto: __('ageLevelAuto'),
    child: __('ageLevelChild'),
    teen: __('ageLevelTeen'),
    adult: __('ageLevelAdult'),
  };
  if (btn) {
    btn.textContent = __('ageButton', labels[currentAgeLevel] || __('ageLevelAuto'));
  }
}

/** @returns {string} */
export function getAgeTone() {
  const age = getCurrentUserSession()?.age || 14;
  switch (currentAgeLevel) {
    case 'child':
      return '\u0627\u0633\u062A\u062E\u062F\u0645 \u0623\u0633\u0644\u0648\u0628\u0627\u064B \u0645\u0628\u0633\u0637\u0627\u064B \u062C\u062F\u0627\u064B \u0645\u0646\u0627\u0633\u0628\u0627\u064B \u0644\u0644\u0623\u0637\u0641\u0627\u0644\u060C \u0645\u0639 \u0623\u0645\u062B\u0644\u0629 \u064A\u0648\u0645\u064A\u0629 \u0645\u0644\u0645\u0648\u0633\u0629\u060C \u0648\u062A\u0634\u062C\u064A\u0639 \u0645\u0633\u062A\u0645\u0631.';
    case 'teen':
      return '\u0627\u0633\u062A\u062E\u062F\u0645 \u0623\u0633\u0644\u0648\u0628\u0627\u064B \u0634\u0628\u0627\u0628\u064A\u0627\u064B \u0645\u0646\u0627\u0633\u0628\u0627\u064B \u0644\u0644\u0645\u0631\u0627\u0647\u0642\u064A\u0646\u060C \u0645\u0639 \u062A\u062D\u062F\u064A\u0627\u062A \u0641\u0643\u0631\u064A\u0629 \u0645\u0646\u0627\u0633\u0628\u0629\u060C \u0648\u0644\u063A\u0629 \u0648\u0627\u0636\u062D\u0629 \u0644\u0643\u0646\u0647\u0627 \u063A\u064A\u0631 \u0637\u0641\u0648\u0644\u064A\u0629.';
    case 'adult':
      return '\u0627\u0633\u062A\u062E\u062F\u0645 \u0623\u0633\u0644\u0648\u0628\u0627\u064B \u0623\u0643\u0627\u062F\u064A\u0645\u064A\u0627\u064B \u0631\u0635\u064A\u0646\u0627\u064B \u0645\u0646\u0627\u0633\u0628\u0627\u064B \u0644\u0644\u0628\u0627\u0644\u063A\u064A\u0646\u060C \u0645\u0639 \u062A\u062D\u0644\u064A\u0644 \u0639\u0645\u064A\u0642 \u0648\u0645\u0635\u0637\u0644\u062D\u0627\u062A \u062F\u0642\u064A\u0642\u0629.';
    default:
      if (age < 12) {
        return '\u0627\u0633\u062A\u062E\u062F\u0645 \u0623\u0633\u0644\u0648\u0628\u0627\u064B \u0645\u0628\u0633\u0637\u0627\u064B \u062C\u062F\u0627\u064B \u0645\u0646\u0627\u0633\u0628\u0627\u064B \u0644\u0644\u0623\u0637\u0641\u0627\u0644.';
      }
      if (age < 18) {
        return '\u0627\u0633\u062A\u062E\u062F\u0645 \u0623\u0633\u0644\u0648\u0628\u0627\u064B \u0645\u0646\u0627\u0633\u0628\u0627\u064B \u0644\u0644\u0645\u0631\u0627\u0647\u0642\u064A\u0646\u060C \u0648\u0627\u0636\u062D \u0648\u062C\u0630\u0627\u0628.';
      }
      return '\u0627\u0633\u062A\u062E\u062F\u0645 \u0623\u0633\u0644\u0648\u0628\u0627\u064B \u0623\u0643\u0627\u062F\u064A\u0645\u064A\u0627\u064B \u0645\u0646\u0627\u0633\u0628\u0627\u064B \u0644\u0644\u0628\u0627\u0644\u063A\u064A\u0646.';
  }
}
