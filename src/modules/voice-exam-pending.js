// @ts-check
// What the voice exam is waiting for the student to confirm by voice.

/** @type {boolean} */
export let pendingSubmit = false;
/** @type {string|null} */
export let pendingOption = null;

/** @param {boolean} value */
export function setPendingSubmit(value) {
  pendingSubmit = value;
}

/** @param {string|null} value */
export function setPendingOption(value) {
  pendingOption = value;
}

export function resetPendingState() {
  pendingSubmit = false;
  pendingOption = null;
}
