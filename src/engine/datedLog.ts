// Dated settings for the streak (SPEC-TEACHER-VIEW v32.4 §4.2 "the dated weekly target", DA round 11–12): the weekly
// target, the daily minutes (per course) and the week start are logs of `{ from, …, at }` entries, so a pace change
// never re-scores a past week. Readers ask for the value in force on a day (`targetOn`, `minutesOn`, `weekStartOn`)
// and for the week a day belongs to (`weekRangeOf`, with the stub week of a week-start change). Logs are unioned by
// `from` (minutes by `from` + `course`), the later `at` winning, the existing (remote) copy on a tie. Pure.

import { addDays, daysBetween, stubSessions } from './streak';

export { stubSessions };

export interface WeeklyEntry { from: string; target: number; at: string }
export interface MinutesEntry { from: string; course: string; minutes: number; at: string }
/** `weekStart` is an integer 0..6, 0 = Sunday (as toneturn_classes.week_start). */
export interface WeekStartEntry { from: string; weekStart: number; at: string }

/** The seed entry's day and time: every day has a value, and the first change never re-scores the days before it. */
export const SEED_DAY = '0000-01-01';
export const SEED_AT = '0000-01-01T00:00:00Z';
/** HEAD's week: Monday. */
export const DEFAULT_WEEK_START = 1;
/** Daily mode is `target: 7`; readers treat unset, 0 and 7 alike. */
export const DAILY_TARGET = 7;

/** A stored weekly target as the streak reads it: 1–6 sessions a week, else daily (7). */
export function normTarget(t: number | null | undefined): number {
  return t && t > 0 && t < 7 ? Math.round(t) : DAILY_TARGET;
}

const latest = <E extends { from: string }>(log: readonly E[] | undefined, day: string, ok: (e: E) => boolean = () => true): E | undefined => {
  let best: E | undefined;
  for (const e of log ?? []) if (ok(e) && e.from <= day && (!best || e.from > best.from || (e.from === best.from && (e as unknown as { at: string }).at > (best as unknown as { at: string }).at))) best = e;
  return best;
};

/** The weekly target in force on `day` (with no log: the live value, HEAD's behaviour). */
export function targetOn(log: readonly WeeklyEntry[] | undefined, day: string, live?: number): number {
  const e = latest(log, day);
  return normTarget(e ? e.target : live);
}

/** The daily minutes of `course` on `day` (with no entry for the course: its preset default). */
export function minutesOn(log: readonly MinutesEntry[] | undefined, course: string, day: string, fallback: number): number {
  const e = latest(log, day, (x) => x.course === course);
  return e ? e.minutes : fallback;
}

/** The week start in force on `day` (0 = Sunday). */
export function weekStartOn(log: readonly WeekStartEntry[] | undefined, day: string, live?: number): number {
  const e = latest(log, day);
  const v = e ? e.weekStart : live;
  return v !== undefined && v >= 0 && v <= 6 ? Math.round(v) : DEFAULT_WEEK_START;
}

/** The default week start (DA §11.2): Sunday for Hebrew or Israel, else Monday. */
export function defaultWeekStart(uiLang: string | undefined, region?: string | null): number {
  return uiLang === 'he' || region === 'IL' ? 0 : 1;
}

/** Union two logs by key (the later `at` wins; on an equal `at` the FIRST argument's entry stays — pass the remote copy
 *  first, as the server keeps OLD). Sorted by `from`. */
export function unionDated<E extends { from: string; at: string }>(a: readonly E[] | undefined, b: readonly E[] | undefined, key: (e: E) => string = (e) => e.from): E[] {
  const m = new Map<string, E>();
  for (const e of a ?? []) {
    const k = key(e);
    const have = m.get(k);
    if (!have || e.at > have.at) m.set(k, e);
  }
  for (const e of b ?? []) {
    const k = key(e);
    const have = m.get(k);
    if (!have || e.at > have.at) m.set(k, e);
  }
  return [...m.values()].sort((x, y) => (x.from < y.from ? -1 : x.from > y.from ? 1 : x.at < y.at ? -1 : 1));
}
export const minutesKey = (e: MinutesEntry): string => `${e.from}|${e.course}`;

/** True when the union added entries `remote` lacked (the pull then pushes the merged object again). */
export function unionAdds<E extends { from: string; at: string }>(remote: readonly E[] | undefined, merged: readonly E[], key: (e: E) => string = (e) => e.from): boolean {
  const have = new Map((remote ?? []).map((e) => [key(e), e.at]));
  return merged.some((e) => have.get(key(e)) !== e.at);
}

