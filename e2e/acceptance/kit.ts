import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';

// Shared kit of the practice-loop acceptance matrix (docs: e2e/acceptance/acceptance.config.ts).
//  - a seeded learner (IndexedDB `toneturn`/kv + localStorage), written from a page that runs no app code;
//  - a stub MIDI keyboard; notes are sent with their own timeStamp (the app reads e.timeStamp), so "8 ms late" is
//    exactly that whatever the event loop does;
//  - "a real learner": navigator.webdriver reads false (the app reads automation as "never narrate, never wait to
//    read"), network beyond localhost aborted (no voice model download: recorded lines play, others are read);
//  - observation, never by ear: AudioBufferSourceNode / OscillatorNode starts, the engine's timeline (count-in and
//    clicks), its play() calls (demos, with velocities), the narrator's lines (spoken from a recording or read);
//  - the running take (src/ui/e2eTake.ts, DEV only): its written notes and zero, so the stub plays it in time.

export const SHOTS = 'test-results/acceptance/shots';
mkdirSync(SHOTS, { recursive: true });

export type Status = 'PASS' | 'PARTIAL' | 'FAIL' | 'MANUAL';
const fails: string[] = [];
/** Record a requirement's verdict on the running test (the JSON report carries it to the table). */
export function verdict(ids: string, status: Status, evidence: string) {
  test.info().annotations.push({ type: 'verdict', description: JSON.stringify({ ids, status, evidence: evidence.replace(/\s+/g, ' ').slice(0, 600) }) });
  if (status === 'FAIL' || status === 'PARTIAL') fails.push(`${ids}: ${status}`);
}
/** PASS when every sub-check holds, FAIL when none, PARTIAL otherwise. */
export function judge(ids: string, checks: [string, boolean][], extra = '') {
  const ok = checks.filter((c) => c[1]).length;
  const status: Status = ok === checks.length ? 'PASS' : ok === 0 ? 'FAIL' : 'PARTIAL';
  verdict(ids, status, `${checks.map(([k, v]) => `${v ? 'ok' : 'NO'}: ${k}`).join('; ')}${extra ? ` | ${extra}` : ''}`);
  return status;
}
/** End of a journey: the test fails when any of its requirements did not pass (the regression gate). */
export function gate() {
  const mine = test
    .info()
    .annotations.filter((a) => a.type === 'verdict')
    .map((a) => JSON.parse(a.description!) as { ids: string; status: Status })
    .filter((v) => v.status === 'FAIL' || v.status === 'PARTIAL')
    .map((v) => `${v.ids}: ${v.status}`);
  expect(mine, 'requirements not met').toEqual([]);
}
export function manual(ids: string, steps: string) {
  verdict(ids, 'MANUAL', steps);
}

export async function shot(page: Page, name: string) {
  // a desktop run (ACC_W) keeps the phone shots: a name written for the phone ("-390") carries the real width
  const w = page.viewportSize()?.width ?? 390;
  const path = `${SHOTS}/${w === 390 ? name : name.replace(/-390(?=$|-|[a-z])/, `-${w}`)}.png`;
  await page.screenshot({ path });
  return path;
}

export interface Learner {
  lang?: 'en' | 'he';
  minutes?: number;
  /** drill item states (progress.drillItems), keyed by item id */
  drillItems?: Record<string, unknown>;
  settings?: Record<string, unknown>;
  progress?: Record<string, unknown>;
  localStorage?: Record<string, string>;
  /** narrator on (the default for a real learner) */
  talk?: boolean;
}

const EPOCH = '2026-11-24';

