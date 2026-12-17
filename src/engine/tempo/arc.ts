// THE tempo arc (docs/SPEC-TEMPO-ARC.md v1.1, owner-approved 2026-12-15, Q1–Q4): the one owner of tempo difficulty. Tempo
// difficulty is note density × material complexity, not ♩, on ONE U-shaped arc over y = ln b:
//   D(b) = D_f + D_s,  D_f = (ν_e / (ν₀·h))^α / (α·s₀)   (fast branch: ν_e = κ · n̄ · b/60, rising)
//                      D_s = (τ / (τ₀·hₛ))^γ / (γ·s₀)    (slow branch: τ = g · 60/b, the timed gap, falling)
// One unit of D = one full climb step; the step share at b is 1/D′(y), clamped to 0.035–0.2.
//   - Phase 1 (live): `stepCap` (tempoRule.ts) is a thin call into `arcShare` with κ = h = 1, ν₀ = 2, today's notesPerBeat
//     and D′ from D_f alone — byte-identical to the old formula (tests/tempoArc.test.ts property test).
//   - Phase 2 (SHADOW, owner Q1–Q4): `arcShadowOf` computes what the arc would choose beside what the app does — the next
//     tempo, the slow floor in seconds between events (Q2), the swing limits by the short note's gap (Q3), the combination
//     start at min(trough, expected) (Q4) — and the take's detail row carries it (takeDetail.ts `arc`, the background
//     detail log the 2027-01-08 review reads). Nothing here changes a tempo, an offer or a pass.
// Speed targets come from the one source, stages.ts COMBO_NPS (F(L), passed in: stages imports the tempo rule, which
// imports this file); the tagged-class factors from tierBounds.ts. Pure,
// except the combination-start note (noteArcStart / takeArcStart), a small bounded map that hands a start decision to
// the detail row of the take it started.

import type { Drill, ExpNote } from '../drills/types';
import { notesPerBeat } from '../drills/analyze';
import { ARPEGGIO_FACTOR, OCTAVE_FACTOR, PIANO_DIPLOMA_NPS, drillInst, materialOf, type TierInst } from '../drills/tierBounds';

// ───────────────────────────── constants (§3.1) ─────────────────────────────

/** §3.1: s₀ (the largest step, stepCap's top), ν₀ (stepCap's pivot, nps), α (stepCap's exponent) — today's constants;
 *  γ and τ₀ [I] (the slow step is 10 % at a 1.2 s gap and 3.5 % at the 1.7 s domain edge); the share clamp. */
export const ARC = { s0: 0.2, nu0: 2, alpha: 1.16, gamma: 3, tau0: 0.952, shareMin: 0.035, shareMax: 0.2 } as const;
/** §2.2: the complexity weights (ln κ = Σ wᵢ·xᵢ), v1. leap fitted so a root-position arpeggio (x 0.167) gets 1/0.78. */
export const KAPPA_W = { leap: 1.49, chord: 0.23, stretch: 0.23, hands: 0.3, orn: 0.1 } as const;
/** §2.2: ν₀ per instrument = 2 · CHAL_NPS_REF[inst] / CHAL_NPS_REF.piano (7 / 5.5 / 4.5: challenge.ts, the one table,
 *  passed in as `ref` — the challenge imports the tempo rule, which imports this file). Without it, the piano's 2. */
