// Coaching (spec X.4): personal, mistake-specific feedback. After a wrong try: a hint about *your* answer
// that does not give the right one away. After the reveal: what makes the two different. After the
// session: the pair you mixed up most, with a tip. Pure; texts in English and Hebrew.

import type { Answer, Question } from './lesson';
import { MODE_STEPS, type ModeId } from './modes';

type Lang = 'en' | 'he';
const pick = <T,>(xs: T[], seed: number) => xs[Math.abs(seed) % xs.length];
const withName = (s: string, name: string | null, l: Lang) => s.replace('{n}', name ? (l === 'en' ? `, ${name}` : ` ${name}`) : '');

/** A friendly opener that changes from turn to turn (the name now and then). */
export function opener(l: Lang, seed: number, name: string | null): string {
  const en = ['Close{n}!', 'Almost{n} —', 'Good try{n} —', 'Not quite —', 'Ooh, near miss{n} —', 'Nice effort —'];
  const he = ['קרוב{n}!', 'כמעט{n} —', 'ניסיון יפה{n} —', 'לא בדיוק —', 'פספוס קטן{n} —', 'כל הכבוד על הניסיון —'];
  const s = pick(l === 'en' ? en : he, seed);
  return withName(s, seed % 3 === 0 ? name : null, l);
}

// ---------------------------------------------------------------- characters

const DEGREE_CHAR: Record<number, { en: string; he: string }> = {
  1: { en: '1 is home — total rest', he: '1 הוא הבית — מנוחה מוחלטת' },
  2: { en: '2 sits just above home and wants to step down', he: '2 יושב ממש מעל הבית ורוצה לרדת' },
  3: { en: '3 is the warm color of the chord', he: '3 הוא הצבע החם של האקורד' },
  4: { en: '4 leans down towards 3', he: '4 נשען למטה אל 3' },
  5: { en: '5 is open and strong, a little "in the air"', he: '5 פתוח וחזק, קצת "באוויר"' },
  6: { en: '6 is soft and a bit wistful', he: '6 רך וקצת נוגה' },
  7: { en: '7 is restless and pulls up to home', he: '7 חסר מנוחה ומושך למעלה אל הבית' },
  8: { en: '8 is home again, an octave up', he: '8 הוא שוב הבית, אוקטבה למעלה' },
};
const INTERVAL_SIZE: Record<string, number> = { M3: 4, P5: 7, P8: 12 };
const INTERVAL_CHAR: Record<string, { en: string; he: string }> = {
  M3: { en: 'a major third is small and sweet', he: 'טרצה גדולה — קרובה ומתוקה' },
  P5: { en: 'a fifth is wide, open and hollow', he: 'קווינטה רחבה, פתוחה וחלולה' },
  P8: { en: 'an octave is the same note, higher', he: 'אוקטבה היא אותו צליל, גבוה יותר' },
};
const QUALITY_CHAR: Record<string, { en: string; he: string }> = {
  maj: { en: 'major is bright and settled', he: 'מז׳ור בהיר ויציב' },
  min: { en: 'minor has a darker middle note', he: 'במינור הצליל האמצעי כהה יותר' },
  dim: { en: 'diminished is squeezed and tense — its top note is lowered', he: 'מוקטן לחוץ ומתוח — הצליל העליון שלו מונמך' },
  aug: { en: 'augmented sounds stretched and unresolved — its top note is raised', he: 'מוגדל נשמע מתוח ולא פתור — הצליל העליון שלו מוגבה' },
};
const QUALITY_PAIR_TIP: Record<string, { en: string; he: string }> = {
  'maj|min': { en: 'Focus on the middle note: bright or dark?', he: 'התמקדו בצליל האמצעי: בהיר או כהה?' },
  'maj|aug': { en: 'Focus on the top note: does it sit still, or does it want to move?', he: 'התמקדו בצליל העליון: הוא נח, או רוצה לזוז?' },
  'dim|min': { en: 'Focus on the top note: stable, or squeezed inwards?', he: 'התמקדו בצליל העליון: יציב, או נלחץ פנימה?' },
};
const pairKey = (a: string, b: string) => [a, b].sort().join('|');

const ordinal = (n: number, l: Lang) => (l === 'en' ? `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}` : `ה־${n}`);

/** The degrees (1-based) where two modes differ, and whether `a` is higher there. */
export function modeDifference(a: ModeId, b: ModeId): { degree: number; aHigher: boolean }[] {
  const A = MODE_STEPS[a];
  const B = MODE_STEPS[b];
  const out: { degree: number; aHigher: boolean }[] = [];
  for (let i = 1; i < Math.min(A.length, B.length) - 1; i++) if (A[i] !== B[i]) out.push({ degree: i + 1, aHigher: A[i] > B[i] });
  return out;
}

// ---------------------------------------------------------------- after a wrong try (no spoilers)

