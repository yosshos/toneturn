# SPEC-DRUM-CHARTS: קריאת צ׳ארט מקצועית בתופים (v1)
Doc status: canonical — draft 1, before independent review; not for build: professional drum-chart reading in the drums course: new family d-chart (d-chart-1…d-chart-12) on the reading axis; a written-chart renderer (time and rhythmic slashes, figures cued above the staff, road-map signs drawn once per written bar); play-time grading by time feel and figures, with style fit in shadow mode; a navigation check by closed-set route hypotheses; a figure-stab layer in the band; one-screen chart layout on a phone (2026-12-04)

טיוטה 1, 2026-12-04, **לפני סקירה בלתי תלויה**. נבדק מול `redesign-v2` ב־`9d0fa95c`. **לא לבנייה** עד סבב סקירה נקי ([[spec-review-until-clean]]). הבקשה של הבעלים מ־2026-12-04: קריאת צ׳ארטים לתופים ברמה מקצועית.

**הערה על שורת הסטטוס:** `tests/specsIndex.test.ts` מתיר רק canonical / partly superseded / superseded / historical. לכן, כמו ב־SPEC-SAX וב־SPEC-COURSE-REGISTRY, הסטטוס הוא canonical והמילה "draft" נמצאת בתיאור. המסמך **לא** מחייב בנייה.

**קלט:**
- הקוד: `src/ui/DrumViews.tsx`, ‏`src/engine/drumNotation.ts`, ‏`src/engine/drills/{drumSong,drumJazz,drumMore,drumTop,drumTheory,drumAnalyze,drumChoke,roadmap,timeline,drums}.ts`, ‏`src/engine/levelPlacement.ts`, ‏`src/engine/stageCPlacement.ts`, ‏`src/engine/progressModel.ts` (‏`gradeHint`), ‏`src/engine/{axes,courseSections,path}.ts`, ‏`src/engine/band.ts`.
- המסמכים: SPEC-PROGRESS-MODEL v12.18 (PM), ‏SPEC-DAILY-ALLOCATION v16.6 (DA), ‏SPEC-LEVEL-TEST v2.12 (LT), ‏SPEC-SKILL-MAP v7 (SM), ‏SPEC-BADGES v13.9, ‏SPEC-DIAGNOSTIC-FEEDBACK v12.4 (DF), ‏SPEC-COURSE-REGISTRY v1 (R1, טיוטה; **נקרא בלבד, לא שונה**), ‏docs/research/DRUMS_NICHE_PLAN.md, ‏docs/research/DRUMS_CURRICULUM.md.
- מחקר רשת שנעשה למסמך (סעיף 16).

**סימון מקורות:**
- **[V]**: המקור (PDF או עמוד) נקרא ממש במחקר למסמך הזה, והטענה נמצאת בו.
- **[?]**: מתקציר חיפוש, מרשימת חנות או מהזיכרון. **לא אומת.** לא נכנס לאפליקציה כעובדה ולא מזין קוד.
- **[code]**: נקרא בקוד ב־`9d0fa95c`. **[calc]**: חשבון שלי. **[הצעה]**: הצעה שלי בלי מקור, מסומנת בכוונה.

**הוראות הבעלים שחלות כאן:** [[no-claude-composed-music]] (רק גרובים ודמויות שנוצרים מכללים, וזה מאושר לתרגילים), [[us-copyright-law]], [[exercise-fits-one-screen]], [[timing-cue-always]], [[hands-free-practice]], [[diagnostic-feedback]], [[compact-questions-feedback]], [[drums-tested-on-ekit]], [[only-verified-theory]], [[course-change-checklist]], [[path-step-symbols]], [[brief-before-task]], [[no-two-layers]].

**יחס למסמכים אחרים:** המסמך **לא** משנה מזהה קיים של משפחה, רמה או פריט. הוא לא משנה את התוכן של d-song, ‏d-jazz, ‏d-read, ‏d-form או d-notation. הוא מוסיף משפחה אחת ומרחיב שלושה מנועים קיימים (התווים, הניתוח והלהקה). אין כאן מערכת מקבילה.

---

## 1. מטרות, ומה לא

**המטרה:** הלומד מקבל צ׳ארט כמו מתופף עובד ומנגן אותו נכון עם הלהקה. כלומר:
1. **סלאשים:** "play time" בסגנון שכתוב, וסלאשים ריתמיים (סלאש עם גבעול = הקצב הזה, הצליל שלך).
2. **דמויות אנסמבל** מעל החמשה, עם הכנה (set-up) לפניהן, ודמויות של סקציה (רקע) שמנגנים בתוך הזמן.
3. **מפת הדרך:** חזרות, סיומת 1/2, ‏D.S., ‏D.C., ‏Coda, ‏Fine, הפסקות ארוכות, סימני "fill", אותיות קטע, דינמיקה, הוראות סגנון וטמפו.
4. **דמויות קומפינג** בביג־בנד.
5. **קריאה קדימה ושמירה על המקום.**

**לא במסמך:**
- ייבוא צ׳ארטים מבחוץ (PDF, MusicXML). ראו O5.
- מיקרופון וערכת תופים אקוסטית. הרמות כאן הן MIDI בלבד (O10).
- שינוי של d-song 5 (קריאת מפת דרך). היא נשארת כמו שהיא. 9.4 מסביר למה היא לא מספיקה.
- תצוגת הנתיבים (lanes) ומשחק ה־Highway נשארים אפשרות ומשחק. ברמות d-chart התצוגה היא תמיד תווים, כמו ב־d-read.

---

## 2. המצב היום (נמדד ב־`9d0fa95c`)

### 2.1 הכתב
- `DrumScore` מצייר חמשת כלי הקשה: ראשי x למצלתיים, הדגשות, תווי רפאים בסוגריים, היי־האט פתוח "o", אצבוע, טרמולו, טריולות, חזרת תיבה (`drum.repeatBars`) והפסקה של כמה תיבות (`drum.mbRests`) [code: DrumViews.tsx:208–315].
- **הוא מצייר את `drill.notes` לפי סדר הנגינה.** כל תיבה שמנגנים מופיעה בתורה, כולל חזרות [code: drumSong.ts:155–212, ‏roadmap.ts:93–116].
- על מסך צר מ־400 פיקסלים יש **תיבה אחת בשורה**, וחלון של שתי שורות שעוקב אחרי הנגינה [code: DrumViews.tsx:113–125]. זה נכון גם ל־320 וגם ל־390. בתיבה אחת בשורה אי אפשר לקרוא קדימה.
- **אין סלאשים.** החיפוש מצא רק סלאשי טרמולו [code: drumTheory.ts:258, ‏DrumViews.tsx:101].

### 2.2 מפת הדרך
- `DrumRoadMap` רץ בשני מצבים [code: DrumViews.tsx:149–198]:
  - **live:** בלוקים של קטעים, הקטע הנוכחי מואר, ורמז "→ פזמון" תיבה לפני.
  - **written:** מחרוזות הסימנים (`drum.chartSigns`) ומונה תיבות.
- ב־d-song 5 הסימנים נכתבים, **אבל החמשה מתחת מציירת את הסדר הפרוש** [code: drumSong.ts:404–444]. למשל, הבית מופיע שלוש פעמים ברצף. **החמשה מסגירה את המסלול.** לכן d-song 5 מלמד את הסמלים, אבל לא את הקריאה עצמה.

### 2.3 בונה השירים
- `buildSong(spec, SongSection[], SongOpts)` כותב גרוב לכל קטע, מעבר לפני קטע (`fillBefore`), מכות אנסמבל (`hits`: קראש וקיק, והכנה של שתי מכות סנר לפני; עם `tripSetup` ההכנה בטריולות), סטופ, סוף, דינמיקה ומשקל [code: drumSong.ts:137–247].
- **בקטע של מכות, הלהקה בדרך כלל `tacet`** [code: drumSong.ts:397, ‏drumJazz.ts:90]. כלומר הלהקה **לא מנגנת את הדמויות**. ב־`band.ts` אין שכבה של מכות אנסמבל, יש רק קצבי קומפינג [code: band.ts:175–368].

### 2.4 הניתוח
- `analyzeDrumTake` מתאים כל מכה לתו כתוב לפי כלי וזמן, וקובע ציון לפי שלבים (`DRUM_TIERS`) [code: drumAnalyze.ts].
- יש לו כמה מנגנונים שכבר מתאימים:
  - `goal.landing`: נחיתה על ה־1, ‏±25 מ״ש.
  - `goal.song`: אחוז בזמן לכל קטע, מעברים וסחף טמפו.
  - `goal.swing`.
  - `goal.pocket`.
  - `goal.impro.zones`: אזורים חופשיים. סופרים בהם את המכות שלא הותאמו לתו כתוב.
  - חנק מצילה (`drumChoke.ts`): נמדד רק אם הערכה שולחת polyphonic pressure.
- **שלוש בעיות אם פשוט מוסיפים "תיבות סלאש" בלי תווים:**
  1. קטע בלי תווים צפויים מקבל `hit = 1`. זה מעבר שגוי [code: drumAnalyze.ts:461–465].
  2. כל מכת גרוב בתיבת סלאש נספרת כמכה מיותרת (extra), ומופיע ✕ ורוד [code: drumAnalyze.ts:596, ‏DrumViews.tsx:127].
  3. אחרי טעות ניווט אחת, כל הנחיתות שאחריה מקבלות `null`, כלומר כישלון בציון 9. זו שרשרת של עשרות שורות כישלון במקום שורה אחת שאומרת מה קרה [code: drumAnalyze.ts:514].
