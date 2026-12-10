// SPEC-REPERTOIRE-READING P6 on screen: the hand-span setting (owner Q10, default a 9th) in Settings → My instrument —
// three interval names in one row, the one-line hint, nothing clipped, no side scroll. English and Hebrew at 390 and
// 320 px; SHOT_DIR=… keeps the screenshots.
import { expect, test, type Page } from '@playwright/test';
import { clippedText, seedLearner } from './pieceScreenKit';

const noSideScroll = async (page: Page, what: string) => {
  const { sw, iw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  expect(sw, `${what}: no horizontal scroll`).toBeLessThanOrEqual(iw + 1);
};
const shot = async (page: Page, name: string) => {
  if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/${name}.png` });
};

for (const lang of ['en', 'he'] as const)
  for (const w of [390, 320])
    test(`hand span for chords (${lang}, ${w})`, async ({ page }) => {
      test.setTimeout(150_000);
      await page.setViewportSize({ width: w, height: 844 });
      await seedLearner(page, lang);
      await page.goto(`/?lang=${lang}#/settings/instrument`);
      await page.reload();
      const row = page.locator('[data-hand-span]');
      await expect(row).toBeVisible({ timeout: 60_000 });
      await expect(row).toHaveAttribute('data-hand-span', '14');
      await expect(row.locator('[role="radio"][aria-checked="true"]')).toHaveText(lang === 'en' ? '9th' : 'נונה');
      await expect(row.locator('.field-hint')).toHaveText(lang === 'en' ? 'Wider chords: you may roll them or leave out an inner note.' : 'אקורד רחב יותר: מותר לפרוט אותו או לוותר על צליל פנימי.');
      expect(await clippedText(page, '[data-hand-span]')).toEqual([]);
      await noSideScroll(page, 'settings');
      await row.scrollIntoViewIfNeeded();
      await shot(page, `p6-handspan-${lang}-${w}`);
      await row.locator('[role="radio"]').first().click();
      await expect(row).toHaveAttribute('data-hand-span', '12');
      await expect(row.locator('[role="radio"][aria-checked="true"]')).toHaveText(lang === 'en' ? 'Octave' : 'אוקטבה');
    });
