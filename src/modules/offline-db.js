// @ts-check
// The IndexedDB store that holds saves waiting for the server.

const DB_NAME = 'cloud_school_offline';
const DB_VERSION = 1;
export const STORE_NAME = 'pending_saves';

let dbInstance = null;

export function getDB() {
  if (dbInstance) {
    return Promise.resolve(dbInstance);
  }
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (e) => {
      const db = /** @type {IDBRequest} */ (e.target).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
      }
    };
    request.onsuccess = (e) => {
      dbInstance = /** @type {IDBRequest} */ (e.target).result;
      resolve(dbInstance);
    };
    request.onerror = (e) => {
      reject(/** @type {IDBRequest} */ (e.target).error);
    };
  });
}

export async function getPendingSaves() {
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = (e) => reject(e.target.error);
    });
  } catch (err) {
    return [];
  }
}

export async function clearPendingSave(id) {
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const request = store.delete(id);
      request.onsuccess = () => resolve(true);
      request.onerror = (e) => reject(e.target.error);
    });
  } catch (err) {
    return false;
  }
}
