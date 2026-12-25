// @ts-check
// The lesson reader: one paragraph at a time, the recording, and the practice.
import { localData, getAccountStorageKey } from './app-state.js';
import { contentPath, readJourney, markLesson, isPublished } from './journey-state.js';
import { speak } from './speech.js';
import { node, button } from './journey-dom.js';
import { addAudioPlayer } from './journey-audio.js';
import { renderLearningJourney } from './journey-render.js';

/** The reader shell: where the lesson sits and its title. */
function buildReader(book) {
  const section = node(
    'section',
    '',
    document.getElementById('learning-journey') || document.getElementById('view-student'),
  );
  section.id = 'journey-reader';
  section.className = 'p-4 my-4 border-2 rounded';
  node('p', contentPath(book), section);
  const heading = node('h3', book.title, section);
  heading.tabIndex = -1;
  heading.className = 'text-xl font-bold';
  return { section, heading };
}

/** Split the lesson into paragraphs, and resume where the student stopped. */
function lessonParagraphs(book, id) {
  const paragraphs = (book.content || '').split(/\n+/).filter(Boolean);
  if (!paragraphs.length) {
    paragraphs.push('لا يوجد نص لهذا الدرس.');
  }
  const saved = readJourney().lessons[id]?.paragraph || 0;
  const index = Math.min(Math.max(0, saved), paragraphs.length - 1);
  return { paragraphs, index };
}

/** The previous / listen / next controls. Returns the function that draws. */
function addParagraphPager(section, book, id, owner) {
  const { paragraphs, index: start } = lessonParagraphs(book, id);
  let index = start;
  const progress = node('p', '', section);
  progress.setAttribute('role', 'status');
  const text = node('p', '', section);
  text.className = 'my-4';
  const show = () => {
    if (getAccountStorageKey() !== owner) {
      return;
    }
    text.textContent = paragraphs[index];
    progress.textContent = `جزء ${index + 1} من ${paragraphs.length}`;
    markLesson(id, { paragraph: index });
  };
  button('الجزء السابق', section, () => {
    index = Math.max(0, index - 1);
    show();
  });
  button('استمع إلى الجزء', section, () => speak(paragraphs[index]));
  button('الجزء التالي', section, () => {
    index = Math.min(paragraphs.length - 1, index + 1);
    show();
  });
  return show;
}

/** Mark the lesson done and go back to the journey card. */
function addFinishButton(section, id, owner) {
  button('أنهيت قراءة الدرس', section, () => {
    if (getAccountStorageKey() !== owner) {
      return;
    }
    markLesson(id, { completed: true });
    renderLearningJourney();
    document.getElementById('journey-heading')?.focus();
  });
}

/** One practice button per published assignment of this lesson. */
function addPracticeButtons(section, id) {
  for (const a of localData.assignments.filter((a) => a.lessonId === id && isPublished(a))) {
    button(`تدرب: ${a.title}`, section, () => {
      import('./journey-render.js').then((m) => m.launchAssignment(a.id));
    });
  }
}

export function openLesson(id) {
  const book = localData.books.find((b) => b.id === id && isPublished(b));
  if (!book) {
    return;
  }
  const owner = getAccountStorageKey();
  document.getElementById('journey-reader')?.remove();
  const { section, heading } = buildReader(book);
  const show = addParagraphPager(section, book, id, owner);
  addAudioPlayer(book, section, owner, id);
  addFinishButton(section, id, owner);
  addPracticeButtons(section, id);
  show();
  heading.focus();
}
