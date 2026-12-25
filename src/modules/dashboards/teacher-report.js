// The teacher's text report: every student's average and every graded answer.

import { hasConfirmedGrade } from '../analytics.js';
import { localData } from '../app-state.js';
import { __ } from '../i18n.js';
import { escapeHtml } from '../helpers.js';
import { speak } from '../speech.js';
import { initDialog } from '../dom-utils.js';

function averageScore(submissions) {
  if (submissions.length === 0) {
    return 0;
  }
  const total = submissions.reduce((sum, submission) => sum + (submission.initialScore || 0), 0);
  return Math.round(total / submissions.length);
}

/** Group the graded answers by student, sorted by name. */
function byStudent(submissions) {
  const map = {};
  submissions.forEach((submission) => {
    const name = submission.studentName || __('unknownStudent');
    if (!map[name]) {
      map[name] = [];
    }
    map[name].push({
      title: submission.quizTitle || __('defaultQuizTitle'),
      score: submission.initialScore || 0,
    });
  });
  return map;
}

/** The whole report as plain text, ready for the clipboard. */
function buildReportText(submissions, students, assignments) {
  let report = `--- ${__('reportTitle')} ---\n`;
  report += `${__('reportDate')}: ${new Date().toLocaleString('ar-EG')}\n`;
  report += `${__('reportStudents')}: ${students.length}\n`;
  report += `${__('reportQuizzes')}: ${assignments.length}\n`;
  report += `${__('reportCorrections')}: ${submissions.length}\n\n`;
  report += `${__('reportAvgScore')}: ${averageScore(submissions)}%\n\n`;
  report += `--- ${__('reportPerStudent')} ---\n`;
  const map = byStudent(submissions);
  Object.keys(map)
    .sort()
    .forEach((name) => {
      const entries = map[name];
      const average = Math.round(entries.reduce((a, b) => a + b.score, 0) / entries.length);
      report += `\n${name} — ${__('reportAvg')}: ${average}%\n`;
      entries.forEach((entry) => {
        report += `  - ${entry.title}: ${entry.score}%\n`;
      });
    });
  return `${report}\n--- ${__('reportEnd')} ---`;
}

/** Copy the report when the browser allows it, then show it on screen. */
function offerReport(report) {
  try {
    navigator.clipboard.writeText(report);
    speak(__('reportCopied'));
  } catch (e) {
    speak(__('reportGenerated'));
  }
  const overlay = document.createElement('div');
  overlay.className =
    'fixed inset-0 bg-black bg-opacity-95 z-[100] flex items-center justify-center p-4';
  overlay.innerHTML =
    `<div class="card p-6 rounded-3xl max-w-2xl border-4 border-yellow-400 bg-slate-900 text-white w-full max-h-[80vh] overflow-y-auto" role="dialog" aria-label="${__('teacherReportLabel')}">` +
    `<h2 class="text-3xl font-black text-yellow-400 mb-4 text-center">${__('teacherReport')}</h2>` +
    `<pre class="text-sm text-gray-200 whitespace-pre-wrap font-sans leading-relaxed">${escapeHtml(report)}</pre>` +
    `<button id="btn-close-report" class="w-full mt-4 p-4 bg-yellow-500 text-black font-black text-xl rounded-xl btn-interactive">${__('close')}</button></div>`;
  document.body.appendChild(overlay);
  const closeReport = initDialog(overlay);
  document.getElementById('btn-close-report').addEventListener('click', closeReport);
  overlay.addEventListener('click', function (e) {
    if (e.target === overlay) {
      closeReport();
    }
  });
}

export function generateTeacherReport() {
  const submissions = (localData.submissions || []).filter(hasConfirmedGrade);
  if (submissions.length === 0) {
    speak(__('reportNoData'));
    return;
  }
  const students = localData.students || [];
  const assignments = localData.assignments || [];
  offerReport(buildReportText(submissions, students, assignments));
}
