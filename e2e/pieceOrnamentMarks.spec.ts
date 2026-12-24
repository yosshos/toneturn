import { expect, test, type Page } from '@playwright/test';
import { repSearch } from './repSearch';

// Owner 2026-12-13 (ornaments: two marks): the Minuet (it has ornament signs) played through the real coach in the page.
// Cases: learned without its ornaments (both marks in the piece's status with their legend, "Add the ornaments" opens the
// add-ornaments step on the ornament bars, untimed first); fully learned later (its own one-time celebration); both marks
// at once (ornaments from the start); the library row's mark with the legend. Checks: no clipped text, the step's take
// is on ornament bars only. SHOTS=<dir> saves he + en at 390 and 1280.
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, ...(process.env.E2E_BASE ? { baseURL: process.env.E2E_BASE } : {}) });

const SHOTS = process.env.SHOTS;

const setUp = async (page: Page) => {
  await page.addInitScript(() => {
    const input = { id: 'k1', name: 'Test Keys', manufacturer: 'T', state: 'connected', connection: 'open', type: 'input', addEventListener() {}, removeEventListener() {}, onmidimessage: null };
    Object.defineProperty(navigator, 'requestMIDIAccess', { value: async () => ({ inputs: new Map([['1', input]]), outputs: new Map(), onstatechange: null }) });
  });
  await page.goto('/manifest.webmanifest');
  await page.evaluate(async () => {
    const now = new Date().toISOString();
    const progress = { version: 1, xp: 0, applied: [], lessons: {}, history: [], streak: { count: 1, lastDay: now.slice(0, 10) }, review: [] };
    const drills = { showFingering: true, keyOrder: 'fifths-up', continuous: 'off', continuousAccuracy: 0.95, emphasis: 'both', inPath: true, inWorkout: true, instrument: 'piano' };
    const settings = { version: 2, uiLang: 'he', inputLang: 'he', outputLang: 'he', mode: 'buttons', voiceConsent: true, talk: false, intake: { v: 1, at: now, music: 1, singing: 1, theory: 1, reading: 1, plays: ['keys'], priorities: null, motivation: 'learn', minutes: 10, goal: 'general', packs: [], noSing: false, noMic: false }, courses: ['ear', 'keys'], activeCourse: 'keys', seenVersion: '9.9.9', drills, midiInput: 'auto' };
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
  });
  await page.goto('/?unlock=all#/classical');
  await (await repSearch(page, 'library')).fill('Anh. 114');
  await page.locator('[data-library-item="minuet-g-anh114"]').click();
  await page.getByRole('button', { name: /start|begin|להתחיל/i }).last().click({ timeout: 8000 }).catch(() => {});
  await expect(page.locator('[data-piece-practice]')).toBeVisible();
  await page.waitForTimeout(800);
};

/** Back into the stored Minuet from the library row (a learned piece opens on its page, a sheet's Start where there is one). */
const openPiece = async (page: Page) => {
  await page.locator('[data-library-item="minuet-g-anh114"]').click();
  await page.getByRole('button', { name: /start|begin|open|continue|להתחיל|לפתוח|להמשיך/i }).last().click({ timeout: 4000 }).catch(() => {});
  await expect(page.locator('[data-piece-practice], .pm-status, [data-session-frame]').first()).toBeVisible();
};

type Kind = 'learned' | 'fullLater' | 'both';

/** Learn the stored Minuet through the real coach (every take clean; ornaments never, or always for 'both'); 'fullLater'
 *  then plays one whole run at the target with every ornament. The mark is left for the screen to find in the log. */
