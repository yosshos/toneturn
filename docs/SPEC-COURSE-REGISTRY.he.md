# SPEC-COURSE-REGISTRY: רישום קורסים וכלים אחד, מצבים בתוך קורס (v1)
Doc status: canonical — draft 1, before independent review; not for build: one course and instrument registry (CourseDef, InstrumentProfile, CourseMode) replacing the local instrument unions, family-prefix checks and piano/Ear fallbacks; modes inside a course (ukulele in guitar, organ/Hammond in keys, upright in bass); room for monophonic courses through MonoProfile; classical as a first-class style; a zero-change migration proved by golden tests (2026-12-04)

טיוטה 1, 2026-12-04, **לפני סקירה בלתי תלויה**. נבדק מול `redesign-v2` ב־`3c753cec` (אחרי R3). **לא לבנייה** עד סבב נקי ([[spec-review-until-clean]]).

**הערה על שורת הסטטוס:** `tests/specsIndex.test.ts` מתיר רק canonical / partly superseded / superseded / historical. לכן, כמו ב־SPEC-SAX, הסטטוס הוא canonical והמילה "draft" נמצאת בתיאור. המסמך **לא** מחייב בנייה.

**קלט:**
- docs/RESEARCH-INSTRUMENT-EXPANSION.he.md (להלן **RIE**), בעיקר §1.1–1.2 ו־§2 (R1, ‏R3).
- docs/SPEC-SAX.he.md v3, §7 (`MonoProfile`) ו־§9.1 (רשימת הבדיקה של sax). נקרא בלבד, לא שונה.
- docs/SPEC-STYLE-FOCUS.md, ‏`src/engine/styles.ts`, ‏`src/engine/styleFocus.ts`.
- `tests/courseWiring.test.ts` (R3, ‏`3c753cec`): המלאי המדויק של מה שהמפרט הזה מחליף.
- כל מספר כאן נמדד בקוד ב־`3c753cec`. הפקודות בנספח ג.

**יחס למסמכים אחרים:**
- **SPEC-SAX** תלוי במסמך הזה (SAX O9, §9.1). בדיקת R3 שם היא **`tests/courseWiring.test.ts`** (`3c753cec`).
- **SPEC-STYLE-FOCUS** לא משתנה בבנייה של R1 עצמה. סעיף 7 כאן מציע שינויים לסגנון הקלאסי, ואלה נכנסים רק אחרי אישור הבעלים, כשינוי נפרד.
- **PM, ‏DA, ‏SM, ‏LT** לא משתנים. R1 הוא refactor: אותה התנהגות, מקום אחד.
- **הוראות הבעלים שחלות כאן:** [[no-two-layers]], [[no-active-users]] (אבל ids לא משתנים בכל זאת), [[everything-connects]], [[minimal-app-buttons]], [[mature-clean-ui]], [[exercise-fits-one-screen]], [[style-focus]] (אין נעילות), [[course-change-checklist]].

---

## 1. מטרות

1. **מקום אחד שבו קורס וכלי מוגדרים.** כל union מקומי, כל בדיקת קידומת וכל טבלה לפי קורס נגזרים ממנו, או נבדקים מולו.
2. **אין ברירת מחדל שקטה בתוך החיווט.** קורס או כלי שלא רשום **נכשל בקול** (`tsc` או assert). ברירת מחדל מותרת רק בגבול שבו נכנס מידע מבחוץ (אחסון ישן, קישור של מורה), והיא שמית ורשומה.
3. **מצבים בתוך קורס** (החלטת הבעלים): יוקללה בתוך גיטרה, עוגב/Hammond בתוך קלידים, קונטרבס בתוך בס. ה־UI מראה מיד שהקורס כולל אותם.
4. **מקום לקורסים מונופוניים חדשים** (סקסופון, ואחריו חצוצרה, חליל, כינור, קלרינט) דרך `MonoProfile` של SPEC-SAX §7. קורס חדש הוא בעיקר **נתונים**.
5. **הקלאסי כסגנון ממדרגה ראשונה**, באותו משקל כמו ג׳אז, פופ, וסול ופאנק (החלטת הבעלים).
6. **אפס שינוי התנהגות** למשתמשים הקיימים. ids לא משתנים. ההוכחה: מבחני זהב.

**לא בתחום:** R2 (שכבת המדידה המונופונית, SAX §7), ‏R4 (`DaSource` גנרי), ‏R5 (פרופיל תווים מלא), ‏R6 (פירוק `App.tsx` למודולי קורס), ‏R7 (מבחן רמה אחד). המפרט משאיר להם **שדות** ברישום, ולא יותר.

---

## 2. המצב היום (נמדד ב־`3c753cec`)

### 2.1 ה־unions המקומיים

**20 טיפוסים בעלי שם** של כלי או קורס, מלבד `CourseId` עצמו:

| # | טיפוס | file:line | ערכים |
|---|---|---|---|
| 1 | `KeyInstrument` | engine/analysis/keyMastery.ts:11 | piano, guitar, bass, voice |
| 2 | `LadderInst` | engine/drills/keyIndex.ts:363 | piano, guitar, bass |
| 3 | `LadderInst` (שוב) | engine/tuneLadder.ts:12 | piano, guitar, bass |
| 4 | `TierInst` | engine/drills/tierBounds.ts:8 | piano, guitar, bass |
| 5 | `TuneInst` | engine/tuneUp.ts:61 | guitar, bass |
| 6 | `NeckInstrument` | engine/fretboard.ts:5 | guitar, bass, violin, viola, cello |
| 7 | `HeadInstrument` | engine/heads.ts:62 | piano, guitar |
| 8 | `PlaybackInst` | engine/instGames.ts:89 | keys, guitar, bass |
| 9 | `LickInstrument` | engine/licks.ts:19 | piano, guitar, bass, voice |
| 10 | `SubInst` | engine/offer/subScan.ts:17 | piano, guitar, bass |
| 11 | `PieceInstrumentId` | engine/piece/instrument.ts:21 | piano, guitar |
| 12 | `RiffInstrument` | engine/riffEcho.ts:33 | bass, guitar, keys |
| 13 | `ChannelCourse` | engine/snapshot.ts:55 | keys, guitar, bass, drums |
| 14 | `TestCourse` | engine/testPlacement.ts:23 | keys, guitar, bass, drums, voice |
| 15 | `InstrumentId` | partner/counts.ts:14 | piano, guitar, bass, drums, voice |
| 16 | `ItemInput` | speech/inputSource.ts:18 | keys, guitar, sung, drums |
| 17 | `DrillInst` | ui/drillAreas.ts:12 | piano, guitar, bass, drums |
| 18 | `DrillCourse` (לא מיוצא) | ui/drillAreas.ts:13 | keys, guitar, bass, drums |
| 19 | `Inst` (לא מיוצא) | ui/DrillCreator.tsx:49 | piano, guitar, bass |
| 20 | `Inst` (לא מיוצא) | ui/SoloChorus.tsx:10 | piano, guitar, bass |

ועוד שני טיפוסים נגזרים: `HubInst = NonNullable<DrillSettings['instrument']>` (drills/offerLevel.ts:22) ו־`Instrument` (testPlacement.ts:22, אותו דבר).

**unions בתוך שורה** (שדות, פרמטרים, מפתחות `Record`). בסך הכול 91 מופעים של `'x' | 'y'` עם מזהה כלי ב־55 קבצים. אלה שהם באמת "כלי":
- **שדות:** drills/types.ts:387 (`DrillSpec.instrument`), :1300 (`CustomDrill.instrument`), :1326 (`DrillSettings.instrument`), :537, :610; ‏path.ts:74 (`ladder.instrument`); ‏lesson.ts:281, :454; ‏library/schema.ts:119; ‏offer/gate.ts:30; ‏ui/CaseShell.tsx:59; ‏storage/progress.ts:442 (`RecTake.instrument`, כולל טרנספוזיציות).
- **פרמטרים:** custom.ts:199, :976; ‏songDrills.ts:82, :120, :132; ‏gigDrills.ts:392; ‏ladderAreas.ts:106; ‏stages.ts:361, :402; ‏tierBounds.ts:37; ‏topLadder.ts:454; ‏encore/difficulty.ts:617, :631; ‏encore/phrase.ts:668, :682; ‏library/validate.ts:30; ‏progEar.ts:98; ‏ui/ChordBuilder.tsx:52, :56, :81, :177; ‏ui/CourseStart.tsx:262, :265; ‏ui/Drills.tsx:1055; ‏ui/PracticeKeys.tsx:541; ‏ui/encore/Encore.tsx:1544; ‏repLibrary.ts:382; ‏bandTimeline.ts:175; ‏harrisLineDrills.ts:880.
- **מפתחות `Record`:** generate.ts:6029 (`EXAM_NPS_INST`), ‏tierBounds.ts:11 (`BOUNDS`), ‏topLadder.ts:465 (`LATER_MINS`), ‏offer/ownerEdges.ts:19, :31, :43, ‏encore/phrase.ts:669 (`MAX_FRET`), ‏ui/CourseStart.tsx:237 (`SETUP_TX`), ‏ui/StyleTaster.tsx:43.
- **רשימות `instruments`** בקטלוג: drills/guitar.ts:55, :2908; ‏guitarProbes.ts:16.
- **לא "כלי"** (נשארים): `CourseDef.glyph`, ‏quests.ts:15 `glyph`, ‏diagnose/cases.ts:23 `area`, ‏partner/types.ts:63 `area`, ‏mixer.ts `ChannelId`, ‏fx.ts `FxPart` (ערוצי להקה, לא קורסים).

