# SPEC-COURSE-REGISTRY: רישום קורסים וכלים אחד, מצבים בתוך קורס (v8)
Doc status: canonical — draft 8, after review round 6 on §5.6 (storage by played mode, test_of returns a mode column, explicit server key applied before clients write it) and the owner decisions of 2026-12-05; clean confirm round (0 blockers, 5 clarifications folded into 5.6.7), ready to build: one course and instrument registry (COURSE_DEFS, INSTRUMENT_DEFS, CourseMode; primitives, ids and whole-statement type-only imports) whose union members are the union key storedAs ?? id, with per-row type rules (a variant carries no flags; every stored value names a main row whose id is that value, so SAX's main row is 'sax' and tenor its variant; item input fixed by kind; mode settings bassTuning, and saxType from SAX step 4); one typed legacy view per classifier (eight named KNOWN_GAPS with today's wrong values; the two voice-game bugs and the server's dropped drums level fixed first in step -1, the drums fix as 20270107120000 before SAX's migration); a total inventory of literal course lists (every courseListLiteral hit is a rule, a typed per-course decision or content), course lists inside regexes, membership checks, call-result comparisons and every App.tsx line naming a course or instrument (tour, click, verbatim with a defined mechanism, or not-course); goldens and the course tour proved A/B per step (parent vs step commit in one run); ratchets one-way against main's ceilings off CI and against the first parent in CI, with scope, removal and pattern changes reviewed; server lists by a defined scan over the last function and CHECK definitions in file-name order; classical as a first-class style (owner 2026-12-04); sax modes read saxType through per-key setting readers; aligned to SPEC-SAX v12.1; owner decisions 2026-12-05 folded in: a level and a level test per mode for electric bass and upright (one exercise source tagged by mode, the skill map shows both levels with the active one highlighted, XP/streak/league stay per course; ukulele follows the same pattern, organ and sax alto/tenor keep one level), tapping upright switches the instrument at once with no confirm, upright families visible to every bassist, R1 now and the App.tsx split (R6) later, jazz stays the pre-selected style, jazz core for classical-main learners counts inside the 40% also (2026-12-06)

טיוטה 6, 2026-12-04, **אחרי סבב סקירה 5** (חוסם 1, 5 לתיקון, 9 קטנים; כולם טופלו, ראו סעיף 12), **ומיושרת ל־SPEC-SAX v12.1** (‏98eb23e9). נבדק מול `redesign-v2` ב־`ccac2af2`, עם R3 של טיוטה 6 (באותו commit). ‏B1 ו־S1 של סבב 5 (מהירות R3 ובסיס ה־CI) תוקנו כבר ב־ccac2af2, commit נפרד. **לא לבנייה** עד סבב נקי ([[spec-review-until-clean]]).

**טיוטה 8, 2026-12-06 (סבב אישור נקי, 0 חוסמים; 5 הבהרות נוספו ב־5.6.7; מוכן לבנייה):** תיקוני הסבב האחרון על 5.6: כלל אחסון אחד לפי המצב שבו נוגן (5.6.3), צורת `toneturn_test_of` עם עמודת `mode` (5.6.4), ניקוי השרת וסדר ההחלה (5.6.7), ‏`bassTuningLast` בהפעלה ראשונה, פטור ratchet ל־SQL ובדיקות, CR-LEVEL-2/5 מורחבים.

**טיוטה 7, 2026-12-06: החלטות הבעלים מ־2026-12-05** (לא סבב סקירה). הבעלים ענה על ש1, ש2, ש4, ש6, ש8, ש11, ש12, ש13 ו־ש16 (3.1, ‏B7–B12; סעיף 11). השינוי הגדול: **רמה ומבחן רמה לכל מצב בבס ובקונטרבס** (B7), במקום ההמלצה "רמה אחת לקורס" של ש1 ו־ש11, שבוטלה. התכנון בסעיף 5.6, והבנייה בשלב 14 (אחרי R1, שינוי התנהגות מוצהר). שאר הטיוטה כמו טיוטה 6. **לא לבנייה** עד סבב נקי, שכולל את 5.6.

**הערה על שורת הסטטוס:** `tests/specsIndex.test.ts` מתיר רק canonical / partly superseded / superseded / historical. לכן, כמו ב־SPEC-SAX, הסטטוס הוא canonical והמילה "draft" נמצאת בתיאור. המסמך **לא** מחייב בנייה.

**קלט:**
- docs/RESEARCH-INSTRUMENT-EXPANSION.he.md (להלן **RIE**), בעיקר §1.1–1.2 ו־§2 (R1, ‏R3).
- docs/SPEC-SAX.he.md v12.1, §7 (`MonoProfile`), §9.1 (רשימת הבדיקה של sax) ו־Q17. נקרא בלבד, לא שונה.
- docs/SPEC-STYLE-FOCUS.md, ‏`src/engine/styles.ts`, ‏`src/engine/styleFocus.ts`.
- `tests/courseWiring.test.ts` (R3) ו־`tests/fixtures/courseWiringCeilings.json`: המלאי המדויק, מטריצת המסווגים, והתקרות.
- כל מספר כאן נמדד בעץ העבודה ב־`7a8cd746` (‏`src/` נקי מול HEAD). הפקודות בנספח ג. רוב המספרים **נבדקים** ב־R3, ולא רק כתובים כאן.

**יחס למסמכים אחרים:**
- **SPEC-SAX** תלוי במסמך הזה (SAX O9, §9.1). בדיקת R3 שם היא `tests/courseWiring.test.ts`.
- **SPEC-STYLE-FOCUS** לא משתנה בבנייה של R1. סעיף 7 מציע שינויים לקלאסי, ואלה נכנסים רק אחרי אישור, כשינוי נפרד.
- **PM, ‏DA, ‏SM, ‏LT** לא משתנים. R1 הוא refactor: אותה התנהגות. **שלב 14** (הרמה לכל מצב, B7) הוא שינוי התנהגות מוצהר, ומתקן אותם אחרי סבב (5.6.8).
- **הוראות הבעלים שחלות כאן:** [[no-two-layers]], [[no-active-users]] (ids לא משתנים בכל זאת), [[everything-connects]], [[minimal-app-buttons]], [[mature-clean-ui]], [[exercise-fits-one-screen]], [[style-focus]] (אין נעילות), [[course-change-checklist]], [[device-settings]].

---

## 1. מטרות

1. **מקום אחד שבו קורס וכלי מוגדרים ומסווגים.** "לאיזה קורס שייכת המשפחה הזאת", "על איזה כלי ה־drill הזה", "האם לכלי הזה יש סולם מהירות": שאלות כאלה נענות ברישום בלבד. ה־unions המקומיים נגזרים ממנו.
   - **מה זה לא אומר:** זה לא אומר שכל `course === 'bass'` באפליקציה נעלם. התנהגות לפי קורס (מסך, טקסט, משחק) נשארת בקבצים שלה. R1 **מקפיא** אותה ב־ratchets (מספרים יכולים רק לרדת), ומוריד את מה שבקבצים שהוא נוגע בהם בכל מקרה. הפירוט והמספרים בסעיף 2.7.
2. **אין ברירת מחדל שקטה בתוך החיווט.** קורס או כלי שלא רשום נכשל בקול (`tsc` או assert). ברירת מחדל מותרת רק בגבול שבו נכנס מידע מבחוץ (אחסון ישן, קישור של מורה), והיא שמית ורשומה ב־`BOUNDARY_DEFAULTS`.
3. **מצבים בתוך קורס** (החלטת הבעלים): עוגב/Hammond בתוך קלידים, קונטרבס בתוך בס, יוקללה בתוך גיטרה (כשיהיה תוכן). ה־UI מראה מיד שהקורס כולל אותם.
4. **מקום לקורסים מונופוניים חדשים** (סקסופון, ואחריו חצוצרה, חליל, קלרינט) דרך `MonoProfile` של SPEC-SAX §7. **כינור (וכלי קשת בכלל) אינו מונופוני** (תיקון הבעלים 2026-12-06): צלילים כפולים, משולשים ואקורדים שבורים, ולכן הוא מקבל `kind: 'bowed'` עם קליטה פוליפונית במיקרופון, לא `MonoProfile` (6.2).
5. **הקלאסי כסגנון ממדרגה ראשונה**, באותו משקל כמו ג׳אז (החלטת הבעלים 2026-12-04, סעיף 7).
6. **אפס שינוי התנהגות** למשתמשים הקיימים, כולל התשובות השגויות של היום (B1, סעיף 4.3). ids לא משתנים. ההוכחה: מבחני זהב, כל `vitest`, ומבחני ה־e2e של הקורסים.

**לא בתחום:** R2 (שכבת המדידה המונופונית, SAX §7), ‏R4 (`DaSource` גנרי), ‏R5 (פרופיל תווים מלא), ‏R6 (פירוק `App.tsx` למודולי קורס), ‏R7 (מבחן רמה אחד). **אין ברישום שדה שאף שלב של R1 לא קורא** (סעיף 4.1). שדה של R2–R7 נוסף בשלב שקורא אותו.

---

## 2. המצב היום (נמדד ב־`7a8cd746`)

### 2.1 ה־unions המקומיים

**20 טיפוסים בעלי שם** של כלי או קורס, מלבד `CourseId`: ‏17 מיוצאים ו־3 לא מיוצאים. ‏R3 מחזיק **18 שורות החלטה** (`UNION_ROWS`): ‏17 המיוצאים ועוד `HubInst` (נגזר, `NonNullable<DrillSettings['instrument']>`, ‏offerLevel.ts:22, ושווה ל־`Instrument` של testPlacement.ts:22). שלושת הלא מיוצאים נבדקים בסריקת קוד (`UNEXPORTED_UNIONS`). סך הכול 21 שורות, וזה המספר שסעיף 4.4 גוזר.

| # | טיפוס | file:line | ערכים |
|---|---|---|---|
| 1 | `KeyInstrument` | engine/analysis/keyMastery.ts:11 | piano, guitar, bass, voice |
| 2 | `LadderInst` | engine/drills/keyIndex.ts:363 | piano, guitar, bass |
| 3 | `LadderInst` (שוב) | engine/tuneLadder.ts:12 | piano, guitar, bass |
| 4 | `TierInst` | engine/drills/tierBounds.ts:8 | piano, guitar, bass |
| 5 | `TuneInst` | engine/tuneUp.ts:61 | guitar, bass |
| 6 | `NeckInstrument` | engine/fretboard.ts:5 | guitar, bass, violin, viola, cello |
| 7 | `HeadInstrument` | engine/heads.ts:62 | piano, guitar |
| 8 | `PlaybackInst` | engine/instGames.ts:89 | keys, guitar, bass (מזהי **קורס**) |
| 9 | `LickInstrument` | engine/licks.ts:19 | piano, guitar, bass, voice |
| 10 | `SubInst` | engine/offer/subScan.ts:17 | piano, guitar, bass |
| 11 | `PieceInstrumentId` | engine/piece/instrument.ts:21 | piano, guitar |
| 12 | `RiffInstrument` | engine/riffEcho.ts:33 | bass, guitar, keys (מזהי **קורס**) |
| 13 | `ChannelCourse` | engine/snapshot.ts:55 | keys, guitar, bass, drums |
| 14 | `TestCourse` | engine/testPlacement.ts:23 | keys, guitar, bass, drums, voice |
| 15 | `InstrumentId` | partner/counts.ts:14 | piano, guitar, bass, drums, voice |
| 16 | `ItemInput` | speech/inputSource.ts:18 | keys, guitar, sung, drums (בס → `'guitar'`) |
| 17 | `DrillInst` | ui/drillAreas.ts:12 | piano, guitar, bass, drums |
| 18 | `DrillCourse` (לא מיוצא) | ui/drillAreas.ts:13 | keys, guitar, bass, drums |
| 19 | `Inst` (לא מיוצא) | ui/DrillCreator.tsx:49 | piano, guitar, bass |
| 20 | `Inst` (לא מיוצא) | ui/SoloChorus.tsx:10 | piano, guitar, bass |

**מה נבדק בזמן ריצה היום:** רק 3 מתוך 18 השורות (`HubInst` מול `instrumentOfCourse`, ‏`DrillInst` מול `drillCourseOf`, ‏`LickInstrument` מול קידוד הקישור). השאר נבדקות בזמן הקומפילציה בלבד (שורה לכל קורס). ‏CR-TYPE-2 סוגר את זה בשלב 1 (`Equals<נגזר, היום>` לכל אחת).

**unions בתוך שורה** (שדות, פרמטרים, מפתחות `Record`): **86 שורות, 105 מופעים, ב־56 קבצים** (נספח ג). אלה שהם באמת "כלי":
- **שדות:** drills/types.ts:387 (`DrillSpec.instrument`), :1300 (`CustomDrill.instrument`), :1326 (`DrillSettings.instrument`), :537, :610; ‏path.ts:74; ‏lesson.ts:281, :454; ‏library/schema.ts:119; ‏offer/gate.ts:30; ‏ui/CaseShell.tsx:59; ‏storage/progress.ts:442 (`RecTake.instrument`).
- **פרמטרים:** custom.ts:199, :976; ‏songDrills.ts:82, :120, :132; ‏gigDrills.ts:392; ‏ladderAreas.ts:106; ‏stages.ts:361, :402; ‏tierBounds.ts:37; ‏`engine/drills/topLadder.ts`:454; ‏encore/difficulty.ts:617, :631; ‏encore/phrase.ts:668, :682; ‏library/validate.ts:30; ‏progEar.ts:98; ‏ui/ChordBuilder.tsx:52, :56, :81, :177; ‏ui/CourseStart.tsx:262, :265; ‏ui/Drills.tsx:1055; ‏ui/PracticeKeys.tsx:541; ‏ui/encore/Encore.tsx:1544; ‏repLibrary.ts:382; ‏bandTimeline.ts:175; ‏harrisLineDrills.ts:880.
- **מפתחות `Record`:** generate.ts:6029 (`EXAM_NPS_INST`), ‏tierBounds.ts:11 (`BOUNDS`), ‏`engine/drills/topLadder.ts`:465 (`LATER_MINS`), ‏offer/ownerEdges.ts:19, :31, :43, ‏encore/phrase.ts:669 (`MAX_FRET`), ‏ui/CourseStart.tsx:237 (`SETUP_TX`), ‏ui/StyleTaster.tsx:43.
- **לא "כלי"** (נשארים): `CourseDef.glyph`, ‏quests.ts:15, ‏diagnose/cases.ts:23, ‏partner/types.ts:63, ‏mixer.ts `ChannelId`, ‏fx.ts `FxPart`.

### 2.2 55 בדיקות הקידומת, ועוד בדיקות בצורת regex

`startsWith('g-' | 'b-' | 'd-' | 'v-')` ב־**27 קבצים** (המלאי המלא ב־`PREFIX_SITES` ב־R3):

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



**בצורת regex** (ה־ratchet `regexPrefix`, עם `.test`, ‏`.exec` ו־`.match`). **בטיוטה 4 הדפוס לא סופר קידומות שאינן קורס** (`NON_COURSE_PREFIXES`: ‏`hl`, ‏`sw`, ‏`tn`, ‏`arp`, ‏`rep`, ‏`tx` ועוד, S4 של סבב 3), ולכן **8 ב־6 קבצים** (בטיוטה 3: ‏30 ב־22, מהם 22 לא קורס). קידומת לא מוכרת של 1–3 אותיות עדיין נספרת, כך ש־`tpt-`, ‏`fl-`, ‏`vn-` ו־`cla-` (D18) נכשלות. השמונה:
- `courseStart.ts:162`: ‏`DRILL_PREFIX.keys = (f) => !/^(g|b|d|v)-/.test(f) && f !== 'custom'`. כל קידומת לא מוכרת נספרת כהתקדמות **בפסנתר**.
- `storage/progress.ts:1159`: ‏`evenCvWrites` מדלג על `/^(g|b|d|v)-/`, ‏`custom` ו־`lick:`. משפחה `s-` עתידית **תכתוב cv של אחידות פסנתר**. אותה סכנה כמו `DRILL_PREFIX`.
- `gameKeys.ts:28`: ‏`isGameKeyFamily = /^[kgbv]-game-/` (ו־`gameKeys.ts:25`, ‏`PREFIX: Record<KeyInstrument, string>`, טבלת קידומות שנייה).
- `gameKeys.ts:110` (`gameKeyTitle`) ו־`verifiedContent.ts:291` (`itemIdVerified`): ‏`/^[kgb]-game-(.+)$/`, **בלי `v`** (2.2.1).
- `drills/analyze.ts:547` (`isFretted`, ‏`/^[gb]-/`), ו־`keyIndex.ts:635`, ‏:710 (`/^k-sharm-…/`, ‏`/^g-cadlib-…/` על ids של רמות, בקידומת קורס).
- ועוד מסווג בטרנר: `courseOfInstrument` (channelPlan.ts:31) נופל ל־`'keys'`.

#### 2.2.1 המסווגים חלוקים היום (B1)

**שמונה מסווגים** עונים תשובות שונות לאותה משפחה. R3 מחשב את כולם לכל משפחה בכל קטלוג (‏`families(piano|guitar|bass|drums)`, ‏`VOICE_FAMILIES`; הבעלים = הקטלוג שבו היא נמצאת) ולמזהי הקצה (14, בעלים מוצהר), ומשווה לתשובה של הבעלים. 14 שורות הקצה נבדקות גם בית לבית (`EDGE_TODAY`).

| משפחה | `courseOfFamily` (snapshot.ts:178) | `itemCourse` (badgeCtx.ts:71) | `instrumentOf` (keyMastery.ts:71) | `instOfFamily` (offerLevel.ts:255) | `courseHasProgress` (`DRILL_PREFIX`) | `evenCvWrites` (progress.ts:1157) | הבעלים |
|---|---|---|---|---|---|---|---|
| `g-bass` | **guitar** | **guitar** | bass | **guitar** | **[guitar]** | לא | bass |
| `v-*` (‏28 בקטלוג, ועוד `v-game-*`) | **keys** | voice | voice | **piano** | [] | לא | voice |
| `licks` | **keys** | **keys** | null | **piano** | **[keys]** | לא (id `lick:`) | אין |
| `transcribe` | **keys** | **keys** | null | **piano** | **[keys]** | **כן (אחידות פסנתר)** | אין |
| `custom` | **keys** | **keys** | null | **piano** | [] | לא | אין |
| `scales` וכו' (10 בלי קידומת) | keys | keys | piano | piano | [keys] | כן | keys |
| `b-up-*` (6) | bass | bass | bass | bass | [bass] | לא | bass |

**משחקי המפתחות: שלושה regex, שתי תשובות** (בדיקה של הסוקר על 17 המשחקים × 4 קידומות, ושורות קצה ב־R3):

| | `isGameKeyFamily` (gameKeys.ts:28) | `gameKeyTitle` (gameKeys.ts:110) | `itemIdVerified` (verifiedContent.ts:291) |
|---|---|---|---|
| regex | `/^[kgbv]-game-/` | `/^[kgb]-game-(.+)$/` | `/^[kgb]-game-(.+)$/` |
| `k-/g-/b-game-*` | משחק | שם המשחק | לפי `game:<id>` (משחק לא מאומת = לא מאומת) |
| `v-game-*` | משחק | **אין שם**: ‏`skillTitle` (storage/profile.ts:49) מראה את ה־id הגולמי | **תמיד מאומת**, גם המשחק הלא מאומת (`call5432`) |

**פריטים שמסווגים לפי מקטע ב־id:**
- `itemCourse('lick:<id>:<inst>')` (badgeCtx.ts:73–75): המקטע השלישי; guitar / bass / voice, וכל השאר (בלי מקטע, `sax`) → ‏`'keys'`. ‏`tx:` → null.
- `phraseInstrument` (keyMastery.ts:81): ‏`/^lick:enc-[^:]+:(piano|guitar|bass|voice):/`. ‏`lick:enc-x:sax:0` → null: אין מפת מפתחות, בשקט (נבדק ב־R3, ‏`PHRASE_IDS`; אין בעלים, ולכן לא פער היום).
- `skillInstrument` (keyMastery.ts:83): ‏`licks:phrase:<inst>`, המקטע השלישי.

**שמונת ה־KNOWN_GAPS** (ב־R3, ‏`KNOWN_GAPS`; המזהים הם predicates, למשל `/^v-/`, לא רשימות). **לכל רשומה גם הערך השגוי של היום** (`today`, ‏S1 של סבב 3). R3 נכשל אם תשובה שגויה לא שייכת **לפער אחד בדיוק**, אם פער עונה ערך שגוי **אחר** מזה של היום, אם פער כבר לא תופס אף תשובה שגויה, או אם מספר התשובות של פער משתנה (`GAP_SIZES`):

| שם | מסווגים | מזהים | הערך השגוי היום | תשובות שגויות היום |
|---|---|---|---|---|
| `gBassAsGuitar` | `courseOfFamily`, ‏`itemCourse`, ‏`instOfFamily`, ‏`courseHasProgress` | `g-bass` | `'guitar'`, ‏`'guitar'`, ‏`'guitar'`, ‏`['guitar']` | 4 |
| `voiceAsKeysInSnapshot` | `courseOfFamily` | `v-*` | `'keys'` | 30 |
| `voiceAsPianoInHub` | `instOfFamily` | `v-*` | `'piano'` | 30 |
| `unownedAsKeys` | `courseOfFamily`, ‏`itemCourse`, ‏`instOfFamily`; ‏`courseHasProgress` (licks, ‏transcribe) | licks, custom, transcribe | `'keys'`, ‏`'keys'`, ‏`'piano'`, ‏`['keys']` | 11 |
| `transcribeAsPianoEvenness` | `evenCvWrites` | `transcribe` | `true` | 1 |
| `voiceGameTitle` | `gameKeyTitle` | `v-game-*` | `false` (אין שם) | 2 (בשורות הקצה) |
| `voiceGameVerified` | `itemIdVerified` | `v-game-*` | `true` | 1 (המשחק הלא מאומת) |
| `lickItemByIdSegment` | `itemCourse` על `lick:` | `lick:a`, ‏`lick:a:sax` | `'keys'` | 2 |

**`voiceGameTitle` ו־`voiceGameVerified` הם באגים אמיתיים היום** (משחק קול מוצג בשם גולמי, ומשחק לא מאומת נספר כמאומת, נגד [[only-verified-theory]]). **הם מתוקנים בשלב −1, לפני שלב 0** (סעיף 9), כל אחד ב־commit משלו, גלוי לבעלים. ההקלטה של שלב 0 שומרת כבר את ההתנהגות המתוקנת, ו־KNOWN_GAPS יורד ל־**6** באותו commit. D11 לא נפגע: הכלל שלו הוא "לא לתקן ולהזיז באותו commit", ותיקון לפני שלב 0 הוא commit נפרד.

**ממצאים נוספים:**
- **ארבע הגדרות של "זה בס"** (`isBassTechDrill`, ‏`isBassDrill` ×2, ‏`isBass`, ‏`isBassFamily`), כולן עם `'g-bass'` כחריג ידני (types.ts:141: "kept so old progress ids stay valid"). שם `g-bass` כבר bass, ולכן אין פער.
- **`isGuitarDrill` פירושו "מיתרים על צוואר"** (true גם לבס, events.ts:9).
- **11 מסווגים נופלים לפסנתר** כשהקידומת לא מוכרת (R3, קורס מזויף `'sax'`), **וחמש רשימות regex מחזירות לו null** (2.2.2).
- **אין תשובות שגויות נוספות** על כל משפחות הקטלוגים היום (R3, ובדיקה עצמאית של הסוקר על 214 מזהים).

#### 2.2.2 רשימות קורסים בתוך regex, ורשימות מילוליות (B2 של סבב 3)

**הבעיה:** רשימה קבועה של קורסים בתוך regex מחזירה `null` **בשקט** לקורס שלא ברשימה. אין שגיאה ואין ברירת מחדל; התוצאה פשוט נזרקת. ה־ratchets של טיוטה 3 לא ראו אותן (`regexPrefix` דורש `^<אותיות>-`).

| אתר | הרשימה | מה `sax` מקבל היום | נבדק ב־R3 |
|---|---|---|---|
| engine/repertoire.ts:342 `parseRepLesson` | `/^rep-(ear\|jazz\|voice\|keys\|guitar\|bass\|drums)-(.+)$/` | null: תוצאת רפרטואר של sax לא נספרת למשימות `rep1` / ‏`rep2` (quests.ts:76–77) | probe |
| engine/repLibrary.ts:33 `parsePieceKey` | `/^rep:(ear\|jazz\|…\|drums):(.+)$/` | null: מפתח היצירה אובד | probe |
| engine/itemAssign.ts:68 `itemOfAssign` | `/^(rep:(ear\|jazz\|…\|drums)\|std\|…):./` | null: למשימת יצירה של מורה אין פריט | probe |
| engine/styleFocus.ts:521 `parseFocusRef` | `/^focus:(ear\|voice\|…\|drums):…/` | null: הצעת סגנון של מורה נזרקת | probe |
| engine/analysis/keyMastery.ts:81 `phraseInstrument` | `/^lick:enc-[^:]+:(piano\|guitar\|bass\|voice):/` | null | `PHRASE_IDS` |
| engine/sessionIds.ts:11 `SESSION_COURSES` | רשימה מילולית `['keys', 'guitar', 'bass', 'drums', 'voice', 'ear']`, מחוברת ל־5 regex (`TEST_SESSION_RE` :23, ‏`TECH_SESSION_RE` :62, ‏`COMP_SESSION_RE` :79, ‏`IMPROV_SESSION_RE` :80, ו־:100) | `testOf('test-sax-a-…')` → null: **מבחן רמה נטוש של sax לא מזוהה כמבחן, ומשלם 20 XP** (SAX סבב 5, B2). התאום בשרת: `toneturn_test_of` (6.1.1). ‏tests/tvResultKind.test.ts:56 משווה את הטקסט של שניהם | probe + נעיצת טקסט |

**ה־ratchet `courseIdInRegex`** סופר כל alternation עם **שני** מזהי קורס או כלי לפחות (‏5 ב־5 קבצים, ‏`REGEX_LIST_SITES` ב־R3, ושוויון לכל קובץ). ‏`SESSION_COURSES` הוא רשימה מילולית, ולכן נעוץ כטקסט (`STATIC_PINS`).

**מסווגים ש־R3 לא מגיע אליהם בלי `vi.mock`** (הטקסט שלהם נעוץ ב־`STATIC_PINS`; שינוי נכשל ונסקר עם המסמך):
- **engine/path.ts:887:** ‏`f.instruments.includes('guitar') ? 'guitar' : f.instruments.includes('drums') ? 'drums' : 'bass'` על `guitarCatalog()`. **כל משפחה על כלי אחר הופכת לבס, בשקט.** זה מסווג של `FamilyDef.instruments`, שלא היה במלאי.
- **keyMastery.ts:83 `skillInstrument`:** ‏`licks:phrase:<inst>` → המקטע הגולמי, ב־cast לא בדוק ל־`KeyInstrument`: ‏`licks:phrase:sax` → `'sax'`, בעוד `phraseInstrument` מחזיר null לאותו ביטוי (S10). שתי תצוגות נפרדות (4.3).
- **drills/analyze.ts:1231, הקלת האריס:** ‏`drill.spec.family === 'harris' || drill.spec.family === 'k-bebop'`, שם מילולי. **SAX v9 לא נוגע בו** (S1 של סבב 6 של SAX): ‏`s-harris` = ‏`harrisLineDrills`, ומקבל את כלל ה־100% כמו `k-/g-/b-harrisline`; הקלה לכל קווי האריס היא Q24 של SAX. ‏R3 לא רואה את האתר הזה (אין קידומת ואין רשימה), ולכן **הטקסט שלו נעוץ ב־`STATIC_PINS`** (טיוטה 5; בטיוטה 4 זה נכתב ולא נעשה, S9 של סבב 4), ו־SAX-TECH-3 מכסה את ההתנהגות. **אם Q24 מתקבלת, ההקלה עוברת לשדה תפקיד ברישום** (לא לרשימה מילולית חדשה).

**בדיקות חברות מילוליות** (ה־ratchet `courseMembership`, ‏`.includes('<קורס>')` / ‏`.has` / ‏`.indexOf`, מחוץ ל־audio/; S3): **29 ב־13 קבצים**. בהן `plays.includes('guitar' | 'keys' | 'voice')` (courses.ts:177, :239; ‏intake.ts:194; ‏newGamesKit.ts:44–45; ‏Intake.tsx:321–323; ‏Onboarding.tsx:119), ‏`courses.includes('ear')` (courses.ts:311, :368; ‏snapshotInputs.ts:37–38), ‏`(s.courses ?? []).includes('guitar')` (SettingsScreen.tsx:645), ‏`f.instruments.includes(…)` (plan.ts:90, :94; ‏guitar.ts:2864; ‏path.ts:887). **`plays` הוא התשובה של ה־onboarding שבוחרת קורסים** (`coursesFromProfile`, ‏intake): קורס חדש צריך להיכנס גם לשם (2.3).

#### 2.2.3 רשימות קורסים מילוליות: מלאי מלא (B2 של סבב 6 של SAX, B2 של סבב 4)

**הבעיה:** ‏`CourseId[]`, ‏`readonly CourseId[]`, מערך `as const` ו־`new Set([…])` מקבלים **תת־קבוצה**, ולכן הרחבת `CourseId` לא מכשילה את `tsc`. קורס חדש פשוט לא נכנס לרשימה. ה־ratchet לבדו לא עוזר: קורס **שלא נוסף** לא משנה את הספירה.

**ה־ratchet `courseListLiteral`:** כל מערך מילולי עם **שני** מזהי קורס או כלי לפחות (מחוץ ל־audio/), גם בתוך לולאה (`for (const i of […])`) וגם לפני `.includes(`, **ועם מזהים באותיות גדולות במערך** (`'Bb'`; S2 של סבב 5): ‏**103 ב־41 קבצים** (‏badgeCatalog.ts ‏27, ‏path.ts ‏16, ‏styles.ts ‏7, ‏insightCards.ts ‏6, ‏App.tsx ‏4, …). ‏**`courseKeyedLiteral`** (חדש) סופר אובייקטים מילוליים לפי קורס (`{ keys: […], guitar: […] }`, למשל `tiers` של תגים): ‏65 ב־34.

**המלאי `LITERAL_LISTS` ב־R3 מלא** (טיוטה 5): **כל** אחת מ־103 ההתאמות שייכת לרשומה אחת בדיוק, ורשומה מוצאת את השורה שלה לפי `anchor` (הטקסט שלפני המערך, יחיד בקובץ; או השורה הראשונה שמכילה אותו אחרי השורה שמכילה `after`) ו־`i` (מספר המערך בשורה). התאמה בלי רשומה נכשלת: "classify it: rule, pinned or content". גודל המלאי = סכום התקרות, בלי מספר קבוע. לכל רשומה סוג:

