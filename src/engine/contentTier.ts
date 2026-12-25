// The one content-tier table (docs/SPEC-SKILL-MAP.md v7 §4.1 `contentTierOf`; docs/research/CONTENT-TIER-AUDIT.md): the
// skill-scale level 0–8 (voice 0–7) at which every exercise of every course belongs. Pure; ids are never changed.
//
// Lookup order for an instrument level (SM §4.1, one function, no runtime guesswork):
//   1. TIER_OVERRIDE — spec-set values: SM §4.1 content anchors, SM §4.2, SM Appendix B's notes, the drums placements
//      (RESEARCH-TOP-TIERS §6.3 via SM §4.2) and docs/SPEC-SCALE-SWITCHING.md's rung tables; per option where the spec
//      keys by spec index (`voicings-17`, the `k-sharm-12` Harris options).
//      The level's own `contentLevel` (LevelDef): a new family's content says its place where it is written.
//   2. The key-ladder rung home tier (topLadder.ts `topRungs`): the lowest `min` of the rungs that name the level (the
//      option's own rungs when an option is asked; an option no rung picks takes the level's lowest rung, the Appendix B
//      rule for uncovered options).
//   3. APPENDIX_B — SM Appendix B as written (r = path-rating proposal in T, G = guitar grade → T, R = rung tier).
//   4. Derived — nothing in a spec: the level's path rating as a T tier (`tierOfRating`, RESEARCH-TOP-TIERS §1.2), else
//      its item's tempo tier (`itemTier`), with the reason.
// Voice: voiceTier.ts (`VOICE_TIER` verified basis = spec, else its interim rating rule = derived). Ear: `EAR_TIER`
// (PM §3.4) = spec; an Ear topic level it does not place yet = derived from its path difficulty.
// A spec range is kept in `range`; `tier` is the pick the spec states, else the derived value clamped into the range.
//
// API: `contentTierOf(id, option?)` (a level id, `vocal:<ref>`, an Ear `topic:level`, or a family / topic id → the
// family's lowest level, its range over the levels), `contentTier(id, option?)` (the number), `levelContentTiers(fams)` /
// `voiceContentTiers()` / `earContentTiers()` (every exercise with its entry), `legacyLevelTier(id)` (the pre-table interim
// rule, for the derived entries and the audit). Readers (2026-12-09): the coach's variation tier, the area levels
// (progressView.exerciseTier: an exercise and every pass of it), hence the daily plan's area tiers, and the level test's
// placement (testPlacement.levelTierOf); the path follows later (docs/research/CONTENT-TIER-AUDIT.md §6).

import { inCourse } from './courses';
import { DEFAULT_DRILL_SETTINGS } from './drills/types';
import type { FamilyDef, LevelDef } from './drills/generate';
import { familyById, specDrills } from './drills/plan';
import { itemTier, tierOfRating } from './drills/tiers';
import { APART_MOVES, PIANO_RUNG_MOVES, type TopRung } from './drills/ladders';
import { LATER_MINS, topRungs } from './drills/topLadder';
import { techDifficulty } from './ladderFacts';
import { placedPianoRating, stepCatalogue } from './path';
import { VOICE_FAMILIES } from './voiceFamilies';
import { voiceBasisTier, voiceTierOf, VOICE_TIER } from './voiceTier';
import { EAR_TIER } from '../content/earTier';
import { STAGES, stageStepId } from './improv/stageLadder';
import { countNoun } from './plural';
import { RBR_RULES, rbrStepId } from './reharmRules';
import { HARMONY_ORDER_TIER } from './harmonyOrder';
import { allFamilies } from './drills/catalogue';

export type TierSource = 'spec:override' | 'spec:level' | 'spec:rung' | 'spec:table' | 'spec:voice' | 'spec:ear' | 'derived';
export interface ContentTier {
  tier: number;
  /** The spec's range, when it gives one (`tier` is inside it). */
  range?: readonly [number, number];
  source: TierSource;
  /** Where the value comes from (spec section, table cell or code). */
  ref: string;
  /** Why, for overrides and derived entries. */
  reason?: string;
}

import { BEYOND_L8, HARMONIZE_MOVED, overrideOf, TIER_OVERRIDE } from './tierOverride';
export { BEYOND_L8, countsTowardLevels, HARMONIZE_MOVED, overrideOf, TIER_OVERRIDE, type Ov } from './tierOverride';

/**
 * The levels CALIBRATION-PIANO-GRADES §5.2 (owner 2026-12-11) places: its overrides above and its rung moves
 * (topLadder.ts PIANO_RUNG_MOVES, APART_MOVES). The calibration is the newer owner decision, so it stands over the older
 * spec cells (SM §4.1 / §4.2 / Appendix B) for these levels; the coverage tests read this set.
 */
export const CALIBRATED_LEVELS: ReadonlySet<string> = new Set([
  ...Object.entries(TIER_OVERRIDE).filter(([, o]) => o.ref === 'CALIBRATION-PIANO-GRADES §5.2').map(([id]) => id.replace(/:\d+$/, '')),
  ...Object.keys(PIANO_RUNG_MOVES),
  ...Object.keys(APART_MOVES),
]);

