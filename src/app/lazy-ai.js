// Lazily loaded heavy modules: AI tutor and Braille keyboard.
// Each wrapper imports its module on first use so the initial bundle stays small.

// ==================== Lazy-loading wrappers for heavy modules ====================
/** @type {((config: Object) => void)|null} */
let _configureAiTutor = null;
async function lazyAiTutor() {
  if (!_configureAiTutor) {
    const m = await import('../modules/ai-tutor.js');
    _configureAiTutor = m.configureAiTutor;
  }
  return _configureAiTutor;
}
export async function configureAiTutor(config) {
  const fn = await lazyAiTutor();
  fn(config);
}
export async function startAiStoryRound() {
  const m = await import('../modules/ai-tutor.js');
  return m.startAiStoryRound.apply(this, arguments);
}
export async function analyzeImageWithGemini() {
  const m = await import('../modules/ai-tutor.js');
  return m.analyzeImageWithGemini.apply(this, arguments);
}
export async function askAITutor() {
  const m = await import('../modules/ai-tutor.js');
  return m.askAITutor.apply(this, arguments);
}
export async function generateAIQuiz() {
  const m = await import('../modules/ai-tutor.js');
  return m.generateAIQuiz.apply(this, arguments);
}
export async function startAITutorSpeech() {
  const m = await import('../modules/ai-tutor.js');
  return m.startAITutorSpeech.apply(this, arguments);
}
export async function speakAITutorResponse() {
  const m = await import('../modules/ai-tutor.js');
  return m.speakAITutorResponse.apply(this, arguments);
}
export async function gradeSubmissionWithAI() {
  const m = await import('../modules/ai-tutor.js');
  return m.gradeSubmissionWithAI.apply(this, arguments);
}

/** @type {(() => Function)|null} */
let _setupPerkinsKeyboard = null;
async function lazyBrailleInput() {
  if (!_setupPerkinsKeyboard) {
    const m = await import('../modules/braille-input.js');
    _setupPerkinsKeyboard = m.setupPerkinsKeyboard;
  }
  return _setupPerkinsKeyboard;
}
export async function setupPerkinsKeyboard() {
  const fn = await lazyBrailleInput();
  fn();
}

// ==================== ط±ط¨ط· ط§ظ„ط£ط­ط¯ط§ط« ط¹ط¨ط± addEventListener ====================
