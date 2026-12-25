// The level test run (docs/SPEC-LEVEL-TEST-ADAPTIVE.md v0.4 §2–§6): ONE engine for every course and scope. A scope
// (`openLevelTest`) filters the course's unit queue (topological over the hard edges, §2.2); each unit plays the
// guessing game (game.ts) on its least practised anchor (probe.ts); siblings are seeded (§4.4), an area is skipped once
// two units agree (§4.6), passive units are read from every other take (§3.6), a dependent unit is capped by what its
// prerequisites proved (§2.2), and sittings end after the unit in progress once 20 minutes are used (§5.4). The state
// is plain data (saved before every probe: a reload shows the same pending probe). The course's registry is passed in
// as data and lookups (`TestCtx`); nothing here names a course, an area, a level id, a family or a key. Pure.

import { bracketOf, firstAsked, isClean, newGame, nextMove, recordOutcome, skipConfirm, skipLevel, type UnitGame } from './game';
import { chooseProbe, hashOf, pickAnchor, shortestProbe, pickKey } from './probe';
import { fittingSteps, sideLevels } from './fit';
import { candidateOf, prereqUnits, unitOrder } from './order';
import { candidateModes, diagrammable, strongestMode, symbolReprobeMode, type Mode } from '../presentationMode';
import type { Outcome, Presentation, Scope, StepEdge, TestUnit, UseData } from './types';
import { drillXp } from '../drills/events';
import { probeAidVoids } from '../drills/takeAids';
import { justCap } from './result';
import type { TakeMetrics } from '../drills/types';

/** §5.4: a sitting ends after the unit in progress once this many minutes are used (owner-approved). */
export const TEST_SITTING_MIN = 20;
/** SPEC-LEVEL-TEST-ADAPTIVE §5.1: ≈ 2.5 takes of ≈ 45 s per unit. */
export const TAKES_PER_UNIT = 2.5;
export const TAKE_SEC = 45;
/**
 * The ONE estimate of how long a test is (first-run audit S3, 2026-12-19: the start choice said 3–6 minutes, the scope sheet
 * 41 and the first probe 20): the minutes of `totalSec` of testing and the sittings ("parts") they fill. Every line that says
 * a test's length (the start-choice line, the scope sheet, the resume card, the probe header) reads it.
 */
export function testEstimateOfSec(totalSec: number): { minutes: number; parts: number } {
  const minutes = Math.max(1, Math.round(totalSec / 60));
  return { minutes, parts: Math.max(1, Math.ceil(minutes / TEST_SITTING_MIN)) };
}
/** The estimate of `units` units at the registry's take length (`takeSec`: the voice test's takes are shorter). */
export const testEstimate = (units: number, takeSec = TAKE_SEC): { minutes: number; parts: number } => testEstimateOfSec(units * TAKES_PER_UNIT * takeSec);
/** §4.6: two probed units of an area at one level place a sibling — only one with its own practice evidence at that level
 *  (owner 2026-12-20, area-level-min-rule: a sub-area is never inferred from its siblings alone; else it is probed, starting
 *  at the siblings' level). */
export const AREA_AGREE = 2;
/** §4.1 (owner 2026-12-20): a known level (placed or earned) is fresh when its sub-area was practised within this many days:
 *  the test starts AT it; stale, one step below it. A guess: a month, the span after which a skill has measurably slipped. */
export const KNOWN_FRESH_DAYS = 28;
/** Was the last practice (ms, null = never) within KNOWN_FRESH_DAYS of `now`? */
export const knownFresh = (lastMs: number | null, now: number): boolean => lastMs !== null && now - lastMs <= KNOWN_FRESH_DAYS * 86_400_000;
/** §3.6: outcomes that place a passive unit. **guess** */
export const PASSIVE_MIN = 3;
/** §3.6: played notes a 'notes-min' gated take needs. **guess** */
export const PASSIVE_NOTES_MIN = 8;
/** §3.6: dedicated takes per passive unit (owner-approved). */
export const PASSIVE_CONFIRM_MAX = 2;

/** The course's registry and the learner's facts, as the run reads them (not stored in the state). */
export interface TestCtx {
  units: readonly TestUnit[];
  edges: readonly StepEdge[];
  /** A unit's own known level (placement or practice), null when none (§4.2 item 1). */
  known: (unitKey: string) => number | null;
  /** The area's known level (§2.3 start), null when none. */
  knownArea: (area: string) => number | null;
  /** Owner 2026-12-20 (§4.6): the unit's own PRACTICE level (never a placement, never a sibling's); null = no practice evidence.
   *  Sibling agreement places a unit only when this is at least the agreed level. Absent = none for every unit. */
  practice?: (unitKey: string) => number | null;
  /** Owner 2026-12-20 (§4.1): is the unit's known level fresh (practised within KNOWN_FRESH_DAYS)? The test starts at a fresh
   *  known level, one step below a stale one. Absent = stale. */
  fresh?: (unitKey: string) => boolean;
  /** The course self-placement level (course start), null when none. */
  selfLevel: number | null;
  /** Steps with a clean practice take (§2.2 cap). */
  cleanSteps: ReadonlySet<string>;
  use: UseData;
  /** The keys a step can be asked in ([] = keyless). `at`: the level it is probed at, so a registry can narrow the keys
   *  to the level's key set (the first probe of a level never lands in a key the level does not hold). */
  keysOf: (stepId: string, at?: { level: number }) => readonly number[];
  /** §5.1: seconds per probe take of a unit. */
  secondsOf: (u: TestUnit) => number;
  /** The size of a step in a key (notes, octaves), for the mode rule (presentationMode.ts); absent = unknown. */
  stepShape?: (stepId: string, key: number | null) => { notes: number; octaves: number } | null;
  /** The step's own presentation modes (drills/takeMode.ts stepModesOf; null / absent = any): a probe is never shown in a
   *  mode its step cannot be (the bars of an improvisation are read, never heard; a heard call is not put on the staff). */
  stepModes?: (stepId: string, key: number | null) => readonly Mode[] | null;
  /** Owner 2026-12-21: may this probe be shown by its bare name (the symbol view with no chart on screen)? Only for a name
   *  taught and played from the notation (drills/takeMode.ts symbolTaught, playedFromNotation); a first meeting is the
   *  staff. A probe with a chart on screen needs no such evidence. Absent = no bare-name rule (units without items). */
  symbolOk?: (stepId: string, key: number | null) => boolean;
  /** §5.4: an area flagged for re-test (practice ≥ 2 levels from its placed level); flagged areas lead a re-test. */
  retest?: (area: string) => boolean;
  /** §3.4 (SPEC-CONTENT-PREREQ B.2): the probe's variant — one more measure on the same take (an improvisation probe's one rule
   *  card of its level), chosen by the registry from the step in its key at the level; `asked`: the variants this test already
   *  asked. null / absent: the plain step. The variant's measure is logged with the probe and never moves the bracket. */
  variantOf?: (stepId: string, key: number | null, level: number, asked: readonly string[]) => string | null;
}

export type ResultHow = 'own' | 'seed' | 'agreed' | 'passive' | 'dedicated' | 'passive-low' | 'just' | 'notReached' | 'notMeasured' | 'practice';

