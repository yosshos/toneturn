// The key ladders T0–T8 of docs/RESEARCH-TOP-TIERS.md v13 §4 (piano, guitar, bass), area by area, as data. Each entry is
// one rung: its rows, its level, its content tier (`min`, the §1.2 placement), its nps rungs (`max`: one exercise per
// tier min…max, scale / arpeggio rows only; bass `steps`: only the RSL tempo steps T2, T3, T5, T8), its pick and its
// place in the Harris order (the rung order inside a tier is the order written here, §1.5). A step whose level a spec
// sets (tierOverride.ts, contentTier step 1) writes `L` (PATH_LEVEL): its rung is derived from that level (`rungLevel`,
// owner 2026-12-18: never a second table); every other written tier is contentTier's own source (§4.1 step 2).
//
// Rows: 'M' the major rows, 'm' the minor rows, 'b' both (one cell, one exercise). On every row the build admits only
// the picked options whose tonality class fits it (tonality.ts: minor / pminor → minor rows, major → major rows, a mode
// → the major rows as a view, neutral → both), so a 'b' rung of a mixed level splits by option, and today's minor-on-
// major picks (g-harris-1 options 2 / 3, g-harris-2 option 2, b-barry-1 option 1) are gone. Tagged mode views (the
// Aeolian at offset 9, the modes from the root, melodic minor, the minor 6th-dim) keep the rows they had and pick only
// their mode. Pure data + small builders.

import type { LevelDef } from './generate';
import type { LadderArea } from './ladderAreas';
import { tpDec } from './tpairDrills';
import { overrideOf } from '../tierOverride';
import type { TierInst } from './tierBounds';
import { familyStored, mapInstruments } from '../registry/owner';

type Spec = LevelDef['specs'][number];
type Block = 'A' | 'S' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'R' | 'K';
export type RungRows = 'M' | 'm' | 'b';
export type TopMode = 'aeolian' | 'melodic' | 'dorian' | 'phrygian' | 'lydian' | 'mixolydian' | 'locrian';

/** One rung of the §4 tables. */
export interface TopRung {
  rows: RungRows;
  fam: string;
  id: string;
  min: number;
  /** nps rungs: one exercise per tier min…max (rows 4 / 7 / 9 of §1.5, and N15). */
  max?: number;
  /** Bass: the nps rungs only at these tiers (the RSL tempo steps), above the home tier. */
  steps?: number[];
  /** The rung stays open up to this tier (a form a later form replaces); default `max`, else for good. */
  until?: number;
  pick?: (sp: Spec) => boolean;
  area: LadderArea;
  block: Block;
  jazz?: boolean;
  mode?: TopMode;
  tag?: string;
  off?: number;
  title?: { en: string; he: string };
  /** A view of another row's cell (the bass major row's Aeolian = the minor row's natural minor, one exercise, §2.3): shown, not counted again. */
  view?: true;
  /** The bass standards: the key is an offset from the lead sheet, so the rung passes (row tonic − std.key) mod 12. */
  std?: true;
  /** Speed credit only (CALIBRATION-PIANO-GRADES §8.2, owner 2026-12-12): the row's nps rungs count a take above the
   *  level's capped speed toward the next levels (techniqueAreas rungTiersOf); not a key-ladder rung, never built. */
  credit?: true;
  /** Picks that depend on the tier (g-harm-1: each scale's options open with that scale, §4.2). */
  pickAt?: (sp: Spec, tier: number) => boolean;
}

/** The rung's level is the step's path level (tierOverride.ts): the table writes no number (owner 2026-12-18). */
export const PATH_LEVEL = -1;
/** The key ladder's top tier (Level 8). */
export const TOP_RUNG = 8;
const L = PATH_LEVEL;
const T = (en: string, he: string) => ({ en, he });
const opt = (sp: Spec) => (sp as { option?: number }).option ?? 0;
const kindOf = (sp: Spec) => String((sp as { kind: string }).kind);
export const optIs = (...os: number[]) => (sp: Spec) => os.includes(opt(sp));
export const kindIs = (re: RegExp) => (sp: Spec) => re.test(kindOf(sp));
const scaleIs = (sc: string) => (sp: Spec) => (sp as { scale?: string }).scale === sc;
const isMinorSp = (sp: Spec) => !!(sp as { minor?: boolean }).minor;
const notMinor = (sp: Spec) => !isMinorSp(sp);
const and = (...ps: ((sp: Spec) => boolean)[]) => (sp: Spec) => ps.every((p) => p(sp));
const tpairOver = (ids: string[]) => (sp: Spec): boolean => ids.includes(tpDec(opt(sp)).c.id);
/** The borrowing items' context forms (ii–V–I and turnaround: `bw-iivi*`, `bw-std*`) — the Harris order's step 6 (T8). */
const ctx = kindIs(/^bw-(iivi|std)/);
const notCtx = (sp: Spec) => !ctx(sp);
/** The borrowing items on the minor 6th-diminished scale (option = scale × 10 + voice; scale 1), not the context forms. */
const mBorrow = (sp: Spec) => notCtx(sp) && Math.floor(opt(sp) / 10) === 1;

const famOf = (id: string) => id.replace(/-\d+$/, '');
/** g-harm-1 (H_SCALES options): the tier each scale's option opens at (§4.2); options 9–12 never. */
const G_HARM1_FROM: Record<number, number> = { 0: 2, 5: 4, 7: 4, 1: 5, 4: 5, 2: 6, 3: 6, 8: 6, 6: 7 };
const BLOCK_OF: Record<string, Block> = { scales: 'A', arpeggios: 'B', 'arp-nomax': 'B', harmony: 'E', independence: 'D', 'line-jazz': 'F', walking: 'E' };
type X = Partial<Omit<TopRung, 'rows' | 'id' | 'min' | 'area'>>;
type E = [RungRows, string, number, X?];
const sec = (area: LadderArea, es: E[], dflt: X = {}): TopRung[] => es.map(([rows, id, min, x]) => ({ rows, fam: famOf(id), id, min, area, block: BLOCK_OF[area], ...dflt, ...(x ?? {}) }));
const aeol = (x: X = {}): X => ({ mode: 'aeolian', tag: 'aeolian', off: 9, ...x });
const view = (mode: TopMode, x: X = {}): X => ({ mode, tag: mode, ...x });
const mel = (x: X = {}): X => ({ mode: 'melodic', tag: 'melodic', ...x });
const scaleT = { one: T('the scale, one octave, each hand', 'הסולם, אוקטבה אחת, כל יד'), ht: T('the scale, hands together, parallel and contrary', 'הסולם, ידיים יחד, מקבילה ונגדית'), four: T('the scale, 4 octaves hands together', 'הסולם, 4 אוקטבות ידיים יחד'), pos: T('the scale in position', 'הסולם במצב'), all: T('the scale in all five positions', 'הסולם בכל חמשת המצבים'), two: T('the scale over two octaves', 'הסולם בשתי אוקטבות'), it: T('the scale', 'הסולם') };

// ───────────────────────────── piano ─────────────────────────────

const pianoScales = (): TopRung[] =>
  sec('scales', [
    ['M', 'scales-4', 2],
    ['M', 'scales-8', 4, { max: 8, pick: notMinor }],
    ['m', 'scales-13', 4],
    ['M', 'control-8', 3],
    ['M', 'scales-11', 3],
    ['M', 'scales-17', 1, aeol({ max: 1, pick: scaleIs('natural'), title: scaleT.one })],
    ['M', 'scales-18', 2, aeol({ max: 5, pick: scaleIs('natural'), title: scaleT.ht })],
    ['M', 'scales-33', 6, aeol({ max: 8, pick: scaleIs('natural'), title: scaleT.four })],
    ['M', 'scales-19', L, view('dorian', { title: scaleT.it })],
    ['M', 'scales-21', 4, view('mixolydian', { title: scaleT.it })],
    ['M', 'scales-22', 4, view('lydian', { title: scaleT.it })],
    ['M', 'scales-24', 5, view('phrygian', { title: scaleT.it })],
    ['M', 'scales-26', 5, view('locrian', { title: scaleT.it })],
    ['m', 'scales-18', 4, mel({ max: 5, pick: scaleIs('melodic'), title: scaleT.ht })],
    ['m', 'scales-35', 5, mel()],
    ['m', 'scales-33', 6, mel({ max: 8, pick: scaleIs('melodic'), title: scaleT.four })],
    // T6–T8 (RCM L8–L10)
    ['M', 'scales-10', 6, { max: 8 }],
    ['m', 'scales-36', 6, { max: 8 }],
    ['M', 'scales-32', 6, { max: 8 }],
    ['M', 'scales-14', 6, { max: 8 }],
    // canon wave 1 (canon-gap A5, A6, E6a): chromatic, similar and contrary (T2); the major pentatonic (T2) and the blues
    // scale (T3) on the key's tonic; the major formula pattern (T5)
    ['M', 'scales-7', 2], ['M', 'scales-28', 2], ['M', 'scales-29', 3], ['M', 'scales-9', 5],
  ]);

/**
 * SPEC-SCALE-SWITCHING §6.1 (P2): block K "link" — today's key linked to its neighbours. First the keys a 5th up and
 * down (SW0 T2, SW1 and SW2 T3), then the distant pairs (SW4's pairs: a step, a minor 3rd, a tritone above; T4). In the
 * scales area with an explicit block 'K' (BLOCK_OF would derive 'A'); major rows only (minor rows: not in v1, Q3). The
 * 12-key items (the cycles, SW5, SW6) live only in Train. The planner waits for the scales the rung links (keyIndex
 * rungReady → switchFamily linkReady), never a lock.
 */
