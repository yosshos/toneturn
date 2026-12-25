// The variation layer (owner 2026-12-06; SPEC-SPIRAL-PRACTICE §16, SPEC-KEY-SESSION §C): dynamics and the approach licks
// enter practice by themselves, as variation and challenge, on both axes (By key, By topic) — never only through a manual
// chip or a separate rung. ONE engine for both coaches (coach.ts calls it for the key session and the rotation alike):
//  - pickVariation decides, per visit of an item, whether the visit gets a variation take and which one;
//  - variationDrill builds it: the item with a combination of expression and time axes (expr.ts withExpr, its own item
//    id `:x-<axis>-<value>…`, SPEC-VARIATIONS v2), the matching approach lick into the same shape in the same key
//    (k-keylick, its own items), or an organisation axis of variationAxes.ts;
//  - its first take's speed: an expression combination from the load model (load.ts comboStart, coach.ts); a lick or an
//    organisation axis by varyFirst (tempoRule varyNps: min(0.85 × the straight speed, its re-entry speed)).
// A variation take is played on its own item: it never passes, cold-checks or lowers the ceiling of the plain item, and
// the straight ladder's bookkeeping (plateau, limit, pass log) never sees it. Pure.

import type { Drill, DrillSpec, ItemState } from './types';
import type { LevelDef } from './generate';
import { generate } from './generate';
import { weakestAxis, type AxisVerdict } from './axisGrade';
import { keyFacet } from './keyFacet';
import { keyLickFamily, type Lick, type Shape } from './keyLicks';
import { AXIS_INFO, exprLabel, exprMark, fits, gradientsOk, materialOf, parseExpr, SWING_BPM, withExpr, type ExprCombo, type ExprMaterial, type ExprValue } from './expr';
import { GAMMA_PRIOR, kCap, RHO_FLOOR, RHO_PRIOR } from './load';
import type { PianoSubId } from '../subAreas';
import { achieved, reachedBpm, touched } from './achievement';
import { startBpm } from '../tempo/firstTempo';
import { itemTargetBpm } from './plan';
import { notesPerBeat } from './analyze';
import { varyNps } from '../tempo/step';
import { isCold } from '../measureSession';
import type { T2 } from './coachPhrases';
import type { StepOpen } from '../challenge';
import { drawBest, rankAxes } from '../variation/rank';
import { axisDrill, axisOfVar, exprAxisId, axisVarLong, axisVarMark, axisVarName, conById, conFits, conInputOk, sessionSlotOf, type AxisId, type AxisVar, type ConInputs } from './variationAxes';

/** One approach-lick step for a shape: the k-keylick level and the lick kinds of that step (lick 2 has two orders). */
export interface LickStep {
  level: string;
  n: 1 | 2 | 3;
  licks: Lick[];
}
const L = (level: number, n: 1 | 2 | 3): LickStep => ({ level: `k-keylick-${level}`, n, licks: n === 1 ? ['1'] : n === 2 ? ['2ba', '2ab'] : ['3'] });

/** The k-sharm arpeggiated shapes a lick can lead into: broken 3rds, triads, 7th chords (keyLicks Shape). */
const SHAPE_OF_KIND: Record<string, Exclude<Shape, '1'>> = { 'hl-3b': '3', 'hl-ta': 't', 'hl-7a': '7' };
type ScaleRow = 'main' | 'aeol' | 'mode' | 'mel';
/** The k-sharm scale table's option → the lick catalogue's row: 0 major / 7 harmonic minor (k-keylick 1–12), 5 the Aeolian
 *  (16–18), 1–4 and 6 the modes from the root (19), 8 melodic minor (20); the Harris scales have no licks. */
const ROW_OF_OPTION: Record<number, ScaleRow> = { 0: 'main', 7: 'main', 5: 'aeol', 1: 'mode', 2: 'mode', 3: 'mode', 4: 'mode', 6: 'mode', 8: 'mel' };
/**
 * THE table: shape × scale row → the lick steps, lick 1 first, then 2, then 3 (keyLicks keyLickFamily's levels: 1–4 lick 1
 * into the degrees / 3rds / triads / 7ths, 5–8 lick 2, 9–12 lick 3; 16–18 Aeolian; 19 the modes, lick 1 into the 7ths;
 * 20 melodic minor, licks 1 and 2 into triads and 7ths).
 */
export const LICK_STEPS: Record<Exclude<Shape, '1'>, Partial<Record<ScaleRow, LickStep[]>>> = {
  '3': { main: [L(2, 1), L(6, 2), L(10, 3)], aeol: [L(16, 1)] },
  t: { main: [L(3, 1), L(7, 2), L(11, 3)], aeol: [L(16, 1), L(17, 2), L(18, 3)], mel: [L(20, 1), L(20, 2)] },
  '7': { main: [L(4, 1), L(8, 2), L(12, 3)], aeol: [L(16, 1), L(17, 2), L(18, 3)], mode: [L(19, 1)], mel: [L(20, 1), L(20, 2)] },
};

