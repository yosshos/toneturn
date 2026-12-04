# SPEC-DRUM-CHARTS: קריאת צ׳ארט מקצועית בתופים (v4)
Doc status: canonical — draft 4, after review round 3; not for build: professional drum-chart reading in the drums course: new family d-chart (d-chart-1…d-chart-12, rated above every prerequisite, non-swing pro levels before the big-band pair); one engine: charts drawn per take on the existing vyN draw table, repeats and jumps through an extended performanceOrder, the page drawn in the shared ChordChart with drum cells and a ChartSign model shared with bass b-read-11; compileChart never sets the expected-note measures and replaces them with hit-stream measures (written grid, continuity slot assignment, swing from the second half of the beat, clicked tempo changes, a hairpin statistic calibrated for time playing), each with a defined unmeasurable outcome; chart takes stored with a chart accuracy, the level's rating as difficulty and chart counts in the review; figures judged against the learner's own groove with a per-bar specificity rule (spray and copy strategies measured), jitter at each tier's limit, relative ghost exclusion; no road map, no band doubling from level 9; the level-test step on top of the song-form strand (2026-12-04)

טיוטה 4, 2026-12-04, **אחרי סבב סקירה 3** (סעיף 17). נבדק מול `redesign-v2` ב־`bf6bd965` (`src/` לא השתנה מאז `fe06ff04`). **לא לבנייה** עד סבב סקירה נקי ([[spec-review-until-clean]]). הבקשה של הבעלים מ־2026-12-04: קריאת צ׳ארטים לתופים ברמה מקצועית.

**הערה על שורת הסטטוס:** `tests/specsIndex.test.ts` מתיר רק canonical / partly superseded / superseded / historical. לכן הסטטוס הוא canonical והמילה "draft" נמצאת בתיאור. המסמך **לא** מחייב בנייה.

**קלט:**
- **הקוד** (ב־`bf6bd965`):
  - `src/ui/{DrumViews,DrillTake,Drills,RoadMap,ChordChart}.tsx`
  - `src/engine/{drumNotation,drumKit,drumAcoustic}.ts`, ‏`src/engine/piece/score.ts`
  - `src/engine/drills/{drumSong,drumJazz,drumMore,drumTop,drumTheory,drumAnalyze,drumChoke,drumProg,roadmap,timeline,progAnalyze,bandTimeline,events,review,ladder,analyze,channel,levelTest,notMeasured,generate,switchLines,chartCells,bass,drums,types}.ts`
  - `src/engine/{levelPlacement,stageCPlacement,path,pathPrereq,progressModel,axes,courseSections,band,badgeCatalog,charts}.ts`, ‏`src/engine/offer/{gate,ownerEdges}.ts`
- **המסמכים:** SPEC-PROGRESS-MODEL v12.18 (PM), ‏SPEC-DAILY-ALLOCATION v16.6 (DA), ‏SPEC-LEVEL-TEST v2.12 (LT), ‏SPEC-SKILL-MAP v7 (SM), ‏SPEC-BADGES v13.9, ‏SPEC-DIAGNOSTIC-FEEDBACK v12.4 (DF); ‏SPEC-SCALE-SWITCHING (טבלת ההגרלה, §4.2); ‏SPEC-COURSE-REGISTRY (**נקרא בלבד, לא שונה**); ‏SPEC-VOICE-PHONATION (תקדים ל־shadow).
- **מחקר:** מחקר רשת שנעשה למסמך, ובדיקת המקורות של הסוקר בסבב 1 (סעיף 16).
- **סימולציות** (7.8, 7.5), בתיקייה `C:\Users\user\AppData\Local\Temp\claude\c436aed9916024df\57bda23e-51bd-4f86-ad22-8f0f9a6e9cb4\scratchpad\dc5\`:
  - `python -I sim4.py 4000 max1` (ראיות, אסטרטגיות, ריצוד, אזור p); ‏`python -I sim4.py 4000 max1 fillsonly` (Fill);
  - `python -I hairpin4.py` (שעון חול).

**סימון מקורות:**
- **[V]**: המקור נקרא ממש, והטענה נמצאת בו (גם הסוקר מצא אותה בסבב 1).
- **[R1]** / **[R2]** / **[R3]**: הסוקר העצמאי קרא את המקור או את הקוד בסבב 1 / 2 / 3, והטענה נמצאת שם.
- **[?]**: לא אומת מחדש. **לא נכנס לאפליקציה כעובדה ולא מזין קוד.**
- **[code]**: נקרא בקוד ב־`bf6bd965`. **[calc]**: חשבון שלי. **[sim]**: נמדד בסימולציה. **[הצעה]**: הצעה שלי בלי מקור.

**הוראות הבעלים שחלות כאן:** [[no-claude-composed-music]], [[us-copyright-law]], [[exercise-fits-one-screen]], [[timing-cue-always]], [[hands-free-practice]], [[diagnostic-feedback]], [[compact-questions-feedback]], [[no-discouraging-zeros]], [[drums-tested-on-ekit]], [[only-verified-theory]], [[course-change-checklist]], [[curriculum-flow-rule]], [[path-step-symbols]], [[brief-before-task]], [[no-two-layers]] (מנוע אחד), [[sound-and-voice-direction]] (אין פריטים שאפשר לשנן), [[level-test-rules]].

**יחס למסמכים ולמשפחות אחרים:**
- **אין שינוי** במזהה קיים של משפחה, רמה או פריט, ואין שינוי בתוכן, בציון או **במיקומי מבחן הרמה** של משפחה קיימת. מבחני זהב מוכיחים את זה (14.1 (יב)).
- **מנוע אחד** ([[no-two-layers]]): המסמך מרחיב מנועים קיימים במקום לפצל:
  - הגרלת צ׳ארט לכל נגינה = טבלת ההגרלה הקיימת (`vyN`, ‏`drawVary`, ‏`withDraw`) (10.4);
  - סדר הנגינה = `performanceOrder` (‏piece/score.ts:323), מורחב ב־D.S./D.C./Coda/Fine (5.2);
  - הדף = `ChordChart` המשותף, עם תאי תופים, וסימני `ChartSign` משותפים עם הבס b-read-11 (6).
- כל הרחבה של מנוע קיים היא **רשות** (שדה חדש אופציונלי), ופלט הקוראים הקיימים זהה לבייט (זהב).
- **מבחן הרמה:** שורה חדשה **בראש** רצועת הצורה (`D_FORM`). **`D_READING` לא נגעים בו** (11.2).

---

## 1. מטרות, ומה לא

**המטרה:** הלומד מקבל צ׳ארט כמו מתופף עובד ומנגן אותו נכון עם הלהקה:
1. **סלאשים:** "play time" בסגנון שכתוב, וסלאשים ריתמיים.
2. **דמויות אנסמבל** מעל החמשה, עם הכנה. **דמויות סקציה** בתוך הזמן.
3. **מפת הדרך:** חזרות, סיומת 1/2, ‏D.S., ‏D.C., ‏Coda, ‏Fine, הפסקות ארוכות, "Fill", אותיות, דינמיקה, סגנון וטמפו.
4. **דמויות קומפינג** בביג־בנד.
5. **קריאה קדימה ושמירה על המקום.**

**לא במסמך:** ייבוא צ׳ארטים (O5); מיקרופון (O10); שינוי של רמה קיימת (הדליפה ב־d-song 5 מתועדת ב־2.2 ומתוקנת בנפרד); lanes ו־Highway.

---

## 2. המצב היום (נמדד ב־`bf6bd965`)

### 2.1 הכתב
- **`DrumScore`** (‏DrumViews.tsx:108) ו־`StaffLine` (‏208–436) מציירים תווי תופים לפי **סדר הנגינה** (`drill.notes`), כולל `%` והפסקה ארוכה לכל תיבה מנוגנת [code; R1]. מתחת ל־400 פיקסלים: תיבה אחת בשורה, חלון של שתי שורות; תיבת החמשה ≈ 250 פיקסלים ב־320, קנה מידה ≈ 0.735 [R1].
- **בקוד התופים אין סלאשים ריתמיים.** אבל **ב־`ChordChart` המשותף** (`src/ui/ChordChart.tsx`) יש סלאש לכל פעמה, פס של התיבה הנוכחית, לשונית תוצאה לכל תיבה ודפדוף בעמודים (`page`) [code; R3]. שורה = 4 תאים של ≈ 72 פיקסלים בטלפון.
- **הבס כבר קורא מפת דרך על `ChordChart`:** ‏b-read-11 "Chart roadmaps: repeats, endings, D.S." (‏bass.ts:1940–1960, ‏`show: 'chart'`). הסימנים שם הם **טקסט בתוך מחרוזת האקורד** (`'‖: C'`, ‏`'1. F'`, ‏`'D.S. al ⊕'`) [code].

### 2.2 מפת הדרך, ובעיה קיימת ב־d-song 5
- **רכיבים שמציירים מפת דרך או את הסדר הפרוש** כשיש `drill.form` או `drill.chart` [code; R2; R3]:
  1. **`RoadMapStrip`** (‏RoadMap.tsx:28–42; ‏`figure.roadmap`, ‏`data-roadmap`=מספר, ‏`data-rm-section`), מורכב ב־`Drills.tsx:2862` בלי תנאי.
  2. **`DrumRoadMap`** (‏DrumViews.tsx:131, ‏149–198; ‏`data-roadmap="live"`/`"written"`, ‏`data-road-section`).
  3. **`ChordChart` של `drill.chart`** ב־`DrillStaff` (‏DrillTake.tsx:711, ‏717; ‏`data-song-chart`). ‏`drill.chart` הוא סדר האקורדים **הפרוש** (roadmap.ts:104). תופים לא מגיעים לשם היום (`Drills.tsx:300` מנתב ל־`DrumScore`) [R3].
- **בעיה קיימת (לדווח לבעלים, לא מתוקנת כאן):** ברמות d-song עם `roadmap: 'written'` (‏drumSong.ts:422, ‏441): ‏`buildSong` → ‏`applyForm` קובע `form` (‏roadmap.ts:111) → ‏`Drills.tsx:2862` מרכיב `RoadMapStrip` → ‏RoadMap.tsx:30–40 מציירים את הבלוקים הפרושים ואת "הקטע הבא". ‏`DrumRoadMap` במצב written מציג רק את מחרוזות הסימנים, וזו לא דליפה.

### 2.3 בונה השירים (`buildSong`, ‏drumSong.ts:137–247)
גרוב לכל תיבה; קטע `hits` עם קראש, קיק והכנה ובלי זמן; קראש וקיק כפויים ונחיתה בכל פתיחת קטע; ‏`goal.prog.form` תמיד; דינמיקה `p | mf | f` בלבד; להקה `tacet` בקטע מכות [code].

### 2.4 הניתוח: מה קורא תווים צפויים, ומה ממשיך הלאה
**מדדים** שמחושבים מתווים צפויים שהותאמו, ולכן מחזירים `null` → ‏`amt 9` באזור בלי תווים [R2]:

| מדד קיים | קוד |
|---|---|
| `goal.swing` | drumAnalyze.ts:304–320; הכלל 521–523 |
| `goal.pocket` | 402–408; הכלל 551 |
| `goal.swell` | 388–400 (רגרסיה על ≈ 64 שש-עשריות של כלי אחד: ‏R² ≥ 0.8, עלייה ≥ 0.5 [R3]); הכלל 545–549 |
| `goal.song.arc` | ‏`medIn` (‏472–476); הכלל 541 |
| `goal.landing` | 270–274 (ExpNote של קראש **וגם** קיק); הכלל 514 |
| `goal.modulation` | `modErr` (‏372–384) |
| `goal.prog.tempoRatio` | `progAnalyze.tempoChecks` 65–90 על `m.perNote` |

**מטריקות** ש־`analyzeDrumTake` מחזיר תמיד, ושנשמרות הלאה [R3]:

| מטריקה | בנגינה בלי תווים צפויים | צרכן | תוצאה בנגינה נקייה |
|---|---|---|---|
| `accuracy = hitRate = 0 / max(1, 0)` (‏188–189, ‏569) | 0 | `drillScore` (‏events.ts:20–24) | `score = 0` |
| `nps = npsOf(drill)`; ‏`notesPerBeat` נופל ל־1 (‏analyze.ts:48–56) | `bpm / 60` | `drillDifficulty` (‏events.ts:12–16) | **≈ 760 בכל רמה** |
| | | `drillEvents` (‏events.ts:237) | אירוע דירוג `{correct: true, score: 0, difficulty: 760}` ל־`rhythm-reading/drums` ולטכניקת התופים |
| `accuracy` | 0 | `applyTake` (‏ladder.ts:156, ‏`upd('acc', …)`) | ממוצע הדיוק של הפריט יורד |
| `perNote` ריק | | `reviewOf` (‏review.ts:79, ‏91) | **"0 / 100 notes"** בנגינה נקייה ([[no-discouraging-zeros]]) |

**ועוד, מסבבים קודמים:** `section.hit = 1` בקטע בלי תווים (‏465, ‏532; **רקע בלבד**, ב־d-chart אין `goal.song`); ‏extras מוצגים כ־✕ (תצוגה בלבד); ‏`withProg` מריץ `analyzeForm` על כל `form` (‏progAnalyze.ts:186); ‏`hit`/`wrong` רצים בלי תנאי (‏487–488); ‏`drumWindow` (‏58–64) נגזר מהמרווח בין `drill.notes`, עם **רצפה של 1.6 × ה־SD של השלב** [R3].

### 2.5 דירוגי המסלול האמיתיים (`stepCatalogue()`; אושרו בסבבים 2–3)

| משפחה | רמה: דירוג |
|---|---|
| d-read | 1: 889 · 2: 959 · 3: 1029 · 4: 1099 · 5: 1169 · 6: 1239 · 7: 1309 · 8: 1379 · 9: 1449 · 10: 1519 · 11: 1390 |
| d-notation | 1: 791 · 2: 861 · 3: 931 · 4: 1001 · 5: 1071 |
| d-count | 1: 896 · 2: 966 · 3: 1300 · 4: 1106 · 5: 1176 |
| d-form | 1: 945 · 2: 1015 · 3: 1085 · 4: 1155 · 5: 1225 |
| d-fills | 1: 882 · 2: 952 · 3: 1022 · 4: 1092 · 5: 1162 · 6: 1232 · 7: 1302 · 8: 1372 · 9: 1380 |
| d-song | 1: 1036 · 2: 1106 · 3: 1176 · 4: 1246 · 5: 1316 · 6: 1386 · 7: 1456 · 8: 1526 |
| d-jazz | 1: 987 · 2: 1057 · 3: 1127 · 4: 1197 · 5: 1267 · 6: 1337 · 7: 1407 · 8: 1477 · 9: 1547 · 10: 1617 · 11: 1687 · 12: 1757 |
| d-trade | 1: 1500 · 2: 1590 · 3: 1680 · 4: 1780 · 5: 1880 |

- **ועוד, שנבדקו בסבב 3** [R3; code: drums.ts:956–957, ‏1145]: ‏d-strokes-7 "Crescendo and decrescendo" 1204; ‏d-strokes-8 "Ghosts against accents" 1274; ‏d-prog-6 "Metric modulation" 1540.
- **הסולם:** ‏`G(grade) = 700 + 90·grade` [code: levelPlacement.ts:23]. **רמז הכיתה לתופים** [code: progressModel.ts:340–352]: ‏L1 ≈ RSL 1 … ‏L8 = 8+.
- **הסדר בתוך משפחה** הוא `ladderOrder` לפי קושי (‏path.ts:872) [R3].

---

## 3. מחקר: איך מלמדים ובוחנים קריאת צ׳ארט

### 3.1 ספרי שיטה: **סדר ההוראה בלבד**

| ספר | סדר ההוראה | סימון |
|---|---|---|
| Garey Williams, *The Drummer's Guide to Big Band* | תפקיד → ניתוח הצ׳ארט → סמלי מפת הדרך → ארטיקולציה ואורך → "להכין את הלהקה" → עיטור ההכנות → סגנונות → צ׳ארטים | [V] |
| — ההגדרות | דמויות **סקציה**: מעל החמשה, בעוצמת רקע. דמויות **אנסמבל**: המתופף "briefly stop[s] playing time" | [R1] |
| Mark Wessels, *A Fresh Approach to the Drumset* | שיעור 27: הכנה לכניסות. שיעור 28: לתפוס דמויות, ארטיקולציות, צ׳ארט להרכב קטן, ‏D.S. al Fine. שיעור 29: ואלס, מברשות, בלדה | [R1] |
| Stanislavski, *Beginner's Guide to Big Band Drumming* | ארטיקולציות → אורכים → סקציה → אנסמבל → סווינג | [?] |
| Fidyk, *Inside the Big Band Drum Chart* | כתב → צורות → פרשנות → ארטיקולציה → "Set Up The Band!" → מעברים → צ׳ארטים | [?] |
| Houghton, *Ultimate Drumset Reading Anthology* | לפי סוג עבודה: ביג־בנד, הרכב קטן, ברודוויי, הופעות, אולפן, ריקוד | [?] |
| Houghton, *Studio & Big Band Drumming*; ‏Riley; ‏Erskine; ‏Spagnardi; ‏Reed | סדר לא ידוע | [?] |

**הסדר של הסולם:** זמן בסלאשים ומפת דרך → קצר/ארוך [?] → דמויות אנסמבל עם הכנה והפסקת זמן [R1] → מעברים, פסקי סולו, צ׳ארטים מלאים → דמויות סקציה בביג־בנד [R1]. **Houghton** ממיין לפי סוג עבודה [?], וזה תומך בקריאה מקצועית שלא תלויה בסווינג (10.1).

### 3.2 בחינות מדורגות

**Trinity Rock & Pop Drums** (מ־2018, מקוון אפריל 2026) [V; R1]:
- שלושה שירים (80) ו־Session Skills (20): ‏Playback (העתקה, **לא** פרשנות צ׳ארט; ‏30 שניות עיון) או Improvising. אורכי Playback: ‏Initial 8, ‏G3 8–12, ‏G5 12–16, ‏G6 16–20, ‏G8 20–24 תיבות.
- **דינמיקה בטבלת Playback:**

| כיתה | מה נוסף | `G` [calc] |
|---|---|---|
| G1 | p, f | 790 |
| G2 | הדגשות | 880 |
| G3 | mp, mf | 970 |
| G4 | קרשנדו, דימינואנדו | 1060 |
| G5 | pp, ff, sfz | 1150 |
| G7 | "any common terms and signs" | 1330 |

- **צ׳ארטי השירים:** G1 סלאשים ו־cont. sim.; ‏G2 מעברים ad lib; ‏G3 מרקטו מעל החמשה; ‏G5 הפסקות סולו סביב מכות. חזרות, ‏D.C., ‏D.S. ו־1/2 בשירים **מוכנים מראש**.

**RSL / Rockschool Drums 2018** [V]:

| כיתה | המבחן | אורך | מה בפנים | טמפו |
|---|---|---|---|---|
| Debut, ‏1 | Sight reading, ‏90 שניות הכנה | 4 תיבות, סנר | חצאים, רבעים | 80 |
| 2–3 | Sight reading | 4, סנר | + שמיניות, שש-עשריות | 70–80 |
| 4–5 | Sight reading | 8, כל המערכת | + מנוקדים, 2 תיבות פיתוח | 80–120 |
| 6–8 | Quick Study Piece | [?] | ‏lead sheet, שמיעה אחת, 3 דקות עיון, ריצת תרגול, ריצה לבחינה | — |

- **1/2 (G2–G3) ו־D.C./D.S. (G4) הן שאלות ידע** על היצירה שהוכנה [R1].

**מול d-chart (10.1):**

| רמת d-chart | דירוג | כיתה | בבחינות |
|---|---|---|---|
| 1 | 990 | 3.2 | Trinity G1: סלאשים, ‏p/f |
| 2 | 1090 | 4.33 | Trinity G2–G3: מעברים, ‏mp/mf |
| 3 | 1110 | 4.56 | מרקטו מעל החמשה, מכות |
| 4 | 1240 | 6.0 | **Trinity G4–G5: קרשנדו (1060), ‏pp/ff/sfz (1150)**, הפסקות סביב מכות |
| 5–10 | 1335–1500 | 7.1–8.9 | RSL QSP |
| 11–12 | 1700–1720 | 11+ | מעבר לבחינות |

**מסקנה כנה:**
- **אין בחינה שבודקת ניווט בצ׳ארט ממבט ראשון.** בונים לפי ספרי השיטה ולפי העבודה.
- **הדינמיקה ב־d-chart-4** (‏G6.0), כיתה וחצי אחרי Trinity G4. **הסיבה:** בצ׳ארט, קרשנדו נשפט **על זמן**, וזה דורש את טכניקת הקרשנדו של d-strokes-7 (‏1204) קודם ([[curriculum-flow-rule]]; סבב 3, S9). ‏d-read 5–8 (‏1169–1379) כבר מלמדים לקרוא דינמיקה בתווים.
- **ביג־בנד לא נבחן.** רמות 11–12 לפי Williams [V/R1], ‏Wessels [R1], ‏Stanislavski [?], ‏Fidyk [?].

### 3.3 מוסכמות של כתב
- **סלאש בלי גבעול** = "נגנו זמן"; **עם גבעול** = הקצב הזה [?: MuseScore].
- **Williams** [V]: time slashes, חזרות של 1 ו־2 תיבות, אותיות, חזרות, סיומות, "Fill"/"Solo" עם מספר.
- **קצר מול ארוך** [?]: קצר = תוף או מצילה חנוקה; ארוך = קראש. **מוסכמה שהבעלים מאשר** (O13).
- **תפיסת דמות קצרה בסנר וקיק** [הצעה; ‏O15]. קיק לבד רק עם הדגשה או עם הפסקת זמן.
- **הכנה** [?]: נגמרת בפעמה שלפני הדמות. התוכן חופשי (9.1).
- **הפסקה ארוכה, D.S., ‏Coda, ‏V.S.:** מקובל [?; ‏R1 כהמלצה ל־V.S.].

---

## 4. ההחלטות של המסמך

| # | החלטה | למה |
|---|---|---|
| D1 | **משפחה חדשה `d-chart`**, רמות 1–12 | הציון הוא פרשנות (O1) |
| D2 | **מדור `reading`.** ‏skill `rhythm-reading`, ‏sub `rhythm-reading/drums` | כמו d-read [code: events.ts:78–80] |
| D3 | **MIDI בלבד** (`L(…, mic: false)`) | קראש מול תוף, חנק, velocity (O10) |
| D4 | **`compileChart` נתיב בנייה נפרד**, ולעולם לא קובע מדד שקורא תווים צפויים (5.4) | 2.3, ‏2.4 |
| D5 | **כל תיבה כתובה מצוירת פעם אחת.** אין שום רכיב שמציג את הסדר הפרוש (6.6) | זו הקריאה |
| D6 | **ראיה = סטייה מהגרוב של הלומד**, בבסיס רוב, **רק בתיבה שעוברת את כלל הספציפיות** (7.1) | סבבים 1–3 |
| D7 | **התאמת סגנון וניווט ב־shadow** עד בדיקה על הערכה של הבעלים (O3, ‏O11) | |
| D8 | **הלהקה מכפילה את הדמויות רק ברמות 3–8.** מרמה 9 הלהקה מלווה בלי להכפיל (5.6, ‏O16) | רמז מכוון בלימוד; בלי מסלול "להעתיק מהשמיעה" ממבט ראשון (סבב 3, X2) |
| D9 | **צ׳ארט חדש בכל נגינה**, דרך טבלת ההגרלה הקיימת (`vyN`). המזהה נשאר (10.4, ‏O14) | אין מסלול לשנן; מנוע אחד |
| D10 | **כל התוכן נוצר מכללים** | [[no-claude-composed-music]], ‏[[us-copyright-law]] |
| D11 | **אין שינוי** במשפחה קיימת, כולל מיקומי מבחן הרמה. זהב (14.1 (יב)) | |
| D12 | **כל מדד של d-chart נמדד מזרם המכות**, על **הרשת הכתובה** של האזור, עם שיבוץ לפי רציפות (7.3) | סבבים 2–3 |
| D13 | **מנוע אחד:** ‏`performanceOrder`, ‏`ChordChart`, ‏`ChartSign`, טבלת ההגרלה (5, ‏6, ‏10.4) | [[no-two-layers]]; סבב 3, S1 |
| D14 | **לכל כלל חדש יש תוצאה "לא מדיד"**, ונקבע מראש מה היא (7.10) | סבב 3, S2 |

---

## 5. מודל הנתונים

### 5.1 הצ׳ארט הכתוב: תאי `ChordChart` (`src/engine/drills/chartCells.ts`, הרחבה)
הצ׳ארט הוא **רשימת `ChartCell`** בסדר הכתוב, כמו בכל `ChordChart`. כל השדות החדשים רשות; תא בלי `drum` ובלי `signs` מצויר כמו היום.

```ts
/** Shared with bass b-read-11 and every ChordChart (D13). Rendered above the cell. */
export type ChartSign =
  | { s: 'repStart' } | { s: 'repEnd'; times?: number }
  | { s: 'volta'; n: number[]; end?: boolean }
  | { s: 'segno' } | { s: 'coda' } | { s: 'toCoda' }
  | { s: 'dc'; al?: 'fine' | 'coda' } | { s: 'ds'; al?: 'fine' | 'coda' }
  | { s: 'fine' } | { s: 'vs' };

