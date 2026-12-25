// @ts-check
// The proxy address field.
import { speak } from '../speech.js';
import { __ } from '../i18n.js';
import { updateProxyStatus, setupGeminiKeyControls } from '../proxy.js';
import { DEFAULT_PROXY_BASE } from '../gemini-client.js';

/** @returns {HTMLInputElement|null} */
function proxyInput() {
  return /** @type {HTMLInputElement|null} */ (document.getElementById('proxy-url-input'));
}

export function bindProxy() {
  const input = proxyInput();
  if (input) {
    input.value = localStorage.getItem('cloudSchoolProxyUrl') || DEFAULT_PROXY_BASE;
  }
  updateProxyStatus();

  document.getElementById('btn-save-proxy-url')?.addEventListener('click', () => {
    const val = proxyInput()?.value.trim();
    if (val) {
      localStorage.setItem('cloudSchoolProxyUrl', val);
      updateProxyStatus();
      setupGeminiKeyControls();
      speak(__('proxyUrlSaved'));
    }
  });
  document.getElementById('btn-reset-proxy-url')?.addEventListener('click', () => {
    localStorage.removeItem('cloudSchoolProxyUrl');
    const field = proxyInput();
    if (field) {
      field.value = DEFAULT_PROXY_BASE;
    }
    updateProxyStatus();
    speak(__('proxyUrlReset'));
  });
}
