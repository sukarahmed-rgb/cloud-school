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
      return 'استخدم أسلوباً مبسطاً جداً مناسباً للأطفال، مع أمثلة يومية ملموسة، وتشجيع مستمر.';
    case 'teen':
      return 'استخدم أسلوباً شبابياً مناسباً للمراهقين، مع تحديات فكرية مناسبة، ولغة واضحة لكنها غير طفولية.';
    case 'adult':
      return 'استخدم أسلوباً أكاديمياً رصيناً مناسباً للبالغين، مع تحليل عميق ومصطلحات دقيقة.';
    default:
      if (age < 12) {
        return 'استخدم أسلوباً مبسطاً جداً مناسباً للأطفال.';
      }
      if (age < 18) {
        return 'استخدم أسلوباً مناسباً للمراهقين، واضح وجذاب.';
      }
      return 'استخدم أسلوباً أكاديمياً مناسباً للبالغين.';
  }
}
