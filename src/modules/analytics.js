import { localData } from './app-state.js';
import { saveLocalData } from './local-data.js';

export function recordGameScore(gameType, score) {
  const progress = localData.gameProgress || [];
  progress.push({
    gameType,
    score,
    date: new Date().toISOString(),
  });
  localData.gameProgress = progress;
  saveLocalData();
}

export function hasConfirmedGrade(s) {
  return typeof s.initialScore === 'number' && Number.isFinite(s.initialScore) && s.initialScore >= 0 && s.initialScore <= 100 && !['pending','failed'].includes(s.syncStatus) && s.status !== 'pending_review';
}

/** How many graded answers land in each band: under 50, 50-69, 70-89, 90+. */
function gradeDistributionOf(graded) {
  const bands = [0, 0, 0, 0];
  graded.forEach((s) => {
    const sc = s.initialScore || 0;
    if (sc < 50) {
      bands[0]++;
    } else if (sc < 70) {
      bands[1]++;
    } else if (sc < 90) {
      bands[2]++;
    } else {
      bands[3]++;
    }
  });
  return bands;
}

/** The rounded mean of one field, or null when there is nothing to average. */
function averageScore(list, field) {
  if (list.length === 0) {
    return null;
  }
  return Math.round(list.reduce((sum, item) => sum + (item[field] || 0), 0) / list.length);
}

/** One student's raw records out of the local dataset. */
function studentRecords(studentName, localData) {
  return {
    submissions: (localData.submissions || []).filter((s) => s.studentName === studentName),
    gameProgress: localData.gameProgress || [],
    books: localData.books || [],
  };
}

export function getStudentStats(studentName, localData) {
  const { submissions, gameProgress, books } = studentRecords(studentName, localData);
  const myGames = gameProgress;

  const quizCount = submissions.length;
  const graded = submissions.filter(hasConfirmedGrade);
  const quizAvg = averageScore(graded, 'initialScore');
  const bookCount = books.length;
  const gameCount = myGames.length;
  const gameAvg = averageScore(myGames, 'score');

  const gradeDistribution = gradeDistributionOf(graded);

  const streak = computeStudyStreak(submissions, gameProgress);
  const recentActivity = buildRecentActivity(submissions, myGames);

  return {
    quizCount,
    quizAvg,
    gradedCount: graded.length,
    pendingCount: submissions.length-graded.length,
    bookCount,
    gameCount,
    gameAvg,
    gradeDistribution,
    streak,
    recentActivity,
  };
}

/** How many days in a row, ending today, appear in the date set. */
function countRunEndingToday(dates) {
  const sorted = [...dates].sort().reverse();
  const today = new Date();
  let streak = 0;
  for (let i = 0; i < sorted.length; i++) {
    const expected = new Date(today);
    expected.setDate(expected.getDate() - i);
    if (sorted[i] === expected.toISOString().slice(0, 10)) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
}

function computeStudyStreak(submissions, gameProgress) {
  const dates = new Set();
  submissions.forEach((s) => {
    if (s.timestamp) {
      dates.add(s.timestamp.slice(0, 10));
    }
  });
  gameProgress.forEach((g) => {
    if (g.date) {
      dates.add(g.date.slice(0, 10));
    }
  });
  if (dates.size === 0) {
    return 0;
  }

  return countRunEndingToday(dates);
}

function buildRecentActivity(submissions, gameProgress) {
  const all = [
    ...submissions.map((s) => ({
      type: 'quiz',
      title: s.quizTitle || '',
      score: hasConfirmedGrade(s) ? s.initialScore : null,
      date: s.timestamp || '',
    })),
    ...gameProgress.map((g) => ({
      type: 'game',
      title: g.gameType || '',
      score: g.score || 0,
      date: g.date || '',
    })),
  ];
  all.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  return all.slice(0, 5);
}
