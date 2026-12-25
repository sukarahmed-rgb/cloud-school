// @ts-check
// The games, the AI tutor and the image tools.
import { onLazyClick, loader } from './lazy.js';

const game = loader('../audio-game.js');
const tutor = loader('../ai-tutor.js');
const vision = loader('../vision.js');

function bindGames() {
  document.querySelectorAll('[data-game-type]').forEach((btn) => {
    const b = /** @type {HTMLElement} */ (btn);
    b.addEventListener('click', async () => {
      const m = await game();
      m.initGame(b.dataset.gameType);
    });
  });
  onLazyClick('[data-action="answer-true"]', game, (m) => m.answerGame(true));
  onLazyClick('[data-action="answer-false"]', game, (m) => m.answerGame(false));
}

function bindTutor() {
  onLazyClick('[data-action="ai-tutor-speech"]', tutor, (m) => m.startAITutorSpeech());
  onLazyClick('[data-action="ask-ai"]', tutor, (m) => m.askAITutor());
  onLazyClick('[data-action="speak-ai-response"]', tutor, (m) => m.speakAITutorResponse());
  onLazyClick('[data-action="generate-ai-quiz"]', tutor, (m) => m.generateAIQuiz());
}

function bindVision() {
  document.getElementById('vision-image-input')?.addEventListener('change', async (event) => {
    const m = await vision();
    m.previewVisionImage(event);
  });
  onLazyClick('[data-action="analyze-image"]', tutor, (m) => m.analyzeImageWithGemini());
  onLazyClick('[data-action="speak-vision"]', vision, (m) => m.speakVisionResponse());
}

export function bindGamesAndAi() {
  bindGames();
  bindTutor();
  bindVision();
}
