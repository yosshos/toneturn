// The expression and time axes of the one variation engine (SPEC-VARIATIONS v2 §2–§3, §8.1; SPEC-VARIATION-LOAD §2;
// owner 2026-12-14): every axis is ONE dimension with discrete values (loudness level and its shape, accent pattern,
// balance, length and its shape, pedal, swing, click density, the slow tempo). A variation take is a COMBINATION of
// values, one per axis, at most one per slot (§3.1), drawn by the one selector (variation.ts) under the load budget
// (load.ts). This file is the one table: the values, the level each opens at (read against the learner's working level
// in the sub-area the axis credits, VL §2), the slot and pair rules (`fits`), the minimum lengths, the transform that
// writes the note fields the staff and the graders already read (`withExpr`), the item ids and the one-line label.
// Pure.

import type { Drill, Dyn, ExpNote } from './types';
import type { T2 } from './coachPhrases';
import type { PianoSubId } from '../subAreas';
import { figureCell, hasTripletOnsets } from './crossRhythm';
import { hairNotation } from '../perfMarks';
import { axesShare, subAxisFrom, type MatrixAxis } from './pairMatrix';
import { TF, tfOffered } from './placement';
import { takeSig } from '../registry/exerciseSig';

// ───────────────────────────── owner defaults (pending answers; each one place, easy to flip) ─────────────────────────────

/**
 * The defaults applied while an owner answer is pending (owner 2026-12-14: "use the defaults, keep each easy to flip").
 * - VAR Q2: a whole-line crescendo / diminuendo / hairpin opens at L2 with one hand, at L7 with hands together.
 * - VAR Q3: click thinning joins the engine as the `click` axis (its earned ladder is the axis's own progression).
 * - VAR Q4: accents stay inside Touch · dynamics (no new sub-area, no By topic group).
 * - VL Q3: the axis count follows the WEAKEST credited area of the take (load.ts kCap).
 * - VL Q4: a new combination starts at 35–75 % of the plain tempo, never above it (load.ts comboStart).
 */
export const OWNER_DEFAULTS = {
  wholeLine: { oneHand: 2, together: 7 },
  clickJoins: true,
  accentSub: 'dynamics' as PianoSubId,
  kBy: 'weakest' as 'weakest' | 'strongest',
  startBand: [0.35, 0.75] as const,
} as const;

// ───────────────────────────── the table ─────────────────────────────

export type ExprAxis = 'loud' | 'loud-shape' | 'accent' | 'balance' | 'artic' | 'artic-shape' | 'pedal' | 'swing' | 'click' | 'place' | 'slow';
export type ExprSlot = 'loudness' | 'emphasis' | 'length' | 'pedal' | 'time';
/** One axis value of a take. `from`: a shape's start level (a start level with its shape is ONE axis, VAR §3.2). */
export interface ExprValue {
  axis: ExprAxis;
  value: string;
  from?: Dyn;
  /** The learner's level the value is served at (the hairpin span reads it, HAIRPIN_SPAN); not part of the id. */
  lv?: number;
}
export type ExprCombo = ExprValue[];

export const EXPR_AXES: readonly ExprAxis[] = ['loud', 'loud-shape', 'accent', 'balance', 'artic', 'artic-shape', 'pedal', 'swing', 'click', 'place', 'slow'];
/** Per axis: its slot, the sub-area it opens by and credits (VAR §5.3 / VL §2), its id short form, whether it is a
 *  gradient, whether a pulse-free first take is possible (VL §5.1) and whether the microphone measures it (VAR §11). */
export const AXIS_INFO: Readonly<Record<ExprAxis, { slot: ExprSlot; sub: PianoSubId; short: string; gradient: boolean; pulseFree: boolean; mic: boolean }>> = {
  loud: { slot: 'loudness', sub: 'dynamics', short: 'loud', gradient: false, pulseFree: true, mic: false },
  'loud-shape': { slot: 'loudness', sub: 'dynamics', short: 'lshape', gradient: true, pulseFree: true, mic: true },
  accent: { slot: 'emphasis', sub: OWNER_DEFAULTS.accentSub, short: 'acc', gradient: false, pulseFree: true, mic: false },
  balance: { slot: 'emphasis', sub: 'balance', short: 'bal', gradient: false, pulseFree: true, mic: false },
  artic: { slot: 'length', sub: 'articulation', short: 'artic', gradient: false, pulseFree: true, mic: true },
  'artic-shape': { slot: 'length', sub: 'articulation', short: 'ashape', gradient: true, pulseFree: true, mic: false },
  pedal: { slot: 'pedal', sub: 'pedal', short: 'ped', gradient: false, pulseFree: true, mic: false },
  swing: { slot: 'time', sub: 'subdivision', short: 'swing', gradient: false, pulseFree: false, mic: true },
  click: { slot: 'time', sub: 'pulse', short: 'click', gradient: false, pulseFree: false, mic: true },
  // time feel (owner 2026-12-14: a general axis, not improvisation-only): MIDI only, against the learner's own beat
  place: { slot: 'time', sub: 'pulse', short: 'place', gradient: false, pulseFree: false, mic: false },
  slow: { slot: 'time', sub: 'pulse', short: 'slow', gradient: false, pulseFree: false, mic: true },
};

/** What the material is, as the openings and the validity rules read it (VAR §7, VL §2 "scope reads the material"). */
export interface ExprMaterial {
  /** One note at a time per hand (≤ 2 notes on an onset). */
  line: boolean;
  /** Notes per hand (the busier hand). */
  perHand: number;
  hands: 'R' | 'L' | 'RL';
  /** keyFacet role (scale, arpeggio, pattern = a five-finger figure, …), when known. */
  role?: string;
  /** Beats in the drill and bars (4/4 when unknown). */
  beats: number;
  bars: number;
  /** The figure's own group length (crossRhythm figureCell): 1 = no inner grouping. */
  cell: number;
  triplets: boolean;
  /** On-beat + off-beat 8th pairs in one hand on ≥ 3 beats, not swung already (VAR §2.8). */
  eighthPairs: boolean;
  /** Constant 4/4, no click mode of its own, no tempo map, no groups, not untimed (coach thinnable). */
  thinnable: boolean;
  /** Two or more notes struck together in one hand (a chord): for `top`. */
  chords: boolean;
  /** The drill writes its own dynamics or articulation (a score mark wins, VAR §7 rule 2). */
  ownMarks: boolean;
}

const onsetSizesByHand = (d: Drill): number[] => {
  const m = new Map<string, number>();
  for (const n of d.notes) m.set(`${n.hand}|${Math.round(n.beat * 1e4)}`, (m.get(`${n.hand}|${Math.round(n.beat * 1e4)}`) ?? 0) + 1);
  return [...m.values()];
};

