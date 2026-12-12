import { expect, test } from '@playwright/test';

// SPEC-PRACTICE-BY-SUBAREA v2 §2 (B2): on the piano, By topic is the tree. In the "All" view each sub-area shows its first
// exercise rows, the rest behind "N more exercises"; an opened sub-area stays open on this device. This spec starts as a
// new player (nothing opened yet).
test.use({ storageState: { cookies: [], origins: [] } });

test('a sub-area folds behind "N more exercises", opens in place and stays open after a reload', async ({ page }) => {
  await page.goto('/?unlock=all#/drills');
  const scales = page.locator('[data-tree-sub="scales"]');
  await expect(scales.locator('[data-exercise]').first()).toBeVisible({ timeout: 45_000 });
  const more = page.locator('[data-tree-more="scales"]');
  await expect(more).toBeVisible();
  const folded = await scales.locator('[data-exercise]').count();
  expect(folded).toBeLessThanOrEqual(3);
  await more.click();
  await expect(more).toHaveCount(0);
  expect(await scales.locator('[data-exercise]').count()).toBeGreaterThan(folded);
  await page.reload();
  await expect(scales.locator('[data-exercise]').first()).toBeVisible({ timeout: 45_000 });
  await expect(page.locator('[data-tree-more="scales"]')).toHaveCount(0);
});

test('Hebrew: area names on the chips stay English in <bdi> (Repertoire too), "All" is translated; rows are named, not family titles', async ({ page }) => {
  await page.goto('/?unlock=all&lang=he#/drills');
  await expect(page.locator('[data-topic="all"]')).toHaveText(/^הכו?ל$/, { timeout: 45_000 });
  await expect(page.locator('[data-topic="technique"] bdi[data-axis]')).toHaveText('Technique');
  await expect(page.locator('[data-topic="repertoire"] bdi[data-axis]')).toHaveText('Repertoire');
  await page.locator('[data-topic="improv"]').click();
  // Licks and My phrases live in Improvisation › vocabulary; the band studio in lines (owner Q2)
  await expect(page.locator('[data-tree-sub="vocabulary"] [data-tree-extra="licks"]')).toBeVisible();
  await expect(page.locator('[data-tree-sub="vocabulary"] [data-tree-extra="phrases"]')).toBeVisible();
  await expect(page.locator('[data-tree-sub="lines"] [data-tree-extra="studio"]')).toBeVisible();
  await expect(page.locator('[data-exercise="k-bebop@vocabulary"] b')).toContainText('קווי ביבופ');
});
