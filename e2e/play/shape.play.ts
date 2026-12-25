import { test } from '@playwright/test';
import { jazzLearner, open, openStep } from './kit';

// The line rules on the screen. "First ii-V-I" is an 8-bar step with the singing-line rule and the novelty check.
//   arpeggio: chord tones on every beat, which the line rule names (the result and the "Why?" sheet).
//   again: a singing line (clean), then the very same line again, which the novelty check names.
const STEP = 'k-istage-18';

test('shape: chord tones on every beat', async ({ page }) => {
  const run = await open(page, 'shape-arpeggio');
  await jazzLearner(page);
  await openStep(page, 'k-istage', STEP);
  const stop = await run.drive({ takes: 1, ms: 4 * 60_000, plan: () => ({ how: 'clean', arpeggio: true }) });
  if (stop.why !== 'takes') run.fault(`the take did not come (${stop.why})`);
  await page.waitForTimeout(800);
  await run.shot('result');
  await page.locator('[data-why="1"]').first().click({ timeout: 8000 }).then(() => page.waitForTimeout(800), () => run.fault('no Why? button'));
  await run.shot('why');
  await run.finish();
});

test('shape: the same line again', async ({ page }) => {
  const run = await open(page, 'shape-again');
  await jazzLearner(page);
  // (one key's cell: the takes stay in C, so the same line is the same line)
  await openStep(page, 'k-istage', STEP, 'C');
  for (const n of [1, 2]) {
    const stop = await run.drive({ takes: 1, ms: 4 * 60_000, plan: () => ({ how: 'clean', line: 7 }) });
    if (stop.why !== 'takes') run.fault(`take ${n} did not come (${stop.why})`);
    await page.waitForTimeout(800);
    await run.shot(`result${n}`);
  }
  await page.locator('[data-why="1"]').first().click({ timeout: 8000 }).then(() => page.waitForTimeout(800), () => run.fault('no Why? button'));
  await run.shot('why');
  await run.finish();
});
