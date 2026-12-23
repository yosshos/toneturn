import { expect, test, type Page } from '@playwright/test';
import { playPassage } from './pieceScreenKit';

// Owner 2026-12-03 (0.157, the Minuet on the tempo ladder, MIDI): "the cursor disappeared, it doesn't move between the
// notes and there is no scroll" and "the count-in starts while Toni is still talking". Causes: the coach's 50 ms
// cursor interval was re-created on every render (a busy screen starved it, the cursor froze after a beat or two); a
// note on the keys counted as Play while the last result / Toni was still on (a count-in under his voice, then the
// next take cut it off). Guards: on the ladder the cursor walks the whole passage and the score scrolls with it; a
// note during the result does not start a count-in.
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, ...(process.env.E2E_BASE ? { baseURL: process.env.E2E_BASE } : {}) });

type MidiIn = { onmidimessage: null | ((e: { data: Uint8Array; timeStamp: number }) => void) };

const setUp = async (page: Page, stage: 'ladder' | 'rubato' | 'hands-R' = 'ladder') => {
  await page.addInitScript(() => {
    const input = { id: 'k1', name: 'Test Keys', manufacturer: 'T', state: 'connected', connection: 'open', type: 'input', addEventListener() {}, removeEventListener() {}, onmidimessage: null };
    (window as unknown as { __midiIn: typeof input }).__midiIn = input;
    Object.defineProperty(navigator, 'requestMIDIAccess', { value: async () => ({ inputs: new Map([['1', input]]), outputs: new Map(), onstatechange: null }) });
  });
  await page.goto('/manifest.webmanifest');
  await page.evaluate(async () => {
    const now = new Date().toISOString();
    const progress = { version: 1, xp: 0, applied: [], lessons: {}, history: [], streak: { count: 1, lastDay: now.slice(0, 10) }, review: [] };
    const drills = { showFingering: true, keyOrder: 'fifths-up', continuous: 'off', continuousAccuracy: 0.95, emphasis: 'both', inPath: true, inWorkout: true, instrument: 'piano' };
    const settings = { version: 2, uiLang: 'he', inputLang: 'he', outputLang: 'he', mode: 'buttons', voiceConsent: true, intake: { v: 1, at: now, music: 1, singing: 1, theory: 1, reading: 1, plays: ['keys'], priorities: null, motivation: 'learn', minutes: 10, goal: 'general', packs: [], noSing: false, noMic: false }, courses: ['ear', 'keys'], activeCourse: 'keys', seenVersion: '9.9.9', drills, midiInput: 'auto' };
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
  await page.goto('/?unlock=all#/settings/midi');
  await page.getByRole('radio').filter({ hasText: /אוטומטי|Auto/ }).first().click().catch(() => {});
  await page.waitForTimeout(800);
  await page.goto('/?unlock=all#/classical');
  // the library lists composers first (design pass step 6): Petzold's page (the strip, else the Composer sheet), then the piece
  await expect(page.locator('[data-classical-library]')).toBeVisible({ timeout: 60_000 });
  const petzold = page.locator('[data-library-composer-open="Petzold"]').first();
  if (!(await petzold.isVisible().catch(() => false))) await page.locator('[data-library-composer-chip]').click();
  await petzold.click();
  await expect(page.locator('[data-library-composer="Petzold"]')).toBeVisible();
  await page.locator('[data-library-composer="Petzold"]').getByText('מינואט בסול מז׳ור', { exact: true }).first().click();
  await page.getByRole('button', { name: 'להתחיל', exact: true }).click();
  await page.waitForTimeout(1500);
  // every passage past the untimed stages: the tempo ladder (the owner's state)
  await page.evaluate(async (stage) => {
    const db = await new Promise<IDBDatabase>((r) => {
      const q = indexedDB.open('toneturn-pieces');
      q.onsuccess = () => r(q.result);
    });
    const all = await new Promise<{ plan: { chunks: { id: string }[] }; flow: { met: boolean; chunks: Record<string, unknown> } }[]>((r) => {
      const q = db.transaction('pieces').objectStore('pieces').get('all');
      q.onsuccess = () => r(q.result);
    });
    const sp = all[0];
    sp.flow.met = true;
    for (const c of sp.plan.chunks) sp.flow.chunks[c.id] = stage === 'hands-R' ? { probe: 1, hands: true, R: 0, L: 0, rubato: 0 } : { probe: 1, hands: false, R: 9, L: 9, rubato: stage === 'ladder' ? 9 : 0 };
    await new Promise((r) => {
      const tx = db.transaction('pieces', 'readwrite');
      tx.objectStore('pieces').put(all, 'all');
      tx.oncomplete = r;
    });
  }, stage);
  await page.reload();
  await expect(page.getByText(stage === 'ladder' ? 'סולם הטמפו' : stage === 'hands-R' ? 'יד ימין לבד' : 'לאט, בלי טמפו').first()).toBeVisible();
  const again = page.getByRole('button', { name: 'חיבור מחדש' });
  if (await again.isVisible().catch(() => false)) await again.click();
  if (stage === 'ladder') await expect(page.getByText(/MIDI: Test Keys/)).toBeVisible();
  else await expect(page.getByText(/מצב המתנה עובד עם מקלדת MIDI/)).toHaveCount(0);
};

test('the tempo ladder: the cursor walks the passage, the score follows, a note during the result starts nothing', async ({ page }) => {
  test.setTimeout(120_000);
  await setUp(page);
  await page.locator('[data-drill-play]').click();
  // sample the cursor through the take (bars 1–4 at the ladder's tempo) while the passage is played on the keys (since
  // 2026-12-08 a take with hardly a written note in it is "not played": no result)
  await page.evaluate(() => {
    // the cursor is drawn every frame once the take's beat runs (hidden in the count-in)
    const shown = () => {
      const c = document.querySelector('.score-cursor') as HTMLElement | null;
      return !!c && c.style.display !== 'none' && !!c.style.left;
    };
    const s = { xs: [] as string[], scrolls: [] as number[], live: 0, started: false };
    (window as unknown as { __cs: typeof s }).__cs = s;
    const id = setInterval(() => {
      if (document.querySelector('[data-piece-result="take"] [data-result-next]')) return clearInterval(id);
      if (!s.started && !shown()) return;
      s.started = true;
      // owner 2026-12-03: the notes light up while the take runs (no redraw: a data-live mark on the drawn note)
      s.live = Math.max(s.live, document.querySelectorAll('[data-score] [data-live]').length);
      const c = document.querySelector('.score-cursor') as HTMLElement | null;
      if (c && shown()) s.xs.push(`${c.style.top}|${c.style.left}`);
      s.scrolls.push((document.querySelector('[data-score]') as HTMLElement).scrollTop);
    }, 250);
  });
  expect(await playPassage(page)).toBeGreaterThan(4);
  const r = await page.evaluate(() => {
    const s = (window as unknown as { __cs: { xs: string[]; scrolls: number[]; live: number } }).__cs;
    return { distinct: new Set(s.xs).size, n: s.xs.length, scrolls: s.scrolls, live: s.live };
  });
  // the cursor keeps moving: (almost) every sample is a new place
  expect(r.distinct, JSON.stringify(r)).toBeGreaterThan(r.n * 0.7);
  // one bar a line on a phone: the score scrolls along with the cursor
  expect(Math.max(...r.scrolls), JSON.stringify(r.scrolls)).toBeGreaterThan(r.scrolls[0] + 100);
  expect(r.live, 'live marks during the take').toBeGreaterThan(0);
  // the take's result: a note on the keys while it is on screen does not start a count-in
  await expect(page.locator('[data-piece-result="take"] [data-result-next]')).toBeVisible({ timeout: 10_000 });
  await page.evaluate(() => {
    const w = window as unknown as { __midiIn: MidiIn };
    w.__midiIn.onmidimessage?.({ data: new Uint8Array([0x90, 60, 80]), timeStamp: performance.now() });
    w.__midiIn.onmidimessage?.({ data: new Uint8Array([0x80, 60, 0]), timeStamp: performance.now() });
  });
  await page.waitForTimeout(300);
  await expect(page.getByText(/^ספירה/)).toHaveCount(0);
});

// Owner 2026-12-03 (slowly, no tempo, MIDI): "it says I made a mistake without marking where". One wrong key in the
// pass: the line names what was played vs written, and the place is marked on the score.
test('slowly, no tempo (wait mode): a wrong key is named and marked', async ({ page }) => {
  test.setTimeout(120_000);
  await setUp(page, 'rubato');
  await expect(page.locator('[data-wait-mode]')).toBeVisible();
  await page.evaluate(async () => {
    const w = window as unknown as { __midiIn: MidiIn };
    const send = (b: number[]) => w.__midiIn.onmidimessage?.({ data: new Uint8Array(b), timeStamp: performance.now() });
    const wm = await import('/src/ui/WaitMode.tsx' as string);
    const db = await new Promise<IDBDatabase>((r) => {
      const q = indexedDB.open('toneturn-pieces');
      q.onsuccess = () => r(q.result);
    });
    const all = await new Promise<{ piece: unknown }[]>((r) => {
      const q = db.transaction('pieces').objectStore('pieces').get('all');
      q.onsuccess = () => r(q.result);
    });
    const groups = wm.waitGroups(all[0].piece, 0, 3) as { midis: number[] }[];
    for (let i = 0; i < groups.length; i++) {
      if (i === 2) {
        // a slip: one semitone below the written note
        send([0x90, groups[i].midis[0] - 1, 80]);
        send([0x80, groups[i].midis[0] - 1, 0]);
      }
      for (const m of groups[i].midis) send([0x90, m, 80]);
      await new Promise((res) => setTimeout(res, 120));
      for (const m of groups[i].midis) send([0x80, m, 0]);
      await new Promise((res) => setTimeout(res, 60));
    }
  });
  // owner 2026-12-04: one short line, the count only — the staff shows which note (the full line goes to the server row)
  await expect(page.locator(':is([data-result-line], .pc-coach)').first()).toContainText('צליל שגוי אחד — שוב.');
  await expect(page.locator('[data-piece-issue]')).toHaveCount(0);
  const pink = await page.evaluate(() => [...document.querySelectorAll('[data-score] svg *')].some((e) => (e.getAttribute('fill') ?? '').toLowerCase() === '#d6337a' || (e.getAttribute('style') ?? '').toLowerCase().includes('#d6337a')));
  expect(pink).toBe(true);
  // owner 2026-12-03 (as in Piano Marvel): the key pressed is drawn beside the written note
  await expect(page.locator('[data-score] [data-played-head]')).toHaveCount(1);
  // the written note that was not played is drawn empty
  await expect(page.locator('[data-score] [data-missed-head]')).toHaveCount(1);
  // the pass is queued for the server with its wrong key (owner 2026-12-03: these passes sent nothing)
  const row = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((r) => {
      const q = indexedDB.open('toneturn-traces');
      q.onsuccess = () => r(q.result);
    });
    if (!db.objectStoreNames.contains('traces')) return null;
    const v = await new Promise<{ d: { mode?: string; wrong?: number; wk?: unknown[] } }[] | undefined>((r) => {
      const q = db.transaction('traces').objectStore('traces').get('detail');
      q.onsuccess = () => r(q.result);
    });
    return (v ?? []).find((x) => x.d.mode === 'wait') ?? null;
  });
  expect(row?.d.wrong).toBe(1);
  expect(row?.d.wk?.length).toBe(1);
  if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/played-head.png` });
});

// Owner 2026-12-03 (Minuet in G, "Right hand alone, no tempo", both hands played): every left-hand key was drawn red
// beside a right-hand note on the treble staff and that note left hollow. The left hand is not judged in this step.
test('hands separate, right hand alone: the left hand playing along is not judged or drawn', async ({ page }) => {
  test.setTimeout(120_000);
  await setUp(page, 'hands-R');
  await expect(page.locator('[data-wait-mode]')).toBeVisible();
  const n = await page.evaluate(async () => {
    const w = window as unknown as { __midiIn: MidiIn };
    const send = (b: number[]) => w.__midiIn.onmidimessage?.({ data: new Uint8Array(b), timeStamp: performance.now() });
    const db = await new Promise<IDBDatabase>((r) => {
      const q = indexedDB.open('toneturn-pieces');
      q.onsuccess = () => r(q.result);
    });
    const all = await new Promise<{ piece: { bars: { start: number }[]; notes: { midi: number; start: number; bar: number; hand: string }[] }; plan: { chunks: { from: number; to: number }[] } }[]>((r) => {
      const q = db.transaction('pieces').objectStore('pieces').get('all');
      q.onsuccess = () => r(q.result);
    });
    const { piece, plan } = all[0];
    const c = plan.chunks[0];
    const ns = piece.notes.filter((x) => x.bar >= c.from && x.bar <= c.to);
    // both hands, onset by onset, the left hand first (and one left-hand key a semitone off)
    const onsets = [...new Set(ns.map((x) => x.start))].sort((a, b) => a - b);
    let bent = false;
    for (const t of onsets) {
      const at = ns.filter((x) => x.start === t).sort((a, b) => (a.hand === 'L' ? 0 : 1) - (b.hand === 'L' ? 0 : 1));
      const keys = at.map((x) => (x.hand === 'L' && !bent ? ((bent = true), x.midi + 1) : x.midi));
      for (const m of keys) send([0x90, m, 80]);
      await new Promise((res) => setTimeout(res, 120));
      for (const m of keys) send([0x80, m, 0]);
      await new Promise((res) => setTimeout(res, 60));
    }
    return ns.filter((x) => x.hand === 'L').length;
  });
  expect(n).toBeGreaterThan(0);
  // the pass is clean: no wrong key, every right-hand note played (with the left hand judged, it failed)
  await expect(page.getByText('יד ימין נקייה').first()).toBeVisible();
  await expect(page.locator('[data-piece-issue]')).toHaveCount(0);
  await expect(page.locator('[data-score] [data-played-head]')).toHaveCount(0);
  await expect(page.locator('[data-score] [data-missed-head]')).toHaveCount(0);
  await expect(page.locator('[data-wait-mode] small')).toHaveCount(0);
});

// Owner 2026-12-04 ("in the no-tempo stage the cursor is not in sync with what I play and lags behind"): in wait mode
// the cursor moved through React state, the whole score was redrawn for each new mark, then a 120 ms slide. Now the
// chord's last key puts the cursor on the next onset's notehead at the next frame, and the score is never redrawn.
test('slowly, no tempo (wait mode): the cursor follows the keys at once, onto the next notehead, no redraw', async ({ page }) => {
  test.setTimeout(120_000);
  await setUp(page, 'rubato');
  await expect(page.locator('[data-wait-mode]')).toBeVisible();
  await expect(page.locator('[data-score-cursor]')).toBeVisible();
  const r = await page.evaluate(async () => {
    const w = window as unknown as { __midiIn: MidiIn };
    const send = (b: number[]) => w.__midiIn.onmidimessage?.({ data: new Uint8Array(b), timeStamp: performance.now() });
    const wm = await import('/src/ui/WaitMode.tsx' as string);
    const db = await new Promise<IDBDatabase>((r) => {
      const q = indexedDB.open('toneturn-pieces');
      q.onsuccess = () => r(q.result);
    });
    const all = await new Promise<{ piece: unknown; plan: { chunks: { from: number; to: number }[]; order: string[] } }[]>((r) => {
      const q = db.transaction('pieces').objectStore('pieces').get('all');
      q.onsuccess = () => r(q.result);
    });
    const range = document.querySelectorAll('[data-score-bar].range');
    const from = Number(range[0].getAttribute('data-score-bar'));
    const to = Number(range[range.length - 1].getAttribute('data-score-bar'));
    const groups = wm.waitGroups(all[0].piece, from, to) as { midis: number[]; refs: number[] }[];
    const svg = document.querySelector('[data-score] svg');
    const cursor = () => document.querySelector('.score-cursor') as HTMLElement;
    const cx = () => {
      const b = cursor().getBoundingClientRect();
      return b.left + b.width / 2;
    };
    /** The written heads of a group: the nearest one's centre to the cursor. */
    const off = (refs: number[]) => {
      const x = cx();
      let best = Infinity;
      for (const r of refs)
        for (const g of document.querySelectorAll(`[data-score] [data-ni]`)) {
          if (!(g.getAttribute('data-ni') ?? '').split(' ').includes(String(r))) continue;
          for (const h of g.querySelectorAll('.vf-notehead')) {
            const b = h.getBoundingClientRect();
            best = Math.min(best, Math.abs(b.left + b.width / 2 - x));
          }
        }
      return best;
    };
    const frame = () => new Promise((res) => requestAnimationFrame(() => res(null)));
    const offs: number[] = [off(groups[0].refs)];
    const lags: number[] = [];
    const n = Math.min(groups.length - 1, 14);
    for (let i = 0; i < n; i++) {
      const before = cursor().style.left;
      const t = performance.now();
      for (const m of groups[i].midis) send([0x90, m, 80]);
      // the frame the cursor moves on
      while (cursor().style.left === before && performance.now() - t < 1000) await frame();
      lags.push(performance.now() - t);
      // no slide: where it is now is where it stays
      await frame();
      offs.push(off(groups[i + 1].refs));
      for (const m of groups[i].midis) send([0x80, m, 0]);
      await new Promise((res) => setTimeout(res, 80));
    }
    return { offs, lags, sameSvg: document.querySelector('[data-score] svg') === svg, marks: document.querySelectorAll('[data-score] [data-mark="ok"]').length, n };
  });
  // on the notehead of the next onset to play (a few px for the stroke and rounding)
  expect(Math.max(...r.offs), JSON.stringify(r.offs)).toBeLessThan(4);
  // within a frame or two of the last key of the chord (the very first key also wakes the app's own sound: not counted)
  // (before 2026-12-04 the median was ~58 ms with 500 ms long tasks: a full score redraw per key + a background loop)
  const lags = r.lags.slice(1).sort((a, b) => a - b);
  expect(lags[Math.floor(lags.length / 2)], JSON.stringify(r.lags)).toBeLessThan(35);
  expect(lags.filter((x) => x > 100).length, JSON.stringify(r.lags)).toBeLessThanOrEqual(1);
  // the played notes are painted green on the same drawing (not a redraw per note)
  expect(r.sameSvg).toBe(true);
  expect(r.marks).toBeGreaterThanOrEqual(r.n);
  if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/wait-cursor.png` });
});

