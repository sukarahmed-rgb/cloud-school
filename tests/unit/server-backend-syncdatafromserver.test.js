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
  describe('syncDataFromServer', () => {
    beforeEach(() => {
      setCurrentUserSession({
        serverId: 'sync-test',
        role: 'teacher',
        name: 'Test',
        contact: 'test@example.invalid',
      });
    });
    test('returns early when server is unavailable', async () => {
      globalThis.fetch.mockRejectedValue(new Error('fail'));
      await checkServerHealth();
      const result = await syncDataFromServer();
      expect(result).toBeUndefined();
    });

    test('fetches and stores data from server', async () => {
      globalThis.fetch
        .mockResolvedValueOnce(mockResponse({ status: 'ok' }))
        .mockResolvedValueOnce(mockResponse([{ id: 'b1' }]))
        .mockResolvedValueOnce(mockResponse([{ id: 'a1' }]))
        .mockResolvedValueOnce(mockResponse([{ id: 's1' }]))
        .mockResolvedValueOnce(mockResponse([{ id: 'st1' }]));
      await checkServerHealth();
      syncDataFromServer();
      await new Promise((r) => setTimeout(r, 50));
      expect(localData.books).toEqual([{ id: 'b1' }]);
      expect(localData.assignments).toEqual([{ id: 'a1' }]);
      expect(localData.submissions).toEqual([{ id: 's1' }]);
      expect(localData.students).toEqual([{ id: 'st1' }]);
      expect(saveLocalData).toHaveBeenCalled();
    });

    test('handles empty data from server', async () => {
      globalThis.fetch
        .mockResolvedValueOnce(mockResponse({ status: 'ok' }))
        .mockResolvedValueOnce(mockResponse([]))
        .mockResolvedValueOnce(mockResponse([]))
        .mockResolvedValueOnce(mockResponse([]))
        .mockResolvedValueOnce(mockResponse([]));
      await checkServerHealth();
      syncDataFromServer();
      await new Promise((r) => setTimeout(r, 50));
      expect(localData.books).toEqual([]);
      expect(saveLocalData).toHaveBeenCalled();
    });

    test('continues on partial fetch failure', async () => {
      globalThis.fetch
        .mockResolvedValueOnce(mockResponse({ status: 'ok' }))
        .mockResolvedValueOnce(mockResponse([{ id: 'b1' }]))
        .mockRejectedValueOnce(new Error('fail'))
        .mockResolvedValueOnce(mockResponse([{ id: 's1' }]))
        .mockResolvedValueOnce(mockResponse([{ id: 'st1' }]));
      await checkServerHealth();
      syncDataFromServer();
      await new Promise((r) => setTimeout(r, 50));
      expect(localData.books).toEqual([{ id: 'b1' }]);
    });
  });
});
