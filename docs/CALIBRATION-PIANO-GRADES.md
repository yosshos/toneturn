# Piano levels against the exam boards (calibration, 2026-12-11)

## תקציר בעברית

1. **הבדיקה.** השוויתי כל **תת־תחום** בפסנתר (מיומנות בתוך תחום, למשל "סולמות") לתוכניות הבחינה הרשמיות של ABRSM, ‏Trinity ו־RCM (שלוש מועצות בחינה בינלאומיות). **גרייד** (Grade) הוא שלב בחינה רשמי, 1–8. כלל הבעלים: **דרגה** N באפליקציה ≈ גרייד N.
2. **הממצא הראשי: הסולם עצמו מוזז.** בקוד, דרגה 2 מכסה את גרייד 2 וגם את גרייד 3. מדרגה 3 ומעלה, כל דרגה היא גרייד אחד מעל המספר שלה: דרגה 3 = גרייד 4, ודרגה 7 = גרייד 8. דרגה 8 היא רמת דיפלומה, כלומר מעבר לגרייד 8.
3. **מה זה אומר.** פסנתרן בגרייד 6 רשמי יקבל באפליקציה דרגה 5. זה בדיוק ה"הפוך" שהבעלים אסר.
4. **מהירות.** מהירות היעד נמדדת ב**צלילים לשנייה**. מדרגה 3 ומעלה היא מהירה בגרייד אחד מהנדרש, ובכמה **שלבי תרגיל** אפילו בשניים או שלושה.
   - דוגמה: סולם על 4 אוקטבות בדרגה 6 צריך 5.87 צלילים לשנייה. זו המהירות של גרייד 8. ב־ABRSM, גרייד 6 דורש 4.8.
5. **תוכן מוקדם מדי.** הרבה **שלבי תרגיל** יושבים בדרגה נמוכה בהרבה מהגרייד שבו הם מופיעים בבחינות:
   - ארפג׳יו של ספטאקורד דומיננטי בדרגה 2. ב־ABRSM, ב־Trinity וב־RCM הוא מופיע בגרייד 6.
   - סולם בטרצות ובסקסטות (שתי הידיים במרחק טרצה או סקסטה) בדרגה 4. ב־ABRSM זה גרייד 7–8.
   - הרמוניזציה של מנגינה בשמיעה בדרגה 3. ב־RCM זה רמה 10.
6. **שערים שאין בשום בחינה.** טרנספוזיציה (לנגן ביצוע בסולם אחר) נדרשת באפליקציה מדרגה 2. אף מועצה לא דורשת אותה. נגינה מהזיכרון נדרשת מדרגה 1. ‏ABRSM ו־Trinity לא נותנות עליה נקודות. מקצבים אי־זוגיים (כמו 7/8) נדרשים מדרגה 4. בבחינות הם מופיעים בגרייד 6–7.
7. **מקומות שבהם האפליקציה מקלה:**
   - בדרגה 1 אין אף **שלב תרגיל** של ארפג׳יו. ב־ABRSM, גרייד 1 כבר דורש ארפג׳יו ביד אחת.
   - קריאה מהדף: משקל 6/8 מופיע רק בדרגה 6. ב־ABRSM הוא מופיע בגרייד 4. גם פדל, החלפת מפתח ומשקלים אי־זוגיים חסרים בקריאה.
8. **רפרטואר תקין.** הספרייה כבר מדורגת לפי "דרגה N ≈ גרייד N". זה יוצר סתירה פנימית: תחום Repertoire מדורג לפי גרייד, ותחום Technique מדורג גרייד אחד מעליו.
9. **השורה התחתונה:** האפליקציה **מחמירה מדי** בסך הכול. היא מקלה רק בכמה נקודות.
10. **התיקון המרכזי:**
    - למפות מחדש: דרגה N = גרייד N.
    - דרגה 8 = גרייד 8, ותוכן ברמת דיפלומה יעבור ל"מעבר לדרגה 8".
    - לעדכן את טבלאות המהירות לתוכנית ABRSM הנוכחית.
11. **אחר כך:** להעביר כ־30 **שלבי תרגיל** לדרגה הנכונה, ולהוריד שלושה שערים לרמת "תרגול בלבד".
12. **שאלות לבעלים:** ארבע, ב־§6.
13. **נבנה (2026-12-12), §8.** טבלת מהירות אחת לפי ABRSM הנוכחית לכל הפסנתר (סולם המפתחות ותפריט התרגילים קוראים אותה); כ־50 **שלבי תרגיל** הועברו לדרגה שלהם; 5 שלבים עברו ל"מעבר לדרגה 8". התקרה לכל רמה בתפריט התרגילים נבנתה אך לא נכנסה (שברה שש בדיקות עיקרון; סבב נפרד). גיטרה לא שונתה: ב־§9 מה היה משתנה.

---

**Scope.** Piano (`keys`) only, all 23 sub-areas of docs/PIANO-SUBAREAS.md v2. Nothing is built; this is the measurement and the list of corrections.

**Rule being checked (owner, 2026-12-11).** App Level N ≈ ABRSM Grade N; Level 0 = pre-grade (ABRSM Initial, RCM Prep). Neither a Level 8 who is really a Grade 6, nor a Grade 8 who is shown Level 6–7.

**Inputs.**
- The app's step levels: content tiers from `contentTierOf` (src/engine/contentTier.ts), as listed in the PIANO-SUBAREAS appendix.
- The app's target tempos, read by a throwaway probe (deleted, not committed) over `families('piano')`:
  - `targetBpmOf` × notes per beat = the Drills-menu target in notes per second (nps);
  - for key-ladder rungs: `rungTargetNps` = `BENCH_NPS[tier]` × the material factor (src/engine/drills/stages.ts).
- The boards' requirements were read from the official syllabus PDFs (URLs in §7).

**Tags used.**
- **[V]**: read in the official syllabus.
- **[unverified]**: not read in an official source. Either the source was not reachable, or the value comes from secondary sources or teaching consensus.
- ABRSM tempos are a "general guide" given as a group of four quavers; Trinity's are minimums. All are converted to notes per second (nps) for scale-like material.

## 1. The systemic finding: the level scale is one grade high from L3

### 1.1 Where it is in the code

| Place | What it says |
|---|---|
| `tierOfGrade` (contentTier.ts:285), `tierOfRating` (tiers.ts:47), RESEARCH-TOP-TIERS §1.2 | Grade → T: pre-grade T0, G1 T1, **G2–3 T2**, **G4 T3, G5 T4 … G8 T7**, diploma T8 |
| `T_TIER_NAME` (tiers.ts:17) | T2 "Grades 2–3", T3 "Grade 4" … T7 "Grade 8", T8 "Diploma" |
| `BENCH_NPS` (stages.ts:76): the rung targets | `[1.8, 2.0, 2.5, 3.3, 4.0, 4.8, 5.3, 5.9, 7.0]`, i.e. ABRSM Initial, G1, G2½, **G4, G5, G6, G7, G8**, diploma |
| `BOUNDS.piano` (tierBounds.ts:13): the tier of a tempo | `[1.9, 2.1, 2.8, 3.6, 4.4, 5.0, 5.6, 6.5]`. A Grade-3 speed (2.67) reads T2; a Grade-6 speed (4.8) reads T5 |
| `EXAM_NPS` (generate.ts:6616) | The **pre-2021** ABRSM speeds (G4 3.47, G5 4.2, G6 5.07). The current syllabus (2021–2028, [V]) is G4 3.33, G5 4.0, G6 4.8 |
| CLASSICAL-CATALOGUE (Repertoire) | Already uses **L N ≈ G N** (L8 = G8 / diploma entry) |

**Consequence.** The app reads Level and Grade on two different scales. In Repertoire, L7 means a Grade-7 piece. In Technique, Time and every tempo-tiered step, L7 means Grade-8 speed and content. A real Grade-6 pianist who plays every Grade-6 requirement is placed at **L5** in Technique. This is the "reverse" case the owner ruled out.

### 1.2 Scale speeds per level: app vs boards (notes per second, scale-like material)

| Level | App rung target (`BENCH_NPS`) | ABRSM 2023–28 [V] | Trinity 2023 minimum [V] | RCM 2022 [V] | Verdict |
|---|---|---|---|---|---|
| L0 | 1.8 | Initial ♩54 = 1.8 | Initial ♩60 = 2.0 | Prep B ♩60 (8ths?) [unit unverified] | match |
| L1 | 2.0 | ♩60 = 2.0 | ♩70 = 2.33 | L1 ♩69 8ths = 2.3 | match |
| L2 | 2.5 | ♩66 = 2.2 | ♩80 = 2.67 | L2 ♩80 8ths = 2.67 | +14 % over ABRSM, inside the Trinity/RCM band: **OK** |
| L3 | **3.3** | ♩80 = 2.67 | ♩90 = 3.0 | L3 ♩80 8ths = 2.67 | **too strict +24 %** (this is G4 speed) |
| L4 | **4.0** | ♩100 = 3.33 | ♩100 = 3.33 | L4 ♩92 = 3.07 [unit unverified] | **too strict +20 %** (G5 speed) |
| L5 | **4.8** | 𝅗𝅥60 = 4.0 | ♩110 = 3.67 | L5 ♩104 8ths = 3.47 | **too strict +20 %** (G6 speed) |
| L6 | **5.3** | 𝅗𝅥72 = 4.8 | ♩120 = 4.0 | L6 ♩60 16ths = 4.0 | **too strict +10 %** (G7) |
| L7 | **5.9** | 𝅗𝅥80 = 5.33 | ♩130 = 4.33 | L7 ♩76 16ths = 5.07 | **too strict +11 %** (G8) |
| L8 | **7.0** | 𝅗𝅥88 = 5.87 | ♩140 = 4.67 | L8 ♩88 16ths = 5.87 (L9 ≈ 6.9, L10 ♩120 16ths = 8.0) | **too strict +19 %** (diploma; RCM L9–10) |

