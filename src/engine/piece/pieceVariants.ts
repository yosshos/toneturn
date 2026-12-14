// Piece variants (SPEC-LEVELS-BY-COMBINATION §6): what a learned piece may be replayed as. This file holds the variants
// whose soundness and opening come from the one pair table (pairMatrix.ts) and the one time-feel window (placement.ts);
// the offer's ranking (§6.4, M13) reads `behindVariant` like any other candidate. Pure.
//
// V-behind (owner 2026-12-14, "ahead / behind the beat on pieces in a feel"; matrix v1.3 pieces × place △L4): the learned
// piece played a little behind the learner's own beat. A piece variant only, credits Time · pulse, never Repertoire.

import type { TechniqueTag, TimingStyle } from '../library/schema';
import type { StyleId } from '../styles';
import { LRI, PDI } from '../drills/isoLatin';
import { pairCell } from '../drills/pairMatrix';
import { PLACE_TARGET_MS, PLACE_WINDOW_MS, tfOffered } from '../drills/placement';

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
