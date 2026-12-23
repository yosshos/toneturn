// Helpers for the piece take screen specs: a learner's settings, a stub MIDI keyboard, a library piece opened straight on
// its take screen (past the meet page and stages 1-3), optionally with the owner's 2026-12-09 Minuet plan (the balanced
// scheduler's "next part" task with its reason line, the defer link and the condition line).
import { expect, type Page } from '@playwright/test';

/** A stub MIDI keyboard named "Test Keys" (the app enables MIDI by itself: the browser has granted it). */
export async function stubMidi(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const input = { name: 'Test Keys', onmidimessage: null };
    Object.defineProperty(navigator, 'requestMIDIAccess', { value: async () => ({ inputs: new Map([['1', input]]), outputs: new Map(), onstatechange: null }) });
  });
}

export async function seedLearner(page: Page, lang: 'en' | 'he', extra: Record<string, unknown> = {}): Promise<void> {
  await page.goto('/manifest.webmanifest');
  await page.evaluate(
    async ({ lang, extra }) => {
      const now = new Date().toISOString();
      const progress = { version: 1, xp: 0, applied: [], lessons: { placement: { completions: 1 } }, history: [], streak: { count: 1, lastDay: now.slice(0, 10) }, review: [] };
      const drills = { showFingering: true, keyOrder: 'fifths-up', continuous: 'off', continuousAccuracy: 0.95, emphasis: 'both', inPath: true, inWorkout: true, instrument: 'piano' };
      const settings = { version: 2, uiLang: lang, inputLang: lang, outputLang: lang, mode: 'buttons', voiceConsent: true, headphones: true, micLatencyMs: 60, intake: { v: 1, at: now, music: 1, singing: 1, theory: 1, reading: 1, plays: ['keys'], priorities: null, motivation: 'learn', minutes: 10, goal: 'general', leaveOut: [], packs: [], noSing: false, noMic: false }, courses: ['ear', 'keys'], activeCourse: 'keys', courseStart: { keys: { legacy: true } }, seenVersion: '9.9.9', drills, ...extra };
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
    { lang, extra },
  );
  await page.goto(`/?lang=${lang}#/classical`);
  await expect(page.locator('[data-classical-library]')).toBeVisible({ timeout: 90_000 });
}

/**
 * The coach asks for these bars (0-based) whatever its plan says: a screen spec walks the parts of a piece without playing its
 * way to each. (The dev server's module, as served to this page only.)
 */
export async function askForBars(page: Page, from: number, to: number): Promise<void> {
  await page.route('**/src/engine/piece/balanced.ts*', async (route) => {
    const res = await route.fetch();
    const src = await res.text();
    const out = src.replace(/return \{\s*\.\.\.t,\s*bps:/, `return { ...t, from: ${from}, to: ${to}, bps:`);
    if (out === src) throw new Error('askForBars: balancedTask changed');
    await route.fulfill({ response: res, body: out });
  });
}

/**
 * Open library pieces on their take screen: each piece's chunks past the read-through, hands and rubato stages (the
 * tempo ladder runs). `owner`: the Minuet gets the owner's plan of 2026-12-09 (tests/fixtures/minuetRun-2026-12-09.json).
 * Returns the stored piece ids, in the order given.
 */
export async function preparePieces(page: Page, lang: 'en' | 'he', libIds: string[], o: { owner?: boolean } = {}): Promise<string[]> {
  return page.evaluate(
    async ({ lang, libIds, owner }) => {
      const imp = (x: string): Promise<any> => import(/* @vite-ignore */ x); // eslint-disable-line @typescript-eslint/no-explicit-any
      const lib = await imp('/src/content/classicalLibrary.ts');
      const Pieces = await imp('/src/ui/Pieces.tsx');
      const store = await imp('/src/storage/pieceStore.ts');
      const coach = await imp('/src/engine/piece/coach.ts');
      const ids: string[] = [];
      for (const id of libIds) ids.push(await Pieces.openLibraryPiece(lib.libraryItem(id), lang));
      const ps = await store.loadPieces();
      const fix = owner ? await (await fetch('/tests/fixtures/minuetRun-2026-12-09.json')).json() : null;
      for (const sp of ps) {
        if (!ids.includes(sp.id)) continue;
        if (fix && sp.libId === 'minuet-g-anh114') {
          const { sections: _s, phraseEnds: _p, ...p0 } = coach.initPlan(sp.piece, { target: fix.target }, new Date().toISOString().slice(0, 10));
          sp.plan = { ...p0, chunks: fix.chunks.map((c: object) => ({ ...c, recent: [] })), order: [...fix.order], cursor: 'j0-47', trouble: fix.trouble, warm: [], log: [...fix.log], totalUps: fix.totalUps, troubleQueue: [] };
        }
        sp.flow = { ...sp.flow, met: true, chunks: Object.fromEntries(sp.plan.chunks.map((c: { id: string }) => [c.id, { probe: 1, hands: false, R: 9, L: 9, rubato: 9 }])) };
      }
      await store.savePieces(ps);
      return ids;
    },
    { lang, libIds, owner: !!o.owner },
  );
}

/** The piece's take screen (its practice page, opened as Repertoire opens it). */
export async function openPiece(page: Page, lang: 'en' | 'he', id: string): Promise<void> {
  await page.goto(`/?lang=${lang}#/repertoire/score/${encodeURIComponent(id)}`);
  // a hash-only change keeps the open piece: load the address afresh
  await page.reload();
  await expect(page.locator('[data-piece-practice]')).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('[data-drill-play], [data-piece-pausebar]').first()).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(600);
}

/**
 * Text clipped at its start or its end (owner 2026-12-09: "V Anh. 114" — the catalogue lost its start in RTL, again):
 * every visible text node under `root`, against every ancestor up to `root` that clips (overflow other than visible):
 * the node's glyph rects must lie inside the clipping box, and a single-line element that clips must not be narrower
 * than its content (scrollWidth > clientWidth). Text clipped on purpose is reported too — the header has no such text.
 */
export async function clippedText(page: Page, root: string): Promise<string[]> {
  return page.evaluate((root) => {
    const out: string[] = [];
    const top = document.querySelector(root);
    if (!top) return [`${root}: not found`];
    const walk = document.createTreeWalker(top, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const t = (n.textContent ?? '').trim();
      if (!t) continue;
      const p = n.parentElement!;
      if (p.closest('.sr-only, .visually-hidden, [aria-hidden="true"], svg')) continue;
      const cs = getComputedStyle(p);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      const r = document.createRange();
      r.selectNodeContents(n);
      const rects = Array.from(r.getClientRects()).filter((q) => q.width > 0 && q.height > 0);
      if (!rects.length) continue;
      for (let a: Element | null = p; a; a = a === top ? null : a.parentElement) {
        const ac = getComputedStyle(a);
        const clips = ac.overflowX !== 'visible' || ac.overflowY !== 'visible' || ac.textOverflow === 'ellipsis';
        if (!clips) continue;
        const he = a as HTMLElement;
        const b = a.getBoundingClientRect();
        const name = `${a.tagName.toLowerCase()}${typeof a.className === 'string' && a.className ? '.' + a.className.trim().split(/\s+/)[0] : ''}`;
        // declared: may end in an ellipsis (the browser cuts at the end only), its full text as the title
        if (a.getAttribute('data-truncate') === 'end' && ac.textOverflow === 'ellipsis' && ac.whiteSpace === 'nowrap' && a.getAttribute('title') === (a.textContent ?? '').trim()) {
          const top2 = top.getBoundingClientRect();
          if (b.left < top2.left - 0.5 || b.right > top2.right + 0.5) out.push(`${name} "${t.slice(0, 40)}": its box ${Math.round(b.left)}..${Math.round(b.right)} outside the header`);
          break;
        }
        if (he.scrollWidth > he.clientWidth + 1) {
          out.push(`${name} "${t.slice(0, 40)}": content ${he.scrollWidth} px in ${he.clientWidth} px`);
          break;
        }
        if (he.scrollHeight > he.clientHeight + 1 && ac.webkitLineClamp && ac.webkitLineClamp !== 'none') {
          out.push(`${name} "${t.slice(0, 40)}": clamped (${he.scrollHeight} px in ${he.clientHeight} px)`);
          break;
        }
        const bad = rects.find((q) => q.left < b.left - 0.5 || q.right > b.right + 0.5 || q.top < b.top - 1 || q.bottom > b.bottom + 1);
        if (bad) {
          out.push(`${name} "${t.slice(0, 40)}": glyphs ${Math.round(bad.left)}..${Math.round(bad.right)} outside ${Math.round(b.left)}..${Math.round(b.right)}`);
          break;
        }
      }
    }
    return [...new Set(out)];
  }, root);
}

/**
 * Play the take's passage on the stub keys (a take with hardly any written note in it is "not played" and recorded as
 * nothing, take.ts notPlayed): from the moment the cursor shows (the take's first beat) every written onset of the
 * passage at the screen's tempo, then wait for the result. `wrong`: every 3rd onset a semitone off (an unclean take); `missEvery`: every n-th onset a semitone off.
 * The stored piece is the first one, or the one with `id`. Returns the onsets sent.
 */
export async function playPassage(page: Page, o: { id?: string; wrong?: boolean; missEvery?: number } = {}): Promise<number> {
  return page.evaluate(async ({ id, wrong, missEvery }) => {
    const acc = await navigator.requestMIDIAccess();
    const input = [...acc.inputs.values()][0] as unknown as { onmidimessage: null | ((e: { data: Uint8Array; timeStamp: number }) => void) };
    const send = (b: number[], ts = performance.now()) => input.onmidimessage?.({ data: new Uint8Array(b), timeStamp: ts });
    const db = await new Promise<IDBDatabase>((r) => {
      const q = indexedDB.open('toneturn-pieces');
      q.onsuccess = () => r(q.result);
    });
    type P = { id: string; piece: { bars: { start: number }[]; notes: { midi: number; start: number; bar: number }[] } };
    const all = await new Promise<P[]>((r) => {
      const q = db.transaction('pieces').objectStore('pieces').get('all');
      q.onsuccess = () => r(q.result);
    });
    const { piece } = (id && all.find((x) => x.id === id)) || all[0];
    const shown = () => {
      const c = document.querySelector('.score-cursor') as HTMLElement | null;
      return !!c && c.style.display !== 'none' && !!c.style.left;
    };
    const w0 = performance.now();
    while (!shown() && performance.now() - w0 < 60_000) await new Promise((res) => setTimeout(res, 5));
    const t0 = performance.now();
    const range = [...document.querySelectorAll('[data-score-bar].range')].map((e) => Number(e.getAttribute('data-score-bar')));
    const from = Math.min(...range);
    const to = Math.max(...range);
    const bpm = Number(document.body.innerText.match(/♩ = (\d+)/)?.[1] ?? 80);
    const beat0 = piece.bars[from].start;
    const ns = piece.notes.filter((n) => n.bar >= from && n.bar <= to);
    const onsets = [...new Set(ns.map((n) => n.start))].sort((a, b) => a - b);
    for (const [i, s] of onsets.entries()) {
      const due = t0 + ((s - beat0) * 60000) / bpm;
      while (performance.now() < due) await new Promise((res) => setTimeout(res, Math.max(0, Math.min(4, due - performance.now()))));
      const keys = ns.filter((n) => n.start === s).map((n) => (((wrong && i % 3 === 2) || (missEvery && i % missEvery === missEvery - 1)) ? n.midi + 1 : n.midi));
      for (const m of keys) send([0x90, m, 80], due); // stamped when it was due: a late timer never moves the note
      const next = onsets[i + 1];
      const hold = next === undefined ? 300 : Math.max(40, ((next - s) * 60000) / bpm - 40);
      setTimeout(() => keys.forEach((m) => send([0x80, m, 0], due + hold)), hold);
    }
    const w1 = performance.now();
    while (!document.querySelector('[data-piece-result="take"] [data-result-next]') && performance.now() - w1 < 20_000) await new Promise((res) => setTimeout(res, 50));
    return onsets.length;
  }, { id: o.id ?? null, wrong: !!o.wrong, missEvery: o.missEvery ?? 0 });
}
