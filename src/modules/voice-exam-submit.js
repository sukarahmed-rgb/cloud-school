// @ts-check
// Submitting the voice exam, after the student confirms it by voice.
import { speak } from './speech.js';
import { __ } from './i18n.js';
import { listenForSpeech } from './speech-recognition.js';
import { submitQuizAnswer } from './quizzes.js';
import {
  voiceExamActive,
  setVoiceExamListening,
  setVoiceExamActive,
  updateVoiceExamStatus,
} from './voice-exam-state.js';
import { setPendingSubmit } from './voice-exam-pending.js';
import { startVoiceExamListening } from './voice-exam-listen.js';

function listenAgain(delay) {
  setTimeout(function () {
    startVoiceExamListening();
  }, delay);
}

export function confirmVoiceSubmit() {
  setPendingSubmit(true);
  speak(__('voiceExamSubmitConfirm'));
  updateVoiceExamStatus(__('voiceExamSubmitConfirm'));
  setVoiceExamListening(true);
  listenForSpeech(function (text) {
    setVoiceExamListening(false);
    if (!voiceExamActive) {
      return;
    }
    const ct = text ? text.trim().toLowerCase() : '';
    setPendingSubmit(false);
    if (ct === __('voiceExamCommandYes') || ct === 'yes' || ct === 'نعم') {
      doVoiceSubmit();
    } else {
      speak(__('voiceExamCancelled'));
      listenAgain(1000);
    }
  }, 8000);
}

/** Reset the toggle button and status line once the answer is in. */
function showSubmitted() {
  const toggleBtn = document.getElementById('btn-voice-exam-toggle');
  if (toggleBtn) {
    toggleBtn.textContent = __('voiceExamActivate');
    toggleBtn.classList.remove('bg-red-600', 'animate-pulse');
    toggleBtn.classList.add('bg-yellow-500');
  }
  const statusEl = document.getElementById('voice-exam-status');
  if (statusEl) {
    statusEl.textContent = __('voiceExamSubmitted');
  }
}

export function doVoiceSubmit() {
  if (typeof submitQuizAnswer !== 'function') {
    return;
  }
  submitQuizAnswer();
  speak(__('voiceExamSubmitted'));
  setVoiceExamActive(false);
  showSubmitted();
}
