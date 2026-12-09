// The item pass for technique, fixed-tempo, voice and rhythm cells. Pure.
//
// 'LIVE' (2026-12-09) is the app's own rule: the harness replays the cell's takes as a pass log and asks
// ladder.ts itemPass — no copy of it here. That is (owner 2026-12-08): 3 clean takes at ≥ 95 % of the target on ≥ 2
// days with one clean cold take on a later day than the target was first reached; or the margin (a day's first take,
// cold, clean at ≥ 1.2 × the target, with 3 takes at target that day); or cross-key retention (another key of the
// exercise in the same fingering group passed by the normal rule; one day of 3 takes at target whose cold take is clean
// at the full target). ONE declared warm-up take of the item (Take.warmUp) at ≤ 85 % of the take after it leaves that
// take cold for the pass (ladder.ts passCold, the pass-log entry's `wu`); a faster one, or two, make it warm.
//
// The research variants V0–V3 (SPEC-HOLISTIC-2 §1.6, SP §4.2 as amended, rounds 12–20) stay selectable for comparison:
//   passedAt = 3 counted clean takes at ≥ 95 % of target on ≥ 2 days
//            + 2 clean first-cold takes of the cell's main item on two distinct later days, each ≥ 8 h after, and on a
//              different local day from, the day the target was first reached. A cold miss between the two resets the pair.
// Time is in hours from an arbitrary origin; `day` is the local day index. The harness abstracts tempo: `atTarget`
// marks a take in the probe band (≥ 0.95 × target); `ratio` (optional) is the played tempo over the target.

import { betaCdf } from './stats';
import { capRecord, itemPass, passCold, trimPassLog, type PassRules } from '../../drills/ladder';
import type { ItemState } from '../../drills/types';
import { COLD_GAP_H, independentCheck } from '../../measureSession';

/** One take of the cell's main item. */
export interface Take {
  /** Hours since the origin. */
  at: number;
  /** Local day index. */
  day: number;
  clean: boolean;
  /** ≥ 1 h since any sounding take of the cell (§1.4 `lastSound`). */
  cold: boolean;
  /** The first cold take of the cell's main item on this local day (§1.4). */
  firstColdOfDay: boolean;
  /** Played at ≥ 0.95 × target (the probe band). */
  atTarget: boolean;
  /** The played tempo over the target (default: 1 at the probe band, 0.9 under it). LIVE reads it (margin, full target). */
  ratio?: number;
  /** A declared warm-up take of the item (LIVE): never a pass-log entry. The next take's `cold` ignores warm-ups (≥ 1 h
   *  since any other sounding take); the app's passCold then decides (one warm-up at ≤ 85 % of that take's tempo). */
  warmUp?: boolean;
}

/** §1.6 / §1.4: "later day" = ≥ 8 h after the first-target take and a different local day. */
export const LATER_DAY_HOURS = 8;
/** v15 (§1.6): a pending first clean of the pair expires after this many days (forgetting over long breaks is not modelled). */
export const PENDING_MAX_DAYS = 60;

/**
 * Which cold misses reset the pending pair. 'anyCold' (default, strict): any cold miss of the main item at the probe
 * band between the two counting takes. 'countingOnly': only a miss on a take that could itself have counted (first
 * cold of a later day). The spec line "A cold miss between the two resets that pair" does not say which; see report.
 */
export type ResetMode = 'anyCold' | 'countingOnly';

/**
 * The cold half of the item pass (harness option):
 * - V0 (v12 as written): 2 clean first-cold takes on distinct later days; a cold miss between them resets.
 * - V1 (the default, owner 2026-11-27): V0's pair, plus a clean share ≥ 2/3 over the last ≤ 6 counting cold checks of the cell.
 * - V2: a rolling 3-of-4: ≥ 3 clean among the last ≤ 4 counting cold checks (distinct days by construction).
 * - V3: Beta(1, 1) over the counting cold checks only: P(p ≥ 0.6) ≥ 0.85, with ≥ 3 checks on ≥ 3 days.
 */
