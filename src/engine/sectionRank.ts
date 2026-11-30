// Progress per course section (2026-11-29, owner: "the Skill Map shows only Time although I practised scales yesterday";
// "show something more encouraging, like progress per area"). The radar used the share of ALL a section's levels passed
// (technique: 1 of 171 = 0.6 %, drawn as nothing). A section now has a RANK — the coach's T tier (tiers.ts playerTier:
// the highest tier played clean at its target in two keys or more; "Grade 1", "Grades 2–3" …) — and a bar to the next
// tier (promotion, never a full bar below the top). The radar draws the same: (tier + 1 + into) / (top + 1). Pure.

import type { CourseId } from './courses';
import { DEFAULT_DRILL_SETTINGS, type Drill, type FamilyId, type ItemState } from './drills/types';
import { familyById, itemTargetBpm, levelDrills } from './drills/plan';
import { courseTopTier, itemTier, playerTier } from './drills/tiers';
import { itemStatus } from './drills/itemStatus';
import { channelAxisValue, timingScore, type CourseSection } from './courseSections';

export interface SectionRank {
  id: string;
  label: string;
  /** Any item of the section played. */
  started: boolean;
  /** The T tier reached (−1 = started, nothing at its target in two keys yet). */
  tier: number;
  /** The tier the bar leads to (null at the top). */
  next: number | null;
  /** 0..1 of the way to `next` (never 1 below the top). */
  into: number;
  /** The radar's value, 0..1 (null = not started / not measured). */
  v: number | null;
  /** Items played in the section. */
  played: number;
  /** Items whose best clean tempo this week beat their best from before it. */
  weekBests: number;
  /** Items by the one status rule (itemStatus): almost at the target, closed. */
  almost: number;
  closed: number;
}

const DAY = 86400000;

/** Best tempo share per key toward a tier (cleanBpm ÷ 97 % of the target, capped at 1), over drills at that tier or above. */
function shareToward(drills: Drill[], items: Record<string, ItemState>, t: number): number {
  const byKey = new Map<number, number>();
  for (const d of drills) {
    const st = items[d.itemId];
    if (!st || !(st.cleanBpm > 0) || itemTier(d) < t) continue;
    const target = itemTargetBpm(d);
    if (!(target > 0)) continue;
    const k = d.tonic ? d.tonic.key : d.spec.key;
    byKey.set(k, Math.max(byKey.get(k) ?? 0, Math.min(1, st.cleanBpm / (0.97 * target))));
  }
  const top = [...byKey.values()].sort((a, b) => b - a).slice(0, 2);
  return (top.reduce((a, b) => a + b, 0)) / 2;
}

/** Items that set a new best this week (a clean tempo in the last 7 days above every earlier day's). */
export function weekBestsOf(items: Iterable<ItemState>, now: number): number {
  const from = now - 7 * DAY;
  let n = 0;
  for (const st of items) {
    const h = st.history ?? [];
    const before = h.filter((x) => Date.parse(x.at) < from).reduce((a, x) => Math.max(a, x.bpm), 0);
    const week = h.filter((x) => Date.parse(x.at) >= from).reduce((a, x) => Math.max(a, x.bpm), 0);
    if (before > 0 && week > before) n++;
  }
  return n;
}

/** A family's drills in the default key order, generated once (catalogue content never changes at run time): the
 *  ranks no longer regenerate them on every render (0.151.1, Today's new daily workout reads the ranks). */
const FAMILY_DRILLS = new Map<string, Drill[]>();
function familyDrills(f: string): Drill[] {
  let ds = FAMILY_DRILLS.get(f);
  if (!ds) FAMILY_DRILLS.set(f, (ds = familyById(f as FamilyId)?.levels.flatMap((l) => levelDrills(l, DEFAULT_DRILL_SETTINGS.keyOrder)) ?? []));
  return ds;
}

/** Every section's rank, bar and radar value. Only the families with played items are expanded (fast on a phone). */
export function sectionRanks(course: CourseId, secs: CourseSection[], items: Record<string, ItemState>, lang: 'he' | 'en', now = Date.now()): SectionRank[] {
  const top = courseTopTier(course);
  const playedFam = new Map<string, ItemState[]>();
  for (const st of Object.values(items)) if (st && st.takes > 0) (playedFam.get(String(st.family)) ?? playedFam.set(String(st.family), []).get(String(st.family))!).push(st);
  const allFams = new Set(secs.flatMap((s) => s.families));
  const out = secs.map((sec): SectionRank => {
    const fams = sec.families.filter((f) => playedFam.has(f));
    const mine = fams.flatMap((f) => playedFam.get(f)!);
    const drills = fams.flatMap((f) => familyDrills(f)).filter((d) => items[d.itemId]);
    const started = mine.length > 0;
    let tier = -1;
    let next: number | null = null;
    let into = 0;
    if (started) {
      tier = Math.min(top, playerTier(drills, items));
      const floor = drills.length ? Math.min(...drills.map(itemTier)) : 0;
      next = tier >= top ? null : tier < 0 ? floor : tier + 1;
      into = next === null ? 1 : Math.min(0.99, shareToward(drills, items, next));
    }
    const base = started ? (Math.max(0, tier + 1) + (next === null ? 0 : into)) / (top + 1) : null;
    const timing = sec.timing ? timingScore(items, allFams) : null;
    const blended = base === null ? null : timing === null ? base : (base + timing) / 2;
    const v = sec.id === 'byear' ? channelAxisValue('ear', items, blended, allFams) : sec.id === 'reading' ? channelAxisValue('reading', items, blended, allFams) : blended;
    const status = mine.map((st) => ((st.targetBpm ?? 0) > 0 ? itemStatus(st, 0, st.targetBpm!) : 'learning'));
    return { id: sec.id, label: sec.name[lang], started, tier, next, into, v: v === null ? null : Math.max(0, Math.min(1, v)), played: mine.length, weekBests: weekBestsOf(mine, now), almost: status.filter((x) => x === 'almost').length, closed: status.filter((x) => x === 'closed').length };
  });
  // Time is measured in every take: a time section never played directly shows how steady the time is AT THE LEVEL
  // played (the timing score × the best other section), not a raw evenness score that dwarfs everything played.
  const best = Math.max(0, ...out.filter((r) => r.started).map((r) => r.v ?? 0));
  return out.map((r, i) => {
    if (r.started || !secs[i].timing) return r;
    const timing = timingScore(items, allFams);
    return timing === null || best === 0 ? r : { ...r, v: timing * best };
  });
}

/** "Grade 1", "Getting started" — a rank's name (the T scale, tiers.ts T_TIER_NAME). */
export { T_TIER_NAME } from './drills/tiers';
