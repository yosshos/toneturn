// Sub-areas, per course: the lookups over each course's own table (courseContent.ts; the piano's rows are in pianoSubs.ts, the other
// courses' are empty until written). (docs/SPEC-PRACTICE-BY-SUBAREA.md v2 §3.1, §6.1, chunk B0; docs/PIANO-SUBAREAS.md §1, §6 and its
// appendix; docs/AUDIT-BY-EAR.md §4.1, §6.1 and §7.3 for By ear). Pure data plus lookups, no engine imports, so the key
// session, the level test and the promotion code can read it later without an import cycle.
//
// API:
//   • `subAreasOf(course)` (ordered as SPEC §6), `SUB_AREA[id]`: area, first required level, key kind, whether it gates, names. A sub-area
//     id is one course's (stored records name it); an area id is shared by courses, so a list by area asks the course.
//   • `SUB_AREAS`: the list the sub-area screens show (the piano's, until the ui half of AUDIT-UNIFY-FINAL W6 passes its course).
//   • `STEP_SUB[levelId]`: every shown drill step of a course with sub-areas → exactly ONE sub-area (the piano's: tests/subAreas.test.ts).
//   • `subOf(stepOrExerciseId)`: a step's sub-area (a rung `<levelId>#r<t>` reads its level; an `xfer:<family>:<tier>`
//     record reads its family when the whole family sits in one sub-area); undefined = a step of no sub-area.
//   • `SUB_SCOPE` (SPEC-TRACKS §2: S / V / O per sub-area), `scopeOf`, `subInTrack`.
//   • `firstLevelOf(sub, track)`, `gatingSubs(level, track)`: the sub-areas a promotion to `level` needs in a track.
// The step lists and the learner's level in a sub-area are in subAreaLevels.ts (they read contentTier and axisRank).
//
// No two layers (B0 decision). STEP_SUB is the one step → sub-area table; a step's area is SUB_AREA[sub].area. The live
// area rank still reads axes.ts (AXES families + LEVEL_HOME, axisOfFamily) and techniqueAreas.ts (techSubOf) until the
// promotion chunk switches it to sub-areas: switching here would move 125 steps between areas and change every golden.
// tests/subAreas.test.ts pins the difference step by step (the PIANO-SUBAREAS moves), so the two cannot drift apart:
// a new step must agree with axisOfFamily or be added to that list on purpose; the promotion chunk deletes the list.
// (2026-12-23: a drill step of a piece area's family already ranks where its sub-area is, areaMap.ts rankAreaOf: no area reads
// its pass otherwise.)
// The family is a Drills-menu container only: it never decides a sub-area (a step not in STEP_SUB has none).

import { FIRST_DEFAULT_TRACK, hasTracks, type TrackId } from './styles';
import type { CourseId } from './courses';
import { COURSE_CONTENT, type SubId } from './courseContent';
import { BOUNDARY_DEFAULTS } from './registry/owner';
import { AXIS_INFO, type ExprAxis } from './drills/expr';
import type { AnchorDef, PassiveFrom } from './levelTest/types';
import type { ModesDef } from './presentationMode';
import type { PianoAreaId, PianoSubId } from './pianoSubs';

export type { PianoAreaId, PianoSubId, SubId };
/** The area a sub-area sits in: one of its course's (areaMap.ts). */
export type AreaIdOfSub = PianoAreaId;

/** SPEC §3.1: key-based (a pass counts per key, promotion needs K(L)); key-free (Touch, Time: the key is not tested);
 *  fresh (a new item each take: sight-reading, play back, sing); outside (Repertoire: a piece has its own key). */
export type SubKeyKind = 'key' | 'free' | 'fresh' | 'outside';

