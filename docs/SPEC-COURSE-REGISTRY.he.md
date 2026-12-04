# SPEC-COURSE-REGISTRY: רישום קורסים וכלים אחד, מצבים בתוך קורס (v3)
Doc status: canonical — draft 3, after review round 2; not for build: one course and instrument registry (COURSE_DEFS, INSTRUMENT_DEFS, CourseMode; primitives, ids and type-only imports) that defines and classifies courses and instruments, with one typed legacy view per classifier (eight named KNOWN_GAPS, two of them live voice-game bugs, fixed one by one after R1); the 20 local unions derived from union-membership flags and data; modes inside a course read from bassTuningOf; per-course tour e2e recorded before any change; server lists checked against declared expectations, with the dropped drums level as a named server gap; one-way per-file ratchets; classical as a first-class style (owner 2026-12-04) (2026-12-04)

טיוטה 3, 2026-12-04, **אחרי סבב סקירה 2** (3 חוסמים, 14 לתיקון, 8 קטנים; כולם טופלו, ראו סעיף 12). נבדק מול `redesign-v2` ב־`29fb2d07`, עם R3 של טיוטה 3 (באותו commit). **לא לבנייה** עד סבב נקי ([[spec-review-until-clean]]).

**הערה על שורת הסטטוס:** `tests/specsIndex.test.ts` מתיר רק canonical / partly superseded / superseded / historical. לכן, כמו ב־SPEC-SAX, הסטטוס הוא canonical והמילה "draft" נמצאת בתיאור. המסמך **לא** מחייב בנייה.

**קלט:**
- docs/RESEARCH-INSTRUMENT-EXPANSION.he.md (להלן **RIE**), בעיקר §1.1–1.2 ו־§2 (R1, ‏R3).
- docs/SPEC-SAX.he.md v5, §7 (`MonoProfile`), §9.1 (רשימת הבדיקה של sax) ו־Q17. נקרא בלבד, לא שונה.
- docs/SPEC-STYLE-FOCUS.md, ‏`src/engine/styles.ts`, ‏`src/engine/styleFocus.ts`.
- `tests/courseWiring.test.ts` (R3) ו־`tests/fixtures/courseWiringCeilings.json`: המלאי המדויק, מטריצת המסווגים, והתקרות.
- כל מספר כאן נמדד בעץ העבודה ב־`29fb2d07` (‏`src/` נקי מול HEAD). הפקודות בנספח ג. רוב המספרים **נבדקים** ב־R3, ולא רק כתובים כאן.

**יחס למסמכים אחרים:**
- **SPEC-SAX** תלוי במסמך הזה (SAX O9, §9.1). בדיקת R3 שם היא `tests/courseWiring.test.ts`.
- **SPEC-STYLE-FOCUS** לא משתנה בבנייה של R1. סעיף 7 מציע שינויים לקלאסי, ואלה נכנסים רק אחרי אישור, כשינוי נפרד.
- **PM, ‏DA, ‏SM, ‏LT** לא משתנים. R1 הוא refactor: אותה התנהגות.
- **הוראות הבעלים שחלות כאן:** [[no-two-layers]], [[no-active-users]] (ids לא משתנים בכל זאת), [[everything-connects]], [[minimal-app-buttons]], [[mature-clean-ui]], [[exercise-fits-one-screen]], [[style-focus]] (אין נעילות), [[course-change-checklist]], [[device-settings]].

---

## 1. מטרות

1. **מקום אחד שבו קורס וכלי מוגדרים ומסווגים.** "לאיזה קורס שייכת המשפחה הזאת", "על איזה כלי ה־drill הזה", "האם לכלי הזה יש סולם מהירות": שאלות כאלה נענות ברישום בלבד. ה־unions המקומיים נגזרים ממנו.
   - **מה זה לא אומר:** זה לא אומר שכל `course === 'bass'` באפליקציה נעלם. התנהגות לפי קורס (מסך, טקסט, משחק) נשארת בקבצים שלה. R1 **מקפיא** אותה ב־ratchets (מספרים יכולים רק לרדת), ומוריד את מה שבקבצים שהוא נוגע בהם בכל מקרה. הפירוט והמספרים בסעיף 2.7.
2. **אין ברירת מחדל שקטה בתוך החיווט.** קורס או כלי שלא רשום נכשל בקול (`tsc` או assert). ברירת מחדל מותרת רק בגבול שבו נכנס מידע מבחוץ (אחסון ישן, קישור של מורה), והיא שמית ורשומה ב־`BOUNDARY_DEFAULTS`.
3. **מצבים בתוך קורס** (החלטת הבעלים): עוגב/Hammond בתוך קלידים, קונטרבס בתוך בס, יוקללה בתוך גיטרה (כשיהיה תוכן). ה־UI מראה מיד שהקורס כולל אותם.
4. **מקום לקורסים מונופוניים חדשים** (סקסופון, ואחריו חצוצרה, חליל, כינור, קלרינט) דרך `MonoProfile` של SPEC-SAX §7.
5. **הקלאסי כסגנון ממדרגה ראשונה**, באותו משקל כמו ג׳אז (החלטת הבעלים 2026-12-04, סעיף 7).
6. **אפס שינוי התנהגות** למשתמשים הקיימים, כולל התשובות השגויות של היום (B1, סעיף 4.3). ids לא משתנים. ההוכחה: מבחני זהב, כל `vitest`, ומבחני ה־e2e של הקורסים.

**לא בתחום:** R2 (שכבת המדידה המונופונית, SAX §7), ‏R4 (`DaSource` גנרי), ‏R5 (פרופיל תווים מלא), ‏R6 (פירוק `App.tsx` למודולי קורס), ‏R7 (מבחן רמה אחד). **אין ברישום שדה שאף שלב של R1 לא קורא** (סעיף 4.1). שדה של R2–R7 נוסף בשלב שקורא אותו.

---

## 2. המצב היום (נמדד ב־`29fb2d07`)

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

**בצורת regex** (ה־ratchet `regexPrefix`, עם `.test`, ‏`.exec` ו־`.match`: ‏30 ב־22 קבצים; הרלוונטיים לקורס):
- `courseStart.ts:162`: ‏`DRILL_PREFIX.keys = (f) => !/^(g|b|d|v)-/.test(f) && f !== 'custom'`. כל קידומת לא מוכרת נספרת כהתקדמות **בפסנתר**.
- `storage/progress.ts:1159`: ‏`evenCvWrites` מדלג על `/^(g|b|d|v)-/`, ‏`custom` ו־`lick:`. משפחה `s-` עתידית **תכתוב cv של אחידות פסנתר**. אותה סכנה כמו `DRILL_PREFIX`.
- `gameKeys.ts:25`: ‏`PREFIX: Record<KeyInstrument, string> = { piano: 'k', guitar: 'g', bass: 'b', voice: 'v' }`, ו־`gameKeys.ts:28`: ‏`isGameKeyFamily = /^[kgbv]-game-/`. טבלת קידומות שנייה, ליד זו של המסווגים.
- `gameKeys.ts:110` (`gameKeyTitle`) ו־`verifiedContent.ts:291` (`itemIdVerified`): ‏`/^[kgb]-game-(.+)$/`, **בלי `v`** (2.2.1). ‏`drills/analyze.ts`: ‏`/^[…]-/` על קידומת משפחה.
- השאר (‏22 מתוך 30: ‏`generate.ts` ×5, ‏`headDrills.ts`, ‏`keyIndex.ts`, ‏`soloPiano.ts` ועוד) על `kind` או על ids של רמות ושירים (‏`hl-`, ‏`sw-`, ‏`arp-` …), לא על קורס. נספרים ב־ratchet, אבל R1 לא נוגע בהם.
- **רשימות כלים בתוך regex של ids:** `phraseInstrument` (keyMastery.ts:81) ו־`skillInstrument` (:83), ראו 2.2.1.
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

**שמונת ה־KNOWN_GAPS** (ב־R3, ‏`KNOWN_GAPS`; המזהים הם predicates, למשל `/^v-/`, לא רשימות). R3 נכשל אם תשובה שגויה לא שייכת **לפער אחד בדיוק**, אם פער כבר לא תופס אף תשובה שגויה, או אם מספר התשובות של פער משתנה (`GAP_SIZES`):

| שם | מסווגים | מזהים | תשובות שגויות היום |
|---|---|---|---|
| `gBassAsGuitar` | `courseOfFamily`, ‏`itemCourse`, ‏`instOfFamily`, ‏`courseHasProgress` | `g-bass` | 4 |
| `voiceAsKeysInSnapshot` | `courseOfFamily` | `v-*` | 30 |
| `voiceAsPianoInHub` | `instOfFamily` | `v-*` | 30 |
| `unownedAsKeys` | `courseOfFamily`, ‏`itemCourse`, ‏`instOfFamily`; ‏`courseHasProgress` (licks, ‏transcribe) | licks, custom, transcribe | 11 |
| `transcribeAsPianoEvenness` | `evenCvWrites` | `transcribe` | 1 |
| `voiceGameTitle` | `gameKeyTitle` | `v-game-*` | 2 (בשורות הקצה) |
| `voiceGameVerified` | `itemIdVerified` | `v-game-*` | 1 (המשחק הלא מאומת) |
| `lickItemByIdSegment` | `itemCourse` על `lick:` | `lick:a`, ‏`lick:a:sax` | 2 |

**`voiceGameTitle` ו־`voiceGameVerified` הם באגים אמיתיים היום** (משחק קול מוצג בשם גולמי, ומשחק לא מאומת נספר כמאומת). R1 **משמר** אותם (D11), והם נכנסים לתיקון אחד־אחד בשלב 13, גלויים לבעלים.

**ממצאים נוספים:**
- **ארבע הגדרות של "זה בס"** (`isBassTechDrill`, ‏`isBassDrill` ×2, ‏`isBass`, ‏`isBassFamily`), כולן עם `'g-bass'` כחריג ידני (types.ts:141: "kept so old progress ids stay valid"). שם `g-bass` כבר bass, ולכן אין פער.
- **`isGuitarDrill` פירושו "מיתרים על צוואר"** (true גם לבס, events.ts:9).
- **11 מסווגים נופלים לפסנתר** כשהקידומת לא מוכרת (R3, קורס מזויף `'sax'`).
- **אין תשובות שגויות נוספות** על כל משפחות הקטלוגים היום (R3, ובדיקה עצמאית של הסוקר על 214 מזהים).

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

