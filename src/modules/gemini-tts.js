// @ts-check
// Text to speech through Gemini, returned as a playable URL.
import { base64ToArrayBuffer, pcmToWav } from './helpers.js';
import { proxyFetch } from './gemini-proxy.js';
import { extractAudio } from './gemini-payloads.js';

/** The request that asks for the spoken version of the text. */
function ttsPayload(text) {
  return {
    contents: [{ parts: [{ text: `تحدث باللغة العربية الفصحى بصوت دافئ: ${text}` }] }],
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } } },
    },
  };
}

export async function speakWithGeminiTTS(text) {
  try {
    const result = await proxyFetch('tts', ttsPayload(text));
    const audio = extractAudio(result);
    if (!audio) {
      return null;
    }
    const sampleRate = parseInt(audio.mimeType.match(/rate=(\d+)/)?.[1] || '24000', 10);
    const pcmBuffer = base64ToArrayBuffer(audio.audioData);
    return URL.createObjectURL(pcmToWav(pcmBuffer, sampleRate));
  } catch {
    return null;
  }
}
