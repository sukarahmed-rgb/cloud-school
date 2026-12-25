// @ts-check
// Opening a quiz: the question, any saved draft, and the countdown.
import { localData, getAccountStorageKey } from './app-state.js';
import { readJourney, isPublished } from './journey-state.js';
import { __ } from './i18n.js';
import { speak, setupAccessibleVoices } from './speech.js';
import { voiceExamActive, setVoiceExamQuizId } from './voice-exam-state.js';
import {
  setSelectedQuizId,
  setSelectedOption,
  setQuizOwner,
  selectedQuizId,
  updateDraft,
} from './quiz-state.js';
import { selectQuizOption } from './quiz-answer.js';
import { showDraftStatus, startQuizTimer } from './quiz-timer.js';

/** Show a multiple-choice question and its four options. */
function showMcqQuestion(quiz) {
    document.getElementById('quiz-question-container').classList.remove('hidden');
    document.getElementById('quiz-text-input-section').classList.add('hidden');

    document.getElementById('quiz-question-text').textContent = quiz.question;
    document.getElementById('btn-opt-A').querySelector('span').textContent =
      `${__('optA')} ${quiz.options.A}`;
    document.getElementById('btn-opt-B').querySelector('span').textContent =
      `${__('optB')} ${quiz.options.B}`;
    document.getElementById('btn-opt-C').querySelector('span').textContent =
      `${__('optC')} ${quiz.options.C}`;
    document.getElementById('btn-opt-D').querySelector('span').textContent =
      `${__('optD')} ${quiz.options.D}`;

    // True/false questions only have A and B: hide empty options so a screen reader never lands on a blank button.
    for (const key of ['A', 'B', 'C', 'D']) {
      document.getElementById(`btn-opt-${key}`).classList.toggle('hidden', !quiz.options[key]);
    }

    speak(__('quizStarted', quiz.title, quiz.question));
}

/** Show the essay prompt instead of the options. */
function showEssayQuestion(quiz) {
    document.getElementById('quiz-question-container').classList.add('hidden');
    document.getElementById('quiz-text-input-section').classList.remove('hidden');

    /** @type {HTMLTextAreaElement} */ (
      document.getElementById('assignment-student-answer')
    ).value = '';
    document.getElementById('braille-evaluation-box').classList.add('hidden');
    speak(__('essayStarted', quiz.question));
}

/** Put a saved multiple-choice answer back on screen. */
function restoreMcqDraft(draft) {
  ['A', 'B', 'C', 'D'].forEach((opt) =>
    document.getElementById(`btn-opt-${opt}`).classList.remove('bg-yellow-400', 'text-black'),
  );
  if (draft?.answer && ['A', 'B', 'C', 'D'].includes(draft.answer)) {
    selectQuizOption(draft.answer);
  }
}

/** Restore the essay text, and keep saving it while the student types. */
function restoreEssayDraft(draft, quizId) {
  const input = /** @type {HTMLTextAreaElement} */ (
    document.getElementById('assignment-student-answer')
  );
  input.value = draft?.answer || '';
  const owner = getAccountStorageKey();
  input.oninput = () => {
    if (getAccountStorageKey() === owner && selectedQuizId === quizId) {
      updateDraft(quizId, input.value);
    }
  };
}

/**
 * @param {string} quizId
 */
/** Open the active-quiz panel and put the right question type in it. */
function presentQuiz(quiz, draft, quizId) {
  document.getElementById('active-quiz-panel').classList.remove('hidden');
  document.getElementById('active-quiz-title').textContent = quiz.title;
  if (quiz.type === 'mcq') {
    showMcqQuestion(quiz);
    restoreMcqDraft(draft);
  } else {
    showEssayQuestion(quiz);
    restoreEssayDraft(draft, quizId);
  }
}

export function startQuiz(quizId) {
  setSelectedQuizId(quizId);
  setQuizOwner(getAccountStorageKey());
  setSelectedOption(null);
  setVoiceExamQuizId(quizId);
  const quiz = localData.assignments.find((a) => a.id === quizId);
  if (!quiz || !isPublished(quiz)) {
    return;
  }
  const draft = readJourney().drafts[quizId];

  presentQuiz(quiz, draft, quizId);
  showDraftStatus(draft);
  startQuizTimer();
  document.getElementById('active-quiz-panel').scrollIntoView({ behavior: 'smooth' });
  setTimeout(setupAccessibleVoices, 200);
  if (voiceExamActive) {
    setTimeout(function () {
      import('./voice-exam-listening.js').then((m) => m.readCurrentQuizAloud());
    }, 2000);
  }
}


