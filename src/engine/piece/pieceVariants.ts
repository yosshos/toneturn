// Piece variants (SPEC-LEVELS-BY-COMBINATION §6, M13; mockup docs/mock-piece-variants.html): what a LEARNED piece may be
// replayed as — staccato, a crescendo, accents, the right hand over the left, slow and steady, a swing feel, a sparse
// click, behind the beat. A variant is a practice take on one section of the piece (bars 1–8: one screen) with one or two
// expression values laid over it; it credits the Touch or Time sub-area of each met value, never Repertoire, and never
// touches the piece's own state (plan, bar progress, maintenance, what next).
//
// Nothing here is a second engine: the values, their openings and their marks are expr.ts's (EXPR_ROWS, exprCandidates,
// withExpr), the pair table's `sub:pieces` row says which values a piece takes and from which level (pairMatrix.ts), the
// count cap / budget / one-new rule and the first tempo are load.ts's (comboRoom, comboStart, isMastered), the weakest and
// least-used axes are variationAxes.ts's (axisWeak, axisUse), the grading is axisGrade.ts's (the take's `goal.expr`), and
// the record is an ordinary ItemState under a `pv:` id (§6.7) written by ladder.ts applyTake. Pure.
//
// V-behind (owner 2026-12-14, "ahead / behind the beat on pieces in a feel"; matrix v1.3 pieces × place △L4): the learned
// piece played a little behind the learner's own beat. A piece variant only, credits Time · pulse, never Repertoire.

import type { TechniqueTag, TimingStyle } from '../library/schema';
import type { StyleId } from '../styles';
import type { Drill, ExpNote, FamilyId, ItemState } from '../drills/types';
import type { PianoSubId } from '../subAreas';
import { SUB_AREA } from '../subAreas';
import type { Piece } from './score';
import { LRI, PDI } from '../drills/isoLatin';
import { axisSide, pairCell, type MatrixAxis } from '../drills/pairMatrix';
import { PLACE_TARGET_MS, PLACE_WINDOW_MS, tfOffered } from '../drills/placement';
import { AXIS_INFO, exprCandidates, exprMark, exprSuffix, fits, materialOf as drillMaterial, parseExpr, SWING_BPM, SWING_FLOOR_BPM, withExpr, type ExprCombo, type ExprMaterial, type ExprValue } from '../drills/expr';
import { comboLoadOf, comboRoom, comboStart, isMastered, loadIn, slowNext, type LoadIn } from '../drills/load';
import { axisUse, axisWeak, exprAxisId } from '../drills/variationAxes';
import { rankAxes } from '../variation/rank';
import { touched } from '../drills/achievement';
import { chunkDrill } from './toDrill';

type T2 = { en: string; he: string };

/** The styles a piece is played WITH a feel in (swing or straight-8 pop, jazz): its beat is the player's to lay back. A
 *  classical piece is not (its time is the score's, or rubato). */
export const FEEL_STYLES: readonly StyleId[] = ['jazz', 'pop', 'soul', 'neworleans'];

/** Is the piece played in a feel? Strict timing in a feel style; never a rubato piece. */
export const pieceHasFeel = (p: { style: StyleId; timing: TimingStyle; technique?: readonly TechniqueTag[] }): boolean =>
  p.timing === 'strict' && FEEL_STYLES.includes(p.style) && !p.technique?.includes('rubato');

export interface PieceVariant {
  id: 'V-behind';
  axis: 'place';
  value: 'behind';
  /** The target offset behind the learner's own beat and the window about it (ms): the shared placement.ts values. */
  targetMs: number;
  windowMs: number;
  /** The sub-area the take credits. */
  credits: 'pulse';
  name: T2;
  /** The small line under the offer: a feel exercise, the piece stays learned. */
  note: T2;
}

/**
 * V-behind on this piece, or null: the piece is learned and played in a feel; the learner's Time · pulse level has reached
 * the matrix cell's level (pieces × place, △L4); the input is MIDI (placement is read on onsets) and the tempo is one the
 * placement is offered at.
 */
