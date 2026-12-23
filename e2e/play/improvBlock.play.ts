import { test } from '@playwright/test';
import { goTo, jazzLearner, open, replan } from './kit';

// A workout of one improvisation block: it opens its own take (no list of stages to choose from), plays for its minutes and
// the workout closes.
test("the workout's improvisation block starts its own take", async ({ page }) => {
  const run = await open(page, 'improvBlock');
  await jazzLearner(page);
  await goTo(page, '#/home');
  await page.locator('.wk-start').first().click({ timeout: 90_000 });
  await page.waitForTimeout(1200);
  await replan(page, [{ id: 'improv-1', target: { kind: 'improv', mode: 'improv' }, minutes: 2 }]);
  const stop = await run.drive({ ms: 9 * 60_000 });
  await page.waitForTimeout(1200);
  await run.shot('closing');
  if (!run.rows.length) run.fault('the improvisation block started no take');
  run.checkWorkout(stop);
  await run.finish();
});
