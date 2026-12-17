// ONE complexity score of an item (the tempo engine, src/engine/tempo/start.ts): how much harder a note is to play here
// than a note of a plain scale at the same density. Log-additive, ln C = Σ wᵢ·xᵢ, every xᵢ a tempo-free feature in 0…1.
//
// The material part is the comfort arc's κ (arc.ts kappaOf, SPEC-TEMPO-ARC §2.2) — unchanged, one source:
//   leap     mean same-hand interval past a step, /12                      w 1.49 (sourced: ABRSM arpeggio ÷ scale speed)
//   chord    notes per hand onset − 1 (chords vs single notes)              w 0.23 (sourced with stretch: ABRSM octaves)
//   stretch  share of onsets spanning ≥ 10 semitones                        w 0.23
//   hands    hand coordination: share of onsets where the hands do not move together (both hands, independent)  w 0.30 [I]
//   orn      ornament notes ÷ all notes                                     w 0.10 [I]
//   tagged arpeggio / octave material keeps its instrument's factor exactly (tierBounds.ts).
// The first-contact part enters only the first timed tempo of an item the learner has no evidence on (start.ts
// priority 2); the arc's step and its shadow keep the material κ until the 2027-01-08 shadow review fits these:
//   acc      accidentals: share of notes outside the item's key signature   w 0.10 [I]
//   cross    new fingering: share of same-hand moves that cross the thumb (thumb under / finger over, from the written
//            fingering), counted only on first contact with the item           w 0.30 [I]
//   read     reading from the staff on first contact (not from memory): SPEC-TEMPO-ARC §2.2's read term,
//            w = ln(the item's nps at its target ÷ READING_NPS_REF[tier]), x = 1; 0 when that is ≤ 0 or the item is known
// [I] = a guess, logged for the shadow review. Pure.

import type { Drill } from '../drills/types';
import { drillInst, type TierInst } from '../drills/tierBounds';
import { READING_NPS_REF } from '../measure/readingRef';
import { KAPPA_W, kappaFeatures, kappaOf } from './arc';

/** The first-contact weights (see the header; [I] guesses except read, which the reading table sources). */
export const START_W = { acc: 0.1, cross: 0.3 } as const;
export { KAPPA_W };

const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const mod12 = (n: number) => ((n % 12) + 12) % 12;

/** Share of notes outside the key signature of the item's key (a minor key reads its relative major's signature). */
export function accidentalShare(d: Pick<Drill, 'notes' | 'spec'>): number {
  if (!d.notes.length || !Number.isFinite(d.spec?.key)) return 0;
  const tonic = mod12(d.spec.key + (d.spec.minor ? 3 : 0));
  const sig = new Set(MAJOR.map((x) => mod12(tonic + x)));
  return d.notes.filter((n) => !sig.has(mod12(n.pitch))).length / d.notes.length;
}

/** Share of same-hand single-note moves that cross the thumb (written fingering): the right hand rising onto the thumb
 *  from a finger, or falling from the thumb onto a finger; the left hand mirrored. 0 when no fingering is written. */
export function crossingShare(d: Pick<Drill, 'notes'>): number {
  let moves = 0;
  let cross = 0;
  for (const h of ['R', 'L'] as const) {
    const ns = d.notes.filter((n) => n.hand === h && n.finger).sort((a, b) => a.beat - b.beat);
    for (let i = 1; i < ns.length; i++) {
      const a = ns[i - 1];
      const b = ns[i];
      if (Math.abs(a.beat - b.beat) < 1e-6 || a.pitch === b.pitch) continue;
      moves += 1;
      const up = b.pitch > a.pitch;
      // the right hand's thumb passes under going up, a finger crosses over going down; the left hand mirrored
      const away = h === 'R' ? up : !up;
      if ((away && b.finger === 1 && a.finger! >= 2) || (!away && a.finger === 1 && b.finger! >= 3)) cross += 1;
    }
  }
  return moves ? cross / moves : 0;
}

/** The context of a first contact: the fingering is new to the learner; the item is read from the staff (with its
 *  target speed and reading tier, for the read term). */
export interface ComplexityCtx {
  newFingering?: boolean;
  read?: { targetNps: number; tier: number; inst?: TierInst };
}
export interface Complexity {
  /** The score C (≥ 1 for anything harder than a plain scale; 1 = a plain scale). */
  score: number;
  /** The material part (the arc's κ). */
  kappa: number;
  /** The first-contact terms' logs. */
  acc: number;
  cross: number;
  read: number;
}

/** THE complexity score of a drill (the header). */
export function complexityOf(d: Drill, ctx: ComplexityCtx = {}): Complexity {
  const kappa = kappaOf(d, drillInst(d)).kappa;
  const acc = START_W.acc * accidentalShare(d);
  const cross = ctx.newFingering ? START_W.cross * crossingShare(d) : 0;
  let read = 0;
  if (ctx.read && ctx.read.targetNps > 0) {
    const row = READING_NPS_REF[ctx.read.inst ?? drillInst(d)] ?? READING_NPS_REF.piano;
    const ref = row[Math.max(0, Math.min(row.length - 1, Math.round(ctx.read.tier)))];
    read = ref > 0 ? Math.max(0, Math.log(ctx.read.targetNps / ref)) : 0;
  }
  return { score: kappa * Math.exp(acc + cross + read), kappa, acc, cross, read };
}

/** The complexity of a PIECE's notes (the tempo engine's piece entry, pieceTempo.ts): the material part of the same score
 *  (leaps, chords, stretches, ornaments) and the accidentals, with the hand split left out: how the hands share the notes
 *  is the instrument's (a guitar has none; every piano piece uses both), so the same written music reads the same on every
 *  instrument. ≥ 1. */
export function pieceComplexityOf(d: Pick<Drill, 'notes' | 'beats' | 'meter' | 'spec'>): number {
  const x = kappaFeatures(d);
  return Math.exp(KAPPA_W.leap * x.leap + KAPPA_W.chord * x.chord + KAPPA_W.stretch * x.stretch + KAPPA_W.orn * x.orn + START_W.acc * accidentalShare(d));
}
