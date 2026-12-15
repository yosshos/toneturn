// The cold-takes promotion round (docs/SPEC-AREA-MEASURE.md §4, §3.3; owner Q1): for Technique and the drill-content
// areas, a ready tier t is confirmed by 3 takes of 3 DIFFERENT exercises the learner has passed at tiers ≥ t (≥ 1 at
// exactly t; ≥ 2 keys where keyed; Technique: from ≥ 2 sub-areas), each that exercise's first take of a session (cold:
// ≥ COLD_GAP_H after its last take), at ≥ 95 % of its target (`rungBpm` for a rung); ≥ 2 of the 3 clean. Technique
// (§3.3): ≥ 1 take from each of the two highest sub-areas (`needSubs`), the third from any.
//
// SKILLS-FIX §1.6 (B1, owner Q2): the round is no longer read from the logs. A try is the announced round record
// (promotion.ts `recordTries`); `validComposition` is the composition rule its counted takes must meet (the planner
// composes by the same rule, §1.3). The pass is ≥ 2 clean and none `not` (§1.7: the cold log carries the verdict now).
// `coldTakesOf` stays for the retry's fresh evidence (`coldFreshSince`) only. Pure.

import type { Drill, ItemState } from './drills/types';
import { itemTargetBpm } from './drills/plan';
import { PASS_SHARE } from './drills/ladder';
import { COLD_GAP_MS, type Session } from './measure/sessionsAdapter';

/** The session a take belongs to: the last one starting at or before it (a take logged past the session's last stored
 *  time still belongs to it; −1 before the first). */
const sessionIndex = (sessions: readonly Session[], at: number): number => {
  let i = -1;
  for (let k = 0; k < sessions.length && sessions[k].start <= at; k++) i = k;
  return i;
};
import { rungBpm, rungId, rungTiersOf } from './techniqueAreas';
import type { CourseId } from './courses';
import { ROUND_CLEAN, ROUND_TAKES } from './promotion';

export { ROUND_CLEAN, ROUND_TAKES };

/** One cold take as round evidence: the exercise it stands for (its highest tier reached at that tempo). */
export interface ColdTake {
  exerciseId: string;
  tier: number;
  key: number | null;
  at: number;
  clean: boolean;
}

/** The cold takes of an area's played items (`levelId` with its content `tier`; Technique rungs when `rungs`). */
export function coldTakesOf(course: CourseId, played: readonly { st: ItemState; levelId: string; drill: Drill; tier: number }[], rungs = false): ColdTake[] {
  const out: ColdTake[] = [];
  for (const m of played) {
    const target = itemTargetBpm(m.drill);
    const rts = rungs ? rungTiersOf(course, m.levelId, m.tier) : [];
    const k = m.drill.tonic ? m.drill.tonic.key : m.drill.spec.key;
    const key = ((k % 12) + 12) % 12;
    for (const c of m.st.cold ?? []) {
      if (c.gap !== null && c.gap < COLD_GAP_MS) continue;
      let ex: { id: string; tier: number } | null = c.bpm >= PASS_SHARE * target - 1e-9 ? { id: m.levelId, tier: m.tier } : null;
      for (const t of rts) if (c.bpm >= PASS_SHARE * rungBpm(m.drill, t) - 1e-9) ex = { id: rungId(m.levelId, t), tier: t };
      if (ex) out.push({ exerciseId: ex.id, tier: ex.tier, key, at: Date.parse(c.at), clean: c.clean });
    }
  }
  return out.sort((a, b) => a.at - b.at);
}

export interface ColdRoundOpts {
  /** The passed exercises (sticky records) with their tiers. */
  passed: ReadonlyMap<string, number>;
  /** The area is keyed (≥ 2 keys needed among the 3 takes). */
  keyed: boolean;
  /** Technique: the exercise's sub-area, and the sub-areas each needing ≥ 1 of the 3 takes (the two highest, §3.3). */
  subOf?: (exerciseId: string) => string;
  needSubs?: readonly string[];
  /** SPEC-PRACTICE-BY-SUBAREA §4.3 (round composition): a take counts toward the tier-t round only in a key of its
   *  sub-area's key set for t (practice/keyState.ts `roundKeyOk`); absent = any key. */
  keyOk?: (exerciseId: string, t: number, key: number | null) => boolean;
}

/**
 * SKILLS-FIX §1.3 the cold-takes composition, the one rule the planner composes by and the record reader checks
 * (`recordTries`' `validate`): the round's first ROUND_TAKES counted takes are of ROUND_TAKES different exercises, each
 * passed at ≥ t and taken at ≥ t, ≥ 1 at exactly t, ≥ 2 keys where keyed, each in a key of its sub-area's key set for t
 * (`keyOk`), and Technique's `needSubs` each covered. Pure.
 */
