// @ts-check
// The braille cheat sheet: dots the student can try without typing.
import { arabicBrailleMap, updateBraillePreview } from './braille.js';
import { speak } from './speech.js';

/** @type {Set<number>} */
export const currentCheatDots = new Set();

/** Convert a set of dots to a string key (sorted, comma-separated) */
function dotsToKey(dots) {
  return Array.from(dots)
    .sort((a, b) => a - b)
    .join(',');
}

/** Reflect the active cheat dots on their buttons */
function syncCheatDotsPressed() {
  [1, 2, 3, 4, 5, 6].forEach((d) => {
    const btn = document.getElementById(`cheat-dot-${d}`);
    if (btn) {
      btn.setAttribute('aria-pressed', currentCheatDots.has(d) ? 'true' : 'false');
    }
  });
}

/**
 * @param {number} dotNum
 */
export function toggleCheatDot(dotNum) {
  if (currentCheatDots.has(dotNum)) {
    currentCheatDots.delete(dotNum);
  } else {
    currentCheatDots.add(dotNum);
  }
  syncCheatDotsPressed();
  updateBraillePreview(currentCheatDots, 'cheat-char-preview', '\u2014');
}

/** Pronounce the current cheat braille character */
export function pronounceCheatBraille() {
  const char = arabicBrailleMap[dotsToKey(currentCheatDots)];
  if (char) {
    speak(char);
  }
}

/** Clear all cheat braille dots */
export function clearCheatDots() {
  currentCheatDots.clear();
  syncCheatDotsPressed();
  updateBraillePreview(currentCheatDots, 'cheat-char-preview', '\u2014');
}
