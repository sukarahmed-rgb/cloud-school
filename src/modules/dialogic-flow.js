// @ts-check
// Starting and stopping the dialogic classroom.
import { __ } from './i18n.js';
import { speak } from './speech.js';
import { listenForSpeech, stopSpeechRecognition } from './speech-recognition.js';
import { session } from './dialogic-state.js';
import {
  updateDialogicStatus,
  addDialogicEntry,
  clearDialogicTranscript,
} from './dialogic-ui.js';
import { runDialogicLoop, processStudentAnswer } from './dialogic-turn.js';

/** Show the conversation and swap the start button for the stop button. */
function openDialogicPanel() {
  document.getElementById('btn-dialogic-start').classList.add('hidden');
  document.getElementById('btn-dialogic-stop').classList.remove('hidden');
  document.getElementById('dialogic-conversation').classList.remove('hidden');
  clearDialogicTranscript();
}

export async function startDialogicClassroom() {
  if (session.running) {
    return;
  }
  session.running = true;
  session.history = [];

  openDialogicPanel();

  updateDialogicStatus(__('dialogicStarting'));
  speak(__('dialogicWelcome'));
  addDialogicEntry('ai', __('dialogicWelcomeEntry'));

  updateDialogicStatus(__('dialogicAskTopic'));
  document.getElementById('dialogic-voice-status').textContent = __('dialogicSpeakToChoose');

  const subject = await new Promise((resolve) => {
    listenForSpeech((text) => {
      resolve(text || __('defaultSubject'));
    }, 15000);
  });

  session.subject = subject || __('defaultSubject');
  addDialogicEntry('student', session.subject);
  updateDialogicStatus(__('session.subjectLabel', session.subject));
  speak(__('dialogicLetsStart', session.subject));

  await runDialogicLoop();
}

export function stopDialogicClassroom() {
  session.running = false;
  stopSpeechRecognition();
  updateDialogicStatus(__('dialogicSessionStopped'));
  document.getElementById('btn-dialogic-start').classList.remove('hidden');
  document.getElementById('btn-dialogic-stop').classList.add('hidden');
  document.getElementById('dialogic-voice-status').textContent = __('sessionEnded');
  speak(__('dialogicEnd'));
}

export function triggerDialogicAnswer() {
  if (!session.running) {
    return;
  }
  updateDialogicStatus(__('dialogicListening'));
  document.getElementById('dialogic-voice-status').textContent = __('dialogicSpeakNow');
  listenForSpeech(async (text) => {
    if (text && text.trim()) {
      await processStudentAnswer(text);
    }
  }, 20000);
}

