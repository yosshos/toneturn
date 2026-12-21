import { expect, test, type Page } from '@playwright/test';
import { midiSession } from './keySessionKit';
import { startLevel } from './drillLevels';

// Coordinator 2026-12-21 (staff part 4 review): every keyboard take is drawn by the shared staff (TakeStaff → ScoreView).
// The take fits one screen (owner principle) on the phones the owner names — 390×844, 375×667, 360×740 — for a one-hand
// scale, a two-hand scale and a four-voice drill, while it is taken and in its review: nothing to scroll, the system in
// view whole inside its box, the Play / review controls on screen.
const SHOT = process.env.SHOT_DIR ?? 'test-results/take-staff-fit';
test.describe.configure({ timeout: 180_000 });

type Fit = { doc: number; boxTop: number; boxBottom: number; sysTop: number; sysBottom: number; ctlBottom: number; vh: number; overlap: number };

async function fit(page: Page): Promise<Fit> {
  return page.evaluate(() => {
    const box = document.querySelector('.take-staff .score-view') as HTMLElement;
    const b = box.getBoundingClientRect();
    // the staves of the system at the box's top: the stave nearest the top and those of its system (one row of a grand
    // staff: the staves within one system's height under it)
    const staves = [...box.querySelectorAll('.vf-stave')].map((s) => s.getBoundingClientRect()).filter((r) => r.bottom > b.top + 2).sort((x, y) => x.top - y.top);
    const first = staves[0];
    const grand = !!document.querySelector('.take-staff[data-hands-together], .take-staff .score-view svg .vf-stave ~ .vf-stave');
    const sys = staves.filter((r) => r.top < first.top + (grand ? first.height * 3.2 : first.height * 0.5));
    // what the system draws outside its staves (stems, ledger lines, beams, fingering): its heads and stems
    const sTop = Math.min(...sys.map((r) => r.top));
    const sBottom = Math.max(...sys.map((r) => r.bottom));
    let top = sTop;
    let bottom = sBottom;
    // (a head or stem of this system: its middle within a staff gap's reach of the system's staves — no chaining on)
    for (const e of box.querySelectorAll('.vf-stavenote')) {
      const r = e.getBoundingClientRect();
      const mid = (r.top + r.bottom) / 2;
      if (mid < sTop - 30 || mid > sBottom + 30) continue;
      top = Math.min(top, r.top);
      bottom = Math.max(bottom, r.bottom);
    }
    const ctl = document.querySelector('[data-drill-play], [data-drill-again], .drill-take button') as HTMLElement | null;
    // the rows of the take's staff under the box (pager, legends) and the take's panel: each starts under the one above
    // (Clear marks is a pill floating on the score's bottom corner, as in the piece coach: not a row)
    const els = [...new Set([...(document.querySelector('.take-staff')?.children ?? []), document.querySelector('.take-staff')?.nextElementSibling, document.querySelector('.drill-take')])].filter((e): e is HTMLElement => !!e && getComputedStyle(e).position !== 'absolute' && !e.matches('.score-clear-row') && e.getBoundingClientRect().height > 0);
    const rows = els.map((e) => e.getBoundingClientRect());
    let overlap = 0;
    for (let i = 1; i < rows.length; i++) overlap = Math.max(overlap, rows[i - 1].bottom - rows[i].top);
    return { doc: document.scrollingElement!.scrollHeight - window.innerHeight, boxTop: b.top, boxBottom: b.bottom, sysTop: top, sysBottom: bottom, ctlBottom: ctl ? ctl.getBoundingClientRect().bottom : 0, vh: window.innerHeight, overlap };
  });
}

function fits(g: Fit, what: string) {
  console.log(what, JSON.stringify(g));
  expect(g.doc, `${what}: nothing to scroll`).toBeLessThanOrEqual(1);
  expect(g.sysTop, `${what}: the system's top in its box`).toBeGreaterThanOrEqual(g.boxTop - 1);
  expect(g.sysBottom, `${what}: the system's bottom in its box (not cut)`).toBeLessThanOrEqual(g.boxBottom + 1);
  expect(g.ctlBottom, `${what}: the take's control on screen`).toBeLessThanOrEqual(g.vh + 1);
  expect(g.overlap, `${what}: the rows under the staff never overlap`).toBeLessThanOrEqual(1);
}

const ITEMS = [
  { fam: 'scales', level: 'scales-1', what: 'one-hand-scale' },
  { fam: 'scales', level: 'scales-3', what: 'two-hand-scale' },
  { fam: 'arpeggios', level: 'arpeggios-29', what: 'four-voice' },
];

for (const vp of [
  { width: 390, height: 844 },
  { width: 375, height: 667 },
  { width: 360, height: 740 },
])
  for (const it of ITEMS)
    test(`a take fits one screen: ${it.what} ${vp.width}x${vp.height}, live and review`, async ({ page }) => {
      await page.setViewportSize(vp);
      await midiSession(page, "return 'weak';");
      await page.goto('/?unlock=all&lang=en#/drills');
      await page.locator(`[data-family-levels="${it.fam}"], [data-family="${it.fam}"]:not([data-family-direct])`).first().click();
      await startLevel(page, it.level);
      await expect(page.locator('[data-drills="run"] .take-staff svg').first()).toBeVisible();
      const skip = page.locator('[data-rubato-skip]');
      if (await skip.isVisible().catch(() => false)) await skip.click();
      await expect(page.locator('[data-drill-play]').first()).toBeVisible();
      await page.waitForTimeout(600);
      await page.screenshot({ path: `${SHOT}/${it.what}-${vp.width}x${vp.height}-live.png` });
      fits(await fit(page), `${it.what} ${vp.width}x${vp.height} live`);
      await page.locator('[data-drill-play]').first().click();
      await expect(page.locator('.take-staff[data-review="1"]')).toBeVisible({ timeout: 90_000 });
      await page.waitForTimeout(800);
      await page.screenshot({ path: `${SHOT}/${it.what}-${vp.width}x${vp.height}-review.png` });
      fits(await fit(page), `${it.what} ${vp.width}x${vp.height} review`);
    });

// Coordinator 2026-12-21: at 1280 a two-bar item hands together (one system) has no scrollbar in its box, live or review.
test('a one-system take has no scrollbar at 1280x800 (two-hand scale, one octave), live and review', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await midiSession(page, "return 'weak';");
  await page.goto('/?unlock=all&lang=en#/drills');
  await page.locator('[data-family-levels="scales"], [data-family="scales"]:not([data-family-direct])').first().click();
  await startLevel(page, 'scales-16');
  await expect(page.locator('[data-drills="run"] .take-staff svg').first()).toBeVisible();
  const skip = page.locator('[data-rubato-skip]');
  if (await skip.isVisible().catch(() => false)) await skip.click();
  const scroll = () => page.evaluate(() => { const b = document.querySelector('.take-staff .score-view') as HTMLElement; return { sh: b.scrollHeight, ch: b.clientHeight }; });
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${SHOT}/two-hand-1oct-1280-live.png` });
  let s = await scroll();
  console.log('1280 live', JSON.stringify(s));
  expect(s.sh, 'live: nothing to scroll in the box').toBeLessThanOrEqual(s.ch + 1);
  await page.locator('[data-drill-play]').first().click();
  await expect(page.locator('.take-staff[data-review="1"]')).toBeVisible({ timeout: 90_000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${SHOT}/two-hand-1oct-1280-review.png` });
  s = await scroll();
  console.log('1280 review', JSON.stringify(s));
  expect(s.sh, 'review: nothing to scroll in the box').toBeLessThanOrEqual(s.ch + 1);
});
