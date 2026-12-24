// The silent hand-load log (docs/SPEC-HAND-LOAD.md §7.1; owner 2026-12-24): after every take, and every stopped one, the load of
// each hand and, when the take was not clean, the cause it would have been given. It goes into the take's own detail row
// (engine/takeDetail.ts `d.hl`, no new table) and nowhere else: nothing on a screen and nothing in practice reads it. The record holds
// numbers about notes only.
//
// `hl` exists only from the version that writes it, and that version keeps paused takes too (0.265): a row with `hl` is a row of the
// unbiased log, a row without one is not counted (scripts/analysis/handLoadReport.py).
//
// The look-back (the hands' effort, the session's takes) lives in this tab's sessionStorage: it fades within the hour.

import type { Drill, ItemState, TakeMetrics } from '../engine/drills/types';
import { itemTargetBpm } from '../engine/drills/plan';
import { itemHandOf } from '../engine/practice/passHand';
import { readingTierOfDrill } from '../engine/measure/readingTier';
import { COLD_GAP_MS } from '../engine/measure/sessionsAdapter';
import { addStrokes, effortOf, fadeTo, figureOf, loadOf, noEffort, strokesOf, type HandEffort, type LoadHand } from '../engine/handLoad';
import { loadRiskId } from '../engine/handRisk';
import { dropCause, NEW_TAKES, type CauseTake } from '../engine/diagnose/dropCause';

const KEY = 'toneturn.handLoad.v1';
/** The takes looked back on (a session's). */
const PAST_MAX = 40;
/** A pause before a note not met yet in the take: longer than this many times the usual gap (spec F3a). */
const PAUSE_GAPS = 1.6;

interface Memo {
  R: HandEffort;
  L: HandEffort;
  /** Each hand's usual velocity: a slow running mean of its clean takes. */
  vR: number;
  vL: number;
  past: CauseTake[];
}
/** The compact record of one take. */
export interface HandLoadRow {
  v: 1;
  /** Per hand that played: strokes, effort (standard seconds), load at the take's start and at its end. */
  R?: [number, number, number, number];
  L?: [number, number, number, number];
  /** The figure, the tempo against the hand's best clean one (the harder worked hand's), and `pr` when that best is only the item's target. */
  g: string;
  rr: number;
  pr?: 1;
  /** Velocity measured or not. */
  c: 'full' | 'novel';
  /** Error share, first half and second half. */
  h2: [number, number];
  /** Earlier takes of the figure (9 = nine or more). */
  x: number;
  /** A take that was not clean: the cause called, its score, its lead, the leading one, and 1 when it was a drop from something known. */
  k?: string;
  s?: number;
  m?: number;
  t?: string;
  d?: 0 | 1;
}

/** What the log needs of the learner: the drill items, and the credited reading level. Set once by the app. */
export interface LoadLearner {
  items: Record<string, ItemState>;
  readLevel?: number | null;
}
let learner: (() => LoadLearner) | null = null;
export const setHandLoadLearner = (f: (() => LoadLearner) | null): void => {
  learner = f;
};

let memo: Memo | null = null;
const box = (): Storage | null => {
  try {
    return typeof sessionStorage !== 'undefined' ? sessionStorage : null;
  } catch {
    return null;
  }
};
function load(): Memo {
  if (memo) return memo;
  const none: Memo = { R: noEffort(), L: noEffort(), vR: 0, vL: 0, past: [] };
  try {
    const got = JSON.parse(box()?.getItem(KEY) ?? 'null') as Memo | null;
    memo = got && Array.isArray(got.past) && got.R && got.L ? got : none;
  } catch {
    memo = none;
  }
  return memo;
}
/** Tests: start again. */
export const resetHandLoad = (): void => {
  memo = null;
  try {
    box()?.removeItem(KEY);
  } catch {
    /* blocked */
  }
};

const r2 = (x: number): number => Math.round(x * 100) / 100;
const mean = (xs: number[]): number => (xs.length ? xs.reduce((a, x) => a + x, 0) / xs.length : 0);
const median = (xs: number[]): number => (xs.length ? [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] : 0);

export interface LoadTakeIn {
  drill: Drill;
  m: TakeMetrics;
  /** The tempo played (♩); 0: untimed. */
  bpm: number;
  /** Stopped before its end (a Pause): its notes are effort, its errors no evidence. */
  stop?: boolean;
  /** A piece passage: its target tempo, and whether it was met before. */
  piece?: { target: number; met: boolean };
  now?: number;
}

/** After a take: its load record, the memory moved on. Null: nothing measurable for two hands (another instrument, a sung or an ear
 *  item, no matched note). Never throws in the take's way (the callers fire and forget). */
