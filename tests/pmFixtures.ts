// Shared fixtures for the progress-model screen tests (tests/pmScreens.test.ts, tests/pmGuards.test.ts): real catalogue
// items passed at their target (the A4 level pass: 3 clean takes at the target on 3 days), so Stage A ranks them.
import { familyById, itemTargetBpm, levelDrills } from '../src/engine/drills/plan';
import { DEFAULT_DRILL_SETTINGS, type FamilyId, type ItemState, type Verdict } from '../src/engine/drills/types';
import { roundRid, type RoundKind, type RoundRecord, type RoundStatus } from '../src/engine/promotion';
import type { AxisStore } from '../src/engine/progressSources';
import type { CourseId } from '../src/engine/courses';

/** `keys` items of a family's level `lvN`, passed at the target (or only played, `played: true`). */
/** `last`: the day of the item's last take (a later one rests less, so a cold-takes round serves it after the older ones). */
export function passItems(fam: string, lvN: number, keys: number, played = false, cold?: { i: number; at: string }, last = '2026-11-20T10:00:00Z'): Record<string, ItemState> {
  const lv = familyById(fam as FamilyId)!.levels[lvN];
  const ds = levelDrills(lv, DEFAULT_DRILL_SETTINGS.keyOrder).slice(0, keys);
  const out: Record<string, ItemState> = {};
  for (const [i, d] of ds.entries()) {
    const t = itemTargetBpm(d);
    const bpm = played ? Math.round(t * 0.6) : t;
    out[d.itemId] = {
      itemId: d.itemId, family: d.spec.family, key: d.spec.key, hands: d.spec.hands, takes: 5, cleanBpm: bpm, goalBpm: t, targetBpm: t, streak: 0, fails: 0,
      ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 1 }, last, history: [{ at: last, bpm, cv: 0 }],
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
/** SPEC-LEVELS-BY-COMBINATION R3: from Level 4 a sub-area needs one mastered combination — the first drill of a level
 *  with one value (`:x-<short>-<value>`), clean at the base's target in 2 sessions. */
export function comboItem(fam: string, lvN: number, suffix = ':x-artic-staccato'): Record<string, ItemState> {
  const d = levelDrills(familyById(fam as FamilyId)!.levels[lvN], DEFAULT_DRILL_SETTINGS.keyOrder)[0];
  const t = itemTargetBpm(d);
  const id = `${d.itemId}${suffix}`;
  const h = ['2026-11-19T10:00:00Z', '2026-11-20T10:00:00Z'].map((at) => ({ at, bpm: t, cv: 0 }));
  return { [id]: { itemId: id, family: d.spec.family, key: d.spec.key, hands: d.spec.hands, takes: 4, cleanBpm: t, goalBpm: t, targetBpm: t, streak: 0, fails: 0, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 1 }, last: h[1].at, history: h, passLog: h.map(({ at, bpm }) => ({ at, bpm })) } as unknown as ItemState };
}
const LATER = '2026-11-21T10:00:00Z';
/** The index of a level id in its family (passItems takes the index). */
export const levelIdx = (fam: string, id: string): number => familyById(fam as FamilyId)!.levels.findIndex((l) => l.id === id);
export const PIANO_ITEMS: Record<string, ItemState> = {
  // the arpeggio passes sit at Levels 4–6: R3's mastered combination keeps Arpeggios at Level 4
  ...comboItem('arpeggios', 6),
  ...passItems('scales', 3, ALL, false, COLD(0, 0)),
  ...passItems('scales', 4, ALL),
  ...passItems('scales', 5, ALL),
  ...passItems('arpeggios', 3, ALL, false, COLD(1, 1)),
  ...passItems('arpeggios', 4, ALL, false, COLD(2, 2)),
  ...passItems('arpeggios', 6, ALL),
  // owner 2026-12-15 (D1 for Technique too): a Technique level also needs its Independence sub-areas (fingers, hands),
  // so the learner holds them at Level 2 as well (fingers-4 / fingers-5 / fingers-6, k-indep-10 for the minors, k-keyx-5)
  ...passItems('fingers', levelIdx('fingers', 'fingers-4'), ALL, false, undefined, LATER),
  ...passItems('fingers', levelIdx('fingers', 'fingers-5'), ALL, false, undefined, LATER),
  ...passItems('fingers', levelIdx('fingers', 'fingers-6'), ALL, false, undefined, LATER),
  ...passItems('k-keyx', levelIdx('k-keyx', 'k-keyx-5'), ALL, false, undefined, LATER),
  ...passItems('k-indep', levelIdx('k-indep', 'k-indep-10'), ALL, false, undefined, LATER),
  // owner 2026-12-20 (area-level-min-rule): Technique is the MINIMUM of its required sub-areas, so Hands apart must hold its own
  // Level 2 too: its Level 2 step k-keyx-5 above and the two more exercises at or above Level 2
  // that Level 2 asks for (k-indep-6, k-keyx-3: Level 3 material, credited down)
  ...passItems('k-indep', levelIdx('k-indep', 'k-indep-6'), ALL, false, undefined, LATER),
  ...passItems('k-keyx', levelIdx('k-keyx', 'k-keyx-3'), ALL, false, undefined, LATER),
  ...passItems('cadences', 0, 4),
  ...passItems('k-rhythm', 0, 3),
};
/** SKILLS-FIX §1.6: an announced round record (the only try), its counted takes `[exerciseId, key, tier, at, verdict]`. */
export function roundRec(course: CourseId, area: string, t: number, takes: readonly [string, number | null, number, string, Verdict][], status: RoundStatus = 'passed', kind: RoundKind = 'cold-takes'): RoundRecord {
  const ats = takes.map((x) => Date.parse(x[3]));
  const startedAt = ats.length ? Math.min(...ats) : 0;
  return {
    id: roundRid('fixture', course, area, startedAt), course, area, t, kind, deviceId: 'fixture', startedAt, status, retry: false, shown: false, v: 1,
    takes: takes.map(([exerciseId, key, tier, at, verdict]) => ({ exerciseId, key, tier, at: Date.parse(at), verdict })),
  };
}
/** An `AxisStore` holding only round records (no stored levels or passes). */
export function roundStore(recs: readonly RoundRecord[]): AxisStore {
  return {
    rankHW: () => null, shownHW: () => null, barHW: () => null, courseHW: () => null, placedTier: () => null, passes: () => [],
    roundRecords: (c, a) => recs.filter((r) => r.course === c && r.area === a),
  };
}
const keyOfItem = (fam: string, lvN: number, i: number): number => {
  const st = Object.values(passItems(fam, lvN, i + 1))[i];
  return (((st.key ?? 0) % 12) + 12) % 12;
};
/** The cold-takes round of PIANO_ITEMS' Technique, announced on 2026-11-22 (3 exercises, 2 sub-areas, 2 keys, all clean). */
export const PIANO_ROUNDS: RoundRecord[] = [
  roundRec('keys', 'technique', 2, [
    ['scales-4', keyOfItem('scales', 3, 0), 2, '2026-11-22T10:00:00Z', 'clean'],
    ['arpeggios-4', keyOfItem('arpeggios', 3, 1), 2, '2026-11-22T10:01:00Z', 'clean'],
    ['arpeggios-5', keyOfItem('arpeggios', 4, 2), 2, '2026-11-22T10:02:00Z', 'clean'],
  ]),
];
export const PIANO_AXIS: AxisStore = roundStore(PIANO_ROUNDS);
/** Practised but nothing passed (the zero fixture, G3-z). */
export const PLAYED_ITEMS: Record<string, ItemState> = { ...passItems('scales', 0, 3, true) };
