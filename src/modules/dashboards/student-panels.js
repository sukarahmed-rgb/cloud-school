// The student dashboard's secondary panels: books, games, badges, activity
// and the encouraging line.

import { escapeHtml } from '../helpers.js';
import { ctx, statCard } from './student-stats.js';

export function renderBookStats(localData) {
  const bookDiv = document.getElementById('dashboard-book-stats');
  const books = localData.books || [];
  if (books.length === 0) {
    bookDiv.innerHTML = `<p class="text-gray-300">${escapeHtml(ctx.__('dashboardNoBooks'))}</p>`;
    return;
  }
  const items = books.map((b) => `<li>📚 ${ctx.escapeHtml(b.title)}</li>`).join('');
  bookDiv.innerHTML =
    '<div class="space-y-2">' +
    `<p class="text-white font-bold text-lg">${books.length} ${ctx.__('dashboardBooksAvailable')}</p>` +
    `<ul class="text-sm text-gray-300 space-y-1">${items}</ul></div>`;
}

export function renderGameStats(localData, stats) {
  const gameDiv = document.getElementById('dashboard-game-stats');
  const myGames = localData.gameProgress || [];
  if (myGames.length === 0) {
    gameDiv.innerHTML =
      '<div class="space-y-2">' +
      `<p class="text-white font-bold text-lg">${escapeHtml(ctx.__('dashboardGamesTitle'))}</p>` +
      `<p class="text-gray-300">${escapeHtml(ctx.__('dashboardGamesDesc'))}</p>` +
      '</div>';
    return;
  }
  const gamesByType = {};
  myGames.forEach((g) => {
    gamesByType[g.gameType] = (gamesByType[g.gameType] || 0) + 1;
  });
  const counts = Object.entries(gamesByType)
    .map(([type, count]) => `<p>🎮 ${ctx.escapeHtml(type)}: ${count}</p>`)
    .join('');
  gameDiv.innerHTML =
    '<div class="space-y-3">' +
    `<div class="grid grid-cols-2 gap-2">${statCard(ctx.__('dashboardGamesPlayed'), myGames.length, 'text-purple-400')}${statCard(ctx.__('dashboardGameAvg'), stats.gameAvg !== null ? `${stats.gameAvg}%` : '--', 'text-purple-400')}</div>` +
    `<div class="text-sm text-gray-300 space-y-1">${counts}</div>` +
    '</div>';
}

/** The badges earned so far, or the starting badge when none is earned. */
function earnedBadges(stats, submissions, gameCount) {
  const badges = [];
  if (stats.streak >= 3) {
    badges.push(`🔥 ${ctx.__('badgeStreak')} (${stats.streak} ${ctx.__('badgeDays')})`);
  }
  if (submissions.length >= 1) {
    badges.push(ctx.__('badgeStudious'));
  }
  if (submissions.length >= 5) {
    badges.push(ctx.__('badgeStar'));
  }
  if (stats.quizAvg !== null && stats.quizAvg >= 80) {
    badges.push(ctx.__('badgeExcellent'));
  }
  if (gameCount >= 3) {
    badges.push(ctx.__('badgeGamer'));
  }
  return badges.length > 0 ? badges : [ctx.__('badgeStart')];
}

export function renderAchievements(stats, submissions, gameCount) {
  const achDiv = document.getElementById('dashboard-achievements');
  const badges = earnedBadges(stats, submissions, gameCount);
  achDiv.innerHTML = `<div class="space-y-2">${badges.map((b) => `<p class="text-white font-bold text-lg">${escapeHtml(b)}</p>`).join('')}</div>`;
}

export function renderRecentActivity(stats) {
  const recentDiv = document.getElementById('dashboard-recent-activity');
  if (!recentDiv) {
    return;
  }
  if (stats.recentActivity.length === 0) {
    recentDiv.innerHTML = `<p class="text-gray-300">${escapeHtml(ctx.__('dashboardNoActivity'))}</p>`;
    return;
  }
  const rows = stats.recentActivity
    .map((a) => {
      const score = a.score === null ? 'بانتظار التقييم' : `${a.score}%`;
      const date = a.date ? a.date.slice(0, 10) : '';
      return `<p class="text-gray-300">${a.type === 'quiz' ? '📝' : '🎮'} ${ctx.escapeHtml(a.title || '')} — ${score} <span class="text-gray-500">${date}</span></p>`;
    })
    .join('');
  recentDiv.innerHTML = `<div class="space-y-1 text-sm">${rows}</div>`;
}

export function renderEncouragement() {
  const el = document.getElementById('dashboard-encouragement');
  const messages = [
    ctx.__('encourage1'),
    ctx.__('encourage2'),
    ctx.__('encourage3'),
    ctx.__('encourage4'),
  ];
  el.textContent = messages[Math.floor(Math.random() * messages.length)];
}