export interface SubAreaDef {
  id: SubId;
  area: AreaIdOfSub;
  /** The first level whose promotion needs it (null: never required). Below it the steps are practice and credit. An O
   *  sub-area (SUB_SCOPE) is never required in the other track (SPEC-TRACKS §3). */
  first: number | null;
  keyKind: SubKeyKind;
  /** The key table a key-based sub-area reads (practice/keySets.ts); absent = the scale keys (T). */
  keys?: 'T' | 'H' | 'I' | 'R';
  /** False = credit only at every level, never part of a gate (`sing`, AUDIT-BY-EAR §7.3). */
  gates: boolean;
  /** B3b (owner 2026-12-12, SPEC-SIGHT-READING-LADDER §1.3 / §9.2): a key-based sub-area with FRESH content on every
   *  take (Sight-reading, melody and harmony by ear): promotion needs its key set like a scale, but it keeps its own
   *  rotation in By key (the session's fresh slot) and never holds a key round open (SPEC-PRACTICE-BY-SUBAREA §3.4). */
  fresh?: boolean;
  /** SPEC-REHARM v2 §11.1: served in the day's key like the fresh slot, it never holds a key round open (the round's owed
   *  list skips it). Gating and key sets are unchanged (it is NOT `fresh`: red team #1). */
  roundFree?: boolean;
  /** SPEC-SOLO-PIANO v0.6 §10.2 item 2: from this level a pass at L needs one clean item at L whose take held the RH (a
   *  melody or line over the LH); waived, shown, where no such item is available at L in the track. */
  rhFrom?: number;
  /** Display name (the area name stays English; the sub-area name is translated). */
  name: { en: string; he: string };
  /** SPEC-LEVEL-TEST-ADAPTIVE §2.1: false = one take cannot judge it (measured in practice). Default true. */
  probe?: boolean;
  /** §2.1: a microphone cannot measure it (replaces TOUCH_FAMILIES / MIC_BLIND_FAMILIES): "not measured on this input". */
  micBlind?: boolean;
  /** §3.6 (owner-approved 2026-12-18): read from every other take of the test; dedicated takes only for `dedicated`. */
  passiveFrom?: PassiveFrom;
  /** What a step must ask for to set a level here in the level test (owner 2026-12-24): both hands, and at least so many notes
   *  sounding at once (a chord). One hand alone, or a melody alone, never sets the level of a skill of two hands or of chords:
   *  the left hand alone of a tune had set Chord melody at Level 6. Absent: the skill is one hand's or one line's by nature. */
  testNeeds?: { hands?: 2; voices?: number };
  /** §3.5: declared anchor chains (families); absent = the registry's default chains (testUnits.ts defaultAnchors). */
  anchors?: readonly AnchorDef[];
  /** §3.5: features or families no anchor covers, with the reason. */
  anchorExempt?: Readonly<Record<string, string>>;
  /** §3.5: with declared `anchors`, the reason every family they leave out is exempt (testUnits names each one). */
  anchorRest?: string;
  /** SPEC-PRESENTATION-MODES §2: the presentation modes a take of this sub-area may use (data; presentationMode.ts
   *  pickMode chooses among them). */
  modes: ModesDef;
  /** SPEC-LEVEL-TEST-ADAPTIVE §4.2 item 6 (TestUnit.confirmBy): the borderline confirmation by tempo. */
  testConfirm?: 'tempo';
}

const COURSES = Object.keys(COURSE_CONTENT) as CourseId[];
/** The sub-areas of a course, in order ([] = it has none yet). */
export const subAreasOf = (course: CourseId): readonly SubAreaDef[] => COURSE_CONTENT[course]?.subs.areas ?? [];
/** The course whose sub-areas a caller that names none asks for: the sub-area screens' (the piano's). */
export const SUB_COURSE: CourseId = BOUNDARY_DEFAULTS.drillCourseDefault;
export const SUB_AREAS: readonly SubAreaDef[] = subAreasOf(SUB_COURSE);
/** Every course's sub-areas, course by course. */
export const ALL_SUB_AREAS: readonly SubAreaDef[] = COURSES.flatMap(subAreasOf);

const SUB_AT = new Map<string, { course: CourseId; order: number }>();
for (const course of COURSES)
  for (const s of subAreasOf(course)) {
    if (SUB_AT.has(s.id)) throw new Error(`sub-area ${s.id} is in two courses (${SUB_AT.get(s.id)!.course}, ${course})`);
    SUB_AT.set(s.id, { course, order: SUB_AT.size });
  }
