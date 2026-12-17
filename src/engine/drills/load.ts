// The combination load (SPEC-VARIATION-LOAD v1; SPEC-LEVELS-BY-COMBINATION §6A.4; owner 2026-12-14): how many axes a
// take may stack and how fast a new combination starts, from the learner's OWN area levels and data, never the item's
// tier. Load is in tempo units: L(S) = −ln ρ̂(S), the expected slowdown against the same material with no axis.
//   - axisCost: c_a from the gap between the learner's working level in the axis's sub-area and the value's opening
//     level (priors), or the learner's own shrunk estimate;
//   - comboLoad: μ (the material) + Σ c_a + (k − 1) · c_int;
//   - comboRoom: may one more value join (the count cap K by the weakest credited area, the budget B, one new value);
//   - comboStart / comboCeil: the start and the ceiling of a combination's own tempo record;
//   - slowFloor / slowNext: the slow side (RESEARCH-SLOW-TEMPO, VL §9.3);
//   - rhoOthers: the share of the load the other axes add to one axis (the credit weights of §6A.4).
// Every constant is a guess with the shadow calibration plan of VL §14.17. Pure.

import type { Drill, ItemState } from './types';
import type { PianoSubId } from '../subAreas';
import { AXIS_INFO, OWNER_DEFAULTS, exprMark, exprOpen, isGradient, materialOf, type ExprCombo, type ExprMaterial, type ExprValue } from './expr';
import { MAELZEL, MIN_BPM } from '../tempo/step';

/** VL §3.2: the per-axis prior ratio by the gap g = W(sub) − open(v) (0, 1, 2, ≥ 3) and for a mastered value. Guesses. */
export const RHO_PRIOR = [0.75, 0.82, 0.88, 0.92] as const;
export const RHO_MASTERED = 0.92;
/** VL §3.2: the interaction prior per extra axis (c_int = −ln γ), and its clamp (VL §6.2). Guesses. */
export const GAMMA_PRIOR = 0.85;
export const GAMMA_CLAMP: readonly [number, number] = [0.6, 1.0];
/** VL §4.2: the budget, B = −ln RHO_FLOOR. Guess. */
export const RHO_FLOOR = 0.45;
/** VL §5.1: the first take sits under the expected settled tempo (reason: the engine's WARM_SHARE). Guess. */
export const COMBO_START = 0.8;
/** VL §5.4: mastered = clean at ≥ this share of the ceiling in 2 sessions ≥ 2 h apart. Guesses. */
export const MASTERED_SHARE = 0.95;
export const MASTERED_SESSIONS = 2;
export const SESSION_GAP_MS = 2 * 3600 * 1000;
/** VL §6.2: shrinkage weight of the prior. Guess. */
export const SHRINK_N0 = 3;

/** VL §4.1: the count cap by the weakest credited area's working level (the research table, owner 2026-12-14); with an
 *  improvisation rule the rule plus 0 / +1 / +2. At L8 the cap is 4: the budget decides whether the 4th comes. */
export const K_TABLE: readonly { from: number; k: number; improv: number }[] = [
  { from: 0, k: 1, improv: 0 },
  { from: 3, k: 2, improv: 1 },
  { from: 4, k: 3, improv: 1 },
  { from: 6, k: 3, improv: 2 },
  { from: 8, k: 4, improv: 2 },
];
export function kCap(wMin: number, improv = false): number {
  let row = K_TABLE[0];
  for (const r of K_TABLE) if (wMin >= r.from) row = r;
  return improv ? 1 + row.improv : row.k;
}

/** The learner's own load estimates (VL §6.2): ln ρ̂ per value mark and ln γ̂, with their evidence counts. */
export interface LearnerLoad {
  lnRho?: Readonly<Record<string, number>>;
  lnGamma?: number;
}
export interface LoadIn {
  /** Working level per sub-area (AM §2.7: max(shown, ready)); absent = 0. */
  W: Partial<Record<PianoSubId, number>>;
  est?: LearnerLoad;
  /** Mastered value marks (exprMark), VL §5.4. */
  mastered: ReadonlySet<string>;
  /** The base: its clean and target speed (nps). */
  base: { cleanNps: number; targetNps: number };
  /** An improvisation rule is in the take (K's improvisation column). */
  improv?: boolean;
  /** The material (the openings read it). */
  m: ExprMaterial;
}
export const wOf = (i: Pick<LoadIn, 'W'>, v: ExprValue): number => i.W[AXIS_INFO[v.axis].sub] ?? 0;

