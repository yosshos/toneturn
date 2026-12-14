// The count-in, always said (owner 2026-12-14): "Count-in 2 bars" before Play, "Count-in 2 bars · 1/2" while it runs.
// ONE tag for every timed take — the drill take's pocket meter (PocketMeter), the beat dots of the games (BeatDots) and
// the sung / heard pulse (PulseNotes) — and ONE quick toggle "1 | 2" in the take chrome that writes the same device
// setting as Settings → Sound (the stored count-in setting, read only by timeline.ts countInBarsFor). No emoji; in Hebrew the
// numbers sit in their own isolates.

import { useSyncExternalStore } from 'react';
import { countInPref, onCountInPref, setCountInPref, type CountInPref } from '../engine/drills/timeline';
import { countNoun } from '../engine/plural';

type Lang = 'he' | 'en';
/** The screen's language where a shared bit has no `lang` of its own (App sets <html lang>). */
export const docLangOf = (): Lang => (typeof document !== 'undefined' && document.documentElement.lang === 'he' ? 'he' : 'en');

/** The app's writer of the setting (App binds updateSettings): the take's toggle and Settings share one path. */
let writer: ((p: CountInPref) => void) | null = null;
export function bindCountInWriter(f: (p: CountInPref) => void): () => void {
  writer = f;
  return () => {
    if (writer === f) writer = null;
  };
}

/** The device's count-in setting, live, and its setter (the engine first, then the stored settings). */
export function useCountInPref(): [CountInPref, (p: CountInPref) => void] {
  const p = useSyncExternalStore(onCountInPref, countInPref, countInPref);
  return [
    p,
    (v) => {
      setCountInPref(v);
      writer?.(v);
    },
  ];
}

/** Whole count-in bars from its clicks (a pickup's or a short group's partial bar is on top: not counted). */
export const countInBarsOf = (countIn: number, meter: number): number => Math.max(1, Math.floor(countIn / Math.max(1, meter) + 1e-9));
/** The count-in bar a click is in (1-based; the partial bar before a pickup belongs to the last). */
export const countInBarAt = (i: number, meter: number, bars: number): number => Math.min(bars, Math.floor(Math.max(0, i) / Math.max(1, meter)) + 1);

/** The tag's words (also for tests and screen readers). */
export function countInWords(bars: number, lang: Lang, at?: number): string {
  const step = at && bars > 1 ? ` · ${at}/${bars}` : '';
  if (lang === 'he') return `ספירה: ${bars === 1 ? 'תיבה אחת' : `${countNoun(bars, 'תיבות', 'he')}`}${step}`;
  return `Count-in ${bars === 1 ? '1 bar' : `${countNoun(bars, 'bars', 'en')}`}${step}`;
}

/** "Count-in 2 bars" (before the take) or "Count-in 2 bars · 1/2" (while it runs, `at` = the bar now). */
export function CountInTag({ bars, lang, at }: { bars: number; lang: Lang; at?: number }) {
  const step = at && bars > 1;
  return (
    <span className="ci-tag" data-count-in-bars={bars} data-count-in-at={at || undefined} dir={lang === 'he' ? 'rtl' : 'ltr'}>
      {lang === 'he' ? (
        <>
          ספירה: {bars === 1 ? 'תיבה אחת' : <><bdi>{bars}</bdi> תיבות</>}
          {step ? <> · <bdi dir="ltr">{`${at}/${bars}`}</bdi></> : null}
        </>
      ) : (
        <>
          Count-in {bars === 1 ? '1 bar' : `${countNoun(bars, 'bars', 'en')}`}
          {step ? ` · ${at}/${bars}` : null}
        </>
      )}
    </span>
  );
}

/** The take's quick toggle: 1 | 2 bars (the setting's 'auto' shows the bars it gives this take, lighter). */
export function CountInToggle({ lang, bars }: { lang: Lang; /** The count-in this take has now. */ bars: number }) {
  const [pref, set] = useCountInPref();
  const label = lang === 'he' ? 'תיבות ספירה' : 'Count-in bars';
  return (
    <span className="ci-toggle" role="radiogroup" aria-label={label} data-count-in-pref={pref} dir="ltr">
      {([1, 2] as const).map((v) => {
        const on = pref === v || (pref === 'auto' && bars === v);
        return (
          <button key={v} type="button" role="radio" aria-checked={on} className={on ? (pref === 'auto' ? 'on auto' : 'on') : ''} onClick={() => set(v)} data-count-in-set={v}>
            {v}
          </button>
        );
      })}
    </span>
  );
}