/** The material of a drill (pure; `role` from keyFacet when the caller has it). */
export function materialOf(d: Drill, role?: string): ExprMaterial {
  const sizes = onsetSizesByHand(d);
  const hs = (['R', 'L'] as const).filter((h) => d.notes.some((n) => n.hand === h));
  const perHand = Math.max(0, ...hs.map((h) => new Set(d.notes.filter((n) => n.hand === h).map((n) => Math.round(n.beat * 1e4))).size));
  const meter = d.meter || 4;
  const beats = d.notes.length ? Math.max(...d.notes.map((n) => n.beat + (n.dur ?? 0))) : 0;
  const fr = d.notes.map((n) => Math.round((n.beat % 1) * 1000) / 1000);
  const pairBeats = new Set<number>();
  for (const h of hs) {
    const on = new Set(d.notes.filter((n) => n.hand === h && Math.abs(n.beat % 1) < 1e-6).map((n) => Math.round(n.beat)));
    for (const n of d.notes) if (n.hand === h && Math.abs((n.beat % 1) - 0.5) < 1e-6 && on.has(Math.floor(n.beat))) pairBeats.add(Math.floor(n.beat));
  }
  const eighthPairs = !d.spec.swing && d.swingRatio === undefined && fr.every((f) => f === 0 || f === 0.5) && pairBeats.size >= 3 && (d.spec.perBeat ?? 2) === 2;
  return {
    line: sizes.every((c) => c <= 2),
    perHand,
    hands: hs.length === 2 ? 'RL' : (hs[0] ?? 'R'),
    ...(role ? { role } : {}),
    beats,
    bars: Math.max(1, Math.ceil(beats / meter - 1e-6)),
    cell: figureCell(d),
    triplets: hasTripletOnsets(d),
    eighthPairs,
    thinnable: clickThinnable(d),
    chords: sizes.some((c) => c >= 2) && !sizes.every((c) => c <= 1),
    ownMarks: !!d.spec.dynamics || !!d.goal.dynamics || !!d.goal.articulation || !!d.goal.marks || d.notes.some((n) => n.dynMark || n.hair || n.stac || n.accent || n.sub),
  };
}

/** VAR §2.2 / §2.5: a gradient segment holds ≥ 6 notes and ≥ 2 beats per direction; an articulation gradient ≥ 9 notes
 *  (three thirds of ≥ 3); two gradients in one take only with ≥ 16 notes per direction (§3.2). Guesses. */
export const MIN_LEN = { seg: 6, segBeats: 2, artShape: 9, twoGradients: 16, accentEach: 3 } as const;

/**
 * THE hairpin span (owner 2026-12-14: half a bar is too short, 16 bars too long; sourced table:
 * docs/RESEARCH-HAIRPIN-SPAN-2026-12-14.md §1). A requested crescendo / diminuendo meets EVERY minimum (bars, notes,
 * seconds) and stays under the FIRST cap reached (bars or seconds). Up to `hairMaxBars` it is drawn as a hairpin; longer
 * (or across a line break) as the words "cresc. - - -" up to `wordsMaxBars` (none at L0–1); above 6 bars "cresc. poco a
 * poco" (L7–8 only) — perfMarks.ts hairNotation is the one notation rule. On scales and arpeggios one direction of the
 * run is one hairpin (cresc. up, dim. down). Piece passages keep the composer's span (up to 12 bars at L7–8, never
 * generated here).
 * The seconds limits (minSec, hairMaxSec, wordsMaxSec) are [I] (the research's inference from exam tempi and the
 * library corpus; Susini et al. 2002 on loudness tracking), calibrated in shadow.
 */
export interface HairpinSpanRow {
  from: number;
  minBars: number;
  minNotes: number;
  /** [I] */
  minSec: number;
  hairMaxBars: number;
  /** [I] */
  hairMaxSec: number;
  /** null: the words are not used at these levels. */
  wordsMaxBars: number | null;
  /** [I] */
  wordsMaxSec: number | null;
}
export const HAIRPIN_SPAN: readonly HairpinSpanRow[] = [
  { from: 0, minBars: 1, minNotes: 5, minSec: 2, hairMaxBars: 2, hairMaxSec: 8, wordsMaxBars: null, wordsMaxSec: null },
  { from: 2, minBars: 1, minNotes: 6, minSec: 2, hairMaxBars: 3, hairMaxSec: 10, wordsMaxBars: 4, wordsMaxSec: 12 },
  { from: 5, minBars: 1, minNotes: 6, minSec: 2, hairMaxBars: 4, hairMaxSec: 12, wordsMaxBars: 6, wordsMaxSec: 16 },
  { from: 7, minBars: 1, minNotes: 6, minSec: 2, hairMaxBars: 4, hairMaxSec: 12, wordsMaxBars: 8, wordsMaxSec: 24 },
];
/** The span row of a level, with the caps a generated span may use (the words' when the level has them). */
export function hairpinSpan(level: number): HairpinSpanRow & { maxBars: number; maxSec: number } {
  let row = HAIRPIN_SPAN[0];
  for (const r of HAIRPIN_SPAN) if (level >= r.from) row = r;
  return { ...row, maxBars: row.wordsMaxBars ?? row.hairMaxBars, maxSec: row.wordsMaxSec ?? row.hairMaxSec };
}

/** The click values in ladder order (coach.ts THIN_EVERY earns the next one); jazz order 24 before 13 (coach.ts). */
/**
 * THE click axis (VAR Q3, owner-final: click thinning joined the expression table). Its values, the ladder they are
 * earned in (the coach climbs it per item: coach.ts THIN_EVERY clean takes a level), the transform, and its words — one
 * place; the coaches only keep the climb.
 */
export type ThinClick = 'all' | '13' | '24' | 'one' | 'gap' | 'bar2' | 'bar4';
export const CLICK_LADDER: readonly ThinClick[] = ['all', '13', '24', 'one', 'gap', 'bar2', 'bar4'];
/** Jazz focus: 2 and 4 before 1 and 3. */
export const CLICK_LADDER_JAZZ: readonly ThinClick[] = ['all', '24', '13', 'one', 'gap', 'bar2', 'bar4'];
/**
 * The learner's Pulse level each click value opens at (SPEC-TIME-DEPTH §2.1, LBC §4.5): the click on 1 every 2 bars at
 * Level 7, every 4 bars at Level 8. The values the ladder had before stay earned at any level (VAR §2.8), so their
 * opening is 0. The one table the ladder (`clickLadder`), the axis rows and the steps read.
 */
export const CLICK_OPEN: Readonly<Record<ThinClick, number>> = { all: 0, '13': 0, '24': 0, one: 0, gap: 0, bar2: 7, bar4: 8 };
/** The sparse clicks (a bar or more with no click) are offered only at ♩72 or faster (SPEC-TIME-DEPTH §2.1 L6: `gap`
 *  at ♩72 or faster; VL §9.5 keeps them away from slow tempi; `bar2` / `bar4` are sparser still). */
