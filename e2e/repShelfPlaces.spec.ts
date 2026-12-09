// Owner 2026-12-09 "I can't find the 'Toward Level N' shelf": a piano learner with the Minuets and In May in progress
// and nothing learned yet sees the shelf (SPEC-REPERTOIRE-READING §6.1) where he looks: the top of Repertoire and of
// the Pieces screen (compact, the list below in view), and the classical library as before. One card (RepShelfCard).
// Screenshots (he + en at 390, he at 320) go to SHOT_DIR when it is set, for the critical review.
import { expect, test, type Page } from '@playwright/test';
import { preparePieces, seedLearner } from './pieceScreenKit';

const SHOT = process.env.SHOT_DIR;
const PIECES = ['minuet-g-anh114', 'minuet-g-minor-anh115', 'behr-in-may'];

async function noSideOverflow(page: Page) {
  const over = await page.evaluate(() => {
    const card = document.querySelector('[data-rep-shelf]') as HTMLElement | null;
    if (!card) return ['no card'];
    const out: string[] = [];
    const W = document.documentElement.clientWidth;
    for (const el of [card, ...Array.from(card.querySelectorAll<HTMLElement>('*'))]) {
      const r = el.getBoundingClientRect();
      if (r.width && (r.left < -1 || r.right > W + 1)) out.push(`${el.tagName}.${el.className} ${Math.round(r.left)}..${Math.round(r.right)}`);
    }
    // text-fits-buttons (e2e/textFit.spec.ts rule): every glyph inside the card, 4 px clear of its inline edges, unless
    // truncated on purpose (the Fills line ellipsises)
    const cb = card.getBoundingClientRect();
    const walk = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const t = (n.textContent ?? '').trim();
      if (!t || n.parentElement!.closest('.rs-fills, [aria-hidden="true"]')) continue;
      const r = document.createRange();
      r.selectNodeContents(n);
      for (const g of Array.from(r.getClientRects())) if (g.width && (g.left < cb.left + 4 || g.right > cb.right - 4)) out.push(`text "${t.slice(0, 30)}" ${Math.round(g.left)}..${Math.round(g.right)} in ${Math.round(cb.left)}..${Math.round(cb.right)}`);
      // a line cut by its own box (overflow hidden, no ellipsis)
      const p = n.parentElement!;
      if (p.scrollWidth > p.clientWidth + 1 && getComputedStyle(p).overflow === 'hidden' && getComputedStyle(p).textOverflow !== 'ellipsis') out.push(`cut "${t.slice(0, 30)}"`);
    }
    return out;
  });
  expect(over, page.url()).toEqual([]);
}

for (const [lang, width, height] of [
  ['he', 390, 844],
  ['en', 390, 844],
  ['he', 320, 568],
] as const) {
  test(`the shelf on Repertoire, Pieces and the library: ${lang} ${width}`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width, height });
    await seedLearner(page, lang);
    await preparePieces(page, lang, PIECES, { owner: true });

    // '#/pieces' is Repertoire › Mine (scores) since the IA move; the Pieces screen's own list is '#/repertoire/score'
    for (const route of ['repertoire', 'pieces', 'repertoire/score', 'classical'] as const) {
      await page.goto(`/?lang=${lang}#/${route}`);
      await page.reload();
      const shelf = page.locator('[data-rep-shelf]');
      await expect(shelf).toBeVisible({ timeout: 60_000 });
      await page.waitForTimeout(400);
      if (SHOT) await page.screenshot({ path: `${SHOT}/repshelf-${route.replace('/', '-')}-${lang}-${width}.png` });
      // nothing learned yet: toward Level 1, a pick offered (never "0 of 3")
      await expect(shelf).toHaveAttribute('data-rep-shelf', '1');
      await expect(shelf.locator('[data-rep-pick]').first()).toBeVisible();
      await expect(shelf).not.toContainText(/\b0 (of|מתוך)\b/);
      if (route !== 'classical') {
        await expect(shelf).toHaveAttribute('data-rep-compact', '1');
        // the list below starts in view on a phone: the first thing after the card (the next goal, the tiers, Continue)
        const belowTop = await shelf.evaluate((c) => {
          for (let n = c.nextElementSibling; n; n = n.nextElementSibling) {
            const r = n.getBoundingClientRect();
            if (r.height > 0) return r.top;
          }
          return null;
        });
        expect(belowTop, `${route}: something below the shelf`).not.toBeNull();
        expect(belowTop!, `${route}: the list starts in view`).toBeLessThan(height - 24);
      }
      await noSideOverflow(page);
    }
  });
}
