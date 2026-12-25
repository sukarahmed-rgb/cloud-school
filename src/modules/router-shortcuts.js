// @ts-check
// The keyboard shortcuts: sections, braille, theme, recording and the
// screen-reader switches.
import { showKeyboardHelp } from './ui-core.js';
import { __ } from './i18n.js';
import {
  speak,
  toggleScreenReaderMode,
  toggleAudioCoPilot,
  toggleTtsEngine,
} from './speech.js';
import { cycleTheme, adjustTextSize } from './accessibility.js';
import { toggleAudioRecording } from './recording.js';
import { openStudentSection, closeStudentSection } from './router-sections.js';

/** The number keys that open a student section. */
const SECTION_KEYS = {
  1: 'books',
  2: 'assignments',
  3: 'games',
  4: 'ai-tutor',
  5: 'image-describer',
  6: 'dialogic-classroom',
  7: 'study-group',
  8: 'dashboard',
};

function focusBrailleBoard() {
  const dot = document.getElementById('dot-1');
  dot?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  dot?.focus();
  speak(__('brailleBoardHelp'));
}

function toggleRoleBar() {
  const roleBar = document.getElementById('dev-role-bar');
  if (roleBar) {
    roleBar.classList.toggle('hidden');
    speak(roleBar.classList.contains('hidden') ? __('roleBarHidden') : __('roleBarVisible'));
  }
}

/** Keys pressed without ctrl. */
function handlePlainKey(e, key) {
  if (key === '0') {
    e.preventDefault();
    closeStudentSection();
    return;
  }
  const section = SECTION_KEYS[key];
  if (section) {
    e.preventDefault();
    openStudentSection(section);
    return;
  }
  const lower = key.toLowerCase();
  if (lower === 'b') {
    e.preventDefault();
    focusBrailleBoard();
  } else if (lower === 't') {
    e.preventDefault();
    cycleTheme();
  } else if (lower === 'r') {
    e.preventDefault();
    toggleRoleBar();
  }
}

/** Keys pressed with ctrl. */
function handleCtrlKey(e, key, shift) {
  const lower = key.toLowerCase();
  if (lower === 'm') {
    e.preventDefault();
    toggleAudioRecording();
    return;
  }
  if (lower === 's' && shift) {
    e.preventDefault();
    toggleScreenReaderMode();
    return;
  }
  if (lower === 'a' && shift) {
    e.preventDefault();
    toggleAudioCoPilot();
    return;
  }
  if (lower === 't' && shift) {
    e.preventDefault();
    toggleTtsEngine();
    return;
  }
  if (key === '=') {
    e.preventDefault();
    adjustTextSize(1);
  } else if (key === '-') {
    e.preventDefault();
    adjustTextSize(-1);
  }
}

export function setupKeyboardShortcuts() {
  document.addEventListener('keydown', handleShortcutKey);
}

/** Help and Escape work everywhere. Returns true when the key was handled. */
function handleGlobalKey(e, key, helpOverlay) {
  if (key === 'h' || key === 'H' || key === 'F1') {
    e.preventDefault();
    showKeyboardHelp();
    return true;
  }
  if (key !== 'Escape') {
    return false;
  }
  if (helpOverlay) {
    helpOverlay.remove();
    return true;
  }
  closeStudentSection();
  return true;
}

/** One keydown handler: help, Escape, then the student-only shortcuts. */
function handleShortcutKey(e) {
  const tag = document.activeElement?.tagName || '';
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    return;
  }
  const helpOverlay = document.getElementById('shortcuts-help-overlay');
  const key = e.key;
  if (handleGlobalKey(e, key, helpOverlay)) {
    return;
  }
  if (document.getElementById('view-student')?.classList.contains('hidden')) {
    return;
  }
  if (helpOverlay) {
    return;
  }
  if (e.ctrlKey) {
    handleCtrlKey(e, key, e.shiftKey);
  } else {
    handlePlainKey(e, key);
  }
}