/** Before the first navigation: stub MIDI, the real-learner switch and the audio taps. */
export async function boot(page: Page, o: { real?: boolean } = {}) {
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url());
    // the on-device voice model never loads here (no WebGPU model download in a test; recorded lines still play)
    if (/kokoroWorker/i.test(u.pathname)) return r.abort();
    return u.hostname === 'localhost' || u.hostname === '127.0.0.1' ? r.continue() : r.abort();
  });
  // a connected keyboard asks once whether it has its own speakers (KeysSound.tsx): the app's sound stays on
  await page.addLocatorHandler(page.getByRole('heading', { name: /Does your keyboard make its own sound|המקלדת משמיעה צליל/ }), async () => {
    await page.getByRole('button', { name: /No, play through the app|לא, לנגן דרך האפליקציה/ }).first().click();
  });
  await page.addLocatorHandler(page.locator('.streak-celebrate, [data-streak-sheet]'), async () => {
    await page.locator('.streak-celebrate .btn.primary, [data-streak-continue]').first().click();
  });
  await page.addInitScript((real) => {
    const w = window as unknown as Record<string, unknown>;
    if (real) Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false, configurable: true });
    const input = { id: 'acc1', name: 'Acceptance Keys', manufacturer: 'Test', state: 'connected', connection: 'open', type: 'input', addEventListener() {}, removeEventListener() {}, onmidimessage: null as null | ((e: { data: Uint8Array; timeStamp: number }) => void) };
    w.__midiIn = input;
    Object.defineProperty(navigator, 'requestMIDIAccess', { value: async () => ({ inputs: new Map([['acc1', input]]), outputs: new Map(), onstatechange: null, addEventListener() {}, removeEventListener() {} }) });
    // audio taps: every buffer / oscillator start (perf ms when it will sound, its context time, buffer length)
    const log: { at: number; perf: number; dur: number; type: string; rate?: number }[] = [];
    w.__accAudio = log;
    const tap = (proto: { start: (...a: number[]) => void }, type: string) => {
      const orig = proto.start;
      proto.start = function (this: AudioScheduledSourceNode & { buffer?: AudioBuffer | null; context: BaseAudioContext; playbackRate?: AudioParam }, ...a: number[]) {
        try {
          const ctx = this.context as AudioContext;
          const when = a[0] ?? 0;
          const perf = performance.now() + Math.max(0, when - ctx.currentTime) * 1000;
          log.push({ at: when, perf, dur: this.buffer ? this.buffer.duration : -1, type, rate: this.playbackRate?.value });
          if (log.length > 20000) log.splice(0, 5000);
        } catch {
          /* never break the app */
        }
        return orig.apply(this, a as never);
      };
    };
    tap(AudioBufferSourceNode.prototype as never, 'buffer');
    tap(OscillatorNode.prototype as never, 'osc');
    const media: { src: string; perf: number }[] = [];
    w.__accMedia = media;
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
      media.push({ src: this.currentSrc || this.src, perf: performance.now() });
      return play.call(this);
    };
  }, o.real !== false);
}

