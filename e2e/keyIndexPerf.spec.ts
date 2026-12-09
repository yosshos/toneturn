import { test, type Page } from '@playwright/test';
import { boot, seed, shot } from './acceptance/kit';

// L-024 follow-up (2026-12-09): time to the first key card of Drills → By key (piano), on a fresh page with no idle time
// (cold), after the app sat idle (background build), the same session again, and after a reload (the saved index).
// A measurement, not a gate: run on its own (`npx playwright test e2e/keyIndexPerf.spec.ts --workers=1`), read the log.
test.describe.configure({ timeout: 420_000 });

async function openByKey(page: Page): Promise<number> {
  await page.locator('[data-practice-view="key"]').waitFor({ timeout: 60_000 });
  const t0 = Date.now();
  await page.locator('[data-practice-view="key"]').click();
  await page.locator('[data-key-card="0"]').waitFor({ timeout: 180_000 });
  return Date.now() - t0;
}

/** Whether the key index is saved on the device yet (read in the page; evaluate awaits the promise). */
const savedYet = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<boolean>((res) => {
        const r = indexedDB.open('toneturn-keyidx', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('kv');
        r.onerror = () => res(false);
        r.onsuccess = () => {
          const g = r.result.transaction('kv').objectStore('kv').get('keyIndex');
          g.onsuccess = () => (r.result.close(), res(!!g.result));
          g.onerror = () => (r.result.close(), res(false));
        };
      }),
  );

test('By key: time to the first key card, cold / idle / same session / reload', async ({ page }) => {
  await boot(page);
  await seed(page);
  // the dev server compiles the Drills modules on first request: load them once in another page so it isn't counted
  const warm = await page.context().newPage();
  await warm.goto('/#/drills');
  await warm.locator('[data-practice-view="key"]').waitFor({ timeout: 90_000 });
  await warm.close();
  await seed(page);
  // cold: straight into Drills on a fresh load
  await page.goto('/#/drills');
  const cold = await openByKey(page);
  // same session: leave and come back
  await page.evaluate(() => (location.hash = '#/home'));
  await page.waitForTimeout(1000);
  await page.evaluate(() => (location.hash = '#/drills'));
  const same = await openByKey(page);
  // reload (the save is written in idle time a moment after the build)
  await page.evaluate(() => (location.hash = '#/home'));
  const t1 = Date.now();
  while (!(await savedYet(page)) && Date.now() - t1 < 120_000) await page.waitForTimeout(500);
  const saveWait = Date.now() - t1;
  await page.reload();
  await page.waitForTimeout(1500);
  await page.evaluate(() => (location.hash = '#/drills'));
  const reload = await openByKey(page);
  // idle: a fresh learner (nothing saved) whose app sat on the home screen for 40 s first
  await seed(page);
  await page.goto('/');
  await page.waitForTimeout(40_000);
  await page.evaluate(() => (location.hash = '#/drills'));
  const idle = await openByKey(page);
  const line = `BYKEY cold=${cold}ms idle40s=${idle}ms same-session=${same}ms reload=${reload}ms (save written ${saveWait}ms after leaving)`;
  console.log(line);
  test.info().annotations.push({ type: 'perf', description: line });
});

for (const lang of ['en', 'he'] as const)
  test(`By key while it is being built: the progress bar (${lang}, 390)`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await boot(page);
    await seed(page, { lang });
    await page.goto('/#/drills');
    await page.locator('[data-practice-view="key"]').click({ timeout: 90_000 });
    const bar = page.locator('[data-keys-loading]');
    await bar.waitFor({ timeout: 30_000 });
    await page.waitForFunction(() => Number(document.querySelector('[data-keys-loading]')?.getAttribute('data-keys-pct') ?? 0) >= 20, null, { timeout: 120_000 });
    const path = await shot(page, `bykey-progress-${lang}-390`);
    console.log(`SHOT ${path} pct=${await bar.getAttribute('data-keys-pct')}`);
    await page.locator('[data-key-card="0"]').waitFor({ timeout: 180_000 });
  });
