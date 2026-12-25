import { test } from '@playwright/test';
import { goTo, jazzLearner, open, replan } from './kit';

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
  await jazzLearner(page, { minutes: 15 });
  await goTo(page, '#/home');
  await page.locator('.wk-start').first().waitFor({ timeout: 90_000 });
  await page.locator('.wk-start').first().click();
  await page.waitForTimeout(1200);
  const cell = (id: string, root = 0) => ({ kind: 'rung', rung: id, group: 'major', cells: [`major:${root}:${id}`] });
  await replan(page, [
    { id: 'da-technique', target: { ...cell('scales-9'), axis: 'technique' }, minutes: 1 },
    { id: 'da-harmony', target: { ...cell('voicings-1'), axis: 'harmony' }, minutes: 1 },
    { id: 'da-improv', target: { ...cell('k-istage-1'), axis: 'improv' }, minutes: 2 },
    { id: 'da-reading', target: { kind: 'family', family: 'k-read', sight: true, axis: 'reading' }, minutes: 3 },
  ] as never);
  await look('started');
  await run.drive({ plan: () => ({ how: 'clean' }), ms: 230_000 });
  await look('after midnight');
  await page.reload();
  await page.waitForTimeout(4000);
  await look('reloaded');
  await goTo(page, '#/home');
  await look('today');
  await page.locator('.wk-start, [data-wk-continue]').first().click({ timeout: 5000 }).catch(() => {});
  await look('continued');
  for (const e of [...new Set(errors)]) run.log(`error: ${e}`);
  if (errors.length) run.fault(`${errors.length} errors on the page`);
  await run.finish();
});
