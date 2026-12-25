// @ts-check
// Queueing a save while offline, and flushing the queue when the server is back.
import { removeAnswerDraft } from './journey-state.js';
import { saveLocalData } from './local-data.js';
import { getAccountStorageKey, localData } from './app-state.js';
import { serverSave } from './server-backend.js';
import { getDB, getPendingSaves, clearPendingSave, STORE_NAME } from './offline-db.js';

export { getPendingSaves, clearPendingSave };

/** Ask the service worker to flush the queue when the device is online. */
function registerBackgroundSync() {
  if (!('serviceWorker' in navigator) || !('SyncManager' in window)) {
    return;
  }
  navigator.serviceWorker.ready.then((/** @type {any} */ reg) => {
    reg.sync.register('sync-offline-data').catch((err) => {
      console.warn('[Offline Sync] Sync registration failed:', err);
    });
  });
}

export async function queueOfflineSave(collection, data) {
  const owner = getAccountStorageKey();
  if (!owner) {
    return false;
  }
  try {
    if (!data.clientMutationId) {data.clientMutationId = crypto.randomUUID();}
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const request = store.add({ collection, data, owner, timestamp: Date.now() });
      request.onsuccess = () => {
        console.log(`[Offline Sync] Queued offline save for ${collection}`);
        registerBackgroundSync();
        resolve(true);
      };
      request.onerror = (e) => reject(e.target.error);
    });
  } catch (err) {
    console.error('[Offline Sync] IndexedDB failed:', err);
    return false;
  }
}

// Function to process and flush all pending saves
/** Send one queued save, and mark a submission as sent when it was one. */
async function syncOneSave(item, owner, serverSaveFn) {
  const mutationId = item.data.clientMutationId || `offline-${item.id}-${item.timestamp}`;
  const saved = await serverSaveFn(item.collection, { ...item.data, clientMutationId: mutationId });
  if (getAccountStorageKey() !== owner || !saved || item.collection !== 'submissions') {
    return;
  }
  const sub = localData.submissions.find((s) => s.clientMutationId === item.data.clientMutationId);
  if (sub) {
    Object.assign(sub, saved, { syncStatus: 'sent' });
    removeAnswerDraft(sub.quizId);
    saveLocalData();
  }
  import('./learning-journey.js').then((m) => m.renderLearningJourney()).catch(console.warn);
}

export async function syncOfflineData(serverSaveFn) {
  const owner = getAccountStorageKey();
  if (!owner) {
    return;
  }
  const pending = (await getPendingSaves()).filter((item) => item.owner === owner);
  if (pending.length === 0) {
    return;
  }
  console.log(`[Offline Sync] Processing ${pending.length} pending offline saves...`);
  for (const item of pending) {
    if (getAccountStorageKey() !== owner) {
      break;
    }
    if (!(await syncPendingItem(item, owner, serverSaveFn))) {
      break;
    }
  }
}

/** Sync one pending save. Returns false when the run should stop. */
async function syncPendingItem(item, owner, serverSaveFn) {
  try {
    if (typeof serverSaveFn !== 'function') {
      return false;
    }
    await syncOneSave(item, owner, serverSaveFn);
    await clearPendingSave(item.id);
    console.log(
      `[Offline Sync] Successfully synced offline save ID: ${item.id} for ${item.collection}`,
    );
    return true;
  } catch (err) {
    console.warn(`[Offline Sync] Failed to sync offline item ${item.id}:`, err.message);
    // Stop syncing rest if server is still down
    return false;
  }
}

// Auto-trigger sync when returning online
window.addEventListener('online', () => {
  console.log('[Offline Sync] Browser returned online. Triggering sync...');
  syncOfflineData(serverSave).catch(console.error);
});

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'trigger-sync-offline') {
      console.log('[Offline Sync] Service worker triggered background sync...');
      syncOfflineData(serverSave).catch(console.error);
    }
  });
}