/** Append a weekly-target change (the first append writes the seed with the previous value, default daily). */
export function appendWeekly(log: readonly WeeklyEntry[] | undefined, e: WeeklyEntry, previous?: number): WeeklyEntry[] {
  const base = log?.length ? log : [{ from: SEED_DAY, target: normTarget(previous), at: SEED_AT }];
  return unionDated(base, [{ ...e, target: normTarget(e.target) }]);
}
/** Append a minutes change; a course's first append also writes its own seed with its previous value. */
export function appendMinutes(log: readonly MinutesEntry[] | undefined, e: MinutesEntry, previous: number): MinutesEntry[] {
  const has = (log ?? []).some((x) => x.course === e.course);
  const base = has ? (log ?? []) : [...(log ?? []), { from: SEED_DAY, course: e.course, minutes: previous, at: SEED_AT }];
  return unionDated(base, [e], minutesKey);
}
/** Append a week-start change (seed: Monday, HEAD's week). */
export function appendWeekStart(log: readonly WeekStartEntry[] | undefined, e: WeekStartEntry, previous: number = DEFAULT_WEEK_START): WeekStartEntry[] {
  const base = log?.length ? log : [{ from: SEED_DAY, weekStart: previous, at: SEED_AT }];
  return unionDated(base, [e]);
}

// ------------------------------------------------------------------ weeks and stub weeks

const dowOf = (d: string): number => new Date(`${d}T00:00:00Z`).getUTCDay();
/** The last day ≤ d whose weekday is `ws`. */
const lastOnOrBefore = (d: string, ws: number): string => addDays(d, -((dowOf(d) - ws + 7) % 7));
/** The first day > d whose weekday is `ws`. */
const firstAfter = (d: string, ws: number): string => addDays(d, ((ws - dowOf(d) + 7) % 7) || 7);

export type { WeekRange } from './streak';
import type { WeekRange } from './streak';

interface Regime { from: string | null; ws: number; stubStart: string | null }

function regimesOf(log: readonly WeekStartEntry[] | undefined, live?: number): Regime[] {
  const es = [...(log ?? [])].sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0));
  const first = es.length ? weekStartOn(es, es[0].from) : weekStartOn(undefined, SEED_DAY, live);
  const out: Regime[] = [{ from: null, ws: first, stubStart: null }];
  for (const e of es.slice(1)) {
    const prev = out[out.length - 1];
    const ws = weekStartOn([e], e.from);
    if (ws === prev.ws) continue;
    // the new start applies from its first occurrence after the current week ends; the days between are a stub week
    const wkStart = lastOnOrBefore(e.from, prev.ws);
    const curEnd = addDays(prev.from && wkStart < prev.from ? prev.from : wkStart, 6);
    const begins = firstAfter(curEnd, ws);
    out.push({ from: begins, ws, stubStart: addDays(curEnd, 1) });
  }
  return out;
}

/** A week-range function for the streak: the week (or stub week) a day belongs to under the dated week start. */
export function weekRangeFn(log: readonly WeekStartEntry[] | undefined, live?: number): (day: string) => WeekRange {
  const rs = regimesOf(log, live);
  return (d: string) => {
    let k = 0;
    for (let i = 1; i < rs.length; i++) if (rs[i].stubStart! <= d) k = i;
    const r = rs[k];
    if (r.from && d < r.from) {
      const start = r.stubStart!;
      const end = addDays(r.from, -1);
      return { start, end, stub: true, len: daysBetween(start, end) + 1 };
    }
    const start = lastOnOrBefore(d, r.ws);
    const s = r.from && start < r.from ? r.from : start;
    return { start: s, end: addDays(s, 6), stub: false, len: 7 };
  };
}

/** One week range lookup (convenience for a single day). */
export function weekRangeOf(day: string, log: readonly WeekStartEntry[] | undefined, live?: number): WeekRange {
  return weekRangeFn(log, live)(day);
}

/** The streak's dated inputs from settings (synced logs plus the live values for a device with no log yet). */
export function streakInputsOf(s: { streakWeekly?: number; streakWeeklyLog?: WeeklyEntry[]; weekStart?: number; weekStartLog?: WeekStartEntry[] } | null | undefined): { targetOn: (day: string) => number; weekOf: (day: string) => WeekRange } {
  const tlog = s?.streakWeeklyLog;
  const live = s?.streakWeekly;
  return { targetOn: (d) => targetOn(tlog, d, live), weekOf: weekRangeFn(s?.weekStartLog, s?.weekStart) };
}

