// Teacher dashboard: the headline numbers and the grade distribution chart.

import { hasConfirmedGrade } from '../analytics.js';
import { localData } from '../app-state.js';
import { __ } from '../i18n.js';
import { escapeHtml } from '../helpers.js';
import { renderStudentPerformanceTable } from './teacher-performance.js';
import { generateTeacherReport } from './teacher-report.js';

const GRADE_RANGES = [
  { label: 'gradePoor', min: 0, max: 49, color: 'bg-red-500' },
  { label: 'gradePass', min: 50, max: 69, color: 'bg-orange-500' },
  { label: 'gradeGood', min: 70, max: 89, color: 'bg-blue-500' },
  { label: 'gradeExcellent', min: 90, max: 100, color: 'bg-green-500' },
];

/** The four numbers the dashboard header shows, from the current data. */
function computeStats(submissions, students, assignments) {
  const activeStudents = new Set(submissions.map((s) => s.studentName)).size;
  const graded = submissions.filter(hasConfirmedGrade);
  const avgScore =
    graded.length > 0
      ? Math.round(graded.reduce((sum, s) => sum + (s.initialScore || 0), 0) / graded.length)
      : 0;
  const totalQuizzes = assignments.length;
  const completionRate =
    totalQuizzes > 0 && activeStudents > 0
      ? Math.round((submissions.length / (totalQuizzes * activeStudents)) * 100)
      : 0;
  return {
    totalStudents: students.length,
    activeStudents,
    totalQuizzes,
    graded,
    avgScore,
    completionRate,
    assignments,
  };
}

function paintStats(stats) {
  const activeSuffix =
    stats.activeStudents > 0 ? ` (${stats.activeStudents}${__('activeStudentsSuffix')})` : '';
  document.getElementById('stat-total-students').textContent =
    String(stats.totalStudents) + activeSuffix;
  document.getElementById('stat-total-quizzes').textContent = String(stats.totalQuizzes);
  document.getElementById('stat-avg-score-teacher').textContent = stats.graded.length
    ? `${stats.avgScore}%`
    : 'بانتظار التقييم';
  document.getElementById('stat-completion').textContent = `${Math.min(stats.completionRate, 100)}%`;
}

/** How many graded answers fall into each band. */
function countByRange(submissions, ranges) {
  return ranges.map(
    (range) =>
      submissions.filter((s) => {
        const score = s.initialScore || 0;
        return score >= range.min && score <= range.max;
      }).length,
  );
}

function barFor(range, count, maxCount) {
  const pct = Math.round((count / maxCount) * 100);
  return (
    '<div class="flex items-center gap-3">' +
    `<span class="text-sm w-28 shrink-0">${range.label}</span>` +
    '<div class="flex-1 h-6 bg-gray-700 rounded-full overflow-hidden">' +
    `<div class="h-full ${range.color} rounded-full transition-all duration-500" style="width:${pct}%"></div>` +
    '</div>' +
    `<span class="text-sm font-bold w-10 text-left">${count}</span>` +
    '</div>'
  );
}

/** How many graded answers fall into each band, as proportional bars. */
function renderGradeDistribution(submissions) {
  const container = document.getElementById('grade-distribution');
  const ranges = GRADE_RANGES.map((r) => ({ ...r, label: __(r.label) }));
  const counts = countByRange(submissions, ranges);
  const maxCount = Math.max.apply(null, counts) || 1;
  const bars = ranges.map((range, i) => barFor(range, counts[i], maxCount)).join('');
  if (submissions.length === 0) {
    container.innerHTML = `<p class="text-gray-400">${escapeHtml(__('noGradesForDistribution'))}</p>`;
    return;
  }
  container.innerHTML =
    `<div class="space-y-3">${bars}</div>` +
    `<p class="text-xs text-gray-400 mt-2">${__('totalCorrections')} ${submissions.length}</p>`;
}

export function renderTeacherDashboard() {
  const submissions = localData.submissions || [];
  const students = localData.students || [];
  const assignments = localData.assignments || [];
  const stats = computeStats(submissions, students, assignments);
  paintStats(stats);
  renderGradeDistribution(stats.graded);
  renderStudentPerformanceTable(stats.graded, assignments);
  const exportBtn = document.getElementById('btn-export-report');
  if (exportBtn) {
    exportBtn.onclick = function () {
      generateTeacherReport();
    };
  }
}