export const SPARSE_CLICK_FLOOR_BPM = 72;
export const SPARSE_CLICKS: ReadonlySet<ThinClick> = new Set<ThinClick>(['gap', 'bar2', 'bar4']);
/** `bar2` / `bar4` in drill terms: the click on 1 only, in one bar of every 2 / 4 (timeline.ts clickPlan reads it). */
const CLICK_BARS: Readonly<Partial<Record<ThinClick, [number, number]>>> = { gap: [1, 1], bar2: [1, 1], bar4: [1, 3] };
const ladders = new Map<string, readonly ThinClick[]>();
/** The click ladder of a coach run: the jazz order when jazz leads, and only the values open at the learner's Pulse
 *  level (`pulse`; unknown: the values open at any level). */
export const clickLadder = (t?: { jazz?: boolean; pulse?: number } | null): readonly ThinClick[] => {
  const base = t?.jazz ? CLICK_LADDER_JAZZ : CLICK_LADDER;
  const w = Math.max(0, Math.min(8, Math.floor(t?.pulse ?? 0)));
  const key = `${t?.jazz ? 'j' : 'c'}${w}`;
  let lad = ladders.get(key);
  if (!lad) ladders.set(key, (lad = base.filter((k) => CLICK_OPEN[k] <= w)));
  return lad;
};
/** A drill the click can thin on: 4/4 on a constant grid, with no click mode of its own, not free time. */
export const clickThinnable = (d: Drill): boolean => !d.rubatoOnly && !d.untimed && (!d.click || d.click === 'all') && d.meter === 4 && !d.meters?.length && !d.tempoMap?.length && !d.groups;
/** The click axis's transform on the item itself (the climb keeps the item's id; a combination adds its suffix). */
export function withClick(d: Drill, k: ThinClick): Drill {
  if (k === 'all') return d;
  const gap = CLICK_BARS[k];
  return { ...d, click: k === 'bar2' || k === 'bar4' ? 'one' : k, ...(gap ? { gap: [...gap] as [number, number] } : {}) };
}
const CLICK_SAY: Record<ThinClick, T2> = {
  all: { he: 'הקליק על כל פעמה', en: 'the click on every beat' },
  '13': { he: 'הקליק רק על 1 ו־3', en: 'the click only on 1 and 3' },
  '24': { he: 'הקליק רק על 2 ו־4', en: 'the click only on 2 and 4' },
  one: { he: 'הקליק רק על 1', en: 'the click only on 1' },
  gap: { he: 'תיבה עם קליק ותיבה בלי', en: 'a bar with the click, a bar without' },
  bar2: { he: 'הקליק רק על 1, כל 2 תיבות', en: 'the click only on 1, every 2 bars' },
  bar4: { he: 'הקליק רק על 1, כל 4 תיבות', en: 'the click only on 1, every 4 bars' },
};
/** The coach's spoken click line. */
export const clickSay = (k: ThinClick): T2 => CLICK_SAY[k];
/** The click as a tempo line's tail says it (WK-03, one short line): "♩83, click on 1 and 3." */
export const CLICK_SHORT: Record<ThinClick, T2> = {
  all: { he: 'קליק מלא', en: 'full click' },
  '13': { he: 'קליק על 1 ו־3', en: 'click on 1 and 3' },
  '24': { he: 'קליק על 2 ו־4', en: 'click on 2 and 4' },
  one: { he: 'קליק על 1', en: 'click on 1' },
  gap: { he: 'תיבה עם קליק, תיבה בלי', en: 'a bar with click, a bar without' },
  bar2: { he: 'קליק על 1 כל 2 תיבות', en: 'click on 1 every 2 bars' },
  bar4: { he: 'קליק על 1 כל 4 תיבות', en: 'click on 1 every 4 bars' },
};

/** One value row: `open(mat)` = the level it opens at on this material (VAR §2.10), null = the material refuses it.
 *  `built`: the transform writes it and a grader measures it; an unbuilt row is listed with its reason, never offered. */
interface Row {
  axis: ExprAxis;
  value: string;
  open: (m: ExprMaterial) => number | null;
  built: boolean;
  held?: string;
  name: T2;
}
const lineOk = (m: ExprMaterial) => m.line && m.perHand >= 4;
/** [I] The level a cross-accent / cross-rhythm opens at (every 4th against a group of 3, every 3rd against 2s or 4s).
 *  Owner 2026-12-14: the earlier audit stands (AUDIT-KEY-SESSION-FLOW #4: no cross-rhythm below T7) until a verified
 *  source says otherwise; SPEC-VARIATIONS v2 §2.3 / §2.10's L4 is amended (the spec's amendment note). */
export const CROSS_ACCENT_FROM = 7;
const shapeLen = (m: ExprMaterial, k = 1) => m.perHand >= HAIRPIN_SPAN[0].minNotes * k && m.bars >= HAIRPIN_SPAN[0].minBars * k;
/** VAR Q2 (OWNER_DEFAULTS.wholeLine): over 1–2 bars L1; over a whole line L2 with one hand, L7 with hands together. */
const shapeOpen = (m: ExprMaterial, k = 1): number | null => (!shapeLen(m, k) ? null : m.bars <= 2 && k === 1 ? 1 : m.hands === 'RL' ? OWNER_DEFAULTS.wholeLine.together : OWNER_DEFAULTS.wholeLine.oneHand);
const R = (axis: ExprAxis, value: string, open: Row['open'], en: string, he: string, o: Partial<Row> = {}): Row => ({ axis, value, open, built: true, name: { en, he }, ...o });
const NO_MARK = 'held: its staff mark (wedge / poco a poco text) is not drawn yet';

