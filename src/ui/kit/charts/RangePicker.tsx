// RangePicker (SPEC-DESIGN-PASS §4.9): Week · Month · Quarter · Year · All · Range as a small segmented control; under
// it the range label and, when a lesson day is set, a tonal "Lesson day" button. "Range" opens a sheet with From and To
// (native date fields, LTR) and presets. The choice persists per device (toneturn.progressRange); a range the tenure
// does not reach is disabled, not hidden, so the control keeps its width. Time and Skills share the one stored range.

import { useState, useSyncExternalStore } from 'react';
import { Button, Segmented, Sheet } from '../index';
import { LineIcon } from '../../LineIcon';
import { rangeEnabled, RANGE_PRESETS, type RangePreset, type RangeState } from '../../../engine/progressTime';
import { addDay } from '../../../engine/practiceTime';
import { chartDay, rangeLabel, type Lang } from './format';
import { countNoun } from '../../../engine/plural';

const KEY = 'toneturn.progressRange';
const LESSON_KEY = 'toneturn.lessonDay';
const listeners = new Set<() => void>();
let cache: { range: RangeState; lesson: string | null } | null = null;
function read(): { range: RangeState; lesson: string | null } {
  if (cache) return cache;
  let range: RangeState = { preset: 'month' };
  let lesson: string | null = null;
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as RangeState | null;
    if (v && (RANGE_PRESETS as readonly string[]).includes(v.preset)) range = v;
    const l = localStorage.getItem(LESSON_KEY);
    if (l && /^\d{4}-\d{2}-\d{2}$/.test(l)) lesson = l;
  } catch {
    /* private mode: this visit only */
  }
  cache = { range, lesson };
  return cache;
}
function write(next: { range?: RangeState; lesson?: string | null }) {
  const cur = read();
  cache = { range: next.range ?? cur.range, lesson: next.lesson === undefined ? cur.lesson : next.lesson };
  try {
    localStorage.setItem(KEY, JSON.stringify(cache.range));
    if (cache.lesson) localStorage.setItem(LESSON_KEY, cache.lesson);
    else localStorage.removeItem(LESSON_KEY);
  } catch {
    /* ignore */
  }
  listeners.forEach((f) => f());
}
const SERVER = { range: { preset: 'month' } as RangeState, lesson: null };
/** The one stored range (and the lesson day) of the Progress screens. */
export function useProgressRange(): [RangeState, (r: RangeState) => void, string | null, (d: string | null) => void] {
  const s = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => void listeners.delete(cb);
    },
    read,
    () => SERVER,
  );
  return [s.range, (range) => write({ range }), s.lesson, (lesson) => write({ lesson })];
}
/** Tests: forget the cached choice. */
export const resetProgressRange = () => {
  cache = null;
};

const NAMES: Record<RangePreset, { en: string; he: string }> = {
  week: { en: 'Week', he: 'שבוע' },
  month: { en: 'Month', he: 'חודש' },
  quarter: { en: 'Quarter', he: 'רבעון' },
  year: { en: 'Year', he: 'שנה' },
  all: { en: 'All', he: 'הכול' },
  range: { en: 'Range', he: 'טווח' },
};

/** When a not-yet range opens: the days of practice history it needs (progressTime.rangeEnabled). */
const NEEDS: Partial<Record<RangePreset, number>> = { month: 8, quarter: 31, year: 91, all: 8 };
function opensText(p: RangePreset, tenure: number, lang: Lang): string {
  const left = Math.max(1, (NEEDS[p] ?? 0) - tenure);
  const n = NAMES[p][lang];
  return lang === 'he' ? `${n} ייפתח בעוד ${left === 1 ? 'יום אחד' : `${countNoun(left, 'ימים', 'he')}`} של היסטוריית אימון.` : `${n} opens in ${left} more ${left === 1 ? 'day' : 'days'} of practice history.`;
}

