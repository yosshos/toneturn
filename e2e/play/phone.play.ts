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
  // the ready screen of an improvisation take is one screen, its Ready in view (played run 2026-12-23: 178-287 px too long)
  let over = 0;
  const poll = setInterval(() => void page.evaluate(() => (document.querySelector('.impro') && document.querySelector('[data-take-phase="ready"] :is([data-brief-ready], [data-drill-play])') ? document.documentElement.scrollHeight - innerHeight : 0)).then((x) => (over = Math.max(over, x))).catch(() => {}), 400);
  const stop = await run.drive({ takes: 1, ms: 5 * 60_000 });
  clearInterval(poll);
  if (over > 0) run.fault(`the ready screen is ${over} px longer than the phone`);
  if (stop.why !== 'takes') run.fault(`the take did not come (${stop.why})`);
  await run.finish();
});
