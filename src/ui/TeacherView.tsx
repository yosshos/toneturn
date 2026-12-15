// The teacher view, phase 1 (docs/SPEC-TEACHER-VIEW.md v32.5 §3, §5): four routes inside Community › Class —
// class/today (overview, attention order), class/student/:id (header + Week / Calendar), class/review, and
// class/settings/:class (the class tools). Each restores after Back or a reload (the address holds the route). Wide
// screens (≥ 1024 px) show the list beside the page, and Week beside Calendar. No emoji, small icon buttons, text
// status tags, numbers dir="ltr", names in <bdi>; counts appear only when > 0.

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { TeachingClass } from '../cloud/classes';
import { setClassWeek } from '../cloud/classes';
import { assignState, classDetail, teacherStudent, type AssignItem, type ClassDetail } from '../cloud/teacher';
import {
  attentionOrder,
  balanceLine,
  closedInWindow,
  courseChips,
  daySheet,
  dayInZone,
  dayLabel,
  dowInZone,
  heatmap,
  movedLine,
  overviewWindow,
  profileLine,
  rhythmLine,
  rowLine,
  statusOf,
  statusText,
  stripCells,
  tvBase,
  tvHash,
  tvRouteOf,
  tvText,
  windowLabel,
  z1Layout,
  z1Sentence,
  type TeacherStudent,
  type TvRoute,
  type TvRow,
  type TvWindow,
  type WindowMode,
} from '../engine/teacherView';
import type { Strings } from '../i18n/strings';
import { Icon } from './icons';
import { GradingInbox, itemTitle } from './TeacherLoop';
import { drillItemName } from './ClassCharts';
import { ClassBoardCard } from './lazyScreens';
import { courseOf } from '../engine/courses';
import { TeacherRepPanel } from './TeacherRep';

type Lang = 'he' | 'en';
const localTz = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
const MODE_KEY = 'tt.tv.window';
const ZOOM_KEY = 'tt.tv.zoom';
const readSession = (k: string, d: string) => {
  try {
    return sessionStorage.getItem(k) ?? d;
  } catch {
    return d;
  }
};
const writeSession = (k: string, v: string) => {
  try {
    sessionStorage.setItem(k, v);
  } catch {
    /* private mode: the choice lasts this visit */
  }
};

const STATE_WORD: Record<ReturnType<typeof assignState>, { en: string; he: string }> = {
  open: { en: 'Not opened yet', he: 'עוד לא נפתח' },
  again: { en: 'Again', he: 'שוב' },
  sent: { en: 'Sent', he: 'נשלח' },
  passed: { en: 'Passed', he: 'עבר' },
};

