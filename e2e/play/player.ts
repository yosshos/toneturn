// The player of the played runs, served by the dev server and loaded INTO the page (kit.ts `install`). It is the learner at
// the piano: it reads what the app asks for (the running take's own drill, the wait stage's bars, the ear question), plays it
// on the virtual MIDI keyboard in real time as a person would, and keeps a diary of what the app said back. It never calls the
// app to pass a take: notes go in by the keyboard, buttons are pressed by kit.ts.
import type { Drill } from '../../src/engine/drills/types';
import { expTimeMs } from '../../src/engine/drills/analyze';
import { voiceLog } from '../../src/speech/voiceLog';
import { tts } from '../../src/ui/services';
import { perfectLine, singingLine } from '../../tests/helpers/stagePerfect';

/**
 * What to play. The hands are the owner's, measured from 246 recorded takes (11,772 notes, 2026-12-23), as three profiles:
 * `clean` (177 takes the app passed), `rough` (26 "almost") and `broken` (43 "not yet"). `slip` is a clean take with one
 * mistake in it. Each take draws its own timing spread from its profile's range; every draw comes from a seed (PLAY_SEED), so
 * a run can be repeated.
 */
export interface Plan {
  how: 'clean' | 'slip' | 'rough' | 'broken';
  /** The mistakes stay inside this share of the take (0..1): the bars that break. */
  part?: [number, number];
  /** Share of the onsets that go wrong in a broken take (default 0.2), in one or two places. */
  share?: number;
  seed?: number;
  /** The mistakes of a broken take are in this hand only (a piece: 'R' / 'L'). */
  hand?: 'R' | 'L';
  /** Every key at this velocity (a loud take, a soft one). */
  vel?: number;
  /** Keys let go at this share of the written length (a dry, short take: 0.3). */
  dry?: number;
  /** An improvised line of chord tones on every beat, never a singing line (the shape rule of a stage then names it). */
  arpeggio?: true;
  /** Which improvised line (default: the take's number, so every take is another line); the same number is the same line again. */
  line?: number;
}
/** Timing spread within a take, ms: 10th, 50th and 90th percentile over the takes. */
const SPREAD: Record<'clean' | 'rough' | 'broken', [number, number, number]> = { clean: [11, 15.4, 23], rough: [15, 18.9, 28], broken: [17, 32, 100] };
/** Consecutive onsets drift together (lag-1 autocorrelation of the timing). */
const DRIFT = 0.45;
const VELOCITY = { mean: 67, sd: 7.8, next: -0.16 };
/** A note's end against the next onset, ms (10th, 50th, 90th percentile): a slightly overlapping legato is normal. */
const RELEASE: [number, number, number] = [-42, -4, 24];
/** The keys of one chord land this close together (not measured in the takes above: a guess). */
const CHORD_SD = 3;
interface Take {
  id: number;
  kind: 'timed' | 'free';
  itemId: string;
  bpm: number;
  latencyMs: number;
  countIn: number;
  notes: { pitch: number; beat: number; dur: number; hand: string; due: number }[];
  zero: number | null;
  ended: boolean;
}
/** One line the app gave after a take, with the verdict it handed its own speaker. */
export interface Said {
  t: number;
  text: string;
  from: string;
}
export interface Looked {
  t: number;
  hash: string;
  take: { id: number; kind: string; itemId: string; bpm: number; live: boolean; ended: boolean; /** onsets a beat: the same exercise in quarters and in eighths are two speeds */ dense: number } | null;
  pending: string | null;
  wait: string | null;
  lesson: null | { phase: string; awaitNext: boolean; kind: string; index: number; answer: string; paused: boolean };
  /** The selector of the button a learner would press now, and its words. */
  press: { sel: string; text: string; n: number } | null;
  between: string | null;
  block: string | null;
  /** The workout's line says the block's time is up. */
  over: boolean;
  end: string | null;
  plus5: boolean;
  calling: boolean;
  text: string;
  /** The page's scroll place and how much longer than the window it is (an exercise fits one screen). */
  scroll: [number, number];
}
type Fiber = { memoizedProps: Record<string, unknown> | null; memoizedState: unknown; child: Fiber | null; sibling: Fiber | null; return: Fiber | null };
type W = Window & {
  __midiIn: { onmidimessage: null | ((e: { data: Uint8Array; timeStamp: number }) => void) };
  __ttTake?: Take;
  __ttPending?: { itemId: string; at: number; notes: { pitch: number; beat: number; hand: string }[] };
  __playLong?: { t: number; ms: number }[];
};
const w = window as unknown as W;
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
export const plain = (s: string) => s.replace(/[⁠⁦-⁩‎‏]/g, '').replace(/\s+/g, ' ').trim();
const shown = (e: Element) => {
  const r = e.getBoundingClientRect();
  return r.width > 1 && r.height > 1 && getComputedStyle(e).visibility !== 'hidden' && !(e as HTMLButtonElement).disabled;
};
const send = (d: number[], at: number) => w.__midiIn.onmidimessage?.({ data: new Uint8Array(d), timeStamp: at });

