// The teacher view, phase 1 (docs/SPEC-TEACHER-VIEW.md v32.5 §3.1, §3.2 Z1 / Z2, §5): the pure part — routes, the
// overview's window, status words and attention order, the one-line row, the course-level chips, the public-profile
// line, Z1's blocks with caps and overflow, Z2's heatmap states, day sheet and rhythm line, and the session grouping
// (the server's rule, §4.2). Every count is shown only when > 0 (memory no-discouraging-zeros); XP, streak and league
// feed only the profile line, never a status, order or flag.

import { payloadTrackView, trackPairText } from './peopleTracks';
import { levelLabel } from './levelLabel';
import { COURSES, type CourseId } from './courses';

export type Lang = 'he' | 'en';

// ---------------------------------------------------------------- texts (en / he; gender-neutral Hebrew)

export const TV_TEXT = {
  paused: { en: 'Paused', he: 'בהפסקה' },
  new: { en: 'Joined recently', he: 'הצטרפות חדשה' },
  noPractice: { en: 'No practice for {n} days', he: '{n} ימים בלי אימון' },
  stuck: { en: 'Stuck on {item}', he: 'עצירה ב־{item}' },
  climbing: { en: 'Climbing', he: 'בעלייה' },
  practising: { en: 'Practising', he: 'מתאמנים' },
  since: { en: 'since {day}', he: 'מאז {day}' },
  weekOf: { en: 'week of {day}', he: 'שבוע {day}' },
  sinceLesson: { en: 'Since the lesson', he: 'מאז השיעור' },
  last7: { en: 'Last 7 days', he: '7 ימים אחרונים' },
  fourWeeks: { en: '4 weeks', he: '4 שבועות' },
  practiceDays: { en: '{n} practice days', he: '{n} ימי אימון' },
  practiceDay1: { en: '1 practice day', he: 'יום אימון אחד' },
  measuredMin: { en: '{n} measured min', he: '{n} דק׳ מדודות' },
  timeNotMeasured: { en: 'time not measured', he: 'הזמן לא נמדד' },
  noPracticeSince: { en: 'No practice since {day}', he: 'אין אימון מאז {day}' },
  noPracticeSinceJoin: { en: 'No practice since joining', he: 'אין אימון מאז ההצטרפות' },
  selfReported: { en: '{n} min self-reported', he: '{n} דק׳ לפי דיווח' },
  passedOf: { en: '{a} of {b} assignments passed', he: '{a} מתוך {b} משימות עברו' },
  open: { en: '{n} assignments open', he: '{n} משימות פתוחות' },
  open1: { en: '1 assignment open', he: 'משימה פתוחה אחת' },
  weekXp: { en: 'This week {n} XP', he: 'השבוע {n} XP' },
  league: { en: '{tier} league', he: 'ליגת {tier}' },
  streak: { en: '{n}-day streak', he: 'רצף של {n} ימים' },
  zoomWeek: { en: 'Week', he: 'שבוע' },
  zoomCalendar: { en: 'Calendar', he: 'לוח' },
  movedUp: { en: 'Moved up: {list}', he: 'עלייה: {list}' },
  itemsClosed: { en: '{n} items closed', he: '{n} פריטים נסגרו' },
  itemClosed1: { en: '1 item closed', he: 'פריט אחד נסגר' },
  mostly: { en: 'Mostly {kind} ({pct} %)', he: 'בעיקר {kind} ({pct}%)' },
  more: { en: '+{n} more', he: '+{n} נוספים' },
  assign: { en: 'New assignment', he: 'משימה חדשה' },
  legendDay: { en: 'practice day', he: 'יום אימון' },
  legendNone: { en: '– no data', he: '– אין נתונים' },
  legendBefore: { en: 'before joining', he: 'לפני ההצטרפות' },
  legendLesson: { en: 'lesson day', he: 'יום שיעור' },
  rhythm: { en: 'Practised on {a} of the last {b} days', he: 'אימון ב־{a} מתוך {b} הימים האחרונים' },
  gap: { en: 'longest gap {n} days', he: 'ההפסקה הארוכה {n} ימים' },
  gap1: { en: 'longest gap 1 day', he: 'ההפסקה הארוכה יום אחד' },
  beforeLesson: { en: 'most practice the day before the lesson', he: 'רוב האימון ביום שלפני השיעור' },
  levelTest: { en: 'Level test · {course}', he: 'מבחן רמה · {course}' },
  otherMeasured: { en: 'Other measured practice: {n} min', he: 'אימון מדוד נוסף: {n} דק׳' },
  selfDay: { en: 'Self-reported: {n} min', he: 'דיווח עצמי: {n} דק׳' },
  clean: { en: '{n} clean takes', he: '{n} ביצועים נקיים' },
  min: { en: '{n} min', he: '{n} דק׳' },
  dayEmpty: { en: 'No measured practice on this day', he: 'אין אימון מדוד ביום הזה' },
  noData: { en: 'No practice synced yet. A summary arrives after the next session.', he: 'עדיין לא סונכרן אימון. סיכום יגיע אחרי האימון הבא.' },
  noStudents: { en: 'No students yet. Share the class code:', he: 'עדיין אין תלמידים. אפשר לשתף את קוד הכיתה:' },
  copy: { en: 'Copy', he: 'העתקה' },
  copied: { en: 'Copied', he: 'הועתק' },
  loadError: { en: 'Could not load the class.', he: 'לא הצלחנו לטעון את הכיתה.' },
  retry: { en: 'Retry', he: 'ניסיון נוסף' },
  today: { en: 'Today', he: 'היום' },
  review: { en: 'To review', he: 'לבדיקה' },
  settings: { en: 'Class settings', he: 'הגדרות הכיתה' },
  backToClass: { en: 'Back to the class', he: 'חזרה לכיתה' },
  nothingToReview: { en: 'Nothing to review', he: 'אין מה לבדוק' },
  close: { en: 'Close', he: 'סגירה' },
  accurate: { en: '{n} % accurate', he: '{n}% דיוק' },
  morning: { en: 'morning', he: 'בוקר' },
  afternoon: { en: 'afternoon', he: 'צהריים' },
  evening: { en: 'evening', he: 'ערב' },
  night: { en: 'night', he: 'לילה' },
  // the `technique` result kind is drill practice: the container is Drills / תרגילים (memory drills-name)
  technique: { en: 'Drills', he: 'תרגילים' },
  improv: { en: 'Improvisation', he: 'אלתור' },
  repertoire: { en: 'Repertoire', he: 'רפרטואר' },
  ear: { en: 'Ear', he: 'שמיעה' },
  games: { en: 'Games', he: 'משחקים' },
  other: { en: 'Other', he: 'אחר' },
} as const;
export type TvKey = keyof typeof TV_TEXT;

