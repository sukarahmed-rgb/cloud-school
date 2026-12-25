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

describe('speakWithGeminiTTS', () => {
  it('returns blob URL on success', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({
        candidates: [
          {
            content: {
              parts: [{ inlineData: { mimeType: 'audio/pcm;rate=24000', data: 'cG1jZGF0YQ==' } }],
            },
          },
        ],
      }),
    });

    const result = await speakWithGeminiTTS('مرحبا');
    expect(result).toBe('blob:mock');
    expect(URL.createObjectURL).toHaveBeenCalled();
  });

  it('returns null on fetch failure', async () => {
    global.fetch.mockRejectedValue(new Error('network error'));

    const result = await speakWithGeminiTTS('مرحبا');
    expect(result).toBeNull();
  });

  it('returns null when no audio in response', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({
        candidates: [{ content: { parts: [{ text: 'text only' }] } }],
      }),
    });

    const result = await speakWithGeminiTTS('مرحبا');
    expect(result).toBeNull();
  });
});

describe('transcribeAudio', () => {
  it('calls callGeminiWithMedia with correct params', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({
        candidates: [{ content: { parts: [{ text: 'transcribed text' }] } }],
      }),
    });

    const result = await transcribeAudio('base64aud', 'audio/wav');
    expect(result).toBe('transcribed text');

    const body = JSON.parse(global.fetch.mock.calls[0][1].body);
    expect(body.contents[0].parts[0].text).toBe('فرغ ما يقال حرفياً بالعربية بدون إضافات.');
    expect(body.contents[0].parts[1]).toEqual({
      inlineData: { mimeType: 'audio/wav', data: 'base64aud' },
    });
  });
});
