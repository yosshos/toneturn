// The one level structure for every area (docs/SPEC-AREA-MEASURE.md §2.4, §2.5, §4; REP §4.2, D5; the unified engine
// rule, owner 2026-12-06): the tier test on practice evidence makes a tier READY; a short cold PROMOTION ROUND at that
// tier promotes it. `promote()` is the only path from ready to level; only the round CONTENT differs, chosen from the
// registry of four round kinds (`roundKindOf`):
//   • cold-takes (Technique, the drill-content areas, Comping, Time, Touch; voice in M5): 3 takes of 3 different passed
//     exercises at tiers ≥ t, each its session check, ≥ 2 clean and none `not` (SKILLS-FIX §1.7); the composition rule
//     is areaRound.ts `validComposition`;
//   • fresh-items (Sight-reading, By ear): 2–3 keys sampled from the level's set, one fresh stage-c take each, the frozen
//     rule on each take (practice/freshRound.ts `freshRoundTries`);
//   • unseen-blocks (Improvisation from Level 2 on a block route, SPEC-SKILLS-FIX §3.4): 3 studio block takes in the
//     levels' held-out keys, ≥ 2 clean and none with a failed card (a failed card is a `not`: the cold-takes rule);
//   • ear-sprt (Ear): the shared runner's shell (roundRun.ts: brief, Later = next session, one round a session, the end
//     card; the record is a RoundRecord with the SPRT fields) around earLevel.ts's frozen readiness and SPRT decision;
//     its retry wait is `retryWait` in qualifying sessions (owner 2026-12-18; growing 2-3-4, owner 2026-12-21), not calendar days.
// Repertoire has NO round (owner decision 2026-12-18; SPEC-REPERTOIRE-READING §4.2, SPEC-AREA-MEASURE §4): its tier test is
// the level — 3 learned pieces (each one clean run) credited at ≥ t in ≥ 2 keys make level t at once, and the learner's own
// pieces are the only evidence. `roundKindOf` is null for it and its `promote()` input says `noRound`.
// Level 0 needs no round (the first level is never held behind a check). Owner decision 2026-12-20: the round is an
// EXAM, cold + random. It may be taken the same session the tier became ready: its items are drawn at random from the
// level's items not played in the last COLD_GAP (roundPlan.ts); when too few cold items exist, the round is folded into
// the next session as its first cold takes (`RoundCand.folded`). Failing is never a loss: the level stays; after a failed
// round at (area, t) a new one counts only after a gently GROWING wait (owner decision 2026-12-21, variant C):
// `retryWait(k)` = min(k + 1, RETRY_SESSIONS_MAX) more QUALIFYING practice sessions in the area after the k-th failed round
// (2, 3, then 4 at most; sessions ≥ 2 h apart, D0; ≥ 3 takes or ≥ 5 active minutes, v1.3 RT1) and ≥ RETRY_FLOOR_H hours
// since the failed round, plus fresh evidence since it (the caller's `fresh`). The retry tests ONLY the items that failed:
// the passed ones stay passed (`RoundRecord.kept`, `retryBasis`) and the round rule judges them together, unchanged.
// Owner decision 2026-12-21 (default'): a clean round take is kept only when the learner has played that item clean in
// practice since the round (`RetryPractice.cleanSince`) and no practice of it missed since (`missedSince`); otherwise the
// retry tests it again. Kept takes hold for ONE retry only (a failed retry is followed by a whole fresh round). A failed
// round at t never blocks t − 1 (RT9): the loop below tries every ready tier above the level, each under its own wait.
//
// SKILLS-FIX §1.6 (B1–B3, owner Q2): a try of a cold-takes or unseen-blocks round is an ANNOUNCED round record
// (`RoundRecord`, the row `ax:<course>:log:round:<area>`): only takes stamped with the record's id (`rid`) are in it;
// nothing is read from the take logs. An open record whose session ended is closed on read (`roundStatus`,
// `closedRecords`); `recordTries` turns the records into tries; `roundCountsNow` is the one eligibility gate `promote()`
// and the round planner share (B4). Sight-reading and By ear (fresh-items) read their round takes by the round salt
// the served round stamps on each one (practice/freshRound.ts: announced too, nothing else is stored). Sessions are
// derived on read from the merged take times (RT5); the promoted high-water is the area's stored `rankHW` (sticky).

