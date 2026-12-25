// The level test's units per course (docs/SPEC-LEVEL-TEST-ADAPTIVE.md v0.4 §2.1, §3.5, §3.6): the ONE registry function
// `testUnits(course, o)` that the engine (engine/levelTest/) reads. Registry side: this is the only place that knows the
// courses' sub-area tables, the Ear course's areas and skills, and the other courses' areas as units. The engine sees only
// TestUnit data. A new sub-area, step, anchor or passive measure is a data change here or in its table.
//
//   • a course with sub-areas (the piano): subAreasOf (S once, V per chosen track, O in its track), steps = stepsOfSub filtered by track, levels =
//     the content tiers with steps; probe / micBlind / passiveFrom / anchors from the table.
//   • guitar, bass, drums: the course's areas as units (areaMap rankAreaOf), one track.
//   • voice: the voice areas as units (voiceAxisOf), one track; range is `probe: false`.
//   • Ear course: the seven areas' rating skills as units, levels = the area's tiers (earTiers).
// `testEdges(units)`: the hard step edges of the one graph (PREREQ_EDGES, soft and conditional ones out). Pure.

import { anchorFamily, settingSteps } from './levelTest/fit';
import type { CourseId } from './courses';
import { COURSE_DEFS, COURSE_IDS, type HubInst } from './registry';
import { courseLick, courseStored, singsIn } from './registry/owner';
import type { DrillSpec, FamilyId } from './drills/types';
import { generate } from './drills/generate';
import { answerOf } from './drills/channel';
import { earRuleSteps, type EarAnswerRule, type StepAnswer } from './levelTest/earAnswer';
import { families } from './drills/plan';
import { contentTier, countsTowardLevels } from './contentTier';
import { STEP_SUB, SUB_SCOPE, subAreasOf, type SubAreaDef } from './subAreas';
import { FORM_NEW_AT, keySet } from './practice/keySets';
import { stepsOfSub } from './subAreaLevels';
import { offeredInTrack, sideRank, stepInTracks, trackCore } from './tracks';
import { areasOf, channelOfArea, familyOfLevelId, rankAreaOf } from './areaMap';
import { EAR_AREA_DEFS } from './earAreas';
import { earTiers } from './earPlacedTier';
import { PREREQ_EDGES } from './offer/graph';
import { VOICE_FAMILIES } from './voiceFamilies';
import { voiceAxisOf, voiceTierOf, VOICE_COVERAGE_ONLY } from './voiceTier';
import { voiceRungOf } from './voiceTestSteps';
import type { VoiceRange } from './vocal';
import type { TrackId } from './styles';
import type { AnchorDef, StepEdge, TestUnit, UnitStep } from './levelTest/types';

type Inst = HubInst;
/** The Drill hub instrument of a course (the registry), null for Ear and voice. */
export const instOfTestCourse = (c: CourseId): Inst | null => courseStored(c);
/** Every Drill hub instrument (the registry's courses, once each). */
const HUB_INSTS: readonly Inst[] = [...new Set(COURSE_IDS.map((c) => courseStored(c)).filter((x): x is Inst => !!x))];

/** The catalogue's level defs by id (every instrument). */
type LevelRow = { keys?: unknown; level: number; family: string; minor: boolean; specs: readonly Omit<DrillSpec, 'key'>[] };
const LEVELS = new Map<string, LevelRow>();
function levelDef(id: string): LevelRow | undefined {
  if (!LEVELS.size) for (const inst of HUB_INSTS) for (const f of families(inst)) for (const l of f.levels) if (!LEVELS.has(l.id)) LEVELS.set(l.id, { keys: (l as { keys?: unknown }).keys, level: l.level, family: f.id, minor: !!l.specs[0]?.minor, specs: l.specs });
  return LEVELS.get(id);
}
/** How a step is answered (levelTest/earAnswer.ts): on the instrument only when every item of it is (drills/channel.ts
 *  answerOf, read from the item generated in the level's first key). Cached: the content does not change in a session. */
