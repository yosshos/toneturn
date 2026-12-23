// Coordinator 2026-12-22 (the piece coach at 1280 × 800 with the side menu away): the music keeps ONE size and place before,
// during and after a take of a passage — the rows that come back when a take ends never push into it, no system is ever cut,
// the box always stands on a whole system. Every animation frame is sampled from the ready screen, through the count-in and
// the take, past its end. Owner 2026-12-22: the side menu is away on the way. SHOT_DIR: a folder for the screenshots.
import { expect, test } from '@playwright/test';
import { preparePieces, seedLearner, stubMidi } from './pieceScreenKit';

const SHOT = process.env.SHOT_DIR;
type S = { t: number; w: number; h: number; top: number; bh: number; off: number; cut: number; menu: boolean; phase: string };

for (const [lang, w, h] of [['he', 1280, 800], ['en', 1180, 820]] as const)
  test(`piece coach ${w}x${h} ${lang}: one size before, during and after a take`, async ({ page }) => {
    test.setTimeout(300_000);
    await page.setViewportSize({ width: w, height: h });
    await stubMidi(page);
    await seedLearner(page, lang);
    const [id] = await preparePieces(page, lang, ['minuet-g-anh114']);
    await page.goto(`/?lang=${lang}#/repertoire/score/${encodeURIComponent(id)}`);
    await page.reload();
    await page.locator('[data-piece-practice], [data-sf-start]').first().waitFor({ timeout: 90_000 });
    if (!(await page.locator('[data-piece-practice]').count())) await page.locator('[data-sf-start]').first().click();
    await expect(page.locator('[data-piece-practice]')).toBeVisible({ timeout: 60_000 });
    await page.locator('[data-drill-play]').first().waitFor({ timeout: 60_000 });
    await page.waitForTimeout(1500);
    if (SHOT) await page.screenshot({ path: `${SHOT}/piece-ready-${w}-${lang}.png` });
    await page.evaluate(() => {
      const out: S[] = [];
      (window as unknown as { __s: S[] }).__s = out;
      const t0 = performance.now();
      type S = { t: number; w: number; h: number; top: number; bh: number; off: number; cut: number; menu: boolean; phase: string };
      const f = () => {
        const box = document.querySelector<HTMLElement>('.score-view[data-score]');
        const svg = box?.querySelector('.score-inner > div > svg');
        if (box && svg) {
          const b = box.getBoundingClientRect();
          const s = svg.getBoundingClientRect();
          const tops = [...new Set([...svg.querySelectorAll('.vf-stave')].map((g) => { const r = [...g.children].map((c) => c.getBoundingClientRect()).filter((r) => r.width > 20 && r.height < 4); return r.length ? `${Math.round(r[0].top)}|${Math.round(Math.max(...r.slice(0, 5).map((x) => x.bottom)))}` : ''; }).filter(Boolean))].map((x) => x.split('|').map(Number)).sort((x, y) => x[0] - y[0]);
          let cut = 0;
          for (let i = 0; i + 1 < tops.length; i += 2) { const a = tops[i][0]; const z = tops[i + 1][1]; if (!(a >= b.top - 2 && z <= b.bottom + 2) && z > b.top + 2 && a < b.bottom - 2) cut++; }
          const nav = document.querySelector('[data-side-nav]');
          out.push({ t: Math.round(performance.now() - t0), w: Math.round(s.width), h: Math.round(s.height), top: Math.round(b.top), bh: Math.round(b.height), off: Math.round(box.scrollTop), cut, menu: !!nav && getComputedStyle(nav).visibility === 'visible', phase: document.querySelector('.drill-take')?.getAttribute('data-take-phase') ?? '-' });
        }
        requestAnimationFrame(f);
      };
      requestAnimationFrame(f);
    });
    await page.waitForTimeout(600);
    await page.locator('[data-drill-play]').first().click();
    await page.waitForTimeout(3000);
    if (SHOT) await page.screenshot({ path: `${SHOT}/piece-take-${w}-${lang}.png` });
    // the take runs to its own end (nothing played), and the rows are back
    await page.locator('.drill-take[data-take-phase="ready"]').waitFor({ timeout: 90_000 });
    await page.waitForTimeout(2500);
    if (SHOT) await page.screenshot({ path: `${SHOT}/piece-after-${w}-${lang}.png` });
    const s = await page.evaluate(() => (window as unknown as { __s: S[] }).__s);
    const runs: S[] = s.filter((x, i) => !i || x.w !== s[i - 1].w || x.h !== s[i - 1].h || x.top !== s[i - 1].top || x.bh !== s[i - 1].bh || x.phase !== s[i - 1].phase);
    console.log(`ONE|${w}|${s.length}|${JSON.stringify(runs)}`);
    expect(new Set(s.map((x) => x.phase)).size, 'ready, the count-in, the take').toBeGreaterThan(1);
    expect([...new Set(s.map((x) => x.w))], 'one drawn size').toHaveLength(1);
    expect([...new Set(s.map((x) => x.top))], 'one place').toHaveLength(1);
    expect([...new Set(s.map((x) => x.bh))], 'one box').toHaveLength(1);
    // (a glide to the next system passes over it: a cut may only be seen while the scroll moves)
    const still = s.filter((x, i) => i > 2 && x.off === s[i - 1].off && x.off === s[i - 3].off);
    expect(still.filter((x) => x.cut).length, 'no half system at rest').toBe(0);
    expect(s.some((x) => x.menu), 'the side menu stays away on the take screen').toBe(false);
  });

