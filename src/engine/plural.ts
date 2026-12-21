// The one plural helper for counted nouns in app text ("1 exercises" / "1 תרגילים" were shown wherever a template
// carried a count: the level words, the key round, the session frame). A leaf module (no imports).
//
//   • `oneCount(text, lang)`: a finished string, every "1 <plural noun>" of the table in its singular — English "1 exercise",
//     Hebrew "תרגיל אחד" (the number goes: Hebrew says "one" after the noun, in the noun's gender; "עוד 1 תרגילים" →
//     "עוד תרגיל אחד", "ב־1 תתי־תחומים" → "בתת־תחום אחד", "+1 תרגילים" → "+1 תרגיל"). Any other count is left alone.
//     The templates keep their plural noun (`{k} תרגילים`); the shared fillers (`lw`, the key round's lines) apply this.
//   • `countNoun(n, noun, lang)`: the count and its noun made from the table ("3 תרגילים", "תרגיל אחד", "2 exercises").

type Gender = 'm' | 'f';
/** [Hebrew plural, Hebrew singular, gender, English plural, English singular]. */
const NOUNS: readonly [string, string, Gender, string, string][] = [
  ['תרגילים', 'תרגיל', 'm', 'exercises', 'exercise'],
  ['סולמות', 'סולם', 'm', 'keys', 'key'],
  ['שלבים', 'שלב', 'm', 'stages', 'stage'],
  ['יחידות', 'יחידה', 'f', 'units', 'unit'],
  ['יצירות', 'יצירה', 'f', 'pieces', 'piece'],
  ['תתי־תחומים', 'תת־תחום', 'm', 'sub-areas', 'sub-area'],
  ['תחומים', 'תחום', 'm', 'areas', 'area'],
  ['סשנים', 'סשן', 'm', 'sessions', 'session'],
  ['צעדים', 'צעד', 'm', 'steps', 'step'],
  ['פריטים', 'פריט', 'm', 'items', 'item'],
  ['תיבות', 'תיבה', 'f', 'bars', 'bar'],
  ['רמות', 'רמה', 'f', 'levels', 'level'],
  ['ימים', 'יום', 'm', 'days', 'day'],
  ['דקות', 'דקה', 'f', 'minutes', 'minute'],
  ['שעות', 'שעה', 'f', 'hours', 'hour'],
  ['שבועות', 'שבוע', 'm', 'weeks', 'week'],
  ['משפטים', 'משפט', 'm', 'phrases', 'phrase'],
  ['ליקים', 'ליק', 'm', 'licks', 'lick'],
  ['נושאים', 'נושא', 'm', 'topics', 'topic'],
  ['מושגים', 'מושג', 'm', 'concepts', 'concept'],
  ['סיבובים', 'סיבוב', 'm', 'rounds', 'round'],
  ['סטנדרטים', 'סטנדרט', 'm', 'standards', 'standard'],
  ['חברים', 'חבר', 'm', 'friends', 'friend'],
  ['משימות', 'משימה', 'f', 'assignments', 'assignment'],
  ['חידות', 'חידה', 'f', 'puzzles', 'puzzle'],
  ['משחקים', 'משחק', 'm', 'games', 'game'],
  ['שיעורים', 'שיעור', 'm', 'lessons', 'lesson'],
  ['קורסים', 'קורס', 'm', 'courses', 'course'],
  ['נקודות', 'נקודה', 'f', 'points', 'point'],
  ['חלקים', 'חלק', 'm', 'parts', 'part'],
  ['ניסיונות', 'ניסיון', 'm', 'takes', 'take'],
  // a run's result lines (walk 2026-12-20: "1 נקיות"): the takes played, and the clean ones among them
  ['נגינות', 'נגינה', 'f', 'takes', 'take'],
  ['נקיות', 'נקייה', 'f', 'clean', 'clean'],
];

const HE_ONE = (gender: Gender): string => (gender === 'f' ? 'אחת' : 'אחד');
const HE_PLURALS = [...NOUNS].sort((a, b) => b[0].length - a[0].length).map((n) => n[0]);
const EN_PLURALS = [...NOUNS].sort((a, b) => b[3].length - a[3].length).map((n) => n[3].replace(/[-]/g, '\\-'));
const HE_BY_PLURAL = new Map(NOUNS.map((n) => [n[0], n] as const));
const EN_BY_PLURAL = new Map(NOUNS.map((n) => [n[3], n] as const));
const HEB = '\\u0590-\\u05FF';
// a "1" that is a whole number: not the end of 11, 21, 1.5, 3:1, ♩1, 1-2
const WHOLE = '(?<![\\d.,:/\\-–−♩])';
const HE_BARE_RE = new RegExp(`(\\+)?${WHOLE}1 (${HE_PLURALS.join('|')})(?![${HEB}])`, 'gu');
const HE_PREFIX_RE = new RegExp(`([בלמהכו])־1 (${HE_PLURALS.join('|')})(?![${HEB}])`, 'gu');
const EN_RE = new RegExp(`${WHOLE}1 (${EN_PLURALS.join('|')})(?![\\w-])`, 'g');

/** A finished string with every "1 <plural>" in its singular (English "1 exercise", Hebrew "תרגיל אחד"). */
export function oneCount(text: string, lang: 'he' | 'en'): string {
  if (!text.includes('1')) return text;
  if (lang === 'he') {
    // a prefix letter before the number ("ב־1 תרגילים") joins the noun: "בתרגיל אחד"
    const t = text.replace(HE_PREFIX_RE, (_m, p: string, noun: string) => {
      const n = HE_BY_PLURAL.get(noun)!;
      return `${p}${n[1]} ${HE_ONE(n[2])}`;
    });
    return t.replace(HE_BARE_RE, (_m, plus: string | undefined, noun: string) => {
      const n = HE_BY_PLURAL.get(noun)!;
      return plus ? `+1 ${n[1]}` : `${n[1]} ${HE_ONE(n[2])}`;
    });
  }
  return text.replace(EN_RE, (_m, noun: string) => `1 ${EN_BY_PLURAL.get(noun)![4]}`);
}

/** "3 תרגילים" / "תרגיל אחד" / "2 exercises" / "1 exercise": a count and a noun of the table (its Hebrew or English plural).
 *  A Hebrew prefix letter ("ב", "ל", "מ", "ה", "כ", "ו") joins the noun for one and takes the maqaf for the rest: "בתיבה אחת" / "ב־3 תיבות". */
export function countNoun(n: number, plural: string, lang: 'he' | 'en', prefix = ''): string {
  const row = lang === 'he' ? HE_BY_PLURAL.get(plural) : EN_BY_PLURAL.get(plural);
  const p = lang === 'he' && prefix ? prefix : '';
  if (!row) return `${p ? `${p}־` : ''}${n} ${plural}`;
  if (n !== 1) return `${p ? `${p}־` : ''}${n} ${plural}`;
  return lang === 'he' ? `${p}${row[1]} ${HE_ONE(row[2])}` : `1 ${row[4]}`;
}
