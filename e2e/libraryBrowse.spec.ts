// The classical library screen (SPEC-DESIGN-PASS §8, 2026-12-08): one search, the filter bar (Level · Composer ·
// Filters as sheets), the composer strip with portraits, folding level sections (one open, remembered), a composer's page
// grouped by collection, numeric order, and no horizontal overflow on a phone (320 px).
import { expect, test } from '@playwright/test';

for (const lang of ['en', 'he'] as const)
  test(`classical library: levels fold, filter sheets, composer page, search (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/?unlock=all&lang=${lang}#/classical`);
    const lib = page.locator('[data-classical-library]');
    await expect(lib).toBeVisible({ timeout: 60_000 });
    // no wall of chips: one filter bar of three chips; the filters sheet is closed
    await expect(page.locator('[data-library-bar] .k-chip')).toHaveCount(3);
    await expect(page.locator('[data-library-filters]')).toHaveCount(0);

    // one level section open (the first, before any level); owner 2026-12-19: its Pieces and Études sub-lists, the first 4
    // rows each, then each sub-list's own "Show all"
    const open = page.locator('[data-library-level-group] [aria-expanded="true"]');
    await expect(open).toHaveCount(1);
    const lv0 = page.locator('[data-library-level-group="0"]');
    await expect(lv0.locator('[data-library-sub]')).toHaveCount(2);
    expect(await lv0.locator('[data-library-item]').count()).toBeLessThanOrEqual(8);
    await lv0.locator('[data-library-more="0:p"]').click();
    expect(await lv0.locator('[data-library-item]').count()).toBeGreaterThan(8);
    // open Level 1: remembered after a reload
    await page.locator('[data-library-lv-toggle="1"]').click();
    await expect(page.locator('[data-library-level-group="1"] [data-library-item]').first()).toBeVisible();
    await page.reload();
    await expect(page.locator('[data-library-level-group="1"] [data-library-item]').first()).toBeVisible();

    // the Level sheet: pick Level 2 → only that section, open; a removable chip under the bar
    await page.locator('[data-library-level-chip] button').click();
    await page.locator('[data-library-level-pick="2"]').click();
    await expect(page.locator('[data-library-level-group]')).toHaveCount(1);
    await expect(page.locator('[data-library-level-group="2"] [data-library-item]').first()).toBeVisible();
    await expect(page.locator('[data-library-active-chip="level"]')).toBeVisible();
    await page.locator('[data-library-active-chip="level"] .k-chip-x').click();
    await expect(page.locator('[data-library-level-group]').nth(2)).toBeVisible();

    // the composer strip → Bach's page, grouped by collection; the view comes back after a reload
    await page.locator('.lb-strip [data-library-composer-open="Bach"]').click();
    await expect(page.locator('[data-library-composer="Bach"]')).toBeVisible();
    expect(await page.locator('[data-library-collection]').count()).toBeGreaterThan(2);
    await page.reload();
    await expect(page.locator('[data-library-composer="Bach"]')).toBeVisible();
    await page.locator('[data-library-active-chip="composer"] .k-chip-x').click();
    await expect(page.locator('[data-library-composer="Bach"]')).toHaveCount(0);

    // search: a catalogue number written without a space, a composer, nothing found, reset
    const search = page.locator('[data-library-search]');
    await search.fill('bwv846');
    await expect(page.locator('[data-library-results] [data-library-item]').first()).toBeVisible();
    await search.fill(lang === 'he' ? 'שופן' : 'chopin');
    await expect(page.locator('[data-library-results] [data-library-composer-open="Chopin"]')).toBeVisible();
    await search.fill('zzzq');
    await expect(page.locator('[data-library-empty]')).toBeVisible();
    await page.locator('[data-library-reset]').click();
    await expect(search).toHaveValue('');

    // the Filters sheet: études only → a chip under the bar; two filters → "Clear all"
    await page.locator('[data-library-filter] button').click();
    await page.locator('[data-library-type="etude"] button').click();
    await page.locator('[data-library-essential] button').click();
    await page.locator('[data-library-filters-done]').click();
    await expect(page.locator('[data-library-active-chip="type"]')).toBeVisible();
    await page.locator('[data-library-clear-all]').click();
    await expect(page.locator('[data-library-active]')).toHaveCount(0);

    // nothing spills sideways, even at 320 px
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 720 });
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(over).toBeLessThanOrEqual(1);
    }
  });