| סוג | מה נבדק | כמה | דוגמאות |
|---|---|---|---|
| **כלל** | המערך שווה (כקבוצה) לכלל שמחושב מ־`COURSE_IDS` או מ־`UNION_ROWS`; נכשל ביום שקורס נוסף בלי הרשימה | 25 | `all`: ‏`ALL` של styles.ts:40, ‏`JAZZ_FOCUS_COURSES`, ‏`BADGE_COURSES`, ‏`instCourse` (badgeText.ts:125), ‏`FEED_COURSES`, ‏`SESSION_COURSES`. ‏`all+jazz`: ‏`REP_COURSES`. ‏`all-but-ear`: ‏`PLAYING_COURSES`. ‏`all-but-drums`: ‏`STD_COURSES`, ‏`IMPROV_COURSES`. ‏**`courses-with:HubInst`** (הקורסים שיש להם קטלוג תרגילים): ‏`instrumentCourse` (App.tsx:2973), **ניתוב אחרי ה־intake (App.tsx:5204, שהיום שולח קורס לא מוכר למיקום של Ear)**, שער בוחר הכלים ב־Drills.tsx:1137, ProgressOverTime.tsx:244. ‏**`union:HubInst`**: שבבי הכלים ב־Drills.tsx:1139, ‏`LEVEL_FAMILY` (testPlacement.ts:29), ‏`levelById` (tasteLessons.ts:62). ‏**`union:LickInstrument`**: ‏`LICK_INSTRUMENTS`, שבבי TeachPhrase.tsx:336 ו־Challenge.tsx:858, מפת ה־lick של F12 (badgeCatalog.ts:340), שורת האתגר (cloud/challenges.ts:131). ‏`union:KeyInstrument`: ‏`instrumentKeys` (keyMastery.ts:175). ‏`union:SubInst`: ‏`scanSpecs`. ‏`courses-with:LickInstrument+jazz`: ‏`whereOf` של רמת ליק (App.tsx:5492) |
| **החלטה** (`pinned`) | המערך שווה לשורה שלו ב־**`DECIDE`**, טבלה מסוג `Record<CourseId, boolean>` לכל שורה (`satisfies`): **`CourseId` חדש לא מתקמפל** עד שכל שורה אומרת כן או לא. ‏`space` ממפה קורסים למזהי הרשימה (`inst`: ‏keys → piano; ‏`plays`: ‏keys → keys + piano), ו־`extra` שומר מזהים שאינם קורסים | 63 רשומות, 54 שורות `DECIDE` | `INSTRUMENT_COURSES`, ‏`CHANNEL_COURSES`, ‏`RATED_COURSES`, ‏`DA_COURSES`, ‏`TECH_COURSES`, ‏**שש שורות `STYLE_COURSES`** (brazil, afrocuban, soul, neworleans, classical, prog; styles.ts:44–50), ‏**17 רשימות `courses` של תגים, ועוד התאומים שלהן**: שש `perCourse([...])`, מדידת F09 (:327) ו־`best` של D04 (:566) **חולקים את שורת ה־`DECIDE` של התג**, כך ש־`courses` ו־`instances` לא יכולים להיפרד; ‏`forPlays` של 13 משחקים ב־path.ts:1949–1995 ושל שתי שורות טכניקה (path.ts:883, ‏:938), ‏`APPLIES` של insightCards (6), ‏`songbook` (App.tsx:5839), ‏`PITCH_MEMORY_COURSES`, ספירות השותף (partner/counts.ts:45), נתיבי המיתרים (Highway.tsx:263), כלי החבר בקבוצה (SettingsScreen.tsx:390) |
| **תוכן** | לא החלטת קורס, עם סיבה | 15 | בוחר "הכלי שלי" (SettingsScreen.tsx:608: ‏`['voice', …, 'C', 'Bb', 'Eb', 'F']`, הטרנספוזיציה של `settings.instrument`; ‏sax ממופה ל־Eb / ‏Bb בסנכרון של SAX, בלי אפשרות חדשה), שתי ה־migrations הישנות, מילים מדוברות ב־intake (intakeVoice.ts:94 ×2), תשובות ה־intake (Intake.tsx:429), ‏`forPlays` שכבר כולל `'winds'` (topicsInstrument.ts:133, ‏topicsSongs.ts:108), ‏`PLAYS` של pathBonus, ‏`FxPart`, ‏`AREAS`, ‏presets של Workout, הקטלוג של Open Studio, הגלריה (×2) |

**מה זה נותן:** קורס שנכנס ל־`COURSES` בלי רשימות הכלל **מכשיל את R3**; קורס שנכנס ל־`CourseId` בלי החלטה לכל שורת `DECIDE` **מכשיל את `tsc`**. רשימת ההחלטות של קורס חדש היא בדיוק שורות `DECIDE` (ל־sax: טבלה (1c) ב־9.1 של SAX v9, שמשתמשת באותם שמות). ‏**R1 הופך כל רשימה לגזירה מהרישום**: רשימות הכלל ל־`COURSE_IDS` / ‏`IdsIn<…>` (שלב 4), וכל שורת `DECIDE` לדגל בשורה או לשדה בטבלה שלה (`CourseEntry.styles` לשורות הסגנון בשלב 7, ‏`courses` של התג, ‏`forPlays` של המשחק; שלב 6). ‏`SESSION_COURSES` **נשאר מערך מילולי בסדר של היום** (כלל `all`, נבדק כקבוצה), כי בדיקת ה־parity משווה את טקסט ה־regex לזה של השרת.

### 2.3 ברירות מחדל לקורס או לכלי

**8 חיפושי טבלה** (ה־grep של RIE):

| file:line | פונקציה | נופל ל־ | הערה |
|---|---|---|---|
| engine/courses.ts:51 | `courseOf` | `COURSES[0]` = Ear | |
| engine/encore/assign.ts:156 | `decodePhraseRef` | `'piano'` | גבול: קישור של מורה |
| engine/encore/assign.ts:383 | `submissionKey` | `'piano'` | גבול: מדדים מהשרת |
| ui/dailyPlan.ts:136 | `daLearner` | `'piano'` | `CHAIN_INSTS` |
| ui/dailyPlan.ts:235 | `cellAxis` | `'piano'` | `CHAIN_INSTS` |
| ui/drillAreas.ts:25 | `drillCourseOf` | `'keys'` | |
| content/openers.ts:108 | `themeGlyph` | `'ear'` | **לא לפי קורס** |
| ui/Path.tsx:314 | `iconOf` | `'ear'` | **לא לפי קורס** |

**`?? '<קורס או כלי>'` בכלל** (ratchet `nullishDefault`): **200 ב־59 קבצים**. הגדולים: ‏App.tsx ‏70, ‏Drills.tsx ‏25, ‏Path.tsx ‏8, ‏plan.ts ‏6, ‏encore/assign.ts ‏5, ‏todayTech.ts ‏5. רובם ברירת מחדל לשדה אופציונלי (`settings.instrument ?? 'piano'`, ‏`activeCourse ?? 'ear'`), שנכונה היום.

**צורות נוספות:**
- **ערכי ברירת מחדל בפרמטרים:** `= 'piano'` ב־45 פרמטרים ב־16 קבצים.
- **שרשרות טרנרים** (`inst === 'guitar' ? … : inst === 'bass' ? … : <פסנתר>`): ‏45 שורות ב־33 קבצים (למשל `earRungs`, keyIndex.ts:466, ‏`courseOfInstrument`, channelPlan.ts:31).
- **מעבר ישיר לכלל אחר:** `sungRule(course)` (sungRule.ts:38–41): כל קורס שאינו voice, וגם `null`, מקבל את כלל ה־Ear.
- **מסווג `FamilyDef.instruments` עם ברירת מחדל:** path.ts:887 (2.2.2): כל משפחה שאינה גיטרה או תופים היא **בס**.
- **בחירת הקורסים מה־onboarding:** `coursesFromProfile` (courses.ts) ו־intake (intake.ts:194, ‏Intake.tsx:321–323, ‏Onboarding.tsx:119) קוראים `plays.includes('<קורס>')` מילולי (`courseMembership`, 2.2.2). קורס חדש לא ייבחר מה־onboarding בלי שורה שם.

### 2.4 `App.tsx`

`ui/App.tsx`: ‏6,244 שורות. במונחי ה־ratchets:
- **104 השוואות קורס** (`courseCompare`): ‏50 על `activeCourse` (‏41 `s.activeCourse`, מהן 4 `'voice'`; ‏5 `settings.activeCourse`; ‏4 בלי מקבל), ‏18 `course.id`, ‏13 `c`, ‏9 `cid`, ‏9 `wCourse`, ‏2 `activeC`, ‏3 `[…].includes(`.
- **70** `?? '<קורס או כלי>'` (מהם **56** `?? 'ear'`), **1** בדיקת חברות מילולית, **7** השוואות כלי או תוצאת קריאה (`instCompare`), **4** רשימות מילוליות (2.2.3).
- **ועוד שורות בלי התאמה שמזכירות קורס או כלי** (S1 של סבב 4): ברירות מחדל `s.courses ?? ['ear']` / ‏`… : ['ear' as CourseId]` (×6, :1030, :1046, :1200, :1371, :2091, :4968; אותו גבול כמו `?? 'ear'`), ארגומנטים קבועים (`jazzOpenIn(s, 'ear')`, ‏`coursePlacementSkills('ear', …)` :1761–1762; ‏`focusOf(settings, 'guitar')` :4342; ‏`families('drums')` :3861, :4251; ‏`instrument: 'piano'` במטריצת המפתחות :1916, :1921), ו־22 שורות **שאינן קורס**: ‏`s.mode === 'voice'` (מצב תשובה), סוג בלוק `'keys'` (סשן המפתחות), מקור תרגיל `'keys'`.

**כל שורה כזאת רשומה, עם הבדיקה שתוכיח את המעבר שלה** (B1 של סבב 3, S1 של סבב 4). ‏`tests/fixtures/appCourseSites.json` מחזיק **146 שורות** (149 מופעים, 186 התאמות = 104 + 70 + 1 + 7 + 4): **כל שורת App.tsx שמחזיקה מזהה קורס או כלי במירכאות, או `['ear']`**, ועוד כל התאמה של חמשת ה־ratchets. **המפתח הוא הטקסט המנורמל של השורה, לא מספר השורה**, ועוד מספר המופעים. לכל אחת סוג:

| סוג | מה הוא אומר | כמה היום |
|---|---|---|
| `tour:<route>` | הסיור (`courseTour`, 8.2) מקליט את המסך הזה לכל קורס, וההחלטה **נראית** בו (מה מוצג, לא מה handler עושה) | 14 שורות (improv ‏4, ‏arcade ‏4, ‏home ‏2, ‏repertoire ‏2, ‏diary, ‏gameboard) |
| `tour:home+midi` | אותו דבר, בהקלטה עם MIDI מדומה (החלפת צליל הקלידים ושאלת הצליל, App.tsx:1111–1118) | 3 |
| `click:<action>` | הסיור לוחץ ומקליט את המסך שנפתח: `find-level` (‏:3137, ‏:4776, ‏:4442), ‏`intake-placement` (:5204), ‏`my-song` (:2909, ‏:2914) | 6 |
| `verbatim` | הביטוי עובר ל־`courseView` בלי שינוי (המנגנון מטה). **כל** prop של handler (`on*=`, ‏`load*=`), כל `recordCompletion` ומזהה סשן, מסכי online / ‏duel (רשת), והנפילות השקטות שרק קורס חדש יראה (:5368 `instrument={… 'guitar' ? 'guitar' : 'piano'}`, ‏:5666 `course={… 'guitar' ? 'guitar' : 'keys'}`), ‏**נפילה שקטה לכלי** (`drillSettingsOf(s).instrument ?? 'piano'` בשורות improv ו־insights; קטן 4 של סבב 5), ‏**ו־:5632**, ‏`` sessionId: `comp-${normCourse(s.activeCourse) ?? 'keys'}-…` ``: **מזהה סשן שהשרת קורא, עם ברירת מחדל שקטה של keys** (ל־`BOUNDARY_DEFAULTS` בשלב 8, עם `mustCourse`) | 101 |
| `not-course` | לא החלטת קורס, עם `why` | 22 |

**מנגנון `verbatim`** (S5 של סבבים 4 ו־5; מוגדר עכשיו, בשימוש משלב 7½). כל שורת `verbatim` מקבלת בשלב 7½ שני שדות:
- `view: '<fn>' | null`: הפונקציה ב־`ui/courseView.ts` שמחזיקה את ההחלטה, **או `null` = נשארת ב־App.tsx** (שלב 8 משאיר עד 30 `courseCompare`, וזרימות שלמות עוברות ל־R6). לשורת `null` הבדיקה היא שוויון הטקסט הקפוא, כמו היום, **ומספר שורות ה־`null` חייב להיכנס בתנאי היציאה של שלב 8**;
- `expr: '<תת־ביטוי כפי שנכתב היום>'`: ההחלטה עצמה, בלי ה־JSX או ה־handler סביבה (למשל `s.activeCourse === 'keys' || s.activeCourse === 'guitar'` מתוך `onLibrary={…}`).

לשורה עם `view`, הבדיקה מוציאה את גוף הפונקציה מ־courseView.ts, מחילה על `expr` **טבלת שינוי שמות קבועה**, ודורשת שהתוצאה תופיע בגוף. **השינוי הוא לפי אסימון מזהה**: רק מזהה שלם, **לעולם לא אחרי `.`** (כך `.instrument` של `drillSettingsOf(s).instrument` נשאר), והצורות הארוכות קודם:

| היום ב־App.tsx | ב־courseView |
|---|---|
| `s.activeCourse ?? 'ear'`, ‏`settings.activeCourse ?? 'ear'`, ‏`settings?.activeCourse ?? 'ear'` | `c` (הגבול עובר ל־`BOUNDARY_DEFAULTS` לפני הקריאה) |
| `s.courses ?? ['ear']`, ‏`… : ['ear' as CourseId]` (6 שורות) | `courses` (אותו גבול: ‏`BOUNDARY_DEFAULTS.coursesDefault`) |
| `s.activeCourse`, ‏`settings.activeCourse`, ‏`settings?.activeCourse` (4 שורות), ‏`activeC`, ‏`wCourse`, ‏`c`, ‏`cid`, ‏`course.id` | `c` |
| `drillSettingsOf(s).instrument`, ‏`drillSettingsOf(settings).instrument` (6 שורות) | `inst` |
| `s`, ‏`settings` (כשההחלטה קוראת שדה אחר) | `s` |
| `inst`, ‏`instrument` (כמזהה, לא אחרי `.`) | `inst` |

שינוי אחר נכשל. עד 7½ השדות ריקים, והבדיקה רק מוודאת שהטקסט קיים.

**R3 בודק** (CR-APP-1): הקבוצה של היום שווה לקובץ (שורה חדשה, שהשתנתה או שנמחקה נכשלת); לכל שורה סוג חוקי, ול־`not-course` גם `why`; **אף שורה עם `on*=`, ‏`load*=`, ‏`recordCompletion`, ‏`sessionId` או נפילה שקטה שאינה `?? 'ear'` אינה `tour:*`**; והסכום שווה לתקרות App.tsx של חמשת ה־ratchets (לא מספר קבוע). ‏`WIRING_APP_SITES_WRITE=1` שומר סוג ו־`why` של שורות שלא השתנו; שורה חדשה מקבלת `UNASSIGNED`. ‏CR-TOUR-1 מוסיף שכל `tour:<route>` בקובץ אכן הוקלט (רשימת ה־routes נקראת מהקובץ, עם מספר הקלטות לכל route).

**מה R1 עושה ב־App.tsx:** שלב 7½ מוציא את ההחלטות לפונקציות טהורות ב־`ui/courseView.ts` (או מסמן `view: null`); כל שורת `verbatim` נבדקת במנגנון שלמעלה, וכל `tour` / ‏`click` בסיור, **A/B מול ההורה של אותו שלב** (8.2). שלב 8 מחליף. מסכים שלמים לפי קורס עוברים ל־R6 (ש16).

### 2.5 טבלאות לפי קורס או לפי כלי

- **`Record<CourseId, …>` מלאות:** 69 ב־23 קבצים. `tsc` מוצא אותן כשמוסיפים קורס. נשארות.
- **`Partial<Record<CourseId, …>>` ברמת המודול: 19** (רשימה ב־R3, `PARTIAL_TABLES`). **`Partial<Record<` של כל טיפוס קורס או כלי, בכל מקום: 53 ב־22 קבצים** (ratchet `partialRecord`).
- **`as Record<…>` / ‏`as Partial<Record<…>>`: ‏13 ב־4 קבצים** (ratchet `asRecord`): ‏badgeCatalog.ts ‏8 (5 טבלאות שורה `({ keys: 733, … } as Partial<Record<CourseId, number>>)[co]!`: קורס חסר נותן `NaN`), ‏channelPlan.ts ‏2, ‏LickTrainer.tsx ‏2, ‏courseRows.ts ‏1.
- **טבלאות `Record<string, …>` לפי קורס: 3** (`INSTR`, courses.ts:85; ‏`CHAIN_INSTS`, dailyPlan.ts:127; ‏`WARM_ROTATION`, dailyPlan.ts:245).
- **טבלאות לפי כלי** (לא היו בטיוטה 1):

| קבוצה | file:line | הטיפוס | הבעיה |
|---|---|---|---|
| משפחת קריאה | engine/channelPlan.ts:246 `READING_FAMILY` | `Record<Instrument, FamilyId>` **עם `as Record`** | ה־cast מסתיר מפתח חסר |
| משפחת שמיעה | engine/channelPlan.ts:248 `EAR_FAMILY` | `Partial<Record<Instrument, FamilyId>>` + cast | drums חסר בכוונה, אבל `tsc` לא יודע |
| טווחי רישום | drills/phraseDrills.ts:32 `PHRASE_REG`, ‏drills/soloDrills.ts:315 `REG`, ‏drills/vocabDrills.ts:42 `REG`, ‏ui/SoloChorus.tsx:11 `REG`, ‏engine/instGames.ts:98 `PB_REG`, ‏engine/newGamesKit.ts:50 `LINE_RANGE` | `as const` מקומי, או `Record` של union מקומי | **שש** טבלאות טווח, כל אחת עם הכלים שלה |
| מהירות | encore/difficulty.ts:358 `NPS_REF`, ‏encore/phrase.ts:224 `NPS_CEIL` | `Record<LickInstrument, number>` | ‏`tsc` מוצא, אבל רק ל־LickInstrument |
| שמות הכלי | analysis/keyMastery.ts:194 `INST`, ‏ui/encore/AudioRecord.tsx:29 `NAME`, ‏ui/encore/Challenge.tsx:79 `INST`, ‏ui/encore/Encore.tsx:70 `INST_NAME`, ‏ui/TeacherLoop.tsx:476 `PHRASE_INST` | `Record<KeyInstrument / LickInstrument>` או ליטרל | **חמישה** עותקים של "פסנתר / גיטרה / בס / קול" |
| רפרטואר | engine/repertoire.ts:324 `REPERTOIRE` | `Record<RepCourse, RepItem[]>` (`RepCourse = CourseId \| 'jazz'`) | מלאה; `'jazz'` הוא קורס ישן |

- **החלטות קורס פזורות:** `DA_COURSES` (dailyAllocation.ts:14), ‏`courseTopTier` (drills/tiers.ts:33), ‏`instrumentOfCourse` (testPlacement.ts:24), ‏`INSTR`, ‏`STYLE_COURSES` (styles.ts:42), ‏`sungRule` (sungRule.ts:38), בחירת המקור (dailyPlan.ts:365).
- **תוויות `case`:** ‏**21 תוויות ב־6 קבצים** (מחוץ ל־audio/), ב־**7 פקודות `switch`**: ‏courses.ts:198–206 (switch אחד, 6 תוויות; ארבע מהן, keys/guitar/bass/drums ב־:201–204, נופלות לגוף אחד), ‏courseStart.ts:91–101 (אחד, 6), ‏dailyAllocation.ts:49–55 (אחד, 4), ‏workout2.ts:680 (`switch (t.kind)`, 1) ו־:913 (אחד, 2), ‏fingering/reportInput.ts:106 (1), ‏offer/gate.ts:102 (1). **הסוקר ספר 16:** זה אותו מספר אם 6 התוויות של courses.ts נספרות כאתר אחד (21 − 6 + 1).

### 2.6 מה R3 בודק היום

`tests/courseWiring.test.ts` (טיוטה 5), 17 בדיקות:
- **הכיסוי של ה־probes הוא לפי אתר, לא לפי ענף.** probe קורא לפונקציה עם משפחה אמיתית של כל קורס. ענף שאף קורס לא מגיע אליו לא נבדק ב־probes. לכן יש את **מטריצת המסווגים**: 8 עמודות (סעיף 2.2.1) על **כל** משפחות הקטלוגים ועל 14 מזהי קצה, עם הבעלים מהקטלוג; ‏`LICK_IDS` (7) ו־`PHRASE_IDS` (5). **כל תשובה שגויה נבדקת גם בערך שלה** (`today` בכל רשומת KNOWN_GAP).
- **55 בדיקות הקידומת:** ‏44 בזמן ריצה, 10 צריכות R1, אחת לא מסווג קורס.
- **8 החיפושים:** 4 בזמן ריצה, 2 בסריקת קוד, 2 לא לפי קורס.
- **רשימות קורסים בתוך regex** (2.2.2): חמישה probes חדשים (`parseRepLesson`, ‏`parsePieceKey`, ‏`itemOfAssign`, ‏`parseFocusRef`, ‏`testOf`), כל אחד עם החלטה לכל קורס; הקורס המזויף מקבל מכולם `null` (נבדק). ‏`REGEX_LIST_SITES` (5) מול ה־ratchet, ו־`STATIC_PINS` (‏path.ts:887, ‏`skillInstrument`, ‏`SESSION_COURSES`, **הקלת האריס**).
- **רשימות מילוליות** (2.2.3): **כל** 103 ההתאמות של `courseListLiteral` ב־`LITERAL_LISTS` (25 כלל, 63 החלטה ב־`DECIDE`, ‏15 תוכן); התאמה בלי רשומה נכשלת, והגודל = סכום התקרות.
- **App.tsx** (2.4): כל שורה שמזכירה קורס או כלי ב־`appCourseSites.json` (146), עם סוג בדיקה; הסכום = תקרות App.tsx של חמשת ה־ratchets.
- 12 טבלאות מלאות, 22 חלקיות או לפי מחרוזת, 5 טבלאות תגים, 18 שורות union (רק 3 בזמן ריצה, סעיף 2.1).
- **Ratchets סגורים:** 55 הקידומות, 8 החיפושים, 19 הטבלות החלקיות, 3 ה־unions הלא מיוצאים, 5 רשימות ה־regex.
- **Ratchets חד־כיווניים: 12 דפוסים** (2.7), כל אחד עם **היקף** (`all` / ‏`not-audio`) ששמור בקובץ התקרות לצד הדפוס, **ועם הגדרת ההיקף עצמה** (`scopeDefs`: מסנן הקבצים והתיקייה שמוחרגת; קטן 7 של סבב 5): עריכת הגדרה היא שינוי היקף, ודורשת `PATTERN_CHANGES`. הקובץ `tests/fixtures/courseWiringCeilings.json` מחזיק את הדפוסים ואת התקרה לכל קובץ. **הספירה של כל קובץ חייבת להיות שווה לתקרה:** בדיקה חדשה נכשלת, ובדיקה שהוסרה נכשלת עד שהתקרה יורדת (`WIRING_CEILINGS_WRITE=1`, באותו commit). אין סכום קבוע בקוד הבדיקה.

**חד־כיווני באמת** (S2 של סבב 3). הבסיס **אינו HEAD** (אחרי commit, ‏HEAD שווה לקובץ, והבדיקה ריקה). **הבסיס הוא קובץ התקרות של `origin/main`**, העותק ש־CI בדק. מולו:
- תקרה מעל הבסיס צריכה רשומה ב־`RAISES` (נסקרת, עם סיבה). רשומה שהבסיס כבר מתיר נכשלת כ־stale, ולכן `RAISES` לא גדל לעולם.
- **שינוי דפוס לא פוטר:** ratchet שהדפוס שלו שונה מזה של הבסיס נספר **גם בדפוס של הבסיס** על העץ של היום, והספירות האלה חייבות להישאר בתוך תקרות הבסיס (+ `RAISES`). השינוי עצמו רשום ב־`PATTERN_CHANGES`.
- **היקף שצומצם הוא שינוי דפוס** (S4 של סבב 4): ההיקף שמור בקובץ; היקף ששונה מזה של הבסיס דורש `PATTERN_CHANGES`, והספירה בדפוס **ובהיקף** של הבסיס חייבת להישאר בתוך התקרות שלו. ratchet ששונה (דפוס או היקף) סופר צורות חדשות, ולכן התקרות שלו עצמו רשאיות לעלות; השומר הוא הספירה הישנה.
- ratchet שאין בבסיס רשום ב־`NEW_RATCHETS` (שם חדש אינו פטור). **ratchet שיש בבסיס ונמחק** דורש `REMOVED_RATCHETS` (S4).
- `PATTERN_CHANGES`, ‏`NEW_RATCHETS` ו־`REMOVED_RATCHETS` נעשים stale כשהבסיס מקבל אותם, ונמחקים.
- **מחוץ ל־CI:** הבסיס הוא `origin/main`; בלי git או בלי `origin/main` הבדיקה נכשלת (fails closed), ו־stale הוא שגיאה.
- **ב־CI** (pages.yml על main; S1 של סבב 5): **main מתקדם ב־fast-forward, לא במיזוג** (`git reflog main`: ‏"Reset to redesign-v2"), ולכן `HEAD~1` הוא רק ה־commit הקודם של הענף, והעלאה ב־commit באמצע ה־push לא נראתה. **הבסיס הוא ה־tip של main לפני ה־push:** ‏pages.yml מעביר `RATCHET_BASE: ${{ github.event.before }}` ל־`npx vitest run`, ומביא את ה־commit הזה (`git fetch --depth=1 origin <sha>`). ה־tip של ה־push מכיל את כל ה־commits שלו, ולכן העלאה בכל אחד מהם נכשלת, ב־fast-forward וגם במיזוג. **נפילה חזרה:** `RATCHET_BASE` ריק או אפסים (`workflow_dispatch`, ‏push ראשון) → ההורה הראשון (`HEAD~1`, ‏`fetch-depth: 2`; לא `HEAD^1`, כי `cmd.exe` בולע את `^`); commit בסיס **שאינו ב־clone** (ה־fetch נכשל או דולג, ה־tip הישן של force-push; ‏`git cat-file -t <sha>` אינו `commit`; בלי `^`, ש־`cmd.exe` בולע) → גם הוא נופל ל־`HEAD~1`, ואזהרה מציינת את הבסיס החסר (S2 של סבב 6); רק commit **שקיים** בלי קובץ תקרות (ה־push שמביא את R3) → שוויון בלבד, עם אזהרה. רשומות stale הן **אזהרה בלבד** ב־CI. **פער ידוע:** ‏`cancel-in-progress: true`: ‏push שבוטל נבדק רק כחלק מה־push הבא, שהבסיס שלו הוא ה־tip של המבוטל, ולכן העלאה ב־push המבוטל לא נראית ב־CI (הבדיקה מחוץ ל־CI מול `origin/main` עדיין תופסת אותה). בדיקת יחידה מכסה: ענף, push, הבא אחריו, ratchet שנמחק, היקף שצומצם, שינוי בהגדרת היקף בלבד (עם רשומת `PATTERN_CHANGES` עובר ואינו stale, בלעדיה נכשל; פונקציה אחת `changedOf` לדרישה ול־stale, S1 של סבב 6), ו־`ciBaseRef` (ריק, אפסים, sha); עם מונה מוזרק, כך שהיא רצה בשניות.
- **אחרי כל deploy, הריצות המקומיות אדומות עד הניקוי** (S1 של סבב 5): ברגע ש־`origin/main` מקבל את `NEW_RATCHETS` / ‏`PATTERN_CHANGES` / ‏`RAISES` / ‏`REMOVED_RATCHETS`, הרשומות האלה stale מולו, ו־`courseWiring` נכשל מחוץ ל־CI בכל סוכן ובכל worktree. **הניקוי הוא חלק מרשימת ה־deploy:** ה־commit הראשון ב־redesign-v2 אחרי ה־push מוחק את הרשומות שהודפסו כ־stale.
- **מהירות** (B1 של סבב 5): כל קובץ ב־`src/` נקרא פעם אחת בריצה (`textOf`), והספירה נשמרת לפי (דפוס, דגלים, היקף), כך שספירת הדפוס של הבסיס לא סורקת שוב. הבדיקה החד־כיוונית: כ־3–5 שניות (הייתה 38); בדיקת היחידה של הבסיס: פחות משנייה (הייתה 41).
- **אתחול:** ל־main אין עדיין קובץ תקרות (R3 לא מוזג). עד המיזוג, הבסיס הוא **העותק הראשון שנשמר עם `patterns`** (‏82b844e5), נקודה קבועה. היום: ‏`PATTERN_CHANGES` = ‏`shortPrefix`, ‏`regexPrefix`, ‏`courseCompare` (+ ‏`course?.id`), ‏`instCompare` (השוואות על תוצאת קריאה), ו־`NEW_RATCHETS` = ‏`courseIdInRegex`, ‏`courseMembership`, ‏`courseListLiteral`, ‏`courseKeyedLiteral`.

### 2.7 המלאי לפי קובץ, ומה R1 עושה עם כל קבוצה

**הסיכום** (התקרות של היום; נבדק ב־R3):