export type PassVariant = 'LIVE' | 'V0' | 'V1' | 'V2' | 'V3';
export const PASS_VARIANTS: PassVariant[] = ['LIVE', 'V0', 'V1', 'V2', 'V3'];
/**
 * The default stays V1 (owner 2026-11-27) until the owner decides. Under LIVE (the app's itemPass): before the cold record
 * (2026-12-09) 22 pinned targets failed and the 28-day pass flow was 1.00 at p 0.3 (one lucky clean cold take passed);
 * with the cold record (day rule) 5 failed — V1-specific unit pins (the midnight hole, skipped-check resets, the 60-day
 * expiry) and two targets (bass/scales round-17 stall reserve 34 < 42; the p 0.65 T2 primary 15 % > 10 %). Pass
 * `variant: 'LIVE'` to run the app's rule.
 */
export const DEFAULT_PASS_VARIANT: PassVariant = 'V1';
/** How a LIVE cell passed (ladder.ts PassBy). */
export type LivePassBy = 'normal' | 'margin' | 'retain';
/** LIVE: the cell as the app sees it — its exercise × key, and the earliest day (index) another key of the exercise in
 *  the same fingering group passed by the normal rule (the simulator owns the cells; exerciseGroup.ts groups them). */
export interface LiveLink {
  /** The earliest normal pass (Take.at hours) of a sibling key in the cell's fingering group, or null. */
  retainFrom?: () => number | null;
  /** Ablation only: a pass path switched off (ladder.ts PassRules; the app has all on). */
  rules?: PassRules;
}
/** The target the LIVE pass log is written against (♩; only ratios matter). */
const LIVE_TARGET = 100;
/** A take's time (Take.at, hours from the run's start) as the app's ISO stamp: sessions are the app's (measureSession.ts). */
const liveAt = (h: number): string => new Date(Date.UTC(2026, 0, 1) + Math.round(h * 3_600_000)).toISOString();

/**
 * Where the cold half's share test reads its counting checks (round 17 review #1; harness option on top of the variant):
 * - P0 (current): the cell's own counting checks (a new key starts a fresh record);
 * - P1: pooled per EXERCISE across all its keys and cells, shelved ones included (a new key never resets misses);
 * - P2: the cell's own checks, but ≥ 4 counting checks before the share test can pass;
 * - P3: P1 + P2 (pooled per exercise, ≥ 4 pooled checks);
 * - P4: pooled per content TIER (every exercise and key at the cell's tier, shelved cells included), ≥ 4 pooled checks
 *   (added in round 17 after P1–P3 left the stationary learner's inflation almost unchanged).
 * The pair (V0 / V1) stays per cell in every option. The simulator owns the pools (per exercise, or per tier for P4).
 */
export type PassEvidence = 'P0' | 'P1' | 'P2' | 'P3' | 'P4';
export const PASS_EVIDENCE: PassEvidence[] = ['P0', 'P1', 'P2', 'P3', 'P4'];
export const DEFAULT_PASS_EVIDENCE: PassEvidence = 'P0';
export const EVIDENCE_RULE: Record<PassEvidence, { pooled: boolean; minChecks: number }> = {
  P0: { pooled: false, minChecks: 0 },
  P1: { pooled: true, minChecks: 0 },
  P2: { pooled: false, minChecks: 4 },
  P3: { pooled: true, minChecks: 4 },
  P4: { pooled: true, minChecks: 4 },
};
/** The pool key of a cell: its exercise (P1 / P3) or its content tier (P4). */
export const poolKey = (evidence: PassEvidence, exerciseId: string, tier: number): string => (evidence === 'P4' ? `tier:${tier}` : exerciseId);

