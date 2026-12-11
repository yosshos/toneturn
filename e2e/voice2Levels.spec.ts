import { expect, test, type Page } from '@playwright/test';

// SPEC-VOICE-2 §7 stages 10a and 10d: every new Time and Harmony level opens in the simulator, a take runs to its
// result, and the ready, during-the-take and result screens fit one phone (320 × 720 and 390 × 844) without scrolling, in en and he.

const TIME = [2411, 2412, 2413, 2414, 2415, 2416];
const HARMONY = [2421, 2422, 2423, 2424, 2425];

/** The fit problems, measured only while `while` (a selector) is on the page: null when it is gone (review round 2: the
 *  during-take screen, measured while its stop button is showing). */
async function problems(page: Page, whileSel?: string): Promise<string[] | null> {
  return page.evaluate((sel) => {
    if (sel && !document.querySelector(sel)) return null;
    const out: string[] = [];
    const banner = document.querySelector('.sim-banner') as HTMLElement | null;
    if (banner) banner.style.display = 'none';
    if (document.documentElement.scrollWidth > document.documentElement.clientWidth + 1) out.push(`wide ${document.documentElement.scrollWidth}`);
    const over = document.scrollingElement!.scrollHeight - innerHeight;
    if (over > 2) out.push(`taller by ${over}`);
    if (banner) banner.style.display = '';
    return out;
  }, whileSel);
}

for (const [w, h] of [
  [320, 720],
  [390, 844],
] as const)
  test.describe(`${w}x${h}`, () => {
    test.use({ viewport: { width: w, height: h }, hasTouch: true });
    for (const lang of ['en', 'he'] as const) {
      for (const lv of TIME)
        test(`voice 2 time level ${lv} runs and fits one screen (${lang})`, async ({ page }) => {
          await page.goto(`/?sim=1&unlock=all&lang=${lang}&vlevel=${lv}#/vocal`);
          const play = page.locator('.mini-gate .btn.take-btn, .gate-play, [data-gate-play]').first();
          if (await play.isVisible({ timeout: 8000 }).catch(() => false)) await play.click();
          const sing = page.locator('.vtimed .btn.take-btn').first();
          await expect(sing).toBeVisible({ timeout: 60_000 });
          expect(await problems(page), 'ready screen').toEqual([]);
          await sing.click();
          const stop = '.vtimed .btn.take-btn.take-btn-stop';
          await expect(page.locator(stop).first()).toBeVisible({ timeout: 30_000 });
          expect(await problems(page, stop), 'during the take').toEqual([]);
          await expect(page.locator('.vt-result')).toBeVisible({ timeout: 90_000 });
          expect(await problems(page), 'result screen').toEqual([]);
          await page.screenshot({ path: `test-results/voice2-${lv}-${lang}-${w}.png` });
        });
      for (const lv of HARMONY)
        test(`voice 2 harmony level ${lv} runs and fits one screen (${lang})`, async ({ page }) => {
          await page.goto(`/?sim=1&unlock=all&lang=${lang}&vlevel=${lv}#/vocal`);
          const play = page.locator('.mini-gate .btn.take-btn, .gate-play, [data-gate-play]').first();
          if (await play.isVisible({ timeout: 8000 }).catch(() => false)) await play.click();
          const sing = page.locator('.vocal-actions .btn.take-btn').first();
          await expect(sing).toBeVisible({ timeout: 60_000 });
          expect(await problems(page), 'ready screen').toEqual([]);
          await sing.click();
          const stop = '.vocal-actions .btn.take-btn.take-btn-stop';
          await expect(page.locator(stop).first()).toBeVisible({ timeout: 30_000 });
          expect(await problems(page, stop), 'during the take').toEqual([]);
          await expect(page.locator('.take-card')).toBeVisible({ timeout: 90_000 });
          expect(await problems(page), 'result screen').toEqual([]);
          await page.screenshot({ path: `test-results/voice2-${lv}-${lang}-${w}.png` });
        });
    }
  });