| קבוצה | ratchet | היום | מה R1 עושה | אחרי R1 (צפי) |
|---|---|---|---|---|
| קידומות `startsWith` של 1–3 אותיות, **בלי** `NON_COURSE_PREFIXES` (S4) | `shortPrefix` | 59 ב־29 קבצים (`b-` 26, ‏`d-` 16, ‏`g-` 12, ‏`k-` 3, ‏`v-` 2; בטיוטה 3 עם הלא־קורס: 109 ב־56) | 55 הקורסיות → `familyOwner` / ‏`drillInstrument` (שלב 3) | 0 מחוץ ל־registry (‏≤ 4 של `k-` על ids של רמות) |
| קידומות regex, בלי `NON_COURSE_PREFIXES` | `regexPrefix` | 8 ב־6 (2.2) | → **תצוגות legacy** ברישום (שלב 3), כל אחת עם התשובה של היום, כולל `[kgb]` מול `[kgbv]` (עד שלב −1) | ≤ 2 (`keyIndex.ts`, ids של רמות); אין יעד שמכריח שינוי תשובה |
| `?? '<קורס או כלי>'` | `nullishDefault` | 200 ב־59 | הגבולות → `BOUNDARY_DEFAULTS`; השאר נשארים, מוקפאים | יורד רק בקבצים שנגעו בהם |
| `Partial<Record<…>>` | `partialRecord` | 53 ב־22 | 19 ברמת המודול → `Record<…, X \| null>` (שלב 6) | ≤ 34 |
| `as Record` | `asRecord` | 13 ב־4 | כולם מוסרים (שלב 6) | 0 |
| השוואות קורס (`…course` / ‏`…Course` / ‏`courseId` / ‏`activeC` / ‏`cid` / ‏`c` / ‏`co`, משני הצדדים, ו־`[…].includes(`, **לא** כשהארגומנט הוא כלי) | `courseCompare` | 395 ב־73 (App.tsx ‏104) | ‏App.tsx דרך `courseView` (שלב 7½–8); בקבצי ההחלטות (שלב 7); השאר מוקפאים | App.tsx ≤ 30 (תנאי היציאה של שלב 8); סך הכול ≤ 320 |
| השוואות כלי, **וגם השוואות על תוצאת קריאה** (`courseInstrument(s) === 'bass'`, ‏`instOf(c.settings) === 'bass'`, ‏`strongOf(p) === 'ear'`, ‏`courseOf(s).id === 'keys'`, ‏`?.id`; S4 של סבב 4) | `instCompare` | 373 ב־100 (341 בלי תוצאות קריאה) | אלה שהן **סיווג** ("זה כלי שריגים?") → `instrumentDef(i).…` (שלבים 3–4); אלה שהן **תוכן** לפי כלי נשארות | ≤ 300 |
| תוויות `case` | `caseLabel` | 21 ב־6 | courses.ts, ‏courseStart.ts, ‏dailyAllocation.ts → רישום (שלב 7) | ≤ 5 |
| רשימת קורסים בתוך regex (2.2.2) | `courseIdInRegex` | 5 ב־5 | ה־alternation נבנית מ־`COURSE_IDS` (+ ‏`LEGACY_JAZZ` איפה שיש `jazz` היום) בשלב 4; ‏`phraseInstrument` לתצוגה (שלב 3) | 0 |
| חברות מילולית (`.includes('<קורס>')`, ‏`.has`, ‏`.indexOf`) | `courseMembership` | 29 ב־13 | `plays` / ‏intake / ‏`coursesFromProfile` מהרישום (שלב 2); ‏`f.instruments.includes` → `drillInstrument` / ‏`mustInstrument` (שלב 4, כולל path.ts:887) | ≤ 12 |
| מערך מילולי של קורסים או כלים (2.2.3) | `courseListLiteral` | 103 ב־41 (25 כלל, 63 החלטה, 15 תוכן) | רשימות הכלל נגזרות מ־`COURSE_IDS` / ‏`IdsIn` (שלב 4); כל שורת `DECIDE` → דגל בשורת הרישום או שדה בטבלה שלה (`CourseEntry.styles`, ‏`badge.courses`, ‏`game.forPlays`; שלבים 6–7) | ≤ 20 (התוכן, ועוד לולאות שנשארות) |
| אובייקט מילולי לפי קורס (`{ keys: …, guitar: … }`: ‏`tiers` של תגים, טבלאות) | `courseKeyedLiteral` | 65 ב־34 (**שורה אחת בלבד**: ‏`[^{}\n]`; כ־38 אובייקטים על כמה שורות לא נספרים. ratchet של הקפאה בלבד; טבלאות עם טיפוס נמצאות ב־`tsc`; קטן 6 של סבב 5) | טבלאות שלמות → `Record<CourseId, X \| null>` (שלב 6); ‏`tiers` של תגים → SPEC-BADGES | יורד רק בקבצים שנגעו בהם |

**הקבצים הגדולים** (לפי השוואות; הרשימה המלאה בקובץ התקרות):

| קובץ | קורס | כלי | `??` | מה R1 עושה |
|---|---|---|---|---|
| ui/App.tsx | 104 | 6 | 70 | שלב 7½–8 (`courseView`), עם הסיור של שלב 0 |
| ui/Drills.tsx | 4 | 35 | 25 | שלב 4 (סיווגים); השאר מוקפא |
| engine/gameTiers.ts | 20 | 0 | 0 | מוקפא (תוכן משחקים לפי קורס) |
| ui/Arcade.tsx | 20 | 0 | 0 | שלב 6 (`COURSE_BLURB`, ‏`INSTRUMENT_TILE`, ‏`COURSE_TILE_CATS`); השאר מוקפא |
| engine/ladderFacts.ts | 12 | 1 | 0 | שלב 7 (`ladderFamiliesFor`: המכשיר מהרישום) |
| ui/SkillMap.tsx | 12 | 1 | 0 | מוקפא |
| engine/encore/phrase.ts | 0 | 20 | 3 | שלב 5 (unions), ‏`NPS_CEIL` לשלב 6 |
| engine/drills/keyIndex.ts | 0 | 15 | 3 | שלב 4 (`earRungs`) ושלב 5 |
| engine/drills/plan.ts | 0 | 12 | 6 | שלב 4 |
| engine/testPlacement.ts | 9 | 0 | 0 | שלב 7 |
| engine/courses.ts | 8 | 0 | 1 | שלב 2 |
| engine/badgeCatalog.ts | 8 | 2 | 0 | שלב 6 (5 טבלאות שורה) |
| engine/styleFocus.ts, ‏dailyAllocation.ts | 6 כל אחד | 0 | 0 | שלב 7 |

**היקף כן** (וזה פחות ממה שהבעלים אישר: ש16): R1 v1 מחליף את **המסווגים** (55 קידומות, 8 תצוגות regex, 5 רשימות regex, 8 חיפושים, 20 unions, 19 + 3 + 5 טבלאות, החלטות הקורס), ואת **החלטות הקורס של App.tsx**. הוא **לא** מבטיח להסיר את 395 השוואות הקורס ו־373 השוואות הכלי: רובן תוכן לפי קורס (משחק, טקסט, מסך), וזה בסדר. הן **מוקפאות**: כל שלב מוריד את התקרות של הקבצים שהוא נגע בהם, באותו commit (S1), ואף קובץ לא עולה. קורס חדש שצריך ענף בקובץ כזה מקבל אותו בסקירה, עם הסבר.

---

## 3. החלטות

### 3.1 החלטות הבעלים

| # | החלטה | תאריך |
|---|---|---|
| B1 | R3 ואחריו R1, לפני כל קורס חדש | 2026-12-04 |
| B2 | יוקללה = מצב בתוך גיטרה; עוגב/Hammond = מצב בתוך קלידים; קונטרבס = מצב בתוך בס | 2026-12-04 |
| B3 | ה־UI מראה בבירור שקורס כולל את המצבים שלו: על האריח של הקורס, ובמסך הראשון של הקורס | 2026-12-04 |
| B4 | קורסים חדשים: סקסופון ראשון, אחריו חצוצרה, חליל, כינור, קלרינט. **תיקון 2026-12-06:** כינור אינו מונופוני (צלילים כפולים); נשאר ברשימת הקורסים, לא בשכבה המונופונית | 2026-12-04 |
| B5 | **הקלאסי באותו משקל כמו ג׳אז:** "one-stop shop" לקונסרבטוריונים ולמורים. **"לפסנתר כבר יש מסלול קלאסי"**; לכינור יהיה מסלול קלאסי | 2026-12-04 |
| B6 | אפס שינוי התנהגות למשתמשים קיימים; ids לא משתנים | 2026-12-04 |
| B7 | **רמה לכל מצב בבס ובקונטרבס** (ש1, ש11): מי שלומד את שניהם נמדד בנפרד בכל אחד; פיצול הקורס מותר; התרגילים ממקור אחד, מתויגים לפי מצב (bass / upright). **מחליף** את ההמלצה "רמה אחת לקורס" (5.6) | 2026-12-05 |
| B8 | **לחיצה על "קונטרבס" במסך הראשון של קורס הבס מחליפה את הכלי מיד**, נשמרת בהגדרות הכלי, אפשר לחזור, **בלי שאלת אישור**; במפת הכישורים שתי הרמות זו ליד זו, והפעילה מודגשת (ש12, ש13; 5.6.6) | 2026-12-05 |
| B9 | **משפחות הקונטרבס גלויות לכל בסיסט** (כמו היום); **ליוקללה משפחות משלו** `g-uke-*` (ש2, ש4) | 2026-12-05 |
| B10 | **R1 עכשיו; פירוק App.tsx (R6) אחר כך** (ש16 (א)) | 2026-12-05 |
| B11 | **ג׳אז מסומן מראש כסגנון ברירת המחדל**, וקלאסי בלחיצה אחת (ש6 (א)) | 2026-12-05 |
| B12 | **ליבת הג׳אז ללומד שהסגנון הראשי שלו קלאסי נספרת בתוך 40% ה"גם"**; הליבה נשארת ב־Ear לכולם, ובקורס הכלי היא תוספת (ש8 (ב)) | 2026-12-05 |
| (קודם) | "ג׳אז כברירת מחדל, האפליקציה ג׳אז קודם" (styleFocus.ts:19–20, ‏`DEFAULT_FOCUS`) | 2026-11-22 |
| (קודם) | "ליבת הג׳אז היא השדרה לכולם" ([[style-focus]]) | 2026-11-22 |

**B5 מול שתי ההחלטות הקודמות:** B5 חדשה יותר. היא לא מבטלת אותן במפורש, ולכן סעיף 7 שאל שאלות מדויקות (ש6, ש8) במקום להניח. **נענו ב־2026-12-05:** ג׳אז נשאר ברירת המחדל (B11), וליבת הג׳אז ללומד קלאסי נספרת ב"גם" (B12). שתי ההחלטות של 2026-11-22 עומדות, ו־B5 מתקיים כי הקלאסי בלחיצה אחת.

### 3.2 החלטות טכניות של המסמך (כל אחת פתוחה לסוקר)

| # | החלטה | למה |
|---|---|---|
| D1 | **שלושה מושגים:** קורס (מה שהלומד בוחר), כלי (מה שנמדד ונשמע), מצב (כלי בתוך קורס) | קונטרבס הוא כלי אחר (כיוון, 24 שריגים, arco), לא קורס אחר |
| D2 | **`CourseId` נגזר מ־`COURSE_IDS` של הרישום** (`as const`), באותם ערכים ובאותו סדר | `tsc` ממשיך למצוא כל `Record<CourseId>` |
| D3 | **הערך השמור לא משתנה.** לכל כלי `storedAs`: הערך שנכתב היום ב־`DrillSpec.instrument`, ב־item ids ובאחסון. קונטרבס: `storedAs: 'bass'`. עוגב: `storedAs: 'piano'`. קול: `null` | ids לא משתנים (B6) |
| D4 | **`familyOwner` במקום אחד, עם תצוגות legacy לכל מסווג** (סעיף 4.3): בשלב 3 כל מסווג קורא `familyOwner(f, { legacy: '<שם>' })` ומקבל **בדיוק** את התשובה של היום, כולל השגויות. כל פער מתוקן אחר כך, לבד | B1 של הסקירה: מסווג אחד "נכון" היה משנה ארבע תשובות בבת אחת |
| D5 | **ברירת מחדל מותרת רק בגבול**, ורק שמית: `BOUNDARY_DEFAULTS`. בתוך החיווט: `mustCourse` / ‏`mustInstrument` זורקים בפיתוח ובבדיקות; בייצור: errlog ואותו ערך כמו היום | קישור ישן של מורה ממשיך להיפתח כפסנתר |
| D6 | **טבלאות חלקיות הופכות למלאות עם `null` מפורש**, וה־casts נעלמים | `tsc` מוצא אותן. **כל צרכן נבדק** (סעיף 8.4) |
| D7 | **unions מקומיים הופכים לכינויים נגזרים**, שווים בדיוק לטיפוס של היום (`Equals<>` לכל אחד; סעיף 4.4). **חבר ה־union הוא מפתח ה־union: `storedAs ?? id`** (קול → `'voice'`; האלט והטנור של SAX → `'sax'`) | אפס שינוי; ‏SAX כותב `BOUNDS.sax`, ‏`TierInst += 'sax'` (S6 של סבב 3) |
| D8 | **מצב נקרא מהגדרה שקיימת היום** כשיש כזו (`bassTuning` לבס; ‏`saxType` לסקסופון, של SAX), דרך קורא לכל מפתח (`SETTING_READERS`), ולא נשמר שדה חדש ב־R1. **המצב ושער מסלול הקונטרבס הם שני דברים** (סעיף 5.2) | B4 של הסקירה: שדה חדש היה סותר את `bassTuning` |
| D9 | **`MonoProfile` מיובא מ־`engine/mono/profile.ts` של SAX** ונכנס ל־`INSTRUMENT_DEFS` רק בשלב של SAX שקורא אותו | שכבה אחת; אין שדה מת |
| D10 | **סגנונות לפי קורס ברישום:** `'canMain' \| 'addOnOnly' \| Na`, אותם ערכים כמו `STYLE_COURSES` + `MAIN_STYLES` | הקלאסי מוגדר לכל קורס במפורש |
| D11 | **R1 לא מתקן פערים.** פער נשמר בשם (`KNOWN_GAPS`) ומתוקן אחרי R1, כל אחד בצעד משלו, גלוי לבעלים, עם בדיקה משלו | תיקון ותזוזה באותו commit מסתירים זה את זה |
| D12 | **הרישום מחזיק רק פרימיטיבים ו־ids, ומייבא רק בצורת המשפט המלא `import type { … }`** (לא `import { type X }`: תחת `verbatimModuleSyntax` הצורה הזו משאירה import של תופעות לוואי, כלומר קשת בזמן ריצה). טיפוסים נמחקים בקומפילציה, ולכן אין קשת בזמן ריצה ואין מחזור: ‏`StyleId` (styles.ts), ‏`MonoProfile` (SAX). ‏`KeyInstrument` **לא** מיובא: owner.ts כותב `IdsIn<'inKeyInstrument'>`, כי אחרי שלב 5 keyMastery גוזר אותו מהרישום (לולאת טיפוסים מיותרת). אין פונקציות, מתאמים, טבלאות או קטלוג; ‏`modeFamilies` ב־plan.ts. בדיקת import graph (CR-IMPORT-1) | אין מחזורי imports; הרישום נטען ראשון |
| D13 | **שער כל שלב:** `npx tsc -b` + **`npx vitest run` מלא** + e2e: ‏`app`, ‏`bass`, ‏`drums`, ‏`coursestart`, ‏`drills`, ‏`examprep`, ‏`keys`, ‏`guitarP2`, ‏`voiceP2`, ‏`courseTour` (ובשלבים 7½–10 גם `onboarding`, ‏`skillmapCourse`, ‏`styleFocus`, ‏`openers`) + עדכון התקרות והמלאי של R3 באותו commit; **הזהב והסיור: A/B מול ההורה של ה־commit** (8.2) | `test:gate` לבד לא מריץ את `daGolden`, ‏`courseWiring` או את בדיקות הקורסים |
| D14 | **fretless מוצג כמצב תצוגה, לא כמצב שלישי:** `bassModeLabel(bassTuningOf(s))` ב־`courseView` → electric / upright / fretless-track ("בס fretless · כולל מסלול הקונטרבס"). ‏`modeOf` דו־ערכי (סבב 3 S7; ש17 הוחלטה) | החלטת UI ([[ui-judgment]]); ‏`CourseMode` ו־CR-MODE-2 לא משתנים |
| D15 | **האריח: מילים + סמל; בפותחן תחנה אחת לכל מצב שאינו main** (ש10, ש14 הוחלטו) | החלטות UI ([[ui-judgment]]) |
| D16 | **הקלאסי בבס נשאר `na`** (הערך של היום) עד ש־SPEC-CLASSICAL מתייג רמות בס מאומתות; ‏`'addOnOnly'` רק עם תוכן (ש7 הוחלטה) | 0 רמות ו־0 יצירות (7.4): תוספת הייתה אפשרות ריקה ([[only-verified-theory]]) |
| D17 | **שלב −1: שלושה תיקונים לפני שלב 0**, כל אחד commit משלו, גלוי לבעלים: `voiceGameVerified`, ‏`voiceGameTitle`, ו־`drumsLevelDroppedOnServer` (`20270107120000_toneturn_course_levels_drums.sql`, ‏dry-run בטרנזקציה עם `rollback`, 6.1.1; [[owner-blanket-ok-2026-11-08]]). ההקלטה של שלב 0 שומרת את ההתנהגות המתוקנת (ש9, ש18 הוחלטו) | באגים גלויים לא מחכים ל־refactor בגודל L; ‏D11 אוסר רק תיקון ותזוזה באותו commit |
| D18 | **ids וקידומות לקורסים הבאים** (ש15 הוחלטה; קטן 7 של סבב 4): ‏`trumpet` / ‏`tpt-`, ‏`flute` / ‏`fl-`, ‏`violin` / ‏`vn-`, ‏`clarinet` / ‏`cla-`; ‏`s-` של sax נשאר | החלטה טכנית: ids באנגלית מלאה כמו `guitar` / ‏`drums`; אף קידומת אינה תחילית של קיימת (CR-PREFIX-1), ואף id היום לא מתחיל באחת מהן (`tp-` תפוס ל־drill kinds, events.ts:143; ‏`cl-` לסעיפי בגרות, bagrut.ts:38). נקבעות עכשיו כי ids נשמרים בפריטים |
| D19 | **עוגב: "כולל עוגב" על האריח כבר ב־R1** (11 רמות `k-organ`), ו־"Hammond" במילים רק כשיש משפחת Hammond (drawbars, ‏Leslie) (ש5 הוחלטה; קטן 7) | החלטת UI ([[ui-judgment]]) לפי הכלל של 5.4 (מצב עם תוכן מוצג) ו־D15 |
| D20 | **קורס בס אחד עם שתי רמות, לא שני קורסים** (5.6). פיצול מותר (B7), אבל ב־ש13 הבעלים בחר החלפה בתוך הקורס ולא שני אריחים | אריח, פותחן, שורת ליגה ותוכן אחד; הרישום כבר מחזיק מצבים; פיצול אפשרי אחר כך בלי לשנות נתונים |
| D21 | **מצב שנמדד מקבל `CourseMode.level: 'own'`**; ‏`'course'` = נספר ברמת הקורס; ‏`'none'` = תצוגה בלבד (עוגב); ברירת המחדל `'course'` (5.6.1) | שדה אחד ברישום, לא רשימה מקומית |
| D22 | **המדידה של ה־main נשארת במקום של היום; מצב אחר ב־`byMode`** (5.6.3) | לומד בס חשמלי: אפס שינוי, זהב זהה |
| D23 | **הגדרה אחת חדשה, `bassTuningLast`**, כדי ש"בס חשמלי" יחזיר את הכיוון הקודם; `bassTuning` נשאר מקור האמת למצב (D8) | בלי שדה מצב נוסף (ש12) |

---

## 4. המודל

### 4.1 הטיפוסים והנתונים

**נבדק כקטע בפני עצמו** ב־`tsc --strict --noUnusedLocals --noUnusedParameters` (2026-12-04), כולל בדיקות השוויון, כלל השורה של מצב (`VariantOk`) ו־`@ts-expect-error` לקורס בלי שורה. **מוטציות שמפילות את הקומפילציה** (TS2322): ‏`upright.inLadderInst: true`, ‏`upright.storedAs: 'guitar'`, ‏`bass.itemInput: 'keys'`, ‏`organ.inKeyInstrument: true`, ‏`voice.itemInput: 'keys'`, ‏`ear.testCourse: true`; ‏`'sax'` ב־`COURSE_IDS` בלי שורה. **מוטציה שעוברת:** ‏`drums.piece: 'piano'` (CR-FLAGS-1 בודק אותה בזמן ריצה). **ורישום sax כמו ב־SAX שלב 4** (השורות `'sax'` ו־`'tenor'`, ‏`kind: 'wind'`, ‏`storedAs: 'sax'`, ‏`tenor.variantOf: 'sax'`, ‏`piece: 'sax-alto'` / ‏`'sax-tenor'`, ‏`itemInput: 'mic'`; הקורס עם המצבים `alto` (‏`fromSetting: null`) ו־`tenor` (‏`{ key: 'saxType', values: ['tenor'] }`)) **מתקמפל**, ונותן `IdsIn<'inLadderInst'>` = ‏`'piano' | 'guitar' | 'bass' | 'sax'` (S6 של סבב 3).

```ts
// src/engine/registry/index.ts (new). Only whole-statement `import type { … }` (erased: no runtime edge, no cycle; CR-IMPORT-1).
type T2 = { readonly en: string; readonly he: string };
export type Na = { readonly na: string };

export const COURSE_IDS = ['ear', 'voice', 'keys', 'guitar', 'bass', 'drums'] as const;   // today's order (CR-ORDER-1)
export type CourseId = (typeof COURSE_IDS)[number];
export const INSTRUMENT_IDS = ['piano', 'organ', 'guitar', 'bass', 'upright', 'drums', 'voice'] as const;
export type InstrumentId = (typeof INSTRUMENT_IDS)[number];

/** The input an item of each kind listens to (ItemInput): fixed by the kind, so a row cannot contradict it. */
type KindInput = { keyboard: 'keys'; 'strings-on-neck': 'guitar'; kit: 'drums'; voice: 'sung'; wind: 'mic' };
type Kind = keyof KindInput;
interface DefBase {
  /** The value written in DrillSpec.instrument / item ids / storage today (D3). Never changes. null = no Drill items. */
  readonly storedAs: string | null;
  /** A mode instrument: the main instrument it is a variant of (organ → piano, upright → bass). null = a main instrument. */
  readonly variantOf: InstrumentId | null;
  /** Membership of today's unions. The union member is the union key, storedAs ?? id (D7): SAX's rows sax (alto) and tenor both read 'sax'. */
  readonly inLadderInst: boolean;   // LadderInst ×2, TierInst, SubInst
  readonly inKeyInstrument: boolean;
  readonly inLickInstrument: boolean;
  readonly piece: string | null;    // PieceInstrumentId (SAX step 4: 'sax-alto' / 'sax-tenor')
}
export type InstrumentDef = { [K in Kind]: DefBase & { readonly kind: K; readonly itemInput: KindInput[K] } }[Kind];
/** The settings a mode is read from (D8), each through its own reader (SETTING_READERS, 4.3). 'saxType' has no mode that
 *  reads it until SAX step 4 registers the sax course (SAX Q17: alto / tenor). */
type SettingKey = 'bassTuning' | 'saxType';
export interface CourseMode {
  readonly id: string;
  readonly instrument: InstrumentId | null;
  readonly name: T2;
  /** The setting this mode is read from (D8); null = the main mode, or no setting. Data only until step 9. */
  readonly fromSetting: { readonly key: SettingKey; readonly values: readonly string[] } | null;
}
export interface CourseEntry {
  readonly modes: readonly [CourseMode, ...CourseMode[]];   // [0] = main = today; modes[1..] read from step 9 only
  readonly familyPrefixes: readonly string[];
  readonly testCourse: boolean;                             // TestCourse (testPlacement.ts:23)
  readonly topTier: number;                                 // courseTopTier (tiers.ts:33): voice 7, every other 8 (ear too)
}

export const INSTRUMENT_DEFS = {
  piano:   { kind: 'keyboard',        storedAs: 'piano',  variantOf: null,   inLadderInst: true,  inKeyInstrument: true,  inLickInstrument: true,  piece: 'piano',  itemInput: 'keys' },
  organ:   { kind: 'keyboard',        storedAs: 'piano',  variantOf: 'piano', inLadderInst: false, inKeyInstrument: false, inLickInstrument: false, piece: null,     itemInput: 'keys' },
  guitar:  { kind: 'strings-on-neck', storedAs: 'guitar', variantOf: null,   inLadderInst: true,  inKeyInstrument: true,  inLickInstrument: true,  piece: 'guitar', itemInput: 'guitar' },
  bass:    { kind: 'strings-on-neck', storedAs: 'bass',   variantOf: null,   inLadderInst: true,  inKeyInstrument: true,  inLickInstrument: true,  piece: null,     itemInput: 'guitar' },
  upright: { kind: 'strings-on-neck', storedAs: 'bass',   variantOf: 'bass', inLadderInst: false, inKeyInstrument: false, inLickInstrument: false, piece: null,     itemInput: 'guitar' },
  drums:   { kind: 'kit',             storedAs: 'drums',  variantOf: null,   inLadderInst: false, inKeyInstrument: false, inLickInstrument: false, piece: null,     itemInput: 'drums' },
  voice:   { kind: 'voice',           storedAs: null,     variantOf: null,   inLadderInst: false, inKeyInstrument: true,  inLickInstrument: true,  piece: null,     itemInput: 'sung' },
} as const satisfies { readonly [I in InstrumentId]: InstrumentDef };

const T = (en: string, he: string): T2 => ({ en, he });
export const COURSE_DEFS = {
  ear:    { modes: [{ id: 'ear', instrument: null, name: T('Ear', 'שמיעה'), fromSetting: null }], familyPrefixes: [], testCourse: false, topTier: 8 },
  voice:  { modes: [{ id: 'voice', instrument: 'voice', name: T('Voice', 'קול'), fromSetting: null }], familyPrefixes: ['v-'], testCourse: true, topTier: 7 },
  keys:   { modes: [{ id: 'piano', instrument: 'piano', name: T('Piano', 'פסנתר'), fromSetting: null }, { id: 'organ', instrument: 'organ', name: T('Organ', 'עוגב'), fromSetting: null }], familyPrefixes: ['k-'], testCourse: true, topTier: 8 },
  guitar: { modes: [{ id: 'guitar', instrument: 'guitar', name: T('Guitar', 'גיטרה'), fromSetting: null }], familyPrefixes: ['g-'], testCourse: true, topTier: 8 },
  bass:   { modes: [{ id: 'electric', instrument: 'bass', name: T('Electric bass', 'בס חשמלי'), fromSetting: null }, { id: 'upright', instrument: 'upright', name: T('Double bass', 'קונטרבס'), fromSetting: { key: 'bassTuning', values: ['upright'] } }], familyPrefixes: ['b-'], testCourse: true, topTier: 8 },
  drums:  { modes: [{ id: 'kit', instrument: 'drums', name: T('Drum kit', 'מערכת תופים'), fromSetting: null }], familyPrefixes: ['d-'], testCourse: true, topTier: 8 },
} as const satisfies { readonly [C in CourseId]: CourseEntry };

// derived unions (D7): `as const satisfies`, not an annotation, so the literal flags survive
type Defs = typeof INSTRUMENT_DEFS;
type CDefs = typeof COURSE_DEFS;
type Flag = 'inLadderInst' | 'inKeyInstrument' | 'inLickInstrument';
/** The union key of an instrument: storedAs ?? id (voice → 'voice'; SAX sax / tenor → 'sax'). */
export type UnionKey<I extends InstrumentId> = Defs[I]['storedAs'] extends string ? Defs[I]['storedAs'] : I;
export type IdsIn<F extends Flag> = { [I in InstrumentId]: Defs[I][F] extends true ? UnionKey<I> : never }[InstrumentId];
export type CourseWith<F extends 'testCourse'> = { [C in CourseId]: CDefs[C][F] extends true ? C : never }[CourseId];
export type HubInst = NonNullable<Defs[InstrumentId]['storedAs']>;
export type PieceInstrumentId = NonNullable<Defs[InstrumentId]['piece']>;
export type ItemInput = Defs[InstrumentId]['itemInput'];

/** Row rule (round 2 B, round 3 nit 4): a variant has no union flag of its own and is stored as its main instrument. */
type VariantOk<I extends InstrumentId> = Defs[I]['variantOf'] extends InstrumentId
  ? [Defs[I]['inLadderInst'] | Defs[I]['inKeyInstrument'] | Defs[I]['inLickInstrument']] extends [false]
    ? [Defs[I]['storedAs']] extends [Defs[Defs[I]['variantOf']]['storedAs']] ? true : false
    : false
  : true;
type AllVariantsOk = { [I in InstrumentId]: VariantOk<I> }[InstrumentId];
/** Row rule (round 4 S8): every stored value names its main row. A row stored as S needs a row whose id is S, with
 *  variantOf null, so a stored value (DrillSpec.instrument 'bass', 'sax') maps back to exactly one instrument. */
type MainRowOk<I extends InstrumentId> = Defs[I]['storedAs'] extends null
  ? true
  : Defs[I]['storedAs'] extends InstrumentId
    ? (Defs[Defs[I]['storedAs']]['variantOf'] extends null ? true : false)
    : false;
type AllMainRowsOk = { [I in InstrumentId]: MainRowOk<I> }[InstrumentId];
/** Row rule (round 5 nit 5): a main row (variantOf null) that is stored is stored under its own id, so each stored value
 *  has exactly one main row (a second main row stored as 'sax' does not compile). */
type MainIdOk<I extends InstrumentId> = Defs[I]['variantOf'] extends null
  ? (Defs[I]['storedAs'] extends null ? true : [Defs[I]['storedAs']] extends [I] ? true : false)
  : true;
type AllMainIdsOk = { [I in InstrumentId]: MainIdOk<I> }[InstrumentId];

type Equals<A, B> = (<X>() => X extends A ? 1 : 2) extends <X>() => X extends B ? 1 : 2 ? true : false;
export const typeChecks: [
  Equals<CourseId, 'ear' | 'voice' | 'keys' | 'guitar' | 'bass' | 'drums'>,
  Equals<IdsIn<'inLadderInst'>, 'piano' | 'guitar' | 'bass'>,
  Equals<IdsIn<'inKeyInstrument'>, 'piano' | 'guitar' | 'bass' | 'voice'>,
  Equals<IdsIn<'inLickInstrument'>, 'piano' | 'guitar' | 'bass' | 'voice'>,
  Equals<HubInst, 'piano' | 'guitar' | 'bass' | 'drums'>,
  Equals<CourseWith<'testCourse'>, 'keys' | 'guitar' | 'bass' | 'drums' | 'voice'>,
  Equals<PieceInstrumentId, 'piano' | 'guitar'>,
  Equals<ItemInput, 'keys' | 'guitar' | 'sung' | 'drums'>,
  Equals<AllVariantsOk, true>,
  Equals<AllMainRowsOk, true>,
  Equals<AllMainIdsOk, true>,
] = [true, true, true, true, true, true, true, true, true, true, true];

// @ts-expect-error: a course id without a row does not compile
export const missingRow: { readonly [C in CourseId | 'sax']: CourseEntry } = COURSE_DEFS;
```

