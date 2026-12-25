// @ts-check
// Pull the server's records into local data, once, for the signed-in account.
import { localData, getAccountStorageKey, getCurrentUserSession } from './app-state.js';
import { saveLocalData } from './local-data.js';
import { serverAvailable, serverFetch } from './server-http.js';

/** Sync local data from the server */
/** The collections this role keeps in local data, as [collection, key] pairs. */
function collectionsForRole(role) {
  const collections = [
    ['curriculum_modules', 'books'],
    ['assignments', 'assignments'],
    ['submissions', 'submissions'],
  ];
  if (['teacher', 'admin'].includes(role)) {
    collections.push(['students', 'students']);
  }
  return collections;
}

/** Copy one collection into local data, unless the account changed meanwhile. */
async function syncCollection(collection, key, owner) {
  try {
    const records = await serverFetch(collection);
    if (getAccountStorageKey() === owner && Array.isArray(records)) {
      localData[key] = records;
    }
  } catch (e) {
    console.warn(`Server sync failed for ${collection}:`, e.message);
  }
}

/** Sync local data from the server */
export async function syncDataFromServer() {
  if (!serverAvailable) {
    return;
  }
  const owner = getAccountStorageKey();
  if (!owner) {
    return;
  }
  const collections = collectionsForRole(getCurrentUserSession()?.role);
  await Promise.all(collections.map(([collection, key]) => syncCollection(collection, key, owner)));
  if (getAccountStorageKey() === owner) {
    saveLocalData();
    import('./learning-journey.js').then(m => m.renderLearningJourney()).catch(console.warn);
    import('./content-studio.js').then(m => m.renderContentStudio()).catch(console.warn);
  }
}
