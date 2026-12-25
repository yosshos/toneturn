// The key session's coach phrases (SPEC-KEY-SESSION-2 §6, owner 2026-11-25): short fixed lines, the same every time,
// so each one is pre-recorded like the lessons (src/speech/voice/lines.ts 'coach') and every device speaks them — phones
// without WebGPU too. A coach line is a few of these in a row (shown together, spoken one by one); tempi are said as
// numbers ("seventy-two"). No level titles are spoken. Pure.

import { diagSayList } from '../diagnose/lines';
import { tempoMark } from './isoLatin';

export type T2 = { en: string; he: string };

export const PHRASES = {
  right: { en: 'Right hand.', he: 'יד ימין.' },
  left: { en: 'Left hand.', he: 'יד שמאל.' },
  both: { en: 'Both hands.', he: 'שתי ידיים.' },
  oct1: { en: 'One octave.', he: 'אוקטבה אחת.' },
  oct2: { en: 'Two octaves.', he: 'שתי אוקטבות.' },
  oct3: { en: 'Three octaves.', he: 'שלוש אוקטבות.' },
  oct4: { en: 'Four octaves.', he: 'ארבע אוקטבות.' },
  contrary: { en: 'Contrary motion.', he: 'תנועה נגדית.' },
  // SPEC-DIAGNOSTIC-FEEDBACK §7 (rule B1): the default said out loud when a neighbouring item differs
  parallel: { en: 'Parallel motion.', he: 'תנועה מקבילה.' },
  apart3: { en: 'A third apart.', he: 'בהפרש טרצה.' },
  apart6: { en: 'A sixth apart.', he: 'בהפרש סקסטה.' },
  apart10: { en: 'A tenth apart.', he: 'בהפרש דצימה.' },
  formula: { en: 'Formula pattern.', he: 'תבנית פורמולה.' },
  straight: { en: 'Straight eighths.', he: 'שמיניות ישרות.' },
  swing: { en: 'Swing the eighths.', he: 'שמיניות בסווינג.' },
  even: { en: 'Even notes.', he: 'צלילים שווים.' },
  rhythm: { en: 'A new rhythm.', he: 'מקצב חדש.' },
  major: { en: 'Major.', he: 'מז׳ור.' },
  harmonic: { en: 'Harmonic minor.', he: 'מינור הרמוני.' },
  melodic: { en: 'Melodic minor.', he: 'מינור מלודי.' },
  natural: { en: 'Natural minor.', he: 'מינור טבעי.' },
  otherScale: { en: 'Another scale.', he: 'סולם אחר.' },
  together: { en: 'Together.', he: 'יחד.' },
  broken: { en: 'Broken.', he: 'שבור.' },
  free: { en: 'In free time.', he: 'בקצב חופשי.' },
  pulse: { en: 'Feel the pulse.', he: 'עכשיו עם הדופק.' },
  quarters: { en: 'In quarters.', he: 'ברבעים.' },
  eighths: { en: 'Now in eighths.', he: 'עכשיו בשמיניות.' },
  sixteenths: { en: 'Sixteenths.', he: 'שש־עשריות.' },
  triplets: { en: 'Triplet feel: three notes per beat.', he: 'תחושת טריולה: שלושה צלילים בפעמה.' },
  faster: { en: 'Faster.', he: 'מהר יותר.' },
  // SPEC-CLIMB-SYNC §2.5: the challenge take
  challenge: { en: "Let's try something harder.", he: 'בוא ננסה משהו מאתגר.' },
  newLevel: { en: "That's your level now.", he: 'זו הרמה שלך עכשיו.' },
  backTo: { en: 'Back to the tempo before.', he: 'חוזרים לטמפו הקודם.' },
  // SPEC-PRACTICE-LOOP §3.6.4: a near miss — the follow-up, a little slower (the tempo chip says its ♩)
  chalFollow: { en: 'Close. Again a little slower.', he: 'קרוב. שוב קצת לאט יותר.' },
  // §3.6.4: a localized miss — the bars that broke are marked; the planned take resumes
  chalSpot: { en: 'Most of it held — the marked bars broke.', he: 'רוב זה החזיק — התיבות המסומנות נשברו.' },
  hold: { en: 'Hold this tempo.', he: 'נשארים בטמפו הזה.' },
  slower: { en: 'A little slower.', he: 'קצת לאט יותר.' },
  again: { en: 'Again.', he: 'שוב.' },
  clean: { en: 'Clean.', he: 'נקי.' },
  nice: { en: 'Nice.', he: 'יפה.' },
  great: { en: 'Great.', he: 'מצוין.' },
  easy: { en: 'That was easy for you.', he: 'זה היה קל לך.' },
  almost: { en: 'Almost.', he: 'כמעט.' },
  notYet: { en: 'Not yet.', he: 'עוד לא.' },
  noRush: { en: 'No rush.', he: 'בלי למהר.' },
  // owner 2026-11-27: not a cap for the day — the best so far (a later take may pass it)
  limit: { en: "That's your best for now.", he: 'זה השיא שלך עד עכשיו.' },
  target: { en: 'Target reached.', he: 'הגעת ליעד.' },
  speed: { en: 'Now the speed.', he: 'עכשיו המהירות.' },
  theSpeed: { en: 'The speed.', he: 'המהירות.' },
  check: { en: 'A quick check first.', he: 'קודם בדיקה קצרה.' },
  known: { en: 'You know this. Moving on.', he: 'את זה כבר יודעים. ממשיכים.' },
  stage: { en: 'Next stage.', he: 'השלב הבא.' },
  nextScale: { en: 'Next: the scale.', he: 'הבא: הסולם.' },
  nextThirds: { en: 'Next: thirds.', he: 'הבא: טרצות.' },
  nextTriads: { en: 'Next: triads.', he: 'הבא: משולשים.' },
  nextSevenths: { en: 'Next: seventh chords.', he: 'הבא: ספטאקורדים.' },
  nextOther: { en: 'Next exercise.', he: 'התרגיל הבא.' },
  // owner 2026-12-05 (the scale at ♩150 eighths, then thirds at ♩54 quarters): a new exercise starts from its own last
  // clean tempo, not the one just played — said, so the drop is not a surprise
  newSlower: { en: 'A new exercise, so it starts from its own tempo, slower, and climbs from there.', he: 'תרגיל חדש, אז מתחילים מהקצב שלו, לאט יותר, ומטפסים משם.' },
  backScale: { en: 'Back to the scale.', he: 'חוזרים לסולם.' },
  // owner 2026-12-05: the lead-in before an arpeggio (or another exercise built on a scale) in a key (coach.ts leadLineOf)
  leadArp: { en: 'Arpeggios build on the scale.', he: 'ארפג׳ים נבנים על הסולם.' },
  leadNeeds: { en: 'This needs a Harmony step first.', he: 'התרגיל הזה צריך קודם שלב בהרמוניה.' },
  leadOn: { en: 'This builds on the scale.', he: 'התרגיל הזה נבנה על הסולם.' },
  pickUp: { en: 'Next time:', he: 'בפעם הבאה:' },
  listen: { en: 'Listen first.', he: 'קודם מקשיבים.' },
  warm: { en: 'Warm-up.', he: 'חימום.' },
  // owner Q42 (2026-12-06, warmUp.ts): the declared warm-up, its one repeat after a miss, then the measuring take
  warmUp80: { en: 'Warm-up at 80 %.', he: 'חימום ב־80 אחוז.' },
  warmAgain: { en: 'The warm-up again, a little slower.', he: 'שוב החימום, קצת לאט יותר.' },
  lastTempo: { en: "Now at last time's tempo.", he: 'עכשיו בטמפו של הפעם הקודמת.' },
  // owner 2026-12-10 (drills no-stall rec 6): the take's condition line while the measuring take is played
  measureTake: { en: "Measuring take at last time's tempo", he: 'טייק מדידה בקצב של הפעם הקודמת' },
  done: { en: "That's the session.", he: 'זה הסשן.' },
  position: { en: 'One position.', he: 'מצב אחד.' },
  positions: { en: 'Two positions joined.', he: 'שני מצבים מחוברים.' },
  nps3: { en: 'Three notes per string.', he: 'שלושה צלילים במיתר.' },
  neck: { en: 'The whole neck.', he: 'כל הצוואר.' },
  doubleStops: { en: 'Double stops.', he: 'צלילים כפולים.' },
  doubleThirds: { en: 'Double thirds.', he: 'טרצות כפולות.' },
  blockChords: { en: 'Block chords.', he: 'אקורדים בבלוק.' },
  tripletsAgain: { en: 'Triplets.', he: 'טריולות.' },
  nextVoicing: { en: 'Next voicing.', he: 'הפריסה הבאה.' },
  handsSep: { en: 'Hands separately first.', he: 'קודם כל יד לחוד.' },
  leaveIt: { en: "Let's leave it for today.", he: 'נשאיר את זה להיום.' },
  reviewHere: { en: 'A short review at this tempo.', he: 'חזרה קצרה בטמפו הזה.' },
  nextOne: { en: 'Next one.', he: 'הבא בתור.' },
  review: { en: 'A short review at the target.', he: 'חזרה קצרה בטמפו היעד.' },
  resume: { en: 'From where we stopped.', he: 'ממשיכים מאיפה שעצרנו.' },
  backTempo: { en: 'Back to the last clean tempo.', he: 'חוזרים לטמפו הנקי האחרון.' },
  // owner 2026-11-29: at the target the key session thins the click (expr.ts clickSay, sentence-cased; a test pins them)
  sameTempo: { en: 'Same tempo.', he: 'אותו טמפו.' },
  clickAll: { en: 'The click on every beat.', he: 'הקליק על כל פעמה.' },
  click13: { en: 'The click only on 1 and 3.', he: 'הקליק רק על 1 ו־3.' },
  click24: { en: 'The click only on 2 and 4.', he: 'הקליק רק על 2 ו־4.' },
  clickOne: { en: 'The click only on 1.', he: 'הקליק רק על 1.' },
  clickGap: { en: 'A bar with the click, a bar without.', he: 'תיבה עם קליק ותיבה בלי.' },
  clickBar2: { en: 'The click only on 1, every 2 bars.', he: 'הקליק רק על 1, כל 2 תיבות.' },
  clickBar4: { en: 'The click only on 1, every 4 bars.', he: 'הקליק רק על 1, כל 4 תיבות.' },
  // owner 2026-12-06 (the variation layer, variation.ts): a dynamics lens or an approach lick on an acquired item
  varyCresc: { en: 'Now with a crescendo.', he: 'עכשיו עם קרשנדו.' },
  varyAccent: { en: 'Now accent every fourth note.', he: 'עכשיו הטעמה כל צליל רביעי.' },
  varyP: { en: 'Now even and soft.', he: 'עכשיו אחיד ושקט.' },
  varyF: { en: 'Now even and strong.', he: 'עכשיו אחיד וחזק.' },
  varyStacc: { en: 'Now staccato.', he: 'עכשיו סטקטו.' },
  varyLick1: { en: 'Now lick 1 before each shape.', he: 'עכשיו ליק 1 לפני כל צורה.' },
  varyLick2: { en: 'Now lick 2, the enclosure.', he: 'עכשיו ליק 2, הכיתור.' },
  varyLick3: { en: 'Now lick 3, the long enclosure.', he: 'עכשיו ליק 3, הכיתור הארוך.' },
  // canon wave 5 (variationAxes.ts): the other built axes
  varyFeel: { en: 'Now swing the 8ths.', he: 'עכשיו שמיניות בסווינג.' },
  varyReg: { en: 'Now an octave away.', he: 'עכשיו באוקטבה אחרת.' },
  varyRhy: { en: 'Now in dotted rhythm.', he: 'עכשיו בריתמוס מנוקד.' },
  varyColour: { en: 'Now the dominant with its sharp 9.', he: 'עכשיו הדומיננט עם ה־9 המוגבהת.' },
  // owner 2026-12-08: the hand split (the brief names the split itself)
  varySplit: { en: 'Now the same chords, split another way between the hands.', he: 'עכשיו אותם אקורדים, בחלוקה אחרת בין הידיים.' },
  // B11 (owner 2026-12-13): an improvisation round under its constraints (the brief names them)
  varyCon: { en: 'Now the same form, with this round’s rules.', he: 'עכשיו אותה צורה, עם הכללים של הסבב הזה.' },
  // owner 2026-12-17 late: a voicing route (the brief names the route and its start voicing)
  varyRoute: { en: 'Now the same voicing along a route of roots.', he: 'עכשיו אותו ווייסינג לאורך מסלול של שורשים.' },
  backStraight: { en: 'Back to the plain version.', he: 'חוזרים לגרסה הרגילה.' },
} as const satisfies Record<string, T2>;