// ───────── reading the app's own props (a development build: React keeps them on the page) ─────────
function rootFiber(): Fiber | null {
  const el = document.getElementById('root');
  const k = el && Object.keys(el).find((x) => x.startsWith('__reactContainer$'));
  const f = k ? (el as unknown as Record<string, { stateNode?: { current?: Fiber } }>)[k] : null;
  return f?.stateNode?.current ?? null;
}
/** The first fiber (depth first) the test accepts. */
function findFiber(ok: (f: Fiber) => boolean): Fiber | null {
  const root = rootFiber();
  if (!root) return null;
  const stack: Fiber[] = [root];
  while (stack.length) {
    const f = stack.pop()!;
    if (ok(f)) return f;
    if (f.sibling) stack.push(f.sibling);
    if (f.child) stack.push(f.child);
  }
  return null;
}
const drillOf = (itemId: string): Drill | null => (findFiber((f) => (f.memoizedProps?.drill as Drill | undefined)?.itemId === itemId && 'onDone' in f.memoizedProps!)?.memoizedProps?.drill as Drill | undefined) ?? null;
interface LessonCtl {
  getView(): { phase: string; awaitNext?: boolean; index: number; paused?: boolean; question: { kind: string; answer: unknown } };
  answer(a: unknown): void;
}
/** The ear lesson's controller (a hook of the Lesson component): its view names the question and the right answer. */
function lessonCtl(): LessonCtl | null {
  const isCtl = (x: unknown): x is LessonCtl => !!x && typeof x === 'object' && typeof (x as LessonCtl).getView === 'function' && typeof (x as LessonCtl).answer === 'function';
  let hit: LessonCtl | null = null;
  findFiber((f) => {
    for (const v of Object.values(f.memoizedProps ?? {})) if (isCtl(v)) return (hit = v), true;
    let s = f.memoizedState as { memoizedState?: unknown; next?: unknown } | null;
    for (let i = 0; s && typeof s === 'object' && 'next' in s && i < 80; i++, s = s.next as typeof s) {
      const v = s.memoizedState;
      if (isCtl(v)) return (hit = v), true;
      if (Array.isArray(v) && isCtl(v[0])) return (hit = v[0]), true;
      const c = (v as { current?: unknown } | null)?.current;
      if (isCtl(c)) return (hit = c), true;
    }
    return false;
  });
  return hit;
}

/** The app's own measurements of the last take (TakeMetrics in the take screen's state), once: null when it is one read before. */
let read: unknown = null;
export function metrics(): { verdict: string; sd: number | null; acc: number | null; offset: number | null } | null {
  type M = { verdict: string; timingSD: number | null; accuracy: number; meanOffset?: number | null; timingMean?: number | null };
  const isM = (x: unknown): x is M => !!x && typeof x === 'object' && 'timingSD' in x && 'verdict' in x;
  let hit: M | null = null;
  findFiber((f) => {
    let s = f.memoizedState as { memoizedState?: unknown; next?: unknown } | null;
    for (let i = 0; s && typeof s === 'object' && 'next' in s && i < 400; i++, s = s.next as typeof s) {
      const v = s.memoizedState as Record<string, unknown> | null;
      if (!v || typeof v !== 'object') continue;
      for (const x of [v, v.m, v.metrics, v.current]) if (isM(x) && x !== read) return (hit = x), true;
    }
    return false;
  });
  const m = hit as M | null;
  if (!m) return null;
  read = m;
  const r1 = (x: number | null | undefined) => (typeof x === 'number' && Number.isFinite(x) ? Math.round(x * 10) / 10 : null);
  return { verdict: String(m.verdict), sd: r1(m.timingSD), acc: r1(m.accuracy * 100), offset: r1(m.meanOffset ?? m.timingMean) };
}

