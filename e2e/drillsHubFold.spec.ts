import { expect, test } from '@playwright/test';

// Polish 2026-12-08 (the approved chrome preview): each Drills hub group shows its first families, the rest behind
// "Show all (N)"; an opened group stays open on this device. This spec starts as a new player (no group opened yet).
test.use({ storageState: { cookies: [], origins: [] } });

test('a hub group folds behind "Show all", opens in place and stays open after a reload', async ({ page }) => {
  await page.goto('/?unlock=all#/drills');
  const tech = page.locator('[data-drill-topic="technique"]');
  await expect(tech.locator('[data-family]').first()).toBeVisible({ timeout: 45_000 });
  const more = page.locator('[data-topic-more="technique"]');
  await expect(more).toBeVisible();
  const folded = await tech.locator('[data-family]').count();
  expect(folded).toBeLessThanOrEqual(4);
  await more.click();
  await expect(more).toHaveCount(0);
  expect(await tech.locator('[data-family]').count()).toBeGreaterThan(folded);
  await page.reload();
  await expect(tech.locator('[data-family]').first()).toBeVisible({ timeout: 45_000 });
  await expect(page.locator('[data-topic-more="technique"]')).toHaveCount(0);
});

test('Hebrew: area names on the chips stay English in <bdi>, "All" is translated', async ({ page }) => {
  await page.goto('/?unlock=all&lang=he#/drills');
  await expect(page.locator('[data-topic="all"]')).toHaveText(/^הכו?ל$/, { timeout: 45_000 });
  await expect(page.locator('[data-topic="technique"] bdi[data-axis]')).toHaveText('Technique');
});
