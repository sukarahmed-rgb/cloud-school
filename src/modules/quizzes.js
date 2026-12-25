// @ts-check
// Public surface of the quiz. The steps live in the sibling modules.
import { clearQuizTimer, setSelectedQuizId, setSelectedOption, setQuizOwner } from './quiz-state.js';

export {
  selectedQuizId,
  selectedOption,
  quizTimerInterval,
  clearQuizTimer,
} from './quiz-state.js';
export { renderStudentAssignments } from './quiz-list.js';
export { startQuiz } from './quiz-start.js';
export { selectQuizOption, submitQuizAnswer } from './quiz-answer.js';

window.addEventListener('school-account-changed', () => {
  clearQuizTimer();
  setSelectedQuizId(null);
  setSelectedOption(null);
  setQuizOwner(null);
  document.getElementById('active-quiz-panel')?.classList.add('hidden');
  const input = /** @type {HTMLTextAreaElement|null} */ (
    document.getElementById('assignment-student-answer')
  );
  if (input) {
    input.value = '';
  }
});