// ───────── the diary ─────────
const RESULT: [string, string][] = [
  ['strip', '.k-res'],
  ['coach', '[data-coach-line="1"]'],
  ['drill', '[data-hf-toast-line="1"] .k-toast-l'],
  ['bar', '[data-hf-bar] .coach-line'],
  ['piece', '[data-piece-toast] .k-toast-l'],
];
const said: Said[] = [];
const verdicts: { t: number; clean: boolean | null; again?: boolean; line: string }[] = [];
const last: Record<string, string> = {};
function watch() {
  for (const [from, sel] of RESULT) {
    const el = [...document.querySelectorAll<HTMLElement>(sel)].find(shown);
    const text = el ? plain(el.innerText) : '';
    if (text && text !== last[from]) said.push({ t: performance.now(), text, from });
    last[from] = text;
  }
}
let on = false;
export function install(): boolean {
  if (on) return true;
  on = true;
  setInterval(watch, 60);
  // the verdict the app hands its speaker with a take's line (speech/spokenTake.ts): the app's own word on the take
  const speak = tts.speak.bind(tts);
  tts.speak = ((raw: string, lang: 'he' | 'en', signal: AbortSignal, variant?: string, parts?: readonly string[], o?: { take?: { clean?: boolean | null; again?: boolean } }) => {
    if (o?.take && o.take.clean !== undefined && o.take.clean !== null) verdicts.push({ t: performance.now(), clean: o.take.clean, again: o.take.again, line: plain(raw) });
    return speak(raw, lang, signal, variant, parts, o as never);
  }) as typeof tts.speak;
  return true;
}
/** What the app said since `since` (page ms): the lines, the verdicts, Toni's lines and the long tasks. */
export function diary(since: number) {
  const t0 = performance.timeOrigin;
  return {
    said: said.filter((x) => x.t >= since),
    verdicts: verdicts.filter((x) => x.t >= since),
    voice: voiceLog()
      .filter((l) => l.at - t0 >= since - 30)
      .map((l) => ({ t: Math.round(l.at - t0), start: l.start ?? null, source: l.source, why: l.why ?? null, cut: !!l.cut, said: (l.said ?? l.line).slice(0, 120) })),
    long: (w.__playLong ?? []).filter((x) => x.t + x.ms >= since),
  };
}

