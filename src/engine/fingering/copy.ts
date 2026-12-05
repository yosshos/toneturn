// SPEC-FINGERING §14.3, §14.4 (F8 copy): every brief and line, whole sentences in he and en, matter-of-fact, no emoji.
// Terms: the C pause is "pause" / "השהיה"; the R2 cap is "hold" / "עצירת טמפו"; "מנח יד" for hand position (never bare
// "מנח" / "מנחים"); the chip is "מנחי יד"; bursts are "פרצים". Pure.

export interface T2 {
  en: string;
  he: string;
}
type Hand = 'R' | 'L';

const KEY_EN = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const KEY_HE = ['דו', 'רה♭', 'רה', 'מי♭', 'מי', 'פה', 'פה♯', 'סול', 'לה♭', 'לה', 'סי♭', 'סי'];
/** "D major" / "רה מז׳ור" (a minor key: "D minor" / "רה מינור"). */
export const keyLabel = (pc: number, minor = false): T2 => {
  const k = ((pc % 12) + 12) % 12;
  return { en: `${KEY_EN[k]} ${minor ? 'minor' : 'major'}`, he: `${KEY_HE[k]} ${minor ? 'מינור' : "מז׳ור"}` };
};
const handOf = (h: Hand): T2 => (h === 'L' ? { en: 'left hand', he: 'יד שמאל' } : { en: 'right hand', he: 'יד ימין' });
const handCap = (h: Hand): T2 => (h === 'L' ? { en: 'Left hand', he: 'יד שמאל' } : { en: 'Right hand', he: 'יד ימין' });

/** The chip on fingering takes (§14.5). */
export const CHIP: T2 = { en: 'Positions', he: 'מנחי יד' };

/** §14.3 briefs (first appearance per run only). */
export const BRIEF = {
  block: { en: "Stick to one fingering, slow first. We'll shrink the pause before each hand-position change.", he: 'רק אצבוע אחד, קודם לאט. נקצר את ההשהיה לפני כל מעבר מנח יד.' },
  range: { en: 'Press your highest key, then your lowest.', he: 'לחצו על הקליד הכי גבוה, ואז על הכי נמוך.' },
  slipMark: { en: 'Fingering slipped? Press your lowest key twice after the take.', he: 'האצבוע לא יצא נכון? לחצו פעמיים על הקליד הכי נמוך אחרי הנגינה.' },
  slipMarkRange: { en: 'First, press your highest key, then your lowest.', he: 'קודם, לחצו על הקליד הכי גבוה, ואז על הכי נמוך.' },
  slipMarkMenu: { en: 'Fingering slipped? Use "My fingering slipped" in the menu.', he: 'האצבוע לא יצא נכון? בתפריט: "האצבוע שלי לא יצא נכון".' },
  retrain: { en: 'Stick to one fingering, slow first. If it slips, press your lowest key twice after the take.', he: 'רק אצבוע אחד, קודם לאט. אם הוא לא יוצא נכון, לחצו פעמיים על הקליד הכי נמוך אחרי הנגינה.' },
  A: { en: "Each hand position as one chord: you'll see where the hand moves.", he: 'כל מנח יד כאקורד אחד: תראו איפה היד זזה.' },
  B: { en: 'Make the last note of each hand position long.', he: 'הצליל האחרון בכל מנח יד: ארוך.' },
  C: { en: 'Pause before each hand-position change and place the hand.', he: 'השהו לפני כל מעבר מנח יד והניחו את היד.' },
  G: { en: 'Just the change, in short bursts.', he: 'רק המעבר, בפרצים קצרים.' },
  O: { en: 'Right hand on the floor tom, left on the snare.', he: 'יד ימין על הטום הרצפתי, שמאל על הסנר.' },
} satisfies Record<string, T2>;

