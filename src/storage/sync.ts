// Pure merge logic for cloud sync: local and remote lesson results are unioned by session id
// and progress is rebuilt deterministically, so syncing twice never double-counts XP.

import { applyResult, emptyProgress, mergeRewards, type LessonResult, type Progress } from './progress';

export function mergeResults(local: LessonResult[], remote: LessonResult[]): LessonResult[] {
  const bySession = new Map<string, LessonResult>();
  for (const r of [...remote, ...local]) {
    const have = bySession.get(r.sessionId);
    if (!have) bySession.set(r.sessionId, r);
    // AUDIT-5: fields the server has no column for yet (the measured duration, the player's note, the course) stay
    // from this device's copy — additive only, the server's row wins for everything it stores.
    else bySession.set(r.sessionId, { ...have, ...localExtras(have, r) });
  }
  return [...bySession.values()].sort((a, b) => a.completedAt.localeCompare(b.completedAt));
}

/** The local-only fields of a result that the server copy lacks. */
function localExtras(server: LessonResult, local: LessonResult): Partial<LessonResult> {
  const out: Partial<LessonResult> = {};
  if (server.durationMs === undefined && local.durationMs !== undefined) out.durationMs = local.durationMs;
  if (server.note === undefined && local.note !== undefined) out.note = local.note;
  if (server.course === undefined && local.course !== undefined) out.course = local.course;
  // The server keeps at most ROW_ITEMS_MAX items per row (serverItems): a fuller local copy keeps its own items.
  if ((local.items?.length ?? 0) > (server.items?.length ?? 0)) out.items = local.items;
  // Who wrote the row (resultsDirty.ts) stays from this device when the server copy carries no tag.
  if (server.uid === undefined && local.uid !== undefined) out.uid = local.uid;
  return out;
}

/** The server's per-row item limit (CHECK toneturn_items_shape: jsonb_array_length(items) <= 50). */
export const ROW_ITEMS_MAX = 50;

/** The items a row sends: all of them up to the limit, else the first and last halves (the local copy is never cut). */
export function serverItems<T>(items: readonly T[] | undefined, max = ROW_ITEMS_MAX): T[] {
  const xs = items ?? [];
  if (xs.length <= max) return [...xs];
  const head = Math.ceil(max / 2);
  return [...xs.slice(0, head), ...xs.slice(xs.length - (max - head))];
}

/** The server's session-id limit (CHECK char_length(session_id) <= 64). */
export const SESSION_ID_MAX = 64;

/** A short, stable hash (FNV-1a 32-bit, base 36, 7 characters). */
export function shortHash(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36).padStart(7, '0').slice(-7);
}

/** The id a result has on the server: itself when it fits, else a prefix plus a hash of the whole id — the same row
 *  always maps to the same server id (idempotent upserts), and the local copy keeps its full id. */
export function serverSessionId(id: string): string {
  if (id.length <= SESSION_ID_MAX) return id;
  return `${id.slice(0, SESSION_ID_MAX - 8)}~${shortHash(id)}`;
}

/** Server rows under a shortened id get this device's full id back (so a merge never holds the session twice). */
export function withLocalIds(remote: LessonResult[], local: readonly LessonResult[]): LessonResult[] {
  const long = new Map<string, string>();
  for (const r of local) if (r.sessionId.length > SESSION_ID_MAX) long.set(serverSessionId(r.sessionId), r.sessionId);
  return long.size ? remote.map((r) => (long.has(r.sessionId) ? { ...r, sessionId: long.get(r.sessionId)! } : r)) : remote;
}

/**
 * Whether a local result may go up to the account `uid`: a tagged row only to the account that wrote it; an untagged
 * row (older results, played signed out before any account claimed the device) only to the device's owner, or to
 * anyone while nobody has claimed the device. One person's history never lands in another account.
 */
export function uploadableBy(r: Pick<LessonResult, 'uid'>, uid: string, owner: string | null): boolean {
  return r.uid ? r.uid === uid : owner === null || owner === uid;
}

