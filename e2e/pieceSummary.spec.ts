import { expect, test, type Page } from '@playwright/test';

// SPEC-SESSION-SUMMARY (owner 2026-12-05: "too formal and technical"): the piece coach's end-of-session card in
// progress words. A stored session (the coach keeps it in the piece after every take) is resumed after a reload and
// summed up on End session: the card fits one phone screen (390 × 844) with no scroll, in Hebrew and English, for a
// good session (tempo, new bars, share, accuracy, the day streak) and a hard one (closest, weak bars, the gentle
// "new run" line). SHOTS=<dir> also saves screenshots (phone + desktop) for the owner's review.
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
  await page.getByText('מינואט בסול מז׳ור', { exact: true }).first().click();
  await page.getByRole('button', { name: 'להתחיל', exact: true }).click();
  await page.waitForTimeout(1200);
};

/** Write a session into the stored piece as the coach would have kept it (the plan moved, the takes, the days). */
const seed = async (page: Page, kind: 'good' | 'hard', lang: 'he' | 'en') =>
  page.evaluate(
    async ({ kind, lang }) => {
      const open = (name: string) =>
        new Promise<IDBDatabase>((r) => {
          const q = indexedDB.open(name);
          q.onsuccess = () => r(q.result);
        });
      const day = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const daysAgo = (n: number) => day(new Date(Date.now() - n * 86400000));
      const db = await open('toneturn-pieces');
      type Ch = { id: string; kind: string; from: number; to: number; best: number; tempo: number; status: string };
      const all = await new Promise<{ id: string; piece: { bars: unknown[] }; plan: { target: number; day: string; chunks: Ch[]; log: unknown[]; cursor: string; trouble?: unknown }; flow: { met: boolean; chunks: Record<string, unknown> }; [k: string]: unknown }[]>((r) => {
        const q = db.transaction('pieces').objectStore('pieces').get('all');
        q.onsuccess = () => r(q.result);
      });
      const sp = all[0];
      const n = sp.piece.bars.length;
      const T = sp.plan.target;
      const base = sp.plan.chunks.filter((c) => c.kind !== 'join').sort((a, b) => a.from - b.from);
      sp.flow.met = true;
      for (const c of sp.plan.chunks) sp.flow.chunks[c.id] = { probe: 1, hands: false, R: 9, L: 9, rubato: 9 };
      sp.plan.day = day(new Date());
      const mastery = (best: Record<string, number>) => {
        const m = new Array<number>(n).fill(0);
        for (const c of base) for (let b = c.from; b <= c.to; b++) m[b] = Math.max(m[b], Math.min(1, (best[c.id] ?? 0) / T));
        return m;
      };
      const t = Date.now() - 60_000;
      const at = (minAgo: number) => new Date(t - minAgo * 60_000).toISOString();
      let before: Record<string, number>;
      let takes: unknown[];
      let activeMs: number;
      let days: Record<string, { ms: number; clean: number }>;
      if (kind === 'good') {
        before = { [base[0].id]: Math.round(T * 0.52), [base[1].id]: Math.round(T * 0.5), [base[2].id]: 0 };
        const after = { [base[0].id]: Math.round(T * 0.62), [base[1].id]: Math.round(T * 0.58), [base[2].id]: Math.round(T * 0.5) };
        for (const c of base) {
          c.best = after[c.id] ?? 0;
          c.status = c.best > 0 ? 'open' : c.status;
          c.tempo = Math.max(c.tempo, c.best + 2);
        }
        sp.plan.cursor = base[2].id;
        sp.plan.log = [{ at: new Date(Date.now() - 3 * 86400000).toISOString(), chunk: base[0].id, tempo: Math.round(T * 0.4), acc: 1, clean: true }];
        const c0 = base[0];
        const c2 = base[2];
        const acc0 = [0.82, 0.88, 0.91, 0.96, 0.94, 0.97, 0.98];
        takes = [
          ...acc0.map((a, i) => ({ at: at(17 - i * 2), durMs: 9000, src: 'midi', kind: 'rep', chunk: c0.id, from: c0.from, to: c0.to, tempo: Math.round(T * (0.52 + i * 0.015)), clean: a >= 0.95, acc: a, wrongBars: a < 0.95 ? { [c0.from + 2]: 2 } : {}, issue: a < 0.95 ? 'notes' : null })),
          ...[0.84, 0.92, 0.97, 0.98].map((a, i) => ({ at: at(4 - i), durMs: 9000, src: 'midi', kind: 'rep', chunk: c2.id, from: c2.from, to: c2.to, tempo: Math.round(T * 0.5), clean: a >= 0.95, acc: a, wrongBars: a < 0.95 ? { [c2.from + 1]: 1 } : {}, issue: a < 0.95 ? 'notes' : null })),
        ];
        activeMs = 18 * 60_000;
        days = { [daysAgo(4)]: { ms: 6 * 60_000, clean: 2 }, [daysAgo(3)]: { ms: 8 * 60_000, clean: 3 }, [daysAgo(2)]: { ms: 5 * 60_000, clean: 0 }, [daysAgo(1)]: { ms: 12 * 60_000, clean: 4 }, [daysAgo(0)]: { ms: 18 * 60_000, clean: 6 } };
      } else {
        before = { [base[0].id]: Math.round(T * 0.6), [base[1].id]: Math.round(T * 0.55) };
        for (const c of base) {
          c.best = before[c.id] ?? 0;
          c.status = c.best > 0 ? 'open' : c.status;
        }
        const c = base[1];
        sp.plan.cursor = c.id;
        const w = c.from + 2;
        sp.plan.trouble = { [w]: { fails: 4, clean: 0, days: [daysAgo(1), daysAgo(0)] } };
        takes = [0.71, 0.78, 0.74, 0.86, 0.83, 0.88].map((a, i) => ({ at: at(9 - i * 1.5), durMs: 10000, src: 'midi', kind: 'rep', chunk: c.id, from: c.from, to: c.to, tempo: Math.round(T * 0.55) - i, clean: false, acc: a, wrongBars: { [w]: 2, [w + 1]: i % 2 }, issue: 'notes' }));
        activeMs = 9 * 60_000;
        days = { [daysAgo(6)]: { ms: 7 * 60_000, clean: 1 }, [daysAgo(5)]: { ms: 6 * 60_000, clean: 1 }, [daysAgo(4)]: { ms: 9 * 60_000, clean: 2 }, [daysAgo(0)]: { ms: 9 * 60_000, clean: 0 } };
      }
      const m = mastery(before);
      sp.session = { id: `s-${t}`, startedAt: at(18), activeMs, start: { mastery: m, best: before, playable: m.filter((x) => x > 0).length / n }, takes };
      sp.days = days;
      delete sp.nudgedOn;
      await new Promise((r) => {
        const tx = db.transaction('pieces', 'readwrite');
        tx.objectStore('pieces').put(all, 'all');
        tx.oncomplete = r;
      });
      // the UI language for this case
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

const endSession = async (page: Page) => {
  await page.reload();
  await expect(page.locator('[data-piece-pause]')).toBeVisible();
  await page.locator('[data-piece-pause]').click();
  await page.locator('[data-piece-end]').click();
  await expect(page.locator('[data-session-debrief]')).toBeVisible();
  await page.waitForTimeout(300);
};

const fits = async (page: Page) => {
  const { sh, ih } = await page.evaluate(() => ({ sh: document.scrollingElement!.scrollHeight, ih: window.innerHeight }));
  expect(sh, 'the summary fits one phone screen').toBeLessThanOrEqual(ih + 1);
};

/**
 * Every tempo and bar range reads left to right on screen, in either language: inside each <bdi dir="ltr"> of the
 * summary, the first character sits left of the last (so "♩ = 77" never shows as "77 = ♩", nor "9–12" as "12–9").
 */
const ltrOnScreen = async (page: Page, sel = '[data-session-debrief]') => {
  const { bad, seen } = await page.evaluate((sel) => {
    const out: string[] = [];
    let seen = 0;
    for (const b of document.querySelectorAll(`${sel} bdi`)) {
      const t = b.firstChild;
      if (!t || t.nodeType !== 3 || (t.textContent ?? '').trim().length < 2) continue;
      const n = t.textContent!.length;
      seen++;
      const at = (i: number) => { const r = document.createRange(); r.setStart(t, i); r.setEnd(t, i + 1); return r.getBoundingClientRect().left; };
      if (!(at(0) < at(n - 1))) out.push(t.textContent!);
    }
    return { bad: out, seen };
  }, sel);
  expect(bad, `tempos and bar ranges read left to right (${sel})`).toEqual([]);
  return seen;
};
const words = async (page: Page, lang: 'he' | 'en', hard: boolean) => {
  const card = page.locator('[data-session-debrief]');
  // the share tile says what its tempo means, and always has a second line ("was 13%", "new today", "same as at the start")
  await expect(card.locator('[data-sum-tile="playable"] > span')).toContainText(lang === 'he' ? /מהיצירה נקי, בקצב ♩ = \d+ ומעלה/ : /of the piece clean, at ♩ = \d+ or faster/);
  await expect(card.locator('[data-sum-tile="playable"] small')).toHaveText(hard ? (lang === 'he' ? 'כמו בתחילת התרגול' : 'same as at the start') : /\S/);
  if (lang === 'he') {
    await expect(card).not.toContainText('ניגון');
    await expect(card.locator('[data-sum-next] bdi').filter({ hasText: /^♩ = \d+$/ })).toHaveCount(1);
  }
  await ltrOnScreen(page);
  // the share tile's tempo on its own: isolated, left to right on screen, and on one line with the word before it
  expect(await ltrOnScreen(page, '[data-sum-tile="playable"]')).toBeGreaterThanOrEqual(1);
  const nw = card.locator('[data-sum-tile="playable"] .pc-sum-nw');
  await expect(nw).toHaveText(lang === 'he' ? /^בקצב ♩ = \d+$/ : /^at ♩ = \d+$/);
  // one line: the bidi runs give several boxes, all on the same line
  expect(await nw.evaluate((e) => new Set([...e.getClientRects()].map((r) => Math.round(r.top / 4))).size), 'one line').toBe(1);
};

const shot = async (page: Page, name: string) => {
  if (!SHOTS) return;
  await page.screenshot({ path: `${SHOTS}/${name}-phone.png` });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${SHOTS}/${name}-desktop.png` });
  await page.setViewportSize({ width: 390, height: 844 });
};

test('the session summary: progress words, one phone screen, he + en, good and hard sessions', async ({ page }) => {
  test.setTimeout(180_000);
  await setUp(page);
  for (const lang of ['he', 'en'] as const) {
    await seed(page, 'good', lang);
    await endSession(page);
    const card = page.locator('[data-session-debrief]');
    await expect(card.locator('.pc-sum-title')).toHaveText(lang === 'he' ? 'התקדמות יפה היום.' : 'A real step forward today.');
    await expect(card.locator('[data-sum-tile="playable"]')).toBeVisible();
    await expect(card.locator('[data-sum-tile="tempo"]')).toBeVisible();
    await expect(card.locator('[data-sum-line="streak"]')).toHaveText(lang === 'he' ? /^יום 5 ברציפות על / : /^Day 5 in a row on /);
    await expect(card.locator('[data-sum-spark="acc"]')).toBeVisible();
    await expect(card).not.toContainText(/(^|\D)0 (clean|נקיים)|!/);
    await words(page, lang, false);
    await fits(page);
    await shot(page, `good-${lang}`);

    await seed(page, 'hard', lang);
    await endSession(page);
    await expect(card.locator('.pc-sum-title')).toHaveText(lang === 'he' ? 'סיכום התרגול' : 'Session summary');
    await expect(card.locator('[data-sum-small]')).toContainText(lang === 'he' ? 'הכי קרוב: 88%' : 'closest: 88%');
    await expect(card.locator('[data-sum-weak]')).toBeVisible();
    await expect(card.locator('[data-sum-line="streak"]')).toHaveText(lang === 'he' ? /יום 1 של רצף חדש$/ : /day 1 of a new run$/);
    await expect(card.locator('[data-sum-practise]')).toBeVisible();
    await words(page, lang, true);
    await fits(page);
    await shot(page, `hard-${lang}`);
  }
  // Done books the minutes and leaves; the run label shows on the library card while it is alive
  await seed(page, 'good', 'en');
  await endSession(page);
  await page.locator('[data-debrief-done]').click();
  await page.goto('/?unlock=all#/classical');
  await expect(page.locator('[data-piece-run]').first()).toBeVisible();
  if (SHOTS) await page.locator('[data-piece-continue]').screenshot({ path: `${SHOTS}/library-run-label-en.png` });
});