/** §14.4 lines. */
export const LINE = {
  prompt: { en: 'Fingering OK? Top key = yes · bottom key = no.', he: 'האצבוע תקין? קליד עליון = כן · קליד תחתון = לא.' },
  promptPedal: { en: 'Fingering OK? Tap the pedal for yes.', he: 'האצבוע תקין? הקשה על הדוושה = כן.' },
  promptTap: { en: 'Fingering OK? ✓ · ✗', he: 'האצבוע תקין? ✓ · ✗' },
  /** The shadow question (§16.2): the same neutral wording on flagged and control cells, never a place. */
  shadow: { en: 'Fingering OK?', he: 'האצבוע תקין?' },
  hand: { en: 'Which hand? Bottom key = left · top key = right.', he: 'איזו יד? קליד תחתון = שמאל · קליד עליון = ימין.' },
  reminder: { en: 'Top or bottom key after the take; or let it be.', he: 'קליד עליון או תחתון אחרי הנגינה; או לוותר.' },
  undo: { en: 'Undo', he: 'ביטול' },
  menuSlip: { en: 'My fingering slipped', he: 'האצבוע שלי לא יצא נכון' },
  silentEnded: { en: 'Fingering hold ended: no answers.', he: 'עצירת הטמפו בגלל האצבוע הסתיימה: אין תשובות.' },
  learnRange: { en: 'Learn keyboard range', he: 'ללמוד את טווח המקלדת' },
  noHold: { en: 'Fingering visits · no hold', he: 'ביקורי אצבוע · בלי עצירת טמפו' },
  offerButtons: { en: 'Yes · Not now', he: 'כן · לא עכשיו' },
  yes: { en: 'Yes', he: 'כן' },
  notNow: { en: 'Not now', he: 'לא עכשיו' },
  orchOffer: { en: 'Add orchestrated takes to check your sticking? Yes · Not now', he: 'להוסיף נגינה שבה כל יד על תוף אחר, כדי לבדוק את הסטיקינג? כן · לא עכשיו' },
  planSecond: { en: 'Your hand positions end elsewhere. Mark your own fingering?', he: 'מנחי היד שלך נגמרים במקום אחר. לסמן אצבוע משלך?' },
  studentHold: { en: 'Fingering hold, your teacher will check', he: 'החזקת אצבוע, המורה יבדוק' },
  micRetired: { en: 'Fingering settled · by your report', he: 'האצבוע התייצב · לפי הדיווח שלך' },
  retrain: { en: 'Retrain this fingering', he: 'לאמן מחדש את האצבוע' },
  stop: { en: 'Stop fingering work', he: 'להפסיק עבודת אצבוע' },
  teacherSwitch: { en: "Don't hold the tempo for fingering", he: 'לא לעצור את הטמפו בגלל אצבוע' },
  recheckRelapse: { en: 'The old fingering came back in the first take of the day. Short fingering visits again.', he: 'האצבוע הישן חזר בנגינה הראשונה של היום. שוב ביקורי אצבוע קצרים.' },
} satisfies Record<string, T2>;

/** §14.6 the Settings card. */
export const SETTINGS = {
  title: { en: 'Fingering coach', he: 'מאמן האצבוע' },
  offer: { en: 'Suggest fingering work', he: 'להציע עבודת אצבוע' },
  voice: { en: 'Answer by voice (this device)', he: 'לענות בקול (במכשיר הזה)' },
  offerAgain: { en: 'Offer again', he: 'להציע שוב' },
  offerAgainHint: { en: 'Clears every "Not now", and undoes "Stop" from the last 60 days.', he: 'מבטל כל "לא עכשיו", ומבטל "הפסקה" מ-60 הימים האחרונים.' },
  listTitle: { en: 'In retraining now', he: 'באימון מחדש עכשיו' },
  recheck: { en: 'recheck', he: 'בדיקה חוזרת' },
  noHold: { en: 'no hold', he: 'בלי עצירת טמפו' },
  end: { en: 'End', he: 'לסיים' },
  empty: { en: 'No fingering work right now.', he: 'אין עבודת אצבוע כרגע.' },
  learnRange: LINE.learnRange,
  rangeTop: { en: 'Press your highest key.', he: 'לחצו על הקליד הכי גבוה.' },
  rangeBottom: { en: 'Now your lowest key.', he: 'עכשיו על הקליד הכי נמוך.' },
  rangeDone: { en: 'Keyboard range saved for this keyboard.', he: 'טווח המקלדת נשמר למקלדת הזאת.' },
} satisfies Record<string, T2>;