export const tvText = (k: TvKey, lang: Lang, vars: Record<string, string | number> = {}): string =>
  TV_TEXT[k][lang].replace(/\{(\w+)\}/g, (_, v: string) => (v in vars ? String(vars[v]) : `{${v}}`));

// ---------------------------------------------------------------- days and zones

export const addDaysISO = (iso: string, n: number): string => new Date(Date.parse(iso + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string): number => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);
export const dowOfISO = (iso: string): number => new Date(iso + 'T00:00:00Z').getUTCDay();

/** The calendar day of an instant in a zone (YYYY-MM-DD). */
export function dayInZone(now: Date, tz: string): string {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  } catch {
    return now.toISOString().slice(0, 10);
  }
}
/** §3 zones: the teacher's zone sets lessonDow and "today's lessons" (0 = Sunday). */
export const dowInZone = (now: Date, tz: string): number => dowOfISO(dayInZone(now, tz));

const DOW_SHORT: Record<Lang, string[]> = {
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  he: ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'],
};
/** "Tue 24.11" / "שלישי 24.11". */
export function dayLabel(iso: string, lang: Lang): string {
  const [, m, d] = iso.split('-').map(Number);
  return `${DOW_SHORT[lang][dowOfISO(iso)]} ${d}.${m}`;
}

// ---------------------------------------------------------------- the overview's window (§3.1)

export type WindowMode = 'lesson' | '4w';
export interface TvWindow {
  from: string;
  to: string;
  kind: 'sinceLesson' | 'last7' | 'fourWeeks';
}
/** Since the last lesson date (the teacher's lesson day, read on the same calendar date of the student's days; on the
 *  lesson day itself the previous one, so the window covers the week being prepared), else the last 7 days; the chip
 *  switches to 4 weeks. */
export function overviewWindow(today: string, lessonDow: number | null, mode: WindowMode = 'lesson'): TvWindow {
  if (mode === '4w') return { from: addDaysISO(today, -27), to: today, kind: 'fourWeeks' };
  if (lessonDow == null || lessonDow < 0 || lessonDow > 6) return { from: addDaysISO(today, -6), to: today, kind: 'last7' };
  const back = (dowOfISO(today) - lessonDow + 7) % 7 || 7;
  return { from: addDaysISO(today, -back), to: today, kind: 'sinceLesson' };
}
/** Every window is labelled with its dates (§3). */
export const windowLabel = (w: Pick<TvWindow, 'from'>, lang: Lang): string => tvText('since', lang, { day: dayLabel(w.from, lang) });
export const weekLabel = (weekStart: string, lang: Lang): string =>
  lang === 'he' ? tvText('weekOf', lang, { day: weekStart.slice(8, 10).replace(/^0/, '') + '.' + Number(weekStart.slice(5, 7)) }) : tvText('weekOf', lang, { day: dayLabel(weekStart, lang) });

// ---------------------------------------------------------------- the row (my_classes)

