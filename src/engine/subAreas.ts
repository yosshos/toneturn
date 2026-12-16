// Piano sub-areas (docs/SPEC-PRACTICE-BY-SUBAREA.md v2 §3.1, §6.1, chunk B0; docs/PIANO-SUBAREAS.md §1, §6 and its
// appendix; docs/AUDIT-BY-EAR.md §4.1, §6.1 and §7.3 for By ear). Pure data plus lookups, no engine imports, so the key
// session, the level test and the promotion code can read it later without an import cycle.
//
// API:
//   • `SUB_AREAS` (ordered as SPEC §6), `SUB_AREA[id]`: area, first required level, key kind, whether it gates, names.
//   • `STEP_SUB[levelId]`: every shown piano drill step → exactly ONE sub-area (823 steps; tests/subAreas.test.ts).
//   • `subOf(stepOrExerciseId)`: a step's sub-area (a rung `<levelId>#r<t>` reads its level; an `xfer:<family>:<tier>`
//     record reads its family when the whole family sits in one sub-area); undefined = not a piano drill step.
//   • `SUB_SCOPE` (SPEC-TRACKS §2: S / V / O per sub-area), `scopeOf`, `subInTrack`.
//   • `firstLevelOf(sub, track)`, `gatingSubs(level, track)`: the sub-areas a promotion to `level` needs in a track.
// The step lists and the learner's level in a sub-area are in subAreaLevels.ts (they read contentTier and axisRank).
//
// No two layers (B0 decision). STEP_SUB is the one step → sub-area table; a step's area is SUB_AREA[sub].area. The live
// area rank still reads axes.ts (AXES families + LEVEL_HOME, axisOfFamily) and techniqueAreas.ts (techSubOf) until the
// promotion chunk switches it to sub-areas: switching here would move 125 steps between areas and change every golden.
// tests/subAreas.test.ts pins the difference step by step (the PIANO-SUBAREAS moves), so the two cannot drift apart:
// a new step must agree with axisOfFamily or be added to that list on purpose; the promotion chunk deletes the list.
// The family is a Drills-menu container only: it never decides a sub-area (a step not in STEP_SUB has none).

import { DEFAULT_TRACK, hasTracks, type TrackId } from './styles';
import type { CourseId } from './courses';
import { stageNumsOf } from './improv/stageLadder';
import { AXIS_INFO, type ExprAxis } from './drills/expr';

/** The ten piano areas (axes.ts `AXES.keys` ids). Area names stay English in every UI language (axisName). */
export type PianoAreaId = 'technique' | 'touch' | 'time' | 'harmony' | 'comping' | 'solo' | 'improv' | 'byear' | 'reading' | 'repertoire';

export type PianoSubId =
  | 'scales' | 'arpeggios' | 'fingers' | 'hands'
  | 'dynamics' | 'balance' | 'articulation' | 'pedal'
  | 'pulse' | 'subdivision' | 'oddmeter'
  | 'build' | 'connect' | 'reharm'
  | 'comping'
  | 'lefthand' | 'melodychords'
  | 'vocabulary' | 'lines'
  | 'melodic' | 'harmonic' | 'transpose' | 'sing'
  | 'reading'
  | 'pieces' | 'standards' | 'memory';

/** SPEC §3.1: key-based (a pass counts per key, promotion needs K(L)); key-free (Touch, Time: the key is not tested);
 *  fresh (a new item each take: sight-reading, play back, sing); outside (Repertoire: a piece has its own key). */
export type SubKeyKind = 'key' | 'free' | 'fresh' | 'outside';

