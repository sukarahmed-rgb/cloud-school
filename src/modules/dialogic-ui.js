// @ts-check
// The dialogic status line and transcript.
import { __ } from './i18n.js';
import { escapeHtml } from './helpers.js';

export function updateDialogicStatus(text, isGreen = true) {
  const bar = document.getElementById('dialogic-status-text');
  if (bar) {
    bar.textContent = text;
    bar.className = `text-lg font-bold ${isGreen ? 'text-green-400' : 'text-yellow-400'}`;
  }
}

export function addDialogicEntry(role, text) {
  const transcript = document.getElementById('dialogic-transcript');
  if (!transcript) {
    return;
  }
  const entry = document.createElement('div');
  const roleLabel = role === 'ai' ? __('roleTeacher') : __('roleStudent');
  const color = role === 'ai' ? 'text-green-400' : 'text-blue-400';
  entry.className = `p-3 rounded-lg ${role === 'ai' ? 'bg-slate-800' : 'bg-slate-900 border border-blue-800'}`;
  entry.innerHTML = `<span class="font-bold ${color}">${roleLabel}:</span> <span class="text-white">${escapeHtml(text)}</span>`;
  transcript.appendChild(entry);
  entry.scrollIntoView({ behavior: 'smooth' });
}

export function clearDialogicTranscript() {
  const transcript = document.getElementById('dialogic-transcript');
  if (transcript) {
    transcript.innerHTML = '';
  }
}
