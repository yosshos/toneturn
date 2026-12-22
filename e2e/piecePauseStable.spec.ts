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

const tog = (page: Page) => page.locator('[data-piece-toggle]').boundingBox();
/** The inline-end edge (the button hangs from it: right in English, left in Hebrew). */
const endEdge = (b: { x: number; width: number }, lang: string) => Math.round(lang === 'he' ? b.x : b.x + b.width);
for (const [lang, w, h] of [['he', 390, 844], ['en', 390, 844], ['en', 1280, 800]] as const)
  test(`piece take: pause and resume do not move the score (${lang} ${w})`, async ({ page }) => {
    test.setTimeout(300_000);
    await stubMidi(page);
    await seedLearner(page, lang);
    const [id] = await preparePieces(page, lang, ['minuet-g-anh114']);
    await page.setViewportSize({ width: w, height: h });
    await page.goto(`/?lang=${lang}#/repertoire/score/${encodeURIComponent(id)}`);
    await page.reload();
    const entry = page.locator('[data-session-frame="entry"]');
    await expect(entry.or(page.locator('[data-piece-practice]')).first()).toBeVisible({ timeout: 60_000 });
    if (await entry.count()) await entry.getByRole('button').last().click();
    await expect(page.locator('[data-piece-practice]')).toBeVisible({ timeout: 60_000 });
    const shot = (n: string) => page.screenshot({ path: `docs/ps-shots/pause-${n}-${lang}-${w}.png` });
    await page.locator('[data-drill-play]').click();
    await expect(page.locator('html[data-taking]')).toHaveCount(1, { timeout: 60_000 });
    await page.waitForTimeout(400);
    await shot('1-running');
    const running = await box(page);
    const tRun = await tog(page);
    await page.locator('[data-piece-pause]').click();
    await expect(page.locator('[data-piece-paused]').or(page.locator('[data-piece-resume]')).first()).toBeAttached();
    await page.waitForTimeout(300);
    await shot('2-paused');
    const paused = await box(page);
    const tPaused = await tog(page);
    // owner 2026-12-21: the paused tempo stepper sits on the top line, never over the staff (it hid the start of bar 1), clear of Resume
    const step = await page.locator('.pc-own-top').boundingBox();
    expect(step, 'the stepper is on the top line while paused').not.toBeNull();
    expect(step!.y + step!.height, 'the stepper ends above the score').toBeLessThanOrEqual(paused.top);
    expect(await page.locator('.pl-paused').count() === 0 || !(await page.locator('.pl-paused').isVisible()), 'no floating stepper box over the score').toBe(true);
    // a locked stepper button never without its reason in words (no tooltip-only reason on a phone): one line in the paused slot
    if (await page.locator('.pc-own-top button[disabled]').count()) {
      const note = page.locator('.pc-paused-slot .own-note');
      await expect(note, 'a disabled tempo button has its reason in the paused slot').toBeVisible();
      expect(await note.evaluate((e) => e.scrollWidth <= e.clientWidth), 'the reason fits one line').toBe(true);
    }
    const rs = tPaused!;
    expect(lang === 'he' ? step!.x >= rs.x + rs.width : step!.x + step!.width <= rs.x, 'the stepper does not run under the Resume button').toBe(true);
    // owner 2026-12-21: ONE toggle button in ONE place: Pause becomes Resume where it stood (top / inline-end edge, same line)
    await expect(page.locator('[data-piece-toggle]')).toHaveCount(1);
    await expect(page.locator('[data-piece-toggle]')).toHaveAttribute('data-piece-toggle', 'paused');
    expect(tPaused!.y, 'Resume sits where Pause was').toBe(tRun!.y);
    expect(endEdge(tPaused!, lang), 'and keeps the same end edge').toBe(endEdge(tRun!, lang));
    await page.locator('[data-piece-resume]').click();
    await expect(page.locator('[data-piece-pause]')).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(300);
    await shot('3-resumed');
    const resumed = await box(page);
    const tResumed = await tog(page);
    expect(tResumed!.y).toBe(tRun!.y);
    expect(endEdge(tResumed!, lang)).toBe(endEdge(tRun!, lang));
    console.log(JSON.stringify({ running, paused, resumed }));
    expect(paused.taking, 'the paused screen keeps the take frame').toBe(true);
    expect(paused.top, 'the score does not move on Pause').toBe(running.top);
    expect(paused.h, 'the score keeps its height on Pause').toBe(running.h);
    expect(resumed.top, 'the score does not move on Resume').toBe(paused.top);
    expect(resumed.h, 'the score keeps its height on Resume').toBe(paused.h);
    for (const s of [running, paused, resumed]) {
      // (a wide screen's box is as tall as its whole systems, 2026-12-22: the size rule, not the box, fills the room there)
      expect(s.share).toBeGreaterThanOrEqual(w >= 1024 ? 0.75 : 0.85);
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