let LICK_FAM: ReturnType<typeof keyLickFamily> | null = null;
const lickLevel = (id: string): LevelDef | undefined => (LICK_FAM ??= keyLickFamily()).levels.find((l) => l.id === id);

/** The lick steps that fit a plain drill (a k-sharm arpeggiated 3rds / triads / 7ths item in one hand), else [].
 *  Either hand (2026-12-13): since the key session plays a hand-split speed stage on the owed hand (keyCoach handSpec,
 *  usually the left), a right-hand-only lick met the right hand's item on its first visit only (always straight), so the
 *  lick never entered; the catalogue has every lick in both hands, so the lick goes into the shape in the hand played. */
export function lickStepsFor(d: Pick<Drill, 'spec'>): LickStep[] {
  if (d.spec.family !== 'k-sharm' || (d.spec.hands !== 'R' && d.spec.hands !== 'L')) return [];
  const shape = SHAPE_OF_KIND[d.spec.kind];
  const row = ROW_OF_OPTION[(d.spec.option ?? 0) % 100];
  return (shape && row && LICK_STEPS[shape][row]) || [];
}

/** The lick drill of a step for the plain drill (same key, same scale, the same hand; `dir` up or down, `order` which
 *  of lick 2's orders), with its level; undefined when the catalogue has no such item. */
export function lickDrill(d: Pick<Drill, 'spec'>, step: LickStep, dir: 'up' | 'down', order = 0): { drill: Drill; level: LevelDef; spec: number } | undefined {
  const shape = SHAPE_OF_KIND[d.spec.kind];
  const level = lickLevel(step.level);
  if (!shape || !level) return undefined;
  const opt = (d.spec.option ?? 0) % 100;
  const lick = step.licks[order % step.licks.length];
  const k = level.specs.findIndex((sp) => sp.kind === `kl-${lick}-${shape}-${dir}` && ((sp.option ?? 0) % 100) === opt && sp.hands === (d.spec.hands === 'L' ? 'L' : 'R'));
  if (k < 0) return undefined;
  return { drill: generate({ ...(level.specs[k] as DrillSpec), key: d.spec.key }), level, spec: k };
}

/** The next lick step to learn on this drill: the first whose items (either direction) were never played clean; all
 *  clean → they rotate by the visit. */
export function nextLickStep(d: Pick<Drill, 'spec'>, items: Record<string, ItemState>, visit = 0): LickStep | null {
  const steps = lickStepsFor(d);
  if (!steps.length) return null;
  const clean = (st: LickStep) => st.licks.some((_, o) => (['up', 'down'] as const).some((dir) => (items[lickDrill(d, st, dir, o)?.drill.itemId ?? '']?.cleanBpm ?? 0) > 0));
  return steps.find((st) => !clean(st)) ?? steps[visit % steps.length];
}

/**
 * A variation: a combination of expression and time axes (expr.ts; SPEC-VARIATIONS v2 — its count capped by the load
 * model, load.ts), an approach lick, or an organisation axis of variationAxes.ts (register, rhythm, the dominant colour,
 * the hand split, an improvisation constraint; `plus`: the constraints stacked on a round).
 */
export type Variation = ({ kind: 'expr'; c: ExprCombo } | { kind: 'lick'; step: LickStep } | { kind: 'axis'; v: AxisVar }) & { plus?: AxisVar[] };
const mainMark = (v: Variation): string => (v.kind === 'expr' ? v.c.map(exprMark).sort().join('+') : v.kind === 'lick' ? `lick:${v.step.level}:${v.step.n}` : axisVarMark(v.v));
/** A visit's mark in the item's memory: 'straight', 'x:<axis>-<value>' (each axis of a combination, '+' joined),
 *  'lick:<level>:<n>', 'reg:up', … ('+' joins stacked axes). */
export const varyMark = (v: Variation | null): string => (!v ? 'straight' : [mainMark(v), ...(v.plus ?? []).map(axisVarMark)].join('+'));
/** The table axis a variation varies along (variationAxes.ts); a combination: its first value's. */
export const axisOf = (v: Variation): AxisId => (v.kind === 'expr' ? exprAxisId(v.c[0]) : v.kind === 'lick' ? 'licks' : axisOfVar(v.v));

/** The take a variation may follow (pickVariation's eligibility): the plain item's own main pulsed take. */
export interface VaryTakeInfo {
  kind: 'warmup' | 'review' | 'main' | 'lead';
  stage: unknown;
  warm?: boolean;
  loose?: boolean;
  coldCheck?: boolean;
  challenge?: boolean;
  probe?: boolean;
  variation?: unknown;
  stageInfo?: { kind: 'coord' | 'speed'; closing?: boolean };
}