// Owner 2026-12-05: the next take starts by itself after Toni's one line (no key to press), so Pause must stop it in
// every phase: during the result (Toni's line / the gap) nothing counts in while paused; Resume counts in again; Esc
// drops a count-in; End session shows the summary. The score shows the printed bar numbers (the repeat markers use them).
test('hands-free: Pause holds the next count-in, Resume (Space) counts in, Esc pauses, End session shows the summary', async ({ page }) => {
  test.setTimeout(150_000);
  await setUp(page);
  await expect(page.locator('[data-score-num]').first()).toBeAttached();
  await page.locator('[data-drill-play]').click();
  // a take with notes in it (a take with hardly a written note is not counted): the passage on the keys
  await playPassage(page);
  await expect(page.locator('[data-piece-result="take"] [data-result-next]')).toBeVisible({ timeout: 5000 });
  // the one line after the take is on screen (never empty)
  await expect(page.locator(':is([data-result-line], .pc-coach)')).not.toHaveText('');
  await page.locator('[data-piece-pause]').click();
  await expect(page.locator('[data-piece-paused]')).toBeVisible();
  await expect(page.locator('[data-drill-play]')).toHaveCount(0);
  await page.waitForTimeout(3000);
  await expect(page.locator('[data-pocket="count"]')).toHaveCount(0);
  // Resume with Space: the take mounts and counts in by itself (the resume button has focus: Space clicks it once)
  await page.keyboard.press(' ');
  await expect(page.locator('[data-piece-paused]')).toHaveCount(0);
  await expect(page.locator('[data-pocket="count"]')).toBeVisible({ timeout: 8000 });
  // Esc mid count-in: the take is dropped, nothing restarts on its own
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-piece-paused]')).toBeVisible();
  await page.waitForTimeout(2500);
  await expect(page.locator('[data-pocket="count"]')).toHaveCount(0);
  // End session: the session summary, never the main menu
  await page.locator('[data-piece-end]').click();
  await expect(page.locator('[data-session-debrief]')).toBeVisible();
});
