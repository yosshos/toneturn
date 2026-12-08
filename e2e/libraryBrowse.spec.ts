// The classical library screen (library-ui spec 2026-12-08): one search, By level / By composer, one Filter button, the
// view restored after leaving and coming back, and no horizontal overflow on a phone.
import { expect, test } from '@playwright/test';

for (const lang of ['en', 'he'] as const)
  test(`classical library: browse by level and by composer, search, filter (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/?unlock=all&lang=${lang}#/classical`);
    const lib = page.locator('[data-classical-library]');
    await expect(lib).toBeVisible({ timeout: 60_000 });
    // no wall of chips: the filters are closed behind one button
    await expect(page.locator('[data-library-filters]')).toHaveCount(0);
    await expect(page.locator('.c2-lib .chip')).toHaveCount(0);

    // By level: a section per level, folded to its first rows, "Show all" opens it
    await expect(page.locator('[data-library-level-group="0"]')).toBeVisible();
    const lv1 = page.locator('[data-library-level-group="1"]');
    const folded = await lv1.locator('[data-library-item]').count();
    expect(folded).toBeLessThanOrEqual(6);
    await lv1.locator('[data-library-more="1"]').click();
    await expect.poll(() => lv1.locator('[data-library-item]').count()).toBeGreaterThan(folded);

    // By composer: tiles by period → Bach's page, grouped by collection
    await page.locator('[data-library-mode="composer"]').click();
    await expect(page.locator('[data-library-period-group="baroque"]')).toBeVisible();
    await page.locator('[data-library-composer-open="Bach"]').click();
    await expect(page.locator('[data-library-composer="Bach"]')).toBeVisible();
    expect(await page.locator('[data-library-collection]').count()).toBeGreaterThan(2);
    // the view comes back after a reload (never lose progress)
    await page.reload();
    await expect(page.locator('[data-library-composer="Bach"]')).toBeVisible();
    // Back on a composer's page returns to the composers
    await page.locator('.c2-lib .screen-head .icon-btn').first().click();
    await expect(page.locator('[data-library-period-group="baroque"]')).toBeVisible();

    // search: a catalogue number written without a space, then nothing found, then clear
    const search = page.locator('[data-library-search]');
    await search.fill('bwv846');
    await expect(page.locator('[data-library-results]')).toBeVisible();
    await expect(page.locator('[data-library-results] [data-library-item]').first()).toBeVisible();
    await search.fill(lang === 'he' ? 'שופן' : 'chopin');
    await expect(page.locator('[data-library-results] [data-library-composer-open="Chopin"]')).toBeVisible();
    await search.fill('zzzq');
    await expect(page.locator('[data-library-empty]')).toBeVisible();
    await page.locator('[data-library-reset]').click();
    await expect(search).toHaveValue('');

    // one Filter button: études only
    await page.locator('[data-library-filter]').click();
    await page.locator('[data-library-type="etude"]').click();
    await page.locator('[data-library-mode="level"]').click();
    await expect(page.locator('.cl2-fcount')).toHaveText('1');
    const titles = await page.locator('[data-library-item] small').allInnerTexts();
    expect(titles.length).toBeGreaterThan(0);
    for (const t of titles) expect(t).toMatch(lang === 'he' ? /אטיוד/ : /Étude/);

    // nothing spills sideways on a phone
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(over).toBeLessThanOrEqual(1);
  });
