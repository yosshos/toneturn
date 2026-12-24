// A take's errors in words (docs/SPEC-TAKE-VERDICT.md §2, owner 2026-12-23): each by its kind and place ("C instead of D,
// bar 3", errorSay), and the line after a take: the first of them, how many there are and how many the bar allows. One short
// line, one fault named (owner L-127 / L-128); the others are the take's `errors.list`, for the staff, the strip and the Why?
// sheet. One builder for the drills, the untimed stage, by ear and the pieces. Pure.

import { FSI, PDI } from '../drills/isoLatin';
import { errorsAllowed, type VerdictProfileName } from './bar';
import type { TakeError, TakeErrors } from './count';

type T2 = { en: string; he: string };
export interface SayOpts {
  /** A pitch as a note name, spelled as the staff spells it there (`beat`: a piece's key may change on the way). */
  name: (midi: number, beat: number) => string;
  /** The place of a beat ("bar 3"). */
  where: (beat: number) => T2;
  profile?: VerdictProfileName;
  /** The route's timing was not calibrated: a note off the take's own time is said so, never early or late. */
  uncal?: boolean;
}

const iso = (s: string): string => `${FSI}${s}${PDI}`;

/** How far the notes stray from the take's own time (ms), in plain words: the one line for it, with the number the sheet shows (TakeMetrics
 *  `spread`). */
export const spreadSay = (ms: number): T2 => ({ en: `Timing unsteady, by about ${Math.round(ms)} ms`, he: `התזמון לא יציב, בערך ${Math.round(ms)} ms` });
/** The spread a take is told by: of all its notes when it ran loose as a whole (its notes at the wrong moment are what is said), else of
 *  the notes without an error. The headline and the sheet read this, never two numbers. */
export const spreadOf = (m: { spread?: number; timingSD?: number | null }): number | null => m.spread ?? m.timingSD ?? null;

/** One error: what was played against what was written, and where. */
export function errorSay(e: TakeError, o: SayOpts): T2 {
  const at = o.where(e.beat);
  const put = (en: string, he: string): T2 => ({ en: `${en}, ${at.en}`, he: `${he}, ${at.he}` });
  const w = e.want === undefined ? '' : o.name(e.want, e.beat);
  const g = e.got === undefined ? '' : o.name(e.got, e.beat);
  switch (e.kind) {
    case 'replaced':
      // the same name an octave off: the octave is the fault
      if (w === g && e.want !== undefined && e.got !== undefined) return e.got > e.want ? put(`${w} an octave too high`, `${iso(w)} אוקטבה גבוה מדי`) : put(`${w} an octave too low`, `${iso(w)} אוקטבה נמוך מדי`);
      return put(`${g} instead of ${w}`, `${iso(g)} במקום ${iso(w)}`);
    case 'missing':
      return put(`${w} missing`, `${iso(w)} חסר`);
    case 'added':
      return put(`an extra ${g}`, `${iso(g)} מיותר`);
    case 'corrected':
      return put(`${g} before ${w}`, `${iso(g)} לפני ${iso(w)}`);
    case 'restart':
      return put(`started again at ${g}`, `התחלה מחדש מ־${iso(g)}`);
    case 'time':
      if (e.ms === undefined || e.ms === 0 || o.uncal) return put(`${w} at the wrong moment`, `${iso(w)} לא בזמן`);
      return e.ms > 0 ? put(`${w} late`, `${iso(w)} מאוחר`) : put(`${w} early`, `${iso(w)} מוקדם`);
  }
}

/** The line of a take whose notes are not clean: how many errors, how many the bar allows, and the first of them by kind and
 *  place ("5 errors, 2 allowed: C instead of D, bar 3"; where the bar allows none, the line leaves that out: one short line,
 *  owner L-127, and never a zero). `aim`: the allowance on its own, always. Null without an error. */
export function errorsSay(t: Pick<TakeErrors, 'list' | 'n' | 'of'>, o: SayOpts): { line: T2; aim: T2; first: T2; most: number } | null {
  if (!t.n) return null;
  const first = errorSay(t.list[0], o);
  const most = errorsAllowed(t.of, o.profile);
  return {
    first,
    most,
    line: {
      en: `${t.n === 1 ? '1 error' : `${t.n} errors`}${most ? `, ${most} allowed` : ''}: ${first.en}`,
      he: `${t.n === 1 ? 'טעות אחת' : `${t.n} טעויות`}${most === 0 ? '' : most === 1 ? ', מותרת אחת' : `, מותרות ${most}`}: ${first.he}`,
    },
    aim: most === 0 ? { en: 'no errors', he: 'בלי טעויות' } : { en: most === 1 ? 'at most 1 error' : `at most ${most} errors`, he: most === 1 ? 'טעות אחת לכל היותר' : `${most} טעויות לכל היותר` },
  };
}