export interface UnitResult {
  /** The placed level (null: just starting, not reached, not measured, measured in practice). */
  level: number | null;
  how: ResultHow;
  /** agreed: the two units it came from; notReached: the prerequisite unit it comes after; capped: the units that cap it. */
  with?: string[];
  /** §2.2: placed at its cap (its prerequisite's level). */
  capped?: true;
  /** §4.2 item 6: the confirmation had no other realisation. */
  borderline?: true;
  /** Placed in this test's prerequisite pass (§2.2 partial scopes). */
  pre?: true;
}

export interface ProbeRec {
  level: number;
  step: string;
  anchor: string;
  key: number | null;
  o: Outcome;
  confirm?: true;
  dedicated?: string;
  /** SPEC-PRESENTATION-MODES (owner 2026-12-18): a Harmony symbol miss re-probed once on the staff (or the diagram): its
   *  mode and outcome. The miss stays a miss; a clean re-probe names the cause "the name", a miss "the playing". */
  reprobe?: { m: Presentation; o: Outcome };
  /** The probe's variant (TestCtx.variantOf) and its own measure: true met, false missed; absent = not scored (too few
   *  items to judge: neither met nor missed). */
  variant?: string;
  variantOk?: boolean;
  /** One more take before a failure is written (DENY_TAKES). */
  deny?: true;
  /** The player's "Too hard": a failed take of his own word, never one of those at the level a failure denies. */
  tooHard?: true;
}

export interface UnitRun {
  game: UnitGame;
  anchor?: string;
  probes: ProbeRec[];
  /** §3.6: dedicated takes asked (level index of the next one); `deny`: kept at that level by the three-take rule. */
  ded?: { base: number; asked: number; at: number; deny?: true };
  result?: UnitResult;
  /** Probes of this unit taken with an aid that spoils its measure (Listen on Reading, Show notes on By ear): AID_VOID_MAX
   *  of them close the unit as not measured, so pressing Listen every time never loops the test. */
  voids?: number;
}

/** Owner 2026-12-22: a unit whose probes were taken with its measure spoiled this many times is closed, not measured (each
 *  voided probe already serves a new passage; the test moves on instead of asking forever). */
export const AID_VOID_MAX = 2;

/** The pending probe (saved before it is shown, §5.4). */
export interface Probe {
  unit: string;
  level: number;
  /** The level index in the unit's V. */
  i: number;
  step: string;
  anchor: string;
  key: number | null;
  /** How the probe is shown (presentationFor). */
  presentation: Presentation;
  confirm?: true;
  sameAnchor?: true;
  dedicated?: string;
  /** The first probe of the unit (the header lights up). */
  firstOfUnit?: true;
  /** The first probe of a new area (the area card shows). */
  firstOfArea?: true;
  /** The symbol-miss re-probe (owner 2026-12-18): the same step and key, written out; it records only the cause. */
  reprobe?: true;
  /** The probe's variant (TestCtx.variantOf; a confirmation by tempo keeps its bracket probe's). */
  variant?: string;
  /** A confirmation by tempo (TestUnit.confirmBy 'tempo'): the same take one tempo step up (tempo/start.ts testConfirmBpm). */
  tempoUp?: true;
  /** One more take at the level a failure would deny (DENY_TAKES): another exercise or key. */
  deny?: true;
}

export interface TestState {
  v: 1;
  scope: Scope;
  seed: string;
  /** The catalogue version the state was made with (a change restarts only the unfinished units). */
  catalogue: string;
  queue: string[];
  /** Units of the scope that are not probed, with their reason (shown on the result). */
  fixed: Record<string, UnitResult>;
  /** Units inserted by the prerequisite pass (§2.2), with their top index bound. */
  preTop: Record<string, number>;
  at: number;
  units: Record<string, UnitRun>;
  /** §3.6: outcomes per passive unit (index into its V). */
  passive: Record<string, { i: number; o: Outcome; /** A miss from a take below the unit's first level, read as a miss there. */ below?: true }[]>;
  /** Per dimension: gated takes of other units that exercised it. */
  dims: Record<string, number>;
  sitting: { n: number; usedSec: number; ended: boolean };
  pending: Probe | null;
  /** The move of the last take (for the move line). */
  last: Move | null;
  done: boolean;
  takes: number;
  /** The takes' XP so far (takeXp), every sitting. */
  xp?: number;
}

/** What the last take did (§6.3 move lines). */
export type Move =
  | { kind: 'up'; room: boolean; to: number }
  | { kind: 'down'; from: number; to: number; almost: boolean }
  | { kind: 'confirm'; at: number }
  | { kind: 'placed'; unit: string; level: number | null; how: ResultHow; capped?: true }
  | { kind: 'agree'; area: string; level: number; placed: string[] };

const ALL_PLACED: ReadonlySet<ResultHow> = new Set(['own', 'seed', 'agreed', 'passive', 'dedicated', 'passive-low']);

/** §2.1: a unit the test can probe (gating, probe-able, not Repertoire, measurable on this input, with levels). */
export const isTested = (u: TestUnit): boolean => u.gates && u.probe && !u.repertoire && !u.micBlind && u.levels.length > 0;

function fixedReason(u: TestUnit): UnitResult | null {
  if (u.repertoire || !u.gates) return null;
  if (!u.probe) return { level: null, how: 'practice' };
  if (u.micBlind) return { level: null, how: 'notMeasured' };
  return null;
}

const unitMap = (ctx: TestCtx): Map<string, TestUnit> => new Map(ctx.units.map((u) => [u.key, u]));

/** §2.3: open a test of a scope. */
/** The edges into a unit that its probes can meet: an edge into one of its steps counts only when that step's family is one
 *  of its anchors' (a probe is always an anchor's step, probe.ts pickAnchor / chooseProbe). */