/** Incremental pass state for one cell (the sim feeds takes in time order). */
export class ItemPassTracker {
  private cleanCount = 0;
  private cleanDays = new Set<number>();
  /** When the warm half (3 counted clean on ≥ 2 days) was met. */
  warmDoneAt: number | null = null;
  /** The first clean take at target (SP §4.1 `firstTargetDay`). */
  firstTargetAt: number | null = null;
  firstTargetDay: number | null = null;
  /** The day of the pending first cold clean of the pair, or null. */
  pendingDay: number | null = null;
  /** V0's pair (sticky once complete). */
  pairDoneAt: number | null = null;
  /** The variant's cold half met. */
  coldDoneAt: number | null = null;
  passedAt: number | null = null;
  /** Whether the last take added was a counting cold check (the simulator logs these for the rank tier guard). */
  lastCounting = false;
  /** The counting cold checks (first cold takes of later days), clean or not, in order. */
  readonly counting: boolean[] = [];
  /** Every first-cold-of-day take at the probe band (for the §1.3 non-tempo placement correction). */
  readonly coldLog: { at: number; day: number; clean: boolean }[] = [];

  /**
   * `pool`: the exercise's shared counting-check log (P1 / P3), in time order across all its cells; this tracker appends
   * its own counting checks to it. Without one, a pooled option falls back to the cell's own log.
   */
  constructor(private readonly reset: ResetMode = 'anyCold', private readonly variant: PassVariant = DEFAULT_PASS_VARIANT, private readonly evidence: PassEvidence = DEFAULT_PASS_EVIDENCE, private readonly pool?: boolean[], private readonly link: LiveLink = {}) {}

  /** LIVE: how the cell passed, and the day it passed by the normal rule (the retention source for its sibling keys). */
  passedBy: LivePassBy | null = null;
  normalDay: number | null = null;
  /** LIVE: the normal pass's take time (hours) — the retention source for sibling keys. */
  normalAt: number | null = null;
  private live: { at: string; bpm: number; cold?: true; wu?: number }[] = [];
  /** The cold record (ladder.ts coldRecord): the day's check, misses too. */
  private liveCold: { at: string; bpm: number; clean: boolean; gap: null; ind: boolean }[] = [];
  private liveChecks: { at: string; bpm: number; clean: boolean; wu: number; ind: boolean }[] = [];
  private lastIndAt: string | null = null;
  /** The item's last qualifying (non-warm-up) take, hours; every take's time (the app's takeLog: sessions on read). */
  private lastQual: number | null = null;
  private liveTakes: { at: string }[] = [];
  /** LIVE: the warm-ups since the last take today (their count and fastest ratio) — ladder.ts warmN / warmBpm. */
  private warm: { at: number; n: number; ratio: number } | null = null;