export interface SubAreaDef {
  id: PianoSubId;
  area: PianoAreaId;
  /** The first level whose promotion needs it (null: never required). Below it the steps are practice and credit. An O
   *  sub-area (SUB_SCOPE) is never required in the other track (SPEC-TRACKS §3). */
  first: number | null;
  keyKind: SubKeyKind;
  /** False = credit only at every level, never part of a gate (`sing`, AUDIT-BY-EAR §7.3). */
  gates: boolean;
  /** B3b (owner 2026-12-12, SPEC-SIGHT-READING-LADDER §1.3 / §9.2): a key-based sub-area with FRESH content on every
   *  take (Sight-reading, melody and harmony by ear): promotion needs its key set like a scale, but it keeps its own
   *  rotation in By key (the session's fresh slot) and never holds a key round open (SPEC-PRACTICE-BY-SUBAREA §3.4). */
  fresh?: boolean;
  /** SPEC-REHARM v2 §11.1: served in the day's key like the fresh slot, it never holds a key round open (the round's owed
   *  list skips it). Gating and key sets are unchanged (it is NOT `fresh`: red team #1). */
  roundFree?: boolean;
  /** Display name (the area name stays English; the sub-area name is translated). */
  name: { en: string; he: string };
}

const S = (id: PianoSubId, area: PianoAreaId, first: number | null, keyKind: SubKeyKind, en: string, he: string, extra: Partial<SubAreaDef> = {}): SubAreaDef => ({ id, area, first, keyKind, gates: first !== null, name: { en, he }, ...extra });

/** Ordered as SPEC-PRACTICE-BY-SUBAREA §6.1 (By topic shows the sub-areas in this order). */
export const SUB_AREAS: readonly SubAreaDef[] = [
  S('scales', 'technique', 0, 'key', 'Scales', 'סולמות'),
  S('arpeggios', 'technique', 0, 'key', 'Arpeggios', 'ארפג׳יו'),
  S('fingers', 'technique', 0, 'key', 'Fingers', 'אצבעות'),
  S('hands', 'technique', 1, 'key', 'Hands apart', 'עצמאות ידיים'),
  S('dynamics', 'touch', 0, 'free', 'Dynamics', 'דינמיקה'),
  S('balance', 'touch', 1, 'free', 'Balance', 'איזון'),
  S('articulation', 'touch', 0, 'free', 'Articulation', 'ארטיקולציה'),
  S('pedal', 'touch', 4, 'free', 'Pedal', 'פדל'),
  S('pulse', 'time', 0, 'free', 'Pulse', 'דופק'),
  S('subdivision', 'time', 2, 'free', 'Subdivision', 'חלוקה וסינקופה'),
  // CALIBRATION-PIANO-GRADES §8.5: 5/4, 5/8, 9/8 at L6, 7/8 at L7 (was L4)
  S('oddmeter', 'time', 6, 'free', 'Odd meters', 'משקלים אי־זוגיים'),
  S('build', 'harmony', 0, 'key', 'Building chords', 'בניית אקורדים'),
  S('connect', 'harmony', 0, 'key', 'Connecting chords', 'חיבור אקורדים'),
  // SPEC-REHARM v2 (owner 2026-12-15, D1 / Q1): required from L1; L0 holds one practice rule (rb-root) that counts but never
  // blocks. No `fresh` flag (red team #1): the item is rule × key, the fresh tune per take is the generator's business.
  S('reharm', 'harmony', 1, 'key', 'Reharm', 'הרמון מחדש', { roundFree: true }),
  // SPEC Q5: from L2. SPEC-TRACKS §2: Comping is O-jazz, so a classical-only learner never needs it (the old classical
  // first level, L5, is gone with the style focus)
  S('comping', 'comping', 2, 'key', 'Comping', 'ליווי'),
  S('lefthand', 'solo', 0, 'key', 'Left-hand patterns', 'דפוסי יד שמאל'),
  S('melodychords', 'solo', 2, 'key', 'Melody with chords', 'מנגינה עם אקורדים'),
  S('vocabulary', 'improv', 2, 'key', 'Vocabulary', 'אוצר מילים'),
  S('lines', 'improv', 0, 'key', 'Lines', 'בניית קווים'),
  // AUDIT-BY-EAR §4.1 / §6.1 (owner 2026-12-12): melodic L0; harmonic L3 (credit only L0–L2); transpose from L1, the
  // first level whose key set holds two keys of one mode, source and target both in K_T(L)
  // B3b (owner 2026-12-12): melody and harmony by ear are measured like scales — item = stage × key, fresh content, the
  // key set K_E(L) = K_H(L) (SPEC-SIGHT-READING-LADDER §9.2)
  S('melodic', 'byear', 0, 'key', 'Melody by ear', 'מנגינה מהשמיעה', { fresh: true }),
  S('harmonic', 'byear', 3, 'key', 'Harmony by ear', 'הרמוניה מהשמיעה', { fresh: true }),
  S('transpose', 'byear', 1, 'key', 'Transposition', 'טרנספוזיציה'),
  // AUDIT-BY-EAR §7.3: "Sing & play", credit only at every level, never in a gate, outside the By ear area level
  S('sing', 'byear', null, 'fresh', 'Sing & play', 'לשיר ולנגן'),
  // B3b (owner 2026-12-12): Sight-reading is measured like scales — item = stage × key, fresh passages, the reading key
  // set K_R(L) (SPEC-SIGHT-READING-LADDER §3.4)
  S('reading', 'reading', 0, 'key', 'Sight-reading', 'קריאה מהדף', { fresh: true }),
  S('pieces', 'repertoire', 0, 'outside', 'Pieces', 'יצירות'),
  // SPEC-STANDARDS-LIBRARY §14.2 (owner 2026-12-15): jazz standards, one tune = one item, its pass = the tune chip (the
  // tunes engine, engine/tunes/); no drill steps by design (subAreaLevels.ts KNOWN_EMPTY)
  S('standards', 'repertoire', 0, 'outside', 'Standards', 'סטנדרטים'),
  // owner 2026-12-11: optional credit L1–L7, required at L8 (a run mode of pieces: no drill steps by design)
  S('memory', 'repertoire', 8, 'outside', 'From memory', 'מהזיכרון'),
];

