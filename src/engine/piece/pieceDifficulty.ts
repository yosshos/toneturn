// The piece model v3 (docs/SPEC-REPERTOIRE-READING.md §2.2–§2.4, D2, D9): a piece's difficulty as a function of the
// clean tempo share u it is played at. encoreDifficulty v2 (`difficultyOf`) stays as it is for phrases; pieces get this.
// Pure, deterministic, no AI.
//
//   D_P(u) = 700 + Σ_k  W_k · φ_k(P) · g_k(u)   +   T_P(u)
//            └ tempo-free components ┘           └ tempo-dependent ┘
//
//   • tempo-free components (k): shape, read, poly, voice, hands — features from the score (`windowFeatures`), each with a
//     floor f_k (share of the target) below which a take shows nothing of it; g_k(u) = 0 below the floor, then a
//     smoothstep over RAMP (0.15) of the target to 1. The floor used is f*_k = min(0.75, max(f_k, the u at which the
//     passage's median gap between onsets is 2.0 s)).
//   • tempo-dependent terms: runs (stepwise onsets / s in one hand), rep (repeated notes / s), orn (ornament notes / s):
//     amp · r² / (1 + r²), r = rate · u / REF; leap (leaps ≥ an octave / s in a hand): linear, saturating at 2 / s.
//   • the piece: the 80th percentile of D over 4-bar windows (hop 2 bars); a section: over its own windows.
//   • scale: 700–1900, Level L ↔ 700 + 90 L; `modelOf(piece, target)` gives the repState `PieceModelLike` (the drop in
//     levels at u, and the model's own level at the target).
//
// Weights: `PIECE_W` (fitted by tests/pieceDifficulty.test.ts's coordinate search, PIECE_FIT=1). The library holds no
// verified label at fit time (every `levelBasis` was a hint), so the fit is PROVISIONAL, against
// the hint labels with a 2-fold hold-out; the spec's targets (Spearman ≥ 0.80, ±1 ≥ 70 %, |bias| ≤ 0.3 on verified
// labels) cannot be checked until labels are verified (owner Q6). Until then a library piece's level comes from its label
// (discounted by δ, §2.10) and the model supplies only Δ(u), the drop with tempo (§2.4), which needs only the ratio of the
// tempo-free to the tempo-dependent parts.

import type { Piece, PieceNote } from './score';

export const PIECE_DIFF_V = 3;

/** §2.2 the floors (share of the target) of the tempo-free components [J]. */
export const FLOORS = { shape: 0.3, read: 0.3, poly: 0.35, voice: 0.35, hands: 0.45 } as const;
export type FreeK = keyof typeof FLOORS;
export const FREE_KS: FreeK[] = ['shape', 'read', 'poly', 'voice', 'hands'];
/** The ramp width over which a component comes in above its floor. */
export const RAMP = 0.15;
/** The absolute safety floor: a median gap between onsets longer than this (s) is note-finding, not playing. */
export const GAP_MAX_S = 2.0;
/** The safety floor never rises above this share (a largo still credits from 75 %). */
export const FLOOR_CAP = 0.75;

/** Tempo-free feature terms (each in about 0 … 1), grouped into their component. */
export interface FreeFeatures {
  /** shape: chord notes per hand onset beyond one; wide stretches (≥ 10 semitones in one hand at once); black keys. */
  chord: number;
  stretch: number;
  black: number;
  /** read: key signature size; accidentals per note; ledger-line notes; off-grid onsets (tuplets); syncopations. */
  keysig: number;
  acc: number;
  ledger: number;
  tuplet: number;
  sync: number;
  /** poly: a second voice in a hand; held notes under moving notes in one hand. */
  voice2: number;
  held: number;
  /** voice: melody over accompaniment in one hand (a chord whose top note outlasts the rest). */
  melacc: number;
  /** hands: onset divergence between the hands, contrary / oblique motion, cross-rhythm. */
  diverge: number;
  contour: number;
  cross: number;
}
/** Tempo-dependent rates at the target tempo (per second). */
export interface Rates {
  runs: number;
  rep: number;
  orn: number;
  leap: number;
}
export interface WindowFeatures {
  free: FreeFeatures;
  rates: Rates;
  /** Median gap between onsets at the target (s). */
  gap: number;
  from: number;
  to: number;
}

