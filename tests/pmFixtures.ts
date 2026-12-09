// Shared fixtures for the progress-model screen tests (tests/pmScreens.test.ts, tests/pmGuards.test.ts): real catalogue
// items passed at their target (the A4 level pass: 3 clean takes at the target on 3 days), so Stage A ranks them.
import { familyById, itemTargetBpm, levelDrills } from '../src/engine/drills/plan';
import { DEFAULT_DRILL_SETTINGS, type FamilyId, type ItemState } from '../src/engine/drills/types';

/** `keys` items of a family's level `lvN`, passed at the target (or only played, `played: true`). */
export function passItems(fam: string, lvN: number, keys: number, played = false): Record<string, ItemState> {
  const lv = familyById(fam as FamilyId)!.levels[lvN];
  const ds = levelDrills(lv, DEFAULT_DRILL_SETTINGS.keyOrder).slice(0, keys);
  const out: Record<string, ItemState> = {};
  for (const d of ds) {
    const t = itemTargetBpm(d);
    const bpm = played ? Math.round(t * 0.6) : t;
    out[d.itemId] = {
      itemId: d.itemId, family: d.spec.family, key: d.spec.key, hands: d.spec.hands, takes: 5, cleanBpm: bpm, goalBpm: t, targetBpm: t, streak: 0, fails: 0,
      ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 1 }, last: '2026-11-20T10:00:00Z', history: [{ at: '2026-11-20T10:00:00Z', bpm, cv: 0 }],
      passLog: [{ at: '2026-11-18T10:00:00Z', bpm }, { at: '2026-11-19T10:00:00Z', bpm }, { at: '2026-11-20T10:00:00Z', bpm }],
    } as unknown as ItemState;
  }
  return out;
}

/** A piano learner: Technique ranked at Level 2 (scales-4 / -5 and arpeggios-4, content tier 2, passed in 6 keys), Time
 *  and Harmony started. */
export const PIANO_ITEMS: Record<string, ItemState> = { ...passItems('scales', 3, 6), ...passItems('scales', 4, 6), ...passItems('arpeggios', 3, 6), ...passItems('cadences', 0, 4), ...passItems('k-rhythm', 0, 3) };
/** Practised but nothing passed (the zero fixture, G3-z). */
export const PLAYED_ITEMS: Record<string, ItemState> = { ...passItems('scales', 0, 3, true) };
