import {
  ERROR_LEVELS,
  secureRandomInt,
  handleError,
  notifyListeners,
  listeners,
  setupGlobalErrorHandler,
  getErrorLog,
  clearErrorLog,
} from '../../src/modules/error-handler.js';
import { showToast } from '../../src/modules/ui-core.js';
import { speakToUser } from '../../src/modules/audio-core.js';

jest.mock('../../src/modules/ui-core.js', () => ({ showToast: jest.fn() }));
jest.mock('../../src/modules/audio-core.js', () => ({ speakToUser: jest.fn() }));

beforeEach(() => {
  listeners.length = 0;
  window.__ = jest.fn((key, ...args) => args[0] || key);
  window.speak = jest.fn();
  window.crypto = {
    getRandomValues: jest.fn((arr) => {
      arr[0] = 42;
    }),
  };
  document.body.innerHTML = '<div id="toast"></div>';
  delete window.firebase;
  delete window.Sentry;
  jest.useFakeTimers();
  jest.clearAllMocks();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('error-handler.js - ERROR_LEVELS', () => {
  test('has expected levels', () => {
    expect(ERROR_LEVELS).toEqual({ INFO: 'info', WARN: 'warn', ERROR: 'error', FATAL: 'fatal' });
  });
});

describe('error-handler.js - secureRandomInt', () => {
  test('returns number within range', () => {
    const result = secureRandomInt(1, 10);
    expect(result).toBeGreaterThanOrEqual(1);
    expect(result).toBeLessThanOrEqual(10);
  });
});
