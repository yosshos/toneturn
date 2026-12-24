// The load on each hand, from what was played (docs/SPEC-HAND-LOAD.md §2; owner 2026-12-24). SILENT: computed after a take and
// logged with it (takeDetail.ts `d.hl`), nothing in practice reads it. The question it serves: how often would a drop have been
// called "the hand is loaded", and was that right (scripts/analysis/handLoadReport.py).
//
// Every note a hand plays adds effort; effort fades in two parts, one in minutes and one in tens of minutes, also while the other
// hand works. One unit is one second of playing that figure at the hand's own best clean speed, normal force, small span.
//
// Not one constant here has a published value; the literature gives the directions only (spec §8). All are GUESSES of the spec
// (§2.3). They are not to be fitted on the takes of before 0.265 alone: until then a paused take was not kept, so those logs lean
// to clean takes. Pure.

import type { Drill, TakeMetrics } from './drills/types';

export type LoadHand = 'R' | 'L';
/** Effort grows faster than speed. */
export const RATE_EXP = 2;
export const RATE_FLOOR = 0.15;
export const RATE_CAP = 1.3;
/** Force: velocity against the hand's own norm, held inside these. */
export const FORCE_MIN = 0.6;
export const FORCE_MAX = 1.6;
/** Per semitone of stretch over a major 6th (9). */
export const STRETCH_K = 0.04;
/** A note inside an octave or a wider chord. */
export const OCT_W = 1.25;
/** Per finger of the same hand held down meanwhile. */
export const HELD_K = 0.2;
/** The same key again within REP_GAP_MS. */
export const REP_W = 1.3;
export const REP_GAP_MS = 250;
/** The figures that tire a hand first (handRisk.ts). */
export const RISK_W = 1.5;
/** The fast part's share, and the two fades (seconds). */
export const FAST_SHARE = 0.6;
export const TAU_FAST_S = 90;
export const TAU_SLOW_S = 15 * 60;
/** What a hand carries before it is "full", in the unit above. The prior for every hand: it is learned only in the acting stage. */
export const CAP0 = 240;
/** The longest gap between two notes that still counts as playing (seconds). */
const NOTE_MAX_S = 1;

/** One stroke of a hand: every key it struck together. */
export interface Stroke {
  /** Seconds from the take's start. */
  t: number;
  /** Lowest and highest key, and the keys (MIDI). */
  keys: number[];
  /** Mean velocity (0 = not measured). */
  vel: number;
  /** Fingers of this hand still down from before. */
  held: number;
}

/** A hand's strokes in a take: the played notes that match written ones; a written one with no note played adds nothing. */
export function strokesOf(m: Pick<TakeMetrics, 'perNote'>, hand: LoadHand): Stroke[] {
  const by = new Map<number, { on: number[]; keys: number[]; vel: number[] }>();
  const on: { on: number; off: number }[] = [];
  for (const r of m.perNote ?? []) {
    if (r.exp.hand !== hand || !r.played) continue;
    const b = Math.round(r.exp.beat * 48);
    const g = by.get(b) ?? by.set(b, { on: [], keys: [], vel: [] }).get(b)!;
    g.on.push(r.played.on);
    g.keys.push(r.played.pitch);
    if (r.played.vel > 0) g.vel.push(r.played.vel);
    if (r.played.off !== null) on.push({ on: r.played.on, off: r.played.off });
  }
  const mean = (xs: number[]) => (xs.length ? xs.reduce((a, x) => a + x, 0) / xs.length : 0);
  return [...by.values()]
    .map((g) => {
      const t = Math.min(...g.on);
      // (a finger still down well after the next stroke is held; a legato overlap is not: 80 ms)
      return { t: t / 1000, keys: g.keys.sort((a, b) => a - b), vel: mean(g.vel), held: on.filter((x) => x.on < t - 1 && x.off > Math.max(...g.on) + 80).length };
    })
    .sort((a, b) => a.t - b.t);
}

export interface LoadCtx {
  /** The hand's best clean speed in this figure (strokes a second). */
  best: number;
  /** The hand's usual velocity (0 = not known, or the keyboard sends none). */
  velNorm: number;
  risk: boolean;
}
/** The effort of each stroke (spec §2.2: speed, force, stretch, wide chord, held fingers, repeated key), times the time it filled. */
export function effortOf(ss: readonly Stroke[], c: LoadCtx): { t: number; w: number }[] {
  const median = (xs: number[]) => (xs.length ? [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] : 0);
  return ss.map((s, i) => {
    const gaps: number[] = [];
    for (let k = Math.max(1, i - 2); k <= Math.min(ss.length - 1, i + 2); k++) gaps.push(ss[k].t - ss[k - 1].t);
    const ioi = Math.min(NOTE_MAX_S, Math.max(0.03, median(gaps) || NOTE_MAX_S));
    const r = Math.min(RATE_CAP, Math.max(RATE_FLOOR, (1 / ioi / Math.max(0.1, c.best)) ** RATE_EXP));
    const f = s.vel > 0 && c.velNorm > 0 ? Math.min(FORCE_MAX, Math.max(FORCE_MIN, s.vel / c.velNorm)) : 1;
    const near = ss.slice(Math.max(0, i - 1), i + 2).flatMap((x) => x.keys);
    const span = near.length ? Math.max(...near) - Math.min(...near) : 0;
    const wide = s.keys.length > 1 && s.keys[s.keys.length - 1] - s.keys[0] >= 12;
    const prev = ss[i - 1];
    const rep = !!prev && (s.t - prev.t) * 1000 <= REP_GAP_MS && s.keys.some((k) => prev.keys.includes(k));
    const w = r * f * (1 + STRETCH_K * Math.max(0, span - 9)) * (wide ? OCT_W : 1) * (1 + HELD_K * s.held) * (rep ? REP_W : 1) * (c.risk ? RISK_W : 1);
    return { t: s.t, w: w * ioi };
  });
}

/** A hand's effort now: the part that fades in minutes and the slow one, as of `at` (seconds, any clock). */
export interface HandEffort {
  fast: number;
  slow: number;
  at: number;
}
export const noEffort = (at = 0): HandEffort => ({ fast: 0, slow: 0, at });
export function fadeTo(e: HandEffort, at: number): HandEffort {
  const dt = Math.max(0, at - e.at);
  return { fast: e.fast * Math.exp(-dt / TAU_FAST_S), slow: e.slow * Math.exp(-dt / TAU_SLOW_S), at: Math.max(e.at, at) };
}
export function addStrokes(e0: HandEffort, ws: readonly { t: number; w: number }[], start: number): HandEffort {
  let e = e0;
  for (const x of ws) {
    e = fadeTo(e, start + x.t);
    e = { ...e, fast: e.fast + x.w, slow: e.slow + x.w };
  }
  return e;
}
/** The load: 1 = as much as the hand is taken to carry. */
export const loadOf = (e: HandEffort): number => (FAST_SHARE * e.fast + (1 - FAST_SHARE) * e.slow) / CAP0;

/** The figure a hand's best speed is kept by: the exercise kind (its own family), not the key. */
export const figureOf = (d: Pick<Drill, 'spec'>): string => `${d.spec.family}:${d.spec.kind}`;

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
