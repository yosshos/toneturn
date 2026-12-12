// Words of the voice course's family screens and timed takes (VOICE_CURRICULUM). Hebrew first; no English words in
// the Hebrew, no emoji. Kept here (not in i18n/strings.ts) so the voice course stays in its own files.

type Bi = { en: string; he: string };

export const VT = {
  families: { en: 'The voice course', he: 'קורס השירה' },
  familiesHint: { en: 'Fifteen families from a simple song sung well to a jazz standard. Only what the microphone measures counts: pitch, time, loudness, vibrato.', he: 'חמש־עשרה משפחות, משיר פשוט ששרים היטב ועד סטנדרט ג׳אז. נחשב רק מה שהמיקרופון מודד: גובה, זמן, עוצמה, ויברטו.' },
  stage: { A: { en: 'Song Singer', he: 'זמר שירים' }, B: { en: 'Musician Singer', he: 'זמר מוזיקאי' }, C: { en: 'Jazz Singer', he: 'זמר ג׳אז' }, D: { en: 'Jazz Artist', he: 'אמן ג׳אז' } } as Record<'A' | 'B' | 'C' | 'D', Bi>,
  levelsOf: { en: '{done} of {n} levels', he: '{done} מתוך {n} שלבים' },
  runsCard: { en: 'Runs & riffs: 8 levels', he: 'ראנים וריפים: 8 שלבים' },
  notMeasured: { en: 'Not graded: syllables, words, tone colour. Only pitch, time and loudness.', he: 'לא נבדקים: הברות, מילים, צבע הצליל. רק גובה, זמן ועוצמה.' },
  sing: { en: 'Sing', he: 'לשיר' },
  stop: { en: 'Stop', he: 'עצירה' },
  retry: { en: 'Again', he: 'שוב' },
  next: { en: 'Next', he: 'הבא' },
  done: { en: 'Done', he: 'סיום' },
  back: { en: 'Back', he: 'חזרה' },
  itemOf: { en: 'Exercise {i} of {n}', he: 'תרגיל {i} מתוך {n}' },
  countIn: { en: 'Count-in…', he: 'ספירה…' },
  listenCall: { en: 'Listen to the call…', he: 'הקשיבו לקריאה…' },
  yourTurn: { en: 'Your turn', he: 'תורכם' },
  singing: { en: 'Singing…', he: 'שרים…' },
  score: { en: 'Score', he: 'ציון' },
  unclear: { en: 'Too little voice was heard — sing a little louder, closer to the phone.', he: 'נשמע מעט מדי קול — שירו קצת חזק יותר, קרוב יותר לטלפון.' },
  headphones: { en: 'I sing with wired headphones', he: 'אני שר עם אוזניות חוטיות' },
  headphonesWhy: { en: 'The band stays out of the microphone. Bluetooth adds a delay — calibrate once if you use it.', he: 'הלהקה לא נכנסת למיקרופון. אוזניות אלחוטיות מוסיפות השהיה — כיילו פעם אחת אם משתמשים בהן.' },
  guide: { en: 'Melody guide (headphones only)', he: 'מנגינה מנחה (רק עם אוזניות)' },
  calTitle: { en: 'First, the microphone delay', he: 'קודם, ההשהיה של המיקרופון' },
  calWhy: { en: 'Timing is judged to a few hundredths of a second, so the delay of your phone is measured once and taken out.', he: 'הזמן נמדד במאיות שנייה, לכן מודדים פעם אחת את ההשהיה של הטלפון ומנכים אותה.' },
  calSkip: { en: 'Skip (use the usual delay)', he: 'לדלג (השהיה רגילה)' },
  phrase: { en: 'Phrase {n}', he: 'משפט {n}' },
  phrases: { en: 'Every phrase', he: 'כל משפט' },
  loopWeak: { en: 'Loop phrase {n}, slower', he: 'לחזור על משפט {n}, לאט יותר' },
  loopFull: { en: 'Phrase {n} at full tempo', he: 'משפט {n} בקצב המלא' },
  loopPassed: { en: 'Phrase {n} passed — now the whole song again.', he: 'משפט {n} עבר — עכשיו כל השיר שוב.' },
  wholeAgain: { en: 'The whole song', he: 'כל השיר' },
  loopNote: { en: 'Loops are practice: only a whole take counts for the level.', he: 'חזרות הן תרגול: רק טייק שלם נחשב לשלב.' },
  recital: { en: 'One pass, no loops — the take is kept.', he: 'מעבר אחד, בלי חזרות — הטייק נשמר.' },
  needEvery: { en: 'Every phrase at {p}% or more passes.', he: 'כל משפט ב־{p}% ומעלה — עוברים.' },
  levelPassed: { en: 'Level passed.', he: 'השלב עבר.' },
  levelNotYet: { en: 'Not yet — {need}% passes this level.', he: 'עוד לא — {need}% מעבירים את השלב.' },
  // SPEC-VOICE-2 §4.2: the score is there, the sparse rule is not
  levelOneMore: { en: 'Score reached — one more different item clean to pass.', he: 'הציון הושג — עוד תרגיל שונה אחד נקי כדי לעבור.' },
  keyOnly: { en: 'You hear the key once, then sing alone.', he: 'שומעים את הסולם פעם אחת, ואז שרים לבד.' },
  feel: {
    on: { en: 'On top of the beat', he: 'על הפעמה' },
    'laid-back': { en: 'Laid back', he: 'מאחורי הפעמה' },
    rushing: { en: 'Rushing', he: 'ממהרים' },
    loose: { en: 'Uneven', he: 'לא אחיד' },
    'too-few': { en: 'Too few notes to judge the feel', he: 'מעט מדי צלילים כדי לשפוט את התחושה' },
  } as Record<string, Bi>,
  meanLate: { en: 'Average {ms} ms {dir}, spread ±{sd} ms', he: 'בממוצע {ms} מ״ש {dir}, פיזור ±{sd} מ״ש' },
  timingHidden: { en: 'Your notes were counted. Their timing sits under the click, so it was not measured', he: 'הצלילים נספרו. התזמון שלהם נופל מתחת לקליק, ולכן לא נמדד' },
  late: { en: 'late', he: 'מאוחר' },
  early: { en: 'early', he: 'מוקדם' },
  swingRatio: { en: 'Swing {r} : 1 (aim {lo}–{hi})', he: 'סווינג {r} : 1 (יעד {lo}–{hi})' },
  driftLine: { en: 'Drift {d} ¢ over the song · note error {e} ¢', he: 'זחילה {d} ¢ לאורך השיר · סטייה בצליל {e} ¢' },
  chorusLine: { en: 'Chorus {db} dB louder than the verse (aim 3)', he: 'הפזמון חזק ב־{db} דציבל מהבית (יעד 3)' },
  guideSlots: { en: 'Guide tones on {k} of {n} half notes', he: 'צלילים מנחים ב־{k} מתוך {n} חצאים' },
  landingLine: { en: 'Chord tones on the strong beats: {p}%', he: 'צלילי אקורד בפעמות החזקות: {p}%' },
  approachLine: { en: 'Approached by a half step: {p}%', he: 'גישה בחצי טון: {p}%' },
  chordsNow: { en: 'Chords', he: 'אקורדים' },
  probe: { en: 'Find my voice level', he: 'מציאת הרמה בשירה' },
  probeHint: { en: 'Short sections — in tune, time, a song, ear, reading, scales, agility. Your path then starts where you are.', he: 'חלקים קצרים — אינטונציה, זמן, שיר, אוזן, קריאה, סולמות, גמישות. המסלול יתחיל איפה שאתם נמצאים.' },
  // P2
  appTurn: { en: 'The band’s turn — listen', he: 'התור של הלהקה — הקשיבו' },
  motifListen: { en: 'Listen to the motif…', he: 'הקשיבו למוטיב…' },
  motifKinds: { en: 'Heard: {k}', he: 'נשמע: {k}' },
  motifNone: { en: 'The motif did not come back — repeat it, move it up or down, or shift it in time.', he: 'המוטיב לא חזר — חזרו עליו, הזיזו אותו למעלה או למטה, או הזיזו אותו בזמן.' },
  turnsLine: { en: 'Notes in your turns: {n}', he: 'צלילים בתורות שלכם: {n}' },
  followLine: { en: 'The band followed {p}% of your notes', he: 'הלהקה הלכה אחרי {p}% מהצלילים שלכם' },
  fallsLine: { en: 'Falls at the phrase ends: {k} of {n}', he: 'נפילות בסופי המשפטים: {k} מתוך {n}' },
  readTempo: { en: 'Read it — the melody is not played. ♩ = {bpm}', he: 'קראו — המנגינה לא מתנגנת. ⁦♩ = {bpm}⁩' },
  rubatoGo: { en: 'Start when you are ready — the band waits for you', he: 'התחילו כשאתם מוכנים — הלהקה מחכה לכם' },
  mineTitle: { en: 'Your own recording', he: 'ההקלטה שלכם' },
  minePick: { en: 'Open an audio file', he: 'לפתוח קובץ שמע' },
  mineHint: { en: 'Your own recording only, with the voice clear (a cappella, or voice and one instrument). The file stays on this device.', he: 'רק הקלטה שלכם, עם קול ברור (בלי ליווי, או קול וכלי אחד). הקובץ נשאר במכשיר.' },
  mineWorking: { en: 'Finding the melody…', he: 'מוצאים את המנגינה…' },
  mineFound: { en: '{n} notes in {p} phrases found. Sing along with the recording — headphones needed.', he: 'נמצאו {n} צלילים ב־{p} משפטים. שירו יחד עם ההקלטה — צריך אוזניות.' },
  mineNone: { en: 'No clear melody was found. Try a recording where the voice is louder.', he: 'לא נמצאה מנגינה ברורה. נסו הקלטה שבה הקול חזק יותר.' },
  mineOther: { en: 'Another file', he: 'קובץ אחר' },
  mineNeedsHp: { en: 'Turn on "headphones" first: the recording must stay out of the microphone.', he: 'סמנו קודם "אוזניות": ההקלטה לא צריכה להיכנס למיקרופון.' },
  restSuggest: { en: 'About {m} minutes sung today — give your voice a break soon.', he: 'כ־{m} דקות שירה היום — תנו לקול הפסקה בקרוב.' },
  restTired: { en: 'Your notes are getting less steady — a good moment for a break and some water.', he: 'הצלילים נעשים פחות יציבים — רגע טוב להפסקה ולקצת מים.' },
} as const;