export type PhraseId = keyof typeof PHRASES;

const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

/** A number in English words, 1–999 ("seventy-two", "one hundred and twelve"). */
export function numberWords(n: number): string {
  const k = Math.round(n);
  if (k <= 0) return 'zero';
  if (k >= 100) {
    const h = Math.floor(k / 100);
    const r = k % 100;
    return `${ONES[h]} hundred${r ? ` and ${numberWords(r)}` : ''}`;
  }
  if (k < 20) return ONES[k];
  const t = Math.floor(k / 10);
  const o = k % 10;
  return o ? `${TENS[t]}-${ONES[o]}` : TENS[t];
}

/** The coach's tempi said aloud (♩ ranges a take can be played at). */
export const TEMPO_MIN = 30;
export const TEMPO_MAX = 240;

/** A tempo as a spoken phrase: "Seventy-two." (recorded for every ♩ in TEMPO_MIN…TEMPO_MAX). */
export function tempoPhrase(bpm: number): string {
  const w = numberWords(bpm);
  return `${w[0].toUpperCase()}${w.slice(1)}.`;
}

/** Every fixed English coach phrase, in one list (the voice inventory records each one). */
export function coachPhraseList(): string[] {
  const out: string[] = Object.values(PHRASES).map((p) => p.en);
  for (let b = TEMPO_MIN; b <= TEMPO_MAX; b++) out.push(tempoPhrase(b));
  // SPEC-DIAGNOSTIC-FEEDBACK §6.1: the diagnosis lines' fixed spoken parts (Hebrew is shown, never spoken)
  for (const x of diagSayList()) if (!out.includes(x)) out.push(x);
  return out;
}