**הערות:**
- **`as const satisfies`, לא הצהרת טיפוס.** הצהרה מרחיבה `testCourse` ל־`boolean`, ואז הנגזרות מחזירות את כל הקורסים.
- **מפתח ה־union הוא `storedAs ?? id`** (`UnionKey`, ‏D7). הדגלים אומרים אם הכלי **נכנס** ל־union של היום; מה שנכנס הוא המפתח. כך שתי השורות של SAX, ‏`'sax'` (אלט) ו־`'tenor'`, שתיהן `'sax'`, ‏`BOUNDS.sax` מתקמפל, והאחסון מחזיק `'sax'`. קונטרבס משתמש בסולם של הבס דרך `storedAs: 'bass'`.
- **כלל השורה של מצב (`variantOf`, ‏`VariantOk`):** כלי שהוא מצב של כלי אחר (עוגב → פסנתר, קונטרבס → בס, טנור → `'sax'`) **לא מחזיק דגל `in…` משלו**, ו־`storedAs` שלו **שווה** לזה של הכלי הראשי. בלי הכלל, `upright.inLadderInst: true` היה מתקמפל אחרי המעבר ל־`UnionKey` (`'bass'` כבר ב־union); עכשיו הוא נכשל, כמו שסבב 2 דרש.
- **כלל השורה הראשית (`MainRowOk`, ‏`MainIdOk`; ‏S8 של סבב 4, קטן 5 של סבב 5):** לכל `storedAs` שאינו null יש שורה **שה־id שלה שווה לו**, עם `variantOf: null`; **ושורה ראשית שנשמרת נשמרת בשם שלה** (`variantOf: null` ⇒ ‏`storedAs` הוא null או ה־id), כך שלכל ערך שמור יש **בדיוק** שורה ראשית אחת. ערך שמור (`DrillSpec.instrument: 'bass'`, ‏`'sax'`) ממופה חזרה לכלי אחד, ו־`drillInstrument` (4.3) לא צריך טבלה נוספת. לכן השורה הראשית של SAX היא **`'sax'`** (אלט), והטנור הוא `{ id: 'tenor', variantOf: 'sax', storedAs: 'sax' }` (SAX v9 ואילך); שורות `alto` + `tenor` לא מתקמפלות (`m5_altoRow`), וגם טנור עם `variantOf: null` (`m_two_main`, נספח ג).
- **`fromSetting.key: SettingKey` = ‏`'bassTuning' | 'saxType'`** (SAX v12): לכל מפתח קורא משלו (`SETTING_READERS`, 4.3). **`fromSetting` שייך למצב של הקורס, לא לכלי:** מצב ה־main הוא `null`, ומצב אחר מצהיר את המפתח ואת **ערכי ההגדרה שבוחרים בו**: בס `upright` ← ‏`{ key: 'bassTuning', values: ['upright'] }`; ‏sax (SAX שלב 4) `alto` ← ‏`null`, ‏`tenor` ← ‏`{ key: 'saxType', values: ['tenor'] }`. מפתח שלא הוצהר לא מתקמפל (`m_no_settingkey`).
- **`itemInput` נקבע מ־`kind`** (`KindInput`): ‏keyboard → ‏`'keys'`, ‏strings-on-neck → ‏`'guitar'`, ‏kit → ‏`'drums'`, ‏voice → ‏`'sung'`, ‏**wind → ‏`'mic'`** (SAX v9 מאמץ; אין `ItemInput` אחר שמתאים). ‏`bass.itemInput: 'keys'` לא מתקמפל.
- **`kind: 'wind'`** חדש בטיפוס (אין שורה שמשתמשת בו לפני SAX שלב 4). ‏`ItemInput` נגזר מהנתונים, ולכן `'mic'` נכנס ל־union רק כש־sax נרשם.
- **`piece` ו־`storedAs` הם נתונים** (`string | null` בממשק; ה־union נגזר מהשורות). ‏SAX מוסיף `'sax-alto'` / ‏`'sax-tenor'` (מזהה לכל סוג, כי המתאם שונה).
- **`kind: 'strings-on-neck'`**: קונטרבס ו־fretless בלי שריגים. השער של 5.2 קורא את הכיוון, לא את `kind`. **כלי קשת לא נכנסים לכאן** (קטן 4 של סבב 4): כינור (ויולה, צ׳לו אחר כך) מקבל **`kind: 'bowed'`** משלו, שנוסף ל־`KindInput` עם הקורס, עם `itemInput` משלו, כי `isGuitarDrill` (4.3), הצוואר והשריגים קוראים `strings-on-neck`.
- **המצבים `organ` ו־`upright` נקראים מאז 2026-12-24** (`owner.ts`: ‏`modeOf`, ‏`specProfile`). הערכים שלהם שווים לפסנתר ולבס החשמלי עד עבודת התוכן, ולכן שום דבר לא השתנה.
- **אין שדה תוכן**, ו**שדות התצוגה של היום נשארים ב־courses.ts** (`name`, ‏`short`, ‏`color`, ‏`glyph`, ‏`goal`, ‏`plays`, ‏`beta`, ‏`note`; courses.ts:24–49). ‏`COURSES` נבנה מ־`COURSE_IDS` ומטבלת התצוגה.
- **שמות המצבים** הם מחרוזות חדשות; נכנסים ל־i18n בשלב 10.

**השדות שנוספים אחר כך, כל אחד בשלב שקורא אותו:**

| שדה | על | נוסף בשלב | מי קורא |
|---|---|---|---|
| `familyIds` (חריגים בלי קידומת: `scales` …, ‏`g-bass`) | `CourseEntry` | 3 | `familyOwner` |
| `touch: 'velocity' \| null`, ‏`notMeasured: 'piano' \| 'guitar' \| 'bass' \| 'drums' \| 'sung'` | `InstrumentDef` | 3 | `pianoTouch` (touch.ts:109: היום רק guitar ו־bass מוחרגים; ‏sax: ‏`touch: null` → ‏`pianoTouch` = false, SAX v9), ‏`notMeasuredLine` |
| `inTuneInst`, ‏`inNeckInstrument`, ‏`inHeadInstrument`, ‏`inDrillCreatorInst`, ‏`inPartnerInstrument` | `InstrumentDef` | 5 | ה־unions של 4.4 |
| `playbackGames`, ‏`channel`, ‏`drills` | `CourseEntry` | 5 | `PlaybackInst`, ‏`RiffInstrument`, ‏`ChannelCourse`, ‏`DrillCourse` |
| `speedKey: 'piano' \| 'guitar' \| 'bass' \| null` | `InstrumentDef` | 5 | `tierBounds`, ‏`stages` (הטבלאות נשארות שם) |
| `areas`, ‏`placementSkills` (ids) | `CourseEntry` | 2 | `COURSE_AREAS`, ‏`COURSE_PLACEMENT_SKILLS` |
| `daSource: 'matrix' \| 'vocal' \| null`, ‏`sung: 'voice' \| 'ear'` | `CourseEntry` | 7 | `DA_COURSES`, ‏dailyPlan.ts:365, ‏`sungRule` |
| `styles: { readonly [S in StyleId]: 'canMain' \| 'addOnOnly' \| Na }` (`import type { StyleId }`) | `CourseEntry` | 7 | `stylesFor`, ‏`normFocus` |
| `mono: MonoProfile` (`import type { MonoProfile }`, מ־SAX) | `InstrumentDef` | SAX שלב 4 | `monoNotes` |
| `playback: { sampleSet: string } \| 'piano-fallback'` | `InstrumentDef` | SAX שלב 4 (הקורא הראשון: ניתוב הצליל של sax, SAX-LEGAL-2) | `audio/` |
| `level: 'own' \| 'course' \| 'none'`, ‏`levelKey: string \| null` (5.6.1, ‏5.6.7) | `CourseMode` | 14 | `courseLevel` לכל מצב, `course_levels`, מבחן הרמה, מפת הכישורים |
| `modes?: readonly string[]` (5.6.2) | `FamilyDef` (בקטלוג, לא ברישום) | 14 | `modeFamilies`, קבוצת הרמה של כל מצב |
| (לא נוספים ב־R1) `notation`, ‏`levelTest`, ‏`axes` / ‏`styles` של מצב | | R5 / R7 (הרמה לכל מצב: 5.6, שלב 14) | |

### 4.2 הרישום ההתחלתי: כל שדה, הערך של היום והמקור

| שדה | ear | voice | keys | guitar | bass | drums | מקור היום |
|---|---|---|---|---|---|---|---|
| סדר | 1 | 2 | 3 | 4 | 5 | 6 | courses.ts:41 (`COURSES`), :50 |
| מצבים (הראשון = main) | ear | voice | **piano**, organ | **guitar** | **electric**, upright | kit | חדש (סעיף 5) |
| כלי ה־main | — | voice | piano | guitar | bass | drums | testPlacement.ts:24 (`instrumentOfCourse`; voice → null שם) |
| `storedAs` של ה־main | — | null | piano | guitar | bass | drums | drills/types.ts:387 |
| קידומות | — | `v-` | `k-` + 10 בלי קידומת | `g-` (כולל `g-bass`, ראו B1) | `b-` | `d-` | סעיף 2.2.1 |
| `testCourse` | **false** | true | true | true | true | true | testPlacement.ts:23 (`TestCourse`: ‏**אין `'ear'`**) |
| `topTier` | **8** | 7 | 8 | 8 | 8 | 8 | drills/tiers.ts:33 (`course === 'voice' ? 7 : 8`; ‏`'ear'` → 8) |
| `daSource` | null | vocal | matrix | matrix | matrix | null | dailyAllocation.ts:14 + dailyPlan.ts:364–365 |
| `sung` | **ear** | voice | **ear** | **ear** | **ear** | **ear** | sungRule.ts:38–41 (כל מה שאינו voice → ear, כולל null) |
| `styles.classical` | canMain | canMain | canMain | canMain | Na | Na | styles.ts:35 (`MAIN_STYLES`), :48 |
| `styles.jazz` | canMain ×6 | | | | | | styles.ts:43 |
| `areas` | `COURSE_AREAS` | | | | | | courses.ts:54 |
| `placementSkills` | `COURSE_PLACEMENT_SKILLS` | | | | | | courses.ts:70 |
| `INSTR` (מחרוזת → קורס) | | | keys, piano | guitar | bass | drums | courses.ts:85 |

**החריגים של D4** (`familyIds`, בקובץ אחד, שלב 3):
- `'g-bass'` → **היום** guitar בשלושה מסווגים ו־bass ב־`instrumentOf`. בעלים אמיתי: bass. ‏R1 משמר (`gBassAsGuitar`).
- משפחות הפסנתר בלי קידומת → keys / piano: `scales`, ‏`arpeggios`, ‏`cadences`, ‏`fingers`, ‏`control`, ‏`advanced`, ‏`harris`, ‏`voicings`, ‏`jazz`, ‏`accomp` (10).
- `'custom'`, ‏`'transcribe'`, ‏`'licks'` → אין בעלים. **היום** keys / piano ברוב המסווגים (`unownedAsKeys`).

**משפחות המצבים** (מקור אחד, בלי רשימה שנייה):
- **upright:** המשפחות עם `FamilyDef.upright === true` (bass.ts:3189, שש המשפחות `b-up-*`). בדיקה: קבוצת `b-up-` = קבוצת הדגל (CR-MODE-4).
- **organ:** `k-organ` (colorDrills.ts:829, ‏11 רמות של ליווי באורגן).
- **ukulele:** לא נרשם ב־R1 (אין משפחה; סעיף 5.4).

**צליל:** אין שדה `playback` ב־R1 (נוסף בשלב 4 של SAX, נספח ב). כל בס מנגן היום דגימות pizz של קונטרבס (audio/piano.ts:583–591). ‏`upright` ב־piano.ts:53 הוא **פסנתר** upright (SettingsScreen.tsx:1197, "Pianos"), לא בס. טיוטה 1 בלבלה ביניהם.

### 4.3 הפונקציות

```ts
// src/engine/registry/owner.ts (new). Imports: ./index, and whole-statement `import type { … }` only (CR-IMPORT-1).
type KeyInst = IdsIn<'inKeyInstrument'>;   // not keyMastery's KeyInstrument (nit 2 of round 3)
type Fam = { family: string };
type Item = { family: string; itemId: string };
/** The true owner, from the registry. null = no owner (custom, transcribe, licks). b-up-* → { course: 'bass', instrument: 'bass' }
 *  (the owner instrument is the STORED one; the upright mode is a reading of the settings, modeOf). */
export function familyOwner(x: Fam): { course: CourseId; instrument: InstrumentId } | null;
// Phase 1 (step 3): one overload per legacy view, each with today's exact return type (D4, KNOWN_GAPS)
export function familyOwner(x: Fam, o: { legacy: 'courseOfFamily' }): CourseId;                       // snapshot.ts:178
export function familyOwner(x: Item, o: { legacy: 'itemCourse' }): CourseId | null;                   // badgeCtx.ts:71 (lick:, tx:)
export function familyOwner(x: Fam, o: { legacy: 'instrumentOf' }): KeyInst | null;                  // keyMastery.ts:71
export function familyOwner(x: Fam, o: { legacy: 'instOfFamily' }): 'piano' | 'guitar' | 'bass' | 'drums'; // offerLevel.ts:255
/** null = the course has no predicate (DRILL_PREFIX has no ear / voice key today: voice counts vocal levels). */
export function familyOwner(x: Fam, o: { legacy: 'drillPrefix'; course: CourseId }): boolean | null;  // courseStart.ts:158–165
export function familyOwner(x: Item, o: { legacy: 'evenCv' }): boolean;                               // progress.ts:1159 (lick: skipped)
export function familyOwner(x: Fam, o: { legacy: 'gameKey' }): boolean;                              // gameKeys.ts:28, [kgbv]
export function familyOwner(x: Fam, o: { legacy: 'gameTitle' }): string | null;                      // gameKeys.ts:110 ([kgbv] after step −1)
export function familyOwner(x: Fam, o: { legacy: 'gameVerified' }): string | null;                   // verifiedContent.ts:291 ([kgbv] after step −1)
// Two views, because today they disagree (S10 of round 3): lick:enc-x:sax:0 → null, licks:phrase:sax → 'sax' (raw segment).
export function phraseItem(itemId: string): KeyInst | null;                                          // keyMastery.ts:81 phraseInstrument
export function phraseSkill(skill: string): string | null;                                           // keyMastery.ts:83 skillInstrument (unchecked segment)
export function drillInstrument(d: { spec: { family: string; instrument?: string } }): InstrumentId | null; // spec.instrument ?? owner
export function courseEntry(c: CourseId): CourseEntry;      // mustCourse inside
export function instrumentDef(i: InstrumentId): InstrumentDef;
/** D8. The settings a mode can be read from. */
export type ModeSettings = { readonly bassTuning?: string; readonly tuning?: string; readonly saxType?: string };
/** One reader per SettingKey (round 5; SAX v12): bassTuning through bassTuningOf (progress.ts:765), never the raw field,
 *  because the legacy `tuning` key still holds 'upright' for some learners; saxType as stored (SAX 8.2 keeps it in sync). */
export const SETTING_READERS: { readonly [K in SettingKey]: (s: ModeSettings) => string | undefined };
/** The first mode in modes[1..] whose fromSetting.values holds its key's reading; else modes[0] (the main). */
export function modeOf(c: CourseId, s: ModeSettings): CourseMode;
export function unfrettedBass(bassTuning: string | undefined): boolean;   // 'upright' | 'bass-fretless' (today's track gate)
/** D5: the only fallbacks, at the boundary, each named. */
export const BOUNDARY_DEFAULTS: { phraseWireDefault: 'piano'; activeCourseDefault: 'ear'; … };
```

**תצוגות ה־legacy** (שלב 3, ‏B1): כל מסווג של 2.2.1 קורא את ה־overload שלו, ומקבל **בדיוק** את התשובה של היום, בטיפוס של היום (בלי casts). שלוש מהן **לפי פריט**, לא לפי משפחה: ‏`itemCourse` (קריאת המקטע של `lick:` ו־`tx:` עוברת ל־owner.ts, כחלק מהתצוגה הזו), ‏`evenCv` (מדלג על `lick:`), ו־`drillPrefix` (predicate לכל קורס; **`null` ל־ear ול־voice**, שאין להם predicate היום; **רק בשלב 3**, לא בשלב 6). ‏`gameTitle` / ‏`gameVerified` מחזירים את שם המשחק כשה־regex תופס אותו, ו־null אחרת; אחרי שלב −1 ה־regex הוא `[kgbv]`. ‏**`phraseItem` ו־`phraseSkill` הן שתי תצוגות**, כי היום הן עונות אחרת לאותו כלי לא מוכר; ‏`licks:phrase:sax` נכנס לזהב חלק 1.

**`drillInstrument` וערך שמור** (S8 של סבב 4): ‏`spec.instrument` מחזיק `storedAs` (‏`'bass'`, ‏`'sax'`). הפונקציה מחזירה את **השורה הראשית** שה־id שלה שווה לערך (`MainRowOk` מבטיח שיש בדיוק אחת): ‏`'sax'` → ‏`'sax'`, לעולם לא `'tenor'`, ו־`'bass'` → ‏`'bass'`, לעולם לא `'upright'`. הסוג נקרא מההגדרות (`modeOf(c, settings)`, ‏D8): ‏upright דרך `SETTING_READERS.bassTuning` (= ‏`bassTuningOf`), והטנור דרך `SETTING_READERS.saxType`. ‏`modeOf` לא משתנה כש־sax נרשם: רק נתונים.

**הגבול של ה־registry:** owner.ts לא קורא את הקטלוג. **משפחות המצב** (`modeFamilies(mode)`) נמצאות ב־`engine/drills/plan.ts`, ליד `families`, ונגזרות מ־`FamilyDef.upright` (bass.ts:3189) ומ־`k-organ`.

**שני באגי משחקי הקול מתוקנים לפני הכול, בשלב −1** (‏`voiceGameVerified`, ואחריו `voiceGameTitle`; כל אחד commit משלו, גלוי לבעלים; סעיף 9). **אחר כך, כל פער לבד, בשלב 13** (צעד גלוי לבעלים, עם בדיקה משלו ועדכון זהב מאושר; ש9): ‏`gBassAsGuitar` → ‏`voiceAsKeysInSnapshot` → ‏`voiceAsPianoInHub` → ‏`unownedAsKeys` → ‏`transcribeAsPianoEvenness` → ‏`lickItemByIdSegment`. בכל צעד המסווג עובר מ־`legacy` ל־`familyOwner(x)`, וה־KNOWN_GAP נמחק מ־R3 באותו commit.

**איך בדיקות אחרות מוחלפות:**
- `isBassDrill` (‏×2), ‏`isBass`, ‏`isBassFamily`, ‏`isBassTechDrill` → `instrumentDef(drillInstrument(d)).storedAs === 'bass'`.
- `isGuitarDrill` → `kind === 'strings-on-neck'` (השם נשאר, עם הערה).
- `pianoTouch` → `touch === 'velocity'` (sax: ‏`touch: null` → false; היום touch.ts:109 מחריג רק guitar ו־bass). ‏`generateRaw` → `switch (kind)` עם `assertNever`.
- path.ts:887 (`f.instruments.includes(…) ? … : 'bass'`) → `mustInstrument` על `FamilyDef.instruments` (שלב 4), בלי ברירת מחדל.
- **רשימות ה־regex של 2.2.2** נבנות מ־`COURSE_IDS` (‏+ `LEGACY_JAZZ` איפה שיש `jazz` היום), ו־`SESSION_COURSES` **נשאר מערך מילולי בסדר של היום**, שנבדק כקבוצה שווה ל־`COURSE_IDS` (`LITERAL_LISTS`, 2.2.3); ‏`'sax'` נוסף **בסוף**, כי בדיקת ה־parity משווה את טקסט ה־regex לזה של השרת (SAX v9). רשימות הכלל של 2.2.3 נגזרות מ־`COURSE_IDS`. שלב 4.

### 4.4 כל union, ואיך הוא נגזר

`IdsIn<F>` = **מפתחות ה־union** (`storedAs ?? id`, ‏D7) של הכלים שהדגל שלהם true. ‏`CourseWith<F>` = הקורסים שהדגל שלהם true. שניהם מוגדרים בקטע של 4.1 (שם עם הדגלים של שלב 1; שאר הדגלים נוספים בשלב 5, באותה צורה).

| # | union | היום | נגזר | הערה |
|---|---|---|---|---|
| 1 | `KeyInstrument` | piano, guitar, bass, voice | `IdsIn<'inKeyInstrument'>` | voice: ‏`storedAs` null, אבל יש לו מפת מפתחות. נבדק ב־4.1 |
| 2–4, 10 | `LadderInst` ×2, ‏`TierInst`, ‏`SubInst` | piano, guitar, bass | `IdsIn<'inLadderInst'>` | נבדק ב־4.1 |
| 5 | `TuneInst` | guitar, bass | `IdsIn<'inTuneInst'>` | |
| 6 | `NeckInstrument` | guitar, bass, violin, viola, cello | **לא נגזר.** טיפוס של טבלת הכיוונים | violin / viola / cello אינם כלים ברישום. בדיקת הכלה: `IdsIn<'inNeckInstrument'>` ⊆ `NeckInstrument` |
| 7 | `HeadInstrument` | piano, guitar | `IdsIn<'inHeadInstrument'>` | |
| 8 | `PlaybackInst` | keys, guitar, bass | `CourseWith<'playbackGames'>` | **מזהי קורס** |
| 9 | `LickInstrument` | piano, guitar, bass, voice | `IdsIn<'inLickInstrument'>` | נבדק ב־4.1 |
| 11 | `PieceInstrumentId` | piano, guitar | `NonNullable<Defs[InstrumentId]['piece']>` | **מהנתונים**; נבדק ב־4.1 |
| 12 | `RiffInstrument` | bass, guitar, keys | `CourseWith<'playbackGames'>` | **מזהי קורס**; אותה קבוצה כמו 8 |
| 13 | `ChannelCourse` | keys, guitar, bass, drums | `CourseWith<'channel'>` | |
| 14 | `TestCourse` | keys, guitar, bass, drums, voice | `CourseWith<'testCourse'>` | נבדק ב־4.1 |
| 15 | `InstrumentId` (partner) | piano, guitar, bass, drums, voice | `IdsIn<'inPartnerInstrument'>` | |
| 16 | `ItemInput` | keys, guitar, sung, drums | `Defs[InstrumentId]['itemInput']` | **מהנתונים**; בס → `'guitar'` בשורה; נבדק ב־4.1 |
| 17 | `DrillInst` | piano, guitar, bass, drums | `HubInst` | נבדק ב־4.1 |
| 18 | `DrillCourse` | keys, guitar, bass, drums | `CourseWith<'drills'>` | לא מיוצא היום |
| 19–20 | `Inst` (DrillCreator, ‏SoloChorus) | piano, guitar, bass | `IdsIn<'inDrillCreatorInst'>` | לא מיוצאים היום |
| — | `HubInst` / ‏`Instrument` | piano, guitar, bass, drums | `HubInst` | נבדק ב־4.1 |

**כל שורה** מקבלת `Equals<נגזר, היום>` ב־`tests/registryTypes.test.ts` (CR-TYPE-2; **שלושת ה־unions הלא מיוצאים**, ‏`DrillCourse` ו־`Inst` ×2, **מיוצאים בשלב 5** כדי שהבדיקה תוכל לייבא אותם); ‏`NeckInstrument` מקבל בדיקת הכלה. **CR-FLAGS-1** (זמן ריצה) מפרט, לכל דגל ולכל שדה ערך (`piece`, ‏`itemInput`, ‏`storedAs`), את המזהים ואת הערכים בדיוק, כי `Equals` על ה־union לא רואה ערך שזז בין מזהים.

## 5. מצבים בתוך קורס

### 5.1 מה זה מצב

- **מצב = כלי אחר בתוך אותו קורס.** אותו קורס, אותה ליגה, אותו רצף ([[everything-connects]]). **הרמה:** בבס **לכל מצב רמה ומבחן רמה משלו** (B7, 5.6); העוגב תצוגה בלבד, ואלט וטנור בסקסופון רמה אחת (5.6.1). ~~אותו מסלול, אותה רמת קורס~~ (טיוטות 1–6; בוטל ב־B7).
- **מה לא משתנה:** ids של פריטים ומשפחות; ההתקדמות שנצברה. פריט קונטרבס היה ונשאר `b-up-…`.
- **אין נעילה** ([[style-focus]]).

### 5.2 מאיפה המצב נקרא (B4)

**היום אין שדה "מצב", אבל יש `bassTuning`**, והוא כבר קובע את רוב ההתנהגות של הקונטרבס. ‏`bassTuning` מסונכרן (הוא לא ב־`DEVICE_SETTINGS`, progress.ts:645), חד־ערכי, ונקרא דרך `bassTuningOf` (progress.ts:765).

**ההחלטה (D8):** ‏**מצב הבס נגזר מ־`bassTuningOf(settings)`** (‏`SETTING_READERS.bassTuning`; ‏`modeOf('bass', settings)`) (progress.ts:765: ‏`bassTuning`, או `tuning` הישן כשהוא כיוון בס), ולא נשמר שדה חדש ב־R1. **לעולם לא `settings.bassTuning` ישירות:** לחלק מהלומדים `'upright'` עדיין יושב במפתח הישן `tuning`, וכך היום קוראים Drills.tsx:116 ו־:3298:
- `bassTuning === 'upright'` → מצב **upright**.
- כל ערך אחר (כולל `'bass-fretless'`) → מצב **electric**. ‏`modeOf` נשאר **דו־ערכי** (D8, ‏CR-MODE-2).
- **התצוגה נגזרת בנפרד** (D14, החלטה ולא שאלה; ש17): ב־`ui/courseView.ts`, ‏`bassModeLabel(bassTuningOf(s))` → `'electric' | 'upright' | 'fretless-track'`. ללומד fretless: **"בס fretless · כולל מסלול הקונטרבס"**, בלי כפתור דולק נוסף. זה מצב **תצוגה**, לא מצב שלישי ב־`CourseMode`.
- **שער מסלול הקונטרבס נשאר כמו היום**, ונפרד מהמצב: `unfrettedBass(bassTuning)` = ‏`'upright'` או `'bass-fretless'`. כך בסיסט fretless ממשיך לקבל את המסלול, והזהב לא זז.

**איזו התנהגות קוראת איזה שדה** (היום, ואחרי R1):

| התנהגות | file:line | קורא היום | אחרי R1 |
|---|---|---|---|
| מסלול הקונטרבס בדרך הקורס | ladderFacts.ts:61 | `bassTuning ∈ {upright, bass-fretless}` (הקורא מעביר `bassTuningOf`) | `unfrettedBass(bassTuningOf(s))`, אותו דבר |
| ה־strand של הקונטרבס במבחן הרמה | Drills.tsx:3298 → ‏`strandsFor` (drills/levelTest.ts:692) | אותו תנאי | `unfrettedBass(bassTuning)` |
| רמת האינטונציה ב־fretless (`b-ext` 8) | plan.ts:48–53 (`isFretlessBass`: ‏`tuningById(...).fretted === false`) | כיוון לא משורג (fretless או upright) | ללא שינוי (קורא את הכיוון) |
| 24 שריגים במקום 21 | drills/bass.ts:77 (`maxF`) | `tu.id === 'upright'` בלבד | ללא שינוי (קורא את הכיוון של ה־drill) |
| משפחות `b-up-*` ב־Drills | plan.ts:22 (`families`) | **תמיד גלויות** | ללא שינוי |
| צליל הבס | audio/piano.ts:583–591 | דגימות pizz של קונטרבס לכל בס | ללא שינוי |
| **המצב על האריח ובמסך הראשון** | — | — | `modeOf('bass', s)` (דרך `bassTuningOf`): ‏upright רק כשהכיוון `'upright'`; **התווית:** `bassModeLabel` (fretless → ‏`'fretless-track'`, D14) |

**מצבי קלידים:** לעוגב אין הגדרה. ב־R1 הוא **תצוגה בלבד** (שורת "כולל" על האריח ותחנה בפותחן); אין לו מצב "נבחר". **ש12 הוחלט (B8):** מצב נשמר רק דרך הגדרות הכלי (בבס: `bassTuning`), בלי שדה `courseModes`; לעוגב אין מצב נבחר.

### 5.3 ה־UI: לראות מיד שהקורס כולל מצבים (B3)

**על האריח של הקורס** (`ui/CourseSwitcher.tsx`, בחירת הקורסים ב־`ui/Onboarding.tsx`, רשימת הקורסים ב־`ui/SettingsScreen.tsx`):
- שורה שנייה קטנה מתחת לשם: **"בס · כולל קונטרבס"** / **"Bass · includes double bass"**; ‏"פסנתר וקלידים · כולל עוגב".
- סמל קטן של המצב ([[icon-language-paper]]) **לצד המילים, לא במקומן** (D15: מילים + סמל).
- `aria-label` כולל את המצבים.

**במסך הראשון של הקורס** (`CourseStartHero` ב־`ui/CourseStart.tsx`, ופותחן הקורס `COURSE_OPENERS`):
- שורה אחת **"בקורס הזה"** עם שני כפתורים קטנים: "בס חשמלי" · "קונטרבס". הנבחר מסומן לפי `modeOf`. **מה קורה בלחיצה (B8, ש13 (א)):** הכלי מתחלף מיד, בלי שאלת אישור, ואפשר לחזור (5.6.6).
- **בקלידים** (העוגב תצוגה בלבד, 5.2): **אין כפתורי בחירה.** שורה אחת "בקורס הזה: גם ליווי באורגן", שפותחת את משפחת `k-organ` ב־Drills.
- בפותחן: **תחנה אחת** ב־`road.stations` לכל מצב שאינו main (D15).
- כפתורים קטנים ונקיים ([[minimal-app-buttons]], [[mature-clean-ui]]); מסך אחד בטלפון ([[exercise-fits-one-screen]]).

**לא משנים:** את שם הקורס או את ה־id.

### 5.4 כלל לרישום מצב

מצב נרשם כשיש לו **משפחה אחת לפחות משלו, עם רמות מאומתות** ([[only-verified-theory]]). זה הכלל, בלי חריגים:
- **upright:** שש משפחות. נרשם.
- **organ:** `k-organ`, ‏11 רמות. **נרשם** (טיוטה 1 אמרה שהוא עומד בכלל ובכל זאת השאירה אותו בחוץ; זה תוקן). "Hammond" במילים רק כשיש משפחת Hammond (drawbars, ‏Leslie): ש5.
- **ukulele:** אין תוכן. לא נרשם. **כשיירשם:** משפחות משלו `g-uke-*` (B9, ש4), ועוד משפחות גיטרה שעובדות בכל כיוון, ורמה משלו כמו הקונטרבס (5.6.1).

### 5.5 סקסופון: אלט וטנור

השאלה "קורס אחד או קורס לכל סוג" נענית **במקום אחד: SAX Q17** (שם ההמלצה: קורס אחד). המודל כאן תומך בה: `sax` עם מצבים `alto` ו־`tenor`, משפחות משותפות (גובה כתוב), והמצב קובע את הכלי (טרנספוזיציה, `MonoProfile`, צליל). שורות הכלי (SAX v9): **`'sax'`** (אלט, השורה הראשית) ו־`'tenor'` (`variantOf: 'sax'`), שתיהן `storedAs: 'sax'`; המצבים `alto` (‏`fromSetting: null`, ה־main) ו־`tenor` (‏`{ key: 'saxType', values: ['tenor'] }`), נקראים דרך `SETTING_READERS.saxType` (SAX v12).

### 5.6 רמה לכל מצב: בס וקונטרבס (B7, ‏B8; החלטת הבעלים 2026-12-05)