const ANSWERS = new Map<string, StepAnswer>();
export function stepAnswer(stepId: string): StepAnswer {
  let a = ANSWERS.get(stepId);
  if (!a) {
    const l = levelDef(stepId);
    const key = Array.isArray(l?.keys) && typeof l.keys[0] === 'number' ? l.keys[0] : 0;
    a = l && !l.specs.every((sp) => answerOf(generate({ ...sp, key } as DrillSpec)) === 'instrument') ? 'screen' : 'instrument';
    ANSWERS.set(stepId, a);
  }
  return a;
}
/** What a step's take asks for: its hands (a harmonized melody writes the melody, the chords are the player's: both hands), and the
 *  most notes at once. Read from the drill the test would show (the step's first item); cached. */
const SHAPES = new Map<string, { hands: 1 | 2; voices: number }>();
export function stepShape(stepId: string): { hands: 1 | 2; voices: number } {
  let s = SHAPES.get(stepId);
  if (!s) {
    const l = levelDef(stepId);
    const d = l ? generate({ ...l.specs[0], key: Array.isArray(l.keys) && typeof l.keys[0] === 'number' ? l.keys[0] : 0 } as DrillSpec) : null;
    const at = new Map<number, number>();
    for (const n of d?.notes ?? []) at.set(n.beat, (at.get(n.beat) ?? 0) + 1);
    s = { hands: d && (d.goal.hands || new Set(d.notes.map((n) => n.hand)).size > 1) ? 2 : 1, voices: d?.goal.rbr ? Infinity : Math.max(0, ...at.values()) };
    SHAPES.set(stepId, s);
  }
  return s;
}
/** Does the step ask for what the sub-area's skill needs (`testNeeds`)? */
export function asksSkill(d: Pick<SubAreaDef, 'testNeeds'>, stepId: string): boolean {
  const need = d.testNeeds;
  if (!need) return true;
  const s = stepShape(stepId);
  return s.hands >= (need.hands ?? 1) && s.voices >= (need.voices ?? 1);
}
/** May a take of the step set the level of the sub-area in the level test? Its track's core, and what the skill needs. */
export const setsLevel = (d: Pick<SubAreaDef, 'testNeeds'>, stepId: string): boolean => trackCore(stepId) && asksSkill(d, stepId);
/**
 * The unit's steps with their part in setting a level (UnitStep.sets). A level with no core step is served by a side style that asks
 * for the same skill, the nearest one to the core first (tracks.ts sideRank), marked 'side'; a level with neither stays a gap.
 */
function withSets(d: Pick<SubAreaDef, 'testNeeds'>, steps: readonly UnitStep[]): UnitStep[] {
  const core = new Set(steps.filter((s) => setsLevel(d, s.id)).map((s) => s.level));
  const best = new Map<number, number>();
  for (const s of steps) if (!core.has(s.level) && !trackCore(s.id) && asksSkill(d, s.id)) best.set(s.level, Math.min(best.get(s.level) ?? 9, sideRank(s.id)));
  return steps.map((s) => {
    if (setsLevel(d, s.id)) return s;
    return { ...s, sets: !trackCore(s.id) && asksSkill(d, s.id) && best.get(s.level) === sideRank(s.id) ? ('side' as const) : (false as const) };
  });
}
/** The keys a step can be asked in ([] = keyless: drums, untimed by-ear calls with no key list). */
export function stepKeys(stepId: string): number[] {
  const k = levelDef(stepId)?.keys;
  return Array.isArray(k) ? k.filter((x): x is number => typeof x === 'number') : [];
}
/**
 * The keys a level test may probe a step in at a level (owner 2026-12-21: the first probe was in A♭, a key the level's set
 * does not hold): the step's keys that are in the sub-area's key set for that level (practice/keySets.ts: the keys the
 * promotion to the level needs), in the set's order (C first), for the step's own form (a minor step: the minors). A step
 * outside the piano's key-based sub-areas (not in STEP_SUB, or key-free), or one whose keys miss the set, keeps its own keys.
 */
export function stepKeysAt(stepId: string, level: number): number[] {
  const all = stepKeys(stepId);
  const sub = STEP_SUB[stepId];
  if (!all.length || !sub) return all;
  const set = keySet(sub, level, levelDef(stepId)?.minor ? 'minor' : 'major', FORM_NEW_AT[stepId]);
  const inSet = set.filter((k) => all.includes(k));
  return inSet.length ? inSet : all;
}
const familyOf = (id: string): string => levelDef(id)?.family ?? familyOfLevelId(id);

