// @ts-check
// The student's next-step card: next lesson, drafts, one assignment, results.
import { localData, getCurrentUserSession } from './app-state.js';
import { contentPath, readJourney, isPublished } from './journey-state.js';
import { hasConfirmedGrade } from './analytics.js';
import { node, button } from './journey-dom.js';
import { renderResults } from './journey-results.js';

function buildSection() {
  const section = node('section', '', null);
  section.id = 'learning-journey';
  section.className = 'card p-6 my-4 rounded-xl border-2';
  section.setAttribute('aria-labelledby', 'journey-heading');
  const heading = node('h2', 'خطوتي التالية', section);
  heading.id = 'journey-heading';
  heading.tabIndex = -1;
  heading.className = 'text-2xl font-bold';
  return section;
}

function renderNextLesson(section, state, books) {
  const next =
    books.find((b) => b.id === state.lastLesson && !state.lessons[b.id]?.completed) ||
    books.find((b) => !state.lessons[b.id]?.completed);
  if (next) {
    node('p', contentPath(next), section);
    node('p', next.title, section);
    button(state.lessons[next.id] ? 'أكمل الدرس' : 'ابدأ الدرس', section, () => {
      import('./journey-lesson.js').then((m) => m.openLesson(next.id));
    });
  } else {
    node(
      'p',
      books.length
        ? 'أنهيت الدروس المتاحة. راجع واجباتك أو استمع مرة أخرى.'
        : 'لم يضف المدرس دروسا بعد.',
      section,
    );
  }
}

function renderDrafts(section, state) {
  const drafts = Object.keys(state.drafts).filter(
    (id) =>
      localData.assignments.some((a) => a.id === id && isPublished(a)) &&
      !localData.submissions.some(
        (s) => s.quizId === id && (hasConfirmedGrade(s) || s.syncStatus === 'sent'),
      ),
  );
  if (drafts.length) {
    node('p', `لديك ${drafts.length} إجابة محفوظة على هذا الجهاز ولم تسلم بعد.`, section);
  }
}

function renderTodo(section, state, launchAssignment) {
  const assignments = localData.assignments.filter(isPublished);
  const todo = assignments.find(
    (a) => !localData.submissions.some((s) => s.quizId === a.id && s.syncStatus !== 'failed'),
  );
  if (todo) {
    button(`واجب: ${todo.title}${state.drafts[todo.id] ? ' (مسودة محفوظة)' : ''}`, section, () =>
      launchAssignment(todo.id),
    );
  }
}

export function renderLearningJourney() {
  document.getElementById('learning-journey')?.remove();
  if (getCurrentUserSession()?.role !== 'student') {
    return;
  }
  const view = document.getElementById('view-student');
  if (!view) {
    return;
  }
  const section = buildSection();
  const state = readJourney();
  const books = localData.books.filter(isPublished);
  renderNextLesson(section, state, books);
  renderDrafts(section, state);
  renderTodo(section, state, launchAssignment);
  renderResults(section, launchAssignment);
  view.prepend(section);
}

export async function launchAssignment(id) {
  const { openStudentSection } = await import('./router.js');
  const { startQuiz } = await import('./quizzes.js');
  openStudentSection('assignments');
  startQuiz(id);
}
