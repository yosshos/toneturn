# SPEC-DRUM-CHARTS: קריאת צ׳ארט מקצועית בתופים (v5)
Doc status: canonical — draft 5, after review round 4; not for build: professional drum-chart reading in the drums course: new family d-chart (d-chart-1…d-chart-12, rated above every prerequisite, non-swing pro levels before the big-band pair); one engine: charts drawn per take on the existing vyN draw table with the style set a function of the level, repeats and jumps through an extended performanceOrder (last ending after a jump), the page drawn in the shared ChordChart with drum cells, written-cell cursor props and a ChartSign model shared with bass b-read-11; compileChart never sets the expected-note measures and replaces them with hit-stream measures (written grid, continuity slot assignment, swing from the second half of the beat, clicked tempo changes, a hairpin statistic in calibrated per-pad units), each with a defined unmeasurable outcome; chart takes stored with a chart-unit accuracy (time bars as units at levels 1-2), the level's rating as difficulty and chart chips in the review; figures need a stroke and pass only in bars whose off-figure evidence of every kind stays within the learner's own groove (one free side: a set-up or an answer), quarter levels graded per bar by exact pattern, rhythm cells graded as figures, 12 figures per chart from level 7; band always plays the figures; cursor follows jumps only at levels 1-3; the level-test step d-chart-5 in its own one-rung strand (2026-12-04)

טיוטה 5, 2026-12-04, **אחרי סבב סקירה 4** (סעיף 17). נבדק מול `redesign-v2` ב־`e2a48c5a` (`src/` לא השתנה מאז `fe06ff04`). **לא לבנייה** עד סבב סקירה נקי ([[spec-review-until-clean]]). הבקשה של הבעלים מ־2026-12-04: קריאת צ׳ארטים לתופים ברמה מקצועית.

**הערה על שורת הסטטוס:** `tests/specsIndex.test.ts` מתיר רק canonical / partly superseded / superseded / historical. לכן הסטטוס הוא canonical והמילה "draft" נמצאת בתיאור. המסמך **לא** מחייב בנייה.

**קלט:**
- **הקוד** (ב־`e2a48c5a`):
  - `src/ui/{DrumViews,DrillTake,Drills,RoadMap,ChordChart,TakeReview}.tsx`
  - `src/engine/{drumNotation,drumKit,drumAcoustic}.ts`, ‏`src/engine/piece/score.ts`
  - `src/engine/drills/{drumSong,drumJazz,drumMore,drumTop,drumTheory,drumAnalyze,drumChoke,drumProg,roadmap,timeline,progAnalyze,bandTimeline,events,review,ladder,analyze,channel,levelTest,testPlacement,notMeasured,generate,switchLines,chartCells,tendency,coach,bass,drums,types}.ts`
  - `src/engine/{levelPlacement,stageCPlacement,path,pathPrereq,progressModel,axes,courseSections,band,badgeCatalog,charts}.ts`, ‏`src/engine/offer/{gate,ownerEdges}.ts`
