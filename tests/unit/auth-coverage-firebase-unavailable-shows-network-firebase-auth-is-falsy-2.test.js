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

describe('handleRegistrationSubmit', () => {
  test('firebase unavailable shows network error', async () => {
    document.getElementById('reg-role').value = 'teacher';
    document.getElementById('reg-age').value = '25';
    document.getElementById('reg-contact').value = 'user@test.com';
    document.getElementById('reg-name').value = 'User';
    document.getElementById('reg-password-new').value = 'pass123';
    delete window.firebase;

    const e = makeEvent();
    await handleRegistrationSubmit(e);

    expect(document.getElementById('auth-warning-box').classList.contains('hidden')).toBe(false);
    expect(mockCtx.__).toHaveBeenCalledWith('errorNetwork');
    expect(mockCtx.speak).toHaveBeenCalled();
  });
});

describe('handleRegistrationSubmit', () => {
  test('firebase.auth is falsy shows network error', async () => {
    document.getElementById('reg-role').value = 'teacher';
    document.getElementById('reg-age').value = '25';
    document.getElementById('reg-contact').value = 'user@test.com';
    document.getElementById('reg-name').value = 'User';
    document.getElementById('reg-password-new').value = 'pass123';
    window.firebase = { auth: null };

    const e = makeEvent();
    await handleRegistrationSubmit(e);

    expect(document.getElementById('auth-warning-box').classList.contains('hidden')).toBe(false);
    expect(mockCtx.__).toHaveBeenCalledWith('errorNetwork');
  });
});