/**
 * §3.5 registry rule for units without declared anchors: two family chains over the unit's levels. The first chain
 * takes, level by level, the family with the most steps in the unit that has a step there; the second prefers a family
 * the first chain does not hold. A level where only one family has steps is an `anchorGap` (reported by sweep 7m).
 */
export function defaultAnchors(steps: readonly UnitStep[], levels: readonly number[]): { anchors: AnchorDef[]; gap: number[] } {
  const count = new Map<string, number>();
  for (const s of steps) count.set(s.family, (count.get(s.family) ?? 0) + 1);
  const famsAt = (L: number): string[] => [...new Set(steps.filter((s) => s.level === L).map((s) => s.family))].sort((a, b) => (count.get(b) ?? 0) - (count.get(a) ?? 0) || a.localeCompare(b));
  // a chain: level by level, a family not used by an earlier chain first (the most steps), else the most-steps family
  const chain = (used: ReadonlySet<string>): string[] => {
    const out: string[] = [];
    for (const L of levels) {
      const at = famsAt(L);
      if (at.some((f) => out.includes(f) && !used.has(f))) continue;
      const pick = at.find((f) => !used.has(f)) ?? (at.some((f) => out.includes(f)) ? undefined : at[0]);
      if (pick && !out.includes(pick)) out.push(pick);
    }
    return out;
  };
  // chains until every family is in one (§3.5 cover), at most ANCHOR_MAX
  const anchors: AnchorDef[] = [];
  const used = new Set<string>();
  while (anchors.length < ANCHOR_MAX && [...count.keys()].some((f) => !used.has(f))) {
    const c = chain(used);
    if (!c.length || !c.some((f) => !used.has(f))) break;
    anchors.push({ id: `a${anchors.length + 1}`, families: c });
    for (const f of c) used.add(f);
  }
  // a gap: a level where the anchors do not play two different families (the first of each chain with a step there)
  const firstAt = (a: AnchorDef, L: number): string | null => anchorFamily({ steps, anchors }, a, L);
  const gap = levels.filter((L) => new Set(anchors.map((a) => firstAt(a, L)).filter(Boolean)).size < 2);
  return { anchors, gap };
}
/** §3.5: at most this many default anchor chains per unit. */
const ANCHOR_MAX = 12;

/** The step's load inside its level (§3.2): its catalogue level number (the path order inside a family). */
const loadOf = (id: string): number => levelDef(id)?.level ?? 0;

function makeUnit(base: Omit<TestUnit, 'levels' | 'anchors' | 'anchorGap'>, declared?: readonly AnchorDef[]): TestUnit {
  // the unit's levels and anchors are those of the steps that may set a level (UnitStep.sets)
  const steps = settingSteps(base.steps);
  const levels = [...new Set(steps.map((s) => s.level))].sort((a, b) => a - b);
  const d = defaultAnchors(steps, levels);
  const anchors = declared?.length ? [...declared] : d.anchors;
  // a level where the anchors used do not play two different families (declared anchors: their own gaps)
  const gap = declared?.length ? levels.filter((L) => new Set(anchors.map((a) => anchorFamily({ steps, anchors }, a, L)).filter(Boolean)).size < 2) : d.gap;
  return { ...base, levels, anchors, ...(gap.length ? { anchorGap: gap } : {}) };
}

export interface TestUnitOpts {
  /** The learner's chosen tracks (piano); default both. */
  tracks?: readonly TrackId[];
  /** The step is shown to this learner (verified content, add-ons, the jazz pack, mic-measurable). Default all. */
  stepOk?: (stepId: string) => boolean;
  /** The input is a microphone (micBlind units are "not measured on this input"). */
  mic?: boolean;
  /** How the by-ear units are answered (levelTest/earAnswer.ts); default the course's registry rule (entry.levelTestEar). */
  earAnswer?: EarAnswerRule;
  /** Voice: the singer's range (a step is probed only with an item one take can judge in it). */
  voiceRange?: VoiceRange | null;
}

