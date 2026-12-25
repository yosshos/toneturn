// The words of the result strip (owner-approved 2026-12-23, docs/mockups/result-strip-2026-12-23): after a take the learner reads
// the verdict, ONE line (the first thing to fix, or what was good), how many notes went wrong, and what is asked next. Everything
// here is read from what the engines already said (the take's metrics, the next take): no verdict and no tempo is decided. Pure.

import { missWhy } from './diagnose/missWhy';
import type { TakeMetrics } from './drills/types';
import { errorsAllowed } from './verdict/bar';
import type { TakeErrors } from './verdict/count';

export type T2 = { en: string; he: string };
/** The four states of a result. 'void': nothing was judged (a take that does not count, a brief before the first take). */
export type ResultVerdict = 'clean' | 'almost' | 'not' | 'void';

export const VERDICT_WORDS: Record<Exclude<ResultVerdict, 'void'>, T2> = {
  clean: { en: 'Clean', he: 'נקי' },
  almost: { en: 'Almost', he: 'כמעט' },
  not: { en: 'Not yet', he: 'עוד לא' },
};

const s1 = (n: number, one: string, many: string) => (n === 1 ? one : many);

const wrongN = (n: number): T2 => ({ en: `${n} wrong`, he: `${n} ${s1(n, 'שגוי', 'שגויים')}` });
const missingN = (n: number): T2 => ({ en: `${n} missing`, he: `${n} ${s1(n, 'חסר', 'חסרים')}` });
const extraN = (n: number): T2 => ({ en: `${n} extra`, he: `${n} ${s1(n, 'מיותר', 'מיותרים')}` });
/** "2 wrong, 1 missing in 29 notes". */
const ofNotes = (xs: T2[], total: number): T2 => ({ en: `${xs.map((x) => x.en).join(', ')} in ${total} ${s1(total, 'note', 'notes')}`, he: `${xs.map((x) => x.he).join(', ')}, מתוך ${total} צלילים` });

/** "9 of 29 notes wrong. One is allowed": the count that is not zero, in the words of what happened; null when no note was wrong. */
export function errorsLine(c: { wrong: number; missing?: number; extra?: number; total: number }, allowed = errorsAllowed(c.total)): T2 | null {
  const missing = c.missing ?? 0;
  const bad = Math.min(c.total, c.wrong + missing);
  const parts: T2[] = [];
  if (bad > 0 && c.total > 0) {
    // (a wrong note and a missing one are two things: each with its own number)
    if (missing && c.wrong) return withAllowed(ofNotes([wrongN(c.wrong), missingN(missing), ...(c.extra ? [extraN(c.extra)] : [])], c.total), allowed);
    const kind: T2 = !missing ? { en: 'wrong', he: s1(bad, 'שגוי', 'שגויים') } : { en: 'missing', he: s1(bad, 'חסר', 'חסרים') };
    parts.push({ en: `${bad} of ${c.total} ${s1(c.total, 'note', 'notes')} ${kind.en}`, he: `${bad} מתוך ${c.total} צלילים ${kind.he}` });
  }
  if (c.extra) parts.push(c.extra === 1 ? { en: 'one extra note', he: 'צליל מיותר אחד' } : { en: `${c.extra} extra notes`, he: `${c.extra} צלילים מיותרים` });
  if (!parts.length) return null;
  return withAllowed({ en: parts.map((p) => p.en).join(', '), he: parts.map((p) => p.he).join(', ') }, allowed);
}

function withAllowed(t: T2, allowed: number): T2 {
  const ok: T2 | null = allowed <= 0 ? null : allowed === 1 ? { en: 'One is allowed', he: 'מותר אחד' } : { en: `${allowed} are allowed`, he: `מותר ${allowed}` };
  return { en: `${cap(t.en)}${ok ? `. ${ok.en}` : ''}`, he: `${t.he}${ok ? `. ${ok.he}` : ''}` };
}

