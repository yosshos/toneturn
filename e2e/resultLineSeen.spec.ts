// Owner 2026-12-23 (a played run of 0.262): "Passed." was on screen for 0.2 s, the next bars' line for 0.24 s. Played in real time
// on the stub keyboard, hands-free, the voice off: every line over the score is timed frame by frame, from its painting. On a slow
// machine too (SLOW=n: the processor n times slower). Czerny Op. 599 No. 89, bars 1–4: a clean take, one with mistakes, the next.
import { expect, test, type Page } from '@playwright/test';
import { askForBars, playPassage, preparePieces, seedLearner, stubMidi } from './pieceScreenKit';

const LANG = process.env.WIDE_LANG === 'he' ? 'he' : 'en';
const SLOW = Number(process.env.SLOW ?? 1);
const SHOT = process.env.SHOT_DIR;
test.use({ actionTimeout: 60_000 });

interface Line { text: string; from: number; to: number; marks: number; marksMs: number }
/** Every line of the toast: when it was first and last on screen (ms); the wrong notes marked in view with it, and for how long. */
const watchLines = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as { __lines: Line[] };
    type Line = { text: string; from: number; to: number; marks: number; marksMs: number };
    let was = 0;
    w.__lines = [];
    let cur: Line | null = null;
    const f = () => {
      const e = document.querySelector<HTMLElement>('[data-piece-result] [data-result-line], [data-res-on] [data-result-line]');
      const r = e?.getBoundingClientRect();
      const shown = !!e && !!r && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight && Number(getComputedStyle(e).opacity) > 0.5;
      const text = shown ? e!.innerText.trim() : '';
      const now = performance.now();
      if (text) {
        const box = document.querySelector('.score-view')?.getBoundingClientRect();
        const marks = [...document.querySelectorAll('.score-view [data-mark="wrong"], .score-view [data-mark="missed"]')].filter((x) => { const q = x.getBoundingClientRect(); return !!box && q.top >= box.top - 4 && q.bottom <= box.bottom + 4; }).length;
        if (!cur || cur.text !== text) w.__lines.push((cur = { text, from: now, to: now, marks, marksMs: 0 }));
        cur.to = now;
        cur.marks = Math.max(cur.marks, marks);
        if (marks) cur.marksMs += now - was;
      } else cur = null;
      was = now;
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
const lines = (page: Page): Promise<Line[]> => page.evaluate(() => (window as unknown as { __lines: Line[] }).__lines);

test(`czerny-599-89 bars 1-4: every line stays until it can be read (${LANG}, slow ${SLOW})`, async ({ page }) => {
  test.setTimeout(420_000);
  await page.setViewportSize({ width: 1280, height: 720 });
  await stubMidi(page);
  await seedLearner(page, LANG);
  const [id] = await preparePieces(page, LANG, ['czerny-599-89']);
  if (!process.env.OWN_BARS) await askForBars(page, 0, 3);
  await page.goto(`/?lang=${LANG}#/repertoire/score/${encodeURIComponent(id)}`);
  await page.reload();
  await page.locator('[data-piece-practice], [data-sf-start]').first().waitFor({ timeout: 90_000 });
  await watchLines(page);
  if (!(await page.locator('[data-piece-practice]').count())) await page.locator('[data-sf-start]').first().click();
  await page.locator('.score-view[data-score] svg').first().waitFor({ timeout: 60_000 });
  await page.waitForTimeout(500);
  if (SLOW > 1) await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: SLOW });
  const shot = (n: string) => (SHOT ? page.screenshot({ path: `${SHOT}/1-${LANG}-${n}.png` }) : null);
  const go = page.locator('[data-drill-play]').first();
  if (await go.isVisible().catch(() => false)) await go.click();
  const n: number[] = [];
  for (const [k, o] of ([['clean', {}], ['mistakes', { missEvery: 4 }], ['next', {}]] as const)) {
    await playPassage(page, { id, ...o });
    await page.locator('[data-piece-result="take"] [data-result-next]').waitFor({ timeout: 40_000 });
    await page.waitForTimeout(600);
    await shot(k);
    n.push((await lines(page)).length);
    // hands-free: the next take comes by itself
    await expect(page.locator('[data-piece-result="take"] [data-result-next]')).toHaveCount(0, { timeout: 60_000 });
  }
  const all = await lines(page);
  for (const l of all) console.log(`LINE|${LANG}|slow ${SLOW}|${((l.to - l.from) / 1000).toFixed(2)} s|at ${(l.from / 1000).toFixed(1)}|${l.marks} marked notes for ${(l.marksMs / 1000).toFixed(2)} s|${l.text}`);
  expect(n[2], 'a line after each take').toBeGreaterThanOrEqual(3);
  const marked = all.filter((l) => l.marks > 0);
  expect(marked.length, 'the marked notes of the take with mistakes').toBeGreaterThan(0);
  for (const l of marked) expect.soft(l.marksMs, `"${l.text}": its marked notes stay in view with it`).toBeGreaterThanOrEqual(2300);
  for (const l of all) expect.soft(l.to - l.from, `"${l.text}" could be read`).toBeGreaterThanOrEqual(2400);
});
