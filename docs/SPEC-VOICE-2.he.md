# SPEC-VOICE-2: קורס הקול, מפת כישורים אמיתית, תוכנית יומית גנרית ומאמן ברמת הפסנתר (v9)
Doc status: canonical — clean after review round 9; build in §7 order after the SUNG-TIME merge (2026-12-03)

טיוטה 9, 2026-12-03, נקייה אחרי סבב סקירה 9 (סעיף 10). נבדק מול `redesign-v2` ב־cfe0936b.

**מספרי שורות** בכל המסמך נכונים ל־cfe0936b, **ויש לעגן אותם מחדש אחרי מיזוג ענף ST** (סעיף 7). ההחלטות של הבעלים מ־2026-12-03 סגורות (סעיף 3.1) ולא נפתחות מחדש.

**קלט:** docs/AUDIT-VOICE-LADDER-2026-12.md (להלן AUD), docs/RESEARCH-VOICE-CURRICULA-2026-12.md (RES), docs/SPEC-SUNG-TIME.he.md (ST), docs/SPEC-SKILL-MAP.md (SM), docs/SPEC-DAILY-ALLOCATION.md (DA), docs/SPEC-PROGRESS-MODEL.md (PM), docs/RESEARCH-EXERCISE-GAPS-DRUMS-VOICE.md (GAP).

**יחס למסמכים אחרים:**
- **ST קובע** את הקליק, ההשתקה, מנוע החלונות, נקודת האפס ומסך התווים עם קו הקול. המסמך הזה בונה עליו. כשמשהו כאן נראה כסותר את ST, ST גובר.
  - **חריג אחד, מפורש:** סעיף 4.6.1 מתקן את ST §4.3 (החלון של כל צליל), **רק לרמות החדשות** שבסעיף 4.7.
- **המסמך הזה מתקן את** SM §2.5, §3.0 ו־§3.5 (ציר שביעי ומיפוי), ואת DA §3.3 (שורות הקול) ו־DA §4.2 rule 8 (מפת המשחקים בקול).
- **PM לא משתנה.** רמות התחום בקול מגיעות מ־`courseAreas('voice')` → `voiceRows` → `AreaRow.level` (progressView.ts:192, :158), כמו `instrumentRows` בכלים. אין שימוש ב־`areaLevels()` של stats.ts:853 (Elo, מסומנת למחיקה).
- **תוכניות הכלים לא משתנות** במסמך הזה (סעיף 4.4).

---

## 1. מטרות

1. **ציר שביעי בקול: Expression & control (הבעה ושליטה).** הציר כולל דינמיקה, שליטה בוויברטו, ארטיקולציה ונשימה, ונמדד במיקרופון בלבד. איכות צליל לא נמדדת.
2. **מפת הכישורים של הקול מודדת באמת.** לכל רמה, נושא ומשחק בקול יש דרגת תוכן (T0–T7) וציר. כל תחום מציג רמה.
3. **התוכנית היומית המונחית לפי חולשות** עובדת בקול באותו מנגנון כמו בפסנתר, בגיטרה ובבס.
4. **משוב ברמת מאמן הפסנתר:**
   - לכל צליל: מה שרתם לעומת מה שכתוב.
   - אבחון שחוזר על פני ניסיונות.
   - שורת טוני אחת עם מוקד אחד.
   - לולאה על מקום שנכשל.
   - שורת פרטים לשרת על כל ביצוע בזמן.
5. **תוכן:**
   - ממלאים חורים (הספירה בטבלה של 4.2): Time ב־T0–T2 (היום רק 2105 ב־T0 ו־1101 ב־T2, ואין T1), כניסה ל־Sight-reading ב־T1 (היום מתחילה ב־T2), עוד כניסה ל־Harmony ב־T2, ‏Harmony T3 (אין היום), ‏Improvisation T4 (אין היום) ו־T6 (רמה אחת).
   - הקצב למתחילים, היפוכי הסדר והרמות הדלות.
   - קריאה מהדף ב־12 רמות.
   - הרמוניה לפי שמיעה.
   - תרגילי ניואנסים.
6. **כל מה שמושר בזמן עובר דרך ST.**

## 2. המצב היום

| נושא | מה קורה | איפה |
|---|---|---|
| צירים | 6 צירים. `v-breath` ו־`v-vib` תחת Range. ‏`v-dyn` ו־`v-inflect` בלי ציר | axes.ts:79–85; SM §3.5 |
| `axisOfFamily` | נותן עדיפות ל־`LEVEL_HOME[levelId]`, אבל קוראי הקול לא מעבירים `levelId` | axes.ts:130; testPlacement.ts:74, :97, :140 |
| רמות תחום | `voiceRows` מחזירה `level: null`. "started" נקבע לפי כל רמה שעברה | progressView.ts:158–165 |
| דרגה | `vocalTierOf` היא ממוצע דירוגי הפריטים, ומחזירה null כשאין דירוג. בכלים, `levelTierOf` (testPlacement.ts:33–38) היא הכלל הזמני לפי דירוג המסלול | testPlacement.ts:58–66 |
| שער הדרגות של SM §4.1 | `SYLLABUS_REFS` ו־docs/AUDIT-CONTENT-TIERS.md עוד לא קיימים | SM §4.1 |
| מפת כישורים | רשימת המשפחות וכפתור "לתרגל" מוסתרים בקול | SkillMap.tsx:147, :168 |
| נושאים ומשחקים | אין להם ציר ואין דרגה. הם מזינים רק Elo | voiceFamilies.ts:715–780 |
| תוכנית יומית | `DA_COURSES` = keys, guitar, bass | dailyAllocation.ts:13 |
| | ל־`BASE` ול־`ORDER` אין שורת קול | dailyAllocation.ts:162–183 |
| | `daPlan` מחזירה null כשאין כלי מטריצה | dailyPlan.ts:236 |
| | `daLearner` קוראת את `sectionRanks` | dailyPlan.ts:121–123 |
| | המועמדים הם רק תאי `keyMatrix` | dailyPlan.ts:246 |
| | לכן בקול האימון היומי נבנה ב־workout2: חימום ועוד `weakestSkills` לפי Elo | workout.ts:45–49 |
| שורת פרטים | `o` הוא תמיד 1 בטעות אוקטבה, ו־`on` נמדד מהצליל המושר הראשון | Vocal.tsx:1140 |
| | VoiceTimed לא שולח שורה | AUD §4.2 |
| אבחון | המקרים הקוליים נמצאים בשלב 3 ולא נבנו | diagnose/cases.ts:75–77 |
| קריאה | `sightMelody` מייצר 6–8 צלילים, קפיצה עד סקסטה, ותמיד במשקל 4/4. בהערות בקוד מופיעים do/mi/sol/ti | vocal.ts:1100–1148 |
| הרמוניה | פריטי `harmony-line` קבועים | vocal.ts:960–962 |
| ScoreView | מצייר סימן מפתח, משקל, הפסקות וליגטורות. לא מצייר נקודות סטקטו, סימני דינמיקה או שלישונים | ScoreView.tsx:374–379 |
| ST | שלבים 1–3 על ענף שעוד לא מוזג. שלב 1 נבנה ב־d5cd8966, ב־worktree-agent-a94eda8d94fa45daf | git |
| שרשרת הליקים (F1.1) | **תוקן** | cfe0936b |

---

## 3. החלטות

### 3.1 החלטות הבעלים (2026-12-03, סגורות)

| # | החלטה |
|---|---|
| O1 | ציר שביעי, Expression & control. נשימה וויברטו יוצאים מ־Range. רק מדידה במיקרופון |
| O2 | לכל משפחה, רמה, נושא ומשחק יש דרגה וציר. התחומים מציגים רמה אמיתית. הרדאר והצירים מתוקנים |
| O3 | התוכנית היומית עובדת בקול דרך אותו מנגנון גנרי |
| O4 | משוב ברמת הפסנתר (4.5) |
| O5 | התוכן שבסעיף 4.7 |
| O6 | כל מה שמושר בזמן עובר דרך ST |

### 3.2 החלטות שהמסמך הזה מקבל

- **שם הציר:** `expression`, ובשם המוצג "Expression & control" (SM D10: בעברית מוצג השם באנגלית). ההגדרה בעברית: "הבעה ושליטה: דינמיקה, ויברטו, ארטיקולציה ונשימה, כפי שהמיקרופון מודד".
- **מדידה יחסית בלבד:**
  - כל מדד עוצמה הוא בדציבלים ביחס לזמר עצמו, באותו ביצוע (RES §3, [R5]).
  - ביצוע שבו בקרת ההגבר האוטומטית פעילה (`VocalTake.agc === true`, סעיף 5) לא נספר ב־Expression. הפריט נשאר זמין לתרגול.
- **ספים התחלתיים:** כל סף חדש הוא ערך התחלתי, ויכויל על שני חשבונות הכיול. מדדים ש־RES מסמן **[?]** משמשים לרמז בלבד, במשקל 0.
- **שורות טוני:** טוני אומר מה נמדד ומה היעד. הוא לא נותן עצה גופנית.
  - העברית מוצגת ככתב בלבד ולא מוקראת.
  - באנגלית אפשר להשמיע דרך `tts.speak`, כמו ב־Pieces.tsx:636.
- **סולם טמפו:** אין סולם טמפו במסלול `Vocal`. החלטת הבעלים ב־ST §4.1 ו־§7.1 עומדת: סולם רק בחזרות `srun`.
- **מה לא נכנס לכאן:**
  - מצב המתנה בשירה;
  - פיצול T7 (AUD F1.5);
  - תנועות, רגיסטרים ומילים;
  - קנונים (GAP V2 [?]).

---

## 4. התכנון לפי תחום

### 4.1 צירים ומיפוי (מתקן את SM §2.5 ו־§3.5)

| ציר | משפחות ראשיות | הערה |
|---|---|---|
| Pitch | v-first, v-pitch, v-scale, v-ear, v-barry, v-arp2, v-leaps | |
| Time | v-time | בתוספת 2105 (`LEVEL_HOME`) |
| Range & agility | v-range, v-agility, v-runs | **v-top:** מקבל ציר Range ודרגה (O2), אבל נשאר כיסוי בלבד ולא מדרג (SM-VOICE-1, voiceTop.ts:13) |
| **Expression & control** | v-breath, v-dyn, v-vib, v-inflect, **v-artic** (חדשה) | |
| Harmony | v-harmony, v-part | בתוספת 1201, 1202, 303, 304 ו־305 (`LEVEL_HOME`) |
| Sight-reading | v-sight, v-quick | |
| Improvisation | v-scat, v-scat2, v-impro, v-jazz1 | |
| Repertoire | v-songs, v-standards, v-style, v-pop | לא מדרג (SM D3) |

**`LEVEL_HOME` בקול.**
- **פורמט המפתח:** `vocal:<ref>`, כאשר `<ref>` הוא מספר הרמה בעשרוני, בלי אפסים מובילים. לדוגמה `'vocal:2105'`. זה בדיוק מזהה צעד הקול במסלול (path.ts:905).
- **`axisOfFamily(course, family, levelId)`** (axes.ts:130) לא משתנה.
- **כל קורא בקול מעביר `levelId`**, ו־`voiceAxisOf(ref)` = `axisOfFamily('voice', familyOfRef(ref).id, \`vocal:${ref}\`)`. הקוראים שמשתנים:
  - **testPlacement.ts:74 (`areaOfRung`):** מעביר `` `vocal:${x.rungs[i].level}` ``.
  - **testPlacement.ts:97:** `add(voiceAxisOf(ref), voiceTierOf(ref))` לכל ref.
  - **testPlacement.ts:140 (`startTierOf`):** מסנן את ה־refs שה־`voiceAxisOf` שלהם שווה ל־`area`, במקום לבדוק את ציר המשפחה.