export function RangePicker({ lang, tenure, today, from, to }: { lang: Lang; /** Days since the first data. */ tenure: number; today: string; /** The days the current range covers. */ from: string; to: string }) {
  const he = lang === 'he';
  const [range, setRange, lesson, setLesson] = useProgressRange();
  const [sheet, setSheet] = useState(false);
  const [f, setF] = useState(from);
  const [t, setT] = useState(to);
  const [ld, setLd] = useState(lesson ?? '');
  const [why, setWhy] = useState<RangePreset | null>(null);
  const sinceLesson = !!lesson && range.preset === 'range' && range.from === lesson && range.to === today;
  return (
    <div className="kc-range" data-range={range.preset}>
      <Segmented
        size="sm"
        label={he ? 'טווח זמן' : 'Time range'}
        value={range.preset}
        options={RANGE_PRESETS.map((p) => ({ id: p, label: NAMES[p][lang], muted: !rangeEnabled(p, tenure) }))}
        onChange={(p) => {
          // a range the practice does not reach yet stays readable and says when it opens (never a greyed-out mystery)
          if (!rangeEnabled(p, tenure)) return setWhy(why === p ? null : p);
          setWhy(null);
          if (p === 'range') {
            setF(from);
            setT(to);
            setLd(lesson ?? '');
            setSheet(true);
          } else setRange({ preset: p });
        }}
      />
      {why && (
        <p className="kc-range-why" role="status" data-range-why={why}>
          {opensText(why, tenure, lang)}
        </p>
      )}
      <div className="kc-range-row">
        <b data-range-label="1">{sinceLesson ? (he ? `מאז יום השיעור, ${chartDay(lesson!, lang)}` : `Since your lesson day, ${chartDay(lesson!, lang)}`) : rangeLabel(from, to, lang)}</b>
        {lesson && !sinceLesson && (
          <Button size="sm" variant="tonal" icon={<LineIcon k="calendar" size={16} />} onClick={() => setRange({ preset: 'range', from: lesson, to: today })} data-lesson-day={lesson}>
            {he ? 'יום שיעור' : 'Lesson day'}
          </Button>
        )}
      </div>
      {sheet && (
        <Sheet
          lang={lang}
          title={he ? 'טווח' : 'Range'}
          onClose={() => setSheet(false)}
          data-range-sheet="1"
          actions={
            <Button
              size="lg"
              variant="primary"
              block
              onClick={() => {
                setLesson(ld || null);
                setRange({ preset: 'range', from: f <= t ? f : t, to: f <= t ? t : f });
                setSheet(false);
              }}
            >
              {he ? 'הצגה' : 'Show'}
            </Button>
          }
        >
          <div className="kc-dates">
            <label>
              <span>{he ? 'מתאריך' : 'From'}</span>
              <input type="date" value={f} max={today} dir="ltr" onChange={(e) => e.target.value && setF(e.target.value)} />
            </label>
            <label>
              <span>{he ? 'עד תאריך' : 'To'}</span>
              <input type="date" value={t} max={today} dir="ltr" onChange={(e) => e.target.value && setT(e.target.value)} />
            </label>
          </div>
          <div className="k-chips kc-presets">
            {[
              { id: 'd14', name: he ? '14 הימים האחרונים' : 'Last 14 days', f: addDay(today, -13) },
              { id: 'month', name: he ? 'החודש' : 'This month', f: `${today.slice(0, 8)}01` },
              ...(ld ? [{ id: 'lesson', name: he ? 'מאז יום השיעור' : 'Since my lesson day', f: ld }] : []),
            ].map((p) => (
              <span key={p.id} className={`k-chip${f === p.f && t === today ? ' on' : ''}`}>
                <button type="button" onClick={() => (setF(p.f), setT(today))}>
                  {p.name}
                </button>
              </span>
            ))}
          </div>
          <label className="kc-lesson">
            <span>{he ? 'יום השיעור שלי' : 'My lesson day'}</span>
            <input type="date" value={ld} max={today} dir="ltr" onChange={(e) => setLd(e.target.value)} data-lesson-input="1" />
          </label>
        </Sheet>
      )}
    </div>
  );
}
