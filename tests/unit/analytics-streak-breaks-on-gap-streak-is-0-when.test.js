/**
 * @jest-environment jsdom
 */
import { recordGameScore, getStudentStats } from '../../src/modules/analytics.js';
import { localData } from '../../src/modules/app-state.js';
import { saveLocalData } from '../../src/modules/local-data.js';

jest.mock('../../src/modules/app-state.js', () => ({
  localData: { submissions: [], gameProgress: [], books: [] },
}));
jest.mock('../../src/modules/local-data.js', () => ({ saveLocalData: jest.fn() }));

beforeEach(() => {
  localData.submissions = [];
  localData.gameProgress = [];
  localData.books = [];
  saveLocalData.mockClear();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('getStudentStats', () => {
  it('streak breaks on gap', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-07-18T12:00:00.000Z'));

    const stats = getStudentStats('Ahmed', {
      submissions: [
        { studentName: 'Ahmed', initialScore: 80, timestamp: '2026-07-18T10:00:00.000Z' },
        { studentName: 'Ahmed', initialScore: 70, timestamp: '2026-07-16T10:00:00.000Z' },
      ],
      gameProgress: [],
      books: [],
    });
    expect(stats.streak).toBe(1);
  });
});

describe('getStudentStats', () => {
  it('streak is 0 when no activity', () => {
    const stats = getStudentStats('Ahmed', { submissions: [], gameProgress: [], books: [] });
    expect(stats.streak).toBe(0);
  });
});
