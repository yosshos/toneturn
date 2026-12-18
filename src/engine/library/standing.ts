// The one status order of every list of pieces (owner 2026-12-18; browse.ts re-exports it): learned → in progress → the
// rest; inside a group the piece practised last first; a tie keeps the list's own order (the library's: level, easiest
// first, catalogue). A list that sorts with `sortByStanding` is stable, so the library order is never rebuilt here. Pure,
// with no imports: the piece store reads it too.

/** Where a piece stands for the learner. */
export type Standing = 'learned' | 'progress' | 'rest';
export interface PieceStanding {
  status: Standing;
  /** The last practice (ISO): the order inside a group; absent for a piece never played. */
  at?: string | null;
}
const STANDING_RANK: Record<Standing, number> = { learned: 0, progress: 1, rest: 2 };

/** The comparator: negative when `a` goes first. No standing = the rest. */
export function compareStanding(a?: PieceStanding, b?: PieceStanding): number {
  const ra = STANDING_RANK[a?.status ?? 'rest'];
  const rb = STANDING_RANK[b?.status ?? 'rest'];
  if (ra !== rb) return ra - rb;
  // newest practice first; a piece without a time sits after the ones with one (a tie when both have none)
  const ta = a?.at ?? '';
  const tb = b?.at ?? '';
  return ta === tb ? 0 : ta < tb ? 1 : -1;
}

/** `xs` in the one status order, a copy; equal standings keep their order in `xs` (Array#sort is stable). */
export function sortByStanding<T>(xs: readonly T[], standing: (x: T) => PieceStanding | undefined): T[] {
  return [...xs].sort((a, b) => compareStanding(standing(a), standing(b)));
}

