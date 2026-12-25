// Progress → Overview (SPEC-DESIGN-PASS §5.1–5.3): the level hero with its ladder, the compact radar card (the full map
// is on Skills; the area list is never repeated here), What's next, and This week — one source for the week's numbers
// (progressTime.weekMinutes, the learner's own week, ledger + synced results), the same figures the session end and the
// diary show. No "0" after real practice; an empty week is one line.

import type { GapTarget } from '../engine/practice/keyGaps';
import { nextStepId, nextSteps } from '../engine/nextStep';
import { hasTracks } from '../engine/tracks';
import { isShownArea } from '../engine/progressModel';
import { NextGapsLine } from './AreaProgress';
import { useMemo, type ReactNode } from 'react';
import { useCourse } from './courseContext';
import { useCourseView, useNextSteps, useTrackLevels } from './courseProgress';
import { isMulti, TrackHero, TrackNextCards, TrackTable, TrackWeek } from './TrackParts';
import { dayRowsOf, ledgerFromDays, weekTrackMinutes } from '../engine/leadTrack';
import { useLedger } from './useLedger';
import { localDay, type Progress, type Settings } from '../storage/progress';
import { courseOf } from '../engine/courses';
import type { Lang } from '../engine/levelLabel';
import { learnerWeek, learnerWeekStart, shownMinutes } from '../engine/progressTime';
import { addDay } from '../engine/practiceTime';
import { dailyMinutesOf, practiceDaysOf } from '../engine/practiceSession';
import { Card, GroupLabel, Stats } from './kit';
import { Columns, type Column } from './kit/charts/Columns';
import { Legend } from './kit/charts/Frame';
import { KIND_COLOR, KIND_NAME, IN_APP } from './kit/charts/palette';
import { chartWeekday, tipDay } from './kit/charts/format';
import { useDark } from './ProgressOverTime';
import { LevelName, PartialPlaced, PlacedLevel } from './LevelName';
import { isPlacedLevel } from '../engine/workingLevel';
import { LevelText } from './LevelText';
import { NextStepName } from './NextStepName';
import { AxisName } from './AxisName';
import { LevelHint, courseBarOf } from './AreaProgress';
import { LevelRadar, strongestArea } from './SkillMap';
import { LineIcon } from './LineIcon';
import { WeeklySummaryCard } from './PlaceCharts';
import { WeekLevelLine } from './AreaProgress';
import { resultMinutesByDay } from '../engine/resultMinutes';
import { areaLabel } from './Stats';
import { courseStored } from '../engine/registry/owner';

/** The learner's week start (Sunday for he / IL unless set). */
export function weekStartOfSettings(s: Pick<Settings, 'weekStart' | 'weekStartLog' | 'uiLang'> | undefined, day: string): number {
  return learnerWeekStart(s, day);
}

/** The level hero: the big number, the course and its exam hint, the ladder 0 … top, the way to the next level, and the
 *  promotion row when a level is ready. */
