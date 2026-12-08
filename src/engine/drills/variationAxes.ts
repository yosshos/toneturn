// The variation-axis table (piano canon wave 5, owner 2026-12-07; canon-approval §5, memory variation-layer-licks-dynamics):
// ONE table of the axes a take may vary along, in three classes — parameter (dynamics, touch, feel, register), organisation
// (order, rhythm, hands, inversion, the hands' interval) and added material (approach notes, ornaments, passing chords,
// licks) — plus the progression axes (voicing type, substitutions, the dominant colour). The selection engine
// (variation.ts pickVariation) rotates the axes ITSELF, the one used least by this learner first (the use is counted over
// the learner's own items, across keys, so a new key does not restart the plain variations): no axis is a chip only.
//
// An axis is `built` when the engine has a transform for it (axesFor offers it on the drills it fits); the rest are listed
// with the reason they are held, so the table stays the one place that says what varies and what does not yet. Pure.

import type { Drill, ItemState } from './types';
import { generate } from './generate';
import { chartKind, colourSet, parseChartKind, type DomColour } from './chartDrills';
import type { T2 } from './coachPhrases';
import { drillInst } from './tierBounds';

export type AxisClass = 'parameter' | 'organisation' | 'material' | 'progression' | 'memory';
export type AxisId =
  // parameter
  | 'dynamics' | 'touch' | 'feel' | 'register'
  // organisation
  | 'order' | 'rhythm' | 'hands' | 'hand-split' | 'inversion' | 'hand-interval' | 'texture' | 'comp-rhythm' | 'canon' | 'polyrhythm'
  // added material
  | 'approach' | 'ornaments' | 'passing-chords' | 'licks'
  // progression
  | 'voicing' | 'top-voice' | 'lead-direction' | 'substitution' | 'colour' | 'decoration' | 'pedal'
  // memory takes
  | 'hidden-notes' | 'start-degree' | 'silent-bar' | 'vanishing-click';

export interface Axis {
  id: AxisId;
  cls: AxisClass;
  name: T2;
  /** Built: the engine has a transform and offers it by itself; held: why not yet. */
  built: boolean;
  held?: string;
  /** May stack with another parameter axis in one take (from tier 4 two axes, from tier 6 three: canon-approval §5). */
  stacks?: boolean;
}
const A = (id: AxisId, cls: AxisClass, en: string, he: string, built: boolean, o: Partial<Axis> = {}): Axis => ({ id, cls, name: { en, he }, built, ...o });
const NO_TRANSFORM = 'no transform in the engine yet: listed, never offered as a chip';
const NO_SOURCE = 'not built: no source fetched for it yet (only verified theory)';