/** Rebuild progress from results; streaks follow each result's own completion time. */
import { mergeBase, mergeCounts, mergePeaks, mergeRecords, mergeStatsDays, mergeStatsHours } from '../engine/stats';
import { mergeRanks } from '../engine/ranks';
import { mergeBadgeLog } from '../engine/badgeEngine';
import { mergeBadgeFacts } from '../engine/badgeFacts';
import { mergeSessions, mergeSessionTotals } from '../engine/practiceSession';

export function rebuildProgress(results: LessonResult[], local?: Progress): Progress {
  // A rebuild starts from nothing: XP added take by take (technique) exists only in the results now, so count it.
  const rebuilt = results.reduce((p, r) => applyResult(p, r.xpCounted ? { ...r, xpCounted: false } : r, new Date(r.completedAt)), emptyProgress());
  if (!local) return rebuilt;
  // Local-only data survives a rebuild: game bests, game-round ratings, puzzle medals, older snapshots.
  const gameEvents = (local.ratingEvents ?? []).filter((e) => e.id.startsWith('g:'));
  const have = new Set((rebuilt.ratingEvents ?? []).map((e) => e.id));
  // Lesson events that only exist locally (results synced before the server stored items).
  const localLesson = (local.ratingEvents ?? []).filter((e) => !e.id.startsWith('g:') && !have.has(e.id));
  return {
    ...rebuilt,
    games: local.games,
    daily: local.daily,
    ghosts: local.ghosts,
    tfBest: local.tfBest,
    stats: local.stats && (local.stats.days.length >= (rebuilt.stats?.days.length ?? 0)) ? local.stats : rebuilt.stats,
    ratingEvents: [...(rebuilt.ratingEvents ?? []), ...localLesson, ...gameEvents],
    puzzles: { ...(local.puzzles ?? {}), ...(rebuilt.puzzles ?? {}) },
    snapshots: local.snapshots && (local.snapshots.length > (rebuilt.snapshots?.length ?? 0)) ? local.snapshots : rebuilt.snapshots,
    // Stats (spec AG S3): merged by max / union, never replaced by the rebuild.
    statsDays: mergeStatsDays(local.statsDays, rebuilt.statsDays),
    statsHours: mergeStatsHours(local.statsHours, rebuilt.statsHours),
    peaks: mergePeaks(local.peaks, rebuilt.peaks),
    counts: mergeCounts(local.counts, rebuilt.counts),
    records: mergeRecords(local.records, rebuilt.records),
    ranks: mergeRanks(local.ranks, rebuilt.ranks),
    badges: mergeBadgeLog(local.badges, rebuilt.badges),
    badgeFacts: mergeBadgeFacts(local.badgeFacts, rebuilt.badgeFacts),
    ratingBase: mergeBase(local.ratingBase, rebuilt.ratingBase),
    bests: local.bests,
    // Vocal technique bests, passed levels, take history and range map live only on this device (the results carry
    // XP and ratings, not these), so a rebuild must keep them (REVIEW-TEACHER-VIEW round 6, minor 15).
    vocal: local.vocal,
    lastTierClear: local.lastTierClear,
    pitchMemory: local.pitchMemory,
    drillItems: local.drillItems,
    // the `ax:` rows are not results: kept as this device holds them (SM §4.8; they sync with the drill items)
    axisRows: local.axisRows,
    gameKeys: local.gameKeys,
    // Game tiers and the game-XP cap are local (the XP itself is in the results and comes back with them).
    gameTiers: local.gameTiers,
    gameXpDays: local.gameXpDays,
    tierRuns: local.tierRuns,
    // SPEC-PRACTICE-SESSION §8: the session records and their totals live on this device until the DB stores them.
    sessions: mergeSessions(local.sessions, rebuilt.sessions),
    sessionTotals: mergeSessionTotals(local.sessionTotals, rebuilt.sessionTotals),
    // SPEC-PRACTICE-SESSION §11: the rewards' bookkeeping (paid bonuses, take counts, weekly gains, Momentum) too
    ...mergeRewards(local, rebuilt),
  };
}

/** Local results the server does not have yet. */
export function pendingUploads(local: LessonResult[], remote: LessonResult[]): LessonResult[] {
  const have = new Set(remote.map((r) => r.sessionId));
  return local.filter((r) => !have.has(r.sessionId));
}