const pianoLink = (): TopRung[] =>
  sec(
    'scales',
    [
      ['M', 'k-switch-1', L],
      ['M', 'k-switch-2', L],
      ['M', 'k-switch-3', L],
      ['M', 'k-switch-5', L, { pick: kindIs(/^sw-pair$/), title: T('Distant pairs: a step, a minor 3rd, a tritone above, hands together', 'זוגות רחוקים: טון, טרצה קטנה, טריטון מעל, ידיים יחד') }],
    ],
    { block: 'K' },
  ).concat(
    // canon wave 1 (canon-gap §6.3 (b)): the key left through the diminished it shares with the new key — one diminished,
    // four keys (T6), then from a ii–V–I (T7). Harmony content, so the harmony block (E), not K: K stays out of the key
    // matrix and the daily workout (keyMatrix), and these belong in both (code review 2026-12-07). The principle is
    // verified Harris (BARRY-HARRIS-THEORY §1); the exact forms are the app's, so the titles do not name Harris.
    sec('harmony', [['M', 'k-keys-7', 6], ['M', 'k-keys-8', 7]]),
  );

const pianoArps = (): TopRung[] =>
  sec('arpeggios', [
    ['b', 'arpeggios-8', 3, { max: 5 }],
    ['b', 'arpeggios-3', 3, { max: 5 }],
    ['b', 'arpeggios-10', 3, { max: 6 }],
    ['m', 'arpeggios-11', 3, { max: 6 }],
    ['b', 'arpeggios-12', 4, { max: 8 }],
    ['b', 'arpeggios-15', 4, { max: 8 }],
    ['b', 'arpeggios-16', 4, { max: 8 }],
    ['b', 'arpeggios-6', 4, { max: 7 }],
    // N3: broken alternate-note four-note chords on I, V7, vii°7 (RCM L9–10)
    ['b', 'arpeggios-17', 6, { max: 8 }],
    // technique gaps 2026-12-07 (acceptance run; canon-gap A16, RESEARCH-KEY-EXERCISES A9 / #16; offer/canonEdges.ts
    // techGaps): the one-hand inversions (T4, after the hands-together root position at T3; open for good), then the inversions hands together (2 octaves T6, 4 octaves
    // T7); hand-over-hand after the hands-together root position (T4, capped at T6: flow, not speed); the skip arpeggio
    // 1-5-3-8 on the triad after the broken chords (T4). Each row its own spec (major rows the major triad).
    ['M', 'arpeggios-2', 4, { max: 6, until: 8 }],
    ['m', 'arpeggios-9', 4, { max: 6, until: 8 }],
    ['M', 'arpeggios-18', 6, { max: 8, pick: notMinor }], ['m', 'arpeggios-18', 6, { max: 8, pick: isMinorSp }],
    ['M', 'arpeggios-19', 7, { max: 8, pick: notMinor }], ['m', 'arpeggios-19', 7, { max: 8, pick: isMinorSp }],
    ['M', 'arpeggios-20', 4, { max: 6, pick: notMinor }], ['m', 'arpeggios-20', 4, { max: 6, pick: isMinorSp }],
    ['M', 'arpeggios-21', 4, { max: 6, pick: notMinor }], ['m', 'arpeggios-21', 4, { max: 6, pick: isMinorSp }],
  ]);

