// Progress → Time (SPEC-DESIGN-PASS §5.4–5.7): one range for the whole tab (RangePicker, stored per device and shared
// with Skills → Charts); Minutes a day (in the app + logged away, the daily goal dashed; weeks for Year and All); Where
// the minutes go (one kinds taxonomy, weekly stacks, one legend) with plan vs actual for courses with a daily plan; What
// changed (gains only); the calendar; the history folded; the Momentum line. Every number from progressTime.

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useCourse } from './courseContext';
import { useCourseView } from './courseProgress';
import { useLedger } from './useLedger';
import { localDay, type Progress, type Settings } from '../storage/progress';
import type { CourseId } from '../engine/courses';
import type { Lang } from '../engine/levelLabel';
import { effortByDay, kindsByWeek, kindTotals, levelChanges, legacyFirstDay, snapshotChanges, withLegacyDays, plannedSplit, PLANNED_ROWS, rangeByWeek, rangeDays, shownMinutes, KIND_ROWS } from '../engine/progressTime';
import { dailyMinutesOf } from '../engine/practiceSession';
import { styleGroupOf, weekStartOf } from '../engine/dailyAllocation';
import { focusOf } from '../engine/styleFocus';
import { momentumLine, type Momentum } from '../engine/momentum';
import { Card, Stats } from './kit';
import { Columns, type Column } from './kit/charts/Columns';
import { Bullets, ChartFrame, type LegendItem } from './kit/charts/Frame';
import { RangePicker, useProgressRange } from './kit/charts/RangePicker';
import { KIND_COLOR, KIND_NAME, IN_APP } from './kit/charts/palette';
import { chartDay, chartWeekday, tipDay } from './kit/charts/format';
import { ownArea, useDark } from './ProgressOverTime';
import { loadSnapshots } from '../storage/snapshots';
import type { Snapshot } from '../engine/snapshot';
import { axisNameText } from './AxisName';
import { AxisName } from './AxisName';
import { LevelText } from './LevelText';
import { ActivityCalendar, areaLabel, HistoryView, ScopeSwitch, SX, useActivityScope } from './Stats';
import { weekStartOfSettings } from './ProgressOverview';
import type { Strings } from '../i18n/strings';
import { countNoun } from '../engine/plural';

const dayOfIso = (iso: string) => localDay(new Date(iso));
const MIN = 60_000;
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86_400_000);
const minWord = (n: number, he: boolean) => (he ? `${n} דק׳` : `${n} min`);

