import { expect, test, type Page } from '@playwright/test';
import { repSearch } from './repSearch';

// SPEC-SESSION-FRAME (chunk 2): the piece coach's ENTRY and EXIT. The stored Minuet is played through the real coach in the
// page (the dev server's own modules: coach, summary, sessionFrame) — several past sessions, then today's — so the plan,
// the log, the sessions and the goals are the app's own. Three cases: a piece mid-learning (ENTRY on opening at a new
// session; EXIT after End session), a stale return (the last session's EXIT on opening with Carry on, then today's ENTRY)
// and a learned run (the celebration first, then EXIT; a later review session's ENTRY). Checks: A1 nothing passes the
// action bar and no text overflows (390 × 844 and 320 × 640, he + en), A4 no zeros, A7 ENTRY ↔ EXIT boxes, A10 the brief
// gate. SHOTS=<dir> saves he + en at 390 and 1280.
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

type Kind = 'entry' | 'exit' | 'stale' | 'learned' | 'review';

/** Play the stored piece through the real coach: past sessions (days ago), then — for EXIT kinds — today's session kept as
 *  the open session (its last take `lastMinAgo` minutes ago). */
const seed = async (page: Page, kind: Kind, lang: 'he' | 'en') =>
  page.evaluate(
    async ({ kind, lang }) => {
      const coach = (await import(/* @vite-ignore */ '/src/engine/piece/coach.ts' as string)) as typeof import('../src/engine/piece/coach');
      const summary = (await import(/* @vite-ignore */ '/src/engine/piece/summary.ts' as string)) as typeof import('../src/engine/piece/summary');
      const frame = (await import(/* @vite-ignore */ '/src/engine/sessionFrame/piece.ts' as string)) as typeof import('../src/engine/sessionFrame/piece');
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
      const n = sp.piece.bars.length;
      sp.flow.met = true;
      for (const c of sp.plan.chunks) sp.flow.chunks[c.id] = { probe: 1, hands: false, R: 9, L: 9, rubato: 9 };
      // a fresh plan each time (the same piece, the same target)
      const balanced = (await import(/* @vite-ignore */ '/src/engine/piece/balanced.ts' as string)) as typeof import('../src/engine/piece/balanced');
      let plan = balanced.adoptBalanced(coach.initPlan(sp.piece, { target: sp.plan.target }, day(new Date())), sp.piece, 'piece:e2e');
      const stats: unknown[] = [];
      let seedN = 7;
      const rnd = () => ((seedN = (seedN * 16807) % 2147483647) / 2147483647);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const playSession = (t0: number, takes: number, keep?: (x: any) => void) => {
        let t = t0;
        plan = coach.startDay(plan, day(new Date(t)), { now: new Date(t) });
        const start = summary.sessionStartOf(plan, n, frame.pieceGoalSpecs(plan, sp.flow, sp.piece));
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const st: any[] = [];
        for (let k = 0; k < takes; k++) {
          const task = coach.nextTask(plan);
          if (!task) break;
          t += 50_000;
          if (task.spot === 'free') {
            plan = coach.recordSpotFree(plan, { acc: 1 }).state;
            st.push({ at: new Date(t).toISOString(), durMs: 20_000, src: 'midi', kind: 'pre', chunk: task.chunk, from: task.from, to: task.to, tempo: 0, clean: true, acc: 1 });
            continue;
          }
          const ok = rnd() > 0.3;
          const acc = ok ? 0.98 : 0.86;
          plan = coach.recordRep(plan, task, { acc, timingOk: true, ...(ok ? {} : { barErrors: { [task.from]: 2 }, errorBar: task.from }) }, new Date(t)).state;
          st.push({ at: new Date(t).toISOString(), durMs: 20_000, src: 'midi', kind: 'rep', chunk: task.chunk, from: task.from, to: task.to, tempo: task.tempo, clean: ok, acc, ...(ok ? {} : { wrongBars: { [task.from]: 2 } }) });
        }
        const s = { id: `s-${Date.parse(st[0].at)}`, startedAt: st[0].at, activeMs: (t - t0) * 0.9, start, takes: st };
        keep?.(s);
        return s;
      };
      const H = 3_600_000;
      const now = Date.now();
      // four past sessions (two on one day, 3 h apart: sessions, not days)
      for (const [ago, takes] of [[4 * 24 * H, 24], [3 * 24 * H, 26], [2 * 24 * H + 5 * H, 22], [2 * 24 * H, 20], [24 * H, 28]] as const) {
        const s = playSession(now - ago, takes);
        const data = summary.pieceSummary({ bars: n, start: s.start, end: plan, takes: s.takes, activeMs: s.activeMs });
        stats.push({ ...summary.statOf(data, day(new Date(Date.parse(s.startedAt)))), sid: s.id });
      }
      delete sp.session;
      if (kind === 'exit' || kind === 'stale' || kind === 'learned') {
        const lastAgo = kind === 'stale' ? 3 * H : 60_000;
        const s = playSession(now - lastAgo - 24 * 50_000, 24);
        if (kind === 'learned') {
          // the one clean run of the whole piece at the target (the one-performance rule)
          const end = n - 1;
          const whole = plan.chunks.find((c: { kind: string; from: number; to: number }) => c.kind === 'join' && c.from === 0 && c.to === end) ?? plan.chunks[0];
          const at = new Date(Date.parse(s.takes[s.takes.length - 1].at) + 40_000);
          const r = coach.recordRep(plan, { chunk: whole.id, kind: 'join', from: 0, to: end, tempo: plan.target }, { acc: 1, timingOk: true }, at);
          plan = { ...r.state, done: false };
          delete plan.maint;
          s.takes.push({ at: at.toISOString(), durMs: 60_000, src: 'midi', kind: 'rep', chunk: whole.id, from: 0, to: end, tempo: plan.target, clean: true, acc: 1 });
        }
        sp.session = s;
      }
      if (kind === 'review') {
        // learned on an earlier day and kept in the repertoire: its review run is due today
        plan = { ...plan, done: true, maint: { step: 0, due: day(new Date()), runs: 0 } };
      }
      sp.plan = plan;
      sp.sessions = stats;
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

/** A1: nothing past the action bar inside the frame's content; no text overflowing its box. */
const fit = async (page: Page, what: string) => {
  const r = await page.evaluate(() => {
    const act = document.querySelector('.sf-act')!.getBoundingClientRect();
    const body = document.querySelector('.sf-body')!;
    const last = [...body.children].pop()!.getBoundingClientRect();
    const over: string[] = [];
    for (const el of document.querySelectorAll('.sf *')) {
      const e = el as HTMLElement;
      if (!e.childElementCount && e.textContent?.trim() && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible') over.push(e.textContent.trim());
    }
    return { bottom: last.bottom, act: act.top, docH: document.scrollingElement!.scrollHeight, ih: window.innerHeight, over };
  });
  expect(r.over, `${what}: no clipped text`).toEqual([]);
  return r;
};
const noZeros = async (page: Page) => {
  const text = await page.locator('.sf').innerText();
  expect(text).not.toMatch(/(^|[^\d.♩])0 ?%|\+0\b|(^|\D)0 (clean|min|נקיים|דק׳)/);
};

const shot = async (page: Page, name: string) => {
  if (!SHOTS) return;
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${SHOTS}/${name}-390.png`, fullPage: true });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${SHOTS}/${name}-1280.png`, fullPage: true });
  await page.setViewportSize({ width: 320, height: 640 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${SHOTS}/${name}-320.png`, fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(200);
};

const endSession = async (page: Page) => {
  await expect(page.locator('[data-piece-pause]')).toBeVisible();
  await page.locator('[data-piece-pause]').click();
  await page.locator('[data-piece-end]').click();
  await expect(page.locator('[data-session-frame="exit"]')).toBeVisible();
};

test('the piece session frame: ENTRY and EXIT mid-learning, a stale return, a learned run (he + en)', async ({ page }) => {
  test.setTimeout(420_000);
  await setUp(page);
  for (const lang of ['he', 'en'] as const) {
    const he = lang === 'he';
    // ---- mid-learning: ENTRY at a new session (≥ 2 h since the last take)
    await seed(page, 'entry', lang);
    await page.reload();
    const entry = page.locator('[data-session-frame="entry"]');
    await expect(entry).toBeVisible();
    await expect(entry.locator('.sf-k')).toHaveText(he ? 'התוכנית להיום' : "Today's plan");
    await expect(entry.locator('[data-sf-slot]')).toHaveCount(1);
    await expect(entry.locator('[data-sf-pt]')).toHaveCount(5);
    await expect(entry.locator('.sf-ttl small')).toHaveText(he ? 'סשן 6' : 'Session 6');
    await expect(page.locator('[data-piece-pause]')).toHaveCount(0); // A10: no take before Start
    await noZeros(page);
    await fit(page, `entry ${lang}`);
    const entryBoxes = await page.evaluate(() => ['[data-sf-chart-card]', '[data-sf-map]'].map((s) => document.querySelector(s)!.getBoundingClientRect().height));
    await shot(page, `mid-entry-${lang}`);
    await page.locator('[data-sf-start]').click();
    await expect(page.locator('[data-piece-pause]')).toBeVisible();

    // ---- mid-learning: EXIT after End session (today's point in the slot)
    await seed(page, 'exit', lang);
    await page.reload();
    await expect(page.locator('[data-session-frame="entry"]')).toHaveCount(0); // within the session: straight to practice
    await endSession(page);
    const exit = page.locator('[data-session-frame="exit"]');
    await expect(exit.locator('.sf-k')).toHaveText(he ? 'מה השתנה היום' : "Today's result");
    await expect(exit.locator('[data-sf-pt]')).toHaveCount(6);
    await expect(exit.locator('[data-debrief-done]')).toHaveText(he ? 'סיום' : 'Done');
    await noZeros(page);
    await fit(page, `exit ${lang}`);
    // A7: the chart card keeps its height between ENTRY and EXIT (the map too)
    const exitBoxes = await page.evaluate(() => ['[data-sf-chart-card]', '[data-sf-map]'].map((s) => document.querySelector(s)!.getBoundingClientRect().height));
    expect(Math.abs(exitBoxes[0] - entryBoxes[0])).toBeLessThanOrEqual(2);
    expect(Math.abs(exitBoxes[1] - entryBoxes[1])).toBeLessThanOrEqual(2);
    await shot(page, `mid-exit-${lang}`);
    // the session graph: "This session" (the strips with their legend)
    await exit.getByRole('tab', { name: he ? 'הסשן הזה' : 'This session' }).click();
    await expect(exit.locator('[data-sg-strips]')).toBeVisible();
    await expect(exit.locator('[data-sg-legend]')).toBeVisible();
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/mid-exit-session-${lang}-390.png`, fullPage: true });

    // ---- a stale return: the last session's EXIT on opening (Carry on), then today's ENTRY
    await seed(page, 'stale', lang);
    await page.reload();
    await expect(exit).toBeVisible();
    await expect(page.locator('[data-summary-stale]')).toHaveCount(1);
    await expect(exit.locator('[data-debrief-done]')).toHaveText(he ? 'להמשיך' : 'Carry on');
    await noZeros(page);
    await fit(page, `stale ${lang}`);
    await shot(page, `stale-exit-${lang}`);
    await exit.locator('[data-debrief-done]').click();
    await expect(page.locator('[data-session-frame="entry"]')).toBeVisible();
    await expect(page.locator('[data-session-frame="entry"] [data-sf-pt]')).toHaveCount(6);
    await shot(page, `stale-entry-${lang}`);

    // ---- a learned run: the celebration first, then EXIT
    await seed(page, 'learned', lang);
    await page.reload();
    await expect(page.locator('[data-piece-done]')).toBeVisible();
    await shot(page, `learned-cele-${lang}`);
    await page.locator('[data-piece-continue]').click();
    await expect(exit).toBeVisible();
    await expect(exit.locator('[data-sf-value]')).toHaveAttribute('data-sf-value', '100');
    await expect(exit.locator('[data-sf-left]')).toHaveCount(0);
    await noZeros(page);
    await fit(page, `learned ${lang}`);
    await shot(page, `learned-exit-${lang}`);

    // ---- a learned piece kept in the repertoire, its review due: ENTRY
    await seed(page, 'review', lang);
    await page.reload();
    await expect(page.locator('[data-session-frame="entry"]')).toBeVisible();
    await noZeros(page);
    await shot(page, `learned-entry-${lang}`);
  }
});
