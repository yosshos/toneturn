// SPEC-EXERCISE-GLYPHS (owner-approved 2026-12-22) on screen: the signature beside the key before and while a take plays, in
// the step list and in its legend; and (owner 2026-12-22) the side menu away while a take plays, on every wide take screen.
// SHOT_DIR: a folder for the screenshots; SIG_LOOKS=he-light,en-dark: the looks to draw; SIG_SIZES=1280x800,390x844.
import { expect, test, type Page } from '@playwright/test';
import { revealLevel, startLevel } from './drillLevels';
import { seedLearner, stubMidi } from './pieceScreenKit';
import { wideScore } from './wideScoreKit';

const SHOT = process.env.SHOT_DIR;
const GROUPS = ['byear', 'chordmelody', 'comping', 'coord', 'expression', 'form', 'grooves', 'harmony', 'improv', 'lines', 'melody', 'other', 'pitch', 'range', 'reading', 'repertoire', 'rhythm', 'solo', 'technique', 'theory', 'time', 'touch'];
const pairs = (env: string | undefined, def: string, sep: string) => (env ?? def).split(',').map((x) => x.split(sep));
const LOOKS = pairs(process.env.SIG_LOOKS, 'he-light,en-dark', '-') as ['he' | 'en', string][];
const SIZES = pairs(process.env.SIG_SIZES, '1280x800,390x844', 'x').map((x) => x.map(Number));
/** `gap`: the staff gap of the take at 1280 × 800 before the glyphs and with the side menu open (redesign-v2 4970bf660). */
const ITEMS = [
  { family: 'scales', level: 'scales-10', first: 'type-scale motion-parallel', gap: 10.5 },
  { family: 'cadences', level: 'cadences-22', first: 'type-progression hand-roles', gap: 14.6 },
];
test.describe.configure({ timeout: 300_000 });
test.use({ actionTimeout: 90_000 });

async function openHub(page: Page, lang: 'he' | 'en', look: string, w: number, h: number) {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript(({ g, d }) => {
    localStorage.setItem('toneturn.drillgroups', JSON.stringify(g));
    if (d) new MutationObserver(() => document.documentElement && document.documentElement.dataset.theme !== 'dark' && document.documentElement.setAttribute('data-theme', 'dark')).observe(document, { attributes: true, childList: true, subtree: true });
  }, { g: GROUPS, d: look === 'dark' });
  await stubMidi(page);
  await seedLearner(page, lang);
  await page.goto('about:blank');
  await page.goto(`/?unlock=all&lang=${lang}#/drills`);
}
const settle = async (page: Page) => {
  await page.locator('[data-brief-play]').click({ timeout: 2500 }).catch(() => {});
  for (const s of ['[data-drums-choice="speaker"]', '[data-glance-start]', '[data-rubato-skip]']) {
    const x = page.locator(s).first();
    if (await x.isVisible().catch(() => false)) await x.click();
  }
  await page.locator('.score-view svg').first().waitFor({ timeout: 90_000 });
  await page.waitForTimeout(1200);
};
const shot = async (page: Page, name: string) => void (SHOT && (await page.screenshot({ path: `${SHOT}/${name}.png` })));
const menuShown = (page: Page) => page.evaluate(() => { const n = document.querySelector('[data-side-nav]'); return !!n && getComputedStyle(n).visibility === 'visible' && getComputedStyle(n).display !== 'none'; });
/** The visible signature of a scope: its glyphs in reading order, a drawing's size, the tile's, whether one is mirrored. */
const read = (page: Page, sel: string) =>
  page.locator(sel).locator('visible=true').first().evaluate((el) => {
    const g = [...el.querySelectorAll<HTMLElement>('[data-glyph]')];
    const x = g.map((e) => e.getBoundingClientRect().left);
    const rtl = getComputedStyle(el).direction === 'rtl';
    const svg = g[0].querySelector('svg')!.getBoundingClientRect();
    return { ids: el.getAttribute('data-sig')!, inOrder: x.every((v, i) => !i || (rtl ? v < x[i - 1] : v > x[i - 1])), draw: Math.round(svg.width), tile: Math.round(g[0].getBoundingClientRect().width), mirrored: g.some((e) => /-1/.test(getComputedStyle(e).transform)), name: el.getAttribute('aria-label') ?? '' };
  });