/** The same from the take's own errors (verdict/count.ts, the one count): one kind by its name, several kinds as errors. */
export function countedLine(e: Pick<TakeErrors, 'n' | 'of' | 'list'>, allowed = errorsAllowed(e.of)): T2 | null {
  if (!e.n) return null;
  const n = (...k: string[]) => e.list.filter((x) => k.includes(x.kind)).length;
  const [wrong, missing, extra, time, restart] = [n('replaced', 'corrected'), n('missing'), n('added'), n('time'), n('restart')];
  if (restart === e.n) return withAllowed(restart === 1 ? { en: 'You started again', he: 'התחלתם מחדש' } : { en: `You started again ${restart} times`, he: `התחלתם מחדש ${restart} פעמים` }, allowed);
  if (wrong + missing === e.n) return errorsLine({ wrong, missing, total: e.of }, allowed);
  if (extra === e.n) return errorsLine({ wrong: 0, extra, total: e.of }, allowed);
  if (time === e.n) return withAllowed({ en: `${time} of ${e.of} notes off the beat`, he: `${time} מתוך ${e.of} צלילים לא בזמן` }, allowed);
  // (several kinds: each with its own number; more than three would not be read)
  const kinds = [wrong && wrongN(wrong), missing && missingN(missing), extra && extraN(extra), time && { en: `${time} off the beat`, he: `${time} לא בזמן` }].filter((x): x is T2 => !!x);
  if (kinds.length > 3 || wrong + missing + extra + time !== e.n) return withAllowed({ en: `${e.n} errors in ${e.of} notes`, he: `${e.n} טעויות ב־${e.of} צלילים` }, allowed);
  return withAllowed(ofNotes(kinds, e.of), allowed);
}

/** What was good in a clean take: every note, and the time where it was judged ("All 7 notes, steady in time"). */
export function goodLine(c: { right: number; total: number; timed: boolean }): T2 {
  // (an improvisation: no written notes to count)
  if (c.total <= 0) return c.timed ? { en: 'Everything the task asks, in time', he: 'כל מה שהמשימה ביקשה, ובזמן' } : { en: 'Everything the task asks', he: 'כל מה שהמשימה ביקשה' };
  const notes: T2 = c.right >= c.total ? (c.total === 1 ? { en: 'The note is right', he: 'הצליל נכון' } : { en: `All ${c.total} notes`, he: `כל ${c.total} הצלילים` }) : { en: `${c.right} of ${c.total} notes right`, he: `${c.right} מתוך ${c.total} צלילים נכונים` };
  if (c.timed) return { en: `${notes.en}, steady in time`, he: `${notes.he}, יציב בזמן` };
  return c.right >= c.total && c.total > 1 ? { en: `${notes.en} right`, he: `${notes.he} נכונים` } : notes;
}

const bare = (x: string) => x.trim().replace(/[.]$/, '');
/** "Bar 1: F instead of E" as the first of several: "Start with bar 1: F instead of E". */
export function firstOf(line: T2, several: boolean): T2 {
  if (!several) return { en: bare(line.en), he: bare(line.he) };
  // ("F instead of E, bar 1": the place first)
  const [en, he] = [/^(.+), (bar [^,]*\d[^,]*)$/.exec(bare(line.en)), /^(.+), (תיבה [^,]*\d[^,]*)$/.exec(bare(line.he))];
  if (en && he) return { en: `Start with ${en[2]}: ${en[1]}`, he: `להתחיל ב${he[2]}: ${he[1]}` };
  return { en: bare(line.en).replace(/^Bar (?=[^ ]*\d)/, 'Start with bar '), he: bare(line.he).replace(/^תיבה (?=[^ ]*\d)/, 'להתחיל בתיבה ') };
}

export interface ResultWords {
  verdict: ResultVerdict;
  /** The one line; null when the verdict says it all. */
  line: T2 | null;
  /** The small line under it: how many notes went wrong; null when none did. */
  count: T2 | null;
}

/** The result of a drill's take, from its metrics. `notes` false: written notes were not what was judged (an improvisation). `line`: a
 *  diagnosis that takes the first fault's place. `free`: a take in free time (no tempo was judged). */
