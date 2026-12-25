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

describe('describeImage', () => {
  it('calls callGeminiWithMedia with correct params', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({
        candidates: [{ content: { parts: [{ text: 'image description' }] } }],
      }),
    });

    const result = await describeImage('base64img', 'image/png');
    expect(result).toBe('image description');

    const body = JSON.parse(global.fetch.mock.calls[0][1].body);
    expect(body.contents[0].parts[0].text).toBe('صف هذه الصورة بالتفصيل لطالب كفيف بالعربية.');
    expect(body.contents[0].parts[1]).toEqual({
      inlineData: { mimeType: 'image/png', data: 'base64img' },
    });
  });
});