export const EXPR_ROWS: readonly Row[] = [
  // loudness level (VAR §2.1)
  R('loud', 'p', (m) => (m.perHand >= 4 ? 0 : null), 'p', 'p'),
  R('loud', 'f', (m) => (m.perHand >= 4 ? 0 : null), 'f', 'f'),
  R('loud', 'mp', (m) => (m.perHand >= 4 ? 1 : null), 'mp', 'mp'),
  R('loud', 'mf', (m) => (m.perHand >= 4 ? 1 : null), 'mf', 'mf'),
  R('loud', 'pp', (m) => (m.perHand >= 4 ? 2 : null), 'pp', 'pp'),
  R('loud', 'ff', (m) => (m.perHand >= 4 ? 5 : null), 'ff', 'ff'),
  // loudness shape (VAR §2.2)
  R('loud-shape', 'cresc', (m) => (m.line ? shapeOpen(m) : null), 'crescendo', 'קרשנדו'),
  R('loud-shape', 'dim', (m) => (m.line ? shapeOpen(m) : null), 'diminuendo', 'דימינואנדו'),
  R('loud-shape', 'hairpin', (m) => (m.line && shapeLen(m, 2) ? (m.hands === 'RL' ? OWNER_DEFAULTS.wholeLine.together : OWNER_DEFAULTS.wholeLine.oneHand) : null), 'louder, then softer', 'מתחזק ואז נחלש'),
  R('loud-shape', 'terraced', (m) => (m.line && m.bars >= 2 && m.perHand >= 8 ? 2 : null), 'echo', 'הד'),
  R('loud-shape', 'arch', () => null, 'phrase arch', 'קשת משפט', { built: false, held: 'held: archOf (per-phrase fit) not built yet' }),
  // accent pattern (VAR §2.3); every-4 against a group of 3 is a cross-accent (L4); a pattern on the figure's own
  // stress is the plain group-first (dedupe)
  R('accent', 'beat-1', (m) => (lineOk(m) && m.beats >= 3 * 4 ? 0 : null), 'accent on beat 1', 'הטעמה על פעמה 1'),
  R('accent', 'every-2', (m) => (lineOk(m) && m.cell !== 2 ? 1 : null), 'accent every 2nd', 'הטעמה כל 2'),
  R('accent', 'every-4', (m) => (!lineOk(m) || m.cell === 4 ? null : m.cell === 3 || m.triplets ? CROSS_ACCENT_FROM : 1), 'accent every 4th', 'הטעמה כל 4'),
  R('accent', 'beats-13', (m) => (lineOk(m) && m.beats >= 8 ? 1 : null), 'accents on 1 and 3', 'הטעמות על 1 ו־3'),
  R('accent', 'beats-24', (m) => (lineOk(m) && m.beats >= 8 ? 2 : null), 'accents on 2 and 4', 'הטעמות על 2 ו־4'),
  R('accent', 'group-first', (m) => (lineOk(m) && m.cell >= 2 ? 2 : null), 'accent the first of each group', 'הטעמה על הראשון בכל קבוצה'),
  R('accent', 'every-3', (m) => (lineOk(m) && m.cell !== 3 && !m.triplets ? CROSS_ACCENT_FROM : null), 'accent every 3rd (against the beat)', 'הטעמה כל 3 (נגד הפעמה)'),
  R('accent', 'offbeats', (m) => (lineOk(m) && m.eighthPairs ? 3 : null), 'accents off the beat', 'הטעמות בין הפעמות'),
  R('accent', 'sfz', () => null, 'sforzando', 'ספורצנדו', { built: false, held: 'held: per-phrase sf placement not built yet' }),
  // balance (VAR §2.6)
  R('balance', 'rh-over', (m) => (m.hands === 'RL' ? 1 : null), 'right hand louder', 'יד ימין חזקה יותר'),
  R('balance', 'lh-over', (m) => (m.hands === 'RL' ? 3 : null), 'left hand louder', 'יד שמאל חזקה יותר'),
  R('balance', 'top', (m) => (m.chords ? 3 : null), 'top note louder', 'הצליל העליון חזק יותר'),
  // length (VAR §2.4): staccato on five-finger figures L0, on scales and arpeggios one hand L4, hands together L6
  R('artic', 'staccato', (m) => (!lineOk(m) ? null : m.role === 'pattern' ? 0 : m.hands === 'RL' ? 6 : 4), 'staccato', 'סטקטו'),
  R('artic', 'portato', (m) => (lineOk(m) ? 5 : null), 'portato', 'פורטטו'),
  R('artic', 'split', (m) => (lineOk(m) && m.hands === 'RL' ? 4 : null), 'one hand legato, the other staccato', 'יד אחת לגטו, השנייה סטקטו'),
  R('artic', 'staccatissimo', () => null, 'staccatissimo', 'סטקטיסימו', { built: false, held: NO_MARK }),
  R('artic-shape', 'to-stac', () => null, 'poco a poco staccato', 'סטקטו בהדרגה', { built: false, held: NO_MARK }),
  R('artic-shape', 'to-legato', () => null, 'poco a poco legato', 'לגטו בהדרגה', { built: false, held: NO_MARK }),
  // pedal (VAR §2.7): needs harmony changes and a device that sent CC64
  R('pedal', 'legato', () => null, 'pedal with each chord', 'פדל עם כל אקורד', { built: false, held: 'held: pedal marks at the harmony changes and the device pedal flag not built yet' }),
  // time (VAR §2.8): swing bands (long-note share), the click values, the slow interval
  R('swing', 'triplet', (m) => (m.eighthPairs ? 1 : null), 'swing', 'סווינג'),
  R('swing', 'light', (m) => (m.eighthPairs ? 3 : null), 'light swing', 'סווינג קל'),
  R('swing', 'heavy', (m) => (m.eighthPairs ? 5 : null), 'heavy swing', 'סווינג כבד'),
  R('click', '13', (m) => (m.thinnable ? 0 : null), 'click on 1 and 3', 'קליק על 1 ו־3'),
  R('click', '24', (m) => (m.thinnable ? 0 : null), 'click on 2 and 4', 'קליק על 2 ו־4'),
  R('click', 'one', (m) => (m.thinnable ? 0 : null), 'click on 1', 'קליק על 1'),
  R('click', 'gap', (m) => (m.thinnable ? CLICK_OPEN.gap : null), 'a bar with click, a bar without', 'תיבה עם קליק, תיבה בלי'),
  R('click', 'bar2', (m) => (m.thinnable ? CLICK_OPEN.bar2 : null), CLICK_SHORT.bar2.en, CLICK_SHORT.bar2.he),
  R('click', 'bar4', (m) => (m.thinnable ? CLICK_OPEN.bar4 : null), CLICK_SHORT.bar4.en, CLICK_SHORT.bar4.he),
  // time feel (VS §10, owner 2026-12-14): from L4 on any material with enough notes on the beat to read a placement
  R('place', 'behind', (m) => (m.beats >= TF.MIN_TAKE ? 4 : null), 'behind the beat', 'מאחורי הפעמה'),
  R('place', 'ahead', (m) => (m.beats >= TF.MIN_TAKE ? 4 : null), 'ahead of the beat', 'לפני הפעמה'),
  R('place', 'centre', (m) => (m.beats >= TF.MIN_TAKE ? 4 : null), 'right on your beat', 'בדיוק על הפעמה שלכם'),
];

const rowOf = (v: ExprValue): Row | undefined => EXPR_ROWS.find((r) => r.axis === v.axis && r.value === v.value);
/** The level a value opens at on this material (null: refused by the material or not built). */
export function exprOpen(v: ExprValue, m: ExprMaterial): number | null {
  if (v.axis === 'slow') return null;
  const r = rowOf(v);
  if (!r || !r.built || m.ownMarks) return null;
  return r.open(m);
}

/** Swing bands (VAR §2.8): the long note's share of the beat per value (± 0.05 by touch.ts swingBand's ratio form);
 *  heavy only up to ♩120, triplet up to ♩160, never under ♩60 (owner, LBC Q4: VAR §2.8, VL §18) or above ♩260.
 *  Targets are guesses. */
