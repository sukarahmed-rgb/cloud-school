import {
  toggleBrailleDot,
  clearBrailleDots,
  enterBrailleChar,
  addSpaceToAnswer,
  deleteLastChar,
  toggleBrailleKeyboard,
  currentBrailleDots,
  currentCheatDots,
  toggleCheatDot,
  clearCheatDots,
  pronounceCheatBraille,
  setupPerkinsKeyboard,
  processPerkinsChord,
  perkinsKeysPressed,
} from '../../src/modules/braille-input.js';
import { speak } from '../../src/modules/speech.js';

const translations = {
  space: 'مسافة',
  brailleKbClosed: 'braille keyboard closed',
  screenBrailleKbOpened: 'screen braille keyboard opened',
  perkinsBrailleKbOpened: 'perkins braille keyboard opened',
};
const mockT = jest.fn((key, ...args) => args[0] || translations[key] || key);
jest.mock('../../src/modules/i18n.js', () => ({
  __: (...args) => mockT(...args),
}));

jest.mock('../../src/modules/speech.js', () => ({
  speak: jest.fn(),
}));

describe('braille-input.js', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <textarea id="assignment-student-answer"></textarea>
      <div id="screen-braille-keyboard" class="hidden"></div>
      <div id="perkins-braille-keyboard" class="hidden"></div>
      <button id="dot-1"></button>
      <button id="perkins-key-7"></button>
      <div id="braille-char-preview">x</div>
      <div id="cheat-char-preview">y</div>
    `;
    jest.clearAllMocks();
    mockT.mockImplementation((key, ...args) => args[0] || translations[key] || key);

    currentBrailleDots.clear();
    currentCheatDots.clear();
    // Clear perkins state
    Object.keys(perkinsKeysPressed).forEach((k) => delete perkinsKeysPressed[k]);
  });
  describe('toggleBrailleDot', () => {
    test('toggles single dot and refreshes preview', () => {
      toggleBrailleDot(1);
      expect(currentBrailleDots.has(1)).toBe(true);
      expect(document.getElementById('braille-char-preview').textContent).toBe('ا');
    });

    test('toggles dot off when already active', () => {
      currentBrailleDots.add(1);
      toggleBrailleDot(1);
      expect(currentBrailleDots.has(1)).toBe(false);
    });

    test('toggles multiple dots with array', () => {
      toggleBrailleDot([1, 2, 3]);
      expect(currentBrailleDots.has(1)).toBe(true);
      expect(currentBrailleDots.has(2)).toBe(true);
      expect(currentBrailleDots.has(3)).toBe(true);
      expect(currentBrailleDots.size).toBe(3);
    });

    test('toggles off already active dots in array', () => {
      currentBrailleDots.add(1);
      currentBrailleDots.add(2);
      toggleBrailleDot([1, 3]);
      expect(currentBrailleDots.has(1)).toBe(false);
      expect(currentBrailleDots.has(2)).toBe(true);
      expect(currentBrailleDots.has(3)).toBe(true);
    });
  });
});

describe('braille-input.js', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <textarea id="assignment-student-answer"></textarea>
      <div id="screen-braille-keyboard" class="hidden"></div>
      <div id="perkins-braille-keyboard" class="hidden"></div>
      <button id="dot-1"></button>
      <button id="perkins-key-7"></button>
      <div id="braille-char-preview">x</div>
      <div id="cheat-char-preview">y</div>
    `;
    jest.clearAllMocks();
    mockT.mockImplementation((key, ...args) => args[0] || translations[key] || key);

    currentBrailleDots.clear();
    currentCheatDots.clear();
    // Clear perkins state
    Object.keys(perkinsKeysPressed).forEach((k) => delete perkinsKeysPressed[k]);
  });
  describe('clearBrailleDots', () => {
    test('clears all dots and resets preview', () => {
      currentBrailleDots.add(1).add(2).add(3);
      clearBrailleDots();
      expect(currentBrailleDots.size).toBe(0);
      expect(document.getElementById('braille-char-preview').textContent).toContain('—');
    });
  });
});