**ההחלטה:** מי שלומד גם בס חשמלי וגם קונטרבס **נמדד בנפרד בכל אחד**. פיצול הקורס מותר. התרגילים באים **ממקור אחד**, ומתויגים לפי מצב (bass / upright). זה **מחליף** את ההמלצה של ש1 ("רמה אחת לקורס") ואת ההמלצה של ש11 ("upright: ה־strand של היום"). **הבחירה כאן (D20): קורס אחד עם שתי רמות.** ב־ש13 הבעלים בחר החלפה בתוך הקורס, ולא שני אריחים; הרמות נפרדות, ולכן פיצול נשאר אפשרי בלי לשנות נתונים.

#### 5.6.1 אילו מצבים מקבלים רמה משלהם
שדה חדש ב־`CourseMode` (שלב 14): **`level: 'own' | 'course' | 'none'`** (D21).

| קורס · מצב | `level` | למה |
|---|---|---|
| bass · electric | `own` | B7 |
| bass · upright | `own` | B7: כלי אחר בטכניקה (כיוון, 24 שריגים, ‏arco, אינטונציה בלי שריגים) |
| keys · piano | `course` | אין מצב שני שנמדד |
| keys · organ | `none` | תצוגה בלבד (5.2): ‏`k-organ` היא משפחה בתוך קלידים, על אותה מקלדת, ונספרת ברמת הקלידים. אם יבוא מצב Hammond נבחר (ש5, ‏D19), שואלים שוב |
| guitar · ukulele (כשיירשם, 5.4) | `own` | **אותו דפוס כמו הקונטרבס:** כלי אחר עם משפחות משלו `g-uke-*` (B9) |
| sax · alto / tenor (SAX שלב 4) | `course` | **רמה אחת**, לפי SAX Q17 (קורס אחד, גובה כתוב, אותן אצבעות). **SAX לא משתנה** |

- **הכלל:** מצב מקבל `own` כשהוא **כלי אחר בטכניקה** (לא רק בצליל או בטרנספוזיציה) ויש לו לפחות משפחה מאומתת אחת משלו (5.4). ‏`own` במצב שאינו main מחייב `fromSetting` (מצב שנמדד נקרא מהגדרה), וקורס עם מצב `own` אחד מסמן `own` גם את ה־main; ‏`VariantOk` בודק ב־`tsc`.
- **ברירת המחדל** `course`. היום רק בס משתנה; יוקללה כשיירשם.

#### 5.6.2 מקור אחד, תיוג לפי מצב
- **שדה חדש ב־`FamilyDef`** (בקטלוג; הרישום לא קורא את הקטלוג, 4.3): **`modes?: readonly string[]`**. חסר = משותפת לכל מצבי הקורס.
- **בס:** שש המשפחות `b-up-*` (היום `upright: true`, ‏bass.ts:3189) ← `modes: ['upright']`. משפחות **של בס חשמלי בלבד** (למשל slap, פיק) ← `modes: ['electric']`. **הרשימה הזו עוד לא נבדקה:** ביקורת תוכן בשלב 14, שורה לכל משפחה עם סיבה; עד אז כל משפחה שאינה `b-up-*` משותפת.
- **ids לא משתנים** (B6): פריט משותף הוא אותו id בשני המצבים. ההבדל הוא רק **איפה נשמרת המדידה** (5.6.3).
- **נראות (B9, ש2):** `b-up-*` גלויות ב־Drills לכל בסיסט, כמו היום. מה שנספר לרמה נקבע לפי המצב שבו ניגנו, לא לפי הנראות.
- **fretless** (D14): במצב electric, ושער מסלול הקונטרבס (`unfrettedBass`, 5.2) נשאר. ביצועים שלו במסלול הקונטרבס נספרים **לרמת electric**, כמו היום. **קבוצת הרמה של electric** = משותפות + `electric` + (`b-up-*` רק כש־`unfrettedBass`); **של upright** = משותפות + `upright`.

#### 5.6.3 המדידה: כל ביצוע שייך למצב שבו נוגן (D22)
- **ביצוע נושא את המצב:** `RecTake.mode` (חדש, רשות) = `modeOf('bass', settings)` ברגע הנגינה. חסר = ה־main (כך כל ביצוע ישן).
- **הרשומה (כלל אחד, בלי תלות במשפחה):** ביצוע ב־main (electric) נשמר **במקום של היום** (`drillItems[id]`), ולכן ללומד בס חשמלי לא זז כלום. ביצוע בכל מצב אחר נשמר ב־**`drillItems[id].byMode.<mode>`** (אותה צורה), **גם בפריט `b-up-*`**: קונטרבסיסט שמנגן `b-up-*` כותב ל־`byMode.upright`. המשמעות של המקום הרגיל היא תמיד "main", לעולם לא "תלוי במשפחה".
- **השייכות לרמה נקבעת רק בקריאה**, מקבוצת הרמה של המצב (5.6.2), שכבר כוללת את החריגה של `unfrettedBass`. הכתיבה לא מחליטה כלום על רמה.
- **ביצוע במצב שהמשפחה לא שייכת לקבוצת הרמה שלו** (בסיסט משורג, **בלי** `unfrettedBass`, שמנגן `b-up-*` ב־Drills): נרשם במקום הרגיל (המצב שבו נוגן = electric), נותן XP ודקות, **ולא נספר לאף רמה**, כי קבוצת הרמה של electric לא כוללת `b-up-*` בלי `unfrettedBass`. **fretless** (`unfrettedBass`) שמנגן `b-up-*`: אותו מקום, **ונספר לרמת electric** (5.6.2). אם היום ביצוע כזה נספר לרמת הבס, זה שינוי: **לבדוק בשלב 14 מול הזהב ולהצהיר**.
- **ביצועים ישנים:** אין משתמשים פעילים ([[no-active-users]]), ולכן **אין הגירה**. מה שנצבר נשאר ב־main, ו־`b-up-*` הולכות לקונטרבס. מוצהר ברשימת השינויים של שלב 14.

#### 5.6.4 הרמה, מבחן הרמה והמסלול
- **הרמה:** `courseLevel` (progressModel.ts:182) רץ **לכל מצב עם `own`**, על התחומים שנגזרים מקבוצת הרמה של המצב ומהרשומות שלו. הסולם Level 0–8 וההגדרה "רמה = הפריטים הקשים שנוצחו" לא משתנים ([[promotion-not-full-bars]]).
- **מקום שמראה מספר אחד לקורס** (האריח, כרטיס הקורס, הפותחן): **רמת המצב הפעיל**, עם שם המצב ("קונטרבס · Level 2").
- **מבחן רמה לכל מצב:** המבחן רץ **במצב הפעיל**. ‏`strandsFor(…, { upright })` (levelTest.ts:692) כבר מקבל את הדגל: במצב upright הרצועות המשותפות ומסלול הקונטרבס; במצב electric כמו היום (מסלול הקונטרבס רק ל־fretless). התוצאה נכתבת **רק** לרשומות של אותו מצב; מבחן במצב אחד לא מזיז את רמת השני. ‏[[level-test-rules]] לא משתנים.
- **מזהה הסשן של מבחן במצב שאינו main** מקבל מקטע מצב (`test-bass.upright-c-…`). הדקדוק שייך ל־SPEC-TEACHER-VIEW §4.2, וה־regex של `toneturn_test_of` משתנה באותו migration (5.6.7). **צורת ההחזרה:** `course` נשאר `'bass'` (ה־join של teacher-view-1 על `course` לא משתנה), ו**עמודה שלישית חדשה `mode`** (`null` ל־main, `'upright'` לקונטרבס). התאום ב־TS (`tvSessionIds.test.ts`) מתעדכן באותו שלב.
- **המסלול:** סולם הרמות של **המצב הפעיל**: צעדים משותפים וצעדי המצב, מסומנים לפי הרשומות של המצב. החלפת מצב מחליפה את מה שמסומן, ולא מוחקת כלום ([[never-lose-progress]]). התוכנית היומית והאימון בונים מהמצב הפעיל.
- **מפת הכישורים:** אותם צירים בשני המצבים, מחושבים בנפרד.

#### 5.6.5 מה נשאר לפי קורס
- **XP, דקות, רצף וליגה: לפי קורס.** ה־XP של שני המצבים נכנס ל־XP השבועי של `bass` (`weeklyCourseXp`, ‏courseSocial.ts:85); ליגה אחת עם פירוט לפי קורס ([[leagues-per-course]]); הרצף משותף לכל האפליקציה, כמו היום.
- **עליית רמה:** אירוע לכל מצב (`levelUpsFor` עם `mode`), עם שם המצב בכרטיס ובפרס. **תגים שקשורים לרמה:** לכל מצב בנפרד; הנוסח ב־SPEC-BADGES (5.6.8).
- **סגנונות** (`styles`, ‏`styleFocus`): לפי קורס, משותפים לשני המצבים.

#### 5.6.6 ה־UI (B8)
- **במסך הראשון של הקורס:** שני הכפתורים של 5.3 ("בס חשמלי" · "קונטרבס"). **לחיצה מחליפה את הכלי מיד**, בלי חלון אישור: "קונטרבס" כותב `bassTuning: 'upright'`; "בס חשמלי" מחזיר את `bassTuningLast`. אין מה לאבד, כי הרמות נפרדות. אחרי ההחלפה שורה קטנה אחת: "עברת לקונטרבס. הרמה בבס החשמלי נשמרת".
- **`bassTuningLast`** (D23): הגדרה מסונכרנת חדשה, הכיוון האחרון שאינו `'upright'` (fretless ו־5 מיתרים נכללים: הם כיוונים של electric), נכתבת בכל שינוי כיוון, גם בהגדרות הכלי. **הפעלה ראשונה:** אם חסר, ‏`'bass'`, גם ללומד שכבר נמצא ב־upright. ‏`bassTuning` נשאר מקור האמת למצב (D8).
- **בהגדרות הכלי:** בחירת `upright` שם = אותה החלפה בדיוק.
- **במפת הכישורים:** **שתי הרמות זו ליד זו, הפעילה מודגשת** (מסגרת וצבע מלא; השנייה בטון חלש, בניגודיות קריאה, [[readable-contrast]]). לחיצה על השנייה מראה את הצירים שלה **לצפייה בלבד**; החלפת הכלי רק במסך הראשון ובהגדרות. מצב שלא נוגן: "עוד לא נמדד", לא 0 ([[no-discouraging-zeros]]).
- **על האריח:** "בס · כולל קונטרבס" (D15), עם רמת המצב הפעיל.
- כפתורים קטנים ונקיים, מסך אחד בטלפון ([[minimal-app-buttons]], [[exercise-fits-one-screen]]).

#### 5.6.7 מה הרישום שומר, ומה נשמר מחוצה לו
- **ברישום:** `CourseMode.level` ו־**`CourseMode.levelKey`** (מפתח האחסון: `null` ל־main, `'bass.upright'` לקונטרבס). ‏`modeLevelKeys(c)` נגזר מהם. המחרוזת `'bass.upright'` לא מופיעה מחוץ לרישום (ratchet חדש ב־R3), **חוץ מ־`supabase/migrations/`, ‏`tests/sql/` ו־`tests/`**, שפטורים מה־ratchet. ‏`courseLevelsPayload` עובר מחתימה לפי `CourseId` לחתימה לפי **מפתח רמה** (`CourseId | levelKey`), ו־`modeLevelKeys(c)` מזין אותו.
- **מחוץ לרישום:** ‏`FamilyDef.modes` בקטלוג; ‏`RecTake.mode` ו־`byMode` ב־progress; ‏`bassTuningLast` בהגדרות.
- **השרת:** ‏`toneturn_profiles.course_levels` מקבל מפתח **`bass.upright`** לצד `bass` (= electric, אותה משמעות כמו היום). ‏`toneturn_clean_course_levels` ו־`toneturn_test_of` מתעדכנים ב־migration חדש, אחרי של SAX, עם dry-run בטרנזקציה ו־`rollback` כמו 6.1.1; ‏CR-SERVER-1 מקבל את הציפייה.
  - **הניקוי היום** (20270109010000, שורה 80) מסנן `e.key in ('ear','voice','keys','guitar','bass','drums')`, ולכן **מפיל בשקט** `bass.upright`. ה־migration מוסיף את המפתח **במפורש** לרשימה (לא regex רופף), עם מגבלות הבס (top 8). פונקציית הקיצוץ גנרית לכל רשומה, ו־7 מפתחות נכנסים ב־12 288 / 16 384 בתים: בלי שינוי שם.
  - **`toneturn_test_of`:** היום `returns table (course, complete)` (teacher_view_0, שורה 82). ‏`create or replace` לא מוסיף עמודה (42P13), ולכן ה־migration עושה **`drop function` ואז `create`**, ומחזיר את ה־`revoke all … from public, anon, authenticated` ואת ה־grant של היום.
  - **התאום בלקוח:** ‏`TEST_SESSION_RE`, ‏`testOf` ו־`testSessionId` (src/engine/sessionIds.ts:23-34) מקבלים את דקדוק המקטע `[a-z]+(\.[a-z]+)?`, ו־`testOf` מחזיר גם `mode`. השרת והתאום מקבלים **בדיוק אותה קבוצת מזהים** (CR-LEVEL-5, ‏tvSessionIds.test.ts). הקוראים שבונים עובדות מבחן לפי קורס (progress.ts:997, ‏:1046) עוברים ל־`byMode` במצב שאינו main.
  - **XP של מבחן:** ‏`testXpSessionId` מקבל את **מפתח הרמה** (`testxp-bass.upright-<day>`), וכך גם רשומת ה־XP האחרון של מבחן (progress.ts:208). מבחן בכל מצב הוא מבחן נפרד ומשלם 20 XP משלו ([[streak-rule-2026-12-01]]); לכל היותר אחד ביום לכל מצב.
  - **עליית רמה ותגים:** ‏hw, ‏`lastUp` ורשומת עליית הרמה ממופתחים לפי **אותו מפתח** של `courseLevelsPayload` (`CourseId | levelKey`), כדי שה־hw לא יהיה משותף לשני המצבים.
  - **הדגל הישן:** ‏`strandsFor` (levelTest.ts:698) ו־ladderFacts.ts:63 קוראים היום את `upright: true`. שלב 14 מעביר את שניהם ל־`FamilyDef.modes` **ומוחק את הדגל**, בלי שתי שכבות ([[no-two-layers]]).
  - **סדר:** ה־migration מוחל **לפני** שיוצא לקוח שכותב `bass.upright`; אחרת הרמה נופלת בסנכרון ואובדת במכשיר שני.
  - **תצוגת המורה** מעבירה את `course_levels` כמו שהוא (teacher-view-1, שורה 55), ולכן `bass.upright` מופיע שם בלי שינוי. חברים ומורים רואים את שתי הרמות כשיש שתיים.

#### 5.6.8 תיקונים למסמכים אחרים (אחרי סבב נקי על הסעיף הזה)
- **SPEC-PROGRESS-MODEL:** רמת קורס = רמת המצב הפעיל בקורס עם מצבי `own`; ‏`levelUpsFor` עם מצב.
- **SPEC-SKILL-MAP:** שתי רמות זו ליד זו. **SPEC-LEVEL-TEST:** מבחן לכל מצב. **SPEC-DAILY-ALLOCATION:** בונה מהמצב הפעיל.
- **SPEC-TEACHER-VIEW §4.2:** מקטע מצב במזהה הסשן; ‏`toneturn_test_of`.
- **SPEC-SOCIAL, ‏SPEC-BADGES:** המפתח `bass.upright` בפרופיל; נוסח תגי הרמה.
- **SPEC-SAX:** לא משתנה (אלט וטנור: `course`).

**פתוח (טכני, לא לבעלים):** רשימת משפחות הבס החשמלי בלבד (5.6.2); האם ביצוע `b-up-*` במצב משורג נספר היום לרמה (5.6.3); הנוסח של תגי הרמה.

---

## 6. מקום לקורסים מונופוניים חדשים

### 6.1 מה קורס חדש מספק

| מה | איפה | מי מכריח |
|---|---|---|
| שורה ב־`COURSE_IDS` + ‏`COURSE_DEFS` | registry | `tsc` (`satisfies`) |
| `InstrumentDef` עם `mono` | registry (+ ‏`engine/mono/profile.ts` של SAX) | `tsc` |
| קידומת משפחה ייחודית | `familyPrefixes` | CR-PREFIX-1 |
| קטלוג משפחות | `drills/<inst>Catalogue.ts` | R3 |
| צירים, פותחנים, טעימות, יעדים, משחקי אימון | `axes.ts`, ‏`content/openers.ts`, ‏`courseStart.ts`, ‏`workout2.ts`, ‏`courseRows.ts` | `tsc` |
| כל טבלה שהייתה חלקית | `Record<CourseId, X \| null>` | `tsc` |
| סגנונות | `styles` | `tsc` |
| **אילוצי השרת** | migration חדשה (סעיף 6.1.1) | CR-SERVER-1 |
| כל ענף שהקובץ שלו מוקפא | הסקירה, עם הסבר; העלאת תקרה מפורשת | R3 (ratchets) |

#### 6.1.1 השרת

רשימות הקורסים והכלים קבועות גם בשרת. קורס חדש **לא יעבוד** בלי migration. **ההגדרה האחרונה** של כל פונקציה ואילוץ (אף migration מאוחרת לא מגדירה מחדש את מה שבטבלה, אלא אם כתוב):

| file:line | מה | ערכים | הציפייה (CR-SERVER-1) |
|---|---|---|---|
| 20261127000000_toneturn_course_levels.sql:25, ‏`toneturn_clean_course_levels` | `e.key in (…)` | ear, voice, keys, guitar, bass, **jazz**, **exam** (**בלי drums**) | **ההגדרה האחרונה אחרי שלב −1** היא ב־`20270107120000_toneturn_course_levels_drums.sql`: ‏`COURSE_IDS` + ‏`jazz`, ‏`exam` (קריאה ישנה). הבאג (`drumsLevelDroppedOnServer`, מטה) מתוקן **לפני** ש־CR-SERVER-1 נוצר |
| 20261204000000_toneturn_phrase_challenges.sql:55 | `instrument in (…)` | piano, guitar, bass, voice | `IdsIn<'inLickInstrument'>` (אין drums, בכוונה) |
| …phrase_challenges.sql:57 | `style in (…)` | **סגנונות ליקים** (bebop, ‏barry, ‏classical …), לא `StyleId` | `na`: לא להשוות ל־`MAIN_STYLES` |
| **…phrase_challenges.sql:368**, ‏`toneturn_phrase_result` | `ceil := case p.instrument when 'guitar' then 14 when 'bass' then 12 when 'voice' then 8 else 16 end` | עותק בשרת של `NPS_CEIL` (encore/phrase.ts:224: piano 16, guitar 14, bass 12, voice 8), **עם ברירת מחדל שקטה של פסנתר** | `NPS_CEIL`, זרוע לכל ערך, **בלי `else`**. כש־:55 מקבל `'sax'`, תוצאות sax היו נשפטות מול 16 של פסנתר |
| 20261207000000_toneturn_take_notes.sql:18 | `instrument in (…)` | piano, guitar, bass, voice, drums | `storedAs` + voice |
| **20270102000000_toneturn_teacher_view_0.sql:82–88**, ‏`toneturn_test_of` | regex `'^test-(keys\|guitar\|bass\|drums\|voice\|ear)-(c\|a)-\d{1,16}$'` | 6 הקורסים, **בסדר של `SESSION_COURSES`** | `SESSION_COURSES` (sessionIds.ts:11), **טקסט זהה** (tests/tvResultKind.test.ts:56 בודק שה־SQL מכיל את `TEST_SESSION_RE.source`). ‏`'sax'` נוסף **בסוף**, בשניהם, באותו commit (SAX v9) |
| …teacher_view_0.sql:76, ‏`toneturn_result_kind` | `else 'ear'` | סוג תוצאה, לא קורס | `na` (SAX v9 מטפל במזהי השורות של sax) |
| …teacher_view_0.sql:309 | `course in (…)` | 6 הקורסים | `COURSE_IDS` |
| **…teacher_view_0.sql:325–334**, ‏`toneturn_course_axes` | `case p_course when '<c>' then array[…] … else array[]::text[]` | זרוע לכל קורס | `AXES[c].map(a => a.id)` לכל זרוע, **בלי `else`**: היום כל קורס חדש מקבל `array[]`, ו־`toneturn_teacher_set_start` (:348) דוחה אותו כ־"bad area" |
| …teacher_view_0.sql:347 | `p_course not in (…)` | 6 הקורסים | `COURSE_IDS` |
| **…teacher_view_0.sql:349** | `p_level not between 0 and (case when p_course = 'voice' then 7 else 8 end)` | | `topTier` (עותק שני, ליד social_v2:309) |
| …teacher_view_0.sql:427 | `course in (…)` | 6 הקורסים + `'lick'` | `COURSE_IDS` + `'lick'` |
| 20270103000000_toneturn_social_v2.sql:307, :312 | `p ->> 'course' in (…)` | 6 הקורסים | `COURSE_IDS` |
| …social_v2.sql:308 | `p ->> 'level' ~ '^[1-8]$'` | טווח רמות, לא רשימת קורסים | `na` |
| …social_v2.sql:309 | `not (course = 'voice' and level > 7)` | | `topTier` של voice |

**CR-SERVER-1** (שלב 0): קורא את **כל** ה־migrations **לפי סדר שמות הקבצים** (הסדר שבו supabase מריץ אותם), לוקח לכל פונקציה ואילוץ את **ההגדרה האחרונה** (כולל `alter table … drop constraint` / ‏`add constraint`), ומשווה כל רשימה **לציפייה המוצהרת שלה** (טבלה בסגנון R3: `{ file, fn, expect: 'COURSE_IDS' | 'COURSE_IDS+lick' | 'SESSION_COURSES' | 'LickInstrument' | 'storedAs+voice' | 'AXES' | 'NPS_CEIL' | 'topTier' | Na }`).

**איך הסריקה מוצאת רשימה** (S5 של סבב 3; בלי כלל כזה, שתי הרשימות שחסרו בטיוטה 3 לא היו נמצאות לעולם). כל אחד מאלה, כשהוא מכיל **מזהה קורס או כלי** (`ear`, ‏`voice`, ‏`keys`, ‏`piano`, ‏`guitar`, ‏`bass`, ‏`drums`, ‏`jazz`, ‏`exam`, ‏`lick`):
- `in (…)` / ‏`not in (…)`;
- זרועות `case <x> when '<id>'` (ובכלל זה `else`);
- `= '<id>'` / ‏`<> '<id>'` **על העמודות והפרמטרים `course`, ‏`p_course`, ‏`instrument`, ‏`p.instrument` ו־`p ->> 'course'`** (רשימה סגורה בבדיקה; עמודה חדשה של קורס או כלי נוספת אליה באותו commit; S6 של סבב 4);
- **alternation בתוך regex** (`regexp_match`, ‏`~`, ‏`similar to`): ‏`(a|b|…)` עם שני מזהים או יותר.

**העזרים, ב־`tests/sqlDefs.ts`** (שלב 0; S6 של סבב 4; אותו קובץ ואותם שמות כמו SAX v9):
- **`lastSqlDefinition(name)`** הוא `latestBody` של SAX (שם אחד, עזר אחד; מי שבונה ראשון מעביר אליו את `latestBody` מ־tests/safetyFloor.test.ts:25–29 ואת המפה `latest` של tests/boardNames.test.ts:8–13, ושניהם קוראים לו). מחזיר את ה־`create or replace function public.<name>` האחרון לפי סדר שמות הקבצים, **רק הצהרה בעמודה 0** (`^create (or replace )?function public\.<name>\s*\(`, דגל `m`): הערת `--` והגדרות מותנות מוזחות (social_v2.sql:59, :77) לא נחשבות. הגוף בין `$$` ל־`$$`; ‏assert: אין גוף שמכיל `create ` בעמודה 0.
- **`lastCheckDefinition(table, column)`**: ה־CHECK האחרון על העמודה, לפי סדר השמות: ה־CHECK שבתוך העמודה ב־`create table` **הראשון** של הטבלה (‏`create table if not exists` מאוחר יותר לא עושה כלום על טבלה חיה, ולכן לא נחשב), או `add constraint <table>_<column>_check check (…)` מאוחר יותר, **כולל המשך בשורה הבאה** (`add constraint <name>` ושורת ה־`check` אחריה, כמו 20261106000000_toneturn_skills.sql:7); ההצהרה מעוגנת לתחילת שורה. ‏CR-SERVER-1 קורא דרכו את ארבע שורות ה־CHECK (‏`toneturn_teacher_starts.course`, ‏`toneturn_item_days.course`, ‏`toneturn_shared_phrases.instrument`, ‏`toneturn_take_notes.instrument`), ו־SAX-SERVER-1 דרכו בודק `'sax'`.
- ‏tests/tvResultKind.test.ts:54–56 עובר ל־`lastSqlDefinition` (היום הוא קורא את teacher_view_0.sql בשם הקובץ, ונכשל ברגע ש־migration מאוחרת מגדירה מחדש את `toneturn_test_of`; B1 של סבב 6 של SAX). **הכותרת "NOT APPLIED — dry-run first" של teacher_view_0** (tvResultKind.test.ts:58) **נשארת כהיסטוריה**: הקובץ לא נערך, והבדיקה שלה נשארת (קטן 2 של סבב 4, כמו SAX v9).

**migration חדשה ממוספרת אחרי 20270107** (היום האחרונה היא `20270107000000_toneturn_take_details.sql`; קבצי 2027 מוחלים, ראו מטה), כדי שלא תידרס בהרצה מחדש.

כל מופע שנמצא חייב שורה בטבלת הציפיות (`na` מותר, עם סיבה). **רשימה חדשה בלי שורה נכשלת.** ‏supabase/functions נסרק באותו כלל (היום אין בו רשימות). קורס חדש נכשל רק ברשימות שהוצהרו כעוקבות אחרי `COURSE_IDS` / ‏`SESSION_COURSES` / ‏`AXES` / ‏`NPS_CEIL`.

**`drumsLevelDroppedOnServer`** (פער שרת, **באג חי**):
- `toneturn_clean_course_levels` לא הוגדרה מחדש באף migration מאוחרת. ‏`toneturn_set_profile` (ההגדרה האחרונה, באותו קובץ, :33–61) קוראת לה, והיא **הכותבת היחידה** של `course_levels`.
- **נבדק על ה־DB החי** (2026-12-04, קריאה בלבד, ‏`.claude/tools/db-query.py`, ‏`pg_get_functiondef`): הפונקציה קיימת, והרשימה שלה היא `('ear', 'voice', 'keys', 'guitar', 'bass', 'jazz', 'exam')`, בלי drums; העמודה `toneturn_profiles.course_levels` קיימת. **כלומר ה־migration הוחלה**, והכותרת שלה ("NOT APPLIED YET") ישנה. **כך גם teacher_view_0:** ‏`toneturn_test_of` (עם ה־regex של היום), ‏`toneturn_result_kind` ו־`toneturn_clean_course_levels` קיימות חיות, אף שהכותרת שלה אומרת "NOT APPLIED". אין טבלת `supabase_migrations.schema_migrations`: ה־migrations מוחלות ביד, וההוכחה היא ההגדרות החיות.
- הלקוח שולח רמה לכל קורס, כולל drums (cloud/social.ts:290, ‏`courseLevels()` ב־courseSocial.ts:156). **השרת זורק את רמת התופים** מהפרופיל: חברים ומורים לא רואים אותה.
- **התיקון בשלב −1** (D17, לא שאלה: [[owner-blanket-ok-2026-11-08]] מכסה עבודת DB, "still dry-run"): **`supabase/migrations/20270107120000_toneturn_course_levels_drums.sql`** (S7 של סבב 4): אחרי `20270107000000`, ולפני `20270108000000_toneturn_sax_course.sql` של SAX, ששורה 9 שלו מתחילה מהגוף הזה, כך ש־drums לא נזרק שוב. ‏`create or replace` של הפונקציה עם `COURSE_IDS` **ומשאיר `jazz` / ‏`exam`** (נתונים ישנים נשארים קריאים; זו בחירה טכנית); החתימה, ה־`revoke` וסינון הערכים (`pp`…`ff`) כמו היום.
- **ה־dry-run**, על ה־DB החי, בטרנזקציה אחת: `begin;` → הגוף של הקובץ → `select public.toneturn_clean_course_levels('{"drums":"mf","jazz":"p","exam":"f","x":"mf","ear":"zz"}'::jsonb);` חייב להחזיר **בדיוק** `{"drums":"mf","jazz":"p","exam":"f"}` (‏`x` אינו קורס, ‏`ear` עם ערך לא חוקי נזרק) → `rollback;`. רק אז מוחלים ביד, ואחרי ההחלה `pg_get_functiondef` מכיל `'drums'`. גלוי לבעלים בדיווח.
- **CR-SERVER-1** נוצר בשלב 0, אחרי התיקון, ולכן עם הציפייה המתוקנת מההתחלה (קטן 3 של סבב 4).

**R1 עצמו:** אין שינוי שרת. הבדיקה מוודאת שהלקוח והשרת מסכימים.

### 6.2 הקורסים הבאים (B4), לפי RIE §3.3

| קורס | id | קידומת | מצבים | טרנספוזיציה | `capture.maxHz` |
|---|---|---|---|---|---|
| סקסופון | `sax` | `s-` (SAX §6.4) | alto, tenor | +9 / +14 | **1760 / 1320** (SAX v9, טבלת הקליטה: עד F7 כתוב, כולל אלטיסימו) |
| חצוצרה | `trumpet` | `tpt-` (D18) | B♭ | +2 | ≈ 1000 |
| חליל | `flute` | `fl-` (D18) | — | 0 | ≈ 2400 |
| כינור | `violin` | `vn-` (D18) | (ויולה, צ׳לו אחר כך) | 0 | ≈ 3000 |
| קלרינט | `clarinet` | `cla-` (D18) | B♭ | +2 | ≈ 2000 |

**`kind`:** חצוצרה, חליל וקלרינט `'wind'` (‏`itemInput: 'mic'`, כמו sax); כינור **`'bowed'`**, ‏kind חדש שנוסף עם הקורס (4.1). **כלי קשת אינם מונופוניים** (הבעלים, 2026-12-06): צלילים כפולים ומשולשים ואקורדים שבורים הם חלק רגיל מהטכניקה, ולכן `'bowed'` **לא** משתמש ב־`MonoProfile` ולא ב־`monoNotes`; הוא צריך קליטה פוליפונית במיקרופון (כמו גיטרה או פסנתר במיקרופון) ותיוג אינטונציה לכל צליל באקורד. האפיון שלו נכתב עם הקורס.

**כלל טכני (לא שאלה):** `familyOwner` מחפש את הקידומת הארוכה ביותר, ואף קידומת אינה תחילית של אחרת (CR-PREFIX-1). **`v-` תפוס לקול.**

---

## 7. הקלאסי כסגנון ממדרגה ראשונה (B5)

### 7.1 המצב היום