export function takeWords(m: TakeMetrics, o: { notes?: boolean; free?: boolean; line?: T2 | null } = {}): ResultWords {
  const per = o.notes === false ? [] : (m.perNote ?? []);
  const total = per.length;
  const right = per.filter((n) => n.ok).length;
  // (another key in a note's place is one wrong note, not a missing and an extra one)
  // (in free time the staff marks what was not played, and nothing in its place)
  const missing = o.free ? Math.min(m.missing ?? 0, total - right) : Math.max(0, total - right - (m.wrong ?? 0));
  const extra = o.notes === false ? 0 : right === total && total > 0 ? Math.max(m.extras?.length ?? 0, m.wrong ?? 0) : 0;
  const own = o.notes === false ? undefined : m.errors;
  const count = own ? countedLine(own, own.say?.most) : errorsLine({ wrong: total - right - missing, missing, extra, total });
  if (m.verdict === 'clean') {
    const timed = !o.free && m.timingSD !== null && m.timingSD !== undefined && !m.latUncal && !m.timingFail;
    return { verdict: 'clean', line: o.line ?? goodLine({ right: own ? Math.max(0, own.of - own.n) : right, total: own ? own.of : total, timed }), count: m.advice ?? null };
  }
  // (SPEC-STOPPED-TAKES: a take made of stops says that first; its errors are those of all of them,
  // with no allowance beside them: stopping is what kept it from clean)
  if (m.stopped) return { verdict: m.verdict, line: firstOf(missWhy(m), false), count: own ? countedLine(own, 0) : null };
  const miss = o.line ?? missWhy(m);
  // (the errors of the one count: the first of them is the line, how many there are the small one)
  if (!o.line && own?.say && 'src' in miss && miss.src === 'notes' && miss.en === own.say.line.en) return { verdict: m.verdict, line: firstOf(own.say.first, own.n > 1), count };
  // (nothing more exact than the count of the notes: said once, as the line)
  if (!o.line && 'src' in miss && miss.src === 'notes' && count) return { verdict: m.verdict, line: count, count: null };
  // (a key note missed: whose it is and where, as it is)
  if ('src' in miss && miss.src === 'key') return { verdict: m.verdict, line: { en: miss.en, he: miss.he }, count };
  const line = firstOf(miss, total - right > 1);
  // (what happened is the line; what to do about it, the sentence after it, the small one under it)
  const [en, he] = [line.en.split(/(?<=[.!?])\s+/), line.he.split(/(?<=[.!?])\s+/)];
  if (!count && en.length > 1 && he.length > 1) return { verdict: m.verdict, line: { en: bare(en[0]), he: bare(he[0]) }, count: { en: en.slice(1).join(' '), he: he.slice(1).join(' ') } };
  return { verdict: m.verdict, line, count };
}

/** One take as the strip names it. */
export interface Ask {
  /** What is played: the same id is the same thing again. */
  id: string;
  /** Its short name ("C major · 2 oct · RH"). */
  title: T2;
  hand?: 'R' | 'L' | 'RL' | null;
  /** ♩ of the take; null = no click. */
  bpm: number | null;
  /** How fast it really is, where the ♩ alone does not say it (a take in another note value): notes a second. */
  pace?: number;
  /** The beat's note. */
  unit?: '♩' | '♪';
}
/** What is asked next: the words, then the tempo (its own left-to-right run on screen) or "no click". */
export interface NextAsk {
  what: T2;
  bpm: number | null;
  unit: '♩' | '♪';
  noClick: boolean;
}
const HANDS: Record<'R' | 'L' | 'RL', T2> = {
  R: { en: 'Right hand', he: 'יד ימין' },
  L: { en: 'Left hand', he: 'יד שמאל' },
  RL: { en: 'Both hands', he: 'שתי הידיים' },
};
/** After the last take of a workout's block: the hand-over screen names what follows. */
export const ON_WITH_WORKOUT: NextAsk = { what: { en: 'On with the workout', he: 'ממשיכים באימון' }, bpm: null, unit: '♩', noClick: false };
/** After the last take of a session of its own: its closing screen. */
export const SESSION_SUM: NextAsk = { what: { en: 'The session in short', he: 'סיכום התרגול' }, bpm: null, unit: '♩', noClick: false };
export const NO_CLICK: T2 = { en: 'no click', he: 'בלי קליק' };
/** A title without its hand ("C major · 2 oct · RH" → "C major · 2 oct"): two takes that differ by the hand alone. */
const noHand = (x: string) => x.replace(/[⁦-⁩]/g, '').split(' · ').filter((p) => !/^(RH|LH|HT|right hand|left hand|hands together|both hands|יד ימין|יד שמאל|ימין|שמאל|ידיים יחד|שתי ידיים|יחד)$/i.test(p.trim())).join(' · ');

