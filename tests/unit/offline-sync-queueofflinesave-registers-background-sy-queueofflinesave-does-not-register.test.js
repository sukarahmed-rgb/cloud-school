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
  test('queueOfflineSave registers background sync when SyncManager is available', async () => {
    global.window.SyncManager = class {};
    mod = await import('../../src/modules/offline-sync.js');
    await mod.queueOfflineSave('submissions', {});
    const reg = await global.navigator.serviceWorker.ready;
    expect(reg.sync.register).toHaveBeenCalledWith('sync-offline-data');
  });
});

describe('offline-sync.js', () => {
  test('queueOfflineSave does not register sync when SyncManager is absent', async () => {
    mod = await import('../../src/modules/offline-sync.js');
    await mod.queueOfflineSave('submissions', {});
    const reg = await global.navigator.serviceWorker.ready;
    expect(reg.sync.register).not.toHaveBeenCalled();
  });
});