// ------------------------------------------------------------------ the one setter (TV §4.2 "One setter")

/** The dated settings a writer may change, and the logs they keep. Structural, so the engine needs no Settings import. */
export interface DatedSettings {
  activeCourse?: string;
  streakWeekly?: number;
  streakWeeklyLog?: WeeklyEntry[];
  dailyMinutes?: number;
  dailyMinutesLog?: MinutesEntry[];
  weekStart?: number;
  weekStartLog?: WeekStartEntry[];
}
export type DatedPatch = Pick<DatedSettings, 'streakWeekly' | 'dailyMinutes' | 'weekStart'>;
type DatedOut = Partial<Pick<DatedSettings, 'streakWeekly' | 'streakWeeklyLog' | 'dailyMinutes' | 'dailyMinutesLog' | 'weekStart' | 'weekStartLog'>>;

/**
 * `setDated(cur, patch, course?)`: every writer of a dated value goes through here. The live values change as asked and
 * each changed value appends its log entry from today (seeded on the first append with the previous value), so a pace
 * change never re-scores a past week. A global minutes writer with no course writes for the active course only. Other
 * keys in `patch` pass through untouched. The daily weekly target is written as `7`, never unset (guard
 * tv-dated-setters-only: no other writer of these keys).
 */
export function setDated<P extends DatedPatch & Record<string, unknown>>(cur: DatedSettings, patch: P, course?: string | null, now: Date = new Date()): P & DatedOut {
  const at = now.toISOString();
  const day = localDayOf(now);
  const out: P & DatedOut = { ...patch };
  if (patch.streakWeekly !== undefined || 'streakWeekly' in patch) {
    const target = normTarget(patch.streakWeekly);
    out.streakWeekly = target;
    if (target !== normTarget(cur.streakWeekly) || !cur.streakWeeklyLog?.length) out.streakWeeklyLog = appendWeekly(cur.streakWeeklyLog, { from: day, target, at }, cur.streakWeekly);
  }
  if (patch.dailyMinutes !== undefined) {
    const c = course ?? cur.activeCourse ?? 'ear';
    const prev = minutesOn(cur.dailyMinutesLog, c, day, cur.dailyMinutes ?? patch.dailyMinutes);
    if (patch.dailyMinutes !== prev || !(cur.dailyMinutesLog ?? []).some((e) => e.course === c)) out.dailyMinutesLog = appendMinutes(cur.dailyMinutesLog, { from: day, course: c, minutes: patch.dailyMinutes, at }, cur.dailyMinutes ?? patch.dailyMinutes);
  }
  if (patch.weekStart !== undefined) {
    const ws = Math.max(0, Math.min(6, Math.round(patch.weekStart)));
    out.weekStart = ws;
    if (ws !== weekStartOn(cur.weekStartLog, day, cur.weekStart)) out.weekStartLog = appendWeekStart(cur.weekStartLog, { from: day, weekStart: ws, at }, cur.weekStart ?? DEFAULT_WEEK_START);
  }
  return out;
}

/**
 * The client half of the settings union (TV §4.2 "Merge"): a pull keeps the local copy first and unions the three logs
 * by `from` (minutes by `from` + `course`), the later `at` winning and the remote entry on a tie (as the server keeps
 * OLD). `pushBack` is true when the union added local entries the remote lacked (the merged object is pushed again).
 */
export function unionSettingsLogs(local: DatedSettings, remote: DatedSettings): { logs: Pick<DatedSettings, 'streakWeeklyLog' | 'dailyMinutesLog' | 'weekStartLog'>; pushBack: boolean } {
  const logs: Pick<DatedSettings, 'streakWeeklyLog' | 'dailyMinutesLog' | 'weekStartLog'> = {};
  let pushBack = false;
  const w = unionDated(remote.streakWeeklyLog, local.streakWeeklyLog);
  if (w.length) (logs.streakWeeklyLog = w), (pushBack ||= unionAdds(remote.streakWeeklyLog, w));
  const m = unionDated(remote.dailyMinutesLog, local.dailyMinutesLog, minutesKey);
  if (m.length) (logs.dailyMinutesLog = m), (pushBack ||= unionAdds(remote.dailyMinutesLog, m, minutesKey));
  const s = unionDated(remote.weekStartLog, local.weekStartLog);
  if (s.length) (logs.weekStartLog = s), (pushBack ||= unionAdds(remote.weekStartLog, s));
  return { logs, pushBack };
}

const localDayOf = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