/** Write the learner from a same-origin page that runs no app code, before the app's first read. */
export async function seed(page: Page, l: Learner = {}) {
  await page.goto('/manifest.webmanifest');
  const lang = l.lang ?? 'en';
  await page.evaluate(
    async ({ l, lang, epoch }) => {
      localStorage.clear();
      for (const db of ['toneturn', 'toneturn-profile', 'toneturn-confusion', 'toneturn-analysis', 'toneturn-ai', 'toneturn-traces', 'toneturn-pieces', 'toneturn-keyidx'])
        await new Promise<void>((res) => {
          const r = indexedDB.deleteDatabase(db);
          r.onsuccess = r.onerror = r.onblocked = () => res();
        });
      const now = new Date().toISOString();
      const progress = { version: 1, xp: 120, applied: [], lessons: {}, history: [], streak: { count: 3, lastDay: now.slice(0, 10) }, review: [], ...(l.drillItems ? { drillItems: l.drillItems } : {}), ...(l.progress ?? {}) };
      const drills = { showFingering: true, keyOrder: 'fifths-up', continuous: 'off', continuousAccuracy: 0.95, emphasis: 'both', inPath: true, inWorkout: true, instrument: 'piano' };
      const settings = {
        version: 2,
        uiLang: lang,
        inputLang: lang,
        outputLang: lang,
        mode: 'buttons',
        voiceConsent: true,
        intake: { v: 1, at: now, music: 2, singing: 1, theory: 2, reading: 2, plays: ['keys'], priorities: null, motivation: 'learn', minutes: l.minutes ?? 20, goal: 'general', leaveOut: [], packs: [], noSing: false, noMic: false },
        courses: ['ear', 'keys'],
        activeCourse: 'keys',
        seenVersion: '9.9.9',
        firstUseAt: now,
        progressEpoch: epoch,
        midiInput: 'auto',
        drills,
        ...(l.settings ?? {}),
      };
      await new Promise((res, rej) => {
        const r = indexedDB.open('toneturn', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('kv');
        r.onsuccess = () => {
          const tx = r.result.transaction('kv', 'readwrite');
          tx.objectStore('kv').put(progress, 'progress');
          tx.objectStore('kv').put(settings, 'settings');
          tx.oncomplete = () => (r.result.close(), res(null));
          tx.onerror = rej;
        };
        r.onerror = rej;
      });
      localStorage.setItem('toneturn.epoch', epoch);
      if (l.talk !== false) localStorage.setItem('toneturn.talk', '1');
      else localStorage.setItem('toneturn.talk', '0');
      for (const [k, v] of Object.entries(l.localStorage ?? {})) localStorage.setItem(k, v);
    },
    { l, lang, epoch: EPOCH },
  );
}

/** Tap the app's sound engine and narrator (same module instances as the app: Vite dev serves one copy). */
export async function instrument(page: Page) {
  await page.evaluate(async () => {
    const w = window as unknown as Record<string, unknown>;
    if (w.__accTapped) return;
    w.__accTapped = true;
    const path = '/src/ui/services.ts';
    const { piano, tts } = await import(/* @vite-ignore */ path);
    // a learner who already ran the one-time timing check for this keyboard (15 ms), so takes are graded calibrated
    const lg = '/src/ui/latencyGate.ts';
    try {
      const { saveRouteCalibration } = await import(/* @vite-ignore */ lg);
      saveRouteCalibration('midi', 'Acceptance Keys', 15);
    } catch {
      /* no env yet */
    }
    const tl: unknown[] = [];
    const plays: unknown[] = [];
    const lines: unknown[] = [];
    w.__accTimeline = tl;
    w.__accPlays = plays;
    w.__accLines = lines;
    // the task brief card (TaskBrief.tsx) on / off, as the learner sees it
    const brief: { perf: number; on: boolean; text: string }[] = [];
    w.__accBrief = brief;
    let was = false;
    setInterval(() => {
      const el = document.querySelector('[data-task-brief]') as HTMLElement | null;
      const on = !!el && el.offsetParent !== null;
      if (on !== was) brief.push({ perf: performance.now(), on, text: on ? (el!.innerText || '').slice(0, 160) : '' });
      was = on;
    }, 100);
    const pt = piano.playTimeline.bind(piano);
    piano.playTimeline = (t: { clicks: { t: number; count?: boolean; accent?: boolean; silent?: boolean; kind?: string; soft?: boolean }[]; responseAt: number; responseEnd: number }, signal: AbortSignal, onBeat?: unknown, onResp?: (p: number) => void, onSched?: unknown) => {
      const rec: Record<string, unknown> = { perf: performance.now(), clicks: t.clicks.map((c) => ({ t: c.t, count: !!c.count, accent: !!c.accent, silent: !!c.silent, kind: c.kind ?? null, soft: !!c.soft })), responseAt: t.responseAt, responseEnd: t.responseEnd, zero: null, aborted: false };
      tl.push(rec);
      signal.addEventListener('abort', () => (rec.aborted = performance.now()), { once: true });
      return pt(t, signal, onBeat, (p: number) => ((rec.zero = p), onResp?.(p)), onSched);
    };
    const pl = piano.play.bind(piano);
    piano.play = (events: { t?: number; time?: number; midi?: number; vel?: number; velocity?: number; dur?: number }[], length: number, signal: AbortSignal, onStart?: unknown) => {
      plays.push({ perf: performance.now(), n: events.length, length, events: events.slice(0, 400).map((e) => ({ ...e })) });
      return pl(events, length, signal, onStart);
    };
    const sp = tts.speak.bind(tts);
    tts.speak = async (raw: string, lang: string, signal: AbortSignal, variant?: string, parts?: string[], o?: { take?: object }) => {
      // a line after a take is heard when it has recorded words (speech/spokenTake.ts); judged
      // again once it ends: the app waits for the recordings' list on its first line, so a call-time verdict can be early
      const heard = () => (o?.take ? tts.speaksTake(parts?.length ? parts : [raw], lang, o.take) : tts.speaksLine(raw, lang, variant));
      const rec: Record<string, unknown> = { perf: performance.now(), raw, lang, end: null, spoken: heard(), parts: parts ?? null };
      lines.push(rec);
      try {
        return await sp(raw, lang, signal, variant, parts, o);
      } finally {
        rec.spoken = rec.spoken || heard();
        rec.end = performance.now();
      }
    };
  });
}

/** Read one of the taps. */
export const tap = <T = unknown>(page: Page, name: 'Audio' | 'Media' | 'Timeline' | 'Plays' | 'Lines' | 'Brief') => page.evaluate((n) => ((window as unknown as Record<string, unknown>)[`__acc${n}`] ?? []) as unknown, name) as Promise<T[]>;

export interface TakeNote {
  pitch: number;
  beat: number;
  dur: number;
  hand: string;
  due: number;
}
export interface TakeInfo {
  id: number;
  kind: 'timed' | 'free';
  itemId: string;
  bpm: number;
  latencyMs: number;
  countIn: number;
  notes: TakeNote[];
  zero: number | null;
  ended: boolean;
  /** the click as played ('all' or a thinner level): a thinner click at one tempo is another take (owner Q4 default) */
  click?: string;
}
export const takeNow = (page: Page) => page.evaluate(() => ((window as unknown as { __ttTake?: unknown }).__ttTake ?? null) as unknown) as Promise<TakeInfo | null>;

export interface PlayPlan {
  /** ms offset per note index (default: a small human scatter ±12 ms) */
  offset?: (i: number, n: TakeNote) => number;
  /** note indexes left out */
  miss?: number[];
  /** note index → played pitch instead */
  wrong?: Record<number, number>;
  /** every pitch shifted (an octave: 12) */
  shift?: number;
  /** only these hands ('R' / 'L' as the drill writes them) */
  hands?: string[];
  velocity?: (i: number) => number;
  /** free-time gap between notes (ms) */
  freeGap?: number;
  /** S-155: never start a free take from behind its open brief: wait for the brief to start it by itself, then play */
  waitBrief?: boolean;
}
export const human = (i: number) => [6, -9, 11, -4, 8, -12, 3, 10, -7, 5][i % 10];

/**
 * Wait for the next take (an id above `after`) to arm, then play it on the stub keyboard: a timed take from its zero
 * (each note at zero + due + the take's latency + the plan's offset, note-off at 85 % of its length), a free take at
 * its own pace. Resolves with the take once its last note-off is sent.
 */
export async function playTake(page: Page, after: number, plan: PlayPlan = {}, timeoutMs = 60_000): Promise<TakeInfo> {
  const t0 = Date.now();
  let info: TakeInfo | null = null;
  let started = false;
  for (;;) {
    info = await takeNow(page);
    if (info && info.id > after && !info.ended && (info.kind === 'free' || info.zero !== null)) break;
    // a free take behind its brief ("Start when ready — or play a note") starts on the learner's first note: the stub
    // plays the whole take from note 1 once the brief's reading moment is over (src/ui/e2eTake.ts e2eTakePending)
    const pend = started || plan.waitBrief ? null : await page.evaluate(() => ((window as unknown as { __ttPending?: { at: number; notes: unknown[] } }).__ttPending ?? null) as { at: number; notes: TakeNote[]; itemId: string } | null);
    if (pend && pend.notes.length) {
      started = true;
      await playFreeFromPending(page, plan);
      // the take armed on note 1 and has had all its notes: hand it back (it ends on its own after the silence)
      const armed = await takeNow(page);
      if (armed && armed.id > after) return armed;
      continue;
    }
    if (Date.now() - t0 > timeoutMs) throw new Error(`no take armed after #${after} in ${timeoutMs} ms (last: ${info ? `#${info.id} ended=${info.ended}` : 'none'})`);
    await page.waitForTimeout(40);
  }
  const offs = info.notes.map((n, i) => (plan.offset ? plan.offset(i, n) : human(i)));
  const vels = info.notes.map((_, i) => (plan.velocity ? plan.velocity(i) : 72 + ((i * 7) % 11)));
  const { offset: _o, velocity: _v, waitBrief: _w, ...data } = plan;
  void _o;
  void _v;
  void _w;
  await page.evaluate(
    async ({ info, offs, vels, plan }) => {
      const inp = (window as unknown as { __midiIn: { onmidimessage: null | ((e: { data: Uint8Array; timeStamp: number }) => void) } }).__midiIn;
      const send = (d: number[], ts: number) => inp.onmidimessage?.({ data: new Uint8Array(d), timeStamp: ts });
      const beatMs = info.bpm ? 60000 / info.bpm : 500;
      const evs: { at: number; d: number[] }[] = [];
      let free = performance.now() + 400;
      const freeAt = new Map<number, number>();
      info.notes.forEach((n, i) => {
        if (plan.miss?.includes(i)) return;
        if (plan.hands && !plan.hands.includes(n.hand)) return;
        const p = (plan.wrong?.[i] ?? n.pitch) + (plan.shift ?? 0);
        let on: number;
        let off: number;
        if (info.kind === 'free') {
          if (!freeAt.has(n.beat)) freeAt.set(n.beat, (free += plan.freeGap ?? 420));
          on = freeAt.get(n.beat)!;
          off = on + (plan.freeGap ?? 420) * 0.8;
        } else {
          on = info.zero! + n.due + info.latencyMs + offs[i];
          off = on + Math.max(60, n.dur * beatMs * 0.85);
        }
        evs.push({ at: on, d: [0x90, p, vels[i]] }, { at: off, d: [0x80, p, 0] });
      });
      evs.sort((a, b) => a.at - b.at || a.d[0] - b.d[0]);
      for (const e of evs) {
        const wait = e.at - performance.now();
        if (wait > 2) await new Promise((r) => setTimeout(r, wait));
        send(e.d, e.at);
      }
    },
    { info, offs, vels, plan: data },
  );
  return info;
}

/** The pending free take (its brief open): note 1 starts it after the brief's reading moment, the rest follow. */
async function playFreeFromPending(page: Page, plan: PlayPlan) {
  const { offset: _o, velocity: _v, ...data } = plan;
  void _o;
  void _v;
  await page.evaluate(
    async ({ plan }) => {
      const w = window as unknown as { __ttPending?: { at: number; notes: { pitch: number; beat: number; hand: string }[] }; __midiIn: { onmidimessage: null | ((e: { data: Uint8Array; timeStamp: number }) => void) } };
      const pend = w.__ttPending!;
      const wait = pend.at + 2700 - performance.now();
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      const send = (d: number[]) => w.__midiIn.onmidimessage?.({ data: new Uint8Array(d), timeStamp: performance.now() });
      const beats = [...new Set(pend.notes.map((n) => n.beat))].sort((a, b) => a - b);
      const gap = plan.freeGap ?? 420;
      for (const b of beats) {
        const ns = pend.notes.map((n, i) => ({ n, i })).filter(({ n, i }) => n.beat === b && !plan.miss?.includes(i) && (!plan.hands || plan.hands.includes(n.hand)));
        const ps = ns.map(({ n, i }) => (plan.wrong?.[i] ?? n.pitch) + (plan.shift ?? 0));
        for (const p of ps) send([0x90, p, 76]);
        await new Promise((r) => setTimeout(r, gap * 0.8));
        for (const p of ps) send([0x80, p, 0]);
        await new Promise((r) => setTimeout(r, gap * 0.2));
      }
    },
    { plan: data },
  );
}

/** Wait until the take with this id has ended (graded). */
export async function takeEnded(page: Page, id: number, timeoutMs = 20_000) {
  await expect.poll(async () => (await takeNow(page))?.id !== id || !!(await takeNow(page))?.ended, { timeout: timeoutMs }).toBe(true);
}

/** Stub keyboard: one note now. */
export async function key(page: Page, pitch: number, holdMs = 120) {
  await page.evaluate(
    async ({ pitch, holdMs }) => {
      const inp = (window as unknown as { __midiIn: { onmidimessage: null | ((e: { data: Uint8Array; timeStamp: number }) => void) } }).__midiIn;
      inp.onmidimessage?.({ data: new Uint8Array([0x90, pitch, 80]), timeStamp: performance.now() });
      await new Promise((r) => setTimeout(r, holdMs));
      inp.onmidimessage?.({ data: new Uint8Array([0x80, pitch, 0]), timeStamp: performance.now() });
    },
    { pitch, holdMs },
  );
}

/** Nothing scrolls vertically: the page and every scrollable box fit (one screen per exercise). */
export const verticalOverflow = (page: Page) =>
  page.evaluate(() => {
    const doc = document.scrollingElement!;
    const over: string[] = [];
    if (doc.scrollHeight > innerHeight + 2) over.push(`page ${doc.scrollHeight}>${innerHeight}`);
    for (const el of document.querySelectorAll<HTMLElement>('main *, .screen *, #root *')) {
      const s = getComputedStyle(el);
      if ((s.overflowY === 'auto' || s.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 4 && el.clientHeight > 40) over.push(`${el.className || el.tagName} ${el.scrollHeight}>${el.clientHeight}`);
    }
    return over.slice(0, 5);
  });

/** Horizontal overflow of the page. */
export const sideOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/** Text currently visible in a locator (empty when missing). */
export const textOf = async (page: Page, sel: string) => ((await page.locator(sel).first().isVisible().catch(() => false)) ? ((await page.locator(sel).first().innerText().catch(() => '')) ?? '') : '');
