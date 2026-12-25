// @ts-check
// The pieces every AI-authored game round repeats: the system prompt, the JSON
// cleanup, and what to show when the round fails.
import { __, getPrompt, getCurrentLang } from '../i18n.js';
import { speak } from '../speech.js';

/** The bilingual system prompt for this round. */
export function aiSystemPrompt(ar, en) {
  return getPrompt(getCurrentLang(), ar, en);
}

/** The model sometimes wraps its JSON in a markdown fence. */
export function parseRoundJson(jsonText) {
  return JSON.parse(jsonText.replace(/```json|```/g, '').trim());
}

/** Show and say that the round could not be generated. */
export function showAiError(label, e) {
  console.error(`${label} error:`, e);
  document.getElementById('game-question').textContent = __('gameAIError');
  speak(__('gameAIError'));
}
