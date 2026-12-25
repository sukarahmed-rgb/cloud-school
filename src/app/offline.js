// The offline banner: reflect the browser's connection state in the header.

import { __ } from '../modules/i18n.js';

export function setupOfflineDetection() {
  const banner = document.getElementById('offline-banner');
  const textEl = document.getElementById('offline-text');
  if (!banner) {
    return;
  }

  function updateOnlineStatus() {
    if (navigator.onLine) {
      banner.classList.add('hidden');
    } else {
      banner.classList.remove('hidden');
      if (textEl) {
        textEl.textContent = __('offlineStatus');
      }
    }
  }

  window.addEventListener('online', updateOnlineStatus);
  window.addEventListener('offline', updateOnlineStatus);
  updateOnlineStatus();
}