export interface ChartCell {
  // …existing fields (chord, landed, target, role, note, dots, …) unchanged
  signs?: ChartSign[];
  letter?: string;
  /** Width in row units (a row holds 4); default 1 = today's cell. */
  span?: 1 | 2 | 4;
  drum?: DrumCell;
}

export interface DrumCell {
  kind: 'time' | 'rhythm' | 'notes' | 'repeat1' | 'repeat2' | 'rest' | 'fill' | 'solo';
  figures?: Figure[];
  rhythm?: { beat: number; dur: number }[];     // stemmed slashes (§5.3)
  notes?: import('./drums').DH[];               // 'notes' cells: drawn with StaffLine inside the cell
  dyn?: 'pp' | 'p' | 'mp' | 'mf' | 'f' | 'ff';
  sfz?: number[];
  hairpin?: { kind: 'cresc' | 'dim'; bars: number };
  style?: DrumChartStyle;
  tempo?: number;
  meter?: string;
  restCount?: number;
  solo?: number;
}

export interface Figure { beat: number; len: 'short' | 'long'; accent?: boolean; by: 'ens' | 'section'; tie?: boolean }

/** Not `ChartStyle`: that name is taken by src/engine/charts.ts:25. */
export type DrumChartStyle = 'rock' | 'pop' | 'funk' | 'shuffle' | 'swing' | 'swing2' | 'ballad' | 'bossa' | 'samba' | 'halftime' | 'onedrop';

