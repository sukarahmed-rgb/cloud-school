// @ts-check
// The quiz's mutable state: which quiz is open, which option is picked, and
// the countdown that belongs to it.
import { saveAnswerDraft } from './journey-state.js';

/** @type {string|null} */
export let selectedQuizId = null;
/** @type {string|null} */
export let selectedOption = null;
/** @type {number|null} */
export let quizTimerInterval = null;
/** @type {string|null} */
export let quizOwner = null;

export function setSelectedQuizId(value) {
  selectedQuizId = value;
}

export function setSelectedOption(value) {
  selectedOption = value;
}

export function setQuizOwner(value) {
  quizOwner = value;
}

export function setQuizTimerInterval(value) {
  quizTimerInterval = value;
}

/** Clear the active quiz timer */
export function clearQuizTimer() {
  if (quizTimerInterval) {
    clearInterval(quizTimerInterval);
    setQuizTimerInterval(null);
  }
}


export function updateDraft(id, answer) {
  const saved = saveAnswerDraft(id, answer);
  const status = document.getElementById('answer-draft-status');
  if (status) {
    status.textContent = saved
      ? 'المسودة محفوظة على هذا الجهاز فقط، لم تسلم بعد.'
      : 'تعذر حفظ المسودة على الجهاز. لا تغلق الصفحة قبل حفظ إجابتك.';
  }
}