export const nu0Of = (inst: TierInst, ref?: Readonly<Record<TierInst, number>>): number => (ref ? (ARC.nu0 * ref[inst]) / ref.piano : ARC.nu0);
/** §2.3: the beat (click or felt) stays ≤ 1.7 s (Repp; load.ts SLOW_MAX_IBI): beyond it the arc is undefined. */
export const ARC_MAX_IBI = 1.7;
/** §5.4: the level's slow demand as a timed gap τ_S(L), seconds (the RST / VL §9.3 table read as seconds between events). */
export const TAU_SLOW: readonly { from: number; tau: number; ballad?: number }[] = [
  { from: 3, tau: 1.0 },
  { from: 4, tau: 1.2 },
  { from: 6, tau: 1.5 },
  { from: 7, tau: 1.5, ballad: 60 / 36 },
];
/** §2.3: every rule that reads the trough clamps it to ≤ this share of the target (tempoRule FLOOR_MAX_SHARE). */
export const TROUGH_MAX_SHARE = 0.8;
/** §5.6 [I guess]: the swing top is where the short note's gap reaches 0.12 s: b = 60·0.12⁻¹·… = 500·(1 − r). */
export const SWING_MIN_GAP_S = 0.12;
/** §5.5 / §5.9 [I]: unit distances below on the fast branch (today's shares at the 2 nps pivot). */
export const ARC_UNITS = { comboStart: 1.1, comboUnsure: 0.5, warm: 1.1, vary: 0.8, comfort: 0.5 } as const;
/** §5.4: going down the slow grid, the next mark is at least this many units harder. */
export const SLOW_GRID_UNITS = 0.9;
/** §5.4: the slow grid's marks: the metronome marks plus ♩36 (MAELZEL starts at ♩40; tempoRule.ts). */
const SLOW_MARKS = [36, 40, 42, 44, 46, 48, 50, 52, 54, 56, 58, 60, 63, 66, 69, 72, 76, 80, 84, 88, 92, 96, 100, 104, 108, 112, 116, 120, 126, 132, 138, 144, 152, 160, 168, 176, 184, 192, 200, 208];

const snapUp = (b: number): number => SLOW_MARKS.find((m) => m >= b - 1e-9) ?? Math.round(b);

// ───────────────────────────── the function (§3) ─────────────────────────────

/** The material, tempo-free: n̄ notes per beat, κ the complexity, g the timed gap in beats, ν₀ the instrument's pivot. */
export interface ArcMaterial {
  npb: number;
  kappa?: number;
  g?: number;
  nu0?: number;
}
/** The learner's fast and slow headroom (§4.1), 1 by default. */
export interface ArcLearner {
  h?: number;
  hs?: number;
}
export interface ArcTerms {
  Df: number;
  Ds: number;
  D: number;
  /** Effective event rate (nps) and timed gap (s). */
  nuE: number;
  tau: number;
}
const kOf = (M: ArcMaterial) => M.kappa ?? 1;
const gOf = (M: ArcMaterial) => M.g ?? 1 / Math.max(1e-6, M.npb);
const nu0 = (M: ArcMaterial) => M.nu0 ?? ARC.nu0;

/** D(b) and its parts at ♩ b. */
export function arcTerms(b: number, M: ArcMaterial, L: ArcLearner = {}): ArcTerms {
  const nuE = (kOf(M) * M.npb * b) / 60;
  const tau = (gOf(M) * 60) / b;
  const Df = Math.pow(nuE / (nu0(M) * (L.h ?? 1)), ARC.alpha) / (ARC.alpha * ARC.s0);
  const Ds = Math.pow(tau / (ARC.tau0 * (L.hs ?? 1)), ARC.gamma) / (ARC.gamma * ARC.s0);
  return { Df, Ds, D: Df + Ds, nuE, tau };
}
export const arcD = (b: number, M: ArcMaterial, L: ArcLearner = {}): number => arcTerms(b, M, L).D;
/** D′(y) = α·D_f − γ·D_s (y = ln b): > 0 on the fast branch, ≤ 0 on the slow one. */
export function arcSlope(b: number, M: ArcMaterial, L: ArcLearner = {}): number {
  const t = arcTerms(b, M, L);
  return ARC.alpha * t.Df - ARC.gamma * t.Ds;
}
const clampShare = (x: number) => Math.max(ARC.shareMin, Math.min(ARC.shareMax, x));

/**
 * THE step share at an effective speed (§5.1): clamp(1/D′(y)). `fastOnly` (Phase 1, the live identity): D′ from D_f alone,
 * written in closed form s₀·(ν₀·h/ν_e)^α so that, at κ = h = 1 and ν₀ = 2, it is today's stepCap to the last bit.
 */
export function arcShareAt(nuE: number, o: { nu0?: number; h?: number } = {}): number {
  return clampShare(ARC.s0 * Math.pow(((o.nu0 ?? ARC.nu0) * (o.h ?? 1)) / Math.max(nuE, 0.1), ARC.alpha));
}
/** The full arc's step share at ♩ b on this material (§5.1): 0.2 on the slow branch (climbing toward the trough eases). */
export function arcShare(b: number, M: ArcMaterial, L: ArcLearner = {}): number {
  const s = arcSlope(b, M, L);
  return s <= 0 ? ARC.shareMax : clampShare(1 / s);
}

