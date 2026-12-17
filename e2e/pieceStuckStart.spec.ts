// Owner-blocking bug 2026-12-17 (0.218): Czerny Op. 599 No. 21, "The music" 7/10, "Next part — bars 13–16": Toni says nothing,
// no count-in, notes are never registered, Pause → Resume does not help. This spec opens the owner's own piece state
// (tests/fixtures/czerny599-21-2026-12-17.json: the plan, the staged flow, the days) on a stub MIDI keyboard and asks, for
// every way the machine can differ (speech that never settles / settles / fails, the audio output suspended, the keyboard
// arriving after the screen, the page resumed at launch): does the next take arm (count-in or note wait) and does it hear the notes?
import { expect, test, type Page } from '@playwright/test';
import { seedLearner } from './pieceScreenKit';
import { readFileSync } from 'node:fs';

type Speech = 'default' | 'stuck' | 'works' | 'rejects';
type Audio = 'running' | 'suspended';
type Midi = 'early' | 'late';

/** A stub keyboard that can send notes; `late`: the access resolves a few seconds after the page loaded (the real one resolves after the grant is looked up). */
async function stubKeyboard(page: Page, when: Midi): Promise<void> {
  await page.addInitScript((late) => {
    const input: { name: string; onmidimessage: null | ((e: { data: Uint8Array; timeStamp: number }) => void) } = { name: 'Test Keys', onmidimessage: null };
    (window as unknown as { __kb: typeof input }).__kb = input;
    const access = { inputs: new Map([['1', input]]), outputs: new Map(), onstatechange: null };
    Object.defineProperty(navigator, 'requestMIDIAccess', { value: async () => (late ? (await new Promise((r) => setTimeout(r, 4000)), access) : access) });
  }, when === 'late');
}

/** An audio output that never opens: the AudioContext stays "suspended" (a Bluetooth sink that is not ready, a page without a user gesture). */
async function suspendedAudio(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const proto = AudioContext.prototype;
    Object.defineProperty(proto, 'state', { get: () => 'suspended', configurable: true });
    proto.resume = () => new Promise(() => {});
  });
}

async function seedOwnerPiece(page: Page, lang: 'en' | 'he'): Promise<string> {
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
async function stubSpeech(page: Page, mode: Speech): Promise<void> {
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

const notes = (page: Page, midis: number[]) =>
  page.evaluate((midis) => {
    const kb = (window as unknown as { __kb: { onmidimessage: null | ((e: { data: Uint8Array; timeStamp: number }) => void) } }).__kb;
    for (const m of midis) {
      kb.onmidimessage?.({ data: new Uint8Array([0x90, m, 80]), timeStamp: performance.now() });
      setTimeout(() => kb.onmidimessage?.({ data: new Uint8Array([0x80, m, 0]), timeStamp: performance.now() }), 120);
    }
    return !!kb.onmidimessage;
  }, midis);

/** The take is armed: counting in or running (its stop control / the cursor), or the wait pass is live (its note counter). */
const armed = (page: Page) => page.evaluate(() => !!document.querySelector('[data-drill-stop], [data-wait-mode]'));

/**
 * Play the armed take's passage on the stub keys and see its result (the between-takes hold with its Next button shows, however
 * briefly). The passage is the task's own bars (the range chip's "bars 13–16"), at the task's tempo, both hands as written;
 * an untimed wait pass gets the same notes one after the other.
 */
async function playAndSeeResult(page: Page, id: string): Promise<void> {
  await page.evaluate(() => {
    const w = window as unknown as { __sawNext: boolean };
    w.__sawNext = false;
    new MutationObserver(() => {
      if (document.querySelector('[data-piece-next]')) w.__sawNext = true;
    }).observe(document.body, { subtree: true, childList: true });
  });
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
    while (!document.querySelector('[data-piece-next]') && performance.now() - w1 < 20_000) await new Promise((res) => setTimeout(res, 50));
  }, id);
  expect(await page.evaluate(() => (window as unknown as { __sawNext: boolean }).__sawNext), 'the take graded and its result came').toBe(true);
}