// ───────────────────────────── lines with values ─────────────────────────────

/** "♩116" (speakable reads it). */
const q = (bpm: number) => `♩${Math.round(bpm)}`;

/** The report prompt with a place: "Way down at F♯: fingering OK?" */
export const promptPlace = (place: string, down: boolean): T2 =>
  down ? { en: `Way down at ${place}: fingering OK?`, he: `בירידה, ב-${place}: האצבוע תקין?` } : { en: `Way up at ${place}: fingering OK?`, he: `בעלייה, ב-${place}: האצבוע תקין?` };
export const spotCheck = (place: string, down: boolean): T2 =>
  down ? { en: `Way down at ${place} it caught. Fingering OK there?`, he: `בירידה ב-${place} זה נתקע. האצבוע שם תקין?` } : { en: `Way up at ${place} it caught. Fingering OK there?`, he: `בעלייה ב-${place} זה נתקע. האצבוע שם תקין?` };
/** The slip mark's end-line clause: "Noted: left hand slipped in D major." (hand unknown: "Noted: fingering slipped in D major."). */
export const slipNoted = (hand: Hand | null, key: T2): T2 =>
  hand ? { en: `Noted: ${handOf(hand).en} slipped in ${key.en}.`, he: `נרשם: האצבוע ב${handOf(hand).he} ב${key.he} לא יצא נכון.` } : { en: `Noted: fingering slipped in ${key.en}.`, he: `נרשם: האצבוע ב${key.he} לא יצא נכון.` };