- `analyzeForm` מיישר את הנגינה מול הצורה בהזזה של −2 עד +2 תיבות בלבד, ו־`sim()` מחזיר 0 כשבתיבה אין תווים צפויים ויש בה נגינה [code: roadmap.ts:151–238]. **הוא לא מזהה "לקחת את סיומת 1 פעמיים".** הוא רק רואה דמיון נמוך ומרוח.

### 2.5 מה כבר קיים בקורס (ונשאר)
| משפחה | רמות רלוונטיות | דירוג במסלול |
|---|---|---|
| d-read | 1–11, עד "8 תיבות ממבט ראשון בסגנון בחינה" (30 שניות הכנה) | ‏d-read-11 = 1390 [code: levelPlacement.ts:150] |
| d-notation | 5 "סימני חזרה והפסקות ארוכות" | לפי שלב המשפחה |
| d-form | 5 "חזרות וסיומות" | לפי שלב המשפחה |
| d-song | 4 "סטופים ומכות להקה", 5 "לקרוא את מפת הדרך" | לפי שלב המשפחה |
| d-jazz | 10 "קומפינג על צורה", 11 "הכנות ומכות להקה" | לפי שלב המשפחה |
| d-synco | 1–6, קו מסונכפ בחמש פרשנויות (כולל ארוך = קיק, קצר = סנר) | ‏G(8)+30 עד G(8)+310 [code: stageCPlacement.ts:34–39] |
| d-chapin | 1–6, עצמאות ג׳אז | ‏G(8)+… |

- **כל המזהים האלה נשארים בדיוק כמו שהם.**
- **סולם המסלול:** ‏`G(grade) = 700 + 90·grade`, לפי כיתות RSL [code: levelPlacement.ts:23].
- **רמז הכיתה לתופים:** ‏L1 ≈ RSL 1, ‏L2 ≈ 2–3, ‏L3 ≈ 4, ‏L4 ≈ 5, ‏L5 ≈ 6, ‏L6 ≈ 7, ‏L7 ≈ 8, ‏L8 = 8+ [code: progressModel.ts:340–352].

---

## 3. מחקר: איך מלמדים ובוחנים קריאת צ׳ארט

### 3.1 ספרי שיטה: **סדר ההוראה בלבד**, בלי תוכן מוגן

**נקרא מתוכן העניינים של הספר [V]:**
| ספר | סדר ההוראה |
|---|---|
| Garey Williams, *The Drummer's Guide to Big Band* (Hudson) | תפקיד המתופף → ניתוח הצ׳ארט ופרשנות → סמלי מפת הדרך → ארטיקולציה ואורך התו → "להכין את הלהקה" (set-ups) → עיטור ההכנות → סגנונות → צ׳ארטים |
| Anthony Stanislavski, *Beginner's Guide to Big Band Drumming* (Hudson) | תפקיד → ארטיקולציות → אורכי תווים → דמויות סקציה → דמויות אנסמבל → תחושת סווינג ו־feathering. אחר כך תרגילים: קצרים → ארוכים → קצרים וארוכים → דמויות עם הפסקות → דמויות עם מעברים → צ׳ארטים מלאים |
| Steve Fidyk, *Inside the Big Band Drum Chart* (Mel Bay) | כתב ומונחים → "talk-through" של הצ׳ארט → צורות → פרשנות קצבית → כתיבה חלופית של זמן → שמירת זמן → ארטיקולציה → קצר, ארוך, משולב → "Set Up The Band!" → אוצר מעברים → מחברי דמויות (גם 3/4 ו־5/4) → פרזות של החצוצרה הראשית → צ׳ארטים קצרים (סווינג, שאפל, בלדה, סמבה, פאנק) → עיבודים מלאים |
| Mark Wessels, *A Fresh Approach to the Drumset* (Vic Firth) | שיעור 27: הכנה לכניסות אנסמבל. שיעור 28: "לתפוס" דמויות, ארטיקולציות אנסמבל, צ׳ארט להרכב קטן. שיעור 29: ‏D.S. al Coda |
| Steve Houghton, *Ultimate Drumset Reading Anthology* (Alfred) | לפי סוג העבודה: ביג־בנד → הרכב קטן → ברודוויי → הופעות → ספינות → אולפן → עבודות ריקוד |

**לא אומת [?]:**
- Steve Houghton, *Studio & Big Band Drumming*: רק "setting up common figures and ensemble passages", מרשימת חנות. סדר הפרקים לא נקרא.
- John Riley, *The Art of Bop Drumming* / *Beyond Bop Drumming*: רשימה מזכירה "charts". תוכן העניינים לא נקרא. ב־*The Jazz Drummer's Workshop* לא נמצא פרק קריאת צ׳ארט.
- Peter Erskine, *Drumset Essentials Vol. 2*: "reading and interpreting big band charts", מרשימת חנות.
- Ron Spagnardi, *The Big Band Drummer*: זמן → דמויות סקציה ואנסמבל → פרזות ("long and short") → מעברים. שמות הפרקים מתקציר חיפוש.
- Ted Reed, *Syncopation* ו־Spagnardi, *Progressive Steps to Syncopation*: משמשים בפועל כ"קווים" שמהם מתרגלים תפיסת דמויות. זה ידע מקובל, בלי מקור כאן. אגב, d-synco כבר עושה את זה על קווים שלנו.

**הסדר המשותף שעולה מהמקורות המאומתים [V], ושעליו נבנה הסולם בסעיף 10:**
1. זמן בסלאשים ומפת דרך.
2. ארטיקולציה: קצר מול ארוך.
3. דמויות סקציה (בתוך הזמן) לפני דמויות אנסמבל (עם הכנה).
4. הכנות.
5. מעברים בין דמויות.
6. צ׳ארטים קצרים, ואז עיבודים מלאים.

### 3.2 בחינות מדורגות

**Trinity Rock & Pop Drums** (סילבוס לבחינות מ־2018, מהדורה מקוונת אפריל 2026) [V]:
- **מבנה הבחינה:** שלושה שירים (80 נקודות) ו־Session Skills (20 נקודות). הנבחן בוחר Playback או Improvising. אין מבחן קריאה ממבט ראשון נפרד.
- **Playback:** צ׳ארט ו־30 שניות לעיין בו. הקטעים חוזרים אחרי ההקלטה. ההקלטה מתנגנת פעמיים: פעם לתרגול ופעם לבחינה.
  - **אורך:** ‏Initial ‏8 תיבות, ‏G3 ‏8–12, ‏G5 ‏12–16, ‏G6 ‏16–20, ‏G8 ‏20–24 [V]. ל־G1, ‏G2, ‏G4 ו־G7 העמודות בטבלה שבורות, ולכן [?].
  - **מה נוסף לאורך הכיתות:** מ־p/f, להדגשות, ל־mp/mf וקרשנדו, ועד pp/ff/sfz ב־G8.
- **צ׳ארטים של השירים** [V]:
  - G1: הדגשות ו־"slash notation/cont. sim.".
  - G2: מעברים ad lib.
  - G3: מרקטו וסימני פרזה מעל החמשה.
  - G5: הפסקות סולו סביב פרזות ומכות אנסמבל.
  - **בכל השירים חייבים לבצע חזרות, D.C., ‏D.S. ותיבות 1/2.**
- **מקור:** https://trinitycollege.com/resource?id=7898

**RSL / Rockschool Drums 2018** [V] (מדריך 2012 זהה; לפי RSL, בסילבוס 2024 המבנה נשמר [?]):
| כיתה | מבחן ממבט ראשון | אורך | מה בפנים | טמפו |
|---|---|---|---|---|
| Debut, ‏1 | Sight reading | 4 תיבות, סנר | חצאים, רבעים, הפסקות רבע | 80 |
| 2–3 | Sight reading | 4 תיבות, סנר | + שמיניות, שש-עשריות, הפסקות שמינית | 70–80 |
| 4–5 | Sight reading | 8 תיבות, כל המערכת | + רבע מנוקד, שמינית מנוקדת, 4/4. כולל 2 תיבות פיתוח מאולתר | 80–120 |
| 6–8 | Quick Study Piece | לא נאמר | lead sheet בסגנון שבחרו, עם תיבות לאלתור. שמיעה אחת, 3 דקות עיון, ריצת תרגול אחת וריצה אחת לבחינה | — |
- 90 שניות הכנה במבחן ממבט ראשון [V]. אורך ה־QSP לא מפורסם [?].
- **שאלות כלליות:** תיבות 1/2 מכיתה 2. ‏D.C., ‏D.S. al Coda ו־al Fine מכיתה 4 [V].
- **מקור:** https://www.newschool.ie/wp-content/uploads/2019/09/RSL_Drums_Syllabus_Guide_2018_DIGITAL_31May2019-1.pdf

**LCM, ABRSM drum kit:** לא נבדקו [?]. ‏LCM: https://lcme.uwl.ac.uk/media/jfbezqmi/drum-kit-syllabus-2022-final.pdf

**מיפוי לרמות האפליקציה 0–8**, לפי `gradeHint` של התופים (RSL) [code]:
| רמה | רמז כיתה | מה הבחינות דורשות בקריאת צ׳ארט | רמות d-chart (סעיף 10) |
|---|---|---|---|
| 0 | — | (RSL Debut: 4 תיבות סנר) | — (d-read 1) |
| 1 | RSL 1 | Trinity G1: סלאשים, cont. sim. | 1 |
| 2 | RSL 2–3 | RSL G2: תיבות 1/2. ‏Trinity G2–3: מעברים ad lib, מרקטו מעל החמשה | 2, 3 |
| 3 | RSL 4 | RSL G4: ‏D.C./D.S. al Coda/al Fine, ‏8 תיבות קריאה לכל המערכת | 4, 5 |
| 4 | RSL 5 | Trinity G5: הפסקות סולו סביב מכות אנסמבל, ‏12–16 תיבות playback | 6, 7 |
| 5 | RSL 6 | RSL QSP (lead sheet). ‏Trinity G6: ‏16–20 תיבות | 8, 9 |
| 6 | RSL 7 | QSP | 10 |
| 7 | RSL 8 | Trinity G8: ‏20–24 תיבות, pp/ff/sfz | 11 |
| 8 | 8+ | מעבר לבחינות: צ׳ארט ביג־בנד אמיתי באורך מלא | 12 |