export interface VaryCtx {
  itemId: string;
  /** The item's visits this session before this one (varyMark of each). */
  hist: string[];
  /** Variations had this session (every item). */
  had: { expr: number; lick: number; axis?: number };
  /** The session's seed (its start time). */
  seed: number;
  /** The expression values open to this learner on the item (expr.ts exprCandidates) and the next lick step that fits
   *  it (nextLickStep), if any. */
  expr: ExprValue[];
  lick: LickStep | null;
  /** The room for one more value in a combination (load.ts comboRoom: the count cap by the weakest credited area, the
   *  budget, one new value per take). Absent: one value per take. */
  exprRoom?: (S: ExprCombo, next: ExprValue) => boolean;
  /** The learner's working level per sub-area (the pair table's △ cells read the weaker of a pair's two credited
   *  sub-areas, VL §2) and the item's material. */
  exprWOf?: (sub: PianoSubId) => number;
  exprM?: ExprMaterial;
  /** The other built axes the item takes (variationAxes axesFor). */
  axes?: AxisVar[];
  /** The learner's use of each axis over all keys (variationAxes axisUse): the least used comes first. */
  use?: Partial<Record<AxisId, number>>;
  /** The level-gap term per axis (variationAxes axisGaps; variation/rank.ts): the share of the sub-area the axis credits,
   *  while it lags the learner's other areas. */
  gap?: Partial<Record<AxisId, number>>;
  /** B11 (owner 2026-12-13): the learner's measured success on each axis, 0..1 (variationAxes axisWeak): with the use,
   *  the weakest comes first (score = use ÷ the most used candidate's use + success; unknown success counts as 0). */
  weak?: Partial<Record<AxisId, number>>;
  /**
   * B11: the family's share rule. 'improv' (an improvisation stage take): no gap of plain takes, the first visit may be
   * varied, and from Level 3 (`level`) the draw is not random: two constrained visits in three (owner: practice mainly on
   * variety). Absent: the Drills rule (straight at least every 3rd visit, a random third straight, VARY_GAP).
   */
  share?: 'improv';
  /** The stage's level (improvisation): the constraints' parameters and the share rule (from L3 two in three). */
  level?: number;
  /** The learner's working level in Improvisation · lines (VL §4.1): the count cap of a round's constraints (the rule
   *  alone at L0–2, +1 from L3, +2 from L6) and their load. Absent: the stage's level stands in. */
  linesW?: number;
  /** The session's last constraint combination (any item): never the same combination twice in a row. */
  prevCombo?: string;
  /** The session's constraint slots met so far (density, duty, a texture or interval rule): the first chances go to
   *  a slot the session has not met yet (the per-session sweep: one of each where the level opens it). */
  hadSlots?: Partial<Record<'density' | 'duty' | 'shape', number>>;
  /** The take just played (its kind, stage, flags). */
  take: VaryTakeInfo;
  /** The item is acquired: played clean on an earlier day, or 2 clean pulsed takes this session. */
  acquired: boolean;
  /** The layer off: the settings toggle, a teacher's "!" (exact), the closing visit, hands apart, the placement probe. */
  off?: boolean;
  /** Plain takes since the last variation take of the session (undefined: none yet). */
  since?: number;
  /** SPEC-VARIATION-STEPS §13: the take's input and the session's time-feel state (`midi`, `velCal`, `tf`, `tfHad`,
   *  `bpm`): velocity and time-feel constraints are drawn only when they hold (variationAxes conInputOk, the one rule
   *  constraintsFor applies too). Absent: never drawn. */
  inputs?: ConInputs;
  /** The variation item itself through the offer gate (P1, VARIATION-AUDIT): not only its base item. The pick that is not
   *  offered is dropped and the next candidate drawn. Absent: every candidate is offered. */
  offered?: (v: Variation) => boolean;
}

/** Plain takes between two variation takes (a variation varies the practice, it never takes it over). */
export const VARY_GAP = 4;

/** A small stable hash (FNV-1a) of a string: the deterministic draw. */
export function varyHash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** May a variation follow this take at all (SPEC-SPIRAL-PRACTICE §16.1)? A main pulsed take of an acquired item on its speed
 *  stage — never a coordination stage, free time, a probe, a cold check, a warm-up, a challenge, a lead-in, the closing. */
export function varyEligible(ctx: Pick<VaryCtx, 'take' | 'acquired' | 'off'>): boolean {
  const t = ctx.take;
  return !ctx.off && ctx.acquired && t.kind === 'main' && t.stage === null && !t.warm && !t.loose && !t.coldCheck && !t.challenge && !t.probe && !t.variation && t.stageInfo?.kind !== 'coord' && !t.stageInfo?.closing;
}

/**
 * The variation of this visit of an item, or null (straight). Rules (SPEC-SPIRAL-PRACTICE §16.3, owner 2026-12-06):
 * - only after an eligible take (varyEligible); the item's first visit of the session is straight; at least VARY_GAP
 *   plain takes between two variation takes;
 * - straight at least every 3rd visit (two varied visits in a row → straight), never the same variation twice in a row;
 * - the session meets the lick (where one fits) and dynamics at least once: the first chance goes to whichever it has
 *   not had yet (the lick first: it is the rarer fit);
 * - after that a draw from (straight, an expression combination, the lick, an organisation axis), seeded by the item, the visit and the session.
 */
