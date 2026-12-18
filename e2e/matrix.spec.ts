import { expect, test } from '@playwright/test';
import { lessonComplete } from './debrief';
import { openPath } from './practice';

// The first lesson of the day shows the streak screen over the recap; dismiss it whenever it is in the way.
test.beforeEach(async ({ page }) => {
  await page.addLocatorHandler(page.locator('.streak-celebrate, [data-streak-sheet]'), async () => {
    await page.locator('.streak-celebrate .btn.primary, [data-streak-continue]').first().click();
  });
});

test('Note sequences (lesson 22, simulator): names ↔ degrees ↔ sound in sequences', async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto('/?sim=1&unlock=all#/path');
  await page.getByRole('button', { name: /^\d+\. Note sequences/ }).click();
  await page.getByRole('button', { name: 'Use my voice & start' }).click();
  await page.getByRole('button', { name: 'Skip intro' }).click();
  await expect(page.locator('.ask')).toContainText(/Which notes|which degrees/i, { timeout: 60_000 });
  await expect(lessonComplete(page)).toBeVisible({ timeout: 200_000 });
  await page.screenshot({ path: 'test-results/note-sequences-recap.png' });
  await expect(page.locator('.recap-row')).toHaveCount(5);
});

test('Note sequences in Buttons mode: note-name keypad', async ({ page }) => {
  await page.goto('/?unlock=all');
  await page.getByRole('radio', { name: 'Buttons' }).click();
  await openPath(page);
  await page.getByRole('button', { name: /^\d+\. Note sequences/ }).click();
  await page.getByRole('button', { name: 'Skip intro' }).click();
  await expect(page.locator('.seq-key[data-note]')).toHaveCount(7, { timeout: 60_000 });
  await page.screenshot({ path: 'test-results/note-keypad.png' });
});