**מסקנה כנה:** הבחינות מגיעות עד צ׳ארט של כשירות עם סלאשים, מכות וסימני דרך. **הן לא מגיעות לביג־בנד** (דמויות מעל החמשה, סקציה מול אנסמבל). את הרמות האלה בונים לפי ספרי השיטה המאומתים (Williams, ‏Stanislavski, ‏Fidyk), לא לפי בחינה.

### 3.3 מוסכמות של כתב
- **סלאש בלי גבעול** = "נגנו זמן". **סלאש עם גבעול** = הקצב הזה [?: מדריך MuseScore, מתקציר חיפוש; ‏Williams [V] מונה time slashes, חזרות של 1 ו־2 תיבות, אותיות, חזרות, סיומות 1/2, ותיבות "Fill"/"Solo" עם מספר תיבות].
- **איפה הדמויות כתובות:**
  - דמויות **סקציה** (רקע): מעל החמשה. מנגנים אותן בסנר או בקיק, בעוצמת רקע [V Williams].
  - דמויות **אנסמבל**: על החמשה או בתוכה. לפעמים מעל החמשה עם "ens" [V Stanislavski].
- **קצר מול ארוך** [V Wessels שיעור 28, Stanislavski]:
  - קצר (סטקטו, מרקטו "גג"): צליל קצר. רימשוט, תוף, או מצילה חנוקה.
  - ארוך (טנוטו, l.v., קשת): קראש.
  - ארוך מודגש: מצילה יחד עם סנר או קיק.
- **הכנה (set-up)** [V Williams, ‏Yamaha 2019, ‏BYU]:
  - ההכנה נגמרת בפעמה שלפני הדמות.
  - קראש עם סנר או קראש עם קיק, לא שלושתם יחד.
  - דמות קצרה מקבלת הכנה קצרה.
  - לדמות שנופלת על ה"וְ": שתי שמיניות לפניה. לדמות שנופלת על הפעמה: עוצרים בפעמה שלפניה.
  - הכנה מקובלת היא שמיניות על פני שתי הפעמות שלפני הדמות.
  - **הערה:** `buildSong` כבר עושה "שתי מכות סנר לפני", ועם `tripSetup` בטריולות [code]. זה תואם.
- **הפסקה של כמה תיבות** (קו עבה ומספר מעליו), ומיקום של D.S. ו־Coda: מקובל, אבל אין לזה מקור כאן [?]. הכתב כבר קיים בקוד (`mbRests`).

---

## 4. ההחלטות של המסמך (כל אחת פתוחה לסוקר)

| # | החלטה | למה |
|---|---|---|
| D1 | **משפחה חדשה `d-chart`**, רמות 1–12 (מזהים `d-chart-1`…`d-chart-12`). לא ממשיכים את d-read מ־12. | d-read הוא קריאת תווים מדויקת: כל תו כתוב נמדד. ‏d-chart הוא פרשנות: הזמן חופשי, והדמויות והמסלול נמדדים. גם ההיגיון של הציון שונה (סעיף 7). |
| D2 | הציר: **reading** (‏"Sight-reading"). המדור: **reading** ("קריאה ואוזן"). | לפי התיאור של הציר: "Rhythms and charts at first sight" [code: axes.ts:72] |
| D3 | **MIDI בלבד** (`mic: false`). | צריך להבחין בין קראש, סנר וקיק, ולמדוד חנק. ([[drums-tested-on-ekit]]) |
| D4 | **הצ׳ארט הכתוב הוא מקור האמת.** הוא מתקמפל ל־`FormPlan` הקיים (sections + order). | הטיימליין, הלהקה, הקליק והספירה ממשיכים לעבוד בלי שינוי. אין מנוע מקביל. |
| D5 | **החמשה מציירת כל תיבה כתובה פעם אחת**, עם הסימנים. הסדר הפרוש קיים רק בניתוח. | זו הקריאה עצמה (2.2) |
| D6 | **תיבות זמן נמדדות לפי תחושת זמן ודמויות, לא לפי תווים.** התאמת הסגנון רצה ב־**shadow** עד כיול (O3). | הלומד בוחר את הגרוב (סעיף 7) |
| D7 | **ניווט נבדק מול קבוצה סגורה של מסלולים שגויים**, עם "עוגנים" (סעיף 8). | ‏`analyzeForm` לא בנוי לזה (2.4) |
| D8 | **הלהקה מנגנת את הדמויות** (שכבת stabs, סעיף 9.3). | בעבודה אמיתית שומעים את הכלים, וזה גם הרמז של הלהקה |
| D9 | **כל התוכן נוצר מכללים**, עם seed לכל פריט. אין מוזיקה שהלחנתי. צ׳ארטים מבחוץ רק אם הם נחלת הכלל או נעשו בידי הבעלים (O5). | [[no-claude-composed-music]], ‏[[us-copyright-law]] |
| D10 | **אין שינוי** ב־d-song 5, ‏d-jazz 11 ובשאר המזהים. | ההוראה. וגם: אין משתמשים פעילים, אבל אין סיבה לגעת |

---

## 5. מודל הנתונים

### 5.1 הצ׳ארט הכתוב (`src/engine/drills/chart.ts`, חדש, טהור)

```ts
/** One written bar of a drum chart, drawn once (D5). */
export interface WrittenBar {
  /** What the bar asks for. */
  kind:
    | 'time'      // stemless slashes: play time in the current style
    | 'rhythm'    // stemmed slashes: this rhythm, the drummer's sounds (band hits in the staff)
    | 'notes'     // written drum notes (a groove or a fill written out; the existing notation)
    | 'repeat1'   // ‘%’: the bar before again
    | 'repeat2'   // the two bars before again (written over two bars)
    | 'rest'      // part of a multi-bar rest (tacet): the drummer is silent
    | 'fill'      // "Fill" over time slashes: a fill of the bar's length, land on the next 1
    | 'solo';     // "Solo N": an open solo break of N bars (band out or comping)
  /** Figures cued above the staff (over 'time' bars) or in the staff ('rhythm'). Beats from the bar start. */
  figures?: Figure[];
  /** 'notes' bars: the written hits (DH, the drums.ts helper shape). */
  notes?: import('./drums').DH[];
  /** Signs that open, sit on or close this bar (drawn on it). */
  signs?: ChartSign[];
  /** A rehearsal letter starting here ("A", "B", "C", or "Intro"). */
  letter?: string;
  /** A dynamic from this bar on (p … ff), or a hairpin over it. */
  dyn?: 'pp' | 'p' | 'mp' | 'mf' | 'f' | 'ff' | 'sfz';
  hairpin?: 'cresc' | 'dim';
  /** Style / feel / tempo text from this bar on ("Swing", "Funk", "Half-time feel", "♩ = 132"). */
  style?: ChartStyle;
  tempo?: number;
  /** A meter change from this bar ("7/8 2+2+3"). */
  meter?: string;
  /** Multi-bar rest: the first bar carries the count (the next n−1 bars are kind 'rest' and drawn inside it). */
  restCount?: number;
}

/** One figure: where it falls, how long, who plays it. */
export interface Figure {
  beat: number;              // from the bar start, in drill beats
  len: 'short' | 'long';     // staccato / marcato vs tenuto / tied / l.v. (§3.3)
  accent?: boolean;          // marcato "rooftop" or >
  by: 'ens' | 'section';     // ensemble (set it up) vs section/background (play it inside the time)
  /** Tied over the bar line (a long figure across the bar). */
  tie?: boolean;
}

export type ChartSign =
  | { s: 'repStart' } | { s: 'repEnd'; times?: number }        // ‖: … :‖ (times: "3x")
  | { s: 'volta'; n: number[]; end?: boolean }                 // [1.  [2.  [1.–3.
  | { s: 'segno' } | { s: 'coda' } | { s: 'toCoda' }
  | { s: 'dc'; al?: 'fine' | 'coda' } | { s: 'ds'; al?: 'fine' | 'coda' }
  | { s: 'fine' } | { s: 'vs' };                               // V.S. = page turn (L12)

export type ChartStyle = 'rock' | 'pop' | 'funk' | 'shuffle' | 'swing' | 'swing2' | 'ballad' | 'bossa' | 'samba' | 'latin' | 'halftime' | 'reggae';

export interface WrittenChart {
  title: { en: string; he: string };
  bars: WrittenBar[];
  /** Written lines (bar index ranges); every rehearsal letter starts a line (§6.2). */
  lines: [number, number][];
  /** Chords for the band, one per written bar ('%' = as before). The band reads them in play order. */
  chords: string[];
  bpm: number;
  meter: string;
  pulse?: 8;
}
```

### 5.2 פריסה ומסלולים (טהור)

