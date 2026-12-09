// The practice-activity record (owner 2026-12-07: "I practised the Minuet on my computer; on my phone Progress showed
// nothing of today"). One record per practice session, of every kind (drills by key / by topic / plan / licks / Encore,
// the piece coach, Improvise, Ear, games, voice, the level test): a fixed id per session, grown on every take (its
// running active time, takes, clean takes, last-take time) and synced within seconds, so every device's Progress sees a
// session while it is still going. The lesson row a session writes (XP, Path, the teacher's view) keeps its own
// append-only life; a record and its rows never count twice: the record's id is the row's session id where the session
// writes one (technique, the piece coach), and a generic session lists the rows it wrote (`rows`). Readers take, per
// session, the larger of the two. Pure.

import { normCourse, type CourseId } from './courses';
import { resultKind, type ResultKind } from './resultKind';
import type { PracticeKind } from './practiceTime';

export interface ActivityRecord {
  /** The session's id: `<kind>-<course>-<sessionStart>` in the grammar of its row (tech-, piece-, vocal-, game:, …). */
  id: string;
  /** The row's lesson id — its kind through the one kind table (resultKind). */
  lessonId: string;
  course: CourseId | null;
  /** First and last measured moment (ISO). */
  startedAt: string;
  lastAt: string;
  /** Active practice so far (idle-trimmed, the practice clock or the piece coach's own measure). */
  durationMs: number;
  takes: number;
  clean: number;
  /** Session ids of the rows this session wrote (a lesson, a game round…), when they differ from `id`. */
  rows?: string[];
  /** The session ended in the app (its row was written); a record is never reopened by it, only finalised. */
  final?: boolean;
}

/** The server's bounds (supabase/migrations/20270111000000_toneturn_practice_activity.sql). */
export const ACTIVITY_ID_MAX = 64;
export const ACTIVITY_ROWS_MAX = 50;
export const ACTIVITY_MAX_MS = 24 * 3600_000;
/** A pause longer than this ends a generic session (the next measured second opens a new one). */
export const SESSION_GAP_MS = 20 * 60_000;
/** A session counts as a practice day once it holds a take or this much measured time. */
export const ACTIVITY_DAY_MS = 60_000;

const iso = (ms: number) => new Date(ms).toISOString();
const ts = (ms: number) => String(Math.max(0, Math.floor(ms)));

/**
 * The record a practice-clock kind opens (no row id known yet): its id and lesson id in the grammar of the rows that kind
 * writes, so the kind table names it like its rows. `technique` and `piece` sessions are opened by their screens (their
 * rows use the same id); `tool` and `offapp` are never clock sessions.
 */
export function clockSession(kind: PracticeKind, course: CourseId | null, start: number): { id: string; lessonId: string } | null {
  const c = course ?? 'ear';
  switch (kind) {
    case 'lesson':
    case 'ear':
      return { id: `ear-${c}-${ts(start)}`, lessonId: 'review' };
    case 'game':
      return { id: `game:${c}:${ts(start)}`, lessonId: 'game-session' };
    case 'vocal':
      return { id: `vocal-${c}-${ts(start)}`, lessonId: 'vocal' };
    case 'improv':
      return { id: `improv:${c}:session:${Math.max(0, Math.floor(start)).toString(36)}`, lessonId: 'improv-session' };
    case 'song':
    case 'chart':
      return { id: `rep-${c}-${ts(start)}`, lessonId: `rep-${c}-session` };
    case 'test':
      // not the level test's own `test-<course>-<c|a>-` grammar (testOf would read it as an abandoned test)
      return { id: `tst-${c}-${ts(start)}`, lessonId: 'technique-test' };
    default:
      return null;
  }
}

/** The piece coach's session record id (and its row's session id): the course and the session's first take. */
export function pieceSessionId(course: string | null | undefined, startedAt: string | number): string {
  const ms = typeof startedAt === 'number' ? startedAt : Date.parse(startedAt);
  return `piece-${normCourse(course) ?? 'keys'}-${ts(Number.isFinite(ms) ? ms : Date.now())}`;
}

/** A new record. */
export function newRecord(id: string, lessonId: string, course: CourseId | null, at: number): ActivityRecord {
  return { id, lessonId, course, startedAt: iso(at), lastAt: iso(at), durationMs: 0, takes: 0, clean: 0 };
}

const maxIso = (a: string, b: string) => (a >= b ? a : b);
const minIso = (a: string, b: string) => (a <= b ? a : b);

/**
 * Two copies of one session's record joined: every growing field takes the larger value, the start the earlier — so a
 * merge (device, server, a repeated upload) is commutative, idempotent and never shrinks a record. The server's put
 * applies the same rule (toneturn_activity_put).
 */
export function mergeRecord(a: ActivityRecord, b: ActivityRecord): ActivityRecord {
  const takes = Math.max(a.takes, b.takes);
  const rows = [...new Set([...(a.rows ?? []), ...(b.rows ?? [])])].sort().slice(0, ACTIVITY_ROWS_MAX);
  const out: ActivityRecord = {
    id: a.id,
    lessonId: a.lessonId && b.lessonId ? (a.lessonId <= b.lessonId ? a.lessonId : b.lessonId) : a.lessonId || b.lessonId,
    course: a.course ?? b.course ?? null,
    startedAt: minIso(a.startedAt, b.startedAt),
    lastAt: maxIso(a.lastAt, b.lastAt),
    durationMs: Math.min(ACTIVITY_MAX_MS, Math.max(a.durationMs, b.durationMs)),
    takes,
    clean: Math.min(takes, Math.max(a.clean, b.clean)),
  };
  if (rows.length) out.rows = rows;
  if (a.final || b.final) out.final = true;
  return out;
}