function probeEdges(u: TestUnit, edges: readonly StepEdge[]): readonly StepEdge[] {
  const fams = new Set(u.anchors.flatMap((a) => a.families));
  const off = new Set(u.steps.filter((x) => x.sets === false || !fams.has(x.family)).map((x) => x.id));
  return off.size ? edges.filter((e) => !off.has(e.to)) : edges;
}
export function openLevelTest(scope: Scope, ctx: TestCtx, o: { seed: string; catalogue: string }): TestState {
  const inScope = (u: TestUnit): boolean => (scope.kind === 'course' ? true : scope.kind === 'area' ? scope.areas.includes(u.area) : scope.units.includes(u.key) || scope.units.includes(u.sub));
  const scoped = ctx.units.filter(inScope);
  const fixed: Record<string, UnitResult> = {};
  for (const u of scoped) {
    const r = fixedReason(u);
    if (r) fixed[u.key] = r;
  }
  const order = unitOrder(ctx.units, ctx.edges).filter((u) => inScope(u) && isTested(u));
  // §2.2 partial scopes: a prerequisite unit with no level at all is tested first, its top bounded
  const preTop: Record<string, number> = {};
  const queue: string[] = [];
  if (scope.kind !== 'course') {
    const um = unitMap(ctx);
    for (const u of order) {
      // SPEC-CONTENT-PREREQ B.1: only an edge into a step the unit can probe (its anchors' families) asks its prerequisite
      // first — the improvisation units probe the stages alone (k-istage has no needs rows), so no Scales take before Lines
      for (const pk of prereqUnits(ctx.units, probeEdges(u, ctx.edges), u.key)) {
        const p = um.get(pk);
        if (!p || inScope(p) || queue.includes(pk) || !isTested(p) || ctx.known(pk) !== null) continue;
        const startL = ctx.known(u.key) ?? ctx.knownArea(u.area) ?? ctx.selfLevel ?? 1;
        const top = p.levels.filter((l) => l <= startL + 1).length - 1;
        preTop[pk] = Math.max(0, top);
        queue.push(pk);
      }
      queue.push(u.key);
    }
  } else {
    // §5.4 order inside the cap: areas with no placed level first (a first test: registry order, so nothing moves);
    // a re-test: the areas flagged for re-test first. Stable: the hierarchical order (§2.2) holds inside each group.
    const rank = (u: TestUnit): number => (ctx.retest?.(u.area) ? 0 : ctx.knownArea(u.area) === null ? 1 : 2);
    queue.push(...order.map((u, i) => ({ u, i })).sort((a, b) => rank(a.u) - rank(b.u) || a.i - b.i).map(({ u }) => u.key));
  }
  // owner decisions 2026-12-17 (evening), amended 2026-12-21: the Reading unit opens the test when its level is unknown;
  // By-ear follows after two technique units (a warm-in: the ear is not the first thing asked); every later unit is shown by
  // the strongest channel. A known channel unit is skipped (nothing written: no silent lowering)
  const um0 = unitMap(ctx);
  const chKnown = (u: TestUnit): boolean => (ctx.known(u.key) ?? ctx.knownArea(u.area)) !== null;
  const chOf = (k: string): TestUnit | null => (um0.get(k)?.channel ? um0.get(k)! : null);
  const chOpen = (c: 'reading' | 'byear') => queue.filter((k) => chOf(k)?.channel === c && !chKnown(chOf(k)!));
  const rest = queue.filter((k) => !chOf(k));
  // the warm-in: the first two units of the order (the registry's first area is the technique one; no area is named here)
  const warm = rest.slice(0, LEAD_UNITS);
  const ordered = [...chOpen('reading'), ...warm, ...chOpen('byear'), ...rest.filter((k) => !warm.includes(k))];
  queue.length = 0;
  queue.push(...ordered);
  return { v: 1, scope, seed: o.seed, catalogue: o.catalogue, queue, fixed, preTop, at: 0, units: {}, passive: {}, dims: {}, sitting: { n: 1, usedSec: 0, ended: false }, pending: null, last: null, done: false, takes: 0 };
}

/** Owner decision 2026-12-18 (2): a test take earns the practice take's XP (drills/events.ts drillXp: 4 clean, 2 almost,
 *  1 otherwise); the result's XP line is their sum. */
export const takeXp = (o: Outcome): number => drillXp({ verdict: o === 'clean' || o === 'near' ? 'clean' : o === 'almost' ? 'almost' : 'not' } as Pick<TakeMetrics, 'verdict'> as TakeMetrics);

/** Index of the highest level of V at or below L (−1: none). */
const snapIndex = (levels: readonly number[], L: number): number => {
  let k = -1;
  levels.forEach((x, i) => {
    if (x <= L) k = i;
  });
  return k;
};

const median = (xs: readonly number[]): number | null => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor((s.length - 1) / 2)];
};

/** Owner 2026-12-20 (area-level-min-rule): an area's estimate is its weakest placed unit, as the area level itself is. */
const lowest = (xs: readonly number[]): number | null => (xs.length ? Math.min(...xs) : null);

/** The placed level of a unit in this test (null when not placed or just starting). */
const placedOf = (st: TestState, key: string): number | null => {
  const r = st.units[key]?.result;
  return r && ALL_PLACED.has(r.how) ? r.level : null;
};

/** §4.4: the course estimate so far = the lower median of the units placed by their own probes. */
function courseEstimate(st: TestState): number | null {
  return median(Object.values(st.units).flatMap((r) => (r.result && (r.result.how === 'own' || r.result.how === 'seed') && r.result.level !== null ? [r.result.level] : [])));
}

/**
 * Owner 2026-12-25 (the three-take rule): a failure that would lower its area — "just starting", or placed under a level after its own
 * takes missed — is written only after DENY_TAKES failed takes of the unit, DENY_AT of them at the level it denies, each on another
 * exercise or key where the level has one (else the same one again). "Too hard" counts among the takes, never among those at the
 * level. A player who stops first is "not yet checked", and so is one who has pressed "Too hard" through DENY_MAX extra takes.
 */
export const DENY_TAKES = 3;
export const DENY_AT = 2;
export const DENY_MAX = 4;
const HEARD_HOWS: ReadonlySet<ResultHow> = new Set(['own', 'seed', 'passive', 'dedicated', 'passive-low']);
/** Would a failure that leaves `u` at `level` (null: just starting) lower its area? Read against the area's other units heard in this
 *  test, else the course estimate, else what is known of the area, else where the self-report starts the test (one under it). With
 *  none of them, the area is just starting anyway: no. */
function lowersArea(st: TestState, ctx: TestCtx, u: TestUnit, level: number | null): boolean {
  const own = level ?? justCap(u);
  if (own === null) return false;
  const heard = ctx.units.flatMap((x) => {
    const r = st.units[x.key]?.result;
    return x.key !== u.key && x.area === u.area && (x.track === null || u.track === null || x.track === u.track) && r && HEARD_HOWS.has(r.how) && r.level !== null ? [r.level] : [];
  });
  const est = lowest(heard) ?? courseEstimate(st) ?? ctx.knownArea(u.area) ?? (ctx.selfLevel !== null ? ctx.selfLevel - 1 : null);
  return est !== null && own < est;
}
/** Has the unit failed enough to write a failure that denies level `L`? */
function denyMet(probes: readonly ProbeRec[], L: number): boolean {
  const failed = probes.filter((p) => !isClean(p.o));
  return failed.length >= DENY_TAKES && failed.filter((p) => p.level === L && !p.tooHard).length >= DENY_AT;
}
/** The next take at level `L` for the rule: an exercise not failed there yet, else one in a key not failed there yet, else the last one
 *  again (a level with one exercise in one key); null after DENY_MAX extra takes. */
function denyTake(st: TestState, ctx: TestCtx, u: TestUnit, view: TestUnit, run: UnitRun, L: number): { step: string; anchor: string; key: number | null } | null {
  // (a "Too hard" there is never asked again either, though it does not count: pressing it alone ends in "not yet checked")
  if (run.probes.filter((p) => p.deny).length >= DENY_MAX) return null;
  const failedAt = run.probes.filter((p) => p.level === L && !isClean(p.o));
  const asked = new Set(failedAt.map((p) => p.step));
  const anchor = pickAnchor(view, L, ctx.use, st.seed);
  const pick = anchor ? chooseProbe(view, L, anchor, { use: ctx.use, seed: st.seed, asked }) : null;
  if (pick && !asked.has(pick.step.id)) {
    const keyAsked = Object.values(st.units).flatMap((r) => r.probes.filter((p) => p.step === pick.step.id).map((p) => p.key ?? -1));
    return { step: pick.step.id, anchor: pick.anchor.id, key: pickKey(pick.step.id, ctx.keysOf(pick.step.id, { level: L }), ctx.use, keyAsked, `${st.seed}:deny:${run.probes.length}`, false) };
  }
  for (const p of failedAt) {
    const tried = new Set(failedAt.filter((x) => x.step === p.step).map((x) => x.key ?? -1));
    const keys = ctx.keysOf(p.step, { level: L }).filter((k) => !tried.has(k));
    if (keys.length) return { step: p.step, anchor: p.anchor, key: pickKey(p.step, keys, ctx.use, [...tried], `${st.seed}:deny:${run.probes.length}`, false) };
  }
  void u;
  const last = failedAt[failedAt.length - 1];
  return last ? { step: last.step, anchor: last.anchor, key: last.key } : null;
}