- **המסמכים:** SPEC-PROGRESS-MODEL v12.18 (PM), ‏SPEC-DAILY-ALLOCATION v16.6 (DA), ‏SPEC-LEVEL-TEST v2.12 (LT), ‏SPEC-SKILL-MAP v7 (SM), ‏SPEC-BADGES v13.9, ‏SPEC-DIAGNOSTIC-FEEDBACK v12.4 (DF); ‏SPEC-SCALE-SWITCHING v6.1 (טבלת ההגרלה, §4.2); ‏SPEC-COURSE-REGISTRY (**נקרא בלבד, לא שונה**); ‏SPEC-VOICE-PHONATION (תקדים ל־shadow).
- **מחקר:** מחקר רשת שנעשה למסמך, ובדיקת המקורות של הסוקר בסבב 1 (סעיף 16).
- **סימולציות** (7.8, 7.5, 11.2), בתיקייה `C:\Users\user\AppData\Local\Temp\claude\c436aed9916024df\57bda23e-51bd-4f86-ad22-8f0f9a6e9cb4\scratchpad\dc7\`. ‏`sim5.py` מייבא את `sim4.py` של טיוטה 4 (גרוב, ריצוד, רפאים, בסיס) בלי שינוי ומוסיף את כללי טיוטה 5:
  - `python -I sim5.py 2000 eighth` (רמות 7+: אסטרטגיות, ריצוד, אזור p); ‏`python -I sim5.py 2000 quarter` (רמות 3–6); ‏`python -I sim5.py 2000 rhythm` (תאי `rhythm`); ‏`python -I sim5.py 2000 base` (בסיס של 3 ו־4 תיבות);
  - `python -I setups5.py 2000` (הכנות); ‏`python -I sim4.py 4000 max1 fillsonly` (Fill, ללא שינוי);
  - `python -I hairpin5.py 3000` (שעון חול ביחידות מכוילות, על עקומות velocity של ערכה);
  - `python -I dchart_strand.py` (מבחן הרמה, על הפורט שורה־בשורה של `levelTest.ts` שכתב הסוקר, `dform.py`).

**סימון מקורות:**
- **[V]**: המקור נקרא ממש, והטענה נמצאת בו (גם הסוקר מצא אותה בסבב 1).
- **[R1]**…**[R4]**: הסוקר העצמאי קרא את המקור או את הקוד בסבב הזה, והטענה נמצאת שם.
- **[?]**: לא אומת מחדש. **לא נכנס לאפליקציה כעובדה ולא מזין קוד.**
- **[code]**: נקרא בקוד. **[calc]**: חשבון שלי. **[sim]**: נמדד בסימולציה. **[הצעה]**: הצעה שלי בלי מקור.

**הוראות הבעלים שחלות כאן:** [[no-claude-composed-music]], [[us-copyright-law]], [[exercise-fits-one-screen]], [[timing-cue-always]], [[hands-free-practice]], [[diagnostic-feedback]], [[compact-questions-feedback]], [[no-discouraging-zeros]], [[drums-tested-on-ekit]], [[only-verified-theory]], [[course-change-checklist]], [[curriculum-flow-rule]], [[path-step-symbols]], [[brief-before-task]], [[no-two-layers]] (מנוע אחד), [[sound-and-voice-direction]] (אין פריטים שאפשר לשנן), [[level-test-rules]].

**יחס למסמכים ולמשפחות אחרים:**
- **אין שינוי** במזהה קיים של משפחה, רמה או פריט, ואין שינוי בתוכן, בציון או **במיקומי מבחן הרמה** של משפחה קיימת. מבחני זהב מוכיחים את זה (14.1 (יב)).
- **מנוע אחד** ([[no-two-layers]]): המסמך מרחיב מנועים קיימים במקום לפצל:
  - הגרלת צ׳ארט לכל נגינה = טבלת ההגרלה הקיימת (`vyN`, ‏`drawVary`, ‏`withDraw`) (10.4);
  - סדר הנגינה = `performanceOrder` (‏piece/score.ts:323), מורחב ב־D.S./D.C./Coda/Fine (5.2);
  - הדף = `ChordChart` המשותף, עם תאי תופים, props של סמן לפי תא כתוב, וסימני `ChartSign` משותפים עם הבס b-read-11 (6).
- כל הרחבה של מנוע קיים היא **רשות** (שדה חדש אופציונלי), ופלט הקוראים הקיימים זהה לבייט (זהב).
- **מבחן הרמה:** רצועה חדשה עם שלב אחד. **`D_FORM` ו־`D_READING` לא נגעים בהם** (11.2).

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

## 2. המצב היום (נמדד ב־`e2a48c5a`; ‏`src/` זהה ל־`fe06ff04`)

### 2.1 הכתב
- **`DrumScore`** (‏DrumViews.tsx:108) ו־`StaffLine` (‏208–436) מציירים תווי תופים לפי **סדר הנגינה** (`drill.notes`), כולל `%` והפסקה ארוכה לכל תיבה מנוגנת [code; R1]. מתחת ל־400 פיקסלים: תיבה אחת בשורה, חלון של שתי שורות; תיבת החמשה ≈ 250 פיקסלים ב־320, קנה מידה ≈ 0.735 [R1].
- **בקוד התופים אין סלאשים ריתמיים.** אבל **ב־`ChordChart` המשותף** (`src/ui/ChordChart.tsx`) יש סלאש לכל פעמה, פס של התיבה הנוכחית, לשונית תוצאה לכל תיבה ודפדוף בעמודים (`page`) [code; R3].
- **ההנחות של `ChordChart` היום** (‏ChordChart.tsx:57–64) [R4]: התא הנוכחי = `floor(beat / meter)` (מספר התיבות שעברו); משקל אחד לכל הצ׳ארט; שורה = 4 תאים בדיוק (`curRow = cur / 4`); העמוד מתהפך לפי `curRow`, ו־`beat = -1` עוצר גם את הסמן וגם את העמודים. צ׳ארט כתוב שובר את כל הארבע (6.1).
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
| `goal.swell` | 388–400; הכלל 545–549 |
| `goal.song.arc` | ‏`medIn` (‏472–476); הכלל 541 |
| `goal.landing` | 270–274 (ExpNote של קראש **וגם** קיק); הכלל 514 |
| `goal.modulation` | `modErr` (‏372–384) |
| `goal.prog.tempoRatio` | `progAnalyze.tempoChecks` 65–90 על `m.perNote` |

**מטריקות** ש־`analyzeDrumTake` מחזיר תמיד, ושנשמרות הלאה [R3; R4]:

| מטריקה | בנגינה בלי תווים צפויים | צרכן | תוצאה בנגינה נקייה |
|---|---|---|---|
| `accuracy = hitRate = 0 / max(1, 0)` (‏188–189, ‏569) | 0 | `drillScore` (‏events.ts:20–24) | `score = 0` |
| `nps = npsOf(drill)` | `bpm / 60` | `drillDifficulty` (‏events.ts:12–16) | **≈ 760 בכל רמה** |
| `accuracy` | 0 | `applyTake` (‏ladder.ts:156) | ממוצע הדיוק של הפריט יורד |
| `perNote` ריק | | `reviewOf` (‏review.ts:76–97) → ‏`TakeReview.tsx:172, 200, 296` | **"0 / 100 notes"** בנגינה נקייה ([[no-discouraging-zeros]]) |
| `wrong`, ‏`missing` | | `missLine(m)` (‏coach.ts:521) ב־hands-free בלי שורת אבחון | "n תווים הוחמצו" |

**ועוד:** ‏`hit`/`wrong` רצים בלי תנאי (‏487–488); אין כלל `extra` (‏487–519) [R4]; ‏`drumWindow` (‏58–64) עם **רצפה של 1.6 × ה־SD של השלב** [R3]; ‏`velBand`/`inDynBand` (‏drumKit.ts:154–165) כבר עובדים **יחסית לכיול הפד, לעולם לא מוחלט** [R4].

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

- **ועוד** [R3; code: drums.ts:956–957, ‏1145]: ‏d-strokes-7 "Crescendo and decrescendo" 1204; ‏d-strokes-8 "Ghosts against accents" 1274; ‏d-prog-6 "Metric modulation" 1540.
- **הסולם:** ‏`G(grade) = 700 + 90·grade` [code: levelPlacement.ts:23]. הדירוג נקרא מ־`LEVEL_PLACEMENT` המאוחד (`placeLevel`), שבו טבלה מאוחרת גוברת (levelPlacement.ts:187–188) [R4].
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

**הסדר של הסולם:** זמן בסלאשים ומפת דרך → קצר/ארוך [?] → דמויות אנסמבל עם הכנה והפסקת זמן [R1] → מעברים, פסקי סולו, צ׳ארטים מלאים → דמויות סקציה בביג־בנד [R1]. **Houghton** ממיין לפי סוג עבודה [?], וזה תומך בקריאה מקצועית שלא תלויה בסווינג (10.1). **הכנות** (Wessels שיעור 27 [R1], ‏Williams "עיטור ההכנות" [V]) באות אחרי תפיסת הדמות, ולכן הן נלמדות מרמה 7 (9.1).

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
- **הדינמיקה ב־d-chart-4** (‏G6.0), כיתה וחצי אחרי Trinity G4: בצ׳ארט קרשנדו נשפט **על זמן**, וזה דורש את d-strokes-7 (‏1204) קודם ([[curriculum-flow-rule]]).
- **ביג־בנד לא נבחן.** רמות 11–12 לפי Williams [V/R1], ‏Wessels [R1], ‏Stanislavski [?], ‏Fidyk [?].

### 3.3 מוסכמות של כתב
- **סלאש בלי גבעול** = "נגנו זמן"; **עם גבעול** = הקצב הזה [?: MuseScore].
- **Williams** [V]: time slashes, חזרות של 1 ו־2 תיבות, אותיות, חזרות, סיומות, "Fill"/"Solo" עם מספר.
- **קצר מול ארוך** [?]: קצר = תוף או מצילה חנוקה; ארוך = קראש. **מוסכמה שהבעלים מאשר** (O13).
- **תפיסת דמות קצרה בסנר וקיק** [הצעה; ‏O15]. קיק לבד רק עם הדגשה או עם הפסקת זמן.
- **הכנה** [?]: נגמרת בפעמה שלפני הדמות, עד שתי פעמות. התוכן חופשי (9.1).
- **הפסקה ארוכה, D.S., ‏Coda, ‏V.S.:** מקובל [?; ‏R1 כהמלצה ל־V.S.]. **אחרי D.S./D.C. מנגנים את הסיומת האחרונה** [?: המוסכמה הנפוצה; R4].

---

## 4. ההחלטות של המסמך

| # | החלטה | למה |
|---|---|---|
| D1 | **משפחה חדשה `d-chart`**, רמות 1–12 | הציון הוא פרשנות (O1) |
| D2 | **מדור `reading`.** ‏skill `rhythm-reading`, ‏sub `rhythm-reading/drums` | כמו d-read [code: events.ts:78–80] |
| D3 | **MIDI בלבד** (`L(…, mic: false)`) | קראש מול תוף, חנק, velocity (O10) |
| D4 | **`compileChart` נתיב בנייה נפרד**, ולעולם לא קובע מדד שקורא תווים צפויים (5.4) | 2.3, ‏2.4 |
| D5 | **כל תיבה כתובה מצוירת פעם אחת.** אין שום רכיב שמציג את הסדר הפרוש (6.6) | זו הקריאה |
| D6 | **ראיה = סטייה מהגרוב של הלומד**, בבסיס של 3 תיבות לפחות. **דמות צריכה מכה** (לא רק השמטת היי־האט), ו**כל סוג ראיה מחוץ לדמות נספר נגדה**, עם צד חופשי אחד: הכנה **או** תשובה (7.1) | סבבים 1–4 |
| D7 | **התאמת סגנון וניווט ב־shadow** עד בדיקה על הערכה של הבעלים (O3, ‏O11) | |
| D8 | **הלהקה תמיד מנגנת את הדמויות** (מרמה 3). החלטת הרכז, 2026-12-04: דמות אנסמבל היא המכה של הלהקה, והעתקה מאוחרת כבר נכשלת (7.8) | סבב 4, S9 |
| D9 | **צ׳ארט חדש בכל נגינה**, דרך טבלת ההגרלה הקיימת (`vyN`). המזהה נשאר; **קבוצת הסגנונות היא פונקציה של הרמה** (10.3) | אין מסלול לשנן; מנוע אחד; ‏`generate(spec)` נשאר טהור |
| D10 | **כל התוכן נוצר מכללים** | [[no-claude-composed-music]], ‏[[us-copyright-law]] |
| D11 | **אין שינוי** במשפחה קיימת, כולל מיקומי מבחן הרמה. זהב (14.1 (יב)) | |
| D12 | **כל מדד של d-chart נמדד מזרם המכות**, על **הרשת הכתובה** של האזור, עם שיבוץ לפי רציפות (7.3) | סבבים 2–3 |
| D13 | **מנוע אחד:** ‏`performanceOrder`, ‏`ChordChart`, ‏`ChartSign`, טבלת ההגרלה (5, ‏6, ‏10.4) | [[no-two-layers]] |
| D14 | **לכל כלל חדש יש תוצאה "לא מדיד"**, ונקבע מראש מה היא (7.10) | סבב 3, S2 |
| D15 | **רמות הרבעים (3–6) נשפטות לפי תיבה**, דפוס מדויק על פעמות 1 ו־3 (7.2) | סבב 4, B2 |
| D16 | **דינמיקה ביחידות מכוילות לכל פד** (`kit.vel`), עם טיפול בקטיעה ב־127 (7.5) | סבב 4, S1; [[drums-tested-on-ekit]] |

---

## 5. מודל הנתונים

### 5.1 הצ׳ארט הכתוב: תאי `ChordChart` (`src/engine/drills/chartCells.ts`, הרחבה)
הצ׳ארט הוא **רשימת `ChartCell`** בסדר הכתוב, כמו בכל `ChordChart`. כל השדות החדשים רשות; תא בלי `drum`, ‏`signs`, ‏`span` ו־`beats` מצויר כמו היום.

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
  /** Beats in this bar (meter changes, d-chart-10); default = the chart's meter. */
  beats?: number;
  drum?: DrumCell;
}

export interface DrumCell {
  kind: 'time' | 'rhythm' | 'notes' | 'repeat1' | 'repeat2' | 'rest' | 'fill' | 'solo';
  figures?: Figure[];
  rhythm?: { beat: number; dur: number }[];     // stemmed slashes (§7.2, graded as figures)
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
- **היום:** `performanceOrder(bars: Pick<RawBar, 'repeatStart' | 'repeatEnd' | 'ending'>[])` מחזיר את סדר הנגינה של חזרות ו־voltas, עם שני מעברים לכל חזרה [code]. אחרי הסיומת האחרונה `pass` חוזר ל־1 (‏337–341), ודגל `done` של החזרה עוצר את הלולאה [R4]. קוראים: ‏piece/score.ts:366 ו־leadsheet.ts:236, ‏427; מפענח היצירות לא קורא segno/coda/D.S. [R4].
- **ההרחבה (שדות רשות על הקלט):** `repeatTimes?: number`, ‏`segno?`, ‏`coda?`, ‏`toCoda?`, ‏`dc?`, ‏`ds?` (עם `al`), ‏`fine?`.
  - קלט בלי השדות החדשים → **אותו פלט בדיוק** (זהב על כל היצירות בספרייה ועל leadsheet).
  - **כללי הקפיצה:** D.C./D.S. פעם אחת. **אחרי הקפיצה (`jumped = true`):** חזרות לא חוזרות, ובכל קבוצת voltas מנגנים את **הסיומת האחרונה** (`max(ending)`) ומדלגים על השאר (סבב 4, S4). ‏To Coda פעיל רק אחרי הקפיצה; ‏Fine עוצר רק אחרי הקפיצה.
- **`routes(c, from?)`** ו־**`anchorsOf`** ב־`src/engine/drills/chartRoute.ts`, ומשתמשים ב־`performanceOrder` עם "טעות אחת" מוזרקת. ‏`volta1Twice` ו־`skipVolta2` מוגדרים ביחס לכלל הסיומת האחרונה.

```ts
export interface Route {
  id: 'correct' | 'skipRepeat' | 'extraRepeat' | 'volta1Twice' | 'skipVolta2' | 'dcNotDs' | 'missedJump' | 'earlyCoda' | 'missedCoda' | 'pastFine';
  at?: number; resync: boolean; play: number[]; measured: boolean;
}
export interface Anchor { playBar: number; beat: number; kind: 'rest' | 'longEns' | 'accEns' | 'fillLand' }
```

### 5.3 מה נשמר
**ב־`DrillSpec`:** **אין שדה חדש.** הצ׳ארט של הנגינה נבחר ב־`spec.vary` הקיים (types.ts:407), דרך טבלת ההגרלה (10.4). כל הקלט של `chartGen` נגזר מ־`spec` (הפריט, ‏`vary`): **אין קלט מהלומד** (10.3, סבב 4, S2). לכן הצ׳ארט שנוגן נבנה מחדש מ־`spec.vary` בכל זמן.

**ב־`Drill`:**
- **`drill.drum.written?: WrittenChart`** (לא `chart`: ‏`drill.chart` הוא סדר האקורדים הפרוש).
- **`drill.drum.writtenMap?: number[]`** = `performanceOrder(…)`: לכל תיבה מנוגנת, התא הכתוב שלה.
- **`drill.drum.cursor?: 'all' | 'linear' | 'none'`** (6.4).

**תאי `notes` ו־`rhythm`:**
- תא **`notes`** (תופים כתובים) הופך ב־`finish` ל־ExpNote, כמו היום, ונשפט בכללי ההתאמה הקיימים.
- תא **`rhythm`** (סלאשים עם גבעול) **לא** הופך ל־ExpNote. הוא נשפט במודל הדמויות (7.2; סבב 4, B3): כל סלאש הוא דמות קצרה, וזמן רגיל לא עונה עליו.
- לכן **אתרי ההתאמה של `drumAnalyze` לא משתנים** (טיוטה 4 הוסיפה `anyOf`; בוטל). לידיעה (סבב 4, N1): רק ‏137 משווה מחלקות; ‏158 הוא חיפוש כלי שגוי, ו־170/182 בודקים זהות טום.
- **`figures` ו־`rhythm` לא נכנסים ל־`drill.notes`.**

**ב־`TakeMetrics.drum`:** `chart?: ChartMetrics` (5.4), ‏`readAhead?: boolean`, ‏`styleFit`, ‏`route` (shadow), ‏`setupShadow` (הכנות באזורי funk/samba), ‏`chartNotes?: ChartNote[]` (7.9).
- **הצ׳ארט שנוגן נשמר:** `withDraw` מקפיא את ההגרלה לנגינה (Drills.tsx:1638–1652), ו־`TakeTrace` כבר שומר `vy` לפריטים עם טבלת הגרלה (`vyOf`, ‏tendency.ts:188, ‏192) [R4]. ההיסטוריה משחזרת מזה את הצ׳ארט.

### 5.4 ‏`compileChart(spec, chart): Drill`, השמירות, והמטריקות שנשמרות
**משתמש ב:**
| חלק | מקור | הערה |
|---|---|---|
| `FormPlan` לפי האותיות בסדר הנגינה: סגנון הלהקה, ‏`tacet` בהפסקות, אקורדים. **בלי `groove` ובלי `fillBefore`** | `roadmap.ts` `applyForm` | אחרת `applyForm` יוצר `drill.drums` (‏106–113) |
| משקלים וטמפו | `timeline.ts` `withBarPlan` | |
| ספירה וקליק | `timeline.ts:334` `clickPlan` | |
| `DH` → ‏`ExpNote` | `drums.ts` `finish`, רק לתאי `notes` | |
| קומפינג, דמויות בלהקה | `band.ts`; ‏`drillBandHits` + `band.figures` (מרמה 3) | 5.6 |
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
| `goal.accentGap` | ‏E3 ביחידות מכוילות מ־`kit?.vel?.[voice]` (7.1) |

**השמירות, כולן תחת `drill.drum.written`:**
| מקום | ב־d-chart |
|---|---|
| `exp` | רק תווי `notes` |
| `hit` / `wrong` (‏487–488) | רק כש־`exp` לא ריק, ועל התווים האלה |
| התאמה וכלי שגוי (130–146, ‏150–167) | רק מכות בתוך תאי `notes` |
| `sd:*`, ‏`mean:*` (191–198) | רק תווי `notes` |
| `prog.form` ב־`withProg` (‏progAnalyze.ts:186) | `if (drill.form && !drill.drum?.written)` |
| `drumWhy` (‏608), ‏DF | מקרה לכל כלל חדש (11.1) |
| **`TakeMetrics.accuracy`** (‏569) | **= `ChartMetrics.passed / graded`** |
| **`TakeMetrics.nps`** | לא נקרא ב־d-chart |

**`ChartMetrics`** (ב־`TakeMetrics.drum.chart`):
```ts
interface ChartMetrics {
  units: { time: [number, number]; figures: [number, number]; figureBars: [number, number]; rhythm: [number, number];
           setups: [number, number]; fills: [number, number]; landings: [number, number];
           rests: [number, number]; notes: [number, number] };   // [passed, graded]
  passed: number; graded: number;
}
```
**יחידה:**
- **`time`: תיבת זמן כתובה. רק ברמות 1–2** (סבב 4, B5), שבהן הנושא הוא לשמור על הזמן דרך מפת הדרך. תיבה עוברת כש־`time:voice` ו־`time:drop` עומדים בה, והאזור שלה עומד ב־`time:steady` (7.3). כך לכל צ׳ארט של d-chart-1 יש לפחות 8 יחידות.
- `figures`: דמות ens (רמות 7+). ‏`figureBars`: תיבת דמויות (רמות 3–6, 7.2). ‏`rhythm`: תא `rhythm`. ‏`setups`, ‏`fills`, ‏`landings`, ‏`rests`: לפי 7.6, ‏9.1. ‏`notes`: תו מתא `notes`.
- יחידה שלא נמדדה (7.10) לא נכנסת למכנה. **`chartGen` מבטיח `graded ≥ 6` בכל צ׳ארט** (מבחן (ג2)), ולכן `0/0` לא קורה. אם בכל זאת `graded = 0` (נגינה שנעצרה מוקדם), `accuracy = 0` והנגינה היא void.

**הצרכנים, כל אחד עם ענף chart:**
| צרכן | היום | ב־d-chart |
|---|---|---|
| `drillScore` (‏events.ts:20–24) | `accuracy × even` | ללא שינוי בקוד; ‏`goal.evenness` כבוי, ולכן `even = 1` [R4] |
| `drillDifficulty` (‏events.ts:12–16) | פס הטמפו מ־`nps` | **ענף chart, כמו ענף ה־phrase (‏events.ts:14) [R4]:** דירוג המסלול של הרמה מ־`placeLevel` (‏`LEVEL_PLACEMENT` המאוחד; סבב 4, N5), ועד +60 לטמפו מעל טמפו הפתיחה |
| `applyTake` (‏ladder.ts:156) | `upd('acc', accuracy)` | ללא שינוי בקוד |
| `reviewOf` (‏review.ts:76–97) | `notes: { ok, total }`, ‏`share` | **ענף chart:** `Review.chart?: { kind; ok; total }[]` (שבבים לפי סוג, "זמן 8/8 תיבות · דמויות 10/12 · נחיתות 3/3"); ‏`share = passed / graded` (מזין `suggestion` 'slower'/'free' ו־`soft`); ‏`notes` לא מוחזר. **לעולם לא "0 / 100"** |
| `TakeReview.tsx:172, 200, 296` | "x מתוך y תווים" מ־`r.notes` | **מציג `r.chart` כשקיים** (שבב לכל סוג; סוג בלי יחידות לא מוצג) |
| `missLine(m)` (‏coach.ts:521) ב־hands-free | "n תווים הוחמצו" | **ב־d-chart `drumWhy` תמיד מחזיר `dLine`** לכלל הראשון שנשבר (11.1), ו־`missLine` מקבל ענף chart כגיבוי: "דמויות 8/12" |

### 5.5 יעדי ניתוח חדשים (`DrumGoal`, רשות, רק ב־d-chart)

```ts
time?: {
  zones: { from: number; to: number; style: DrumChartStyle; grid: 8 | 16 | 12 }[];   // the written grid (§7.3)
  steady: number; drift: number;
  swing?: { from: number; to: number; lo: number; hi: number; judged: boolean }[];
  tempo?: { atBar: number; bpm: number }[];       // clicked "new tempo" changes only
  styleLive: boolean;
  timeBars?: number[];                            // levels 1-2: time bars graded as units
};
figures?: { at: { playBar: number; beat: number; fig: Figure }[]; mode: 'bar' | 'figure'; share: number };
rhythm?: { cells: { playBar: number; slots: number[] }[]; share: number };
setups?: { at: number[]; share: number; shadow: number[] };
fillZones?: { from: number; to: number }[];
rests?: { zones: [number, number][]; maxHits: number };
landings?: { playBar: number }[];
route?: { routes: Route[]; anchors: Anchor[][]; margin: number; live: boolean };
dyn?: { zones: { from: number; to: number; band: 'p' | 'mf' | 'f' }[];
        hairpins: { from: number; to: number; kind: 'cresc' | 'dim' }[];
        sfz: { playBar: number; beat: number }[] };