/**
 * Levels an owner decision puts Beyond Level 8 outside the calibration: the improvisation stages at STAGE_BEYOND_L8
 * (6c trading fours, owner Q18 2026-12-14: as stride, Beyond L8). The coverage tests accept BEYOND_L8 for these too.
 */
export const OWNER_BEYOND_LEVELS: ReadonlySet<string> = new Set([
  ...STAGES.flatMap((st, i) => (st.level === BEYOND_L8 ? [stageStepId(i)] : [])),
  // SPEC-REHARM v2 §4.4 / Q4 (owner 2026-12-14: one ladder L0-L8 + beyond): the rules beyond Level 8 (Coltrane, the
  // cycle tune, negative harmony, reharm at sight) are records, never gating; the chorale waits for G-R8 and has no step
  ...RBR_RULES.filter((r) => !r.waits && r.level === BEYOND_L8).map((r) => rbrStepId(r)),
  // SPEC-HARMONIZE §4.3: planing (k-reharm-18) with its rules beyond Level 8
  ...HARMONIZE_MOVED.filter(([, t]) => t === BEYOND_L8).map(([id]) => id),
]);

/**
 * Levels where two spec sources give different tiers, each with how the specs themselves resolve it (the coverage test
 * fails on any disagreement not listed here; docs/research/CONTENT-TIER-AUDIT.md explains them for the owner).
 */
/** SPEC-HARMONY-ORDER v0.2 (owner 2026-12-18): the levels the Harmony order sets. A newer owner decision than the skill
 *  map's tables (SM §4.1 / §4.2, Appendix B, the key-ladder rungs): the order wins wherever they differ. */
export const HARMONY_ORDER_LEVELS: ReadonlySet<string> = new Set(HARMONY_ORDER_TIER.map(([id]) => id));
const orderWins = (ids: string[]): [string, string][] =>
  ids.map((id) => [id, `another source gives another level; SPEC-HARMONY-ORDER v0.2 (owner 2026-12-18) places it at L${HARMONY_ORDER_TIER.find(([x]) => x === id)![1]} (${HARMONY_ORDER_TIER.find(([x]) => x === id)![2]}). The newer owner decision wins.`]);
