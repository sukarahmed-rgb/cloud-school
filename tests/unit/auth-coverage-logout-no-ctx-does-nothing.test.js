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

describe('logout', () => {
  test('no ctx does nothing', () => {
    configureAuth(null);
    expect(() => logout()).not.toThrow();
  });

  test('resets session, hides dev bar, shows login form', () => {
    logout();

    expect(mockCtx.setCurrentUserSession).toHaveBeenCalledWith(null);
    expect(mockCtx.setUserId).toHaveBeenCalledWith(null);
    expect(mockCtx.setIsAuthReady).toHaveBeenCalledWith(false);
    expect(mockCtx.clearAllTimers).toHaveBeenCalledTimes(1);
    expect(document.getElementById('auth-gate').classList.contains('hidden')).toBe(false);
    expect(document.getElementById('dev-role-bar').classList.contains('hidden')).toBe(true);
    expect(document.querySelector('[data-action="logout"]').classList.contains('hidden')).toBe(
      true,
    );
    expect(document.getElementById('login-form-container').classList.contains('hidden')).toBe(
      false,
    );
    expect(document.getElementById('register-form-container').classList.contains('hidden')).toBe(
      true,
    );
    expect(document.getElementById('login-username').value).toBe('');
    expect(document.getElementById('login-password').value).toBe('');
    expect(mockCtx.speak).toHaveBeenCalled();
  });

  test('with serverAuth calls serverLogout', () => {
    mockCtx.getCurrentUserSession.mockReturnValue({ serverAuth: true });
    logout();
    expect(mockCtx.serverLogout).toHaveBeenCalledTimes(1);
  });

  test('without serverAuth does not call serverLogout', () => {
    mockCtx.getCurrentUserSession.mockReturnValue({ serverAuth: false });
    logout();
    expect(mockCtx.serverLogout).not.toHaveBeenCalled();
  });

  test('without session does not call serverLogout', () => {
    mockCtx.getCurrentUserSession.mockReturnValue(null);
    logout();
    expect(mockCtx.serverLogout).not.toHaveBeenCalled();
  });
});

describe('handleLoginSubmit', () => {
  test('no ctx does nothing', async () => {
    configureAuth(null);
    const e = makeEvent();
    await expect(handleLoginSubmit(e)).resolves.toBeUndefined();
  });
});
