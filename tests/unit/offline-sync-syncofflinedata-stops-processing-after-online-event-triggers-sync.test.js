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
  test('syncOfflineData stops processing after a failure', async () => {
    mod = await import('../../src/modules/offline-sync.js');
    await mod.queueOfflineSave('submissions', { answer: 'ok1' });
    await mod.queueOfflineSave('submissions', { answer: 'ok2' });
    const serverSaveFn = jest
      .fn()
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error('server down'))
      .mockResolvedValueOnce(undefined);
    await mod.syncOfflineData(serverSaveFn);
    expect(serverSaveFn).toHaveBeenCalledTimes(2);
    const remaining = await mod.getPendingSaves();
    expect(remaining.length).toBe(1);
    expect(remaining[0].data.answer).toBe('ok2');
  });
});

describe('offline-sync.js', () => {
  test('online event triggers sync through backend serverSave', async () => {
    const backend = await import('../../src/modules/server-backend.js');
    mod = await import('../../src/modules/offline-sync.js');
    await mod.queueOfflineSave('submissions', { answer: 'sync-me' });
    window.dispatchEvent(new Event('online'));
    await new Promise((r) => setTimeout(r, 50));
    expect(backend.serverSave).toHaveBeenCalledWith(
      'submissions',
      expect.objectContaining({ answer: 'sync-me' }),
    );
  });
});