/** The course a sub-area is of, and its place in the order of all (its course's own order). */
export const courseOfSub = (sub: string): CourseId | undefined => SUB_AT.get(sub)?.course;
export const subOrder = (sub: string): number => SUB_AT.get(sub)?.order ?? -1;
export const SUB_AREA: Readonly<Record<SubId, SubAreaDef>> = Object.fromEntries(ALL_SUB_AREAS.map((s) => [s.id, s])) as Record<SubId, SubAreaDef>;
/** Is it a sub-area id (of any course)? */
export const isPianoSub = (x: unknown): x is SubId => typeof x === 'string' && x in SUB_AREA;
/** The sub-areas of an area, in order. */
export const subsOfArea = (area: string, course: CourseId = SUB_COURSE): SubId[] => subAreasOf(course).filter((s) => s.area === area).map((s) => s.id);

// ------------------------------------------------------------------------------------------------ STEP_SUB

/** A family's drill steps by sub-area (step numbers). */
export type StepRow = readonly [family: string, bySub: Readonly<Partial<Record<SubId, readonly number[]>>>];
const ROWS: readonly StepRow[] = COURSES.flatMap((c) => COURSE_CONTENT[c].subs.steps);
/** Step → sub-area, one row per shown drill step of a course with sub-areas. A step listed twice throws at load (tests catch it too). */
export const STEP_SUB: Readonly<Record<string, SubId>> = (() => {
  const out: Record<string, SubId> = {};
  for (const [fam, bySub] of ROWS)
    for (const [sub, ns] of Object.entries(bySub) as [SubId, number[]][])
      for (const n of ns) {
        const id = `${fam}-${n}`;
        if (out[id]) throw new Error(`STEP_SUB: ${id} listed twice (${out[id]}, ${sub})`);
        out[id] = sub;
      }
  return out;
})();

// ------------------------------------------------------------------------------------------------ STEP_ALSO

/** A component of a take that credits a sub-area beside the step's home (SOLO v0.6 §10.2 item 3): the bass part (the LH
 *  notes on the pattern's bass onsets) or the chord part (the other LH notes). */
export type TakePart = 'bass' | 'chord';
export interface AlsoCredit {
  sub: SubId;
  part: TakePart;
}
const ALSO_ROWS = COURSES.flatMap((c) => COURSE_CONTENT[c].subs.also ?? []);
export const STEP_ALSO: Readonly<Record<string, readonly AlsoCredit[]>> = Object.fromEntries(ALSO_ROWS.flatMap(([fam, ns, cs]) => ns.map((n) => [`${fam}-${n}`, cs])));
const HOME_ALSO: Readonly<Partial<Record<SubId, readonly AlsoCredit[]>>> = Object.assign({}, ...COURSES.map((c) => COURSE_CONTENT[c].subs.homeAlso ?? {}));
/** The also-credits a step can write (its own row, else its home's). */
export const alsoCreditsOf = (stepId: string): readonly AlsoCredit[] => STEP_ALSO[stepId] ?? HOME_ALSO[STEP_SUB[stepId]] ?? [];
export const ALSO_PREFIX = 'also:';
/** `was:<sub>:<stepId>`: a pass from before the step moved to another sub-area (areaMap.ts MOVED_LEVELS), read by the old one. */
export const WAS_PREFIX = 'was:';
export const alsoRecordId = (sub: SubId, stepId: string, tier: number): string => `${ALSO_PREFIX}${sub}:${stepId}:${tier}`;
/** The parts of an also-record id, or null. */
export function parseAlso(id: string): { sub: SubId; stepId: string; tier: number } | null {
  if (!id.startsWith(ALSO_PREFIX)) return null;
  const [sub, stepId, tier] = id.slice(ALSO_PREFIX.length).split(':');
  return isPianoSub(sub) && stepId && Number.isFinite(Number(tier)) ? { sub, stepId, tier: Number(tier) } : null;
}
/** The also-records one take of a step writes, from its component verdicts (a failed or absent component credits nothing;
 *  the home credit follows the whole take's verdict, as every step). Pure. */
export function alsoRecordsOf(stepId: string, tier: number, parts: Partial<Record<TakePart, boolean>> | null | undefined): string[] {
  return alsoCreditsOf(stepId).filter((c) => parts?.[c.part] === true && c.sub !== STEP_SUB[stepId]).map((c) => alsoRecordId(c.sub, stepId, tier));
}

/** The sub-areas a family's steps sit in (a family is a container; it may span several). */
export const familySubs = (family: string): SubId[] => Object.keys(ROWS.find(([f]) => f === family)?.[1] ?? {}) as SubId[];