/** The trough b* (♩), where D′ = 0 (§3.4): y* = ln(γB / (αA)) / (α + γ) with D_f = A·e^(αy), D_s = B·e^(−γy). */
export function arcTrough(M: ArcMaterial, L: ArcLearner = {}): number {
  const lnA = ARC.alpha * Math.log((kOf(M) * M.npb) / (60 * nu0(M) * (L.h ?? 1))) - Math.log(ARC.alpha * ARC.s0);
  const lnB = ARC.gamma * Math.log((60 * gOf(M)) / (ARC.tau0 * (L.hs ?? 1))) - Math.log(ARC.gamma * ARC.s0);
  return Math.exp((Math.log(ARC.gamma) + lnB - Math.log(ARC.alpha) - lnA) / (ARC.alpha + ARC.gamma));
}
/** The trough as every rule reads it: clamped to ≤ 0.8 × the target (§2.3). */
export const arcTroughFor = (M: ArcMaterial, targetBpm: number | undefined, L: ArcLearner = {}): number => {
  const b = arcTrough(M, L);
  return targetBpm && targetBpm > 0 ? Math.min(b, TROUGH_MAX_SHARE * targetBpm) : b;
};
export const arcBranch = (b: number, M: ArcMaterial, L: ArcLearner = {}): 'slow' | 'fast' => (arcSlope(b, M, L) > 0 ? 'fast' : 'slow');

/** §5: "move k units" — the ♩ b′ with D(b′) = D(b) + k on the named branch (k < 0 moves to an easier point). Bisection
 *  in y; null when the branch never reaches that D (below the trough's own D, or out of 5–600 ♩). */
export function arcMove(b: number, k: number, branch: 'slow' | 'fast', M: ArcMaterial, L: ArcLearner = {}): number | null {
  const want = arcD(b, M, L) + k;
  const bs = arcTrough(M, L);
  let lo = branch === 'fast' ? Math.log(bs) : Math.log(5);
  let hi = branch === 'fast' ? Math.log(600) : Math.log(bs);
  const D = (y: number) => arcD(Math.exp(y), M, L);
  if (want < D(branch === 'fast' ? lo : hi) - 1e-9) return null;
  if (want > D(branch === 'fast' ? hi : lo) + 1e-9) return null;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    const up = D(mid) < want;
    // on the fast branch D rises with y, on the slow one it falls
    if (up === (branch === 'fast')) lo = mid;
    else hi = mid;
  }
  return Math.exp((lo + hi) / 2);
}

// ───────────────────────────── per learner (§4.1) ─────────────────────────────

/** §4.1 bounds on h (borrowed from PACE_MIN / PACE_MAX, [I] guess) and the shrinkage weight (load.ts SHRINK_N0). */
export const H_BOUNDS: readonly [number, number] = [0.67, 1.28];
export const H_N0 = 3;
/** The population ceiling at a working level: F(L+1) from the one source (`F` = stages.ts COMBO_NPS; L8 → the diploma
 *  speed) × the class's κ. Piano only (the levels-by-combination table). */
export const arcPopCeil = (F: readonly number[], L: number, kappa = 1): number => {
  const l = Math.max(0, Math.min(8, Math.round(L)));
  return (l >= 8 ? PIANO_DIPLOMA_NPS : F[l + 1]) * kappa;
};
/** §4.1 h = C_meas ÷ C_pop, shrunk with n sessions toward 1 and bounded. 1 with no measurement. */
export function arcHeadroom(F: readonly number[], cMeasNuE: number, L: number, n: number, kappa = 1): number {
  const pop = arcPopCeil(F, L, kappa);
  if (!(cMeasNuE > 0) || !(pop > 0) || n <= 0) return 1;
  const lnH = (n * Math.log(cMeasNuE / pop)) / (n + H_N0);
  return Math.max(H_BOUNDS[0], Math.min(H_BOUNDS[1], Math.exp(lnH)));
}

// ───────────────────────────── the material (§2) ─────────────────────────────

const p80 = (xs: number[]): number => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(0.8 * (s.length - 1) + 1e-9))];
};
const median = (xs: number[]): number => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const rnd = (x: number) => Math.round(x * 1e4) / 1e4;
const span = (d: Pick<Drill, 'notes' | 'beats'>) => Math.max(d.beats ?? 0, ...d.notes.map((n) => n.beat + (n.dur ?? 0)), 0);