/** Feature → component. */
export const FREE_OF: Record<keyof FreeFeatures, FreeK> = {
  chord: 'shape', stretch: 'shape', black: 'shape',
  keysig: 'read', acc: 'read', ledger: 'read', tuplet: 'read', sync: 'read',
  voice2: 'poly', held: 'poly',
  melacc: 'voice',
  diverge: 'hands', contour: 'hands', cross: 'hands',
};

/**
 * The weights (points per unit feature) and the rate amplitudes. PROVISIONAL fit, 2026-12-09, on the 283 piano library
 * pieces' hint labels (coordinate search from the hand-set start, every weight kept ≥ a quarter of its start so no §2.2
 * component drops out). Measured (tests/pieceDifficulty.test.ts, PIECE_FIT=1):
 *   start weights        Spearman 0.54, within ±1 40 %, bias −2.05, MAE 2.49
 *   fit, all 283         Spearman 0.75, within ±1 55 %, bias −0.06, MAE 1.48
 *   2-fold hold-out      A→B: 0.73 / 62 % / −0.14;  B→A: 0.74 / 50 % / +0.15
 *   (v2 `difficultyOf` on 4-bar windows, the spec's §2.3 table: 0.62 / 37 % / +2.49)
 *   median predicted by label 0…8: 0.9, 2.3, 3.6, 4.3, 4.2, 4.0, 4.9, 5.4, 6.2 (the top still saturates)
 * The spec's targets (0.80 / 70 % / 0.3) are for VERIFIED labels. 2026-12-10: 135 piano pieces carry one (pieceLabels.ts);
 * these weights on them: ρ 0.764, ±1 64 %, bias −0.50 (they read the verified set at ρ 0.781 against its old hints). A fit
 * on the verified set alone: 2-fold hold-out ρ 0.72 / 0.74, ±1 64 % / 69 %; the hint hold-out falls to ρ 0.62. Not refitted
 * (the targets are not reached either way); see the research report of 2026-12-10.
 */
export const PIECE_W: { free: Record<keyof FreeFeatures, number>; amp: Rates; ref: Rates } = {
  free: { chord: 30, stretch: 30, black: 375, keysig: 82, acc: 896, ledger: 15, tuplet: 80, sync: 393, voice2: 151, held: 20, melacc: 184, diverge: 102, contour: 10, cross: 96 },
  amp: { runs: 164, rep: 15, orn: 15, leap: 240 },
  ref: { runs: 7, rep: 6, orn: 8, leap: 2 },
};

// ---------------------------------------------------------------------------------------------------------------------
// Features

const BLACK = new Set([1, 3, 6, 8, 10]);
const mod12 = (x: number) => ((x % 12) + 12) % 12;
const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;

interface Onset {
  t: number;
  hand: 'R' | 'L';
  notes: PieceNote[];
}

function onsetsOf(ns: readonly PieceNote[]): Onset[] {
  const m = new Map<string, Onset>();
  for (const n of ns) {
    const k = `${n.hand}|${Math.round(n.start * 1000)}`;
    const o = m.get(k) ?? { t: n.start, hand: n.hand, notes: [] };
    o.notes.push(n);
    m.set(k, o);
  }
  return [...m.values()].sort((a, b) => a.t - b.t || (a.hand < b.hand ? -1 : 1));
}

const diatonic = (fifths: number): Set<number> => {
  const out = new Set<number>();
  for (let i = -1; i <= 5; i++) out.add(mod12((fifths + i) * 7));
  return out;
};

const median = (xs: number[]): number => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

