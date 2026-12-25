// @ts-check
// Arabic display names for the four roles.
import { __ } from './i18n.js';

/**
 * @param {string} role
 * @returns {string}
 */
export function getArabicRoleName(role) {
  const roles = {
    student: __('roleStudent'),
    parent: __('roleParent'),
    teacher: __('roleTeacher'),
    admin: __('roleAdmin'),
  };
  return roles[role] || role;
}
