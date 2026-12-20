// One source for the effort numbers of the Progress screens (SPEC-DESIGN-PASS §5.2, §5.5, §5.6). Pure.
//
// The practice ledger's measured time (this device) and the synced results' durations (every device) are merged per
// day, the larger of the two (engine/resultMinutes.ts: never double counted, never less than either device knows). The
// week is the learner's own week (DA §11.2 week start). Every surface that names "minutes this week" reads weekMinutes:
// the This-week card, the session end, the diary, Me and the streak sheet — one number per fact (principle 2).

import { addDay, parseBucket, type PracticeKind, type PracticeLedger } from './practiceTime';
import { resultArea } from './resultMinutes';
import { axesOf, daSupported } from './dailyAllocation';
import { weekStartOf } from './streak';
import type { CourseId } from './courses';
import { defaultWeekStart, weekStartOn } from './datedLog';

export type ResultLike = { sessionId: string; lessonId: string; completedAt: string; durationMs?: number; course?: string };

export const KIND_ROWS = ['drills', 'pieces', 'improv', 'ear', 'lessons', 'games', 'away', 'other'] as const;
export type KindRow = (typeof KIND_ROWS)[number];

/** §5.6: a ledger kind → its row; `tool` and `test` are not practice (null). */
export function kindRowOf(k: PracticeKind): KindRow | null {
  switch (k) {
    case 'technique':
    case 'vocal':
      return 'drills';
    case 'piece':
    case 'song':
    case 'chart':
      return 'pieces';
    case 'improv':
      return 'improv';
    case 'ear':
      return 'ear';
    case 'lesson':
      return 'lessons';
    case 'game':
      return 'games';
    case 'offapp':
      return 'away';
    default:
      return null;
  }
}
/** A synced result's row (resultArea: technique, improv, repertoire, ear, games, other = self-reported). Null: no
 *  practice time (rewards, level tests). Session history names its rows by the same table. */
export function resultKindRow(r: Pick<ResultLike, 'sessionId' | 'lessonId'>): KindRow | null {
  const a = resultArea(r);
  if (a === null) return null;
  if (a === 'technique') return 'drills';
  if (a === 'repertoire') return 'pieces';
  if (a === 'other') return 'away';
  if (a === 'ear') return /^(lesson|path|unit|mini)/.test(r.lessonId) ? 'lessons' : 'ear';
  return a;
}

const localDayOf = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export interface DayEffort {
  day: string;
  /** Measured in the app (ms). */
  inApp: number;
  /** Logged away from the app (ms). */
  away: number;
  /** Per kind row (ms), in-app and away. */
  byKind: Partial<Record<KindRow, number>>;
}

/**
 * Per day and kind, the larger of the device's ledger and the synced results (per kind, so a drills session on the
 * phone and a piece on the laptop both count). `tool` and `test` time is never practice. `course` limits to one course.
 */
