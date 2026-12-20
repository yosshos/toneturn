// The Ear course's level test on the ONE level-test engine (docs/SPEC-LEVEL-TEST-ADAPTIVE.md v0.4 §2.1, §5.1, §6.1;
// §12: the Ear search of placement.ts is gone). The units are the registry's Ear units (testUnits('ear'): the seven
// areas' rating skills, levels = the area's content tiers); the bracket, seeds, area agreement, scopes and order are
// engine/levelTest/run.ts. This file is only the Ear host's glue: one probe = EAR_PROBE_Q questions of the skill's
// ladder rung nearest the tier's anchor difficulty (earTierAnchor); clean = all right, almost = one wrong, else miss; the
// result sets each skill's rating from its placed tier through the same anchor table (§6.1, at SET_AT of the tier band).
// The test runs inside the Ear question screen (Lesson) as a generated session: the state is replayed from the answered
// questions (deterministic), so a reload resumes at the same probe. Pure.

import type { LessonDef, Question, SkillId } from './lesson';
import type { SessionState } from './session';
import { EDGE, LADDERS, ladderOf, PLACEMENT_EVIDENCE, SET_AT } from './placement';
import { earTierAnchor, earTierOfRating } from './earPlacedTier';
import { earAreaOfSkill, type EarArea } from './earAreas';
import { testEdges, testUnits } from './testUnits';
import { nextProbe, nextSitting, openLevelTest, recordTake, resultsOf, type ResultHow, type TestCtx, type TestState } from './levelTest/run';
import type { Outcome, Scope, TestUnit } from './levelTest/types';

/** §5.1: questions per Ear probe: 3 when the question has ≥ 4 choices, 4 when it has 2–3 (a 2-choice 3/3 is a lucky
 *  clean 12.5 % of the time, 4/4 6 %). **guess** */
export const earProbeQ = (choices: number): number => (choices > 0 && choices < 4 ? 4 : 3);

/** The lesson fields the Ear level test carries (a generated `placement` lesson). */
export type EarTestLessonDef = LessonDef & {
  /** §2.3: what the test covers (whole course, some areas, some skills). */
  placementScope?: Scope;
  /** Ratings of skills already measured (each unit starts one level below the tier they read as, §4.2 item 1). */
  placementPriors?: Partial<Record<SkillId, number>>;
  /** SPEC-JAZZ-FOLD: the jazz pack is closed in the course — no jazz rungs. */
  placementNoJazz?: boolean;
};

const ID = /^p:([a-z-]+):(\d+):(\d+)$/;
const parse = (q: Question): { skill: SkillId; rung: number } | null => {
  const m = ID.exec(q.id);
  return m ? { skill: m[1] as SkillId, rung: Number(m[2]) } : null;
};

/** The Ear units that can be probed here: a skill with a ladder (else "measured in practice"). */
export function earTestUnits(): TestUnit[] {
  return testUnits('ear').map((u) => (LADDERS[u.sub as SkillId] ? u : { ...u, probe: false }));
}

/** The rung (1-based) of a skill's ladder nearest the tier's anchor difficulty. */
export function rungOfTier(skill: SkillId, tier: number, noJazz = false): number {
  const area = earAreaOfSkill(skill) as EarArea | undefined;
  const target = area ? earTierAnchor(area, tier) : null;
  const L = ladderOf(skill, noJazz);
  if (target === null) return 1;
  let best = 0;
  L.forEach((x, i) => {
    if (Math.abs(x.difficulty - target) < Math.abs(L[best].difficulty - target)) best = i;
  });
  return best + 1;
}

function ctxOf(l: EarTestLessonDef, units: readonly TestUnit[]): TestCtx {
  const priors = l.placementPriors ?? {};
  return {
    units,
    edges: testEdges(units),
    known: (k) => {
      const r = priors[k as SkillId];
      const area = earAreaOfSkill(k) as EarArea | undefined;
      return r === undefined || !area ? null : earTierOfRating(area, r);
    },
    // owner 2026-12-20 (§4.6): the Ear course's accumulated rating of a skill is its own practice evidence — sibling agreement
    // places a skill only with it (its tier at least the agreed one); a skill with none is probed
    practice: (k) => {
      const r = priors[k as SkillId];
      const area = earAreaOfSkill(k) as EarArea | undefined;
      return r === undefined || !area ? null : earTierOfRating(area, r);
    },
    knownArea: () => null,
    selfLevel: null,
    cleanSteps: new Set(),
    use: { takes: {} },
    keysOf: () => [],
    secondsOf: () => 25,
  };
}

const scopeOf = (l: EarTestLessonDef): Scope => l.placementScope ?? (l.placementSkills?.length ? { kind: 'units', units: l.placementSkills } : { kind: 'course' });

