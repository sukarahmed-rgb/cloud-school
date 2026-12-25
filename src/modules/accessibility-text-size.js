// @ts-check
// Text size: the --base-text-size step the reader can raise or lower.
import { speak } from './speech.js';
import { STORAGE_KEYS } from './app-state.js';

/**
 * @param {number} direction
 */
export function adjustTextSize(direction) {
  let offset = parseInt(localStorage.getItem(STORAGE_KEYS.sizeOffset) || '0', 10);
  offset += direction;
  if (offset < -2) {
    offset = -2;
  }
  if (offset > 6) {
    offset = 6;
  }
  localStorage.setItem(STORAGE_KEYS.sizeOffset, String(offset));
  const sizes = [1, 1.125, 1.25, 1.5, 1.75, 2, 2.5, 3];
  const chosen = sizes[1 + Math.min(Math.max(offset, -2), 6)] || 1.125;
  document.documentElement.style.setProperty('--base-text-size', `${chosen}rem`);
  speak(`${Math.round(chosen * 100)}%`);
}

/** Load saved text size from localStorage */
export function loadTextSize() {
  const offset = parseInt(localStorage.getItem(STORAGE_KEYS.sizeOffset) || '0', 10);
  const sizes = [1, 1.125, 1.25, 1.5, 1.75, 2, 2.5, 3];
  const chosen = sizes[1 + Math.min(Math.max(offset, -2), 6)] || 1.125;
  document.documentElement.style.setProperty('--base-text-size', `${chosen}rem`);
}