/** THE table. */
export const VARIATION_AXES: Axis[] = [
  A('dynamics', 'parameter', 'Dynamics (cresc., accents, p, f)', 'דינמיקה (קרשנדו, הטעמות, p, f)', true, { stacks: true }),
  A('touch', 'parameter', 'Touch (staccato)', 'מגע (סטקטו)', true, { stacks: true }),
  A('feel', 'parameter', 'Feel (swung 8ths)', 'פיל (שמיניות בסווינג)', true, { stacks: true }),
  A('register', 'parameter', 'Register (an octave away)', 'רגיסטר (אוקטבה אחרת)', true, { stacks: true }),
  A('order', 'organisation', 'Order (down first)', 'סדר (קודם למטה)', false, { held: NO_TRANSFORM }),
  A('rhythm', 'organisation', 'Rhythm (dotted, reverse dotted)', 'ריתמוס (מנוקד, מנוקד הפוך)', true),
  A('hands', 'organisation', 'Hands (the other hand)', 'ידיים (היד השנייה)', false, { held: 'hands apart is the floor help of the ladder, not a variation' }),
  // owner 2026-12-08 (memory hand-split-axis): the same voicing with another LH / RH split, for hand independence
  A('hand-split', 'organisation', 'Hand split (1+3, 2+2, 3+1)', 'חלוקת הידיים (1+3, 2+2, 3+1)', true),
  A('inversion', 'organisation', 'Inversion (start from another position)', 'היפוך (התחלה ממצב אחר)', false, { held: NO_TRANSFORM }),
  A('hand-interval', 'organisation', 'The hands a 3rd / 6th / 10th apart', 'הידיים בטרצה / סקסטה / דצימה', false, { held: 'its own core items (scales-8 / 13 / 35 / 39), not a variation' }),
  A('texture', 'organisation', 'Block, broken, Alberti', 'בבת אחת, מפורק, אלברטי', false, { held: NO_TRANSFORM }),
  A('comp-rhythm', 'organisation', 'Comping rhythm (Charleston, anticipation)', 'ריתמוס קומפינג (צ׳רלסטון, הקדמה)', false, { held: NO_TRANSFORM }),
  A('canon', 'organisation', 'The hands in canon', 'הידיים בקנון', false, { held: NO_TRANSFORM }),
  A('polyrhythm', 'organisation', '2 against 1, 3 against 2', '2 נגד 1, 3 נגד 2', false, { held: NO_TRANSFORM }),
  A('approach', 'material', 'Approach notes', 'צלילי גישה', false, { held: 'the approach licks carry it (licks axis)' }),
  A('ornaments', 'material', 'Ornaments', 'קישוטים', false, { held: NO_TRANSFORM }),
  A('passing-chords', 'material', 'Passing chords', 'אקורדים עוברים', false, { held: NO_TRANSFORM }),
  A('licks', 'material', 'Approach licks on the shapes', 'ליקי גישה על הצורות', true),
  A('voicing', 'progression', 'Voicing type', 'סוג ווייסינג', false, { held: 'each voicing is its own core level (k-cadlib shells / rootless / two-hand)' }),
  A('top-voice', 'progression', 'Top voice', 'הקול העליון', false, { held: NO_TRANSFORM }),
  A('lead-direction', 'progression', 'Lead direction', 'כיוון ההובלה', false, { held: NO_TRANSFORM }),
  A('substitution', 'progression', 'Substitutions (tritone, backdoor)', 'תחליפים (טריטון, דלת אחורית)', false, { held: 'its own core levels (k-cadlib-36 … 41)' }),
  A('colour', 'progression', 'Dominant colour (♯9 on V7/iii, V7/vi)', 'צבע הדומיננט (♯9 על V7/iii, V7/vi)', true),
  A('decoration', 'progression', 'Harmonic decoration (V7/x, ii–V/x)', 'קישוט הרמוני (V7/x, ii–V/x)', false, { held: NO_TRANSFORM }),
  A('pedal', 'progression', 'Pedal under the progression', 'פדאל מתחת למהלך', false, { held: NO_SOURCE }),
  A('hidden-notes', 'memory', 'Hidden notes', 'תווים מוסתרים', false, { held: NO_TRANSFORM }),
  A('start-degree', 'memory', 'Start from a degree', 'התחלה מדרגה', false, { held: NO_TRANSFORM }),
  A('silent-bar', 'memory', 'A silent bar', 'תיבה שקטה', false, { held: NO_TRANSFORM }),
  A('vanishing-click', 'memory', 'The click vanishes', 'הקליק נעלם', false, { held: 'the sparse-click thinning carries it' }),
];
export const axisById = (id: AxisId): Axis => VARIATION_AXES.find((a) => a.id === id)!;
export const BUILT_AXES = VARIATION_AXES.filter((a) => a.built).map((a) => a.id);

// ───────────────────────────── the transforms of the built axes (lens and lick live in keyIndex / variation) ─────────────────────────────

/** An axis variation beyond the lenses and licks: its own item id (suffix), so the plain item's ladder never sees it. */
export type AxisVar = { kind: 'feel' } | { kind: 'reg'; dir: 'up' | 'down' } | { kind: 'rhy'; variant: 'dotted' | 'rev-dotted' } | { kind: 'colour'; colour: DomColour } | { kind: 'split'; lh: number; rh?: number };
export const axisOfVar = (v: AxisVar): AxisId => (v.kind === 'feel' ? 'feel' : v.kind === 'reg' ? 'register' : v.kind === 'rhy' ? 'rhythm' : v.kind === 'split' ? 'hand-split' : 'colour');
export const axisVarMark = (v: AxisVar): string => (v.kind === 'feel' ? 'feel:swing' : v.kind === 'reg' ? `reg:${v.dir}` : v.kind === 'rhy' ? `rhy:${v.variant}` : v.kind === 'split' ? `split:${v.lh}` : `col:${v.colour}`);
export const axisVarSuffix = (v: AxisVar): string => (v.kind === 'feel' ? ':feel-swing' : v.kind === 'reg' ? `:reg-${v.dir}` : v.kind === 'rhy' ? `:rhy-${v.variant}` : v.kind === 'split' ? `:split-${v.lh}` : `:col-${v.colour}`);

