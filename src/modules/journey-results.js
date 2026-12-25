// @ts-check
// The submitted answers and their grading state.
import { localData } from './app-state.js';
import { saveAnswerDraft } from './journey-state.js';
import { hasConfirmedGrade } from './analytics.js';
import { node, button } from './journey-dom.js';

export function renderResults(section, launchAssignment) {
  const results = node('div', '', section);
  results.id = 'journey-results';
  node('h3', 'التسليم وملاحظات المدرس', results).className = 'text-xl font-bold my-3';
  if (!localData.submissions.length) {node('p', 'لا توجد إجابات مسلمة بعد.', results);}
  for (const sub of localData.submissions.slice(0, 8)) {
    const article = node('article', '', results);
    article.className = 'p-3 my-2 border rounded';
    node('h4', sub.quizTitle || 'واجب', article);
    const status = hasConfirmedGrade(sub)
      ? `الدرجة المؤكدة: ${sub.initialScore}%`
      : sub.syncStatus === 'failed'
        ? 'لم يتم التسليم. احتفظ بإجابتك وحاول مجددا.'
        : sub.syncStatus === 'pending'
          ? 'محفوظة على الجهاز، تنتظر الإرسال. ليست مسلمة بعد.'
          : 'تم التسليم، بانتظار التصحيح.';
    node('p', status, article);
    if (hasConfirmedGrade(sub) && sub.graderFeedback) {
      node('p', `ملاحظات المدرس: ${sub.graderFeedback}`, article);
    }
    if (sub.syncStatus === 'failed') {
      button('راجع الإجابة وحاول مرة أخرى', article, () => {
        saveAnswerDraft(sub.quizId, sub.studentAnswer);
        launchAssignment(sub.quizId);
      });
    }
  }
}
