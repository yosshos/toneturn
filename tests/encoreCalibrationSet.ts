// The encore difficulty calibration set (SPEC-PHRASE-STUDIO §10.8.6-7): the 71 piano levels that carry their OWN
// grade-cited placement (LEVEL_PLACEMENT) and whose difficulty the notes show. It is a frozen list, locked with the v2
// estimator (PHRASE_DIFF_V = 2: rho 0.81 / mean error 123 on the set, per-family bounds in encoreDifficulty.test.ts).
//
// A level added to the app later does NOT join it by itself. From 2026-12-19 the canon-gap levels (arpeggios-24..31,
// scales-41/42, the classical left-hand figures accomp-21..37) are placed at the base of their content tier's band
// (tierBase, AUDIT-RATING-TIER): a tier is a step function of the grade, not a grade-cited rating for that level, so
// such a level says nothing about how well the estimator orders notes. Folding them in moved scales to 102.7 mean error
// and the set to 98 levels with no change to the estimator. Adding a level here is a re-lock: refit or re-bound, and
// say why in the test.
export const ENCORE_CALIBRATION_IDS: readonly string[] = [
  'k-first-1', 'k-first-2', 'k-first-3', 'k-first-4', 'k-first-5', 'k-first-6', 'k-first-7', 'k-first-8',
  'k-first-9', 'k-first-10', 'k-first-11', 'scales-7', 'scales-15', 'scales-19', 'scales-20', 'scales-21',
  'scales-28', 'scales-29', 'scales-37', 'arpeggios-9', 'arpeggios-14', 'arpeggios-15', 'arpeggios-16',
  'cadences-5', 'cadences-6', 'fingers-15', 'fingers-16', 'fingers-17', 'fingers-18', 'control-10',
  'control-11', 'control-12', 'k-rhythm-2', 'k-tpair-1', 'k-tpair-2', 'k-tpair-3', 'k-tpair-4', 'k-tpair-5',
  'k-tpair-6', 'k-tpair-7', 'k-tpair-8', 'k-tpair-10', 'k-tpair-17', 'k-read-1', 'k-read-2', 'k-read-3',
  'k-read-4', 'k-read-5', 'k-read-6', 'k-read-7', 'k-read-8', 'k-read-9', 'k-read-10', 'k-read-11',
  'k-read-12', 'k-pop-1', 'k-pop-2', 'k-pop-3', 'k-pop-4', 'k-pop-5', 'k-pop-6', 'k-pop-7', 'k-classic-1',
  'k-classic-2', 'k-classic-3', 'k-classic-4', 'k-classic-5', 'k-classic-6', 'k-classic-7', 'k-classic-8',
  'k-classic-9',
];