const pianoHarmony = (): TopRung[] => {
  const s = (n: number, min: number, o: number, x: X = {}): E => [o === 7 ? 'm' : 'M', `k-sharm-${n}`, min, { pick: optIs(o), ...x }];
  // the Harris 3rds and triads (owner 2026-12-07): a 3rd skips one step of the 8-note scale, a triad is play-skip-play-skip-play
  const H_TITLE: Record<number, { en: string; he: string }> = {
    4: T('3rds (skip one step of the scale), broken', 'טרצות (מדלגים על צעד אחד בסולם), שבורות'),
    6: T('3rds (skip one step of the scale) together', 'טרצות (מדלגים על צעד אחד בסולם) יחד'),
    8: T('triads (play, skip, play, skip, play), arpeggiated', 'משולשים (לנגן, לדלג, לנגן, לדלג, לנגן), בארפג׳יו'),
    10: T('triads (play, skip, play, skip, play), block', 'משולשים (לנגן, לדלג, לנגן, לדלג, לנגן), בבלוק'),
    50: T('the chord and the diminished in all four inversions, block', 'האקורד והמוקטן בארבעת ההיפוכים, בבלוק'),
  };
  // canon wave 4 (owner 2026-12-07): one k-cadlib level, its major charts on the major rows and its minor chart on the minor
  const w4 = (n: number, min: number): E[] => [['M', `k-cadlib-${n}`, min, { pick: notMinor }], ['m', `k-cadlib-${n}`, min, { pick: isMinorSp }]];
  // classical harmony gaps: one cadences level with a major and a minor row
  const cl = (n: number, min: number): E[] => [['M', `cadences-${n}`, min, { pick: notMinor }], ['m', `cadences-${n}`, min, { pick: isMinorSp }]];
  const harris = (n: number, min = 6): E => ['b', `k-sharm-${n}`, min, { pick: optIs(9, 10, 11, 12), tag: 'harris', jazz: true, ...(H_TITLE[n] ? { title: H_TITLE[n] } : {}) }];
  return sec('harmony', [
    // the spine (S, every session) and the first cadences
    s(3, 0, 0, { block: 'S' }), s(7, 0, 0, { block: 'S' }), s(11, 1, 0, { block: 'S' }),
    s(4, 0, 7, { block: 'S' }), s(8, 0, 7, { block: 'S' }), s(12, 1, 7, { block: 'S' }),
    ['M', 'k-sharm-3', 1, aeol({ pick: optIs(5), block: 'S' })], ['M', 'k-sharm-7', 1, aeol({ pick: optIs(5), block: 'S' })], ['M', 'k-sharm-11', 1, aeol({ pick: optIs(5), block: 'S' })],
    // AUDIT-KEY-SESSION-FLOW #5: the plain ii–V–I flow (root-position triads → root-position 7ths → inversions), the key
    // session's way into the cadence voicings below (keyIndex cadPrereqOf gates each step on the one before)
    ['M', 'k-cadlib-27', L, { pick: kindIs(/set:iivi-triads~/) }], ['m', 'k-cadlib-27', L, { pick: kindIs(/set:iivi-m-triads~/) }],
    ['M', 'k-cadlib-28', 3, { pick: kindIs(/set:iivi-sevenths~/) }], ['m', 'k-cadlib-28', 3, { pick: kindIs(/set:iivi-m-sevenths~/) }],
    ['M', 'k-cadlib-29', 3, { pick: kindIs(/set:iivi-(triads|sevenths)~/) }], ['m', 'k-cadlib-29', 3, { pick: kindIs(/set:iivi-m-/) }],
    // the classical cadences, after the plain ii–V–I in teaching order (canon wave 1, docs-src/canon-gap.md B1–B12, owner-approved 2026-12-07): the perfect cadence
    // T0–3 (B1), the cadential 6/4 T2–4 (B2), plagal and deceptive T2–4 (B8 / B9), minor deceptive / plagal / Picardy
    // T2–4 (B8–B10); ii6, the circle and V/V from T4 (B3 / B14); the Neapolitan T6 (B11) and the augmented 6th T7 (B12a)
    ['M', 'cadences-1', 0, { until: 3 }], ['M', 'cadences-2', 2, { until: 4 }], ['M', 'cadences-6', 2, { until: 4 }],
    ['m', 'cadences-3', 0, { until: 4, pick: isMinorSp }], ['m', 'cadences-7', 2, { until: 4, pick: isMinorSp }],
    // canon wave 3 (2026-12-07, docs-src/pedagogy/canon-waves-3-4-sources.md; canon-gap B1, B6): the perfect cadence on
    // the minor rows beside the major one (T0); the half cadence I–V / IV–V / ii6–V on both rows (T2, open for good: the
    // Phrygian half cadence waits for it)
    ['m', 'cadences-11', 0, { until: 3 }],
    ['M', 'cadences-8', 2, { pick: notMinor }], ['m', 'cadences-8', 2, { pick: isMinorSp }],
    // SPEC-HARMONY-ORDER v0.2 §3 (owner 2026-12-18) and SPEC-LH-FOUNDATIONS §4.1 / §14.3: the written-voicing steps, each
    // at its path level (L1: 6th chords, LH tenths, two-note shells; L2: the triad inversions, the 3-note shells, sus, 9 / 13
    // on the shells), in rating order. Major rows the major option; the 6th chords' minor option (the tonic m6) the minor rows
    s(72, L, 0), ['m', 'k-sharm-72', L, { pick: optIs(1) }], s(65, L, 0), s(71, L, 0),
    s(43, L, 0), s(44, L, 7), s(66, L, 0), s(73, L, 0), s(74, L, 0),
    // T3 (moved from B, §1.5: degree sequences) and the gap fill
    s(5, 3, 0), ['M', 'k-sharm-5', 3, aeol({ pick: optIs(5) })], s(6, 3, 7), s(45, 3, 0), s(46, 3, 7),
    s(9, 3, 0), ['M', 'k-sharm-9', 3, aeol({ pick: optIs(5) })], s(10, 3, 7),
    ['M', 'k-cadlib-1', L], ['M', 'k-cadlib-2', L], ['M', 'k-cadlib-3', 3],
    // canon wave 1 (canon-gap §1 finding 2): the minor charts of the shells / guide-tone levels on the minor rows
    ['m', 'k-cadlib-1', L], ['m', 'k-cadlib-2', L],
    // canon wave 2 (canon-gap D7, owner Q7): shells 1-3-7 / 1-7-3 on every degree of the key's scale (offer/canonEdges.ts:
    // after the 7th chords arpeggiated up the scale)
    s(57, 3, 0), s(58, 3, 7),
    // SPEC-HARMONY-ORDER §3.1 S4: the 6/9 grips, major and minor (L3)
    s(75, L, 0), ['m', 'k-sharm-75', L, { pick: optIs(1) }],
    // T4
    s(13, L, 0), ['M', 'k-sharm-13', L, aeol({ pick: optIs(5) })], s(14, 4, 7),
    ['M', 'k-sharm-11', 4, view('dorian', { pick: optIs(1), block: 'S' })], ['M', 'k-sharm-11', 4, view('mixolydian', { pick: optIs(4), block: 'S' })], ['M', 'k-sharm-11', 4, view('lydian', { pick: optIs(3), block: 'S' })],
    ['M', 'k-sharm-11', 5, view('phrygian', { pick: optIs(2), block: 'S' })], ['M', 'k-sharm-11', 5, view('locrian', { pick: optIs(6), block: 'S' })],
    ['m', 'k-sharm-4', 4, mel({ pick: optIs(8), block: 'S' })], ['m', 'k-sharm-8', 4, mel({ pick: optIs(8), block: 'S' })], ['m', 'k-sharm-12', 4, mel({ pick: optIs(8), block: 'S' })],
    ['M', 'k-cadlib-6', L, { pick: kindIs(/cad:ii-v-i~/) }], ['m', 'k-cadlib-6', L, { pick: kindIs(/cad:m-ii-v-i~/) }],
    // canon wave 1 (canon-gap §3 item 5): the turnarounds as their own rungs, rootless — one chart each, picked from the
    // rootless level (no new generator): I–vi–ii–V, iii–VI–ii–V, the minor turnaround
    ['M', 'k-cadlib-6', L, { pick: kindIs(/cad:turnaround~/), tag: 'turn', title: T('Rootless A / B · the turnaround I–vi–ii–V', 'בלי שורש A / B · הטרנאראונד I–vi–ii–V') }],
    ['M', 'k-cadlib-6', L, { pick: kindIs(/cad:long-turnaround~/), tag: 'turn-iii', title: T('Rootless A / B · the long turnaround iii–VI–ii–V', 'בלי שורש A / B · הטרנאראונד הארוך iii–VI–ii–V') }],
    ['m', 'k-cadlib-6', L, { pick: kindIs(/cad:m-turnaround~/), tag: 'turn', title: T('Rootless A / B · the minor turnaround', 'בלי שורש A / B · הטרנאראונד המינורי') }],
    // canon wave 1: ii6, the circle and V/V (B3 / B14); the diatonic cycle in 7th chords, close position (B13: the
    // cycle from root position and from the 2nd inversion; the ii–V chain option stays in Drills)
    // canon wave 3 (B3): the RCM Level 8 progression I–IV–V6/4–5/3–I on both rows
    ['M', 'cadences-14', 4, { pick: notMinor }], ['m', 'cadences-14', 4, { pick: isMinorSp }],
    ['M', 'cadences-4', 4], ['M', 'k-vl-5', 4, { pick: optIs(0, 1), title: T('The diatonic cycle in 7th chords: I–IV–vii–iii–vi–ii–V–I', 'המעגל הדיאטוני בספטאקורדים: I–IV–vii–iii–vi–ii–V–I') }],
    // canon wave 2 (D3, owner Q4): open triads, all three inversions on every degree, after the close inversions
    s(53, 4, 0), s(54, 4, 7),
    // SPEC-HARMONY-ORDER §3 S5 (L4): the 7th chords in all inversions, block (and the chord and its diminished, the Harris
    // options), locked hands, four-way close — all before drop 2
    s(49, L, 0), s(50, L, 7), harris(50, L), ['b', 'k-sharm-69', L],
    ['M', 'k-cadlib-17', L], ['m', 'k-cadlib-17', L],
    // T5
    s(15, L, 0), ['M', 'k-sharm-15', L, aeol({ pick: optIs(5) })], s(16, 5, 7), ['m', 'k-sharm-14', 5, mel({ pick: optIs(8) })], s(47, L, 0), s(48, 5, 7),
    // canon wave 1 (§3 item 6, finding 3): the walking left hand after rootless; drop 2 on the ii–V family after drop 2
    // up the scale (offer/canonEdges.ts holds both edges)
    ['M', 'k-cadlib-7', 5], ['m', 'k-cadlib-7', 5], ['M', 'k-cadlib-10', 5], ['m', 'k-cadlib-10', 5],
    ['M', 'k-dimcol-1', 5, { jazz: true }], ['b', 'k-harrisline-8', L, { jazz: true }],
    // canon wave 2: 7th chords in all four inversions, block then broken (D5), after block 7ths and the triad inversions;
    // rootless A / B in the LH on every degree (D9b, owner Q8) after the shells and block 7ths; quartal 3-note (D16)
    s(51, 5, 0), s(52, 5, 7), s(62, 5, 0), s(59, 5, 0),
    // canon wave 3 (B4 / B5, B7, B3): the inverted V7 to the tonic (V4/3–I6, V4/2–I6, V6/5–I) after the 7th-chord
    // inversions; the Phrygian half cadence (minor); the RCM Levels 9–10 progression I–vi–IV–V6/4–V7–I
    ['M', 'cadences-10', 5, { pick: notMinor }], ['m', 'cadences-10', 5, { pick: isMinorSp }],
    ['m', 'cadences-9', 5],
    // canon wave 4 (canon-gap B14; owner 2026-12-07): the secondary dominant V7 to every degree in shells and rootless, its
    // ii–V in shells (k-cadlib-30 / 31 / 33)
    ...w4(30, 5), ...w4(31, 5), ...w4(33, 5),
    ['M', 'cadences-15', 5, { pick: notMinor }], ['m', 'cadences-15', 5, { pick: isMinorSp }],
    // SPEC-HARMONY-ORDER §3 (L5): ♯9 / alt into major, ♯11, then the 6/9 and 4ths grips
    s(76, L, 0), s(77, L, 0), s(67, L, 0),
    // T6: the 6th-dim harmonisation (arpeggiated → block → drop 2 → drop 3), moving inversions, then first borrowing
    // canon wave 1 (owner 2026-12-07, BARRY-HARRIS-THEORY §12): the Harris 3rds (skip one step of the 8-note scale) and
    // triads (play-skip-play-skip-play) before the 4-note forms
    harris(4), harris(6), harris(8), harris(10),
    harris(12), harris(14), harris(16), harris(18),
    // canon wave 2: the chord and the diminished in all four inversions (the Harris options of the 7th-inversion step),
    // after the moving-inversion block chords; drop 2&4 on the key's own scale (D12) after drop 3; quartal 4-note (D16);
    // the owner's two-hand A / B on every degree (D14b) after the shells; block 9ths (D6) after the 9th arpeggios
    s(55, 6, 0), s(56, 6, 7), s(60, 6, 0), s(61, 6, 0), s(63, 6, 0), s(64, 6, 7),
    ['m', 'k-sharm-16', 6, mel({ pick: optIs(8) })], s(17, 6, 0), s(18, 6, 7), ['b', 'k-sharm-35', 6, { jazz: true }],
    // canon wave 1: drop 3 on the ii–V family after drop 3 up the scale; quartal voicings up the key's dorian (from its
    // 2nd degree: the key's own notes, diatonic 4ths with the tritone in place, D16); the Neapolitan 6th (B11)
    ['M', 'k-cadlib-14', 6], ['m', 'k-cadlib-14', 6],
    ['M', 'voicings-8', 6, { off: 2, title: T('Quartal voicings up the dorian from the 2nd degree', 'קולות קוורטליים במעלה הדורי מהדרגה השנייה') }],
    ['m', 'cadences-5', 6, { pick: kindIs(/^cadence-n6$/), title: T('The Neapolitan 6th: i–N6–V7–i', 'השישית הנפוליטנית: i–N6–V7–i') }],
    // canon wave 3 (B11, B16): the Neapolitan on the major rows; the rule of the octave (Fenaroli), major
    ['M', 'cadences-12', 6], ['M', 'cadences-16', 6],
    // canon wave 4: the ii–V to every degree rootless; the tritone ii–V and the backdoor to every degree in shells and
    // rootless (k-cadlib-34 / 36 / 37 / 39 / 40)
    ...w4(34, 6), ...w4(36, 6), ...w4(37, 6), ...w4(39, 6), ...w4(40, 6),
    // classical harmony gaps (owner 2026-12-19, A&S / Kostka-Payne): Building chords at Level 6, four parts from Roman numerals —
    // the leading-tone 7th to the tonic, V7/V in inversion, the secondary dominants of vi and ii
    ...cl(17, 6), ...cl(18, 6), ['M', 'cadences-19', 6],
    ['M', 'k-sharm-19', 6], ['M', 'k-sharm-20', 6],
    // canon wave 2 (coordinator 2026-12-07): oblique motion on the minor rows — the minor 6th-diminished options of the
    // borrowing levels (option = scale × 10 + voice, scale 1 = minor 6th-dim; k-sharm-19 has none); oblique motion over a
    // held bass (k-sixdim-3, major only: the level has no minor spec) after the first borrowing
    ['m', 'k-sharm-20', 6, { pick: mBorrow }], ['M', 'k-sixdim-3', 6],
    ['M', 'k-cadlib-23', 6, { pick: kindIs(/cad:ii-v-i~/) }], ['M', 'k-cadlib-24', 6, { pick: kindIs(/cad:ii-v-i~/) }], ['M', 'k-cadlib-26', 6, { pick: kindIs(/cad:ii-v-i~/) }],
    ['b', 'k-harrisline-9', 6, { jazz: true }],
    // SPEC-LH-FOUNDATIONS §4.1 H6: filled octaves (L6); SPEC-HARMONIZE §4.3: the reharm devices step (L6)
    s(68, L, 0), ['M', 'k-reharm-4', L],
    // T7: borrowing completed, the elevator, the moves
    ['M', 'k-sharm-21', 7], ['M', 'k-sharm-23', 7, { pick: notCtx }], ['b', 'k-tpair-3', 7, { jazz: true }], ['M', 'k-sharm-22', 7], ['M', 'k-sharm-24', 7, { pick: notCtx }], ['M', 'k-sharm-25', 7, { pick: notCtx }], ['M', 'k-sharm-38', 7],
    ['m', 'k-sharm-21', 7, { pick: mBorrow }], ['m', 'k-sharm-22', 7, { pick: mBorrow }], ['m', 'k-sharm-23', 7, { pick: mBorrow }], ['m', 'k-sharm-24', 7, { pick: mBorrow }], ['m', 'k-sharm-25', 7, { pick: mBorrow }], ['m', 'k-sharm-38', 7, { pick: mBorrow }],
    ['M', 'k-sharm-33', 7], ['m', 'k-sharm-40', 7], ['M', 'k-sharm-34', 7], ['M', 'k-sharm-37', 7], ['M', 'k-sharm-36', 7], ['b', 'k-sharm-41', 7],
    ['M', 'k-cadlib-18', 7], ['M', 'k-cadlib-20', 7], ['M', 'k-cadlib-21', 7],
    // canon wave 1: four-way close and two hands on the minor charts; the German augmented 6th (B12a)
    ['m', 'k-cadlib-20', 7],
    ['m', 'cadences-5', 7, { pick: kindIs(/^cadence-aug6$/), tag: 'aug6', title: T('The German augmented 6th: i–Ger+6–i6/4–V7–i', 'השישית הגרמנית המוגדלת: i–Ger+6–i6/4–V7–i') }],
    // canon wave 3 (B12a): the German 6th on the major rows, spelled with the ♯2 before I6/4
    ['M', 'cadences-13', 7],
    // canon wave 4: the four approaches to every degree in the owner's two hands (k-cadlib-32 / 35 / 38 / 41), with the
    // two-hand ii–V family (k-cadlib-20)
    ...w4(32, 7), ...w4(35, 7), ...w4(38, 7), ...w4(41, 7),
    // classical harmony gaps, Level 7: the leading-tone 7th of V, the secondary dominants of iii and IV, a phrase from Roman numerals
    ...cl(20, 7), ['M', 'cadences-21', 7], ...cl(22, 7),
    // classical harmony gaps, Level 8: the Italian and French 6ths and the common-tone diminished 7th built in four parts (Building
    // chords), then connected: a modulation by pivot chord, the chromatic bass, the diminished 7th as a pivot (Connecting chords)
    ...cl(23, 8), ...cl(24, 8), ['M', 'cadences-25', 8], ...cl(26, 8), ['M', 'cadences-27', 8], ['M', 'cadences-28', 8],
    // T8: the 8 expressions, then in context
    ['M', 'k-sharm-26', 8], ['M', 'k-sharm-39', 8], ['M', 'k-sharm-30', L], ['M', 'k-sharm-31', 8],
    ['M', 'k-sharm-23', 8, { pick: ctx, tag: 'ctx' }], ['M', 'k-sharm-24', 8, { pick: ctx, tag: 'ctx' }], ['M', 'k-sharm-25', 8, { pick: ctx, tag: 'ctx' }],
    // canon wave 2: the minor ii–V–i borrowing (k-sharm-23 bw-iivi option 1; -24 / -25 have no minor context form)
    ['m', 'k-sharm-23', 8, { pick: (sp) => kindOf(sp) === 'bw-iivi' && opt(sp) === 1, tag: 'ctx' }],
    ['m', 'k-sharm-32', 8, { pick: optIs(0) }], ['M', 'k-sharm-42', 8],
    ['M', 'k-cadlib-22', 8], ['M', 'k-reharm-8', 8],
  ]);
};

