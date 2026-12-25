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
  test('queueOfflineSave queues a save and returns true', async () => {
    mod = await import('../../src/modules/offline-sync.js');
    const result = await mod.queueOfflineSave('submissions', { answer: 'test' });
    expect(result).toBe(true);
  });
});

describe('offline-sync.js', () => {
  test('queueOfflineSave stores data with collection and timestamp', async () => {
    mod = await import('../../src/modules/offline-sync.js');
    await mod.queueOfflineSave('assignments', { title: 'hw1' });
    expect(mockDbStore().length).toBe(1);
    expect(mockDbStore()[0].collection).toBe('assignments');
    expect(mockDbStore()[0].data.title).toBe('hw1');
    expect(mockDbStore()[0].timestamp).toBeGreaterThan(0);
  });
});