export const SCENARIOS: { speech: Speech; audio: Audio; midi: Midi }[] = [
  { speech: 'default', audio: 'running', midi: 'early' },
  { speech: 'stuck', audio: 'running', midi: 'early' },
  { speech: 'works', audio: 'running', midi: 'early' },
  { speech: 'rejects', audio: 'running', midi: 'early' },
  { speech: 'works', audio: 'suspended', midi: 'early' },
  { speech: 'stuck', audio: 'suspended', midi: 'early' },
  { speech: 'default', audio: 'running', midi: 'late' },
  { speech: 'stuck', audio: 'suspended', midi: 'late' },
];

for (const lang of ['en', 'he'] as const)
  for (const sc of SCENARIOS)
    test(`owner's Czerny 599/21 "next part" arms its take and hears the keys (${lang}; speech ${sc.speech}, audio ${sc.audio}, keyboard ${sc.midi})`, async ({ page }) => {
      test.setTimeout(150_000);
      await page.setViewportSize({ width: 390, height: 844 });
      await stubKeyboard(page, sc.midi);
      if (sc.audio === 'suspended') await suspendedAudio(page);
      await seedLearner(page, lang);
      const id = await seedOwnerPiece(page, lang);
      await stubSpeech(page, sc.speech);
      await page.goto(`/?lang=${lang}#/repertoire/score/${encodeURIComponent(id)}`);
      // the session's ENTRY screen (≥ 2 h since the last take): Start
      const start = page.getByRole('button', { name: lang === 'en' ? /^Start$/ : /^מתחילים$/ });
      await expect(start.first().or(page.locator('[data-piece-practice]'))).toBeVisible({ timeout: 60_000 });
      if (await start.first().isVisible().catch(() => false)) await start.first().click();
      await expect(page.locator('[data-piece-pausebar]').first()).toBeVisible({ timeout: 30_000 });
      const shown = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 600));
      // the take must arm by itself within the speech's own cap (8 s) + the count-in's lead
      const t0 = Date.now();
      let up = false;
      while (Date.now() - t0 < 12_000 && !(up = await armed(page))) await page.waitForTimeout(250);
      if (!up) {
        // the player presses a key: a note must start it (the take or the wait pass hears it)
        const t1 = Date.now();
        // (a key every 700 ms for 8 s: the first may only end a stuck line, the next starts the take)
        while (Date.now() - t1 < 8_000 && !(up = await armed(page))) {
          await notes(page, [60]);
          await page.waitForTimeout(700);
        }
        console.log(`[stuck ${lang} ${JSON.stringify(sc)}] not armed for 12 s on its own; after keys: ${up}. Screen: ${shown}`);
      } else console.log(`[armed ${lang} ${JSON.stringify(sc)}] after ${Date.now() - t0} ms`);
      expect(up, `no take armed (${JSON.stringify(sc)})`).toBe(true);
      // the take counts in and hears the keys: play its passage, the result comes (the next-take hold with its Next button)
      await playAndSeeResult(page, id);
      // hands-free: the next part is announced and its take arms by itself, three parts in a row (no key, no click)
      for (let part = 2; part <= 3; part++) {
        await expect(page.locator('[data-drill-stop], [data-wait-mode]'), `part ${part} armed by itself (${JSON.stringify(sc)})`).toBeVisible({ timeout: 40_000 });
        await playAndSeeResult(page, id);
      }
    });

/** Pause then Resume with a speech that never settles: the take must come back (the owner: "Pause -> Resume does not help"). */
test("owner's Czerny 599/21: Pause then Resume on a stuck line starts the take", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await stubKeyboard(page, 'early');
  await seedLearner(page, 'en');
  const id = await seedOwnerPiece(page, 'en');
  await stubSpeech(page, 'stuck');
  await page.goto(`/?lang=en#/repertoire/score/${encodeURIComponent(id)}`);
  await page.getByRole('button', { name: /^Start$/ }).first().click({ timeout: 60_000 });
  await expect(page.locator('[data-piece-pausebar]').first()).toBeVisible({ timeout: 30_000 });
  await page.locator('[data-piece-pause]').click();
  await page.locator('[data-piece-resume]').click();
  await expect(page.locator('[data-drill-stop]')).toBeVisible({ timeout: 20_000 });
});