### 2.4 `App.tsx`

`ui/App.tsx`: ‏6,244 שורות. במונחי ה־ratchets (הדפוס הרחב של טיוטה 3, סעיף 2.7):
- **104 השוואות קורס** (`courseCompare`): ‏50 על `activeCourse` (‏41 `s.activeCourse`, מהן 4 `'voice'`; ‏5 `settings.activeCourse`; ‏4 בלי מקבל), ‏18 `course.id`, ‏13 `c`, ‏9 `cid`, ‏**9 `wCourse`**, ‏**2 `activeC`**, ‏**3 `[…].includes(`**. בטיוטה 2 הדפוס ספר 90, בלי `wCourse`, ‏`activeC` ו־`includes`; טיוטה 2 גם כתבה בטעות ש־`activeC` נספר.
- **ענפי `'ear'`:** ‏9 השוואות `=== 'ear'` (מהן אחת `a.mode === 'ear'`, לא קורס) ו־**56** `?? 'ear'` (ברירת המחדל של `activeCourse`).
- **6 השוואות כלי**, ‏**70** `?? '<קורס או כלי>'`, ‏2 `startsWith` קצרים.
- **השוואות על סוג פריט או מצב** (`s.mode === 'voice'` ‏×10, ‏`'vocal'` כסוג בלוק): **נשארות**. הן לא קורסים.

**מה R1 עושה ב־App.tsx:** שלב 0 מקליט "סיור קורס" (e2e) לכל קורס, **לפני כל שינוי**. שלב 7½ מוציא את ההחלטות (מה מוצג, איזה מסך נפתח, מה ברירת המחדל) לפונקציות טהורות ב־`ui/courseView.ts`; שלב 8 מחליף. אחרי כל אחד מהם הסיור חייב להיות זהה (B2 של סבב 2). מסכים שלמים לפי קורס עוברים ל־R6. **זה פחות ממה שהבעלים אישר** ("להחליף כ־212 בדיקות ב־App.tsx"): ש16.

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

`tests/courseWiring.test.ts` (טיוטה 3), 13 בדיקות:
- **הכיסוי של ה־probes הוא לפי אתר, לא לפי ענף.** probe קורא לפונקציה עם משפחה אמיתית של כל קורס. ענף שאף קורס לא מגיע אליו לא נבדק ב־probes. לכן יש את **מטריצת המסווגים**: 8 עמודות (סעיף 2.2.1) על **כל** משפחות הקטלוגים ועל 14 מזהי קצה, עם הבעלים מהקטלוג; ‏`LICK_IDS` (7) ו־`PHRASE_IDS` (5).
- **55 בדיקות הקידומת:** ‏44 בזמן ריצה, 10 צריכות R1, אחת לא מסווג קורס.
- **8 החיפושים:** 4 בזמן ריצה, 2 בסריקת קוד, 2 לא לפי קורס.
- 12 טבלאות מלאות, 22 חלקיות או לפי מחרוזת, 5 טבלאות תגים, 18 שורות union (רק 3 בזמן ריצה, סעיף 2.1).
- **Ratchets סגורים:** 55 הקידומות, 8 החיפושים, 19 הטבלות החלקיות, 3 ה־unions הלא מיוצאים.
- **Ratchets חד־כיווניים:** 8 דפוסים. הקובץ `tests/fixtures/courseWiringCeilings.json` מחזיק את הדפוסים ואת התקרה לכל קובץ. **הספירה של כל קובץ חייבת להיות שווה לתקרה:** בדיקה חדשה נכשלת, ובדיקה שהוסרה נכשלת עד שהתקרה יורדת (`WIRING_CEILINGS_WRITE=1`, באותו commit). **תקרה מעל זו שב־HEAD נכשלת** אלא אם היא ב־`RAISES` (רשימה עם סיבה, נסקרת), או שהדפוס עצמו השתנה ב־commit הזה. אין סכום קבוע בקוד הבדיקה; המספרים נגזרים מהקובץ.

### 2.7 המלאי לפי קובץ, ומה R1 עושה עם כל קבוצה

**הסיכום** (התקרות של היום; נבדק ב־R3):

| קבוצה | ratchet | היום | מה R1 עושה | אחרי R1 (צפי) |
|---|---|---|---|---|
| קידומות `startsWith` של 1–3 אותיות | `shortPrefix` | 109 ב־56 קבצים | 55 הקורסיות → `familyOwner` / ‏`drillInstrument` (שלב 3). השאר (‏`hl-`, ‏`arp-`, ‏`tx:`…) לא קורסים | ≤ 54, ו־0 של `g-/b-/d-/v-/k-/s-` מחוץ ל־registry |
| קידומות regex | `regexPrefix` | 30 ב־22 | ‏8 הקורסיות (`DRILL_PREFIX`, ‏`evenCvWrites`, ‏`isGameKeyFamily`, ‏`gameKeyTitle`, ‏`itemIdVerified`, ‏`analyze`, ‏`phraseInstrument`, ‏`skillInstrument`) → **תצוגות legacy** ברישום (שלב 3), כל אחת עם התשובה של היום, כולל `[kgb]` מול `[kgbv]` | ≤ 22 (ids של `kind` ורמות); אין יעד שמכריח שינוי תשובה |
| `?? '<קורס או כלי>'` | `nullishDefault` | 200 ב־59 | הגבולות → `BOUNDARY_DEFAULTS`; השאר נשארים, מוקפאים | יורד רק בקבצים שנגעו בהם |
| `Partial<Record<…>>` | `partialRecord` | 53 ב־22 | 19 ברמת המודול → `Record<…, X \| null>` (שלב 6) | ≤ 34 |
| `as Record` | `asRecord` | 13 ב־4 | כולם מוסרים (שלב 6) | 0 |
| השוואות קורס (`…course` / ‏`…Course` / ‏`courseId` / ‏`activeC` / ‏`cid` / ‏`c` / ‏`co`, משני הצדדים, ו־`[…].includes(`) | `courseCompare` | 396 ב־73 (App.tsx ‏104) | ‏App.tsx דרך `courseView` (שלב 7½–8); בקבצי ההחלטות (שלב 7); השאר מוקפאים | App.tsx ≤ 30 (תנאי היציאה של שלב 8); סך הכול ≤ 320 |
| השוואות כלי | `instCompare` | 341 ב־91 | אלה שהן **סיווג** ("זה כלי שריגים?") → `instrumentDef(i).…` (שלבים 3–4); אלה שהן **תוכן** לפי כלי נשארות | ≤ 300 |
| תוויות `case` | `caseLabel` | 21 ב־6 | courses.ts, ‏courseStart.ts, ‏dailyAllocation.ts → רישום (שלב 7) | ≤ 5 |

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

**היקף כן** (וזה פחות ממה שהבעלים אישר: ש16): R1 v1 מחליף את **המסווגים** (55 קידומות, 8 תצוגות regex, 8 חיפושים, 20 unions, 19 + 3 + 5 טבלאות, החלטות הקורס), ואת **החלטות הקורס של App.tsx**. הוא **לא** מבטיח להסיר את 396 השוואות הקורס ו־341 השוואות הכלי: רובן תוכן לפי קורס (משחק, טקסט, מסך), וזה בסדר. הן **מוקפאות**: כל שלב מוריד את התקרות של הקבצים שהוא נגע בהם, באותו commit (S1), ואף קובץ לא עולה. קורס חדש שצריך ענף בקובץ כזה מקבל אותו בסקירה, עם הסבר.

---

## 3. החלטות

### 3.1 החלטות הבעלים

| # | החלטה | תאריך |
|---|---|---|
| B1 | R3 ואחריו R1, לפני כל קורס חדש | 2026-12-04 |
| B2 | יוקללה = מצב בתוך גיטרה; עוגב/Hammond = מצב בתוך קלידים; קונטרבס = מצב בתוך בס | 2026-12-04 |
| B3 | ה־UI מראה בבירור שקורס כולל את המצבים שלו: על האריח של הקורס, ובמסך הראשון של הקורס | 2026-12-04 |
| B4 | קורסים מונופוניים חדשים: סקסופון ראשון, אחריו חצוצרה, חליל, כינור, קלרינט | 2026-12-04 |
| B5 | **הקלאסי באותו משקל כמו ג׳אז:** "one-stop shop" לקונסרבטוריונים ולמורים. **"לפסנתר כבר יש מסלול קלאסי"**; לכינור יהיה מסלול קלאסי | 2026-12-04 |
| B6 | אפס שינוי התנהגות למשתמשים קיימים; ids לא משתנים | 2026-12-04 |
| (קודם) | "ג׳אז כברירת מחדל, האפליקציה ג׳אז קודם" (styleFocus.ts:19–20, ‏`DEFAULT_FOCUS`) | 2026-11-22 |
| (קודם) | "ליבת הג׳אז היא השדרה לכולם" ([[style-focus]]) | 2026-11-22 |

**B5 מול שתי ההחלטות הקודמות:** B5 חדשה יותר. היא לא מבטלת אותן במפורש, ולכן סעיף 7 שואל שאלות מדויקות (ש6, ש8) במקום להניח.

### 3.2 החלטות טכניות של המסמך (כל אחת פתוחה לסוקר)