export interface PracticeDay {
  d: string;
  /** a practice day (§4.2) */
  p?: 1;
  /** measured minutes (> 0 only) */
  m?: number;
}
export interface TvRow {
  userId: string;
  name: string;
  readable: boolean;
  status: 'active' | 'paused' | 'left';
  lessonDow: number | null;
  joinedAt: string | null;
  floorDay: string | null;
  practice: PracticeDay[];
  days14: number;
  minutes7: number;
  selfMinutes7: number;
  lastPracticeDay: string | null;
  lastPracticePart: Part | null;
  waiting: number;
  dueSoon: number;
  synced24h: boolean;
  stuckItem: string | null;
  closed7: number;
  closed28: number;
  /** the public-profile line only (effort; never a status, order or flag input) */
  weekXp: number | null;
  streak: number | null;
  league: number | null;
  courseLevels: Record<string, unknown> | null;
}
export type Part = 'morning' | 'afternoon' | 'evening' | 'night';

const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : Number(v ?? 0) || 0);
const numOrNull = (v: unknown): number | null => (v == null || v === '' ? null : Number.isFinite(Number(v)) ? Number(v) : null);
const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

export function tvRowFromRaw(s: Record<string, unknown>): TvRow {
  const st = s.status === 'paused' || s.status === 'left' ? s.status : 'active';
  const part = s.last_practice_part;
  return {
    userId: String(s.user_id),
    name: String(s.name ?? ''),
    readable: s.readable !== false,
    status: st,
    lessonDow: numOrNull(s.lesson_dow),
    joinedAt: isDay(s.joined_at) ? s.joined_at : null,
    floorDay: isDay(s.floor_day) ? s.floor_day : null,
    practice: Array.isArray(s.practice_28) ? (s.practice_28 as PracticeDay[]).filter((x) => x && isDay(x.d)) : [],
    days14: num(s.days_14),
    minutes7: num(s.minutes_7),
    selfMinutes7: num(s.self_minutes_7),
    lastPracticeDay: isDay(s.last_practice_day) ? s.last_practice_day : null,
    lastPracticePart: part === 'morning' || part === 'afternoon' || part === 'evening' || part === 'night' ? part : null,
    waiting: num(s.waiting),
    dueSoon: num(s.due_soon),
    synced24h: !!s.synced_24h,
    stuckItem: typeof s.stuck_item === 'string' ? s.stuck_item : null,
    closed7: num(s.closed_7),
    closed28: num(s.closed_28),
    weekXp: numOrNull(s.week_xp),
    streak: numOrNull(s.streak),
    league: numOrNull(s.league),
    courseLevels: s.course_levels && typeof s.course_levels === 'object' ? (s.course_levels as Record<string, unknown>) : null,
  };
}

// ---------------------------------------------------------------- status words (§3.1)

export type StatusId = 'paused' | 'new' | 'noPractice' | 'stuck' | 'climbing' | 'practising';
export interface Status {
  id: StatusId;
  /** noPractice: the days without practice */
  n?: number;
  item?: string;
}
type StatusInput = Pick<TvRow, 'status' | 'joinedAt' | 'floorDay' | 'lastPracticeDay' | 'stuckItem' | 'closed7' | 'closed28'>;

/** Days without a practice day up to today (null: not computable). */
export function daysWithoutPractice(r: Pick<TvRow, 'lastPracticeDay' | 'floorDay'>, today: string): number | null {
  if (r.lastPracticeDay) return Math.max(0, daysBetween(r.lastPracticeDay, today));
  if (r.floorDay) return Math.max(0, daysBetween(r.floorDay, today) + 1);
  return null;
}
const closedIn = (r: Pick<TvRow, 'closed7' | 'closed28'>, w?: Pick<TvWindow, 'from' | 'to'>) => (!w || daysBetween(w.from, w.to) <= 7 ? r.closed7 : r.closed28);

/** The first rule that matches wins. */
export function statusOf(r: StatusInput, today: string, w?: Pick<TvWindow, 'from' | 'to'>): Status {
  if (r.status === 'paused') return { id: 'paused' };
  if (r.joinedAt && daysBetween(r.joinedAt, today) < 7) return { id: 'new' };
  const n = daysWithoutPractice(r, today);
  if (n != null && n >= 4) return { id: 'noPractice', n };
  const closed = closedIn(r, w);
  if (r.stuckItem && closed === 0) return { id: 'stuck', item: r.stuckItem };
  if (closed > 0) return { id: 'climbing' };
  return { id: 'practising' };
}
export function statusText(s: Status, lang: Lang, itemName: (id: string) => string = (x) => x): string {
  if (s.id === 'noPractice') return tvText('noPractice', lang, { n: s.n ?? 4 });
  if (s.id === 'stuck') return tvText('stuck', lang, { item: itemName(s.item ?? '') });
  return tvText(s.id, lang);
}

// ---------------------------------------------------------------- attention order (Q9)

/** 0 submission waiting · 1 due within a day, not started, synced in 24 h · 2 no practice · 3 stuck · 4 the rest ·
 *  5 paused (last). */
