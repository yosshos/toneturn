import { test } from '@playwright/test';
import { goTo, jazzLearner, open, replan } from './kit';

// One exercise as today's session ("Practice this" on an exercise in its key: a workout block of one item), climbed with clean
// takes past its target to where the run leaves it: up by small steps, never back. (The endless climb over the target is the
// teacher's timed one-key homework only: tests/coachAssign.test.ts.)
test('one exercise climbed to its ceiling', async ({ page }) => {
  const run = await open(page, 'climb');
  await jazzLearner(page);
  await goTo(page, '#/home');
  await page.locator('.wk-start').first().click({ timeout: 90_000 });
  await page.waitForTimeout(1200);
  await replan(page, [{ id: 'item-1', target: { kind: 'item', id: process.env.PLAY_ITEM ?? 'scales:scale:0:R:o1' }, minutes: Number(process.env.PLAY_CLIMB_MIN ?? 7) }]);
  await run.drive({ ms: 11 * 60_000 });
  const t = run.rows.filter((r) => r.kind === 'timed');
  run.log(`climb: ${t.map((r, i) => `${i && r.item === t[i - 1].item ? '' : `[${r.title}] `}${r.bpm}`).join(' → ')}`);
  let best = 0;
  for (const [i, r] of t.entries()) {
    const same = i > 0 && r.item === t[i - 1].item && r.dense === t[i - 1].dense;
    if (!same) best = 0;
    if (same && t[i - 1].verdict && r.bpm < best) run.fault(`the climb went back: ${t[i - 1].bpm} clean, then ${r.bpm}`);
    if (r.verdict) best = Math.max(best, r.bpm);
  }
  await run.finish();
});
