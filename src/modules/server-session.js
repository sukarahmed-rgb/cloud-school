// @ts-check
// Startup: health check, an existing session, and the signed-in shell.
import { setCurrentUserSession } from './app-state.js';
import { switchRole } from './role-switcher.js';
import { __ } from './i18n.js';
import { SERVER_BASE, serverAvailable, checkServerHealth } from './server-http.js';
import { checkServerSession } from './server-auth.js';
import { syncDataFromServer } from './server-sync.js';
import { getArabicRoleName } from './server-role-name.js';

/** Drop the local Gemini key when the server holds one. */
async function clearLocalGeminiKey() {
  try {
    const r = await fetch(`${SERVER_BASE}/api/admin/gemini-key`, {
      credentials: 'include',
      cache: 'no-store',
    });
    if (r.ok) {
      const data = await r.json();
      if (data.configured) {
        localStorage.removeItem('gemini_api_key');
      }
    }
  } catch (e) {
    /* not critical */
  }
}

/** Show the signed-in shell for a session the server restored. */
function applyServerSession(user) {
  setCurrentUserSession({
    name: user.name,
    contact: user.email || user.contact || '',
    role: user.role,
    serverId: user.id || user.serverId,
    serverAuth: true,
  });
  document.getElementById('auth-gate').classList.add('hidden');
  document.getElementById('dev-role-bar').classList.add('hidden');
  document.querySelector('[data-action="logout"]')?.classList.remove('hidden');
  document.getElementById('active-user-badge').textContent = __(
    'userBadge',
    user.name,
    getArabicRoleName(user.role),
  );
  switchRole(user.role);
  syncDataFromServer();
}

/** Initialize the server backend and restore session */
export async function initServerBackend() {
  await checkServerHealth();
  if (!serverAvailable) {
    return;
  }
  await clearLocalGeminiKey();
  const user = await checkServerSession();
  if (user) {
    applyServerSession(user);
  }
}