/** Names of the developments of a motif (F15 L2). */
export const MOTIF_KIND_NAMES: Record<string, Bi> = {
  exact: { en: 'repeated', he: 'חזרה' },
  sequence: { en: 'sequenced', he: 'סקוונצה' },
  inversion: { en: 'inverted', he: 'היפוך' },
  displaced: { en: 'displaced', he: 'הזזה בזמן' },
  rhythm: { en: 'rhythm kept', he: 'אותו מקצב' },
};

/** How each timed item is sung (the brief line). */
export const TIME_INSTR: Record<string, Bi> = {
  on: { en: 'Sing "dah" on every marked beat, exactly with the click — on one comfortable note.', he: 'שירו "דה" בכל פעמה מסומנת, בדיוק עם הקליק — על צליל נוח אחד.' },
  entry: { en: 'Rest where there is no mark; come in exactly on the "and".', he: 'שתקו איפה שאין סימן; היכנסו בדיוק על ה"ו".' },
  anticipate: { en: 'Push the next downbeat: the mark sits an eighth before the bar line.', he: 'הקדימו את הפעמה הבאה: הסימן נמצא שמינית לפני קו התיבה.' },
  swing: { en: 'Sing "doo-bah" on every beat, long-short like a swing drummer. Clicks on 2 and 4.', he: 'שירו "דו־בה" בכל פעמה, ארוך־קצר כמו מתופף סווינג. הקליקים על 2 ועל 4.' },
  behind: { en: 'Same beats, but lay back: a little behind every click, evenly.', he: 'אותן פעמות, אבל מאחור: קצת אחרי כל קליק, באופן אחיד.' },
  back: { en: 'Start the phrase half a beat to a beat late, then catch up: the last note right on its beat.', he: 'התחילו את המשפט חצי פעמה עד פעמה באיחור, ואז השיגו: הצליל האחרון בדיוק על הפעמה שלו.' },
  clock: { en: '"Dah" on every beat. The click stops for four bars — keep going; it comes back on a downbeat.', he: '"דה" בכל פעמה. הקליק נעלם לארבע תיבות — המשיכו; הוא חוזר על פעמה ראשונה.' },
  call: { en: 'Listen to the two-bar call, then sing it back on one note, in time.', he: 'הקשיבו לקריאה של שתי תיבות, ואז שירו אותה בחזרה על צליל אחד, בזמן.' },
};

