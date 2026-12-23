// SPEC-CONTENT-PREREQ v0.4 §B (owner 2026-12-21): the improvisation level test's probe. The level test runs on the one
// engine (levelTest/run.ts, scope { kind: 'area', areas: ['improv'] }); this file is the registry side of an improvisation
// probe, nothing more:
//   • the probe at level L of `lines` is the plain stage at L (the engine's least practised step) under ONE rule card whose
//     `from` = L that one take can score (min ≤ PROBE_RULE_MIN_MAX), through the stage's own filters (constraintsFor) and
//     the input (conInputOk); least practised first (rankAxes); a level with none: the highest `from` < L not asked yet;
//   • `vocabulary`: the stage's lick duty draws on the library licks at or below L (a probe is a take, not a pick);
//   • the take is the one stage take (stageGen, analyze, stageMeasure): its verdict is the outcome, the rule's own
//     measure is logged beside it and, while TEST_RULE_GATES is false (the constraint shadow until the 2027-01-08 review),
//     never moves the bracket;
//   • timing: free when the stage has a free stage (hasRubato) and it is the unit's first probe, else the probe tempo of
//     the stage's target (tempo/start.ts testProbeBpm); the borderline confirmation one step up (testConfirmBpm), never more.
// No second grader, no second learned path: the rule set is CONSTRAINTS, the drill is pickedRulesDrill's, the licks'
// levels are known.ts lickTierOf. Pure.

import { constraintsFor, pickedRulesDrill, plainStageDrill, type ConId, type ConInputs, type Constraint } from '../drills/variationAxes';
import { rankAxes } from '../variation/rank';
import { hashOf } from '../levelTest/probe';
import type { Outcome } from '../levelTest/types';
import { withLickPool } from './stageGen';
import { withTodayLick, type TodayOpts } from './todayLick';
import { LICKS } from '../licks';
import { lickTierOf } from '../known';
import { hasRubato } from '../drills/rubato';
import { itemTargetBpm } from '../drills/plan';
import { testConfirmBpm, testProbeBpm } from '../tempo/start';
import type { Drill, TakeMetrics } from '../drills/types';

/** §5 (guess): a probe take of one chorus reliably holds this many items of a card; a rule needing more is never the probe's
 *  (calibrate on the shadow log: the share of probe rules left unscored, target < 10%). */
export const PROBE_RULE_MIN_MAX = 4;
/** §5: the constraint shadow (variationAxes: "in shadow … the constraint never changes a verdict") until the 2027-01-08
 *  review. true = a probe is clean only when its rule was met too (one constant, the owner's decision after the review). */
export const TEST_RULE_GATES = false;

/** An improvisation stage take (its stage goal), the only drill this file plans a probe for. */
export const isStageProbe = (d: Drill | null | undefined): boolean => !!d?.goal.stage;

/** What the probe's rule may need from the learner and the input (the rule picker's own options, ConInputs). */
export interface ProbeRuleOpts {
  inputs: ConInputs;
  /** The lick duty has a pool (a vocabulary probe always does: the library licks up to its level). */
  licks: boolean;
  /** The rules this test already asked. */
  asked: readonly string[];
  /** The learner's takes of a rule (its `:con-<id>` items): the least practised first. */
  takesOf: (id: ConId) => number;
  seed: string;
}

/** The rules one probe take can score on this stage (§B.2): open by the stage's own filters at its level, a scorable `min`. */
function probeRules(d: Drill, o: ProbeRuleOpts): Constraint[] {
  const p = plainStageDrill(d);
  const g = p.goal.stage;
  if (!g) return [];
  const harris = p.goal.improv?.cards.includes('harris') ?? false;
  // a probe is a take, not a pick: the stage counts as acquired (the texture rules of its level are fair to ask)
  return constraintsFor(g, { harris, licks: o.licks, acquired: true, ...o.inputs, bpm: o.inputs.bpm ?? p.startBpm }).filter((c) => (c.min ?? 0) <= PROBE_RULE_MIN_MAX);
}

