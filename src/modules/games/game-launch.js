// @ts-check
// Opening a game: the panel, the mode's options, and its timer.
import { state, clearGameTimer, endGame } from './game-state.js';
import { startNewGameRound, listenForGameAnswer, answerGame } from './game-rounds.js';
import { initMathChallenge } from './math-challenge.js';
import { initListeningQuiz } from './listening-quiz.js';
import { initScienceLab } from './science-lab.js';
import { initGeographyExplorer } from './geography-explorer.js';
import { startAudioMemoryGame, initAudioMemoryUI } from './audio-memory.js';
import { speak, setupAccessibleVoices } from '../speech.js';
import { __ } from '../i18n.js';
import { playTick3D } from '../spatial-audio.js';
import { startAiStoryRound } from '../ai-tutor.js';

export { startNewGameRound, listenForGameAnswer, answerGame };

/**
 * What each mode shows. `titleKey` set means the shared panel handles it;
 * `stop` means the mode's own init takes over the rest of the setup;
 * `timer: false` means no countdown runs for this mode.
 * @type {Record<string, {titleKey?: string, timerVisible?: boolean, binary?: boolean, story?: boolean, sayKey?: string, timer?: boolean, stop?: boolean, start?: Function}>}
 */
const GAME_MODES = {
  seconds: {
    titleKey: 'gameTrueFalse',
    timerVisible: true,
    binary: true,
    story: false,
    sayKey: 'gameTrueFalseStart',
    start: startNewGameRound,
  },
  hero: {
    titleKey: 'gameSpeed',
    timerVisible: false,
    binary: true,
    story: false,
    sayKey: 'gameSpeedStart',
    timer: false,
    start: startNewGameRound,
  },
  pvp: {
    titleKey: 'gamePvP',
    timerVisible: true,
    binary: true,
    story: false,
    sayKey: 'gamePvPStart',
    start: startNewGameRound,
  },
  'ai-story': {
    titleKey: 'gameStory',
    timerVisible: false,
    timer: false,
    start: () => startAiStoryRound(null),
  },
  'audio-memory': {
    titleKey: 'gameMemory',
    timerVisible: false,
    binary: false,
    story: false,
    stop: true,
    start: () => {
      initAudioMemoryUI();
      startAudioMemoryGame();
    },
  },
  'math-challenge': { stop: true, start: initMathChallenge },
  'listening-quiz': { stop: true, start: initListeningQuiz },
  'science-lab': { stop: true, start: initScienceLab },
  'geography-explorer': { stop: true, start: initGeographyExplorer },
};

/** Reset the shared panel and hide the input area. */
function resetPanel(gameType) {
  state.activeGameType = gameType;
  state.currentGameScore = 0;
  state.gameTimeLeft = 30;
  document.getElementById('active-game-panel').classList.remove('hidden');
  document.getElementById('game-score').textContent = '0';
  document.getElementById('game-timer').textContent = '30';
  clearGameTimer();
  const inputArea = document.getElementById('game-input-area');
  if (inputArea) {
    inputArea.classList.add('hidden');
  }
}

/** @param {string} id @param {boolean|undefined} shown */
function toggle(id, shown) {
  if (shown === undefined) {
    return;
  }
  const el = document.getElementById(id);
  if (shown) {
    el.classList.remove('hidden');
  } else {
    el.classList.add('hidden');
  }
}

function applyMode(mode) {
  if (!mode.titleKey) {
    return;
  }
  document.getElementById('game-title').textContent = __(mode.titleKey);
  toggle('game-timer-wrapper', mode.timerVisible);
  toggle('game-binary-options', mode.binary);
  toggle('game-story-options', mode.story);
}

function startGameTimer() {
  state.gameTimerInterval = setInterval(() => {
    state.gameTimeLeft -= 1;
    document.getElementById('game-timer').textContent = String(state.gameTimeLeft);
    if (state.gameTimeLeft <= 5 && state.gameTimeLeft > 0) {
      playTick3D();
    }
    if (state.gameTimeLeft <= 0) {
      endGame();
    }
  }, 1000);
}

export function initGame(gameType) {
  const mode = GAME_MODES[gameType] || {};
  resetPanel(gameType);
  applyMode(mode);
  if (mode.stop) {
    if (mode.start) {
      mode.start();
    }
    return;
  }
  if (mode.start) {
    mode.start();
  }
  if (mode.sayKey) {
    speak(__(mode.sayKey));
  }
  if (mode.timer !== false) {
    startGameTimer();
  }
  document.getElementById('active-game-panel').scrollIntoView({ behavior: 'smooth' });
  setTimeout(setupAccessibleVoices, 200);
}
