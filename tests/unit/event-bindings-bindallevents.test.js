// @ts-check
/**
 * @jest-environment jsdom
 */
import { setupEventBindings } from './support/event-bindings-setup.js';

jest.mock('../../src/modules/speech.js', () => ({
  speak: jest.fn(),
  toggleTtsEngine: jest.fn(),
  toggleAudioCoPilot: jest.fn(),
  toggleScreenReaderMode: jest.fn(),
  setupAccessibleVoices: jest.fn(),
  screenReaderMode: false,
}));

beforeEach(() => {
  jest.useFakeTimers();
  Element.prototype.scrollIntoView = jest.fn();
  setupEventBindings();
});

describe('event-bindings.js - bindAllEvents', () => {
  test('binds click events without throwing', () => {
    expect(() => {
      document.getElementById('tts-engine-toggle').click();
      document.getElementById('lang-toggle').click();
      document.getElementById('btn-help-shortcuts').click();
      document.querySelector('[data-action="logout"]').click();
      document.querySelector('[data-role-switch="student"]').click();
      document.querySelector('[data-student-section="books"]').click();
      document.getElementById('btn-opt-A').click();
      document.querySelector('[data-action="submit-quiz"]').click();
    }).not.toThrow();
  });

  test('registers form submit handlers', () => {
    expect(() => {
      document.querySelector('[data-action="login-form"]').dispatchEvent(new Event('submit'));
      document.querySelector('[data-action="auth-form"]').dispatchEvent(new Event('submit'));
      document
        .querySelector('[data-action="teacher-book-form"]')
        .dispatchEvent(new Event('submit'));
      document
        .querySelector('[data-action="teacher-quiz-form"]')
        .dispatchEvent(new Event('submit'));
    }).not.toThrow();
  });

  test('proxy URL input is populated', () => {
    expect(document.getElementById('proxy-url-input').value).toBe('http://localhost:3001');
  });

  test('save proxy URL button works', () => {
    localStorage.removeItem('cloudSchoolProxyUrl');
    document.getElementById('btn-save-proxy-url').click();
    expect(localStorage.getItem('cloudSchoolProxyUrl')).toBe('http://localhost:3001');
  });

  afterEach(() => {
    delete global.indexedDB;
  });
});
