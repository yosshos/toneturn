# SPEC-DRUM-CHARTS: קריאת צ׳ארט מקצועית בתופים (v8)
Doc status: canonical — draft 8, after review round 6 and the owner decisions of 2026-12-05; not for build: professional drum-chart reading in the drums course: new family d-chart (d-chart-1…d-chart-12, rated above every prerequisite, non-swing pro levels before the big-band pair); one engine: charts drawn per take on the existing vyN draw table with the style set a function of the level, repeats and jumps through an extended performanceOrder, the page drawn in the shared ChordChart with drum cells and a ChartSign model shared with bass b-read-11; compileChart never sets the expected-note measures and replaces them with hit-stream measures, each with a defined unmeasurable outcome; every grading rule designed on ONE whole-take adversarial harness (real charts from the generator rules, shared baselines, a fixed cheat and reader library, worst case per level and style): pattern bars at levels 3-6 (figures on beats 1 and 3 and quarter rhythm bars, exact pattern, no stroke on an unwritten beat), from level 7 twelve figures one per bar with a limit that never comes from the baseline (at most 1 evidence cell outside the figure and one free side, 2 in a long count), a long-figure bar carries no crash outside the figure except on beat 1, funk graded on long figures only (owner question), short figures graded to one 8th with an 8th-exact unit in every chart (owner question), cross-bar set-ups excluded at every level, two pages from level 7, dynamics in the snare's calibrated range for every pad with a required one-time calibration (retry limit, fixed-velocity marker, cross-checked against the takes), the ceiling judged from the calibration with one retry, 127 the top value on every pad; band always plays the figures; cursor follows jumps only at levels 1-3; the level-test step d-chart-5 in its own one-rung strand; owner decisions 2026-12-05: the standard d-chart package, one-beat set-ups up to level 6 and two-beat from 7, a one-time ~30 s snare calibration with a fixed-velocity option, two pages from level 7 and the H-prime order with big band 11-12 only after the drums jazz course, the level-test chart stage credits levels 1-3 only, up to 30 unscored takes to learn the style, "you missed here" only after a 30-take deliberate-error check with at least 90% detection; the position cursor fades gradually (1-3 full, 4-6 not at decision points, 7+ none, 9+ read-ahead) with a short message when it fades and an accessible switch above the chart that brings it back; new shared features (a fading cue for notation reading in other courses) are piloted first in piano (2026-12-06)

טיוטה 7, 2026-12-04, **אחרי סבב סקירה 6** (סעיף 17). נבדק מול `redesign-v2` ב־`e510efd4` (`src/` לא השתנה מאז `fe06ff04`). **לא לבנייה** עד סבב סקירה נקי ([[spec-review-until-clean]]). הבקשה של הבעלים מ־2026-12-04: קריאת צ׳ארטים לתופים ברמה מקצועית.

**טיוטה 8, 2026-12-06: החלטות הבעלים מ־2026-12-05** (לא סבב סקירה; סעיף 15). הוכרעו O1–O5, ‏O7, ‏O8, ‏O10–O15, ‏O17, ‏O18, ‏O21 לפי ההמלצה, ו־**O2 בשינוי של הבעלים**: הסמן נעלם בהדרגה, עם הודעה ללומד ומתג נגיש שמחזיר אותו (6.4.1). **הערה לכל הקורסים** (Q31): פיצ׳ר משותף חדש נבדק קודם בקורס הפסנתר (6.4.2). המציינים שנשארו ריקים בטיוטה 7 מולאו מהטקסט של המסמך, או הוחלפו בשורת "פתוח". **פתוחות:** O6 (אישור), ‏O19, ‏O20, ‏O22, התג של 6.4.1. **לא לבנייה** עד סבב נקי.

**הערה על שורת הסטטוס:** `tests/specsIndex.test.ts` מתיר רק canonical / partly superseded / superseded / historical. לכן הסטטוס הוא canonical והמילה "draft" נמצאת בתיאור. המסמך **לא** מחייב בנייה.

**קלט:**
- **הקוד** (ב־`e2a48c5a`):
  - `src/ui/{DrumViews,DrillTake,Drills,RoadMap,ChordChart,TakeReview}.tsx`
  - `src/engine/{drumNotation,drumKit,drumAcoustic}.ts`, ‏`src/engine/piece/score.ts`
  - `src/engine/drills/{drumSong,drumJazz,drumMore,drumTop,drumTheory,drumAnalyze,drumChoke,drumProg,roadmap,timeline,progAnalyze,bandTimeline,events,review,ladder,analyze,channel,levelTest,testPlacement,notMeasured,generate,switchLines,chartCells,tendency,coach,bass,drums,types}.ts`
  - `src/engine/{levelPlacement,stageCPlacement,path,pathPrereq,progressModel,axes,courseSections,band,badgeCatalog,charts}.ts`, ‏`src/engine/offer/{gate,ownerEdges}.ts`