import type { CourseId } from './courses';
import { CHART_TIERS } from './charts';
import { COURSE_DEFS } from './registry';
import type { Verdict } from './drills/types';
import type { RoundMeas } from './roundMiss';
import { COLD_GAP_MS, qualifies, sessionIndex, type Session } from './measure/sessionsAdapter';

/** §2.4 the four round kinds (Repertoire has none: owner 2026-12-18). */
export type RoundKind = 'cold-takes' | 'fresh-items' | 'unseen-blocks' | 'ear-sprt';
export type RoundStatus = 'open' | 'abandoned' | 'passed' | 'failed' | 'closed';

/** One counted take of a round (SKILLS-FIX §1.6 adds `tier` and `at`; absent = the record's `t` / `startedAt`). */
export interface RoundTake {
  exerciseId: string;
  key: number | null;
  verdict: Verdict;
  tier?: number;
  at?: number;
  /** What a take that was not clean measured against its target (roundMiss.ts): the failed round's end line. */
  meas?: RoundMeas;
}

/** §2.4 one round, as a round log row holds it (`ax:<course>:log:round:<area>`; Ear's row is the same type + SPRT fields).
 *  SKILLS-FIX §1.6: the id is the round id `rid` (`roundRid`), the one every counted take of the round carries on its
 *  item's cold / checks entry (an improvisation block take: on its `improvLog` entry). */
export interface RoundRecord {
  id: string;
  course: CourseId;
  area: string;
  t: number;
  kind: RoundKind;
  deviceId: string;
  startedAt: number;
  status: RoundStatus;
  retry: boolean;
  takes: RoundTake[];
  shown: boolean;
  /** SPEC-SKILLS-FIX §1.6: the served item ids, and the record version. */
  items?: string[];
  v?: 1;
  /** Owner 2026-12-20: a retry tests only the items that failed; the clean takes of the failed attempt(s) it continues
   *  stay passed and are carried here. The round rule reads `kept` + `takes` together (`roundTakesOf`), unchanged. */
  kept?: RoundTake[];
}

/** The takes the round rule judges: the carried clean ones of a retry first, then the record's own (time order). */
export const roundTakesOf = (rec: Pick<RoundRecord, 'takes' | 'kept'>): RoundTake[] => [...(rec.kept ?? []), ...rec.takes];

/** The counted takes this record itself still needs: the round's size minus what a retry carries. */
export const recordNeed = (rec: Pick<RoundRecord, 'kind' | 'kept'>): number => Math.max(1, roundSize(rec.kind) - (rec.kept?.length ?? 0));

/** §1.6 the round id (= the record id): `<deviceId>:<course>:<area>:<startedAt base36>`. */
export const roundRid = (deviceId: string, course: CourseId, area: string, startedAt: number): string => `${deviceId}:${course}:${area}:${Math.round(startedAt).toString(36)}`;

/** SPEC-SKILLS-FIX §3.1 rule 6 / M10: what the round kind of an area depends on beyond the area (improvisation only). */
export interface RoundKindCtx {
  /** The tier the round checks. */
  t?: number;
  /** This device can play block takes (keys with MIDI, improvEvidence.ts `blockRoute`). */
  blockRoute?: boolean;
}

/** §2.4 / §3.1 the round kind of an area: one registry for every course (Ear's areas → ear-sprt). Improvisation is
 *  route-aware (SPEC-SKILLS-FIX M10): unseen-blocks from Level 2 where this device has a block route and the level has a
 *  chart of its own (never a chart above or below it: 2026-12-21, so Levels 2 and 6 are cold-takes), else cold-takes on
 *  its drill families (owner Q4: guitar, bass and voice rise from drills). A record keeps the kind it was played as.
 *  Null = the area has no round: Repertoire (owner 2026-12-18), whose ready tier is its level at once. */
