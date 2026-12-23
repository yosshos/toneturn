// The owner's Czerny 599/21 repro kit (2026-12-17): a stub keyboard, speech that never settles / settles / fails, a suspended audio output,
// the owner's stored piece state, and a take played on the stub keys. Used by pieceStuckStart.spec.ts and pieceBlockers.spec.ts.
import { expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

export type Speech = 'default' | 'stuck' | 'works' | 'rejects';
export type Audio = 'running' | 'suspended';
export type Midi = 'early' | 'late';

/** A stub keyboard that can send notes; `late`: the access resolves a few seconds after the page loaded (the real one resolves after the grant is looked up). */
export async function stubKeyboard(page: Page, when: Midi): Promise<void> {
  await page.addInitScript((late) => {
    const input: { name: string; onmidimessage: null | ((e: { data: Uint8Array; timeStamp: number }) => void) } = { name: 'Test Keys', onmidimessage: null };
    (window as unknown as { __kb: typeof input }).__kb = input;
    const access = { inputs: new Map([['1', input]]), outputs: new Map(), onstatechange: null };
    Object.defineProperty(navigator, 'requestMIDIAccess', { value: async () => (late ? (await new Promise((r) => setTimeout(r, 4000)), access) : access) });
  }, when === 'late');
}

/** An audio output that never opens: the AudioContext stays "suspended" (a Bluetooth sink that is not ready, a page without a user gesture). */
export async function suspendedAudio(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const proto = AudioContext.prototype;
    Object.defineProperty(proto, 'state', { get: () => 'suspended', configurable: true });
    proto.resume = () => new Promise(() => {});
  });
}

export async function seedOwnerPiece(page: Page, lang: 'en' | 'he'): Promise<string> {
  const fixture = JSON.parse(readFileSync('tests/fixtures/czerny599-21-2026-12-17.json', 'utf8'));
  return page.evaluate(
    async ({ lang, fixture }) => {
      const imp = (x: string): Promise<any> => import(/* @vite-ignore */ x); // eslint-disable-line @typescript-eslint/no-explicit-any
      const lib = await imp('/src/content/classicalLibrary.ts');
      const Pieces = await imp('/src/ui/Pieces.tsx');
      const store = await imp('/src/storage/pieceStore.ts');
      const id: string = await Pieces.openLibraryPiece(lib.libraryItem('czerny-599-21'), lang);
      const ps = await store.loadPieces();
      const sp = ps.find((x: { id: string }) => x.id === id);
      // the owner's synced state over the freshly built piece (the score is the library's); today's day so the plan is "today's"
      sp.plan = fixture.plan;
      sp.flow = fixture.flow;
      sp.days = fixture.days;
      sp.closed = fixture.closed;
      sp.sessions = fixture.sessions;
      sp.minutes = fixture.minutes;
      sp.bestRun = fixture.bestRun;
      sp.addedAt = fixture.addedAt;
      delete sp.session;
      await store.savePieces(ps);
      return id;
    },
    { lang, fixture },
  );
}

/** Replace what Toni's voice does (the app's one `tts`): never settles / settles after a moment / throws; counts the calls. */
export async function stubSpeech(page: Page, mode: Speech): Promise<void> {
  if (mode === 'default') return;
  await page.evaluate(async (mode) => {
    const imp = (x: string): Promise<any> => import(/* @vite-ignore */ x); // eslint-disable-line @typescript-eslint/no-explicit-any
    const svc = await imp('/src/ui/services.ts');
    const w = window as unknown as { __said: { text: string; at: number; settled: number | null }[] };
    w.__said = [];
    (svc.tts as unknown as { speak: unknown }).speak = (text: string, _l: string, signal: AbortSignal, _v?: string, _parts?: unknown, o?: { progress?: { length(ms: number): void } }) => {
      const rec = { text, at: performance.now(), settled: null as number | null };
      w.__said.push(rec);
      if (mode === 'stuck') return new Promise<void>(() => {}); // an audio output that never ends the line
      if (mode === 'rejects') return Promise.reject(new Error('audio failed'));
      o?.progress?.length(600); // the engine's first audio
      return new Promise<void>((res) => {
        const t = setTimeout(() => ((rec.settled = performance.now()), res()), 600);
        signal.addEventListener('abort', () => (clearTimeout(t), res()), { once: true });
      });
    };
  }, mode);
}

/** DIAG=1: what the take region and the speech trace look like right now (printed, never asserted). */
export async function dump(page: Page, label: string): Promise<void> {
  if (!process.env.DIAG) return;
  const d = await page.evaluate(() => {
    const q = (s: string) => !!document.querySelector(s);
    const take = document.querySelector('.pc-take');
    return {
      take: take ? { cls: take.className, busy: take.getAttribute('aria-busy'), kids: [...take.querySelectorAll('[data-drill-play],[data-drill-stop],.input-src-chip,[data-midi-missing],[data-lat-gate],.latency-gate')].map((e) => e.className || e.tagName) } : null,
      wait: q('[data-wait-mode]'), stop: q('[data-drill-stop]'), play: q('[data-drill-play]'), next: q('[data-piece-result="take"] [data-result-next]'), paused: q('[data-piece-paused]'),
      cursor: (document.querySelector('.score-cursor') as HTMLElement | null)?.style.cssText ?? null,
      text: document.body.innerText.replace(/\s+/g, ' ').slice(120, 520),
    };
  });
  console.log(`[diag ${label}] ${JSON.stringify(d)}`);
}

