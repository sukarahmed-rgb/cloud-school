// @ts-check
// Reading the open quiz or essay question aloud, then handing back to listening.
import { speak } from './speech.js';
import { __ } from './i18n.js';
import { listenForSpeech } from './speech-recognition.js';
import { voiceExamActive, updateVoiceExamStatus } from './voice-exam-state.js';
import { startVoiceExamListening } from './voice-exam-listen.js';

/** The four option labels currently on screen. */
function readOptions() {
  const options = [];
  for (const letter of ['A', 'B', 'C', 'D']) {
    const span = document.querySelector(`#btn-opt-${letter} span`);
    if (span) {
      options.push(span.textContent);
    }
  }
  return options;
}

/** Read the question and its options, then listen for the answer. */
function readQuizQuestion(questionText) {
  speak(questionText.textContent);
  const options = readOptions();
  if (options.length === 0) {
    setTimeout(function () {
      startVoiceExamListening();
    }, 1500);
    return;
  }
  setTimeout(function () {
    speak(__('voiceExamOptions', options.join(' ، ')));
    setTimeout(function () {
      startVoiceExamListening();
    }, 2000);
  }, 1500);
}

/** Take the spoken essay answer into the answer field, then listen again. */
function readEssayPrompt() {
  speak(__('voiceExamEssayPrompt'));
  setTimeout(function () {
    updateVoiceExamStatus(__('voiceExamListening'));
    listenForSpeech(function (essayText) {
      if (!voiceExamActive) {
        return;
      }
      if (essayText && essayText.trim()) {
        const ansField = /** @type {HTMLTextAreaElement|null} */ (
          document.getElementById('assignment-student-answer')
        );
        if (ansField) {
          ansField.value = essayText.trim();
        }
        speak(__('voiceExamEssayRecorded'));
      }
      setTimeout(function () {
        startVoiceExamListening();
      }, 1500);
    }, 30000);
  }, 1500);
}

export function readCurrentQuizAloud() {
  if (!voiceExamActive) {
    return;
  }
  const quizTitle = document.getElementById('active-quiz-title');
  const questionText = document.getElementById('quiz-question-text');
  const quizContainer = document.getElementById('quiz-question-container');
  const textSection = document.getElementById('quiz-text-input-section');

  if (quizTitle) {
    speak(quizTitle.textContent);
  }
  if (questionText && !quizContainer.classList.contains('hidden')) {
    readQuizQuestion(questionText);
  } else if (textSection && !textSection.classList.contains('hidden')) {
    readEssayPrompt();
  }
}
