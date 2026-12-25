// @ts-check
import { getAccountStorageKey, localData } from './app-state.js';
import { reportStorageFailure } from './storage-notice.js';

export function saveLocalData() {
  try {
    const key = getAccountStorageKey();
    if (key) {
      localStorage.setItem(key, JSON.stringify(localData));
    }
  } catch (e) {
    console.error('[storage] save failed:', e.message);
    reportStorageFailure('save');
  }
}

const STORED_COLLECTIONS = [
  'books',
  'assignments',
  'submissions',
  'students',
  'notifications',
  'gameProgress',
];

export function loadLocalData() {
  try {
    const key = getAccountStorageKey();
    const saved = key && localStorage.getItem(key);
    if (saved) {
      const parsed = JSON.parse(saved);
      for (const name of STORED_COLLECTIONS) {
        if (parsed[name]) {
          localData[name] = parsed[name];
        }
      }
    }
    if (!localData.notifications) {
      localData.notifications = [];
    }
    if (!localData.gameProgress) {
      localData.gameProgress = [];
    }
  } catch (e) {
    console.error('[storage] load failed:', e.message);
    reportStorageFailure('load');
  }
}