const onsetSizes = (d: Drill): number[] => {
  const m = new Map<number, number>();
  for (const n of d.notes) m.set(n.beat, (m.get(n.beat) ?? 0) + 1);
  return [...m.values()];
};
// (a written or lensed dynamics shape stays: feel and register stack on it)
const singleLine = (d: Drill): boolean => d.notes.length > 4 && onsetSizes(d).every((c) => c <= 2);
const FEEL_FAMILIES = /^(k-sharm|scales|k-keylick|k-modes|k-bebop|harris|k-harrisline|jazz)$/;

/** Swung 8ths: a straight single line of 8ths (onsets on the half beats, some on the "and"), not swung already. */
function feelOk(d: Drill): boolean {
  if (d.spec.swing || !singleLine(d) || !FEEL_FAMILIES.test(d.spec.family)) return false;
  const fr = d.notes.map((n) => Math.round((n.beat % 1) * 1000) / 1000);
  return fr.every((f) => f === 0 || f === 0.5) && fr.some((f) => f === 0.5) && (d.spec.perBeat ?? 2) === 2;
}
/** An octave away: the right hand an octave up, the left an octave down, while every note stays inside C2–C7. */
function regDir(d: Drill): 'up' | 'down' | null {
  if (!singleLine(d) || d.spec.kind === 'octaves') return null;
  const ps = d.notes.map((n) => n.pitch);
  if (d.spec.hands === 'R' && Math.max(...ps) + 12 <= 96) return 'up';
  if (d.spec.hands === 'L' && Math.min(...ps) - 12 >= 36) return 'down';
  return null;
}
/** The approach-lick family (keyLicks.ts): its items are the licks axis. */
const LICK_FAMILY = 'k-keylick';
const COLOUR_REF = /^set:w4-(v|iiv)-(iii|vi)$/;

// ── the hand split (owner 2026-12-08, memory hand-split-axis) ──
// The same voicing with another LH / RH split: the chord's lowest `lh` notes in the left hand, the rest in the right.
// A MIDI keyboard cannot see which hand played a key, so the split is written with the hands apart — the left hand's
// notes an octave down (else the right hand's an octave up), the pitch classes and their order kept — and the grader
// (analyze.ts chord-set mode, `lh`) accepts only that split: the same notes split another way land on the wrong side of
// the gap. Offered where every chord fits each hand's reach in the asked split; T0–T2 keep the natural split only.

/** The tier from which the hand split rotates (below it the natural split only). */
export const SPLIT_FROM_TIER = 3;
/** One hand's part of a chord spans at most an octave; the written notes stay inside C2–F6. */
const SPLIT_REACH = 12;
const SPLIT_LO = 36;
const SPLIT_HI = 89;

interface SplitChord {
  /** The chord's note indexes, low to high. */
  idx: number[];
  /** The natural split: its notes written in the left hand. */
  nat: number;
}
/** The drill's chords for a hand split, or null when it is not a chord item that takes one (every note in a chord set,
 *  each chord at least 3 different notes struck together, on piano). */
export function splitChords(d: Drill): SplitChord[] | null {
  // (an improvised part or a free window, a voicing checked by shape or by its held tone: not a plain block voicing)
  const g = d.goal;
  // (voice-leading choice items and free comping are graded by their own engines, not the chord sets)
  // (playing back what was heard — k-ear — any voicing answers: a written split would grade the ear on a shape)
  if (drillInst(d) !== 'piano' || d.spec.family === 'k-ear' || d.spec.ear || d.freeAbove !== undefined || d.phrase || g.improv || g.free || g.pairVoicing || g.ct || g.vl || g.freeComp) return null;
  const sets = new Set((d.goal.chordSets ?? []).map((c) => c.chordId));
  if (!sets.size) return null;
  const by = new Map<number, number[]>();
  for (let i = 0; i < d.notes.length; i++) {
    const n = d.notes[i];
    if (n.chordId === undefined || !sets.has(n.chordId) || n.hold) return null;
    by.set(n.chordId, [...(by.get(n.chordId) ?? []), i]);
  }
  const out: SplitChord[] = [];
  for (const idx of by.values()) {
    const ps = idx.map((i) => d.notes[i].pitch);
    if (idx.length < 3 || new Set(ps).size !== ps.length || idx.some((i) => Math.abs(d.notes[i].beat - d.notes[idx[0]].beat) > 1e-6)) return null;
    idx.sort((a, b) => d.notes[a].pitch - d.notes[b].pitch);
    out.push({ idx, nat: idx.filter((i) => d.notes[i].hand === 'L').length });
  }
  return out.length ? out : null;
}
const spanOf = (ps: number[]) => (ps.length ? Math.max(...ps) - Math.min(...ps) : 0);
/** Low-interval limit (rough): below C3 two notes of one hand sit at least a 5th apart. */
const clearLow = (ps: number[]) => [...ps].sort((a, b) => a - b).every((p, i, a) => i === 0 || a[i - 1] >= 48 || p - a[i - 1] >= 7);

