// The progress words (docs/SPEC-PROGRESS-MODEL.md v12.18 §2.5, D1, D8): the ONLY home of the words Level / רמה,
// Stage / שלב, Round / סיבוב and Step / צעד as progress words (G7). Every screen builds its level text here, renders it
// through ui/LevelName (and StageName, RoundName, StepName, LevelText), and never writes these words itself.
//
// API:
//   • `LEVEL_TERMS[locale]`: one word per sense (Level · Stage · Round · Step · Place · Degree · Grade), D8. Non-en / he
//     words are placeholders flagged for native review before their locale ships (R4).
//   • `LEVEL_WORDS`: every en / he progress phrase, built from `LEVEL_TERMS` (so a locale never uses one word for two
//     senses). `lw(key, lang, vars)` fills one.
//   • `levelLabel(n)` ("First steps" for 0, "Level n"), `placedLabel(n)`, `formLabel(n)`, `reachedLabel(n)`, `readyLabel(n)`,
//     `stageLabel(n, m?)`, `roundLabel(n, m?)`, `stepLabel(n)`, `unitStepLabel(u, n)`, `countLabel(n, m)`.
//   • `levelHint(course, level, lang, ear?)`: the grade hint text ("≈ ABRSM 4"; Ear "Covers the aural content of ABRSM 4",
//     hidden until A-EI-3), and `HINT_TIP` (the tooltip every hint carries, §2.4).
//   • `levelCatalogue(locale)`: the catalogue entries of the numbered term keys, generated from `LEVEL_TERMS` (G9.2).

import { gradeHint } from './progressModel';
import type { CourseId } from './courses';
import { countNoun, oneCount } from './plural';

export type Lang = 'he' | 'en';
export type TermLocale = 'en' | 'he' | 'es' | 'pt' | 'fr' | 'de' | 'it' | 'ja' | 'ko' | 'zh';

export interface Terms {
  level: string;
  stage: string;
  round: string;
  step: string;
  place: string;
  degree: string;
  grade: string;
  /** Native review needed before the locale ships (every non-en / he column, R4). */
  review?: true;
}

/** D8, binding for every offered locale. de and zh use the Latin "Level" (Stufe is the German scale degree; 级 the zh one). */
export const LEVEL_TERMS: Record<TermLocale, Terms> = {
  en: { level: 'Level', stage: 'Stage', round: 'Round', step: 'Step', place: 'Place', degree: 'degree', grade: 'Grade' },
  he: { level: 'רמה', stage: 'שלב', round: 'סיבוב', step: 'צעד', place: 'מקום', degree: 'דרגה', grade: 'Grade' },
  es: { level: 'Nivel', stage: 'Etapa', round: 'Ronda', step: 'Paso', place: 'Posición', degree: 'grado', grade: 'Grade', review: true },
  pt: { level: 'Nível', stage: 'Etapa', round: 'Rodada', step: 'Passo', place: 'Posição', degree: 'grau', grade: 'Grade', review: true },
  fr: { level: 'Niveau', stage: 'Palier', round: 'Manche', step: 'Étape', place: 'Place', degree: 'degré', grade: 'Grade', review: true },
  de: { level: 'Level', stage: 'Etappe', round: 'Runde', step: 'Schritt', place: 'Platz', degree: 'Stufe', grade: 'Grade', review: true },
  it: { level: 'Livello', stage: 'Tappa', round: 'Round', step: 'Passo', place: 'Posizione', degree: 'grado', grade: 'Grade', review: true },
  ja: { level: 'レベル', stage: 'ステージ', round: 'ラウンド', step: 'ステップ', place: '順位', degree: '度', grade: 'Grade', review: true },
  ko: { level: '레벨', stage: '스테이지', round: '라운드', step: '스텝', place: '순위', degree: '도', grade: 'Grade', review: true },
  zh: { level: 'Level', stage: '阶段', round: '回合', step: '步骤', place: '名次', degree: '级', grade: 'Grade', review: true },
};

/** §2.5: every progress phrase, each exactly once; en and he use the term table's words (G9 checks it). Plain literals,
 *  so the i18n extractor sees each as one pattern ("Level {n}") for the screen-side catalogues. */