export function behindVariant(piece: { style: StyleId; timing: TimingStyle; technique?: readonly TechniqueTag[]; learned: boolean }, o: { pulseLevel: number; midi: boolean; bpm: number }): PieceVariant | null {
  const cell = pairCell('sub:pieces', 'axis:place');
  if (cell?.v !== 'variant' || o.pulseLevel < (cell.from ?? 0)) return null;
  if (!piece.learned || !pieceHasFeel(piece) || !o.midi || !tfOffered(o.bpm)) return null;
  return {
    id: 'V-behind',
    axis: 'place',
    value: 'behind',
    targetMs: PLACE_TARGET_MS.behind,
    windowMs: PLACE_WINDOW_MS,
    credits: 'pulse',
    name: { en: 'Play it behind the beat', he: 'נגנו אחרי הפעמה' },
    note: { en: 'A feel exercise for Time · Pulse. The piece stays learned.', he: `תרגיל תחושה עבור ${LRI}Time · Pulse${PDI}. היצירה נשארת נלמדת.` },
  };
}

// ───────────────────────────── the catalogue (§6.2) ─────────────────────────────

export type VariantId = 'V-swing' | 'V-stac' | 'V-split' | 'V-cresc4' | 'V-echo' | 'V-acc' | 'V-bal' | 'V-slow' | 'V-click' | 'V-behind';
/** The glyph a variant shows in the Variants row and its legend (§6.6). */
export type VariantGlyph = 'swing' | 'stac' | 'split' | 'cresc' | 'echo' | 'accent' | 'balance' | 'slow' | 'click' | 'place';

interface CatRow {
  id: VariantId;
  /** The values it may be played with, the first one open to the learner wins. */
  values: readonly ExprValue[];
}
/**
 * §6.2's variants that the shared engine can build and grade today (expr.ts EXPR_ROWS `built`). V-slow takes the learner's
 * next slow interval (load.ts slowNext) and is built per offer. Not here because their value is not built in expr.ts (held
 * there, never offered): V-leg (`artic legato`), V-straight (`swing straight`), V-ped (`pedal legato`), V-arch, V-sfz.
 */
export const VARIANT_CATALOGUE: readonly CatRow[] = [
  { id: 'V-swing', values: [{ axis: 'swing', value: 'triplet' }, { axis: 'swing', value: 'light' }] },
  { id: 'V-stac', values: [{ axis: 'artic', value: 'staccato' }] },
  { id: 'V-split', values: [{ axis: 'artic', value: 'split' }] },
  { id: 'V-cresc4', values: [{ axis: 'loud-shape', value: 'cresc', from: 'p' }] },
  { id: 'V-echo', values: [{ axis: 'loud-shape', value: 'terraced', from: 'f' }] },
  { id: 'V-acc', values: [{ axis: 'accent', value: 'beat-1' }, { axis: 'accent', value: 'beats-13' }] },
  { id: 'V-bal', values: [{ axis: 'balance', value: 'rh-over' }, { axis: 'balance', value: 'lh-over' }] },
  { id: 'V-click', values: [{ axis: 'click', value: '24' }] },
  { id: 'V-behind', values: [{ axis: 'place', value: 'behind' }] },
];

/** A value's glyph (the Variants row reads a stored record's values). */
export function glyphOf(v: ExprValue): VariantGlyph {
  switch (v.axis) {
    case 'swing':
      return 'swing';
    case 'artic':
      return v.value === 'split' ? 'split' : 'stac';
    case 'loud-shape':
      return v.value === 'terraced' ? 'echo' : 'cresc';
    case 'accent':
      return 'accent';
    case 'balance':
      return 'balance';
    case 'slow':
      return 'slow';
    case 'click':
      return 'click';
    case 'place':
      return 'place';
    default:
      return 'cresc';
  }
}
const idOfValue = (v: ExprValue): VariantId => (v.axis === 'slow' ? 'V-slow' : (VARIANT_CATALOGUE.find((r) => r.values.some((x) => x.axis === v.axis && x.value === v.value))?.id ?? 'V-stac'));

// ───────────────────────────── the section and the record (§6.4, §6.7) ─────────────────────────────