/** The features of a span of notes at the target tempo (quarter bpm). */
export function windowFeatures(p: Pick<Piece, 'fifths' | 'ornaments'>, ns: readonly PieceNote[], target: number, from = 0, to = 0): WindowFeatures {
  const zero: FreeFeatures = { chord: 0, stretch: 0, black: 0, keysig: 0, acc: 0, ledger: 0, tuplet: 0, sync: 0, voice2: 0, held: 0, melacc: 0, diverge: 0, contour: 0, cross: 0 };
  if (!ns.length) return { free: zero, rates: { runs: 0, rep: 0, orn: 0, leap: 0 }, gap: 0, from, to };
  const os = onsetsOf(ns);
  const t0 = Math.min(...ns.map((n) => n.start));
  const t1 = Math.max(...ns.map((n) => n.start + n.dur));
  const secs = Math.max(0.5, ((t1 - t0) * 60) / Math.max(1, target));
  const dia = diatonic(p.fifths);
  const n = ns.length;
  // shape
  const chord = os.reduce((s, o) => s + Math.min(3, o.notes.length - 1), 0) / os.length / 3;
  const span = (o: Onset) => Math.max(...o.notes.map((x) => x.midi)) - Math.min(...o.notes.map((x) => x.midi));
  const stretch = os.filter((o) => span(o) >= 10).reduce((s, o) => s + (span(o) >= 12 ? 1 : 0.5), 0) / os.length;
  const black = ns.filter((x) => BLACK.has(mod12(x.midi))).length / n;
  // read
  const keysig = Math.abs(p.fifths) / 7;
  const acc = ns.filter((x) => !dia.has(mod12(x.midi))).length / n;
  const ledger = ns.filter((x) => (x.hand === 'R' ? x.midi < 60 || x.midi > 81 : x.midi < 40 || x.midi > 60)).length / n;
  const offGrid = (b: number) => !near(b * 4, Math.round(b * 4));
  const tuplet = os.filter((o) => offGrid(o.t)).length / os.length;
  const sync = os.filter((o) => !near(o.t, Math.round(o.t)) && Math.max(...o.notes.map((x) => x.dur)) >= 1 - 1e-6).length / os.length;
  // poly
  const voice2 = ns.filter((x) => x.voice === 2).length / n;
  let held = 0;
  const byHand = { R: os.filter((o) => o.hand === 'R'), L: os.filter((o) => o.hand === 'L') };
  for (const h of ['R', 'L'] as const) {
    const hs = byHand[h];
    for (let i = 1; i < hs.length; i++) {
      const prev = hs.slice(0, i).flatMap((o) => o.notes);
      if (prev.some((x) => x.start + x.dur > hs[i].t + 1e-6)) held++;
    }
  }
  held /= os.length;
  // voice
  const melacc = os.filter((o) => o.notes.length >= 2 && (() => {
    const top = o.notes.reduce((a, b) => (b.midi > a.midi ? b : a));
    return o.notes.every((x) => x === top || x.dur < top.dur - 1e-6);
  })()).length / os.length;
  // hands
  const times = [...new Set(os.map((o) => Math.round(o.t * 1000)))];
  const handsAt = new Map<number, Set<string>>();
  for (const o of os) {
    const k = Math.round(o.t * 1000);
    const s = handsAt.get(k) ?? new Set<string>();
    s.add(o.hand);
    handsAt.set(k, s);
  }
  const both = byHand.R.length > 0 && byHand.L.length > 0;
  const diverge = both ? times.filter((k) => handsAt.get(k)!.size === 1).length / times.length : 0;
  // contour: at shared onsets, the top of R and bottom of L moving in different directions (contrary or oblique)
  let moves = 0;
  let indep = 0;
  let prevR: number | null = null;
  let prevL: number | null = null;
  for (const k of times.sort((a, b) => a - b)) {
    if (handsAt.get(k)!.size < 2) continue;
    const r = Math.max(...byHand.R.filter((o) => Math.round(o.t * 1000) === k).flatMap((o) => o.notes.map((x) => x.midi)));
    const l = Math.min(...byHand.L.filter((o) => Math.round(o.t * 1000) === k).flatMap((o) => o.notes.map((x) => x.midi)));
    if (prevR !== null && prevL !== null) {
      const dr = Math.sign(r - prevR);
      const dl = Math.sign(l - prevL);
      if (dr !== 0 || dl !== 0) {
        moves++;
        if (dr !== dl) indep++;
      }
    }
    prevR = r;
    prevL = l;
  }
  const contour = moves ? indep / moves : 0;
  // cross-rhythm: a beat where one hand's onsets fall on thirds and the other's on halves
  const beatsOf = (hs: Onset[], f: (x: number) => boolean) => new Set(hs.filter((o) => f(o.t - Math.floor(o.t + 1e-6))).map((o) => Math.floor(o.t + 1e-6)));
  const third = (x: number) => near(x, 1 / 3) || near(x, 2 / 3);
  const half = (x: number) => near(x, 0.5);
  const rT = beatsOf(byHand.R, third);
  const lT = beatsOf(byHand.L, third);
  const rH = beatsOf(byHand.R, half);
  const lH = beatsOf(byHand.L, half);
  const beats = Math.max(1, Math.round(t1 - t0));
  const cross = ([...rT].filter((b) => lH.has(b)).length + [...lT].filter((b) => rH.has(b)).length) / beats;
  // rates (per hand, the busier hand)
  const rate = (f: (a: Onset, b: Onset) => boolean) => Math.max(...(['R', 'L'] as const).map((h) => {
    const hs = byHand[h];
    let c = 0;
    for (let i = 1; i < hs.length; i++) if (f(hs[i - 1], hs[i])) c++;
    return c / secs;
  }));
  const top = (o: Onset) => Math.max(...o.notes.map((x) => x.midi));
  const single = (o: Onset) => o.notes.length === 1;
  const runs = rate((a, b) => single(a) && single(b) && Math.abs(top(b) - top(a)) >= 1 && Math.abs(top(b) - top(a)) <= 2 && b.t - a.t <= 0.5 + 1e-6);
  const rep = rate((a, b) => top(b) === top(a) && b.t - a.t <= 0.5 + 1e-6);
  const leap = rate((a, b) => Math.abs(top(b) - top(a)) >= 12 && b.t - a.t <= 1 + 1e-6);
  const orns = (p.ornaments ?? []).filter((o) => o.beat >= t0 - 1e-6 && o.beat < t1 - 1e-6);
  const orn = (orns.reduce((s, o) => s + (o.kind === 'trill' ? Math.max(4, o.dur * 8) : o.kind === 'turn' ? 4 : 3), 0)) / secs;
  // the median gap between onsets (all onsets, both hands), at the target
  const ts = times.sort((a, b) => a - b).map((k) => k / 1000);
  const gaps = ts.slice(1).map((x, i) => ((x - ts[i]) * 60) / Math.max(1, target));
  return { free: { chord, stretch, black, keysig, acc, ledger, tuplet, sync, voice2, held, melacc, diverge, contour, cross: Math.min(1, cross) }, rates: { runs, rep, orn, leap }, gap: median(gaps), from, to };
}