**הבעיה:** כלי חדש צריך להיכנס ידנית ל־20 טיפוסים ולעשרות שדות. `LadderInst` כבר מוגדר פעמיים.

### 2.2 55 בדיקות הקידומת

`startsWith('g-' | 'b-' | 'd-' | 'v-')` ב־28 קבצים. המלאי המלא, עם הפונקציה שמכילה כל אחת, נמצא ב־`PREFIX_SITES` ב־`tests/courseWiring.test.ts`. לפי קובץ:

| קובץ | # | פונקציה |
|---|---|---|
| engine/analysis/groove.ts | 1 | `feedsGroove` |
| engine/analysis/keyMastery.ts | 4 | `NO_KEYS`, ‏`instrumentOf` |
| engine/badgeCatalog.ts | 1 | `examLevels` |
| engine/badgeCtx.ts | 5 | `itemCourse` (4), ‏`parseItem` |
| engine/channelPlan.ts | 1 | `fadeable` |
| engine/courseStart.ts | 3 | `DRILL_PREFIX` |
| engine/drills/bandTimeline.ts | 1 | `unisonLine` |
| engine/drills/custom.ts | 3 | `customFromDrill` |
| engine/drills/drums.ts | 2 | `isDrumFamily`, ‏`placeDrums` |
| engine/drills/events.ts | 5 | `isGuitarDrill` (2), ‏`isBassTechDrill`, ‏`isDrumDrill`, ‏`secondTag` |
| engine/drills/generate.ts | 3 | `generateRaw` |
| engine/drills/guitar.ts | 3 | `isBassFamily`, ‏`guitarItemId`, ‏`generateGuitar` |
| engine/drills/guitarAnalyze.ts | 1 | `isBassDrill` |
| engine/drills/guitarMeter.ts | 1 | `generateGuitarMeter` |
| engine/drills/notMeasured.ts | 1 | `isBass` |
| engine/drills/offerLevel.ts | 3 | `instOfFamily` |
| engine/drills/plan.ts | 1 | `withBassTuning` |
| engine/drills/roadmap.ts | 1 | `keyOf` |
| engine/drills/standardRef.ts | 1 | `resolve` (ענף תוכן, לא מסווג קורס) |
| engine/drills/switchLines.ts | 2 | `instOf` |
| engine/drills/tierBounds.ts | 2 | `drillInst` |
| engine/drills/touch.ts | 2 | `pianoTouch` |
| engine/fingering/drums.ts | 1 | `isMixedSticking` |
| engine/pathMastery.ts | 2 | `strengthenGate` |
| engine/snapshot.ts | 3 | `courseOfFamily` |
| engine/verifiedContent.ts | 1 | `itemIdVerified` |
| ui/DrillTake.tsx | 1 | `isBassDrill` |

**ממצאים:**
- **שלוש הגדרות שונות של "זה בס"** (`isBassTechDrill`, ‏`isBassDrill` פעמיים, ‏`isBass`, ‏`isBassFamily`), וכולן מטפלות ב־`'g-bass'` כחריג ידני.
- **`isGuitarDrill` פירושו "שריגים"** (true גם לבס, events.ts:9). השם מטעה.
- **11 מסווגים נופלים לפסנתר** כשהקידומת לא מוכרת. R3 מראה את זה על קורס מזויף `'sax'`: ‏`courseOfFamily`, ‏`itemCourse` → `'keys'`; ‏`instrumentOf`, ‏`instOfFamily`, ‏`drillInst` → `'piano'`; ‏`drillEvents` → `instrument/piano-tech`; ‏`pianoTouch` → true; ‏`generate` → מחולל הפסנתר; ‏`customFromDrill` → `'piano'`; ‏`notMeasuredLine` → שורת הפסנתר; ‏`courseHasProgress('keys')` סופר משפחת `s-` כהתקדמות בפסנתר.
- **פער קיים (לא R1):** `courseOfFamily('v-…')` מחזיר `'keys'` (snapshot.ts:178, ‏`areaOf`). R3 מתעד אותו כ"ידוע". R1 **שומר** את ההתנהגות (סעיף 8.3), ותיקון הוא שאלה לבעלים (ש9).

### 2.3 8 חיפושי טבלה עם ברירת מחדל, ועוד צורות של אותו דבר

ה־grep של RIE (`]\s*?? 'piano'|'keys'|'ear'` ו־`?? COURSES[0]`) מוצא 8:

| file:line | פונקציה | נופל ל־ | הערה |
|---|---|---|---|
| engine/courses.ts:51 | `courseOf` | `COURSES[0]` = Ear | |
| engine/encore/assign.ts:156 | `decodePhraseRef` | `'piano'` | גבול: קישור של מורה |
| engine/encore/assign.ts:383 | `submissionKey` | `'piano'` | גבול: מדדים מהשרת |
| ui/dailyPlan.ts:136 | `daLearner` | `'piano'` | `CHAIN_INSTS` |
| ui/dailyPlan.ts:235 | `cellAxis` | `'piano'` | `CHAIN_INSTS` |
| ui/drillAreas.ts:25 | `drillCourseOf` | `'keys'` | |
| content/openers.ts:108 | `themeGlyph` | `'ear'` | **לא לפי קורס** (נושא יחידה של Ear) |
| ui/Path.tsx:314 | `iconOf` | `'ear'` | **לא לפי קורס** (תחום של צעד) |

**צורות נוספות שה־grep לא רואה** (אותה סכנה):
- **ערכי ברירת מחדל בפרמטרים:** `= 'piano'` ב־**45** פרמטרים ב־16 קבצים (למשל `families(instrument = 'piano')`, plan.ts:22; ‏`benchNps(tier, inst = 'piano')`, stages.ts:95; ‏encore/phrase.ts: 15 מקומות; encore/difficulty.ts: 5).
- **שרשרות טרנרים** (`inst === 'guitar' ? … : inst === 'bass' ? … : <פסנתר>`): **45** שורות ב־33 קבצים. למשל `earRungs` (keyIndex.ts:466, נופל ל־`'k-phrase'`, נמצא ב־SAX סבב 2), ‏gameTiers.ts (5), ‏App.tsx (5).
- **מעבר ישיר לכלל אחר:** `sungRule(course)` (sungRule.ts:39): כל קורס שאינו voice מקבל את כלל ה־Ear.
- **`?? 'piano'` / `?? 'keys'` / `?? 'ear'`** בכלל (RIE: ‏90 / ‏13 / ‏83). רובם ברירת מחדל לשדה אופציונלי או לקורס פעיל, ולא נדלקים היום. לפי קובץ: ‏`?? 'piano'`: ‏Drills.tsx 20, ‏App.tsx 7, ‏todayTech.ts 5, ‏encore/assign.ts 5, ועוד 27 קבצים; ‏`?? 'ear'`: ‏App.tsx 50 שורות, ‏Path.tsx 7, ועוד 16 קבצים.

### 2.4 `App.tsx`: ‏212 אזכורים

ב־`ui/App.tsx` (6,244 שורות) יש **212** מופעים של מזהה כלי או קורס במירכאות (בלי `'ear'`; עם `'ear'`: ‏287). מיון לפי ההקשר:

| סוג | # | דוגמה |
|---|---|---|
| השוואה על הקורס הפעיל או הנבחר | **94** | `s.activeCourse === 'voice'` (40), ‏`course.id ===` (15), ‏`c ===` (13), ‏`cid` (9), ‏`wCourse` (9), ‏`settings(?).activeCourse` (8) |
| השוואה על כלי | 6 | `inst ===`, ‏`settings.instrument ===` |
| השוואה על סוג פריט או מצב (`'vocal'` כסוג בלוק, ‏`s.mode`, ‏`route`) | 35 | `b.target.kind === 'vocal'` |
| ערך או ארגומנט | 62 | `openCourse('bass')`, ‏`instrument: 'guitar'` |
| ברירת מחדל `??` | 14 | `?? 'piano'` (7), ‏`?? 'keys'` (7) |
| `includes` | 1 | |

**מה R1 מחליף:** ‏94 + 6 + 14 = **114**, וחלק מה־62 שהם חיפוש בטבלה. ‏35 ההשוואות על סוג פריט (`'vocal'`) **נשארות**: הן סוגי פריטים, לא קורסים. זרימות מורכבות (מסכים שלמים לפי קורס) עוברות ל־R6.

