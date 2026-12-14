// The failed promotion round's one line (owner 2026-12-11/14, never a bare not-yet; SKILLS-FIX K7 follow-up): the round
// end card of EVERY module and area says what missed, measured against its target, when the check comes back and what to
// practise meanwhile. ONE builder for all of them, from the round record:
//   • `roundMeasOf` — a counted take's measure (its tempo, and `missWhy`'s got / aim: "8 of 10 notes right" against
//     "all 10", "Timing spread 52 ms" against "under 30 ms"), kept on the record's take (`RoundTake.meas`) when the take
//     was not clean. The same diagnosis every verdict line shows (engine/diagnose/missWhy.ts), never a new string set.
//   • `roundMiss` — the structure of the line from the record (the step that missed, got, aim, the retry wait).
//   • `roundMissText` — the sentence, EN / HE. Hebrew: every number, tempo and English run is its own FSI isolate (the
//     screens' <bdi dir="ltr">, BidiText), never a list inside one. No zero counts, no emoji.
// Pure. The pass rule (promotion.ts roundPasses) is not touched: this only reads what the round measured.

import type { TakeMetrics } from './drills/types';
import { missWhy } from './diagnose/missWhy';
import { FSI, PDI, isoTitle } from './drills/isoLatin';
import { lw } from './levelLabel';
import { ROUND_CLEAN, roundSize, type RoundRecord, type RoundTake } from './promotion';
import type { RoundCand, RoundItem } from './roundPlan';
import type { EarRound } from './earLevel';
import { countNoun } from './plural';
import type { RepLog } from './piece/coach';

type T2 = { en: string; he: string };
/** A tempo in a line: Hebrew, its own isolate (a <bdi dir="ltr">: the note stays in front of its number). */
const tm = (bpm: number, lang: 'en' | 'he'): string => (lang === 'he' ? `${FSI}♩${Math.round(bpm)}${PDI}` : `♩${Math.round(bpm)}`);

/** What one counted take measured, against its target (kept on `RoundTake.meas` when the take was not clean). */
export interface RoundMeas {
  /** The tempo played, and the tempo the check asked for (♩). */
  bpm?: number;
  target?: number;
  got: T2;
  aim: T2;
}

/** The measure of a take that was not clean (`undefined` for a clean one). `target` = the check's tempo, when it has one. */
export function roundMeasOf(m: TakeMetrics, target: number | null): RoundMeas | undefined {
  if (m.verdict === 'clean') return undefined;
  const w = missWhy(m);
  const t = target && target > 0 ? Math.round(target) : null;
  const got: T2 = w.src === 'none' ? { en: m.verdict === 'not' ? 'Not clean' : 'Almost clean', he: m.verdict === 'not' ? 'לא נקי' : 'כמעט נקי' } : w.got;
  const aim: T2 = w.aim ?? (t ? { en: `clean at ♩${t}`, he: `נקי ב־${tm(t, 'he')}` } : { en: 'a clean take', he: 'נגינה נקייה' });
  return { ...(m.bpm > 0 ? { bpm: Math.round(m.bpm) } : {}), ...(t ? { target: t } : {}), got, aim };
}

export interface RoundMiss {
  /** The counted step that missed ("Check 2 of 3"); null = the round has no take on record. */
  step: { n: number; of: number } | null;
  got: T2;
  aim: T2;
  /** The tempo the check asked for at that step (♩), when it is a tempo item. */
  target: number | null;
  /** Practice sessions until the check comes back (null / 0: "after more practice"). */
  retryIn: number | null;
  /** What to practise meanwhile: the missed exercise's title, or null (the area itself). */
  title: T2 | null;
  /** The wait's unit: practice sessions (the default), or calendar days (the Ear round's cooldown, earLevel.ts). */
  unit?: 'days';
}

/** SPEC-AREA-MEASURE §2.5: a failed check that is not a take list (the Ear round's items, a piece's performance) as the
 *  same structure: no step, what it measured, its target, the wait. */
const flat = (got: T2, aim: T2, retryIn: number | null, extra: Partial<RoundMiss> = {}): RoundMiss => ({ step: null, got, aim, target: null, retryIn, title: null, ...extra });