export function attentionTier(r: StatusInput & Pick<TvRow, 'waiting' | 'dueSoon' | 'synced24h'>, today: string, w?: Pick<TvWindow, 'from' | 'to'>): number {
  if (r.status === 'paused') return 5;
  if (r.waiting > 0) return 0;
  if (r.dueSoon > 0 && r.synced24h) return 1;
  const s = statusOf(r, today, w).id;
  if (s === 'noPractice') return 2;
  if (s === 'stuck') return 3;
  return 4;
}
/** The overview's order; inside "the rest", today's lessons first (the teacher's weekday), then by the next lesson day. */
export function attentionOrder<R extends TvRow>(rows: R[], today: string, todayDow: number, w?: Pick<TvWindow, 'from' | 'to'>): R[] {
  const until = (r: R) => (r.lessonDow == null ? 8 : (r.lessonDow - todayDow + 7) % 7);
  return rows
    .map((r) => ({ r, t: attentionTier(r, today, w) }))
    .sort((a, b) => a.t - b.t || (a.t === 4 ? until(a.r) - until(b.r) : 0) || a.r.name.localeCompare(b.r.name))
    .map((x) => x.r);
}

// ---------------------------------------------------------------- the row line and strip

export function rowLine(r: Pick<TvRow, 'practice' | 'lastPracticeDay' | 'floorDay'>, w: Pick<TvWindow, 'from' | 'to'>, lang: Lang): string {
  const inW = r.practice.filter((x) => x.d >= w.from && x.d <= w.to);
  const days = inW.filter((x) => x.p).length;
  const min = Math.round(inW.reduce((a, x) => a + (x.m ?? 0), 0));
  if (days > 0) return [days === 1 ? tvText('practiceDay1', lang) : tvText('practiceDays', lang, { n: days }), min > 0 ? tvText('measuredMin', lang, { n: min }) : tvText('timeNotMeasured', lang)].join(' · ');
  return noPracticeText(r.lastPracticeDay, r.floorDay, lang);
}
export function noPracticeText(last: string | null, floor: string | null, lang: Lang): string {
  return last && (!floor || last >= floor) ? tvText('noPracticeSince', lang, { day: dayLabel(last, lang) }) : tvText('noPracticeSinceJoin', lang);
}

export type DayState = 'data' | 'none' | 'before';
/** The 14-day strip: a practice day, no data ("–"), or before the floor (no cell). */
export function stripCells(r: Pick<TvRow, 'practice' | 'floorDay'>, today: string, n = 14): { day: string; state: DayState }[] {
  const prac = new Set(r.practice.filter((x) => x.p).map((x) => x.d));
  return Array.from({ length: n }, (_, i) => {
    const day = addDaysISO(today, i - n + 1);
    return { day, state: r.floorDay && day < r.floorDay ? 'before' : prac.has(day) ? 'data' : 'none' };
  });
}

// ---------------------------------------------------------------- levels and the profile line

const COURSE_ORDER = COURSES.map((c) => c.id);
const courseShort = (c: string, lang: Lang) => COURSES.find((x) => x.id === c)?.short[lang] ?? c;

/** Phases 0–1: one course-level chip per course (PM `course_levels` v2 `.l`; "First steps" when `.l` is absent but an
 *  area exists; no chip otherwise). Any non-v2 value hides the chip — a retired mark is never shown. */
export function courseChips(cl: Record<string, unknown> | null | undefined, lang: Lang): { course: CourseId; level: number; text: string; tracks?: string[] }[] {
  const out: { course: CourseId; level: number; text: string; tracks?: string[] }[] = [];
  for (const c of COURSE_ORDER) {
    const v = cl?.[c];
    if (!v || typeof v !== 'object' || Array.isArray(v)) continue;
    const rec = v as { l?: unknown; a?: unknown };
    const a = rec.a;
    if (a != null && (typeof a !== 'object' || Array.isArray(a) || Object.values(a as object).some((x) => !x || typeof x !== 'object'))) continue;
    let level: number | null = null;
    if (rec.l !== undefined) {
      if (typeof rec.l !== 'number' || !Number.isInteger(rec.l) || rec.l < 0 || rec.l > 8) continue;
      level = rec.l;
    } else if (a && Object.keys(a as object).length) level = 0;
    if (level == null) continue;
    // SPEC-MULTI-TRACK §2.8: a student with two or more tracks — "Piano: Classical 5 · Jazz 3", in the student's order
    const tv = payloadTrackView(cl, c);
    if (tv && tv.tracks.length > 1) {
      out.push({ course: c, level, text: `${courseShort(c, lang)}: ${tv.tracks.map((x) => trackPairText(x, lang)).join(' · ')}`, tracks: tv.tracks.map((x) => x.track) });
      continue;
    }
    out.push({ course: c, level, text: `${courseShort(c, lang)} · ${levelLabel(level, lang)}` });
  }
  return out;
}

