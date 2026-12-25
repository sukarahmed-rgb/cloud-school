// @ts-check
// Public surface of the voice exam. The steps live in the sibling modules:
// reading the question, listening for a command, and submitting.

export { readCurrentQuizAloud } from './voice-exam-read.js';
export { startVoiceExamListening } from './voice-exam-listen.js';
export { confirmVoiceSubmit, doVoiceSubmit } from './voice-exam-submit.js';
export { resetPendingState as _resetVoiceExamPendingState } from './voice-exam-pending.js';