```ts
/** The play order: written bar index per played bar (repeats, voltas, D.C./D.S., To Coda, Fine resolved). */
export function unroll(c: WrittenChart): number[];

/** A wrong route a learner can take at a sign: its name, the decision bar, and the bars it plays. */
export interface Route {
  id: 'correct' | 'skipRepeat' | 'extraRepeat' | 'volta1Twice' | 'skipVolta2' | 'dcNotDs' | 'missedJump' | 'earlyCoda' | 'missedCoda' | 'pastFine';
  /** The sign the route goes wrong at (written bar), absent for 'correct'. */
  at?: number;
  /** Resync: the route rejoins the band at the next rehearsal letter (the drummer heard the band and found the place). */
  resync: boolean;
  play: number[];
}
/** The correct route and every one-error route the chart's signs allow (closed set, §8.2). */
export function routes(c: WrittenChart): Route[];

/** Anchors of a play order: the events a take can be told apart by (§8.1). */
export interface Anchor { bar: number; beat: number; kind: 'figure' | 'letter' | 'restIn' | 'restOut' | 'fillLand' | 'stop' | 'end'; voices: DrumVoice[] }
export function anchorsOf(c: WrittenChart, play: number[]): Anchor[];
```

### 5.3 קומפילציה לתרגיל: מה שומרים ב־`Drill`

- **`compileChart(spec, chart): Drill`** בונה `SongSection[]` לפי האותיות של הסדר הפרוש, ומעביר ל־`buildSong`. כך `applyForm`, הטיימליין, הלהקה, הספירה והקליק לא משתנים (D4).
  - תיבות `time` ו־`fill` **לא מייצרות תווים צפויים.** הן מייצרות אזורים (5.4).
  - דמויות ותיבות `notes`/`rhythm` מייצרות `ExpNote`.
- **שדות חדשים ב־`drill.drum`**, כולם רשות. תרגיל ישן לא מושפע:
  - `chart?: WrittenChart`: מה שהחמשה מציירת.
  - `playMap?: number[]`: מתיבה שמנגנים לתיבה כתובה (= `unroll(chart)`).
  - `cursor?: 'bar' | 'letters' | 'none'`: מה מסמנים על הצ׳ארט בזמן הנגינה (6.4, ‏O2).
- **שדה חדש ב־`ExpNote`:** ‏`anyOf?: DrumVoice[]`. דמות מקבלת כל כלי מהרשימה. למשל, דמות קצרה: `['snare','kick','rim','tom1','tom2','tom3']`. דמות ארוכה: קראש, ולצידו קיק או סנר באותו רגע (סעיף 9.1). ההתאמה ב־`drumAnalyze` בודקת את הרשימה במקום כלי אחד. תו בלי `anyOf` מתנהג בדיוק כמו היום.

### 5.4 יעדי ניתוח חדשים (`DrumGoal`, רשות)

```ts
/** Play-time zones (§7): no written notes; judged by time feel, continuity, style (shadow) and dynamics. */
time?: {
  zones: { from: number; to: number; style: ChartStyle; dyn?: string }[];
  /** ⚙ defaults per tier (§7.2). */
  steady: number;          // max SD (ms) of the time voice against the band grid
  drift: number;           // max tempo drift per zone (0.02, as goal.song)
  minHitsPerBar: number;   // continuity: a bar with fewer hits is a drop-out (default 3)
  styleLive: boolean;      // false = style fit in shadow (O3)
};
/** Fill bars (§7.4): at least n hits off the time pattern, and the landing on the next 1 (goal.landing). */
fillZones?: { from: number; to: number; min: number }[];
/** Navigation (§8): the routes and their anchors, precomputed at build time (pure, deterministic). */
route?: { routes: Route[]; anchors: Anchor[][]; margin: number };
/** Set-ups before ensemble figures (§9.2): a hit in the window before each, ⚙ share. */
setups?: { windows: [number, number][]; share: number };
```

- **בתוך אזורי `time` ו־`fillZones` אין "מכות מיותרות"**: לא ✕ ורוד, ולא נספר ב־`extra` (תיקון 2.4 בעיה 2).
- **קטע שכולו זמן** מקבל את ציון הקטע מכללי הזמן, לא `hit = 1` (תיקון 2.4 בעיה 1).

### 5.5 הלהקה
- **שדה חדש `band.figures?: { beat: number; len: number; accent?: boolean }[]`**, לפי סדר הנגינה.
- `bandTimeline` מנגן בכל דמות אקורד מהצ׳ארט, בקול הקומפינג של הסגנון:
  - דמות קצרה: כ־0.25 פעמה.
  - דמות ארוכה: עד הדמות הבאה, או עד סוף הערך הכתוב.
  - בזמן דמות **אנסמבל** הקומפינג הרגיל שותק. דמות **סקציה** מתנגנת מעליו.
- זו הרחבה של `band.ts`/`bandTimeline.ts`, לא שכבה מקבילה. הצליל עצמו: O4.

---

## 6. הרנדרר והתאמה למסך טלפון

### 6.1 מה מצוירים (`DrumScore` במצב chart, כש־`drill.drum.chart` קיים)
- **תיבות כתובות, כל אחת פעם אחת.** ‏`time` = ארבעה סלאשים בלי גבעול על הקו השלישי (או מספר הפעמות של המשקל). ‏`rhythm` = ראשי סלאש עם גבעולים וקורות. הקורות עוברות דרך `beamBeats` הקיים.
- **דמויות מעל החמשה** ("cue line"):
  - ראשי תווים קטנים (‏0.7 מהגודל) בשורה מעל הקו העליון, עם גבעולים למעלה.
  - "ens" בתחילת קבוצה של דמויות אנסמבל.
  - סטקטו (נקודה), טנוטו (קו), מרקטו (^), וקשת לדמות ארוכה מעבר לקו התיבה.
  - **הסלאשים נשארים מתחת.** זה הסימן לנגן זמן וגם לתפוס את הדמות.
- **סימני דרך על התיבה:** ‖: ו־:‖ (עם "3x" כשצריך), סוגר סיומת עם 1. או 2., ‏𝄋, ‏𝄌, "To Coda 𝄌", ‏D.S. al Coda, ‏D.C. al Fine, ‏Fine, ‏V.S.
  - חזרת תיבה והפסקה של כמה תיבות משתמשות בציור **הקיים** (`dn-repeat`, ‏`dn-mbrest`).
- **אות קטע** במסגרת מעל התיבה הראשונה שלה. **דינמיקה** מתחת, **שעון חול** (hairpin) מתחת. **סגנון וטמפו** בשורה העליונה של השורה ("Swing ♩ = 132").
- **"Fill"** מעל תיבת `fill`, ו־"Solo 4" מעל תיבת `solo`.
- **הכתב נשאר LTR.** מילים בעברית (שמות הסגנון בכותרת בלבד) עטופות ב־`<bdi>`, כמו היום.

### 6.2 פריסת שורות (`chartLines(chart, width)`, טהור)
- **יחידות רוחב לכל תיבה:**
  - ‏`time`, ‏`repeat1`, ‏`rest` (כולל הפסקה ארוכה שלמה), ‏`fill`, ‏`solo`: **יחידה 1**.
  - ‏`rhythm` או דמויות בשמיניות: **2**.
  - שש-עשריות או טריולות: **3**.
  - ‏`notes`: לפי `barsPerLine` הקיים.
- **קיבולת שורה:** ‏4 יחידות ברוחב מתחת ל־400 פיקסלים, ‏6 ברוחב 400 ומעלה.
- **כלל הגודל הקיים נשמר:** ראש תו לפחות 9 פיקסלים (COURSE-FEEDBACK-UI §4.5). שורה שלא עומדת בו מתפצלת.
- **כל אות קטע פותחת שורה חדשה**, כמו בצ׳ארט מודפס [הצעה; המוסכמה עצמה [?]].
- **שורה דחוסה:** במצב chart אין שורת אצבוע ואין שורת מילים מתחת. גובה השורה הוא חמשה, שורת דמויות, ושורת אות או סימן. כ־60 יחידות viewBox במקום 92 [calc].

### 6.3 מסך אחד
- **ברוחב 320:**
  - viewBox של 340 → 300 פיקסלים בערך.
  - שורה דחוסה ≈ ‏53 פיקסלים [calc].
  - 6 שורות ≈ ‏320 פיקסלים, וזה משאיר מקום לכותרת, לפקדים ולרצועת האותיות בגובה 720.
- **ברוחב 390 בגובה 844:** עד 7 שורות.
- **לכן אורך הצ׳ארט הכתוב מוגבל לפי רמה:** עד 6 שורות (‏≈ 24 יחידות) ב־320×720.
  - ריצה ארוכה מושגת **בסימנים**, כמו בצ׳ארט אמיתי: חזרות, `%`, סלאשים, הפסקות ארוכות, ‏D.S.
  - דוגמה: ‏AABA של 32 תיבות נכתב ב־10 עד 14 תיבות כתובות.
- **רק ב־d-chart-12 יש שני עמודים**, עם V.S. בסוף הראשון. ההחלפה אוטומטית ([[hands-free-practice]]): היא מתחלפת **תיבה לפני** שהמסלול הנכון עובר לעמוד השני, או חוזר לראשון ב־D.S. זה רמז ברמת עמוד בלבד (O8).
- **אין גלילה אנכית בזמן התרגיל** ([[exercise-fits-one-screen]]). ‏Playwright בודק את זה (סעיף 14.2).

### 6.4 הסמן ושמירת המקום
| רמות | `cursor` | מה רואים |
|---|---|---|
| 1–6 | `bar` | התיבה הכתובה הנוכחית מוארת, לפי `playMap`, כולל קפיצות |
| 7–10 | `letters` | רק כשמגיעים לאות: הבזק אחד על התיבה. אין תאורה בין האותיות |
| 11–12 | `none` | נקודת פעמה ומונה פעמות בפינה. **המקום על הלומד** |

- **הספירה לפני הכניסה, הקליק ורמז ה"עכשיו" נשארים בכל הרמות** ([[timing-cue-always]]). רמז ה"עכשיו" הוא נקודת הפעמה, לא סמן על התיבה.
- **קריאה קדימה** [הצעה]: בגרסה (option) השלישית של רמות 9–12, התיבה **הנוכחית** מוסתרת בזמן שמנגנים אותה (מסכה). כך חייבים לקרוא תיבה אחת קדימה. זו טכניקה מקובלת בהוראת קריאה ממבט ראשון [?], ולכן היא מסומנת ונשארת לבחירת הבעלים (O2).

