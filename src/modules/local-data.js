// @ts-check
import { getAccountStorageKey, localData } from './app-state.js';

export function saveLocalData() {
  try {
    const key = getAccountStorageKey();
    if (key) {
      localStorage.setItem(key, JSON.stringify(localData));
    }
  } catch (e) {
    console.warn('Failed to save local data:', e);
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
    console.warn('Failed to load local data:', e);
  }
}
