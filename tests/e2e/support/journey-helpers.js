// Shared helpers for the learning-journey e2e tests.
export async function enter(page, role = 'student', id = 'journey-a') {
  await page.evaluate(
    ({ role, id }) =>
      window.enterApp({
        serverId: id,
        name: 'Synthetic',
        contact: `${id}@example.invalid`,
        role,
        serverAuth: false,
      }),
    { role, id },
  );
}
export async function seed(page) {
  await page.evaluate(async () => {
    const { localData } = await import('/src/modules/app-state.js');
    localData.books = [
      {
        id: 'lesson',
        title: 'درس تجريبي',
        subject: 'دراسات اجتماعية تجريبية',
        unitTitle: 'فهم المكان',
        lessonTitle: 'وصف الطريق',
        content: 'نص تجريبي غير رسمي.\nحدد نقطة البداية.\nرتب خطوات الطريق.',
        audio: '',
        publicationStatus: 'published',
      },
    ];
    localData.assignments = [
      {
        id: 'task',
        title: 'واجب تجريبي',
        lessonId: 'lesson',
        type: 'text',
        question: 'صف طريقا مألوفا',
        subject: 'دراسات اجتماعية تجريبية',
        unitTitle: 'فهم المكان',
        lessonTitle: 'وصف الطريق',
      },
    ];
    (await import('/src/modules/learning-journey.js')).renderLearningJourney();
  });
}
