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
// (2026-12-23: a drill step of a piece area's family already ranks where its sub-area is, areaMap.ts rankAreaOf: no area reads
// its pass otherwise.)
// The family is a Drills-menu container only: it never decides a sub-area (a step not in STEP_SUB has none).

import { FIRST_DEFAULT_TRACK, hasTracks, type TrackId } from './styles';
import type { CourseId } from './courses';
import { stageNumsOf } from './improv/stageLadder';
import { AXIS_INFO, type ExprAxis } from './drills/expr';
import type { AnchorDef, PassiveFrom } from './levelTest/types';
import type { Mode, ModesDef } from './presentationMode';

/** The ten piano areas (axes.ts `AXES.keys` ids). Area names stay English in every UI language (axisName). Études is a
 *  sub-area of Repertoire (owner 2026-12-19), not an area. */
export type PianoAreaId = 'technique' | 'touch' | 'time' | 'harmony' | 'comping' | 'solo' | 'improv' | 'byear' | 'reading' | 'repertoire';

export type PianoSubId =
  | 'scales' | 'arpeggios' | 'fingers' | 'hands'
  | 'etudes'
  | 'dynamics' | 'balance' | 'articulation' | 'pedal'
  | 'pulse' | 'subdivision' | 'oddmeter'
  | 'build' | 'connect'
  | 'comping'
  | 'bass' | 'lhharmony' | 'reharm' | 'chordmelody'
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

/** SPEC-PRESENTATION-MODES §2.2 (piano): the modes per sub-area. Technique by ear only for short patterns (mockup
 *  question 1, approved 2026-12-18: presentationMode.ts EAR_MAX_NOTES). */
const M = (allow: Mode[], home: Mode, rotate: boolean, bridge?: ModesDef['bridge']): ModesDef => ({ allow, home, rotate, ...(bridge ? { bridge } : {}) });
const TECH_MODES = M(['staff', 'diagram', 'symbol', 'ear', 'memory'], 'staff', true);
const STAFF_ONLY = M(['staff'], 'staff', false);
const EAR_ONLY = M(['ear'], 'ear', false);
export const SUB_MODES: Readonly<Record<PianoSubId, ModesDef>> = {
  scales: TECH_MODES, arpeggios: TECH_MODES, fingers: TECH_MODES, hands: TECH_MODES,
  // SPEC-ETUDES §2.2: an étude is a library piece, read from the page in the piece coach (no memory requirement, RCM)
  etudes: STAFF_ONLY,
  // Touch and Time: passive measures inside other takes; a dedicated take shows the staff (the only mode that writes the marks)
  dynamics: STAFF_ONLY, balance: STAFF_ONLY, articulation: STAFF_ONLY, pedal: STAFF_ONLY,
  pulse: STAFF_ONLY, subdivision: STAFF_ONLY, oddmeter: STAFF_ONLY,
  build: M(['staff', 'symbol', 'diagram', 'ear'], 'staff', true),
  connect: M(['staff', 'symbol', 'diagram', 'ear'], 'staff', true),
  comping: M(['symbol'], 'symbol', false, { mode: 'staff', to: 'prereq' }),
  bass: M(['staff', 'symbol'], 'staff', false, { mode: 'staff', to: 'prereq' }),
  lhharmony: M(['staff', 'symbol'], 'staff', false, { mode: 'staff', to: 'prereq' }),
  chordmelody: M(['staff', 'symbol'], 'staff', false, { mode: 'staff', to: 'prereq' }),
  reharm: STAFF_ONLY,
  vocabulary: M(['staff', 'symbol', 'ear'], 'staff', false),
  lines: M(['staff', 'symbol', 'ear'], 'staff', false),
  melodic: EAR_ONLY, harmonic: EAR_ONLY, transpose: EAR_ONLY, sing: EAR_ONLY,
  reading: STAFF_ONLY,
  pieces: M(['staff', 'memory'], 'staff', false), standards: M(['staff', 'memory'], 'staff', false), memory: M(['staff', 'memory'], 'staff', false),
};

const S = (id: PianoSubId, area: PianoAreaId, first: number | null, keyKind: SubKeyKind, en: string, he: string, extra: Partial<SubAreaDef> = {}): SubAreaDef => ({ id, area, first, keyKind, gates: first !== null, name: { en, he }, modes: SUB_MODES[id], ...extra });

