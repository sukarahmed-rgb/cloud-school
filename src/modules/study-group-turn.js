// @ts-check
// Asking the moderator for the next question, and the closing summary.
import { __ } from './i18n.js';
import { speak } from './speech.js';
import { callGeminiAPI } from './ai-utils.js';
import { waitForSpeechEnd } from './speech-recognition.js';
import { session, STUDENT_NAMES, STUDY_GROUP_SYSTEM_PROMPT } from './study-group-state.js';
import { updateStudyGroupStatus, addStudyGroupEntry } from './study-group-ui.js';

/** The prompt for this turn: an opening question, or the next one in context. */
function turnPrompt(currentName) {
  if (session.history.length === 0) {
    return `الموضوع: "${session.topic}". اطرح سؤالاً افتتاحياً للطالب ${currentName} لبدء النقاش.`;
  }
  const historyText = session.history.map((h) => `${h.role}: ${h.content}`).join('\n');
  return `الموضوع: "${session.topic}"
تاريخ الجلسة:
${historyText}

الآن دور ${currentName}. وجّه السؤال له.`;
}

/** Hand the turn to the named student. */
function askStudent(name, questionText) {
  addStudyGroupEntry('ai', `(${name}) ${questionText}`);
  speak(__('studyGroupQuestionFor', name, questionText));
  updateStudyGroupStatus(__('studyGroupSpeakAs', name));
  document.getElementById('study-group-voice-status').textContent = __(
    'studyGroupPressSpeak',
    name,
  );
}

export async function runStudyGroupTurn() {
  if (!session.running) {
    return;
  }
  const currentName = STUDENT_NAMES[session.currentStudent % 3];
  updateStudyGroupStatus(__('studyGroupTurn', currentName));
  try {
    const result = await callGeminiAPI(turnPrompt(currentName), STUDY_GROUP_SYSTEM_PROMPT);
    const parsed = parseStudyGroupResponse(result);
    const speaker = parsed.nextSpeaker || currentName;
    const questionText = parsed.question || `ماذا تعرف عن ${session.topic}؟`;
    addStudyGroupEntry('ai', `(${speaker}) ${questionText}`);
    speak(__('studyGroupQuestionFor', speaker, questionText));
    await waitForSpeechEnd(2000);
    updateStudyGroupStatus(__('studyGroupSpeakAs', speaker));
    document.getElementById('study-group-voice-status').textContent = __(
      'studyGroupPressSpeak',
      speaker,
    );
  } catch (e) {
    askStudent(currentName, `ماذا تعرف عن ${session.topic}؟`);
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
