// @ts-check
// Public surface of the Gemini client. The pieces live in the sibling modules.
import { buildTextPayload, buildMediaPayload, extractText } from './gemini-payloads.js';
import { proxyFetch } from './gemini-proxy.js';

export { DEFAULT_PROXY_BASE, getProxyBase } from './gemini-config.js';
export { proxyFetch } from './gemini-proxy.js';
export {
  buildTextPayload,
  buildMediaPayload,
  extractText,
  extractAudio,
} from './gemini-payloads.js';
export { speakWithGeminiTTS } from './gemini-tts.js';
export { transcribeAudio, describeImage } from './gemini-media.js';

/** استدعاء Gemini نصوص مع إعادة محاولة */
export async function callGemini(userQuery, systemPrompt, maxRetries = 3) {
  const payload = buildTextPayload(userQuery, systemPrompt);
  let delay = 1000;

  for (let i = 0; i < maxRetries; i++) {
    try {
      const result = await proxyFetch('text', payload);
      return extractText(result);
    } catch (error) {
      if (i === maxRetries - 1) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, delay));
      delay *= 2;
    }
  }
}

/** استدعاء مع وسائط (صور/صوت) */
export async function callGeminiWithMedia(parts, systemPrompt, endpoint = 'vision') {
  const payload = buildMediaPayload(parts, systemPrompt);
  const result = await proxyFetch(endpoint, payload);
  return extractText(result);
}