export const SWING_FLOOR_BPM = 60;
export const SWING_RATIO: Readonly<Record<string, number>> = { light: 0.6, triplet: 0.67, heavy: 0.72 };
export const SWING_BPM: Readonly<Record<string, [number, number]>> = { light: [SWING_FLOOR_BPM, 260], triplet: [SWING_FLOOR_BPM, 160], heavy: [SWING_FLOOR_BPM, 120] };

/** VAR §3.1: the slot a value fills. */
export const slotOf = (v: ExprValue): ExprSlot => AXIS_INFO[v.axis].slot;
export const isGradient = (v: ExprValue): boolean => AXIS_INFO[v.axis].gradient && v.value !== 'steady';
const BEAT_ACCENTS = new Set(['beat-1', 'beats-13', 'beats-24', 'beat-4', 'offbeats', 'every-3', 'every-4', '332', 'every-5']);

/** The click's longest gap between two clicks, in beats (VL §18.6 click × slow: ≤ 3 s between clicks). */
const CLICK_GAP_BEATS: Readonly<Record<string, number>> = { all: 1, '13': 2, '24': 2, one: 4, gap: 8, bar2: 8, bar4: 16 };
/** The swing accents of the matrix's accent × swing cell: natural on the off-beats and 2 & 4; the two-layer ones from L5. */
const SWING_ACCENTS = new Set(['offbeats', 'beats-24']);
const SWING_ACCENTS_L5 = new Set(['every-3', '332', 'every-5']);
/**
 * The ◇ ("only") cells of the pair table between two expression axes (SPEC-VARIATION-LOAD §18.6), as predicates on the
 * two values — the matrix says which pairs are ◇, these say the condition. Keyed by the sorted axis pair; a ◇ cell with
 * no predicate here refuses (pairMatrix axesShare), and tests/pairMatrix.test.ts fails when an expression ◇ cell has none.
 */
export const PAIR_ONLY: Readonly<Record<string, (x: Record<string, ExprValue>, W: number, m?: ExprMaterial) => boolean>> = {
  // one axis: a start level that comes with a shape (the shape's `from`), never two separate values
  'loud|loud-shape': () => false,
  // not with half pedal (a half change under an accent clouds it)
  'accent|pedal': (x) => x.pedal.value !== 'half',
  // off-beats and 2 & 4 natural; every-3 / 3-3-2 / every-5 (two rhythmic layers) from L5
  'accent|swing': (x, W) => SWING_ACCENTS.has(x.accent.value) || (SWING_ACCENTS_L5.has(x.accent.value) && W >= 5),
  // dry only: every pedal-down value hides the note-off
  'artic|pedal': (x) => x.pedal.value === 'dry',
  'artic-shape|pedal': (x) => x.pedal.value === 'dry',
  // harmonic pedal with the click on 1 or a bar off: two find-it-yourself demands, from L7
  'click|pedal': (x, W) => !(x.pedal.value === 'harmonic' && (x.click.value === 'one' || SPARSE_CLICKS.has(x.click.value as ThinClick)) && W < 7),
  // a shape over ≥ 6 notes (the span cap is the hairpin table's seconds cap)
  'loud-shape|slow': (_x, _W, m) => !m || m.perHand >= HAIRPIN_SPAN[1].minNotes,
  // graded swing only at the swing floor and above (owner, LBC Q4)
  'slow|swing': (x) => Number(x.slow.value) >= SWING_FLOOR_BPM,
  // ≤ 3 s between clicks; never on 1 alone or a bar off at ♩40 or slower
  'click|slow': (x) => {
    const bpm = Number(x.slow.value);
    if (!(bpm > 0)) return false;
    if (bpm <= 40 && (x.click.value === 'one' || SPARSE_CLICKS.has(x.click.value as ThinClick))) return false;
    return ((CLICK_GAP_BEATS[x.click.value] ?? 1) * 60) / bpm <= 3;
  },
};
const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

/**
 * May two values share a take? The pair table (pairMatrix.ts, SPEC-VARIATION-LOAD §18) decides by axis — ✓, ✗, △n from
 * the level `W`, ◇ by its predicate (PAIR_ONLY); then VAR §3.3's value rules (two gradients need ≥ 16 notes a direction;
 * staccatissimo with pp from L6). `W` = the learner's working level the △ cells read: the weaker of the two values'
 * credited sub-areas (VL §2); `m` the material.
 */
export function fits(a: ExprValue, b: ExprValue, W: number, m?: ExprMaterial): boolean {
  if (a.axis === b.axis) return false;
  const pick = { [a.axis]: a, [b.axis]: b } as Record<string, ExprValue>;
  const only = PAIR_ONLY[pairKey(a.axis, b.axis)];
  if (!axesShare(a.axis, b.axis, W, only ? () => only(pick, W, m) : undefined)) return false;
  // value rules (VAR §3.2 / §3.3): two gradients only on ≥ 16 notes a direction; staccatissimo with pp from L6
  if (isGradient(a) && isGradient(b) && (!m || m.perHand < MIN_LEN.twoGradients)) return false;
  if (pick.artic?.value === 'staccatissimo' && pick.loud?.value === 'pp' && W < 6) return false;
  return true;
}

/** VAR §3.3 value rules inside one value: a shape's start level (cresc never from f / ff, dim never from p / pp; a hairpin
 *  from p or mp; terraced from f or mf). */
export function startOk(v: ExprValue): boolean {
  if (v.axis !== 'loud-shape') return true;
  const f = v.from ?? 'p';
  if (v.value === 'cresc') return !['f', 'ff'].includes(f);
  if (v.value === 'dim') return !['p', 'pp'].includes(f);
  if (v.value === 'hairpin') return f === 'p' || f === 'mp';
  if (v.value === 'terraced') return f === 'f' || f === 'mf';
  return true;
}
/** The default start level of a shape (the first allowed, soft first for a crescendo). */
export const SHAPE_FROM: Readonly<Record<string, Dyn>> = { cresc: 'p', dim: 'f', hairpin: 'p', terraced: 'f', arch: 'mp' };

/** The other axes as the pair table names them (a register, a rhythm and a colour share one row, `reg-rhy-col`). */
const OTHER_AXIS: Readonly<Record<'lick' | 'reg' | 'rhy' | 'colour' | 'split' | 'con', MatrixAxis>> = { lick: 'licks', reg: 'reg-rhy-col', rhy: 'reg-rhy-col', colour: 'reg-rhy-col', split: 'hand-split', con: 'constraints' };
/** The ◇ cells between an expression axis and another axis (§18.6), as predicates on the value and the other axis's kind.
 *  `lickFeel`: the lick's level carries its own feel (unknown: refused). */
