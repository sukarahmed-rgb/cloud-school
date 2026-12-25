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
  test('toggleScreenReaderMode — does nothing if btn missing', () => {
    document.getElementById('btn-screen-reader-mode').remove();
    mod.screenReaderMode = false;
    mod.toggleScreenReaderMode();
    expect(mod.screenReaderMode).toBe(true);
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
  test('toggleAudioCoPilot — enables co-pilot', () => {
    mod.toggleAudioCoPilot();
    expect(mod.audioCoPilotEnabled).toBe(false);
    mod.toggleAudioCoPilot();
    expect(mod.audioCoPilotEnabled).toBe(true);
    expect(document.getElementById('audio-co-pilot-toggle').textContent).toBe('audioCpOn');
    expect(document.getElementById('audio-co-pilot-toggle').getAttribute('aria-pressed')).toBe(
      'true',
    );
  });
});
