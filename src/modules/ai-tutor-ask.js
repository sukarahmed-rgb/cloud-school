// @ts-check
// Asking the tutor a question, and hearing the answer.
import { callGeminiAPI } from './ai-utils.js';
import { ctx } from './ai-tutor-context.js';

/** The tutor's teaching instruction, in the current language. */
function tutorSystemPrompt() {
  return ctx.getPrompt(
    ctx.getCurrentLang(),
    'أنت معلم ودود متخصص في شرح المناهج الدراسية للمكفوفين وضعاف البصر من جميع المراحل العمرية. قدّم الشرح بمستوى يناسب الطالب: للطفل استخدم تبسيطاً شديداً وأمثلة يومية، وللشاب والبالغ استخدم أسلوباً أكاديمياً مناسباً مع الحفاظ على الوضوح.',
    'You are a friendly teacher specialized in explaining curricula for blind and visually impaired students of all ages. Provide explanations at a level suitable for the student: use extreme simplification and daily examples for children, and an appropriate academic style for young people and adults while maintaining clarity.',
  );
}

export async function askAITutor() {
  if (!ctx) {
    return;
  }
  const queryText = /** @type {HTMLInputElement} */ (
    document.getElementById('ai-tutor-query')
  ).value.trim();
  if (!queryText) {
    ctx.speak(ctx.__('tutorAskFirst'));
    return;
  }

  document.getElementById('ai-tutor-response-box').classList.remove('hidden');
  ctx.showLoading('ai-tutor-response-text', ctx.__('loadingTutor'));
  ctx.speak(ctx.__('tutorThinking'));

  try {
    const responseText = await callGeminiAPI(queryText, tutorSystemPrompt());
    document.getElementById('ai-tutor-response-text').textContent = responseText;
    ctx.speak(responseText);
  } catch (error) {
    document.getElementById('ai-tutor-response-text').textContent = ctx.__('tutorError');
    ctx.speak(ctx.__('tutorError'));
  }
}

export function startAITutorSpeech() {
  if (!ctx) {
    return;
  }
  const speechRecognizer = ctx.getSpeechRecognizer();
  if (speechRecognizer) {
    speechRecognizer.start();
  } else {
    ctx.speak(ctx.__('speechUnavailable'));
  }
}

export function speakAITutorResponse() {
  if (!ctx) {
    return;
  }
  const responseText = document.getElementById('ai-tutor-response-text').textContent;
  ctx.speak(responseText);
}