const seed = async (page: Page, kind: Kind, lang: 'he' | 'en') =>
  page.evaluate(
    async ({ kind, lang }) => {
      const coach = (await import(/* @vite-ignore */ '/src/engine/piece/coach.ts' as string)) as typeof import('../src/engine/piece/coach');
      const balanced = (await import(/* @vite-ignore */ '/src/engine/piece/balanced.ts' as string)) as typeof import('../src/engine/piece/balanced');
      const ornTake = (await import(/* @vite-ignore */ '/src/engine/piece/ornTake.ts' as string)) as typeof import('../src/engine/piece/ornTake');
      const open = (name: string) =>
        new Promise<IDBDatabase>((r) => {
          const q = indexedDB.open(name);
          q.onsuccess = () => r(q.result);
        });
      const day = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const db = await open('toneturn-pieces');
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const all = await new Promise<any[]>((r) => {
        const q = db.transaction('pieces').objectStore('pieces').get('all');
        q.onsuccess = () => r(q.result);
      });
      const sp = all[0];
      const p = sp.piece;
      const n = p.bars.length;
      sp.flow.met = true;
      const signs = ornTake.signsOf(p);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const res = (t: any, withOrn: boolean) => {
        const barNotes: Record<number, number> = {};
        for (let b = t.from; b <= t.to; b++) barNotes[b] = 8;
        const orn = signs.filter((o) => o.bar >= t.from && o.bar <= t.to).map((o) => ({ key: o.key, bar: o.bar, kind: o.kind, mark: withOrn ? 'clean' : 'skip' }));
        return { acc: 1, timingOk: true, barErrors: {}, barNotes, ...(orn.length ? { orn } : {}) };
      };
      let plan = balanced.adoptBalanced(coach.initPlan(p, { target: sp.plan.target }, day(new Date())), p, 'piece:e2e');
      for (const c of plan.chunks) sp.flow.chunks[c.id] = { probe: 1, hands: false, R: 9, L: 9, rubato: 9 };
      const H = 3_600_000;
      let t = Date.now() - 6 * 24 * H;
      for (let si = 0; si < 6 && !plan.done; si++) {
        t += 24 * H;
        plan = coach.startDay(plan, day(new Date(t)), { now: new Date(t) });
        for (let k = 0; k < 160 && !plan.done; k++) {
          const task = coach.nextTask(plan);
          if (!task) break;
          t += 40_000;
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const r: any = res(task, kind === 'both');
          if (task.spot === 'free') plan = coach.recordSpotFree(plan, { acc: 1, ...(r.orn ? { orn: r.orn } : {}) }).state;
          else plan = coach.recordRep(plan, task, r, new Date(t)).state;
        }
      }
      if (!plan.done) throw new Error('not learned');
      if (kind === 'fullLater') {
        t += 60_000;
        const whole = plan.chunks.find((c: { kind: string; from: number; to: number }) => c.kind === 'join' && c.from === 0 && c.to === n - 1) ?? plan.chunks[0];
        plan = coach.recordRep(plan, { chunk: whole.id, kind: 'join', from: 0, to: n - 1, tempo: plan.target }, res({ from: 0, to: n - 1 }, true) as never, new Date(t)).state;
        if (!plan.full) throw new Error('no full mark');
      }
      if (kind !== 'learned') {
        // the screen finds the mark in the log (the one-time celebration on opening)
        delete plan.full;
        if (kind === 'both') {
          plan = { ...plan, done: false };
          delete plan.maint;
        }
      }
      sp.plan = plan;
      delete sp.session;
      delete sp.nudgedOn;
      await new Promise((r) => {
        const tx = db.transaction('pieces', 'readwrite');
        tx.objectStore('pieces').put(all, 'all');
        tx.oncomplete = r;
      });
      const app = await open('toneturn');
      await new Promise((r) => {
        const tx = app.transaction('kv', 'readwrite');
        const st = tx.objectStore('kv');
        const q = st.get('settings');
        q.onsuccess = () => st.put({ ...q.result, uiLang: lang, inputLang: lang, outputLang: lang }, 'settings');
        tx.oncomplete = r;
      });
    },
    { kind, lang },
  );

