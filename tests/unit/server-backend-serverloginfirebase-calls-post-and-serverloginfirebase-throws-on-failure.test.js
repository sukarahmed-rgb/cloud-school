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
  test('serverLoginFirebase calls POST and returns result', async () => {
    globalThis.fetch.mockResolvedValue(mockResponse({ id: 'u1' }));
    const result = await serverLoginFirebase('test-token');
    expect(result.id).toBe('u1');
    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/auth/firebase-login'),
      expect.objectContaining({ method: 'POST' }),
    );
  });
});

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
  test('serverLoginFirebase throws on failure', async () => {
    globalThis.fetch.mockResolvedValue(mockResponse({ error: 'fail' }, 401));
    await expect(serverLoginFirebase('bad-token')).rejects.toThrow();
  });
});
