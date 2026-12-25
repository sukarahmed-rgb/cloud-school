// @ts-check
// Saving teacher records: the server first, the offline queue as the fallback.
import { removeAnswerDraft } from './journey-state.js';
import { getAccountStorageKey } from './app-state.js';
import { saveLocalData } from './local-data.js';
import { queueOfflineSave } from './offline-sync.js';
import { serverAvailable, serverSave } from './server-backend.js';
import { speak } from './speech.js';
import { refreshContentViews } from './content-studio.js';

/** Save a content record, adopting the server's copy and queueing if it fails. */
function saveContentRecord(collection, record) {
  const owner = getAccountStorageKey();
  if (!serverAvailable) {
    return queueOfflineSave(collection, record);
  }
  return serverSave(collection, record)
    .then((saved) => {
      if (getAccountStorageKey() === owner) {
        Object.assign(record, saved);
        saveLocalData();
        refreshContentViews();
      }
      return saved;
    })
    .catch(() => {
      if (getAccountStorageKey() === owner) {
        return queueOfflineSave(collection, record);
      }
      return false;
    });
}

/**
 * @param {Book} book
 */
export function saveBookToFirebase(book) {
  return saveContentRecord('curriculum_modules', book);
}

/**
 * @param {Assignment} quiz
 */
export function saveQuizToFirebase(quiz) {
  return saveContentRecord('assignments', quiz);
}

/**
 * @param {Student} student
 */
export function saveStudentToFirebase(student) {
  const owner = getAccountStorageKey();
  if (serverAvailable) {
    return serverSave('students', student).catch(() => {
      if (getAccountStorageKey() === owner) {
        return queueOfflineSave('students', student);
      }
      return false;
    });
  }
  return queueOfflineSave('students', student);
}

/** True when the submission is settled: sent, or rejected for good. */
async function submitToServer(sub, owner) {
  try {
    const saved = await serverSave('submissions', sub);
    if (getAccountStorageKey() === owner) {
      Object.assign(sub, saved, { syncStatus: 'sent' });
      removeAnswerDraft(sub.quizId);
      saveLocalData();
      speak('تم إرسال الإجابة إلى المدرسة');
      import('./learning-journey.js').then((m) => m.renderLearningJourney());
    }
    return true;
  } catch (error) {
    if (getAccountStorageKey() !== owner) {
      return true;
    }
    if (error.status >= 400 && error.status < 500) {
      sub.syncStatus = 'failed';
      saveLocalData();
      speak('لم يتم تسليم الإجابة. تحقق من صلاحية الواجب ثم حاول مرة أخرى.');
      return true;
    }
    return false;
  }
}

/** Keep the answer on this device until the server can take it. */
async function queueSubmission(sub, owner) {
  const queued = await queueOfflineSave('submissions', sub);
  if (getAccountStorageKey() !== owner) {
    return;
  }
  sub.syncStatus = queued ? 'pending' : 'failed';
  saveLocalData();
  import('./learning-journey.js').then((m) => m.renderLearningJourney());
  speak(
    queued
      ? 'الإجابة محفوظة على هذا الجهاز وتنتظر الاتصال. لم يتم تسليمها بعد.'
      : 'تعذر حفظ الإجابة أو إرسالها. حاول مرة أخرى.',
  );
}

/**
 * @param {Submission} sub
 */
export async function saveSubmissionToFirebase(sub) {
  const owner = getAccountStorageKey();
  sub.syncStatus = 'pending';
  saveLocalData();
  if (serverAvailable && (await submitToServer(sub, owner))) {
    return;
  }
  await queueSubmission(sub, owner);
}