export const LEVEL_WORDS = {
  level: { en: 'Level {n}', he: 'רמה {n}' },
  first: { en: 'First steps', he: 'צעדים ראשונים' },
  placed: { en: 'Placed: Level {n}', he: 'שיבוץ: רמה {n}' },
  placedFirst: { en: 'Placed: First steps', he: 'שיבוץ: צעדים ראשונים' },
  notPlaced: { en: 'Not placed yet', he: 'עוד לא שובץ' },
  form: { en: 'Current form: Level {n}', he: 'הכושר הנוכחי: רמה {n}' },
  /** A level test came out lower than what Progress goes on showing (levelTestWrite.ts keptLevels): every test's result says it. */
  keptBefore: { en: 'What you reached before stays: Level\u00a0{n}.', he: 'מה שהושג קודם נשאר: רמה\u00a0{n}.' },
  reached: { en: 'You reached Level {n}', he: 'עליתם לרמה {n}' },
  ready: { en: 'Level {n} ready', he: 'רמה {n} מוכנה' },
  courseLevel: { en: 'course level', he: 'רמת הקורס' },
  yourLevel: { en: 'your level', he: 'הרמה שלכם' },
  atYourLevel: { en: 'at your level', he: 'ברמה שלכם' },
  findLevel: { en: 'Find my level', he: 'בדיקת רמה' },
  levelTest: { en: 'Level test', he: 'מבחן רמה' },
  levelsOnly: { en: 'Levels only', he: 'רמות בלבד' },
  levelsActivity: { en: 'Levels and activity', he: 'רמות ופעילות' },
  stage: { en: 'Stage {n}', he: 'שלב {n}' },
  stageOf: { en: 'Stage {n} of {m}', he: 'שלב {n} מתוך {m}' },
  stagesCount: { en: '{n} stages', he: '{n} שלבים' },
  stagesOf: { en: '{a} of {b} stages', he: '{a} מתוך {b} שלבים' },
  stagesClosed: { en: '{n} stages closed', he: '{n} שלבים נסגרו' },
  stagesInProgress: { en: '{a} of {b} stages in progress', he: '{a} מתוך {b} שלבים בעבודה' },
  stagesNotStarted: { en: '{n} stages · not started yet', he: '{n} שלבים · עוד לא התחלתם' },
  notStarted: { en: 'Not started yet', he: 'עוד לא התחלתם' },
  noStages: { en: 'No stages in this course yet', he: 'עוד אין שלבים בקורס הזה' },
  stages: { en: 'Stages {a}–{b}', he: 'שלבים {a}–{b}' },
  round: { en: 'Round {n}', he: 'סיבוב {n}' },
  roundOf: { en: 'Round {n} of {m}', he: 'סיבוב {n} מתוך {m}' },
  roundUp: { en: 'Round up!', he: 'עליתם סיבוב!' },
  step: { en: 'Step {n}', he: 'צעד {n}' },
  allAreas: { en: 'Every area at Level {n}', he: 'כל התחומים ברמה {n}' },
  levelsFamily: { en: 'Levels', he: 'רמות' },
  count: { en: '{n} of {m}', he: '{n} מתוך {m}' },
  unitStep: { en: 'Unit {u} · step {n}', he: 'יחידה {u} · צעד {n}' },
  notCounted: { en: 'Does not change your level', he: 'לא משפיע על הרמה' },
  levelIn: { en: 'Level in {course}', he: 'הרמה ב{course}' },
  courseLater: { en: 'Your course level appears after your first exercises', he: 'רמת הקורס תופיע אחרי התרגילים הראשונים' },
  // ---- §2.3 / §6.1 the course card
  courseKicker: { en: '{course} · course level', he: '{course} · רמת הקורס' },
  courseBar: { en: 'To Level {next}: {have} of the {need} areas needed are there', he: 'לרמה {next}: ‏{have} מתוך {need} התחומים הדרושים כבר שם' },
  courseAreas: { en: '{n} of {m} areas', he: '{n} מתוך {m} תחומים' },
  courseNow: { en: '{course} course level is now Level {n}', he: 'רמת קורס ה{course} עכשיו רמה {n}' },
  courseFirst: { en: '{course} course · First steps', he: 'קורס {course} · צעדים ראשונים' },
  // ---- §6.2 rows
  nextLevelEx: { en: 'Next: Level {n} · {k} exercises', he: 'הבא: רמה {n} · {k} תרגילים' },
  nextLevelEx1: { en: 'Next: Level {n} · 1 exercise', he: 'הבא: רמה {n} · תרגיל אחד' },
  exOf: { en: '{n} of {m} exercises', he: '{n} מתוך {m} תרגילים' },
  placedPlay: { en: 'Placed: Level {n} · confirmed as you play', he: 'שיבוץ: רמה {n} · מתאשר תוך כדי נגינה' },
  placedEar: { en: 'Placed: Level {n} · a short check confirms it', he: 'שיבוץ: רמה {n} · בדיקה קצרה תאשר' },
  placedOnly: { en: 'Placed: Level {n} · a check needs new exercises', he: 'שיבוץ: רמה {n} · לבדיקה צריך תרגילים חדשים' },
  provisional: { en: 'Provisional', he: 'זמני' },
  materialTop: { en: 'Top of the current material (Level {n})', he: 'הגעתם לראש החומר הקיים (רמה {n})' },
  opensLater: { en: 'Starts at Level {n} · opens later', he: 'מתחיל ברמה {n} · נפתח בהמשך' },
  // SPEC-ETUDES owner round 2: Repertoire · Études holds the Repertoire level once every level holds its études; until then
  // its progress shows, never "0"
  // (the numbers are etudes.ts's: ETUDE_CHOICE_MIN a level must hold, ETUDE_OPEN_TOP the levels that do — not "études exist only to Level n": the Repertoire lists the études of every level)
  etudesAdding: { en: 'Counts once every level holds {k} études to choose from (Levels 0–{n} do)', he: 'ייספר כשבכל רמה יהיו {k} אטיודים לבחירה (רמות 0–{n} כבר כך)' },
  etudesAdding0: { en: 'Counts once every level holds {k} études to choose from', he: 'ייספר כשבכל רמה יהיו {k} אטיודים לבחירה' },
  bandReady: { en: 'Level {n} ready · one take with the band confirms it', he: 'רמה {n} מוכנה · נגינה אחת עם הלהקה מאשרת' },
  // SPEC-AREA-MEASURE §2.4: a ready tier waits for its short promotion round; after a failed one, no count, no "failed"
  // SKILLS-FIX §1.4: one protocol (a light warm-up before each known item), about 3 minutes
  roundReady: { en: 'Level {n} ready · a 3-minute check confirms it', he: 'רמה {n} מוכנה · בדיקה של 3 דקות מאשרת אותה' },
  // owner rule "never a bare not-yet": a row waiting for a retry says when the check comes back (the failed round's own
  // end screen says what it measured, engine/roundMiss.ts); `roundBackLabel` picks the one of the three
  roundBack: { en: 'Level {n} check comes back after {k} practice sessions', he: 'בדיקת רמה {n} חוזרת אחרי {k} סשני תרגול' },
  roundBack1: { en: 'Level {n} check comes back after 1 practice session', he: 'בדיקת רמה {n} חוזרת אחרי סשן תרגול אחד' },
  roundBackMore: { en: 'Level {n} check comes back after more practice', he: 'בדיקת רמה {n} חוזרת אחרי עוד תרגול' },
  // ---- SKILLS-FIX §1.9 the round in every module (K7): the brief, its takes, the end row, Check now. The area name is
  //      never inside these strings: it renders beside them through AxisName (English in every locale, SM D10).
  roundBrief: { en: 'Level {n} check', he: 'בדיקת רמה {n}' },
  roundBriefCold: { en: '3 exercises at random, each after a light warm-up · about 3 min', he: '3 תרגילים בהגרלה, כל אחד אחרי חימום קל · כ־3 דק׳' },
  // §1.5 rule 4 (default 2026-12-20): the learner's pick is played first and does not count
  roundBriefPick: { en: 'Your pick first, not counted · then 3 exercises at random · about 4 min', he: 'הבחירה שלך קודם, לא נספרת · אחר כך 3 תרגילים בהגרלה · כ־4 דק׳' },
  // owner 2026-12-20: a retry tests only the items that missed; the rest stay passed
  // owner 2026-12-21 (default'): a clean take is kept only once played clean in practice, so the retry tests what is not
  // confirmed yet ({m}: its minutes, one per item)
  roundBriefRetry: { en: 'Only what is not confirmed yet, each after a light warm-up · about {m} min', he: 'רק מה שעוד לא אושר, כל אחד אחרי חימום קל · כ־{m} דק׳' },
  // owner 2026-12-21 (the growing wait, never a bare not-yet): a retry's brief says when the next try would come
  roundNextTry: { en: 'Next try, if needed: after {k} practice sessions', he: 'ניסיון נוסף, אם יידרש: אחרי {k} סשני תרגול' },
  // owner 2026-12-20: a round folded into the session as its first cold takes (no separate screen): the take's one line
  roundFolded: { en: 'These first takes are your Level {n} check', he: 'הנגינות הראשונות האלה הן בדיקת רמה {n}' },
  // owner 2026-12-20: after a failed round, the Skill map names what the retry tests (each item its own isolate)
  roundRetryOnly: { en: 'The check tests only:', he: 'הבדיקה בודקת רק:' },
  roundRetryKept: { en: 'The rest stay passed once you have played them clean in practice.', he: 'השאר נשארים עוברים אחרי שניגנתם אותם נקי בתרגול.' },
  roundBriefRead: { en: '4 new excerpts · about 3 min', he: '4 קטעים חדשים · כ־3 דק׳' },
  roundBriefEar: { en: '4 new phrases by ear · about 3 min', he: '4 משפטים חדשים מהשמיעה · כ־3 דק׳' },
  roundBriefBlock: { en: '3 short solos on new keys · about 3 min', he: '3 סולואים קצרים בסולמות חדשים · כ־3 דק׳' },
  roundBriefVoice: { en: '3 sung items, each after a light warm-up · about 3 min', he: '3 פריטי שירה, כל אחד אחרי חימום קל · כ־3 דק׳' },
  roundOtherKeys: { en: 'First a 3-minute check in other keys, then {key}', he: 'קודם בדיקה של 3 דקות בסולמות אחרים, ואז {key}' },
  roundCounts: { en: 'This counts toward your Level {n} check', he: 'זה נספר לבדיקת רמה {n}' },
  roundStart: { en: 'Start', he: 'התחלה' },
  roundLater: { en: 'Later', he: 'אחר כך' },
  roundMin: { en: '{m} min', he: '{m} דק׳' },
  // owner 2026-12-20: too few items not played in the last 2 hours → the round opens the next session (its first takes)
  roundNextSession: { en: 'Too few exercises rested for 2 hours: the check opens your next session', he: 'אין מספיק תרגילים שנחו שעתיים: הבדיקה תפתח את התרגול הבא' },
  // owner 2026-12-20: the placed (hollow) level marks' legend (the level test placed it, practice opens it)
  placedBy: { en: 'Level {n}, placed by the test', he: 'רמה {n}, נקבעה במבחן' },
  placedByFirst: { en: 'First steps, placed by the test', he: 'צעדים ראשונים, נקבע במבחן' },
  placedLegend: { en: 'Placed by the test · opens by practice', he: 'נקבע במבחן · נפתח בתרגול' },
  roundWarm: { en: 'Light warm-up', he: 'חימום קל' },
  roundTake: { en: 'Check {n} of {m}', he: 'בדיקה {n} מתוך {m}' },
  roundLeadIn: { en: 'Lead-in · not counted', he: 'פתיחה · לא נספר' },
  roundWarmDone: { en: 'Warm-up done. Now the take that counts.', he: 'החימום נגמר. עכשיו הנגינה שנספרת.' },
  roundClean: { en: 'Clean.', he: 'נקי.' },
  roundPassed: { en: 'Level {n} confirmed', he: 'רמה {n} אושרה' },
  roundStopped: { en: 'Check stopped · it comes back', he: 'הבדיקה נעצרה · היא תחזור' },
  roundContinue: { en: 'Continue', he: 'להמשיך' },
  roundCheckNow: { en: 'Check now', he: 'לבדוק עכשיו' },
  scaleTop: { en: 'Level {n} · the top of the scale', he: 'רמה {n} · ראש הסולם' },
  earReady: { en: 'Level {n} ready · a short check is next', he: 'רמה {n} מוכנה · בדיקה קצרה בהמשך' },
  noLevel: { en: 'No level yet', he: 'עוד אין רמה' },
  // ---- SPEC-PRACTICE-BY-SUBAREA §4.5 (B7a): what is left for the next level, by sub-area and key
  gapsHead: { en: 'Level {n}:', he: 'רמה {n}:' },
  gapsAt: { en: '(Level {n})', he: '(רמה {n})' },
  keysLeftHead: { en: 'Level {n} ready:', he: 'לרמה {n}:' },
  keysDoneHead: { en: 'Already done for Level {n}:', he: 'כבר עשיתם לרמה {n}:' },
  areasEmpty: { en: 'After your first exercise, each area shows its level and the way to the next one here.', he: 'אחרי התרגיל הראשון יופיעו כאן הרמה והדרך לרמה הבאה בכל תחום.' },
  // ---- SPEC-DESIGN-PASS §5.4 / §5.8 (2026-12-08): the level hero, the area rows, the radar
  levelWord: { en: 'Level', he: 'רמה' },
  levelFromTo: { en: 'Level {a} → {b}', he: 'רמה {a} ← {b}' },
  heroLater: { en: 'Your level shows after 3 passed exercises in an area', he: 'הרמה תופיע אחרי 3 תרגילים שעברו בתחום' },
  readyIn: { en: 'Level {n} ready in', he: 'מוכנים לרמה {n} ב־' },
  toNext: { en: '{have} of {need} exercises to Level {n}', he: '{have} מתוך {need} תרגילים לרמה {n}' },
  toNextK: { en: '{k} exercises to Level {n}', he: '{k} תרגילים לרמה {n}' },
  toNext1: { en: '1 exercise to Level {n}', he: 'תרגיל אחד לרמה {n}' },
  radarNote: { en: 'Dashed ring: the course level. Tap an area to open it.', he: 'קו מקווקו: רמת הקורס. לחיצה על תחום פותחת אותו.' },
  // ---- §6.5 the radar key
  radarKey:{ en: 'Course level {n} · Rim = Level {top}', he: 'רמת הקורס {n} · השפה = רמה {top}' },
  // ---- §6.6 the Path ladder
  sectionHead: { en: 'Level {n} · {k} units left', he: 'רמה {n} · עוד {k} יחידות' },
  sectionHeadOne: { en: 'Level {n} · 1 unit left', he: 'רמה {n} · עוד יחידה אחת' },
  sectionSealedEar: { en: 'Level {n} · all units sealed · a short check is next', he: 'רמה {n} · כל היחידות נחתמו · בדיקה קצרה בהמשך' },
  sectionSealedInst: { en: 'Level {n} · all units sealed · {k} exercises to Level {next}', he: 'רמה {n} · כל היחידות נחתמו · עוד {k} תרגילים לרמה {next}' },
  sectionSealed: { en: 'Level {n} · all units sealed', he: 'רמה {n} · כל היחידות נחתמו' },
  foldAbove: { en: 'Levels {a} to {b} · open on the way', he: 'רמות {a} עד {b} · נפתחות בדרך' },
  // ---- §6.9–§6.11 the moment and session end
  firstReached: { en: '{area} · First steps reached', he: '{area} · צעדים ראשונים' },
  alsoArea: { en: 'Also: {area} · Level {n}', he: 'וגם: {area} · רמה {n}' },
  nextLevel: { en: 'Next: Level {n}', he: 'הבא: רמה {n}' },
  levelUps: { en: '{n} level-ups this week', he: '{n} עליות רמה השבוע' },
  // ---- §6.15 onboarding
  startAt: { en: 'You start at Level {n} in {area}. Your level is confirmed as you play.', he: 'אתם מתחילים ברמה {n} ב־{area}. הרמה מתאשרת תוך כדי נגינה.' },
  startFirst: { en: 'You start at First steps.', he: 'אתם מתחילים בצעדים ראשונים.' },
  startingSet: { en: 'Your starting levels are set', he: 'רמות ההתחלה שלכם נקבעו' },
  techTestHint: { en: 'A short playing test (about 3 minutes) sets your starting level in each technique area.', he: 'בדיקת נגינה קצרה (כ־3 דקות) קובעת את רמת ההתחלה בכל תחום.' },
  practiceNotCounted: { en: 'Practice — not counted toward your level', he: 'תרגול — לא נספר לרמה' },
  hintedNotCounted: { en: 'A question you took a hint on does not count toward your level', he: 'שאלה שנעזרתם בה ברמז לא נספרת לרמה' },
  // ---- §6.22 the Today weekly card
  weekLevel: { en: '{area} · Level {n} this week', he: '{area} · רמה {n} השבוע' },
  toLevelEx: { en: '{area} · {k} exercises to Level {n}', he: '{area} · {k} תרגילים לרמה {n}' },
  toLevelEx1: { en: '{area} · 1 exercise to Level {n}', he: '{area} · תרגיל אחד לרמה {n}' },
  // ---- §6.18 / §6.21 moved up
  movedUp: { en: 'Moved up: {area} to Level {n}', he: 'עליתם: {area} לרמה {n}' },
  // ---- owner 2026-12-12 (docs/mock-level-progress.html): the level bar in context
  toLevel: { en: 'to Level {n}', he: 'לקראת רמה {n}' },
  piecesFor: { en: '{k} more pieces for Level {n}', he: 'עוד {k} יצירות לרמה {n}' },
  piecesFor1: { en: '1 more piece for Level {n}', he: 'עוד יצירה אחת לרמה {n}' },
  areasFor: { en: '{have} of {need} areas for Level {n}', he: '{have} מתוך {need} תחומים לרמה {n}' },
  areasNeed: { en: '{need} areas needed for Level {n}', he: 'צריך {need} תחומים לרמה {n}' },
  levelCheck: { en: 'Level {n} check', he: 'בדיקה לרמה {n}' },
  paceTo: { en: 'about {k} sessions to Level {n} in', he: 'בערך עוד {k} סשנים לרמה {n} ב־' },
  paceTo1: { en: 'about 1 session to Level {n} in', he: 'בערך עוד סשן אחד לרמה {n} ב־' },
  towardIn: { en: 'Toward Level {n} in', he: 'לקראת רמה {n} ב־' },
  pieceLevel: { en: 'one cell per Level {n} piece', he: 'משבצת לכל יצירה של רמה {n}' },
  // owner 2026-12-14: a sub-area not required yet (subAreas.ts aheadOf); the number sits in its own <bdi> (ui/AheadTag)
  fromLevel: { en: 'from Level {n}', he: 'מרמה {n}' },
  aheadLegend: { en: 'not required at your level yet; practice still counts', he: 'עוד לא נדרש ברמה שלך; התרגול נספר' },
  addPiece: { en: 'Add a Level {n} piece', he: 'להוסיף יצירה של רמה {n}' },
} as const satisfies Record<string, { en: string; he: string }>;