/** The note values a pulse is played in (U9: every tempo shown with the note value actually played). */
export const UNIT: Record<number, T2> = {
  0.5: { en: 'half notes', he: 'חצאים' },
  1: { en: 'quarters', he: 'רבעים' },
  2: { en: 'eighths', he: 'שמיניות' },
  3: { en: 'triplets', he: 'טריולות' },
  4: { en: '16ths', he: 'שש־עשריות' },
};
/** "♩84 quarters" (Hebrew: the tempo isolated left-to-right so it never flips, isoLatin tempoMark); no unit for other note values. */
export function tempoText(bpm: number, per: number | undefined, lang: 'en' | 'he'): string {
  const u = per ? UNIT[per] : undefined;
  const t = tempoMark(bpm, lang);
  // Hebrew reads "♩76 ברבעים" (in quarters)
  return u ? (lang === 'he' ? `${t} ב${u.he}` : `${t} ${u.en}`) : t;
}

/** A coach line: shown in both languages, spoken phrase by phrase (English `say`, Hebrew `sayHe`) so every part is a fixed line. */
export interface CoachLine extends T2 {
  say?: string[];
  sayHe?: string[];
  /** SPEC-DIAGNOSTIC-FEEDBACK §6.1: the Hebrew speaks only `sayHe` (possibly nothing) — a diagnosis line is shown, never spoken. */
  quietHe?: boolean;
}