- `MAIN_STYLES` (styles.ts:35): **8** סגנונות ראשיים: jazz, brazil, afrocuban, soul, neworleans, classical, pop, prog. ‏`GUITAR_ADDON_STYLES` (:36): ‏5 סגנונות "תוספת" לגיטרה בלבד.
- `STYLE_COURSES` (styles.ts:42), שורת הקלאסי (:48): ‏`['ear', 'keys', 'guitar', 'voice']`. **לא בבס ולא בתופים.**
- `DEFAULT_FOCUS = { main: 'jazz', also: [] }` (styleFocus.ts:20), עם ההערה "The app is jazz first" (:19). זו החלטת 2026-11-22.
- המשקלות 60/30/10 לסגנון ראשי / שני / שלישי, בלי קשר לסגנון (SPEC-STYLE-FOCUS §4 → DA §8), על רמות לפי `styleOfLevel` (7.4).
- "ליבת הג׳אז" היא שדרת המסלול לכולם ([[style-focus]]).

### 7.2 מה "אותו משקל" יכול לומר (הצעה, כל סעיף מחכה לשאלה שלו)

1. **כל קורס מגדיר את הקלאסי במפורש:** `'canMain'`, ‏`'addOnOnly'`, או `na('…')` (R1, בלי שינוי ערכים).
2. **בס:** **`na`, הערך של היום** (D16, ש7 הוחלטה), עד ש־SPEC-CLASSICAL מתייג רמות בס מאומתות. **תופים:** `na` עד שיש תוכן מאומת.
3. **בבחירת הסגנון:** ג׳אז וקלאסי באותה שורה ובאותו גודל (כבר היום כך). הסדר לא משתנה (ש6 הוחלט, B11).
4. **ברירת המחדל ללומד חדש (B11, ש6 (א)):** **ג׳אז מסומן מראש, קלאסי בלחיצה אחת.** ‏`DEFAULT_FOCUS` לא משתנה.
5. **ליבת הג׳אז ללומד שהסגנון הראשי שלו קלאסי (B12, ש8 (ב)):** ב־Ear הליבה נשארת לכולם, כמו היום. בקורסי הכלים, ללומד שהסגנון הראשי שלו classical, צעדי ליבת הג׳אז **נספרים בתוך 40% ה"גם"** (30/10), תוספת ולא חובה. שינוי התנהגות, שלב 11.
6. **קורסים חדשים:** הקלאסי `'canMain'` לכל כלי מונופוני **כשיש לו רמות מתויגות classical מאומתות**; עד אז `na` (לא אפשרות ריקה, D16).

### 7.3 מה R1 עושה, ומה לא

- **עושה (שלב 7):** `STYLE_COURSES` + ‏`MAIN_STYLES` → `CourseEntry.styles`, **אותם ערכים**. ‏`stylesFor` ו־`normFocus` זהים (זהב, חלק 5).
- **לא עושה:** 7.2.3–7.2.6. כל אחד שינוי התנהגות, אחרי תשובה, בשלב 11, ב־commit משלו. **אחרי התשובות של 2026-12-05:** 7.2.3 ו־7.2.4 בלי שינוי (B11); 7.2.5 בשלב 11 (B12); 7.2.6 כמו שכתוב. (7.2.2 הוא הערך של היום, ולכן אין בו שינוי.)

### 7.4 התוכן הקלאסי לפי קורס

**מחוץ לתחום של R1.** R1 רק נותן לכל קורס שורה מפורשת. התוכן שייך ל־**SPEC-CLASSICAL** עתידי ([[pedagogy-number-one]]), עם הקלטים שכבר קיימים: docs/CLASSICAL-CATALOGUE-2026-12-01.md, ‏docs/RESEARCH-CLASSICAL-PIECES-2026-12-01.md, ו־SAX Q16 (שנענתה ב־B5: אותו משקל).

**מה ה־60/30/10 קורא:** `styleOfLevel` (styles.ts:150), לא `FamilyDef.style` (styles.ts:9: הערכים הישנים `'classical'` "meant nothing about style"). נמדד (הסוקר, ‏`styleOfLevel` על כל רמה בכל קטלוג):

| קורס | רמות טכניקה מתויגות classical | יצירות קלאסיות למאמן היצירות | `styles.classical` היום |
|---|---|---|---|
| keys | **9** (כולן `k-classic`) | 112 (content/library/mutopia.ts) | canMain |
| guitar | **0** | 64 (content/library/guitarMutopia.ts) | canMain |
| bass | **0** (שש משפחות `b-up-*` הן core, בלי תג) | 0 | Na |
| drums | **0** | 0 | Na |
| voice | **0**: ל־`VoiceFamily` אין שדה סגנון (voiceFamilies.ts:513–523) | לא נמדד | canMain |
| ear | (זיהוי סגנון) | — | canMain |

**מה קורה היום כשהסגנון הראשי בלי תוכן:** בלוק הסגנונות של התוכנית היומית (`pickStyleCells`, ‏drills/todayPlan.ts:47–53) מחשב `present` מהתאים הפתוחים, ו־`tierShares` (styleFocus.ts:118–125) נותן את החלק של שכבה ריקה לשכבה הבאה ("an empty tier's share goes to the main style … or to also when main is empty"). כלומר: לומד גיטרה שבחר קלאסי כסגנון ראשי לא מקבל תאי סגנון קלאסיים, וה־60% עוברים ל־"גם" או ל־"השאר". יעד הרפרטואר (`repStyleGoal.ts:28`) הולך אחרי הסגנון הכבד ביותר **כשיש לו יצירות**, ולכן בגיטרה (64) כן ייתכן יעד קלאסי. לא עקבתי אחרי זה עד הסוף בגיטרה.

**ההחלטה של הבעלים, כלשונה** (2026-12-04): הקלאסי באותו משקל כמו ג׳אז, "one-stop shop" לקונסרבטוריונים ולמורים; **"לפסנתר כבר יש מסלול קלאסי"**; לכינור יהיה מסלול קלאסי. טיוטה 2 הציגה את המסלול בפסנתר כעבודה שעוד לא נעשתה; זה תוקן.

## 8. הגירה בלי שינוי התנהגות

### 8.1 מה לא משתנה, אף פעם

- **ids של קורסים**, ‏`LEGACY_EXAM`, ‏`LEGACY_JAZZ`, ‏`normCourse`.
- **ids של משפחות, רמות ופריטים**, כולל `in<inst>` ו־`tu=`.
- **ערכים שמורים:** `DrillSpec.instrument`, ‏`DrillSettings.instrument`, ‏`Settings.tuning` / ‏`bassTuning`, ‏`RecTake.instrument`, ‏`activeCourse`, ‏`courses`, ‏`pathFactsBy`, ‏`styleFocus`, מפתחות `ax:*`, ‏`course_levels`.
- **אין שינוי שרת** ב־R1 (סעיף 6.1.1).
- **אין שדה Settings חדש** ב־R1 (D8).

### 8.2 ההוכחה

**שער כל שלב (D13):** `npx tsc -b`, ‏**`npx vitest run` מלא**, ו־e2e:
- **תמיד:** `e2e/app`, ‏`bass`, ‏`drums`, ‏`coursestart`, ‏`drills`, ‏`examprep`, ‏**`keys`**, ‏**`guitarP2`**, ‏**`voiceP2`**, ו־**`e2e/courseTour.spec.ts`** (חדש, שלב 0).
- **בשלבים 7½–10 בנוסף:** `onboarding`, ‏`skillmapCourse`, ‏`styleFocus`, ‏`openers`.

**`e2e/courseTour.spec.ts`** (שלב 0, **נרשם לפני כל שינוי**; B1 של סבב 3):
- **דטרמיניסטי** (S3 של סבבים 4 ו־5): ‏`page.clock.install` על 2026-12-07 10:00, עם `timezoneId: 'Asia/Jerusalem'` ו־`locale` לפי השפה ב־`test.use` (אותו שעון מקומי בכל מכונה); ‏`Math.random` עם seed (mulberry32) דרך `page.addInitScript`, לפני כל סקריפט של האפליקציה; ושני **לומדים זרועים** מ־`e2e/fixtures/courseTour/<learner>.json`: **חדש** (אין התקדמות, אחרי onboarding) ו**באמצע קורס** (התקדמות, רצף ומבחן רמה קבועים). בלי זה התוכנית היומית והרצף זזים עם התאריך.
- **איפה הזריעה כותבת** (S3 של סבב 5; ההתקדמות וההגדרות **לא** ב־localStorage): ב־`addInitScript`, לפני קוד האפליקציה:
  - **IndexedDB `toneturn`, ה־store `kv`:** המפתחות `settings` ו־`progress` (מה ש־progress.ts:1442, ‏:1454 קוראים), כמו afroCubanPiano.spec.ts:17 ו־adv-games-fit.spec.ts:18; ב־`settings` גם `progressEpoch: PROGRESS_EPOCH`;
  - **localStorage:** ‏`toneturn.epoch` = ‏`PROGRESS_EPOCH` (freshStart.ts:14), כדי שמעבר ה־fresh start לא ימחק את הזריעה, ומפתחות הזרימה של הלומד מ־`PROGRESS_KEYS`; כל תאריך בזריעה אחרי `PROGRESS_CUTOFF` (‏`currentResults` מסנן לפניו);
  - **מחיקה:** כל מסד ב־`PROGRESS_DBS` (‏`toneturn-profile`, ‏`-confusion`, ‏`-analysis`, ‏`-ai`, ‏`-traces`) נמחק לפני הזריעה;
  - **בדיקה אחרי הטעינה, בשני המקומות:** ‏`kv` מחזיק בדיוק את `settings` / ‏`progress` של הקובץ (אחרי `migrateSettings`), ו־localStorage לא מחזיק מפתח התקדמות שלא בא מהקובץ. לומד "באמצע קורס" שנטען ריק נכשל כאן, לא בשקט.
- **בלי רשת:** ‏`page.route('**/*.supabase.co/**', r => r.abort())`; הלומדים מקומיים, ושום קריאה לא יוצאת (מסכי online / duel הם `verbatim`, 2.4). **MIDI מדומה** כמו e2e/midi.spec.ts:11–14: ‏`navigator.requestMIDIAccess` ב־`addInitScript`, עם קלט אחד.
- **המטריצה והתקציב:** כל קורס ב־`COURSE_IDS` × שני הלומדים × **כל route של `tour:<route>`, ב־en**. ‏**he רק לבית, למסך הפתיחה של הקורס ולרשימת הקורסים בהגדרות** (בשאר המסכים הטקסט לפי קורס הוא תרגום של אותה החלטה). ‏**`midiInput: true` רק בבית** (שורות `tour:home+midi`, החלפת צליל הקלידים ושאלת הצליל). **בבס גם:** ‏`bassTuning ∈ {bass, upright, bass-fretless}` ו־**המפתח הישן** `{ tuning: 'upright' }` בלי `bassTuning` (שם `bassTuningOf` ו־`unfrettedBass` נפרדים). הפרויקט `courseTour` ב־playwright.config רץ ב־shards לפי קורס (`--shard`); העלות הנמדדת והתכנון מטה.
- **מה מוקלט:** ה־aria snapshot / טקסט ה־landmarks של **כל route שמופיע ב־`tour:<route>`** ב־`appCourseSites.json` (הרשימה נקראת מהקובץ, ולא כתובה כאן; היום: ‏home, ‏arcade, ‏improv, ‏repertoire, ‏diary, ‏gameboard; קטן 9 של סבב 5), ועוד מסך הפתיחה של הקורס ורשימת הקורסים בהגדרות.
- **לחיצות:** לכל `click:<action>` (‏`find-level` מהבית, מכרטיס הבדיקה החוזרת ומהדרך; ‏`intake-placement`; ‏`my-song`), וגם כפתורי הכלים בלשונית התרגול וכניסת האימפרוביזציה: הסיור לוחץ ו**מקליט את ה־route שנפתח** ואת הכותרת שלו.
- **מה הסיור לא רואה** (ניתוב צליל, שערי MIDI שאינם על המסך, קלטים של התוכנית היומית): שורות `verbatim` ב־`appCourseSites.json`, שנבדקות מול הטקסט הקפוא (2.4), וזהב חלק 7 של `courseView`.
- **A/B לכל שלב** (B3 של סבב 4): ההשוואה **אינה** מול קבצים שנשמרו בשלב 0, אלא בין **ההורה** של ה־commit (‏`HEAD~1`) ל־commit עצמו, באותה מכונה, באותו דפדפן ובאותו seed. כך שינוי לא קשור (תוכן, תרגום, commit של סוכן אחר) לא נראה כ־diff של R1, ושום שלב לא צריך "הקלטה מחדש". **קובצי שלב 0** (`e2e/__snapshots__/courseTour/`) נשארים בסיס קריא לבני אדם, לא שער. ‏CR-TOUR-1 דורש בנוסף ש**כל** `tour:<route>` ב־`appCourseSites.json` **הוקלט** (route בלי הקלטה נכשל; מספר ההקלטות לכל route מודפס).
- **המנגנון** (S4 של סבב 5), סקריפט אחד `scripts/abGate.mjs`:
  1. `git worktree add <tmp>/ab-parent HEAD~1`, עם junction ל־`node_modules` של העץ הראשי (לא `npm ci`);
  2. **זהב:** הקובץ `tests/registryGolden.test.ts` **של ה־commit** מועתק ל־worktree ורץ שם **בתהליך vitest נפרד** (עם `tests/setupMini.ts` של ה־worktree, כך ש־`loadMini()` טוען את ה־miniStore של ההורה), ו־`REG_GOLDEN_OUT=<tmp>/parent` כותב JSON; אותו קובץ רץ בעץ הראשי עם `<tmp>/head`; ‏diff של שתי התיקיות. **הזהב מייבא רק נתיבי מודולים שקיימים בשלב 0**, ו־R1 משאיר אותם כ־re-exports עד שלב 12 (למשל `courseOf` מ־courses.ts אחרי שלב 2, והמסווגים במקומם אחרי שלב 3), כך שאותו קובץ רץ בשני העצים;
  3. **סיור:** ‏`webServer` שני מה־worktree (`npx vite --port 5184 --strictPort`, ‏cwd = ה־worktree) לצד 5174; ‏`courseTour.spec.ts` **של ה־commit** רץ פעמיים, עם `TOUR_BASE_URL` = 5184 ואז 5174, וכותב לשתי תיקיות; ‏diff;
  4. **שלב של כמה commits** (שלבים 3 ו־4 "בקבוצות"): ה־A/B רץ **לכל commit** מול ההורה שלו, כך שכל commit מוכח לבד (לא רק האחרון);
  5. `git worktree remove` בסוף, גם בכישלון.
- **העלות** (S4 של סבב 5), **נמדדה** ב־2026-12-04 על המכונה הזו: טעינה קרה של הבית על שרת ה־dev (‏5173), עם ‏`ariaSnapshot`, ‏Chrome headless, מכונה עמוסה בסוכנים: ‏12 טעינות, ‏13.7–28.9 שניות, חציון ~17 (`scratchpad/tourcost/m.mjs`). לכן **טעינה קרה לכל route** (‏~200 הקלטות לצד, כהערכת הסוקר) הייתה ~28 דקות לצד ב־`workers: 2`, ~1 שעה לשער: **יותר מדי**. **התכנון:** (א) **טעינה קרה אחת לכל הקשר** (קורס × לומד × שפה / כיוון בס / MIDI: ‏~36 הקשרים), וה־routes בתוכו בניווט פנימי של האפליקציה (לא `goto`); (ב) שני הצדדים על **build** (`vite build` + ‏`vite preview`), לא על dev, שמתרגם מודולים בכל טעינה; (ג) הלומד "באמצע קורס" רק ב־routes ששורות ה־`tour:` שלהם קוראות התקדמות. ההערכה: ‏~36 × 17 שניות / 2 ≈ 5 דקות לצד, ועוד הניווט הפנימי. **שלב 0 מודד את הסיור האמיתי פעם אחת וכותב את המספר כאן**; אם צד אחד עובר 10 דקות, (ג) חל גם על ה־routes הבאים ברשימה.
- **מתי מותר diff:** כמו `registryGolden`. ‏**רק בשלבים 10, 11 ו־13**, רק במסכים שהשלב משנה בכוונה (שלב 10 משנה את האריח ואת מסך הפתיחה), **לפי מסך**, עם ה־diff של השורות שהשתנו מוצג לבעלים לפני המיזוג. לעולם לא בשלבים 1–9 ו־12.

| מבחן | מה נשמר | קיים? |
|---|---|---|
| `tests/daGolden.test.ts` | תוכניות יומיות של **keys, ‏guitar ו־bass בלבד** (daGolden.test.ts:52–56) | קיים. voice ו־drums: חלק 9 |
| `tests/courseWiring.test.ts` (R3) | probes, מטריצת המסווגים, ratchets | קיים |
| `tests/registryGolden.test.ts` + ‏`tests/fixtures/registryGolden/*.json` | 9 חלקים, מטה | חדש, שלב 0 |
| `e2e/courseTour.spec.ts` + ‏`e2e/fixtures/courseTour/` | סיור לכל קורס, A/B לכל שלב | חדש, שלב 0 |
| בדיקות Ear (למשל `earSingRule`, ‏`pmEar`, ‏`levelTestPlacedEar`, ‏`earTierContent`, ‏`phraseEarWiring`) | התנהגות קורס Ear | קיימות |
| `tests/devicePrefs.test.ts`, ‏`tests/levelTestWrite.test.ts` | מיזוג הגדרות ענן (`portableSettings`, ‏`mergeCloudSettings`) | קיימות |
| `tests/shareLinks.test.ts`, ‏`tests/teacher1a.test.ts`, ‏`teacherBlock.test.ts`, ‏`teacherProgress.test.ts` | קישורי שיתוף ומורה | קיימות |

**מה `registryGolden` שומר.** **ערכים קריאים, לא hash:** קובץ JSON לכל חלק, שורה לכל קלט, כך שזהב אדום מראה בדיוק מה זז.
1. **מטריצת המסווגים:** לכל משפחות הקטלוגים, למזהי הקצה של R3 ול־ids של `LICK_IDS` / ‏`PHRASE_IDS`: הפלט של כל מסווג של 2.2 ו־2.2.1, כולל `isGameKeyFamily`, ‏`gameKeyFamily`, ‏**`gameKeyTitle`**, ‏**`itemIdVerified`** (למשחקים: 17 × 4 קידומות), ‏`evenCvWrites`, ‏**`phraseInstrument`**, ‏**`skillInstrument`** (דרך `keyMap`, כולל `licks:phrase:sax` → ‏`'sax'`), ‏`courseOfInstrument`; תצוגת `drillPrefix` לכל קורס (‏`null` ל־ear ול־voice); ה־probes של 2.2.2 לכל קורס; ו־`drillEvents(...)[0].tags` לפריט הראשון של כל רמה ראשונה.
2. **מסלול לכל קורס:** `buildPath(courseInput(...))`, ‏3 לומדים קבועים × ‏examPrep × ‏jazzFocus × ‏6 קורסים; ‏`coursesFromProfile` לכל goal × ‏plays.
3. **מהירות ושלבים:** `benchNps` / ‏`speedNps` / ‏`tierBounds` לכל שלב × כלי; ‏`courseTopTier` לכל קורס.
4. **מבחן רמה:** `instrumentOfCourse`, ‏`strandsFor` (עם `upright` true/false), ‏`familiesOfStrand`.
5. **טבלאות:** כל טבלה של 2.5 (ערכים); ‏`stylesFor(c)` ו־`normFocus(c, f)` לכל סגנון × קורס.
6. **גבולות:** `decodePhraseRef` / ‏`submissionKey` לכל תו (`p g b v x`), ‏`normCourse` לכל מחרוזת ישנה.
7. **UI טהור:** `courseRows`, ‏`COURSE_GAMES`, ‏`COURSE_GAME_CAT`, ‏`drillCourseOf`, ובשלב 7½: כל פונקציה של `ui/courseView.ts` לכל קורס.
8. **תגים ואזורים:** לכל קורס, 3 התקדמויות קבועות: התגים שהושגו, ו־`areaOf` / ‏snapshot של האזורים.
9. **תוכניות יומיות שחסרות ב־daGolden:** voice, ‏drums, ו־bass עם `bassTuning ∈ {bass, upright, bass-fretless}` וגם `{ tuning: 'upright' }` בלי `bassTuning` (המפתח הישן).

**איך הזהב נבדק, ומתי מותר diff** (B3 של סבב 4): **A/B לכל שלב.** ‏`registryGolden` מחשב כל חלק על ההורה של ה־commit ועל ה־commit, **בשני תהליכי vitest נפרדים** (המנגנון ב־8.2, צעד 2), ומשווה את ה־JSON. קבצים קפואים משלב 0 היו נשברים מכל שינוי תוכן לא קשור בחודשי הבנייה, ו"כתיבה מחדש" הייתה הופכת לשגרה. קובצי ה־JSON של שלב 0 נשארים **בסיס קריא** (‏`REG_GOLDEN_WRITE=<part>` מעדכן אותם, חלק אחד בכל פעם, כתיעוד בלבד). חלק שאין לו קוד בהורה (חלק 7 בשלב 7½) נבדק דרך הסיור ומנגנון `verbatim` (2.4).
- **diff מותר בשלבים 10, 11 ו־13 בלבד**, רק בחלקים שהשלב משנה בכוונה, עם **ה־diff של השורות שהשתנו** מוצג לבעלים לפני המיזוג.
- **לעולם לא** בשלבים 1–9 ו־12. שם diff = באג.

**בדיקות טיפוסים** (`tests/registryTypes.test.ts`): ‏`Equals<>` לכל שורה של 4.4; ‏CR-FLAGS-1 בזמן ריצה.

### 8.3 פערים ידועים נשמרים (D11)

ה־KNOWN_GAPS הם **שמונת השמות של סעיף 2.2.1** ב־R3 היום, ו**שישה** אחרי שלב −1 (שני באגי משחקי הקול מתוקנים שם, וכך גם פער השרת `drumsLevelDroppedOnServer`, 6.1.1). השישה נשמרים ברישום אחרי שלב 3, ומתוקנים בשלב 13. פער חדש שהזהב מגלה נרשם, לא מתוקן.

**`phraseWireDefault`** (תו לא ידוע בקישור Encore → `'piano'`, assign.ts:156, :383) **אינו פער**. הוא גבול, ונמצא רק ב־`BOUNDARY_DEFAULTS`.

### 8.4 הסכנות, ואיך נמנעים

| סכנה | איפה | מניעה |
|---|---|---|
| `null` במקום חסר משנה `Object.keys` / ‏`in` | שלב 6 | רשימת צרכנים לכל טבלה; זהב חלק 5 |
| שינוי סדר | onboarding, מחליף קורסים | `COURSE_IDS` באותו סדר; CR-ORDER-1 |
| מחזור imports | `engine/registry` | ב־registry/index.ts רק `import type` (נמחק בקומפילציה); ‏owner.ts מייבא בזמן ריצה רק את index (CR-IMPORT-1) |
| assert אצל משתמש עם נתונים ישנים | D5 | נתונים מבחוץ עוברים קודם ב־`normCourse` / ‏`BOUNDARY_DEFAULTS`; בייצור errlog ואותו ערך |
| "תיקון" שקט של מסווג | שלב 3 | תצוגות legacy; זהב חלק 1; KNOWN_GAPS ב־R3 |
| מצב נגזר שסותר את הכיוון | שלב 9 | D8: אין שדה מצב; CR-MODE-3 |
| ביצועים של `familyOwner` | שלב 3 | `Map` מוכן מראש |
| כמה סוכנים באותם קבצים | App.tsx, ‏Drills.tsx | שלבים קטנים; בלי `sed -i`; ‏rebase לפני commit |
| A/B מול הורה שהשתנה | rebase של שלב | ההורה הוא `HEAD~1` של ה־commit **אחרי** ה־rebase: מריצים את ה־A/B (זהב וסיור) מחדש אחרי כל rebase, ולא מעבירים תוצאה ישנה; ב־commit מיזוג ההורה הראשון |

---

## 9. סדר בנייה

**כל שלב:** השער של D13 ירוק, **ובאותו commit**: התקרות של R3 שוות לספירות (`WIRING_CEILINGS_WRITE=1` מוריד אותן; הבדיקה נכשלת אם ספירה ירדה והתקרה לא), והמלאי של R3 (‏`PREFIX_SITES`, ‏`FALLBACK_SITES`, ‏`REGEX_LIST_SITES`, ‏`STATIC_PINS`, ‏`PARTIAL_TABLES`, ‏`KNOWN_GAPS`, ‏`GAP_SIZES`, ‏`appCourseSites.json`) מעודכן. אין סכום קבוע לעדכן: הסכומים נגזרים מקובץ התקרות. **הזהב והסיור נבדקים A/B מול ההורה של אותו commit** (8.2), לא מול קבצי שלב 0. אין שלב שמשנה התנהגות, חוץ מ־−1, 10, 11, 13 ו־14 (באישור, או תיקון באג גלוי לבעלים).

| שלב | מה | קבצים | גודל |
|---|---|---|---|
| **−1** | **שלושה תיקוני באגים, לפני הכול** (D17), כל אחד commit משלו, גלוי לבעלים: (א) ‏`voiceGameVerified`: ‏`itemIdVerified` ל־`[kgbv]` (משחק קול לא מאומת = לא מאומת); (ב) ‏`voiceGameTitle`: ‏`gameKeyTitle` ל־`[kgbv]` (שם המשחק במקום ה־id הגולמי); (ג) ‏`drumsLevelDroppedOnServer`: ‏`20270107120000_toneturn_course_levels_drums.sql` עם `COURSE_IDS` + ‏`jazz` / ‏`exam`, **dry-run קודם** (6.1.1). ב־R3: שני פערי הקול נמחקים מ־`KNOWN_GAPS` / ‏`GAP_SIZES` ו־`EDGE_TODAY` מתעדכן (6 פערים) | gameKeys.ts, ‏verifiedContent.ts, ‏supabase/migrations/, ‏tests/ | S ×3 |
| **0** | `registryGolden` (9 חלקים, JSON קריא), ‏**`e2e/courseTour.spec.ts`** (לפני כל שינוי; 8.2), ‏`tests/sqlDefs.ts` (`lastSqlDefinition` = ‏`latestBody`, ‏`lastCheckDefinition`), ‏CR-SERVER-1 (עם הציפיות **המתוקנות** והסריקה של 6.1.1), ‏CR-IMPORT-1 (ריק עד שלב 1). בדיקות בלבד | tests/, e2e/ | M |
| **1** | `engine/registry/index.ts` עם הנתונים של 4.1–4.2, בלי צרכנים. המצבים organ ו־upright **נתונים בלבד** עד שלב 9 (CR-MODE-0). ‏`registryTypes.test.ts`, ‏CR-FLAGS-1 | חדשים | S |
| **2** | `CourseId`, ‏`COURSE_IDS`, ‏`COURSES`, ‏`courseOf` מהרישום; ‏courses.ts מייצא הלאה ושומר את שדות התצוגה. ‏`areas`, ‏`placementSkills`, ‏`INSTR` | courses.ts | S |
| **3** | **הסיווג → `familyOwner` עם תצוגות legacy** (D4, 4.3). בקבוצות: (א) מסווגי משפחה: snapshot, ‏badgeCtx, ‏keyMastery (`instrumentOf`, ‏`phraseInstrument`, ‏`skillInstrument`), ‏offerLevel, ‏courseStart (`DRILL_PREFIX`), ‏progress.ts (`evenCvWrites`), ‏gameKeys (`PREFIX`, ‏`isGameKeyFamily`, ‏**`gameKeyTitle`**), ‏verifiedContent (**`itemIdVerified`**); (ב) מסווגי drill: events, ‏guitarAnalyze, ‏DrillTake, ‏notMeasured, ‏tierBounds, ‏touch; (ג) מחוללים: generate, ‏guitar, ‏guitarMeter, ‏plan; (ד) תופים: drums, ‏fingering/drums, ‏roadmap, ‏channelPlan (`fadeable`, ‏`courseOfInstrument`), ‏bandTimeline, ‏analyze; (ה) השאר: custom, ‏switchLines, ‏pathMastery, ‏groove, ‏badgeCatalog. (ו) ‏ratchet: אפס `startsWith('<g/b/d/k/v/s>-')` ואפס regex של קידומת קורס מחוץ ל־registry, **חוץ מ־`content/openers.ts:1003–1005`** (טבלאות תוכן של regex על ids של רמות) | 31 קבצים | M |
| **4** | **ברירות המחדל (2.3)** → רישום, ‏`mustCourse`, או `BOUNDARY_DEFAULTS`. ‏`= 'piano'` בפרמטרים; שרשרות טרנרים שהן סיווג; **path.ts:887 → `mustInstrument`**; **רשימות ה־regex של 2.2.2 ורשימות הכלל של 2.2.3 נגזרות מ־`COURSE_IDS`** (‏`SESSION_COURSES` נשאר מילולי בסדר של היום, נבדק כקבוצה; ה־SQL של `toneturn_test_of` לא משתנה ב־R1) | ~50 קבצים, בקבוצות | M |
| **5** | **20 ה־unions → כינויים נגזרים** (4.4), דרך `UnionKey`; הדגלים של שלב 5; שלושת הלא מיוצאים מיוצאים | 2.1 | M |
| **6** | **טבלאות חלקיות → `Record<…, X \| null>`**, וה־casts נעלמים: 19 + 3 + 5 של התגים, ‏`READING_FAMILY`, ‏`EAR_FAMILY` (**בלי `DRILL_PREFIX`**: הוא תצוגה של שלב 3). **טבלאות הטווח והשמות: לפי טבלה, בלי לשנות ערך** (מטה) | 2.5 | M |
| **7** | **החלטות קורס → `CourseEntry`:** ‏`DA_COURSES`, ‏`courseTopTier`, ‏`instrumentOfCourse`, ‏`TestCourse`, ‏dailyPlan.ts:365, ‏`sungRule`, ‏`STYLE_COURSES` → `styles`, ‏`ladderFamiliesFor` | 9 קבצים | S |
| **7½** | **החלטות הקורס של App.tsx → `ui/courseView.ts`:** פונקציות טהורות, עם זהב לכל קורס (חלק 7). ‏**הסיור זהה ב־A/B** (CR-TOUR-1); שורות `verbatim` מקבלות `view` / ‏`expr` (2.4) | ui/courseView.ts (חדש), tests/ | M |
| **8** | **App.tsx** קורא ל־`courseView`; ‏`?? 'ear'` → ‏`BOUNDARY_DEFAULTS.activeCourseDefault`. **תנאי יציאה:** תקרת `courseCompare` של App.tsx ≤ 30 (היום 104), **והסיור זהה ב־A/B**. זרימה שלמה לפי קורס נשארת, מסומנת ל־R6 | App.tsx | L |
| **9** | **מצבים:** `modeOf(c, s)` עם `SETTING_READERS`, ‏`unfrettedBass`, ‏`modeFamilies` (plan.ts); קוראים ראשונים של `modes[1…]`. הזהב זהה | registry, plan.ts | S |
| **10** | **UI של המצבים (B3)**: ש12 ו־ש13 הוחלטו (B8), וגם D14, ‏D15. ההחלפה המיידית יכולה לצאת כאן; עד שלב 14 יש רמה אחת, וגם אז ההחלפה לא מוחקת כלום. שתי הרמות במפת הכישורים: שלב 14. **שינוי גלוי ראשון.** צילומי מסך לבעלים ([[artifact-slideshow]]) | CourseSwitcher, ‏Onboarding, ‏SettingsScreen, ‏CourseStart, ‏openers | M |
| **11** | **הקלאסי (7.2)**: ש6 ו־ש8 הוחלטו (B11, ‏B12), ולכן בפועל רק 7.2.5, ב־commit משלו | styles.ts, registry, ‏StyleChips | S |
| **12** | **R3 מתקצר:** ה־10 שצריכות R1 נבדקות או נעלמות; אפס unions מקומיים, אפס `Partial<Record<CourseId` ברמת המודול, אפס `as Record` | tests/ | S |
| **13** | **תיקון ששת ה־KNOWN_GAPS, אחד אחד** (הסדר ב־4.3), כל אחד גלוי לבעלים, עם בדיקה וזהב מאושר | לפי הפער | S ×6 |
| **14** | **רמה לכל מצב (5.6, ‏B7):** ‏`CourseMode.level` / ‏`levelKey`, ‏`FamilyDef.modes` (עם ביקורת משפחות הבס החשמלי), ‏`RecTake.mode` ו־`byMode`, ‏`courseLevel` ומבחן הרמה לכל מצב, מפת הכישורים, ‏`bassTuningLast`, ‏migration של `course_levels` ו־`toneturn_test_of` (dry-run), **מוחל לפני שהלקוח שכותב `bass.upright` יוצא**. **שינוי התנהגות**, אחרי סבב נקי על 5.6 ותיקוני 5.6.8; זהב מעודכן עם רשימת שינויים מוצהרת ברשימת הגרסה (אין משתמשים פעילים; החלטה טכנית, לא שאלה לבעלים) | registry, ‏bass.ts, ‏progress, ‏progressModel, ‏levelTest, ‏SkillMap, ‏CourseStart, ‏SettingsScreen, ‏supabase/migrations/ | L |