/** The route from the address, kept in step with Back / Forward. */
function useTvRoute(): [TvRoute, (r: TvRoute, replace?: boolean) => void] {
  const [r, setR] = useState<TvRoute>(() => tvRouteOf(location.hash));
  useEffect(() => {
    const on = () => setR(tvRouteOf(location.hash));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const go = useCallback((next: TvRoute, replace = false) => {
    const h = tvHash(tvBase(location.hash), next);
    if (replace) history.replaceState(history.state, '', h);
    else if (location.hash !== h) location.hash = h.slice(1);
    setR(next);
  }, []);
  return [r, go];
}

export function TeacherView({ t, lang, classes, weekStart, settingsFor, reload, children, byName }: { t: Strings; lang: Lang; classes: TeachingClass[]; weekStart: number; /** P7: the teacher's name on a mark the student sees ("Your teacher (Dana)"). */ byName?: string; /** The rest of the class screen (join, own assignments, create), under the overview only. */ children?: ReactNode; /** The class tools (code, median, board, plans, assign form, students, delete). */ settingsFor: (c: TeachingClass) => ReactNode; reload: () => void }) {
  const [route, go] = useTvRoute();
  const tz = localTz();
  const today = dayInZone(new Date(), tz);
  const todayDow = dowInZone(new Date(), tz);
  const [mode, setMode] = useState<WindowMode>(() => (readSession(MODE_KEY, 'lesson') === '4w' ? '4w' : 'lesson'));
  const pickMode = (m: WindowMode) => (setMode(m), writeSession(MODE_KEY, m));

  // R6: the teacher's client writes its zone and week start into each class whenever either differs
  const wrote = useRef(new Set<string>());
  useEffect(() => {
    for (const c of classes)
      if ((c.weekTz !== tz || c.weekStart !== weekStart) && !wrote.current.has(c.id)) {
        wrote.current.add(c.id);
        void setClassWeek(c.id, tz, weekStart).catch(() => {});
      }
  }, [classes, tz, weekStart]);

  const [details, setDetails] = useState<Record<string, ClassDetail>>({});
  const loadDetail = useCallback((id: string) => void classDetail(id).then((d) => setDetails((x) => ({ ...x, [id]: d })), () => {}), []);

  const studentClass = route.v === 'student' ? classes.find((c) => c.rows.some((r) => r.userId === route.id)) : undefined;
  const settingsClass = route.v === 'settings' ? classes.find((c) => c.id === route.id) : undefined;
  // a route whose student or class is gone (left, deleted) falls back to the overview
  useEffect(() => {
    if ((route.v === 'student' && !studentClass) || (route.v === 'settings' && !settingsClass)) go({ v: 'today' }, true);
  }, [route, studentClass, settingsClass, go]);
  useEffect(() => {
    if (studentClass && !details[studentClass.id]) loadDetail(studentClass.id);
    if (route.v === 'review') for (const c of classes) if (!details[c.id]) loadDetail(c.id);
  }, [route.v, studentClass, classes, details, loadDetail]);

  const waiting = classes.reduce((a, c) => a + c.rows.reduce((b, r) => b + (r.status !== 'paused' ? r.waiting : 0), 0), 0);
  const nav = (
    <nav className="tv-nav" aria-label={tvText('today', lang)}>
      <button className={`tv-tab${route.v === 'today' || route.v === 'student' ? ' on' : ''}`} onClick={() => go({ v: 'today' })} data-tv-nav="today">
        {tvText('today', lang)}
      </button>
      <button className={`tv-tab${route.v === 'review' ? ' on' : ''}`} onClick={() => go({ v: 'review' })} data-tv-nav="review">
        {tvText('review', lang)}
        {waiting > 0 && (
          <span className="tv-count" dir="ltr">
            {waiting}
          </span>
        )}
      </button>
    </nav>
  );

  if (route.v === 'settings' && settingsClass)
    return (
      <section className="tv tv-settings" data-tv-route="settings">
        <div className="tv-pagehead">
          <button className="icon-btn" onClick={() => go({ v: 'today' })} aria-label={tvText('backToClass', lang)}>
            <Icon k="back" />
          </button>
          <h2>
            <bdi>{settingsClass.name}</bdi> · {tvText('settings', lang)}
          </h2>
        </div>
        {settingsFor(settingsClass)}
      </section>
    );

  if (route.v === 'review')
    return (
      <section className="tv" data-tv-route="review">
        {nav}
        {classes.map((c) => {
          const d = details[c.id];
          return (
            <div key={c.id} className="set-card tv-review">
              <h3>
                <bdi>{c.name}</bdi>
              </h3>
              {!d ? <SkeletonRows n={2} /> : d.assignments.some((a) => a.submissions.length) ? <GradingInbox detail={d} lang={lang} t={t} onChanged={() => (loadDetail(c.id), reload())} /> : <p className="field-hint">{tvText('nothingToReview', lang)}</p>}
            </div>
          );
        })}
      </section>
    );

  const list = (
    <div className="tv-list" data-tv-list="1">
      <div className="tv-chips" role="group">
        {(['lesson', '4w'] as const).map((m) => (
          <button key={m} className={`chip${mode === m ? ' on' : ''}`} aria-pressed={mode === m} onClick={() => pickMode(m)} data-tv-window={m}>
            {m === 'lesson' ? tvText('sinceLesson', lang) : tvText('fourWeeks', lang)}
          </button>
        ))}
      </div>
      {classes.map((c) => (
        <ClassOverview key={c.id} c={c} lang={lang} today={today} todayDow={todayDow} mode={mode} selected={route.v === 'student' ? route.id : null} onOpen={(id) => go({ v: 'student', id })} onSettings={() => go({ v: 'settings', id: c.id })} />
      ))}
    </div>
  );

  const row = studentClass?.rows.find((r) => route.v === 'student' && r.userId === route.id);
  return (
    <section className={`tv${row ? ' tv-has-page' : ''}`} data-tv-route={row ? 'student' : 'today'}>
      {nav}
      <div className="tv-split">
        {list}
        {row && studentClass && (
          <StudentPage key={row.userId} row={row} detail={details[studentClass.id]} lang={lang} t={t} today={today} mode={mode} weekStart={weekStart} byName={byName ?? ''} onBack={() => go({ v: 'today' })} onAssign={() => go({ v: 'settings', id: studentClass.id })} />
        )}
      </div>
      {!row && children}
    </section>
  );
}

function SkeletonRows({ n }: { n: number }) {
  return (
    <div className="tv-skeleton" aria-busy="true">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="tv-skel-row" />
      ))}
    </div>
  );
}