export const SONG_INSTR = {
  band: { en: 'Sing the melody with the band. Each phrase is scored: pitch, time, breath.', he: 'שירו את המנגינה עם הלהקה. כל משפט מקבל ציון: גובה, זמן, נשימה.' },
  unacc: { en: 'You hear the key, then sing it alone. The app checks that you stay in the key.', he: 'שומעים את הסולם, ואז שרים לבד. האפליקציה בודקת שנשארים בסולם.' },
  interpret: { en: 'Make it yours: anticipate, delay, hold over the bar — but keep the long notes.', he: 'עשו אותו שלכם: הקדימו, אחרו, החזיקו מעבר לתיבה — אבל שמרו על הצלילים הארוכים.' },
  behind: { en: 'Sing the whole chorus a little behind the beat — evenly, every note.', he: 'שירו את כל הכורוס קצת מאחורי הפעמה — באופן אחיד, כל צליל.' },
  steady: { en: 'A ballad: long, steady notes and one breath per phrase.', he: 'בלדה: צלילים ארוכים ויציבים ונשימה אחת לכל משפט.' },
  straight: { en: 'Bossa: straight eighths, soft, and no vibrato on the long notes.', he: 'בוסה: שמיניות ישרות, ברכות, ובלי ויברטו בצלילים הארוכים.' },
  chorus: { en: 'Lift the chorus: sing it louder than the verse.', he: 'הרימו את הפזמון: שירו אותו חזק יותר מהבית.' },
  readBand: { en: 'Read the melody and sing it with the band — it is never played to you.', he: 'קראו את המנגינה ושירו אותה עם הלהקה — היא לא מתנגנת לכם.' },
  readLead: { en: 'A lead sheet: read the melody under the chords, swing the eighths, hold the tied notes.', he: 'דף אקורדים: קראו את המנגינה מתחת לאקורדים, נגנו את השמיניות בסווינג, והחזיקו את הצלילים הקשורים.' },
  embellish: { en: 'Embellish the head: keep its long notes, add neighbours and approaches around them.', he: 'קשטו את הנושא: שמרו על הצלילים הארוכים, והוסיפו סביבם שכנים וגישות.' },
  bop: { en: 'Swing the eighths and accent the off-beats: "doo-BAH".', he: 'שירו את השמיניות בסווינג והדגישו את השמיניות החלשות (האוף־ביט): "דו־בה".' },
  rubato: { en: 'Colla voce: sing freely, in your own time. The band changes chords when you reach each bar.', he: 'קולה ווצ׳ה: שירו בחופשיות, בזמן שלכם. הלהקה מחליפה אקורד כשאתם מגיעים לכל תיבה.' },
  interpretLast: { en: 'Sing the first three sections as written, then make the last A yours — keep its long notes.', he: 'שירו את שלושת החלקים הראשונים כפי שנכתבו, ואז עשו את ה־A האחרון שלכם — שמרו על הצלילים הארוכים.' },
  falls: { en: 'Sing each call, let its last note fall off, and leave the answer to the band.', he: 'שירו כל קריאה, תנו לצליל האחרון שלה ליפול, והשאירו את התשובה ללהקה.' },
  mine: { en: 'Sing with your recording. Each phrase is scored on pitch and time against its melody.', he: 'שירו עם ההקלטה שלכם. כל משפט מקבל ציון על גובה וזמן מול המנגינה שלה.' },
} as const;