**שלב 6: טבלאות הטווח והשמות, לפי טבלה** (S9 של סבב 2). לשש טבלאות הטווח יש **חמש קבוצות ערכים שונות**, ולכן "טבלה אחת" הייתה משנה ערכים:

| טבלה | piano | guitar | bass | voice |
|---|---|---|---|---|
| `PHRASE_REG` (phraseDrills.ts:32), ‏`PB_REG` (instGames.ts:98; מפתח `keys`) | 55–88 | 47–80 | 28–60 | — |
| `REG` (soloDrills.ts:315), ‏`REG` (SoloChorus.tsx:11) | 60–84 | 52–79 | 36–60 | — |
| `REG` (vocabDrills.ts:42) | 53–86 | 45–79 | 28–60 | — |
| `LINE_RANGE` (newGamesKit.ts:50) | 60–79 | 52–72 | 36–55 | 55–72 |

- **הטווחים:** טבלה אחת `RANGES: Record<RangeUse, Record<…, [lo, hi]>>` ב־`engine/instrumentRanges.ts` (**מחוץ לרישום**, D12), שורה לכל שימוש (`phrase`, ‏`solo`, ‏`vocab`, ‏`line`), **אותם ערכים**. ‏`PB_REG` נשאר עם מפתח קורס דרך `instrumentOfCourse`. זהב חלק 5 זהה.
- **השמות:** `INST` של keyMastery.ts:194 באותיות קטנות ("piano"), ‏ארבעת האחרים עם אות גדולה. טבלה אחת `INSTRUMENT_NAME: Record<InstrumentId, T2>` (גדולה), ו־keyMastery.ts מוריד לאותיות קטנות במקום (`lower()` מפורש). הטקסט על המסך זהה.

## 10. תוכנית בדיקה

| מזהה | מה | איך |
|---|---|---|
| **CR-GOLD-1** | `daGolden` זהה אחרי כל שלב | הקיים |
| **CR-GOLD-2** | `registryGolden` (9 חלקים): **A/B מול ההורה של כל commit**, בתהליך vitest נפרד ב־worktree, על נתיבי import של שלב 0 (8.2) זהה; diff רק בשלבים 10, 11, 13; קובצי שלב 0 בסיס קריא | חדש, שלב 0 |
| **CR-TOUR-1** | `e2e/courseTour.spec.ts`: שעון, `timezoneId` ו־locale קבועים, ‏`Math.random` עם seed, שני לומדים זרועים ב־IndexedDB `toneturn`/`kv` ועם `toneturn.epoch` (בדיקה בשני המקומות), ‏`PROGRESS_DBS` נמחקים, Supabase חסום, MIDI מדומה; כל route של `tour:*` ב־en, ‏he לבית / פתיחה / הגדרות, MIDI בבית; בבס ארבעה כיוונים; כל `click:*` (8.2). **A/B מול ההורה של כל commit** (שרת שני מה־worktree) זהה; כל `tour:<route>` שבקובץ הוקלט | חדש, שלב 0 |
| **CR-APP-1** | כל שורת App.tsx שמחזיקה מזהה קורס או כלי, ועוד כל התאמה של חמשת ה־ratchets (`courseCompare`, ‏`nullishDefault`, ‏`courseMembership`, ‏`instCompare`, ‏`courseListLiteral`), ב־`appCourseSites.json` לפי טקסט, עם סוג חוקי (`not-course` עם `why`); אף handler, ‏`recordCompletion` או `sessionId` אינו `tour:*`; הסכום = תקרות App.tsx; מ־7½ שורות `verbatim` עוברות את מנגנון `view` / ‏`expr` (2.4) | R3 (קיים; מורחב בטיוטה 5) |
| **CR-REGEX-1** | חמשת ה־probes של 2.2.2 עונים לכל קורס את ההחלטה שלו; לקורס המזויף `null` (היום), ו־sax אחרי שלב 4; ‏`STATIC_PINS` זהים לטקסט | R3 (קיים מטיוטה 4) |
| **CR-LIST-1** | **כל** התאמה של `courseListLiteral` מסווגת ב־`LITERAL_LISTS` (כלל / החלטה / תוכן); רשימת כלל שווה לכלל; רשימת החלטה שווה לשורת `DECIDE` שלה, ו־`DECIDE` הוא `satisfies Record<string, Record<CourseId, boolean>>`, כך ש־`CourseId` חדש **לא מתקמפל** בלי כן / לא לכל שורה; כל שורת `DECIDE` בשימוש; גודל המלאי = סכום התקרות | R3 + `tsc` (טיוטה 5) |
| **CR-GATE-1** | כל `vitest` + מבחני ה־e2e של D13 ירוקים אחרי כל שלב | D13 |
| **CR-WIRE-1** | `courseWiring` ירוק; הקורס המזויף נכשל ומציין מקומות | הקיים |
| **CR-RATCHET-1** | לכל קובץ: ספירה = תקרה. הבסיס: מחוץ ל־CI `origin/main`, ב־CI **ה־tip של main לפני ה־push** (`RATCHET_BASE` = ‏`github.event.before`; אחרת ההורה הראשון, ‏`fetch-depth: 2`); תקרה גבוהה רק עם `RAISES`; דפוס **או היקף** ששונה נספר גם בדפוס ובהיקף של הבסיס; ratchet חדש ב־`NEW_RATCHETS`, ratchet שנמחק ב־`REMOVED_RATCHETS`; stale נכשל מחוץ ל־CI ומזהיר ב־CI; בלי git מחוץ ל־CI נכשל (2.6) | R3 (קיים) |
| **CR-LEGACY-1** | כל תצוגת legacy = התשובה של היום, לכל משפחה, מזהה קצה ו־id | הזהב, חלק 1 |
| **CR-GAPS-1** | **בשמונת המסווגים של 2.2.1** (ו־`itemCourse` על `lick:`): כל תשובה שגויה שייכת לפער אחד בדיוק, **ובערך של היום** (`today`); כל פער עדיין תופס תשובה שגויה; גודל כל פער קבוע | R3 (קיים) |
| **CR-TYPE-1** | `CourseId` הנגזר = 6 הקורסים | `Equals<>` |
| **CR-TYPE-2** | כל שורה של 4.4 שווה לנגזר שלה | `Equals<>` ל־20 שורות, ובדיקת הכלה אחת (`NeckInstrument`) |
| **CR-TYPE-3** | קורס בלי שורה לא מתקמפל | `@ts-expect-error` |
| **CR-FLAGS-1** | לכל דגל `in…` ולכל שדה ערך (`storedAs`, ‏`piece`, ‏`itemInput`, ‏`kind`, ‏`variantOf`): רשימת המזהים והערכים בדיוק (תופס את `drums.piece`, שמתקמפל) | יחידה |
| **CR-IMPORT-1** | registry/index.ts ו־owner.ts: **רק `import type { … }` בצורת המשפט המלא** (לא `import { type X }`) מחוץ לתיקייה (נמחק בקומפילציה; אין קשת בזמן ריצה, ולכן אין מחזור). owner.ts מייבא בזמן ריצה רק את `./index`. אף קובץ registry לא מייבא קטלוג, מתאם או טבלה | סריקת imports |
| **CR-SERVER-1** | נוצר בשלב 0, אחרי שלב −1, עם הציפיות המתוקנות (בלי `GapName`); לפי סדר שמות הקבצים, דרך `lastSqlDefinition` ו־`lastCheckDefinition` (tests/sqlDefs.ts, הצהרות בעמודה 0 בלבד); הסריקה של 6.1.1 (`in (…)`, זרועות `case … when`, ‏`= '<id>'` על העמודות הנקובות, ‏**alternations בתוך regex**, ‏`alter table … constraint`) מוצאת כל רשימה; לכל אחת שורה, וההגדרה האחרונה = הציפייה שלה (`COURSE_IDS`, ‏`SESSION_COURSES`, ‏`AXES` בלי `else`, ‏`NPS_CEIL` בלי `else`, ‏`topTier` ×2, ‏`na`) | סריקת migrations ו־supabase/functions |
| **CR-PREFIX-1** | אין קידומת שהיא תחילית של אחרת; לכל משפחה בעלים, חוץ מ־custom / transcribe / licks | כל הקטלוגים |
| **CR-PREFIX-2** | אפס קידומת קורס מחוץ ל־registry אחרי שלב 3 (חוץ מ־openers.ts:1003–1005) | ratchet |
| **CR-FALLBACK-1** | אפס `] ?? 'piano' \| 'keys' \| 'ear'` מחוץ ל־`BOUNDARY_DEFAULTS` אחרי שלב 4, **חוץ מ־`themeGlyph` ו־`iconOf`** (לא לפי קורס, 2.3) | ratchet |
| **CR-ASSERT-1** | `mustCourse('sax' as CourseId)` זורק; ‏`normCourse('sax')` → null | יחידה |
| **CR-ORDER-1** | `COURSE_IDS` באותו סדר | יחידה |
| **CR-NULL-1** | לכל טבלה שהומרה: הפלט של כל צרכן זהה | הזהב, חלק 5 |
| **CR-MODE-0** | בוטל 2026-12-24: השורות של העוגב והקונטרבס נקראות, בערכים של היום | ‏`tests/modeRows.test.ts` |
| **CR-MODE-1** | `modeOf(c, {})` = ה־main לכל קורס | יחידה |
| **CR-MODE-2** | `modeOf('bass', { bassTuning: 'upright' })` = upright; כל ערך אחר = electric; לכל מצב עם `fromSetting`: קורא ב־`SETTING_READERS` (‏`Record` מלא על `SettingKey`, ‏`tsc`) | יחידה |
| **CR-MODE-3** | **לומד קונטרבס קיים**, בשתי הצורות (`bassTuning: 'upright'`, ו־`{ tuning: 'upright' }` בלי `bassTuning`, דרך `SETTING_READERS.bassTuning` = ‏`bassTuningOf`): רואה Upright מסומן, ומסלול הזהב שלו לא זז. **לומד fretless:** ‏`modeOf` = electric, ‏`bassModeLabel` = ‏`'fretless-track'` (D14), ומסלול הקונטרבס **עדיין** מוצג לו | יחידה + הזהב, חלק 9 + הסיור |
| **CR-MODE-4** | `modeFamilies('upright')` = המשפחות עם `FamilyDef.upright` = קבוצת `b-up-` | יחידה |
| **CR-UI-1** | האריח מראה "כולל קונטרבס" / "כולל עוגב", ב־320 וב־390 פיקסלים, בלי גלילה | Playwright + צילומים |
| **CR-LEVEL-1** | `level: 'own'` במצב שאינו main בלי `fromSetting` לא מתקמפל, וגם קורס שבו רק אחד המצבים `own`; מצב בלי `level` = `course`; ‏`levelKey` ייחודי, ו־`'bass.upright'` רק ברישום (ratchet) | `tsc` + יחידה |
| **CR-LEVEL-2** | ביצוע במצב upright על פריט משותף נכתב ל־`byMode.upright` ולא משנה את רמת electric, וההפך; קונטרבסיסט על `b-up-*` כותב ל־`byMode.upright`; משורג בלי `unfrettedBass` על `b-up-*`: לא נספר לאף רמה; **fretless על `b-up-*`: נספר לרמת electric**; לומד בס חשמלי בלבד: הזהב זהה לבייט | יחידה + זהב |
| **CR-LEVEL-3** | מבחן רמה במצב upright כותב רק לרשומות upright; ‏`strandsFor` כמו היום לכל כיוון; fretless במצב electric: מסלול הקונטרבס מוצג ונספר לרמת electric | יחידה + ‏levelTestPaths |
| **CR-LEVEL-4** | "קונטרבס" במסך הראשון: ‏`bassTuning` = ‏`'upright'` בלי חלון; "בס חשמלי" מחזיר את `bassTuningLast`; מפת הכישורים: שתי רמות, הפעילה מודגשת, ב־320 וב־390 בלי גלילה | Playwright + צילומים |
| **CR-LEVEL-5** | `toneturn_clean_course_levels` שומר `bass.upright`, (מפתח מפורש, מגבלות בס), ו־`toneturn_test_of` מזהה את המקטע ומחזיר `course='bass'`, ‏`mode='upright'` (dry-run בטרנזקציה עם `rollback`; התאום `tvSessionIds.test.ts`); תצוגת המורה מציגה את `bass.upright` כמו שנשמר; ‏CR-SERVER-1 עם הציפייה | dry-run + יחידה |
| **CR-UI-2** | המסך הראשון של הבס מראה את שורת "בקורס הזה" עם המצב הנבחר; של הקלידים את שורת העוגב (5.3) | Playwright |
| **CR-UI-3** | התווית הארוכה ביותר נכנסת בשורה אחת ב־320 פיקסלים בכל locale של `OFFERED` (i18n/locales.ts:41), בעברית ובאנגלית | Playwright |
| **CR-STYLE-1** | כל קורס מגדיר `styles.classical` | `tsc` + יחידה |
| **CR-STYLE-2** | `stylesFor`, ‏`normFocus` זהים אחרי שלב 7 | הזהב |
| **CR-FAKE-1** | בבדיקה: קורס `'sax'` מלא דרך הרישום, עם משפחה אחת; **כל probe של R3** (כולל חמשת ה־probes של 2.2.2) מחזיר ערך sax, ואף fallback של probe לא נדלק (SAX-REG-1); כל רשימת כלל של 2.2.3 מכילה אותו, וכל רשימה `pinned` הוכרעה. לא טענה על כל האפליקציה: האתרים של `STATIC_PINS` והקלת האריס (2.2.2) מחוץ להישג שלו | אחרי שלב 12 |

## 11. שאלות פתוחות לבעלים (לכל אחת המלצה ומה היא משנה)

**מטיוטה 4 נשארו רק שאלות מוצר.** החלטות UI וטכניות הוחלטו כאן, והשורות שלהן נשארות במקומן (מספרים לא זזים; מסמכים אחרים מצטטים אותם), עם הפניה להחלטה: ש7 → D16, ש9 → D17, ש10 → D15, ש14 → D15, ש17 → D14, ש18 → D17, ש5 → D19, ש15 → D18 (טיוטה 5).

**2026-12-05:** הבעלים ענה על ש1, ש2, ש4, ש6, ש8, ש11, ש12, ש13 ו־ש16 (B7–B12). **אין עוד שאלת מוצר פתוחה ברשימה.** השורות נשארות במקומן, וההמלצות שבוטלו מסומנות כ־superseded. מה שנשאר פתוח הוא טכני (סוף 5.6.8).

| # | שאלה | המלצה | מה זה משנה |
|---|---|---|---|
| ש1 | ~~רמה אחת לקורס, או רמה לכל מצב?~~ **הוחלט (B7, 2026-12-05): רמה ומבחן רמה לכל מצב** בבס ובקונטרבס, תרגילים ממקור אחד מתויגים לפי מצב | ~~רמה אחת לקורס~~ (superseded) | 5.6, שלב 14 |
| ש2 | ~~משפחות הקונטרבס גלויות לכל בסיסט?~~ **הוחלט (B9): כמו היום**, גלויות לכל בסיסט; מה שנספר לרמה לפי המצב (5.6.2) | — | אין שינוי בנראות |
| ש3 | (סקסופון: קורס אחד או לפי סוג) | **נענה ב־SAX Q17**, לא כאן | — |
| ש4 | ~~יוקללה: משפחות משלו?~~ **הוחלט (B9): משפחות משלו** (`g-uke-*`), ועוד משפחות גיטרה שעובדות בכל כיוון; רמה משלו כשיירשם (5.6.1) | — | בלי תוכן אין מצב (5.4) |
| ש5 | ~~עוגב על האריח~~ **הוחלט (D19):** "כולל עוגב" כבר עכשיו; "Hammond" רק עם משפחת Hammond | — | האריח של קלידים משתנה בשלב 10 |
| ש6 | ~~ברירת המחדל של הסגנון ללומד חדש~~ **הוחלט (B11): (א)**, ג׳אז מסומן מראש, קלאסי בלחיצה אחת. (ב) ו־(ג) נדחו | — | אין שינוי (7.2.4) |
| ש7 | ~~הקלאסי בבס~~ **הוחלט (D16):** ‏`na`, הערך של היום, עד ש־SPEC-CLASSICAL מתייג רמות בס מאומתות | — | אין שינוי (7.2.2) |
| ש8 | ~~צעדי ליבת הג׳אז ללומד קלאסי~~ **הוחלט (B12): (ב)**, נספרים בתוך 40% ה"גם"; ב־Ear לכולם; בכלי תוספת | — | שלב 11 (7.2.5) |
| ש9 | ~~שמונת ה־KNOWN_GAPS~~ **הוחלט (D17):** שני באגי משחקי הקול מתוקנים בשלב −1, לפני שלב 0; ששת האחרים בשלב 13, אחד אחד, בסדר של 4.3 | — | שם משחק במקום id גולמי, ומשחק לא מאומת מסומן כלא מאומת, כבר עכשיו |
| ש10 | ~~הנוסח על האריח~~ **הוחלט (D15):** מילים + סמל | — | — |
| ש11 | ~~מצב עם מבחן רמה וצירים משלו, או רק תצוגה?~~ **הוחלט (B7):** בס וקונטרבס עם רמה ומבחן רמה משלהם (אותם צירים, מחושבים בנפרד); עוגב תצוגה בלבד; יוקללה כמו הקונטרבס | ~~upright: ה־strand של היום~~ (superseded) | 5.6.1, ‏5.6.4 |
| ש12 | ~~מצב נבחר שנשמר?~~ **הוחלט (B8):** הבחירה נשמרת בהגדרות הכלי (`bassTuning`), בלי `courseModes`; נוסף רק `bassTuningLast` (D23) | — | 5.6.6 |
| ש13 | ~~לחיצה על "קונטרבס" במסך הראשון~~ **הוחלט (B8): (א)**, מחליפה מיד, נשמרת, הפיכה, **בלי שאלת אישור**; שתי הרמות במפת הכישורים | ~~(ב) עם אישור~~ (superseded) | 5.6.6 |
| ש14 | ~~תחנה בפותחן~~ **הוחלט (D15):** תחנה אחת לכל מצב שאינו main | — | הפותחן של בס וקלידים מתארך בתחנה |
| ש15 | ~~ids וקידומות~~ **הוחלט (D18):** ‏`trumpet` / ‏`tpt-`, ‏`flute` / ‏`fl-`, ‏`violin` / ‏`vn-`, ‏`clarinet` / ‏`cla-`; ‏`s-` נשאר | — | קבוע לתמיד: ids נשמרים בפריטים |
| ש16 | **הוחלט (B10, 2026-12-05): (א)**, R1 עכשיו ו־R6 אחר כך (הבעלים העיר שהשאלה נוסחה גרוע). **ההיקף של R1.** אישרת (2026-12-04) "רישום אחד, שמחליף כ־212 בדיקות קורס ב־App.tsx וכ־25 רשימות מקומיות". **ה־212** הוא מספר האזכורים הגולמיים של מזהה קורס ב־App.tsx במחקר (RIE §1.2; היום 234 מחרוזות `'<קורס>'`); **החלטות** מתוכם, לפי ה־ratchets: 186 התאמות ב־146 שורות (104 השוואות קורס, 70 `??`, חברות אחת, 7 השוואות כלי, 4 רשימות). מה שהמסמך מספק: **ה־25 הרשימות** (20 unions, 19 + 3 + 5 טבלאות) ו־**כל הסיווג** (55 + 8 קידומות, 5 רשימות regex, 8 ברירות מחדל) מוחלפים. ב־App.tsx: כל 146 השורות רשומות עם בדיקה (2.4); מ־104 השוואות קורס ל־**≤ 30**, ו־56 `?? 'ear'` לברירת מחדל אחת עם שם; מסכים שלמים לפי קורס נשארים ל־R6. מחוץ ל־App.tsx, ‏395 + 373 השוואות **מוקפאות** (לא עולות), לא מוסרות. (א) R1 כך; (ב) R1 + R6 (פירוק App.tsx למודולי קורס) לפני סקסופון | **(א)**: מספיק כדי שקורס חדש לא יתנהג כפסנתר בשקט; R6 אחר כך, בלי לעכב את הסקסופון | (ב) מוסיף שלב L גדול לפני סקסופון |
| ש17 | ~~לומד fretless~~ **הוחלט (D14):** מצב תצוגה ב־`courseView` ("בס fretless · כולל מסלול הקונטרבס"), לא מצב שלישי; ‏`modeOf` דו־ערכי | — | — |
| ש18 | ~~רמת התופים בשרת~~ **הוחלט (D17), דיווח ולא שאלה:** תיקון בשלב −1 (migration ב־dry-run), ‏`jazz` / ‏`exam` נשארים לקריאה | — | חברים ומורים יראו את רמת התופים; שום נתון קיים לא נמחק |

## 12. סבבי סקירה

### סבב 1 (2026-12-04): לא נקי. 4 חוסמים, 12 לתיקון, 10 קטנים

| # | ממצא | התיקון בטיוטה 2 |
|---|---|---|
| B1 | המסווגים חלוקים (`g-bass`, ‏`v-*`, ‏licks/custom/transcribe, משחקים, ids ליקים); "מסווג אחד" היה משנה תשובות | 2.2.1 (טבלה, חמישה KNOWN_GAPS); D4 (תצוגות legacy); 4.3; שלב 3 ושלב 13; R3: ‏`EDGE_FAMILIES`, ‏`LICK_IDS`, ‏`KNOWN_GAPS` (`6b3c53ab`); `gameKeys` נכנס לרישום |
| B2 | המלאי חסר | 2.2 (regex, ‏`evenCvWrites`), 2.3 (`??` ‏200), 2.4 (App.tsx), 2.5 (טבלאות לפי כלי, `case`), **2.7** (טבלה לפי קובץ, היקף כן); "מקום אחד" תוקן (1.1); ‏CR-FAKE-1 צומצם; ratchets מונוטוניים ב־R3 |
| B3 | אין הוכחה התנהגותית | D13 (שער מלא + e2e); שלב 7½ (`courseView`); זהב חלקים 8–9; Ear, ‏portableSettings, קישורים ומורה (8.2); daGolden מכסה רק keys/guitar/bass |
| B4 | upright מול `bassTuning` | D8; 5.2 (המצב נגזר, השער נפרד, טבלת שדות); CR-MODE-3 (כולל fretless) |
| S1 | ratchets ומלאי באותו commit | סעיף 9, פתיח |
| S2 | הסקיצה לא מתקמפלת | 4.1: נבדק ב־`tsc --strict`, ‏`as const satisfies`, ‏Equals, מוטציה |
| S3 | טבלת unions | 4.4 |
| S4 | רק פרימיטיבים | D12; ‏CR-IMPORT-1 |
| S5 | ערכי היום עם מקור | 4.2 (`sung`, ‏`topTier('ear') = 8`, ‏`TestCourse` בלי ear) |
| S6 | כיסוי לפי אתר; ratchets כלליים | 2.6; R3 (8 דפוסים) |
| S7 | אילוצי שרת | 6.1.1; ‏CR-SERVER-1 (כולל phrase_challenges ותקרת voice) |
| S8 | עוגב וכלל הרישום; ש2 | 5.4 (עוגב נרשם); ש2 תוקן |
| S9 | CR-UI-3 | בלי חיפוש; התווית הארוכה ב־320 בכל `OFFERED` |
| S10 | החלטות הבעלים בקלאסי | 3.1; ש6 ו־ש8 מדויקות; 7.4; ‏`'canMain' \| 'addOnOnly' \| Na` |
| S11 | החלטות חבויות | ש12–ש15, ש7 |
| S12 | שדות מתים | 4.1 (טבלת "נוסף בשלב") |
| קטנים 1–10 | 27 קבצים; 86 / ‏105 / ‏56; ‏styles.ts:35/:42/:48; ‏`engine/drills/topLadder.ts`; ‏41 השוואות `s.activeCourse` (4 voice); 18 + 3 unions; ‏`phraseWireDefault` רק בגבולות; ש3 → SAX Q17; ‏electric → ‏`bass`; שלב 3(ו) בלי openers.ts:1003–1005 | תוקנו במקומם |

**תיקונים שמצאתי בעצמי בטיוטה 2:** ‏piano.ts:53 הוא פסנתר upright, לא בס (4.2); ‏`MAIN_STYLES` הם 8, לא 4 (7.1); ‏`courseOfInstrument` (channelPlan.ts:31) הוא מסווג נוסף עם `'keys'`; ‏`DRILL_PREFIX` הוא אתר רביעי של `gBassAsGuitar`.


### סבב 2 (2026-12-04): לא נקי. 3 חוסמים, 14 לתיקון, 8 קטנים

| # | ממצא | התיקון בטיוטה 3 |
|---|---|---|
| B1 | `gameKeyTitle` ו־`itemIdVerified` (‏`[kgb]`) חלוקים עם `isGameKeyFamily` (‏`[kgbv]`): משחק קול בלי שם, ותמיד מאומת | 2.2.1 (טבלת המשחקים, `voiceGameTitle`, ‏`voiceGameVerified`); תצוגות `gameTitle` / ‏`gameVerified` (4.3); עמודות ב־R3 ובזהב חלק 1; היעד של `regexPrefix` לא מכריח אותם לרישום (2.7); ראשונים בשלב 13 |
| B2 | אין הוכחה לשלבים 7½ / 8 | `e2e/courseTour.spec.ts` בשלב 0, לפני כל שינוי (8.2, CR-TOUR-1); ‏keys, ‏guitarP2, ‏voiceP2 בשער, ועוד ארבעה ב־7½–10; תנאי יציאה של שלב 8 |
| B3 | CR-SERVER-1 לא יכול לעבור; רשימה חסרה | 6.1.1: ‏`clean_course_levels`, ציפייה מוצהרת לכל רשימה, צירים מול `AXES`, פער שרת `drumsLevelDroppedOnServer`, שלב 13ב, ש18 |
| S1 | תצוגה לפי משפחה לא מספיקה | overload לכל תצוגה, עם טיפוס מדויק; שלוש לפי פריט (4.3) |
| S2 | R3 בודק 5 מסווגים על 12 משפחות | 8 עמודות על כל הקטלוגים + 14 קצה; פערים כ־predicates; ‏`transcribeAsPianoEvenness`; ‏CR-GAPS-1 מצומצם למה שנבדק |
| S3 | ratchets אפשר להעלות; ירידה שקטה | ספירה = תקרה; השוואה ל־HEAD עם `RAISES`; אין סכום קבוע (2.6, R3) |
| S4 | `courseCompare` צר | דפוס רחב (`…course`, ‏`activeC`, הפוך, ‏`includes`): ‏396 ב־73, ‏App.tsx ‏104; 2.4 תוקן |
| S5 | שורות 11 ו־16 טאוטולוגיה; `upright.ladder` מתקמפל | דגלים `in…` לפי מזהה; ‏`piece` / ‏`itemInput` כנתונים; ‏`IdsIn`, ‏`CourseWith` מוגדרים; מוטציות; ‏CR-FLAGS-1 |
| S6 | "בלי imports" סותר D9 / D10 / משפחות המצב | `import type` מותר (D12, CR-IMPORT-1); ‏`modeFamilies` ב־plan.ts; הבעלים של `b-up-*` הוא `bass` (4.3) |
| S7 | `modeOf` על `bassTuning` גולמי | `modeOf(c, bassTuningOf(s))`; ‏CR-MODE-3 עם המפתח הישן |
| S8 | fretless: "חשמלי" ליד מסלול קונטרבס | ש17 |
| S9 | שלב 6 משנה ערכים | טבלה לכל שימוש, אותם ערכים; שמות עם `lower()` (סעיף 9) |
| S10 | מלאי הקלאסי מודד את הדבר הלא נכון; הציטוט | 7.4 לפי `styleOfLevel` (9 / 0 / 0 / 0 / 0), מה ה־DA עושה עם שכבה ריקה, הקלטים ל־SPEC-CLASSICAL; ש7 → `'addOnOnly'`; ‏B5 כלשונה |
| S11 | R1 מספק פחות מהאישור | ש16, עם המספרים |
| S12 | SAX משתמש בשמות של טיוטה 1 | נספח ב: טבלת שמות; ‏`playback` נוסף בשלב 4 של SAX |
| S13 | `phraseInstrument`, ‏`skillInstrument` | 2.2.1; ‏`PHRASE_IDS` ב־R3; זהב חלק 1; תצוגה `itemPhraseInstrument` |
| S14 | כלל הכתיבה מחדש של הזהב | 8.2: לפי חלק, רק בשלבים 0 / 10 / 11 / 13, עם diff לבעלים; JSON קריא |
| קטנים 1–8 | `activeCourseEntryault`; מצבים בשלב 1 מול 9; ‏`regexPrefix` בלי `.exec`; קבוצת הפער לא נבדקת; ‏CR-FALLBACK-1 בלי `themeGlyph` / ‏`iconOf`; מה הקלידים מראים; ‏`[]` במקום "—"; סגנונות הליקים בשרת | תוקנו: 4.3; ‏CR-MODE-0; דפוס `regexPrefix` חדש (30 ב־22); ‏`GAP_SIZES`; ‏CR-FALLBACK-1; 5.3; 2.2.1; 6.1.1 |