function ClassOverview({ c, lang, today, todayDow, mode, selected, onOpen, onSettings }: { c: TeachingClass; lang: Lang; today: string; todayDow: number; mode: WindowMode; selected: string | null; onOpen: (id: string) => void; onSettings: () => void }) {
  const [copied, setCopied] = useState(false);
  const rows = c.rows.filter((r) => r.readable && r.status !== 'left');
  const ordered = useMemo(() => attentionOrder(rows, today, todayDow, overviewWindow(today, null, mode)), [rows, today, todayDow, mode]);
  const copy = () => void navigator.clipboard?.writeText(c.code).then(() => (setCopied(true), setTimeout(() => setCopied(false), 1500)), () => {});
  return (
    <div className="set-card tv-class" data-tv-class={c.id}>
      <div className="tv-classhead">
        <h3>
          <bdi>{c.name}</bdi> <span className="tag-mark">{c.kind === 'studio' ? (lang === 'he' ? 'סטודיו' : 'Studio') : lang === 'he' ? 'קבוצה' : 'Group'}</span>
        </h3>
        <button className="icon-btn" onClick={onSettings} aria-label={tvText('settings', lang)} title={tvText('settings', lang)} data-tv-settings={c.id}>
          <Icon k="settings" />
        </button>
      </div>
      {rows.length === 0 ? (
        <div className="tv-empty" data-tv-empty="students">
          <p className="field-hint">{tvText('noStudents', lang)}</p>
          <div className="join-row">
            <b dir="ltr" className="class-code">
              {c.code}
            </b>
            <button className="btn ghost small" onClick={copy}>
              {copied ? tvText('copied', lang) : tvText('copy', lang)}
            </button>
          </div>
        </div>
      ) : (
        <ul className="tv-rows">
          {ordered.map((r) => (
            <StudentRowView key={r.userId} r={r} lang={lang} today={today} w={overviewWindow(today, r.lessonDow, mode)} on={selected === r.userId} onOpen={() => onOpen(r.userId)} />
          ))}
        </ul>
      )}
      {c.kind !== 'studio' && rows.length > 0 && <ClassBoardCard lang={lang} classId={c.id} teacher />}
    </div>
  );
}

