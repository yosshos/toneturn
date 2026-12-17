// Owner 2026-12-15 (like Piano Marvel), again 2026-12-18 ("the top part takes more than a third of the height"): while a
// take plays — the timed take from its count-in AND the untimed wait pass of a hand or a no-tempo stage — the score takes
// the screen: everything above it steps aside except ONE compact line (what + tempo) and Pause on that line's end; the
// reason, hint, issue, touch lines, listen row and header come back with the result, a Pause or the end. One flag
// (html[data-taking], ui/takeFrame.ts) drives both modes. A piece take in its states (ready, running, after, a wait pass
// running), Hebrew and English, 390x844 and 1280x800: the score takes >= 85 % of the viewport height while a take plays,
// and the whole page never scrolls. Screenshots go to docs/mt-shots/ (not committed).
import { expect, test, type Page } from '@playwright/test';
import { playPassage, preparePieces, seedLearner, stubMidi } from './pieceScreenKit';

const scoreShare = (page: Page) =>
  page.evaluate(() => {
    const r = document.querySelector('.score-view')!.getBoundingClientRect();
    const t = document.querySelector('.pc-task') as HTMLElement | null;
    return { share: r.height / innerHeight, h: Math.round(r.height), ih: innerHeight, sh: document.documentElement.scrollHeight, top: Math.round(r.top), task: t ? Math.round(t.getBoundingClientRect().height) : 0 };
  });
const visible = (page: Page, sel: string) =>
  page.evaluate((sel) => [...document.querySelectorAll(sel)].some((e) => (e as HTMLElement).offsetParent !== null && getComputedStyle(e).display !== 'none'), sel);
const hiddenWhileTaking = ['.pl-line', '.pc-why', '.pc-coach-row', '.cl-focus', '.pc-issue', '.touch-lines', '.pc-prog', '.pc-striprow', '.pc-stage-last'];

for (const lang of ['he', 'en'] as const)
  for (const [w, h] of [[390, 844], [1280, 800]] as const)
    test(`piece take: the score fills the screen while a take plays (${lang} ${w})`, async ({ page }) => {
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
      if (await entry.count()) await entry.getByRole('button').last().click();
      await expect(page.locator('[data-piece-practice]')).toBeVisible({ timeout: 60_000 });
      const shot = (n: string) => page.screenshot({ path: `docs/mt-shots/pn-take-${n}-${lang}-${w}.png` });
      await shot('1-ready');
      const ready = await scoreShare(page);
      expect(await page.evaluate(() => document.documentElement.hasAttribute('data-taking')), 'no take plays on the ready screen').toBe(false);
      // running: Play, then the count-in and the take
      await page.locator('[data-drill-play]').click();
      await expect(page.locator('html[data-taking]')).toHaveCount(1, { timeout: 60_000 });
      await page.waitForTimeout(400);
      await shot('2-running');
      const run = await scoreShare(page);
      for (const sel of hiddenWhileTaking) expect(await visible(page, sel), `${sel} hidden while a take plays`).toBe(false);
      expect(await visible(page, '[data-piece-pausebar]'), 'pause bar stays').toBe(true);
      expect(await visible(page, '.pc-task'), 'the one compact line (what + tempo) stays').toBe(true);
      expect(run.task, 'the compact line is one row').toBeLessThanOrEqual(34);
      expect(run.share, `score share while running (ready ${ready.share.toFixed(2)})`).toBeGreaterThanOrEqual(0.85);
      expect(run.sh).toBeLessThanOrEqual(run.ih);
      // after: the result, and everything is back
      await playPassage(page, { id, wrong: true });
      await page.waitForTimeout(500);
      await shot('3-after');
      await expect(page.locator('html[data-taking]')).toHaveCount(0);
      expect(await visible(page, '.pc-task'), 'task line back with the result').toBe(true);
      // the untimed wait pass that follows (hands separate / no tempo): a first key starts it, and it shrinks the top the same
      await expect(page.locator('[data-wait-mode]')).toBeVisible({ timeout: 30_000 });
      await page.evaluate(async () => {
        const acc = await navigator.requestMIDIAccess();
        const input = [...acc.inputs.values()][0] as unknown as { onmidimessage: null | ((e: { data: Uint8Array; timeStamp: number }) => void) };
        input.onmidimessage?.({ data: new Uint8Array([0x90, 72, 80]), timeStamp: performance.now() });
        setTimeout(() => input.onmidimessage?.({ data: new Uint8Array([0x80, 72, 0]), timeStamp: performance.now() }), 120);
      });
      await expect(page.locator('html[data-taking]')).toHaveCount(1, { timeout: 10_000 });
      await page.waitForTimeout(500);
      await shot('4-wait-pass');
      const wait = await scoreShare(page);
      for (const sel of hiddenWhileTaking) expect(await visible(page, sel), `${sel} hidden during the wait pass`).toBe(false);
      expect(await visible(page, '[data-score-legend]'), 'the marks legend stays with a wait pass').toBe(true);
      expect(wait.share, 'score share during a wait pass').toBeGreaterThanOrEqual(0.8);
      expect(wait.sh).toBeLessThanOrEqual(wait.ih);
    });
