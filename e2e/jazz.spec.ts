import { expect, test } from '@playwright/test';
import { lessonComplete } from './debrief';

// The first lesson of the day shows the streak screen over the recap; dismiss it whenever it is in the way.
test.beforeEach(async ({ page }) => {
  await page.addLocatorHandler(page.locator('.streak-celebrate, [data-streak-sheet]'), async () => {
    await page.locator('.streak-celebrate .btn.primary, [data-streak-continue]').first().click();
  });
});

for (const [n, name] of [
  ['24', 'Jazz 1'],
  ['25', 'Songs you know'],
] as const) {
  test(`${name} (lesson ${n}, simulator) runs to the end`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.goto('/?sim=1&unlock=all#/path');
    // The ?unlock=all list numbers lessons by LESSON_ORDER, which grows as lessons are inserted: match the title only.
    await page.getByRole('button', { name: new RegExp(`^\\d+\\. ${name}`) }).click();
    await page.getByRole('button', { name: 'Use my voice & start' }).click();
    await page.getByRole('button', { name: 'Skip intro' }).click();
    await expect(lessonComplete(page)).toBeVisible({ timeout: 220_000 });
    await expect(page.locator('.recap-row')).toHaveCount(5);
    await page.screenshot({ path: `test-results/lesson-${n}-recap.png` });
  });
}
