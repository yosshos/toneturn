// The one fold rule of every list of pieces grouped by level (owner 2026-12-19): a group is COLLAPSED unless it is the
// group of the learner's current level. The learner may open others while the screen is in use (kept for the browser
// session, so a piece opened and Back leaves them), but a new visit never starts from a remembered wall of open groups,
// and a learner who moves up a level sees the new level's group open. Pure, with no imports: the classical library and
// Repertoire's tiers (ui/FoldGroup.tsx) read it, and a test pins it over every list.

/** What the learner opened by hand: the groups, and the current group they were opened against. */
export interface FoldSaved<K> {
  /** The current group when the learner toggled (a different current group now = the choice is stale). */
  base: K | null;
  open: K[];
}

/**
 * The groups that are open: the current one, plus (or minus) what the learner toggled against that same current group,
 * plus the groups a view forces open (an address naming a tier, a level filter). No current group = none open.
 */
export function openGroups<K>(current: K | null, saved: FoldSaved<K> | null | undefined, forced: readonly K[] = []): K[] {
  const base = saved && saved.base === current ? saved.open : current === null ? [] : [current];
  return [...base, ...forced.filter((k) => !base.includes(k))];
}

/** The groups after the learner toggles `k` (the saved choice, against the current group). */
export function toggleGroup<K>(current: K | null, saved: FoldSaved<K> | null | undefined, k: K, forced: readonly K[] = []): FoldSaved<K> {
  const now = openGroups(current, saved, forced);
  return { base: current, open: now.includes(k) ? now.filter((x) => x !== k) : [...now, k] };
}

/** The level of `levels` (those that have pieces) nearest to `lv`; the lower one on a tie. */
export function nearestLevel(levels: readonly number[], lv: number): number | undefined {
  return [...levels].sort((a, b) => Math.abs(a - lv) - Math.abs(b - lv) || a - b)[0];
}

/**
 * The library's group of the learner's current level, the one that starts open: the level they are at (the nearest
 * level that has pieces); with no level yet, the level of the piece under way, else the level the shared core is at,
 * else the first level. Always one of `levels` (0 when the library is empty).
 */
export function currentLevelGroup(o: { levels: readonly number[]; myLevel: number | null; underWay?: number; shared?: number | null }): number {
  if (!o.levels.length) return 0;
  if (o.myLevel !== null) return nearestLevel(o.levels, o.myLevel)!;
  if (o.underWay !== undefined) return o.underWay;
  if (o.shared !== null && o.shared !== undefined) return nearestLevel(o.levels, o.shared)!;
  return o.levels[0];
}
