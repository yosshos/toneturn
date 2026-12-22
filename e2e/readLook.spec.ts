// SPEC-READ-PREVIEW (owner decisions 2026-12-22): before a sight-reading take in the level test the passage gets its own
// page for a timed look — the WHOLE passage in view (every staff inside the screen), the countdown, the start line and
// Start; keys never start it. The two ready states of a take say how it starts: the first meeting ("Try freely. Start
// with the button or pedal") and a repeat ("Press any key to start"). At 390 × 844 and 1280 × 860, Hebrew and English;
// the screenshots go to docs/read-look-shots/ (never committed).
import { expect, test, type Page } from '@playwright/test';
import { stubMidi, seedLearner } from './pieceScreenKit';

const GROUPS = ['byear', 'chordmelody', 'comping', 'coord', 'expression', 'form', 'grooves', 'harmony', 'improv', 'lines', 'melody', 'other', 'pitch', 'range', 'reading', 'repertoire', 'rhythm', 'solo', 'technique', 'theory', 'time', 'touch'];
const SHOTS = 'docs/read-look-shots';

async function openTest(page: Page, lang: 'he' | 'en', w: number, h: number) {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((g) => localStorage.setItem('toneturn.drillgroups', JSON.stringify(g)), GROUPS);
  await stubMidi(page);
  await seedLearner(page, lang);
  await page.goto(`/?lang=${lang}#/drills`);
  await page.locator('[data-drills-test]').click();
  await page.locator('[data-test-start]').click();
  await expect(page.locator('[data-test-probe]')).toBeVisible();
}

for (const lang of ['he', 'en'] as const)
  for (const [w, h] of [
    [390, 844],
    [1280, 860],
  ] as const)
    test(`the look shows the whole passage; both ready states (${lang} ${w}×${h})`, async ({ page }) => {
      test.setTimeout(300_000);
      await openTest(page, lang, w, h);
      // the first probe is a sight-reading passage: its look page
      const look = page.locator('[data-look-page]');
      await expect(look).toBeVisible();
      // the score settles (measured, then drawn to fit)
      await page.waitForTimeout(1500);
      const r = await page.evaluate(() => {
        const page = document.querySelector('.look-page') as HTMLElement;
        const box = page.querySelector('.look-score .score-view') as HTMLElement;
        const b = box.getBoundingClientRect();
        const staves = [...page.querySelectorAll('.vf-stave')].map((s) => s.getBoundingClientRect());
        const out = staves.filter((s) => s.top < Math.max(0, b.top) - 1 || s.bottom > Math.min(innerHeight, b.bottom) + 1 || s.left < -1 || s.right > innerWidth + 1);
        const start = (page.querySelector('[data-look-start]') as HTMLElement).getBoundingClientRect();
        const sc = page.querySelector('.look-score');
        return { staves: staves.length, out: out.length, startIn: start.bottom <= innerHeight && start.top >= 0, fit: sc?.getAttribute('data-look-fit'), k: sc?.getAttribute('data-look-k'), gap: Number(sc?.getAttribute('data-look-gap')), bars: page.querySelectorAll('[data-score-bar]').length, left: Number(page.querySelector('[data-look-left]')?.getAttribute('data-look-left')) };
      });
      console.log(lang, w, JSON.stringify(r));
      await page.screenshot({ path: `${SHOTS}/look-${lang}-${w}.png` });
      expect(r.staves).toBeGreaterThan(0);
      expect(r.fit).toBe('whole');
      expect(r.out).toBe(0);
      expect(r.startIn).toBe(true);
      expect(r.gap).toBeGreaterThanOrEqual(6);
      expect(r.left).toBeGreaterThanOrEqual(12);
      // Q1: a key during the look does not start the take
      await page.keyboard.press('KeyA');
      await page.waitForTimeout(800);
      await expect(look).toBeVisible();
      // Start ends the look: the normal take view, the count-in
      await page.locator('[data-look-start]').click();
      await expect(look).toHaveCount(0);
      await page.waitForTimeout(600);
      await page.screenshot({ path: `${SHOTS}/after-look-${lang}-${w}.png` });
      // on to a probe that is not a reading passage (Too hard moves on; a reading probe's look is started and passed)
      let other = false;
      for (let i = 0; i < 60 && !other; i++) {
        await page.waitForTimeout(400);
        if (await look.isVisible()) {
          await page.locator('[data-look-start]').click();
          continue;
        }
        if (await page.locator('[data-test-sitting-end]').isVisible()) {
          await page.locator('[data-test-continue]').click();
          continue;
        }
        const probe = page.locator('[data-test-probe]');
        if ((await probe.count()) && !(await page.locator('.drill-run[data-lt-read]').count()) && (await page.locator('[data-lt-ear]').count()) === 0) {
          other = true;
          break;
        }
        const hard = page.locator('[data-test-too-hard]');
        if (await hard.isVisible()) await hard.click();
      }
      expect(other).toBe(true);
      // a fresh mount (Resume): the first meeting — a key does not start it
      const resume = async () => {
        await page.reload();
        await page.locator('[data-drills-test]').click();
        await page.locator('[data-test-resume]').click();
        await expect(page.locator('[data-test-probe]')).toBeVisible();
      };
      await resume();
      const way = page.locator('[data-start-way]');
      await expect(way).toHaveAttribute('data-start-way', 'first');
      await page.screenshot({ path: `${SHOTS}/ready-first-${lang}-${w}.png` });
      // a repeat of the same passage: any key starts it
      const passage = await way.getAttribute('data-passage');
      await page.evaluate((p) => {
        const k = 'toneturn.look.v1';
        const s = JSON.parse(localStorage.getItem(k) ?? '{"met":{},"open":{},"burns":{}}');
        s.met[p!] = Date.now();
        localStorage.setItem(k, JSON.stringify(s));
      }, passage);
      await resume();
      await expect(way).toHaveAttribute('data-start-way', 'any');
      await expect(way).toHaveAttribute('data-passage', passage!);
      await page.screenshot({ path: `${SHOTS}/ready-repeat-${lang}-${w}.png` });
    });