### 2.5 טבלאות לפי קורס

- **`Record<CourseId, …>` מלאות:** ‏69 ב־23 קבצים. `tsc` מוצא אותן כשמוסיפים קורס. זה טוב, ונשאר.
- **`Partial<Record<CourseId, …>>` ברמת המודול: 19.** ‏`tsc` **לא** מוצא אותן: content/openers.ts (`JAZZ_LEG`, ‏`COURSE_UNIT`, ‏`TOP_UNIT_FAMILIES`), ‏badgeCatalog.ts (`LICK_INST`), ‏courses.ts (`THEORY_SHARED_LESSONS`), ‏courseSections.ts (`COURSE_SECTIONS`), ‏courseSocial.ts (`COURSE_SUB`, ‏`COURSE_SETS`), ‏courseStart.ts (`DRILL_PREFIX`, ‏`JAZZ_WELL`), ‏daHome.ts (`FAMILY_HOME`), ‏pathBonus.ts (`PLAYS`), ‏workout2.ts (`JAZZ_WORKOUT_GAMES`), ‏ui/Arcade.tsx (`COURSE_BLURB`, ‏`INSTRUMENT_TILE`, ‏`COURSE_TILE_CATS`), ‏ui/courseRows.ts (`JAZZ_ROWS`), ‏ui/recKeep.ts (`INST_OF_COURSE`), ‏ui/StyleTaster.tsx (`INST`).
- **טבלאות `Record<string, …>` לפי קורס: 3** (`INSTR`, courses.ts:85; ‏`CHAIN_INSTS`, dailyPlan.ts:127; ‏`WARM_ROTATION`, dailyPlan.ts:245).
- **5 טבלאות שורה** ב־badgeCatalog.ts (535, 539, 634, 661, 668): `({ keys: 733, … } as Partial<Record<CourseId, number>>)[co]!`. קורס חסר נותן `NaN`.
- **החלטות קורס פזורות:** `DA_COURSES` (dailyAllocation.ts:14), ‏`courseTopTier` (tiers.ts:33, טרנר), ‏`instrumentOfCourse` (testPlacement.ts:24, טרנר), ‏`INSTR`, ‏`STYLE_COURSES` (styles.ts:29), ‏`MIC_BLIND_FAMILIES`.

### 2.6 מה R3 בודק היום

`tests/courseWiring.test.ts` (‏`3c753cec`):
- **55 בדיקות הקידומת:** ‏44 נבדקות בזמן ריצה (כל probe על drill רץ פעמיים: עם `spec.instrument` ובלעדיו, כך שהקידומת לבדה מכריעה; בדיקת מוטציה: הסרת `startsWith('b-')` מ־DrillTake.tsx מפילה את הבדיקה), 10 צריכות את R1 (פונקציות פנימיות: `examLevels`, ‏`isBassFamily`, ‏`guitarItemId`, ‏`generateGuitarMeter`, ‏`keyOf`, ‏`switchLines.instOf` ×2, ‏`strengthenGate` ×2, ‏`itemIdVerified`), ואחת אינה מסווג קורס (`standardRef.resolve`).
- **8 החיפושים:** 4 בזמן ריצה, 2 בסריקת קוד (`CHAIN_INSTS`), ו־2 אינם לפי קורס.
- 12 טבלאות מלאות, 22 טבלאות חלקיות או לפי מחרוזת, 5 טבלאות תגים, ו־18 unions (שורת החלטה לכל קורס, נבדקת בזמן הקומפילציה).
- **Ratchets:** כל בדיקת קידומת, חיפוש או טבלה חלקית חדשה נכשלת עד שהיא נרשמת.

אחרי R1, ה־10 שצריכות את R1 נעלמות (כולן עוברות דרך הרישום), ו־R3 עצמו מתקצר (סעיף 9, שלב 12).

---

## 3. החלטות

### 3.1 החלטות הבעלים

| # | החלטה | תאריך |
|---|---|---|
| B1 | R3 ואחריו R1, לפני כל קורס חדש | 2026-12-04 |
| B2 | יוקללה = מצב בתוך גיטרה; עוגב/Hammond = מצב בתוך קלידים; קונטרבס = מצב בתוך בס | 2026-12-04 |
| B3 | ה־UI מראה בבירור שקורס כולל את המצבים שלו: על האייקון או האריח של הקורס, ובמסך הראשון של הקורס | 2026-12-04 |
| B4 | קורסים מונופוניים חדשים: סקסופון ראשון, אחריו חצוצרה, חליל, כינור, קלרינט | 2026-12-04 |
| B5 | הקלאסי סגנון ממדרגה ראשונה, באותו משקל כמו ג׳אז, פופ, וסול ופאנק | 2026-12-04 |
| B6 | אפס שינוי התנהגות למשתמשים קיימים; ids לא משתנים | 2026-12-04 |

### 3.2 החלטות טכניות של המסמך (כל אחת פתוחה לסוקר)

