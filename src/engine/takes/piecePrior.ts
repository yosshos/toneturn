// The piece start prior (owner 2026-12-09: a new piece's start tempo weighted from the learner's level elsewhere —
// reading, other pieces, technique). The first reader of the learner profile (AUDIT-UNIFY step 7). Before any free pass
// exists, a new piece's timed start sits near what the profile says is comfortable for a piece of this level and
// density; never under the musical floor, never over the target. Once a free pass is measured it wins (piece/stages.ts
// freeStartBpm). Without evidence the start stays at the coach's default share (55 %).
//
// FIRST VERSION, deliberately simple (spec-check resolution gate): the weights below are reasoned guesses, not tuned.
// They wait for real learners' data (the free pass tempo against this prior is the check). Pure.

import type { CourseId } from '../courses';
import type { Piece } from '../piece/score';
import { initPlan, type CoachOpts, type PlanState } from '../piece/coach';
import { estimateLevel } from '../piece/pieceDifficulty';
import type { LearnerProfile } from './profile';

/** Pieces within this many levels of the new one are "similar". */
export const SIMILAR_LEVELS = 1.5;
/** A new piece starts at this share of what similar pieces reached (a first reading is below a practised piece). */
export const PIECE_SHARE = 0.8;
/** A new piece starts at this share of the learner's recent clean technique speed (nps): reading new notes is slower
 *  than a drilled pattern. */
export const TECH_SHARE = 0.7;
/** Per level of reading above (below) the piece's level, the start moves up (down) this much, within READ_ADJ. */
export const READ_STEP = 0.05;
export const READ_ADJ = { min: 0.85, max: 1.1 } as const;
/** The coach's start share without a prior (coach.ts initPlan). */
export const DEFAULT_SHARE = 0.55;
/** The prior's share of the target stays inside these bounds (then the floor clamps the tempo). The top keeps a ladder
 *  to climb: an estimate starts below a measured clean free pass at the target (the tempo engine's FREE_NEAR_TARGET, tempo/start.ts, 0.9). */
export const SHARE_BOUNDS = { min: 0.3, max: 0.85 } as const;

export type PriorBasis = 'pieces' | 'technique' | 'both';
export interface PiecePrior {
  /** The start tempo (♩) and its share of the target. */
  bpm: number;
  share: number;
  /** What it came from (the UI line names it). */
  basis: PriorBasis;
}

export interface PriorIn {
  course: CourseId;
  target: number;
  /** The piece's estimated level (0–8; null = unknown: every piece counts as similar). */
  level: number | null;
  /** Its notes per beat (coach.ts PlanState.npb; 2 when unknown). */
  npb: number;
  /** The musical floor (♩): the lowest bar floor of the piece. */
  floor: number;
  /** The piece itself (its sync key), left out of "similar pieces". */
  itemId?: string;
}

const median = (xs: number[]): number | null => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** The prior start, or null when the profile has no evidence for this course (the coach's default stays). */
export function piecePrior(x: PriorIn, profile: LearnerProfile): PiecePrior | null {
  const c = profile.courses[x.course];
  if (!c || !(x.target > 0)) return null;
  const similar = c.pieces.filter((p) => p.itemId !== x.itemId && p.reached > 0 && (x.level === null || p.level === null || Math.abs(p.level - x.level) <= SIMILAR_LEVELS));
  const fromPieces = similar.length ? PIECE_SHARE * median(similar.map((p) => p.reached))! : null;
  const tech = c.techNps.recent ?? c.techNps.best;
  const pieceNps = (x.target * Math.max(0.25, x.npb)) / 60;
  const fromTech = tech !== null && tech > 0 ? (TECH_SHARE * tech) / pieceNps : null;
  if (fromPieces === null && fromTech === null) return null;
  let share = fromPieces !== null && fromTech !== null ? (fromPieces + fromTech) / 2 : (fromPieces ?? fromTech)!;
  if (c.readingLevel !== null && x.level !== null) share *= Math.min(READ_ADJ.max, Math.max(READ_ADJ.min, 1 + READ_STEP * (c.readingLevel - x.level)));
  share = Math.min(SHARE_BOUNDS.max, Math.max(SHARE_BOUNDS.min, share));
  const bpm = Math.min(x.target, Math.max(x.floor, Math.round(x.target * share)));
  return { bpm, share: Math.round((bpm / x.target) * 1000) / 1000, basis: fromPieces !== null && fromTech !== null ? 'both' : fromPieces !== null ? 'pieces' : 'technique' };
}

/**
 * A new piece's plan with the prior: the coach's plan, and with evidence its chunks start at the prior's share (each
 * still floored at its own musical floor) and the plan keeps the prior (stages.ts freeStartBpm, the tempo engine's pieceStartBpm, falls back to it while no
 * clean free pass is measured; the piece page names it).
 */
export function planWithPrior(piece: Piece, o: CoachOpts, day: string, profile: LearnerProfile | null, course: CourseId, itemId?: string): PlanState {
  const plan = initPlan(piece, o, day);
  if (!profile) return plan;
  const floor = plan.barFloor?.length ? Math.min(...plan.barFloor) : 0;
  const prior = piecePrior({ course, target: o.target, level: estimateLevel(piece, o.target), npb: plan.npb ?? 2, floor, itemId }, profile);
  if (!prior) return plan;
  return { ...initPlan(piece, { ...o, startPct: prior.share }, day), prior };
}

/** The piece page's one line: where the start is and why — ONE line on a 320 px phone in both languages (owner
 *  2026-12-09; e2e/piecePrior.spec.ts measures it at 390 and 320), so at most ~30 characters. */
export function priorLine(p: Pick<PiecePrior, 'bpm' | 'basis'>, lang: 'en' | 'he'): string {
  // the tempo reads left to right inside the Hebrew line (Unicode isolates, as the piece screen's other tempo lines)
  const q = lang === 'he' ? `⁦♩${p.bpm}⁩` : `♩${p.bpm}`;
  if (lang === 'he') return p.basis === 'pieces' ? `מתחילים בכ־${q}, לפי היצירות` : p.basis === 'technique' ? `מתחילים בכ־${q}, לפי התרגילים` : `מתחילים בכ־${q}, לפי מה שניגנתם`;
  // (the drill container is "Drills"; "Technique" names only the narrow area: drills-name rule)
  return p.basis === 'pieces' ? `Start near ${q}, like your pieces` : p.basis === 'technique' ? `Start near ${q}, from your drills` : `Start near ${q}, from your playing`;
}
