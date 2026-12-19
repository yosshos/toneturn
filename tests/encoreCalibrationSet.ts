// The encore difficulty calibration set (SPEC-PHRASE-STUDIO §10.8.6-7): the 71 piano levels that carried their OWN
// grade-cited placement and whose difficulty the notes show, with that placement. It is a frozen reference, locked with
// the v2 estimator (PHRASE_DIFF_V = 2: rho 0.81 / mean error 123 on the set, per-family bounds in encoreDifficulty.test.ts).
//
// Why a copy and not LEVEL_PLACEMENT: from 2026-12-19 a level's path rating is derived from its content tier (a step
// function of the grade, AUDIT-RATING-TIER) and the table keeps only entries that sit in their tier's band; the canon-gap
// levels (arpeggios-24..31, scales-41/42, accomp-21..37) are placed at their tier's base. Neither says how well the
// estimator orders notes, and both move whenever the ladder is re-derived. The calibration needs fixed reference values:
// these are the table's values at 0.230 (f2e1b323a), the last release before the derivation. A level joins the set only
// as a re-lock: add its grade-cited value, refit or re-bound, and say why in the test.
export const ENCORE_CALIBRATION: Readonly<Record<string, number>> = {
  'k-first-1': 690, 'k-first-2': 712, 'k-first-3': 724, 'k-first-4': 736, 'k-first-5': 750, 'k-first-6': 764,
  'k-first-7': 778, 'k-first-8': 792, 'k-first-9': 830, 'k-first-10': 865, 'k-first-11': 900, 'scales-7': 900,
  'scales-15': 1020, 'scales-19': 1000, 'scales-20': 1060, 'scales-21': 1240, 'scales-28': 880,
  'scales-29': 960, 'scales-37': 900, 'arpeggios-9': 930, 'arpeggios-14': 1300, 'arpeggios-15': 1150,
  'arpeggios-16': 1240, 'cadences-5': 1330, 'cadences-6': 1050, 'fingers-15': 1240, 'fingers-16': 1270,
  'fingers-17': 1300, 'fingers-18': 1330, 'control-10': 940, 'control-11': 780, 'control-12': 1000,
  'k-rhythm-2': 1150, 'k-tpair-1': 1350, 'k-tpair-2': 1400, 'k-tpair-3': 1420, 'k-tpair-4': 1450,
  'k-tpair-5': 1500, 'k-tpair-6': 1540, 'k-tpair-7': 1560, 'k-tpair-8': 1580, 'k-tpair-10': 1640,
  'k-tpair-17': 1460, 'k-read-1': 800, 'k-read-2': 860, 'k-read-3': 930, 'k-read-4': 1000, 'k-read-5': 1070,
  'k-read-6': 1140, 'k-read-7': 1210, 'k-read-8': 1280, 'k-read-9': 1340, 'k-read-10': 1400, 'k-read-11': 1450,
  'k-read-12': 1520, 'k-pop-1': 930, 'k-pop-2': 1000, 'k-pop-3': 1060, 'k-pop-4': 1120, 'k-pop-5': 1180,
  'k-pop-6': 1250, 'k-pop-7': 990, 'k-classic-1': 770, 'k-classic-2': 830, 'k-classic-3': 910,
  'k-classic-4': 990, 'k-classic-5': 1090, 'k-classic-6': 1190, 'k-classic-7': 1270, 'k-classic-8': 1360,
  'k-classic-9': 1450,
};
