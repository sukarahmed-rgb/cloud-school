// @ts-check
// Opening and closing the two on-screen braille keyboards.
import { speak } from './speech.js';
import { __ } from './i18n.js';

/** @param {HTMLElement} kb @param {string} openedKey */
function showKeyboard(kb, openedKey, focusTarget) {
  const hidden = kb.classList.toggle('hidden');
  speak(hidden ? __('brailleKbClosed') : __(openedKey));
  if (!hidden && focusTarget) {
    focusTarget.focus();
  }
}

/**
 * @param {string} type
 */
export function toggleBrailleKeyboard(type) {
  const screenKb = document.getElementById('screen-braille-keyboard');
  const perkinsKb = document.getElementById('perkins-braille-keyboard');
  if (type === 'screen') {
    if (screenKb) {
      showKeyboard(screenKb, 'screenBrailleKbOpened', document.getElementById('dot-1'));
    }
  } else if (type === 'perkins') {
    if (perkinsKb) {
      showKeyboard(perkinsKb, 'perkinsBrailleKbOpened', perkinsKb);
    }
  }
}
