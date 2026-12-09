// SPEC-REPERTOIRE-READING §4.2 the Reading promotion round's excerpts: four never-seen patterns at >= the round's tier,
// each a reading family's item (so its first take is a fresh sight attempt), never a pattern already played.
import { describe, expect, it } from 'vitest';
import { READ_ROUND_SIZE, readingRoundDrills, readingTierOf } from '../src/engine/progressView';
import { patternIdOf } from '../src/engine/channelPlan';
import { READ_FAMILIES } from '../src/engine/drills/channel';
import { DEFAULT_DRILL_SETTINGS, type ItemState } from '../src/engine/drills/types';

const order = DEFAULT_DRILL_SETTINGS.keyOrder;

describe('reading round excerpts (§4.2)', () => {
  for (const [course, tier] of [['keys', 2], ['keys', 5], ['guitar', 1]] as const)
    it(`${course} at Level ${tier}: four unseen reading excerpts at or above the tier`, () => {
      const ds = readingRoundDrills(course, {}, tier, order, '2026-12-09');
      expect(ds).toHaveLength(READ_ROUND_SIZE);
      expect(new Set(ds.map((d) => patternIdOf(d.itemId))).size).toBe(READ_ROUND_SIZE);
      for (const d of ds) {
        expect(READ_FAMILIES.has(String(d.spec.family))).toBe(true);
        expect(readingTierOf(course, String(d.spec.family), d.itemId)).toBeGreaterThanOrEqual(tier);
      }
    });
  it('no round when fewer than four unseen patterns exist at the tier (guitar Level 6: no reading level at or above it in content tiers, SPEC-AREA-MEASURE D5)', () => {
    expect(readingRoundDrills('guitar', {}, 6, order, '2026-12-09')).toEqual([]);
  });
  it('never a pattern already played; another day gives other excerpts', () => {
    const a = readingRoundDrills('keys', {}, 3, order, '2026-12-09');
    const items: Record<string, ItemState> = Object.fromEntries(a.map((d) => [d.itemId, { itemId: d.itemId, family: d.spec.family, key: d.spec.key, takes: 1 } as unknown as ItemState]));
    const b = readingRoundDrills('keys', items, 3, order, '2026-12-09');
    expect(b).toHaveLength(READ_ROUND_SIZE);
    const seen = new Set(a.map((d) => patternIdOf(d.itemId)));
    for (const d of b) expect(seen.has(patternIdOf(d.itemId))).toBe(false);
    const c = readingRoundDrills('keys', {}, 3, order, '2026-12-10');
    expect(c.map((d) => d.itemId)).not.toEqual(a.map((d) => d.itemId));
  });
});
