// @ts-check
// The state one game round keeps, and the round's shared steps.
import { __ } from '../i18n.js';
import { speak } from '../speech.js';
import { currentAgeLevel } from '../accessibility.js';
import { getCurrentUserSession } from '../app-state.js';
import { secureRandomInt } from '../error-handler.js';
import { recordGameScore } from '../analytics.js';
import { addNotification } from '../notifications.js';
import { questionBank } from './game-banks.js';

export { audioMemoryPatterns, questionBank, mathQuestionBank } from './game-banks.js';

export const state = {
  activeGameType: '',
  currentGameScore: 0,
  gameTimeLeft: 30,
  gameTimerInterval: null,
  currentCorrectAnswer: null,
  audioMemorySequence: [],
  audioMemoryStep: 0,
  currentMathAnswer: null,
  currentAIGameData: null,
};

export function getAgeLevelDifficulty() {
  const ageLevel = currentAgeLevel || 'auto';
  const age = getCurrentUserSession()?.age || 14;
  switch (ageLevel) {
    case 'child':
      return 1;
    case 'teen':
      return 2;
    case 'adult':
      return 4;
    default:
      if (age < 12) {
        return 1;
      }
      if (age < 15) {
        return 2;
      }
      if (age < 18) {
        return 3;
      }
      return 4;
  }
}

export function pickQuestionByDifficulty(targetLevel) {
  let pool = questionBank.filter(function (q) {
    return q.d === targetLevel;
  });
  if (pool.length === 0) {
    pool = questionBank;
  }
  return pool[secureRandomInt(0, pool.length)];
}

export function clearGameTimer() {
  if (state.gameTimerInterval) {
    clearInterval(state.gameTimerInterval);
    state.gameTimerInterval = null;
  }
}

export function endGame() {
  clearGameTimer();
  document.getElementById('active-game-panel').classList.add('hidden');
  speak(__('gameOver', state.currentGameScore));
  recordGameScore(state.activeGameType || 'unknown', state.currentGameScore);
  if (state.currentGameScore >= 50) {
    addNotification(
      __('notifGameAchievement'),
      `${getCurrentUserSession()?.name || __('notifStudent')} ${__('notifGotScore')} ${state.currentGameScore} ${__('notifPointsInGame')} ${state.activeGameType === 'audio-memory' ? __('notifMemoryGame') : __('notifQuizGame')}!`,
      'achievement',
    );
  }
}
