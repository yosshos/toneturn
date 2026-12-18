// Owner 2026-12-12: the piece coach names its last stage ("Last stage: the whole piece to tempo, ♩122 of ♩140") on entry,
// and the session exit shows the whole piece's tempo, start → now / target, in place of "playable 100% · same".
// The numbers come from the piece coach's `pieceStageSummary(piece, plan)` (engine/piece/stageSummary.ts), registered below;
// tests may swap it through setPieceStageSummary.
import type { StoredPiece } from '../storage/pieceStore';
import { pieceStageSummary as coachStage } from '../engine/piece/stageSummary';
import { barLabel } from '../engine/piece/toDrill';
import type { Piece } from '../engine/piece/score';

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

/** The bars the live task plays, as a word and a range ("bars" + "25–28"): the range alone goes in its own isolate. A label that
 *  is more than a plain range (a passage across a repeat, "bars 13–16, then back to 1–5") stays one piece of text — never a list in an isolate. */
export type StageBars = { word: string; range: string } | { text: string };

/** What the practice screen's stage line says (owner 2026-12-18: "Last stage: the whole piece to tempo, ♩101 of ♩120" stood over a
 *  take of bars 25-28): it follows the live task. 'last' = the live task IS a whole-piece run at the final stage; otherwise 'live'
 *  = the whole piece's tempo now and the bars being played this take. Pure (tested). */
export interface StageLine {
  kind: 'last' | 'live';
  stage: string;
  tempo: number;
  target: number;
  /** The open condition (only on the 'last' line: the live line is short). */
  remaining: string | null;
  /** The bars of the live task (the 'live' line). */
  bars: StageBars | null;
}

export function stageLineOf(s: PieceStageSummary | null, live: { from: number; to: number } | null, piece: Piece, lang: 'en' | 'he', wholeRun: boolean): StageLine | null {
  if (!s || s.tempo === null) return null;
  const base = { stage: s.stage, tempo: s.tempo, target: s.target };
  if (s.final && (wholeRun || !live)) return { kind: 'last', ...base, remaining: remainingText(s.remaining, lang), bars: null };
  if (!live) return { kind: 'live', ...base, remaining: null, bars: null };
  const label = barLabel(piece, live.from, live.to, lang);
  const m = /^(bars?|תיבות|תיבה)\s+([^\s,]+)$/.exec(label);
  return { kind: 'live', ...base, remaining: null, bars: m ? { word: m[1], range: m[2] } : { text: label } };
}

export const remainingText = (r: PieceStageSummary['remaining'], lang: 'en' | 'he'): string | null => (r === null ? null : typeof r === 'string' ? r : r[lang]);
