// Shared setup for the event-bindings tests: the DOM fixture, the browser
// globals the module reaches for, and the one bindAllEvents call.
import { bindAllEvents } from '../../../src/modules/event-bindings.js';
import { DOM_HTML } from './event-bindings-fixture.js';

/** The browser APIs the module touches, stubbed for jsdom. */
function installBrowserMocks() {
  Element.prototype.scrollIntoView = jest.fn();
  global.indexedDB = {
    open: jest.fn(() => {
      const req = { onsuccess: null, onerror: null, onupgradeneeded: null };
      setTimeout(() => req.onerror?.({ target: { error: new Error('mock') } }), 0);
      return req;
    }),
  };
  global.fetch = jest.fn(() => Promise.resolve({ json: () => Promise.resolve({ status: 'ok' }) }));
}

/** The window helpers the module calls into. */
function installGlobals() {
  window.__ = (key) => {
    const msgs = {
      registerFormOpen: 'نموذج التسجيل',
      backToLogin: 'العودة لتسجيل الدخول',
      proxyUrlSaved: 'تم الحفظ',
      proxyUrlReset: 'تم الإعادة',
    };
    return msgs[key] || key;
  };
  window.speak = jest.fn();
  window.announceToScreenReader = jest.fn();
  window.localData = { books: [], assignments: [], submissions: [] };
  window.saveLocalData = jest.fn();
  window.addNotification = jest.fn();
  window.serverSave = jest.fn(() => Promise.reject(new Error('offline')));
  window.currentUserSession = { name: 'test', contact: 'test@test.com' };
  window.escapeHtml = (s) => String(s);
  // Dashboard/role-switcher globals
  window.renderStudentStats = jest.fn();
  window.renderTeacherDashboard = jest.fn();
  window.renderTeacherSubmissions = jest.fn();
  window.renderParentDashboard = jest.fn();
  window.renderAdminDashboard = jest.fn();
  window.renderStudentBooks = jest.fn();
  window.renderStudentDashboard = jest.fn();
  window.setupAccessibleVoices = jest.fn();
  window.getArabicRoleName = jest.fn(() => 'طالب');
  window.showToast = jest.fn();
  window.syncDataFromServer = jest.fn();
  window.controlAudiobook = jest.fn();
  window.toggleAudioRecording = jest.fn();
  localStorage.setItem('cloudSchoolProxyUrl', 'http://localhost:3001');
}

/** Put the fixture page and its globals in place, then bind the events. */
export function setupEventBindings() {
  installBrowserMocks();
  document.body.innerHTML = DOM_HTML;
  installGlobals();

  const deps = {
    summarizeCurriculumBookWithAI: jest.fn(),
    translateAndEvaluateBrailleWithAI: jest.fn(),
    handleAdminCreateStudent: jest.fn(),
  };

  bindAllEvents(deps);
}
