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

describe('handleLoginSubmit', () => {
  test('successful login with server', async () => {
    document.getElementById('login-username').value = 'user@test.com';
    document.getElementById('login-password').value = 'pass123';
    mockCtx.serverAvailable = true;

    const mockUser = {
      uid: 'uid-123',
      getIdToken: jest.fn().mockResolvedValue('token-abc'),
    };
    const mockCred = { user: mockUser };
    mockAuth.signInWithEmailAndPassword.mockResolvedValue(mockCred);
    mockCtx.serverLoginFirebase.mockResolvedValue({
      name: 'ServerUser',
      email: 'user@test.com',
      role: 'teacher',
      id: 'server-id-1',
    });

    const e = makeEvent();
    await handleLoginSubmit(e);

    expect(mockCtx.serverLoginFirebase).toHaveBeenCalledWith('token-abc');
    expect(mockCtx.syncDataFromServer).toHaveBeenCalled();
    expect(mockCtx.setCurrentUserSession).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'ServerUser',
        serverAuth: true,
        serverId: 'server-id-1',
      }),
    );
  });
});

describe('handleLoginSubmit', () => {
  test('successful login without server', async () => {
    document.getElementById('login-username').value = 'user@test.com';
    document.getElementById('login-password').value = 'pass123';
    mockCtx.serverAvailable = false;

    const mockUser = { uid: 'uid-456' };
    const mockCred = { user: mockUser };
    mockAuth.signInWithEmailAndPassword.mockResolvedValue(mockCred);

    const e = makeEvent();
    await handleLoginSubmit(e);

    expect(mockCtx.serverLoginFirebase).not.toHaveBeenCalled();
    expect(mockCtx.syncDataFromServer).not.toHaveBeenCalled();
    expect(mockCtx.setCurrentUserSession).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'user',
        role: 'student',
        serverAuth: false,
        userId: 'uid-456',
      }),
    );
  });
});
