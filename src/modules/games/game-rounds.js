// @ts-check
// One true/false round: pick a question, listen for the answer, score it.
import { state, pickQuestionByDifficulty, endGame } from './game-state.js';
import { startAudioMemoryGame } from './audio-memory.js';
import { speak } from '../speech.js';
import { listenForSpeech } from '../speech-recognition.js';
import { __ } from '../i18n.js';
import { playSuccess3D, playFail3D } from '../spatial-audio.js';

export function startNewGameRound() {
  if (state.activeGameType === 'audio-memory') {
    startAudioMemoryGame();
    return;
  }
  let level = 1;
  if (state.activeGameType === 'hero') {
    if (state.currentGameScore >= 80) {
      level = 3;
    } else if (state.currentGameScore >= 40) {
      level = 2;
    }
  }
  const questionData = pickQuestionByDifficulty(level);
  document.getElementById('game-question').textContent = questionData.q;
  state.currentCorrectAnswer = questionData.a;
  speak(questionData.q);
  setTimeout(function () {
    listenForGameAnswer();
  }, 1500);
}

/** Read a spoken true/false answer: true, false, or null when unclear. */
function readVerdict(text) {
  const t = text.trim();
  if (t.indexOf('صح') !== -1 || t.indexOf('صحيح') !== -1 || t.indexOf('نعم') !== -1 || t.indexOf('yes') !== -1) {
    return true;
  }
  if (t.indexOf('خطأ') !== -1 || t.indexOf('غلط') !== -1 || t.indexOf('لا') !== -1 || t.indexOf('no') !== -1) {
    return false;
  }
  return null;
}

export function listenForGameAnswer() {
  speak(__('gameSpeakAnswer'));
  listenForSpeech(function (text) {
    if (!text) {
      speak(__('gameNoAnswer'));
      setTimeout(function () {
        listenForGameAnswer();
      }, 1500);
      return;
    }
    const verdict = readVerdict(text);
    if (verdict === null) {
      speak(__('gameUnclear'));
      setTimeout(function () {
        listenForGameAnswer();
      }, 1500);
      return;
    }
    answerGame(verdict);
  }, 8000);
}

export function answerGame(userAnswer) {
  if (userAnswer === state.currentCorrectAnswer) {
    state.currentGameScore += 10;
    document.getElementById('game-score').textContent = String(state.currentGameScore);
    playSuccess3D();
    speak(__('gameCorrect'));
    setTimeout(function () {
      startNewGameRound();
    }, 1000);
  } else {
    playFail3D();
    if (state.activeGameType === 'hero') {
      speak(__('gameWrongScore', state.currentGameScore));
      endGame();
    } else {
      speak(__('gameWrong'));
      setTimeout(function () {
        startNewGameRound();
      }, 1000);
    }
  }
}
