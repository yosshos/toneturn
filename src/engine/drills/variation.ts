// The variation layer (owner 2026-12-06; SPEC-SPIRAL-PRACTICE §16, SPEC-KEY-SESSION §C): dynamics and the approach licks
// enter practice by themselves, as variation and challenge, on both axes (By key, By topic) — never only through a manual
// chip or a separate rung. ONE engine for both coaches (coach.ts calls it for the key session and the rotation alike):
//  - pickVariation decides, per visit of an item, whether the visit gets a variation take and which one;
//  - variationDrill builds it: the item through a dynamics lens (keyIndex withLens, its own item id `:lens-<lens>`) or the
//    matching approach lick into the same shape in the same key (k-keylick, its own items);
//  - varyFirst gives its first take's speed (tempoRule varyNps: min(0.85 × the straight speed, its re-entry speed)).
// A variation take is played on its own item: it never passes, cold-checks or lowers the ceiling of the plain item, and
// the straight ladder's bookkeeping (plateau, limit, pass log) never sees it. Pure.

import type { Drill, DrillSpec, ItemState } from './types';
import type { LevelDef } from './generate';
import { generate } from './generate';
import { keyLickFamily, type Lick, type Shape } from './keyLicks';
import { LENS_NAME, LENS_SHORT, LENSES, withLens, type Lens } from './keyIndex';
import { achieved, reachedBpm, startBpm, touched } from './achievement';
import { itemTargetBpm } from './plan';
import { notesPerBeat } from './analyze';
import { varyNps } from './tempoRule';
import { localDayOf } from '../localDay';
import type { T2 } from './coachPhrases';
import { axisDrill, axisOfVar, axisVarLong, axisVarMark, axisVarName, conById, conFits, conInputOk, sessionSlotOf, type AxisId, type AxisVar, type ConInputs } from './variationAxes';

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
 *  Either hand (2026-12-13): since the key session plays a hand-split speed stage on the owed hand (keyCoach handFirst,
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

/** The dynamics lenses a drill takes (withLens refuses chords, items with their own dynamics, cross-accents). */
export const lensesFor = (d: Drill): Lens[] => LENSES.filter((l) => l !== 'none' && withLens(d, l) !== d);

/**
 * A variation: a dynamics / touch lens, an approach lick, or another built axis of the table (variationAxes.ts: feel,
 * register, rhythm, the dominant colour). `plus`: parameter axes stacked on it in the same take (canon-approval §5: from
 * tier 4 two axes in one take, from tier 6 three).
 */
export type Variation = ({ kind: 'lens'; lens: Lens } | { kind: 'lick'; step: LickStep } | { kind: 'axis'; v: AxisVar }) & { plus?: AxisVar[] };
const mainMark = (v: Variation): string => (v.kind === 'lens' ? `lens:${v.lens}` : v.kind === 'lick' ? `lick:${v.step.level}:${v.step.n}` : axisVarMark(v.v));
/** A visit's mark in the item's memory: 'straight', 'lens:<lens>', 'lick:<level>:<n>', 'feel:swing', … ('+' joins stacked axes). */
export const varyMark = (v: Variation | null): string => (!v ? 'straight' : [mainMark(v), ...(v.plus ?? []).map(axisVarMark)].join('+'));
/** The table axis a variation varies along (variationAxes.ts). */
export const axisOf = (v: Variation): AxisId => (v.kind === 'lens' ? (v.lens === 'staccato' ? 'touch' : 'dynamics') : v.kind === 'lick' ? 'licks' : axisOfVar(v.v));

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
  had: { lens: number; lick: number; axis?: number };
  /** The session's seed (its start time). */
  seed: number;
  /** The lenses the item takes (lensesFor) and the next lick step that fits it (nextLickStep), if any. */
  lenses: Lens[];
  lick: LickStep | null;
  /** The other built axes the item takes (variationAxes axesFor). */
  axes?: AxisVar[];
  /** The learner's use of each axis over all keys (variationAxes axisUse): the least used comes first. */
  use?: Partial<Record<AxisId, number>>;
  /** B11 (owner 2026-12-13): the learner's measured success on each axis, 0..1 (variationAxes axisWeak): with the use,
   *  the weakest comes first (score = use ÷ the most used candidate's use + success; unknown success counts as 0). */
  weak?: Partial<Record<AxisId, number>>;
  /**
   * B11: the family's share rule. 'improv' (an improvisation stage take): no gap of plain takes, the first visit may be
   * varied, and from Level 3 (`level`) the draw is not random: two constrained visits in three (owner: practice mainly on
   * variety). Absent: the Drills rule (straight at least every 3rd visit, a random third straight, VARY_GAP).
   */
  share?: 'improv';
  /** The stage's level (improvisation): the constraints' parameters and the stack (2 from L4, 3 from L6). */
  level?: number;
  /** The session's last constraint combination (any item): never the same combination twice in a row. */
  prevCombo?: string;
  /** The session's constraint slots met so far (density, duty, a texture or interval rule): the first chances go to
   *  a slot the session has not met yet (the per-session sweep: one of each where the level opens it). */
  hadSlots?: Partial<Record<'density' | 'duty' | 'shape', number>>;
  /** The item's tier: from 4 a second parameter axis stacks on the take, from 6 a third (canon-approval §5). */
  tier?: number;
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
 * - after that a draw from (straight, a lens, the lick), seeded by the item, the visit and the session.
 */
/** A combination's key: the same constraints in any order are the same combination. */
export const comboKey = (mark: string): string => mark.split('+').sort().join('+');

/** The selector's order (B11): the least practised and the weakest axis first — use ÷ the most used candidate's use, plus
 *  the measured success (unknown: 0). Without success evidence this is the least-used order of before. */
function axisScore(ctx: Pick<VaryCtx, 'use' | 'weak'>, axes: AxisId[]): (a: AxisId) => number {
  const top = Math.max(1, ...axes.map((a) => ctx.use?.[a] ?? 0));
  return (a) => (ctx.use?.[a] ?? 0) / top + (ctx.weak?.[a] ?? 0);
}

/**
 * B11: an improvisation round's constraints — a main constraint and, from L4, one more (two from L6) that fit with it
 * (variationAxes conFits), each by the selector's order, a slot the session has not met first; never the same
 * combination as the session's last round or this item's last visit. Null when no combination is new.
 */
function pickConstraints(ctx: VaryCtx, cons: Extract<AxisVar, { kind: 'con' }>[], h: number, prevMark: string): Variation | null {
  const axes = [...new Set(cons.map(axisOfVar))];
  const score = axisScore(ctx, axes);
  const fresh = (v: Extract<AxisVar, { kind: 'con' }>) => {
    const s = sessionSlotOf(conById(v.id));
    return s !== null && !(ctx.hadSlots?.[s] ?? 0);
  };
  // the order: an unmet session slot first, then the score, ties by the draw (stable per item, visit and session)
  const tie = (v: AxisVar) => varyHash(`${axisVarMark(v)}|${h}`);
  const ordered = [...cons].sort((a, b) => Number(fresh(b)) - Number(fresh(a)) || score(axisOfVar(a)) - score(axisOfVar(b)) || tie(a) - tie(b));
  const room = (ctx.level ?? 0) >= 6 ? 2 : (ctx.level ?? 0) >= 4 ? 1 : 0;
  const avoid = new Set([ctx.prevCombo, prevMark].filter((x): x is string => !!x && x !== 'straight').map(comboKey));
  for (const main of ordered) {
    const chosen = [main];
    for (const c of ordered) {
      if (chosen.length > room) break;
      if (chosen.some((x) => x.id === c.id || !conFits(conById(x.id), conById(c.id)))) continue;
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
    return pickConstraints(ctx, cons, h0, lastCon);
  }
  const lenses = ctx.lenses.filter((l) => `lens:${l}` !== prevMain);
  const lick: Variation | null = ctx.lick && !prevMain.startsWith(`lick:${ctx.lick.level}:${ctx.lick.n}`) ? { kind: 'lick', step: ctx.lick } : null;
  const h = varyHash(`${ctx.itemId}|${n}|${ctx.seed}`);
  const lens = (): Variation | null => (lenses.length ? { kind: 'lens', lens: lenses[h % lenses.length] } : null);
  if (lick && ctx.had.lick === 0) return lick;
  if (lenses.length && ctx.had.lens === 0) return lens();
  // one candidate per axis of the table (variationAxes.ts), never the previous visit's
  const dyn = lenses.filter((l) => l !== 'staccato');
  const cands: Variation[] = [];
  if (dyn.length) cands.push({ kind: 'lens', lens: dyn[h % dyn.length] });
  if (lenses.includes('staccato')) cands.push({ kind: 'lens', lens: 'staccato' });
  if (lick) cands.push(lick);
  for (const a of ctx.axes ?? []) if (axisVarMark(a) !== prevMain) cands.push({ kind: 'axis', v: a });
  if (!cands.length) return null;
  // two varied visits in three (the straight one keeps the plain item fresh)
  if ((h >>> 8) % 3 === 0) return null;
  // the axis this learner used least (over every key) and did worst on (B11: measured success), ties by the draw
  const sc = axisScore(ctx, [...new Set(cands.map(axisOf))]);
  const use = (v: Variation) => sc(axisOf(v));
  const least = Math.min(...cands.map(use));
  const tied = cands.filter((v) => Math.abs(use(v) - least) < 1e-9);
  // the draw picks an axis first, then one of its candidates (the hand split offers several splits: one axis)
  const tiedAxes = [...new Set(tied.map(axisOf))];
  const axis = tiedAxes[(h >>> 12) % tiedAxes.length];
  const pool = tied.filter((v) => axisOf(v) === axis);
  const pick: Variation = pool.length === 1 ? pool[0] : pool[(h >>> 16) % pool.length];
  // from tier 4 a second parameter axis stacks on a lens / feel / register take, from tier 6 a third
  const room = (ctx.tier ?? 0) >= 6 ? 2 : (ctx.tier ?? 0) >= 4 ? 1 : 0;
  if (room && (pick.kind === 'lens' || (pick.kind === 'axis' && (pick.v.kind === 'feel' || pick.v.kind === 'reg')))) {
    const plus = (ctx.axes ?? [])
      .filter((a) => (a.kind === 'feel' || a.kind === 'reg') && !(pick.kind === 'axis' && a.kind === pick.v.kind))
      .sort((a, b) => (ctx.use?.[axisOfVar(a)] ?? 0) - (ctx.use?.[axisOfVar(b)] ?? 0))
      .slice(0, room);
    if (plus.length) return { ...pick, plus };
  }
  return pick;
}

// ───────────────────────────── SPEC-VARIATION-STEPS §2.3: the step-down's axis (the way down) ─────────────────────────────

/** One axis of a combination: its id and its mark (the main axis first, then `plus` in the order added). */
export interface ComboAxis {
  axis: AxisId;
  mark: string;
  /** 0 = the main axis, 1.. = stacked (`plus`) in the order added. */
  order: number;
}
export const comboAxes = (v: Variation): ComboAxis[] => [{ axis: axisOf(v), mark: mainMark(v), order: 0 }, ...(v.plus ?? []).map((p, i) => ({ axis: axisOfVar(p), mark: axisVarMark(p), order: i + 1 }))];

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
}
/** The step-down's pick: the axis with the lowest measured success comes off; ties (and axes with no per-axis measure)
 *  break by the axis added last, then the lower axisWeak, then the hash draw. `rest`: the easier combination (null =
 *  the plain item); `measured`: the share it was picked on (null: picked by the tie). Pure. */
export function pickStepDown(o: StepDownIn): { off: ComboAxis; rest: Variation | null; measured: number | null } {
  const axes = comboAxes(o.v);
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
  if (v.kind === 'lens') {
    const x = withLens(plain, v.lens);
    d = x === plain ? null : x;
  } else if (v.kind === 'axis') d = axisDrill(plain, v.v);
  else return lickDrill(plain, v.step, visit % 2 ? 'down' : 'up', Math.floor(visit / 2)) ?? null;
  // stacked parameter axes, one after the other (each its own suffix: the item stays apart)
  for (const p of v.plus ?? []) d = d ? axisDrill(d, p) : null;
  return d ? { drill: d, level, spec } : null;
}

/** The variation's first speed (nps): min(VARY_SHARE × the straight take's, its re-entry speed — the item's own start rule
 *  once it was played anywhere; a lick never played starts from its own start, a lens never played from the straight). */
export function varyFirst(vd: Drill, v: Variation, straightNps: number, items: Record<string, ItemState>): number {
  const a = achieved(items, vd);
  const npb = Math.max(0.25, notesPerBeat(vd));
  const played = reachedBpm(a) > 0 || a.otherLast > 0 || touched(items[vd.itemId]);
  const re = v.kind === 'lick' || played ? (startBpm(items, vd, itemTargetBpm(vd)) * npb) / 60 : undefined;
  return varyNps(straightNps, re);
}

/** The variation's chip on the stage strip and its coach phrase. */
const joinT = (xs: T2[], sep: string): T2 => ({ en: xs.map((x) => x.en).join(sep), he: xs.map((x) => x.he).join(sep) });
export function varyName(v: Variation, level?: number): T2 {
  const main = v.kind === 'lens' ? LENS_SHORT[v.lens] : v.kind === 'axis' ? axisVarName(v.v, level) : { en: `Lick ${v.step.n}`, he: `ליק ${v.step.n}` };
  return joinT([main, ...(v.plus ?? []).map((p) => axisVarName(p, level))], ' + ');
}
export const varyLong = (v: Variation, level?: number): T2 => {
  const main = v.kind === 'lens' ? LENS_NAME[v.lens] : v.kind === 'axis' ? axisVarLong(v.v, level) : { en: `approach lick ${v.step.n}`, he: `ליק גישה ${v.step.n}` };
  // (B11: a round's constraints are a list; Hebrew joins them with a comma too)
  return joinT([main, ...(v.plus ?? []).map((p) => axisVarLong(p, level))], ', ');
};

/** The coach phrase id that announces a variation (coachPhrases PHRASES). */
export function varyPhrase(v: Variation): 'varyCresc' | 'varyAccent' | 'varyP' | 'varyF' | 'varyStacc' | 'varyLick1' | 'varyLick2' | 'varyLick3' | 'varyFeel' | 'varyReg' | 'varyRhy' | 'varyColour' | 'varySplit' | 'varyCon' {
  if (v.kind === 'axis') return ({ feel: 'varyFeel', reg: 'varyReg', rhy: 'varyRhy', colour: 'varyColour', split: 'varySplit', con: 'varyCon' } as const)[v.v.kind];
  if (v.kind === 'lick') return v.step.n === 1 ? 'varyLick1' : v.step.n === 2 ? 'varyLick2' : 'varyLick3';
  return ({ cresc: 'varyCresc', accent4: 'varyAccent', 'even-p': 'varyP', 'even-f': 'varyF', staccato: 'varyStacc', none: 'varyCresc' } as const)[v.lens];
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
  had: { lens: number; lick: number; axis?: number };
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
}

export interface VaryPending {
  /** The plain item it varies, and the variation (its mark). */
  item: string;
  mark: string;
  kind: 'lens' | 'lick' | 'axis';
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
  /** Takes of it played (a miss gets one retry, a notch slower). */
  tries: number;
}

export const varyMemory = (m: VaryMemory | undefined): VaryMemory => ({ ...(m ?? {}), items: { ...(m?.items ?? {}) }, had: { ...(m?.had ?? { lens: 0, lick: 0 }) } });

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

/** Acquired (§16.1, SPIRAL D1): a clean take on an earlier day, or 2 clean pulsed takes this session. */
export function varyAcquired(st: ItemState | undefined, sessionClean: number, now: number): boolean {
  if (sessionClean >= 2) return true;
  const today = localDayOf(now);
  return !!st?.history?.some((h) => !h.kind && localDayOf(h.at) < today);
}