/** What changes in the name: "C major · parallel · 1 oct" → "2 oct" after the same scale over one (the whole name when its start is another). */
const otherParts = (now: string, next: string): string => {
  const [a, b] = [now.split(' · '), bare(next).split(' · ')];
  let k = 0;
  while (k < b.length - 1 && a[k] === b[k]) k++;
  return cap(b.slice(k).join(' · '));
};

/** The next number of the same set ("Five-finger melody · 1 · C" → "· 2 · C"): a bare number says nothing on its own. */
const nextNumber = (now: string, next: string): boolean => {
  const [a, b] = [now.split(' · '), bare(next).split(' · ')];
  const k = b.findIndex((p, i) => a[i] !== p);
  return k > 0 && /^\d+$/.test(b[k]) && /^\d+$/.test(a[k] ?? '');
};

/** What is asked after the take of `now`: the tempo's step, the other hand, or the next thing's name. `passage`: a new passage of the
 *  same item (reading at sight, by ear). */
export function nextAsk(now: Ask, next: Ask, o: { passage?: boolean } = {}): NextAsk {
  const unit = next.unit ?? '♩';
  const base = { bpm: next.bpm, unit, noClick: next.bpm === null };
  if (o.passage || nextNumber(now.title.en, next.title.en)) return { ...base, what: { en: 'Another passage', he: 'קטע אחר' } };
  if (now.id === next.id) {
    const [a, b] = now.pace && next.pace ? [now.pace, next.pace] : [now.bpm ?? 0, next.bpm ?? 0];
    const what: T2 =
      next.bpm === null
        ? { en: 'Once more', he: 'עוד פעם' }
        : now.bpm === null
          ? { en: 'With the click', he: 'עם הקליק' }
          : now.pace && next.pace && now.bpm && (b - a) * (next.bpm - now.bpm) < -1e-6
            ? b > a // (another note value: the ♩ goes one way and the notes the other)
              ? { en: 'Shorter notes', he: 'צלילים קצרים יותר' }
              : { en: 'Longer notes', he: 'צלילים ארוכים יותר' }
          : b > a + 1e-6
            ? { en: 'Faster', he: 'מהר יותר' }
            : b < a - 1e-6
              ? { en: 'Slower', he: 'לאט יותר' }
              : { en: 'Once more', he: 'עוד פעם' };
    return { ...base, what };
  }
  if (next.hand && now.hand !== next.hand && noHand(now.title.en) === noHand(next.title.en)) return { ...base, what: HANDS[next.hand] };
  return { ...base, what: { en: otherParts(now.title.en, next.title.en), he: otherParts(now.title.he, next.title.he) } };
}

/** The same in one plain line (a label for a screen reader, a test). */
export const askText = (a: NextAsk, lang: 'en' | 'he'): string => [a.what[lang], a.noClick ? NO_CLICK[lang] : a.bpm ? `${a.unit} ${a.bpm}` : ''].filter(Boolean).join(' · ');