function StudentRowView({ r, lang, today, w, on, onOpen }: { r: TvRow; lang: Lang; today: string; w: TvWindow; on: boolean; onOpen: () => void }) {
  const st = statusOf(r, today, w);
  const chips = courseChips(r.courseLevels, lang);
  const flag = r.status !== 'paused' && r.waiting > 0 ? tvText('review', lang) : null;
  return (
    <li>
      <button className={`tv-row${on ? ' on' : ''}`} onClick={onOpen} data-tv-row={r.userId} data-tv-status={st.id}>
        <span className="tv-row1">
          <bdi className="tv-name">{r.name}</bdi>
          <span className={`tv-status s-${st.id}`}>{statusText(st, lang, (id) => drillItemName(id, lang))}</span>
          {flag && <span className="tv-flag">{flag}</span>}
        </span>
        {chips.length > 0 && (
          <span className="tv-levels">
            {chips.map((x) => (
              <span key={x.course} data-tv-course={x.course} data-tv-tracks={x.tracks?.join(',')}>
                {x.text}
              </span>
            ))}
          </span>
        )}
        <span className="tv-row2">
          <Strip cells={stripCells(r, today)} />
          <small className="tv-line">{rowLine(r, w, lang)}</small>
        </span>
      </button>
    </li>
  );
}

function Strip({ cells }: { cells: ReturnType<typeof stripCells> }) {
  return (
    <span className="tv-strip" aria-hidden="true">
      {cells.map((c) => (
        <i key={c.day} className={`d-${c.state}`} />
      ))}
    </span>
  );
}

// ---------------------------------------------------------------- the student page

const cache = new Map<string, TeacherStudent>();

type Zoom = 'week' | 'calendar' | 'pieces';
const ZOOMS: readonly Zoom[] = ['week', 'calendar', 'pieces'];
const zoomWord = (z: Zoom, lang: Lang) => (z === 'week' ? tvText('zoomWeek', lang) : z === 'calendar' ? tvText('zoomCalendar', lang) : lang === 'he' ? 'יצירות' : 'Pieces');

function StudentPage({ row, detail, lang, t, today, mode, weekStart, onBack, onAssign, byName }: { row: TvRow; detail?: ClassDetail; lang: Lang; t: Strings; today: string; mode: WindowMode; weekStart: number; onBack: () => void; onAssign: () => void; byName: string }) {
  const [data, setData] = useState<TeacherStudent | null>(() => cache.get(row.userId) ?? null);
  const [err, setErr] = useState(false);
  const [zoom, setZoom] = useState<Zoom>(() => {
    const z = readSession(ZOOM_KEY, 'week');
    return (ZOOMS as readonly string[]).includes(z) ? (z as Zoom) : 'week';
  });
  const pickZoom = (z: Zoom) => (setZoom(z), writeSession(ZOOM_KEY, z));
  const load = useCallback(() => {
    setErr(false);
    void teacherStudent(row.userId, null).then(
      (d) => (cache.set(row.userId, d), setData(d)),
      () => setErr(true),
    );
  }, [row.userId]);
  useEffect(load, [load]);
  const w = overviewWindow(today, row.lessonDow, mode);
  const st = statusOf(row, today, w);
  const chips = courseChips(data?.levels ?? row.courseLevels, lang);
  const prof = profileLine(data?.profile ?? row, lang, t.leagueTiers);
  return (
    <article className={`tv-page z-${zoom}`} data-tv-page={row.userId} aria-label={row.name}>
      <header className="tv-head">
        <div className="tv-head1">
          <button className="icon-btn tv-back" onClick={onBack} aria-label={tvText('backToClass', lang)}>
            <Icon k="back" />
          </button>
          <h2>
            <bdi>{row.name}</bdi>
          </h2>
          <span className={`tv-status s-${st.id}`}>{statusText(st, lang, (id) => drillItemName(id, lang))}</span>
        </div>
        {chips.length > 0 && (
          <div className="tv-head2" data-tv-levels="1">
            {chips.map((x) => (
              <span key={x.course} className="tv-chip">
                {x.text}
              </span>
            ))}
          </div>
        )}
        {prof && <small className="tv-head3">{prof}</small>}
        <div className="tv-zoom" role="tablist">
          {ZOOMS.map((z) => (
            <button key={z} role="tab" aria-selected={zoom === z} className={`tv-tab${zoom === z ? ' on' : ''}`} onClick={() => pickZoom(z)} data-tv-zoom={z}>
              {zoomWord(z, lang)}
            </button>
          ))}
        </div>
      </header>
      {err && (
        <p className="form-error tv-err" role="alert">
          {tvText('loadError', lang)}{' '}
          <button className="link" onClick={load}>
            {tvText('retry', lang)}
          </button>
        </p>
      )}
      {!data ? (
        !err && <SkeletonRows n={4} />
      ) : !data.days.length && !data.sessions.length ? (
        <p className="field-hint" data-tv-empty="data">
          {tvText('noData', lang)}
        </p>
      ) : (
        <div className={`tv-zooms z-${zoom}`}>
          <WeekZoom data={data} row={row} detail={detail} w={w} lang={lang} t={t} onAssign={onAssign} />
          <CalendarZoom data={data} row={row} today={today} weekStart={weekStart} lang={lang} />
        </div>
      )}
      {data && (
        <section className="tv-z3" data-tv-zoom-panel="pieces" aria-label={zoomWord('pieces', lang)}>
          <TeacherRepPanel studentId={row.userId} data={data} lang={lang} byName={byName} />
        </section>
      )}
    </article>
  );
}