export function retryCoach(q: Question, given: Answer, l: Lang, seed: number, name: string | null): string | null {
  const o = opener(l, seed, name);
  switch (q.kind) {
    case 'degree': {
      const g = Number(given);
      const a = Number(q.answer);
      if (!g || g === a) return null;
      const lower = a < g;
      return l === 'en'
        ? `${o} it's not ${g}. Listen again: this one is ${lower ? 'lower' : 'higher'} than ${g}. Sing up from home if you're unsure.`
        : `${o} זה לא ${g}. הקשיבו שוב: הצליל הזה ${lower ? 'נמוך' : 'גבוה'} מ־${g}. אם לא בטוחים — שירו למעלה מהבית.`;
    }
    case 'interval': {
      const gs = INTERVAL_SIZE[String(given)];
      const as = INTERVAL_SIZE[String(q.answer)];
      if (!gs || !as) return null;
      return l === 'en' ? `${o} it's ${as < gs ? 'smaller' : 'bigger'} than that. Sing the two notes to measure the gap.` : `${o} הוא ${as < gs ? 'קטן' : 'גדול'} יותר. שירו את שני הצלילים כדי למדוד את המרחק.`;
    }
    case 'quality': {
      const tip = QUALITY_PAIR_TIP[pairKey(String(given), String(q.answer))];
      return tip ? `${o} ${tip[l]}` : null;
    }
    case 'inversion':
      return l === 'en' ? `${o} listen only to the lowest note — hum it, then compare it with the chord.` : `${o} הקשיבו רק לצליל הנמוך ביותר — זמזמו אותו, ואז השוו לאקורד.`;
    case 'cadence':
      return l === 'en' ? `${o} listen to the very last chord: does it feel like arriving home, or like a question?` : `${o} הקשיבו לאקורד האחרון: הוא מרגיש כמו הגעה הביתה, או כמו שאלה?`;
    case 'mode-id': {
      const diff = modeDifference(q.answer as ModeId, given as ModeId);
      if (!diff.length) return null;
      const d = diff[0];
      return l === 'en'
        ? `${o} not ${String(given)}. Listen closely to the ${ordinal(d.degree, l)} note of the scale — that's where they differ.`
        : `${o} זה לא המודוס הזה. הקשיבו היטב לצליל ${ordinal(d.degree, l)} של הסולם — שם הם שונים.`;
    }
    case 'wrong-note': {
      const g = Number(given);
      const p = Number(q.answer);
      if (!g || g === p) return null;
      return l === 'en' ? `${o} note ${g} was fine. The odd one comes ${p > g ? 'later' : 'earlier'}.` : `${o} צליל ${g} היה בסדר. החריג מגיע ${p > g ? 'אחריו' : 'לפניו'}.`;
    }
    case 'degree-seq': {
      const want = String(q.answer).split('-');
      const got = String(given).split('-');
      const k = want.findIndex((x, i) => got[i] !== x);
      if (k <= 0) return null;
      return l === 'en' ? `${o} the first ${k} ${k === 1 ? 'note was' : 'notes were'} right — listen again for note ${k + 1}.` : `${o} ${k === 1 ? 'הצליל הראשון היה נכון' : `${k} הצלילים הראשונים היו נכונים`} — הקשיבו שוב לצליל ${k + 1}.`;
    }
    case 'choice': {
      const n = q.names[String(given)];
      if (!n) return null;
      return l === 'en' ? `${o} not ${n.en}. Listen for what sets it apart.` : `${o} זה לא ${n.he}. הקשיבו למה שמייחד אותו.`;
    }
    case 'place':
      return q.topic === 'jazz-phrase' ? phraseRetry(String(q.answer), String(given), o, l) : null;
    default:
      return null;
  }
}

/** Phrases by ear (jazz-phrase 6–7): where the transcription went off — sing up to that note, then find it. */
export function phraseRetry(answer: string, given: string, o: string, l: Lang): string | null {
  const want = answer.split('.');
  const got = given.split('.');
  const k = want.findIndex((x, i) => got[i] !== x);
  if (k < 0) return null;
  if (k === 0) return l === 'en' ? `${o} start with the first note: sing it against the chord, then find it.` : `${o} התחילו מהצליל הראשון: שירו אותו מול האקורד, ואז מצאו אותו.`;
  return l === 'en' ? `${o} the first ${k} ${k === 1 ? 'note is' : 'notes are'} right. Sing the phrase up to note ${k + 1}, then find it.` : `${o} ${k === 1 ? 'הצליל הראשון נכון' : `${k} הצלילים הראשונים נכונים`}. שירו את המשפט עד צליל ${k + 1}, ואז מצאו אותו.`;
}

// ---------------------------------------------------------------- after the reveal: the difference

export function revealCoach(q: Question, given: Answer, l: Lang): string | null {
  switch (q.kind) {
    case 'degree': {
      const g = Number(given);
      const a = Number(q.answer);
      if (!g || g === a || !DEGREE_CHAR[a] || !DEGREE_CHAR[g]) return null;
      return l === 'en' ? `You said ${g}: ${DEGREE_CHAR[g].en}, while ${DEGREE_CHAR[a].en}.` : `אמרתם ${g}: ${DEGREE_CHAR[g].he}, ואילו ${DEGREE_CHAR[a].he}.`;
    }
    case 'interval': {
      const g = INTERVAL_CHAR[String(given)];
      const a = INTERVAL_CHAR[String(q.answer)];
      if (!g || !a || given === q.answer) return null;
      return l === 'en' ? `Remember: ${a.en}; ${g.en}.` : `זכרו: ${a.he}; ${g.he}.`;
    }
    case 'quality': {
      const g = QUALITY_CHAR[String(given)];
      const a = QUALITY_CHAR[String(q.answer)];
      if (!g || !a || given === q.answer) return null;
      return l === 'en' ? `The difference: ${a.en}, ${g.en}.` : `ההבדל: ${a.he}, ${g.he}.`;
    }
    case 'mode-id': {
      const diff = modeDifference(q.answer as ModeId, given as ModeId);
      if (!diff.length) return null;
      const parts = diff.slice(0, 2).map((d) => (l === 'en' ? `the ${ordinal(d.degree, l)} is ${d.aHigher ? 'higher' : 'lower'}` : `הצליל ${ordinal(d.degree, l)} ${d.aHigher ? 'גבוה' : 'נמוך'} יותר`));
      return l === 'en' ? `Compared with your answer, ${parts.join(' and ')}.` : `בהשוואה לתשובה שלכם, ${parts.join(' ו')}.`;
    }
    case 'degree-seq': {
      const want = String(q.answer).split('-');
      const got = String(given).split('-');
      const off = want.map((x, i) => (got[i] !== x ? i + 1 : 0)).filter(Boolean);
      if (!off.length || off.length === want.length) return null;
      return l === 'en' ? `You had ${want.length - off.length} of ${want.length} — the ${off.length === 1 ? 'note' : 'notes'} at ${off.join(', ')} went astray.` : `צדקתם ב־${want.length - off.length} מתוך ${want.length} — ${off.length === 1 ? 'הצליל במקום' : 'הצלילים במקומות'} ${off.join(', ')} התפספסו.`;
    }
    case 'choice':
      return choiceContrast(q, String(given), l);
    default:
      return null;
  }
}

/** Practice topics (spec X.4): what makes the given answer and the right one different. */
function choiceContrast(q: Extract<Question, { kind: 'choice' }>, given: string, l: Lang): string | null {
  const a = q.names[q.answer];
  const g = q.names[given];
  if (!a || !g || given === q.answer) return null;
  // Scales: name the degree where they part ways.
  if (q.answer in MODE_STEPS && given in MODE_STEPS) {
    const d = modeDifference(q.answer as ModeId, given as ModeId)[0];
    if (d) return l === 'en' ? `${a.en} and ${g.en} part ways at the ${ordinal(d.degree, l)} note — in ${a.en} it is ${d.aHigher ? 'higher' : 'lower'}.` : `${a.he} ו${g.he} נפרדים בצליל ${ordinal(d.degree, l)} — ב${a.he} הוא ${d.aHigher ? 'גבוה' : 'נמוך'} יותר.`;
  }
  const hint = TOPIC_CONTRAST[`${q.topic}:${q.level}`] ?? TOPIC_CONTRAST[q.topic];
  const tip = hint ? hint[l] : l === 'en' ? 'Your answer plays first, then the right one — listen for what changes.' : 'התשובה שלכם מתנגנת קודם, ואז הנכונה — הקשיבו למה שמשתנה.';
  // The reveal already names the right answer (and the screen shows it): say only what is new.
  return l === 'en' ? `Not ${g.en}. ${tip}` : `לא ${g.he}. ${tip}`;
}

