// Every piece take screen fits one phone screen (the promotion-round take that this file once covered is gone: Repertoire
// has no round since owner 2026-12-18).
import { expect, test, type Page } from '@playwright/test';
import { openPiece, playPassage, preparePieces, seedLearner, stubMidi } from './pieceScreenKit';


const fit = (page: Page) =>
  page.evaluate(() => {
    // Play, or Stop while a take counts in / runs
    const play = document.querySelector('[data-drill-play], [data-drill-stop]')?.getBoundingClientRect();
    return { sh: document.documentElement.scrollHeight, ih: innerHeight, sw: document.documentElement.scrollWidth, iw: innerWidth, play: play ? Math.round(play.bottom) : null };
  });

// 2026-12-09 (320x568): after a take's result the next take counts in by itself, with the result line, the reason and
// condition lines and the score legend still on screen — Play / Stop sat ~20 px under the fold. The owner's Minuet on its
// take screen, one take played on the stub keys, then the second take's count-in: no vertical scroll, Play / Stop on screen.
/** The passage's first bar (its whole system: both staves of the grand staff) inside the score box's visible area. */
const dueInView = (page: Page) =>
  page.evaluate(() => {
    const box = document.querySelector('.score-view')!.getBoundingClientRect();
    const bar = document.querySelector('[data-score-bar].range');
    const b = bar?.getBoundingClientRect();
    return { bar: bar?.getAttribute('data-score-bar') ?? null, top: b ? Math.round(b.top - box.top) : null, bottom: b ? Math.round(box.bottom - b.bottom) : null };
  });

// 2026-12-09 (owner's review of the count-in shots): at 320 only the treble staff of the due bar showed (the bass staff
// and the brace cut off under the card); the due system must show whole, both staves, at either size — loaded at that
// size directly (no resize mid count-in).
for (const lang of ['en', 'he'] as const)
  for (const [w, h] of [[320, 568], [390, 844]] as const)
    test(`piece take fits one phone screen: the second take's count-in, the due bars whole in view (${lang}, ${w})`, async ({ page }) => {
      test.setTimeout(150_000);
      await stubMidi(page);
      await seedLearner(page, lang);
      const [id] = await preparePieces(page, lang, ['minuet-g-anh114'], { owner: true });
      await page.setViewportSize({ width: w, height: h });
      await openPiece(page, lang, id);
      await page.locator('[data-drill-play]').click();
      // the passage on the keys (a take far off goes to the untimed pass: no count-in)
      await playPassage(page, { id });
      await expect(page.locator('[data-piece-result="take"] [data-result-next]')).toBeVisible({ timeout: 5000 });
      // the next take counts in by itself
      await expect(page.locator('[data-pocket="count"]')).toBeVisible({ timeout: 20_000 });
      await page.waitForTimeout(700);
      const f = await fit(page);
      const due = await dueInView(page);
      if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/take2-count-${lang}-${w}.png` });
      console.log(`[take2] ${lang} ${w} ${JSON.stringify(due)}`);
      expect(f.play, `${w}x${h} Play / Stop drawn`).not.toBeNull();
      expect(f.sh, `${w}x${h} height`).toBeLessThanOrEqual(f.ih);
      expect(f.sw, `${w}x${h} width`).toBeLessThanOrEqual(f.iw);
      expect(f.play ?? 0, `${w}x${h} Play / Stop on screen`).toBeLessThanOrEqual(f.ih);
      expect(due.bar, 'the passage is marked on the score').not.toBeNull();
      expect(due.top ?? -1, `${w}: the due system's top in the score box`).toBeGreaterThanOrEqual(-1);
      expect(due.bottom ?? -1, `${w}: the due system's bottom (the bass staff) in the score box`).toBeGreaterThanOrEqual(-1);
    });