/** One-bar windows, hop half a bar (§2.1). */
function windows(d: Pick<Drill, 'notes' | 'beats' | 'meter'>): [number, number][] {
  const bar = Math.max(1, d.meter || 4);
  const end = span(d);
  const out: [number, number][] = [];
  for (let a = 0; a < Math.max(end, 1e-6) - 1e-9; a += bar / 2) out.push([a, a + bar]);
  return out.length ? out : [[0, bar]];
}
const busierHand = (notes: readonly ExpNote[]): ExpNote[] => {
  const R = notes.filter((n) => n.hand === 'R');
  const L = notes.filter((n) => n.hand === 'L');
  const on = (xs: ExpNote[]) => new Set(xs.map((n) => rnd(n.beat))).size;
  return on(R) >= on(L) ? R : L;
};
/** Onsets per beat of the busier hand in [a, b): a chord is one onset; written grace notes count. */
function windowDensity(notes: readonly ExpNote[], a: number, b: number): number {
  const inW = notes.filter((n) => n.beat >= a - 1e-9 && n.beat < b - 1e-9);
  const h = busierHand(inW);
  const onsets = new Set(h.map((n) => rnd(n.beat))).size;
  const graces = h.reduce((s, n) => s + (n.graces?.length ?? 0), 0);
  return (onsets + graces) / (b - a);
}

/** §2.1 n̄: the 80th percentile over one-bar windows of the busier hand's onsets per beat. */
export function densityP80(d: Pick<Drill, 'notes' | 'beats' | 'meter'>): number {
  if (!d.notes.length) return 1;
  const ws = windows(d).map(([a, b]) => windowDensity(d.notes, a, b)).filter((x) => x > 0);
  return ws.length ? p80(ws) : 1;
}
/** The density the rules read: Phases 1–4 keep notesPerBeat (§2.1); n̄ enters only in Phase 5 (logged beside it). */
export const densityOf = (d: Drill): number => notesPerBeat(d);

/** The click's sounding beats over [0, end) (Drill.click; the drill's own `gap` bars on/off). */
export function clickBeats(d: Pick<Drill, 'click' | 'gap' | 'meter' | 'beats' | 'notes'>): number[] {
  const end = span(d);
  const meter = Math.max(1, d.meter || 4);
  const out: number[] = [];
  const [on, off] = d.gap ?? [2, 2];
  for (let b = 0; b < end - 1e-9; b += 0.5) {
    const whole = Math.abs(b - Math.round(b)) < 1e-9;
    const inBar = ((Math.round(b * 2) / 2) % meter + meter) % meter;
    const bar = Math.floor(b / meter + 1e-9);
    const c = d.click ?? 'all';
    const keep =
      c === 'and' ? !whole
      : !whole ? false
      : c === '13' ? inBar % 2 === 0
      : c === '24' ? inBar % 2 === 1
      : c === 'one' ? inBar === 0
      : c === 'gap' ? bar % (on + off) < on
      : true;
    if (keep) out.push(b);
  }
  return out;
}

/** §2.3 g: the 80th percentile over windows of each window's median gap (beats) between consecutive events — the
 *  onsets of both hands and the clicks merged. Untimed drills (no click) read the notes alone. */
export function gapOf(d: Pick<Drill, 'notes' | 'beats' | 'meter' | 'click' | 'gap'>, o: { clicked?: boolean } = {}): number {
  const ev = [...new Set([...d.notes.map((n) => rnd(n.beat)), ...(o.clicked === false ? [] : clickBeats(d).map(rnd))])].sort((a, b) => a - b);
  if (ev.length < 2) return 1;
  const meds: number[] = [];
  for (const [a, b] of windows(d)) {
    const inW = ev.filter((x) => x >= a - 1e-9 && x < b - 1e-9);
    const gaps = inW.slice(1).map((x, i) => x - inW[i]).filter((x) => x > 1e-9);
    if (gaps.length) meds.push(median(gaps));
  }
  return meds.length ? p80(meds) : median(ev.slice(1).map((x, i) => x - ev[i]));
}

