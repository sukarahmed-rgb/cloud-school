// @ts-check
import { blobToBase64 } from './helpers.js';
import { transcribeAudio } from './gemini-client.js';
import { speak } from './speech.js';
import { __ } from './i18n.js';

/** @type {MediaRecorder|null} */
export let mediaRecorder = null;
/** @type {Blob[]} */
export let audioChunks = [];
/** @type {boolean} */
export let isRecording = false;

/** Stop all audio tracks from the media recorder */
export function stopAudioTracks() {
  if (mediaRecorder && mediaRecorder.stream) {
    mediaRecorder.stream.getTracks().forEach(function (t) {
      t.stop();
    });
  }
}

/** Stop the recorder and release the microphone. */
function stopRecording(micBtn) {
  if (mediaRecorder && mediaRecorder.state !== 'inactive') {
    mediaRecorder.stop();
  }
  stopAudioTracks();
  isRecording = false;
  if (micBtn) {
    micBtn.classList.remove('bg-red-600', 'animate-pulse');
  }
  speak(__('micStop'));
}

/** Put the transcript where the student is working. */
function applyTranscript(text) {
  if (!text?.trim()) {
    return;
  }
  const ans = document.getElementById('assignment-student-answer');
  if (ans) {
    const ansInput = /** @type {HTMLInputElement} */ (ans);
    ansInput.value += (ansInput.value ? ' ' : '') + text.trim();
  }
  const aiQ = document.getElementById('ai-tutor-query');
  const tutorPanel = document.getElementById('student-sub-ai-tutor');
  if (aiQ && tutorPanel && !tutorPanel.classList.contains('hidden')) {
    /** @type {HTMLInputElement} */ (aiQ).value = text.trim();
  }
  speak(__('micCaptureOk'));
}

/** Transcribe the finished recording into the answer field. */
async function finishRecording() {
  const blob = new Blob(audioChunks, { type: mediaRecorder.mimeType });
  audioChunks = [];
  try {
    const base64 = await blobToBase64(blob);
    applyTranscript(await transcribeAudio(base64, mediaRecorder.mimeType));
  } catch (e) {
    speak(__('micError'));
  }
  stopAudioTracks();
}

/** Ask for the microphone and start recording. */
function startRecording(micBtn) {
  if (!navigator.mediaDevices?.getUserMedia) {
    speak(__('micUnsupported'));
    return;
  }
  navigator.mediaDevices
    .getUserMedia({ audio: true })
    .then(function (stream) {
      mediaRecorder = new MediaRecorder(stream);
      audioChunks = [];
      mediaRecorder.ondataavailable = function (e) {
        if (e.data.size > 0) {
          audioChunks.push(e.data);
        }
      };
      mediaRecorder.onstop = finishRecording;
      mediaRecorder.start();
      isRecording = true;
      if (micBtn) {
        micBtn.classList.add('bg-red-600', 'animate-pulse');
      }
      speak(__('micStart'));
    })
    .catch(function () {
      speak(__('micPermission'));
    });
}

/** Toggle audio recording on/off */
export function toggleAudioRecording() {
  const micBtn = document.getElementById('btn-mic-input');
  if (isRecording) {
    stopRecording(micBtn);
  } else {
    startRecording(micBtn);
  }
}