// ───────── what is on the screen ─────────
/** Buttons a learner presses to go on, the nearest to a take first. */
const PRESS = [
  '[data-plus5-no]',
  '[data-lat-skip]',
  '[data-glance-start]',
  '[data-coach-start]',
  '[data-brief-ready]',
  '[data-brief-play]',
  '[data-rubato-start]',
  '[data-wk-go]',
  '[data-rp-start]',
  '[data-tune-start]',
  '[data-rest-continue]',
  '[data-mini-skip]',
  '[data-recap-continue]',
  '[data-session-frame="entry"] button.pri',
  '[data-handoff-go]',
  '[data-drill-play]',
  '.missed-intro .k-primary',
  '.bdg-card-go',
  '[data-streak-continue]',
  '.coach-demo button',
];
const dense = (ns: { beat: number }[]) => {
  const b = [...new Set(ns.map((n) => n.beat))].sort((x, y) => x - y);
  return b.length < 2 ? 1 : Math.round((10 * (b.length - 1)) / (b[b.length - 1] - b[0])) / 10;
};
/** The workout's block now, by the run as saved (a drills block hides the workout's line while a take is on): "da-technique". */
function blockNow(): string | null {
  if (location.hash === '#/home') return null;
  const run = (JSON.parse(localStorage.getItem('toneturn.slots.v1') ?? '[]') as { key: string; data: { at: number; finished?: boolean; blocks: { id: string }[] } }[]).find((x) => x.key.startsWith('workout:'))?.data;
  return run && !run.finished ? (run.blocks[run.at]?.id ?? null) : null;
}
export function look(): Looked {
  const t = w.__ttTake;
  const ctl = document.querySelector('main.lesson') ? lessonCtl() : null;
  const v = ctl?.getView();
  let press: Looked['press'] = null;
  // (a button under a sheet or a scrim is not one the learner can press; one below the fold is)
  const onTop = (e: Element) => {
    const r = e.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return !document.querySelector('[role="dialog"], .sheet-backdrop');
    const at = document.elementFromPoint(r.left + r.width / 2, Math.min(innerHeight - 2, Math.max(1, r.top + r.height / 2)));
    return !!at && (e.contains(at) || at.contains(e));
  };
  for (const sel of [...PRESS, 'main .k-primary, main .btn.primary, [role="dialog"] .k-primary, [role="dialog"] .btn.primary, .sf-btn.pri']) {
    const all = [...document.querySelectorAll<HTMLElement>(sel)];
    const i = all.findIndex((e) => shown(e) && onTop(e));
    if (i >= 0) {
      press = { sel, n: i, text: plain(all[i].innerText || all[i].getAttribute('aria-label') || '').slice(0, 60) };
      break;
    }
  }
  const attr = (sel: string, a: string) => [...document.querySelectorAll(sel)].find(shown)?.getAttribute(a) ?? null;
  const main = document.querySelector<HTMLElement>('main') ?? document.body;
  return {
    t: performance.now(),
    hash: location.hash,
    take: t ? { id: t.id, kind: t.kind, itemId: t.itemId, bpm: t.bpm, ended: t.ended, dense: dense(t.notes), live: !t.ended && (t.kind === 'free' || t.zero !== null) } : null,
    pending: w.__ttPending?.notes.length ? w.__ttPending.itemId : null,
    wait: document.querySelector('[data-wait-mode]') ? plain(document.querySelector<HTMLElement>('.pc-task')?.innerText ?? 'untimed') : null,
    lesson: v ? { phase: v.phase, awaitNext: !!v.awaitNext, kind: v.question.kind, index: v.index, answer: String(v.question.answer), paused: !!v.paused } : null,
    press,
    between: attr('[data-between]', 'data-between'),
    block: blockNow(),
    over: !!document.querySelector('[data-wm-time="over"]'),
    end: attr('[data-session-end]', 'data-session-end'),
    plus5: !!document.querySelector('[data-plus5-offer]'),
    calling: document.querySelector('[data-echo-free]')?.getAttribute('data-echo-free') === 'call',
    text: plain(main.innerText).slice(0, 420),
    scroll: [Math.round(scrollY), document.scrollingElement!.scrollHeight - innerHeight],
  };
}
/** The take's own lines that are cut or covered right now: the task line and the result (a line nobody can read). */
export function hiddenLines(): string[] {
  const out: string[] = [];
  for (const sel of ['.pc-task', '.k-take-line', '.k-toast', '.k-res']) {
    const e = [...document.querySelectorAll<HTMLElement>(sel)].find(shown);
    if (!e) continue;
    const r = e.getBoundingClientRect();
    const at = (y: number) => document.elementFromPoint(Math.min(innerWidth - 2, r.left + r.width / 2), y);
    const ok = (y: number) => y >= 0 && y < innerHeight && (() => { const a = at(y); return !!a && (e.contains(a) || a.contains(e)); })();
    // (a floating line lets the pointer through: it is asked as if it did not)
    const pe = e.style.pointerEvents;
    e.style.pointerEvents = 'auto';
    const whole = ok(r.top + 4) && ok(r.bottom - 4);
    e.style.pointerEvents = pe;
    if (!whole) out.push(`${sel} (top ${Math.round(r.top)}, bottom ${Math.round(r.bottom)}, page scrolled ${Math.round(scrollY)}): "${plain(e.innerText).slice(0, 60)}"`);
  }
  return [...new Set(out)];
}
/** Where the take screen's parts stand (px from the top): the workout's line, the task line, the result, the score's lines, the take block. */
export function places() {
  const box = (sel: string) => {
    const e = [...document.querySelectorAll<HTMLElement>(sel)].find(shown);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return [Math.round(r.top), Math.round(r.bottom)];
  };
  const score = [...document.querySelectorAll<HTMLElement>('.score-view')].find(shown);
  const tops = score ? [...new Set([...score.querySelectorAll('.vf-stave')].map((e) => Math.round(e.getBoundingClientRect().top)))].sort((a, b) => a - b).filter((y, i, a) => (!i || y - a[i - 1] > 3) && y < innerHeight) : [];
  return { window: [innerWidth, innerHeight], scroll: [Math.round(scrollY), document.scrollingElement!.scrollHeight - innerHeight], strip: box('.wm-bar'), task: box('.pc-task') ?? box('.k-take-line'), result: box('.k-toast') ?? box('.k-res'), score: box('.score-view'), staves: tops, take: box('.pc-take') ?? box('.drill-take'), play: box('[data-drill-play], [data-drill-stop]'), taking: document.documentElement.hasAttribute('data-taking'), hidden: hiddenLines() };
}
export const takeLine = () => plain([...document.querySelectorAll<HTMLElement>('.pc-task, .k-take-line, [data-coach-bar] .coach-meta')].find(shown)?.innerText ?? '');