/** The written pitches of a split (note index → hand and pitch), or null when it does not fit the hands here. */
export function splitPlan(d: Drill, lh: number): Map<number, { hand: 'L' | 'R'; pitch: number }> | null {
  const cs = splitChords(d);
  if (!cs || lh < 1) return null;
  const P = (i: number) => d.notes[i].pitch;
  for (const c of cs) {
    if (lh > c.idx.length - 1 || lh === c.nat) return null;
    if (spanOf(c.idx.slice(0, lh).map(P)) > SPLIT_REACH || spanOf(c.idx.slice(lh).map(P)) > SPLIT_REACH) return null;
  }
  // one move for the whole item (the hands never jump octaves between its chords): the LH down, else the RH up
  const down = cs.every((c) => {
    const ps = c.idx.slice(0, lh).map((i) => P(i) - 12);
    return Math.min(...ps) >= SPLIT_LO && clearLow(ps);
  });
  const up = !down && cs.every((c) => Math.max(...c.idx.slice(lh).map(P)) + 12 <= SPLIT_HI && clearLow(c.idx.slice(0, lh).map(P)));
  if (!down && !up) return null;
  const out = new Map<number, { hand: 'L' | 'R'; pitch: number }>();
  for (const c of cs)
    c.idx.forEach((i, j) => {
      const left = j < lh;
      out.set(i, { hand: left ? 'L' : 'R', pitch: P(i) + (left && down ? -12 : !left && up ? 12 : 0) });
    });
  return out;
}
/** The hand splits an item takes (beyond its natural one), fewest LH notes first. */
export function splitsFor(d: Drill): AxisVar[] {
  const cs = splitChords(d);
  if (!cs) return [];
  const max = Math.max(...cs.map((c) => c.idx.length));
  const sizes = new Set(cs.map((c) => c.idx.length));
  const out: AxisVar[] = [];
  for (let lh = 1; lh < max; lh++) if (splitPlan(d, lh)) out.push(sizes.size === 1 ? { kind: 'split', lh, rh: max - lh } : { kind: 'split', lh });
  return out;
}

/** The axis variations a plain drill takes (beyond the lenses and licks), in table order. `tier`: the item's content
 *  tier — the hand split rotates from SPLIT_FROM_TIER (unknown: the natural split only). */
export function axesFor(d: Drill, tier?: number): AxisVar[] {
  const out: AxisVar[] = [];
  if (tier !== undefined && tier >= SPLIT_FROM_TIER) out.push(...splitsFor(d));
  if (feelOk(d)) out.push({ kind: 'feel' });
  const r = regDir(d);
  if (r) out.push({ kind: 'reg', dir: r });
  if (d.spec.kind === 'scale' && !d.spec.variant && !d.spec.perBeat && (d.spec.motion ?? 'parallel') === 'parallel' && singleLine(d)) out.push({ kind: 'rhy', variant: 'dotted' });
  const ck = parseChartKind(d.spec.kind);
  if (ck && COLOUR_REF.test(ck.ref) && ck.voicing !== 'shell' && colourSet(ck.ref.slice(4), 's9')) out.push({ kind: 'colour', colour: 's9' });
  return out;
}

