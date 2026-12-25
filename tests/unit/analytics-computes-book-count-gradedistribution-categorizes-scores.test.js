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
  it('computes book count', () => {
    const stats = getStudentStats('Ahmed', {
      submissions: [],
      gameProgress: [],
      books: [
        { id: '1', title: 'B1' },
        { id: '2', title: 'B2' },
      ],
    });
    expect(stats.bookCount).toBe(2);
  });
});

describe('getStudentStats', () => {
  it('gradeDistribution categorizes scores', () => {
    const stats = getStudentStats('Ahmed', {
      submissions: [
        { studentName: 'Ahmed', initialScore: 30 }, // poor
        { studentName: 'Ahmed', initialScore: 55 }, // pass
        { studentName: 'Ahmed', initialScore: 75 }, // good
        { studentName: 'Ahmed', initialScore: 95 }, // excellent
        { studentName: 'Ahmed', initialScore: 100 }, // excellent
      ],
      gameProgress: [],
      books: [],
    });
    expect(stats.gradeDistribution).toEqual([1, 1, 1, 2]);
  });
});
