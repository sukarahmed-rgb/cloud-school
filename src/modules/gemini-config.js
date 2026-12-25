// @ts-check
// Where the Gemini proxy lives.
import { serverAvailable } from './server-backend.js';

const SERVER_BASE = (typeof __server_base !== 'undefined' && __server_base) || '';
export const DEFAULT_PROXY_BASE = SERVER_BASE || 'http://localhost:3001';

export function getProxyBase() {
  if (serverAvailable) {
    return SERVER_BASE;
  }
  const override = localStorage.getItem('cloudSchoolProxyUrl');
  return override || SERVER_BASE || 'http://localhost:3001';
}
