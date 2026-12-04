# מחקר: הרחבה לכלים נוספים, מנועים אחידים, וכיווני צמיחה

Doc status: canonical — מחקר (לא מפרט בנייה): ביקורת ארכיטקטורה על הקוד, דירוג כלים לפי ערך ועלות, refactors, כיווני צמיחה ושאלות לבעלים (2026-12-04)

**נכתב עבור:** הבעלים של ToneTurn ("The 7th Sense").
**שאלות:**
1. האם התזה נכונה? "כמה שיותר מנועים אחידים, ורק התרגילים וכמה שיעורים ייחודיים לכלי".
2. אילו כלים מלבד סקסופון אפשר לבנות, בקלאסי ובג׳אז, בכל הרמות?
3. לאן עוד אפשר לצמוח?

**שיטה:**
- **חלק א** נשען על הקוד בענף `redesign-v2` (commit ‏`c61f5dff`): grep, ספירות ו־git log. כל מספר כאן נמדד, ופקודות המדידה בנספח ב.
- **חלקים ב–ג** נשענים על מחקר רשת, עם מקורות בנספח א. כל טענה שלא אומתה ממקור שנפתח מסומנת **[לא מאומת]**.
- `docs/SPEC-SAX.he.md` נקרא בלבד. הוא בביקורת אצל מישהו אחר ולא שונה.

---

## 0. פסק הדין בקצרה

**התזה נכונה בכיוון, אבל לא כתיאור של המצב היום, ולא לגבי מה שעולה כסף.**

**במה היא צודקת:**
- חלק גדול מהמנועים כבר גנרי באמת. בקבצים האלה יש **אפס** אזכורים של מזהה קורס:
  - ‏`coach.ts`, ‏`piece/coach.ts`, ‏`offer/registry.ts`
  - ‏`badgeEngine.ts`, ‏`streak.ts`, ‏`league.ts`
  - ‏`practiceSession.ts`, ‏`levelPlacement.ts`, ‏`diagnose/`, ‏`feedback.ts`, ‏`axes.ts` (טבלאות נתונים בלבד)
- קיימים כבר שני ממשקים נכונים: `DaSource` (התוכנית היומית) ו־`PieceInstrument` (מאמן היצירות).
- קורס חדש לא צריך מנוע מסלול, ליגה, רצף או תגים משלו.

**במה היא טועה:**
1. **"אחיד" הוא היום שתיים או שלוש מימושים, לא אחד.**
   - **כלי נגינה** (keys/guitar/bass/drums) רצים על "מחסנית התרגילים": ‏`Drill`, ‏`analyzeTake`, ‏`keyMatrix`, ‏`matrixSource`.
   - **הקול** רץ על מחסנית מקבילה: ‏`vocal.ts`, ‏`sungWindows`, ‏`voiceTier`, ‏`voiceLevelTest`, ‏`vocalSource`.
   - **מבחן הרמה** הוא שלושה מימושים: כלים, קול, ומבחן הכישורים של Ear.
   - **התוכנית היומית** עובדת רק ב־4 מתוך 6 קורסים (`DA_COURSES = ['keys','guitar','bass','voice']`): לא בתופים ולא ב־Ear.
2. **העלות של קורס חדש איננה בעיקר מחקר.** בקורסים האחרונים (טבלה 1.6), בערך **55–70%** מהקוד שנכתב היה **אינטגרציה**: חיווט של הקורס בקבצים משותפים כמו `App.tsx`, ‏`Drills.tsx`, ‏`path.ts`, ‏`dailyPlan`, ‏`testPlacement`, ‏`badgeCatalog`. רק **25–40%** היה תוכן, ו־**5–10%** מדידה.
3. **"תוכן" כאן הוא קוד.** התרגילים הם מחוללי TypeScript (‏`drills/guitar*.ts` = 8.7K שורות, ‏`bass*.ts` = 7.0K, ‏`drum*.ts` = 5.7K). גם קורס שהוא "רק תרגילים" הוא עבודת הנדסה, לא רק מחקר.