export interface WrittenChart {
  title: { en: string; he: string };
  cells: ChartCell[];           // written order
  bpm: number; meter: string; pulse?: 8;
}
```

- **b-read-11** ממשיך לשלוח סימנים כטקסט במחרוזת האקורד, ולכן ה־DOM שלו זהה (זהב). המעבר שלו ל־`signs` הוא צעד נפרד אחרי אישור הבעלים (O17), כי הוא משנה את התצוגה של משפחה קיימת.

### 5.2 סדר הנגינה: `performanceOrder` המורחב (`src/engine/piece/score.ts:323`)
- **היום:** `performanceOrder(bars: Pick<RawBar, 'repeatStart' | 'repeatEnd' | 'ending'>[])` מחזיר את סדר הנגינה של חזרות ו־voltas, עם שני מעברים לכל חזרה [code]. קוראים: ‏piece/score.ts ו־leadsheet.ts:236, ‏427.
- **ההרחבה (שדות רשות על הקלט):** `repeatTimes?: number`, ‏`segno?`, ‏`coda?`, ‏`toCoda?`, ‏`dc?`, ‏`ds?` (עם `al`), ‏`fine?`.
  - קלט בלי השדות החדשים → **אותו פלט בדיוק** (זהב על כל היצירות בספרייה ועל leadsheet).
  - כללי הקפיצה: D.C./D.S. פעם אחת; אחרי הקפיצה, חזרות לא חוזרות (המוסכמה הנפוצה, [?]); ‏To Coda פעיל רק אחרי הקפיצה; ‏Fine עוצר רק אחרי הקפיצה.
- **`unroll(c)`** של טיוטה 3 **בוטל**: ‏`c.cells` → ‏`RawBar`-like → ‏`performanceOrder`.
- **`routes(c, from?)`** ו־**`anchorsOf`** (5.4 בטיוטה 3) נשארים, ב־`src/engine/drills/chartRoute.ts`, ומשתמשים ב־`performanceOrder` עם "טעות אחת" מוזרקת (למשל, התעלמות מ־D.S. אחד).

```ts
export interface Route {
  id: 'correct' | 'skipRepeat' | 'extraRepeat' | 'volta1Twice' | 'skipVolta2' | 'dcNotDs' | 'missedJump' | 'earlyCoda' | 'missedCoda' | 'pastFine';
  at?: number; resync: boolean; play: number[];
}
export interface Anchor { playBar: number; beat: number; kind: 'rest' | 'longEns' | 'accEns' | 'fillLand' }
```

### 5.3 מה נשמר
**ב־`DrillSpec`:** **אין שדה חדש.** הצ׳ארט של הנגינה נבחר ב־`spec.vary` הקיים (types.ts:407), דרך טבלת ההגרלה (10.4).

**ב־`Drill`:**
- **`drill.drum.written?: WrittenChart`** (לא `chart`: ‏`drill.chart` הוא סדר האקורדים הפרוש).
- **`drill.drum.writtenMap?: number[]`** = `performanceOrder(…)`.
- **`drill.drum.cursor?: 'bar' | 'none'`** (6.4).

**`rhythm` ותיבות `notes`:**
- תא `rhythm` הופך ב־`finish` ל־ExpNote לכל סלאש עם גבעול. **`ExpNote.voice` = `'snare'` (לתצוגה), ‏`ExpNote.anyOf` = כל הערכה חוץ מ־`hhPedal`.** "הצליל שלך" = כל תוף או מצילה.
- **ארבעת אתרי ההתאמה** שמשווים `cls(h.voice) === cls(e.n.voice)` (‏drumAnalyze.ts:137, ‏158, ‏170, ‏182) מקבלים ענף: כש־`e.n.anyOf` קיים, ההתאמה היא `e.n.anyOf.includes(h.voice)`. **בלי `anyOf`, אותו קוד בדיוק** (זהב).
- **תווי `rhythm` לא נכנסים לכללי הגפיים** (`sd:*`, ‏`mean:*`, ‏191–198): ‏`limbOfN` נותן RH כברירת מחדל (סבב 3, S5), ומכת קיק הייתה נספרת ליד ימין. תווי `notes` (תופים כתובים) כן נכנסים, כמו היום.
- **`figures` לא נכנסות ל־`drill.notes`** (5.5).

**ב־`TakeMetrics.drum`:** `chart?: ChartMetrics` (5.4), ‏`readAhead?: boolean`, ‏`styleFit`, ‏`route` (shadow), ‏`chartNotes?: ChartNote[]` (7.9). הצ׳ארט שנוגן משוחזר מ־`spec.vary` של הנגינה, שנשמר כמו בכל פריט עם טבלת הגרלה (`withDraw` מקפיא אותו לנגינה, Drills.tsx:1632–1652) [code; R3]. **[לבדוק ב־B6: שה־trace וההיסטוריה שומרים את `spec.vary`.]**

### 5.4 ‏`compileChart(spec, chart, opts): Drill`, השמירות, והמטריקות שנשמרות
**`opts.passedStyles: DrumChartStyle[]`** קלט מפורש. ברירת מחדל למבחנים ולזהב: `['rock', 'pop', 'funk', 'shuffle', 'swing']`.

**משתמש ב:**
| חלק | מקור | הערה |
|---|---|---|
| `FormPlan` לפי האותיות בסדר הנגינה: סגנון הלהקה, ‏`tacet` בהפסקות, אקורדים. **בלי `groove` ובלי `fillBefore`** | `roadmap.ts` `applyForm` | אחרת `applyForm` יוצר `drill.drums` (‏106–113) |
| משקלים וטמפו | `timeline.ts` `withBarPlan` | |
| ספירה וקליק | `timeline.ts:334` `clickPlan` | |
| `DH` → ‏`ExpNote` | `drums.ts` `finish`, רק לתאי `notes`/`rhythm` | ‏`finish` מוסיף רק `goal: { evenness, hands, drum }` [R2] |
| קומפינג, דמויות בלהקה | `band.ts`; ‏`drillBandHits` + `band.figures` (רמות 3–8) | 5.6 |
| תצוגה | `show: 'staff'` | אחרת `Drills.tsx:300` לוקח lanes |

**מדדים ש־`compileChart` לעולם לא קובע, והמחליף:**
| מדד | המחליף |
|---|---|
| `goal.swing` | `time:swing` (7.3) |
| `goal.pocket` | **לא נשפט**; הכיס מדווח (7.3) |
| `goal.swell` | `dyn:hairpin` (7.5) |
| `goal.song` (כולל `arc`) | `dyn:zone` (7.5) |
| `goal.landing` | `landing:chart` (7.6) |
| `goal.modulation`, ‏`goal.prog.tempoRatio` | `time:tempo` (7.3), לשינויי טמפו עם קליק בלבד |
| `goal.prog.form` | מדולג ב־`withProg` (למטה) |
| `goal.accentGap` | פער E3 מ־`kit?.vel?.[voice]` (7.1) |

**השמירות, כולן תחת `drill.drum.written`:**
| מקום | ב־d-chart |
|---|---|
| `exp` | רק תווי `notes`/`rhythm` |
| `hit` / `wrong` (‏487–488) | רק כש־`exp` לא ריק, ועל התווים האלה |
| התאמה וכלי שגוי (130–146, ‏150–167) | רק מכות בתוך תאי `notes`/`rhythm`; ‏`anyOf` לפי 5.3 |
| `sd:*`, ‏`mean:*` (191–198) | רק תווי `notes` |
| `drumWindow` (‏58–64) | לתאי `notes`/`rhythm` כמו היום. ראיות: שיבוץ לתא הקרוב (7.1) |
| `prog.form` ב־`withProg` (‏progAnalyze.ts:186) | `if (drill.form && !drill.drum?.written)` [R2: בטוח] |
| `drumWhy` (‏608), ‏DF | מקרה לכל כלל חדש (11.1) |
| **`TakeMetrics.accuracy`** (‏569) | **= שיעור יחידות הציון שעברו** (`ChartMetrics.passed / graded`), במקום `hitRate` (סבב 3, X1) |
| **`TakeMetrics.nps`** | לא נקרא ב־d-chart (ראו `drillDifficulty`) |

**`ChartMetrics`** (ב־`TakeMetrics.drum.chart`):
```ts
interface ChartMetrics {
  units: { figures: [number, number]; setups: [number, number]; fills: [number, number];
           landings: [number, number]; rests: [number, number]; notes: [number, number] };   // [passed, graded]
  passed: number; graded: number;     // sums over the measured unit kinds
}
```
"יחידה" = דמות ens אחת, הכנה, תיבת Fill, נחיתה, תיבת הפסקה, או תו מתא `notes`/`rhythm`. יחידה שלא נמדדה (7.10) לא נכנסת למכנה.

**הצרכנים, כל אחד עם ענף chart (סבב 3, X1):**
| צרכן | היום | ב־d-chart |
|---|---|---|
| `drillScore` (‏events.ts:20–24) | `accuracy × even` | ללא שינוי בקוד: ‏`accuracy` הוא כבר שיעור היחידות; ‏`goal.evenness` כבוי ב־d-chart, ולכן `even = 1` |
| `drillDifficulty` (‏events.ts:12–16) | פס הטמפו מ־`nps` | **ענף chart, כמו ענף ה־phrase:** דירוג המסלול של הרמה (`DRUM_PLACEMENT`, ‏990…1720), ועד +60 לטמפו מעל טמפו הפתיחה של הרמה |
| `drillEvents` (‏events.ts:237) | | אירוע הדירוג מקבל את שני הערכים למעלה |
| `applyTake` (‏ladder.ts:156) | `upd('acc', accuracy)` | ללא שינוי בקוד; ‏`accuracy` = שיעור היחידות |
| `reviewOf` (‏review.ts:79–91) | שבב "notes ok/total" מ־`perNote` | **ענף chart:** שבבים לפי סוג, "דמויות 5/6 · נחיתות 3/3 · הכנות 4/4". סוג בלי יחידות לא מוצג. **לעולם לא "0 / 100"** |

**מבחן זהב** מוכיח שהפלט של `buildSong`, ‏`withProg`, ‏`analyzeDrumTake`, ‏`drillDifficulty`, ‏`drillScore` ו־`reviewOf` זהה לכל משפחה קיימת.

### 5.5 יעדי ניתוח חדשים (`DrumGoal`, רשות, רק ב־d-chart)

```ts
time?: {
  zones: { from: number; to: number; style: DrumChartStyle; grid: 8 | 16 | 12 }[];   // the written grid (§7.3)
  steady: number; drift: number;
  swing?: { from: number; to: number; lo: number; hi: number }[];
  tempo?: { atBar: number; bpm: number }[];       // clicked "new tempo" changes only (§7.3, §10.1)
  styleLive: boolean;
};
figures?: { at: { playBar: number; beat: number; fig: Figure }[]; share: number };   // ens only in the share
setups?: { at: number[]; share: number };
fillZones?: { from: number; to: number }[];
rests?: { zones: [number, number][]; maxHits: number };
landings?: { playBar: number }[];
route?: { routes: Route[]; anchors: Anchor[][]; margin: number; live: boolean; measured: boolean };
dyn?: { zones: { from: number; to: number; band: 'p' | 'mf' | 'f' }[];
        hairpins: { from: number; to: number; kind: 'cresc' | 'dim' }[];
        sfz: { playBar: number; beat: number }[] };
