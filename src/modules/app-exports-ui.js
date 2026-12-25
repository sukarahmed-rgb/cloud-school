// @ts-check
// Part of the window surface: the panels, the teacher tools and the AI flows.

export { addNotification, updateNotifBadge } from './notifications.js';

export {
  serverAvailable,
  setServerAvailable,
  checkServerHealth,
  checkServerSession,
  serverLoginFirebase,
  serverRegisterFirebase,
  serverLogout,
  serverFetch,
  serverSave,
  initServerBackend,
  syncDataFromServer,
  getArabicRoleName,
} from './server-backend.js';
export {
  checkAgeLimitations,
  handleLoginSubmit,
  enterApp,
  handleRegistrationSubmit,
  logout,
  configureAuth,
} from './auth.js';
export {
  configureStudentDashboard,
  renderStudentStats,
  renderStudentDashboard,
} from './dashboards/student-dashboard.js';

export {
  callGeminiAPI,
  summarizeCurriculumBookWithAI,
  translateAndEvaluateBrailleWithAI,
} from './ai-utils.js';
export { openStudentSection, closeStudentSection, setupKeyboardShortcuts } from './router.js';
export {
  selectedQuizId,
  selectedOption,
  quizTimerInterval,
  renderStudentAssignments,
  startQuiz,
  selectQuizOption,
  submitQuizAnswer,
  clearQuizTimer,
} from './quizzes.js';
export {
  currentlyPlayingBookId,
  activeAudioElement,
  renderStudentBooks,
  readBookAloud,
  playBookAudio,
  readActiveBookWithAi,
  controlAudiobook,
} from './books.js';
export {
  toggleTeacherQuizType,
  handleTeacherAddBook,
  handleTeacherAddQuiz,
  renderTeacherDashboard,
  renderTeacherSubmissions,
  saveBookToFirebase,
  saveQuizToFirebase,
  saveSubmissionToFirebase,
  saveStudentToFirebase,
} from './teacher-management.js';
export { play3DTone, playSuccess3D, playFail3D, playTick3D } from './spatial-audio.js';
export {
  _toastTimer,
  sharedAudioContext,
  getAudioContext,
  showToast,
  showLoading,
  trapFocus,
  focusElement,
  announceToScreenReader,
  shortcutRow,
  showKeyboardHelp,
  showNotificationsPanel,
  saveLocalData,
  loadLocalData,
} from './ui-core.js';
export {
  safeInit,
  dismissSplashScreen,
  clearAllTimers,
  isInitRan,
  markInitRan,
} from './app-init.js';
export {
  STORAGE_KEYS,
  localData,
  currentUserSession,
  initialAuthToken,
  setCurrentUserSession,
  getCurrentUserSession,
} from './app-state.js';
