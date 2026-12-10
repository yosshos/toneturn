// SPEC-REPERTOIRE-READING P7 on screen, English and Hebrew at 390 and 320 px (SHOT_DIR=… keeps the screenshots):
// - a review run of the whole Minuet in G offers "No repeats" (§2.8): on, the score shows the 32 written bars once;
// - an uploaded piece's meet page: "≈ Level N (estimated) · Why?" and the teacher's line (§6, §2.10);
// - the Repertoire header at 320: Back, title, Add and the report flag at full size, inside the screen (the stray flag);
// - the teacher's Pieces tab on the dev mock and the mark sheet (Confirm level with a required reason).
// Nothing clipped, no side scroll, the take screen fits one phone screen.
import { expect, test, type Page } from '@playwright/test';
import { clippedText, seedLearner } from './pieceScreenKit';

const noSideScroll = async (page: Page, what: string) => {
  const { sw, iw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  expect(sw, `${what}: no horizontal scroll`).toBeLessThanOrEqual(iw + 1);
};
const shot = async (page: Page, name: string) => {
  if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/${name}.png` });
};

/** The Minuet learned, its review run due: the next task is the whole piece. An upload copy of it, not met yet, with
 *  the teacher's style mark. */
async function prepare(page: Page, lang: 'en' | 'he') {
  await page.evaluate(
    async ({ lang }) => {
      const imp = (x: string): Promise<any> => import(/* @vite-ignore */ x); // eslint-disable-line @typescript-eslint/no-explicit-any
      const lib = await imp('/src/content/classicalLibrary.ts');
      const Pieces = await imp('/src/ui/Pieces.tsx');
      const store = await imp('/src/storage/pieceStore.ts');
      const id = await Pieces.openLibraryPiece(lib.libraryItem('minuet-g-anh114'), lang);
      const ps = await store.loadPieces();
      const sp = ps.find((x: { id: string }) => x.id === id);
      const fresh = JSON.parse(JSON.stringify(sp));
      sp.plan = { ...sp.plan, done: true, maint: { step: 0, due: '2026-01-01', runs: 0 }, troubleQueue: [], chunks: sp.plan.chunks.map((c: object) => ({ ...c, status: 'done', tempo: sp.plan.target, best: sp.plan.target })) };
      sp.flow = { ...sp.flow, met: true, chunks: Object.fromEntries(sp.plan.chunks.map((c: { id: string }) => [c.id, { probe: 1, hands: false, R: 9, L: 9, rubato: 9 }])) };
      const up = { ...fresh, id: 'up:p7', libId: undefined, plan: { ...fresh.plan, rep: { teacher: { style: 'flexible', reason: lang === 'he' ? 'רובאטו מותר כאן' : 'Rubato is fine here', by: 'Dana', at: new Date().toISOString() } } }, flow: { ...fresh.flow, met: false } };
      delete up.libId;
      up.piece = { ...up.piece, title: 'Minuet (my copy)' };
      await store.savePieces([...ps, up]);
    },
    { lang },
  );
}

for (const lang of ['en', 'he'] as const)
  for (const w of [390, 320])
    test(`P7 learner screens (${lang}, ${w})`, async ({ page }) => {
      test.setTimeout(240_000);
      await page.setViewportSize({ width: w, height: w === 320 ? 640 : 844 });
      await seedLearner(page, lang);
      await prepare(page, lang);

      // the Repertoire header: four controls at full size, inside the screen
      await page.goto(`/?lang=${lang}#/repertoire/mine/scores`);
      await page.reload();
      const head = page.locator('.rep-screen .screen-head').first();
      await expect(head).toBeVisible({ timeout: 60_000 });
      const boxes = await head.locator(':scope > .icon-btn').evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => ({ w: Math.round(r.width), l: r.left, r: r.right })));
      for (const b of boxes) {
        expect(b.w, 'header icon at full size').toBeGreaterThanOrEqual(44);
        expect(b.l).toBeGreaterThanOrEqual(0);
        expect(b.r).toBeLessThanOrEqual(w);
      }
      // one flag: the screen's own; the edge tab never shows beside it (it waited for its 1 s poll: the stray flag)
      expect(await page.locator('[data-report-open="exercise"]:visible').count(), 'one flag').toBe(1);
      await expect(page.locator('.report-tab.on')).toHaveCount(0);
      await page.waitForTimeout(2500);
      await expect(page.locator('.report-tab.on')).toHaveCount(0);
      await noSideScroll(page, 'repertoire');
      await shot(page, `p7-rephead-${lang}-${w}`);

      // the upload's meet page: the estimate with its reasons, the teacher's line
      await page.goto(`/?lang=${lang}#/repertoire/score/${encodeURIComponent('up:p7')}`);
      await page.reload();
      const est = page.locator('[data-piece-est]');
      await expect(est).toBeVisible({ timeout: 60_000 });
      await expect(est).toContainText(lang === 'he' ? 'הערכה' : 'estimated');
      await expect(page.locator('[data-piece-teacher]')).toContainText('Dana');
      await page.locator('[data-piece-est-why]').click();
      expect(await clippedText(page, '[data-piece-est]')).toEqual([]);
      expect(await clippedText(page, '[data-piece-teacher]')).toEqual([]);
      await noSideScroll(page, 'meet page');
      await shot(page, `p7-meet-est-${lang}-${w}`);

      // the review run of the whole piece: "No repeats"
      await page.goto(`/?lang=${lang}#/repertoire/score/${encodeURIComponent('lib:minuet-g-anh114')}`);
      await page.reload();
      await expect(page.locator('[data-piece-practice]')).toBeVisible({ timeout: 60_000 });
      await expect(page.locator('[data-piece-range]')).toHaveText(lang === 'he' ? 'כל היצירה' : 'Whole piece');
      const chip = page.locator('[data-piece-norep]');
      await expect(chip).toHaveAttribute('data-piece-norep', '0');
      await chip.locator('button').click();
      await expect(chip).toHaveAttribute('data-piece-norep', '1');
      expect(await clippedText(page, '.pc-task')).toEqual([]);
      await noSideScroll(page, 'take');
      const f = await page.evaluate(() => ({ sh: document.documentElement.scrollHeight, ih: innerHeight }));
      expect(f.sh, 'take fits one screen').toBeLessThanOrEqual(f.ih);
      await shot(page, `p7-norep-${lang}-${w}`);
    });

