/**
 * @jest-environment jsdom
 *
 * A failed save or load must be visible: an error log, an event other parts can
 * react to, and an explicit message to the student. Silence is the bug.
 */
import { saveLocalData, loadLocalData } from '../../src/modules/local-data.js';
import {
  setCurrentUserSession,
  getAccountStorageKey,
  localData,
} from '../../src/modules/app-state.js';
import { checkServerSession } from '../../src/modules/server-auth.js';
import { serverLogout } from '../../src/modules/server-http.js';

let failures;
let errorLog;

beforeEach(() => {
  failures = [];
  errorLog = jest.spyOn(console, 'error').mockImplementation(() => {});
  window.addEventListener('school-storage-failed', (event) => failures.push(event.detail.action));
  localStorage.clear();
  setCurrentUserSession({ serverId: 'owner-a', contact: 'a@example.invalid', role: 'student' });
});

afterEach(() => {
  errorLog.mockRestore();
  jest.restoreAllMocks();
});

describe('storage failures are visible', () => {
  test('a failed save is logged and announced', () => {
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    saveLocalData();
    expect(failures).toContain('save');
    expect(errorLog).toHaveBeenCalledWith('[storage] save failed:', 'quota');
  });

  test('a failed load is logged and announced', () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    loadLocalData();
    expect(failures).toContain('load');
    expect(errorLog).toHaveBeenCalledWith('[storage] load failed:', 'denied');
  });

  test('a failed preserve before an account switch is announced', () => {
    localData.books = [{ id: 'b1' }];
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    setCurrentUserSession({ serverId: 'owner-b', contact: 'b@example.invalid', role: 'student' });
    expect(failures).toContain('preserve');
    expect(errorLog).toHaveBeenCalledWith('[storage] preserve failed:', 'quota');
  });

  test('a failed restore of the incoming account is announced', () => {
    const next = { serverId: 'owner-c', contact: 'c@example.invalid', role: 'student' };
    localStorage.setItem(getAccountStorageKey(next), '{not json');
    setCurrentUserSession(next);
    expect(failures).toContain('restore');
    expect(errorLog).toHaveBeenCalledWith('[storage] restore failed:', expect.any(String));
  });

  test('a failed session check stays fail-closed and is logged', async () => {
    globalThis.fetch = jest.fn(() => Promise.reject(new Error('offline')));
    const { setServerAvailable } = await import('../../src/modules/server-http.js');
    setServerAvailable(true);
    await expect(checkServerSession()).resolves.toBeNull();
    expect(errorLog).toHaveBeenCalledWith('[server] session check failed:', 'offline');
  });

  test('a failed logout request is logged instead of swallowed', async () => {
    globalThis.fetch = jest.fn(() => Promise.reject(new Error('offline')));
    await expect(serverLogout()).resolves.toBeUndefined();
    expect(errorLog).toHaveBeenCalledWith('[server] logout request failed:', 'offline');
  });
});
