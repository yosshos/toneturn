// Progress tab (docs/SPEC-STATS.md §3): Overview · Over time · Skills · Activity · Badges (SPEC-BADGES §5).
// Every number follows the shared time frame (Trends.tsx). Data-viz rules as in Trends: one axis, level
// bands, tooltips, a table view, ▲/▼ never colour alone; time axes left → right in both languages,
// numbers in LTR islands.

import { useCourse } from './courseContext';
import type { CourseId } from '../engine/courses';
import { COURSE_SECTIONS } from '../engine/courseSections';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { readLog } from '../engine/badgeEngine';
import { badgeName } from '../engine/badgeText';
import { shelfEntries } from './BadgeShelfBits';
import {
  activityCalendar,
  DAY_PARTS,
  dayPartOf,
  dueMonthReview,
  frameRange,
  frameTotals,
  historyRows,
  monthReview,
  trickyPairs,
  type DayPart,
  type FrameTotals,
  type MonthReview,
  type SessionKind,
  type StatsDays,
} from '../engine/stats';
import type { Strings } from '../i18n/strings';
import { localDay, practiceDays, type LessonResult, type Progress } from '../storage/progress';
import { fmtDay, FrameChips, useStatsFrame } from './Trends';
import { useLedger } from './useLedger';
import { msByDay, withLedgerMs } from '../engine/practiceTime';
import { Icon } from './icons';
import { ProgressOverTime } from './ProgressOverTime';
import { EAR_AREAS } from '../engine/snapshot';
import { kindLabel, sectionAxisName } from './labels';
import { intlTag } from '../i18n/translate';
import { AreaProgressCard, CourseLevelCard, useWeekMinutes } from './AreaProgress';
import { progressStores, useCourseView } from './courseProgress';
import { courseOf } from '../engine/courses';
import type { LevelUp } from '../engine/progressModel';
import { lw } from '../engine/levelLabel';
import { AxisName, axisNameText } from './AxisName';
import { LevelText } from './LevelText';

/** PM §6.21: a month's level-ups — per area the highest level reached that month, and at most one course line. */
export function monthLevelUps(records: readonly LevelUp[], month: string): LevelUp[] {
  const inMonth = records.filter((r) => r.day.startsWith(month));
  const best = new Map<string, LevelUp>();
  for (const r of inMonth) {
    const k = `${r.course}:${r.area}`;
    const cur = best.get(k);
    if (!cur || r.to > cur.to) best.set(k, r);
  }
  return [...best.values()].filter((r) => r.area !== '*' || r.to >= 1).sort((a, b) => (a.area === '*' ? 1 : 0) - (b.area === '*' ? 1 : 0) || b.to - a.to);
}
import { maxByDay, resultMinutesByDay, resultMsByDay } from '../engine/resultMinutes';
import { isXpOnly } from '../engine/xpOnly';
import { resultKind } from '../engine/resultKind';
import { courseStatsDays, emptyKind, ledgerMsOfCourse, readScope, rowsOfScope, sessionsOfScope, writeScope, type ActivityRow, type ActivityScope } from '../engine/activityByCourse';

/** AUDIT-5 #1: the stats days with the practice clock's measured time (lessons, technique, games, songs …). 2026-12-05:
 *  per day the larger of this device's clock and the synced results' durations (as Overview's week), so practice on
 *  another device is never "not measured yet" here. */
function usePracticeDays(days: StatsDays | undefined, history: readonly LessonResult[]): StatsDays | undefined {
  const l = useLedger();
  return useMemo(() => withLedgerMs(days, maxByDay(msByDay(l), resultMsByDay(history, dayOfIso)), () => ({ items: 0, correct: 0, ms: 0, xp: 0, sessions: 0, byArea: {} })), [days, l, history]);
}

type L = { en: string; he: string };
type Lang = 'he' | 'en';
const fill = (s: string, v: Record<string, string | number>) => Object.entries(v).reduce((a, [k, x]) => a.replaceAll(`{${k}}`, String(x)), s);
export function fmtDuration(ms: number, lang: Lang) {
  if (ms < 60000) return lang === 'he' ? `${Math.round(ms / 1000)} שנ׳` : `${Math.round(ms / 1000)} s`;
  const m = Math.round(ms / 60000);
  if (m < 60) return lang === 'he' ? `${m} דק׳` : `${m} min`;
  const h = Math.floor(m / 60);
  return lang === 'he' ? `${h} ש׳ ${m % 60} דק׳` : `${h} h ${m % 60} min`;
}
const N = ({ children }: { children: ReactNode }) => <bdi dir="ltr">{children}</bdi>;
/** The one empty-value pattern (UI review 0.145.12): a muted "Not yet" instead of a big dash. */
export const NotYet = ({ t }: { t: Pick<Strings, 'notYet'> }) => <span className="not-yet">{t.notYet}</span>;
/**
 * A duration isolated in its own direction, as the practice diary shows it: Hebrew "1 ש׳ 5 דק׳" reads right to left
 * (wrapped as LTR text it showed reversed, "דק׳ 5 ש׳ 1"); English stays left to right.
 */
export const Dur = ({ ms, lang }: { ms: number; lang: Lang }) => <bdi data-dur="1">{fmtDuration(ms, lang)}</bdi>;

// ======================================================================= strings