export function effortByDay(l: PracticeLedger, history: readonly ResultLike[], from: string, to: string, opts: { course?: CourseId; dayOf?: (iso: string) => string } = {}): DayEffort[] {
  const dayOf = opts.dayOf ?? localDayOf;
  const led: Record<string, Partial<Record<KindRow, number>>> = {};
  for (const [day, bs] of Object.entries(l.days)) {
    if (day < from || day > to) continue;
    for (const [k, ms] of Object.entries(bs)) {
      const b = parseBucket(k);
      if (opts.course && b.course && b.course !== opts.course) continue;
      const row = b.q === 'offapp' ? 'away' : kindRowOf(b.kind);
      if (!row || !(ms > 0)) continue;
      const d = (led[day] ??= {});
      d[row] = (d[row] ?? 0) + ms;
    }
  }
  const res: Record<string, Partial<Record<KindRow, number>>> = {};
  for (const r of history) {
    const ms = r.durationMs ?? 0;
    if (!(ms > 0)) continue;
    if (opts.course && r.course && r.course !== opts.course) continue;
    const day = dayOf(r.completedAt);
    if (day < from || day > to) continue;
    const row = resultKindRow(r);
    if (!row) continue;
    const d = (res[day] ??= {});
    d[row] = (d[row] ?? 0) + ms;
  }
  const out: DayEffort[] = [];
  for (let d = from; d <= to; d = addDay(d, 1)) {
    const a = led[d] ?? {}, b = res[d] ?? {};
    const byKind: Partial<Record<KindRow, number>> = {};
    for (const k of KIND_ROWS) {
      if (k === 'lessons' || k === 'ear') continue;
      const v = Math.max(a[k] ?? 0, b[k] ?? 0);
      if (v > 0) byKind[k] = v;
    }
    // The ledger books a path lesson's screen time as 'lessons' while its synced row may read as 'ear' (or the other
    // way): the two rows are one group, taken whole from the source with more time, so the same minutes never count twice.
    const ga = (a.lessons ?? 0) + (a.ear ?? 0), gb = (b.lessons ?? 0) + (b.ear ?? 0);
    const g = ga >= gb ? a : b;
    if ((g.lessons ?? 0) > 0) byKind.lessons = g.lessons;
    if ((g.ear ?? 0) > 0) byKind.ear = g.ear;
    const away = byKind.away ?? 0;
    const inApp = Object.entries(byKind).reduce((n, [k, v]) => (k === 'away' ? n : n + (v ?? 0)), 0);
    out.push({ day: d, inApp, away, byKind });
    if (out.length > 4000) break;
  }
  return out;
}

export interface WeekMinutes {
  /** The week's first day (the learner's week start). */
  start: string;
  /** Total ms this week to `today`, in the app and away (the one "minutes this week"). */
  ms: number;
  /** Practice days this week (a minute or more). */
  days: number;
  /** The seven days of the week (future days with 0). */
  perDay: DayEffort[];
  /** Last week's total ms (the whole week). */
  lastWeekMs: number;
}

/** §5.2 the one "minutes this week": ledger + synced results over the learner's own week (`weekStart` 0 = Sunday). */
export function weekMinutes(l: PracticeLedger, history: readonly ResultLike[], today: string, weekStart = 1, opts: { course?: CourseId; dayOf?: (iso: string) => string } = {}): WeekMinutes {
  const start = weekStartOf(today, weekStart);
  const end = addDay(start, 6);
  const perDay = effortByDay(l, history, start, end, opts).map((d) => (d.day > today ? { day: d.day, inApp: 0, away: 0, byKind: {} } : d));
  const last = effortByDay(l, history, addDay(start, -7), addDay(start, -1), opts);
  const tot = (xs: DayEffort[]) => xs.reduce((n, d) => n + d.inApp + d.away, 0);
  return { start, ms: tot(perDay), days: perDay.filter((d) => d.inApp + d.away >= 60_000).length, perDay, lastWeekMs: tot(last) };
}

/** The learner's week start (0 = Sunday): their own setting as dated on `day`, else the language's default. */
export function learnerWeekStart(s: { weekStart?: number; weekStartLog?: Parameters<typeof weekStartOn>[0]; uiLang?: string } | undefined, day: string): number {
  return weekStartOn(s?.weekStartLog, day, s?.weekStart ?? defaultWeekStart(s?.uiLang as 'he' | 'en' | undefined));
}
const localDayOfIso = (iso: string): string => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
/**
 * §5.2 THE week every surface shows (Progress › This week, the session end, the practice diary): the learner's own week
 * start, every course, this device's ledger merged with the synced results (local days). One call, one number.
 */
export function learnerWeek(l: PracticeLedger, history: readonly ResultLike[], today: string, s: Parameters<typeof learnerWeekStart>[0]): WeekMinutes {
  return weekMinutes(l, history, today, learnerWeekStart(s, today), { dayOf: localDayOfIso });
}

/** Whole minutes for display (never "0" after real practice: anything measured shows at least 1). */
export const shownMinutes = (ms: number): number => (ms <= 0 ? 0 : Math.max(1, Math.round(ms / 60000)));

// ---------------------------------------------------------------- the range (§4.9)

