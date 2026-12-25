// Dependency injection for the modules that take their collaborators from the
// app controller instead of importing them, which keeps the graph acyclic.

import { speak } from '../modules/speech.js';
import { __, getCurrentLang, getPrompt } from '../modules/i18n.js';
import { describeImage } from '../modules/gemini-client.js';
import { handleError } from '../modules/error-handler.js';
import { getAgeTone } from '../modules/accessibility.js';
import { escapeHtml } from '../modules/helpers.js';
import {
  localData,
  currentUserSession,
  getCurrentUserSession,
  setCurrentUserSession,
} from '../modules/app-state.js';
import { saveLocalData } from '../modules/local-data.js';
import { playSuccess3D } from '../modules/spatial-audio.js';
import { setupAccessibleVoices } from '../modules/speech.js';
import { showLoading, showToast } from '../modules/ui-core.js';
import { uploadedImageBase64, uploadedImageMime } from '../modules/vision.js';
import { configureStudentDashboard } from '../modules/dashboards/student-dashboard.js';
import { configureAuth } from '../modules/auth.js';
import { configureAiTutor } from './lazy-ai.js';
import { renderTeacherSubmissions } from '../modules/teacher-management.js';
import {
  serverAvailable,
  serverLoginFirebase,
  serverRegisterFirebase,
  serverLogout,
  syncDataFromServer,
  getArabicRoleName,
} from '../modules/server-backend.js';
import { switchRole } from '../modules/role-switcher.js';
import { clearAllTimers } from '../modules/app-init.js';
import { userId as fbUserId, isAuthReady as fbIsAuthReady } from '../modules/firebase-client.js';

/** The AI tutor's collaborators: speech, translation and the image picker. */
function configureAiModule() {
  configureAiTutor({
    speak,
    __,
    getCurrentLang,
    getPrompt,
    describeImage,
    handleError,
    getAgeTone,
    localData,
    saveLocalData,
    renderTeacherSubmissions,
    playSuccess3D,
    setupAccessibleVoices,
    showLoading,
    getUploadedImageBase64: () => uploadedImageBase64,
    getUploadedImageMime: () => uploadedImageMime,
    getSpeechRecognizer: () => window.speechRecognizer,
  });
}

/** The student dashboard reads its data through these getters. */
function configureStudentModule() {
  configureStudentDashboard({
    getLocalData: () => localData,
    getCurrentUserSession: () => currentUserSession,
    __: __,
    escapeHtml: escapeHtml,
  });
}

/** Auth owns the session and the server calls behind it. */
function configureAuthModule() {
  configureAuth({
    speak,
    __,
    showToast,
    get serverAvailable() {
      return serverAvailable;
    },
    serverLoginFirebase,
    serverRegisterFirebase,
    serverLogout,
    syncDataFromServer,
    getArabicRoleName,
    switchRole,
    saveLocalData,
    clearAllTimers,
    getCurrentUserSession,
    setCurrentUserSession,
    getUserId: () => fbUserId,
    setUserId: () => {},
    getIsAuthReady: () => fbIsAuthReady,
    setIsAuthReady: () => {},
  });
}

/** Hand every module the collaborators it needs. Runs once, before the steps. */
export function configureModules() {
  configureAiModule();
  configureStudentModule();
  configureAuthModule();
}
