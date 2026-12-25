import { state, getAgeLevelDifficulty } from '../../src/modules/games/game-state.js';
import { speak } from '../../src/modules/speech.js';
import { playSuccess3D, playFail3D } from '../../src/modules/spatial-audio.js';
import { callGeminiAPI } from '../../src/modules/ai-utils.js';

jest.mock('../../src/modules/games/game-state.js', () => {
  const actual = jest.requireActual('../../src/modules/games/game-state.js');
  return {
    ...actual,
    getAgeLevelDifficulty: jest.fn(),
    clearGameTimer: jest.fn(),
    endGame: jest.fn(),
  };
});

jest.mock('../../src/modules/i18n.js', () => ({
  __: jest.fn((k) => k),
  getPrompt: jest.fn((l, ar) => ar),
  getCurrentLang: jest.fn(() => 'ar'),
}));

jest.mock('../../src/modules/speech.js', () => ({
  speak: jest.fn(),
}));

jest.mock('../../src/modules/spatial-audio.js', () => ({
  playSuccess3D: jest.fn(),
  playFail3D: jest.fn(),
}));

jest.mock('../../src/modules/ai-utils.js', () => ({
  callGeminiAPI: jest.fn(),
}));

jest.useFakeTimers();

const MOCK_GEO = {
  region: 'Africa',
  intro: 'Explore Africa',
  questions: [
    { q: 'Q1', options: ['Sahara', 'Nile', 'Atlas'], correct: 1, info: 'The Nile is longest' },
  ],
};

function setupDOM() {
  document.body.innerHTML = `
    <div id="active-game-panel" class="hidden"></div>
    <div id="game-score">0</div>
    <div id="game-title"></div>
    <div id="game-question"></div>
    <div id="game-timer-wrapper"></div>
    <div id="game-binary-options" class="hidden"></div>
    <div id="game-story-options" class="hidden"></div>
    <div id="game-input-area"></div>
  `;
}

describe('geography-explorer.js', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setupDOM();
    Element.prototype.scrollIntoView = jest.fn();
    state.activeGameType = '';
    state.currentGameScore = 0;
    state.currentAIGameData = null;
  });
  describe('answerGeographyQuestion', () => {
    test('correct answer increments score and plays success', async () => {
      const { initGeographyExplorer } =
        await import('../../src/modules/games/geography-explorer.js');
      callGeminiAPI.mockResolvedValue(JSON.stringify(MOCK_GEO));
      initGeographyExplorer();
      await Promise.resolve();
      jest.advanceTimersByTime(3000);
      await Promise.resolve();
      jest.advanceTimersByTime(1500);
      await Promise.resolve();
      jest.advanceTimersByTime(2000);
      await Promise.resolve();
      const buttons = document.getElementById('game-story-options').querySelectorAll('button');
      buttons[1].click();
      expect(playSuccess3D).toHaveBeenCalled();
      expect(state.currentGameScore).toBe(15);
    });

    test('wrong answer plays fail', async () => {
      const { initGeographyExplorer } =
        await import('../../src/modules/games/geography-explorer.js');
      callGeminiAPI.mockResolvedValue(JSON.stringify(MOCK_GEO));
      initGeographyExplorer();
      await Promise.resolve();
      jest.advanceTimersByTime(3000);
      await Promise.resolve();
      jest.advanceTimersByTime(1500);
      await Promise.resolve();
      jest.advanceTimersByTime(2000);
      await Promise.resolve();
      const buttons = document.getElementById('game-story-options').querySelectorAll('button');
      buttons[0].click();
      expect(playFail3D).toHaveBeenCalled();
      expect(speak).toHaveBeenCalledWith(expect.stringContaining('gameCorrectAnswer'));
    });
  });
});
