// @ts-check
// Transcribing audio and describing images.
import { getPrompt, getCurrentLang } from './i18n.js';
import { callGeminiWithMedia } from './gemini-client.js';

/** تفريغ الصوت إلى نص */
export async function transcribeAudio(base64Audio, mimeType) {
  const text = await callGeminiWithMedia(
    [
      {
        text: getPrompt(
          getCurrentLang(),
          'فرغ ما يقال حرفياً بالعربية بدون إضافات.',
          'Transcribe the speech verbatim in English without any additions.',
        ),
      },
      { inlineData: { mimeType, data: base64Audio } },
    ],
    null,
    'transcribe',
  );
  return text;
}

/** تحليل الصور */
export async function describeImage(base64Image, mimeType) {
  return callGeminiWithMedia([
    {
      text: getPrompt(
        getCurrentLang(),
        'صف هذه الصورة بالتفصيل لطالب كفيف بالعربية.',
        'Describe this image in detail for a blind student in English. Describe the scene, colors, people, and details accurately.',
      ),
    },
    { inlineData: { mimeType, data: base64Image } },
  ]);
}
