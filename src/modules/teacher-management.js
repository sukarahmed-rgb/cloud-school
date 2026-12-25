// @ts-check
// Public surface of the teacher screens. The forms and the saving live in the
// sibling modules.
export { toggleTeacherQuizType, handleTeacherAddBook, handleTeacherAddQuiz } from './teacher-forms.js';
export {
  saveBookToFirebase,
  saveQuizToFirebase,
  saveSubmissionToFirebase,
  saveStudentToFirebase,
} from './teacher-firebase.js';

/** Render the teacher dashboard */
export function renderTeacherDashboard() {
  import('./dashboards/teacher-dashboard.js').then((m) => m.renderTeacherDashboard());
}

/** Render the teacher submissions list */
export function renderTeacherSubmissions() {
  import('./dashboards/teacher-dashboard.js').then((m) => m.renderTeacherSubmissions());
}

export function renderGradeDistribution() {}
export function renderStudentPerformanceTable() {}
export function generateTeacherReport() {}