/** SPEC-CONTENT-PREREQ B.2: the improvisation units of the level test — probed on the stages (one anchor, `k-istage`), the
 *  other line families measured in practice, the confirmation by tempo. */
const IMPROV_TEST_UNIT: Partial<SubAreaDef> = { anchors: [{ id: 'stage', families: ['k-istage'] }], anchorRest: 'SPEC-CONTENT-PREREQ B.2: an improvisation probe is the plain stage at its level plus one rule; the other line families are measured in practice', testConfirm: 'tempo' };
/** Ordered as SPEC-PRACTICE-BY-SUBAREA §6.1 (By topic shows the sub-areas in this order). */
export const SUB_AREAS: readonly SubAreaDef[] = [
  S('scales', 'technique', 0, 'key', 'Scales', 'סולמות'),
  S('arpeggios', 'technique', 0, 'key', 'Arpeggios', 'ארפג׳יו'),
  S('fingers', 'technique', 0, 'key', 'Fingers', 'אצבעות'),
  S('hands', 'technique', 1, 'key', 'Hands apart', 'עצמאות ידיים', { testNeeds: { hands: 2 } }),
  // SPEC-LEVEL-TEST-ADAPTIVE §3.6 (owner 2026-12-18): Touch and Time read from every other take of the level test
  S('dynamics', 'touch', 0, 'free', 'Dynamics', 'דינמיקה', { micBlind: true, passiveFrom: { measure: 'velocity', gate: 'notes-min', dedicated: ['dyn-contrast'] } }),
  S('balance', 'touch', 1, 'free', 'Balance', 'איזון', { micBlind: true, passiveFrom: { baseline: 'area', dedicated: ['balance'] } }),
  S('articulation', 'touch', 0, 'free', 'Articulation', 'ארטיקולציה', { passiveFrom: { measure: 'length', gate: 'notes-min', dedicated: ['art-contrast'] } }),
  S('pedal', 'touch', 4, 'free', 'Pedal', 'פדל', { micBlind: true, passiveFrom: { baseline: 'area', dedicated: ['pedal'] } }),
  S('pulse', 'time', 0, 'free', 'Pulse', 'דופק', { passiveFrom: { measure: 'timing', gate: 'note-clean', dedicated: [] } }),
  S('subdivision', 'time', 2, 'free', 'Subdivision', 'חלוקה וסינקופה', { passiveFrom: { measure: 'timing', gate: 'note-clean', dedicated: ['swing', 'syncopation'] } }),
  // CALIBRATION-PIANO-GRADES §8.5: 5/4, 5/8, 9/8 at L6, 7/8 at L7 (was L4)
  S('oddmeter', 'time', 6, 'free', 'Odd meters', 'משקלים אי־זוגיים', { passiveFrom: { baseline: 'area', dedicated: ['oddmeter'] } }),
  // from L1 since 2026-12-23 (owner: the arpeggiated triads, its only Level 0 steps, are Technique): Level 0 holds no step of it
  S('build', 'harmony', 1, 'key', 'Building chords', 'בניית אקורדים', { testNeeds: { voices: 2 } }),
  S('connect', 'harmony', 0, 'key', 'Connecting chords', 'חיבור אקורדים', { testNeeds: { voices: 2 } }),
  // SPEC Q5: from L2. SPEC-TRACKS §2: Comping is O-jazz, so a classical-only learner never needs it (the old classical
  // first level, L5, is gone with the style focus)
  S('comping', 'comping', 2, 'key', 'Comping', 'ליווי', { testNeeds: { hands: 2, voices: 3 } }),
  // SPEC-SOLO-PIANO v0.6 §10.1 (owner 2026-12-16): Solo piano = four sub-areas by the left hand's role; the RH (a melody or
  // an improvisation) is the variable inside each. LH alone is each LH role's first stage (§10.2 item 1). The retired
  // `lefthand` / `melodychords` have no second layer anywhere.
  S('bass', 'solo', 0, 'key', 'Bass', 'בס', { rhFrom: 2 }),
  S('lhharmony', 'solo', 1, 'key', 'Left-hand harmony', 'הרמוניה ביד שמאל', { rhFrom: 2, testNeeds: { voices: 2 } }),
  // SPEC-REHARM v2 (owner 2026-12-15, D1 / Q1): required from L1; L0 holds one practice rule (rb-root) that counts but never
  // blocks. No `fresh` flag (red team #1): the item is rule × key, the fresh tune per take is the generator's business.
  // SOLO v0.6 §10.1: moved whole from Harmony to Solo piano; the id stays so no stored record changes.
  S('reharm', 'solo', 1, 'key', 'Harmonize a melody', 'הרמוניזציה של מנגינה', { roundFree: true, testNeeds: { hands: 2 } }),
  S('chordmelody', 'solo', 5, 'key', 'Chord melody', 'מנגינה באקורדים', { testNeeds: { hands: 2, voices: 3 } }),
  // SPEC-CONTENT-PREREQ B.2 (owner 2026-12-21): an improvisation probe is the plain stage at its level (the one stage anchor)
  // plus one rule card of that level; its borderline confirmation is the same stage and rule one tempo step up (rising tempo
  // only there), not another anchor
  S('vocabulary', 'improv', 2, 'key', 'Vocabulary', 'אוצר מילים', IMPROV_TEST_UNIT),
  S('lines', 'improv', 0, 'key', 'Lines', 'בניית קווים', IMPROV_TEST_UNIT),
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
  // owner 2026-12-19 (SPEC-ETUDES "Études inside Repertoire"): Repertoire · Études, classical track only (O-classical).
  // One learned étude per level at Levels 0–2, two of contrasting kind from Level 3 (etudes.ts etudeNeedAt; RCM); the
  // Repertoire level needs Pieces and Études at each level. Library études, no drill steps; never tested or placed (a
  // piece sub-area of Repertoire, testUnits `repertoire`)
  S('etudes', 'repertoire', 0, 'outside', 'Études', 'אטיודים'),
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
  ['scales', { scales: range(1, 42) }],
  ['arpeggios', { arpeggios: range(1, 31) }],
  // Building chords (classical) L6–8 and Connecting chords L8 (owner 2026-12-19, docs/AUDIT-TRACK-SUBAREAS-2026-12-19.md): cadences-17…25
  // are the chords built in four parts (leading-tone 7ths, secondary dominants, a Roman-numeral phrase, the Italian and French
  // 6ths, the common-tone diminished 7th); 26…28 connect them (a modulation, a chromatic bass, the diminished 7th as a pivot)
  ['cadences', { connect: [...range(1, 16), ...range(26, 28)], build: range(17, 25) }],
  ['fingers', { fingers: [1, 2, 3, 4, 5, 6, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20], scales: [7, 8] }],
  ['control', { dynamics: [3, 4, 5, 13, 14, 15, 16, 19, 20, 21, 24, 42], articulation: [1, 2, 9, 17, 18, 22, 23, 31, 32, 33, 34], balance: [6, 7, 8, 28, 29, 30, 35, 36, 37, 38, 39, 40, 25, 41], reading: [11, 12], pedal: [10] }],
  ['advanced', { fingers: [1, 3, 4, 5, 8, 9, 10], hands: [2, 6, 7, 11], articulation: [12, 13] }],
  ['harris', { lines: [2, 3, 4, 5, 6, 7, 8, 11, 12, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 27, 28, 29], scales: [1, 25, 26], build: [9, 10], connect: [13] }],
  ['k-sixdim', { connect: [2, 3, 5, 8, 9, 10, 11, 12], build: [1, 4, 6, 7, 13, 14] }],
  ['voicings', { connect: [1, 5, 6, 10, 12, 13, 15], build: [2, 3, 4, 7, 8, 9, 16, 18], lhharmony: [11, 14, 17] }],
  // SPEC-REHARM v2 §2 (owner Q2: moved together with the RBR rules): a melody note harmonized in a named role, or a stated
  // original and its substitute → Reharm. Ids never change.
  ['k-reharm', { connect: [2, 6, 9, 11, 12, 13, 14, 15, 17, 19, 20], build: [1, 3, 8, 10, 22], comping: [5, 7, 21], reharm: [4, 16, 18, 23, 24] }],
  ['k-theory', { lines: [1, 4, 6, 7], vocabulary: [8, 9, 10], build: [2, 3], reharm: [5] }],
  // SOLO v0.6 §10.3: jazz-8 (locked hands: the melody inside the voicing) is Chord melody
  ['jazz', { lines: [1, 6, 7], vocabulary: [2, 9, 10], scales: [3, 5], build: [4], chordmelody: [8] }],
  ['k-bebop', { vocabulary: [1, 2, 3, 4, 5, 6, 9, 10], lines: [8], lhharmony: [7, 11] }],
  // SOLO v0.6 §10.3: the mixed patterns (stride, walking-and-stride groups) home in LH harmony and credit Bass by component
  // (STEP_ALSO); accomp-7 (pop LH: the 1-5-8-9-10 sweep, a line that never strikes a note again: lhParts.ts) Bass, as §10.3
  ['accomp', { lhharmony: [1, 3, 4, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, ...range(30, 37)], bass: [2, 5, 7, 8, ...range(21, 29)], comping: [6] }],
  ['k-ear', { harmonic: [5, 6, 7, 10, 11, 12, 13, 14, 15, 16, 26, 27, 28, 29], melodic: [1, 2, 3, 4, 9, 24, 25, 30, 31, 32, 33], transpose: [8, 17, 18, 19, 20, 21, 22, 23] }],
  ['k-rhythm', { subdivision: [1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], oddmeter: [4], pulse: range(16, 27) }],
  ['k-vl', { connect: range(1, 8) }],
  ['k-keys', { connect: range(1, 12) }],
  ['k-vocab', { lines: [2, 3, 4, 5, 6, 7, 8, 9], pulse: [1, 10] }],
  ['k-indep', { hands: [4, 5, 6, 8, 11, 13, 14], fingers: [1, 2, 3, 9, 10], balance: [7, 12] }],
  // SPEC-LH-FOUNDATIONS §4.1 (append only): k-sharm-65…69 written voicings (tenths, LH shells, 6/9 and 4ths, filled octaves,
  // locked hands) in Building chords; voicings-18 (rootless A / B, the first written ii–V–I) and k-cadlib-42 (drop 2 ii–V–I)
  // Owner 2026-12-23: k-sharm-7 and -8 (arpeggiated triads on every degree) are Technique, arpeggios
  ['k-sharm', { arpeggios: [7, 8], build: [...range(9, 18), 26, 33, 34, 35, 36, 39, 40, 41, 43, 44, ...range(47, 64), ...range(65, 69), 71, ...range(72, 77)], connect: [19, 20, 21, 22, 23, 24, 25, 31, 32, 37, 38, 42], scales: [1, 2, 3, 4, 5, 6, 45, 46], lines: [27, 28, 29], comping: [30] }],
  ['k-phrase', { melodic: range(1, 8) }],
  // SOLO v0.6 §10.3: k-harm-1 (the melody alone) is Repertoire; k-harm-2 shells under the melody; 3–13 the melody in the voicing
  ['k-harm', { pieces: [1], lhharmony: [2], chordmelody: range(3, 13) }],
  // k-tune-11…15 have no LH part in the generator (the RH embellishes over the band): Improvisation, not Solo (read at build)
  ['k-tune', { comping: [1, 2, 3, 4, 5], lines: [11, 12, 13, 14, 15], reharm: [7, 8, 9, 10], lhharmony: [6] }],
  ['k-solo', { lines: [1, 2, 3, 4, 5, 6, 7, 8, 10, 13], vocabulary: [9], lhharmony: [11, 12] }],
  ['k-ctx', { lines: [1, 2, 4, 5, 6, 8, 9, 10], connect: [7, 11, 12], comping: [13], lhharmony: [3] }],
  // SOLO §1.5 / SPEC-LH-FOUNDATIONS §4.2 S12: k-harrisline-37, the upbeat shells in the LH alone (LH harmony)
  ['k-harrisline', { lines: [2, 3, 4, 6, 7, 10, 11, 12, 13, 14, 15, 16, 18, 19, 20, 21, 25, 28, 30, 33, 34, 35], comping: [8, 9], lhharmony: [37] }],
  ['k-hlfast', { lines: range(1, 4) }],
  ['k-ctone', { reharm: range(1, 7) }],
  // SPEC-REHARM v2 §4: one step per rule (RBR_RULES, append only); k-rbr-43 (the chorale) waits for G-R8 and has no step
  ['k-rbr', { reharm: [...range(1, 42), ...range(44, 52)] }],
  ['k-mediant', { connect: range(1, 8) }],
  ['k-organ', { comping: range(1, 11) }],
  // k-tpair-3 (the LH holds the root: a drone) and -7 (the LH doubles the pair's lower notes) stay Improvisation (read at build)
  ['k-tpair', { lines: [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 13, 14, 15, 16], connect: [17, 18], chordmelody: [10], comping: [12] }],
  ['k-dimcol', { build: range(1, 7) }],
  ['k-keylick', { vocabulary: range(1, 20) }],
  ['k-keyx', { fingers: [1, 2, 4, 6], hands: [3, 5, 7, 8] }],
  // (the rule from generated LH, SP13: k-lh-2 "one chord, six places" plays the root alone, then grips — mixed, home LH
  // harmony; k-lh-9 "shells on the strong beats" puts a bass note between the shells — mixed)
  ['k-lh', { bass: [1, 10, 19], lhharmony: [2, 3, 4, 5, 6, 7, 8, 9, 17] }],
  // k-tex-4 (call and response: LH roots, then a shell answering) read at build: mixed (home LH harmony, also Bass)
  // SPEC-LH-FOUNDATIONS §4.2 S1–S5 (Q1 default (a)): k-tex-21…25, the LH part of each chord-melody texture alone, homed in
  // Chord melody (its first stage); S1 and S2 (a bass part) also credit Bass (STEP_ALSO)
  // SPEC-LH-FOUNDATIONS v0.2 §12.5 A: the RH rungs k-tex-28…46 homed with their R4 steps
  ['k-tex', { bass: [1, 28, 29, 30], lhharmony: [2, 3, 4, 5, 13, 17, 31, 32, 33, 34, 35, 36, 37], chordmelody: [6, 7, 8, 9, 10, 12, 14, 15, 16, 19, 20, 21, 22, 23, 24, 25, 26, 27, ...range(38, 46), 55, 56] }],
  // SOLO v0.4 §1.3 row 10 (LH-alone comp rhythms are Solo), landed with v0.6
  // SPEC-LH-FOUNDATIONS §4.2 S8: k-comp-9 shells in the comp rhythms (LH harmony); §4.3 C1: k-comp-10 the two-hand grip
  // alone in the comp rhythms (Comping)
  // v0.2 §13.3 F-B2: k-comp-17, 18 (Comping L5)
  // §12.5 A: k-comp-11, 12 (the RH rung R2 over the comp rhythms, homed as their R4 steps: LH harmony)
  ['k-comp', { lhharmony: [1, 2, 6, 7, 8, 9, 11, 12], comping: [10, 17, 18] }],
  ['k-impro', { lines: range(1, 7) }],
  // B5 (SPEC-PRACTICE-BY-SUBAREA §5.2): the improvisation stages, on top of the 807 drill steps (§6.2 counts drill steps)
  ['k-istage', { lines: stageNumsOf('lines'), vocabulary: stageNumsOf('vocabulary') }],
  ['k-read', { reading: range(1, 15) }],
  // k-pop-6 (a tune over a root-5th LH): Solo · Bass (SOLO §1.3 row 15; its app-written tune is still G7)
  // SPEC-LH-FOUNDATIONS §4.2 S9: k-pop-7, k-pop-2's LH line (root–5th–octave–5th) alone → Bass
  ['k-pop', { comping: range(1, 5), bass: [6, 7] }],
  // SPEC-LH-FOUNDATIONS §4.2 S10: k-brazil-15, the bossa bass with the surdo pickups alone → Bass
  ['k-brazil', { bass: [1, 10, 15], comping: [...range(2, 9), ...range(11, 14)] }],
  // SOLO §1.5 Solo forms (k-montuno-30…34: the figure in the LH alone → LH harmony, SOLO §10.3); SPEC-LH-FOUNDATIONS §4.2
  // S11 (Q1 default (a)): k-montuno-40, the doubling line in the LH alone, homed in Comping with the steps it prepares
  ['k-montuno', { bass: [19], comping: [...range(1, 18), 20, 40], lhharmony: range(30, 34) }],
  ['k-gospel', { comping: [...range(1, 11), 13, 14], scales: [12] }],
  // k-souljazz-7 (the LH shuffles guide-tone dyads with the band) read at build: LH harmony
  ['k-souljazz', { bass: [3, 6], lhharmony: [1, 2, 4, 5, 7] }],
  ['k-nola', { bass: [6, 7, 8], lhharmony: [1, 2, 3, 4, 5, 9] }],
  ['k-odd', { oddmeter: range(1, 7) }],
  ['k-pedal', { pedal: range(1, 7) }],
  ['k-classic', { pieces: range(1, 9) }],
  // SOLO v0.6 §10.3: k-gig-4, 6, 8 are Comping (no melody on top); k-gig-2 ballad 10ths are Bass
  ['k-gig', { connect: [1, 3, 5, 7, 9, 10, 11, 12], comping: [4, 6, 8], bass: [2] }],
  ['k-modes', { scales: range(1, 11) }],
  ['k-mmhm', { scales: range(1, 26) }],
  ['k-switch', { scales: range(1, 7) }],
  ['k-cadlib', { connect: [1, 2, 3, 4, 5, 6, 8, 9, 10, 12, 14, 15, 16, 17, 18, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42], bass: [7, 13], lhharmony: [11, 19] }],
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

// ------------------------------------------------------------------------------------------------ STEP_ALSO

/** A component of a take that credits a sub-area beside the step's home (SOLO v0.6 §10.2 item 3): the bass part (the LH
 *  notes on the pattern's bass onsets) or the chord part (the other LH notes). */
export type TakePart = 'bass' | 'chord';
export interface AlsoCredit {
  sub: PianoSubId;
  part: TakePart;
}
/** SOLO v0.6 §10.2 item 3 / §10.3: steps that credit a second sub-area by one component of the take. Each keeps ONE home in
 *  STEP_SUB (placement, Drills menu, minutes); a clean component writes `also:<sub>:<stepId>:<tier>`, read by `subOf` as
 *  `<sub>`. The mixed patterns (stride, waltz, oom-pah, "bass first, shell on the beat"; grouped steps whose other option
 *  is a bass line) home in LH harmony and credit Bass by their bass part; Chord melody over an LH bass (k-tex-7, -9)
 *  credits Bass the same way. Data only: a course or instrument adds its rows here. */
const ALSO_ROWS: [string, number[], AlsoCredit[]][] = [
  // (k-lh-3, -4 and k-harm-2: options with the root a 10th below or alone in the bass register — the rule's Bass part)
  ['k-lh', [2, 3, 4, 7, 8, 9, 17], [{ sub: 'bass', part: 'bass' }]],
  ['k-harm', [2], [{ sub: 'bass', part: 'bass' }]],
  ['accomp', [3, 4, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20], [{ sub: 'bass', part: 'bass' }]],
  // the classical mixed figures credit Bass by their bass part: the waltz (bass, chord, chord: accomp-31's waltz item,
  // accomp-33) and the broken chords 1-5-8-5 / 1-5-10-5 (accomp-34, -36: the bass on its own onset)
  ['accomp', [31, 33, 34, 36], [{ sub: 'bass', part: 'bass' }]],
  ['k-nola', [1, 2, 3, 4, 5, 9], [{ sub: 'bass', part: 'bass' }]],
  ['k-cadlib', [11, 19], [{ sub: 'bass', part: 'bass' }]],
  ['k-tex', [4, 5, 7, 9, 13, 17, 21, 22, 37], [{ sub: 'bass', part: 'bass' }]],
  // SOLO §1.5 / SPEC-LH-FOUNDATIONS S12: the montuno and cha-cha octave figures in the LH (octave bass + inner tones)
  ['k-montuno', [31, 34], [{ sub: 'bass', part: 'bass' }]],
  // SPEC-IMPROV-FOLD §14.4 (owner 2026-12-20): an improvisation stage take with both hands — the right hand's line over a
  // left-hand bass line or voicings (written by the stage, or the learner's own graded as accompaniment, improv/lhAccomp.ts)
  // — is a solo-piano take too: its clean bass part credits Bass, its clean chord part LH harmony
  ['k-istage', [...stageNumsOf('lines'), ...stageNumsOf('vocabulary')], [
    { sub: 'bass', part: 'bass' },
    { sub: 'lhharmony', part: 'chord' },
  ]],
];
export const STEP_ALSO: Readonly<Record<string, readonly AlsoCredit[]>> = Object.fromEntries(ALSO_ROWS.flatMap(([fam, ns, cs]) => ns.map((n) => [`${fam}-${n}`, cs])));
/** §10.2 item 3 "on harmonize material": a home sub-area whose takes carry whatever LH the player puts under the melody
 *  credits by the components the take held — a plain bass or chord LH credits one more sub-area, a mixed one two. */
export const HOME_ALSO: Readonly<Partial<Record<PianoSubId, readonly AlsoCredit[]>>> = {
  reharm: [
    { sub: 'bass', part: 'bass' },
    { sub: 'lhharmony', part: 'chord' },
  ],
};
/** The also-credits a step can write (its own row, else its home's). */
export const alsoCreditsOf = (stepId: string): readonly AlsoCredit[] => STEP_ALSO[stepId] ?? HOME_ALSO[STEP_SUB[stepId]] ?? [];
export const ALSO_PREFIX = 'also:';
/** `was:<sub>:<stepId>`: a pass from before the step moved to another sub-area (areaMap.ts MOVED_LEVELS), read by the old one. */
export const WAS_PREFIX = 'was:';
export const alsoRecordId = (sub: PianoSubId, stepId: string, tier: number): string => `${ALSO_PREFIX}${sub}:${stepId}:${tier}`;
/** The parts of an also-record id, or null. */
export function parseAlso(id: string): { sub: PianoSubId; stepId: string; tier: number } | null {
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
export const familySubs = (family: string): PianoSubId[] => Object.keys(ROWS.find(([f]) => f === family)?.[1] ?? {}) as PianoSubId[];

/** A step's sub-area. Accepts a level id, a rung exercise `<levelId>#r<t>` or a transfer record `xfer:<family>:<tier>`
 *  (its family's sub-area when the family sits in one; else undefined, never a guess). */
export function subOf(id: string): PianoSubId | undefined {
  // SPEC-LEVELS-BY-COMBINATION R1: a Touch or Time cell record (`cell:<axis>:<value>:<family>`) counts in its axis's sub-area
  if (id.startsWith('cell:var:')) return id.split(':')[3] as PianoSubId; // an axis variation's cell (levelReq variantCells): the sub-area is in the id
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
  // SPEC-ETUDES §2.2: the first O-classical rows (the mirror of Comping and Improvisation, O-jazz)
  etudes: { kind: 'O', track: 'classical' },
  dynamics: { kind: 'S' },
  balance: { kind: 'S' },
  articulation: { kind: 'S' },
  pedal: { kind: 'S' },
  pulse: { kind: 'S' },
  subdivision: { kind: 'V' },
  oddmeter: { kind: 'S' },
  build: { kind: 'V', sBelow: 3 },
  connect: { kind: 'V' },
  comping: { kind: 'O', track: 'jazz' },
  // SOLO v0.6 §10.6 item 1: Bass, Left-hand harmony and Harmonize a melody are V (a level per track from that track's items)
  bass: { kind: 'V' },
  lhharmony: { kind: 'V' },
  reharm: { kind: 'V' }, // v0.3 (owner 2026-12-15): harmonize a melody — classical functional / chorale, jazz reharm (SPEC-HARMONIZE)
  // owner 2026-12-19: Chord melody is jazz-only (a melody on top of jazz voicings; no classical counterpart). It was V with
  // no classical step at any level; as O-jazz a classical learner never sees it and never needs it (firstLevelOf null), and
  // the gates, the lists and the sweeps all read it from this one row.
  chordmelody: { kind: 'O', track: 'jazz' },
  vocabulary: { kind: 'O', track: 'jazz' },
  lines: { kind: 'O', track: 'jazz' },
  // owner walk 2026-12-19: the call-and-response phrases by ear (k-phrase) are jazz lines (chord tones, approaches, enclosures, bebop,
  // ii–V, altered), so a classical learner's Melody by ear is the k-ear melodies: one skill, material by track (V, was S)
  melodic: { kind: 'V' },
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
