// @ts-check
// The teacher's forms: adding a lesson or a quiz.
import { readContentFields, refreshContentViews } from './content-studio.js';
import { localData } from './app-state.js';
import { saveLocalData } from './local-data.js';
import { speak } from './speech.js';
import { __ } from './i18n.js';
import { saveBookToFirebase, saveQuizToFirebase } from './teacher-firebase.js';

/** Toggle between MCQ and text quiz fields */
export function toggleTeacherQuizType() {
  const type = /** @type {HTMLSelectElement} */ (document.getElementById('teacher-quiz-type'))
    .value;
  if (type === 'mcq') {
    document.getElementById('teacher-mcq-fields').classList.remove('hidden');
    document.getElementById('teacher-text-fields').classList.add('hidden');
  } else {
    document.getElementById('teacher-mcq-fields').classList.add('hidden');
    document.getElementById('teacher-text-fields').classList.remove('hidden');
  }
}

/**
 * @param {Event} e
 */
export function handleTeacherAddBook(e) {
  e.preventDefault();
  const title = /** @type {HTMLInputElement} */ (document.getElementById('teacher-book-title'))
    .value;
  const content = /** @type {HTMLInputElement} */ (document.getElementById('teacher-book-content'))
    .value;
  const audio = /** @type {HTMLInputElement} */ (document.getElementById('teacher-book-audio'))
    .value;

  const classId = /** @type {HTMLSelectElement|null} */ (
    document
      .getElementById('teacher-book-title')
      ?.closest('form')
      ?.querySelector('select[name=classId]')
  )?.value;
  const newBook = { ...readContentFields(document.getElementById('teacher-book-title')?.closest('form')), classId, id: `b${localData.books.length + 1}`, title, content, audio };
  localData.books.push(newBook);
  saveLocalData();

  saveBookToFirebase(newBook);
  speak(newBook.publicationStatus === 'draft' ? 'تم حفظ مسودة الدرس' : __('bookPublished'));
  refreshContentViews();
  const form = /** @type {HTMLFormElement|null} */ (e.target);
  if (form) {
    form.reset();
  }
}

/**
 * @param {Event} e
 */

/** Read the quiz fields into a new assignment record. */
function readQuizForm() {
  const title = /** @type {HTMLInputElement} */ (document.getElementById('teacher-quiz-title'))
    .value;
  const type = /** @type {HTMLSelectElement} */ (document.getElementById('teacher-quiz-type'))
    .value;

  const newQuiz = /** @type {Assignment} */ ({
    classId: /** @type {HTMLSelectElement|null} */ (
      document
        .getElementById('teacher-quiz-title')
        ?.closest('form')
        ?.querySelector('select[name=classId]')
    )?.value,
    id: `a${localData.assignments.length + 1}`,
    title,
    type,
    ...readContentFields(document.getElementById('teacher-quiz-title')?.closest('form')),
  });

  if (type === 'mcq') {
    newQuiz.question = /** @type {HTMLInputElement} */ (
      document.getElementById('teacher-quiz-q')
    ).value;
    newQuiz.options = {
      A: /** @type {HTMLInputElement} */ (document.getElementById('teacher-quiz-oa')).value,
      B: /** @type {HTMLInputElement} */ (document.getElementById('teacher-quiz-ob')).value,
      C: /** @type {HTMLInputElement} */ (document.getElementById('teacher-quiz-oc')).value,
      D: /** @type {HTMLInputElement} */ (document.getElementById('teacher-quiz-od')).value,
    };
    newQuiz.correct = /** @type {HTMLInputElement} */ (
      document.getElementById('teacher-quiz-correct')
    ).value;
  } else {
    newQuiz.question = /** @type {HTMLInputElement} */ (
      document.getElementById('teacher-quiz-text-q')
    ).value;
    newQuiz.ideal = /** @type {HTMLInputElement} */ (
      document.getElementById('teacher-quiz-ideal-ans')
    ).value;
  }
  return newQuiz;
}

export function handleTeacherAddQuiz(e) {
  e.preventDefault();
  const newQuiz = readQuizForm();
  localData.assignments.push(newQuiz);
  saveLocalData();
  saveQuizToFirebase(newQuiz);
  speak(newQuiz.publicationStatus === 'draft' ? 'تم حفظ مسودة الواجب' : __('quizPublished'));
  refreshContentViews();
  const form = /** @type {HTMLFormElement|null} */ (e.target);
  if (form) {
    form.reset();
  }
}
