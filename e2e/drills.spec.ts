import { expect, test } from '@playwright/test';
import { startLevel } from './drillLevels';

// Technique drills (spec AI): hub → family → level heat map → a run; the drill creator saves a drill to "My drills";
// drill settings persist; the Badges tab renders.
test.describe('technique drills', () => {
  test.use({ viewport: { width: 375, height: 780 } });

  test('hub, family levels, a run, settings and the creator', async ({ page }) => {
    await page.goto('/?sim=1&rubato=1#/drills');
    await expect(page.locator('[data-drills="hub"]')).toBeVisible();
    // BUILD-PLAN phase 2: no private "Today" list here any more (part of today's workout replaces it)
    await expect(page.locator('.drill-today .drill-level')).toHaveCount(0);
    await page.locator('[data-family-levels="scales"], [data-family="scales"]:not([data-family-direct])').click();
    await expect(page.locator('[data-drills="family"]')).toBeVisible();
    await startLevel(page, 'scales-1');
    await expect(page.locator('[data-drills="run"] .drill-staff svg').first()).toBeVisible();
    // 0.88 rubato first: a new item opens in free time; "Skip to tempo" goes to the timed take.
    await expect(page.locator('[data-rubato-stage="free"]')).toBeVisible();
    await page.locator('[data-rubato-skip]').click();
    await expect(page.locator('[data-drill-play]')).toBeVisible();
    await page.locator('.screen-head > :is(.icon-btn, .k-ib)').first().click();
    await page.locator('.screen-head > :is(.icon-btn, .k-ib)').first().click();
    // Settings: key order → chromatic.
    await page.locator('[data-drills-settings]').click();
    await page.getByRole('radio', { name: /Chromatic ↑/ }).click();
    await expect(page.getByRole('radio', { name: /Chromatic ↑/ })).toHaveAttribute('aria-checked', 'true');
    await page.locator('.screen-head > :is(.icon-btn, .k-ib)').first().click();
    // Creator: degrees → save → listed under My drills.
    await page.locator('[data-drills-create]').click();
    await page.locator('[data-creator] input').first().fill('Thirds');
    await page.locator('[data-creator-degrees]').fill('1 3 2 4 3 5 4 6');
    await expect(page.locator('[data-creator] .drill-staff svg').first()).toBeVisible();
    await page.locator('[data-creator-save]').click();
    await expect(page.locator('[data-drills="hub"]')).toContainText('Thirds');
  });

  test('guitar: switch instrument, families by genre, a drill shows as tab', async ({ page }) => {
    await page.goto('/?sim=1#/drills');
    await page.locator('[data-inst="guitar"]').click();
    await expect(page.locator('[data-family="g-chords"]')).toBeVisible();
    await expect(page.locator('[data-family="scales"]')).toHaveCount(0);
    await page.locator('[data-family-levels="g-lead"], [data-family="g-lead"]:not([data-family-direct])').click();
    await page.locator('[data-level-start]').first().click();
    await expect(page.locator('[data-drills="run"] .drill-tab svg').first()).toBeVisible();
    await page.locator('.screen-head > :is(.icon-btn, .k-ib)').first().click();
    await page.locator('.screen-head > :is(.icon-btn, .k-ib)').first().click();
    // SPEC-STYLE-FOCUS §2: every style is open from the first day (no add-on locks); Flamenco is listed without picking it.
    await expect(page.locator('[data-family="g-flamenco"]')).toBeVisible();
  });

  // SPEC-BADGES B3/B4 (9c1df554): the old "Awards" tab is now "Badges" (Stats.tsx OLD_TAB maps awards → badges); its
  // panel holds the badge shelf (empty or with earned badges).
  test('the Badges tab shows the badge shelf', async ({ page }) => {
    await page.goto('/?sim=1#/skills');
    await page.locator('#ps-tab-badges').click();
    await expect(page.locator('#ps-panel-badges')).toBeVisible();
    await expect(page.locator('#ps-panel-badges [data-badge-shelf]')).toBeVisible();
  });
});
