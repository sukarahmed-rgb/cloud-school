// @ts-check
// The HTTP calls to the backend, and the one flag that says it is reachable.
import { getAccountStorageKey } from './app-state.js';

/** Where the backend lives; empty means same origin. */
export const SERVER_BASE = (typeof __server_base !== 'undefined' && __server_base) || '';
/** @type {boolean} */
export let serverAvailable = false;

/**
 * @param {boolean} val
 */
export function setServerAvailable(val) {
  serverAvailable = val;
}

/** Check if the backend server is reachable */
export async function checkServerHealth() {
  try {
    const r = await fetch(`${SERVER_BASE}/api/health`, { credentials: 'include', cache:'no-store' });
    if (r.ok) {
      serverAvailable = true;
    }
  } catch (e) {
    serverAvailable = false;
  }
}
/** Log out from the backend server */
export async function serverLogout() {
  try {
    await fetch(`${SERVER_BASE}/api/auth/logout`, { method: 'POST', credentials: 'include' });
  } catch (e) {
    console.error('[server] logout request failed:', e.message);
  }
}

/**
 * @param {string} collection
 * @returns {Promise<Object>}
 */
export async function serverFetch(collection) {
  const r = await fetch(`${SERVER_BASE}/api/data/${collection}`, { credentials: 'include', cache:'no-store' });
  if (!r.ok) {
    throw new Error(`Failed to fetch ${collection}`);
  }
  return await r.json();
}

/**
 * @param {string} collection
 * @param {Object} data
 * @returns {Promise<Object>}
 */
export async function serverSave(collection, data) {
  const owner = getAccountStorageKey();
  if (!owner) {
    throw new Error('Sign in before saving');
  }
  if (!data.clientMutationId) {data.clientMutationId = crypto.randomUUID();}
  const r = await fetch(`${SERVER_BASE}/api/data/${collection}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    credentials: 'include',
  });
  if (!r.ok) {
    const error = Object.assign(new Error(`Failed to save ${collection}`), { status: r.status });
    throw error;
  }
  return await r.json();
}
