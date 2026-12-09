// Progress › Session history (owner 2026-12-09): one list of every kind of practice, read from the one practice record
// the rest of Progress reads (the rows with the activity records laid over, engine/activity.ts practiceHistory), each
// row named by the kind table of Time › Where the minutes go (progressTime.resultKindRow, kindRowOf), level tests apart.
// A session with no take and under a minute of measured time is not listed (the phantom "Games" sessions the practice
// clock booked on browsing screens before 2026-12-09); nothing stored is ever deleted. Pure.

import { resultKind } from './resultKind';
import { KINDS } from './practiceTime';
import { KIND_ROWS, kindRowOf, resultKindRow, type KindRow } from './progressTime';
import { ACTIVITY_DAY_MS } from './activity';
import { historyRows, type Frame, type SessionLike, type StatsDays } from './stats';

/** A history row's kind: the Time tab's kind rows, and level tests (in the list, never practice minutes). */
export type HistoryKind = Exclude<KindRow, 'other'> | 'test';

/** The filter's order (the Time tab's legend order, then level tests). `other` is the old per-day stats' bucket only. */
export const HISTORY_KINDS: readonly HistoryKind[] = [...(KIND_ROWS.filter((k) => k !== 'other') as Exclude<KindRow, 'other'>[]), 'test'];

/** The kind a row is listed under; null: never listed (XP-only rewards). */
export function historyKindOf(r: { sessionId: string; lessonId: string }): HistoryKind | null {
  const rk = resultKind(r.sessionId, r.lessonId);
  if (rk === 'reward') return null;
  if (rk === 'test') return 'test';
  const row = resultKindRow(r);
  return row && row !== 'other' ? row : null;
}

/** Every kind the practice ledger can book, through the same table (the practice clock's kinds; `tool` is not practice). */
export function ledgerHistoryKinds(): Set<HistoryKind> {
  const out = new Set<HistoryKind>();
  for (const k of KINDS) {
    if (k === 'test') out.add('test');
    const row = kindRowOf(k);
    if (row && row !== 'other') out.add(row);
  }
  return out;
}

/** A session is listed once it holds a take (a take, an answer) or a minute of measured time. */
export const listedSession = (r: { total?: number; durationMs?: number }): boolean => (r.total ?? 0) > 0 || (r.durationMs ?? 0) >= ACTIVITY_DAY_MS;

type Row = SessionLike & { sessionId: string; lessonId: string; completedAt: string; total: number; durationMs?: number; startedAt?: string };

export type HistoryEntry<T> =
  | { type: 'session'; day: string; s: T; kind: HistoryKind; /** Its start (ms): the record's first moment, else its end less its measured time. */ start: number }
  | { type: 'day'; day: string; items: number; correct: number; xp: number; sessions: number };

/** The session's start (ms). */
export function sessionStart(r: { completedAt: string; durationMs?: number; startedAt?: string }): number {
  const end = Date.parse(r.completedAt);
  const s = r.startedAt ? Date.parse(r.startedAt) : NaN;
  return Number.isFinite(s) && s <= end ? s : end - Math.max(0, r.durationMs ?? 0);
}

/**
 * The list (newest first) in the frame: the listed sessions of `kind` (or every kind), and under every kind the day rows
 * of the old per-day stats before the oldest kept session. `kinds`: the kinds that have a listed session in the frame
 * (the filter offers only those).
 */
export function sessionHistory<T extends Row>(history: T[], days: StatsDays | undefined, frame: Frame, today: string, kind: HistoryKind | 'all' = 'all'): { rows: HistoryEntry<T>[]; kinds: HistoryKind[] } {
  const all = historyRows<T>(history.filter(listedSession), days, frame, today);
  const present = new Set<HistoryKind>();
  const rows: HistoryEntry<T>[] = [];
  for (const r of all) {
    if (r.type === 'day') {
      if (kind === 'all') rows.push(r);
      continue;
    }
    const k = historyKindOf(r.s);
    if (!k) continue;
    present.add(k);
    if (kind !== 'all' && k !== kind) continue;
    rows.push({ type: 'session', day: r.day, s: r.s, kind: k, start: sessionStart(r.s) });
  }
  return { rows, kinds: HISTORY_KINDS.filter((k) => present.has(k)) };
}
