// @ts-check
/**
 * @jest-environment jsdom
 */
jest.mock('../../src/modules/audio-core.js', () => ({
  speakToUser: jest.fn(),
}));

function setupDom() {
  document.body.innerHTML = `
    <div id="aria-live"></div>
    <button id="tts-engine-toggle"></button>
    <button id="btn-screen-reader-mode"></button>
    <button id="audio-co-pilot-toggle"></button>
    <div id="view-student"></div>
  `;
}

beforeEach(() => {
  setupDom();
  localStorage.clear();
  window.speechSynthesis = { cancel: jest.fn() };
  window.__ = jest.fn((k) => k);
  Element.prototype.scrollIntoView = jest.fn();
});

describe('speech module', () => {
  let mod;
  let speakToUser;

  beforeEach(async () => {
    jest.resetModules();
    mod = await import('../../src/modules/speech.js');
    speakToUser = require('../../src/modules/audio-core.js').speakToUser;
    mod.audioCoPilotEnabled = true;
    mod.screenReaderMode = false;
    mod.ttsEngineMode = 'browser';
    mod.accessibleVoicesController = null;
  });

  afterEach(() => {
    if (mod.accessibleVoicesController) {
      mod.accessibleVoicesController.abort();
    }
  });
  test('toggleTtsEngine — toggles from browser to gemini', () => {
    mod.ttsEngineMode = 'browser';
    mod.toggleTtsEngine();
    expect(localStorage.getItem('cloudSchoolTtsEngine')).toBe('gemini');
    expect(document.getElementById('tts-engine-toggle').textContent).toContain('ttsGemini');
  });
});

describe('speech module', () => {
  let mod;
  let speakToUser;

  beforeEach(async () => {
    jest.resetModules();
    mod = await import('../../src/modules/speech.js');
    speakToUser = require('../../src/modules/audio-core.js').speakToUser;
    mod.audioCoPilotEnabled = true;
    mod.screenReaderMode = false;
    mod.ttsEngineMode = 'browser';
    mod.accessibleVoicesController = null;
  });

  afterEach(() => {
    if (mod.accessibleVoicesController) {
      mod.accessibleVoicesController.abort();
    }
  });
  test('toggleTtsEngine — toggles from gemini to browser', async () => {
    localStorage.setItem('cloudSchoolTtsEngine', 'gemini');
    jest.resetModules();
    mod = await import('../../src/modules/speech.js');
    mod.toggleTtsEngine();
    expect(mod.ttsEngineMode).toBe('browser');
    expect(localStorage.getItem('cloudSchoolTtsEngine')).toBe('browser');
    expect(document.getElementById('tts-engine-toggle').textContent).toContain('ttsBrowser');
  });
});
