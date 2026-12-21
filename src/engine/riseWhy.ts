// Owner 2026-12-21 ("Congratulations, you rose a level — I did not finish the piece; I think it was something I did now"):
// a Repertoire rise is earned by a piece's clean whole run, and a slower clean run credits a lower level (SPEC-REPERTOIRE-
// READING §2.4), so the piece need not be at its target tempo. The moment said only "Level 1 reached". This names what
// earned it: the piece learned most lately (within the session's window before the record), its tempo, its target and the
// level that run counts at. Pure; never changes a level or a pass rule.

import type { PlanState } from './piece/coach';

/** The pieces' fields this reads (StoredPiece / RepPieceLike). */
export interface RiseWhyPiece {
  id: string;
  libId?: string;
  plan: Pick<PlanState, 'target' | 'rep'>;
}
export interface RiseWhy {
  pieceId: string;
  libId?: string;
  /** The whole-piece clean run's tempo, the piece's target, and the level that run counts at. */
  tempo: number;
  target: number;
  level: number;
  /** Counts below the target tempo (the line says so). */
  slower: boolean;
}

/** How long before the rise record a piece's learned run may be and still be its cause (a session, with room). */
export const WHY_WINDOW_MS = 6 * 3_600_000;

/** What earned a Repertoire rise, or null (another area, no piece learned lately). */
export function riseWhy(rec: { area: string; at: string }, pieces: readonly RiseWhyPiece[]): RiseWhy | null {
  if (rec.area !== 'repertoire') return null;
  const at = Date.parse(rec.at);
  if (!Number.isFinite(at)) return null;
  let best: { sp: RiseWhyPiece; t: number } | null = null;
  for (const sp of pieces) {
    const l = sp.plan.rep?.learned;
    if (!l) continue;
    const t = Date.parse(l.at);
    if (!Number.isFinite(t) || t > at + 60_000 || at - t > WHY_WINDOW_MS) continue;
    if (!best || t > best.t) best = { sp, t };
  }
  if (!best) return null;
  const l = best.sp.plan.rep!.learned!;
  const target = best.sp.plan.target;
  if (!(target > 0)) return null;
  return { pieceId: best.sp.id, ...(best.sp.libId ? { libId: best.sp.libId } : {}), tempo: Math.round(l.u * target), target, level: l.tier, slower: l.u < 1 - 1e-9 };
}