export type LevelWordKey = keyof typeof LEVEL_WORDS;

/** Owner rule "no discouraging zeros": Level 0 is "First steps" wherever a phrase names a level by its number ("toward
 *  Level 0" is "toward First steps", "לקראת רמה 0" is "לקראת צעדים ראשונים"). The Hebrew prefix letter (ל ב מ) stays on. */
const LEVEL_N = { en: /Level \{n\}/g, he: /([לבמ]?)רמה \{n\}/g } as const;
const FIRST_NAME = { en: 'First steps', he: '$1צעדים ראשונים' } as const;

/** Fill one phrase. Numbers go in as they are; the caller wraps the result in LevelName / LevelText. A phrase's level
 *  number 0 reads as "First steps" (never "Level 0"). */
export function lw(key: LevelWordKey, lang: Lang, vars: Record<string, string | number> = {}): string {
  let tpl: string = LEVEL_WORDS[key][lang];
  if (String(vars.n) === '0') tpl = tpl.replace(LEVEL_N[lang], FIRST_NAME[lang]);
  // a count of one reads in the singular ("תרגיל אחד" / "1 exercise"), whatever the template: engine/plural.ts
  return oneCount(Object.entries(vars).reduce<string>((s, [k, v]) => s.replaceAll(`{${k}}`, String(v)), tpl), lang === 'he' ? 'he' : 'en');
}

