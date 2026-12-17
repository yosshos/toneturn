// SPEC-HARMONY-ORDER v0.2 (owner 2026-12-18): the Harmony teaching order. Pure data, ids never change.
//
// HARMONY_TEACHES — the one teaching map (§2.2, §18 R3–R9): each Harmony step that opens a stage and the features
//   (the LF8 vocabulary of SPEC-LH-FOUNDATIONS §14.1: quality:*, voicing:*, ext:*, rhythm:*) it teaches. Every feature has
//   exactly one teaching step. NEEDS (needs.gen.ts) is generated from it (tests/lhFoundations.test.ts LF8), the voicing
//   class → Harmony step lookups (needs.ts harmonyStepFor, symbolsView HARMONY_STEPS) read it, and the colour limit
//   (drills/colourLimit.ts) reads it. tests/harmonyOrder.test.ts (HO1–HO4) checks it against what the steps play.
// HARMONY_ORDER_TIER — the levels of the moved and new steps (§3, §18), read by contentTier.ts TIER_OVERRIDE.
// HARMONY_ORDER_PLACEMENT — path ratings of the moved steps no other table rates (levelPlacement.ts PLACEMENT_TABLES);
//   a step another table already rates is moved in that table (no shadow entry, §18 R11).

/** Harmony step → the features it teaches (§2.2). */
export const HARMONY_TEACHES: Readonly<Record<string, readonly string[]>> = {
  'cadences-1': ['quality:triad'],
  'k-sharm-72': ['quality:6th', 'voicing:shell'],
  'k-sharm-65': ['quality:7th', 'voicing:tenth'],
  'k-sharm-71': ['voicing:shell2'],
  'k-sharm-66': ['rhythm:comp'],
  'k-sharm-73': ['quality:sus'],
  'k-sharm-74': ['ext:9', 'ext:13'],
  'voicings-18': ['voicing:rootless'],
  'k-sharm-75': ['voicing:six-nine'],
  'voicings-4': ['ext:b9', 'ext:b13'],
  'k-sharm-69': ['voicing:locked'],
  'k-cadlib-42': ['voicing:drop2'],
  'harris-9': ['voicing:drop3'],
  'k-sharm-76': ['ext:#9'],
  'voicings-7': ['ext:11', 'voicing:quartal'],
  'k-sharm-77': ['ext:#11'],
  'voicings-9': ['voicing:two-hand'],
  'k-sharm-68': ['voicing:filled-octave'],
  'jazz-4': ['voicing:ust'],
};

/** Feature → its one teaching step. */
export const TEACHER_OF: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(HARMONY_TEACHES).flatMap(([step, fs]) => fs.map((f) => [f, step] as const)));

/** [step, level, why] (§3, §18): the levels the order sets. */
export const HARMONY_ORDER_TIER: readonly (readonly [string, number, string])[] = [
  // the new steps (§3.1)
  ['k-sharm-72', 1, 'S1: 6th chords (maj6, m6) before the first 7th'],
  ['k-sharm-73', 2, 'S2: sus, after the shells'],
  ['k-sharm-74', 2, 'S3: 9 and 13 on the shells'],
  ['k-sharm-75', 3, 'S4: 6/9 grips with the rootless voicings'],
  ['k-sharm-76', 5, 'S7: ♯9 and alt into major, after drop 2'],
  ['k-sharm-77', 5, 'S9: ♯11 after the natural 11 (So What)'],
  // the moves (§3; §18 R1b, R2, R7)
  ['k-sharm-43', 2, 'S0: triad inversions on every degree with the triads'],
  ['k-sharm-44', 2, 'S0: triad inversions, minor scales'],
  ['voicings-18', 3, 'S4: rootless after root-position 7ths, shells, sus and 9 / 13'],
  ['k-sharm-49', 4, 'S5: 7th-chord inversions, block, before drop 2'],
  ['k-sharm-50', 4, 'S5: 7th-chord inversions, block, minor scales'],
  ['k-cadlib-17', 4, 'S5: four-way close before drop 2'],
  ['k-sharm-69', 4, 'S5: locked hands before drop 2'],
  ['k-cadlib-42', 4, 'S6: drop 2 after the close forms'],
  ['voicings-7', 5, 'S8: natural 11, So What'],
  ['voicings-13', 5, 'rootless through the progressions sound ♯11: after k-sharm-77'],
  ['k-sharm-67', 5, '6/9 and 4ths: after So What and ♯11'],
  ['jazz-4', 7, 'S10: upper structures'],
  ['k-reharm-1', 7, 'S10: altered dominants with upper structures, drop 2 / 3, quartal'],
  ['k-reharm-2', 7, '§18 R2: its ♭VI triad over V7 is an upper structure, after jazz-4'],
  // the colour ↔ scale link (§5.2, Q5)
  ['harris-1', 4, 'the 6th-diminished scale with locked hands (L4)'],
  ['harris-25', 5, 'the minor 6th-diminished scale with harris-10 (L5)'],
  // Comping steps that play a voicing type before its teacher move after it (§18 R1b)
  ['k-brazil-3', 3, 'rootless voicings: after voicings-18 (L3)'],
  ['k-brazil-4', 3, 'rootless voicings: after voicings-18 (L3)'],
  ['k-brazil-7', 5, 'its 4ths stack (quartal): after voicings-7 (L5)'],
  ['k-gospel-5', 5, 'its RH walk-up grips read as 4ths stacks (quartal): after voicings-7 (L5)'],
  ['k-tex-36', 5, 'its LH shell with the RH line reads as drop 3: after harris-9 (L5)'],
];