// ───────── playing ─────────
interface Ev {
  beat: number;
  dur: number;
  pitch: number;
}
/** A seeded source: `u` even in 0..1, `n` bell-shaped (sd 1), `q` from a range given by its 10th, 50th and 90th percentile. */
function source(seed: number) {
  let s = (seed ^ 0x9e3779b9) >>> 0 || 1;
  const u = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
  const n = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u());
  const q = ([lo, mid, hi]: [number, number, number], log = false) => {
    const f = log ? Math.log : (x: number) => x;
    const z = Math.max(-1.9, Math.min(1.9, n()));
    const v = f(mid) + (z < 0 ? ((f(mid) - f(lo)) / 1.2816) * z : ((f(hi) - f(mid)) / 1.2816) * z);
    return log ? Math.exp(v) : v;
  };
  return { u, n, q, int: (a: number, b: number) => a + Math.floor(u() * (b - a + 1)) };
}
type Source = ReturnType<typeof source>;
/** Timing offsets of the take's onsets: they drift together, spread `sd`, and sit on the beat on the whole. */
function drift(r: Source, count: number, sd: number): number[] {
  const x: number[] = [];
  for (let i = 0; i < count; i++) x.push(i ? DRIFT * x[i - 1] + Math.sqrt(1 - DRIFT ** 2) * r.n() : r.n());
  const m = x.reduce((a, b) => a + b, 0) / Math.max(1, count);
  const got = Math.sqrt(x.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, count)) || 1;
  return x.map((v) => ((v - m) * sd) / got);
}
export const sdOf = (x: number[]) => {
  const m = x.reduce((a, b) => a + b, 0) / Math.max(1, x.length);
  return Math.sqrt(x.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, x.length));
};
/** The notes a learner plays in this take: the written ones, and an improvised line where the take leaves it to the player. */
function wanted(t: Take, plan: Plan): { ev: Ev[]; improvised: boolean } {
  const written = t.notes.map((n) => ({ beat: n.beat, dur: n.dur, pitch: n.pitch, hand: n.hand }));
  const d = drillOf(t.itemId);
  if (!d?.goal.improv?.spans?.length) return { ev: written, improvised: false };
  const rest = d.goal.playRest;
  const bar = (b: number) => Math.floor(b / d.meter + 1e-6);
  // ("a bar of rest between phrases": three bars played, one silent — more silence is judged thin, stageMeasure restBars)
  const breathe = (d.goal.improv.cards as readonly string[]).includes('rest-bar');
  // (a stage with the line rule asks for a singing line, and every take of a step is another line: the app compares it with the last ten clean ones)
  const base = d.goal.stage?.line && !d.goal.improv.today && !plan.arpeggio ? singingLine(d, plan.line ?? t.id) : perfectLine(d, { v: plan.line ?? t.id });
  const line = base.filter((n) => (!rest || bar(n.beat) % (rest.play + rest.rest) < rest.play) && (!breathe || bar(n.beat) % 4 !== 3));
  // (a motif to develop: it comes back as it was given in the learner's bars of its own chord, whatever its notes are)
  const motif = d.goal.stage?.motif;
  if (motif?.length) {
    const len = (bar(Math.max(...motif.map((n) => n.beat))) + 1) * d.meter;
    const sym = (b: number) => d.goal.stage!.scales.find((x) => b >= x.at - 1e-6 && b < x.at + x.beats - 1e-6)?.sym;
    const back: Ev[] = [];
    const taken = new Set<number>();
    for (const [a, z] of d.goal.stage!.windows)
      for (let b = a; b + len <= z + 1e-6; ) {
        if (!motif.every((n) => sym(b + n.beat) === sym(n.beat))) b += d.meter;
        else {
          back.push(...motif.map((n) => ({ beat: b + n.beat, dur: n.dur * 0.9, pitch: n.midi })));
          for (let k = bar(b); k < bar(b + len); k++) taken.add(k);
          b += len;
        }
      }
    return { ev: [...written, ...line.filter((n) => !taken.has(bar(n.beat))), ...back].sort((x, y) => x.beat - y.beat), improvised: true };
  }
  return { ev: [...written, ...line], improvised: true };
}
type Slip = 'neighbour' | 'missing' | 'stop';
/**
 * The take's mistakes, by onset: one slip, or one or two places where it falls apart — a key beside the right one, a note not
 * played, a small stop (the notes after it come late, then the hand is back on the beat). Never at fixed distances.
 */