/** §2.2 the 4-bar windows (hop 2) of a bar range, with their features. */
export function windowsOf(p: Piece, target: number, from = 0, to = p.bars.length - 1, size = 4, hop = 2): WindowFeatures[] {
  const out: WindowFeatures[] = [];
  const last = Math.max(from, to);
  for (let a = from; a <= last; a += hop) {
    const b = Math.min(last, a + size - 1);
    const ns = p.notes.filter((n) => n.bar >= a && n.bar <= b);
    if (ns.length) out.push(windowFeatures(p, ns, target, a, b));
    if (b >= last) break;
  }
  if (!out.length) out.push(windowFeatures(p, p.notes, target, from, last));
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------
// The curve

const smoothstep = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** g_k(u) with the floor raised by the safety floor of this window. */
export function gOf(k: FreeK, u: number, gap: number): number {
  const safety = gap > 0 ? gap / GAP_MAX_S : 0;
  const f = Math.min(FLOOR_CAP, Math.max(FLOORS[k], safety));
  return smoothstep((u - f) / RAMP);
}

/** The lowest floor of a window (no credit below it). */
export const lowestFloor = (gap: number): number => Math.min(...FREE_KS.map((k) => Math.min(FLOOR_CAP, Math.max(FLOORS[k], gap > 0 ? gap / GAP_MAX_S : 0))));

type W = typeof PIECE_W;

/** One window's component points at the target (tempo-free, full credit) and its tempo curve. */
export function windowParts(w: WindowFeatures, wt: W = PIECE_W): Record<FreeK, number> {
  const out: Record<FreeK, number> = { shape: 0, read: 0, poly: 0, voice: 0, hands: 0 };
  for (const [f, v] of Object.entries(w.free) as [keyof FreeFeatures, number][]) out[FREE_OF[f]] += wt.free[f] * v;
  return out;
}

const sat = (r: number) => (r * r) / (1 + r * r);

/** T(u): the tempo-dependent points of a window at u. */
export function tempoPoints(w: WindowFeatures, u: number, wt: W = PIECE_W): number {
  const r = w.rates;
  return wt.amp.runs * sat((r.runs * u) / wt.ref.runs) + wt.amp.rep * sat((r.rep * u) / wt.ref.rep) + wt.amp.orn * sat((r.orn * u) / wt.ref.orn) + wt.amp.leap * Math.min(1, (r.leap * u) / wt.ref.leap);
}

/** D of one window at u; null below its lowest floor. */
export function windowD(w: WindowFeatures, u: number, wt: W = PIECE_W): number | null {
  if (u < lowestFloor(w.gap) - 1e-9) return null;
  const parts = windowParts(w, wt);
  let d = 700;
  for (const k of FREE_KS) d += parts[k] * gOf(k, u, w.gap);
  return d + tempoPoints(w, u, wt);
}

/** The 80th percentile (nearest rank). */
export function p80(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.max(0, Math.ceil(0.8 * s.length) - 1))];
}

