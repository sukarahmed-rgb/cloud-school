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
  describe('enterBrailleChar', () => {
    test('appends braille char to answer field', () => {
      currentBrailleDots.add(1);
      const answer = document.getElementById('assignment-student-answer');
      enterBrailleChar();
      expect(answer.value).toBe('ا');
      expect(speak).toHaveBeenCalledWith('ا');
    });

    test('clears dots after entering char', () => {
      currentBrailleDots.add(1).add(2);
      enterBrailleChar();
      expect(currentBrailleDots.size).toBe(0);
    });

    test('does nothing for unknown pattern', () => {
      currentBrailleDots.add(1).add(6);
      enterBrailleChar();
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
  describe('addSpaceToAnswer', () => {
    test('appends space and speaks', () => {
      addSpaceToAnswer();
      expect(document.getElementById('assignment-student-answer').value).toBe(' ');
      expect(speak).toHaveBeenCalledWith('مسافة');
    });
  });
});