/** A combination's key: the same constraints in any order are the same combination. */
export const comboKey = (mark: string): string => mark.split('+').sort().join('+');

/**
 * B11: an improvisation round's constraints — a main constraint and, from L4, one more (two from L6) that fit with it
 * (variationAxes conFits), each by the selector's order, a slot the session has not met first; never the same
 * combination as the session's last round or this item's last visit. Null when no combination is new.
 */
function pickConstraints(ctx: VaryCtx, cons: Extract<AxisVar, { kind: 'con' }>[], h: number, prevMark: string): Variation | null {
  const fresh = (v: Extract<AxisVar, { kind: 'con' }>) => {
    const s = sessionSlotOf(conById(v.id));
    return s !== null && !(ctx.hadSlots?.[s] ?? 0);
  };
  // the order (the one ranker, variation/rank.ts): an unmet session slot first, then the score, ties by the draw (stable
  // per item, visit and session)
  const ordered = rankAxes(cons, ctx, { axisOf: axisOfVar, first: fresh, tie: (v) => varyHash(`${axisVarMark(v)}|${h}`) }).map((r) => r.c);
  // VL §4.1 / §18.7 C8: the stack by the learner's Improvisation · lines level (K's improvisation column), within the
  // load budget (each rule's gap prior from its opening level, plus the interaction cost) — never the stage's level
  const wl = ctx.linesW ?? ctx.level ?? 0;
  const room = kCap(wl, true) - 1;
  const fitsBudget = (cs: Extract<AxisVar, { kind: 'con' }>[]) => cs.reduce((a, c) => a - Math.log(RHO_PRIOR[Math.max(0, Math.min(3, wl - conById(c.id).from))]), 0) + (cs.length - 1) * -Math.log(GAMMA_PRIOR) <= -Math.log(RHO_FLOOR) + 1e-9;
  const avoid = new Set([ctx.prevCombo, prevMark].filter((x): x is string => !!x && x !== 'straight').map(comboKey));
  for (const main of ordered) {
    const chosen = [main];
    for (const c of ordered) {
      if (chosen.length > room) break;
      if (chosen.some((x) => x.id === c.id || !conFits(conById(x.id), conById(c.id)))) continue;
      if (!fitsBudget([...chosen, c])) continue;
      chosen.push(c);
    }
    // a stack already used: drop the last added until the combination is new (the main alone at the least)
    while (chosen.length) {
      const v: Variation = { kind: 'axis', v: chosen[0], ...(chosen.length > 1 ? { plus: chosen.slice(1) } : {}) };
      if (!avoid.has(comboKey(varyMark(v)))) return v;
      if (chosen.length === 1) break;
      chosen.pop();
    }
  }
  return null;
}