export const SCAT_INSTR = {
  guide: { en: 'Sing a 3rd or a 7th of each chord, a half note each. Any syllable — only the note counts.', he: 'שירו טרצה או ספטימה של כל אקורד, חצי תו לכל אחד. כל הברה — רק הצליל נחשב.' },
  landing: { en: 'Improvise freely, but land a chord tone on beat 1 of every chord, and end on one.', he: 'אלתרו בחופשיות, אבל נחתו על צליל אקורד בפעמה 1 של כל אקורד, וסיימו על אחד.' },
  approach: { en: 'Reach chord tones from a half step above or below.', he: 'הגיעו לצלילי האקורד מחצי טון מעל או מתחת.' },
  tensions: { en: 'Put a 9th or a 13th on a strong beat over the dominants (a ♯11 over major sevenths) — three or more.', he: 'שימו נונה או טרצדצימה בפעמה חזקה מעל הדומיננטות (אונדצימה מוגדלת מעל מז׳ור ספט) — שלוש ומעלה.' },
  motif: { en: 'Hear the three-note motif, then develop it: repeat it, move it up or down, shift it in time — two different ways.', he: 'שמעו את המוטיב של שלושה צלילים, ואז פתחו אותו: חזרו עליו, הזיזו אותו למעלה או למטה, הזיזו אותו בזמן — בשתי דרכים שונות.' },
  trade: { en: 'Trade with the band: it plays, you answer in your turn — chord tones on the strong beats, and pick up an idea.', he: 'החליפו עם הלהקה: היא מנגנת, אתם עונים בתור שלכם — צלילי אקורד בפעמות החזקות, וקחו רעיון והמשיכו אותו.' },
  // AUDIT-7 #8: improvising with only the scale's notes (the degrees show while you sing).
  scale: { en: 'Improvise with only the scale’s notes, in time. End on a chord tone.', he: 'אלתרו רק בצלילי הסולם, בזמן. סיימו על צליל אקורד.' },
} as const;