### 6.5 מפת הדרך הקיימת במצב chart
- ‏`DrumRoadMap` הופך ל**רצועת אותיות** בשורה אחת: "A 8 · B 8 · A 8 · Coda 4", לפי הסדר **הכתוב**, לא הפרוש.
- האות הנוכחית מוארת רק כש־`cursor` הוא `bar`.
- הסימנים עצמם כבר על הצ׳ארט, ולכן המחרוזות של `written` לא מוצגות כאן (אין כפילות, [[no-two-layers]]).
- ב־320: עד 8 שבבים בגופן 11 פיקסלים לפחות. אם לא נכנס, מוצגים רק שמות האותיות, בלי מספרי התיבות.
- d-song ו־d-jazz ממשיכים להשתמש ב־`DrumRoadMap` כמו היום.

---

## 7. ציון של תיבות "play time"

### 7.1 מה אפשר לשפוט ומה לא (בכנות)

| נמדד (MIDI) | איך | כלל |
|---|---|---|
| **דופק ויציבות** | ‏"קול הזמן" (היי־האט, רייד, או היי־האט ברגל בסווינג) מול רשת הלהקה. ‏SD של הסטייה מהחלוקה הקרובה | `time.steady` (⚙ לפי שלב: 25/16/11 מ״ש, כמו `DRUM_TIERS.sd`) |
| **סחף טמפו** | ריבועים פחותים לכל אזור, כמו `goal.song.drift` | ‏≤ 2% |
| **רצף** | אין תיבה באזור זמן עם פחות מ־`minHitsPerBar` מכות | כלל `time:drop` |
| **כיס עקבי** | ממוצע סטייה קבוע (מאחור או לפני הפעמה) מותר עד ±25 מ״ש. נמדדת רק הפיזור | כמו `goal.pocket` |
| **דינמיקה** | חציון מהירות (velocity) באזור מול הסימן שלו, יחסית לכיול הערכה, כמו `arc` | ‏p < mf < f ביחס 1.15 |
| **התאמת סגנון** (shadow) | חתימה לכל סגנון, מהיסטוגרמת מיקומים בתיבה (7.3) | `styleLive: false` עד כיול (O3) |
| **מקום לפני דמות אנסמבל** | — | **לא נמדד.** מוצג כטיפ בלבד |

**מה לא נשפט בכלל, וכתוב ככה למשתמש:**
- טעם.
- האם הגרוב "מתאים לשיר" מעבר לחתימת הסגנון.
- תגובה לסולן.
- הסאונד (מגע, כיוון התופים).
- פרזות של קומפינג חופשי בסווינג: לא נשפט, חוץ מכך שזה לא מפריע לזמן.

**מה הלומד רואה:**
- שורת הסיכום אומרת "תחושת הזמן נמדדה, הסגנון לא נשפט" כשהסגנון ב־shadow ([[diagnostic-feedback]]).
- כתווית "לא נמדד" עוברים דרך `notMeasuredLine` הקיים [code: notMeasured.ts], כדי שלא תהיה שכבה שנייה.

### 7.2 "קול הזמן" וההתאמה
- **בכל אזור זמן מזהים את קול הזמן:** הכלי מבין היי־האט, רייד והיי־האט ברגל עם הכי הרבה מכות.
  - אם אין כזה (גרוב בטומים, למשל), הכלל `time:voice` נכשל עם השורה "לא נשמע קול זמן קבוע (היי־האט או רייד)".
- **רשת ההשוואה:** החלוקה הצפופה ביותר שהסגנון מתיר (שמיניות; שש-עשריות בפאנק; טריולות בסווינג ובשאפל).
  - מכה של קול הזמן מותאמת לנקודת הרשת הקרובה.
  - **הממוצע** נבדק כ"כיס". **הפיזור** נבדק כיציבות.
- **אין תווים צפויים באזור, ולכן אין "מכה חסרה".** החוסר נמדד רק ככלל רצף.

### 7.3 חתימות הסגנון (shadow)
כל חתימה היא כלל פשוט על מיקומים, לכל תיבה באזור. **סגנון עובר אם 75% מהתיבות עומדות בכלל** ⚙.

| סגנון | כלל |
|---|---|
| rock / pop | סנר על 2 ו־4, קיק על 1, קול זמן בשמיניות או ברבעים |
| funk | קול זמן בשש-עשריות, **או** תווי רפאים בסנר (velocity בטווח הרפאים מהכיול), סנר על 2 ו־4 |
| halftime | סנר על 3 ולא על 2 ו־4 |
| shuffle | קול הזמן על חלקי הטריולה (1 ו־3 של כל שלישייה), יחס סווינג 1.6–2.6 |
| swing | רייד על כל פעמה ועל ה"skip", יחס סווינג 1.4–2.6 (`goal.swing`), היי־האט ברגל על 2 ו־4 |
| swing2 | כמו swing, והקיק או הבס ב־2 (הרייד ברבעים מותר) |
| ballad | קול זמן ברבעים או בטריולות, velocity עד mf |
| bossa / samba | הקיק ב־דפוס הבסיסי של הסגנון (1, ה"וְ" של 2 וכו׳, מ־`drumStyles`) ≥ 75% |
| reggae | אין קיק על 1, קיק וסנר או קרוס־סטיק על 3 |

- **הכללים רק בודקים מיקומים שכבר נלמדו במשפחות הסגנון** (d-rock, ‏d-funk, ‏d-shuffle, ‏d-jazz, ‏d-latin). אין כאן גרוב חדש.
- **ב־shadow:** הערך נשמר ב־`TakeMetrics.drum.styleFit` ומוצג רק בתצוגת המורה ובלוג הכיול. הוא לא נכנס ל־verdict.
- **יציאה מ־shadow:** אחרי כיול על הערכה של הבעלים. הצעה: 30 נגינות לכל סגנון, ושיעור שגיאה מתחת ל־5% על נגינות שהבעלים סימן כ"בסגנון" (O3). אותו דפוס כמו ב־SPEC-VOICE-PHONATION.

### 7.4 תיבות Fill ו־Solo
- **Fill:** לפחות `min` מכות (⚙ 4) **שאינן** קול הזמן בתיבה. נחיתה על ה־1 הבא עם קראש וקיק או סנר, ‏±25 מ״ש (`goal.landing` הקיים).
- **Solo N:** כמו `goal.impro` הקיים: סופרים מכות באזור, מינימום 2 לתיבה, והנחיתה אחריו. התוכן לא נשפט.

---

## 8. נכונות הניווט

### 8.1 עוגנים
- **ההנחה:** הלהקה מנגנת תמיד את המסלול הנכון. לכן כל תיבה בזמן שייכת לתיבה כתובה ידועה. אם הלומד טועה בדרך, הוא מנגן חומר של תיבה כתובה אחרת.
- **העוגנים** (`anchorsOf`) הם אירועים שמבדילים בין מסלולים:
  - **דמות** (`figure`): מכה ב־`anyOf` בחלון.
  - **אות** (`letter`): קראש וקיק על ה־1, כשהצ׳ארט מבקש. ההגדרה של היום ל"פתיחת קטע".
  - **כניסה להפסקה ויציאה ממנה** (`restIn`, ‏`restOut`): בתיבות `rest` כמעט אין מכות (≤ 1 לתיבה), ואחריהן כניסה. **זה העוגן החזק ביותר.**
  - **נחיתת Fill** (`fillLand`), **סטופ** (`stop`), **סוף** (`end`).

### 8.2 מסלולים כקבוצה סגורה
- `routes(chart)` מחזיר את המסלול הנכון ואת **כל המסלולים עם טעות אחת** שהסימנים מאפשרים:

| מזהה | הטעות |
|---|---|
| `skipRepeat` | לא חזרו |
| `extraRepeat` | חזרו פעם נוספת |
| `volta1Twice` | לקחו את סיומת 1 גם במעבר השני |
| `skipVolta2` | קפצו מעל סיומת 2 |
| `dcNotDs` | ב־D.S. חזרו להתחלה במקום ל־𝄋 |
| `missedJump` | לא חזרו ב־D.S. או ב־D.C. |
| `earlyCoda` | קפצו ל־Coda כבר במעבר הראשון |
| `missedCoda` | לא קפצו ל־Coda |
| `pastFine` | המשיכו אחרי Fine |

- **לכל טעות שתי גרסאות:** עם התאוששות באות הבאה (`resync`), ובלי. מתופף שמבין שטעה בדרך כלל מוצא את הלהקה באות הבאה.

### 8.3 ההחלטה
- לכל מסלול מחשבים ציון: סכום על העוגנים של המסלול.
  - עוגן שהתקיים בחלון (לפי `drumWindow`, ובכלי מתאים): **+1**.
  - עוגן שלא התקיים: **−1**.
  - מכות בתיבת `rest` של המסלול: **−1 לכל מכה מעבר לאחת.**