export function pickVariation(ctx: VaryCtx): Variation | null {
  if (!varyEligible(ctx)) return null;
  const n = ctx.hist.length;
  const improv = ctx.share === 'improv';
  // an improvisation round: no plain-take gap; from L3 the first visit may be constrained too
  if ((n === 0 && !(improv && (ctx.level ?? 0) >= 3)) || (!improv && ctx.since !== undefined && ctx.since < VARY_GAP)) return null;
  const prev = n ? ctx.hist[n - 1] : 'straight';
  if (n >= 2 && prev !== 'straight' && ctx.hist[n - 2] !== 'straight') return null;
  const prevMain = prev.split('+')[0];
  const h0 = varyHash(`${ctx.itemId}|${n}|${ctx.seed}`);
  const cons = (ctx.axes ?? []).filter((a): a is Extract<AxisVar, { kind: 'con' }> => a.kind === 'con' && conInputOk(conById(a.id), ctx.inputs ?? {}));
  if (cons.length || (ctx.axes ?? []).some((a) => a.kind === 'con')) {
    if (!cons.length) return null;
    // below L3 the Drills share (a random third straight); from L3 two constrained visits in three (the run rule above)
    if (!(improv && (ctx.level ?? 0) >= 3) && (h0 >>> 8) % 3 === 0) return null;
    const lastCon = [...ctx.hist].reverse().find((x) => x.startsWith('con:')) ?? '';
    // the round through the offer gate: a constraint whose round is not offered is dropped, the next ranked tried
    let left = cons;
    while (left.length) {
      const v = pickConstraints(ctx, left, h0, lastCon);
      if (!v) return null;
      if (!ctx.offered || ctx.offered(v)) return v;
      const out = v.kind === 'axis' && v.v.kind === 'con' ? v.v.id : null;
      if (out === null) return null;
      left = left.filter((a) => a.id !== out);
    }
    return null;
  }
  const lick: Variation | null = ctx.lick && !prevMain.startsWith(`lick:${ctx.lick.level}:${ctx.lick.n}`) ? { kind: 'lick', step: ctx.lick } : null;
  const h = varyHash(`${ctx.itemId}|${n}|${ctx.seed}`);
  // the expression values: never the previous visit's combination's first value again
  const prevX = new Set(prev.split('+').filter((x) => x.startsWith('x:')));
  const xs = ctx.expr.filter((v) => !prevX.has(exprMark(v)));
  const one = (v: ExprValue): Variation => ({ kind: 'expr', c: [v] });
  const offered = (v: Variation): boolean => !ctx.offered || ctx.offered(v);
  if (lick && ctx.had.lick === 0 && offered(lick)) return lick;
  if (xs.length && ctx.had.expr === 0) {
    const first = stack(ctx, { kind: 'expr', c: [xs[h % xs.length]] }, xs, h);
    if (offered(first)) return first;
  }
  // one candidate per selector axis (dynamics, touch, time, …), never the previous visit's
  const cands: Variation[] = [];
  const byAxis = new Map<AxisId, ExprValue[]>();
  for (const v of xs) byAxis.set(exprAxisId(v), [...(byAxis.get(exprAxisId(v)) ?? []), v]);
  for (const vs of byAxis.values()) cands.push(one(vs[h % vs.length]));
  if (lick) cands.push(lick);
  for (const a of ctx.axes ?? []) if (a.kind !== 'rte' && axisVarMark(a) !== prevMain) cands.push({ kind: 'axis', v: a });
  // the voicing routes (and their start voicings) are ONE selector axis: one route a visit, rotated by the draw
  const rts = (ctx.axes ?? []).filter((a) => a.kind === 'rte' && axisVarMark(a) !== prevMain);
  if (rts.length) cands.push({ kind: 'axis', v: rts[(h >>> 4) % rts.length] });
  if (!cands.length) return null;
  // two varied visits in three (the straight one keeps the plain item fresh)
  if ((h >>> 8) % 3 === 0) return null;
  // the axis this learner used least (over every key) and did worst on (B11: measured success), ties by the draw — the one
  // ranker (variation/rank.ts); a pick the offer gate does not offer is dropped, the next drawn
  let left = cands;
  while (left.length) {
    const pick = drawBest(rankAxes(left, ctx, { axisOf }), h);
    if (!pick) return null;
    const out: Variation = pick.kind === 'expr' ? stack(ctx, pick, xs, h) : pick;
    if (offered(out)) return out;
    left = left.filter((v) => v !== pick);
  }
  return null;
}

/**
 * The combination (SPEC-VARIATION-LOAD §5): more values join the picked one while the load model has room (the count
 * cap by the weakest credited area, the budget, one new value per take), each fitting every value already in (the pair
 * matrix, VAR §3.3) with at most one gradient on the material; the least used and weakest first, ties by the draw.
 */
function stack(ctx: VaryCtx, pick: Extract<Variation, { kind: 'expr' }>, xs: ExprValue[], h: number): Variation {
  if (!ctx.exprRoom) return pick;
  const order = rankAxes(xs.filter((v) => !pick.c.some((p) => p.axis === v.axis)), ctx, { axisOf: exprAxisId, scope: [...new Set(xs.map(exprAxisId))], tie: (v) => varyHash(`${exprMark(v)}|${h}`) }).map((r) => r.c);
  const c = [...pick.c];
  for (const v of order) {
    const W = (x: ExprValue) => ctx.exprWOf?.(AXIS_INFO[x.axis].sub) ?? 0;
    if (c.some((x) => x.axis === v.axis || !fits(x, v, Math.min(W(x), W(v)), ctx.exprM))) continue;
    if (ctx.exprM && !gradientsOk([...c, v], ctx.exprM)) continue;
    if (!ctx.exprRoom(c, v)) continue;
    c.push(v);
  }
  return { kind: 'expr', c };
}

/**
 * Owner 2026-12-24: the first swing a player meets is the triplet's, as the band and the app's own licks swing. The values open together
 * and one was drawn by chance, so a light swing (aim 55-65 %) could come first and call exact triplets too heavy. The other swings wait
 * until a triplet one was played, on any item; where the triplet is not offered (above its fastest tempo, SWING_BPM) they come as before.
 */
export function swingFirst(xs: ExprValue[], items: Readonly<Record<string, ItemState>>): ExprValue[] {
  if (!xs.some(isTriplet) || !xs.some((v) => v.axis === 'swing' && !isTriplet(v))) return xs;
  if (metTriplet(items)) return xs;
  return xs.filter((v) => v.axis !== 'swing' || isTriplet(v));
}
const isTriplet = (v: ExprValue): boolean => v.axis === 'swing' && v.value === 'triplet';
const metTriplet = (items: Readonly<Record<string, ItemState>>): boolean => Object.entries(items).some(([id, st]) => id.includes(':x-swing-') && touched(st) && parseExpr(id).some(isTriplet));
/**
 * The same for a fast exercise: its plain tempo is above the triplet's range, so the light swing is the one offered, but a variation starts
 * slower than the plain take, where the band swings in triplets. At a first tempo the triplet covers, the first swing met is the triplet's.
 */
