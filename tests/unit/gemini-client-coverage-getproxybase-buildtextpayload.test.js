import {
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
} from '../../src/modules/gemini-client.js';

jest.mock('../../src/modules/helpers.js', () => ({
  base64ToArrayBuffer: jest.fn(() => new ArrayBuffer(8)),
  pcmToWav: jest.fn(() => new Blob(['wav'], { type: 'audio/wav' })),
}));

jest.mock('../../src/modules/i18n.js', () => ({
  getPrompt: jest.fn((lang, ar, en) => (lang === 'ar' ? ar : en)),
  getCurrentLang: jest.fn(() => 'ar'),
}));

const mockGetGeminiKey = jest.fn(() => 'test-key');
let mockServerAvailable = false;

jest.mock('../../src/modules/proxy.js', () => ({
  getGeminiKey: (...args) => mockGetGeminiKey(...args),
}));

jest.mock('../../src/modules/server-backend.js', () => ({
  get serverAvailable() {
    return mockServerAvailable;
  },
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockServerAvailable = false;
  mockGetGeminiKey.mockReset().mockReturnValue('test-key');
  localStorage.clear();
  global.fetch = jest.fn();
  URL.createObjectURL = jest.fn(() => 'blob:mock');
  URL.revokeObjectURL = jest.fn();
});

describe('getProxyBase', () => {
  it('returns empty string when serverAvailable is true', () => {
    mockServerAvailable = true;
    expect(getProxyBase()).toBe('');
  });

  it('returns localStorage override when set', () => {
    localStorage.setItem('cloudSchoolProxyUrl', 'http://custom:8080');
    expect(getProxyBase()).toBe('http://custom:8080');
  });

  it('returns default localhost when no override', () => {
    expect(getProxyBase()).toBe('http://localhost:3001');
  });
});

describe('buildTextPayload', () => {
  it('builds payload without system prompt', () => {
    const payload = buildTextPayload('hello');
    expect(payload).toEqual({
      contents: [{ parts: [{ text: 'hello' }] }],
    });
    expect(payload.systemInstruction).toBeUndefined();
  });

  it('builds payload with system prompt', () => {
    const payload = buildTextPayload('hello', 'system msg');
    expect(payload).toEqual({
      contents: [{ parts: [{ text: 'hello' }] }],
      systemInstruction: { parts: [{ text: 'system msg' }] },
    });
  });
});
