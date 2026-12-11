// The small charts inside the places (docs/SPEC-PROGRESS-CHARTS.md §2 "small charts inside the places", §5): the same
// snapshot data, compact —
// - an item's page: its tempo over time with the target line and a ceiling marker where it plateaued;
// - a key page: how much of the key is closed, over time;
// - the weekly ring (this week's minutes against last week's, ▲/▼);
// - Progress › Overview, once a week: the weekly summary, last week's recap (owner 2026-12-11).
// The §0 rules: one axis, a 2px line, names and numbers (never colour alone), hover / touch, LTR islands.

import { useEffect, useMemo, useRef, useState } from 'react';
import { withResultMinutes } from '../engine/resultMinutes';
import type { ItemState } from '../engine/drills/types';
import type { Snapshot } from '../engine/snapshot';
import { weekTiles, weeklySummary, type Point } from '../engine/progressSeries';
import { loadSnapshots } from '../storage/snapshots';
import { areaColor } from '../engine/areaColors';
import { SmallLine, useDark } from './ProgressOverTime';
import { WeeklyRing } from './OverTimeCharts';
import { Card, Close, Stats, type StatItem } from './kit';
import { rangeLabel } from './kit/charts/format';
import '../progress-time.css';
import { intlTag } from '../i18n/translate';
import { localDayOf } from '../engine/localDay';