export const JUSTIFIED_CONFLICTS: Readonly<Record<string, string>> = {
  // SPEC-HARMONY-ORDER v0.2 §3 (owner 2026-12-18): the Harmony teaching order
  // (the by-key rungs of k-sharm-43 / -44 / -49 / -50, k-cadlib-17 and harris-1 are derived from these levels since the
  // owner decision 2026-12-18, topLadder.ts rungLevel: no second source left to disagree)
  ...Object.fromEntries(orderWins(['jazz-4', 'k-brazil-3', 'k-brazil-4', 'k-brazil-7', 'k-gospel-5', 'k-reharm-1', 'k-reharm-2'])),
  // SPEC-HARMONIZE v0.3 §4.3 (owner 2026-12-15, Q4 the jazz spread): the moved reharm steps follow their rules
  'k-reharm-4': 'Appendix B R8; SPEC-HARMONIZE §4.3 moves it to L6 (its devices sit at L5–L6 now). The newer owner decision wins.',
  'k-ctone-6': 'Appendix B r8; SPEC-HARMONIZE §4.3 puts it at L7, right before its rule rb-bass-chrom (L7). The newer owner decision wins.',
  'k-theory-5': 'Appendix B r8; SPEC-HARMONIZE §4.3 puts it at L7, right before its rule rb-cliche (L7). The newer owner decision wins.',
  'k-reharm-18': 'Appendix B r8; SPEC-HARMONIZE §4.3 puts planing beyond Level 8 (owner: experimental, a record). The newer owner decision wins.',
  'control-2': 'Appendix B lists r1; SPEC-LEVELS-BY-COMBINATION R2 (owner-approved 2026-12-14) tiers a Touch step by its demand: portato opens at L5 (VAR §2.10). The override wins.',
  'voicings-13': 'Appendix B lists r8 (a path-rating proposal); SM §4.2 and Appendix B’s own Harmony note set T4 by the rootless anchor. §4.2 wins (§4.1: overrides first).',
  'voicings-14': 'Appendix B lists r8 (a proposal); SM §4.2 sets T4 (rootless T4 + rhythm set T3). §4.2 wins.',
  'd-chapin-2': 'Appendix B lists r8 (a proposal) but notes "RESEARCH-TOP-TIERS §6.3: 2–3 → T7"; SM §4.2 sets T7. §4.2 wins.',
  'd-chapin-3': 'as d-chapin-2: §4.2 T7 over the r8 proposal.',
  // the piano canon, wave 1 (.claude/docs-src/canon-gap.md, owner-approved plan 2026-12-07): the key-ladder rung places
  // the level by the audited canon; Appendix B's value is a path-rating proposal (r). The rung wins (§4.1 step 2).
  'cadences-4': 'Appendix B r2 (a proposal); the canon audit places ii6, the circle and V/V after the cadential 6/4 (B2 T3–4) and before the secondary dominants (B14 T5–6): rung T4.',
  'k-cadlib-7': 'Appendix B r7 (a proposal); the canon audit (§3 item 6, F1) places the walking left hand at T4–5, after rootless (T4): rung T5.',
  'k-cadlib-10': 'Appendix B r8 (a proposal); the canon audit (D10) places drop 2 over the ii–V with drop 2 up the scale (T5): rung T5.',
  'k-cadlib-14': 'Appendix B r8 (a proposal); the canon audit (D11) places drop 3 over the ii–V with drop 3 up the scale (T6): rung T6.',
  'k-keys-7': 'Appendix B r7 (a proposal); the approved plan puts the key change through the diminished in block K at T6–7: rung T6.',
  'k-keys-8': 'Appendix B r8 (a proposal); the approved plan puts the key change through the diminished in block K at T6–7: rung T7.',
  // the technique gaps (acceptance run 2026-12-07): the one-hand inversions wired as key-ladder rungs
  'arpeggios-2': 'Appendix B r1 (a proposal); canon-gap A16 puts the inversions at T6–7 hands together (ABRSM Gr 7–8, RCM L8–10), so each hand comes one step before, after the hands-together root position (arpeggios-3, T3): rung T4.',
  'arpeggios-9': 'Appendix B r2 (a proposal); as arpeggios-2, the minor inversions in each hand before the hands-together inversions (T6): rung T4.',
  // canon wave 2 (coordinator 2026-12-07): oblique motion beside the first borrowing rungs (k-sharm-19 / -20, T6)
  'k-sixdim-3': 'Appendix B r7 (a proposal); oblique motion over a held bass sits with the first borrowing rungs (k-sharm-19 / -20) at T6: rung T6.',
  'harris-25': 'Appendix B / the rung gives another level; SPEC-PIANO-DEPTH §12 (owner 2026-12-14) moves it so the scope is monotone inside its family: the override wins (§4.1: overrides first).',
  'k-vl-1': 'Appendix B r2 (a proposal); SPEC-PIANO-DEPTH Q3 (owner 2026-12-14) gives connect its Level 1 step: the override wins (§4.1).',
  'k-modes-1': 'Appendix B / the rung gives another level; SPEC-PIANO-DEPTH §12 (owner 2026-12-14) moves it so the scope is monotone inside its family: the override wins (§4.1: overrides first).',
  'k-modes-2': 'Appendix B / the rung gives another level; SPEC-PIANO-DEPTH §12 (owner 2026-12-14) moves it so the scope is monotone inside its family: the override wins (§4.1: overrides first).',
  'k-modes-4': 'Appendix B / the rung gives another level; SPEC-PIANO-DEPTH §12 (owner 2026-12-14) moves it so the scope is monotone inside its family: the override wins (§4.1: overrides first).',
  'scales-19': 'Appendix B / the rung gives another level; SPEC-PIANO-DEPTH §12 (owner 2026-12-14) moves it so the scope is monotone inside its family: the override wins (§4.1: overrides first).',
  'scales-23': 'Appendix B / the rung gives another level; SPEC-PIANO-DEPTH §12 (owner 2026-12-14) moves it so the scope is monotone inside its family: the override wins (§4.1: overrides first).',
  'scales-25': 'Appendix B / the rung gives another level; SPEC-PIANO-DEPTH §12 (owner 2026-12-14) moves it so the scope is monotone inside its family: the override wins (§4.1: overrides first).',
  'scales-27': 'Appendix B / the rung gives another level; SPEC-PIANO-DEPTH §12 (owner 2026-12-14) moves it so the scope is monotone inside its family: the override wins (§4.1: overrides first).',
  'scales-30': 'Appendix B / the rung gives another level; SPEC-PIANO-DEPTH §12 (owner 2026-12-14) moves it so the scope is monotone inside its family: the override wins (§4.1: overrides first).',
  'scales-34': 'Appendix B / the rung gives another level; SPEC-PIANO-DEPTH §12 (owner 2026-12-14) moves it so the scope is monotone inside its family: the override wins (§4.1: overrides first).',
};

// ------------------------------------------------------------------------------------------------ 3. Appendix B

/** SM Appendix B as written (tests/contentTier.test.ts re-reads the spec and compares): `n[-m]:<r|G|R|''>k[-hi]`;
 *  `*` = every level of the family. Families not listed are rung families, Repertoire or covered by the overrides. */