/** VL §3.2: one value's cost c_a = −ln ρ̂_a (the learner's estimate when there is one, else the prior by the gap). */
export function axisCost(v: ExprValue, i: LoadIn): number {
  const mark = exprMark(v);
  const own = i.est?.lnRho?.[mark];
  if (own !== undefined) return -own;
  if (i.mastered.has(mark)) return -Math.log(RHO_MASTERED);
  const open = v.axis === 'click' ? 0 : (exprOpen(v, i.m) ?? 0);
  const g = Math.max(0, Math.min(3, wOf(i, v) - open));
  return -Math.log(RHO_PRIOR[g]);
}
export const interactionCost = (i: Pick<LoadIn, 'est'>): number => {
  const lg = i.est?.lnGamma ?? Math.log(GAMMA_PRIOR);
  return -Math.max(Math.log(GAMMA_CLAMP[0]), Math.min(Math.log(GAMMA_CLAMP[1]), lg));
};
/** VL §3.3: the material's own load μ = max(0, −ln(clean ÷ target)). */
export const materialLoad = (i: Pick<LoadIn, 'base'>): number => (i.base.targetNps > 0 && i.base.cleanNps > 0 ? Math.max(0, -Math.log(i.base.cleanNps / i.base.targetNps)) : 0);
/** VL §3.1–§3.3: the take's load L(S) (without μ). */
export const comboLoadOf = (S: ExprCombo, i: LoadIn): number => (S.length ? S.reduce((a, v) => a + axisCost(v, i), 0) + (S.length - 1) * interactionCost(i) : 0);
/** The total load μ + L(S). */
export const comboLoad = (S: ExprCombo, i: LoadIn): number => materialLoad(i) + comboLoadOf(S, i);
/** ρ̂(S) = e^(−L(S)). */
export const comboRho = (S: ExprCombo, i: LoadIn): number => Math.exp(-comboLoadOf(S, i));

/** Why a value cannot join (for the shadow log and the tests): the binding limit. */
export type RoomBlock = 'k' | 'budget' | 'one-new' | null;
/**
 * VL §4: may `next` join S? The count cap K by the weakest credited area (OWNER_DEFAULTS.kBy), the load budget
 * μ + L(S ∪ next) ≤ B, and at most one value that is not yet mastered. (`fits` and the gradient rule are expr.ts's.)
 */
export function comboRoomWhy(S: ExprCombo, next: ExprValue, i: LoadIn): RoomBlock {
  const T = [...S, next];
  const ws = T.map((v) => wOf(i, v));
  const wK = OWNER_DEFAULTS.kBy === 'weakest' ? Math.min(...ws) : Math.max(...ws);
  if (T.length > kCap(wK, i.improv)) return 'k';
  if (comboLoad(T, i) > -Math.log(RHO_FLOOR) + 1e-9) return 'budget';
  if (T.filter((v) => !i.mastered.has(exprMark(v))).length > 1) return 'one-new';
  return null;
}
export const comboRoom = (S: ExprCombo, next: ExprValue, i: LoadIn): boolean => comboRoomWhy(S, next, i) === null;

/** Snap a ♩ to the nearest metronome step (the engine's MAELZEL grid; under its first entry, the whole ♩, ≥ MIN_BPM). */
export function snapNear(bpm: number): number {
  if (bpm < MAELZEL[0]) return Math.max(MIN_BPM, Math.round(bpm));
  return MAELZEL.reduce((a, b) => (Math.abs(b - bpm) < Math.abs(a - bpm) ? b : a), MAELZEL[0]);
}

/**
 * VL §5.1 + owner Q4 default: the first take of a combination with no record of its own, in ♩ of the drill's beat.
 * s0 = COMBO_START × ρ̂(S) × the base's clean ♩, kept inside OWNER_DEFAULTS.startBand of the plain tempo (35–75 %), never
 * above it, never under the musical floor; `untimed` on first contact with a pulse-free value (memory rubato-then-tempo).
 * Null: the expected settled tempo is under the floor — the combination is not offered on this base (VL §4.2).
 */
