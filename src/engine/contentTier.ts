// The one content-tier table (docs/SPEC-SKILL-MAP.md v7 §4.1 `contentTierOf`; docs/research/CONTENT-TIER-AUDIT.md): the
// skill-scale level 0–8 (voice 0–7) at which every exercise of every course belongs. Pure; ids are never changed.
//
// Lookup order for an instrument level (SM §4.1, one function, no runtime guesswork):
//   1. TIER_OVERRIDE — spec-set values: SM §4.1 content anchors, SM §4.2, SM Appendix B's notes, the drums placements
//      (RESEARCH-TOP-TIERS §6.3 via SM §4.2) and docs/SPEC-SCALE-SWITCHING.md's rung tables; per option where the spec
//      keys by spec index (`voicings-17`, the `k-sharm-12` Harris options).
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
import { families, familyById, specDrills } from './drills/plan';
import { guitarCatalog } from './drills/guitar';
import { itemTier, tierOfRating } from './drills/tiers';
import { APART_MOVES, LATER_MINS, PIANO_RUNG_MOVES, topRungs, type TopRung } from './drills/topLadder';
import { techDifficulty } from './ladderFacts';
import { stepCatalogue } from './path';
import { VOICE_FAMILIES } from './voiceFamilies';
import { voiceBasisTier, voiceTierOf, VOICE_TIER } from './voiceTier';
import { EAR_TIER } from '../content/earTier';
import { STAGES, stageStepId } from './improv/stageLadder';
import { countNoun } from './plural';
import { RBR_RULES, rbrStepId } from './reharmRules';
import { HARMONY_ORDER_TIER } from './harmonyOrder';

export type TierSource = 'spec:override' | 'spec:rung' | 'spec:table' | 'spec:voice' | 'spec:ear' | 'derived';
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

// ------------------------------------------------------------------------------------------------ 1. overrides

type Ov = { t: number; range?: [number, number]; ref: string; reason: string };
const ov = (t: number, ref: string, reason: string, range?: [number, number]): Ov => ({ t, ref, reason, ...(range ? { range } : {}) });
const many = (ids: string[], o: Ov): [string, Ov][] => ids.map((id) => [id, o]);
const nums = (fam: string, a: number, b: number): string[] => Array.from({ length: b - a + 1 }, (_, i) => `${fam}-${a + i}`);
/** Beyond Level 8 (CALIBRATION-PIANO-GRADES §5.1, owner Q1): diploma content — playable, never counted toward Level 0–8. */
export const BEYOND_L8 = 9;
/** The level counts toward Level 0–8 (anything above the course's top level is beyond it). */
export const countsTowardLevels = (tier: number): boolean => tier <= 8;
const calib = (xs: [string, number, string][]): [string, Ov][] => xs.map(([id, t, why]) => [id, ov(t, 'CALIBRATION-PIANO-GRADES §5.2', why)]);
const depth = (xs: [string, number, string, string][]): [string, Ov][] => xs.map(([id, t, ref, why]) => [id, ov(t, ref, why)]);

/** SPEC-HARMONIZE §4.3: the moved reharm steps whose level moves with their rule ([id, level, why]). */
export const HARMONIZE_MOVED: readonly [string, number, string][] = [
  ['k-reharm-4', 6, 'tritone subs, backdoor, passing dim, added ii–V: its devices are at L5–L6 now; it closes L6'],
  ['k-ctone-6', 7, 'the given form of rb-bass-chrom (L7)'],
  ['k-theory-5', 7, 'the given form of rb-cliche (L7)'],
  ['k-reharm-18', BEYOND_L8, 'planing: experimental, beyond Level 8 (owner)'],
];