/** The family of every piece-variant record (never `custom`: the badges and the axis readers count it). */
export const PV_FAMILY = 'pv' as FamilyId;
/** The section a variant plays: the A section's first 8 bars (one screen, mockup "Bars 1–8"), the whole piece if shorter. */
export const VARIANT_BARS = 8;
export function variantSection(p: Pick<Piece, 'bars'>): { from: number; to: number } {
  return { from: 0, to: Math.max(0, Math.min(p.bars.length, VARIANT_BARS) - 1) };
}
/** The piece key inside an id (no `#` or `:` — they delimit the id). */
const keyPart = (pieceKey: string): string => pieceKey.replace(/[#:]/g, '-');
/** The record prefix of every variant of a piece. */
export const pvPrefix = (pieceKey: string): string => `pv:${keyPart(pieceKey)}#`;
/** §6.7: `pv:` + the piece key + the section + the sorted VAR §8.1 suffixes; same axis set, same record. */
export const pvId = (pieceKey: string, from: number, to: number, c: ExprCombo): string => `${pvPrefix(pieceKey)}b${from + 1}-${to + 1}${exprSuffix(c)}`;
export const isPvId = (id: string): boolean => id.startsWith('pv:');

/** The marks a piece writes for itself, which a variant replaces (§6.1 rule 4: declared as an exercise). */
const WRITTEN: readonly (keyof ExpNote)[] = ['dynMark', 'hair', 'hairSeg', 'hairText', 'stac', 'accent', 'sub', 'slur', 'uc'] as (keyof ExpNote)[];

/**
 * The section as the plain base of a variant: the piece's notes and time (chunkDrill), its written expression marks taken
 * off (the variant's own are laid on by withExpr), its pedal not graded (played as learned), under the `pv:` base id.
 */
export function sectionDrill(p: Piece, pieceKey: string, from: number, to: number, bpm: number): Drill {
  const d = chunkDrill(p, pieceKey, from, to, bpm);
  const notes = d.notes.map((n) => {
    const x = { ...n } as Record<string, unknown>;
    for (const k of WRITTEN) delete x[k as string];
    return x as unknown as ExpNote;
  });
  const { pedalMarks: _pm, ...rest } = d;
  void _pm;
  return { ...rest, spec: { ...d.spec, family: PV_FAMILY, kind: 'pv' }, itemId: `${pvPrefix(pieceKey)}b${from + 1}-${to + 1}`, notes, goal: { evenness: false, hands: d.goal.hands } };
}

// ───────────────────────────── the soundness filter (§6.2) and the opening (VL §2) ─────────────────────────────

/** A line share: a hand's onsets of one or two notes. A piece's hand is a line when nearly all of it is (a bass that
 *  strikes a chord at a cadence is still a line to play staccato over), [I] 90 %. */
export const PIECE_LINE_SHARE = 0.9;
/**
 * The section's material as the openings read it (expr.ts materialOf), with one piece reading: `line` holds when ≥ 90 % of
 * every hand's onsets carry one or two notes (a drill's rule is "every onset": a minuet's cadence chord would refuse its
 * whole section). Everything else is the drill rule.
 */
export function materialOf(d: Drill): ExprMaterial {
  const m = drillMaterial(d);
  if (m.line) return m;
  const by = new Map<string, number>();
  for (const n of d.notes) by.set(`${n.hand}|${Math.round(n.beat * 1e4)}`, (by.get(`${n.hand}|${Math.round(n.beat * 1e4)}`) ?? 0) + 1);
  const hands = (['R', 'L'] as const).filter((h) => d.notes.some((n) => n.hand === h));
  const line = hands.every((h) => {
    const xs = [...by.entries()].filter(([k]) => k.startsWith(`${h}|`)).map(([, c]) => c);
    return xs.length > 0 && xs.filter((c) => c <= 2).length / xs.length >= PIECE_LINE_SHARE;
  });
  return line ? { ...m, line } : m;
}

export interface VariantPiece {
  /** The library id (else the stored piece's id): the record key. */
  key: string;
  piece: Piece;
  style?: StyleId;
  timing: TimingStyle;
  technique?: readonly TechniqueTag[];
  /** `rep.learned` / `plan.done`: one continuous whole run at the target. */
  learned: boolean;
  /** The piece's target ♩ and the learned run's ♩ (v_b, capped at the target). */
  target: number;
  learnedBpm: number;
}
export interface VariantLearner {
  /** Working level per sub-area (courseProgress keySubGates). */
  W: Partial<Record<PianoSubId, number>>;
  items: Record<string, ItemState>;
  mic: boolean;
  midi: boolean;
  now: number;
  /** This session holds an on-beat baseline (time feel is offered only then, VS §10.2). */
  placeBase?: boolean;
}
export type RefuseWhy = 'not-learned' | 'material' | 'level' | 'timing' | 'pedal' | 'feel' | 'input';
export interface VariantCand {
  id: VariantId;
  combo: ExprCombo;
  /** The sub-area each value credits (Touch or Time), in combo order. */
  credits: PianoSubId[];
  /** A feel exercise (swing, time feel): the copy says so, never "a style" (§6.1 rule 5). */
  feel: boolean;
}

const W0 = (L: VariantLearner) => (s: PianoSubId): number => L.W[s] ?? 0;
/** The pair table's pieces row: a variant of this axis, from this level (null: never on a piece). */
const pieceCellFrom = (axis: ExprValue['axis']): number | null => {
  const c = pairCell('sub:pieces', axisSide(axis as MatrixAxis));
  return c?.v === 'variant' ? (c.from ?? 0) : null;
};
const TIME_AXES = new Set<ExprValue['axis']>(['swing', 'click', 'place', 'slow']);
const cand = (c: ExprCombo): VariantCand => ({ id: idOfValue(c[c.length - 1]), combo: c, credits: c.map((v) => AXIS_INFO[v.axis].sub), feel: c.some((v) => v.axis === 'swing' || v.axis === 'place') });

/** The best slow interval already clean on this piece (the next one opens below it). */
function slowBestOn(items: Record<string, ItemState>, pieceKey: string): number | null {
  let best: number | null = null;
  for (const [id, st] of Object.entries(items)) {
    if (!id.startsWith(pvPrefix(pieceKey)) || !(st?.cleanBpm > 0)) continue;
    const s = Number(parseExpr(id).find((v) => v.axis === 'slow')?.value);
    if (s > 0 && (best === null || s < best)) best = s;
  }
  return best;
}

/**
 * §6.2 + VL §2: the single-value variants this piece takes for this learner, each with the first value of its row that
 * the material keeps and the learner's level in the value's OWN sub-area opens (the pieces × axis cell's level and the
 * value's own opening, the higher); and every refusal with its reason (the filter names why).
 */
export function variantCandidates(vp: VariantPiece, L: VariantLearner): { cands: VariantCand[]; refused: { id: VariantId; why: RefuseWhy }[] } {
  const refused: { id: VariantId; why: RefuseWhy }[] = [];
  if (!vp.learned) return { cands: [], refused: [...VARIANT_CATALOGUE.map((r) => ({ id: r.id, why: 'not-learned' as const })), { id: 'V-slow', why: 'not-learned' }] };
  const sec = variantSection(vp.piece);
  const base = sectionDrill(vp.piece, vp.key, sec.from, sec.to, vp.learnedBpm);
  const m = materialOf(base);
  const W = W0(L);
  // the time axes need the score's own steady time: strict timing, no rubato, no pause in the section
  const timeOk = vp.timing === 'strict' && !vp.technique?.includes('rubato') && !base.notes.some((n) => n.ferm);
  // staccato is refused where the written pedal holds through: the pedal hides the note-off (VAR §3.3)
  const t0 = vp.piece.bars[sec.from]?.start ?? 0;
  const t1 = t0 + (base.beats ?? 0);
  const pedalHeld = (vp.piece.pedal ?? []).some((x) => x.end > t0 + 1e-6 && x.start < t1 - 1e-6);
  // open on the material at the learner's level (no `sub`: the pieces row is read below), measurable on the input
  const open = new Set(exprCandidates(base, { W, mic: L.mic, clickLv: 2, m, placeBase: !!L.placeBase }).map(exprMark));
  const onMaterial = (v: ExprValue) => exprCandidates(base, { W: () => 8, clickLv: 2, m, placeBase: true }).some((x) => exprMark(x) === exprMark(v));
  const cands: VariantCand[] = [];
  for (const r of VARIANT_CATALOGUE) {
    let why: RefuseWhy | null = null;
    let got: ExprValue | null = null;
    for (const v of r.values) {
      const from = pieceCellFrom(v.axis);
      if (from === null) {
        why ??= 'material';
        continue;
      }
      if (TIME_AXES.has(v.axis) && !timeOk) {
        why = 'timing';
        continue;
      }
      if (v.axis === 'artic' && pedalHeld) {
        why = 'pedal';
        continue;
      }
      if (v.axis === 'place' && (!pieceHasFeel({ style: vp.style ?? 'classical', timing: vp.timing, technique: vp.technique }) || !L.midi)) {
        why = !L.midi ? 'input' : 'feel';
        continue;
      }
      if (!onMaterial(v)) {
        why ??= 'material';
        continue;
      }
      if (L.mic && !AXIS_INFO[v.axis].mic) {
        why = 'input';
        continue;
      }
      if (!open.has(exprMark(v)) || W(AXIS_INFO[v.axis].sub) < from) {
        why = 'level';
        continue;
      }
      got = v;
      break;
    }
    if (got) cands.push(cand([got]));
    else refused.push({ id: r.id, why: why ?? 'material' });
  }
  // V-slow: the learner's next slow interval (VL §9.3: from Time · pulse Level 3), well under the learned tempo
  const sFrom = pieceCellFrom('slow');
  const s = sFrom === null ? null : slowNext(slowBestOn(L.items, vp.key), W('pulse'));
  if (!timeOk) refused.push({ id: 'V-slow', why: 'timing' });
  else if (s === null || s > 0.9 * vp.learnedBpm) refused.push({ id: 'V-slow', why: 'level' });
  else cands.push(cand([{ axis: 'slow', value: String(s) }]));
  return { cands, refused };
}

// ───────────────────────────── the offer (§6.4) ─────────────────────────────

export interface VariantOffer extends VariantCand {
  recordId: string;
  from: number;
  to: number;
  /** The take's tempo now (♩) and its ceiling (the learned tempo, never above the target; a swing value's own top). */
  bpm: number;
  ceil: number;
}

/** The variant records of a piece (every section). */
const pvItems = (items: Record<string, ItemState>, pieceKey: string): [string, ItemState][] => Object.entries(items).filter(([id, st]) => !!st && id.startsWith(pvPrefix(pieceKey)));
/** A variant's ceiling (§6.7: v_b; slow: its own interval; a swing value never above its band's top). */
function ceilOf(c: ExprCombo, vb: number): number {
  const slow = c.find((v) => v.axis === 'slow');
  if (slow) return Number(slow.value);
  let ceil = vb;
  for (const v of c) if (v.axis === 'swing') ceil = Math.min(ceil, (SWING_BPM[v.value] ?? [SWING_FLOOR_BPM, 260])[1]);
  return ceil;
}
/** The value marks mastered on this piece's records (VL §5.4 against v_b) and on every drill combination. */
function masteredMarks(vp: VariantPiece, L: VariantLearner): Set<string> {
  const out = new Set<string>();
  for (const [id, st] of Object.entries(L.items)) {
    if (!id.includes(':x-') || !st?.history?.length) continue;
    const c = parseExpr(id);
    const ceil = id.startsWith(pvPrefix(vp.key)) ? ceilOf(c, vp.learnedBpm) : isPvId(id) ? 0 : Math.max(0, ...(L.items[id.slice(0, id.indexOf(':x-'))]?.history ?? []).map((h) => h.bpm));
    if (ceil > 0 && isMastered(st, ceil)) for (const v of c) out.add(exprMark(v));
  }
  return out;
}

/**
 * `pieceVariantOffer(piece, learner)`: the ranked candidates (at most `max`, "Another" walks them), each with its record id
 * and its tempo. Order (§6.4): the learner's weakest Touch or Time axis (the lowest measured share, axisWeak; no evidence
 * reads as an even 0.5 [I]; ties: the credited sub-area with the lowest working level), then the least-used on this piece,
 * then across pieces and drills (axisUse), then the cheapest load. A two-value variant only when the count cap of the
 * weaker credited area allows it and all but one value are mastered (comboRoom: K, B, one new value). Never on a piece
 * that is not learned.
 */
export function pieceVariantOffer(vp: VariantPiece, L: VariantLearner, max = 3): VariantOffer[] {
  const { cands } = variantCandidates(vp, L);
  if (!cands.length) return [];
  const sec = variantSection(vp.piece);
  const base = sectionDrill(vp.piece, vp.key, sec.from, sec.to, vp.learnedBpm);
  const m = materialOf(base);
  const W = W0(L);
  const vb = Math.min(vp.learnedBpm, vp.target) || vp.target;
  const npb = Math.max(0.25, base.notes.length / Math.max(1, base.beats ?? 1));
  const mastered = masteredMarks(vp, L);
  const li: LoadIn = loadIn(base, { W: L.W, mastered, cleanNps: (vb * npb) / 60, targetNps: (vb * npb) / 60 });
  // two values: a mastered value of the candidates with one more (the count cap, the budget, at most one new)
  const all: VariantCand[] = [...cands];
  const singles = cands.filter((c) => c.combo[0].axis !== 'slow');
  for (const a of singles) {
    if (!mastered.has(exprMark(a.combo[0]))) continue;
    for (const b of singles) {
      if (a === b || a.combo[0].axis === b.combo[0].axis) continue;
      const wMin = Math.min(W(AXIS_INFO[a.combo[0].axis].sub), W(AXIS_INFO[b.combo[0].axis].sub));
      if (!fits(a.combo[0], b.combo[0], wMin, m) || !comboRoom(a.combo, b.combo[0], li)) continue;
      if (!withExpr(base, [a.combo[0], b.combo[0]], m, vb)) continue;
      all.push(cand([a.combo[0], b.combo[0]]));
    }
  }
  const weak = axisWeak(L.items);
  const use = axisUse(L.items);
  const own = pvItems(L.items, vp.key);
  const lead = (c: VariantCand): ExprValue => c.combo[c.combo.length - 1];
  const subW = (c: VariantCand): number => W(AXIS_INFO[lead(c).axis].sub);
  const usedHere = (c: VariantCand): number => own.filter(([id]) => parseExpr(id).some((v) => v.axis === lead(c).axis)).reduce((a, [, st]) => a + (st.takes ?? 0), 0);
  // the one ranker (variation/rank.ts, weakest first: §6.4): the lead axis's measured clean share (an unmeasured axis
  // reads as the learner's mean share), then its use over every key and piece; the variant played last on this piece comes
  // after the others; then the lowest working level of the credited sub-area, the least used on this piece, the load
  const lastPlayed = own.filter(([, st]) => touched(st)).sort((a, b) => ((b[1].last ?? '') < (a[1].last ?? '') ? -1 : (b[1].last ?? '') > (a[1].last ?? '') ? 1 : 0))[0];
  const ranked = rankAxes(all, { use, weak }, {
    axisOf: (c) => exprAxisId(lead(c)),
    weakFirst: true,
    markOf: (c) => exprSuffix(c.combo),
    ...(lastPlayed ? { avoid: [exprSuffix(parseExpr(lastPlayed[0]))], avoidMode: 'last' as const } : {}),
    then: (c) => [subW(c), usedHere(c), comboLoadOf(c.combo.filter((v) => v.axis !== 'slow'), li), c.combo.length],
  }).map((r) => r.c);
  const out: VariantOffer[] = [];
  for (const c of ranked) {
    if (out.length >= max) break;
    const recordId = pvId(vp.key, sec.from, sec.to, c.combo);
    const ceil = ceilOf(c.combo, vb);
    let bpm: number;
    const slow = c.combo.find((v) => v.axis === 'slow');
    const swing = c.combo.some((v) => v.axis === 'swing');
    const floor = swing ? SWING_FLOOR_BPM : undefined;
    const st = L.items[recordId];
    if (slow) bpm = Number(slow.value);
    else if (touched(st)) {
      // its own tempo record (VL §5.4): the next take's tempo, inside the floor and the ceiling
      bpm = Math.max(floor ?? 0, Math.min(ceil, st!.goalBpm || st!.cleanBpm || ceil));
    } else {
      // VL §5.1 comboStart: 0.8 × ρ̂(S) × v_b, snapped (the owner's Minuet: 0.8 × 0.75 × 112 → ♩66); null = under the floor
      const s0 = comboStart(c.combo, li, ceil, floor !== undefined ? { floorBpm: floor } : {});
      if (!s0 || !('bpm' in s0)) continue;
      bpm = s0.bpm;
    }
    out.push({ ...c, recordId, from: sec.from, to: sec.to, bpm, ceil });
  }
  return out;
}

/** The variant take's drill: the section with the offer's values laid on (their marks drawn, their graders armed). */
export function variantDrill(vp: Pick<VariantPiece, 'key' | 'piece'>, o: Pick<VariantOffer, 'combo' | 'from' | 'to' | 'bpm' | 'recordId'>): Drill | null {
  const base = sectionDrill(vp.piece, vp.key, o.from, o.to, o.bpm);
  const d = withExpr(base, o.combo, materialOf(base), o.bpm);
  if (!d) return null;
  // §6.2: a note longer than a beat (or a chord tone of a held chord) keeps its value under staccato; the rest go short
  const notes = o.combo.some((v) => v.axis === 'artic') ? d.notes.map((n) => (n.stac && n.dur > 1 + 1e-6 ? (({ stac: _s, ...x }) => x)(n) : n)) : d.notes;
  return { ...d, notes, itemId: o.recordId, startBpm: o.bpm };
}

// ───────────────────────────── the history (§6.6) ─────────────────────────────

export interface PlayedVariant {
  /** The axis set (the record's suffix): one mark per set, whatever the section. */
  suffix: string;
  combo: ExprCombo;
  glyphs: VariantGlyph[];
  /** Filled: clean at its ceiling in 2 sessions (VL §5.4); else a ring (played, not yet). */
  mastered: boolean;
  first: string;
}
/** The variants played on this piece, the first played first; none played → [] (the row is absent, never zeros). */
export function playedVariants(items: Record<string, ItemState>, pieceKey: string, vb: number): PlayedVariant[] {
  const by = new Map<string, PlayedVariant>();
  for (const [id, st] of pvItems(items, pieceKey)) {
    if (!touched(st)) continue;
    const combo = parseExpr(id);
    if (!combo.length) continue;
    const suffix = exprSuffix(combo);
    const first = st.history?.[0]?.at ?? st.last ?? '';
    const mastered = isMastered(st, ceilOf(combo, vb));
    const cur = by.get(suffix);
    if (cur) {
      cur.mastered ||= mastered;
      if (first && first < cur.first) cur.first = first;
    } else by.set(suffix, { suffix, combo, glyphs: combo.map(glyphOf), mastered, first });
  }
  return [...by.values()].sort((a, b) => (a.first < b.first ? -1 : a.first > b.first ? 1 : 0));
}

// ───────────────────────────── the copy (§6.4; one line, ≤ 44 characters in English) ─────────────────────────────

/** How a value is played, in the offer line ("Play it in swing feel"). */
const HOW: Record<VariantGlyph, (v: ExprValue) => T2> = {
  swing: () => ({ en: 'in swing feel', he: 'בתחושת סווינג' }),
  stac: () => ({ en: 'staccato', he: 'בסטקטו' }),
  split: () => ({ en: 'legato over staccato', he: 'לגטו מעל סטקטו' }),
  cresc: () => ({ en: 'with crescendos', he: 'עם קרשנדו' }),
  echo: () => ({ en: 'as an echo', he: 'כהד' }),
  accent: (v) => (v.value === 'beats-13' ? { en: 'with accents on 1 and 3', he: 'עם הטעמות על 1 ו־3' } : { en: 'with an accent on 1', he: 'עם הטעמה על 1' }),
  balance: (v) => (v.value === 'lh-over' ? { en: 'with a louder left hand', he: 'עם יד שמאל חזקה יותר' } : { en: 'with a louder right hand', he: 'עם יד ימין חזקה יותר' }),
  slow: () => ({ en: 'slow and steady', he: 'לאט ויציב' }),
  click: () => ({ en: 'with a click on 2 and 4', he: 'עם קליק על 2 ו־4' }),
  place: () => ({ en: 'behind the beat', he: 'אחרי הפעמה' }),
};
/** The short name in "Played in: swing · staccato" and the take header. */
const SHORT: Record<VariantGlyph, T2> = {
  swing: { en: 'swing feel', he: 'תחושת סווינג' },
  stac: { en: 'staccato', he: 'סטקטו' },
  split: { en: 'legato over staccato', he: 'לגטו מעל סטקטו' },
  cresc: { en: 'crescendo', he: 'קרשנדו' },
  echo: { en: 'echo', he: 'הד' },
  accent: { en: 'accents', he: 'הטעמות' },
  balance: { en: 'balance', he: 'איזון' },
  slow: { en: 'slow and steady', he: 'לאט ויציב' },
  click: { en: 'click on 2 and 4', he: 'קליק על 2 ו־4' },
  place: { en: 'behind the beat', he: 'אחרי הפעמה' },
};
/** The one goal line of the take (§6.4). */
const GOAL: Record<VariantGlyph, (v: ExprValue) => T2> = {
  swing: () => ({ en: 'Swing the 8ths: long–short.', he: 'שמיניות בסווינג: ארוך–קצר.' }),
  stac: () => ({ en: 'Every note short: a gap before the next.', he: 'כל צליל קצר: רווח לפני הבא.' }),
  split: () => ({ en: 'Right hand joined, left hand short.', he: 'יד ימין מחוברת, יד שמאל קצרה.' }),
  cresc: () => ({ en: 'Grow louder under each hairpin.', he: 'מתחזקים תחת כל מזלג.' }),
  echo: () => ({ en: 'Each bar in turn a step softer.', he: 'כל תיבה שנייה חלשה בצעד.' }),
  accent: (v) => (v.value === 'beats-13' ? { en: 'Lean on beats 1 and 3.', he: 'הטעימו את פעמות 1 ו־3.' } : { en: 'Lean on beat 1 of each bar.', he: 'הטעימו את פעמה 1 בכל תיבה.' }),
  balance: (v) => (v.value === 'lh-over' ? { en: 'The left hand sings over the right.', he: 'יד שמאל שרה מעל הימנית.' } : { en: 'The right hand sings over the left.', he: 'יד ימין שרה מעל השמאלית.' }),
  slow: () => ({ en: 'Slow and steady: every note on its beat.', he: 'לאט ויציב: כל צליל על הפעמה שלו.' }),
  click: () => ({ en: 'The click on 2 and 4: keep the beat between.', he: 'קליק על 2 ו־4: שמרו על הפעמה ביניהם.' }),
  place: () => ({ en: 'Lay each beat a little behind the click.', he: 'הניחו כל פעמה מעט אחרי הקליק.' }),
};
const joinT = (xs: T2[], en: string, he: string): T2 => ({ en: xs.map((x) => x.en).join(en), he: xs.map((x) => x.he).join(he) });

/** "in swing feel" / "staccato, in swing feel" (the offer line's how, before " · ♩66 start"). */
export const variantHow = (c: ExprCombo): T2 => joinT(c.map((v) => HOW[glyphOf(v)](v)), ', ', ', ');
/** "swing feel" / "staccato · swing feel" (the take header, the Played-in line). */
export const variantShort = (c: ExprCombo): T2 => joinT(c.map((v) => SHORT[glyphOf(v)]), ' · ', ' · ');
export const variantGoal = (c: ExprCombo): T2 => joinT(c.map((v) => GOAL[glyphOf(v)](v)), ' ', ' ');
/** The legend's name of a glyph ("Dot: staccato"). */
export const GLYPH_LEGEND: Record<VariantGlyph, T2> = {
  swing: { en: 'Swing sign: swing feel', he: 'סימן סווינג: תחושת סווינג' },
  stac: { en: 'Dot: staccato', he: 'נקודה: סטקטו' },
  split: { en: 'Dot and slur: legato over staccato', he: 'נקודה וקשת: לגטו מעל סטקטו' },
  cresc: { en: 'Hairpin: crescendo', he: 'מזלג: קרשנדו' },
  echo: { en: 'Two steps: echo', he: 'שתי מדרגות: הד' },
  accent: { en: 'Wedge: accent', he: 'חץ: הטעמה' },
  balance: { en: 'Tall bar: the louder hand', he: 'עמודה גבוהה: היד החזקה' },
  slow: { en: 'Metronome: slow and steady', he: 'מטרונום: לאט ויציב' },
  click: { en: 'Ticks: the click on 2 and 4', he: 'קווים: קליק על 2 ו־4' },
  place: { en: 'Arrow: behind the beat', he: 'חץ: אחרי הפעמה' },
};
/** The credited sub-areas' English names, area first ("Time", "Subdivision"): each in its own isolate on screen. */
export function creditNames(credits: readonly PianoSubId[]): { area: string; sub: string }[] {
  const seen = new Set<string>();
  const out: { area: string; sub: string }[] = [];
  for (const s of credits) {
    if (seen.has(s)) continue;
    seen.add(s);
    const def = SUB_AREA[s];
    out.push({ area: def.area.charAt(0).toUpperCase() + def.area.slice(1), sub: def.name.en });
  }
  return out;
}
