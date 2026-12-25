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
  it('gradeDistribution handles empty submissions', () => {
    const stats = getStudentStats('Ahmed', { submissions: [], gameProgress: [], books: [] });
    expect(stats.gradeDistribution).toEqual([0, 0, 0, 0]);
  });
});

describe('getStudentStats', () => {
  it('streak returns consecutive days', () => {
    // Force today to a known date
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-07-18T12:00:00.000Z'));

    const stats = getStudentStats('Ahmed', {
      submissions: [],
      gameProgress: [
        { gameType: 'geo', score: 70, date: '2026-07-18T10:00:00.000Z' },
        { gameType: 'math', score: 80, date: '2026-07-17T10:00:00.000Z' },
      ],
      books: [],
    });
    expect(stats.streak).toBe(2);
  });
});
