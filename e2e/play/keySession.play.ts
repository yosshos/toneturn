import { test } from '@playwright/test';
import { FROZEN_MS, goTo, jazzLearner, open } from './kit';

// By key: Start on a cold browser, three times (each a new browser context): how long the page freezes on the way to the
// first take, and one take played.
for (const n of [1, 2, 3])
  test(`by key: cold start ${n}`, async ({ page }) => {
    const run = await open(page, `keySession-${n}`);
    await jazzLearner(page);
    await goTo(page, '#/drills');
    const t0 = Date.now();
    await page.locator('[data-practice-view="key"]').click({ timeout: 60_000 });
    await page.locator('[data-key-card="0"]').first().click({ timeout: 60_000 });
    // the learner presses the key's practice as soon as it is there, then Start
    await page.locator('[data-key-session]').click({ timeout: 90_000 });
    const t1 = Date.now();
    const from = (await run.in('look')).t;
    await page.locator('[data-coach-start]').first().waitFor({ timeout: 60_000 });
    const t2 = Date.now();
    await run.shot('entry');
    const press = (await run.in('look')).t;
    await page.locator('[data-coach-start]').first().click();
    await page.waitForFunction(() => !document.querySelector('[data-coach-start]'), null, { timeout: 60_000 });
    const t3 = Date.now();
    run.log(`the key's practice button ${t1 - t0} ms after Drills; its page ${t2 - t1} ms after the press; the take screen ${t3 - t2} ms after Start`);
    if (t3 - t2 > 2000) run.fault(`Start took ${t3 - t2} ms to open the take screen`);
    const { top } = await run.profile(() => run.drive({ takes: 1, ms: 4 * 60_000 }));
    const all = (await run.in('diary', from)).long;
    const big = all.filter((x) => x.ms > 500).map((x) => `${x.ms} ms at ${((x.t - press) / 1000).toFixed(1)} s from Start`);
    run.log(`from the press to the first take's end: ${big.length ? `freezes ${big.join('; ')}` : 'no freeze over 500 ms'}; long tasks in all ${all.reduce((a, x) => a + x.ms, 0)} ms`);
    if (big.length) run.log(`where the time went (with what each called):\n    ${top.join('\n    ')}`);
    for (const x of all) if (x.ms >= FROZEN_MS) run.fault(`the page stood still for ${(x.ms / 1000).toFixed(1)} s, ${((x.t - press) / 1000).toFixed(1)} s after Start`);
    await run.finish();
  });