const pianoIndep = (): TopRung[] =>
  sec('independence', [
    ['M', 'k-keyx-5', 2], ['M', 'k-keyx-3', 3], ['M', 'k-keyx-1', 3], ['M', 'k-keyx-4', 3], ['M', 'k-keyx-2', 4],
    ['M', 'fingers-15', 2], ['M', 'fingers-16', 4], ['M', 'fingers-17', 5], ['M', 'fingers-18', 6],
    ['M', 'k-indep-1', 1], ['M', 'k-indep-3', 2], ['M', 'k-indep-6', 3], ['M', 'k-indep-7', L],
    ['M', 'advanced-1', 5], ['M', 'advanced-4', 6, { pick: optIs(0) }],
    ['m', 'k-keyx-6', 3], ['m', 'k-keyx-7', 3],
    ['m', 'k-indep-9', 1], ['m', 'k-indep-10', 2], ['m', 'k-indep-11', 3], ['m', 'k-indep-12', 3], ['m', 'advanced-9', 5],
    // T4 and T6 fills (the 46-day T3→T4 transition on v15)
    ['b', 'k-indep-4', 4], ['b', 'fingers-8', 4], ['b', 'k-indep-8', 6], ['b', 'fingers-10', 6],
    // T7: octaves (÷ 0.63; the chromatic octaves fold into N15), polyrhythm, crossing / leaps, velocity, register jumps
    ['b', 'advanced-3', 7, { pick: (sp) => !scaleIs('chromatic')(sp) }], ['b', 'advanced-6', 7], ['b', 'advanced-8', 7], ['b', 'fingers-13', 7], ['b', 'k-keyx-8', 7],
    // N15: the chromatic scale in octaves, hands together (nps rungs T7–T8, §1.5 row 10's exception)
    ['b', 'advanced-10', 7, { max: 8 }],
    // T8: the RH generated line over a LH walking bass, polyrhythm with moving figures
    ['b', 'k-indep-13', 8], ['b', 'advanced-11', 8],
  ]);

const pianoLines = (): TopRung[] =>
  sec(
    'line-jazz',
    [
      // the 6th-diminished scale (SPEC-HARMONY-ORDER §5.2: L4, with locked hands)
      ['b', 'harris-1', L],
      // T5: the ABCs, the first rules, the enclosure, the bebop-line ladder begins
      ['b', 'k-tpair-1', 5, { pick: tpairOver(['lydian']) }],
      ['b', 'k-modes-3', 5, { off: 7, title: T('the bebop dominant on the V, each hand, one and two octaves', 'ביבופ דומיננטי על ה־V, כל יד, אוקטבה ושתיים') }],
      ['b', 'k-harrisline-2', 5], ['b', 'k-harrisline-6', 5], ['b', 'k-harrisline-3', 5], ['b', 'k-harrisline-7', 5], ['b', 'k-harrisline-4', 5],
      ['b', 'harris-6', 5], ['b', 'k-bebop-1', 5], ['m', 'k-bebop-2', 5], ['b', 'k-bebop-3', 5],
      // T6
      ['b', 'k-tpair-2', 6, { pick: tpairOver(['ionian']) }], ['m', 'scales-31', 6, mel({ tag: 'm6dim', title: scaleT.it })], ['b', 'harris-26', 6],
      // canon wave 6: the dominant 6th-dim scales in the scale engine (each hand, together, contrary), beside harris-26
      ['b', 'scales-38', 6],
      // technique gaps 2026-12-07: the minor 6 from the 5th of the V (Harris's important minor, BARRY-HARRIS-THEORY §3–4:
      // over G7 in C, Dm6 and its minor 6th-diminished scale D E F G A B♭ B C♯) — k-sharm-28 option 4, until now only in
      // the T8 cell of the four minor 6ths; here on its own from T6, after the 6th-diminished scale (canonEdges techGaps)
      ['M', 'k-sharm-28', 6, { pick: optIs(4), tag: 'm6on5', title: T('The minor 6 from the 5th of the V: its minor 6th-diminished scale over V–I', 'המינור 6 מהקווינטה של ה־V: סולם המינור שישית־מוקטן שלו על V–I') }],
      ['b', 'k-harrisline-11', 6], ['m', 'k-harrisline-15', 6], ['b', 'k-harrisline-13', 6], ['b', 'k-harrisline-33', 6], ['b', 'k-harrisline-12', 6], ['m', 'k-harrisline-16', 6],
      ['b', 'k-harrisline-10', 6], ['b', 'k-harrisline-14', 6], ['b', 'k-bebop-4', 6], ['b', 'k-bebop-5', 6],
      // T7
      // canon wave 6: every scale form on the four Harris scales (a 3rd / 6th / 10th apart; formula, 4 octaves), each row its own
      ['M', 'scales-39', 7, { pick: notMinor }], ['m', 'scales-39', 7, { pick: isMinorSp }], ['M', 'scales-40', 7, { pick: notMinor }], ['m', 'scales-40', 7, { pick: isMinorSp }],
      ['b', 'k-harrisline-19', 7], ['b', 'k-harrisline-20', 7], ['b', 'k-harrisline-21', 7], ['b', 'k-harrisline-25', 7], ['b', 'k-harrisline-18', 7],
      ['b', 'harris-15', 7], ['b', 'harris-19', 7], ['b', 'harris-20', 7], ['b', 'k-tpair-4', 7], ['b', 'k-tpair-5', 7], ['b', 'k-bebop-6', 7], ['b', 'k-bebop-7', L],
      // T8: lines at tempo, the expressions' scales, the pivot continued, the outlines, whole forms, comping while soloing
      ['b', 'k-hlfast-1', 8], ['b', 'k-hlfast-2', 8], ['b', 'k-hlfast-3', 8], ['b', 'k-hlfast-4', 8],
      ['b', 'k-sharm-27', 8], ['b', 'k-sharm-28', 8, { pick: optIs(5, 6, 7) }],['b', 'k-sharm-29', 8], ['m', 'k-sharm-32', 8, { pick: optIs(1), tag: 'lines' }],
      ['b', 'harris-21', 8], ['b', 'harris-22', 8], ['b', 'harris-23', 8], ['b', 'harris-24', 8], ['b', 'harris-17', 8], ['b', 'harris-18', 8], ['b', 'harris-16', 8],
      // SPEC-SCALE-SWITCHING §2.1 (P4): HS1, HS2, HS3 beside harris-16 / -18 (v6 V2: T8)
      ['b', 'harris-27', L], ['b', 'harris-28', L], ['b', 'harris-29', L],
      ['b', 'k-tpair-11', 8], ['m', 'k-tpair-14', 8],
      ['b', 'k-harrisline-30', L], ['b', 'k-harrisline-35', 8], ['b', 'k-harrisline-34', 8], ['b', 'k-harrisline-28', 8],
      ['b', 'k-bebop-9', 8], ['b', 'k-bebop-11', 8],
    ],
    { jazz: true },
  );