function LevelHero({ lang, progress, promotion, onOpenGap }: { lang: Lang; progress: Progress; promotion?: ReactNode; onOpenGap?: (t: GapTarget) => void }) {
  const { active: course } = useCourse();
  const view = useCourseView(course, progress);
  const tv = useTrackLevels(course, progress);
  const c = courseOf(view.course);
  const lv = view.level;
  const shown = view.interim || view.partial ? null : lv.level;
  const top = view.areas[0]?.top ?? 8;
  const bar = courseBarOf(view);
  const he = lang === 'he';
  const next = useNextSteps(course, progress)[0] ?? null;
  const gap = next?.step?.gap ?? null;
  // SPEC-MULTI-TRACK §2.1 (MT4): two or more tracks — one block per track, its own hint, the held line; one track as before
  if (isMulti(tv)) return <TrackHero view={tv} lang={lang} after={promotion && <div className="pv-ready">{promotion}</div>} />;
  return (
    <Card className="pv-hero" data-course-level={shown ?? ''} data-course-fallback={lv.fallback ?? ''}>
      <div className="pv-hero-top">
        <div className="pv-big-wrap">
          <small>
            <LevelText k="levelWord" lang={lang} />
          </small>
          {view.placed !== undefined ? (
            // owner 2026-12-22: the level the test placed the course at, hollow (its words beside it); never a level reached
            <b className="pv-big placed" data-placed-level={view.placed}>
              {view.placed}
            </b>
          ) : (
            <b className="pv-big" data-level={shown ?? ''}>
              {shown ?? '–'}
            </b>
          )}
        </div>
        <div className="pv-hero-tx">
          <b>
            <LevelText k="courseKicker" lang={lang} vars={{ course: c.short[lang] }} />
          </b>
          {view.placed !== undefined ? (
            <small>
              <PlacedLevel n={view.placed} lang={lang} />
            </small>
          ) : view.partial ? (
            <small>
              <PartialPlaced p={view.partial} lang={lang} />
            </small>
          ) : shown !== null ? (
            <small>
              <LevelName n={shown} lang={lang} />
              <LevelHint course={view.course} level={shown} lang={lang} />
            </small>
          ) : (
            <small>
              <LevelText k={view.interim ? 'noLevel' : 'heroLater'} lang={lang} />
            </small>
          )}
        </div>
      </div>
      <div className="pv-ladder" dir="ltr" aria-hidden="true">
        {Array.from({ length: top + 1 }, (_, i) => (
          <span key={i} className={shown !== null && i < shown ? 'done' : shown === i ? 'now' : i === view.placed ? 'placed' : ''}>
            <i />
            <small>{i}</small>
          </span>
        ))}
      </div>
      {!view.interim && lv.fallback !== 'later' && bar && bar.have > 0 && (
        <p className="pv-why">
          <LevelText k="courseBar" lang={lang} vars={{ next: bar.next, have: bar.have, need: bar.need }} />
        </p>
      )}
      {/* owner 2026-12-12: what is left for the next level, named exactly (sub-area, keys); a tap opens that drill. Owner
          2026-12-22: the one next step, the same the skill map, What's next and Today name — never a list of its own */}
      {!view.interim && hasTracks(course) && next?.doNext && (
        <p className="pv-why pv-gaps" data-next-step-of={nextStepId(next)}>
          {gap ? (
            <NextGapsLine gaps={[gap]} lang={lang} onOpen={onOpenGap} />
          ) : (
            <span>
              {he ? 'הצעד הבא: ' : 'Next step: '}
              <NextStepName next={next} lang={lang} />
            </span>
          )}
        </p>
      )}
      {promotion && <div className="pv-ready">{promotion}</div>}
    </Card>
  );
}

/** The compact radar card: the shape at 120 px, the strongest area and the next to work on, "All areas" → Skills. */
function RadarCard({ lang, progress, onAll }: { lang: Lang; progress: Progress; onAll: () => void }) {
  const he = lang === 'he';
  const { active: course, jazzOn } = useCourse();
  const gated = !courseStored(course) && !jazzOn;
  const view = useCourseView(course, progress, gated);
  const tv = useTrackLevels(course, progress);
  const areas = view.areas.filter((a) => isShownArea(a, gated));
  const played = areas.filter((a) => a.status !== 'not-started');
  // SPEC-MULTI-TRACK §2.1: two or more tracks — the compact table (a column per track) in place of the one-shape radar
  if (isMulti(tv))
    return (
      <section className="k-card pv-tracks" data-pv-tracks={course}>
        <TrackTable view={tv} lang={lang} compact held={false} onArea={() => onAll()} />
        <button type="button" className="pv-tracks-all" onClick={onAll}>
          {he ? 'כל התחומים' : 'All areas'}
          <LineIcon k="chev" size={14} className="c2-chev k-chev" />
        </button>
      </section>
    );
  const strong = strongestArea(areas);
  const next = useNextSteps(course, progress, gated)[0] ?? null;
  const anyLevel = areas.some((a) => a.level !== null);
  const anyPlaced = areas.some((a) => isPlacedLevel(a.level, a.placed));
  return (
    <button type="button" className="k-card pv-radar" onClick={onAll} data-pv-radar={course}>
      {!(course === 'ear' && !anyLevel) && (played.length > 0 || anyPlaced) && <LevelRadar view={view} areas={areas} lang={lang} mini labels={false} />}
      <span className="pv-radar-tx">
        <b>{he ? 'מפת המיומנויות' : 'Skill map'}</b>
        <small>
          {strong && (
            <>
              {he ? 'החזק: ' : 'Strongest: '}
              <AxisName course={course} axis={strong.area} />
            </>
          )}
          {strong && next && ' · '}
          {next?.doNext && (
            <>
              {he ? 'הצעד הבא: ' : 'Next step: '}
              <NextStepName next={next} lang={lang} left={false} />
            </>
          )}
          {!strong && !next && anyPlaced && <LevelText k="placedLegend" lang={lang} />}
          {!strong && !next && !anyPlaced && (he ? 'התחומים יופיעו אחרי התרגילים הראשונים' : 'Your areas show after your first exercises')}
        </small>
        <em>
          {he ? 'כל התחומים' : 'All areas'}
          <LineIcon k="chev" size={14} className="c2-chev k-chev" />
        </em>
      </span>
    </button>
  );
}

