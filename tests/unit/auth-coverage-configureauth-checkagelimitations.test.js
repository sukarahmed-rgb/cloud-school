// @ts-check
/**
 * @jest-environment jsdom
 */
import {
  configureAuth,
  checkAgeLimitations,
  handleLoginSubmit,
  enterApp,
  handleRegistrationSubmit,
  logout,
} from '../../src/modules/auth.js';

let mockCtx;
let mockAuth;

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();

  Element.prototype.scrollIntoView = jest.fn();

  document.body.innerHTML = `
    <div id="auth-gate" class="hidden"></div>
    <div id="dev-role-bar" class="hidden"></div>
    <div id="active-user-badge"></div>
    <div id="auth-warning-box" class="hidden"></div>
    <span id="auth-warning-text"></span>
    <select id="reg-role"><option value="student">Student</option><option value="teacher">Teacher</option></select>
    <input id="reg-age" value="14" />
    <input id="reg-parent-contact" value="" />
    <span id="label-parent-contact"></span>
    <button id="btn-auth-submit"></button>
    <input id="login-username" value="" />
    <input id="login-password" value="" />
    <input id="reg-name" value="Test" />
    <input id="reg-contact" value="test@test.com" />
    <input id="reg-password-new" value="password123" />
    <div id="login-form-container"></div>
    <div id="register-form-container" class="hidden"></div>
    <button data-action="logout"></button>
  `;

  mockAuth = {
    signInWithEmailAndPassword: jest.fn(),
    createUserWithEmailAndPassword: jest.fn(),
    signOut: jest.fn().mockResolvedValue(undefined),
  };

  window.firebase = {
    auth: jest.fn(() => mockAuth),
  };

  mockCtx = {
    __: jest.fn((key, ...args) => args[0] || key),
    speak: jest.fn(),
    setCurrentUserSession: jest.fn(),
    setUserId: jest.fn(),
    setIsAuthReady: jest.fn(),
    serverAvailable: false,
    switchRole: jest.fn(),
    showToast: jest.fn(),
    syncDataFromServer: jest.fn(),
    clearAllTimers: jest.fn(),
    serverLoginFirebase: jest.fn(),
    serverRegisterFirebase: jest.fn(),
    serverLogout: jest.fn(),
    getCurrentUserSession: jest.fn(() => null),
    getArabicRoleName: jest.fn((r) => r),
  };

  configureAuth(mockCtx);

  window.__ = jest.fn((k, ...args) => args[0] || k);
  window.speak = jest.fn();
  window.escapeHtml = jest.fn((s) => (s === null || s === undefined ? '' : String(s)));
});

afterEach(() => {
  jest.useRealTimers();
});

function makeEvent() {
  return { preventDefault: jest.fn() };
}

// ─── configureAuth ───────────────────────────────────────────────────────────

describe('configureAuth', () => {
  test('sets ctx so exported functions can use it', () => {
    const custom = { __: jest.fn(() => ''), speak: jest.fn() };
    configureAuth(custom);
    document.getElementById('reg-role').value = 'student';
    document.getElementById('reg-age').value = '15';
    expect(() => checkAgeLimitations()).not.toThrow();
  });
});

describe('checkAgeLimitations', () => {
  test('no ctx does nothing', () => {
    configureAuth(null);
    expect(() => checkAgeLimitations()).not.toThrow();
  });

  test('non-student role returns early', () => {
    document.getElementById('reg-role').value = 'teacher';
    checkAgeLimitations();
    expect(mockCtx.__).not.toHaveBeenCalled();
    expect(document.getElementById('btn-auth-submit').disabled).toBe(false);
  });

  test('age < 12 disables submit and shows warning', () => {
    document.getElementById('reg-age').value = '8';
    checkAgeLimitations();

    const warningBox = document.getElementById('auth-warning-box');
    expect(warningBox.classList.contains('hidden')).toBe(false);
    expect(document.getElementById('auth-warning-text').textContent).toBeTruthy();
    expect(document.getElementById('btn-auth-submit').disabled).toBe(true);
    expect(document.getElementById('btn-auth-submit').classList.contains('opacity-50')).toBe(true);
    expect(
      document.getElementById('btn-auth-submit').classList.contains('cursor-not-allowed'),
    ).toBe(true);
    expect(mockCtx.speak).toHaveBeenCalled();
  });

  test('age >= 12 enables submit and sets parent contact required', () => {
    document.getElementById('reg-age').value = '15';
    checkAgeLimitations();

    expect(document.getElementById('btn-auth-submit').disabled).toBe(false);
    expect(document.getElementById('btn-auth-submit').classList.contains('opacity-50')).toBe(false);
    expect(document.getElementById('reg-parent-contact').required).toBe(true);
    expect(document.getElementById('reg-parent-contact').getAttribute('required')).toBe('required');
    expect(mockCtx.speak).toHaveBeenCalled();
  });

  test('NaN age returns early without showing warning or disabling button', () => {
    document.getElementById('reg-age').value = 'abc';
    checkAgeLimitations();

    const warningBox = document.getElementById('auth-warning-box');
    expect(warningBox.classList.contains('hidden')).toBe(true);
    expect(document.getElementById('btn-auth-submit').disabled).toBe(false);
    expect(mockCtx.speak).not.toHaveBeenCalled();
  });
});
