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

describe('offline-sync.js', () => {
  test('syncOfflineData processes all pending saves', async () => {
    mod = await import('../../src/modules/offline-sync.js');
    await mod.queueOfflineSave('submissions', { answer: 'a1' });
    await mod.queueOfflineSave('submissions', { answer: 'a2' });
    const serverSaveFn = jest.fn(() => Promise.resolve());
    await mod.syncOfflineData(serverSaveFn);
    expect(serverSaveFn).toHaveBeenCalledTimes(2);
    expect(serverSaveFn).toHaveBeenNthCalledWith(
      1,
      'submissions',
      expect.objectContaining({ answer: 'a1' }),
    );
    expect(serverSaveFn).toHaveBeenNthCalledWith(
      2,
      'submissions',
      expect.objectContaining({ answer: 'a2' }),
    );
    const remaining = await mod.getPendingSaves();
    expect(remaining.length).toBe(0);
  });
});

describe('offline-sync.js', () => {
  test('syncOfflineData does nothing when no pending saves', async () => {
    mod = await import('../../src/modules/offline-sync.js');
    const serverSaveFn = jest.fn();
    await mod.syncOfflineData(serverSaveFn);
    expect(serverSaveFn).not.toHaveBeenCalled();
  });
});