export interface EarReplay {
  st: TestState;
  ctx: TestCtx;
  /** The probe being asked: its skill, rung, questions per probe and how many are answered. */
  cur: { skill: SkillId; tier: number; rung: number; q: number; answered: number; wrong: number } | null;
  /** Answers per unit (for the result's `asked`). */
  asked: Record<string, number>;
}

/** Replay the test from the answered questions (deterministic: the engine's seed is fixed per lesson). */
export function replayEarTest(s: Pick<SessionState, 'lesson' | 'records'>, upTo = s.lesson.questions.length): EarReplay {
  const l = s.lesson as EarTestLessonDef;
  // a skipped section, or a skipped question (Skip: "not this one"), leaves its skill out of the test (not measured)
  const skipped = new Set<SkillId>(l.placementSkipped ?? []);
  s.lesson.questions.slice(0, upTo).forEach((q, i) => {
    const p = parse(q);
    if (p && s.records[i]?.outcome === 'skipped') skipped.add(p.skill);
  });
  const units0 = earTestUnits();
  const scope = scopeOf(l);
  // a skipped skill is out of the test: its unit is not probed (and not shown as a result)
  const units = units0.filter((u) => !skipped.has(u.key as SkillId));
  const ctx = ctxOf(l, units);
  const answers = s.lesson.questions.slice(0, upTo).flatMap((q, i) => {
    const r = s.records[i];
    const p = parse(q);
    if (!p || !r || r.outcome === 'pending' || skipped.has(p.skill)) return [];
    return [{ skill: p.skill, right: r.outcome === 'correct', choices: q.choices?.length ?? 0 }];
  });
  let st = openLevelTest(scope, ctx, { seed: 'ear', catalogue: 'ear' });
  const asked: Record<string, number> = {};
  let k = 0;
  for (let guard = 0; guard < 400; guard++) {
    let step = nextProbe(st, ctx);
    if (step.kind === 'sitting-end') step = nextProbe(nextSitting(step.state), ctx); // the Ear test fits one sitting (§5.4)
    st = step.state;
    if (step.kind !== 'probe') return { st, ctx, cur: null, asked };
    const p = step.probe;
    const skill = p.unit as SkillId;
    const mine: { right: boolean; choices: number }[] = [];
    while (k < answers.length && answers[k].skill === skill) {
      mine.push(answers[k]);
      k++;
      const q = earProbeQ(mine[0].choices);
      const wrong = mine.filter((x) => !x.right).length;
      if (mine.length >= q || wrong >= 2) break;
    }
    const q = earProbeQ(mine[0]?.choices ?? 0);
    const wrong = mine.filter((x) => !x.right).length;
    if (mine.length < q && wrong < 2) return { st, ctx, cur: { skill, tier: p.level, rung: rungOfTier(skill, p.level, !!l.placementNoJazz), q, answered: mine.length, wrong }, asked };
    asked[skill] = (asked[skill] ?? 0) + mine.length;
    const o: Outcome = wrong === 0 ? 'clean' : wrong === 1 && mine.length >= q ? 'almost' : 'miss';
    st = recordTake(st, ctx, o);
  }
  return { st, ctx, cur: null, asked };
}

const makeItem = (skill: SkillId, rung: number, seed: number, n: number): Question => LADDERS[skill]![rung - 1].make(n > 1 ? seed + n * 7919 : seed, `p:${skill}:${rung}:${n}`);

/** §2.3: open the Ear test of a scope (the generated lesson with its first question). Null: nothing to probe. */
export function earTestLesson(seed: number, o: { scope?: Scope; skills?: SkillId[] | null; priors?: Partial<Record<SkillId, number>>; noJazz?: boolean; skipped?: readonly SkillId[] } = {}): LessonDef | null {
  const priors = o.priors && Object.keys(o.priors).length ? o.priors : undefined;
  const scope: Scope = o.scope ?? (o.skills?.length ? { kind: 'units', units: o.skills } : { kind: 'course' });
  const inScope = earTestUnits().filter((u) => u.probe && (scope.kind === 'course' || (scope.kind === 'area' ? scope.areas.includes(u.area) : scope.units.includes(u.key))));
  const def: EarTestLessonDef = {
    id: 'placement', version: 4, skill: 'degrees', scoring: { xpPerCorrect: 5, attemptLimit: 1 }, intro: [], questions: [],
    placementSkills: inScope.map((u) => u.key as SkillId), placementScope: scope, ...(o.skipped?.length ? { placementSkipped: [...o.skipped] } : {}), ...(priors ? { placementPriors: priors } : {}), ...(o.noJazz ? { placementNoJazz: true } : {}),
  };
  const r = replayEarTest({ lesson: def, records: [] });
  if (!r.cur) return null;
  def.questions = [makeItem(r.cur.skill, r.cur.rung, seed, 1)];
  return def;
}

