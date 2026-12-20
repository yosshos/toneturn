// SPEC-MULTI-TRACK v0.2 §3.1, §3.6 (owner Q3, Q8 2026-12-15), MT7 engine: the daily workout's lead track and the
// per-track minutes ledger. Pure; N tracks, every course (no course literal: the tracks are the learner's record).
//
//   • A lead track per session: it takes about 70 % of the session's V and O minutes (2 tracks; 60 % with 3, the rest
//     equal; 1 track: all). S minutes are in every session, unchanged (`leadWeights` weighs only the non-S areas).
//   • The rotation opens with the main track (the first in the record): the first session after the tracks are chosen,
//     and after a change of main; then it follows track order (round-robin).
//   • The ledger (`ledgerFromDays`: derived from the synced day credit log, no second writer): V and O minutes per track
//     over the last 7 sessions (a session = the day's plan). The track furthest below its equal share leads the
//     next session, overriding the rotation — a neglected track leads again and again until its share recovers.
//   • Never a "keep both tracks?" prompt, never an auto-remove (Q8). SPEC-WORKOUT-PICKER §12.1 (owner 2026-12-20): the
//     learner's one action is today's track filter (`trackFilterChips`, `withTrackChoice`): "All" (the default) = the
//     lead rule above, unchanged; one track = that track takes all the V and O minutes today (S areas unchanged). Today
//     only; the ledger records the minutes really played, so the balance rule catches up later.
//   • The week summary (§3.6) reads `weekTrackMinutes`: information only, no per-track goal, no zero line.

import type { CourseId } from './courses';
import type { TrackId } from './styles';
import { itemTrack } from './tracks';
import type { DayCreditDay } from './dayCredit';

/** §3.1 option A: the lead's part of the V and O minutes, by the number of tracks (1: all; 2: 70 %; 3 or more: 60 %). */
export const leadShareOf = (n: number): number => (n <= 1 ? 1 : n === 2 ? 0.7 : 0.6);
/** The ledger window (sessions). */
export const LEDGER_SESSIONS = 7;
/** A track below its equal share by more than this (minutes) leads the next session (the ledger's override). */
export const LEDGER_SLACK_MIN = 1;
/** Entries older than this (days) are dropped from the stored ledger. */
export const LEDGER_KEEP_DAYS = 60;

/** One session's V and O minutes in one track (`s` = the session key the plan uses; `d` its day). */
export interface TrackMinutes {
  c: CourseId;
  t: TrackId;
  s: string;
  d: string;
  m: number;
}

/** The lead's memory per course: the last lead and the main it was picked under (a change of main reopens with it), and
 *  today's track filter (one session). A stored `swap` from before §12.1 is ignored (it named a past session). */
export interface LeadState {
  last?: TrackId;
  /** The session the last lead was picked for. */
  at?: string;
  /** The main track when `last` was picked. */
  main?: TrackId;
  /** SPEC-WORKOUT-PICKER §12.1: the one track chosen for this session (absent: "All"). */
  only?: { s: string; to: TrackId };
}
/** Per course id (state, not a course table: only courses with two or more tracks ever hold an entry). */
export type LeadMap = { readonly [course: string]: LeadState | undefined };

export type LeadReason = 'single' | 'main-opens' | 'rotation' | 'ledger' | 'only';

/** §12.1 today's track filter: "All" (the lead rule) or one track of the learner's record. */
export type TrackChoice = 'all' | TrackId;

/** §12.1 the filter chips, from the learner's track record (never a course or track literal): "All" + one per track, in
 *  track order; none (the row is hidden) with one track. */
export function trackFilterChips(tracks: readonly TrackId[]): TrackChoice[] {
  const ts = [...new Set(tracks)];
  return ts.length < 2 ? [] : ['all', ...ts];
}

/** §12.1 today's choice: a track chosen for this session and still in the record, else "All". */
export function trackChoiceOf(st: LeadState | null | undefined, tracks: readonly TrackId[], session: string): TrackChoice {
  const o = st?.only;
  return o && o.s === session && trackFilterChips(tracks).includes(o.to) ? o.to : 'all';
}

/** §12.1 the state after a chip tap: "All" clears today's choice; a track sets it for this session only. The lead
 *  memory (`last`, `at`, `main`) is kept, so "All" again gives today's lead back. */
export function withTrackChoice(st: LeadState | null | undefined, tracks: readonly TrackId[], session: string, choice: TrackChoice): LeadState {
  const rest: LeadState & { swap?: unknown } = { ...(st ?? {}) };
  delete rest.only;
  delete rest.swap;
  return choice !== 'all' && trackFilterChips(tracks).includes(choice) ? { ...rest, only: { s: session, to: choice } } : rest;
}

/** §12.1 the one-tap "next track" (the old swap button's place until the chips have a mockup): from "All" the track after
 *  today's lead; from a track the next chip in order, the last one back to "All". */