export function roundKindOf(course: CourseId, area: string, ctx: RoundKindCtx = {}): RoundKind | null {
  if (COURSE_DEFS[course].modes[0].instrument === null) return 'ear-sprt'; // the course with no instrument: Ear
  if (area === 'repertoire') return null;
  if (area === 'reading' || area === 'byear') return 'fresh-items';
  if (area === 'improv') return ctx.blockRoute && (ctx.t ?? 0) >= 2 && CHART_TIERS.has(ctx.t ?? 0) ? 'unseen-blocks' : 'cold-takes';
  return 'cold-takes';
}

/**
 * The areas whose round is registered but not wired through `promote()` yet, by build phase (SPEC-AREA-MEASURE §9):
 * they keep their pre-spec rule until then (tests/areaMeasure.test.ts `am-one-round` reads this list).
 */
export const ROUND_PENDING: Readonly<Record<string, string>> = {
  'voice:*': 'M5 (sung cold-takes round, legacy records)',
};
export const roundPending = (course: CourseId, area: string): string | null =>
  ROUND_PENDING[`${course}:*`] ?? ROUND_PENDING[`*:${area}`] ?? ROUND_PENDING[`${course}:${area}`] ?? null;

/** Owner decision 2026-12-21 (variant C): the wait after the FIRST failed round, in qualifying practice sessions… */
export const RETRY_SESSIONS_FIRST = 2;
/** …growing by one session per further failed round, to at most this many. */
export const RETRY_SESSIONS_MAX = 4;
/** §2.5 the one retry wait: after the k-th failed round at (area, t), this many practice sessions in the area (every
 *  course, Ear included: earLevel.ts `roundView`): 2, 3, 4, 4, … (owner 2026-12-21; fixed 2 on 2026-12-20; 3·2^(k−1)
 *  before). */
export const retryWait = (k: number): number => (k <= 0 ? 0 : Math.min(RETRY_SESSIONS_FIRST + k - 1, RETRY_SESSIONS_MAX));
/** §2.5 v1.3: and at least this many hours since the failed round (a floor against tiny-session farming). */
export const RETRY_FLOOR_H = 20;
const RETRY_FLOOR_MS = RETRY_FLOOR_H * 3600_000;

/** §2.5 fresh evidence for a Sight-reading / By ear retry: this many new measuring takes at ≥ t since the failed round.
 *  (The round itself is practice/freshRound.ts: 2–3 sampled keys, one fresh take each; the interim "4 in one sitting,
 *  ≥ 3 clean" rule is gone.) */
export const READ_ROUND_N = 4;
/** The cold-takes round (§4): this many counted takes, this many clean (and none `not`, SKILLS-FIX §1.7). The
 *  unseen-blocks round has the same size and rule (§3.4: a failed card is a `not`). */
export const ROUND_TAKES = 3;
export const ROUND_CLEAN = 2;

/** One round taken (or the takes that stand as one), at the time of its last counted take. */
export interface RoundTry {
  at: number;
  pass: boolean;
  /** The tier of the try's content: the lowest tier among its takes. A pass
   *  counts at every tier ≤ it; a FAILED try counts only at the tier it tried (`triedTier`). Absent = the try belongs
   *  to the tier it was asked for. */
  t?: number;
}

export interface PromotionIn {
  /** The tier the tier test holds at on practice evidence (axisRankStageA's rank, Technique's too since owner 2026-12-15). */
  ready: number | null;
  /** The stored promoted high-water (rankHW). */
  hw: number | null;
  /** When tier t became ready (ms; null = not ready). */
  readyAt(t: number): number | null;
  /** The round takes that count for tier t, after `after` (ms), in time order. */
  tries(t: number, after: number): RoundTry[];
  /** The practice sessions in this area (sessionsAdapter.ts), oldest first: the later-session and the retry rules. */
  sessions: readonly Session[];
  /** The area has no round (Repertoire, owner 2026-12-18): a ready tier is promoted at once, to the highest ready tier. */
  noRound?: boolean;
  /** §2.5 fresh evidence for a retry at t between a failed round and the next one (ms); absent = always. */
  fresh?(t: number, from: number, to: number): boolean;
}

export interface PromotionOut {
  /** The promoted level (≥ hw; ≤ ready unless hw is higher). */
  level: number | null;
  /** The high-water to store. */
  hw: number | null;
  /** The ready tier still waiting for its round (null = none). */
  waiting: number | null;
  /** After a failed round: the practice sessions still needed before a retry counts (0 / null = a retry counts now). */
  retryIn: number | null;
}

