// Rank by passed exercises (owner decision H8, SPEC-HOLISTIC-2 §1.7) and the entry ceiling (§1.3). Pure.

import { betaCdf, designEffect } from './stats';

/** An exercise (§1.7 `exerciseId`: spec template + level/option (+ nps rung), without key or hand). */
export interface Exercise {
  id: string;
  /** Content tier (§1.2). */
  tier: number;
  /** Keys it can be played in (12 for keyed technique; 0 = keyless area). */
  keys: number;
  /** The actual key set when it is not 0 … keys − 1 (e.g. a 1-key exercise in E♭). §1.7 step 4 takes the union. */
  keySet?: number[];
  /** False for "needs MIDI", "teacher or recording needed", region-denied, small-hands-replaced (§1.7). */
  available: boolean;
}

/** A stored `passedAt` record (§1.7, §1.15): one per passed cell (exercise × key). */
export interface PassRecord {
  exerciseId: string;
  /** Content tier stored at pass time (re-tiering never rewrites it). */
  tier: number;
  /** The key of the passing cell; null for keyless. */
  key: number | null;
  at: number;
  /** §1.7 teacher targets / voice bands: false = coverage only (never counts for rank). Default true. */
  countsForRank?: boolean;
  /** Owner 2026-12-12 per-hand tracking: the hand that played the pass ('RL' = hands together). Absent on records written
   *  before it: read by practice/passHand.ts `passHands` (the item, else the step's declared hands, else together). */
  hand?: 'R' | 'L' | 'RL';
}

/** A counting cold check of a working cell (§1.6), logged for the rank tier guard. */
export interface CountingCheck {
  tier: number;
  day: number;
  cell: string;
  clean: boolean;
  /** Hours since the origin (orders a merged record; optional for hand-built records, which are already in order). */
  at?: number;
  /**
   * What the entry is (v15): 'check' = a counting cold check of a working cell (§1.6); 'look' = a probe-band cold look of
   * a passed cell (confirmation slot, FSRS review or guard probe), read only at a tier with no fresh cell left (§1.7 step
   * 6); 'skip' = a skipped due check (the cell was sounded that day before, or without, its due cold check): a miss.
   */
  kind?: 'check' | 'look' | 'skip' | 'probe' | 'exhausted';
  /**
   * False = never read by the guard: a check at a lowered teacher target, at a looser voice cents band than the tier
   * requires, or from a not-comparable input (a mic take on a keys item that expects MIDI; SPEC-INPUT-SOURCE R5).
   */
  countsForRank?: boolean;
  /** v16 structural candidates: the cell's practice visits before this entry (item-practice exposure). */
  prior?: number;
  /** v16 structural candidates: how many counting checks the cell had logged before this one (0 = its first). */
  nth?: number;
}

/**
 * The rank tier guard G (§1.7 step 6; owner 2026-11-28: the default): rank at t also needs the pooled record of EVERY
 * counting cold check at tiers lo … t (all exercises, keys and shelved cells; recency-weighted, half-life `halfLife`
 * checks; n_eff with the §1.7 day and cell design effect, from the weighted count since v17) to give P(p ≥ bar) ≥ conf, with ≥ minChecks checks. Passes
 * alone can be cherry-picked from the easiest of many cells; this record cannot.
 */
