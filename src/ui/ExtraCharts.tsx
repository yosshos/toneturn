// Phase 8 charts (docs/SPEC-PROGRESS-CHARTS.md §0, §3, §4.1; BUILD-PLAN-2026-11 phase 8):
// - the burn-up per assignment: items closed out of the assignment's items, against a due-date marker;
// - the teacher's alerts with their small charts (a minutes line; a tempo line with the ceiling);
// The §0 rules: one y-axis; colour follows the entity (areaColors.ts); names beside the marks, a legend for two series;
// touch / hover tooltips; the time axis reads left → right (an LTR island); thin lines, no glow, no gradients.

import { tempoMark } from '../engine/drills/isoLatin';
import { useRef, useState } from 'react';
import { areaColor } from '../engine/areaColors';
import type { Burnup, Alert } from '../engine/burnup';
import { Card, SmallLine, useDark } from './ProgressOverTime';
import { intlTag } from '../i18n/translate';
import { countNoun } from '../engine/plural';

type Lang = 'he' | 'en';
const fmtDay = (d: string, lang: Lang) => new Date(d + 'T00:00:00Z').toLocaleDateString(intlTag(lang === 'he' ? 'he' : 'en', 'en-GB'), { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** The hue of an assignment by its kind (a technique level is technique, a chart or a phrase is improvisation …). */
export function assignHue(kind: string, dark = false): string {
  const area = kind === 'drill' ? 'technique' : kind === 'chart' || kind === 'phrase' ? 'improv' : kind === 'piece' ? 'repertoire' : 'byear';
  return areaColor(area, dark ? 'dark' : 'light');
}

/** One assignment's burn-up: the closed items over the days (one series), the total as a dashed line, the due day marked. */
export function BurnUpChart({ b, color, lang, title }: { b: Burnup; color: string; lang: Lang; title: string }) {
  const he = lang === 'he';
  const [hover, setHover] = useState<number | null>(null);
  const ref = useRef<SVGSVGElement>(null);
  const pts = b.pts;
  const w = 300, h = 96, pad = { l: 26, r: 10, t: 10, b: 18 };
  const n = Math.max(1, pts.length - 1);
  const x = (i: number) => pad.l + (i / n) * (w - pad.l - pad.r);
  const y = (v: number) => h - pad.b - (v / Math.max(1, b.total)) * (h - pad.t - pad.b);
  const dueI = b.due ? pts.findIndex((p) => p.day === b.due) : -1;
  // a step line: an item closed on a day lifts the line on that day
  const d = pts.map((p, i) => (i ? `L${x(i).toFixed(1)} ${y(pts[i - 1].v).toFixed(1)} L${x(i).toFixed(1)} ${y(p.v).toFixed(1)}` : `M${x(0).toFixed(1)} ${y(p.v).toFixed(1)}`)).join(' ');
  const pick = (cx: number) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r || !pts.length) return;
    const vx = ((cx - r.left) / r.width) * w;
    let best = 0;
    pts.forEach((_, i) => Math.abs(x(i) - vx) < Math.abs(x(best) - vx) && (best = i));
    setHover(best);
  };
  const hp = hover !== null ? pts[hover] : null;
  const label = he ? `${title}: ${b.done} מתוך ${b.total}${b.due ? `, עד ${fmtDay(b.due, lang)}` : ''}` : `${title}: ${b.done} of ${b.total}${b.due ? `, due ${fmtDay(b.due, lang)}` : ''}`;
  return (
    <div className="pt-chart bu-chart" dir="ltr" data-burnup={`${b.done}/${b.total}`}>
      <svg ref={ref} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label} onPointerMove={(e) => pick(e.clientX)} onPointerDown={(e) => pick(e.clientX)} onPointerLeave={() => setHover(null)}>
        <line x1={pad.l} x2={w - pad.r} y1={h - pad.b} y2={h - pad.b} className="tg-axis" />
        <line x1={pad.l} x2={w - pad.r} y1={y(b.total)} y2={y(b.total)} className="pt-target" />
        <text x={pad.l - 4} y={y(b.total) + 4} className="tg-tick" textAnchor="end">{b.total}</text>
        <text x={pad.l - 4} y={y(0) + 4} className="tg-tick" textAnchor="end">0</text>
        {dueI >= 0 && (
          <g data-burnup-due={b.due}>
            <line x1={x(dueI)} x2={x(dueI)} y1={pad.t} y2={h - pad.b} className="bu-due" />
            <text x={x(dueI)} y={pad.t - 1} className="tg-tick" textAnchor={dueI > n / 2 ? 'end' : 'start'}>{he ? 'עד' : 'due'}</text>
          </g>
        )}
        <text x={x(0)} y={h - 4} className="tg-tick">{fmtDay(b.start, lang)}</text>
        <text x={x(n)} y={h - 4} className="tg-tick" textAnchor="end">{fmtDay(b.end, lang)}</text>
        {pts.length > 1 && <path d={d} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />}
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={h - pad.b} className="tg-cross" />}
        <circle cx={x(hover ?? n)} cy={y((hp ?? pts[pts.length - 1] ?? { v: 0 }).v)} r={3.5} fill={color} stroke="var(--card)" strokeWidth={2} />
      </svg>
      {hp && hover !== null && (
        <div className="tg-tip" style={{ left: `${(x(hover) / w) * 100}%`, top: `${(y(hp.v) / h) * 100}%` }} role="status">
          <b>
            {hp.v}/{b.total}
          </b>
          <small>{fmtDay(hp.day, lang)}</small>
        </div>
      )}
    </div>
  );
}

