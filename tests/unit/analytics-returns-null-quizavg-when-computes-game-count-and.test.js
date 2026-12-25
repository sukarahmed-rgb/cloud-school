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
  it('returns null quizAvg when no submissions', () => {
    const stats = getStudentStats('Ahmed', { submissions: [], gameProgress: [], books: [] });
    expect(stats.quizCount).toBe(0);
    expect(stats.quizAvg).toBeNull();
  });
});

describe('getStudentStats', () => {
  it('computes game count and average', () => {
    const stats = getStudentStats('Ahmed', {
      submissions: [],
      gameProgress: [
        { gameType: 'geo', score: 70, date: '2026-07-18T10:00:00.000Z' },
        { gameType: 'math', score: 90, date: '2026-07-17T10:00:00.000Z' },
      ],
      books: [],
    });
    expect(stats.gameCount).toBe(2);
    expect(stats.gameAvg).toBe(80);
  });
});
