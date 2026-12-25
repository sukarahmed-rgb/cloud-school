// @ts-check
// Parent Dashboard Module - لوحة قيادة ولي الأمر (Lazy loaded)
import { localData, getCurrentUserSession } from '../app-state.js';
import { __ } from '../i18n.js';
import { escapeHtml } from '../helpers.js';

/** The submissions that belong to the child this parent is linked to. */
function childSubmissions(session) {
  const linkedContact = session?.childContact || '0555555555';
  return localData.submissions.filter(
    (s) =>
      session?.serverAuth ||
      s.studentContact === linkedContact ||
      s.parentContact === session?.contact,
  );
}

function gradeRow(submission) {
  const item = document.createElement('div');
  item.className = 'p-4 border-2 border-current rounded-xl flex justify-between items-center';
  const score =
    submission.initialScore === undefined
      ? 'بانتظار التقييم'
      : `${String(submission.initialScore)} / 100`;
  item.innerHTML = `
            <div>
                <h4 class="font-bold text-xl">${escapeHtml(submission.quizTitle)}</h4>
                <p class="text-xs text-gray-300">${escapeHtml(__('solveTime'))}: ${escapeHtml(submission.timestamp)}</p>
            </div>
            <span class="text-2xl font-black text-yellow-400">${escapeHtml(score)}</span>
        `;
  return item;
}

function renderChildGrades(submissions) {
  const list = document.getElementById('parent-grades-list');
  list.innerHTML = '';
  const childName =
    submissions.length > 0 ? submissions[0].studentName : __('fallbackLinkedChild');
  document.getElementById('parent-linked-child-name').textContent = childName;
  if (submissions.length === 0) {
    list.innerHTML = `<p class="p-4 text-center text-yellow-400">${escapeHtml(__('parentNoGrades', childName))}</p>`;
    return;
  }
  submissions.forEach((submission) => list.appendChild(gradeRow(submission)));
}

function notificationRow(notification) {
  const background = notification.read ? 'bg-slate-800' : 'bg-slate-700 border-r-2 border-yellow-400';
  return (
    `<div class="p-2 rounded-lg ${background}">` +
    `<p class="font-bold text-xs text-yellow-300">${escapeHtml(notification.title)}</p>` +
    `<p class="text-gray-300 text-[10px]">${escapeHtml(notification.details)}</p>` +
    `<p class="text-gray-500 text-[9px]">${escapeHtml(notification.time)}</p></div>`
  );
}

function renderParentNotifications() {
  const notifList = document.getElementById('parent-notifications-list');
  if (!notifList) {
    return;
  }
  const relevant = (localData.notifications || []).filter(
    (n) => n.type === 'submission' || n.type === 'achievement',
  );
  notifList.innerHTML =
    relevant.length === 0
      ? `<p class="text-gray-400">${escapeHtml(__('notifEmpty'))}</p>`
      : relevant.slice(0, 20).map(notificationRow).join('');
}

export function renderParentDashboard() {
  renderChildGrades(childSubmissions(getCurrentUserSession()));
  renderParentNotifications();
}
