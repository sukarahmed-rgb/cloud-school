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

describe('recordGameScore', () => {
  it('appends score to gameProgress', () => {
    const dateSpy = jest
      .spyOn(Date.prototype, 'toISOString')
      .mockReturnValue('2026-07-18T12:00:00.000Z');
    recordGameScore('geography', 85);
    expect(localData.gameProgress).toHaveLength(1);
    expect(localData.gameProgress[0]).toEqual({
      gameType: 'geography',
      score: 85,
      date: '2026-07-18T12:00:00.000Z',
    });
    expect(saveLocalData).toHaveBeenCalled();
    dateSpy.mockRestore();
  });

  it('appends to existing gameProgress', () => {
    localData.gameProgress = [{ gameType: 'math', score: 90, date: '2026-07-17T10:00:00.000Z' }];
    recordGameScore('science', 75);
    expect(localData.gameProgress).toHaveLength(2);
  });

  it('handles missing gameProgress gracefully', () => {
    delete localData.gameProgress;
    recordGameScore('listening', 60);
    expect(localData.gameProgress).toHaveLength(1);
    expect(localData.gameProgress[0].gameType).toBe('listening');
  });
});

describe('getStudentStats', () => {
  it('computes quiz count and average', () => {
    const stats = getStudentStats('Ahmed', {
      submissions: [
        {
          studentName: 'Ahmed',
          initialScore: 80,
          timestamp: '2026-07-18T10:00:00.000Z',
          quizTitle: 'Quiz 1',
        },
        {
          studentName: 'Ahmed',
          initialScore: 90,
          timestamp: '2026-07-17T10:00:00.000Z',
          quizTitle: 'Quiz 2',
        },
        {
          studentName: 'Sara',
          initialScore: 100,
          timestamp: '2026-07-16T10:00:00.000Z',
          quizTitle: 'Quiz 3',
        },
      ],
      gameProgress: [],
      books: [],
    });
    expect(stats.quizCount).toBe(2);
    expect(stats.quizAvg).toBe(85);
  });
});
