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

describe('extractAudio', () => {
  it('returns audio data for valid result', () => {
    const result = {
      candidates: [
        {
          content: { parts: [{ inlineData: { mimeType: 'audio/wav', data: 'base64data' } }] },
        },
      ],
    };
    expect(extractAudio(result)).toEqual({ audioData: 'base64data', mimeType: 'audio/wav' });
  });

  it('returns null for no inlineData', () => {
    const result = { candidates: [{ content: { parts: [{ text: 'just text' }] } }] };
    expect(extractAudio(result)).toBeNull();
  });

  it('returns null for non-audio mime type', () => {
    const result = {
      candidates: [
        {
          content: { parts: [{ inlineData: { mimeType: 'image/png', data: 'abc' } }] },
        },
      ],
    };
    expect(extractAudio(result)).toBeNull();
  });

  it('returns null for null/undefined result', () => {
    expect(extractAudio(null)).toBeNull();
    expect(extractAudio(undefined)).toBeNull();
  });
});

describe('proxyFetch', () => {
  it('makes fetch with correct URL and headers when server is available', async () => {
    mockServerAvailable = true;
    const mockJson = { ok: true };
    global.fetch.mockResolvedValue({ ok: true, json: jest.fn().mockResolvedValue(mockJson) });

    const result = await proxyFetch('text', { contents: [] });

    expect(global.fetch).toHaveBeenCalledWith(
      '/api/gemini/text',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    expect(result).toBe(mockJson);
  });

  it('includes x-api-key header when server not available', async () => {
    mockServerAvailable = false;
    global.fetch.mockResolvedValue({ ok: true, json: jest.fn().mockResolvedValue({}) });

    await proxyFetch('text', {});

    const callHeaders = global.fetch.mock.calls[0][1].headers;
    expect(callHeaders['x-api-key']).toBe('test-key');
  });

  it('does not include x-api-key when getGeminiKey returns empty', async () => {
    mockServerAvailable = false;
    mockGetGeminiKey.mockReturnValue('');
    global.fetch.mockResolvedValue({ ok: true, json: jest.fn().mockResolvedValue({}) });

    await proxyFetch('text', {});

    const callHeaders = global.fetch.mock.calls[0][1].headers;
    expect(callHeaders['x-api-key']).toBeUndefined();
  });

  it('throws on non-ok response', async () => {
    global.fetch.mockResolvedValue({
      ok: false,
      status: 500,
      text: jest.fn().mockResolvedValue('Internal Server Error'),
    });

    await expect(proxyFetch('text', {})).rejects.toThrow(
      'Proxy error (500): Internal Server Error',
    );
  });
});