export const silentQuestion = (key: T2): T2 => ({ en: `Keep the fingering hold on ${key.en}? Yes · Stop`, he: `להמשיך לעצור את הטמפו בגלל האצבוע ב${key.he}? כן · להפסיק` });
export const offerLine = (bpm: number, hand: Hand, key: T2, down: boolean): T2 => ({
  en: `Above ${q(bpm)}, your ${handOf(hand).en}'s way ${down ? 'down' : 'up'} in ${key.en} changes. A fingering block next time?`,
  he: `ה${down ? 'ירידה' : 'עלייה'} של ${handOf(hand).he} ב${key.he} משתנה מעל ${q(bpm)}. תרגול אצבוע מרוכז בפעם הבאה?`,
});
export const holdLine = (bpm: number): T2 => ({ en: `Held at ${q(bpm)} while the fingering settles.`, he: `הטמפו נשאר ב-${q(bpm)} עד שהאצבוע מתייצב.` });
export const attemptsLine = (bpm: number): T2 => ({ en: `Two tries at the target, ${q(bpm)}.`, he: `שני ניסיונות ביעד, ${q(bpm)}.` });
const RUNG: Record<1 | 2 | 3 | 0, T2> = { 1: { en: 'a beat', he: 'פעמה' }, 2: { en: 'half a beat', he: 'חצי פעמה' }, 3: { en: 'a quarter beat', he: 'רבע פעמה' }, 0: { en: 'none', he: 'בלי' } };
export const blockEnd = (hand: Hand, bpm: number, rung: 1 | 2 | 3 | 0): T2 => ({
  en: `${handCap(hand).en}'s fingering stays steady to ${q(bpm)}. Next: the pause, down to ${RUNG[rung].en}.`,
  he: `האצבוע ב${handOf(hand).he} יציב עד ${q(bpm)}. הבא: ההשהיה, עד ${RUNG[rung].he}.`,
});
export const endClause = (hand: Hand, place: string, down: boolean, rung: 1 | 2 | 3 | 0): T2 => ({
  en: `${handCap(hand).en}, way ${down ? 'down' : 'up'} at ${place}: pause down to ${RUNG[rung].en}.`,
  he: `${handCap(hand).he}, ב${down ? 'ירידה' : 'עלייה'} ב-${place}: השהיה עד ${RUNG[rung].he}.`,
});
export const planWrong = (fell: string[], ends: string[]): T2 => ({
  en: `The pauses fell on ${fell.join(' and ')}. The hand positions end on ${ends.join(' and ')}. Once more.`,
  he: `ההשהיות נפלו על ${fell.join(' ועל ')}. מנחי היד נגמרים ב-${ends.join(' וב-')}. עוד פעם.`,
});
export const rhythmMiss = (long: string, end: string): T2 => ({ en: `Long on ${long}; the hand position ends on ${end}.`, he: `ארוך על ${long}; מנח היד נגמר ב-${end}.` });
export const retiredLine = (key: T2): T2 => ({ en: `The ${key.en} fingering held in the first take of the day, on two days. Back to normal practice.`, he: `האצבוע ב${key.he} החזיק בנגינה הראשונה של היום, ביומיים שונים. חוזרים לתרגול רגיל.` });
export const itemLine = (bpm: number, fromReport: boolean): T2 => (fromReport ? { en: `Fingering ${q(bpm)} · your report`, he: `אצבוע ${q(bpm)} · לפי הדיווח שלך` } : { en: `Fingering ${q(bpm)} · from your playing`, he: `אצבוע ${q(bpm)} · לפי הנגינה שלך` });
export const classRow = (bpm: number): T2 => ({ en: `fingering hold at ${q(bpm)}`, he: `החזקת אצבוע ב-${q(bpm)}` });
/** A Settings list row: "D major scale · left hand · ♩116 · your report" (or "no hold", or "recheck"). */
export function settingsRow(o: { key: T2; hands: Hand[]; bpm?: number; fromReport?: boolean; hold: boolean; recheck?: boolean }): T2 {
  const hands = o.hands.map(handOf);
  const parts: T2[] = [{ en: `${o.key.en} scale`, he: `סולם ${o.key.he}` }, { en: hands.map((h) => h.en).join(' + '), he: hands.map((h) => h.he).join(' + ') }];
  if (!o.hold) parts.push(SETTINGS.noHold);
  else if (o.bpm) parts.push({ en: q(o.bpm), he: q(o.bpm) }, o.fromReport ? { en: 'your report', he: 'לפי הדיווח שלך' } : { en: 'from your playing', he: 'לפי הנגינה שלך' });
  if (o.recheck) parts.push(SETTINGS.recheck);
  return { en: parts.map((p) => p.en).join(' · '), he: parts.map((p) => p.he).join(' · ') };
}

// ───────────────────────────── the in-run stop and the train run (0.182) ─────────────────────────────
// Only what MIDI measured is named: the timing caught at a crossing note, never "wrong finger".

