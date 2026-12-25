// @ts-check
// Public surface of the true/false games. The steps live in the sibling
// modules: the launch panel and the rounds.

export { initGame } from './game-launch.js';
export { startNewGameRound, listenForGameAnswer, answerGame } from './game-rounds.js';
