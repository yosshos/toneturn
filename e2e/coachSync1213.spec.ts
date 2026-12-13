// Owner 2026-12-13 (the Minuet, target ♩140): the one tempo stepper reaches the target (+ stops at ♩138, ♩140; tap the
// number to type a tempo), and the end screen. English and Hebrew at 390 px; SHOT_DIR=… keeps the screenshots.
import { expect, test } from '@playwright/test';
import { preparePieces, seedLearner, stubMidi } from './pieceScreenKit';

const shot = async (page: import('@playwright/test').Page, name: string) => {
  if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/${name}.png` });
};

for (const lang of ['en', 'he'] as const)
  test(`the Minuet: the stepper reaches ♩140, typed or tapped; the end screen (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await stubMidi(page);
    await seedLearner(page, lang);
    const [id] = await preparePieces(page, lang, ['minuet-g-anh114'], { owner: true });
    await page.goto(`/?lang=${lang}#/repertoire/score/${encodeURIComponent(id)}`);
    await page.reload();
    // (the session's ENTRY screen first: Start)
    const startBtn = page.getByRole('button', { name: lang === 'en' ? /^Start$/ : /^מתחילים$/ });
    await startBtn.first().click({ timeout: 60_000 });
    await expect(page.locator('[data-piece-practice]')).toBeVisible({ timeout: 60_000 });
    await page.waitForTimeout(800);
    const own = page.locator('[data-own-tempo]').first();
    await expect(own).toBeVisible({ timeout: 20_000 });
    // tap the number, type 140: the target is a stop
    await own.locator('[data-own-tap]').click();
    const input = own.locator('[data-own-type]');
    await expect(input).toBeVisible();
    await shot(page, `stepper-typing-${lang}-390`);
    await input.fill('140');
    await input.press('Enter');
    await expect(own).toHaveAttribute('data-own-bpm', '140');
    await shot(page, `stepper-140-${lang}-390`);
    // − from ♩140 is ♩138 (a fine stop), + back is ♩140 (never 138 → 144)
    await own.locator('[data-own-down]').click();
    await expect(own).toHaveAttribute('data-own-bpm', '138');
    await own.locator('[data-own-up]').click();
    await expect(own).toHaveAttribute('data-own-bpm', '140');

    // the end screen: the last session's debrief on opening (a session from yesterday, a whole run clean at ♩138)
    await page.evaluate(async (id) => {
      const imp = (x: string): Promise<any> => import(/* @vite-ignore */ x); // eslint-disable-line @typescript-eslint/no-explicit-any
      const store = await imp('/src/storage/pieceStore.ts');
      const summary = await imp('/src/engine/piece/summary.ts');
      const ps = await store.loadPieces();
      const sp = ps.find((x: { id: string }) => x.id === id)!;
      const n = sp.piece.bars.length;
      const at = new Date(Date.now() - 26 * 3600_000).toISOString();
      const start = summary.sessionStartOf(sp.plan, n, [{ from: 0, to: n - 1, bpm: 140 }]);
      const take = { at, durMs: 60_000, src: 'midi', kind: 'rep', chunk: 'j0-47', from: 0, to: n - 1, tempo: 138, clean: true, acc: 1 };
      sp.plan = { ...sp.plan, log: [...sp.plan.log, { at, chunk: 'j0-47', from: 0, to: n - 1, tempo: 138, acc: 1, clean: true }] };
      sp.session = { id: 's-shot', startedAt: at, activeMs: 9 * 60_000, start, takes: [take] };
      sp.closed = [];
      await store.savePieces(ps);
    }, id);
    await page.reload();
    await page.waitForTimeout(1500);
    await shot(page, `end-screen-${lang}-390`);
    await expect(page.locator('body')).toContainText('138');
  });
