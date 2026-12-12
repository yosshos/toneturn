// Shared fixtures for the progress-model screen tests (tests/pmScreens.test.ts, tests/pmGuards.test.ts): real catalogue
// items passed at their target (the A4 level pass: 3 clean takes at the target on 3 days), so Stage A ranks them.
import { familyById, itemTargetBpm, levelDrills } from '../src/engine/drills/plan';
import { DEFAULT_DRILL_SETTINGS, type FamilyId, type ItemState } from '../src/engine/drills/types';

/** `keys` items of a family's level `lvN`, passed at the target (or only played, `played: true`). */
export function passItems(fam: string, lvN: number, keys: number, played = false, cold?: { i: number; at: string }): Record<string, ItemState> {
  const lv = familyById(fam as FamilyId)!.levels[lvN];
  const ds = levelDrills(lv, DEFAULT_DRILL_SETTINGS.keyOrder).slice(0, keys);
  const out: Record<string, ItemState> = {};
  for (const [i, d] of ds.entries()) {
    const t = itemTargetBpm(d);
    const bpm = played ? Math.round(t * 0.6) : t;
    out[d.itemId] = {
      itemId: d.itemId, family: d.spec.family, key: d.spec.key, hands: d.spec.hands, takes: 5, cleanBpm: bpm, goalBpm: t, targetBpm: t, streak: 0, fails: 0,
      ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 1 }, last: '2026-11-20T10:00:00Z', history: [{ at: '2026-11-20T10:00:00Z', bpm, cv: 0 }],
      passLog: [{ at: '2026-11-18T10:00:00Z', bpm }, { at: '2026-11-19T10:00:00Z', bpm }, { at: '2026-11-20T10:00:00Z', bpm }],
      // SPEC-AREA-MEASURE §4: a cold first take of a later session (the cold-takes promotion round's evidence)
      ...(cold && cold.i === i ? { cold: [{ at: cold.at, bpm, clean: true, gap: 2 * 86_400_000 }] } : {}),
    } as unknown as ItemState;
  }
  return out;
}

/** A piano learner: Technique ranked (scales and arpeggios passed in every key and hand: since B7a, SPEC-PRACTICE-BY-SUBAREA Q13,
 *  a level also needs one pass in every key of its key set, and 6 fifths-up keys miss F and the Level 2 minors), Time
 *  and Harmony started. */
// Content tiers (SPEC-AREA-MEASURE D5): scales-4/5/6 and arpeggios-4/5/7 are Level 2 material, so Technique's two
// sub-areas Scales and Arpeggios each hold Level 2 (Technique = the 2nd best, §3.3), confirmed by a cold-takes round on
// 2026-11-22 (3 exercises, 2 sub-areas, 2 keys, all clean).
/** Every drill of the level (every key, every hand). */
const ALL = 999;
const COLD = (i: number, m: number) => ({ i, at: `2026-11-22T10:0${m}:00Z` });
export const PIANO_ITEMS: Record<string, ItemState> = {
  ...passItems('scales', 3, ALL, false, COLD(0, 0)),
  ...passItems('scales', 4, ALL),
  ...passItems('scales', 5, ALL),
  ...passItems('arpeggios', 3, ALL, false, COLD(1, 1)),
  ...passItems('arpeggios', 4, ALL, false, COLD(2, 2)),
  ...passItems('arpeggios', 6, ALL),
  ...passItems('cadences', 0, 4),
  ...passItems('k-rhythm', 0, 3),
};
/** Practised but nothing passed (the zero fixture, G3-z). */
export const PLAYED_ITEMS: Record<string, ItemState> = { ...passItems('scales', 0, 3, true) };
