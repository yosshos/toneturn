// Reviewer 3, 2026-12-25 (item 25): the first day's reading after a Level 6 placement was a five-finger melody for the left hand. The
// day's item is picked when Drills opens, and the level test opens inside Drills: it was picked for a reader of no known level,
// minutes before the test placed him, and kept for the day.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { excerptTier, sightForToday, type StoredSight } from '../src/engine/channelPlan';

import { newItem } from '../src/engine/drills/ladder';
import type { ItemState } from '../src/engine/drills/types';

const at = (tier: number | null, items: Record<string, ItemState> = {}, day = '2026-12-25') => ({ instrument: 'piano' as const, items, order: 'fifths-up' as const, key: 0, day, tier });

describe("the day's reading follows the placement", () => {
  it('picked before the level test, picked again once the test placed him, and then kept for the day', () => {
    for (const day of ['2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28'])
      for (const placed of [3, 4, 5, 6, 7]) {
        const morning = sightForToday(null, at(null, {}, day))!;
        expect(excerptTier(morning.drill, 'piano')).toBeLessThanOrEqual(1);
        const after = sightForToday(morning.keep, at(placed, {}, day))!;
        expect(after.keep, `${day} L${placed}`).not.toBeNull();
        expect(excerptTier(after.drill, 'piano'), `${day} L${placed}`).toBeGreaterThanOrEqual(placed - 1);
        const again = sightForToday(after.keep, at(placed, {}, day))!;
        expect(again.keep).toBeNull();
        expect(again.drill.itemId).toBe(after.drill.itemId);
      }
  });
  it("today's item already played stays today's; an old record without a level stays too", () => {
    const morning = sightForToday(null, at(null))!;
    const played = { [morning.drill.itemId]: { ...newItem(morning.drill), takes: 1 } };
    expect(sightForToday(morning.keep, at(6, played))).toMatchObject({ keep: null, done: true });
    const { tier: _tier, ...old } = morning.keep as StoredSight;
    void _tier;
    expect(sightForToday(old, at(6))!.keep).toBeNull();
  });
});
