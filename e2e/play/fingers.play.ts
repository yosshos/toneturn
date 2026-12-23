import { test } from '@playwright/test';
import { jazzLearner, open, openStep } from './kit';

// Five takes of a finger exercise, the third with one wrong note.
test('fingers: five takes, one miss', async ({ page }) => {
  const run = await open(page, 'fingers');
  await jazzLearner(page);
  await openStep(page, 'fingers', 'fingers-1');
  const stop = await run.drive({ takes: 5, ms: 7 * 60_000, plan: (k) => ({ how: k === 3 ? 'slip' : 'clean' }) });
  if (stop.why !== 'takes') run.fault(`five takes did not come (${stop.why})`);
  await run.finish();
});