/** The retry line of a ready tier whose round failed: when the check comes back (never a bare "not this time"). */
export function roundBackOf(n: number, retryIn: number | null | undefined): { key: 'roundBack' | 'roundBack1' | 'roundBackMore'; vars: Record<string, number> } {
  return retryIn && retryIn > 1 ? { key: 'roundBack', vars: { n, k: retryIn } } : retryIn === 1 ? { key: 'roundBack1', vars: { n } } : { key: 'roundBackMore', vars: { n } };
}
export const roundBackLabel = (n: number, retryIn: number | null | undefined, lang: Lang): string => {
  const r = roundBackOf(n, retryIn);
  return lw(r.key, lang, r.vars);
};

/** "First steps" (0) or "Level n". */
export const levelLabel = (n: number, lang: Lang): string => (n <= 0 ? LEVEL_WORDS.first[lang] : lw('level', lang, { n }));
/** "Placed: Level n" / "Placed: First steps" (§6.16). */
export const keptBeforeLabel = (n: number, lang: Lang): string => lw('keptBefore', lang, { n });
export const placedLabel = (n: number, lang: Lang): string => (n <= 0 ? LEVEL_WORDS.placedFirst[lang] : lw('placed', lang, { n }));
/** "Level n, placed by the test" (owner 2026-12-22: the hollow mark on an area's bar; never a level reached). */
export const placedByLabel = (n: number, lang: Lang): string => (n <= 0 ? LEVEL_WORDS.placedByFirst[lang] : lw('placedBy', lang, { n }));
/** What the level test placed so far and what it has not reached: "6 areas placed, 4 still to test" (never a zero for what waits). */
export const partialLabel = (p: { placed: number; left: number }, lang: Lang): string =>
  lang === 'he'
    ? `${countNoun(p.placed, 'תחומים', 'he')} ${p.placed === 1 ? 'שובץ' : 'שובצו'}, ${p.left === 1 ? 'עוד אחד' : `עוד ${p.left}`} לבדיקה`
    : `${countNoun(p.placed, 'areas', 'en')} placed, ${p.left} still to test`;
