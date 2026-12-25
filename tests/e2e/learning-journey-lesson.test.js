import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '@playwright/test';
import { enter, seed } from './support/journey-helpers.js';

test.beforeEach(async ({ page }) => {
  await page.route('**/*', (route) =>
    new URL(route.request().url()).hostname === '127.0.0.1'
      ? route.continue()
      : route.fulfill({ status: 503, contentType: 'application/json', body: '{}' }),
  );
  await page.goto('/');
  await page.waitForFunction(() => typeof window.enterApp === 'function');
});

test('complete synthetic lesson journey resumes paragraph, restores answer draft and displays confirmed feedback', async ({
  page,
}) => {
  await enter(page);
  await seed(page);
  await page.getByRole('button', { name: 'ابدأ الدرس', exact: true }).click();
  await expect(page.locator('#journey-reader')).toContainText('جزء 1 من 3');
  await page
    .locator('#learning-journey')
    .screenshot({ path: '/downloads/cloud-school-journey/lesson-reader.png' });
  await page.getByRole('button', { name: 'الجزء التالي', exact: true }).click();
  await expect(page.locator('#journey-reader')).toContainText('جزء 2 من 3');
  await page.evaluate(async () => {
    (await import('/src/modules/learning-journey.js')).renderLearningJourney();
  });
  await page.getByRole('button', { name: 'أكمل الدرس', exact: true }).click();
  await expect(page.locator('#journey-reader')).toContainText('جزء 2 من 3');
  await page.getByRole('button', { name: 'أنهيت قراءة الدرس', exact: true }).click();
  await page.getByRole('button', { name: 'واجب: واجب تجريبي', exact: true }).click();
  await page.locator('#assignment-student-answer').fill('إجابة تجريبية محفوظة');
  await expect(page.locator('#answer-draft-status')).toContainText('لم تسلم');
  await page.evaluate(async () => {
    const q = await import('/src/modules/quizzes.js');
    q.startQuiz('task');
    q.clearQuizTimer();
  });
  await expect(page.locator('#assignment-student-answer')).toHaveValue('إجابة تجريبية محفوظة');
  await page.evaluate(async () => {
    const s = await import('/src/modules/app-state.js');
    s.localData.submissions = [
      {
        quizId: 'task',
        quizTitle: 'واجب تجريبي',
        initialScore: 80,
        status: 'graded',
        syncStatus: 'sent',
        graderFeedback: 'شرح واضح، أضف علامة مكانية.',
      },
    ];
    (await import('/src/modules/learning-journey.js')).renderLearningJourney();
  });
  await expect(page.locator('#journey-results')).toContainText('80%');
  await expect(page.locator('#journey-results')).toContainText('أضف علامة مكانية');
  await page
    .locator('#learning-journey')
    .screenshot({ path: '/downloads/cloud-school-journey/student-journey.png' });
});

test('account change clears active answer and prevents its timer submitting as the next user', async ({
  page,
}) => {
  await enter(page);
  await seed(page);
  await page.getByRole('button', { name: 'واجب: واجب تجريبي', exact: true }).click();
  await page.locator('#assignment-student-answer').fill('private A');
  await enter(page, 'student', 'journey-b');
  await expect(page.locator('#active-quiz-panel')).toBeHidden();
  expect(
    await page.evaluate(async () => {
      const q = await import('/src/modules/quizzes.js');
      q.submitQuizAnswer();
      return (await import('/src/modules/app-state.js')).localData.submissions.length;
    }),
  ).toBe(0);
});

test('teacher previews and saves a private organized draft, then explicitly publishes', async ({
  page,
}) => {
  await enter(page, 'teacher');
  const form = page.locator('form[data-action="teacher-quiz-form"]');
  await expect(form.locator('[name=publicationStatus]')).toHaveValue('draft');
  await form.locator('[name=subject]').fill('دراسات اجتماعية تجريبية');
  await form.locator('[name=unitTitle]').fill('فهم المكان');
  await form.locator('[name=lessonTitle]').fill('وصف الطريق');
  await page.locator('#teacher-quiz-title').fill('سؤال مسودة');
  await page.locator('#teacher-quiz-q').fill('أين نقطة البداية؟');
  for (const [id, text] of [
    ['a', 'المنزل'],
    ['b', 'الحقل'],
    ['c', 'الشارع'],
    ['d', 'المدرسة'],
  ]) {
    await page.locator(`#teacher-quiz-o${id}`).fill(text);
  }
  await form.getByRole('button', { name: 'معاينة قبل الحفظ' }).click();
  await expect(form).toContainText('معاينة خاصة بالمدرس');
  await form.locator('button[type=submit]').click();
  const article = page
    .locator('#content-studio article')
    .filter({ has: page.getByRole('heading', { name: 'واجب: سؤال مسودة', exact: true }) });
  await expect(article).toContainText('مسودة خاصة');
  await article.getByRole('button', { name: 'نشر للفصل', exact: true }).click();
  await expect(page.locator('#content-studio')).toContainText('منشور للفصل');
  await page
    .locator('#content-studio')
    .screenshot({ path: '/downloads/cloud-school-journey/teacher-studio.png' });
});