export interface TierGuard {
  bar: number;
  conf: number;
  halfLife: number;
  minChecks: number;
  /** Candidate (v15 owner question): the record must span >= minDays distinct days (default: no such rule). */
  minDays?: number;
  /**
   * Candidate (v15 owner question), a sequential-testing correction: the guard must also hold on the record without its
   * newest `persist` entries, so one lucky run at the end of a long, repeatedly tested record is not enough (default 0).
   */
  persist?: number;
  /**
   * v18 candidate (round 19 #1), alpha spending: the guard's miss allowance shrinks as its record grows. The confidence
   * needed is 1 − (1 − conf) · min(1, (n0 / n)^k) for a record of n entries (raw count in the range), so a long record that
   * is re-tested after every session pays for its many looks.
   */
  spend?: { n0: number; k: number; max?: number; waiveLooks?: boolean };
  /**
   * v18 candidates (round 19 #1), the guard must HOLD: on every evaluation for >= `holdDays` days (from the first
   * evaluation of an unbroken passing run), or on >= `holdEvals` consecutive evaluations, before rank may rise on it. The
   * simulator tracks the runs per tier (evaluated after every session) and passes them to `deriveRank` as `held`.
   */
  holdDays?: number;
  holdEvals?: number;
  /**
   * Candidate (v16 proposed fix, NOT a default): the guard reads only its newest `window` entries. The §1.7 design effect
   * counts raw entries per cell, so in an area with few cells (keyless, few keys) a long record inflates m_c without
   * bound while the recency weights cap the evidence, and P >= 0.9 becomes nearly unreachable (default: the whole record).
   */
  window?: number;
  /**
   * W1 (the v16 proposed fix; ON in the default TIER_GUARD since v17, owner 2026-11-28; off = the v16 / v15 variants):
   * the design effect's cluster sizes use the recency-weighted count
   * (m_d = Σw / days, m_c = Σw / cells) instead of the raw entry count, so they stay bounded as the record grows.
   */
  weightedDeff?: boolean;
  /** Variant for comparison only: drop the v17 floor of 1 on the design effect (W1 exactly as measured in v16). */
  noDeffFloor?: boolean;
  /**
   * Candidate (v16 grid, NOT a default): the weighted record must span >= minDaysRecent distinct days among its entries
   * of weight >= 1/2 (the newest `halfLife` entries), so a guard cannot pass on one or two days of recent checks.
   */
  minDaysRecent?: number;
  /**
   * Structural candidate (b), NOT a default: each entry's recency weight is multiplied by 1 / (1 + prior / practiceK)
   * (prior = the cell's practice visits before it), then all weights are rescaled to their original sum, so practised
   * cells count less RELATIVE to fresh ones without lowering the record's total evidence. Where every cell is practised
   * (keyless tiers) it changes nothing.
   */
  practiceK?: number;
  /**
   * Structural candidate (a), NOT a default: at least this share of the (weighted) record must be fresh-cell evidence,
   * i.e. fresh-cell probes ('probe', candidate (d)) and entries among their cell's first `freshN` counting checks. Waived when the range holds passed-cell
   * looks (a tier with no fresh cell left, §1.7 step 6), where no fresh evidence exists.
   */
  freshShare?: number;
  /** (a) how many first counting checks per cell count as fresh (default 3). */
  freshN?: number;
  /** (a) cap on one cell's weighted contribution (in weighted entries); waived where looks are read, as above. */
  cellCap?: number;
  /**
   * Structural candidate (e), NOT a default: the guard reads only fresh-cell probes ('probe'), plus, at a tier with no
   * fresh cell left, the passed cells' looks and skips (as in v15). Practised counting checks still drive the item pass.
   */
  probesOnly?: boolean;
  /**
   * Structural candidate (f), NOT a default: confirmation probes. Besides the usual record (counting checks, probes left
   * out), a rise needs the tier's fresh-cell probes ('probe', all of them since the tier started, unweighted) to give
   * P(p >= bar) >= conf with >= min probes. The planner plays such probes only while the record already passes, so the
   * scarce fresh cells are spent where a rise is pending, and the evidence accumulates instead of being re-rolled.
   * Waived at a tier with no fresh cell left (the record reads passed-cell looks there), as for (a).
   */
  confirm?: {
    conf: number;
    min: number;
    /** recency half-life over probes (default: none, all count equally) */
    halfLife?: number;
    /**
     * At a tier with no fresh cell left (the simulator logs an 'exhausted' marker): 'supply' = the probes needed fall to
     * the probes the tier gave (none: waived); 'waive' = no probes needed there. Default: none (only looks waive).
     */
    fallback?: 'supply' | 'waive';
  };
}
/**
 * The default guard (v17; owner 2026-11-28, the §17.4 item-gain question, option 1): W1 = the design effect from the
 * recency-weighted count (`weightedDeff`), bar 0.5, P >= 0.9, half-life 24 checks, >= 6 checks. Rank certifies mastery
 * of the tier's own exercises (cold passes on distinct days under V1 and this guard); transfer to unseen exercises is
 * measured separately (the reading / transfer areas and current form), never by rank.
 * v18 (round 19 #1, a correction under H14): the sequential correction for the guard's repeated test — the miss allowance
 * 0.1 shrinks with the record length n (raw entries at lo … t) as sqrt(24 / n) beyond one half-life, so P >= 0.9 up to
 * 24 entries, 0.929 at 48, 0.95 at 96; waived where the record reads passed-cell looks (tiers with no fresh cell left,
 * where it brought back keyless stalls and honesty was already within target).
 */