/** Spec-set tiers; a key `level:option` wins over `level`. */
export const TIER_OVERRIDE: Readonly<Record<string, Ov>> = Object.fromEntries<Ov>([
  // SPEC-REHARM v2 §4: each RBR rule step sits at its rule's level (9 = beyond Level 8: records, never gating)
  ...RBR_RULES.filter((r) => !r.waits).map((r): [string, Ov] => [`k-rbr-${r.step}`, ov(r.level, 'SPEC-REHARM §4', r.id)]),
  // SPEC-PRACTICE-BY-SUBAREA §5.3–§5.4 (B5): every improvisation stage at its ladder level (ABRSM Jazz / Trinity grade)
  ...STAGES.map((st, i): [string, Ov] => [stageStepId(i), ov(st.level, 'SPEC-PRACTICE-BY-SUBAREA §5.3', `improvisation stage ${st.code}`)]),
  // SM §4.1 content anchors (each from an audited ladder placement)
  ...many(['k-cadlib-1', 'k-cadlib-2'], ov(3, 'SM §4.1 anchor', 'shells / guide tones over cadences (piano)')),
  ['k-cadlib-6', ov(4, 'SM §4.1 anchor', 'rootless voicings over ii–V–I')],
  ...many(['g-jblues-2', 'g-jblues-3'], ov(2, 'SM §4.1 anchor', 'blues shells and guide tones (guitar)')),
  ['k-sharm-13', ov(4, 'SM §4.1 anchor', 'block 7ths')], // (k-sharm-43, the triad inversions: SPEC-HARMONY-ORDER, L2)
  ...many(['k-sharm-15', 'k-sharm-47'], ov(5, 'SM §4.1 anchor', 'drop 2, 9ths on every degree')),
  ...many(['k-sharm-12:9', 'k-sharm-12:10', 'k-sharm-12:11', 'k-sharm-12:12'], ov(6, 'SM §4.1 anchor', 'the 6th-diminished harmonization (the Harris options of k-sharm-12)')),
  ['g-jblues-4', ov(2, 'SM §4.1 anchor', 'Charleston, four to the bar')],
  ['g-jazz-1', ov(3, 'SM §4.1 anchor', 'the comping-rhythm set')],
  ['k-harrisline-8', ov(5, 'SM §4.1 anchor', 'upbeats on 2+ and 4+')],
  ['k-cadlib-27', ov(2, 'SM §4.1 anchor', 'plain ii–V–I, blues')],
  ['g-cadlib-11', ov(2, 'SM §4.1 anchor', 'plain ii–V–I, blues')],
  ['b-walk-10', ov(6, 'SM §4.1 anchor', 'rhythm changes')],
  ['k-harrisline-30', ov(8, 'SM §4.1 anchor', 'Coltrane changes')],
  ['k-sharm-30', ov(8, 'SM §4.1 anchor', 'comping a turnaround / jazz blues with the substitutions')],
  ['k-bebop-7', ov(7, 'SM §4.1 anchor', 'shell comping under a line')],
  // SM §4.2
  ['k-comp-1', ov(3, 'SM §4.2', 'anchor: rhythm set + shells')],
  ['k-comp-2', ov(3, 'SM §4.2', 'anchor: rhythm set')],
  ['k-comp-6', ov(4, 'SM §4.2', 'anchors: rhythm set; rootless (T4)')],
  ['k-comp-7', ov(5, 'SM §4.2', 'owner (Q1): free comping by rule')],
  ['voicings-11', ov(3, 'SM §4.2', 'anchor: rhythm set')],
  ['voicings-14', ov(4, 'SM §4.2', 'anchors: rootless T4, rhythm set T3')],
  ['voicings-17', ov(7, 'SM §4.2', 'two tier groups: shell options T7, rootless / Giant Steps options T8', [7, 8])],
  ...many(['voicings-17:1', 'voicings-17:4'], ov(7, 'SM §4.2', 'anchor: task "shell comping under a line"')),
  ...many(['voicings-17:0', 'voicings-17:2', 'voicings-17:3', 'voicings-17:5'], ov(8, 'SM §4.2', 'anchors: rootless comping while soloing; Coltrane changes')),
  ['k-reharm-5', ov(6, 'SM §4.2', 'audit (no anchor)')],
  ...many(['k-odd-1', 'k-odd-2'], ov(4, 'SM §4.2', 'audit')),
  ['k-odd-3', ov(5, 'SM §4.2', 'audit')],
  ...many(['k-odd-4', 'k-odd-5'], ov(6, 'SM §4.2', 'audit')),
  ['k-odd-6', ov(7, 'SM §4.2', 'audit')],
  ['k-odd-7', ov(8, 'SM §4.2', 'audit')],
  ['accomp-5', ov(3, 'SM §4.2', 'audit')],
  ['accomp-6', ov(4, 'SM §4.2', 'audit')],
  // SM §4.2 drums (RESEARCH-TOP-TIERS §6.3)
  ...many(['d-pas-6', 'd-pas-7', 'd-pas-10', 'd-pas-11', 'd-stick-1', 'd-stick-2', ...nums('d-chapin', 1, 3), 'd-synco-1', 'd-synco-2', 'd-linear-1', 'd-oddtempo-1'], ov(7, 'SM §4.2 drums', 'syllabus: RSL / RESEARCH-TOP-TIERS §6.3')),
  ...many([...nums('d-stick', 3, 5), ...nums('d-chapin', 4, 6), 'd-stick-6', ...nums('d-synco', 3, 6), ...nums('d-linear', 2, 5), ...nums('d-oddtempo', 2, 5)], ov(8, 'SM §4.2 drums', 'syllabus: RSL / RESEARCH-TOP-TIERS §6.3')),
  // SPEC-SCALE-SWITCHING §2.1 (piano rungs; the guitar / bass / changes rows wait for their levels)
  ['k-switch-1', ov(2, 'SCALE-SWITCHING §2.1 SW0', 'owner:SW-T')],
  ...many(['k-switch-2', 'k-switch-3'], ov(3, 'SCALE-SWITCHING §2.1 SW1–SW2', 'owner:SW-T')),
  ...many(['k-switch-4', 'k-switch-5'], ov(4, 'SCALE-SWITCHING §2.1 SW3–SW4', 'owner:SW-T')),
  ['k-switch-6', ov(5, 'SCALE-SWITCHING §2.1 SW5', 'owner:SW-T')],
  ['k-switch-7', ov(6, 'SCALE-SWITCHING §2.1 SW6', 'nps rungs T6–T8: the home tier is T6', [6, 8])],
  ...many(['harris-27', 'harris-28', 'harris-29'], ov(8, 'SCALE-SWITCHING §2.1 HS1–HS3 (V2)', 'beside harris-16/-17/-18, -21…-24 at T8')),
  // docs/CALIBRATION-PIANO-GRADES.md §5.2 (owner 2026-12-11: piano Level N = ABRSM Grade N; ABRSM breaks ties). The
  // rung levels move in topLadder.ts PIANO_RUNG_MOVES; these are the levels without a rung. BEYOND_L8 = diploma content:
  // playable, never counted toward Level 0–8.
  ...calib([['arpeggios-5', 5, 'dim 7th arpeggios: ABRSM G5 (HS), Trinity G5'], ['arpeggios-4', 6, 'dom 7th arpeggios: ABRSM / Trinity G6, RCM L6'], ['arpeggios-7', 4, 'maj7 / m7 / ø7 broken: ABRSM Jazz G4–5']]),
  ...calib([['scales-3', 2, 'hands together, 2 octaves: ABRSM G2 (G1 = 1 octave)']]),
  ...calib([['voicings-4', 4, 'rootless A / B beside the SM anchor k-cadlib-6 (L4)']]),
  ...calib([['accomp-3', 4, 'octave stride'], ['k-nola-1', 4, 'octave stride'], ['k-nola-2', 4, 'octave stride'], ['accomp-4', 6, 'stride with 10ths (advanced, G7+ [unverified])'], ['k-nola-4', 7, 'stride tenths']]),
  ...calib([['k-ear-5', 5, 'a bass line by ear: ABRSM G7 chord naming / RCM L8, one level before'], ['k-ear-6', 6, 'a progression by ear: RCM L8 naming, ABRSM G6–8 cadences'], ['k-ear-7', 8, 'harmonize a melody by ear: RCM L10'], ['k-ear-9', 6, 'two parts by ear: ABRSM G6 upper part (G7 lower)']]),
  ...calib([['k-rhythm-1:1', 5, 'triplets: ABRSM sight-reading G6, one level early for the drill'], ['k-rhythm-3', 6, 'hemiola: L6'], ['k-rhythm-4', 6, 'odd meters 5/4 (ABRSM G6) and 7/8 (G7): the odd-meter level starts at L6']]),
  ...calib([['k-rhythm-6', BEYOND_L8, '5:4, 5:3, 7:4: no board at any grade (diploma)'], ['k-rhythm-7', BEYOND_L8, 'metric modulation: no board at any grade (diploma)']]),
  ...calib([['k-odd-3', 6, '9/8: ABRSM G6'], ['k-odd-4', 6, '9/8: ABRSM G6'], ['k-odd-1', 7, '7/8: ABRSM G7'], ['k-odd-2', 7, '7/8: ABRSM G7'], ['k-odd-5', 7, '7/8 and 9/8: G7'], ['k-odd-6', 7, 'G7'], ['k-odd-7', 8, 'the 9/8 cycle: G8']]),
  ...calib([['k-pedal-3', 7, 'half-pedal: Romantic G7–8 repertoire']]),
  // SPEC-PRACTICE-BY-SUBAREA §10 B10: the empty sub-area × level cells filled from the boards' requirements
  // (CALIBRATION-PIANO-GRADES §3, the [V] cells); each new step at the grade that asks for it.
  ...([
    ['arpeggios-22', 1, 'triad arpeggios 1 octave HS: ABRSM G1; broken chords HS: Trinity G1, RCM L1'],
    ['arpeggios-23', 2, 'triad arpeggios 2 octaves HS: ABRSM G2, Trinity G2'],
    ['control-17', 0, 'staccato pentascales: RCM Prep A; staccato in ABRSM Initial sight-reading'],
    ['control-18', 4, 'staccato scales: Trinity G4 (ABRSM G5)'],
    ['control-19', 0, 'f / p: ABRSM Initial sight-reading'],
    ['control-20', 1, 'mf / p and hairpins: ABRSM G1; Trinity scales at mf'],
    ['control-21', 7, 'scales with crescendo / diminuendo: Trinity G7; 4 octaves HT: ABRSM G6–G7'],
    ['advanced-12', 7, 'legato and staccato double 3rds HS, 2 octaves: ABRSM G7'],
    ['advanced-13', 8, 'staccato double 6ths HS: ABRSM G8'],
    // the transposition ladder (AUDIT-BY-EAR §4.4 rows L1–L3, L5–L8; owner 2026-12-12: required from L1; no board
    // grades transposition, CALIBRATION §3.20 — the level is the audit's row)
    ...[1, 2, 3, 5, 6, 7, 8].map((L, i): [string, number, string] => [`k-ear-${17 + i}`, L, `transposition L${L}: AUDIT-BY-EAR §4.4`]),
  ] as [string, number, string][]).map(([id, t, why]): [string, Ov] => [id, ov(t, 'SPEC-PRACTICE-BY-SUBAREA §10 B10', why)]),
  ...calib([['control-1', 5, 'staccato on a 2-octave scale: ABRSM staccato scales G5 (a five-finger L0 form is new content, a follow-up)'], ['control-4', 5, 'cresc / dim across a scale: Trinity G7, one level before'], ['control-13', 6, 'dim up / cresc down across a scale: Trinity G7']]),
  // SPEC-LEVELS-BY-COMBINATION R2 (§8 M3, v1.1 amendment from piano-depth B §B9; owner-approved 2026-12-14): a Touch step's
  // tier is its demand's grade × tempo (levelReq.ts), never its scale's tier — portato's grade is L5 (VAR §2.10), ff's L5,
  // a one-hand crescendo L2, a one-hand dim up / cresc down L3, the terraced p / f L2, one hand louder than the other L1.
  // Options: control-3:4 even-ff; control-4 and control-13 options 0–1 one hand (option 2 hands together keeps the level);
  // control-15 options 2–3 terraced.
  ...([
    ['control-2', 5, 'portato: its grade is L5 (VAR §2.10; ABRSM G5 first staccato item)'],
    ['control-3:4', 5, 'even ff: ff opens at L5 (A5-S ff)'],
    ['control-4:0', 2, 'cresc across a scale, one hand: L2 (A2-S, VAR Q2 one hand)'],
    ['control-4:1', 2, 'cresc across a scale, one hand: L2 (A2-S, VAR Q2 one hand)'],
    ['control-13:0', 3, 'dim up / cresc down, one hand: L3 (against the contour, B §D3.4)'],
    ['control-13:1', 3, 'dim up / cresc down, one hand: L3 (against the contour, B §D3.4)'],
    ['control-15:2', 2, 'terraced p / f, one hand: L2 (VAR §2.2 terraced)'],
    ['control-15:3', 2, 'terraced p / f, one hand: L2 (VAR §2.2 terraced)'],
    ['k-indep-7', 1, 'one hand louder than the other on one scale: balance L1 (Trinity group 1)'],
  ] as [string, number, string][]).map(([id, t, why]): [string, Ov] => [id, ov(t, 'SPEC-LEVELS-BY-COMBINATION R2', why)]),
  ...calib([['jazz-9', BEYOND_L8, 'Coltrane changes: diploma'], ['k-bebop-10', BEYOND_L8, 'Coltrane changes: diploma'], ['k-harrisline-30', BEYOND_L8, 'Coltrane changes: diploma (was the SM §4.1 anchor at T8)']]),
  // SPEC-PIANO-DEPTH (owner 2026-12-14, Q2 / Q9 and the §12 tier anomalies of piano-depth/A-technique-harmony.md): one
  // step moves where it counts, never what it asks. The item ids stay; stored passes keep their tier (levels never fall).
  ...depth([
    ['k-rhythm-1:2', 3, 'SPEC-TIME-DEPTH §3.6 M1 (Q9)', 'four 16ths over the beat: ABRSM G3 sight-reading asks for semiquavers first'],
    ['scales-16:0', 1, 'SPEC-PIANO-DEPTH Q2 (G-S1a)', 'C major, 1 octave, hands together: ABRSM G1 (A1-T p.24); the key set of Level 1 limits the keys'],
    ['scales-16:1', 1, 'SPEC-PIANO-DEPTH Q2 (G-S1b)', 'contrary motion, 1 octave: ABRSM G1 (A1-T p.24, T1-T p.100)'],
    ['scales-19', 3, 'piano-depth A §12 A1', 'Dorian each hand before Dorian hands together (scales-20, L3): scope is monotone'],
    ['k-modes-1', 3, 'piano-depth A §12 A2', 'Aeolian each hand = natural minor, taught at L2 (scales-6 / -15)'],
    ['k-modes-2', 3, 'piano-depth A §12 A2', 'Aeolian hands together = natural minor'],
    ['scales-23', 5, 'piano-depth A §12 A3', 'Lydian hands together, one level after each hand (scales-22, L4)'],
    ['scales-25', 6, 'piano-depth A §12 A3', 'Phrygian hands together, one level after each hand (scales-24, L5)'],
    ['scales-27', 6, 'piano-depth A §12 A3', 'Locrian hands together, one level after each hand (scales-26, L5)'],
    ['scales-30', 5, 'piano-depth A §12 A4', '6th-diminished 1 octave, after harris-1 (moved L5 → L4 by SPEC-HARMONY-ORDER §5.2) and before the minor scales-31 (L6)'],
    ['k-rhythm-8', 2, 'SPEC-TIME-DEPTH §3.3 S2.2', 'dotted crotchet + quaver and ties: ABRSM G2 (A2-S, CAL dotted at G2)'],
    ['k-rhythm-9', 3, 'SPEC-TIME-DEPTH §3.3 S3.2, S3.3', 'the 16th cells and 3/8: ABRSM G3 semiquavers (A3-S)'],
    ['k-rhythm-10', 4, 'SPEC-TIME-DEPTH §3.3 S4.1', '6/8 with an anacrusis (A4-S)'],
    ['k-rhythm-11', 5, 'SPEC-TIME-DEPTH §3.3 S5.2, S5.3', 'syncopation (A5-S) and the dotted 8th + 16th (T5-S)'],
    ['k-rhythm-12', 6, 'SPEC-TIME-DEPTH §3.3 S6.1', 'triplets and 8ths in turn (A6-S triplets)'],
    ['k-rhythm-13', 6, 'SPEC-TIME-DEPTH §3.3 S6.3', 'compound 9/8 (3+3+3)'],
    ['k-rhythm-14', 7, 'SPEC-TIME-DEPTH §3.3 S7.1', '16ths kept even through a rit. and the a tempo'],
    ['k-rhythm-15', 8, 'SPEC-TIME-DEPTH §3.3 S8.1, S8.2', 'duplets, triplets in 2/4, 12/8 and 2/2 (T8-S duplets)'],
    ['k-rhythm-16', 0, 'SPEC-TIME-DEPTH §3.3 P0.1', 'tap the pulse of a piece: ABRSM aural G1-3 Test A, Trinity aural G1 (owner Q2)'],
    ['k-rhythm-17', 0, 'SPEC-TIME-DEPTH §3.3 P0.2', 'quarters on a five-finger figure, each hand (A0-S, T0-S)'],
    ['k-rhythm-18', 1, 'SPEC-TIME-DEPTH §3.3 P1.1', 'tap the pulse of a piece in 3 or 4 time: ABRSM aural G3 Test A'],
    ['k-rhythm-19', 1, 'SPEC-TIME-DEPTH §3.3 P1.2', 'quarters and halves, 8 bars, hands together (A1-S)'],
    ['k-rhythm-20', 2, 'SPEC-TIME-DEPTH §3.3 P2.1', 'rests counted, back in on the beat (A2-S, T2-S)'],
    ['k-rhythm-21', 3, 'SPEC-TIME-DEPTH §3.3 P3.2', 'the click on 2 and 4, or 1 and 3 (the sparse-click ladder, owner)'],
    ['k-rhythm-22', 5, 'SPEC-TIME-DEPTH §3.3 P5.1, P5.2', 'the click on 1 only (owner); slowing at the end (A5-S)'],
    ['k-rhythm-23', 6, 'SPEC-TIME-DEPTH §3.3 P6.1', 'a bar with the click, a bar without, at ♩72 or faster'],
    ['k-rhythm-24', 7, 'SPEC-TIME-DEPTH §3.3 P7.1, P7.2', 'the click every 2 bars (owner); tempo changes inside a passage (A7-S)'],
    ['k-rhythm-25', 8, 'SPEC-TIME-DEPTH §3.3 P8.1', 'the click every 4 bars (owner)'],
    ['k-pedal-4', 5, 'SPEC-PEDAL §5.3 P5.1 (pedal@5)', 'the pedal changes twice a bar on block chords (the level table of SPEC-PEDAL §5.1, [I])'],
    ['k-pedal-5', 5, 'SPEC-PEDAL §5.3 P5.2 (pedal@5)', 'twice a bar over a moving bass: the bass is released sooner'],
    ['k-pedal-6', 6, 'SPEC-PEDAL §5.3 P6.1 (pedal@6)', 'changes once or twice a bar with the chord chart shown and no marks'],
    ['k-pedal-7', 6, 'SPEC-PEDAL §5.3 P6.2 (pedal@6)', 'no marks and no chart: the learner decides where the harmony changes'],
    ['control-28', 1, 'SPEC-PIANO-DEPTH B3.3 (balance@1)', 'a five-finger figure loud over held notes (Trinity: tone and balance from the first grade)'],
    ['control-29', 2, 'SPEC-PIANO-DEPTH B3.3 (balance@2)', 'the same over a moving left hand in quarters'],
    ['control-30', 3, 'SPEC-PIANO-DEPTH B3.3 (left hand louder, L3)', 'the left hand leads over a held right-hand note (Trinity G3 left-hand melody)'],
    ['k-indep-14', 1, 'SPEC-PIANO-DEPTH Q1 (hands@1)', 'contrary five fingers, one hand holds, the hands take turns by the bar: the Level 1 hands steps (ABRSM G1 hands together; patterns, no melody)'],
    ['k-vl-1', 1, 'SPEC-PIANO-DEPTH Q3 (connect@1)', 'triads to the nearest inversion in the Level 1 keys (C, G, F; RCM L1 tonic triads and inversions): its first level; Level 2 keeps the rest'],
    ['k-modes-4', 6, 'piano-depth A §12 A6', 'bebop dominant hands together, one level after each hand (k-modes-3, L5)'],
    ['scales-34', 6, 'piano-depth A §12 A6', 'bebop scales hands together, one level after each hand'],
  ]),
  // AUDIT-TECH-CANON §6 #2–#4 (2026-12-18; SPEC-TECHNIQUE §4.13): the technique canon gaps, each at the level its
  // board line asks (RCM Piano Syllabus 2022 Technical Requirements; ABRSM Piano 2021–22 scale requirements).
  ...([
    ['arpeggios-24', 5, 'RCM L5: "Dominant 7th - with inversions, HS, 1 octave", Broken'],
    ['arpeggios-25', 5, 'RCM L5: "Dominant 7th - with inversions, HS, 1 octave", Blocked'],
    ['arpeggios-26', 6, 'RCM L6: "Leading-Tone Dim. 7th - with inversions, HS, 2 octaves", Broken'],
    ['arpeggios-27', 6, 'RCM L6: "Leading-Tone Dim. 7th - with inversions, HS, 2 octaves", Blocked'],
    ['arpeggios-28', 7, 'RCM L7: "Dominant 7th / Leading-Tone Dim. 7th - with inversions, HT, 2 octaves", Broken'],
    ['arpeggios-29', 7, 'RCM L7: "Dominant 7th / Leading-Tone Dim. 7th - with inversions, HT, 2 octaves", Blocked'],
    ['arpeggios-30', 7, 'RCM L9: "Dominant 7th / Leading-Tone Diminished 7th Arpeggios, with inversions": the left hand alone first (the right hand is arpeggios-10 / -11, L7 / L6)'],
    ['arpeggios-31', 8, 'RCM L9: "Dominant 7th / Leading-Tone Diminished 7th Arpeggios, with inversions, HT, 4 octaves"'],
    ['scales-41', 5, 'ABRSM G5: chromatic contrary-motion scale, "hands starting a major third apart" (LH F#, RH A#)'],
    ['scales-42', 7, 'ABRSM G7: chromatic contrary-motion scale, hands starting a minor third apart (LH C#, RH E)'],
    ['fingers-19', 6, 'tremolo, broken octaves: Hanon Part III "tremolos"; no board lists tremolo; AUDIT-TECH-CANON §3 band L6–8'],
    ['fingers-20', 7, 'chord tremolo: Dohnanyi No. 17a broken-chord tremolo; one level after the broken octaves'],
  ] as [string, number, string][]).map(([id, t, why]): [string, Ov] => [id, ov(t, 'AUDIT-TECH-CANON §6', why)]),
  // SPEC-ETUDES §10 Q10 / owner decision 7 (2026-12-18; SPEC-PIANO-DEPTH §13): the classical left hand in Solo, one level
  // per step, the figure and the progression rising together (no board grades accompaniment figures: the level is the
  // spec's grid; ABRSM's cadence and chord-naming requirements set where each progression first appears).
  ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((t): [string, Ov] => [`accomp-${21 + t}`, ov(t, 'SPEC-PIANO-DEPTH §13 (Solo bass, classical)', `classical bass figure, level ${t}`)]),
  ...[1, 2, 3, 4, 5, 6, 7, 8].map((t): [string, Ov] => [`accomp-${29 + t}`, ov(t, 'SPEC-PIANO-DEPTH §13 (Solo left-hand harmony, classical)', `classical left-hand figure, level ${t}`)]),
  // SPEC-LH-FOUNDATIONS §4 (2026-12-17, append only): each new step at the tier of the first step it prepares (a written
  // voicing at or below its first use, an LH-alone stage at or below its hands-together step)
  ...depth([
    ['k-sharm-65', 1, 'SPEC-LH-FOUNDATIONS §4.1 H1', 'LH tenths written: first used by k-lh-3 option 1 (L1)'],
    ['k-sharm-66', 2, 'SPEC-LH-FOUNDATIONS §4.1 H2', 'three-note shells LH, then in the Charleston: first used by k-lh-5, 6, k-brazil-2 (L2)'],
    ['k-cadlib-42', 4, 'SPEC-LH-FOUNDATIONS §4.1 H5', 'drop 2 written: first used by k-souljazz-4 (L4)'],
    ['k-sharm-68', 6, 'SPEC-LH-FOUNDATIONS §4.1 H6', 'filled octaves written: before k-tex-8 (L7)'],
    ['k-tex-21', 5, 'SPEC-LH-FOUNDATIONS §4.2 S1', 'the bass under the melody blocks, LH alone: with k-harm-13 (L5)'],
    ['k-tex-22', 6, 'SPEC-LH-FOUNDATIONS §4.2 S2', 'bass in 2 under the head, LH alone: before k-tex-7, 9 (L7)'],
    ['k-tex-23', 6, 'SPEC-LH-FOUNDATIONS §4.2 S3', 'the melody an octave below, LH alone: before jazz-8, k-tex-10 (L7–8)'],
    ['k-tex-24', 7, 'SPEC-LH-FOUNDATIONS §4.2 S4', 'So What lower two, LH alone: before k-tex-12 (L8)'],
    ['k-tex-25', 7, 'SPEC-LH-FOUNDATIONS §4.2 S5', 'the shared-hands LH alone: before k-harm-8, k-tex-14 (L8)'],
    ['k-comp-9', 2, 'SPEC-LH-FOUNDATIONS §4.2 S8', 'shells in the comp rhythms, LH alone: before k-comp-1, 2 (L3)'],
    ['k-pop-7', 2, 'SPEC-LH-FOUNDATIONS §4.2 S9', "k-pop-2's LH line alone: with k-pop-2 (L2)"],
    ['k-brazil-15', 3, 'SPEC-LH-FOUNDATIONS §4.2 S10', 'the surdo-pickup bass alone: with k-brazil-5 (L3)'],
    ['k-montuno-40', 3, 'SPEC-LH-FOUNDATIONS §4.2 S11', 'the montuno line in the LH alone: before k-montuno-6 (L4)'],
    ['k-montuno-30', 3, 'SPEC-SOLO-PIANO §1.5 (LH-FOUNDATIONS S12)', 'ponchando in the LH: SOLO §1.5 row 1 (L3)'],
    ['k-montuno-31', 5, 'SPEC-SOLO-PIANO §1.5 (LH-FOUNDATIONS S12)', 'the montuno figure in the LH: SOLO §1.5 row 3 (L5)'],
    ['k-montuno-32', 7, 'SPEC-SOLO-PIANO §1.5 (LH-FOUNDATIONS S12)', 'songo in the LH: SOLO §1.5 row 6 (L7)'],
    ['k-montuno-33', 5, 'SPEC-SOLO-PIANO §1.5 (LH-FOUNDATIONS S12)', 'cha-cha block chords in the LH: SOLO §1.5 row 8 (L5)'],
    ['k-montuno-34', 6, 'SPEC-SOLO-PIANO §1.5 (LH-FOUNDATIONS S12)', 'the cha-cha octave figure in the LH: SOLO §1.5 row 9 (L6)'],
    ['k-harrisline-37', 5, 'SPEC-SOLO-PIANO §1.5 (LH-FOUNDATIONS S12)', 'the upbeat shells in the LH alone: SOLO §1.5 row 10 (L5)'],
    ['k-comp-10', 7, 'SPEC-LH-FOUNDATIONS §4.3 C1', 'the two-hand grip alone in the comp rhythms: before k-gig-6, 8 (L7)'],
    // v0.2 (owner 2026-12-18, approved): §14.3 V1, §13.3 F-B2, §12.5 A (the compressed RH ladder), §12.5 D (Q2)
    ['k-sharm-71', 1, 'SPEC-LH-FOUNDATIONS §14.3 V1', 'two-note shells written: first used by k-lh-3 (L1)'],
    // SPEC-LH-FOUNDATIONS v0.2 §12.5 A (Q5 compressed): the RH rungs over each Solo LH pattern, at the placement rule's tiers
    ['k-tex-28', 1, 'SPEC-LH-FOUNDATIONS §12.5', 'bass in 2 · R1'],
    ['k-tex-29', 1, 'SPEC-LH-FOUNDATIONS §12.5', 'bass in 2 · R2'],
    ['k-tex-30', 2, 'SPEC-LH-FOUNDATIONS §12.5', 'bass in 2 · R3'],
    ['k-tex-31', 2, 'SPEC-LH-FOUNDATIONS §12.5', 'two-note shells · R1'],
    ['k-tex-32', 2, 'SPEC-LH-FOUNDATIONS §12.5', 'two-note shells · R2'],
    ['k-tex-33', 3, 'SPEC-LH-FOUNDATIONS §12.5', 'two-note shells · R3'],
    ['k-tex-34', 3, 'SPEC-LH-FOUNDATIONS §12.5', 'bass shells · R1 (tier 3, after its R0 k-cadlib-1: the table said 2)'],
    ['k-tex-35', 3, 'SPEC-LH-FOUNDATIONS §12.5', 'bass shells · R2'],
    ['k-comp-11', 3, 'SPEC-LH-FOUNDATIONS §12.5', 'shells in comp rhythms · R2'],
    ['k-tex-37', 4, 'SPEC-LH-FOUNDATIONS §12.5', 'shell stride · R2'],
    ['k-comp-12', 5, 'SPEC-LH-FOUNDATIONS §12.5', 'rootless comp rhythms · R2'],
    ['accomp-19', 5, 'SPEC-LH-FOUNDATIONS §12.5', 'stride · R2'],
    ['accomp-20', 7, 'SPEC-LH-FOUNDATIONS §12.5', 'stride tenths · R2'],
    ['k-tex-38', 5, 'SPEC-LH-FOUNDATIONS §12.5', 'bass with the blocks · R1'],
    ['k-tex-39', 5, 'SPEC-LH-FOUNDATIONS §12.5', 'bass with the blocks · R2'],
    ['k-tex-40', 5, 'SPEC-LH-FOUNDATIONS §12.5', 'bass with the blocks · R3 (the melody line)'],
    ['k-tex-41', 6, 'SPEC-LH-FOUNDATIONS §12.5', 'bass in 2 under the head · R1'],
    ['k-tex-42', 6, 'SPEC-LH-FOUNDATIONS §12.5', 'bass in 2 under the head · R2'],
    ['k-tex-43', 7, 'SPEC-LH-FOUNDATIONS §12.5', 'bass in 2 under the head · R3 (the melody line)'],
    ['k-tex-44', 6, 'SPEC-LH-FOUNDATIONS §12.5', 'locked hands · R2'],
    ['k-tex-45', 7, 'SPEC-LH-FOUNDATIONS §12.5', 'So What · R2'],
    ['k-tex-46', 7, 'SPEC-LH-FOUNDATIONS §12.5', 'shared hands · R2'],
    // Q2 (owner 2026-12-18): S6 / S7 and their R2 rungs
    ['k-tex-26', 7, 'SPEC-LH-FOUNDATIONS §4.2 S6', 'drop 2 LH (bass + dropped voice) alone, before k-harm-4 (7)'],
    ['k-tex-27', 8, 'SPEC-LH-FOUNDATIONS §4.2 S7', 'drop 3 LH (bass + dropped voice) alone, before k-harm-5, 7 (8)'],
    ['k-tex-55', 7, 'SPEC-LH-FOUNDATIONS §12.5 D', 'drop 2 · R2'],
    ['k-tex-56', 8, 'SPEC-LH-FOUNDATIONS §12.5 D', 'drop 3 · R2'],
    ['k-comp-17', 5, 'SPEC-LH-FOUNDATIONS §13.3 F-B2', 'rootless A / B on a standard, Charleston and reverse: Comping L5 was the thinnest level'],
    ['k-comp-18', 5, 'SPEC-LH-FOUNDATIONS §13.3 F-B2', 'drop 2 comping in the Charleston: drop 2 is written at L4–5, first comped at L6 before this'],
  ]),
  // SPEC-HARMONIZE v0.3 §4.3 / §7 (owner 2026-12-15, Q4 the jazz spread): the moved steps of Harmony · reharm follow their
  // rules — the given form sits right before its rule; planing goes beyond Level 8 (a record, never gating)
  ...depth(HARMONIZE_MOVED.map(([id, t, why]): [string, number, string, string] => [id, t, 'SPEC-HARMONIZE §4.3', why])),
  // SPEC-HARMONY-ORDER v0.2 §3 / §18 (owner 2026-12-18): the Harmony teaching order — the new steps, the moved steps,
  // the two scale moves of the colour ↔ scale link and the Comping steps moved after their voicing's teacher
  ...depth(HARMONY_ORDER_TIER.map(([id, t, why]): [string, number, string, string] => [id, t, 'SPEC-HARMONY-ORDER §3', why])),
]);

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
  ...Object.fromEntries(orderWins(['harris-1', 'jazz-4', 'k-brazil-3', 'k-brazil-4', 'k-brazil-7', 'k-cadlib-17', 'k-gospel-5', 'k-reharm-1', 'k-reharm-2', 'k-sharm-43', 'k-sharm-44', 'k-sharm-49', 'k-sharm-50'])),
  // SPEC-HARMONIZE v0.3 §4.3 (owner 2026-12-15, Q4 the jazz spread): the moved reharm steps follow their rules
  'k-reharm-4': 'Appendix B R8; SPEC-HARMONIZE §4.3 moves it to L6 (its devices sit at L5–L6 now). The newer owner decision wins.',
  'k-ctone-6': 'Appendix B r8; SPEC-HARMONIZE §4.3 puts it at L7, right before its rule rb-bass-chrom (L7). The newer owner decision wins.',
  'k-theory-5': 'Appendix B r8; SPEC-HARMONIZE §4.3 puts it at L7, right before its rule rb-cliche (L7). The newer owner decision wins.',
  'k-reharm-18': 'Appendix B r8; SPEC-HARMONIZE §4.3 puts planing beyond Level 8 (owner: experimental, a record). The newer owner decision wins.',
  'control-2': 'Appendix B lists r1; SPEC-LEVELS-BY-COMBINATION R2 (owner-approved 2026-12-14) tiers a Touch step by its demand: portato opens at L5 (VAR §2.10). The override wins.',
  'k-indep-7': 'the independence rung home is T3; SPEC-LEVELS-BY-COMBINATION R2 tiers it by its demand (one hand louder than the other, balance L1). The override wins.',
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
  for (const f of [...families(), ...(guitarCatalog() as FamilyDef[])]) for (const l of f.levels) if (!LEVELS.has(l.id)) LEVELS.set(l.id, { fam: f, lv: l });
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
    const r = techDifficulty(levelId);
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

function derived(levelId: string): ContentTier | null {
  const r = techDifficulty(levelId);
  if (r !== undefined) return { tier: tierOfRating(r), source: 'derived', ref: 'path rating', reason: `no spec row; path rating ${Math.round(r)} → T${tierOfRating(r)}` };
  const t = legacyLevelTier(levelId);
  return t === null ? null : { tier: t, source: 'derived', ref: 'item tempo tier', reason: 'no spec row and no path rating; the item tempo tier' };
}

function instrumentTier(levelId: string, option?: number): ContentTier | null {
  const e = levelIndex().get(levelId);
  if (!e) return null;
  const o = (option !== undefined ? TIER_OVERRIDE[`${levelId}:${option}`] : undefined) ?? TIER_OVERRIDE[levelId];
  if (o) return { tier: o.t, ...(o.range ? { range: o.range } : {}), source: 'spec:override', ref: o.ref, reason: o.reason };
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