/** §2.1 in reach: the unit's first level ≤ its area's estimate (else the course estimate) + 1. */
function inReach(st: TestState, ctx: TestCtx, u: TestUnit): boolean {
  const first = u.first ?? u.levels[0];
  const areaPlaced = lowest(ctx.units.filter((x) => x.area === u.area && x.key !== u.key).map((x) => placedOf(st, x.key)).filter((x): x is number => x !== null));
  const est = areaPlaced ?? ctx.knownArea(u.area) ?? courseEstimate(st) ?? ctx.selfLevel ?? 1;
  return first <= est + 1;
}

/** §4.4: the seed of a unit: the first unit of its area (same track, else the shared one) placed by its own probes; the
 *  second track's V unit: the first track's result for the same sub-area. */
function seedOf(st: TestState, ctx: TestCtx, u: TestUnit): number | null {
  if (st.scope.kind === 'units') return null;
  const twin = ctx.units.find((x) => x.sub === u.sub && x.key !== u.key && st.units[x.key]?.result && (st.units[x.key].result!.how === 'own' || st.units[x.key].result!.how === 'seed'));
  if (twin) return placedOf(st, twin.key);
  for (const k of st.queue.slice(0, st.at)) {
    const x = ctx.units.find((y) => y.key === k);
    if (!x || x.area !== u.area || (x.track !== u.track && x.track !== null && u.track !== null)) continue;
    const r = st.units[k]?.result;
    if (r && (r.how === 'own' || r.how === 'seed') && r.level !== null) return r.level;
  }
  return null;
}

/** §2.2: the proven level of a unit (placed in this test, else known). */
const provenOf = (st: TestState, ctx: TestCtx) => (k: string): number | null => placedOf(st, k) ?? ctx.known(k);

/** The unit as the probe may see it: only candidate steps (prerequisites proven), V = the levels with a candidate. */
export function cappedView(st: TestState, ctx: TestCtx, u: TestUnit): { view: TestUnit; capIdx: number } {
  const cand = candidateOf(ctx.units, ctx.edges, provenOf(st, ctx), ctx.cleanSteps);
  const steps = fittingSteps(u, ctx.use).filter((s) => cand(u, s.id));
  const withCand = new Set(steps.map((s) => s.level));
  let capIdx = -1;
  u.levels.forEach((l, i) => {
    if (withCand.has(l)) capIdx = i;
  });
  const top = st.preTop[u.key];
  if (top !== undefined) capIdx = Math.min(capIdx, top);
  return { view: { ...u, steps }, capIdx };
}

/** §4.2 item 1, §2.3, §4.4: where a unit starts, as an index into V; seeded when a sibling's level is the start. */
function startOf(st: TestState, ctx: TestCtx, u: TestUnit): { i: number; seeded: boolean } {
  const seed = seedOf(st, ctx, u);
  if (seed !== null) return { i: Math.max(0, snapIndex(u.levels, seed)), seeded: true };
  const known = ctx.known(u.key) ?? ctx.knownArea(u.area);
  const est = courseEstimate(st);
  const L = known !== null ? (ctx.fresh?.(u.key) ? known : known - 1) : est !== null ? est : ctx.selfLevel !== null ? ctx.selfLevel - 1 : 1;
  return { i: Math.max(0, snapIndex(u.levels, L)), seeded: false };
}

/** §3.6: a passive unit's own bracket from the outcomes other takes gave it. */
function passiveBracket(st: TestState, u: TestUnit): { low: number; high: number; n: number } {
  const log = st.passive[u.key] ?? [];
  const b = bracketOf({ n: u.levels.length, cap: u.levels.length - 1 }, log);
  return { ...b, n: log.length };
}

const isPassive = (u: TestUnit): boolean => !!u.passiveFrom;
const hasMeasure = (u: TestUnit): boolean => !!u.passiveFrom?.measure;

/** A channel's measured level: this test's placement of the channel area's units (the highest), else the area's known level. */
function channelLevel(st: TestState, ctx: TestCtx, ch: 'reading' | 'byear'): number | null {
  let best: number | null = null;
  let area: string | null = null;
  for (const u of ctx.units) {
    if (u.channel !== ch) continue;
    area = u.area;
    const r = st.units[u.key]?.result ?? st.fixed[u.key];
    if (r && r.level !== null && r.how !== 'just' && r.how !== 'notReached' && r.how !== 'notMeasured' && r.how !== 'practice') best = Math.max(best ?? r.level, r.level);
  }
  return best ?? (area ? ctx.knownArea(area) : null);
}

/** Owner 2026-12-21: technique units between the Reading unit and the By-ear unit (the warm-in). */
export const LEAD_UNITS = 2;

/** How a probe is shown: a Reading item on the staff, a By-ear item by ear, every other probe by probeModeOf (owner
 *  2026-12-22: one rule, by the Reading level measured so far) inside the practice mode filter. The runner draws it through
 *  DrillScore's `mode` (SPEC-PRESENTATION-MODES §9): the staff, the keyboard diagram, the name or chord symbols, or by ear. */
export function presentationFor(st: TestState, ctx: TestCtx, u: TestUnit, level: number, step: string, key: number | null): Presentation {
  // the Reading and By-ear units keep their own channel (fresh, unnamed material)
  if (u.channel) return strongestMode({ level, reading: null, byEar: null, shape: null, channel: u.channel });
  const own = ctx.stepModes?.(step, key)?.filter((x): x is Presentation => x !== 'memory');
  // the ONE mode filter of practice (presentationMode.ts candidateModes): the sub-area's row (Touch and Time: the staff
  // only) narrowed by the step's own list; a unit with no row (an area-level unit, another instrument) has the step's list
  const cands = (u.modes ? candidateModes(u.modes, own?.length ? own : null) : (own ?? [])).filter((x): x is Presentation => x !== 'memory');
  return probeModeOf({ level, reading: channelLevel(st, ctx, 'reading'), cands, shape: ctx.stepShape?.(step, key) ?? null, nameOk: !ctx.symbolOk || ctx.symbolOk(step, key) });
}

/**
 * The level test's one presentation rule for a probe that is not a Reading or By-ear item (owner 2026-12-22: "sometimes
 * notes, sometimes the keyboard, not by my reading result"). One sentence: a written item is always notes; a named item
 * (a scale, a chord, a voicing: its step may be shown as a name or a keyboard picture) is notes when the measured Reading
 * level reaches its level, otherwise the keyboard picture where it fits (at any level), else its name when that name was
 * learned from the notes, else notes (the staff, even where the sub-area's row has no staff: the view every probe has). No level cap on the picture and no ear for a named item: the probe's level never
 * flips the view, only the reading result does. Listen and Show notes stay on every probe. `cands`: the probe's allowed
 * modes (the sub-area row and the step's own list); `reading` null = not measured or just starting (below every level).
 */