export function comboStart(S: ExprCombo, i: LoadIn, baseBpm: number, o: { floorBpm?: number; firstContact?: boolean; freeOk?: boolean } = {}): { untimed: true } | { bpm: number } | null {
  if (!S.length || baseBpm <= 0) return { bpm: baseBpm };
  const rho = comboRho(S, i);
  const floor = o.floorBpm ?? MIN_BPM;
  const expected = rho * baseBpm;
  if (expected < floor) return null;
  if (o.firstContact && o.freeOk && S.every((v) => AXIS_INFO[v.axis].pulseFree)) return { untimed: true };
  const [lo, hi] = OWNER_DEFAULTS.startBand;
  const raw = COMBO_START * expected;
  const s0 = Math.min(baseBpm, Math.max(lo * baseBpm, Math.min(hi * baseBpm, raw)));
  return { bpm: Math.max(floor, Math.min(baseBpm, snapNear(s0))) };
}
/** VL §5.3: the ceiling of a combination = the base's best clean ♩ over its last 2 sessions (frozen per session). */
export function comboCeil(base: ItemState | undefined, now: number): number {
  const h = (base?.history ?? []).filter((x) => !x.kind && x.bpm > 0);
  if (!h.length) return 0;
  const sessions: number[] = [];
  for (const x of [...h].sort((a, b) => Date.parse(b.at) - Date.parse(a.at))) {
    const t = Date.parse(x.at);
    if (t > now) continue;
    if (!sessions.length || sessions[sessions.length - 1] - t >= SESSION_GAP_MS) sessions.push(t);
    if (sessions.length > 2) break;
  }
  const since = sessions.length >= 2 ? sessions[Math.min(1, sessions.length - 1)] - SESSION_GAP_MS / 2 : -Infinity;
  return Math.max(0, ...h.filter((x) => Date.parse(x.at) >= since && Date.parse(x.at) <= now).map((x) => x.bpm));
}
/** VL §5.2: below the expected settled tempo (the prior best) a clean take may climb up to 2 engine steps. */
export const PRIOR_STEPS = 2;

/** VL §5.4: is the combination item mastered — clean at ≥ MASTERED_SHARE × the ceiling in 2 sessions ≥ 2 h apart? */
export function isMastered(st: ItemState | undefined, ceilBpm: number): boolean {
  if (!st?.history?.length || ceilBpm <= 0) return false;
  const ts = st.history.filter((x) => !x.kind && x.bpm >= MASTERED_SHARE * ceilBpm - 1e-9).map((x) => Date.parse(x.at)).sort((a, b) => a - b);
  let n = 0;
  let last = -Infinity;
  for (const t of ts) if (t - last >= SESSION_GAP_MS) ((n += 1), (last = t));
  return n >= MASTERED_SESSIONS;
}
/**
 * A-VL-B-1 (SPEC-BADGES §12.9): the date the combination became mastered — the take that completes the second session
 * ≥ 2 h apart at ≥ MASTERED_SHARE × the ceiling, each take read against the ceiling as it stood then (frozen per session,
 * VL §5.3). Derived from the synced history, so every device dates it alike and a later ceiling rise never moves it.
 * Undefined while not mastered.
 */
export function masteredAtOf(st: ItemState | undefined, base: ItemState | undefined): string | undefined {
  if (!st?.history?.length) return undefined;
  const takes = st.history.filter((x) => !x.kind && x.bpm > 0).sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
  let n = 0;
  let last = -Infinity;
  for (const x of takes) {
    const t = Date.parse(x.at);
    const ceil = comboCeil(base, t);
    if (ceil <= 0 || x.bpm < MASTERED_SHARE * ceil - 1e-9 || t - last < SESSION_GAP_MS) continue;
    n += 1;
    last = t;
    if (n >= MASTERED_SESSIONS) return x.at;
  }
  return undefined;
}
/** The mastered values of a learner (VL §5.4: a value is mastered when any combination holding it is): every `:x-` item
 *  mastered against its base's ceiling. */
export function masteredValues(items: Record<string, ItemState>, now: number, parse: (id: string) => ExprCombo, plainOf: (id: string) => string): Set<string> {
  const out = new Set<string>();
  for (const [id, st] of Object.entries(items)) {
    if (!id.includes(':x-') || !st?.history?.length) continue;
    const ceil = comboCeil(items[plainOf(id)], now);
    if (isMastered(st, ceil)) for (const v of parse(id)) out.add(exprMark(v));
  }
  return out;
}

/** The learner's load input for a base drill (VL §8.1 `loadIn`). */
export function loadIn(d: Drill, o: { W: Partial<Record<PianoSubId, number>>; mastered: ReadonlySet<string>; cleanNps: number; targetNps: number; est?: LearnerLoad; improv?: boolean; role?: string }): LoadIn {
  return { W: o.W, mastered: o.mastered, base: { cleanNps: o.cleanNps, targetNps: o.targetNps }, m: materialOf(d, o.role), ...(o.est ? { est: o.est } : {}), ...(o.improv ? { improv: true } : {}) };
}

// ───────────────────────────── §6A.4: the load the other axes add to one axis ─────────────────────────────