export const SUB_AREA: Readonly<Record<PianoSubId, SubAreaDef>> = Object.fromEntries(SUB_AREAS.map((s) => [s.id, s])) as Record<PianoSubId, SubAreaDef>;
export const isPianoSub = (x: unknown): x is PianoSubId => typeof x === 'string' && x in SUB_AREA;
/** The sub-areas of an area, in order. */
export const subsOfArea = (area: PianoAreaId): PianoSubId[] => SUB_AREAS.filter((s) => s.area === area).map((s) => s.id);

// ------------------------------------------------------------------------------------------------ STEP_SUB

/** Every shown piano step by family: sub-area → step numbers. Generated from the PIANO-SUBAREAS appendix (the §2 rule:
 *  level override → spec kind → family default), By ear split by content (AUDIT-BY-EAR §5: k-ear-1…4 and -9 and every
 *  k-phrase step = melodic; k-ear-5/6/7 and -10…16 = harmonic; k-ear-8 and -17…23 = transpose). Families are containers only. */
const ROWS: [string, Partial<Record<PianoSubId, number[]>>][] = [
  ['k-first', { fingers: [1, 2, 5, 6], scales: [3, 4], reading: [7, 8], pieces: [9], build: [10], comping: [11] }],
  ['scales', { scales: range(1, 40) }],
  ['arpeggios', { arpeggios: range(1, 23) }],
  ['cadences', { connect: range(1, 16) }],
  ['fingers', { fingers: [1, 2, 3, 4, 5, 6, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18], scales: [7, 8] }],
  ['control', { dynamics: [3, 4, 5, 13, 14, 15, 16, 19, 20, 21], articulation: [1, 2, 9, 17, 18], balance: [6, 7, 8, 28, 29, 30], reading: [11, 12], pedal: [10] }],
  ['advanced', { fingers: [1, 3, 4, 5, 8, 9, 10], hands: [2, 6, 7, 11], articulation: [12, 13] }],
  ['harris', { lines: [2, 3, 4, 5, 6, 7, 8, 11, 12, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 27, 28, 29], scales: [1, 25, 26], build: [9, 10], connect: [13] }],
  ['k-sixdim', { connect: [2, 3, 5, 8, 9, 10, 11, 12], build: [1, 4, 6, 7, 13, 14] }],
  ['voicings', { connect: [1, 5, 6, 10, 12, 13, 15], build: [2, 3, 4, 7, 8, 9, 16], lefthand: [11, 14], melodychords: [17] }],
  // SPEC-REHARM v2 §2 (owner Q2: moved together with the RBR rules): a melody note harmonized in a named role, or a stated
  // original and its substitute → Reharm. Ids never change.
  ['k-reharm', { connect: [2, 6, 9, 11, 12, 13, 14, 15, 17, 19, 20], build: [1, 3, 8, 10, 22], comping: [5, 7, 21], reharm: [4, 16, 18, 23, 24] }],
  ['k-theory', { lines: [1, 4, 6, 7], vocabulary: [8, 9, 10], build: [2, 3], reharm: [5] }],
  ['jazz', { lines: [1, 6, 7, 8], vocabulary: [2, 9, 10], scales: [3, 5], build: [4] }],
  ['k-bebop', { vocabulary: [1, 2, 3, 4, 5, 6, 9, 10], lines: [7, 8, 11] }],
  ['accomp', { lefthand: [...range(1, 5), ...range(7, 15), 17], comping: [6], melodychords: [16, 18] }],
  ['k-ear', { harmonic: [5, 6, 7, 10, 11, 12, 13, 14, 15, 16], melodic: [1, 2, 3, 4, 9], transpose: [8, 17, 18, 19, 20, 21, 22, 23] }],
  ['k-rhythm', { subdivision: [1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], oddmeter: [4], pulse: range(16, 25) }],
  ['k-vl', { connect: range(1, 8) }],
  ['k-keys', { connect: range(1, 12) }],
  ['k-vocab', { lines: [2, 3, 4, 5, 6, 7, 8, 9], pulse: [1, 10] }],
  ['k-indep', { hands: [4, 5, 6, 8, 11, 13, 14], fingers: [1, 2, 3, 9, 10], balance: [7, 12] }],
  ['k-sharm', { build: [...range(7, 18), 26, 33, 34, 35, 36, 39, 40, 41, 43, 44, ...range(47, 64)], connect: [19, 20, 21, 22, 23, 24, 25, 31, 32, 37, 38, 42], scales: [1, 2, 3, 4, 5, 6, 45, 46], lines: [27, 28, 29], comping: [30] }],
  ['k-phrase', { melodic: range(1, 8) }],
  ['k-harm', { melodychords: range(1, 13) }],
  ['k-tune', { comping: [1, 2, 3, 4, 5], lines: [11, 12, 13, 14, 15], reharm: [7, 8, 9, 10], melodychords: [6] }],
  ['k-solo', { lines: [1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13], vocabulary: [9] }],
  ['k-ctx', { lines: [1, 2, 4, 5, 6, 8, 9, 10], connect: [7, 11, 12], comping: [13], lefthand: [3] }],
  ['k-harrisline', { lines: [2, 3, 4, 6, 7, 10, 11, 12, 13, 14, 15, 16, 18, 19, 20, 21, 25, 28, 30, 33, 34, 35], comping: [8, 9] }],
  ['k-hlfast', { lines: range(1, 4) }],
  ['k-ctone', { reharm: range(1, 7) }],
  // SPEC-REHARM v2 §4: one step per rule (RBR_RULES, append only); k-rbr-43 (the chorale) waits for G-R8 and has no step
  ['k-rbr', { reharm: [...range(1, 42), ...range(44, 52)] }],
  ['k-mediant', { connect: range(1, 8) }],
  ['k-organ', { comping: range(1, 11) }],
  ['k-tpair', { lines: [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 13, 14, 15, 16], connect: [17, 18], melodychords: [10], comping: [12] }],
  ['k-dimcol', { build: range(1, 7) }],
  ['k-keylick', { vocabulary: range(1, 20) }],
  ['k-keyx', { fingers: [1, 2, 4, 6], hands: [3, 5, 7, 8] }],
  ['k-lh', { lefthand: [...range(1, 10), 17] }],
  ['k-tex', { melodychords: [...range(1, 10), 12, 13, 14, 15, 16, 17, 19, 20] }],
  ['k-comp', { comping: [1, 2, 6, 7, 8] }],
  ['k-impro', { lines: range(1, 7) }],
  // B5 (SPEC-PRACTICE-BY-SUBAREA §5.2): the improvisation stages, on top of the 807 drill steps (§6.2 counts drill steps)
  ['k-istage', { lines: stageNumsOf('lines'), vocabulary: stageNumsOf('vocabulary') }],
  ['k-read', { reading: range(1, 15) }],
  ['k-pop', { comping: range(1, 6) }],
  ['k-brazil', { lefthand: [1, 10], comping: [...range(2, 9), ...range(11, 14)] }],
  ['k-montuno', { lefthand: [19], comping: [...range(1, 18), 20] }],
  ['k-gospel', { comping: [...range(1, 11), 13, 14], scales: [12] }],
  ['k-souljazz', { lefthand: range(1, 7) }],
  ['k-nola', { lefthand: range(1, 9) }],
  ['k-odd', { oddmeter: range(1, 7) }],
  ['k-pedal', { pedal: range(1, 7) }],
  ['k-classic', { pieces: range(1, 9) }],
  ['k-gig', { connect: [1, 3, 5, 7, 9, 10, 11, 12], melodychords: [4, 6, 8], lefthand: [2] }],
  ['k-modes', { scales: range(1, 11) }],
  ['k-mmhm', { scales: range(1, 26) }],
  ['k-switch', { scales: range(1, 7) }],
  ['k-cadlib', { connect: [1, 2, 3, 4, 5, 6, 8, 9, 10, 12, 14, 15, 16, 17, 18, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41], lefthand: [7, 11, 13, 19] }],
];

