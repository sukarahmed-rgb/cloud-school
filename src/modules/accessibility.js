// Public surface of the accessibility settings. The steps live in the sibling
// modules: age level, registration fields, text size and theme.

export {
  currentAgeLevel,
  setupAgeLevel,
  toggleAgeLevel,
  updateAgeLevelButton,
  getAgeTone,
} from './accessibility-age.js';
export { toggleRegFields } from './reg-fields.js';
export { adjustTextSize, loadTextSize } from './accessibility-text-size.js';
export { setTheme, loadTheme, cycleTheme } from './accessibility-theme.js';
