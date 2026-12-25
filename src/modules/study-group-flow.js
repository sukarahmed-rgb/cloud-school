// @ts-check
// Starting, running and stopping a study-group session.
import { __ } from './i18n.js';
import { speak } from './speech.js';
import { listenForSpeech, stopSpeechRecognition } from './speech-recognition.js';
import { session, STUDENT_NAMES } from './study-group-state.js';
import {
  updateStudyGroupStatus,
  addStudyGroupEntry,
  clearStudyGroupTranscript,
} from './study-group-ui.js';
import { runStudyGroupTurn, wrapUpStudyGroup } from './study-group-turn.js';

export async function startStudyGroup() {
  if (session.running) {
    return;
  }
  session.running = true;
  session.currentStudent = 0;
  session.history = [];

  const topicInput = /** @type {HTMLInputElement|null} */ (
    document.getElementById('study-group-topic')
  );
  session.topic = topicInput
    ? topicInput.value.trim() || __('defaultSubject')
    : __('defaultSubject');

  document.getElementById('btn-study-group-start').classList.add('hidden');
  document.getElementById('btn-study-group-stop').classList.remove('hidden');
  document.getElementById('study-group-conversation').classList.remove('hidden');
  clearStudyGroupTranscript();

  updateStudyGroupStatus(__('studyGroupIntro', session.topic));
  addStudyGroupEntry('ai', __('studyGroupWelcome', session.topic));
  speak(__('studyGroupIntroduction', session.topic));

  await runStudyGroupTurn();
}

/** Take the student's spoken answer, then continue or close the session. */
async function recordStudentAnswer(text) {
  if (!session.running) {
    return;
  }
  if (!text || text.trim() === '') {
    speak(__('dialogicRetry'));
    return;
  }
  const currentName = STUDENT_NAMES[session.currentStudent % 3];
  addStudyGroupEntry(currentName, text);
  session.history.push({ role: currentName, content: text });
  session.currentStudent++;
  if (session.currentStudent >= 6) {
    await wrapUpStudyGroup();
    return;
  }
  await runStudyGroupTurn();
}

export function handleStudyGroupSpeech() {
  if (!session.running) {
    return;
  }

  updateStudyGroupStatus(__('studyGroupListening'));
  document.getElementById('study-group-voice-status').textContent = __('studyGroupSpeakNow');

  listenForSpeech(recordStudentAnswer, 20000);
}

export function skipStudyGroupTurn() {
  if (!session.running) {
    return;
  }
  const currentName = STUDENT_NAMES[session.currentStudent % 3];
  addStudyGroupEntry(currentName, __('studyGroupSkipped'));
  session.history.push({ role: currentName, content: __('studyGroupNoResponse') });
  session.currentStudent++;

  if (session.currentStudent >= 6) {
    wrapUpStudyGroup();
    return;
  }
  speak(__('studyGroupSkip', currentName));
  runStudyGroupTurn();
}

export function stopStudyGroup() {
  session.running = false;
  stopSpeechRecognition();
  updateStudyGroupStatus(__('dialogicSessionStopped'));
  document.getElementById('btn-study-group-start').classList.remove('hidden');
  document.getElementById('btn-study-group-stop').classList.add('hidden');
  document.getElementById('study-group-voice-status').textContent = __('sessionEnded');
  speak(__('studyGroupEnd'));
}