export const APPENDIX_B: Readonly<Record<string, string>> = {
  scales: '1-2:r0 3:r1 5-7:r2 9:r5 12:r7 15-16:r2 20:r3 23:r8 25:r8 27:r8 30:r8 34:r8',
  arpeggios: '1:r0 2:r1 4-5:r2 7:r2 9:r2 13:r8 14:r5',
  'k-sharm': '1-2:r2',
  'b-scale': '11:r8',
  'k-first': '1-7:r0 8-10:r1 11:r2',
  fingers: '1-2:r0 3:r1 4-6:r2 7:r3 8:R4 9:r5 10:R6 11:r6 12:r7 13:R7 14:r8 15:R2 16:R4 17:R5 18:R6',
  advanced: '2:r4 5:r6 7:r8',
  'k-indep': '2:r3 5:r5',
  'k-modes': '*:r8 3:R5',
  'k-mmhm': '1-26:r8',
  'k-keyx': '1:3 2:4 3-4:3 5:2 6-7:3 8:7',
  control: '1:r0 2:r1 3-5:r2 6:r3 7:r4 8:R3 9:r6 10:r2 11:r0 12:r2 13-14:r3 15:r4 16:r5',
  'k-pedal': '1:r2 2:r4 3:r5',
  'k-rhythm': '1:r2 2:r4 3:r2 4:r3 5:r4 6:r5 7:r6',
  cadences: '1:R0 2:R2 3:R0 4:r2 5:r6 6:r2 7:R2',
  voicings: '1-3:r2 4:r3 5-6:r4 7:r5 8-9:r6 10:r7 12-16:r8',
  'k-vl': '1-3:r2 4:r3 5:r4 6:r5 7-8:r6',
  'k-theory': '1:r6 2:r7 3-7:r8',
  'k-keys': '1-4:r6 5-7:r7 8-12:r8',
  'k-harm': '1-2:r6 3-4:r7 5-8:r8 9:r7 10-12:r8 13:r5',
  'k-sixdim': '1-2:r6 3-4:r7 5-13:r8',
  harris: '2:r2 3-5:r3 7:r4 8:r5 9-10:r5-6 11:r5 12:r6 13:r5-6 14:r6 25:r2',
  'k-reharm': '1:r3 2:r4 3:r5 4:R8 6:r7 7:r8 8:R8 9-10:r8 11:r3 12:r6 13-14:r7 15-22:r8 23:r6 24:r7',
  'k-ctone': '1:r2 2:r4 3:r6 4:r7 5-7:r8',
  'k-mediant': '1-2:r5 3:r6 4:r7 5-8:r8',
  'k-cadlib': '4-5:r6 7-8:r7 9-16:r8 19:r8 25:r8',
  'k-dimcol': '1:R5 2:r6 3-4:r7 5-7:r8',
  'k-brazil': '1-4:r2 5-7:r3 8-9:r4 10-11:r5 12-13:r6 14:r7',
  'k-montuno': '1-2:r2 3-4:r3 5-6:r4 7:r5 8-9:r6 10-12:r7 13:r3 14:r4 15:r5 16:r6 17:r7 18:r8 19:r2 20:r4',
  'k-gospel': '1-4:r2 5-6:r3 7-8:r4 9-10:r5 11-12:r6 13-14:r7',
  'k-souljazz': '1:r2 2:r3 3-4:r4 5:r5 6-7:r6',
  'k-organ': '1:r5 2:r6 3:r7 4-11:r8',
  accomp: '1:r1 2-4:r2 5:r3 6-7:r4 8:r5 9-10:r6 11:r7 12-18:r8',
  'k-lh': '1:r0 2-3:r1 19:r1 4-6:r2 7-8:r3 9:r4 10:r6 17:r8',
  'k-tex': '1:r2 2:r3 3-4:r4 5:r5 6:r6 7-9:r7 10-20:r8',
  'k-nola': '1-3:r2 4-5:r3 6-7:r4 8:r5 9:r6',
  jazz: '1-2:r2 3:r3 4:r4 5:r5 6-7:r6 8:r7 9-10:r8',
  'k-bebop': '8:r8 10:r8',
  'k-vocab': '1-2:r2 3:r3 4:r4 5:r5 6-7:r6 8:r7 9-10:r8',
  'k-ctx': '1-2:r6 3-4:r7 5-13:r8',
  'k-solo': '1:r4 2-3:r5 4:r6 5-6:r7 7-13:r8',
  'k-impro': '1:r0 2:r1 3-5:r2 6-7:r3',
  'k-tpair': '6-10:r8 12-13:r8 15-16:r8',
  'k-ear': '1-2:r0 3:r1 4-6:r2 7:r3 8:r4 9:r5 10-11:r6 12:r7 13-16:r8',
  'k-phrase': '1:r4 2:r5 3:r6 4:r7 5-8:r8',
  'k-read': '1-2:r1 3-4:r2 5-6:r3 7:r4 8:r5 9-10:r6 11:r7 12-15:r8',
  'g-first': '1-6:G0 7-8:G1',
  'g-picking': '5:G6 6:G7 7:G5 8-9:G8',
  'g-legato': '6:G7 8:G8',
  'g-lead': '1-2:G2 3:G3 4:G4 5:G3 6:G4 7-8:G5 9:G6 10:G7 11:G5',
  'g-fingerstyle': '1:G1 2-3:G2 4:G3 5:G4 6:G7',
  'g-flamenco': '1:G2 2:G3 3-4:G5 5:G6',
  'g-speed': '*:R8',
  'g-meter': '1:G1 2-3:G2 4:G3 5:G4 6:G5',
  'g-riff': '1:G1 2-3:G2 4:G3 5:G4',
  'g-prog': '1:G4 2:G5 3-4:G6 5:G7 6:G5 7:G7 8:G8',
  'g-chords': '1:G0 2:G1 3-5:G2 6:G3 7:G4',
  'g-jazz': '1:R3 2:G4 3-4:G5 5:R5 6:G6 7:G7 8:G5 9:G6 10-11:G7 12:G8 13:G6',
  'g-theory': '1-2:G7 3:G8 4:G7 5-6:G8 7:G6',
  'g-ctone': '1-2:G5 3:G6 4-5:G7 6:G8',
  'g-color': '1-2:G4 3:G5 4-7:G6 8-11:G7 12:G8 13:G4 14-16:G5',
  'g-keys': '1:G5 2-7:G6 8-12:G7',
  'g-rhythm': '1:G0 2:G1 3-4:G2 5-7:G4 8:G3 9:G5 10-11:G4',
  'g-jblues': '1:G1 2-4:R2',
  'g-brazil': '1-4:G2 5-6:G3 7-9:G4 10-11:G5',
  'g-guajeo': '1-2:G2 3-4:G3 5-6:G4 7-9:G5',
  'g-soul': '1:G3 2-4:G4 5-6:G5',
  'g-cmel': '1-2:G6 3-4:G7 5-9:G8',
  'g-cmarr': '1-5:G8',
  'g-solojazz': '1-3:R8 4:G8',
  'g-impro': '1-2:G2 3:G4 4:G5 5:G6 6:G7 7:G8',
  'g-bebop': '1:G2 2-3:G4 4-5:G5 6:R5 7-8:G6 9-12:G7',
  'g-ctx': '1-2:G5 3-7:G6 8:G8 9-11:G7',
  'g-solo': '1-2:G5 3-5:G6 6-7:G7 8-10:G8',
  'g-fusion': '*:R8',
  'g-ear': '1:G1 2:G2 3:G3 4:G2 5-6:G3 7:G6 8:G5 9:G4 10-13:G8',
  'g-phrase': '1-2:G5 3-4:G6 5-6:G7 7-8:G8',
  'g-reading': '1:G1 2-3:G2 4:G3 5-6:G4 7:G5 8:G6',
  'b-first': '1-5:r0 6-8:r1',
  'b-pluck': '1-2:r0 3:r1 8:r4 9:r5 12:r7',
  'b-length': '1:r0 2:r1 3-5:r2 6:r3 7:r4',
  'b-legato': '1:R0 2:R1 3:r3 4:r4 5:r5 6-7:r6',
  'b-ext': '1-2:r6 3:r7 4-9:r8',
  'b-pick': '1-3:r2 4:r3 5:r4 6:r5 7-8:r6 9:r7 10:r8',
  'b-slap': '1:r3 2:r4 3:r5 4-5:r6 6:r7 7-8:r8',
  'g-bass': '1-2:r0 3:r1 4-6:r2',
  'b-up-pos': '1-2:r0 3:r1 4-6:r2',
  'b-up-arco': '1-2:r0 3:r1 4-6:r2 7:r3 8:r4 9:r5',
  'b-up-pizz': '1-2:r0 3:r1 4:r2',
  'b-up-scales': '1-2:r0 3:r1 4-6:r2 7:r3 8:r4 9:r5 10:r6',
  'b-time': '1-2:r0 3:r1 4-6:r2 7:r3 8:r4 9:r5 10-11:r6 12:r7 13:r8',
  'b-pocket': '1-2:r0 3:r1 4-6:r2 7:r3 8:r4',
  'b-ghost': '1-3:r2 4:r3 5:r4 6:r5',
  'b-feel': '1-2:r5 3-4:r7 5:r8',
  'b-swing': '1-2:r6 3:r7 4-7:r8',
  'b-styles': '1:r1 2-4:r2 5:r3 6-7:r4 8:r5 9:r6 10:r4 11:r7 12-14:r8 15:r2 16:r5 17:r7',
  'b-latin': '1:r7 2-9:r8',
  'b-soul': '1:r3 2:r4 3:r5 4-5:r6 6:r7',
  'b-nola': '1-2:r2 3:r3 4:r4 5:r5',
  'b-riff': '1:r1 2-3:r2 4:r3 5:r4',
  'b-odd': '1:r6 2:r7 3-8:r8',
  'b-prog': '1-8:r8',
  'b-poly': '1-7:r8',
  'b-walk': '9:r5 11:r6 12-13:r7 14-15:r8 17-18:r8',
  'b-keys': '1-4:r6 5-7:r7 8-12:r8',
  'b-counter': '1-2:r3 3:r4 4:r5 5:r6 6-7:r7 8-10:r8',
  'b-jform': '1-7:r8',
  'b-std': '1-2:R7 3:R4 4:r8 5:R8',
  'b-up-walk': '1-2:r0 3:r1 4-6:r2 7:r3 8:r4 9:r5',
  'b-impro': '1-2:r2 3-4:r3 5:r4 6-7:r5 8-9:r6 10:r7 11-18:r8',
  'b-bebop': '1:r3 2:r4 3:r5 4-5:r6 6:r7 7:r8',
  'b-ctx': '1-2:r6 3:r7 4-7:r8',
  'b-solo': '1:r5 2-3:r6 4:r7 5-8:r8',
  'b-ear': '1:r0 2-3:r1 4-6:r2 7-8:r3 9-10:r4 11-12:r5 13-14:r6 15-16:r7 17-23:r8 24:r7',
  'b-phrase': '1:r4 2:r5 3:r6 4:r7 5-8:r8',
  'b-read': '1:r1 2-4:r2 5:r3 6:r4 7:r5 8-9:r6 10:r7 11-13:r8',
  'b-posread': '1-2:r2 3:r3 4:r4 5:r5 6:r6',
  'b-up-read': '1-2:r0 3:r1 4-6:r2',
  'd-first': '1-5:r0 6:r1 8:r2',
  'd-strokes': '1:r0 2:r1 3-4:r2 5-6:r3 7:r4 8:r5',
  'd-rolls': '1:r1 2-3:r2 4:r3 5-6:r4 7:r5 8:r6 9-10:r7',
  'd-diddles': '1:r1 2-3:r2 4:r4 5:r2 6:r3 7:r4 8:r6 9:r5 10:r3',
  'd-pas': '2-3:r3 4:r5',
  'd-brush': '1:r7 2-4:r8',
  'd-indep': '1:r1 2-3:r2 4-5:r3 6:r4 7:r5 8:r6',
  'd-feet': '1-3:r2 4:r3 5:r4 6-7:r6 8:r7',
  'd-chapin': '1:r7 2-6:r8',
  'd-time': '1-2:r0 3:r1 4-6:r2 7:r3 8:r4 9:r5',
  'd-rock': '1-2:r0 3:r1 4-6:r2 7:r3 8:r4 9:r5',
  'd-funk': '1-2:r2 3-4:r3 5:r4 6:r5 7-8:r6 9:r7',
  'd-shuffle': '1-2:r2 3-4:r3 5:r4 6:r5 7:r6 8:r7',
  'd-jazz': '1-2:r2 3:r3 4:r4 5:r5 6-7:r6 8:r7 9-12:r8',
  'd-latin': '1:r2 2-3:r3 4:r4 5:r5 6:r6 7:r7',
  'd-mideast': '1-2:r2 3:r3 4-5:r4 6:r5 7:r6 8:r7 9:r8',
  'd-prog': '1:r6 2-4:r7 5-11:r8',
  'd-count': '1-2:r2 3:r5 4:r3 5:r4',
  'd-fills': '1-3:r2 4:r3 5-6:r4 7:r5 8-9:r6',
  'd-form': '1-2:r2 3:r3 4-5:r4',
  'd-song': '1:r2 2:r3 3:r4 4-5:r5 6:r6 7:r7 8:r8',
  'd-ear': '1-2:r1 3-4:r2 5-6:r3 7:r4 8:r5',
  'd-read': '1-3:r2 4:r3 5-6:r4 7:r5 8:r6 9:r7 10:r8 11:r6',
  'd-notation': '1-2:r1 3-4:r2 5:r3',
};

