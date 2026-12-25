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

test('offline queue never submits an earlier account or legacy ownerless item', async () => {
  mod = await import('../../src/modules/offline-sync.js');
  await mod.queueOfflineSave('submissions', { answer: 'private A' });
  mockDbStore.push({ id: 999, collection: 'submissions', data: { answer: 'legacy' } });
  const state = await import('../../src/modules/app-state.js');
  state.setCurrentUserSession({
    serverId: 'account-b',
    name: 'B',
    role: 'student',
    contact: 'b@example.invalid',
  });
  const save = jest.fn();
  await mod.syncOfflineData(save);
  expect(save).not.toHaveBeenCalled();
  expect(mockDbStore).toHaveLength(2);
  state.setCurrentUserSession({
    serverId: 'test-owner',
    name: 'A',
    role: 'student',
    contact: 'test@example.invalid',
  });
  await mod.syncOfflineData(save);
  expect(save).toHaveBeenCalledTimes(1);
  expect(mockDbStore).toHaveLength(1);
  expect(mockDbStore[0].id).toBe(999);
});

test('offline retry preserves the same mutation identifier after a lost response', async () => {
  mod = await import('../../src/modules/offline-sync.js');
  await mod.queueOfflineSave('submissions', { answer: 'retry' });
  const save = jest
    .fn()
    .mockRejectedValueOnce(new Error('response lost'))
    .mockResolvedValueOnce({ id: 'saved' });
  await mod.syncOfflineData(save);
  await mod.syncOfflineData(save);
  expect(save.mock.calls[0][1].clientMutationId).toBe(save.mock.calls[1][1].clientMutationId);
  expect(await mod.getPendingSaves()).toHaveLength(0);
});