/** §2.2 the features x ∈ 0…1, at the window that sets n̄ (the first window whose density reaches it). */
export function kappaFeatures(d: Pick<Drill, 'notes' | 'beats' | 'meter'>): { leap: number; chord: number; stretch: number; hands: number; orn: number } {
  const nbar = densityP80(d);
  const w = windows(d).find(([a, b]) => windowDensity(d.notes, a, b) >= nbar - 1e-9) ?? [0, span(d) + 1];
  const notes = d.notes.filter((n) => n.beat >= w[0] - 1e-9 && n.beat < w[1] - 1e-9);
  const byHand = (h: 'R' | 'L') => {
    const m = new Map<number, number[]>();
    for (const n of notes) if (n.hand === h) m.set(rnd(n.beat), [...(m.get(rnd(n.beat)) ?? []), n.pitch]);
    return [...m.entries()].sort((a, b) => a[0] - b[0]);
  };
  const hands = (['R', 'L'] as const).map(byHand).filter((x) => x.length);
  const leaps: number[] = [];
  const chordX: number[] = [];
  let wide = 0;
  let onsets = 0;
  for (const h of hands) {
    for (let i = 0; i < h.length; i++) {
      const ps = h[i][1];
      onsets += 1;
      chordX.push(Math.min(1, ps.length - 1));
      if (Math.max(...ps) - Math.min(...ps) >= 10) wide += 1;
      if (i > 0) {
        const prev = h[i - 1][1];
        const iv = Math.abs(Math.max(...ps) - Math.max(...prev));
        leaps.push(Math.min(1, Math.max(0, iv - 2) / 12));
      }
    }
  }
  let diverge = 0;
  if (hands.length === 2) {
    const R = new Set(hands[0].map((x) => x[0]));
    const L = new Set(hands[1].map((x) => x[0]));
    const all = new Set([...R, ...L]);
    for (const t of all) if (R.has(t) !== L.has(t)) diverge += 1;
    diverge /= Math.max(1, all.size);
  }
  const graces = notes.reduce((s, n) => s + (n.graces?.length ?? 0), 0);
  const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
  return { leap: mean(leaps), chord: mean(chordX), stretch: onsets ? wide / onsets : 0, hands: diverge, orn: notes.length + graces ? graces / (notes.length + graces) : 0 };
}

/** §2.2 κ: a tagged class (tierBounds materialOf: arpeggio, octaves) keeps its instrument's factor exactly (κ = 1/factor);
 *  untagged material reads the features. The read term is 0 here (no reading context on a drill). */
export function kappaOf(d: Drill, inst: TierInst = drillInst(d)): { kappa: number; src: 'arp' | 'oct' | 'feat' } {
  const m = materialOf(d);
  if (m === 'arpeggio') return { kappa: 1 / ARPEGGIO_FACTOR[inst], src: 'arp' };
  if (m === 'octaves') return { kappa: 1 / OCTAVE_FACTOR[inst], src: 'oct' };
  const x = kappaFeatures(d);
  const ln = KAPPA_W.leap * x.leap + KAPPA_W.chord * x.chord + KAPPA_W.stretch * x.stretch + KAPPA_W.hands * x.hands + KAPPA_W.orn * x.orn;
  return { kappa: Math.exp(ln), src: 'feat' };
}

/** The drill as arc material: today's notesPerBeat, κ, g and the instrument's ν₀. */
export function arcMaterialOf(d: Drill, ref?: Readonly<Record<TierInst, number>>): ArcMaterial & { nbar: number; ksrc: 'arp' | 'oct' | 'feat'; inst: TierInst } {
  const inst = drillInst(d);
  const k = kappaOf(d, inst);
  return { npb: Math.max(0.25, densityOf(d)), kappa: k.kappa, g: gapOf(d), nu0: nu0Of(inst, ref), nbar: densityP80(d), ksrc: k.src, inst };
}

// ───────────────────────────── slow side (§5.4, Q2) ─────────────────────────────

/** τ_S(L), seconds; null below Level 3. */
export function tauSlow(L: number, ballad = false): number | null {
  let row: (typeof TAU_SLOW)[number] | null = null;
  for (const r of TAU_SLOW) if (Math.round(L) >= r.from) row = r;
  if (!row) return null;
  return ballad && row.ballad ? row.ballad : row.tau;
}
/** §5.4 b_S: the slow floor ♩ for material with timed gap g at level L (60·g / τ_S); null when the beat would exceed
 *  1.7 s (the material cannot show that level's slow control: serve g ≥ 1 material, or thin it). */
