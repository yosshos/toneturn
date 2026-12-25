// What holds an area at its level (owner 2026-12-20 and again 2026-12-25: an area's level is the lowest of its sub-areas, so none is
// left behind). The number alone read as a fault, "Technique: Level 0" beside "Scales: Level 7": the sub-areas that hold it are
// named beside it. The rule of the level is not here (progressView.ts, levelTest/result.ts); this only reads it. Pure.

export interface SubLevelOf {
  id: string;
  /** The level it reached or was placed at; null: not checked yet (never read as a zero). */
  level: number | null;
}
/** The sub-areas that hold the area at `area` while another stands higher (`low`: the lowest ones); where every checked one is above it,
 *  the ones not checked yet (`unchecked`). Null: nothing stands higher, or nothing is known. */
export function areaHold(area: number | null | undefined, subs: readonly SubLevelOf[]): { kind: 'low' | 'unchecked'; ids: string[] } | null {
  if (area === null || area === undefined || !subs.some((s) => s.level !== null && s.level > area)) return null;
  const low = subs.filter((s) => s.level !== null && s.level <= area).map((s) => s.id);
  if (low.length) return { kind: 'low', ids: low };
  const unchecked = subs.filter((s) => s.level === null).map((s) => s.id);
  return unchecked.length ? { kind: 'unchecked', ids: unchecked } : null;
}

/** The same for an area's row in Progress: the sub-areas its next level asks for, each at its working level. A level the test gave a
 *  sub-area only through its area is no check of its own. */
export function rowHold(row: {
  level: number | null;
  placed?: number | null;
  subs?: Readonly<Partial<Record<string, number | null>>>;
  placedSubs?: Readonly<Partial<Record<string, number>>>;
  /** The sub-areas the test found just starting: checked, and under every level the area asks of them. */
  placedJust?: readonly string[];
  levelBar?: { segs: readonly { sub: string | null }[] };
}): ReturnType<typeof areaHold> {
  const top = (...xs: (number | null | undefined)[]) => xs.reduce<number | null>((m, x) => (x === null || x === undefined ? m : Math.max(m ?? x, x)), null);
  const ids = [...new Set((row.levelBar?.segs ?? []).map((s) => s.sub).filter((s): s is string => !!s))];
  const area = top(row.level, row.placed);
  return areaHold(area, ids.map((id) => ({ id, level: top(row.subs?.[id], row.placedSubs?.[id]) ?? (row.placedJust?.includes(id) ? area : null) })));
}
