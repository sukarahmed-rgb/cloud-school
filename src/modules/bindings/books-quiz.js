// @ts-check
// The audiobook, quiz and recording controls.
import { toggleAudioRecording } from '../recording.js';
import { readActiveBookWithAi, controlAudiobook } from '../books.js';
import { selectQuizOption, submitQuizAnswer } from '../quizzes.js';

export function bindBooks(deps) {
  document
    .querySelector('[data-action="audiobook-tts"]')
    ?.addEventListener('click', readActiveBookWithAi);
  document
    .querySelector('[data-action="summarize-book"]')
    ?.addEventListener('click', deps.summarizeCurriculumBookWithAI);
  document
    .querySelector('[data-action="audiobook-stop"]')
    ?.addEventListener('click', () => controlAudiobook('stop'));
}

export function bindQuiz() {
  ['A', 'B', 'C', 'D'].forEach((opt) => {
    document
      .getElementById(`btn-opt-${opt}`)
      ?.addEventListener('click', () => selectQuizOption(opt));
  });
  document
    .querySelector('[data-action="submit-quiz"]')
    ?.addEventListener('click', submitQuizAnswer);
  document.getElementById('btn-mic-input')?.addEventListener('click', toggleAudioRecording);
  document.getElementById('btn-ai-mic')?.addEventListener('click', toggleAudioRecording);
}
