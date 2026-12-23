// Owner 2026-12-22: the piece coach's learned screen is ONE screen — the celebration, the credit card and "What next" — at 320 x 640
// and 390 x 844, in English and Hebrew, with the credit card shown. The real PieceDone on a real library piece (#/dev/learned).
// SHOT_DIR=… keeps the screenshots.
import { expect, test, type Page } from '@playwright/test';
import { clippedText } from './pieceScreenKit';

const SIZES = [[320, 640], [390, 844]] as const;

const measure = (page: Page) =>
  page.evaluate(() => {
    const r = (e: Element | null) => (e ? { top: Math.round(e.getBoundingClientRect().top), bottom: Math.round(e.getBoundingClientRect().bottom), left: Math.round(e.getBoundingClientRect().left), right: Math.round(e.getBoundingClientRect().right) } : null);
    const lines = (e: Element | null) => {
      if (!e) return 0;
      const el = e as HTMLElement;
      const lh = parseFloat(getComputedStyle(el).lineHeight) || parseFloat(getComputedStyle(el).fontSize) * 1.4;
      return Math.round(el.getBoundingClientRect().height / lh);
    };
    const rows = [...document.querySelectorAll('[data-next-pick]')];
    return {
      sh: document.documentElement.scrollHeight, ih: innerHeight, sw: document.documentElement.scrollWidth, iw: innerWidth,
      card: r(document.querySelector('.pc-credit')), cont: r(document.querySelector('[data-piece-continue]')), next: r(document.querySelector('[data-piece-result="take"] [data-result-next]')),
      picks: rows.length, whys: rows.map((x) => lines(x.querySelector('.k-next-why'))), rowH: rows.map((x) => Math.round(x.getBoundingClientRect().height)),
      nextH: Math.round(document.querySelector('[data-piece-result="take"] [data-result-next]')?.getBoundingClientRect().height ?? 0),
      text: (document.querySelector('[data-piece-done]') as HTMLElement | null)?.innerText ?? '',
    };
  });

for (const lang of ['en', 'he'] as const)
  for (const [w, h] of SIZES)
    for (const next of ['0', '1'] as const)
     for (const offer of ['0', '1'] as const)
      test(`the learned screen with the credit card is one screen at ${w}x${h} (${lang}, next-target line ${next}, variant offer ${offer})`, async ({ page }) => {
        await page.setViewportSize({ width: w, height: h });
        await page.goto(`/?lang=${lang}#/dev/learned?lang=${lang}&n=3&credit=1&next=${next}&offer=${offer}`);
        await page.locator('[data-piece-done]').waitFor();
        await page.waitForTimeout(400);
        const s = await measure(page);
        if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/learned-${lang}-${w}${next === '1' ? '-next' : ''}${offer === '1' ? '-offer' : ''}.png` });
        console.log(`[learned] ${lang} ${w}x${h} next=${next} offer=${offer} ${JSON.stringify({ ...s, text: undefined })}`);
        // owner 2026-12-22: 390 high lists two picks; a short screen one, and none while the variant offer (the coach's next step) shows
        expect(await page.locator('.pv-offer').count(), 'the variant offer card is there when asked for').toBe(offer === '1' ? 1 : 0);
        // "Time · Subdivision": the area left of its sub-area in Hebrew too (the right-to-left line swapped the two names)
        if (offer === '1') {
          const xs = await page.locator('.pv-offer-small bdi').evaluateAll((els) => els.map((e) => { const b = e.getBoundingClientRect(); return { x: b.left, y: Math.round(b.top) }; }));
          expect(xs.length).toBeGreaterThanOrEqual(2);
          if (xs[0].y === xs[1].y) expect(xs[0].x, 'area before sub-area').toBeLessThan(xs[1].x);
        }
        expect(s.picks, 'picks listed at once').toBe(h < 700 ? (offer === '1' ? 0 : 1) : 2);
        expect(s.card, 'the credit card is shown').not.toBeNull();
        expect(s.card!.top).toBeGreaterThanOrEqual(0);
        expect(s.card!.bottom).toBeLessThanOrEqual(s.ih);
        expect(s.cont, 'Continue is shown').not.toBeNull();
        expect(s.cont!.bottom, 'Continue is on the screen').toBeLessThanOrEqual(s.ih);
        expect(s.sh, 'one screen: no vertical scroll').toBeLessThanOrEqual(s.ih);
        expect(s.sw, 'no sideways scroll').toBeLessThanOrEqual(s.iw);
        expect(await clippedText(page, '[data-piece-done]'), 'text in its box').toEqual([]);
        // the picks beyond the limit wait behind one More picks button; it opens them (the screen may then scroll: the learner's choice)
        expect(await page.locator('[data-piece-next-more]').count(), 'More picks is there for the third pick').toBe(1);
        await page.locator('[data-piece-next-more]').click();
        expect(await page.locator('[data-next-pick]').count(), 'More picks shows all three').toBe(3);
        expect(await page.locator('[data-piece-next-more]').count()).toBe(0);
        expect(s.text).not.toMatch(/\p{Extended_Pictographic}(?<![♩♪♫])/u);
      });