| מפתח | למשפחה | למה |
|---|---|---|
| `vocal:2105` | v-time | AUD §5a: זה קצב, לא גובה |
| `vocal:1201`, `vocal:1202` | v-harmony | גובה מול אקורד שנשמע (SM §2.5) |
| `vocal:303`, `vocal:304`, `vocal:305` | v-harmony | פריטי harmony-hold |
| `vocal:501`–`vocal:504` | v-agility | קישוטים. ‏1801 ו־1802 (scoop/fall/bend/ghost) נשארים ב־Expression |

**חפיפה ברמה אחת:**
- פריטי `DYN` בתוך 501, 502 ו־504 נספרים בציר הראשי של הרמה בלבד (כמו SM §3.6).
- straight ו־staccato בתוך v-pitch נשארים ב־Pitch. סטקטו עם ניתוק שנמדד נמצא ב־v-artic.

**מדד משני חדש: תא הבעה** (מתקן את SM §3.0, באותה תבנית כמו Touch, SM D8):
- **מה נכנס:** ביצוע ממשפחה אחרת שהציון שלו כולל `dynamics`, `arc`, `accent`, `curve`, `straight`, `legato`, `detach` או `vibrato*`, כש־`agc !== true`.
- **מה הוא נותן:** תא מסוג (מדד × דרגת המארח, עד T3).
- **איפה הוא נספר:** ב־Expression בלבד, וכל ביצוע פעם אחת לפי `takeId`.

**Time משני** נשאר כמו ב־SM §3.5.

**נושאים, צעדים נמדדים ומשחקים** (`VOICE_STEP_AXIS`):

| צעד | ציר |
|---|---|
| `topic:song-sing:*`, `topic:sing-intervals:*`, `topic:audiation:*` | Pitch |
| `topic:sight-tap:*`, `topic:sight-modulate:*` | Sight-reading |
| `licks:voice:*` | Improvisation |
| `transcribe:voice:*` | Pitch |

**מפת המשחקים בקול** (מתקן את DA §4.2 rule 8; משחק לא מדרג, PM M6):

| משחק | ציר |
|---|---|
| flight, singback, singinterval, rush-interval | Pitch |
| **harmonyhold** | **Harmony** |
| runcatcher | Range & agility |

בלוק משחק מתארח רק במקטע של הציר שלו.

### 4.2 דרגות תוכן

**כלל זמני עד ששער SM §4.1 קיים.** `SYLLABUS_REFS` ו־AUDIT-CONTENT-TIERS עוד לא קיימים. עד אז הקול משתמש **רק בדרגות הזמניות האלה**, באותו כלל כמו הכלים:

```ts
// src/engine/voiceTier.ts
interface VoiceTierEntry { axis: VoiceAxisId; basis?: `syllabus:${string}`; proposal?: number; note?: string }
export const VOICE_TIER: Partial<Record<VoiceKey, VoiceTierEntry>>;
/** Never null. A verified syllabus basis → its tier; otherwise the interim rule: tierOfRating(path rating, 'voice'),
 *  the same rule as levelTierOf (testPlacement.ts:33–38). */
export function voiceTierOf(key: VoiceKey): number;
```

- **דירוג המסלול** של רמת קול (path.ts:903): `monotoneFamily(refs.map(n => min(PATH_CAP, LEVEL_PLACEMENT['vocal:'+n] ?? vocalItemsRating(n))))`. ‏`vocalItemsRating` (path.ts:912) = `voiceItemRating` של ממוצע הפריטים (levelPlacement.ts:167), ו־`monotoneFamily` (levelPlacement.ts:193) מרים כל רמה ל־15 לפחות מעל הקודמת במשפחה. **"גולמי"** כאן = הדירוג לפני `monotoneFamily`.
- **הסולם:** `tierOfRating(r, 'voice')` (drills/tiers.ts). קודם **grade** = ⌊(r−700)/90⌋, ואז grade → T (Debut→T0, G1→T1, G2–3→T2, G4→T3 … G8→T7). בפועל: ‏r < 790 → T0, < 880 → T1, < 1060 → T2, < 1150 → T3, < 1240 → T4, < 1330 → T5, < 1420 → T6, אחרת T7.
- **בסיס syllabus:** רק כשהמקור מאומת ב־RES או ב־GAP ([C1]). דרגה אחת לכל רמה: הדרגה הראשונה ש־RSL מונה אותה בה. המיפוי (PM §2.4): G1→T1, G2–3→T2, G4→T3, G5→T4, G6→T5, G7→T6, G8→T7.
- **`proposal`:** הדרגה שהמחבר מציע. נרשמת ולא נקראת עד שהבעלים חותם.
- **רמה חדשה מקבלת דירוג מפורש** בטבלה חדשה `VOICE2_PLACEMENT` (src/engine/voice2Placement.ts), שנוספת **בסוף** `PLACEMENT_TABLES` (levelPlacement.ts:186). הדירוג נבחר כך שהכלל הזמני נותן את ה־`proposal`, ו־`monotoneFamily` לא מרים אותו (V2-MAP-1, V2-MAP-2). ה־`difficulty` של הפריטים לא קובע את מקום הרמה.

**איך המספרים חושבו.** סקריפט שמאגד את `stepCatalogue()`, ‏`LEVEL_PLACEMENT`, ‏`monotoneFamily` ו־`tierOfRating` של cfe0936b עם esbuild, ומריץ את המשפחות בסדר של היום ובסדר החדש, עם הדירוגים המפורשים של הרמות החדשות. V2-MAP-2 מריץ את אותו חישוב בבדיקה.

**ערכים עם בסיס מאומת** (כל השאר `proposal` או כלל זמני):

| רמה | בסיס | דרגה | T | דירוג |
|---|---|---|---|---|
| 2407, 2431 | RSL [C1] | G1 | 1 | 820 |
| 2414 | RSL [C1] | G1 | 1 | 850 |
| 2405, 2415, 2432 | RSL [C1] | G2 | 2 | 940, 900, 900 |
| 2451 | RSL sight reading, "bars 7–8 improvised" [C1] | G4 | 3 | 1120 |
| 2452, 2455 | RSL, "as G4" [C1] | G5 | 4 | 1180, 1200 |

**לא בסיס מאומת (`proposal`):**
- **2001:** המקור היחיד הוא הערה בקוד (levelPlacement.ts:171). ‏`proposal: 2`. הדריסה `'vocal:2001': 980` נשארת, ולכן הכלל הזמני נותן T2 (980). בלי שינוי בפריטים. ‏2461 נמחקה (חופפת).
- **2423:** המקור [S14] לא מאומת. ‏`proposal: 3`, דירוג 1100.

**דרגות היום והסדר החדש** (דירוג גולמי → דירוג מסלול = T; ‏**!** = `monotoneFamily` מעביר את הרמה לדרגה גבוהה יותר):

| משפחה | היום | אחרי |
|---|---|---|
| v-ear | 1203 954=T2, 8 1181=T4, 1204 1019→1196=T4!, 1201 1084→1211=T4!, 1205 1376=T6, 1202 1402=T6, 1206 1322→1417=T6!, 1207 1428→1432=T7 | **1203, 1204, 1201, 8, 1206, 1205, 1202, 1207** = T2, T2, T3, T4, T5, T6, T6, T7. בלי הרמה. 1201 ו־1202 נספרים ב־Harmony ונשארים במקומם במסלול |
| v-range | 4 1051=T2, 6 1008→1066=T3!, 801 1084=T3 … | **6, 4, 801 …** = T2, T2, T3 … |
| v-time | 1101 986=T2, 1102 1116=T3, 1103 1214=T4, 1104 1311=T5, 1105 1344=T6, 9 1246→1359=T6!, 1108 … | **2411–2416, 1101, 1102, 1103, 9, 1104, 1105, 1108 …** = T0, T0, T1, T1, T2, T2, T2, T3, T4, **T5**, T5, T6, T6 … |
| v-agility | … 1606 1409=T6, 1607 1376→1424=T7! … | **1607 לפני 1606** = T6, T6 |
| v-first | 2101 560, 2102 630, 2103 700, 2104 740, 2105 780 = T0; 2106 820, 2107 870 = T1 | **2101, 2102, 2104, 2103, 2105, 2106, 2107.** הערך `'vocal:2104': 740` ב־audit7PlacementB.ts:11 (טבלה מאוחרת שגוברת) **משתנה ל־680**. ‏`'vocal:2103': 700` (levelPlacement.ts:176) לא נדרס בשום טבלה אחרת. במסלול: 560, 630, 680, 700, 780 = T0 |
| v-vib | 3 1051=T2, 10 1246=T5, 1001 1279=T5, 1002 1344=T6, 1004 1344→1359=T6 … | **3, 2408, 10, 1001, 2409, 1002, 1004, 11, 1003, 1005** = T2, **T4** (1180), T5, T5, **T5** (1300), T6 … |
| v-dyn | 901 1008=T2, 5 1149=T3, 902 1149→1164=T4!, 903 1214=T4, 904 1311=T5 | **2407, 2405, 901, 2406, 5, 902, 903, 904, 2410** = T1, T2, T2, T3 (1090), T3, T4, T4, T5, T5 (1320→1326) |
| v-sight | 401 943=T2, 402 1073=T3, 403 1203=T4, 404 1333=T6, 1903 1279→1348=T6!, 1901 1363=T6, 1904 1484=T7, 405 1506=T7, 1902 1521=T7 | **2431, 2433, 2432, 2434, 401, 402, 403, 2435, 2436, 1903, 2437, 2438, 404, 2439, 1901, 2440, 1904, 2441, 405, 1902** = T1, T1, T2, T2, T2, T3, T4, T4, T4, T5, T5, T5, T6, T6, T6, T6, T7, T7, T7, T7 |
| v-harmony | 201 999=T2, 202 1029=T2, 203 1181=T4, 204 1279=T5, 1701 … | **2421, 2422, 201, 202, 2423, 2424, 203, 204, 2425, 1701, 205, 1702, 1703** = T2, T2, T2, T2, T3, T4, T4, T5, T5, T6, T6, T7, T7 |
| v-impro | 2311 900=T2, 2312 1000=T2, 2313 1100=T3, 2314 1250=T5 | **2311, 2312, 2313, 2451, 2452, 2455, 2314, 2453, 2454** = T2, T2, T3, T3, T4, T4, T5, T6, T6 |

**sightGen 6–12 בתוך v-sight.** בסוף המשפחה (אחרי 405, 1506) `monotoneFamily` היה מרים את כולן ל־T7. לכן הן משולבות לפי הדרגה: gen 6–7 אחרי 403 (T4), ‏gen 8–9 אחרי 1903 (T5), ‏gen 10–11 סביב 1901 (T6), ‏gen 12 אחרי 1904 (T7). לא שיניתי דירוג של 404, 405, 1901 או 1904.