/** ρ₋ₐ = e^(−(L(S) − L({a}))): 1 when a was alone, smaller the heavier the rest (SPEC-LEVELS-BY-COMBINATION §6A.4). */
export function rhoOthers(S: ExprCombo, a: ExprValue, i: LoadIn): number {
  if (S.length <= 1) return 1;
  return Math.exp(-(comboLoadOf(S, i) - comboLoadOf([a], i)));
}
/** The weights of an axis verdict in its pooled share (§6A.4): met alone +1 / 1, met under load +(2 − ρ₋ₐ), missed alone
 *  0 / 1, missed under load 0 / ρ₋ₐ (the rest, 1 − ρ₋ₐ, is the interaction residual). */
export function verdictWeight(ok: boolean, k: number, rho: number): { ok: number; n: number; residual: number } {
  if (k <= 0) return { ok: ok ? 1 : 0, n: 1, residual: 0 };
  if (ok) return { ok: 2 - rho, n: 2 - rho, residual: 0 };
  return { ok: 0, n: rho, residual: 1 - rho };
}

// ───────────────────────────── VL §6: the learned load (settled ratios, shrinkage) ─────────────────────────────

/** VL §6.2: one per-value estimate from settled single-axis ratios (shrunk toward the prior; censored readings at half
 *  weight, raising only), and γ̂ from multi-axis residuals, clamped. */
export function learnLoad(obs: { S: ExprCombo; rho: number; censored?: boolean }[], prior: (v: ExprValue) => number): LearnerLoad {
  const lnRho: Record<string, number> = {};
  const singles = new Map<string, { v: ExprValue; sum: number; n: number }>();
  for (const o of obs) {
    if (o.S.length !== 1) continue;
    const v = o.S[0];
    const k = exprMark(v);
    const e = singles.get(k) ?? { v, sum: 0, n: 0 };
    const w = o.censored ? 0.5 : 1;
    const x = Math.log(Math.min(1, o.rho));
    // a censored reading raises only
    if (o.censored && x < Math.log(prior(v))) continue;
    e.sum += w * x;
    e.n += w;
    singles.set(k, e);
  }
  for (const [k, e] of singles) lnRho[k] = (SHRINK_N0 * Math.log(prior(e.v)) + e.sum) / (SHRINK_N0 + e.n);
  const lnA = (v: ExprValue) => lnRho[exprMark(v)] ?? Math.log(prior(v));
  let rs = 0;
  let m = 0;
  for (const o of obs) {
    if (o.S.length < 2 || o.censored) continue;
    rs += (Math.log(o.rho) - o.S.reduce((a, v) => a + lnA(v), 0)) / (o.S.length - 1);
    m += 1;
  }
  const lg = (SHRINK_N0 * Math.log(GAMMA_PRIOR) + rs) / (SHRINK_N0 + m);
  return { lnRho, lnGamma: Math.max(Math.log(GAMMA_CLAMP[0]), Math.min(Math.log(GAMMA_CLAMP[1]), lg)) };
}

// ───────────────────────────── the slow side (VL §9.3, RESEARCH-SLOW-TEMPO) ─────────────────────────────

/** VL §9.3: the slowest ♩ offered by the working level in Time · pulse (none below 3; ♩36 on ballads at 7–8), never a beat
 *  longer than 1.7 s (Repp's 1.8 s synchronisation limit). */
export const SLOW_FLOOR: readonly { from: number; bpm: number; ballad?: number }[] = [
  { from: 3, bpm: 60 },
  { from: 4, bpm: 50 },
  { from: 6, bpm: 40 },
  { from: 7, bpm: 40, ballad: 36 },
];
export const SLOW_MAX_IBI = 1.7;
/** The slow grid (Maelzel steps between the start and the floor; ♩36 for ballads only). */
export const SLOW_GRID: readonly number[] = [72, 66, 60, 56, 50, 46, 40, 36];
export function slowFloor(wPulse: number, ballad = false): number | null {
  let row: (typeof SLOW_FLOOR)[number] | null = null;
  for (const r of SLOW_FLOOR) if (wPulse >= r.from) row = r;
  if (!row) return null;
  const b = ballad && row.ballad ? row.ballad : row.bpm;
  return Math.max(b, Math.ceil(60 / SLOW_MAX_IBI));
}
/** The next slow interval below the learner's slow best (a clean take opens the next one down), or null at the floor. */
export function slowNext(slowBest: number | null, wPulse: number, ballad = false): number | null {
  const floor = slowFloor(wPulse, ballad);
  if (floor === null) return null;
  const grid = SLOW_GRID.filter((b) => b >= floor);
  if (slowBest === null) return grid[0] ?? null;
  return grid.find((b) => b < slowBest) ?? null;
}
/** A slow take's own record id (VL §9.6: it writes nothing to any fast record). */
export const slowId = (id: string, bpm: number): string => `${id}:x-slow-${Math.round(bpm)}`;

/** Two gradients per take are allowed only with the gradient rule (re-exported for the selector). */
export { isGradient };