function range(a: number, b: number): number[] {
  return Array.from({ length: b - a + 1 }, (_, i) => a + i);
}

/** Step → sub-area, one row per shown piano drill step. A step listed twice throws at load (tests catch it too). */
export const STEP_SUB: Readonly<Record<string, PianoSubId>> = (() => {
  const out: Record<string, PianoSubId> = {};
  for (const [fam, bySub] of ROWS)
    for (const [sub, ns] of Object.entries(bySub) as [PianoSubId, number[]][])
      for (const n of ns) {
        const id = `${fam}-${n}`;
        if (out[id]) throw new Error(`STEP_SUB: ${id} listed twice (${out[id]}, ${sub})`);
        out[id] = sub;
      }
  return out;
})();

/** The sub-areas a family's steps sit in (a family is a container; it may span several). */
export const familySubs = (family: string): PianoSubId[] => Object.keys(ROWS.find(([f]) => f === family)?.[1] ?? {}) as PianoSubId[];

/** A step's sub-area. Accepts a level id, a rung exercise `<levelId>#r<t>` or a transfer record `xfer:<family>:<tier>`
 *  (its family's sub-area when the family sits in one; else undefined, never a guess). */
export function subOf(id: string): PianoSubId | undefined {
  // SPEC-LEVELS-BY-COMBINATION R1: a Touch or Time cell record (`cell:<axis>:<value>:<family>`) counts in its axis's sub-area
  if (id.startsWith('cell:')) return AXIS_INFO[id.slice(5).split(':')[0] as ExprAxis]?.sub;
  if (id.startsWith('xfer:')) {
    const subs = familySubs(id.slice(5).split(':')[0]);
    return subs.length === 1 ? subs[0] : undefined;
  }
  const r = id.indexOf('#r');
  return STEP_SUB[r < 0 ? id : id.slice(0, r)];
}

