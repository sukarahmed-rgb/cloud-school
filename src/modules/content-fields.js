// @ts-check
// The content-organisation fields the teacher forms carry.
import { localData } from './app-state.js';
import { contentPath } from './journey-state.js';
import { el, btn } from './content-dom.js';

export function readContentFields(form) {
  return /** @type {any} */ (
    Object.fromEntries(
      ['subject', 'unitTitle', 'lessonTitle', 'lessonId', 'publicationStatus'].map((name) => [
        name,
        form?.querySelector(`[name=${name}]`)?.value ||
          (name === 'publicationStatus' ? 'published' : ''),
      ]),
    )
  );
}

/** The three curriculum fields every record carries. */
function addCurriculumInputs(group) {
  for (const [name, title] of [
    ['subject', 'المادة'],
    ['unitTitle', 'الوحدة'],
    ['lessonTitle', 'الدرس'],
  ]) {
    const label = el('label', title, group);
    label.className = 'block my-2';
    const input = el('input', '', label);
    input.name = name;
    input.className = 'block w-full p-2 border rounded';
    input.maxLength = 200;
  }
}

/** A quiz can point at the lesson it belongs to. */
function addLessonSelect(group) {
  const label = el('label', 'الدرس المرتبط (اختياري)', group);
  const input = el('select', '', label);
  input.name = 'lessonId';
  input.className = 'block w-full p-2 border rounded';
}

/** Draft or published, with the wording the teacher sees. */
function addStatusSelect(group) {
  const label = el('label', 'الحالة', group);
  const select = el('select', '', label);
  select.name = 'publicationStatus';
  select.className = 'block p-2 border rounded';
  for (const [value, text] of [
    ['draft', 'مسودة، لا تظهر للطالب'],
    ['published', 'نشر للطلاب في الفصل'],
  ]) {
    const option = el('option', text, select);
    option.value = value;
  }
}

/** The preview button: shows the teacher what will be saved. */
function addPreviewButton(group, form, id) {
    const preview = el('div', '', group);
    preview.setAttribute('role', 'status');
    btn('معاينة قبل الحفظ', group, () => {
      const data = readContentFields(form);
      const content = /** @type {HTMLInputElement} */ (
        document.getElementById(
          id === 'teacher-book-title'
            ? 'teacher-book-content'
            : /** @type {HTMLSelectElement} */ (document.getElementById('teacher-quiz-type'))
                  .value === 'mcq'
              ? 'teacher-quiz-q'
              : 'teacher-quiz-text-q',
        )
      ).value;
      preview.textContent = `معاينة خاصة بالمدرس: ${contentPath(data)}. ${/** @type {HTMLInputElement} */ (document.getElementById(id)).value}. ${content}. الحالة: ${data.publicationStatus === 'draft' ? 'مسودة' : 'للنشر'}`;
    });
}

export function buildContentFields() {
  for (const id of ['teacher-book-title', 'teacher-quiz-title']) {
    const form = document.getElementById(id)?.closest('form');
    if (!form || form.querySelector('[data-content-fields]')) {
      continue;
    }
    const group = el('fieldset', '', null);
    group.dataset.contentFields = 'true';
    group.className = 'p-3 my-3 border rounded';
    el('legend', 'تنظيم المحتوى', group);
    addCurriculumInputs(group);
    if (id === 'teacher-quiz-title') {
      addLessonSelect(group);
    }
    addStatusSelect(group);
    addPreviewButton(group, form, id);
    form.prepend(group);
  }
}

export function fillLessonOptions() {
  const lessonSelect = document.querySelector('select[name=lessonId]');
  if (lessonSelect) {
    const selected = /** @type {HTMLSelectElement} */ (lessonSelect).value;
    lessonSelect.replaceChildren();
    const empty = el('option', 'بلا درس مرتبط', lessonSelect);
    empty.value = '';
    for (const book of localData.books) {
      const option = el('option', `${contentPath(book)}: ${book.title}`, lessonSelect);
      option.value = book.id;
    }
    /** @type {HTMLSelectElement} */ (lessonSelect).value = selected;
  }
}