/** The small public-profile line (effort only, PM §4.4): any clause at 0 is dropped; every clause 0 → null. */
export function profileLine(p: { weekXp: number | null; league: number | null; streak: number | null }, lang: Lang, tiers: readonly string[]): string | null {
  const parts: string[] = [];
  if ((p.weekXp ?? 0) > 0) parts.push(tvText('weekXp', lang, { n: p.weekXp as number }));
  if ((p.league ?? 0) > 0 && tiers[(p.league as number) - 1]) parts.push(tvText('league', lang, { tier: tiers[(p.league as number) - 1] }));
  if ((p.streak ?? 0) > 0) parts.push(tvText('streak', lang, { n: p.streak as number }));
  return parts.length ? parts.join(' · ') : null;
}

// ---------------------------------------------------------------- the student page (teacher_student)

/** The keys `toneturn_teacher_student` returns (migration 20270110010000; tv-teacher-rpc-keys). */
export const TEACHER_STUDENT_KEYS = ['days', 'enrolment', 'levels', 'profile', 'sessions', 'snapshots', 'starts', 'submissions', 'tests'] as const;

export interface TsDay {
  day: string;
  practised: boolean;
  minutes: number;
  selfMinutes: number;
  unknownRows: number;
  kinds: Record<string, number>;
}
export interface TsSession {
  day: string;
  part: Part;
  kind: string;
  minutes: number;
  unknown: boolean;
  clean: number;
  lessons: string[];
}
export interface TsSubmission {
  assignment: string;
  day: string;
  part: Part | null;
  score: number | null;
  minutes: number | null;
  comment: string | null;
  mark: string | null;
}
export interface TeacherStudent {
  enrolment: { name: string; lessonDow: number | null; status: TvRow['status']; joinedAt: string | null; shareHistory: boolean; floorDay: string | null };
  profile: { weekXp: number | null; totalXp: number | null; streak: number | null; league: number | null };
  levels: Record<string, unknown>;
  days: TsDay[];
  sessions: TsSession[];
  tests: { day: string; course: string; complete: boolean }[];
  snapshots: { day: string; data: Record<string, unknown> }[];
  submissions: TsSubmission[];
}

export function teacherStudentFromRaw(r: Record<string, unknown>): TeacherStudent {
  const missing = TEACHER_STUDENT_KEYS.filter((k) => !(k in r));
  if (missing.length) throw new Error(`teacher_student: missing ${missing.join(', ')}`);
  const e = (r.enrolment ?? {}) as Record<string, unknown>;
  const p = (r.profile ?? {}) as Record<string, unknown>;
  const arr = <T>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
  const asPart = (v: unknown): Part | null => (v === 'morning' || v === 'afternoon' || v === 'evening' || v === 'night' ? v : null);
  return {
    enrolment: { name: String(e.name ?? ''), lessonDow: numOrNull(e.lesson_dow), status: e.status === 'paused' || e.status === 'left' ? e.status : 'active', joinedAt: isDay(e.joined_at) ? e.joined_at : null, shareHistory: !!e.share_history, floorDay: isDay(e.floor_day) ? e.floor_day : null },
    profile: { weekXp: numOrNull(p.week_xp), totalXp: numOrNull(p.total_xp), streak: numOrNull(p.streak), league: numOrNull(p.league) },
    levels: r.levels && typeof r.levels === 'object' ? (r.levels as Record<string, unknown>) : {},
    days: arr<Record<string, unknown>>(r.days).filter((d) => isDay(d.day)).map((d) => ({ day: d.day as string, practised: !!d.practised, minutes: num(d.minutes), selfMinutes: num(d.self_minutes), unknownRows: num(d.unknown_rows), kinds: (d.kinds && typeof d.kinds === 'object' ? d.kinds : {}) as Record<string, number> })),
    sessions: arr<Record<string, unknown>>(r.sessions).filter((s) => isDay(s.day)).map((s) => ({ day: s.day as string, part: asPart(s.part) ?? 'morning', kind: String(s.kind ?? 'other'), minutes: num(s.minutes), unknown: !!s.unknown, clean: num(s.clean), lessons: arr<string>(s.lessons).map(String) })),
    tests: arr<Record<string, unknown>>(r.tests).filter((t) => isDay(t.day)).map((t) => ({ day: t.day as string, course: String(t.course ?? ''), complete: !!t.complete })),
    snapshots: arr<Record<string, unknown>>(r.snapshots).filter((s) => isDay(s.day)).map((s) => ({ day: s.day as string, data: (s.data ?? {}) as Record<string, unknown> })),
    submissions: arr<Record<string, unknown>>(r.submissions).map((s) => ({ assignment: String(s.assignment ?? ''), day: isDay(s.day) ? (s.day as string) : '', part: asPart(s.part), score: numOrNull(s.score), minutes: numOrNull(s.minutes) || null, comment: (s.comment as string) ?? null, mark: (s.mark as string) ?? null })),
  };
}

// ---------------------------------------------------------------- Z1 (Week)

const kindName = (k: string, lang: Lang) => (k in TV_TEXT ? tvText(k as TvKey, lang) : k);

