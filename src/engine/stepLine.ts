// The step-down's one feedback line (SPEC-VARIATION-STEPS §6, owner 2026-12-14): it names what was measured against
// what is asked, what came off, and that it comes back — never a bare "not yet" (memory never-bare-not-yet), never a
// zero (no-discouraging-zeros), one line (practice-feedback-short; L-127: the measure leads and the tail stays within 8
// words, which resultLineSweep holds). Tempos and Latin axis names sit in their own
// isolates in Hebrew (isoLatin, tempoMark); a stacked combination's names stay outside isolates (no list inside one).
import { wordCount, type T2 } from './drills/coachPhrases';
import { isoLatin, tempoMark } from './drills/isoLatin';

/** What the line reports. `a` / `goal`: the take's share of notes right and the clean line (%); `m`: misses in a row. */
export type StepLineIn =
  | { k: 'axis'; axis: T2; ok: number; n: number; aim: number; need: 1 | 2 }
  /** An axis taken off after a variation take: the take's one diagnosis (missWhy: measured, aim) leads, then this tail. */
  | { k: 'off'; axis: T2; lead: T2; need: 1 | 2 }
  | { k: 'untimed' | 'hands'; bpm: number; a: number; goal: number; need: 1 | 2 }
  | { k: 'lh'; factor: T2; measured: T2; target: T2; need: 1 | 2 }
  | { k: 'back'; ease: 'axis' | 'untimed' | 'hands' | 'lh'; axis?: T2; bpm?: number }
  | { k: 'owed'; axis: T2 };

const he = (s: string): string => isoLatin(s);
const dot = (s: string): string => (/[.!?]$/.test(s) ? s : `${s}.`);
const cap = (s: string): string => (s ? s[0].toUpperCase() + s.slice(1) : s);
const retEn = (n: 1 | 2): string => (n === 1 ? '1 clean take' : '2 clean takes');
const retHe = (n: 1 | 2): string => (n === 1 ? 'פעם אחת נקי' : 'פעמיים נקי');
/** The share right, never a zero (§6: under 1 % reads "Most notes missed"). */
const rightEn = (a: number, goal: number): string => (Math.round(a) < 1 ? `Most notes missed (clean is ${goal}%)` : `${Math.round(a)}% right (clean is ${goal}%)`);
const rightHe = (a: number, goal: number): string => (Math.round(a) < 1 ? `רוב הצלילים לא נוגנו (נקי זה ${goal}%)` : `${Math.round(a)}% נכון (נקי זה ${goal}%)`);

/** The tail every axis line shares (8 words at most, the sweep's rest-of-line budget): what comes off, and the way back; a
 *  name too long for the budget gives way to "Off for now". */
export const offTail = (need: 1 | 2, axis?: T2): T2 => {
  const named = axis ? { en: `Without ${axis.en}; back after ${retEn(need)}.`, he: `בלי ${he(axis.he)}; חוזר אחרי ${retHe(need)}.` } : null;
  return named && wordCount(named.en) <= 8 ? named : { en: `Off for now; back after ${retEn(need)}.`, he: `בינתיים בלי זה; חוזר אחרי ${retHe(need)}.` };
};

/** The step-down line in both languages (pure). */
export function stepLine(o: StepLineIn): T2 {
  switch (o.k) {
    case 'axis':
      return o.ok >= 1
        ? { en: `${cap(o.axis.en)}: ${o.ok} of ${o.n}; aim ${o.aim}. ${offTail(o.need).en}`, he: `${he(o.axis.he)}: ${o.ok} מתוך ${o.n}; יעד: ${o.aim}. ${offTail(o.need).he}` }
        : { en: `${cap(o.axis.en)} is the hardest part (aim ${o.aim} of ${o.n}). ${offTail(o.need).en}`, he: `${he(o.axis.he)} הוא החלק הקשה (יעד: ${o.aim} מתוך ${o.n}). ${offTail(o.need).he}` };
    case 'off': {
      const t = offTail(o.need, o.axis);
      return { en: `${dot(o.lead.en)} ${t.en}`, he: `${dot(o.lead.he)} ${t.he}` };
    }
    case 'untimed':
      return { en: `At ${tempoMark(o.bpm, 'en')}: ${rightEn(o.a, o.goal)}. Without the click for now; after ${retEn(o.need)}, back at ${tempoMark(o.bpm, 'en')}.`, he: `ב־${tempoMark(o.bpm, 'he')}: ${rightHe(o.a, o.goal)}. בינתיים בלי קליק; אחרי ${retHe(o.need)}, חזרה ל־${tempoMark(o.bpm, 'he')}.` };
    case 'hands':
      return { en: `At ${tempoMark(o.bpm, 'en')}: ${rightEn(o.a, o.goal)}. Each hand alone for now; after ${retEn(o.need)}, together again.`, he: `ב־${tempoMark(o.bpm, 'he')}: ${rightHe(o.a, o.goal)}. בינתיים כל יד לבד; אחרי ${retHe(o.need)}, שוב יחד.` };
    case 'lh':
      return { en: `${cap(o.factor.en)}: ${o.measured.en} (aim ${o.target.en}). A simpler left hand for now; yours comes back after ${retEn(o.need)}.`, he: `${he(o.factor.he)}: ${he(o.measured.he)} (היעד ${he(o.target.he)}). בינתיים יד שמאל פשוטה יותר; שלך חוזרת אחרי ${retHe(o.need)}.` };
    case 'back':
      if (o.ease === 'axis') return { en: `Back on: ${o.axis?.en ?? ''}.`, he: `חוזרים: ${he(o.axis?.he ?? '')}.` };
      if (o.ease === 'untimed') return { en: `Back in time: ${tempoMark(o.bpm ?? 0, 'en')}.`, he: `חזרה לקצב: ${tempoMark(o.bpm ?? 0, 'he')}.` };
      if (o.ease === 'hands') return { en: 'Hands together again.', he: 'שוב שתי הידיים יחד.' };
      return { en: 'Your left hand again.', he: 'שוב יד שמאל שלך.' };
    case 'owed':
      return { en: `First, ${o.axis.en} again: it came off last time.`, he: `קודם ${he(o.axis.he)} שוב: בפעם הקודמת זה ירד.` };
  }
}

/** The chip legend entry for an axis taken off (§6, memory symbol-legend). */
export const STEP_OFF_LEGEND: T2 = { en: 'Off for now, comes back', he: 'ירד בינתיים, יחזור' };