export function ProgressTime({ t, lang, progress, settings, momentum, plan, onOpenSession }: { t: Strings; lang: Lang; progress: Progress; settings?: Settings; momentum?: Momentum | null; /** The week's plan by area (WeekStrip), where the course has one. */ plan?: ReactNode; onOpenSession?: (id: string) => void }) {
  const he = lang === 'he';
  const { active: course } = useCourse();
  const view = useCourseView(course, progress);
  const ledger = useLedger();
  const mode = useDark() ? 'dark' : 'light';
  const today = localDay(new Date());
  const ws = weekStartOfSettings(settings, today);
  const history = progress.history ?? [];
  const [range] = useProgressRange();
  // owner Q32: the active course alone by default, a small switch for every course (the calendar and history follow it)
  const [scope] = useActivityScope();
  const only = scope === 'course' ? (course as CourseId) : undefined;
  // the first day with data: the ledger's oldest day or the oldest kept result
  const first = useMemo(() => {
    const ds = Object.keys(ledger.days ?? {}).sort();
    const hs = history.map((h) => dayOfIso(h.completedAt)).sort();
    const c = [ds[0], hs[0], legacyFirstDay(progress.statsDays)].filter(Boolean) as string[];
    return c.length ? c.sort()[0] : null;
  }, [ledger, history, progress.statsDays]);
  const tenure = first ? daysBetween(first, today) + 1 : 0;
  const { from, to } = rangeDays(range, today, ws, first);
  // §5.5: the days before the ledger keep their minutes in the old per-day stats only — shown, never a zero
  const days = useMemo(() => withLegacyDays(effortByDay(ledger, history, from, to, { dayOf: dayOfIso, course: only }), progress.statsDays, ledger.since), [ledger, history, from, to, only, progress.statsDays]);
  const byWeek = rangeByWeek(from, to);
  const total = days.reduce((n, d) => n + d.inApp + d.away, 0);
  const active = days.filter((d) => d.inApp + d.away >= MIN);
  const goal = settings ? dailyMinutesOf(settings) : undefined;
  const weeks = useMemo(() => kindsByWeek(days, ws), [days, ws]);

  // Minutes a day (or a week, for long ranges)
  const dayCols: Column[] = byWeek
    ? (() => {
        const m = new Map<string, { app: number; away: number }>();
        for (const d of days) {
          const w = weekStartOf(d.day, ws);
          const cur = m.get(w) ?? { app: 0, away: 0 };
          cur.app += d.inApp / MIN;
          cur.away += d.away / MIN;
          m.set(w, cur);
        }
        return [...m.entries()].map(([w, v]) => ({ key: w, label: chartDay(w, lang), tip: `${chartDay(w, lang)} · ${minWord(Math.round(v.app + v.away), he)}`, parts: [{ k: 'app', v: v.app, color: IN_APP[mode] }, { k: 'away', v: v.away, color: KIND_COLOR.away[mode] }] }));
      })()
    : days.map((d) => ({
        key: d.day,
        label: days.length <= 7 ? chartWeekday(d.day, lang) : chartDay(d.day, lang),
        tip: `${tipDay(d.day, lang)} · ${minWord(Math.round((d.inApp + d.away) / MIN), he)}`,
        parts: [
          { k: 'app', v: d.inApp / MIN, color: IN_APP[mode] },
          { k: 'away', v: d.away / MIN, color: KIND_COLOR.away[mode] },
        ],
      }));
  const hasAway = days.some((d) => d.away >= MIN);
  const minLegend: LegendItem[] = [{ id: 'app', name: he ? 'באפליקציה' : 'In the app', color: IN_APP[mode] }, ...(hasAway ? [{ id: 'away', name: KIND_NAME.away[lang], color: KIND_COLOR.away[mode] }] : []), ...(goal && !byWeek ? [{ id: 'goal', name: he ? 'יעד' : 'Goal', color: 'var(--ink-soft)', dashed: true }] : [])];

  // Where the minutes go: weekly stacks by kind
  const totals = kindTotals(days);
  const kinds = KIND_ROWS.filter((k) => (totals[k] ?? 0) >= MIN);
  const kindCols: Column[] = weeks.map((w) => ({
    key: w.week,
    label: chartDay(w.week, lang),
    tip: `${chartDay(w.week, lang)} · ${minWord(Math.round(Object.values(w.by).reduce((a, b) => a + (b ?? 0), 0)), he)}`,
    parts: kinds.map((k) => ({ k, v: w.by[k] ?? 0, color: KIND_COLOR[k][mode] })),
  }));
  const focus = settings ? focusOf(settings, course as CourseId) : null;
  const split = focus ? plannedSplit(course as CourseId, styleGroupOf(focus.main), (focus.also ?? []).map((x) => styleGroupOf(x))) : null;
  const plannedTotal = PLANNED_ROWS.reduce((n, k) => n + (totals[k] ?? 0), 0);
  const bullets =
    split && plannedTotal >= 10 * MIN
      ? PLANNED_ROWS.filter((k) => (split[k] ?? 0) > 0 || (totals[k] ?? 0) > 0).map((k) => ({ id: k, name: KIND_NAME[k][lang], color: KIND_COLOR[k][mode], actual: (totals[k] ?? 0) / plannedTotal, plan: split[k] ?? 0 }))
      : null;

  const changes = levelChanges(view.levelUps, from, to);
  // §5.7: the daily snapshots add "+N closed" (and its hint) per area, and "practised" where only effort shows
  const [snaps, setSnaps] = useState<Record<string, Snapshot> | null>(null);
  useEffect(() => {
    let live = true;
    void loadSnapshots().then((x) => live && setSnaps(x)).catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  const rows = useMemo(() => {
    const snapRows = snaps ? snapshotChanges(snaps, from, to, ownArea(course)) : [];
    const byName = new Map<string, { key: string; level?: (typeof changes)[number]; snap?: (typeof snapRows)[number]; name: string }>();
    for (const c of changes) byName.set(axisNameText(c.course, c.area), { key: `${c.course}:${c.area}`, level: c, name: axisNameText(c.course, c.area) });
    for (const r of snapRows) {
      const name = areaLabel(r.area, 'en');
      const cur = byName.get(name);
      if (cur) cur.snap = r;
      else byName.set(name, { key: r.area, snap: r, name });
    }
    // gains first (a level, then closed items), the "practised" rows last
    return [...byName.values()].sort((a, b) => Number(!!b.level) - Number(!!a.level) || Number(!b.snap?.practised) - Number(!a.snap?.practised));
  }, [snaps, changes, from, to, course]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = shownMinutes(total);
  return (
    <div className="ps-view pt-time">
      <RangePicker lang={lang} tenure={tenure} today={today} from={from} to={to} />
      <ScopeSwitch lang={lang} />
      <ChartFrame
        lang={lang}
        title={byWeek ? (he ? 'דקות בכל שבוע' : 'Minutes a week') : he ? 'דקות בכל יום' : 'Minutes a day'}
        data-pt-minutes={Math.round(total / MIN)}
        head={
          total >= MIN ? (
            <Stats
              items={[
                { id: 'min', label: he ? 'דקות' : 'Minutes', value: <bdi dir="ltr">{shown.toLocaleString('en-US')}</bdi> },
                { id: 'days', label: he ? 'ימים' : 'Days', value: <bdi dir="ltr">{active.length}</bdi> },
                { id: 'per', label: he ? 'ממוצע ליום אימון' : 'Per practice day', value: <bdi dir="ltr">{shownMinutes(total / Math.max(1, active.length))}</bdi> },
              ]}
            />
          ) : undefined
        }
        legend={total >= MIN ? minLegend : undefined}
        table={active.map((d) => [chartDay(d.day, lang), minWord(shownMinutes(d.inApp + d.away), he)] as [ReactNode, ReactNode])}
      >
        {total >= MIN ? <Columns cols={dayCols} goal={byWeek ? undefined : goal} weeks={byWeek} ariaLabel={he ? 'דקות אימון' : 'Practice minutes'} dataKey="data-pt-day" /> : <p className="kc-empty">{he ? 'עוד אין אימון בטווח הזה.' : 'No practice in this range yet.'}</p>}
      </ChartFrame>
      {kinds.length > 0 && (
        <ChartFrame
          lang={lang}
          title={he ? 'לאן הולכות הדקות' : 'Where the minutes go'}
          caption={he ? 'כל עמודה: שבוע' : 'Each column: a week'}
          legend={kinds.map((k) => ({ id: k, name: KIND_NAME[k][lang], color: KIND_COLOR[k][mode] }))}
          table={kinds.map((k) => [KIND_NAME[k][lang], minWord(shownMinutes(totals[k] ?? 0), he)] as [ReactNode, ReactNode])}
          data-pt-kinds={kinds.join(' ')}
        >
          <Columns cols={kindCols} weeks ariaLabel={he ? 'דקות לפי סוג' : 'Minutes by kind'} dataKey="data-pt-week" />
        </ChartFrame>
      )}
      {(bullets || plan) && (
        <Card title={he ? 'התכנון מול הביצוע' : 'Plan vs actual'} caption={he ? 'בטווח הזה' : 'This range'} className="pt-plan" data-pt-plan={bullets ? '1' : '0'}>
          {bullets && (
            <>
              <Bullets rows={bullets} />
              <p className="k-note">{he ? 'פס: בפועל. קו: התכנון היומי. משחקים ותרגול מחוץ לאפליקציה לא בתכנון.' : 'Bar: actual. Line: the daily plan. Games and away time are not planned.'}</p>
            </>
          )}
          {plan}
        </Card>
      )}
      {(rows.length > 0 || total >= MIN) && (
        <Card title={he ? 'מה השתנה' : 'What changed'} caption={`${chartDay(from, lang)} – ${chartDay(to, lang)}`} className="pt-changes" data-pt-changes={rows.length}>
          {total >= MIN && (
            <p className="k-note pt-sum">
              {minWord(shown, he)} · {he ? `${active.length} ימי אימון` : `${active.length} practice ${active.length === 1 ? 'day' : 'days'}`}
            </p>
          )}
          {rows.map(({ key, level: c, snap: r, name }) => {
            const gain = r && !r.practised ? r.closed - r.wasClosed : 0;
            return (
              <div key={key} className="pt-chg" data-pt-chg={c ? 'level' : gain > 0 ? 'closed' : 'practised'}>
                <b>{c ? <AxisName course={c.course} axis={c.area} /> : <bdi dir="ltr" lang="en" translate="no">{name}</bdi>}</b>
                <span className="pt-up">
                  {c ? (c.from >= 0 ? <LevelText k="levelFromTo" lang={lang} vars={{ a: c.from, b: c.to }} /> : <LevelText k="level" lang={lang} vars={{ n: c.to }} />) : gain > 0 ? (he ? `+${gain} נסגרו` : `+${gain} closed`) : he ? 'תורגל' : 'practised'}
                </span>
                {gain > 0 && <small className="pt-chg-hint">{he ? `${countNoun(r!.closed, 'תרגילים', 'he')} בטמפו היעד, היו ${r!.wasClosed}` : `${countNoun(r!.closed, 'exercises', 'en')} at target tempo, was ${r!.wasClosed}`}</small>}
              </div>
            );
          })}
        </Card>
      )}
      {momentum && (
        <Card className="pt-momentum" data-pt-momentum={momentum.score}>
          <p className="pt-mline">
            <b>
              {he ? 'מומנטום' : 'Momentum'} <bdi dir="ltr">{momentum.score}</bdi>
            </b>{' '}
            <span>{momentumLine(momentum)[lang]}</span>
          </p>
        </Card>
      )}
      <ActivityCalendar progress={progress} lang={lang} />
      <details className="k-card pt-fold">
        <summary>{SX.historyTitle[lang]}</summary>
        <HistoryView t={t} lang={lang} progress={progress} onOpenSession={onOpenSession} folded />
      </details>
    </div>
  );
}