// ───────────────────────────── guitar ─────────────────────────────

const guitarScales = (): TopRung[] =>
  sec('scales', [
    ['m', 'g-scales-1', 1, { max: 3 }],
    ['M', 'g-scales-3', 1, { max: 4 }],
    ['b', 'g-scales-12', 2, { max: 3 }],
    // §4.2 g-harm-1's row rule: every scale note by note, each scale's option opening with that scale — the major (0)
    // from T2 (nps rungs T2–T4), harmonic minor (7) and the Aeolian (5) from T4, Dorian / Mixolydian (1, 4) from T5,
    // Phrygian / Lydian (2, 3) and melodic minor (8) from T6, Locrian (6) from T7; never the Harris options 9–12
    // (line-jazz scales). The row filter puts minor options on the minor rows, the modes on the major rows. One cell.
    ['b', 'g-harm-1', 2, { max: 4, until: 8, pickAt: (sp, t) => (G_HARM1_FROM[opt(sp)] ?? 99) <= t }],
    ['b', 'g-scales-4', 3, { max: 5 }],
    ['m', 'g-scales-2', 3, { max: 5 }],
    ['b', 'g-scales-5', 4, { max: 6 }],
    ['b', 'g-scales-8', 4, { max: 6 }],
    ['M', 'g-scales-13', 4, aeol({ max: 6, pick: optIs(5), title: scaleT.pos })],
    ['m', 'g-scales-13', 4, { max: 6, pick: optIs(7), title: T('Harmonic minor: the scale in position', 'מינור הרמוני: הסולם במצב') }],
    ['b', 'g-picking-3', 5, { max: 7 }],
    ['M', 'g-scales-14', 5, view('dorian', { max: 7, pick: optIs(1), title: scaleT.pos })],
    ['M', 'g-scales-14', 5, view('mixolydian', { max: 7, pick: optIs(4), title: scaleT.pos })],
    ['M', 'g-scales-16', 5, aeol({ max: 8, title: scaleT.all })],
    ['m', 'g-scales-17', 5, { max: 8 }],
    ['b', 'g-scales-11', 5, { max: 8 }],
    ['M', 'g-scales-15', 6, view('lydian', { max: 8, pick: optIs(3), title: scaleT.pos })],
    ['M', 'g-scales-15', 6, view('phrygian', { max: 8, pick: optIs(2), title: scaleT.pos })],
    ['m', 'g-scales-15', 6, mel({ max: 8, pick: optIs(8), title: scaleT.pos })],
    ['m', 'g-scales-18', 6, mel({ max: 8, title: scaleT.all })],
    ['b', 'g-scales-9', 6, { max: 8 }],
    ['b', 'g-scales-6', 6, { max: 8 }],
    ['b', 'g-scales-10', 7, { max: 8 }],
    ['M', 'g-scales-7', 7, view('locrian', { max: 8, pick: and(kindIs(/^mode$/), optIs(6)), title: scaleT.pos })],
    ['b', 'g-scales-19', 7, { max: 8 }],
    ['b', 'g-scales-20', 7, { max: 8 }],
    ['b', 'g-scales-21', 7, { max: 8, pick: optIs(23), tag: 'dim', title: T('the diminished scale (whole-half), in position', 'הסולם המוקטן (טון-חצי), במצב') }],
    ['b', 'g-speed-1', 8],
  ]);

const guitarArps = (): TopRung[] =>
  sec('arpeggios', [
    ['M', 'g-arps-1', 2, { max: 4, pick: notMinor }],
    ['m', 'g-arps-1', 2, { max: 4, pick: isMinorSp }],
    ['b', 'g-arps-2', 3, { max: 5 }],
    ['b', 'g-arps-3', 4, { max: 6 }],
    ['b', 'g-arps-4', 4, { max: 6 }],
    ['b', 'g-arps-6', 5, { max: 8 }],
    ['b', 'g-arps-7', 7, { max: 8 }],
    ['b', 'g-arps-5', 7, { max: 8 }],
    ['b', 'g-speed-3', 8],
    ['b', 'g-speed-4', 8],
  ]);

const guitarHarmony = (): TopRung[] => {
  const h = (n: number, min: number, o: number, x: X = {}): E => [o === 7 ? 'm' : 'M', `g-harm-${n}`, min, { pick: optIs(o), ...x }];
  const cad = (n: number, min: number, minor: boolean): E => [minor ? 'm' : 'M', `g-cadlib-${n}`, min, { pick: kindIs(minor ? /^cad~m-ii-v-i~/ : /^cad~ii-v-i~/) }];
  return sec('harmony', [
    ['b', 'g-jblues-2', L], ['b', 'g-jblues-3', L], ['b', 'g-jblues-4', L],
    // AUDIT-KEY-SESSION-FLOW #5 on the guitar: the plain ii–V–I flow (root-position triads → root-position 7th grips →
    // triads and drop 2 in inversions, T4 with the grade 5 drop 2 inversions), the key session's way into the shells and
    // the cadence voicings (keyIndex cadPrereqOf gates each step on the one before)
    ['M', 'g-cadlib-11', L, { pick: kindIs(/^cad~set:iivi-triads~/) }], ['m', 'g-cadlib-11', L, { pick: kindIs(/^cad~set:iivi-m-triads~/) }],
    ['M', 'g-cadlib-12', 3, { pick: kindIs(/^cad~set:iivi-sevenths~/) }], ['m', 'g-cadlib-12', 3, { pick: kindIs(/^cad~set:iivi-m-sevenths~/) }],
    ['M', 'g-cadlib-13', 4, { pick: kindIs(/^cad~set:iivi-(triads|sevenths)~/) }], ['m', 'g-cadlib-13', 4, { pick: kindIs(/^cad~set:iivi-m-/) }],
    h(2, 3, 0, { block: 'S' }), ['M', 'g-jazz-1', L], ['b', 'g-vl-1', 3],
    h(2, 4, 7, { block: 'S' }), ['M', 'g-harm-2', 4, aeol({ pick: optIs(5), block: 'S' })],
    h(4, 4, 0, { block: 'S' }), h(4, 4, 7, { block: 'S' }), ['M', 'g-harm-4', 4, aeol({ pick: optIs(5), block: 'S' })],
    h(3, 4, 0), h(3, 4, 7), h(15, 4, 0), h(15, 4, 7),
    h(6, 5, 0, { block: 'S' }), h(6, 5, 7, { block: 'S' }), ['M', 'g-harm-6', 5, aeol({ pick: optIs(5), block: 'S' })],
    ['M', 'g-harm-6', 5, view('dorian', { pick: optIs(1), block: 'S' })], ['M', 'g-harm-6', 5, view('mixolydian', { pick: optIs(4), block: 'S' })],
    cad(1, 5, false), cad(1, 5, true), h(5, 5, 0), ['b', 'g-vl-2', 5],
    ['M', 'g-harm-6', 6, view('lydian', { pick: optIs(3), block: 'S' })], ['M', 'g-harm-6', 6, view('phrygian', { pick: optIs(2), block: 'S' })],
    ['m', 'g-harm-2', 6, mel({ pick: optIs(8), block: 'S' })], ['m', 'g-harm-4', 6, mel({ pick: optIs(8), block: 'S' })], ['m', 'g-harm-6', 6, mel({ pick: optIs(8), block: 'S' })],
    ['b', 'g-cadlib-2', 6], ['b', 'g-cadlib-3', 6], cad(4, 6, false), cad(4, 6, true), ['b', 'g-cadlib-5', 6],
    h(7, 6, 0), h(14, 6, 0), h(14, 6, 7), h(16, 6, 0), h(16, 6, 7), ['b', 'g-vl-3', 6], ['b', 'g-harrisline-8', 6, { jazz: true }],
    ['b', 'g-tpair-1', 6, { pick: tpairOver(['ionian', 'lydian']), jazz: true }], ['b', 'g-harris-2', 6, { jazz: true }],
    // T7: g-harm-9 before the borrowing rungs; borrowing finishes before the expressions
    ['M', 'g-harm-6', 7, view('locrian', { pick: optIs(6), block: 'S' })],
    ['b', 'g-cadlib-6', 7], ['b', 'g-cadlib-7', 7], ['b', 'g-cadlib-8', 7], cad(9, 7, false),
    h(8, 7, 0), ['b', 'g-harm-9', 7, { pick: (sp) => (kindOf(sp) === 'hl-d3' && opt(sp) === 0) || kindOf(sp) === 'hl-d24' }],
    // canon wave 2 (canon-gap §3 item 3): drop 2&4 on the key's major scale (g-harm-17), after drop 3 (offer/canonEdges.ts)
    h(17, 7, 0),
    ['b', 'g-harm-10', 7], ['b', 'g-harm-11', 7], ['b', 'g-harm-13', 7, { pick: notCtx }], ['b', 'g-harm-12', 7, { pick: notCtx }],
    ['b', 'g-harris-13', 7, { pick: kindIs(/^bw-(three|root)$/), jazz: true }], ['b', 'g-harris-7', 7, { jazz: true }],
    // T8: the 8 expressions / moves, then in context
    ['b', 'g-harris-11', 8, { jazz: true }], ['b', 'g-harris-12', 8, { pick: (sp) => kindOf(sp) !== 'sf-line', jazz: true }],
    ['b', 'g-harm-12', 8, { pick: ctx, tag: 'ctx' }], ['b', 'g-harm-13', 8, { pick: ctx, tag: 'ctx' }],
    ['b', 'g-harris-13', 8, { pick: (sp) => !kindIs(/^bw-(three|root)$/)(sp), tag: 'ctx', jazz: true }],
    ['b', 'g-cadlib-10', 8], ['b', 'g-tpair-5', 8, { jazz: true }],
    ['b', 'g-solojazz-1', 8, { jazz: true }], ['b', 'g-solojazz-2', 8, { jazz: true }], ['b', 'g-solojazz-3', 8, { jazz: true }],
  ]);
};