### סבב 3 (2026-12-04): לא נקי. 2 חוסמים, 10 לתיקון, 8 קטנים

| # | ממצא | התיקון בטיוטה 4 |
|---|---|---|
| B1 | הסיור לא רואה את רוב החלטות הקורס של App.tsx; לא דטרמיניסטי; בלי fretless והמפתח הישן; בלי כלל להקלטה מחדש | 2.4: ‏`appCourseSites.json` (108 שורות לפי טקסט, 175 התאמות), סוג בדיקה לכל שורה (`tour` / ‏`click` / ‏`verbatim`), נבדק ב־R3 (CR-APP-1); 8.2: שעון קבוע, שני לומדים זרועים, MIDI, ארבעה כיווני בס, לחיצות, כלל הקלטה מחדש |
| B2 | רשימות קורסים בתוך regex, ו־path.ts:887 שנופל לבס | 2.2.2: חמשת האתרים + ‏`SESSION_COURSES` / ‏`toneturn_test_of` (מ־SAX סבב 5), ‏path.ts:887, הקלת האריס; ratchet `courseIdInRegex`; חמישה probes (הקורס המזויף מקבל null); ‏`STATIC_PINS`; שלב 4 גוזר את רשימות ה־regex מ־`COURSE_IDS` (‏`SESSION_COURSES` נשאר מילולי) |
| S1 | רשומת פער לא נועצת את הערך השגוי | `today` בכל רשומה, ובדיקה שהערך זהה (2.2.1, CR-GAPS-1). המוטציות m4b / ‏m5 של הסוקר נכשלות עכשיו |
| S2 | ratchets חד־כיווניים רק לפני commit; בלי git נפתח; שינוי דפוס פוטר | הבסיס הוא התקרות של `origin/main`, לא HEAD; דפוס ששונה נספר גם בדפוס הישן; ‏`PATTERN_CHANGES`, ‏`NEW_RATCHETS`; רשומות stale נכשלות; בלי git מחוץ ל־CI נכשל (2.6) |
| S3 | `.includes('<קורס>')` מילולי לא נספר | ratchet `courseMembership` (29 ב־13); ‏`plays` / ‏`coursesFromProfile` בשלב 2 |
| S4 | חצי מהתאמות הקידומת אינן קורס | `NON_COURSE_PREFIXES` (‏shortPrefix 59, ‏regexPrefix 8); ‏`[…].includes(<כלי>)` לא נספר כקורס |
| S5 | שתי רשימות שרת חסרות; אין כלל סריקה; האם ה־migration הוחלה | 6.1.1: ‏phrase_challenges.sql:368 (‏`NPS_CEIL`), ‏teacher_view_0.sql:349, ‏`toneturn_test_of`, הצירים :325–334 עם `else`, שורות `na`; כלל הסריקה (כולל regex); נבדק על ה־DB החי: הוחלה, והבאג חי |
| S6 | ה־unions לפי id סותרים את `storedAs: 'sax'` של SAX | `UnionKey = storedAs ?? id` (D7, 4.1); ‏`kind: 'wind'`, ‏`itemInput: 'mic'`; כלל שורה למצב (`variantOf`) כדי ש־`upright.inLadderInst: true` עדיין ייכשל |
| S7 | ש10, ש14, ש17 הן החלטות UI | D14 (fretless כמצב תצוגה), D15; ש13 נשארת שאלה |
| S8 | ש7 הציעה אפשרות ריקה | D16: ‏`na` |
| S9 | שני באגים וחוסר בשרת מחכים ל־L | שלב −1 (D17); ש9 ו־ש18 הוחלטו; KNOWN_GAPS → 6 אחרי שלב −1 |
| S10 | `itemPhraseInstrument` מאחד שתי התנהגויות | שתי תצוגות: `phraseItem`, ‏`phraseSkill`; ‏`licks:phrase:sax` בזהב חלק 1 |
| קטנים 1–8 | הנעיצה של נספח ב; צורת `import type`; ‏owner.ts מייבא `KeyInstrument`; ש16 "55 + 11"; מוטציות שמתקמפלות; ‏`drillPrefix` ל־ear / ‏voice ובשלב 6; ‏CR-TYPE-2 והלא מיוצאים; שורת הצירים; m7 | נספח ב (‏8744a5a3 → ‏bf6bd965); D12, CR-IMPORT-1; ‏`IdsIn<'inKeyInstrument'>`; ש16 "55 + 8" ומה ה־212; שתי המוטציות נכשלות עכשיו (כלל השורה); ‏`boolean \| null`, רק בשלב 3; ייצוא בשלב 5; :325–334; ‏`today` מראה גם את m7 |

**עם SPEC-SAX v6 (bf6bd965):** ‏`piece` של sax הוא `'sax-alto'` / ‏`'sax-tenor'`; ‏`maxHz` 1760 / 1320 (6.2); ‏`pianoTouch` = false דרך `touch: null` בשורה (4.1); ‏`'sax'` נוסף **בסוף** `SESSION_COURSES` ו־`toneturn_test_of` (6.1.1); הקלת האריס לפי תפקיד (בוטלה ב־SAX v7, מטה).

**עם SPEC-SAX v7 (55df8909, אחרי סבב 6 שלו) ובדיקת ה־DB של המתאם:** הקלת האריס לא משתנה ב־SAX (Q24 שלו); ‏2.2.3 (‏`courseListLiteral` ‏102 ב־41, ‏`LITERAL_LISTS` 37, ‏CR-LIST-1) סוגר את ~15 הרשימות המילוליות; ‏CR-SERVER-1 קורא לפי סדר שמות, דרך `lastSqlDefinition`, ו־migration חדשה אחרי 20270107; ‏teacher_view_0 מוחלת חיה (6.1.1); ה־migration של sax היא `20270108000000_toneturn_sax_course.sql` (SAX v7).

### סבב 4 (2026-12-04): לא נקי. 3 חוסמים, 9 לתיקון, 9 קטנים

| # | ממצא | התיקון |
|---|---|---|
| B1 | ה־ratchet החד־כיווני היה שובר את ה־deploy של main במיזוג הבא (בסיס `origin/main` ב־clone רדוד של CI) | **commit נפרד, 7a8cd746:** ‏`fetch-depth: 2`; ב־CI הבסיס הוא ההורה הראשון (`HEAD~1`), ‏stale רק אזהרה; נבדק בסימולציה על commit מיזוג, עם ובלי `origin/main` (2.6) |
| B2 | `LITERAL_LISTS` היה מדגם (37), לא מלאי; החלטות `pinned` בלי טיפוס | 2.2.3: **כל** 102 ההתאמות מסווגות (25 כלל, 63 החלטה, 14 תוכן); ‏`DECIDE` (54 שורות) מסוג `Record<CourseId, boolean>` ב־`satisfies`; תאומי `perCourse` חולקים את שורת התג; שורות styles.ts:44–50 הן החלטות; ratchet חדש `courseKeyedLiteral` |
| B3 | זהב וסיור קפואים משלב 0 נשברים מכל שינוי לא קשור, והקלטה מחדש הופכת לשגרה | **A/B לכל שלב** מול ההורה של ה־commit, באותה ריצה; קובצי שלב 0 בסיס קריא (8.2, 9, D13) |
| S1 | שורות App.tsx בלי התאמה (`['ear']`, ארגומנטים קבועים, :5492, השוואות כלי) | 2.4: כל שורה עם מזהה במירכאות, ועוד `instCompare` ו־`courseListLiteral`; 146 שורות; ‏`not-course` עם `why` |
| S2 | handlers, כתיבות ומזהי סשן סווגו `tour` | כולם `verbatim`, כולל :5632 (`?? 'keys'` שקט במזהה סשן); online / duel `verbatim`; R3 אוסר `tour:*` עליהם; CR-TOUR-1 דורש שכל route הוקלט |
| S3 | הסיור לא מוגדר עד הסוף | 8.2: MIDI כמו midi.spec.ts:11–14, ‏`timezoneId` ו־locale, זריעה ב־localStorage, seed ל־`Math.random`, Supabase חסום, תקציב (en לכל route, he לשלושה מסכים, MIDI בבית) ו־shards |
| S4 | ratchet שנמחק והיקף שצומצם לא נתפסו; השוואות על תוצאת קריאה לא נספרו | `REMOVED_RATCHETS`; היקף (`all` / ‏`not-audio`) בקובץ התקרות, נבדק כשינוי דפוס; ‏`instCompare` סופר `…) === '<id>'` (373 ב־100) |
| S5 | מנגנון `verbatim` לא מוגדר | `view` + ‏`expr` מ־7½, טבלת שינוי שמות קבועה (2.4) |
| S6 | עזרי SQL כפולים; CHECK לא נקרא; עמודות ה־`= '<id>'` לא נקובות | `lastSqlDefinition` = ‏`latestBody` של SAX, ‏`lastCheckDefinition(table, column)`, ב־tests/sqlDefs.ts; עמודה 0 בלבד; חמש עמודות נקובות (6.1.1) |
| S7 | שם ה־migration של שלב −1 וה־dry-run | `20270107120000_toneturn_course_levels_drums.sql`, לפני 20270108 של SAX; dry-run בטרנזקציה עם קלט קבוע ו־`rollback` (6.1.1) |
| S8 | `'sax'` שמור לא ממופה חזרה; ‏`fromSetting` נעול ל־`bassTuning` | שורה ראשית `'sax'`, טנור `variantOf: 'sax'`; ‏`MainRowOk`; ‏`SettingKey` (SAX שלב 4 מוסיף `'saxType'`); ‏`drillInstrument` (4.3) |
| S9 | הקלת האריס לא ננעצה | ב־`STATIC_PINS` (engine/drills/analyze.ts) |
| קטנים 1–9 | סכומים קבועים; כותרת tvResultKind; ‏CR-SERVER-1 עם `GapName`; כלי קשת; עוגנים; (S2); ש5 / ש15; ש6; הצמדה ל־SAX | הסכומים נגזרים מהתקרות; הכותרת נשארת כהיסטוריה; CR-SERVER-1 נוצר מתוקן; ‏`kind: 'bowed'` (4.1, 6.2); עוגנים על שמות הצהרה; D18, ‏D19; ש6 → (ג), עם ההיפוך מפורש; SAX v9 בכל מקום שאינו היסטוריה |

**עם SPEC-SAX v9 (f72e3a3b, אחרי סבב 8 שלו):** השורה הראשית `'sax'`, טנור `variantOf: 'sax'`, ‏`fromSetting` עם `saxType` (S8); שורה 9 של ה־migration של SAX מתחילה מהגוף של `20270107120000_toneturn_course_levels_drums.sql`, כך ש־drums לא נזרק שוב (S7); ‏`latestBody` (= ‏`lastSqlDefinition`) ו־`lastCheckDefinition` ב־tests/sqlDefs.ts, בעמודה 0 (S6); טבלה (1ג) ב־9.1 שלו משתמשת בשמות של `LITERAL_LISTS` / ‏`DECIDE`, ו־`instrumentCourse` הוא שאילתת רישום (`courses-with:HubInst`), לא שורה מקובעת; ערכי D10 של sax: ‏jazz, ‏pop, ‏classical = `'canMain'`, השאר Na; ‏`kind: 'wind'`, ‏`itemInput: 'mic'`, ‏`touch: null` מאומצים.

**עם SPEC-SAX v10 (e510efd4, אחרי סבב 9 שלו):** אין שינוי בממשק של הרישום. בשלב שלו: ‏`TECH_COURSES` מתפצל לפי פעולה (melody, ‏transcribe, ‏technique, ‏comp), כלומר שורת `DECIDE` אחת הופכת לארבע, באותו commit עם המערכים (2.2.3); ‏`plays: ['sax']` ו־`INSTR` בלי `winds`; ‏`saxType` מסונכרן עם `settings.instrument` (Eb / ‏Bb), כלל של SAX, לא של הרישום. ההצמדה כאן: SAX v10.

### סבב 5 (2026-12-04): לא נקי. חוסם 1, 5 לתיקון, 9 קטנים

| # | ממצא | התיקון |
|---|---|---|
| B1 | courseWiring.test.ts ‏~115 שניות לבד, ונכשל ב־timeout תחת עומס: כל ratchet קרא את src/ מחדש | **commit נפרד, ccac2af2:** כל קובץ נקרא פעם אחת, הספירות נשמרות לפי (דפוס, דגלים, היקף), ובדיקת היחידה של הבסיס עם מונה מוזרק; החד־כיוונית ~3–11 שניות, היחידה ~40 מ״ש (2.6) |
| S1 | main מתקדם ב־fast-forward, ולכן `HEAD~1` רואה רק את ה־commit האחרון של ה־push | **ccac2af2:** הבסיס ב־CI הוא `github.event.before` (`RATCHET_BASE`, מובא ב־pages.yml), עם נפילה ל־`HEAD~1`; פער `cancel-in-progress` כתוב; ניקוי ה־stale ברשימת ה־deploy (2.6) |
| S2 | `courseListLiteral` לא רואה מערך עם מזהה באותיות גדולות (SettingsScreen.tsx:608) | `L_ANY` = ‏`'[A-Za-z0-9-]+'`; ‏103 ב־41; השורה `content` עם סיבה (2.2.3) |
| S3 | הזריעה של הסיור כתבה ל־localStorage, וההתקדמות ב־IndexedDB | IndexedDB `toneturn`/`kv`, ‏`toneturn.epoch` ו־`PROGRESS_CUTOFF`, מחיקת `PROGRESS_DBS`, בדיקה בשני המקומות (8.2) |
| S4 | מנגנון ה־A/B לא מוגדר; עלות לא נמדדה | worktree של ההורה, vitest נפרד עם נתיבי import של שלב 0, שרת שני לסיור, A/B לכל commit בשלב של כמה commits; עלות נמדדת (8.2) |
| S5 | `verbatim` סותר את שלב 8; טבלת השמות חסרה צורות | `view: null` = נשאר ב־App.tsx, בתוך תנאי היציאה; ‏`settings?.activeCourse`, ‏`['ear']`, ‏`.instrument`; שינוי לפי אסימון, לא אחרי `.` (2.4) |
| קטנים 1–9 | מבוא 4.1 ישן; הצמדה ל־SAX v12; ‏`tp-` / ‏`cl-`; ‏`?? 'piano'` בשורת tour; שורה ראשית שנייה; ‏`courseKeyedLiteral` שורה אחת; היקף לפי שם; ניסוח `lastCheckDefinition`; דוגמאות ה־routes | מבוא מתוקן; ‏SAX v12.1 (`fromSetting` במצבים, ‏`SETTING_READERS`); ‏`tpt-` / ‏`cla-`; שתי השורות `verbatim` ו־R3 אוסר נפילה שקטה ב־tour; ‏`MainIdOk`; המגבלה כתובה; ‏`scopeDefs` בקובץ התקרות; ‏`create table` הראשון והמשך שורה; הרשימה של היום |

**עם SPEC-SAX v12.1 (98eb23e9):** צורת `fromSetting` אחת, במצבים של הקורס (alto ‏`null`, ‏tenor ‏`{ key: 'saxType', values: ['tenor'] }`), ‏`SettingKey` = ‏`'bassTuning' | 'saxType'`, ו־`modeOf(c, settings)` עם קורא לכל מפתח (4.3). ‏`ladderStyleOf` ו־`styleHiddenUncached` (אתרים לפי כלי, SAX v11) הם עבודה של SAX שלב 4 על הקטלוג, לא שדה ברישום.

### טיוטה 7 (2026-12-06): החלטות הבעלים, בלי סבב סקירה
- **B7–B12** (3.1) מ־2026-12-05; ש1, ש2, ש4, ש6, ש8, ש11, ש12, ש13, ש16 סגורות (11).
- **חדש:** 5.6 (רמה לכל מצב), ‏D20–D23, שלב 14, ‏CR-LEVEL-1…5. ‏7.2 ו־7.3 לפי B11, ‏B12.
- **הסבב הבא** צריך לבדוק במיוחד את 5.6.3 (`byMode`, ביצוע במצב שהמשפחה לא שייכת לו) ואת 5.6.7 (השרת).

---

## נספח א: הקבצים שכל שלב נוגע בהם

- **שלב −1:** gameKeys.ts, ‏verifiedContent.ts, ‏`supabase/migrations/20270107120000_toneturn_course_levels_drums.sql` (dry-run קודם, 6.1.1), ‏`tests/courseWiring.test.ts`.
- **שלב 0:** ‏tests/sqlDefs.ts (`lastSqlDefinition` = ‏`latestBody`, ‏`lastCheckDefinition`; ‏safetyFloor.test.ts ו־boardNames.test.ts עוברים אליו, אם SAX לא העביר קודם), ‏tests/tvResultKind.test.ts, ‏e2e/courseTour.spec.ts, ‏e2e/fixtures/courseTour/.
- **שלב 3:** הטבלה של 2.2 (27 קבצים) + ‏progress.ts, ‏gameKeys.ts, ‏verifiedContent.ts, ‏keyMastery.ts, ‏analyze.ts.
- **שלב 4:** courses.ts, ‏encore/assign.ts, ‏ui/dailyPlan.ts, ‏ui/drillAreas.ts; פרמטרים `= 'piano'`: 16 קבצים; שרשרות טרנרים: 33 קבצים; ‏sungRule.ts.
- **שלב 5:** 2.1.
- **שלב 6:** 2.5 (כולל channelPlan.ts, שש טבלאות הטווח, חמש טבלאות השמות).
- **שלב 7:** dailyAllocation.ts, ‏drills/tiers.ts, ‏testPlacement.ts, ‏ui/levelTestWrite.ts, ‏ui/levelTestMigrate.ts, ‏ui/dailyPlan.ts, ‏sungRule.ts, ‏styles.ts, ‏ladderFacts.ts.
- **שלבים 7½–8:** ui/courseView.ts, ‏ui/App.tsx, ‏tests/fixtures/appCourseSites.json.
- **שלב 10:** ui/CourseSwitcher.tsx, ‏ui/Onboarding.tsx, ‏ui/SettingsScreen.tsx, ‏ui/CourseStart.tsx, ‏content/openers.ts, ‏i18n.
- **שלב 4 (נוסף):** repertoire.ts, ‏repLibrary.ts, ‏itemAssign.ts, ‏styleFocus.ts, ‏sessionIds.ts, ‏path.ts, ‏intake.ts, ‏newGamesKit.ts; רשימות הכלל של 2.2.3: styles.ts, ‏courses.ts, ‏badgeCtx.ts, ‏badgeText.ts, ‏socialRound.ts.
- **שלב 6 (נוסף):** רשימות ה־`pinned` של 2.2.3 → דגלי שורה (snapshot.ts, ‏channelPlan.ts, ‏badgeCatalog.ts, ‏badgeLicks.ts, ‏insightCards.ts, ‏repLibrary.ts, ‏dailyAllocation.ts, ‏cloud/challenges.ts).
- **שלב 13:** ששת `KNOWN_GAPS` אחד־אחד, עם `tests/courseWiring.test.ts` ו־`registryGolden` חלק 1.

## נספח ב: מה מגיע מ־SPEC-SAX, והשמות ש־SAX צריך ליישר

- `MonoProfile`, ‏`MonoId`, ‏`OctavePolicy` (SAX §7.1): מיובאים כ־`import type { … }`, לא מוגדרים כאן; נכנסים ל־`INSTRUMENT_DEFS` בשלב 4 של SAX (D9).
- `PieceInstrument.capture` (SAX §8.3): במתאם, מחוץ לרישום (D12). הרישום מחזיק רק את מזהה המתאם (`piece`).
- רשימת הבדיקה של sax (SAX §9.1, על `wiringGaps` של R3) היא מקרה פרטי של CR-FAKE-1.
- `sungRule` מצטמצם ל־`'ear' | 'voice'` (SAX G7): בשלב 7 כאן, או בשלב 2 של SAX, מה שקודם; לא פעמיים.
- קורס אחד או לפי סוג: **SAX Q17** (5.5).

**השמות ש־SPEC-SAX v4 השתמש בהם** (מטיוטה 1 של R1). **המסמך הזה לא עורך את SPEC-SAX.** הרשימה נשלחה לכותב SAX. ‏**SAX v5 ב־8744a5a3** ("registry names per SPEC-COURSE-REGISTRY's renames list") עבר לשמות של עמודת R1, כולל `InstrumentDef.playback` / ‏`{ sampleSet }` (ב־1d27d9e8 הם עוד חסרו); ‏**SAX v9 (‏f72e3a3b)** שומר אותם:

| ב־SAX v4 | ב־R1 טיוטה 4 (ו־SAX מ־8744a5a3) | נוסף בשלב |
|---|---|---|
| `InstrumentProfile` | `InstrumentDef` (בטבלה `INSTRUMENT_DEFS`) | R1 שלב 1 |
| `InstrumentProfile.input.mono` | `InstrumentDef.mono` (שדה עליון, `import type { MonoProfile }`) | SAX שלב 4 |
| `InstrumentProfile.piece` (המתאם) | `InstrumentDef.piece` (מזהה בלבד; המתאם נשאר ב־piece/instrument.ts). ‏sax: ‏**`'sax-alto'` / ‏`'sax-tenor'`** (SAX v9) | R1 שלב 1; ערכי sax ב־SAX שלב 4 |
| `InstrumentProfile.playback` (מערך הדגימות, SAX-LEGAL-2) | `InstrumentDef.playback: { sampleSet: string } \| 'piano-fallback'` (מזהה של סט דגימות; המערך נשאר ב־audio/) | **SAX שלב 4** (הקורא הראשון) |
| `CourseDef` (של הרישום) | `CourseEntry` (בטבלה `COURSE_DEFS`); ‏`CourseDef` של courses.ts:24 הוא טיפוס התצוגה ונשאר | R1 שלב 1 |
| `CourseDef.daSource` | `CourseEntry.daSource: 'matrix' \| 'vocal' \| null` (+ ‏`'mono'` כש־sax נרשם) | R1 שלב 7; ‏`'mono'` ב־SAX שלב 4 |
| `familyOwner` / ‏`drillInstrument` | ללא שינוי בשם; ‏`familyOwner(x: { family })` מקבל אובייקט | R1 שלב 3 |
| "רישום `'sax'` ב־R1 (`CourseDef`, ‏`InstrumentProfile` עם `input.mono`)" | שורה ב־`COURSE_IDS` + ‏`COURSE_DEFS`, ושורות ב־`INSTRUMENT_IDS` + ‏`INSTRUMENT_DEFS` (`'sax'`, ‏`'tenor'`) | SAX שלב 4 |

**מה טיוטות 4–5 הוסיפו, ו־SAX אימץ** (S6 של סבב 3 ב־SAX v8; ‏S8 של סבב 4 ב־SAX v9):

| שדה | ערך sax | למה |
|---|---|---|
| `kind` | **`'wind'`** (חדש בטיפוס; אף ערך קיים לא מתאים) | `itemInput` נגזר ממנו |
| `itemInput` | **`'mic'`** (SAX v8–v9) | ‏`KindInput['wind']`; נכנס ל־`ItemInput` רק עם השורה |
| `storedAs` | `'sax'`, לשניהם | מפתח ה־union (D7): ‏`TierInst += 'sax'`, ‏`BOUNDS.sax` מתקמפלים |
| id ו־`variantOf` | השורה הראשית **`'sax'`** (אלט, `variantOf: null`), ו־**`'tenor'`** (`variantOf: 'sax'`) | ‏`MainRowOk`: ‏`'sax'` שנשמר ממופה חזרה לשורה אחת; כלל השורה: לטנור אין דגלים משלו, ו־`storedAs` שלו = של `'sax'` |
| `COURSE_DEFS.sax.modes` (בקורס, לא בכלי) | `[{ id: 'alto', instrument: 'sax', fromSetting: null }, { id: 'tenor', instrument: 'tenor', fromSetting: { key: 'saxType', values: ['tenor'] } }]` | צורת הבס; ‏`SettingKey` כבר מכיל `'saxType'`, ו־`modeOf` קורא אותו דרך `SETTING_READERS` (SAX v12) |
| דגלי `in…` | על השורה **`'sax'`** בלבד | ה־union מקבל `'sax'` פעם אחת |
| `touch` | **`null`** (‏`pianoTouch` = false; SAX v9) | touch.ts:109 היום מחריג רק guitar ו־bass |
| `capture.maxHz` (במתאם) | אלט 1760, טנור 1320 (SAX v9, טבלת הקליטה) | 6.2 |
| `SESSION_COURSES` / ‏`toneturn_test_of` | `'sax'` **בסוף**, בשניהם, באותו commit | בדיקת ה־parity משווה טקסט (6.1.1) |

## נספח ג: איך נמדד

מ־`src/`, על `.ts` ו־`.tsx`, בעץ העבודה ב־`7a8cd746` (‏`src/` נקי מול HEAD):
- **unions בשורה:** `grep -rnE "'(piano|keys|guitar|bass|drums|voice)' \| '(piano|keys|guitar|bass|drums|voice|sung)'"`: ‏86 שורות; ‏`-o`: ‏105 מופעים; ‏`-l`: ‏56 קבצים.
- **12 ה־ratchets המונוטוניים:** הדפוסים וההיקפים (`all` / ‏`not-audio`) ב־`RATCHETS` ב־`tests/courseWiring.test.ts`; הקובץ `tests/fixtures/courseWiringCeilings.json` שומר `{patterns, scopes, scopeDefs, ceilings}`. הסכומים: ‏shortPrefix 59 ב־29, ‏regexPrefix 8 ב־6, ‏nullishDefault 200 ב־59, ‏partialRecord 53 ב־22, ‏asRecord 13 ב־4, ‏courseCompare 395 ב־73 (App.tsx ‏104), ‏instCompare 373 ב־100, ‏caseLabel 21 ב־6, ‏courseIdInRegex 5 ב־5, ‏courseMembership 29 ב־13, ‏courseListLiteral 103 ב־41, ‏courseKeyedLiteral 65 ב־34. הבדיקה דורשת שוויון לכל קובץ, ולא יודעת סכומים בעצמה. הבסיס החד־כיווני: מחוץ ל־CI ‏`origin/main` (ועד שיש בו קובץ תקרות, ‏82b844e5); ב־CI ההורה הראשון.
- **App.tsx:** כל שורה שמתאימה ל־`APP_ID_RE` (`'(ear|voice|keys|guitar|bass|drums|piano|upright|organ)'` או `['ear']`), ועוד ההתאמות של חמשת ה־ratchets (`courseCompare`, ‏`nullishDefault`, ‏`courseMembership`, ‏`instCompare`, ‏`courseListLiteral`); 146 טקסטים, 149 מופעים, 186 התאמות. הסוג הוקצה בסקריפט (`tour:<route>` לפי ה־route הפתוח הקרוב ב־JSX, ‏`click` לפי ה־handler; כל שורה עם handler, ‏`recordCompletion`, ‏`sessionId`, online או duel → `verbatim`) ונבדק ביד; ‏`not-course` ביד, עם `why`.
- **מסווגים חלוקים:** הבדיקה בונה את התשובות של שמונת המסווגים לכל מזהה בקטלוג (`families(piano|guitar|bass|drums)` + ‏`VOICE_FAMILIES`) ולשורות הקצה `EDGE_OWNERS` (14 מזהים, כולל משחקי k/g/b/v); כל תשובה שונה מהבעלים המכוון שייכת לפער אחד בדיוק ב־`KNOWN_GAPS`, **בערך `today` שלו**, ובגודל שב־`GAP_SIZES`.
- **משחקים:** `gameKeyTitle` ו־`itemIdVerified` מול `isGameKeyFamily` על `rootsear` (מאומת) ו־`call5432` (לא מאומת) בכל קידומת; משחק קול מקבל מזהה גולמי ככותרת, ונחשב מאומת תמיד.
- **רשימות מילוליות** (`<x>` = ‏`[A-Za-z0-9-]+`): ‏`\[\s*(?:'<x>',\s*)*'<id>',\s*(?:'<x>',\s*)*'<id>'(?:,\s*'<x>')*,?\s*\]` (שני מזהים לפחות; ‏`<id>` ∈ ear, ‏voice, ‏keys, ‏guitar, ‏bass, ‏drums, ‏piano) → 103 ב־41, על הקובץ כולו (מערך על כמה שורות נספר בשורת ההתחלה); רשומה ב־`LITERAL_LISTS` מוצאת את שלה לפי `anchor` (שם ההצהרה, או הטקסט שלפני המערך), ‏`after` ו־`i`.
- **רשימות בתוך regex:** `\((?:\?:)?(?:[a-z]+\|)*<id>\|(?:[a-z]+\|)*<id>(?:\|[a-z]+)*\)` (שני מזהים לפחות) → 5 אתרים; ‏`join('|')` על רשימת קורסים: ‏sessionIds.ts:12 בלבד.
- **הסקיצה של 4.1:** `tsc --strict --noUnusedLocals --noUnusedParameters --noEmit --target es2022 --module esnext --moduleResolution bundler` על הקטע לבד → יציאה 0. מוטציות שנכשלות (TS2322): ‏`upright.inLadderInst: true`, ‏`upright.storedAs: 'guitar'`, ‏`bass.itemInput: 'keys'`, ‏`organ.inKeyInstrument: true`, ‏`voice.itemInput: 'keys'`, ‏`ear.testCourse: true`; ‏`'sax'` ב־`COURSE_IDS` בלי שורה; **`m5_altoRow`** (שורות sax בשם `alto` / ‏`tenor`, בלי שורה ששמה `'sax'`) ו־**`m_two_main`** (טנור עם `variantOf: null` ו־`storedAs: 'sax'`: ‏`MainIdOk`); ‏**`m_no_settingkey`** (`fromSetting.key` שאינו ב־`SettingKey`). מוטציה שעוברת: ‏`drums.piece: 'piano'` (CR-FLAGS-1). רישום sax (`'sax'`, ‏`'tenor'` עם `variantOf: 'sax'`, והמצבים alto ‏`null` / ‏tenor ‏`{ key: 'saxType', values: ['tenor'] }`) מתקמפל, עם `'sax'` ב־`IdsIn<'inLadderInst'>`.
- **שרת:** הסריקה של 6.1.1 ביד (`in (`, ‏`case … when '`, ‏`= '`, ‏`regexp_match`) על 60 ה־migrations; ‏`toneturn_clean_course_levels` ו־`toneturn_test_of` גם על ה־DB החי (`pg_get_functiondef`, קריאה בלבד).
- **סגנונות:** `styleOfLevel` על כל שלב בכל מסלול (keys 9; ‏guitar, ‏bass, ‏drums 0; ‏voice בלי שדה סגנון).
