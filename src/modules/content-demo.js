// @ts-check
// The demo-content buttons shown only when there is no server session.
import { localData } from './app-state.js';
import { saveLocalData } from './local-data.js';
import { addPilotHistory } from './pilot-history.js';
import { btn } from './content-dom.js';

export function addDemoButtons(section, session, rerender) {
  if (session.serverAuth) {
    return;
  }
  btn('أضف درسي التاريخ التجريبيين كمسودة خاصة', section, () => {
    if (addPilotHistory(localData)) {
      saveLocalData();
      rerender();
    }
  });
  btn('أضف مثالا تجريبيا للدراسات الاجتماعية', section, () => {
    addSocialDemo(rerender);
  });
}

/** The social studies example lesson and its task. */
function addSocialDemo(rerender) {
  if (localData.books.some((b) => b.id === 'social-demo-lesson')) {
    return;
  }
  localData.books.push({
    id: 'social-demo-lesson',
    title: 'المكان من حولنا (مثال تجريبي)',
    subject: 'دراسات اجتماعية تجريبية',
    unitTitle: 'فهم المكان',
    lessonTitle: 'وصف الطريق',
    content:
      'هذا مثال لا يتبع صفا أو منهجا رسميا.\nعند وصف طريق نستخدم نقطة بداية وعلامة واضحة وترتيب الخطوات.\nتدرب بوصف طريق قصير داخل مكان مألوف، ولا تجرب طريقا خارجيا دون مساعدة مناسبة.',
    audio: '',
    publicationStatus: 'published',
  });
  localData.assignments.push({
    id: 'social-demo-task',
    lessonId: 'social-demo-lesson',
    title: 'صف طريقا مألوفا (تجريبي)',
    type: 'text',
    question: 'اكتب وصفا قصيرا لطريق داخل مكان مألوف، مع نقطة بداية وعلامة واضحة.',
    subject: 'دراسات اجتماعية تجريبية',
    unitTitle: 'فهم المكان',
    lessonTitle: 'وصف الطريق',
    publicationStatus: 'published',
  });
  saveLocalData();
  rerender();
}
