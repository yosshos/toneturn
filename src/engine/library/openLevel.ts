// Which level a list of pieces opens at (owner 2026-12-24, both Repertoire tabs; it replaces the rule of 2026-12-19, which opened
// the learner's own level): the level the learner works TOWARD, because the pieces that move them on are there. What they choose
// by hand is kept while that target stands; once they rise, the new one opens. Pure, with no imports.

/** The level of `levels` (those that have pieces) nearest to `lv`; the lower one on a tie. */
export function nearestLevel(levels: readonly number[], lv: number): number | undefined {
  return [...levels].sort((a, b) => Math.abs(a - lv) - Math.abs(b - lv) || a - b)[0];
}

/** The level that opens: the one worked toward; at the top, the learner's own; with neither, the level of the piece under way, else
 *  the first. Always one of `levels` (0 when there are none). */
export function openLevel(o: { levels: readonly number[]; toward: number | null; level?: number | null; underWay?: number }): number {
  if (!o.levels.length) return 0;
  const lv = o.toward ?? o.level ?? o.underWay;
  return lv === null || lv === undefined ? o.levels[0] : nearestLevel(o.levels, lv)!;
}

/** What the learner chose on the row over the list, and the level that stood open by itself when they did. */
export interface ChosenAt {
  at: string;
  base: number | null;
}
/** The choice while it still stands: made against the level that opens now (a learner who rose sees the new one). `mine` and `all`
 *  (a filter over every level) are no level, so they always stand. */
export function chosenAt(saved: ChosenAt | null | undefined, opens: number | null): string | null {
  if (!saved) return null;
  return saved.base === opens || saved.at === 'mine' || saved.at === 'all' ? saved.at : null;
}