/** The index of the session `at` falls in, or the last session that started before it (−1 = before every session). */
function sessionOfAt(sessions: readonly Session[], at: number): number {
  const i = sessionIndex(sessions, at);
  if (i >= 0) return i;
  let j = -1;
  for (let k = 0; k < sessions.length; k++) if (sessions[k].start <= at) j = k;
  return j;
}

/**
 * The tier a try was a check of: the highest tier ready by the time of the try (owner 2026-12-20: the same session
 * counts), up to the try's content tier and the ready tier — the round on offer then. A failed check is a failed try at
 * THAT tier only: it never grows the wait of a lower tier (a failed Level-3 check must not hold the learner at Level 0).
 * Null = the try has no content tier (it belongs to the tier it was asked for).
 */
function triedTier(i: PromotionIn, x: RoundTry): number | null {
  if (x.t === undefined) return null;
  for (let t = Math.min(x.t, i.ready ?? -1); t > 0; t--) {
    const r = i.readyAt(t);
    if (r !== null && r < x.at) return t;
  }
  return 0;
}

/** The retry state of tier t's round after the tries so far (§2.5): failed tries counted, the last one's session and time. */
interface GateState {
  k: number;
  failedSess: number;
  failedAt: number;
}

/** The qualifying sessions strictly between two session indexes (RT1). */
const between = (i: PromotionIn, a: number, b: number): number => i.sessions.slice(a + 1, Math.max(a + 1, b)).filter(qualifies).length;

/**
 * SKILLS-FIX §1.3 step 1 (B4) the one gate: does a try of tier t in session `xs` at time `at` count? It lies after the
 * tier became ready (the caller's `tries(t, readyAt)`; owner 2026-12-20: the same session counts, the round's items are
 * cold by the planner's draw); a failed check of another tier (`tried`) is no try at t; after k failed tries, the growing
 * retry wait, the hour floor and fresh evidence. `passedRound` asks it for every try, `roundCountsNow` for a passing try
 * now: one rule, two callers.
 */
function tryGate(i: PromotionIn, t: number, g: GateState, x: { at: number; xs: number; pass: boolean; tried: number | null }): boolean {
  // a failed check of another tier is no try at t (a pass of a higher tier's content still counts at t)
  if (!x.pass && x.tried !== null && x.tried !== t) return false;
  if (g.k > 0) {
    if (between(i, g.failedSess, x.xs) < retryWait(g.k) || x.at - g.failedAt < RETRY_FLOOR_MS) return false;
    if (i.fresh && !i.fresh(t, g.failedAt, x.at)) return false;
  }
  return true;
}

/** Tier t's tries through the gate, in order: passed (the first valid passing try), else the gate state after the failed ones. */
function walkTries(i: PromotionIn, t: number, readyAt: number): { passed: boolean; g: GateState } {
  const g: GateState = { k: 0, failedSess: -1, failedAt: 0 };
  for (const x of i.tries(t, readyAt)) {
    const xs = sessionOfAt(i.sessions, x.at);
    if (!tryGate(i, t, g, { at: x.at, xs, pass: x.pass, tried: x.pass ? null : triedTier(i, x) })) continue;
    if (x.pass) return { passed: true, g };
    g.k++;
    g.failedSess = xs;
    g.failedAt = x.at;
  }
  return { passed: false, g };
}

/** Tier t's round, if passed: the first valid passing try (each failed one at t grows the wait, §2.5). */
function passedRound(i: PromotionIn, t: number): { passed: boolean; retryIn: number | null } {
  const at = i.readyAt(t);
  if (at === null) return { passed: false, retryIn: null };
  // §2.4 Level 0 needs no round; an area with no round (Repertoire) promotes its ready tier at once
  if (t <= 0 || i.noRound) return { passed: true, retryIn: null };
  const { passed, g } = walkTries(i, t, at);
  if (passed) return { passed: true, retryIn: null };
  if (g.k === 0) return { passed: false, retryIn: null };
  const since = between(i, g.failedSess, i.sessions.length);
  return { passed: false, retryIn: Math.max(0, retryWait(g.k) - since) };
}