// ------------------------------------------------------------------------------------------------ gates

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
/** THE piano scope table (SPEC-TRACKS v0.3 §2, owner 2026-12-15), one row per sub-area. Data only: a row the owner
 *  changes is a one-line change here (v0.3 made Harmony · reharm V this way: the step tags say which item is which — the
 *  k-rbr steps carry SPEC-HARMONIZE §7 tags: the shared base, the classical ladder, the jazz ladder; a track with no item in a V cell yet is not held by it, the
 *  Q15 empty-cell rule, because the key gate and the bar count only the sub-areas with content at the level). Touch's piece evidence follows the track's
 *  repertoire (repertoireArea), its measures are S. `sing` never gates; it is S like the rest of By ear's melodic side. */
export const SUB_SCOPE: Readonly<Record<PianoSubId, SubScope>> = {
  scales: { kind: 'S' },
  arpeggios: { kind: 'S' },
  fingers: { kind: 'S' },
  hands: { kind: 'S' },
  dynamics: { kind: 'S' },
  balance: { kind: 'S' },
  articulation: { kind: 'S' },
  pedal: { kind: 'S' },
  pulse: { kind: 'S' },
  subdivision: { kind: 'V' },
  oddmeter: { kind: 'S' },
  build: { kind: 'V', sBelow: 3 },
  connect: { kind: 'V' },
  reharm: { kind: 'V' }, // v0.3 (owner 2026-12-15): harmonize a melody — classical functional / chorale, jazz reharm (SPEC-HARMONIZE)
  comping: { kind: 'O', track: 'jazz' },
  lefthand: { kind: 'V' },
  melodychords: { kind: 'V' },
  vocabulary: { kind: 'O', track: 'jazz' },
  lines: { kind: 'O', track: 'jazz' },
  melodic: { kind: 'S' },
  harmonic: { kind: 'V' },
  transpose: { kind: 'S' },
  sing: { kind: 'S' },
  reading: { kind: 'V', sBelow: 4 },
  pieces: { kind: 'V' },
  standards: { kind: 'O', track: 'jazz' }, // STANDARDS §14.2: the jazz column of Repertoire · pieces / tunes (TRACKS §2 V row) as its own sub-area
  memory: { kind: 'S' },
};