const guitarIndep = (): TopRung[] =>
  sec('independence', [
    ['b', 'g-picking-1', 1], ['b', 'g-fretting-1', 1],
    ['b', 'g-legato-1', 2], ['b', 'g-legato-2', 2], ['b', 'g-fretting-2', 2], ['b', 'g-fretting-3', 2], ['b', 'g-picking-2', 2],
    ['b', 'g-fretting-4', 3], ['b', 'g-legato-3', 3], ['b', 'g-picking-11', 3],
    ['b', 'g-picking-4', 4], ['b', 'g-legato-4', 4], ['b', 'g-fretting-6', 4],
    ['b', 'g-fretting-5', 5], ['b', 'g-picking-10', 5], ['b', 'g-legato-9', 5],
    ['b', 'g-legato-5', 6], ['b', 'g-picking-12', 6],
    ['b', 'g-legato-7', 7], ['b', 'g-legato-10', 7], ['b', 'g-picking-13', 7],
    ['b', 'g-speed-2', 8], ['b', 'g-speed-5', 8], ['b', 'g-fusion-2', 8],
  ]);

const guitarLines = (): TopRung[] =>
  sec(
    'line-jazz',
    [
      ['b', 'g-harris-1', 5], ['b', 'g-harrisline-10', 5], ['b', 'g-harrisline-3', 5], ['b', 'g-jazz-5', 5], ['b', 'g-bebop-6', 5],
      ['b', 'g-tpair-2', 6], ['b', 'g-harrisline-1', 6], ['b', 'g-harrisline-2', 6], ['b', 'g-harrisline-4', 6], ['b', 'g-harris-3', 6],
      ['b', 'g-scales-21', 7, { off: 7, pick: optIs(24), title: T('the bebop dominant on the V, in position', 'ביבופ דומיננטי על ה־V, במצב') }],
      ['b', 'g-harrisline-6', 7], ['b', 'g-tpair-3', 7], ['b', 'g-tpair-4', 7],
      ['b', 'g-harris-8', 7], ['b', 'g-harris-9', 7], ['b', 'g-harris-4', 7], ['b', 'g-harris-5', 7],
      ['b', 'g-harrisline-7', 8], ['b', 'g-tpair-6', 8], ['m', 'g-tpair-7', 8], ['b', 'g-harris-10', 8],
      ['b', 'g-hlfast-1', 8], ['b', 'g-hlfast-2', 8], ['b', 'g-hlfast-3', 8], ['b', 'g-hlfast-4', 8],
      ['b', 'g-fusion-1', 8], ['b', 'g-fusion-3', 8], ['b', 'g-fusion-4', 8], ['b', 'g-fusion-5', 8],
      ['b', 'g-harris-6', 8], ['b', 'g-harris-12', 8, { pick: (sp) => kindOf(sp) === 'sf-line', tag: 'lines' }],
    ],
    { jazz: true },
  );

// ───────────────────────────── bass ─────────────────────────────

const bassScales = (): TopRung[] =>
  sec('scales', [
    // T0 (RSL Debut): the major scale (the warm-up), the minor pentatonic; chromatic, permutations, slides
    ['M', 'b-scale-2', 0, { steps: [2, 3, 5] }],
    ['m', 'b-scale-1', 0, { steps: [2, 3, 5], pick: optIs(8) }],
    ['b', 'b-fret-1', 0], ['b', 'b-fret-2', 0], ['b', 'b-legato-1', 0],
    // T1: natural minor (the minor rows; the major row's Aeolian is a view of it), the major pentatonic
    ['m', 'b-scale-3', 1, { steps: [2, 3, 5], pick: optIs(5), title: T('Natural minor', 'מינור טבעי') }],
    ['M', 'b-scale-3', 1, aeol({ pick: optIs(5), view: true, until: 6, title: scaleT.pos })],
    ['M', 'b-scale-1', 1, { steps: [2, 3], pick: optIs(9) }],
    ['b', 'b-fret-3', 1], ['b', 'b-legato-2', 1],
    // T2 (G2–G3): the blues
    ['b', 'b-scale-3', 2, { steps: [3, 5], pick: optIs(10), tag: 'blues', title: T('The blues scale', 'סולם הבלוז') }],
    ['b', 'b-pluck-4', 2], ['b', 'b-fret-4', 2], ['b', 'b-pluck-5', 2],
    // T3 (G4, 8ths)
    ['M', 'b-scale-6', 3, { pick: optIs(1), tag: '4ths', title: T('The major scale in 4ths', 'הסולם המז׳ורי בקוורטות') }],
    ['b', 'b-fret-7', 3], ['b', 'b-pluck-6', 3], ['b', 'b-pluck-10', 3],
    // T4 (G5): harmonic minor
    ['m', 'b-scale-7', 4, { steps: [5], pick: optIs(6), title: T('Harmonic minor', 'מינור הרמוני') }],
    ['b', 'b-fret-8', 4], ['b', 'b-pluck-7', 4], ['b', 'b-pluck-11', 4], ['b', 'b-fret-6', 4],
    // T5 (G6): Dorian / Mixolydian, the five pentatonic positions; the Harris scale language begins
    ['M', 'b-scale-4', 5, view('dorian', { pick: optIs(1), title: scaleT.pos })],
    ['M', 'b-scale-4', 5, view('mixolydian', { pick: optIs(4), title: scaleT.pos })],
    ['m', 'b-scale-10', 5], ['m', 'b-scale-5', 5],
    ['b', 'b-barry-1', 5, { jazz: true, block: 'F' }], ['b', 'b-harrisline-10', 5, { jazz: true, block: 'F' }], ['b', 'b-barry-3', 5, { jazz: true, block: 'F' }],
    ['b', 'b-tpair-1', 5, { pick: tpairOver(['ionian', 'lydian']), jazz: true, block: 'F' }],
    // T6 (G7): Lydian / Phrygian, melodic minor, the major scale over two octaves; rules before devices
    ['M', 'b-scale-8', 6, view('lydian', { steps: [8], pick: optIs(3), title: scaleT.pos })],
    ['M', 'b-scale-8', 6, view('phrygian', { steps: [8], pick: optIs(2), title: scaleT.pos })],
    ['m', 'b-scale-7', 6, mel({ steps: [8], pick: optIs(7), title: scaleT.pos })],
    ['b', 'b-fret-5', 6, { steps: [8] }],
    ['b', 'b-tpair-2', 6, { pick: tpairOver(['ionian', 'lydian']), jazz: true, block: 'F' }],
    ['b', 'b-harrisline-1', 6, { jazz: true, block: 'F' }], ['b', 'b-harrisline-3', 6, { jazz: true, block: 'F' }], ['b', 'b-harrisline-4', 6, { jazz: true, block: 'F' }],
    ['b', 'b-barry-7', 6, { jazz: true, block: 'F' }], ['b', 'b-barry-8', 6, { jazz: true, block: 'F' }],
    // T7 (G8): whole-tone / diminished / altered on V, natural minor over two octaves, Locrian, the bebop dominant on V
    ['b', 'b-scale-9', 7, { steps: [8], off: 7, title: T('Whole-tone, diminished and altered on the V', 'טון שלם, מוקטן ואלטרד על ה־V') }],
    ['m', 'b-scale-12', 7, { steps: [8], pick: optIs(0), title: T('Natural minor over two octaves', 'מינור טבעי בשתי אוקטבות') }],
    ['M', 'b-scale-12', 7, aeol({ pick: optIs(0), view: true, title: scaleT.two })],
    ['b', 'b-scale-13', 7, { pick: optIs(14, 15), title: T('Locrian and the diminished scale (whole-half)', 'לוקרי והסולם המוקטן (טון-חצי)') }],
    ['b', 'b-scale-13', 7, { pick: optIs(27), off: 7, tag: 'onv', jazz: true, block: 'F', title: T('The bebop dominant on the V', 'ביבופ דומיננטי על ה־V') }],
    ['b', 'b-harrisline-2', 7, { jazz: true, block: 'F' }], ['b', 'b-harrisline-6', 7, { jazz: true, block: 'F' }], ['b', 'b-harrisline-7', 7, { jazz: true, block: 'F' }],
    ['b', 'b-barry-5', 7, { jazz: true, block: 'F' }], ['b', 'b-barry-6', 7, { jazz: true, block: 'F' }], ['b', 'b-tpair-3', 7, { jazz: true, block: 'F' }], ['b', 'b-tpair-4', 7, { jazz: true, block: 'F' }],
    // T8 (diploma, beyond RSL): the melodic- / harmonic-minor modes, two-octave harmonic / melodic, Harris lines at tempo
    ['b', 'b-scale-14', 8], ['b', 'b-scale-15', 8],
    ['m', 'b-scale-12', 8, { pick: optIs(1, 2), tag: 'hm', title: T('Harmonic and melodic minor over two octaves', 'מינור הרמוני ומלודי בשתי אוקטבות') }],
    ['m', 'b-tpair-5', 8, { jazz: true, block: 'F' }],
    ['b', 'b-hlfast-1', 8, { jazz: true, block: 'F' }], ['b', 'b-hlfast-2', 8, { jazz: true, block: 'F' }], ['b', 'b-hlfast-3', 8, { jazz: true, block: 'F' }],
  ]);

