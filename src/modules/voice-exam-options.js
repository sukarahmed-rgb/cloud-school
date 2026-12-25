// @ts-check
// The spoken words that pick one of the four quiz options, and the
// confirmation the student gives before it is chosen.
import { speak } from './speech.js';
import { __ } from './i18n.js';
import { listenForSpeech } from './speech-recognition.js';
import { selectQuizOption } from './quizzes.js';
import { voiceExamActive, setVoiceExamListening, updateVoiceExamStatus } from './voice-exam-state.js';
import { setPendingOption } from './voice-exam-pending.js';

/** Spoken letters and numbers, in English and Arabic, for the four options. */
const OPTION_WORDS = {
  1: 'A',
  2: 'B',
  3: 'C',
  4: 'D',
  أ: 'A',
  ب: 'B',
  ج: 'C',
  د: 'D',
  a: 'A',
  b: 'B',
  c: 'C',
  d: 'D',
  one: 'A',
  two: 'B',
  three: 'C',
  four: 'D',
  واحد: 'A',
  اثنين: 'B',
  ثلاثة: 'C',
  أربعة: 'D',
};

/** @param {string} normalized @returns {string|null} A, B, C, D, or null */
function matchOptionWord(normalized) {
  const firstWord = normalized.split(' ')[0];
  return OPTION_WORDS[firstWord] || OPTION_WORDS[normalized] || null;
}

function isYes(text) {
  return text === __('voiceExamCommandYes') || text === 'yes' || text === 'نعم';
}

/** Ask again for an option the student confirmed or rejected by voice. */
function confirmOption(matched, listenAgain) {
  setPendingOption(matched);
  speak(__('voiceExamConfirm', __(`opt${matched}`)));
  updateVoiceExamStatus(__('voiceExamConfirm', __(`opt${matched}`)));
  setVoiceExamListening(true);
  listenForSpeech(function (confirmText) {
    setVoiceExamListening(false);
    if (!voiceExamActive) {
      return;
    }
    const ct = confirmText ? confirmText.trim().toLowerCase() : '';
    if (isYes(ct)) {
      selectQuizOption(matched);
      speak(__('voiceExamConfirmed'));
    } else {
      setPendingOption(null);
      speak(__('voiceExamCancelled'));
    }
    listenAgain(1000);
  }, 8000);
}

/**
 * Match a spoken letter or number to an option, when a quiz is on screen.
 * @param {string} normalized
 * @param {(delay: number) => void} listenAgain
 * @returns {boolean} true when this turn was an option attempt
 */
export function chooseOption(normalized, listenAgain) {
  const quizContainer = document.getElementById('quiz-question-container');
  if (!quizContainer || quizContainer.classList.contains('hidden')) {
    return false;
  }
  const matched = matchOptionWord(normalized);
  if (matched) {
    confirmOption(matched, listenAgain);
  } else {
    speak(__('voiceExamHelp'));
    listenAgain(1000);
  }
  return true;
}
