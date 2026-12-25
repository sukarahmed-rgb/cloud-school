// @ts-check
// The teacher and admin forms.
import { toggleTeacherQuizType, handleTeacherAddBook, handleTeacherAddQuiz } from '../teacher-management.js';

export function bindTeacher(deps) {
  document.getElementById('teacher-quiz-type')?.addEventListener('change', toggleTeacherQuizType);
  document
    .querySelector('[data-action="teacher-book-form"]')
    ?.addEventListener('submit', handleTeacherAddBook);
  document
    .querySelector('[data-action="teacher-quiz-form"]')
    ?.addEventListener('submit', handleTeacherAddQuiz);
  document
    .querySelector('[data-action="admin-student-form"]')
    ?.addEventListener('submit', deps.handleAdminCreateStudent);
}