/** Names of the new metrics (the old ones are in i18n/strings.ts metricNames). */
export const METRIC_NAMES: Record<string, Bi> = {
  onset: { en: 'On the beat', he: 'על הפעמה' },
  spread: { en: 'Evenness', he: 'אחידות' },
  coverage: { en: 'Notes sung', he: 'צלילים ששרו' },
  swing: { en: 'Swing ratio', he: 'יחס סווינג' },
  lateness: { en: 'Behind the beat', he: 'מאחורי הפעמה' },
  entry: { en: 'Entries', he: 'כניסות' },
  reentry: { en: 'Back on the one', he: 'חזרה על האחת' },
  target: { en: 'Target note', he: 'צליל היעד' },
  phrases: { en: 'Phrases', he: 'משפטים' },
  breath: { en: 'Breath', he: 'נשימה' },
  tuneDrift: { en: 'Drift', he: 'זחילה' },
  noteError: { en: 'Note error', he: 'סטייה בצליל' },
  chorus: { en: 'Chorus lift', he: 'הרמת הפזמון' },
  moved: { en: 'Rhythm moved', he: 'מקצב שהוזז' },
  kept: { en: 'Long notes kept', he: 'צלילים ארוכים שנשמרו' },
  guide: { en: 'Guide tones', he: 'צלילים מנחים' },
  landingTones: { en: 'Chord-tone landing', he: 'נחיתה על צלילי אקורד' },
  approach: { en: 'Half-step approach', he: 'גישה בחצי טון' },
  accent: { en: 'Accents', he: 'הדגשות' },
  arc: { en: 'Phrase arc', he: 'קשת המשפט' },
  break: { en: 'Smooth register', he: 'מעבר רגיסטר חלק' },
  shape: { en: 'Shape', he: 'צורה' },
  steady: { en: 'Steady long notes', he: 'צלילים ארוכים יציבים' },
  tensions: { en: 'Tensions placed', he: 'מתחים שהונחו' },
  develop: { en: 'Developments', he: 'פיתוחים' },
  added: { en: 'Notes added', he: 'צלילים שנוספו' },
  follow: { en: 'Band followed', he: 'הלהקה עקבה' },
  falls: { en: 'Falls', he: 'נפילות' },
  motif: { en: 'An idea returns', he: 'רעיון שחוזר' },
  lift: { en: 'Off-beat accent', he: 'הדגשה באוף־ביט' },
  // AUDIT-7 #8
  inScale: { en: 'Notes in the scale', he: 'צלילים בסולם' },
};

