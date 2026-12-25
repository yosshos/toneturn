// What a finished (or stopped) level test hands to the write path (docs/SPEC-LEVEL-TEST-ADAPTIVE.md v0.4 §6.1, §6.2):
// per touched area its level (the result.ts median, on the learner's main lane) and the measured probe count; per unit
// its placed level and how; the steps the test played clean. Generic: area, unit and family ids are data. Pure.

import type { TestUnit } from './types';
import { areaOutcomes, justCap } from './result';
import { resultsOf, type ResultHow, type TestState } from './run';

const PLACED: ReadonlySet<ResultHow> = new Set(['own', 'seed', 'agreed', 'passive', 'dedicated', 'passive-low']);

export interface UnitsRun {
  kind: 'units';
  /** The test's own id (TestState.seed): its parts are written one after another into the same record. */
  test?: string;
  /** Per touched area: its level on the main lane (null = just starting) and how many own probes measured it. */
  areas: { area: string; t: number | null; steps: number; /** The level without the cap of a sub-area asked and missed, where that lowered it. */ open?: number }[];
  /** Per unit with a result: where it is placed and the families of its steps up to that level. */
  units: { key: string; sub: string; area: string; level: number | null; how: ResultHow; /** Just starting: the level it caps its area at (result.ts justCap). */ cap?: number; probed: string[]; families: string[]; capped?: true; with?: string[]; /** §2.2: a prerequisite asked first (its top bounded by its dependents, `with`). */ pre?: true }[];
  /** Steps the test's own probes played clean (§6.1 per-level placed records). */
  clean: string[];
}

export const isPlacedHow = (h: ResultHow): boolean => PLACED.has(h);

/** §6.1: the run a test writes. `lane`: the learner's main track ('' without tracks). */
export function unitsRun(units: readonly TestUnit[], st: TestState, lane: string): UnitsRun {
  const res = resultsOf(st);
  const outcomes = areaOutcomes(units, res, [lane]);
  const probedOf = (key: string): string[] => (st.units[key]?.probes ?? []).filter((p) => !p.dedicated).map((p) => p.step);
  const areas = outcomes.map((o) => ({
    area: o.area,
    t: o.level[lane] ?? null,
    ...(o.open?.[lane] !== undefined ? { open: o.open[lane] } : {}),
    steps: units.filter((u) => u.area === o.area).reduce((n, u) => n + probedOf(u.key).length + (st.passive[u.key]?.length ?? 0), 0),
  }));
  const out: UnitsRun['units'] = [];
  for (const u of units) {
    const r = res[u.key];
    if (!r) continue;
    const level = r.level;
    const families = level === null || !isPlacedHow(r.how) ? [] : [...new Set(u.steps.filter((s) => s.level <= level).map((s) => s.family))].sort();
    out.push({ key: u.key, sub: u.sub, area: u.area, level, how: r.how, ...(r.how === 'just' && justCap(u) !== null ? { cap: justCap(u)! } : {}), probed: probedOf(u.key), families, ...(r.capped ? { capped: true as const } : {}), ...(r.with ? { with: r.with } : {}), ...(r.pre ? { pre: true as const } : {}) });
  }
  const clean = [...new Set(Object.values(st.units).flatMap((r) => r.probes.filter((p) => p.o === 'clean' && !p.dedicated).map((p) => p.step)))].sort();
  return { kind: 'units', test: st.seed, areas, units: out, clean };
}