function mistakes(r: Source, count: number, plan: Plan): Map<number, Slip> {
  const out = new Map<number, Slip>();
  const kind = (): Slip => (r.u() < 0.55 ? 'neighbour' : r.u() < 0.6 ? 'missing' : 'stop');
  if (plan.how === 'clean' || !count) return out;
  const [a, z] = plan.part ?? [0.1, 0.95];
  const lo = Math.floor(a * count);
  const hi = Math.max(lo + 1, Math.ceil(z * count));
  // (a slip is a wrong key: a missing note or a stop would be another mistake)
  if (plan.how !== 'broken') return out.set(r.int(lo, hi - 1), 'neighbour');
  let left = Math.max(3, Math.round((plan.share ?? 0.2) * count));
  for (let place = 0; place < 2 && left > 0; place++) {
    const len = Math.min(left, hi - lo, place ? left : Math.max(3, Math.round(left * (0.6 + 0.4 * r.u()))));
    const at = r.int(lo, Math.max(lo, hi - len));
    for (let i = at; i < at + len; i++) if (!out.has(i) && r.u() < 0.85) out.set(i, kind());
    left -= len;
  }
  return out;
}
/** The key a finger slips to: the next key up or down. */
const beside = (r: Source, p: number) => p + (r.u() < 0.5 ? -1 : 1) * (r.u() < 0.6 ? 1 : 2);
const vels = (r: Source) => {
  let z = 0;
  return () => ((z = VELOCITY.next * z + Math.sqrt(1 - VELOCITY.next ** 2) * r.n()), Math.round(Math.max(30, Math.min(110, VELOCITY.mean + VELOCITY.sd * z))));
};
async function perform(notes: { on: number; off: number; pitch: number; vel: number }[], alive: () => boolean): Promise<number> {
  const out = notes.flatMap((n) => [
    { at: n.on, d: [0x90, n.pitch, n.vel] },
    { at: n.off, d: [0x80, n.pitch, 0] },
  ]);
  out.sort((x, y) => x.at - y.at || x.d[0] - y.d[0]);
  let late = 0;
  for (const e of out) {
    const wt = e.at - performance.now();
    if (wt > 1) await sleep(wt);
    if (!alive() && e.d[0] === 0x90) return late;
    late = Math.max(late, performance.now() - e.at);
    send(e.d, e.at); // stamped when it was due: a busy page never moves the note
  }
  return late;
}
export interface Played {
  /** The exercise's name as the screen says it, and its key. */
  title: string;
  id: number;
  kind: string;
  itemId: string;
  bpm: number;
  dense: number;
  zero: number;
  sent: number;
  wrong: number;
  improvised: boolean;
  /** The timing spread this take was played with (ms). */
  sd: number;
  slips: string;
  /** The latest a note reached the app after its time (a busy page). */
  late: number;
  endedAt: number;
  /** The last note went down (the app may be done with the take before this script sees it: the page stands still meanwhile). */
  lastAt: number;
}
/** Play the running take (kit.ts calls it the moment one is live) and wait for the app to end it. */
export async function playTake(plan: Plan, begun = false): Promise<Played> {
  const t = w.__ttTake!;
  const r = source((plan.seed ?? 264) * 1009 + t.id * 7919);
  const dr = drillOf(t.itemId);
  const title = dr ? `${plain(dr.title.en)} [${dr.keySig ?? '-'}]` : '';
  const { ev, improvised } = wanted(t, plan);
  // (`begun`: the take started on its first notes, they are played already)
  const beats = [...new Set(ev.map((e) => e.beat))].sort((x, y) => x - y).slice(begun ? 1 : 0);
  const wrongAt = mistakes(r, beats.length, plan);
  // (a hand's slips only: onsets where that hand has no key are left right)
  if (plan.hand) for (const i of [...wrongAt.keys()]) if (!ev.some((e) => e.beat === beats[i] && (e as { hand?: string }).hand === plan.hand)) wrongAt.delete(i);
  const hands = plan.how === 'slip' ? 'clean' : plan.how;
  const off = drift(r, beats.length, r.q(SPREAD[hands], true));
  // a stop: the notes from it come late and the delay is made up over the next three onsets
  let owed = 0;
  beats.forEach((_, i) => {
    if (wrongAt.get(i) === 'stop') owed += 180 + 260 * r.u();
    off[i] += owed;
    owed = owed < 20 ? 0 : owed * 0.45;
  });
  const alive = () => w.__ttTake?.id === t.id && !w.__ttTake.ended;
  const vel = vels(r);
  /** The keys that go down on an onset (a slip takes one of a chord's keys, not all). */
  const keysAt = (i: number) => {
    const ns = ev.filter((e) => e.beat === beats[i]);
    const k = wrongAt.get(i);
    if (!k || k === 'stop') return ns;
    const mine = plan.hand ? ns.map((n, j) => ((n as { hand?: string }).hand === plan.hand ? j : -1)).filter((j) => j >= 0) : [];
    const x = mine.length ? mine[r.int(0, mine.length - 1)] : r.int(0, ns.length - 1);
    return k === 'missing' ? ns.filter((_, j) => j !== x) : ns.map((n, j) => (j === x ? { ...n, pitch: beside(r, n.pitch) } : n));
  };
  let late = 0;
  let sent = 0;
  let lastAt = 0;
  if (document.querySelector('[data-echo-free]') && document.querySelector('[data-echo-free]')?.getAttribute('data-echo-free') !== 'answer') {
    // a call in free time: listen, then answer, group by group
    for (let i = 0; i < beats.length; i++) {
      const w0 = performance.now();
      let ok = 0;
      while (alive() && performance.now() - w0 < 40_000) {
        const open = document.querySelector('[data-echo-free]')?.getAttribute('data-echo-free') === 'answer' && !document.querySelector('[data-echo-round]');
        if (!open) ok = 0;
        else if (!ok) ok = performance.now();
        else if (performance.now() - ok > 250) break;
        await sleep(15);
      }
      const ns = keysAt(i);
      const now = performance.now();
      late = Math.max(late, await perform(ns.map((n) => ({ on: now, off: now + 320, pitch: n.pitch, vel: vel() })), alive));
      sent += ns.length;
      await sleep(110);
    }
  } else {
    const free = t.kind === 'free';
    const d = free ? null : drillOf(t.itemId);
    const beatMs = t.bpm ? 60_000 / t.bpm : 500;
    const dueOf = new Map(t.notes.map((n) => [n.beat, n.due]));
    const f0 = Math.max(performance.now(), t.zero ?? 0) + 350;
    const due = (b: number) => (free ? f0 + beats.indexOf(b) * 430 : t.zero! + (dueOf.get(b) ?? (d ? expTimeMs(d, b, t.bpm) : b * beatMs)) + t.latencyMs);
    const on = beats.map((b, i) => due(b) + off[i]);
    const notes = beats.flatMap((b, i) =>
      keysAt(i).map((n) => {
        const at = on[i] + r.n() * CHORD_SD;
        // held to the next onset of its line (a little short or over), or its written length when a rest follows
        const j = beats.findIndex((x, k) => k > i && x >= b + n.dur - 0.02);
        const written = at + n.dur * beatMs;
        const end = plan.dry ? at + n.dur * beatMs * plan.dry : (free ? at + 430 : j > 0 && beats[j] - (b + n.dur) < 0.13 ? on[j] : written) + r.q(RELEASE);
        return { on: at, off: Math.max(at + 45, end), pitch: n.pitch, vel: plan.vel ?? vel() };
      }),
    );
    // the same key again: it is let go before it goes down
    for (const n of notes) for (const m of notes) if (m !== n && m.pitch === n.pitch && m.on > n.on && n.off > m.on - 18) n.off = Math.max(n.on + 20, m.on - 18);
    sent = notes.length;
    lastAt = Math.max(0, ...notes.map((n) => n.on));
    late = await perform(notes, alive);
  }
  const w1 = performance.now();
  while (alive() && performance.now() - w1 < 25_000) await sleep(20);
  return { title, id: t.id, kind: t.kind, itemId: t.itemId, bpm: t.bpm, dense: dense(t.notes), zero: t.zero ?? 0, sent, wrong: wrongAt.size, improvised, sd: Math.round(sdOf(off) * 10) / 10, slips: [...wrongAt].map(([i, k]) => `${k} at beat ${Math.round(beats[i] * 100) / 100}`).join(', '), late: Math.round(late), endedAt: performance.now(), lastAt };
}
/**
 * A free take behind its card that did not start by itself: do what the card says. It says a note starts it: play the take's
 * first notes; still waiting: the sustain pedal, then nothing is left but the button (kit.ts presses it).
 */
