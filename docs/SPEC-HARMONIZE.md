# SPEC-HARMONIZE v0.4 (2026-12-16): Harmonize a given melody as a V sub-area of Solo piano (moved from Harmony · reharm, owner 2026-12-16), one skill (chords under a given melody) with a classical and a jazz ladder over a shared base, re-validated level by level against exam syllabi and method books; inversions shared

Doc status: draft — v0.4 (owner decisions 2026-12-16, SPEC-SOLO-PIANO v0.6 §10): the sub-area moves whole from Harmony to Solo piano (id `reharm` kept, every step id, rule, level and ladder unchanged); the learner plays the melody from Level 0 and the app-played melody is only a scaffold stage S0 with no pass; the LH pattern of a harmonize take also credits Bass / LH harmony by component; v0.3 for owner review: v0.2 (every rule re-validated against ABRSM, RCM, Trinity, LCME, Kostka, Aldwell & Schachter, RSL, ABRSM Jazz, Berklee, Levine, Aebersold; 14 rule and 4 moved-step level changes; `rb-seventh` jazz only; the jazz spread; `RBR_ORDER`) plus v0.3: jazz teaching uses inversions in harmonizing (slash chords, stepwise bass: Levine *Jazz Theory Book* ch. 5, Berklee Online *Music Theory 101* and *301*, the Berklee reharm course, RSL G5), so `rb-inv6` and `rb-v7-inv` become shared, `rb-cad64` stays classical; totals, base, ladders and `RBR_ORDER` fixed; 6 owner questions (2026-12-15)