/** Owner 2026-12-21: the failed tries at tier t so far that grew its wait (0 = none, or the round passed). The retry
 *  brief says when the NEXT try would come should this one miss: `retryWait(roundFails(i, t) + 1)`. */
export function roundFails(i: PromotionIn, t: number): number {
  const at = i.readyAt(t);
  if (at === null || t <= 0 || i.noRound) return 0;
  const { passed, g } = walkTries(i, t, at);
  return passed ? 0 : g.k;
}

/**
 * SKILLS-FIX §1.3 step 1 (B4): would a passing round of tier t taken at `now` promote tier t? True exactly when t ≥ 1 is
 * ready and above the stored level (`hw`), its round has not passed yet, and a passing try at `now` passes `tryGate`:
 * after k failed tries, the growing retry wait, the RETRY_FLOOR_H floor and fresh evidence hold (the session of `now` is the
 * current one; a new one when `now` is ≥ COLD_GAP_MS after the area's last take). Owner 2026-12-20: the session the tier
 * became ready in counts (the round's items are cold by the planner's draw). The planner
 * serves a round only when this holds (`row.round.countsNow`); tests/roundRecord.test.ts `rf-eligible-oracle` checks it
 * against `promote()` itself.
 */
export function roundCountsNow(i: PromotionIn, t: number, now: number): boolean {
  if (i.noRound || t <= 0 || i.ready === null || t > i.ready || (i.hw !== null && i.hw >= t)) return false;
  const at = i.readyAt(t);
  if (at === null) return false;
  // already at t or above (a higher tier's round may have passed): a round at t changes nothing
  const cur = promote(i).level;
  if (cur !== null && cur >= t) return false;
  const { passed, g } = walkTries(i, t, at);
  if (passed) return false;
  const last = i.sessions[i.sessions.length - 1];
  const xs = !last || now - last.end >= COLD_GAP_MS ? i.sessions.length : sessionOfAt(i.sessions, now);
  return tryGate(i, t, g, { at: now, xs, pass: true, tried: null });
}

/** The promoted level: the highest ready tier whose round passed (or the stored high-water). */
export function promote(i: PromotionIn): PromotionOut {
  const hw = i.hw;
  if (i.ready === null || (hw !== null && i.ready <= hw)) return { level: hw, hw, waiting: null, retryIn: null };
  let retryIn: number | null = null;
  for (let t = i.ready; t > (hw ?? -1); t--) {
    const r = passedRound(i, t);
    if (t === i.ready) retryIn = r.retryIn;
    if (r.passed) return { level: t, hw: t, waiting: t < i.ready ? i.ready : null, retryIn: t < i.ready ? retryIn : null };
  }
  return { level: hw, hw, waiting: i.ready, retryIn };
}

/** The time tier t became ready from sticky pass records: the `need`-th earliest record at ≥ t (one per exercise). */
export function readyAtOf(passes: readonly { exerciseId: string; tier: number; at: number }[], t: number, need = 3): number | null {
  const first = new Map<string, number>();
  for (const p of passes) if (p.tier >= t) first.set(p.exerciseId, Math.min(first.get(p.exerciseId) ?? Infinity, p.at));
  const ats = [...first.values()].sort((a, b) => a - b);
  if (!ats.length) return null;
  return ats[Math.min(need, ats.length) - 1];
}

/** §2.5 fresh evidence for a fresh-items retry: ≥ 4 new fresh attempts at tier ≥ t between the failed round and the next. */
export const freshItemsSince = (attempts: readonly { at: string; tier: number }[]) => (t: number, from: number, to: number): boolean =>
  attempts.filter((a) => {
    const at = Date.parse(a.at);
    return a.tier >= t && at > from && at < to;
  }).length >= READ_ROUND_N;

// ---------------------------------------------------------------------------------------------------------------------
// SKILLS-FIX §1.6 the announced round record is the try (B1, B2, B3, m19; owner Q2)

