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
  describe('deleteLastChar', () => {
    test('removes last character', () => {
      const answer = document.getElementById('assignment-student-answer');
      answer.value = 'اختبار';
      deleteLastChar();
      expect(answer.value).toBe('اختبا');
    });

    test('does nothing when empty', () => {
      deleteLastChar();
      expect(document.getElementById('assignment-student-answer').value).toBe('');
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
  describe('toggleBrailleKeyboard', () => {
    test('toggles screen braille keyboard', () => {
      const kb = document.getElementById('screen-braille-keyboard');
      expect(kb.classList.contains('hidden')).toBe(true);
      toggleBrailleKeyboard('screen');
      expect(kb.classList.contains('hidden')).toBe(false);
      toggleBrailleKeyboard('screen');
      expect(kb.classList.contains('hidden')).toBe(true);
    });

    test('toggles perkins braille keyboard', () => {
      const kb = document.getElementById('perkins-braille-keyboard');
      expect(kb.classList.contains('hidden')).toBe(true);
      toggleBrailleKeyboard('perkins');
      expect(kb.classList.contains('hidden')).toBe(false);
      toggleBrailleKeyboard('perkins');
      expect(kb.classList.contains('hidden')).toBe(true);
    });

    test('focuses dot-1 when opening screen keyboard', () => {
      const dot1 = document.getElementById('dot-1');
      jest.spyOn(dot1, 'focus');
      toggleBrailleKeyboard('screen');
      expect(dot1.focus).toHaveBeenCalled();
    });
  });
});
