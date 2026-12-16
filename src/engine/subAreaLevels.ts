// Piano sub-areas, the parts that read the catalogue (SPEC-PRACTICE-BY-SUBAREA v2 chunk B0;
// PIANO-SUBAREAS §6). Pure.
//
// API:
//   • `stepsOfSub(sub, level?)`: the sub-area's steps (STEP_SUB order by level), optionally at one content level
//     (contentTier: 0–8, 9 = beyond Level 8). Levels are the content tiers as built (CALIBRATION-PIANO-GRADES §8.1: the
//     content tiers kept their level; SPEC Appendix B's remapped levels were not applied).
//   • `KNOWN_EMPTY`: the gating sub-area × level cells with no drill step today, each with its reason. SPEC Q15: such a
//     cell is not required for that promotion until content exists (tests/calibCells.test.ts keeps the list exact).
//   • The learner's level in a sub-area is NOT here: `subCore` / `subLevel` live in progressView.ts (the one place that
//     calls the area-rank engine, tests/repertoireReading.test.ts rr-one-engine), sharing `subAreaCore` with the
//     Technique sub-areas.

import { contentTier } from './contentTier';
import { STEP_SUB, type PianoSubId } from './subAreas';
import { rbrOrderRank } from './reharmRules';

const BY_SUB = new Map<PianoSubId, { id: string; level: number | null }[]>();
function stepsWithLevel(sub: PianoSubId): { id: string; level: number | null }[] {
  let xs = BY_SUB.get(sub);
  if (!xs) {
    xs = Object.keys(STEP_SUB)
      .filter((id) => STEP_SUB[id] === sub)
      .map((id) => ({ id, level: contentTier(id) }))
      .sort((a, b) => (a.level ?? 99) - (b.level ?? 99) || tie(sub, a.id) - tie(sub, b.id));
    BY_SUB.set(sub, xs);
  }
  return xs;
}

/** Ties inside a level: Harmony · reharm reads its teaching order (SPEC-HARMONIZE §5.3 RBR_ORDER; both tracks' lists, a
 *  shared step at its first place); every other sub-area keeps the STEP_SUB order. */
function tie(sub: PianoSubId, id: string): number {
  if (sub !== 'reharm') return 0;
  const r = rbrOrderRank(id, ['classical', 'jazz']);
  return Number.isFinite(r) ? r : 1e6;
}

/** The sub-area's drill steps, by level; with `level`, only the steps at that content level. */
export function stepsOfSub(sub: PianoSubId, level?: number): string[] {
  return stepsWithLevel(sub)
    .filter((s) => level === undefined || s.level === level)
    .map((s) => s.id);
}

const CALIB = 'CALIBRATION-PIANO-GRADES §8.3 move';
const GAP = 'content gap, PIANO-SUBAREAS §5';
const STD = 'one tune = one item, its pass the tune chip (SPEC-STANDARDS-LIBRARY §14.2, engine/tunes/): no drill steps by design';
/** Gating cells (first level ≤ L ≤ 8, in a jazz or a classical focus) that hold no drill step, with the reason. The
 *  CALIBRATION moves left are §8.4's emptied area cells seen per sub-area: byear@3 = harmonic@3, time@5 = subdivision@5,
 *  plus pedal@5 that the area view hid. Its harmony@1 is not empty here (`k-first-10` block chords count in Harmony ·
 *  building), and its time@3 (`k-rhythm-4`) is odd meters below L6. SPEC-PRACTICE-BY-SUBAREA §10 B10 filled 9 cells
 *  (arpeggios@1–2, articulation@0 / 4 / 7 / 8, dynamics@0 / 1 / 7: arpeggios-22 / -23, control-17…21, advanced-12 / -13) and the transposition ladder
 *  (transpose@1–3, @5–8: k-ear-17…23, AUDIT-BY-EAR §4.4);
 *  the spec's §10 "awaiting verified content" list names the source that would settle each cell left here. */
export const KNOWN_EMPTY: Readonly<Record<string, string>> = {
  'dynamics@8': GAP,
  'balance@5': GAP,
  'balance@6': GAP,
  'balance@7': GAP,
  'balance@8': GAP,
  'articulation@1': 'SPEC-LEVELS-BY-COMBINATION R2: control-2 (portato) re-tiered to L5; the L1 one-octave legato / staccato step is new content (piano-depth B §A1)',
  'articulation@2': GAP,
  'articulation@3': GAP,
  'pedal@8': 'SPEC-PEDAL §5.4 library check (2026-12-15): 12 public-domain L8 pieces carry engraved pedal, all qa unchecked; a piece-section step waits for the checked marks (P8.1)',
  'pulse@4': 'SPEC-TIME-DEPTH §3.3 P4.1 (a pause, then a tempo) waits for the fermata split and the re-anchored segment (§5.3)',
  'melodic@3': `${GAP} (melodic L3 row, AUDIT-BY-EAR §4.4)`,
  'harmonic@3': `${CALIB}: k-ear-7 (harmonise by ear) → L8; the L3 bass-line row is new (AUDIT-BY-EAR §4.4)`,
  'harmonic@4': `${GAP} (k-ear-5 sits at L5; the L4 row is new, AUDIT-BY-EAR §4.4)`,
  'bass@1': 'SPEC-SOLO-PIANO v0.6 §10.3 rule 3 (SP13, the LH read from the generator): k-lh-2 "one chord, six places" is mixed (the root alone, then grips), home LH harmony, credits Bass by its also-record; an L1 bass line LH alone (roots and 5ths) is new content',
  'bass@7': 'SPEC-SOLO-PIANO v0.6 §10.5 V4: jazz Bass L7 holds only mixed items (credited by their also-records: accomp-11, k-nola-4, k-tex-7 / -9); walking 10ths at tempo through a standard is new content',
  'pieces@8': 'the k-classic drill set ends at L7; the library has L8 pieces (CLASSICAL-CATALOGUE)',
  'memory@8': 'a run mode of pieces: no drill steps by design (SPEC §6.2)',
  'standards@0': STD,
  'standards@1': STD,
  'standards@2': STD,
  'standards@3': STD,
  'standards@4': STD,
  'standards@5': STD,
  'standards@6': STD,
  'standards@7': STD,
  'standards@8': STD,
};