**העלויות הנסתרות שהתזה לא רואה:**
- **כיול.** פסי מעבר, ספסלי מהירות וגבולות שלבים צריכים קורפוס של הקלטות אמיתיות. מאמן היצירות בגיטרה עדיין `beta: true` בגלל זה בדיוק (`piece/instrument.ts:107`). לכלים של הבעלים יש חשבונות כיול. לכינור או לחצוצרה אין מי שינגן.
- **ברירות מחדל שקטות.** בקוד יש **187** מקומות של `?? 'piano'` / `?? 'keys'` / `?? 'ear'`. רובם תמימים: ברירת מחדל לקורס פעיל או לשדה `instrument` אופציונלי, והם לא נדלקים כשהקורס רשום והשדה מלא. **הסיכון האמיתי** הוא בשני סוגים:
  - **8** חיפושים בטבלה שנופלים לברירת מחדל, כמו `CHAIN_INSTS[c.course] ?? 'piano'` (`dailyPlan.ts`, ‏`encore/assign.ts`, ‏`drillAreas.ts`, ‏`Path.tsx`, ‏`openers.ts`).
  - **55** בדיקות קידומת משפחה (`startsWith('g-')` וכו').

  קורס חדש שנשכח באחד מהם **יתנהג בשקט כמו פסנתר או כמו Ear**, ו־`tsc` לא יתריע. כל שדה `instrument` שלא מולא נופל לאחת מ־90 ברירות המחדל `?? 'piano'`.
- **תוכן ג׳אז מעל שלב 5.** ‏ABRSM Jazz לכלי נשיפה נעצר ב־Grade 5. רק Trinity מגיע ל־Grade 8, ורק בחליל, קלרינט וסקסופון. ג׳אז T6–8 בחצוצרה, בטרומבון ובקונטרבס הוא תוכן שנכתוב בעצמנו, וכל פריט עובר את כלל [[only-verified-theory]].
- **מתחרים.** ‏Tonestro (חליל, סקסופון, קלרינט, חצוצרה) ו־Trala (כינור) כבר נותנים משוב גובה צליל חי. "משוב גובה צליל לכלי נשיפה" לא יבדל אותנו. **המנוע המדורג, 12 המפתחות והג׳אז** כן.

**השורה התחתונה:** התזה תהיה נכונה **אחרי** שלושה refactors (סעיף 2): רישום כלי וקורס אחד, שכבת מדידה מונופונית אחת, ומבחן התאמה אוטומטי לכל קורס. בלעדיהם, כל קורס חדש יעלה בערך כמו הבס או הקול: חודשים של אינטגרציה.

---

## חלק א: ביקורת ארכיטקטורה (על הקוד)

### 1.1 מספרים כלליים

| מדד | ערך |
|---|---|
| קבצי TS/TSX ב־`src` | 1,187 |
| שורות ב־`src/engine` / ‏`src/ui` | ‏182,854 / ‏103,925 |
| שורות עם השוואה למזהה קורס/כלי (`=== 'guitar'`, ‏`case 'bass'`, ‏`includes('drums')` …) | **700 שורות ב־180 קבצים** |
| מתוכן ב־`ui/` / ‏`engine/` / ‏`engine/drills/` | ‏339 / ‏175 / ‏85 |
| טבלאות `Record<CourseId, …>` | ‏69, ב־23 קבצים (`tsc` מוצא אותן כשמוסיפים קורס, וזה **טוב**) |
| unions מקומיים של כלים (`type LadderInst = 'piano' \| 'guitar' \| 'bass'` וכו') | **כ־25 טיפוסים נפרדים**, ‏`LadderInst` מוגדר פעמיים (`keyIndex.ts:363`, ‏`tuneLadder.ts:12`) |
| ברירות מחדל שקטות: ‏`?? 'piano'` / ‏`?? 'keys'` / ‏`?? 'ear'` | ‏90 / ‏13 / ‏83 (‏70 מהן ב־`App.tsx`). רובן ברירת מחדל לקורס פעיל או לשדה אופציונלי |
| מתוכן: חיפוש בטבלה שנופל לברירת מחדל (`…] ?? 'piano'`) | **8**. אלה הנופלים בשקט כשקורס חדש חסר בטבלה |
| זיהוי כלי לפי קידומת משפחה (`startsWith('g-')` …) | ‏55. דוגמה: `isGuitarDrill` מחזיר true גם לבס (`events.ts:9`) |
| טרנרים `=== 'voice' ?` | ‏54 |

**הקבצים עם הכי הרבה הסתעפות לפי קורס:**

| קובץ | שורות | אזכורי מזהה קורס |
|---|---|---|
| `ui/App.tsx` | ‏6,244 | ‏212 |
| `engine/badgeCatalog.ts` | ‏893 | ‏116 (נתונים, לגיטימי) |
| `engine/path.ts` | ‏2,264 | ‏103 |
| `ui/Drills.tsx` | ‏3,639 | ‏100 |
| `ui/DrillTake.tsx` | ‏1,865 | ‏31 |
| `ui/dailyPlan.ts` | ‏635 | ‏29 |
| `engine/drills/keyIndex.ts` | ‏1,046 | ‏25 |
| `engine/licks.ts` | ‏765 | ‏23 |
| `engine/gameTiers.ts`, ‏`engine/workout2.ts` | — | ‏20 כל אחד |
| `engine/testPlacement.ts` | ‏430 | ‏19 |

### 1.2 טבלת המנועים

מקרא:
- **G** = גנרי. הוספת קורס לא נוגעת בו.
- **D** = גנרי, אבל מונע מטבלאות לפי קורס. קורס חדש ממלא טבלה, ו־`tsc` מוצא אותה.
- **B** = מסתעף. יש בו `if course === …` או ברירות מחדל, וקורס חדש חייב קוד.
- **P** = מימוש מקביל לכל משפחת קורסים.

| מנוע | קבצים עיקריים | מצב | הסתעפויות והנחות קשיחות |
|---|---|---|---|
| **רישום קורסים** | `engine/courses.ts` | **B** | ‏`CourseId` הוא union סגור (שורה 9). ‏`inCourse()` הוא `switch` (‏190–209). ‏`INSTR` ממפה כלי לקורס. ‏`COURSE_AREAS`, ‏`COURSE_PLACEMENT_SKILLS`, ‏`THEORY_SHARED_LESSONS`, ‏`JAZZ_FAMILIES` הן רשימות קידומות (`k-`, ‏`g-`, ‏`b-`, ‏`d-`, ‏`v-`) |
| **מסלול** | `path.ts`, ‏`pathPrereq`, ‏`pathLadder`, ‏`pathNames`, ‏`pathBonus` | **B** | ‏103 אזכורים ב־`path.ts`. ‏`forPlays` של צעד קובע קורס. הצעדים הייחודיים לכלי (סולמות טכניקה) מגיעים דרך `ladder` |
| **שיעורים ודף פתיחה** | `lesson.ts`, ‏`ui/Lesson.tsx`, ‏`content/mini/*`, ‏`taskBrief.ts`, ‏`content/openers.ts` | **D/B** | המנוע עצמו גנרי (15 אזכורים). התוכן לכל קורס: פותחני קורס ויחידה הם `Record<CourseId>` |
| **מבחן רמה** | `drills/levelTest.ts`, ‏`testPlacement.ts`, ‏`voiceLevelTest.ts`, ‏`levelPlacement.ts`, ‏`placement.ts` (Ear) | **P** | שלושה מימושים. ‏`TestCourse = 'keys'\|'guitar'\|'bass'\|'drums'\|'voice'`. ‏`instrumentOfCourse` הוא טרנר קשיח. ‏`MIC_BLIND_FAMILIES` |
| **הקצאה יומית** | `dailyAllocation.ts`, ‏`ui/dailyPlan.ts` (`DaSource`, ‏`matrixSource`, ‏`vocalSource`) | **D, חלקי** | ‏`DaSource` הוא ממשק טוב. אבל `DA_COURSES` חסר תופים ו־Ear. ‏`CHAIN_INSTS = {keys:'piano', guitar, bass}` עם `?? 'piano'`. מנות time/touch רק כש־`course === 'keys'` (שורות 355–356). ‏`course === 'voice' ? vocalSource : matrixSource` (שורה 365) |
| **הצעה / שער** | `offer/gate.ts`, ‏`offer/registry.ts`, ‏`offer/graph.ts` | **G** | 0–5 אזכורים |
| **מאמן ומשוב** | `coach.ts`, ‏`drills/coach.ts`, ‏`feedback.ts`, ‏`diagnose/*` | **G** | 0–2 אזכורים. ‏`diagnose/` (notes, rhythm, octave, lines) פועל על אירועי צליל, בלי תלות בכלי |
| **ניתוח ביצוע** | `drills/analyze.ts` → ‏`guitarAnalyze.ts` → ‏`bassAnalyze.ts`; ‏`drumAnalyze.ts`; ‏`vocal.ts` + ‏`sungWindows.ts` | **P** | שכבה לכל משפחת קלט (סעיף 1.3) |
| **שלבים ומהירות** | `drills/tiers.ts`, ‏`stages.ts`, ‏`tierBounds.ts` | **D/B** | ‏`BENCH_BY` / ‏`SPEED_BY: Record<TierInst>` לפסנתר, גיטרה ובס. ‏`courseTopTier = course === 'voice' ? 7 : 8` |
| **מפת כישורים וצירים** | `axes.ts`, ‏`courseSections.ts`, ‏`ui/SkillMap.tsx` | **D** | ‏`AXES: Record<CourseId, AxisDef[]>`, נתונים נקיים. ‏`SkillMap.tsx` עם 11 הסתעפויות |
| **מודל התקדמות** | `progressModel.ts`, ‏`progressView.ts`, ‏`ranks.ts` | **G** (4 אזכורים) | — |
| **תגים** | `badgeEngine.ts` (G), ‏`badgeCatalog.ts` (D, ‏116), ‏`badgeCtx.ts` | **D** | ‏`badgeCtx` מזהה כלי לפי קידומת (5 מקומות). הקטלוג מייבא `guitarCatalog`, ‏`BASS_SUMMITS`, ‏`SETLIST` ישירות |
| **XP, ליגות, רצף** | `league.ts`, ‏`streak.ts`, ‏`xpOnly.ts`, ‏`xpCarry.ts` | **G** | 0 אזכורים |
| **מפגש תרגול** | `practiceSession.ts`, ‏`sessionReward.ts` | **G** | 0 אזכורים |
| **מפגש מפתח (12 מפתחות)** | `drills/keyMatrix.ts` (G), ‏`keyIndex.ts` (B, ‏25), ‏`scaleMatrix.ts` | **D/B** | ‏`LadderInst` מקומי |
| **מאמן יצירות** | `piece/coach.ts` (G), ‏`piece/instrument.ts` | **G + adapter** | ‏**המודל הנכון לכל האפליקציה:** ‏`PieceInstrument` עם `range`, ‏`notation.written`, ‏`octaveClef`, ‏`tab`, ‏`grade()`. אבל `PieceInstrumentId = 'piano' \| 'guitar'` |
| **ליקים** | `licks.ts` | **B** | ‏`LickInstrument = 'piano'\|'guitar'\|'bass'\|'voice'`, ‏23 אזכורים |
| **תמלול** | `transcribe.ts`, ‏`transcribeRace.ts` | **G** (1) | — |
| **משחקים** | `gameTiers.ts` (20), ‏`instGames.ts` (10), ‏`game/controller.ts` | **B** | ‏`PlaybackInst = 'keys'\|'guitar'\|'bass'` |
| **Encore / My song** | `encore/*`, ‏`mySong.ts`, ‏`voiceMySong.ts` | **B** | ‏`encore/phrase.ts` עם 16 אזכורים. ‏`mySong.ts` מריץ `yin` עם 38–300 Hz (בס), ו־`voiceMySong` עם 75–1000 |
| **מורה וכיתה** | `ui/Teacher*.tsx`, ‏`ui/Class*.tsx`, ‏`classCharts.ts` | **G** | 5 אזכורים בסך הכול |
| **ניווט ומסכים** | `ui/App.tsx`, ‏`ui/Drills.tsx`, ‏`ui/DrillTake.tsx`, ‏`ui/Path.tsx` | **B, חמור** | ‏`App.tsx` מרכז 212 אזכורים ו־70 ברירות מחדל שקטות |

### 1.3 שכבות קלט

| שכבה | קבצים | משמשת את | גבולות שנמדדו |
|---|---|---|---|
| **MIDI** | `speech/midi.ts`, ‏`inputSource.ts`, ‏`computerKeys.ts`, ‏`midiGuitar.ts` | קלידים, תופים אלקטרוניים, גיטרת MIDI | ‏`ItemInput = 'keys'\|'guitar'\|'sung'\|'drums'` |
| **מיקרופון פוליפוני** | `chroma.ts` (כרומה מ־FFT, 70–1600 Hz), ‏`chordRecognize.ts`, ‏`drills/pianoMic.ts`, ‏`piece/guitarMic.ts` | אקורדים בגיטרה ופסנתר במיקרופון, double stops (`doubleStopMatch`) | בדיקת "כל צליל קיים", לא תמלול מלא |
| **גובה צליל מונופוני** | `yin.ts`, ‏`micFrame.ts`, ‏`pitchCapture.ts` | קול, בס במיקרופון, משחקים | ‏**ברירת מחדל: ‏`minHz = 70`, ‏`maxHz = 1100`** (yin.ts:63). בס: decimation ×4 עד 22–28 Hz (`bassPitchOpts`). קול: שער `voiced` של 55–1400 Hz |
| ↳ ניתוח בכלי (onsets, cents, vibrato, glide) | `guitarAnalyze.ts` (`detectOnsets`: אנרגיה + שינוי גובה; ניקוי bend/slide/vibrato), ‏`bassAnalyze.ts` (cents, ‏`swingWalk`, ‏`ghostGapDb`, ‏`legato`) | גיטרה, בס, קונטרבס (arco/pizz) | — |
| ↳ ניתוח בקול | `vocal.ts` (`holdMetrics`, ‏`vibratoOf`, ‏`passCents`), ‏`sungWindows.ts`, ‏`sungRule.ts` | קול | ‏`micFrame` מחשב rms על 2048 דגימות (כ־43 מ״ש), ולכן לא רואה tonguing (SPEC-SAX ‏G20) |
| **onsets של תופים** | `drumAcoustic.ts`, ‏`drumKit.ts`, ‏`beatTrack.ts`, ‏`latency.ts` | תופים (MIDI עדיף, פד במיקרופון) | משטח יחיד במיקרופון |

**ממצא מרכזי: יש היום שתי מחסניות מונופוניות מקבילות.**
- **מחסנית הגיטרה/בס** (`detectOnsets`, ‏`centsOff`, vibrato, ניקוי glide), שמזינה את `analyzeTake` ואת מחסנית התרגילים.
- **מחסנית הקול** (`holdMetrics`, ‏`sungWindows`), שמזינה את `voiceTier`.

‏SPEC-SAX מציע `MonoProfile` כהרחבה של מחסנית הקול, אבל לוקח את `detectOnsets` מהגיטרה (`onset: 'energy+pitch'`). זה נכון, ובעצם מאחד את שתיהן. **ההמלצה (R2):** לנסח את הפרופיל כשכבת **כלי**, שגם הקול, הבס במיקרופון והקונטרבס יעברו אליה בהדרגה, ולא כ"קול מורחב".

**ממצא שני: טווח הגלאי.** ‏`maxHz = 1100` (C♯6 בערך) לא מספיק לכלים האלה:

| כלי | צליל עליון | דרישה |
|---|---|---|
| חליל | C7 ≈ 2093 Hz | `maxHz` ≈ 2400 |
| כינור | E7 ≈ 2637 Hz | `maxHz` ≈ 3000 |
| קלרינט | B♭6 ≈ 1865 Hz | `maxHz` ≈ 2000 |
| אבוב | F6–A6 ≈ 1400–1760 Hz | `maxHz` ≈ 1900 |

‏SPEC-SAX כבר מוסיף את `maxHz` כפרמטר (G1–G3), כך שזה פרמטר ולא מנוע חדש. אבל YIN בטווח הגבוה עם חלון של 2048 דגימות דורש בדיקה סינתטית ואמיתית (שגיאות אוקטבה ונשיפה). הצד הנמוך כבר פתור על ידי ה־decimation של הבס: טובה 30–45 Hz, וקונטרבס E1 ≈ 41 Hz.

### 1.4 תווים

**מה קיים:**
- `staffLayout.ts` תומך במפתחות treble, ‏bass, ‏**alto** ו־**tenor** (`TOP_LINE`, שורה 150). ויולה וצ׳לו לא צריכים מנוע מפתח חדש.
- **טרנספוזיציה:**
  - `PieceInstrument.notation.written` (גיטרה: ‏+12), ‏`octaveClef` ו־`tab`.
  - `soundingShift` בספריית היצירות (גיטרה: ‏−12).
  - **אין** הזזת סימן מפתח (`fifths`). ‏SPEC-SAX מוסיף אותה (G13).
- **טאב:** גיטרה ובס (`piece/tab.ts`, ‏`tabRhythm.ts`). ‏`fretboard.ts` כבר כולל כיוונים של **violin, viola, cello**, ‏`fretted: false` (שורות 31–33), ו־`FIRST_POSITION` לשלושתם.
- **תווי תופים:** `drumNotation.ts`, ‏`kitRead.ts`. מנוע נפרד, שנבנה במיוחד לתופים.

**מה חסר:**
- **מקום אחד** לטרנספוזיציה. היום היא פזורה בין `piece/instrument.ts`, ‏`sungLine.ts` והגדרות התצוגה. ‏SPEC-SAX מוסיף `saxNames: 'both'|'written'|'concert'`.
- תצוגת written/concert בכל מקום שמצייר תווים: משחקים, שיעורים, ליקים, דף פתיחה.

### 1.5 צליל והשמעה

- **דגימות קיימות** (`public/samples`):
  - grand (16 שכבות), ‏wurli, ‏organ, ‏harpsichord, ‏harp
  - ‏**marimba**, ‏**vibraphone**
  - ‏**upright** ו־bass-pizz, ‏bass
  - ‏drums-jazz, ‏kits, ‏perc
- **צליל מסונתז:** `audio/pluck.ts` (‏`GuitarVoice = 'steel'|'nylon'|'electric'`), ‏`epiano.ts`, ‏`organ.ts`.
- **חסר:** צליל סקסופון, חצוצרה, חליל או כינור להדגמה (call-and-response, "שמעו ונגנו", ליקים).
  - [[no-claude-composed-music]] פוסל סינתזה "מוזיקלית" שאני מלחין.
  - אבל **דגימות PD או CC0 של צליל בודד** הן החלטה אחרת. השאלה פתוחה (ש7).
  - בלי צליל הכלי, המשחקים יישמעו בפסנתר. זה עובד, אבל זה פחות "הכלי שלי".

### 1.6 כמה עלו הקורסים הקודמים: מנוע מול תוכן

**איך נמדד:**
- נלקחו commits שהנושא שלהם מזכיר את הקורס (`drums?`, ‏`bass|upright`, ‏`voice|vocal|sung|singing|SPEC-VOICE`).
- commits של שחרור גרסה (`0.xx.0: …`) לא נכללו, כי הם אוספים הכול.
- שורות שנוספו ונמחקו (numstat) מוינו לפי **תפקיד הקובץ**:
  - **תוכן:** `content/`, ‏`topics*`, מחוללי משפחות `drills/*Drills|*Niche|*Styles|bass|guitar|drums|upright`, ‏`voiceFamilies`, ‏`voiceSongs`.
  - **מדידה:** `*Analyze`, ‏`yin`, ‏`micFrame`, ‏`vocal`, ‏`sungWindows`, ‏`sungRule`, ‏`inputSource`, ‏`drumAcoustic`, ‏`pitchCapture`, ‏`chroma`.
  - **אינטגרציה:** כל השאר. CSS ו־i18n לא נכללו.

| קורס | שורות קוד | תוכן | מדידה | אינטגרציה |
|---|---|---|---|---|
| תופים | ‏~49K | ‏~32% | ‏~4% | ‏~64% |
| בס | ‏~101K | ‏~40% | ‏~4% | ‏~57% |
| קול | ‏~103K | ‏~25% | ‏~7% | ‏~69% |

**אזהרות:**
- המספרים **גסים**, וכדאי לקרוא אותם כטווחים: **תוכן 25–40%, מדידה 5–10%, אינטגרציה 55–70%**.
- commit עם כמה נושאים נספר יותר מפעם אחת.
- תוספות קטלוג בתוך מחוללים משותפים (`generate.ts`, ‏`harmLadder.ts`) נספרו כאינטגרציה, אף שחלקן תוכן. האינטגרציה האמיתית נמוכה מעט מהמספר.
- המדידה נראית זולה כי רוב הקוד שלה נכתב **פעם אחת לכל משפחת קלט** (תופים: onsets; קול: גובה צליל). ההשקעה הזאת לא חוזרת בכלי הבא באותה משפחה.

**הקבצים המשותפים שעבודת הקול האחרונה נגעה בהם הכי הרבה** (`SPEC-VOICE-2`, מאז 2026-11-25):
- `App.tsx` (14 commits), ‏`path.ts` (8), ‏`Drills.tsx` (7), ‏`storage/progress.ts` (6)
- ‏`levelTestWrite.ts`, ‏`Lesson.tsx` (5 כל אחד)
- ‏`dailyPlan.ts`, ‏`SkillMap.tsx`, ‏`SettingsScreen.tsx`, ‏`Path.tsx`, ‏`game/controller.ts`, ‏`drills/types.ts`, ‏`dailyAllocation.ts` (4 כל אחד)

זו בדיוק רשימת "האינטגרציה" שה־refactors בסעיף 2 צריכים לייבש.

**איך לפרש את זה:**
- **תוכן** הוא בלתי נמנע לכל כלי.
- **מדידה** היא בלתי נמנעת לכל **משפחת קלט**, לא לכל כלי.
- **אינטגרציה** היא מה שה־refactors מעלימים.

התזה של הבעלים מתארת עולם שבו האינטגרציה קרובה לאפס. היום היא החלק הגדול.

---

## 2. ה־refactors, מדורגים לפי תמורה

| # | refactor | מה הוא מעלים | גודל | תמורה |
|---|---|---|---|---|
| **R1** | **רישום כלי וקורס אחד** (`InstrumentProfile` + ‏`CourseDef` מורחב) | ‏~25 unions מקומיים, ‏`CHAIN_INSTS`, ‏`INSTR`, ‏`instrumentOfCourse`, ‏`BENCH_BY`/`SPEED_BY`, ‏`courseTopTier`, 55 בדיקות קידומת, 8 חיפושי טבלה עם `?? 'piano'`, ו־`instrument` אופציונלי (90 ברירות מחדל) | L (כשבועיים־שלושה של עבודה מכנית) | **הגבוהה ביותר.** כל קורס עתידי |
| **R2** | **שכבת מדידה מונופונית אחת** (`MonoProfile` כשכבת כלי) | שתי המחסניות המקבילות (קול; גיטרה/בס במיקרופון). ‏`maxHz`, ‏`lowpass`, מעטפת קצרה (envelope), ‏`tuningRef`, ‏`passCents` לפי שלב | M (רובו כבר מתוכנן ב־SPEC-SAX §7) | כל כלי הנשיפה והקשת |
| **R3** | **מבחן התאמה אוטומטי לכל קורס** (`tests/courseConformance.test.ts`) | ה־[[course-change-checklist]] הידני: פותחנים, צירים מול משפחות, כיסוי מבחן הרמה, תגים, סמלי צעדים, i18n, ‏DA, ‏`MIC_BLIND`, צליל ההדגמה | S | זול מאוד. תופס את ברירות המחדל השקטות ש־`tsc` לא רואה |
| R4 | **`DaSource` גנרי למחסנית התרגילים** (`drillSource(profile)`) | ‏`CHAIN_INSTS`; ‏`DA_COURSES` נגזר מהרישום. מנות time/touch לפי יכולות הפרופיל, לא `course === 'keys'` | S–M | התוכנית היומית גם לתופים, ומיד לכל כלי חדש |
| R5 | **פרופיל תווים אחד** (`notation: { clef[], transpose, fifths, octaveClef, tab, names }`) | פיזור הטרנספוזיציה בין `piece/instrument`, ‏`sungLine` והתצוגות | S–M | כל כלי מעביר. חובה לסקסופון, קלרינט, חצוצרה, קרן |
| R6 | **פירוק `App.tsx` / `Drills.tsx` למודולי קורס** (hooks לכל קורס דרך הרישום) | 312 אזכורים ו־95 ברירות מחדל בשני קבצים | L | בינונית. קשה, אבל שם הבאגים השקטים |
| R7 | **מבחן רמה אחד עם "strands" לפי פרופיל** | שלושת המימושים | M–L | בינונית. אפשר לדחות |

**סדר מומלץ:** R3 ← R1 ← R2 ← R4/R5 (במקביל לבניית הסקסופון) ← R6 ← R7.

- **R3 ראשון:** הוא זול, הוא מגן על R1, והוא מתעד את מה שקורס צריך.
- **R1 לפני הסקסופון.** אחרת `'sax'` ייכנס לעוד 25 unions ויוסיף עוד שכבה. זה מה ש־[[no-two-layers]] אוסר.
- **R2 הוא בעצם §7 של SPEC-SAX.** ההבדל היחיד: שם המודול ומי הבעלים שלו (`engine/mono/` כשכבת כלי, עם `VOICE_PROFILE` כמופע אחד).

**איך נראה R1 (סקיצה, לא מפרט):**

```ts
// engine/instruments.ts (new) — the one registry; CourseId and every local union derive from it.
export interface InstrumentProfile {
  id: InstrumentId;                         // 'piano' | 'guitar' | 'bass' | 'drums' | 'voice' | 'sax-alto' | …
  family: 'keyboard' | 'fretted' | 'mono' | 'kit' | 'voice';
  input: { midi: boolean; mic: 'poly' | 'mono' | 'onsets'; mono?: MonoProfile };
  notation: NotationProfile;                // R5
  speed: { bench: number[]; target: number[] } | null;   // was BENCH_BY / SPEED_BY
  topTier: number;                          // was courseTopTier's ternary
  familyPrefix: string;                     // 'k-' | 'g-' | 'b-' | 'd-' | 'v-' | 's-' — the only place it is read
  piece?: PieceInstrument;                  // existing adapter
  playback: SampleSet | 'piano-fallback';
}
export interface CourseDef { /* today's fields + */ instrument: InstrumentId | null; axes: AxisDef[];
  daSource: (c: Ctx) => DaSource | null; levelTest: 'drill' | 'voice' | 'ear'; openers: …; }
```

**כלל ההגנה:** אין `?? 'piano'`. קורס לא רשום **נכשל בקול** (assert). ‏R3 עובר על כל `CourseDef` ובודק שכל שדה מלא.

---

## חלק ב: כלים

### 3.1 קריטריונים (שקלו מחדש אם תרצו)

| קריטריון | משקל | מה נמדד |
|---|---|---|
| ביקוש | ‏25% | חיפושים, סקרים, מכירות (נספח א) |
| התאמה למיצוב (ג׳אז/האריס + קלאסי) | ‏25% | יש לכלי שפה ג׳אזית חיה? רפרטואר קלאסי מדורג? |
| תכנית לימודים עד רמה 8 | ‏15% | ‏ABRSM/Trinity/RSL ל־G8, בקלאסי ובג׳אז |
| מה המיקרופון מודד ביושר | ‏20% | גובה, onsets, ‏double stops, מה לא נמדד |
| כיול: מי מנגן ומקליט | ‏15% | חשבונות הכיול של הבעלים, נגנים זמינים |

**העלות:**
- **S:** פחות מחודש. בעיקר תוכן על מנוע קיים.
- **M:** 1–3 חודשים. תוכן ופרופיל, ומעט מדידה חדשה.
- **L:** יותר מ־3 חודשים. משפחת קלט חדשה או בעיית מדידה פתוחה.

ההערכות מניחות ש־R1–R3 כבר נעשו. בלעדיהם, הוסיפו בערך ×1.5–2.

### 3.2 משפחות לפי קלט ומדידה

| משפחה | כלים | הקלט | מנוע קיים לשימוש חוזר | מה חסר |
|---|---|---|---|---|
| **מונופוני עם גובה** | חליל, קלרינט, אבוב, בסון, סקסופונים, חצוצרה, טרומבון, קרן, טובה; כינור, ויולה, צ׳לו (בלי double stops); קונטרבס arco | YIN + onsets | מחסנית הבס במיקרופון והקול; ‏SPEC-SAX `MonoProfile` | ‏`maxHz` גבוה, מעטפת קצרה ל־tonguing, ‏`tuningRef`, טרנספוזיציה, צליל הדגמה |
| **פוליפוני עם שריגים** | יוקללה, מנדולינה, בנג׳ו, קונטרבס pizz | כרומה, onsets, גובה | כמעט כל מחסנית הגיטרה (`fretboard`, ‏`chroma`, ‏`guitarAnalyze`, טאב) | כיוון חדש בטבלה; תבניות פריטה; re-entrant tuning ביוקללה ובנג׳ו (G4 גבוה, D4 של בנג׳ו) |
| **מקלדת** | עוגב, סינתיסייזר, אקורדיון | MIDI | כל מחסנית הקלידים | עוגב פדלים (מקלדת MIDI נוספת), drawbars ‏(Hammond), כפתורי stradella (אקורדיון) |
| **הקשה עם גובה** | ויברפון, מרימבה | מיקרופון: גובה מונופוני / כרומה ל־4 מקלות; MIDI (נדיר) | **פריסת מקלדת**: קטלוג הטכניקה של הפסנתר עובר כמעט כמו שהוא (סולמות, ארפג׳יו, voicings לארבעה מקלות). דגימות כבר קיימות | ‏sticking (מה שהמיקרופון לא רואה), דעיכה קצרה (מרימבה), פדל (ויברפון) |
| **הקשה בלי גובה** | דרבוקה/ג׳מבה, קונגס, בונגוס, קחון | onsets + סיווג גוון | מחסנית התופים (`drumAcoustic`, ‏`beatTrack`, ‏grooves) | **סיווג מכה** (bass/tone/slap) מהמיקרופון. זו בעיית מדידה פתוחה |

### 3.3 טבלת הכלים

הטבלה ממוינת לפי **ערך חלקי עלות**. ‏✓ = קיים, ‏✗ = אין. ‏"Trinity J" = Trinity Jazz, ‏"ABRSM J" = ABRSM Jazz.

| # | כלי | ביקוש (ראיות) | תכנית לימודים | מה המיקרופון מודד ביושר | תווים | שימוש חוזר | עבודה חדשה | PD בארה״ב (לפני 1931) | עלות |
|---|---|---|---|---|---|---|---|---|---|
| 1 | **סקסופון אלט/טנור** | חיפושים ~110K לחודש [מקור חלש]; ‏OnePoll ארה״ב 2022: 17% "top to play"; ‏YouGov UK 2012: 6% (מקום 3) | ABRSM G1–8 ✓ (סילבוס 2026); ‏Trinity G1–8 ✓; ‏**Trinity J עד G8** ✓; ‏ABRSM J G1–5 | גובה (אלט בצליל D♭3–A5, בערך 139–880 Hz, בתוך ברירת המחדל); onsets; ויברטו; legato מול tonguing **רק עם מעטפת קצרה**. לא מודד: אצבוע, צבע צליל, subtone | ‏treble; ‏**E♭ ‏+9 / B♭ ‏+14**, ‏`fifths` | ‏SPEC-SAX: מחסנית התרגילים, ‏keyMatrix, 12 מפתחות, ליקים, מאמן יצירות | ‏`MonoProfile`, ‏`saxSource`, תצוגת written/concert, צליל הדגמה | ‏Klosé (המאה ה־19), ‏de Ville 1908, ‏Ferling (במקור לאבוב). **לא:** מהדורת Mule, ‏Lacour, ‏Rubank, ‏Niehaus | **L** בכלי הראשון (כולל הפלטפורמה). זהה לפי SPEC-SAX |
| 2 | **קונטרבס (arco + jazz pizz)** | נמוך כקורס עצמאי; גבוה **כחלק מהבס** (מי שמנגן בג׳אז) | ABRSM ו־Trinity G1–8 ✓ (קלאסי); **אין** ג׳אז מדורג בשום ועדה | גובה עד E1 ≈ 41 Hz ✓ (decimation קיים); cents ✓ (`goal.bass.cents`); **arco מול pizz מהמיקרופון: חלקי** | ‏bass + tenor; **צליל אוקטבה מתחת לכתוב** | **כבר קיים:** `drills/upright.ts` (שש משפחות `b-up-*`, ‏Simandl), דגימות upright | קידום ל"מצב upright" מלא בבס: מפת צירים, מבחן רמה, ספסל מהירות arco | ‏Simandl במקור, ‏Storch–Hrabe, ‏Bottesini. **לא:** Simandl בעריכת Zimmerman, ‏Ray Brown, ‏Rufus Reid | **S** |
| 3 | **חצוצרה (B♭)** | חיפושים ~90K [חלש]; סקרי הורים בארה״ב 13–14% [סותר/לא מאומת] | ABRSM ו־Trinity G1–8 ✓; ‏**ABRSM J רק G1–5**; ‏Trinity J לנשיפה ממתכת: ✗ | גובה (בצליל E3–B♭5, בערך 165–932 Hz) ✓; onsets ✓; שגיאות partial (אוקטבה או חמישית) נמדדות ✓; לא מודד: לשון, צבע, embouchure | ‏treble; ‏**B♭ ‏+2** | ‏`MonoProfile` אחרי סקסופון; ליקים; כל מחסנית הג׳אז | פרופיל; תוכן ג׳אז T6–8 שנכתוב בעצמנו (בלי ועדה); flexibility ו־lip slurs כמשפחה | ‏**Arban 1864** (המקור. מהדורת Carl Fischer מ־1936 **לא**), ‏Clarke 1912, ‏Kopprasch, ‏Concone; **Armstrong *50 Hot Choruses* 1927** (לפי SPEC-SAX, [לא מאומת כאן]) | **M** |
| 4 | **חליל** | ‏ABRSM 2024 (בריטניה, ילדים): **15%** (עלייה מ־7% ב־2014); 18% מהמורים מלמדים חליל (2014); חיפושים ~60K | ABRSM ו־Trinity G1–8 ✓; ‏**Trinity J עד G8** ✓; ‏ABRSM J G1–5 | גובה ✓, אבל **C4–C7 עד 2093 Hz, ולכן `maxHz` ≈ 2400** (צריך בדיקה); רעש נשיפה; ויברטו ✓ | ‏treble; לא טרנספוזיטיבי | ‏`MonoProfile` | הרחבת הגלאי למעלה; משפחות טון ונשימה (מה שנמדד: צליל מוחזק, יציבות) | ‏Altès, ‏Berbiguier, ‏Köhler, ‏Andersen, ‏**Taffanel–Gaubert 1923**. **לא:** Moyse 1934 | **M** |
| 5 | **כינור** | חיפושים ~110K; ‏OnePoll 19%; ‏ABRSM 2014: **12%** מהילדים ניגנו בכינור (7 בטופ 10) | ABRSM ו־Trinity Initial–G8 ✓; ‏RSL Classical ✓; ג׳אז: אין ועדה | גובה ✓ (‏**עד E7 ≈ 2637 Hz, ולכן `maxHz` ≈ 3000**); intonation הוא **הכישור הראשון**, והמיקרופון מודד אותו היטב; **double stops: כרומה, חלקי**; קשת (חלוקה, נקודת מגע): **לא נמדדת**, רק דרך onsets ודינמיקה | ‏treble; לא טרנספוזיטיבי | ‏`fretboard` (כיוון ✓), ‏`FIRST_POSITION`, ‏`doubleStopMatch`, ‏`MonoProfile` | פרופיל מונופוני + מצב double-stop; משפחות פוזיציה ו־shifting; מסך "מה לא נמדד" (קשת) | **הכי עשיר:** Wohlfahrt, ‏Kayser, ‏Kreutzer, ‏Mazas, ‏Ševčík 1881–1905. **לא:** Suzuki, ‏Galamian | **L** |
| 6 | קלרינט (B♭) | ‏YouGov UK 2012: 2%; 15% מהמורים (2014) | ABRSM ו־Trinity G1–8 ✓; ‏**Trinity J עד G8** ✓ | בצליל D3–B♭6, ‏**עד 1865 Hz**, ולכן `maxHz` ≈ 2000; register break ✓ (קפיצת דואודצימה כשגיאה) | ‏treble; ‏**B♭ ‏+2** | פרופיל סקסופון סופרן כמעט כמו שהוא | פרופיל; ויברטו "ללא" בקלאסי | ‏Klosé 1843, ‏Baermann op.63, ‏Rose. **לא:** Rubank (בערך 1933, [לא מאומת]), ‏Lacour | **S–M** (אחרי סקסופון וחליל) |
| 7 | טרומבון | ‏Rochut היה פופולרי מאוד בקרב מורים; בלי מספרי ביקוש | ABRSM ו־Trinity G1–8 ✓; ‏ABRSM J G1–5 | גובה (E2–F5) ✓; **glissando וסלייד**: ניקוי ה־glide של הגיטרה ✓ | ‏bass, ‏tenor; בבריטניה treble ב־B♭ בתזמורות כלי נשיפה (brass band) | ‏`MonoProfile`; מפתחות קיימים | משפחות פוזיציה (7 פוזיציות כמו "סריגים") | ‏Bordogni, ‏Kopprasch; ‏**Rochut ספר 1 (1928): PD** ([IMSLP]). ספרים 2–3 [לא מאומת] | **M** |
| 8 | צ׳לו | ‏YouGov UK 2012: 1%; ‏6% מהמורים | ABRSM ו־Trinity Initial–G8 ✓ | גובה C2–A5 ✓; שאר הנקודות כמו בכינור | ‏bass, **tenor**, ‏treble (✓ כולם) | פרופיל הכינור + `fretboard` (‏cello ✓) | פרופיל; פוזיציות ומצב אגודל | ‏Dotzauer, ‏Duport, ‏Popper op.73, ‏Lee, ‏Feuillard 1919 | **M** (אחרי כינור) |
| 9 | ויולה | נמוך (7% מהמורים) | ABRSM ו־Trinity G1–8 ✓ | כמו כינור | ‏**alto** ✓ + treble | פרופיל הכינור, כמעט כולו | בעיקר תוכן | ‏Campagnoli, ‏Bruni; טרנספוזיציה של Kreutzer ו־Kayser | **S** (אחרי כינור) |
| 10 | יוקללה | חיפושים ~110K; מכירות בארה״ב: 581K (2010) → מעל מיליון (2012); שימוש בכיתות 1% → 15% (Making Music 2021) | ‏**RSL Debut–8** ✓; ‏LCME G1–8 ✓; ‏AMEB (דרך RSL) | אקורדים (כרומה) ✓; strum ✓; מלודיה ✓ | טאב + treble | **כמעט כל מחסנית הגיטרה** | כיוון re-entrant בטבלה; תוכן (אקורדים, strum, chord-melody) | שיטות משנות ה־10 וה־20 [לא מאומת]. ספרי הבחינות מוגנים | **S** |
| 11 | ויברפון / מרימבה | נמוך; **אבל** מסלולים מדורגים מלאים: ABRSM (מ־2020), ‏Trinity, ‏AMEB | Tuned Percussion G1–8 ✓; ג׳אז ויברפון: שיטות בלבד | מלודיה מונופונית ✓ (דעיכה מהירה, onsets נקיים); 4 מקלות: כרומה, חלקי; sticking ✗ | ‏treble + bass (מרימבה) | **פריסת מקלדת**: קטלוג הפסנתר, ‏voicings, ‏Harris, ‏comping. דגימות ✓ | ספסל מהירות; מה שהמיקרופון לא רואה; פדל | מעט PD. ‏Goldenberg (1950) ו־Stone (1935) **מוגנים** | **M** |
| 12 | עוגב / Hammond / סינתיסייזר | ‏Trinity Electronic Keyboard ו־Organ G1–8; ‏RSL Keys | Trinity EK G1–8 ✓; ‏ABRSM Organ G1–8 ✓ (פדלים) | ‏MIDI ✓ | כמו פסנתר; עוגב: 3 חמשות | **משפחת `k-organ` כבר בקלידים**; דגימות organ ✓ | **לא קורס.** מצב או סגנון בתוך הקלידים | ‏Stainer *The Organ* (בערך 1877), ‏Lemmens 1862 [לא מאומת] | **S** (כמצב) |
| 13 | מנדולינה | נמוך | ‏MTB Pre–G8; ‏TLM G1–8 | כמו גיטרה; כיוון בקווינטות (כמו כינור) | טאב + treble | מחסנית הגיטרה + כיוון | תוכן | ‏Munier 1891, ‏Tocaben 1885, ‏Marchisio 1899 (IMSLP) | **S** (ערך נמוך) |
| 14 | אבוב, בסון, קרן, טובה | נמוך מאוד (YouGov: אבוב וטובה 0%) | ABRSM ו־Trinity G1–8 ✓; ג׳אז ✗ | טובה ובסון: נמוך ✓ (decimation); קרן: partials צפופים, חלקי | בסון: tenor; קרן ב־F ‏+7 | ‏`MonoProfile` | פרופילים; קהל קטן | ‏Ferling, ‏Barret, ‏Weissenborn, ‏Kopprasch, ‏Gallay | **M** כל אחד. **לא עכשיו** |
| 15 | כלי הקשה ביד / קחון | חיפושים לא נמדדו | **אין** ועדה מדורגת | זמן ✓; **סיווג מכה (bass/tone/slap): ✗**, בעיה פתוחה | תווים פשוטים | מחסנית התופים | מסווג גוון | אין קנון PD | **M–L**, ערך נמוך |
| 16 | אקורדיון, בנג׳ו | אקורדיון ~60K; בנג׳ו: אין נתון | אקורדיון: LCME בלבד; בנג׳ו: אין ועדה | אקורדיון: פוליפוני, ‏stradella לא נמדד | — | — | — | — | **לא** |

### 3.4 הערות ביקורתיות על הטבלה

1. **הקונטרבס הוא כבר חלק מהבס.** הוא לא קורס חדש. "רק התרגילים" כבר נבנו שם (‏`upright.ts`). מה שחסר הוא בדיוק האינטגרציה: צירים, מבחן רמה, ספסל arco ומסך פתיחה. זו הדגמה זולה לתזה: אם R1 ו־R3 עובדים, הקידום הזה יהיה כמעט כולו נתונים.
2. **הכינור הוא הביקוש הגבוה ביותר אחרי סקסופון, ובכל זאת הוא חמישי.**
   - המיצוב שלנו הוא ג׳אז, ואין שפה מדורגת לכינור ג׳אז.
   - הקשת לא נמדדת, והיא חצי מהכלי. ההבטחה ההוגנת היא "intonation, קצב ופוזיציות", לא "מורה לכינור".
   - Trala כבר שם.
   - **מנגד:** אוצר ה־PD לכינור הוא העשיר ביותר, ו־RSL Classical כולל כינור.
   - אם הבעלים יחליט שהקלאסי שווה לג׳אז, כינור עולה למקום 2.
3. **"משוב גובה" כבר לא מבדל.** ‏Tonestro מכסה חליל, סקסופון, קלרינט וחצוצרה עם גובה, קצב ו־intonation. היתרון שלנו בכלי נשיפה:
   - (א) 12 מפתחות ומפגש מפתח;
   - (ב) ג׳אז והאריס;
   - (ג) מבחן רמה, מסלול ותוכנית יומית;
   - (ד) מאמן יצירות.
   
   אם הכלי הראשון ייצא בלי (א)–(ב), אין לו סיבה להתקיים.
4. **מעל G5 בג׳אז אין ועדה לחצוצרה ולטרומבון.** כל T6–8 ג׳אזי יהיה "רצף פנימי" (כמו בפסנתר, SM §4.6), ולכן גם עבודת אימות. בחליל, קלרינט וסקסופון יש Trinity Jazz עד G8, עוגן חיצוני.
5. **יוקללה הוא ה"זול והפופולרי".** הוא כמעט כולו מחסנית הגיטרה, והביקוש גבוה. אבל הוא לא תואם את המיצוב. מקומו **כמצב בתוך קורס הגיטרה** ("Guitar · Ukulele"), כמו upright בבס, ולא כקורס עם מותג משלו. ההחלטה פתוחה (ש4).
6. **ויברפון הוא ההפתעה.** הפריסה שלו היא מקלדת, ולכן קטלוג הפסנתר (voicings, ‏Harris, ‏comping) **עובר כמעט כמו שהוא**. הדגימות כבר בבית, ויש מסלולי בחינה מלאים. החסם הוא הקהל הקטן והקלט: אין כמעט MIDI, ו־4 מקלות במיקרופון זה חלקי. מועמד טוב **אחרי** שכבת המדידה המונופונית.

### 3.5 סדר מומלץ

| שלב | מה | עלות | למה בסדר הזה |
|---|---|---|---|
| 0 | ‏**R3, ‏R1** (ו־R4/R5 בתוך הבנייה) | L | אחרת כל כלי מוסיף שכבה |
| 1 | **סקסופון אלט וטנור** (SPEC-SAX) | L | הכלי הראשון משלם על `MonoProfile`. התאמה מרבית למיצוב, Trinity Jazz עד G8, ביקוש גבוה |
| 2 | **קונטרבס כמצב בבס** | S | התוכן כבר קיים. מבחן אמיתי ל־R1/R3 |
| 3 | **חצוצרה** | M | אותו פרופיל עם פרמטרים אחרים. ג׳אז. הראשון שיראה כמה "רק תוכן" עולה באמת |
| 4 | **חליל** (ואחריו **קלרינט**) | M ‏(+S) | פותח את הטווח הגבוה של הגלאי. Trinity Jazz עד G8 לשניהם |
| 5 | **כינור** (ואחריו **צ׳לו, ויולה**) | L ‏(+M, +S) | הצד הקלאסי. ‏double stops ומסך "מה לא נמדד" |
| — | יוקללה (מצב בגיטרה), עוגב/Hammond (מצב בקלידים) | S כל אחד | הזדמנותי. אפשר בכל רגע אחרי R1 |
| אחר כך | טרומבון, ויברפון | M | — |
| לא עכשיו | אבוב, בסון, קרן, טובה, הקשה ביד, אקורדיון, בנג׳ו, מנדולינה | — | ביקוש נמוך, או בעיית מדידה פתוחה |

**תנאי לכל כלי:** נגן כיול עם ~20 הקלטות אמיתיות לכל משפחה, לפני הורדת ה־Beta. בלי נגן כזה, הכלי יוצא כ־Beta עם "רמז" במקום ציון. כך עשינו בגיטרה (ש2).

---

## חלק ג: צמיחה מעבר לכלים

| כיוון | התאמה למנועים הקיימים | התאמה למיצוב | הערכה |
|---|---|---|---|
| **ליבת "musicianship" משותפת לכל הכלים** | גבוהה מאוד. ‏`THEORY_SHARED_LESSONS` ו־`VOICE_SHARED_LESSONS` כבר משתפים צעדים בין קורסים. קורס Ear הוא הליבה בפועל | גבוהה | **לעשות, כשם ולא כקוד:** להציג ל־Ear "ליבת המוזיקאי" שכל קורס כלי מצביע עליה. רוב העבודה היא בהצגה, כמעט בלי מנוע |
| **נגינה עם להקה (play-along)** | גבוהה. ‏`band.ts`, ‏`bandTimeline.ts`, ‏`Drill.band` (סגנונות, ‏rests, ‏sections), ‏`fx.ts`, ‏mixer | גבוהה מאוד (ג׳אז, ‏trading 4s) | **הכי חזק:** לכלי נשיפה זה ה"להקה" שאין להם בבית. כל כלי חדש מקבל אותה בחינם, אם `Drill.band` עובר דרך הפרופיל |
| **אלתור בכל הכלים** | גבוהה. ‏`improvRules`, ‏`ruleCards`, ‏`lickImprov`, ‏`soloChorus`, ‏`improvCoach` הם גנריים על אירועי צליל | הליבה של המיצוב | חלק מכל קורס כלי, לא כיוון נפרד. **אזהרה:** ‏`LickInstrument` סגור, ולכן צריך R1 |
| **הכנה לבחינות תיאוריה** (ABRSM Theory G1–8, ‏Trinity) | גבוהה. מצב exam-prep של Ear (`examPrep`, ‏`bagrut.ts`) | בינונית־גבוהה (קלאסי) | **זול.** ‏`goal: 'exam'` כבר קיים. מיפוי תכני הבחינות ל־theory topics. לא לטעון "הכנה רשמית" בלי מיפוי מאומת |
| **מורה וסטודיו** | גבוהה (`Teacher*`, ‏`Class*`, ‏SPEC-TEACHER-CLASS v2, גנרי: 5 אזכורי קורס בלבד) | גבוהה. מורי כלי נשיפה וקשת **הם ערוץ ההפצה** לכלים החדשים | **חשוב לכלים החדשים:** תלמידי נשיפה וקשת לומדים כמעט תמיד עם מורה. מורה שמחלק תרגילי סקסופון הוא ערוץ הגדילה |
| **שירים מהקלטות של עצמי** (My song / Encore) | קיים (`mySong.ts`, ‏`voiceMySong.ts`, ‏`encore/*`). אבל טווחי ה־YIN קשיחים (38–300, ‏75–1000) | בינונית־גבוהה | ‏R2 נותן את זה לכל כלי מונופוני כמעט בחינם, דרך `profile.capture` |
| **הלחנה ועיבוד** | בינונית. ‏`reharm`, ‏`phrase studio` (רעיון), ‏`progPuzzle` | בינונית (עיבוד ג׳אז: כן; הלחנה כללית: רחוק) | צר: "עיבוד" = reharm, ‏voicings לסקציה (שתי חצוצרות וסקסופון), ‏chord-melody. **לא** מחולל הלחנה ([[no-claude-composed-music]]) |
| **נגישות** | ‏i18n קיים; קלט ידיים חופשיות ([[hands-free-practice]]); ניגודיות ([[readable-contrast]]) | ערכית, לא שיווקית | עבודה רוחבית: קורא מסך במסכי התרגיל, מצב עיוורון צבעים לפסי ה־cents, קצב איטי. לתכנן כ־audit, לא כקורס |
| **הרכבים ודואטים חברתיים** | ‏`socialRound`, ‏`courseSocial`, ליגות | בינונית | אחרי הלהקה. דואט אסינכרוני (קול אחד מוקלט) אפשרי עם `recCompare` |

**ההמלצה לצמיחה:**
1. **להקה לכל כלי**.
2. **מורה כערוץ לכלים החדשים**.
3. **ליבת musicianship כשם ל־Ear**.

שלושתם מגדילים את הערך של כל כלי שנוסיף, ולא מוסיפים קורס.

---

## 4. שאלות פתוחות לבעלים, עם המלצה

| # | שאלה | המלצה |
|---|---|---|
| ש1 | לעשות את R1 (רישום כלי וקורס) ואת R3 (מבחן התאמה) **לפני** בניית הסקסופון? זה דוחה את הסקסופון בכשלושה שבועות | **כן.** אחרת `'sax'` נכנס ל־25 unions, ל־55 בדיקות קידומת ול־8 חיפושי טבלה עם ברירת מחדל, ו־[[no-two-layers]] ידרוש ניקוי אחר כך, ביוקר |
| ש2 | מי מנגן ומקליט כיול לכלים שהבעלים לא מנגן בהם (סקסופון, חצוצרה, חליל, כינור)? | לגייס נגן אחד לכל כלי (תלמיד מתקדם או מורה), ~20 הקלטות לכל משפחה. עד אז Beta עם "רמז" ובלי ציון, כמו בגיטרה |
| ש3 | הקלאסי שווה לג׳אז במשקל? (משפיע על מקום הכינור) | להשאיר את הג׳אז ראשון (סקסופון, חצוצרה), ואת הכינור חמישי. אם התשובה "שווה", הכינור עולה למקום 2 |
| ש4 | יוקללה ועוגב/Hammond: קורסים, או **מצבים** בתוך גיטרה וקלידים? | **מצבים**, כמו upright בבס. זול, ולא מפזר את המותג |
| ש5 | הקונטרבס: מצב בבס או קורס נפרד? | מצב בבס, עם צירים ומבחן רמה משלו כשהמצב פעיל |
| ש6 | ‏`MonoProfile`: שכבת כלי (`engine/mono/`) שהקול הוא מופע שלה, ולא "הקול המורחב"? (לא משנה את SPEC-SAX, רק את הבעלות על המודול) | **כן.** ובשלב מאוחר יותר להעביר אליה גם את הבס במיקרופון, כך שיהיה מימוש מונופוני אחד |
| ש7 | צליל הדגמה לכלי החדשים: דגימות PD/CC0 של צליל בודד (sampler), או פסנתר בלבד? | דגימות CC0 של צליל בודד, עם רשומת זכויות לכל קובץ. **זו לא** מוזיקה שאני מלחין, ולכן [[no-claude-composed-music]] לא חל. צריך אישור להורדה |
| ש8 | ג׳אז T6–8 בחצוצרה ובטרומבון (אין ועדה): לבנות "רצף פנימי" כמו בפסנתר, או לעצור את הג׳אז ב־T5? | רצף פנימי, אבל רק על תוכן מאומת ([[only-verified-theory]]). רשימה מדויקת תישלח לבעלים לפני הבנייה |
| ש9 | להכריז בחנות "8 כלים" מוקדם (Beta), או להוסיף כלי רק כשהוא מלא? | רק מלא. כלי חצי־בנוי פוגע במיצוב "מתוחכם" יותר משחסרונו |
| ש10 | המשקלות בסעיף 3.1 (ביקוש 25, מיצוב 25, תכנית 15, מדידה 20, כיול 15): נכונים? | להשאיר. אם חשוב ביקוש מהיר, העלו את הביקוש ל־35, ואז יוקללה וכינור עולים |

---

## נספח א: מקורות (חלקים ב–ג)

**תכניות לימודים:**
- ABRSM נשיפה מעץ G1–8, סילבוס מ־1.1.2026: https://www.chimesmusic.com/latest/abrsm-woodwind-exams/ ; https://www.musicmark.org.uk/news/new-abrsm-woodwind-syllabuses-celebrate-music-from-across-the-globe/
- ABRSM נשיפה ממתכת G1–8 (מ־2023): https://www.chimesmusic.com/latest/abrsm-brass-exams/
- ABRSM כלי קשת Initial–G8 (מ־2024): https://secure.prestoclassical.co.uk/sheet-music/articles/5355--exam-materials-abrsm-new-bowed-string-syllabus
- Trinity, דרגות: https://trinitycollege.com/qualifications/music/grade-exams
  - נשיפה מעץ וג׳אז עד G8: https://www.trinitycollege.com/qualifications/music/grade-exams/woodwind
  - נשיפה ממתכת: https://www.trinitycollege.com/qualifications/music/grade-exams/brass
  - קשת: https://www.trinitycollege.com/qualifications/music/grade-exams/strings
- ABRSM Jazz, סקסופון וחצוצרה G1–5: https://www.chimesmusic.com/latest/abrsm-jazz-alto-saxophone-all-grades/ ; https://www.chimesmusic.com/latest/abrsm-jazz-trumpet-all-grades
- ABRSM Jazz Piano G6–8 (2026): https://pianodao.com/2026/01/30/abrsm-jazz-piano-solos/
- RSL/Rockschool (כולל יוקללה Debut–8): https://ameb.vic.edu.au/subjects/rockschool/ ; https://www.rslawards.com/rockschool/graded-exams/ukulele
- LCME: יוקללה 2023 https://lcme.uwl.ac.uk/media/qzyhfoue/ukulele-syllabus-2023.pdf ; אקורדיון https://lcme.uwl.ac.uk/our-exams/keyboard-organ-accordion/accordion/
- Trinity Electronic Keyboard & Organ: https://trinitycollege.com/qualifications/music/grade-exams/electronic-keyboard-organ
- כלי הקשה: Trinity https://www.trinitycollege.co.uk/qualifications/music/grade-exams/percussion/exams-at-a-glance ; ‏ABRSM 2020 https://musicteachermagazine.co.uk/content/features/new-abrsm-percussion-syllabus
- מנדולינה: MTB https://www.mtbexams.com/wp-content/uploads/2023/05/MTB-Mandolin-Grade-8-All-Files-V3.pdf ; ‏TLM https://tlm.org.uk/wp-content/uploads/2025/06/MANDOLIN.pdf

**PD:**
- Rochut ספר 1: https://imslp.org/wiki/120_Melodious_Etudes_(Rochut,_Joannes)
- Rubank (בערך 1933): https://digital.lib.umd.edu/scores/id/00002173
- מנדולינה: https://imslp.org/wiki/Complete_Method_for_the_Mandoline_(Tocaben,_Louis) ; https://imslp.org/wiki/Modern_Mandoline_Method_(Marchisio,_George_B.)
- Stainer: https://imslp.org/wiki/The_Organ_(Stainer,_John)
- Stone: https://en.wikipedia.org/wiki/George_Lawrence_Stone
- **אזהרה:** שנות פרסום של אטיודים שלא מופיעות כאן עם קישור הן מידיעה כללית, **[לא מאומת]**. כל פריט עובר את רשימת PD §6 לפני שנכנס.

**ביקוש:**
- ABRSM *Making Music* 2014 (נקרא ישירות מה־PDF): https://www.youthmusic.org.uk/sites/default/files/2014_Making_Music_web_version_0.pdf
  - איור 28, ילדים: מקלדת 30%, פסנתר 28%, חלילית 28%, גיטרה קלאסית 20%, מערכת תופים 14%, גיטרה חשמלית 13%, כינור 12%, חליל 7%.
  - איור 6, מורים: חליל 18%, כינור, קלרינט, חלילית ומקלדת 15% כל אחד, סקסופון 14%.
- ABRSM 2024, ילדים (חליל 15%): https://www.aol.com/fewer-children-ever-learning-recorder-232418356.html
- Making Music 2021, יוקללה בכיתות 1%→15%: https://www.pressreader.com/uk/the-herald-1130/20211130/281925956290737
- OnePoll/Guitar Center 2022: https://spokesman-recorder.com/2022/06/22/note-worthy-a-poll-has-revealed-the-top-ten-most-popular-instruments-to-play/ (גרסאות סותרות לחצוצרה: **[לא מאומת]**)
- YouGov UK 2012: https://yougov.com/en-gb/articles/4243-piano-most-popular ; ‏YouGov 2025: https://yougov.com/en-gb/articles/51268-how-many-britons-can-play-a-musical-instrument
- חיפושים חודשיים (מקור ושיטה חלשים): https://www.hypebot.com/hypebot/2024/07/most-popular-music-instruments-to-learn-in-the-us.html
- מכירות יוקללה (NAMM): https://money.cnn.com/2014/01/17/smallbusiness/ukulele-sales
- Fender, ‏90% נוטשים בשנה הראשונה: https://guitarworld.com/news/90-percent-of-new-guitarists-abandon-the-instrument-within-a-year-according-to-fender

**מתחרים:**
- Tonestro: https://apps.apple.com/us/app/tonestro-learn-to-play-music/id1365630760
- Trala: https://apps.apple.com/us/app/id1143205265
- Yousician: https://apps.apple.com/gb/app/yousician-learn-instruments/id959883039
- Melodics: https://support.melodics.com/en/articles/6782810-supported-instruments
- SmartMusic ו־Sight Reading Factory: **[לא מאומת]**

**לא נמצא:**
- מספרי נבחנים לפי כלי ב־ABRSM וב־Trinity (כנראה לא מתפרסמים, [לא מאומת]).
- נתוני מכירות לפי כלי ב־NAMM וב־Music Trades (מאחורי חומת תשלום).
- סילבוס ג׳אז מדורג לקונטרבס, לנשיפה ממתכת מעל G5, ולכלי קשת.

## נספח ב: איך נמדד חלק א

כל הפקודות רצו מ־`src/`, על `.ts` ו־`.tsx`:

- **השוואות למזהה קורס:**
  ```
  grep -rEn "(===|!==|==)\s*'(keys|guitar|bass|drums|voice|vocal|piano)'|'(…)'\s*(===|!==)|case '(…)'|includes\('(…)'\)"
  ```
- **טבלאות לפי קורס:** `grep -rn "Record<CourseId"`
- **unions מקומיים:** `grep -rnoE "type [A-Za-z]+ = '(keys|guitar|…)'( \| '[a-z]+')+"`
- **ברירות מחדל שקטות:** `grep -rnoE "\?\? '(piano|keys|ear)'"`. חיפושי טבלה בלבד: `grep -rnoE "\]\s*\?\? '(piano|keys|ear)'|\?\? COURSES\[0\]"`
- **בדיקות קידומת:** `grep -rnoE "startsWith\('(g|b|d|k|v|s)-'\)"`
- **churn (סעיף 1.6):**
  ```
  git log --no-merges -P -i --grep=<נושא> --numstat -- src
  ```
  בלי commits שהנושא שלהם מתחיל ב־`0.xx`, ממוין לפי תפקיד הקובץ.
