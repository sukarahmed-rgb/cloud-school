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

describe('error-handler.js - setupGlobalErrorHandler', () => {
  let addEventListenerSpy;

  beforeEach(() => {
    addEventListenerSpy = jest.spyOn(window, 'addEventListener');
  });

  test('registers unhandledrejection and error listeners', () => {
    setupGlobalErrorHandler();
    expect(addEventListenerSpy).toHaveBeenCalledWith('unhandledrejection', expect.any(Function));
    expect(addEventListenerSpy).toHaveBeenCalledWith('error', expect.any(Function));
  });

  test('unhandledrejection handler calls handleError', () => {
    setupGlobalErrorHandler();
    const handler = addEventListenerSpy.mock.calls.find((c) => c[0] === 'unhandledrejection')[1];
    const reason = new Error('async fail');
    handler({ reason });
    expect(showToast).toHaveBeenCalled();
  });

  test('unhandledrejection handler sends to Sentry when available', () => {
    window.Sentry = { captureException: jest.fn(), init: jest.fn() };
    setupGlobalErrorHandler();
    const handler = addEventListenerSpy.mock.calls.find((c) => c[0] === 'unhandledrejection')[1];
    handler({ reason: new Error('async fail') });
    expect(window.Sentry.captureException).toHaveBeenCalled();
  });

  test('error handler calls handleError', () => {
    setupGlobalErrorHandler();
    const handler = addEventListenerSpy.mock.calls.find((c) => c[0] === 'error')[1];
    handler({ error: new Error('dom fail'), message: 'dom fail' });
    expect(showToast).toHaveBeenCalled();
  });

  test('error handler sends to Sentry when available', () => {
    window.Sentry = { captureException: jest.fn(), init: jest.fn() };
    setupGlobalErrorHandler();
    const handler = addEventListenerSpy.mock.calls.find((c) => c[0] === 'error')[1];
    handler({ error: new Error('dom fail') });
    expect(window.Sentry.captureException).toHaveBeenCalled();
  });

  test('error handler uses event.message when event.error is missing', () => {
    window.Sentry = { captureException: jest.fn(), init: jest.fn() };
    setupGlobalErrorHandler();
    const handler = addEventListenerSpy.mock.calls.find((c) => c[0] === 'error')[1];
    handler({ message: 'string message' });
    expect(window.Sentry.captureException).toHaveBeenCalled();
  });

  test('initializes Sentry when available', () => {
    window.Sentry = { init: jest.fn(), captureException: jest.fn() };
    setupGlobalErrorHandler();
    expect(window.Sentry.init).toHaveBeenCalled();
  });

  test('does not init Sentry when unavailable', () => {
    setupGlobalErrorHandler();
    expect(window.Sentry).toBeUndefined();
  });
});

describe('error-handler.js - getErrorLog / clearErrorLog', () => {
  beforeEach(() => {
    clearErrorLog();
  });

  test('getErrorLog returns empty array initially', () => {
    expect(getErrorLog()).toEqual([]);
  });

  test('handleError adds entry to error log', () => {
    handleError('test', new Error('boom'));
    const log = getErrorLog();
    expect(log.length).toBe(1);
    expect(log[0].level).toBe('error');
    expect(log[0].context).toBe('test');
    expect(log[0].message).toBe('boom');
    expect(log[0].timestamp).toBeGreaterThan(0);
  });

  test('clearErrorLog empties the log', () => {
    handleError('test', new Error('boom'));
    clearErrorLog();
    expect(getErrorLog()).toEqual([]);
  });

  test('error log caps at 100 entries', () => {
    for (let i = 0; i < 110; i++) {
      handleError('test', new Error(`err${i}`));
    }
    const log = getErrorLog();
    expect(log.length).toBe(100);
    expect(log[0].message).toBe('err10');
  });
});