**כיסוי לפי ציר** (מספר רמות בכל דרגה, T0…T7):

| ציר | היום | אחרי |
|---|---|---|
| Pitch | 4 3 8 3 2 3 6 11 | 4 3 9 3 1 4 5 11 |
| Time | 1 0 1 1 1 1 4 6 | 3 2 3 1 1 2 3 6 |
| Range & agility | 0 0 1 4 1 5 1 15 | 0 0 2 3 1 5 2 14 |
| Expression | 1 0 4 2 3 4 5 2 (לפי המיפוי של 4.1) | 1 2 6 4 5 6 5 2 |
| Harmony | 0 0 2 0 2 2 4 6 | 0 0 4 2 2 3 4 6 |
| Sight-reading | 0 0 1 1 1 0 3 6 | 0 2 3 1 3 3 4 7 |
| Improvisation | 0 1 5 1 0 3 1 11 | 0 1 5 2 2 3 3 11 |

**הרמות שעדיין מורמות דרגה** (קיימות, לא בתחום המסמך, רשומות ב־`KNOWN_LIFTS` של V2-MAP-2): 902 (1149→1164), 1109 (1409→1424), 704 (1327→1359), 1511 (1419→1424), 1502 (1409→1439), 305 (1419→1443), ו־1601 (1474→1564, הרמה של 90).

**רמות דלות (AUD F1.4).**
- **אילו:** 4, 604, 605, 802, 803, 904, 1003, 1005, 1308, 1401, 1702, 1703, 2263, 2303, 2304, וכל רמות Stage C עם שני פריטים.
- **מה נוסף:** "חזרה במפתח אחר" עד 3 פריטים לפחות.
- **המזהים מפורשים** ולא מגיעים מ־`lv()` או מ־`L()`, שנותנים מזהה לפי מיקום (voiceFamilies.ts:18, vocal.ts:820):
  - הפונקציה `withRepeats(level, n)` רצה **אחרי** `lv()`.
  - לכל פריט בסיס `b` נוספים `{ ...b, id: \`${b.id}~k2\`, at: clamp(b.at + 0.12) }`, ו־`~k3` עם `at − 0.12`.
  - דוגמאות: `vf604-1~k2`, `v4-1~k2`.
  - המזהים הקיימים לא משתנים.
- **כלל המעבר ברמה כזו:** שני פריטים שונים נקיים לפחות.
- **שירים קבועים** (1308, 1401) מקבלים חזרה במפתח אחר בלבד.

**קצב למתחילים (AUD F1.2).** כלל קול בלבד, ב־`buildPath` (path.ts:1248):
- צעד `vocal:*` שגבוה ב־200 ומעלה מחציון צעדי הסולם ביחידה נדחה ליחידה הבאה.
- מתחת לדירוג 1100, ב־v-breath וב־v-scale רמה חדשה לכל היותר פעם בשתי יחידות.

### 4.3 רמות תחום אמיתיות

**`voiceRows`** (progressView.ts:158) נבנה כמו `instrumentRows`:
- **תרגילים:** `id = vocal:<ref>`, הדרגה מ־`voiceTierOf`, ו־`keys: 0`.
- **רשומות מעבר:** רשומה דביקה ב־`ax:voice:store`, עם `source: 'warm' | 'legacy'`.
- **סדר עדיפות** (החלטת הרכז, אין משתמשים פעילים מלבד הבעלים):
  1. **רשומה קיימת:** לא נמחקת ולא יורדת לעולם.
  2. **`legacy`:** כל ref שנמצא היום ב־`vocal.passed`, בפתיחה הראשונה אחרי השחרור, נרשם כמעבר דביק עם `source: 'legacy'`. הוא נספר בדרגה כמו כל מעבר.
  3. **מעכשיו (`warm`):** רמה שעוברת אחרי השחרור נרשמת רק כשהיא ב־`vocal.passed`, ובנוסף יש לה לפחות 2 ביצועים ב־2 ימים לפחות בתוך רצועת הסנטים ועם מעבר של הבודק (SM §4.4). ב־Expression הביצועים צריכים גם `agc !== true`.
- **מוצב (placed) אינו מעבר:** רמה שסומנה ע״י מבחן או ע״י המיגרציה (6.2) היא `placed`: מוצגת חלולה, פותחת את הבאה, ולעולם לא נרשמת כמעבר דביק `legacy` או `warm`.
- **הדרגה:** `axisRankStageA` ואחריו `instrumentAreaLevel`. אין יותר `interim`.
- **רמת הקורס:** הרוב מתוך 7 תחומים, או 6 כשהאלתור סגור.

#### 4.3.1 פתיחת רמות (מחליף את `voiceLevelUnlocked`, voiceFamilies.ts:578–585)

**היום יש שני כללים שעוקפים את סדר המשפחה:** `passed.includes(n - 1)` (לפי מספר), ו־`FORMER_REFS` (:572), שהכניסה הראשונה בו פתוחה תמיד (8, 9, 1601, 1301). עם המזהים החדשים זה שבור: 2404 פותחת את 2405 במשפחה אחרת, 2409 פותחת את 2410 בלי 904, 2422 פותחת את 2423 בלי 201–202, ו־2436 פותחת את 2437 בלי 1903.

**הכלל החדש, סדר המשפחה בלבד:**
```ts
/** done = vocal.passed ∪ the sticky passes in ax:voice:store ∪ voicePlaced(familyId, rows, legacy) (6.2).
 *  practised = the levels with a saved take (vocal.takes[].level) or a best of one of their items (vocal.best). */
export function voiceDone(familyId: string, p: Progress, starts: Starts): ReadonlySet<number>;
export function voicePractised(p: Progress): ReadonlySet<number>;
export function voiceLevelUnlocked(f: Pick<VoiceFamily, 'refs'>, n: number, done: ReadonlySet<number>, practised: ReadonlySet<number>): boolean;
// i <= 0 || done.has(n) || practised.has(n) || done.has(refs[i-1])
```
- **הכלל לפי מספר ו־`FORMER_REFS` נמחקים.** שום דבר שהושג לא הולך לאיבוד: רמה שעברה או מוצבת פתוחה תמיד (`done.has(n)`), גם כשהקודמת החדשה לה לא נעשתה. למשל 8 שעברה, אחרי 1201 בסדר החדש, או 1101 מוצבת אחרי 2416. ומעבר ומיקום פותחים את הבאה.
- **רמה שתורגלה נשארת פתוחה** (`practised.has(n)`, החלטת הרכז, [[never-lose-progress]]). **ההגדרה:** `n` ∈ `practised` אם (א) יש ב־`vocal.takes` ביצוע עם `level === n` (`VocalTake.level` הוא ה־ref, progress.ts:256; נקבע ב־Vocal.tsx:1127, ו־0 כשאין ref מספרי, שלא נספר), או (ב) לאחד הפריטים ברשימת הפריטים של הרמה (`vocalLevelByRef(n).items`) יש מפתח ב־`vocal.best` (progress.ts:263), **גם כשהערך 0**. ‏(ב) נבדק כי `takes` נחתך ל־400 האחרונים (progress.ts:1885).
  - **מה הסעיף מגן עליו,** אצל לומד שתרגל אותן: 1101 (אחרי 2416), ‏901 (אחרי 2405), ‏401 (אחרי 2434), ‏201 (אחרי 2422), ‏4 (אחרי 6), ‏1104 (אחרי 9), וגם 8, 9, 1601 ו־1301.
  - **לא מסונכרן:** `vocal` נשמר במכשיר בלבד (src/storage/sync.ts:115–117). מכשיר חדש לא רואה תרגול, ולכן שם הרמות האלה נפתחות לפי סדר המשפחה ולפי מה שמסונכרן (מקום, ‏`placedlv`, מעברים דביקים).
- **שינוי קצב מכוון, ללומד חדש:** 8, 9, 1601 ו־1301 כבר לא פתוחות מהיום הראשון. הן נפתחות כשהקודמת להן במשפחה עברה או מוצבת.
- **כל הקוראים** עוברים דרך `voiceDone`: Vocal.tsx:679 (הקורא היחיד היום), ‏`vocalSource` (4.4) ו־ladderFacts.ts:178–185.
- **מכשיר שמשך התחלה בלי `vocal.passed` מקומי** פותח את מה שמסונכרן: מקומות לפני ההתחלה, ‏`placedlv` והמעברים הדביקים ב־`ax:voice:store`. בעובדות המסונכרנות התוצאה זהה בכל מכשיר; תרגול, ‏`vocal.passed` ומעברי `warm` שעוד לא עלו נשארים במכשיר שלהם.
- **`ax:voice:store`** נקרא רק כשהוא קיים (נבנה בשלב 3). בשלב 2 `done` = `vocal.passed` ∪ מוצב.

**SkillMap:**
- **:147:** רשימת המשפחות מוצגת גם בקול.
- **:168:** "לתרגל" פותח את `Vocal` על הרמה הפתוחה הנמוכה ביותר של הציר, דרך שער ההצעה.

**הרדאר** מקבל 7 צירים.

**מבחן הרמה:** המקטעים לפי `voiceAxisOf`. ‏Expression מקבל 2–3 צעדים.

### 4.4 התוכנית היומית: תיקון גנרי (O3)

**למה היא לא עובדת בקול** (סעיף 2): השער `DA_COURSES`, השער של כלי המטריצה, שורות `BASE`/`ORDER`, `daLearner` שקוראת את `sectionRanks`, ומקור מועמדים יחיד (`keyMatrix`).

**התיקון: מקור מועמדים לכל קורס.** ‏`DaSource`, ‏`matrixSource` ו־`vocalSource` נכתבים **ב־src/ui/dailyPlan.ts**, ליד `daPlan` ו־`daLearner`. אף קובץ לא זז.

```ts
interface DaSource {
  course: CourseId;
  areaTiers(): Record<string, number | null>;   // matrix: today's sectionRanks (dailyPlan.ts:121–123), unchanged; voice: voiceRows → AreaRow.level
  candidates(): CandCell[];
  hostOf(axis: string): AxisHost;               // the existing type, dailyAllocation.ts:145; no new values
  coverable(axis: string, host: AxisHost): boolean;
  learner(): OfferLearner;
  warmAxis: string[];                            // voice: ['range'] only
  segmentTarget(axis: string, picked: string[]): BlockTarget;
  warmTarget(picked: string[]): BlockTarget;
  input(ctx): boolean;
}
```

- **`AxisHost` לא משתנה** (`'matrix' | 'improv' | 'repertoire' | 'sight' | 'family'`, dailyAllocation.ts:145). המיפוי המפורש:
  - **`matrixSource.hostOf`** = `hostOf` של היום (dailyAllocation.ts:184), אותו ערך לכל ציר: ‏`'matrix'` → תאי `keyMatrix`, ‏`'family'` (time, tone) → מנה ממשפחה, ‏`'sight'`, ‏`'improv'`, ‏`'repertoire'` כמו היום.
  - **`vocalSource.hostOf`:** ‏Pitch, Range, Expression, Harmony → `'matrix'`, ופירושו "תאים מ־`vocalSource.candidates()`". ‏Time → `'matrix'` (לא `'family'`: רמות v-time הן תאים). ‏Sight-reading → `'sight'`. ‏Improvisation → `'improv'`. ‏Repertoire → `'repertoire'`.
  - כך `'matrix'` פירושו "תאים מהמקור של הקורס", ותוכניות הכלים זהות (V2-DA-1).
