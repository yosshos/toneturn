// SPEC-REPERTOIRE-READING §2.9 (c), P4, on screen: a piece in progress (Mozart K. 545 i) lists its technique passages on
// its first page ("Scales in C / Bars 5–8 · Level 7"), one tap opens that drill; the Drills level row of a drill
// the piece uses says "Used in your piece". English and Hebrew at 390 px; SHOT_DIR=… keeps the screenshots.
// P4 follow-up: the Level-7 scale run opens the scales line's Level-7 stage (scales-10, 4 octaves in 16ths) for a learner
// whose scales start there (drillStart), not the family's first stage.
import { expect, test } from '@playwright/test';
import { clippedText, seedLearner } from './pieceScreenKit';

for (const lang of ['en', 'he'] as const)
  test(`a piece's passages link to their drills, and the drills say so (${lang})`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 390, height: 844 });
    await seedLearner(page, lang, { drillStart: { scales: 10 } });
    const id = await page.evaluate(async (lang) => {
      const imp = (x: string): Promise<any> => import(/* @vite-ignore */ x); // eslint-disable-line @typescript-eslint/no-explicit-any
      const lib = await imp('/src/content/classicalLibrary.ts');
      const Pieces = await imp('/src/ui/Pieces.tsx');
      return Pieces.openLibraryPiece(lib.libraryItem('mozart-545-i'), lang);
    }, lang);
    await page.goto(`/?lang=${lang}#/repertoire/score/${encodeURIComponent(id)}`);
    await page.reload();
    const list = page.locator('[data-piece-links]');
    await expect(list).toBeVisible({ timeout: 60_000 });
    // the figures that fill most of the piece (at most 3, in bar order), each its drill level
    const first = list.locator('[data-piece-link-tag="scales"][data-piece-link-tier="7"]').first();
    await expect(list.locator('[data-piece-link]')).toHaveCount(3);
    // the Level-7 scale run: the scales line's Level-7 stage (reached: the learner's scales start there), not scales-1
    await expect(first).toHaveAttribute('data-piece-link', 'scales-10');
    const level = (await first.getAttribute('data-piece-link'))!;
    const fam = level.replace(/-\d+$/, '');
    await expect(first).toHaveText(lang === 'en' ? /^.+ in [A-G][♭♯]?m?\s*Bars? \d+(–\d+)? · (Level \d|First steps)$/ : /^.+ ב־[A-G][♭♯]?m?\s*(תיבה|תיבות) \d+(–\d+)? · (רמה \d|צעדים ראשונים)$/);
    // each passage is two short lines at 390 px (what, then where and how hard), nothing clipped
    for (const b of await list.locator('[data-piece-link]').all()) expect((await b.boundingBox())!.height).toBeLessThan(64);
    expect(await clippedText(page, '[data-piece-links]')).toEqual([]);
    if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/piece-links-${lang}-390.png` });
    // one tap: that drill, in the passage's key
    await first.click();
    await expect(page.locator('[data-drills]').first()).toBeVisible({ timeout: 30_000 });
    expect(page.url()).toContain('#/drills');
    // the key page has loaded (not its "Getting the 12 keys ready" bar): the passage's stage is the lit entry
    const lit = page.locator('[data-kp-lit="1"]').first();
    await expect(lit).toBeVisible({ timeout: 90_000 });
    await expect(lit).toHaveAttribute('data-kp-entry', level);
    await lit.scrollIntoViewIfNeeded();
    if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/piece-link-drill-${lang}-390.png` });
    // the Drills family page: the level the piece uses says so
    await page.goto(`/?lang=${lang}#/drills`);
    await page.reload();
    await page.locator('[data-practice-view="topic"]').click({ timeout: 60_000 });
    await page.locator('[data-topic="all"]').click().catch(() => {});
    for (let g = 0; g < 20; g++) {
      const more = page.locator('[data-topic-more]:visible').first();
      if (!(await more.count())) break;
      await more.click();
    }
    await page.locator(`[data-family-levels="${fam}"]`).first().click();
    const row = page.locator(`[data-level="${level}"]`);
    await expect(row.locator('[data-piece-mark]')).toBeVisible({ timeout: 30_000 });
    await expect(row.locator('[data-piece-mark]')).toHaveText(lang === 'en' ? 'Used in your piece' : 'מופיע ביצירה שלך');
    expect(await clippedText(page, `[data-level="${level}"]`)).toEqual([]);
    await row.scrollIntoViewIfNeeded();
    if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/drill-piece-mark-${lang}-390.png` });
  });