const NAME: Record<AxisVar['kind'], (v: AxisVar) => T2> = {
  feel: () => ({ en: 'Swing', he: 'סווינג' }),
  reg: (v) => ((v as { dir: string }).dir === 'up' ? { en: '8va', he: 'אוקטבה למעלה' } : { en: '8vb', he: 'אוקטבה למטה' }),
  rhy: (v) => ((v as { variant: string }).variant === 'dotted' ? { en: 'Dotted', he: 'מנוקד' } : { en: 'Reverse dotted', he: 'מנוקד הפוך' }),
  colour: () => ({ en: '♯9', he: '♯9' }),
  split: (v) => {
    const s = v as { lh: number; rh?: number };
    const x = s.rh ? `${s.lh}+${s.rh}` : `${s.lh}+`;
    return { en: `Split ${x}`, he: `חלוקה ${x}` };
  },
};
const LONG: Record<AxisVar['kind'], (v: AxisVar) => T2> = {
  feel: () => ({ en: 'swung 8ths', he: 'שמיניות בסווינג' }),
  reg: (v) => ((v as { dir: string }).dir === 'up' ? { en: 'an octave higher', he: 'אוקטבה גבוה יותר' } : { en: 'an octave lower', he: 'אוקטבה נמוך יותר' }),
  rhy: () => ({ en: 'in dotted rhythm', he: 'בריתמוס מנוקד' }),
  colour: () => ({ en: 'the dominant with its ♯9', he: 'הדומיננט עם ה־♯9' }),
  // the brief's one line naming the split (owner 2026-12-08)
  split: (v) => {
    const s = v as { lh: number; rh?: number };
    return s.rh
      ? { en: `split: left hand ${s.lh}, right hand ${s.rh}`, he: `חלוקה: יד שמאל ${s.lh}, יד ימין ${s.rh}` }
      : { en: `split: left hand ${s.lh}, right hand the rest`, he: `חלוקה: יד שמאל ${s.lh}, יד ימין השאר` };
  },
};
export const axisVarName = (v: AxisVar): T2 => NAME[v.kind](v);
export const axisVarLong = (v: AxisVar): T2 => LONG[v.kind](v);

/** The plain drill through an axis variation, on its own item id; null when it cannot be built here. */
export function axisDrill(d: Drill, v: AxisVar): Drill | null {
  const suffix = axisVarSuffix(v);
  const name = axisVarLong(v);
  const titled = (x: Drill): Drill => ({ ...x, itemId: `${d.itemId}${suffix}`, title: { en: `${d.title.en} · ${name.en}`, he: `${d.title.he} · ${name.he}` } });
  switch (v.kind) {
    case 'feel':
      return feelOk(d) ? titled({ ...d, spec: { ...d.spec, swing: true } }) : null;
    case 'reg': {
      if (regDir(d) !== v.dir) return null;
      const sh = v.dir === 'up' ? 12 : -12;
      return titled({ ...d, notes: d.notes.map((n) => ({ ...n, pitch: n.pitch + sh })) });
    }
    case 'rhy': {
      try {
        return titled(generate({ ...d.spec, variant: v.variant }));
      } catch {
        return null;
      }
    }
    case 'split': {
      const plan = splitPlan(d, v.lh);
      if (!plan) return null;
      const notes = d.notes.map((n, i) => {
        const p = plan.get(i);
        if (!p) return n;
        const { finger: _f, ...rest } = n;
        return { ...rest, hand: p.hand, pitch: p.pitch };
      });
      const chordSets = (d.goal.chordSets ?? []).map((c) => ({ ...c, lh: v.lh }));
      return titled({ ...d, notes, goal: { ...d.goal, chordSets }, spec: { ...d.spec, hands: 'RL' } });
    }
    case 'colour': {
      const ck = parseChartKind(d.spec.kind);
      if (!ck || !colourSet(ck.ref.slice(4), v.colour)) return null;
      try {
        return titled(generate({ ...d.spec, kind: chartKind(`${ck.ref}@${v.colour}`, ck.voicing, ck.rhythm, ck.mode) }));
      } catch {
        return null;
      }
    }
  }
}

/**
 * The learner's use of each axis: takes on the variation items of every key (their own item ids carry the axis), so the
 * least-used axis comes first and a new key does not restart from the plain variation (canon-approval §5).
 */
export function axisUse(items: Record<string, ItemState>): Partial<Record<AxisId, number>> {
  const out: Partial<Record<AxisId, number>> = {};
  const add = (a: AxisId, n: number) => (out[a] = (out[a] ?? 0) + n);
  for (const [id, st] of Object.entries(items)) {
    const n = st?.takes ?? st?.history?.length ?? 0;
    if (!n) continue;
    if (id.includes(':lens-staccato')) add('touch', n);
    else if (id.includes(':lens-')) add('dynamics', n);
    if (id.includes(':feel-')) add('feel', n);
    if (id.includes(':reg-')) add('register', n);
    if (id.includes(':rhy-')) add('rhythm', n);
    if (id.includes(':col-')) add('colour', n);
    if (id.includes(':split-')) add('hand-split', n);
    if (id.split(':')[0] === LICK_FAMILY) add('licks', n);
  }
  return out;
}
