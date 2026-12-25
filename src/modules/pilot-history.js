// @ts-check
// The pilot history unit: two lessons and their questions, loaded as private
// drafts only.
import { lesson1, lesson2 } from './pilot-lessons.js';
import { assignments } from './pilot-assignments.js';

/** @returns {{books: any[], assignments: any[]}} */
export function buildPilotHistory() {
  return { books: [lesson1, lesson2], assignments };
}

/**
 * Adds the pilot lessons as private drafts. Safe to call twice.
 * @param {{books: any[], assignments: any[]}} data
 * @returns {boolean} true when something was added
 */
export function addPilotHistory(data) {
  const pilot = buildPilotHistory();
  let added = false;
  for (const b of pilot.books) {
    if (!data.books.some((x) => x.id === b.id)) {
      data.books.push(b);
      added = true;
    }
  }
  for (const a of pilot.assignments) {
    if (!data.assignments.some((x) => x.id === a.id)) {
      data.assignments.push(a);
      added = true;
    }
  }
  return added;
}
