import { test } from '@playwright/test';
import { goTo, jazzLearner, open, preparedPiece } from './kit';

// A phone in Hebrew: one piece take and one take of the workout.
test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
test('phone, Hebrew: one piece take', async ({ page }) => {
  const run = await open(page, 'phone-piece-he');
  const id = (await jazzLearner(page, { lang: 'he', piece: preparedPiece }))!;
  await goTo(page, `#/repertoire/score/${encodeURIComponent(id)}`, 'he');
  const stop = await run.drive({ takes: 1, ms: 4 * 60_000 });
  if (stop.why !== 'takes') run.fault(`the take did not come (${stop.why})`);
  await run.finish();
});
test('phone, Hebrew: one workout take', async ({ page }) => {
  const run = await open(page, 'phone-workout-he');
  await jazzLearner(page, { lang: 'he' });
  await goTo(page, '#/home', 'he');
  await page.locator('.wk-start').first().click({ timeout: 90_000 });
  const stop = await run.drive({ takes: 1, ms: 5 * 60_000 });
  if (stop.why !== 'takes') run.fault(`the take did not come (${stop.why})`);
  await run.finish();
});
