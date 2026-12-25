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
  test('speak — returns early when screenReaderMode is true', () => {
    mod.toggleScreenReaderMode();
    mod.speak('test');
    expect(document.getElementById('aria-live').textContent).toBe('test');
    expect(speakToUser).not.toHaveBeenCalled();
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
  test('stopAllAudio — calls speechSynthesis.cancel', () => {
    mod.stopAllAudio();
    expect(window.speechSynthesis.cancel).toHaveBeenCalled();
  });
});