for (const lang of ['en', 'he'] as const)
  for (const w of [390, 320])
    test(`P7 teacher Pieces tab and mark sheet (${lang}, ${w})`, async ({ page }) => {
      test.setTimeout(150_000);
      await page.setViewportSize({ width: w, height: 844 });
      await page.addInitScript(() => localStorage.setItem('tt.mockTeacher', '1'));
      await page.goto(`/?lang=${lang}#/classes`);
      // the mock's first student ("Me") has three pieces, the reading line and the feeds
      const row = page.locator('[data-tv-row="me"]').first();
      await expect(row).toBeVisible({ timeout: 30_000 });
      await row.click();
      await page.locator('[data-tv-zoom="pieces"]').click();
      const panel = page.locator('[data-tv-zoom-panel="pieces"]');
      await expect(panel.locator('[data-tv-rep-piece]').first()).toBeVisible({ timeout: 20_000 });
      expect(await clippedText(page, '[data-tv-zoom-panel="pieces"]')).toEqual([]);
      await noSideScroll(page, 'teacher pieces');
      await shot(page, `p7-teacher-pieces-${lang}-${w}`);
      await panel.locator('[data-tv-rep-piece]').first().click();
      const sheet = page.locator('[data-tv-mark-sheet]');
      await expect(sheet).toBeVisible();
      await expect(sheet.locator('[data-tv-mark-save]')).toBeDisabled();
      await sheet.locator('[data-tv-mark-reason]').fill(lang === 'he' ? 'נוגנה נקי בשיעור' : 'Played clean at the lesson');
      await expect(sheet.locator('[data-tv-mark-save]')).toBeEnabled();
      expect(await clippedText(page, '[data-tv-mark-sheet]')).toEqual([]);
      await shot(page, `p7-teacher-mark-${lang}-${w}`);
      await sheet.locator('[data-tv-mark-save]').click();
      await expect(panel.locator('[data-tv-rep-piece]').first()).toContainText(lang === 'he' ? 'נוגנה נקי בשיעור' : 'Played clean at the lesson', { timeout: 10_000 });
      await shot(page, `p7-teacher-marked-${lang}-${w}`);
    });