export async function startPending(): Promise<{ by: 'note' | 'pedal' | 'nothing'; saysNote: boolean }> {
  const p = w.__ttPending;
  const was = w.__ttTake?.id ?? 0;
  const up = () => (w.__ttTake?.id ?? 0) !== was;
  const saysNote = /play a note|נגנו צליל/.test(plain(document.querySelector<HTMLElement>('[data-task-brief]')?.innerText ?? ''));
  if (!p) return { by: 'nothing', saysNote };
  const b0 = Math.min(...p.notes.map((n) => n.beat));
  const now = performance.now();
  await perform(p.notes.filter((n) => n.beat === b0).map((n) => ({ on: now, off: now + 340, pitch: n.pitch, vel: 70 })), () => true);
  await sleep(500);
  if (up()) return { by: 'note', saysNote };
  for (const v of [0, 127]) {
    send([0xb0, 64, v], performance.now());
    await sleep(160);
  }
  send([0xb0, 64, 0], performance.now());
  await sleep(500);
  return { by: up() ? 'pedal' : 'nothing', saysNote };
}
/** A piece's untimed bars (each group waits for the player). */
export async function playWait(): Promise<{ groups: number; ended: boolean; /** Page ms of the last group's key: the pass ends there (the app's result line comes after it, not after the wait below). */ lastAt: number }> {
  type Note = { bar: number; start: number; midi: number; staff?: string; hand?: string; tie?: string };
  const p = findFiber((f) => !!(f.memoizedProps?.piece as { notes?: unknown } | undefined)?.notes && 'onMarks' in f.memoizedProps! && 'onLeft' in f.memoizedProps!)?.memoizedProps as { piece: { notes: Note[] }; from: number; to: number; hand?: string } | undefined;
  if (!p) return { groups: 0, ended: false, lastAt: performance.now() };
  const ns = p.piece.notes.filter((n) => n.bar >= p.from && n.bar <= p.to && (!p.hand || n.hand === p.hand || n.staff === p.hand));
  const starts = [...new Set(ns.map((n) => n.start))].sort((a, b) => a - b);
  const there = () => !!document.querySelector('[data-wait-mode]');
  await sleep(500);
  let groups = 0;
  for (const s of starts) {
    if (!there()) break;
    const now = performance.now();
    await perform(ns.filter((n) => n.start === s).map((n) => ({ on: now, off: now + 260, pitch: n.midi, vel: 74 })), there);
    groups++;
    await sleep(110);
  }
  const lastAt = performance.now();
  while (there() && performance.now() - lastAt < 6000) await sleep(30);
  return { groups, ended: !there(), lastAt };
}
/** Answer the ear question: the right one, by its tile when it has one. */
export function answerLesson(right = true): string {
  const c = lessonCtl();
  const v = c?.getView();
  if (!c || !v || v.phase !== 'listening') return 'not asked';
  const a = String(v.question.answer);
  const tiles = [...document.querySelectorAll<HTMLButtonElement>('[data-answer]')].filter(shown);
  const hit = tiles.find((e) => (e.dataset.answer === a) === right);
  if (hit) {
    hit.click();
    return `tile ${hit.dataset.answer}`;
  }
  c.answer(v.question.answer);
  return `built ${a}`;
}
/** One short key now (the learner's hands go on without the mouse). */
export async function key(pitch = 72): Promise<void> {
  const now = performance.now();
  await perform([{ on: now, off: now + 140, pitch, vel: 70 }], () => true);
}
