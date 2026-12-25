// Owner rule 2026-12-11 (a dynamics scale said "not yet" twice and named nothing): every verdict that is not a pass names
// what was measured and what it should have been, in one short line — ONE function for every coach, list run and
// screen (memory: diagnostic-feedback, compact-questions-feedback). The grader (analyze.ts, touch.ts) puts the measure in
// `why` and its target in `whyAim`; the staff's first-fault line (takeSpots `mistake`) and the octave line carry both in
// their own words ("Bar 3: G♭ instead of G"). Pure.

import { sdLimOf } from '../verdict/levelLimits';
import { spreadOf, spreadSay } from '../verdict/say';
import type { TakeMetrics } from '../drills/types';
import { notesClean } from '../verdict/bar';
import { isoRanges } from '../drills/isoLatin';

type T2 = { en: string; he: string };

export interface MissWhy extends T2 {
  /** What was measured (a number, a note, a level). */
  got: T2;
  /** What it should have been; null only when the grader gave no target (the principle sweep fails on it). */
  aim: T2 | null;
  /** Where the line came from (the order below). */
  src: 'drift' | 'ratio' | 'octave' | 'spot' | 'key' | 'notes' | 'stops' | 'factor' | 'timing' | 'hands' | 'none';
}

/**
 * The note counts of a take, EN / HE: only the parts that are not zero ("2 wrong", "3 missing", "2 wrong, 3 missing").
 * Owner rule (no discouraging zeros): after real practice a line never shows a 0 count. The one builder for the grader's
 * factor (analyze.ts) and the diagnosis below. Pure.
 */
export function countsLine(wrong: number, missing: number): T2 {
  const en: string[] = [];
  const he: string[] = [];
  if (wrong > 0) (en.push(`${wrong} wrong`), he.push(wrong === 1 ? 'צליל שגוי אחד' : `${wrong} שגויים`));
  if (missing > 0) (en.push(`${missing} missing`), he.push(missing === 1 ? 'צליל חסר אחד' : `${missing} חסרים`));
  return en.length ? { en: en.join(', '), he: he.join(', ') } : { en: 'Some notes to fix', he: 'כמה צלילים לתיקון' };
}

/** Every written note was right and more was played: the extra notes are the fault (owner 2026-12-22: "17 of 17 notes right; aim all 17"). */
export function extrasLine(extra: number): { got: T2; aim: T2 } {
  return {
    got: { en: extra === 1 ? 'One extra note' : `${extra} extra notes`, he: extra === 1 ? 'צליל מיותר אחד' : `${extra} צלילים מיותרים` },
    aim: { en: 'only the written notes', he: 'רק הצלילים הכתובים' },
  };
}

const strip = (s: string): string => s.trim().replace(/[.]$/, '');
const T = (x: T2): T2 => ({ en: strip(x.en), he: strip(x.he) });
const withAim = (got: T2, aim: T2): T2 => ({ en: `${got.en}; aim ${aim.en}`, he: isoRanges(`${got.he}; יעד: ${aim.he}`) });
/** The analysis lines that already say the target in their own words (the staff's first fault, an octave). */
const SAYS_TARGET = /instead of|missing|an octave|octaves?\b|במקום|חסר|אוקטבה/i;

/**
 * The one diagnosis of a take that did not pass (`clean`): the single most useful fault, measured against its target.
 * Order (the coaches' own, L-127 / L-143): a run-away from the click when that is all, the octave, the staff's first
 * fault, the note counts, stops, the grader's worst factor with its aim, the timing spread. Lines end without a full stop
 * (callers join them).
 */
