// SPEC-PRESENTATION-MODES + SPEC-LEVEL-TEST-ADAPTIVE, owner decisions 2026-12-17 (evening) item 4: how an item is shown,
// one pure rule for practice and the level test: the learner's strongest fitting channel.
//   • staff when the Reading level ≥ the item's level;
//   • else ear when By-ear is clearly stronger (EAR_STRONGER_BY) and the item is short enough to take in by ear;
//   • else the neutral mode: the keyboard diagram where it applies (the shape fits; up to DIAGRAM_TEST_MAX_LEVEL in the
//     level test, up to DIAGRAM_PRACTICE_MAX_LEVEL as practice's default display), else the symbol (chord symbol +
//     voicing name, or the exercise's name). Owner decisions 2026-12-17 (late): Technique the same.
// The Reading and By-ear units themselves keep their own channel (fresh, unnamed, generated material).
// Practice mode selection calls this same function (the weak-mode lean then rotates toward the weaker channel).

export type ProbeMode = 'staff' | 'ear' | 'diagram' | 'symbol';

/** Level test: the diagram is a neutral probe mode up to this level (owner 2026-12-17 late; Technique the same). */
export const DIAGRAM_TEST_MAX_LEVEL = 3;
/** Practice: the diagram is the default display up to this level only; from the next it is support on request. */
export const DIAGRAM_PRACTICE_MAX_LEVEL = 1;
/** "Clearly stronger": By-ear at least this many levels above Reading (guess; calibration per the spec's constants row). */
export const EAR_STRONGER_BY = 2;
/** Short enough to take in by ear: at most this many notes (guess). */
export const EAR_MAX_NOTES = 16;
/** The diagram applies to at most this many steps and octaves (SPEC-PRESENTATION-MODES §17: DIAG_MAX_STEPS, DIAG_MAX_OCT). */
export const DIAG_MAX_STEPS = 32;
export const DIAG_MAX_OCT = 3;

export interface ModeInput {
  /** The item's level (the unit's level being probed). */
  level: number;
  /** The measured Reading and By-ear levels (null = unknown). */
  reading: number | null;
  byEar: number | null;
  /** The item's size, when known (null: not known, so never ear and never a diagram). */
  shape: { notes: number; octaves: number } | null;
  /** The item is itself a Reading or By-ear item: it keeps its channel. */
  channel?: 'reading' | 'byear' | null;
  /** Where the rule runs (the diagram's level limit differs): default the level test. */
  use?: 'test' | 'practice';
}

/** The strongest fitting channel for an item (pure). */
export function strongestMode(x: ModeInput): ProbeMode {
  if (x.channel === 'reading') return 'staff';
  if (x.channel === 'byear') return 'ear';
  if (x.reading !== null && x.reading >= x.level) return 'staff';
  if (x.byEar !== null && x.byEar >= (x.reading ?? 0) + EAR_STRONGER_BY && x.shape && x.shape.notes <= EAR_MAX_NOTES) return 'ear';
  const diagramMax = x.use === 'practice' ? DIAGRAM_PRACTICE_MAX_LEVEL : DIAGRAM_TEST_MAX_LEVEL;
  const diagramFits = !!x.shape && x.level <= diagramMax && x.shape.notes <= DIAG_MAX_STEPS && x.shape.octaves <= DIAG_MAX_OCT;
  return diagramFits ? 'diagram' : 'symbol';
}