- **המסלול הנכון מקבל עדיפות קטנה מראש** (+`margin`, ⚙ 2).
- **נבחר המסלול עם הציון הגבוה.** אם שני מסלולים קרובים מתחת למרווח, נבחר הנכון. כלומר בספק לא מאשימים ([[no-discouraging-zeros]] ברוח: לא מאשימים בטעות שלא נמדדה).
- **כשנבחר מסלול שגוי:**
  - **כלל `route` נכשל, ושורה אחת אומרת מה קרה** (DF): "ב־D.S. חזרתם להתחלה (תיבה 1) ולא ל־𝄋 (תיבה 9)." / "At the D.S. you went to the top (bar 1), not to the 𝄋 (bar 9)."
  - **כל הכללים אחרי נקודת הטעות מושעים** (נחיתות, דמויות, קטעים) עד ההתאוששות. זה תיקון 2.4 בעיה 3: שורה אחת במקום שרשרת.
  - אם הייתה התאוששות, הבדיקה ממשיכה מהאות. השורה מוסיפה "ומצאתם את המקום באות C" (שבח קצר ומדויק).
  - כש־`route` נכשל, ה־verdict הוא **not**. טעות ניווט היא טעות מהותית בעבודה אמיתית.
- **מסלול שלא ברשימה:** למשל, הלומד הלך לאיבוד לגמרי. מזהים אותו כשכל המסלולים מקבלים ציון נמוך מסף (⚙ 40% מהעוגנים). אז השורה היא "איבדתם את המקום מתיבה N", כאשר N הוא העוגן הראשון שהוחמץ ברצף. ‏`analyzeForm` הקיים (‏±2) משמש כאן רק לאתר את N.

### 8.4 חוק של המחולל: כל טעות ניתנת לזיהוי
- **לכל מסלול שגוי חייבים להיות לפחות 2 עוגנים שונים מהמסלול הנכון, בתוך 4 תיבות אחרי נקודת ההחלטה.**
  - דוגמה: סיומת 1 מסתיימת בדמות שאין בסיומת 2, או הפסקה בסיומת 2.
- **צ׳ארט שלא עומד בחוק נבנה מחדש עם seed הבא.** מבחן יחידה עובר על כל הפריטים (14.1).
- **הסיבה:** בלי החוק, סיומת 1 ו־2 זהות בתיבות "time". אז אי אפשר לדעת איזו נוגנה, ואסור לטעון שנמדד.

---

## 9. דמויות, הכנות, וקשר למנועים הקיימים

### 9.1 ציון דמויות
| דמות | מתקבל | נבדק |
|---|---|---|
| קצרה (ens) | מכה ב־`anyOf` קצר: סנר, קיק, רים, טומים. **אין קראש פתוח** | בחלון. אם הערכה שולחת חנק (`drumChoke`), קראש **חנוק** מתקבל. ערכה שלא שולחת חנק לא נכשלת על זה, כמו היום |
| ארוכה (ens) | קראש, ובו בזמן (±החלון) קיק או סנר | בחלון |
| מודגשת | ‏velocity מעל פס ההדגשה מהכיול | כמו `accentGap` |
| סקציה (רקע) | סנר או קיק, **בתוך הזמן** (קול הזמן ממשיך) | נוכחות בחלון. **בלי** דרישת הכנה, ובלי קראש |

- **התאמה:** ‏`ExpNote.anyOf` (5.3). שורת הכישלון אומרת מה נוגן מול מה נכתב: "בתיבה 12 דמות קצרה: נוגן קראש פתוח (ארוך)."

### 9.2 הכנות
- לכל דמות אנסמבל: **חלון** מהפעמה שלפניה (שמיניות) או משתי חלקי הטריולה שלפניה (`tripSetup`), ועד הדמות.
- בחלון צריכה להיות מכה אחת לפחות בסנר, בטומים או בקיק, **שאינה** קול הזמן. כלל `setups.share` (⚙ 0.75).
- **התוכן של ההכנה חופשי.** זה הבדל מכוון מ־d-jazz 11, שם ההכנה כתובה. ב־d-chart הלומד בוחר אותה, כמו בעבודה.
- ברמה 7 ההכנה **מוצגת כתובה פעם אחת**, בתרגיל ההדגמה. ברמות 8 ומעלה היא לא כתובה.

### 9.3 שימוש חוזר במנועים (אין מערכת מקבילה)
| צורך | מנוע קיים | השינוי |
|---|---|---|
| טיימליין, משקלים, טמפו | `timeline.ts` (`withBarPlan`, ‏`timeMapOf`) | אין |
| צורה, להקה לפי קטע | `roadmap.ts` (`FormPlan`, ‏`applyForm`, ‏`expandForm`) | אין. ‏`compileChart` מייצר `FormPlan` |
| כתיבת תווים, גרובים ומעברים | `buildSong`, ‏`bar`, ‏`finish` | אין. ‏`compileChart` קורא ל־`buildSong` |
| חמשה | `DrumScore` / `StaffLine` | מצב chart (סעיף 6) |
| ניתוח | `analyzeDrumTake` | ‏`anyOf`, ‏`time`, ‏`fillZones`, ‏`setups`, ‏`route`; אין extras באזורים |
| נחיתה, impro, swing, pocket, choke | קיימים | אין |
| מפת דרך | `DrumRoadMap` | מצב "letters" (6.5) |
| להקה | `band.ts`, ‏`bandTimeline.ts` | `band.figures` (5.5) |
| שורת "לא נמדד" | `notMeasuredLine` | שורה לסגנון ב־shadow |

### 9.4 למה d-song 5 ו־d-jazz 11 לא מספיקים, ומה הקשר
- **d-song 5:** הסימנים כתובים, אבל הסדר הפרוש מצויר (2.2). **d-chart-3 עד 5 מחליפים אותו כשלב הבא**, ולא מבטלים אותו. הוא דרישה מוקדמת ל־d-chart-4.
- **d-jazz 11:** ההכנות כתובות, הלהקה שותקת, ואין סלאשים. **הוא דרישה מוקדמת ל־d-chart-8.**
- **d-synco 5** (ארוך = קיק, קצר = סנר): נשאר תרגיל טכני ב־G8+. הוא לא תנאי ל־d-chart. הכלל של קצר/ארוך ב־d-chart הוא קראש מול תוף, לפי Wessels [V].

---

## 10. הרמות (מזהים חדשים, נבדקו כפנויים)

**בדיקה ב־`9d0fa95c`:** `grep -rnE "(^|[^a-z-])d-chart" src tests docs e2e supabase` לא מחזיר כלום. גם `'dchart'` (גליף) פנוי. מזהי הפריט נוצרים ב־`drumItemId` = `` `${family}:${kind}:${option}` `` [code: drums.ts:114], למשל `d-chart:4:dsfine:2`.

**לכל רמה 3 גרסאות.** הדירוג במסלול נכנס כרשומות חדשות ב־`DRUM_PLACEMENT` (לא נוגעים ברשומות קיימות).

| מזהה | name | כותרת (en / he) | מה בצ׳ארט | אורך כתוב → מנוגן | טמפו | דירוג | רמה | דרישות קודמות (PM §15) |
|---|---|---|---|---|---|---|---|---|
| d-chart-1 | slash | Play time from slashes / לנגן זמן מסלאשים | סלאשי זמן, "Rock", אותיות A/B, קראש באות | ‏8–12 → 8–12 | 80–100 | ‏G(1)+40 = 830 | 1 | d-read-5, ‏d-song-1 |
| d-chart-2 | repeat | Repeat signs and fill bars / סימני חזרה ותיבות Fill | ‖: :‖, ‏`%`, חזרת 2 תיבות, "Fill" | ‏8 → 16 | 80–110 | ‏G(2)+40 = 920 | 2 | d-chart-1, ‏d-fills-1, ‏d-notation-5 |
| d-chart-3 | endings | 1st and 2nd endings, rests counted / סיומות 1 ו־2, הפסקות בספירה | סיומות 1/2, הפסקה של 2–4 תיבות | ‏12 → 20 | 80–110 | ‏G(3)+30 = 1000 | 2 | d-chart-2, ‏d-form-5, ‏d-count-5 |
| d-chart-4 | dsfine | D.C. and D.S. al Fine, al Coda / ‏D.C. ו־D.S. עם Fine ו־Coda | 𝄋, ‏To Coda, 𝄌, ‏Fine | ‏14 → 28 | 80–110 | ‏G(4)+20 = 1080 | 3 | d-chart-3, ‏d-song-5 |
| d-chart-5 | hits | Band hits in rhythmic slashes, short and long / מכות להקה בסלאשים ריתמיים, קצר וארוך | `rhythm` עם סטקטו, טנוטו, מרקטו | ‏12 → 20 | 90–120 | ‏G(4)+50 = 1110 | 3 | d-chart-3, ‏d-song-4 |
| d-chart-6 | dynamics | Dynamics, style and feel changes / דינמיקה, סגנון ושינויי תחושה | ‏p–f, קרשנדו, "Half-time feel", ‏"Funk" | ‏16 → 24 | 80–110 | ‏G(5)+20 = 1170 | 4 | d-chart-4, ‏d-song-6 |
| d-chart-7 | cues | Figures over time, with set-ups / דמויות מעל הזמן, עם הכנה | דמויות ens מעל סלאשים (שמיניות), "Solo 2" | ‏16 → 24 | 90–120 | ‏G(5)+50 = 1200 | 4 | d-chart-5, ‏d-fills-3 |
| d-chart-8 | swingcues | Swing chart: figures and triplet set-ups / צ׳ארט סווינג: דמויות והכנות בטריולות | "Swing", ‏ens קצר וארוך, AABA בסימנים | ‏16 → 32 | 120–170 | ‏G(6)+20 = 1260 | 5 | d-chart-7, ‏d-jazz-11 |
| d-chart-9 | section | Section figures inside the time, ensemble figures set up / דמויות סקציה בתוך הזמן, אנסמבל עם הכנה | שתי שורות דמויות: section ו־ens | ‏16 → 32 | 120–170 | ‏G(6)+60 = 1300 | 5 | d-chart-8, ‏d-jazz-10 |
| d-chart-10 | breaks | Solo breaks and figures across the bar line / הפסקות סולו ודמויות מעבר לקו התיבה | "Solo 4", "Fill 2", ‏ens עם קשת, ‏sfz | ‏20 → 40 | 110–180 | ‏G(7)+20 = 1350 | 6 | d-chart-9, ‏d-trade-1 (O9) |
| d-chart-11 | unseen | Unseen chart, exam style / צ׳ארט ממבט ראשון בסגנון בחינה | כל הסימנים, ‏30 שניות עיון, בלי סמן | ‏20–24 → 32–48 | 90–160 | ‏G(8)+20 = 1440 | 7 | d-chart-10, ‏d-read-11 |
| d-chart-12 | pro | Pro chart: changes, two pages, keep your place / צ׳ארט מקצועי: שינויים, שני עמודים, לשמור על המקום | שינויי משקל וטמפו, הפסקה ארוכה של 8+, ‏D.S. al Coda עם סיומות, V.S. | ‏2 עמודים → 48–96 | 100–240 | ‏G(8)+140 = 1560 | 8 | d-chart-11, ‏d-count-4 |

