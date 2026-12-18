import { expect, test } from '@playwright/test';
import { lessonComplete } from './debrief';

// The first lesson of the day shows the streak screen over the recap; dismiss it whenever it is in the way.
test.beforeEach(async ({ page }) => {
  await page.addLocatorHandler(page.locator('.streak-celebrate, [data-streak-sheet]'), async () => {
    await page.locator('.streak-celebrate .btn.primary, [data-streak-continue]').first().click();
  });
});

// SPEC-SUNG-TIME §4.6 (36aac3b3c): a sung run is drawn on the staff with the sung pitch line — the staff carries the
// contour, so the old dot contour (.run-contour) is gone; the run's one-line summary stays under it after a take.
test.describe('riffs & runs', () => {
  test('Riffs & runs (simulator): name runs by voice, sing three back on the staff with a per-run summary', async ({ page }) => {
    test.setTimeout(180_000);
    await page.goto('/?sim=1&unlock=all#/path');
    await page.getByRole('button', { name: /^\d+\. Riffs & runs/ }).click();
    await page.getByRole('button', { name: 'Use my voice & start' }).click();
    await page.getByRole('button', { name: 'Skip intro' }).click();
    await expect(page.locator('.run-targets [data-sung-staff], [data-sung-staff]').first()).toBeVisible({ timeout: 90_000 });
    await expect(page.locator('.run-summary').first()).toBeVisible({ timeout: 60_000 });
    await page.screenshot({ path: 'test-results/runs-contour.png' });
    await expect(lessonComplete(page)).toBeVisible({ timeout: 150_000 });
    await expect(page.locator('[data-sf-fact="accuracy"]')).toContainText('4/5');
  });

  test('Runs workshop card opens a slow → fast session', async ({ page }) => {
    // IA 2026-12-07: the practice rooms sit under Progress › Overview › What's next › Practice rooms and topics.
    await page.goto('/?sim=1#/path');
    await page.locator('[data-next-rooms]').click();
    await page.locator('[data-px="rooms"] > summary').click();
    const card = page.getByRole('button', { name: /Runs workshop/ });
    await expect(card).toContainText('Level 1');
    await card.click();
    await page.getByRole('button', { name: /Use my voice & start|Buttons instead/ }).first().click();
    await expect(page.locator('[data-sung-staff]').first()).toBeVisible({ timeout: 60_000 });
  });
});