/** This week: Minutes (the change from last week, only when up), Days of the planned ones, the streak; the seven days as
 *  columns with the daily goal dashed. On the week's first day with nothing yet, last week, captioned. */
export function ThisWeek({ lang, progress, settings, streak }: { lang: Lang; progress: Progress; settings?: Settings; streak?: number }) {
  const he = lang === 'he';
  const ledger = useLedger();
  const dark = useDark();
  const mode = dark ? 'dark' : 'light';
  const today = localDay(new Date());
  const ws = weekStartOfSettings(settings, today);
  const history = progress.history ?? [];
  // §5.2: THE week (learnerWeek), the same call as the session end and the practice diary
  const cur = useMemo(() => learnerWeek(ledger, history, today, settings), [ledger, history, today, settings]);
  const showLast = today === cur.start && cur.ms < 60_000 && cur.lastWeekMs >= 60_000;
  const w = useMemo(() => (showLast ? learnerWeek(ledger, history, addDay(today, -1), settings) : cur), [showLast, cur, ledger, history, today, ws]);
  const goal = settings ? dailyMinutesOf(settings) : undefined;
  const planned = settings ? practiceDaysOf(settings) : undefined;
  if (w.ms < 60_000) {
    return (
      <Card className="pv-week empty" data-week-ms={0}>
        <p className="pv-empty">{he ? 'האימון הבא יופיע כאן' : 'Your next practice shows here'}</p>
      </Card>
    );
  }
  const min = shownMinutes(w.ms);
  const up = !showLast && w.lastWeekMs > 0 ? shownMinutes(w.ms) - shownMinutes(w.lastWeekMs) : 0;
  const cols: Column[] = w.perDay.map((d) => {
    const m = Math.round((d.inApp + d.away) / 60000);
    return {
      key: d.day,
      label: chartWeekday(d.day, lang),
      tip: `${tipDay(d.day, lang)} · ${he ? `${m} דק׳` : `${m} min`}`,
      parts: [
        { k: 'app', v: d.inApp / 60000, color: IN_APP[mode] },
        { k: 'away', v: d.away / 60000, color: KIND_COLOR.away[mode] },
      ],
    };
  });
  const hasAway = w.perDay.some((d) => d.away >= 60_000);
  return (
    <Card className="pv-week" caption={showLast ? (he ? 'שבוע שעבר' : 'Last week') : undefined} data-week-ms={w.ms} data-week-days={w.days}>
      <Stats
        items={[
          { id: 'min', label: he ? 'דקות' : 'Minutes', value: <bdi dir="ltr">{min}</bdi>, delta: up > 0 ? (he ? <><bdi dir="ltr">+{up}</bdi> מול שבוע שעבר</> : `+${up} vs last week`) : undefined },
          { id: 'days', label: he ? 'ימים' : 'Days', value: <bdi dir="ltr">{w.days}</bdi>, delta: planned ? (he ? `מתוך ${planned} מתוכננים` : `of ${planned} planned`) : undefined },
          ...(streak && streak > 0 ? [{ id: 'streak', label: he ? 'רצף' : 'Streak', value: <bdi dir="ltr">{streak}</bdi>, delta: he ? (streak === 1 ? 'יום' : 'ימים') : streak === 1 ? 'day' : 'days' }] : []),
        ]}
      />
      <Columns cols={cols} goal={goal} height={140} ariaLabel={he ? 'דקות בכל יום' : 'Minutes each day'} dataKey="data-pv-day" />
      {hasAway && (
        <Legend
          items={[
            { id: 'app', name: he ? 'באפליקציה' : 'In the app', color: IN_APP[mode] },
            { id: 'away', name: KIND_NAME.away[lang], color: KIND_COLOR.away[mode] },
          ]}
        />
      )}
      {goal ? <p className="k-note">{he ? `קו מקווקו: היעד היומי, ${goal} דק׳` : `Dashed line: your daily goal, ${goal} min`}</p> : null}
    </Card>
  );
}

/** The weekly summary (owner 2026-12-11): last week's recap under This week, once a week until closed (PlaceCharts
 *  WeeklySummaryCard). Its minutes and days come from the same week source as This week (learnerWeek); while This week
 *  itself shows last week (the week's first day, nothing yet), the recap leaves those two figures out. */