/** Path ratings of the moved steps no other table rates (§3, §18). */
export const HARMONY_ORDER_PLACEMENT: Record<string, number> = {
  'voicings-2': 915, // S1: 7th chords in root position, right after the 6th chords and the tenths
  'voicings-7': 1300, // S8: So What, after drop 2 (L4) and the altered dominant into major
  'voicings-13': 1315, // after ♯11 (k-sharm-77, 1310)
  'k-reharm-3': 1295, // ballad voicings: after k-sharm-76 (♯9, 1290)
  'k-reharm-1': 1475, // S10: after jazz-4
  'k-reharm-2': 1478, // §18 R2: after jazz-4 and k-reharm-1
  'jazz-4': 1465, // S10: upper structures
  // Comping / Solo steps re-rated after their teachers (§4.2, §18 R1b)
  'k-lh-2': 870, // after k-sharm-71 (855)
  'k-brazil-3': 1066, // after voicings-18 (1065)
  'k-brazil-4': 1067,
  'k-brazil-5': 1070,
  'k-souljazz-4': 1340, // after k-cadlib-42 (drop 2, 1335)
  'k-tex-36': 1265, // after harris-9 (drop 3, L5 · 1260)
  'k-brazil-7': 1302, // after voicings-7 (quartal, L5 · 1300)
  'k-gospel-5': 1304,
};

/**
 * The colour ↔ scale soft link (§5, D4): each taught colour and the scale it lives in. The scale step comes at the
 * colour's level or earlier (HO3), the colour's intervals are inside the scale's (HO3, by construction), and NEEDS
 * carries the link as a soft row (`scale:<name>`, strength 'soft': it shows and ranks, it never closes a step).
 */
export interface ColourScale {
  /** the colour feature (HARMONY_TEACHES vocabulary) */
  feature: string;
  /** the scale, by name (the soft row's feature: `scale:<scale>`) */
  scale: string;
  /** the first step that plays the scale from its own root */
  step: string;
  /** the colour chord over its root, and the scale over the same root */
  chord: readonly number[];
  pcs: readonly number[];
  /** the source (§5.2) */
  ref: string;
}
export const COLOUR_SCALE: readonly ColourScale[] = [
  { feature: 'ext:9', scale: 'mixolydian', step: 'k-sharm-1', chord: [0, 2, 4, 7, 9, 10], pcs: [0, 2, 4, 5, 7, 9, 10], ref: 'owner chord-scale table: 9 / 13 on a dominant' },
  { feature: 'quality:sus', scale: 'mixolydian', step: 'k-sharm-1', chord: [0, 5, 7, 10], pcs: [0, 2, 4, 5, 7, 9, 10], ref: 'Levine JPB ch4 (sus with the dominant scale)' },
  { feature: 'voicing:six-nine', scale: 'major', step: 'scales-1', chord: [0, 2, 4, 7, 9], pcs: [0, 2, 4, 5, 7, 9, 11], ref: 'the 6/9 of the major key' },
  { feature: 'ext:b9', scale: 'harmonic-minor', step: 'scales-5', chord: [0, 1, 4, 7, 8, 10], pcs: [0, 1, 4, 5, 7, 8, 10], ref: 'V of the harmonic minor of the target (its 5th mode)' },
  { feature: 'voicing:locked', scale: 'sixth-diminished', step: 'harris-1', chord: [0, 4, 7, 9], pcs: [0, 2, 4, 5, 7, 8, 9, 11], ref: 'Harris: the 6th chord and its diminished' },
  { feature: 'ext:#9', scale: 'altered', step: 'jazz-5', chord: [0, 1, 3, 4, 8, 10], pcs: [0, 1, 3, 4, 6, 8, 10], ref: 'the altered scale (melodic minor from the ♭9)' },
  { feature: 'ext:11', scale: 'dorian', step: 'scales-19', chord: [0, 2, 3, 5, 7, 10], pcs: [0, 2, 3, 5, 7, 9, 10], ref: 'owner chord-scale table: m11, So What' },
  { feature: 'ext:#11', scale: 'lydian', step: 'scales-22', chord: [0, 4, 6, 7, 11], pcs: [0, 2, 4, 6, 7, 9, 11], ref: 'maj7♯11 = Lydian' },
];