export function WeekZoom({ data, row, detail, w, lang, t, onAssign }: { data: TeacherStudent; row: TvRow; detail?: ClassDetail; w: TvWindow; lang: Lang; t: Strings; onAssign: () => void }) {
  const inW = data.days.filter((d) => d.day >= w.from && d.day <= w.to);
  const mine: AssignItem[] = (detail?.assignments ?? []).filter((a) => !a.archivedAt && (!a.studentId || a.studentId === row.userId));
  const states = mine.map((a) => ({ a, s: assignState(a, a.submissions.filter((s) => s.userId === row.userId)) }));
  const sentence = z1Sentence(
    { days: inW.filter((d) => d.practised).length, minutes: inW.reduce((s, d) => s + d.minutes, 0), unknown: inW.some((d) => d.unknownRows > 0), self: inW.reduce((s, d) => s + d.selfMinutes, 0), passed: states.filter((x) => x.s === 'passed').length, total: states.length, lastDay: row.lastPracticeDay, floorDay: data.enrolment.floorDay },
    lang,
  );
  const moved = movedLine(data.levels, closedInWindow(data.snapshots, w), w, lang);
  const balance = balanceLine(data.days, w, lang);
  const blocks = new Set(z1Layout({ sentence, assignments: states.length, moved, balance, lastLesson: null }).map((b) => b.id));
  const open = [...states].sort((x, y) => Number(x.s === 'passed') - Number(y.s === 'passed'));
  return (
    <section className="tv-z1" data-tv-zoom-panel="week" aria-label={tvText('zoomWeek', lang)}>
      <small className="tv-window">{windowLabel(w, lang)}</small>
      <p className="tv-sentence">{sentence}</p>
      {blocks.has('assignments') && (
        <ul className="tv-assign">
          {open.slice(0, 2).map(({ a, s }) => (
            <li key={a.id}>
              <span className="tv-ell">{itemTitle(a, lang, t)}</span>
              <small>{STATE_WORD[s][lang]}</small>
            </li>
          ))}
          {open.length > 2 && <li className="tv-more">{tvText('more', lang, { n: open.length - 2 })}</li>}
        </ul>
      )}
      {blocks.has('moved') && moved && <p className="tv-one">{moved}</p>}
      {blocks.has('balance') && balance && <p className="tv-one">{balance}</p>}
      <button className="btn ghost small" onClick={onAssign} data-tv-assign="1">
        <Icon k="plus" /> {tvText('assign', lang)}
      </button>
    </section>
  );
}