export const TIER_GUARD_V17: TierGuard = { bar: 0.5, conf: 0.9, halfLife: 24, minChecks: 6, weightedDeff: true };
export const TIER_GUARD: TierGuard = { ...TIER_GUARD_V17, spend: { n0: 24, k: 0.5, waiveLooks: true } };
/** The v16 guard (H14: P >= 0.9 with the raw-count design effect): a selectable variant since v17. */
export const TIER_GUARD_RAW: TierGuard = { bar: 0.5, conf: 0.9, halfLife: 24, minChecks: 6 };
/** The v15 guard (P >= 0.8, raw-count design effect): a selectable variant since v16. */
export const TIER_GUARD_P80: TierGuard = { ...TIER_GUARD_RAW, conf: 0.8 };
/** W1 at P >= 0.8 (a selectable variant, never a default). */
export const TIER_GUARD_W1_P80: TierGuard = { ...TIER_GUARD_V17, conf: 0.8 };
/** H8 with the tier guard (and the fresh-check re-offer it needs in the planner). The default rank rule. */
export const RANK_GUARDED: RankOpts = { minTwoExercises: true, keysUnion: true, tierGuard: TIER_GUARD };
/** H8 with the v17 guard (W1 at P >= 0.9, no v18 sequential correction): the round 19 "before". */
export const RANK_GUARDED_V17: RankOpts = { minTwoExercises: true, keysUnion: true, tierGuard: TIER_GUARD_V17 };
/** H8 with the v16 guard (P >= 0.9, raw design effect; variant). */
export const RANK_GUARDED_RAW: RankOpts = { ...RANK_GUARDED, tierGuard: TIER_GUARD_RAW };
/** H8 with the v15 guard (P >= 0.8, raw design effect; variant). */
export const RANK_GUARDED_P80: RankOpts = { ...RANK_GUARDED, tierGuard: TIER_GUARD_P80 };
/** H8 with W1 at P >= 0.8 (variant). */
export const RANK_GUARDED_W1_P80: RankOpts = { ...RANK_GUARDED, tierGuard: TIER_GUARD_W1_P80 };

/** Does the pooled counting-check record at tiers lo … t pass the guard? */
export function tierGuardOk(checks: CountingCheck[], lo: number, t: number, g: TierGuard): boolean {
  if (checks.some((c) => c.kind === 'exhausted')) {
    const exh = checks.some((c) => c.kind === 'exhausted' && c.tier === t);
    const rest = checks.filter((c) => c.kind !== 'exhausted');
    if (!g.confirm || !exh || !g.confirm.fallback) return tierGuardOk(rest, lo, t, g);
    if (!tierGuardOk(rest.filter((c) => c.kind !== 'probe'), lo, t, { ...g, confirm: undefined })) return false;
    const pr = rest.filter((c) => c.tier >= lo && c.tier <= t && c.countsForRank !== false && c.kind === 'probe');
    if (g.confirm.fallback === 'waive' || pr.length === 0) return true;
    return tierGuardOk(rest, lo, t, { ...g, confirm: { ...g.confirm, min: Math.min(g.confirm.min, pr.length), fallback: undefined } });
  }
  if (g.confirm) {
    const inRange = checks.filter((c) => c.tier >= lo && c.tier <= t && c.countsForRank !== false);
    if (!tierGuardOk(checks.filter((c) => c.kind !== 'probe'), lo, t, { ...g, confirm: undefined })) return false;
    if (inRange.some((c) => c.kind === 'look')) return true;
    const pr = inRange.filter((c) => c.kind === 'probe');
    if (pr.length < g.confirm.min) return false;
    const hl = g.confirm.halfLife;
    let s = 0;
    let f = 0;
    pr.forEach((c, i) => {
      const wt = hl ? Math.pow(0.5, (pr.length - 1 - i) / hl) : 1;
      if (c.clean) s += wt;
      else f += wt;
    });
    return 1 - betaCdf(g.bar, 1 + s, 1 + f) >= g.confirm.conf;
  }
  let all = checks.filter((c) => c.tier >= lo && c.tier <= t && c.countsForRank !== false);
  if (g.probesOnly && !all.some((c) => c.kind === 'look')) all = all.filter((c) => c.kind === 'probe');
  const w = g.window && all.length > g.window ? all.slice(all.length - g.window) : all;
  if (!guardRecordOk(w, g)) return false;
  return !g.persist || guardRecordOk(w.slice(0, Math.max(0, w.length - g.persist)), g);
}