for (const [w, h] of SIZES)
  for (const [lang, look] of LOOKS)
    for (const it of ITEMS)
      test(`${it.level} ${w}x${h} ${lang} ${look}: the signature before and during the take, the menu away while it plays`, async ({ page }) => {
        const wide = w >= 1024;
        const tag = `${it.level}-${w}-${lang}-${look}`;
        await openHub(page, lang, look, w, h);
        await page.locator('[data-topic="all"]').click();
        await page.locator(`[data-family-levels="${it.family}"][data-steps~="${it.level}"], [data-family="${it.family}"][data-steps~="${it.level}"]:not([data-family-direct])`).first().click();
        // the step's row and the rows of 12 keys inside it
        const card = await revealLevel(page, it.level);
        if ((await card.getAttribute('aria-expanded')) !== 'true') await card.click();
        const row = await read(page, `[data-level="${it.level}"] .k-sig`);
        expect(row.draw).toBe(wide ? 36 : 28);
        await expect(page.locator('.heat-sig .k-sig').first()).toBeVisible();
        await page.waitForTimeout(400);
        await shot(page, `list-${tag}`);
        await startLevel(page, it.level);
        await settle(page);
        const ready = await read(page, '.screen-head .k-sig');
        expect(ready.ids.startsWith(it.first), ready.ids).toBe(true);
        expect(ready.inOrder).toBe(true);
        expect(ready.mirrored).toBe(false);
        expect(ready.draw).toBe(wide ? 56 : 40);
        if (wide) expect(ready.tile).toBe(72);
        // no third repetition: the header's details never say what a glyph beside them says
        expect(await page.locator('.screen-head .st-sub').innerText().catch(() => '')).not.toMatch(/\b(HT|RH|LH|oct|parallel)\b|ידיים יחד|אוק׳|מקבילה/);
        await shot(page, `ready-${tag}`);
        expect(await menuShown(page)).toBe(wide);
        await page.locator('[data-drill-play]').first().click();
        await page.waitForTimeout(700);
        const at = async () => ({ m: await wideScore(page), left: await page.locator('.score-view[data-score]').first().evaluate((e) => Math.round(e.getBoundingClientRect().width)) });
        const a = await at();
        const take = await read(page, '.k-take-line .k-sig');
        expect(take.ids).toBe(ready.ids);
        if (wide) {
          expect(take.draw).toBe(48);
          expect(await menuShown(page), 'the menu is away while the take plays').toBe(false);
          // the line takes no height from the score: it starts within 12 px of where it did (46 px), and is no smaller
          const top = await page.locator('.score-view[data-score]').first().evaluate((e) => Math.round(e.getBoundingClientRect().top));
          expect(top).toBeLessThanOrEqual(58);
          expect(a.m.gap, 'the staff at least as large as before').toBeGreaterThanOrEqual(it.gap);
        }
        expect(a.m.scrollX).toBeLessThanOrEqual(1);
        await page.waitForTimeout(2000);
        await shot(page, `take-${tag}`);
        const b = await at();
        expect(b.m.gap, 'the music keeps its size while the take plays').toBe(a.m.gap);
        expect(b.left).toBe(a.left);
        await page.locator('[data-drill-stop]').first().click();
        if (wide) await expect.poll(() => menuShown(page), { message: 'the menu is back after the take' }).toBe(true);
        // a tap opens the legend: every glyph with its name
        const sig = page.locator('.screen-head .k-sig').locator('visible=true').first();
        if (await sig.isVisible().catch(() => false)) {
          await sig.click();
          const li = page.locator('[data-sig-legend] li');
          await expect(li).toHaveCount(ready.ids.split(' ').length);
          expect((await li.allInnerTexts()).map((x) => x.trim()).join(', ')).toBe(ready.name);
          await page.waitForTimeout(400);
          await shot(page, `legend-${tag}`);
        }
      });