/** "5 practice days · 62 measured min · 3 of 4 assignments passed"; zero clauses dropped. */
export function z1Sentence(p: { days: number; minutes: number; unknown: boolean; self: number; passed: number; total: number; lastDay: string | null; floorDay: string | null }, lang: Lang): string {
  const parts: string[] = [];
  if (p.days > 0) {
    parts.push(p.days === 1 ? tvText('practiceDay1', lang) : tvText('practiceDays', lang, { n: p.days }));
    parts.push(p.minutes >= 1 ? tvText('measuredMin', lang, { n: Math.round(p.minutes) }) : tvText('timeNotMeasured', lang));
  } else parts.push(noPracticeText(p.lastDay, p.floorDay, lang));
  if (p.self >= 1) parts.push(tvText('selfReported', lang, { n: Math.round(p.self) }));
  if (p.total > 0) {
    const openN = p.total - p.passed;
    if (p.passed > 0) parts.push(tvText('passedOf', lang, { a: p.passed, b: p.total }));
    else parts.push(openN === 1 ? tvText('open1', lang) : tvText('open', lang, { n: openN }));
  }
  return parts.join(' · ');
}

/** Phases 0–1 "What moved": "Moved up: Keys → Level 2" when `course_levels[c].u` falls in the window, else "3 items
 *  closed"; null when nothing moved. */
export function movedLine(levels: Record<string, unknown> | null, closed: number, w: Pick<TvWindow, 'from' | 'to'>, lang: Lang): string | null {
  const ups: string[] = [];
  for (const c of COURSE_ORDER) {
    const v = levels?.[c] as { l?: unknown; u?: unknown } | undefined;
    if (!v || typeof v !== 'object' || typeof v.l !== 'number' || !isDay(typeof v.u === 'string' ? v.u.slice(0, 10) : null)) continue;
    const u = (v.u as string).slice(0, 10);
    if (u >= w.from && u <= w.to) ups.push(`${courseShort(c, lang)} → ${levelLabel(v.l, lang)}`);
  }
  if (ups.length) return tvText('movedUp', lang, { list: ups.join(' · ') });
  if (closed > 0) return closed === 1 ? tvText('itemClosed1', lang) : tvText('itemsClosed', lang, { n: closed });
  return null;
}

/** Before DA: "Mostly Technique (78 %)" when one kind holds ≥ 70 % of the window's measured minutes. */
export function balanceLine(days: Pick<TsDay, 'day' | 'kinds'>[], w: Pick<TvWindow, 'from' | 'to'>, lang: Lang): string | null {
  const by: Record<string, number> = {};
  for (const d of days) if (d.day >= w.from && d.day <= w.to) for (const [k, m] of Object.entries(d.kinds)) by[k] = (by[k] ?? 0) + (Number(m) || 0);
  const total = Object.values(by).reduce((a, b) => a + b, 0);
  if (total < 1) return null;
  const [k, m] = Object.entries(by).sort((a, b) => b[1] - a[1])[0];
  const pct = Math.round((m / total) * 100);
  return pct >= 70 ? tvText('mostly', lang, { kind: kindName(k, lang), pct }) : null;
}

/** The closed items added inside the window, from the stored day rows (Σ status.*.closed, latest minus window start). */
export function closedInWindow(snaps: { day: string; data: Record<string, unknown> }[], w: Pick<TvWindow, 'from' | 'to'>): number {
  const closedOf = (d: Record<string, unknown>) =>
    Object.values((d.status ?? {}) as Record<string, Record<string, number>>).reduce((a, s) => a + (s && typeof s.closed === 'number' ? s.closed : 0), 0);
  const inW = snaps.filter((s) => s.day <= w.to).sort((a, b) => a.day.localeCompare(b.day));
  const last = inW[inW.length - 1];
  if (!last || last.day < w.from) return 0;
  const before = inW.filter((s) => s.day < w.from).pop();
  return Math.max(0, closedOf(last.data) - (before ? closedOf(before.data) : closedOf(inW.find((s) => s.day >= w.from)!.data)));
}

// One screen per zoom (§3.2): a phone at 390 × 844, Hebrew at text size 1.3 (A++). A line-budget model of the layout:
// 20.8 px type, ≈ 34 characters a line in the 358 px column, 29 px a line; the fixed chrome (app bar, the 3-line
// header, the zoom control, the tab bar) takes 318 px, leaving 526 px ≈ 18 lines for the zoom's content.
export const ONE_SCREEN = { width: 390, height: 844, scale: 1.3, charsPerLine: 34, linePx: 29, chromePx: 318 } as const;
export const contentLines = (s: typeof ONE_SCREEN = ONE_SCREEN) => Math.floor((s.height - s.chromePx) / s.linePx);
const linesOf = (text: string, cap: number, s: typeof ONE_SCREEN = ONE_SCREEN) => Math.min(cap, Math.max(1, Math.ceil(text.length / s.charsPerLine)));

