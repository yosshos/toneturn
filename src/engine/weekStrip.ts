// DA §10 / §9.7 / §10.1: the daily plan's week strip on Today — this week's sessions against the pace (the change week
// judged by its lowest target, DA-STREAK-1), each area's count against the pace's weekly count, the days practised, and
// the Time / Touch dose lines. Pure: it reads the course's own cover row (dailyAllocation.ts CoverLog) and nothing from
// another course (owner 2026-12-05: complete course separation). No count is ever 0 on screen (DA-ZERO-1): the states
// below carry the wording instead of the number.

import type { CourseId } from './courses';
import type { CoverLog, DoseQuota } from './dailyAllocation';
import { addDays, weekNeedOf, type WeekRange } from './streak';
import { COURSE_SECTIONS } from './courseSections';
import { AXES } from './axes';

export interface StripInput {
  log: CoverLog;
  course: CourseId | string;
  today: string;
  /** The week (or stub week) today belongs to (datedLog.ts weekRangeFn — the streak's week). */
  week: WeekRange;
  /** The course's pace: sessions a week (DA §8, `pace[course]`). */
  sessions: number;
  /** The streak's dated weekly target (TV §4.2), for the days of this week before the last pace change. */
  targetOn?: (day: string) => number;
  /** The day the pace last changed (the streak log's latest `from` ≤ today), if any. */
  changedOn?: string | null;
  /** The plan's areas (today's and those waiting), in display order. */
  axes: readonly string[];
  /** The pace's weekly count per area (DA §5.1: daily 7, 3× 3, 1× 1; Custom projected). */
  weekly: number;
  /** Today's plan: minutes per area (the blocks the Today card shows). */
  plan: Readonly<Record<string, number>>;
  /** The dose quota and which doses are owed at all (absent: a course with no doses). */
  dose?: { quota: DoseQuota; on: { time: boolean; touch: boolean } } | null;
}

export interface StripAxis {
  id: string;
  /** Days this week the area was practised (today included once it was). */
  k: number;
  t: number;
  /** In today's plan and not practised yet today. */
  today: boolean;
  /** Today's minutes for it (≥ 1), when in today's plan. */
  minutes: number | null;
  /** k = 0 and not today: the day it is next expected. */
  next: string | null;
}
export type DoseState = 'count' | 'done' | 'next' | 'nextWeek';
export interface DoseLine {
  kind: 'time' | 'touch';
  state: DoseState;
  /** Fed doses (capped at n); 0 only in the 'next' / 'nextWeek' states, which never render it. */
  k: number;
  n: number;
}
export interface WeekStrip {
  /** Sessions this week (days with practice of this course), capped at t for display. */
  k: number;
  t: number;
  days: { day: string; done: boolean; today: boolean }[];
  axes: StripAxis[];
  doses: DoseLine[];
}

const MARKS = new Set(['warm', 'dose-time', 'dose-touch']);

/** The sessions this week needs: the course's pace, the change week judged by its lowest target (DA-STREAK-1), a stub
 *  week by `stubSessions`; never below 1 on screen. */
export function stripTarget(i: Pick<StripInput, 'week' | 'sessions' | 'targetOn' | 'changedOn'>): number {
  const own = Math.max(1, Math.min(7, Math.round(i.sessions)));
  const inWeek = !!i.changedOn && i.changedOn > i.week.start && i.changedOn <= i.week.end;
  const on = (d: string): number => (inWeek && i.targetOn && d < i.changedOn! ? Math.min(7, i.targetOn(d)) : own);
  return Math.max(1, weekNeedOf(i.week, on));
}

export function weekStripOf(i: StripInput): WeekStrip {
  const row = i.log[i.course] ?? {};
  const last = i.week.end < i.today ? i.week.end : i.today;
  const inWeek = (d: string) => d >= i.week.start && d <= last;
  const daysDone = new Set(Object.entries(row).filter(([d, ax]) => inWeek(d) && ax.length > 0).map(([d]) => d));
  const t = stripTarget(i);
  const kAll = daysDone.size;
  const days = Array.from({ length: i.week.len }, (_, n) => {
    const day = addDays(i.week.start, n);
    return { day, done: daysDone.has(day), today: day === i.today };
  });
  const countOf = (mark: string) => Object.entries(row).filter(([d, ax]) => inWeek(d) && ax.includes(mark)).length;
  const doneToday = new Set(row[i.today] ?? []);
  const nextDay = kAll >= t ? addDays(i.week.end, 1) : addDays(i.today, 1);
  const tAx = Math.max(1, Math.round(i.weekly));
  const axes: StripAxis[] = i.axes
    .filter((id) => !MARKS.has(id))
    .map((id) => {
      const k = countOf(id);
      const m = i.plan[id] ?? 0;
      const today = m > 0 && !doneToday.has(id);
      return { id, k, t: tAx, today, minutes: m > 0 ? Math.max(1, Math.round(m)) : null, next: k === 0 && !today ? nextDay : null };
    });
  const doses: DoseLine[] = [];
  if (i.dose) {
    for (const kind of ['time', 'touch'] as const) {
      if (!i.dose.on[kind]) continue;
      const n = i.dose.quota[kind];
      if (n <= 0) {
        // §9.7: the 1× class's other dose waits for next week
        if (i.dose.quota.cls === '1x') doses.push({ kind, state: 'nextWeek', k: 0, n: 0 });
        continue;
      }
      const k = Math.min(n, countOf(`dose-${kind}`));
      doses.push({ kind, state: k === 0 ? 'next' : k >= n ? 'done' : 'count', k, n });
    }
  }
  return { k: Math.min(kAll, t), t, days, axes, doses };
}

/** The week that ended (§9.7 zoom-out): its fed doses against that week's quota; null when none was fed (no line). */
export function lastWeekDose(kind: 'time' | 'touch', fed: number, n: number): DoseLine | null {
  if (n <= 0 || fed <= 0) return null;
  const k = Math.min(n, fed);
  return { kind, state: k >= n ? 'done' : 'count', k, n };
}

/**
 * A DA area (a course section id) → its skill-map row (an axes.ts id): the same id when it exists, else the axis
 * sharing the most families (piano 'tone' → Touch, bass 'groove' → Time & groove, guitar 'rhythm' → its larger share).
 */
export function skillAreaOf(course: CourseId | string, section: string): string | null {
  const axes = AXES[course as CourseId] ?? [];
  if (axes.some((a) => a.id === section)) return section;
  const fams = new Set(COURSE_SECTIONS[course as CourseId]?.find((s) => s.id === section)?.families ?? []);
  let best: { id: string; n: number } | null = null;
  for (const a of axes) {
    const n = a.families.filter((f) => fams.has(f)).length;
    if (n > 0 && (!best || n > best.n)) best = { id: a.id, n };
  }
  return best?.id ?? null;
}
