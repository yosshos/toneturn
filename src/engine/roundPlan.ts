// The promotion-round planner (docs/SPEC-SKILLS-FIX.md §1.2, §1.3, §1.5): every module asks it at session start which
// round, if any, opens the session. Pure: no UI, no runner (roundRun.ts), no storage.
//
//   • how many: 1 round per session; 2 when the session's planned length is ≥ ROUND2_MIN minutes and the first has ended
//     (passed, failed or abandoned); never 2 of one area; Ear at most 1. An offer the learner put off (Later) counts as
//     that session's offer, so a session never sees a third (§1.5 rule 8) and a short one never a second.
//   • which first: Later carried over from the previous session first (§1.5 rule 2), then counted areas, then the
//     largest level gap (variation/rank.ts `levelGaps` on the shown levels: the one level-gap term), then the oldest
//     ready tier, then the AXES order.
//   • eligible: ONLY the row's gate — `row.round.countsNow` (promotion.ts `roundCountsNow`, the gate `promote()` itself
//     uses: B4) or a lower ready tier through the same gate (`row.round.serveTier`) — and the round kind wired
//     (`roundPending` null); no second rule. No round of an area already offered this session.
//   • items: cold-takes through `composeColdRound` (the rule `validComposition` checks on read; the pool keeps only keys
//     of the sub-area key set for the tier). Owner 2026-12-20: an exam, cold + random — a random draw of the level's items
//     not played in the last COLD_GAP, offered the same session the tier became ready; a retry serves only the items that
//     failed (`kept` carries the passed ones). Too few cold items now → nothing is served now, and the round is folded into
//     the next session as its first cold takes (`folded`: no brief screen); Sight-reading and By ear through `freshRoundDrills` (one fresh passage per
//     sampled key, salted as round takes: practice/freshRound.ts), with a seen lead-in; unseen-blocks through the row's
//     `blocks` (improvEvidence.ts `blockRoundItems`, held-out keys). A round that cannot be completed now (too few
//     candidates) is not served; the next eligible area is tried.
//   • precedence: a teacher's assignment, a level test, a game, the piece coach's own run or a live Encore performance
//     always comes first: no round opens there (the module shows the end row instead, §1.5 rules 3, 5).

import type { CourseId } from './courses';
import type { Drill, ItemState } from './drills/types';
import { composeColdRound, roundSeed } from './areaRound';
import { levelGaps } from './variation/rank';
import { roundKindOf, roundPending, type RoundKind, type RoundRecord, type RoundTake } from './promotion';
import { blockItemId } from './improvEvidence';
import { freshLeadIn, freshRoundDrills, type AreaRow, type RoundPoolCand } from './progressView';
import { COLD_GAP_MS, type Session } from './measure/sessionsAdapter';

/** §1.2 a second round in one session only when the session is planned this long (minutes). */
export const ROUND2_MIN = 40;
/** §1.2 a round's length (minutes): cold-takes, fresh-items and unseen-blocks ≈ 3; Ear's SPRT round 3 first / 5 retry. */
export const ROUND_MINUTES = 3;
const EAR_MINUTES = { first: 3, retry: 5 };

/** §1.3 the device's input route, as far as a round's kind and items depend on it (per device, never synced). */
export interface RoundRoute {
  midi?: boolean;
  mic?: boolean;
  /** AM §3.8: this device has MIDI or headphones (a take with the band is possible). */
  band?: boolean;
  /** §3.1 rule 6: block takes count on this device (keys with MIDI, improvEvidence.ts `blockRoute`). */
  blockRoute?: boolean;
}

export type RoundItem =
  | { kind: 'drill'; levelId: string; exerciseId: string; tier: number; key: number | null; bpm: number; band?: true; itemId: string; drill: Drill }
  | { kind: 'vocal'; ref: number; tier: number; timed: boolean }
  | { kind: 'fresh'; drill: Drill; mode: 'sight' | 'ear'; tier: number }
  | { kind: 'block'; level: number; key: number; tier: number }
  | { kind: 'ear-sprt' };

