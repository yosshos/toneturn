// Owner 2026-12-18: the studios end without a SessionFrame, so a level-up they raised showed only at the next app start. Their
// Back now runs the shared session-end write (ui/session/ExitLevelUp.tsx useExitMoment), shows the level-up moment when one was
// written, and only then leaves. With nothing to show it leaves at once (a write that fails never traps the learner).
import { expect, test } from '@playwright/test';
import { seedLearner } from './pieceScreenKit';

for (const lang of ['en', 'he'] as const)
  test(`improvisation studio: Back leaves through the shared exit host when no level-up waits (${lang} 390)`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 390, height: 844 });
    await seedLearner(page, lang);
    await page.goto(`/?unlock=all&lang=${lang}#/improv`);
    await expect(page.locator('[data-improv-studio]')).toBeVisible({ timeout: 60_000 });
    await page.locator('[data-improv-studio] .screen-head .icon-btn').first().click();
    await expect(page.locator('[data-improv-studio]')).toHaveCount(0, { timeout: 10_000 });
    await expect(page.locator('[data-level-up]')).toHaveCount(0);
  });
