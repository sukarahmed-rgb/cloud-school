// @ts-check
// Wires every control in the page. The areas live in ./bindings/.
import { bindSettings } from './bindings/settings.js';
import { bindAuth } from './bindings/auth.js';
import { bindNavigation } from './bindings/navigation.js';
import { bindBooks, bindQuiz } from './bindings/books-quiz.js';
import { bindBraille } from './bindings/braille.js';
import { bindProxy } from './bindings/proxy.js';
import { bindGamesAndAi } from './bindings/games-ai.js';
import { bindTeacher } from './bindings/teacher.js';

/**
 * @param {Object} deps
 * @param {() => void} deps.summarizeCurriculumBookWithAI
 * @param {() => void} deps.translateAndEvaluateBrailleWithAI
 * @param {(e: Event) => void} deps.handleAdminCreateStudent
 * @returns {void}
 */
export function bindAllEvents(deps) {
  bindSettings();
  bindAuth();
  bindNavigation();
  bindBooks(deps);
  bindQuiz();
  bindBraille(deps);
  bindProxy();
  bindGamesAndAi();
  bindTeacher(deps);
}