/** The guard's posterior test on one record (already restricted to the range, in time order). */
function guardRecordOk(w: CountingCheck[], g: TierGuard): boolean {
  if (w.length < g.minChecks) return false;
  if (g.minDays && new Set(w.map((c) => c.day)).size < g.minDays) return false;
  if (g.minDaysRecent && new Set(w.slice(Math.max(0, w.length - g.halfLife)).map((c) => c.day)).size < g.minDaysRecent) return false;
  let wts = w.map((_, i) => Math.pow(0.5, (w.length - 1 - i) / g.halfLife));
  if (g.practiceK) {
    const tot = wts.reduce((a, b) => a + b, 0);
    const m = wts.map((x, i) => x / (1 + (w[i].prior ?? 0) / g.practiceK!));
    const tm = m.reduce((a, b) => a + b, 0);
    wts = tm > 0 ? m.map((x) => (x * tot) / tm) : wts;
  }
  const looks = w.some((c) => c.kind === 'look');
  if (g.cellCap && !looks) {
    const per = new Map<string, number>();
    w.forEach((c, i) => per.set(c.cell, (per.get(c.cell) ?? 0) + wts[i]));
    wts = wts.map((x, i) => {
      const pc = per.get(w[i].cell)!;
      return pc > g.cellCap! ? (x * g.cellCap!) / pc : x;
    });
  }
  if (g.freshShare && !looks) {
    const n = g.freshN ?? 3;
    const tot = wts.reduce((a, b) => a + b, 0);
    const fresh = wts.reduce((a, x, i) => a + (w[i].kind === 'probe' || (w[i].nth !== undefined && w[i].nth! < n && w[i].kind !== 'look') ? x : 0), 0);
    if (tot <= 0 || fresh / tot < g.freshShare) return false;
  }
  let s = 0;
  let f = 0;
  w.forEach((c, i) => {
    if (c.clean) s += wts[i];
    else f += wts[i];
  });
  // v17: the design effect never falls below 1. With the weighted count (W1) a record spread over many days and cells has
  // Σw / days < 1, and the formula would then claim negatively correlated checks and inflate n_eff above the weighted
  // count (with raw counts entries / days >= 1 always, so the floor changes nothing there).
  const deff = Math.max(g.noDeffFloor ? 0 : 1, designEffect(g.weightedDeff ? s + f : w.length, new Set(w.map((c) => c.day)).size, new Set(w.map((c) => c.cell)).size));
  const conf = g.spend && !(g.spend.waiveLooks && looks) ? Math.min(g.spend.max ?? 1, 1 - (1 - g.conf) * Math.min(1, Math.pow(g.spend.n0 / w.length, g.spend.k))) : g.conf;
  return 1 - betaCdf(g.bar, 1 + s / deff, 1 + f / deff) >= conf;
}

/** Tiers that have ≥ 1 available exercise, ascending (§1.3 "non-empty tiers"; §1.7 empty tiers are skipped). */
export function nonEmptyTiers(ex: Exercise[]): number[] {
  return [...new Set(ex.filter((e) => e.available).map((e) => e.tier))].sort((a, b) => a - b);
}

/** Exercise ids with at least one counting pass. */
export function passedExerciseIds(passes: PassRecord[]): Set<string> {
  return new Set(passes.filter((p) => p.countsForRank !== false).map((p) => p.exerciseId));
}

/**
 * §1.3 the entry ceiling: with base = max(placedTier, rankHW), entry = the next non-empty tier above the base; it opens
 * the non-empty tier after that once every available exercise at the +1 tier is passed (the t + 2 opening). Computed
 * from the stored rankHW, never the derived rank. With no non-empty tier above the base, the ceiling is the top tier.
 */
export function entryCeiling(ex: Exercise[], placedTier: number, rankHW: number | null, passed: Set<string>): number {
  const tiers = nonEmptyTiers(ex);
  if (!tiers.length) return placedTier;
  const base = Math.max(placedTier, rankHW ?? -Infinity);
  const i1 = tiers.findIndex((t) => t > base);
  if (i1 < 0) return Math.max(base, tiers[tiers.length - 1]);
  const t1 = tiers[i1];
  const allPassed = ex.filter((e) => e.available && e.tier === t1).every((e) => passed.has(e.id));
  return allPassed && i1 + 1 < tiers.length ? tiers[i1 + 1] : t1;
}