- **איך ה־host מגיע למתכנן.** היום `AxisDef.host` נקבע בתוך `axesOf` מ־`hostOf` של המודול (dailyAllocation.ts:184, :200), כך שבקול `time` היה מקבל `'family'`, ש־`coverable` מחשיב כלא ניתן לכיסוי (dailyPlan.ts:273–279). התיקון:
  - **החתימה:** `axesOf(course, main, also = [], hostOf: (id: string) => AxisHost = defaultHostOf)`. ‏`defaultHostOf` הוא `hostOf` של היום, בלי שינוי. ‏`daPlan` מעבירה `source.hostOf`.
  - **`coverable`** (dailyPlan.ts:273–279) ו**ענפי היעד** של `'sight'`, ‏`'improv'` ו־`'repertoire'` (dailyPlan.ts:339–345) עוברים ל־`matrixSource.coverable` ול־`matrixSource.segmentTarget`, **מילה במילה**. ‏`daPlan` קוראת רק `source.coverable` ו־`source.segmentTarget`.
  - **`vocalSource`, לפי host:**

| host | צירים | המשפחות שהוא משרת | `coverable` | `segmentTarget` |
|---|---|---|---|---|
| `'matrix'` | pitch, time, range, expression, harmony | לפי `voiceAxisOf` | יש מועמד בציר עם `offered`, בלי `cool`, ‏`s < 2` (כמו היום) | `{ kind: 'vocal', axis, refs: picked }` |
| `'sight'` | reading | **v-sight**; ‏v-quick רק כשהיא הרמה הפתוחה (T7) | יש רמה פתוחה ומוצעת ב־v-sight או ב־v-quick | `{ kind: 'vocal', axis: 'reading', refs: [הרמה הפתוחה הנמוכה] }` |
| `'improv'` | improv | **v-impro, v-scat, v-jazz1**; ‏v-scat2 ב־T7 | הציר פתוח (`gated`, axes.ts:81) ויש רמה פתוחה ומוצעת | `{ kind: 'vocal', axis: 'improv', refs: [...] }`. לא `kind: 'improv'` של הכלים |
| `'repertoire'` | repertoire | v-songs, v-standards, v-pop, v-style | יש שיר שעבר ושמגיע לחזרה | `{ kind: 'vocal', axis: 'repertoire', refs: [השירים שמגיעים] }` |

  - בקול אין `'family'` ואין מנת קריאה (`sightForToday`, ‏`READING_FAMILY`).
- **`matrixSource`:** הקוד מ־dailyPlan.ts:233–380 עובר אליו **בלי שינוי התנהגות**. הוא ממשיך לקרוא את `sectionRanks` עד שינוי נפרד. V2-DA-1 בודק שתוכניות הכלים זהות.
- **`vocalSource`:**
  - **רמות התחום:** `courseAreas('voice', src)` → `voiceRows` → `AreaRow.level` (progressView.ts:192, :158; 4.3). לא `areaLevels()` (stats.ts:853, ‏Elo, למחיקה).
  - **המועמדים:** תא לכל רמה פתוחה לפי `voiceLevelUnlocked(f, n, voiceDone(...))` (4.3.1), עם `key = vocal:<ref>`, `axis = voiceAxisOf(ref)`, ‏`root = −1`. אחרת זמר שהוצב ברמה 5 מקבל את רמה 1.
  - **`CandCell.placed`** (השדה הקיים, dailyAllocation.ts:242–243) = true לרמה מוצבת שלא עברה. כך היא נספרת כמכוסה ולא נבחרת ראשונה.
  - **המצב (`s`):** מ־`vocal.passed`, מהמעברים הדביקים ומהביצועים. ‏`due` מתור החזרות.
  - **שער ההצעה:** `canOffer({ kind: 'vocal', ref }, vocalSource.learner())` (gate.ts:37).
- **`OfferLearner` של הקול** (gate.ts:50–64; ‏`canOffer` קורא `tierOf`, ‏`areaOf` ו־`areas[area].ceiling`, gate.ts:188–193):
  - **`tierOf(it)`:** ‏`it.kind === 'vocal'` → `voiceTierOf('vocal:' + it.ref)`; אחרת 0, כמו פריט שאינו rung בכלים (dailyPlan.ts:150).
  - **`areaOf(it)`:** ‏`'vocal'` → `voiceAxisOf(it.ref)`; אחרת `''` (בלי תקרה, כמו בכלים).
  - **`areas[axis]`:** ‏`{ level: AreaRow.level, placed: AreaRow.placed, ceiling }` לכל אחד מ־8 הצירים.
  - **התקרה, אותו כלל כמו בכלים** (dailyPlan.ts:139, ‏`ceiling: opts.tier`, ו־`matrixTierOf`, todayTech.ts:46): ערך אחד לכל הקורס. הדרגה הנמדדת של הקורס (רמת הקורס של 4.3) אם יש; אחרת דרגה קודמת מ־`placedTier` או מהדיווח העצמי, כמו `priorTier`.
  - **`chainOf`:** חסר. השרשרת נאכפת ע״י המועמדים: רק רמות ש־`voiceLevelUnlocked` פותחת לפי סדר המשפחה (4.3.1). זה נכון רק אחרי מחיקת הכלל לפי מספר ו־`FORMER_REFS`; V2-UNLOCK-1 בודק את זה.
  - `items`, ‏`ticked`, ‏`available`, ‏`memo` כמו ב־`daLearner`.
- **`pickCells`:** כש־`root < 0` אין העדפה למפתח השבוע. זה השינוי היחיד בה.
- **יעד בלוק:** `{ kind: 'vocal'; axis?: string; refs?: number[]; warm?: true }`.
- **`DA_COURSES`:** נוסף `voice`.

**החימום** (DA rule 1 ו־Q19, בלי שינוי):
- פריטי Range, שנחצבים מהמקטע של Range. הדקות נזקפות ל־Range.
- פריטי נשימה יכולים להופיע בחימום, אבל נזקפים ל־Range, כמו היום.
- כלל המינימום של Range, max(3, חימום + 1), לא משתנה.

**שורות הקול ב־`BASE`** (מתקן את DA §3.3):

| סגנון | Pitch | Time | Range | Expression | Harmony | Sight | Improv | Rep |
|---|---|---|---|---|---|---|---|---|
| Jazz | 24 | 8 | 14 | 8 | 12 | 14 | 20 | – |
| Pop / rock | 30 | 12 | 18 | 8 | 12 | 12 | 8 | – |
| Classical | 28 | 6 | 18 | 10 | 12 | 20 | – | 6 |

- **Expression הוא מקטע משלו,** מתארח ב־`cells`, עם מינימום של 3 דקות.
- **Range** שומר את רוב החלק הקודם שלו, כי החימום שלו נחצב ממנו.
- **תנאי מוקדם לחלוקה:** הרצה חוזרת של רתמת DA (`ledger15.mjs`, ו־`run10.mjs` לקביעות; DA-COV-1…5, DA-SHAPE-2) עם 7 צירים, לפני שבלוק הקול עולה. אם הקביעה של ה־1× לא מחזיקה, מתקנים את DA §5.1 ואת החלוקה, לא את המנגנון.
- **בלי מיקרופון:** `daPlan` מחזירה null, ומוצגת "לא נמדד בלי מיקרופון".

### 4.5 משוב המאמן (O4)

**הנתונים** מגיעים ממנוע החלונות של ST (§12.3, §13.2, §15.1, §16.3), ובחלונות החדשים של 4.6.1.

**4.5.1 לכל צליל** (`noteVerdict`, `src/engine/voiceNotes.ts`):

| ערך | מתי |
|---|---|
| `ok` | פגיעה בגובה, ובזמן או מוקדם |
| `sharp` / `flat` | בחלון, אבל מחוץ לרצועת המעבר |
| `octave+` / `octave-` | פגיעה רק עם `octaveFree`. הכיוון לפי האוקטבה |
| `late` / `early` | הגובה נכון, הזמן `late` (או `early` שנספר בזמן) |
| `short` | צליל של פעמה ומעלה, שהמסגרות בתוך הרצועה נגמרו בו לפני 70% מהחלון |
| `joined` | צליל חוזר בלי התחלה חדשה (ST §12.4) |
| `missed` | לא עומד בכלל הקול של החלון |

- **תצוגה:** הסימונים של ST §4.6.
- **הקשה על תו** פותחת שורה אחת: "צליל 3: ‎+35¢ · מאוחר 140 מ״ש".
- **ציון מרווחים:** Δ(מושר) − Δ(כתוב), לתצוגה בלבד.

**4.5.2 אבחון בביצוע** (`sung-octave`, `sung-interval`, `sung-start`; cases.ts:75–77; עם שער ביטחון לפי SPEC-DIAGNOSTIC-FEEDBACK):
- קודם רצים בצל. אחרי בדיקה עוברים ל־`LINE_LIVE`.
- שורה אחת, ו־"Why?" רק בטעות.

**4.5.3 אבחון על פני ניסיונות** (`voiceTrend.ts`):
- **הקלט:** עד 8 שורות אחרונות של הפריט או המשפחה, מ־`toneturn.voiceTrend.v1`.
- **דפוס נחשב** רק כשהוא מופיע ב־2 מתוך 3 הניסיונות האחרונים, ובשלושה צלילים לפחות.

| דפוס | תנאי | עדיפות |
|---|---|---|
| `late-entry` | הצליל הראשון `late` | 1 |
| `octave` / `interval` | המקרים מ־4.5.2 חוזרים | 1 |
| `behind-click` | ממוצע `onsetMs` גדול מ־60 מ״ש (בערך מוחלט) | 2 |
| `rearticulate` | `joined` | 2 |
| `leap-small` | בקפיצות של קוורטה ומעלה, שגיאת המרווח ≤ −40¢ | 3 |
| `high-flat` | מעל 0.75 מהמנעד, `cents` ≤ −25, ושאר הצלילים בתוך הרצועה | 3 |
| `drift` | `tuneDrift` גדל לאורך המשפט | 3 |
| `short-holds` | `short` על צלילים ארוכים | 4 |

**4.5.4 טוני: מוקד אחד.** שורה אחת. הבחירה: הדפוס בעדיפות הגבוהה ביותר; אם אין, הצליל הגרוע בביצוע; אם הביצוע עבר, מילה קצרה.

| מוקד | he | en |
|---|---|---|
| late-entry | "נכנסתם מאוחר. הצליל הראשון על פעמה {b} של תיבה 1." ‏{b} נלקח מהתווים, ומתחשב בהקדמה (anacrusis) ובמשקל | "Late in. The first note is on beat {b} of bar 1." |
| behind-click | "כל הקו מאחורי הקליק. שירו עליו." | "The whole line trails the click. Sit on it." |
| rearticulate | "הצלילים החוזרים התחברו. התחלה חדשה לכל אחד." | "Repeated notes ran together. Start each one again." |
| leap-small | "הקפיצות למעלה יוצאות קטנות. כוונו גבוה יותר." | "Upward leaps come out small. Aim higher." |
| high-flat | "הצלילים הגבוהים נמוכים מעט." | "The high notes sit a little flat." |

