// @ts-check
// The option buttons the AI games share.
import { __ } from '../i18n.js';

/** @returns {HTMLElement} */
export function storyOptionArea() {
  return /** @type {HTMLElement} */ (document.getElementById('game-story-options'));
}

export function clearStoryOptions() {
  storyOptionArea().innerHTML = '';
}

/**
 * Draw one button per option, numbered for a screen reader.
 * @param {string[]} options
 * @param {string} color the tailwind palette this game uses
 * @param {(index: number) => void} onPick
 */
export function renderOptionButtons(options, color, onPick) {
  const area = storyOptionArea();
  area.innerHTML = '';
  options.forEach(function (opt, idx) {
    const btn = document.createElement('button');
    btn.className =
      `p-5 bg-${color}-600 hover:bg-${color}-700 text-white font-bold text-xl rounded-xl transition duration-150 text-right w-full large-touch-target border-2 border-current focus-ring btn-interactive`;
    btn.textContent = `${idx + 1}) ${opt}`;
    btn.setAttribute('aria-label', __('storyOptionLabel', idx + 1, opt));
    btn.addEventListener('click', function () {
      onPick(idx);
    });
    area.appendChild(btn);
  });
}