export function arcSlowFloor(g: number, L: number, ballad = false): number | null {
  const t = tauSlow(L, ballad);
  if (t === null) return null;
  const b = (60 * g) / t;
  return 60 / b > ARC_MAX_IBI + 1e-9 ? null : Math.round(b);
}
/** §5.7 / Q2: a slow take's grade by its timed gap — the highest level whose τ_S it holds; null when it holds none, or
 *  the beat is beyond the 1.7 s bound. Beside levelReq.ts slowGrade (by ♩ alone), in shadow. */
export function arcSlowGrade(bpm: number, g: number, ballad = false): number | null {
  if (!(bpm > 0) || 60 / bpm > ARC_MAX_IBI + 1e-9) return null;
  const tau = (g * 60) / bpm;
  let out: number | null = null;
  for (let L = 0; L <= 8; L++) {
    const t = tauSlow(L, ballad);
    if (t !== null && tau >= t - 0.005) out = L;
  }
  return out;
}
/** §5.4 the slow grid by equal D: from `start` down, the highest mark (metronome marks + ♩36) at least 0.9 units harder;
 *  a level floor in `floors` is never skipped; stops at `floor`. */
export function arcSlowGrid(M: ArcMaterial, start: number, floor: number, floors: readonly number[] = [60, 50, 40, 36], L: ArcLearner = {}): number[] {
  const out = [start];
  let cur = start;
  for (let guard = 0; guard < 40 && cur > floor; guard++) {
    const need = arcD(cur, M, L) + SLOW_GRID_UNITS;
    const below = SLOW_MARKS.filter((b) => b < cur && b >= floor).sort((a, b) => b - a);
    if (!below.length) break;
    let next = below.find((b) => arcD(b, M, L) >= need - 1e-9) ?? below[below.length - 1];
    const fl = floors.filter((f) => f < cur && f > next && f >= floor).sort((a, b) => b - a)[0];
    if (fl !== undefined) next = fl;
    out.push(next);
    cur = next;
  }
  return out;
}

// ───────────────────────────── swing (§5.6, Q3) ─────────────────────────────

/** §5.6 the swing band by the short note: top = where the short-note gap (1 − r)·beat reaches 0.12 s; bottom = the
 *  slow branch's τ_S(L) on the swung material's timed gap g (null without a level: not judged). */
export function arcSwingBand(r: number, g: number, L?: number): [number | null, number] {
  const top = Math.round((60 * (1 - r)) / SWING_MIN_GAP_S);
  const lo = L === undefined ? null : arcSlowFloor(g, L);
  return [lo, top];
}

// ───────────────────────────── the comfortable start (owner 2026-12-18) ─────────────────────────────

const COMFORT_START = new WeakMap<Drill, Map<number, number>>();
/**
 * The first timed ♩ of an item nobody has played: never below the arc's comfortable floor — the slow-branch tempo
 * ARC_UNITS.comfort (0.5 unit) above the trough b*, so measured by note density and the timed gap, not ♩ alone (a ♩40 start
 * is slow on quarters and comfortable on 16ths) — capped at TROUGH_MAX_SHARE × the target (§2.3), snapped up to a mark.
 * The ONE place a start tempo reads the curve (achievement.ts startBpm; the key session's fresh start, keyCoach.ts). The
 * pass rules and the targets never read it: an item's start for the pass and its target stay the catalogue's own.
 */
export function arcComfortStart(d: Drill, targetBpm?: number): number {
  const cap = targetBpm && targetBpm > 0 && Number.isFinite(targetBpm) ? Math.round(TROUGH_MAX_SHARE * targetBpm) : 0;
  const memo = COMFORT_START.get(d) ?? COMFORT_START.set(d, new Map()).get(d)!;
  let b = memo.get(cap);
  if (b === undefined) {
    const x = arcMaterialOf(d);
    const M: ArcMaterial = { npb: x.npb, kappa: x.kappa, g: x.g, nu0: x.nu0 };
    const trough = arcTrough(M);
    const floor = arcMove(trough, ARC_UNITS.comfort, 'slow', M) ?? trough;
    // (snapped up to a mark, but never past the cap: a target of ♩33 caps at ♩26, not the ♩36 mark)
    b = cap > 0 ? Math.min(cap, snapUp(Math.min(floor, cap))) : snapUp(floor);
    memo.set(cap, b);
  }
  return b;
}