/** The Ear promotion round (SPRT, earLevel.ts) that ended failed: the answers right of those answered, against the
 *  skill the round tests for (about 3 in 4, P1_Q). No zero count: a round with nothing right says what was answered. */
export function earRoundMiss(r: Pick<EarRound, 'answered' | 'score'>, retryDays: number | null): RoundMiss {
  const { answered: n, score: k } = r;
  const got: T2 = k > 0 ? { en: `${k} of ${n} right`, he: `${k} מתוך ${n} נכונות` } : { en: `${countNoun(n, 'items', 'en')} answered`, he: `ענו על ${countNoun(n, 'פריטים', 'he')}` };
  return flat(got, { en: 'about 3 in 4 right', he: 'בערך 3 מתוך 4 נכונות' }, retryDays, { unit: 'days' });
}

/** The piece's whole-piece performance round (Repertoire §4.2) that missed: the first rule the take broke (stops, a
 *  restart, the notes, the tempo), against what the rule asks. `target` = the piece's target tempo, `u` its credited share. */
export function perfMissOf(e: (Pick<RepLog, 'clean' | 'acc' | 'tempo'> & Partial<Pick<RepLog, 'stops' | 'restarts'>>) | null, target: number, u: number | null, retryIn: number | null, title?: string | T2 | null): RoundMiss {
  const t = !title ? null : typeof title === 'string' ? { en: title, he: title } : title;
  const goal = target > 0 ? Math.round(target * (u ?? 1)) : 0;
  const ord = (n: number, one: string, many: string): string => (n === 1 ? one : many);
  let got: T2;
  let aim: T2;
  if (!e) {
    // no measured take on record (an older record): the rule itself against what was played
    got = { en: 'The last whole-piece take missed', he: 'הנגינה האחרונה של כל היצירה לא עברה' };
    aim = { en: 'start to end, no stops, clean', he: 'מההתחלה עד הסוף, בלי עצירות, נקי' };
    return flat(got, aim, retryIn, { title: t });
  }
  const pct = Math.round((e.acc ?? 0) * 100);
  if ((e.stops ?? 0) > 0) {
    const n = e.stops!;
    got = { en: n === 1 ? '1 stop' : `${n} stops`, he: n === 1 ? 'עצירה אחת' : `${n} עצירות` };
    aim = { en: 'no stops', he: 'בלי עצירות' };
  } else if ((e.restarts ?? 0) > 0) {
    const n = e.restarts!;
    got = { en: ord(n, 'a bar played again', `${countNoun(n, 'bars', 'en')} played again`), he: ord(n, 'תיבה שנוגנה שוב', `${countNoun(n, 'תיבות', 'he')} שנוגנו שוב`) };
    aim = { en: 'no restarts', he: 'בלי חזרה אחורה' };
  } else if (!e.clean) {
    got = pct > 0 ? { en: `${pct}% of the notes right`, he: `${pct}% מהצלילים נכונים` } : { en: 'The notes were not clean', he: 'הצלילים לא היו נקיים' };
    aim = { en: 'clean, 95% or more', he: 'נקי, 95% ומעלה' };
  } else {
    got = { en: `played at ♩${Math.round(e.tempo)}`, he: `נוגן ב־${tm(e.tempo, 'he')}` };
    aim = { en: `at ♩${goal || Math.round(e.tempo)} or faster`, he: `ב־${tm(goal || e.tempo, 'he')} ומעלה` };
  }
  return flat(got, aim, retryIn, { title: t });
}

const itemOf = (cand: RoundCand, id: string): RoundItem | undefined => [...cand.items, ...cand.spares].find((it) => (it.kind === 'drill' ? it.exerciseId : it.kind === 'fresh' ? it.drill.itemId : '') === id);
const verdictRank = (v: RoundTake['verdict']): number => (v === 'not' ? 0 : v === 'almost' ? 1 : 2);

