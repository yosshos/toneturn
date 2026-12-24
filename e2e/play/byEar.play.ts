import { test } from '@playwright/test';
import { goTo, jazzLearner, open, preparedPiece, replan } from './kit';

// The workout's by-ear block alone: free takes, then takes with the click whose answers fall right on the call's end (2026-12-24:
// "No input arrived", engine/drills/callAnswer.ts), to its time-up and the hand-over.
test('by-ear block: answers on the beat are heard', async ({ page }) => {
  const run = await open(page, 'byEar');
  await jazzLearner(page, { minutes: 15, piece: preparedPiece });
  await goTo(page, '#/home');
  await page.locator('.wk-start').first().waitFor({ timeout: 90_000 });
  await page.locator('.wk-start').first().click();
  await page.waitForTimeout(1200);
  await replan(page, [{ id: 'da-byear', target: { kind: 'family', family: 'k-ear', axis: 'byear' }, minutes: 4 }]);
  const stop = await run.drive({ plan: () => ({ how: 'clean' }), ms: 10 * 60_000 });
  run.log(`stopped: ${stop.why}`);
  await run.finish();
});
