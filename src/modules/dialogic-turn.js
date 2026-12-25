// @ts-check
// The dialogic turns: parse the reply, ask, evaluate, and wrap up.
import { __ } from './i18n.js';
import { speak } from './speech.js';
import { callGeminiAPI } from './ai-utils.js';
import { listenForSpeech, waitForSpeechEnd } from './speech-recognition.js';
import { session, DIALOGIC_SYSTEM_PROMPT } from './dialogic-state.js';
import { updateDialogicStatus, addDialogicEntry } from './dialogic-ui.js';

export function parseDialogicResponse(text) {
  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
  } catch (e) {}
  return {
    assessment: 'جيد',
    explanation: '',
    question: text,
    type: 'open',
  };
}

/** Listen for the student's answer, with one retry when it was silent. */
function listenForAnswer() {
  listenForSpeech(async (studentAnswer) => {
    if (!session.running) {
      return;
    }
    if (!studentAnswer || studentAnswer.trim() === '') {
      speak(__('dialogicRetry'));
      updateDialogicStatus(__('dialogicRetryStatus'));
      listenForSpeech(async (retry) => {
        if (retry && retry.trim()) {
          await processStudentAnswer(retry);
        } else {
          await processStudentAnswer(__('dialogicNoAnswer'));
        }
      }, 15000);
      return;
    }
    await processStudentAnswer(studentAnswer);
  }, 30000);
}

export async function askDialogicQuestion(parsed) {
  if (!session.running) {
    return;
  }
  const questionText = parsed.question || parsed.explanation || 'ماذا تعرف عن هذا الموضوع؟';
  addDialogicEntry('ai', questionText);
  speak(questionText);

  updateDialogicStatus(__('dialogicListen'));
  document.getElementById('dialogic-voice-status').textContent = __('dialogicTeacherSpeaking');
  await waitForSpeechEnd(2000);

  updateDialogicStatus(__('dialogicListen'));
  document.getElementById('dialogic-voice-status').textContent = __('dialogicSpeakToAnswer');

  listenForAnswer();
}

/** The prompt that asks for the next question, with the dialogue so far. */
function answerPrompt() {
  const historyText = session.history
    .map((h) => (h.role === 'ai' ? `المدرس: ${h.content}` : `الطالب: ${h.content}`))
    .join('\n');
  return `الموضوع: "${session.subject}"
تاريخ الحوار:
${historyText}

الآن، قيّم آخر إجابة للطالب واطرح السؤال التالي حسب مستواه.`;
}

export async function processStudentAnswer(answer) {
  if (!session.running) {
    return;
  }
  addDialogicEntry('student', answer);
  updateDialogicStatus(__('dialogicEvaluating'));
  speak(__('dialogicThinking'));

  session.history.push({ role: 'student', content: answer });

  const prompt = answerPrompt();

  try {
    const result = await callGeminiAPI(prompt, DIALOGIC_SYSTEM_PROMPT);
    const parsed = parseDialogicResponse(result);
    session.history.push({ role: 'ai', content: parsed.question || parsed.explanation });

    if (session.history.length >= 12) {
      await wrapUpDialogicSession();
      return;
    }
    await askDialogicQuestion(parsed);
  } catch (e) {
    speak(__('dialogicConnectionError'));
    await askDialogicQuestion({
      assessment: 'جيد',
      explanation: __('dialogicNextQuestion'),
      question: `أخبرني المزيد عن ${session.subject}. ماذا تعلمت عنه؟`,
      type: 'open',
    });
  }
}

export async function wrapUpDialogicSession() {
  if (!session.running) {
    return;
  }
  session.running = false;

  const summaryPrompt = `الطالب درس موضوع "${session.subject}" في جلسة حوارية. 
الحوار كاملاً:
${session.history.map((h) => `${h.role}: ${h.content}`).join('\n')}

قدّم ملخصاً تقييمياً من سطرين: مستوى الفهم، نقاط القوة، نقاط الضعف، ونصيحة للطالب.`;

  try {
    const summary = await callGeminiAPI(summaryPrompt, 'أنت معلم خبير');
    speak(__('dialogicSummary', summary));
    addDialogicEntry('ai', __('dialogicSessionEval', summary));
  } catch (e) {
    speak(__('dialogicThankYou'));
  }

  updateDialogicStatus(__('dialogicSessionEnded'));
  document.getElementById('btn-dialogic-start').classList.remove('hidden');
  document.getElementById('btn-dialogic-stop').classList.add('hidden');
  document.getElementById('dialogic-voice-status').textContent = __('dialogicSessionComplete');
}

export async function runDialogicLoop() {
  if (!session.running) {
    return;
  }
  const firstPrompt = `الموضوع: "${session.subject}". اطرح أول سؤال تعليمي للطالب.`;
  try {
    const result = await callGeminiAPI(firstPrompt, DIALOGIC_SYSTEM_PROMPT);
    const parsed = parseDialogicResponse(result);
    if (!parsed) {
      throw new Error('Failed to parse');
    }
    await askDialogicQuestion(parsed);
  } catch (e) {
    await askDialogicQuestion({
      assessment: 'جيد',
      explanation: 'لنبدأ بسؤال بسيط.',
      question: `ماذا تعرف عن ${session.subject}؟`,
      type: 'open',
    });
  }
}