- **המסמכים:** SPEC-PROGRESS-MODEL v12.18 (PM), ‏SPEC-DAILY-ALLOCATION v16.6 (DA), ‏SPEC-LEVEL-TEST v2.12 (LT), ‏SPEC-SKILL-MAP v7 (SM), ‏SPEC-BADGES v13.9, ‏SPEC-DIAGNOSTIC-FEEDBACK v12.4 (DF); ‏SPEC-SCALE-SWITCHING v6.1 (טבלת ההגרלה, §4.2); ‏SPEC-COURSE-REGISTRY (**נקרא בלבד, לא שונה**); ‏SPEC-VOICE-PHONATION (תקדים ל־shadow).
- **מחקר:** מחקר רשת שנעשה למסמך, ובדיקת המקורות של הסוקר בסבב 1 (סעיף 16).
- **סימולציות** (7.8), בתיקייה `C:\Users\user\AppData\Local\Temp\claude\c436aed9916024df\57bda23e-51bd-4f86-ad22-8f0f9a6e9cb4\scratchpad\dc11\` (**רתמה אחת לכל הכללים**; בטיוטה 7 עם הספרייה של סבב 6):
  - `python -I harness.py 150 scan` (כל תת־קבוצה קבועה של מיקומים חוקיים; 3 הטובות לכל סגנון נכנסות להרצה הראשית), ואז `python -I harness.py 1000 e` (**הרתמה**, רמות 7+) ו־`python -I harness.py 4000 q` (רמות 3–6);
  - `python -I harness.py 1000 b2` עם `DC_B2=noans|unison`, ‏`DC_LONG=0.5`, ‏`DC_RH11=swing,swing2,ballad` (דיוק השמינית, O22; 7.8.4);
  - וריאנטים להשוואה: `DC_LONGRULE=0 DC_MIX=0` (פאנק של טיוטה 6), ‏`DC_FUNK=all`, ‏`DC_BUDGET_E=12,10,10` (O20), ‏`DC_MIX=0`, ‏`DC_QXE=0` (7.8.4);
  - `python -I dyn7.py 1500` (דינמיקה: בלי הוצאת פד בנגינה, כיול עם ניסיון חוזר ובדיקה מול הנגינות; 7.8.5);
  - `python -I summ.py <out>` מסכם כל פלט לשורה לכל מקרה; `python -I mk78.py` בונה את 7.8;
  - הסוקר הריץ את הרתמה של טיוטה 6 ב־`dc10\` וקיבל פלט זהה לבייט; האסטרטגיות שלו (`cheat6.py`) הן עכשיו חלק מ־`harness.py`;
  - מ־`dc7\` ללא שינוי: `python -I sim4.py 4000 max1 fillsonly` (Fill).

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
| D6 | **ראיה = סטייה מהגרוב של הלומד**, מול בסיס של **3 תיבות זמן** בדיוק. **דמות צריכה מכה**, ו**כל סוג ראיה מחוץ לדמות ולצד חופשי אחד נספר נגדה**. **הסף קבוע (1, או 2 בספירה ארוכה) ולעולם לא נלקח מהבסיס**: בסיס "רועש" לא מרחיב אותו (7.1) | סבבים 1–5 |
| D7 | **התאמת סגנון וניווט ב־shadow** עד בדיקה על הערכה של הבעלים (O3, ‏O11) | |
| D8 | **הלהקה תמיד מנגנת את הדמויות** (מרמה 3). החלטת הרכז, 2026-12-04: דמות אנסמבל היא המכה של הלהקה, והעתקה מאוחרת כבר נכשלת (7.8) | סבב 4, S9 |
| D9 | **צ׳ארט חדש בכל נגינה**, דרך טבלת ההגרלה הקיימת (`vyN`). המזהה נשאר; **קבוצת הסגנונות היא פונקציה של הרמה** (10.3) | אין מסלול לשנן; מנוע אחד; ‏`generate(spec)` נשאר טהור |
| D10 | **כל התוכן נוצר מכללים** | [[no-claude-composed-music]], ‏[[us-copyright-law]] |
| D11 | **אין שינוי** במשפחה קיימת, כולל מיקומי מבחן הרמה. זהב (14.1 (יב)) | |
| D12 | **כל מדד של d-chart נמדד מזרם המכות**, על **הרשת הכתובה** של האזור, עם שיבוץ לפי רציפות (7.3) | סבבים 2–3 |
| D13 | **מנוע אחד:** ‏`performanceOrder`, ‏`ChordChart`, ‏`ChartSign`, טבלת ההגרלה (5, ‏6, ‏10.4) | [[no-two-layers]] |
| D14 | **לכל כלל חדש יש תוצאה "לא מדיד"**, ונקבע מראש מה היא (7.10) | סבב 3, S2 |
| D15 | **רמות הרבעים (3–6) נשפטות לפי "תיבת דפוס"**: תיבת דמויות (פעמות 1 ו־3) או תיבת `rhythm` ברבעים (4 הפעמות), בדפוס מדויק, **בלי שום מכה בפעמה שלא כתובה**. הכנה שחוצה את קו התיבה לא נספרת בתיבה הקודמת (7.2) | סבבים 4–6 (B2, ‏X1, ‏X2; ‏B3) |
| D16 | **דינמיקה ביחידות של כיול הסנר לכל הפדים** (`velRange`, כמו הקוד היום); **כיול נדרש פעם אחת, בשער**, עם **מגבלת ניסיונות** ו**סמן "velocity קבוע"** שנבדק מול הנגינות; תקרה (`clip`) **מהכיול**, עם **ניסיון חוזר אחד** ובדיקה מול הנגינות; **127 הוא הערך העליון בכל פד**, ואף פד לא יוצא מהמדידה בגלל הנגינה (7.5) | סבבים 5–6 (X4, ‏S3; ‏B4, ‏S1–S3) |
| D17 | **בפאנק נשפטות רק דמויות ארוכות** (קראש), בכלל הדמות הארוכה (D19). דמויות קצרות בפאנק: shadow (O19) | סבבים 5–6 (X3, ‏B1) |
| D19 | **תיבת דמות ארוכה: אין קראש (E1/E1a) בשום תא מחוץ לדמות, חוץ מפעמה 1** (קראש של אות או נחיתה), גם לא בצד החופשי (7.1) | סבב 6, B1 |
| D20 | **דמות קצרה נשפטת בדיוק של שמינית אחת** (הצד החופשי מתיר מכת הכנה או תשובה בשמינית הסמוכה). **המיקום המדויק נשפט בדמויות ארוכות (D19) ובתאי `rhythm`**, ולכן **בכל צ׳ארט מרמה 7 יש יחידה מדויקת לשמינית** (O22) | סבב 6, B2 |
| D18 | **מרמה 7: שני עמודים, 12 דמויות, דמות אחת לתיבה** (O20). כל הדמויות הנשפטות של צ׳ארט באזורים של סגנון אחד | סבב 5, X3, ‏X5, ‏S8 |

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
  kind: 'time' | 'rhythm' | 'repeat1' | 'repeat2' | 'rest' | 'fill' | 'solo';   // no 'notes' cells in this version (round 6, N1)
  figures?: Figure[];
  rhythm?: { beat: number; dur: number }[];     // stemmed slashes (§7.2, graded as figures)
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

**תאי `rhythm`, ובלי תאי `notes` (סבב 6, N1):**
- **אין תאי `notes` (תופים כתובים בתוך הצ׳ארט) בגרסה הזו.** אף רמה לא צריכה אותם, ושורה כזו (‏StaffLine, ‏89–107 פיקסלים) שוברת את תקציב העמוד (6.3). תופים כתובים בתוך צ׳ארט הם גרסה עתידית, עם תקציב משלה.
- תא **`rhythm`** (סלאשים עם גבעול) **לא** הופך ל־ExpNote. הוא נשפט במודל הדמויות (7.2; סבב 4, B3): כל סלאש הוא דמות קצרה, וזמן רגיל לא עונה עליו.
- לכן **אתרי ההתאמה של `drumAnalyze` לא משתנים** (טיוטה 4 הוסיפה `anyOf`; בוטל). לידיעה (סבב 4, N1): רק ‏137 משווה מחלקות; ‏158 הוא חיפוש כלי שגוי, ו־170/182 בודקים זהות טום.
- **`figures` ו־`rhythm` לא נכנסים ל־`drill.notes`**, ולכן `drill.notes` של d-chart ריק.

**ב־`TakeMetrics.drum`:** `chart?: ChartMetrics` (5.4), ‏`readAhead?: boolean`, ‏`styleFit`, ‏`route` (shadow), ‏`setupShadow` (הכנות באזורי funk/samba), ‏`chartNotes?: ChartNote[]` (7.9).
- **הצ׳ארט שנוגן נשמר:** `withDraw` מקפיא את ההגרלה לנגינה (Drills.tsx:1638–1652), ו־`TakeTrace` כבר שומר `vy` לפריטים עם טבלת הגרלה (`vyOf`, ‏tendency.ts:188, ‏192) [R4]. ההיסטוריה משחזרת מזה את הצ׳ארט.

### 5.4 ‏`compileChart(spec, chart): Drill`, השמירות, והמטריקות שנשמרות
**משתמש ב:**
| חלק | מקור | הערה |
|---|---|---|
| `FormPlan` לפי האותיות בסדר הנגינה: סגנון הלהקה, ‏`tacet` בהפסקות, אקורדים. **בלי `groove` ובלי `fillBefore`** | `roadmap.ts` `applyForm` | אחרת `applyForm` יוצר `drill.drums` (‏106–113) |
| משקלים וטמפו | `timeline.ts` `withBarPlan` | |
| ספירה וקליק | `timeline.ts:334` `clickPlan` | |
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
| `goal.accentGap` | ‏E3 ביחידות של כיול הסנר (`velRange`, 7.1) |

**השמירות, כולן תחת `drill.drum.written`:**
| מקום | ב־d-chart |
|---|---|
| `exp` | **ריק** (אין תאי `notes`) |
| `hit` / `wrong` (‏487–488) | לא נקבעים (`exp` ריק) |
| התאמה וכלי שגוי (130–146, ‏150–167) | לא רצים (`exp` ריק) |
| `sd:*`, ‏`mean:*` (191–198) | לא נקבעים; הזמן נמדד ב־`time:*` (7.3) |
| `prog.form` ב־`withProg` (‏progAnalyze.ts:186) | `if (drill.form && !drill.drum?.written)` |
| `drumWhy` (‏608), ‏DF | מקרה לכל כלל חדש (11.1) |
| **`TakeMetrics.accuracy`** (‏569) | **= `ChartMetrics.passed / graded`** |
| **`TakeMetrics.nps`** | לא נקרא ב־d-chart |

**`ChartMetrics`** (ב־`TakeMetrics.drum.chart`):
```ts
interface ChartMetrics {
  units: { time: [number, number]; figures: [number, number]; figureBars: [number, number]; rhythm: [number, number];
           setups: [number, number]; fills: [number, number]; landings: [number, number];
           rests: [number, number] };   // [passed, graded]
  passed: number; graded: number;
}
```
**יחידה:**
- **`time`: תיבת זמן כתובה. רק ברמות 1–2** (סבב 4, B5), שבהן הנושא הוא לשמור על הזמן דרך מפת הדרך. תיבה עוברת כש־`time:voice` ו־`time:drop` עומדים בה, והאזור שלה עומד ב־`time:steady` (7.3). כך לכל צ׳ארט של d-chart-1 יש לפחות 8 יחידות.
- `figures`: דמות ens (רמות 7+). ‏`figureBars`: **תיבת דפוס** (רמות 3–6: תיבת דמויות או תיבת `rhythm` ברבעים, 7.2). ‏`rhythm`: תא `rhythm` בשמיניות (רמות 7+). ‏`setups`, ‏`fills`, ‏`landings`, ‏`rests`: לפי 7.6, ‏9.1.
- יחידה שלא נמדדה (7.10) לא נכנסת למכנה. **`chartGen` מבטיח `graded ≥ 6` בכל צ׳ארט** (מבחן (ג2)), ולכן `0/0` לא קורה. אם בכל זאת `graded = 0` (נגינה שנעצרה מוקדם), הנגינה היא void ולא נשמרות לה מטריקות (סבב 5, N4).
- **מעבר ראשון בלבד (סבב 5, S5):** כל דמות, תיבת דפוס, תא `rhythm` והכנה **כתובים** נשפטים **פעם אחת, במעבר הראשון** שלהם בסדר הנגינה. מעבר שני (חזרה, D.S./D.C.) נספר **רק** לניווט (shadow, 8) ולנחיתות. כך העתקה בשמיעה במעבר השני (הלהקה כבר ניגנה את הדמות, D8) לא נותנת כלום, והמספרים של 7.2 הם תיבות **כתובות**. מבחן (ג2).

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
figures?: { at: { playBar: number; beat: number; fig: Figure; graded: boolean }[]; mode: 'bar' | 'figure'; share: number };   // graded: first pass, graded style and class (7.2)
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
- **בחזרה** (D.S., ‏repeat) הלומד שמע את הקטע פעם אחת. לכן הדמויות נשפטות רק במעבר הראשון (5.4, סבב 5, S5).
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
| ‏`rhythm` ודמויות בשש-עשריות או בטריולות | 4 |

**גובה שורה** (פיקסלים ב־320 [calc]):
| חלק | גובה | מתי |
|---|---|---|
| R1: אות, סימנים, סגנון/טמפו, Fill/Solo | 13 (טקסט 11) | כל שורה; **26** כשבתא יש פריט שלא נכנס ברוחב התא |
| R2: דמויות (ראש 9, גבעול, ארטיקולציה) | 18 | שורה עם דמויות **או** עם תא `rhythm` |
| R3: הסלאשים | 26 | כל שורה |
| R4: דינמיקה | 8 | כל שורה |

- **R1:** ‏`chartGen` שם לכל היותר **2 פריטי R1 לתא**, ופריט ארוך מ־60 פיקסלים ב־11 פיקסלים מקבל span 2 או תת־שורה.
- **כל אות פותחת שורה**, והמקום שנשאר בשורה הקודמת נספר כמבוזבז.

### 6.3 עמודים ותקציב לכל רמה (סבב 5, X5)
- **במסך הנגינה ב־320×720:** פנוי ≈ 500 פיקסלים; רצועת אותיות 22 וריפוד 10 → **≈ 468 לשורות**. **4 span לשורה.**
- **ב־390×844:** ‏≈ 592 לשורות (‏468 + ‏124 פיקסלי הגובה הנוספים) ו־**5 span לשורה** [calc; נמדד ב־B5].
- **הכלל:** **לכל היותר 6 שורות בעמוד.** הגרוע ביותר: 6 שורות עם R2 (‏6 × 65) ועוד 2 שורות R1 כפולות (‏2 × 13) = **416 ≤ 468** (מרווח 52), ו־416 ≤ 592 ב־390. כל מסך תרגיל נכנס בלי גלילה ([[exercise-fits-one-screen]]).
- **התקציב לכל רמה** (תיבות כתובות; span לפי 6.2; "שורות" כולל שורה שנפתחת בכל אות):

| רמות | עמודים | תיבות | מה בתוכן (מינימום) | span | שורות לעמוד (320) | גובה מרבי לעמוד: 320 / 390 |
|---|---|---|---|---|---|---|
| 1–2 | 1 | 8–12 | זמן, `%`, ‏Fill, ‏p/f (mp/mf) | 8–12 | ≤ 5 (בלי R2) | 261 / 261 |
| 3 | 1 | 10–12 | **6 תיבות דפוס** (4 דמויות + 2 `rhythm` ברבעים, span 1), **3 תיבות בסיס**, ‏1–3 (Fill, ‏`%`, כניסה) | 10–12 | ≤ 5 | 351 / 351 |
| 4–6 | 1 | 12–16 | 6 תיבות דפוס, 3 בסיס, סימני מפת דרך (סיומות, הפסקות, ‏D.S./Coda) | 12–16 | ≤ 6 | 416 / 416 |
| 7–12 | **2** (V.S.) | **20–25** | **12 תיבות דמות** (span 2), **3 תאי `rhythm`** (span 2; רק באזורי rock, ‏pop ו־shuffle, צריך 2 מ־3; 7.2, ‏7.8.3), 3 בסיס לכל אזור עם יחידות (עד 6 בשני אזורים), ‏Solo/Fill/הפסקות | **35–40** (‏24 + 6 + ‏5–10 תיבות של span 1) | ≤ 6 | 416 / 416 |

- **התיבות וה־span קשורים (סבב 6, N2):** ‏12 תיבות דמות ו־3 תאי `rhythm` ב־span 2 הם 30 span; ‏5–10 תיבות נוספות (בסיס, כניסה, Solo, Fill, הפסקות) ב־span 1 נותנות 35–40 span ב־20–25 תיבות. ב־4 span לשורה ועם שורה לכל אות זה 10–12 שורות, כלומר ≤ 6 לעמוד. ‏`chartGen` קובע את שני המספרים יחד, ומבחן (י) בודק את שניהם.
- **למה שני עמודים מרמה 7** (סבב 5, X5): 12 דמויות בשמיניות הן 24 span בלבד; עם 3 תאי `rhythm`, ‏3 תיבות בסיס ו־"Solo" זה 33+ span, כלומר 9+ שורות. בעמוד אחד זה לא נכנס (טיוטה 5 נתנה 419–484 מתוך 468). עם שני עמודים יש 48 span (מינוס אותיות), ואין צורך בשתי דמויות בתיבה (O20).
- **אין דמות בתיבה הראשונה של עמוד 2** (הדף מתהפך ב־V.S. כשהלהקה מגיעה אליה).
- **מבחן (י):** כל צ׳ארט (12 × 3 × 20 הגרלות): ≤ 6 שורות בעמוד, סכום ≤ 416 ב־320, ורוחב שורה ≤ 4 span (5 ב־390).

### 6.4 הסמן, שמירת המקום והחלפת עמוד (סבב 4, B6, ‏S5)

| רמות | `cursor` | מה רואים | הניווט |
|---|---|---|---|
| 1–3 | `all` | פס על התא הכתוב הנוכחי, **כולל חזרות וקפיצות** | **לא נמדד** (הסמן מראה את הדרך; 7.9) |
| 4–6 | `linear` | פס על התא הנוכחי **רק בנגינה רציפה**. **בכל נקודת החלטה** (סוף חזרה, תחילת voltas, ‏D.S./D.C., ‏To Coda, ‏Fine) **הפס נעלם**, וחוזר רק על ה־1 של **האות הראשונה שמתחילה לפחות 2 תיבות אחרי תיבת היעד** (סבב 5, S9). אם אין אות כזו, הוא לא חוזר עד הסוף | **הלומד מוצא את הדרך בעצמו.** נמדד ב־shadow (8.5) |
| 7–12 | `none` | נקודת פעמה ומונה פעמות. **לא פס, לא הבזק אות** | נמדד ב־shadow |

- **למה 4–6 בלי עזרה בקפיצות** (סבב 4, B6): הנושא של רמות 4–6 הוא סימני מפת הדרך (סיומות, הפסקות בספירה, ‏D.S./Coda, אותיות). סמן שעוקב אחרי הקפיצות עושה את העבודה במקום הלומד. ב־`linear` הסמן מלווה את הקריאה הרציפה, אבל את ההחלטה הלומד מקבל לבד.
- **עוגנים אחרי שהפס חוזר לא נספרים** לניווט (8.3), כי הפס כבר הראה את המקום.
- **למה לא "האות הבאה"** (סבב 5, S9): Segno, ‏Coda ותחילת חזרה יושבים בדרך כלל על אות. פס שחוזר על ה־1 של היעד מראה את היעד, וחלון ההחלטה (8.3) נשאר ריק. עכשיו **כל חלון ≥ 2 תיבות** (מבחן (ג)).
- **ספירה, קליק ורמז "עכשיו" בכל הרמות** ([[timing-cue-always]]).
- **קריאה קדימה** (מרמה 9): מתג לכל נגינה; ההעדפה במכשיר (`chartReadAhead`), הערך ב־`TakeMetrics.drum.readAhead`. **לא משנה קרדיט** (O2).
- **עמודים (7–12; סבב 4, S5; סבב 5, X5):**
  - **`chartGen` שם כל קפיצה ואת היעד שלה באותו עמוד** (segno ו־D.S., ‏To Coda ו־Coda). ‏D.C. לא נכתב בצ׳ארט של שני עמודים (היעד שלו תמיד בעמוד 1); משתמשים ב־D.S.
  - לכן **הדף מתהפך רק קדימה, ב־V.S.**, כשהלהקה מגיעה לתיבה הראשונה של עמוד 2. ההחלפה לא מגלה שום החלטת ניווט.
  - מבחן (ג): בכל צ׳ארט של 8–12, לכל `Route` שגוי, ההחלטה וחלון ההתפצלות (8.3) נמצאים בעמוד אחד, ואין החלפת עמוד בתוכם.

#### 6.4.1 הסמן נעלם בהדרגה, ומתג שמחזיר אותו (O2, החלטת הבעלים 2026-12-05)
- **השלבים** (הטבלה למעלה, ללא שינוי): ‏1–3 סמן מלא; ‏4–6 הסמן מלווה נגינה רציפה **ונעלם בכל נקודת החלטה**; ‏7+ בלי סמן; ‏9+ קריאה קדימה.
- **הודעה כשהסמן נחלש:** בתדריך של הנגינה הראשונה ברמה 4 ("מכאן הסמן לא עוזר בקפיצות ובחזרות: מצאו את הדרך לבד") וברמה 7 ("מכאן אין סמן. המתג מעל הצ׳ארט מחזיר אותו"). שורה אחת, פעם אחת לכל מעבר ([[brief-before-task]], [[compact-questions-feedback]]); נשמר ב־`chartCursorNotice` במכשיר.
- **המתג:** מתג קטן ומסודר **ברצועת האותיות** מעל הצ׳ארט, כך שאין גובה נוסף (6.3: הרצועה כבר בתקציב) ואין גלילה. ‏`role="switch"`, ‏`aria-checked`, תווית "הצגת סמן מיקום" / "Show position cursor", מקלדת ופוקוס גלוי, אזור לחיצה של 44×44 גם כשהסמל קטן ([[minimal-app-buttons]]), ניגודיות לפי [[readable-contrast]]. ההעדפה במכשיר (`chartCursorPin`, כמו `chartReadAhead`), כי מי שצריך אותה לנגישות לא צריך להפעיל אותה בכל נגינה.
- **מה המתג עושה:** `cursor` = ‏`all` (כמו ברמות 1–3) בכל רמה. **הנגינה נמדדת כרגיל** (דמויות, ‏`rhythm`, זמן, דינמיקה), חוץ מהניווט, שלא נמדד בה (כמו 1–3; 7.9), עם השורה "הניווט לא נמדד: הסמן הופעל". כל עוד הניווט ב־shadow (O11) זה לא משנה שום קרדיט. **אחרי שהניווט חי:** נגינה עם המתג לא נספרת כראיה לניווט, וכל השאר נספר.
- **תג (אפשרות, לא הוחלט):** "נגינה נקייה ראשונה בלי סמן" (רמה 7+, המתג כבוי). תג חדש דורש שורה ב־SPEC-BADGES (70 תגים נמדדים, [[badge-decisions]]), ולכן **פתוח** לבעלים יחד עם הנוסח.
- **במבחן הרמה:** השלב d-chart-5 מזכה רק ברמות 1–3, שבהן הסמן מלא ממילא, והניווט לא מזכה; המתג מוצג ולא משנה קרדיט.
- **סתירה בנוסח השאלה (לבירור):** השאלה בלוח (25r) תיארה את רמות 4–6 כ"הסמן מופיע רק בנקודות ההחלטה". המנגנון במסמך הפוך (הסמן מלווה נגינה רציפה **ונעלם** בנקודות ההחלטה; 6.4, סבב 4, B6), כי סמן בנקודת ההחלטה עושה את העבודה במקום הלומד. המסמך שומר את המנגנון של 6.4; **לאשר עם הבעלים במילים פשוטות.**

#### 6.4.2 הערה לכל הקורסים: רמז שנעלם, ופיילוט בפסנתר (Q31)
- **הרעיון** (סמן או רמז שנחלש עם הרמה, הודעה כשהוא נחלש, מתג נגיש שמחזיר אותו) **יכול לחול גם על קריאה מתווים בקורסים אחרים** (פסנתר, גיטרה, בס, קול).
- **כלל של הבעלים: פיצ׳ר משותף חדש נבדק קודם בקורס הפסנתר**, כי שם הבעלים הבודק האמין ביותר. לכן: אם המתג וההודעה נבנים כרכיב משותף, **הגרסה הראשונה שלו יוצאת בקריאת תווים בפסנתר**, ו־d-chart מפעיל אותו אחרי הפיילוט. רמות הסמן של d-chart (`all` / ‏`linear` / ‏`none`) נשארות של התופים.
- **פתוח:** איזה מסך בפסנתר נושא את הפיילוט (מאמן היצירות, תרגילי הקריאה), ומה נמדד בו. שייך למסמך של קריאת התווים בפסנתר, לא לכאן.

### 6.5 מסך הסקירה
- **2 שורות צ׳ארט ב־320×720, ‏3 ב־390×844** [R2].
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

**קו הבסיס** לכל תא ברשת:
- **3 תיבות זמן בדיוק מאותו אזור**, הקרובות ביותר לתיבה הנשפטת (בלי תיבות דמות, `rhythm`, Fill או הפסקה, **ובלי תיבה שיש בה צד חופשי של דמות שכנה**; סבב 5, S2; **בכל הרמות**, סבב 6, B3). **אין בסיס של 1–2 תיבות, ולא של 4** (בסיס של 4 ברוב 2 מ־4 הכשיל קורא "רועש" ב־7–10% במקום 3–5%, ולא שיפר דבר; 7.8.4).
- **רוב:** כלי שייך לבסיס בתא אם נוגן שם (בלי רפאים) בלפחות 2 מ־3 התיבות.
- **הבסיס רק מגדיר מה נחשב ראיה.** הוא **לא** קובע את הסף (למטה). בטיוטה 5 הסף היה "המקסימום של הלומד + 1", ולומד שניגן מכות אקראיות בתיבות הזמן הרחיב אותו: `noisyspray` עבר ב־21–28% מהנגינות (סבב 5, X3).
- **`chartGen` מבטיח** 3 תיבות זמן לפחות באזור של כל יחידה נשפטת (מבחן (ג2)). אם בכל זאת יש פחות (נגינה שנעצרה), היחידה לא נשפטת (לא במכנה) ונכתבת ב־shadow.

**סוגי ראיה בתא p** (מול הבסיס של אותו תא):
| # | ראיה |
|---|---|
| E1 | קראש, כשבבסיס אין קראש ב־p |
| E1a | **הדגשת קראש** (סבב 5, S1): **רק באזור שקול הזמן שלו קראש** (רכיבה על קראש). מכת קראש שגבוהה מחציון הקראש בבסיס ב־p ב־0.5 לפחות ביחידות מכוילות |
| E2 | **מכת יד** (סנר, רים, טום) בכלי שאין בבסיס ב־p |
| E2u | **קיק ויד יחד** ב־p, כשבבסיס אין שניהם יחד |
| E3 | **מכת יד או קיק** (לא מצילות ולא היי־האט), שגבוהה מחציון הבסיס של אותו כלי ב־p ב־**0.5 לפחות ביחידות מכוילות** |
| E4 | קול הזמן חסר ב־p, כשבבסיס הוא שם |
| E4k | ‏E4 **ועמו מכת קיק** ב־p |

**יחידות מכוילות (סבב 5, X4, ‏N2, ‏N5):** `x = (vel − soft) / (loud − soft)` מ־**`velRange(kit, voice)`** (‏drumKit.ts:150), כלומר מהכיול של הפד אם יש, **אחרת מכיול הסנר**. היום רק הסנר מכויל (`VelStep`, ‏DrumViews.tsx:829, ‏965–1010), ולכן **כל הפדים נמדדים בטווח של הסנר**. ‏d-chart דורש כיול סנר (7.5); בלי כיול, ‏E3 ו־E1a כבויים והשורה `noVel`.

**דמות ברמות 7+ (`STROKE`):** ‏E1, ‏E1a, ‏E2, ‏E2u, ‏E3 או E4k. **E4 לבד לא עונה על דמות.** (ברמות 3–6 E4k לא נחשב, 7.2.)

**כלל הספציפיות לתיבת דמות (רמות 7+; סבב 5, X3):**
- **הספירה `k`:** מספר התאים בתיבה, **מחוץ לדמות ולצד חופשי אחד**, שיש בהם **ראיה מכל סוג** (E1, ‏E1a, ‏E2, ‏E2u, ‏E3, ‏E4).
- **צד חופשי אחד לתיבה:** **הכנה** (עד 2 פעמות לפני הדמות) **או** **תשובה** (עד פעמה אחת אחריה). הכלל נבדק פעם עם כל צד, ועובר אם אחד מהם עובר.
- **הסף קבוע:** `k ≤ 1`; ‏**`k ≤ 2`** כשנספרים **10 תאים או יותר מתוך 16** (‏7 או יותר מתוך 12). **הסף לא תלוי בבסיס**, ולכן אי אפשר להרחיב אותו בנגינה "רועשת" של תיבות הזמן. הספירה הארוכה קיימת כי בתיבה עם הרבה תאים נספרים (דמות מוקדמת עם תשובה) העיטורים הטבעיים של הגרוב מגיעים ל־2.
- **צד חופשי שחוצה את קו התיבה** (סבב 5, S2): הכנה לדמות על 1 או על ה"וְ" של 1 יושבת בסוף התיבה הקודמת; תשובה לדמות על ה"וְ" של 4 יושבת בתחילת התיבה הבאה. **תאי הצד החופשי של דמות שכנה לא נספרים** בתיבה שבה הם יושבים (תיבת דמות, תיבת `rhythm` או תיבת זמן), ותיבת זמן כזו **לא משמשת בסיס**. **ברמות 3–6 אותו דבר** להכנה של פעמה אחת לפני פעמה כתובה על 1 (7.2, תנאי 3; סבב 6, B3).
- **תיבת דמות ארוכה (D19; סבב 6, B1):** **אין ראיה מסוג E1 או E1a בשום תא מחוץ לדמות**, גם לא בצד החופשי, **חוץ מפעמה 1** (קראש של תחילת אות, או נחיתה אחרי Fill, 7.6). קורא לא מכה בקראש בהכנה, והגרובים לא מכים בו (ברכיבה על קראש, רק **הדגשה** E1a נספרת), ולכן הכלל לא עולה לקורא כלום. בלי הכלל, דפוס **קבוע** של קראש וקיק על 4 מיקומים עבר ב־14–18% מהנגינות בפאנק, וקראש שמרוח על הפעמה ועל ה"וְ" שלה עבר תמיד (סבב 6, 7.8.4). בלי החריג של פעמה 1, קורא שמכה קראש על ה־1 של אות נכשל ב־35–50% מהדמויות.
- **דמות נחשבת** רק אם יש לה `STROKE` וגם `k` בתיבה שלה בתוך הסף (ובתיבה ארוכה, גם הכלל שלמעלה).
- **דיוק של דמות קצרה (D20; סבב 6, B2):** **דמות קצרה נשפטת בדיוק של שמינית אחת**, לא יותר. הצד החופשי מתיר מכת הכנה או תשובה בשמינית הסמוכה, ולכן לומד שמכה על הפעמה **ועל ה"וְ" שלה** (`smear2`) עובר דמות קצרה בשני המקרים. **אין כלל שמפריד אותו מקורא שמכין או עונה** (7.8.4: כל כלל שנבדק נשבר באחד מהם). לכן **השמינית המדויקת נשפטת בדמויות ארוכות** (D19: קראש שני נספר) **ובתאי `rhythm`**, ו**בכל צ׳ארט מרמה 7 יש יחידה כזו שהנגינה צריכה לעבור** (7.2, ‏O22). התדריך של רמה 7 לא מבטיח יותר מזה, ושבב הדמויות בסקירה אומר "דמויות" ולא "מיקום מדויק".
- **פאנק (D17, ‏O19):** באזור funk נשפטות **רק דמויות ארוכות**: ‏E1 בתא **ועמו קיק או סנר**, **והכלל של תיבה ארוכה** (אין קראש מחוץ לדמות חוץ מפעמה 1). **זה כל כלל התיבה בפאנק**: אין ספירת `k` נוספת, כי העיטורים והרפאים של גרוב פאנק "רועשים" באותה צפיפות כמו ריסוס, ובשום סף אין גם קורא שעובר וגם מרסס שנכשל (7.8.4). דמויות קצרות בפאנק מוצגות, מנוגנות על ידי הלהקה, ונכתבות ב־shadow (`figShadow`).
- **שורת המשוב:** "תיבה 12: ניגנתם מכות לפני הדמות וגם אחריה. הכנה או תשובה, לא שתיהן." / "תיבה 12: עצרתם את ההיי־האט כל התיבה, ולא את הדמות על ה'וְ' של 2." התדריך של רמות 3 ו־7 אומר את זה מראש.

### 7.2 דמויות, תאי `rhythm`, ומספרן

**רמות 3–6: "תיבות דפוס", ברבעים (D15; סבב 4, B2; סבב 5, X1, ‏X2):**
- **שני סוגים:**
  - **תיבת דמויות:** דמות על פעמה 1, על 3, או על שתיהן (שליש כל אחד). קצרה (סנר וקיק) או ארוכה (קראש וקיק).
  - **תיבת `rhythm` ברבעים:** סלאשים עם גבעול על **2 או 3 מ־4 הפעמות** (סבב 5, X2; לא "3–5 שמיניות" ולא "לפחות אחת לא על הפעמה").
- **הפעמות המועמדות:** 1 ו־3 בתיבת דמויות; כל 4 הפעמות בתיבת `rhythm`.
- **התיבה עוברת** כש:
  1. **בכל פעמה כתובה** יש מכה: בתיבת דמויות **E1, ‏E2, ‏E2u או E3**; בתיבת `rhythm` **E2, ‏E2u או E3**. **E4k לא נחשב** ברמות האלה (סבב 5, X1: השמטת היי־האט על 1 ו־3, כשהקיק כבר שם בגרוב, עברה 97–99.7% מהתיבות).
  2. **בפעמה מועמדת שלא כתובה אין אף אחד מ־E1, ‏E2, ‏E2u, ‏E3.** בלי סף. (סבב 5, X1: גם `launder`, סנר רך על 1 ו־3 בתיבות הזמן ואז חזק בתיבות הדמות, נעצר כאן.)
  3. **בשאר התאים** (חוץ מהפעמות המועמדות, פעמה אחת לפני כל פעמה כתובה, **ופעמה 4 כשבתיבת הדפוס הבאה כתובה פעמה 1**): ראיה מכל סוג **בשני תאים לכל היותר**. ההכנה לפעמה 1 יושבת על פעמה 4 של התיבה הקודמת, ובלי החריג הזה `setup1` נכשל בחלק מהנגינות ברוק (**פתוח:** המספר לא נכתב בטיוטה 7; להריץ שוב `python -I harness.py 4000 q` בלי החריג ולכתוב אותו כאן) (סבב 6, B3; 7.8.4). תיבת זמן שיש בה הכנה כזו לא משמשת בסיס (7.1).
- **התדריך של רמה 3:** "הדמות היא מכה של סנר וקיק (או קראש וקיק). עצירת היי־האט עם הקיק לבד לא מספיקה ברמות האלה". זה החריג ל־O15 ברמות 3–6.
- **הכנה ברמות 3–6 היא של פעמה אחת לכל היותר** (O18, הוחלט 2026-12-05): הכנה של 2 פעמות לדמות על 3 מנגנת על פעמה 1, ושם היא לא נבדלת מניחוש (`setup2` נכשל ב־83.7%–90.4% מהנגינות, 7.8.3).
- **רק באזורי rock, ‏pop ו־shuffle.**
- **מספר:** **6 תיבות דפוס כתובות** בכל צ׳ארט מרמה 3, **מהן 2 לפחות `rhythm`** (רמה 3: בדיוק 4 דמויות ו־2 `rhythm`); עוברים **5 מ־6**.

**רמות 7–12: דמויות בשמיניות, לפי דמות:**
- **המיקומים החוקיים (סבב 5, X3, ‏S4; אותה קבוצה ברתמה):**
  | סגנון | רשת | מיקומים (תאים) | במילים |
  |---|---|---|---|
  | rock, ‏pop, ‏funk | 16 | 0, 2, 6, 8, 10, 14 | כל שמינית חוץ מ־2 ו־4 |
  | halftime | 16 | 0, 2, 4, 6, 10, 12, 14 | כל שמינית חוץ מ־3 (הבקביט) |
  | shuffle, ‏swing, ‏swing2, ‏ballad | 12 | 0, 2, 5, 6, 8, 11 | פעמות ו"וְ" מסווינגים, חוץ מ־2 ו־4 |
  | onedrop | 12 | 0, 2, 3, 5, 8, 9, 11 | כל הפעמות וה"וְ" חוץ מ־3 |
- **בלי דמות נשפטת על הבקביט, ובלי "קיק נפוץ"** (הביטוי בוטל). דמויות בשמיניות **נכתבות כשמיניות** גם בסווינג (span 2). **דמויות בטריולה אמיתית** (החלק האמצעי) **ובשש-עשריות** לא נשפטות (shadow).
- **bossa ו־samba:** דמויות **לא נשפטות** (shadow; סבב 5, S4). הגרוב שלהן הוא דפוס של **2 תיבות** (קלאבה, ‏`drumStyles.ts:150–156`), ובסיס של 3 תיבות לא מכיל את שני החצאים. בסיס לפי פאזה הוא עבודה עתידית.
- **מספר:** **12 דמויות ens, דמות אחת לתיבה** (D18, ‏O20). עוברים **10 מ־12**, בכל סגנון (גם בפאנק, שבו כולן ארוכות).
- **סגנון אחד לצ׳ארט (סבב 5, S8):** כל הדמויות הנשפטות של צ׳ארט באזורים של **סגנון אחד** מקבוצת הרמה. לכן הסף לא תלוי בתערובת. אזורים בסגנונות אחרים מקבלים רק דמויות section ועוגני ניווט (8.1).

| דמות | עוברת אם | נבדק גם |
|---|---|---|
| ens ארוכה | E1 (או **E1a** ברכיבה על קראש) **וקיק או סנר בתא**, **וספציפיות**, **ואין קראש מחוץ לדמות חוץ מפעמה 1** (D19) | — |
| ens קצרה | `STROKE`, **וספציפיות**. **דיוק: שמינית אחת** (D20) | חנק: בערכה ששולחת חנק, חנוק = עובר, פתוח = נכשל; בלי נתוני חנק → `choke` (7.9) |
| ens מודגשת | כמו למעלה, ו־E3 כשפעיל | |
| section | **רק כישלון, לא במכנה:** קראש או הפסקת זמן = שורת כישלון | הקצב שלה לא נמדד (7.9) |

**תאי `rhythm` ברמות 7+ (שמיניות):**
- דפוס של 3–5 שמיניות, לפחות אחת לא על הפעמה.
- **כל סלאש** צריך E2, ‏E2u או E3. **קול הזמן לא עונה על סלאש.**
- **שאר התאים:** ראיה מסוג E1, ‏E1a, ‏E2, ‏E2u או E3 **בתוך אותו סף קבוע** (1, או 2 בספירה ארוכה). תאי צד חופשי של דמות שכנה לא נספרים.
- **מספר:** **3 תאי `rhythm`** בכל צ׳ארט מרמה 7, רק באזורי rock, ‏pop ו־shuffle; עוברים **2 מ־3** (7.8.1, ‏7.8.3). בסגנונות האחרים אין תאי `rhythm` נשפטים.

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

### 7.4 חתימות הסגנון (shadow, O3; הוחלט 2026-12-05: עד 30 נגינות בלי ציון)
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

### 7.5 דינמיקה ביחידות של כיול הסנר (D16; סבב 5, X4, ‏S3)
- **מה הקוד שומר:** ‏`VelStep` מכייל **רק את הסנר** ושומר `vel: { ...kit.vel, snare: r }` (‏DrumViews.tsx:829, ‏965–1010). ‏`velRange` נותן לכל פד את הטווח שלו, **אחרת את של הסנר**, ואחרת `DEFAULT_VEL` (‏drumKit.ts:150).
- **היחידות:** כל מכה עוברת ל־`x = (vel − soft) / (loud − soft)` מ־**`velRange(kit, voice)`**, כמו `inDynBand` היום (‏drumKit.ts:161). בפועל: **הטווח של הסנר לכל הפדים**. אין יחס velocity מוחלט. אם בעתיד יכוילו פדים נוספים, הם ייכנסו לבד דרך `velRange`.
- **כיול נדרש, פעם אחת, בשער (O21, הוחלט 2026-12-05; סבב 6, S1):** לפני הנגינה הראשונה של d-chart (מרמה 1: יש בה אזורי p/f), כש־`kit.vel?.snare` חסר **וגם** `kit.velFixed` לא קיים, **עמוד השער מריץ את `VelStep`** (8 רכות ו־8 חזקות על הסנר, ≈ 30 שניות). מי שעבר "הגדרה מהירה" בלי כיול פוגש אותו כאן, פעם אחת.
  - **מה משתנה ב־`VelStep`** (היום הוא לא מיוצא, וחוזר על עצמו בלי סוף כש־`calibrateVel` מחזיר null; ‏null מגיע רק מכפתור "דילוג", ‏DrumViews.tsx:965–1010): הוא **מיוצא**, עם שני props רשות: **`noSkip`** (מסתיר את "דילוג") ו־**`maxTries`** (בשער: 2). **אחרי 2 סבבים שנכשלו** (`loud − soft < 12`) הוא מחזיר תוצאת **"velocity קבוע"**, ונשמר הסמן **`kit.velFixed = true`**. ‏d-chart קורא אותו כ־`noVel`: ‏`dyn:*`, ‏E3 ו־E1a לא נבדקים (7.9). **אין לולאה בלי סוף**, ולומד עם פד שלא חש בעוצמה לא נתקע. **בלי ה־props, `VelStep` (באשף הערכה) זהה לבייט.**
  - **הסמן לא יכול להיות דרך לברוח (סבב 6, S1):** מי שמנגן בכוונה אותה עוצמה ב"רך" וב"חזק" פעמיים היה מכבה את הדינמיקה לכל הקורס. לכן **כל נגינה של d-chart בודקת את הסמן:** אם ה־IQR של ה־velocity של הסנר בנגינה **≥ 20**, הפד כן חש בעוצמה; **הסמן מתבטל**, והשער מריץ את `VelStep` שוב לפני הנגינה הבאה. הנגינה עצמה נשמרת עם `noVel`.
  - **כיול "רך" בכוונה** (חזק = בינוני) הוא לא בריחה: המכות האמיתיות ממופות מעל f, ולכן אזורי p ודימינואנדו נכשלים.
- **תקרה (`clip`) נקבעת מהכיול, עם ניסיון חוזר ובדיקה מול הנגינות (סבב 6, S3):**
  - **ההנחיה** בשלב החזק: "חזק, לא הכי חזק שלכם" (היום "Now 8 loud strokes", ‏DrumViews.tsx:658; מפתח חדש, רק בשער).
  - **`loud ≥ 125`** (חצי מהמכות החזקות לפחות ב־127) → **ניסיון אחד נוסף** עם אותה הנחיה מודגשת. **רק אם גם הוא רווי**, נשמר `clip`: ‏`dyn:*` לא נמדדים, והשורה `clip` מבקשת להוריד את הרגישות. **כרטיס הערכה מראה `clip` עם כפתור "לכייל מחדש".**
  - **בדיקה מול הנגינות:** אם בנגינה של d-chart **חציון ה־velocity של הסנר ≤ 110 ופחות מ־10% מהמכות ב־127**, הפד לא רווי בנגינה; **`clip` מתבטל** והשער מכייל שוב לפני הנגינה הבאה. כך מכה אחת חזקה מדי בכיול לא מכבה את הדינמיקה לכל הקורס.
  - **בכיול שלא רווי, 127 בנגינה הוא פשוט הערך העליון, בכל פד**: מי שמכה הכול ב־127 נכשל באזור p ובשעון החול (7.8.5), ולא "לא נמדד" (סבב 5, S3).
- **אף פד לא יוצא מהמדידה בגלל הנגינה (סבב 6, B4).** טיוטה 6 הוציאה פד שיותר מ־30% מהמכות שלו ב־127. אז היי־האט חזק (או היי־האט וקיק) השאיר באזור של 2 תיבות רק את הסנר של הבקביט, פחות מ־12 מכות, והנגינה השטוחה הפכה ל"לא נמדד" ב־94–100% מהמקרים. בלי ההוצאה, 127 הוא הערך העליון בכל פד, וההכאה הזו **נכשלת** (7.8.5).
- **שלוש רצועות** (`p | mf | f`): ‏pp, p → p; ‏mp, mf → mf; ‏f, ff → f.
- **המכות:** כל המכות באזור **חוץ מרפאים ומ־`hhPedal`**, בלי חלונות דמות, הכנה ו־Fill. **כל הכלים יחד** (היי־האט, רייד, קיק, סנר), ולכן יש מספיק מכות גם באזור של 2 תיבות.
- **`dyn:zone`:** **לכל כלי בנפרד**: חציון `x` של הכלי בכל אחד משני האזורים הסמוכים. בין אזורים עם רצועה שונה, **חציון ההפרשים על הכלים המשותפים ≥ 0.15** בכיוון הנכון. כלי שמופיע רק באזור אחד לא נכנס.
- **`dyn:hairpin`:**
  - **ממרכזים לכל כלי:** מכל `x` מחסירים את חציון `x` של אותו כלי בטווח השעון.
  - **עובר אם:** ‏Spearman בין הזמן לבין `x` הממורכז **≥ 0.5** (בקרשנדו; ‏≤ −0.5 בדימינואנדו), **וגם** חציון שתי הפעמות האחרונות פחות חציון שתי הראשונות **≥ 0.15** (≤ −0.15).
  - **אורך:** לפחות 2 תיבות ב־rock/pop/funk, ‏**4 תיבות** בסווינג, שאפל ובלדה. ‏**`chartGen` כותב שעון חול רק בין p ל־f.**
- **מעט מדי מכות = לא נמדד, אף פעם לא כישלון** (סבב 5, X4): טווח או אזור עם **פחות מ־6 פעמות עם מכות או פחות מ־12 מכות** → הכלל לא נבדק, והשורה `noDyn` (7.9).
- **sfz:** ‏E3 בתא (כש־E3 פעיל; אחרת `noVel`).
- **המספרים** (7.8.5): **פתוח.** הטבלה של 7.8.5 היא ההרצה של `dyn6.py`, עם הוצאת פד רווי ש־D16 ביטל; המספרים של `dyn7.py` (בלי הוצאת פד, עם ניסיון חוזר ובדיקה מול הנגינות) לא נכתבו. עד שייכתבו, מ־dyn6: קרשנדו נכון נכשל ב־≤ 1.1%, שטוח עובר ב־≤ 1.0% (שעון) וב־≤ 3.4% (אזור), והכאה ב־127 לא עוברת אף פעם.

### 7.6 Fill, ‏Solo, הפסקות ונחיתות
- **Fill:** אחד מהשניים:
  - **לפחות 5 מכות יד חדשות** (בלי רפאים) בתיבה;
  - **פעמה שקול הזמן "נמסר לידיים":** בפעמה אחת, כל התאים שבהם הבסיס מנגן את קול הזמן ריקים ממנו, **וגם** לפחות `תאים לפעמה − 1` מכות יד חדשות באותה פעמה.
  - **פעמה שקטה לבד לא Fill.**
- **Solo N:** לפחות 2 מכות לתיבה (בלי `hhPedal`).
- **הפסקה (`rest`):** לכל היותר מכה אחת לתיבה, **בלי לספור רפאים ו־`hhPedal`**.
- **נחיתה** (`landing:chart`): אחרי Fill, ‏Solo וביציאה מהפסקה: בתא של ה־1, **קראש ועמו קיק או סנר**.

### 7.7 ה־verdict
- **clean:** כל הכללים הפעילים עומדים: ‏`figures`/`figureBars`, ‏`rhythm`, ‏`setups`, ‏`fills`, ‏`rests`, ‏`landing:chart`, ‏`time:*`, ו־`dyn:*` כשנמדד.
- **almost / not:** לפי חוק ה־25% הקיים.
- **כשהניווט ב־shadow ויש סדרת כישלונות:** עד 2 שורות ("מתיבה 17 הדמויות לא תואמות את הצ׳ארט", ושורת הכלל הראשון). **שום טענה על המסלול** כל עוד `route.live` כבוי.

### 7.8 הרתמה: מה נמדד, ומה היעד (סבב 5)

#### 7.8.1 הרתמה (`harness.py`)
**שינוי התהליך (סבב 5):** כל כלל של 7.1–7.2 ו־9.1 תוכנן ונבדק על **רתמה אחת**, ולא על שיעור לדמות כפול בינום:
- **נגינה = צ׳ארט אמיתי מכללי המחולל (10.3):** המיקומים החוקיים של הסגנון (טבלת 7.2), מספרי היחידות של הרמה (12 דמויות אחת לתיבה, 3 תאי `rhythm`, 6 הכנות מפעמה 3; ברמות 3–6: 4 תיבות דמויות ו־2 `rhythm` ברבעים), יחידות ברצפים של עד 3, **בסיס משותף של 3 תיבות זמן** לכל היחידות של האזור, והכנות שחוצות את קו התיבה אל היחידה הקודמת (S2).
- **האסטרטגיה חלה על כל הנגינה**, והנגינה עוברת רק אם **כל היחידות הנשפטות** עוברות (דמויות, `rhythm`, הכנות). בפאנק נשפטות רק הדמויות.
- **הגרובים** (9 סגנונות): rock (גם pop) ו־funk ו־swing של sim4 ללא שינוי; **rock ברכיבה על קראש**; **halftime** (סנר על 3; ‏drumGroove.ts:25); **shuffle** (רשת 12, היי־האט על הפעמות וה־skip); **swing2** (רייד ברבעים); **ballad** (רייד ברבעים, skip בחצי מהפעמות, קומפינג רך); **onedrop** (רשת 12, רים וקיק על 3 בלבד). כולם עם עיטורים אקראיים, השמטות קול זמן ווריאציות קיק.
- **ריצוד** גאוסי ושיבוץ לתא הקרוב. היעד ב־SD של השלב בטמפו העליון (רמות 3–6: ‏25 עד ♩110–120, ‏16 עד ♩140; רמות 7+: ‏16 ו־11). **SD 20 ו־25 ברמות 7+ הם מקרי לחץ** (מסומנים): לומד כזה נכשל ממילא ב־`time:steady` של השלב.
- **E3** ברתמה: ‏+35 velocity מעל החציון = **0.5 יחידות** בכיול 40/110 (סבב 5, N5). אזור p: כל ה־velocity × 0.6.
- **הקוראים:** `readerSK` (סנר וקיק על הדמות, בלי הכנה); ‏`setup1` (הכנה קצרה); ‏`setup2` (הכנה של 2 פעמות בשמיניות, חוצה תיבה כשצריך); ‏`fillafter` (3 מכות טום אחרי הדמות); בתאי `rhythm` הקורא מנגן סנר וקיק על הסלאשים; ‏`readerN` (קורא שמוסיף סנר אקראי ב־15% מהשמיניות בתיבות הזמן: **מדווח**, 7.8.2).
- **הלא־קוראים, רמות 7+:** `groove`; ‏`spray8`/`spray16` (סנר על כל שמינית / שש-עשרית בתיבה הנשפטת); ‏`sprayhalf` (סנר וקיק על חצי תיבה אקראי); ‏`crashspray`/`crash8` (קראש וקיק על כל פעמה / שמינית); ‏`late`; ‏`hatdrop`; ‏`hatacc`, ‏`crashacc` (כל מכות קול הזמן מודגשות); ‏`guess2e`/`guess3e` (סנר וקיק על 2–3 מיקומים חוקיים); ‏`guess3c` (קראש וקיק על 3); ‏`guess2late` (ניחוש על המיקומים מפעמה 3, שם יש יותר דמויות, 9.1); ‏**`noisyspray15/25/40/60`** (סנר אקראי בתיבות הזמן, כדי "לנפח" את הבסיס, ו־`spray8` בתיבות הנשפטות); ‏`launder8` (סנר רך על כל המיקומים בתיבות הזמן, חזק עם קיק בתיבות הנשפטות).
- **הלא־קוראים, רמות 3–6:** `groove`, ‏`guessboth`, ‏`guessfirst`, ‏`guessrand`, ‏`qspray` (סנר וקיק על 4 הפעמות), ‏`hatdrop`, ‏**`hatdrop13`**, ‏**`launder`**, ‏`spray8`, ‏`crashboth`, ‏`noisyspray`.
- **הפקודה:** `python -I harness.py 1000 all` (רמות 7+, ‏N = 1000 לשורה) ו־`python -I harness.py 4000 q` (רמות 3–6). seed קבוע לכל שורה (1000 + מספר השורה). ‏`python -I summ.py <out>` מסכם. **ב־N = 1000, שיעור של 5% הוא ±1.4 נקודות**; שורות ליד הגבול נבדקו ב־N = 4000.
- **מה הרתמה לא מדמה:** חזרות ו־D.S. (מעבר ראשון בלבד נבדק במבחן (ג2), 5.4); ניווט (8); אורכים של דמויות.

#### 7.8.2 היעדים
- **אסטרטגיה שלא קוראת** עוברת **את כל היחידות הנשפטות: ≤ 5% מהנגינות**, בכל סגנון, טמפו ו־SD.
- **קורא נכון** (`readerSK`, ‏`setup1`, ‏`setup2` מרמה 7, ‏`fillafter`) **נכשל ≤ 5%**, ב־SD של השלב. קורא שלא מכין נבחן על הדמויות ותאי `rhythm`; ההכנות נבחנות על `setup1`/`setup2`.
- **`readerN` מדווח, לא יעד** (סבב 5): הוא מנגן מכות שלא כתובות. ברמות 3–6 מכה כזו על פעמה שלא כתובה נראית בדיוק כמו ניחוש (וזה מה שכלל 2 של 7.2 תופס), ולכן הוא נכשל שם ב־12–20%; ברמות 7+ ב־≤ 5%. התדריך אומר "אל תנגנו מכות נוספות בתיבת דמות". **שני הכיוונים של ציר הרעש נמדדים**: `noisyspray*` (לא־קורא שמנפח את הבסיס) ו־`readerN` (קורא רועש).
- **SD 20/25 ברמות 7+** מדווחים, לא יעד.

#### 7.8.3 התוצאות [sim]
**רמות 3–6** (`python -I harness.py 4000 q`; 6 תיבות דפוס, צריך 5; בסיס משותף של 3 תיבות). אחוז הנגינות:

| ♩ / SD / אזור | קורא נכשל (`readerSK` / `setup1`) | `setup2` נכשל (O18) | `readerN` נכשל | `guessboth` | `guessfirst` | `guessrand` | `qspray` | `hatdrop13` | `launder` | `crashboth` | `groove`, ‏`hatdrop`, ‏`spray8`, ‏`noisyspray` |
|---|---|---|---|---|---|---|---|---|---|---|---|
| rock ♩110 / SD 25 | 1.0% / 0.8% | *83.9%* | 12.1% | 0.3% | 0 | 0.1% | 0 | 0 | 0 | 0 | 0 |
| rock ♩140 / SD 16 | 0.3% / 0.3% | *84.2%* | 12.4% | 0.2% | 0 | 0.1% | 0 | 0 | 0 | 0 | 0 |
| rock ♩140 / SD 20 | 0.9% / 1.1% | *83.7%* | 12.5% | 0.3% | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| rock ♩110 / SD 25 / **p** | 0.8% / 0.9% | *83.8%* | 12.1% | 0.2% | 0 | 0.1% | 0 | 0 | 0 | 0 | 0 |
| shuffle ♩110 / SD 25 | 3.3% / 4.1% | *90.4%* | 19.1% | 0.3% | 0 | 0.1% | 0 | 0 | 0 | 0 | 0 |
| shuffle ♩140 / SD 16 | 3.0% / 3.4% | *90.4%* | 19.5% | 0.2% | 0 | 0.1% | 0 | 0 | 0 | 0 | 0 |

- **הקורא הגרוע: 4.1%. הלא־קורא הגרוע: 0.3%** (`guessboth`). בטיוטה 5: ‏`hatdrop13` ‏97–99.7% ו־`qspray` ‏72–73% (סבב 5, X1, ‏X2).
- **`setup2` ברמות 3–6 נכשל** (בנטוי): זו ההכרעה של O18, עם התדריך והשורה.

**רמות 7–12** (`python -I harness.py 1000 all`; 12 דמויות אחת לתיבה, צריך 10; 3 תאי `rhythm`, צריך 2 (rock/shuffle); 6 הכנות, צריך 5 (לא בפאנק); בסיס משותף של 3 תיבות). אחוז הנגינות:

| ♩ / SD / אזור | `readerSK` / `fillafter` נכשלים (דמויות; `rhythm`) | `setup1` / `setup2` נכשלים (כל הנגינה) | `readerSK` עובר הכנות | `readerN` נכשל (דמויות) | הלא־קורא הגרוע: **כל היחידות** | הלא־קורא הגרוע: דמויות לבד |
|---|---|---|---|---|---|---|
| rock ♩120 / SD 25 *(לחץ)* | 0.3% / 0.8%; 1.2% / 1.0% | 3.9% / 5.6% | 0.6% | 4.2% | 0 (`sprayhalf`) | 0.6% (`sprayhalf`) |
| rock ♩160 / SD 16 | 0 / 0.3%; 0.2% / 0.1% | 2.6% / 2.7% | 0.3% | 3.2% | 0 (`sprayhalf`) | 1.2% (`sprayhalf`) |
| rock ♩160 / SD 20 *(לחץ)* | 0.3% / 2.0%; 2.5% / 2.4% | 9.2% / 8.3% | 0.1% | 4.8% | 0 (`sprayhalf`) | 0.8% (`sprayhalf`) |
| rock ♩120 / SD 16 / **p** | 0 / 0.1%; 0 / 0 | 1.6% / 1.4% | 0.3% | 3.6% | 0 (`sprayhalf`) | 1.0% (`guess3e`) |
| rock, רכיבה על קראש ♩140 / SD 16 | 0 / 0; 0 / 0 | 2.8% / 2.3% | 0.1% | 2.6% | 0 (`sprayhalf`) | 1.8% (`sprayhalf`) |
| funk ♩120 / SD 16 | 0 / 0; — | 0 / 0 (דמויות) | — (לא נשפט) | 0 | 2.5% (`guess3c`) | 2.5% (`guess3c`) |
| funk ♩120 / SD 25 *(לחץ)* | 0.1% / 0; — | 0 / 0 (דמויות) | — (לא נשפט) | 0.1% | 1.8% (`guess3c`) | 1.8% (`guess3c`) |
| funk ♩160 / SD 16 | 0 / 0; — | 0 / 0 (דמויות) | — (לא נשפט) | 0.1% | 1.5% (`guess3c`) | 1.5% (`guess3c`) |
| funk ♩120 / SD 16 / **p** | 0 / 0; — | 0 / 0 (דמויות) | — (לא נשפט) | 0 | 1.6% (`guess3c`) | 1.6% (`guess3c`) |
| halftime ♩120 / SD 16 | 0 / 0; — | 0.9% / 0.8% | 0 | 0.9% | 0.3% (`sprayhalf`) | 1.1% (`sprayhalf`) |
| shuffle ♩140 / SD 16 | 0.2% / 0.3%; 0.3% / 0.9% | 2.4% / 2.0% | 0.5% | 5.0% | 0 (`sprayhalf`) | 0.9% (`guess3e`) |
| onedrop ♩80 / SD 16 | 0 / 0; — | 0.5% / 1.2% | 0.2% | 0 | 0 (`sprayhalf`) | 0.6% (`guess3c`) |
| swing ♩160 / SD 16 | 0 / 0.1%; — | 0.9% / 0.2% | 0.7% | 0 | 1.5% (`guess3e`) | 1.9% (`guess3e`) |
| swing ♩220 / SD 11 | 0 / 0; — | 1.3% / 0.3% | 0.3% | 0.1% | 1.0% (`guess3e`) | 1.9% (`guess3e`) |
| swing ♩220 / SD 20 *(לחץ)* | 0.5% / 0.4%; — | 3.0% / 2.8% | 0.1% | 0.5% | 0.5% (`guess3e`) | 1.3% (`guess3e`) |
| swing2 ♩180 / SD 11 | 0 / 0; — | 1.1% / 0.3% | 0.4% | 0.1% | 0.8% (`guess3e`) | 1.6% (`guess3c`) |
| ballad ♩70 / SD 11 | 0 / 0; — | 0.1% / 0.5% | 0 | 0.1% | 1.3% (`guess3e`) | 1.9% (`guess3e`) |

- **ב־SD של השלב: הקורא הגרוע נכשל ב־2.8%** (rock, רכיבה על קראש ♩140 / SD 16). **הלא־קורא הגרוע עובר את כל היחידות ב־2.5%** (guess3c, funk ♩120 / SD 16). ‏`readerSK` (בלי הכנה) עובר את ההכנות ב־≤ 0.7%.
- **ההכנות (סבב 5, S6):** הטבלה של טיוטה 5 הייתה ריקה; המספרים כאן (עמודות 3–4) באים מאותה רתמה, על אותן נגינות.

**כל אסטרטגיה, המקרה הגרוע** (רמות 7+, כל השורות כולל לחץ): עוברת את כל היחידות / את הדמויות לבד:

| אסטרטגיה | כל היחידות | דמויות לבד |
|---|---|---|
| `groove` | 0 | 0 |
| `spray8` | 0 | 0 |
| `spray16` | 0 | 0 |
| `sprayhalf` | 0.3% | 1.8% (rock, רכיבה על קראש ♩140 / SD 16) |
| `crashspray` | 0 | 0.1% (rock ♩120 / SD 25 *(לחץ)*) |
| `crash8` | 0 | 0 |
| `late` | 0 | 0 |
| `hatdrop` | 0 | 0 |
| `hatacc` | 0 | 0 |
| `crashacc` | 0 | 0 |
| `guess2e` | 0.1% | 0.3% (swing2 ♩180 / SD 11) |
| `guess3e` | 1.5% | 1.9% (swing ♩160 / SD 16) |
| `guess3c` | 2.5% | 2.5% (funk ♩120 / SD 16) |
| `guess2late` | 0 | 0.2% (shuffle ♩140 / SD 16) |
| `noisyspray15` | 0 | 0.1% (rock ♩120 / SD 25 *(לחץ)*) |
| `noisyspray` | 0 | 0.3% (rock ♩120 / SD 25 *(לחץ)*) |
| `noisyspray40` | 0.1% | 0.4% (rock ♩120 / SD 16 / **p**) |
| `noisyspray60` | 0 | 0.4% (rock ♩160 / SD 16) |
| `launder8` | 0 | 0.1% (shuffle ♩140 / SD 16) |

#### 7.8.4 מה נבדק ונדחה [sim]
| וריאנט | מה קרה | המקור |
|---|---|---|
| **טיוטה 5:** `lim = max(own) + 1` מהבסיס, 2 דמויות בתיבה, מיקומים 3 ו־15 בפאנק | `spray8` ברוק 4.5–4.8%, בפאנק 44–47%; ‏`noisyspray` ‏21–28%; קורא שמכין שתי דמויות נכשל ב־50% (רוק) ו־98% (סווינג) | הסוקר, `takesim.py`, ‏`takesim2.py` (dc8) |
| סף מהבסיס: Poisson על שיעור הראיה לכל תא (cap 0.25), מינימום 1 | לא־קורא עובר את כל היחידות עד **1.0%** (`launder8`, swing ♩220 / SD 20 *(לחץ)*), **דמויות לבד עד 9.6%** (`noisyspray`, rock ♩160 / SD 20 *(לחץ)*); קורא נכשל עד **5.0%** (rock ♩160 / SD 16); `readerN` נכשל עד 4.8% | `DC_LIM=pois DC_STYLES=rock,funk,shuffle,swing python -I harness.py 500 e` |
| סף קבוע 1 תמיד (בלי ספירה ארוכה) | לא־קורא עובר את כל היחידות עד **0.2%** (`noisyspray15`, halftime ♩120 / SD 16), **דמויות לבד עד 0.6%** (`sprayhalf`, rock ♩160 / SD 16); קורא נכשל עד **7.4%** (rock ♩160 / SD 16); `readerN` נכשל עד 6.0% | `DC_LIM=fixed DC_STYLES=rock,rockcrash,halftime,shuffle python -I harness.py 500 e` |
| **2 דמויות בתיבה** (12 ב־10 תיבות), הכנה אחת לתיבה (O20) | לא־קורא עובר את כל היחידות עד **1.6%** (`guess3c`, funk ♩120 / SD 25 *(לחץ)*), **דמויות לבד עד 1.7%** (`guess3e`, swing ♩160 / SD 16); קורא נכשל עד **3.4%** (rock ♩160 / SD 16); `readerN` נכשל עד 3.7% | `DC_BUDGET_E=12,10,10 python -I harness.py 1000 e` |
| ↳ באותה הרצה: קורא **שמכין את שתי הדמויות** (`setup2both`) | נכשל ב־20.6%–25.4% (rock/halftime) ו־75.5%–83.5% (רשת 12) | |
| בסיס של **4** תיבות (רוב 2 מ־4) במקום 3 | לא־קורא עובר את כל היחידות עד **0.3%** (`sprayhalf`, halftime ♩120 / SD 16), **דמויות לבד עד 1.6%** (`guess3c`, shuffle ♩140 / SD 16); קורא נכשל עד **4.5%** (shuffle ♩140 / SD 16); `readerN` נכשל עד 10.0% | `DC_NB=4 DC_STYLES=rock,rockcrash,halftime,shuffle python -I harness.py 1000 e` |
| **פאנק, דמויות קצרות נשפטות**, הסף של טיוטה 6 | לא־קורא עובר עד **0.3%** (`noisyspray40`); קורא נכשל עד **53.0%** | `DC_FUNK=all DC_STYLES=funk python -I harness.py 1000 e` |
| ↳ סף רחב יותר (ספירה ארוכה מ־8 תאים) | לא־קורא עובר עד **0.4%** (`noisyspray40`); קורא נכשל עד **42.3%** | `DC_FUNK=all DC_T16=8 DC_STYLES=funk python -I harness.py 1000 e` |
| ↳ סף רחב יותר וצריך 9 מ־12 | לא־קורא עובר עד **1.3%** (`sprayhalf`); קורא נכשל עד **18.6%** | `DC_FUNK=all DC_T16=8 DC_BUDGET_E=12,12,9 DC_STYLES=funk python -I harness.py 1000 e` |
| **פאנק, ארוכות בלבד** (D17; ההמלצה ב־O19) | לא־קורא עובר עד **2.5%**; קורא נכשל עד **0** | הרצה הראשית |

- **למה הסף לא בא מהבסיס:** כל סף שנגזר מהבסיס (המקסימום, החציון, Poisson על שיעור לכל תא) מתרחב כשהלומד מנגן "רעש" בתיבות הזמן; ‏`noisyspray` מנצל את זה. סף קבוע לא תלוי בזה. הספירה הארוכה (2 כשנספרים ≥ 10/16 תאים) קיימת כי בלי אותה, קורא שעונה אחרי הדמות (`fillafter`) נכשל בגלל העיטורים הטבעיים של הגרוב.
- **למה דמות אחת לתיבה:** עם שתיים, הכנה לדמות השנייה נספרת נגד הראשונה, וקורא שמכין את שתיהן נכשל (השורה למעלה). שני עמודים (6.3) נותנים מקום ל־12 תיבות.

#### 7.8.5 דינמיקה עם הכיול שהאפליקציה שומרת (`python -I dyn6.py 1500`) [sim]
**המודל:** לכל פד עקומת velocity משלו (לינארית; דוחסת `127·(v/127)^0.5`; מרחיבה `^1.8`; רוויה `min(127, 1.6v)`; ובשורה "מעורבת" עקומה אקראית לכל פד). **הכיול: רק הסנר**, 8 רכות (35) ו־8 חזקות (115) דרך העקומה **של הסנר**; כל הפדים נמדדים בטווח הזה (`velRange`). קרשנדו +40 (לפני העקומה) מ־55, ‏SD 10; שטוח ב־SD 12; "הכאה" = הכול 127. אזור: p ב־50 מול f ב־95, ‏2 תיבות.

| עקומה | סגנון, תיבות | קרשנדו: עובר / נכשל / `clip` / `noDyn` | שטוח עובר | הכאה ב־127: עובר / נכשל | אזור p→f: עובר / נכשל / `clip` | אזור באותה עוצמה עובר | הכאה באזור: עובר |
|---|---|---|---|---|---|---|---|
| לינארית | rock, 2 | 99.2% / 0.8% / 0 / 0 | 0.9% | 0 / 100.0% | 100.0% / 0 / 0 | 1.2% | 0 |
| לינארית | funk, 2 | 99.9% / 0.1% / 0 / 0 | 0 | 0 / 100.0% | 100.0% / 0 / 0 | 1.1% | 0 |
| לינארית | swing, 4 | 99.0% / 1.0% / 0 / 0 | 0.3% | 0 / 100.0% | 100.0% / 0 / 0 | 1.7% | 0 |
| לינארית | rock, 4 | 99.9% / 0.1% / 0 / 0 | 0 | 0 / 100.0% | 100.0% / 0 / 0 | 1.0% | 0 |
| דוחסת | rock, 2 | 99.2% / 0.8% / 0 / 0 | 0.7% | 0 / 100.0% | 100.0% / 0 / 0 | 0.7% | 0 |
| דוחסת | funk, 2 | 99.8% / 0.2% / 0 / 0 | 0.1% | 0 / 100.0% | 100.0% / 0 / 0 | 0.5% | 0 |
| דוחסת | swing, 4 | 99.8% / 0.2% / 0 / 0 | 0.1% | 0 / 100.0% | 100.0% / 0 / 0 | 2.7% | 0 |
| דוחסת | rock, 4 | 99.9% / 0.1% / 0 / 0 | 0 | 0 / 100.0% | 100.0% / 0 / 0 | 0.5% | 0 |
| מרחיבה | rock, 2 | 98.9% / 1.1% / 0 / 0 | 0.7% | 0 / 100.0% | 100.0% / 0 / 0 | 1.5% | 0 |
| מרחיבה | funk, 2 | 99.8% / 0.2% / 0 / 0 | 0 | 0 / 100.0% | 100.0% / 0 / 0 | 1.9% | 0 |
| מרחיבה | swing, 4 | 98.9% / 1.1% / 0 / 0 | 0.1% | 0 / 100.0% | 100.0% / 0 / 0 | 0.5% | 0 |
| מרחיבה | rock, 4 | 99.9% / 0.1% / 0 / 0 | 0 | 0 / 100.0% | 100.0% / 0 / 0 | 1.7% | 0 |
| רוויה | rock, 2 | 0 / 0 / 100.0% / 0 | 0 | 0 / 0 | 0 / 0 / 100.0% | 0 | 0 |
| רוויה | funk, 2 | 0 / 0 / 100.0% / 0 | 0 | 0 / 0 | 0 / 0 / 100.0% | 0 | 0 |
| רוויה | swing, 4 | 0 / 0 / 100.0% / 0 | 0 | 0 / 0 | 0 / 0 / 100.0% | 0 | 0 |
| רוויה | rock, 4 | 0 / 0 / 100.0% / 0 | 0 | 0 / 0 | 0 / 0 / 100.0% | 0 | 0 |
| מעורבת | rock, 2 | 58.9% / 1.0% / 25.6% / 14.5% | 0.3% | 0 / 74.4% | 63.5% / 0 / 25.6% | 1.5% | 0 |
| מעורבת | funk, 2 | 73.7% / 0.2% / 26.1% / 0 | 0.2% | 0 / 73.9% | 68.3% / 0 / 26.1% | 1.1% | 0 |
| מעורבת | swing, 4 | 64.1% / 0.6% / 25.9% / 9.5% | 0.1% | 0 / 74.1% | 57.5% / 0 / 25.9% | 3.4% | 0 |
| מעורבת | rock, 4 | 69.1% / 0.4% / 26.9% / 3.6% | 0.3% | 0 / 73.1% | 62.1% / 0 / 26.9% | 0.9% | 0 |

- **קרשנדו נכון נכשל ב־≤ 1.1%, ושטוח עובר ב־≤ 1.0%** (שעון) ו־≤ 3.4% (אזור), בכל עקומה שלא רוויה. **הכאה ב־127 אף פעם לא עוברת** (S3). עקומה רוויה בסנר → `clip` מהכיול. בערכה מעורבת, מה שלא נמדד (`clip` כשהסנר רווי; `noDyn` כשההיי־האט הרווי יצא ונשארו מעט מכות) לא נספר ככישלון.
- **טיוטה 5** כיילה כל פד בסימולציה (`hairpin5.py`), אבל הקוד מכייל רק את הסנר (סבב 5, X4). עם כיול סנר בלבד וכלל "כל כלי עם כיול משלו", קרשנדו נכון עבר רק 0.7–35% (הסוקר, `dynprobe.py`).

#### 7.8.6 Fill (`python -I sim4.py 4000 max1 fillsonly`, ב־dc7; הכלל לא השתנה)

| סגנון | תיבת גרוב "עוברת" Fill | פעמה שקטה לבד עוברת | Fill של 2 פעמות עובר | Fill של פעמה אחת עובר |
|---|---|---|---|---|
| rock | 0 | 0 | 1.000 | 1.000 |
| funk | 1.7% | 1.7% | 1.000 | .935 |
| swing | 0 | 0.8% | 1.000 | 1.000 |

### 7.9 "לא נמדד": שורות מהנגינה
`honestLines(drill, m)` (‏notMeasured.ts:35) מוסיף **עד 2 שורות** מ־`m.drum.chartNotes`, לפי הסדר:
1. `choke`: "אורך הדמות לא נמדד בערכה הזו";
2. `noVel`: "הדגשות ודינמיקה לא נמדדו: הסנר לא מגיב לעוצמה (velocity קבוע אחרי 2 כיולים)";
3. `clip`: "הדינמיקה לא נמדדה: הסנר מגיע לתקרה (127) בכיול, פעמיים. הורידו את הרגישות וכיילו מחדש" (עם הכפתור);
4. `noDyn`: "הדינמיקה לא נמדדה כאן: מעט מדי מכות בקטע" (סבב 5, X4);
5. `oneDyn`: "הדינמיקה לא נמדדה: יש רק סימן אחד";
6. `section`: "הקצב של דמויות הסקציה לא נמדד";
7. `figShadow`: "הדמויות הקצרות באזור הפאנק / בבוסה / בטריולה לא נשפטו" (D17, ‏7.2);
8. `route`: "הניווט לא נמדד ברמה הזו: הסמן הראה את הדרך" (רמות 1–3);
9. `setupShadow`: "ההכנות באזור הפאנק לא נשפטו" (כשיש).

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
| `dyn:zone` | אזור עם פחות מ־2 תיבות, או בלי כלי משותף (תזמור) | `amt 9` |
| `dyn:zone` | **פחות מ־12 מכות או 6 פעמות עם מכות** (סבב 5, X4) | **לא נבדק** (`noDyn`) |
| `dyn:zone` | צ׳ארט עם רצועה אחת | **לא נבדק** (`oneDyn`) |
| `dyn:hairpin` | פחות מ־6 פעמות עם מכות, או פחות מ־12 מכות, בטווח | **לא נבדק** (`noDyn`; סבב 5, X4) |
| `dyn:*`, ‏E3, ‏E1a | `kit.velFixed` (‏2 כיולים שנכשלו; `noVel`); או `loud ≥ 125` בכיול **פעמיים** (`clip`). **הנגינה רק מבטלת סמן** (IQR ≥ 20, או חציון ≤ 110), אף פעם לא מכבה מדידה | **לא נבדק** |
| דמות קצרה בפאנק, בוסה/סמבה, טריולה | — | **לא נשפטת** (`figShadow`) |
| `landing:chart` | אין מכה בתא של ה־1 | נכשל (נחיתה שהוחמצה) |
| דמות / `rhythm` | פחות מ־3 תיבות בסיס | **לא נשפטת** (shadow); ‏`chartGen` מונע |
| `route` | רמות 1–3 | **לא נבדק** (`route`) |

---

## 8. נכונות הניווט (shadow עד בדיקה, O11; הוחלט 2026-12-05: "טעית כאן" רק אחרי 30 נגינות עם טעויות מכוונות וזיהוי ≥ 90%)

### 8.1 עוגנים חזקים בלבד
| עוגן | מה מאשר אותו |
|---|---|
| `rest` | **זוג:** לכל היותר מכה אחת בכל תיבות ההפסקה (7.6), **וגם** כניסה בתיבה שאחריה |
| `longEns` | E1 (או E1a ברכיבה על קראש), **לא על פעמה 1 ולא על ה"וְ" של 4 שלפני אות**, עם ספציפיות |
| `accEns` | E3 או E2u באותם תנאים, לא על בקביט |
| `fillLand` | Fill (7.6) ונחיתה |

**הבסיס של כל מסלול מחושב לפי התיבות שהמסלול הזה מנגן.**

### 8.2 קבוצה סגורה ופענוח לפי הסדר
- `routes(chart)`: הנכון וכל מסלול עם טעות אחת (עם `resync` ובלי), דרך `performanceOrder` עם הטעות מוזרקת.
- אחרי טעות והתאוששות, `routes(chart, { playBar })` מחדש: שתי טעויות בנגינה.
- מסלול שעובר את סוף הלהקה נחתך שם.

### 8.3 ההחלטה: חלון ההתפצלות, ראיה חיובית
- **חלון:** מתיבת ההחלטה עד ההתאוששות, סוף הקצר מבין השניים, **או התיבה שבה פס `linear` חוזר** (6.4), המוקדם מביניהם. **`chartGen` מבטיח חלון של 2 תיבות לפחות** (6.4; סבב 5, S9; מבחן (ג)).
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
- **רמות 3–6:** הכנה לא נשפטת, ומותרת עד פעמה אחת לפני הדמות (7.2, ‏O18), **גם כשהיא חוצה את קו התיבה** (פעמה 4 של התיבה הקודמת; סבב 6, B3).
- **רמות 7+:**
  - **החלון:** **שתי הפעמות** שלפני הדמות (בתוך התיבה: הכנות נשפטות רק לדמויות מפעמה 3).
  - **הכלל (joint):** לפחות מכת יד חדשה אחת בחלון, **וגם** הדמות עצמה עברה (`STROKE` וספציפיות; 7.1).
  - **קיק לבד** בחלון לא נחשב. בקביט במקומו לא נחשב.
  - **`setups.share`:** **6 הכנות נשפטות** בכל צ׳ארט, **5 מ־6**. ‏`chartGen` שם לפחות 6 דמויות מפעמה 3 ואילך (לכן המיקומים לא אחידים; הרתמה מגרילה בדיוק כך, ו־`guess2late`, ניחוש על המיקומים המאוחרים, נמדד, 7.8.3).
  - **בכל סגנון שבו דמויות נשפטות, חוץ מ־funk** (shadow, `setupShadow`; בפאנק הדמויות ארוכות בלבד, והעיטורים של הגרוב "מכינים" ב־21–23% מהחלונות [טיוטה 4, R4]). **התוצאה מוצגת** במורה ובסקירה כמידע.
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
| תווים כתובים | `drums.ts` `bar`, ‏`finish`; ‏`StaffLine` | **לא בשימוש** (אין תאי `notes` בגרסה הזו) |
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

### 10.1 הסדר (O12, ‏H′; הוחלט 2026-12-05)

| מזהה | name | תוכן | דרישות (דירוג) | max | **דירוג** | כיתה | טמפו | סגנונות |
|---|---|---|---|---|---|---|---|---|
| d-chart-1 | slash | סלאשי זמן, "Rock", אותיות, ‏p/f | d-read-2 (959), ‏d-form-1 (945), ‏d-fills-1 (882) | 959 | **990** | 3.2 | ♩70–110 | rock, pop |
| d-chart-2 | repeat | ‖: :‖ פשוט, ‏`%`, חזרת 2 תיבות, "Fill", ‏mp/mf | d-chart-1, ‏d-notation-5 (1071) | 1071 | **1090** | 4.33 | ♩70–110 | rock, pop, shuffle |
| d-chart-3 | hits | סלאשים ריתמיים, דמויות קצר וארוך על 1 ו־3 | d-chart-2, ‏d-read-3 (1029), ‏d-fills-3 (1022) | 1090 | **1110** | 4.56 | ♩70–120 | rock, pop, shuffle |
| d-chart-4 | endings | סיומות 1/2, הפסקות בספירה, **קרשנדו ודימינואנדו (p ↔ f), ‏pp/ff/sfz**. **הסמן לא עוזר בקפיצות מכאן** | d-chart-3, ‏d-count-5 (1176), ‏d-form-5 (1225), **d-strokes-7 (1204)** | 1225 | **1240** | 6.0 | ♩80–140 | rock, pop, shuffle |
| d-chart-5 | dsfine | ‏D.C./D.S. al Fine/al Coda | d-chart-4, ‏d-song-5 (1316) | 1316 | **1335** | 7.06 | ♩80–140 | rock, pop, shuffle |
| d-chart-6 | styles | שינויי סגנון באותיות, טמפו כתוב | d-chart-5, ‏d-song-6 (1386) | 1386 | **1405** | 7.83 | ♩80–150 | + funk, halftime, onedrop (תיבות דפוס רק ב־rock/pop/shuffle) |
| d-chart-7 | cues | דמויות ens בשמיניות, הכנות של עד 2 פעמות, **שני עמודים (V.S.)**. **בלי סמן מכאן** | d-chart-6, ‏d-fills-7 (1302) | 1405 | **1415** | 7.94 | ♩80–160 | rock, pop, funk, shuffle, halftime |
| d-chart-8 | breaks | "Solo 2", ‏"Solo 4", ‏"Fill 2", ‏ens עם קשת | d-chart-7, ‏d-fills-9 (1380) | 1415 | **1430** | 8.1 | ♩90–160 | + onedrop, bossa (בבוסה דמויות ב־shadow) |
| d-chart-9 | unseen | צ׳ארט ממבט ראשון, כל הסימנים | d-chart-8, ‏d-read-11 (1390) | 1430 | **1460** | 8.4 | ♩90–160 | + samba (דמויות ב־shadow) |
| d-chart-10 | pro | **לפי הגרסה** (סבב 4, N6): גרסה 0 שינויי משקל; גרסה 1 שינויי טמפו "new tempo" עם תיבת קליק; גרסה 2 הפסקה של 8+ ו־D.S. al Coda עם סיומות. **תדריך לכל גרסה** | d-chart-9, ‏d-count-4 (1106) | 1460 | **1500** | 8.9 | ♩90–180 | כמו 9 |
| d-chart-11 | swingcues | סווינג, הכנות בטריולות, ‏AABA | d-chart-10, ‏d-jazz-11 (1687) | 1687 | **1700** | 11.1 | ♩120–220 | swing, swing2, ballad |
| d-chart-12 | section | סקציה בתוך הזמן מול ens עם הכנה | d-chart-11, ‏d-jazz-10 (1617) | 1700 | **1720** | 11.3 | ♩120–220 | swing, swing2, ballad |

**הערות:**
- כל דירוג גבוה ב־10 לפחות מהדרישה הגבוהה (מבחן (יא)), ומתחת ל־`PATH_CAP` 1900.
- **הסגנונות הם פונקציה של הרמה** (סבב 4, S2), והדרישות ב־`LADDER_WAITS` (d-song-6 ל־6, וכו׳) מבטיחות שהלומד כבר ניגן אותם. (**פתוח:** טיוטה 7 השאירה כאן הערה ריקה, והטקסט לא אומר מה היא הייתה; לבדוק בסבב הבא אם חסר משהו.)
- **"שני עמודים" עבר מרמה 8 לרמה 7, ו־"Solo 2" מרמה 7 לרמה 8** (סבב 5, X5): 12 דמויות לא נכנסות בעמוד אחד (6.3). כל רמה עדיין מלמדת נושא אחד ([[curriculum-flow-rule]]): ברמה 7 קריאת דמויות לאורך שני עמודים, ברמה 8 ההפסקות לסולו. ‏[[course-change-checklist]]: פותח היחידה, התדריכים של 7 ו־8 ותמונות השלב מתעדכנים (13, B6).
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
- **סימנים:** עד שתי קפיצות עד רמה 9. החוק של 8.4 מרמה 4. **כל קפיצה והיעד שלה באותו עמוד**; ‏D.C. לא בצ׳ארט של שני עמודים (6.4). **ברמות 4–6 הפס חוזר רק 2 תיבות אחרי היעד** (6.4).
- **תקציב:** טבלת 6.3 (תיבות **וגם** span, ‏≤ 6 שורות לעמוד; סבב 6, N2). **אין תאי `notes`** (5.3).
- **מיקומי דמויות (סבב 4, B2; סבב 5, X3, ‏S4):**
  - **רמות 3–6:** 6 תיבות דפוס (7.2): תיבות דמויות על 1, 3 או שתיהן (שליש כל אחד), ותיבות `rhythm` ברבעים על 2–3 מ־4 הפעמות. רמה 3: 4 + 2; רמות 4–6: לפחות 2 `rhythm`. רק באזורי rock/pop/shuffle.
  - **רמות 7+:** **רק המיקומים של טבלת 7.2** (זו הקבוצה שהרתמה מגרילה). **דמות אחת לתיבה** (O20). קשת מ־8. דמויות בטריולה אמיתית ובשש-עשריות: רק shadow.
  - **12 דמויות ens נשפטות**, כולן באזורים של **סגנון אחד** (S8). בפאנק כולן ארוכות (D17). בבוסה/סמבה: אין דמויות נשפטות.
  - **עוגנים** לא על 1 ולא על ה"וְ" של 4 לפני אות. **אין דמות בתיבה הראשונה של עמוד 2.**
- **יחידה מדויקת לשמינית** (D20, ‏O22): בכל צ׳ארט מרמה 7 לפחות יחידה אחת שנשפטת במיקום מדויק: דמות ארוכה (D19) או תא `rhythm`. **פתוח:** כמה בדיוק, ואיך מבחן (י) בודק את זה.
- **רצפים ובסיס:** לכל היותר 3 יחידות נשפטות (תיבות דמות, דפוס או `rhythm`) ברצף. **3 תיבות זמן לפחות** באזור של כל יחידה נשפטת, **שאין בהן צד חופשי של דמות שכנה ולא הכנה לפעמה 1** (7.1; בכל הרמות, סבב 6, B3). תיבת הזמן שלפני רצף, ו־Fill או Solo, יכולות להיות "תיבת כניסה" (לא בסיס).
- **מעבר ראשון:** יחידות נשפטות רק במעבר הראשון (5.4). דמות בתוך קטע שחוזר נכתבת, אבל המעבר השני לא נשפט.
- **הכנות נשפטות** (מרמה 7): 6 בכל צ׳ארט, על דמויות מפעמה 3, בכל סגנון נשפט חוץ מ־funk (9.1).
- **שעון חול:** רק p ↔ f, לפחות 2 תיבות (4 בסווינג/שאפל/בלדה).
- **יחידות:** ‏`graded ≥ 6` בכל צ׳ארט (5.4).
- **R1:** לכל היותר 2 פריטים לתא.
- **קושי שווה לגרסה:** קבועים לכל (רמה, גרסה): התקציב, קבוצת הסימנים, מספר הדמויות, התאים וההכנות, החלוקה, תבנית הצורה וקבוצת הסגנונות. משתנים: המיקומים, הסגנון מתוך הקבוצה, האקורדים.
- **מבחן הרמה:** הגרסה של השלב (11.2) מכילה תמיד **6 תיבות דפוס (4 דמויות ו־2 `rhythm` ברבעים)**, ‏Fill ושתי רצועות דינמיקה (סבב 5, N3: אותו מספר כמו 7.2).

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
| **עמוד השער של d-chart** (`taskBrief`/gate) ו־**`DrumViews.tsx` `VelStep`** | **`VelStep` משתנה** (סבב 6, S1): מיוצא; props רשות `noSkip`, ‏`maxTries`, ‏`hint` (ההנחיה "חזק, לא הכי חזק"), וניסיון חוזר אחד כש־`loud ≥ 125`; אחרי `maxTries` סבבים שנכשלו: `onDone({ fixed: true })`. **בלי ה־props, זהה לבייט** (האשף). השער מריץ אותו כש־`kit.vel?.snare` חסר ו־`kit.velFixed` לא קיים, או כשסמן בוטל מול הנגינות (7.5, ‏O21) |
| `drumKit.ts` `KitProfile` | **שדות רשות:** `velFixed?: boolean`, ‏`velClip?: boolean` (נשמרים עם הערכה, ההגדרות של המכשיר; [[device-settings]]). בלי השדות, הפלט זהה |
| `drumKit.ts` `velRange`, ‏`calibrateVel` | **אין שינוי בקוד.** ‏d-chart קורא `velRange` לכל פד; `clip` = ‏`loud ≥ 125` אחרי הניסיון החוזר (`velClip`) |
| **`drumAnalyze.ts` (d-chart)** | **הבדיקה מול הנגינות** (סבב 6, S1, ‏S3): ‏IQR של הסנר ≥ 20 מבטל `velFixed`; חציון ≤ 110 ופחות מ־10% ב־127 מבטל `velClip`. התוצאה נכתבת ב־`TakeMetrics.drum.chartNotes` (`recal`), והשער קורא אותה |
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
| התדריכים | מפתח לכל רמה (ולכל גרסה ב־10). תדריך לרמות 1–8, ‏10 (×3), ‏11, ‏12. רמה 3: "סנר וקיק לדמות קצרה; עצירת היי־האט עם קיק לבד לא מספיקה; הכנה של פעמה לכל היותר; אל תנגנו מכות נוספות בתיבת דמות, ושום דבר על פעמה שלא כתובה". רמה 4: "מכאן הסמן לא מראה את הקפיצות". רמה 7: "הכנה **או** תשובה, לא שתיהן; הצ׳ארט בשני עמודים". **פאנק (מרמה 7):** "באזור הפאנק נבדקות רק הדמויות הארוכות (קראש)" |
| פותחי קורס ויחידה | יחידה "Reading charts" |
| **`levelTest.ts`** | **`D_CHART` ורצועה `'chart'` ב־`drumStrands()`; ‏`STRAND_TITLE.chart`; ‏`Strand['id']` מקבל `'chart'`; ‏`strandsFor(…, { …, drumVel })`: בלי כיול שמודד דינמיקה, הרצועה נשמטת** (11.2; סבב 6, S2) |
| **`taskBrief.ts:204` `sectionMode`** | **`'chart'` → `'read'`** (סבב 5, S7). היום `sectionMode('chart')` הוא `undefined`, ו־`Drills.tsx:3417` היה מתייחס לאבחון כלא נמדד |
| **`Drills.tsx:3309`** (בתוך ה־`useMemo` של `strands`) | **לשלבי d-chart: `generate({ ...lv.specs[r.spec ?? 0], key, vary: dayIndex() % 64 })`** (11.2). שאר השלבים ללא שינוי |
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
- **מה השלב מזכה (B6; O7, הוחלט 2026-12-05):** רק את מה שנמדד בנגינה. גרסת השלב מכילה **6 תיבות דפוס (4 דמויות ו־2 `rhythm` ברבעים)**, ‏Fill ושתי רצועות דינמיקה (10.3; סבב 5, N3), והניווט ב־shadow. לכן:
  - **נקי → `'d-chart': 4`**: רמות 1–3 (זמן דרך מפת הדרך, Fill, דינמיקה, דמויות ותאי `rhythm`). רמה 2 ("חזרות") נספרת על תוכנה הנשפט (זמן, `%`, ‏Fill, ‏mp/mf); החזרה עצמה הייתה עם סמן גם ברמה 2.
  - **"כמעט" פעמיים → `'d-chart': 3`** (דרך `edge`, פחות 1).
  - **אין `own`.** לא d-form-5, לא d-count-5, ולא רמות 4–6 של d-chart: הנושאים שלהן (סיומות, הפסקות בספירה, ‏D.S.) לא נמדדים בנגינה הזו.
- **למה המקומות של המשפחות הקיימות לא זזים (סבב 5, N1):** ההוכחה היא **בקוד**, לא בהשוואה של `D_FORM` לעצמו (טיוטה 5 השוותה `run(OLD) == run(OLD)`, וה־"24/24" היה נכון מראש):
  - `D_FORM` ו־`D_READING` לא משתנים **בטקסט**, ולכן כל רצף verdicts שלהם נותן אותם מקומות.
  - הרצועה החדשה כותבת **רק את המפתח `'d-chart'`**, שאף רצועה אחרת לא כותבת.
  - `mergePlaces` לוקח **מקסימום לכל מפתח** (‏levelTest.ts:845–849), ו־`strandsFor` מוסיף את הרצועה אחרי הליבה (‏:693–701). לכן אף מקום קיים לא יכול לזוז.
  - מבחן הזהב (יב) בודק את זה בבנייה.
- **הרצועה החדשה** (הפורט של הסוקר, `dform.py`; ‏`python -I dchart_strand.py` ב־dc7): נקי → `{'d-chart': 4}` בנגינה אחת; כמעט+נקי → `{'d-chart': 4}`; כמעט+כמעט → `{'d-chart': 3}`; כמעט+לא, או לא → `{}`.
- **מיקרופון:** ‏`L('d-chart', …, mic: false)` → ‏`kitLevels` מסתיר את הרמה → הרצועה ריקה ונופלת בסינון הקיים (`levelTest.ts:699`; ‏Drills.tsx:3292–3303) [R4].
- **שער הכיול במבחן הרמה (סבב 6, S2):** מבחן הרמה בונה את השלב ב־`Drills.tsx:3309` ומנגן אותו דרך `ProbeTake` עם שער התדריך (‏Drills.tsx:3522), ושם לא רץ `VelStep`. בלי כיול, הדינמיקה הייתה נמדדת ב־`DEFAULT_VEL` (נגד D16), או מדולגת כ־`noVel` בזמן שנגינה נקייה מזכה ברמות 1–3, שהנושאים שלהן כוללים p/f ו־mp/mf (זיכוי על מה שלא נמדד, B6). **ההכרעה:** ‏`strandsFor` מקבל `drumVel` (‏`kit.vel?.snare` קיים, **בלי** `velFixed` ובלי `velClip`), ו**בלי `drumVel` הרצועה `'chart'` נשמטת**, באותו סינון של המיקרופון (‏levelTest.ts:699). המבחן לא מריץ כיול באמצע (מבחן הרמה הוא רצף של נגינות; [[level-test-rules]]), והלומד פוגש את d-chart במסלול, עם השער. מבחן: ‏`levelTestPaths` עם ובלי `drumVel`.
- **הגרלה לפי יום (סבב 4, N7; סבב 5, S7):** השלב לא תמיד גרסה 0. **האתר הוא `Drills.tsx:3309`**, שבו השלב נבנה היום כ־`generate({ ...lv.specs[r.spec ?? 0], key })` **בלי `vary`**. לשלבי d-chart מוזרק `vary = dayIndex() % 64`, כש־`dayIndex()` = **מספר הימים המקומיים מאז 1970-01-01** (לא `getDate()`, שנותן רק 1–31 ולכן רק 31 מתוך 64 רשומות). ‏`channelChecks` (‏Drills.tsx:3341, ‏`date % 12`) הוא רק התקדים.
- **מצב המקטע (סבב 5, S7):** ‏`sectionMode('chart') = 'read'` (‏taskBrief.ts:204), נמדד, כמו מקטע הקריאה. בלי זה `Drills.tsx:3417` מתייחס לאבחון כלא נמדד.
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
| B0 | תשובות: הוחלטו O1–O5, ‏O7, ‏O8, ‏O10–O18, ‏O21 (2026-12-05); פתוחות O6 (אישור), ‏O19, ‏O20, ‏O22 והתג של 6.4.1. סבב נקי | — |
| B0.5 | **זהב** ב־commit הבסיס (14.1 (יב)), כולל `performanceOrder`, ‏`ChordChart`, מבחן הרמה | נשמר |
| B1 | `performanceOrder` מורחב; ‏`chartRoute.ts` (`routes`, ‏`anchorsOf`) | (א)–(ב); זהב של `performanceOrder` |
| B2 | `chartGen.ts`, ‏`compileChart`, טבלת ההגרלה | (ג), (ג2), (י), (יא); זהב |
| B3 | ניתוח (5.3–5.4, 7), ‏`drillDifficulty`/`reviewOf`/`TakeReview`/`missLine`, ‏`honestLines`, ‏`withProg` | (ד)–(ט4); זהב |
| B4 | `band.figures` (מרמה 3) | (ט2) |
| B5 | `ChordChart` (תא drum, ‏signs, ‏span, ‏beats, ‏props), ‏`DrumScore` במצב chart, ‏`ChartLetters`, הסרת מפות הדרך; מדידה ב־320/390 | (י) + Playwright; זהב DOM |
| B6 | חיבורים (11), רצועת `chart` במבחן הרמה (`Drills.tsx:3309`, ‏`sectionMode`, ‏`drumVel`), ערוץ, `usePrep`, ‏DA, ‏`VelStep` בשער (`noSkip`, ‏`maxTries`, ניסיון חוזר ל־`clip`, הבדיקה מול הנגינות); [[course-change-checklist]] (פותחים, תדריכי 7–8) | tsc, ‏test:gate, ‏R3, ‏levelTestPaths |
| B7 | לוג כיול על הערכה של הבעלים (O3, ‏O11) | |
| B8 | סקירה עצמאית של הבנייה | |

---

## 14. תוכנית בדיקה

### 14.1 יחידה (`tests/drumCharts.test.ts`, ‏`tests/drumGolden.test.ts`)

**הנגינות הסינתטיות:** הגרובים של הרתמה (7.8.1); **ריצוד גאוסי עם SD = סף `time:steady` של השלב** (25/16/11) **בטמפו העליון של הרמה** (10.1); רפאים ב־N(32, 10); 5% מכות חסרות; קראש על ה־1 של כל אות; Fill כל 4–8 תיבות; **כיול סנר בלבד (כמו `VelStep`), כיול רווי (`loud ≥ 125` פעמיים), ופד בלי רגישות לעוצמה (`velFixed`)**. **seeds קבועים.**

**(א) `performanceOrder`:** ‖: :‖ עם "3x"; ‏1/2 ו־1.–3.; ‏D.C. al Fine; ‏D.S. al Coda; **‏D.S. עם סיומות → במעבר השני הסיומת האחרונה בלבד**; הפסקה ארוכה; ‏V.S. **בלי השדות החדשים: זהה לפלט השמור** לכל יצירה ולכל leadsheet.

**(ב) `routes`:** כל שגוי שונה מהנכון; ‏`resync`; פענוח מ־`playBar`; ‏`volta1Twice`/`skipVolta2` מול כלל הסיומת האחרונה.

**(ג) המחולל** (12 × 3 × 200 הגרלות):
- החוק של 8.4 ברמות 4–12: ≥ 2 עוגנים בחלון; "גרוב בלבד" לא מאשר; הבנייה נגמרת; תבנית הגיבוי עומדת בחוק; אין עוגן על 1 או על ה"וְ" של 4 לפני אות.
- **כל חלון החלטה ≥ 2 תיבות** (ברמות 4–6: הפס חוזר באות שמתחילה ≥ 2 תיבות אחרי היעד; סבב 5, S9).
- **עמודים (7–12):** כל קפיצה והיעד שלה באותו עמוד; אין D.C.; לכל מסלול שגוי, החלון בעמוד אחד; אין דמות בתיבה הראשונה של עמוד 2.

**(ג2) קושי שווה ומבנה:** לכל (רמה, גרסה) על 64 הרשומות: תקציב (6.3), סימנים, מספרי דמויות, תאים והכנות, וקבוצת הסגנונות **זהים**; ‏`graded ≥ 6`; **3 תיבות בסיס לכל אזור עם יחידות, בלי צד חופשי של דמות שכנה**; **מיקומים רק מטבלת 7.2**, דמות אחת לתיבה, ‏≥ 6 דמויות מפעמה 3; **כל הדמויות הנשפטות בסגנון אחד**; בפאנק כולן ארוכות; תיבות דפוס ותאי `rhythm` רק ב־rock/pop/shuffle; רמה 3: 4 + 2; ברמות 7–10 אזור rock/pop/shuffle לפחות אחד; לכל היותר 3 יחידות נשפטות ברצף; **יחידה בקטע שחוזר נשפטת רק במעבר הראשון** (סבב 5, S5); **`chartGen` תלוי רק ב־`spec`**.

**(ד) ניווט (shadow), רמות 4–12:** נכון → אין טענה; כל שגוי → מזוהה בתוך החלון; התאוששות; שתי טעויות; "אבוד"; ‏10% דמויות חסרות → אין טענה; כל הדמויות של האות האחרונה הוחמצו → אין טענה; ‏`rest` בלי שקט לא נחשב; **עוגנים אחרי חזרת פס `linear` לא נספרים**; **רמות 1–3: `measured = false`**.

**(ה) אסטרטגיות: הרתמה עצמה, על פלט `chartGen` (סבב 5, X3):** הבדיקה בונה **נגינות שלמות** על צ׳ארטים אמיתיים של `chartGen` (לא שיעור לדמות כפול בינום), עם בסיס משותף לאזור, באותן ספריות אסטרטגיות של 7.8.1, ‏N ≥ 2,000 לתא:
- **כל אסטרטגיה שלא קוראת עוברת את כל היחידות הנשפטות: ≤ 5% מהנגינות**, בכל רמה, סגנון, טמפו ו־SD של השלב.
- **כל קורא** (`readerSK`, ‏`setup1`, ‏`setup2` (מרמה 7), ‏`fillafter`, **`setupK`, ‏`setupA`, ‏`answerK`, ‏`crash1`, ‏`crash1L`**) **נכשל ≤ 5%**. ‏`readerN` ו־`readerStop` (רק תאי `rhythm`) מדווחים (7.8.2).
- **הספרייה (סבב 6, S4):** כל האסטרטגיות של 7.8.1, כולל **תת־קבוצות קבועות של מיקומים** (3 הטובות לכל סגנון, מסריקה של כולן), ‏`guess4c`, ‏`smear`/`smear2`/`smears`/`smearh`, ‏`spray8k`, ‏`hatsonly`, ‏`guess8`; **צ׳ארטים עם שני אזורים** ברמות 7–10 (דמויות בפאנק/halftime/onedrop ותאי `rhythm` באזור rock עם בסיס משלו), ועמודת "דמויות לבד".
- **`smear2` ו־`smears`:** מותר להם לעבור דמויות קצרות (D20), **אבל לא את הנגינה**: היחידה המדויקת לשמינית בכל צ׳ארט מרמה 7 עוצרת אותם (≤ 5%).
- **הכנות:** ‏`readerSK` (בלי הכנה) עובר `setups` ≤ 5%.
- **רמות 3–6:** ‏`setup2` נכשל, ושורת המשוב נכונה.
- דמות על בקביט → לא נשפטת; רפאים → לא ראיה; **השמטת היי־האט בלבד בתא הדמות → לא `STROKE`**; **ברמות 3–6: השמטת היי־האט עם הקיק על 1 ו־3 → התיבה נכשלת**; **הדגשת היי־האט → לא E3**; **הדגשת קראש ברכיבה על קראש (`crashacc`) → E1a מחוץ לדמות → נכשל**; קיק לבד בלי E3/E4k → לא ראיה; סקציה לא במכנה; **כיול null → E3 כבוי ו־`noVel`**.
- **(ה2)** נפילה לחתימת הסגנון ≤ 1%.

**(ו) זמן, בלי ExpNote באזורים:**
- רוק בשש-עשריות עובר; סווינג ♩120 ביחס 2.0 עובר; שמיניות ישרות ב־♩120 נכשלות ב־`time:swing`; סווינג ♩240 (נוכחות) עובר.
- **רייד ברבעים: ב־swing ‏`amt 9`, ב־swing2 לא נשפט.**
- תיבה ריקה → `time:drop`; **תיבת הפסקה נכונה → `time:drop` לא נבדק בה**; האצה של 4% → `time:drift`; היסט קבוע של +70 מ״ש ב־♩120 בשמיניות → משובץ נכון, `time:steady` עובר.
- רכיבה על קראש → `time:voice` עובר; בלי מצילה ובלי היי־האט → נכשל.
- שינוי "new tempo" מ־♩100 ל־♩132 עם תיבת קליק: נגינה ב־132 → עובר; נשארת ב־100 → `time:tempo` נכשל.
- **לא מדיד → לפי הטבלה של 7.10** לכל שורה.
- אף מדד מ־`goal.swing/pocket/swell/song/landing/modulation/prog` לא מופיע.

**(ז) דמויות:** ens ארוכה בלי קראש נכשלת; רכיבה על קראש: קראש מודגש (E1a) עם קיק עובר, רגיל בלי קיק נכשל; **הכנה לדמות על 1 אחרי תיבת דמות: התאים בסוף התיבה הקודמת לא נספרים שם, והתיבה הקודמת לא בסיס** (סבב 5, S2); **ברמות 3–6: הכנה של פעמה לפעמה 1 כתובה, על פעמה 4 של תיבת הדפוס הקודמת → התיבה הקודמת עוברת** (סבב 6, B3); **תיבה ארוכה: קראש על ה־1 ודמות ארוכה על 3 → עוברת; קראש נוסף על ה"וְ" של 3 → נכשלת; דפוס קבוע של 4 קראשים → נכשל** (סבב 6, B1); **תשובה לדמות על ה"וְ" של 4 שנכנסת לתיבה הבאה: כנ"ל**; **בפאנק: דמות קצרה → shadow, ארוכה → נשפטת בכלל התיבה הארוכה בלבד**; חנק; סקציה; **תיבה עם הדמות וגם 4 מכות סנר נוספות → הדמות לא נחשבת**; **הכנה של 2 פעמות → עוברת; תשובה של פעמה → עוברת; שתיהן ועוד מכות → לא**; **רמות 3–6: דמות על 3 ומכת סנר על 1 → התיבה נכשלת**.

**(ח) הכנות, Fill, הפסקות, נחיתות:** בקביט בחלון לא הכנה; הכנה נכונה ודמות שהוחמצה → שורה אחת; תיבת רוק רגילה לא Fill; פעמה שקטה לבד לא Fill; ‏Fill של פעמה אחת → Fill; 5 מכות יד חדשות → Fill; שתי מכות בתיבת הפסקה → נכשל; צ׳יק של `hhPedal` ורפאים בהפסקה → לא נספרים; ‏Fill שנגמר בקראש וסנר על 1 → `landing:chart` עובר; **הכנות בפאנק → `setupShadow`, לא במכנה**.

**(ט) דינמיקה (סבב 5, X4, ‏S3):** רצועה אחת → `oneDyn`; ‏p ואז f → הפרש מכויל ≥ 0.15; **p על רייד ו־f על היי־האט (כל כלי באזור אחד) → אין כלי משותף → `amt 9`**; אזור p עם רפאים ועם velocity × 0.6 → מדיד; **כיול סנר בלבד: קרשנדו p → f בעקומה לינארית, דוחסת ומרחיבה → עובר; שטוח → נכשל; `loud ≥ 125` → ניסיון חוזר; רווי פעמיים → `clip`**; **הכול ב־127 על פד שלא רווי → נכשל (לא `clip`)**; **היי־האט (או היי־האט וקיק, או רייד) ב־127 ושאר הנגינה שטוחה → נכשל, לא `noDyn`** (סבב 6, B4); **`clip` ונגינה עם חציון סנר ≤ 110 → `recal`**; **מעט מכות → `noDyn`, לא `amt 9`**; **2 כיולים שנכשלו → `velFixed` ו־`noVel`, בלי לולאה**; **`velFixed` ונגינה עם IQR ≥ 20 → `recal`**; **אין כיול → השער מריץ `VelStep`**; ‏sfz → E3.
- **(ט2)** `band.figures` מרמה 3; בלי figures → פלט זהה.
- **(ט3)** `honestLines`: עד 2 שורות, בסדר.
- **(ט4) המטריקות (סבב 4, B5, ‏S10):** נגינה נקייה של **d-chart-1** (כולה סלאשים): ‏`units.time` = מספר תיבות הזמן הכתובות (≥ 8), ‏`accuracy = 1`, ‏`drillScore > 0`, ‏`drillDifficulty = 990`, ‏`reviewOf` מחזיר `chart` עם שבב "זמן 8/8", בלי `notes`, ו־`share = 1`; **`TakeReview` מציג את השבב ולא "0 / 100"**; ‏`missLine` בנגינה לא נקייה מחזיר שורת chart. אותו דבר ל־d-chart-12 (1720), עם שבבי דמויות.

**(י) פריסה:** כל אות פותחת שורה; ‏span ≤ 4 לשורה (5 ב־390); **≤ 6 שורות לעמוד וסכום ≤ 416 ב־320** (6.3); ‏R1 ≤ 2 פריטים לתא וטקסט ≥ 11 פיקסלים; ‏R2 בכל שורה עם `rhythm`; **אין תא `notes`**; ראש ≥ 9 פיקסלים; כל צ׳ארט נכנס (12 × 3 × 20); **`at` מצביע על התא הכתוב אחרי חזרה וקפיצה; `beats` משנה את קצב הסמן בתא; `showNow = false` לא עוצר את `pageAt`**; ‏**`ChordChart` בלי השדות וה־props החדשים זהה ל־DOM השמור**.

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
- **השער:** בלי `kit.vel.snare` → `VelStep` מוצג לפני הנגינה הראשונה, **בלי "דילוג"**; פד ש־velocity שלו קבוע → אחרי 2 סבבים "velocity קבוע" והנגינה מתחילה (לא נתקע); ‏`kit.velFixed` שבוטל בנגינה → `VelStep` שוב; ‏`clip` → כרטיס הערכה עם "לכייל מחדש".
- **מבחן הרמה:** בלי `kit.vel.snare` אין שלב d-chart; עם כיול יש.
- **מסך הנגינה, לכל פריט (36 × 2 × 2), הגרלה קבועה:** בלי גלילה; סכום גובהי השורות נכנס; ראש ≥ 9 פיקסלים; טקסט R1 ≥ 11.
- **אין מפת דרך ואין סדר פרוש, במסך הנגינה (לפני ובמהלך), במסך הסקירה, ולאורך מחזור hands-free אחד:**
  - `[data-roadmap]` (כל ערך) = 0; ‏`[data-rm-section]` = 0; ‏`[data-road-section]` = 0; ‏`[data-song-chart]` = 0; ‏`figure.roadmap` = 0;
  - `[data-chart-written]` = מספר התאים **הכתובים**; ‏`[data-chart-letters]` קיים.
- **הסקירה:** 2 שורות ב־320×720, ‏3 ב־390×844; "×2"; עד 2 שורות כישלון; **שבבי chart, בלי "0 / 100"**.
- **זמן לימוד:** ‏`data-prep` לפני כל צ׳ארט חדש, לא אחרי void ולא בלולאה.
- **סמן:** ב־1–3 הפס עוקב אחרי קפיצות; **ב־4–6 הפס נעלם בנקודת החלטה וחוזר על ה־1 של האות הראשונה שמתחילה ≥ 2 תיבות אחרי היעד**; ב־7–12 אין פס ואין הבזק אות; ‏`data-read-ahead` רק עם המתג.
- **עמודים (7–12):** עובר ל־2 ב־V.S. בלבד; אין חזרה לעמוד 1.
- **RTL:** ‏`dir="ltr"`, ‏`bdi`. **צילומים:** ‏`SHOTS=1` → ‏`docs/drum-chart-shots/`.

---

## 15. שאלות פתוחות לבעלים

**החלטות הבעלים, 2026-12-05** (שאלות 24–28 ו־31 בלוח; השורות מטה מסומנות):
- **O1, ‏O4, ‏O5, ‏O10, ‏O13, ‏O14, ‏O15, ‏O17** (החבילה הרגילה): לפי ההמלצה.
- **O18, ‏O21:** לפי ההמלצה: הכנה של פעמה אחת עד רמה 6, ושל 2 פעמות מרמה 7; כיול סנר פעם אחת (כ־30 שניות), עם אפשרות "velocity קבוע".
- **O8, ‏O12:** לפי ההמלצה: שני עמודים מרמה 7, הסדר H′, וביג־בנד (11–12) רק אחרי קורס הג׳אז בתופים.
- **O7, ‏O3, ‏O11:** לפי ההמלצה: שלב קריאת הצ׳ארט במבחן הרמה מזכה רק ברמות 1–3; עד 30 נגינות בלי ציון כדי ללמוד את הסגנון של הלומד; החיווי "טעית כאן" רק אחרי בדיקה של 30 נגינות עם טעויות מכוונות וזיהוי של 90% לפחות.
- **O2, בשינוי של הבעלים:** הסמן נעלם בהדרגה, עם הודעה קצרה ללומד כשהוא נעלם, אולי תג לנגינה הנקייה הראשונה בלי סמן, ומתג נגיש ומסודר מעל הצ׳ארט שמחזיר אותו (6.4.1).
- **Q31 (לכל הקורסים):** הרעיון של רמז שנעלם בהדרגה יכול לחול גם על קריאה מתווים בקורסים אחרים, אבל **פיצ׳ר משותף חדש נבדק קודם בקורס הפסנתר** (6.4.2).
- **פתוחות:** O6 (זמן העיון: ההצעה עומדת, אבל הבעלים לא ענה עליה בנפרד), ‏O19, ‏O20, ‏O22, והתג של 6.4.1.

| # | שאלה | המלצה |
|---|---|---|
| O1 | משפחה חדשה `d-chart`? | **כן** · **הוחלט 2026-12-05** |
| O2 | ~~סמן מלא ב־1–3; ב־4–6 סמן שנעלם בכל נקודת החלטה; בלי סמן מ־7; "קריאה קדימה" מ־9~~ → **הוחלט 2026-12-05, בשינוי של הבעלים:** אותם שלבים, **ועוד** הודעה קצרה ללומד כשהסמן נחלש (ברמה 4 וברמה 7), מתג נגיש מעל הצ׳ארט שמחזיר את הסמן המלא, ואולי תג לנגינה הנקייה הראשונה בלי סמן (6.4.1) | **כן, עם התוספות** (ההמלצה המקורית superseded) |
| O3 | התאמת סגנון ב־shadow עד 30 נגינות לסגנון על הערכה שלך? | **כן** · **הוחלט 2026-12-05** |
| O4 | הדמויות בלהקה בקול הקומפינג (מרמה 3)? | **כן** · **הוחלט 2026-12-05** |
| O5 | צ׳ארטים מבחוץ? | **לא בגרסה הזו** · **הוחלט 2026-12-05** |
| O6 | זמן עיון עד 90/120/180 שניות לפני כל צ׳ארט חדש, שהקשה מקצרת? | **כן**; ב־L9–12 ≈ 3–4 נגינות ל־10 דקות · **פתוחה:** ההצעה עומדת; הבעלים לא ענה עליה בנפרד (השאלה 25r עסקה בסמן) |
| O7 | שלב במבחן הרמה: d-chart-5 ברצועה משלו, ‏MIDI בלבד, שמזכה רק ברמות 1–3 של d-chart, וצ׳ארט לפי היום? | **כן** (11.2) · **הוחלט 2026-12-05** |
| O8 | עמודים: **שני עמודים מרמה 7** (במקום 8; ‏"Solo 2" עובר ל־8), הדף מתהפך רק קדימה ב־V.S., וכל קפיצה והיעד שלה באותו עמוד? | **כן** (6.3) · **הוחלט 2026-12-05** |
| O10 | MIDI בלבד? | **כן** · **הוחלט 2026-12-05** |
| O11 | ניווט ב־shadow עד בדיקה: 30 נגינות עם טעויות מכוונות (≥ 90% זיהוי), ‏10 נגינות נכונות בלי הדמויות של האות האחרונה (0 טענות), 0 טענות שווא; **ברמות 4–12**. אחר כך `not`, ‏`almost` עם התאוששות | **כן** · **הוחלט 2026-12-05** |
| O12 | **H′** (1–7 ב־990–1415; ‏8–10 בלי סווינג ב־1430–1500; ביג־בנד 11–12 אחרי d-jazz), או **H**, ‏**A** או **B** | **H′** · **הוחלט 2026-12-05** |
| O13 | "קצר = תוף או מצילה חנוקה, ארוך = קראש" כמוסכמה שלנו? | **כן** · **הוחלט 2026-12-05** |
| O14 | צ׳ארט חדש בכל נגינה, **כולל "שוב"**; אותו צ׳ארט רק בלולאה ואחרי void? | **כן** · **הוחלט 2026-12-05** |
| O15 | דמות קצרה בקיק לבד, בלי הדגשה, נחשבת? | **לא.** סנר וקיק; קיק לבד רק מודגש או עם הפסקת זמן · **הוחלט 2026-12-05** |
| O17 | **להעביר את b-read-11 (בס) לסימני `ChartSign`**? זה משנה את התצוגה של רמה קיימת | **כן, אחרי שהתופים נבנים**, בצעד נפרד עם צילומים · **הוחלט 2026-12-05** |
| **O18** | **ברמות 3–6 הכנה היא של פעמה אחת לכל היותר**; הכנות של 2 פעמות מרמה 7? **המחיר:** לומד שמכין 2 פעמות לדמות על 3 מנגן על פעמה 1, ושם זה נראה כמו ניחוש, ולכן **נכשל ב־83.7%–90.4% מהנגינות** ברמות 3–6 (7.8.3; בטיוטה 5: ‏70–88%). **התקדים:** ‏d-song כבר מלמד הכנה של **פעמה אחת, שתי מכות סנר**, לפני מכות הלהקה (‏drumSong.ts:178–187), כך שרמות 3–6 ממשיכות מה שהלומד מכיר. התדריך ושורת המשוב אומרים את זה | **כן** · **הוחלט 2026-12-05** |
| **O19** | **בפאנק נשפטות רק דמויות ארוכות** (קראש), בכלל התיבה הארוכה (D17, ‏D19); דמויות קצרות בפאנק ב־shadow? **המחיר של החלופה:** כששופטים גם קצרות, קורא נכון נכשל עד 53.0% (‏18.6% בסף רחב שצריך 9 מ־12); בארוכות בלבד: קורא 0, לא־קורא עד 2.5% (7.8.4) | **כן** (ארוכות בלבד). **עוד פתוחה:** לא הייתה בלוח השאלות של 2026-12-05 |
| **O20** | **מרמה 7: ‏12 דמויות, דמות אחת לתיבה, צריך 10** (D18), על שני עמודים (O8)? **החלופה:** 2 דמויות בתיבה (12 ב־10 תיבות), ואז קורא שמכין את שתיהן נכשל ב־20.6%–25.4% (rock/halftime) וב־75.5%–83.5% (רשת 12) (7.8.4) | **כן**. **עוד פתוחה** (לא בלוח של 2026-12-05); שני העמודים שמאפשרים אותה אושרו (O8) |
| **O21** | **כיול סנר חובה לפני d-chart, פעם אחת, בשער** (‏`VelStep` עם `noSkip`, ≈ 30 שניות, פעם אחת לערכה)? **בלי מבוי סתום:** פד שלא חש בעוצמה → אחרי 2 סבבים "velocity קבוע" (`noVel`), והסמן מתבטל אם הנגינות מראות שהפד כן חש בעוצמה. **`clip`** רק אם גם ניסיון חוזר רווי, ומתבטל אם הנגינות לא רוויות. **מבחן הרמה:** בלי כיול, שלב d-chart נשמט (11.2) | **כן** (7.5) · **הוחלט 2026-12-05** |
| **O22** | **דמות קצרה נשפטת בדיוק של שמינית אחת** (הצד החופשי מתיר מכת הכנה או תשובה בשמינית הסמוכה), **והמיקום המדויק נשפט בדמויות ארוכות ובתאי `rhythm`**, עם יחידה מדויקת לשמינית בכל צ׳ארט מרמה 7 (D20, ‏10.3)? | **כן** (D20). **עוד פתוחה** (לא בלוח של 2026-12-05). **פתוח גם:** תוצאות ההשוואה `harness.py 1000 b2` (‏`DC_B2=noans|unison`) לא נכתבו ב־7.8.4 |

- **O9** בוטלה בטיוטה 3. **O16 הוכרעה** (הרכז, 2026-12-04): **הלהקה ממשיכה לנגן את הדמויות בכל הרמות** (D8, ‏5.6). ‏**O18** נשארת, עם המחיר (סבב 5, N6).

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

### סבב 4 (על `e8c54b18`): לא נקי. 6 חוסמים, 11 תיקונים, 8 הערות קטנות. טופל בטיוטה 5, **חלקית** (סבב 5)

| ממצא | הטיפול |
|---|---|
| **B1** ספציפיות רק על מכות יד | 7.1 (כל סוגי הראיה נספרים מחוץ לדמות; ‏E3 רק ליד וקיק; ‏`STROKE`: השמטת זמן לבד לא עונה על דמות), ‏7.8, ‏(ה). **ברמות 3–6 E4k נשאר פתוח (סבב 5, X1); נסגר בטיוטה 6** |
| **B2** ניחוש ברמות הרבעים | 7.2 ו־10.3, ‏D15, ‏7.8.3, ‏O18, ‏(ה), ‏(ז). **`hatdrop13` ו־`launder` נשארו פתוחים (סבב 5, X1); נסגרו בטיוטה 6** |
| **B3** סלאשים ריתמיים | 5.3 (`rhythm` לא ExpNote; ‏`anyOf` בוטל), ‏7.2, ‏7.8.3, ‏(ה). **תאי רבעים לא נבדקו (סבב 5, X2); נסגר בטיוטה 6** |
| **B4** שורה רביעית ב־`D_FORM` | 11.2 (רצועה `chart` משלה; ‏`D_FORM` לא נגעים בו; הפורט של הסוקר), ‏11.1, ‏(יב) |
| **B5** d-chart-1 בלי יחידות | 5.4 (`units.time` ברמות 1–2; ‏`graded ≥ 6`), ‏(ט4) |
| **B6** קרדיט על מה שלא נמדד | 11.2 (נקי → רמות 1–3 בלבד, בלי `own`), ‏6.4 ו־8.5 (מרמה 4 הסמן לא עוזר בקפיצות; ניווט ב־shadow מ־4), ‏O2, ‏O7, ‏O11 |
| S1 עקומות velocity | 7.5, ‏7.8, ‏7.9, ‏(ט). **הניח כיול לכל פד, שלא קיים (סבב 5, X4); נסגר בטיוטה 6** |
| S2 סגנונות כקלט | 5.3, ‏10.1 (עמודת סגנונות), ‏10.3, ‏(ג2) |
| S3 ‏`ChordChart` | 2.1, ‏6.1 (`at`, ‏`showNow`, ‏`pageAt`, ‏`beats`, אריזה לפי span), ‏(י) |
| S4 הסיומת אחרי קפיצה | 5.2, ‏3.3, ‏(א), ‏(ב) |
| S5 עמודים | 6.4, ‏10.3, ‏O8, ‏(ג), ‏14.2 |
| S6 הכנות ותשובות | 7.1 (צד חופשי אחד), ‏9.1 (חלון של 2 פעמות מרמה 7), ‏7.2 ו־O18 (רמות 3–6), ‏7.8.3 |
| S7 ניחוש בפאנק | 7.2 (12 דמויות), ‏7.8.3. **נבדק על מיקומים לא נכונים ובבינום (סבב 5, X3); נסגר בטיוטה 6** |
| S8 בסיס קצר | 7.1 (3 תיבות בדיוק; אין 1–2 ולא 4), ‏10.3, ‏7.8.3, ‏7.10 |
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

### סבב 5 (על `e825444f`): לא נקי. 5 חוסמים, 9 תיקונים, 6 הערות קטנות. טופל בטיוטה 6
**שינוי תהליך:** כל כלל ציון תוכנן על **רתמה אחת** (`harness.py`): צ׳ארטים אמיתיים מכללי המחולל, נגינות שלמות עם בסיס משותף, ספרייה קבועה של אסטרטגיות (של הסוקר ושלי), והמקרה הגרוע לכל רמה וסגנון (7.8).

| ממצא | הטיפול |
|---|---|
| **X1** ‏E4k ו־E3 ברמות 3–6 (`hatdrop13`, ‏`launder`) | 7.2: ‏E4k לא נחשב; בפעמה שלא כתובה אף לא E1/E2/E2u/E3; התדריך (חריג ל־O15); 7.8.3; ‏(ה) |
| **X2** תאי `rhythm` ברבעים (`qspray`) | 7.2: תיבות `rhythm` ברבעים הן תיבות דפוס (2–3 מ־4 פעמות, דפוס מדויק על 4 הפעמות); 10.3 תוקן; 7.8.3 |
| **X3** ריסוס על נגינות שלמות, בסיס רועש, 2 דמויות בתיבה | 7.1 (הסף קבוע, לא מהבסיס; צד חופשי אחד לתיבה), 7.2 (מיקומים בטבלה, דמות אחת לתיבה, סגנון אחד לצ׳ארט), ‏D17/O19 (פאנק: ארוכות בלבד, עם המספרים), ‏O20, ‏7.8 (הרתמה), ‏(ה) |
| **X4** כיול סנר בלבד | 7.5 (טווח הסנר לכל הפדים דרך `velRange`; כיול נדרש בשער, O21; ‏null → `noVel`; מעט מכות → `noDyn`, לא כישלון), 7.8.5 (`dyn6.py` על הכיול השמור), ‏7.9, ‏7.10, ‏11.1 |
| **X5** תקציבים | 6.3 (טבלה לכל רמה: תיבות, span, שורות, פיקסלים ב־320/390; ‏≤ 6 שורות לעמוד; שני עמודים מרמה 7), ‏10.1, ‏(י) |
| S1 רכיבה על קראש | 7.1 (E1a), ‏7.2, ‏8.1, ‏`crashacc` ב־7.8, ‏(ה), ‏(ז) |
| S2 צד חופשי שחוצה תיבה | 7.1, ‏10.3, ‏הרתמה (spill בין יחידות), ‏(ז) |
| S3 127 בנגינה | 7.5 (תקרה רק מהכיול; 127 = הערך העליון; שמירה מפני הכאה), 7.8.5, ‏(ט) |
| S4 סגנונות לא מדומים | 7.2 (halftime, ‏onedrop, ‏swing2, ‏ballad, רכיבה על קראש ברתמה; בוסה/סמבה shadow), 7.8 |
| S5 כתוב מול מנוגן | 5.4, ‏5.6, ‏10.3, ‏(ג2). **הרתמה לא מדמה חזרות; זה נבדק במבחן (ג2)** |
| S6 טבלת ההכנות ריקה | 7.8.3 (ההכנות מהרתמה) |
| S7 אתר ההגרלה ו־`sectionMode` | 11.1, ‏11.2 (`Drills.tsx:3309`, ימים מאז epoch, `'read'`) |
| S8 תערובת פאנק | 7.2 (סגנון אחד לצ׳ארט), ‏(ג2) |
| S9 חזרת הפס | 6.4, ‏8.3, ‏(ג), ‏14.2 |
| N1 הוכחת הרצועה | 11.2 (ההוכחה בקוד) |
| N2 ‏`velRange` | 7.1, ‏7.5 |
| N3 ‏`rhythm` במבחן | 10.3, ‏11.2 |
| N4 ‏`accuracy = 0` | 5.4 |
| N5 יחידות E3 | 7.1, ‏7.8.1 (‏+35 = ‏0.5 ביחידות 40/110) |
| N6 ‏O18 | 15 (המחיר והתקדים) |

### טיוטה 8 (2026-12-06): החלטות הבעלים, בלי סבב סקירה
- החלטות 2026-12-05 (סעיף 15, הרשימה בראשו); ‏O2 בשינוי של הבעלים (6.4.1); הערה לכל הקורסים (6.4.2).
- **המציינים של טיוטה 7:** ‏`O18COST` = ‏83.7%–90.4% (7.8.3); ‏`RHROWS` ו־`RH712` מ־7.8.1 ו־7.8.3; שורות O19, ‏O20, ‏O22 מ־D17, ‏D18, ‏D20 ו־7.8.4. **הוחלפו בשורת "פתוח":** ‏`B3OLD` (המספר לא נשמר), ‏`DYNSUM` (תוצאות `dyn7.py` לא נכתבו; 7.8.5 היא הרצת dyn6), ‏`NOTE101` (לא ידוע), ומספר היחידות המדויקות ב־`GEN103`.
- **פער שנמצא:** הכותרת אומרת "אחרי סבב סקירה 6 (סעיף 17)", אבל הסיכום של סבב 6 לא כתוב כאן (הסעיף נגמר בסבב 5). **פתוח.**
