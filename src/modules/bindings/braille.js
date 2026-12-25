// @ts-check
// The braille keyboards, dots and cheat sheet.
import { onLazyClick, loader } from './lazy.js';

const braille = loader('../braille-input.js');

/** The two on-screen keyboards and the AI grading button. */
function bindBraillePanels(deps) {
  onLazyClick('[data-action="toggle-screen-braille"]', braille, (m) =>
    m.toggleBrailleKeyboard('screen'),
  );
  onLazyClick('[data-action="toggle-perkins"]', braille, (m) => m.toggleBrailleKeyboard('perkins'));
  document
    .querySelector('[data-action="braille-evaluate"]')
    ?.addEventListener('click', deps.translateAndEvaluateBrailleWithAI);
}

/** The dot buttons, the answer field and the cheat sheet. */
function bindBrailleKeys() {
  for (let i = 1; i <= 6; i++) {
    document.getElementById(`dot-${i}`)?.addEventListener('click', async () => {
      const m = await braille();
      m.toggleBrailleDot(i);
    });
    document.getElementById(`cheat-dot-${i}`)?.addEventListener('click', async () => {
      const m = await braille();
      m.toggleCheatDot(i);
    });
  }
  onLazyClick('[data-action="enter-braille"]', braille, (m) => m.enterBrailleChar());
  onLazyClick('[data-action="clear-braille"]', braille, (m) => m.clearBrailleDots());
  onLazyClick('[data-action="add-space"]', braille, (m) => m.addSpaceToAnswer());
  onLazyClick('[data-action="delete-char"]', braille, (m) => m.deleteLastChar());
  onLazyClick('[data-action="pronounce-cheat"]', braille, (m) => m.pronounceCheatBraille());
  onLazyClick('[data-action="clear-cheat"]', braille, (m) => m.clearCheatDots());
}

export function bindBraille(deps) {
  bindBraillePanels(deps);
  bindBrailleKeys();
}