עמוד השער הקיים (`taskBrief.ts`) הוא התדריך.

**4.5.5 לולאה על מקום שנכשל.** בלי סולם טמפו ובלי שלב רובטו (ST §4.1, §7.1).
- **למה 90% מותר:** זו האטה חד־פעמית לתרגול, לא סולם. אין מדרגה שנשמרת, אין עלייה או ירידה, וביצועי הלולאה לא נספרים. הרשת המואטת נבנית בכלל של ST §4.1 (`seqPulse`). התקדים: הלולאה הקיימת ב־0.9 ב־VoiceTimed.tsx:432–434.
- **מתי:** אחרי ביצוע שלא עבר, במנגינה, בקריאה או בשיר של 8 צלילים ומעלה, שיש בו צליל `missed`, `sharp`, `flat`, `late` או `joined`.
- **מה:** הלולאה מתחילה מעצמה, על 2–4 צלילים סביב הצליל הגרוע או על התיבה שלו, ב־90% מהטמפו, עד 3 פעמים. אחריה הקו המלא ב־100%.
- **השורה:** "המקום: תיבה 2, קצת לאט יותר." עם כפתור "דלגו".
- **ספירה:** ביצועי לולאה לא נספרים למעבר, לדרגה או לחזרות (כמו ST §16.1).
- **שירים:** הלולאה הקיימת (VoiceTimed.tsx:432) בוחרת את המשפט לפי פרטי הצלילים.

**4.5.6 שורת פרטים לכל ביצוע בזמן** (הרחבה של `SungCtx`, takeDetail.ts:315):
- **`form`:** נוספים `'time' | 'song' | 'scat'`.
- **לכל צליל:**
  - `on` ביחס לרשת (אפס לפי ST §13.1).
  - `o` חתום (מתקן את Vocal.tsx:1140).
  - `v` = `noteVerdict`.
  - שדות חדשים: `db` (ההפרש מהחציון) ו־`h` (החלק שהוחזק).
- **ברמת הביצוע:** `m` (המדדים), `seed`, `key`, `agc`, `loop`, `focus`.
- **VoiceTimed:**
  - **`time`:** כל התחלה, עם `t = null` ו־`on`.
  - **`song`:** שורה לכל משפט (`<itemId>#p<i>`) ושורת סיכום.
  - **`scat`:** שורה לכל כורוס, עם ספירת בדיקות צלילי האקורד לכל מצב.
- **גודל:** בתוך `DETAIL_MAX_CHARS` ו־`MAX_SUNG_NOTES`, דרך `capDetail`.

### 4.6 זמן: הכול דרך ST (O6)

| מסלול | מה חל |
|---|---|
| `Vocal`, סוגים עם רשת | ST במלואו (§4.2–§4.6, §12–§18) |
| `harmony-line` קיים | קליק `tick` ורשת. מנוע החלונות קובע פגיעה ומצייר. הזמן לא נכנס לציון (ST §16.3) |
| רמות חדשות (4.7) | ST, ובנוסף החלונות של 4.6.1. הזמן נכנס לציון |
| הקול השני | ברמקול דרך `BleedGate`, כמו v-part (ST §4.4.3, §18.2) |
| VoiceTimed `time` | הקליק, ההשתקה והאפס של ST. ההתחלה נמדדת לפי עליית `rms`, ומסגרות מושתקות לא נחשבות. הזמן: max(120 מ״ש, ⅓ פעמה) |
| VoiceTimed `song` / `scat` | הקליק, ההשתקה, האפס והחלונות של ST. הלהקה ברמקול: Q1 |
| לא חל | `q.play`, ושעון פנימי עם שקט מכוון (ST §5) |

#### 4.6.1 חלונות ברמות החדשות (מתקן את ST §4.3, רק לרמות 2401–2455)

| מקרה | כלל |
|---|---|
| צליל ואחריו הפסקה | החלון נגמר בסוף הכתוב של הצליל, לא בתחילת הצליל הבא. ההפסקה לא נבדקת |
| צלילים בליגטורה | חלון אחד, מתחילת הראשון ועד סוף האחרון |
| 6/8 ושלישונים | החלונות מחושבים מהערכים הכתובים: שמינית ב־6/8, או ⅓ פעמה בשלישון. ‏max(120 מ״ש, ⅓ פעמה) נמדד לפי הפעמה הכתובה (בשמינית מנוקדת ב־6/8) |
| רמות סטקטו (2401–2404, וחלקי הסטקטו ב־2404) | במקום "35% מהחלון מושר": **15%–50% מה־IOI מושר, בתוך הרצועה.** כך סטקטו חד עובר. פער נספר רק על מסגרות לא קוליות ולא מושתקות (מסגרת מושתקת היא "לא ידוע") |

כל שאר הכללים של ST §4.3 ו־§12.4 חלים כמו שהם.

### 4.7 תוכן

**כללים לכל התוכן החדש:**
- מזהים חדשים בלבד, בטווח 2401–2455.
- חומר מחולל בלבד, בסגנון `sightMelody` (`sightLineOk`).
- בלי דוגמאות מועתקות ובלי מוזיקה שהלחנתי.
- אותיות או דרגות סולם בלבד. ההערות ב־vocal.ts:1100–1106 נכתבות מחדש כדרגות 1/3/5/7.
- כל תרגיל במסך אחד, עם עמוד שער קיים.

**הדרגות:** עמודת "T" היא `proposal` (4.2), חוץ מהערכים שבטבלת "בסיס מאומת". המספר בסוגריים הוא הדירוג ב־`VOICE2_PLACEMENT`; כולם נבדקו בסקריפט של 4.2, ואף אחד לא מורם ע״י `monotoneFamily` (חוץ מ־2410, ‏1320→1326, באותה דרגה).

#### 4.7.1 Expression & control

| ref | משפחה, מיקום | תרגיל | מדידה (התחלתית) | T |
|---|---|---|---|---|
| 2401 | v-artic 1 | סטקטו על צליל אחד, 4 צלילים | 4.6.1 סטקטו + ST | 1 (840) |
| 2407 | v-dyn 1 | 4 תיבות מהדף, עם שינוי דינמיקה כתוב אחד | `gradeSight`, ובנוסף הפרש חציון dB בין התיבות ≥ 6 | 1 (820), G1 |
| 2402 | v-artic 2 | סטקטו על סולם של 5 צלילים, עולה ויורד | 4.6.1 סטקטו | 2 (920) |
| 2405 | v-dyn 2 | קרשנדו ודימינואנדו בלי לעלות או לרדת בגובה | טווח ≥ 8 dB, וחמישית אחרונה בתוך הרצועה. ‏¢/dB **[?]** משמש לרמז בלבד | 2 (940), G2 |
| 2403 | v-artic 3 | סטקטו על 1‑3‑5‑8‑5‑3‑1 | 4.6.1 סטקטו | 3 (1080) |
| 2406 | v-dyn, אחרי 901 | pp מול mf שלכם (צליל ייחוס ואחריו pp) | ≥ 10 dB מתחת לייחוס, יציבות ≤ 12¢, בלי נפילות | 3 (1090) |
| 2404 | v-artic 4 | תיבת לגאטו ואחריה תיבת סטקטו | לגאטו: בלי פער ≥ 80 מ״ש ובלי צניחה > 6 dB; סטקטו: 4.6.1 | 4 (1170) |
| 2408 | v-vib, אחרי 3 ולפני 10 | pp ישר, ובקרשנדו נפתח ויברטו | ויברטו אחרי הסימן, עלייה ≥ 6 dB, רוחב בטווח `EXTENT_BAND` | 4 (1180) |
| 2409 | v-vib, אחרי 1001 ולפני 1002 | ויברטו נשמר בדימינואנדו | קצב ±0.5 Hz בכל שליש, ירידת רוחב < 40%, ירידה ≥ 6 dB | 5 (1300) |
| 2410 | v-dyn, סוף | pp גבוה, 0.8–0.95 מהמנעד | כמו 2406, ובנוסף `breakOf` = 0 | 5 (1320) |

הסדר החדש: v-artic ‏2401–2404; ‏v-dyn ו־v-vib לפי הטבלה של 4.2.

**ScoreView** מקבל `Piece.marks`: נקודות סטקטו, אותיות דינמיקה וסימני הגברה והחלשה.

#### 4.7.2 Time ב־T0–T2 (v-time, לפני 1101, שהיא T2)

| ref | תרגיל | T |
|---|---|---|
| 2411 | צליל אחד, שלמים וחצאים על הקליק, ♩=60 | 0 (720) |
| 2412 | הד מדובר על "דה" של תיבה אחת (GAP V9, Stoloff) | 0 (760) |
| 2105 | שירת קצב בחזרה (`LEVEL_HOME`; נשארת ב־v-first) | 0, זמני (780) |
| 2413 | סקאט מדובר, שאלה ותשובה של 2 תיבות, עם שמיניות (GAP V9) | 1 (820) |
| 2414 | צליל אחד עם הפסקות רבע, ♩=70–80 | 1 (850), G1 |
| 2415 | הד של 2 תיבות: שמיניות, הפסקות, ליגטורה | 2 (900), G2 |
| 2416 | צליל אחד, קליק על 2 ו־4 | 2 (950) |

כולם רצים ב־VoiceTimed, לפי 4.6.

#### 4.7.3 Sight-reading

**כניסה:**

| ref | תרגיל | T |
|---|---|---|
| 2431 | 4 תיבות 4/4, שלמים, חצאים ורבעים, צעדים בתוך טרצה גדולה, מתחיל בטוניקה, ♩=70 | 1 (820), G1 |
| 2433 | קריאת קצב על צליל אחד, אותם ערכים (GAP V6) | 1 (840) |
| 2432 | כמו 2431, ובנוסף הפסקות, שמיניות ומנעד עד קווינטה | 2 (900), G2 |
| 2434 | קריאת קצב עם הפסקות, שמיניות וליגטורות | 2 (920) |