export function probeModeOf(x: { level: number; reading: number | null; cands: readonly Presentation[]; shape: { notes: number; octaves: number } | null; nameOk: boolean }): Presentation {
  const has = (m: Presentation) => !x.cands.length || x.cands.includes(m);
  const named = has('diagram') || has('symbol');
  if (!named) return has('staff') ? 'staff' : x.cands[0];
  if (x.reading !== null && x.reading >= x.level) return 'staff';
  if (has('diagram') && diagrammable(x.shape)) return 'diagram';
  if (has('symbol') && x.nameOk) return 'symbol';
  // (owner 2026-12-21: a name not learned from the notes is never shown bare — the staff, the view every instrument has)
  return 'staff';
}

/** What a take shows the passive units (§3.6): notes clean, notes played, each measure's severity (1 = at its limit,
 *  1.5 = the edge of "almost"; absent = not measured on this input), the dimensions it exercised. */
export interface PassiveObs {
  notesClean: boolean;
  notes: number;
  sev: Readonly<Record<string, number>>;
  dims?: readonly string[];
}

function passiveOutcome(sev: number): Outcome {
  return sev <= 1 ? 'clean' : sev <= 1.5 ? 'almost' : 'miss';
}

function sittingSec(): number {
  return TEST_SITTING_MIN * 60;
}

/** The current unit (the queue pointer), null when the queue is done. */
export const currentUnit = (st: TestState, ctx: TestCtx): TestUnit | null => {
  const k = st.queue[st.at];
  return k ? (unitMap(ctx).get(k) ?? null) : null;
};

/** Every unit of the queue still to place, passive ones included. */
const openKeys = (st: TestState): string[] => st.queue.filter((k) => !st.units[k]?.result);

/** §3.6: place every passive measure unit that is ready (≥ PASSIVE_MIN outcomes and its bracket closed, or `force`). */
function placePassives(st: TestState, ctx: TestCtx, force: boolean): TestState {
  let s = st;
  for (const k of openKeys(s)) {
    const u = unitMap(ctx).get(k);
    if (!u || !hasMeasure(u) || s.units[k]?.ded || s.units[k]?.game.log.length) continue;
    const b = passiveBracket(s, u);
    if (b.n < PASSIVE_MIN || (!force && b.high - b.low > 1)) continue;
    if (b.low < 0) {
      // the three-take rule: read from the other takes, a failure that would lower the area needs DENY_AT of them missed at its first
      // level, and no more clean than missed there; else the unit is probed on its own (the game's rule then holds)
      const at0 = (s.passive[k] ?? []).filter((x) => x.i === 0 && !x.below);
      const missed = at0.filter((x) => !isClean(x.o)).length;
      if (lowersArea(s, ctx, u, null) && (missed < DENY_AT || missed < at0.length - missed)) continue;
      s = setResult(s, k, { level: null, how: 'just' });
      continue;
    }
    s = afterPassiveBase(s, ctx, u, b.low);
  }
  return s;
}

/** §3.6: a dimension already met in ≥ PASSIVE_MIN gated takes needs no dedicated take. */
const dedicatedLeft = (st: TestState, u: TestUnit): string[] => (u.passiveFrom?.dedicated ?? []).filter((d) => (st.dims[d] ?? 0) < PASSIVE_MIN);

/** A passive unit with no take of its own: placed by its own measure in the others' takes. One without a measure (Balance, Pedal, Odd
 *  meters: its baseline is only its area's level) was never asked, so it has no level: not yet checked (owner 2026-12-25). */
const unasked = (u: TestUnit, i: number): UnitResult => (hasMeasure(u) ? { level: u.levels[i], how: 'passive' } : { level: null, how: 'notMeasured' });

/** A passive baseline is known: placed there, or dedicated takes for what other takes could not show. */
function afterPassiveBase(st: TestState, _ctx: TestCtx, u: TestUnit, baseIdx: number): TestState {
  const left = dedicatedLeft(st, u);
  if (!left.length) return setResult(st, u.key, unasked(u, baseIdx));
  const run: UnitRun = st.units[u.key] ?? { game: newGame(u.levels.length, baseIdx), probes: [] };
  return { ...st, units: { ...st.units, [u.key]: { ...run, ded: { base: baseIdx, asked: 0, at: baseIdx } } } };
}

function setResult(st: TestState, key: string, r: UnitResult): TestState {
  const run: UnitRun = st.units[key] ?? { game: newGame(1, 0), probes: [] };
  return { ...st, units: { ...st.units, [key]: { ...run, result: r } } };
}

/** §4.6: after a unit is placed by its own probes, two of one (area, track) at one level place the area's rest. */
function applyAgreement(st: TestState, ctx: TestCtx, u: TestUnit): { st: TestState; move: Move | null } {
  if (st.scope.kind === 'units') return { st, move: null };
  const lane = (x: TestUnit) => x.area === u.area && x.track === u.track;
  const own = ctx.units.filter((x) => lane(x)).flatMap((x) => {
    const r = st.units[x.key]?.result;
    return r && (r.how === 'own' || r.how === 'seed' || r.how === 'dedicated') && r.level !== null ? [{ k: x.key, l: r.level }] : [];
  });
  const counts = new Map<number, string[]>();
  for (const x of own) counts.set(x.l, [...(counts.get(x.l) ?? []), x.k]);
  const agreed = [...counts].find(([, ks]) => ks.length >= AREA_AGREE);
  if (!agreed) return { st, move: null };
  const [level, ks] = agreed;
  let s = st;
  const placed: string[] = [];
  for (const k of openKeys(s)) {
    const x = unitMap(ctx).get(k);
    if (!x || !lane(x) || s.units[k]?.game.log.length || s.preTop[k] !== undefined) continue;
    if (isPassive(x)) continue; // passive units read their own evidence
    const i = snapIndex(x.levels, level);
    if (i < 0) continue;
    // owner 2026-12-20: only a unit with its own practice evidence at that level; the rest are probed (from the siblings' level)
    const prac = ctx.practice?.(k) ?? null;
    if (prac === null || prac < x.levels[i]) continue;
    s = setResult(s, k, { level: x.levels[i], how: 'agreed', with: ks.slice(0, AREA_AGREE) });
    placed.push(k);
  }
  return { st: s, move: placed.length ? { kind: 'agree', area: u.area, level, placed } : null };
}

/** Move the pointer past placed units; end the sitting at a unit boundary when its minutes are used. */
function advance(st: TestState, ctx: TestCtx): TestState {
  let s = placePassives(st, ctx, false);
  let at = s.at;
  while (at < s.queue.length && s.units[s.queue[at]]?.result) at++;
  s = { ...s, at };
  if (at >= s.queue.length) {
    // only deferred passive units can be left: force their placement, then probe the rest as ordinary units
    s = placePassives(s, ctx, true);
    const left = openKeys(s);
    if (!left.length) return { ...s, done: true, pending: null };
    return { ...s, at: s.queue.indexOf(left[0]) };
  }
  return s;
}

/** §5.4: "Stop here" (between units) or the sitting cap: the sitting ends; the next one starts at the next unit. */
export const stopHere = (st: TestState): TestState => ({ ...st, sitting: { ...st.sitting, ended: true }, pending: null });
export const nextSitting = (st: TestState): TestState => ({ ...st, sitting: { n: st.sitting.n + 1, usedSec: 0, ended: false } });

export type Step = { kind: 'probe'; probe: Probe; state: TestState } | { kind: 'sitting-end'; state: TestState } | { kind: 'done'; state: TestState };

