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
      const look = page.locator('[data-glance-page]');
      await expect(look).toBeVisible();
      // the score settles (measured, then drawn to fit)
      await page.waitForTimeout(1500);
      const r = await page.evaluate(() => {
        const page = document.querySelector('.look-page') as HTMLElement;
        const box = page.querySelector('.look-score .score-view') as HTMLElement;
        const b = box.getBoundingClientRect();
        const staves = [...page.querySelectorAll('.vf-stave')].map((s) => s.getBoundingClientRect());
        const out = staves.filter((s) => s.top < Math.max(0, b.top) - 1 || s.bottom > Math.min(innerHeight, b.bottom) + 1 || s.left < -1 || s.right > innerWidth + 1);
        const start = (page.querySelector('[data-glance-start]') as HTMLElement).getBoundingClientRect();
        const sc = page.querySelector('.look-score');
        return { staves: staves.length, out: out.length, startIn: start.bottom <= innerHeight && start.top >= 0, fit: sc?.getAttribute('data-glance-fit'), k: sc?.getAttribute('data-glance-k'), gap: Number(sc?.getAttribute('data-glance-gap')), bars: page.querySelectorAll('[data-score-bar]').length, left: Number(page.querySelector('[data-glance-left]')?.getAttribute('data-glance-left')) };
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
      await page.locator('[data-glance-start]').click();
      await expect(look).toHaveCount(0);
      await page.waitForTimeout(600);
      await page.screenshot({ path: `${SHOTS}/after-look-${lang}-${w}.png` });
      // on to a probe that is not a reading passage (Too hard moves on; a reading probe's look is started and passed)
      let other = false;
      for (let i = 0; i < 60 && !other; i++) {
        await page.waitForTimeout(400);
        if (await look.isVisible()) {
          await page.locator('[data-glance-start]').click();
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
        const k = 'toneturn.glance.v1';
        const s = JSON.parse(localStorage.getItem(k) ?? '{"met":{},"open":{},"burns":{}}');
        s.met[p!] = Date.now();
        localStorage.setItem(k, JSON.stringify(s));
      }, passage);
      await resume();
      await expect(way).toHaveAttribute('data-start-way', 'any');
      await expect(way).toHaveAttribute('data-passage', passage!);
      await page.screenshot({ path: `${SHOTS}/ready-repeat-${lang}-${w}.png` });
    });


// 8 bars on a grand staff (required) and 20 bars: a real generated passage hands together on the look page
// (#/dev/look, dev only) at 390 × 844 and 1280 × 860 — every staff of the 8 bars inside the screen; the 20 bars as whole
// lines with the page mark where they can't all fit at a legible size.
for (const bars of [8, 20])
  for (const lang of ['he', 'en'] as const)
    for (const [w, h] of [
      [390, 844],
      [1280, 860],
    ] as const)
      test(`the look page: ${bars} bars of a grand staff (${lang} ${w}×${h})`, async ({ page }) => {
        await page.setViewportSize({ width: w, height: h });
        await page.goto(`/#/dev/look?lang=${lang}&bars=${bars}`);
        await expect(page.locator('[data-glance-page]')).toBeVisible({ timeout: 60_000 });
        await expect(page.locator('.look-score svg')).toBeVisible();
        await page.waitForTimeout(1500);
        const r = await page.evaluate(() => {
          const pg = document.querySelector('.look-page') as HTMLElement;
          const sv = (pg.querySelector('.look-score .score-view') as HTMLElement).getBoundingClientRect();
          const staves = [...pg.querySelectorAll('.vf-stave')].map((s) => s.getBoundingClientRect());
          const inView = staves.filter((s) => s.top >= Math.max(0, sv.top) - 1 && s.bottom <= Math.min(innerHeight, sv.bottom) + 1 && s.left >= -1 && s.right <= innerWidth + 1);
          const sc = pg.querySelector('.look-score');
          const g = document.querySelector('[data-glance-gallery]');
          const what = pg.querySelector('[data-glance-what]') as HTMLElement;
          return { bars: Number(g?.getAttribute('data-glance-gallery')), together: g?.getAttribute('data-glance-together'), staves: staves.length, inView: inView.length, rows: new Set(staves.map((s) => Math.round(s.top))).size, fit: sc?.getAttribute('data-glance-fit'), k: Number(sc?.getAttribute('data-glance-k')), gap: Number(sc?.getAttribute('data-glance-gap')), mark: pg.querySelector('[data-glance-page-mark]')?.getAttribute('data-glance-page-mark') ?? null, title: what.textContent, titleCut: what.scrollHeight > what.clientHeight + 1, line: (pg.querySelector('.look-line') as HTMLElement).textContent };
        });
        console.log(bars, lang, w, JSON.stringify(r));
        await page.screenshot({ path: `${SHOTS}/gallery-${bars}bars-${lang}-${w}.png` });
        expect(r.bars).toBe(bars);
        expect(r.together).toBe('1');
        expect(r.gap).toBeGreaterThanOrEqual(6);
        expect(r.k).toBeLessThanOrEqual(4);
        expect(r.titleCut).toBe(false);
        // each fact once: the hand is named once on the line
        expect((r.line!.match(/Right hand|Left hand|Both hands|RH|LH|HT|יד ימין|יד שמאל|שתי ידיים|ידיים יחד/g) ?? []).length).toBeLessThanOrEqual(1);
        if (bars === 8) {
          expect(r.fit).toBe('whole');
          expect(r.inView).toBe(r.staves);
          expect(r.rows).toBe(2 * Math.ceil(8 / r.k));
        } else if (r.fit === 'paged') expect(r.mark).toBeTruthy();
      });

// stage a (RubatoTake, free time): the same look page, double time, "Free time" where the tempo stands
for (const lang of ['he', 'en'] as const)
  test(`the look page in free time, stage a (${lang} 390×844)`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/#/dev/look?lang=${lang}&bars=8&stage=a`);
    await expect(page.locator('[data-glance-page]')).toBeVisible({ timeout: 60_000 });
    await page.waitForTimeout(1200);
    await expect(page.locator('.look-meta')).toContainText(lang === 'he' ? 'בזמן חופשי' : 'Free time');
    const left = Number(await page.locator('[data-glance-left]').getAttribute('data-glance-left'));
    expect(left).toBeGreaterThan(30);
    expect(left).toBeLessThanOrEqual(120);
    await page.screenshot({ path: `${SHOTS}/gallery-stage-a-${lang}-390.png` });
  });

test('the look has the test\'s "Too hard — next": it leaves the passage at once (owner 2026-12-22)', async ({ page }) => {
  test.setTimeout(300_000);
  await openTest(page, 'en', 1280, 800);
  const look = page.locator('[data-glance-page]');
  await expect(look).toBeVisible({ timeout: 60_000 });
  const step = await page.locator('[data-test-probe]').getAttribute('data-test-step');
  const passage = await page.locator('[data-glance-what]').innerText();
  await page.locator('[data-glance-skip]').click();
  await expect.poll(async () => `${await page.locator('[data-test-probe]').getAttribute('data-test-step').catch(() => '')}|${(await look.count()) ? await page.locator('[data-glance-what]').innerText().catch(() => '') : ''}`).not.toBe(`${step}|${passage}`);
  await expect(page.locator('[data-drill-stop]')).toHaveCount(0);
});