/** SPEC-MULTI-TRACK §4.1 item 5: a course's scope table (one row per sub-area), read through the course registry: the
 *  course's own table when it has tracks (today the piano's, SUB_SCOPE); null = a course without tracks. A new course
 *  with tracks adds its tracks to the registry and its table here, by data. */
export function scopeTableOf(course: CourseId): Readonly<Record<string, SubScope>> | null {
  // the piano is the one course with tracks today (tests/multiTrack.test.ts fails when a second one is registered
  // without its own table here)
  return hasTracks(course) ? SUB_SCOPE : null;
}
/** The scope kind of a sub-area at a level (a V row with `sBelow` is S under it). */
export function scopeOf(sub: PianoSubId, level: number): ScopeKind {
  const s = SUB_SCOPE[sub];
  return s.sBelow !== undefined && level < s.sBelow ? 'S' : s.kind;
}
/** SPEC-MULTI-TRACK §2.4: the track a sub-area row reads among the learner's chosen tracks (main first): an O sub-area
 *  of a chosen track reads that track; every other row the main track (S and V rows gate alike in every track). So a
 *  list of sub-areas reads all the chosen tracks, never only the first. */
export function subTrackFor(sub: PianoSubId, tracks: readonly TrackId[] | null | undefined): TrackId | undefined {
  const o = SUB_SCOPE[sub] as SubScope | undefined;
  if (o?.kind === 'O' && o.track && tracks?.includes(o.track)) return o.track;
  return tracks?.[0];
}
/** Does the sub-area count in this track at all (S and V: yes; O: only in its own track)? */
export const subInTrack = (sub: PianoSubId, track: TrackId): boolean => SUB_SCOPE[sub].kind !== 'O' || SUB_SCOPE[sub].track === track;
/** Does an area count in this track: it holds an S or V sub-area, or an O sub-area of the track (§3: Comping and
 *  Improvisation, O-jazz, never count in Classical)? An area with no piano sub-area (other courses) always counts. */