/** The next thing the runner shows: the pending probe, the sitting's end, or the end of the test. */
export function nextProbe(st0: TestState, ctx: TestCtx): Step {
  let st = st0;
  if (st.done) return { kind: 'done', state: st };
  if (st.pending) return { kind: 'probe', probe: st.pending, state: st };
  if (st.sitting.ended) return { kind: 'sitting-end', state: st };
  const um = unitMap(ctx);
  for (let guard = 0; guard < 500; guard++) {
    st = advance(st, ctx);
    if (st.done) return { kind: 'done', state: st };
    const key = st.queue[st.at];
    const u = um.get(key);
    if (!u) {
      st = setResult(st, key, { level: null, how: 'notMeasured' });
      continue;
    }
    const run0 = st.units[key];
    const fresh = !run0 || (!run0.game.log.length && !run0.ded);
    if (fresh) {
      // §3.6: a passive measure unit waits for the other units' takes (deferred to the end of the queue)
      const others = openKeys(st).filter((k) => k !== key && !isPassive(um.get(k)!));
      if (isPassive(u) && others.length && !run0?.ded) {
        st = { ...st, queue: [...st.queue.filter((k) => k !== key), key] };
        continue;
      }
      if (hasMeasure(u) && !others.length && !run0?.ded) {
        // every other unit is done: placed from what the test saw, when it saw enough (else ordinary probes)
        st = placePassives(st, ctx, true);
        if (st.units[key]?.result || st.units[key]?.ded) continue;
      }
      if (isPassive(u) && !hasMeasure(u) && !run0?.ded) {
        // baseline = the area's passive level (its measure units' placements), snapped into V
        const base = lowest(ctx.units.filter((x) => x.area === u.area && hasMeasure(x)).map((x) => placedOf(st, x.key)).filter((x): x is number => x !== null));
        if (base !== null && snapIndex(u.levels, base) >= 0) {
          st = afterPassiveBase(st, ctx, u, snapIndex(u.levels, base));
          if (st.units[key]?.result) continue;
        }
      }
      if (!st.units[key]?.ded && !inReach(st, ctx, u) && st.preTop[key] === undefined) {
        const pre0 = prereqUnits(ctx.units, ctx.edges, key);
        st = setResult(st, key, { level: null, how: 'notReached', ...(pre0.length ? { with: pre0 } : {}) });
        continue;
      }
    }
    const { view, capIdx } = cappedView(st, ctx, u);
    if (capIdx < 0) {
      const pre = prereqUnits(ctx.units, ctx.edges, key);
      st = setResult(st, key, { level: null, how: 'notReached', ...(pre.length ? { with: pre } : {}) });
      continue;
    }
    let run = st.units[key];
    if (!run) {
      const s0 = startOf(st, ctx, u);
      run = { game: newGame(u.levels.length, s0.i, { cap: capIdx, seeded: s0.seeded, confirmJump: u.confirmBy === 'tempo', side: sideLevels(u), empty: u.levels.flatMap((l, i) => (view.steps.some((s) => s.level === l) ? [] : [i])) }), probes: [] };
    }
    // §3.6 dedicated takes
    if (run.ded) {
      const d = run.ded;
      const dims = dedicatedLeft(st, u);
      const L = u.levels[d.at];
      if (d.deny) {
        // the three-take rule keeps the dedicated takes at the level a failure would deny: another exercise or key; none left: not yet checked
        const t = denyTake(st, ctx, u, view, run, L);
        if (!t) {
          st = setResult(st, key, { level: null, how: 'notMeasured' });
          continue;
        }
        const probe: Probe = { unit: key, level: L, i: d.at, step: t.step, anchor: t.anchor, key: t.key, presentation: presentationFor(st, ctx, u, L, t.step, t.key), dedicated: dims[0] ?? 'dedicated', deny: true };
        st = { ...st, pending: probe };
        return { kind: 'probe', probe, state: st };
      }
      const anchor = run.anchor ? u.anchors.find((a) => a.id === run!.anchor) : pickAnchor(view, L, ctx.use, st.seed);
      const pick = anchor ? chooseProbe(view, L, anchor, { use: ctx.use, seed: st.seed, asked: new Set(Object.values(st.units).flatMap((r) => r.probes.map((p) => p.step))) }) : null;
      if (!pick) {
        // (nothing to play at this level: after a missed take it is placed under what it missed)
        st = setResult(st, key, d.asked ? { level: L, how: 'passive-low' } : unasked(u, d.base));
        continue;
      }
      const keyAsked = Object.values(st.units).flatMap((r) => r.probes.filter((p) => p.step === pick.step.id).map((p) => p.key ?? -1));
      const k = pickKey(pick.step.id, ctx.keysOf(pick.step.id, { level: L }), ctx.use, keyAsked, st.seed, !run.probes.length);
      const probe: Probe = { unit: key, level: L, i: d.at, step: pick.step.id, anchor: pick.anchor.id, key: k, presentation: presentationFor(st, ctx, u, L, pick.step.id, k), dedicated: dims[0] ?? 'dedicated', ...(run.probes.length ? {} : { firstOfUnit: true as const }) };
      st = { ...st, units: { ...st.units, [key]: { ...run, anchor: pick.anchor.id } }, pending: probe };
      return { kind: 'probe', probe, state: st };
    }
    const mv = nextMove(run.game);
    if (mv.kind === 'stop' && mv.placed < 0 && firstAsked(run.game) && lowersArea(st, ctx, u, null) && !denyMet(run.probes, u.levels[0])) {
      // the three-take rule: one more take at the first level, on another exercise or key; none left: not yet checked
      const t = denyTake(st, ctx, u, view, run, u.levels[0]);
      if (!t) {
        st = setResult(st, key, { level: null, how: 'notMeasured' });
        continue;
      }
      const probe: Probe = { unit: key, level: u.levels[0], i: 0, step: t.step, anchor: t.anchor, key: t.key, presentation: presentationFor(st, ctx, u, u.levels[0], t.step, t.key), deny: true };
      st = { ...st, pending: probe, last: st.last ?? { kind: 'confirm', at: u.levels[0] } };
      return { kind: 'probe', probe, state: st };
    }
    if (mv.kind === 'stop') {
      const how: ResultHow = mv.placed < 0 ? (firstAsked(run.game) ? 'just' : 'notMeasured') : mv.seedStop ? 'seed' : 'own';
      // capped: what it builds on (its prerequisites); a prerequisite asked first (§2.2, preTop) is bounded by its dependents
      const capBy = !mv.capped ? [] : st.preTop[key] !== undefined ? st.queue.filter((k2) => k2 !== key && prereqUnits(ctx.units, probeEdges(unitMap(ctx).get(k2)!, ctx.edges), k2).includes(key)) : prereqUnits(ctx.units, ctx.edges, key);
      const r: UnitResult = { level: mv.placed < 0 ? null : u.levels[mv.placed], how, ...(mv.capped ? { capped: true as const } : {}), ...(capBy.length ? { with: capBy } : {}), ...(run.game.borderline ? { borderline: true as const } : {}), ...(st.preTop[key] !== undefined ? { pre: true as const } : {}) };
      st = { ...st, units: { ...st.units, [key]: { ...run, result: r } } };
      const ag = r.level === null ? { st, move: null } : applyAgreement(st, ctx, u);
      st = { ...ag.st, last: ag.move ?? (how === 'notMeasured' ? null : { kind: 'placed', unit: key, level: r.level, how, ...(r.capped ? { capped: true as const } : {}) }) };
      if (st.sitting.usedSec >= sittingSec()) {
        st = advance(st, ctx);
        if (st.done) return { kind: 'done', state: st };
        st = { ...st, sitting: { ...st.sitting, ended: true } };
        return { kind: 'sitting-end', state: st };
      }
      continue;
    }
    const i = mv.i;
    const L = u.levels[i];
    // §4.2 item 6 by tempo (SPEC-CONTENT-PREREQ B.2): the bracket's own probe at that level again, one tempo step up
    const own = mv.kind === 'confirm' && u.confirmBy === 'tempo' ? [...run.probes].reverse().find((r) => r.level === L && !r.confirm && !r.dedicated) : undefined;
    if (own) {
      const probe: Probe = { unit: key, level: L, i, step: own.step, anchor: own.anchor, key: own.key, presentation: presentationFor(st, ctx, u, L, own.step, own.key), confirm: true, tempoUp: true, ...(own.variant ? { variant: own.variant } : {}) };
      st = { ...st, pending: probe };
      return { kind: 'probe', probe, state: st };
    }
    const asked = new Set(Object.values(st.units).flatMap((r) => r.probes.map((p) => p.step)));
    let anchor = run.anchor ? view.anchors.find((a) => a.id === run!.anchor) : undefined;
    if (!anchor) anchor = pickAnchor(view, L, ctx.use, st.seed) ?? undefined;
    // the first check of someone new: short (a first take in the app decides nothing about the player's stamina)
    const opening = L === 0 && mv.kind !== 'confirm' && !asked.size ? shortestProbe(view, L, ctx.use) : null;
    const pick = opening ?? (anchor ? chooseProbe(view, L, anchor, { confirm: mv.kind === 'confirm', use: ctx.use, seed: st.seed, asked }) : null);
    if (opening) anchor = opening.anchor;
    if (!pick) {
      if (mv.kind === 'confirm') {
        st = { ...st, units: { ...st.units, [key]: { ...run, game: skipConfirm(run.game) } } };
        continue;
      }
      // no step at that level for this learner: out of the search, never a miss (owner 2026-12-25)
      st = { ...st, units: { ...st.units, [key]: { ...run, game: skipLevel(run.game, i) } } };
      continue;
    }
    const keyAsked = Object.values(st.units).flatMap((r) => r.probes.filter((p) => p.step === pick.step.id).map((p) => p.key ?? -1));
    const k = pickKey(pick.step.id, ctx.keysOf(pick.step.id, { level: L }), ctx.use, keyAsked, `${st.seed}:${run.probes.length}`, !run.probes.length);
    const firstArea = !Object.values(st.units).some((r) => r.probes.length && ctx.units.find((x) => x.key === Object.keys(st.units).find((kk) => st.units[kk] === r))?.area === u.area);
    const variant = ctx.variantOf?.(pick.step.id, k, L, variantsAsked(st)) ?? null;
    const probe: Probe = {
      unit: key,
      level: L,
      i,
      step: pick.step.id,
      anchor: mv.kind === 'confirm' ? pick.anchor.id : (anchor?.id ?? pick.anchor.id),
      key: k,
      presentation: presentationFor(st, ctx, u, L, pick.step.id, k),
      ...(mv.kind === 'confirm' ? { confirm: true as const } : {}),
      ...(pick.sameAnchor ? { sameAnchor: true as const } : {}),
      ...(run.probes.length ? {} : { firstOfUnit: true as const }),
      ...(run.probes.length === 0 && firstArea ? { firstOfArea: true as const } : {}),
      ...(variant ? { variant } : {}),
    };
    // §3.5: the bracket's anchor is kept (a confirmation's other anchor is not stored as the bracket's)
    const keep = run.anchor ?? (mv.kind === 'confirm' ? anchor?.id : pick.anchor.id);
    st = { ...st, units: { ...st.units, [key]: { ...run, ...(keep ? { anchor: keep } : {}) } }, pending: probe };
    return { kind: 'probe', probe, state: st };
  }
  return { kind: 'done', state: { ...st, done: true } };
}