// ───────────────────────────── combination start (§5.5, Q4) ─────────────────────────────

/** §5.5 Phase 3 (Q4): a combination without the `slow` axis never starts below min(b*, its expected tempo). Expected ≥
 *  b*: a start below b* is raised to b* (snapped up to a mark). Expected < b*: the first take is untimed; after it the
 *  timed start is the expected tempo snapped up. Never above the plain tempo; `today` null / untimed is kept. */
export function arcComboStart(today: { untimed: true } | { bpm: number } | null, o: { expectedBpm: number; troughBpm: number; baseBpm: number; firstContact: boolean; slowAxis?: boolean }): { untimed: true } | { bpm: number } | null {
  if (today === null || 'untimed' in today || o.slowAxis) return today;
  if (o.expectedBpm >= o.troughBpm) return { bpm: Math.min(o.baseBpm, Math.max(today.bpm, snapUp(o.troughBpm))) };
  if (o.firstContact) return { untimed: true };
  return { bpm: Math.min(o.baseBpm, Math.max(today.bpm, snapUp(o.expectedBpm))) };
}

/** The start decision of a combination, kept for the detail row of the take it starts (shadow, Q4). */
export interface ArcStartRec {
  /** The ♩ each rule starts at (0 = untimed). */
  today: number;
  arc: number;
  /** The expected settled tempo and the clamped trough (♩, 0.1). */
  exp: number;
  bs: number;
}
const STARTS = new Map<string, ArcStartRec>();
const STARTS_KEEP = 64;
/** Note a combination's start decision (coach.ts), for its first take's detail row. */
export function noteArcStart(itemId: string, r: ArcStartRec): void {
  STARTS.delete(itemId);
  STARTS.set(itemId, r);
  while (STARTS.size > STARTS_KEEP) STARTS.delete(STARTS.keys().next().value as string);
}
/** The noted start of this item, once (the take it started reads it). */
export function takeArcStart(itemId: string): ArcStartRec | undefined {
  const r = STARTS.get(itemId);
  if (r) STARTS.delete(itemId);
  return r;
}
/** §5.5 the shadow start of a combination from today's start and its inputs (coach.ts). */
export function arcStartRec(today: { untimed: true } | { bpm: number } | null, built: Drill, o: { expectedBpm: number; baseBpm: number; targetBpm?: number; firstContact: boolean; slowAxis?: boolean }): ArcStartRec | null {
  if (today === null) return null;
  const M = arcMaterialOf(built);
  const bs = arcTroughFor({ npb: M.npb, g: M.g }, o.targetBpm);
  const arc = arcComboStart(today, { expectedBpm: o.expectedBpm, troughBpm: bs, baseBpm: o.baseBpm, firstContact: o.firstContact, slowAxis: o.slowAxis });
  const bpmOf = (x: { untimed: true } | { bpm: number } | null) => (x && 'bpm' in x ? x.bpm : 0);
  return { today: bpmOf(today), arc: bpmOf(arc), exp: Math.round(o.expectedBpm * 10) / 10, bs: Math.round(bs * 10) / 10 };
}

// ───────────────────────────── the shadow record (§6 Phase 2) ─────────────────────────────

/** One take's arc shadow (the detail row's `arc`; the 2027-01-08 review reads it). Tempos ♩ to 0.1, shares to 0.001. */
export interface ArcShadow {
  v: 1;
  /** Material: today's notes per beat, n̄ (p80 windows), κ and its source, the timed gap g (beats), the instrument's ν₀. */
  npb: number;
  nb: number;
  k: number;
  ks: 'arp' | 'oct' | 'feat';
  g: number;
  nu0: number;
  /** The learner's headroom (1 until per-learner records feed it, §4.1). */
  h: number;
  hs: number;
  /** At the take's ♩: D and its parts, the branch, the timed gap τ (s), the clamped trough b* (♩). */
  D: number;
  Df: number;
  Ds: number;
  br: 'slow' | 'fast';
  tau: number;
  bs: number;
  /** Q1: the next tempo — what the app's one step does (tempoStep, before a caller's grid) and what the arc would. */
  next: { today: number; arc: number; share: [number, number] };
  /** §5.9: the 120 % cold margin in units; the warm-up ♩ (today 0.8 ×, arc 1.1 units below on the fast branch). */
  mU: number;
  warm: [number, number];
  /** Q2: a slow take's grade, today (by ♩) vs the arc (by τ against τ_S(L)). */
  slow?: { today: number | null; arc: number | null };
  /** Q3: a swing take's band, today vs the arc (♩; the arc's lower bound needs the level: null here), and whether the
   *  take's ♩ sits inside each. */
  swing?: { v: string; today: [number, number]; arc: [number | null, number]; inT: boolean; inA: boolean };
  /** Q4: the combination start this take began at (its first take only). */
  start?: ArcStartRec;
}