/** Dimensions a step exercises (a dedicated passive take needs one; other takes count toward it), from the level's
 *  own content tags. */
function dimsOf(stepId: string, sub: string): string[] {
  const out: string[] = [];
  if (/swing|jazz|bebop|harris|comp/i.test(stepId)) out.push('swing');
  if (/rhythm|synco|comp|organ/i.test(stepId)) out.push('syncopation');
  if (sub === 'oddmeter') out.push('oddmeter');
  if (sub === 'pedal') out.push('pedal');
  if (sub === 'balance') out.push('balance');
  if (sub === 'dynamics') out.push('dyn-contrast');
  if (sub === 'articulation') out.push('art-contrast');
  return out;
}

/** §3.5: a sub-area's declared anchors leave its other families out, each exempt with the row's `anchorRest` reason. */
function restExempt(d: SubAreaDef, steps: readonly UnitStep[]): Record<string, string> {
  if (!d.anchors || !d.anchorRest) return {};
  const covered = new Set(d.anchors.flatMap((a) => a.families));
  return Object.fromEntries([...new Set(steps.map((s) => s.family))].filter((f) => !covered.has(f)).map((f) => [f, d.anchorRest!]));
}

/** The families none of whose steps may set a level here: no anchor plays them. */
function sideExempt(steps: readonly UnitStep[]): Record<string, string> {
  const sets = new Set(settingSteps(steps).map((s) => s.family));
  return Object.fromEntries([...new Set(steps.map((s) => s.family))].filter((f) => !sets.has(f)).map((f) => [f, 'owner 2026-12-24: a side style of the track, or one hand or a melody alone, never sets a level (setsLevel)']));
}

function subUnits(course: CourseId, o: TestUnitOpts): TestUnit[] {
  const tracks = o.tracks?.length ? o.tracks : (['classical', 'jazz'] as TrackId[]);
  const ok = o.stepOk ?? (() => true);
  const out: TestUnit[] = [];
  let order = 0;
  const unitFor = (d: SubAreaDef, track: TrackId | null): TestUnit => {
    // only the steps the learner is offered: a classical-only test asks no jazz scale and no jazz Touch form (owner 2026-12-22)
    const ids = stepsOfSub(d.id).filter((id) => ok(id) && stepInTracks(id, tracks) && (track ? offeredInTrack(id, track) : tracks.some((t) => offeredInTrack(id, t))));
    const all: UnitStep[] = ids.flatMap((id) => {
      const t = contentTier(id);
      return t !== null && countsTowardLevels(t) ? [{ id, level: t, family: familyOf(id), load: loadOf(id), dims: dimsOf(id, d.id) }] : [];
    });
    const steps = withSets(d, earRuleSteps(all, channelOfArea(d.area), o.earAnswer ?? 'any', stepAnswer));
    return makeUnit(
      {
        key: track ? `${d.id}@${track}` : d.id,
        sub: d.id,
        area: d.area,
        track,
        order: order++,
        name: d.name,
        steps,
        probe: d.probe !== false,
        micBlind: !!(o.mic && d.micBlind),
        gates: d.gates,
        // a piece area (Repertoire, its Pieces, Études, Standards): never tested, never placed
        repertoire: d.area === 'repertoire',
        ...(channelOfArea(d.area) ? { channel: channelOfArea(d.area)! } : {}),
        ...(d.first !== null ? { first: d.first } : {}),
        ...(d.passiveFrom ? { passiveFrom: d.passiveFrom } : {}),
        ...(d.modes ? { modes: d.modes } : {}),
        ...(d.anchorExempt || d.anchorRest || steps.some((s) => s.sets === false) ? { anchorExempt: { ...sideExempt(steps), ...restExempt(d, steps), ...(d.anchorExempt ?? {}) } } : {}),
        ...(d.testConfirm ? { confirmBy: d.testConfirm } : {}),
      },
      d.anchors,
    );
  };
  for (const d of subAreasOf(course)) {
    const sc = SUB_SCOPE[d.id];
    if (sc.kind === 'S') out.push(unitFor(d, null));
    else if (sc.kind === 'O') {
      if (sc.track && tracks.includes(sc.track)) out.push(unitFor(d, sc.track));
    } else for (const t of tracks) out.push(unitFor(d, t));
  }
  // a V unit of one chosen track is the course's only lane: one track = no track suffix in its key
  return tracks.length === 1 ? out.map((u) => (u.track ? { ...u, key: u.sub } : u)) : out;
}