```

### 5.6 הלהקה
- **`band.figures?: { beat; len; accent? }[]`**, ‏**רק ברמות 3–8** (D8). ‏`drillBandHits` מנגן בכל דמות את אקורד הצ׳ארט בקול הקומפינג; בדמות ens הקומפינג שותק.
- **מרמה 9** אין `band.figures`: הלהקה מלווה את הזמן לפי הסגנון, ולא "מראה" את הדמויות. **מגבלה ידועה:** בחזרה (D.S., ‏repeat) הלומד שמע את הקטע פעם אחת, כמו בעבודה אמיתית.
- **בלי `band.figures`, הפלט זהה לבייט** (זהב).

---

## 6. הרנדרר: `ChordChart` עם תאי תופים

### 6.1 מה מצויר (כש־`drill.drum.written` קיים, ‏`DrumScore` מרכיב `ChordChart` במקום `StaffLine`)
- **`ChordChart`** עם `cells = written.cells`, ‏`page`, ‏`maxRows` לפי 6.3, ‏`attrs={{ 'data-chart-written': cells.length }}`.
- **תא `drum`** (ענף חדש בתוך התא של `ChordChart`, רק כש־`c.drum` קיים):
  - `time`: הסלאשים הקיימים של `ChordChart` ("/ / / /"), מוגדלים לגובה של 9 פיקסלים;
  - `rhythm`: ראשי סלאש עם גבעולים וקורות (`beamBeats` הקיים);
  - `notes`: ‏`StaffLine` הקיים בתוך התא (span 4);
  - `figures`: מעל הסלאשים, ראשים ≥ 9 פיקסלים;
  - `repeat1`/`repeat2`/`rest`: הציור הקיים של `StaffLine` (‏`%`, הפסקה ארוכה עם מספר);
  - `fill`/`solo`: סלאשים ומילה.
- **`signs`** ו־**`letter`** מעל התא (לכל `ChordChart`). דינמיקה, שעון חול ו־sfz מתחת.
- **הפס של התיבה הנוכחית, לשוניות התוצאה לכל תיבה, הלולאה (`loop`) והעמודים** הם של `ChordChart`, ללא שינוי.
- **`span`:** שורה נארזת לפי סכום ה־span ≤ 4. בלי `span` (ברירת מחדל 1), כל שורה היא 4 תאים כמו היום, ולכן כל `ChordChart` קיים זהה (זהב DOM).
- **LTR**, עברית רק בכותרת ב־`<bdi>` (כמו היום ב־`ChordChart`).

### 6.2 תקציב (תא ≈ 72 פיקסלים ברוחב 320 [code: ChordChart.tsx:3])

**רוחב (span):**
| תא | span |
|---|---|
| ‏`time`, ‏`repeat1`, ‏`rest`, ‏`fill`, ‏`solo`; ‏`rhythm` ודמויות ברבעים | 1 |
| ‏`rhythm` ודמויות בשמיניות; ‏`repeat2` | 2 (8 ראשים × 16 ≈ 128 פיקסלים) |
| ‏`rhythm` ודמויות בשש-עשריות או בטריולות; ‏`notes` | 4 |

**גובה שורה** (פיקסלים ב־320 [calc]):
| חלק | גובה | מתי |
|---|---|---|
| R1: אות, סימנים, סגנון/טמפו, Fill/Solo | 13 (טקסט 11) | כל שורה; **26** כשבתא יש פריט שלא נכנס ברוחב התא |
| R2: דמויות (ראש 9, גבעול, ארטיקולציה) | 18 | שורה עם דמויות **או** עם תא `rhythm` (הגבעולים עולים לשם) [R2] |
| R3: הסלאשים | 26 | כל שורה, חוץ משורה עם `notes` |
| R3n: ‏`StaffLine` של תא `notes` | 68 (92 יחידות × 0.735) | במקום R3 |
| R4: דינמיקה | 8 | כל שורה |

- **R1:** ‏`chartGen` שם לכל היותר **2 פריטי R1 לתא**, ופריט ארוך מ־60 פיקסלים ב־11 פיקסלים מקבל span 2 או תת־שורה [R2].
- **כל אות פותחת שורה**, והמקום שנשאר בשורה הקודמת נספר כמבוזבז.

### 6.3 עמוד אחד
- **במסך הנגינה ב־320×720:** פנוי ≈ 500 פיקסלים [R2: כותרת ≈ 100; מד גפיים, Stop ומרווחים ≈ 120]; רצועת אותיות 22 וריפוד 10 → **≈ 468 לשורות**. סכום גובהי השורות ≤ 468.
- **ב־390×844:** לפי מדידה ב־B5.
- **אורך כתוב:** רמות 1–3 עמוד אחד (8–12 תיבות); 4–7 עמוד (10–16); 8–12 שני עמודים עם V.S. (16–28).
- **מבחן (י):** כל צ׳ארט (12 × 3 × 20 הגרלות) נכנס בעמודים שלו, בגובה וברוחב.

### 6.4 הסמן, שמירת המקום והחלפת עמוד (סבב 3, S8)

| רמות | `cursor` | מה רואים | הניווט |
|---|---|---|---|
| 1–6 | `bar` | פס `ChordChart` על התיבה הכתובה הנוכחית, **כולל קפיצות** | **לא נמדד** (הסמן מראה את הדרך; 7.9) |
| 7–12 | `none` | נקודת פעמה ומונה פעמות. **לא פס, לא הבזק אות** | נמדד ב־shadow (8.5) |

- **הסיבה:** סמן שעוקב אחרי קפיצות (או מבזיק באות שהלהקה מגיעה אליה) מראה את המסלול. ברמות שבהן הוא דולק, נתוני המסלול היו מודדים מעקב אחרי סמן ומזהמים את לוג הכיול של O11.
- **ספירה, קליק ורמז "עכשיו" בכל הרמות** ([[timing-cue-always]]).
- **קריאה קדימה** (מרמה 9): מתג לכל נגינה; ההעדפה במכשיר (`chartReadAhead`), הערך ב־`TakeMetrics.drum.readAhead`. **לא משנה קרדיט** (O2).
- **החלפת עמוד** (8–12): קדימה ב־V.S.; אחורה **על ה־1 שאחרי** D.S./D.C. (O8). ‏`ChordChart` `page` מדפדף לפי המיקום **הכתוב** שמגיעים אליו בסדר הנגינה הנכון.

### 6.5 מסך הסקירה
- **2 שורות צ׳ארט ב־320×720, ‏3 ב־390×844** [R2: ‏95 + (10 + 22 + 2×45 + 40) + 20 + 385 ≈ 662 ≤ 720]. שורה עם `notes` נספרת כשתיים.
- שורת השגיאה הראשונה ואחת אחריה; ה־pager של `ChordChart`.
- **לשונית תוצאה לכל תא** (של `ChordChart`): ✓ או מספרי הכללים שנשברו. תא שנוגן כמה פעמים (`writtenMap` רבים־לאחד): הגרוע מבין המעברים, "×2" קטן, והקשה בוחרת מעבר.
- **שבבי הסקירה** לפי 5.4 (`reviewOf` ענף chart).

### 6.6 בלי שום מפת דרך אחרת
- **`RoadMapStrip`** לא מורכב: ‏`Drills.tsx:2862` → ‏`drill.form && !drill.drum?.written`.
- **`DrumRoadMap`** לא מורכב: ב־`DrumScore:131`, במצב chart, רק **רצועת האותיות** (`ChartLetters`, ‏`data-chart-letters`): האותיות **בסדר הכתוב**, בלי בלוקים ובלי "הקטע הבא". ב־`cursor: 'bar'` האות הנוכחית מוארת; ב־`none` אף אות לא מוארת.
- **`drill.chart` (הפרוש)** לא מצויר: תופים לא מגיעים ל־`DrillStaff` (Drills.tsx:300) [R3]. ‏`ChordChart` של d-chart מוזן מ־`written.cells` בלבד, ולכן `data-chart-written` = מספר התאים **הכתובים**.
- **Playwright** (14.2).

---

## 7. ציון

### 7.1 ראיה: סטייה מהגרוב של הלומד, בתיבה ספציפית (D6)

**שיבוץ לרשת (סבב 3, X3, ‏S3, ‏S4):** כל מכה משובצת **לתא הקרוב ברשת הכתובה של האזור** (`zones[].grid`), אחרי שמורידים את הקו של 7.3 (הכיס והטמפו של הלומד). **אין רווח בין תאים:** מכה מאחרת עוברת לתא הבא רק אחרי חצי צעד רשת (62 מ״ש בשש-עשריות ב־♩120, ‏45 מ״ש בטריולות ב־♩220). זה מחליף את "חלון הראיה" של טיוטה 3, שוויתר על הרצפה של `drumWindow`.

**רפאים (סבב 3, S6):** מכת **סנר או רים** עם velocity ≤ ‏0.6 × האחוזון ה־75 של אותו כלי באזור היא תו רפאים. היחסיות שומרת על זה גם באזור p. **רק רפאים מוצאים**; כל מכה אחרת נספרת, בכל עוצמה. ‏`kit.vel` לא משמש כרצפה.

**קו הבסיס** לכל תא ברשת:
- עד 2 תיבות זמן **לפני** ועד 2 **אחרי**, באותו אזור (בלי תיבות דמות, הכנה, Fill או הפסקה).
- **רוב:** כלי שייך לבסיס בתא אם נוגן שם (בלי רפאים) **בלפחות 2 מ־4** תיבות; עם 1–2 תיבות, אחת מספיקה.
- **נפילה:** תיבות זמן קרובות → אותו סגנון באזור אחר → חתימת הסגנון (7.4). ‏`chartGen` מבטיח תיבת זמן במרחק ≤ 2 מכל תיבת דמות.

**ראיה לדמות ens קצרה בתא p:**
| # | ראיה |
|---|---|
| E1 | קראש, כשבבסיס אין קראש ב־p (ראו רכיבה על קראש) |
| E2 | **מכת יד** (סנר, רים, טום) בכלי שאין בבסיס ב־p |
| E2u | **קיק ויד יחד** ב־p, כשבבסיס אין שניהם יחד |
| E3 | velocity ≥ חציון הבסיס של הכלי ב־p + **½ (loud − soft)** מ־`kit?.vel?.[voice]`. **רק כש־`kit?.vel?.[voice]` קיים** (‏`velRange` נופל ל־`DEFAULT_VEL` 40/110 ולעולם לא null, ולכן לא משתמשים בו; ‏drumKit.ts:147–151 [R3]). בלי: ‏E3 כבוי והשורה `noVel` |
| E4 | קול הזמן חסר ב־p, כשבבסיס הוא שם |

- **קיק לבד** נחשב רק דרך E3 או E4 (O15).
- **רכיבה על קראש:** כשקול הזמן הוא הקראש, ראיה לדמות ארוכה = E3 על הקראש, קראש עם קיק במקום שאין בו קיק בבסיס, או E4.

**כלל הספציפיות לתיבת דמות (סבב 3, X2):**
- **התאים שנבדקים:** כל תאי התיבה חוץ מתא הדמות וחלון ההכנה שלה (הפעמה שלפניה). בתיבה עם שתי דמויות, חוץ משתיהן וחלונותיהן.
- **ספירה:** ‏`k` = מספר התאים האלה עם **מכת יד חדשה** (E2 או E2u).
- **הסף מהלומד עצמו:** אותה ספירה בכל אחת מתיבות הבסיס, מול שלוש האחרות; ‏`lim = max(הספירות) + 1`.
- **התיבה ספציפית** אם `k ≤ lim`. **דמות נחשבת רק אם יש לה ראיה וגם התיבה שלה ספציפית.**
- **המשמעות:** "ריסוס" (סנר על כל שמינית בתיבות הדמות) או נגינה צפופה שמכסה כמה מיקומים לא עוברים. **מכות מחוץ לדמויות נספרות נגד הנגינה.** שורת המשוב: "תיבה 12: ניגנתם מכות בכל השמיניות, ולא את הדמות על ה'וְ' של 2."
- **מבחר הספירה (מכות יד בלבד):** ‏E3 ו־E4 מחוץ לדמות לא נספרים, כי ריצוד והדגשות של הגרוב מייצרים אותם (בסימולציה, ספירה של כל הראיות העלתה את ההצלחה של הריסוס בפאנק מ־0.1% ל־0.5% לנגינה, וגם את הכישלון של הקורא).

### 7.2 דמויות

| דמות | עוברת אם | נבדק גם |
|---|---|---|
| ens ארוכה | E1 (או רכיבה על קראש) וקיק או סנר בתא, **ותיבה ספציפית** | — |
| ens קצרה | E2, ‏E2u, ‏E3 או E4, **ותיבה ספציפית** | חנק: בערכה ששולחת חנק, חנוק = עובר, פתוח = נכשל; בלי נתוני חנק → `choke` (7.9) |
| ens מודגשת | כמו למעלה, ו־E3 כשפעיל | |
| section | **רק כישלון, לא במכנה:** קראש או הפסקת זמן = שורת כישלון | הקצב שלה לא נמדד (7.9) |

**הכלל `figures`:** שיעור דמויות ה־**ens** שעברו ≥ `share`:
- **0.8** באזורי rock, ‏pop, ‏shuffle, ‏swing, ‏swing2, ‏ballad, ‏halftime, ‏onedrop, ‏bossa;
- **2/3** באזורי funk ו־samba (גרוב צפוף; 7.8).
- המספר הנדרש = `ceil(share × n)`. ‏`chartGen` שם **לפחות 6 דמויות ens** בכל צ׳ארט מרמה 3 (7.8 מחושב ב־6).
- **הערה:** טיוטה 3 כתבה 0.9 בשלבים 2–3. עם 6 דמויות זה 6 מ־6, וקורא נכון ברוק נכשל ב־9% מהנגינות [calc]. לכן share אחד לכל השלבים.

### 7.3 תחושת זמן, מזרם המכות (D12)

**קול הזמן:** הכלי עם הכי הרבה מכות באזור, מבין היי־האט (סגור ופתוח יחד), רייד, היי־האט ברגל, קראש וצ׳יינה. ‏`time:voice` נכשל רק כשאין **אף מצילה ואף היי־האט**.

**הרשת:** **הרשת הכתובה** של האזור (`zones[].grid`), לא התאמה (סבב 3, S3).

**הקו (שיבוץ לפי רציפות; סבב 3, S4):**
1. מתחילים מהקו הכתוב: `t = start + slot × step`.
2. כל מכה של קול הזמן משובצת לתא הקרוב לקו הנוכחי.
3. מתאימים `onset = a + b × writtenTime` בריבועים פחותים על המכות המשובצות.
4. חוזרים על 2–3 שלוש פעמים. כך היסט מצטבר לא "קופץ" לתא הבא: הקו זז עם הלומד.

| נמדד | איך | כלל |
|---|---|---|
| **יציבות** | SD של השאריות מהקו (בלי ה"וְ" באזורי סווינג/שאפל) | `time:steady` (⚙ 25/16/11 מ״ש לפי שלב) |
| **כיס** | `a` מול הקליק | **מדווח, לא נשפט** |
| **סחף** | הקו מותאם בנפרד לחצי הראשון ולשני של האזור; ‏`|b₂/b₁ − 1|` | `time:drift` ≤ 2% |
| **רצף** | כל תיבה עם 3 מכות לפחות (**כל הכלים חוץ מ־`hhPedal`, כולל רפאים**; סבב 3, N4) | `time:drop` |
| **סווינג** | לכל פעמה עם מכת קול זמן על הפעמה: **מכת קול הזמן האחרונה בחצי השני של הפעמה** (בין ½ ל־1 פעמה, לפני חלון הפעמה הבאה); ‏`r = (t_skip − t_beat) / (t_next − t_skip)`. החציון לאזור. **שמינית ישרה → r ≈ 1.0 → נכשל** (סבב 3, S2) | `time:swing`: ‏swing 1.4–2.6, ‏shuffle 1.6–2.6. מעל ♩220: נוכחות של מכה בחצי השני בלבד |
| **שינוי טמפו** | **רק שינוי "new tempo" עם קליק** (10.1): הקו מותאם בנפרד לשתי התיבות שלפני ולשתיים שאחרי (כמו `slopeIn`/`modErr`, ‏drumAnalyze.ts:372–384, על מכות משובצות); הטמפו שנוגן אחרי מול הכתוב | `time:tempo` ±4% |

**לא נשפט:** טעם; התאמה לשיר מעבר לחתימת הסגנון; תגובה לסולן; סאונד; הכיס.

### 7.4 חתימות הסגנון (shadow, O3)
**סגנון עובר אם 75% מהתיבות עומדות בכלל** ⚙, נשמר ב־`TakeMetrics.drum.styleFit`, מוצג רק במורה ובלוג הכיול.

| סגנון | כלל |
|---|---|
| rock / pop | סנר 2 ו־4, קיק 1, קול זמן בשמיניות, ברבעים, בשש-עשריות או קראש |
| funk | קול זמן בשש-עשריות או רפאים, סנר 2 ו־4 |
| halftime | סנר על 3 ולא על 2 ו־4 |
| shuffle | `time:swing` 1.6–2.6 |
| swing | רייד על כל פעמה ועל ה־skip, ‏`time:swing` 1.4–2.6, רגל על 2 ו־4 |
| swing2 | כמו swing, רייד ברבעים מותר |
| ballad | קול זמן ברבעים או בטריולות, עד mf |
| bossa / samba | דפוס הקיק כמו ב־`drumStyles.ts`, ב־75% מהתיבות |
| onedrop | אין קיק על 1, קיק וסנר או קרוס־סטיק על 3 |

### 7.5 דינמיקה, מזרם המכות (D12; סבב 3, X4)
- **שלוש רצועות** (`p | mf | f`): ‏pp, p → p; ‏mp, mf → mf; ‏f, ff → f.
- **המכות:** כל המכות באזור **חוץ מרפאים ומ־`hhPedal`**, בלי חלונות דמות, הכנה ו־Fill.
- **`dyn:zone`:** חציון ה־velocity באזור; אזור נמדד עם 2 תיבות ו־12 מכות לפחות. בין שני אזורים סמוכים עם רצועה שונה, יחס ≥ 1.15 בכיוון הנכון.
- **`dyn:hairpin` (סטטיסטיקה חדשה, לא ספי `goal.swell`):**
  - **מנרמלים לכל כלי:** כל velocity מחולק בחציון של אותו כלי בטווח השעון (כך שהיי־האט חלש וסנר חזק לא מבלבלים).
  - **עובר אם:** ‏Spearman בין הזמן לבין ה־velocity המנורמל **≥ 0.5** (בקרשנדו; ‏≤ −0.5 בדימינואנדו), **וגם** חציון הפעמה הראשונה והשנייה מול חציון שתי האחרונות **≥ 1.15** (≤ 1/1.15).
  - **אורך:** לפחות 2 תיבות ב־rock/pop/funk, ‏**4 תיבות** בסווינג, שאפל ובלדה (פחות מכות לפעמה).
  - **`chartGen` כותב שעון חול רק בין שתי רצועות שרחוקות אחת מהשנייה** (p ↔ f). בקרשנדו של mp → mf הקורא נכשל ב־13–54% (7.8.3), ולכן זה לא נכתב.
- **sfz:** ‏E3 בתא (כש־E3 פעיל; אחרת `noVel`).

### 7.6 Fill, ‏Solo, הפסקות ונחיתות
- **Fill (סבב 3, S7):** אחד מהשניים:
  - **לפחות 5 מכות יד חדשות** (בלי רפאים) בתיבה;
  - **פעמה שקול הזמן "נמסר לידיים":** בפעמה אחת, כל התאים שבהם הבסיס מנגן את קול הזמן ריקים ממנו, **וגם** לפחות `תאים לפעמה − 1` מכות יד חדשות באותה פעמה (3 בשש-עשריות, 2 בטריולות).
  - **פעמה שקטה לבד לא Fill.**
- **Solo N:** לפחות 2 מכות לתיבה (בלי `hhPedal`).
- **הפסקה (`rest`):** לכל היותר מכה אחת לתיבה, **בלי לספור רפאים ו־`hhPedal`** (ערכות אלקטרוניות שולחות "צ׳יק" כשהרגל זזה; סבב 3, N3).
- **נחיתה** (`landing:chart`): אחרי Fill, ‏Solo וביציאה מהפסקה: בתא של ה־1, **קראש ועמו קיק או סנר**. זו בדיקה של "נחתם", לא ראיה לקריאה (גרוב נוחת על 1 ממילא).

### 7.7 ה־verdict
- **clean:** כל הכללים הפעילים עומדים: ‏`figures`, ‏`setups`, ‏`fills`, ‏`rests`, ‏`landing:chart`, ‏`time:*`, תווי `notes`/`rhythm`, ו־`dyn:*` כשנמדד.
- **almost / not:** לפי חוק ה־25% הקיים.
- **כשהניווט ב־shadow ויש סדרת כישלונות:** עד 2 שורות ("מתיבה 17 הדמויות לא תואמות את הצ׳ארט", ושורת הכלל הראשון). **שום טענה על המסלול** כל עוד `route.live` כבוי.

### 7.8 הסימולציות: מה נמדד, ומה היעד

#### 7.8.1 המודל (`sim4.py`)
- **גרוב** (המודל של הסוקר מסבב 2 והרחבת `rich` מטיוטה 3):
  - **rock:** היי־האט בשמיניות (80), סנר 2 ו־4 (100), קיק 1 ו־3 ווריאציות לכל תיבה (p 0.10–0.35), עיטורי סנר (p 0.06, ‏70–95), השמטות היי־האט (0.03).
  - **funk:** היי־האט בשש-עשריות (70), סנר 2 ו־4 (105), ווריאציות קיק (0.2–0.5), **רפאים** (p 0.22, ‏velocity ‏N(32, 10) חתוך ל־8–70), הדגשות סנר (0.12, ‏70–100), השמטות היי־האט (0.05).
  - **swing:** רייד על כל פעמה ועל ה־skip, רגל על 2 ו־4, קומפינג אקראי בסנר ובקיק (0.13, ‏45/70/95).
- **ריצוד (סבב 3, X3):** לכל מכה, היסט גאוסי עם SD נתון; שיבוץ לתא הקרוב (7.1). המקרים: **ה־SD של השלב בטמפו העליון של הרמות שלו** (10.1: שלב 1, ‏SD 25, עד ♩120; שלב 2, ‏SD 16, עד ♩160; שלב 3, ‏SD 11, עד ♩220), ועוד **SD 20 כמקרה לחץ**.
- **אזור p:** כל ה־velocity × 0.6 (סבב 3, S6).
- **רפאים:** לפי 7.1 (‏0.6 × האחוזון ה־75).
- **הנגינה:** 6 דמויות ens (צריך 5, בפאנק 4), ‏4 הכנות (צריך 3; בפאנק נמדד גם 2 מ־4, ולכן הוחלט שבפאנק הן לא נשפטות, 9.1).
- **האסטרטגיות:**
  - `groove`: רק הגרוב;
  - `reader`: סנר vel 95 על הדמות; ‏`readerSK`: סנר וקיק (מה שהתדריך מלמד, O15); ‏`setup`: סנר על הדמות והכנה בסנר (p−2, ‏p−1 בשש-עשריות; ‏p−1 בטריולות);
  - **`spray8`:** הגרוב וסנר על **כל שמינית** (בסווינג: על כל חלק טריולה) בכל תיבת דמות;
  - **`spray16`:** סנר על כל שש-עשרית;
  - **`late`:** "להעתיק מהלהקה פעמה אחרי".

#### 7.8.2 היעדים
- **אסטרטגיה שלא קוראת** (`groove`, ‏`spray8`, ‏`spray16`, ‏`late`) עוברת `figures`: **≤ 5% מהנגינות**, בכל סגנון, טמפו ו־SD.
- **קורא נכון** (`readerSK`; ‏`setup` להכנות) נכשל ב־`figures` או ב־`setups`: **≤ 5% מהנגינות**, ב־SD של השלב.
- **ריצוד SD 20** מדווח, לא יעד: הוא מעל ספי `time:steady` של שלבים 2–3, ולכן נגינה כזו נכשלת ב־`time:steady` בכל מקרה.

#### 7.8.3 התוצאות [sim]
N = 4,000 נגינות לתא. "עובר" ו"נכשל" הם שיעורי **נגינות** (6 דמויות, 4 הכנות). עמודות 2–5: אסטרטגיה שלא קוראת עוברת `figures`. עמודה 6: הקורא (`readerSK`; בסוגריים `reader`, סנר בלבד) נכשל ב־`figures`. עמודה 7: `setup` נכשל ב־`setups`. עמודה 8: `readerSK`, שלא מנגן הכנות, עובר `setups`.

| סגנון | ♩ / SD / אזור | groove | spray8 | spray16 | late | הקורא נכשל | `setup` נכשל | בלי הכנה עובר |
|---|---|---|---|---|---|---|---|---|
| rock | 120 / 25 / mf | 0 | 0 | 0 | 0 | 1.1% (1.1%) | 1.0% | 0.2% |
| rock | 160 / 16 / mf | 0 | 0 | 0 | 0 | 0.6% (0.6%) | 0.3% | 0.2% |
| rock | 160 / 20 / mf | 0 | 0 | 0 | 0 | 1.5% (1.4%) | 1.2% | 0.2% |
| rock | 120 / 16 / **p** | 0 | 0 | 0 | 0 | 0.3% (0.4%) | 0.2% | 0.1% |
| funk | 120 / 16 / mf | 0.6% | 1.2% | 0 | 0.6% | 0.2% (1.2%) | *0.4%* | ***23.3%*** |
| funk | 160 / 16 / mf | 0.7% | 1.1% | 0 | 0.7% | 0.5% (1.6%) | *0.6%* | ***21.7%*** |
| funk | 160 / 20 / mf | 0.9% | 1.5% | 0 | 0.8% | 0.6% (2.1%) | *0.9%* | ***22.8%*** |
| funk | 120 / 16 / **p** | 0.5% | 1.4% | 0 | 0.7% | 0.2% (1.4%) | *0.5%* | ***21.4%*** |
| swing | 160 / 16 / mf | 0 | 0 | 0 | 0 | 0.3% (1.3%) | 0.8% | 0.4% |
| swing | 220 / 11 / mf | 0 | 0 | 0 | 0 | 0.4% (1.2%) | 0.8% | 0.6% |
| swing | 220 / 20 / mf | 0 | 0 | 0 | 0 | 2.2% (3.0%) | 2.5% | 0.7% |
| swing | 160 / 16 / **p** | 0 | 0 | 0 | 0 | 0.4% (1.1%) | 0.6% | 0.5% |

("0" = פחות מ־0.05%.) לפאנק: `figures` ב־4 מ־6, הכנות (בנטוי) ב־2 מ־4.

**לכל דמות בנפרד** (לא לנגינה): בפאנק, דמות "עוברת" ב־15–19% מהגרוב ומ־spray8, כי הרפאים וההדגשות של הגרוב נוחתים במקום. ברוק 3–5%, בסווינג 5–7%. הסף של 4 מ־6 הוא שמוריד את זה מתחת ל־1.5% לנגינה.

**ההכנות בפאנק לא עומדות ביעד:** ב־2 מ־4, נגינה בלי שום הכנה עוברת ב־21–23% (ההכנה "נמצאת" ב־21–23% מהחלונות, מהרפאים וההדגשות). ב־3 מ־4 זה יורד ל־≈ 4%, אבל קורא שמנגן הכנות נכשל ב־6–9% [calc]. **ההחלטה:** באזורי funk ו־samba **ההכנות לא נשפטות**: הן נמדדות ב־shadow ומוצגות במורה, ו־`chartGen` שם את 4 ההכנות הנשפטות של הצ׳ארט באזורים האחרים (9.1).

**Fill** (`python -I sim4.py 4000 max1 fillsonly`):

| סגנון | תיבת גרוב "עוברת" Fill | פעמה שקטה לבד עוברת | Fill של 2 פעמות עובר | Fill של פעמה אחת עובר |
|---|---|---|---|---|
| rock | 0 | 0 | 1.000 | 1.000 |
| funk | 1.7% | 1.7% | 1.000 | .935 |
| swing | 0 | 0.8% | 1.000 | 1.000 |

- **ספי השלבים (SD 25/16/11) ו־SD 20 בלחץ** כולם בתוך היעד, חוץ מההכנות בפאנק (shadow, למעלה).
- **`reader` (סנר בלבד) בפאנק** נכשל ב־1.2–2.1%, בתוך היעד; התדריך בכל זאת מלמד סנר וקיק (O15).

#### 7.8.4 שעון חול (`hairpin4.py`) [sim]
קרשנדו אמיתי של 40 velocity (p → f) על זמן, עם רעש גאוסי לכל מכה:

| סגנון | תיבות | SD 8: עובר | SD 10: עובר | SD 12: עובר | שטוח (SD 12): עובר |
|---|---|---|---|---|---|
| rock | 2 | 1.000 | .993 | .954 | .009 |
| funk | 2 | 1.000 | 1.000 | .987 | .001 |
| swing | 2 | .990 | **.948** | .865 | .015 |
| swing | **4** | 1.000 | .994 | .951 | .001 |
| rock | 4 | 1.000 | 1.000 | .990 | .001 |

- **היעד (≤ 5% כישלון שווא ב־SD 8–10, ≤ 5% מעבר שטוח) מתקיים** ב־rock ו־funk מ־2 תיבות, ובסווינג מ־4 (לכן 4 תיבות בסווינג).
- **קרשנדו קטן (25 velocity, בערך mp → mf)** עובר רק ב־46–100% (סווינג 2 תיבות SD 12: 0.46). לכן `chartGen` כותב שעון חול רק בין p ל־f.
- **השוואה לטיוטה 3** (ספי `goal.swell` על חציונים לפעמה): כישלון שווא של 14%, 36% ו־65% ב־SD 5, 8 ו־12 [R3].

### 7.9 "לא נמדד": שורות מהנגינה
`honestLines(drill, m)` (‏notMeasured.ts:35) מוסיף **עד 2 שורות** מ־`m.drum.chartNotes`, לפי הסדר:
1. `choke`: "אורך הדמות לא נמדד בערכה הזו";
2. `noVel`: "הדגשות לא נמדדו: הערכה לא כוילה לעוצמה" (אין `kit?.vel?.[voice]`);
3. `oneDyn`: "הדינמיקה לא נמדדה: יש רק סימן אחד";
4. `section`: "הקצב של דמויות הסקציה לא נמדד";
5. `route`: "הניווט לא נמדד ברמה הזו: הסמן הראה את הדרך" (רמות 1–6).

### 7.10 "לא מדיד": התוצאה של כל כלל (D14; סבב 3, S2)
**הכלל הכללי: כלל שלא היה לו מה למדוד = `amt 9` (כישלון), כמו `goal.swing` היום (‏drumAnalyze.ts:523).** החריגים היחידים הם השורות של 7.9, שבהן הכלל לא נבדק בכלל (לא עובר ולא נכשל).

| כלל | מתי "לא מדיד" | התוצאה |
|---|---|---|
| `time:swing` | אין אף פעמה עם מכה על הפעמה | `amt 9`. (שמינית ישרה **כן** מדידה: ‏r ≈ 1.0, נכשל) |
| `time:steady`, ‏`time:drift` | פחות מ־8 מכות של קול הזמן באזור | `amt 9` |
| `time:tempo` | פחות מ־4 מכות של קול הזמן בצד אחד של השינוי | `amt 9` |
| `time:voice`, ‏`time:drop` | — (תמיד מדידים) | |
| `dyn:zone` | אזור עם פחות מ־2 תיבות או 12 מכות (בלי רפאים) | `amt 9`. נגינה מתחת לרצפה כבר לא "מעלימה" אזור, כי אין רצפה חוץ מרפאים |
| `dyn:zone` | צ׳ארט עם רצועה אחת | **לא נבדק** (`oneDyn`) |
| `dyn:hairpin` | פחות מ־6 פעמות עם מכות בטווח | `amt 9` |
| `dyn:sfz`, ‏E3 | אין `kit?.vel?.[voice]` | **לא נבדק** (`noVel`) |
| `landing:chart` | אין מכה בתא של ה־1 | נכשל (זו נחיתה שהוחמצה) |
| `figures` | אין דמויות ens בצ׳ארט (רמות 1–2) | לא קיים ברמה |
| `route` | רמות 1–6 | **לא נבדק** (`route`) |

---

## 8. נכונות הניווט (shadow עד בדיקה, O11)

### 8.1 עוגנים חזקים בלבד
| עוגן | מה מאשר אותו |
|---|---|
| `rest` | **זוג:** לכל היותר מכה אחת בכל תיבות ההפסקה (7.6), **וגם** כניסה בתיבה שאחריה |
| `longEns` | E1 (או רכיבה על קראש), **לא על פעמה 1 ולא על ה"וְ" של 4 שלפני אות**, בתיבה ספציפית |
| `accEns` | E3 או E4 באותם תנאים, לא על בקביט |
| `fillLand` | Fill (7.6) ונחיתה |

**הבסיס של כל מסלול מחושב לפי התיבות שהמסלול הזה מנגן.**

### 8.2 קבוצה סגורה ופענוח לפי הסדר
- `routes(chart)`: הנכון וכל מסלול עם טעות אחת (עם `resync` ובלי), דרך `performanceOrder` עם הטעות מוזרקת.
- אחרי טעות והתאוששות, `routes(chart, { playBar })` מחדש: שתי טעויות בנגינה.
- מסלול שעובר את סוף הלהקה נחתך שם.

### 8.3 ההחלטה: חלון ההתפצלות, ראיה חיובית
- **חלון:** מתיבת ההחלטה עד ההתאוששות או סוף הקצר מבין השניים, אותו טווח לשניהם.
- **שם מסלול שגוי w נאמר רק אם:** (1) לפחות 2 מעוגני "w בלבד" אושרו, **וגם** (2) ‏`S_w > S_c + margin` (⚙ 2) על עוגני "בלבד" בחלון.
- **החמצה לבד לא מאשימה במסלול.** "אבוד": כל המסלולים מתחת ל־40% מעוגניהם בחלון.
- **shadow:** נשמר ב־`TakeMetrics.drum.route`, מוצג במורה ובלוג הכיול, בלי השפעה על ה־verdict. **live** (אחרי O11): שורה אחת (DF).

### 8.4 חוק המחולל (רמות 7–12)
- לכל מסלול שגוי: **≥ 2 עוגנים חזקים** שונים בתוך 4 תיבות מההחלטה, ו"גרוב בלבד" לא מאשר אותם.
- **"גרוב בלבד":** גרוב `rich` עם ריצוד SD של השלב; קראש עם השמטת היי־האט והדגשת קיק על ה־1 של כל אות; פזמונים עם רכיבה על קראש; Fill כל 4–8 תיבות שנגמר באות.
- **עד 50 ניסיונות**, ואז תבנית הגיבוי של הגרסה (שמבחן (ג) מוכיח שעומדת בחוק).

### 8.5 באילו רמות הניווט נמדד
- **1–6: לא נמדד.** הסמן `bar` עוקב אחרי הקפיצות (6.4). ‏`route.measured = false` והשורה `route`.
- **7–12: נמדד ב־shadow**, בלי סמן. החוק של 8.4 חל.

---

## 9. הכנות, ומנועים קיימים

### 9.1 הכנות
- **החלון:** הפעמה שלפני הדמות (4 תאים בשש-עשריות, 2 בטריולות).
- **הכלל (joint):** לפחות מכת יד חדשה אחת בחלון, **וגם** הדמות עצמה עברה (ראיה ותיבה ספציפית; 7.1).
- **קיק לבד** בחלון לא נחשב. בקביט במקומו לא נחשב.
- **`setups.share`:** ‏0.75 (3 מ־4).
- **באזורי funk ו־samba ההכנות לא נשפטות** (shadow, מוצגות במורה): הרפאים וההדגשות של הגרוב "מכינים" ב־21–23% מהחלונות (7.8.3). ‏`chartGen` שם את 4 ההכנות הנשפטות באזורים האחרים.
- התוכן חופשי [?]. ברמה 7 ההכנה כתובה פעם אחת בהדגמה של התדריך.

### 9.2 שימוש חוזר (מנוע אחד, D13)
| צורך | מנוע קיים | שינוי |
|---|---|---|
| טיימליין | `timeline.ts` | אין |
| צורה ולהקה לפי קטע | `roadmap.ts` `applyForm` | אין (בלי `groove`/`fillBefore`) |
| **סדר נגינה** | **`performanceOrder`** (‏piece/score.ts:323) | **שדות רשות: D.S./D.C./Coda/Fine/times** (5.2) |
| **הדף, סמן, לשוניות, עמודים, לולאה** | **`ChordChart`** | **תא `drum`, ‏`signs`, ‏`letter`, ‏`span`** (6.1) |
| **סימני מפת דרך** | (b-read-11: טקסט) | **`ChartSign` משותף** (5.1; ‏b-read-11 עובר ב־O17) |
| **צ׳ארט חדש לכל נגינה** | **`vyN`, ‏`drawVary`, ‏`withDraw`** | **טבלת הגרלה ל־d-chart** (10.4) |
| תווים כתובים | `drums.ts` `bar`, ‏`finish`; ‏`StaffLine` | אין (`StaffLine` בתוך תא `notes`) |
| ניתוח | `analyzeDrumTake` | שמירות (5.4), ‏`anyOf` בארבעת אתרי ההתאמה (5.3), מדדים חדשים (7) |
| מטריקות | `drillDifficulty`, ‏`reviewOf` | ענף chart (5.4) |
| טופס ב־prog | `withProg` | דילוג |
| להקה | `drillBandHits` | `band.figures`, רמות 3–8 |
| "לא נמדד" | `honestLines` | 7.9 |
| זמן לימוד | `usePrep` | מפתח לפי הצ׳ארט (10.2) |
| ערוץ | `channelOf` → ‏`defaultChannel` | צ׳ארט חדש = `page-sight` (10.4) |
| מיקרופון | `kitLevels` (‏drumAcoustic.ts:404) | `L(…, mic: false)` בלבד |
| `buildSong` | | **לא בשימוש ב־d-chart. לא משתנה** |

### 9.3 הקשר למשפחות אחרות
- **d-form-5** → דרישה של d-chart-4. ‏**d-strokes-7** → דרישה של d-chart-4 (שעון חול). **d-song-5** → d-chart-5. ‏**d-jazz 10–11** → d-chart 12, 11.
- **d-prog-6** (מודולציה מטרית, 1540) **לא** נדרש: d-chart-10 מלמד רק שינוי טמפו עם קליק (10.1).
- **b-read-11** (בס): אותו מודל סימנים ואותו `ChordChart`.

---

## 10. הרמות, הדירוג והדרישות

**המזהים פנויים ב־`bf6bd965`:** ‏`grep -rnE "(^|[^a-z-])d-chart" src tests e2e supabase` ריק; גם `dchart`, ‏`chartRoute.ts`, ‏`chartGen.ts`, ‏`data-chart-written/letters/page/lines`, ‏`chartReadAhead`, ‏`docs/drum-chart-shots`. ‏`data-chart-new/open/template/only` קיימים (Charts.tsx, ‏ChartView) ולא בשימוש כאן.

**מזהה פריט:** ‏`d-chart:<lv>:<name>:<option>`. ‏3 גרסאות לרמה.

### 10.1 ההמלצה (O12, ‏H′)

| מזהה | name | תוכן | דרישות (דירוג) | max | **דירוג** | כיתה | טמפו |
|---|---|---|---|---|---|---|---|
| d-chart-1 | slash | סלאשי זמן, "Rock", אותיות, ‏p/f | d-read-2 (959), ‏d-form-1 (945), ‏d-fills-1 (882) | 959 | **990** | 3.2 | ♩70–110 |
| d-chart-2 | repeat | ‖: :‖ פשוט, ‏`%`, חזרת 2 תיבות, "Fill", ‏mp/mf | d-chart-1, ‏d-notation-5 (1071) | 1071 | **1090** | 4.33 | ♩70–110 |
| d-chart-3 | hits | סלאשים ריתמיים, דמויות קצר וארוך ברבעים | d-chart-2, ‏d-read-3 (1029), ‏d-fills-3 (1022) | 1090 | **1110** | 4.56 | ♩70–120 |
| d-chart-4 | endings | סיומות 1/2, הפסקות בספירה, **קרשנדו ודימינואנדו (p ↔ f), ‏pp/ff/sfz** | d-chart-3, ‏d-count-5 (1176), ‏d-form-5 (1225), **d-strokes-7 (1204)** | 1225 | **1240** | 6.0 | ♩80–140 |
| d-chart-5 | dsfine | ‏D.C./D.S. al Fine/al Coda | d-chart-4, ‏d-song-5 (1316) | 1316 | **1335** | 7.06 | ♩80–140 |
| d-chart-6 | styles | שינויי סגנון באותיות, טמפו כתוב | d-chart-5, ‏d-song-6 (1386) | 1386 | **1405** | 7.83 | ♩80–150 |
| d-chart-7 | cues | דמויות ens בשמיניות, הכנות, "Solo 2". **בלי סמן מכאן** | d-chart-6, ‏d-fills-7 (1302) | 1405 | **1415** | 7.94 | ♩80–160 |
| d-chart-8 | breaks | "Solo 4", ‏"Fill 2", ‏ens עם קשת, שני עמודים | d-chart-7, ‏d-fills-9 (1380) | 1415 | **1430** | 8.1 | ♩90–160 |
| d-chart-9 | unseen | צ׳ארט ממבט ראשון, כל הסימנים. **הלהקה לא מכפילה דמויות מכאן** | d-chart-8, ‏d-read-11 (1390) | 1430 | **1460** | 8.4 | ♩90–160 |
| d-chart-10 | pro | **שינויי משקל, ושינויי טמפו "new tempo" עם תיבת קליק בטמפו החדש, בלי יחס מטרי**; הפסקה של 8+; ‏D.S. al Coda עם סיומות | d-chart-9, ‏d-count-4 (1106) | 1460 | **1500** | 8.9 | ♩90–180 |
| d-chart-11 | swingcues | סווינג, הכנות בטריולות, ‏AABA | d-chart-10, ‏d-jazz-11 (1687) | 1687 | **1700** | 11.1 | ♩120–220 |
| d-chart-12 | section | סקציה בתוך הזמן מול ens עם הכנה | d-chart-11, ‏d-jazz-10 (1617) | 1700 | **1720** | 11.3 | ♩120–220 |

**הערות:**
- כל דירוג גבוה ב־10 לפחות מהדרישה הגבוהה (מבחן (יא)), ומתחת ל־`PATH_CAP` 1900.
- **שעון החול עבר מ־3 ל־4** (סבב 3, S9): אחרי d-strokes-7 (1204), שמלמד את הטכניקה. ‏pp ב־d-chart-4 (‏1240) קודם ל־d-strokes-8 (1274, רפאים מול הדגשות), אבל pp נאסף לרצועת p (7.5), ולכן לא נשפט כרמה נפרדת.
- **d-chart-10 בלי מודולציה מטרית** (סבב 3, S11): ♩ × 1.5 על 4/4 → 3/4 הוא נושא של d-prog-6 (1540). ב־d-chart-10 השינוי מוכרז בתיבת קליק בטמפו החדש.
- **d-form-5** דרישה של d-chart-4; ‏d-chart-2 מלמד רק חזרה פשוטה.
- **d-trade-1** לא דרישה (Solo break נלמד ב־d-fills-9).
- **השפעה על לומדים:** ‏`GAP_STEPS = 140` (‏path.ts:492) פותח את d-chart 1–4 יחד למי שחזיתו מעבר ל־≈ 1130–1380. אין לומדים פעילים.

**הדרישות בקוד:**
```ts
// src/engine/pathPrereq.ts LADDER_WAITS (read by path.ts:491 LADDER_AFTER)
'tech:d-chart-1': ['tech:d-read-2', 'tech:d-form-1', 'tech:d-fills-1'],
'tech:d-chart-2': ['tech:d-notation-5'],
'tech:d-chart-3': ['tech:d-read-3', 'tech:d-fills-3'],
'tech:d-chart-4': ['tech:d-count-5', 'tech:d-form-5', 'tech:d-strokes-7'],
'tech:d-chart-5': ['tech:d-song-5'],
'tech:d-chart-6': ['tech:d-song-6'],
'tech:d-chart-7': ['tech:d-fills-7'],
'tech:d-chart-8': ['tech:d-fills-9'],
'tech:d-chart-9': ['tech:d-read-11'],
'tech:d-chart-10': ['tech:d-count-4'],
'tech:d-chart-11': ['tech:d-jazz-11'],
'tech:d-chart-12': ['tech:d-jazz-10'],
```
- **בתוך המשפחה:** `ladderOrder` לפי קושי (‏path.ts:872) ו־`chainOf` (‏offer/gate.ts:62, ‏200) עם `tierOf` (‏drums.ts:110). **אין קשת בעלים** (`ownerEdges.ts` בלי תופים).

### 10.2 זמן עיון (`prep`, ‏O6)
- **עד 90 שניות** ברמות 1–4; **120** ב־5–8; **180** ב־9–12. הקשה או המכה הראשונה מתחילות את הספירה (`useAnyNote`, ‏DrillTake.tsx:1023; ‏`prep.skip()`, ‏994, ‏1026).
- **`usePrep` (‏887–900):** היום `prepped` מתמפתח לפי `itemId`. **במצב chart:** ‏`${itemId}:${spec.vary}`. ‏DrillTake ממופתח `${itemId}:${take}` (Drills.tsx:2909) ולכן מאותחל בכל נגינה [R3]. צ׳ארט שכבר נלמד (חזרה אחרי void, לולאה) לא מקבל לימוד שוב.
- **לא נספר כדקות תרגול** (`activeMs` = אורך הנגינות, types.ts:1215). ‏**DA:** גודל בלוק = נגינות × (אורך + לימוד ממוצע); ב־L9–12 ≈ 3–4 נגינות ל־10 דקות [calc]. **[לבדוק ב־B6: איפה DA מעריך זמן לנגינה.]**

### 10.3 כללי המחולל (`chartGen.ts`)
- **קלט מפורש:** הפריט, ‏`spec.vary`, ‏`passedStyles`.
- **תבניות צורה:** פופ verse/chorus (`POP_CHARTS`), בלוז 12, ‏AABA, פתיחה, וואמפ, סיום.
- **סימנים:** עד שתי קפיצות עד רמה 9. החוק של 8.4 מרמה 7.
- **דמויות** מבנק התאים של d-read ו־d-synco: רבעים ב־3–6, שמיניות מ־7, קשת מ־8, טריולות מ־11. לכל היותר 2 לתיבה ו־3 תיבות ברצף; תיבת זמן במרחק ≤ 2. **≥ 6 דמויות ens** מרמה 3.
- **מיקום:** דמויות קצרות לא על בקביט ולא על מיקום הקיק הנפוץ; עוגנים לא על 1 ולא על ה"וְ" של 4 לפני אות.
- **שעון חול:** רק p ↔ f, לפחות 2 תיבות (4 בסווינג/שאפל/בלדה).
- **R1:** לכל היותר 2 פריטים לתא.
- **הכנות נשפטות** (מרמה 7): 4 בכל צ׳ארט, רק באזורים שאינם funk/samba.
- **קושי שווה לגרסה:** קבועים לכל (רמה, גרסה): התקציב, קבוצת הסימנים, מספר הדמויות וההכנות, החלוקה ותבנית הצורה. משתנים: המיקומים, הסגנון, האקורדים.

### 10.4 צ׳ארט חדש לכל נגינה: טבלת ההגרלה הקיימת (סבב 3, S1, ‏S10)
- **`hasDrawTable`** (‏switchLines.ts:269) מקבל `case` לסוגי d-chart, ו־**`drawTable(spec)`** (generate.ts) מחזיר **64 רשומות** בלי `side`. ‏`drawVaryFor` (‏switchLines.ts:361) בוחר את הרשומה `vyN mod 64` מתוך פרמוטציה שנזרעת מ־`itemId`. **`spec.vary` = מספר הרשומה = ה־seed של `chartGen`.** אין `chartTake`, ואין שדה חדש ב־`ItemState`.
- **`withDraw`** (‏Drills.tsx:1638–1652) מקפיא את ההגרלה לכל `${itemId}|${take}`, ולכן התוצאה, "למה?", השמעה חוזרת והאבחון מציגים את הצ׳ארט שנוגן.
- **`vyN` מתקדם** ב־`applyTake` כש־`vary: hasDrawTable(spec)` (‏ladder.ts:159; ‏Drills.tsx:2233), כלומר אחרי כל נגינה שנספרה.

**מה כל פעולה עושה, לפי הקוד האמיתי:**
| אתר | פעולה | `applyTake`? | הצ׳ארט | ערוץ |
|---|---|---|---|---|
| נגינה ראשונה של הפריט (`queue[i]` דרך `withDraw`, ‏Drills.tsx:1654) | | | רשומה `vyN` | `page-sight` |
| נגינה שבוטלה (void, ‏Drills.tsx:2229) → `setAgain(true); setTake(+1)` | שוב | **לא** | **אותו צ׳ארט** (`vyN` לא זז) | `page-known` |
| "שוב" ידני אחרי נגינה, או hands-free אחרי החטאה ראשונה (≈ 2264) | שוב | כן | **צ׳ארט חדש** | `page-sight` |
| hands-free אחרי החטאה שנייה, לאט יותר (≈ 2266) | שוב, ‏−10% | כן | צ׳ארט חדש | `page-sight` |
| hands-free אחרי נקי, מהר יותר (≈ 2258) | שוב, טמפו חדש | כן | צ׳ארט חדש | `page-sight` |
| נקי / החטאה שלישית → `go(i + 1)` | **פריט אחר** | כן | — | — |
| "לחזור על הקטע −15%" (Loop) | אותו drill קפוא | | **אותו צ׳ארט**, התיבות שנבחרו | `page-known` |
| Show me / Listen first ואז נגינה | | | אותו | `page-known` (`looked`) |

- **ההחלטה (סבב 3, S1): "שוב" = צ׳ארט חדש**, כמו בכל פריט עם טבלת הגרלה (SPEC-SCALE-SWITCHING §4.2). **למה:** מנוע אחד, ומטרת הרמה היא קריאה ממבט ראשון. מי שרוצה לתרגל את אותו מקום משתמש בלולאה. ‏**O14** מעודכן.
- **הערוץ:** ‏`channelOf` (‏Drills.tsx:1971) → ‏`defaultChannel` (channel.ts:23–33) מקבל קלט חדש **`freshDraw?: boolean`**, שנקבע ב־Drills.tsx: ההגרלה של הנגינה עוד לא נוגנה ולא נצפתה. ‏d-chart הוא `page-sight` כשהוא `true`, ‏`page-known` אחרת. משפחה אחרת לא מעבירה את הקלט, ולכן לא משתנה.

---

## 11. חיבור לשאר האפליקציה

### 11.1 האתרים
| אתר | שינוי |
|---|---|
| `types.ts` | `DrumFamilyId` `'d-chart'`; ‏`DrumGoal` (5.5); ‏`ExpNote.anyOf`; ‏`drum.written/writtenMap/cursor`; ‏`TakeMetrics.drum.chart/readAhead/styleFit/route/chartNotes` |
| `drums.ts` | `fam('d-chart', …)`; ‏12 שורות `L('d-chart', n, …, mic: false)`; ‏`case 'd-chart'` → ‏`generateChart(spec)` |
| `chartCells.ts`, ‏`ChordChart.tsx` | `ChartSign`, ‏`signs`, ‏`letter`, ‏`span`, ‏`drum` (5.1, ‏6.1) |
| `piece/score.ts` `performanceOrder` | שדות רשות (5.2) |
| `switchLines.ts` `hasDrawTable`, ‏`generate.ts` `drawTable` | טבלת ההגרלה (10.4) |
| `channel.ts` `defaultChannel`, ‏`READ_FAMILIES`; ‏`Drills.tsx:1971` `channelOf` | `freshDraw`; ‏`'d-chart'` |
| `channelPlan.ts` `OWN_PRESENTATION` | `'d-chart'` |
| `levelPlacement.ts` `DRUM_PLACEMENT` | 12 רשומות |
| `pathPrereq.ts` `LADDER_WAITS` | 12 שורות (10.1) |
| `drumAnalyze.ts` | שמירות (5.4), ‏`anyOf` ב־137/158/170/182, מדדים (7), ‏`accuracy` של chart, ‏`drumWhy` לכל כלל: `figures`, ‏`setups`, ‏`fills`, ‏`rests`, ‏`landing:chart`, ‏`time:voice/steady/drift/drop/swing/tempo`, ‏`dyn:zone/hairpin/sfz`, ‏`route` |
| `events.ts` `drillDifficulty` | ענף chart (5.4) |
| `review.ts` `reviewOf` | ענף chart (5.4) |
| `ladder.ts` | אין שינוי בקוד (`accuracy` כבר של chart) |
| `progAnalyze.ts:186` | הדילוג |
| `notMeasured.ts` `honestLines` | 7.9 |
| `Drills.tsx:2862` | `!drill.drum?.written` |
| `DrumViews.tsx` | `DrumScore` מרכיב `ChordChart` ו־`ChartLetters` במצב chart |
| `DrillTake.tsx` `usePrep` | מפתח לפי `spec.vary` |
| הגדרות המכשיר | `chartReadAhead` |
| `axes.ts`, ‏`courseSections.ts` drums `reading` | `'d-chart'` (‏DA מנתב לפי המדור [R1]) |
| `events.ts` | `if (f === 'd-chart') return { skill: 'rhythm-reading', sub: 'rhythm-reading/drums', w: 0.4 }` |
| `stepGlyphs.ts` | `'d-chart': 'dchart'`, גליף Paper |
| התדריכים | מפתח לכל רמה (`'tech:d-chart-5'`, כמו drumsMore.ts:98–102). תדריך לרמות 1–8, ‏11, ‏12. התדריך של 3 ו־7: "סנר וקיק לדמות קצרה; אל תנגנו מכות נוספות בתיבת דמות" (O15, 7.1) |
| פותחי קורס ויחידה | יחידה "Reading charts" |
| `levelTest.ts` | 11.2 |
| `badgeCatalog.ts` E02 | 42 → **78** (‏36 MIDI בלבד; במיקרופון עד 42, לא מזיק כל עוד הדרגות ≤ 25) |
| R1 / R3 | `tests/courseWiring.test.ts` והתקרות (‏`6b3c53ab`) עוברים; d-chart מוסיף רק בדיקות משפחה |

### 11.2 מבחן הרמה (סבב 3, X5)
- **`D_READING` לא משתנה. `d-read-7` לא משתנה.**
- **שורה חדשה בראש `D_FORM`** (‏levelTest.ts:637–641), אותו נושא (צורת שיר):
```ts
const D_FORM: Rung[] = [
  r('d-form-2', 0, { 'd-form': 3 }),
  r('d-song-3', 0, { 'd-form': 3, 'd-song': 4 }),
  r('d-song-5', 0, { 'd-form': 3, 'd-song': 6 }),
  r('d-chart-5', 0, { 'd-form': 3, 'd-song': 6, 'd-chart': 6 }, 0, ['d-form-5', 'd-count-5']),
];
```
- **סדר:** 1335 אחרי 1316. **השורה העליונה:** החטאה בה לא מורידה מקום קיים, כי המקומות באים מהשורה הנקייה הגבוהה (`strandPlaces`, ‏774–782), וכל המפתחות הקיימים זהים לשורה של d-song-5.
  - **"כמעט" ב־d-chart-5** נותן (דרך `edge`, פחות 1) ‏`'d-chart': 5`, כלומר d-chart 1–4. זו נגינה **אמיתית** של צ׳ארט, ולכן זה מדוד.
- **`own: ['d-form-5', 'd-count-5']`** (נשמר מכל צעד נקי, ‏testPlacement.ts:197–203 [R3]). **הגרסה 0 של d-chart-5 בנויה כך שהיא מכילה סיומות 1/2 והפסקה בספירה** (10.3), ולכן שתי הרמות נמדדות בה.
- **מיקרופון:** ‏`L('d-chart', …, mic: false)` → ‏`kitLevels` מסתיר את הרמות → השורה נופלת בסינון הקיים (Drills.tsx:3292–3303) [R3]. **אין `Rung.midiOnly` ואין שינוי ב־`strandsFor`.**
- **זמן לימוד:** השורה משתמשת בגרסה 0 (`spec.vary` ללא הגרלה, כמו כל צעד במבחן, Drills.tsx:3422), ‏90 שניות לימוד ואז נגינה אחת. "שוב" מתחיל מיד ([[level-test-rules]]).
- **`tests/levelTestPaths.test.ts`** מורץ מחדש לרצועת הצורה.

---

## 12. תוכן וזכויות
- כל צ׳ארט נוצר מכללים. מספרי השיטה: סדר הוראה בלבד. מהבחינות: אורכים, טמפו וסוגי סימנים.
- צ׳ארטים מבחוץ: רק נחלת הכלל (עד 1930 כולל, מ־1.1.2026 [calc]) או של הבעלים. אין בגרסה הזו (O5).

---

## 13. סדר בנייה

| צעד | מה | נגמר כש־ |
|---|---|---|
| B0 | תשובות O1–O17. סבב נקי | — |
| B0.5 | **זהב** ב־commit הבסיס (14.1 (יב)), כולל `performanceOrder`, ‏`ChordChart`, מבחן הרמה | נשמר |
| B1 | `performanceOrder` מורחב; ‏`chartRoute.ts` (`routes`, ‏`anchorsOf`) | (א)–(ב); זהב של `performanceOrder` |
| B2 | `chartGen.ts`, ‏`compileChart`, טבלת ההגרלה | (ג), (ג2), (י), (יא); זהב |
| B3 | ניתוח (5.3–5.4, 7), ‏`drillDifficulty`/`reviewOf`, ‏`honestLines`, ‏`withProg` | (ד)–(ט4); זהב |
| B4 | `band.figures` (3–8) | (ט2) |
| B5 | `ChordChart` (תא drum, ‏signs, ‏span), ‏`DrumScore` במצב chart, ‏`ChartLetters`, הסרת מפות הדרך; מדידה ב־320/390 | (י) + Playwright; זהב DOM |
| B6 | חיבורים (11), מבחן הרמה, ערוץ, `usePrep`, ‏DA | tsc, ‏test:gate, ‏R3, ‏levelTestPaths |
| B7 | לוג כיול על הערכה של הבעלים (O3, ‏O11) | |
| B8 | סקירה עצמאית של הבנייה | |

---

## 14. תוכנית בדיקה

### 14.1 יחידה (`tests/drumCharts.test.ts`, ‏`tests/drumGolden.test.ts`)

**הנגינות הסינתטיות** (סבב 3, X3, ‏S13): גרוב `rich` של 7.8.1; **ריצוד גאוסי עם SD = סף `time:steady` של השלב** (25/16/11) **בטמפו העליון של הרמה** (10.1); רפאים ב־N(32, 10); 5% מכות חסרות; קראש על ה־1 של כל אות; Fill כל 4–8 תיבות. **seeds קבועים.**

**(א) `performanceOrder`:** ‖: :‖ עם "3x"; ‏1/2 ו־1.–3.; ‏D.C. al Fine; ‏D.S. al Coda; ‏D.S. עם סיומות; הפסקה ארוכה; ‏V.S. **בלי השדות החדשים: זהה לפלט השמור** לכל יצירה ולכל leadsheet.

**(ב) `routes`:** כל שגוי שונה מהנכון; ‏`resync`; פענוח מ־`playBar`.

**(ג) החוק של 8.4** (רמות 7–12): ≥ 2 עוגנים; "גרוב בלבד" לא מאשר; **הבנייה נגמרת** (12 × 3 × 200 הגרלות); תבנית הגיבוי עומדת בחוק; אין עוגן על 1 או על ה"וְ" של 4 לפני אות.

**(ג2) קושי שווה:** לכל (רמה, גרסה) על 64 הרשומות: תקציב, סימנים, מספרי דמויות והכנות **זהים**; שיעור הדמויות מחוץ לפעמה ±10%.

**(ד) ניווט (shadow), רמות 7–12:** נכון → אין טענה; כל שגוי → מזוהה בתוך 4 תיבות; התאוששות; שתי טעויות; "אבוד"; ‏10% דמויות חסרות → אין טענה; **כל הדמויות של האות האחרונה הוחמצו → אין טענה** (earlyCoda, ‏pastFine, ‏missedCoda); ‏`rest` בלי שקט לא נחשב; **רמות 1–6: `measured = false`**.

**(ה) אסטרטגיות שלא קוראות (סטוכסטי, N ≥ 2,000 לתא, המקרים של 7.8.3):**
- `groove`, ‏`spray8`, ‏`spray16`, ‏`late` עוברות `figures`: **≤ 5% מהנגינות**.
- `readerSK` נכשל ב־`figures`, ו־`setup` נכשל ב־`setups`: **≤ 5%** ב־SD של השלב.
- דמות על בקביט → לא נחשבת; רפאים → לא ראיה; קיק לבד בלי E3/E4 → לא ראיה; סקציה לא במכנה; בלי `kit.vel` → ‏E3 כבוי ו־`noVel`.
- **(ה2)** נפילה לחתימת הסגנון ≤ 1%.

**(ו) זמן, בלי ExpNote באזורים:**
- רוק בשש-עשריות עובר; **סווינג ♩120 ביחס 2.0 עובר; שמיניות ישרות ב־♩120 נכשלות ב־`time:swing`**; סווינג ♩240 (נוכחות) עובר.
- תיבה ריקה → `time:drop`; האצה של 4% → `time:drift`; **היסט קבוע של +70 מ״ש ב־♩120 בשמיניות (יותר מחצי שש-עשרית) → משובץ נכון, `time:steady` עובר** (סבב 3, S4).
- רכיבה על קראש → `time:voice` עובר; בלי מצילה ובלי היי־האט → נכשל.
- **שינוי "new tempo" מ־♩100 ל־♩132 עם תיבת קליק:** נגינה ב־132 → עובר; נגינה שנשארת ב־100 → `time:tempo` נכשל.
- **לא מדיד → `amt 9`** לכל כלל בטבלה של 7.10.
- אף מדד מ־`goal.swing/pocket/swell/song/landing/modulation/prog` לא מופיע.

**(ז) דמויות:** ens ארוכה בלי קראש נכשלת; רכיבה על קראש: קראש מודגש עובר, רגיל בלי קיק נכשל; חנק: חנוק עובר, פתוח נכשל, בלי נתוני חנק `choke`; סקציה: הפסקת זמן → שורה, לא במכנה; **תיבה עם הדמות וגם 4 מכות סנר נוספות → הדמות לא נחשבת** (ספציפיות).

**(ח) הכנות, Fill, הפסקות, נחיתות:** בקביט בחלון לא הכנה; הכנה נכונה ודמות שהוחמצה → שורה אחת; תיבת רוק רגילה לא Fill; **פעמה שקטה לבד לא Fill**; ‏Fill של פעמה אחת (4 שש-עשריות בטומים) → Fill; 5 מכות יד חדשות → Fill; שתי מכות בתיבת הפסקה → נכשל; **צ׳יק של `hhPedal` ורפאים בהפסקה → לא נספרים**; ‏Fill שנגמר בקראש וסנר על 1 → `landing:chart` עובר.

**(ט) דינמיקה:** רצועה אחת → `oneDyn`; ‏p ואז f → יחס ≥ 1.15; **אזור p עם רפאים ועם velocity × 0.6 → מדיד** (סבב 3, S6); **קרשנדו p → f של 2 תיבות ברוק, SD 10 → עובר; שטוח → נכשל; בסווינג 4 תיבות** (7.8.4); ‏sfz → E3.
- **(ט2)** `band.figures` רק ברמות 3–8; בלי figures → פלט זהה.
- **(ט3)** `honestLines`: עד 2 שורות, בסדר.
- **(ט4) המטריקות (סבב 3, X1):** נגינה נקייה של d-chart-1 (כולה סלאשים): ‏`accuracy` > 0, ‏`drillScore` > 0, ‏`drillDifficulty` = 990, ‏`reviewOf` בלי "0 / 100" ועם שבבים לפי סוג. אותו דבר ל־d-chart-12 (1720).

**(י) פריסה:** כל אות פותחת שורה; ‏span ≤ 4 לשורה; ‏R1 ≤ 2 פריטים לתא וטקסט ≥ 11 פיקסלים; ‏R2 בכל שורה עם `rhythm`; שורה עם `notes` מתוקצבת לפי R3n; ראש ≥ 9 פיקסלים; כל צ׳ארט נכנס (12 × 3 × 20); **`ChordChart` בלי `span`/`drum`/`signs` זהה ל־DOM השמור**.

**(יא) דירוג:** כל רמה ≥ 10 מעל הדרישות; ‏`LADDER_WAITS` תואם את 10.1.

**(יב) זהב (B0.5, ‏`tests/__golden__/drums-pre-dchart.json`):**
- **SHA-256 לכל פריט** (JSON קנוני) של: ה־`Drill`; ‏`TakeMetrics` אחרי `withProg` על 4 נגינות קבועות; ‏`drillDifficulty`, ‏`drillScore`, ‏`reviewOf`; ‏`drillBandHits` (גם בס וגיטרה). ועוד דגימה מלאה אחת לכל משפחה [R2: 729 פריטים, 5.7 MB].
- **`performanceOrder`** על כל יצירה בספרייה ועל כל leadsheet.
- **DOM** (`renderToStaticMarkup`, ‏`environment: 'node'`, ענף דסקטופ בלבד; הטלפון ב־Playwright): ‏`DrumRoadMap`, ‏`DrumScore` לפריט מכל משפחה, **`ChordChart` של b-read-11 ושל כל קורא קיים**.
- **מבחן הרמה (סבב 3, X5):** **לכל רצף verdicts אפשרי בכל רצועת תופים**, המקומות של כל משפחה קיימת זהים לשמורים. ברצועת הצורה, הרצפים שמגיעים לשורה החדשה נבדקים עם כל verdict שלה.
- `allDrumFamilies()` זהה.

**(יג)** `specsIndex`, ‏R3, ‏`levelTestPaths`, ‏`test:gate`.

### 14.2 Playwright (`e2e/drumCharts.spec.ts`)
- **מסכים:** 320×720 ו־390×844, אנגלית ועברית, ‏`hasTouch`; הזרעה כמו `e2e/drumsFeedback.spec.ts`.
- **מסך הנגינה, לכל פריט (36 × 2 × 2), הגרלה קבועה:** בלי גלילה; סכום גובהי השורות נכנס; ראש ≥ 9 פיקסלים; טקסט R1 ≥ 11.
- **אין מפת דרך ואין סדר פרוש (סבב 3, S12), במסך הנגינה (לפני ובמהלך), במסך הסקירה, ולאורך מחזור hands-free אחד:**
  - `[data-roadmap]` (כל ערך) = 0; ‏`[data-rm-section]` = 0; ‏`[data-road-section]` = 0; ‏`[data-song-chart]` = 0; ‏`figure.roadmap` = 0;
  - `[data-chart-written]` = מספר התאים **הכתובים**; ‏`[data-chart-letters]` קיים.
- **הסקירה:** 2 שורות ב־320×720, ‏3 ב־390×844; "×2"; עד 2 שורות כישלון; **שבבי chart, בלי "0 / 100"**.
- **זמן לימוד:** ‏`data-prep` לפני כל צ׳ארט חדש, לא אחרי void ולא בלולאה.
- **סמן:** פס ב־1–6, אין פס ואין הבזק אות ב־7–12; ‏`data-read-ahead` רק עם המתג.
- **עמודים (8–12):** עובר ל־2 ב־V.S., חוזר ל־1 על ה־1 שאחרי ה־D.S.
- **RTL:** ‏`dir="ltr"`, ‏`bdi`. **צילומים:** ‏`SHOTS=1` → ‏`docs/drum-chart-shots/`.

---

## 15. שאלות פתוחות לבעלים

| # | שאלה | המלצה |
|---|---|---|
| O1 | משפחה חדשה `d-chart`? | **כן** |
| O2 | סמן עם פס ב־1–6, בלי סמן מ־7; "קריאה קדימה" מ־9, בלי השפעה על הקרדיט? | **כן** |
| O3 | התאמת סגנון ב־shadow עד 30 נגינות לסגנון על הערכה שלך? | **כן** |
| O4 | הדמויות בלהקה בקול הקומפינג (רמות 3–8)? | **כן** |
| O5 | צ׳ארטים מבחוץ? | **לא בגרסה הזו** |
| O6 | זמן עיון עד 90/120/180 שניות לפני כל צ׳ארט חדש, שהקשה מקצרת? | **כן**; ב־L9–12 ≈ 3–4 נגינות ל־10 דקות |
| O7 | שורה במבחן הרמה: d-chart-5 בראש רצועת הצורה, ‏MIDI בלבד, בלי לגעת ברצועת הקריאה? | **כן** (11.2) |
| O8 | החלפת עמוד: קדימה ב־V.S., אחורה על ה־1 שאחרי ה־D.S.? | **כן** |
| O9 | (בוטלה) | — |
| O10 | MIDI בלבד? | **כן** |
| O11 | ניווט ב־shadow עד בדיקה: 30 נגינות עם טעויות מכוונות (≥ 90% זיהוי), ‏10 נגינות נכונות בלי הדמויות של האות האחרונה (0 טענות), 0 טענות שווא; **ברמות 7–12** (בלי סמן). אחר כך `not`, ‏`almost` עם התאוששות | **כן** |
| O12 | **H′** (1–7 ב־990–1415; ‏8–10 בלי סווינג ב־1430–1500; ביג־בנד 11–12 אחרי d-jazz), או **H** (8–12 כולם אחרי d-jazz 11), ‏**A** או **B** | **H′** |
| O13 | "קצר = תוף או מצילה חנוקה, ארוך = קראש" כמוסכמה שלנו? | **כן** |
| O14 | צ׳ארט חדש בכל נגינה, **כולל "שוב"** (כמו בכל פריט עם הגרלה); אותו צ׳ארט רק בלולאה ואחרי void? | **כן.** מנוע אחד, ומטרת הרמה היא קריאה ממבט ראשון |
| O15 | דמות קצרה בקיק לבד, בלי הדגשה, נחשבת? | **לא.** סנר וקיק; קיק לבד רק מודגש או עם הפסקת זמן |
| **O16** | **הלהקה לא מכפילה את הדמויות מרמה 9**, כדי שלא יעתיקו מהשמיעה ממבט ראשון? | **כן** |
| **O17** | **להעביר את b-read-11 (בס) לסימני `ChartSign`**, כך ששני הקורסים מציירים את מפת הדרך אותו דבר? זה משנה את התצוגה של רמה קיימת | **כן, אחרי שהתופים נבנים**, בצעד נפרד עם צילומים |

---

## 16. מקורות

**נקראו ואומתו [V] / [R1]:**
- Trinity College London, Rock & Pop Drums (from 2018, online April 2026): https://trinitycollege.com/resource?id=7898
- RSL Rockschool Drums 2018: https://www.newschool.ie/wp-content/uploads/2019/09/RSL_Drums_Syllabus_Guide_2018_DIGITAL_31May2019-1.pdf (גם 2012: https://cloud.rslawards.com/file/download/RockschoolDrums2012SyllabusNEW.pdf)
- Williams, *The Drummer's Guide to Big Band*, sample: https://hudsonmusic.com/wp-content/uploads/drummersguidetobigband-sample.pdf
- Wessels, *A Fresh Approach to the Drumset*, sampler: https://ae.vicfirth.com/wp-content/uploads/Fresh-Approach-to-Drumset-SAMPLER.pdf

**לא אומתו מחדש [?]:**
- Stanislavski: https://hudsonmusic.com/wp-content/uploads/BG2BBD_eBook-sample.pdf
- Fidyk: https://www.forsyths.co.uk/sheet-music/by-instrument-family/drums-percussion/drum-kit/44422-inside-the-big-band-drum-chart-9780786690657.html
- Houghton, *Ultimate Drumset Reading Anthology*: https://content.alfred.com/catpages/00-16933.pdf
- Yamaha 2019: https://hub.yamaha.com/hub.yamaha.com/music-educators/instruments/perc/jazz-figures-drum-set
- BYU: https://percussion.byu.edu/charts-interpretation
- RSL 2024: https://www.rslawards.com/new-rockschool-guitar-bass-drums-syllabuses-out-now/
- MuseScore: https://handbook.musescore.org/alternative-notation/slash-notation
- Erskine: https://www.sheetmusicplus.com/en/product/drumset-essentials-volume-2-4567192.html
- Spagnardi: https://www.ejazzlines.com/big-band-drummer-ron-spagnardi
- Riley, *The Jazz Drummer's Workshop*: https://hudsonmusic.com/wp-content/uploads/jazzdrummersworkshop-sample.pdf
- בלי מקור שנבדק: Houghton, *Studio & Big Band Drumming*; ‏Riley, *Art of Bop* / *Beyond Bop*; ‏Reed; ‏LCM; ‏ABRSM.

---

## 17. סבבי סקירה

### סבב 1 (על `98d6a34c`): לא נקי, 3/17/9. טופל בטיוטה 2 (`8a2feac0`)
דירוגים מתחת לדרישות; גרוב לבד עובר; ‏`compileChart` מול `buildSong`. הפירוט בטיוטה 2.

### סבב 2 (על `8a2feac0`): לא נקי, 3/19/10. טופל בטיוטה 3 (`be029364`), **חלקית**
| ממצא | המצב |
|---|---|
| **B1** מדדים שקוראים תווים צפויים | **חלקי בטיוטה 3** (סבב 3, N5): המטריקות (`accuracy`, ‏`nps`) נשארו (X1), וספי השעון הועתקו לנתונים אחרים (X4). **הושלם בטיוטה 4** (5.4, ‏7.5, ‏7.8.4) |
| **B2** הבסיס | **חלקי בטיוטה 3:** ריסוס (X2) וריצוד (X3) לא נבדקו. **הושלם בטיוטה 4** (7.1, ‏7.8) |
| **B3** מפת הדרך | טופל; הבדיקה הורחבה בטיוטה 4 (S12) |
| S1–S19, ‏N1–N10 | טופלו בטיוטה 3; ‏S13 (צנרת) ו־S8 (שמירות) עודכנו בטיוטה 4 לפי סבב 3 |

### סבב 3 (על `be029364`): לא נקי. 5 חוסמים, 13 תיקונים, 5 הערות קטנות. הכול טופל בטיוטה 4

| ממצא | הטיפול |
|---|---|
| **X1** מטריקות של נגינת chart | 2.4 (טבלת הצרכנים), ‏5.4 (`accuracy` = שיעור יחידות, ‏`ChartMetrics`, ענפי `drillDifficulty` ו־`reviewOf`), ‏11.1, ‏(ט4), ‏14.2 |
| **X2** ריסוס והעתקה מהלהקה | 7.1 (כלל הספציפיות), ‏7.2, ‏9.1, ‏D8 ו־5.6 (בלי הכפלה מרמה 9), ‏O16, ‏7.8 (אסטרטגיות), ‏(ה), ‏(ז) |
| **X3** ריצוד | 7.1 (שיבוץ לתא הקרוב, בלי רווח), ‏7.8 (SD של השלב בטמפו העליון, ו־SD 20), ‏10.1 (טמפו לרמה), ‏14.1 (מודל הרעש מוגדר) |
| **X4** שעון חול | 7.5 (Spearman ויחס על velocity מנורמל, אורך מינימלי, רק p ↔ f), ‏7.8.4, ‏(ט) |
| **X5** מבחן הרמה | 11.2 (d-chart-5 בראש `D_FORM`, ‏`D_READING` ו־d-read-7 לא נגעים, ‏`own`, ‏`mic: false`), ‏(יב) על תוצאות הרצועות, ‏O7 |
| S1 מנוע אחד | 5.1 (`ChartCell`, ‏`ChartSign` משותף), 5.2 (`performanceOrder`), 6 (`ChordChart`), 10.4 (טבלת ההגרלה, "שוב" = חדש), ‏9.2, ‏O14, ‏O17 |
| S2 "לא מדיד" | 7.3 (סווינג בחצי השני), ‏7.10, ‏D14, ‏(ו) |
| S3 רשת | 7.3 (הרשת הכתובה) |
| S4 היסט שמתגלגל | 7.3 (שיבוץ לפי רציפות, קו מותאם, טמפו בשני הצדדים), ‏(ו) |
| S5 `rhythm` ו־`anyOf` | 5.3 (קול, ‏`anyOf`, ארבעת האתרים, בלי כללי גפיים) |
| S6 רצפה | 7.1 (רפאים יחסיים בלבד), ‏7.5, ‏7.8 (אזור p, פיזור רפאים), ‏(ט) |
| S7 Fill בשקט | 7.6, ‏(ח), ‏7.8.3 |
| S8 סמן מול ניווט | 6.4 (בלי סמן מ־7), ‏8.5, ‏O2, ‏O11 |
| S9 שעון חול לפני d-strokes-7 | 10.1 (שעון ל־4, ‏LADDER_WAITS), ‏3.2 |
| S10 טבלת הפעולות | 10.4 (לפי הקוד: void, שוב, hands-free, `go`, לולאה) |
| S11 מודולציה מטרית | 10.1 (d-chart-10 עם קליק), ‏7.3, ‏(ו), ‏9.3 |
| S12 בדיקת דליפה | 6.6, ‏14.2 (selectors כלליים, סקירה, hands-free) |
| S13 שחזור | 7.8.1 (המודל המלא), פקודות בכותרת, ‏14.1 |
| N1 `velRange` | 7.1, ‏7.9 (`kit?.vel?.[voice]`) |
| N2 `midiOnly` | 11.2 (`mic: false` ב־`L`) |
| N3 `hhPedal` בהפסקות | 7.6 |
| N4 ‏`time:drop` | 7.3 |
| N5 שורת B1 | סבב 2 למעלה |