type Lang = 'he' | 'en';
const fmtDay = (d: string, lang: Lang) => new Date(d + 'T00:00:00Z').toLocaleDateString(intlTag(lang === 'he' ? 'he' : 'en', 'en-GB'), { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** The snapshots on this device (given in tests). 2026-12-05: with the synced results' minutes laid over (the same
 *  source as Progress → Over time, engine/resultMinutes) — Today's week ring and summary read what the device measured
 *  alone, so practice on another device (or before this device's snapshots) showed as a flat 0. */
function useSnaps(given?: Record<string, Snapshot>, resultMinutes?: Record<string, Record<string, number>>): Record<string, Snapshot> | null {
  const [stored, setAll] = useState<Record<string, Snapshot> | null>(given ?? null);
  useEffect(() => {
    if (given) return setAll(given);
    let alive = true;
    void loadSnapshots().then((x) => alive && setAll(x));
    return () => {
      alive = false;
    };
  }, [given]);
  return useMemo(() => (stored && resultMinutes ? withResultMinutes(stored, resultMinutes) : stored), [stored, resultMinutes]);
}

/** Minutes a day (every kind), each of the last `n` calendar days — a day without a snapshot is a real 0. */
export function dailyMinutes(all: Record<string, Snapshot>, today: string, n = 14): Point[] {
  const out: Point[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(new Date(today + 'T00:00:00Z').getTime() - i * 86400000).toISOString().slice(0, 10);
    const s = all[d];
    out.push({ day: d, v: s ? Math.round(Object.values(s.minutes ?? {}).reduce((a, b) => a + b, 0)) : 0 });
  }
  return out;
}

/** An item's best clean tempo per day, oldest first. */
export function itemTempoPoints(st: Pick<ItemState, 'history'>): Point[] {
  const best = new Map<string, number>();
  for (const h of st.history ?? []) best.set(localDayOf(h.at), Math.max(best.get(localDayOf(h.at)) ?? 0, h.bpm));
  return [...best.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([day, v]) => ({ day, v }));
}

/** The item page's small chart: the best clean tempo per day, the target (dashed) and the coach's ceiling (dotted). */
export function ItemTempoChart({ item, lang }: { item: ItemState; lang: Lang }) {
  const he = lang === 'he';
  const dark = useDark();
  const [hover, setHover] = useState<number | null>(null);
  const ref = useRef<SVGSVGElement>(null);
  const pts = itemTempoPoints(item);
  const target = item.targetBpm ?? 0;
  const ceiling = item.ceiling?.bpm ?? null;
  if (pts.length < 2) return <p className="pt-empty">{he ? 'הגרף יופיע אחרי שני ימי נגינה' : 'The chart appears after two days of takes'}</p>;
  const color = areaColor('technique', dark ? 'dark' : 'light');
  const w = 300, h = 110, pad = { l: 32, r: 44, t: 10, b: 20 };
  const vs = [...pts.map((p) => p.v), ...(target ? [target] : []), ...(ceiling ? [ceiling] : [])];
  const min = Math.max(0, Math.min(...vs) - 4), max = Math.max(...vs) + 4;
  const x = (i: number) => pad.l + (i / (pts.length - 1)) * (w - pad.l - pad.r);
  const y = (v: number) => h - pad.b - ((v - min) / (max - min || 1)) * (h - pad.t - pad.b);
  const pick = (cx: number) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    const vx = ((cx - r.left) / r.width) * w;
    let b = 0;
    pts.forEach((_, i) => Math.abs(x(i) - vx) < Math.abs(x(b) - vx) && (b = i));
    setHover(b);
  };
  const hp = hover !== null ? pts[hover] : pts[pts.length - 1];
  return (
    <section className="pt-card it-tempo" aria-label={he ? 'טמפו לאורך זמן' : 'Tempo over time'} data-item-tempo={item.itemId}>
      <div className="pt-card-head">
        <h3>{he ? 'טמפו לאורך זמן' : 'Tempo over time'}</h3>
      </div>
      <div className="pt-chart" dir="ltr">
        <svg ref={ref} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`${he ? 'טמפו' : 'Tempo'} ${pts[0].v} → ${pts[pts.length - 1].v}${target ? `, ${he ? 'יעד' : 'target'} ${target}` : ''}${ceiling ? `, ${he ? 'תקרה' : 'ceiling'} ${ceiling}` : ''}`} onPointerMove={(e) => pick(e.clientX)} onPointerDown={(e) => pick(e.clientX)} onPointerLeave={() => setHover(null)}>
          <line x1={pad.l} x2={w - pad.r} y1={h - pad.b} y2={h - pad.b} className="tg-axis" />
          <text x={pad.l - 4} y={y(max) + 4} className="tg-tick" textAnchor="end">{Math.round(max)}</text>
          <text x={pad.l - 4} y={y(min) + 4} className="tg-tick" textAnchor="end">{Math.round(min)}</text>
          {target > 0 && (
            <g data-item-target={target}>
              <line x1={pad.l} x2={w - pad.r} y1={y(target)} y2={y(target)} className="pt-target" />
              <text x={w - pad.r + 3} y={y(target) + 3} className="tg-tick">{he ? `יעד ${target}` : `target ${target}`}</text>
            </g>
          )}
          {ceiling !== null && (
            <g data-item-ceiling={ceiling}>
              <line x1={pad.l} x2={w - pad.r} y1={y(ceiling)} y2={y(ceiling)} className="it-ceiling" />
              <text x={w - pad.r + 3} y={y(ceiling) + 3} className="tg-tick">{he ? `תקרה ${ceiling}` : `ceiling ${ceiling}`}</text>
            </g>
          )}
          <path d={pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.v).toFixed(1)}`).join(' ')} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          <text x={x(0)} y={h - 5} className="tg-tick">{fmtDay(pts[0].day, lang)}</text>
          <text x={x(pts.length - 1)} y={h - 5} className="tg-tick" textAnchor="end">{fmtDay(pts[pts.length - 1].day, lang)}</text>
          {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={h - pad.b} className="tg-cross" />}
          <circle cx={x(hover ?? pts.length - 1)} cy={y(hp.v)} r={4} fill={color} stroke="var(--card)" strokeWidth={2} />
        </svg>
        <div className="pt-hovertable" role="status">
          <b>{fmtDay(hp.day, lang)}</b>
          <span dir="ltr">♩ {hp.v}</span>
        </div>
      </div>
    </section>
  );
}

/** The key page's line: the share of the key's played items that are closed, over the snapshots (§2). */
export function KeyClosedLine({ root, lang, name, snapshots }: { root: number; lang: Lang; name: string; snapshots?: Record<string, Snapshot> }) {
  const all = useSnaps(snapshots);
  const dark = useDark();
  if (!all) return null;
  const pts = Object.values(all)
    .filter((s) => s.keys[root] !== undefined)
    .sort((a, b) => a.day.localeCompare(b.day))
    .slice(-90)
    .map((s) => ({ day: s.day, v: s.keys[root] }));
  if (pts.length < 2) return null;
  return (
    <section className="pt-card" aria-label={lang === 'he' ? 'כמה מהסולם נסגר' : 'How much of the key is closed'} data-key-line={root}>
      <div className="pt-card-head">
        <h3>{lang === 'he' ? 'כמה מהסולם נסגר' : 'How much of the key is closed'}</h3>
      </div>
      <SmallLine pts={pts} color={areaColor('technique', dark ? 'dark' : 'light')} name={name} lang={lang} fmt={(v) => `${Math.round(v * 100)}%`} lo={0} hi={1} />
    </section>
  );
}

/** The local day (YYYY-MM-DD). */
const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Today's small weekly ring: this week's minutes against last week's, with ▲/▼ (§2 "Today"). */
export function WeeklyRingTile({ lang, today = localDay(), snapshots, onOpen, resultMinutes }: { lang: Lang; today?: string; snapshots?: Record<string, Snapshot>; onOpen?: () => void; /** The synced results' minutes per day and kind (as Progress reads them). */ resultMinutes?: Record<string, Record<string, number>> }) {
  const all = useSnaps(snapshots, resultMinutes);
  if (!all || !Object.keys(all).length) return null;
  const m = weekTiles(all, today).find((t) => t.id === 'minutes')!;
  // no discouraging zeros: a week without practice yet shows no "0" tile
  if (m.now <= 0) return null;
  const label = lang === 'he' ? 'דקות השבוע' : 'Minutes this week';
  return (
    <button type="button" className="tc-card st-stat st-week" onClick={onOpen} data-today-week="1">
      <small>{label}</small>
      <WeeklyRing now={m.now} prev={m.prev} lang={lang} label={label}>
        <b dir="ltr">{m.now}</b>
      </WeeklyRing>
    </button>
  );
}

const WEEK_KEY = 'tt.weekSummarySeen';
const seenWeek = (): string | null => {
  try {
    return localStorage.getItem(WEEK_KEY);
  } catch {
    return null;
  }
};
/** The gain sentence: the area's name (English, Latin) in its own LTR isolate, the sentence in the UI's direction. */
function SummaryLine({ sentence, name, he }: { sentence: string; name: string; he: boolean }) {
  const lead = `${name}:`;
  return (
    <p className="pv-wsum-line" dir={he ? 'rtl' : 'ltr'}>
      {sentence.startsWith(lead) ? (
        <>
          <bdi dir={/[A-Za-z]/.test(name) ? 'ltr' : 'auto'}>{name}</bdi>
          {sentence.slice(name.length)}
        </>
      ) : (
        sentence
      )}
    </p>
  );
}
const shiftDay = (day: string, n: number) => new Date(Date.parse(day + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10);

/** Last week's figures from the one week source (progressTime.learnerWeek on the day before this week's start). */
export interface LastWeekFigures {
  /** Total ms last week (in the app and away). */
  ms: number;
  /** Practice days last week. */
  days: number;
  /** The week before's total ms (the gain is shown only when up). */
  prevMs: number;
}

/**
 * The weekly summary (SPEC-PROGRESS-CHARTS §5), restored on Progress › Overview under "This week" (owner 2026-12-11; it
 * had been unrendered since the Today cards left). Once a week: the recap of LAST week, shown from the learner's week
 * start until closed (the seen week is kept on the device, `tt.weekSummarySeen` = this week's start), and only after a
 * week with practice (no discouraging zeros). In the kit's language (Card, Stats, Close): the week in levels first, then
 * last week's Minutes / Days (from the same source as This week, so one number per fact; left out while This week is
 * already showing last week) and Closed, then the one gain sentence (the largest change, never a drop). The 14-day line
 * is gone: This week's columns and Time's charts draw the days.
 */
export function WeeklySummaryCard({ lang, areaName, weekStart, last, planned, numbers = true, snapshots, force = false, levelLine, resultMinutes }: { lang: Lang; areaName: (a: string) => string; /** This week's first day (the learner's week start). */ weekStart: string; /** Last week's figures (null: none measured). */ last: LastWeekFigures | null; /** Planned practice days a week (the pace). */ planned?: number; /** Show Minutes / Days (false while This week already shows last week). */ numbers?: boolean; snapshots?: Record<string, Snapshot>; /** Tests: show regardless of the week already seen. */ force?: boolean; /** PM §6.22: the week in levels (a level-up, else the nearest promotion) — first on the card. */ levelLine?: React.ReactNode; /** The synced results' minutes per day and kind (as Progress reads them). */ resultMinutes?: Record<string, Record<string, number>> }) {
  const all = useSnaps(snapshots, resultMinutes);
  const [hidden, setHidden] = useState(() => !force && seenWeek() === weekStart);
  if (!all || hidden || !last || last.ms < 60_000) return null;
  const he = lang === 'he';
  const end = shiftDay(weekStart, -1);
  const s = weeklySummary(all, end, areaName, lang, 'last');
  const closed = s.tiles.find((t) => t.id === 'closed')?.now ?? 0;
  const close = () => {
    setHidden(true);
    try {
      localStorage.setItem(WEEK_KEY, weekStart);
    } catch {
      /* not remembered: it shows again next visit this week */
    }
  };
  const min = Math.max(1, Math.round(last.ms / 60000));
  const up = last.prevMs > 0 ? min - Math.max(1, Math.round(last.prevMs / 60000)) : 0;
  const items: StatItem[] = [
    ...(numbers
      ? [
          { id: 'min', label: he ? 'דקות' : 'Minutes', value: <bdi dir="ltr">{min}</bdi>, delta: up > 0 ? (he ? <><bdi dir="ltr">+{up}</bdi> מול השבוע שלפניו</> : `+${up} vs the week before`) : undefined },
          { id: 'days', label: he ? 'ימים' : 'Days', value: <bdi dir="ltr">{last.days}</bdi>, delta: planned ? (he ? `מתוך ${planned} מתוכננים` : `of ${planned} planned`) : undefined },
        ]
      : []),
    // no discouraging zeros: a week that closed nothing leaves the figure out
    ...(closed > 0 ? [{ id: 'closed', label: he ? 'נסגרו' : 'Closed', value: <bdi dir="ltr">{closed}</bdi> }] : []),
  ];
  const c = s.change;
  if (!items.length && !c && !levelLine) return null;
  return (
    <Card className="pv-wsum" title={he ? 'סיכום השבוע שעבר' : 'Last week in summary'} caption={rangeLabel(shiftDay(weekStart, -7), end, lang)} trailing={<Close lang={lang} onClick={close} />} data-weekly-summary={c ? `${c.kind}:${c.area}` : 'none'}>
      {levelLine}
      {items.length > 0 && <Stats items={items} />}
      {c && <SummaryLine sentence={s.sentence} name={areaName(c.area)} he={he} />}
    </Card>
  );
}
