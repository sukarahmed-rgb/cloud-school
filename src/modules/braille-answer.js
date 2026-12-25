// @ts-check
// The answer field the braille keyboard types into.
import { speak } from './speech.js';
import { __ } from './i18n.js';

/** @returns {HTMLTextAreaElement|null} */
function answerField() {
  return /** @type {HTMLTextAreaElement|null} */ (
    document.getElementById('assignment-student-answer')
  );
}

/** Add a space to the answer field */
export function addSpaceToAnswer() {
  const answer = answerField();
  if (answer) {
    answer.value += ' ';
    speak(__('space'));
  }
}

/** Delete the last character from the answer field */
export function deleteLastChar() {
  const answer = answerField();
  if (answer && answer.value.length > 0) {
    answer.value = answer.value.slice(0, -1);
  }
}