export function firstSwingAt(v: Variation, bpm: number, items: Readonly<Record<string, ItemState>>): Variation {
  if (v.kind !== 'expr' || bpm > SWING_BPM.triplet[1] || !v.c.some((x) => x.axis === 'swing' && !isTriplet(x)) || metTriplet(items)) return v;
  return { ...v, c: v.c.map((x) => (x.axis === 'swing' ? { ...x, value: 'triplet' } : x)) };
}

const roleOf = (d: Drill): string | undefined => keyFacet(d)?.role;

// ───────────────────────────── SPEC-VARIATION-STEPS §2.3: the step-down's axis (the way down) ─────────────────────────────

/** One axis of a combination: its id and its mark (the main axis first, then `plus` in the order added). */
export interface ComboAxis {
  axis: AxisId;
  mark: string;
  /** 0 = the main axis, 1.. = stacked (`plus`) in the order added. */
  order: number;
}
export const comboAxes = (v: Variation): ComboAxis[] =>
  v.kind === 'expr'
    ? // an expression combination: each value its own axis, in the order stacked
      v.c.map((x, i) => ({ axis: exprAxisId(x), mark: exprMark(x), order: i }))
    : [{ axis: axisOf(v), mark: mainMark(v), order: 0 }, ...(v.plus ?? []).map((p, i) => ({ axis: axisOfVar(p), mark: axisVarMark(p), order: i + 1 }))];

/**
 * The seam for multi-axis grading (SPEC-LEVELS-BY-COMBINATION grades each axis of a take; built later): the measured
 * success of one axis of the combination, a 0–1 share of its target met, or null when this source has no measure. The
 * sources are read in order (§2.3 step 2): (a) this session's takes on this combination, (b) the combination's stored
 * marks (ItemState.con), (c) the learner's axisWeak share — the first with data wins.
 */
export type AxisMeasure = (a: ComboAxis) => number | null;
export interface StepDownIn {
  /** The hard combination. */
  v: Variation;
  /** (a) and (b), in that order: each a measure per axis (absent: no data). */
  sources?: AxisMeasure[];
  /** (c) the learner's axisWeak (VaryCtx.weak). */
  weak?: Partial<Record<AxisId, number>>;
  /** The tie's last draw (the session's seed and the item). */
  seed: string;
  /** An expression combination's last take: its axis verdicts (axisGrade.ts) and the combination item's record — the
   *  axis off is `weakestAxis` of them (SPEC-LEVELS-BY-COMBINATION §6A.5, the one rule for which axis is weakest). */
  take?: { axes?: readonly AxisVerdict[]; item?: ItemState };
}
/** The step-down's pick: the axis with the lowest measured success comes off; ties (and axes with no per-axis measure)
 *  break by the axis added last, then the lower axisWeak, then the hash draw. `rest`: the easier combination (null =
 *  the plain item); `measured`: the share it was picked on (null: picked by the tie). Pure. */
export function pickStepDown(o: StepDownIn): { off: ComboAxis; rest: Variation | null; measured: number | null } {
  const axes = comboAxes(o.v);
  if (o.v.kind === 'expr' && o.take?.axes?.length) {
    const w = weakestAxis(o.take);
    const a = w && axes.find((x) => x.mark === exprMark(w));
    if (a) {
      const vd = o.take.axes.find((x) => exprMark(x) === a.mark);
      return { off: a, rest: varyWithout(o.v, a), measured: vd ? (vd.ok ? 1 : Math.max(0, 1 - vd.sev)) : null };
    }
  }
  const measureOf = (a: ComboAxis): number | null => {
    for (const src of o.sources ?? []) {
      const x = src(a);
      if (x !== null && Number.isFinite(x)) return Math.max(0, Math.min(1, x));
    }
    return null;
  };
  const m = axes.map((a) => ({ a, x: measureOf(a), w: o.weak?.[a.axis] ?? Infinity, h: varyHash(`${a.mark}|${o.seed}`) }));
  const low = Math.min(...m.map((r) => r.x ?? Infinity));
  // the lowest measured (an axis with no measure is only a candidate when none is measured)
  const cands = Number.isFinite(low) ? m.filter((r) => r.x !== null && Math.abs(r.x - low) < 1e-9) : m;
  cands.sort((p, q) => q.a.order - p.a.order || p.w - q.w || p.h - q.h);
  const off = cands[0];
  return { off: off.a, rest: varyWithout(o.v, off.a), measured: off.x };
}
/** The combination without one of its axes (the main one off: the first stacked one leads); null = the plain item. */
export function varyWithout(v: Variation, a: ComboAxis): Variation | null {
  if (v.kind === 'expr') {
    const c = v.c.filter((x) => exprMark(x) !== a.mark);
    return c.length ? { kind: 'expr', c } : null;
  }
  const plus = v.plus ?? [];
  if (a.order > 0) {
    const rest = plus.filter((_, i) => i !== a.order - 1);
    const { plus: _p, ...main } = v;
    void _p;
    return rest.length ? ({ ...main, plus: rest } as Variation) : (main as Variation);
  }
  if (!plus.length) return null;
  return { kind: 'axis', v: plus[0], ...(plus.length > 1 ? { plus: plus.slice(1) } : {}) };
}

