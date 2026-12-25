// The per-student performance table on the teacher dashboard.

import { __ } from '../i18n.js';
import { escapeHtml } from '../helpers.js';

// Grade bands, highest first: [minimum average, colour class].
const GRADE_BANDS = [
  [90, 'text-green-400'],
  [70, 'text-blue-400'],
  [50, 'text-yellow-400'],
  [0, 'text-red-400'],
];

/** The colour the average is painted in. */
function gradeClass(average) {
  const band = GRADE_BANDS.find(([minimum]) => average >= minimum);
  return band ? band[1] : 'text-red-400';
}

/** Group the graded answers by student, keeping the raw scores. */
function scoresByStudent(submissions) {
  const map = {};
  submissions.forEach((submission) => {
    const name = submission.studentName || __('unknownStudent');
    if (!map[name]) {
      map[name] = [];
    }
    map[name].push(submission.initialScore || 0);
  });
  return map;
}

function performanceRow(name, scores) {
  const average = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  const tr = document.createElement('tr');
  tr.innerHTML =
    `<td class="p-2 border border-current font-bold">${escapeHtml(name)}</td>` +
    `<td class="p-2 border border-current text-center">${scores.length}</td>` +
    `<td class="p-2 border border-current font-bold text-center ${gradeClass(average)}">${average}%</td>` +
    `<td class="p-2 border border-current text-center text-green-300">${Math.max.apply(null, scores)}%</td>` +
    `<td class="p-2 border border-current text-center text-red-300">${Math.min.apply(null, scores)}%</td>`;
  return tr;
}

export function renderStudentPerformanceTable(submissions) {
  const tbody = document.getElementById('teacher-performance-tbody');
  tbody.innerHTML = '';
  if (submissions.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="p-4 text-center text-gray-400">${escapeHtml(__('noAnswersYet'))}</td></tr>`;
    return;
  }
  const byStudent = scoresByStudent(submissions);
  Object.keys(byStudent)
    .sort()
    .forEach((name) => {
      tbody.appendChild(performanceRow(name, byStudent[name]));
    });
}