export const RANGE_PRESETS = ['week', 'month', 'quarter', 'year', 'all', 'range'] as const;
export type RangePreset = (typeof RANGE_PRESETS)[number];
export interface RangeState {
  preset: RangePreset;
  from?: string;
  to?: string;
}
const SPAN: Record<'month' | 'quarter' | 'year', number> = { month: 30, quarter: 90, year: 365 };
/** The days a range covers. `first` = the first day with any data (All starts there). */
export function rangeDays(r: RangeState, today: string, weekStart: number, first: string | null): { from: string; to: string } {
  if (r.preset === 'range' && r.from && r.to) return r.from <= r.to ? { from: r.from, to: r.to > today ? today : r.to } : { from: r.to, to: r.from };
  if (r.preset === 'week') return { from: weekStartOf(today, weekStart), to: today };
  if (r.preset === 'all') return { from: first && first < today ? first : addDay(today, -29), to: today };
  const n = SPAN[r.preset === 'range' ? 'month' : r.preset];
  return { from: addDay(today, -n + 1), to: today };
}
/** §4.9: a range the learner's tenure does not reach is disabled (shown, not hidden — the control keeps its width). */
export function rangeEnabled(p: RangePreset, tenureDays: number): boolean {
  if (p === 'week' || p === 'range') return true;
  if (p === 'month') return tenureDays >= 8;
  if (p === 'quarter') return tenureDays >= 31;
  if (p === 'year') return tenureDays >= 91;
  return tenureDays >= 8;
}
/** Year and All draw week columns; shorter ranges draw a column a day. */
export const rangeByWeek = (from: string, to: string): boolean => Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`) > 120 * 86_400_000;

// ---------------------------------------------------------------- where the minutes go (§5.5, §5.6)

/** Minutes per week (the learner's week) and kind row, newest last. */
export function kindsByWeek(days: readonly DayEffort[], weekStart = 1): { week: string; by: Partial<Record<KindRow, number>> }[] {
  const out = new Map<string, Partial<Record<KindRow, number>>>();
  for (const d of days) {
    const w = weekStartOf(d.day, weekStart);
    const cur = out.get(w) ?? {};
    for (const [k, v] of Object.entries(d.byKind)) cur[k as KindRow] = (cur[k as KindRow] ?? 0) + (v ?? 0) / 60000;
    out.set(w, cur);
  }
  return [...out.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([week, by]) => ({ week, by }));
}
/** The range's total per kind row (ms). */
export function kindTotals(days: readonly DayEffort[]): Partial<Record<KindRow, number>> {
  const out: Partial<Record<KindRow, number>> = {};
  for (const d of days) for (const [k, v] of Object.entries(d.byKind)) out[k as KindRow] = (out[k as KindRow] ?? 0) + (v ?? 0);
  return out;
}

/** The planned kinds (games and away time are never planned). */
export const PLANNED_ROWS: KindRow[] = ['drills', 'pieces', 'improv', 'ear', 'lessons'];
/**
 * The plan's split by kind (§5.5): the daily allocation's area shares (DA §3.3, per track: the learner's `tracksOf(…).tracks`) mapped onto the kinds
 * — improvisation → Improvising, repertoire → Pieces & tunes, by ear → Ear & theory, every other area → Drills — with
 * the guided path's New step as Lessons (a tenth). Null only for a course with no planned area (every course is on the one daily plan).
 */
export function plannedSplit(course: CourseId, tracks?: readonly string[], guided = true): Partial<Record<KindRow, number>> | null {
  if (!daSupported(course)) return null;
  const axes = axesOf(course, tracks);
  const tot = axes.reduce((n, a) => n + a.share, 0);
  if (!tot) return null;
  const out: Partial<Record<KindRow, number>> = {};
  const scale = guided ? 0.9 : 1;
  for (const a of axes) {
    const row: KindRow = a.id === 'improv' ? 'improv' : a.id === 'repertoire' ? 'pieces' : a.id === 'byear' ? 'ear' : 'drills';
    out[row] = (out[row] ?? 0) + (a.share / tot) * scale;
  }
  if (guided) out.lessons = 0.1;
  return out;
}

/** One "What changed" row (§5.7): an area's level gain inside the range — gains only, never a drop. */
export interface LevelChange {
  course: CourseId;
  area: string;
  from: number;
  to: number;
}
/**
 * What changed in the range (§5.7): per area the level before its first rise in the range and the highest level reached,
 * gains only (an area that did not rise has no row; drops never show). The course rise ('*') is the hero's, not a row.
 */
export function levelChanges(ups: readonly { course: CourseId; area: string; from: number; to: number; day: string }[], from: string, to: string): LevelChange[] {
  const by = new Map<string, LevelChange>();
  for (const u of [...ups].sort((a, b) => a.day.localeCompare(b.day))) {
    if (u.area === '*' || u.day < from || u.day > to) continue;
    const k = `${u.course}:${u.area}`;
    const cur = by.get(k);
    if (!cur) by.set(k, { course: u.course, area: u.area, from: u.from, to: u.to });
    else cur.to = Math.max(cur.to, u.to);
  }
  return [...by.values()].filter((c) => c.to > c.from && c.to >= 0).sort((a, b) => b.to - a.to || b.to - b.from - (a.to - a.from));
}

/** The parts of a daily snapshot What changed reads (engine/snapshot.ts). */
export interface SnapLike {
  day: string;
  status: Record<string, { learning?: number; almost?: number; closed?: number } | undefined>;
  tempo?: Record<string, number | undefined>;
}
export interface AreaSnapChange {
  area: string;
  /** Items closed at the range's end, and before it (0 when the history starts inside the range). */
  closed: number;
  wasClosed: number;
  /** Something moved (items started, came near, tempo changed) without a closed gain. */
  practised: boolean;
}
/**
 * §5.7 from the daily snapshots: per area "+N closed" (the end of the range against the last snapshot before it) or
 * "practised" when only effort shows. Gains only: an area that lost closed items or did not move has no row.
 */
export function snapshotChanges(all: Record<string, SnapLike>, from: string, to: string, own: (area: string) => boolean = () => true): AreaSnapChange[] {
  const days = Object.values(all).sort((a, b) => a.day.localeCompare(b.day));
  const end = [...days].reverse().find((x) => x.day <= to && x.day >= from);
  if (!end) return [];
  const base = [...days].reverse().find((x) => x.day < from) ?? null;
  const out: AreaSnapChange[] = [];
  for (const [area, st] of Object.entries(end.status)) {
    if (!st || !own(area)) continue;
    const b = base?.status[area];
    const closed = st.closed ?? 0;
    const wasClosed = b?.closed ?? 0;
    const moved = (st.learning ?? 0) + (st.almost ?? 0) + closed !== (b?.learning ?? 0) + (b?.almost ?? 0) + wasClosed || (st.almost ?? 0) !== (b?.almost ?? 0) || (end.tempo?.[area] ?? 0) !== (base?.tempo?.[area] ?? 0);
    if (closed > wasClosed) out.push({ area, closed, wasClosed, practised: false });
    else if (moved) out.push({ area, closed, wasClosed, practised: true });
  }
  return out.sort((a, b) => b.closed - b.wasClosed - (a.closed - a.wasClosed));
}

/**
 * §5.5: the days before the time ledger existed keep their minutes only in the old per-day stats (statsDays[day].ms, the
 * results' durations then). A day the ledger and the synced results know nothing about takes that total, as "Other"
 * (the old stats never said which kind), so early practice is never shown as zero. Days the ledger covers are untouched.
 */
export function withLegacyDays(days: readonly DayEffort[], legacy: Record<string, { ms?: number } | undefined> | undefined, ledgerSince: string | undefined): DayEffort[] {
  if (!legacy) return [...days];
  return days.map((d) => {
    const ms = legacy[d.day]?.ms ?? 0;
    if (ms <= 0 || d.inApp + d.away > 0 || (ledgerSince && d.day >= ledgerSince)) return d;
    return { day: d.day, inApp: ms, away: 0, byKind: { other: ms } };
  });
}
/** The oldest day the old per-day stats hold time for (for the range's first day and tenure). */
export const legacyFirstDay = (legacy: Record<string, { ms?: number } | undefined> | undefined): string | null =>
  Object.keys(legacy ?? {}).filter((d) => (legacy![d]?.ms ?? 0) > 0).sort()[0] ?? null;
