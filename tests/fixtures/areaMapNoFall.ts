// am2-no-fall (docs/SPEC-SKILLS-FIX.md §2.5, chunk K1): a broad stored-only learner — one sticky pass record for every
// tiered level up to T4 in 5 keys, filed under the area the level counted in BEFORE K1 (3rds levels under Harmony; no
// record for k-switch / d-trade, which had no area) — and the area levels the engine shows for it. Imports only what
// existed before K1, so the same builder measured the floor at f8b1855d5.
import { families } from '../../src/engine/drills/plan';
import { contentTier } from '../../src/engine/contentTier';
import { axisOfFamily } from '../../src/engine/axes';
import { courseAreas } from '../../src/engine/progressView';
import { sourcesFromRows } from '../../src/engine/axisWrite';
import type { AxisRow } from '../../src/storage/axisRows';
import type { AxisPass } from '../../src/engine/axisRank';
import type { CourseId } from '../../src/engine/courses';

export const NO_FALL_NOW = new Date('2026-12-11T12:00:00Z');
const INST: Record<string, string> = { keys: 'piano', guitar: 'guitar', bass: 'bass', drums: 'drums' };

function oldArea(course: CourseId, fam: string, levelId: string): string | undefined {
  if (fam === 'k-switch' || fam === 'd-trade') return undefined;
  if (fam === 'k-sharm' || fam === 'g-harm') return 'harmony';
  return axisOfFamily(course, fam, levelId);
}

export function noFallRows(course: CourseId, shownHW?: Record<string, number>): Record<string, AxisRow> {
  const passes: Record<string, AxisPass[]> = {};
  let i = 0;
  for (const f of families(INST[course] as never))
    for (const lv of f.levels) {
      const area = oldArea(course, f.id, lv.id);
      const tier = contentTier(lv.id);
      if (!area || tier === null || tier > 4) continue;
      i++;
      for (const key of [0, 2, 4, 5, 7]) (passes[area] ??= []).push({ exerciseId: lv.id, tier, key, at: NO_FALL_NOW.getTime() - ((i % 20) + 1) * 86_400_000 });
    }
  return { [`ax:${course}:store`]: { kind: 'store', passes, ...(shownHW ? { shownHW } : {}) } };
}

export function noFallLevels(course: CourseId, shownHW?: Record<string, number>): Record<string, number | null> {
  const rows = courseAreas(course, sourcesFromRows({ rows: noFallRows(course, shownHW), items: {}, deviceId: 'test', now: NO_FALL_NOW }));
  return Object.fromEntries(rows.map((r) => [r.area, r.level]));
}