export const areaInTrack = (area: string, track: TrackId): boolean => {
  const subs = SUB_AREAS.filter((s) => s.area === area);
  return !subs.length || subs.some((s) => subInTrack(s.id, track));
};
/** The areas whose every sub-area is S (§2: Technique, Touch): their row is the same in every track. */
export const sharedAreaIds = (): string[] => {
  const areas = [...new Set(SUB_AREAS.map((s) => s.area))];
  return areas.filter((a) => SUB_AREAS.filter((s) => s.area === a).every((s) => SUB_SCOPE[s.id].kind === 'S'));
};
/** The S sub-areas (the shared core, §2), in SUB_AREAS order. */
export const sharedSubs = (): PianoSubId[] => SUB_AREAS.filter((s) => SUB_SCOPE[s.id].kind === 'S').map((s) => s.id);

// ------------------------------------------------------------------------------------------------ gates

/** The learner's track for a gate (SPEC-TRACKS §3). Absent = the default track (jazz, as the default course record). */
export type TrackLike = TrackId | null | undefined;
export { DEFAULT_TRACK };
const trackOr = (t: TrackLike): TrackId => t ?? DEFAULT_TRACK;

/** The first level whose promotion needs the sub-area in this track (null = never required: `sing`, or an O sub-area of
 *  the other track). */
export function firstLevelOf(sub: PianoSubId, track?: TrackLike): number | null {
  const d = SUB_AREA[sub];
  if (!d.gates || !subInTrack(sub, trackOr(track))) return null;
  return d.first;
}

/** Owner 2026-12-14, the one "not required yet" rule: a sub-area whose first required level is above `next` (the level
 *  the learner is heading for: the area level + 1, or the waiting round's tier) is AHEAD. Its steps stay open and their
 *  credit counts, but it is never a gap or a missing item, and every list of sub-areas marks it "from Level N" (ui/AheadTag).
 *  Returns that first level, or null (required already, or never required: `sing`). */
export function aheadOf(sub: PianoSubId, next: number, track?: TrackLike): number | null {
  const f = firstLevelOf(sub, track);
  return f !== null && f > next ? f : null;
}

/** An area's ahead sub-areas for the level `next`, in SUB_AREAS order, each with the level it starts to be required. */
export function aheadSubs(area: PianoAreaId | string, next: number, track?: TrackLike): { sub: PianoSubId; first: number }[] {
  return SUB_AREAS.flatMap((s) => {
    if (s.area !== area) return [];
    const first = aheadOf(s.id, next, track);
    return first === null ? [] : [{ sub: s.id, first }];
  });
}

/** The sub-areas a promotion to `level` needs in a track (SPEC-TRACKS §3: the S sub-areas, the track's V cells and its O
 *  sub-areas; gating, first level ≤ level), in SUB_AREAS order. Comping from L2 (jazz only), odd meters from L6,
 *  transposition from L1, harmonic by ear from L3, memory at L8; `sing` never.
 *  SPEC Q15 (an empty sub-area × level cell is not required until content exists) is the promotion chunk's filter: it
 *  knows the non-drill content (passages, variants, improvisation stages, memory runs); subAreaLevels.ts KNOWN_EMPTY. */
export function gatingSubs(level: number, track?: TrackLike): PianoSubId[] {
  return SUB_AREAS.filter((s) => {
    const f = firstLevelOf(s.id, track);
    return f !== null && f <= level;
  }).map((s) => s.id);
}
