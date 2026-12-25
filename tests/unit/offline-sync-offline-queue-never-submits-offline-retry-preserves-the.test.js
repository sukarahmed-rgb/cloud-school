/**
 * @jest-environment jsdom
 */

jest.mock('../../src/modules/server-backend.js', () => ({
  serverSave: jest.fn(() => Promise.resolve()),
  serverAvailable: false,
}));

import { createMockIndexedDB, mockDbStore } from './support/offline-sync-harness.js';

let mod;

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
  mockDbStore().push({ id: 999, collection: 'submissions', data: { answer: 'legacy' } });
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
  expect(mockDbStore()).toHaveLength(2);
  state.setCurrentUserSession({
    serverId: 'test-owner',
    name: 'A',
    role: 'student',
    contact: 'test@example.invalid',
  });
  await mod.syncOfflineData(save);
  expect(save).toHaveBeenCalledTimes(1);
  expect(mockDbStore()).toHaveLength(1);
  expect(mockDbStore()[0].id).toBe(999);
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
