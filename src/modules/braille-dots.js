// @ts-check
// The braille dots the student is composing, and the character they make.
import { arabicBrailleMap, updateBraillePreview } from './braille.js';
import { speak } from './speech.js';

/** @type {Set<number>} */
export const currentBrailleDots = new Set();

/** Reflect the active dots on the screen keyboard buttons */
function syncScreenDotsPressed() {
  [1, 2, 3, 4, 5, 6].forEach((d) => {
    const btn = document.getElementById(`dot-${d}`);
    if (btn) {
      btn.setAttribute('aria-pressed', currentBrailleDots.has(d) ? 'true' : 'false');
    }
  });
}

/** Convert a set of dots to a string key (sorted, comma-separated) */
function dotsToKey(dots) {
  return Array.from(dots)
    .sort((a, b) => a - b)
    .join(',');
}

/** @param {number} dotNumber */
function flipDot(dotNumber) {
  if (currentBrailleDots.has(dotNumber)) {
    currentBrailleDots.delete(dotNumber);
  } else {
    currentBrailleDots.add(dotNumber);
  }
}

/**
 * @param {number|number[]} dotNumber
 */
export function toggleBrailleDot(dotNumber) {
  if (Array.isArray(dotNumber)) {
    dotNumber.forEach(flipDot);
  } else {
    flipDot(dotNumber);
  }
  syncScreenDotsPressed();
  updateBraillePreview(currentBrailleDots, 'braille-char-preview', '\u2014');
}

/** Enter the current braille character into the answer field */
export function enterBrailleChar() {
  const char = arabicBrailleMap[dotsToKey(currentBrailleDots)];
  if (char) {
    const answer = /** @type {HTMLTextAreaElement|null} */ (
      document.getElementById('assignment-student-answer')
    );
    if (answer) {
      answer.value += char;
      speak(char);
    }
  }
  clearBrailleDots();
}

/** Clear all active braille dots */
export function clearBrailleDots() {
  currentBrailleDots.clear();
  syncScreenDotsPressed();
  updateBraillePreview(currentBrailleDots, 'braille-char-preview', '\u2014');
}