```

### 5.6 הלהקה
- **`band.figures?: { beat; len; accent? }[]`**, **מרמה 3 ועד 12** (D8). ‏`drillBandHits` מנגן בכל דמות את אקורד הצ׳ארט בקול הקומפינג; בדמות ens הקומפינג שותק.
- **למה זה לא פותח מסלול העתקה:** העתקה **אחרי** שמיעה נכשלת: `late` עובר פחות מ־0.05% מהנגינות בכל המקרים (7.8.3). נגינה **יחד** עם הלהקה דורשת קריאה או צפייה מראש, וזו המיומנות.
- **מגבלה ידועה:** בחזרה (D.S., ‏repeat) הלומד שמע את הקטע פעם אחת, כמו בעבודה אמיתית.
- **בלי `band.figures`, הפלט זהה לבייט** (זהב).

---

## 6. הרנדרר: `ChordChart` עם תאי תופים

### 6.1 מה מצויר, ומה משתנה ב־`ChordChart`
**כש־`drill.drum.written` קיים**, ‏`DrumScore` מרכיב `ChordChart` במקום `StaffLine`, עם `cells = written.cells` ו־`attrs={{ 'data-chart-written': cells.length }}`.

**props חדשים ב־`ChordChart` (רשות; סבב 4, S3):**
| prop | מה | למה |
|---|---|---|
| `at?: number` | התא **הכתוב** של הסמן (מ־`writtenMap` ומהתיבה המנוגנת), במקום `floor(beat / meter)` | אחרי חזרה או קפיצה, מספר התיבות שעברו כבר לא התא |
| `showNow?: boolean` | האם לצייר את הפס (6.4) | ‏`cursor: 'none'` מסתיר את הפס **בלי** לעצור את העמודים |
| `pageAt?: number` | העמוד המוצג, מבחוץ (6.4) | היום העמוד נגזר מ־`curRow`, ו־`beat = -1` עוצר אותו |
| `ChartCell.beats` | פעמות לכל תא | שינויי משקל (d-chart-10); ההתקדמות בתוך תא לפי `beats` שלו |
| `ChartCell.span` | רוחב בתאי שורה | **שורות נארזות לפי סכום ה־span ≤ 4**, ו־`curRow` הוא השורה שבה נמצא התא `at` |

- **בלי ה־props והשדות החדשים, הנתיב הישן זהה לבייט** (`cur = floor(beat / meter)`, ‏4 תאים לשורה, עמוד מ־`curRow`). זהב DOM לכל קורא קיים (14.1 (יב)).
- **תא `drum`** (ענף חדש בתוך התא, רק כש־`c.drum` קיים):
  - `time`: הסלאשים הקיימים ("/ / / /"), מוגדלים לגובה של 9 פיקסלים;
  - `rhythm`: ראשי סלאש עם גבעולים וקורות (`beamBeats` הקיים);
  - `notes`: ‏`StaffLine` הקיים בתוך התא (span 4);
  - `figures`: מעל הסלאשים, ראשים ≥ 9 פיקסלים;
  - `repeat1`/`repeat2`/`rest`: הציור הקיים של `StaffLine` (‏`%`, הפסקה ארוכה עם מספר);
  - `fill`/`solo`: סלאשים ומילה.
- **`signs`** ו־**`letter`** מעל התא (לכל `ChordChart`). דינמיקה, שעון חול ו־sfz מתחת.
- **לשוניות התוצאה לכל תיבה והלולאה (`loop`)** של `ChordChart`, ללא שינוי.
- **LTR**, עברית רק בכותרת ב־`<bdi>`.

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
| R2: דמויות (ראש 9, גבעול, ארטיקולציה) | 18 | שורה עם דמויות **או** עם תא `rhythm` |
| R3: הסלאשים | 26 | כל שורה, חוץ משורה עם `notes` |
| R3n: ‏`StaffLine` של תא `notes` | 68 (92 יחידות × 0.735) | במקום R3 |
| R4: דינמיקה | 8 | כל שורה |

- **R1:** ‏`chartGen` שם לכל היותר **2 פריטי R1 לתא**, ופריט ארוך מ־60 פיקסלים ב־11 פיקסלים מקבל span 2 או תת־שורה.
- **כל אות פותחת שורה**, והמקום שנשאר בשורה הקודמת נספר כמבוזבז.

### 6.3 עמוד אחד
- **במסך הנגינה ב־320×720:** פנוי ≈ 500 פיקסלים; רצועת אותיות 22 וריפוד 10 → **≈ 468 לשורות**. סכום גובהי השורות ≤ 468.
- **ב־390×844:** לפי מדידה ב־B5.
- **אורך כתוב:** רמות 1–3 עמוד אחד (8–12 תיבות); 4–7 עמוד (10–16); 8–12 שני עמודים עם V.S. (16–28).
- **מבחן (י):** כל צ׳ארט (12 × 3 × 20 הגרלות) נכנס בעמודים שלו, בגובה וברוחב.

### 6.4 הסמן, שמירת המקום והחלפת עמוד (סבב 4, B6, ‏S5)

| רמות | `cursor` | מה רואים | הניווט |
|---|---|---|---|
| 1–3 | `all` | פס על התא הכתוב הנוכחי, **כולל חזרות וקפיצות** | **לא נמדד** (הסמן מראה את הדרך; 7.9) |
| 4–6 | `linear` | פס על התא הנוכחי **רק בנגינה רציפה**. **בכל נקודת החלטה** (סוף חזרה, תחילת voltas, ‏D.S./D.C., ‏To Coda, ‏Fine) **הפס נעלם**, וחוזר רק על ה־1 של האות הבאה שבה הלהקה נמצאת | **הלומד מוצא את הדרך בעצמו.** נמדד ב־shadow (8.5) |
| 7–12 | `none` | נקודת פעמה ומונה פעמות. **לא פס, לא הבזק אות** | נמדד ב־shadow |

- **למה 4–6 בלי עזרה בקפיצות** (סבב 4, B6): הנושא של רמות 4–6 הוא סימני מפת הדרך (סיומות, הפסקות בספירה, ‏D.S./Coda, אותיות). סמן שעוקב אחרי הקפיצות עושה את העבודה במקום הלומד. ב־`linear` הסמן מלווה את הקריאה הרציפה, אבל את ההחלטה הלומד מקבל לבד.
- **עוגנים אחרי שהפס חוזר לא נספרים** לניווט (8.3), כי הפס כבר הראה את המקום.
- **ספירה, קליק ורמז "עכשיו" בכל הרמות** ([[timing-cue-always]]).
- **קריאה קדימה** (מרמה 9): מתג לכל נגינה; ההעדפה במכשיר (`chartReadAhead`), הערך ב־`TakeMetrics.drum.readAhead`. **לא משנה קרדיט** (O2).
- **עמודים (8–12, סבב 4, S5):**
  - **`chartGen` שם כל קפיצה ואת היעד שלה באותו עמוד** (segno ו־D.S., ‏To Coda ו־Coda). ‏D.C. לא נכתב בצ׳ארט של שני עמודים (היעד שלו תמיד בעמוד 1); משתמשים ב־D.S.
  - לכן **הדף מתהפך רק קדימה, ב־V.S.**, כשהלהקה מגיעה לתיבה הראשונה של עמוד 2. ההחלפה לא מגלה שום החלטת ניווט.
  - מבחן (ג): בכל צ׳ארט של 8–12, לכל `Route` שגוי, ההחלטה וחלון ההתפצלות (8.3) נמצאים בעמוד אחד, ואין החלפת עמוד בתוכם.

### 6.5 מסך הסקירה
- **2 שורות צ׳ארט ב־320×720, ‏3 ב־390×844** [R2]. שורה עם `notes` נספרת כשתיים.
- שורת השגיאה הראשונה ואחת אחריה; ה־pager של `ChordChart` (`pageAt`).
- **לשונית תוצאה לכל תא:** ✓ או מספרי הכללים שנשברו. תא שנוגן כמה פעמים: הגרוע מבין המעברים, "×2" קטן, והקשה בוחרת מעבר.
- **שבבי הסקירה** לפי 5.4 (`Review.chart`, ‏TakeReview).

### 6.6 בלי שום מפת דרך אחרת
- **`RoadMapStrip`** לא מורכב: ‏`Drills.tsx:2862` → ‏`drill.form && !drill.drum?.written`.
- **`DrumRoadMap`** לא מורכב: ב־`DrumScore:131`, במצב chart, רק **רצועת האותיות** (`ChartLetters`, ‏`data-chart-letters`): האותיות **בסדר הכתוב**, בלי בלוקים ובלי "הקטע הבא". ב־`all` האות הנוכחית מוארת; ב־`linear` מוארת רק כשהפס מוצג; ב־`none` אף אות לא מוארת.
- **`drill.chart` (הפרוש)** לא מצויר: תופים לא מגיעים ל־`DrillStaff` (Drills.tsx:300) [R3].
- **Playwright** (14.2).

---

## 7. ציון

### 7.1 ראיה: סטייה מהגרוב של הלומד (D6)

**שיבוץ לרשת:** כל מכה משובצת **לתא הקרוב ברשת הכתובה של האזור** (`zones[].grid`), אחרי שמורידים את הקו של 7.3 (הכיס והטמפו של הלומד). **אין רווח בין תאים.**

**רפאים:** מכת **סנר או רים** עם velocity ≤ ‏0.6 × האחוזון ה־75 של אותו כלי באזור היא תו רפאים. **רק רפאים מוצאים**; כל מכה אחרת נספרת, בכל עוצמה.

**קו הבסיס** לכל תא ברשת (סבב 4, S8):
- **3 או 4 תיבות זמן מאותו אזור**, הקרובות ביותר לתיבת הדמות (בלי תיבות דמות, הכנה, Fill או הפסקה). **אין בסיס של 1–2 תיבות.**
- **רוב:** כלי שייך לבסיס בתא אם נוגן שם (בלי רפאים) בלפחות 2 מ־4 (או 2 מ־3) תיבות.
- **`chartGen` מבטיח** 3 תיבות זמן לפחות באותו אזור לכל תיבת דמות (מבחן (ג2)). אם בכל זאת יש פחות (נגינה שנעצרה), **הדמות לא נשפטת** (לא במכנה) ונכתבת ב־shadow.

**סוגי ראיה בתא p** (מול הבסיס של אותו תא):
| # | ראיה |
|---|---|
| E1 | קראש, כשבבסיס אין קראש ב־p |
| E2 | **מכת יד** (סנר, רים, טום) בכלי שאין בבסיס ב־p |
| E2u | **קיק ויד יחד** ב־p, כשבבסיס אין שניהם יחד |
| E3 | **מכת יד או קיק** (לא מצילות ולא היי־האט; סבב 4, B1), שגבוהה מחציון הבסיס של אותו כלי ב־p ב־**0.5 לפחות ביחידות מכוילות** (`(vel − soft)/(loud − soft)` מ־`kit?.vel?.[voice]`). **בלי `kit?.vel?.[voice]`: ‏E3 כבוי והשורה `noVel`** (‏`velRange` נופל ל־`DEFAULT_VEL` ולכן לא משמש) |
| E4 | קול הזמן חסר ב־p, כשבבסיס הוא שם |
| E4k | ‏E4 **ועמו מכת קיק** ב־p |

**מה עונה על דמות (`STROKE`):** ‏E1, ‏E2, ‏E2u, ‏E3 או E4k. **E4 לבד (רק להשמיט את ההיי־האט) לא עונה על דמות** (סבב 4, B1): ‏Williams מתאר הפסקת זמן **עם** מכה, ו־O15 מלמד סנר וקיק.

**כלל הספציפיות לתיבת דמות (רמות 7+; סבב 4, B1, ‏S6):**
- **הספירה:** `k` = מספר התאים בתיבה **מחוץ לדמות ולצד החופשי שלה** שיש בהם **ראיה מכל סוג** (E1, ‏E2, ‏E2u, ‏E3, ‏E4). השמטת זמן, הדגשות וקראשים מחוץ לדמות נספרים נגד הנגינה.
- **צד חופשי אחד לכל דמות:** **הכנה** (עד 2 פעמות לפני הדמות) **או** **תשובה** (עד פעמה אחת אחרי). הכלל נבדק פעמיים, פעם עם כל צד, ועובר אם אחד מהם עובר. כך הכנה של 2 פעמות או Fill קצר אחרי הדמות לא מכשילים קורא (7.8.3). **שניהם יחד בתיבה אחת כן נספרים.**
- **הסף מהלומד עצמו:** אותה ספירה, על אותם תאים, בכל אחת מתיבות הבסיס מול האחרות; ‏`lim = max(הספירות) + 1`.
- **דמות נחשבת רק אם יש לה `STROKE` וגם הספירה ≤ `lim`.**
- **שורת המשוב:** "תיבה 12: ניגנתם מכות לפני הדמות וגם אחריה. הכנה או תשובה, לא שתיהן." / "תיבה 12: עצרתם את ההיי־האט כל התיבה, ולא את הדמות על ה'וְ' של 2." התדריך של רמות 3 ו־7 אומר את זה מראש.

### 7.2 דמויות, תאי `rhythm`, ומספרן

**רמות 3–6: רבעים, לפי תיבה (D15; סבב 4, B2):**
- **מיקומים חוקיים:** פעמה 1 ופעמה 3 בלבד (קצרה: סנר וקיק; ארוכה: קראש וקיק). בתיבה יש דמות על 1, על 3, או על שתיהן (בהסתברות שווה).
- **התיבה עוברת** כש: (1) בכל פעמה כתובה יש `STROKE`; (2) **בפעמה החוקית שלא כתובה אין מכת יד או קראש חדשה** (E1, ‏E2, ‏E2u), **בלי סף**; (3) הספירה (כל סוגי הראיה) בשאר התאים, חוץ מפעמה אחת לפני כל דמות, ≤ `lim`.
- **הניחוש לא עובר:** מי שמנגן תמיד את שתי הפעמות, תמיד את הראשונה, או דפוס אקראי, עובר תיבה ב־⅓ מהמקרים, ו־≤ 2.4% מהנגינות (7.8.3).
- **הכנה ברמות 3–6 היא של פעמה אחת לכל היותר.** הכנה של 2 פעמות לדמות על 3 מנגנת על פעמה 1, ושם היא לא נבדלת מניחוש (36–49% מהתיבות נכשלות, 7.8.3). הכנות של 2 פעמות נלמדות מרמה 7 (3.1). התדריך של רמה 3 אומר "תפסו את הדמות, עם הכנה של פעמה לכל היותר", ושורת המשוב בתיבה כזו: "תיבה 6: ניגנתם גם על 1, והדמות רק על 3. הכנה של פעמה אחת."
- **רק באזורי rock, ‏pop ו־shuffle.**
- **מספר:** **6 תיבות דמות** בכל צ׳ארט מרמה 3; עוברים **5 מ־6**.

**רמות 7–12: שמיניות ומעלה, לפי דמות:**
- **מיקומים:** כל שמינית חוץ מהבקביט (2 ו־4) ברוק/פופ/פאנק; בסווינג כל חלק טריולה חוץ מ־2 ו־4. **בקביט וקיק נפוץ מותרים** לדמות ארוכה (קראש) או מודגשת (E3).
- **מספר:** **12 דמויות ens** בכל צ׳ארט (סבב 4, S7). עוברים **10 מ־12** (0.8); באזורי funk ו־samba **9 מ־12** (0.75).

| דמות | עוברת אם | נבדק גם |
|---|---|---|
| ens ארוכה | E1 (או רכיבה על קראש: E3 על הקראש) וקיק או סנר בתא, **וספציפיות** | — |
| ens קצרה | `STROKE`, **וספציפיות** | חנק: בערכה ששולחת חנק, חנוק = עובר, פתוח = נכשל; בלי נתוני חנק → `choke` (7.9) |
| ens מודגשת | כמו למעלה, ו־E3 כשפעיל | |
| section | **רק כישלון, לא במכנה:** קראש או הפסקת זמן = שורת כישלון | הקצב שלה לא נמדד (7.9) |

**תאי `rhythm` (סלאשים עם גבעול; סבב 4, B3):**
- **כל סלאש** צריך מכת יד או קיק מול הבסיס (E2, ‏E2u או E3). **קול הזמן לא עונה על סלאש**, והשמטת קול הזמן לא נחשבת.
- **שאר התאים בתא:** ספירת E1/E2/E2u/E3 ≤ `lim` (המקסימום של הלומד + 1).
- **התא עובר** כששני התנאים עומדים. מותר לעצור את הזמן או להמשיך אותו.
- **רק באזורי rock, ‏pop ו־shuffle** (בפאנק, הרפאים וההדגשות של הגרוב מכשילים קורא ב־11–13% מהתאים, 7.8.3).
- **מספר:** **4 תאי `rhythm`** בכל צ׳ארט מרמה 3; עוברים **3 מ־4**.

### 7.3 תחושת זמן, מזרם המכות (D12)

**קול הזמן:** הכלי עם הכי הרבה מכות באזור, מבין היי־האט (סגור ופתוח יחד), רייד, היי־האט ברגל, קראש וצ׳יינה. ‏`time:voice` נכשל רק כשאין **אף מצילה ואף היי־האט**.

**הרשת:** **הרשת הכתובה** של האזור (`zones[].grid`).

**הקו (שיבוץ לפי רציפות):**
1. מתחילים מהקו הכתוב: `t = start + slot × step`.
2. כל מכה של קול הזמן משובצת לתא הקרוב לקו הנוכחי.
3. מתאימים `onset = a + b × writtenTime` בריבועים פחותים על המכות המשובצות.
4. חוזרים על 2–3 שלוש פעמים. כך היסט מצטבר לא "קופץ" לתא הבא: הקו זז עם הלומד.

| נמדד | איך | כלל |
|---|---|---|
| **יציבות** | SD של השאריות מהקו (בלי ה"וְ" באזורי סווינג/שאפל) | `time:steady` (⚙ 25/16/11 מ״ש לפי שלב) |
| **כיס** | `a` מול הקליק | **מדווח, לא נשפט** |
| **סחף** | הקו מותאם בנפרד לחצי הראשון ולשני של האזור; ‏`|b₂/b₁ − 1|` | `time:drift` ≤ 2% |
| **רצף** | כל תיבה עם 3 מכות לפחות (**כל הכלים חוץ מ־`hhPedal`, כולל רפאים**). **לא נבדק בתיבות הפסקה, Solo ו־Fill** (סבב 4, S11) | `time:drop` |
| **סווינג** | לכל פעמה עם מכת קול זמן על הפעמה: **מכת קול הזמן האחרונה בחצי השני של הפעמה**; ‏`r = (t_skip − t_beat) / (t_next − t_skip)`. החציון לאזור. **שמינית ישרה → r ≈ 1.0 → נכשל** | `time:swing`: ‏swing 1.4–2.6, ‏shuffle 1.6–2.6. מעל ♩220: נוכחות של מכה בחצי השני בלבד |
| **שינוי טמפו** | **רק שינוי "new tempo" עם קליק** (10.1): הקו מותאם בנפרד לשתי התיבות שלפני ולשתיים שאחרי | `time:tempo` ±4% |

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

### 7.5 דינמיקה ביחידות מכוילות (D16; סבב 4, S1)
- **היחידות:** כל מכה עוברת ל־`x = (vel − soft) / (loud − soft)` מ־`kit?.vel?.[voice]` (הכיול של הפד, `calibrateVel`), כמו `inDynBand` היום (‏drumKit.ts:161). **אין יחס velocity מוחלט.**
- **בלי `kit?.vel?.[voice]`** לכלי: הכלי לא נכנס לדינמיקה. אם לא נשאר אף כלי, ‏`dyn:*` לא נבדקים והשורה `noVel`.
- **קטיעה:** מכה ב־127 היא קטועה. **טווח עם יותר מ־30% מכות קטועות = לא נמדד** (שורה `clip`, 7.9): הפד מכויל רגיש מדי, ושום קרשנדו לא נראה בו.
- **שלוש רצועות** (`p | mf | f`): ‏pp, p → p; ‏mp, mf → mf; ‏f, ff → f.
- **המכות:** כל המכות באזור **חוץ מרפאים ומ־`hhPedal`**, בלי חלונות דמות, הכנה ו־Fill.
- **`dyn:zone`:** **לכל כלי בנפרד** (סבב 4, S1): חציון `x` של הכלי בכל אחד משני האזורים הסמוכים. בין אזורים עם רצועה שונה, **חציון ההפרשים על הכלים המשותפים ≥ 0.15** בכיוון הנכון. כלי שמופיע רק באזור אחד לא נכנס (החלפת רייד בהיי־האט היא תזמור, לא דינמיקה). אזור נמדד עם 2 תיבות ו־12 מכות לפחות, ולפחות כלי משותף אחד.
- **`dyn:hairpin`:**
  - **ממרכזים לכל כלי:** מכל `x` מחסירים את חציון `x` של אותו כלי בטווח השעון.
  - **עובר אם:** ‏Spearman בין הזמן לבין `x` הממורכז **≥ 0.5** (בקרשנדו; ‏≤ −0.5 בדימינואנדו), **וגם** חציון שתי הפעמות האחרונות פחות חציון שתי הראשונות **≥ 0.15** (≤ −0.15).
  - **אורך:** לפחות 2 תיבות ב־rock/pop/funk, ‏**4 תיבות** בסווינג, שאפל ובלדה.
  - **`chartGen` כותב שעון חול רק בין p ל־f.**
- **sfz:** ‏E3 בתא (כש־E3 פעיל; אחרת `noVel`).

### 7.6 Fill, ‏Solo, הפסקות ונחיתות
- **Fill:** אחד מהשניים:
  - **לפחות 5 מכות יד חדשות** (בלי רפאים) בתיבה;
  - **פעמה שקול הזמן "נמסר לידיים":** בפעמה אחת, כל התאים שבהם הבסיס מנגן את קול הזמן ריקים ממנו, **וגם** לפחות `תאים לפעמה − 1` מכות יד חדשות באותה פעמה.
  - **פעמה שקטה לבד לא Fill.**
- **Solo N:** לפחות 2 מכות לתיבה (בלי `hhPedal`).
- **הפסקה (`rest`):** לכל היותר מכה אחת לתיבה, **בלי לספור רפאים ו־`hhPedal`**.
- **נחיתה** (`landing:chart`): אחרי Fill, ‏Solo וביציאה מהפסקה: בתא של ה־1, **קראש ועמו קיק או סנר**.

### 7.7 ה־verdict
- **clean:** כל הכללים הפעילים עומדים: ‏`figures`/`figureBars`, ‏`rhythm`, ‏`setups`, ‏`fills`, ‏`rests`, ‏`landing:chart`, ‏`time:*`, תווי `notes`, ו־`dyn:*` כשנמדד.
- **almost / not:** לפי חוק ה־25% הקיים.
- **כשהניווט ב־shadow ויש סדרת כישלונות:** עד 2 שורות ("מתיבה 17 הדמויות לא תואמות את הצ׳ארט", ושורת הכלל הראשון). **שום טענה על המסלול** כל עוד `route.live` כבוי.

### 7.8 הסימולציות: מה נמדד, ומה היעד

#### 7.8.1 המודל (`sim5.py`, מעל `sim4.py`)
- **גרוב** (ללא שינוי מטיוטה 4):
  - **rock:** היי־האט בשמיניות (80), סנר 2 ו־4 (100), קיק 1 ו־3 ווריאציות לכל תיבה (p 0.10–0.35), עיטורי סנר (p 0.06, ‏70–95), השמטות היי־האט (0.03).
  - **funk:** היי־האט בשש-עשריות (70), סנר 2 ו־4 (105), ווריאציות קיק (0.2–0.5), **רפאים** (p 0.22, ‏velocity ‏N(32, 10) חתוך ל־8–70), הדגשות סנר (0.12, ‏70–100), השמטות היי־האט (0.05).
  - **swing:** רייד על כל פעמה ועל ה־skip, רגל על 2 ו־4, קומפינג אקראי בסנר ובקיק (0.13, ‏45/70/95). (שאפל ברמות 3–6 מדומה בגרוב הזה ב־♩110–140.)
- **ריצוד:** היסט גאוסי לכל מכה ושיבוץ לתא הקרוב. **ה־SD של השלב בטמפו העליון של הרמות שלו** (שלב 1: ‏SD 25 עד ♩110–120; שלב 2: ‏SD 16 עד ♩140–160; שלב 3: ‏SD 11 עד ♩220), ועוד **SD 20 כמקרה לחץ** ו־**פאנק ב־SD 25**.
- **אזור p:** כל ה־velocity × 0.6. **רפאים:** לפי 7.1. **E3** במודל: ‏+30 velocity מעל החציון (שווה ל־0.43 ביחידות של כיול 40/110; ה־0.5 של 7.1 מחמיר מעט).
- **בסיס:** 4 תיבות (ו־3 ב־7.8.3, חלק "בסיס").
- **האסטרטגיות (רמות 7+):**
  - **קוראים:** `readerSK` (סנר וקיק על הדמות); ‏`setup1` (הכנה של פעמה); ‏`setup2` (הכנה של 2 פעמות בשמיניות, סנר וטום); ‏`fillafter` (3 מכות טום בפעמה שאחרי הדמות).
  - **לא קוראים:** `groove`; ‏`spray8` (סנר על כל שמינית בתיבת דמות); ‏`spray16`; ‏`crashspray` (קראש וקיק על כל פעמה); ‏`late` (פעמה אחרי הלהקה); ‏`hatdrop` (בלי קול הזמן כל התיבה); ‏`hatacc` (כל מכות קול הזמן מודגשות); ‏`guess2e`/`guess3e` (סנר וקיק על 2 או 3 שמיניות אקראיות מחוץ לבקביט).
- **רמות 3–6:** ‏`readerSK`, ‏`setup1`, ‏`setup2`; ‏`groove`, ‏`guessboth` (1 ו־3 תמיד), ‏`guessfirst` (1 תמיד), ‏`guessrand` (דפוס אקראי), ‏`hatdrop`, ‏`spray8`, ‏`crashboth` (קראש וקיק על 1 ו־3).
- **תאי `rhythm`:** דפוס אקראי של 3–5 שמיניות (לפחות אחת לא על הפעמה). ‏`reader` (סנר וקיק על הסלאשים, הזמן ממשיך); ‏`readerStop` (הזמן נעצר); ‏`groove`; ‏`hatsonly` (רק קול הזמן); ‏`spray8`; ‏`guess` (3 שמיניות אקראיות).

#### 7.8.2 היעדים
- **אסטרטגיה שלא קוראת** עוברת את הכלל: **≤ 5% מהנגינות**, בכל סגנון, טמפו ו־SD שבו הכלל פעיל.
- **קורא נכון** (כל ארבעת סוגי הקורא) נכשל: **≤ 5% מהנגינות**, ב־SD של השלב.
- **ריצוד SD 20** מדווח, לא יעד: הוא מעל ספי `time:steady` של שלבים 2–3.

#### 7.8.3 התוצאות [sim]
**רמות 7+** (`python -I sim5.py 2000 eighth`; 12 דמויות, צריך 10, בפאנק 9). עמודות 2–10: אסטרטגיה שלא קוראת **עוברת** `figures` (אחוז הנגינות). העמודה האחרונה: הקוראים **נכשלים** (`readerSK` / `setup1` / `setup2` / `fillafter`).

| ♩ / SD / אזור | `groove` | `spray8` | `spray16` | `crashspray` | `late` | `hatdrop` | `hatacc` | `guess2e` | `guess3e` | הקוראים נכשלים |
|---|---|---|---|---|---|---|---|---|---|---|
| rock 120 / 25 / mf | 0 | 0.05% | 0 | 0.3% | 0 | 0 | 0 | 0 | 0.8% | 0.2% / 0.3% / 0.3% / 0.5% |
| rock 160 / 16 / mf | 0 | 0.06% | 0 | 0.2% | 0 | 0 | 0 | 0.07% | 0.9% | 0 / 0.09% / 0.06% / 0.2% |
| rock 160 / 20 / mf | 0 | 0.07% | 0 | 0.3% | 0 | 0 | 0 | 0 | 0.6% | 0.3% / 0.8% / 0.5% / 0.9% |
| rock 120 / 16 / **p** | 0 | 0 | 0 | 0.3% | 0 | 0 | 0 | 0 | 0.6% | 0 / 0.07% / 0.06% / 0.1% |
| funk 120 / 16 / mf | 0 | 2.7% | 0 | 0.4% | 0 | 0 | 0 | 0.1% | 0.9% | 0 / 0.2% / 0.4% / 0.2% |
| funk 160 / 16 / mf | 0 | 2.9% | 0 | 0.5% | 0 | 0 | 0 | 0.2% | 0.8% | 0.06% / 0.2% / 0.1% / 0.3% |
| funk 160 / 20 / mf | 0 | 3.3% | 0 | 0.5% | 0 | 0 | 0 | 0.1% | 1.3% | 0.1% / 0.5% / 0.4% / 0.9% |
| funk 120 / 16 / **p** | 0 | 2.8% | 0 | 0.4% | 0 | 0 | 0 | 0.1% | 1.2% | 0 / 0.1% / 0.2% / 0.2% |
| funk 120 / 25 / mf | 0 | 2.6% | 0 | 0.5% | 0 | 0 | 0 | 0.2% | 0.9% | 0.2% / 0.2% / 0.2% / 0.4% |
| swing 160 / 16 / mf | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0.1% | 1.1% | 0 / 0 / 0 / 0 |
| swing 220 / 11 / mf | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0.06% | 1.2% | 0 / 0 / 0 / 0 |
| swing 220 / 20 / mf | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0.07% | 1.3% | 0.3% / 0.4% / 1.3% / 0.4% |
| swing 160 / 16 / **p** | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0.07% | 1.5% | 0 / 0 / 0 / 0 |

("0" = פחות מ־0.05%.) **לכל דמות בנפרד** הניחוש עובר הרבה יותר: `guess3e` עד 48%, ‏`spray8` עד 45% (כשהצד החופשי מכסה את רוב התיבה), ‏`crashspray` עד 40%. **12 דמויות עם סף של 10 (9 בפאנק)** הן שמורידות את זה מתחת ל־3.5% לנגינה, בלי להכשיל קורא.

**רמות 3–6** (`python -I sim5.py 2000 quarter`; 6 תיבות, צריך 5). אחוז הנגינות:

| ♩ / SD / אזור | קורא נכשל (`readerSK` / `setup1`) | `setup2` נכשל | `guessboth` | `guessfirst` | `guessrand` | `crashboth` | `groove`, ‏`hatdrop`, ‏`spray8` |
|---|---|---|---|---|---|---|---|
| rock 110 / 25 / mf | 1.5% / 1.5% | *69.8%* | 1.7% | 2.0% | 2.0% | 2.1% | 0 |
| rock 140 / 16 / mf | 0.5% / 0.7% | *71.0%* | 1.6% | 1.8% | 1.5% | 1.5% | 0 |
| rock 140 / 20 / mf | 1.0% / 1.5% | *72.3%* | 1.4% | 1.8% | 1.5% | 1.6% | 0 |
| rock 110 / 25 / **p** | 1.1% / 1.0% | *72.2%* | 1.4% | 2.1% | 2.1% | 2.4% | 0 |
| shuffle 140 / 16 / mf | 3.8% / 3.2% | *88.1%* | 1.8% | 1.8% | 1.7% | 1.4% | 0 |
| shuffle 110 / 25 / mf | 3.7% / 2.9% | *88.2%* | 1.5% | 1.9% | 1.4% | 1.7% | 0 |

- **`setup2` ברמות 3–6 נכשל** (בנטוי): זו ההכרעה של 7.2 (הכנה של פעמה אחת עד רמה 7), עם התדריך והשורה. כל השאר בתוך היעד.

**תאי `rhythm`** (`python -I sim5.py 2000 rhythm`; 4 תאים, צריך 3):

| ♩ / SD | `reader` נכשל | `readerStop` נכשל | `groove` | `hatsonly` | `spray8` | `guess` |
|---|---|---|---|---|---|---|
| rock 110 / 25 | 0.7% | 1.1% | 0 | 0 | 0.1% | 0 |
| rock 140 / 16 | 0.2% | 0.2% | 0 | 0 | 0.1% | 0 |
| shuffle 160 / 16 | 0.1% | 0.2% | 0 | 0 | 0 | 0 |
| *funk 120 / 16* | *8.2%* | *5.8%* | 0 | 0 | *6.3%* | 0 |

- **פאנק לא עומד ביעד** (בנטוי), ולכן תאי `rhythm` רק באזורי rock/pop/shuffle (7.2).

**בסיס של 3 תיבות מול 4** (`python -I sim5.py 2000 base`; רמות 7+, 12 דמויות):

| מקרה | בסיס | `readerSK` נכשל | `setup2` נכשל | `groove` | `spray8` | `guess3e` |
|---|---|---|---|---|---|---|
| rock 120/25 | 3 | 0.2% | 1.0% | 0 | 0.03% | 0.6% |
| rock 120/25 | 4 | 0.2% | 0.2% | 0 | 0.1% | 0.8% |
| funk 120/16 | 3 | 0.1% | 0.5% | 0 | 0.6% | 0.6% |
| funk 120/16 | 4 | 0.05% | 0.2% | 0 | 2.7% | 0.9% |
| swing 220/11 | 3 | 0.01% | 0.04% | 0 | 0 | 1.1% |
| swing 220/11 | 4 | 0 | 0.02% | 0 | 0 | 1.1% |

- **בסיס של 1 תיבה** (סבב 4, S8: קורא פאנק נכשל ב־30%) **לא קיים** בטיוטה 5.

**הכנות** (`python -I setups5.py 2000`; רמות 7+, לא בפאנק; הכנה = מכת יד חדשה בשתי הפעמות שלפני הדמות, יחד עם הדמות; **6 הכנות, צריך 5**):
| ♩ / SD | `readerSK` (בלי הכנה) עובר | `setup1` נכשל | `setup2` נכשל | `groove` עובר |
|---|---|---|---|---|

- `spray8` "מוצא" הכנה ב־58–64% מהחלונות ברוק, אבל נכשל ב־`figures` (למעלה), וההכנה נשפטת יחד עם הדמות, ולכן הנגינה נכשלת.
- **6 הכנות עם סף של 5:** עם 4 וסף של 3 (טיוטה 4), נגינה בלי שום הכנה עברה ב־3–7% (סווינג 220/11: 7.0%), כי החלון של 2 פעמות גדול יותר.

**Fill** (`python -I sim4.py 4000 max1 fillsonly`; הכלל לא השתנה):

| סגנון | תיבת גרוב "עוברת" Fill | פעמה שקטה לבד עוברת | Fill של 2 פעמות עובר | Fill של פעמה אחת עובר |
|---|---|---|---|---|
| rock | 0 | 0 | 1.000 | 1.000 |
| funk | 1.7% | 1.7% | 1.000 | .935 |
| swing | 0 | 0.8% | 1.000 | 1.000 |

#### 7.8.4 שעון חול על עקומות velocity של ערכה (`python -I hairpin5.py 3000`) [sim]
קרשנדו של +40 (לפני העקומה) על זמן, SD 10; שטוח ב־SD 12. העקומות (כמו בבדיקה של הסוקר): לינארית; דוחסת `127·(v/127)^0.5`; רוויה `min(127, 1.6v)` (רגישות גבוהה); מרחיבה `^1.8`. הכיול: 8 מכות רכות (35) ו־8 חזקות (115) דרך אותה עקומה.

| סגנון, תיבות | עקומה | התחלה ב־55: עובר / נכשל / לא נמדד | התחלה ב־75: עובר / נכשל / לא נמדד | שטוח עובר |
|---|---|---|---|---|
| rock, 2 | לינארית | .993 / .007 / 0 | .992 / .008 / 0 | ≤ .007 |
| rock, 2 | דוחסת | .987 / .013 / 0 | .982 / .018 / 0 | ≤ .009 |
| rock, 2 | רוויה | 0 / 0 / **.999** | 0 / 0 / **1.000** | ≤ .005 |
| rock, 2 | מרחיבה | .993 / .007 / 0 | .994 / .006 / 0 | ≤ .008 |
| funk, 2 | לינארית / דוחסת / מרחיבה | ≥ .998 / ≤ .002 / 0 | ≥ .998 / ≤ .002 / 0 | ≤ .001 |
| funk, 2 | רוויה | .435 / .003 / .561 | 0 / 0 / 1.000 | ≤ .001 |
| swing, 4 | לינארית / דוחסת / מרחיבה | ≥ .990 / ≤ .010 / 0 | ≥ .993 / ≤ .007 / 0 | ≤ .002 |
| swing, 4 | רוויה | .764 / .003 / .233 | 0 / 0 / 1.000 | 0 |

- **כישלון שווא ≤ 1.8%, ומעבר של נגינה שטוחה ≤ 0.9%**, בכל העקומות. **בעקומה רוויה השעון לא נמדד** (שורה `clip`) במקום להיכשל: בדיקת טיוטה 4 נתנה שם 0–36% מעבר [R4].

### 7.9 "לא נמדד": שורות מהנגינה
`honestLines(drill, m)` (‏notMeasured.ts:35) מוסיף **עד 2 שורות** מ־`m.drum.chartNotes`, לפי הסדר:
1. `choke`: "אורך הדמות לא נמדד בערכה הזו";
2. `noVel`: "הדגשות ודינמיקה לא נמדדו: הערכה לא כוילה לעוצמה";
3. `clip`: "הדינמיקה לא נמדדה: הפד מגיע לתקרה (127). כיילו את רגישות הפד";
4. `oneDyn`: "הדינמיקה לא נמדדה: יש רק סימן אחד";
5. `section`: "הקצב של דמויות הסקציה לא נמדד";
6. `route`: "הניווט לא נמדד ברמה הזו: הסמן הראה את הדרך" (רמות 1–3);
7. `setupShadow`: "ההכנות באזור הפאנק לא נשפטו" (כשיש).

### 7.10 "לא מדיד": התוצאה של כל כלל (D14)
**הכלל הכללי: כלל שלא היה לו מה למדוד = `amt 9` (כישלון), כמו `goal.swing` היום (‏drumAnalyze.ts:523).** החריגים הם השורות של 7.9, שבהן הכלל לא נבדק בכלל.

| כלל | מתי "לא מדיד" | התוצאה |
|---|---|---|
| `time:swing` | אין אף פעמה עם מכה על הפעמה | `amt 9` |
| `time:swing` | **יש מכות על הפעמה, אבל אף מכה בחצי השני** (רייד ברבעים; סבב 4, S11) | **`amt 9` ב־swing ו־shuffle; לא נשפט ב־swing2** (`judged: false`), שבו רבעים מותרים |
| `time:steady`, ‏`time:drift` | פחות מ־8 מכות של קול הזמן באזור | `amt 9` |
| `time:tempo` | פחות מ־4 מכות של קול הזמן בצד אחד של השינוי | `amt 9` |
| `time:drop` | **תיבות הפסקה, Solo ו־Fill** (סבב 4, S11) | **לא נבדק בהן** (יש להן כלל משלהן, 7.6) |
| `time:voice` | — (תמיד מדיד) | |
| `dyn:zone` | אזור עם פחות מ־2 תיבות, 12 מכות, או בלי כלי משותף | `amt 9` |
| `dyn:zone` | צ׳ארט עם רצועה אחת | **לא נבדק** (`oneDyn`) |
| `dyn:hairpin` | פחות מ־6 פעמות עם מכות בטווח | `amt 9` |
| `dyn:*`, ‏E3 | אין `kit?.vel` לאף כלי; או יותר מ־30% קטועות | **לא נבדק** (`noVel`, ‏`clip`) |
| `landing:chart` | אין מכה בתא של ה־1 | נכשל (נחיתה שהוחמצה) |
| דמות / `rhythm` | פחות מ־3 תיבות בסיס | **לא נשפטת** (shadow); ‏`chartGen` מונע |
| `route` | רמות 1–3 | **לא נבדק** (`route`) |

---

## 8. נכונות הניווט (shadow עד בדיקה, O11)

### 8.1 עוגנים חזקים בלבד
| עוגן | מה מאשר אותו |
|---|---|
| `rest` | **זוג:** לכל היותר מכה אחת בכל תיבות ההפסקה (7.6), **וגם** כניסה בתיבה שאחריה |
| `longEns` | E1 (או רכיבה על קראש), **לא על פעמה 1 ולא על ה"וְ" של 4 שלפני אות**, עם ספציפיות |
| `accEns` | E3 או E2u באותם תנאים, לא על בקביט |
| `fillLand` | Fill (7.6) ונחיתה |

**הבסיס של כל מסלול מחושב לפי התיבות שהמסלול הזה מנגן.**

### 8.2 קבוצה סגורה ופענוח לפי הסדר
- `routes(chart)`: הנכון וכל מסלול עם טעות אחת (עם `resync` ובלי), דרך `performanceOrder` עם הטעות מוזרקת.
- אחרי טעות והתאוששות, `routes(chart, { playBar })` מחדש: שתי טעויות בנגינה.
- מסלול שעובר את סוף הלהקה נחתך שם.

### 8.3 ההחלטה: חלון ההתפצלות, ראיה חיובית
- **חלון:** מתיבת ההחלטה עד ההתאוששות, סוף הקצר מבין השניים, **או התיבה שבה פס `linear` חוזר** (6.4), המוקדם מביניהם.
- **שם מסלול שגוי w נאמר רק אם:** (1) לפחות 2 מעוגני "w בלבד" אושרו, **וגם** (2) ‏`S_w > S_c + margin` (⚙ 2) על עוגני "בלבד" בחלון.
- **החמצה לבד לא מאשימה במסלול.** "אבוד": כל המסלולים מתחת ל־40% מעוגניהם בחלון.
- **shadow:** נשמר ב־`TakeMetrics.drum.route`, מוצג במורה ובלוג הכיול, בלי השפעה על ה־verdict. **live** (אחרי O11): שורה אחת (DF).

### 8.4 חוק המחולל (רמות 4–12)
- לכל מסלול שגוי: **≥ 2 עוגנים חזקים** שונים בתוך החלון של 8.3, ו"גרוב בלבד" לא מאשר אותם.
- **"גרוב בלבד":** גרוב `rich` עם ריצוד SD של השלב; קראש עם השמטת היי־האט והדגשת קיק על ה־1 של כל אות; פזמונים עם רכיבה על קראש; Fill כל 4–8 תיבות שנגמר באות.
- **עד 50 ניסיונות**, ואז תבנית הגיבוי של הגרסה (שמבחן (ג) מוכיח שעומדת בחוק).
- **ברמות 4–6** העוגנים הם בעיקר `rest` ו־`fillLand` ודמויות רבעים ארוכות; ‏`chartGen` שם הפסקה או Fill בכל קטע שאחרי החלטה.

### 8.5 באילו רמות הניווט נמדד
- **1–3: לא נמדד.** הסמן `all` עוקב אחרי הקפיצות. ‏`measured = false` והשורה `route`.
- **4–12: נמדד ב־shadow**, בלי עזרה בנקודות ההחלטה (6.4). החוק של 8.4 חל.

---

## 9. הכנות, ומנועים קיימים

### 9.1 הכנות
- **רמות 3–6:** הכנה לא נשפטת, ומותרת עד פעמה אחת לפני הדמות (7.2).
- **רמות 7+ (סבב 4, S6):**
  - **החלון:** **שתי הפעמות** שלפני הדמות.
  - **הכלל (joint):** לפחות מכת יד חדשה אחת בחלון, **וגם** הדמות עצמה עברה (`STROKE` וספציפיות; 7.1).
  - **קיק לבד** בחלון לא נחשב. בקביט במקומו לא נחשב.
  - **`setups.share`:** ‏5 מ־6. **6 הכנות נשפטות** בכל צ׳ארט, על דמויות מפעמה 3 ואילך (החלון בתוך התיבה), **באזורי rock/pop/shuffle/swing** בלבד.
  - **באזורי funk ו־samba ההכנות לא נשפטות** (shadow, `setupShadow`): הרפאים וההדגשות של הגרוב "מכינים" ב־21–23% מהחלונות [טיוטה 4, 7.8.3; R4]. **התוצאה מוצגת** במורה ובסקירה כמידע ("הכנות בפאנק: 3 מ־4, לא נשפט").
- התוכן חופשי [?]. ברמה 7 ההכנה כתובה פעם אחת בהדגמה של התדריך.

### 9.2 שימוש חוזר (מנוע אחד, D13)
| צורך | מנוע קיים | שינוי |
|---|---|---|
| טיימליין | `timeline.ts` | אין |
| צורה ולהקה לפי קטע | `roadmap.ts` `applyForm` | אין (בלי `groove`/`fillBefore`) |
| **סדר נגינה** | **`performanceOrder`** (‏piece/score.ts:323) | **שדות רשות: D.S./D.C./Coda/Fine/times, הסיומת האחרונה אחרי קפיצה** (5.2) |
| **הדף, סמן, לשוניות, עמודים, לולאה** | **`ChordChart`** | **תא `drum`, ‏`signs`, ‏`letter`, ‏`span`, ‏`beats`; ‏props `at`, ‏`showNow`, ‏`pageAt`** (6.1) |
| **סימני מפת דרך** | (b-read-11: טקסט) | **`ChartSign` משותף** (5.1; ‏b-read-11 עובר ב־O17) |
| **צ׳ארט חדש לכל נגינה** | **`vyN`, ‏`drawVary`, ‏`withDraw`** | **טבלת הגרלה ל־d-chart** (10.4) |
| תווים כתובים | `drums.ts` `bar`, ‏`finish`; ‏`StaffLine` | אין (`StaffLine` בתוך תא `notes`) |
| ניתוח | `analyzeDrumTake` | שמירות (5.4), מדדים חדשים (7). **אתרי ההתאמה ללא שינוי** |
| מטריקות | `drillDifficulty`, ‏`reviewOf`, ‏`TakeReview`, ‏`missLine` | ענף chart (5.4) |
| טופס ב־prog | `withProg` | דילוג |
| להקה | `drillBandHits` | `band.figures`, מרמה 3 |
| "לא נמדד" | `honestLines` | 7.9 |
| זמן לימוד | `usePrep` | מפתח לפי הצ׳ארט (10.2) |
| ערוץ | `channelOf` → ‏`defaultChannel` | צ׳ארט חדש = `page-sight` (10.4) |
| מיקרופון | `kitLevels` (‏drumAcoustic.ts:404) | `L(…, mic: false)` בלבד |
| `buildSong` | | **לא בשימוש ב־d-chart. לא משתנה** |

### 9.3 הקשר למשפחות אחרות
- **d-form-5** → דרישה של d-chart-4. ‏**d-strokes-7** → דרישה של d-chart-4 (שעון חול). **d-song-5** → d-chart-5. ‏**d-jazz 10–11** → d-chart 12, 11.
- **d-prog-6** (מודולציה מטרית, 1540) **לא** נדרש: d-chart-10 מלמד רק שינוי טמפו עם קליק.
- **b-read-11** (בס): אותו מודל סימנים ואותו `ChordChart`.

---

## 10. הרמות, הדירוג והדרישות

**המזהים פנויים ב־`e2a48c5a`:** ‏`grep -rnE "(^|[^a-z-])d-chart" src tests e2e supabase` ריק; גם `dchart`, ‏`chartRoute.ts`, ‏`chartGen.ts`, ‏`data-chart-written/letters/page/lines`, ‏`chartReadAhead`, ‏`docs/drum-chart-shots`, ומזהה הרצועה `'chart'`. ‏`data-chart-new/open/template/only` קיימים (Charts.tsx, ‏ChartView) ולא בשימוש כאן.

**מזהה פריט:** ‏`d-chart:<lv>:<name>:<option>` (`drumItemId` = `${family}:${kind}:${option}`, ‏drums.ts:111–114 [R4]). ‏3 גרסאות לרמה.

### 10.1 ההמלצה (O12, ‏H′)

| מזהה | name | תוכן | דרישות (דירוג) | max | **דירוג** | כיתה | טמפו | סגנונות |
|---|---|---|---|---|---|---|---|---|
| d-chart-1 | slash | סלאשי זמן, "Rock", אותיות, ‏p/f | d-read-2 (959), ‏d-form-1 (945), ‏d-fills-1 (882) | 959 | **990** | 3.2 | ♩70–110 | rock, pop |
| d-chart-2 | repeat | ‖: :‖ פשוט, ‏`%`, חזרת 2 תיבות, "Fill", ‏mp/mf | d-chart-1, ‏d-notation-5 (1071) | 1071 | **1090** | 4.33 | ♩70–110 | rock, pop, shuffle |
| d-chart-3 | hits | סלאשים ריתמיים, דמויות קצר וארוך על 1 ו־3 | d-chart-2, ‏d-read-3 (1029), ‏d-fills-3 (1022) | 1090 | **1110** | 4.56 | ♩70–120 | rock, pop, shuffle |
| d-chart-4 | endings | סיומות 1/2, הפסקות בספירה, **קרשנדו ודימינואנדו (p ↔ f), ‏pp/ff/sfz**. **הסמן לא עוזר בקפיצות מכאן** | d-chart-3, ‏d-count-5 (1176), ‏d-form-5 (1225), **d-strokes-7 (1204)** | 1225 | **1240** | 6.0 | ♩80–140 | rock, pop, shuffle |
| d-chart-5 | dsfine | ‏D.C./D.S. al Fine/al Coda | d-chart-4, ‏d-song-5 (1316) | 1316 | **1335** | 7.06 | ♩80–140 | rock, pop, shuffle |
| d-chart-6 | styles | שינויי סגנון באותיות, טמפו כתוב | d-chart-5, ‏d-song-6 (1386) | 1386 | **1405** | 7.83 | ♩80–150 | + funk, halftime, onedrop (דמויות רק ב־rock/pop/shuffle) |
| d-chart-7 | cues | דמויות ens בשמיניות, הכנות של עד 2 פעמות, "Solo 2". **בלי סמן מכאן** | d-chart-6, ‏d-fills-7 (1302) | 1405 | **1415** | 7.94 | ♩80–160 | rock, pop, funk, shuffle, halftime |
| d-chart-8 | breaks | "Solo 4", ‏"Fill 2", ‏ens עם קשת, שני עמודים | d-chart-7, ‏d-fills-9 (1380) | 1415 | **1430** | 8.1 | ♩90–160 | + onedrop, bossa |
| d-chart-9 | unseen | צ׳ארט ממבט ראשון, כל הסימנים | d-chart-8, ‏d-read-11 (1390) | 1430 | **1460** | 8.4 | ♩90–160 | + samba |
| d-chart-10 | pro | **לפי הגרסה** (סבב 4, N6): גרסה 0 שינויי משקל; גרסה 1 שינויי טמפו "new tempo" עם תיבת קליק; גרסה 2 הפסקה של 8+ ו־D.S. al Coda עם סיומות. **תדריך לכל גרסה** | d-chart-9, ‏d-count-4 (1106) | 1460 | **1500** | 8.9 | ♩90–180 | כמו 9 |
| d-chart-11 | swingcues | סווינג, הכנות בטריולות, ‏AABA | d-chart-10, ‏d-jazz-11 (1687) | 1687 | **1700** | 11.1 | ♩120–220 | swing, swing2, ballad |
| d-chart-12 | section | סקציה בתוך הזמן מול ens עם הכנה | d-chart-11, ‏d-jazz-10 (1617) | 1700 | **1720** | 11.3 | ♩120–220 | swing, swing2, ballad |

**הערות:**
- כל דירוג גבוה ב־10 לפחות מהדרישה הגבוהה (מבחן (יא)), ומתחת ל־`PATH_CAP` 1900.
- **הסגנונות הם פונקציה של הרמה** (סבב 4, S2), והדרישות ב־`LADDER_WAITS` (d-song-6 ל־6, וכו׳) מבטיחות שהלומד כבר ניגן אותם. **מרמה 7 בכל צ׳ארט יש לפחות אזור rock או pop אחד** (להכנות הנשפטות, 9.1).
- **d-chart-10:** כל גרסה מלמדת נושא אחד ([[curriculum-flow-rule]]); ‏`ladderOrder` מחזיר את שלוש הגרסאות ברצף.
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
- **בתוך המשפחה:** `ladderOrder` לפי קושי (‏path.ts:872) ו־`chainOf` (‏offer/gate.ts:62, ‏200) עם `tierOf` (‏drums.ts:110: שלב 1 לרמות 1–3, ‏2 ל־4–7, ‏3 ל־8–12 [R4]). **אין קשת בעלים**.

### 10.2 זמן עיון (`prep`, ‏O6)
- **עד 90 שניות** ברמות 1–4; **120** ב־5–8; **180** ב־9–12. הקשה או המכה הראשונה מתחילות את הספירה (`useAnyNote`, ‏DrillTake.tsx:1023; ‏`prep.skip()`, ‏994, ‏1026).
- **`usePrep` (‏887–900):** היום `prepped` מתמפתח לפי `itemId`. **במצב chart:** ‏`${itemId}:${spec.vary}`. צ׳ארט שכבר נלמד (חזרה אחרי void, לולאה) לא מקבל לימוד שוב.
- **לא נספר כדקות תרגול** (`activeMs` = אורך הנגינות, types.ts:1215). ‏**DA:** גודל בלוק = נגינות × (אורך + לימוד ממוצע); ב־L9–12 ≈ 3–4 נגינות ל־10 דקות [calc]. **[לבדוק ב־B6: איפה DA מעריך זמן לנגינה.]**

### 10.3 כללי המחולל (`chartGen.ts`)
- **קלט:** הפריט ו־`spec.vary` בלבד. **הסגנונות מטבלת 10.1 לפי הרמה** (סבב 4, S2). אין קלט מהלומד, ו־`generate(spec)` נשאר טהור.
- **תבניות צורה:** פופ verse/chorus (`POP_CHARTS`), בלוז 12, ‏AABA, פתיחה, וואמפ, סיום.
- **סימנים:** עד שתי קפיצות עד רמה 9. החוק של 8.4 מרמה 4. **כל קפיצה והיעד שלה באותו עמוד**; ‏D.C. לא בצ׳ארט של שני עמודים (6.4).
- **מיקומי דמויות (סבב 4, B2):**
  - **רמות 3–6:** פעמה 1 ופעמה 3 בלבד; בכל תיבת דמות: 1, 3, או שתיהן (שליש כל אחד). קצרה (סנר וקיק) או ארוכה (קראש). **6 תיבות דמות**, רק באזורי rock/pop/shuffle.
  - **רמות 7+:** כל שמינית חוץ מ־2 ו־4 (בסווינג: כל חלק טריולה חוץ מ־2 ו־4); בקביט רק לדמות ארוכה או מודגשת; קשת מ־8, טריולות מ־11. **12 דמויות ens**, לכל היותר 2 לתיבה.
  - **עוגנים** לא על 1 ולא על ה"וְ" של 4 לפני אות.
- **תאי `rhythm`:** 4 מרמה 3, באזורי rock/pop/shuffle; דפוס של 3–5 שמיניות (רבעים ב־3–6), לפחות אחת לא על הפעמה.
- **בסיס:** לכל תיבת דמות ולכל תא `rhythm`, **3 תיבות זמן לפחות מאותו אזור** (7.1). לכל היותר 3 תיבות דמות ברצף.
- **הכנות נשפטות** (מרמה 7): 6 בכל צ׳ארט, על דמויות מפעמה 3, רק באזורים שאינם funk/samba.
- **שעון חול:** רק p ↔ f, לפחות 2 תיבות (4 בסווינג/שאפל/בלדה).
- **יחידות:** ‏`graded ≥ 6` בכל צ׳ארט (5.4).
- **R1:** לכל היותר 2 פריטים לתא.
- **קושי שווה לגרסה:** קבועים לכל (רמה, גרסה): התקציב, קבוצת הסימנים, מספר הדמויות, התאים וההכנות, החלוקה, תבנית הצורה וקבוצת הסגנונות. משתנים: המיקומים, הסגנון מתוך הקבוצה, האקורדים.
- **מבחן הרמה:** הגרסה של השלב (11.2) מכילה תמיד 6 תיבות דמות, תא `rhythm`, ‏Fill ושתי רצועות דינמיקה.

### 10.4 צ׳ארט חדש לכל נגינה: טבלת ההגרלה הקיימת
- **`hasDrawTable`** (‏switchLines.ts:269) מקבל `case` לסוגי d-chart, ו־**`drawTable(spec)`** (‏switchLines.ts:290 [R4]) מחזיר **64 רשומות** בלי `side`. ‏`drawVaryFor` (‏switchLines.ts:361) בוחר את הרשומה `vyN mod 64` מתוך פרמוטציה שנזרעת מ־`itemId`; ‏`drawVary` ב־generate.ts:5584. **`spec.vary` = מספר הרשומה = ה־seed של `chartGen`.**
- **`withDraw`** (‏Drills.tsx:1638–1652) מקפיא את ההגרלה לכל `${itemId}|${take}` (‏1640 [R4]).
- **`vyN` מתקדם** ב־`applyTake` כש־`vary: hasDrawTable(spec)` (‏ladder.ts:159; ‏Drills.tsx:2233).

**מה כל פעולה עושה, לפי הקוד (סבב 4, N3):**
| אתר | פעולה | `applyTake`? | הצ׳ארט | ערוץ |
|---|---|---|---|---|
| נגינה ראשונה של הפריט (`withDraw`, ‏Drills.tsx:1654) | | | רשומה `vyN` | `page-sight` |
| נגינה שבוטלה (void, ‏Drills.tsx:2229) → `setAgain(true); setTake(+1)` | שוב | **לא** | **אותו צ׳ארט** | `page-known` |
| "שוב" ידני, או hands-free אחרי החטאה ראשונה (‏2266) | שוב | כן | **צ׳ארט חדש** | `page-sight` |
| hands-free אחרי החטאה שנייה, לאט יותר (‏2267) | שוב, ‏−10% | כן | צ׳ארט חדש | `page-sight` |
| hands-free אחרי נקי, מהר יותר (‏2260) | שוב, טמפו חדש | כן | צ׳ארט חדש | `page-sight` |
| נקי / החטאה שלישית → `go(i + 1)` (‏2261, ‏2268) | **פריט אחר** | כן | — | — |
| "לחזור על הקטע −15%" (Loop) | אותו drill קפוא | | **אותו צ׳ארט**, התיבות שנבחרו | `page-known` |
| Show me / Listen first ואז נגינה | | | אותו | `page-known` (`looked`) |

- **"שוב" = צ׳ארט חדש**, כמו בכל פריט עם טבלת הגרלה (SPEC-SCALE-SWITCHING §4.2). מי שרוצה לתרגל את אותו מקום משתמש בלולאה (O14).
- **הערוץ:** ‏`channelOf` (‏Drills.tsx:1971) → ‏`defaultChannel` (channel.ts:23–33) מקבל קלט חדש **`freshDraw?: boolean`**. משפחה אחרת לא מעבירה אותו, ולכן לא משתנה.

---

## 11. חיבור לשאר האפליקציה

### 11.1 האתרים
| אתר | שינוי |
|---|---|
| `types.ts` | `DrumFamilyId` `'d-chart'`; ‏`DrumGoal` (5.5); ‏`drum.written/writtenMap/cursor`; ‏`TakeMetrics.drum.chart/readAhead/styleFit/route/setupShadow/chartNotes` |
| `drums.ts` | `fam('d-chart', …)`; ‏12 שורות `L('d-chart', n, …, mic: false)`; ‏`case 'd-chart'` → ‏`generateChart(spec)` |
| `chartCells.ts`, ‏`ChordChart.tsx` | `ChartSign`, ‏`signs`, ‏`letter`, ‏`span`, ‏`beats`, ‏`drum`; ‏props `at`, ‏`showNow`, ‏`pageAt`; אריזת שורות לפי span (5.1, ‏6.1) |
| `piece/score.ts` `performanceOrder` | שדות רשות; הסיומת האחרונה אחרי קפיצה (5.2) |
| `switchLines.ts` `hasDrawTable`, ‏`drawTable` | טבלת ההגרלה (10.4) |
| `channel.ts` `defaultChannel`, ‏`READ_FAMILIES`; ‏`Drills.tsx:1971` `channelOf` | `freshDraw`; ‏`'d-chart'` |
| `channelPlan.ts` `OWN_PRESENTATION` | `'d-chart'` |
| `levelPlacement.ts` `DRUM_PLACEMENT` | 12 רשומות |
| `pathPrereq.ts` `LADDER_WAITS` | 12 שורות (10.1) |
| `drumAnalyze.ts` | שמירות (5.4), מדדים (7), ‏`accuracy` של chart, ‏`drumWhy` לכל כלל: `figures`, ‏`figureBars`, ‏`rhythm`, ‏`setups`, ‏`fills`, ‏`rests`, ‏`landing:chart`, ‏`time:voice/steady/drift/drop/swing/tempo`, ‏`timeBars`, ‏`dyn:zone/hairpin/sfz`, ‏`route`. **`drumWhy` תמיד מחזיר `dLine` בנגינת chart שלא נקייה** |
| `events.ts` `drillDifficulty` | ענף chart מ־`placeLevel` (5.4) |
| `review.ts` `reviewOf`; טיפוס `Review` | ענף chart: `Review.chart`, ‏`share = passed/graded` (5.4) |
| **`TakeReview.tsx:172, 200, 296`** | מציג את `r.chart` (סבב 4, S10) |
| **`coach.ts:521` `missLine`** | ענף chart כגיבוי (סבב 4, S10) |
| `ladder.ts` | אין שינוי בקוד |
| `progAnalyze.ts:186` | הדילוג |
| `notMeasured.ts` `honestLines` | 7.9 |
| `Drills.tsx:2862` | `!drill.drum?.written` |
| `DrumViews.tsx` | `DrumScore` מרכיב `ChordChart` ו־`ChartLetters` במצב chart, ומעביר `at`/`showNow`/`pageAt` לפי `cursor` |
| `DrillTake.tsx` `usePrep` | מפתח לפי `spec.vary` |
| הגדרות המכשיר | `chartReadAhead` |
| `axes.ts`, ‏`courseSections.ts` drums `reading` | `'d-chart'` |
| `events.ts` | `if (f === 'd-chart') return { skill: 'rhythm-reading', sub: 'rhythm-reading/drums', w: 0.4 }` |
| `stepGlyphs.ts` | `'d-chart': 'dchart'`, גליף Paper |
| התדריכים | מפתח לכל רמה (ולכל גרסה ב־10). תדריך לרמות 1–8, ‏10 (×3), ‏11, ‏12. רמה 3: "סנר וקיק לדמות קצרה; הכנה של פעמה לכל היותר; אל תנגנו מכות נוספות בתיבת דמות". רמה 4: "מכאן הסמן לא מראה את הקפיצות". רמה 7: "הכנה **או** תשובה, לא שתיהן" |
| פותחי קורס ויחידה | יחידה "Reading charts" |
| **`levelTest.ts`** | **`D_CHART` ורצועה `'chart'` ב־`drumStrands()`; ‏`STRAND_TITLE.chart`; ‏`Strand['id']` מקבל `'chart'`; ‏`areaOfRung`/`sectionMode` לפי הצורך** (11.2) |
| `Drills.tsx:3341` | הגרלה לפי התאריך לשלב d-chart-5 (11.2) |
| `badgeCatalog.ts` E02 | 42 → **78** (‏36 MIDI בלבד) |
| R1 / R3 | `tests/courseWiring.test.ts` והתקרות עוברים; d-chart מוסיף רק בדיקות משפחה |

### 11.2 מבחן הרמה (סבב 4, B4, ‏B6)
- **`D_FORM` ו־`D_READING` לא משתנים.**
- **רצועה חדשה, עם שלב אחד, אחרי `form`:**
```ts
// Draft 5: the chart step stands alone (a 4th D_FORM rung would move D_FORM's start and climb; review round 4, B4).
const D_CHART: Rung[] = [
  r('d-chart-5', 0, { 'd-chart': 4 }),
];
// drumStrands(): … { id: 'form', … }, { id: 'chart', title: STRAND_TITLE.chart, rungs: D_CHART },
```
- **מה השלב מזכה (B6):** רק את מה שנמדד בנגינה. גרסת השלב מכילה 6 תיבות דמות ברבעים, תא `rhythm`, ‏Fill ושתי רצועות דינמיקה (10.3), והניווט ב־shadow. לכן:
  - **נקי → `'d-chart': 4`**: רמות 1–3 (זמן דרך מפת הדרך, Fill, דינמיקה, דמויות ותאי `rhythm`). רמה 2 ("חזרות") נספרת על תוכנה הנשפט (זמן, `%`, ‏Fill, ‏mp/mf); החזרה עצמה הייתה עם סמן גם ברמה 2.
  - **"כמעט" פעמיים → `'d-chart': 3`** (דרך `edge`, פחות 1).
  - **אין `own`.** לא d-form-5, לא d-count-5, ולא רמות 4–6 של d-chart: הנושאים שלהן (סיומות, הפסקות בספירה, ‏D.S.) לא נמדדים בנגינה הזו.
- **הפורט שורה־בשורה של `levelTest.ts`** (`dform.py` של הסוקר; ‏`python -I dchart_strand.py`):
  - הרצועה החדשה: נקי → `{'d-chart': 4}` בנגינה אחת; כמעט+נקי → `{'d-chart': 4}`; כמעט+כמעט → `{'d-chart': 3}`; כמעט+לא, או לא → `{}`.
  - **`D_FORM`: ‏24 מתוך 24 מקרי שחקן והתחלה זהים**, כי השלבים שלו לא השתנו.
- **מיקרופון:** ‏`L('d-chart', …, mic: false)` → ‏`kitLevels` מסתיר את הרמה → הרצועה ריקה ונופלת בסינון הקיים (`levelTest.ts:699`; ‏Drills.tsx:3292–3303) [R4].
- **הגרלה לפי תאריך (סבב 4, N7):** השלב לא תמיד גרסה 0. הרשומה נבחרת לפי `date % 64` (כמו `channelChecks`, ‏`key = date % 12`, ‏Drills.tsx:3341), כך שמבחן חוזר מקבל צ׳ארט אחר.
- **זמן לימוד:** ‏90 שניות ואז נגינה אחת. "שוב" מתחיל מיד ([[level-test-rules]]).
- **`tests/levelTestPaths.test.ts`** מורץ מחדש עם הרצועה החדשה.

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
| B3 | ניתוח (5.3–5.4, 7), ‏`drillDifficulty`/`reviewOf`/`TakeReview`/`missLine`, ‏`honestLines`, ‏`withProg` | (ד)–(ט4); זהב |
| B4 | `band.figures` (מרמה 3) | (ט2) |
| B5 | `ChordChart` (תא drum, ‏signs, ‏span, ‏beats, ‏props), ‏`DrumScore` במצב chart, ‏`ChartLetters`, הסרת מפות הדרך; מדידה ב־320/390 | (י) + Playwright; זהב DOM |
| B6 | חיבורים (11), רצועת `chart` במבחן הרמה, ערוץ, `usePrep`, ‏DA | tsc, ‏test:gate, ‏R3, ‏levelTestPaths |
| B7 | לוג כיול על הערכה של הבעלים (O3, ‏O11) | |
| B8 | סקירה עצמאית של הבנייה | |

---

## 14. תוכנית בדיקה

### 14.1 יחידה (`tests/drumCharts.test.ts`, ‏`tests/drumGolden.test.ts`)

**הנגינות הסינתטיות:** הגרוב של 7.8.1; **ריצוד גאוסי עם SD = סף `time:steady` של השלב** (25/16/11) **בטמפו העליון של הרמה** (10.1); רפאים ב־N(32, 10); 5% מכות חסרות; קראש על ה־1 של כל אות; Fill כל 4–8 תיבות; **כיול `kit.vel` לכל פד, וגם נגינות בלי כיול**. **seeds קבועים.**

**(א) `performanceOrder`:** ‖: :‖ עם "3x"; ‏1/2 ו־1.–3.; ‏D.C. al Fine; ‏D.S. al Coda; **‏D.S. עם סיומות → במעבר השני הסיומת האחרונה בלבד**; הפסקה ארוכה; ‏V.S. **בלי השדות החדשים: זהה לפלט השמור** לכל יצירה ולכל leadsheet.

**(ב) `routes`:** כל שגוי שונה מהנכון; ‏`resync`; פענוח מ־`playBar`; ‏`volta1Twice`/`skipVolta2` מול כלל הסיומת האחרונה.

**(ג) המחולל** (12 × 3 × 200 הגרלות):
- החוק של 8.4 ברמות 4–12: ≥ 2 עוגנים בחלון; "גרוב בלבד" לא מאשר; הבנייה נגמרת; תבנית הגיבוי עומדת בחוק; אין עוגן על 1 או על ה"וְ" של 4 לפני אות.
- **עמודים (8–12):** כל קפיצה והיעד שלה באותו עמוד; אין D.C.; לכל מסלול שגוי, החלון בעמוד אחד.

**(ג2) קושי שווה ומבנה:** לכל (רמה, גרסה) על 64 הרשומות: תקציב, סימנים, מספרי דמויות, תאים והכנות, וקבוצת הסגנונות **זהים**; ‏`graded ≥ 6`; **3 תיבות בסיס לכל תיבת דמות ותא `rhythm`**; מיקומים חוקיים בלבד (10.3); דמויות רמות 3–6 ותאי `rhythm` רק ב־rock/pop/shuffle; מרמה 7 אזור rock/pop לפחות אחד; **`chartGen` תלוי רק ב־`spec`** (אותו `spec` → אותו צ׳ארט, בכל מצב לומד).

**(ד) ניווט (shadow), רמות 4–12:** נכון → אין טענה; כל שגוי → מזוהה בתוך החלון; התאוששות; שתי טעויות; "אבוד"; ‏10% דמויות חסרות → אין טענה; כל הדמויות של האות האחרונה הוחמצו → אין טענה; ‏`rest` בלי שקט לא נחשב; **עוגנים אחרי חזרת פס `linear` לא נספרים**; **רמות 1–3: `measured = false`**.

**(ה) אסטרטגיות (סטוכסטי, N ≥ 2,000 לתא, המקרים של 7.8.3):**
- **רמות 7+:** ‏`groove`, ‏`spray8`, ‏`spray16`, ‏`crashspray`, ‏`late`, ‏`hatdrop`, ‏`hatacc`, ‏`guess2e`, ‏`guess3e` עוברים `figures`: **≤ 5% מהנגינות**. ‏`readerSK`, ‏`setup1`, ‏`setup2`, ‏`fillafter` נכשלים: **≤ 5%**.
- **רמות 3–6:** ‏`guessboth`, ‏`guessfirst`, ‏`guessrand`, ‏`crashboth`, ‏`hatdrop`, ‏`spray8`, ‏`groove` עוברים: ≤ 5%. ‏`readerSK`, ‏`setup1` נכשלים: ≤ 5%. ‏`setup2` נכשל, ושורת המשוב נכונה.
- **תאי `rhythm`:** ‏`groove`, ‏`hatsonly`, ‏`spray8`, ‏`guess` עוברים: ≤ 5%; ‏`reader`, ‏`readerStop` נכשלים: ≤ 5%.
- **הכנות:** ‏`readerSK` (בלי הכנה) עובר `setups`: ≤ 5%; ‏`setup1`, ‏`setup2` נכשלים: ≤ 5%.
- דמות על בקביט בלי הדגשה → לא נחשבת; רפאים → לא ראיה; **השמטת היי־האט בלבד בתא הדמות → לא `STROKE`**; **הדגשת היי־האט → לא E3**; קיק לבד בלי E3/E4k → לא ראיה; סקציה לא במכנה; בלי `kit.vel` → ‏E3 כבוי ו־`noVel`.
- **(ה2)** נפילה לחתימת הסגנון ≤ 1%.

**(ו) זמן, בלי ExpNote באזורים:**
- רוק בשש-עשריות עובר; סווינג ♩120 ביחס 2.0 עובר; שמיניות ישרות ב־♩120 נכשלות ב־`time:swing`; סווינג ♩240 (נוכחות) עובר.
- **רייד ברבעים: ב־swing ‏`amt 9`, ב־swing2 לא נשפט.**
- תיבה ריקה → `time:drop`; **תיבת הפסקה נכונה → `time:drop` לא נבדק בה**; האצה של 4% → `time:drift`; היסט קבוע של +70 מ״ש ב־♩120 בשמיניות → משובץ נכון, `time:steady` עובר.
- רכיבה על קראש → `time:voice` עובר; בלי מצילה ובלי היי־האט → נכשל.
- שינוי "new tempo" מ־♩100 ל־♩132 עם תיבת קליק: נגינה ב־132 → עובר; נשארת ב־100 → `time:tempo` נכשל.
- **לא מדיד → לפי הטבלה של 7.10** לכל שורה.
- אף מדד מ־`goal.swing/pocket/swell/song/landing/modulation/prog` לא מופיע.

**(ז) דמויות:** ens ארוכה בלי קראש נכשלת; רכיבה על קראש: קראש מודגש עובר, רגיל בלי קיק נכשל; חנק; סקציה; **תיבה עם הדמות וגם 4 מכות סנר נוספות → הדמות לא נחשבת**; **הכנה של 2 פעמות → עוברת; תשובה של פעמה → עוברת; שתיהן ועוד מכות → לא**; **רמות 3–6: דמות על 3 ומכת סנר על 1 → התיבה נכשלת**.

**(ח) הכנות, Fill, הפסקות, נחיתות:** בקביט בחלון לא הכנה; הכנה נכונה ודמות שהוחמצה → שורה אחת; תיבת רוק רגילה לא Fill; פעמה שקטה לבד לא Fill; ‏Fill של פעמה אחת → Fill; 5 מכות יד חדשות → Fill; שתי מכות בתיבת הפסקה → נכשל; צ׳יק של `hhPedal` ורפאים בהפסקה → לא נספרים; ‏Fill שנגמר בקראש וסנר על 1 → `landing:chart` עובר; **הכנות בפאנק → `setupShadow`, לא במכנה**.

**(ט) דינמיקה:** רצועה אחת → `oneDyn`; ‏p ואז f → הפרש מכויל ≥ 0.15; **p על רייד ו־f על היי־האט (כל כלי באזור אחד) → אין כלי משותף → `amt 9`**; אזור p עם רפאים ועם velocity × 0.6 → מדיד; **קרשנדו p → f בעקומה לינארית, דוחסת ומרחיבה → עובר; שטוח → נכשל; עקומה רוויה → `clip`, לא נכשל**; בלי `kit.vel` → `noVel`; ‏sfz → E3.
- **(ט2)** `band.figures` מרמה 3; בלי figures → פלט זהה.
- **(ט3)** `honestLines`: עד 2 שורות, בסדר.
- **(ט4) המטריקות (סבב 4, B5, ‏S10):** נגינה נקייה של **d-chart-1** (כולה סלאשים): ‏`units.time` = מספר תיבות הזמן הכתובות (≥ 8), ‏`accuracy = 1`, ‏`drillScore > 0`, ‏`drillDifficulty = 990`, ‏`reviewOf` מחזיר `chart` עם שבב "זמן 8/8", בלי `notes`, ו־`share = 1`; **`TakeReview` מציג את השבב ולא "0 / 100"**; ‏`missLine` בנגינה לא נקייה מחזיר שורת chart. אותו דבר ל־d-chart-12 (1720), עם שבבי דמויות.

**(י) פריסה:** כל אות פותחת שורה; ‏span ≤ 4 לשורה; ‏R1 ≤ 2 פריטים לתא וטקסט ≥ 11 פיקסלים; ‏R2 בכל שורה עם `rhythm`; שורה עם `notes` מתוקצבת לפי R3n; ראש ≥ 9 פיקסלים; כל צ׳ארט נכנס (12 × 3 × 20); **`at` מצביע על התא הכתוב אחרי חזרה וקפיצה; `beats` משנה את קצב הסמן בתא; `showNow = false` לא עוצר את `pageAt`**; ‏**`ChordChart` בלי השדות וה־props החדשים זהה ל־DOM השמור**.

**(יא) דירוג:** כל רמה ≥ 10 מעל הדרישות; ‏`LADDER_WAITS` תואם את 10.1.

**(יב) זהב (B0.5, ‏`tests/__golden__/drums-pre-dchart.json`):**
- **SHA-256 לכל פריט** (JSON קנוני) של: ה־`Drill`; ‏`TakeMetrics` אחרי `withProg` על 4 נגינות קבועות; ‏`drillDifficulty`, ‏`drillScore`, ‏`reviewOf`; ‏`drillBandHits` (גם בס וגיטרה). ועוד דגימה מלאה אחת לכל משפחה.
- **`performanceOrder`** על כל יצירה בספרייה ועל כל leadsheet.
- **DOM** (`renderToStaticMarkup`, ‏`environment: 'node'`): ‏`DrumRoadMap`, ‏`DrumScore` לפריט מכל משפחה, **`ChordChart` של b-read-11 ושל כל קורא קיים**, ‏**`TakeReview` של נגינה קיימת**.
- **מבחן הרמה:** **לכל רצף verdicts אפשרי בכל רצועת תופים קיימת**, המקומות של כל משפחה קיימת זהים לשמורים. ‏`D_FORM` לא השתנה, ולכן הבדיקה עוברת כפי שנכתבה. הרצועה החדשה נבדקת לבד (11.2).
- `allDrumFamilies()` זהה.

**(יג)** `specsIndex`, ‏R3, ‏`levelTestPaths`, ‏`test:gate`.

### 14.2 Playwright (`e2e/drumCharts.spec.ts`)
- **מסכים:** 320×720 ו־390×844, אנגלית ועברית, ‏`hasTouch`; הזרעה כמו `e2e/drumsFeedback.spec.ts`.
- **מסך הנגינה, לכל פריט (36 × 2 × 2), הגרלה קבועה:** בלי גלילה; סכום גובהי השורות נכנס; ראש ≥ 9 פיקסלים; טקסט R1 ≥ 11.
- **אין מפת דרך ואין סדר פרוש, במסך הנגינה (לפני ובמהלך), במסך הסקירה, ולאורך מחזור hands-free אחד:**
  - `[data-roadmap]` (כל ערך) = 0; ‏`[data-rm-section]` = 0; ‏`[data-road-section]` = 0; ‏`[data-song-chart]` = 0; ‏`figure.roadmap` = 0;
  - `[data-chart-written]` = מספר התאים **הכתובים**; ‏`[data-chart-letters]` קיים.
- **הסקירה:** 2 שורות ב־320×720, ‏3 ב־390×844; "×2"; עד 2 שורות כישלון; **שבבי chart, בלי "0 / 100"**.
- **זמן לימוד:** ‏`data-prep` לפני כל צ׳ארט חדש, לא אחרי void ולא בלולאה.
- **סמן:** ב־1–3 הפס עוקב אחרי קפיצות; **ב־4–6 הפס נעלם בנקודת החלטה וחוזר על ה־1 של האות הבאה**; ב־7–12 אין פס ואין הבזק אות; ‏`data-read-ahead` רק עם המתג.
- **עמודים (8–12):** עובר ל־2 ב־V.S. בלבד; אין חזרה לעמוד 1.
- **RTL:** ‏`dir="ltr"`, ‏`bdi`. **צילומים:** ‏`SHOTS=1` → ‏`docs/drum-chart-shots/`.

---

## 15. שאלות פתוחות לבעלים

| # | שאלה | המלצה |
|---|---|---|
| O1 | משפחה חדשה `d-chart`? | **כן** |
| O2 | סמן מלא ב־1–3; ב־4–6 סמן שנעלם בכל נקודת החלטה; בלי סמן מ־7; "קריאה קדימה" מ־9, בלי השפעה על הקרדיט? | **כן** |
| O3 | התאמת סגנון ב־shadow עד 30 נגינות לסגנון על הערכה שלך? | **כן** |
| O4 | הדמויות בלהקה בקול הקומפינג (מרמה 3)? | **כן** |
| O5 | צ׳ארטים מבחוץ? | **לא בגרסה הזו** |
| O6 | זמן עיון עד 90/120/180 שניות לפני כל צ׳ארט חדש, שהקשה מקצרת? | **כן**; ב־L9–12 ≈ 3–4 נגינות ל־10 דקות |
| O7 | שלב במבחן הרמה: d-chart-5 ברצועה משלו, ‏MIDI בלבד, שמזכה רק ברמות 1–3 של d-chart? | **כן** (11.2) |
| O8 | עמודים: הדף מתהפך רק קדימה ב־V.S., וכל קפיצה והיעד שלה באותו עמוד (בלי D.C. בצ׳ארט של שני עמודים)? | **כן** |
| O10 | MIDI בלבד? | **כן** |
| O11 | ניווט ב־shadow עד בדיקה: 30 נגינות עם טעויות מכוונות (≥ 90% זיהוי), ‏10 נגינות נכונות בלי הדמויות של האות האחרונה (0 טענות), 0 טענות שווא; **ברמות 4–12**. אחר כך `not`, ‏`almost` עם התאוששות | **כן** |
| O12 | **H′** (1–7 ב־990–1415; ‏8–10 בלי סווינג ב־1430–1500; ביג־בנד 11–12 אחרי d-jazz), או **H**, ‏**A** או **B** | **H′** |
| O13 | "קצר = תוף או מצילה חנוקה, ארוך = קראש" כמוסכמה שלנו? | **כן** |
| O14 | צ׳ארט חדש בכל נגינה, **כולל "שוב"**; אותו צ׳ארט רק בלולאה ואחרי void? | **כן** |
| O15 | דמות קצרה בקיק לבד, בלי הדגשה, נחשבת? | **לא.** סנר וקיק; קיק לבד רק מודגש או עם הפסקת זמן |
| O17 | **להעביר את b-read-11 (בס) לסימני `ChartSign`**? זה משנה את התצוגה של רמה קיימת | **כן, אחרי שהתופים נבנים**, בצעד נפרד עם צילומים |
| **O18** | **ברמות 3–6 הכנה היא של פעמה אחת לכל היותר** (הכנה של 2 פעמות לדמות על 3 נראית כמו ניחוש על 1, 7.2); הכנות ארוכות מרמה 7? | **כן** |

- **O9** בוטלה בטיוטה 3. **O16 הוכרעה** (הרכז, 2026-12-04): **הלהקה ממשיכה לנגן את הדמויות בכל הרמות** (D8, ‏5.6).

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

### סבב 2 (על `8a2feac0`): לא נקי, 3/19/10. טופל בטיוטות 3–4
B1 (מדדים שקוראים תווים צפויים) ו־B2 (הבסיס) נסגרו רק בטיוטה 4; ‏B3 (מפת הדרך) בטיוטה 3.

### סבב 3 (על `be029364`): לא נקי, 5/13/5. טופל בטיוטה 4 (`e8c54b18`), **חלקית** (סבב 4, N8)
| ממצא | המצב |
|---|---|
| X1 מטריקות | **חלקי בטיוטה 4:** ‏d-chart-1 בלי יחידות (B5 בסבב 4). **הושלם בטיוטה 5** |
| X2 ריסוס | **חלקי בטיוטה 4:** השמטת זמן, הדגשות, ניחוש רבעים וסלאשים ריתמיים (B1–B3 בסבב 4). **הושלם בטיוטה 5** |
| X3 ריצוד, X4 שעון חול | טופלו; שעון החול עבר ליחידות מכוילות בטיוטה 5 (S1) |
| X5 מבחן הרמה | **חלקי בטיוטה 4:** השורה הרביעית ב־`D_FORM` שינתה מקומות, ו־`own` הזכה על מה שלא נמדד (B4, ‏B6). **הושלם בטיוטה 5** |
| S1–S13, ‏N1–N5 | טופלו בטיוטה 4 |

### סבב 4 (על `e8c54b18`): לא נקי. 6 חוסמים, 11 תיקונים, 8 הערות קטנות. הכול טופל בטיוטה 5

| ממצא | הטיפול |
|---|---|
| **B1** ספציפיות רק על מכות יד | 7.1 (כל סוגי הראיה נספרים מחוץ לדמות; ‏E3 רק ליד וקיק; ‏`STROKE`: השמטת זמן לבד לא עונה על דמות), ‏7.8 (`hatdrop`, ‏`hatacc`, ‏`crashspray`), ‏(ה) |
| **B2** ניחוש ברמות הרבעים | 7.2 ו־10.3 (פעמות 1 ו־3, שיפוט לפי תיבה בדפוס מדויק, בלי סף בפעמה החוקית שלא כתובה), ‏D15, ‏7.8.3 (`guessboth/first/rand`, ‏`crashboth`), ‏O18, ‏(ה), ‏(ז) |
| **B3** סלאשים ריתמיים | 5.3 (`rhythm` לא ExpNote; ‏`anyOf` בוטל), ‏7.2 (מודל הדמויות לכל סלאש), ‏7.8.3, ‏(ה) |
| **B4** שורה רביעית ב־`D_FORM` | 11.2 (רצועה `chart` משלה; ‏`D_FORM` לא נגעים בו; הפורט של הסוקר), ‏11.1, ‏(יב) |
| **B5** d-chart-1 בלי יחידות | 5.4 (`units.time` ברמות 1–2; ‏`graded ≥ 6`), ‏(ט4) |
| **B6** קרדיט על מה שלא נמדד | 11.2 (נקי → רמות 1–3 בלבד, בלי `own`), ‏6.4 ו־8.5 (מרמה 4 הסמן לא עוזר בקפיצות; ניווט ב־shadow מ־4), ‏O2, ‏O7, ‏O11 |
| S1 עקומות velocity | 7.5 (יחידות מכוילות לכל פד, מרכוז לכל כלי, `dyn:zone` לכל כלי, קטיעה), ‏7.8.4, ‏7.9 (`clip`), ‏(ט) |
| S2 סגנונות כקלט | 5.3, ‏10.1 (עמודת סגנונות), ‏10.3, ‏(ג2) |
| S3 ‏`ChordChart` | 2.1, ‏6.1 (`at`, ‏`showNow`, ‏`pageAt`, ‏`beats`, אריזה לפי span), ‏(י) |
| S4 הסיומת אחרי קפיצה | 5.2, ‏3.3, ‏(א), ‏(ב) |
| S5 עמודים | 6.4, ‏10.3, ‏O8, ‏(ג), ‏14.2 |
| S6 הכנות ותשובות | 7.1 (צד חופשי אחד), ‏9.1 (חלון של 2 פעמות מרמה 7), ‏7.2 ו־O18 (רמות 3–6), ‏7.8.3 |
| S7 ניחוש בפאנק | 7.2 (12 דמויות, 9 מ־12 בפאנק), ‏7.8.3 |
| S8 בסיס קצר | 7.1 (3–4 תיבות; אין 1–2), ‏10.3, ‏7.8.3, ‏7.10 |
| S9 הלהקה | D8, ‏5.6; ‏O16 הוכרעה |
| S10 סקירה ו־hands-free | 2.4, ‏5.4, ‏11.1 (`TakeReview`, ‏`Review`, ‏`share`, ‏`missLine`), ‏(ט4) |
| S11 לא מדיד | 7.3, ‏7.10 (סווינג בלי skip; ‏`time:drop` בהפסקות) |
| N1 אתרי ההתאמה | 5.3 |
| N2 ‏`drawTable` | 10.4 |
| N3 מספרי שורות | 10.4 |
| N4 הסימון "[לבדוק]" | 5.3 (`vyOf`) |
| N5 ‏`LEVEL_PLACEMENT` | 2.5, ‏5.4 |
| N6 ‏d-chart-10 | 10.1 (נושא לכל גרסה) |
| N7 גרסה 0 במבחן | 11.2 (הגרלה לפי תאריך) |
| N8 טבלת סבב 3 | סבב 3 למעלה |
