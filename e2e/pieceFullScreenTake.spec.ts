// Owner 2026-12-15 (like Piano Marvel): from the count-in through the play the score takes the screen — everything above it
// steps aside except the count-in cue and Pause/Stop; the task line, reason, hint, issue and touch lines come back with the
// result. A piece take in three states (ready, running, after), Hebrew and English, 390x844 and 1280x800: the score takes
// >= 85 % of the viewport height while running. Screenshots go to docs/fix-shots/ (not committed).
import { expect, test, type Page } from '@playwright/test';
import { playPassage, preparePieces, seedLearner, stubMidi } from './pieceScreenKit';

const scoreShare = (page: Page) =>
  page.evaluate(() => {
    const r = document.querySelector('.score-view')!.getBoundingClientRect();
    return { share: r.height / innerHeight, h: Math.round(r.height), ih: innerHeight, sh: document.documentElement.scrollHeight };
  });
const visible = (page: Page, sel: string) =>
  page.evaluate((sel) => [...document.querySelectorAll(sel)].some((e) => (e as HTMLElement).offsetParent !== null && getComputedStyle(e).display !== 'none'), sel);

for (const lang of ['he', 'en'] as const)
  for (const [w, h] of [[390, 844], [1280, 800]] as const)
    test(`piece take: the score fills the screen while running (${lang} ${w})`, async ({ page }) => {
      test.setTimeout(300_000);
      await stubMidi(page);
      await seedLearner(page, lang);
      const [id] = await preparePieces(page, lang, ['minuet-g-anh114']);
      await page.setViewportSize({ width: w, height: h });
      await page.goto(`/?lang=${lang}#/repertoire/score/${encodeURIComponent(id)}`);
      await page.reload();
      // the session frame's entry page (Start) comes first; its screenshot is the "ready" state of the take frame
      const entry = page.locator('[data-session-frame="entry"]');
      await expect(entry.or(page.locator('[data-piece-practice]')).first()).toBeVisible({ timeout: 60_000 });
      if (await entry.count()) {
        await page.screenshot({ path: `docs/fix-shots/take-0-entry-${lang}-${w}.png` });
        await entry.getByRole('button').last().click();
      }
      await expect(page.locator('[data-piece-practice]')).toBeVisible({ timeout: 60_000 });
      const shot = (n: string) => page.screenshot({ path: `docs/fix-shots/take-${n}-${lang}-${w}.png` });
      await shot('1-ready');
      const ready = await scoreShare(page);
      // running: Play, then the count-in and the take
      await page.locator('[data-drill-play]').click();
      await expect(page.locator('[data-take-running]')).toBeVisible({ timeout: 60_000 });
      await page.waitForTimeout(400);
      await shot('2-running');
      const run = await scoreShare(page);
      for (const sel of ['.pc-task', '.pl-line', '.pc-why', '.pc-coach-row', '.cl-focus', '.pc-issue', '.touch-lines']) expect(await visible(page, sel), `${sel} hidden while running`).toBe(false);
      expect(await visible(page, '[data-piece-pausebar]'), 'pause bar stays').toBe(true);
      expect(run.share, `score share while running (ready ${ready.share.toFixed(2)})`).toBeGreaterThanOrEqual(0.85);
      expect(run.sh).toBeLessThanOrEqual(run.ih);
      // after: the result, and everything is back
      await playPassage(page, { id, wrong: true });
      await page.waitForTimeout(500);
      await shot('3-after');
      await expect(page.locator('[data-take-running]')).toHaveCount(0);
      expect(await visible(page, '.pc-task'), 'task line back with the result').toBe(true);
    });