/** Records joined by id (each list may hold several copies). */
export function mergeRecords(...lists: readonly (readonly ActivityRecord[])[]): ActivityRecord[] {
  const by = new Map<string, ActivityRecord>();
  for (const l of lists) for (const r of l) by.set(r.id, by.has(r.id) ? mergeRecord(by.get(r.id)!, r) : r);
  return [...by.values()].sort((x, y) => x.lastAt.localeCompare(y.lastAt) || x.id.localeCompare(y.id));
}

/** Whether `next` holds anything `prev` does not (an upload is due). */
export function grew(prev: ActivityRecord | undefined, next: ActivityRecord): boolean {
  if (!prev) return true;
  const m = mergeRecord(prev, next);
  return m.durationMs > prev.durationMs || m.takes > prev.takes || m.clean > prev.clean || m.lastAt > prev.lastAt || m.startedAt < prev.startedAt || (m.rows?.length ?? 0) > (prev.rows?.length ?? 0) || (!!m.final && !prev.final) || (m.course !== prev.course);
}

/** The record's kind (the one kind table). */
export const recordKind = (r: Pick<ActivityRecord, 'id' | 'lessonId'>): ResultKind => resultKind(r.id, r.lessonId);

/** A row-like view of a record (what the Progress screens read). */
export type RowLike = { sessionId: string; lessonId: string; lessonVersion: number; completedAt: string; firstTry: number; total: number; xp: number; missed: never[]; items: never[]; durationMs?: number; course?: CourseId; /** The session's first measured moment (ISO), from its record. */ startedAt?: string };

/**
 * The history the Progress screens read: the rows, with every activity record laid over. A record whose session wrote
 * no row (yet, or ever: a closed tab, another device still playing) is a session of its own — xp 0, its takes, its
 * measured time, dated at its last take. A record whose rows exist adds only the time its rows lack (per session the
 * larger of the two), on its own row (`id`) or the last one it wrote. Never twice: one session, one entry.
 */
export function practiceHistory<R extends { sessionId: string; lessonId: string; completedAt: string; durationMs?: number }>(history: readonly R[], records: readonly ActivityRecord[]): (R | RowLike)[] {
  if (!records.length) return history as R[];
  const at = new Map<string, number>();
  history.forEach((r, i) => at.set(r.sessionId, i));
  const out: (R | RowLike)[] = [...history];
  let added = false;
  for (const a of records) {
    const kind = recordKind(a);
    if (kind === 'reward') continue;
    const linked = [a.id, ...(a.rows ?? [])].filter((id) => at.has(id)).map((id) => at.get(id)!);
    if (!linked.length) {
      if (!(a.takes > 0) && !(a.durationMs > 0)) continue;
      out.push({
        sessionId: a.id,
        lessonId: a.lessonId,
        lessonVersion: 1,
        completedAt: a.lastAt,
        firstTry: Math.min(a.clean, a.takes),
        total: a.takes,
        xp: 0,
        missed: [],
        items: [],
        ...(a.durationMs > 0 ? { durationMs: Math.round(a.durationMs) } : {}),
        ...(a.course ? { course: a.course } : {}),
        startedAt: a.startedAt,
      });
      added = true;
      continue;
    }
    const rowsMs = linked.reduce((s, i) => s + ((out[i] as R).durationMs ?? 0), 0);
    const extra = Math.round(a.durationMs - rowsMs);
    // the session's own row (same id) starts when its record started (Session history's "15:02 · 18 min")
    const own = at.has(a.id) ? at.get(a.id)! : -1;
    if (own >= 0 && extra <= 0) out[own] = { ...(out[own] as R), startedAt: a.startedAt };
    if (extra <= 0) continue;
    const i = own >= 0 ? own : Math.max(...linked);
    const r = out[i] as R;
    out[i] = { ...r, durationMs: (r.durationMs ?? 0) + extra, ...(own >= 0 ? { startedAt: a.startedAt } : {}) };
  }
  return added ? out.sort((x, y) => x.completedAt.localeCompare(y.completedAt)) : out;
}

/** The practice days the records hold (the streak): a measured day per session with a take or a minute, and the
 *  self-reported days apart (capped by the streak's own rule). */
export function activityDays(records: readonly ActivityRecord[], dayOf: (iso: string) => string): { measured: Set<string>; self: Set<string> } {
  const measured = new Set<string>();
  const self = new Set<string>();
  for (const a of records) {
    const k = recordKind(a);
    if (k === 'reward') continue;
    if (!(a.takes > 0) && !(a.durationMs >= ACTIVITY_DAY_MS)) continue;
    (k === 'self' ? self : measured).add(dayOf(a.lastAt));
  }
  return { measured, self };
}

/** A record is well-formed (a pulled or stored copy is checked before it is used). */
export function validRecord(x: unknown): x is ActivityRecord {
  const r = x as ActivityRecord;
  return (
    !!r &&
    typeof r.id === 'string' && r.id.length >= 4 && r.id.length <= ACTIVITY_ID_MAX &&
    typeof r.lessonId === 'string' && r.lessonId.length > 0 &&
    typeof r.startedAt === 'string' && !Number.isNaN(Date.parse(r.startedAt)) &&
    typeof r.lastAt === 'string' && !Number.isNaN(Date.parse(r.lastAt)) &&
    Number.isFinite(r.durationMs) && Number.isFinite(r.takes) && Number.isFinite(r.clean)
  );
}