export function nextTrackChoice(st: LeadState | null | undefined, tracks: readonly TrackId[], session: string, lead: TrackId): TrackChoice {
  const chips = trackFilterChips(tracks);
  if (!chips.length) return 'all';
  const cur = trackChoiceOf(st, tracks, session);
  if (cur === 'all') {
    const ts = chips.slice(1) as TrackId[];
    return ts[(Math.max(0, ts.indexOf(lead)) + 1) % ts.length];
  }
  return chips[(chips.indexOf(cur) + 1) % chips.length];
}

/** The V and O minutes per track over the last `n` sessions of a course (sessions ordered by day, then key). */
export function ledgerMinutes(ledger: readonly TrackMinutes[] | undefined, course: CourseId, n = LEDGER_SESSIONS, before?: string): Partial<Record<TrackId, number>> {
  const xs = (ledger ?? []).filter((e) => e.c === course && (before === undefined || e.s !== before));
  const sessions = [...new Map(xs.map((e) => [e.s, e.d])).entries()].sort((a, b) => (a[1] < b[1] ? 1 : a[1] > b[1] ? -1 : a[0] < b[0] ? 1 : -1)).slice(0, n).map(([s]) => s);
  const keep = new Set(sessions);
  const out: Partial<Record<TrackId, number>> = {};
  for (const e of xs) if (keep.has(e.s)) out[e.t] = (out[e.t] ?? 0) + e.m;
  return out;
}

/** The track furthest below its equal share over the ledger window (null: none below it by more than the slack, or no
 *  minutes yet). A tie keeps the track order. */
export function neglectedTrack(tracks: readonly TrackId[], mins: Partial<Record<TrackId, number>>): TrackId | null {
  if (tracks.length < 2) return null;
  const tot = tracks.reduce((n, t) => n + (mins[t] ?? 0), 0);
  if (tot <= 0) return null;
  const fair = tot / tracks.length;
  let best: TrackId | null = null;
  let gap = LEDGER_SLACK_MIN;
  for (const t of tracks) {
    const g = fair - (mins[t] ?? 0);
    if (g > gap) {
      best = t;
      gap = g;
    }
  }
  return best;
}

/** The lead of the latest session before `session` in the ledger: its track with the most minutes (null: none). */
export function lastLeadOf(ledger: readonly TrackMinutes[] | undefined, course: CourseId, tracks: readonly TrackId[], session: string): TrackId | null {
  const xs = (ledger ?? []).filter((e) => e.c === course && e.s !== session && tracks.includes(e.t) && e.d <= session);
  if (!xs.length) return null;
  const lastS = xs.reduce((a, b) => (b.d > a.d || (b.d === a.d && b.s > a.s) ? b : a)).s;
  const by = xs.filter((e) => e.s === lastS);
  return by.reduce((a, b) => (b.m > a.m || (b.m === a.m && tracks.indexOf(b.t) < tracks.indexOf(a.t)) ? b : a)).t;
}

/**
 * §3.1: the track that leads this session, and why. `tracks` in the learner's order (main first). Deterministic for a
 * session: the ledger is read without the session's own minutes, so the lead never flips while it is played. Works
 * with no stored state (the ledger alone: no minutes yet → the main opens; then the neglected track, else the rotation
 * after the last session's lead); a stored state adds today's track filter (§12.1) and "a new main opens the rotation".
 */
export function leadTrackOf(i: { course: CourseId; tracks: readonly TrackId[]; session: string; state?: LeadState | null; ledger?: readonly TrackMinutes[] }): { lead: TrackId; reason: LeadReason } {
  const ts = [...new Set(i.tracks)];
  if (ts.length <= 1) return { lead: ts[0], reason: 'single' };
  const st = i.state ?? {};
  const only = trackChoiceOf(st, ts, i.session);
  if (only !== 'all') return { lead: only, reason: 'only' };
  // the lead already picked for this session stays (a reload never changes today's lead; a new main waits, §2.9)
  if (st.at === i.session && st.last && ts.includes(st.last)) return { lead: st.last, reason: 'rotation' };
  const main = ts[0];
  if (st.main && st.main !== main) return { lead: main, reason: 'main-opens' };
  const mins = ledgerMinutes(i.ledger, i.course, LEDGER_SESSIONS, i.session);
  if (!ts.some((t) => (mins[t] ?? 0) > 0)) return { lead: main, reason: 'main-opens' };
  const behind = neglectedTrack(ts, mins);
  if (behind) return { lead: behind, reason: 'ledger' };
  const last = (st.last && ts.includes(st.last) ? st.last : null) ?? lastLeadOf(i.ledger, i.course, ts, i.session) ?? main;
  return { lead: ts[(ts.indexOf(last) + 1) % ts.length], reason: 'rotation' };
}

/**
 * The ledger from the day credit log (SPEC-CROSS-MODULE-CREDIT `ax:all:dayc:<day>`, synced, kept 14 days): every credited
 * take of the course whose exercise belongs to a track (`itemTrack`: a V or O item; S and `shared` items count in no
 * track) adds its credited minutes to that day's session. No second writer: the minutes really played are already there.
 */
