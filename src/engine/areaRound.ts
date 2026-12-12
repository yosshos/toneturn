// The cold-takes promotion round (docs/SPEC-AREA-MEASURE.md §4, §3.3; owner Q1): for Technique and the drill-content
// areas, a ready tier t is confirmed by 3 takes of 3 DIFFERENT exercises the learner has passed at tiers ≥ t (≥ 1 at
// exactly t; ≥ 2 keys where keyed; Technique: from ≥ 2 sub-areas), each that exercise's first take of a session (cold:
// ≥ COLD_GAP_H after its last take), at ≥ 95 % of its target (`rungBpm` for a rung); ≥ 2 of the 3 clean. Technique
// (§3.3): ≥ 1 take from each of the two highest sub-areas (`needSubs`), the third from any.
//
// The round is read from the logs like Reading's and Repertoire's (promotion.ts): the items' cold-take log
// (`ItemState.cold`, one entry per cold qualifying take with its tempo and clean flag) is the evidence, so practice that
// starts a later session with passed exercises cold IS the round; a round block only has to serve them first.
//
// Build note: the cold log keeps clean / not clean, not the three-way verdict, so "none not" (§4) cannot be checked
// yet; the pass reads "≥ 2 of 3 clean" (the stricter reading would need the verdict in the cold log, ladder.ts). Pure.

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
import type { RoundTry } from './promotion';

/** One cold take as round evidence: the exercise it stands for (its highest tier reached at that tempo). */
export interface ColdTake {
  exerciseId: string;
  tier: number;
  key: number | null;
  at: number;
  clean: boolean;
}

export const ROUND_TAKES = 3;
export const ROUND_CLEAN = 2;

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
  sessions: readonly Session[];
  /** SPEC-PRACTICE-BY-SUBAREA §4.3 (round composition): a take counts toward the tier-t round only in a key of its
   *  sub-area's key set for t (practice/keyState.ts `roundKeyOk`); absent = any key. */
  keyOk?: (exerciseId: string, t: number, key: number | null) => boolean;
}

/** §4 the cold-takes rounds for tier t after `after`: per session, the first takes of the first 3 qualifying exercises. */
export function coldTakeTries(takes: readonly ColdTake[], t: number, after: number, o: ColdRoundOpts): RoundTry[] {
  const bySess = new Map<number, ColdTake[]>();
  for (const x of takes) {
    if (!(x.at > after) || x.tier < t || (o.passed.get(x.exerciseId) ?? -1) < t) continue;
    if (o.keyOk && !o.keyOk(x.exerciseId, t, x.key)) continue;
    const s = sessionIndex(o.sessions, x.at);
    (bySess.get(s) ?? bySess.set(s, []).get(s)!).push(x);
  }
  const out: RoundTry[] = [];
  for (const [, xs] of [...bySess].sort((a, b) => a[0] - b[0])) {
    const seen = new Set<string>();
    const pick: ColdTake[] = [];
    const need = o.subOf ? (o.needSubs ?? []) : [];
    for (const x of xs) {
      if (seen.has(x.exerciseId)) continue; // only an exercise's first take of the session counts
      seen.add(x.exerciseId);
      const all = [...pick, x];
      // every slot must leave room for the needed sub-areas still missing; the last completes the composition
      const missing = need.filter((s) => !all.some((y) => o.subOf!(y.exerciseId) === s)).length;
      if (missing > ROUND_TAKES - all.length) continue;
      if (all.length === ROUND_TAKES) {
        if (!all.some((y) => y.tier === t)) continue;
        if (o.keyed && new Set(all.map((y) => y.key)).size < 2) continue;
      }
      pick.push(x);
      if (pick.length === ROUND_TAKES) break;
    }
    if (pick.length < ROUND_TAKES) continue;
    out.push({ at: pick[ROUND_TAKES - 1].at, pass: pick.filter((y) => y.clean).length >= ROUND_CLEAN, t: Math.min(...pick.map((y) => y.tier)) });
  }
  return out;
}

/** §2.5 fresh evidence for a drill-area retry: ≥ 1 clean cold take at tier ≥ t in each of 2 sessions between the failed
 *  round and the next one. */
export const coldFreshSince = (takes: readonly ColdTake[], sessions: readonly Session[]) => (t: number, from: number, to: number): boolean =>
  new Set(takes.filter((x) => x.clean && x.tier >= t && x.at > from && x.at < to).map((x) => sessionIndex(sessions, x.at))).size >= 2;