  /** LIVE: replay the pass log through the app's itemPass (ladder.ts). */
  private addLive(t: Take): void {
    const r = t.ratio ?? (t.atTarget ? 1 : 0.9);
    const at = liveAt(t.at);
    // the app's take log (ladder.ts applyTake `takeLog`): every take, sessions derived on read
    this.liveTakes = [...this.liveTakes, { at }].slice(-300);
    // a warm-up counts while in the session since the last qualifying take (ladder.ts coldTake / warmN)
    const inSession = (h: number) => t.at - h < COLD_GAP_H - 1e-9;
    if (t.warmUp) {
      const w = this.warm && inSession(this.warm.at) && (this.lastQual === null || this.warm.at > this.lastQual) ? this.warm : { at: t.at, n: 0, ratio: 0 };
      this.warm = { at: t.at, n: w.n + 1, ratio: Math.max(w.ratio, r) };
      return;
    }
    const w = this.warm && inSession(this.warm.at) && (this.lastQual === null || this.warm.at > this.lastQual) ? this.warm : null;
    this.warm = null;
    // the app's cold take (ladder.ts coldTake): ≥ COLD_GAP_H after the last qualifying take, no warm-up since in the
    // session; after exactly one warm-up the warm-up's tempo goes on the entry and passCold decides
    const gap = this.lastQual === null || t.at - this.lastQual >= COLD_GAP_H - 1e-9;
    this.lastQual = t.at;
    const cold = gap && !w;
    const wu = gap && w && w.n === 1 ? Math.round(w.ratio * LIVE_TARGET) : undefined;
    // (independent or not, decided when written as ladder.ts applyTake does: indNow)
    const bpmT = Math.round(r * LIVE_TARGET);
    const qual = bpmT >= 0.95 * LIVE_TARGET - 1e-9 && (wu === undefined || passCold({ bpm: bpmT, wu }));
    const ind = t.atTarget && (cold || wu !== undefined) && qual && independentCheck(this.liveTakes, at, this.lastIndAt);
    if (ind) this.lastIndAt = at;
    if (t.atTarget && cold) this.liveCold = capRecord([...this.liveCold, { at, bpm: bpmT, clean: t.clean, gap: null, ind }]);
    else if (t.atTarget && wu !== undefined) this.liveChecks = capRecord([...this.liveChecks, { at, bpm: bpmT, clean: t.clean, wu, ind }]);
    if (!(t.clean && t.atTarget)) return;
    this.live.push({ at, bpm: Math.round(r * LIVE_TARGET), ...(cold ? { cold: true as const } : {}), ...(wu !== undefined ? { wu } : {}) });
    this.live = trimPassLog(this.live, 60);
    const rd = this.link.retainFrom?.() ?? null;
    const st = {
      itemId: 'sim',
      key: 0,
      passLog: this.live,
      history: [],
      takeLog: this.liveTakes,
      // a technique item measured cold from its first take (the coach's working takes qualify)
      coldSince: this.live[0].at < (this.liveCold[0]?.at ?? '~') ? this.live[0].at : this.liveCold[0].at,
      ...(this.liveCold.length ? { cold: this.liveCold } : {}),
      ...(this.liveChecks.length ? { checks: this.liveChecks } : {}),
      ...(this.firstTargetAt !== null ? { firstTargetAt: liveAt(this.firstTargetAt) } : {}),
      ...(rd !== null ? { retainFrom: liveAt(rd) } : {}),
    } as unknown as ItemState;
    const p = itemPass(st, 0, LIVE_TARGET, this.link.rules);
    if (p.target) {
      this.passedAt = t.at;
      this.passedBy = p.by ?? 'normal';
      if (this.passedBy === 'normal') {
        this.normalDay = t.day;
        this.normalAt = t.at;
      }
    }
  }

  /** A clean cold take at the probe band on a later day (≥ 8 h, a different local day) than the first target: §1.6 `established`. */
  get established(): boolean {
    return this.counting.includes(true);
  }

  /** §1.6 counting take: a first cold take of a later day (≥ 8 h and a different local day after the first target). */
  isCounting(t: Take): boolean {
    return t.cold && t.firstColdOfDay && t.atTarget && this.firstTargetAt !== null && t.day > (this.firstTargetDay as number) && t.at - this.firstTargetAt >= LATER_DAY_HOURS;
  }

  /** The variant's cold rule, checked after each counting check. */
  private coldRuleMet(): boolean {
    const rule = EVIDENCE_RULE[this.evidence];
    const c = rule.pooled && this.pool ? this.pool : this.counting;
    if (c.length < rule.minChecks) return false;
    const last = (k: number) => c.slice(Math.max(0, c.length - k));
    const clean = (xs: boolean[]) => xs.filter(Boolean).length;
    switch (this.variant) {
      case 'V1': {
        const w = last(6);
        return this.pairDoneAt !== null && clean(w) / w.length >= 2 / 3;
      }
      case 'V2':
        return clean(last(4)) >= 3;
      case 'V3': {
        const s = clean(c);
        return c.length >= 3 && 1 - betaCdf(0.6, 1 + s, 1 + c.length - s) >= 0.85;
      }
      default:
        return this.pairDoneAt !== null;
    }
  }