export function ledgerFromDays(days: Readonly<Record<string, DayCreditDay | undefined>>, course: CourseId): TrackMinutes[] {
  let out: TrackMinutes[] = [];
  for (const [d, day] of Object.entries(days).sort(([a], [b]) => (a < b ? -1 : 1))) {
    for (const row of Object.values(day?.log ?? {})) {
      if (row.f.course !== course || !(row.ms > 0)) continue;
      // the level id (a drill item id `family:level:root…` carries it second)
      const id = row.f.level ?? row.f.item?.split(':')[1];
      const t = id ? itemTrack(id) : null;
      if (t) out = logTrackMinutes(out, { c: course, t, s: d, d, m: row.ms / 60000 });
    }
  }
  return out;
}

/** The state to store once a session's lead is picked (idempotent for the same session; a track filter for the session
 *  leaves the lead memory as it was). */
export const leadPicked = (st: LeadState | null | undefined, tracks: readonly TrackId[], session: string, lead: TrackId): LeadState => ({
  ...(st ?? {}),
  ...(trackChoiceOf(st, tracks, session) !== 'all' ? {} : { last: lead, at: session, main: tracks[0] }),
});

/** §3.1 the minutes weights of the tracks this session: the lead its share, the others the rest equally. */
export function leadWeights(tracks: readonly TrackId[], lead: TrackId): Partial<Record<TrackId, number>> {
  const ts = [...new Set(tracks)];
  if (ts.length <= 1) return ts.length ? { [ts[0]]: 1 } : {};
  const l = leadShareOf(ts.length);
  const rest = (1 - l) / (ts.length - 1);
  return Object.fromEntries(ts.map((t) => [t, t === lead ? l : rest]));
}

/** §3.1 + §12.1 the session's track weights from its lead: "All" = `leadWeights`; one track chosen = all its weight
 *  (the other tracks' V and O areas drop out today; the S areas keep their equal mean, dailyAllocation.ts `axesOf`). */
export function sessionTrackWeights(tracks: readonly TrackId[], lead: { lead: TrackId; reason: LeadReason }): Partial<Record<TrackId, number>> {
  if (lead.reason !== 'only') return leadWeights(tracks, lead.lead);
  return Object.fromEntries([...new Set(tracks)].map((t) => [t, t === lead.lead ? 1 : 0]));
}

/** Add a session's minutes to the ledger (per session and track; kept LEDGER_KEEP_DAYS days). */
export function logTrackMinutes(ledger: readonly TrackMinutes[] | undefined, e: TrackMinutes): TrackMinutes[] {
  if (!(e.m > 0)) return [...(ledger ?? [])];
  const cut = new Date(Date.parse(`${e.d}T12:00:00Z`) - LEDGER_KEEP_DAYS * 86400000).toISOString().slice(0, 10);
  const out = (ledger ?? []).filter((x) => x.d >= cut).map((x) => ({ ...x }));
  const hit = out.find((x) => x.c === e.c && x.s === e.s && x.t === e.t);
  if (hit) hit.m = Math.round((hit.m + e.m) * 10) / 10;
  else out.push({ ...e, m: Math.round(e.m * 10) / 10 });
  return out;
}

/** The minutes really played per track, from the session's takes (an S or `shared` item counts in no track's ledger). */
export function minutesByTrack(takes: readonly { exerciseId: string; minutes: number }[]): Partial<Record<TrackId, number>> {
  const out: Partial<Record<TrackId, number>> = {};
  for (const x of takes) {
    const t = itemTrack(x.exerciseId);
    if (t && x.minutes > 0) out[t] = (out[t] ?? 0) + x.minutes;
  }
  return out;
}

/** §3.6 the week's minutes per track (information only): every chosen track listed, in track order, with its minutes. */
export function weekTrackMinutes(ledger: readonly TrackMinutes[] | undefined, course: CourseId, tracks: readonly TrackId[], fromDay: string): { track: TrackId; minutes: number }[] {
  const by: Partial<Record<TrackId, number>> = {};
  for (const e of ledger ?? []) if (e.c === course && e.d >= fromDay) by[e.t] = (by[e.t] ?? 0) + e.m;
  return [...new Set(tracks)].map((t) => ({ track: t, minutes: Math.round((by[t] ?? 0) * 10) / 10 }));
}

const DAYC_PREFIX = 'ax:all:dayc:';
/** The day credit records among the synced `ax:` rows (`ax:all:dayc:<day>` → its day), for `ledgerFromDays`. */
export function dayRowsOf(rows: Readonly<Record<string, { kind: string; day?: unknown }>> | undefined): Record<string, DayCreditDay> {
  const out: Record<string, DayCreditDay> = {};
  for (const [id, r] of Object.entries(rows ?? {})) if (r.kind === 'dayc' && id.startsWith(DAYC_PREFIX)) out[id.slice(DAYC_PREFIX.length)] = r.day as DayCreditDay;
  return out;
}