export interface RoundCand {
  course: CourseId;
  area: string;
  t: number;
  kind: RoundKind;
  /** AM §2.6 a refresh round (not produced yet: no refresh queue exists in the rows). */
  refresh: boolean;
  /** The counted takes, in order (never empty in a served candidate). */
  items: RoundItem[];
  /** cold-takes: ≤ 2, each keeping the round valid when swapped for any one item (§1.4 step 4). */
  spares: RoundItem[];
  /** fresh-items: one seen item of the same mode at ≤ t − 1, never counted. */
  leadIn: RoundItem | null;
  minutes: number;
  /** Owner 2026-12-20: a retry tests only the items that failed; these clean takes of the failed attempt stay passed and
   *  go on the new record (`RoundRecord.kept`). Absent = a whole round; empty = a retry with nothing confirmed in
   *  practice since (owner 2026-12-21: it re-tests the failed round's items). */
  kept?: RoundTake[];
  /** Owner 2026-12-21: a retry's next wait, should it miss (`AreaRound.nextWait`): the brief says it. */
  nextWait?: number;
  /** Owner 2026-12-20: the round is folded into the session as its first cold takes — served before any take of this
   *  session (a round that found too few cold items last session, a retry whose wait ended, a Later carried over): no
   *  separate brief screen, the runner starts at once (roundRun `startRun`) and the take's brief says so in one line. */
  folded?: boolean;
}

/** What outranks a round in this session (§1.5 rule 5): no round opens; the module may show the end row. */
export type RoundPrecedence = 'assignment' | 'level-test' | 'game' | 'piece-run' | 'encore-live';

export interface RoundCtx {
  course: CourseId;
  items: Record<string, ItemState>;
  /** The course's practice sessions (sessionsAdapter), oldest first: "this session". */
  sessions: readonly Session[];
  now: number;
  /** The learner's local day (YYYY-MM-DD): the fresh round's passage seed (a reload the same day shows the same passage).
   *  Absent = the UTC day of `now`. */
  day?: string;
  /** The device's input route (per device). */
  route: RoundRoute;
  deviceId: string;
  /** Ids the session already spends (`da-warm`'s exercise, level, item and family): never a round item (§1.4). */
  claimed: ReadonlySet<string>;
  /** §1.5 rule 4: the learner's pick — kept as the round's lead-in (played first, never counted; default 2026-12-20), out of the random draw. */
  first?: { area: string; exerciseId: string };
  /** Ear: the SPRT round `roundOffer` (earLevel.ts) decided to offer; the planner only places it. */
  earOffer?: { area: string; t: number; retry: boolean } | null;
  /** Supply logging for stage 5 (`supplyGap(course, area, t)`): an eligible round that could not be composed. */
  onSupplyGap?: (course: CourseId, area: string, t: number) => void;
}

/** This session's rounds, read from the round rows and the local session state (roundRun.ts `sessionRoundsOf`). */
export interface SessionRounds {
  /** The round records of this session (any area, any status). */
  records: readonly RoundRecord[];
  /** Areas the learner put off (Later) this session: offered once, never again this session. */
  deferred: ReadonlySet<string>;
  /** Areas put off in the PREVIOUS session: Later moves the round to this session's start (§1.5 rule 2). */
  carried?: ReadonlySet<string>;
  /** The session's planned length (minutes). */
  minutes: number;
  /** Set when an assignment, a level test, a game, a piece run or a live Encore performance leads the session. */
  precedence?: RoundPrecedence | null;
}

/** The start of the session `now` lies in (a new session when `now` is ≥ COLD_GAP_MS after the last take). */
export function sessionStartOf(sessions: readonly Session[], now: number): number {
  const last = sessions[sessions.length - 1];
  return last && now - last.end < COLD_GAP_MS ? last.start : now;
}

const dayOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** The tier a row's round is served at now: the waiting tier when its round counts now, else a lower ready tier whose
 *  round does (`serveTier`), else null (not served). */
export const servedTier = (row: AreaRow): number | null => (!row.round ? null : row.round.countsNow === true ? row.round.tier : (row.round.serveTier ?? null));

/** The kind a row's round is served as on this device (route-aware, §1.3 M10). */
const kindOf = (row: AreaRow, ctx: Pick<RoundCtx, 'route'>): RoundKind => roundKindOf(row.course, row.area, { t: servedTier(row) ?? row.round?.tier, blockRoute: !!ctx.route.blockRoute })!;

/** §1.3 step 1 (B4): the round counts now, its kind is wired, and the area has no offer this session. */
function eligible(row: AreaRow, session?: SessionRounds): boolean {
  if (servedTier(row) === null) return false;
  if (roundPending(row.course, row.area)) return false;
  if (session && (session.deferred.has(row.area) || session.records.some((r) => r.area === row.area))) return false;
  return true;
}

function drillItem(c: RoundPoolCand): Extract<RoundItem, { kind: 'drill' }> {
  return { kind: 'drill', levelId: c.levelId, exerciseId: c.exerciseId, tier: c.tier, key: c.key, bpm: c.bpm, itemId: c.drill.itemId, drill: c.drill };
}

