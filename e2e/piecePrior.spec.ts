// AUDIT-UNIFY step 7, the piece start prior on screen: a learner with clean drill takes and a piece practised before opens
// a new library piece; its first page says where the timed start sits and why, in one line. English and Hebrew at 390 px;
// SHOT_DIR=… keeps the screenshots.
import { expect, test } from '@playwright/test';
import { seedLearner } from './pieceScreenKit';

for (const width of [390, 320])
for (const lang of ['en', 'he'] as const)
  test(`a new piece starts near the learner's profile, and says so (${lang}, ${width})`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await seedLearner(page, lang);
    const id = await page.evaluate(async (lang) => {
      const imp = (x: string): Promise<any> => import(/* @vite-ignore */ x); // eslint-disable-line @typescript-eslint/no-explicit-any
      const { store } = await imp('/src/ui/services.ts');
      // a made-up learner: a major scale in sixteenths, clean at ♩96–104 over two sessions
      const day = (d: number, h: number) => new Date(Date.now() - d * 86_400_000 + h * 3_600_000).toISOString();
      const scale = { itemId: 'scales:maj:0:RL:pb4', family: 'scales', key: 0, hands: 'RL', cleanBpm: 104, goalBpm: 108, streak: 2, fails: 0, ewma: { cv: 0.04, sd: 10, vsd: 8, hands: 9, acc: 0.98 }, takes: 6, last: day(1, 0.2), targetBpm: 120, history: [{ at: day(3, 0.2), bpm: 96, cv: 0.05 }, { at: day(1, 0.2), bpm: 104, cv: 0.04 }], passLog: [{ at: day(3, 0.1), bpm: 92 }, { at: day(3, 0.2), bpm: 96 }, { at: day(1, 0.1), bpm: 100 }, { at: day(1, 0.2), bpm: 104 }] };
      await store.updateProgress((p: object) => ({ ...p, drillItems: { [scale.itemId]: scale } }));
      const lib = await imp('/src/content/classicalLibrary.ts');
      const Pieces = await imp('/src/ui/Pieces.tsx');
      return Pieces.openLibraryPiece(lib.libraryItem('behr-in-may'), lang);
    }, lang);
    await page.goto(`/?lang=${lang}#/repertoire/score/${encodeURIComponent(id)}`);
    await page.reload();
    const line = page.locator('[data-piece-prior]');
    await expect(line).toBeVisible({ timeout: 60_000 });
    await expect(line).toHaveText(lang === 'en' ? /^Start near ♩\d+, from your drills$/ : /^מתחילים בכ־.*♩\d+.*, לפי התרגילים$/);
    // the line's tempo is the plan's start, inside the floor..target
    const plan = await page.evaluate(async (id) => {
      const imp = (x: string): Promise<any> => import(/* @vite-ignore */ x); // eslint-disable-line @typescript-eslint/no-explicit-any
      const store = await imp('/src/storage/pieceStore.ts');
      const sp = (await store.loadPieces()).find((x: { id: string }) => x.id === id);
      return { prior: sp.plan.prior, target: sp.plan.target, floor: Math.min(...sp.plan.barFloor) };
    }, id);
    expect(plan.prior.bpm).toBeGreaterThanOrEqual(plan.floor);
    // an estimate keeps a ladder to climb (at most 85 % of the target)
    expect(plan.prior.bpm).toBeLessThanOrEqual(Math.round(plan.target * 0.85));
    await expect(line).toContainText(`♩${plan.prior.bpm}`);
    // one line at 390 and 320 px, and the tempo reads ♩N (the note before its number) in both languages
    const box = await line.boundingBox();
    expect(box!.height).toBeLessThan(30);
    const order = await line.evaluate((el) => {
      const t = el.textContent ?? '';
      const i = t.indexOf('♩');
      const r = document.createRange();
      const at = (k: number) => (r.setStart(el.firstChild!, k), r.setEnd(el.firstChild!, k + 1), r.getBoundingClientRect().left);
      return { note: at(i), digit: at(i + 1) };
    });
    expect(order.note).toBeLessThan(order.digit);
    if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/piece-prior-${lang}-${width}.png` });
  });