const r1 = (x: number) => Math.round(x * 10) / 10;
const r3 = (x: number) => Math.round(x * 1000) / 1000;

/** The inputs the shadow needs from the tempo rule (passed in: the arc never imports tempoRule, which imports the arc). */
export interface ArcRuleIn {
  /** The app's one step (tempoRule tempoStep) at nps `at` with an optional share function (the arc's) — nps out. */
  step: (cap?: (nps: number) => number) => number;
  /** Today's warm-up ♩ (tempoRule warmBpm). */
  warm: number;
  /** The item's target ♩ (plan.ts itemTargetBpm): the trough is clamped to ≤ 0.8 × it. */
  targetBpm?: number;
  /** challenge.ts CHAL_NPS_REF (ν₀ per instrument, §2.2). */
  nuRef?: Readonly<Record<TierInst, number>>;
  /** Today's slow grade (levelReq slowGrade) and swing band (expr.ts SWING_BPM, SWING_RATIO), when the take has them. */
  slowToday?: number | null;
  swing?: { v: string; r: number; band: [number, number] };
}

/** §6 Phase 2: the take's arc shadow — what the arc would choose beside what the app does. Changes nothing. */
export function arcShadowOf(d: Drill, bpm: number, rule: ArcRuleIn, L: ArcLearner = {}): ArcShadow | null {
  if (!(bpm > 0) || !d.notes?.length) return null;
  const M = arcMaterialOf(d, rule.nuRef);
  const t = arcTerms(bpm, M, L);
  const bs = arcTroughFor(M, rule.targetBpm, L);
  // the arc's share as a function of nps on this material (the step reads nps; ♩ = nps·60/npb)
  const cap = (nps: number) => arcShare((nps * 60) / M.npb, M, L);
  const npsAt = (bpm * M.npb) / 60;
  const today = (rule.step() * 60) / M.npb;
  const arc = (rule.step(cap) * 60) / M.npb;
  const warmArc = arcMove(bpm, -ARC_UNITS.warm, 'fast', M, L) ?? bs;
  const out: ArcShadow = {
    v: 1,
    npb: r3(M.npb),
    nb: r3(M.nbar),
    k: r3(M.kappa ?? 1),
    ks: M.ksrc,
    g: r3(M.g ?? 1),
    nu0: r3(M.nu0 ?? ARC.nu0),
    h: L.h ?? 1,
    hs: L.hs ?? 1,
    D: r3(t.D),
    Df: r3(t.Df),
    Ds: r3(t.Ds),
    br: arcBranch(bpm, M, L),
    tau: r3(t.tau),
    bs: r1(bs),
    next: { today: r1(today), arc: r1(arc), share: [r3(arcShareAt(npsAt)), r3(cap(npsAt))] },
    mU: r3(arcD(1.2 * bpm, M, L) - t.D),
    warm: [rule.warm, r1(Math.max(bpm >= bs ? Math.min(bpm, warmArc) : bpm, 0))],
  };
  if (rule.slowToday !== undefined) out.slow = { today: rule.slowToday, arc: arcSlowGrade(bpm, M.g ?? 1) };
  if (rule.swing) {
    const a = arcSwingBand(rule.swing.r, M.g ?? 0.5);
    out.swing = { v: rule.swing.v, today: rule.swing.band, arc: a, inT: bpm >= rule.swing.band[0] && bpm <= rule.swing.band[1], inA: (a[0] === null || bpm >= a[0]) && bpm <= a[1] };
  }
  return out;
}