| # | החלטה | למה |
|---|---|---|
| D1 | **שלושה מושגים:** קורס (מה שהלומד בוחר), כלי (מה שנמדד ונשמע), מצב (כלי בתוך קורס) | קונטרבס הוא כלי אחר (כיוון, 24 שריגים, arco), לא קורס אחר |
| D2 | **`CourseId` נגזר מ־`COURSE_IDS` של הרישום** (`as const`), באותם ערכים ובאותו סדר | `tsc` ממשיך למצוא כל `Record<CourseId>` |
| D3 | **הערך השמור לא משתנה.** לכל כלי `storedAs`: הערך שנכתב היום ב־`DrillSpec.instrument`, ב־item ids ובאחסון. קונטרבס: `storedAs: 'bass'`. עוגב: `storedAs: 'piano'`. קול: `null` | ids לא משתנים (B6) |
| D4 | **`familyOwner` במקום אחד, עם תצוגות legacy לכל מסווג** (סעיף 4.3): בשלב 3 כל מסווג קורא `familyOwner(f, { legacy: '<שם>' })` ומקבל **בדיוק** את התשובה של היום, כולל השגויות. כל פער מתוקן אחר כך, לבד | B1 של הסקירה: מסווג אחד "נכון" היה משנה ארבע תשובות בבת אחת |
| D5 | **ברירת מחדל מותרת רק בגבול**, ורק שמית: `BOUNDARY_DEFAULTS`. בתוך החיווט: `mustCourse` / ‏`mustInstrument` זורקים בפיתוח ובבדיקות; בייצור: errlog ואותו ערך כמו היום | קישור ישן של מורה ממשיך להיפתח כפסנתר |
| D6 | **טבלאות חלקיות הופכות למלאות עם `null` מפורש**, וה־casts נעלמים | `tsc` מוצא אותן. **כל צרכן נבדק** (סעיף 8.4) |
| D7 | **unions מקומיים הופכים לכינויים נגזרים**, שווים בדיוק לטיפוס של היום (`Equals<>` לכל אחד; סעיף 4.4) | אפס שינוי |
| D8 | **מצב נקרא מהגדרה שקיימת היום** כשיש כזו (`bassTuning` לבס), ולא נשמר שדה חדש ב־R1. **המצב ושער מסלול הקונטרבס הם שני דברים** (סעיף 5.2) | B4 של הסקירה: שדה חדש היה סותר את `bassTuning` |
| D9 | **`MonoProfile` מיובא מ־`engine/mono/profile.ts` של SAX** ונכנס ל־`INSTRUMENT_DEFS` רק בשלב של SAX שקורא אותו | שכבה אחת; אין שדה מת |
| D10 | **סגנונות לפי קורס ברישום:** `'canMain' \| 'addOnOnly' \| Na`, אותם ערכים כמו `STYLE_COURSES` + `MAIN_STYLES` | הקלאסי מוגדר לכל קורס במפורש |
| D11 | **R1 לא מתקן פערים.** פער נשמר בשם (`KNOWN_GAPS`) ומתוקן אחרי R1, כל אחד בצעד משלו, גלוי לבעלים, עם בדיקה משלו | תיקון ותזוזה באותו commit מסתירים זה את זה |
| D12 | **הרישום מחזיק רק פרימיטיבים ו־ids, ומייבא רק `import type`.** טיפוסים נמחקים בקומפילציה, ולכן אין קשת בזמן ריצה ואין מחזור: ‏`StyleId` (styles.ts), ‏`MonoProfile` (SAX), ‏`KeyInstrument`. אין פונקציות, מתאמים, טבלאות או קטלוג; ‏`modeFamilies` ב־plan.ts. בדיקת import graph (CR-IMPORT-1) | אין מחזורי imports; הרישום נטען ראשון |
| D13 | **שער כל שלב:** `npx tsc -b` + **`npx vitest run` מלא** + e2e: ‏`app`, ‏`bass`, ‏`drums`, ‏`coursestart`, ‏`drills`, ‏`examprep`, ‏`keys`, ‏`guitarP2`, ‏`voiceP2`, ‏`courseTour` (ובשלבים 7½–10 גם `onboarding`, ‏`skillmapCourse`, ‏`styleFocus`, ‏`openers`) + עדכון התקרות והמלאי של R3 באותו commit | `test:gate` לבד לא מריץ את `daGolden`, ‏`courseWiring` או את בדיקות הקורסים |

---

## 4. המודל

### 4.1 הטיפוסים והנתונים

**נבדק כקטע בפני עצמו** ב־`tsc --strict --noUnusedLocals` (2026-12-04), כולל בדיקות השוויון ו־`@ts-expect-error` לקורס בלי שורה. מוטציות שמפילות את הקומפילציה: `upright.inLadderInst: true`, ‏`organ.inKeyInstrument: true`, ‏`voice.itemInput: 'keys'`, ‏`ear.testCourse: true`, וקורס `'sax'` בלי שורה. מוטציה שמשנה ערך **בלי** לשנות את ה־union (למשל `drums.piece: 'piano'`) עוברת את `Equals`, ולכן CR-FLAGS-1 בודק בזמן ריצה את הערך של כל מזהה בכל שדה.

```ts
// src/engine/registry/index.ts (new). Only `import type` (erased: no runtime edge, no cycle; CR-IMPORT-1).
type T2 = { readonly en: string; readonly he: string };
export type Na = { readonly na: string };

export const COURSE_IDS = ['ear', 'voice', 'keys', 'guitar', 'bass', 'drums'] as const;   // today's order (CR-ORDER-1)
export type CourseId = (typeof COURSE_IDS)[number];
export const INSTRUMENT_IDS = ['piano', 'organ', 'guitar', 'bass', 'upright', 'drums', 'voice'] as const;
export type InstrumentId = (typeof INSTRUMENT_IDS)[number];

export interface InstrumentDef {
  readonly kind: 'keyboard' | 'strings-on-neck' | 'kit' | 'voice';
  /** The value written in DrillSpec.instrument / item ids / storage today (D3). Never changes. null = no Drill items. */
  readonly storedAs: 'piano' | 'guitar' | 'bass' | 'drums' | null;
  /** Membership of today's unions, BY ID (not capabilities: an upright learner uses the bass ladder through storedAs). */
  readonly inLadderInst: boolean;   // LadderInst ×2, TierInst, SubInst
  readonly inKeyInstrument: boolean;
  readonly inLickInstrument: boolean;
  readonly piece: 'piano' | 'guitar' | null;                       // PieceInstrumentId
  readonly itemInput: 'keys' | 'guitar' | 'sung' | 'drums';        // ItemInput (bass reads as 'guitar')
}
export interface CourseMode {
  readonly id: string;
  readonly instrument: InstrumentId | null;
  readonly name: T2;
  /** The setting this mode is read from (D8); null = the main mode, or no setting. Data only until step 9. */
  readonly fromSetting: { readonly key: 'bassTuning'; readonly values: readonly string[] } | null;
}
export interface CourseEntry {
  readonly modes: readonly [CourseMode, ...CourseMode[]];   // [0] = main = today; modes[1..] read from step 9 only
  readonly familyPrefixes: readonly string[];
  readonly testCourse: boolean;                             // TestCourse (testPlacement.ts:23)
  readonly topTier: number;                                 // courseTopTier (tiers.ts:33): voice 7, every other 8 (ear too)
}

export const INSTRUMENT_DEFS = {
  piano:   { kind: 'keyboard',        storedAs: 'piano',  inLadderInst: true,  inKeyInstrument: true,  inLickInstrument: true,  piece: 'piano',  itemInput: 'keys' },
  organ:   { kind: 'keyboard',        storedAs: 'piano',  inLadderInst: false, inKeyInstrument: false, inLickInstrument: false, piece: null,     itemInput: 'keys' },
  guitar:  { kind: 'strings-on-neck', storedAs: 'guitar', inLadderInst: true,  inKeyInstrument: true,  inLickInstrument: true,  piece: 'guitar', itemInput: 'guitar' },
  bass:    { kind: 'strings-on-neck', storedAs: 'bass',   inLadderInst: true,  inKeyInstrument: true,  inLickInstrument: true,  piece: null,     itemInput: 'guitar' },
  upright: { kind: 'strings-on-neck', storedAs: 'bass',   inLadderInst: false, inKeyInstrument: false, inLickInstrument: false, piece: null,     itemInput: 'guitar' },
  drums:   { kind: 'kit',             storedAs: 'drums',  inLadderInst: false, inKeyInstrument: false, inLickInstrument: false, piece: null,     itemInput: 'drums' },
  voice:   { kind: 'voice',           storedAs: null,     inLadderInst: false, inKeyInstrument: true,  inLickInstrument: true,  piece: null,     itemInput: 'sung' },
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
export type IdsIn<F extends Flag> = { [I in InstrumentId]: Defs[I][F] extends true ? I : never }[InstrumentId];
export type CourseWith<F extends 'testCourse'> = { [C in CourseId]: CDefs[C][F] extends true ? C : never }[CourseId];
export type HubInst = NonNullable<Defs[InstrumentId]['storedAs']>;
export type PieceInstrumentId = NonNullable<Defs[InstrumentId]['piece']>;
export type ItemInput = Defs[InstrumentId]['itemInput'];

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
] = [true, true, true, true, true, true, true, true];

// @ts-expect-error: a course id without a row does not compile
export const missingRow: { readonly [C in CourseId | 'sax']: CourseEntry } = COURSE_DEFS;
```

**הערות:**
- **`as const satisfies`, לא הצהרת טיפוס.** הצהרה מרחיבה `testCourse` ל־`boolean`, ואז הנגזרות מחזירות את כל הקורסים.
- **הדגלים הם חברות ב־union של היום, לפי מזהה, לא יכולות** (`inLadderInst`, לא `ladder`). קונטרבס משתמש בסולם של הבס, דרך `storedAs: 'bass'`; הוא פשוט לא מזהה בתוך `LadderInst`. ‏**יכולת של מצב נקראת תמיד דרך `instrumentDef(def.storedAs)`**, לא דרך המזהה של המצב (CR-FLAGS-1). כך `upright.inLadderInst: true` מפיל את `Equals` (המזהה `'upright'` נכנס ל־union).
- **`piece` ו־`itemInput` הם נתונים** (`Defs[InstrumentId]['piece']`), לא הממשק: הנגזרת נבדקת מול הנתונים, ו־bass → ‏`'guitar'` כתוב בשורה.
- **`kind: 'strings-on-neck'`** (בטיוטה 2: ‏`'fretted'`): קונטרבס ו־fretless בלי שריגים. השער של 5.2 קורא את הכיוון, לא את `kind`.
- **המצבים `organ` ו־`upright` הם נתונים בלבד עד שלב 9.** שום קוד לא קורא את `modes[1…]` לפני שלב 9 (CR-MODE-0: סריקה שאין `modes[` מחוץ ל־registry ול־`modeOf` לפני שלב 9).
- **אין שדה תוכן**, ו**שדות התצוגה של היום נשארים ב־courses.ts** (`name`, ‏`short`, ‏`color`, ‏`glyph`, ‏`goal`, ‏`plays`, ‏`beta`, ‏`note`; courses.ts:24–49). ‏`COURSES` נבנה מ־`COURSE_IDS` ומטבלת תצוגה מלאה. **שם הטיפוס `CourseEntry`**, כי `CourseDef` של courses.ts:24 נשאר.
- **שמות המצבים** הם מחרוזות חדשות; נכנסים ל־i18n בשלב 10.

**השדות שנוספים אחר כך, כל אחד בשלב שקורא אותו:**

