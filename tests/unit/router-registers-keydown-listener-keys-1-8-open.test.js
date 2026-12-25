import {
  openStudentSection,
  closeStudentSection,
  setupKeyboardShortcuts,
} from '../../src/modules/router.js';
import { showKeyboardHelp } from '../../src/modules/ui-core.js';
import {
  speak,
  toggleScreenReaderMode,
  toggleAudioCoPilot,
  toggleTtsEngine,
} from '../../src/modules/speech.js';
import { renderStudentBooks, controlAudiobook } from '../../src/modules/books.js';
import { renderStudentAssignments } from '../../src/modules/quizzes.js';
import { renderStudentDashboard } from '../../src/modules/dashboards/student-dashboard.js';
import { cycleTheme, adjustTextSize } from '../../src/modules/accessibility.js';
import { toggleAudioRecording } from '../../src/modules/recording.js';

jest.mock('../../src/modules/ui-core.js', () => ({
  showKeyboardHelp: jest.fn(),
  focusElement: jest.fn(),
}));

jest.mock('../../src/modules/i18n.js', () => ({
  __: jest.fn((key, ...args) => args[0] || key),
}));

jest.mock('../../src/modules/speech.js', () => ({
  speak: jest.fn(),
  setupAccessibleVoices: jest.fn(),
  toggleScreenReaderMode: jest.fn(),
  toggleAudioCoPilot: jest.fn(),
  toggleTtsEngine: jest.fn(),
}));

jest.mock('../../src/modules/books.js', () => ({
  renderStudentBooks: jest.fn(),
  controlAudiobook: jest.fn(),
}));

jest.mock('../../src/modules/quizzes.js', () => ({
  renderStudentAssignments: jest.fn(),
}));

jest.mock('../../src/modules/dashboards/student-dashboard.js', () => ({
  renderStudentDashboard: jest.fn(),
}));

jest.mock('../../src/modules/accessibility.js', () => ({
  cycleTheme: jest.fn(),
  adjustTextSize: jest.fn(),
}));

jest.mock('../../src/modules/recording.js', () => ({
  toggleAudioRecording: jest.fn(),
}));

beforeEach(() => {
  jest.useFakeTimers();
  document.body.innerHTML = `
    <div id="student-sub-books" class="hidden"></div>
    <div id="student-sub-assignments" class="hidden"></div>
    <div id="student-sub-image-describer" class="hidden"></div>
    <div id="student-sub-games" class="hidden"></div>
    <div id="student-sub-ai-tutor" class="hidden"></div>
    <div id="student-sub-dialogic-classroom" class="hidden"></div>
    <div id="student-sub-study-group" class="hidden"></div>
    <div id="student-sub-dashboard" class="hidden"></div>
    <div id="student-section-container" class="hidden"></div>
    <div id="student-section-title"></div>
    <div id="main-content"></div>
    <div id="dev-role-bar" class="hidden"></div>
    <button data-student-section="books" class="bg-yellow-400"></button>
    <button id="dot-1"></button>
  `;
  Element.prototype.scrollIntoView = jest.fn();
  jest.clearAllMocks();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('router.js - setupKeyboardShortcuts', () => {
  test('registers keydown listener', () => {
    setupKeyboardShortcuts();
    const event = new KeyboardEvent('keydown', { key: 'Escape' });
    document.dispatchEvent(event);
    jest.advanceTimersByTime(100);
    expect(speak).toHaveBeenCalled();
  });
});

describe('router.js - setupKeyboardShortcuts', () => {
  test('keys 1-8 open corresponding sections', () => {
    setupKeyboardShortcuts();
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8'];
    keys.forEach((key) => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key }));
    });
    expect(renderStudentBooks).toHaveBeenCalled();
    expect(renderStudentAssignments).toHaveBeenCalled();
    expect(renderStudentDashboard).toHaveBeenCalled();
  });
});
