// Piano sub-areas, the parts that read the catalogue and the rank engine (SPEC-PRACTICE-BY-SUBAREA v2 chunk B0;
// PIANO-SUBAREAS §6). Pure.
//
// API:
//   • `stepsOfSub(sub, level?)`: the sub-area's steps (STEP_SUB order by level), optionally at one content level
//     (contentTier: 0–8, 9 = beyond Level 8). Levels are the content tiers as built (CALIBRATION-PIANO-GRADES §8.1: the
//     content tiers kept their level; SPEC Appendix B's remapped levels were not applied).
//   • `KNOWN_EMPTY`: the gating sub-area × level cells with no drill step today, each with its reason. SPEC Q15: such a
//     cell is not required for that promotion until content exists (tests/calibCells.test.ts keeps the list exact).
//   • `subCore(data, sub)`, `subLevel(data, sub)`: the learner's level in a sub-area through the one area-rank engine
//     (axisRankStageA → rankRange), on the area's exercises and passes filtered to the sub-area, high-water null, exactly
//     as the Technique sub-areas are ranked today (progressView `techniqueCore` inputs). No second engine.

import { axisRankStageA, type AxisExercise, type AxisPass, type AxisRankCore } from './axisRank';
import { contentTier } from './contentTier';
import { STEP_SUB, subOf, type PianoSubId } from './subAreas';

const BY_SUB = new Map<PianoSubId, { id: string; level: number | null }[]>();
function stepsWithLevel(sub: PianoSubId): { id: string; level: number | null }[] {
  let xs = BY_SUB.get(sub);
  if (!xs) {
    xs = Object.keys(STEP_SUB)
      .filter((id) => STEP_SUB[id] === sub)
      .map((id) => ({ id, level: contentTier(id) }))
      .sort((a, b) => (a.level ?? 99) - (b.level ?? 99));
    BY_SUB.set(sub, xs);
  }
  return xs;
}

/** The sub-area's drill steps, by level; with `level`, only the steps at that content level. */
export function stepsOfSub(sub: PianoSubId, level?: number): string[] {
  return stepsWithLevel(sub)
    .filter((s) => level === undefined || s.level === level)
    .map((s) => s.id);
}

const CALIB = 'CALIBRATION-PIANO-GRADES §8.3 move';
const GAP = 'content gap, PIANO-SUBAREAS §5';
const TRANSPOSE = 'content gap: the transpose ladder L1–L8 (AUDIT-BY-EAR §4.4); k-ear-8 is its only step (L4)';
/** Gating cells (first level ≤ L ≤ 8, in a jazz or a classical focus) that hold no drill step, with the reason. The five
 *  CALIBRATION moves are §8.4's emptied area cells seen per sub-area: touch@0 = articulation@0, byear@3 = harmonic@3,
 *  time@5 = subdivision@5, plus arpeggios@2 and pedal@5 that the area view hid. Its harmony@1 is not empty here
 *  (`k-first-10` block chords count in Harmony · building), and its time@3 (`k-rhythm-4`) is odd meters below L6. */
export const KNOWN_EMPTY: Readonly<Record<string, string>> = {
  'arpeggios@1': `${GAP} (arpeggios at L1, CALIBRATION §8.6)`,
  'arpeggios@2': `${CALIB}: arpeggios-4 / -5 / -7 → L6 / L5 / L4`,
  'hands@1': GAP,
  'dynamics@0': `${GAP} (f / p on a five-finger figure, CALIBRATION §8.6)`,
  'dynamics@1': `${GAP} (CALIBRATION §8.6)`,
  'dynamics@7': GAP,
  'dynamics@8': GAP,
  'balance@1': GAP,
  'balance@2': GAP,
  'balance@5': GAP,
  'balance@6': GAP,
  'balance@7': GAP,
  'balance@8': GAP,
  'articulation@0': `${CALIB}: control-1 (staccato scale) → L5; the five-finger staccato is new content`,
  'articulation@2': GAP,
  'articulation@3': GAP,
  'articulation@4': GAP,
  'articulation@7': GAP,
  'articulation@8': GAP,
  'pedal@5': `${CALIB}: k-pedal-3 (half pedal) → L7`,
  'pedal@6': GAP,
  'pedal@8': GAP,
  'pulse@0': GAP,
  'pulse@1': GAP,
  'pulse@3': GAP,
  'pulse@4': GAP,
  'pulse@5': GAP,
  'pulse@6': GAP,
  'pulse@7': GAP,
  'subdivision@3': GAP,
  'subdivision@5': `${CALIB}: k-rhythm-6 (5:4, 7:4) → beyond Level 8`,
  'subdivision@7': GAP,
  'subdivision@8': GAP,
  'connect@1': GAP,
  'melodic@3': `${GAP} (melodic L3 row, AUDIT-BY-EAR §4.4)`,
  'harmonic@3': `${CALIB}: k-ear-7 (harmonise by ear) → L8; the L3 bass-line row is new (AUDIT-BY-EAR §4.4)`,
  'harmonic@4': `${GAP} (k-ear-5 sits at L5; the L4 row is new, AUDIT-BY-EAR §4.4)`,
  'transpose@1': TRANSPOSE,
  'transpose@2': TRANSPOSE,
  'transpose@3': TRANSPOSE,
  'transpose@5': TRANSPOSE,
  'transpose@6': TRANSPOSE,
  'transpose@7': TRANSPOSE,
  'transpose@8': TRANSPOSE,
  'pieces@8': 'the k-classic drill set ends at L7; the library has L8 pieces (CLASSICAL-CATALOGUE)',
  'memory@8': 'a run mode of pieces: no drill steps by design (SPEC §6.2)',
};

/** What subCore reads: the area's exercises and pass records (as progressView builds them), plus placement. */
export interface SubLearnerData {
  exercises: readonly AxisExercise[];
  passes: readonly AxisPass[];
  placedTier?: number | null;
  courseTop?: number;
  started?: boolean;
}

/** The sub-area's Stage A core: the one rank rule on the sub-area's own exercises and passes. */
export function subCore(d: SubLearnerData, sub: PianoSubId): AxisRankCore {
  const exercises = d.exercises.filter((e) => subOf(e.id) === sub);
  const passes = d.passes.filter((p) => subOf(p.exerciseId) === sub);
  return axisRankStageA({ exercises, passes, rankHW: null, placedTier: d.placedTier ?? null, courseTop: d.courseTop ?? 8, started: d.started ?? passes.length > 0, barHW: null });
}

/** The learner's level in a sub-area (null = none yet). */
export const subLevel = (d: SubLearnerData, sub: PianoSubId): number | null => subCore(d, sub).rank;