/** §2.2 the piece's D at u: P80 over the windows (a window below its floor counts as 700 at that u); null when every
 *  window is below its floor. */
export function pieceD(ws: readonly WindowFeatures[], u: number, wt: W = PIECE_W): number | null {
  const ds = ws.map((w) => windowD(w, u, wt));
  if (ds.every((d) => d === null)) return null;
  return p80(ds.map((d) => d ?? 700));
}

/** The u grid of the stored D(u) tables (content/library/pieceFacts.ts). */
export const U_GRID = [0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0];

/** D(u) on the grid (null below the floors), rounded. */
export function dTable(ws: readonly WindowFeatures[], wt: W = PIECE_W): (number | null)[] {
  return U_GRID.map((u) => {
    const d = pieceD(ws, u, wt);
    return d === null ? null : Math.round(d);
  });
}

/** Level from D (700 + 90 L), unrounded. */
export const levelOfD = (d: number): number => (d - 700) / 90;

/** The repState model from a D(u) table: the drop in levels at u (interpolated, monotone), the level at the target. */
export function modelOfTable(tbl: readonly (number | null)[]) {
  const d1 = tbl[tbl.length - 1] ?? 700;
  const at = (u: number): number | null => {
    if (u >= 1) return d1;
    let i = U_GRID.findIndex((g) => g >= u - 1e-9);
    if (i < 0) i = U_GRID.length - 1;
    const hi = tbl[i];
    if (i === 0 || Math.abs(U_GRID[i] - u) < 1e-9) return hi === null ? null : hi;
    const lo = tbl[i - 1];
    if (lo === null) return null; // below the floor at the grid point under u: no credit (conservative)
    if (hi === null) return null;
    const f = (u - U_GRID[i - 1]) / (U_GRID[i] - U_GRID[i - 1]);
    return lo + f * (hi - lo);
  };
  // monotone in u (high-water over the grid from below)
  return {
    levelAtTarget: levelOfD(d1),
    dropAt(u: number): number | null {
      const d = at(u);
      if (d === null) return null;
      return Math.max(0, (d1 - d) / 90);
    },
  };
}

/** The model of a loaded piece at its target tempo (uploads; the library uses its stored table). */
export function modelOf(p: Piece, target: number, wt: W = PIECE_W) {
  return modelOfTable(dTable(windowsOf(p, target), wt));
}

/** A model-only level estimate at the target (§2.10: shown "≈ Level N"), before δ. */
export function estimateLevel(p: Piece, target: number): number {
  const d = pieceD(windowsOf(p, target), 1);
  return Math.max(0, Math.min(8, Math.round(levelOfD(d ?? 700))));
}

/** §6 "≈ Level N (estimated) · Why?": what makes an upload hard, the components of its hardest windows (the P80 window
 *  at the target and above), largest first; only parts worth ≥ 15 points (a sixth of a level). 'tempo' = the speed part. */
export function estimateWhy(p: Piece, target: number, wt: W = PIECE_W): (FreeK | 'tempo')[] {
  const ws = windowsOf(p, target);
  if (!ws.length) return [];
  const ds = ws.map((w) => windowD(w, 1, wt) ?? 700);
  const cut = p80(ds);
  const hard = ws.filter((_, i) => ds[i] >= cut - 1e-9);
  const sum: Record<FreeK | 'tempo', number> = { shape: 0, read: 0, poly: 0, voice: 0, hands: 0, tempo: 0 };
  for (const w of hard) {
    const parts = windowParts(w, wt);
    for (const k of FREE_KS) sum[k] += parts[k] / hard.length;
    sum.tempo += tempoPoints(w, 1, wt) / hard.length;
  }
  return (Object.entries(sum) as [FreeK | 'tempo', number][])
    .filter(([, v]) => v >= 15)
    .sort((a, b) => b[1] - a[1])
    .map(([k]) => k);
}
