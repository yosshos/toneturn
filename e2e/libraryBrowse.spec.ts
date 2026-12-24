// Repertoire's Classical tab (owner-approved mockup 2026-12-24, layout A): the row that chooses the list (My pieces, the levels), the
// list in its two halves, a composer's page grouped by collection, the filters over every level, the search, and no horizontal
// overflow on a phone (320 px). The choice comes back after a reload.
import { expect, test } from '@playwright/test';
import { repSearch } from './repSearch';

for (const lang of ['en', 'he'] as const)
  test(`classical library: the levels, the short exercises, composer page, filters, search (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/?unlock=all&lang=${lang}#/classical`);
    const lib = page.locator('[data-classical-library]');
    await expect(lib).toBeVisible({ timeout: 60_000 });
    await expect(page.locator('[data-library-level]')).toHaveCount(9);
    await expect(page.locator('[data-library-filters]')).toHaveCount(0);

    // one level on show (the one worked toward: the first, before any piece), its Pieces first, eight rows, then "Show all N"
    const list = page.locator('[data-library-level-group]');
    await expect(list).toHaveCount(1);
    await expect(list).toHaveAttribute('data-library-level-group', '0');
    expect(await list.locator('[data-library-item]').count()).toBeLessThanOrEqual(9);
    await list.locator('[data-library-more]').click();
    expect(await list.locator('[data-library-item]').count()).toBeGreaterThan(9);
    // its Études, one press away
    await list.locator('[data-rep-halves] button').nth(1).click();
    await expect(list.locator('[data-library-etude]').first()).toBeVisible();
    // Level 1: the exercises too short to count are one row that opens; the level is remembered after a reload
    await page.locator('[data-library-level="1"] button').click();
    await list.locator('[data-rep-halves] button').nth(1).click();
    await expect(list.locator('[data-library-item="czerny-821-01"]')).toHaveCount(0);
    await list.locator('[data-rep-fold]').click();
    await expect(list.locator('[data-library-item="czerny-821-01"]')).toBeVisible();
    await page.reload();
    await expect(list).toHaveAttribute('data-library-level-group', '1');

    // the composers → Bach's page, grouped by collection; the view comes back after a reload
    await page.locator('[data-library-filter]').click();
    await page.locator('[data-library-composer-chip] button').click();
    await page.locator('[data-library-composer-open="Bach"]').click();
    await expect(page.locator('[data-library-composer="Bach"]')).toBeVisible();
    expect(await page.locator('[data-library-collection]').count()).toBeGreaterThan(2);
    await page.reload();
    await expect(page.locator('[data-library-composer="Bach"]')).toBeVisible();
    await page.locator('[data-library-active-chip="composer"] .k-chip-x').click();
    await expect(page.locator('[data-library-composer="Bach"]')).toHaveCount(0);

    // search: a catalogue number written without a space, a composer, nothing found, reset
    const search = await repSearch(page, 'library');
    await search.fill('bwv846');
    await expect(page.locator('[data-library-results] [data-library-item]').first()).toBeVisible();
    await search.fill(lang === 'he' ? 'שופן' : 'chopin');
    await expect(page.locator('[data-library-results] [data-library-composer-open="Chopin"]')).toBeVisible();
    await search.fill('zzzq');
    await expect(page.locator('[data-library-empty]')).toBeVisible();
    await page.locator('[data-library-reset]').click();
    await expect(search).toHaveValue('');

    // the Filters sheet: études only → a chip under the bar; two filters → "Clear all"
    await page.locator('[data-library-filter]').click();
    await page.locator('[data-library-type="etude"] button').click();
    await page.locator('[data-library-essential] button').click();
    await page.locator('[data-library-filters-done]').click();
    await expect(page.locator('[data-library-active-chip="type"]')).toBeVisible();
    await expect.poll(() => list.count()).toBeGreaterThan(3); // a filter looks over every level, wherever the list stood
    await page.locator('[data-library-clear-all]').click();
    await expect(page.locator('[data-library-active]')).toHaveCount(0);

    // nothing spills sideways, even at 320 px
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 720 });
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(over).toBeLessThanOrEqual(1);
    }
  });