function areaUnits(course: CourseId, inst: Inst, o: TestUnitOpts): TestUnit[] {
  const ok = o.stepOk ?? (() => true);
  let order = 0;
  return areasOf(course).map((a) => {
    const all: UnitStep[] = families(inst).flatMap((f) =>
      f.levels.flatMap((l) => {
        if (!ok(l.id) || rankAreaOf(course, f.id, l.id) !== a.id) return [];
        const t = contentTier(l.id);
        return t !== null && countsTowardLevels(t) ? [{ id: l.id, level: t, family: f.id, load: l.level }] : [];
      }),
    );
    const steps = earRuleSteps(all, channelOfArea(a.id), o.earAnswer ?? 'any', stepAnswer);
    return makeUnit({ key: a.id, sub: a.id, area: a.id, track: null, order: order++, name: { en: a.name, he: a.name }, steps, probe: true, micBlind: false, gates: true, repertoire: !!a.repertoire, ...(channelOfArea(a.id) ? { channel: channelOfArea(a.id)! } : {}) });
  });
}

function voiceUnits(o: TestUnitOpts): TestUnit[] {
  let order = 0;
  const ok = (ref: number): boolean => (o.stepOk ?? (() => true))(`vocal:${ref}`) && (!o.voiceRange || !!voiceRungOf(ref, o.voiceRange));
  return areasOf('voice').map((a) => {
    const steps: UnitStep[] = VOICE_FAMILIES.filter((f) => !VOICE_COVERAGE_ONLY.has(f.id)).flatMap((f) => f.refs.flatMap((ref) => (voiceAxisOf(ref) === a.id && ok(ref) ? [{ id: `vocal:${ref}`, level: voiceTierOf(`vocal:${ref}`), family: f.id, load: ref }] : [])));
    return makeUnit({ key: a.id, sub: a.id, area: a.id, track: null, order: order++, name: { en: a.name, he: a.name }, steps, probe: a.id !== 'range', micBlind: false, gates: true, repertoire: !!a.repertoire });
  });
}

/** §2.1: Ear skills one probe cannot judge (absolute pitch, timbre): "measured in practice". */
const EAR_NOT_PROBED: ReadonlySet<string> = new Set(['absolute', 'timbre']);

function earUnits(): TestUnit[] {
  let order = 0;
  return EAR_AREA_DEFS.flatMap((a) =>
    a.skills.map((skill) => {
      // a skill's levels are its area's tiers; one probe = EAR_PROBE_Q questions of the skill's generator at the tier
      const steps: UnitStep[] = earTiers(a.id).map((t) => ({ id: `ear:${skill}@${t}`, level: t, family: skill, load: t }));
      return makeUnit({ key: skill, sub: skill, area: a.id, track: null, order: order++, name: { en: skill, he: skill }, steps, probe: !EAR_NOT_PROBED.has(skill), micBlind: false, gates: true, repertoire: false }, [{ id: 'gen', families: [skill] }]);
    }),
  );
}

/** §2.1: the units of a course's level test. */
export function testUnits(course: CourseId, o: TestUnitOpts = {}): TestUnit[] {
  return unitsOf(course, { earAnswer: COURSE_DEFS[course].entry.levelTestEar, ...o });
}
/** By what the course is made of: by sub-area where it has them, by skill in a course with no drills (Ear), by the sung levels in a sung
 *  course, else by area. */
function unitsOf(course: CourseId, o: TestUnitOpts): TestUnit[] {
  if (subAreasOf(course).length) return subUnits(course, o);
  if (singsIn(course)) return voiceUnits(o);
  const inst = courseStored(course);
  return inst ? areaUnits(course, inst, o) : earUnits();
}