export const formLabel = (n: number, lang: Lang): string => lw('form', lang, { n });
export const reachedLabel = (n: number, lang: Lang): string => lw('reached', lang, { n });
export const readyLabel = (n: number, lang: Lang): string => lw('ready', lang, { n });
export const stageLabel = (n: number, lang: Lang, m?: number): string => (m === undefined ? lw('stage', lang, { n }) : lw('stageOf', lang, { n, m }));
export const roundLabel = (n: number, lang: Lang, m?: number): string => (m === undefined ? lw('round', lang, { n }) : lw('roundOf', lang, { n, m }));
export const stepLabel = (n: number, lang: Lang): string => lw('step', lang, { n });
export const unitStepLabel = (u: number, n: number, lang: Lang): string => lw('unitStep', lang, { u, n });
export const countLabel = (n: number, m: number, lang: Lang): string => lw('count', lang, { n, m });

/** §2.4: every hint carries this tooltip. */
export const HINT_TIP = { en: 'A rough guide, not a grade or exam result', he: 'הערכה גסה, לא ציון ולא תוצאת מבחן' } as const;

/**
 * §2.4 the grade hint text, or null (Level 0, and Ear until its [S] basis and the reliability gate both hold, A-EI-3).
 * he writes the board's Latin "Grade" word inside the caller's <bdi>.
 */