/** After each answer: the answered questions, plus the next one (none = the test is over). */
export function adaptEarTest(s: SessionState, seed: number): Question[] {
  const answered = s.lesson.questions.slice(0, s.index + 1);
  const r = replayEarTest({ lesson: { ...s.lesson, questions: answered }, records: s.records });
  if (!r.cur) return answered;
  return [...answered, makeItem(r.cur.skill, r.cur.rung, seed, answered.length + 1)];
}

/** The Ear host's progress strip: per unit in scope, placed / by agreement / now / left. */
export interface EarTestRow {
  skill: SkillId;
  /** placed by its own probes / with its area (agreement) / not measured here / still to come. */
  role: 'placed' | 'derived' | 'practice' | 'open';
  done: boolean;
  asked: number;
}
export function earTestPlan(s: Pick<SessionState, 'lesson' | 'records'>): { skills: EarTestRow[]; current: SkillId | null } {
  const r = replayEarTest(s);
  const res = resultsOf(r.st);
  const skills = (s.lesson.placementSkills ?? []).map((k): EarTestRow => {
    const x = res[k];
    const role = !x ? 'open' : x.how === 'agreed' ? 'derived' : x.how === 'practice' || x.how === 'notMeasured' || x.how === 'notReached' ? 'practice' : 'placed';
    return { skill: k, role, done: !!x, asked: r.asked[k] ?? 0 };
  });
  return { skills, current: r.cur?.skill ?? null };
}

export interface EarTestResult {
  skill: SkillId;
  /** The rating to SET: SET_AT of the placed tier's band (§6.1). */
  rating: number;
  /** The placed tier (null: just starting). */
  tier: number | null;
  /** Answers asked in this skill (0 = placed with its area). */
  asked: number;
  low: number;
  high: number;
  /** Placed with its area (agreement, §4.6), not asked. */
  derived: boolean;
  how: ResultHow;
  /** Evidence credited to the set rating (RatingEvent `setN`) and the fast-K window after it (`fast`). */
  n: number;
  fast: number;
}

/** §6.1: each skill's rating from its placed tier through the one anchor table (the tier's band, set at SET_AT). */
export function earTestResults(s: Pick<SessionState, 'lesson' | 'records'>): EarTestResult[] {
  const r = replayEarTest(s);
  const res = resultsOf(r.st);
  const out: EarTestResult[] = [];
  for (const u of r.ctx.units) {
    const x = res[u.key];
    if (!x || (x.level === null && x.how !== 'just')) continue;
    const area = u.area as EarArea;
    const skill = u.key as SkillId;
    const at = (t: number): number | null => earTierAnchor(area, t);
    let low: number;
    let high: number;
    if (x.level === null) {
      const first = at(u.levels[0]);
      if (first === null) continue;
      low = first - EDGE;
      high = first;
    } else {
      const i = u.levels.indexOf(x.level);
      const a = at(x.level);
      if (a === null) continue;
      low = a;
      high = i >= 0 && i + 1 < u.levels.length ? (at(u.levels[i + 1]) ?? a + EDGE) : a + EDGE;
    }
    const derived = x.how === 'agreed';
    const role = derived ? 'derived' : x.how === 'seed' ? 'follow' : 'anchor';
    out.push({ skill, rating: Math.round(low + SET_AT * (high - low)), tier: x.level, asked: r.asked[skill] ?? 0, low: Math.round(low), high: Math.round(high), derived, how: x.how, n: PLACEMENT_EVIDENCE[role], fast: PLACEMENT_EVIDENCE.fast });
  }
  // Rhythmic precision, from the rhythm-reading taps (patterns played right): a steadier hand at a higher reading level
  // rates higher (`timing` is measured inside the rhythm-reading probes, not a unit of its own).
  const taps = s.lesson.questions
    .map((q, i) => ({ q, a: s.records[i]?.attempts[0] }))
    .filter(({ q, a }) => q.kind === 'rhythm-read' && /^p:rhythm-reading:/.test(q.id) && a?.correct && a.precision !== undefined);
  if (taps.length) {
    const p = taps.reduce((acc, x) => acc + (x.a!.precision ?? 0), 0) / taps.length;
    const top = Math.max(...taps.map((x) => x.q.difficulty));
    const rr = Math.round(Math.max(800, Math.min(1800, 700 + 700 * p + 0.25 * (top - 900))));
    out.push({ skill: 'timing', rating: rr, tier: null, asked: taps.length, low: rr - EDGE, high: rr + EDGE, derived: false, how: 'own', n: PLACEMENT_EVIDENCE.own, fast: PLACEMENT_EVIDENCE.fast });
  }
  return out;
}