/** Every variant this test asked (TestCtx.variantOf's `asked`). */
export const variantsAsked = (st: TestState): string[] => Object.values(st.units).flatMap((r) => r.probes.flatMap((p) => (p.variant ? [p.variant] : [])));

/** SPEC-CONTENT-PREREQ B.2: the variants scored on this test's takes and how many of them were met (the result's "Rules met:
 *  4 of 5"; a variant too thin to judge is neither). */
export function variantsMet(st: TestState): { met: number; of: number } {
  const rs = Object.values(st.units).flatMap((r) => r.probes.filter((p) => p.variant && p.variantOk !== undefined));
  return { met: rs.filter((p) => p.variantOk).length, of: rs.length };
}

/** The probe header's "Check n of about m" (the improvisation test, mockup content-prereq frame 8): this take's number and the
 *  test's estimated total (the takes so far, the open units' TAKES_PER_UNIT each less the probes they already had). */
export function checkOf(st: TestState): { n: number; about: number } {
  const n = st.takes + 1;
  const left = st.queue.filter((k) => !st.units[k]?.result).reduce((a, k) => a + Math.max(1, Math.round(TAKES_PER_UNIT - (st.units[k]?.probes.length ?? 0))), 0);
  return { n, about: Math.max(n, st.takes + left) };
}

/** §3.6: the take's evidence for every OTHER passive measure unit, at the probe's level. */
function withPassive(st: TestState, ctx: TestCtx, u: TestUnit, level: number, obs?: PassiveObs): TestState {
  if (!obs) return st;
  let s = st;
  for (const x of ctx.units) {
    const pf = x.passiveFrom;
    if (!pf?.measure || x.key === u.key || s.units[x.key]?.result || !s.queue.includes(x.key)) continue;
    if (pf.gate === 'note-clean' && !obs.notesClean) continue;
    if (pf.gate === 'notes-min' && obs.notes < PASSIVE_NOTES_MIN) continue;
    const sev = obs.sev[pf.measure];
    if (sev === undefined || !Number.isFinite(sev)) continue;
    const out = passiveOutcome(sev);
    let i = snapIndex(x.levels, level);
    const below = i < 0;
    if (below) {
      if (isClean(out)) continue;
      i = 0;
    }
    s = { ...s, passive: { ...s.passive, [x.key]: [...(s.passive[x.key] ?? []), { i, o: out, ...(below ? { below: true as const } : {}) }] } };
  }
  if (obs.notesClean || obs.notes >= PASSIVE_NOTES_MIN) for (const d of obs.dims ?? []) s = { ...s, dims: { ...s.dims, [d]: (s.dims[d] ?? 0) + 1 } };
  return s;
}

/** Record the pending probe's take: its outcome for the unit, and what it shows the passive units (§3.6). `variantOk`: the
 *  probe variant's own measure (absent: not scored); logged with the probe, never moving the bracket. */
