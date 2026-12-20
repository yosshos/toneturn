// Owner 2026-12-18 (piece coach): Resume after Pause made the whole top banner shrink at once, so the score jumped. The
// paused screen now keeps the take frame (html[data-taking], ui/takeFrame.ts): running, paused and resumed (the count-in)
// put the score at the same top and the same height, and it keeps >= 85 % of the viewport. Hebrew and English, 390x844;
// screenshots in docs/ps-shots/ (not committed).
import { expect, test, type Page } from '@playwright/test';
import { preparePieces, seedLearner, stubMidi } from './pieceScreenKit';

const box = (page: Page) =>
  page.evaluate(() => {
    const r = document.querySelector('.score-view')!.getBoundingClientRect();
    return { top: Math.round(r.top), h: Math.round(r.height), share: r.height / innerHeight, taking: document.documentElement.hasAttribute('data-taking'), sh: document.documentElement.scrollHeight, ih: innerHeight };
  });

for (const lang of ['he', 'en'] as const)
  test(`piece take: pause and resume do not move the score (${lang} 390)`, async ({ page }) => {
    test.setTimeout(300_000);
    await stubMidi(page);
    await seedLearner(page, lang);
    const [id] = await preparePieces(page, lang, ['minuet-g-anh114']);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/?lang=${lang}#/repertoire/score/${encodeURIComponent(id)}`);
    await page.reload();
    const entry = page.locator('[data-session-frame="entry"]');
    await expect(entry.or(page.locator('[data-piece-practice]')).first()).toBeVisible({ timeout: 60_000 });
    if (await entry.count()) await entry.getByRole('button').last().click();
    await expect(page.locator('[data-piece-practice]')).toBeVisible({ timeout: 60_000 });
    const shot = (n: string) => page.screenshot({ path: `docs/ps-shots/pause-${n}-${lang}-390.png` });
    await page.locator('[data-drill-play]').click();
    await expect(page.locator('html[data-taking]')).toHaveCount(1, { timeout: 60_000 });
    await page.waitForTimeout(400);
    await shot('1-running');
    const running = await box(page);
    await page.locator('[data-piece-pause]').click();
    await expect(page.locator('[data-piece-paused]').or(page.locator('[data-piece-resume]')).first()).toBeAttached();
    await page.waitForTimeout(300);
    await shot('2-paused');
    const paused = await box(page);
    await page.locator('[data-piece-resume]').click();
    await expect(page.locator('[data-piece-pause]')).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(300);
    await shot('3-resumed');
    const resumed = await box(page);
    console.log(JSON.stringify({ running, paused, resumed }));
    expect(paused.taking, 'the paused screen keeps the take frame').toBe(true);
    expect(paused.top, 'the score does not move on Pause').toBe(running.top);
    expect(paused.h, 'the score keeps its height on Pause').toBe(running.h);
    expect(resumed.top, 'the score does not move on Resume').toBe(paused.top);
    expect(resumed.h, 'the score keeps its height on Resume').toBe(paused.h);
    for (const s of [running, paused, resumed]) {
      expect(s.share).toBeGreaterThanOrEqual(0.85);
      expect(s.sh).toBeLessThanOrEqual(s.ih);
    }
    await expect(page.locator('[data-piece-end]')).toHaveCount(0);
    // 2026-12-20: the big banner does not come back on Resume (nor on Pause): only the compact line and the score above / over the staff
    for (const sel of ['.pc-prog', '.pc-striprow', '.pc-stage-last', '.pc-why', '.pc-gate', '.cl-focus', '.screen-head .st-sub']) {
      expect(await page.evaluate((s) => [...document.querySelectorAll(s)].some((e) => (e as HTMLElement).offsetParent !== null), sel), `${sel} stays away after Resume`).toBe(false);
    }
    // between takes (the result waiting) and after a Pause: the same top and height
    expect(resumed.top).toBe(running.top);
  });