export interface TableCell {
  kind: 'r' | 'G' | 'R' | '';
  v: number;
  hi?: number;
}
/** RESEARCH-TOP-TIERS §1.2: guitar grade → T (G0 T0, G1 T1, G2–3 T2, G4 T3 … G8 T7, ≥ G9 T8). */
export const tierOfGrade = (g: number): number => (g <= 0 ? 0 : g === 1 ? 1 : g <= 3 ? 2 : Math.min(8, g - 1));
const cellTier = (c: TableCell): number => (c.kind === 'G' ? tierOfGrade(c.v) : c.v);

let TABLE: Map<string, Map<number | '*', TableCell>> | null = null;
/** APPENDIX_B parsed: family → level number (or '*') → cell. */
export function appendixB(): Map<string, Map<number | '*', TableCell>> {
  if (TABLE) return TABLE;
  TABLE = new Map();
  for (const [fam, s] of Object.entries(APPENDIX_B)) {
    const m = new Map<number | '*', TableCell>();
    for (const tok of s.split(' ')) {
      const [ns, v] = tok.split(':');
      const mm = /^([rRG]?)(\d)(?:-(\d))?$/.exec(v)!;
      const c: TableCell = { kind: mm[1] as TableCell['kind'], v: Number(mm[2]), ...(mm[3] !== undefined ? { hi: Number(mm[3]) } : {}) };
      if (ns === '*') m.set('*', c);
      else {
        const [a, b] = ns.split('-').map(Number);
        for (let n = a; n <= (b ?? a); n++) m.set(n, c);
      }
    }
    TABLE.set(fam, m);
  }
  return TABLE;
}