export const notes = (page: Page, midis: number[]) =>
  page.evaluate((midis) => {
    const kb = (window as unknown as { __kb: { onmidimessage: null | ((e: { data: Uint8Array; timeStamp: number }) => void) } }).__kb;
    for (const m of midis) {
      kb.onmidimessage?.({ data: new Uint8Array([0x90, m, 80]), timeStamp: performance.now() });
      setTimeout(() => kb.onmidimessage?.({ data: new Uint8Array([0x80, m, 0]), timeStamp: performance.now() }), 120);
    }
    return !!kb.onmidimessage;
  }, midis);

/** The take is armed: counting in or running (its stop control / the cursor), or the wait pass is live (its note counter). */
export const armed = (page: Page) => page.evaluate(() => !!document.querySelector('[data-drill-stop], [data-wait-mode]'));

/**
 * Play the armed take's passage on the stub keys and see its result (the between-takes hold with its Next button shows, however
 * briefly). The passage is the task's own bars (the range chip's "bars 13–16"), at the task's tempo, both hands as written;
 * an untimed wait pass gets the same notes one after the other.
 */
export async function playAndSeeResult(page: Page, id: string): Promise<void> {
  await page.evaluate(() => {
    const w = window as unknown as { __sawNext: boolean; __nextAt: number };
    w.__sawNext = false;
    w.__nextAt = 0;
    new MutationObserver(() => {
      if (document.querySelector('[data-piece-result="take"] [data-result-next]')) {
        if (!w.__sawNext) w.__nextAt = Date.now();
        w.__sawNext = true;
      }
    }).observe(document.body, { subtree: true, childList: true });
  });
  await dump(page, 'before play');
  await page.evaluate(async (id) => {
    const kb = (window as unknown as { __kb: { onmidimessage: null | ((e: { data: Uint8Array; timeStamp: number }) => void) } }).__kb;
    const send = (b: number[]) => kb.onmidimessage?.({ data: new Uint8Array(b), timeStamp: performance.now() });
    const db = await new Promise<IDBDatabase>((r) => {
      const q = indexedDB.open('toneturn-pieces');
      q.onsuccess = () => r(q.result);
    });
    type P = { id: string; piece: { bars: { start: number }[]; notes: { midi: number; start: number; bar: number }[] } };
    const all = await new Promise<P[]>((r) => {
      const q = db.transaction('pieces').objectStore('pieces').get('all');
      q.onsuccess = () => r(q.result);
    });
    const { piece } = all.find((x) => x.id === id)!;
    const nums = (document.querySelector('[data-piece-range]')?.getAttribute('title') ?? '').match(/\d+/g)!.map(Number);
    const from = nums[0] - 1;
    const to = (nums[1] ?? nums[0]) - 1;
    const wait = !!document.querySelector('[data-wait-mode]');
    if (!wait) {
      const w0 = performance.now();
      const shown = () => {
        const c = document.querySelector('.score-cursor') as HTMLElement | null;
        return !!c && c.style.display !== 'none' && !!c.style.left;
      };
      while (!shown() && performance.now() - w0 < 20_000) await new Promise((res) => setTimeout(res, 5));
    }
    const bpm = Number(document.body.innerText.match(/♩ = (\d+)/)?.[1] ?? 80);
    const ns = piece.notes.filter((n) => n.bar >= from && n.bar <= to);
    const onsets = [...new Set(ns.map((n) => n.start))].sort((a, b) => a - b);
    const beat0 = piece.bars[from].start;
    const t0 = performance.now();
    for (const [i, s] of onsets.entries()) {
      const due = wait ? t0 + i * 160 : t0 + ((s - beat0) * 60000) / bpm;
      while (performance.now() < due) await new Promise((res) => setTimeout(res, Math.max(0, Math.min(4, due - performance.now()))));
      const keys = ns.filter((n) => n.start === s).map((n) => n.midi);
      for (const m of keys) send([0x90, m, 80]);
      const next = onsets[i + 1];
      const hold = wait ? 80 : next === undefined ? 300 : Math.max(40, ((next - s) * 60000) / bpm - 40);
      setTimeout(() => keys.forEach((m) => send([0x80, m, 0])), hold);
    }
    const w1 = performance.now();
    while (!document.querySelector('[data-piece-result="take"] [data-result-next]') && performance.now() - w1 < 20_000) await new Promise((res) => setTimeout(res, 50));
  }, id);
  await dump(page, 'after play');
  expect(await page.evaluate(() => (window as unknown as { __sawNext: boolean }).__sawNext), 'the take graded and its result came').toBe(true);
}