/** One listening tip per practice topic, said with the contrast. */
const TOPIC_CONTRAST: Record<string, { en: string; he: string }> = {
  extensions: { en: 'Listen to the top note only: it carries the color.', he: 'הקשיבו רק לצליל העליון: הוא נושא את הצבע.' },
  voicings: { en: 'Listen to the spacing and to the lowest note.', he: 'הקשיבו למרווחים בין הצלילים ולצליל הנמוך ביותר.' },
  progressions: { en: 'Follow the bass: where it moves tells the progression.', he: 'עקבו אחרי הבס: לאן שהוא זז — זה המהלך.' },
  form: { en: 'Compare each phrase with the first one: same start? same end?', he: 'השוו כל משפט לראשון: אותה התחלה? אותו סוף?' },
  'fine-pitch': { en: 'Hum the first note softly and feel which way the second pulls.', he: 'זמזמו בשקט את הצליל הראשון והרגישו לאן השני מושך.' },
  'in-tune': { en: 'Out of tune, two notes beat — a slow wobble in the sound.', he: 'כשהם לא מכוונים, שני צלילים פועמים — רעד איטי בצליל.' },
  'two-voice': { en: 'Follow one voice at a time, then the other.', he: 'עקבו אחרי קול אחד בכל פעם, ואז אחרי השני.' },
  'set-classes': { en: 'Find the ingredients: a semitone crunch, a tritone, an open fifth.', he: 'חפשו את המרכיבים: חיכוך של חצי טון, טריטון, קווינטה פתוחה.' },
  'messiaen-modes': { en: 'Find the block that repeats: its size in semitones is the number of transpositions.', he: 'מצאו את הבלוק שחוזר: הגודל שלו בחצאי טונים הוא מספר הטרנספוזיציות.' },
  'twelve-tone': { en: 'Same first note and the steps flipped: inversion. Same notes backwards: retrograde.', he: 'אותו צליל ראשון והצעדים הפוכים: היפוך. אותם צלילים מהסוף: רטרוגרד.' },
  'euclid-rhythms': { en: 'Count the gaps between hits: even rhythms use only two sizes, one apart.', he: 'ספרו את המרווחים בין המכות: במקצב שווה יש רק שני גדלים, בהפרש של אחד.' },
  maqam: { en: 'The first four notes (the jins) give the flavor — listen to their gaps.', he: 'ארבעת הצלילים הראשונים (הג׳ינס) נותנים את הטעם — הקשיבו למרווחים ביניהם.' },
  'eastern-rhythm': { en: 'Listen for where the low dums fall in the cycle.', he: 'הקשיבו איפה נופלים הדומים הנמוכים במחזור.' },
  polyrhythm: { en: 'Count the low drum first, then the high clicks between two meeting points.', he: 'ספרו קודם את התוף הנמוך, ואז את הקליקים הגבוהים בין שתי נקודות מפגש.' },
  'odd-meter': { en: 'Count the groups — short, short, long — not every eighth.', he: 'ספרו קבוצות — קצר, קצר, ארוך — לא כל שמינית.' },
  'swing-ratio': { en: 'Listen to where the short note lands inside the beat.', he: 'הקשיבו איפה נוחת הצליל הקצר בתוך הפעמה.' },
  'drum-style': { en: 'Listen to the ride or hat first: triplets or straight, then where the kick and the snare sit.', he: 'הקשיבו קודם לרייד או להיי־האט: טריולות או ישר, ואז איפה יושבים הקיק והסנר.' },
  'drum-values': { en: 'Count the beat while you listen: one stroke a count is quarters, two are eighths, a count with no stroke is a rest.', he: 'ספרו את הפעמה בזמן ההאזנה: מכה אחת לכל ספירה היא רבעים, שתיים הן שמיניות, ספירה בלי מכה היא הפסקה.' },
  'bh-convert': { en: 'Lowered note = dominant (restless); raised note = minor 6 (dark, at rest).', he: 'צליל שירד = דומיננט (חסר מנוחה); צליל שעלה = מינור 6 (כהה ונח).' },
  'bh-convert-2': { en: 'Still restless? A dominant. At rest: sunny major 6 or shadowy minor 6?', he: 'עדיין חסר מנוחה? דומיננט. נח: מז׳ור 6 מואר או מינור 6 מוצל?' },
  'bh-keys': { en: 'Hum the first home note, then compare the new home with it.', he: 'זמזמו את צליל הבית הראשון, ואז השוו אליו את הבית החדש.' },
  // AUDIT-DEPTH-3 #5: which brother replaced the V (BARRY-HARRIS-THEORY §2).
  'bh-brothers:4': { en: 'Follow the bass from ii: up a 4th is V, a whole step below I is the backdoor ♭VII, a half step above I is ♭II, a major 3rd above I is III.', he: 'עקבו אחרי הבס מה־ii: קוורטה למעלה זה V, טון מתחת ל־I זה הדלת האחורית ♭VII, חצי טון מעל I זה ♭II, טרצה גדולה מעל I זה III.' },
  'bh-brothers': { en: 'Brothers have roots three or six semitones apart.', he: 'לאחים יש שורשים במרחק שלושה או שישה חצאי טונים.' },
  'bh-family': { en: 'A 6 chord is the minor 7 a minor third below it; listen to the bass to name it.', he: 'אקורד 6 הוא המינור 7 שטרצה קטנה מתחתיו; הקשיבו לבס כדי לתת שם.' },
  'bh-block': { en: 'Hum the top note: if it is 1, 3, 5 or 6 of the scale the chord is the 6 chord.', he: 'זמזמו את הצליל העליון: אם הוא 1, 3, 5 או 6 בסולם — זה אקורד ה־6.' },
  comping: { en: 'Count 1 & 2 & — where does the piano land: on a beat or on an "&"?', he: 'ספרו 1 ו 2 ו — איפה הפסנתר נוחת: על פעמה או על "ו"?' },
  turnarounds: { en: 'Listen to the bass: it walks the roots — and a half step down means a tritone sub.', he: 'הקשיבו לבס: הוא הולך על השורשים — וירידה בחצי טון פירושה תחליף טריטון.' },
  'sight-modulate': { en: 'Find the new accidental before you start: it is the leading tone of the new home. Hear that home before you sing toward it.', he: 'מצאו את סימן ההיתק החדש לפני שמתחילים: הוא הצליל המוביל של הבית החדש. שמעו את הבית הזה לפני ששרים אליו.' },
  'chart-analysis': { en: 'Find the I first (where the tune rests), then look for minor 7 → dominant a fourth up: every ii–V points at the chord after it.', he: 'קודם מצאו את ה־I (איפה השיר נח), ואז חפשו מינור 7 ← דומיננטה קוורטה מעליו: כל ii–V מצביע על האקורד שאחריו.' },
  'chorale-rn': { en: 'Start from the bass: its note tells you the inversion. Then ask what the chord does — rest (I), move away (IV, ii) or pull home (V).', he: 'התחילו מהבס: הצליל שלו מגלה את ההיפוך. ואז שאלו מה האקורד עושה — מנוחה (I), תנועה החוצה (IV, ii) או משיכה הביתה (V).' },
  'where-home': { en: 'Home feels like rest: listen for the chord where the tension lets go — usually right after the V.', he: 'הבית מרגיש כמו מנוחה: הקשיבו לאקורד שבו המתח משתחרר — לרוב מיד אחרי ה־V.' },
  'next-chord': { en: 'Sing the bass of the next chord before you answer — where does it want to go?', he: 'שירו את הבס של האקורד הבא לפני שעונים — לאן הוא רוצה ללכת?' },
  'reharm-swap': { en: 'Follow the bass in both versions: the bar where it moves differently is the one that changed.', he: 'עקבו אחרי הבס בשתי הגרסאות: התיבה שבה הוא זז אחרת היא זו שהשתנתה.' },
  'figure-out': { en: 'One step at a time: first home, then the bass, then the chords, then the tune.', he: 'צעד אחר צעד: קודם הבית, אחר כך הבס, אחר כך האקורדים, ואז המנגינה.' },
  'guide-tones': { en: 'Follow only the top voice: does it hold, then fall a half step, or fall first?', he: 'עקבו רק אחרי הקול העליון: הוא נשאר ואז יורד חצי טון, או יורד קודם?' },
  'chromatic-added': { en: 'Sing the plain scale in your head along with it — the extra note sticks out.', he: 'שירו בראש את הסולם הרגיל יחד איתו — הצליל הנוסף בולט.' },
  // EAR_THEORY_AUDIT
  'modes-ear': { en: 'Bright or dark first (the 3rd), then find the one note that differs from plain major or minor.', he: 'קודם בהיר או כהה (הטרצה), ואז מצאו את הצליל האחד ששונה ממז׳ור או ממינור רגיל.' },
  'prog-meter': { en: 'Follow the snare: count the gaps between its hits, not every eighth.', he: 'עקבו אחרי הסנר: ספרו את המרווחים בין המכות שלו, לא כל שמינית.' },
  'jazz-changes': { en: 'Bass first: fourths up is a ii–V, a half step down a tritone sub, a whole step up the backdoor.', he: 'קודם הבס: קוורטות למעלה זה ii–V, חצי טון למטה תחליף טריטון, טון שלם למעלה דלת אחורית.' },
  'reharm-spot': { en: 'Follow the bass in both versions: where it moves differently is where the trick is.', he: 'עקבו אחרי הבס בשתי הגרסאות: איפה שהוא זז אחרת, שם הטריק.' },
  'guide-line': { en: 'Read the chords, then follow only the top note: does it hold or fall a half step?', he: 'קראו את האקורדים, ועקבו רק אחרי הצליל העליון: הוא נשאר או יורד חצי טון?' },
  // AUDIT-GAPS-2 #1: jazz-phrase 5, which enclosure.
  'jazz-phrase:5': { en: 'Count the notes before the target, then hear where the last one sits: below the target or above it.', he: 'ספרו את הצלילים שלפני צליל המטרה, ואז שמעו איפה יושב האחרון: מתחת למטרה או מעליה.' },
  'jazz-phrase': { en: 'Hum the bass, place the first note against it, then follow steps and leaps.', he: 'זמזמו את הבס, מקמו מולו את הצליל הראשון, ואז עקבו אחרי צעדים וקפיצות.' },
  'upper-rootless': { en: 'Hear the top: bright (II: 9, ♯11, 13), mixed (VI: 13 with ♭9) or dark (♭III, ♭V, ♭VI: ♯9, ♭9, ♭13)? Then which note sits at the bottom.', he: 'הקשיבו למעלה: בהיר (II: ‏9, ‏♯11, ‏13), מעורב (VI: ‏13 עם ♭9) או כהה (♭III, ‏♭V, ‏♭VI: ‏♯9, ‏♭9, ‏♭13)? ואז איזה צליל יושב למטה.' },
  'blues-ear': { en: 'Count the bars in fours: the IV comes at bar 5, the V at bar 9, home at bar 11. Follow the bass to hear which root you are on.', he: 'ספרו את התיבות בארבעיות: ה־IV מגיע בתיבה 5, ה־V בתיבה 9, הביתה בתיבה 11. עקבו אחרי הבס כדי לשמוע על איזה שורש אתם.' },
  'jazz-form': { en: 'How fast do the chords change, and are they minor or dominant?', he: 'כמה מהר האקורדים מתחלפים, והאם הם מינוריים או דומיננטיים?' },
  // THEORY_PLAY (TP-1…TP-4)
  'triad-pairs': { en: 'Find the one scale tone the six notes leave out: no 3rd is altered, no root is lydian, no 9th is dorian.', he: 'מצאו את צליל הסולם היחיד ששישת הצלילים משמיטים: בלי טרצה זה אלטרד, בלי שורש זה לידי, בלי 9 זה דורי.' },
  'pent-super': { en: 'Name each note against the chord root: a ♯11 is lydian, ♭9 / ♯9 / ♭13 are altered.', he: 'תנו שם לכל צליל מול שורש האקורד: ♯11 זה לידי, ‏♭9 / ♯9 / ♭13 זה אלטרד.' },
  polychords: { en: 'Is the bass in the triad (inversion), a step under it (lydian) or a step above it (sus)?', he: 'הבס בתוך המשולש (היפוך), טון מתחתיו (לידי) או טון מעליו (sus)?' },
  'reharm-own': { en: 'The new chord must lead where the old one led, and the melody note must be its chord tone or tension.', he: 'האקורד החדש צריך להוביל לאן שהישן הוביל, וצליל המנגינה צריך להיות צליל אקורד או מתח שלו.' },
  // HARRIS_2 + HARMONY_3 (AUDIT-CONTENT-THEORY §ז.2)
  'bh-three-dim': { en: 'The scale’s diminished shares no note with the 6 chord: it sits on the 7th degree (C6 → B°7). The m6 grows from the diminished on its own root.', he: 'למוקטן של הסולם אין צליל משותף עם אקורד ה־6: הוא יושב על הדרגה השביעית (C6 → B°7). ה־m6 נוצר מהמוקטן שעל השורש שלו.' },
  'bh-dim-roles': { en: 'Bass by half steps into a new chord = passing; bass holds and the chord comes back = auxiliary; it stands for V and goes home = dominant.', he: 'בס בחצאי טונים אל אקורד חדש = עובר; בס נשאר והאקורד חוזר = עזר; במקום V והביתה = דומיננטי.' },
  // BH-G: the pivot
  // AUDIT-SCALES: borrowing; the eight expressions; Harris's moves
  'bh-tesseract': { en: 'Count what moved: one note down a half step is a dominant 7th, two neighbours a major 6th, two opposite a 7♭5, three a minor 6th.', he: 'ספרו מה זז: צליל אחד חצי טון למטה הוא דומיננט 7, שני שכנים מז׳ור 6, שניים מנוגדים 7♭5, שלושה מינור 6.' },
  'bh-moves': { en: 'Every move is half steps: one dim note down makes a dominant on that note; two neighbouring notes up make a 6 chord, down another; the bass walking down by half steps is major – minor – minor/6.', he: 'כל מהלך הוא חצאי טונים: צליל מוקטן אחד למטה יוצר דומיננט על אותו צליל; שני צלילים שכנים למעלה יוצרים אקורד 6, ולמטה אחר; בס שיורד בחצאי טונים הוא מז׳ור – מינור – מינור/6.' },
  'bh-sixfive': { en: 'A dominant family chord keeps its tritone and root sound; a minor 6th has no root, only colour. Natural keeps 9 and 13; altered ♭9 and ♭13 fall a half step into I.', he: 'אקורד ממשפחת הדומיננטות שומר על הטריטון וצליל השורש; למינור 6 אין שורש, רק צבע. טבעי שומר על 9 ו־13; באלטרד ♭9 ו־♭13 יורדים חצי טון אל I.' },
  'bh-borrow': { en: 'Listen for the voice that moves while the others hold: a step down is the other chord, a half step outside is another diminished, a run is the scale.', he: 'הקשיבו לקול שזז בזמן שהאחרים מחזיקים: צעד למטה הוא האקורד השני, חצי טון בחוץ הוא מוקטן אחר, ריצה היא הסולם.' },
  'intro-ending': { en: 'Intros lead into I (a vamp, or the last four bars); endings delay it — listen for the bass sliding down by half steps (♭VI–♭II–I, the walk-down) or a cycle repeated three times (the tag).', he: 'פתיחות מובילות אל I (ואמפ, או ארבע התיבות האחרונות); סיומים דוחים אותו — הקשיבו לבס שמחליק בחצאי טונים (♭VI–♭II–I, הירידה) או למחזור שחוזר שלוש פעמים (התג).' },
  'lh-tex-ear': { en: 'Listen to the lowest note: on every beat (walking), on 1 and 3 with chords between (stride), or held with a voicing jumping in (shuttle).', he: 'הקשיבו לצליל הנמוך: על כל פעמה (הליכה), על 1 ו־3 עם אקורדים ביניהם (סטרייד), או מוחזק כשקול קופץ פנימה (שאטל).' },
  'solo-tex-ear': { en: 'Ask who carries the bass and who the chords: the left hand alone (stride), the right hand dipping down (shuttle, drape), or both hands meeting in the middle (shared hands).', he: 'שאלו מי מחזיק את הבס ומי את האקורדים: יד שמאל לבד (סטרייד), יד ימין שיורדת (שאטל, עטיפה), או שתי הידיים שנפגשות באמצע (ידיים משותפות).' },
  'comp-rhythm-ear': { en: 'Count the bar out loud and say where the chords land: 1 and 2+ is the Charleston, 1+ and 3 the reverse, 3 and 4+ the Charleston on 3.', he: 'ספרו את התיבה בקול ואמרו איפה האקורדים נוחתים: 1 ו־2+ צ׳רלסטון, 1+ ו־3 ההפוך, 3 ו־4+ צ׳רלסטון על 3.' },
  // AUDIT-6 Stage B: the Ear course's beginnings.
  'intervals-down': { en: 'Sing the lower note, then slide up to the first: a 3rd is a short climb, a 5th the opening of a fanfare, an octave the same note higher.', he: 'שירו את הצליל הנמוך ואז החליקו למעלה אל הראשון: טרצה היא טיפוס קצר, קווינטה פתיחה של תרועה, אוקטבה אותו צליל גבוה יותר.' },
  'chord-member': { en: 'Hum the chord from the bottom up — 1, 3, 5 — and stop where the note matches: the root feels at rest, the 5th open, the 3rd colours it major or minor.', he: 'זמזמו את האקורד מלמטה למעלה — 1, 3, 5 — ועצרו איפה שהצליל מתאים: השורש נשמע במנוחה, הקווינטה פתוחה, הטרצה צובעת למז׳ור או למינור.' },
  'melody-change': { en: 'Count the notes on your fingers while the second tune plays, and mark the finger where it stopped sounding the same.', he: 'ספרו את הצלילים על האצבעות בזמן שהמנגינה השנייה מתנגנת, וסמנו את האצבע שבה היא הפסיקה להישמע אותו דבר.' },
  // Zoom-out A 2026-12-01 (Ear content per level).
  'odd-chord': { en: 'Listen to each chord alone and give it a word, bright or dark (or tense): the odd one gets the other word.', he: 'הקשיבו לכל אקורד לבד ותנו לו מילה, בהיר או כהה (או מתוח): השונה מקבל את המילה האחרת.' },
  'call-answer': { en: 'Sing the call’s last note: it is not home. Then ask of each answer: does it land home, sit on the chord, or keep the call’s rhythm?', he: 'שירו את הצליל האחרון של השאלה: הוא לא הבית. ואז שאלו על כל תשובה: האם היא נוחתת בבית, יושבת על האקורד, או שומרת על הקצב של השאלה?' },
  'harmonic-rhythm': { en: 'Count the beats aloud and tap when the bass moves: the taps are the chord changes.', he: 'ספרו את הפעמות בקול והקישו כשהבס זז: ההקשות הן חילופי האקורדים.' },
  'harmonic-sequence': { en: 'Sing the bass under your breath: a leap down a 5th, a fall by 3rds, or the same two-chord pattern a step lower or higher each time.', he: 'שירו את הבס בשקט: קפיצה של קווינטה למטה, ירידה בטרצות, או אותו דגם של שני אקורדים צעד נמוך או גבוה יותר בכל פעם.' },
  // STAGE C (AUDIT-6): the advanced ear gaps.
  'three-voice': { en: 'Sing the bass under your breath while it plays: root position moves by 4ths and 5ths, an inversion steps.', he: 'שירו את הבס בשקט בזמן שהוא מתנגן: מצב יסודי זז בקוורטות ובקווינטות, היפוך זז בצעדים.' },
  'one-hearing': { en: 'Hold the whole phrase in your ear before writing: the first note, the shape, then the last note.', he: 'החזיקו את כל המשפט באוזן לפני הכתיבה: הצליל הראשון, הצורה, ואז הצליל האחרון.' },
  features: { en: 'Listen once for each feature: the loudness, the note lengths, the pulse, then the key and the ending.', he: 'הקשיבו פעם אחת לכל תכונה: העוצמה, אורכי הצלילים, הפעמה, ואז הסולם והסיום.' },
  // AUDIT-7 #1: written theory from ABRSM grade 1.
  'note-values': { en: 'A quarter is one beat. A half is two, a whole four; a dot adds half the note again; an eighth is half a beat.', he: 'רבע הוא פעמה אחת. חצי שתיים, שלם ארבע; נקודה מוסיפה עוד חצי מערך התו; שמינית היא חצי פעמה.' },
  'interval-number': { en: 'Count the letters from the lower note to the upper, both included: C to E is C-D-E, a 3rd.', he: 'ספרו את שמות התווים מהנמוך אל הגבוה, כולל שניהם: דו עד מי זה דו-רה-מי, טרצה.' },
  'bh-line-ear': { en: 'Find the scale degrees on the beats first; the skip-back is the note that jumps past a half step and comes back.', he: 'מצאו קודם את דרגות הסולם על הפעמות; הדילוג חזרה הוא הצליל שקופץ מעבר לחצי טון וחוזר.' },
  'bh-pivot-arp': { en: 'A pivot leaps down from the top note, then climbs. A minor 6th down means a major 3rd, a major 6th a minor 3rd.', he: 'פיבוט קופץ למטה מהצליל העליון, ואז עולה. סקסטה קטנה למטה פירושה טרצה גדולה, סקסטה גדולה פירושה טרצה קטנה.' },
  'bh-m6-bass': { en: 'The bass names it: on the root an m6, a minor 3rd below a m7♭5, a 5th below a 9 chord.', he: 'הבס קובע: על השורש m6, טרצה קטנה מתחת m7♭5, קווינטה מתחת אקורד 9.' },
  'function-ear': { en: 'At rest = tonic; leaning away, ready to move on = pre-dominant; pulling hard to home = dominant.', he: 'נח = טוניקה; נוטה הלאה ומוכן לזוז = סובדומיננטה; מושך חזק הביתה = דומיננטה.' },
  'modal-cadence': { en: 'Find the one note outside plain major or minor: ♭7, ♯4, a major IV in minor, ♭2.', he: 'חפשו את הצליל האחד שמחוץ למז׳ור או למינור הרגיל: ♭7, ♯4, IV מז׳ורי במינור, ♭2.' },
  // HARMONY-REHARM: colour harmony by ear.
  'ct-degree': { en: 'Find the root in the bass, then count up to the held note: 3 letters is the 3rd, 7 the 7th; a tension sits a step above a chord tone.', he: 'מצאו את השורש בבס וספרו עד הצליל הנשאר: 3 אותיות זו הטרצה, 7 הספטימה; טנשן יושב צעד מעל צליל אקורד.' },
  mediants: { en: 'Hum the note that stays: it tells the move. The 3rd stays going up a major 3rd, the root going down one, the 5th going up a minor 3rd.', he: 'זמזמו את הצליל שנשאר: הוא מגלה את התנועה. הטרצה נשארת בעלייה בטרצה גדולה, השורש בירידה, הקווינטה בעלייה בטרצה קטנה.' },
  'pedal-ear': { en: 'Hold the lowest note in your head: if it never moves, it is a pedal. Sing it, then sing home: a 5th above home is the dominant pedal.', he: 'החזיקו את הצליל הנמוך בראש: אם הוא לא זז, זה פדל. שירו אותו ואז את הבית: קווינטה מעל הבית זה פדל הדומיננטה.' },
  'approach-chord': { en: 'Listen to the top voice just before the target: a half-step slide in every voice is a planed approach; a 7th falling to a 3rd is a dominant.', he: 'הקשיבו לקול העליון ממש לפני היעד: החלקה של חצי טון בכל הקולות היא גישה מקבילה; ספטימה שיורדת לטרצה היא דומיננטה.' },
  'counter-line': { en: 'Keep the top note and follow only the bass: each half step down renames the chord under the same note.', he: 'השאירו את הצליל העליון ועקבו רק אחרי הבס: כל חצי טון למטה נותן לאקורד שם חדש מתחת לאותו צליל.' },
  'modern-color': { en: 'A sus chord has no 3rd to pull: it floats. maj7♯5 sounds brighter and less settled than maj7.', he: 'לאקורד סאס אין טרצה שמושכת: הוא מרחף. maj7♯5 נשמע בהיר ופחות יציב מ־maj7.' },
  'modal-mix': { en: 'Listen for the one note that darkens: the 3rd of IV falls to make iv, the 6th of the key falls to make ♭VI.', he: 'הקשיבו לצליל האחד שמחשיך: הטרצה של IV יורדת ונוצר iv, הדרגה השישית יורדת ונוצר ♭VI.' },
  'func-color': { en: 'Functional chords lean toward the next one (a 7th falling to a 3rd); colour chords change the light and could stay.', he: 'אקורדים פונקציונליים נוטים אל הבא (ספטימה שיורדת לטרצה); אקורדי צבע משנים את האור ויכולים להישאר.' },
  'borrowed-ext': { en: 'Follow the bass: a half step above home is ♭II, a minor 3rd above ♭III, a major 3rd below ♭VI.', he: 'עקבו אחרי הבס: חצי טון מעל הבית ♭II, טרצה קטנה מעל ♭III, טרצה גדולה מתחת ♭VI.' },
  'grid-dictation': { en: 'Roots first: follow the bass and write every root. Then the colour: minor or major 3rd, which 7th, then the top note.', he: 'קודם השורשים: עקבו אחרי הבס וכתבו כל שורש. אחר כך הצבע: טרצה קטנה או גדולה, איזו ספטימה, ואז הצליל העליון.' },
  'jazz-dictation': { en: 'Bass first, then each chord’s quality: minor 7, dominant or major 7.', he: 'קודם הבס, ואז האיכות של כל אקורד: מינור 7, דומיננט או מז׳ור 7.' },
  planing: { en: 'Planing moves every voice the same way by the same step; voice leading keeps notes and moves by small steps.', he: 'בפליינינג כל הקולות זזים יחד באותו צעד; בהובלת קולות צלילים נשארים וזזים בצעדים קטנים.' },
  'form-ear': { en: 'Count bars from the first tonic; for phrases, compare each with the first one.', he: 'ספרו תיבות מהטוניקה הראשונה; במשפטים, השוו כל אחד לראשון.' },
  // AUDIT-CONTENT-THEORY §ה.2
  // AUDIT-GAPS-2 #5/#19: how the key changed, and where to.
  // AUDIT-DEPTH-3 C1/C3: melody against the chords (level 1: the note's role; level 2: which reharm device).
  'melody-fit:4': { en: 'The 6th chord sounds settled, the same colour as the bar; the diminished leans — every note of it a half step from the 6th chord, wanting to move back.', he: 'אקורד השש נשמע יציב, באותו צבע של התיבה; המוקטן נשען — כל צליל שלו במרחק חצי טון מאקורד השש, ורוצה לחזור.' },
  'melody-fit:5': { en: 'Count the notes under the melody: none (a line over the left hand), a tight cluster right under it (close blocks), or a wider spread with one voice dropped an octave (drop 2).', he: 'ספרו את הצלילים מתחת למנגינה: אין (קו מעל יד שמאל), צביר צפוף מתחתיה (בלוקים צמודים), או פריסה רחבה עם קול אחד שירד אוקטבה (דרופ 2).' },
  'melody-fit:1': { en: 'Sing the chord’s root, then count up to the melody note: 1 3 5 7 sit, 9 11 13 colour, a half step above a chord tone rubs.', he: 'שירו את שורש האקורד, וספרו עד צליל המנגינה: 1 3 5 7 יושבים, 9 11 13 צובעים, חצי טון מעל צליל אקורד משפשף.' },
  'melody-fit': { en: 'Follow the bass in both versions: a half step down is a tritone sub, a new chord before the V an extra ii–V, ♭VII7 the backdoor, a chromatic step up a passing dim, a falling inner line a cliché.', he: 'עקבו אחרי הבס בשתי הגרסאות: חצי טון למטה זה תחליף טריטון, אקורד חדש לפני ה־V זה ii–V נוסף, ♭VII7 זו הדלת האחורית, צעד כרומטי למעלה זה מוקטן עובר, קול פנימי יורד זו קלישאה.' },
  'modulation-means': { en: 'Find the chord where the old key stops: one both keys share is a pivot; a °7 that slides into a dominant is the common diminished; a ii–V or a ♭II7 aims at the new I; nothing at all is direct.', he: 'מצאו את האקורד שבו הסולם הישן נגמר: אקורד ששני הסולמות חולקים הוא ציר; °7 שמחליק לדומיננט הוא המוקטן המשותף; ii–V או ♭II7 מכוונים אל ה־I החדש; בלי הכנה בכלל זה ישיר.' },
  'key-centres': { en: 'Sing the first tonic and keep it. When the next I arrives, sing up or down to it and count the half steps.', he: 'שירו את הטוניקה הראשונה ושמרו אותה. כשה־I הבא מגיע, שירו אליו למעלה או למטה וספרו חצאי טונים.' },
  'vl-ear': { en: 'Follow one voice at a time: the top first, then the bass, then the middle. Held notes ring on; moving ones sound new.', he: 'עקבו אחרי קול אחד בכל פעם: קודם העליון, אחר כך הבס, ואז האמצע. צלילים שנשארים ממשיכים לצלצל; צלילים שזזים נשמעים חדשים.' },
  'negative-harmony:4': { en: 'The dominant has the 7th degree pulling up to 1; the mirror has ♭6 sinking to 5 and sounds minor.', he: 'בדומיננטה הדרגה 7 נמשכת למעלה ל־1; במראה ♭6 שוקעת ל־5, והיא נשמעת מינורית.' },
  'negative-harmony:5': { en: 'The dominant has the 7th degree pulling up to 1; the mirror has ♭6 sinking to 5 and sounds minor until the last chord.', he: 'בדומיננטה הדרגה 7 נמשכת למעלה ל־1; במראה ♭6 שוקעת ל־5, והיא נשמעת מינורית עד האקורד האחרון.' },
  // Symmetry unit (2026-11-19).
  'octave-division': { en: 'Divide 12 semitones: 2 parts of 6 (tritone), 3 of 4 (major 3rds), 4 of 3 (minor 3rds), 6 of 2 (whole tones).', he: 'מחלקים 12 חצאי טונים: 2 חלקים של 6 (טריטון), 3 של 4 (טרצות גדולות), 4 של 3 (טרצות קטנות), 6 של 2 (טונים שלמים).' },
  'octave-division:2': { en: 'Listen to the step between the notes: a tritone means 2 parts, a major 3rd 3, a minor 3rd 4, a whole tone 6.', he: 'הקשיבו לצעד בין הצלילים: טריטון זה 2 חלקים, טרצה גדולה 3, טרצה קטנה 4, טון שלם 6.' },
  'octave-division:4': { en: 'A dominant’s tritone (3rd and 7th) is shared with the dominant a tritone away. Lowering a note of a dim7 gives a dominant 7th rooted on that lowered note.', he: 'את הטריטון של דומיננט (טרצה וספטימה) חולק הדומיננט שבמרחק טריטון. הנמכת צליל של ספטאקורד מוקטן נותנת ספטאקורד דומיננטי שהשורש שלו הוא הצליל שהונמך.' },
  'neo-riemann': { en: 'Find the note that moved. P: the 3rd, a semitone. R: a whole tone (the 5th of major, the root of minor). L: a semitone (the root of major, the 5th of minor).', he: 'מצאו את הצליל שזז. P: הטרצה, חצי טון. R: טון שלם (הקווינטה במז׳ור, השורש במינור). L: חצי טון (השורש במז׳ור, הקווינטה במינור).' },
  'neo-riemann:2': { en: 'Follow the voice that moves while two stay: same root but the colour flips is P; a whole step is R; a half step that changes the root is L.', he: 'עקבו אחרי הקול שזז כששניים נשארים: אותו שורש והצבע מתהפך זה P; טון שלם זה R; חצי טון שמשנה את השורש זה L.' },
  'interval-vector': { en: 'List every pair of notes, fold each interval to its class (1–6: a 7th or 6th counts as its inversion), and count.', he: 'עברו על כל זוג צלילים, קפלו כל מרווח למחלקה שלו (⁨1–6⁩: ספטימה או סקסטה נספרות כהיפוך שלהן), וספרו.' },
  'interval-vector:3': { en: 'A semitone or major 7th rubs; a tritone sounds restless. Listen for the rub or the restlessness.', he: 'חצי טון או ספטימה גדולה משפשפים; טריטון נשמע לא שקט. הקשיבו לשפשוף או לחוסר המנוחה.' },
  'negative-harmony': { en: 'Mirror around the axis between the 3rds of I: in C, G ↔ C, B ↔ A♭, D ↔ F, E ↔ E♭.', he: 'משקפים סביב הציר שבין הטרצות של I: ב־C, ‏G ↔ C, ‏B ↔ A♭, ‏D ↔ F, ‏E ↔ E♭.' },
};

