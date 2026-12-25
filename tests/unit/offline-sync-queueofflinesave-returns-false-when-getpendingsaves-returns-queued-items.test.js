/**
 * @jest-environment jsdom
 */

jest.mock('../../src/modules/server-backend.js', () => ({
  serverSave: jest.fn(() => Promise.resolve()),
  serverAvailable: false,
}));

let mod;
let mockDbStore;

function createMockIndexedDB() {
  mockDbStore = [];

  function makeRequest(result, shouldFail = false) {
    const req = { onsuccess: null, onerror: null, onupgradeneeded: null };
    Object.defineProperty(req, 'target', { get: () => req });
    req.result = result;
    setTimeout(() => {
      if (shouldFail) {
        req.onerror?.({ target: { error: new Error('mock error') } });
      } else {
        req.onsuccess?.({ target: { result } });
      }
    }, 0);
    return req;
  }

  const store = {
    add: jest.fn((item) => {
      const id = mockDbStore.length + 1;
      mockDbStore.push({ ...item, id });
      return makeRequest(id);
    }),
    getAll: jest.fn(() => makeRequest([...mockDbStore])),
    delete: jest.fn((id) => {
      mockDbStore = mockDbStore.filter((i) => i.id !== id);
      return makeRequest(true);
    }),
  };

  const db = {
    objectStoreNames: { contains: jest.fn(() => true) },
    createObjectStore: jest.fn(),
    transaction: jest.fn(() => ({
      objectStore: jest.fn(() => store),
    })),
  };

  return {
    open: jest.fn(() => makeRequest(db)),
  };
}

beforeEach(async () => {
  jest.resetModules();
  global.indexedDB = createMockIndexedDB();
  const state = await import('../../src/modules/app-state.js');
  state.setCurrentUserSession({
    serverId: 'test-owner',
    name: 'Test',
    role: 'student',
    contact: 'test@example.invalid',
  });

  global.navigator.serviceWorker = {
    ready: Promise.resolve({
      sync: { register: jest.fn(() => Promise.resolve()) },
    }),
    addEventListener: jest.fn(),
  };
});

afterEach(() => {
  delete global.indexedDB;
  delete global.window.SyncManager;
});

describe('offline-sync.js', () => {
  test('queueOfflineSave returns false when indexedDB fails', async () => {
    global.indexedDB.open = jest.fn(() => {
      const req = { onsuccess: null, onerror: null, onupgradeneeded: null };
      setTimeout(() => req.onerror?.({ target: { error: new Error('open failed') } }), 0);
      return req;
    });
    mod = await import('../../src/modules/offline-sync.js');
    const result = await mod.queueOfflineSave('submissions', {});
    expect(result).toBe(false);
  });
});

describe('offline-sync.js', () => {
  test('getPendingSaves returns queued items', async () => {
    mod = await import('../../src/modules/offline-sync.js');
    await mod.queueOfflineSave('submissions', { answer: 'a1' });
    await mod.queueOfflineSave('submissions', { answer: 'a2' });
    const items = await mod.getPendingSaves();
    expect(items.length).toBe(2);
    expect(items[0].data.answer).toBe('a1');
    expect(items[1].data.answer).toBe('a2');
  });
});