/** The variation's drill (its own item id), its level and spec index; null when it cannot be built here. */
export function variationDrill(plain: Drill, v: Variation, level: LevelDef, spec: number, visit: number): { drill: Drill; level: LevelDef; spec: number } | null {
  let d: Drill | null;
  if (v.kind === 'expr') d = withExpr(plain, v.c, materialOf(plain, roleOf(plain)));
  else if (v.kind === 'axis') d = axisDrill(plain, v.v);
  else return lickDrill(plain, v.step, visit % 2 ? 'down' : 'up', Math.floor(visit / 2)) ?? null;
  // stacked parameter axes, one after the other (each its own suffix: the item stays apart)
  for (const p of v.plus ?? []) d = d ? axisDrill(d, p) : null;
  return d ? { drill: d, level, spec } : null;
}

/** The variation's first speed (nps): min(VARY_SHARE × the straight take's, its re-entry speed — the item's own start rule
 *  once it was played anywhere; a lick never played starts from its own start, an organisation axis never played from the straight; an expression
 *  combination starts by the load model, load.ts comboStart). */
export function varyFirst(vd: Drill, v: Variation, straightNps: number, items: Record<string, ItemState>): number {
  const a = achieved(items, vd);
  const npb = Math.max(0.25, notesPerBeat(vd));
  const played = reachedBpm(a) > 0 || a.otherTop > 0 || touched(items[vd.itemId]);
  const re = v.kind === 'lick' || played ? (startBpm(items, vd, itemTargetBpm(vd)) * npb) / 60 : undefined;
  return varyNps(straightNps, re);
}

/** The variation's chip on the stage strip and its coach phrase. */
const joinT = (xs: T2[], sep: string): T2 => ({ en: xs.map((x) => x.en).join(sep), he: xs.map((x) => x.he).join(sep) });
export function varyName(v: Variation, level?: number): T2 {
  // a combination: the one-line label (each Latin term set apart where it is drawn)
  if (v.kind === 'expr') return exprLabel(v.c);
  const main = v.kind === 'axis' ? axisVarName(v.v, level) : { en: `Lick ${v.step.n}`, he: `ליק ${v.step.n}` };
  return joinT([main, ...(v.plus ?? []).map((p) => axisVarName(p, level))], ' + ');
}
export const varyLong = (v: Variation, level?: number): T2 => {
  if (v.kind === 'expr') return exprLabel(v.c);
  const main = v.kind === 'axis' ? axisVarLong(v.v, level) : { en: `approach lick ${v.step.n}`, he: `ליק גישה ${v.step.n}` };
  // (B11: a round's constraints are a list; Hebrew joins them with a comma too)
  return joinT([main, ...(v.plus ?? []).map((p) => axisVarLong(p, level))], ', ');
};

/** The coach phrase id that announces a variation (coachPhrases PHRASES). */
export function varyPhrase(v: Variation): 'varyCresc' | 'varyAccent' | 'varyP' | 'varyF' | 'varyStacc' | 'varyLick1' | 'varyLick2' | 'varyLick3' | 'varyFeel' | 'varyReg' | 'varyRhy' | 'varyColour' | 'varySplit' | 'varyCon' | 'varyRoute' {
  if (v.kind === 'axis') return ({ feel: 'varyFeel', reg: 'varyReg', rhy: 'varyRhy', colour: 'varyColour', split: 'varySplit', con: 'varyCon', rte: 'varyRoute' } as const)[v.v.kind];
  if (v.kind === 'lick') return v.step.n === 1 ? 'varyLick1' : v.step.n === 2 ? 'varyLick2' : 'varyLick3';
  // a combination: the phrase of its first value (the label names them all)
  const x = v.c[0];
  return x.axis === 'artic' || x.axis === 'artic-shape' ? 'varyStacc' : x.axis === 'accent' ? 'varyAccent' : x.axis === 'swing' ? 'varyFeel' : x.axis === 'loud' ? (x.value === 'f' || x.value === 'ff' ? 'varyF' : 'varyP') : 'varyCresc';
}

// ───────────────────────────── the session's memory (saved with the run) ─────────────────────────────