**הערות לטבלה:**
- **הדירוג מתיישב עם הקיים:** ‏d-chart-11 (1440) בא אחרי d-read-11 (1390) [code]. ‏d-chart-12 (1560) נמצא בטווח ה־G8+ של d-synco ו־d-chapin [code: stageCPlacement.ts].
- **זמן עיון לפני הנגינה (`prep`):**
  - רמות 1–10: ‏60 שניות.
  - רמה 11: ‏30 שניות, כמו Trinity Playback [V].
  - רמה 12: ‏60 שניות, כי הצ׳ארט ארוך.
  - הערכים פתוחים ב־O6.
- **"Your chart"** (צ׳ארט שהבעלים או הלומד מקלידים בדקדוק טקסט, כמו `ownSongKind` של d-song 8) **לא נכלל בטיוטה הזו.** ראו O5.

### 10.1 כללי המחולל (`chartGen.ts`, ‏seed לכל פריט)
- **תבניות צורה** מתוך מה שכבר קיים בקורס:
  - פופ: verse/chorus 8/8 (`POP_CHARTS`).
  - בלוז 12.
  - ‏AABA של 32 (`drumJazz` AABA).
  - פתיחה/וואמפ/סיום.
  - **האקורדים הם התבניות הקיימות.** האקורדים מיועדים ללהקה בלבד, והם לא מוגנים.
- **סימנים:** קטע שחוזר עם סוף שונה מקבל ‖: :‖ עם סיומות. חזרה לאות קודמת בסוף מקבלת D.S. או D.C. עם Coda או Fine. **שתי קפיצות לכל היותר בצ׳ארט עד רמה 11.**
- **דמויות** נבנות מבנק תאים קצביים לפי רמה. אלה התאים של d-read ו־d-synco (שלנו).
  - **חלוקה מותרת:** רבעים עד רמה 5, שמיניות מ־5, טריולות מ־8, דמויות מעבר לקו התיבה מ־10.
  - **צפיפות:** לכל היותר 2 דמויות לתיבה, ולכל היותר 3 תיבות דמויות ברצף.
  - **מיקום:** דמויות נוטות לסוף פרזה (תיבה 4 או 8 של אות). זה כלל צורה, לא לחן [הצעה].
- **סגנון:** אחד מהסגנונות של 7.3, ורק סגנונות שהלומד כבר עבר במשפחת הסגנון (שער ההצעה, PM §15).
- **החוק של 8.4** נבדק אחרי הבנייה. צ׳ארט שנכשל בו נבנה מחדש.
- **אין לחן ואין מוזיקה שהלחנתי.** הלהקה מנגנת אקורדים מתבנית, קומפינג מ־`band.ts`, ודמויות בקצב שנוצר מכלל. זה בדיוק מה שמאושר לתרגילים ([[no-claude-composed-music]]).

---

## 11. חיבור לשאר האפליקציה

לפי [[course-change-checklist]] ו־[[everything-connects]]. כל אתר מקבל `d-chart` במפורש:

| אתר | שינוי |
|---|---|
| `types.ts` `DrumFamilyId` | `'d-chart'` |
| `drums.ts` `allDrumFamilies` + `generateDrums` | `fam('d-chart', 'Chart reading', 'קריאת צ׳ארט', …)` ו־`case 'd-chart': return generateChart(s)` |
| `levelPlacement.ts` `DRUM_PLACEMENT` | 12 רשומות חדשות (סעיף 10) |
| `path.ts` `DRUM_LATER` | `'d-chart': 4` (אחרי d-song) |
| `levelPlacement.ts` `DRUM_STAGGER` | `'d-chart': 52` (בין d-read ל־d-count) |
| `axes.ts` drums `reading` | להוסיף `'d-chart'` |
| `courseSections.ts` drums `reading` | להוסיף `'d-chart'`. תיאור: "Drum notation, charts, syncopation, ear" |
| `events.ts` | `d-chart` → `{ skill: 'reading', sub: 'reading/chart' }` |
| `channel.ts` `READ_FAMILIES`, ‏`channelPlan.ts` `OWN_PRESENTATION` | להוסיף `'d-chart'`. ניסיון ראשון "קר" = מהדף |
| `stepGlyphs.ts` | `'d-chart': 'dchart'` וגליף חדש בשפת Paper ([[icon-language-paper]], ‏[[path-step-symbols]]) |
| `content/mini/stageC.ts` (או קובץ התדריכים של התופים) | `'tech:d-chart': 'drum-chart-reading'` ותדריך חדש: מה זה סלאש, דמות, הכנה, ומפת דרך ([[path-names-and-brief]], ‏[[brief-before-task]]) |
| פותחי קורס ויחידה (`content/openers`) | יחידה אחת חדשה "Reading charts" בתוך הקורס |
| `levelTest.ts` | שורות סולם (LT) ל־d-chart-1, ‏-4, ‏-7, ‏-11 (O7) |
| Daily plan (DA) | **אין מקור חדש.** ‏d-chart בציר reading, והחלוקה לפי ציר (DA §3) בוחרת אותו |
| Badges | **אין תג חדש.** ניסיונות קרים מזינים את E02 "Read at Sight" (`source: 'channels'`) [code: badgeCatalog.ts:666] |
| Offer gate (PM §15) | הדרישות הקודמות מסעיף 10 עוברות לגרף הדרישות. רמות d-chart לא מוצעות במיקרופון |
| Highway / lanes | לא מוצעים ל־d-chart. התצוגה תמיד תווים |
| R1 (SPEC-COURSE-REGISTRY) | אין שינוי. ‏`d-` כבר שייך לתופים ב־`familyPrefixes`. ‏R3 (`tests/courseWiring.test.ts`) צריך להמשיך לעבור בלי שורה חדשה |

---

## 12. תוכן וזכויות
- **כל צ׳ארט נוצר מכללים**, עם seed לכל פריט (`d-chart:<lv>:<name>:<option>`). אין שני פריטים זהים, ואין מה לשנן.
- **אסור לכלול צ׳ארט של מישהו אחר, גם לא חלקית.** מספרי השיטה לוקחים **סדר הוראה בלבד** (3.1). מהבחינות לוקחים **אורכים וסוגי סימנים בלבד**.
- **צ׳ארטים מבחוץ:** רק נחלת הכלל לפי החוק האמריקאי (בארה״ב, יצירות שפורסמו עד 1930 כולל נמצאות בנחלת הכלל מ־1.1.2026 [calc: ‏95 שנה]), או צ׳ארט שהבעלים כתב. **בטיוטה הזו אין כאלה** (O5).
- **הלהקה:** אקורדים מתבניות קיימות. דמויות בקצב שנוצר מכלל.

---

## 13. סדר בנייה (צעדים קטנים, כל אחד נסקר לבד)

| צעד | מה | נגמר כש־ |
|---|---|---|
| B0 | תשובות הבעלים ל־O1–O10. סבב סקירה נקי | — |
| B1 | `chart.ts`: הטיפוסים, ‏`unroll`, ‏`routes`, ‏`anchorsOf` (טהור) | מבחני 14.1 (א)–(ג) עוברים |
| B2 | `chartGen.ts` + `compileChart` דרך `buildSong` | כל הפריטים נבנים. החוק של 8.4 מתקיים. ‏d-song ו־d-jazz זהים בבייטים (מבחן זהב) |
| B3 | הניתוח: ‏`anyOf`, אזורי `time` ו־`fillZones` בלי extras, ‏`setups`, ‏`route` (`chartRoute.ts`), שורות משוב (DF) | מבחני 14.1 (ד)–(ח). פריטי התופים הישנים נותנים אותו `TakeMetrics` (זהב) |
| B4 | `band.figures` ב־`bandTimeline` | מבחן (ט). השמעה ידנית אצל הבעלים |
| B5 | מצב chart ב־`DrumScore`: ‏`chartLines`, סלאשים, שורת דמויות, סימנים, רצועת אותיות, סמן לפי רמה, שני עמודים | מבחן (י) + Playwright 14.2 |
| B6 | הקטלוג וכל החיבורים מסעיף 11 | ‏`npx tsc -b`, ‏`npm run -s test:gate`, ‏R3 ו־staffFit עוברים |
| B7 | חתימות הסגנון ב־shadow, ולוג כיול על ערכת הבעלים | O3: ההחלטה על יציאה מ־shadow |
| B8 | סבב סקירה עצמאי על הבנייה ([[independent-review-before-release]]) | — |

---

## 14. תוכנית בדיקה