export interface SessionInsight {
  kind: 'flawless' | 'pair' | 'encourage';
  text: string;
  /** For a pair: its topic and the two answers in English (the confusion map's keys), to find it on the profile timeline. */
  pair?: { topic: string; a: string; b: string };
}

const SEQUENCE_KINDS = new Set<Question['kind']>(['degree-seq', 'name-seq', 'sing-seq', 'sing-run', 'rhythm-read', 'rhythm-dict', 'place', 'grid']);

/** The confusion that came up most, or praise. `misses`: [right answer, given] per wrong try. */
const QUAL_EN: Record<string, string> = { maj: 'major', min: 'minor', dim: 'diminished', aug: 'augmented' };
/** An answer's English label as the confusion map keeps it (storage/confusion answerLabel). */
const name2en = (q: Question, v: Answer): string => (q.kind === 'choice' ? (q.names[String(v)]?.en ?? String(v)) : q.kind === 'quality' ? (QUAL_EN[String(v)] ?? String(v)) : String(v));

export function sessionInsight(qs: Question[], misses: { q: number; given: Answer }[], firstTry: number, total: number, l: Lang, name: string | null): SessionInsight {
  if (total > 0 && firstTry === total)
    return { kind: 'flawless', text: withName(l === 'en' ? 'Flawless{n}! Every answer right the first time.' : 'מושלם{n}! כל התשובות נכונות בניסיון הראשון.', name, l) };
  const pairs = new Map<string, { q: Question; given: Answer; n: number }>();
  for (const m of misses) {
    const q = qs[m.q];
    if (!q || String(m.given) === String(q.answer)) continue;
    // A 'pair' of whole sequences / dictations / entered notes is no pair to learn from, and its raw key
    // ("1-3-5-6-4-2-…", "60:1.62:0.5…") would blow the line up (0.69): only short answers make a pair.
    if (SEQUENCE_KINDS.has(q.kind) || String(q.answer).length > 24) continue;
    const key = `${q.kind}:${pairKey(String(q.answer), String(m.given))}`;
    const cur = pairs.get(key);
    pairs.set(key, { q, given: m.given, n: (cur?.n ?? 0) + 1 });
  }
  const top = [...pairs.values()].sort((a, b) => b.n - a.n)[0];
  if (top && top.n >= 2) {
    const name2 = (v: Answer) => (top.q.kind === 'choice' ? (top.q.names[String(v)]?.[l] ?? String(v)) : top.q.kind === 'quality' ? ({ maj: l === 'en' ? 'major' : 'מז׳ור', min: l === 'en' ? 'minor' : 'מינור', dim: l === 'en' ? 'diminished' : 'מוקטן', aug: l === 'en' ? 'augmented' : 'מוגדל' } as Record<string, string>)[String(v)] ?? String(v) : String(v));
    // A few words per name (a spelled chord is five note names): the line stays short (0.69).
    const cut = (v: Answer) => {
      const items = name2(v).split(' – ');
      if (items.length > 1) return items.length > 5 ? `${items.slice(0, 5).join(' – ')} …` : items.join(' – ');
      const ws = name2(v).split(/\s+/);
      return ws.length > 6 ? `${ws.slice(0, 6).join(' ')} …` : ws.join(' ');
    };
    const head = l === 'en' ? `Your tricky pair today: ${cut(top.q.answer)} vs ${cut(top.given)} (${top.n} times).` : `הזוג המבלבל שלכם היום: ${cut(top.q.answer)} מול ${cut(top.given)} (${top.n} פעמים).`;
    const why = head.split(/\s+/).length <= 14 ? revealCoach(top.q, top.given, l) : null;
    const topic = top.q.kind === 'choice' ? top.q.topic : top.q.kind;
    return { kind: 'pair', text: why ? `${head} ${why}` : head, pair: { topic, a: name2en(top.q, top.q.answer), b: name2en(top.q, top.given) } };
  }
  const pct = total ? firstTry / total : 0;
  const en = pct >= 0.8 ? 'Strong session{n} — your ear is sharp today.' : pct >= 0.5 ? 'Good work{n}. Every miss you hear back makes the next one easier.' : 'Tough one{n} — that is exactly how ears grow. Try it again tomorrow and watch it click.';
  const he = pct >= 0.8 ? 'סשן חזק{n} — האוזן חדה היום.' : pct >= 0.5 ? 'עבודה טובה{n}. כל טעות ששומעים שוב מקלה על הבאה.' : 'זה היה קשה{n} — ככה בדיוק אוזניים גדלות. נסו שוב מחר ותראו איך זה מתיישב.';
  return { kind: 'encourage', text: withName(l === 'en' ? en : he, name, l) };
}
