// Public surface of the backend client. The steps live in the sibling modules:
// the HTTP calls, Firebase auth, session startup, the data sync and role names.

export {
  serverAvailable,
  setServerAvailable,
  checkServerHealth,
  serverFetch,
  serverSave,
  serverLogout,
} from './server-http.js';
export { checkServerSession, serverLoginFirebase, serverRegisterFirebase } from './server-auth.js';
export { initServerBackend } from './server-session.js';
export { syncDataFromServer } from './server-sync.js';
export { getArabicRoleName } from './server-role-name.js';