/** §1.6 the status merge order: a later stage wins (passed > failed > closed > abandoned > open). */
const STATUS_RANK: Record<RoundStatus, number> = { open: 0, abandoned: 1, closed: 2, failed: 3, passed: 4 };
/** A round row keeps this many records (the newest by start): far more than any area's tries. */
export const ROUND_RECORDS_CAP = 200;

/** One record's two copies (same id): the higher status, the union of takes by (exerciseId, at) and of served items. */
export function mergeRoundRecord(a: RoundRecord, b: RoundRecord): RoundRecord {
  const takes = new Map<string, RoundTake>();
  for (const x of [...a.takes, ...b.takes]) {
    const k = `${x.exerciseId}|${x.at ?? ''}`;
    if (!takes.has(k)) takes.set(k, x);
  }
  const items = [...new Set([...(a.items ?? []), ...(b.items ?? [])])];
  const st = STATUS_RANK[b.status] > STATUS_RANK[a.status] ? b.status : a.status;
  return {
    ...a,
    status: st,
    startedAt: Math.min(a.startedAt, b.startedAt),
    shown: a.shown || b.shown,
    retry: a.retry || b.retry,
    ...(a.kept ?? b.kept ? { kept: a.kept ?? b.kept } : {}),
    takes: [...takes.values()].sort((x, y) => (x.at ?? 0) - (y.at ?? 0) || (x.exerciseId < y.exerciseId ? -1 : x.exerciseId > y.exerciseId ? 1 : 0)),
    ...(items.length ? { items } : {}),
  };
}

const okRecord = (r: unknown): r is RoundRecord => {
  const x = r as RoundRecord;
  return !!x && typeof x === 'object' && typeof x.id === 'string' && typeof x.startedAt === 'number' && Number.isFinite(x.startedAt) && x.status in STATUS_RANK && Array.isArray(x.takes);
};

/** Two round rows' records: union by id (`mergeRoundRecord`), the newest ROUND_RECORDS_CAP by start, oldest first.
 *  Order-free; malformed entries are dropped. */
export function mergeRoundRecords(a: readonly unknown[] = [], b: readonly unknown[] = []): RoundRecord[] {
  const m = new Map<string, RoundRecord>();
  for (const r of [...a, ...b]) {
    if (!okRecord(r)) continue;
    const cur = m.get(r.id);
    m.set(r.id, cur ? mergeRoundRecord(cur, r) : r);
  }
  return [...m.values()].sort((x, y) => x.startedAt - y.startedAt || (x.id < y.id ? -1 : x.id > y.id ? 1 : 0)).slice(-ROUND_RECORDS_CAP);
}

/** The counted takes a complete record-based round has (cold-takes, unseen-blocks, voice: 3). */
export const roundSize = (_kind: RoundKind): number => ROUND_TAKES;

const takeAt = (rec: RoundRecord, x: RoundTake): number => x.at ?? rec.startedAt;
const lastTakeAt = (rec: RoundRecord): number => rec.takes.reduce((m, x) => Math.max(m, takeAt(rec, x)), rec.startedAt);
const byTime = (rec: RoundRecord): RoundTake[] => [...rec.takes].sort((a, b) => takeAt(rec, a) - takeAt(rec, b));

/**
 * The pass rule of a round's counted takes (time order; the first `roundSize` count; fewer never pass): ≥ ROUND_CLEAN
 * clean and none `not` (§1.7; unseen-blocks §3.4: ≥ 2 of 3 clean, none with a failed card — a failed card is its `not`).
 */
export function roundPasses(kind: RoundKind, takes: readonly Pick<RoundTake, 'verdict'>[]): boolean {
  const n = roundSize(kind);
  if (takes.length < n) return false;
  const xs = takes.slice(0, n);
  return xs.filter((x) => x.verdict === 'clean').length >= ROUND_CLEAN && !xs.some((x) => x.verdict === 'not');
}

/**
 * §1.6 (B2, m19) a record's status on read. A final record (passed, failed, abandoned, closed) stays as it is. An OPEN
 * record whose session has ended — a later session of the area starts ≥ COLD_GAP_MS after its last take, or `now` is ≥
 * that — closes:
 *   • with all its counted takes in (the runner stopped before writing the end) → passed / failed by the pass rule;
 *   • else any take not clean → failed (leaving after a miss or an `almost` is a failed round);
 *   • else abandoned (no try).
 * An open record of a session still running stays open. Pure; the closed status is written back at the row's next write.
 */
