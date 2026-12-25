// The student dashboard: quiz, book, game, achievement and activity panels.
// The shared context and the stat helpers live in student-stats.js.

import { getStudentStats } from '../analytics.js';
import { escapeHtml } from '../helpers.js';
import { ctx, statCard, renderStudentStats, renderGradeDistribution } from './student-stats.js';
import {
  renderBookStats,
  renderGameStats,
  renderAchievements,
  renderRecentActivity,
  renderEncouragement,
} from './student-panels.js';

export {
  configureStudentDashboard,
  renderStudentStats,
  statCard,
  renderGradeDistribution,
} from './student-stats.js';

/** Average score painted by how well it is doing. */
function averageClass(average) {
  if (average === null) {
    return 'text-gray-300';
  }
  if (average >= 80) {
    return 'text-green-400';
  }
  return average >= 50 ? 'text-yellow-400' : 'text-red-400';
}

function renderQuizStats(stats, submissions) {
  const quizDiv = document.getElementById('dashboard-quiz-stats');
  if (submissions.length === 0) {
    quizDiv.innerHTML = `<p class="text-gray-300">${escapeHtml(ctx.__('dashboardNoQuizzes'))}</p>`;
    return;
  }
  const average = stats.quizAvg;
  const last = submissions[0];
  const lastScore = last.initialScore === undefined ? 'بانتظار التقييم' : `${last.initialScore}%`;
  quizDiv.innerHTML =
    '<div class="space-y-3">' +
    `<div class="grid grid-cols-2 gap-2">${statCard(ctx.__('dashboardQuizzesSolved'), submissions.length, 'text-yellow-400')}${statCard(ctx.__('dashboardAverage'), average === null ? 'بانتظار التقييم' : `${average}%`, averageClass(average))}</div>` +
    `<p class="text-gray-300 text-sm">${ctx.escapeHtml(ctx.__('dashboardLastQuiz'))} ${ctx.escapeHtml(last.quizTitle || '')} — ${lastScore}</p>${renderGradeDistribution(ctx, stats.gradeDistribution)}</div>`;
}

export function renderStudentDashboard() {
  if (!ctx) {
    return;
  }
  const localData = ctx.getLocalData();
  const name = ctx.getCurrentUserSession()?.name || '';
  const stats = getStudentStats(name, localData);
  renderStudentStats();
  const submissions = (localData.submissions || []).filter((s) => s.studentName === name);
  const gameCount = (localData.gameProgress || []).length;
  renderQuizStats(stats, submissions);
  renderBookStats(localData);
  renderGameStats(localData, stats);
  renderAchievements(stats, submissions, gameCount);
  renderRecentActivity(stats);
  renderEncouragement();
}
