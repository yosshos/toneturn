import { expect, test } from '@playwright/test';
import { clippedText, openPiece, preparePieces, seedLearner, stubMidi } from './pieceScreenKit';

// Owner 2026-12-09 (the Minuet's header read "V Anh. 114 · כריסטיאן פצולד", the third time a catalogue lost its start in
// RTL): no text in the piece take screen's header is clipped — at its start or at its end. For every text node: each
// ancestor that clips (overflow, text-overflow, line clamp) must hold all of it (scrollWidth ≤ clientWidth, the glyph
// rects inside its box). The one exception is the composer, the only part allowed to end in an ellipsis when space is
// short (data-truncate="end", its full name as the title); the catalogue is always whole. The five longest
// catalogue + composer pairs of the piano and guitar libraries (per language), at 320, 390 and 1280 px, Hebrew and
// English. Checked to fail on the 12-09 header (one clamped bidi run with a nowrap catalogue).

for (const lang of ['he', 'en'] as const)
  test(`piece take header: nothing clipped, the catalogue always whole (${lang})`, async ({ page }) => {
    test.setTimeout(600_000);
    await stubMidi(page);
    await seedLearner(page, lang);
    const longest = await page.evaluate(async (lang) => {
      const imp = (x: string): Promise<any> => import(/* @vite-ignore */ x); // eslint-disable-line @typescript-eslint/no-explicit-any
      const lib = await imp('/src/content/classicalLibrary.ts');
      const all = [...lib.libraryFor('piano'), ...lib.libraryFor('guitar')] as { id: string; catalogue?: string; composer?: { en: string; he: string } }[];
      return all
        .filter((x) => x.catalogue)
        .map((x) => ({ id: x.id, n: (x.catalogue ?? '').length + (x.composer?.[lang as 'en' | 'he'] ?? '').length }))
        .sort((a, b) => b.n - a.n)
        .slice(0, 5)
        .map((x) => x.id);
    }, lang);
    expect(longest).toHaveLength(5);
    const ids = await preparePieces(page, lang, longest);
    const bad: string[] = [];
    for (const [i, id] of ids.entries()) {
      await openPiece(page, lang, id);
      for (const [w, h] of [[320, 568], [390, 844], [1280, 800]] as const) {
        await page.setViewportSize({ width: w, height: h });
        await page.waitForTimeout(300);
        const head = '[data-piece-practice] > .screen-head';
        // the catalogue is on screen, whole
        const cat = (await page.locator(`${head} [data-piece-cat]`).count()) ? await page.locator(`${head} [data-piece-cat]`).first().textContent() : null;
        if (!cat?.trim()) bad.push(`${longest[i]} ${w}: no catalogue in the header`);
        for (const c of await clippedText(page, head)) bad.push(`${longest[i]} ${w}: ${c}`);
      }
      await page.setViewportSize({ width: 390, height: 844 });
    }
    expect(bad, bad.join('\n')).toEqual([]);
  });