**`sightGen` 6–12** (RES #1; סדר Ottman [C4]):

| ref | gen | מקום ב־v-sight | מה נוסף | T |
|---|---|---|---|---|
| 2435 | 6 | אחרי 403 | 4 תיבות, הפסקות וליגטורות, 3/4 | 4 (1210) |
| 2436 | 7 | אחרי 2435 | 6/8 | 4 (1225) |
| 2437 | 8 | אחרי 1903 | קפיצות ב־V ו־V7, ספטימות | 5 (1290) |
| 2438 | 9 | אחרי 2437 | סינקופה ושלישונים | 5 (1310) |
| 2439 | 10 | אחרי 404 | 8 תיבות, עד אוקטבה | 6 (1350) |
| 2440 | 11 | אחרי 1901 | שכנים כרומטיים, מודולציה ל־V או למקבילה | 6 (1390) |
| 2441 | 12 | אחרי 1904 | מודוסים מעל צליל ממושך | 7 (1490) |

- **מפתחות:** מרמה 6 נכתב סימן המפתח של טוניקה שמוגרלת מכל 12 המפתחות (`Piece.fifths`).
- **ScoreView** מקבל שלישונים (`VF.Tuplet`).
- **חדשנות:** זרע מעל `channelSeedHW` (SM D14).

#### 4.7.4 Harmony (v-harmony, במיקומים של 4.2)

| ref | מיקום | תרגיל | T |
|---|---|---|---|
| 2421 | 1 | מחזיקים את הטוניקה כשהקול השני נע בצעדים | 2 (900) |
| 2422 | 2 | מחזיקים את הדרגה החמישית כשהקול השני עובר בין טרצה, קווינטה ואוקטבה | 2 (950) |
| 2423 | 5 | **לפי שמיעה:** טרצה דיאטונית מעל קו מחולל בצעדים | 3 (1100), ‏`proposal` (‏[S14] לא מאומת) |
| 2424 | 6 | **לפי שמיעה:** טרצה או סקסטה מתחת, על קו עם דילוגים | 4 (1180) |
| 2425 | 9 | **לפי שמיעה:** טרצה מעל, קפיצות עד קווינטה, מינור | 5 (1300) |

- **בלי הרמוניה ב־T0–T1:** לא מצאתי מקור מאומת להרמוניה ב־G1.
- **לפי שמיעה:** הסטף ריק בזמן השירה (ST §4.6.2).
- **המטרות:** דרגה ± 2 (או ± 5 לסקסטה), עם `sightSemis`.
- **הבודק:** `harmony-line`, עם ציון זמן.
- **אושר** ע״י הבעלים 2026-11-29 (GAP V1).

#### 4.7.5 Improvisation (v-impro: ‏… T3, 2451, 2452, 2455, T5, 2453, 2454)

| ref | תרגיל | מדידה | T |
|---|---|---|---|
| 2451 | קוראים 6 תיבות מחוללות ומאלתרים 2, ♩=80–90, מז׳ור | החלק הכתוב: `gradeSight` כשער. החלק המאולתר: `inScale` ≥ 0.8, נחיתה על צליל של משולש הטוניקה בפעמה 1 של התיבה האחרונה, וזמן לפי ST | 3 (1120), G4 |
| 2452 | כמו 2451, ♩=85–95, מז׳ור | כמו 2451 | 4 (1180), G5 |
| 2455 | כמו 2452 במינור | כמו 2451 | 4 (1200), G5 |
| 2453 | בס מהלך בקול על בלוז ב־12 תיבות (GAP V7, Stoloff) | בדיקות `guide` ו־`landing` של `scatChart` בפעמות 1 ו־3, וזמן לכל פעמה | 6 (1360) |
| 2454 | כמו 2453 על ii–V–I במעגל | כמו 2453 | 6 (1380) |

---

## 5. שינויים במודל הנתונים

| מקום | שינוי |
|---|---|
| `axes.ts` | `expression` אחרי `range`. ‏`range` = v-range, v-agility, v-runs. `LEVEL_HOME` עם מפתחות `vocal:<ref>` |
| `testPlacement.ts` | `voiceTierOf` במקום `vocalTierOf` בשלוש נקודות הקריאה. `voiceAxisOf` ב־:74, :97 ו־:140 |
| `voiceTier.ts` (חדש) | `VOICE_TIER`, `voiceTierOf`, `voiceAxisOf`, `VOICE_STEP_AXIS`, `VOICE_GAME_AXIS` |
| `voiceFamilies.ts` | `v-artic`, הסדרים החדשים (4.2), הרמות 2401–2455, `withRepeats`. ‏2001 לא משתנה |
| `audit7PlacementB.ts:11` | `'vocal:2104': 740` → **680** (הטבלה הזו מאוחרת ב־`PLACEMENT_TABLES` וגוברת) |
| `voice2Placement.ts` (חדש), `levelPlacement.ts:186` | `VOICE2_PLACEMENT` עם הדירוגים של 4.7, בסוף `PLACEMENT_TABLES` |
| `vocal.ts` | ב־`VocalItem`: `artic?`, `dyn?`, `refHold?`, `sightGen` עד 12, `sightEntry?`, `harmonyGen?`, `improvTail?`, `walk?` |
| | ב־`MetricKey`: `detach`, `softDb`, `dynFollow`, `bloom`, `vibHold`, `pitchDyn` (משקל 0), `interval` (משקל 0) |
| **`storage/progress.ts:253` `VocalTake`** | **`agc?: boolean`:** ‏true כשבקרת ההגבר האוטומטית פעילה. נקבע פעם אחת כשההקלטה נפתחת: pitchCapture.ts:13 מבקש `autoGainControl: false` (ברירת המחדל של `openCapture` היא true, mic.ts:35), ושם נקרא `track.getSettings().autoGainControl` כדי לדעת אם הדפדפן כיבד את הבקשה. נכתב לכל ביצוע ב־Vocal.tsx:1127 (`tk`) ובבונה הביצועים של VoiceTimed. ‏`undefined` (ביצוע ישן) נחשב כאילו לא נמדד |
| `voiceNotes.ts`, `voiceTrend.ts` (חדשים) | `noteVerdict`, `trendOf`, `focusLine` |
| `takeDetail.ts` | `form` מורחב. לכל צליל `db` ו־`h`, ‏`o` חתום. ברמת הביצוע לפי 4.5.6 |
| `progressView.ts` | `voiceRows` ו־`persist`. רשומה עם `source` |
| `voiceFamilies.ts:572–585` | `FORMER_REFS` והכלל לפי מספר נמחקים. ‏`voiceDone`, ‏`voicePractised`, ‏`voiceLevelUnlocked(f, n, done, practised)` (4.3.1). ‏`before` = 0 |
| `src/storage/drillStarts.ts` (`voiceStartOf`, ‏`startsOfV2`, ‏`drillStartOf`, ‏`startsMirror(starts, prev)`), `ui/levelTestWrite.ts` (:58, :94, :98 → `startsOfV2`; ‏`instOfFamilyV2` וזריעה ב־`levelTestRows`), `ui/levelTestMigrate.ts` (:36 → `startsOfV2`; :35 נשאר `instOfFamily`), `Vocal.tsx:467`, `Drills.tsx:734`, `testPlacement.ts:141`, `ladderFacts.ts:178–185`, `Vocal.tsx:679`, `voiceLevelTest.ts:162–183` | 6.2: ‏`ax:voice2:starts`, ‏`voicePlaced`, ‏`VOICE_ORDER_V1`; המראה שומרת את ערכי הקול הקודמים. ‏`withRelatedStarts` מחזיר refs |
| `snapshot.ts` | מפתח `voice:expression`, והערת שוליים ל־`voice:range` |
| `ui/dailyPlan.ts`, `dailyAllocation.ts` | `DaSource`, ‏`matrixSource`, ‏`vocalSource` ב־dailyPlan.ts (4.4). שורות הקול ב־`BASE`/`ORDER`. ‏`AxisHost` לא משתנה |
| `workout2.ts` | ב־`{ kind: 'vocal' }` נוספים `axis?`, `refs?`, `warm?` |
| `ScoreView.tsx`, `piece/score.ts` | `Piece.marks` ושלישונים |
| מנוע החלונות (ענף ST) | אפשרות `windows: 'v2'` לפי 4.6.1 |
| אחסון | `toneturn.voiceTrend.v1`. הקול נכנס ל־`ax:voice:store` |

## 6. מיגרציה (אין שינוי מזהים)

1. **מזהים** של רמות ופריטים לא משתנים. הסדר החדש משנה מיקום בלבד. מזהי `~k2` ו־`~k3` חדשים.
2. **נקודות התחלה: שורות עם גרסה, בלי מיגרציה במקום** (החלטת הרכז, סבב 7).
   - **היום:** שורות `ax:voice:starts:<mod>:<k>` המסונכרנות (`startsRowId`, src/storage/testRows.ts:45; ‏`instOfFamily` → `'voice'`, levelTestWrite.ts:62–63), מקופלות ב־`foldFamily` (src/storage/testRows.ts:88–92: ‏max של `base` ו־`settings.drillStart`, ואז האופים לפי `cmpOp` :54). ‏`vocal.passed` במכשיר בלבד (src/storage/sync.ts:115–117).
     - **הקוראים** (grep של `startsOf(`, ‏`unionStartsRows(`, ‏`drillStart`): ‏`drillStartOf` (src/storage/drillStarts.ts:15, ודרכו `hasStarts` :17); ‏`testFacts` (levelTestWrite.ts:58, נקרא ב־VoiceLevelTest.tsx:168 וב־Drills.tsx:3326); ‏`cur` (levelTestWrite.ts:94); ה־`starts` שמוחזרים ומזינים את `placedStepIds` (levelTestWrite.ts:98); ‏levelTestMigrate.ts:36; וגם VoiceLevelTest.tsx:260, `known.current?.starts ?? legacyStarts`, שנופל ל־v1 כשאין `progress`. ‏`hasStarts` של src/storage/testRows.ts:113 מיוצא ולא נקרא. שאר המופעים של `drillStart` הם הערות, הטיפוס (progress.ts:554), או שמות משפחות בלבד (levelTestMigrate.ts:32 → `levelTested`).
     - **הכותבים:** `levelTestRows` (levelTestWrite.ts:89–105, דרך `startOps` ו־`startsRows`), ושלב 1 של `levelTestMigrationRows` (levelTestMigrate.ts:35, ‏`startsRows({}, instOfFamily, legacy)`: ‏`base` מ־`settings.drillStart`). המראה: `startsMirror` (src/storage/drillStarts.ts:21) מהתוצאה של `writeLevelTest`, ב־Vocal.tsx:467 וב־Drills.tsx:734.
   - **הבעיה:** התחלה היא מיקום, והסדר החדש שובר אותה (v-ear, ‏`before: 1`: ‏3 שמור = {1203, 8, 1204} נעשו, ו־8 עכשיו רביעית).
   - **השורה החדשה: `ax:voice2:starts:<mod>:<k>`** = `startsRowId('voice2', family)`, אותו סוג `'starts'`, אותו מיזוג (`mergeStartsRow`, axisRows.ts:107) ואותו קיפול. האופים בה תמיד בסדר החדש.
     - **בנייה ישנה לא רואה אותה כהתחלות:** `isStartsRowId` (src/storage/testRows.ts:46) דורש `ax:[a-z]+:starts`, ו־`voice2` לא עובר, ולכן `unionStartsRows` (:95–97) מדלג עליה. היא כן נשמרת ומסתנכרנת: כל מזהה `ax:` הוא שורה (axisRows.ts:194), והסוג `'starts'` מוכר ל־`cleanAxisRow` (:261) ול־`mergeAxisRow`.
     - **אין סמן:** רשומה של המשפחה ב־v2 היא הסמן.
   - **קריאה, בעוזר אחד:** `voiceStartOf(family, rows, legacy)`, ומעליו `startsOfV2(rows, legacy)` = `startsOf` של היום שבו כל משפחת קול מוחלפת ב־`voiceStartOf` (שתיהן ב־src/storage/drillStarts.ts). **כל הקוראים שלמעלה** עוברים ל־`startsOfV2`: `drillStartOf`, levelTestWrite.ts:58, :94, :98, levelTestMigrate.ts:36, ו־VoiceLevelTest.tsx:260, שהנפילה שלו הופכת ל־`known.current?.starts ?? startsOfV2(undefined, legacyStarts)`.
     - יש רשומה ב־v2 → `foldFamily` שלה, **בלי** `settings.drillStart`.
     - אין → תרגום לקריאה בלבד: `n` = הקיפול של v1 (עם `settings.drillStart`), ‏`done_V1` = ה־refs במקומות 1…(`voiceStartNow_V1`(n) − 1) לפי `VOICE_ORDER_V1` (העתק קפוא של `refs` ו־`before` של `VOICE_FAMILIES` המסונן, voiceFamilies.ts:567, ב־cfe0936b), וההתחלה = המקום הראשון בסדר החדש שה־ref שלו לא ב־`done_V1`. שום דבר לא נכתב.
     - **`voicePlaced(family, rows, legacy)`** = המקומות לפני ההתחלה ∪ `placedlv` `vocal:<ref>` ∪ (בלי רשומה ב־v2) `done_V1`. ‏ladderFacts.ts:178–185, ‏`vocalSource`, ‏`voiceDone` (4.3.1) ו־`startTierOf` (testPlacement.ts:141) קוראים רק אותו.
   - **הכתיבה הראשונה בבנייה החדשה למשפחה** (רק `levelTestRows`): ‏`startsRows` שם מקבל `instOfFamilyV2` (משפחת קול → `'voice2'`, כל השאר כמו `instOfFamily`), ובאותו `mergeAxisRows`:
     - **זריעה כאופ `set`** = ההתחלה המתורגמת, ב־`at` של האופ האחרון בשורת v1 של המשפחה, או `at36` של 0 כשאין. לא `base`: ‏`base` מתמזג ב־max, והורדה ב־v1 (`set`) הייתה הולכת לאיבוד. **שני מכשירים שזורעים:** אם ראו אותו v1 — אופ זהה, ש־`opKey` מאחד. אם אחד ראה אופ v1 חדש יותר — ה־`set` שלו מאוחר יותר ומנצח, וזה המידע הנכון. באותו `at` עם `next` שונה — ה־`next` הגדול ממוין אחרון (`cmpOp`, src/storage/testRows.ts:54). האופים האמיתיים של שני המכשירים (בזמן המבחן, אחרי כל אופ v1 שהם ראו) מקופלים אחרי הזריעות. חריג: אופ v1 של בנייה ישנה שנכתב אחרי מבחן בבנייה החדשה וזורע מכשיר אחר — בתוך הסיכון המקובל שלמטה.
     - **`placedlv` + `marks` `vocal:<ref>`** לכל ref ב־`done_V1` אחרי ההתחלה המתורגמת (ביום הכתיבה, כמו levelTestWrite.ts:101–104), כי מעכשיו v1 לא נקרא.
     - ואז האופ החדש של `startOps`, מחושב מול ההתחלה המתורגמת (`cur`).
     - `legacyBase` (`settings.drillStart`) **לא** נכתב לשורת v2: ב־levelTestWrite.ts:96, `startsRows(ops, instOfFamilyV2, legacy)` מקבל `legacy` **בלי משפחות הקול** (`omitVoice(legacy)`), כי השורה הזו כותבת בסיסים בכל מבחן.
   - **שלב 1 של המיגרציה הישנה** (levelTestMigrate.ts:35) **נשאר עם `instOfFamily`** (`'voice'`): הבסיסים מ־`settings.drillStart` הם מיקומים ישנים ונכתבים ל־v1 בלבד. אחרת מכשיר חדש היה כותב אותם כבסיס v2 לא מתורגם, והתרגום לא היה רץ שוב.
   - **המראה:** `startsMirror(starts, prev)` (src/storage/drillStarts.ts:21; היום היא מחליפה את כל `drillStart`) מעתיקה את ערכי משפחות הקול מ־`prev.drillStart` בלי שינוי, ואת כל השאר מ־`starts`. שני הקוראים (Vocal.tsx:467, ‏Drills.tsx:734) מעבירים את ההגדרות הנוכחיות. כך בנייה ישנה, והתרגום, לא קוראים ערך בסדר חדש כאילו הוא ישן.
   - **בנייה ישנה** ממשיכה לכתוב ל־v1. הבנייה החדשה קוראת את זה רק כל עוד אין למשפחה רשומה ב־v2. **אחרי שיש, אופים ישנים חדשים מתעלמים** — סיכון מקובל: אין משתמשים, בטא סגורה ([[no-active-users]]).
   - **מה זה מבטל:** אין `T_MIG`, אין סמן, אין סדר דחיפה, אין חישובי `at`, אין דאגת `compactOps` ואין המתנה למשיכה. מכשיר חדש קורא את השורות שנמשכו, v1 או v2.
   - **`before` = 0 בכל המשפחות** (היום: v-songs voiceFamilies.ts:537, ‏v-ear :546, ‏v-agility :552) בסדר החדש; ה־`before` הישן חי רק ב־`VOICE_ORDER_V1`. ‏`voiceStartNow` (:587) ו־`savedVoiceStart` (voiceLevelTest.ts:152) הופכות לזהות.
   - **דוגמאות** (v1 שמור → אפקטיבי V1 → מתורגם; ‏`done_V1` אחרי ההתחלה):
     - v-ear: ‏3 → 4 ({1203, 8, 1204}) → 3 (1201); ‏8.
     - v-time: ‏3 → 3 ({1101, 1102}) → 1 (2411); ‏1101, 1102. כך גם v-sight, v-harmony, v-dyn.
     - v-songs: ‏3 → 4 → 4. ‏v-agility: ‏2 → 11 → 11 (1602).
   - **קוד שמניח מיקום, לפי ref:** `withRelatedStarts` (voiceLevelTest.ts:162–183, נקרא ב־VoiceLevelTest.tsx:198) מחזיר refs של v-harmony שכל הפריטים שלהם `harmony-hold` (היום 201–203), ו־levelTestRows כותב אותם כ־`placedlv` `vocal:<ref>`. ‏VoiceLevelTest.tsx:252: ‏`savedVoiceStart` זהות. ‏`probeStarts` (voiceFamilies.ts:809) בבדיקות בלבד, מחוץ לתחום.
3. **רשומות מעבר:** `vocal.passed` המקומי נרשם פעם אחת כמעבר דביק `source: 'legacy'`. רשומות `placedlv` לא נרשמות. סדר העדיפות לפי 4.3.
4. **אין ירידת רמה:** היום לקול אין רמה מוצגת.
5. **`placedTier`:** הרשומה של `range` נשמרת. ל־`expression` אין רשומה עד המבחן הבא.
6. **תמונות מצב:** `voice:expression` חדש, והערת שוליים ל־`voice:range`: "לפני <תאריך>: כלל נשימה וויברטו".
7. **DA:** שורות הקול מתחילות ריקות.

## 7. סדר בנייה

לפני כל commit: `npx tsc -b` ו־`npm run test:gate`.

**תנאי מוקדם:** שלבים 1–3 של ST נמצאים על ענף שעוד לא מוזג (שלב 1 ב־d5cd8966). **ממזגים אותו קודם.** כל שלב שמשתמש במנוע החלונות, בקליק `tick` או בהשתקה מחכה למיזוג.

| # | שלב | תלוי ב | גודל |
|---|---|---|---|
| 1 | `voiceTier.ts` (כלל זמני וטבלת בסיס מאומת), ציר `expression`, `LEVEL_HOME` בקול, `voiceAxisOf` בשלוש נקודות הקריאה, `VOICE_STEP_AXIS`, `VOICE_GAME_AXIS` | – | S |
| 2 | **הערת בנייה:** ב־levelTestWrite.ts:96 מסננים את משפחות הקול מ־`legacy` (`omitVoice`), כך ש־`legacyBase` לא מגיע לשורת v2. סדרים חדשים, `'vocal:2104'` ב־audit7PlacementB.ts, ‏`VOICE2_PLACEMENT`, פתיחה לפי סדר המשפחה (4.3.1), מיגרציית ההתחלות (6.2) | 1 | M |
| 3 | `voiceRows`, רשומות `legacy`/`warm`, `VocalTake.agc`, SkillMap, רדאר, מקטעי מבחן הרמה, **מפתח תמונת המצב `voice:expression`** | 1 | M |
| 4 | `DaSource`: קודם רישום תוכניות הזהב, אחר כך `matrixSource` בלי שינוי (V2-DA-1), אחר כך `vocalSource`, שורות הקול. הרתמה היא תנאי לשחרור | 3 | M |
| 5 | רמות דלות (`withRepeats`) ושמירת קצב | 2 | S |
| 6 | שורות פרטים (`o`, `on`, VoiceTimed) | מיזוג ST | S |
| 7 | `noteVerdict`, סימונים, שורת תו, ציון מרווחים | 6; שלב 4 של ST (אישור ההדגמה) | M |
| 8 | אבחון קולי (צל ואחר כך חי), `voiceTrend`, טוני | 6 | M |
| 9 | לולאה על המקום | 7 | S |
| 10a | Time ‏2411–2416 | מיזוג ST | S |
| 10b | כניסה לקריאה, `Piece.marks`, שלישונים, `sightGen` 6–12, חלונות 4.6.1 | 7 | M |
| 10c | Expression ‏2401–2410 | 10b | M |
| 10d | Harmony ‏2421–2425 | מיזוג ST | M |
| 10e | Improvisation ‏2451–2455 | 10b; **Q1** (‏2453–2454 תלויים בלהקה) | M |
| 11 | רשימת שינוי הקורס ([[course-change-checklist]]) | | S |

סבבי סוקר עצמאי לפני שחרור ([[independent-review-before-release]]).

## 8. תוכנית בדיקה

| מזהה | בודק |
|---|---|
| V2-MAP-1 | לכל ref ב־`VOICE_FAMILIES`, לכל נושא, צעד נמדד ומשחק בקול יש ציר. ‏`voiceTierOf` לא null לאף מפתח. ברמה חדשה, ‏`tierOfRating` של דירוג המסלול שלה שווה ל־`proposal` (או לבסיס המאומת) |
| V2-MAP-2 | בודק את הדירוג **הגולמי**, לפני `monotoneFamily`. לכל רמה בכל משפחת קול נכשל אם `tierOfRating(מסלול) > tierOfRating(גולמי)` או אם ההרמה ≥ 90, אלא אם הרמה ב־`KNOWN_LIFTS` (7 הרמות של 4.2, עם הערכים שלהן; הרשימה רק מתקצרת). רמה חדשה (2401–2455) או רמה שהמסמך מזיז לא יכולה להיות ב־`KNOWN_LIFTS`. בדיקה שמכשילה: להזיז את 2408 לסוף v-vib נותן 1180→1456 ונכשל |
| V2-MAP-3 | מחושב על `voiceTierOf` (זמני): אין רמה עם פחות מ־3 פריטים, ואין דרגה לא ריקה בציר מדורג עם פחות מ־2 תרגילים. חריגים נרשמים ברשימה בתוך הבדיקה עם סיבה, והרשימה רק מתקצרת. **רשימת ההתחלה (7 דרגות עם תרגיל אחד, לפי 4.2):** Time T3, Time T4, Expression T0, Sight-reading T3, Pitch T4, Range T4, Improvisation T1 |
| V2-RANK-1 | `legacy` נספר. רשומת `warm` חדשה דורשת 2 ביצועים ב־2 ימים. רשומה לא נעלמת. ביצוע עם `agc: true` לא מזין את Expression |
| V2-DA-1 | **תוכניות זהב** נרשמות ב־cfe0936b, **לפני** הריפקטור, לכל קלט של מטריצת DA §4.3 (keys, guitar, bass). אחרי הריפקטור `matrixSource` (עם `sectionRanks` ו־`defaultHostOf`) מחזיר אותן בדיוק |
| V2-DA-2 | ברתמה עם 7 צירים בקול: DA-COV-1…5. החימום רק מ־Range. בלוק משחק רק במקטע של הציר שלו |
| V2-WIN-1 | 4.6.1: צליל ואחריו הפסקה, ליגטורה, 6/8, שלישון, וסטקטו חד (20% מושר) עובר |
| V2-WIN-2 | הקליק המושתק באמצע צליל מוחזק לא נספר כפער |
| V2-NOTE-1 | `noteVerdict` לכל ערך |
| V2-TREND-1 | 2 מתוך 3 ניסיונות ו־3 צלילים לפחות. מוקד אחד. ‏`{b}` נכון עם הקדמה ובמשקל 6/8 |
| V2-ROW-1 | שורות VoiceTimed: אחת לכל ביצוע, פחות מ־4000 תווים |
| V2-SIGHT-1 | `sightGen` 1–12 ו־`sightEntry` 1–2, על 500 זרעים |
| V2-HARM-1 | המטרות של `harmonyGen` הן טרצות או סקסטות גדולות או קטנות בלבד |
| V2-PATH-1 | שמירת קצב, ו־v-breath / v-scale מתחת ל־1100 |
| V2-MIG-1 | **התחלות (6.2).** לכל משפחה שהסדר או ה־`before` שלה משתנים (v-ear, v-range, v-time, v-agility, v-first, v-vib, v-dyn, v-sight, v-harmony, v-impro, v-songs): התרגום מול הדוגמאות (v-ear 3 → 3 ו־8 מוצבת; v-songs 3 → 4; v-agility 2 → 11), ושאף ref לא נכנס ל־`vocal.passed`. **מקרים שיכולים להיכשל:** (א) **לומד עם v1 בלבד:** ההתחלה ו־`voicePlaced` מתורגמים, ואף שורה לא נכתבה. (ב) **הכתיבה הראשונה בבנייה החדשה:** במיזוג אחד נוצרת רשומת v2 עם אופ `set` = המתורגם (ב־`at` של אופ ה־v1 האחרון) ו־`placedlv` ל־`done_V1`, ואז האופ; למשל v-time 3 ומבחן שנותן 4 → 4 בסדר החדש (לא 6, לא 3). (ג) **אופ של בנייה ישנה אחרי שיש v2** → לא משנה את ההתחלה ולא את `voicePlaced`. (ד) **שני מכשירים, כל אחד כותב v2 ראשון:** אותו v1 → זריעה זהה, האופים של שניהם נשמרים; v1 שונה (אחד ראה הורדה חדשה יותר) → הזריעה המאוחרת מנצחת; ‏`placedlv` הוא האיחוד. (ד2) **הורדה ב־v1, שני מכשירים:** מכשיר A זורע מ־v1 = 5; מכשיר B ראה אחר כך `set` ישן 5 → 2 וזורע ממנו; מיזוג שתי השורות → 2 מתורגם, לא 5 (תחת זריעת `base` היה יוצא 5). (ה) **מכשיר חדש שמושך v1 בלבד** → אותה התחלה ואותו `voicePlaced` כמו (א). (ו) **מבחן על משפחה בלי v2:** ‏`cur` המתורגם הוא הבסיס של `startOps`, ואין הזזה כפולה. (ז) **המראה:** אחרי מבחן קול ואחרי מבחן כלי (דרך Drills.tsx:734), ערכי הקול ב־`settings.drillStart` זהים לקודמים. (ח) `unionStartsRows` של הקוד (src/storage/testRows.ts:95) על שורות עם `ax:voice2:starts` לא מחזיר אותן. (ט) **מכשיר חדש** מריץ `levelTestMigrationRows` עם ערכי קול ב־`settings.drillStart` → אין שורת `ax:voice2`. (י) **עם v2:** `testFacts(...).starts`, ‏`cur` וה־`starts` שמוחזרים מ־`levelTestRows` שווים לקיפול v2 |
| V2-UNLOCK-1 | **בשני הכיוונים.** לכל משפחה ולכל `n`: ‏`voiceLevelUnlocked` ⇔ `n` ראשונה, או `n` ∈ `done`, או `n` ∈ `practised`, או הקודמת לה במשפחה ∈ `done`. מקרים, עם `practised` ריק: `done` = {2404} → 2405 נעולה; {2409} → 2410 נעולה; {2422} → 2423 נעולה; {2436} → 2437 נעולה; {1203, 1204, 1201} → 8 פתוחה; `done` ריק → 8, 9, 1601, 1301 נעולות. ועם `done` ריק ו־`practised` = {1101} → 1101 פתוחה, ו־1102 נעולה |
| V2-CAND-1 | זמר שהוצב ב־5 (בלי מעברים): המועמדים של `vocalSource` מתחילים ב־5, ו־1–4 עם `placed: true` |

**בדיקות במכשיר:**
- ניתוק סטקטו עם קליק, ב־♩=80 וב־♩=120.
- `agc` באייפון ובאנדרואיד.
- pp מול mf: ±2 dB בין שלושה ניסיונות.
- התחלה לפי `rms` עם `tick`: אפס התחלות מהקליק לבדו.

**כיול:** על שני חשבונות הכיול.

**מסך אחד:** צילומים ב־320×720 וב־390×844.

## 9. שאלות פתוחות

- **Q1. להקה ברמקול בפריטי VoiceTimed** (שירים, סקאט, 2453–2454).
  - **הבעיה:** ST §4.2 מתיר ליווי רק עם אוזניות.
  - **ההצעה:** ברמקול הלהקה נשמעת תחת `BleedGate`, וקליק `tick` מעליה, בתנאי שהיא עומדת בדרישת השחרור של ST §4.4. אחרת: קליק בלבד, ו־2453–2454 מסומנים "עם אוזניות".
  - **הוחלט (הבעלים, 2026-12-03): להקה רק עם אוזניות.** ברמקול: קליק `tick` בלבד. ‏2453–2454 מסומנים "עם אוזניות"; בלי אוזניות הם רצים עם קליק בלבד. שלב 10e לא מחכה עוד.

## 10. סבבי סקירה: מה תוקן

**סבבים 1–4 (טיוטות 2–5), בקצרה:** דרגות זמניות מחושבות בסקריפט, דירוגים מפורשים לרמות החדשות ו־V2-MAP-2 על הדירוג הגולמי; תוכניות הכלים זהות (תוכניות זהב), ‏`axesOf` עם `hostOf`, ‏`OfferLearner` של הקול; ‏`VocalTake.agc`; ‏`legacy` דביק; פתיחה לפי סדר המשפחה על עבר ∪ מוצב, בלי הכלל לפי מספר ובלי `FORMER_REFS` (הוספתי `n ∈ done` כדי שרמה שהושגה לא תינעל); מוצב נכתב ל־`placedlv` ולא ל־`vocal.passed`; מועמדים עם `CandCell.placed`; ‏`probeStarts` מחוץ לתחום; לולאה חד־פעמית ב־90% אינה סולם.

**סבבים 5–6 (טיוטות 6–7):** פתיחה לפי סדר המשפחה עם `practised` (ביצוע שמור או מפתח `best`, גם 0), ‏V2-UNLOCK-1 בשני הכיוונים, "זהה" רק בעובדות מסונכרנות, ותיקוני נתיבים. מיגרציה במקום (סמן, ‏`T_MIG`) — הוחלפה בסבב 7.

### סבב סקירה 7 (טיוטה 8)

1. **החלטת הרכז: שורות עם גרסה במקום מיגרציה במקום.** הבנייה החדשה קוראת וכותבת התחלות קול רק ב־`ax:voice2:starts`, שבנייה ישנה לא מזהה (`isStartsRowId`). בלי רשומת v2, ‏v1 מתורגם לקריאה בלבד. הכתיבה הראשונה זורעת התחלה מתורגמת (מטיוטה 9: אופ `set`) ו־`placedlv` לרמות של v1 שאחרי ההתחלה, ואז האופ, במיזוג אחד. כל הטקסט של הסמן, ‏`T_MIG`, סדר הדחיפה וה־+1s נמחק.
2. **החוסם (כתיבה של הבנייה החדשה למשפחה לא מסומנת):** אין יותר מצב כזה. כל כתיבה בבנייה החדשה הולכת ל־v2 בסדר החדש, ו־v1 לא מתורגם שוב אחרי שיש v2 (מקרה ו).
3. **זריעה:** בטיוטה 8 כ־`base`; בטיוטה 9 הוחלפה ב־`set` (סבב 8).
4. **המראה ב־`settings.drillStart`** נשארת במיקומים ישנים במשפחות קול (מקרה ז).
5. **נבדק מול הקוד:** `isStartsRowId`, ‏`cleanAxisRow`, ‏`mergeAxisRow`, ‏`foldFamily`. (רשימות הכותבים והקוראים תוקנו בסבב 8.)
6. **V2-MIG-1** נכתב מחדש לתכנון הזה.

### סבב סקירה 8 (טיוטה 9)

1. **שלב 1 של levelTestMigrate (חוסם):** נשאר עם `instOfFamily` (`'voice'`), ורק `levelTestRows` מקבל `instOfFamilyV2`. נוסף מקרה ט.
2. **הקוראים (חוסם):** grep מלא. חמישה קוראים (`drillStartOf`, ‏levelTestWrite.ts:58/:94/:98, ‏levelTestMigrate.ts:36) עוברים ל־`startsOfV2`, ברשימה ב־6.2 ובטבלה. נוסף מקרה י.
3. **המראה:** `startsMirror(starts, prev)` מעתיקה את ערכי הקול הקודמים. מקרה ז מכסה גם מבחן כלי.
4. **זריעה כ־`set`** ב־`at` של אופ ה־v1 האחרון (או 0), כדי שהורדה ב־v1 לא תאבד. ההתכנסות של שני מכשירים דרך `cmpOp` מוסברת. נוסף מקרה ד2.
5. **מקרה ח** בודק את `unionStartsRows` של הקוד.

### סבב סקירה 9 (טיוטה 9, נקייה; תיקונים קטנים)

1. **VoiceLevelTest.tsx:260** ברשימת הקוראים, והנפילה שלו עוברת ל־`startsOfV2(undefined, legacyStarts)`.
2. **מקרה ד2** רץ כשתי זריעות ממוזגות, אחת מהן אחרי ההורדה.
3. **שלב 2:** הסינון `omitVoice(legacy)` ב־levelTestWrite.ts:96.

**שורה ל־docs/SPECS-INDEX.md:**

```
| `SPEC-VOICE-2.he.md` | canonical | v9 | voice course: 7th axis Expression & control, voice axes and content tiers, voice DA source (`vocalSource`), voice offer learner, level unlock, versioned voice starts (`ax:voice2:starts`), voice coach feedback, new voice content 2401–2455; amends SM §2.5/§3.0/§3.5 and DA §3.3, §4.2 rule 8 | — | `SPEC-SUNG-TIME.he.md`; `SPEC-SKILL-MAP.md` v7; `SPEC-DAILY-ALLOCATION.md` v16.6; `SPEC-PROGRESS-MODEL.md` v12.18; `SPEC-LEVEL-TEST.md` v2.12 |
```