const bassArps = (): TopRung[] => [
  ...sec('arpeggios', [
    ['b', 'b-chord-2', 0], ['b', 'b-chord-3', 0],
    ['M', 'b-chord-4', 0, { steps: [2, 3], pick: notMinor }],
    ['m', 'b-chord-4', 0, { steps: [2, 3], pick: isMinorSp }],
    ['b', 'b-chord-5', 1, { steps: [2, 3], pick: optIs(1), tag: 'inv1', title: T('Triads from the 1st inversion', 'משולשים מההיפוך הראשון') }],
    ['b', 'b-chord-5', 1, { steps: [2, 3], pick: optIs(2), tag: 'inv2', title: T('Triads from the 2nd inversion', 'משולשים מההיפוך השני') }],
    ['b', 'b-chord-6', 2, { steps: [3], pick: optIs(2), tag: 'dom7', title: T('Dominant 7th arpeggio', 'ארפג׳יו ספטאקורד דומיננטי') }],
    ['b', 'b-chord-6', 4, { pick: optIs(0), tag: 'maj7', title: T('maj7 arpeggio', 'ארפג׳יו maj7') }],
    ['b', 'b-chord-6', 4, { pick: optIs(1), tag: 'm7', title: T('m7 arpeggio', 'ארפג׳יו m7') }],
    ['b', 'b-chord-7', 4, { steps: [5] }],
    ['b', 'b-chord-11', 4, { steps: [5, 8] }],
    ['b', 'b-chord-6', 5, { pick: optIs(3), tag: 'm7b5', title: T('m7♭5 arpeggio', 'ארפג׳יו m7♭5') }],
    ['b', 'b-chord-6', 5, { pick: optIs(4), tag: 'dim7', title: T('Diminished 7th arpeggio', 'ארפג׳יו ספטאקורד מוקטן') }],
    ['b', 'b-chord-12', 6, { steps: [8], pick: optIs(0), tag: 'maj9', title: T('9th arpeggio: maj9', 'ארפג׳יו נונה: maj9') }],
    ['b', 'b-chord-12', 6, { steps: [8], pick: optIs(1), tag: 'm9', title: T('9th arpeggio: m9', 'ארפג׳יו נונה: m9') }],
    ['b', 'b-chord-12', 6, { steps: [8], pick: optIs(2), tag: 'dom9', title: T('9th arpeggio: 9', 'ארפג׳יו נונה: 9') }],
    ...([[0, '7♯5'], [1, '7♭5'], [2, '7♯9'], [3, '7♭9']] as const).map(([o, n]): E => ['b', 'b-chord-13', 7, { steps: [8], pick: optIs(o), tag: `alt${o}`, title: T(`Altered arpeggio: ${n}`, `ארפג׳יו אלטרד: ${n}`) }]),
  ]),
  // bass degree sequences and chords (§1.5 row 8): never nps rungs
  ...sec('arp-nomax', [
    ['M', 'b-scale-6', 1, { pick: optIs(0), block: 'S', title: T('The major scale in diatonic 3rds', 'הסולם המז׳ורי בטרצות דיאטוניות') }],
    ['M', 'b-chord-17', 3, { pick: notMinor }],
    ['m', 'b-chord-17', 4, { pick: isMinorSp }],
    ['M', 'b-chord-15', 5, { block: 'S' }],
    ['m', 'b-chord-16', 5, { pick: optIs(5), block: 'S' }],
    ['M', 'b-chord-16', 5, aeol({ pick: optIs(5), view: true, block: 'S', title: T('diatonic 7th arpeggios through the scale', 'ארפג׳יו ספטאקורדים דיאטוניים לאורך הסולם') })],
    ['m', 'b-chord-16', 5, { pick: optIs(7), tag: 'harm', title: T('Diatonic 7th arpeggios through harmonic minor', 'ארפג׳יו ספטאקורדים דיאטוניים במינור הרמוני') }],
    ['b', 'b-chord-14', 5],
    ['M', 'b-chord-18', 6, { pick: notMinor }],
    ['m', 'b-chord-18', 6, { pick: isMinorSp }],
  ]),
];

const bassWalking = (): TopRung[] => {
  const cad = (n: number, min: number, minor: boolean): E => [minor ? 'm' : 'M', `b-cadlib-${n}`, min, { pick: kindIs(minor ? /^cad~m-ii-v-i~/ : /^cad~ii-v-i~/) }];
  return sec('walking', [
    ['b', 'b-chord-1', 0], ['b', 'b-walk-1', 0], ['b', 'b-walk-2', 0],
    ['b', 'b-chord-8', 1], ['b', 'b-walk-21', 1], ['b', 'b-walk-3', 1],
    ['b', 'b-chord-9', 2], ['b', 'b-walk-4', 2], ['b', 'b-walk-5', 2], ['b', 'b-chord-10', 2],
    ['b', 'b-walk-6', 3], ['b', 'b-walk-7', 3], ['b', 'b-walk-8', 3],
    // the walked standards are the standards ladder (b-std; the one-chorus b-walk standards are retired, owner 2026-11-11):
    // b-std-3 minor tunes, bossas and ballads (for b-walk-14: in 2, ballads, bossa), b-std-1 blues and modal tunes and
    // b-std-2 rhythm changes and ii–V tunes (for b-walk-11 / -13: a standard from its chart), b-std-5 Coltrane changes and
    // moving keys (for b-walk-18: forms, cycles, Coltrane). b-std-4 (bebop up-tempo) is a tempo tier: its tempo is the
    // T7–T8 walking sub-band (the H10 climb), as b-walk-12's is, so not a rung.
    cad(1, 4, false), cad(1, 4, true), ['b', 'b-std-3', 4, { std: true }], ['b', 'b-harrisline-8', 4, { jazz: true }],
    cad(3, 5, false), cad(3, 5, true), ['b', 'b-barry-4', 5, { jazz: true }], ['b', 'b-walk-19', 5],
    ['b', 'b-cadlib-2', 6], ['b', 'b-cadlib-4', 6], ['b', 'b-walk-10', L], ['b', 'b-barry-2', 6, { jazz: true }], ['b', 'b-walk-20', 6],
    ['b', 'b-cadlib-5', 7], ['b', 'b-cadlib-6', 7], ['b', 'b-std-1', 7, { std: true }], ['b', 'b-std-2', 7, { std: true }], ['b', 'b-walk-16', 7],
    ['b', 'b-walk-22', 8], ['b', 'b-walk-23', 8], ['b', 'b-std-5', 8, { std: true }],
  ]);
};

/** Every rung of an instrument's §4 tables (both rows), in teaching order: area by area, the tier order inside. */
export function topRungs(inst: TierInst): TopRung[] {
  const rs = writtenRungs(inst).map((r) => (r.min === PATH_LEVEL ? { ...r, min: rungLevel(r, inst) } : r));
  return ladderFor(inst)?.after?.(rs) ?? rs;
}

/** The §4 tables as written: a step a spec places carries PATH_LEVEL (tests/byKeyRungs.test.ts reads this form). */
export const writtenRungs = (inst: TierInst): TopRung[] => ladderFor(inst)?.written() ?? [];

