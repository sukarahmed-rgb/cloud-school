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

describe('buildMediaPayload', () => {
  it('builds payload without system prompt', () => {
    const parts = [{ text: 'hi' }, { inlineData: { mimeType: 'image/png', data: 'abc' } }];
    const payload = buildMediaPayload(parts);
    expect(payload).toEqual({
      contents: [{ parts }],
    });
    expect(payload.systemInstruction).toBeUndefined();
  });

  it('builds payload with system prompt', () => {
    const parts = [{ text: 'hi' }];
    const payload = buildMediaPayload(parts, 'system msg');
    expect(payload).toEqual({
      contents: [{ parts }],
      systemInstruction: { parts: [{ text: 'system msg' }] },
    });
  });
});

describe('extractText', () => {
  it('returns text from valid result', () => {
    const result = { candidates: [{ content: { parts: [{ text: 'hello world' }] } }] };
    expect(extractText(result)).toBe('hello world');
  });

  it('returns "No response." for null', () => {
    expect(extractText(null)).toBe('No response.');
  });

  it('returns "No response." for undefined', () => {
    expect(extractText(undefined)).toBe('No response.');
  });

  it('returns "No response." for empty object', () => {
    expect(extractText({})).toBe('No response.');
  });
});
