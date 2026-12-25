// @ts-check
// Asking the moderator for the next question, and the closing summary.
import { __ } from './i18n.js';
import { speak } from './speech.js';
import { callGeminiAPI } from './ai-utils.js';
import { waitForSpeechEnd } from './speech-recognition.js';
import { session, STUDENT_NAMES, STUDY_GROUP_SYSTEM_PROMPT } from './study-group-state.js';
import { updateStudyGroupStatus, addStudyGroupEntry } from './study-group-ui.js';

export async function runStudyGroupTurn() {
  if (!session.running) {
    return;
  }
  const currentName = STUDENT_NAMES[session.currentStudent % 3];
  const historyText = session.history.map((h) => `${h.role}: ${h.content}`).join('\n');

  let prompt;
  if (session.history.length === 0) {
    prompt = `الموضوع: "${session.topic}". اطرح سؤالاً افتتاحياً للطالب ${currentName} لبدء النقاش.`;
  } else {
    prompt = `الموضوع: "${session.topic}"
تاريخ الجلسة:
${historyText}

الآن دور ${currentName}. وجّه السؤال له.`;
  }

  updateStudyGroupStatus(__('studyGroupTurn', currentName));

  try {
    const result = await callGeminiAPI(prompt, STUDY_GROUP_SYSTEM_PROMPT);
    const parsed = parseStudyGroupResponse(result);

    const questionText = parsed.question || `ماذا تعرف عن ${session.topic}؟`;
    addStudyGroupEntry('ai', `(${parsed.nextSpeaker || currentName}) ${questionText}`);
    speak(__('studyGroupQuestionFor', parsed.nextSpeaker || currentName, questionText));

    await waitForSpeechEnd(2000);

    updateStudyGroupStatus(__('studyGroupSpeakAs', parsed.nextSpeaker || currentName));
    document.getElementById('study-group-voice-status').textContent = __(
      'studyGroupPressSpeak',
      parsed.nextSpeaker || currentName,
    );
  } catch (e) {
    const questionText = `ماذا تعرف عن ${session.topic}؟`;
    addStudyGroupEntry('ai', `(${currentName}) ${questionText}`);
    speak(__('studyGroupQuestionFor', currentName, questionText));

    updateStudyGroupStatus(__('studyGroupSpeakAs', currentName));
    document.getElementById('study-group-voice-status').textContent = __(
      'studyGroupPressSpeak',
      currentName,
    );
  }
}

export function parseStudyGroupResponse(text) {
  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
  } catch (e) {}
  return {
    feedback: '',
    nextSpeaker: STUDENT_NAMES[session.currentStudent % 3],
    question: text,
    type: 'discussion',
  };
}

export async function wrapUpStudyGroup() {
  if (!session.running) {
    return;
  }
  session.running = false;

  const summaryPrompt = `لخّص جلسة المذاكرة الجماعية حول "${session.topic}".
الحوار:
${session.history.map((h) => `${h.role}: ${h.content}`).join('\n')}

قدّم ملخصاً تعليمياً من 3 جمل.`;

  try {
    const summary = await callGeminiAPI(summaryPrompt, 'أنت معلم خبير');
    speak(__('studyGroupSummary', summary));
    addStudyGroupEntry('ai', __('studyGroupSessionSummary', summary));
  } catch (e) {
    speak(__('studyGroupThankYou'));
  }

  updateStudyGroupStatus(__('studyGroupSessionEnded'));
  document.getElementById('btn-study-group-start').classList.remove('hidden');
  document.getElementById('btn-study-group-stop').classList.add('hidden');
  document.getElementById('study-group-voice-status').textContent = __('sessionEnded');
}
