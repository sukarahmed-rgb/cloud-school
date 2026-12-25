// @ts-check
// Public surface of the braille input. The steps live in the sibling modules:
// the dots, the Perkins keyboard, the answer field, the cheat sheet and the
// on-screen keyboards.

export {
  currentBrailleDots,
  toggleBrailleDot,
  enterBrailleChar,
  clearBrailleDots,
} from './braille-dots.js';
export { perkinsKeysPressed, perkinsKeyupTimer, setupPerkinsKeyboard, processPerkinsChord } from './braille-perkins.js';
export { addSpaceToAnswer, deleteLastChar } from './braille-answer.js';
export {
  currentCheatDots,
  toggleCheatDot,
  pronounceCheatBraille,
  clearCheatDots,
} from './braille-cheat.js';
export { toggleBrailleKeyboard } from './braille-keyboard.js';