/** A pitch class as a note name ("F♯" / "פה♯"). */
export const pcLabel = (pc: number): T2 => {
  const k = ((pc % 12) + 12) % 12;
  return { en: KEY_EN[k], he: KEY_HE[k] };
};
/** The run's fixed words. */
export const TRAIN = {
  /** The take's brief line 1 (what to do). */
  what: { en: 'Just the hand-position change, in short bursts. Fingering shown.', he: 'רק מעבר מנח היד, בפרצים קצרים. האצבוע מסומן.' },
  free: { en: 'Free time first: the notes only.', he: 'קודם בלי קצב: רק הצלילים.' },
  /** The manual run's button. */
  button: { en: 'Train the change', he: 'לאמן את המעבר' },
  /** The bar's title during the run. */
  title: { en: 'Fingering run', he: 'ריצת אצבוע' },
  back: { en: 'Back to the scale', he: 'חזרה לסולם' },
} satisfies Record<string, T2>;
const placeOf = (pc: number | null, down: boolean, hand: Hand): T2 => {
  const way = down ? { en: 'Way down', he: 'בירידה' } : { en: 'Way up', he: 'בעלייה' };
  const h = handOf(hand);
  return pc === null ? { en: `${way.en}, ${h.en}`, he: `${way.he}, ${h.he}` } : { en: `${way.en} at ${pcLabel(pc).en}, ${h.en}`, he: `${way.he} ב-${pcLabel(pc).he}, ${h.he}` };
};
/** The stop line (one line; the run follows): "Way down at F♯, left hand: it caught at ♩100. Tempo held; now the change alone, slowly." */
export const stopLine = (pc: number | null, down: boolean, hand: Hand, bpm: number): T2 => {
  const p = placeOf(pc, down, hand);
  return { en: `${p.en}: it caught at ${q(bpm)}. Tempo held; now the change alone, slowly.`, he: `${p.he}: זה נתקע ב-${q(bpm)}. הטמפו נעצר; עכשיו רק המעבר, לאט.` };
};
/** The stop line in a run that offers the train run by a button (no hands-free flow). */
export const stopLineManual = (pc: number | null, down: boolean, hand: Hand, bpm: number): T2 => {
  const p = placeOf(pc, down, hand);
  return { en: `${p.en}: it caught at ${q(bpm)}. Tempo held at ${q(bpm)}.`, he: `${p.he}: זה נתקע ב-${q(bpm)}. הטמפו נעצר ב-${q(bpm)}.` };
};
/** The take's brief line 2: "Left hand · free time" / "Left hand · ♩72". */
export const trainHow = (hand: Hand, bpm: number | null): T2 => ({ en: `${handCap(hand).en} · ${bpm === null ? 'free time' : q(bpm)}`, he: `${handCap(hand).he} · ${bpm === null ? 'בלי קצב' : q(bpm)}` });
export const trainClean = (bpm: number): T2 => ({ en: `Clean. Now in time: ${q(bpm)}.`, he: `נקי. עכשיו בזמן: ${q(bpm)}.` });
export const trainFaster = (bpm: number): T2 => ({ en: `Clean. Faster: ${q(bpm)}.`, he: `נקי. מהר יותר: ${q(bpm)}.` });
/** A miss: "X — again." / "X. Slower: ♩N." (the first fault, then the count-in). */
export const trainAgain = (fault: T2): T2 => ({ en: `${fault.en} — again.`, he: `${fault.he} — שוב.` });
export const trainSlower = (fault: T2, bpm: number): T2 => ({ en: `${fault.en}. Slower: ${q(bpm)}.`, he: `${fault.he}. לאט יותר: ${q(bpm)}.` });
export const trainEnd = (why: 'top' | 'budget' | 'stuck', stopBpm: number, back: number): T2 =>
  why === 'top'
    ? { en: `The change holds at ${q(stopBpm)}. Back to the scale at ${q(back)}.`, he: `המעבר מחזיק ב-${q(stopBpm)}. חזרה לסולם ב-${q(back)}.` }
    : { en: `Enough for now. Back to the scale at ${q(back)}.`, he: `מספיק לעכשיו. חזרה לסולם ב-${q(back)}.` };
/** The item at its stop: held, on to the next item (never the same tempo again). */
export const stopHeld = (bpm: number, next: T2 | null): T2 => ({ en: `Clean. ${holdLine(bpm).en}${next ? ` ${next.en}` : ''}`, he: `נקי. ${holdLine(bpm).he}${next ? ` ${next.he}` : ''}` });

/** Every fixed line (G14 checks them all). */
export const ALL_FIXED: T2[] = [CHIP, ...Object.values(BRIEF), ...Object.values(LINE), ...Object.values(SETTINGS), ...Object.values(TRAIN)];
