// @ts-check
/**
 * @jest-environment jsdom
 */
const mockSpeak = jest.fn();

jest.mock('../../src/modules/helpers.js', () => ({
  blobToBase64: jest.fn(() => Promise.resolve('base64data')),
}));
jest.mock('../../src/modules/gemini-client.js', () => ({
  transcribeAudio: jest.fn(() => Promise.resolve('transcribed text')),
}));
jest.mock('../../src/modules/i18n.js', () => ({
  __: jest.fn((k) => k),
}));
jest.mock('../../src/modules/speech.js', () => ({
  speak: (...args) => mockSpeak(...args),
}));

function setupDom() {
  document.body.innerHTML = `
    <button id="btn-mic-input"></button>
    <input id="assignment-student-answer" value="" />
    <input id="ai-tutor-query" value="" />
    <div id="student-sub-ai-tutor"></div>
  `;
}

beforeEach(() => {
  setupDom();
  localStorage.clear();
  mockSpeak.mockClear();
  Element.prototype.scrollIntoView = jest.fn();
});

describe('recording module', () => {
  let mod;

  beforeEach(async () => {
    jest.resetModules();
    mod = await import('../../src/modules/recording.js');
  });
  test('toggleAudioRecording — stops recording when already recording', async () => {
    const stop = jest.fn(function () {
      this.state = 'inactive';
    });
    const mockStream = { getTracks: () => [{ stop: jest.fn() }] };
    const mockRec = {
      state: 'inactive',
      start: jest.fn(function () {
        this.state = 'recording';
      }),
      stop,
      stream: mockStream,
      ondataavailable: null,
      onstop: null,
      mimeType: 'audio/webm',
    };
    window.MediaRecorder = /** @type {any} */ (jest.fn(() => mockRec));
    Object.defineProperty(navigator, 'mediaDevices', {
      value: { getUserMedia: jest.fn(() => Promise.resolve(mockStream)) },
      configurable: true,
      writable: true,
    });

    mod.toggleAudioRecording();
    await new Promise((r) => setTimeout(r, 0));
    expect(mod.isRecording).toBe(true);

    mod.toggleAudioRecording();
    expect(stop).toHaveBeenCalled();
    expect(mod.isRecording).toBe(false);
    expect(document.getElementById('btn-mic-input').classList.contains('bg-red-600')).toBe(false);
    expect(mockSpeak).toHaveBeenCalledWith('micStop');
  });
});
