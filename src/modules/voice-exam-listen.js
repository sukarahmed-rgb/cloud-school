// @ts-check
// Listening for the spoken command during a voice exam.
import { speak } from './speech.js';
import { __ } from './i18n.js';
import { listenForSpeech } from './speech-recognition.js';
import { selectQuizOption } from './quizzes.js';
import {
  voiceExamActive,
  voiceExamListening,
  setVoiceExamListening,
  updateVoiceExamStatus,
} from './voice-exam-state.js';
import {
  pendingSubmit,
  pendingOption,
  setPendingSubmit,
  setPendingOption,
} from './voice-exam-pending.js';
import { readCurrentQuizAloud } from './voice-exam-read.js';
import { confirmVoiceSubmit, doVoiceSubmit } from './voice-exam-submit.js';
import { chooseOption } from './voice-exam-options.js';

/** True when the heard text is this command, in its translated or literal form. */
function isCommand(normalized, key, ...words) {
  return normalized === __(key) || words.includes(normalized);
}

function listenAgain(delay) {
  setTimeout(function () {
    startVoiceExamListening();
  }, delay);
}

function setStatus(text) {
  const statusEl = document.getElementById('voice-exam-status');
  if (statusEl) {
    statusEl.textContent = text;
  }
}

/** The answer said "yes": finish whichever step was waiting for it. */
function acceptYes() {
  if (pendingSubmit) {
    setPendingSubmit(false);
    doVoiceSubmit();
    return;
  }
  if (pendingOption) {
    const opt = pendingOption;
    setPendingOption(null);
    selectQuizOption(opt);
    speak(__('voiceExamConfirmed'));
    listenAgain(1000);
    return;
  }
  listenAgain(500);
}

/** The fixed commands: repeat, submit, cancel, yes, no. */
function handleCommand(normalized) {
  if (isCommand(normalized, 'voiceExamCommandRepeat', 'repeat', 'كرر', 'اعادة')) {
    speak(__('voiceExamRepeat'));
    setTimeout(function () {
      readCurrentQuizAloud();
    }, 1000);
    return true;
  }
  if (isCommand(normalized, 'voiceExamCommandSubmit', 'submit', 'إرسال', 'ارسال')) {
    confirmVoiceSubmit();
    return true;
  }
  if (isCommand(normalized, 'voiceExamCommandCancel', 'cancel', 'إلغاء', 'الغاء')) {
    speak(__('voiceExamCancelled'));
    listenAgain(1000);
    return true;
  }
  if (isCommand(normalized, 'voiceExamCommandYes', 'yes', 'نعم')) {
    acceptYes();
    return true;
  }
  if (isCommand(normalized, 'voiceExamCommandNo', 'no', 'لا')) {
    setPendingSubmit(false);
    setPendingOption(null);
    speak(__('voiceExamCancelled'));
    listenAgain(1000);
    return true;
  }
  return false;
}

/** One spoken turn: a command, an option, or the essay answer. */
function handleHeard(text) {
  setVoiceExamListening(false);
  if (!voiceExamActive) {
    return;
  }
  if (!text || !text.trim()) {
    speak(__('dialogicRetry'));
    listenAgain(1000);
    return;
  }
  const normalized = text.trim().toLowerCase();
  setStatus(__('voiceExamHeard', normalized));
  if (handleCommand(normalized)) {
    return;
  }
  if (chooseOption(normalized, listenAgain)) {
    return;
  }
  speak(__('voiceExamEssayRecorded'));
  listenAgain(1000);
}

export function startVoiceExamListening() {
  if (!voiceExamActive || voiceExamListening) {
    return;
  }
  setVoiceExamListening(true);
  setStatus(__('voiceExamListening'));
  speak(__('voiceExamListening'));
  updateVoiceExamStatus(__('voiceExamHelp'));
  listenForSpeech(handleHeard, 15000);
}