| שדה | על | נוסף בשלב | מי קורא |
|---|---|---|---|
| `familyIds` (חריגים בלי קידומת: `scales` …, ‏`g-bass`) | `CourseEntry` | 3 | `familyOwner` |
| `touch: 'velocity' \| null`, ‏`notMeasured: 'piano' \| 'guitar' \| 'bass' \| 'drums' \| 'sung'` | `InstrumentDef` | 3 | `pianoTouch`, ‏`notMeasuredLine` |
| `inTuneInst`, ‏`inNeckInstrument`, ‏`inHeadInstrument`, ‏`inDrillCreatorInst`, ‏`inPartnerInstrument` | `InstrumentDef` | 5 | ה־unions של 4.4 |
| `playbackGames`, ‏`channel`, ‏`drills` | `CourseEntry` | 5 | `PlaybackInst`, ‏`RiffInstrument`, ‏`ChannelCourse`, ‏`DrillCourse` |
| `speedKey: 'piano' \| 'guitar' \| 'bass' \| null` | `InstrumentDef` | 5 | `tierBounds`, ‏`stages` (הטבלאות נשארות שם) |
| `areas`, ‏`placementSkills` (ids) | `CourseEntry` | 2 | `COURSE_AREAS`, ‏`COURSE_PLACEMENT_SKILLS` |
| `daSource: 'matrix' \| 'vocal' \| null`, ‏`sung: 'voice' \| 'ear'` | `CourseEntry` | 7 | `DA_COURSES`, ‏dailyPlan.ts:365, ‏`sungRule` |
| `styles: { readonly [S in StyleId]: 'canMain' \| 'addOnOnly' \| Na }` (`import type { StyleId }`) | `CourseEntry` | 7 | `stylesFor`, ‏`normFocus` |
| `mono: MonoProfile` (`import type`, מ־SAX) | `InstrumentDef` | SAX שלב 4 | `monoNotes` |
| `playback: { sampleSet: string } \| 'piano-fallback'` | `InstrumentDef` | SAX שלב 4 (הקורא הראשון: ניתוב הצליל של sax, SAX-LEGAL-2) | `audio/` |
| (לא נוספים ב־R1) `notation`, ‏`levelTest`, ‏`axes` / ‏`styles` של מצב | | R5 / R7 / אחרי ש1, ש11 | |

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
// src/engine/registry/owner.ts (new). Imports: ./index, and `import type` only (CR-IMPORT-1).
type Fam = { family: string };
type Item = { family: string; itemId: string };
/** The true owner, from the registry. null = no owner (custom, transcribe, licks). b-up-* → { course: 'bass', instrument: 'bass' }
 *  (the owner instrument is the STORED one; the upright mode is a reading of the settings, modeOf). */
export function familyOwner(x: Fam): { course: CourseId; instrument: InstrumentId } | null;
// Phase 1 (step 3): one overload per legacy view, each with today's exact return type (D4, KNOWN_GAPS)
export function familyOwner(x: Fam, o: { legacy: 'courseOfFamily' }): CourseId;                       // snapshot.ts:178
export function familyOwner(x: Item, o: { legacy: 'itemCourse' }): CourseId | null;                   // badgeCtx.ts:71 (lick:, tx:)
export function familyOwner(x: Fam, o: { legacy: 'instrumentOf' }): KeyInstrument | null;             // keyMastery.ts:71
export function familyOwner(x: Fam, o: { legacy: 'instOfFamily' }): 'piano' | 'guitar' | 'bass' | 'drums'; // offerLevel.ts:255
export function familyOwner(x: Fam, o: { legacy: 'drillPrefix'; course: CourseId }): boolean;         // courseStart.ts:158–165
export function familyOwner(x: Item, o: { legacy: 'evenCv' }): boolean;                               // progress.ts:1159 (lick: skipped)
export function familyOwner(x: Fam, o: { legacy: 'gameKey' }): boolean;                              // gameKeys.ts:28, [kgbv]
export function familyOwner(x: Fam, o: { legacy: 'gameTitle' }): string | null;                      // gameKeys.ts:110, [kgb]
export function familyOwner(x: Fam, o: { legacy: 'gameVerified' }): string | null;                   // verifiedContent.ts:291, [kgb]
export function itemPhraseInstrument(itemId: string): KeyInstrument | null;                          // keyMastery.ts:81 / :83
export function drillInstrument(d: { spec: { family: string; instrument?: string } }): InstrumentId | null; // spec.instrument ?? owner
export function courseEntry(c: CourseId): CourseEntry;      // mustCourse inside
export function instrumentDef(i: InstrumentId): InstrumentDef;
/** D8. Pass bassTuningOf(settings) (progress.ts:765), never settings.bassTuning: the legacy `tuning` key still holds
 *  'upright' for some learners. */
