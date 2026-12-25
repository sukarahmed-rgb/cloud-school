// @ts-check
import { __ } from '../i18n.js';
import { speak } from '../speech.js';
import { playSuccess3D, playFail3D } from '../spatial-audio.js';
import { state, getAgeLevelDifficulty, clearGameTimer, endGame } from './game-state.js';
import { callGeminiAPI } from '../ai-utils.js';
import { aiSystemPrompt, parseRoundJson, showAiError } from './ai-round.js';
import { clearStoryOptions, renderOptionButtons } from './option-list.js';

const SYSTEM_PROMPT_AR = 'أنت معلم تربوي محترف متخصص في إنشاء اختبارات الفهم السمعي للطلاب المكفوفين. أخرج JSON نظيف فقط.';
const SYSTEM_PROMPT_EN = 'You are a professional educational teacher specializing in creating listening comprehension tests for blind students. Output clean JSON only.';

function getListeningLevelText() {
  const d = getAgeLevelDifficulty();
  if (d <= 1) {
    return 'للأطفال في المرحلة الابتدائية. استخدم لغة بسيطة جداً وقصة قصيرة ممتعة عن الحيوانات أو الطبيعة.';
  }
  if (d <= 2) {
    return 'للمرحلة المتوسطة. استخدم فقرة علمية أو تاريخية متوسطة المستوى.';
  }
  if (d <= 3) {
    return 'للمرحلة الثانوية. استخدم مقالة أدبية أو علمية معمقة.';
  }
  return 'للمرحلة الجامعية. استخدم نص أكاديمي متقدم في العلوم أو الفلسفة أو التكنولوجيا.';
}

function listeningPrompt() {
  return `أنشئ فقرة تعليمية قصيرة (3-5 أسطر) مناسبة ${getListeningLevelText()} ثم أنشئ 3 أسئلة اختيار من متعدد عن الفقرة، لكل سؤال 3 خيارات وخيار واحد صحيح. أخرج النتيجة بصيغة JSON فقط بدون markdown: { "passage": "نص الفقرة", "questions": [{ "q": "السؤال", "options": ["خيار1", "خيار2", "خيار3"], "correct": 0 }] }`;
}

async function startListeningRound() {
  clearStoryOptions();
  document.getElementById('game-question').textContent = __('gameListeningLoading');
  speak(__('gameListeningLoading'));

  try {
    const jsonText = await callGeminiAPI(
      listeningPrompt(),
      aiSystemPrompt(SYSTEM_PROMPT_AR, SYSTEM_PROMPT_EN),
    );
    showListeningPassage(parseRoundJson(jsonText));
  } catch (e) {
    showAiError('Listening quiz', e);
  }
}

function showListeningPassage(parsed) {
  document.getElementById('game-question').textContent = parsed.passage;
  speak(`${__('gameListeningPassage')}: ${parsed.passage}`);
  state.currentAIGameData = { questions: parsed.questions, currentQ: 0 };
  setTimeout(function () {
    speak(__('gameListeningNowQuestions'));
    setTimeout(showListeningQuestion, 1500);
  }, 3000);
}

function showListeningQuestion() {
  if (
    !state.currentAIGameData ||
    state.currentAIGameData.currentQ >= state.currentAIGameData.questions.length
  ) {
    speak(__('gameListeningComplete', state.currentGameScore));
    endGame();
    return;
  }
  const qData = state.currentAIGameData.questions[state.currentAIGameData.currentQ];
  document.getElementById('game-question').textContent = qData.q;
  speak(qData.q);
  renderOptionButtons(qData.options, 'indigo', answerListeningQuestion);
}

function answerListeningQuestion(selectedIdx) {
  const qData = state.currentAIGameData.questions[state.currentAIGameData.currentQ];
  if (selectedIdx === qData.correct) {
    state.currentGameScore += 15;
    document.getElementById('game-score').textContent = String(state.currentGameScore);
    playSuccess3D();
    speak(`${__('gameCorrect')}! +15`);
  } else {
    playFail3D();
    speak(`${__('gameWrong')}. ${__('gameCorrectAnswer')}: ${qData.options[qData.correct]}`);
  }
  state.currentAIGameData.currentQ++;
  setTimeout(showListeningQuestion, 1500);
}

export function initListeningQuiz() {
  state.activeGameType = 'listening-quiz';
  state.currentGameScore = 0;

  document.getElementById('active-game-panel').classList.remove('hidden');
  document.getElementById('game-score').textContent = '0';
  document.getElementById('game-title').textContent = __('gameListeningQuiz');
  document.getElementById('game-timer-wrapper').classList.add('hidden');
  document.getElementById('game-binary-options').classList.add('hidden');
  document.getElementById('game-story-options').classList.remove('hidden');

  const inputArea = document.getElementById('game-input-area');
  if (inputArea) {
    inputArea.classList.add('hidden');
  }

  clearGameTimer();
  startListeningRound();
  document.getElementById('active-game-panel').scrollIntoView({ behavior: 'smooth' });
}