/** The ladders as content, none by an instrument's name: a ladder serves the instrument its families belong to. `after`: a
 *  pass over the derived rungs (the piano's calibration and its speed-credit rungs, CALIBRATION-PIANO-GRADES §5, §8.2). */
interface KeyLadder {
  written: () => TopRung[];
  after?: (rs: TopRung[]) => TopRung[];
}
const LADDERS: readonly KeyLadder[] = [
  { written: () => [...pianoScales(), ...pianoHarmony(), ...pianoArps(), ...pianoIndep(), ...pianoLines(), ...pianoLink()], after: (rs) => [...calibratePiano(rs), ...pianoSpeedCredit()] },
  { written: () => [...guitarScales(), ...guitarHarmony(), ...guitarArps(), ...guitarIndep(), ...guitarLines()] },
  { written: () => [...bassScales(), ...bassArps(), ...bassWalking()] },
];
let ladderOwners: Map<string | null, KeyLadder> | null = null;
/** An instrument's key ladder, or null (nothing written for it yet: an empty key session, never another instrument's). */
const ladderFor = (inst: string): KeyLadder | null => (ladderOwners ??= new Map(LADDERS.map((l) => [familyStored(l.written()[0].fam), l]))).get(inst) ?? null;

/**
 * The one derivation (owner 2026-12-18): a rung of a step whose level a spec sets opens at that level — the step's path
 * level (`contentTier`, step 1: tierOverride.ts) — and a mode view (the Aeolian, melodic minor, a mode from the root) no
 * earlier than its row opens (LATER_MINS). The ladder's tiers are Levels 0–8: a Beyond-Level-8 step (diploma content,
 * playable, never counted) sits on the top rung.
 */
export function rungLevel(r: Pick<TopRung, 'id' | 'mode'>, inst: TierInst): number {
  const o = overrideOf(r.id);
  if (!o) throw new Error(`topLadder: ${r.id} writes PATH_LEVEL but no spec sets its level (tierOverride.ts)`);
  const t = Math.min(o.t, TOP_RUNG);
  return r.mode ? Math.max(t, LATER_MINS[inst][r.mode]) : t;
}

/**
 * CALIBRATION-PIANO-GRADES §8.2 (owner 2026-12-12: "playing faster than your level counts toward the next level"): the
 * Drills levels the speed cap lowered to their level's speed, with no nps rungs of their own, get speed-credit rungs —
 * the level's own items at the next levels' speeds (rungBpm), each its own exercise `<levelId>#r<t>` through the one
 * rungTiersOf path, as scales-18 and scales-10 have. Written on the new table (after calibratePiano). The one-octave and
 * five-finger rows (Level 0) up to Level 2, where the 2-octave hands-together scale takes over; the 2-octave rows
 * (Level 2) up to Level 5, under the 4-octave scale (scales-10, Level 6). Not key-ladder rungs (`credit`).
 */
export const PIANO_SPEED_CREDIT: Readonly<Record<string, readonly [area: LadderArea, min: number, max: number]>> = {
  'scales-1': ['scales', 0, 2],
  'scales-2': ['scales', 0, 2],
  'fingers-1': ['independence', 0, 2],
  'fingers-2': ['independence', 0, 2],
  'scales-3': ['scales', 2, 5],
  'scales-4': ['scales', 2, 5],
  'scales-6': ['scales', 2, 5],
  'scales-7': ['scales', 2, 5],
  'scales-15': ['scales', 2, 5],
  'scales-16': ['scales', 2, 5],
};
const pianoSpeedCredit = (): TopRung[] =>
  Object.entries(PIANO_SPEED_CREDIT).map(([id, [area, min, max]]) => ({ rows: 'b' as const, fam: famOf(id), id, min, max, area, block: BLOCK_OF[area], credit: true as const }));

/**
 * docs/CALIBRATION-PIANO-GRADES.md §5.2 (owner 2026-12-11: piano Level N = ABRSM Grade N): the rung moves, each to its
 * level on the grade scale (a rung never moves down: its min becomes max(min, move)). ABRSM breaks ties between boards.
 */
export const PIANO_RUNG_MOVES: Readonly<Record<string, number>> = {
  // arpeggios: dim 7th HS ABRSM G5 → from every note L6; dom 7th from every chord tone after the dom 7th (G6) → L7;
  // 4 octaves hands together (ABRSM G6) and the dom / dim 7ths over 4 octaves → L6; contrary dom / dim (Trinity G7) → L7;
  // alternate-note four-note chords (RCM L10) → L8
  'arpeggios-11': 6, 'arpeggios-10': 7, 'arpeggios-6': 6, 'arpeggios-16': 6, 'arpeggios-15': 7, 'arpeggios-17': 8,
  // scales in octaves (RCM L9) → L8; broken octaves (the octave span) → L5
  'advanced-1': 8, 'advanced-9': 8, 'k-keyx-1': 5, 'k-keyx-6': 5,
  // 7th chords on every degree (RCM L5, Trinity G6) → L4; rootless (the SM anchor k-cadlib-6, L4) and the shells on every
  // degree beside it → L4
  'k-sharm-11': 4, 'k-sharm-12': 4, 'k-sharm-57': 4, 'k-sharm-58': 4,
  // the cadential 6/4, plagal and deceptive (keyboard-harmony tradition ≈ G5; RCM L9 for the 6/4) → L4; the minor
  // perfect cadence in all 12 keys → L2 (L0 keeps C, G, F major)
  'cadences-2': 4, 'cadences-6': 4, 'cadences-7': 4, 'cadences-3': 2,
  // rhythm changes (ABRSM Jazz Performance G7–8) → L7; the blues (k-bebop-4) stays at L6
  'k-bebop-5': 7,
};
/** §5.2: scales with the hands a 3rd apart → L7 (ABRSM G7), a 6th / 10th apart → L8 (ABRSM G8, RCM L10). */
export const APART_MOVES: Readonly<Record<string, true>> = { 'scales-8': true, 'scales-13': true, 'scales-35': true, 'scales-39': true, 'scales-14': true };
const motionOf = (sp: Spec) => (sp as { motion?: string }).motion;

/**
 * The calibration pass over the piano rungs (CALIBRATION-PIANO-GRADES §5.1–§5.2):
 *  • an nps span's top keeps its speed on the new table: `max` ≥ 3 moves one level up (old T3 … T7 speed = L4 … L8),
 *    capped at L8 (the old T8 diploma speed is beyond Level 8: the speed stage at L8 only);
 *  • PIANO_RUNG_MOVES and the a-3rd / a-6th-apart split, each at its grade.
 */
function calibratePiano(rs: TopRung[]): TopRung[] {
  const out: TopRung[] = [];
  for (const r0 of rs) {
    const max0 = r0.max !== undefined && r0.max >= 3 ? Math.min(8, r0.max + 1) : r0.max;
    // a step placed by a spec keeps its derived level (rungLevel); the calibration moves only the written rungs
    const mv = overrideOf(r0.id) ? undefined : PIANO_RUNG_MOVES[r0.id];
    const r: TopRung = { ...r0, min: mv !== undefined ? Math.max(r0.min, mv) : r0.min, ...(max0 !== undefined ? { max: max0 } : {}) };
    if (r.max !== undefined) r.max = Math.max(r.max, r.min);
    if (r.until !== undefined && r.until < r.min) r.until = r.min;
    if (APART_MOVES[r.id]) {
      const p0 = r.pick ?? (() => true);
      const third = (sp: Spec) => p0(sp) && motionOf(sp) === 'third';
      const wide = (sp: Spec) => p0(sp) && (motionOf(sp) === 'sixth' || motionOf(sp) === 'tenth');
      const at = (min: number) => ({ min: Math.max(r.min, min), ...(r.max !== undefined ? { max: Math.max(r.max, min) } : {}) });
      out.push({ ...r, ...at(7), pick: third });
      out.push({ ...r, ...at(8), pick: wide });
      // the level's other forms (scales-14 only: 3 octaves, major and harmonic minor) keep the rung's own level
      if (r.id === 'scales-14') out.push({ ...r, pick: (sp: Spec) => p0(sp) && !['third', 'sixth', 'tenth'].includes(String(motionOf(sp))) });
      continue;
    }
    out.push(r);
  }
  return out;
}

/**
 * The later rungs' mins per instrument (§7; registry `keySession.modesFrom`): piano unchanged (Aeolian T1, melodic and modes T4, Phrygian / Locrian T5);
 * guitar and bass by their syllabi — Dorian / Mixolydian G6 → T5, Lydian / Phrygian / melodic minor G7 → T6, Locrian
 * G8 → T7; the guitar Aeolian T4 (ABRSM G5); the bass major-row Aeolian is a view of the minor row's natural minor (T1).
 */
export const LATER_MINS = mapInstruments('inLadderInst', (p): Record<TopMode, number> => p.keySession!.modesFrom);

/** The open limit of a rung: `until`, else the top of its nps span, else none. */
export const openUntil = (r: Pick<TopRung, 'until' | 'max' | 'steps'>): number | undefined => r.until ?? r.max ?? (r.steps?.length ? Math.max(...r.steps) : undefined);
/** The tiers a rung counts at (one exercise each): its home tier, then its nps rungs (`max` span or bass `steps`). */
export const rungTiers = (r: Pick<TopRung, 'min' | 'max' | 'steps'>): number[] => (r.steps ? [r.min, ...r.steps.filter((t) => t > r.min)] : r.max !== undefined ? Array.from({ length: r.max - r.min + 1 }, (_, i) => r.min + i) : [r.min]);
