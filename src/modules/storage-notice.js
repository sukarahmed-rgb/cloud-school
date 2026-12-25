// @ts-check
// Storage failures the student has to hear about, and the log line that records
// them. A failed save must never look like a successful one.

/** @type {Record<string, string>} */
const MESSAGES = {
  save: 'تعذر حفظ بياناتك على هذا الجهاز. آخر تغييراتك قد تكون غير محفوظة.',
  load: 'تعذر تحميل بياناتك المحفوظة من هذا الجهاز؛ قد تظهر المنصة فارغة.',
  preserve: 'تعذر حفظ بيانات الحساب السابق على هذا الجهاز قبل تبديل الحساب.',
  restore: 'تعذر استرجاع بيانات هذا الحساب من هذا الجهاز.',
};

/**
 * Record a storage failure loudly: an error log with no personal data, an event
 * other parts can react to, and an explicit message to the student.
 * @param {'save'|'load'|'preserve'|'restore'} action
 * @returns {void}
 */
export function reportStorageFailure(action) {
  console.error(`[storage] ${action} failed`);
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(
      new window.CustomEvent('school-storage-failed', { detail: { action } }),
    );
  }
  import('./dom-utils.js')
    .then((m) => m.showToast(MESSAGES[action] || MESSAGES.save, true))
    .catch((e) => console.error('[storage] could not show the failure notice:', e.message));
}