/** A step's sub-area. Accepts a level id, a rung exercise `<levelId>#r<t>` or a transfer record `xfer:<family>:<tier>`
 *  (its family's sub-area when the family sits in one; else undefined, never a guess). */
export function subOf(id: string): SubId | undefined {
  // SPEC-LEVELS-BY-COMBINATION R1: a Touch or Time cell record (`cell:<axis>:<value>:<family>`) counts in its axis's sub-area
  if (id.startsWith('cell:var:')) return id.split(':')[3] as SubId; // an axis variation's cell (levelReq variantCells): the sub-area is in the id
  if (id.startsWith('cell:')) return AXIS_INFO[id.slice(5).split(':')[0] as ExprAxis]?.sub;
  // SOLO v0.6 §10.2 item 3: an also-record (`also:<sub>:<stepId>:<tier>`) counts in the sub-area it names. (The realisation
  // record `solo:<sub>:…` stays shadow until the 2027-01-08 review: never written, so not read here.)
  if (id.startsWith(ALSO_PREFIX) || id.startsWith(WAS_PREFIX)) {
    const sub = id.slice(id.indexOf(':') + 1).split(':')[0];
    return isPianoSub(sub) ? sub : undefined;
  }
  if (id.startsWith('xfer:')) {
    const subs = familySubs(id.slice(5).split(':')[0]);
    return subs.length === 1 ? subs[0] : undefined;
  }
  const r = id.indexOf('#r');
  return STEP_SUB[r < 0 ? id : id.slice(0, r)];
}

// ------------------------------------------------------------------------------------------------ scope (SPEC-TRACKS §2)

/** SPEC-TRACKS §2 scope kinds: S = shared (one level, counts for both tracks); V = one skill, material by track (a level
 *  per track, from the items of that track's tags; `shared` items count for both); O = one track only. */
export type ScopeKind = 'S' | 'V' | 'O';
export interface SubScope {
  kind: ScopeKind;
  /** A V sub-area that is S below this level (§2: Building S to L2, Sight-reading S to L3). */
  sBelow?: number;
  /** An O sub-area's track. */
  track?: TrackId;
}

/** Every sub-area's scope: its course's table (the piano's: pianoSubs.ts PIANO_SCOPE), S where the course writes none (a course without
 *  tracks: one level for everyone). */
export const SUB_SCOPE: Readonly<Record<SubId, SubScope>> = Object.fromEntries(COURSES.flatMap((c) => subAreasOf(c).map((s) => [s.id, COURSE_CONTENT[c].subs.scope?.[s.id] ?? { kind: 'S' }]))) as Record<SubId, SubScope>;
/** SPEC-MULTI-TRACK §4.1 item 5: a course's scope table (one row per sub-area); null = a course without tracks. */
export function scopeTableOf(course: CourseId): Readonly<Record<string, SubScope>> | null {
  return hasTracks(course) ? Object.fromEntries(subAreasOf(course).map((s) => [s.id, SUB_SCOPE[s.id]])) : null;
}
/** The scope kind of a sub-area at a level (a V row with `sBelow` is S under it). */
export function scopeOf(sub: SubId, level: number): ScopeKind {
  const s = SUB_SCOPE[sub];
  return s.sBelow !== undefined && level < s.sBelow ? 'S' : s.kind;
}
/** SPEC-MULTI-TRACK §2.4: the track a sub-area row reads among the learner's chosen tracks (main first): an O sub-area
 *  of a chosen track reads that track; every other row the main track (S and V rows gate alike in every track). So a
 *  list of sub-areas reads all the chosen tracks, never only the first. */
export function subTrackFor(sub: SubId, tracks: readonly TrackId[] | null | undefined): TrackId | undefined {
  const o = SUB_SCOPE[sub] as SubScope | undefined;
  if (o?.kind === 'O' && o.track && tracks?.includes(o.track)) return o.track;
  return tracks?.[0];
}
/** Does the sub-area count in this track at all (S and V: yes; O: only in its own track)? */
export const subInTrack = (sub: SubId, track: TrackId): boolean => SUB_SCOPE[sub].kind !== 'O' || SUB_SCOPE[sub].track === track;
/** Does an area count in this track: it holds an S or V sub-area, or an O sub-area of the track (§3: Comping and
 *  Improvisation, O-jazz, never count in Classical)? An area with no sub-area always counts. */
