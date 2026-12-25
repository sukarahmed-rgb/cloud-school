import { setCurrentUserSession } from '../../src/modules/app-state.js';
/**
 * اختبارات للدوال الجديدة: الإشعارات، لوحة المتابعة، البيانات المحلية
 */

import { addNotification, updateNotifBadge } from '../../src/modules/notifications.js';
import { saveLocalData, loadLocalData } from '../../src/modules/local-data.js';
import { localData as appData, STORAGE_KEYS } from '../../src/modules/app-state.js';

const mockT = jest.fn((key) => key);
jest.mock('../../src/modules/i18n.js', () => ({
  __: (...args) => mockT(...args),
}));

jest.mock('../../src/modules/ui-core.js', () => ({
  showToast: jest.fn(),
}));

// ====== محاكاة المتغيرات العامة ======
const currentUserSession = null;
const localData = {};

// ====== دوال لوحة المتابعة (local - real version uses ctx pattern) ======
function renderStudentStats() {
  const submissions = localData.submissions || [];
  const mySubs = submissions.filter(function (s) {
    return s.studentName === (currentUserSession ? currentUserSession.name : '');
  });
  const quizCount = mySubs.length;
  const avgScore =
    quizCount > 0
      ? Math.round(
          mySubs.reduce(function (sum, s) {
            return sum + (s.initialScore || 0);
          }, 0) / quizCount,
        )
      : null;
  const bookCount = localData.books ? localData.books.length : 0;
  return { quizCount: quizCount, avgScore: avgScore, bookCount: bookCount };
}

// ====== دوال السمة والنص (local - real versions use DOM/localStorage) ======
function adjustTextSize(direction, currentOffset) {
  let offset = currentOffset + direction;
  if (offset < -2) {
    offset = -2;
  }
  if (offset > 6) {
    offset = 6;
  }
  const sizes = [1, 1.125, 1.25, 1.5, 1.75, 2, 2.5, 3];
  const chosen = sizes[1 + Math.min(Math.max(offset, -2), 6)] || 1.125;
  return { offset: offset, size: chosen };
}

const themes = ['dark-hc', 'light-hc', 'classic'];

function cycleTheme(currentTheme) {
  const idx = themes.indexOf(currentTheme);
  const next = themes[(idx + 1) % themes.length];
  return next;
}

// ====== الاختبارات ======

describe('Local Data Persistence', () => {
  beforeEach(() => {
    localStorage.clear();
    appData.books = [];
    appData.assignments = [];
    appData.submissions = [];
    appData.students = [];
    appData.notifications = [];
    delete appData.gameProgress;
  });

  test('saveLocalData and loadLocalData round-trip', () => {
    setCurrentUserSession({
      serverId: 'local-test',
      name: 'Test',
      contact: 'test@example.invalid',
      role: 'student',
    });
    appData.books = [{ id: 'x', title: 'اختبار', content: 'محتوى' }];
    appData.notifications = [{ title: 'n1', details: 'd', read: false }];
    saveLocalData();

    appData.books = [];
    appData.notifications = [];
    loadLocalData();
    expect(appData.books.length).toBe(1);
    expect(appData.books[0].title).toBe('اختبار');
    expect(appData.notifications.length).toBe(1);
  });

  test('loadLocalData initializes notifications if missing', () => {
    localStorage.setItem(
      STORAGE_KEYS.localData,
      JSON.stringify({ books: [], assignments: [], submissions: [], students: [] }),
    );
    appData.notifications = null;
    loadLocalData();
    expect(appData.notifications).toEqual([]);
  });
});

describe('Text Size Adjustment', () => {
  test('adjustTextSize increases size', () => {
    const result = adjustTextSize(1, 0);
    expect(result.offset).toBe(1);
    expect(result.size).toBe(1.25);
  });

  test('adjustTextSize decreases size', () => {
    const result = adjustTextSize(-1, 0);
    expect(result.offset).toBe(-1);
    expect(result.size).toBe(1);
  });

  test('adjustTextSize clamps at minimum -2', () => {
    const result = adjustTextSize(-1, -2);
    expect(result.offset).toBe(-2);
    expect(result.size).toBe(1.125);
  });

  test('adjustTextSize clamps at maximum 6', () => {
    const result = adjustTextSize(1, 6);
    expect(result.offset).toBe(6);
    expect(result.size).toBe(3);
  });
});
