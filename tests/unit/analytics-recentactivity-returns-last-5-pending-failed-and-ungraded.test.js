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
  it('recentActivity returns last 5 entries sorted by date desc', () => {
    const stats = getStudentStats('Ahmed', {
      submissions: [
        {
          studentName: 'Ahmed',
          initialScore: 80,
          timestamp: '2026-07-18T10:00:00.000Z',
          quizTitle: 'Q1',
        },
        {
          studentName: 'Ahmed',
          initialScore: 70,
          timestamp: '2026-07-17T10:00:00.000Z',
          quizTitle: 'Q2',
        },
      ],
      gameProgress: [{ gameType: 'geo', score: 90, date: '2026-07-19T10:00:00.000Z' }],
      books: [],
    });
    expect(stats.recentActivity).toHaveLength(3);
    expect(stats.recentActivity[0].type).toBe('game');
    expect(stats.recentActivity[0].title).toBe('geo');
    expect(stats.recentActivity[0].score).toBe(90);
    expect(stats.recentActivity[1].title).toBe('Q1');
    expect(stats.recentActivity[2].title).toBe('Q2');
  });
});

test('pending, failed and ungraded answers do not lower a confirmed grade average', () => {
  const stats = getStudentStats('A', {
    submissions: [
      { studentName: 'A', initialScore: 80, status: 'graded' },
      { studentName: 'A', initialScore: 0, status: 'pending_review' },
      { studentName: 'A', initialScore: 100, syncStatus: 'pending' },
      { studentName: 'A', studentAnswer: 'waiting' },
    ],
    books: [],
    gameProgress: [],
  });
  expect(stats.quizAvg).toBe(80);
  expect(stats.gradedCount).toBe(1);
  expect(stats.pendingCount).toBe(3);
  expect(stats.gradeDistribution).toEqual([0, 0, 1, 0]);
});
