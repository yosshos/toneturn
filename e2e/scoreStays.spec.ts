// Played run 2026-12-23: Czerny Op. 599 No. 89, bars 1-8 on two lines, both in view: at bar 5 the sheet slid 297 px. While what is
// still to be played is in view nothing moves; a longer part still follows, a whole line at a time.
import { expect, test } from '@playwright/test';
import { askForBars, playPassage, preparePieces, seedLearner, stubMidi } from './pieceScreenKit';

const LANG = process.env.WIDE_LANG === 'he' ? 'he' : 'en';
const SHOT = process.env.SHOT_DIR;
test.use({ actionTimeout: 60_000, ...(process.env.E2E_BASE ? { baseURL: process.env.E2E_BASE } : {}), deviceScaleFactor: 1.4 });

for (const [w, h, from, to] of [[1371, 738, 0, 7], [1371, 738, 0, 31], [390, 844, 0, 7]] as const)
  test(`czerny-599-89 bars ${from + 1}-${to + 1} at ${w}x${h}`, async ({ page }) => {
    test.setTimeout(420_000);
    await page.setViewportSize({ width: w, height: h });
    await stubMidi(page);
    await seedLearner(page, LANG);
    const [id] = await preparePieces(page, LANG, ['czerny-599-89']);
    await askForBars(page, from, to);
    await page.goto(`/?lang=${LANG}#/repertoire/score/${encodeURIComponent(id)}`);
    await page.reload();
    await page.locator('[data-piece-practice], [data-sf-start]').first().waitFor({ timeout: 90_000 });
    if (!(await page.locator('[data-piece-practice]').count())) await page.locator('[data-sf-start]').first().click();
    await page.locator('[data-drill-play]').first().click({ timeout: 60_000 });
    await page.waitForFunction(() => { const c = document.querySelector<HTMLElement>('.score-cursor'); return !!c && c.style.display !== 'none' && !!c.style.left; }, null, { timeout: 60_000 });
    // every frame of the take: the box's scroll, and whether each bar from the cursor's to the part's last is in view
    await page.evaluate((to) => {
      const w = window as unknown as { __s: { top: number; rest: boolean; line: number }[]; __ev: number };
      w.__s = [];
      w.__ev = 0;
      const box = document.querySelector<HTMLElement>('.score-view[data-score]')!;
      box.addEventListener('scroll', () => { if (document.querySelector<HTMLElement>('.score-cursor')?.style.display !== 'none') w.__ev++; });
      const f = () => {
        const c = document.querySelector<HTMLElement>('.score-cursor');
        if (!c || c.style.display === 'none') return void (w.__s.length < 30 && requestAnimationFrame(f));
        const b = box.getBoundingClientRect();
        const cr = c.getBoundingClientRect();
        const bars = [...box.querySelectorAll<HTMLElement>('[data-score-bar]')].map((e) => ({ i: Number(e.dataset.scoreBar), r: e.getBoundingClientRect() }));
        const now = bars.find((x) => cr.top < x.r.bottom - 4 && cr.bottom > x.r.top + 4);
        const rest = !!now && bars.filter((x) => x.i >= now.i && x.i <= to).every((x) => x.r.top >= b.top - 6 && x.r.bottom <= b.bottom + 6);
        w.__s.push({ top: Math.round(box.scrollTop), rest, line: now ? now.i : -1 });
        requestAnimationFrame(f);
      };
      requestAnimationFrame(f);
    }, to);
    const mid = SHOT ? page.waitForTimeout(12_000).then(() => page.screenshot({ path: `${SHOT}/stays-${LANG}-${w}-${from + 1}-${to + 1}.png` })) : null;
    await playPassage(page, { id });
    await mid;
    const { s, ev } = await page.evaluate(() => ({ s: (window as unknown as { __s: { top: number; rest: boolean; line: number }[] }).__s, ev: (window as unknown as { __ev: number }).__ev }));
    const tops = s.map((x) => x.top).filter((x, i, a) => !i || x !== a[i - 1]);
    const lines = [...new Set(s.map((x) => x.line))];
    console.log(`STAYS|${w}x${h} ${from + 1}-${to + 1}|${s.length} frames|lines ${lines.join(' ')}|in view at the start ${s[0]?.rest}|scroll events ${ev}|from ${tops[0]} to ${tops.at(-1)}`);
    expect(s.length).toBeGreaterThan(100);
    if (s[0].rest) expect(ev, 'the whole part in view: no scroll event in the take').toBe(0);
    else expect(tops.at(-1)!, 'a longer part follows').toBeGreaterThan(tops[0]);
    // once everything left is in view the sheet stands still to the end
    const k = s.findIndex((x, i) => x.rest && s[Math.min(s.length - 1, i + 30)].top === x.top);
    if (k >= 0) expect(new Set(s.slice(k).map((x) => x.top)).size, 'still once the rest is in view').toBe(1);
    if (w > 1000 && to === 7) expect(s[0].rest, 'bars 1-8 are in view on a laptop').toBe(true);
  });
