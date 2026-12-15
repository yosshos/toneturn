// The error map (COURSE-FEEDBACK-UI §4.1, slice 3): one cell per bar, filled by the worst mark in the bar. A tap picks
// the bar to loop (tap a second bar for a range). LTR like the music; 44 px tap targets on an 18 px strip.

import type { Drill, TakeMetrics } from '../engine/drills/types';
import { markOf, worstMark, type NoteMark } from '../engine/noteMarks';
import { barOfBeat, drillBars } from '../engine/drills/slice';
import { tempoBand, thresholds } from '../engine/drills/analyze';

type Lang = 'en' | 'he';

/** Per bar: the worst mark of its notes (undefined: no notes in the bar). */
export function barMarks(drill: Drill, m: TakeMetrics): NoteMark[] {
  const n = drillBars(drill).length;
  const win = m.drum?.windowMs ?? thresholds(tempoBand(m.nps)).sd * 2;
  const per: NoteMark[][] = Array.from({ length: n }, () => []);
  for (const r of m.perNote) per[Math.min(n - 1, barOfBeat(drill, r.exp.beat))]?.push(markOf(r, win));
  return per.map((xs) => worstMark(xs));
}

/**
 * The bar to loop by default: the first bar with the worst mark (null when every bar is right). `touch` (touchBars): the
 * bars where a written mark was missed — offered when no note was wrong or off the beat.
 */
export function worstBar(marks: NoteMark[], touch?: boolean[]): number | null {
  for (const w of ['missed', 'wrong', 'late', 'early'] as const) {
    const i = marks.indexOf(w);
    if (i >= 0) return i;
  }
  const t = touch ? touch.indexOf(true) : -1;
  return t >= 0 ? t : null;
}

/** The legend of the hatched cells (owner 2026-12-15: every set of marks has a legend). */
const LEGEND = { en: 'Hatched: a written mark missed (staccato, dynamics, accent)', he: 'מקווקו: סימן כתוב שהוחמץ (סטקטו, עוצמה, הדגשה)' };

export function ErrorMap({ marks, touch, sel, onPick, lang }: { marks: NoteMark[]; /** Per bar: a written mark was missed in it (touchBars). A cell keeps its note colour and is hatched. */ touch?: boolean[]; sel: [number, number] | null; onPick: (bar: number) => void; lang: Lang }) {
  if (marks.length < 2) return null;
  const anyTouch = !!touch?.some(Boolean);
  return (
    <>
    <ol className="error-map" dir="ltr" aria-label={lang === 'he' ? 'מפת טעויות לפי תיבה' : 'mistakes by bar'} data-error-map={marks.length} style={{ ['--n' as string]: Math.min(marks.length, 16) }}>
      {marks.map((mk, i) => {
        const on = sel !== null && i >= sel[0] && i <= sel[1];
        return (
          <li key={i}>
            <button className={`em-cell ${mk ?? 'empty'} ${touch?.[i] ? 'touch' : ''} ${on ? 'sel' : ''}`} onClick={() => onPick(i)} aria-pressed={on} aria-label={`${lang === 'he' ? 'תיבה' : 'Bar'} ${i + 1}${mk && mk !== 'ok' ? ` · ${mk}` : ''}${touch?.[i] ? ` · ${lang === 'he' ? 'סימן כתוב הוחמץ' : 'written mark missed'}` : ''}`} data-bar={i} data-bar-mark={mk ?? ''} {...(touch?.[i] ? { 'data-bar-touch': '1' } : {})}>
              <i aria-hidden="true" />
              <small>{i + 1}</small>
            </button>
          </li>
        );
      })}
    </ol>
    {anyTouch && (
      <p className="em-legend" data-error-map-legend="1">
        <i className="em-sw" aria-hidden="true" />
        {LEGEND[lang]}
      </p>
    )}
    </>
  );
}
