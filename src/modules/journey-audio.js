// @ts-check
// The lesson recording, and where the student stopped listening.
import { getAccountStorageKey } from './app-state.js';
import { readJourney, markLesson } from './journey-state.js';
import { node } from './journey-dom.js';

/** Resume the saved position, and remember where the student stops. */
function wireAudioEvents(audio, label, owner, id) {
  audio.addEventListener('loadedmetadata', () => {
    if (getAccountStorageKey() !== owner) {
      return;
    }
    audio.currentTime = Math.min(readJourney().lessons[id]?.audioTime || 0, audio.duration || 0);
  });
  let lastAudioSave = 0;
  audio.addEventListener('timeupdate', () => {
    if (getAccountStorageKey() === owner && Date.now() - lastAudioSave > 2000) {
      markLesson(id, { audioTime: audio.currentTime });
      lastAudioSave = Date.now();
    }
  });
  audio.addEventListener('pause', () => {
    if (getAccountStorageKey() === owner) {
      markLesson(id, { audioTime: audio.currentTime });
    }
  });
  audio.addEventListener('error', () => {
    label.textContent = 'تعذر تشغيل التسجيل. يمكنك قراءة النص أو الاستماع إليه بالصوت الآلي.';
  });
}

/** Only an https recording is played. */
function audioSource(book) {
  try {
    const url = new URL(book.audio);
    if (url.protocol === 'https:') {
      return url.href;
    }
  } catch {
    /* no audio */
  }
  return undefined;
}

/** The lesson recording, remembering where the student listened to. */
export function addAudioPlayer(book, section, owner, id) {
  const audioUrl = audioSource(book);
  if (!audioUrl) {
    return;
  }
  const label = node('p', 'تسجيل الدرس. موضع الاستماع محفوظ على هذا الجهاز.', section);
  label.id = 'journey-audio-label';
  const audio = node('audio', '', section);
  audio.controls = true;
  audio.preload = 'none';
  audio.src = audioUrl;
  audio.setAttribute('aria-labelledby', label.id);
  wireAudioEvents(audio, label, owner, id);
}