/** Owner 2026-12-20 (brief point 3): between a failed round and its retry the practice planner focuses on the items that
 *  failed — the take ids (a drill's exercise id = its level id, a block's level id) of every row's retry basis. The one
 *  planner reads them as extra need (dailyAllocation.ts ROUND_FOCUS_NEED through select.ts `bonus`). */
export function roundFocusOf(rows: readonly Pick<AreaRow, 'round'>[]): Set<string> {
  return new Set(rows.flatMap((r) => r.round?.retry?.failed ?? []));
}

/**
 * §1.3 step 3 a row's round items of this kind, composed now. Empty `items` = the round cannot be completed now (not
 * served). cold-takes: the row's pool minus every exercise with a take this session, an item played < COLD_GAP_MS ago and
 * anything `claimed`; composed by `composeColdRound` (the learner's pick first when it can lead), one item with the band
 * when the route has one and the tier is band-capable (AM §3.8). fresh-items: one fresh passage per sampled key, and a
 * seen lead-in. unseen-blocks: the row's 3 held-out-key block items.
 */
export function roundItems(row: AreaRow, kind: RoundKind, ctx: RoundCtx): Pick<RoundCand, 'items' | 'spares' | 'leadIn' | 'kept'> {
  const none = { items: [], spares: [], leadIn: null };
  const r = row.round;
  const t = servedTier(row);
  if (!r || t === null) return none;
  if (kind === 'cold-takes') {
    const pool = r.pool;
    if (!pool) return none;
    const start = sessionStartOf(ctx.sessions, ctx.now);
    const claimed = (c: RoundPoolCand) => ctx.claimed.has(c.exerciseId) || ctx.claimed.has(c.levelId) || ctx.claimed.has(c.family) || ctx.claimed.has(c.drill.itemId);
    // owner 2026-12-20: an exam, cold + random — only items of the level not played in the last COLD_GAP (the exercise in
    // no key, the item itself), drawn at random (seeded by the device, area, tier and session: a reload shows the same)
    const cold = (at: number | null) => at === null || ctx.now - at >= COLD_GAP_MS;
    const cands = pool.cands.filter((c) => cold(c.exLast) && cold(c.last) && !claimed(c));
    const passed = new Map<string, number>();
    for (const c of pool.cands) passed.set(c.exerciseId, Math.max(passed.get(c.exerciseId) ?? -1, c.tier));
    // a retry serves only the items that failed or are not confirmed in practice yet (the failed item first, in the key it
    // failed in); the kept ones stay passed (owner 2026-12-21: kept only once played clean in practice since the round)
    const retry = r.retry && r.retry.kind === kind && r.retry.retest && t === r.tier ? r.retry : null;
    const opts = { passed, keyed: pool.keyed, seed: roundSeed(`${ctx.deviceId}|${row.course}|${row.area}|${t}|${start}`), ...(retry ? { kept: retry.kept, prefer: Object.fromEntries(retry.failed.map((id) => [id, retry.keys[id] ?? null])) } : {}) };
    // §1.5 rule 4 (default 2026-12-20): the learner's pick is kept, but it is no exam item — it opens the round as its
    // lead-in (played, never counted) and stays out of the random cold draw
    const first = ctx.first && ctx.first.area === row.area ? ctx.first.exerciseId : undefined;
    const pick = first ? pool.cands.filter((c) => c.exerciseId === first && !claimed(c)).sort((a, b) => (a.last ?? 0) - (b.last ?? 0))[0] : undefined;
    const got = composeColdRound(pick ? cands.filter((c) => c.exerciseId !== pick.exerciseId) : cands, t, opts);
    if (!got) return none;
    const items: RoundItem[] = got.items.map(drillItem);
    if (ctx.route.band && pool.band) {
      const i = got.items.findIndex((c) => c.bandCapable);
      if (i >= 0) items[i] = { ...(items[i] as Extract<RoundItem, { kind: 'drill' }>), band: true };
    }
    return { items, spares: got.spares.map(drillItem), leadIn: pick ? drillItem(pick) : null, ...(retry ? { kept: retry.kept } : {}) };
  }
  if (kind === 'fresh-items' && (row.area === 'reading' || row.area === 'byear')) {
    // the sampled keys are the waiting tier's (the Skill map's entry reads them too): a lower served tier waits
    const keys = t === r.tier ? (r.keys ?? []) : [];
    if (!keys.length) return none;
    const ds = freshRoundDrills(row.course, row.area, t, keys, ctx.day ?? dayOf(ctx.now));
    if (ds.length < keys.length) return none;
    const mode = row.area === 'reading' ? ('sight' as const) : ('ear' as const);
    const lead = freshLeadIn(row.course, row.area, ctx.items, t);
    return { items: ds.map((d) => ({ kind: 'fresh', drill: d, mode, tier: t })), spares: [], leadIn: lead ? { kind: 'fresh', drill: lead, mode, tier: Math.max(0, t - 1) } : null };
  }
  if (kind === 'unseen-blocks') {
    const bs = r.blocks ?? [];
    if (bs.length < 3) return none;
    // a retry plays only the blocks that failed (their held-out keys); the passed ones stay passed
    const retry = r.retry && r.retry.kind === kind && r.retry.retest && t === r.tier ? r.retry : null;
    const keptIds = new Set((retry?.kept ?? []).map((x) => x.exerciseId));
    const need = 3 - keptIds.size;
    const failed = new Set(retry?.failed ?? []);
    const pick = retry ? [...bs.filter((b) => failed.has(blockItemId(b.level))), ...bs.filter((b) => !failed.has(blockItemId(b.level)) && !keptIds.has(blockItemId(b.level)))].slice(0, need) : bs;
    if (pick.length < need) return none;
    return { items: pick.map((b) => ({ kind: 'block', level: b.level, key: b.key, tier: b.tier })), spares: [], leadIn: null, ...(retry ? { kept: retry.kept } : {}) };
  }
  // voice cold-takes (K8): not composed yet; performance stays in the piece coach
  return none;
}

