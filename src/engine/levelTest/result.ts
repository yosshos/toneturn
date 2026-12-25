// The level test's result (docs/SPEC-LEVEL-TEST-ADAPTIVE.md v0.4 §6.1, §2.3): the area level per track = the LOWEST
// level over the area's units placed by their own probes (owner 2026-12-20, area-level-min-rule: the area is its weakest
// required sub-area; was the lower median): own, seed-rule stop, passive and dedicated placements, and one asked and missed
// (passive-low, owner 2026-12-25: Balance or Pedal holds Touch at its own level); never an agreed, not reached or not
// measured unit. Snapped to a level with content in the area;
// the shared (S) units' level caps every track, and so does a unit that is just starting (justCap). Only the areas the test touched. Pure.

import type { TestUnit } from './types';
import type { UnitResult } from './run';

/** The results that count in the area's level: what the test heard, in the unit's own takes or in the others'. */
const HEARD: ReadonlySet<UnitResult['how']> = new Set<UnitResult['how']>(['own', 'seed', 'passive', 'dedicated', 'passive-low']);

export interface AreaOutcome {
  area: string;
  /** Per lane (track id, or '' for a course without tracks): the area level, null = just starting / nothing placed. */
  level: Record<string, number | null>;
  /** Per lane: the level without the cap of a unit that was asked and missed (just starting, or passive-low), where that lowered it. */
  open?: Record<string, number>;
  /** The area has only "just starting" units. */
  just: boolean;
}

/**
 * Owner 2026-12-25: a sub-area that failed at its own first level ("just starting") caps its area one level below the level the area
 * first asks for it — up to there the area stands without it, above it the area would rise over a sub-area that did not. Never under
 * Level 0 (the area has takes that placed it). Null: the sub-area is never asked for.
 */
export const justCap = (u: Pick<TestUnit, 'levels' | 'first' | 'gates'>): number | null => (u.gates && u.levels.length ? Math.max(0, Math.max(u.levels[0], u.first ?? u.levels[0]) - 1) : null);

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
    /** The lowest level of the units the test heard (`missed`: with the ones asked and missed too), the shared ones capping a track. */
    const lowestOf = (lane: readonly TestUnit[], missed: boolean): number | null => {
      const placed = (us: readonly TestUnit[]) => us.flatMap((u) => {
        const r = results[u.key];
        return r && HEARD.has(r.how) && (missed || r.how !== 'passive-low') && r.level !== null ? [r.level] : [];
      });
      const m = lowest(placed(lane));
      const s = lowest(placed(inArea.filter((u) => u.track === null)));
      return m !== null && s !== null && inArea.some((u) => u.track !== null) ? Math.min(m, s) : m;
    };
    const level: Record<string, number | null> = {};
    const open: Record<string, number> = {};
    for (const t of tracks.length ? tracks : ['']) {
      const lane = inArea.filter((u) => u.track === null || u.track === t);
      let m = lowestOf(lane, true);
      // (never under the area's lowest content level: what was placed stays placed)
      const caps = lane.filter((u) => results[u.key]?.how === 'just').map(justCap).filter((x): x is number => x !== null);
      const free = snap(lowestOf(lane, false));
      if (m !== null && caps.length) m = Math.min(m, Math.max(Math.min(...caps), Math.min(...levelsWithContent)));
      level[t] = snap(m);
      if (free !== null && free !== level[t]) open[t] = free;
    }
    const just = inArea.every((u) => !results[u.key] || results[u.key].how === 'just' || !HEARD.has(results[u.key].how)) && inArea.some((u) => results[u.key]?.how === 'just');
    return { area, level, ...(Object.keys(open).length ? { open } : {}), just };
  });
}
