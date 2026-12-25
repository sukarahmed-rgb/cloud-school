// @ts-check
// The student's list of published assignments.
import { localData } from './app-state.js';
import { contentPath, isPublished } from './journey-state.js';
import { escapeHtml } from './helpers.js';
import { __ } from './i18n.js';
import { startQuiz } from './quiz-start.js';

/** Render the student assignments list */
export function renderStudentAssignments() {
  const list = document.getElementById('student-assignments-list');
  list.innerHTML = '';

  localData.assignments.filter(isPublished).forEach((a) => {
    const item = document.createElement('div');
    item.className = 'card p-6 rounded-xl flex justify-between items-center flex-wrap gap-4';
    item.innerHTML = `
            <div>
                <h4 class="text-2xl font-black">${escapeHtml(a.title)}</h4>
                <span class="text-sm px-2 py-1 bg-yellow-400 text-black rounded font-bold">${a.type === 'mcq' ? __('typeMCQ') : __('typeEssay')}</span>
            </div>
            <button data-action="start-quiz" data-quiz-id="${escapeHtml(a.id)}" class="p-4 bg-green-600 text-white font-black text-lg rounded-xl hover:bg-green-500 large-touch-target btn-interactive">${__('btnStartQuiz')} \u{1F3DF}</button>
        `;
    const path = document.createElement('p');
    path.textContent = contentPath(a);
    item.prepend(path);
    list.appendChild(item);
  });

  list.addEventListener('click', (e) => {
    const target = /** @type {HTMLElement} */ (e.target);
    const btn = /** @type {HTMLElement|null} */ (target.closest('[data-action="start-quiz"]'));
    if (btn) {
      startQuiz(btn.dataset.quizId);
    }
  });
}

