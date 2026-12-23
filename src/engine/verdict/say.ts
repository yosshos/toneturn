// A take's errors in words (docs/SPEC-TAKE-VERDICT.md §2, owner 2026-12-23): each by its kind and place ("C instead of D,
// bar 3"), and how many the bar allows. One builder for the drills, the untimed stage, by ear and the pieces. The errors past
// SAY_MAX are counted, never listed (the rest is on the staff). Pure.

import { FSI, PDI } from '../drills/isoLatin';
import { errorsAllowed, type VerdictProfileName } from './bar';
import type { TakeError, TakeErrors } from './count';

type T2 = { en: string; he: string };
/** The errors one line names. */
export const SAY_MAX = 2;

export interface SayOpts {
  /** A pitch as a note name, spelled as the staff spells it. */
  name: (midi: number) => string;
  /** The place of a beat ("bar 3"). */
  where: (beat: number) => T2;
  profile?: VerdictProfileName;
}

const iso = (s: string): string => `${FSI}${s}${PDI}`;

/** One error: what was played against what was written, and where. */
export function errorSay(e: TakeError, o: SayOpts): T2 {
  const at = o.where(e.beat);
  const put = (en: string, he: string): T2 => ({ en: `${en}, ${at.en}`, he: `${he}, ${at.he}` });
  const w = e.want === undefined ? '' : o.name(e.want);
  const g = e.got === undefined ? '' : o.name(e.got);
  switch (e.kind) {
    case 'replaced':
      // the same name an octave off: the octave is the fault
      if (w === g && e.want !== undefined && e.got !== undefined) return e.got > e.want ? put(`${w} an octave too high`, `${iso(w)} אוקטבה גבוה מדי`) : put(`${w} an octave too low`, `${iso(w)} אוקטבה נמוך מדי`);
      return put(`${g} instead of ${w}`, `${iso(g)} במקום ${iso(w)}`);
    case 'missing':
      return put(`${w} left out`, `${iso(w)} חסר`);
    case 'added':
      return put(`an extra ${g}`, `${iso(g)} מיותר`);
    case 'corrected':
      return put(`${g} before ${w}`, `${iso(g)} לפני ${iso(w)}`);
    case 'time':
      if (e.ms === undefined || e.ms === 0) return put(`${w} at the wrong moment`, `${iso(w)} לא בזמן`);
      return e.ms > 0 ? put(`${w} late`, `${iso(w)} מאוחר`) : put(`${w} early`, `${iso(w)} מוקדם`);
  }
}

/** The line of a take whose notes are not clean: its first errors by kind and place, the count of the rest, and the most the
 *  bar allows. Null without an error. */
export function errorsSay(t: Pick<TakeErrors, 'list' | 'n' | 'of'>, o: SayOpts): { line: T2; aim: T2 } | null {
  if (!t.n) return null;
  const parts = t.list.slice(0, SAY_MAX).map((e) => errorSay(e, o));
  const rest = t.n - parts.length;
  const join = (k: 'en' | 'he') => parts.map((p) => p[k]).join('; ');
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const line: T2 = { en: `${cap(join('en'))}${rest > 0 ? `; ${rest} more` : ''}`, he: `${join('he')}${rest > 0 ? (rest === 1 ? '; ועוד אחד' : `; ועוד ${rest}`) : ''}` };
  const most = errorsAllowed(t.of, o.profile);
  const aim: T2 = most === 0 ? { en: 'no errors', he: 'בלי טעויות' } : most === 1 ? { en: 'at most 1 error', he: 'טעות אחת לכל היותר' } : { en: `at most ${most} errors`, he: `${most} טעויות לכל היותר` };
  return { line, aim };
}
