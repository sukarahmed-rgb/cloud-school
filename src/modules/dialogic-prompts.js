// @ts-check
// The prompt text and reply parsing for dialogic turns.
import { __ } from './i18n.js';
import { session } from './dialogic-state.js';

export function parseDialogicResponse(text) {
  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
  } catch (e) {}
  return {
    assessment: 'جيد',
    explanation: '',
    question: text,
    type: 'open',
  };
}

/** The prompt that asks for the next question, with the dialogue so far. */
export function answerPrompt() {
  const historyText = session.history
    .map((h) => (h.role === 'ai' ? `المدرس: ${h.content}` : `الطالب: ${h.content}`))
    .join('\n');
  return `الموضوع: "${session.subject}"
تاريخ الحوار:
${historyText}

الآن، قيّم آخر إجابة للطالب واطرح السؤال التالي حسب مستواه.`;
}

/** The gentle question used when the model could not answer. */
export function fallbackQuestion() {
  return {
    assessment: 'جيد',
    explanation: __('dialogicNextQuestion'),
    question: `أخبرني المزيد عن ${session.subject}. ماذا تعلمت عنه؟`,
    type: 'open',
  };
}