/** §2.2: the hard step edges of the one graph between the units' steps (`tech:` nodes; a family `*` expanded). */
export function testEdges(units: readonly TestUnit[]): StepEdge[] {
  const steps = new Set(units.flatMap((u) => u.steps.map((s) => s.id)));
  const expand = (node: string, except: readonly string[] = []): string[] => {
    const id = node.replace(/^tech:/, '');
    if (id === node && !node.startsWith('vocal:')) return [];
    if (!id.endsWith('*')) return steps.has(id) || steps.has(node) ? [steps.has(id) ? id : node] : [];
    const fam = id.slice(0, -1).replace(/-$/, '');
    const ex = new Set(except.map((x) => x.replace(/^tech:/, '')));
    return [...steps].filter((s) => familyOf(s) === fam && !ex.has(s));
  };
  const out: StepEdge[] = [];
  for (const e of PREREQ_EDGES) {
    if (e.strength === 'soft' || e.when || e.appliesTo) continue;
    const from = e.from.flatMap((f) => (f.node.endsWith('*') ? [] : expand(f.node)));
    if (!from.length || from.length !== e.from.length) continue;
    for (const to of expand(e.to, e.except ?? [])) out.push({ to, from });
  }
  return out;
}

/** The families with a step in the course's tested units (the old strands' families: migration and re-test areas). */
export function testFamilies(course: CourseId, o: TestUnitOpts = {}): Set<string> {
  return new Set(testUnits(course, o).flatMap((u) => u.steps.map((s) => s.family)));
}

/** §2.1: families a microphone cannot measure (the registry's micBlind sub-areas; replaces MIC_BLIND_FAMILIES). */
export function micBlindFamily(f: string): boolean {
  return testUnits('keys', { mic: true }).some((u) => u.micBlind && u.steps.some((s) => s.family === f) && u.steps.every((s) => s.family !== f || micBlindStep(s.id)));
}
const MIC_BLIND_STEPS = new Map<string, boolean>();
function micBlindStep(id: string): boolean {
  if (!MIC_BLIND_STEPS.size) for (const u of testUnits('keys', { mic: true })) for (const s of u.steps) MIC_BLIND_STEPS.set(s.id, (MIC_BLIND_STEPS.get(s.id) ?? true) && u.micBlind);
  return MIC_BLIND_STEPS.get(id) ?? false;
}

/**
 * §6.1, §13 "Stored results": the family starts a test's placed units imply (the start engine's prior, the hollow
 * "Placed" marks): per family, one past the longest run of its levels (by number, from the first) whose content tier is
 * at or below the level of a placed unit holding them. Never above what the units placed (low bias).
 */
export function unitStarts(course: CourseId, run: { units: readonly { level: number | null; families: readonly string[]; how: string }[] }): Partial<Record<FamilyId, number>> {
  const inst = instOfTestCourse(course);
  const placedOf = new Map<string, number>();
  for (const u of run.units) if (u.level !== null) for (const f of u.families) placedOf.set(f, Math.max(placedOf.get(f) ?? 0, u.level));
  if (!inst && courseLick(course)) {
    // the one course with licks but no stored hub instrument: voice
    // a voice family starts after its leading levels at or below the placed tier (1-based places in the family)
    const out: Record<string, number> = {};
    for (const f of VOICE_FAMILIES) {
      const P = placedOf.get(f.id);
      if (P === undefined) continue;
      let k = 0;
      while (k < f.refs.length && voiceTierOf(`vocal:${f.refs[k]}`) <= P) k++;
      if (k > 0) out[f.id] = Math.min(k + 1, f.refs.length);
    }
    return out as Partial<Record<FamilyId, number>>;
  }
  if (!inst) return {};
  const out: Partial<Record<FamilyId, number>> = {};
  for (const f of families(inst)) {
    const P = placedOf.get(f.id);
    if (P === undefined) continue;
    let start = 1;
    for (const l of [...f.levels].sort((a, b) => a.level - b.level)) {
      const t = contentTier(l.id);
      if (t !== null && t > P) break;
      start = l.level + 1;
    }
    out[f.id] = Math.min(start, Math.max(...f.levels.map((l) => l.level)));
  }
  return out;
}