export function roundStatus(rec: RoundRecord, sessions: readonly Session[], now: number): RoundStatus {
  if (rec.status !== 'open') return rec.status;
  const last = lastTakeAt(rec);
  const ended = now - last >= COLD_GAP_MS || sessions.some((s) => s.start > last && s.start - last >= COLD_GAP_MS);
  if (!ended) return 'open';
  const takes = byTime(rec);
  if (takes.length >= recordNeed(rec)) return roundPasses(rec.kind, roundTakesOf({ kept: rec.kept, takes })) ? 'passed' : 'failed';
  return takes.some((x) => x.verdict !== 'clean') ? 'failed' : 'abandoned';
}

/** The session a record lies in (its first take; with no take, its start): the one-try-per-session rule. */
const recSession = (rec: RoundRecord, sessions: readonly Session[]): number => sessionOfAt(sessions, rec.takes.length ? takeAt(rec, byTime(rec)[0]) : rec.startedAt);

/**
 * The records as `recordTries` reads them: each closed on read (`roundStatus`), then one try per session per area (§1.6):
 * when two devices both announced a round in one session, the earlier `startedAt` (then the smaller id) counts and the
 * other reads `closed`. Pure.
 */
export function closedRecords(records: readonly RoundRecord[], sessions: readonly Session[], now: number): RoundRecord[] {
  const out = records.map((r) => {
    const st = roundStatus(r, sessions, now);
    return st === r.status ? r : { ...r, status: st };
  });
  const final = (r: RoundRecord) => r.status === 'passed' || r.status === 'failed';
  const firstOf = new Map<number, string>();
  for (const r of [...out].sort((a, b) => a.startedAt - b.startedAt || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))) {
    if (!final(r)) continue;
    const s = recSession(r, sessions);
    if (!firstOf.has(s)) firstOf.set(s, r.id);
  }
  const keep = new Set(firstOf.values());
  return out.map((r) => (final(r) && !keep.has(r.id) ? { ...r, status: 'closed' as const } : r));
}

/**
 * §1.6 the tries of tier t after `after` (ms; its first take after it): one per `passed` / `failed` record whose counted
 * takes are all at ≥ t, at its last take's time (a logged take, so inside a derived session: B3); `pass` = the status is passed AND the pass rule
 * holds on its takes; `t` = the lowest take tier. A record with all its takes in whose takes fail `validate` (cold-takes:
 * the planner's `validComposition`) is malformed and skipped, and so is a `passed` record short of takes; a `failed`
 * record short of takes (the learner left after a miss, m19) is a failed try as it stands. Read closed records
 * (`closedRecords`): open, abandoned and closed ones give no try. In time order.
 */
export function recordTries(records: readonly RoundRecord[], t: number, after: number, validate?: (rec: RoundRecord, takes: readonly RoundTake[]) => boolean): RoundTry[] {
  const out: RoundTry[] = [];
  for (const rec of records) {
    if ((rec.status !== 'passed' && rec.status !== 'failed') || !rec.takes.length) continue;
    const own = byTime(rec);
    // owner 2026-12-20: a retry's carried clean takes join its own; the round rule and the composition read them together
    const takes = roundTakesOf({ kept: rec.kept, takes: own });
    const lo = Math.min(...takes.map((x) => x.tier ?? rec.t));
    if (lo < t) continue;
    const at = takeAt(rec, own[own.length - 1]);
    // owner 2026-12-20 (the same session counts): a round that began before the tier was ready is no check of it
    if (!(takeAt(rec, own[0]) > after)) continue;
    const complete = takes.length >= roundSize(rec.kind);
    if (!complete && rec.status === 'passed') continue;
    if (complete && validate && !validate(rec, takes)) continue;
    out.push({ at, pass: rec.status === 'passed' && roundPasses(rec.kind, takes), t: lo });
  }
  return out.sort((a, b) => a.at - b.at);
}

/** The take times of round records (they join the area's practice sessions, so a session of only round takes is one). */
export const roundTakeTimes = (records: readonly RoundRecord[]): number[] => records.flatMap((r) => r.takes.map((x) => x.at ?? r.startedAt));