export function noteHandLoad(o: LoadTakeIn): HandLoadRow | null {
  const { drill: d, m } = o;
  if ((d.spec.instrument ?? 'piano') !== 'piano' || d.sung || !m.perNote?.length || (m.src !== undefined && m.src !== 'midi')) return null;
  const mem = load();
  const now = (o.now ?? Date.now()) / 1000;
  const ss = { R: strokesOf(m, 'R'), L: strokesOf(m, 'L') };
  const all = [...ss.R, ...ss.L];
  if (!all.length) return null;
  const start = now - Math.max(...all.map((x) => x.t));
  const { items, readLevel } = learner?.() ?? { items: {} };
  const fig = o.piece ? 'piece' : figureOf(d);
  const kin = o.piece ? [] : Object.values(items).filter((x) => x.itemId?.startsWith(`${fig}:`));
  const known = o.piece ? (o.piece.met ? 9 : 0) : Math.min(9, kin.reduce((a, x) => a + (x.takes ?? 0), 0));
  const target = o.piece?.target || itemTargetBpm(d);
  /** A hand's strokes a second at ♩ = 60 in this drill. */
  const rate = (h: LoadHand): number => {
    const on = [...new Set(d.notes.filter((n) => n.hand === h).map((n) => Math.round(n.beat * 48)))].sort((a, b) => a - b);
    const gap = median(on.slice(1).map((x, i) => x - on[i])) / 48;
    return gap > 0 ? 1 / gap : 1;
  };
  let prior = false;
  let vel = false;
  let ratio = 0;
  let nps = 0;
  const row: Partial<HandLoadRow> = {};
  const loads: Partial<Record<LoadHand, number>> = {};
  for (const h of ['R', 'L'] as const) {
    if (!ss[h].length) continue;
    const clean = Math.max(0, ...kin.filter((x) => ((y) => y === h || y === 'RL')(itemHandOf(x.itemId))).map((x) => x.cleanBpm || 0));
    if (!clean) prior = true;
    const best = (Math.max(1, clean || target) / 60) * rate(h);
    const norm = h === 'R' ? mem.vR : mem.vL;
    const v = mean(ss[h].map((x) => x.vel).filter((x) => x > 0));
    if (v > 0) vel = true;
    const before = fadeTo(mem[h], start);
    const ws = effortOf(ss[h], { best, velNorm: norm, risk: loadRiskId(d.itemId) });
    const after = addStrokes(before, ws, start);
    loads[h] = loadOf(before);
    row[h] = [ss[h].length, r2(ws.reduce((a, x) => a + x.w, 0)), r2(loadOf(before)), r2(loadOf(after))];
    mem[h] = after;
    if (m.verdict === 'clean' && v > 0) {
      const nv = norm > 0 ? norm * 0.8 + v * 0.2 : v;
      if (h === 'R') mem.vR = r2(nv);
      else mem.vL = r2(nv);
    }
    const did = (o.bpm / 60) * rate(h);
    if (did / best >= ratio) {
      ratio = did / best;
      nps = did;
    }
  }
  const bad = m.perNote.map((x, i) => (!x.ok || x.err ? i : -1)).filter((i) => i >= 0);
  const n = m.perNote.length;
  const part = (a: number, b: number): number => (b > a ? bad.filter((i) => i >= a && i < b).length / (b - a) : 0);
  const half = Math.floor(n / 2);
  const own = m.hesitations > 0 && !bad.length;
  const isRead = !o.piece && /read/.test(d.spec.family);
  const t: CauseTake = {
    id: d.itemId,
    at: now,
    h: ss.R.length && ss.L.length ? 'RL' : ss.R.length ? 'R' : 'L',
    ok: m.verdict === 'clean',
    ...(m.verdict === 'almost' ? { almost: true } : {}),
    ...(o.stop ? { stop: true as const } : {}),
    nps: r2(nps),
    ratio: r2(ratio),
    err: r2(bad.length / Math.max(1, n)),
    e1: r2(part(0, half)),
    e2: r2(part(half, n)),
    pos: bad.slice(0, 12),
    n,
    deg: [...new Set(bad.map((i) => (((m.perNote[i].exp.pitch - (d.spec.key ?? 0)) % 12) + 12) % 12))].slice(0, 8),
    load: r2(Math.max(loads.R ?? 0, loads.L ?? 0)),
    cv: m.ioiCv ?? m.cvR ?? m.cvL ?? null,
    vel: m.velMean ?? null,
    known,
    ...(isRead ? { read: { over: readLevel !== null && readLevel !== undefined && (readingTierOfDrill(d, 'piano') ?? 0) > readLevel, pause: pausesBeforeNew(m), timing: own } } : {}),
  };
  const past = mem.past.filter((x) => now - x.at < COLD_GAP_MS / 1000);
  const call = o.stop ? null : dropCause(t, past);
  mem.past = [...past, t].slice(-PAST_MAX);
  try {
    box()?.setItem(KEY, JSON.stringify(mem));
  } catch {
    /* full or blocked: the memory in the tab goes on */
  }
  return { v: 1, ...row, g: fig, rr: r2(ratio), ...(prior ? { pr: 1 as const } : {}), c: vel ? 'full' : 'novel', h2: [t.e1, t.e2], x: known, ...(call ? { k: call.k, s: call.s, m: call.m, ...(call.top && call.top !== call.k ? { t: call.top } : {}), d: call.drop ? (1 as const) : (0 as const) } : {}) } as HandLoadRow;
}

/** Did the player stop before a note this take had not asked yet? (two such stops, over the usual gap between its notes) */
function pausesBeforeNew(m: Pick<TakeMetrics, 'perNote'>): boolean {
  const ns = m.perNote.filter((x) => x.played).map((x) => ({ on: x.played!.on, beat: x.exp.beat, p: x.exp.pitch }));
  const per = ns.slice(1).map((x, i) => (x.beat > ns[i].beat ? (x.on - ns[i].on) / (x.beat - ns[i].beat) : 0)).filter((x) => x > 0);
  const usual = median(per);
  const met = new Set<number>(ns.length ? [ns[0].p] : []);
  let n = 0;
  ns.slice(1).forEach((x, i) => {
    const gap = x.beat > ns[i].beat ? (x.on - ns[i].on) / (x.beat - ns[i].beat) : 0;
    if (!met.has(x.p) && usual > 0 && gap > PAUSE_GAPS * usual) n++;
    met.add(x.p);
  });
  return n >= NEW_TAKES;
}