/** How each further held / phrase item is sung ({s} = seconds). */
export const MORE_INSTR: Record<string, Bi> = {
  'breath-hold': { en: 'Hear the note, then hold it alone for {s} seconds — steady to the very end of the breath.', he: 'שמעו את הצליל, ואז החזיקו אותו לבד {s} שניות — יציב עד סוף הנשימה.' },
  'breath-phrase': { en: 'Sing the whole phrase on one breath, legato, the last note in tune.', he: 'שירו את כל המשפט בנשימה אחת, בלגאטו, והצליל האחרון מדויק.' },
  'breath-plan': { en: 'Breathe only at the marks (’) and nowhere else.', he: 'נושמים רק בסימנים (’) ובשום מקום אחר.' },
  'fine-tune': { en: 'Sing into the drone until the beating stops — within a second.', he: 'שירו אל תוך הצליל המתמשך עד שהפעימות נעלמות — בתוך שנייה.' },
  'drift-phrase': { en: 'Hear the phrase once, then sing it and land on the first note again — nothing is played between.', he: 'שמעו את המשפט פעם אחת, ואז שירו אותו ונחתו שוב על הצליל הראשון — שום דבר לא מתנגן ביניהם.' },
  siren: { en: 'Slide up from the low note to the high one and back, on "oo" — smoothly through the break.', he: 'החליקו מהצליל הנמוך לגבוה ובחזרה, על "או" — בצורה חלקה דרך המעבר.' },
  'terraced-scale': { en: 'Five notes, three times: soft, then medium, then loud — the same smooth sound each time.', he: 'חמישה צלילים, שלוש פעמים: חלש, בינוני ואז חזק — אותו צליל חלק בכל פעם.' },
  edge: { en: 'A half step above your top: hold it two seconds, easily. Stop at once if it hurts.', he: 'חצי טון מעל הצליל הגבוה שלכם: החזיקו אותו שתי שניות, בקלות. עצרו מיד אם כואב.' },
  terraced: { en: 'Three notes: soft, medium, loud — a clear step each time, the pitch staying put.', he: 'שלושה צלילים: חלש, בינוני, חזק — מדרגה ברורה בכל פעם, והגובה נשאר במקום.' },
  accents: { en: 'Sing the line evenly, and accent only the marked notes (>).', he: 'שירו את הקו באופן אחיד, והדגישו רק את הצלילים המסומנים (>).' },
  arc: { en: 'Grow louder up to the highest note, then let the phrase come down softer.', he: 'התחזקו עד הצליל הגבוה, ואז תנו למשפט לרדת ברכות.' },
  'vibrato-jazz': { en: 'Straight tone first; when the sign shows, a narrow, easy vibrato to the end.', he: 'קודם צליל ישר; כשהסימן מופיע, ויברטו צר וקל עד הסוף.' },
  'vibrato-widen': { en: 'A vibrato from the start that opens a little wider towards the end.', he: 'ויברטו מההתחלה שנפתח מעט לקראת הסוף.' },
  scoop: { en: 'Scoop into the note from below, quickly, then hold it in tune.', he: 'החליקו אל הצליל מלמטה, מהר, ואז החזיקו אותו מדויק.' },
  fall: { en: 'Hold the note, then let it fall off at the end — a long drop down.', he: 'החזיקו את הצליל, ואז תנו לו ליפול בסוף — ירידה ארוכה למטה.' },
  bend: { en: 'Start a half step under the note and bend up into it — a slide, not a jump.', he: 'התחילו חצי טון מתחת לצליל וכופפו אליו — החלקה, לא קפיצה.' },
  ghost: { en: 'Three notes: the middle one ghosted — much softer, but still there.', he: 'שלושה צלילים: האמצעי רפאים — חלש בהרבה, אבל עדיין שם.' },
  micro: { en: 'Hear the line, then sing it note by note, each on its own "da". ¼↓ = a quarter tone low.', he: 'שמעו את הקו, ואז שירו אותו צליל אחרי צליל, כל אחד על "דה" משלו. ¼↓ = רבע טון נמוך.' },
  tone: { en: 'The chord sounds: sing {tone}.', he: 'האקורד נשמע: שירו את {tone}.' },
  straightTone: { en: 'No vibrato at all while the chord sounds.', he: 'בלי ויברטו בכלל בזמן שהאקורד נשמע.' },
};

/** Chord tones and tensions by name. */
export const TONE_NAMES: Record<string, Bi> = {
  R: { en: 'the root', he: 'השורש' },
  '3': { en: 'the 3rd', he: 'הטרצה' },
  '5': { en: 'the 5th', he: 'הקווינטה' },
  '7': { en: 'the 7th', he: 'הספטימה' },
  '9': { en: 'the 9th', he: 'הנונה' },
  '11': { en: 'the 11th', he: 'האונדצימה' },
  '13': { en: 'the 13th', he: 'הטרצדצימה' },
  '♭9': { en: 'the flat 9th', he: 'הנונה הקטנה' },
  '♯11': { en: 'the sharp 11th', he: 'האונדצימה המוגדלת' },
};

