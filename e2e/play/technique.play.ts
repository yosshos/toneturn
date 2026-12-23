import { test } from '@playwright/test';
import { blockLine, goTo, jazzLearner, open, replan, savedBlocks } from './kit';

// The workout's technique block alone, its plan cut to the first exercise so that it is played out in minutes: the block goes on
// to the planner's own reserve, exercise after exercise, never back, and ends when none is left.
test('the technique block goes on to other exercises', async ({ page }) => {
  const run = await open(page, 'technique');
  await jazzLearner(page);
  await goTo(page, '#/home');
  await page.locator('.wk-start').first().click({ timeout: 90_000 });
  await page.waitForTimeout(1200);
  const tech = (await savedBlocks(page)).find((b) => b.target.axis === 'technique');
  if (!tech) throw new Error('the plan has no technique block');
  run.log(`the app's block: ${blockLine(tech)} · reserve ${JSON.stringify(tech.target.reserve)}`);
  await replan(page, [{ ...tech, target: { ...tech.target, cells: (tech.target.cells as string[]).slice(0, 1) }, minutes: Number(process.env.PLAY_TECH_MIN ?? 9) }]);
  const stop = await run.drive({ ms: 14 * 60_000 });
  await run.shot('end');
  const order = run.rows.map((r) => r.title || r.item).filter((x, i, a) => x !== a[i - 1]);
  run.log(`exercises in order: ${order.join(' → ')}`);
  if (new Set(run.rows.map((r) => r.item.split(':').slice(0, 2).join(':'))).size < 2) run.fault('the block never left its one planned exercise');
  run.checkWorkout(stop);
  await run.finish();
});