// ------------------------------------------------------------------------------------------------ catalogue access

let LEVELS: Map<string, { fam: FamilyDef; lv: LevelDef }> | null = null;
/** Every drill level of every instrument (the piano catalogue and the guitar / bass / drums one). */
function levelIndex(): Map<string, { fam: FamilyDef; lv: LevelDef }> {
  if (LEVELS) return LEVELS;
  LEVELS = new Map();
  for (const f of allFamilies()) for (const l of f.levels) if (!LEVELS.has(l.id)) LEVELS.set(l.id, { fam: f, lv: l });
  return LEVELS;
}
let RUNGS: Map<string, TopRung[]> | null = null;
/** Every key-ladder rung of every instrument with a key ladder (the instruments `LATER_MINS` is keyed by). */
function rungIndex(): Map<string, TopRung[]> {
  if (RUNGS) return RUNGS;
  RUNGS = new Map();
  for (const inst of Object.keys(LATER_MINS) as (keyof typeof LATER_MINS)[]) for (const r of topRungs(inst)) if (!r.credit) RUNGS.set(r.id, [...(RUNGS.get(r.id) ?? []), r]);
  return RUNGS;
}

/** Step 2: the key-ladder rung home tier of a level (an option: its own rungs, else the level's lowest rung). */
export function rungHomeTier(levelId: string, option?: number): { tier: number; uncovered?: true } | null {
  const rs = (rungIndex().get(levelId) ?? []).filter((r) => !r.view);
  if (!rs.length) return null;
  const own = rs.filter((r) => !r.mode);
  const pool = own.length ? own : rs;
  const lowest = Math.min(...pool.map((r) => r.min));
  if (option === undefined) return { tier: lowest };
  const sp = levelIndex().get(levelId)?.lv.specs[option];
  if (!sp) return { tier: lowest };
  const ts: number[] = [];
  for (const r of rs) {
    if (r.pickAt) {
      for (let t = r.min; t <= 8; t++) if (r.pickAt(sp, t)) {
        ts.push(t);
        break;
      }
    } else if (!r.pick || r.pick(sp)) ts.push(r.min);
  }
  return ts.length ? { tier: Math.min(...ts) } : { tier: lowest, uncovered: true };
}

