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

const GAP = 'content gap, PIANO-SUBAREAS §5';
const STD = 'one tune = one item, its pass the tune chip (SPEC-STANDARDS-LIBRARY §14.2, engine/tunes/): no drill steps by design';
/** Gating cells (first level ≤ L ≤ 8, in a jazz or a classical focus) that hold no drill step, with the reason. The
 *  CALIBRATION §8.4's emptied cells are all refilled. Harmony@1 is not empty here (`k-first-10` block chords count in
 *  Harmony · building), and time@3 (`k-rhythm-4`) is odd meters below L6. AUDIT-PIANO-READY S4 filled the 7 cells a tester
 *  at Levels 1–4 meets first (articulation@1–3: control-31 / -32 / -22 / -33 / -23 / -34; melodic@3: k-ear-24 / -25;
 *  harmonic@3–4: k-ear-26…29; pulse@4: k-rhythm-26 / -27). SPEC-PRACTICE-BY-SUBAREA §10 B10 filled 9 cells
 *  (arpeggios@1–2, articulation@0 / 4 / 7 / 8, dynamics@0 / 1 / 7: arpeggios-22 / -23, control-17…21, advanced-12 / -13) and the transposition ladder
 *  (transpose@1–3, @5–8: k-ear-17…23, AUDIT-BY-EAR §4.4);
 *  the spec's §10 "awaiting verified content" list names the source that would settle each cell left here. */
export const KNOWN_EMPTY: Readonly<Record<string, string>> = {
  'dynamics@8': GAP,
  'balance@5': GAP,
  'balance@6': GAP,
  'balance@7': GAP,
  'balance@8': GAP,
  'pedal@8': 'SPEC-PEDAL §5.4 library check (2026-12-15): 12 public-domain L8 pieces carry engraved pedal, all qa unchecked; a piece-section step waits for the checked marks (P8.1)',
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