export type Z1BlockId = 'sentence' | 'assignments' | 'moved' | 'balance' | 'lastLesson' | 'action';
export interface Z1Block {
  id: Z1BlockId;
  lines: number;
}
/** Z1's blocks with their caps (sentence 2 lines, assignments 2 rows of 2 lines + "+n more", one-line blocks
 *  ellipsize); if the zoom still overflows, Balance drops first, then Last lesson. */
export function z1Layout(p: { sentence: string; assignments: number; moved: string | null; balance: string | null; lastLesson: string | null }, budget = contentLines()): Z1Block[] {
  const blocks: Z1Block[] = [{ id: 'sentence', lines: linesOf(p.sentence, 2) }];
  if (p.assignments > 0) blocks.push({ id: 'assignments', lines: Math.min(2, p.assignments) * 2 + (p.assignments > 2 ? 1 : 0) });
  if (p.moved) blocks.push({ id: 'moved', lines: 1 });
  if (p.balance) blocks.push({ id: 'balance', lines: 1 });
  if (p.lastLesson) blocks.push({ id: 'lastLesson', lines: 1 });
  blocks.push({ id: 'action', lines: 2 });
  const total = () => blocks.reduce((a, b) => a + b.lines, 0) + (blocks.length - 1) * 0.5;
  for (const drop of ['balance', 'lastLesson'] as const) {
    if (total() <= budget) break;
    const i = blocks.findIndex((b) => b.id === drop);
    if (i >= 0) blocks.splice(i, 1);
  }
  return blocks;
}
export const z1Lines = (b: Z1Block[]) => b.reduce((a, x) => a + x.lines, 0) + (b.length - 1) * 0.5;

/** Z2: 12 weeks × 7 days of 22 px cells (7 rows ≈ 6 lines), the legend (1–2 lines) and the rhythm line (2 lines).
 *  The day sheet opens in its own scroll frame, so it never adds to the page. */
export function z2Lines(rhythm: string, legendChars: number): number {
  return 6 + linesOf(' '.repeat(legendChars), 2) + linesOf(rhythm, 2) + 1;
}

// ---------------------------------------------------------------- Z2 (Calendar)

export interface HeatCell {
  day: string;
  state: DayState;
  lesson: boolean;
  minutes: number;
}
/** 12 weeks × 7 days, ending with the week holding today (weeks start on `weekStart`, 0 = Sunday). */
export function heatmap(days: Pick<TsDay, 'day' | 'practised' | 'minutes'>[], today: string, floor: string | null, lessonDow: number | null, weekStart = 0): HeatCell[][] {
  const by = new Map(days.map((d) => [d.day, d]));
  const end = addDaysISO(today, (weekStart + 6 - dowOfISO(today) + 7) % 7);
  const start = addDaysISO(end, -83);
  return Array.from({ length: 12 }, (_, w) =>
    Array.from({ length: 7 }, (_, i) => {
      const day = addDaysISO(start, w * 7 + i);
      const d = by.get(day);
      const state: DayState = (floor && day < floor) || day > today ? 'before' : d?.practised ? 'data' : 'none';
      return { day, state, lesson: lessonDow != null && dowOfISO(day) === lessonDow, minutes: d?.minutes ?? 0 };
    }),
  );
}

export const DAY_SESSION_CAP = 4;
/** The day sheet: sessions (at most 4, then "+n more"), level-test events, other measured practice (device minutes in
 *  kinds without a result session) and self-reported minutes, shown apart. */
export function daySheet(t: Pick<TeacherStudent, 'days' | 'sessions' | 'tests'>, day: string, cap = DAY_SESSION_CAP) {
  const all = t.sessions.filter((s) => s.day === day);
  const d = t.days.find((x) => x.day === day);
  const sessMin = all.reduce((a, s) => a + s.minutes, 0);
  const other = Math.round(Math.max(0, (d?.minutes ?? 0) - sessMin));
  return { sessions: all.slice(0, cap), more: Math.max(0, all.length - cap), tests: t.tests.filter((x) => x.day === day), other, self: Math.round(d?.selfMinutes ?? 0) };
}

