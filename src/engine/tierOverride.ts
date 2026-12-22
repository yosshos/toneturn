// The spec-set content tiers (step 1 of contentTier.ts `contentTierOf`, SM §4.1): moved out of contentTier.ts so the
// key ladder (drills/topLadder.ts) derives a rung's level from the same table without an import cycle (owner
// 2026-12-18: a step's by-key rung is derived from its path level, never kept in a second table). Pure data.

import { STAGES, stageStepId } from './improv/stageLadder';
import { RBR_RULES } from './reharmRules';
import { HARMONY_ORDER_TIER } from './harmonyOrder';
// ------------------------------------------------------------------------------------------------ 1. overrides

export type Ov = { t: number; range?: [number, number]; ref: string; reason: string };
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
  ...calib([['accomp-3', 4, 'octave stride'], ['k-nola-1', 4, 'octave stride'], ['k-nola-2', 4, 'octave stride'], ['k-nola-3', 4, 'AUDIT-TIER-DROPS 2026-12-19: octave stride with the passing diminished and I/5 (IV–♯iv°7–I/5) is the k-nola-2 figure with more chords, so never below it (the table r2 predates the G4 calibration of k-nola-1/2)'], ['accomp-4', 6, 'stride with 10ths (advanced, G7+ [unverified])'], ['k-nola-4', 7, 'stride tenths']]),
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
    // Owner 2026-12-22, Touch above Level 4 (SPEC-LEVELS-BY-COMBINATION §4.1 / §4.3; the verified sources in its §4.3a)
    ['control-35', 5, 'LBC §4.3 (balance@5)', 'a melody over an Alberti bass in 16ths, then two sonata openings: Trinity G5 exercise group 1, tone, balance and voicing (syllabus from 2023)'],
    ['control-36', 5, 'LBC §4.3 (balance@5, jazz)', 'a swung line over quiet rootless voicings: comping chords sit a little under the line (Galper, Comping, Aebersold)'],
    ['control-37', 6, 'LBC §4.3 (balance@6)', 'the top note inside one hand of chords: Trinity G6 tone, balance and voicing; phrases of Chopin Op. 28 No. 20 and Schubert D. 935 No. 2'],
    ['control-38', 6, 'LBC §4.3 (balance@6, jazz)', 'block chords and ii-V-I voicings with the melody as the top note of the right hand (Galper: a voicing harmonizes its top note)'],
    ['control-39', 7, 'LBC §4.3 (balance@7)', 'the same with a crescendo and a diminuendo: Trinity G7 tone, balance and voicing, and the G7 scales with cresc. / dim.'],
    ['control-40', 7, 'LBC §4.3 (balance@7, jazz)', 'locked hands (Buckner, Shearing), the top voice growing and falling; the shape as in Trinity G7'],
    ['control-25', 8, 'LBC §4.3 (balance@8)', 'one hand shaped, the other at p: Trinity G8 sight-reading, different dynamics for RH and LH'],
    ['control-41', 8, 'LBC §4.3 (balance@8, jazz)', 'a swung line over a walking bass at p: the same Trinity G8 demand on the solo-piano texture of Dave McKenna'],
    ['control-24', 8, 'LBC §4.1 (dynamics@8)', 'ff up and pp down a four-octave scale: Trinity G8 sight-reading, ff and pp; G8 scales at a quarter of 140 in 8ths'],
    ['control-42', 8, 'LBC §4.1 (dynamics@8, jazz)', 'the same two extremes on the dominant and the bebop dominant scale'],
    // AUDIT-PIANO-READY S4 (the known-empty cells a tester at Level 1-4 meets first), SPEC-PIANO-DEPTH B2.2 / AUDIT-BY-EAR §4.4 /
    // SPEC-TIME-DEPTH §3.3; the grade sources are the verified entries of those specs (CALIBRATION-PIANO-GRADES, LBC §1)
    ['control-31', 1, 'AUDIT-PIANO-READY S4 (articulation@1)', 'legato and staccato over one octave, each hand: ABRSM G1 / Trinity G1 one-octave scales, ABRSM G1 sight-reading legato and staccato (B2.2 L1)'],
    ['control-32', 1, 'AUDIT-PIANO-READY S4 (articulation@1)', 'the same in harmonic minor (ABRSM G1 A and D minor one octave; B2.2 L1)'],
    ['control-22', 2, 'AUDIT-PIANO-READY S4 (articulation@2)', 'two-note slurs on the five-finger pattern, each hand: ABRSM G2 slurs and ties in the sight-reading (B2.2 A2.1)'],
    ['control-33', 2, 'AUDIT-PIANO-READY S4 (articulation@2)', 'two-note slurs over one octave, each hand (B2.2 A2.2)'],
    ['control-23', 3, 'AUDIT-PIANO-READY S4 (articulation@3)', 'two slurred and two staccato, one octave each hand: Trinity G3 sight-reading slurs with staccato (B2.2 A3.1)'],
    ['control-34', 3, 'AUDIT-PIANO-READY S4 (articulation@3)', 'three slurred and one staccato each hand; two and two hands together over two octaves (B2.2 A3.2, A3.3)'],
    ['k-ear-24', 3, 'AUDIT-PIANO-READY S4 (melodic@3)', 'a two-bar melody over the full octave built on I / IV / V, a dotted quarter in the rhythm: RCM L4 playback of 5-6 notes (AUDIT-BY-EAR §4.4 melodic L3)'],
    ['k-ear-30', 4, 'AUDIT-BY-EAR §4.4 (melodic@4, classical)', 'a minor-key melody of 8-9 notes in 2-3 bars from a library score, with an anacrusis or a dotted rhythm: ABRSM G4 / RCM L5 playback (≤ 8 notes)'],
    ['k-ear-31', 5, 'AUDIT-BY-EAR §4.4 (melodic@5, classical)', 'a 9-11 note melody in 4-5 bars from a library score with chromatic neighbor and passing notes and a leap of a minor sixth: RCM L6 / ABRSM G5 playback'],
    ['k-ear-32', 7, 'AUDIT-BY-EAR §4.4 (melodic@7, classical)', 'the lower of two parts over four bars, from library scores: ABRSM G7 lower part, RCM L8 playback'],
    ['k-ear-33', 8, 'AUDIT-BY-EAR §4.4 (melodic@8, classical)', 'eight bars of one line that turns to the dominant, from library scores: ABRSM G8 modulation, chunked 2 + 2 + 4'],
    ['k-ear-25', 3, 'AUDIT-PIANO-READY S4 (melodic@3)', 'the same in the left hand\'s register: the lower-register option of melodic L3 (AUDIT-BY-EAR §4.4)'],
    ['k-ear-26', 3, 'AUDIT-PIANO-READY S4 (harmonic@3)', 'the bass line of four triads on I / IV / V, roots only (AUDIT-BY-EAR §4.4 harmonic L3)'],
    ['k-ear-27', 3, 'AUDIT-PIANO-READY S4 (harmonic@3)', 'I-IV-V-I triads played back in any voicing (AUDIT-BY-EAR §4.4 harmonic L3; RCM L5 names the same progressions at its playback)'],
    ['k-ear-28', 4, 'AUDIT-PIANO-READY S4 (harmonic@4)', 'the bass line of four chords adding ii and vi (AUDIT-BY-EAR §4.4 harmonic L4)'],
    ['k-ear-29', 4, 'AUDIT-PIANO-READY S4 (harmonic@4)', 'four chords with ii, vi and a V7, any voicing (AUDIT-BY-EAR §4.4 harmonic L4)'],
    ['k-rhythm-26', 4, 'AUDIT-PIANO-READY S4 (pulse@4)', 'a scale in 8ths with the click on 1 and 3, or 2 and 4: Trinity G4 scales from ♩ 60 in 8ths (SPEC-TIME-DEPTH §3.3 note on P4.1, P5.1)'],
    ['k-rhythm-27', 4, 'AUDIT-PIANO-READY S4 (pulse@4)', 'quarter-note chords, the click on 1 and 3 or on 2 and 4: the step after the half-note chords (P3.2), ABRSM G4 hands together at a steady pulse'],
    ['k-indep-14', 1, 'SPEC-PIANO-DEPTH Q1 (hands@1)', 'contrary five fingers, one hand holds, the hands take turns by the bar: the Level 1 hands steps (ABRSM G1 hands together; patterns, no melody)'],
    ['k-vl-1', 1, 'SPEC-PIANO-DEPTH Q3 (connect@1)', 'triads to the nearest inversion in the Level 1 keys (C, G, F; RCM L1 tonic triads and inversions): its first level; Level 2 keeps the rest'],
    ['k-modes-4', 6, 'piano-depth A §12 A6', 'bebop dominant hands together, one level after each hand (k-modes-3, L5)'],
    ['scales-34', 6, 'piano-depth A §12 A6', 'bebop scales hands together, one level after each hand'],
  ]),
  // AUDIT-TECH-CANON §6 #2–#4 (2026-12-18; SPEC-TECHNIQUE §4.11): the technique canon gaps, each at the level its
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
  // SPEC-ETUDES §10 Q10 / owner decision 7 (2026-12-18; SPEC-PIANO-DEPTH §6): the classical left hand in Solo, one level
  // per step, the figure and the progression rising together (no board grades accompaniment figures: the level is the
  // spec's grid; ABRSM's cadence and chord-naming requirements set where each progression first appears).
  ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((t): [string, Ov] => [`accomp-${21 + t}`, ov(t, 'SPEC-PIANO-DEPTH §6 (Solo bass, classical)', `classical bass figure, level ${t}`)]),
  ...[1, 2, 3, 4, 5, 6, 7, 8].map((t): [string, Ov] => [`accomp-${29 + t}`, ov(t, 'SPEC-PIANO-DEPTH §6 (Solo left-hand harmony, classical)', `classical left-hand figure, level ${t}`)]),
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

/** The spec-set tier of a level (an option key `level:option` wins over `level`), or undefined: contentTier.ts step 1. */
export const overrideOf = (levelId: string, option?: number): Ov | undefined => (option !== undefined ? TIER_OVERRIDE[`${levelId}:${option}`] : undefined) ?? TIER_OVERRIDE[levelId];