/**
 * §1.7 rank (H8), derived: the highest non-empty tier t such that
 *   ≥ min(3, available exercises in tiers t … the entry ceiling) distinct exercises are passed at tiers ≥ t,
 *   in ≥ min(2, available keys) keys (union over those exercises), with ≥ 1 pass at tier t itself.
 * A tier above the ceiling (a manual pass) uses the available exercises at tiers t … t (see report). Null = none.
 */
/** §1.7 steps 1–2: the range R of tier t (lo … top after grouping), its available exercises, and whether it grew downward. */
export interface RankRange {
  lo: number;
  top: number;
  avail: Exercise[];
  downward: boolean;
}

/** §1.7 steps 1–2 for tier t under the given entry ceiling; null when fix 1 cannot reach 2 exercises at all. */
export function rankRange(ex: Exercise[], t: number, ceiling: number, o: RankOpts = DEFAULT_RANK): RankRange | null {
  const tiers = nonEmptyTiers(ex);
  let top = Math.max(t, ceiling);
  let lo = t;
  let avail = ex.filter((e) => e.available && e.tier >= lo && e.tier <= top);
  let downward = false;
  if (o.minTwoExercises) {
    // Fix 1 (coordinator 2026-11-27): rank needs ≥ 2 distinct exercises; a range with < 2 available exercises is
    // grouped with the next non-empty tier above (repeatedly). With nothing above (a 1-exercise top tier), it is
    // grouped with the next non-empty tier below: ≥ 2 distinct exercises across the two, ≥ 1 at the top tier.
    while (avail.length < 2) {
      const up = tiers.find((x) => x > top);
      if (up === undefined) break;
      top = up;
      avail = ex.filter((e) => e.available && e.tier >= lo && e.tier <= top);
    }
    while (avail.length < 2) {
      const down = [...tiers].reverse().find((x) => x < lo);
      if (down === undefined) break;
      lo = down;
      downward = true;
      avail = ex.filter((e) => e.available && e.tier >= lo && e.tier <= top);
    }
    if (avail.length < 2) return null;
  }
  return { lo, top, avail, downward };
}

/** The lowest tier of the guard's range for tier t (step 6: lo = the lowest tier of R when R grew downward, else t). */
export function guardLo(ex: Exercise[], t: number, ceiling: number, o: RankOpts = DEFAULT_RANK): number {
  const r = rankRange(ex, t, ceiling, o);
  return r && r.downward ? r.lo : t;
}

export function deriveRank(ex: Exercise[], passes: PassRecord[], ceiling: number, o: RankOpts = DEFAULT_RANK, checks?: CountingCheck[], held?: (t: number) => boolean): number | null {
  const counting = passes.filter((p) => p.countsForRank !== false);
  const tiers = nonEmptyTiers(ex);
  for (let i = tiers.length - 1; i >= 0; i--) {
    const t = tiers[i];
    const rr = rankRange(ex, t, ceiling, o);
    if (!rr) continue;
    const { lo, avail, downward } = rr;
    const need = o.minTwoExercises ? (downward ? 2 : Math.max(2, Math.min(3, avail.length))) : Math.min(3, avail.length);
    const keysAvail = o.keysUnion ? keyUnion(avail).size : avail.reduce((m, e) => Math.max(m, e.keys), 0);
    const needKeys = Math.min(2, keysAvail);
    const above = counting.filter((p) => p.tier >= lo);
    const exIds = new Set(above.map((p) => p.exerciseId));
    if (exIds.size < Math.max(1, need)) continue;
    if (!above.some((p) => p.tier === t)) continue;
    const keys = new Set(above.filter((p) => p.key !== null).map((p) => p.key));
    if (keys.size < needKeys) continue;
    if (o.tierGuard && checks && !tierGuardOk(checks, lo, t, o.tierGuard)) continue;
    // v18 candidates: the guard has held long enough (holdDays / holdEvals; tracked by the caller).
    if (o.tierGuard && checks && held && (o.tierGuard.holdDays || o.tierGuard.holdEvals) && !held(t)) continue;
    return t;
  }
  return null;
}

/**
 * Tiers rank can ever reach: every non-empty tier (a 1-exercise top tier is grouped downward), except in a catalogue
 * with a single available exercise in all, which fix 1 can never rank.
 */
export function rankableTiers(ex: Exercise[], o: RankOpts = DEFAULT_RANK): number[] {
  const tiers = nonEmptyTiers(ex);
  return o.minTwoExercises && ex.filter((e) => e.available).length < 2 ? [] : tiers;
}

