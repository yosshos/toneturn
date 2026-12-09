import { expect, test, type Page } from '@playwright/test';

// 2026-12-09: the Hebrew staff on a drill take screen at 390 px was drawn smaller than the English one. VexFlow measured
// every Hebrew letter of a label under a head ("מאוחר", "מוקדם" after a take) as its widest Latin glyph, the line widened
// for it and the staff, drawn at the card's width, shrank (vfTextMetrics.ts; a drill's labels never widen its line now).
// The language must never change the notation's scale: the same drill, the same take, the same note-head size.

type Probe = { /** the staff gap (px) */ head: number; vb: string | null; labels: number; overlaps: string[] };

async function heads(page: Page): Promise<Probe> {
  return page.evaluate(() => {
    const svg = document.querySelector<SVGSVGElement>('.drill-staff svg')!;
    // the drawn size of the notation: the staff-line gap in px (10 drawing units), as the SVG is scaled on screen —
    // every head is drawn at this scale
    const vb = svg.viewBox.baseVal;
    const gap = vb && vb.width > 0 ? (10 * svg.getBoundingClientRect().width) / vb.width : 0;
    // labels under the heads that run into each other (they no longer widen the line: they must still read apart)
    const overlaps: string[] = [];
    for (const s of document.querySelectorAll<SVGSVGElement>('.drill-staff svg')) {
      const ls = [...s.querySelectorAll('.vf-annotation text')].filter((t) => (t.closest('.vf-annotation') as Element).getAttribute('visibility') !== 'hidden').map((t) => ({ t: t.textContent ?? '', r: t.getBoundingClientRect() }));
      for (let i = 0; i < ls.length; i++)
        for (let j = i + 1; j < ls.length; j++) {
          const a = ls[i].r;
          const b = ls[j].r;
          if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5) overlaps.push(`${ls[i].t}|${ls[j].t}`);
        }
    }
    return { head: gap, vb: svg.getAttribute('viewBox'), labels: svg.querySelectorAll('.vf-annotation').length, overlaps };
  });
}

/** The drill's take screen, then a take with early, late and wrong notes (labels under the heads): both measured. */
async function probe(page: Page, lang: 'en' | 'he', level: string, w: number, h: number): Promise<{ before: Probe; review: Probe }> {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript(() => {
    (window as unknown as { __fakeTake: string }).__fakeTake = 'mixed';
  });
  await page.goto(`/?sim=1&unlock=all&lang=${lang}#/drills`);
  // the dev-only simulation banner wraps to two lines in English, one in Hebrew: a hands-together phone staff is sized
  // to the height left, so the banner (never shown to a learner) would be the difference measured
  await page.addStyleTag({ content: '.sim-banner { display: none !important; }' });
  await page.locator('[data-family-levels="scales"], [data-family="scales"]:not([data-family-direct])').click();
  const row = page.locator(`[data-level="${level}"]`);
  if ((await row.getAttribute('aria-expanded')) !== 'true') await row.click();
  await page.locator(`[data-level-start="${level}"]`).click();
  await expect(page.locator('.drill-staff svg .vf-notehead').first()).toBeVisible();
  await page.waitForTimeout(600);
  const before = await heads(page);
  if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/drill-staff-${level}-${lang}-${w}.png` });
  await page.locator('[data-drill-play]').click();
  await expect(page.locator('.drill-staff svg .vf-annotation').first()).toBeAttached({ timeout: 30_000 });
  await page.waitForTimeout(800);
  const review = await heads(page);
  if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/drill-review-${level}-${lang}-${w}.png` });
  return { before, review };
}

for (const [w, h] of [[390, 844], [320, 568], [1280, 900]] as const)
  for (const level of ['scales-1', 'scales-3'])
    test(`drill staff: the same note-head size in Hebrew and English, before and after a take (${level}, ${w}px)`, async ({ browser }) => {
      test.setTimeout(120_000);
      const run = async (lang: 'en' | 'he') => {
        const ctx = await browser.newContext();
        try {
          return await probe(await ctx.newPage(), lang, level, w, h);
        } finally {
          await ctx.close();
        }
      };
      const en = await run('en');
      const he = await run('he');
      console.log(`[staff head] ${level} ${w}px en=${JSON.stringify(en)} he=${JSON.stringify(he)}`);
      expect(en.before.head).toBeGreaterThan(0);
      expect(en.review.labels, 'the review has labels under the heads').toBeGreaterThan(0);
      expect(Math.abs(he.before.head - en.before.head), `before: he ${he.before.head.toFixed(2)} px vs en ${en.before.head.toFixed(2)} px`).toBeLessThan(0.15);
      expect(Math.abs(he.review.head - en.review.head), `review: he ${he.review.head.toFixed(2)} px vs en ${en.review.head.toFixed(2)} px`).toBeLessThan(0.15);
      expect(en.review.overlaps, 'en: labels apart').toEqual([]);
      expect(he.review.overlaps, 'he: labels apart').toEqual([]);
    });
