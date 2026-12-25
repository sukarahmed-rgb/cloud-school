// @ts-check
import { __ } from '../i18n.js';
import { speak } from '../speech.js';
import { playSuccess3D, playFail3D } from '../spatial-audio.js';
import { callGeminiAPI } from '../ai-utils.js';
import { state, getAgeLevelDifficulty, clearGameTimer, endGame } from './game-state.js';
import { aiSystemPrompt, parseRoundJson, showAiError } from './ai-round.js';
import { clearStoryOptions, renderOptionButtons } from './option-list.js';

const SYSTEM_PROMPT_AR = 'أنت مستكشف جغرافي ومعلم تربوي متخصص في تعليم الجغرافيا للمكفوفين بطريقة مشوقة وتفاعلية. أخرج JSON نظيف فقط.';
const SYSTEM_PROMPT_EN = 'You are a geographic explorer and educator specializing in teaching geography to blind students in an engaging interactive way. Output clean JSON only.';

function getGeographyLevelText() {
  const d = getAgeLevelDifficulty();
  if (d <= 1) {
    return 'للأطفال في الابتدائية. اسأل عن القارات والمحيطات والعواصم الشهيرة والمعالم البسيطة.';
  }
  if (d <= 2) {
    return 'للمرحلة المتوسطة. اسأل عن المناخ والتضاريس والموارد الطبيعية والحدود الجغرافية.';
  }
  if (d <= 3) {
    return 'للمرحلة الثانوية. اسأل عن الجيوبوليتيك والتوزيع السكاني والظواهر الطبيعية المعقدة.';
  }
  return 'للمرحلة الجامعية. اسأل عن الجغرافيا الاقتصادية والجيوستراتيجية وتحليل الخرائط الديموغرافية.';
}

function geographyPrompt() {
  return `أنشئ رحلة استكشافية جغرافية صوتية تفاعلية مناسبة ${getGeographyLevelText()} صمم مغامرة يستكشف فيها الطالب منطقة من العالم. اصنع 4 أسئلة متسلسلة، كل سؤال يكشف معلومة جديدة عن المنطقة. لكل سؤال 3 خيارات وخيار واحد صحيح. أخرج النتيجة بصيغة JSON فقط بدون markdown: { "region": "اسم المنطقة", "intro": "مقدمة مشوقة عن الرحلة", "questions": [{ "q": "السؤال", "info": "معلومة تعليمية عن المنطقة", "options": ["خيار1", "خيار2", "خيار3"], "correct": 0 }] }`;
}

function showTrip(parsed) {
  document.getElementById('game-question').textContent = `🌍 ${parsed.region}\n\n${parsed.intro}`;
  speak(`${__('gameGeographyWelcome')} ${parsed.region}! ${parsed.intro}`);
  state.currentAIGameData = { questions: parsed.questions, currentQ: 0 };
  setTimeout(function () {
    speak(__('gameGeographyStart'));
    setTimeout(showGeographyQuestion, 1500);
  }, 3000);
}

async function startGeographyRound() {
  clearStoryOptions();
  document.getElementById('game-question').textContent = __('gameGeographyLoading');
  speak(__('gameGeographyLoading'));

  try {
    const jsonText = await callGeminiAPI(
      geographyPrompt(),
      aiSystemPrompt(SYSTEM_PROMPT_AR, SYSTEM_PROMPT_EN),
    );
    showTrip(parseRoundJson(jsonText));
  } catch (e) {
    showAiError('Geography explorer', e);
  }
}

/** Say the question's fact, then show the question and its options. */
function askGeographyQuestion(qData) {
  if (qData.info) {
    speak(qData.info);
  }
  setTimeout(function () {
    document.getElementById('game-question').textContent = qData.q;
    speak(qData.q);
    renderOptionButtons(qData.options, 'emerald', answerGeographyQuestion);
  }, 2000);
}

function showGeographyQuestion() {
  if (
    !state.currentAIGameData ||
    state.currentAIGameData.currentQ >= state.currentAIGameData.questions.length
  ) {
    speak(__('gameGeographyComplete', state.currentGameScore));
    endGame();
    return;
  }
  askGeographyQuestion(state.currentAIGameData.questions[state.currentAIGameData.currentQ]);
}

function answerGeographyQuestion(selectedIdx) {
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
  setTimeout(showGeographyQuestion, 1500);
}

export function initGeographyExplorer() {
  state.activeGameType = 'geography-explorer';
  state.currentGameScore = 0;

  document.getElementById('active-game-panel').classList.remove('hidden');
  document.getElementById('game-score').textContent = '0';
  document.getElementById('game-title').textContent = __('gameGeography');
  document.getElementById('game-timer-wrapper').classList.add('hidden');
  document.getElementById('game-binary-options').classList.add('hidden');
  document.getElementById('game-story-options').classList.remove('hidden');

  const inputArea = document.getElementById('game-input-area');
  if (inputArea) {
    inputArea.classList.add('hidden');
  }

  clearGameTimer();
  startGeographyRound();
  document.getElementById('active-game-panel').scrollIntoView({ behavior: 'smooth' });
}