/** Owner 2026-12-20: what a retry of tier t continues — the newest final record at t (closed on read: `closedRecords`)
 *  when it FAILED. `kept` = its clean takes that stay passed; `failed` = the items the retry tests (take ids: a drill's
 *  exercise id, a block's level id): the takes that were not clean, the clean ones not confirmed in practice (below) and
 *  the served items never played (a round left after a miss, m19). Null = no failed attempt to continue. Pure.
 *  Owner decision 2026-12-21 (default'): a clean round take is KEPT only when the learner has played that item clean in
 *  practice since the round (`practice.cleanSince(id, roundEnd)`) and no practice of it missed since
 *  (`practice.missedSince`); a clean take still waiting for that clean practice take is `pending` (in `failed`: the retry
 *  re-tests it unless it is confirmed first). Kept takes hold for ONE retry: when the failed record was itself a retry,
 *  nothing is kept and `retest` is false (the next round is a whole fresh one; `failed` still names what missed, for the
 *  planner's focus). */
export interface RetryBasis {
  /** The failed record's id, and the kind it was played as (a retry continues only a round of the same kind). */
  of: string;
  kind: RoundKind;
  /** The next round re-tests `failed` and carries `kept` (false: a whole fresh round, the failed record was a retry). */
  retest: boolean;
  kept: RoundTake[];
  /** The take ids the retry tests (a drill's exercise id, a block's level id), `pending` among them. */
  failed: string[];
  /** The take ids clean in the round and not yet played clean in practice since: kept once they are, else re-tested. */
  pending: string[];
  /** The key each failed item was served in (take id → key): the retry plays the same item when it can. */
  keys: Record<string, number | null>;
}
/** The learner's practice of an item (take id) after a round ended at `since` (ms), outside any round. */
export interface RetryPractice {
  /** A practice take of the item was clean since. */
  cleanSince(id: string, since: number): boolean;
  /** A practice take of the item missed since (a cold take not clean, or its latest takes failing). */
  missedSince(id: string, since: number): boolean;
}
export function retryBasis(records: readonly RoundRecord[], t: number, practice: RetryPractice): RetryBasis | null {
  const fin = records.filter((r) => r.t === t && (r.status === 'passed' || r.status === 'failed') && r.kind !== 'fresh-items' && r.kind !== 'ear-sprt');
  const last = fin.reduce<RoundRecord | null>((m, r) => (!m || lastTakeAt(r) > lastTakeAt(m) ? r : m), null);
  if (!last || last.status !== 'failed') return null;
  const all = roundTakesOf({ kept: last.kept, takes: byTime(last) });
  const end = lastTakeAt(last);
  const retest = !last.retry && !last.kept?.length;
  const size = roundSize(last.kind);
  const clean = retest ? all.filter((x) => x.verdict === 'clean' && !practice.missedSince(x.exerciseId, end)) : [];
  const kept = clean.filter((x) => practice.cleanSince(x.exerciseId, end)).slice(0, Math.max(0, size - 1));
  const keptIds = new Set(kept.map((x) => x.exerciseId));
  const failed: string[] = [];
  const pending: string[] = [];
  const keys: Record<string, number | null> = {};
  for (const x of all) {
    if (keptIds.has(x.exerciseId) || failed.includes(x.exerciseId)) continue;
    // a failed retry: its clean takes are not carried and not re-tested (the next round is a whole fresh one)
    if (!retest && x.verdict === 'clean') continue;
    failed.push(x.exerciseId);
    keys[x.exerciseId] = x.key;
    if (x.verdict === 'clean' && clean.includes(x)) pending.push(x.exerciseId);
  }
  const played = new Set(all.map((x) => x.exerciseId));
  for (const id of last.items ?? []) {
    const [base, k] = id.split('@');
    if (failed.length + kept.length >= size) break;
    if (played.has(base) || keptIds.has(base) || failed.includes(base)) continue;
    failed.push(base);
    if (k !== undefined) keys[base] = Number(k);
  }
  return { of: last.id, kind: last.kind, retest, kept, failed, pending, keys };
}
