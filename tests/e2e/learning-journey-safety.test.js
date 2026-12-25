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

test('reconnected offline answer updates visible delivery state and removes only its draft', async ({
  page,
}) => {
  await enter(page);
  await seed(page);
  const result = await page.evaluate(async () => {
    const s = await import('/src/modules/app-state.js');
    const q = await import('/src/modules/offline-sync.js');
    const j = await import('/src/modules/journey-state.js');
    const data = {
      quizId: 'task',
      quizTitle: 'واجب تجريبي',
      studentAnswer: 'answer',
      syncStatus: 'pending',
    };
    j.saveAnswerDraft('task', 'answer');
    await q.queueOfflineSave('submissions', data);
    s.localData.submissions = [data];
    await q.syncOfflineData(async () => ({
      id: 'server-answer',
      quizId: 'task',
      quizTitle: 'واجب تجريبي',
      studentAnswer: 'answer',
    }));
    (await import('/src/modules/learning-journey.js')).renderLearningJourney();
    return {
      status: s.localData.submissions[0].syncStatus,
      draft: j.readJourney().drafts.task,
      left: (await q.getPendingSaves()).length,
    };
  });
  expect(result).toEqual({ status: 'sent', draft: undefined, left: 0 });
  await expect(page.locator('#journey-results')).toContainText('تم التسليم، بانتظار التصحيح');
});

test('new lesson reader and teacher fields pass selected automated accessibility rules', async ({
  page,
}) => {
  await enter(page);
  await seed(page);
  await page.getByRole('button', { name: 'ابدأ الدرس', exact: true }).click();
  let result = await new AxeBuilder({ page })
    .include('#learning-journey')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(result.violations).toEqual([]);
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page
    .locator('#learning-journey')
    .screenshot({ path: '/downloads/cloud-school-journey/lesson-mobile.png' });
  await enter(page, 'teacher', 'teacher-a');
  await expect(page.locator('[data-content-fields]').first()).toBeVisible();
  result = await new AxeBuilder({ page })
    .include('[data-content-fields]')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(result.violations).toEqual([]);
});

test('hostile lesson text is literal and unsafe media URLs do not produce active elements', async ({
  page,
}) => {
  await enter(page);
  await seed(page);
  await page.evaluate(async () => {
    const { localData } = await import('/src/modules/app-state.js');
    const payload = '<img src=x onerror="window.contentExecuted=true">';
    localData.books[0].title = payload;
    localData.books[0].content = payload;
    localData.books[0].audio = 'javascript:window.contentExecuted=true';
    (await import('/src/modules/learning-journey.js')).renderLearningJourney();
    (await import('/src/modules/learning-journey.js')).openLesson('lesson');
  });
  await expect(page.locator('#journey-reader')).toContainText('<img src=x');
  expect(
    await page
      .locator('#journey-reader img, #journey-reader script, #journey-reader audio')
      .count(),
  ).toBe(0);
  expect(await page.evaluate(() => window.contentExecuted)).toBeUndefined();
});