/** A burn-up with its title line (the student's "From the teacher" list, the teacher's student view). */
export function BurnUpRow({ b, kind, title, lang }: { b: Burnup; kind: string; title: string; lang: Lang }) {
  const dark = useDark();
  const he = lang === 'he';
  return (
    <div className="bu-row" data-burnup-row={kind}>
      <span className="bu-name">
        <i style={{ background: assignHue(kind, dark) }} />
        {title}
        <small dir="ltr">
          {b.done}/{b.total}
        </small>
        {b.due && <small>{he ? `עד ${fmtDay(b.due, lang)}` : `due ${fmtDay(b.due, lang)}`}</small>}
      </span>
      <BurnUpChart b={b} color={assignHue(kind, dark)} lang={lang} title={title} />
    </div>
  );
}

/** The teacher's alerts for one student, each with its small chart (§4.1). */
export function AlertCards({ alerts, lang, who, itemName = (id) => id }: { alerts: Alert[]; lang: Lang; who?: string; itemName?: (id: string) => string }) {
  const dark = useDark();
  const he = lang === 'he';
  if (!alerts.length) return null;
  return (
    <Card lang={lang} title={`${who ? `${who} · ` : ''}${he ? 'דורש תשומת לב' : 'Needs attention'}`}>
      <div className="pt-multiples" data-alerts={alerts.length}>
        {alerts.map((a, i) =>
          a.kind === 'few-days' ? (
            <div key={i} className="pt-multiple" data-alert="few-days">
              <span className="pt-mname">
                <i style={{ background: areaColor('time', dark ? 'dark' : 'light') }} />
                {he ? `התאמנ/ה ${countNoun(a.days, 'ימים', 'he')} מתוך ${a.of}` : `Practiced ${countNoun(a.days, 'days', 'en')} out of ${a.of}`}
              </span>
              <SmallLine pts={a.pts} color={areaColor('time', dark ? 'dark' : 'light')} name={he ? 'דקות ביום' : 'Minutes a day'} lang={lang} lo={0} />
            </div>
          ) : (
            <div key={i} className="pt-multiple" data-alert="stuck">
              <span className="pt-mname">
                <i style={{ background: areaColor(a.item.area, dark ? 'dark' : 'light') }} />
                {he ? `תקוע/ה בגבול 3 אימונים: ${itemName(a.item.id)}` : `Stuck at the limit for 3 sessions: ${itemName(a.item.id)}`}
              </span>
              <SmallLine pts={a.item.pts.map((p) => ({ day: p.day, v: p.bpm }))} color={areaColor(a.item.area, dark ? 'dark' : 'light')} name={itemName(a.item.id)} lang={lang} fmt={(v) => `♩${Math.round(v)}`} target={a.item.ceiling} />
              <small className="pt-sub">{he ? `הקו המקווקו: התקרה ${tempoMark(a.item.ceiling, 'he')} · היעד ${tempoMark(a.item.target, 'he')}` : `Dashed line: the ceiling ♩${a.item.ceiling} · target ♩${a.item.target}`}</small>
            </div>
          ),
        )}
      </div>
    </Card>
  );
}