const LEGACY = new Map<string, number | null>();
/**
 * The pre-table interim rule (the same as testPlacement.ts `levelTierOf`, which the level test still uses): the level's
 * path rating as a T tier, else its item's tempo tier. The derived entries and the audit's old-vs-new comparison read it.
 */
export function legacyLevelTier(levelId: string): number | null {
  if (LEGACY.has(levelId)) return LEGACY.get(levelId)!;
  let t: number | null = null;
  try {
    const r = seedRating(levelId);
    if (r !== undefined) t = tierOfRating(r);
    else {
      const e = levelIndex().get(levelId);
      const d = e ? specDrills(e.lv, 0, DEFAULT_DRILL_SETTINGS.keyOrder)[0] : undefined;
      if (d) t = itemTier(d);
    }
  } catch {
    t = null;
  }
  LEGACY.set(levelId, t);
  return t;
}

const clamp = (t: number, r?: readonly [number, number]): number => (r ? Math.max(r[0], Math.min(r[1], t)) : t);

/** The rating a level's derived tier reads: a piano level's curated place (path.ts `placedPianoRating`; its path rating is
 *  derived from this tier, so reading that would be circular), another instrument's path rating. */
const seedRating = (levelId: string): number | undefined => placedPianoRating(levelId) ?? techDifficulty(levelId);
function derived(levelId: string): ContentTier | null {
  const r = seedRating(levelId);
  if (r !== undefined) return { tier: tierOfRating(r), source: 'derived', ref: 'path rating', reason: `no spec row; path rating ${Math.round(r)} → T${tierOfRating(r)}` };
  const t = legacyLevelTier(levelId);
  return t === null ? null : { tier: t, source: 'derived', ref: 'item tempo tier', reason: 'no spec row and no path rating; the item tempo tier' };
}

function instrumentTier(levelId: string, option?: number): ContentTier | null {
  const e = levelIndex().get(levelId);
  if (!e) return null;
  const o = overrideOf(levelId, option);
  if (o) return { tier: o.t, ...(o.range ? { range: o.range } : {}), source: 'spec:override', ref: o.ref, reason: o.reason };
  if (e.lv.contentLevel !== undefined) return { tier: e.lv.contentLevel, source: 'spec:level', ref: 'LevelDef.contentLevel' };
  const rung = rungHomeTier(levelId, option);
  if (rung) return { tier: rung.tier, source: 'spec:rung', ref: 'topLadder.ts rung home tier', ...(rung.uncovered ? { reason: 'an option no rung picks: the level’s lowest rung (Appendix B rule)' } : {}) };
  const n = Number(/-(\d+)$/.exec(levelId)?.[1]);
  const fam = e.fam.id as string;
  const cell = appendixB().get(fam)?.get(n) ?? appendixB().get(fam)?.get('*');
  if (cell) {
    const ref = `SM Appendix B ${fam} ${n}:${cell.kind}${cell.v}${cell.hi !== undefined ? `–${cell.hi}` : ''}`;
    if (cell.hi !== undefined) {
      const range: [number, number] = [cellTier(cell), cell.hi];
      const d = derived(levelId);
      return { tier: clamp(d?.tier ?? range[0], range), range, source: 'spec:table', ref, reason: 'the spec gives a range and no pick: the path rating clamped into it' };
    }
    return { tier: cellTier(cell), source: 'spec:table', ref, ...(cell.kind === 'R' || cell.kind === '' ? { reason: 'Appendix B names a rung tier the code has no rung for' } : {}) };
  }
  return derived(levelId);
}