export function CalendarZoom({ data, row, today, weekStart, lang }: { data: TeacherStudent; row: TvRow; today: string; weekStart: number; lang: Lang }) {
  const [open, setOpen] = useState<string | null>(null);
  const floor = data.enrolment.floorDay;
  const lessonDow = data.enrolment.lessonDow;
  const weeks = heatmap(data.days, today, floor, lessonDow, weekStart);
  const max = Math.max(1, ...data.days.map((d) => d.minutes));
  const rhythm = rhythmLine(data.days, today, floor, lessonDow, lang, row.lastPracticeDay);
  const sheet = open ? daySheet(data, open) : null;
  return (
    <section className="tv-z2" data-tv-zoom-panel="calendar" aria-label={tvText('zoomCalendar', lang)}>
      <div className="tv-heat" role="grid" dir="ltr">
        {weeks.map((wk, i) => (
          <div key={i} className="tv-heat-col" role="row">
            {wk.map((cell) => (
              <button
                key={cell.day}
                role="gridcell"
                className={`tv-cell c-${cell.state}${cell.lesson ? ' lesson' : ''}`}
                style={cell.state === 'data' ? { opacity: 0.45 + 0.55 * Math.min(1, cell.minutes / max) } : undefined}
                disabled={cell.state === 'before'}
                aria-label={`${dayLabel(cell.day, lang)}${cell.state === 'data' ? ` · ${tvText('legendDay', lang)}` : cell.state === 'none' ? ' · –' : ''}`}
                onClick={() => setOpen(cell.day)}
              >
                {cell.state === 'none' ? '–' : ''}
              </button>
            ))}
          </div>
        ))}
      </div>
      <p className="tv-legend">
        <span>
          <i className="tv-cell c-data" /> {tvText('legendDay', lang)}
        </span>
        <span>{tvText('legendNone', lang)}</span>
        {floor && (
          <span>
            <i className="tv-cell c-before" /> {tvText('legendBefore', lang)}
          </span>
        )}
        {lessonDow != null && (
          <span>
            <i className="tv-cell lesson" /> {tvText('legendLesson', lang)}
          </span>
        )}
      </p>
      <p className="tv-rhythm">{rhythm}</p>
      {sheet && open && (
        <div className="tv-sheet" role="dialog" aria-label={dayLabel(open, lang)} data-tv-day={open}>
          <div className="tv-sheet-head">
            <b>{dayLabel(open, lang)}</b>
            <button className="icon-btn" onClick={() => setOpen(null)} aria-label={tvText('close', lang)}>
              <Icon k="close" />
            </button>
          </div>
          <div className="tv-sheet-body">
            {sheet.sessions.length === 0 && !sheet.tests.length && sheet.other < 1 && sheet.self < 1 && <p className="field-hint">{tvText('dayEmpty', lang)}</p>}
            <ul className="tv-sessions">
              {sheet.sessions.map((s, i) => (
                <li key={i}>
                  <b>{tvText(s.part, lang)}</b> · {tvText((['technique', 'improv', 'repertoire', 'ear', 'games'].includes(s.kind) ? s.kind : 'other') as 'other', lang)} ·{' '}
                  <span dir="ltr">{s.minutes >= 1 ? tvText('min', lang, { n: Math.round(s.minutes) }) : tvText('timeNotMeasured', lang)}</span>
                  {s.clean > 0 && <> · {tvText('clean', lang, { n: s.clean })}</>}
                </li>
              ))}
              {sheet.more > 0 && <li className="tv-more">{tvText('more', lang, { n: sheet.more })}</li>}
            </ul>
            {sheet.tests.map((x, i) => (
              <p key={i} className="tv-one">
                {tvText('levelTest', lang, { course: courseOf(x.course).short[lang] })}
              </p>
            ))}
            {sheet.other >= 1 && <p className="tv-one">{tvText('otherMeasured', lang, { n: sheet.other })}</p>}
            {sheet.self >= 1 && <p className="tv-one tv-self">{tvText('selfDay', lang, { n: sheet.self })}</p>}
          </div>
        </div>
      )}
    </section>
  );
}