export function recordTake(st: TestState, ctx: TestCtx, o: Outcome, obs?: PassiveObs, variantOk?: boolean, aids?: { heard?: boolean; shown?: boolean; /** The player's "Too hard" (a miss of his own word). */ tooHard?: boolean }): TestState {
  const p = st.pending;
  if (!p) return st;
  const u = unitMap(ctx).get(p.unit)!;
  const run = st.units[p.unit];
  if (aids && !p.reprobe && probeAidVoids(u.channel, aids)) {
    // owner 2026-12-22 (drills/takeAids.ts): Listen on a Reading probe, Show notes on a By-ear probe — the take never moves
    // this unit (its line said so before the press); it still counts for what it shows (the passive units)
    let s: TestState = { ...st, pending: null, takes: st.takes + 1, xp: (st.xp ?? 0) + takeXp(o), sitting: { ...st.sitting, usedSec: st.sitting.usedSec + ctx.secondsOf(u) } };
    const voids = (run?.voids ?? 0) + 1;
    if (run) s = { ...s, units: { ...s.units, [p.unit]: { ...run, voids, ...(voids >= AID_VOID_MAX ? { result: { level: null, how: 'notMeasured' as const } } : {}) } } };
    return { ...withPassive(s, ctx, u, p.level, obs), last: null };
  }
  if (p.reprobe) {
    // the re-probe names the cause on the miss it follows; the unit's game, its move and the passive units are untouched
    const probes = run.probes.map((r, i) => (i === run.probes.length - 1 ? { ...r, reprobe: { m: p.presentation, o } } : r));
    return { ...st, pending: null, takes: st.takes + 1, xp: (st.xp ?? 0) + takeXp(o), sitting: { ...st.sitting, usedSec: st.sitting.usedSec + ctx.secondsOf(u) }, units: { ...st.units, [p.unit]: { ...run, probes } } };
  }
  const rec: ProbeRec = { level: p.level, step: p.step, anchor: p.anchor, key: p.key, o, ...(p.confirm ? { confirm: true as const } : {}), ...(p.dedicated ? { dedicated: p.dedicated } : {}), ...(p.deny ? { deny: true as const } : {}), ...(aids?.tooHard ? { tooHard: true as const } : {}), ...(p.variant ? { variant: p.variant, ...(variantOk !== undefined ? { variantOk } : {}) } : {}) };
  let s: TestState = { ...st, pending: null, takes: st.takes + 1, xp: (st.xp ?? 0) + takeXp(o), sitting: { ...st.sitting, usedSec: st.sitting.usedSec + ctx.secondsOf(u) } };
  let move: Move | null = null;
  if (run.ded) {
    // §3.6: one take at the baseline; almost or miss → one take a level lower; then placed
    const d = run.ded;
    const asked = d.asked + 1;
    let next: UnitRun = { ...run, probes: [...run.probes, rec], ded: { ...d, asked } };
    if (isClean(o)) next = { ...next, result: { level: u.levels[d.at], how: 'dedicated' } };
    else if (asked >= PASSIVE_CONFIRM_MAX || d.at === 0) {
      const fail: UnitResult = d.at === 0 ? { level: null, how: 'just' } : { level: u.levels[d.at - 1], how: 'passive-low' };
      // the three-take rule: a failure that would lower the area waits for its takes at the level it denies (the dedicated takes stay there)
      next = lowersArea(s, ctx, u, fail.level) && !denyMet(next.probes, u.levels[d.at]) ? { ...next, ded: { ...d, asked, deny: true } } : { ...next, result: fail };
    } else next = { ...next, ded: { ...d, asked, at: d.at - 1 } };
    s = { ...s, units: { ...s.units, [p.unit]: next } };
    move = next.result ? { kind: 'placed', unit: p.unit, level: next.result.level, how: next.result.how } : next.ded?.deny ? { kind: 'confirm', at: u.levels[d.at] } : { kind: 'down', from: p.level, to: u.levels[d.at - 1], almost: o === 'almost' };
    if (next.result?.how === 'dedicated') {
      const ag = applyAgreement(s, ctx, u);
      s = ag.st;
      if (ag.move) move = ag.move;
    }
  } else {
    const game = recordOutcome(run.game, p.i, o, !!p.confirm, !!p.deny);
    s = { ...s, units: { ...s.units, [p.unit]: { ...run, game, probes: [...run.probes, rec] } } };
    const nm = nextMove(game);
    if (nm.kind === 'confirm') move = { kind: 'confirm', at: u.levels[nm.i] };
    // (a side style's take sends the test to a core level the other way: said as one more check there)
    else if (nm.kind === 'probe' && (isClean(o) ? nm.i < p.i : nm.i > p.i)) move = { kind: 'confirm', at: u.levels[nm.i] };
    else if (nm.kind === 'probe') move = isClean(o) ? { kind: 'up', room: nm.why === 'up-room', to: u.levels[nm.i] } : { kind: 'down', from: p.level, to: u.levels[nm.i], almost: o === 'almost' };
    else move = null; // the stop's line is set when the unit is placed (nextProbe)
  }
  s = withPassive(s, ctx, u, p.level, obs);
  // SPEC-PRESENTATION-MODES (owner 2026-12-18): a Harmony probe missed from the chord symbols is re-probed once, written out
  // on the staff; a learner whose Reading is 2 or more levels below the item gets the diagram up to Level 3, none above
  if (!run.ded && p.presentation === 'symbol' && !isClean(o) && u.modes?.allow.includes('symbol')) {
    const m = symbolReprobeMode(p.level, channelLevel(st, ctx, 'reading'));
    if (m) {
      const { confirm: _c, firstOfUnit: _f, firstOfArea: _a, dedicated: _d, ...base } = p;
      void _c, _f, _a, _d;
      s = { ...s, pending: { ...base, presentation: m, reprobe: true } };
    }
  }
  return { ...s, last: move };
}

/** "Again": the learner's instant retry replaces nothing in the state (the same pending probe is taken again). */
export const again = (st: TestState): TestState => st;

/** §5.4: a catalogue change restarts only the unfinished units. */
export function onCatalogue(st: TestState, catalogue: string): TestState {
  if (st.catalogue === catalogue) return st;
  const units: Record<string, UnitRun> = {};
  for (const [k, r] of Object.entries(st.units)) if (r.result) units[k] = r;
  return { ...st, catalogue, units, pending: null };
}

/** Units placed, still to go (in this scope's queue), and the minutes left of the sitting (§6.3 progress line). */
export function progressOf(st: TestState, ctx: TestCtx): { done: number; toGo: number; minLeft: number; parts: number; first: boolean } {
  const um = unitMap(ctx);
  const done = st.queue.filter((k) => st.units[k]?.result && st.units[k].result!.how !== 'notReached').length;
  const toGo = st.queue.filter((k) => !st.units[k]?.result).length;
  const est = st.queue.filter((k) => !st.units[k]?.result).reduce((n, k) => n + TAKES_PER_UNIT * ctx.secondsOf(um.get(k)!), 0);
  const e = toGo ? testEstimateOfSec(est) : { minutes: 0, parts: 1 };
  return { done, toGo, minLeft: e.minutes, parts: e.parts, first: st.takes === 0 };
}

/** Every unit's result for the result screen: the probed, the fixed (practice / not measured) and the not reached. */
export function resultsOf(st: TestState): Record<string, UnitResult> {
  const out: Record<string, UnitResult> = { ...st.fixed };
  for (const [k, r] of Object.entries(st.units)) if (r.result) out[k] = r.result;
  return out;
}

/** A deterministic seed for a new test. */
export const testSeed = (salt: string): string => String(hashOf('lt', salt));
