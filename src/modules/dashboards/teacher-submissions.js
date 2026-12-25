// The teacher's submission queue: one row per answer, with the grading form.

import { getAccountStorageKey } from '../app-state.js';
import { getProxyBase } from '../gemini-client.js';
import { localData } from '../app-state.js';
import { __ } from '../i18n.js';
import { escapeHtml } from '../helpers.js';
import { gradeSubmissionWithAI } from '../ai-tutor.js';

/** Send the teacher's grade to the API and return the stored record. */
async function putTeacherGrade(submissionId, payload) {
  const response = await fetch(
    `${getProxyBase()}/api/data/submissions/${encodeURIComponent(submissionId)}`,
    {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
  );
  const saved = await response.json();
  if (!response.ok) {
    throw new Error(saved.error || 'تعذر حفظ الدرجة');
  }
  return saved;
}

/** Save the teacher's own grade for one submission. */
async function saveTeacherGrade(submission, form, statusEl) {
  const button = form.querySelector('button[type="submit"]');
  const score = form.querySelector('input[type="number"]');
  const feedback = form.querySelector('textarea');
  button.disabled = true;
  const owner = getAccountStorageKey();
  try {
    const saved = await putTeacherGrade(submission.id, {
      initialScore: Number(score.value),
      graderFeedback: feedback.value,
      status: 'graded',
    });
    if (getAccountStorageKey() !== owner) {
      return;
    }
    Object.assign(submission, saved);
    statusEl.textContent = 'تم حفظ تقييم المدرس';
  } catch (error) {
    statusEl.textContent = error.message;
  } finally {
    button.disabled = false;
  }
}

/** The inline form a teacher uses to grade a saved submission by hand. */
function gradeForm(submission) {
  const form = document.createElement('form');
  const scoreLabel = document.createElement('label');
  scoreLabel.textContent = 'درجة المدرس من ١٠٠';
  const score = document.createElement('input');
  score.type = 'number';
  score.min = '0';
  score.max = '100';
  score.required = true;
  score.className = 'w-full p-2';
  scoreLabel.append(score);
  const feedbackLabel = document.createElement('label');
  feedbackLabel.textContent = 'ملاحظات المدرس';
  const feedback = document.createElement('textarea');
  feedback.className = 'w-full p-2';
  feedbackLabel.append(feedback);
  const button = document.createElement('button');
  button.type = 'submit';
  button.textContent = 'حفظ تقييم المدرس';
  button.className = 'p-2 rounded my-2';
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  form.append(scoreLabel, feedbackLabel, button, status);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    await saveTeacherGrade(submission, form, status);
  });
  return form;
}

/** One row of the queue, with its AI-grading button and manual form. */
function submissionRow(submission, index) {
  const tr = document.createElement('tr');
  tr.innerHTML = `
            <td class="p-3 border border-current font-bold">${escapeHtml(submission.studentName)}</td>
            <td class="p-3 border border-current">${escapeHtml(submission.quizTitle)}</td>
            <td class="p-3 border border-current font-mono text-xs">${escapeHtml(submission.studentAnswer)}</td>
            <td class="p-3 border border-current">
                <span class="font-bold text-yellow-400">${__('gradeLabel')} ${escapeHtml(submission.initialScore === undefined ? 'بانتظار التقييم' : String(submission.initialScore))}</span><br>
                <span class="text-xs text-gray-300 block max-w-xs overflow-hidden text-ellipsis">${escapeHtml(submission.graderFeedback)}</span>
            </td>
            <td class="p-3 border border-current">
                <button data-action="grade-ai" data-index="${index}" class="px-2 py-1 bg-purple-600 text-white font-bold rounded text-xs btn-interactive">${__('btnAIGradeFeedback')}</button>
            </td>
        `;
  if (submission.id) {
    tr.lastElementChild.append(gradeForm(submission));
  }
  return tr;
}

export function renderTeacherSubmissions() {
  const tbody = document.getElementById('teacher-submissions-tbody');
  tbody.innerHTML = '';
  if (localData.submissions.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="p-4 text-center">${escapeHtml(__('teacherNoData'))}</td></tr>`;
    return;
  }
  localData.submissions.forEach((submission, index) => {
    tbody.appendChild(submissionRow(submission, index));
  });
  tbody.addEventListener('click', (e) => {
    const btn = /** @type {HTMLElement} */ (e.target).closest('[data-action="grade-ai"]');
    if (btn) {
      gradeSubmissionWithAI(/** @type {HTMLElement} */ (btn).dataset.index);
    }
  });
}
