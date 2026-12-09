// Every piece take screen fits one phone screen (2026-12-09: the round's whole-piece review run was 917 px at 390x844):
// a learned-piece promotion round, then its take, at 390x844 and 320x568, English and Hebrew: no vertical scroll, Play on
// screen. The seeded pieces are three learned library pieces (two agile in different keys, one lyrical) two days old.
import { expect, test, type Page } from '@playwright/test';
import { openPiece, playPassage, preparePieces, seedLearner, stubMidi } from './pieceScreenKit';


async function seed(page: Page, lang: 'en' | 'he', scenario: 'shelf' | 'round') {
  await page.goto('/manifest.webmanifest');
  await page.evaluate(
    async ({ lang }) => {
      const now = new Date().toISOString();
      const progress = { version: 1, xp: 0, applied: [], lessons: { placement: { completions: 1 } }, history: [], streak: { count: 1, lastDay: now.slice(0, 10) }, review: [] };
      const drills = { showFingering: true, keyOrder: 'fifths-up', continuous: 'off', continuousAccuracy: 0.95, emphasis: 'both', inPath: true, inWorkout: true, instrument: 'piano' };
      const settings = { version: 2, uiLang: lang, inputLang: lang, outputLang: lang, mode: 'buttons', voiceConsent: true, intake: { v: 1, at: now, music: 1, singing: 1, theory: 1, reading: 1, plays: ['keys'], priorities: null, motivation: 'learn', minutes: 10, goal: 'general', leaveOut: [], packs: [], noSing: false, noMic: false }, courses: ['ear', 'keys'], activeCourse: 'keys', courseStart: { keys: { legacy: true } }, seenVersion: '9.9.9', drills };
      await new Promise((res, rej) => {
        const r = indexedDB.open('toneturn', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('kv');
        r.onsuccess = () => {
          const tx = r.result.transaction('kv', 'readwrite');
          tx.objectStore('kv').put(progress, 'progress');
          tx.objectStore('kv').put(settings, 'settings');
          tx.oncomplete = res;
          tx.onerror = rej;
        };
        r.onerror = rej;
      });
    },
    { lang },
  );
  await page.goto(`/?lang=${lang}#/classical`);
  await expect(page.locator('[data-classical-library]')).toBeVisible({ timeout: 90_000 });
  const ids = await page.evaluate(
    async ({ lang, scenario }) => {
      const imp = (x: string): Promise<any> => import(/* @vite-ignore */ x); // eslint-disable-line @typescript-eslint/no-explicit-any
      const lib = await imp('/src/content/classicalLibrary.ts');
      const rs = await imp('/src/engine/piece/repState.ts');
      const facts = (await imp('/src/content/library/pieceFacts.ts')).PIECE_FACTS as Record<string, { t?: number }>;
      const Pieces = await imp('/src/ui/Pieces.tsx');
      const store = await imp('/src/storage/pieceStore.ts');
      const all = lib.libraryFor('piano') as { id: string; level: number; type: string }[];
      const at = (lv: number, cls: string) => all.filter((x) => x.level === lv && rs.charClassOf(x) === cls && facts[x.id]?.t !== undefined);
      const day = (d: number, h = 9) => new Date(Date.now() - d * 86400000).toISOString().slice(0, 10) + `T${String(h).padStart(2, '0')}:00:00.000Z`;
      const learnedWith: Record<string, string[]> = {};
      let learning: string | null = null;
      if (scenario === 'shelf') {
        const a = at(2, 'A');
        const t0 = facts[a[0].id].t;
        const same = a.filter((x) => facts[x.id].t === t0);
        learnedWith[same[0].id] = [day(4), day(3), day(2)];
        learnedWith[(same[1] ?? a[1]).id] = [day(4, 10), day(3, 10)];
        learnedWith[at(1, 'A')[0]?.id ?? at(1, 'B')[0].id] = [day(80), day(79)];
        learning = all.find((x) => x.level === 0)!.id;
      } else {
        const a = at(2, 'A');
        const t0 = facts[a[0].id].t;
        const other = a.find((x) => facts[x.id].t !== t0)!;
        learnedWith[a[0].id] = [day(6), day(5)];
        learnedWith[other.id] = [day(6, 10), day(5, 10)];
        learnedWith[at(2, 'B')[0].id] = [day(6, 11), day(5, 11)];
      }
      for (const id of [...Object.keys(learnedWith), ...(learning ? [learning] : [])]) await Pieces.openLibraryPiece(lib.libraryItem(id), lang);
      const ps = await store.loadPieces();
      for (const sp of ps) {
        const id = sp.libId as string;
        const end = Math.max(...sp.plan.chunks.map((c: { to: number }) => c.to));
        const target = sp.plan.target;
        const runs = learnedWith[id];
        if (runs) sp.plan.log = runs.map((t, i) => ({ at: t, chunk: sp.plan.chunks[0].id, tempo: target, acc: 0.99, clean: true, bar: null, from: 0, to: end, cold: true, stops: 0, u: 1, ...(i === 2 ? { perf: true, restarts: 0 } : {}) }));
        if (id === learning) {
          sp.plan.log = [{ at: day(1), chunk: sp.plan.chunks[0].id, tempo: Math.round(target * 0.8), acc: 0.97, clean: true, bar: null, from: 0, to: end, cold: false, stops: 0, u: 0.8 }];
          sp.flow = { ...sp.flow, met: false };
        }
      }
      await store.savePieces(ps);
      return { learned: Object.keys(learnedWith), learning };
    },
    { lang, scenario },
  );
  await page.reload();
  await expect(page.locator('[data-classical-library]')).toBeVisible({ timeout: 90_000 });
  return ids;
}


const fit = (page: Page) =>
  page.evaluate(() => {
    // Play, or Stop while a take counts in / runs
    const play = document.querySelector('[data-drill-play], [data-drill-stop]')?.getBoundingClientRect();
    return { sh: document.documentElement.scrollHeight, ih: innerHeight, sw: document.documentElement.scrollWidth, iw: innerWidth, play: play ? Math.round(play.bottom) : null };
  });

for (const lang of ['en', 'he'] as const)
  test(`piece take fits one phone screen: the promotion round (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seed(page, lang, 'round');
    await page.locator('[data-rep-round-go]').click();
    await expect(page.locator('[data-rep-gate]')).toBeVisible({ timeout: 30_000 });
    await page.locator('[data-rep-gate-start]').click();
    await expect(page.locator('[data-rep-round-take]')).toBeVisible({ timeout: 30_000 });
    // the task line is one line and names the whole piece
    await expect(page.locator('[data-piece-range]')).toHaveText(lang === 'he' ? 'כל היצירה' : 'Whole piece');
    for (const [w, h] of [[390, 844], [320, 568]] as const) {
      await page.setViewportSize({ width: w, height: h });
      await page.waitForTimeout(400);
      const f = await fit(page);
      expect(f.sh, `${w}x${h} height`).toBeLessThanOrEqual(f.ih);
      expect(f.sw, `${w}x${h} width`).toBeLessThanOrEqual(f.iw);
      expect(f.play ?? 0, `${w}x${h} Play on screen`).toBeLessThanOrEqual(f.ih);
    }
  });

// 2026-12-09 (320x568): after a take's result the next take counts in by itself, with the result line, the reason and
// condition lines and the score legend still on screen — Play / Stop sat ~20 px under the fold. The owner's Minuet on its
// take screen, one take played on the stub keys, then the second take's count-in: no vertical scroll, Play / Stop on screen.
/** The passage's first bar (its whole system: both staves of the grand staff) inside the score box's visible area. */
const dueInView = (page: Page) =>
  page.evaluate(() => {
    const box = document.querySelector('.score-view')!.getBoundingClientRect();
    const bar = document.querySelector('[data-score-bar].range');
    const b = bar?.getBoundingClientRect();
    return { bar: bar?.getAttribute('data-score-bar') ?? null, top: b ? Math.round(b.top - box.top) : null, bottom: b ? Math.round(box.bottom - b.bottom) : null };
  });

// 2026-12-09 (owner's review of the count-in shots): at 320 only the treble staff of the due bar showed (the bass staff
// and the brace cut off under the card); the due system must show whole, both staves, at either size — loaded at that
// size directly (no resize mid count-in).
for (const lang of ['en', 'he'] as const)
  for (const [w, h] of [[320, 568], [390, 844]] as const)
    test(`piece take fits one phone screen: the second take's count-in, the due bars whole in view (${lang}, ${w})`, async ({ page }) => {
      test.setTimeout(150_000);
      await stubMidi(page);
      await seedLearner(page, lang);
      const [id] = await preparePieces(page, lang, ['minuet-g-anh114'], { owner: true });
      await page.setViewportSize({ width: w, height: h });
      await openPiece(page, lang, id);
      await page.locator('[data-drill-play]').click();
      // the passage on the keys (a take far off goes to the untimed pass: no count-in)
      await playPassage(page, { id });
      await expect(page.locator('[data-piece-next]')).toBeVisible({ timeout: 5000 });
      // the next take counts in by itself
      await expect(page.locator('[data-pocket="count"]')).toBeVisible({ timeout: 20_000 });
      await page.waitForTimeout(700);
      const f = await fit(page);
      const due = await dueInView(page);
      if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/take2-count-${lang}-${w}.png` });
      console.log(`[take2] ${lang} ${w} ${JSON.stringify(due)}`);
      expect(f.play, `${w}x${h} Play / Stop drawn`).not.toBeNull();
      expect(f.sh, `${w}x${h} height`).toBeLessThanOrEqual(f.ih);
      expect(f.sw, `${w}x${h} width`).toBeLessThanOrEqual(f.iw);
      expect(f.play ?? 0, `${w}x${h} Play / Stop on screen`).toBeLessThanOrEqual(f.ih);
      expect(due.bar, 'the passage is marked on the score').not.toBeNull();
      expect(due.top ?? -1, `${w}: the due system's top in the score box`).toBeGreaterThanOrEqual(-1);
      expect(due.bottom ?? -1, `${w}: the due system's bottom (the bass staff) in the score box`).toBeGreaterThanOrEqual(-1);
    });