/** Parts of a coach's line the strip already says in its own places: the verdict, the fault, the next take's hand, size and tempo. */
const SAID: Record<'en' | 'he', RegExp> = {
  en: /^(clean|nice|great|almost|not yet|passed|not clean yet)( — again)?$|^(now|next): |^♩|^(once more|again|faster|slower|a little (slower|faster)|same tempo|another passage)\b|^(right|left) hand$|^both hands$|^(clean|passed) — .*♩|\d+% right$|^(one|two|three|four) octaves?$|^(parallel|contrary) motion$|— again$|^in free time$|^that is the list$/i,
  he: /^(נקי|יפה|מצוין|כמעט|עוד לא|עבר|עוד לא נקי)( — שוב)?$|^(עכשיו|הבא): |^♩|^(עוד פעם|שוב|מהר יותר|לאט יותר|קצת ((לאט|מהר) יותר|יותר (לאט|מהר))|אותו טמפו|קטע אחר)|^יד (ימין|שמאל)$|^שתי ידיים$|^(נקי|עבר) — .*♩|\d+% נכון$|^(אוקטבה אחת|(שתי|שלוש|ארבע) אוקטבות)$|^תנועה (מקבילה|נגדית)$|— שוב$|^זה הכול לרשימה$|^בקצב חופשי$/,
};
/** What a coach's line says beyond the strip's own places ("Two steps slower", "The hard bars alone, slower", "Target reached"):
 *  shown as its small note, so nothing Toni says is missing on screen. `known`: the lines shown already. Null: nothing more. */
export function leftOver(text: string, lang: 'en' | 'he', known: readonly (string | null | undefined)[] = []): string | null {
  const plain = (x: string) => bare(x.replace(/[⁠⁦-⁩]/g, ''));
  const had = known.filter((x): x is string => !!x).map(plain);
  const rest = text.split(/(?<=[.!?])\s+/).filter((s) => {
    const p = plain(s);
    return !!p && !SAID[lang].test(p) && !had.some((k) => p === k || k.includes(p) || p.startsWith(k));
  });
  return rest.length ? rest.map((x) => x.trim()).join(' ').replace(/[.]$/, '') : null;
}

const FEW: Record<'en' | 'he', readonly string[]> = { en: ['', 'one note', 'two notes', 'three notes', 'four notes', 'five notes', 'six notes', 'seven notes', 'eight notes', 'nine notes'], he: ['', 'צליל אחד', 'שני צלילים', 'שלושה צלילים', 'ארבעה צלילים', 'חמישה צלילים', 'שישה צלילים', 'שבעה צלילים', 'שמונה צלילים', 'תשעה צלילים'] };
const few = (n: number): T2 => ({ en: FEW.en[n] ?? `${n} notes`, he: FEW.he[n] ?? `${n} צלילים` });
/** The bar a take of a piece missed most: "Bar 3 needs work: two notes to fix". `bar`: its name as printed. */
export function barLine(bar: T2, n: number): T2 {
  const w = few(n);
  return n === 1 ? { en: `${cap(bar.en)}: one note to fix`, he: `${bar.he}: צליל אחד לתיקון` } : { en: `${cap(bar.en)} needs work: ${w.en} to fix`, he: `${bar.he} דורשת עבודה: ${w.he} לתיקון` };
}
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

/** A piece's take its coach did not pass, whatever the notes alone would say. */
const VERDICT_NOT: ResultVerdict = 'not';
/** The result of a take of a piece, from what its coach measured: the notes marked on the staff, by bar, or the one issue. */
export function pieceWords(t: { clean: boolean; /** The grader's own word for a take that did not pass. */ graded?: TakeMetrics['verdict']; wrong: number; total: number; timed: boolean; worst?: { bar: T2; n: number } | null; /** What else went wrong when every note was right. */ issue?: string | null; /** Every slip recovered at once. */ recovery?: string | null }): ResultWords {
  const same = (x: string): T2 => ({ en: bare(x), he: bare(x) });
  if (t.clean) return { verdict: 'clean', line: t.recovery ? same(t.recovery) : goodLine({ right: t.total - t.wrong, total: t.total, timed: t.timed }), count: null };
  const line = t.wrong > 0 && t.worst ? barLine(t.worst.bar, t.worst.n) : t.issue ? same(t.issue) : null;
  return { verdict: t.graded && t.graded !== 'clean' ? t.graded : VERDICT_NOT, line, count: errorsLine({ wrong: t.wrong, total: Math.max(t.total, t.wrong) }) };
}