  /**
   * v15 (§1.6): a skipped due check: on a later day the cell's counting cold check was due (offered at the probe band) but
   * the cell was sounded that day before, or without, it. It is a counting miss: it enters the clean share and resets a
   * pending pair. Honest learners, who play the cold check first (§1.4), never produce one.
   */
  addSkip(at: number, day: number): boolean {
    if (!this.due(at, day)) return false;
    if (this.pairDoneAt === null) this.pendingDay = null;
    this.counting.push(false);
    if (this.pool) this.pool.push(false);
    return true;
  }

  /** A counting cold check would count at this time (unpassed; a later day, ≥ 8 h after the first target). */
  due(at: number, day: number): boolean {
    return this.passedAt === null && this.firstTargetAt !== null && day > (this.firstTargetDay as number) && at - this.firstTargetAt >= LATER_DAY_HOURS;
  }

  add(t: Take): void {
    this.lastCounting = false;
    if (t.warmUp) {
      // a declared warm-up: no evidence for any variant; LIVE notes whether it warmed the cell
      if (this.variant === 'LIVE' && this.passedAt === null) this.addLive(t);
      return;
    }
    if (t.cold && t.firstColdOfDay && t.atTarget) this.coldLog.push({ at: t.at, day: t.day, clean: t.clean });
    if (this.passedAt !== null) return; // passed stays passed (SP §4.2)
    const counting = this.isCounting(t);
    this.lastCounting = counting;
    if (this.pairDoneAt === null) {
      // v15: a pending first clean older than PENDING_MAX_DAYS expires (a long break cannot complete a pair).
      if (counting && this.pendingDay !== null && t.day - this.pendingDay > PENDING_MAX_DAYS) this.pendingDay = null;
      if (counting && t.clean) {
        if (this.pendingDay !== null && this.pendingDay !== t.day) this.pairDoneAt = t.at;
        else this.pendingDay = t.day;
      } else if (!t.clean && t.cold && t.atTarget && (this.reset === 'anyCold' ? this.firstTargetAt !== null : counting)) {
        this.pendingDay = null;
      }
    }
    if (counting) {
      this.counting.push(t.clean);
      if (this.pool) this.pool.push(t.clean);
      if (this.coldDoneAt === null && this.coldRuleMet()) this.coldDoneAt = t.at;
    }
    if (t.clean && t.atTarget) {
      if (this.firstTargetAt === null) {
        this.firstTargetAt = t.at;
        this.firstTargetDay = t.day;
      }
      this.cleanCount++;
      this.cleanDays.add(t.day);
      if (this.warmDoneAt === null && this.cleanCount >= 3 && this.cleanDays.size >= 2) this.warmDoneAt = t.at;
    }
    // LIVE: the app's itemPass over the replayed pass log (the bookkeeping above still feeds the planner and the guard)
    if (this.variant === 'LIVE') this.addLive(t);
    else if (this.warmDoneAt !== null && this.coldDoneAt !== null) this.passedAt = Math.max(this.warmDoneAt, this.coldDoneAt);
  }
}

/**
 * §1.4 / §1.6 merge downgrade (v18, round 19 #5): the cold take at `at`, downgraded to warm at merge, was a warm-first
 * skip of its due check, so on replay it counts as a counting MISS (it enters the V1 share and resets a pending pair),
 * never as nothing. Returns the take log for replay (`itemPassAt`); a pass that no longer replays is revoked by the caller
 * under the 24 h rule.
 */
export function downgradeTakeAtMerge(takes: Take[], at: number): Take[] {
  return takes.map((t) => (t.at === at && t.cold && t.firstColdOfDay ? { ...t, clean: false } : t));
}

/** §1.6 item pass over a whole take log (time order): the time of the pass, or null. */
export function itemPassAt(takes: Take[], reset: ResetMode = 'anyCold', variant: PassVariant = DEFAULT_PASS_VARIANT, evidence: PassEvidence = DEFAULT_PASS_EVIDENCE, pool?: boolean[]): number | null {
  const tr = new ItemPassTracker(reset, variant, evidence, pool);
  for (const t of takes) tr.add(t);
  return tr.passedAt;
}
