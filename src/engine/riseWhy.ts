// Owner 2026-12-21 ("Congratulations, you rose a level - I did not finish the piece"): every level-up says WHY, in one line
// from the evidence the rule itself read, through this ONE function (never a path per area). A Repertoire rise is earned by
// pieces' clean whole runs, and a run below the target tempo credits a lower level (SPEC-REPERTOIRE-READING 2.4), so the
// piece need not be at its target: the line names the piece that came last, its tempo of its target and the level that run
// counts at, with the pieces that count beside it. Any other area names the exercises passed at the level. Pure; never
// changes a level or a pass rule.

import type { PlanState } from './piece/coach';

/** The pieces' fields this reads (StoredPiece / RepPieceLike). */
export interface RiseWhyPiece {
  id: string;
  libId?: string;
  plan: Pick<PlanState, 'target' | 'rep'>;
}
export interface PieceEv {
  pieceId: string;
  libId?: string;
  /** The whole-piece clean run's tempo, the piece's target, and the level that run counts at. */
  tempo: number;
  target: number;
  level: number;
  /** The run's note accuracy as a whole percent (rule B: the credit is accuracy x tempo share); null on an older record. */
  acc: number | null;
  /** The record's time (a card already told the learner about this piece in this visit: ui/PieceCredit, creditSeen). */
  at: string;
  /** Counts below the target tempo (the line says "of target", never "learned"). */
  slower: boolean;
}
export type RiseWhy =
  /** A Repertoire rise: the piece that came last, and the pieces that count with it (newest first, at most two). */
  | { kind: 'pieces'; newest: PieceEv; with: PieceEv[] }
  /** Any other area: the exercises passed at the new level or above. */
  | { kind: 'passes'; n: number; level: number };

/** How long before the rise record a piece's learned run may be and still be its cause (a session, with room). */
export const WHY_WINDOW_MS = 6 * 3_600_000;

const evOf = (sp: RiseWhyPiece): PieceEv | null => {
  const l = sp.plan.rep?.learned;
  const target = sp.plan.target;
  if (!l || !(target > 0)) return null;
  return { pieceId: sp.id, ...(sp.libId ? { libId: sp.libId } : {}), tempo: Math.round(l.u * target), target, level: l.tier, acc: typeof l.acc === 'number' ? Math.round(l.acc * 100) : null, at: l.at, slower: l.u < 1 - 1e-9 };
};

/** Why an area rose, or null when the evidence does not say (no piece learned lately, no pass record). */
export function riseWhy(
  rec: { area: string; at: string; to?: number },
  src: { pieces?: readonly RiseWhyPiece[]; passes?: readonly { exerciseId: string; tier: number; at: number }[] },
): RiseWhy | null {
  const at = Date.parse(rec.at);
  if (!Number.isFinite(at)) return null;
  if (rec.area === 'repertoire') {
    const learned = (src.pieces ?? [])
      .map((sp) => ({ sp, t: Date.parse(sp.plan.rep?.learned?.at ?? '') }))
      .filter((x) => Number.isFinite(x.t) && x.t <= at + 60_000)
      .sort((a, b) => b.t - a.t);
    const first = learned[0];
    if (!first || at - first.t > WHY_WINDOW_MS) return null;
    const newest = evOf(first.sp);
    if (!newest) return null;
    const rest = learned.slice(1).map((x) => evOf(x.sp)).filter((x): x is PieceEv => !!x && x.level >= (rec.to ?? 1)).slice(0, 2);
    return { kind: 'pieces', newest, with: rest };
  }
  const level = rec.to ?? 0;
  const ids = new Set((src.passes ?? []).filter((p) => p.tier >= level && p.at <= at + 60_000).map((p) => p.exerciseId));
  return ids.size ? { kind: 'passes', n: ids.size, level } : null;
}