export const SX = {
  tabs: { overview: { en: 'Overview', he: 'סקירה' }, time: { en: 'Over time', he: 'לאורך זמן' }, skills: { en: 'Skills', he: 'מיומנויות' }, activity: { en: 'Activity', he: 'פעילות' }, badges: { en: 'Badges', he: 'תגים' } } as Record<ProgressTab, L>,
  progress: { en: 'Progress', he: 'התקדמות' },
  historyTitle: { en: 'Session history', he: 'היסטוריית אימונים' },
  whenBest: { en: 'When you practice', he: 'מתי אתם מתרגלים' },
  items: { en: 'Answers', he: 'תשובות' },
  time: { en: 'Practice time', he: 'זמן תרגול' },
  xp: { en: 'XP', he: 'XP' },
  days: { en: 'Days', he: 'ימים' },
  unmeasured: { en: 'not measured yet', he: 'עוד לא נמדד' },
  noData: { en: 'Not enough data yet.', he: 'עדיין אין מספיק נתונים.' },
  calendar: { en: 'Activity', he: 'פעילות' },
  calSummary: { en: '{n} practice days in the last year', he: '{n} ימי תרגול בשנה האחרונה' },
  calSummary1: { en: '1 practice day in the last year', he: 'יום תרגול אחד בשנה האחרונה' },
  less: { en: 'less', he: 'פחות' },
  more: { en: 'more', he: 'יותר' },
  daysN: { en: '{n} days', he: '{n} ימים' },
  // when you practise (PM §6.19: minutes only)
  byTime: { en: 'By time of day', he: 'לפי שעה ביום' },
  byWeekday: { en: 'By day of the week', he: 'לפי יום בשבוע' },
  mostOn: { en: 'You practice most {d}.', he: 'אתם מתרגלים הכי הרבה {d}.' },
  minUnit: { en: 'minutes', he: 'דקות' },
  tricky: { en: 'Tricky pairs', he: 'זוגות מבלבלים' },
  trickyLine: { en: '{a} heard as {g} — {n}×', he: '{a} נשמע כמו {g} — {n}×' },
  dayParts: { morning: { en: 'in the morning', he: 'בבוקר' }, afternoon: { en: 'in the afternoon', he: 'אחר הצהריים' }, evening: { en: 'in the evening', he: 'בערב' }, night: { en: 'at night', he: 'בלילה' } } as Record<DayPart, L>,
  dayPartsShort: { morning: { en: 'Morning', he: 'בוקר' }, afternoon: { en: 'Afternoon', he: 'צהריים' }, evening: { en: 'Evening', he: 'ערב' }, night: { en: 'Night', he: 'לילה' } } as Record<DayPart, L>,
  onDay: { en: 'on {d}', he: 'ביום {d}' },
  // history
  allKinds: { en: 'All kinds', he: 'כל הסוגים' },
  kinds: { lesson: { en: 'Lessons', he: 'שיעורים' }, placement: { en: 'Find my level', he: 'מציאת רמה' }, puzzle: { en: 'Weekly puzzle', he: 'חידה שבועית' }, game: { en: 'Games', he: 'משחקים' }, vocal: { en: 'Vocal', he: 'קול' } } as Record<SessionKind, L>,
  dayRow: { en: '{s} sessions · {n} answers', he: '{s} אימונים · {n} תשובות' },
  daySessions: { en: '{s} sessions', he: '{s} אימונים' },
  empty: { en: 'Nothing in this time frame.', he: 'אין כלום בטווח הזה.' },
  kind: { en: 'Kind', he: 'סוג' },
  // month
  month: { en: 'Month in review', he: 'סיכום החודש' },
  monthOpen: { en: 'Your month in review is ready', he: 'סיכום החודש שלכם מוכן' },
  mMinutes: { en: 'Minutes', he: 'דקות' },
  mAvg: { en: 'Average session', he: 'אימון ממוצע' },
  mLongest: { en: 'Longest session', he: 'האימון הארוך' },
  mVsLast: { en: 'vs last month', he: 'לעומת החודש שעבר' },
  newAwards: { en: 'Badges this month', he: 'תגים החודש' },
  close: { en: 'Close', he: 'סגירה' },
  share: { en: 'Share', he: 'שיתוף' },
  // owner Q32 (2026-12-05): Activity shows the active course; a small switch shows every course
  scopeAll: { en: 'All courses', he: 'כל הקורסים' },
  emptyCourse: { en: 'Nothing in this course yet in this time frame.', he: 'עדיין אין כלום בקורס הזה בטווח הזה.' },
  emptyCourseMonth: { en: 'Nothing in this course yet this month.', he: 'עדיין אין כלום בקורס הזה החודש.' },
};

// ======================================================================= shared helpers

const today = () => localDay(new Date());
const P = (p: Progress) => p;

// ======================================================================= course scope (owner Q32, 2026-12-05)

const scopeListeners = new Set<() => void>();
/** The Activity / month-in-review scope: the active course (default) or every course; kept per device. */
export function useActivityScope(): [ActivityScope, (s: ActivityScope) => void] {
  const s = useSyncExternalStore(
    (cb) => {
      scopeListeners.add(cb);
      return () => void scopeListeners.delete(cb);
    },
    readScope,
    readScope,
  );
  const set = (x: ActivityScope) => {
    writeScope(x);
    scopeListeners.forEach((f) => f());
  };
  return [s, set];
}

/** The days, rows and practice sessions the scope shows (the shared daily goal, streak and league never read this). */
function useScopedActivity(progress: Progress) {
  const { active: course } = useCourse();
  const [scope] = useActivityScope();
  const ledger = useLedger();
  const history = useMemo(() => progress.history ?? [], [progress.history]);
  const all = usePracticeDays(progress.statsDays, history);
  const courseDays = useMemo(() => courseStatsDays(history as ActivityRow[], ledger, course, dayOfIso), [history, ledger, course]);
  const rows = useMemo(() => rowsOfScope(history, course, scope), [history, course, scope]);
  return { scope, course, ledger, all, courseDays, rows, days: scope === 'all' ? all : courseDays, sessions: sessionsOfScope(progress.sessions, course, scope) };
}

