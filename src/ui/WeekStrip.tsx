// DA §10 (the plan card's "This week" strip, one tap target) → the plan sheet → the skill-map row (§10 "Existing
// surfaces"), with §9.7's dose line under it. Minimal chrome: one row, small cells, an icon chevron; the sheet opens in
// place. Reads only the active course's week (weekStrip.ts).

import { Fragment, useState } from 'react';
import type { CourseId } from '../engine/courses';
import type { DoseLine, WeekStrip as Strip } from '../engine/weekStrip';
import { areaDef } from '../engine/areaMap';
import { AxisName } from './AxisName';
import { axisName } from './dailyPlan';
import { Icon } from './icons';
import { axisAria, axisRowText, doseText, stripHead, weekdayName, WS_TX } from './weekStripText';

type Lang = 'en' | 'he';

/** A string with one `{axis}` placeholder, the Latin AxisName in its place (translate="no", DA §9.7). */
function WithAxis({ text, course, axis }: { text: string; course: CourseId; axis: string }) {
  const [a, b] = text.split('{axis}');
  return (
    <>
      {a}
      <AxisName course={course} axis={axis} />
      {b ?? ''}
    </>
  );
}
const doseAxis = (d: DoseLine) => (d.kind === 'time' ? 'time' : 'touch');

/** The dose lines (§9.7), one quiet line; nothing when no dose is owed. */
export function DoseLines({ doses, course, lang }: { doses: DoseLine[]; course: CourseId; lang: Lang }) {
  const lines = doses.map((d) => ({ d, text: doseText(d, lang) })).filter((x): x is { d: DoseLine; text: string } => !!x.text);
  if (!lines.length) return null;
  return (
    <p className="wk-week-dose" dir="auto" data-week-dose={lines.map((x) => `${x.d.kind}:${x.d.state}`).join(' ')}>
      {lines.map((x, i) => (
        <Fragment key={x.d.kind}>
          {i > 0 && ' · '}
          <WithAxis text={x.text} course={course} axis={doseAxis(x.d)} />
        </Fragment>
      ))}
    </p>
  );
}

export function WeekStrip({ strip, course, lang, onOpenArea }: { strip: Strip; course: CourseId; lang: Lang; onOpenArea: (area: string | null) => void }) {
  const [open, setOpen] = useState(false);
  const tx = WS_TX[lang];
  const head = stripHead(strip, lang);
  // the plan card's own area names (its legend uses them), so a row reads as the block it counts
  const nameOf = (id: string) => axisName(course, id, lang);
  const aria = [head, ...strip.axes.map((a) => axisAria(a, nameOf(a.id), lang))].join('. ');
  const cell = (k: number, t: number, today: boolean) => (k >= t ? 'full' : k > 0 ? 'part' : today ? 'today' : '');
  return (
    <section className="wk-week" data-week-strip={course} data-week-k={strip.k} data-week-t={strip.t}>
      <button type="button" className="wk-week-bar" aria-expanded={open} aria-label={aria} onClick={() => setOpen((x) => !x)} data-week-open="1">
        <span className="wk-week-head" dir="auto">
          {head}
        </span>
        <span className="wk-week-cells" aria-hidden="true">
          {strip.axes.map((a) => (
            <i key={a.id} className={cell(a.k, a.t, a.today)} data-week-cell={a.id} />
          ))}
        </span>
        <Icon k={open ? 'up' : 'down'} size={12} />
      </button>
      <DoseLines doses={strip.doses} course={course} lang={lang} />
      {open && (
        <div className="wk-week-sheet" role="group" aria-label={tx.label} data-week-sheet="1">
          {/* the bar above already says "This week": the header is the week's days and a close button (fits 320 px) */}
          <div className="wk-week-sheet-h">
            <ol className="wk-week-days" aria-label={tx.days}>
              {strip.days.map((d) => (
                <li key={d.day} className={`${d.done ? 'done' : ''} ${d.today ? 'today' : ''}`.trim()} title={weekdayName(d.day, lang)} data-week-day={d.day} data-week-day-done={d.done ? '1' : '0'}>
                  {weekdayName(d.day, lang, 'narrow')}
                </li>
              ))}
            </ol>
            <button type="button" className="icon-btn" aria-label={tx.close} onClick={() => setOpen(false)} data-week-close="1">
              <Icon k="close" size={14} />
            </button>
          </div>
          <ul className="wk-week-rows">
            {strip.axes.map((a) => (
              <li key={a.id}>
                <button type="button" className="wk-week-row" onClick={() => onOpenArea(areaDef(course, a.id) ? a.id : null)} aria-label={`${axisAria(a, nameOf(a.id), lang)}. ${tx.open}`} data-week-row={a.id} data-week-row-k={a.k}>
                  <i className={cell(a.k, a.t, a.today)} aria-hidden="true" />
                  <span className="wk-week-row-t">
                    <span dir="auto">{nameOf(a.id)}</span>
                    <small dir="auto">{axisRowText(a, lang)}</small>
                  </span>
                  <Icon k="next" size={12} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