/** The variation layer's memory on the coach state (CoachState.vary), shared by both coaches. */
export interface VaryMemory {
  /** The layer is off for this run (the settings toggle, a teacher's "!"). */
  off?: boolean;
  /** The plain item of the last take (a take of another item opens a new visit). */
  last?: string;
  /** Per plain item: its visits' marks this session (the current one last), whether this visit was decided, its clean
   *  pulsed takes this session. */
  items: Record<string, { hist: string[]; dec: boolean; clean: number }>;
  had: { expr: number; lick: number; axis?: number };
  /** B11: the session's last constraint combination and the constraint slots met (pickVariation prevCombo, hadSlots). */
  lastCon?: string;
  slots?: Partial<Record<'density' | 'duty' | 'shape', number>>;
  /** The variation take to play next (built when armed; JSON). */
  pending?: VaryPending | null;
  /** Variation takes played (a trace for the tests and the summary); plain takes since the last one. */
  takes?: number;
  since?: number;
  /** (key session, SPEC-PRACTICE-LOOP I18) variation takes since the last plain take - the challenge's streak and slump
   *  read them; folded into the session's challenge memory by the next plain take (the straight ladder stays untouched). */
  chal?: { clean: boolean; rung?: string }[];
  /** Step-downs given per combination (its mark) this session: at most STEP_MAX (SPEC-VARIATION-STEPS §2.6). */
  steps?: Record<string, number>;
  /** The one practice run of a unit whose module keeps none of its own (no challenge memory). */
  run?: import('../challenge').PracticeRun;
}

export interface VaryPending {
  /** The plain item it varies, and the variation (its mark). */
  item: string;
  mark: string;
  kind: 'expr' | 'lick' | 'axis';
  name: T2;
  drill: Drill;
  level: LevelDef;
  spec: number;
  /** The item's own ♩ (what its ladder records), and (key session) how it is played: note value and ♩ on the marks. */
  bpm: number;
  play?: { per: number; bpm: number };
  nps: number;
  demo: boolean;
  stageInfo?: unknown;
  /** Takes of it played (a miss is played again a notch slower until the step-down is due). */
  tries: number;
  /** The combination, the plain drill it varies and the visit (SPEC-VARIATION-STEPS: the step-down drops one axis). */
  v?: Variation;
  plain?: Drill;
  visit?: number;
  /** A step-down's easier take: the open step-down, the full combination owed back (the take it left) and the axis off. */
  step?: { s: StepOpen; full: VaryPending; off: T2 };
  /** Rubato first (owner rule, memory rubato-then-tempo; a voicing route): the take's free-time stage while the item's own
   *  record asks for one (coach.ts coachStage, the stage technique items use); absent / null = timed. */
  stage?: 'free' | 'quarters' | null;
}

export const varyMemory = (m: VaryMemory | undefined): VaryMemory => {
  // a run saved before the expression axes counted its lens takes as `lens` (one migration, here)
  const h0 = (m?.had ?? { expr: 0, lick: 0 }) as VaryMemory['had'] & { lens?: number };
  const { lens, ...had } = h0;
  return { ...(m ?? {}), items: { ...(m?.items ?? {}) }, had: { ...had, expr: (had.expr ?? 0) + (lens ?? 0) } };
};

/**
 * Note a take of a plain item in the memory: a new visit when the item differs from the last take's (its mark starts as
 * straight), and its clean pulsed takes. Returns the new memory and the item's entry.
 */
export function varyNote(m0: VaryMemory | undefined, itemId: string, cleanPulsed: boolean): VaryMemory {
  const m = varyMemory(m0);
  const e0 = m.items[itemId];
  const fresh = m.last !== itemId || !e0;
  const e = e0 ? { ...e0, hist: [...e0.hist] } : { hist: [], dec: false, clean: 0 };
  if (fresh) {
    e.hist.push('straight');
    e.dec = false;
  }
  if (cleanPulsed) e.clean++;
  if (m.since !== undefined) m.since++;
  m.items[itemId] = e;
  m.last = itemId;
  return m;
}

/**
 * Acquired (§16.1, SPIRAL D1; owner 2026-12-09 sessions, not days; SPEC-CONTENT-PREREQ A.2): 2 clean pulsed takes this
 * session, or a clean take in an EARLIER SESSION — before the start of the session `now` falls in for this item (its takes
 * walked back while the gaps stay under COLD_GAP_H; a last take ≥ COLD_GAP_H ago makes `now` a new session).
 */
export function varyAcquired(st: ItemState | undefined, sessionClean: number, now: number): boolean {
  if (sessionClean >= 2) return true;
  if (!st?.history?.length) return false;
  const start = itemSessionStart(st, now);
  return st.history.some((h) => !h.kind && Date.parse(h.at) < start);
}
/** The start (ms) of the session `now` falls in for one item (measureSession.ts: a gap of ≥ COLD_GAP_H starts one). */
export function itemSessionStart(st: ItemState | undefined, now: number): number {
  const ts = [...(st?.takeLog ?? []).map((x) => x.at), ...(st?.history ?? []).map((h) => h.at), ...(st?.stageLog ?? []).map((x) => x.at), ...(st?.last ? [st.last] : [])]
    .map((x) => Date.parse(x))
    .filter((t) => Number.isFinite(t) && t <= now)
    .sort((a, b) => b - a);
  let cur = now;
  for (const t of ts) {
    if (!isCold(t, cur)) cur = Math.min(cur, t);
    else break;
  }
  return cur;
}