/** A small switch (minimal app chrome, not a big button): the course's name, then "All courses" on / off. */
export function ScopeSwitch({ lang }: { lang: Lang }) {
  const { active } = useCourse();
  const [scope, setScope] = useActivityScope();
  const on = scope === 'all';
  return (
    <div className="ps-scope" data-scope={scope}>
      <small className={on ? 'off' : ''}>{courseOf(active).short[lang]}</small>
      <button type="button" role="switch" aria-checked={on} className="ps-scope-sw" onClick={() => setScope(on ? 'course' : 'all')}>
        <span className="ps-scope-track" aria-hidden="true">
          <i />
        </span>
        <span>{SX.scopeAll[lang]}</span>
      </button>
    </div>
  );
}
function weekdayName(w: number, lang: Lang) {
  // 2026-11-01 is a Sunday.
  return new Date(2026, 10, 1 + w).toLocaleDateString(intlTag(lang), { weekday: 'long' });
}

// ======================================================================= ProgressTabs

/** Four tabs (owner 2026-11-07: six overlapping tabs, cut labels, the same data twice). */
export type ProgressTab = 'overview' | 'time' | 'skills' | 'activity' | 'badges';
const TABS: ProgressTab[] = ['overview', 'time', 'skills', 'activity', 'badges'];
/** Old tab names (links, stored state) → their new home. */
const OLD_TAB: Record<string, ProgressTab> = { map: 'skills', stats: 'overview', insights: 'activity', history: 'activity', awards: 'badges' };
export const toTab = (x: string | null | undefined): ProgressTab | null => (x ? (TABS.includes(x as ProgressTab) ? (x as ProgressTab) : (OLD_TAB[x] ?? null)) : null);
const TAB_KEY = 'toneturn.progressTab';

export interface ProgressTabsProps {
  t: Strings;
  lang: Lang;
  progress: Progress;
  /** The Skill Map (radar, areas → skills) — shown under "Skills". */
  map?: ReactNode;
  /** Above the overall card on Overview: the area tiles, the month's challenge, the ear's chord. */
  overview?: ReactNode;
  /** The rows at the end of Overview (insights, diary, logging away from the app, recordings): one list, one icon column. */
  links?: ReactNode;
  /** SPEC-BADGES §5: the badge shelf, mounted by the app. */
  badges?: ReactNode;
  /** IA 2026-12-07: "Level N ready" and its promotion round's entry, where the course has one (under the areas). */
  promotion?: ReactNode;
  /** IA 2026-12-07: What's next — the path's order, now on Progress (WhatsNext.tsx). */
  next?: ReactNode;
  children?: ReactNode;
  /** Overall levels of the league group / friends this week (percentile, S13; hidden under 5). */
  leagueLevels?: number[];
  friendLevels?: number[];
  /** Tap a kept session → its recap. */
  onOpenSession?: (sessionId: string) => void;
  /** Start on a tab (e.g. from a "what's new" link). */
  initial?: ProgressTab | string;
}

/** The over-time charts' names (PM §8.6, G2-i): a course section or an Ear area reads as its v7 area's English name
 *  (the same in every locale; no Hebrew area names), a kind of practice (minutes) through `kindLabel`. */
const KIND_NAME: Record<string, L> = { technique: { en: 'Drills', he: 'תרגילים' }, improv: { en: 'Improvising', he: 'אלתורים' }, repertoire: { en: 'Pieces and tunes', he: 'יצירות ושירים' }, ear: { en: 'Ear and theory', he: 'שמיעה ותיאוריה' }, games: { en: 'Games', he: 'משחקים' }, other: { en: 'Other', he: 'אחר' }, lick: { en: 'Licks', he: 'ליקים' } };
export function areaLabel(area: string, lang: Lang): string {
  if (KIND_NAME[area]) return kindLabel(KIND_NAME[area].en, KIND_NAME[area].he, lang);
  const [course, id] = area.split(':');
  const ax = course ? sectionAxisName(course as CourseId, id ?? '') : null;
  if (ax) return ax;
  const ear = EAR_AREAS.find((x) => x.id === area);
  if (ear) return ear.name.en;
  const sec = (COURSE_SECTIONS as Record<string, { id: string; name: L }[] | undefined>)[course]?.find((x) => x.id === id);
  return sec ? sec.name.en : area;
}