/** The line's structure for a failed round. `rec` may be null (a round with no record kept: the line says the rule). */
export function roundMiss(rec: Pick<RoundRecord, 'takes'> | null, cand: RoundCand, retryIn: number | null): RoundMiss {
  const takes = rec?.takes ?? [];
  const of = Math.max(roundSize(cand.kind), takes.length);
  const clean = takes.filter((x) => x.verdict === 'clean').length;
  // the step to name: the first take that was missed outright, else the first that was not clean
  const idx = takes.reduce((best, x, i) => (best < 0 || verdictRank(x.verdict) < verdictRank(takes[best].verdict) ? i : best), -1);
  const miss = idx >= 0 && takes[idx].verdict !== 'clean' ? takes[idx] : null;
  const it = miss ? itemOf(cand, miss.exerciseId) : undefined;
  const title = it && (it.kind === 'drill' || it.kind === 'fresh') ? it.drill.title : null;
  const target = it?.kind === 'drill' ? it.bpm : (miss?.meas?.target ?? null);
  const step = miss ? { n: idx + 1, of } : null;
  if (miss?.meas) return { step, got: miss.meas.got, aim: miss.meas.aim, target: miss.meas.target ?? target, retryIn, title };
  // no measure on the take (an older record, a block or a sung item): the round's own rule against what was played
  const need = ROUND_CLEAN;
  const got: T2 = clean > 0 ? { en: `${clean} of ${of} checks clean`, he: `${clean} מתוך ${of} בדיקות נקיות` } : { en: 'The checks were not clean', he: 'הבדיקות לא היו נקיות' };
  const aim: T2 = { en: `${need} of ${of} clean, none missed`, he: `${need} מתוך ${of} נקיות, בלי החמצה` };
  return { step, got, aim, target, retryIn, title };
}

/** Every number (with its %, ms or range), tempo and English run of a Hebrew text as its own isolate. */
const isoNums = (he: string): string =>
  he
    .split(/(⁨[^⁩]*⁩|⁦[^⁩]*⁩)/)
    .map((part, i) => (i % 2 ? part : part.replace(/♩\s?=?\s?\d+|\d+(?:[.,]\d+)?(?:\s?[–-]\s?\d+(?:[.,]\d+)?)?(?:%|\s?ms)?/g, (m) => `${FSI}${m}${PDI}`)))
    .join('');
const strip = (s: string): string => s.replace(/[\s.]+$/, '');

/** When the check comes back ("The check comes back after 3 practice sessions"), no final period: one builder for every failed check. */
export function retryWhen(retryIn: number | null | undefined, lang: 'en' | 'he', unit?: 'days'): string {
  const n = retryIn && retryIn > 0 ? retryIn : 0;
  if (lang === 'he') {
    const w = unit === 'days' ? (n === 1 ? 'יום אחד' : isoNums(countNoun(n, 'ימים', 'he'))) : n === 1 ? 'סשן תרגול אחד' : `${isoNums(String(n))} סשני תרגול`;
    return n ? `הבדיקה חוזרת אחרי ${w}` : 'הבדיקה חוזרת אחרי עוד תרגול';
  }
  const w = unit === 'days' ? countNoun(n, 'days', 'en') : n === 1 ? '1 practice session' : `${n} practice sessions`;
  return n ? `The check comes back after ${w}` : 'The check comes back after more practice';
}

/** The sentence, EN / HE: what missed against its target, when the check comes back, what to practise meanwhile. */
export function roundMissText(x: RoundMiss, lang: 'en' | 'he', areaName: string): string {
  const he = lang === 'he';
  const step = x.step ? lw('roundTake', lang, { n: x.step.n, m: x.step.of }) : '';
  const tmp = x.target ? tm(x.target, lang) : '';
  const got = strip(he ? isoNums(x.got.he) : x.got.en);
  const aim = strip(he ? isoNums(x.aim.he) : x.aim.en);
  const head = step ? (he ? `${isoNums(step)}${tmp ? ` ב־${tmp}` : ''}: ` : `${step}${tmp ? ` at ${tmp}` : ''}: `) : '';
  const miss = he ? `${head}${got}, יעד: ${aim}.` : `${head}${got}, aim ${aim}.`;
  const when = retryWhen(x.retryIn, lang, x.unit);
  const what = x.title ? (he ? (x.title.he.includes(FSI) ? x.title.he : isoTitle(x.title.he)) : x.title.en) : he ? `${FSI}${areaName}${PDI}` : areaName;
  const meanwhile = he ? `בינתיים לתרגל: ${what}${tmp ? ` ב־${tmp}` : ''}.` : `Meanwhile practise ${what}${tmp ? ` at ${tmp}` : ''}.`;
  return `${miss} ${when}. ${meanwhile}`;
}