export function missWhy(m: TakeMetrics): MissWhy {
  // SPEC-STOPPED-TAKES: a take made of stops says so, and the first error of the last of them (a place to look at)
  if (m.stopped) {
    const e = m.errors?.say?.first;
    const w: T2 = m.why;
    const l: T2 = e ? { en: `${w.en}: ${e.en}`, he: `${w.he}: ${e.he}` } : w;
    return { ...l, got: l, aim: null, src: 'stops' };
  }
  // owner 2026-12-18: a one-hand step played with both hands names the hand that missed and sends back to the asked hand
  if (m.both && !m.both.clean) return { ...m.both.line, got: m.both.got, aim: m.both.aim, src: 'hands' };
  // owner 2026-12-22: an improvisation take says what happened and what to do, with its bars
  if (m.say) return { ...m.say.line, got: m.say.line, aim: m.say.aim, src: 'factor' };
  const n = m.perNote?.length ?? 0;
  const lim = sdLimOf(m);
  const aimOf = (): T2 | null => m.whyAim ?? null;
  const factor = (): MissWhy | null => {
    const w = m.why ? T(m.why) : null;
    if (!w || !w.en || /^(Almost|Clean)\b/.test(w.en)) return null;
    const a = aimOf();
    if (a) return { ...withAim(w, a), got: w, aim: a, src: 'factor' };
    if (SAYS_TARGET.test(w.en)) return { ...w, got: w, aim: { en: 'as written', he: 'כמו שכתוב' }, src: 'factor' };
    return null;
  };
  // a straight item played swung, and nothing else wrong (the line says what it is: no aim after it)
  if (m.swung) return { ...T(m.swung.line), got: T(m.swung.line), aim: m.swung.aim, src: 'ratio' };
  // a take that ran away from the click (and nothing else)
  if (m.drift?.only && m.why) {
    const w = T(m.why);
    const a = aimOf() ?? (lim ? { en: `within ${Math.round(lim)} ms`, he: `עד ${Math.round(lim)} ms` } : null);
    return a ? { ...withAim(w, a), got: w, aim: a, src: 'drift' } : { ...w, got: w, aim: null, src: 'drift' };
  }
  // a dotted item at another long:short ratio, and nothing else wrong (analyze.ts `ratio`): the measured ratio against 3:1
  if (m.ratio?.only) {
    const w = T(m.ratio.line);
    const a = T(m.ratio.aim);
    return { ...w, got: w, aim: a, src: 'ratio' }; // (the line carries its aim: "…, aim for 3:1")
  }
  // the right notes in another octave
  if (m.octave) {
    const w = T(m.octave.line);
    return { ...w, got: w, aim: { en: 'the written octave', he: 'האוקטבה הכתובה' }, src: 'octave' };
  }
  // the errors of the one count (docs/SPEC-TAKE-VERDICT.md §2): each by its kind and place, and how many are allowed
  const counted0 = m.errors && !m.oneHand ? m.errors : null;
  // the notes the exercise is about (SPEC-FOCUS-NOTES): what was missed and where, in one line
  if (m.key?.led && m.key.line) return { ...m.key.line, got: m.key.line, aim: aimOf() ?? { en: 'as written', he: 'כמו שכתוב' }, src: 'key' };
  const notesFail = !!counted0 && counted0.n > 0 && !notesClean(counted0.share);
  if (notesFail && counted0.say) {
    const { line, aim } = counted0.say;
    return { ...line, got: line, aim, src: 'notes' }; // (the line says how many are allowed itself)
  }
  // the staff's first fault: where and what against what ("Bar 3: G♭ instead of G", "Bar 2: E late")
  // (a take whose notes are clean failed on something else: an allowed slip on the staff is not its reason)
  const slipsOk = !!counted0 && counted0.n > 0 && !notesFail;
  // (nor is a note a little late or early the reason of a take whose notes all counted: the measure over its limit is. "Bar 1, beat 2 came
  // 25 ms early" was said of an uneven take with 114 of 114 notes right, 2026-12-24)
  const measured = typeof m.accuracy === 'number' && notesClean(m.accuracy) ? factor() : null;
  if (m.mistake && !slipsOk && !measured) {
    const w = T(m.mistake);
    return { ...w, got: w, aim: { en: 'the written note, on the beat', he: 'הצליל הכתוב, על הפעמה' }, src: 'spot' };
  }
  const bad = (m.wrong ?? 0) + (m.missing ?? 0);
  if (bad > 0 && !slipsOk) {
    const f = factor();
    // a grader line that names the notes themselves (a voice that did not hold, a rule card) says more than a count
    if (f && f.src === 'factor' && f.got.en !== countsLine(m.wrong ?? 0, m.missing ?? 0).en) return f;
    // (a take with no per-note list — a summary only — says its counts; none right: what is left to fix, never "0 of n")
    // the notes right are the per-note list's own (a wrong note in a note's place is one note, not a wrong and a missing)
    const right = n > 0 ? m.perNote!.filter((x) => x.ok).length : 0;
    if (n > 0 && right === n && (m.wrong ?? 0) > 0) {
      const { got, aim } = extrasLine(m.wrong!);
      return { ...withAim(got, aim), got, aim, src: 'notes' };
    }
    const counted = n > 0 && right < n;
    const got: T2 = counted && right > 0 ? { en: `${right} of ${n} notes right`, he: `${right} מתוך ${n} צלילים נכונים` } : counted ? { en: `${n} notes to fix`, he: `${n} צלילים לתיקון` } : countsLine(m.wrong ?? 0, m.missing ?? 0);
    const aim: T2 = counted ? { en: `all ${n}`, he: `כל ה־${n}` } : { en: 'every note as written', he: 'כל צליל כפי שכתוב' };
    return { ...withAim(got, aim), got, aim, src: 'notes' };
  }
  if ((m.hesitations ?? 0) > 0 && !(m.why && aimOf() && !/hesitation|היסוס/.test(m.why.en))) {
    const h = m.hesitations!;
    const got: T2 = { en: h === 1 ? 'One stop' : `${h} stops`, he: h === 1 ? 'עצירה אחת' : `${h} עצירות` };
    const aim: T2 = { en: 'one steady flow', he: 'רצף אחד שוטף' };
    return { ...withAim(got, aim), got, aim, src: 'stops' };
  }
  const f = factor();
  if (f) return f;
  const spread = spreadOf(m);
  if (spread !== null && lim) {
    const got: T2 = spreadSay(spread);
    const aim: T2 = { en: `under ${Math.round(lim)} ms`, he: `מתחת ל־${Math.round(lim)} ms` };
    return { ...withAim(got, aim), got, aim, src: 'timing' };
  }
  const w = m.why ? T(m.why) : { en: 'Not measured', he: 'לא נמדד' };
  return { ...w, got: w, aim: null, src: 'none' };
}