/** The keys an exercise can be played in. */
export const keysOf = (e: Exercise): number[] => e.keySet ?? Array.from({ length: e.keys }, (_, k) => k);
/** §1.7 step 4: the union of the available exercises' keys. */
export const keyUnion = (ex: Exercise[]): Set<number> => new Set(ex.flatMap(keysOf));

/**
 * Rank options. `minTwoExercises` = fix 1 (on by default); false = v12 as written. `keysUnion` = §1.7 step 4 "available
 * keys = the union of the keys of the available exercises in R" (default, round 17); false = the earlier max of the
 * exercises' key counts (differs only when key sets differ, e.g. two 1-key exercises in different keys).
 */
export interface RankOpts {
  minTwoExercises: boolean;
  keysUnion?: boolean;
  /** The rank tier guard (round 17 proposal; off = H8 as approved). */
  tierGuard?: TierGuard;
}
/** Ungated H8 (fix 1 + keys union, no tier guard): selectable variant since 2026-11-28. */
export const RANK_FIX: RankOpts = { minTwoExercises: true, keysUnion: true };
export const RANK_V12: RankOpts = { minTwoExercises: false, keysUnion: false };
/**
 * The default rank rule (owner 2026-11-28): H8 + the tier guard. The pure helpers apply the guard only when a check log
 * is passed (`checks`); the simulator always passes one.
 */
export const DEFAULT_RANK: RankOpts = RANK_GUARDED;

/** §1.7 rank = max(rankHW, derived): never falls. Returns the new high-water. */
export function updateRankHW(ex: Exercise[], passes: PassRecord[], placedTier: number, rankHW: number | null, o: RankOpts = DEFAULT_RANK, checks?: CountingCheck[], held?: (t: number) => boolean): number | null {
  const ceiling = entryCeiling(ex, placedTier, rankHW, passedExerciseIds(passes));
  const d = deriveRank(ex, passes, ceiling, o, checks, held);
  if (d === null) return rankHW;
  return rankHW === null ? d : Math.max(rankHW, d);
}

/** How long after a rank rise a merge downgrade may still re-derive it (§1.4, §1.7; owner 2026-11-28, §17.4 question 3). */
export const MERGE_REDERIVE_HOURS = 24;

/**
 * §1.4 merge downgrades (v18, round 19 #5): a counting cold check downgraded to warm at merge means the cell was sounded
 * (on another device) before its due cold check: by §1.6 that is a warm-first skip, so it stays in the guard record and the
 * V1 share as a MISS (owner decision H15), whatever its age. Returns the record with that entry (the cell's check at `at`)
 * turned into a skip miss; an entry not found leaves the record unchanged. (v16–v17 removed it, which made sync timing a
 * way to stop optionally: play the check offline, sync the earlier warm take only when the check went badly.)
 */
export function downgradeCheckAtMerge(record: CountingCheck[], cell: string, at: number): CountingCheck[] {
  return record.map((c) => (c.cell === cell && c.at === at && c.kind !== 'skip' ? { ...c, clean: false, kind: 'skip' as const } : c));
}

/**
 * §1.4 merge downgrades (v16; owner 2026-11-28, H16; v18 two rises): after a merge downgrade (the check is a miss,
 * `downgradeCheckAtMerge`; a pass it revoked is removed by the caller), if a rank rise was set within MERGE_REDERIVE_HOURS
 * of `now`, rankHW is re-derived from the rank held before the EARLIEST rise inside that window and the merged record;
 * it may fall back to that rank, never below it. Rises older than the window stand. A sync correction, not a drop from
 * measurement or a break. `rises` (oldest first; each with the rank before it) supersedes `riseAt` / `rankBefore`.
 */
export function rankAfterMergeDowngrade(
  ex: Exercise[], passes: PassRecord[], placedTier: number,
  rank: { rankHW: number | null; rankBefore?: number | null; riseAt?: number | null; rises?: { at: number; from: number | null }[] },
  now: number, o: RankOpts = DEFAULT_RANK, checks?: CountingCheck[],
): number | null {
  const rises = rank.rises ?? (rank.riseAt !== null && rank.riseAt !== undefined ? [{ at: rank.riseAt, from: rank.rankBefore ?? null }] : []);
  const inWindow = rises.filter((r) => now - r.at <= MERGE_REDERIVE_HOURS);
  if (!inWindow.length) return rank.rankHW;
  const earliest = inWindow.reduce((a, b) => (b.at < a.at ? b : a));
  return updateRankHW(ex, passes, placedTier, earliest.from, o, checks);
}