export function levelHint(course: CourseId, level: number | null, lang: Lang, ear?: { syllabus: boolean; reliable: boolean }): string | null {
  const h = gradeHint(course, level, ear);
  if (!h) return null;
  if (h.covers) return lang === 'he' ? `מכסה את תוכן השמיעה של ABRSM ${h.grade}` : `Covers the aural content of ABRSM ${h.grade}`;
  return `≈ ${h.board} ${h.grade}`;
}

/** The Level word's plural per locale ("Levels" heading; de / zh keep the Latin word). */
const PLURAL: Partial<Record<TermLocale, string>> = { es: 'Niveles', pt: 'Níveis', fr: 'Niveaux', de: 'Level', it: 'Livelli', ja: 'レベル', ko: '레벨', zh: 'Level' };
const plural = (loc: TermLocale, w: string): string => PLURAL[loc] ?? w;

/** G9.2: the catalogue entries of the numbered term keys for a translated locale, generated from `LEVEL_TERMS`. */
export function levelCatalogue(loc: Exclude<TermLocale, 'en' | 'he'>): Record<string, string> {
  const t = LEVEL_TERMS[loc];
  return {
    [LEVEL_WORDS.level.en]: `${t.level} {n}`,
    [LEVEL_WORDS.stage.en]: `${t.stage} {n}`,
    [LEVEL_WORDS.round.en]: `${t.round} {n}`,
    [LEVEL_WORDS.step.en]: `${t.step} {n}`,
    [LEVEL_WORDS.levelsFamily.en]: plural(loc, t.level),
  };
}
