import { test } from '@playwright/test';
import { blockLine, freeGB, goTo, jazzLearner, open, preparedPiece, replan, savedBlocks } from './kit';

// The daily workout, from Start to its real closing screen: every block of the app's own plan played as it comes. The run
// always holds repertoire, technique, improvisation and by ear: on a day whose plan has no by-ear block, one takes the place
// of the smallest other block. Most takes are clean; every sixth has one wrong note, as a real session has.
const MUST = ['repertoire', 'technique', 'improv', 'byear'];
test('daily workout to its closing screen', async ({ page }) => {
  const run = await open(page, 'workout');
  await jazzLearner(page, { minutes: Number(process.env.PLAY_MINUTES ?? 15), piece: preparedPiece });
  await goTo(page, '#/home');
  await page.locator('.wk-start').first().waitFor({ timeout: 90_000 });
  await page.waitForTimeout(1500);
  await run.shot('today');
  run.log(`Today open: page ${await run.heap()} MB, ${freeGB()} GB free`);
  await page.locator('.wk-start').first().click();
  await page.waitForTimeout(1200);
  const plan = await savedBlocks(page);
  run.log(`the app's plan:\n    ${plan.map(blockLine).join('\n    ')}`);
  const area = (b: (typeof plan)[number]) => String(b.target.axis ?? b.target.mode ?? b.target.kind);
  if (!plan.some((b) => area(b) === 'byear')) {
    const spare = [...plan].filter((b) => !MUST.includes(area(b))).sort((a, b) => a.minutes - b.minutes)[0];
    const ear = { id: 'da-byear', target: { kind: 'topic', topic: 'intervals-all', level: 1, axis: 'byear' }, minutes: 2 };
    const blocks = spare ? plan.map((b) => (b === spare ? ear : b)) : [...plan, ear];
    await replan(page, blocks);
    run.log(`played with a by-ear block${spare ? ` in the place of ${spare.id}` : ''}: ${blocks.map((b) => `${b.id} ${b.minutes}`).join(', ')}`);
  }
  for (const m of MUST) if (!(await savedBlocks(page)).some((b) => area(b) === m)) run.script.push(`the workout has no ${m} block today`);
  const stop = await run.drive({ plan: (k) => (k % 6 === 0 ? { how: 'slip' } : { how: 'clean' }), ms: 40 * 60_000 });
  await page.waitForTimeout(1500);
  run.log(`closing screen: ${(await run.in('look')).text}`);
  await run.shot('closing');
  run.checkWorkout(stop);
  await run.finish();
});
