// @ts-check
// Header and settings controls: voice, theme, language, text size, help.
import { toggleTtsEngine, toggleAudioCoPilot, toggleScreenReaderMode } from '../speech.js';
import { setTheme, adjustTextSize } from '../accessibility.js';
import { setCurrentLang, getCurrentLang } from '../i18n.js';
import { showKeyboardHelp, showNotificationsPanel } from '../ui-core.js';
import { logout } from '../auth.js';

export function bindSettings() {
  document.getElementById('tts-engine-toggle')?.addEventListener('click', toggleTtsEngine);
  document.getElementById('audio-co-pilot-toggle')?.addEventListener('click', toggleAudioCoPilot);
  document.querySelectorAll('[data-theme]').forEach((btn) => {
    const b = /** @type {HTMLElement} */ (btn);
    b.addEventListener('click', () => setTheme(b.dataset.theme));
  });
  document.getElementById('lang-toggle')?.addEventListener('click', () => {
    setCurrentLang(getCurrentLang() === 'ar' ? 'en' : 'ar');
  });
  document.querySelectorAll('[data-size-dir]').forEach((btn) => {
    const b = /** @type {HTMLElement} */ (btn);
    b.addEventListener('click', () => adjustTextSize(parseInt(b.dataset.sizeDir)));
  });
  document.getElementById('btn-help-shortcuts')?.addEventListener('click', showKeyboardHelp);
  document.getElementById('btn-notifications')?.addEventListener('click', showNotificationsPanel);
  document.querySelector('[data-action="logout"]')?.addEventListener('click', logout);
  document
    .getElementById('btn-screen-reader-mode')
    ?.addEventListener('click', toggleScreenReaderMode);
}
