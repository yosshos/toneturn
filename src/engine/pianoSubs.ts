// The piano's sub-areas as data (SPEC-PRACTICE-BY-SUBAREA v2 §3.1, §6.1; PIANO-SUBAREAS §1, §6; AUDIT-BY-EAR §4.1): the sub-areas and
// their presentation modes, the drill steps of each, the second sub-area a take credits, and the scope per track. One part of the
// piano's row in courseContent.ts; subAreas.ts reads every course's. No lookups here.

import { stageNumsOf } from './improv/stageLadder';
import type { Mode, ModesDef } from './presentationMode';
import type { AlsoCredit, StepRow, SubAreaDef, SubKeyKind, SubScope } from './subAreas';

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

/** SPEC-PRESENTATION-MODES §2.2 (piano): the modes per sub-area. Technique by ear only for short patterns (mockup
 *  question 1, approved 2026-12-18: presentationMode.ts EAR_MAX_NOTES). */
const M = (allow: Mode[], home: Mode, rotate: boolean, bridge?: ModesDef['bridge']): ModesDef => ({ allow, home, rotate, ...(bridge ? { bridge } : {}) });
const TECH_MODES = M(['staff', 'diagram', 'symbol', 'ear', 'memory'], 'staff', true);
const STAFF_ONLY = M(['staff'], 'staff', false);
const EAR_ONLY = M(['ear'], 'ear', false);
const SUB_MODES: Readonly<Record<PianoSubId, ModesDef>> = {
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
export const PIANO_SUBS: readonly SubAreaDef[] = [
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
  S('build', 'harmony', 1, 'key', 'Building chords', 'בניית אקורדים', { keys: 'H', testNeeds: { voices: 2 } }),
  S('connect', 'harmony', 0, 'key', 'Connecting chords', 'חיבור אקורדים', { keys: 'H', testNeeds: { voices: 2 } }),
  // SPEC Q5: from L2. SPEC-TRACKS §2: Comping is O-jazz, so a classical-only learner never needs it (the old classical
  // first level, L5, is gone with the style focus)
  S('comping', 'comping', 2, 'key', 'Comping', 'ליווי', { keys: 'I', testNeeds: { hands: 2, voices: 3 } }),
  // SPEC-SOLO-PIANO v0.6 §10.1 (owner 2026-12-16): Solo piano = four sub-areas by the left hand's role; the RH (a melody or
  // an improvisation) is the variable inside each. LH alone is each LH role's first stage (§10.2 item 1). The retired
  // `lefthand` / `melodychords` have no second layer anywhere.
  S('bass', 'solo', 0, 'key', 'Bass', 'בס', { keys: 'H', rhFrom: 2 }),
  S('lhharmony', 'solo', 1, 'key', 'Left-hand harmony', 'הרמוניה ביד שמאל', { keys: 'H', rhFrom: 2, testNeeds: { voices: 2 } }),
  // SPEC-REHARM v2 (owner 2026-12-15, D1 / Q1): required from L1; L0 holds one practice rule (rb-root) that counts but never
  // blocks. No `fresh` flag (red team #1): the item is rule × key, the fresh tune per take is the generator's business.
  // SOLO v0.6 §10.1: moved whole from Harmony to Solo piano; the id stays so no stored record changes.
  S('reharm', 'solo', 1, 'key', 'Harmonize a melody', 'הרמוניזציה של מנגינה', { keys: 'H', roundFree: true, testNeeds: { hands: 2 } }),
  S('chordmelody', 'solo', 5, 'key', 'Chord melody', 'מנגינה באקורדים', { keys: 'H', testNeeds: { hands: 2, voices: 3 } }),
  // SPEC-CONTENT-PREREQ B.2 (owner 2026-12-21): an improvisation probe is the plain stage at its level (the one stage anchor)
  // plus one rule card of that level; its borderline confirmation is the same stage and rule one tempo step up (rising tempo
  // only there), not another anchor
  S('vocabulary', 'improv', 2, 'key', 'Vocabulary', 'אוצר מילים', { keys: 'I', ...IMPROV_TEST_UNIT }),
  S('lines', 'improv', 0, 'key', 'Lines', 'בניית קווים', { keys: 'I', ...IMPROV_TEST_UNIT }),
  // AUDIT-BY-EAR §4.1 / §6.1 (owner 2026-12-12): melodic L0; harmonic L3 (credit only L0–L2); transpose from L1, the
  // first level whose key set holds two keys of one mode, source and target both in K_T(L)
  // B3b (owner 2026-12-12): melody and harmony by ear are measured like scales — item = stage × key, fresh content, the
  // key set K_E(L) = K_H(L) (SPEC-SIGHT-READING-LADDER §9.2)
  S('melodic', 'byear', 0, 'key', 'Melody by ear', 'מנגינה מהשמיעה', { keys: 'H', fresh: true }),
  S('harmonic', 'byear', 3, 'key', 'Harmony by ear', 'הרמוניה מהשמיעה', { keys: 'H', fresh: true }),
  S('transpose', 'byear', 1, 'key', 'Transposition', 'טרנספוזיציה'),
  // AUDIT-BY-EAR §7.3: "Sing & play", credit only at every level, never in a gate, outside the By ear area level
  S('sing', 'byear', null, 'fresh', 'Sing & play', 'לשיר ולנגן'),
  // B3b (owner 2026-12-12): Sight-reading is measured like scales — item = stage × key, fresh passages, the reading key
  // set K_R(L) (SPEC-SIGHT-READING-LADDER §3.4)
  S('reading', 'reading', 0, 'key', 'Sight-reading', 'קריאה מהדף', { keys: 'R', fresh: true }),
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

function range(a: number, b: number): number[] {
  return Array.from({ length: b - a + 1 }, (_, i) => a + i);
}

/** Every shown piano step by family: sub-area → step numbers. Generated from the PIANO-SUBAREAS appendix (the §2 rule:
 *  level override → spec kind → family default), By ear split by content (AUDIT-BY-EAR §5: k-ear-1…4 and -9 and every
 *  k-phrase step = melodic; k-ear-5/6/7 and -10…16 = harmonic; k-ear-8 and -17…23 = transpose). Families are containers only. */
export const PIANO_STEPS: readonly StepRow[] = [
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

/** SOLO v0.6 §10.2 item 3 / §10.3: steps that credit a second sub-area by one component of the take. Each keeps ONE home in
 *  STEP_SUB (placement, Drills menu, minutes); a clean component writes `also:<sub>:<stepId>:<tier>`, read by `subOf` as
 *  `<sub>`. The mixed patterns (stride, waltz, oom-pah, "bass first, shell on the beat"; grouped steps whose other option
 *  is a bass line) home in LH harmony and credit Bass by their bass part; Chord melody over an LH bass (k-tex-7, -9)
 *  credits Bass the same way. Data only: a course or instrument adds its rows here. */
export const PIANO_ALSO: readonly (readonly [family: string, steps: readonly number[], credits: readonly AlsoCredit[]])[] = [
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
/** §10.2 item 3 "on harmonize material": a home sub-area whose takes carry whatever LH the player puts under the melody
 *  credits by the components the take held — a plain bass or chord LH credits one more sub-area, a mixed one two. */
export const PIANO_HOME_ALSO: Readonly<Partial<Record<PianoSubId, readonly AlsoCredit[]>>> = {
  reharm: [
    { sub: 'bass', part: 'bass' },
    { sub: 'lhharmony', part: 'chord' },
  ],
};

/** THE piano scope table (SPEC-TRACKS v0.3 §2, owner 2026-12-15), one row per sub-area. Data only: a row the owner
 *  changes is a one-line change here (v0.3 made Harmony · reharm V this way: the step tags say which item is which — the
 *  k-rbr steps carry SPEC-HARMONIZE §7 tags: the shared base, the classical ladder, the jazz ladder; a track with no item in a V cell yet is not held by it, the
 *  Q15 empty-cell rule, because the key gate and the bar count only the sub-areas with content at the level). Touch's piece evidence follows the track's
 *  repertoire (repertoireArea), its measures are S. `sing` never gates; it is S like the rest of By ear's melodic side. */
export const PIANO_SCOPE: Readonly<Record<PianoSubId, SubScope>> = {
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
