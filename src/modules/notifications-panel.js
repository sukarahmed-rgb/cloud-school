// @ts-check
import { escapeHtml } from './helpers.js';
import { saveLocalData } from './local-data.js';
import { initDialog } from './dom-utils.js';
import { localData } from './app-state.js';
import { updateNotifBadge } from './notifications.js';
import { speak } from './speech.js';
import { __ } from './i18n.js';

/** The list of notifications as they were stored. */
function notifListHtml(items) {
  if (items.length === 0) {
    return `<p class="text-center text-gray-400">${__('notifEmpty')}</p>`;
  }
  return `<div class="space-y-2">${items
    .map(function (n) {
      const bg = n.read ? 'bg-slate-800' : 'bg-slate-700 border-r-4 border-yellow-400';
      return (
        `<div class="p-3 rounded-lg ${bg}">` +
        `<p class="font-bold text-sm text-yellow-300">${escapeHtml(n.title)}</p>` +
        `<p class="text-gray-300 text-xs mt-1">${escapeHtml(n.details)}</p>` +
        `<p class="text-gray-500 text-[10px] mt-1">${escapeHtml(n.time)}</p></div>`
      );
    })
    .join('')}</div>`;
}

/** The panel shell: heading, list, and the two buttons. */
function notifPanelHtml() {
  return (
    `<div class="card p-6 rounded-3xl max-w-lg border-4 border-blue-400 bg-slate-900 text-white w-full max-h-[80vh] overflow-y-auto" role="dialog" aria-label="${__('notifPanelLabel')}" aria-modal="true">` +
    `<h2 class="text-3xl font-black text-blue-400 mb-4 text-center">🔔 ${__('notifPanelTitle')}</h2>` +
    '<div id="notif-list"></div>' +
    `<button id="btn-close-notifs" class="w-full mt-4 p-4 bg-blue-500 text-white font-black text-xl rounded-xl btn-interactive">${__('close')}</button>` +
    `<button id="btn-mark-read-notifs" class="w-full mt-2 p-2 bg-gray-700 text-white font-bold rounded-lg btn-interactive">${__('markAllRead')}</button></div>`
  );
}

/** Mark every notification read, refresh the badge, and say so. */
function markAllRead(notifs, renderList) {
  notifs.forEach(function (n) {
    n.read = true;
  });
  saveLocalData();
  updateNotifBadge();
  renderList();
  speak(__('notifAllRead'));
}

/** Opening the panel counts as reading the newest notification. */
function markFirstRead(notifs) {
  if (notifs.length === 0) {
    return;
  }
  notifs[0].read = true;
  saveLocalData();
  updateNotifBadge();
}

export function showNotificationsPanel() {
  const existing = document.getElementById('notifications-panel-overlay');
  if (existing) {
    existing.remove();
    return;
  }
  const overlay = document.createElement('div');
  overlay.id = 'notifications-panel-overlay';
  overlay.className =
    'fixed inset-0 bg-black bg-opacity-95 z-[100] flex items-center justify-center p-4';
  const notifs = localData.notifications || [];
  const renderList = function () {
    const listEl = document.getElementById('notif-list');
    if (!listEl) {
      return;
    }
    listEl.innerHTML = notifListHtml(notifs);
  };
  overlay.innerHTML = notifPanelHtml();
  document.body.appendChild(overlay);
  renderList();
  const closeNotifications = initDialog(overlay);
  document.getElementById('btn-close-notifs')?.addEventListener('click', closeNotifications);
  document.getElementById('btn-mark-read-notifs')?.addEventListener('click', function () {
    markAllRead(notifs, renderList);
  });
  markFirstRead(notifs);
  speak(__('notifPanelOpened'));
}