const OTHER_ONLY: Readonly<Record<string, (v: ExprValue, kind: keyof typeof OTHER_AXIS, o: { lickFeel?: boolean }) => boolean>> = {
  'accent|licks': (v) => !BEAT_ACCENTS.has(v.value),
  'accent|reg-rhy-col': (v) => !BEAT_ACCENTS.has(v.value),
  'accent|hand-split': (v) => v.value === 'turn-top' || v.value === 'turn-bottom',
  'artic|hand-split': (v) => v.value === 'staccato' || v.value === 'legato',
  // legato from the lick's opening, staccato from L4 (the cell's level)
  'artic|licks': (v) => v.value === 'staccato' || v.value === 'legato',
  'artic-shape|reg-rhy-col': (_v, kind) => kind !== 'rhy',
  'reg-rhy-col|swing': (_v, kind) => kind !== 'rhy',
  'licks|swing': (_v, _k, o) => o.lickFeel === false,
  'licks|loud-shape': () => true,
  // on improvisation the loudness values ARE constraints (dyn-p / dyn-f / dyn-cresc / dyn-accent-off): one per slot
  'constraints|loud': () => false,
  'constraints|loud-shape': () => false,
  'accent|constraints': () => false,
  'click|constraints': () => true,
};
/** May an expression value ride with another axis (a lick, a register, a rhythm, a colour, a hand split, an improvisation
 *  rule) in one take? The pair table's axis × axis cell (§18.2), at the level `W` (default: no level limit). */
export function otherFits(kind: keyof typeof OTHER_AXIS, v: ExprValue, W = 8, o: { lickFeel?: boolean } = {}): boolean {
  const other = OTHER_AXIS[kind];
  const only = OTHER_ONLY[pairKey(v.axis, other)];
  return axesShare(v.axis, other, W, only ? () => only(v, kind, o) : undefined);
}

/** A combination's gradients fit (VAR §3.2: at most one at k = 2; two only on ≥ 16 notes a direction; never three). */
export function gradientsOk(c: ExprCombo, m: ExprMaterial): boolean {
  const g = c.filter(isGradient).length;
  return g <= 1 || (g === 2 && c.length >= 3 && m.perHand >= MIN_LEN.twoGradients);
}

// ───────────────────────────── ids (VAR §8.1) ─────────────────────────────

const valueKey = (v: ExprValue): string => `${AXIS_INFO[v.axis].short}-${v.value}${v.axis === 'loud-shape' ? `-${v.from ?? SHAPE_FROM[v.value] ?? 'p'}` : ''}`;
/** A value's mark (the selector's memory, the combination key): `x:<short>-<value>[-<from>]`. */
export const exprMark = (v: ExprValue): string => `x:${valueKey(v)}`;
/** The combination's id suffix: one `:x-<axis>-<value>` per axis, sorted (the same combination in any order is the same item). */
export const exprSuffix = (c: ExprCombo): string => c.map((v) => `:x-${valueKey(v)}`).sort().join('');
export const comboId = (plainId: string, c: ExprCombo): string => `${plainId}${exprSuffix(c)}`;
const SHORT_AXIS = Object.fromEntries(Object.entries(AXIS_INFO).map(([a, i]) => [i.short, a as ExprAxis])) as Record<string, ExprAxis>;
/** The values an item id carries (its `:x-` suffixes), in id order; [] for a plain id. */
export function parseExpr(id: string): ExprCombo {
  const out: ExprCombo = [];
  for (const mm of id.matchAll(/:x-([a-z]+)-([a-z0-9-]+?)(?=:|$)/g)) {
    const axis = SHORT_AXIS[mm[1]];
    if (!axis) continue;
    if (axis === 'loud-shape') {
      const parts = mm[2].split('-');
      const from = parts.pop() as Dyn;
      out.push({ axis, value: parts.join('-'), from });
    } else out.push({ axis, value: mm[2] });
  }
  return out;
}
/** The plain item an `:x-` id varies (everything before its first `:x-`). */
export const plainOfExpr = (id: string): string => {
  const i = id.indexOf(':x-');
  return i < 0 ? id : id.slice(0, i);
};
export const isExprId = (id: string): boolean => id.includes(':x-');
/** The one axis-name table (axisNames.ts) and the 10 counted expression axes (SPEC-BADGES §12.1). */
export { AXIS_NAME, EXPRESSION_AXES } from './axisNames';

/** The ids of the old layers (the dynamics lens `:lens-<lens>`, the swing feel `:feel-swing`), one map to their values
 *  in this table: a stored item keeps its takes under the new id (drillMerge.mergeItems renames on the way in). */
export const OLD_EXPR_IDS: Readonly<Record<string, string>> = {
  ':lens-cresc': ':x-lshape-hairpin-p',
  ':lens-accent4': ':x-acc-every-4',
  ':lens-even-p': ':x-loud-p',
  ':lens-even-f': ':x-loud-f',
  ':lens-staccato': ':x-artic-staccato',
  ':feel-swing': ':x-swing-triplet',
};
/** An item id with the old suffixes renamed (the `:x-` suffixes sorted, as comboId writes them); other ids unchanged. */
export function migrateExprId(id: string): string {
  if (!id.includes(':lens-') && !id.includes(':feel-')) return id;
  let out = id;
  for (const [a, b] of Object.entries(OLD_EXPR_IDS)) out = out.split(a).join(b);
  const xs = out.match(/:x-[a-z0-9-]+/g) ?? [];
  return out.replace(/(:x-[a-z0-9-]+)+/, [...xs].sort().join(''));
}

// ───────────────────────────── names (VAR §6.2) ─────────────────────────────

/** A value's name ("staccato", "crescendo from p"); `parts` keeps the dynamic letters apart for their own <bdi>. */
export function exprName(v: ExprValue): T2 {
  const r = rowOf(v);
  const base = r?.name ?? (v.axis === 'slow' ? { en: `slow ♩${v.value}`, he: `איטי ♩${v.value}` } : { en: v.value, he: v.value });
  if (v.axis === 'loud-shape' && v.from && v.value !== 'terraced') return { en: `${base.en} from ${v.from}`, he: `${base.he} מ־${v.from}` };
  if (v.axis === 'loud') return { en: v.value, he: v.value };
  return base;
}
/** A label part: text, and the Latin terms inside it (dynamic letters) each to be isolated on its own (CLAUDE.md: one
 *  <bdi> per English term, never a list inside one isolate). */
export interface LabelPart {
  text: string;
  /** Latin dynamic letters (p, mf …) in the part, drawn each in its own <bdi>. */
  latin?: string;
}
/** The one-line label of a combination ("Staccato · crescendo from p"), as parts joined by " · " (VAR §6.2). */
export function exprLabelParts(c: ExprCombo, lang: 'en' | 'he'): LabelPart[] {
  return c.map((v, i) => {
    const n = exprName(v)[lang];
    const text = i === 0 && lang === 'en' ? n.charAt(0).toUpperCase() + n.slice(1) : n;
    const latin = v.axis === 'loud' ? v.value : v.axis === 'loud-shape' && v.from && v.value !== 'terraced' ? v.from : undefined;
    return { text, ...(latin ? { latin } : {}) };
  });
}
export const exprLabel = (c: ExprCombo): T2 => ({ en: exprLabelParts(c, 'en').map((p) => p.text).join(' · '), he: exprLabelParts(c, 'he').map((p) => p.text).join(' · ') });