/** "Practised on 9 of the last 14 days · longest gap 2 days · most practice the day before the lesson". */
export function rhythmLine(days: Pick<TsDay, 'day' | 'practised' | 'minutes'>[], today: string, floor: string | null, lessonDow: number | null, lang: Lang, last: string | null = null): string {
  const from = floor && floor > addDaysISO(today, -13) ? floor : addDaysISO(today, -13);
  const span = daysBetween(from, today) + 1;
  const prac = new Set(days.filter((d) => d.practised && d.day >= from && d.day <= today).map((d) => d.day));
  if (!prac.size) return noPracticeText(last ?? [...days].filter((d) => d.practised).map((d) => d.day).sort().pop() ?? null, floor, lang);
  const parts = [tvText('rhythm', lang, { a: prac.size, b: span })];
  // the longest run of days without practice between two practice days
  let gap = 0;
  let run = 0;
  let seen = false;
  for (let i = 0; i < span; i++) {
    const day = addDaysISO(from, i);
    if (prac.has(day)) {
      if (seen) gap = Math.max(gap, run);
      seen = true;
      run = 0;
    } else run++;
  }
  if (gap >= 1) parts.push(gap === 1 ? tvText('gap1', lang) : tvText('gap', lang, { n: gap }));
  if (lessonDow != null && beforeLessonPeak(days, today, lessonDow)) parts.push(tvText('beforeLesson', lang));
  return parts.join(' · ');
}
/** The day before the lesson holds the most minutes of its lesson cycle in ≥ 50 % of ≥ 2 complete cycles (12 weeks). */
export function beforeLessonPeak(days: Pick<TsDay, 'day' | 'minutes'>[], today: string, lessonDow: number): boolean {
  const by = new Map(days.map((d) => [d.day, d.minutes]));
  let lesson = addDaysISO(today, -((dowOfISO(today) - lessonDow + 7) % 7 || 7));
  let cycles = 0;
  let peaks = 0;
  for (let k = 0; k < 12; k++, lesson = addDaysISO(lesson, -7)) {
    const mins = Array.from({ length: 7 }, (_, i) => by.get(addDaysISO(lesson, i - 7)) ?? 0);
    const total = mins.reduce((a, b) => a + b, 0);
    if (!total) continue;
    cycles++;
    if (mins[6] >= Math.max(...mins)) peaks++;
  }
  return cycles >= 2 && peaks / cycles >= 0.5;
}

// ---------------------------------------------------------------- sessions (§4.2; the server's rule, mirrored)

export interface SessionRow {
  completedAt: number;
  durationMs?: number | null;
  kind: string;
  lessonId: string;
  clean: number;
}
export const SESSION_GAP_MS = 45 * 60_000;
/** Rows of one kind on one local day, each starting ≤ 45 min after the previous one ended; `test`, `games`, `reward`
 *  and `self` rows form none. A row starts at completedAt − duration (durations < 5 s are unknown). */
export function groupSessions(rows: SessionRow[], dayOf: (ms: number) => string, partOf: (ms: number) => Part): TsSession[] {
  const use = rows.filter((r) => !['test', 'games', 'reward', 'self'].includes(r.kind));
  const ms = (r: SessionRow) => (r.durationMs != null && r.durationMs >= 5000 ? Math.min(r.durationMs, 3 * 3600_000) : null);
  const startOf = (r: SessionRow) => r.completedAt - (ms(r) ?? 0);
  const groups = new Map<string, SessionRow[]>();
  for (const r of [...use].sort((a, b) => startOf(a) - startOf(b) || a.completedAt - b.completedAt)) {
    const key = `${dayOf(r.completedAt)}|${r.kind}`;
    (groups.get(key) ?? groups.set(key, []).get(key)!).push(r);
  }
  const out: (TsSession & { st: number })[] = [];
  for (const [key, list] of groups) {
    const [day, kind] = key.split('|');
    let cur: SessionRow[] = [];
    const flush = () => {
      if (!cur.length) return;
      const st = startOf(cur[0]);
      out.push({ st, day, kind, part: partOf(st), minutes: Math.round((cur.reduce((a, r) => a + (ms(r) ?? 0), 0) / 60000) * 10) / 10, unknown: cur.some((r) => ms(r) == null), clean: cur.reduce((a, r) => a + r.clean, 0), lessons: [...new Set(cur.map((r) => r.lessonId))] });
      cur = [];
    };
    let prevEnd = -Infinity;
    for (const r of list) {
      if (cur.length && startOf(r) > prevEnd + SESSION_GAP_MS) flush();
      cur.push(r);
      prevEnd = r.completedAt;
    }
    flush();
  }
  return out.sort((a, b) => a.day.localeCompare(b.day) || a.st - b.st).map(({ st: _s, ...x }) => x);
}

// ---------------------------------------------------------------- routes (§3: restore after Back or a reload)

export type TvRoute = { v: 'today' } | { v: 'student'; id: string } | { v: 'review' } | { v: 'settings'; id: string };
/** The address prefix of the teacher view inside the current screen: Community › Class, or the Classes screen. */
export const tvBase = (hash: string): string => (/^#?\/?friends(\/|$)/.test(hash) ? 'friends/class' : 'classes');
export function tvRouteOf(hash: string): TvRoute {
  const h = hash.replace(/^#?\/?/, '');
  const m = /^(?:friends\/class|classes)\/(today|review|student|settings)(?:\/([\w-]{1,64}))?\/?$/.exec(h);
  if (!m) return { v: 'today' };
  if (m[1] === 'student') return m[2] ? { v: 'student', id: m[2] } : { v: 'today' };
  if (m[1] === 'settings') return m[2] ? { v: 'settings', id: m[2] } : { v: 'today' };
  return { v: m[1] as 'today' | 'review' };
}
export function tvHash(base: string, r: TvRoute): string {
  return `#/${base}/${r.v}${r.v === 'student' || r.v === 'settings' ? `/${r.id}` : ''}`;
}
