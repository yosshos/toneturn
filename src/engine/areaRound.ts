// The cold-takes promotion round (docs/SPEC-AREA-MEASURE.md §4, §3.3; owner Q1): for Technique and the drill-content
// areas, a ready tier t is confirmed by 3 takes of 3 DIFFERENT exercises the learner has passed at tiers ≥ t (≥ 1 at
// exactly t; ≥ 2 keys where keyed), each that exercise's first take of a session (cold:
// ≥ COLD_GAP_H after its last take), at ≥ 95 % of its target (`rungBpm` for a rung); ≥ 2 of the 3 clean. Technique
// rounds like every area (owner 2026-12-15: no two-top-sub-areas rule).
//
// SKILLS-FIX §1.6 (B1, owner Q2): the round is no longer read from the logs. A try is the announced round record
// (promotion.ts `recordTries`); `validComposition` is the composition rule its counted takes must meet (the planner
// composes by the same rule, §1.3). The pass is ≥ 2 clean and none `not` (§1.7: the cold log carries the verdict now).
// `coldTakesOf` stays for the retry's fresh evidence (`coldFreshSince`) only. Owner 2026-12-20: the round is an exam,
// its items a seeded random draw of cold candidates; a retry serves only the items that failed (`kept`). Pure.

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
  /** SPEC-PRACTICE-BY-SUBAREA §4.3 (round composition): a take counts toward the tier-t round only in a key of its
   *  sub-area's key set for t (practice/keyState.ts `roundKeyOk`); absent = any key. */
  keyOk?: (exerciseId: string, t: number, key: number | null) => boolean;
}

/**
 * SKILLS-FIX §1.3 the cold-takes composition, the one rule the planner composes by and the record reader checks
 * (`recordTries`' `validate`): the round's first ROUND_TAKES counted takes are of ROUND_TAKES different exercises, each
 * passed at ≥ t and taken at ≥ t, ≥ 1 at exactly t, ≥ 2 keys where keyed, each in a key of its sub-area's key set for t
 * (`keyOk`). Pure. (Owner 2026-12-15: Technique rounds like every area; the old two-top-sub-areas rule is gone.)
 */
export function validComposition(takes: readonly { exerciseId: string; tier?: number; key: number | null }[], t: number, o: ColdRoundOpts): boolean {
  if (takes.length < ROUND_TAKES) return false;
  const xs = takes.slice(0, ROUND_TAKES);
  const tierOf = (x: (typeof xs)[number]) => x.tier ?? t;
  if (new Set(xs.map((x) => x.exerciseId)).size < ROUND_TAKES) return false;
  if (xs.some((x) => tierOf(x) < t || (o.passed.get(x.exerciseId) ?? -1) < t)) return false;
  if (o.keyOk && xs.some((x) => !o.keyOk!(x.exerciseId, t, x.key))) return false;
  if (!xs.some((x) => tierOf(x) === t)) return false;
  return !(o.keyed && new Set(xs.map((x) => x.key)).size < 2);
}

/** One candidate of a cold-takes round: a passed exercise in one passed key (`last` = that item's last take, ms; null =
 *  never on this device). */
export interface ColdCand {
  exerciseId: string;
  tier: number;
  key: number | null;
  last: number | null;
}

/** How many keys of one exercise, and how many candidates in all, the composer looks at (a random draw of them). */
const KEYS_PER_EX = 4;
const CANDS_MAX = 40;
/** A round's spares (§1.3: ≤ 2). */
export const ROUND_SPARES = 2;

/** A seeded random stream (mulberry32): the round's draw is random, yet the same for the same seed (a reload in the same
 *  session shows the same round). */