export function validComposition(takes: readonly { exerciseId: string; tier?: number; key: number | null }[], t: number, o: ColdRoundOpts): boolean {
  if (takes.length < ROUND_TAKES) return false;
  const xs = takes.slice(0, ROUND_TAKES);
  const tierOf = (x: (typeof xs)[number]) => x.tier ?? t;
  if (new Set(xs.map((x) => x.exerciseId)).size < ROUND_TAKES) return false;
  if (xs.some((x) => tierOf(x) < t || (o.passed.get(x.exerciseId) ?? -1) < t)) return false;
  if (o.keyOk && xs.some((x) => !o.keyOk!(x.exerciseId, t, x.key))) return false;
  if (!xs.some((x) => tierOf(x) === t)) return false;
  if (o.keyed && new Set(xs.map((x) => x.key)).size < 2) return false;
  const need = o.subOf ? (o.needSubs ?? []) : [];
  return need.every((s) => xs.some((x) => o.subOf!(x.exerciseId) === s));
}

/** One candidate of a cold-takes round: a passed exercise in one passed key (`last` = that item's last take, ms; null =
 *  never on this device). */
export interface ColdCand {
  exerciseId: string;
  tier: number;
  key: number | null;
  last: number | null;
}

/** How many keys of one exercise, and how many candidates in all, the composer looks at (the most rested first). */
const KEYS_PER_EX = 4;
const CANDS_MAX = 40;
/** A round's spares (§1.3: ≤ 2). */
export const ROUND_SPARES = 2;

/**
 * SKILLS-FIX §1.3 step 3 the cold-takes round the planner serves, by the one rule the reader checks (`validComposition`):
 * ROUND_TAKES candidates of different exercises, each passed at ≥ t, ≥ 1 at exactly t, ≥ 2 keys where keyed, Technique's
 * `needSubs` each covered. Preference (AM §4): the key not played for longest first (never-played first), then the tier
 * nearest t, then the id (deterministic). `first` = an exercise that must be in the round and lead it (§1.5 rule 4, the
 * learner's pick). Then ≤ ROUND_SPARES spares, each a further exercise that keeps the composition valid when swapped for
 * ANY one item. Null = no valid round from these candidates (nothing is served). Pure.
 */
export function composeColdRound<C extends ColdCand>(cands: readonly C[], t: number, o: ColdRoundOpts & { first?: string }): { items: C[]; spares: C[] } | null {
  const rest = (c: C) => (c.last === null ? -Infinity : c.last);
  const sorted = cands
    .filter((c) => c.tier >= t && (o.passed.get(c.exerciseId) ?? -1) >= t)
    .sort((a, b) => rest(a) - rest(b) || a.tier - t - (b.tier - t) || (a.exerciseId < b.exerciseId ? -1 : a.exerciseId > b.exerciseId ? 1 : 0) || (a.key ?? -1) - (b.key ?? -1));
  const perEx = new Map<string, number>();
  const pool: C[] = [];
  for (const c of sorted) {
    const n = perEx.get(c.exerciseId) ?? 0;
    if (n >= KEYS_PER_EX) continue;
    perEx.set(c.exerciseId, n + 1);
    pool.push(c);
  }
  // the learner's pick keeps its place even past the cap
  const head = o.first ? pool.filter((c) => c.exerciseId === o.first) : [];
  const xs = [...head, ...pool.filter((c) => c.exerciseId !== o.first)].slice(0, Math.max(CANDS_MAX, head.length + ROUND_TAKES));
  // the cut never drops the exercises at exactly t: a valid round holds ≥ 1 of them, and the most rested candidates (the
  // order above) can all sit above t when an area has many passed exercises there (a Touch round at Level 2 for a learner
  // holding passes at 4–8: its one tier-2 cell was cut and no round could be composed)
  if (!xs.some((c) => c.tier === t)) xs.push(...pool.filter((c) => c.tier === t && !xs.includes(c)).slice(0, 2 * KEYS_PER_EX));
  const ok = (ys: readonly C[]) => validComposition(ys, t, o);
  let items: C[] | null = null;
  const n = xs.length;
  for (let i = 0; i < n && !items; i++) {
    if (o.first && xs[i].exerciseId !== o.first) break;
    for (let j = i + 1; j < n && !items; j++) {
      if (xs[j].exerciseId === xs[i].exerciseId) continue;
      for (let k = j + 1; k < n; k++) {
        if (xs[k].exerciseId === xs[i].exerciseId || xs[k].exerciseId === xs[j].exerciseId) continue;
        if (ok([xs[i], xs[j], xs[k]])) {
          items = [xs[i], xs[j], xs[k]];
          break;
        }
      }
    }
  }
  if (!items) return null;
  const used = new Set(items.map((c) => c.exerciseId));
  const spares: C[] = [];
  for (const c of xs) {
    if (spares.length >= ROUND_SPARES) break;
    if (used.has(c.exerciseId)) continue;
    if (!items.every((_, i) => ok(items!.map((x, j) => (j === i ? c : x))))) continue;
    spares.push(c);
    used.add(c.exerciseId);
  }
  return { items, spares };
}
/** §2.5 fresh evidence for a drill-area retry: ≥ 1 clean cold take at tier ≥ t in each of 2 sessions between the failed
 *  round and the next one. */
export const coldFreshSince = (takes: readonly ColdTake[], sessions: readonly Session[]) => (t: number, from: number, to: number): boolean =>
  new Set(takes.filter((x) => x.clean && x.tier >= t && x.at > from && x.at < to).map((x) => sessionIndex(sessions, x.at))).size >= 2;
