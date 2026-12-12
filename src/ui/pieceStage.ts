// Owner 2026-12-12: the piece coach names its last stage ("Last stage: the whole piece to tempo, ♩122 of ♩140") on entry,
// and the session exit shows the whole piece's tempo, start → now / target, in place of "playable 100% · same".
// The numbers come from the piece coach's `pieceStageSummary(piece, plan)` (engine/piece/stageSummary.ts), registered below;
// tests may swap it through setPieceStageSummary.
import type { StoredPiece } from '../storage/pieceStore';
import { pieceStageSummary as coachStage } from '../engine/piece/stageSummary';

/** What `pieceStageSummary(piece, state)` returns: the stage, the whole piece's current and target tempo, what is left. */
export interface PieceStageSummary {
  /** The coach's stage id (engine/piece flow). */
  stage: string;
  /** The stage is the last one (the whole piece to tempo). */
  final: boolean;
  /** The whole piece's clean tempo now (null before a clean whole-piece take). */
  tempo: number | null;
  /** The piece's target tempo. */
  target: number;
  /** The condition still open at this stage, in words (null when none is left). */
  remaining: { en: string; he: string } | string | null;
}

type StageSummaryFn = (piece: StoredPiece['piece'], plan: StoredPiece['plan']) => PieceStageSummary | null;

/** The piece coach's F5 helper (engine/piece/stageSummary.ts), mapped to the display's shape. */
const coachImpl: StageSummaryFn = (piece, plan) => {
  const c = coachStage(piece, plan);
  return { stage: c.stage, final: c.stage === 'tempo', tempo: c.cur, target: c.target, remaining: c.stage === 'learned' ? null : c.cond };
};
let impl: StageSummaryFn | null = coachImpl;
export function setPieceStageSummary(fn: StageSummaryFn | null): void {
  impl = fn;
}

/** The stored piece's stage summary, or null while the helper is not there (or it has nothing to say). */
export function pieceStageOf(sp: Pick<StoredPiece, 'piece' | 'plan'>): PieceStageSummary | null {
  if (!impl) return null;
  try {
    return impl(sp.piece, sp.plan);
  } catch {
    return null;
  }
}

export const remainingText = (r: PieceStageSummary['remaining'], lang: 'en' | 'he'): string | null => (r === null ? null : typeof r === 'string' ? r : r[lang]);