Docs only. This spec changes no app code. It amends SPEC-REHARM v2 (§4.5 style focus, §2.1 counts, the levels of the rules and moved steps listed in §1) and asks for one row change in SPEC-TRACKS v0.4 §2 (already made there by the owner's decision). Research of record: `docs/RESEARCH-REHARM-2026-12-14.md` (**RR §n**). Code read at `redesign-v2` cb6e62891: `src/engine/reharmRules.ts` (`RBR_RULES`, `RbRule`), `src/engine/drills/rbrDrills.ts`, `src/engine/drills/rbrCycle.ts`, `src/engine/styles.ts` (`TRACK_OF_FAMILY`, `TRACK_OF_LEVEL`).

**Tags.** **[V]** = verified: the page or file was opened on 2026-12-15 and the URL or exact bibliographic data is given. **[V RR]** = verified in RR on 2026-12-14 (URL there). **[P]** = a proposal of this spec, or a claim from a page that could not be opened (said so each time). Nothing here cites a source as [V] that was not opened.

## תקציר בעברית

- בדקנו שוב כל כלל מול תוכניות לימוד אמיתיות. בקלאסי: <bdi>ABRSM</bdi>, <bdi>RCM</bdi>, <bdi>Trinity</bdi>, מבחן הרמוניה במקלדת של <bdi>LCME</bdi>, ושני ספרי הרמוניה. בג׳אז: <bdi>RSL</bdi>, <bdi>ABRSM Jazz</bdi>, קורסים של <bdi>Berklee</bdi>, <bdi>Levine</bdi> ו־<bdi>Aebersold</bdi>.
- **קלאסי:** <bdi>I–V</bdi> עולה מרמה 1 לרמה 2. <bdi>I–IV–V</bdi> עולה מרמה 2 לרמה 3. צלילים מעטרים יורדים מרמה 6 לרמה 5. מודולציה יורדת מרמה 8 לרמה 7. ספטימה על כל דרגה נשארת בג׳אז בלבד, כי בקלאסי היא מגיעה רק בכיתה 7.
- **ג׳אז:** רמה 8 התפזרה. בכל רמה יש עכשיו עד 9 פריטים. מבנה קבוע, הזזה מקבילה (<bdi>planing</bdi>) וקוורטות עברו ל־<bdi>8+</bdi>, תיעוד שלא חוסם התקדמות.
- **סתירה אחת שנשארת:** מבחני התיאוריה בכתב מלמדים את הבסיס (<bdi>I–IV–V</bdi>, קדנצות, שש המשולשים) מאוחר יותר מאיתנו, בשנה עד שנתיים. מבחן ההרמוניה במקלדת, שבודק בדיוק את המשימה שלנו, מתאים לסדר שלנו. ברירת המחדל: להשאיר.
- 5 שאלות, לכל אחת ברירת מחדל (§8).

## 0. The decision and what v0.2 adds

- **Owner, 2026-12-15:** Harmony · reharm is a **V** sub-area (SPEC-TRACKS §2). The skill: harmonize or reharmonize a given melody. Classical material: functional harmonization, chorale style. Jazz material: reharmonization. v0.1 approved: the shared base L0–L4 (§2), the classical ladder (§3), the jazz ladder (§4), the within-level order (§5). Also approved: spread jazz L8, with the experimental devices (planing, quartal, constant structure) above L8 as a record that never gates. Before it is final: validate the ladders again against real curricula, level by level.
- **What v0.2 does:** §3.3 and §4.2 check each rule against every source that names its concept, record the grade where each source introduces it, and flag a rule whose level is more than one level from the consensus. §4.3 is the spread. §5.3 is the new `RBR_ORDER`.
- **Unchanged from v0.1:** every step id, the rule checks, the pass rules (frozen), the S1–S5 cycle (REHARM §5–§6), the variation engine (REHARM §8, VL), the tag migration mechanism (§7), the 9 new rules (two of them at a new level).

### 0.3 Changes in v0.4 (owner decisions 2026-12-16 [A]; SPEC-SOLO-PIANO v0.6 §10)

- **Where it lives:** "Harmonize a given melody" is one of the four Solo piano sub-areas (by the LH's role: Bass, LH harmony, Harmonize, Chord melody). It moves whole from Harmony: all `k-rbr` steps and the 17 moved reharm steps (`k-reharm-4, 16, 18, 23, 24`, `k-theory-5`, `k-tune-7…10`, `k-ctone-1…7`). The sub-area id stays `reharm` [P]; the display name becomes "Harmonize a melody" / "הרמוניזציה של מנגינה" [P]. Harmony keeps `build` and `connect` (chords without a melody). Wherever this spec says "Harmony · reharm", read "Solo · harmonize".
- **Unchanged:** every rule, level, track tag, the shared base, both ladders (§3.4, §4.4), §6, `RBR_ORDER`, the S1–S5 cycle and the frozen pass rules.
- **The learner plays the melody from Level 0** (replaces REHARM §7.1 "below L4 the app plays the melody"). The app playing the melody is a scaffold stage **S0** before S1 in a rule's first key: untimed, one clean take opens S1, never an item pass, never a key cover. The pedagogy the owner cited [A; the pages were not opened in this pass, so the citations are [P]]: *Berklee Today* (Christine Jacob: arranging "Akatonbo" as solo piano versions, the player harmonizing the melody they play); the University of Oxford jazz applicant task (harmonize a given melody at the keyboard); the Levine / Terefenko order (reharmonization after functional harmony, as §4.4 already orders it).
- **Credit of one harmonize take:** home = this sub-area (the chord choice, as today). The LH pattern the take used also credits Bass and / or LH harmony by its component grades (a mixed LH such as stride: both, so three sub-areas); a failed component credits nothing; I1–I4 run in shadow (SOLO §10.2). The take never credits Harmony · `build` / `connect`.
- **Gating:** the sub-area gates the Solo area level, no longer the Harmony level (first gating level 1, as today).
- **Owner question (SOLO Q11):** the single-note steps (`k-ctone-1, 2, 4, 7`, `k-reharm-23`) move with the sub-area by default.

### 0.1 Changes from v0.1

1. **Classical sources added:** RCM Theory Syllabus 2016 (Levels 1–10, ARCT) [V]; Trinity Theory of Music G1–8 [V]; Aldwell & Schachter's table of contents re-read in the Concise 6th edition [V]. ABRSM G1–8 re-read [V].
2. **Jazz sources added:** RSL Popular Music Theory G1–8 [V]; ABRSM Jazz Piano syllabus (no harmony list per grade) [V]; Berklee Online *Harmony 2* lesson list [V]; Berklee College HR-213 and HR-214 descriptions [V]; Aebersold Vol. 16 [V]; Levine *Jazz Theory Book* contents re-read [V]. The Berklee Online *Reharmonization Techniques* lesson list was re-read: its order differs from RR's summary (diminished 7ths come second, line cliché tenth) (§4.1).
3. **Level changes, classical side** (§3.3): `rb-I-V` 1 → 2, `rb-I-IV-V` 2 → 3 (both S, so jazz moves too), `rb-nct` (new) 6 → 5, `rb-free-mod` 8 → 7. The `voicing` value `satb` opens at L7, not L8.
4. **Track change:** `rb-seventh` S → **J** (level 3 kept). Every classical board puts 7th chords on every degree at Grade 7 (§3.3).
5. **Level changes, jazz side** (§4.3): `rb-func-sub` (new) 5 → 4, `rb-iiV` 6 → 5, `rb-pdim` 7 → 5, `rb-rotate` 7 → 5, `rb-backcycle` 8 → 6, `rb-chrom-iiV` 8 → 6, `rb-dimsub` 8 → 6, `k-reharm-4` 8 → 6, `k-ctone-6` 8 → 7, `k-theory-5` 8 → 7. To **8+** (record, never gates): `rb-constant`, `rb-plane`, `rb-quartal`, `k-reharm-18`.
6. **Flagged and kept:** `rb-diatonic` L4 (the written-theory median is 6; RCM and Kostka support 4), and the shared base as a whole, which is 1–2 grades earlier than the written-theory boards (Q1).
7. **`rb-sight`** params drop `rb-constant` (now 8+); its card reads "a rule of L6–L8".
8. **v0.1 Q3** (a modulation rule at L7) is answered by the sources: `rb-free-mod` itself moves to L7.

### 0.2 Changes in v0.3 (2026-12-15, owner asked: do jazz harmonizers use inversions?)

**Verdict: confirmed.** Jazz teaching uses inversions when it harmonizes, written as slash chords over a moving bass:
- **Levine, *The Jazz Theory Book*, Sher 1995, contents** [V] (https://www.ejazzlines.com/mc_files/2/shjtb.pdf, p. iii): "Chapter Five: Slash Chords", p. 103, in Part I, before improvisation and reharmonization. The subsections are not shown in the sample.
- **Berklee Online, *Music Theory 101*** lesson list [V] (https://online.berklee.edu/courses/music-theory-101): lesson 8 "Triad Inversions" (with "Bass/Chord Theory"); lesson 10 "Inversions and Voice Leading of Seventh Chords"; lesson 11 "Using the Lead Sheet".
- **Berklee Online, *Music Theory 301*** lesson list [V] (https://online.berklee.edu/courses/music-theory-301-advanced-melody-harmony-rhythm): lesson 3 "Root Motion/Bass Lines"; lesson 11 "Slash Chords"; lesson 12 "Bass Pedals".
- **Berklee Online, *Reharmonization Techniques*** lesson 8, "Working from the Bottom Line: Bass Line Reharmonization": "Descending Stepwise Bass Lines", "Ascending Stepwise Bass Lines" [V] (https://online.berklee.edu/courses/reharmonization-techniques). Lesson 10 "Line Cliche Reharmonization" does not name inversions in its sub-topics.
- **RSL Popular Music Theory** G5: inversions [V, §4.1].
- **thejazzpianosite, "Slash Chords"** [V] (https://www.thejazzpianosite.com/jazz-piano-lessons/jazz-chords/slash-chords/): the triad over the bass may be in any inversion; slash chords give "a bass line that often moves chromatically" (paraphrase).
- The Berklee College *Harmony 1* page was not found (404); not used.

**What changes:**
1. **`rb-inv6` (k-rbr-44, L4): C → S.** Its check (≥ 2 first-inversion slots, a smoother bass) is the jazz I–I/3–IV and the stepwise slash-chord bass. RSL G5 and *Music Theory 101* put inversions within one level of L4.
2. **`rb-v7-inv` (k-rbr-14, L5): C → S.** Stepwise bass at cadences with V7 in inversion is the jazz bass-line reharmonization of Berklee reharm lesson 8 and *Music Theory 301* lesson 3.
3. **`rb-cad64` stays C.** The cadential 6/4 is a classical voice-leading formula; no jazz source opened names it.
4. Totals (§1), the base (§2), the ladders (§3.4, §4.4), the spread (§4.3), `RBR_ORDER` (§5.3), the counts (§6) and the tags (§7) follow. No level changes.

## 1. Inventory: the 43 rules, their level and track

`RBR_RULES` holds **43** rules, `k-rbr-1…43` (step = index + 1, append only). 42 are served; `rb-chorale` (`k-rbr-43`) waits for the chorale edition check (G-R8). Today's `style` field: 13 `classical`, 6 `both`, 24 `jazz`. **Track:** **S** shared base (counts for both tracks), **C** classical, **J** jazz. **8+** = beyond Level 8: a record, never gating (stored as `level: 9`). **L** is the v0.2 level; a changed level shows as old → new.

| Step | Rule id | L | Asks for | style today | Track | Why (details §3.3, §4.2) |
|---|---|---|---|---|---|---|
| 1 | `rb-root` | 0 | melody note = the root of a diatonic triad | both | **S** | chord-tone choice |
| 2 | `rb-third` | 1 | the note = the 3rd | both | **S** | chord-tone choice |
| 3 | `rb-fifth` | 1 | the note = the 5th | both | **S** | chord-tone choice |
| 4 | `rb-I-V` | 1 → **2** | only I and V, root in the bass | classical | **S** | median of the boards 2.5 |
| 5 | `rb-135` | 2 | root, 3rd or 5th; a new triad each time | both | **S** | chord-tone choice |
| 6 | `rb-I-IV-V` | 2 → **3** | only I, IV, V | classical | **S** | median 3.5 |
| 7 | `rb-cadence` | 3 | I, IV, V; a cadence at each phrase end | classical | **S** | median 4 |
| 8 | `rb-seventh` | 3 | the note = the 7th of a diatonic 7th chord | both | S → **J** | classical boards: G7; RSL: G4 |
| 9 | `rb-1357` | 4 | any chord tone of a 7th chord, any root | both | **J** | RSL G4 |
| 10 | `rb-diatonic` | 4 | the six diatonic triads, ii / iii / vi at least once | classical | **S** | flagged, kept (Q2) |
| 11 | `rb-ninth` | 5 | the note = the 9th | jazz | **J** | RSL G6 |
| 12 | `rb-sixth` | 5 | the note = the 6th / 13th of a tonic chord | jazz | **J** | RSL G6 |
| 13 | `rb-secdom` | 5 | at least one secondary dominant | classical | **J** | Berklee *Harmony 2* lesson 2 |
| 14 | `rb-v7-inv` | 5 | I, IV, V7, ii, vi with inversions; stepwise bass at cadences | classical | C → **S** (v0.3) | median 5; jazz: stepwise bass lines (§0.2) |
| 15 | `rb-eleven` | 6 | the note = the 11th or ♯11 | jazz | **J** | RSL G7 |
| 16 | `rb-iiV` | 6 → **5** | insert a ii–V | jazz | **J** | Berklee *Harmony 2* lesson 4 |
| 17 | `rb-tritone` | 6 | a tritone substitute | jazz | **J** | HR-213; Aebersold Vol. 16 |
| 18 | `rb-minor` | 6 | minor key: i, iv, V, V7, VI, iiø, inversions; cadence | classical | **C** | median 6 |
| 19 | `rb-colour13` | 7 | 13, ♭9, ♯9 or ♭13 of a dominant | jazz | **J** | RSL G7–8 |
| 20 | `rb-mi` | 7 | a chord borrowed from the parallel minor | jazz | **S** | classical median 8; jazz earlier |
| 21 | `rb-pdim` | 7 → **5** | a passing °7 | jazz | **J** | Berklee reharm lesson 2 |
| 22 | `rb-cliche` | 7 | line cliché | jazz | **J** | Berklee reharm lesson 10 |
| 23 | `rb-pedal` | 7 | pedal point | classical | **S** | classical median 6; HR-214 |
| 24 | `rb-per-note` | 7 | a chord for every melody note | classical | **C** | chorale tasks, median 6–7 |
| 25 | `rb-rotate` | 7 → **5** | the held note changes role on every chord | jazz | **J** | [P] held-note strand |
| 26 | `rb-bass-chrom` | 7 | chromatic bass | jazz | **J** | Berklee reharm lesson 8 |
| 27 | `rb-bass-step` | 7 | stepwise bass, one direction | classical | **C** | [P] |
| 28 | `rb-secdom-all` | 7 | a V7 before every diatonic target | classical | **C** | median 8 |
| 29 | `rb-backcycle` | 8 → **6** | ≥ 3 dominants round the cycle | jazz | **J** | *Harmony 2* lesson 5; Aebersold Vol. 16 |
| 30 | `rb-chrom-iiV` | 8 → **6** | ii–Vs down by half steps | jazz | **J** | Aebersold Vol. 16; reharm lesson 7 |
| 31 | `rb-tt11` | 8 | melody = ♯11 of a tritone sub | jazz | **J** | RSL G8 |
| 32 | `rb-constant` | 8 → **8+** | constant structure | jazz | **J** | experimental (owner) |
| 33 | `rb-plane` | 8 → **8+** | planing | jazz | **J** | experimental (owner) |
| 34 | `rb-colour-fix` | 8 | one colour role for the phrase | jazz | **J** | [P] |
| 35 | `rb-dimsub` | 8 → **6** | °7 for a dominant | jazz | **J** | HR-213 "diminished patterns" |
| 36 | `rb-quartal` | 8 → **8+** | quartal chords | jazz | **J** | experimental (owner) |
| 37 | `rb-ust` | 8 | upper structures | jazz | **J** | RSL G8; Levine *Piano Book* ch. 14 |
| 38 | `rb-free-mod` | 8 → **7** | free diatonic, one modulation to a close key | classical | **C** | median 6.5 |
| 39 | `rb-coltrane` | 8+ | Coltrane substitution | jazz | **J** | Levine ch. 15; Aebersold Vol. 16 |
| 40 | `rb-cycle-tune` | 8+ | a whole tune round the cycle | jazz | **J** | |
| 41 | `rb-negative` | 8+ | negative harmony | jazz | **J** | |
| 42 | `rb-sight` | 8+ | a rule of L6–L8 at sight, in tempo | jazz | **J** | params lose `rb-constant` |
| 43 | `rb-chorale` | 8+ | a chorale in four voices; Bach after | classical | **C** | Trinity G8; RCM ARCT; waits |

**Totals:** S 11 (`k-rbr-1…7, 10, 14, 20, 23`), C 6 (`18, 24, 27, 28, 38, 43`), J 26 (the rest). New rules (§3.5, §4.4): 1 S (`k-rbr-44`, `rb-inv6`, v0.3), 7 C (`k-rbr-45…51`), 1 J (`k-rbr-52`).

**The moved steps (REHARM §2), given forms of a rule:** `k-ctone-1` (given form of `rb-135`) → **S**; every other moved step stays **J**. Three change level (§4.3): `k-reharm-4` 8 → 6, `k-ctone-6` 8 → 7 (the given form of `rb-bass-chrom`, L7), `k-theory-5` 8 → 7 (the given form of `rb-cliche`, L7); `k-reharm-18` (planing) 8 → 8+.

## 2. The shared base (L0–L4)

What both traditions share. Every item here is S: one level, counting for both tracks.

| Concept | Where in the base | Source |
|---|---|---|
| **A chord whose tones hold the melody note** (root, 3rd, 5th) | `rb-root` L0, `rb-third` / `rb-fifth` L1, `rb-135` L2 (+ `k-ctone-1`) | RCM Level 1 "triad structure: root, third, fifth" [V]; Iowa State open text ch. 11.1 [V RR]; thejazzpianosite "all the chords where that note is an acceptable harmony" [V RR] |
| **Tonic and dominant, then subdominant** | `rb-I-V` L2, `rb-I-IV-V` L3 | §3.3 rows 4 and 6 |
| **Cadences** | `rb-cadence` L3 (V–I, IV–I, x–V) | §3.3 row 7 |
| **Diatonic substitutes** (ii, iii, vi for I, IV, V) | `rb-diatonic` L4 | §3.3 row 10 |
| **Inversions for a smoother bass** (classical first inversion; jazz slash chords, I–I/3–IV) | `rb-inv6` L4 (v0.3) | §3.3; §0.2 |
| **Harmonic rhythm** | not a rule: a within-level axis (§5, A2). One slot a bar to L3, two a bar in 4/4 from L4 (`slotsOfTune`, `per`) | RCM Level 7 "maintaining a harmonic rhythm of one chord per measure" [V] |

**Not in the base any more:** `rb-seventh` (the note as the 7th of a diatonic 7th chord). The classical boards teach 7th chords on every degree at Grade 7 (§3.3 row 8); jazz meets them at RSL Grade 4. It stays at L3 for jazz. The classical learner meets 7ths through V7 (`rb-v7-inv`, L5) and ii7 (`rb-predom`, L6), as all three boards do.

**Why the base ends at L4.** Below L5 the two traditions ask for the same thing on the same material (diatonic triads, functional progressions, phrase-end cadences). From L5 they diverge (classical: the cadential 6/4, non-chord tones, voice leading; jazz: colour tones, inserted dominants). Three later rules stay shared because both traditions use the device as is: `rb-v7-inv` (L5, stepwise bass with V7 inversions; v0.3) and `rb-mi`, `rb-pedal` (L7). The base itself now includes inversions (`rb-inv6`, L4; v0.3).

## 3. The classical ladder L0–L8

### 3.1 The sources (all opened 2026-12-15 unless marked RR)

- **ABRSM Music Theory syllabus from 2020, Grades 1–5** [V]: https://www.abrsm.org/sites/default/files/2023-09/music-theory-syllabus-outline-grades-1-5-from-2020.pdf.
  - G1: tonic triads (root position) of C, G, D, F major.
  - G4: "Triads (root position) on the tonic, subdominant and dominant notes"; in minor keys, the harmonic form of the scale.
  - G5: "root position (a), 1st inversion (b) and 2nd inversion (c)" of the tonic, supertonic, subdominant and dominant chords; "the choice of suitable chords at cadential points of a simple melody"; perfect, plagal and imperfect cadences.
- **ABRSM Music Theory syllabus from 2020, Grades 6–8** [V]: https://www.abrsm.org/sites/default/files/2023-09/theory-syllabus-sheet-2020-g6-8.pdf.
  - G6: 5/3, 6/3 and 6/4 chords on any degree of major or minor; the dominant 7th in all inversions; the supertonic 7th in root position and first inversion; "the principles of modulation"; passing notes, auxiliary notes, appoggiaturas; "suitable chords for the accompaniment of a diatonic melody of about eight bars in any key"; chords "for voices in four parts or for keyboard" above a given bass.
  - G7: "all diatonic secondary seventh chords and their inversions"; "The Neapolitan sixth and the diminished seventh chords"; suspensions.
  - G8: "all standard diatonic and chromatic chords" (secondary dominants, augmented sixths and mixture are not named; they fall under this line).
- **Trinity College London, *Theory of Music Syllabus*, Written exams Grades 1–8, from 2009**, online edition 16 August 2017 [V]: copy at https://www.newschool.ie/wp-content/uploads/2018/01/Theory-of-Music-Syllabus-2009.pdf (third-party host; Trinity's own page https://www.trinitycollege.com/resource/?id=2886 was not opened).
  - G1: tonic triad. G2: first inversion of tonic triads. G3: dominant triads; second inversion of tonic triads; "Recognising a perfect cadence"; tonic chords in four parts for SATB.
  - G4: subdominant triads; plagal cadence; dominant 7th chords; "unaccented passing notes"; I, IV, V in four parts.
  - G5: supertonic triads; imperfect cadences; accented passing notes; I, ii, IV, V, V7 in root, first and second inversion in four parts; "Concept of modulation".
  - G6: chords on every degree (harmonic and melodic minor) in four parts; diminished 7th chords; pedal points on tonic and dominant; perfect, plagal, imperfect and interrupted cadences; labelling a chorale phrase.
  - G7: "secondary 7ths"; "pre-cadential chord progressions"; modulation turning points through pivot chords; suspensions; tierce de Picardie; Phrygian cadence.
  - G8: "the Neapolitan 6th, augmented 6th chords (Italian, French and German), secondary dominants, borrowed chords from the tonic minor key"; "an effective modulation through a pivot chord"; harmonising two chorale phrases (modulation normally necessary).
- **The Royal Conservatory, *Theory Syllabus, 2016 Edition*** [V]: https://files.rcmusic.com/sites/default/files/files/S44_TheorySyl_2016_ONLINE_RCM_V2_F.PDF.
  - Level 1: "triad structure: root, third, fifth". Level 3: tonic and dominant triads. Level 4: tonic, subdominant and dominant triads. Level 5: I, IV, V in root position and inversions.
  - Level 6: authentic and half cadences in major and minor; dominant 7th (root position); chord symbols "for the implied harmonies of a melody, using root-position I, IV or i, iv, and V".
  - Level 7: dominant 7th inversions; vii°7 in minor (root position); "melodic passing and neighbor tones (unaccented only), within a harmonic context of I, IV, and V"; one chord per measure.
  - Level 8: plagal cadence; cadences "in keyboard style and chorale style"; "identification of cluster chords, quartal chords, and polychords".
  - Level 9 Harmony: SATB and keyboard style; triads in root position and first inversion; cadential, passing and neighbour 6/4; V7 and ii7 with inversions; V(7) of V; pedal points on tonic and dominant; passing, neighbour, appoggiatura, suspension; modulation to the dominant; chorale harmonization in four parts.
  - Level 10 Harmony & Counterpoint: all triads and diatonic 7ths in all inversions; vii°7 and viiø7; applied V(7), vii°7 "of all diatonic major and minor chords"; sequences; modulation to closely related keys.
  - ARCT Harmony & Counterpoint: Neapolitan; augmented sixths (It, Fr, Ger); "chords derived from modal mixture"; common-tone dim7; modulation to any key; Bach chorale style.
- **Kostka & Payne, *Tonal Harmony*, 6th ed., McGraw-Hill 2009**, table of contents [V]: https://highered.mheducation.com/sites/0073401358/information_center_view0/table_of_contents.html. Order: ch. 5–6 voice leading, 7 Harmonic Progression (with "Harmonizing a Simple Melody"), 8 first inversion, 9 second inversion (cadential six-four), 10 cadences, 11–12 non-chord tones (ch. 12 holds "The Pedal Point"), 13 V7, 14 II7 and VII7, 15 other diatonic 7ths, 16–17 secondary functions, 18–19 modulation, 21 mode mixture, 22 Neapolitan, 23–24 augmented sixth.
- **Cadwallader & Samarotto, *Harmony and Voice Leading: A Concise Sixth Edition*, Routledge** (the Aldwell & Schachter text; the page lists the year as 2027, so the book may not be out yet), table of contents [V]: https://www.routledge.com/Harmony-and-Voice-Leading-A-Concise-Sixth-Edition/Cadwallader-Samarotto/p/book/9781032944043. Order: 2 I, V, V7; 3 I6, V6, vii°6; 4 inversions of V7; 5 leading to V: the intermediate chords; 6 the cadential 6/4; 7 vi, IV, IV6; 8 V as a key area; 9 III and VII; 11–12 diatonic sequences; 13 leading-tone 7th chords; **14 mixture; 15 applied V and VII**; 17 diatonic modulation; 18 the Phrygian II (Neapolitan); 19 augmented sixth chords.
- **Norton, *Concise Introduction to Tonal Harmony*, 3rd ed.**, table of contents [V]: https://seagull.wwnorton.com/conciseharmony3/toc (order as v0.1; authors not shown there).
- **LCME Piano 2026, Keyboard Harmony Test** [V RR]: https://lcme.uwl.ac.uk/media/gplj3uwq/lcme-piano-2026-keyboard-harmony-tests-sample-tests.pdf. I–V (G1) → I–IV–V, 8 bars (G3) → unseen melody with LH chords (G4–5) → minor, inversions (G6–7) → free diatonic with modulation (G8). The only source that tests the app's own task (play chords under a melody at the keyboard).
- **Riemenschneider (ed.), *371 Harmonized Chorales*, G. Schirmer 1941** [V RR]: https://imslp.org/wiki/371_Harmonized_Chorales_and_69_Chorale_Melodies_(Bach,_Johann_Sebastian).
- **Piston, *Harmony*:** no table of contents opened. **Not used.**

### 3.2 How a source's grade maps to our Level

- **ABRSM, Trinity, LCME:** Grade N ≈ Level N (the app's own hint, memory `progress-model-decisions`) [P].
- **RCM:** its levels do not count like ABRSM grades. Mapping by content [P]: Level 1–2 → 1, Level 3 → 2, Level 4–5 → 3, Level 6–7 → 4, Level 8 → 5, Level 9 Harmony → 6, Level 10 Harmony & Counterpoint → 7, ARCT → 8. The anchors: RCM Level 8 ends where ABRSM G5 ends (inversions, cadences, I–IV–V under a melody); RCM 9 / 10 / ARCT hold the vocabulary of ABRSM G6 / G7 / G8 (V7 and ii7; all diatonic 7ths and dim7; all chromatic chords).
- **Textbooks** give an order, not a grade. They are used to check the order inside the ladder, not the level.
- **Consensus** = the median of the mapped grades where each board **introduces** the concept the rule asks for (ABRSM, Trinity, RCM, plus LCME where it names it). **Flag** = the rule's level differs from the consensus by more than 1.

### 3.3 Rule by rule

Grades are the mapped Level (§3.2); RCM shows its own level in brackets. "—" = the source does not name it.

| Rule (v0.1 L) | ABRSM | Trinity | RCM | LCME | Textbook order | Median | Verdict |
|---|---|---|---|---|---|---|---|
| `rb-root` (0) | 1 | 1 | 1 (L1) | — | — | 1 | ok (−1) |
| `rb-third`, `rb-fifth` (1) | 1 | 1 | 1 (L1) | — | — | 1 | ok |
| `rb-135` (2) | 1 | 1 | 1 (L1) | — | Kostka ch. 7 | 1 | ok (+1) |
| `rb-I-V` (1) | 4 | 3 | 2 (L3) | 1 | A&S ch. 2 first | 2.5 | **flag → 2** |
| `rb-I-IV-V` (2) | 4 | 4 | 3 (L4) | 3 | | 3.5 | **flag → 3** |
| `rb-cadence` (3) | 5 | 3 | 4 (L6) | — | Kostka ch. 10 | 4 | ok (−1) |
| `rb-seventh` (3), every degree | 7 | 7 | 7 (L10) | — | Kostka ch. 15 | 7 | **flag: −4 → jazz only** |
| `rb-diatonic` (4) | 6 (G5 ii only) | 6 (G5 ii only) | 4 (L7) | — | Kostka ch. 7; A&S ch. 7, 9 | 6 | **flag, kept** (Q2) |
| `rb-inv6` (4) | 5 | 5 | 3 (L5) | 6 | Kostka ch. 8; A&S ch. 3 | 5 | ok (−1) |
| `rb-v7-inv` (5) | 6 | 5 | 4 (L7) | 6 | A&S ch. 4; Kostka ch. 13 | 5.5 | ok |
| `rb-cad64` (5) | 5 | 5 | 6 (L9) | — | Kostka ch. 9; A&S ch. 6 | 5 | ok |
| `rb-minor` (6), full vocabulary | 6 | 6 | 6 (L9) | 6 | | 6 | ok |
| `rb-predom` (6) | 6 (ii7 G6) | 7 | 6 (L9) | — | A&S ch. 5 | 6 | ok |
| `rb-nct` (6) | 6 | 4 | 4 (L7) | — | Kostka ch. 11 | 4 | **flag → 5** |
| `rb-per-note` (7) | — | 6 (chorale) | 6 (L9 chorale) | — | | 6 | ok (+1) |
| `rb-bass-step` (7) | — | — | — | — | | — | [P], no source |
| `rb-pedal` (7) | — | 6 | 6 (L9) | — | Kostka ch. 12 | 6 | ok (+1) |
| `rb-mi` (7) | 8 | 8 | 8 (ARCT) | — | A&S ch. 14 (before applied); Kostka ch. 21 (after modulation) | 8 | ok (−1) |
| `rb-secdom-all` (7) | 8 | 8 | 7 (L10) | 7 (V/V) | Kostka ch. 16–17 | 7.5 | ok |
| `rb-dim7` (7) | 7 | 6 | 7 (L10) | — | A&S ch. 13; Kostka ch. 14 | 7 | ok |
| `rb-neap` (7) | 7 | 8 | 8 (ARCT) | — | Kostka ch. 22 | 8 | ok (−1) |
| `rb-free-mod` (8) | 6 | 5 (concept), 8 (pivot) | 6 (L9) | 8 | A&S ch. 17; Kostka ch. 18 | 6.5 | **flag → 7** |
| `rb-aug6` (8) | 8 | 8 | 8 (ARCT) | — | Kostka ch. 23 | 8 | ok |
| `rb-satb` (8): 4 voices + modulation | 6 (4 parts) | 8 (chorale + modulation) | 7 (L10) | — | | 7 | ok (+1) |
| `rb-chorale` (8+) | — | 8 | 8 (ARCT, Bach) | — | Riemenschneider | 8 | ok (8+ is a record) |

**What moved, and why:**
- **`rb-I-V` 1 → 2, `rb-I-IV-V` 2 → 3.** Trinity and RCM place the dominant triad at G3 / L3, and the subdominant one level later; ABRSM has both at G4. Only LCME (G1, G3) is earlier. One level up puts both rules within 1 of every board but ABRSM. `rb-cadence` stays at L3, now beside `rb-I-IV-V`, as Trinity G3 (perfect cadence) and RCM L6 do.
- **`rb-seventh` → jazz only (L3).** The rule asks for the 7th of *any* diatonic 7th chord. All three boards put 7th chords on every degree at Grade 7. Jazz meets them first (RSL G4, §4.2), so the rule keeps L3 on the jazz ladder only.
- **`rb-nct` 6 → 5.** Trinity (G4) and RCM (Level 7) both bring unaccented passing and neighbour notes inside I–IV–V. Kostka has them right after the cadential 6/4 (ch. 11 after ch. 9), so L5 follows `rb-cad64`.
- **`rb-free-mod` 8 → 7.** ABRSM G6 ("principles of modulation") and RCM Level 9 (modulation to the dominant) introduce it; Trinity G8 and LCME G8 ask for it in full. v0.1 kept it at L8 and offered a modulation rule at L7 (old Q3); the sources move the rule itself. `rb-satb` (the same task in four voices) stays at L8.
- **The `voicing` value `satb`** (four voices graded, any rule) opens at **L7**, not L8. Every board brings four-part writing well before G8 (Trinity G3, ABRSM G6, RCM Level 9). L7 leaves one level after `outer` (L6) for the voice-leading check (Q4 of v0.1) to settle.

**Flagged and kept:**
- **`rb-diatonic` (L4).** ABRSM and Trinity reach ii at G5 and every degree at G6; RCM puts triads on any degree at Level 7 (mapped 4). Kostka's "Harmonizing a Simple Melody" uses the whole diatonic set in ch. 7, before inversions (ch. 8). Moving it to L5 would empty the jazz L4 floor and push `rb-func-sub` up. Default: keep (Q2).
- **The base as a whole.** Against the written-theory boards, the S rules sit 1–2 grades early. The one source that tests the same task at the keyboard (LCME) agrees with the base. The written boards also test notation in many keys, not choice by ear (Q1).

### 3.4 The ladder

New rules are **bold** with their step (§3.5). Changed levels in *italics*. Order within the level is §5.3.

| L | Rules (S = shared, C = classical) | Curricula (grade where each introduces it) |
|---|---|---|
| 0 | `rb-root` S | ABRSM G1, Trinity G1, RCM L1 [V] |
| 1 | `rb-third` S, `rb-fifth` S | RCM L1 "root, third, fifth" [V] |
| 2 | `rb-135` S (+ `k-ctone-1` S), *`rb-I-V` S* | Trinity G3, RCM L3, LCME G1 [V]; ABRSM G4 [V] |
| 3 | *`rb-I-IV-V` S*, `rb-cadence` S | Trinity G3–4, RCM L4–L6, LCME G3 [V]; ABRSM G4–5 [V] |
| 4 | `rb-diatonic` S, **`rb-inv6` S (k-rbr-44; C → S in v0.3)** | ABRSM G5, Trinity G5, RCM L5–7 [V]; Kostka ch. 7–8 [V] |
| 5 | `rb-v7-inv` S (v0.3), **`rb-cad64` C (k-rbr-45)**, ***`rb-nct` C (k-rbr-47)*** | ABRSM G5–6, Trinity G4–5, RCM L7–9 [V]; Kostka ch. 9, 11, 13 [V] |
| 6 | `rb-minor` C, **`rb-predom` C (k-rbr-46)** | ABRSM G6, Trinity G6–7, RCM L9 [V]; A&S ch. 5 [V] |
| 7 | `rb-per-note` C, `rb-bass-step` C, `rb-pedal` S, **`rb-dim7` C (k-rbr-48)**, `rb-secdom-all` C, *`rb-free-mod` C*, `rb-mi` S, **`rb-neap` C (k-rbr-49)** | ABRSM G6–8, Trinity G6–8, RCM L9–ARCT [V]; Kostka ch. 12–22 [V]; A&S ch. 13–18 [V] |
| 8 | **`rb-aug6` C (k-rbr-50)**, **`rb-satb` C (k-rbr-51)** | ABRSM G8, Trinity G8, RCM ARCT [V]; Kostka ch. 23–24 [V] |
| 8+ | `rb-chorale` C (waits G-R8) | Trinity G8, RCM ARCT [V]; Riemenschneider [V RR] |

**Where the app still departs from a source (each [P]):**
- The base is earlier than the written boards (above; Q1).
- Mixture (`rb-mi`, L7) is one level before ABRSM, Trinity and RCM (all 8). A&S puts mixture before applied chords; Kostka puts it after modulation. Shared with jazz, where it comes earlier (§4.2).
- The textbooks start four-part writing at once; the app grades four voices from L7 (the `satb` voicing) and in a rule at L8 (`rb-satb`), because the keyboard task (LCME, ABRSM G6 "or for keyboard") is chords plus melody.

### 3.5 The new classical rules (checks on the existing `RbRule` shape)

Unchanged from v0.1 except `rb-nct`'s level (5, was 6). v0.3: `rb-inv6` (44) is now shared (§0.2); its check is unchanged, and the jazz serve labels its chords as slash chords (I/3).

| Step | Id | L | Rule | Check (mod 12, REHARM §4.1 notation) |
|---|---|---|---|---|
| 44 | `rb-inv6` | 4 | I, ii, IV, V, vi; at least two chords in first inversion, the bass smoother than root position | chord ∈ the five; ≥ 2 slots with B = the chord's 3rd; `inv: true` |
| 45 | `rb-cad64` | 5 | a cadential 6/4 at the final cadence: I6/4 – V(7) – I | slots e−2, e−1, e: I with B = R + 7, then V or V7 over the same bass, then I root position; the 6/4 on a strong slot |
| 46 | `rb-predom` | 6 | every cadence's V is approached by IV, ii6 or ii6/5 | at each phrase end x–V–I or x–V: x ∈ {IV, ii with B = its 3rd, ii7 with B = its 3rd} |
| 47 | `rb-nct` | **5** | a melody with passing and auxiliary notes: harmonize strong notes only; weak notes outside the chord must be passing or auxiliary | strong notes: the base check; each weak note not in the slot's chord moves by step in and by step out (same direction = passing, return = auxiliary). Meter-aware strong notes (REHARM §7.1) |
| 48 | `rb-dim7` | 7 | minor key: the leading-tone diminished 7th resolving to i at least once | q = dim7 with pcs ⊇ {key − 1}; next chord i (any inversion); `mode: 'minor'` |
| 49 | `rb-neap` | 7 | minor key: the Neapolitan sixth before V at least once | chord = major triad on key + 1 with B = its 3rd; next V, V7 or I6/4–V |
| 50 | `rb-aug6` | 8 | an augmented sixth (Italian, French or German, named at the start) before V | pcs = {key + 8, key, key + 6} (+ key + 2 Fr, + key + 3 Ger); B = key + 8; next V or I6/4; `params: ['it', 'fr', 'ger']` |
| 51 | `rb-satb` | 8 | the rule `rb-free-mod` in four voices (keyboard or SATB): no parallel 5ths or 8ves, the leading tone rises at V–I in an outer voice, voices within an octave of each other above the bass | `rb-free-mod`'s check + a **new voice-leading check** (v0.1 Q4). Four voices read from the played cluster (lowest = bass, highest = melody, the two inner by pitch) |

**Material:** the songbook's PD tunes, filtered by the existing solvability test (REHARM §9). `rb-dim7`, `rb-neap` need minor tunes; `rb-aug6` needs a cadence with ♭6̂–5̂ in the bass. Chorale melodies stay behind G-R8.

## 4. The jazz ladder L0–L8

### 4.1 The sources (opened 2026-12-15 unless marked RR)

**Exam syllabi with a grade per item:**
- **RSL (Rockschool), *Popular Music Theory Syllabus Guide 2015–2018*, Debut–Grade 8** [V]: https://cloud.rslawards.com/file/download/Rockschool-Popular-Music-Theory-Syllabus-2015-18.pdf. Harmony per grade: G3 "harmonised major scales, including diatonic chords", chord charts from Roman numerals; G4 "Naming chords: maj7, min7, dom7, m7b5"; G5 inversions; G6 "6th, sus 2 & 4, diatonic chords including maj 9th, min 9th and dom 9th"; G7 "Chord identification: diatonic 11 and 13"; G8 "Understanding chords: extended and altered". No reharmonization device is named at any grade. A 2015–18 guide; a later edition was not found.
- **ABRSM, *Music Performance Grades: Jazz Piano*, syllabus from 2026** [V]: https://www.abrsm.org/sites/default/files/2025-09/Jazz%20Piano%20Performance%20Grades%20Syllabus%20from%202026.pdf. Repertoire only. Grades 6–8 play from a lead sheet with "accompaniment realised from the chord sequence" and "suitable jazz vocabulary and comping voicing". **No harmony list per grade**, so it places no rule.
- **LCME Jazz Piano Grades syllabus 2016** [V]: https://lcme.uwl.ac.uk/media/l2ikj2zw/jazz-grades-syllabus-2016.pdf. Generic marking criteria ("chord symbols observed correctly"); no harmony list per grade. Places no rule.
- **AMEB Contemporary Popular Music:** a search snippet says the keyboard syllabus was withdrawn from 2021 in favour of Rockschool; **not opened**, not used.
- **No jazz exam syllabus with reharmonization devices per grade was found.** The jazz ladder therefore rests on RSL for chord vocabulary and on method **orders** for devices.

**Method and course orders:**
- **Berklee Online, *Harmony 2*** lesson list [V]: https://online.berklee.edu/courses/harmony-2. 2 Harmonic Function and Secondary Dominants; 3 Secondary Dominants and Guide Tones; 4 Related II's, Tensions and Secondary Dominants; 5 Extended Dominants, Deceptive Resolutions and Tensions; 6–7 Minor Key Harmony; 8 Modal Interchange; 10 Blues.
- **Berklee College, HR-213 *Harmony 3 for Entering Students*** [V]: https://college.berklee.edu/node/2473286. Combines Harmony 2 and 3: secondary and extended dominants, modal interchange, minor-key harmony, substitute dominants, diminished patterns, modulation.
- **Berklee College, HR-214 *Harmony 4 for Entering Students*** [V]: https://college.berklee.edu/node/2473291. Deceptive resolutions, contiguous dominants, modal interchange, pedal point and ostinato, modal harmony, hybrid voicings with constant structures.
- **Berklee Online, *Reharmonization Techniques*** lesson list, re-read [V]: https://online.berklee.edu/courses/reharmonization-techniques. "Level 4 (Advanced)", prerequisite *Music Theory 201*. 1 What Is Reharmonization?; 2 Reharmonization of Diminished 7th Chords; 3 Reharmonizing Turnarounds; 4 Tonic for Tonic, Subdominant for Subdominant; 5 Dominant for Dominant and Axis System; 6 Diatonic and Dominant Approaches; 7 Chromatic and Parallel Approaches; 8 Bass Line Reharmonization; 9 Expanded Substitution, Approach and Key Area Techniques; 10 Tonicization and Line Cliché Reharmonization; 11 Blues Form Reharmonization; 12 Modal Reharmonization. (RR's summary of this list left out lessons 2–3.)
- **Levine, *The Jazz Theory Book*, Sher 1995**, contents [V]: https://www.ejazzlines.com/mc_files/2/shjtb.pdf. Ch. 2 The Major Scale and the II-V-I Progression (p. 15); Part III Reharmonization: ch. 13 Basic Reharmonization (p. 259), ch. 14 Advanced Reharmonization (p. 303), Coltrane Changes (p. 351), Three Reharmonizations (p. 371). The subsections of ch. 13–14 are **not shown** in the sample; no device is placed by them.
- **Levine, *The Jazz Piano Book*, Sher 1989**: ch. 6 Tritone Substitution, ch. 14 Upper Structures [V RR].
- **Aebersold, *Jamey Aebersold Jazz* Vol. 16, *Turnarounds, Cycles & II/V7s*** [V]: https://www.jazzbooks.com/jazz/product/V16ES. Level "Intermediate/Advanced"; prerequisite "Volume 3 - The ii/V7/I Progression". Tracks: turnarounds, cycles of dominants, ii/V7 "Descending and Ascending", "Tritone Substitutions and IV/bVII/I", "Coltrane Changes".
- **Felts, *Reharmonization Techniques*, Berklee Press 2002:** the chapter list (simple substitution, diatonic approach, …, line clichés, diminished 7th chords, modal reharmonization, hybrid voicings, constant structure patterns) comes from a library-catalogue **search snippet**; the catalogue page returned 403 and was **not opened**. Used for order only, as [P].
- **Open Studio:** titles only (v0.1); no order. Not used for any level.

### 4.2 Rule by rule

RSL grade ≈ Level [P]. The other sources give an order; "early / mid / late" is the device's place in that order.

| Rule (v0.1 L) | RSL grade | Order sources | Verdict |
|---|---|---|---|
| `rb-seventh` (3), now J | 4 | Levine ch. 2 (II–V–I first) | ok (−1) |
| `rb-1357` (4) | 4 | | ok |
| `rb-diatonic` (4), S | 3 | Berklee reharm lesson 4; Felts ch. 1 [P] | ok (+1) |
| `rb-func-sub` new (5) | 3–4 (diatonic 7ths) | Berklee reharm lesson 4 "Tonic for Tonic, Subdominant for Subdominant"; Felts "simple substitution" first [P] | **→ 4** (diatonic only; beside `rb-diatonic`) |
| `rb-sixth`, `rb-ninth` (5) | 6 | | ok (−1) |
| `rb-secdom` (5) | — | *Harmony 2* lesson 2, the first chromatic topic | ok |
| `rb-iiV` (6) | — | *Harmony 2* lesson 4 (right after secondary dominants); Aebersold Vol. 3 is the prerequisite of Vol. 16 | **→ 5** |
| `rb-pdim` (7) | — | reharm lesson 2 (second of 12); HR-213 "diminished patterns" | **→ 5** |
| `rb-eleven` (6) | 7 | | ok (−1) |
| `rb-tritone` (6) | — | HR-213 (Harmony 3); reharm lesson 5; Aebersold Vol. 16; Levine *Piano Book* ch. 6 | ok |
| `rb-backcycle` (8) | — | *Harmony 2* lesson 5 "Extended Dominants"; HR-214 "contiguous dominants"; Aebersold Vol. 16 "Cycles" | **→ 6** |
| `rb-chrom-iiV` (8) | — | Aebersold Vol. 16 "II/V7 Descending and Ascending" with the tritone subs; reharm lesson 7 chromatic approaches | **→ 6** |
| `rb-dimsub` (8) | — | HR-213 "diminished patterns" beside substitute dominants; reharm lesson 2 | **→ 6** |
| `rb-colour13` (7) | 7 (13), 8 (altered) | | ok |
| `rb-mi` (7), S | — | *Harmony 2* lesson 8 (with secondary dominants); HR-214 again | ok for the S compromise; jazz alone would place it at 5–6 |
| `rb-bass-chrom` (7) | — | reharm lesson 8 | ok |
| `rb-pedal` (7), S | — | HR-214 (Harmony 4) | ok |
| `rb-cliche` (7) | — | reharm lesson 10; HR-213 / Felts after the approach chords [P] | ok |
| `rb-rotate` (7) | — | none | [P] **→ 5** (spread) |
| `rb-tt11` (8) | 8 (altered) | | ok |
| `rb-colour-fix` (8) | 8 | | ok |
| `rb-ust` (8) | 8 (altered) | Levine *Piano Book* ch. 14 (late) | ok |
| `rb-constant`, `rb-plane`, `rb-quartal` (8) | — | reharm lesson 12 "Modal Reharmonization" (last); HR-214 "constant structures" (Harmony 4, last); Felts last chapter [P] | **→ 8+** (owner) |
| `rb-coltrane` (8+) | — | Levine: Coltrane Changes after ch. 14; Aebersold Vol. 16 (last tracks) | ok |

**RSL places no jazz rule more than one level from its grade.** No jazz source gives a grade for a device, so the device moves below follow order evidence, not a grade.

**What the jazz sources contradict:**
- **Extended dominants come early in Berklee's core.** *Harmony 2* teaches them in lesson 5, right after secondary dominants and related ii's. v0.1 had `rb-backcycle` at L8; it moves to L6. Aebersold keeps cycles in an "Intermediate/Advanced" volume beside tritone subs, which also fits L6.
- **Modal interchange comes early in Berklee's core** (*Harmony 2* lesson 8). `rb-mi` stays at L7 because it is shared, and the classical boards put mixture at G8.
- **Passing diminished chords come early in the Berklee reharm course** (lesson 2). They also need the dominant logic (°7 = rootless V7♭9), so they go to L5 beside `rb-secdom`.
- **RCM Theory Level 8** asks for "identification of … quartal chords" (mapped L5). That is recognition, not harmonizing a melody with them, so it does not argue against 8+.

### 4.3 The spread (owner: ≤ about 8 items per level per track; experimental to 8+)

An **item** is a rule or a moved step. `k-tune-7…10` (one task on four heads) counts as one item [P].

| L | v0.1 items | v0.2 items | In | Out |
|---|---|---|---|---|
| 4 | 3 | 4 (5 in v0.3) | `rb-func-sub` (new); v0.3: `rb-inv6` (S) | — |
| 5 | 4 | 6 (7 in v0.3) | `rb-iiV`, `rb-pdim`, `rb-rotate`; v0.3: `rb-v7-inv` (S) | `rb-func-sub` |
| 6 | 5 | 8 | `rb-backcycle`, `rb-chrom-iiV`, `rb-dimsub`, `k-reharm-4` | `rb-iiV` |
| 7 | 9 | 9 | `k-ctone-6`, `k-theory-5` (each beside its rule) | `rb-pdim`, `rb-rotate` |
| 8 | 20 (17 counting `k-tune-7…10` as one) | 7 (10 steps) | — | `rb-backcycle`, `rb-chrom-iiV`, `rb-dimsub`, `k-reharm-4`, `k-ctone-6`, `k-theory-5`, `rb-constant`, `rb-plane`, `rb-quartal`, `k-reharm-18` |
| 8+ | 4 | 8 | `rb-constant`, `rb-plane`, `rb-quartal`, `k-reharm-18` | — |

**Each move and its ground:**
- `rb-iiV` 6 → 5: Berklee *Harmony 2* lesson 4, right after secondary dominants (lesson 2) [V]; Aebersold Vol. 3 (ii–V–I) is the prerequisite of Vol. 16 [V].
- `rb-pdim` 7 → 5: Berklee reharm lesson 2 [V]; HR-213 "diminished patterns" [V].
- `rb-rotate` 7 → 5: [P]. A role rule on one held note, the next step after `k-ctone-2` (L4, "one note, seven 7th chords"). Its roles are chord tones (`Q: TERTIAN`), so no colour tone is needed.
- `rb-backcycle` 8 → 6: Berklee *Harmony 2* lesson 5 "Extended Dominants" [V]; HR-214 "contiguous dominants" [V]; Aebersold Vol. 16 cycles [V]. It needs 3+ slots (A7), so it follows `rb-iiV` (L5), not beside it.
- `rb-chrom-iiV` 8 → 6: Aebersold Vol. 16 groups descending ii–Vs with tritone subs [V]; reharm lesson 7 chromatic approaches [V]. It follows `rb-tritone` in the same level.
- `rb-dimsub` 8 → 6: HR-213 lists "diminished patterns" beside substitute dominants [V].
- `k-reharm-4` 8 → 6: its devices (tritone subs, backdoor, passing dim, added ii–V) are all at L5–L6 now. It closes L6 as the combination task.
- `k-ctone-6` 8 → 7 and `k-theory-5` 8 → 7: each is the given form of an L7 rule (`rb-bass-chrom`, `rb-cliche`). A given step sits right before its rule (REHARM §2).
- `rb-constant`, `rb-plane`, `rb-quartal`, `k-reharm-18` → 8+: the owner's decision. The sources place them last: Berklee reharm lesson 12 and HR-214 (the last core harmony course) [V], Felts' last chapter [P].
- **Kept at L8:** `rb-colour-fix`, `rb-tt11`, `rb-ust` (RSL G8 "extended and altered" [V]; Levine *Piano Book* ch. 14 [V RR]), `k-reharm-16` (the sus reharm), `k-ctone-5`, `k-ctone-7` (the held-note strand's top), `k-tune-7…10` (whole heads, the top of A5).
- **Gate check (REHARM §6):** Harmony promotion keys on moved steps. L6 now also has `k-reharm-4`, L7 has `k-ctone-6` and `k-theory-5`; L8 loses `k-reharm-18`. The REHARM §3 list changes with them; the area rank reads the new levels.

### 4.4 The ladder

| L | Rules (S = shared, J = jazz) and moved steps | Curricula / order |
|---|---|---|
| 0–2 | the shared base (§2) | as §3.4 |
| 3 | `rb-I-IV-V` S, `rb-cadence` S, `rb-seventh` J | RSL G3–4 [V] |
| 4 | `rb-diatonic` S, **`rb-inv6` S (v0.3)**, **`rb-func-sub` J (k-rbr-52)**, `rb-1357` J (+ `k-ctone-2`) | RSL G3–5 [V]; Berklee reharm lesson 4 [V]; Berklee *Music Theory 101* lessons 8, 10 [V] |
| 5 | `rb-sixth`, `rb-ninth`, `rb-secdom`, `rb-iiV`, `rb-v7-inv` S (v0.3), `rb-pdim`, `rb-rotate` | Berklee reharm lesson 8, *Music Theory 301* lesson 3 [V]; RSL G6 [V]; *Harmony 2* lessons 2–4 [V]; reharm lesson 2 [V] |
| 6 | `rb-eleven`, `rb-tritone`, `rb-backcycle`, `rb-chrom-iiV`, `rb-dimsub` (+ `k-ctone-3`, `k-reharm-23`, `k-reharm-4`) | RSL G7 [V]; *Harmony 2* lesson 5, HR-213 [V]; Aebersold Vol. 16 [V] |
| 7 | `rb-colour13`, `rb-mi` S, `rb-pedal` S, `rb-bass-chrom`, `rb-cliche` (+ `k-ctone-4`, `k-ctone-6`, `k-theory-5`, `k-reharm-24`) | RSL G7–8 [V]; reharm lessons 8, 10 [V]; HR-214 [V] |
| 8 | `rb-colour-fix`, `rb-tt11`, `rb-ust` (+ `k-reharm-16`, `k-ctone-5`, `k-ctone-7`, `k-tune-7…10`) | RSL G8 [V]; Levine *Piano Book* ch. 14 [V RR]; Levine ch. 14 title [V] |
| 8+ | `rb-constant`, `rb-plane`, `rb-quartal` (+ `k-reharm-18`), `rb-cycle-tune`, `rb-coltrane`, `rb-negative`, `rb-sight` | reharm lesson 12, HR-214 [V]; Levine Coltrane Changes [V] |

### 4.5 The new jazz rule

| Step | Id | L | Rule | Check |
|---|---|---|---|---|
| 52 | `rb-func-sub` | **4** | the given chords shown; replace at least two by another diatonic chord of the same function that holds the melody note (I → iii7 or vi7; IV → ii7; V7 → viiø7) | `needsOrig: true`; for ≥ 2 slots, chord ≠ orig and function(chord) = function(orig) by the table; base check on m |

## 5. The difficulty order within a level

### 5.1 The axes

| Axis | What it measures | Easy → hard |
|---|---|---|
| **A1 melody chromaticism** | strong melody notes outside the key ÷ strong notes | 0 → any |
| **A2 harmonic-rhythm density** | slots a bar | 1 a bar → 2 a bar → every beat → every note (`rb-per-note`) |
| **A3 voices** | how many voices are graded | chord + melody → outer voices graded (`outer`, L6) → 4 voices graded (`satb`, **L7**; `rb-satb`, `rb-chorale`); in jazz the `voicing` axis (shell → rootless → drop 2 → drop 3 → quartal) |
| **A4 key distance** | the key | the level's K_H(L) in its existing order (C, G, F first, then by accidentals) |
| **A5 form length** | the material | note → cell → 4-bar phrase → whole melody (8–32 bars) → unseen tune at sight |
| **A6 mode** | major or minor | major → minor (rules with `mode: 'both'`) |
| **A7 rule tightness** | what the rule leaves open | a named role or a closed chord set → a relation over 2 chords → a relation over 3–4 chords → a shape rule (no tertian reading) |

### 5.2 Mechanisms (all existing; no new engine)

| Axis | Mechanism that already exists | What this spec adds |
|---|---|---|
| A7 (+ A1 by the rule's vocabulary) | the serve order of the level's steps | **data:** a per-track teaching-order list `RBR_ORDER: Record<TrackId, string[]>`, read like `PIANO_SUB_RUNGS` (subRungs.ts). It breaks ties inside a level only; the offer gate, the level and the pass rules are untouched |
| A5 | REHARM §5 stages S1 → S3 (`scopeOf`, `rbrStage`) | nothing |
| tempo | S4, the one tempo engine (`rbTempo(level)`) | nothing |
| A4 | key = a new item (rule × key), K_H(L) (keySets.ts) | nothing |
| A6 | the tune filter `rbTunes` by `mode` | serve major tunes first when the rule allows both [P] |
| A1, A2, A5 inside a stage | the tune pick in `rbrMaterial` (seeded today) | **a static prior** to sort the usable tunes: d(t) = 2·(chromatic strong notes ÷ strong notes) + (slots a bar − 1) + log2(bars ÷ 8). Weights are guesses [P] |
| A3, and every axis at S5 | the variation engine and the load model (VL §2–§4) | the classical values of the existing `voicing` axis: `outer` (L6) and `satb` (**L7**, was L8). No new axis |

### 5.3 The teaching order per level (the `RBR_ORDER` data)

Read left to right. New rules in **bold**.

| L | Classical | Jazz |
|---|---|---|
| 0 | `rb-root` | `rb-root` |
| 1 | `rb-third` → `rb-fifth` | same |
| 2 | `k-ctone-1` → `rb-135` → `rb-I-V` | same |
| 3 | `rb-I-IV-V` → `rb-cadence` | `rb-seventh` → `rb-I-IV-V` → `rb-cadence` |
| 4 | `rb-diatonic` → **`rb-inv6`** | `k-ctone-2` → `rb-1357` → `rb-diatonic` → **`rb-inv6`** → **`rb-func-sub`** |
| 5 | `rb-v7-inv` → **`rb-cad64`** → **`rb-nct`** | `rb-sixth` → `rb-ninth` → `rb-rotate` → `rb-secdom` → `rb-iiV` → `rb-v7-inv` → `rb-pdim` |
| 6 | **`rb-predom`** → `rb-minor` | `rb-eleven` → `k-ctone-3` → `rb-tritone` → `rb-backcycle` → `rb-chrom-iiV` → `rb-dimsub` → `k-reharm-23` → `k-reharm-4` |
| 7 | `rb-per-note` → `rb-bass-step` → `rb-pedal` → **`rb-dim7`** → `rb-secdom-all` → `rb-free-mod` → `rb-mi` → **`rb-neap`** | `k-ctone-4` → `rb-colour13` → `rb-mi` → `rb-pedal` → `k-ctone-6` → `rb-bass-chrom` → `k-theory-5` → `rb-cliche` → `k-reharm-24` |
| 8 | **`rb-aug6`** → **`rb-satb`** | `rb-colour-fix` → `rb-tt11` → `rb-ust` → `k-reharm-16` → `k-ctone-5` → `k-ctone-7` → `k-tune-7…10` |
| 8+ | `rb-chorale` | `k-reharm-18` → `rb-constant` → `rb-plane` → `rb-quartal` → `rb-cycle-tune` → `rb-coltrane` → `rb-negative` → `rb-sight` |

**Why this order:**
- **Within a level:** a role rule on a single note (A5 note, A7 named role) before a vocabulary rule on a phrase. A closed diatonic set before chromatic chords (A1). 2-chord relations before 3–4-chord relations (A7: `rb-backcycle` after `rb-iiV` and `rb-tritone`). A moved given step right before the rule it is the given form of (REHARM §2). Combination tasks (`k-reharm-23`, `k-reharm-4`, `k-reharm-24`) and whole heads (`k-tune-7…10`) last (A5).
- **Classical L5:** the textbook order (A&S ch. 4 → 6; Kostka ch. 9 → 11): V7 inversions, then the cadential 6/4, then non-chord tones.
- **Classical L7:** the textbook order (A&S ch. 13 → 15 → 17 → 18; Kostka ch. 14 → 16 → 18 → 21 → 22): the leading-tone dim7, then applied chords, then modulation, then mixture, then the Neapolitan. It runs after the A2 step (`rb-per-note`) and the bass rules. v0.1 put the minor-only rules last (A6); the textbook order wins here, because `rb-dim7` is part of the diatonic minor vocabulary in both books.
- **Jazz L5–L6:** Berklee *Harmony 2* order (secondary dominants → related ii's → extended dominants), then HR-213 (substitute dominants, diminished patterns).

**A two-track learner** gets both lists. A shared rule appears in both and is served once; its pass counts in both tracks (TRACKS §2 S).

## 6. Rules per level per track

Rules a track has per level (S + own track; moved steps in brackets). ≥ 2 rules per level from L1 is REHARM §4.5's floor, kept per track. ≤ about 8 items is the owner's cap (§4.3).

| L | Classical | Jazz |
|---|---|---|
| 0 | 1 | 1 |
| 1 | 2 | 2 |
| 2 | 2 (+1) | 2 (+1) |
| 3 | 2 | 3 |
| 4 | 2 | 4 (+1) |
| 5 | 3 | 7 |
| 6 | 2 | 5 (+3) |
| 7 | 8 | 5 (+4) |
| 8 | 2 | 3 (+4, one of them `k-tune-7…10`) |
| 8+ | 1 waiting (`rb-chorale`) | 7 (+1) |

- **Classical:** every level from L1 has ≥ 2; L7 holds 8 (the chromatic vocabulary of ABRSM G7–8 and RCM L10–ARCT). Moving `rb-free-mod` down leaves L8 with 2 rules, as ABRSM G8 and RCM ARCT hold two new chord families (augmented sixths, and the full chorale) beyond L7.
- **Jazz:** every level from L1 has ≥ 2 rules; no level holds more than 9 items.
- **New rules:** still 9 (`k-rbr-44…52`).

## 7. Migration (ids never change)

- **Tags (styles.ts `TRACK_OF_LEVEL`):** the family row `k-rbr: 'jazz'` stays as the default; step rows override it:
  - `...each('k-rbr', [1, 2, 3, 4, 5, 6, 7, 10, 14, 20, 23, 44], 'shared')` (v0.1 had 8 too; `rb-seventh` is jazz now; v0.3 adds 14 and 44);
  - `...each('k-rbr', [18, 24, 27, 28, 38, 43, 45, 46, 47, 48, 49, 50, 51], 'classical')`;
  - jazz by the family default: `8, 9, 11–13, 15–17, 19, 21, 22, 25, 26, 29–37, 39–42, 52`;
  - `...each('k-ctone', [1], 'shared')` (the given form of `rb-135`).
- **Levels (`RbRule.level`):** `rb-I-V` 2, `rb-I-IV-V` 3, `rb-iiV` 5, `rb-pdim` 5, `rb-rotate` 5, `rb-backcycle` 6, `rb-chrom-iiV` 6, `rb-dimsub` 6, `rb-free-mod` 7, `rb-constant` 9, `rb-plane` 9, `rb-quartal` 9; new rules as §3.5 and §4.5 (`rb-nct` 5, `rb-func-sub` 4).
- **Levels of the moved steps (family step tables):** `k-reharm-4` 6, `k-ctone-6` 7, `k-theory-5` 7, `k-reharm-18` 9 (8+). REHARM §2.1's count table and §3 promotion list follow.
- **`rb-sight`:** `params` drop `rb-constant`; the card says "a rule of L6–L8" [P].
- **`RbRule.style` is removed** (one layer: the track tag). `tests/trackTags.test.ts` gains: every `k-rbr` step has a tag; every level L1–L8 has ≥ 2 rules per track (S + own); no level has more than 9 items per track.
- **SPEC-TRACKS §2 row:** Harmony · reharm is V (done there, owner 2026-12-15); the base L0–L4 is S inside it.
- **Levels stored:** per track for the V cells, once for the S cells (TRACKS §6). A pass on an S rule counts in both tracks' Reharm level.
- **Records:** no users (memory `no-active-users`); the owner's accounts keep every pass. A rule that moves up (`rb-I-V`, `rb-I-IV-V`, the three 8+ rules) keeps its passes; shown levels never drop (memory `never-lose-progress`; TRACKS §4).
- **Build order (when approved):** tags, levels and the `style` removal → `RBR_ORDER` + the tune prior → `rb-inv6`, `rb-cad64`, `rb-nct`, `rb-predom` (classical L4–L6) → `rb-func-sub` → `rb-dim7`, `rb-neap`, `rb-aug6` → the voice-leading check, `rb-satb`, and the `voicing` values `outer` / `satb`.
- **Tests (related files only, UTC and local time):** `tests/trackTags.test.ts`, `tests/trackStyleGolden.test.ts`, the reharm rule tests of REHARM §13.1 (each new rule: a solvable PD tune exists in its key set, a correct take passes, one named wrong take fails with its line), `tests/subAreas.test.ts` (moved-step levels), `tests/specsIndex.test.ts`.

**Holes this draft knows of:** the voice-leading check (v0.1 Q4) has no spec yet beyond §3.5; the tune prior's weights are guesses; `rb-bass-step` and `rb-rotate` have no source; the RCM-to-Level mapping and "RSL grade ≈ Level" are this spec's own [P]; Levine's ch. 13–14 subsections and Felts' contents were not seen. Spec-check (the 22 items) not run on v0.2.

**Build notes (2026-12-16, the build of §7; each choice the spec left open is [P]):**
- `rb-cad64`: "the final cadence" = the first slot of the last bar is the final I; the 6/4 is two slots before it and starts its bar [P].
- `rb-nct`: a tune enters the rule's set only with at least one weak note [P]. `rb-aug6`: `mode: 'both'` (major and minor tunes) [P]; It+6 and Fr+6 are read as two new qualities from the ♭6 (only this rule reads them), Ger+6 reads as the 7th chord on ♭6.
- `rb-satb`: four distinct notes per slot; the solver may put any chord tone in the bass when the voice leading needs it (own bass first); the leading-tone check runs at every V – I in the home key [P]. The "smoother bass" of `rb-inv6` is not checked: the §3.5 check column (≥ 2 first inversions) is built as written.
- The tune prior keeps a seeded draw of one unit on top of d(t), so S4 takes do not repeat the easiest tune [P].
- `k-rbr-43` gets its classical row when the chorale is served (it has no step while it waits for G-R8).
- Not built yet: the `voicing` axis values `outer` / `satb` (no reharm voicing axis exists in code yet), and a per-track order for the learner's own tracks (`stepsOfSub('reharm')` breaks ties by both lists).

## 8. Owner questions (each with a default)

v0.1's 8 questions were approved with their defaults (owner, 2026-12-15); v0.1 Q3 is replaced by the `rb-free-mod` move.

1. **The shared base stays earlier than the written theory exams.** ABRSM, Trinity and RCM teach I–IV–V, cadences and the six triads 1–2 grades later than our L2–L4. The keyboard-harmony test (LCME), which checks the same task as ours, agrees with our order. v0.2 moves only `rb-I-V` and `rb-I-IV-V` up by one. **Default: keep the rest.** **Owner 2026-12-15: approved.**
   - הבסיס המשותף מוקדם ממבחני התיאוריה בכתב, אבל תואם למבחן ההרמוניה במקלדת. להשאיר כך (חוץ משני הכללים שעלו ברמה אחת)? ברירת מחדל: כן.
2. **`rb-diatonic` stays at L4** (written boards: 6; RCM and Kostka: 4). **Default: yes.** **Owner 2026-12-15: approved.**
   - שש המשולשים של הסולם נשארים ברמה 4? ברירת מחדל: כן.
3. **`rb-seventh` becomes jazz only.** Classical meets 7th chords through V7 (L5) and ii7 (L6), as all three boards do. **Default: yes.** **Owner 2026-12-15: approved.**
   - ספטימה על כל דרגה רק בג׳אז? ברירת מחדל: כן.
4. **The jazz spread of §4.3**, with `k-tune-7…10` counted as one item. **Default: yes.** **Owner 2026-12-15: approved.**
   - הפיזור של רמה 8 בג׳אז, כמו בטבלה? ברירת מחדל: כן.
5. **Four voices graded from L7** (the `satb` voicing), not L8. **Default: yes.** **Owner 2026-12-15: approved.**
   - בדיקת ארבעה קולות מרמה 7? ברירת מחדל: כן.
6. **Inversions shared (v0.3):** `rb-inv6` (L4) and `rb-v7-inv` (L5) count for both tracks; in jazz they are served as slash chords over a stepwise bass. `rb-cad64` stays classical. **Default: yes.** **Owner 2026-12-15: approved.**
   - היפוכים משותפים לשני המסלולים (בג׳אז: אקורדי לוכסן מעל בס בצעדים)? ברירת מחדל: כן.