export type LinePart = PhraseId | { bpm: number; per?: number } | T2 | null | undefined | false;

/**
 * L-127 (owner 2026-12-06, said four times): the line after a take is ONE short line — the verdict or the single most
 * useful diagnosis, what comes next, the tempo — then the count-in; the details are on the staff, the long debrief at the
 * session's end. At most this many words, and this many characters (one line on a 390 px phone).
 */
export const RESULT_WORDS = 12;
export const RESULT_CHARS = 56;
/** Words as a reader counts them: "♩100" is one, a dash none. */
export const wordCount = (s: string): number => s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
/** A raw token no learner should read (L-128): "(+7 more)", "+23", a decimal beat ("beat 1.99"), an id, NaN. */
export const RAW_TOKEN = /\(\+\d|(^|\s)\+\d+\b(?!\s?(XP|%))|\bbeats?\s+\d+\.\d|\b\d+\.\d+\s*(beats?)\b|\bNaN\b|\bundefined\b|\bnull\b|[a-z]+:[a-z0-9-]+:\d|\{\d\}/;

/** One part of a result line: `must` parts always stay; the others by `pri` (lower first) while the line fits. */
export interface FitPart {
  l: CoachLine | null | undefined | false;
  must?: boolean;
  pri?: number;
  /** A shorter form: a must's when the musts alone overrun the line (the diagnosis stays on the staff), an optional
   *  part's when its full form does not fit. */
  alt?: CoachLine;
}
/** The parts that fit the result line's budget (L-127), in their own order: every `must`, then the optional ones by
 *  priority while the shown line stays within RESULT_WORDS words and RESULT_CHARS characters. Spoken parts follow. */
export function fitLine(parts: FitPart[], max: { words: number; chars: number } = { words: RESULT_WORDS, chars: RESULT_CHARS }): CoachLine {
  const xs = parts.map((p, i) => ({ ...p, i })).filter((p): p is typeof p & { l: CoachLine } => !!p.l && !!(p.l.en || p.l.he));
  const keep = new Set(xs.filter((p) => p.must).map((p) => p.i));
  const text = (ids: Set<number>) => xs.filter((p) => ids.has(p.i)).map((p) => p.l.en).join(' ');
  const over = (t: string) => wordCount(t) > max.words || t.length > max.chars;
  // the musts alone too long: their shorter forms, one at a time, until they fit
  for (const p of xs) if (p.must && p.alt && over(text(keep))) p.l = p.alt;
  for (const p of xs.filter((x) => !x.must).sort((a, b) => (a.pri ?? 5) - (b.pri ?? 5) || a.i - b.i)) {
    const next = new Set([...keep, p.i]);
    if (!over(text(next))) keep.add(p.i);
    else if (p.alt) {
      const full = p.l;
      p.l = p.alt;
      if (!over(text(next))) keep.add(p.i);
      else p.l = full;
    }
  }
  const on = xs.filter((p) => keep.has(p.i)).map((p) => p.l);
  const out: CoachLine = { en: on.map((x) => x.en).join(' '), he: on.map((x) => x.he).join(' '), say: on.flatMap((x) => x.say ?? []), sayHe: on.flatMap((x) => x.sayHe ?? []) };
  if (on.some((x) => x.quietHe)) out.quietHe = true;
  return out;
}

/** Phrases (and tempi, shown as ♩n with the note value and said as words) joined into one line; a part repeated
 *  right after itself is dropped (S11). */
export function line(...parts: LinePart[]): CoachLine {
  const en: string[] = [];
  const he: string[] = [];
  const say: string[] = [];
  const sayHe: string[] = [];
  for (const p of parts) {
    if (!p) continue;
    let e: string;
    let h: string;
    let s: string | null = null;
    let sh: string | null = null;
    if (typeof p === 'string') {
      e = PHRASES[p].en;
      h = PHRASES[p].he;
      s = e;
      sh = h;
    } else if ('bpm' in p) {
      const b = Math.round(p.bpm);
      e = `${tempoText(b, p.per, 'en')}.`;
      h = `${tempoText(b, p.per, 'he')}.`;
      if (b >= TEMPO_MIN && b <= TEMPO_MAX) s = tempoPhrase(b);
      sh = h;
    } else {
      e = p.en;
      h = p.he;
    }
    if (en[en.length - 1] === e) continue;
    en.push(e);
    he.push(h);
    if (s) say.push(s);
    if (sh) sayHe.push(sh);
  }
  return { en: en.join(' '), he: he.join(' '), say, sayHe };
}

// ── AUDIT-UNIFY step 4 (owner 2026-12-06): ONE phrase source for the list runs and the ladder ──────────────────────────
// The hands-free line after a take in Drills, Licks and Encore (handsFree hfStep, the technique run), the free-time /
// quarters stage lines, and the tempo ladder's message (ladder.ts applyTake). The words were copied in four places; they
// live here now, word for word as they were (the canonical lines), and every caller builds its line from them.

const T = (en: string, he: string): T2 => ({ en, he });
/** " Now: <next>." after a line (the next item of the list), " That is the list." at its end, nothing when unknown; " Another
 *  passage." when the list is at its end but the item is a fresh one (a new passage is drawn for every take, `passage`). */
export const nextTail = (next: T2 | null | undefined, end = false, passage = false): T2 => (next ? T(` Now: ${next.en}.`, ` עכשיו: ${next.he}.`) : passage ? T(' Another passage.', ' קטע נוסף.') : end ? T(' That is the list.', ' זה הכול לרשימה.') : T('', ''));
/** " Once more.": the same music again (a run's last item that goes on by itself). */
export const ONCE_MORE: T2 = T(' Once more.', ' עוד פעם.');
/** A miss line without its full stop (missLine, a diagnosis line). */
const bare = (ml: T2): T2 => T(ml.en.replace(/[.]$/, ''), ml.he.replace(/[.]$/, ''));

export const RUN_LINES = {
  /** Clean, and the ladder climbs at once. */
  faster: (bpm: number) => T(`Clean. Faster: ♩${bpm}.`, `נקי. מהר יותר: ${tempoMark(bpm, 'he')}.`),
  /** Clean, the item stays (a lick's own run). */
  onceMore: () => T('Clean. Once more.', 'נקי. עוד פעם.'),
  /** Clean, then what follows (nextTail). */
  clean: (tail: T2 = T('', '')) => T(`Clean.${tail.en}`, `נקי.${tail.he}`),
  /** A quick confirmation take not clean (SPEC-LEVEL-TEST-ADAPTIVE §6.6): what was heard, then on (it is a learning step now). */
  confirmMiss: (ml: T2, tail: T2 = T('', '')) => T(`${bare(ml).en}.${tail.en}`, `${bare(ml).he}.${tail.he}`),
  /** The MOVE_ON-th not-clean take in a row: on to the next item. */
  comeBack: (tail: T2 = T('', '')) => T(`We'll come back to this.${tail.en}`, `נחזור לזה אחר כך.${tail.he}`),
  /** A hold (slips within the free ones, the octave, one hand alone…): the same tempo again. */
  again: (ml: T2) => T(`${bare(ml).en} — again.`, `${bare(ml).he} — שוב.`),
  /** "Almost": the same tempo again. */
  almostAgain: (ml: T2) => T(`Almost. ${bare(ml).en} — again.`, `כמעט. ${bare(ml).he} — שוב.`),
  /** A counted miss at the lowest tempo the item is played at (its written start: step.ts floorBpm): nothing slower comes. */
  sameTempo: (ml: T2) => T(`${bare(ml).en}. Once more, same tempo.`, `${bare(ml).he}. שוב, באותו טמפו.`),
  /** A "one" miss, or the HOLDS_BACK-th hold stepping back one mark. */
  littleSlower: (ml: T2) => T(`${bare(ml).en}. A little slower.`, `${bare(ml).he}. קצת לאט יותר.`),
  /** The ALMOSTS_TO_EASE-th "almost" in a row (the drill coach): one step easier. */
  almostSlower: () => T('Almost. A little slower.', 'כמעט. קצת לאט יותר.'),
  /** A "two" / "reset" miss. */
  slower: (ml: T2) => T(`${bare(ml).en}. Slower.`, `${bare(ml).he}. לאט יותר.`),
  /** A miss whose grade has a line of its own (a spot fix, a break, a reset: tempoRule missGradeLine). */
  graded: (ml: T2, gl: T2) => T(`${bare(ml).en}. ${gl.en}.`, `${bare(ml).he}. ${gl.he}.`),
  /** Free time / quarters, not clean: again, no rush. */
  noRush: (ml?: T2) => (ml ? T(`${bare(ml).en}. Again, no rush.`, `${bare(ml).he}. שוב, בלי למהר.`) : T('Again, no rush.', 'שוב, בלי למהר.')),
  /** Encore's stage line, not clean. */
  noRushAgain: () => T('No rush — again.', 'בלי למהר — שוב.'),
  /** The untimed stages, clean: at tempo / in quarters / once more untimed. */
  nowAtTempo: (bpm: number) => T(`Clean. Now at tempo: ♩${bpm}.`, `נקי. עכשיו בטמפו: ${tempoMark(bpm, 'he')}.`),
  nowQuarters: () => T('Clean. Now in time: quarters at ♩60.', `נקי. עכשיו בזמן: ברבעים, ${tempoMark(60, 'he')}.`),
  onceMoreFree: () => T('Clean. Once more in free time.', 'נקי. עוד פעם אחת בלי קצב.'),
  /** Encore's stage lines (no "Clean." before them). */
  quartersNext: () => T('Now in time: quarters at ♩60.', `עכשיו בזמן: ברבעים, ${tempoMark(60, 'he')}.`),
  readyForTempo: (bpm: number) => T(`Ready for tempo: ♩${bpm}.`, `מוכנים לטמפו: ${tempoMark(bpm, 'he')}.`),
  oneMoreFree: () => T('One more clean take in free time.', 'עוד פעם אחת נקייה בלי קצב.'),
  /** A piece's part taken with one hand alone (`alone`: "Right hand alone", the instrument's own name for the part): clean twice, back to both. */
  handAloneTwice: (alone: T2) => T(`${alone.en}: clean twice. Both hands again.`, `${alone.he}: נקי פעמיים. חוזרים לשתי הידיים.`),
  /** The same, clean once: one more, then both hands. */
  handAloneMore: (alone: T2) => T(`${alone.en}: clean. One more, then both hands.`, `${alone.he}: נקי. עוד פעם אחת, ואז שתי הידיים.`),
};

/**
 * The line of a take that was not clean in a list run (Drills, Licks, Encore), said from the tempo that really comes next (step.ts
 * retryStep: `from` the take's ♩, `to` the next one), never from the grade alone: at its written start an item said "Slower." and
 * played at the same tempo again (played run, 2026-12-23). `grade`: the miss's grade (none for "almost"); `gl`: the grade's own line.
 */
export function retryLine(ml: T2, o: { from: number; to: number; grade?: 'hold' | 'one' | 'two' | 'reset'; almost?: boolean; gl?: T2 | null }): T2 {
  const hold = !!o.almost || !o.grade || o.grade === 'hold';
  if (o.to < o.from - 1e-9) return hold ? RUN_LINES.littleSlower(ml) : o.gl ? RUN_LINES.graded(ml, o.gl) : o.grade === 'one' ? RUN_LINES.littleSlower(ml) : RUN_LINES.slower(ml);
  return o.almost ? RUN_LINES.almostAgain(ml) : !hold ? RUN_LINES.sameTempo(ml) : o.gl ? RUN_LINES.graded(ml, o.gl) : RUN_LINES.again(ml);
}

/** The tempo ladder's message after a take (ladder.ts applyTake). */
export const LADDER_LINES = {
  levelTempo: (goal: number) => T(`Level tempo reached: ♩ ${goal}`, `הגעתם לטמפו של השלב: ${tempoMark(goal, 'he', ' ')}`),
  raised: (at: number, goal: number, n = 3) => T(`${n} clean at ♩ ${at} → ♩ ${goal}`, `${n} נקיים ב-${tempoMark(at, 'he', ' ')} → ${tempoMark(goal, 'he', ' ')}`),
  cleanCount: (k: number, at: number, n = 3) => T(`Clean ${k}/${n} at ♩ ${at}`, `נקי ${k}/${n} ב-${tempoMark(at, 'he', ' ')}`),
  cleanUnder: (at: number, goal: number) => T(`Clean at ♩ ${at} — today's goal ♩ ${goal}`, `נקי ב-${tempoMark(at, 'he', ' ')} — היעד היום ${tempoMark(goal, 'he', ' ')}`),
  backToClean: (goal: number) => T(`Back to ♩ ${goal}, your clean tempo — then climb again`, `חוזרים ל-${tempoMark(goal, 'he', ' ')}, הטמפו הנקי — ומטפסים שוב`),
  twoMisses: (goal: number) => T(`Two misses — down to ♩ ${goal}, then climb again`, `שתי החמצות — יורדים ל-${tempoMark(goal, 'he', ' ')} ומטפסים שוב`),
  manyMissed: (goal: number) => T(`Many notes missed — down to ♩ ${goal}, then climb again`, `הרבה צלילים החטאו — יורדים ל-${tempoMark(goal, 'he', ' ')} ומטפסים שוב`),
  backToStart: (goal: number) => T(`Back to the start tempo, ♩ ${goal}: one clean take, then climb again`, `חוזרים לטמפו ההתחלה, ${tempoMark(goal, 'he', ' ')}: פעם אחת נקי, ואז מטפסים שוב`),
  notYet: (goal: number) => T(`Not yet — again at ♩ ${goal}`, `עוד לא — שוב ב-${tempoMark(goal, 'he', ' ')}`),
  almost: (goal: number) => T(`Almost — again at ♩ ${goal}`, `כמעט — שוב ב-${tempoMark(goal, 'he', ' ')}`),
};

// ── the piece loop's untimed pass (owner 2026-12-08; SPEC-PRACTICE-LOOP P5 left the untimed lines) ─────────────────────────────────────────────
// One short line per move, naming what happened in the bars (the notes not right there, the share right) and what comes
// next. Bar ranges come in as labels in both languages (piece/toDrill barLabel), e.g. { en: 'bars 46–48', he: 'תיבות 46–48' }.

const capT = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
export const SPOT_LINES = {
  /** A timed take far under "almost": untimed once more. (The result strip counts the take's notes itself and leaves this share out:
   *  one number a take on screen, engine/resultWords.ts.) */
  free: (loop: T2, pct: number) => T(`${capT(loop.en)}: ${pct}% right. Once more, no click.`, `${loop.he}: ${pct}% נכון. עוד פעם, בלי קליק.`),
  /** The untimed passes are through (or skipped): the loop in time. */
  timed: (bpm: number) => T(`In time now: ♩ = ${bpm}.`, `עכשיו בקצב: ${tempoMark(bpm, 'he', ' = ')}.`),
};

// ── the piece coach's line after a take (piece/feedback.ts) ────────────────────────────────────────────────────────────

/** "3 wrong notes — again." / "3 צלילים שגויים — שוב." (one: "1 wrong note"). */
export function countLine(wrong: number, lang: 'en' | 'he', again = true): string {
  const he = lang === 'he';
  const n = Math.max(1, Math.round(wrong));
  const what = he ? (n === 1 ? 'צליל שגוי אחד' : `${n} צלילים שגויים`) : n === 1 ? '1 wrong note' : `${n} wrong notes`;
  return again ? (he ? `${what} — שוב.` : `${what} — again.`) : `${what}.`;
}
/** A take with nothing else to say (owner 2026-12-05: "X wrong notes, again" or "passed" — never silence). */
export const PASSED = { en: 'Passed.', he: 'עבר.' } as const;
export const NOT_CLEAN = { en: 'Not clean yet — again.', he: 'עוד לא נקי — שוב.' } as const;
/** The same, when the next take is not a repeat (a new passage follows: the instruction comes after it, never "again"). */
export const NOT_CLEAN_MOVE = { en: 'Not clean yet.', he: 'עוד לא נקי.' } as const;