### 14.1 יחידה (vitest, ‏`tests/drumCharts.test.ts`)
- **(א) `unroll`:** טבלת מקרים לכל סימן ושילוב:
  - ‖: :‖ עם "3x".
  - סיומות 1/2 ו־1.–3.
  - ‏D.C. al Fine, ‏D.S. al Coda.
  - ‏D.S. עם סיומות (בחזרה לוקחים את הסיומת האחרונה).
  - הפסקה ארוכה.
  - ‏V.S.
- **(ב) `routes`:** כל מסלול שגוי שונה מהנכון. אין כפילויות. ‏`resync` מצטרף באות הבאה.
- **(ג) החוק של 8.4:** על **כל** פריט של d-chart (12 × 3), כל מסלול שגוי שונה בלפחות 2 עוגנים בתוך 4 תיבות. ההרצה דטרמיניסטית לפי seed.
- **(ד) ניווט על נגינות סינתטיות:**
  - המסלול הנכון ← `route` עובר.
  - כל מסלול שגוי ← מזוהה בשם הנכון ובתיבה הנכונה.
  - עם רעש של ±20 מ״ש ו־5% מכות חסרות.
  - עם התאוששות.
  - נגינה "אבודה" ← השורה "איבדתם את המקום מתיבה N".
  - נגינה נכונה עם 10% דמויות חסרות ← **לא** מואשמת בטעות ניווט (המרווח).
- **(ה) זמן:**
  - גרוב רוק יציב עובר.
  - תיבה ריקה ← `time:drop`.
  - האצה של 4% ← סחף.
  - כיס קבוע של +20 מ״ש עובר.
  - גרוב בלי היי־האט ובלי רייד ← `time:voice`.
- **(ו) סגנון ב־shadow:** גרוב רוק באזור "Swing" ← `styleFit` נמוך, **וה־verdict לא משתנה**.
- **(ז) דמויות:**
  - דמות קצרה עם קראש פתוח ← כישלון עם השורה.
  - קראש חנוק בערכה ששולחת חנק ← עובר.
  - ערכה בלי חנק ← אין כישלון על חנק.
  - דמות ארוכה בלי תוף ← כישלון.
  - דמות סקציה בלי הכנה ← עובר.
- **(ח) הכנות ו־extras:** דמות אנסמבל בלי מכה בחלון ← `setups`. מכות גרוב באזור זמן ← אפס extras.
- **(ט) להקה:** `band.figures` נותן אקורד בכל דמות באורך הנכון, והקומפינג שותק בזמן דמות ens.
- **(י) פריסה:**
  - כל אות פותחת שורה.
  - אין שורה מעל הקיבולת.
  - ראש תו ≥ 9 פיקסלים ב־320 וב־390.
  - כל פריט d-chart עד רמה 11 נכנס ב־6 שורות ב־320. רמה 12 בשני עמודים.
  - הכל מתווסף ללולאה של `tests/staffFitFamilies.test.ts`.
- **(יא) זהב:**
  - הפריטים של d-song, ‏d-jazz, ‏d-read, ‏d-form ו־d-notation: ‏`Drill` ו־`TakeMetrics` זהים לפני ואחרי (D10).
  - אף מזהה קיים לא השתנה: השוואה של `allDrumFamilies()` לרשימה השמורה.
- **(יב)** `specsIndex`, ‏R3 ו־`test:gate` עוברים.

### 14.2 Playwright (`e2e/drumCharts.spec.ts`)
- **מסכים:** ‏**320×720** ו־**390×844**, באנגלית ובעברית, ‏`hasTouch`. הזרעה כמו ב־`e2e/drumsFeedback.spec.ts`.
- **לכל רמה, הפריט הראשון:**
  - הצ׳ארט, רצועת האותיות והפקדים על מסך אחד: `document.scrollingElement.scrollHeight ≤ innerHeight`, ואין גלילה אופקית.
  - `data-chart-lines` לפחות 1. ‏`data-drum-view="staff"`.
- **רצועת האותיות:** לא חורגת מהרוחב. גופן לפחות 11 פיקסלים. ב־320 עוברת לשמות בלבד כשצריך.
- **הסמן:** ‏`data-chart-cursor` = `bar` ברמות 1–6, ‏`letters` ב־7–10, ‏`none` ב־11–12.
- **רמה 12:** ‏`data-chart-page` מתחלף מ־1 ל־2 בזמן נגינה מדומה (MIDI stub), בלי גלילה.
- **סקירה אחרי נגינה מדומה עם טעות ב־D.S.:** שורה אחת עם `data-diag="route"`, ולא יותר מ־2 שורות כישלון.
- **RTL:** הצ׳ארט `dir="ltr"`. שם הסגנון בעברית בתוך `bdi`.
- **צילומים:** עם `SHOTS=1` נשמרים ל־`docs/drum-chart-shots/`.

---

## 15. שאלות פתוחות לבעלים (לכל אחת המלצה)

| # | שאלה | המלצה |
|---|---|---|
| O1 | משפחה חדשה `d-chart` (12 רמות), או המשך של d-read מ־12? | **משפחה חדשה.** הציון שונה (פרשנות, לא תווים מדויקים) |
| O2 | הסמן: לפי הטבלה ב־6.4? ולהוסיף מסכה על התיבה הנוכחית (קריאה קדימה) ברמות 9–12? | **כן לטבלה.** מסכה רק בגרסה 3 של כל רמה, כאופציה |
| O3 | התאמת סגנון: shadow עד כיול על הערכה שלך (30 נגינות לסגנון), או ציון מיד? | **shadow.** תחושת זמן ודמויות נמדדות מהיום הראשון |
| O4 | צליל הדמויות בלהקה: קול הקומפינג של הסגנון, או סקציית נשיפה חדשה? | **קול הקומפינג עכשיו.** נשיפה רק בשדרוג צליל נפרד |
| O5 | צ׳ארטים מבחוץ (נחלת הכלל עד 1930, או "הצ׳ארט שלך" מוקלד ונשמר במכשיר)? | **רק מחולל בגרסה הראשונה.** "הצ׳ארט שלך" אחר כך, כמו d-song 8 |
| O6 | זמן עיון לפני נגינה: ‏60 שניות, ו־30 ברמה 11 (Trinity)? | **כן** |
| O7 | מבחן הרמה: להוסיף צ׳ארט קצר (8–12 תיבות) כשלב בציר הקריאה מרמה 3? | **כן,** שלב אחד: d-chart-4 או d-chart-7 לפי המקום |
| O8 | רמה 12, שני עמודים: העמוד מתחלף לבד תיבה לפני (רמז ברמת עמוד)? | **כן.** בלי ידיים אין דרך אחרת |
| O9 | ‏d-chart-10 (הפסקות סולו) תלוי ב־d-trade-1, שנמצא ב־G8+. להוריד את התנאי ל־d-fills-9? | **להוריד ל־d-fills-9.** ‏d-trade-1 גבוה מדי לרמה 6 |
| O10 | MIDI בלבד, בלי ערכה אקוסטית במיקרופון? | **כן, MIDI בלבד.** קראש מול תוף וחנק לא נשמעים טוב מספיק במיקרופון |

---

## 16. מקורות

**נקרא [V]:**
- Trinity College London, Rock & Pop Drums syllabus (from 2018, online edition April 2026): https://trinitycollege.com/resource?id=7898
- RSL Awards, Rockschool Drums Syllabus Specification 2018: https://www.newschool.ie/wp-content/uploads/2019/09/RSL_Drums_Syllabus_Guide_2018_DIGITAL_31May2019-1.pdf. מדריך 2012: https://cloud.rslawards.com/file/download/RockschoolDrums2012SyllabusNEW.pdf
- Garey Williams, *The Drummer's Guide to Big Band*, sample with contents: https://hudsonmusic.com/wp-content/uploads/drummersguidetobigband-sample.pdf
- Anthony Stanislavski, *Beginner's Guide to Big Band Drumming*, sample: https://hudsonmusic.com/wp-content/uploads/BG2BBD_eBook-sample.pdf
- Steve Fidyk, *Inside the Big Band Drum Chart*, contents: https://www.forsyths.co.uk/sheet-music/by-instrument-family/drums-percussion/drum-kit/44422-inside-the-big-band-drum-chart-9780786690657.html
- Mark Wessels, *A Fresh Approach to the Drumset*, sampler: https://ae.vicfirth.com/wp-content/uploads/Fresh-Approach-to-Drumset-SAMPLER.pdf
- Steve Houghton, *Ultimate Drumset Reading Anthology*, contents: https://content.alfred.com/catpages/00-16933.pdf
- Yamaha (2019), "Jazz figures on drum set": https://hub.yamaha.com/hub.yamaha.com/music-educators/instruments/perc/jazz-figures-drum-set
- BYU Percussion, "Charts interpretation": https://percussion.byu.edu/charts-interpretation

**לא אומת [?]:**
- RSL, הסילבוס של 2024: https://www.rslawards.com/new-rockschool-guitar-bass-drums-syllabuses-out-now/
- MuseScore handbook, slash notation: https://handbook.musescore.org/alternative-notation/slash-notation
- Peter Erskine, *Drumset Essentials Vol. 2*: https://www.sheetmusicplus.com/en/product/drumset-essentials-volume-2-4567192.html
- Ron Spagnardi, *The Big Band Drummer*: https://www.ejazzlines.com/big-band-drummer-ron-spagnardi
- John Riley, *The Jazz Drummer's Workshop*, sample: https://hudsonmusic.com/wp-content/uploads/jazzdrummersworkshop-sample.pdf (אין בו פרק קריאת צ׳ארט)
- Steve Houghton, *Studio & Big Band Drumming*: עמודי ההוצאה החזירו 403. ‏Riley, *The Art of Bop* / *Beyond Bop*. ‏Ted Reed, *Syncopation*. ‏LCM drum kit 2022. ‏ABRSM drum kit 2024.
