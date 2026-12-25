import { test } from '@playwright/test';
import { goTo, jazzLearner, open, replan, savedBlocks } from './kit';

// A workout running over midnight (reviewer 3, 2026-12-25: the page went blank around midnight and stayed blank after a reload). The
// page's clock is moved, its rate is real: it starts at 23:58, a block changes before 00:00 and one after it; then two reloads, the
// first with the workout unfinished. The page is never blank, and no error is thrown.
test('a workout over midnight, then a reload', async ({ page }) => {
  const run = await open(page, 'midnight');
  await page.addInitScript(() => {
    if (location.protocol === 'about:') return;
    const K = 'play.clockShift';
    let shift = Number(sessionStorage.getItem(K) ?? NaN);
    if (!Number.isFinite(shift)) {
      const at = new Date();
      at.setHours(23, 58, 0, 0);
      shift = at.getTime() - Date.now();
      sessionStorage.setItem(K, String(shift));
    }
    const Real = Date;
    const now = Real.now.bind(Real);
    class Moved extends Real {
      constructor(...a: unknown[]) {
        super(...((a.length ? a : [now() + shift]) as []));
      }
      static now() {
        return now() + shift;
      }
    }
    (window as unknown as { Date: unknown }).Date = Moved;
  });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`${e.message}\n${(e.stack ?? '').split('\n').slice(1, 6).join('\n')}`));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 400)));
  const look = async (when: string) => {
    await page.waitForTimeout(1500);
    const s = await page.evaluate(() => ({ at: new Date().toLocaleTimeString('en-GB'), text: document.body.innerText.trim().length, main: (document.querySelector('main') as HTMLElement | null)?.innerText.trim().length ?? 0, hash: location.hash }));
    run.log(`${when}: ${s.at} ${s.hash}, ${s.text} characters on the page, ${s.main} in its main part`);
    await run.shot(when.replace(/\W+/g, '-'));
    if (s.main < 40) run.fault(`${when}: the page is blank`);
  };
  // a reload builds the whole app again (many seconds from the dev server): the page has a minute to come, and it says how long it took
  const reload = async (when: string) => {
    const t = Date.now();
    await page.reload();
    const came = await page.waitForFunction(() => (document.querySelector('main') as HTMLElement | null)?.innerText.trim().length! > 40, null, { timeout: 60_000 }).then(() => true, () => false);
    run.log(`${when}: ${came ? `the page came after ${((Date.now() - t) / 1000).toFixed(1)} s` : 'nothing after 60 s'}`);
    await look(when);
  };
  await jazzLearner(page, { minutes: 15 });
  await goTo(page, '#/home');
  await page.locator('.wk-start').first().waitFor({ timeout: 90_000 });
  await page.locator('.wk-start').first().click();
  await page.waitForTimeout(1200);
  // the app's own plan, its first blocks a minute long: the block changes before midnight and again after it
  const plan = await savedBlocks(page);
  await replan(page, plan.map((b, i) => ({ ...b, minutes: i < 2 ? 1 : 4 })));
  await look('started');
  await run.drive({ plan: () => ({ how: 'clean' }), ms: 230_000 });
  await look('after midnight');
  await reload('reloaded');
  await reload('reloaded again');
  await goTo(page, '#/home');
  await look('today');
  await page.locator('.wk-start, [data-wk-continue]').first().click({ timeout: 5000 }).catch(() => {});
  await look('continued');
  for (const e of [...new Set(errors)]) run.log(`error: ${e}`);
  if (errors.length) run.fault(`${errors.length} errors on the page`);
  await run.finish();
});