export function ProgressTabs(props: ProgressTabsProps) {
  const { lang } = props;
  const courseId = useCourse()?.active;
  const resMin = useMemo(() => resultMinutesByDay(props.progress.history ?? [], (iso) => localDay(new Date(iso))), [props.progress.history]);
  const [tab, setTabState] = useState<ProgressTab>(() => {
    const i = toTab(props.initial as string | undefined);
    if (i) return i;
    try {
      return toTab(sessionStorage.getItem(TAB_KEY)) ?? 'overview';
    } catch {
      return 'overview';
    }
  });
  const setTab = (x: ProgressTab) => {
    setTabState(x);
    try {
      sessionStorage.setItem(TAB_KEY, x);
    } catch {
      /* ignore */
    }
  };
  return (
    <div className="progress-tabs">
      <div className="ps-seg" role="tablist" aria-label={SX.progress[lang]}>
        {TABS.map((x) => (
          <button key={x} role="tab" id={`ps-tab-${x}`} aria-selected={tab === x} aria-controls={`ps-panel-${x}`} className={tab === x ? 'on' : ''} onClick={() => setTab(x)}>
            {SX.tabs[x][lang]}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`ps-panel-${tab}`} aria-labelledby={`ps-tab-${tab}`} className="ps-panel">
        {tab === 'overview' && <OverviewView {...props} />}
        {tab === 'time' && <ProgressOverTime lang={lang} areaName={(a) => areaLabel(a, lang)} course={courseId} resultMinutes={resMin} />}
        {tab === 'skills' && (props.map ?? props.children)}
        {tab === 'activity' && <ActivityView {...props} />}
        {tab === 'badges' && props.badges}
      </div>
    </div>
  );
}

// ======================================================================= Stats

function Tile({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="ps-tile">
      <small>{label}</small>
      <b>{value}</b>
      {sub && <small className="ps-sub">{sub}</small>}
    </div>
  );
}

export function TotalsTiles({ tot, lang }: { tot: FrameTotals; lang: Lang }) {
  return (
    <div className="ps-tiles">
      {/* 2026-11-29: practice time first; answers, accuracy and speed only when there were answers (an instrument
          player's takes are not answers — three dashes read as nothing done) */}
      <Tile label={SX.time[lang]} value={tot.hasTime && tot.ms > 0 ? <Dur ms={tot.ms} lang={lang} /> : <span className="not-yet">{SX.unmeasured[lang]}</span>} />
      {/* PM §8.13 / G3-z: no discouraging zero — a count shows from its first unit */}
      {tot.days > 0 && <Tile label={SX.days[lang]} value={<N>{tot.days}</N>} />}
      {tot.xp > 0 && <Tile label={SX.xp[lang]} value={<N>{tot.xp}</N>} />}
      {tot.items > 0 && <Tile label={SX.items[lang]} value={<N>{tot.items}</N>} />}
    </div>
  );
}

/** Overview (2026-11-29 redesign, owner: "ugly and unprofessional"; "show progress per area"): the course level and the
 *  week's measured time on top, then progress by area (rank + the way to the next), then the week's minutes per day. */
function OverviewV2({ lang, progress, promotion, next, rest }: { lang: 'he' | 'en'; progress: Progress; promotion?: ReactNode; next?: ReactNode; rest?: ReactNode }) {
  const he = lang === 'he';
  // 0.64 (owner): Progress is the active course's — its level, its radar.
  const { active: course } = useCourse();
  const view = useCourseView(course, progress);
  const ledger = useLedger();
  const wk = useWeekMinutes(ledger, progress.history ?? [], dayOfIso, lang);
  const maxMs = Math.max(1, ...wk.days.map((d) => d.ms));
  // IA 2026-12-07 (owner): Progress = the level per area (with "Level N ready" and its promotion round), what's next
  // (the path's order), then the week, the diary and the stats — quiet group labels between them (studio-chrome.css).
  return (
    <>
      <div className="c2-gt">{he ? 'הרמה' : 'Level'}</div>
      <CourseLevelCard
        view={view}
        lang={lang}
        week={
          wk.total >= 60_000 ? (
            <small className="ov-time" data-week-ms={wk.total}>
              <Dur ms={wk.total} lang={lang} /> {he ? 'השבוע' : 'this week'}
            </small>
          ) : undefined
        }
      />
      <AreaProgressCard view={view} lang={lang} />
      {promotion}
      {next}
      <div className="c2-gt">{he ? 'יומן וסטטיסטיקה' : 'Diary and stats'}</div>
      {/* the week's measured minutes per day (not XP: one bonus-heavy day drew one huge bar); an empty week is one line */}
      <section className={`ov-card ov-week ${wk.total >= 60_000 ? '' : 'empty'}`} aria-label={he ? 'השבוע' : 'This week'} data-week-days={wk.active}>
        <div className="ov-head">
          <h2 className="ap-title">{he ? 'השבוע' : 'This week'}</h2>
          {wk.total >= 60_000 ? (
            <small>
              <Dur ms={wk.total} lang={lang} /> · {he ? `${wk.active} ימי אימון` : `${wk.active} practice ${wk.active === 1 ? 'day' : 'days'}`}
            </small>
          ) : (
            <span className="not-yet">{he ? 'האימון הבא יופיע כאן' : 'Your next practice shows here'}</span>
          )}
        </div>
        {wk.total >= 60_000 && (
          <div className="ov-bars" dir="ltr" role="img" aria-label={wk.days.map((d) => `${d.label} ${Math.round(d.ms / 60000)}`).join(', ')}>
            {wk.days.map((d) => (
              <span key={d.key} className="ov-col">
                <em>{d.ms >= 60_000 ? Math.round(d.ms / 60000) : ''}</em>
                <i style={{ height: `${d.ms >= 60_000 ? Math.max(8, (d.ms / maxMs) * 100) : 4}%` }} className={d.ms >= 60_000 ? '' : 'zero'} />
                <small>{d.label}</small>
              </span>
            ))}
          </div>
        )}
        {wk.total >= 60_000 && <p className="ov-unit">{he ? 'דקות אימון בכל יום' : 'Minutes of practice each day'}</p>}
      </section>
      {rest}
    </>
  );
}
const dayOfIso = (iso: string) => localDay(new Date(iso));

export function OverviewView(props: ProgressTabsProps) {
  const { lang, progress } = props;
  // PM §6.1: the course level, the areas, effort. The Ear rating card and the personal-records card are gone (§6.1,
  // §6.20: the only records surface is the Badges tab's strip).
  return (
    <div className="ps-view c2-progress">
      <OverviewV2
        lang={lang}
        progress={progress}
        promotion={props.promotion}
        next={props.next}
        rest={
          <>
            {props.links && <nav className="pv-links" aria-label={lang === 'he' ? 'עוד' : 'More'}>{props.links}</nav>}
            {props.overview}
          </>
        }
      />
    </div>
  );
}

/** A collapsible section on Activity (closed by default except the first): no long scroll. */
function Fold({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) {
  return (
    <details className="set-card ps-fold" open={open}>
      <summary>
        <h2>{title}</h2>
      </summary>
      {children}
    </details>
  );
}

/** Activity (PM §6.19): effort only, over a chosen time frame — totals (minutes, days, XP), the calendar, when you
 *  practice (minutes), tricky answers, and the session history — each section folded. */
export function ActivityView(props: ProgressTabsProps) {
  const { lang, progress } = props;
  const [frame] = useStatsFrame();
  const day = today();
  const sc = useScopedActivity(progress);
  const tot = useMemo(() => frameTotals(sc.days, frame, day), [sc.days, frame, day]);
  // never "0 min" after real practice: an empty course (others not) reads as one friendly line
  const empty = sc.scope === 'course' ? emptyKind(sc.courseDays, sc.all, frameRange(frame, day)) : null;
  return (
    <div className="ps-view">
      <FrameChips lang={lang} />
      <ScopeSwitch lang={lang} />
      <section className="set-card" data-activity-empty={empty ?? undefined}>
        {empty === 'course' ? <p className="field-hint ps-empty-course">{SX.emptyCourse[lang]}</p> : <TotalsTiles tot={tot} lang={lang} />}
      </section>
      <ActivityCalendar progress={progress} lang={lang} />
      <InsightsView {...props} folded />
      <Fold title={SX.historyTitle[lang]}>
        <HistoryView {...props} folded />
      </Fold>
    </div>
  );
}

// ---------------------------------------------------------------- activity calendar (S19)

export function ActivityCalendar({ progress, lang }: { progress: Progress; lang: Lang }) {
  const day = today();
  const sc = useScopedActivity(progress);
  const timedDays = sc.days;
  // the streak's own practice days (off-app logs …) shade the shared calendar only (Q32: the course's own days)
  const weeks = useMemo(() => activityCalendar(timedDays, day, 53, sc.scope === 'all' ? practiceDays(progress) : []), [timedDays, day, progress, sc.scope]);
  const cell = 11;
  const gap = 2;
  const w = weeks.length * (cell + gap);
  const h = 7 * (cell + gap);
  const active = weeks.flat().filter((c) => !c.future && c.level > 0).length;
  // the newest weeks are at the end of the strip: open it there (a phone showed last year's empty weeks)
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, []);
  const months = new Map<string, { days: number; items: number }>();
  for (const c of weeks.flat()) {
    if (c.future) continue;
    const m = c.day.slice(0, 7);
    const cur = months.get(m) ?? { days: 0, items: 0 };
    if (c.level > 0) cur.days++;
    cur.items += c.items;
    months.set(m, cur);
  }
  return (
    <section className="set-card ps-cal" aria-label={SX.calendar[lang]}>
      <h2>{SX.calendar[lang]}</h2>
      {active > 0 && <p className="field-hint">{active === 1 ? SX.calSummary1[lang] : fill(SX.calSummary[lang], { n: active })}</p>}
      <div className="ps-cal-scroll" dir="ltr" ref={scrollRef}>
        <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={active > 0 ? (active === 1 ? SX.calSummary1[lang] : fill(SX.calSummary[lang], { n: active })) : SX.calendar[lang]}>
          {weeks.map((col, x) =>
            col.map((c, y) =>
              c.future ? null : (
                <rect key={c.day} x={x * (cell + gap)} y={y * (cell + gap)} width={cell} height={cell} rx={2} className={`cal-${c.level}`}>
                  <title>{`${fmtDay(c.day, lang, true)}: ${c.items}`}</title>
                </rect>
              ),
            ),
          )}
        </svg>
      </div>
      <p className="ps-cal-legend" aria-hidden="true">
        {SX.less[lang]} {[0, 1, 2, 3, 4].map((l) => <span key={l} className={`ps-cal-sw cal-${l}`} />)} {SX.more[lang]}
      </p>
      {/* no discouraging zeros: only months with practice get a row (a course with none: no table) */}
      {[...months.values()].some((v) => v.days > 0) && (
        <details className="trend-table">
          <summary>{(lang === 'he' ? 'הצגה כטבלה' : 'Show as a table')}</summary>
          <table>
            <tbody>
              {[...months.entries()].filter(([, v]) => v.days > 0).reverse().map(([m, v]) => (
                <tr key={m}>
                  <td dir="ltr">{m}</td>
                  <td>{fill(SX.daysN[lang], { n: v.days })}</td>
                  <td dir="ltr">{v.items}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </section>
  );
}

// ======================================================================= When you practice (PM §6.19: minutes only)

type MinBucket<K extends string> = { key: K; min: number };
function MinRows<K extends string>({ buckets, label, lang }: { buckets: MinBucket<K>[]; label: (k: K) => string; lang: Lang }) {
  const shown = buckets.filter((b) => b.min >= 1);
  if (!shown.length) return <p className="field-hint">{SX.noData[lang]}</p>;
  const max = Math.max(...shown.map((b) => b.min));
  return (
    <ul className="ps-bars">
      {shown.map((b) => (
        <li key={b.key}>
          <span className="ps-bar-label">{label(b.key)}</span>
          <span className="ps-bar" aria-hidden="true">
            <span style={{ width: `${Math.round((100 * b.min) / max)}%` }} />
          </span>
          <span className="ps-bar-v">
            <N>{Math.round(b.min)}</N> <small className="field-hint">{SX.minUnit[lang]}</small>
          </span>
        </li>
      ))}
    </ul>
  );
}
const topOf = <K extends string>(bs: MinBucket<K>[]): K | null => {
  const ok = bs.filter((b) => b.min >= 1);
  return ok.length >= 2 ? ok.reduce((a, b) => (b.min > a.min ? b : a)).key : null;
};

export function InsightsView({ lang, progress, folded }: ProgressTabsProps & { folded?: boolean }) {
  const [frame] = useStatsFrame();
  const day = today();
  const sc = useScopedActivity(progress);
  const ledger = sc.ledger;
  const r = frameRange(frame, day);
  const inRange = (d: string) => (r.start === null || d >= r.start) && d <= r.end;
  // Appendix A: XP-only rows (bonuses) are never a session here. Q32: the scope's rows only.
  const kept = sc.rows.filter((h) => !isXpOnly(h.lessonId) && inRange(localDay(new Date(h.completedAt))));
  // minutes by weekday from the practice clock (every kind of practice), by time of day from the timed sessions
  const wd: MinBucket<string>[] = Array.from({ length: 7 }, (_, w) => ({ key: String(w), min: 0 }));
  for (const [d, ms] of Object.entries(sc.scope === 'all' ? msByDay(ledger) : ledgerMsOfCourse(ledger, sc.course))) if (inRange(d)) wd[new Date(`${d}T12:00:00`).getDay()].min += ms / 60000;
  const tod: MinBucket<DayPart>[] = DAY_PARTS.map((key) => ({ key, min: 0 }));
  for (const h of kept) {
    const ms = (h as LessonResult & { durationMs?: number }).durationMs ?? 0;
    if (ms > 0) tod[DAY_PARTS.indexOf(dayPartOf(new Date(h.completedAt).getHours()))].min += ms / 60000;
  }
  const wdTop = topOf(wd);
  const todTop = topOf(tod);
  const when = [wdTop !== null ? fill(SX.onDay[lang], { d: weekdayName(+wdTop, lang) }) : '', todTop ? SX.dayParts[todTop][lang] : ''].filter(Boolean).join(' ');
  const most = when ? fill(SX.mostOn[lang], { d: when }) : null;
  const pairs = trickyPairs(kept);
  const Box = ({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) =>
    folded ? (
      <Fold title={title} open={open}>
        {children}
      </Fold>
    ) : (
      <section className="set-card">
        <h2>{title}</h2>
        {children}
      </section>
    );
  return (
    <>
      <Box title={SX.whenBest[lang]} open>
        <p className="ps-reading">{most ?? SX.noData[lang]}</p>
        {wd.some((b) => b.min >= 1) && (
          <>
            <h3 className="ps-sub-h">{SX.byWeekday[lang]}</h3>
            <MinRows buckets={wd} label={(k) => weekdayName(+k, lang)} lang={lang} />
          </>
        )}
        {tod.some((b) => b.min >= 1) && (
          <>
            <h3 className="ps-sub-h">{SX.byTime[lang]}</h3>
            <MinRows buckets={tod} label={(k) => SX.dayPartsShort[k][lang]} lang={lang} />
          </>
        )}
      </Box>
      {pairs.length > 0 && (
        <Box title={SX.tricky[lang]}>
          <ul className="ps-list">
            {pairs.map((x, i) => (
              <li key={`${x.answer}|${x.given}|${i}`}>{fill(SX.trickyLine[lang], { a: x.answer, g: x.given, n: x.count })}</li>
            ))}
          </ul>
        </Box>
      )}
    </>
  );
}

// ======================================================================= History (S17; PM §6.19: filter by kind, no area)

/** PM §6.19 (2026-12-05): a row is named by its kind (the TV kind table, engine/resultKind.ts) — a drills session reads
 *  "Drills", the piece coach "Pieces and tunes", Improvise "Improvising"; never every row "Lessons". */
export function rowKindLabel(s: { sessionId: string; lessonId: string }, k: SessionKind, lang: Lang): string {
  const rk = resultKind(s.sessionId, s.lessonId);
  const name = rk === 'technique' && !s.lessonId.startsWith('vocal') ? KIND_NAME.technique : rk === 'repertoire' ? KIND_NAME.repertoire : rk === 'improv' ? KIND_NAME.improv : null;
  return name ? kindLabel(name.en, name.he, lang) : SX.kinds[k][lang];
}

export function HistoryView({ lang, progress, onOpenSession, folded }: ProgressTabsProps & { folded?: boolean }) {
  const ps = P(progress);
  const [frame] = useStatsFrame();
  const [kind, setKind] = useState<SessionKind | 'all'>('all');
  const sc = useScopedActivity(progress);
  // Q32: the scope's rows; day rows before the oldest kept session come from the shared days only under All courses
  const days = sc.scope === 'all' ? ps.statsDays : sc.courseDays;
  const rows = useMemo(() => historyRows<LessonResult>(sc.rows, days, frame, today(), { kind }), [sc.rows, days, frame, kind]);
  const emptyCourse = !rows.length && sc.scope === 'course' && historyRows<LessonResult>(progress.history, ps.statsDays, frame, today(), { kind }).length > 0;
  return (
    <div className="ps-view">
      {!folded && <FrameChips lang={lang} />}
      <div className="ps-filters">
        <label>
          <span className="sr-only">{SX.kind[lang]}</span>
          <select value={kind} onChange={(e) => setKind(e.target.value as SessionKind | 'all')}>
            <option value="all">{SX.allKinds[lang]}</option>
            {(Object.keys(SX.kinds) as SessionKind[]).map((k) => (
              <option key={k} value={k}>
                {SX.kinds[k][lang]}
              </option>
            ))}
          </select>
        </label>
      </div>
      {!rows.length && <p className="field-hint">{emptyCourse ? SX.emptyCourse[lang] : SX.empty[lang]}</p>}
      <ul className="ps-history">
        {rows.map((r) =>
          r.type === 'session' ? (
            <li key={r.s.sessionId}>
              <button className="ps-hrow" onClick={() => onOpenSession?.(r.s.sessionId)} disabled={!onOpenSession}>
                <span className="ps-dot" aria-hidden="true" />
                <span className="ps-h-main">
                  <b data-row-kind={resultKind(r.s.sessionId, r.s.lessonId)}>{rowKindLabel(r.s, r.kind, lang)}</b>
                  <small className="field-hint">{fmtDay(r.day, lang)}</small>
                </span>
                <span className="ps-h-facts">
                  {r.s.total > 0 && (
                    <>
                      <N>{`${r.s.firstTry}/${r.s.total}`}</N>
                      {' · '}
                    </>
                  )}
                  <N>{`+${r.s.xp} XP`}</N>
                  {(r.s as LessonResult & { durationMs?: number }).durationMs ? (
                    <>
                      {' · '}
                      <Dur ms={(r.s as LessonResult & { durationMs?: number }).durationMs!} lang={lang} />
                    </>
                  ) : null}
                </span>
              </button>
            </li>
          ) : (
            <li key={`d:${r.day}`} className="ps-hday">
              <b>{fmtDay(r.day, lang, true)}</b>
              {r.sessions > 0 && <small className="field-hint">{fill(r.items > 0 ? SX.dayRow[lang] : SX.daySessions[lang], { s: r.sessions, n: r.items })}</small>}
              <N>{`+${r.xp} XP`}</N>
            </li>
          ),
        )}
      </ul>
    </div>
  );
}

// ======================================================================= share card (S22)

/** Draw on a canvas and hand it to Web Share (files), else download a PNG. */
export async function shareCanvas(draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, filename: string, text: string): Promise<'shared' | 'downloaded' | 'failed'> {
  try {
    const w = 1080;
    const h = 1080;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    if (!ctx) return 'failed';
    const g = ctx.createRadialGradient(w / 2, -100, 50, w / 2, h / 2, h);
    g.addColorStop(0, '#2a2363');
    g.addColorStop(1, '#0f1020');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    draw(ctx, w, h);
    ctx.fillStyle = '#a9a6c9';
    ctx.font = '600 34px Rubik, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('The 7th Sense', w / 2, h - 60);
    const blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/png'));
    if (!blob) return 'failed';
    const file = new File([blob], filename, { type: 'image/png' });
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    if (nav.share && nav.canShare?.({ files: [file] })) {
      try {
        await nav.share({ files: [file], text });
        return 'shared';
      } catch {
        /* cancelled → fall through to download */
      }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return 'downloaded';
  } catch {
    return 'failed';
  }
}

export function shareMonth(m: MonthReview, lang: Lang, t: Strings, ups?: LevelUp[]) {
  return shareCanvas(
    (ctx, w) => {
      ctx.textAlign = 'center';
      ctx.direction = lang === 'he' ? 'rtl' : 'ltr';
      ctx.fillStyle = '#FFD43B';
      ctx.font = '700 70px Rubik, system-ui, sans-serif';
      ctx.fillText(SX.month[lang], w / 2, 170);
      ctx.fillStyle = '#f4f1ff';
      ctx.font = '600 52px Rubik, system-ui, sans-serif';
      ctx.fillText(monthLabel(m.month, lang), w / 2, 250);
      const lines = [
        `${SX.days[lang]}: ${m.days}`,
        `${SX.items[lang]}: ${m.items}`,
        `${SX.xp[lang]}: ${m.xp}`,
        ...(ups ?? []).map((u) => (u.area === '*' ? lw('courseNow', lang, { course: courseOf(u.course).short[lang], n: u.to }) : lw('movedUp', lang, { area: axisNameText(u.course, u.area), n: u.to }))),
      ];
      void t;
      ctx.font = '500 46px Rubik, system-ui, sans-serif';
      lines.forEach((l, i) => ctx.fillText(l, w / 2, 380 + i * 80));
    },
    `toneturn-${m.month}.png`,
    SX.month[lang],
  );
}

// ======================================================================= month in review (S16)

const monthLabel = (month: string, lang: Lang) => {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(intlTag(lang), { month: 'long', year: 'numeric' });
};

/**
 * Small header icon (like "what's new"): shown when last month's review is due (first open after the month
 * end, ≥ 3 practice days, not seen). Opening it calls onSeen(month) so it does not come back.
 */
export function MonthReviewIcon({ t, lang, progress, seenMonth, onSeen }: { t: Strings; lang: Lang; progress: Progress; seenMonth?: string | null; onSeen: (month: string) => void }) {
  const ps = P(progress);
  const due = dueMonthReview(today(), seenMonth, ps.statsDays);
  const [open, setOpen] = useState<string | null>(null);
  if (!due && !open) return null;
  return (
    <>
      {due && (
        <button
          className="icon-btn ps-month-btn"
          aria-label={SX.monthOpen[lang]}
          title={SX.monthOpen[lang]}
          onClick={() => {
            setOpen(due);
            onSeen(due);
          }}
        >
          <Icon k="calendar" size={20} />
        </button>
      )}
      {open && <MonthReviewSheet t={t} lang={lang} progress={progress} month={open} onClose={() => setOpen(null)} />}
    </>
  );
}

/** The month as a melody (0.61): one note per day on a staff — higher for more items; a rest on days off. */
function MonthMelody({ days, month, lang }: { days: Record<string, { items: number; sessions: number }> | undefined; month: string; lang: Lang }) {
  const [y, mo] = month.split('-').map(Number);
  const n = new Date(y, mo, 0).getDate();
  const vals = Array.from({ length: n }, (_, i) => days?.[`${month}-${String(i + 1).padStart(2, '0')}`]?.items ?? 0);
  const max = Math.max(1, ...vals);
  const W = 12 + n * 11;
  return (
    <svg className="ps-melody" viewBox={`0 0 ${W} 74`} role="img" aria-label={lang === 'he' ? 'החודש כמנגינה: תו לכל יום, גבוה יותר כשתרגלתם יותר' : 'The month as a melody: a note per day, higher on bigger days'} style={{ direction: 'ltr' }}>
      {[14, 24, 34, 44, 54].map((yy) => (
        <path key={yy} d={`M2 ${yy}H${W - 2}`} stroke="currentColor" strokeWidth={1} opacity={0.35} />
      ))}
      {[7, 14, 21, 28].filter((d) => d < n).map((d) => (
        <path key={`b${d}`} d={`M${8 + d * 11} 14V54`} stroke="currentColor" strokeWidth={1} opacity={0.35} />
      ))}
      <path d={`M${W - 6} 14V54M${W - 2.5} 14V54`} stroke="currentColor" strokeWidth={1.2} />
      {vals.map((v, i) => {
        const x = 13 + i * 11;
        if (!v) return <rect key={i} x={x - 3} y={31} width={6} height={3} fill="currentColor" opacity={0.5} />;
        const yy = 58 - Math.round((v / max) * 9) * 5;
        return (
          <g key={i}>
            <path d={`M${x + 3.6} ${yy}V${yy - 16}`} stroke="var(--ink-c)" strokeWidth={1.4} />
            <ellipse cx={x} cy={yy} rx={4.4} ry={3.2} transform={`rotate(-20 ${x} ${yy})`} fill={v === max ? '#FFD43B' : '#A78BFA'} stroke="var(--ink-c)" strokeWidth={1.4} />
          </g>
        );
      })}
    </svg>
  );
}

export function MonthReviewSheet({ t, lang, progress, month, onClose }: { t: Strings; lang: Lang; progress: Progress; month: string; onClose: () => void }) {
  const sc = useScopedActivity(progress);
  // Q32: the active course's month (or every course's, by the switch); "due" stays on the shared days
  const m = monthReview(sc.days, month, sc.sessions);
  const emptyCourse = !m && sc.scope === 'course' && emptyKind(sc.courseDays, sc.all, { start: `${month}-01`, end: `${month}-31` }) === 'course';
  // SPEC-BADGES §3.3: "Badges this month" from the badge log (catalogue keys only).
  const monthBadges = useMemo(() => shelfEntries(Object.fromEntries(Object.entries(readLog(progress.badges)).filter(([, at]) => localDay(new Date(at)).slice(0, 7) === month)), null), [progress.badges, month]);
  // PM §6.21: the month celebrates levels moved up (every LevelUp of the month: per area the highest; at most one course
  // line), minutes, days and badges — no rating gains, no accuracy, no rating-domain "most practised"
  const course = useCourse().active;
  const ups = monthLevelUps(progressStores().levelUps?.levelUps(course) ?? [], month);
  /** §6: a change from last month, one small line (▲ / ▼ / =); nothing without last month. */
  const delta = (now: number | null, prev: number | null) => {
    if (now === null || prev === null) return undefined;
    const d = now - prev;
    return (
      <span className={`trend-delta ${d > 0 ? 'up' : d < 0 ? 'down' : ''}`} dir="ltr" title={SX.mVsLast[lang]}>
        <span aria-hidden="true">{d > 0 ? '▲' : d < 0 ? '▼' : '='}</span> {d === 0 ? '' : `${d > 0 ? '+' : '−'}${Math.abs(d)}′`}
      </span>
    );
  };
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet ps-month" role="dialog" aria-modal="true" aria-labelledby="ps-month-title" onClick={(e) => e.stopPropagation()}>
        <h2 id="ps-month-title">
          {SX.month[lang]} · {monthLabel(month, lang)}
        </h2>
        <ScopeSwitch lang={lang} />
        {!m ? (
          <p className="field-hint" data-month-empty={emptyCourse ? 'course' : 'none'}>{emptyCourse ? SX.emptyCourseMonth[lang] : SX.noData[lang]}</p>
        ) : (
          <>
            <MonthMelody days={sc.days as Record<string, { items: number; sessions: number }> | undefined} month={month} lang={lang} />
            <div className="ps-tiles">
              <Tile label={SX.days[lang]} value={<N>{m.days}</N>} />
              <Tile label={SX.items[lang]} value={<N>{m.items}</N>} />
              <Tile label={SX.xp[lang]} value={<N>{m.xp}</N>} />
            </div>
            <div className="ps-tiles" data-month-practice="1">
              <Tile label={SX.mMinutes[lang]} value={<N>{m.practice.minutes}</N>} sub={delta(m.practice.minutes, m.practice.prevMinutes)} />
              <Tile label={SX.mAvg[lang]} value={<N>{m.practice.avgMin === null ? '–' : `${m.practice.avgMin}′`}</N>} sub={delta(m.practice.avgMin, m.practice.prevAvgMin)} />
              <Tile label={SX.mLongest[lang]} value={<N>{m.practice.longestMin === null ? '–' : `${m.practice.longestMin}′`}</N>} sub={delta(m.practice.longestMin, m.practice.prevLongestMin)} />
            </div>
            {ups.length > 0 && (
              <ul className="ps-list" data-month-levels={ups.length}>
                {ups.map((u) => (
                  <li key={u.id}>
                    {u.area === '*' ? (
                      <LevelText k="courseNow" lang={lang} vars={{ course: courseOf(u.course).short[lang], n: u.to }} />
                    ) : (
                      <>
                        {lang === 'he' ? 'עליתם: ' : 'Moved up: '}
                        <AxisName course={u.course} axis={u.area} /> · <LevelText k="level" lang={lang} vars={{ n: u.to }} />
                      </>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {monthBadges.length > 0 && (
              <>
                <h3>{SX.newAwards[lang]}</h3>
                <ul className="ps-list" data-month-badges={monthBadges.length}>
                  {monthBadges.map((b) => (
                    <li key={b.key}>{badgeName(b, lang)}</li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
        <div className="ps-sheet-actions">
          {m && (
            <button className="btn" onClick={() => void shareMonth(m, lang, t, ups)}>
              {SX.share[lang]}
            </button>
          )}
          <button className="btn primary" onClick={onClose}>
            {SX.close[lang]}
          </button>
        </div>
      </div>
    </div>
  );
}

