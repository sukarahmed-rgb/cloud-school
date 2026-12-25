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

describe('callGemini', () => {
  it('returns text on first success', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({
        candidates: [{ content: { parts: [{ text: 'result' }] } }],
      }),
    });

    const result = await callGemini('query', 'sys');
    expect(result).toBe('result');
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('retries on failure and succeeds', async () => {
    global.fetch.mockRejectedValueOnce(new Error('fail 1')).mockResolvedValueOnce({
      ok: true,
      json: jest.fn().mockResolvedValue({
        candidates: [{ content: { parts: [{ text: 'recovered' }] } }],
      }),
    });

    const result = await callGemini('query', 'sys', 2);
    expect(result).toBe('recovered');
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });

  it('throws after max retries exhausted', async () => {
    global.fetch.mockRejectedValue(new Error('always fail'));

    await expect(callGemini('query', 'sys', 2)).rejects.toThrow('always fail');
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });
});

describe('callGeminiWithMedia', () => {
  it('calls proxyFetch and extracts text', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({
        candidates: [{ content: { parts: [{ text: 'media result' }] } }],
      }),
    });

    const parts = [{ text: 'describe' }, { inlineData: { mimeType: 'image/png', data: 'img' } }];
    const result = await callGeminiWithMedia(parts, 'sys prompt', 'vision');

    expect(result).toBe('media result');
    const body = JSON.parse(global.fetch.mock.calls[0][1].body);
    expect(body.systemInstruction).toEqual({ parts: [{ text: 'sys prompt' }] });
  });
});
