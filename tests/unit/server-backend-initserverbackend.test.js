import {
  checkServerHealth,
  checkServerSession,
  serverLoginFirebase,
  serverRegisterFirebase,
  serverLogout,
  serverFetch,
  serverSave,
  initServerBackend,
  syncDataFromServer,
  getArabicRoleName,
} from '../../src/modules/server-backend.js';
import {
  localData,
  getCurrentUserSession,
  setCurrentUserSession,
} from '../../src/modules/app-state.js';
import { saveLocalData } from '../../src/modules/local-data.js';
import { __ } from '../../src/modules/i18n.js';

jest.mock('../../src/modules/local-data.js', () => ({
  saveLocalData: jest.fn(),
}));

jest.mock('../../src/modules/i18n.js', () => ({
  __: jest.fn((k, ...args) => args[0] || k),
}));

jest.mock('../../src/modules/role-switcher.js', () => ({
  switchRole: jest.fn(),
}));

function mockResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => (typeof body === 'string' ? JSON.parse(body) : body),
  };
}

describe('server-backend.js', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    globalThis.fetch = jest.fn();
    document.body.innerHTML = `
      <div id="auth-gate"></div>
      <div id="dev-role-bar" class="hidden"></div>
      <div id="active-user-badge"></div>
      <div id="toast"></div>
    `;
    __.mockImplementation((k, ...args) => args[0] || k);
    setCurrentUserSession(null);
    localData.books = [];
    localData.assignments = [];
    localData.submissions = [];
    localData.students = [];
    localStorage.clear();
  });

  afterEach(() => {
    delete globalThis.__server_base;
  });
  describe('initServerBackend', () => {
    test('handles missing DOM elements gracefully', async () => {
      document.body.innerHTML = '';
      globalThis.fetch.mockResolvedValue(mockResponse({ status: 'ok' }));
      await expect(initServerBackend()).resolves.toBeUndefined();
    });

    test('sets up user session when authenticated', async () => {
      const user = { name: 'Test', email: 'test@x.com', role: 'teacher', id: 'u1' };
      globalThis.fetch
        .mockResolvedValueOnce(mockResponse({ status: 'ok' }))
        .mockResolvedValueOnce(mockResponse({ configured: true }))
        .mockResolvedValueOnce(mockResponse({ authenticated: true, user }))
        .mockResolvedValue(mockResponse([]));
      await initServerBackend();
      const session = getCurrentUserSession();
      expect(session).toBeDefined();
      expect(session.name).toBe('Test');
      expect(session.role).toBe('teacher');
      expect(session.serverAuth).toBe(true);
    });

    test('removes gemini key from localStorage when server configured', async () => {
      localStorage.setItem('gemini_api_key', 'test-key');
      globalThis.fetch
        .mockResolvedValueOnce(mockResponse({ status: 'ok' }))
        .mockResolvedValueOnce(mockResponse({ configured: true }))
        .mockResolvedValueOnce(
          mockResponse({ authenticated: true, user: { name: 'T', role: 'student', id: '1' } }),
        )
        .mockResolvedValue(mockResponse([]));
      await initServerBackend();
      expect(localStorage.getItem('gemini_api_key')).toBeNull();
    });

    test('handles gemini key check failure gracefully', async () => {
      globalThis.fetch
        .mockResolvedValueOnce(mockResponse({ status: 'ok' }))
        .mockRejectedValueOnce(new Error('fail'))
        .mockResolvedValueOnce(mockResponse({ authenticated: false }));
      await expect(initServerBackend()).resolves.toBeUndefined();
    });

    test('uses contact field when email not available', async () => {
      const user = { name: 'T', contact: 'phone', role: 'student', id: '1' };
      globalThis.fetch
        .mockResolvedValueOnce(mockResponse({ status: 'ok' }))
        .mockResolvedValueOnce(mockResponse({ configured: false }))
        .mockResolvedValueOnce(mockResponse({ authenticated: true, user }))
        .mockResolvedValue(mockResponse([]));
      await initServerBackend();
      expect(getCurrentUserSession().contact).toBe('phone');
    });
  });
});
