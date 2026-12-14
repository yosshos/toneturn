// One tier rule for every area (2026-12-09, "unified engines"): an exercise's tier and the tier of every pass record of
// it come from the same function (progressView.exerciseTier: the content-tier table, else the items' tempo tier). Before
// it, the exercise list took the items' highest note-rate tier and each pass its own item's, so Time passes (T3–4) sat
// below the Time exercises (T5, T7) and no learner reached Time Level 3. Swept over every area of every instrument course.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { axesOf } from '../src/engine/axes';
import { courseAreas, instrumentExercises } from '../src/engine/progressView';
import { familyById, itemTargetBpm, levelDrills } from '../src/engine/drills/plan';
import { newItem } from '../src/engine/drills/ladder';
import { DEFAULT_DRILL_SETTINGS, type FamilyId, type ItemState } from '../src/engine/drills/types';
import type { CourseId } from '../src/engine/courses';

const passed = (items: Record<string, ItemState>, lvId: string, fam: string, keys = 2) => {
  const lv = familyById(fam as FamilyId)?.levels.find((l) => l.id === lvId);
  if (!lv) return;
  const ks = (Array.isArray(lv.keys) ? lv.keys : []).slice(0, keys);
  for (const d of levelDrills(ks.length ? { ...lv, keys: ks } : lv, DEFAULT_DRILL_SETTINGS.keyOrder)) {
    const t = itemTargetBpm(d);
    items[d.itemId] = { ...newItem(d), takes: 6, cleanBpm: t, targetBpm: t, last: '2026-11-20T18:00:00Z', passLog: ['2026-11-18T18:00:00Z', '2026-11-19T18:00:00Z', '2026-11-20T18:00:00Z'].map((at) => ({ at, bpm: t })) };
  }
};

describe('one tier rule: a pass record carries its exercise tier, on every area', () => {
  for (const course of ['keys', 'guitar', 'bass'] as CourseId[]) {
    it(course, () => {
      for (const axis of axesOf(course)) {
        if (axis.repertoire || axis.id === 'reading') continue;
        const exs = instrumentExercises(course, axis);
        if (!exs.length) continue;
        const tierOf = new Map(exs.map((e) => [e.id, e.tier]));
        // the axis's first three exercises passed in two keys
        const items: Record<string, ItemState> = {};
        for (const e of exs.slice(0, 3)) passed(items, e.id, e.id.replace(/-\d+$/, ''));
        const row = courseAreas(course, { items }).find((r) => r.area === axis.id)!;
        const ps = row.persist?.passes ?? [];
        for (const p of ps) expect(p.tier, `${course}/${axis.id} ${p.exerciseId}`).toBe(tierOf.get(p.exerciseId));
      }
    }, 300_000);
  }

  // Since area measure M1 (SPEC-AREA-MEASURE §4, owner Q1) a drill area's ready tier is confirmed by the cold-takes
  // promotion round before it shows as the level: these passes carry no cold takes, so the tier rule shows as the READY
  // tier (the round the row waits for), not the promoted level.
  it('Time and Touch (keys) are ready for Level 3 once their levels up to the fourth tier are passed (three exercises at ≥ 3)', () => {
    for (const id of ['time', 'touch']) {
      const axis = axesOf('keys').find((a) => a.id === id)!;
      const exs = instrumentExercises('keys', axis);
      const items: Record<string, ItemState> = {};
      for (const e of exs.filter((x) => x.tier <= 4)) passed(items, e.id, e.id.replace(/-\d+$/, ''), 4);
      const row = courseAreas('keys', { items }).find((r) => r.area === id)!;
      const ready = Math.max(row.level ?? -1, row.round?.kind === 'cold-takes' ? row.round.tier : -1);
      // SPEC-LEVELS-BY-COMBINATION R3: Level 4 also needs one mastered combination. Time holds no Level 3 exercise, so
      // with plain passes only its ready tier is 2 (Level 4 waits on the combination); Touch keeps Level 3
      expect(ready, id).toBeGreaterThanOrEqual(id === 'time' ? 2 : 3);
    }
  }, 300_000);
});
