// The level test's result (docs/SPEC-LEVEL-TEST-ADAPTIVE.md v0.4 §6.1, §2.3): the area level per track = the LOWEST
// level over the area's units placed by their own probes (owner 2026-12-20, area-level-min-rule: the area is its weakest
// required sub-area; was the lower median) (own, seed-rule stop, passive and dedicated placements; never
// agreed, just-starting, passive-low, not reached or not measured units), snapped to a level with content in the area;
// the shared (S) units' level caps every track. Only the areas the test touched. Pure.

import type { TestUnit } from './types';
import type { UnitResult } from './run';

const MEDIAN_HOWS = new Set(['own', 'seed', 'passive', 'dedicated']);

export interface AreaOutcome {
  area: string;
  /** Per lane (track id, or '' for a course without tracks): the area level, null = just starting / nothing placed. */
  level: Record<string, number | null>;
  /** The area has only "just starting" units. */
  just: boolean;
}

/** Owner 2026-12-20: the area is the minimum of its placed units (never the median: a neglected sub-area holds it). */
const lowest = (xs: number[]): number | null => (xs.length ? Math.min(...xs) : null);

/**
 * Is reading behind the other areas (the result's note, owner 2026-12-17)? Only when it is lower than most of the measured ones,
 * and the note says which: 'all' or 'most'. It read the single best area, so one area at Level 8 called a reading level behind
 * that was above five others (reviewer 2, 2026-12-24). An area not measured says nothing; a reading level not found yet (null)
 * is under every area that has one above the first steps.
 */
export function readingBehind(reading: number | null, others: readonly number[]): 'all' | 'most' | null {
  const higher = others.filter((t) => t > (reading ?? 0)).length;
  if (!higher || higher * 2 <= others.length) return null;
  return higher === others.length ? 'all' : 'most';
}

/** §6.1: the area levels of every area the results touch. `tracks`: the learner's lanes ([''] without tracks). */
export function areaOutcomes(units: readonly TestUnit[], results: Readonly<Record<string, UnitResult>>, tracks: readonly string[]): AreaOutcome[] {
  const touched = [...new Set(units.filter((u) => results[u.key] && ['own', 'seed', 'agreed', 'passive', 'dedicated', 'passive-low', 'just'].includes(results[u.key].how)).map((u) => u.area))];
  return touched.map((area) => {
    const inArea = units.filter((u) => u.area === area);
    const levelsWithContent = new Set(inArea.flatMap((u) => u.levels));
    const snap = (t: number | null): number | null => {
      if (t === null) return null;
      let best: number | null = null;
      for (const x of levelsWithContent) if (x <= t && (best === null || x > best)) best = x;
      return best;
    };
    const placed = (u: TestUnit): number | null => {
      const r = results[u.key];
      return r && MEDIAN_HOWS.has(r.how) && r.level !== null ? r.level : null;
    };
    const sLevel = lowest(inArea.filter((u) => u.track === null).map(placed).filter((x): x is number => x !== null));
    const level: Record<string, number | null> = {};
    for (const t of tracks.length ? tracks : ['']) {
      const lane = inArea.filter((u) => u.track === null || u.track === t);
      let m = lowest(lane.map(placed).filter((x): x is number => x !== null));
      if (m !== null && sLevel !== null && inArea.some((u) => u.track !== null)) m = Math.min(m, sLevel);
      level[t] = snap(m);
    }
    const just = inArea.every((u) => !results[u.key] || results[u.key].how === 'just' || !MEDIAN_HOWS.has(results[u.key].how)) && inArea.some((u) => results[u.key]?.how === 'just');
    return { area, level, just };
  });
}