/**
 * §B.2: the probe's one rule on a stage take at its level L: a rule whose `from` = L, least practised first (ties by the
 * test's seed); at a level with none, the highest `from` below L not asked in this test; else none (the plain stage).
 */
export function probeRuleOf(d: Drill, o: ProbeRuleOpts): ConId | null {
  const g = plainStageDrill(d).goal.stage;
  if (!g) return null;
  const L = g.level;
  const open = probeRules(d, o);
  const rank = (cs: readonly Constraint[]): ConId | null => {
    if (!cs.length) return null;
    const use = Object.fromEntries(cs.map((c) => [c.id, o.takesOf(c.id)]));
    const r = rankAxes(cs, { use, weak: Object.fromEntries(cs.map((c) => [c.id, 0])) }, { axisOf: (c) => c.id, markOf: (c) => c.id, avoid: [...o.asked], avoidMode: 'last', tie: (c) => hashOf(o.seed, c.id) });
    return (r[0]?.c.id as ConId | undefined) ?? null;
  };
  const atL = open.filter((c) => c.from === L);
  if (atL.length) return rank(atL);
  const below = open.filter((c) => c.from < L && !o.asked.includes(c.id));
  if (!below.length) return null;
  const top = Math.max(...below.map((c) => c.from));
  return rank(below.filter((c) => c.from === top));
}

/** §B.2 vocabulary: the library licks a probe at level L may draw on — at or below L by known.ts lickTierOf, the book's own
 *  level while LICK_LEVEL_TIER is empty (the interim listing level of lickChoices) — with the learner's own pool. */
export function probeLickIds(level: number, own: readonly string[] = []): string[] {
  const lib = LICKS.filter((x) => !x.own && !x.cell && (lickTierOf(x.id) ?? x.level) <= level).map((x) => x.id);
  return [...new Set([...own, ...lib])];
}

/**
 * The probe's drill: the plain stage under its one rule (pickedRulesDrill: the one gate, open and fitting), the lick pool,
 * and its tempo — free on the unit's first probe when the stage has a free stage, else the probe tempo of its target;
 * `up` (the borderline confirmation) one tempo step above that, never more.
 */
export function stageProbeDrill(d0: Drill, o: { rule: ConId | null; first: boolean; up: boolean; licks: readonly string[]; inputs?: ConInputs; /** Today's lick (improv/todayLick.ts): the learner's book and the session's memory. */ today?: TodayOpts }): Drill {
  const ruled = o.rule ? pickedRulesDrill(d0, [o.rule], { licks: o.licks.length > 0, acquired: true, ...(o.inputs ?? {}) }) : plainStageDrill(d0);
  const d = withTodayLick(withLickPool(ruled, o.licks), { own: o.licks, ...o.today });
  if (o.first && !o.up && hasRubato(d)) return { ...d, rubatoOnly: true, spec: { ...d.spec, tempo: d.startBpm, target: d.startBpm } };
  const target = itemTargetBpm(d);
  const probe = testProbeBpm(target);
  const bpm = o.up ? testConfirmBpm(probe, target) : probe;
  return { ...d, startBpm: bpm, spec: { ...d.spec, tempo: bpm } };
}

/** The probe rule's own measure on the take (stageMeasure's constraint result): true met, false missed, undefined = not
 *  scored (fewer items than its `min`: neither met nor missed, never logged as evidence). */
export function probeRuleMet(m: Pick<TakeMetrics, 'stage'>, id: string): boolean | undefined {
  const r = m.stage?.constraints?.find((c) => c.id === id);
  if (!r || r.unscored) return undefined;
  return r.kept;
}

/** The probe's outcome for the bracket: the stage take's own (frozen stage pass); with TEST_RULE_GATES a missed rule makes a
 *  clean take "almost" (clean only when both pass). */
export function probeOutcome(o: Outcome, ruleMet: boolean | undefined, gates: boolean = TEST_RULE_GATES): Outcome {
  if (!gates || ruleMet !== false) return o;
  return o === 'clean' || o === 'near' ? 'almost' : o;
}
