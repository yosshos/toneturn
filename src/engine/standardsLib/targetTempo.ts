// The target tempo of a tune at a level (SPEC-STANDARDS-LIBRARY v1.6 §13.4): ONE ladder by the record's feel class x level,
// replaced level by level by the record's own `targetTempo` override (§13.4.2). Every ladder number is a proposal [P]: no
// source giving per-level tempos for jazz tunes was opened; rows are replaced when sourced (Aebersold play-along marks, the
// record's cited `tempo` range). Ballads never speed up: their target is the record's ballad tempo at every level (what
// grows is the voicing, the Role's own ladder). No target is above the record's `tempo.hi`. Pure.

import type { StandardEntry } from '../../content/standards/schema';

/** §13.4.1 the feel classes of the ladder. */
export type FeelClass = 'medium' | 'up' | 'latin' | 'ballad';

/** §13.4.1 [P] the ladder rows L0-L7 (L8 reads the record's `tempo.lo` in every class but Ballad). `null` = the record's
 *  `tempo.lo`. Medium swing; Up-tempo (as Medium at L0-L2); Bossa / Latin (the record's lo from L6). */
export const TEMPO_LADDER: Readonly<Record<Exclude<FeelClass, 'ballad'>, readonly (number | null)[]>> = {
  medium: [80, 80, 100, 120, 140, 160, 180, 200, null],
  up: [80, 80, 100, 140, 170, 200, 230, 260, null],
  latin: [80, 80, 100, 110, 120, 130, null, null, null],
};

/** §13.4.1 [P] the feel class from the record: ballad; bossa / latin / calypso; bebop or any feel whose usual tempo starts at
 *  200 bpm or more; every other feel (swing, waltz, modal, funk, rock, pop) is medium swing. A study form has no feel. */
export function feelClassOf(e: StandardEntry): FeelClass {
  if (!('feel' in e)) return 'medium';
  if (e.feel === 'ballad') return 'ballad';
  if (e.feel === 'bossa' || e.feel === 'latin' || e.feel === 'calypso') return 'latin';
  if (e.feel === 'bebop' || e.tempo.lo >= 200) return 'up';
  return 'medium';
}

/** §13.4 the target tempo (quarter-note bpm) of the tune at `level` (0-8): the override where it names the level, else the
 *  ladder; a ballad's is its own tempo at every level; clamped to the record's `tempo.hi`. A study form (no tempo range)
 *  keeps its own bpm. */
export function targetTempo(e: StandardEntry, level: number): number {
  if (!('tempo' in e)) return e.bpm;
  const lv = Math.max(0, Math.min(8, Math.round(level)));
  const own = e.targetTempo?.byLevel[lv];
  const cls = feelClassOf(e);
  const b = own ?? (cls === 'ballad' ? e.bpm : TEMPO_LADDER[cls][lv] ?? e.tempo.lo);
  return Math.min(e.tempo.hi, b);
}
