// @ts-check
// The physical Perkins keyboard: F/D/S and J/K/L as dots 1-6.
import { toggleBrailleDot } from './braille-dots.js';
import { addSpaceToAnswer, deleteLastChar } from './braille-answer.js';

/** @type {Object} */
export let perkinsKeysPressed = {};
/** @type {number|null} */
export let perkinsKeyupTimer = null;

/** Physical Perkins layout: left hand F/D/S = dots 1/2/3, right hand J/K/L = dots 4/5/6 */
const PERKINS_KEY_MAP = { f: 1, d: 2, s: 3, j: 4, k: 5, l: 6 };

function isPerkinsOpen() {
  const kb = document.getElementById('perkins-braille-keyboard');
  return !!kb && !kb.classList.contains('hidden');
}

function isTypingTarget(e) {
  const tag = ((e.target && e.target.tagName) || '').toUpperCase();
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

/** Process the current Perkins keyboard chord */
export function processPerkinsChord() {
  const chord = Object.keys(PERKINS_KEY_MAP)
    .filter((key) => perkinsKeysPressed[key])
    .map((key) => PERKINS_KEY_MAP[key])
    .sort((a, b) => a - b);
  if (chord.length > 0) {
    toggleBrailleDot(chord);
  }
}

/** A key that is not part of a chord: space and backspace act on the answer. */
function handleSpecialKey(e, key) {
  if (key === ' ') {
    e.preventDefault();
    addSpaceToAnswer();
    return true;
  }
  if (key === 'Backspace') {
    e.preventDefault();
    deleteLastChar();
    return true;
  }
  return false;
}

function perkinsKeydownHandler(e) {
  if (!isPerkinsOpen() || isTypingTarget(e)) {
    return;
  }
  const key = e.key.toLowerCase();
  if (handleSpecialKey(e, key)) {
    return;
  }
  if (!PERKINS_KEY_MAP[key]) {
    return;
  }
  e.preventDefault();
  if (!e.repeat) {
    perkinsKeysPressed[key] = true;
  }
}

function perkinsKeyupHandler(e) {
  if (!isPerkinsOpen() || isTypingTarget(e)) {
    return;
  }
  const key = e.key.toLowerCase();
  if (!PERKINS_KEY_MAP[key] || !perkinsKeysPressed[key]) {
    return;
  }
  clearTimeout(perkinsKeyupTimer);
  perkinsKeyupTimer = setTimeout(() => {
    processPerkinsChord();
    perkinsKeysPressed = {};
  }, 120);
}

/** @returns {Function} */
export function setupPerkinsKeyboard() {
  window.addEventListener('keydown', perkinsKeydownHandler);
  window.addEventListener('keyup', perkinsKeyupHandler);
  return perkinsKeyupHandler;
}
