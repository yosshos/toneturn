// SPEC-REPERTOIRE-READING P5 on screen: "Read it first" on a new piece's first page (listening first stays allowed and
// says what it costs), and "Read a real piece" on the Drills hub (a page of a library piece never opened, read at sight
// in the drill runner: count-in and click from the time engine). English and Hebrew at 390 and 320 px; SHOT_DIR=…
// keeps the screenshots.
import { expect, test, type Page } from '@playwright/test';
import { clippedText, seedLearner } from './pieceScreenKit';

const noSideScroll = async (page: Page, what: string) => {
  const { sw, iw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  expect(sw, `${what}: no horizontal scroll`).toBeLessThanOrEqual(iw + 1);
};
const fits = async (page: Page, what: string) => {
  const over = await page.evaluate(() => document.scrollingElement!.scrollHeight - window.innerHeight);
  expect(over, `${what} fits one phone screen`).toBeLessThanOrEqual(4);
};
const shot = async (page: Page, name: string) => {
  if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/${name}.png` });
};

for (const lang of ['en', 'he'] as const)
  for (const w of [390, 320])
    test(`Read it first, and a real piece at sight (${lang}, ${w})`, async ({ page }) => {
      test.setTimeout(180_000);
      await page.setViewportSize({ width: w, height: 844 });
      await seedLearner(page, lang);
      // the Drills hub: today's sight-reading and a page of a real piece
      await page.goto(`/?unlock=all&lang=${lang}#/drills`);
      await page.reload();
      const ex = page.locator('[data-sight-excerpt]');
      await expect(ex).toBeVisible({ timeout: 60_000 });
      await expect(ex).toContainText(lang === 'en' ? 'Read a real piece' : 'קריאה מיצירה אמיתית');
      expect(await clippedText(page, '[data-channel-strip]')).toEqual([]);
      await noSideScroll(page, 'hub');
      await ex.scrollIntoViewIfNeeded();
      await shot(page, `p5-hub-${lang}-${w}`);
      await ex.click();
      const run = page.locator('[data-drills="run"] [data-drill*=":lib:"]');
      await expect(run).toBeVisible({ timeout: 30_000 });
      // read at sight: no Listen before the take
      await expect(page.locator('.drill-run .hear-btn')).toHaveCount(0);
      await fits(page, `excerpt take (${lang}, ${w})`);
      await noSideScroll(page, 'excerpt take');
      await shot(page, `p5-excerpt-${lang}-${w}`);

      // a new piece: its first page offers "Read it first" first
      const id = await page.evaluate(async (lang) => {
        const imp = (x: string): Promise<any> => import(/* @vite-ignore */ x); // eslint-disable-line @typescript-eslint/no-explicit-any
        const lib = await imp('/src/content/classicalLibrary.ts');
        const Pieces = await imp('/src/ui/Pieces.tsx');
        return Pieces.openLibraryPiece(lib.libraryItem('minuet-g'), lang);
      }, lang);
      await page.goto(`/?lang=${lang}#/repertoire/score/${encodeURIComponent(id)}`);
      await page.reload();
      const read = page.locator('[data-piece-read-first]');
      await expect(read).toBeVisible({ timeout: 60_000 });
      await expect(read).toHaveText(lang === 'en' ? 'Read it first' : 'לקרוא קודם');
      await expect(page.locator('[data-piece-read-note="read"]')).toBeVisible();
      await expect(page.locator('[data-piece-meet] .hear-btn')).toContainText(lang === 'en' ? 'Listen first' : 'להקשיב קודם');
      expect(await clippedText(page, '.cl-meet-go')).toEqual([]);
      await noSideScroll(page, 'meet');
      await page.locator('.cl-meet-go').scrollIntoViewIfNeeded();
      await shot(page, `p5-meet-${lang}-${w}`);
      // listening first: allowed; the button says Start and the note what it cost
      await page.locator('[data-piece-meet] .hear-btn').click();
      await expect(page.locator('[data-piece-read-note="heard"]')).toBeVisible();
      await expect(page.locator('[data-piece-meet-start]')).toHaveText(lang === 'en' ? 'Start' : 'להתחיל');
      await page.locator('[data-piece-meet] .hear-btn').click();
      expect(await clippedText(page, '.cl-meet-go')).toEqual([]);
      await shot(page, `p5-meet-heard-${lang}-${w}`);
    });