// 8 bars on a grand staff (required): a sight-reading step served at stage c in practice (By topic's list run), its look
// page — every staff of the whole passage inside the screen, at 390 × 844 and 1280 × 860.
const LEVELS = ['k-read-5', 'k-read-6', 'k-read-7', 'k-read-8', 'k-read-9', 'k-read-10'];
for (const lang of ['en', 'he'] as const)
  for (const [w, h] of [
    [390, 844],
    [1280, 860],
  ] as const)
    test(`the look holds 8 bars of a grand staff whole (${lang} ${w}×${h})`, async ({ page }) => {
      test.setTimeout(300_000);
      await page.setViewportSize({ width: w, height: h });
      await page.addInitScript((g) => {
        localStorage.setItem('toneturn.drillgroups', JSON.stringify(g));
        (window as unknown as { __readStageC?: boolean }).__readStageC = true;
      }, GROUPS);
      await stubMidi(page);
      await seedLearner(page, lang);
      let found: { level: string; r: Record<string, unknown> } | null = null;
      for (const level of LEVELS) {
        await page.goto('about:blank');
        await page.goto(`/?unlock=all&lang=${lang}#/drills`);
        await page.locator('[data-topic="all"]').click();
        await page.locator(`[data-family-levels="k-read"][data-steps~="${level}"], [data-family="k-read"][data-steps~="${level}"]:not([data-family-direct])`).first().click();
        const card = page.locator(`[data-level="${level}"]`);
        await card.scrollIntoViewIfNeeded();
        if ((await card.getAttribute('aria-expanded')) !== 'true') await card.click();
        await page.locator(`[data-level-start="${level}"]`).click();
        await page.locator('[data-brief-play]').click({ timeout: 3000 }).catch(() => {});
        const look = page.locator('[data-look-page]');
        await expect(look).toBeVisible({ timeout: 20_000 });
        await page.waitForTimeout(1500);
        const r = await page.evaluate(() => {
          const pg = document.querySelector('.look-page') as HTMLElement;
          const box = (pg.querySelector('.look-score .score-view') as HTMLElement).getBoundingClientRect();
          const staves = [...pg.querySelectorAll('.vf-stave')].map((s) => s.getBoundingClientRect());
          const tops = new Set(staves.map((s) => Math.round(s.top)));
          const out = staves.filter((s) => s.top < Math.max(0, box.top) - 1 || s.bottom > Math.min(innerHeight, box.bottom) + 1 || s.left < -1 || s.right > innerWidth + 1);
          const sc = pg.querySelector('.look-score');
          const svg = pg.querySelector('.look-score svg') as SVGSVGElement;
          return { bars: pg.querySelectorAll('[data-score-bar]').length, staves: staves.length, rows: tops.size, out: out.length, fit: sc?.getAttribute('data-look-fit'), k: Number(sc?.getAttribute('data-look-k')), gap: Number(sc?.getAttribute('data-look-gap')), vbH: svg?.viewBox.baseVal.height, vbW: svg?.viewBox.baseVal.width, boxH: (pg.querySelector('.look-score') as HTMLElement).clientHeight, boxW: (pg.querySelector('.look-score') as HTMLElement).clientWidth };
        });
        console.log(lang, w, level, JSON.stringify(r));
        // a grand staff: two staves a system
        if (r.bars >= 8 && r.rows === 2 * Math.ceil(r.bars / r.k)) {
          found = { level, r };
          await page.screenshot({ path: `${SHOTS}/look-grand8-${lang}-${w}.png` });
          break;
        }
      }
      expect(found).not.toBeNull();
      expect(found!.r.fit).toBe('whole');
      expect(found!.r.out).toBe(0);
      expect(found!.r.gap as number).toBeGreaterThanOrEqual(6);
    });