test('a key session 1280x800: the music keeps its place from take to take, one size per item, the menu away all the way', async ({ page }) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => ((window as unknown as { __fakeTake?: string }).__fakeTake = 'clean'));
  await stubMidi(page);
  await seedLearner(page, 'en');
  await page.goto('about:blank');
  await page.goto('/?unlock=all&lang=en#/drills');
  await page.locator('[data-practice-view="key"]').click({ timeout: 90_000 });
  await page.locator('.bk-tile').first().click();
  await page.locator('[data-key-session]').first().click({ timeout: 90_000 });
  await page.locator('[data-coach-start], [data-sf-start]').first().click({ timeout: 60_000 });
  await page.locator('.score-view[data-score] svg').first().waitFor({ timeout: 60_000 });
  await page.evaluate(() => {
    const out: K[] = [];
    type K = { t: number; w: number; top: number; menu: boolean; item: string };
    (window as unknown as { __k: K[] }).__k = out;
    const t0 = performance.now();
    const f = () => {
      const box = document.querySelector<HTMLElement>('.score-view[data-score]');
      const svg = box?.querySelector('.score-inner > div > svg');
      const run = document.querySelector('.coach-run');
      const nav = document.querySelector('[data-side-nav]');
      if (box && svg && run) out.push({ t: Math.round(performance.now() - t0), w: Math.round(svg.getBoundingClientRect().width), top: Math.round(box.getBoundingClientRect().top), menu: !!nav && getComputedStyle(nav).visibility === 'visible', item: run.getAttribute('data-coach-shown') ?? run.getAttribute('data-drill') ?? '' });
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
  await page.waitForTimeout(75_000);
  type K = { t: number; w: number; top: number; menu: boolean; item: string };
  const k = await page.evaluate(() => (window as unknown as { __k: K[] }).__k);
  const items = [...new Set(k.map((x) => x.item))];
  expect(items.length, 'several items played').toBeGreaterThan(2);
  expect(k.some((x) => x.menu)).toBe(false);
  for (const it of items) {
    const mine = k.filter((x) => x.item === it);
    // (a new item is drawn, then fitted: from then on it never changes)
    const set = mine.filter((x) => x.t > mine[0].t + 1200);
    expect([...new Set(set.map((x) => x.w))].length, `${it}: one size`).toBeLessThanOrEqual(1);
    // (each item's lines stand in the middle of the room: items differ in height, so the place is one per item, not one for all)
    expect([...new Set(set.map((x) => x.top))].length, `${it}: one place`).toBeLessThanOrEqual(1);
  }
});