const clipped = async (page: Page) =>
  page.evaluate(() => {
    const over: string[] = [];
    for (const el of document.querySelectorAll('button, .pm-status *, .pm-legend *, .pd-cele *, .lb-row *')) {
      const e = el as HTMLElement;
      if (e.textContent?.trim() && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible') over.push(`${e.textContent.trim()} <${e.className}> ${e.scrollWidth}/${e.clientWidth}`);
    }
    return over;
  });

const shot = async (page: Page, name: string) => {
  const over = await clipped(page);
  if (SHOTS && over.length) await page.screenshot({ path: `${SHOTS}/${name}-clipped-390.png`, fullPage: true });
  expect(over, `${name}: no clipped text`).toEqual([]);
  if (!SHOTS) return;
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${SHOTS}/${name}-390.png`, fullPage: true });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${SHOTS}/${name}-1280.png`, fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(200);
};

test('ornaments, two marks: learned without them, the add-ornaments step, fully learned, both at once, the library row (he + en)', async ({ page }) => {
  test.setTimeout(420_000);
  await setUp(page);
  for (const lang of ['he', 'en'] as const) {
    const he = lang === 'he';
    if (!he) {
      await page.goto('/?unlock=all#/classical');
      await (await repSearch(page, 'library')).fill('Anh. 114');
      await openPiece(page);
    }
    // ---- learned without the ornaments: both marks in the status, the legend, the way on
    await seed(page, 'learned', lang);
    await page.reload();
    await expect(page.locator('.pm-status')).toBeVisible();
    await expect(page.locator('[data-piece-mark-on="learned"]')).toHaveCount(1);
    await expect(page.locator('[data-piece-mark-on="full"]')).toHaveCount(0);
    await expect(page.locator('.pm-legend')).toContainText(he ? 'נלמדה במלואה' : 'Fully learned');
    await shot(page, `learned-status-${lang}`);
    // ---- "Add the ornaments": the step's first take — ornament bars only, untimed first
    await page.locator('[data-piece-add-orn]').first().click();
    await expect(page.locator('[data-piece-practice]')).toBeVisible();
    await expect(page.getByText(he ? /עם הקישוטים/ : /with the ornaments/).first()).toBeVisible();
    await shot(page, `orn-step-entry-${lang}`);

    // ---- the library row: the learned mark, the legend under the list
    await page.goto('/?unlock=all#/classical');
    await (await repSearch(page, 'library')).fill('Anh. 114');
    await expect(page.locator('[data-library-item="minuet-g-anh114"] [data-library-mark="learned"]')).toBeVisible();
    await expect(page.locator('.lb-marks-legend')).toBeVisible();
    await shot(page, `library-learned-${lang}`);
    // back in the piece mid-step: the session frame's ENTRY names the step's bars
    await openPiece(page);
    if (await page.locator('[data-session-frame="entry"]').count()) {
      await expect(page.locator('[data-session-frame="entry"]')).toContainText(he ? 'עם הקישוטים' : 'with the ornaments');
      await shot(page, `orn-step-frame-entry-${lang}`);
    }

    // ---- fully learned later: its own celebration
    await seed(page, 'fullLater', lang);
    await page.reload();
    await expect(page.locator('[data-piece-cele="full"]')).toBeVisible();
    await expect(page.locator('[data-piece-cele-both]')).toHaveCount(0);
    await expect(page.locator('.pd-cele-title')).toHaveText(he ? 'היצירה נלמדה במלואה' : 'Fully learned');
    await shot(page, `full-cele-${lang}`);
    await page.locator('[data-piece-continue]').click();

    // ---- the library row: fully learned
    await page.goto('/?unlock=all#/classical');
    await (await repSearch(page, 'library')).fill('Anh. 114');
    await expect(page.locator('[data-library-item="minuet-g-anh114"] [data-library-mark="full"]')).toBeVisible();
    await shot(page, `library-full-${lang}`);
    await openPiece(page);

    // ---- ornaments from the start: both marks at once
    await seed(page, 'both', lang);
    await page.reload();
    await expect(page.locator('[data-piece-cele="full"][data-piece-cele-both="1"]')).toBeVisible();
    await shot(page, `both-cele-${lang}`);
    await page.locator('[data-piece-continue]').click();
  }
});
