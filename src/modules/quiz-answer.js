// @ts-check
// Picking an option and handing the answer in.
import { saveSubmissionToFirebase } from './teacher-management.js';
import { localData, getCurrentUserSession, getAccountStorageKey } from './app-state.js';
import { saveLocalData } from './local-data.js';
import { __ } from './i18n.js';
import { speak } from './speech.js';
import { addNotification } from './notifications.js';
import {
  selectedQuizId,
  selectedOption,
  quizTimerInterval,
  quizOwner,
  setSelectedOption,
  setSelectedQuizId,
  updateDraft,
} from './quiz-state.js';

/**
 * @param {string} option
 */
export function selectQuizOption(option) {
  setSelectedOption(option);
  if (selectedQuizId) {
    updateDraft(selectedQuizId, option);
  }
  speak(__('quizOptionSelected', option));

  ['A', 'B', 'C', 'D'].forEach((opt) => {
    const btn = document.getElementById(`btn-opt-${opt}`);
    if (opt === option) {
      btn.classList.add('bg-yellow-400', 'text-black');
    } else {
      btn.classList.remove('bg-yellow-400', 'text-black');
    }
  });
}


/** Submit the current quiz answer */
/** The record we hand to the school, with the local score where it applies. */
function buildSubmission(quiz, finalAnswer, score) {
  const session = getCurrentUserSession();
  return {
    studentName: session?.name || __('fallbackStudent'),
    studentContact: session?.contact || '0555555555',
    parentContact: session?.parentContact || 'parent@cloudschool.com',
    quizId: selectedQuizId,
    quizTitle: quiz.title,
    studentAnswer: finalAnswer,
    initialScore: session?.serverAuth ? undefined : score,
    graderFeedback: quiz.type === 'mcq' ? __('autoGradingFeedback') : __('awaitingAIGrading'),
    timestamp: new Date().toLocaleTimeString('ar-EG'),
  };
}

/** Tell the teacher side that an answer arrived, and celebrate a good score. */
function notifySubmission(submission, score) {
  addNotification(
    __('notifNewAnswer'),
    `${submission.studentName} ${__('notifQuizDone')} ${submission.quizTitle || ''} ${__('notifScored')} ${score}%`,
    'submission',
  );
  if (score >= 80) {
    addNotification(
      __('notifAchievement'),
      `${submission.studentName} ${__('notifScoredAchievement')} ${score}% ${__('notifInQuiz')} ${submission.quizTitle || ''}!`,
      'achievement',
    );
  }
}

/** Read and score the answer, or say what is missing. */
function gradeAnswer(quiz) {
  if (quiz.type === 'mcq') {
    if (!selectedOption) {
      speak(__('quizSelectOption'));
      return null;
    }
    return { finalAnswer: selectedOption, score: selectedOption === quiz.correct ? 100 : 0 };
  }
  const finalAnswer = /** @type {HTMLTextAreaElement} */ (
    document.getElementById('assignment-student-answer')
  ).value.trim();
  if (!finalAnswer) {
    speak(__('quizEmptyAnswer'));
    return null;
  }
  return { finalAnswer, score: finalAnswer.length > 10 ? 90 : 50 };
}

export function submitQuizAnswer() {
  if (getAccountStorageKey() !== quizOwner) {
    return;
  }
  if (quizTimerInterval) {
    clearInterval(quizTimerInterval);
  }
  const quiz = localData.assignments.find((a) => a.id === selectedQuizId);
  if (!quiz) {
    return;
  }
  const graded = gradeAnswer(quiz);
  if (!graded) {
    return;
  }
  const session = getCurrentUserSession();
  const submission = buildSubmission(quiz, graded.finalAnswer, graded.score);
  localData.submissions.unshift(submission);
  saveLocalData();
  saveSubmissionToFirebase(submission);
  if (session?.serverAuth) {
    import('./learning-journey.js').then((m) => m.renderLearningJourney());
    speak('جاري إرسال الإجابة. الدرجة النهائية بعد مراجعة المدرس.');
    closeQuizPanel();
    return;
  }
  notifySubmission(submission, graded.score);
  speak(__('quizSubmitted'));
  closeQuizPanel();
}

/** Hide the quiz and forget which one was open. */
function closeQuizPanel() {
  document.getElementById('active-quiz-panel').classList.add('hidden');
  setSelectedQuizId(null);
}
