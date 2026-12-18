import type { Locator, Page } from '@playwright/test';

/**
 * Finds a level card on a Drills family page. The page folds a row's steps in bands (docs/mock-drills-levels.html):
 * Review is one line ("First steps · N steps"), Above shows two steps then "N more steps". A step outside the shown ones
 * sits under the fold of its band, so this opens the folds one by one until the card is there, then scrolls to it.
 */
export const revealLevel = async (page: Page, level: string): Promise<Locator> => {
  const card = page.locator(`[data-level="${level}"]`);
  const folds = page.locator('[data-band-fold], [data-band-more]');
  // the family page has drawn its rows (a card or a fold) before anything is counted
  await page.locator('[data-level], [data-band-fold], [data-band-more]').first().waitFor();
  for (let i = 0; i < 4 && (await card.count()) === 0 && (await folds.count()) > 0; i++) await folds.first().click();
  await card.scrollIntoViewIfNeeded();
  return card;
};

/** Opens the level's card (when it is not open) and presses its "Start". */
export const startLevel = async (page: Page, level: string) => {
  const start = page.locator(`[data-level-start="${level}"]`);
  const card = await revealLevel(page, level);
  if ((await card.getAttribute('aria-expanded')) !== 'true') await card.click();
  await start.click();
};