// ───────────────────────────── the transform (VAR §5.1: the note fields the staff and the graders read) ─────────────────────────────

const STEP_DOWN: Readonly<Record<Dyn, Dyn>> = { ff: 'f', f: 'mf', mf: 'mp', mp: 'p', p: 'pp', pp: 'pp' };

/** The onsets of a hand in order (indexes into d.notes per onset). */
function onsetsOf(d: Drill, h: 'R' | 'L'): number[][] {
  const m = new Map<number, number[]>();
  d.notes.forEach((n, i) => {
    if (n.hand !== h) return;
    const k = Math.round(n.beat * 1e4);
    m.set(k, [...(m.get(k) ?? []), i]);
  });
  return [...m.entries()].sort((a, b) => a[0] - b[0]).map((x) => x[1]);
}
/** The onset the hand turns at (its farthest pitch from the start): the hairpin's peak. */
function turnAt(d: Drill, os: number[][]): number {
  const p0 = d.notes[os[0][0]].pitch;
  let t = 0;
  os.forEach((o, k) => Math.abs(d.notes[o[0]].pitch - p0) > Math.abs(d.notes[os[t][0]].pitch - p0) && (t = k));
  return t;
}
const DIRECTIONAL = new Set(['scale', 'arpeggio']);
/**
 * The hairpin segments of a hand (onset indexes, in order) at the served tempo `bpm`, or null when the span table
 * refuses the line. On a scale or an arpeggio each direction is one hairpin; elsewhere the line is cut into spans under
 * the first cap reached (bars or seconds). A span short of any minimum (bars, notes, seconds) joins its neighbour when
 * the joined span stays under the caps; otherwise the shape is refused. One function for the transform and the grader.
 */
export function hairSegments(d: Drill, h: 'R' | 'L', level: number, role?: string, bpm: number = d.startBpm || 60): number[][] | null {
  const os = onsetsOf(d, h);
  if (os.length < 2) return null;
  const meter = d.meter || 4;
  const span = hairpinSpan(level);
  const beatOf = (k: number) => d.notes[os[k][0]].beat;
  const pitchOf = (k: number) => d.notes[os[k][0]].pitch;
  // a span's length in beats: first onset to the end of its last note's slot
  const lenBeats = (seg: number[]) => {
    const last = seg[seg.length - 1];
    const step = last + 1 < os.length ? beatOf(last + 1) - beatOf(last) : Math.max(...os[last].map((i) => d.notes[i].dur || 0), 0) || 1;
    return beatOf(last) - beatOf(seg[0]) + step;
  };
  const bars = (seg: number[]) => lenBeats(seg) / meter;
  const secs = (seg: number[]) => (lenBeats(seg) * 60) / Math.max(1, bpm);
  const underCaps = (seg: number[]) => bars(seg) <= span.maxBars + 1e-6 && secs(seg) <= span.maxSec + 1e-6;
  const meetsMin = (seg: number[]) => bars(seg) >= span.minBars - 1e-6 && seg.length >= span.minNotes && secs(seg) >= span.minSec - 1e-6;
  const dirMat = !!role && DIRECTIONAL.has(role);
  let parts: number[][] = [];
  if (dirMat) {
    let cur = [0];
    let dir = 0;
    for (let k = 1; k < os.length; k++) {
      const s0 = Math.sign(pitchOf(k) - pitchOf(k - 1));
      if (dir !== 0 && s0 !== 0 && s0 !== dir) {
        parts.push(cur);
        cur = [];
      }
      if (s0 !== 0) dir = s0;
      cur.push(k);
    }
    parts.push(cur);
  } else parts = [os.map((_, k) => k)];
  const out: number[][] = [];
  for (const p of parts) {
    // the fewest spans under the caps, of about equal length (never a long span and a stub)
    let segs: number[][] = [p];
    for (let n = 1; n <= p.length; n++) {
      const t0 = beatOf(p[0]);
      const tot = lenBeats(p);
      const cut: number[][] = Array.from({ length: n }, () => []);
      for (const k of p) cut[Math.min(n - 1, Math.floor(((beatOf(k) - t0) / tot) * n + 1e-9))].push(k);
      segs = cut.filter((x) => x.length);
      if (segs.every(underCaps)) break;
    }
    // a span short of a minimum joins the one before it (or after it) when that stays under the caps
    for (let q = 0; q < segs.length; q++) {
      if (meetsMin(segs[q]) || segs.length === 1) continue;
      if (q > 0 && underCaps([...segs[q - 1], ...segs[q]])) (segs[q - 1].push(...segs[q]), segs.splice(q, 1), (q -= 1));
      else if (q + 1 < segs.length && underCaps([...segs[q], ...segs[q + 1]])) (segs[q].push(...segs[q + 1]), segs.splice(q + 1, 1), (q -= 1));
    }
    out.push(...segs);
  }
  return out.length && out.every((x) => meetsMin(x) && underCaps(x)) ? out : null;
}

/** Is onset k of a hand an accent of the pattern? */
function accentAt(v: string, k: number, beat: number, cell: number): boolean {
  const meter = 4;
  const inBar = ((beat % meter) + meter) % meter;
  const onBeat = Math.abs(beat - Math.round(beat)) < 1e-6;
  switch (v) {
    case 'beat-1':
      return Math.abs(inBar) < 1e-6;
    case 'every-2':
      return k % 2 === 0;
    case 'every-3':
      return k % 3 === 0;
    case 'every-4':
      return k % 4 === 0;
    case 'beats-13':
      return onBeat && (Math.round(inBar) === 0 || Math.round(inBar) === 2);
    case 'beats-24':
      return onBeat && (Math.round(inBar) === 1 || Math.round(inBar) === 3);
    case 'offbeats':
      return Math.abs((beat % 1) - 0.5) < 1e-6;
    case 'group-first':
      return k % Math.max(2, cell) === 0;
    default:
      return false;
  }
}

/**
 * The plain drill through a combination, on its own item id (VAR §8.1), or null when the material refuses a value or
 * the values do not fit. Writes `goal.expr` (the per-axis graders read it, VAR §5.1) and the note fields the one staff
 * renderer draws (dynamics, hairpins, accents, staccato dots, slurs) — so the marks and the "Marks" legend come for
 * free. The plain drill's own `goal.dynamics` / `goal.articulation` are never set on a variation (one reader).
 */
