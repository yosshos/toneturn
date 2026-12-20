// Walk 2026-12-20, finding 8: a Level 2 "five-finger melody" showed 4 staves with a key signature, mordents, a turn and a trill.
// Cause: the excerpt step (engine/reading/ladder.ts pickLadderExcerpt) took any written reading exercise of ANY level as a
// source (the pool is every k-read level in every key; only library pieces were held to the item's level window). A Level 1-2
// item could show the Level 12 written-out-ornaments exercise. An exercise now serves only items of its own reading level.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { familyById, levelDrills } from '../src/engine/drills/plan';
import { generate } from '../src/engine/drills/generate';
import { DEFAULT_DRILL_SETTINGS, type DrillSpec } from '../src/engine/drills/types';
import { readingItemPassage, readingLevelOfKind } from '../src/engine/reading/itemPassage';
import { pickLadderExcerpt } from '../src/engine/reading/ladder';

const levels = familyById('k-read')!.levels;
// the pool the app builds (ui/useReadingSources.ts readingExercises): every level, every key
const pool = levels.flatMap((lv) => levelDrills(lv, DEFAULT_DRILL_SETTINGS.keyOrder));
const byId = new Map(pool.map((d) => [d.itemId, d]));
const item = (kind: string, key: number, salt: string, hands: 'R' | 'L' = 'R') => {
  const spec = levels.flatMap((l) => l.specs).find((s) => s.kind === kind && s.hands === hands)!;
  return generate({ ...spec, key, salt } as DrillSpec);
};

describe('an excerpt from an exercise is of the item\'s own reading level', () => {
  it('the pool does hold higher-level written passages (ornaments, 3/4): the cause is real', () => {
    expect(pool.some((d) => (d.ornaments?.length ?? 0) > 0)).toBe(true);
    expect(pool.some((d) => (d.meter || 4) === 3)).toBe(true);
  });
  for (const kind of ['kr-five', 'kr-five8', 'kr-shift', 'kr-acc']) {
    it(`${kind}: whatever the salt and key, the source exercise is at level ${readingLevelOfKind(kind)}, 4/4 or its own meter, no written ornaments below their level`, () => {
      const level = readingLevelOfKind(kind)!;
      let served = 0;
      for (let k = 0; k < 12; k++)
        for (let s = 0; s < 25; s++) {
          const d = item(kind, k, `walk.${s}.${k}`);
          const r = readingItemPassage(d, { exercises: pool, own: new Set(), seen: new Set() });
          if (!r.source?.startsWith('ex:')) continue;
          served++;
          const src = byId.get(r.source.slice(3))!;
          expect(readingLevelOfKind(String(src.spec.kind)), `${kind} ${r.source}`).toBe(level);
          if (level < 4) expect(r.drill.ornaments?.length ?? 0, `${kind} ${r.source}`).toBe(0);
        }
      expect(served, `${kind}: exercises are still served`).toBeGreaterThan(0);
    });
  }
  it('pickLadderExcerpt itself: a level 1 pick from the whole pool is never a higher level\'s exercise', () => {
    for (let s = 0; s < 40; s++) {
      const p = pickLadderExcerpt({ level: 1, stage: 'a', key: s % 12, salt: `x${s}`, exercises: pool, own: new Set(), seen: new Set() });
      if (!p) continue;
      expect(readingLevelOfKind(String(byId.get(p.source.slice(3))!.spec.kind))).toBe(1);
    }
  });
});