| # | החלטה | למה |
|---|---|---|
| D1 | **שלושה מושגים:** קורס (`CourseDef`, מה שהלומד בוחר), כלי (`InstrumentProfile`, מה שנמדד ונשמע), מצב (`CourseMode`, כלי בתוך קורס) | קונטרבס הוא כלי אחר (כיוון, צליל, arco), אבל לא קורס אחר. בלי מושג "מצב" צריך לבחור בין שני דברים שגויים |
| D2 | **`CourseId` נגזר מהרישום** (`typeof COURSE_DEFS[number]['id']`), באותם ערכים בדיוק | `tsc` ממשיך למצוא כל `Record<CourseId>` |
| D3 | **הערך השמור לא משתנה.** לכל כלי יש `storedAs`: הערך שנכתב היום ב־`DrillSpec.instrument`, ב־item ids ובאחסון (`'piano'`, ‏`'guitar'`, ‏`'bass'`, ‏`'drums'`). לקונטרבס `storedAs: 'bass'` וכיוון `'upright'`, כמו היום | ids לא משתנים (B6) |
| D4 | **בעלות על משפחה במקום אחד:** `familyOwner(fam): { course, instrument } \| null` מטבלת קידומות אחת, עם חריגים שמיים (`'g-bass'` → bass; משפחות פסנתר בלי קידומת, כמו `scales`) | מחליף את 55 הבדיקות. אין שלוש הגדרות של "בס" |
| D5 | **ברירת מחדל מותרת רק בגבול**, ורק שמית: `BOUNDARY_DEFAULTS` (למשל `phraseInstFromWire`, ‏`normCourse`). בתוך החיווט: `mustCourse(c)` / ‏`mustInstrument(i)` זורקים בפיתוח ובבדיקות | קישור ישן של מורה עם `"i":"x"` ממשיך להיפתח כפסנתר, כמו היום. קורס חדש שנשכח בטבלה נכשל בבדיקה |
| D6 | **טבלאות חלקיות הופכות למלאות עם `null` מפורש:** `Record<CourseId, X \| null>` | `tsc` מוצא אותן. "לא חל" כתוב בקוד, לא חסר. **כל צרכן נבדק** (`Object.keys`, ‏`in`), כי `null` אינו `undefined` (סעיף 8.4) |
| D7 | **unions מקומיים הופכים לכינויים נגזרים** (`InstrumentWith<'speed'>` וכו'), **שווים בדיוק** לטיפוס של היום. בדיקת שוויון טיפוסים לכל אחד | אפס שינוי, ואין עוד union ידני |
| D8 | **מצב ברירת המחדל של כל קורס = ההתנהגות של היום.** בלי בחירת מצב, הכול כמו היום, כולל משפחות `b-up-*` שכבר בקטלוג הבס | B6 |
| D9 | **`MonoProfile` הוא `InstrumentProfile.input.mono`** (SAX §9.1). הרישום לא מגדיר מחדש את הממשק; הוא מייבא אותו מ־`engine/mono/profile.ts` של SAX | שכבה אחת ([[no-two-layers]]) |
| D10 | **סגנונות עוברים לרישום** (`CourseDef.styles`), במקום `STYLE_COURSES`. אותם ערכים | הקלאסי מוגדר לכל קורס במפורש: מוצע, או "לא חל" עם סיבה |
| D11 | **R1 לא מתקן פערים.** פער שהתגלה (כמו `courseOfFamily('v-…')`) נשמר בשם (`KNOWN_GAPS`), ומתוקן אחרי R1 בשינוי נפרד באישור | הזהב חייב להישאר זהה; תיקון ותזוזה באותו commit מסתירים זה את זה |

---

## 4. המודל

### 4.1 הממשקים

```ts
// src/engine/registry/types.ts (new) — types only
import type { MonoProfile } from '../mono/profile';       // SPEC-SAX §7.1; until it exists: `unknown`
import type { PieceInstrument } from '../piece/instrument';
import type { AxisDef } from '../axes';
import type { DomainId } from '../rating';
import type { SkillId } from '../lesson';
import type { StyleId } from '../styles';
import type { Goal } from '../path';

type T2 = { he: string; en: string };
type Na = { na: string };                                  // an explicit "does not apply", never a default

export type InstrumentFamily = 'keyboard' | 'fretted' | 'mono' | 'kit' | 'voice';

export interface InstrumentProfile {
  id: InstrumentId;                    // 'piano' | 'organ' | 'guitar' | 'ukulele' | 'bass' | 'upright' | 'drums' | 'voice' (+ 'sax-alto' | 'sax-tenor' …)
  family: InstrumentFamily;
  /** The value written in DrillSpec.instrument, item ids and storage TODAY (D3). Never changes. null = no Drill items. */
  storedAs: 'piano' | 'guitar' | 'bass' | 'drums' | null;
  /** Family-id prefixes this instrument owns (D4). Piano also owns the unprefixed legacy families (FAMILY_EXCEPTIONS). */
  familyPrefixes: string[];
  /** Tuning ids (fretboard.ts) that are this instrument: 'upright' → upright; 'ukulele' → ukulele. */
  tunings?: string[];
  input: { midi: boolean; mic: 'poly' | 'mono' | 'onsets' | null; mono?: MonoProfile };
  /** R5 fills this; R1 only moves today's values here. */
  notation: { clefs: ('treble' | 'bass' | 'alto' | 'tenor')[]; transpose: number; fifths: number; octaveClef: boolean; tab: boolean };
  /** Was BENCH_BY / SPEED_BY / BOUNDS / OCTAVE_FACTOR / ARPEGGIO_FACTOR (stages.ts, tierBounds.ts). null = no speed tiers. */
  speed: { bench: readonly number[]; target: readonly number[]; bounds?: readonly number[]; octaveFactor: number; arpeggioFactor?: number } | null;
  piece?: PieceInstrument;             // the existing adapter (piano, guitar)
  playback: { sampleSet: string } | 'piano-fallback';
  /** The capabilities the old local unions encoded (D7): membership is read from here. */
  can: {
    ladder: boolean;      // LadderInst (keyIndex.ts, tuneLadder.ts), SubInst, offer/gate rung inst
    licks: boolean;       // LickInstrument
    heads: boolean;       // HeadInstrument
    playbackGames: boolean; // PlaybackInst, RiffInstrument
    touch: 'velocity' | null; // pianoTouch
    tuneUp: boolean;      // TuneInst
    neck: boolean;        // NeckInstrument
    drillCreator: boolean; // DrillCreator / SoloChorus Inst
  };
  /** The "not measured" line (notMeasured.ts) as a key. */
  notMeasured: 'piano' | 'guitar' | 'bass' | 'drums' | 'sung' | 'mono';
}

export interface CourseMode {
  id: ModeId;                          // 'piano' | 'organ' | 'guitar' | 'ukulele' | 'electric' | 'upright' | 'kit' | 'voice' | 'alto' | 'tenor'
  instrument: InstrumentId;
  name: T2; short: T2;
  glyph: string;                       // GlyphKind (Paper icon language)
  /** The course's main mode = today's behaviour (D8). Exactly one per course. */
  main?: true;
  /** Which families are this mode's own (the rest of the course is shared). */
  families: { prefixes?: string[]; ids?: string[] } | 'all';
  /** Its own axes / level-test strand when active (RIE ש5). null = the course's. */
  axes?: AxisDef[] | null;
  levelTest?: 'own-strand' | null;
  /** Styles this mode leans to (upright: jazz + classical). Display only; focus stays per course. */
  styles?: StyleId[];
}

export interface CourseDef {
  // today's fields (courses.ts:24–39), unchanged
  id: CourseId; name: T2; short: T2; color: string; glyph: string; goal: Goal; plays: string[]; beta?: boolean; note?: T2;
  // new: everything that was a ternary, a list or a Partial table somewhere else
  modes: CourseMode[];                 // ≥ 1; [0] is `main`
  instrument: InstrumentId | null;     // the main mode's (null: ear)
  areas: DomainId[];                   // was COURSE_AREAS
  placementSkills: SkillId[] | null;   // was COURSE_PLACEMENT_SKILLS
  topTier: number;                     // was courseTopTier's ternary (voice 7, else 8; ear: Na in R3)
  levelTest: 'drill' | 'voice' | 'ear';// was TestCourse / instrumentOfCourse
  daSource: 'matrix' | 'vocal' | null; // was DA_COURSES + the `course === 'voice'` choice (dailyPlan.ts:365)
  sung: 'voice' | 'ear' | null;        // the MonoProfile for sung answers (SAX G7: sungRule narrows to these two)
  styles: Record<StyleId, 'main' | 'also' | Na>;  // was STYLE_COURSES + MAIN_STYLES (D10, §7)
  axes: AxisDef[];                     // = AXES[id] (stays in axes.ts; the registry points to it)
}
```

**הערות:**
- **הרשימה `can` היא כל ה־unions של 2.1 כנתונים.** ‏`type LadderInst = StoredWith<'ladder'>` נגזר ממנה, ובדיקת טיפוסים מוודאת שהוא שווה ל־`'piano' | 'guitar' | 'bass'` של היום (D7).
- **אין שדה "תוכן"** (פותחנים, טעימות, צירים). התוכן נשאר בקבצים שלו, כ־`Record<CourseId, …>` מלא; הרישום הוא המקור של `CourseId`, ולכן `tsc` מחייב אותם.
- **`ModeId` ו־`InstrumentId` נפרדים.** מצב הוא "קונטרבס בתוך בס"; כלי הוא "קונטרבס". אותו כלי יכול לשמש בשני קורסים (למשל `voice` בקורס Voice ובשירה בקורסי כלים).

### 4.2 הרישום ההתחלתי (אותם ערכים כמו היום)

| קורס | מצבים (הראשון = main) | כלי של ה־main | `storedAs` | קידומות | `daSource` | `levelTest` | `topTier` |
|---|---|---|---|---|---|---|---|
| ear | ear | — | — | — | null | ear | (Na) |
| voice | voice | voice | null | `v-` | vocal | voice | 7 |
| keys | **piano**, organ | piano | piano | `k-` + חריגים | matrix | drill | 8 |
| guitar | **guitar**, ukulele | guitar | guitar | `g-` (חוץ מ־`g-bass`) | matrix | drill | 8 |
| bass | **electric**, upright | bass | bass | `b-`, ‏`g-bass` | matrix | drill | 8 |
| drums | kit | drums | drums | `d-` | null | drill | 8 |

**החריגים של D4** (`FAMILY_EXCEPTIONS`, בקובץ אחד):
- `'g-bass'` → bass (משפחה מקטלוג הגיטרה).
- משפחות הפסנתר בלי קידומת → piano: `scales`, ‏`arpeggios`, ‏`cadences`, ‏`fingers`, ‏`control`, ‏`advanced`, ‏`harris`, ‏`voicings`, ‏`jazz`, ‏`accomp` (10, נמדד ב־`catalog()`).
- `'custom'`, ‏`'transcribe'`, ‏`'licks'` → null (אין בעלים; כמו `NO_KEYS` היום).

**בעלי המצבים:**
- **upright:** ‏`families: { prefixes: ['b-up-'] }` (שש המשפחות של bass.ts:3119), ‏`tunings: ['upright']`, ‏`playback: { sampleSet: 'upright' }` (piano.ts:53), ‏`styles: ['jazz', 'classical']`.
- **organ:** ‏`families: { ids: ['k-organ'] }` היום; משפחות Hammond חדשות אחר כך. ‏`playback: { sampleSet: 'organ' }` (audio/organ.ts).
- **ukulele:** ‏`tunings: ['ukulele']` (חדש ב־fretboard.ts; ‏tuner.ts:18 כבר מכיר GCEA), משפחות `g-uke-*` כשייכתבו (ש4). **בלי תוכן ב־R1:** המצב נרשם רק כשיש לו לפחות משפחה אחת (סעיף 5.4).

### 4.3 הפונקציות (המקום היחיד שקורא את הקידומות)

```ts
// src/engine/registry/index.ts (new)
export const COURSE_DEFS = [/* §4.2 */] as const satisfies readonly CourseDef[];
export type CourseId = (typeof COURSE_DEFS)[number]['id'];      // = today's union (CR-TYPE-1)
export function courseDef(c: CourseId): CourseDef;               // mustCourse inside
export function instrument(i: InstrumentId): InstrumentProfile;
export function familyOwner(fam: string): { course: CourseId; instrument: InstrumentId; mode: ModeId } | null;
export function drillInstrument(d: Pick<Drill, 'spec'>): InstrumentProfile | null;   // spec.instrument ?? familyOwner
export function modeOf(c: CourseId, fam: string): CourseMode;   // the main mode unless a mode owns the family
export function storedToInstrument(stored: string, tuning?: string): InstrumentProfile | null; // 'bass' + 'upright' → upright
/** D5: the only fallbacks, at the boundary, each named and listed in BOUNDARY_DEFAULTS. */
export const phraseInstFromWire: (ch: string) => LickInstrument;     // unknown char → 'piano' (= today)
```

**איך כל בדיקת קידומת מוחלפת** (דוגמאות; הטבלה המלאה בשלב 3):
- `isBassDrill(d)` (שלוש הגדרות) → `drillInstrument(d)?.storedAs === 'bass'`.
- `isGuitarDrill(d)` → `drillInstrument(d)?.family === 'fretted'` (השם נשאר, עם הערה שזה "שריגים").
- `courseOfFamily(f)` → `familyOwner(f)?.course ?? 'keys'` **+ `KNOWN_GAPS.voiceFamilyAsKeys`** (D11: ‏`v-` נשאר `'keys'` עד ש9).
- `pianoTouch(d)` → `drillInstrument(d)?.can.touch === 'velocity' && …`.
- `generateRaw` → `switch (drillInstrument(spec)?.family)` עם `assertNever`.

---

## 5. מצבים בתוך קורס

### 5.1 מה זה מצב

- **מצב = כלי אחר בתוך אותו קורס.** אותו מסלול, אותה רמת קורס, אותה ליגה, אותו רצף ([[everything-connects]]).
- **מה משתנה כשמצב פעיל:** ברירת המחדל של הכיוון והצליל, אילו משפחות מוצגות ראשונות, ובקונטרבס: ציר ומבחן רמה משלו (RIE ש5).
- **מה לא משתנה:** ids של פריטים ומשפחות; ההתקדמות שכבר נצברה. פריט קונטרבס היה ונשאר `b-up-…`.
- **אין נעילה** ([[style-focus]]): משפחות של מצב לא פעיל לא נעלמות. הן מופיעות בשורה "גם בקורס הזה".

### 5.2 מודל הנתונים

```ts
// Settings (storage/progress.ts) — new, optional
courseModes?: Partial<Record<CourseId, ModeId[]>>;   // the modes the learner plays; absent = [main] = today
```

- **בלי השדה = היום** (D8). אין מיגרציה, ואין כתיבה עד שהלומד בוחר.
- **בחירה מרובה:** בסיסט שמנגן גם בחשמלי וגם בקונטרבס בוחר את שניהם.
- **סנכרון:** כמו שאר ה־Settings (רשומת `settings` של היום). אין טבלת שרת חדשה.
- **הכיוון:** כשהלומד בוחר upright, ‏`bassTuning` מוצע כ־`'upright'`, אבל לא משתנה בלי אישור (המכשיר שלו).

### 5.3 ה־UI: לראות מיד שהקורס כולל מצבים (B3)

**על האריח או האייקון של הקורס** (‏`ui/CourseSwitcher.tsx`, בחירת הקורסים ב־`ui/Onboarding.tsx`, רשימת הקורסים ב־`ui/SettingsScreen.tsx`):
- שורה שנייה קטנה, מתחת לשם: **"בס · כולל קונטרבס"** / **"Bass · includes double bass"**. ‏"פסנתר וקלידים · כולל עוגב והמונד". ‏"גיטרה · כולל יוקללה".
- סמל קטן של המצב (שפת האייקונים "נייר", [[icon-language-paper]]) לצד המילים, לא במקומן. **מילים, לא רק אייקון:** אייקון קונטרבס לבד דומה לצ׳לו.
- `aria-label` כולל את המצבים.
- **חיפוש וקליטה:** "double bass", "upright", "contrabass", "קונטרבס" במסך הבחירה מובילים לבס, עם upright מסומן. כך נגן קונטרבס רואה מיד שבס זה הקורס שלו.

**במסך הראשון של הקורס** (`CourseStartHero` ב־`ui/CourseStart.tsx`, ופותחן הקורס `COURSE_OPENERS`):
- שורה אחת **"בקורס הזה"** עם כפתורי בחירה קטנים: "בס חשמלי" · "קונטרבס". בלחיצה: בחירה מרובה, ונשמר ב־`courseModes`.
- בפותחן: תחנה אחת ב־`road.stations` לכל מצב שאינו main ("קונטרבס: arco, ‏pizz ג׳אזי, מצבי סימנדל").
- **כפתורים קטנים ונקיים**, לא מגה ([[minimal-app-buttons]], [[mature-clean-ui]]). הכול נכנס במסך אחד בטלפון ([[exercise-fits-one-screen]]).

**לא משנים:** את שם הקורס (`name`, ‏`short`). ‏"בס" נשאר "בס". ה־id נשאר `bass`.

### 5.4 כלל לרישום מצב

מצב נרשם (ומוצג על האריח) **רק כשיש לו תוכן**: לפחות משפחה אחת עם רמה אחת מאומתת ([[only-verified-theory]]).
- **upright:** יש היום (שש משפחות, `upright.ts`). נרשם ראשון.
- **organ:** ‏`k-organ` קיים. נרשם, עם הערה "Hammond: בקרוב" **רק אם** הבעלים רוצה (ש5). אחרת עד שיש משפחת Hammond.
- **ukulele:** אין תוכן היום. נרשם כשיש משפחה ראשונה.

### 5.5 סקסופון: אלט וטנור כמצבים

SAX Q17 שואל "קורס אחד או קורס לכל סוג". המודל כאן עונה בטבעיות: **קורס `sax` אחד, מצבים `alto` ו־`tenor`** (סופרן ובריטון אחר כך). התוכן בגובה כתוב זהה (SAX §8.0), ולכן המשפחות משותפות, והמצב קובע רק את `InstrumentProfile` (טרנספוזיציה, `MonoProfile`, צליל). ההחלטה נשארת של הבעלים (ש3).

---

## 6. מקום לקורסים מונופוניים חדשים

### 6.1 מה קורס חדש מספק

קורס חדש הוא **שורה ב־`COURSE_DEFS`, פרופיל כלי אחד או יותר, וקטלוג משפחות**. כל השאר `tsc` ו־R3 דורשים:

| מה | איפה | מי מכריח |
|---|---|---|
| `CourseDef` (סעיף 4.1) | registry | `tsc` (`satisfies`) |
| `InstrumentProfile` עם `input.mono: MonoProfile` | registry + ‏`engine/mono/profile.ts` (SAX §7.1) | `tsc` |
| קידומת משפחה ייחודית | `familyPrefixes` | בדיקת CR-PREFIX-1: אין קידומת שהיא תחילית של אחרת |
| קטלוג משפחות | `drills/<inst>Catalogue.ts` (SAX: ‏`saxCatalogue.ts`) | R3: משפחת דוגמה קיימת |
| צירים, פותחנים, טעימות, יעדים אישיים, משחקי אימון | `axes.ts`, ‏`content/openers.ts`, ‏`courseStart.ts`, ‏`workout2.ts`, ‏`courseRows.ts` | `tsc` (`Record<CourseId>` מלא) |
| כל טבלה שהייתה חלקית | אחרי שלב 6: `Record<CourseId, X \| null>` | `tsc` |
| ספסל מהירות | `InstrumentProfile.speed` | `tsc` |
| מקור לתוכנית היומית | `daSource` + ‏R4 | `tsc` |
| צליל הדגמה | `playback` (‏`'piano-fallback'` עם תווית, עד שיש דגימות; RIE ש7) | `tsc` |
| סגנונות | `styles` (כולל הקלאסי, סעיף 7) | `tsc` |

### 6.2 הקורסים הבאים (B4), לפי RIE §3.3

| קורס | id (הצעה) | קידומת (הצעה) | מצבים | טרנספוזיציה | `capture.maxHz` | הערות |
|---|---|---|---|---|---|---|
| סקסופון | `sax` | `s-` (SAX §6.4) | alto, tenor | ‏+9 / ‏+14, ‏`fifths` +3 / +2 | 1100 / 1400 | SAX v3 |
| חצוצרה | `trumpet` | `tp-` | B♭ | ‏+2 | ≈ 1000 | שגיאות partial |
| חליל | `flute` | `fl-` | — | 0 | ≈ 2400 | ‏YIN בטווח הגבוה צריך בדיקה |
| כינור | `violin` | `vn-` | (ויולה, צ׳לו אחר כך) | 0 | ≈ 3000 | ‏`fretboard` כבר מכיר violin/viola/cello; ‏double stops דרך כרומה |
| קלרינט | `clarinet` | `cl-` | B♭ | ‏+2 | ≈ 2000 | register break |

**כלל הקידומות:** קידומות של שתי אותיות ומעלה לכלים החדשים. **`v-` תפוס לקול**, ולכן לא `v-` לכינור. ‏`familyOwner` מחפש את הקידומת הארוכה ביותר.

**מה זה נותן:** המסווגים של 2.2 לא נוגעים בקורס החדש. כל אחד שואל את `familyOwner` / ‏`drillInstrument`, וקורס בלי שורה נכשל ב־R3 ובפיתוח (D5), במקום להתנהג כפסנתר.

---

## 7. הקלאסי כסגנון ממדרגה ראשונה (B5)

### 7.1 המצב היום

- `classical` הוא כבר **סגנון ראשי** (`MAIN_STYLES`, styles.ts:21).
- הוא מוצע רק ב־`['ear', 'keys', 'guitar', 'voice']` (styles.ts:35). **לא בבס** (למרות שמצבי סימנדל ו־arco בקונטרבס הם קלאסיים) **ולא בתופים**.
- **ברירת המחדל לכל קורס היא ג׳אז** (`DEFAULT_FOCUS`, styleFocus.ts:19: "The app is jazz first").
- **המשקלות שווים כבר היום:** 60/30/10 לסגנון ראשי / שני / שלישי, בלי קשר לסגנון (SPEC-STYLE-FOCUS §4 → DA §8).
- **"ליבת הג׳אז"** (ii–V–I, ‏guide tones, ‏voicings) היא שדרת המסלול לכולם ([[style-focus]]).

### 7.2 מה "אותו משקל" אומר כאן (הצעה)

1. **כל קורס מגדיר את הקלאסי במפורש** (`CourseDef.styles.classical`): ‏`'main'`, ‏`'also'`, או `na('…')` עם סיבה. אין קורס ש"שכח" את הקלאסי.
2. **בס:** ‏`'main'` (דרך מצב upright: ‏arco, ‏Simandl, ‏Storch–Hrabe; RIE §3.3 שורה 2). **תופים:** ‏`na('אין עדיין תוכן קלאסי מאומת לתופים')` (ש7).
3. **בבחירת הסגנון** (`StyleChips`, ‏`StyleTaster`, המסך הראשון): ג׳אז, קלאסי, פופ ורוק, וסול ופאנק **באותה שורה, באותו גודל**. הסדר: ג׳אז ואז קלאסי (ש6).
4. **ברירת המחדל ללומד חדש:** שאלה לבעלים (ש6). למשתמשים קיימים: **שום דבר לא משתנה** (B6). ה־focus שלהם שמור.
5. **ליבת הג׳אז ללומד שהסגנון הראשי שלו קלאסי:** שאלה לבעלים (ש8). R1 לא נוגע בזה.
6. **קורסים חדשים:** הקלאסי נכנס כ־`'main'` לכל כלי מונופוני עם רפרטואר קלאסי מדורג (סקסופון: ABRSM/Trinity; חליל, כינור, קלרינט, חצוצרה). זה מה שמוריד את הכינור ממקום 5 (RIE §3.4 הערה 2).

### 7.3 מה R1 עושה, ומה לא

- **R1 עושה:** מעביר את `STYLE_COURSES` ל־`CourseDef.styles` עם **אותם ערכים בדיוק** (‏`na` במקום "לא ברשימה"), כך שהקלאסי מוגדר לכל קורס. הזהב זהה.
- **R1 לא עושה:** סעיפים 7.2.2–7.2.5. כל אחד הוא שינוי התנהגות, ונכנס אחרי אישור, בשלב 11, ב־commit משלו, עם עדכון זהב מאושר.

---

## 8. הגירה בלי שינוי התנהגות

### 8.1 מה לא משתנה, אף פעם

- **ids של קורסים:** `ear`, ‏`voice`, ‏`keys`, ‏`guitar`, ‏`bass`, ‏`drums`. ‏`LEGACY_EXAM`, ‏`LEGACY_JAZZ` ו־`normCourse` נשארים.
- **ids של משפחות, רמות ופריטים**, כולל קטעי `in<inst>` ו־`tu=` ב־item ids.
- **ערכים שמורים:** `DrillSpec.instrument`, ‏`DrillSettings.instrument`, ‏`Settings.tuning` / ‏`bassTuning`, ‏`RecTake.instrument`, ‏`activeCourse`, ‏`courses`, ‏`pathFactsBy`, ‏`styleFocus`, מפתחות `ax:*`, ‏`course_levels` בשרת.
- **אין שינוי שרת** (אין מיגרציה, אין edge function).

### 8.2 ההוכחה: מבחני זהב

**הזהב נרשם לפני שלב 1, על הקוד של היום, ולא נכתב מחדש אחר כך** (רק עם `REG_GOLDEN_WRITE=1`, ורק לפני refactor; כמו `daGolden`).

| מבחן | מה נשמר | קיים? |
|---|---|---|
| **`tests/daGolden.test.ts`** | תוכניות יומיות של keys/guitar/bass/voice (‏`tests/fixtures/daGolden.json`) | **קיים.** חייב לעבור בלי שינוי אחרי כל שלב |
| **`tests/courseWiring.test.ts`** (R3) | כל probe לכל קורס; ה־ratchets | **קיים** |
| **`tests/registryGolden.test.ts`** (חדש) + ‏`tests/fixtures/registryGolden.json` | ראו מטה | חדש, שלב 0 |

**מה `registryGolden` שומר (hash לכל שורה, כמו daGolden):**
1. **מטריצת המסווגים:** לכל משפחה בכל קטלוג (‏`catalog()`, ‏`guitarCatalog()` עם הבס, התופים והקונטרבס, ‏`VOICE_FAMILIES`: ‏55 משפחות בקטלוג הפסנתר, 123 בקטלוג הגיטרה/בס/תופים, ומשפחות הקול) ולקורס המזויף של R3: הפלט של **כל** פונקציה מ־2.2 שאפשר לקרוא לה (‏`courseOfFamily`, ‏`itemCourse`, ‏`instrumentOf`, ‏`instOfFamily`, ‏`drillInst`, ‏`isGuitarDrill`, ‏`isBassTechDrill`, ‏`isDrumDrill`, ‏`isBassDrill` ×2, ‏`pianoTouch`, ‏`fadeable`, ‏`feedsGroove`, ‏`notMeasuredLine`, ‏`customFromDrill`, ‏`unisonLine`, ‏`isMixedSticking`, ‏`courseHasProgress`, ‏`placeDrums`), ו־`drillEvents(...)[0].tags` לפריט הראשון של כל רמה ראשונה.
2. **פלטי מסלול לכל קורס:** `buildPath(courseInput(base, c, examPrep, jazzFocus))`: ids של צעדים, יחידות ושערים, לשלושה לומדים קבועים (מתחיל, אחרי מבחן, מתקדם) × ‏examPrep × ‏jazzFocus, ‏לכל 6 הקורסים. ‏`coursesFromProfile` לכל goal × ‏plays.
3. **מהירות ושלבים:** `benchNps` / ‏`speedNps` / ‏`tierBounds` לכל שלב × כלי; ‏`courseTopTier` לכל קורס.
4. **מבחן רמה:** ה־strands של `testPlacement` לכל קורס (‏`instrumentOfCourse`, ‏`strandsFor`, ‏`familiesOfStrand`).
5. **טבלאות:** dump של כל טבלה מ־2.5 (ערכים, לא רק מפתחות); ‏`stylesFor(c)` ו־`normFocus(c, f)` לכל סגנון × קורס.
6. **גבולות:** `decodePhraseRef` / ‏`submissionKey` לכל תו אפשרי (`p g b v x`), ‏`normCourse` לכל מחרוזת ישנה (`exam`, ‏`jazz`, ריק, לא ידוע).
7. **ה־UI הטהור:** `courseRows`, ‏`COURSE_GAMES`, ‏`COURSE_GAME_CAT`, ‏`drillCourseOf`.

**בדיקות טיפוסים** (`tests/registryTypes.test.ts`, בדיקה ב־`tsc -b`): לכל union של 2.1, ‏`Equals<Derived, Today> = true`, עם טיפוס "היום" מועתק לבדיקה. נכשל ב־`tsc` אם הנגזר שונה.

### 8.3 פערים ידועים נשמרים (D11)

`KNOWN_GAPS` ברישום, כל אחד עם שם, מקום ובדיקה:
- `voiceFamilyAsKeys`: ‏`courseOfFamily('v-…') === 'keys'` (snapshot.ts:178).
- `phraseWireDefault`: תו לא ידוע בקישור Encore → `'piano'` (assign.ts:156, :383). זה גבול, לא פער, אבל נרשם כאן.
- כל פער חדש שהזהב מגלה בזמן הבנייה נרשם כאן, **לא מתוקן**.

### 8.4 הסכנות, ואיך נמנעים

| סכנה | איפה | מניעה |
|---|---|---|
| `null` במקום חסר משנה `Object.keys` / ‏`in` / ‏`Object.entries` | שלב 6, כל טבלה חלקית | רשימת צרכנים לכל טבלה לפני ההמרה (grep שם הטבלה); הזהב (סעיף 8.2.5) |
| שינוי סדר (‏`COURSES.map`, ‏`COURSE_IDS`) | onboarding, מחליף קורסים, `Compare.tsx` | `COURSE_DEFS` באותו סדר בדיוק; בדיקה CR-ORDER-1 |
| מחזור imports (‏registry ↔ ‏axes ↔ ‏courses) | `engine/registry` | `registry/types.ts` טיפוסים בלבד; הנתונים ב־`registry/index.ts`, שמייבא רק `types`, ‏`styles`, ‏`fretboard` |
| `assert` שנדלק אצל משתמש עם נתונים ישנים | D5 | assert רק על `CourseId` / ‏`InstrumentId` טיפוסיים; נתונים מבחוץ עוברים קודם ב־`normCourse` / ‏`BOUNDARY_DEFAULTS`. ‏בייצור: רישום ל־errlog, ואותו ערך כמו היום |
| עלות ביצועים של `familyOwner` במסלולים חמים (generate, ‏analyze) | שלב 3 | ‏`Map` מוכן מראש, ‏O(1) לקידומת; בדיקת זמן ב־`daGolden` |
| שני סוכנים עורכים את אותם קבצים | App.tsx, ‏Drills.tsx, קבצי הקול | שלבים קטנים; כל שלב נוגע במעט קבצים; בלי `sed -i`; ‏rebase לפני כל commit |

---

## 9. סדר בנייה (צעדים קטנים, כל אחד נסקר לבד)

**כל שלב:** `npx tsc -b` + ‏`npm run -s test:gate` + ‏`daGolden` + ‏`registryGolden` + ‏`courseWiring` ירוקים. ‏commit אחד או כמה קטנים. אין שלב שמשנה התנהגות, חוץ מ־10 ו־11 (באישור).

| שלב | מה | קבצים | גודל |
|---|---|---|---|
| **0** | `registryGolden` נרשם על הקוד של היום (סעיף 8.2). בדיקות בלבד | tests/ | S |
| **1** | `engine/registry/types.ts`, ‏`index.ts` עם הנתונים של 4.2, **בלי צרכנים**. ‏`registryTypes.test.ts`: כל union של 2.1 שווה לנגזר | חדשים בלבד | S |
| **2** | `CourseId`, ‏`COURSES`, ‏`COURSE_IDS`, ‏`courseOf` נגזרים מהרישום; `courses.ts` מייצא אותם הלאה (אף import לא משתנה). ‏`COURSE_AREAS`, ‏`COURSE_PLACEMENT_SKILLS`, ‏`INSTR` נקראים מהרישום | courses.ts | S |
| **3** | **55 בדיקות הקידומת → `familyOwner` / ‏`drillInstrument`**, בשש קבוצות, commit לכל אחת: (א) מסווגי משפחה: snapshot, ‏badgeCtx, ‏keyMastery, ‏offerLevel, ‏courseStart; (ב) מסווגי drill: events, ‏guitarAnalyze, ‏DrillTake, ‏notMeasured, ‏tierBounds, ‏touch; (ג) מחוללים: generate, ‏guitar, ‏guitarMeter, ‏plan; (ד) תופים: drums, ‏fingering/drums, ‏roadmap, ‏channelPlan, ‏bandTimeline, ‏verifiedContent; (ה) השאר: custom, ‏switchLines, ‏pathMastery, ‏groove, ‏badgeCatalog. (ו) ‏ratchet ב־R3: אפס `startsWith('<x>-')` מחוץ ל־registry | 28 קבצים | M |
| **4** | **8 החיפושים + הצורות הנוספות (2.3)** → רישום, ‏`mustCourse`, או `BOUNDARY_DEFAULTS`. ‏45 ערכי `= 'piano'` בפרמטרים: מוסרים איפה שכל הקוראים מעבירים ערך; השאר → `DEFAULT_INSTRUMENT` שמי. ‏45 שרשרות הטרנרים → `instrument(i).…` או `switch` עם `assertNever` | ~45 קבצים, בקבוצות לפי תיקייה | M |
| **5** | **20 ה־unions → כינויים נגזרים** (D7). ה־unions בשורה: פרמטר `'piano' \| 'guitar' \| 'bass'` → ‏`StoredWith<'ladder'>` וכו' | 2.1 | M |
| **6** | **טבלאות חלקיות → `Record<CourseId, X \| null>`** (19 + 3 לפי מחרוזת + 5 של התגים), כל אחת עם רשימת צרכנים | 2.5 | M |
| **7** | **החלטות קורס → `CourseDef`:** ‏`DA_COURSES`, ‏`courseTopTier`, ‏`instrumentOfCourse`, ‏`TestCourse`, בחירת המקור ב־dailyPlan.ts:365, ‏`sungRule` (מצמצם ל־`'ear' \| 'voice'` כמו SAX G7), ‏`STYLE_COURSES` → ‏`styles` (D10) | 8 קבצים | S |
| **8** | **`App.tsx`:** ‏94 ההשוואות על הקורס, 6 על הכלי ו־14 ברירות המחדל (2.4) → ‏`courseDef(c).…`. בקבוצות לפי מסך (התוכנית, הנגן, ההגדרות, המעבר בין קורסים). מה שהוא זרימה שלמה לפי קורס נשאר ומסומן ל־R6 | App.tsx | L |
| **9** | **מצבים כנתונים:** כל קורס מקבל `modes` (main בלבד = היום). ‏upright נרשם (סעיף 5.4). ‏`Settings.courseModes` (אופציונלי, בלי כתיבה). ‏`modeOf`. הזהב זהה | registry, ‏progress.ts | S |
| **10** | **UI של המצבים (B3):** שורת "כולל …" על האריח, שורת "בקורס הזה" במסך הראשון, תחנה בפותחן. **שינוי גלוי ראשון.** צילומי מסך לבעלים לפני מיזוג ([[artifact-slideshow]]) | CourseSwitcher, ‏Onboarding, ‏SettingsScreen, ‏CourseStart, ‏openers | M |
| **11** | **הקלאסי (7.2)**, אחרי תשובות ש6–ש8: כל שינוי ב־commit משלו, עם עדכון זהב מאושר | styles.ts, registry, ‏StyleChips | S |
| **12** | **R3 מתקצר:** ‏`courseWiring` נגזר מהרישום; ה־10 שצריכות את R1 נבדקות בזמן ריצה או נעלמות; ‏ratchet: אפס unions מקומיים, אפס `Partial<Record<CourseId`, אפס קידומות מחוץ לרישום | tests/ | S |

**אחרי R1:** תיקון הפערים הידועים (ש9), אחד אחד. ‏R2 (שלב 1א של SAX) יכול לרוץ במקביל לשלבים 1–8, כי הוא לא תלוי ברישום (SAX §13).

---

## 10. תוכנית בדיקה

| מזהה | מה | איך |
|---|---|---|
| **CR-GOLD-1** | `daGolden` זהה אחרי כל שלב | הקיים, בלי `DA_GOLDEN_WRITE` |
| **CR-GOLD-2** | `registryGolden` זהה אחרי כל שלב (סעיף 8.2, ‏7 חלקים) | חדש, שלב 0 |
| **CR-WIRE-1** | `courseWiring` ירוק; הקורס המזויף עדיין נכשל ומציין מקומות | הקיים |
| **CR-TYPE-1** | `CourseId` הנגזר = ‏`'ear' \| 'voice' \| 'keys' \| 'guitar' \| 'bass' \| 'drums'` | `Equals<>` ב־`tsc -b` |
| **CR-TYPE-2** | כל union של 2.1 שווה לנגזר שלו | `Equals<>`, ‏20 שורות |
| **CR-TYPE-3** | קורס חדש בלי שורה ב־`COURSE_DEFS` לא מתקמפל בשום `Record<CourseId>` | `@ts-expect-error` עם `CourseId \| 'sax'` |
| **CR-PREFIX-1** | אין קידומת שהיא תחילית של אחרת; כל משפחה בכל קטלוג מקבלת בעלים, חוץ מ־`custom` / ‏`transcribe` / ‏`licks` | בדיקה על כל הקטלוגים |
| **CR-PREFIX-2** | אפס `startsWith('<x>-')` מחוץ ל־`engine/registry` (אחרי שלב 3) | ratchet ב־R3 |
| **CR-FALLBACK-1** | אפס `] ?? 'piano' \| 'keys' \| 'ear'` מחוץ ל־`BOUNDARY_DEFAULTS` (אחרי שלב 4) | ratchet |
| **CR-ASSERT-1** | `mustCourse('sax' as CourseId)` זורק בבדיקה; ‏`normCourse('sax')` מחזיר null (כמו היום) | יחידה |
| **CR-ORDER-1** | `COURSE_IDS` באותו סדר כמו היום | יחידה |
| **CR-NULL-1** | לכל טבלה שהומרה בשלב 6: הפלט של כל צרכן זהה (חלק 5 של הזהב) | הזהב |
| **CR-MODE-1** | בלי `courseModes`: ‏`modeOf(c, fam)` = ה־main לכל משפחה, חוץ מ־`b-up-*` → upright; שום פלט של הזהב לא זז | יחידה + הזהב |
| **CR-MODE-2** | `courseModes.bass = ['upright']`: ההגדרה נשמרת ונטענת; item ids לא משתנים | יחידה (`migrateSettings`) |
| **CR-UI-1** | האריח מראה "כולל קונטרבס" בבס, בעברית ובאנגלית, ב־320 וב־390 פיקסלים, בלי גלילה | Playwright + צילומים |
| **CR-UI-2** | המסך הראשון של הבס מראה את שורת "בקורס הזה"; בחירה נשמרת | Playwright |
| **CR-UI-3** | חיפוש "double bass" / "קונטרבס" בבחירת הקורס מוביל לבס עם upright | Playwright |
| **CR-STYLE-1** | כל קורס מגדיר `styles.classical` (‏`'main'` / ‏`'also'` / ‏`na`) | `tsc` + יחידה |
| **CR-STYLE-2** | שלב 7: ‏`stylesFor(c)` ו־`normFocus` זהים (הזהב) | הזהב |
| **CR-FAKE-1** | בבדיקה בלבד: רישום קורס `'sax'` מלא דרך הרישום, עם קטלוג משפחה אחת; כל probe של R3 מחזיר ערך sax ואף fallback לא נדלק (SAX-REG-1) | אחרי שלב 12 |

---

## 11. שאלות פתוחות לבעלים (לכל אחת המלצה)

| # | שאלה | המלצה |
|---|---|---|
| ש1 | **רמה אחת לקורס, או רמה לכל מצב?** בסיסט שמנגן חשמלי וקונטרבס | **רמה אחת לקורס.** למצב יש ציר משלו במפת הכישורים ו־strand במבחן הרמה, כשהוא פעיל |
| ש2 | **משפחות הקונטרבס גלויות היום לכל בסיסט.** אחרי שיש מצבים: להשאיר גלויות, או להציג רק למי שבחר upright? | **להשאיר גלויות** (אין נעילות). מי שלא בחר upright רואה אותן בשורה "גם בקורס הזה", לא בראש |
| ש3 | **סקסופון: קורס אחד עם מצבים אלט וטנור** (SAX Q17)? | **כן.** אותו תוכן בגובה כתוב, רמה אחת; המצב קובע טרנספוזיציה וצליל |
| ש4 | **יוקללה: משפחות הגיטרה בכיוון GCEA, או משפחות משלו?** | **משפחות קטנות משלו** (`g-uke-*`: אקורדים, strum, ‏chord-melody), ועוד משפחות גיטרה שעובדות בכל כיוון. בלי תוכן, אין מצב על האריח |
| ש5 | **עוגב/Hammond: להציג "כולל עוגב" כבר עכשיו** (יש רק `k-organ`), או לחכות למשפחות Hammond? | **לחכות** למשפחה אחת לפחות (drawbars, ‏Leslie לא נמדד). "בקרוב" על אריח נראה לא גמור |
| ש6 | **ברירת המחדל של הסגנון ללומד חדש:** היום ג׳אז. עם קלאסי שווה משקל: לשאול בלי בחירה מוקדמת, או להשאיר ג׳אז? | **לשאול** במסך הראשון של הקורס, בלי בחירה מוקדמת; ג׳אז וקלאסי ראשונים בשורה. למשתמשים קיימים לא משנים כלום |
| ש7 | **הקלאסי בבס ובתופים?** | **בס: כן**, דרך upright (Simandl, ‏arco). **תופים: לא עכשיו** (`na`), עד שיש תוכן מאומת (snare etudes PD) |
| ש8 | **"ליבת הג׳אז כשדרה לכולם":** נשארת גם כשהסגנון הראשי קלאסי? | **הליבה התיאורטית נשארת ב־Ear** לכולם. בקורסי הכלים, לומד קלאסי מקבל את משקלות ה־60/30/10 כמו כל סגנון ראשי, וצעדי ליבת הג׳אז נספרים כ"גם" ולא כחובה |
| ש9 | **פערים ש־R3 מצא** (`courseOfFamily('v-…')` → ‏`'keys'`, כלומר זמן קול נרשם כפסנתר/"other" במפת הדקות): לתקן אחרי R1? | **כן, אחרי R1**, כל אחד ב־commit משלו עם עדכון זהב מאושר |
| ש10 | **הנוסח על האריח:** "בס · כולל קונטרבס", או רק סמלים? | **מילים + סמל קטן.** סמל לבד לא ברור (קונטרבס/צ׳לו) |
| ש11 | **מצב עם מבחן רמה וצירים משלו ב־v1 של המצבים**, או רק תצוגה? | **upright עם strand וציר משלו** (התוכן קיים); עוגב ויוקללה תצוגה בלבד עד שיש תוכן |

---

## נספח א: הקבצים שכל שלב נוגע בהם

- **שלב 3 (55 בדיקות):** הטבלה של 2.2 (28 קבצים).
- **שלב 4 (חיפושים וצורות נוספות):** courses.ts, ‏encore/assign.ts, ‏ui/dailyPlan.ts, ‏ui/drillAreas.ts (ה־8, חוץ משניים שאינם לפי קורס); פרמטרים `= 'piano'`: drills/custom.ts, ‏gigDrills.ts, ‏keyIndex.ts, ‏plan.ts, ‏songDrills.ts, ‏stages.ts, ‏tierBounds.ts, ‏encore/community.ts, ‏encore/connect.ts, ‏encore/difficulty.ts, ‏encore/library.ts, ‏encore/phrase.ts, ‏heads.ts, ‏library/validate.ts, ‏licks.ts, ‏ui/encore/Encore.tsx; שרשרות טרנרים: 33 קבצים, הראשונים App.tsx (5), ‏gameTiers.ts (5), ‏todayTech.ts, ‏drillSettings.ts, ‏Drills.tsx, ‏ladderFacts.ts (2 כל אחד); ‏sungRule.ts.
- **שלב 5 (unions):** הטבלה של 2.1 ורשימת השורה שם.
- **שלב 6 (טבלאות):** 2.5.
- **שלב 7:** dailyAllocation.ts, ‏drills/tiers.ts, ‏testPlacement.ts, ‏ui/levelTestWrite.ts, ‏ui/levelTestMigrate.ts, ‏ui/dailyPlan.ts, ‏sungRule.ts, ‏styles.ts.
- **שלב 8:** ui/App.tsx.
- **שלב 10:** ui/CourseSwitcher.tsx, ‏ui/Onboarding.tsx, ‏ui/SettingsScreen.tsx, ‏ui/CourseStart.tsx, ‏content/openers.ts, ‏i18n.

## נספח ב: מה מגיע מ־SPEC-SAX

- `MonoProfile`, ‏`MonoId`, ‏`OctavePolicy` (SAX §7.1): מיובאים, לא מוגדרים כאן. ‏`InstrumentProfile.input.mono` מחזיק אותם.
- `PieceInstrument.capture: 'poly-chroma' | 'mono'` (SAX §8.3): שייך ל־`InstrumentProfile.piece`.
- רשימת הבדיקה של sax (SAX §9.1) היא מקרה פרטי של CR-FAKE-1, עם ערכים אמיתיים.
- `sungRule` מצטמצם ל־`'ear' | 'voice'` (SAX G7, §7.5 ה): נעשה בשלב 7 כאן, או בשלב 2 של SAX, מה שקודם; לא פעמיים.

## נספח ג: איך נמדד

כל הפקודות רצו מ־`src/` ב־`3c753cec`, על `.ts` ו־`.tsx`:
- **unions:** `grep -rnE "'(piano|keys|guitar|bass|drums|voice)' \| '(piano|keys|guitar|bass|drums|voice|sung)'"` (91 מופעים, 55 קבצים), ואחר כך מיון ידני.
- **קידומות:** `grep -rnoE "startsWith\('(g|b|d|k|v|s)-'\)"` → 55. הפונקציה שמכילה כל אחת: סקריפט שמוצא את ההגדרה הקודמת.
- **חיפושים:** `grep -rnE "\]\s*\?\? '(piano|keys|ear)'|\?\? COURSES\[0\]"` → 8.
- **פרמטרים:** `grep -rnE ": [A-Za-z<>'| ]*= 'piano'"` → 45 ב־16 קבצים.
- **טרנרים:** `grep -rE "=== '(guitar|bass|drums|voice|keys|piano)' \? [^:;]+ : [^;]*=== '(…)' \? "` → 45 שורות ב־33 קבצים.
- **App.tsx:** כל מופע של `'(voice|vocal|keys|guitar|bass|drums|piano)'` (212), ממוין לפי 40 התווים שלפניו (השוואה / ‏case / ‏includes / ‏`??` / ערך).
- **טבלאות:** `grep -rn "Record<CourseId"` (69 ב־23 קבצים); ‏`^(export )?const X: Partial<Record<CourseId` (19); ‏`Record<string, …> = { keys:` (3); ‏`as Partial<Record<CourseId, number>>)[co]` (5).