export function withExpr(d: Drill, c: ExprCombo, m: ExprMaterial = materialOf(d), bpm: number = d.startBpm || 60): Drill | null {
  if (!c.length) return d;
  if (m.ownMarks) return null;
  for (const v of c) {
    if (v.axis === 'click' || v.axis === 'slow') continue;
    if (exprOpen(v, m) === null || !startOk(v)) return null;
  }
  for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) if (!fits(c[i], c[j], 8, m)) return null;
  if (!gradientsOk(c, m)) return null;
  const notes: ExpNote[] = d.notes.map((n) => ({ ...n }));
  const hs = (['R', 'L'] as const).filter((h) => d.notes.some((n) => n.hand === h));
  let spec = { ...d.spec };
  let extra: Partial<Drill> = {};
  let slurId = 1;
  for (const v of c) {
    switch (v.axis) {
      case 'loud':
        for (const n of notes) n.dynMark = v.value as Dyn;
        break;
      case 'loud-shape': {
        const from = v.from ?? SHAPE_FROM[v.value] ?? 'p';
        const lv = v.lv ?? exprOpen(v, m) ?? 0;
        for (const h of hs) {
          const os = onsetsOf(d, h);
          if (v.value === 'terraced') {
            // the echo: each bar alternates the start level and a step softer
            for (const o of os) for (const i of o) notes[i].dynMark = Math.floor(d.notes[i].beat / (d.meter || 4) + 1e-6) % 2 === 0 ? from : STEP_DOWN[from];
            continue;
          }
          // HAIRPIN_SPAN: each crescendo / diminuendo within its span (on a scale, one direction each)
          const segs = hairSegments(d, h, lv, m.role, bpm);
          if (!segs) return null;
          segs.forEach((seg, si) => {
            const t = v.value === 'hairpin' && segs.length === 1 ? turnAt(d, seg.map((k) => os[k])) : -1;
            const segBars = (d.notes[os[seg[seg.length - 1]][0]].beat - d.notes[os[seg[0]][0]].beat + 1) / (d.meter || 4);
            const word = hairNotation(segBars, false, lv);
            seg.forEach((k, j) => {
              for (const i of os[k]) {
                notes[i].dynMark = from;
                notes[i].hairSeg = si;
                if (word !== 'hairpin') notes[i].hairText = word;
                // a hairpin: louder then softer — on directional material one direction each, else around the turn
                notes[i].hair = v.value === 'dim' ? 'dim' : v.value === 'hairpin' ? (segs.length > 1 ? (si % 2 === 0 ? 'cresc' : 'dim') : j < t ? 'cresc' : 'dim') : 'cresc';
              }
            });
          });
        }
        break;
      }
      case 'accent':
        for (const h of hs) onsetsOf(d, h).forEach((o, k) => accentAt(v.value, k, d.notes[o[0]].beat, m.cell) && o.forEach((i) => (notes[i].accent = true)));
        break;
      case 'artic':
        for (const h of hs) {
          const legato = v.value === 'split' ? h === 'R' : v.value === 'portato';
          const stac = v.value === 'split' ? h === 'L' : v.value === 'staccato' || v.value === 'portato';
          const sid = slurId++;
          for (const o of onsetsOf(d, h))
            for (const i of o) {
              if (stac) notes[i].stac = true;
              if (legato) notes[i].slur = sid;
            }
        }
        break;
      case 'swing':
        spec = { ...spec, swing: true };
        extra = { ...extra, swingRatio: SWING_RATIO[v.value] ?? 2 / 3 };
        break;
      case 'click': {
        const x = withClick(d, v.value as ThinClick);
        extra = { ...extra, ...(x.click ? { click: x.click } : {}), ...(x.gap ? { gap: x.gap } : {}) };
        break;
      }
      default:
        break;
    }
  }
  return {
    ...d,
    ...extra,
    itemId: comboId(d.itemId, c),
    notes,
    spec,
    goal: { ...d.goal, expr: c },
    ...(d.sig ? { sig: takeSig(d.sig, { staccato: c.some((v) => v.axis === 'artic' && v.value === 'staccato'), swing: c.some((v) => v.axis === 'swing') }) } : {}),
    // the title stays the item's: the combination is said once, by its label line (ExprLabel, mockup)
    title: d.title,
  };
}

/** The candidate values of a drill for a learner (VL §2): open on this material at or below the learner's working
 *  level in the sub-area each credits; measurable on the input (mic: the axes the microphone hears, VAR §4.1); click
 *  values only up to the item's earned click level (VAR §2.8); swing inside its tempo range; `sub` = the base's
 *  sub-area: the pair table's sub-area × axis cell (VL §18.3) refuses or raises the opening; `placeBase`: the session
 *  holds a valid on-beat baseline (time feel is offered only then). Every value opens by the learner's level in the
 *  value's OWN sub-area (W(info.sub)), never the course level or the material's area (owner 2026-12-14).*/
export function exprCandidates(d: Drill, o: { W: (sub: PianoSubId) => number; mic?: boolean; bpm?: number; clickLv?: number; jazz?: boolean; role?: string; m?: ExprMaterial; sub?: string; placeBase?: boolean }): ExprValue[] {
  const m = o.m ?? materialOf(d, o.role);
  if (m.ownMarks) return [];
  const out: ExprValue[] = [];
  for (const r of EXPR_ROWS) {
    if (!r.built) continue;
    const info = AXIS_INFO[r.axis];
    if (o.mic && !info.mic) continue;
    const v: ExprValue = r.axis === 'loud-shape' ? { axis: r.axis, value: r.value, from: SHAPE_FROM[r.value] } : { axis: r.axis, value: r.value };
    const open = r.open(m);
    // the pair table's base sub-area × axis cell (VL §18.3): never on this material, or from its level (△n)
    const cell = subAxisFrom(o.sub, r.axis);
    if (open === null || cell === null || o.W(info.sub) < Math.max(open, cell)) continue;
    if (r.axis === 'click') {
      const lad = o.jazz ? CLICK_LADDER_JAZZ : CLICK_LADDER;
      const idx = lad.indexOf(r.value as ThinClick);
      if (idx < 1 || idx > (o.clickLv ?? 0)) continue;
      if (SPARSE_CLICKS.has(r.value as ThinClick) && o.bpm !== undefined && o.bpm < SPARSE_CLICK_FLOOR_BPM) continue;
    }
    // time feel needs this session's on-beat baseline (VS §10.2) and a tempo it can be aimed at
    if (r.axis === 'place' && (!o.placeBase || (o.bpm !== undefined && !tfOffered(o.bpm)))) continue;
    if (r.axis === 'swing' && o.bpm !== undefined) {
      const [lo, hi] = SWING_BPM[r.value] ?? [SWING_FLOOR_BPM, 260];
      if (o.bpm < lo || o.bpm > hi) continue;
    }
    out.push(v);
  }
  return out;
}