export const areaInTrack = (area: string, track: TrackId, course: CourseId = SUB_COURSE): boolean => {
  const subs = subAreasOf(course).filter((s) => s.area === area);
  return !subs.length || subs.some((s) => subInTrack(s.id, track));
};
/** The areas whose every sub-area is S (§2: Technique, Touch): their row is the same in every track. */
export const sharedAreaIds = (course: CourseId = SUB_COURSE): string[] => {
  const all = subAreasOf(course);
  const areas = [...new Set(all.map((s) => s.area))];
  return areas.filter((a) => all.filter((s) => s.area === a).every((s) => SUB_SCOPE[s.id].kind === 'S'));
};
/** The S sub-areas (the shared core, §2), in the course's order. */
export const sharedSubs = (course: CourseId = SUB_COURSE): SubId[] => subAreasOf(course).filter((s) => SUB_SCOPE[s.id].kind === 'S').map((s) => s.id);

// ------------------------------------------------------------------------------------------------ gates

/** The one track of a learner with no other (`only:classical`): what a level asks in a shared sub-area is then read from the
 *  steps that learner is offered (owner 2026-12-22: the jazz scales are jazz), never from a step only the other track is
 *  offered. With two tracks a plain track id: both read the shared sub-areas whole, the same in each. */
export type SoleTrack = `only:${TrackId}`;
/** The learner's track for a gate (SPEC-TRACKS §3). Absent = the default track (jazz, as the default course record). */
export type TrackLike = TrackId | SoleTrack | null | undefined;
/** The track itself, and whether it is the learner's only one. */
export const trackIdOf = (t: TrackLike): TrackId | null => (t ? (t.replace(/^only:/, '') as TrackId) : null);
export const isSole = (t: TrackLike): t is SoleTrack => !!t && t.startsWith('only:');
const trackOr = (t: TrackLike): TrackId => trackIdOf(t) ?? FIRST_DEFAULT_TRACK;

/** The first level whose promotion needs the sub-area in this track (null = never required: `sing`, or an O sub-area of
 *  the other track). */
export function firstLevelOf(sub: SubId, track?: TrackLike): number | null {
  const d = SUB_AREA[sub];
  if (!d.gates || !subInTrack(sub, trackOr(track))) return null;
  return d.first;
}

/** Owner 2026-12-14, the one "not required yet" rule: a sub-area whose first required level is above `next` (the level
 *  the learner is heading for: the area level + 1, or the waiting round's tier) is AHEAD. Its steps stay open and their
 *  credit counts, but it is never a gap or a missing item, and every list of sub-areas marks it "from Level N" (ui/AheadTag).
 *  Returns that first level, or null (required already, or never required: `sing`). */
export function aheadOf(sub: SubId, next: number, track?: TrackLike): number | null {
  const f = firstLevelOf(sub, track);
  return f !== null && f > next ? f : null;
}

/** An area's ahead sub-areas for the level `next`, in the course's order, each with the level it starts to be required. */
export function aheadSubs(area: string, next: number, track?: TrackLike, course: CourseId = SUB_COURSE): { sub: SubId; first: number }[] {
  return subAreasOf(course).flatMap((s) => {
    if (s.area !== area) return [];
    const first = aheadOf(s.id, next, track);
    return first === null ? [] : [{ sub: s.id, first }];
  });
}

/** The sub-areas a promotion to `level` needs in a track (SPEC-TRACKS §3: the S sub-areas, the track's V cells and its O
 *  sub-areas; gating, first level ≤ level), in the course's order. Comping from L2 (jazz only), odd meters from L6,
 *  transposition from L1, harmonic by ear from L3, memory at L8; `sing` never.
 *  SPEC Q15 (an empty sub-area × level cell is not required until content exists) is the promotion chunk's filter: it
 *  knows the non-drill content (passages, variants, improvisation stages, memory runs); subAreaLevels.ts KNOWN_EMPTY. */
export function gatingSubs(level: number, track?: TrackLike, course: CourseId = SUB_COURSE): SubId[] {
  return subAreasOf(course).filter((s) => {
    const f = firstLevelOf(s.id, track);
    return f !== null && f <= level;
  }).map((s) => s.id);
}