export function LastWeekSummary({ lang, progress, settings }: { lang: Lang; progress: Progress; settings?: Settings }) {
  const ledger = useLedger();
  const { active: course } = useCourse();
  const view = useCourseView(course, progress);
  const today = localDay(new Date());
  const history = progress.history ?? [];
  const cur = useMemo(() => learnerWeek(ledger, history, today, settings), [ledger, history, today, settings]);
  const end = addDay(cur.start, -1);
  const last = useMemo(() => learnerWeek(ledger, history, end, settings), [ledger, history, end, settings]);
  const resMin = useMemo(() => resultMinutesByDay(history, (iso) => localDay(new Date(iso))), [history]);
  const showLast = today === cur.start && cur.ms < 60_000 && cur.lastWeekMs >= 60_000;
  return (
    <WeeklySummaryCard
      lang={lang}
      areaName={(a) => areaLabel(a, lang)}
      weekStart={cur.start}
      last={{ ms: last.ms, days: last.days, prevMs: last.lastWeekMs }}
      planned={settings ? practiceDaysOf(settings) : undefined}
      numbers={!showLast}
      resultMinutes={resMin}
      levelLine={<WeekLevelLine view={view} lang={lang} today={end} frame="last" />}
    />
  );
}

/** SPEC-MULTI-TRACK §3.6: the week's minutes per track (the ledger from the day credit log), with each track's next goal. */
function TrackWeekCard({ lang, progress, settings }: { lang: Lang; progress: Progress; settings?: Settings }) {
  const { active: course } = useCourse();
  const tv = useTrackLevels(course, progress);
  const ledgerAll = useLedger();
  const today = localDay(new Date());
  const history = progress.history ?? [];
  const start = useMemo(() => learnerWeek(ledgerAll, history, today, settings).start, [ledgerAll, history, today, settings]);
  const rows = progress.axisRows;
  const minutes = useMemo(() => (isMulti(tv) ? weekTrackMinutes(ledgerFromDays(dayRowsOf(rows), course), course, tv.tracks.map((t) => t.track), start) : []), [tv, rows, course, start]);
  if (!isMulti(tv)) return null;
  return <TrackWeek view={tv} lang={lang} minutes={minutes} />;
}

/** SPEC-MULTI-TRACK §2.3 v0.4: "What's next", one card per track. Owner 2026-12-22: a one-track learner has the same card
 *  (the path's list, which knows no level, serves only the courses without tracks). */
function TrackNext({ lang, progress, onOpenGap, onArea }: { lang: Lang; progress: Progress; onOpenGap?: (t: GapTarget) => void; onArea: (area: string) => void }) {
  const { active: course } = useCourse();
  const tv = useTrackLevels(course, progress);
  if (!hasTracks(course) || !nextSteps(tv).length) return null;
  return (
    <>
      <GroupLabel>{lang === 'he' ? 'מה הלאה' : "What's next"}</GroupLabel>
      <TrackNextCards view={tv} lang={lang} onOpenGap={onOpenGap} onArea={onArea} />
    </>
  );
}

export function ProgressOverview({ lang, progress, promotion, next, links, extra, settings, streak, onTab, onOpenGap }: { lang: Lang; progress: Progress; promotion?: ReactNode; next?: ReactNode; links?: ReactNode; extra?: ReactNode; settings?: Settings; streak?: number; onTab: (t: 'skills' | 'time') => void; onOpenGap?: (t: GapTarget) => void }) {
  const he = lang === 'he';
  return (
    <div className="ps-view pv-overview">
      <div className="pv-col">
        <GroupLabel>
          <LevelText k="levelWord" lang={lang} />
        </GroupLabel>
        <LevelHero lang={lang} progress={progress} promotion={promotion} onOpenGap={onOpenGap} />
        <GroupLabel>{he ? 'תחומים' : 'Areas'}</GroupLabel>
        <RadarCard lang={lang} progress={progress} onAll={() => onTab('skills')} />
        <TrackNext lang={lang} progress={progress} onOpenGap={onOpenGap} onArea={() => onTab('skills')} />
        {next}
      </div>
      <div className="pv-col">
        <GroupLabel>{he ? 'השבוע' : 'This week'}</GroupLabel>
        <ThisWeek lang={lang} progress={progress} settings={settings} streak={streak} />
        <TrackWeekCard lang={lang} progress={progress} settings={settings} />
        <LastWeekSummary lang={lang} progress={progress} settings={settings} />
        {extra}
        {links && <nav className="pv-links" aria-label={he ? 'עוד' : 'More'}>{links}</nav>}
      </div>
    </div>
  );
}
