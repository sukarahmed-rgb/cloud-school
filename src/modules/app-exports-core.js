// @ts-check
// Part of the window surface: state, storage, i18n, braille and errors.

export {
  updateBraillePreview,
  toggleDot,
  clearDots,
  commitBrailleChar,
  arabicBrailleMap,
} from './braille.js';
export {
  ERROR_LEVELS,
  listeners,
  secureRandomInt,
  notifyListeners,
  handleError,
  setupGlobalErrorHandler,
} from './error-handler.js';
export { speakToUser } from './audio-core.js';
export {
  i18n,
  currentLang,
  getCurrentLang,
  setCurrentLang,
  __,
  getPrompt,
  applyTranslations,
  applyJsTranslations,
  initTtsLang,
  loadLocale,
  initI18n,
} from './i18n.js';
export {
  app as fbApp,
  db as fbDb,
  auth as fbAuth,
  userId as fbUserId,
  isAuthReady as fbIsAuthReady,
  snapshotUnsubscribers as fbSnapshotUnsubscribers,
  initFirebase,
} from './firebase-client.js';
export {
  getProxyBase,
  proxyFetch,
  buildTextPayload,
  buildMediaPayload,
  extractText,
  extractAudio,
  callGemini,
  callGeminiWithMedia,
  speakWithGeminiTTS,
  transcribeAudio,
  describeImage,
} from './gemini-client.js';
export { base64ToArrayBuffer, pcmToWav, blobToBase64 } from './helpers.js';
export { escapeHtml } from './helpers.js';
export {
  audioCoPilotEnabled,
  accessibleVoicesController,
  speak,
  stopAllAudio,
  ttsEngineMode,
  toggleTtsEngine,
  screenReaderMode,
  toggleScreenReaderMode,
  toggleAudioCoPilot,
  setupAccessibleVoices,
  initAudioCoPilot,
} from './speech.js';
export {
  currentAgeLevel,
  setupAgeLevel,
  toggleAgeLevel,
  updateAgeLevelButton,
  getAgeTone,
  toggleRegFields,
  adjustTextSize,
  loadTextSize,
  setTheme,
  loadTheme,
  cycleTheme,
} from './accessibility.js';
export { activeRole, switchRole } from './role-switcher.js';
export {
  _obfuscate,
  _deobfuscate,
  getGeminiKey,
  checkProxyHealth,
  updateProxyStatus,
} from './proxy.js';