let EAR_RATING: Map<string, number> | null = null;
function earTier(key: string): ContentTier | null {
  const e = EAR_TIER[key];
  if (e) return { tier: e.t, source: 'spec:ear', ref: 'EAR_TIER (PM §3.4)', reason: e.basis };
  if (!EAR_RATING) EAR_RATING = new Map(stepCatalogue().filter((s) => s.kind === 'topic').map((s) => [`${s.topic}:${s.level}`, s.difficulty] as const));
  const r = EAR_RATING.get(key);
  return r === undefined ? null : { tier: tierOfRating(r), source: 'derived', ref: 'path difficulty', reason: `not placed in EAR_TIER yet (Ear-MAP-1 audit); path difficulty ${Math.round(r)} → T${tierOfRating(r)}` };
}

function voiceTier(key: string): ContentTier {
  const b = voiceBasisTier(key);
  if (b !== null) return { tier: b, source: 'spec:voice', ref: 'voiceTier.ts VOICE_TIER (SPEC-VOICE-2 §4.2)', reason: VOICE_TIER[key]?.basis };
  return { tier: voiceTierOf(key), source: 'derived', ref: 'voiceTier.ts interim rule', reason: 'no verified syllabus basis yet (SPEC-VOICE-2 §4.2): path rating, cap T7' };
}

const familyAggregate = (xs: (ContentTier | null)[], what: string): ContentTier | null => {
  const ok = xs.filter((x): x is ContentTier => !!x);
  if (!ok.length) return null;
  const lo = ok.reduce((a, b) => (b.tier < a.tier ? b : a));
  const hi = Math.max(...ok.map((x) => x.tier));
  return { tier: lo.tier, range: [lo.tier, hi], source: ok.every((x) => x.source !== 'derived') ? lo.source : 'derived', ref: `${what}: its lowest level`, reason: `${ok.filter((x) => x.source === 'derived').length} of ${countNoun(ok.length, 'levels', 'en')} derived` };
};

/**
 * The content tier of an exercise: a drill level id (with an optional spec index), `vocal:<ref>`, an Ear `topic:level`
 * (or `topic:<topic>:<level>`), or a family / Ear topic / voice family id (its lowest level; `range` over its levels).
 * Undefined for an unknown id.
 */
export function contentTierOf(id: string, option?: number): ContentTier | undefined {
  if (id.startsWith('vocal:')) return voiceTier(id);
  if (id.startsWith('topic:')) id = id.slice(6);
  if (id.includes(':')) return earTier(id) ?? undefined;
  if (levelIndex().has(id)) return instrumentTier(id, option) ?? undefined;
  const fam = familyById(id as FamilyDef['id']);
  if (fam) return familyAggregate(fam.levels.map((l) => instrumentTier(l.id)), id) ?? undefined;
  const vf = VOICE_FAMILIES.find((f) => f.id === id);
  if (vf) return familyAggregate(vf.refs.map((r) => voiceTier(`vocal:${r}`)), id) ?? undefined;
  const ear = earKeys().filter((k) => k.slice(0, k.lastIndexOf(':')) === id);
  if (ear.length) return familyAggregate(ear.map(earTier), id) ?? undefined;
  return undefined;
}
/** The tier only (null for an unknown id). */
export const contentTier = (id: string, option?: number): number | null => contentTierOf(id, option)?.tier ?? null;

let EAR_KEYS: string[] | null = null;
/** The Ear course's exercises: every EAR_TIER topic level and every Ear-course topic step of the catalogue. */
function earKeys(): string[] {
  if (EAR_KEYS) return EAR_KEYS;
  const ks = new Set(Object.keys(EAR_TIER));
  for (const s of stepCatalogue()) if (s.kind === 'topic' && s.topic && s.level && inCourse(s, 'ear')) ks.add(`${s.topic}:${s.level}`);
  EAR_KEYS = [...ks].sort();
  return EAR_KEYS;
}

export interface CourseExercise {
  id: string;
  family: string;
  entry: ContentTier | null;
}
/** Every level of the families given (an instrument course: `families(instrument)`), with its entry. */
export const levelContentTiers = (fams: readonly FamilyDef[]): CourseExercise[] => fams.flatMap((f) => f.levels.map((l) => ({ id: l.id, family: f.id as string, entry: instrumentTier(l.id) })));
/** Every vocal level (`vocal:<ref>`) of the voice programmes, with its entry. */
export const voiceContentTiers = (): CourseExercise[] => VOICE_FAMILIES.flatMap((f) => f.refs.map((r) => ({ id: `vocal:${r}`, family: f.id as string, entry: voiceTier(`vocal:${r}`) })));
/** Every Ear exercise (`topic:level`), with its entry. */
export const earContentTiers = (): CourseExercise[] => earKeys().map((k) => ({ id: k, family: k.slice(0, k.lastIndexOf(':')), entry: earTier(k) }));
