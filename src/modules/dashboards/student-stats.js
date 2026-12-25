// The student dashboard's shared context and stat helpers.

import { getStudentStats } from '../analytics.js';

/** The dashboard context injected by the app controller. */
export let ctx = null;

export function configureStudentDashboard(context) {
  ctx = context;
}

export function statCard(label, value, color = 'text-white') {
  return `<div class="bg-slate-800 p-3 rounded-lg text-center"><p class="text-sm text-gray-400">${label}</p><p class="text-2xl font-black ${color}">${value}</p></div>`;
}

function barChart(labels, values, colors) {
  const max = Math.max(...values, 1);
  return labels
    .map(
      (l, i) =>
        `<div class="flex items-center gap-2 text-sm"><span class="w-16 shrink-0 text-gray-300">${l}</span><div class="flex-1 bg-slate-700 rounded-full h-4"><div class="h-full rounded-full ${colors[i] || 'bg-blue-500'}" style="width:${Math.round((values[i] / max) * 100)}%"></div></div><span class="w-8 text-right text-gray-300">${values[i]}</span></div>`,
    )
    .join('');
}

export function renderStudentStats() {
  if (!ctx) {
    return;
  }
  const localData = ctx.getLocalData();
  const currentUserSession = ctx.getCurrentUserSession();
  const name = currentUserSession?.name || '';
  const stats = getStudentStats(name, localData);

  document.getElementById('stat-quizzes').textContent = stats.quizCount;
  document.getElementById('stat-avg-score').textContent =
    stats.quizAvg !== null ? `${stats.quizAvg}%` : '--';
  document.getElementById('stat-books').textContent = stats.bookCount;
  document.getElementById('stat-games').textContent = stats.gameCount;
}

export function renderGradeDistribution(ctx, dist) {
  const labels = [
    ctx.__('gradePoor'),
    ctx.__('gradePass'),
    ctx.__('gradeGood'),
    ctx.__('gradeExcellent'),
  ];
  const colors = ['bg-red-500', 'bg-orange-500', 'bg-blue-500', 'bg-green-500'];
  if (dist.reduce((a, b) => a + b, 0) === 0) {
    return '';
  }
  return `<div class="mt-3 space-y-1">${barChart(labels, dist, colors)}</div>`;
}