/** P3: the ear items (F10 L1 / L3 / L5, F13 L1) — one line each. */
export const EAR_INSTR = {
  echo: { en: 'Listen, then sing it back — same notes, same rhythm.', he: 'הקשיבו, ואז שירו בחזרה — אותם צלילים, אותו מקצב.' },
  song: { en: 'Listen to the first phrase of “{song}”, then sing it back.', he: 'הקשיבו למשפט הראשון של ״{song}״, ואז שירו אותו בחזרה.' },
  intervalUp: { en: 'Sing the note you hear, then a {iv} above it.', he: 'שירו את הצליל ששומעים, ואז {iv} מעליו.' },
  intervalDown: { en: 'Sing the note you hear, then a {iv} below it.', he: 'שירו את הצליל ששומעים, ואז {iv} מתחתיו.' },
  audiate: { en: 'Two bars of a pattern are played. Sing the third bar — the pattern goes on, one step further.', he: 'מתנגנות שתי תיבות של תבנית. שירו את התיבה השלישית — התבנית ממשיכה צעד אחד הלאה.' },
} as const;

/** AUDIT-5 V-11: agility items (v-agility 1603–1611), one line each; {pct} = share of full tempo. */
export const RUN_INSTR: Record<'run' | 'penta' | 'blues' | 'turn' | 'melisma', { en: string; he: string }> = {
  run: { en: 'A run at {pct}%: listen, then sing it back on “ah”, every note clean.', he: 'ראן ב־{pct}%: הקשיבו, ואז שירו אותו בחזרה על ״אה״, כל צליל נקי.' },
  penta: { en: 'A pentatonic run at {pct}%: listen, then sing it back on “ah”.', he: 'ראן פנטטוני ב־{pct}%: הקשיבו, ואז שירו אותו בחזרה על ״אה״.' },
  blues: { en: 'A blues run at {pct}%: listen, then sing it back, the ♭5 in tune.', he: 'ראן בלוז ב־{pct}%: הקשיבו, ואז שירו אותו בחזרה, עם ♭5 מדויק.' },
  turn: { en: 'A turn at {pct}%: the note above, the note, the note below, the note. Sing it back.', he: 'טרן ב־{pct}%: הצליל מעל, הצליל, הצליל מתחת, הצליל. שירו אותו בחזרה.' },
  melisma: { en: 'A melisma at {pct}%: every note on one “ah”, no breaks. Sing it back.', he: 'מליסמה ב־{pct}%: כל הצלילים על ״אה״ אחד, בלי הפסקות. שירו אותה בחזרה.' },
};

/** P3: colla voce, then in time (F14 L6, L9). */
export const COLLA_TEXT = {
  instr: { en: 'Sing the opening freely — the band follows you. Then it counts one bar: come back in on the one, in time.', he: 'שירו את הפתיחה בחופשיות — הלהקה הולכת אחריכם. אחר כך היא סופרת תיבה אחת: היכנסו שוב על האחת, בזמן.' },
  middle: { en: 'Free, in time, free again, in time: the band follows you in the free parts, then counts one bar — come back in on the one each time.', he: 'חופשי, בזמן, שוב חופשי, בזמן: הלהקה הולכת אחריכם בחלקים החופשיים, ואז סופרת תיבה — היכנסו על האחת בכל פעם.' },
  verse: { en: 'The verse is free: sing it in your own time, the band follows. Then a count-in, and the chorus in time.', he: 'הבית חופשי: שירו אותו בזמן שלכם, הלהקה הולכת אחריכם. אחר כך ספירה, והפזמון בזמן.' },
  free: { en: 'Free time — the band follows you', he: 'זמן חופשי — הלהקה הולכת אחריכם' },
  count: { en: 'The band counts you in…', he: 'הלהקה סופרת לכם…' },
  tempo: { en: 'In time', he: 'בזמן' },
  back: { en: 'Back on the bar: {ms} ms {dir}', he: 'חזרה לתיבה: {ms} מילישניות {dir}' },
  missed: { en: 'Not back on the bar — come in on the one after the count-in', he: 'לא חזרתם לתיבה — היכנסו על האחת אחרי הספירה' },
} as const;