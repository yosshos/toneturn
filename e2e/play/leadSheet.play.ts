import { test, type Page } from '@playwright/test';
import { goTo, jazzLearner, open } from './kit';

// Improvising over a standard with the band (played review 2026-12-24: bars 1-2 stood there while the band played 3-8): all along the
// take the bar being played and the next one are on the page, every line of the page is drawn, and nothing of it is cut off.
const TUNES = ['Autumn Leaves', 'Blue Bossa', 'Cherokee'];

async function openTune(page: Page, name: string) {
  await goTo(page, '#/arcade', undefined, '&unlock=all');
  await page.locator('[data-hub="repertoire"]').first().click();
  const field = page.locator('[data-rep-search]').first();
  await page.locator('[data-repertoire]').first().waitFor({ timeout: 30_000 });
  await page.waitForTimeout(600);
  // (a phone folds the search behind its button)
  if (!(await field.isVisible().catch(() => false))) await page.locator('[data-rep-find]').first().click();
  await field.fill(name);
  await page.waitForTimeout(500);
  await page.locator('[data-rep-key]:visible').filter({ hasText: name }).first().click();
  await page.locator('[data-rep-open]:visible').first().waitFor({ timeout: 20_000 });
  const full = page.locator('[data-rep-full]:visible').first();
  if (await full.isVisible().catch(() => false)) await full.click();
  const band = page.locator('[data-rep-open] button:visible').filter({ hasText: /with the band|עם הלהקה|עם להקה/ }).first();
  await band.click({ timeout: 20_000 }).catch(async () => {
    throw new Error(`no band on the page of ${name}: ${(await page.locator('[data-rep-open] button:visible').allInnerTexts()).join(' | ')}`);
  });
  await page.locator('[data-chart-improv]').first().waitFor({ timeout: 15_000 });
}

/** Two hands at the piano for as long as the sheet is up: a voicing on each bar's first beat, held, and a line that comes down to it. */
const twoHands = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as { __midiIn: { onmidimessage: null | ((e: { data: Uint8Array; timeStamp: number }) => void) } };
    const send = (d: number[]) => w.__midiIn.onmidimessage?.({ data: new Uint8Array(d), timeStamp: performance.now() });
    let bar = 0;
    let k = 0;
    const t = window.setInterval(() => {
      const live = document.querySelector<HTMLElement>('[data-tx-live]');
      if (!live) return window.clearInterval(t);
      const b = Number(live.dataset.txLive);
      if (b !== bar) {
        bar = b;
        for (const m of [53, 57, 60, 62]) (send([0x90, m + (b % 3), 60]), window.setTimeout(() => send([0x80, m + (b % 3), 0]), 700));
      }
      const m = 63 + ((k++ * 5) % 17);
      send([0x90, m, 80]);
      window.setTimeout(() => send([0x80, m, 0]), 110);
    }, 190);
  });

const look = (page: Page) =>
  page.evaluate(() => {
    const live = document.querySelector<HTMLElement>('[data-tx-live]');
    const sheet = document.querySelector<HTMLElement>('[data-tx-sheet]');
    const box = sheet?.querySelector<HTMLElement>('.score-view');
    if (!live || !sheet || !box) return null;
    const [from, to] = sheet.dataset.txSheet!.split('-').map(Number);
    const r = (sheet.querySelector('svg') ?? box).getBoundingClientRect();
    return { bar: Number(live.dataset.txLive), from, to, cut: box.scrollHeight - box.clientHeight > 12, lines: sheet.parentElement?.querySelector('.score-page')?.textContent ?? '', low: Math.round(r.bottom), high: innerHeight, gap: 0 };
  });

for (const tune of TUNES)
  test(`the lead sheet follows the band: ${tune}`, async ({ page }) => {
    const run = await open(page, `leadSheet-${tune.split(' ')[0].toLowerCase()}`);
    await jazzLearner(page);
    await openTune(page, tune);
    await page.locator('[data-chart-improv]').first().click();
    await page.locator('[data-tx-live]').first().waitFor({ timeout: 20_000 });
    if (tune === 'Cherokee') await twoHands(page);
    const seen = new Set<number>();
    const bad = new Set<string>();
    const until = Date.now() + 75_000;
    while (Date.now() < until) {
      const x = await look(page);
      if (!x) break;
      if (!seen.has(x.bar)) {
        seen.add(x.bar);
        run.log(`bar ${x.bar}: page ${x.from}-${x.to}${x.lines ? ` (${x.lines})` : ''}, foot ${x.low} of ${x.high}`);
        await page.waitForTimeout(250);
        if ([1, 4, 5, 8, 12].includes(x.bar)) await run.shot(`bar${x.bar}`);
      }
      if (x.bar < x.from || x.bar > x.to) bad.add(`bar ${x.bar} is played and the page has ${x.from}-${x.to}`);
      if (x.cut || x.lines) bad.add(`lines of the page are hidden (${x.lines || 'cut'})`);
      if (x.bar === x.to && x.bar < 32 && x.bar % 4 === 0) bad.add(`bar ${x.bar} is the page's last: the next chord is not there`);
      if (x.low > x.high + 4) bad.add(`the page ends under the screen (${x.low} of ${x.high})`);
      if (seen.size > 13) break;
      await page.waitForTimeout(200);
    }
    if (seen.size < 9) run.fault(`only ${seen.size} bars were seen`);
    for (const b of bad) run.fault(b);
    await run.finish();
  });

test("the lead sheet follows the take: the improvisation level test", async ({ page }) => {
  const run = await open(page, 'leadSheet-test');
  await jazzLearner(page);
  await goTo(page, '#/drills', undefined, '&unlock=all');
  await page.locator('[data-topic="improv"]').click({ timeout: 60_000 });
  await page.locator('[data-lt-improv-start]').first().click();
  for (let k = 0; k < 12 && !(await page.locator('[data-impro]').first().isVisible().catch(() => false)); k++) {
    await page.locator('[data-lt-sheet-start]:visible, [data-test-too-hard]:visible, [data-lat-skip]:visible').first().click({ timeout: 4000 }).catch(() => {});
    await page.waitForTimeout(600);
  }
  const skip = page.locator('[data-lat-skip]:visible').first();
  await skip.waitFor({ timeout: 5000 }).then(() => skip.click()).catch(() => {});
  await page.waitForTimeout(900);
  await run.shot('test-idle');
  run.log(`before the take: ${JSON.stringify(await look(page))}`);
  await page.locator('[data-brief-ready]:visible, [data-drill-play]:visible').first().click();
  const bad = new Set<string>();
  const seen = new Set<number>();
  const until = Date.now() + 40_000;
  while (Date.now() < until && seen.size < 9) {
    const x = await look(page);
    if (x && !seen.has(x.bar)) {
      seen.add(x.bar);
      run.log(`bar ${x.bar}: page ${x.from}-${x.to}${x.lines ? ` (${x.lines})` : ''}`);
      if ([1, 4, 5].includes(x.bar)) await run.shot(`test-bar${x.bar}`, { during: true });
    }
    if (x && (x.bar < x.from || x.bar > x.to || x.cut || x.lines)) bad.add(`bar ${x.bar}: page ${x.from}-${x.to} ${x.lines}`);
    await page.waitForTimeout(200);
  }
  for (const b of bad) run.fault(b);
  await run.finish();
});
