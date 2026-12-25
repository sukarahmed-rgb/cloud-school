// @ts-check
// The interactive story round of the games.
import { callGeminiAPI } from './ai-utils.js';
import { ctx } from './ai-tutor-context.js';

/** The prompt for the first section, or for the next one after a choice. */
function storyPrompt(choiceIndex) {
  if (choiceIndex === null) {
    return "اصنع قصة تعليمية تفاعلية قصيرة مشوقة وملهمة باللغة العربية الفصحى لطلاب مكفوفين عن مغامرة في النظام الشمسي لتعلم الكواكب. أنهِ المقطع الأول بـ 3 خيارات لمواصلة المغامرة. أخرج النتيجة بصيغة JSON فقط بدون علامات markdown، وتحتوي الهيكل التالي: { 'story': 'نص المقطع المثير والمبسط وعلاقته بالمقرر الدراسي', 'options': ['خيار المغامرة الأول المثير كجملة قصيرة', 'خيار المغامرة الثاني المثير كجملة قصيرة', 'خيار المغامرة الثالث المثير كجملة قصيرة'] }";
  }
  return `استكمالاً للقصة السابقة المروية، اختار الطالب الخيار رقم ${choiceIndex + 1}. تابع تفاصيل المغامرة في الفضاء وعلمهم معلومات جديدة ومفيدة، ثم أنهِ المقطع مجدداً بـ 3 خيارات جديدة لمتابعة القصة ومواصلة التحدي. أخرج النتيجة بصيغة JSON فقط بنفس التنسيق: { 'story': 'نص المقطع المثير والمبسط وعلاقته بالمقرر الدراسي', 'options': ['خيار 1', 'خيار 2', 'خيار 3'] }`;
}

/** One button per story choice. */
function renderStoryOptions(parsed, storyOptions) {
    parsed.options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.className =
        'p-5 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xl rounded-xl transition duration-150 text-right w-full large-touch-target border-2 border-current focus-ring btn-interactive';
      btn.textContent = `${idx + 1}) ${opt}`;
      btn.setAttribute('aria-label', ctx.__('storyOptionLabel', idx + 1, opt));
      btn.addEventListener('click', () => {
        ctx.playSuccess3D();
        startAiStoryRound(idx);
      });
      storyOptions.appendChild(btn);
    });
}

/** The instruction that shapes the story JSON. */
function storySystemPrompt() {
  return ctx.getPrompt(
    ctx.getCurrentLang(),
    'أنت مصمم قصص تفاعلية وتعليمية ملهمة ومختص في صياغة ملفات JSON نقية ومبسطة.',
    'You are a designer of inspiring interactive educational stories and an expert in formulating clean and simplified JSON files.',
  );
}

/** Show the story panel, hiding the true/false options. */
function openStoryPanel() {
  const questionText = document.getElementById('game-question');
  const binaryOptions = document.getElementById('game-binary-options');
  const storyOptions = document.getElementById('game-story-options');
  binaryOptions.classList.add('hidden');
  storyOptions.classList.remove('hidden');
  storyOptions.innerHTML = '';
  return { questionText, storyOptions };
}

export async function startAiStoryRound(choiceIndex = null) {
  if (!ctx) {
    return;
  }
  const { questionText, storyOptions } = openStoryPanel();

  ctx.showLoading('game-question', ctx.__('loadingStory'));
  ctx.speak(ctx.__('storyGenerating'));
  const prompt = storyPrompt(choiceIndex);

  try {
    const jsonText = await callGeminiAPI(prompt, storySystemPrompt());
    const parsed = JSON.parse(jsonText.replace(/```json|```/g, '').trim());

    questionText.textContent = parsed.story;
    ctx.speak(parsed.story);

    renderStoryOptions(parsed, storyOptions);

    setTimeout(ctx.setupAccessibleVoices, 200);
  } catch (error) {
    console.error('Storyteller Error:', error);
    questionText.textContent = ctx.__('storyError');
    ctx.speak(ctx.__('storyError'));
  }
}