export function modeOf(c: CourseId, bassTuning: string | undefined): CourseMode;
export function unfrettedBass(bassTuning: string | undefined): boolean;   // 'upright' | 'bass-fretless' (today's track gate)
/** D5: the only fallbacks, at the boundary, each named. */
export const BOUNDARY_DEFAULTS: { phraseWireDefault: 'piano'; activeCourseDefault: 'ear'; … };
```

**תצוגות ה־legacy** (שלב 3, ‏B1): כל מסווג של 2.2.1 קורא את ה־overload שלו, ומקבל **בדיוק** את התשובה של היום, בטיפוס של היום (בלי casts). שלוש מהן **לפי פריט**, לא לפי משפחה: ‏`itemCourse` (קריאת המקטע של `lick:` ו־`tx:` עוברת ל־owner.ts, כחלק מהתצוגה הזו), ‏`evenCv` (מדלג על `lick:`), ו־`drillPrefix` (predicate לכל קורס). ‏`gameTitle` / ‏`gameVerified` מחזירים את שם המשחק כשה־regex של היום (`[kgb]`) תופס אותו, ו־null אחרת; הקורא ממשיך כמו היום.

**הגבול של ה־registry:** owner.ts לא קורא את הקטלוג. **משפחות המצב** (`modeFamilies(mode)`) נמצאות ב־`engine/drills/plan.ts`, ליד `families`, ונגזרות מ־`FamilyDef.upright` (bass.ts:3189) ומ־`k-organ`.

**אחר כך, כל פער לבד** (שלב 13, כל אחד צעד גלוי לבעלים, עם בדיקה משלו ועדכון זהב מאושר; ש9): ‏`voiceGameVerified` → ‏`voiceGameTitle` → ‏`gBassAsGuitar` → ‏`voiceAsKeysInSnapshot` → ‏`voiceAsPianoInHub` → ‏`unownedAsKeys` → ‏`transcribeAsPianoEvenness` → ‏`lickItemByIdSegment`. שני הראשונים קודם, כי הם באגים גלויים היום. בכל צעד המסווג עובר מ־`legacy` ל־`familyOwner(x)`, וה־KNOWN_GAP נמחק מ־R3 באותו commit. ועוד פער שרת: 13ב (סעיף 6.1.1).

**איך בדיקות אחרות מוחלפות:**
- `isBassDrill` (‏×2), ‏`isBass`, ‏`isBassFamily`, ‏`isBassTechDrill` → `instrumentDef(drillInstrument(d)).storedAs === 'bass'`.
- `isGuitarDrill` → `kind === 'strings-on-neck'` (השם נשאר, עם הערה).
- `pianoTouch` → `touch === 'velocity'`. ‏`generateRaw` → `switch (kind)` עם `assertNever`.

### 4.4 כל union, ואיך הוא נגזר

`IdsIn<F>` = מזהי הכלים שהדגל שלהם true (מזהה = `storedAs` לפסנתר, גיטרה ובס). ‏`CourseWith<F>` = הקורסים שהדגל שלהם true. שניהם מוגדרים בקטע של 4.1 (שם עם הדגלים של שלב 1; שאר הדגלים נוספים בשלב 5, באותה צורה).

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

**כל שורה** מקבלת `Equals<נגזר, היום>` ב־`tests/registryTypes.test.ts` (CR-TYPE-2); ‏`NeckInstrument` מקבל בדיקת הכלה. **CR-FLAGS-1** (זמן ריצה) מפרט, לכל דגל ולכל שדה ערך (`piece`, ‏`itemInput`, ‏`storedAs`), את המזהים ואת הערכים בדיוק, כי `Equals` על ה־union לא רואה ערך שזז בין מזהים.

## 5. מצבים בתוך קורס

### 5.1 מה זה מצב

- **מצב = כלי אחר בתוך אותו קורס.** אותו מסלול, אותה רמת קורס, אותה ליגה, אותו רצף ([[everything-connects]]).
- **מה לא משתנה:** ids של פריטים ומשפחות; ההתקדמות שנצברה. פריט קונטרבס היה ונשאר `b-up-…`.
- **אין נעילה** ([[style-focus]]).

### 5.2 מאיפה המצב נקרא (B4)

**היום אין שדה "מצב", אבל יש `bassTuning`**, והוא כבר קובע את רוב ההתנהגות של הקונטרבס. ‏`bassTuning` מסונכרן (הוא לא ב־`DEVICE_SETTINGS`, progress.ts:645), חד־ערכי, ונקרא דרך `bassTuningOf` (progress.ts:765).

**ההחלטה (D8):** ‏**מצב הבס נגזר מ־`bassTuningOf(settings)`** (progress.ts:765: ‏`bassTuning`, או `tuning` הישן כשהוא כיוון בס), ולא נשמר שדה חדש ב־R1. **לעולם לא `settings.bassTuning` ישירות:** לחלק מהלומדים `'upright'` עדיין יושב במפתח הישן `tuning`, וכך היום קוראים Drills.tsx:116 ו־:3298:
- `bassTuning === 'upright'` → מצב **upright**.
- כל ערך אחר (כולל `'bass-fretless'`) → מצב **electric**. **איך fretless מוצג על האריח ובמסך הראשון:** ש17.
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
| **המצב על האריח ובמסך הראשון** | — | — | `modeOf('bass', bassTuningOf(s))`: ‏upright רק כשהכיוון `'upright'`; fretless: ש17 |

**מצבי קלידים:** לעוגב אין הגדרה. ב־R1 הוא **תצוגה בלבד** (שורת "כולל" על האריח ותחנה בפותחן); אין לו מצב "נבחר". אם רוצים מצב נבחר שנשמר: ש12.

### 5.3 ה־UI: לראות מיד שהקורס כולל מצבים (B3)

**על האריח של הקורס** (`ui/CourseSwitcher.tsx`, בחירת הקורסים ב־`ui/Onboarding.tsx`, רשימת הקורסים ב־`ui/SettingsScreen.tsx`):
- שורה שנייה קטנה מתחת לשם: **"בס · כולל קונטרבס"** / **"Bass · includes double bass"**; ‏"פסנתר וקלידים · כולל עוגב".
- סמל קטן של המצב ([[icon-language-paper]]) לצד המילים, לא במקומן.
- `aria-label` כולל את המצבים.

**במסך הראשון של הקורס** (`CourseStartHero` ב־`ui/CourseStart.tsx`, ופותחן הקורס `COURSE_OPENERS`):
- שורה אחת **"בקורס הזה"** עם שני כפתורים קטנים: "בס חשמלי" · "קונטרבס". הנבחר מסומן לפי `modeOf`. **מה קורה בלחיצה:** ש13.
- **בקלידים** (העוגב תצוגה בלבד, 5.2): **אין כפתורי בחירה.** שורה אחת "בקורס הזה: גם ליווי באורגן", שפותחת את משפחת `k-organ` ב־Drills.
- בפותחן: תחנה ב־`road.stations` למצב שאינו main (ש14).
- כפתורים קטנים ונקיים ([[minimal-app-buttons]], [[mature-clean-ui]]); מסך אחד בטלפון ([[exercise-fits-one-screen]]).

**לא משנים:** את שם הקורס או את ה־id.

### 5.4 כלל לרישום מצב

מצב נרשם כשיש לו **משפחה אחת לפחות משלו, עם רמות מאומתות** ([[only-verified-theory]]). זה הכלל, בלי חריגים:
- **upright:** שש משפחות. נרשם.
- **organ:** `k-organ`, ‏11 רמות. **נרשם** (טיוטה 1 אמרה שהוא עומד בכלל ובכל זאת השאירה אותו בחוץ; זה תוקן). "Hammond" במילים רק כשיש משפחת Hammond (drawbars, ‏Leslie): ש5.
- **ukulele:** אין תוכן. לא נרשם.

### 5.5 סקסופון: אלט וטנור

השאלה "קורס אחד או קורס לכל סוג" נענית **במקום אחד: SAX Q17** (שם ההמלצה: קורס אחד). המודל כאן תומך בה: `sax` עם מצבים `alto` ו־`tenor`, משפחות משותפות (גובה כתוב), והמצב קובע את הכלי (טרנספוזיציה, `MonoProfile`, צליל).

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

רשימות הקורסים והכלים קבועות גם בשרת. קורס חדש **לא יעבוד** בלי migration:

| file:line | מה | ערכים | הציפייה (CR-SERVER-1) |
|---|---|---|---|
| 20261127000000_toneturn_course_levels.sql:25, ‏`toneturn_clean_course_levels` | `e.key in (…)` | ear, voice, keys, guitar, bass, **jazz**, **exam** (**בלי drums**) | **פער שרת בשם** `drumsLevelDroppedOnServer` (מטה) |
| 20261204000000_toneturn_phrase_challenges.sql:55 | `instrument in (…)` | piano, guitar, bass, voice | `IdsIn<'inLickInstrument'>` (אין drums, בכוונה) |
| …phrase_challenges.sql:57 | `style in (…)` | **סגנונות ליקים** (bebop, ‏barry, ‏classical …), לא `StyleId` | `na`: לא להשוות ל־`MAIN_STYLES` |
| 20261207000000_toneturn_take_notes.sql:18 | `instrument in (…)` | piano, guitar, bass, voice, drums | `storedAs` + voice |
| 20270102000000_toneturn_teacher_view_0.sql:309 | `course in (…)` | 6 הקורסים | `COURSE_IDS` |
| …teacher_view_0.sql:331 | הצירים לפי קורס (`when '<c>' then array[…]`) | | `AXES[c].map(a => a.id)` לכל זרוע |
| …teacher_view_0.sql:347 | `p_course not in (…)` | 6 הקורסים | `COURSE_IDS` |
| …teacher_view_0.sql:427 | `course in (…)` | 6 הקורסים + `'lick'` | `COURSE_IDS` + `'lick'` |
| 20270103000000_toneturn_social_v2.sql:307, :312 | `p ->> 'course' in (…)` | 6 הקורסים | `COURSE_IDS` |
| …social_v2.sql:309 | `not (course = 'voice' and level > 7)` | | `topTier` של voice |

**CR-SERVER-1** (שלב 0): קורא את **כל** ה־migrations לפי הסדר, לוקח לכל טבלה ופונקציה את **ההגדרה האחרונה**, ומשווה כל רשימה **לציפייה המוצהרת שלה** (טבלה בסגנון R3: `{ file, fn, expect: 'COURSE_IDS' | 'COURSE_IDS+lick' | 'LickInstrument' | 'storedAs+voice' | 'AXES' | 'topTier' | GapName | Na }`). קורס חדש נכשל רק ברשימות שהוצהרו כעוקבות אחרי `COURSE_IDS`. רשימה חדשה בלי שורה נכשלת. ביום הראשון הבדיקה ירוקה, כי `clean_course_levels` מוצהרת כפער.

**`drumsLevelDroppedOnServer`** (פער שרת, כנראה באג אמיתי):
- `toneturn_clean_course_levels` לא הוגדרה מחדש באף migration מאוחרת. ‏`toneturn_set_profile` (ההגדרה האחרונה, באותו קובץ, :33–61) קוראת לה, והיא **הכותבת היחידה** של `course_levels` (הסוקר עבר על כל 60 הקבצים; שאר הקבצים רק קוראים).
- הלקוח שולח רמה לכל קורס, כולל drums (cloud/social.ts:290, ‏`courseLevels()` ב־courseSocial.ts:156). **השרת זורק את רמת התופים** מהפרופיל, ושומר שני ids ישנים (`jazz`, ‏`exam`).
- **R1 לא משנה את השרת** (8.1). התיקון הוא **שלב 13ב**: migration שמגדירה מחדש את הפונקציה עם `COURSE_IDS` (ומשאירה `jazz` / ‏`exam` לקריאה ישנה, או לא: ש18), **dry-run קודם** ([[owner-blanket-ok-2026-11-08]]: "still dry-run migrations"), גלוי לבעלים, עם CR-SERVER-1 שעובר מ־`GapName` ל־`'COURSE_IDS'`.

**R1 עצמו:** אין שינוי שרת. הבדיקה מוודאת שהלקוח והשרת מסכימים, ומציינת את הפער בשם.

### 6.2 הקורסים הבאים (B4), לפי RIE §3.3

| קורס | id | קידומת | מצבים | טרנספוזיציה | `capture.maxHz` |
|---|---|---|---|---|---|
| סקסופון | `sax` | `s-` (SAX §6.4) | alto, tenor | +9 / +14 | 1100 / 1400 |
| חצוצרה | ש15 | ש15 | B♭ | +2 | ≈ 1000 |
| חליל | ש15 | ש15 | — | 0 | ≈ 2400 |
| כינור | ש15 | ש15 | (ויולה, צ׳לו אחר כך) | 0 | ≈ 3000 |
| קלרינט | ש15 | ש15 | B♭ | +2 | ≈ 2000 |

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
2. **בס:** ש7 (המלצה: `'addOnOnly'`, כי אין רמת בס מתויגת classical). **תופים:** `na` עד שיש תוכן מאומת.
3. **בבחירת הסגנון:** ג׳אז וקלאסי באותה שורה ובאותו גודל (כבר היום כך; רק הסדר: ש6).
4. **ברירת המחדל ללומד חדש:** ש6.
5. **ליבת הג׳אז ללומד שהסגנון הראשי שלו קלאסי:** ש8.
6. **קורסים חדשים:** הקלאסי `'canMain'` לכל כלי מונופוני **כשיש לו רמות מתויגות classical מאומתות**; עד אז `'addOnOnly'`.

### 7.3 מה R1 עושה, ומה לא

- **עושה (שלב 7):** `STYLE_COURSES` + ‏`MAIN_STYLES` → `CourseEntry.styles`, **אותם ערכים**. ‏`stylesFor` ו־`normFocus` זהים (זהב, חלק 5).
- **לא עושה:** 7.2.2–7.2.6. כל אחד שינוי התנהגות, אחרי תשובה, בשלב 11, ב־commit משלו.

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

**`e2e/courseTour.spec.ts`** (שלב 0, **נרשם לפני כל שינוי**): לכל קורס ב־`COURSE_IDS` × ‏{he, en}, ובבס גם `bassTuning ∈ {bass, upright}`: מגדיר `activeCourse`, ומקליט את ה־aria snapshot / טקסט ה־landmarks של: בית → דרך → לשונית תרגול → מסך הפתיחה של הקורס → רשימת הקורסים בהגדרות. נשמר כקובץ קבוע. **אחרי 7½ ואחרי 8 הסיור חייב להיות זהה** (CR-TOUR-1). זה מה שתופס טעות בהעתקה של החלטה מ־App.tsx ל־`courseView`: הזהב של `courseView` נלקח אחרי ההוצאה, ולכן לבד הוא לא תופס אותה.

| מבחן | מה נשמר | קיים? |
|---|---|---|
| `tests/daGolden.test.ts` | תוכניות יומיות של **keys, ‏guitar ו־bass בלבד** (daGolden.test.ts:52–56) | קיים. voice ו־drums: חלק 9 |
| `tests/courseWiring.test.ts` (R3) | probes, מטריצת המסווגים, ratchets | קיים |
| `tests/registryGolden.test.ts` + ‏`tests/fixtures/registryGolden/*.json` | 9 חלקים, מטה | חדש, שלב 0 |
| `e2e/courseTour.spec.ts` | סיור לכל קורס | חדש, שלב 0 |
| בדיקות Ear (למשל `earSingRule`, ‏`pmEar`, ‏`levelTestPlacedEar`, ‏`earTierContent`, ‏`phraseEarWiring`) | התנהגות קורס Ear | קיימות |
| `tests/devicePrefs.test.ts`, ‏`tests/levelTestWrite.test.ts` | מיזוג הגדרות ענן (`portableSettings`, ‏`mergeCloudSettings`) | קיימות |
| `tests/shareLinks.test.ts`, ‏`tests/teacher1a.test.ts`, ‏`teacherBlock.test.ts`, ‏`teacherProgress.test.ts` | קישורי שיתוף ומורה | קיימות |

**מה `registryGolden` שומר.** **ערכים קריאים, לא hash:** קובץ JSON לכל חלק, שורה לכל קלט, כך שזהב אדום מראה בדיוק מה זז.
1. **מטריצת המסווגים:** לכל משפחות הקטלוגים, למזהי הקצה של R3 ול־ids של `LICK_IDS` / ‏`PHRASE_IDS`: הפלט של כל מסווג של 2.2 ו־2.2.1, כולל `isGameKeyFamily`, ‏`gameKeyFamily`, ‏**`gameKeyTitle`**, ‏**`itemIdVerified`** (למשחקים: 17 × 4 קידומות), ‏`evenCvWrites`, ‏**`phraseInstrument`**, ‏**`skillInstrument`** (דרך `keyMap`), ‏`courseOfInstrument`; ו־`drillEvents(...)[0].tags` לפריט הראשון של כל רמה ראשונה.
2. **מסלול לכל קורס:** `buildPath(courseInput(...))`, ‏3 לומדים קבועים × ‏examPrep × ‏jazzFocus × ‏6 קורסים; ‏`coursesFromProfile` לכל goal × ‏plays.
3. **מהירות ושלבים:** `benchNps` / ‏`speedNps` / ‏`tierBounds` לכל שלב × כלי; ‏`courseTopTier` לכל קורס.
4. **מבחן רמה:** `instrumentOfCourse`, ‏`strandsFor` (עם `upright` true/false), ‏`familiesOfStrand`.
5. **טבלאות:** כל טבלה של 2.5 (ערכים); ‏`stylesFor(c)` ו־`normFocus(c, f)` לכל סגנון × קורס.
6. **גבולות:** `decodePhraseRef` / ‏`submissionKey` לכל תו (`p g b v x`), ‏`normCourse` לכל מחרוזת ישנה.
7. **UI טהור:** `courseRows`, ‏`COURSE_GAMES`, ‏`COURSE_GAME_CAT`, ‏`drillCourseOf`, ובשלב 7½: כל פונקציה של `ui/courseView.ts` לכל קורס.
8. **תגים ואזורים:** לכל קורס, 3 התקדמויות קבועות: התגים שהושגו, ו־`areaOf` / ‏snapshot של האזורים.
9. **תוכניות יומיות שחסרות ב־daGolden:** voice, ‏drums, ו־bass עם `bassTuning ∈ {bass, upright, bass-fretless}` וגם `{ tuning: 'upright' }` בלי `bassTuning` (המפתח הישן).

**מתי מותר לכתוב את הזהב מחדש:** `REG_GOLDEN_WRITE=<part>` (חלק אחד בכל פעם):
- **בשלב 0**, לכל החלקים (ההקלטה הראשונה).
- **בשלבים 10, 11 ו־13 בלבד**, רק לחלקים שהשלב משנה בכוונה, עם **ה־diff של השורות שהשתנו** מוצג לבעלים לפני המיזוג.
- **לעולם לא** בשלבים 1–9 ו־12. שם זהב אדום = באג.

**בדיקות טיפוסים** (`tests/registryTypes.test.ts`): ‏`Equals<>` לכל שורה של 4.4; ‏CR-FLAGS-1 בזמן ריצה.

### 8.3 פערים ידועים נשמרים (D11)

ה־KNOWN_GAPS הם **שמונת השמות של סעיף 2.2.1**, ב־R3 היום וברישום אחרי שלב 3, ועוד **פער שרת אחד** (`drumsLevelDroppedOnServer`, 6.1.1) ב־CR-SERVER-1. פער חדש שהזהב מגלה נרשם, לא מתוקן.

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

---

## 9. סדר בנייה

**כל שלב:** השער של D13 ירוק, **ובאותו commit**: התקרות של R3 שוות לספירות (`WIRING_CEILINGS_WRITE=1` מוריד אותן; הבדיקה נכשלת אם ספירה ירדה והתקרה לא), והמלאי של R3 (‏`PREFIX_SITES`, ‏`FALLBACK_SITES`, ‏`PARTIAL_TABLES`, ‏`KNOWN_GAPS`, ‏`GAP_SIZES`) מעודכן. אין סכום קבוע לעדכן: הסכומים נגזרים מקובץ התקרות. אין שלב שמשנה התנהגות, חוץ מ־10, 11 ו־13 (באישור).

| שלב | מה | קבצים | גודל |
|---|---|---|---|
| **0** | `registryGolden` (9 חלקים, JSON קריא), ‏**`e2e/courseTour.spec.ts`** (לפני כל שינוי), ‏CR-SERVER-1 (עם הציפיות של 6.1.1), ‏CR-IMPORT-1 (ריק עד שלב 1). בדיקות בלבד | tests/, e2e/ | M |
| **1** | `engine/registry/index.ts` עם הנתונים של 4.1–4.2, בלי צרכנים. המצבים organ ו־upright **נתונים בלבד** עד שלב 9 (CR-MODE-0). ‏`registryTypes.test.ts`, ‏CR-FLAGS-1 | חדשים | S |
| **2** | `CourseId`, ‏`COURSE_IDS`, ‏`COURSES`, ‏`courseOf` מהרישום; ‏courses.ts מייצא הלאה ושומר את שדות התצוגה. ‏`areas`, ‏`placementSkills`, ‏`INSTR` | courses.ts | S |
| **3** | **הסיווג → `familyOwner` עם תצוגות legacy** (D4, 4.3). בקבוצות: (א) מסווגי משפחה: snapshot, ‏badgeCtx, ‏keyMastery (`instrumentOf`, ‏`phraseInstrument`, ‏`skillInstrument`), ‏offerLevel, ‏courseStart (`DRILL_PREFIX`), ‏progress.ts (`evenCvWrites`), ‏gameKeys (`PREFIX`, ‏`isGameKeyFamily`, ‏**`gameKeyTitle`**), ‏verifiedContent (**`itemIdVerified`**); (ב) מסווגי drill: events, ‏guitarAnalyze, ‏DrillTake, ‏notMeasured, ‏tierBounds, ‏touch; (ג) מחוללים: generate, ‏guitar, ‏guitarMeter, ‏plan; (ד) תופים: drums, ‏fingering/drums, ‏roadmap, ‏channelPlan (`fadeable`, ‏`courseOfInstrument`), ‏bandTimeline, ‏analyze; (ה) השאר: custom, ‏switchLines, ‏pathMastery, ‏groove, ‏badgeCatalog. (ו) ‏ratchet: אפס `startsWith('<g/b/d/k/v/s>-')` ואפס regex של קידומת קורס מחוץ ל־registry, **חוץ מ־`content/openers.ts:1003–1005`** (טבלאות תוכן של regex על ids של רמות) | 31 קבצים | M |
| **4** | **ברירות המחדל (2.3)** → רישום, ‏`mustCourse`, או `BOUNDARY_DEFAULTS`. ‏`= 'piano'` בפרמטרים; שרשרות טרנרים שהן סיווג | ~45 קבצים, בקבוצות | M |
| **5** | **20 ה־unions → כינויים נגזרים** (4.4); הדגלים של שלב 5 | 2.1 | M |
| **6** | **טבלאות חלקיות → `Record<…, X \| null>`**, וה־casts נעלמים: 19 + 3 + 5 של התגים, ‏`READING_FAMILY`, ‏`EAR_FAMILY`. **טבלאות הטווח והשמות: לפי טבלה, בלי לשנות ערך** (מטה) | 2.5 | M |
| **7** | **החלטות קורס → `CourseEntry`:** ‏`DA_COURSES`, ‏`courseTopTier`, ‏`instrumentOfCourse`, ‏`TestCourse`, ‏dailyPlan.ts:365, ‏`sungRule`, ‏`STYLE_COURSES` → `styles`, ‏`ladderFamiliesFor` | 9 קבצים | S |
| **7½** | **החלטות הקורס של App.tsx → `ui/courseView.ts`:** פונקציות טהורות, עם זהב לכל קורס (חלק 7). ‏**הסיור של שלב 0 זהה** (CR-TOUR-1) | ui/courseView.ts (חדש), tests/ | M |
| **8** | **App.tsx** קורא ל־`courseView`; ‏`?? 'ear'` → ‏`BOUNDARY_DEFAULTS.activeCourseDefault`. **תנאי יציאה:** תקרת `courseCompare` של App.tsx ≤ 30 (היום 104), **והסיור זהה**. זרימה שלמה לפי קורס נשארת, מסומנת ל־R6 | App.tsx | L |
| **9** | **מצבים:** `modeOf(c, bassTuningOf(s))`, ‏`unfrettedBass`, ‏`modeFamilies` (plan.ts); קוראים ראשונים של `modes[1…]`. הזהב זהה | registry, plan.ts | S |
| **10** | **UI של המצבים (B3)**, אחרי ש12–ש14, ש17. **שינוי גלוי ראשון.** צילומי מסך לבעלים ([[artifact-slideshow]]) | CourseSwitcher, ‏Onboarding, ‏SettingsScreen, ‏CourseStart, ‏openers | M |
| **11** | **הקלאסי (7.2)**, אחרי ש6–ש8: כל שינוי ב־commit משלו | styles.ts, registry, ‏StyleChips | S |
| **12** | **R3 מתקצר:** ה־10 שצריכות R1 נבדקות או נעלמות; אפס unions מקומיים, אפס `Partial<Record<CourseId` ברמת המודול, אפס `as Record` | tests/ | S |
| **13** | **תיקון ה־KNOWN_GAPS, אחד אחד** (הסדר ב־4.3; ‏`voiceGameVerified` ו־`voiceGameTitle` ראשונים), כל אחד גלוי לבעלים, עם בדיקה וזהב מאושר | לפי הפער | S ×8 |
| **13ב** | **`drumsLevelDroppedOnServer`** (6.1.1): migration ב־dry-run קודם, גלוי לבעלים, אחרי ש18 | supabase/migrations/ | S |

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
| **CR-GOLD-2** | `registryGolden` זהה (9 חלקים); נכתב מחדש רק לפי 8.2 | חדש, שלב 0 |
| **CR-TOUR-1** | `e2e/courseTour.spec.ts`: הסיור של כל קורס × שפה (ובבס × כיוון) זהה להקלטה של שלב 0, אחרי 7½ ואחרי 8 | חדש, שלב 0 |
| **CR-GATE-1** | כל `vitest` + מבחני ה־e2e של D13 ירוקים אחרי כל שלב | D13 |
| **CR-WIRE-1** | `courseWiring` ירוק; הקורס המזויף נכשל ומציין מקומות | הקיים |
| **CR-RATCHET-1** | לכל קובץ: ספירה = תקרה; תקרה מעל זו שב־HEAD רק עם `RAISES` | R3 (קיים) |
| **CR-LEGACY-1** | כל תצוגת legacy = התשובה של היום, לכל משפחה, מזהה קצה ו־id | הזהב, חלק 1 |
| **CR-GAPS-1** | **בשמונת המסווגים של 2.2.1** (ו־`itemCourse` על `lick:`): כל תשובה שגויה שייכת לפער אחד בדיוק; כל פער עדיין תופס תשובה שגויה; גודל כל פער קבוע | R3 (קיים) |
| **CR-TYPE-1** | `CourseId` הנגזר = 6 הקורסים | `Equals<>` |
| **CR-TYPE-2** | כל שורה של 4.4 שווה לנגזר שלה | `Equals<>` ל־20 שורות, ובדיקת הכלה אחת (`NeckInstrument`) |
| **CR-TYPE-3** | קורס בלי שורה לא מתקמפל | `@ts-expect-error` |
| **CR-FLAGS-1** | לכל דגל `in…` ולכל שדה ערך (`storedAs`, ‏`piece`, ‏`itemInput`): רשימת המזהים והערכים בדיוק | יחידה |
| **CR-IMPORT-1** | registry/index.ts ו־owner.ts: **רק `import type`** מחוץ לתיקייה (נמחק בקומפילציה; אין קשת בזמן ריצה, ולכן אין מחזור). owner.ts מייבא בזמן ריצה רק את `./index`. אף קובץ registry לא מייבא קטלוג, מתאם או טבלה | סריקת imports |
| **CR-SERVER-1** | כל רשימה בשרת (ההגדרה האחרונה) = הציפייה המוצהרת שלה (6.1.1), כולל צירי drums מול `AXES` ופער השרת בשם | סריקת migrations |
| **CR-PREFIX-1** | אין קידומת שהיא תחילית של אחרת; לכל משפחה בעלים, חוץ מ־custom / transcribe / licks | כל הקטלוגים |
| **CR-PREFIX-2** | אפס קידומת קורס מחוץ ל־registry אחרי שלב 3 (חוץ מ־openers.ts:1003–1005) | ratchet |
| **CR-FALLBACK-1** | אפס `] ?? 'piano' \| 'keys' \| 'ear'` מחוץ ל־`BOUNDARY_DEFAULTS` אחרי שלב 4, **חוץ מ־`themeGlyph` ו־`iconOf`** (לא לפי קורס, 2.3) | ratchet |
| **CR-ASSERT-1** | `mustCourse('sax' as CourseId)` זורק; ‏`normCourse('sax')` → null | יחידה |
| **CR-ORDER-1** | `COURSE_IDS` באותו סדר | יחידה |
| **CR-NULL-1** | לכל טבלה שהומרה: הפלט של כל צרכן זהה | הזהב, חלק 5 |
| **CR-MODE-0** | עד שלב 9 אף קוד לא קורא `modes[1…]` | סריקה |
| **CR-MODE-1** | `modeOf(c, undefined)` = ה־main לכל קורס | יחידה |
| **CR-MODE-2** | `modeOf('bass', 'upright')` = upright; כל ערך אחר = electric | יחידה |
| **CR-MODE-3** | **לומד קונטרבס קיים**, בשתי הצורות (`bassTuning: 'upright'`, ו־`{ tuning: 'upright' }` בלי `bassTuning`, דרך `bassTuningOf`): רואה Upright מסומן, ומסלול הזהב שלו לא זז. **לומד fretless:** התצוגה לפי ש17, ומסלול הקונטרבס **עדיין** מוצג לו | יחידה + הזהב, חלק 9 |
| **CR-MODE-4** | `modeFamilies('upright')` = המשפחות עם `FamilyDef.upright` = קבוצת `b-up-` | יחידה |
| **CR-UI-1** | האריח מראה "כולל קונטרבס" / "כולל עוגב", ב־320 וב־390 פיקסלים, בלי גלילה | Playwright + צילומים |
| **CR-UI-2** | המסך הראשון של הבס מראה את שורת "בקורס הזה" עם המצב הנבחר; של הקלידים את שורת העוגב (5.3) | Playwright |
| **CR-UI-3** | התווית הארוכה ביותר נכנסת בשורה אחת ב־320 פיקסלים בכל locale של `OFFERED` (i18n/locales.ts:41), בעברית ובאנגלית | Playwright |
| **CR-STYLE-1** | כל קורס מגדיר `styles.classical` | `tsc` + יחידה |
| **CR-STYLE-2** | `stylesFor`, ‏`normFocus` זהים אחרי שלב 7 | הזהב |
| **CR-FAKE-1** | בבדיקה: קורס `'sax'` מלא דרך הרישום, עם משפחה אחת; **כל probe של R3** מחזיר ערך sax, ואף fallback של probe לא נדלק (SAX-REG-1). לא טענה על כל האפליקציה | אחרי שלב 12 |

## 11. שאלות פתוחות לבעלים (לכל אחת המלצה ומה היא משנה)

**הקצרות ביותר, לשאול קודם:** ש16 (ההיקף של R1), ש18 (רמת התופים בשרת), ש9 (שני הבאגים של משחקי הקול).

| # | שאלה | המלצה | מה זה משנה |
|---|---|---|---|
| ש1 | **רמה אחת לקורס, או רמה לכל מצב?** | **רמה אחת לקורס** | רמה למצב = מבחן רמה ופס רמה שניים בבס |
| ש2 | **משפחות הקונטרבס:** היום **גלויות ב־Drills לכל בסיסט**, אבל מסלול הקונטרבס בדרך הקורס ובמבחן הרמה **רק** לכיוון upright או fretless (5.2). להשאיר? | **להשאיר כמו היום** | שינוי = הזהב זז לבסיסטים קיימים |
| ש3 | (סקסופון: קורס אחד או לפי סוג) | **נענה ב־SAX Q17**, לא כאן | — |
| ש4 | **יוקללה: משפחות משלו, או משפחות הגיטרה בכיוון GCEA?** | **משפחות משלו** (`g-uke-*`), ועוד משפחות גיטרה שעובדות בכל כיוון | בלי תוכן אין מצב (5.4) |
| ש5 | **עוגב: "כולל עוגב" על האריח כבר עכשיו** (11 רמות `k-organ`), ו־"Hammond" רק כשיש משפחת Hammond? | **כן** | הכלל של 5.4 אחיד; האריח של קלידים משתנה |
| ש6 | **ברירת המחדל של הסגנון ללומד חדש.** היום ג׳אז מסומן מראש (2026-11-22). אחרי B5: (א) להשאיר ג׳אז מסומן; (ב) לשאול בלי בחירה מוקדמת; (ג) ג׳אז בקורסים שבהם הוא טבעי, וקלאסי בפסנתר (ובכינור כשיהיה) | **(ב)**, עם ג׳אז וקלאסי ראשונים בשורה | (ב) מוסיף צעד חובה אחד במסך הראשון של כל קורס חדש; (א) לא משנה כלום; (ג) נותן לפסנתר ברירת מחדל קלאסית. **למשתמשים קיימים: כלום** |
| ש7 | **הקלאסי בבס:** היום `Na` (לא ב־`STYLE_COURSES`). **אין אף רמת בס מתויגת classical** (7.4; משפחות הקונטרבס הן core), ואין יצירות. (א) `'addOnOnly'`; (ב) `na` עד SPEC-CLASSICAL; (ג) `'canMain'` | **(א) `'addOnOnly'`**, ו־`'canMain'` רק אחרי ש־SPEC-CLASSICAL מתייג מספיק רמות בס מאומתות ([[only-verified-theory]]). תופים: `na` | (ג) היום = לומד שבוחר קלאסי מקבל 0 תאי סגנון קלאסיים, וה־60% עוברים לסגנונות אחרים (7.4). (א) מראה את הקלאסי כתוספת בלבד |
| ש8 | **צעדי ליבת הג׳אז ללומד שהסגנון הראשי שלו קלאסי, בקורסי הכלים:** (א) חובה כמו היום; (ב) נספרים ב־30/10 של "גם"; (ג) לא מוצגים | **(ב)** | (א) = לומד קלאסי עושה ii–V–I כחובה; (ב) = ליבת הג׳אז נשארת ב־Ear לכולם, ובכלי היא חלק מ־40% "גם"; (ג) = שובר את "שדרה לכולם" |
| ש9 | **שמונת ה־KNOWN_GAPS** (2.2.1): לתקן אחרי R1, אחד אחד? **שניים הם באגים גלויים היום:** משחק מפתחות בקורס הקול מוצג בשם גולמי (`v-game-…`), ומשחק לא מאומת נספר כמאומת בקול | **כן**, בסדר של 4.3: שני משחקי הקול ראשונים | כל תיקון מזיז את הזהב בכוונה (למשל זמן קול שנרשם היום כ־keys במפת הדקות) |
| ש10 | **הנוסח על האריח:** מילים + סמל, או סמל בלבד? | **מילים + סמל** | — |
| ש11 | **מצב עם מבחן רמה וצירים משלו**, או רק תצוגה? | **upright: ה־strand של היום** (5.2); עוגב תצוגה בלבד | ציר משלו = שינוי במפת הכישורים |
| ש12 | **מצב נבחר שנשמר** (`courseModes`, בחירה מרובה, מסונכרן דרך `portableSettings`), או רק מה שנגזר מהגדרות קיימות? | **רק נגזר, ב־R1** | שדה = עוד מקור אמת לצד `bassTuning`; בחירה מרובה סותרת `bassTuning` חד־ערכי |
| ש13 | **לחיצה על "קונטרבס" במסך הראשון:** (א) משנה את `bassTuning` מיד; (ב) מציעה ומבקשת אישור; (ג) רק פותחת את הגדרות הכלי | **(ב):** "להחליף את הכיוון לקונטרבס? אפשר לחזור בהגדרות" | (א) משנה את הצוואר, את מסלול הקורס ואת מבחן הרמה בלחיצה אחת |
| ש14 | **תחנה בפותחן הקורס לכל מצב שאינו main?** | **כן, אחת** | הפותחן של בס וקלידים מתארך בתחנה |
| ש15 | **ids וקידומות לקורסים הבאים:** `trumpet` / ‏`tp-`, ‏`flute` / ‏`fl-`, ‏`violin` / ‏`vn-`, ‏`clarinet` / ‏`cl-`, כשהסקסופון `s-` | **כן**; ‏`s-` נשאר | קבוע לתמיד: ids נשמרים בפריטים |
| ש16 | **ההיקף של R1.** אישרת (2026-12-04) "רישום אחד, שמחליף כ־212 בדיקות קורס ב־App.tsx וכ־25 רשימות מקומיות". מה שהמסמך מספק: **ה־25 הרשימות** (20 unions, 19 + 3 + 5 טבלאות) ו־**כל הסיווג** (55 + 11 קידומות, 8 ברירות מחדל) מוחלפים. ב־App.tsx: מ־104 השוואות קורס ל־**≤ 30**, ו־56 `?? 'ear'` לברירת מחדל אחת עם שם; מסכים שלמים לפי קורס נשארים ל־R6. מחוץ ל־App.tsx, ‏396 + 341 השוואות **מוקפאות** (לא עולות), לא מוסרות. (א) R1 כך; (ב) R1 + R6 (פירוק App.tsx למודולי קורס) לפני סקסופון | **(א)**: מספיק כדי שקורס חדש לא יתנהג כפסנתר בשקט; R6 אחר כך, בלי לעכב את הסקסופון | (ב) מוסיף שלב L גדול לפני סקסופון |
| ש17 | **לומד fretless:** היום הוא מקבל את מסלול הקונטרבס. על האריח ובמסך הראשון: (א) "בס חשמלי" מסומן, ובדרך מופיעות תחנות "קונטרבס"; (ב) מצב תצוגה שלישי "fretless · כולל מסלול הקונטרבס"; (ג) שני הכפתורים דולקים | **(ב)** | (א) סותר את מה שהלומד רואה בדרך; (ג) נראה כמו בחירה מרובה, שאין (ש12) |
| ש18 | **רמת התופים בפרופיל השרת** (`drumsLevelDroppedOnServer`, 6.1.1): היום השרת זורק אותה, ושומר `jazz` / ‏`exam` ישנים. (א) לתקן (migration ב־dry-run, שלב 13ב), ולהשאיר `jazz` / ‏`exam` לקריאה; (ב) לתקן ולהסיר אותם; (ג) להשאיר | **(א)** | חברים ומורים יראו את רמת התופים; שום נתון קיים לא נמחק |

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

---

## נספח א: הקבצים שכל שלב נוגע בהם

- **שלב 3:** הטבלה של 2.2 (27 קבצים) + ‏progress.ts, ‏gameKeys.ts, ‏verifiedContent.ts, ‏keyMastery.ts, ‏analyze.ts.
- **שלב 4:** courses.ts, ‏encore/assign.ts, ‏ui/dailyPlan.ts, ‏ui/drillAreas.ts; פרמטרים `= 'piano'`: 16 קבצים; שרשרות טרנרים: 33 קבצים; ‏sungRule.ts.
- **שלב 5:** 2.1.
- **שלב 6:** 2.5 (כולל channelPlan.ts, שש טבלאות הטווח, חמש טבלאות השמות).
- **שלב 7:** dailyAllocation.ts, ‏drills/tiers.ts, ‏testPlacement.ts, ‏ui/levelTestWrite.ts, ‏ui/levelTestMigrate.ts, ‏ui/dailyPlan.ts, ‏sungRule.ts, ‏styles.ts, ‏ladderFacts.ts.
- **שלבים 7½–8:** ui/courseView.ts, ‏ui/App.tsx.
- **שלב 10:** ui/CourseSwitcher.tsx, ‏ui/Onboarding.tsx, ‏ui/SettingsScreen.tsx, ‏ui/CourseStart.tsx, ‏content/openers.ts, ‏i18n.
- **שלב 13:** gameKeys.ts, ‏verifiedContent.ts (שני פערי משחקי הקול קודם), אחר כך שאר `KNOWN_GAPS` אחד־אחד, עם `tests/courseWiring.test.ts` ו־`registryGolden` חלק 1.
- **שלב 13b:** ‏migration חדשה ב־`supabase/migrations/` ל־`toneturn_clean_course_levels` (הרצת ניסיון בלבד, אחרי תשובה ל־ש18).

## נספח ב: מה מגיע מ־SPEC-SAX, והשמות ש־SAX צריך ליישר

- `MonoProfile`, ‏`MonoId`, ‏`OctavePolicy` (SAX §7.1): מיובאים כ־`import type`, לא מוגדרים כאן; נכנסים ל־`INSTRUMENT_DEFS` בשלב 4 של SAX (D9).
- `PieceInstrument.capture` (SAX §8.3): במתאם, מחוץ לרישום (D12). הרישום מחזיק רק `piece: 'piano' | 'guitar' | null`.
- רשימת הבדיקה של sax (SAX §9.1, על `wiringGaps` של R3) היא מקרה פרטי של CR-FAKE-1.
- `sungRule` מצטמצם ל־`'ear' | 'voice'` (SAX G7): בשלב 7 כאן, או בשלב 2 של SAX, מה שקודם; לא פעמיים.
- קורס אחד או לפי סוג: **SAX Q17** (5.5).

**השמות ש־SPEC-SAX v4 השתמש בהם** (מטיוטה 1 של R1). **המסמך הזה לא עורך את SPEC-SAX**; הרשימה נשלחה לכותב SAX, ו־SAX v5 (‏1d27d9e8) כבר משתמש בשמות של עמודת R1:

| ב־SAX v4 | ב־R1 טיוטה 3 (ו־SAX v5) | נוסף בשלב |
|---|---|---|
| `InstrumentProfile` | `InstrumentDef` (בטבלה `INSTRUMENT_DEFS`) | R1 שלב 1 |
| `InstrumentProfile.input.mono` | `InstrumentDef.mono` (שדה עליון, `import type { MonoProfile }`) | SAX שלב 4 |
| `InstrumentProfile.piece` (המתאם) | `InstrumentDef.piece: 'piano' \| 'guitar' \| null` (מזהה בלבד; המתאם נשאר ב־piece/instrument.ts, ו־sax מוסיף מזהה) | R1 שלב 1; ערך sax ב־SAX שלב 4 |
| `InstrumentProfile.playback` (מערך הדגימות, SAX-LEGAL-2) | `InstrumentDef.playback: { sampleSet: string } \| 'piano-fallback'` (מזהה של סט דגימות, לא המערך; המערך נשאר ב־audio/) | **SAX שלב 4** (הקורא הראשון) |
| `CourseDef` (של הרישום) | `CourseEntry` (בטבלה `COURSE_DEFS`); ‏`CourseDef` של courses.ts:24 הוא טיפוס התצוגה ונשאר | R1 שלב 1 |
| `CourseDef.daSource` | `CourseEntry.daSource: 'matrix' \| 'vocal' \| null` (+ ‏`'mono'` כש־sax נרשם) | R1 שלב 7; ‏`'mono'` ב־SAX שלב 4 |
| `familyOwner` / ‏`drillInstrument` | ללא שינוי בשם; ‏`familyOwner(x: { family })` מקבל אובייקט | R1 שלב 3 |
| "רישום `'sax'` ב־R1 (`CourseDef`, ‏`InstrumentProfile` עם `input.mono`)" | שורה ב־`COURSE_IDS` + ‏`COURSE_DEFS`, ושורה ב־`INSTRUMENT_IDS` + ‏`INSTRUMENT_DEFS` (alto, tenor) | SAX שלב 4 |

## נספח ג: איך נמדד

מ־`src/`, על `.ts` ו־`.tsx`, בעץ העבודה ב־`29fb2d07`:
- **unions בשורה:** `grep -rnE "'(piano|keys|guitar|bass|drums|voice)' \| '(piano|keys|guitar|bass|drums|voice|sung)'"`: ‏86 שורות; ‏`-o`: ‏105 מופעים; ‏`-l`: ‏56 קבצים.
- **8 ה־ratchets המונוטוניים:** הדפוסים ב־`RATCHETS` ב־`tests/courseWiring.test.ts` (‏`regexPrefix` כולל `.test(`, ‏`.exec(` ו־`.match(/^…-`; ‏`courseCompare` תופס גם `wCourse`, ‏`activeC`, ‏`cid` ו־`[...].includes(`); הקובץ `tests/fixtures/courseWiringCeilings.json` שומר `{patterns, ceilings}`. הסכומים: ‏shortPrefix 109 ב־56, ‏regexPrefix 30 ב־22, ‏nullishDefault 200 ב־59, ‏partialRecord 53 ב־22, ‏asRecord 13 ב־4, ‏courseCompare 396 ב־73 (App.tsx ‏104), ‏instCompare 341 ב־91, ‏caseLabel 21 ב־6. הבדיקה דורשת שוויון לכל קובץ, ולא יודעת סכומים בעצמה.
- **מסווגים חלוקים:** הבדיקה בונה את התשובות של שמונת המסווגים לכל מזהה בקטלוג (`families(piano|guitar|bass|drums)` + ‏`VOICE_FAMILIES`) ולשורות הקצה `EDGE_OWNERS` (14 מזהים, כולל משחקי k/g/b/v); כל תשובה שונה מהבעלים המכוון שייכת לפער אחד בדיוק ב־`KNOWN_GAPS`, ובגודל שב־`GAP_SIZES`.
- **משחקים:** `gameKeyTitle` ו־`itemIdVerified` מול `isGameKeyFamily` על `rootsear` (מאומת) ו־`call5432` (לא מאומת) בכל קידומת; משחק קול מקבל מזהה גולמי ככותרת, ונחשב מאומת תמיד.
- **הסקיצה של 4.1:** `tsc --strict --noUnusedLocals --noEmit --target es2022 --module esnext --moduleResolution bundler` על הקטע לבד → יציאה 0. מוטציות שנכשלות כמצופה: ‏`upright.inLadderInst: true`, ‏`voice.itemInput` שגוי, ‏`organ.inKeyInstrument: true`, ‏`ear.testCourse: true`. מוטציה שעוברת: ‏`drums.piece` (לכן CR-FLAGS-1 בודק את זה בזמן ריצה).
- **שרת:** `grep -nE "check \(|in \(" supabase/migrations/*.sql`; ‏`toneturn_clean_course_levels` (‏20261127…course_levels.sql:25) נקרא ידנית.
- **סגנונות:** `styleOfLevel` על כל שלב בכל מסלול (keys 9; ‏guitar, ‏bass, ‏drums 0; ‏voice בלי שדה סגנון).
