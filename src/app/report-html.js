// The printable student report, built as HTML from the student's stats.

import { escapeHtml } from '../modules/helpers.js';
import { __ } from '../modules/i18n.js';

const BAR_COLORS = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6'];
const BAR_STYLE = 'height:20px;border-radius:4px;margin:2px 0';
const BAR_MAX_WIDTH = 200;

function activityRows(recentActivity) {
  return recentActivity
    .map(
      (a) =>
        `<tr><td class="p-2 border">${a.type === 'quiz' ? '📝' : '🎮'}</td><td class="p-2 border">${escapeHtml(a.title)}</td><td class="p-2 border text-center">${a.score}%</td><td class="p-2 border">${a.date ? a.date.slice(0, 10) : ''}</td></tr>`,
    )
    .join('');
}

/** One horizontal bar per grade band, sized against the largest count. */
function gradeBars(gradeDistribution) {
  const distribution = gradeDistribution || [0, 0, 0, 0];
  const labels = [__('gradePoor'), __('gradePass'), __('gradeGood'), __('gradeExcellent')];
  const max = Math.max(...distribution, 1);
  return distribution
    .map(
      (count, i) =>
        `<div style="display:flex;align-items:center;gap:8px;margin:4px 0">
          <span style="width:80px;font-size:14px">${labels[i]}</span>
          <div style="${BAR_STYLE};width:${(count / max) * BAR_MAX_WIDTH}px;background:${BAR_COLORS[i]}"></div>
          <span style="font-size:13px">${count}</span>
        </div>`,
    )
    .join('');
}

function summaryCards(stats) {
  const average = stats.quizAvg !== null ? `${stats.quizAvg}%` : '--';
  return `
    <div style="display:flex;flex-wrap:wrap;gap:16px;justify-content:center;margin:16px 0">
      <div class="report-stat"><div class="report-stat-value">${stats.quizCount}</div><div>${__('reportQuizSummary')}</div></div>
      <div class="report-stat"><div class="report-stat-value">${average}</div><div>${__('dashboardAverage')}</div></div>
      <div class="report-stat"><div class="report-stat-value">${stats.gameCount}</div><div>${__('reportGameSummary')}</div></div>
    </div>`;
}

function activityTable(rows) {
  const empty = `<tr><td colspan="4" style="text-align:center;padding:16px">${__('reportNoQuizData')}</td></tr>`;
  return `
    <h2>${__('dashboardQuizzesSolved')}</h2>
    <table style="width:100%;border-collapse:collapse;margin-top:8px">
      <thead><tr style="background:#1e3a5f;color:white">
        <th style="padding:8px;border:1px solid #ccc;text-align:center">${__('reportQuizSummary')}</th>
        <th style="padding:8px;border:1px solid #ccc;text-align:center">${__('defaultQuizTitle')}</th>
        <th style="padding:8px;border:1px solid #ccc;text-align:center">${__('reportScore')}</th>
        <th style="padding:8px;border:1px solid #ccc;text-align:center">${__('reportDate')}</th>
      </tr></thead><tbody>
        ${rows || empty}
      </tbody></table>`;
}

export function buildReportHTML(name, stats) {
  return `
    <h1>${__('reportTitle')}</h1>
    <p>${__('reportGenerated')}: ${new Date().toLocaleDateString('ar-SA')}</p>
    <p><strong>${escapeHtml(name)}</strong></p>
    ${summaryCards(stats)}
    ${activityTable(activityRows(stats.recentActivity))}
    <h2 style="margin-top:16px">${__('dashboardGradeDistribution')}</h2>
    ${gradeBars(stats.gradeDistribution)}`;
}
