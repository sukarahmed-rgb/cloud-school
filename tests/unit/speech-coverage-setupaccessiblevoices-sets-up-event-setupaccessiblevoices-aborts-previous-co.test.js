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
  test('setupAccessibleVoices — sets up event listeners', () => {
    const btn = document.createElement('button');
    btn.setAttribute('aria-label', 'Submit');
    document.body.appendChild(btn);

    mod.setupAccessibleVoices();
    mod.audioCoPilotEnabled = true;
    mod.screenReaderMode = false;

    btn.dispatchEvent(new Event('focus'));
    expect(speakToUser).toHaveBeenCalledWith('Submit');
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
  test('setupAccessibleVoices — aborts previous controller', () => {
    mod.setupAccessibleVoices();
    const firstController = mod.accessibleVoicesController;
    const abortSpy = jest.spyOn(firstController, 'abort');

    mod.setupAccessibleVoices();
    expect(abortSpy).toHaveBeenCalled();
    expect(mod.accessibleVoicesController).not.toBe(firstController);
  });
});
