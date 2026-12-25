// @ts-check
// The study-group status line and transcript.
import { __ } from './i18n.js';
import { escapeHtml } from './helpers.js';

export function updateStudyGroupStatus(text, isPurple = true) {
  const bar = document.getElementById('study-group-status-text');
  if (bar) {
    bar.textContent = text;
    bar.className = `text-lg font-bold ${isPurple ? 'text-purple-400' : 'text-yellow-400'}`;
  }
}

export function addStudyGroupEntry(role, text) {
  const transcript = document.getElementById('study-group-transcript');
  if (!transcript) {
    return;
  }
  const entry = document.createElement('div');
  const roleLabel = role === 'ai' ? __('roleModerator') : `🎤 ${role}`;
  const color = role === 'ai' ? 'text-purple-400' : 'text-blue-400';
  entry.className = `p-3 rounded-lg ${role === 'ai' ? 'bg-slate-800' : 'bg-slate-900 border border-blue-800'}`;
  entry.innerHTML = `<span class="font-bold ${color}">${roleLabel}:</span> <span class="text-white">${escapeHtml(text)}</span>`;
  transcript.appendChild(entry);
  entry.scrollIntoView({ behavior: 'smooth' });
}

export function clearStudyGroupTranscript() {
  const transcript = document.getElementById('study-group-transcript');
  if (transcript) {
    transcript.innerHTML = '';
  }
}
