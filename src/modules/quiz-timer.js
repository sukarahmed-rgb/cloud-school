// @ts-check
// The quiz countdown and the draft-status line under the question.
import { __ } from './i18n.js';
import { speak, screenReaderMode } from './speech.js';
import { announceToScreenReader } from './ui-core.js';
import { quizTimerInterval, setQuizTimerInterval } from './quiz-state.js';

/** Say whether a draft was restored or a fresh one will be written. */
export function showDraftStatus(draft) {
  let draftStatus = document.getElementById('answer-draft-status');
  if (!draftStatus) {
    draftStatus = document.createElement('p');
    draftStatus.id = 'answer-draft-status';
    draftStatus.setAttribute('role', 'status');
    document.getElementById('active-quiz-panel').append(draftStatus);
  }
  draftStatus.textContent = draft
    ? 'تم استرجاع مسودة محفوظة على هذا الجهاز. لم تسلم بعد.'
    : 'تكتب الإجابة وتحفظ كمسودة على هذا الجهاز. لا تسلم إلا عند الضغط على التسليم.';
}

/** One second of the countdown: the display, the warnings, and the end. */
function tickTimer(timerDisplay, state) {
  state.totalSecondsLeft -= 1;
  const mins = Math.floor(state.totalSecondsLeft / 60);
  const secs = state.totalSecondsLeft % 60;
  timerDisplay.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  if (secs === 0 && mins !== state.lastSpokenMinute) {
    state.lastSpokenMinute = mins;
    announceToScreenReader(__('quizTimeRemaining', mins));
    if (mins > 0 && !screenReaderMode) {
      speak(__('quizTimeRemaining', mins));
    }
  }
  warnOnTimeLeft(state.totalSecondsLeft);
  if (state.totalSecondsLeft <= 0) {
    clearInterval(quizTimerInterval);
    speak(
      'انتهى وقت التدريب. احتفظنا بمسودتك على الجهاز إن كان الحفظ متاحا. راجع إجابتك واضغط التسليم بنفسك.',
    );
  }
}

/** The three spoken warnings as the ten minutes run out. */
function warnOnTimeLeft(totalSecondsLeft) {
  if (totalSecondsLeft === 5 * 60) {
    speak(__('quizWarn5min'));
  } else if (totalSecondsLeft === 60) {
    speak(__('quizWarn1min'));
  } else if (totalSecondsLeft === 10) {
    speak(__('quizWarn10sec'));
  }
}

/** The ten-minute countdown, with the spoken warnings. */
export function startQuizTimer() {
  const state = { totalSecondsLeft: 10 * 60, lastSpokenMinute: 10 };
  const timerDisplay = document.getElementById('active-quiz-timer');
  timerDisplay.textContent = '10:00';
  if (quizTimerInterval) {
    clearInterval(quizTimerInterval);
  }
  setQuizTimerInterval(setInterval(() => tickTimer(timerDisplay, state), 1000));
}