/**
 * §1.2 the eligible rounds that can be served now, in order: carried over by Later first, then counted areas, the
 * largest level gap, the oldest ready tier, the AXES order (the rows' order). An eligible round that cannot be composed is
 * skipped (and reported through `onSupplyGap`).
 */
export function roundQueue(rows: readonly AreaRow[], ctx: RoundCtx, session?: SessionRounds, limit = Infinity): RoundCand[] {
  const lag = levelGaps(rows.map((r) => ({ id: r.area, level: r.level })));
  const carried = session?.carried ?? new Set<string>();
  const order = rows
    .map((row, i) => ({ row, i }))
    .filter(({ row }) => eligible(row, session))
    .sort(
      (a, b) =>
        Number(carried.has(b.row.area)) - Number(carried.has(a.row.area)) ||
        Number(b.row.counted) - Number(a.row.counted) ||
        (lag[b.row.area] ?? 0) - (lag[a.row.area] ?? 0) ||
        (a.row.round!.readyAt ?? Infinity) - (b.row.round!.readyAt ?? Infinity) ||
        a.i - b.i,
    );
  const out: RoundCand[] = [];
  for (const { row } of order) {
    if (out.length >= limit) break;
    const kind = kindOf(row, ctx);
    const got = roundItems(row, kind, ctx);
    if (!got.items.length) {
      ctx.onSupplyGap?.(row.course, row.area, servedTier(row)!);
      continue;
    }
    // owner 2026-12-20: before any take of this session the round is folded in as the session's first cold takes
    const folded = sessionStartOf(ctx.sessions, ctx.now) === ctx.now && kind !== 'fresh-items';
    out.push({ course: row.course, area: row.area, t: servedTier(row)!, kind, refresh: false, ...got, minutes: ROUND_MINUTES, ...(folded ? { folded: true } : {}), ...(got.kept && row.round!.nextWait ? { nextWait: row.round!.nextWait } : {}) });
  }
  return out;
}

/**
 * The one call (§1.2, §1.5): the round that opens now, or null. Null under a session lead that outranks rounds, while a
 * round of this session is still open, once the session has had its offers (1; 2 from ROUND2_MIN minutes, the second
 * only after the first ended; Ear 1), and when nothing eligible can be served. Ear's SPRT round is placed as decided by
 * `roundOffer` (`ctx.earOffer`).
 */
export function nextRound(rows: readonly AreaRow[], ctx: RoundCtx, session: SessionRounds): RoundCand | null {
  if (session.precedence) return null;
  if (session.records.some((r) => r.status === 'open')) return null;
  const offers = session.records.length + [...session.deferred].filter((a) => !session.records.some((r) => r.area === a)).length;
  // the course whose rounds are SPRT rounds (the registry's course with no instrument: Ear)
  const isEar = roundKindOf(ctx.course, '') === 'ear-sprt';
  const cap = isEar ? 1 : session.minutes >= ROUND2_MIN ? 2 : 1;
  if (offers >= cap) return null;
  if (isEar) {
    const o = ctx.earOffer;
    if (!o || session.deferred.has(o.area)) return null;
    return { course: ctx.course, area: o.area, t: o.t, kind: 'ear-sprt', refresh: false, items: [{ kind: 'ear-sprt' }], spares: [], leadIn: null, minutes: o.retry ? EAR_MINUTES.retry : EAR_MINUTES.first };
  }
  return roundQueue(rows, ctx, session, 1)[0] ?? null;
}