export function roundRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = s;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
/** A round's seed from text (FNV-1a): the device, the area, the tier and the session start. */
export function roundSeed(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return h >>> 0;
}
function shuffled<C>(xs: readonly C[], r: () => number): C[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** A take a retry carries (owner 2026-12-20): it stays passed and is part of the composition, never served again. */
export type KeptTake = { exerciseId: string; tier?: number; key: number | null };

/**
 * SKILLS-FIX §1.3 step 3 the cold-takes round the planner serves, by the one rule the reader checks (`validComposition`):
 * ROUND_TAKES candidates of different exercises, each passed at ≥ t, ≥ 1 at exactly t, ≥ 2 keys where keyed. Owner
 * decision 2026-12-20: the round is an exam, its items a RANDOM draw (`seed`) from the candidates the caller passes (the
 * planner passes only cold ones). `first` = an exercise that must be in the round and lead it (§1.5 rule 4, the learner's
 * pick). A retry (`kept`: the clean takes of the failed attempt, which stay passed) serves only the missing items, the
 * failed ones first (`prefer`: exercise id → the key it failed in, that key first); the composition is checked on the kept
 * takes and the served items together. Then ≤ ROUND_SPARES spares, each a further exercise that keeps the composition
 * valid when swapped for ANY one served item. Null = no valid round from these candidates (nothing is served). Pure.
 */
export function composeColdRound<C extends ColdCand>(cands: readonly C[], t: number, o: ColdRoundOpts & { first?: string; seed?: number; kept?: readonly KeptTake[]; prefer?: Readonly<Record<string, number | null>> }): { items: C[]; spares: C[] } | null {
  const r = roundRng(o.seed ?? 1);
  const kept = (o.kept ?? []).slice(0, ROUND_TAKES - 1);
  const keptIds = new Set(kept.map((x) => x.exerciseId));
  const need = ROUND_TAKES - kept.length;
  const prefer = o.prefer ?? {};
  const rank = (c: C) => (c.exerciseId in prefer ? (prefer[c.exerciseId] === c.key ? 0 : 1) : 2);
  const drawn = shuffled(
    cands.filter((c) => c.tier >= t && (o.passed.get(c.exerciseId) ?? -1) >= t && !keptIds.has(c.exerciseId)),
    r,
  ).sort((a, b) => rank(a) - rank(b));
  const perEx = new Map<string, number>();
  const pool: C[] = [];
  for (const c of drawn) {
    const n = perEx.get(c.exerciseId) ?? 0;
    if (n >= KEYS_PER_EX) continue;
    perEx.set(c.exerciseId, n + 1);
    pool.push(c);
  }
  // the learner's pick keeps its place even past the cap
  const head = o.first ? pool.filter((c) => c.exerciseId === o.first) : [];
  const xs = [...head, ...pool.filter((c) => c.exerciseId !== o.first)].slice(0, Math.max(CANDS_MAX, head.length + ROUND_TAKES));
  // the cut never drops the exercises at exactly t: a valid round holds ≥ 1 of them (a Touch round at Level 2 for a
  // learner holding passes at 4–8: its one tier-2 cell was cut and no round could be composed)
  if (!xs.some((c) => c.tier === t)) xs.push(...pool.filter((c) => c.tier === t && !xs.includes(c)).slice(0, 2 * KEYS_PER_EX));
  const ok = (ys: readonly C[]) => validComposition([...kept, ...ys], t, o);
  const n = xs.length;
  let items: C[] | null = null;
  const pick = (from: number, chosen: C[]): boolean => {
    if (chosen.length === need) {
      if (!ok(chosen)) return false;
      items = chosen;
      return true;
    }
    for (let i = from; i < n; i++) {
      if (o.first && !chosen.length && xs[i].exerciseId !== o.first) return false;
      if (chosen.some((c) => c.exerciseId === xs[i].exerciseId)) continue;
      if (pick(i + 1, [...chosen, xs[i]])) return true;
    }
    return false;
  };
  pick(0, []);
  if (!items) return null;
  const got: C[] = items;
  const used = new Set(got.map((c) => c.exerciseId));
  const spares: C[] = [];
  for (const c of xs) {
    if (spares.length >= ROUND_SPARES) break;
    if (used.has(c.exerciseId)) continue;
    if (!got.every((_, i) => ok(got.map((x, j) => (j === i ? c : x))))) continue;
    spares.push(c);
    used.add(c.exerciseId);
  }
  return { items: got, spares };
}
/** §2.5 fresh evidence for a drill-area retry: ≥ 1 clean cold take at tier ≥ t in each of 2 sessions between the failed
 *  round and the next one. */
export const coldFreshSince = (takes: readonly ColdTake[], sessions: readonly Session[]) => (t: number, from: number, to: number): boolean =>
  new Set(takes.filter((x) => x.clean && x.tier >= t && x.at > from && x.at < to).map((x) => sessionIndex(sessions, x.at))).size >= 2;