**The Drills-menu targets are a second layer, and they disagree with the rungs:**
- `scales-1` / `-2` (L0) and `fingers-1` / `-2` (L0) have no stated speed. They default to start × 1.25 = **2.77 nps**, which is Grade-3 speed at L0.
- `scales-17` (L1, minor one octave, each hand) targets **3.47 nps**. That is the old Grade-4 speed, at Level 1.

**Arpeggios.** The factor is 0.78 (RCM's ratio, [V]). ABRSM's ratio is 0.93–0.97 at Initial–G2 and 0.69–0.75 at G5–G8 [V]. With the tier offset, the app's arpeggio targets are:

| Level | App target, nps (BENCH × 0.78) | ABRSM, nps [V] | Same as ABRSM grade |
|---|---|---|---|
| L3 | 2.57 | G3 2.4 | ~G3–4 |
| L5 | 3.74 | G5 2.93 | G7 |
| L7 | 4.60 | G7 3.73 | above G8 (G8 = 4.4) |

The offset compounds: at L5 the arpeggio target is **two grades** fast.

## 2. Per sub-area: first level

**Rule.** "Boards' first grade" is the first grade where the skill is **required**, not merely possible.

| Sub-area | App first level | ABRSM | Trinity | RCM | Verdict |
|---|---|---|---|---|---|
| scales | L0 | Initial [V] | Initial [V] | Prep A (pentascales) [V] | match |
| arpeggios | L0 (but **0 steps at L1**) | Initial: 5th pattern; G1 1 octave HS [V] | G1 broken chords; G2 arpeggios [V] | Prep A broken / solid triad; arpeggios L4 [V] | match; **L1 gap = lenient** |
| fingers | L0 | — (no exercises) | Initial: exercises incl. finger & wrist group [V] | études from L1 [V] | OK (Trinity anchor) |
| hands | L1 | — (inside pieces) | Initial: exercises "co-ordination" group [V] | — | OK |
| dynamics | L0 (first step L2) | sight-reading f / p Initial; hairpins G1 [V] | scales at f / p from G2; cresc / dim G7 [V]; sight reading p / f Initial | — | first step late (lenient L0–L1); see §3 |
| balance | L1 | inside pieces ("tone") | exercises "tone, balance and voicing" from Initial [V] | — | OK |
| articulation | L0 | sight-reading staccato Initial [V]; staccato scales G5 | staccato scales G4 [V] | pentascales legato and staccato Prep A [V] | match |
| pedal | **L4** | sight-reading G6; pieces any grade, optional [V] | sight reading "simple pedalling" G5, required G6 [V] | — | OK (between the reading anchors and typical G2–3 repertoire [unverified]) |
| pulse | L0 | aural: clap the pulse, Initial [V] | aural: clap the pulse, Initial [V] | clapback Prep A [V] | match |
| subdivision | L2 | sight-reading: quaver pairs Initial, dotted G2, semiquavers G3, triplets **G6** [V] | 6/8 and semiquavers G5 [V] | — | OK as a first level; content too early (§3.10) |
| odd meters | **L4** | sight-reading 5/8, 5/4, 9/8 **G6**; 7/8 G7 [V]; Jazz aural 5-time G5 [V] | changing metres G8 [V] | "any metre" sight reading L9 [V] | **too strict: 2 levels early** |
| building | L0 | — | improvisation harmonic stimulus: I, V at Initial … 7ths G6, 9ths G8 [V] | tonic triads Prep A; dominant 7th chord L5; dim 7th L6 [V] | L0 triads OK; 7ths far early (§3.12) |
| connecting | L0 | aural: cadences G6–G8 (identify) [V] | improvisation I–V at Initial [V] | I–V–I L5; I–IV–V–I L7; I–VI–IV–V6/4–V–I L9 [V] | L0 cadences OK by Trinity; content early (§3.13) |
| comping | **L2** | Jazz G1–5: **none**; Jazz Performance G6–8 "comping voicing" [V] | Piano Accompanying G5–8 (jazz option) [unverified content] | lead-sheet option from L5 [V] | **no board before G5–6** |
| left hand | L0 | — (in pieces) | — | — | unanchored; content early (§3.15) |
| melody with chords | L2 | Jazz G1–5 arrangements (written) [V] | — | lead-sheet realisation L5 [V] | OK |
| vocabulary | L2 | Jazz G1: improvised sections; no licks set [V] | — | — | OK (jazz pathway) |
| lines | L0 | Jazz G1: call and response, improvised solos [V] | improvisation option from Initial [V] | improvised answer to a 4-bar question, L5 option [V] | match |
| play back | L0 | sung echoes Initial–G3; **played** back from memory G4 [V] | — (spoken answers) | playback, 4 notes, Prep A [V] | match (RCM) |
| transposition | **L2** | **none** [V] | **none** [V] | **none** [V] | **no board requires it** |
| sight-reading | L0 | Initial [V] | Initial [V] | Prep A [V] | match |
| pieces | L0 | Initial [V] | Initial [V] | Prep A [V] | match |
| memory | **L1** | no marks for memory [V] | no marks for memory [V] | 2 marks a piece Prep–L8 (optional); −1 a piece read at L9–10; compulsory ARCT [V] | **too strict as a gate before ~L8–9** |

**AMEB.** The scale tempos are in purchased books only, so they are [unverified]. No piano transposition was found; AMEB has transposition only in Organ [unverified]. AMEB was not used further.

**Jazz cross-check.**
- **Berklee audition:** major scales hands together, 2 octaves, plus improvisation over a short progression, sight reading and ear [unverified, search excerpts].
- **Barry Harris:** his workshops have no graded levels [unverified that none exist]. He is not used as a level anchor.

## 3. Per sub-area, L0–L8

**How to read the tables.**
- "App" names the steps at that level (from the PIANO-SUBAREAS appendix) and, for timed technique, the target nps. Where the Drills-menu target and the rung target differ, both are given (Drills / rung).
- **Verdicts:**
  - **match**: within about one grade;
  - **strict +n**: the app demands at Level N what the boards demand at grade N+n, or demands a faster tempo;
  - **lenient**: the app demands less than the grade does;
  - **unanchored**: no board tests this.

### 3.1 Technique · scales

| L | App | ABRSM [V] | Trinity [V] | RCM [V] | Verdict |
|---|---|---|---|---|---|
| 0 | major each hand, 1 and 2 octaves (`scales-1/2`), Drills target **2.77** / rung 1.8; diatonic 3rds broken (`k-sharm-3/4`) | C maj, D min, 1 octave HS; C contrary over a 5th; ♩54 = 1.8 | C maj, A min, 1 octave HS, ♩60 | pentascales; 1-octave HS (Prep B) | content: 2 octaves strict +2 (ABRSM 2-octave HS = G1). **Drills tempo strict +3** (2.77 = G3) |
| 1 | minor 1 octave each hand (`scales-17`, Drills **3.47**); **hands together 2 octaves** (`scales-3`, 2.77) | C HT 1 octave; G, F, Am, Dm 2 octaves HS; C contrary 1 octave; 2.0 | 4 keys HS 1 octave; C contrary; chromatic contrary from D; 2.33 | 6 keys HS 2 octaves; C contrary HT; chromatic 1 octave; 2.3 | **HT 2 octaves strict +1** (ABRSM G2, Trinity G2, RCM L3). **Tempo strict +3** (3.47 = old G4) |
| 2 | contrary (`scales-4`), harmonic / melodic / natural minor HS and HT 1–2 octaves, chromatic HS + contrary (`scales-7`), pentatonic major / minor, from any degree; targets 2.77–**3.47** / rung 2.5 | 2 octaves HT (4 keys); C contrary 2 octaves; chromatic on D, 1 octave HS; 2.2 | HT 2 octaves; C contrary; chromatic similar from B♭; 2.67 | HS 2 octaves, 6 keys; formula C, G HT; 2.67 | content match; **Drills tempo strict +2** (3.47 = G4) |
| 3 | blues, Dorian HT, 1-2-3-5 cells, switching keys; Hanon 39–43 (`fingers-7`, 4.33); rung **3.3** | 2 octaves HT (more keys); E contrary; chromatic contrary on D; 2.67 | HT 2 octaves; E♭ contrary; 3.0 | HT 2 octaves; formula D; 2.67 | content match; **tempo strict +1** (3.3 = G4) |
| 4 | **a 3rd, 6th and 10th apart** (`scales-8`, `-13`, target 4.2); Lydian / Mixolydian / Dorian HS and HT (4.2); cycle of 12 keys (4.0); rung **4.0** | B♭, E♭, Bm, Cm HT; E♭ and C harmonic minor contrary; **first HT chromatic** (F♯); 3.33 | **staccato** appears; chromatic contrary; 3.33 | HT 2 octaves (7 keys); formula C harmonic minor; ~3.07 | **3rds / 6ths / 10ths apart strict +3 to +4** (ABRSM G7 = 3rd apart, G8 = 6th apart; RCM L10; Trinity none). **Tempo strict +1** |
| 5 | formula pattern (`scales-9`, 4.2); melodic minor a 3rd / 6th / 10th apart (`scales-35`); Phrygian, Locrian, bebop dominant; 6th-diminished; rung **4.8** | 2 octaves legato HT, 10 keys; **staccato** scales HS; D♭ and C♯ minor contrary; chromatic contrary a major 3rd apart; 4.0 | D♭, B, G♯m, B♭m; chromatic contrary; 3.67 | 2 octaves HT; formula; 3.47 | **3rd / 6th apart strict +2 to +3**; **tempo strict +1**; **staccato missing (lenient)**: no staccato-scale step at L5 (`control-1` is the only staccato scale, at L0) |
| 6 | **4 octaves HT in 16ths** (`scales-10`, `-32`, `-33`, `-36`): Drills target **5.87**; chromatic a minor 3rd / major 6th apart, 3 octaves (`scales-14`, 5.07); Harris scales | **first 4 octaves**, legato or staccato at the examiner's choice; chromatic 4 octaves; contrary 2 octaves; 4.8 | **first 4 octaves**; C major in 3rds, one hand, 1 octave (♩60); 4.0 | 4.0 (2 octaves) | content match (4 octaves = G6). **Tempo strict +2** (5.87 = G8). Chromatic m3 / M6 apart strict +1 to +2 (ABRSM G7 / G8) |
| 7 | jazz scales; Harris scales a 3rd / 6th / 10th apart, formula; rung **5.9** | 4 octaves; **a 3rd apart**; legato and staccato **double 3rds HS**, 2 octaves (𝅗𝅥46 / 54); chromatic a minor 3rd apart; 5.33 | E maj in 3rds, 2 octaves; cresc / dim; 4.33 | 4 octaves from L8; 5.07 | content match, **but no double-3rds-in-one-hand scale step at L7** (only `advanced-4` at L6, `fingers`): small **lenient** hole. **Tempo strict +1** |
| 8 | melodic and harmonic minor modes, whole-tone, diminished, bebop; 3 and 4 octaves; rung **7.0** | **a 6th apart**; legato double 3rds, staccato double 6ths HS; chromatic a major 6th apart; **whole-tone**; 5.87 | B maj and C harmonic minor in 3rds, 2 octaves (♩80); 4.67 | 4 octaves 5.87 (L9 octave scales; L10 a 3rd / 6th apart, 8.0) | content OK (wider: jazz modes); **tempo strict, diploma** (7.0 vs 5.87) |

### 3.2 Technique · arpeggios

| L | App | ABRSM [V] | Trinity [V] | RCM [V] | Verdict |
|---|---|---|---|---|---|
| 0 | major triads root position each hand, 1–2 octaves (`arpeggios-1`), raw 2.5 nps | C maj / D min, a 5th pattern HS; ♩52 = 1.73 | — | broken triad ♩60 (triplet 8ths), solid ♩72 | 2 octaves strict +2; tempo strict +2 |
| 1 | **none** | G maj / A min, 1 octave HS; 1.93 | broken chords HS, 1 octave | tonic triads + inversions, broken / solid HS | **lenient: gap** (PIANO-SUBAREAS already plans 3 steps) |
| 2 | **dominant 7th** (`arpeggios-4`), **diminished 7th** (`-5`), maj7 / m7 / ø7 (`-7`) | 4 keys, 2 octaves HS; 2.1 | arpeggios HS, 2 octaves | triads broken / solid | **strict +3 to +4**: dim 7th = ABRSM G5 (HS), dom 7th = ABRSM / Trinity / RCM **G6**; jazz 7ths = ABRSM Jazz G4–5 broken chords |
| 3 | **HT 2 octaves** (`arpeggios-3`); broken chords through inversions (`-8`); dom 7th from every chord tone, dim 7th from every note (`-10`, `-11`, raw 3.33) | **first HT arpeggios**, 2 octaves; 2.4 | HS, 2 octaves | triads HS 2 octaves | HT match. Dom / dim from every note **strict +3** and tempo = ABRSM G6 dom-7th speed (3.33) |
| 4 | one-hand inversions; 3 octaves HT; **4 octaves HT + contrary** (`-6`, raw **4.4**); dom / dim 7th **4 octaves HT** (`-16`, **4.4**); hand over hand; contrary dom / dim (`-15`) | 2 octaves HT; 2.67 | HS 2 octaves | tonic arpeggios HS 2 octaves | **strict +2 to +4**: 4 octaves = G6; contrary-motion arpeggios = Trinity G7; tempo 4.4 = **ABRSM G8** arpeggio speed |
| 5 | minor broken and blocked chords (`-14`) | 12 keys HT 2 octaves; **dim 7th on B HS** (first); 2.93 | **HT**, dim 7th from B | tonic, dominant 7th (chord) | content **lenient**: no 12-key HT arpeggio step is placed here (they sit at L3–L4) |
| 6 | broken four-note chords, alternate notes (`-17`, **5.47**); inversions HT 2 octaves (`-18`, 4.4) | **4 octaves HT; first dom 7ths; dim 7ths HT**; 3.33 | 4 octaves HT; dom 7th; dim 7th | dom 7th / dim 7th HS 2 octaves (♩92 8ths = 3.07) | inversions HT strict +1 (ABRSM G7, RCM L7). Alternate-note `-17` strict +3 (RCM L10 ♩96). **Tempo strict +2** (4.4 = G8; 5.47 ≫ G8) |
| 7 | inversions HT 4 octaves (`-19`, 4.4) | **1st inversion only**, 4 octaves; 3.73 | contrary-motion arpeggio | HT with inversions, 2 octaves; 4.0 | content match; tempo strict +1 |
| 8 | blocked chords through the inversions (`-13`) | **2nd inversion**; dom 7th; dim 7th; 4.4 | contrary, 4 octaves | 4 octaves 4.6 (L8); L9 ≈ 5.6; L10 6.13 | OK |

### 3.3 Technique · fingers

| L | App | Boards | Verdict |
|---|---|---|---|
| 0 | five-finger, Hanon 1 (target **2.77**), k-first | Trinity Initial: exercises [V] (slow, short) | content match; tempo strict (2.77 ≈ G3 scale speed) |
| 1 | held notes (`fingers-3`, `k-indep-1/9`) | Trinity "finger & wrist" exercises [V] | match |
| 2 | Hanon 2–5 HT (**4.2**), **Hanon in all keys, 16ths** (`fingers-6`, **4.4**), trills (3.33), repeated notes, two voices in a hand | G2 scale speed 2.2 (ABRSM) | **tempo strict +3** (4.2–4.4 = G5 speed on G2 material) |
| 3 | held chord, broken octaves, waltz / stride leaps | — | broken octaves: RCM octaves L9 → **strict** (+2 to +4) [RCM is the only anchor] |
| 4 | Hanon 6–10 HT (4.2), octave leaps | G4 3.33 | tempo strict +1 |
| 5 | **scales in octaves** (`advanced-1`, `-9`); Hanon 11–15 (5.07); ornaments | RCM octave scales **L9** [V]; ABRSM none | **octave scales strict +3**; Hanon tempo +1 |
| 6 | double 3rds and 6ths in one hand; leaps; measured trills 6–8 a beat; Hanon 16–20 | ABRSM double 3rds G7, 6ths G8 [V]; Trinity 3rds G6 [V] | match (Trinity) / strict +1 to +2 (ABRSM) |
| 7 | chromatic in octaves HT (`advanced-10`), staccato octaves, hand crossing, rotation, Czerny velocity | RCM chromatic in octaves **L10** [V] | strict +1 (at L=G, RCM L10 ≈ G8 [equivalence unverified]) |
| 8 | repeated notes, Hanon all keys (5.05) | — | OK |

### 3.4 Technique · hands

No board grades hand independence as a test. It lives in pieces: Bach inventions are ABRSM G5 [V, Invention 8 on 2025–26 G5]; 3-against-2 appears in pieces from about G5–G6 [unverified]; Trinity G8 sight reading has duplets and triplets [V].

| L | App | Verdict |
|---|---|---|
| 1 | — (0 steps) | sub-area exists, no steps: lenient gap (planned) |
| 2 | scale over a LH ostinato | match |
| 3 | legato against staccato; **a canon** (second hand a beat later) | canon strict +1 to +2 (invention texture = G5) |
| 4 | **polyrhythm 3:2, 4:3** (`advanced-2`); LH ostinato under a melody | 3:2 strict +1 to +2 [unverified anchor] |
| 5 | different rhythms per hand 3:2, 4:3 | match |
| 6 | a touch per hand, held note over triplets | match |
| 7 | polyrhythm hands swapped; register jumps | match |
| 8 | moving-figure polyrhythm; RH over walking bass | match |

### 3.5 Touch · dynamics

| L | App | ABRSM [V] | Trinity [V] | Verdict |
|---|---|---|---|---|
| 0–1 | no step (passages and variants only) | sight-reading f / p (Initial), mf / mp, hairpins (G1) | scales at mf; sight reading p / f, mf | **lenient**: no own step (PIANO-SUBAREAS plans 4) |
| 2 | one level; cresc up / dim down; accents | pp in sight-reading | scales at f or p | cresc / dim across a scale = Trinity **G7** → strict +4 for that item; the rest match |
| 3 | dim up / cresc down; contrary louder-out | — | — | strict (as above) |
| 4 | chromatic with dynamics | — | p or f arpeggios | match |
| 5 | **p and pp in 16ths** (5.07) | ff in sight-reading | — | tempo of the base = G6+ (strict +1) |
| 6–8 | no step (passages) | — | cresc / dim G7 | OK via passages; VAR cap problem stands (PIANO-SUBAREAS §4) |

### 3.6 Touch · balance

Boards assess balance inside pieces ("tone"), and Trinity exercises group 1, "tone, balance and voicing", runs from Initial [V].

| L | App | Verdict |
|---|---|---|
| 1–2 | no step (passages) | OK (pieces only, as boards) |
| 3 | top note louder; one hand louder | match |
| 4 | melody over Alberti | match (Alberti pieces about G2–G4 [unverified]) |
| 5–8 | passages; L6+ voicing inside one hand | match |

### 3.7 Touch · articulation

| L | App | Boards | Verdict |
|---|---|---|---|
| 0 | legato vs staccato on a **2-octave scale** | ABRSM sight-reading staccato Initial [V]; RCM pentascales staccato Prep A [V]; staccato **scales** ABRSM G5, Trinity G4 [V] | the skill matches; a 2-octave staccato scale is strict +4 → make L0 a five-finger figure |
| 1 | portato | ABRSM tenuto in sight-reading G4 [V] | strict +2 to +3 |
| 2–5 | no step (variants) | staccato scales G4–G5 | **lenient** at L4–L5: no staccato-scale step (see §3.1 L5) |
| 6 | legato, staccato, portato HT | ABRSM G6: legato or staccato 4 octaves [V] | match |
| 7–8 | passages | ABRSM G7–G8 staccato 3rds / 6ths [V] | covered by passages + `advanced-3` (fingers) |

### 3.8 Touch · pedal

| L | App | Boards | Verdict |
|---|---|---|---|
| 2 | `control-10`, `k-pedal-1` legato pedal (practice, no rank) | pieces with pedal marks from Initial, optional [V] | OK as practice |
| 4 | syncopated pedal, change with the harmony (rank starts) | Trinity sight reading "simple pedalling" **G5**; ABRSM sight-reading pedal **G6** [V] | match within 1–2 |
| 5 | **half-pedal over a held bass** | no board names half pedalling [unverified]; Romantic G7–8 repertoire | **strict +2** (move to L7) |
| 6–8 | passages only | Trinity G6 "required but not always marked" [V] | OK |

### 3.9 Time · pulse

| L | App | Boards | Verdict |
|---|---|---|---|
| 0 | none yet (3 planned) | ABRSM / Trinity clap the pulse, Initial; ABRSM G1 strong beat [V] | match once built |
| 2 | swing 8ths, click on 2 and 4 (`k-vocab-1`) | ABRSM Jazz G1–2: clap on the last beat / beat 2 [V] | match (jazz) |
| 3–8 | variants, `k-vocab-10` at L8 | Jazz G3–5: clap on a set beat / quaver [V] | OK |

### 3.10 Time · subdivision

| L | App | ABRSM sight-reading [V] | Verdict |
|---|---|---|---|
| 2 | 8ths, **triplets**, 16ths over the beat; **hemiola** | G2 dotted rhythms; G3 semiquavers; **triplets G6** | triplets and hemiola strict +3 to +4 (split them: 8ths and 16ths at L2–3, triplets L5–6, hemiola L6) |
| 4 | 3:2 and 4:3; displacement | G5 simple syncopation | strict +1 to +2 |
| 5 | **5:4, 5:3, 7:4** between the hands | none at any grade | **strict: diploma** → L8 or beyond |
| 6 | **metric modulation** | none at any grade | **strict: diploma** → L8 or beyond |

### 3.11 Time · odd meters

| L | App | ABRSM [V] | RCM [V] | Verdict |
|---|---|---|---|---|
| 3 | 5/4, 7/8 (practice) | — | — | OK as practice |
| 4 | **7/8 shells** (rank starts) | G6: 5/8, 5/4, 9/8; G7: 7/8, 7/4 (sight-reading); Jazz G5: 5-time aural | any metre L9 | **strict +2 to +3** → rank from **L6** (5/4, 5/8) |
| 5 | 9/8 shells | G6 | — | strict +1 |
| 6 | 9/8 first / last group; change on a group boundary | G6–G7 | — | match |
| 7 | the next chord an 8th early | G7 | — | match |
| 8 | 9/8 cycle | G8: 12/8, changing metres (Trinity) | L9 | match |

### 3.12 Harmony · building

No board tests chord building at the keyboard directly.

| L | App | Anchors | Verdict |
|---|---|---|---|
| 0 | triads on every degree, arpeggiated | RCM tonic triads (Prep A–L3); Trinity I, V (Initial) [V] | match |
| 1 | **7th chords on every degree**; chord symbols | RCM dom 7th chord **L5**, dim 7th L6; Trinity 7ths **G6** [V] | **strict +4 to +5** → L4–L5 |
| 2 | 7th chords root position; **shells ii–V–I** | ABRSM Jazz G1–5: no voicings [V] | shells strict (jazz-only; no board before Jazz Performance G6) |
| 3 | **rootless A / B**; altered dominants; shells on every degree; block triads | ABRSM Jazz Performance G6–8 "comping voicing" [V] | **strict +3** (the app's own anchor puts rootless at T4 = G5) |
| 4 | upper-structure triads; triad inversions on every degree | RCM triad inversions from L1 [V] | upper structures strict (diploma jazz); inversions **lenient** (RCM L1–3) |
| 5 | drop 2, 9ths, quartal, 7th-chord inversions | RCM four-note chords L7–8 [V] | strict +2 |
| 6–8 | drop 3, drop 2&4, two-hand, tensions, colours | jazz diploma territory [unverified] | OK at L8, strict at L6–7 |

### 3.13 Harmony · connecting

| L | App | Anchors | Verdict |
|---|---|---|---|
| 0 | I–IV–V–I in C, G, F; **all 12 keys major and minor** (`cadences-3`) | Trinity improvisation I, V (Initial), IV (G2) [V]; RCM I–V–I L5, I–IV–V–I **L7** [V] | C, G, F match (Trinity); 12 keys strict +2 |
| 2 | **I–IV–I6/4–V7–I**; plagal, deceptive; ii–V–I triads; voice leading | RCM cadential 6/4 progression **L9**; ABRSM aural cadences G6–G8 [V] | cadential 6/4 strict +5 to +6; plagal / deceptive strict +3 (keyboard-harmony tradition puts these about G5 [unverified]) |
| 3 | shells / guide tones over the ii–V family; borrowed iv | jazz only | strict (jazz) |
| 4–5 | ii6–V7–I, circle, V/V; secondary dominants to every degree; rootless | Trinity 7ths G6, iii G7 [V] | strict +1 to +2 |
| 6–8 | Neapolitan, augmented 6th, rule of the octave, tritone subs, backdoor, mediants | ABRSM theory G6–8 [unverified for keyboard] | match |

### 3.14 Comping

| L | App | Anchors | Verdict |
|---|---|---|---|
| 2 | pop LH root + RH triad, bossa, ponchando, gospel plagal | none (ABRSM Jazz G1–5 has no comping) [V] | **unanchored gate**: pop root + triad is beginner material, but Latin and gospel comping at L2 has no board |
| 3–4 | Charleston, montuno, reggae, rootless rhythms | — | unanchored |
| 5 | free comping by rule; lead sheet | RCM lead-sheet realisation (option) **L5** [V] | match |
| 6–8 | through the head: roots → rootless → drop 2; band styles | ABRSM Jazz Performance G6–8 comping voicing [V] | match |

### 3.15 Solo piano · left hand

| L | App | Anchors | Verdict |
|---|---|---|---|
| 0 | bass register | — | OK |
| 1 | Alberti, shells | Alberti pieces about G1–G3 [unverified] | OK |
| 2 | **stride single + octaves; stride with 10ths** (`accomp-4`); walking roots; Type A / B shells | ABRSM Jazz G1–5 arrangements; stride with 10ths is advanced (G7+) [unverified] | **`accomp-4` strict +5** (10ths at L2); octave stride strict +2 |
| 3 | boogie, **stride tenths** (`k-nola-4`) | — | strict +4 |
| 4–6 | boogie walking line, walking through changes, LH 10ths ballad | — | OK at L6; walking 10ths L6 strict +1 |
| 7–8 | stride tenths, broken tenths, stride on standards in all keys | — | match |

### 3.16 Solo piano · melody with chords

| L | App | Anchors | Verdict |
|---|---|---|---|
| 2 | melody + bass notes | ABRSM G1–G2 pieces are melody + bass [V, via the repertoire] | match |
| 3–4 | + two-note shells, bass shells | ABRSM Jazz G3–5 arrangements | match |
| 5 | triads under the melody; melody over shell stride | RCM lead-sheet option L5 [V] | match |
| 6–8 | four-note RH, locked hands, drop 2 / drop 3 under the melody | ABRSM Jazz Performance G6–8 [V] | match |

### 3.17 Improvisation · vocabulary

| L | App | ABRSM Jazz [V] | Verdict |
|---|---|---|---|
| 2 | 1-2-3-5 digital patterns | G1–2: improvised solos on a mode / pentatonic; no lick list | OK (patterns are scale-level work) |
| 3–4 | approach lick 1 into degrees, 3rds, triads; 24 orders of 1-2-3-5 | G3–4: blues, Dorian, Mixolydian, Lydian | match |
| 5 | **bebop lines over ii–V–I, minor ii–V–i, altered** | G5 Jazz scales + standards-style tunes; no bebop line demanded | strict +1 to +2 |
| 6 | lines over **jazz blues and rhythm changes** | Jazz Performance G6–8: Real Book standards (e.g. "There Will Never Be Another You"), "suitable jazz vocabulary" | rhythm changes strict +1 to +2 (an L7–8 tune) |
| 7–8 | standards, Coltrane matrix | G7–G8 / beyond | Coltrane = diploma (L8 or beyond) |

### 3.18 Improvisation · lines

| L | App | Trinity improvisation [V] | ABRSM Jazz [V] | Verdict |
|---|---|---|---|---|
| 0–1 | drone; play two, rest two | Initial: 4 bars over I–V; G1: 8 bars over I–V | G1: 2-bar call-and-response answers | match |
| 2 | guide tones ii–V–I; chromatic approach; Dorian drone | G2: 8 bars, adds IV | G2: blues and pentatonic | guide tones strict +1 (jazz ii–V is a G3–G4 skill) |
| 3 | Harris triads, 3-to-9, call and response | G3: adds ii | G3: Dorian, Lydian | match |
| 4 | improvise on guide tones; enclosures | G4: 12 bars, minor | G4: swing / rock / Latin feels | match |
| 5 | Harris rules, brothers, triad pairs | G5: adds vi, 2 chords a bar | G5 | strict +1 |
| 6 | target notes over blues, minor blues, rhythm changes | G6: 7ths, 16 bars | Performance G6 | match (rhythm changes: +1) |
| 7–8 | Harris pivots, important minor, triad-pair lines | G8: 9ths, suspensions | Performance G7–8 | match |

### 3.19 By ear · play back

| L | App | ABRSM aural [V] | RCM playback [V] | Verdict |
|---|---|---|---|---|
| 0 | one note; three notes | sung 1-bar echoes, tonic–mediant | 4 notes, first 3 degrees (Prep A) | match |
| 1 | intervals up, down and together | sung echoes | 5 notes, first 5 degrees | match |
| 2 | 2-bar melody; **bass line of 4 chords; a progression by ear** | echoes tonic–dominant | 5 notes | melody match; bass line and progression **strict +5 to +6** (ABRSM G7–8 chord naming; RCM L8 progression naming) |
| 3 | **harmonise a melody with I, IV, V** | octave echoes; spot a change | 5–6 notes | **strict: RCM L10** (+7) → L8 |
| 4 | one bar of chord tones (jazz phrase) | **play back a melody from memory** (first) | 6–8 notes | OK |
| 5 | **two parts: melody and bass**; approach notes | G5 melody playback | up to 8 notes | two parts strict +1 to +2 (ABRSM G6 upper part, G7 lower part, G8 lowest of 3; RCM L9) |
| 6 | ii–V–I shells / rootless by ear; enclosures | upper part of 2 parts; cadence perfect / imperfect | full scale, 9 notes | jazz progressions strict (ABRSM identifies cadences only) |
| 7 | 8 bars: secondaries and inversions | lower part; names 2 cadence chords; modulation | 10 notes | strict +1 |
| 8 | tritone subs, altered, 12-bar blues, AABA bridge | names 3 chords incl. inversions | 11 notes | jazz content beyond G8 |

### 3.20 By ear · transposition

| L | App | Boards | Verdict |
|---|---|---|---|
| 2–8 | first level L2 (owner-approved); `k-ear-8` "transpose a melody" at L4 | **no board requires transposition at any grade** (ABRSM, Trinity, RCM full-text search, [V]; AMEB piano not found [unverified]) | **strict as a gate**: proposal in §5, owner question §6 Q3 |

### 3.21 Sight-reading

| L | App (tempo target) | ABRSM [V] | Trinity [V] | RCM [V] | Verdict |
|---|---|---|---|---|---|
| 0 | five-finger melodies; treble clef | 4–6 bars, HS, 5-finger, C / Dm, f / p, staccato | C, p / f | 2 four-note melodies | match |
| 1 | bass clef; five-finger each hand; 8ths and rests | 3/4; G, F, Am; slurs, hairpins | G, Am | 4 bars between hands (L1) | match |
| 2 | wider range, HT; position shifts; melody over held notes | **HT**; D, Em, Gm; dotted; ties | dotted, ties | — | match (position shifts = G3, +1) |
| 3 | melody over moving bass; sharps / flats, accidentals | up to 8 bars; **3/8**; A, B♭, E♭, Bm; two-note chords; semiquavers | D minor; slurs | 4 bars HT | **lenient**: no 3/8, no semiquaver item |
| 4 | minor keys, both hands | **6/8**; anacrusis; chromatic notes | E minor; staccato, accents | E minor | **lenient**: compound time missing |
| 5 | LH chords under the melody | 8–12 bars; 4-part chords (2 a hand); syncopation; E, A♭, F♯m, Cm | **6/8**; semiquavers; rit. / accel.; **simple pedalling**; modulation to the dominant | 8 bars, ≤ 2♯/♭; **lead-sheet option** | **lenient**: no 6/8, no pedal, no lead sheet |
| 6 | RH double notes over a bass; **quick study 3/4 and 6/8** | 12–16 bars; **9/8, 5/8, 5/4**; triplets; **clef changes**; **pedal** | pedalling required; F♯, Cm | 8 bars, ≤ 3♯/♭ | **lenient**: odd metres, clef changes, pedal missing |
| 7 | four voices, chorale | 16–20 bars; **7/8, 7/4**; tempo changes; 8va; una corda | 9/8; any related key | 8–12 bars | **lenient**: no irregular metres or tempo changes |
| 8 | ornaments; changing metres 4/4–3/4–2/4; lead sheet with hits; quick study any key | ~1 page; 12/8; 3-part chords in a hand; spread chords; ornaments; accelerando | changing time signatures; duplets / triplets; double sharps / flats | up to 16 bars, any metre (L9–10) | match, except length (1 page) [app length not checked] |

**Tempo.** Reading targets run 1.3–3.2 nps (♩56–96). ABRSM sets no reading tempo. The app is not too strict here.

### 3.22 Repertoire · pieces

The library is placed at L N ≈ G N (CLASSICAL-CATALOGUE). 54 of its 124 pieces are on ABRSM 2025–26 [V via the catalogue]. That agrees with the owner's rule.

**Mismatches between the 9 `k-classic` drill excerpts and the catalogue:**
- `k-classic-6` (Bach Prelude in C, BWV 846, excerpt) is at **L4**. The catalogue places the full prelude at **L7** [memory]. Either the excerpt is easier, or the step is strict +3: check the excerpt.
- `k-classic-4` (Für Elise, the opening) is at L2. The full piece is at L6 [memory]. The A section alone is about G3 [unverified]: strict +1.
- `k-classic-8` (Invention 13) is at L6; the catalogue has it at L5. This one is lenient −1, which is fine.
- The rest match: Ode to Joy L0, Petzold Minuet L1, La Candeur L2, Clementi Op.36/1 L3, Invention 8 L5 (ABRSM G5 [V]), Prelude in C minor L7.

### 3.23 Repertoire · memory

| L | App | Boards [V] | Verdict |
|---|---|---|---|
| 1–7 | a required sub-area from L1 (score-hidden run) | ABRSM and Trinity: no marks; RCM: optional bonus (2 marks a piece) to L8 | **strict as a gate** |
| 8 | required | RCM L9–10: −1 a piece read (expected); ARCT compulsory | match |

Scales and arpeggios are played from memory on every board [V]. Every technique take in the app is already from memory, so that part matches.

## 4. Too lenient or too strict, per level (summary)

| Level | Strict | Lenient | Net |
|---|---|---|---|
| L0 | Drills tempo 2.77 nps (G3) on scales and fingers; 2-octave scales and arpeggios; staccato scale; cadences in 12 keys | no dynamics step | strict |
| L1 | HT 2 octaves; scale tempo 3.47 (G4); **7th chords on every degree**; memory and Alberti gates | **no arpeggio step** | strict |
| L2 | **dom 7th and dim 7th arpeggios** (G5–G6); Hanon 16ths at G5 speed; cadential 6/4; progressions and bass lines by ear; stride with 10ths; triplets and hemiola; transposition gate; comping gate | — | very strict |
| L3 | dom / dim 7th from every note; rootless voicings; harmonise by ear (RCM L10); canon; tempo +24 % | sight-reading 3/8 and semiquavers | strict |
| L4 | **3rds / 6ths / 10ths apart** (G7–8); 4-octave and contrary arpeggios at G8 speed; **odd-meter gate**; tempo +20 % | sight-reading 6/8 | very strict |
| L5 | scales in octaves (RCM L9); 5:4 and 7:4; half pedal; bebop lines; tempo +20 % | staccato scales; 12-key HT arpeggios not here; sight-reading pedal and lead sheet | strict |
| L6 | scale tempo 5.87 (G8); metric modulation; alternate-note arpeggios | sight-reading odd metres, clefs, pedal | strict |
| L7 | tempo +11 % | double 3rds scale step; sight-reading irregular metres | about even |
| L8 | rung tempo 7.0 (diploma) | — | strict (diploma) |

**Overall: the app is too strict.** In tempo, the scale sits one grade high from L3 up. In content, technique and ear sit 2–5 levels early at L1–L5. The lenient spots are few: the arpeggio gap at L1, missing sight-reading features at L3–L7, and missing staccato and dynamics steps. None of them lets a Grade-6 player reach Level 8. The real risk runs the other way: Grade-6 to Grade-8 pianists are shown one level or more **below** their grade.

## 5. Corrections

### 5.1 The scale (do first; everything else assumes it)

1. **Map Level = Grade.** Pre-grade L0, G1 L1, G2 L2, **G3 L3**, G4 L4 … G8 L8. Diploma-level content moves to **"beyond L8"**: practice and badges, never a gate (owner Q1).
   - `tierOfGrade`: `g <= 0 ? 0 : Math.min(8, g)`, with diploma tagged 9 → shown as "L8+".
   - `tierOfRating`: the same mapping.
   - `T_TIER_NAME`: one grade per level; L8 "Grade 8"; drop "Grades 2–3".
2. **Re-tier the existing content tiers.**
   - T0–T1 keep their tier.
   - T2 splits into L2 / L3 by tempo or content: Grade-2 material stays at L2, Grade-3 material goes to L3.
   - T3 … T7 become L4 … L8.
   - T8 goes beyond L8.
   - This is one mechanical pass over `TIER_OVERRIDE`, `topLadder` mins and maxes, the Appendix B cells, and the stored passes (the rule-11 refile), followed by §5.2's content moves.
3. **Speeds** (`BENCH_NPS`, stages.ts) → the current ABRSM speeds: `[1.8, 2.0, 2.2, 2.67, 3.33, 4.0, 4.8, 5.33, 5.87]`, with diploma 7.0 kept beyond L8.
   - `SPEED_NPS` (the speed stage: the next grade's speed) → `[2.0, 2.2, 2.67, 3.33, 4.0, 4.8, 5.33, 5.87, 7.0]`.
4. **`EXAM_NPS`** (generate.ts) → the 2021–2028 syllabus:
   - scales `[2.0, 2.2, 2.67, 3.33, 4.0, 4.8, 5.33, 5.87]`;
   - arpeggios `[1.93, 2.1, 2.4, 2.67, 2.93, 3.33, 3.73, 4.4]`.
   
   Today's values are the pre-2021 G4–G6 speeds (3.47 / 4.2 / 5.07).
5. **`BOUNDS.piano`** (tierBounds.ts) → midpoints of the new speeds: `[1.9, 2.1, 2.45, 3.0, 3.65, 4.4, 5.05, 5.6]` (≥ 5.6 = L8).
6. **Drills-menu targets match the rung targets** (the no-two-layers rule). A level with no stated speed takes its content tier's speed, not start × 1.25. Examples:
   - `scales-1/2` and `fingers-1/2` drop from 2.77 to **1.8** (L0);
   - `scales-17` drops from 3.47 to **2.0** (L1);
   - the L2 scale levels (`scales-6/7/15/16/18`) drop from 3.47 to **2.2**.
7. **Arpeggio factor.** Keep 0.78 (RCM). At L5–L7 it is about 10 % stricter than ABRSM, which is within "roughly".

### 5.2 Content moves (levels on the new scale)

| Step(s) | Now | Move to | Why |
|---|---|---|---|
| `arpeggios-4` dom 7th, `-5` dim 7th | L2 | dim 7th **L5**, dom 7th **L6** (HS first, HT 4 octaves L6) | ABRSM G5 / G6, Trinity G5 / G6, RCM L6 |
| `arpeggios-7` maj7 / m7 / ø7 | L2 | **L4** | ABRSM Jazz G4–5 broken 7th chords |
| `arpeggios-10/11` from every chord tone | L3 | **L6–L7** | follows dom / dim 7th |
| `arpeggios-6`, `-16` 4 octaves HT, contrary | L4 | **L6** (contrary **L7**) | ABRSM G6 4 octaves; Trinity G7 contrary |
| `arpeggios-17` alternate notes | L6 | **L8** | RCM L10 |
| new: arpeggios L1 (1 octave HS triads, broken chords) | none | **L1** | ABRSM G1, Trinity G1 (already planned) |
| `scales-3` HT 2 octaves | L1 | **L2** (L1 = HT 1 octave, C major) | ABRSM G1 / G2 |
| `scales-8`, `-13`, `-35`, `-39` a 3rd / 6th / 10th apart | L4–L5 | 3rd apart **L7**, 6th / 10th apart **L8** | ABRSM G7 / G8, RCM L10 |
| `scales-14` chromatic m3 / M6 apart | L6 | **L7 / L8** | ABRSM G7 / G8 |
| new: staccato scales | none | **L5** (variant or step) | ABRSM G5, Trinity G4 |
| new: double 3rds scale (legato, HS, 2 octaves) | `advanced-4` L6 | keep L6, add a 2-octave form at **L7** | Trinity G6, ABRSM G7 |
| `advanced-1/-9` scales in octaves | L5 | **L8** | RCM L9 |
| `k-keyx-1/-6` broken octaves | L3 | **L5** | octave span; RCM L9 for octave scales |
| `fingers-6`, `-15` Hanon 16ths | L2 | keep at L2 at **≤ 2.2 nps**; 16ths at L4+ | tempo |
| `k-sharm-11/12` 7th chords on every degree | L1 | **L4** | RCM 7th chords L5; Trinity 7ths G6 |
| `voicings-4` rootless, `k-sharm-57/58` shells on every degree | L3 | **L4–L5** | app anchor (rootless T4 = G5); ABRSM Jazz Performance G6 |
| `cadences-2` cadential 6/4; `-6/-7` plagal / deceptive | L2 | **L4** | RCM L9 (6/4); keyboard-harmony tradition about G5 [unverified] |
| `cadences-3` 12 keys | L0 | **L2** (L0 keeps C, G, F) | Trinity I–V–I, RCM L5 |
| `accomp-4` stride with 10ths, `k-nola-4` | L2 / L3 | **L6–L7** | 10ths are advanced |
| `accomp-3`, `k-nola-1/2` octave stride | L2 | **L4** | |
| `k-ear-5/6` bass line / progression by ear | L2 | **L5–L6** | ABRSM G7 chord naming; RCM L8 |
| `k-ear-7` harmonise by ear I–IV–V | L3 | **L8** | RCM L10 |
| `k-ear-9` two parts by ear | L5 | **L6–L7** | ABRSM G6 upper / G7 lower |
| `k-rhythm-1` triplets, `-3` hemiola | L2 | 8ths / 16ths L2–3; triplets **L5**; hemiola **L6** | ABRSM triplets G6 |
| `k-rhythm-6` 5:4 / 7:4, `-7` metric modulation | L5 / L6 | **beyond L8** | no board |
| `k-odd` rank start | L4 | **L6** (5/4, 5/8, 9/8), 7/8 **L7** | ABRSM G6 / G7 |
| `k-pedal-3` half pedal | L5 | **L7** | Romantic G7–8 repertoire |
| `control-1` staccato on a 2-octave scale | L0 | L0 on a **five-finger** figure; scale form **L5** | ABRSM staccato scales G5 |
| `control-4/-13` cresc / dim across a scale | L2–L3 | **L5–L6** | Trinity cresc / dim scales G7 |
| `k-bebop-4/5` blues, rhythm changes | L6 | blues **L6**, rhythm changes **L7** | ABRSM Jazz Performance G6–8 |
| `jazz-9`, `k-bebop-10` Coltrane | L8 | **beyond L8** | diploma |
| `k-classic-6` BWV 846 excerpt | L4 | check the excerpt; whole prelude **L7** (catalogue) | consistency |

### 5.3 Demands to add (where the app is lenient)

- **Sight-reading** (CG / `k-read` generator):
  - 3/8 and semiquavers at L3;
  - **6/8 and anacrusis at L4**;
  - pedal marks and a lead-sheet item at L5;
  - 5/8, 5/4, 9/8, triplets and clef changes at L6;
  - 7/8, tempo changes and 8va at L7;
  - length about one page at L8.
- **Arpeggios at L1** (already planned in PIANO-SUBAREAS, 3 steps).
- **Dynamics steps at L0–L1:** f / p on a five-finger figure (planned).
- **Staccato scales at L5** and a **double-3rds scale at L7** (§5.2).

### 5.4 Gates no board has (proposal; owner decides, §6)

| Sub-area | Now | Proposal |
|---|---|---|
| transposition | required from L2 | **practice and credit only**, not a promotion gate below L8. 12-key drills already train it. If kept as a gate, start it at **L5**, and label it as an app-specific (jazz) demand |
| memory | required from L1 | **optional credit** to L7 (RCM style); **required at L8** (RCM L9–10) |
| comping | required from L2 | gate from L2 only in jazz / pop style focus; in classical focus from **L5** (RCM lead-sheet option) |
| odd meters | required from L4 | from **L6** (§5.2) |

## 6. Owner questions (each with my default)

1. **Diploma content after the remap: "beyond L8" or folded into L8?** Default: **beyond L8**, shown as "L8+": practice and badges only. If it is folded in, L8 asks more than Grade 8, which is the same problem again.
2. **Which board breaks ties?** Default: **ABRSM** for tempo and for technique content, since the app's Level ≈ ABRSM Grade. Trinity and RCM are cross-checks.
   - Trinity's minimum tempos are lower than ABRSM's from G5 (4.67 vs 5.87 nps at G8).
   - RCM puts 3rds and 6ths apart at L10.
3. **Transposition as a gate?** Default: **no gate**; practice credit only (§5.4). It reverses the 2026-12-11 "L2" approval, because no board requires it.
4. **Memory as a gate?** Default: **optional to L7, required at L8.**

## 7. Sources

- ABRSM Piano Practical Grades 2025 & 2026: https://www.abrsm.org/sites/default/files/2024-06/Piano%202025%20&%202026%20Prac%20syllabus%2020240524_access.pdf. Scales pp.13–14, sight-reading p.16, aural pp.45–52, marks p.57. It states that scales, sight-reading and aural are unchanged from the preceding syllabus.
- ABRSM Piano 2027 & 2028: https://www.abrsm.org/sites/default/files/2026-06/Piano%20Practical%20Grades%20Qualification%20Specification%202027%20&%202028.pdf. Speeds p.14 ("general guide", four-quaver groups); requirements unchanged.
- ABRSM Jazz Piano Grades 1–5: https://www.abrsm.org/sites/default/files/2023-12/jazz-piano-syllabus-grades-1-5.pdf. The scale speeds are in *Jazz Piano Scales* only [unverified].
- ABRSM Jazz Piano Performance Grades from 2026: https://www.abrsm.org/sites/default/files/2025-09/Jazz%20Piano%20Performance%20Grades%20Syllabus%20from%202026.pdf
- Trinity College London Piano, from 2023: https://trinitycollege.com/resource?id=9079 (technical work tables, supporting tests, improvisation).
- RCM Piano Syllabus 2022: https://teacherportal.rcmusic.com/getattachment/57f3734d-97e5-4777-b67e-4b1111ee31a3/piano-syllabus-2022-edition.pdf. Technical tests read from page images. Two values are [unverified]: the L4 and L9 tempo note value, and the Prep B unit.
- AMEB: the syllabus PDF was not reachable (403). The FAQ (UWA AMEB notes) is the only source used [unverified].
- Berklee audition guidelines: college.berklee.edu, from search excerpts only [unverified].
- App: src/engine/contentTier.ts, src/engine/drills/{tiers,tierBounds,stages,targetTempo,generate,topLadder}.ts; docs/PIANO-SUBAREAS.md (appendix); docs/CLASSICAL-CATALOGUE-2026-12-01.md.

## 8. Built (2026-12-12)

**Owner decisions applied (2026-12-11).** Level N = ABRSM Grade N; diploma content goes beyond Level 8; ABRSM breaks ties; memory optional until L7, required at L8; transposition stays a required By ear gate (the §5.4 "no gate" default is overruled).

### 8.1 What "remap" means in the build, and why the content tiers did not shift by one

§5.1 item 2 reads "T3 … T7 become L4 … L8". The build applies that shift **to everything that was tiered by speed**, and **not** to the hand-placed content tiers. The reason is §3's own measurement:
- §3 compared each content tier at its number with the grade of the same number, and found the content **matching** at L3–L8 almost everywhere: blues and Dorian at L3 = ABRSM G3; 4-octave scales at L6 = ABRSM G6 ("content match"); arpeggios hands together at L3 = G3; the k-classic excerpts at L1–L7 (Invention 8 at L5 = ABRSM G5). What was one grade high was the **speed** (§1.2: "too strict +24 % … +11 %") and the tier **names**.
- Shifting the hand-placed tiers too would correct the same offset twice: the 4-octave scales would sit at L7 on Grade-6 material, and a Grade-6 pianist would be credited Level 7 for Grade-6 work (the opposite error).
- So **Level 3 keeps its steps**: nothing of the old T2 moves to L3 and nothing of the old T3 moves to L4. The coordinator's guard (no area × level cell empties) is `tests/calibCells.test.ts`; the only empty cells are the five that §5.2's own moves empty (8.4).

What did move:
| Piece | Before | After | File |
|---|---|---|---|
| The speed of each level | `BENCH_NPS` [1.8, 2.0, 2.5, 3.3, 4.0, 4.8, 5.3, 5.9, 7.0] | **`PIANO_GRADE_NPS`** [1.8, 2.0, 2.2, 2.7, 3.3, 4.0, 4.8, 5.3, 5.9] (Initial ♩54; ABRSM 2021–2028 G1–G8, to 0.1) | tierBounds.ts; stages.ts reads it |
| Speed stage | [2.2, 2.67, 3.47, 4.2, 5.07, 5.33, 5.87, 6.5, 7.5] | the next level's speed: [2.0 … 5.9, 7.0]; L8 → the diploma 7.0 (beyond L8) | stages.ts `SPEED_NPS` |
| `EXAM_NPS` (the Drills levels) | pre-2021 (G4 3.47, G5 4.2, G6 5.07); arpeggios ABRSM | scales = `PIANO_GRADE_NPS` G1–G8; arpeggios = the same × 0.78 (the rung's own target); diploma 7.0 / 5.46 | generate.ts |
| `BOUNDS.piano` | [1.9, 2.1, 2.8, 3.6, 4.4, 5.0, 5.6, 6.5] | midpoints [1.9, 2.1, 2.45, 3.0, 3.65, 4.4, 5.05, 5.6] | tierBounds.ts |
| nps rung spans | `max` = the old tier's speed | `max` ≥ 3 → one level up, capped at 8, so a span's top keeps its speed (old T3…T7 speed = L4…L8) | topLadder.ts `calibratePiano` |
| `T_TIER_NAME` | T2 "Grades 2–3", T3 "Grade 4" … T8 "Diploma" | one grade per level, L8 "Grade 8"; index 9 "Beyond Level 8 (diploma)" | tiers.ts |
| `tierOfRating` | | **numbers kept.** The path ratings it reads were set against the app's content: the levels it derives already match (k-classic, §3.22); the r′ − 1 → r′ change would put Invention 8 at L6 and the C-minor prelude at L8. Comment rewritten | tiers.ts |
| `tierOfGrade` | | **unchanged**: its only reader is the guitar's Appendix B `G` cells (see §9) | contentTier.ts |

### 8.2 One source for the speeds; the Drills-menu caps are a follow-up

- **One table.** `PIANO_GRADE_NPS` (tierBounds.ts) feeds the key-ladder rungs (`BENCH_NPS`, `SPEED_NPS`), the tier bounds and the Drills levels' exam speeds (`EXAM_NPS`, so every level written with `SN[g]` / `SA[g]` reads the new table). Arpeggios are the scale speed × 0.78, the rung's own factor, so a Drills arpeggio level and its rung agree (ABRSM's own arpeggio speeds sit nearer the scale speed at G1–G3; a follow-up if the owner wants those instead).
- **Rounded to 0.1 n/s**, as the old table was (G3 2.67 → 2.7, G4 3.33 → 3.3, G7 5.33 → 5.3, G8 5.87 → 5.9). With 2.67 a stage's goal was ♩80 in 8ths (2.67) but ♩53 in triplets (2.65): the key session's goal moved when the note value changed, and the no-stall sweep's I1 failed. `stages.ts targetNps` now reads a level's exam speed itself (never above the item's whole-♩ target), so 3.3 n/s is 3.3 in 8ths, triplets and 16ths alike.
- **Not shipped: the per-level cap** (a scale-like level never targets more than its own level's speed, and a level with no stated speed takes its level's speed: the doc's `scales-1/2` 2.77 → 1.8, `scales-6/7/15/16/18` → 2.2, `scales-10` 5.87 → 4.8). Built and unit-tested (`gradeSpeeds.ts`), it broke four principle sweep checks (achievement memory topic ↔ key twice, the spiral's return notch, the no-stall I4 after a quarters miss), all on the A♭ / C / G scale both hands (`scales-3`) once its target fell from ♩83 to ♩66 with a ♩53 start. Each is a coach edge reached by the new numbers, not a wrong cap; fixing them is engine work for its own round. The patch is kept for that round.
- Levels with no stated speed keep start × 1.25 (unchanged).

### 8.3 Step moves (§5.2), as built

Each at its ABRSM grade. Rung levels move in `topLadder.ts PIANO_RUNG_MOVES` (a rung never moves down); the others are `TIER_OVERRIDE` rows tagged `CALIBRATION-PIANO-GRADES §5.2` with the reason.

| Step | Before → after |
|---|---|
| `arpeggios-5` dim 7th / `-4` dom 7th / `-7` 7th chords | 2 → 5 / 6 / 4 |
| `arpeggios-11` / `-10` from every note / chord tone | 3 → 6 / 7 |
| `arpeggios-6`, `-16` 4 octaves HT; `-15` contrary; `-17` alternate notes | 4 → 6; 4 → 7; 6 → 8 |
| `scales-3` HT 2 octaves | 1 → 2 |
| `scales-8`, `-13`, `-35`, `-39`, `-14` apart | the 3rd-apart forms → 7, the 6th / 10th → 8 (split by spec) |
| `advanced-1/-9` octave scales; `k-keyx-1/-6` broken octaves | 5 → 8; 3 → 5 |
| `k-sharm-11/12` 7th chords on every degree; `voicings-4`, `k-sharm-57/58` | 1 → 4; 3 → 4 |
| `cadences-2/-6/-7`; `cadences-3` (minor, 12 keys) | 2 → 4; 0 → 2 |
| `accomp-3`, `k-nola-1/2` octave stride; `accomp-4`; `k-nola-4` | 2 → 4; 2 → 6; 3 → 7 |
| `k-ear-5` / `-6` / `-7` / `-9` | 2 → 5 / 2 → 6 / 3 → 8 / 5 → 6 |
| `k-rhythm-1` triplets option; `-3` hemiola; `-4` 5/4 + 7/8 | option 1 → 5; 2 → 6; 3 → 6 |
| `k-odd-3/-4` (9/8) / `-1/-2/-5/-6` (7/8) / `-7` | → 6 / → 7 / 8 |
| `k-pedal-3` half pedal; `control-1` staccato scale; `control-4` / `-13` | 5 → 7; 0 → 5; 2 → 5 / 3 → 6 |
| `k-bebop-5` rhythm changes (`-4` blues stays 6) | 6 → 7 |
| **Beyond L8:** `k-rhythm-6` (5:4, 7:4), `k-rhythm-7` (metric modulation), `jazz-9`, `k-bebop-10`, `k-harrisline-30` (Coltrane) | → `BEYOND_L8` (9): playable, never an exercise of Level 0–8 (progressView, the level test) |

Not moved: `fingers-6/-15` stay at L2 (their speed comes down with the cap, follow-up); `k-classic-6` (the BWV 846 excerpt) stays L4 until the excerpt is checked; `arpeggios-6` is one level, so its contrary form moves with it to L6.

### 8.4 Cells the moves empty (the guard lists them)

`harmony@1` (`k-sharm-11/12` → L4), `touch@0` (`control-1` → L5), `byear@3` (`k-ear-7` → L8), `time@3` (`k-rhythm-4` → L6), `time@5` (`k-rhythm-6` → beyond). The area ranks past an empty level by its lower levels (axisRank `rankRange`), as it already did for comping L0–L1 and time L0–L1. Refilling them is new content (follow-up, below).

### 8.5 The unsupported gates (sub-areas are not built yet: recorded in PIANO-SUBAREAS §1)

| Sub-area | Decision | Reason |
|---|---|---|
| memory | optional credit L1–L7, **required at L8** (`memory@8`) | owner 2026-12-11; RCM: optional to L8, expected L9–10 |
| transposition | **required gate from L5** (`transpose@5`); `k-ear-8` (L4) stays practice credit | owner: a gate. No board requires it at any grade, so the data's first anchor is ABRSM's first **played** melody playback (G4); transposing that melody is one step later. §5.4's "if kept as a gate, start at L5" |
| odd meters | from **L6** (`oddmeter@6`): 5/4, 5/8, 9/8 at L6, 7/8 at L7 | ABRSM sight-reading G6 / G7 |
| comping | from **L2** in a jazz or pop style focus, from **L5** in a classical focus | §5.4: no board before G5–G6; RCM lead-sheet option L5 |

### 8.5b What the sweeps needed
The new numbers reached coach paths the old ones never did; fixed at the source, no threshold touched (the pass rule is frozen):
- `stages.ts targetNps`: a level's exam speed itself (see 8.2), so a stage's goal is the same in every note value (no-stall I1).
- `coach.ts`: "Past the target (♩75). On above it." and "Best here so far: ♩66." named a tempo that was not the next take's (I5): the lines no longer carry a tempo. A weak-spot review entered right after a slower miss on its own item now comes back no faster than that miss (I4).
- The no-stall harness: a strip is its rung's title plus its codes (thirds and triads both read B-1 … B-6, so moving on from the thirds' speed stage looked like 6 stages lost).
- I17 runs its clean learner at T4, the 3.3 n/s learner T3 named before (same takes and episodes as before). Open note: at the new T3 (2.7 n/s) a 60-minute key session meets 4 challenge episodes like a 30-minute one (its last 40 takes are on a cadence rung with none).
- The key-session warm-up (`keyIndex warmOf`): Levels 4–5 warmed up on scales-8 / scales-13 (a 3rd, 6th and 10th apart), now Level 7–8; they warm up on the 2-octave hands-together scale (scales-3, harmonic minor scales-5). A warm-up is never above the learner's level. This is the daily-plan golden's whole technique diff (261 cases: scales-8 → scales-3).
- The piece links (`drillLink FIGURE_LINE`): the a-3rd-apart stages (scales-8, -13, -35) left the scales line — a passage's scale run is one motion, and at Level 7 it opened the hands-a-3rd-apart stage instead of 4 octaves (Mozart K. 545 i).
- The key session's lines: after a miss with a click change, the tempo is not repeated (it shows on screen; the diagnosis leads — L-127, 9 words with it). After the stretch climb with no thinning (a 3/4 drill, a teacher's "!") the stage ends with "Target reached." — the stretch now starts at the stage's exact goal, where that line used to come from.
- Sweep harness pins moved to the level whose target is the old one: key session 2 sim at Level 1 (2.2 n/s = the old T0 target; the new Level 0 target, 2.0 n/s, is one step over A-5's 1.8, so A-6 has no climb below it).

### 8.6 Follow-ups (not built here)
- **The Drills-menu cap** (8.2): the patch plus the four coach edges it reaches; then `scales-1/2`, `fingers-1/2` 1.8, `scales-6/7/15/16/18` 2.2, `scales-10` 4.8 as the doc asks.
- New steps: arpeggios at L1 (1 octave HS triads, broken chords), staccato scales at L5, a 2-octave double-3rds scale at L7, a five-finger staccato at L0, dynamics steps at L0–L1.
- Sight-reading (§5.3): the `k-read` generator has no meter / pedal / clef parameter today (its pieces are written phrases), so 3/8, 6/8, anacrusis, pedal marks, odd metres, clef changes and tempo changes are new content, not a parameter change. Nothing was invented.
- The key-session spine: with `k-sharm-11/12` at L4, the L1 spine is the triads and the ii–V flow.

## 9. Guitar: same offset? (not changed)

**Yes, the evidence says guitar carries the same one-grade offset.** Nothing was changed; this is what would change.

- `tierOfGrade` maps a guitar grade to a tier as the old piano rule did: G2–3 → T2, G4 → T3 … G8 → T7. Its readers are the Appendix B `G` cells: **236 guitar levels, 191 of them would move up one level** (G3 17, G4 30, G5 38, G6 37, G7 37, G8 32), in 28 families.
- The guitar speed tables use the same offset. `EXAM_NPS_INST.guitar` (ABRSM Guitar 2019) gives G4 2.67, G5 3.2 … G8 4.8, and `GUITAR_BENCH_NPS` puts exactly these at T3 … T7 ([1.3, 1.6, 2.0, 2.67, 3.2, 3.73, 4.2, 4.8, 5.8]). So a Grade-5 guitarist's scale speed reads T4.
- `LATER_MINS.guitar` is written as "Dorian G6 → T5, Lydian G7 → T6, Locrian G8 → T7".

What a guitar build would change: `tierOfGrade` → G N = L N (diploma beyond L8); `GUITAR_BENCH_NPS` → [1.3, 1.6, 1.87, 2.2, 2.67, 3.2, 3.73, 4.2, 4.8] (diploma 5.76 beyond L8); `GUITAR_SPEED_NPS` one up; `BOUNDS.guitar` at their midpoints; the guitar nps spans' `max` one up; `LATER_MINS.guitar` +1; a `gradeSpeeds` pass for the guitar scale families. Before building it, audit the guitar content tiers the way §3 audited the piano's: unlike the piano's `r` cells, the guitar `G` cells are grades, so their content would really move.
---

## Amendments from the piano-depth sections (2026-12-14)

Applied from SPEC-PIANO-DEPTH v1's sections (A, B, D, E, SPEC-TIME-DEPTH, SPEC-PEDAL).

- **§3.8 (SPEC-PEDAL §13).** Pedal rows L3, L5, L6 and L8, as SPEC-PEDAL §4.
- **§3.9–§3.11 (T §13).** The Time rows of SPEC-TIME-DEPTH §3.3. `k-rhythm-1` option 2 moves to L3 (16ths, T Q3).
- **§3.14–§3.17 (D §9).** The new group D step ids (D §D1.3–§D5.3) and the classical comping rows: patterns under the chords of public-domain melodies, read from symbols, with no figured bass (D Q3).
- **§3.20 (E §12).** Add the college proficiency sources (E §4.2). "No board" stays true.
- **§3.23 (E §12).** "Required sub-area from L1" becomes: it credits L1–L7 and is required at L8 ([A] 2026-12-11).
- **§8.6 (A §11.4).** Add G-S0, G-S1a/b and G-S7 to the follow-ups, and the tier anomalies A1–A6 of `piano-depth/A-technique-harmony.md` §12.
