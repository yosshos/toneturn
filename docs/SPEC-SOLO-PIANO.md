# SPEC-SOLO-PIANO v0.1 (2026-12-15): Solo piano as one V sub-area on the tracks model, a classical and a jazz ladder of two roles, one independence signal

Doc status: draft — v0.1 for owner review: Solo piano = an LH harmonic role + an RH melody or improvised line, measured by two-role independence; one V sub-area (`melodychords`) with a level per track; LH-alone patterns move to the Comping area as the V sub-area `lefthand` (ids unchanged); per-track L0–L8 ladders with sources, the opening rule, the grader signal, the inventory and gaps, the migration; 8 owner questions (2026-12-15)

Docs only. This spec changes no app code. It builds on SPEC-TRACKS v0.4 (**TR**), SPEC-HARMONIZE v0.2 (**HZ**), SPEC-EVIDENCE-RULE v1.0 (**EV**) and the audit `docs/AUDIT-COMPING-SOLO-STYLE-2026-12-15.md` (**AUD**). It reuses the group-D depth spec `docs/piano-depth/D-comping-solo-improv.md` (**PD-D**, part of SPEC-PIANO-DEPTH v1) where that still fits the owner's definitions. Code read at `redesign-v2` cb6e62891: `src/engine/subAreas.ts` (`SUB_AREAS`, `STEP_SUB`, `SUB_SCOPE`), `src/engine/styles.ts` (`TRACK_OF_FAMILY`, `TRACK_OF_LEVEL`, `trackOfLevel`), `src/content/classicalLibrary.ts`, `src/content/songbook.ts`, `src/content/heads.ts`, `src/engine/contentTier.ts`. Step tiers below were read from `contentTier` and `catalog()` on 2026-12-15 in a throwaway test (deleted).

**Tags.** **[V]** = a page or file opened on 2026-12-15, URL or exact citation given. **[V-repo]** = verified in an earlier session and recorded in the repo doc named. **[A]** = an owner decision (memory or spec named). **[P]** = a proposal of this spec, or a claim whose source could not be opened (said so each time). No source is tagged [V] that was not opened.

## תקציר בעברית

- **סולו פסנתר** הוא שני תפקידים יחד: יד שמאל מחזיקה הרמוניה, ויד ימין מנגנת מנגינה או מאלתרת. הוא נמדד בדבר אחד בלבד: עצמאות הידיים. יד שמאל ממשיכה ויציבה כשיד ימין פעילה, והקצב בין הידיים נכון.
- כל אות אחר נזקף לתחום שלו. המנגינה הולכת ל־<bdi>Repertoire</bdi> ול־<bdi>Touch</bdi>. בחירת האקורד הולכת ל־<bdi>Harmony</bdi>. האלתור של יד ימין הולך ל־<bdi>Improvisation</bdi>.
- **הצעה:** תבניות של יד שמאל לבד עוברות לתחום <bdi>Comping</bdi>, באותו מזהה. בקלאסי יש להן סולם משלו: אקורד מלא, אקורד שבור, אלברטי, ואלס, מרש, ליווי מפורק. בג׳אז: <bdi>shells</bdi>, <bdi>rootless</bdi>, סטרייד, בס מהלך.
- **רמה בסולו נפתחת** כשתפקיד יד שמאל באותה רמה נרכש, וגם תפקיד יד ימין. היא עוברת במבחן משלה, לפי כלל הראיות האחיד.
- **לכל מסלול סולם משלו**, מרמה 0 עד רמה 8, עם מקורות. קלאסי: תוכניות בחינה וספרי לימוד. ג׳אז: <bdi>ABRSM Jazz</bdi>, <bdi>Levine</bdi>, <bdi>Open Studio</bdi>.
- **פערים:** בג׳אז יש תוכן כמעט בכל רמה. בקלאסי חסר כמעט הכול: אין סולם תבניות ליד שמאל, ואין תגית מרקם ליצירות.
- 8 שאלות, לכל אחת ברירת מחדל (§9).

## 0. The owner's definitions (fixed; 2026-12-15 [A], memory `owner-answers-2026-12-15`)

1. **Improv** = an RH line; the LH rests or doubles it.
2. **Comping** = an LH bass + RH voicings, or two-hand voicings. Bass, voicings and rhythm each grow in complexity.
3. **Solo piano** = an LH harmonic role + an RH melody **or** RH improvisation. LH-only patterns and two-hand voicings without a melody are Comping, not Solo.
4. **Solo is a separate area:** a V sub-area with a level per track. Its own signal is **two-role independence**: LH continuity and steadiness while the RH is active, plus cross-hand rhythm. Every other signal credits its own area: the melody → Repertoire / Touch; chord choice → Harmony; RH improvisation → Improv.
5. **Solo level t opens** when the LH role at t is acquired (Comping in Jazz; the classical LH ladder in Classical) and the RH role at t is acquired (Improv / Repertoire). It **passes on its own test**, under the uniform evidence rule (EV).
6. **Classical and Jazz have separate LH ladders.** Classical: block → broken chords → Alberti → waltz → march bass → arpeggiated accompaniment… Jazz: shells → rootless → stride → walking-bass LH… (verified against curricula in §3 and §4).
7. **Pop** with melody + harmony is optional-choice material ("Songs & grooves", TR §1). It credits Solo in either track; PD melodies only.
8. **Harmonize** exercises (melody + chords, HZ) credit Harmony for the chord choice and Solo for the two-hand independence.

## 1. What Solo is in the data

### 1.1 The classification rule (one rule for every step, piece and tune)

| What the take holds | Area · sub-area |
|---|---|
| An RH melody or RH line **and** an LH harmonic role (root, bass, pattern, shell, voicing) | **Solo · `melodychords`** |
| An RH line; the LH rests, holds a drone or doubles the line | Improv (`lines` / `vocabulary`) |
| LH alone: a bass, a pattern or a voicing, no RH | Comping area · **`lefthand`** (§2; Q1) |
| An LH bass + RH voicings, or two-hand voicings, no melody | Comping · `comping` (jazz) |
| The melody alone | Repertoire (the head or the piece) |

A take that holds both roles may also credit other areas, each on its own signal (§5.4). It is still **one item** in **one** sub-area (`STEP_SUB`: one step, one sub-area).

### 1.2 The model on TR

- **Solo area = one sub-area, `melodychords`, kind V** (as today in `SUB_SCOPE`). A level per track: the classical column's items count for Classical, the jazz column's for Jazz, `shared` items for both.
- **`lefthand` moves to the Comping area** (Q1), kind V (as today). The jazz column is the jazz LH-alone ladder (shells, rootless, stride, walking). The classical column is the new classical LH ladder (block → … → arpeggiated). **The Comping area then counts in Classical through `lefthand` only;** `comping` stays O-jazz (TR §2). `areaInTrack` already handles this: an area counts in a track when it holds an S or V sub-area.
- **The chain (owner):** Harmony + Time → LH role → Solo; Improv / Repertoire → RH role → Solo.

## 2. The opening rule and the pass

### 2.1 What "acquired at t" reads (per track) [P]

| Track | LH role at t acquired when | RH role at t acquired when |
|---|---|---|
| Classical | `lefthand` (classical column) level ≥ t | Repertoire · `pieces` (classical) level ≥ t |
| Jazz | Comping area level ≥ t in Jazz (`comping` and `lefthand` jazz column both at t; `comping` counts from its first level, L2) | Improv area level ≥ t **or** Repertoire · `pieces` (jazz standards) level ≥ t |

Below a sub-area's first gating level, "acquired" reads the sub-area's own level from its credit (TR §3; the "not required yet" rule, `aheadOf`).

### 2.2 What "opens" does (Q8)

- **Offers:** the offer gate clamps the Solo ceiling for a track at min(LH role level, RH role level) + 1 (the usual "+1" of `areaCeiling`). Written in `offerAreaOf` (AUD §3.4.6), not as a new mechanism.
- **Access stays open** (TR §1, owner: no locks). A learner may play any Solo item.
- **Evidence before opening is kept.** A clean Solo take at t recorded before Solo t opens counts the moment it opens (memory `never-lose-progress`).
- **No cycle.** The jazz standards rule "learned = melody + comping" (SPEC-STANDARDS-LIBRARY §12) is a Solo-type take inside Repertoire. Its independence signal credits Solo (§5.4); Repertoire's own credit for the tune never waits for Solo. Improv is always a way out for the RH role, so the AUD §3.4.5 circle cannot close.

### 2.3 The pass (frozen rules, unchanged)

- **Item evidence (EV §0):** clean at the item's level and target tempo in 2 separate sessions (≥ 2 h apart, `COLD_GAP_H`). Two different items of the same level are preferred (transfer, EV §1.3).
- **"Clean" for a Solo take = the material's own clean** (its `VERDICT_PROFILES` profile: drill, piece run, or the chorus profile of EV §1.3) **and the Solo independence check** (§5.2). A new verdict profile `solo` in the same engine, like the Harris profile; its thresholds are set in shadow (Q7).
- **Sub-area pass:** all items, or mean ≥ 90 with no item < 80 (`passByAverage`, owner 2026-12-15).
- **First gating level:** `melodychords` stays at **L2** in both tracks (Q4). L0–L1 Solo items are practice and credit.

## 3. The classical ladder

### 3.1 Sources (opened 2026-12-15 unless marked)

- **Lancaster & Renfrow, Alfred group-piano text, table of contents** [V]: https://content.alfred.com/catpages/00-30368.pdf (Alfred catalogue sample; the authors E. L. Lancaster and Kenon D. Renfrow are printed in it; the series title is not in the extract, so "Alfred's Group Piano for Adults, Book 1" is [P]). Order: Units 3–6 five-finger patterns; Unit 10 triads and inversions; **Unit 11** "Tonic and Dominant", "The V7 Chord", then "**Block Chords and Broken Chords**" (p. 153); **Unit 12** "Tonic and Subdominant", then "**Alberti Bass and Waltz Bass Accompaniment**" (p. 162); Unit 13 primary chords; Units 19–21 ii, vi, iii; Unit 23 seventh chords.
- **RCM Piano Syllabus 2022, technical requirements** [V], as charted by a third party: https://colorinmypiano.com/wp-content/files/RCM_2022_Technical_Requirements_Charts_Prep-10.pdf (RCM's own PDF, https://teacherportal.rcmusic.com/getattachment/57f3734d-97e5-4777-b67e-4b1111ee31a3/piano-syllabus-2022-edition.pdf, is [V-repo] in CALIBRATION-PIANO-GRADES). Prep A: triad sequence broken and blocked. Levels 1–4: tonic triads broken and blocked, root position then inversions. Level 5: tonic triads with inversions HT 2 octaves, "end with I-V-I"; dominant 7th HS. Level 7: four-note chords broken with inversions. Level 8: "end with I-IV-V6/4-5/3-I". Level 10: broken alternate-note pattern.
- **Hutchinson, *Music Theory for the 21st-Century Classroom*, §14.3 "Arpeggiated Accompaniments"** [V]: https://musictheory.pugetsound.edu/mt21c/ArpeggiatedAccompaniments.html. §14.3.1 arpeggios (broken chords) over a bass; §14.3.2 Alberti bass, "low–high–middle–high".
- **MyMusicTheory, "Keyboard Accompaniment Styles"** (filed under ABRSM Grade 7 harmony) [V]: https://mymusictheory.com/harmony/keyboard-accompaniment-styles/. Order: bass line; chords in the LH (Schubert, a waltz); broken-chord patterns / "Alberti bass"; arpeggio 6/4; thirds and sixths; ostinato. No march style is named.
- **LCME Piano 2026, Keyboard Harmony Test** [V-repo HZ §3.1]: I–V (G1) → I–IV–V, 8 bars (G3) → **an unseen melody with LH chords (G4–5)** → minor, inversions (G6–7) → free diatonic with modulation (G8). The one board that tests a melody over an LH the player supplies.
- **ABRSM Piano 2025–26 lists** [V-repo CLASSICAL-CATALOGUE, checked 2026-12-01]: Tchaikovsky *Chanson italienne* Op. 39/15 G3 (waltz LH); Beethoven (attr.) Sonatina in F Anh. 5/2 G4 (Alberti); Grieg *Waltz* Op. 12/2 G4; Clementi Op. 36/3 G5; Kuhlau Op. 55/3 G5; Joplin *Maple Leaf Rag* G8.
- **March bass:** no source opened that places it. A search (2026-12-15) found none. It is kept because the owner named it; its level is [P] (Q2).
- **Faber, *Basic Piano Adventures*** level pages 2A and 3B [V]: https://pianoadventures.com/piano-books/basic-piano-adventures/level-3b/things-to-know/ — they name chord inversions and five-finger chords, **no accompaniment pattern**. Not used for any level.

Level mapping as HZ §3.2: Grade N ≈ Level N [P]; RCM levels by content.

### 3.2 The ladder L0–L8

| L | LH role (`lefthand`, classical column) | RH role (Repertoire, classical) | Solo item at L (`melodychords`, classical) | Sources |
|---|---|---|---|---|
| 0 | single held notes, then a held 5th, in five-finger position | a five-finger melody | melody over held LH notes | Alfred Units 3–6 [V order]; RCM Prep A triads [V]; level [P] |
| 1 | **block chords** I and V(7), close position | a melody in position, one hand moving | melody over block I–V7 | Alfred Unit 11 [V]; RCM L1 blocked tonic triads [V]; LCME G1 I–V [V-repo] |
| 2 | **broken chords** on I–IV–V; **Alberti on I–V** | a phrased melody with dynamics | melody over broken chords or simple Alberti (gate) | Alfred Units 11–12 [V]; Hutchinson §14.3 [V]; app library: Clementi Op. 36/1 at L2, *La Candeur* (LH broken chords) at L2 [V-repo] |
| 3 | **waltz bass** (bass–chord–chord); Alberti through I–IV–V and in minor | a melody across a wider range, legato phrasing | melody over waltz bass or Alberti; **harmonize a melody with I–IV–V** (HZ `rb-I-IV-V`, L3) | Alfred Unit 12 [V]; *Chanson italienne* ABRSM G3 [V-repo]; LCME G3 [V-repo] |
| 4 | **march bass** (2/4, bass–chord with octave bass) [P]; patterns in inversions | a melody with ornaments and articulation contrast | melody over any L≤4 pattern; **an unseen melody with LH chords** (HZ items) | LCME G4–5 [V-repo]; Beethoven Anh. 5/2, Grieg *Waltz* G4 [V-repo]; march [P] |
| 5 | **arpeggiated accompaniment** over more than an octave (6/4 arpeggio, the Prelude-type figure) | a cantabile melody over a moving bass | melody over arpeggiated LH with pedal | Hutchinson §14.3.1 [V]; MyMusicTheory "arpeggio 6/4" [V]; RCM L5 [V]; Clementi 36/3, Kuhlau 55/3 G5 [V-repo] |
| 6 | wide-span patterns (10th and beyond), waltz leaps at tempo, inner-voice motion | a rubato melody, ornamented | melody over wide-span LH; a whole short piece of this texture | Chopin Waltz Op. 69/2 "G6–7" [V-repo catalogue, marked memory there]; level [P] |
| 7 | the accompaniment shared between hands; melody and accompaniment in **one** hand (the `melacc` feature) | a melody in an inner voice or in the LH | three layers across two hands | `pieceDifficulty.ts:55` `melacc` [V-repo code]; level [P] |
| 8 | the full Romantic texture: bass, middle accompaniment, melody | a singing line with voicing inside chords | a whole piece of three layers at tempo | ABRSM G8 lists [V-repo catalogue]; level [P] |

**Reading the order against the owner's list.** Alfred puts block and broken chords one unit before Alberti and waltz bass, and teaches Alberti and waltz in the same unit. RCM's technique runs blocked/broken triads from Prep A to L4, inversions and I–V–I endings at L5, four-note chords at L7. The ladder keeps the owner's order (block → broken → Alberti → waltz → march → arpeggiated), with Alberti split: on I–V at L2, through I–IV–V at L3. March bass is the one rung without a source.

### 3.3 Within-level difficulty axes (classical)

| Axis | Ladder | Source |
|---|---|---|
| **H** harmonic rhythm | one chord in 2 bars → 1 a bar → 2 a bar | Alfred I–V before I–IV–V [V]; HZ §5 [V-repo] |
| **P** LH pattern density | held → per beat → continuous 8ths → 16ths / triplets | RCM broken-triad note values per level [V] |
| **R** LH register span | within a 5th → an octave → beyond an octave (arpeggiated) → a 10th | RCM 2-octave HT from L4–5 [V]; level per rung [P] |
| **X** cross-hand rhythm | homorhythmic → LH even under an RH with rests and long notes → RH syncopation or dotted rhythm over even LH → 3 against 2 | `pieceDifficulty.ts:214-223` cross-rhythm feature, `crossRhythm.ts:13` served from T7 [V-repo code] |
| **M** RH role | as written → shaped (dynamics, articulation) → ornamented → rubato | SPEC-PIECE-TOUCH [V-repo] |
| **F** length | 8 bars → a section → the whole piece | [P] |
| **T** tempo | by the tempo arc D(b) | SPEC-TEMPO-ARC [V-repo] |

Pieces are ordered by the one difficulty engine (pieceFacts / contentTier), as owner 2026-12-15 asked for standards. No new engine.

## 4. The jazz ladder

### 4.1 Sources (opened 2026-12-15 unless marked)

- **ABRSM Jazz Piano syllabus, Grades 1–5** (2013 update) [V]: https://www.abrsm.org/sites/default/files/2023-12/jazz-piano-syllabus-grades-1-5.pdf.
  - Tunes, every grade: "a fully notated head (the main melody) … and at least one section for improvisation", "All tunes are to be played unaccompanied". The solo-piano form (head + improvised chorus, alone) is the exam's core from G1.
  - Quick study: G1 "with one hand only for pianists" (2 bars); G3 one hand (4 bars); **G4 "with both hands for pianists, the left hand playing a very simple bass line"**, then a 4-bar improvised continuation; **G5 the same, "with the possibility of the right-hand part including two-note chords"**.
- **ABRSM Jazz Piano Performance Grades from 2026** [V-repo HZ §4.1]: G6–8 play from a lead sheet with "accompaniment realised from the chord sequence".
- **Levine, *The Jazz Piano Book*, Sher 1989, contents** [V]: https://www.jazzbooks.com/mm5/samples/D-JP.pdf. Ch. 3 Three-Note Voicings; ch. 5 Adding Notes to Three-Note Voicings; ch. 7 Left-Hand Voicings; ch. 8 Altering Notes in Left-Hand Voicings; ch. 16 Voicings, Voicings, Voicings; **ch. 17 Stride and Bud Powell Voicings**; ch. 19 Block Chords; ch. 20 Salsa and Latin Jazz; ch. 21 'Comping.
- **Open Studio, "Solo Piano Basics: Medium Tempo"** (Siskind), level "Intermediate" [V]: https://www.openstudiojazz.com/courses/solo-piano-basics-medium-tempo/. Order: Two-Note Shells → Three-Note Shells → Left-Hand Shuttle → Left Hand Bass – Right Hand Chords, each with workout and etude.
- **Siskind, *Playing Solo Jazz Piano*, 2nd ed. 2024**: stride ch. 1–4, stride-style comping 5–6, bass lines 7, thickened line 8, shared hands 9–16 [V-repo `docs/research/SISKIND-SOLO-PIANO.md`, from the product page and free chapters, 2026-11-15].
- **Open Studio, "Solo Piano Basics: Ballads"**: stride ballads → shared hands → repeated-quarter ballads → stop-start rubato [V-repo, same doc].

**A conflict the sources leave open (Q3).** Levine teaches stride (ch. 17) after rootless LH voicings (ch. 7). Siskind's book opens with stride (ch. 1–4) and puts bass lines at ch. 7. The owner's order (shells → rootless → stride → walking) follows Levine and Open Studio; so does the app's tiering today (`accomp-3` octave stride T4, `accomp-11` tenths T7).

### 4.2 The ladder L0–L8

LH role = the Comping area in Jazz (`lefthand` jazz column + `comping`). RH role = Improv or Repertoire (standards).

| L | LH role (Comping, jazz) | RH role (Improv / Repertoire) | Solo item at L (`melodychords`, jazz) | Sources |
|---|---|---|---|---|
| 0 | the root once a chord, bass register (`k-lh-1`) | a PD folk head; a 2-bar one-hand response | head over held roots | ABRSM Jazz G1 one hand [V]; level [P] |
| 1 | root–5th, root–octave; the 3rd alone (`k-lh-2/3`) | head with swing 8ths; 2-bar improvised answer | head over root–5th | ABRSM Jazz G1 tunes unaccompanied [V]; level [P] |
| 2 | **two-note shells** 3–7, roots in half notes (`k-lh-4`, `accomp-2`) | a blues head; 4-bar answer, one hand | head + bass notes (`k-tex-1`, gate) | Open Studio lesson 2 [V]; ABRSM Jazz G3 [V] |
| 3 | **three-note bass shells** A/B (`k-lh-5/6`) | a 12-bar line by rule | head over two-note shells (`k-tex-2`); RH line over LH shells (stage ladder) | Open Studio lesson 5 [V]; Levine ch. 3 [V] |
| 4 | **LH shuttle**, bass then shell (`k-lh-7/8/9`); a very simple bass line | 4-bar improvised continuation **over the LH bass line** | head over bass shells (`k-tex-3/4`); quick study with LH bass + RH improvisation | **ABRSM Jazz G4 [V]**; Open Studio lesson 8 [V] |
| 5 | **rootless** LH (A/B); LH bass – RH chords | RH line with two-note chords | head over shell-stride (`k-tex-5`); triads under the melody (`k-harm-13`); LH bass + RH dyads improvising | **ABRSM Jazz G5 [V]**; Open Studio lesson 11 [V]; Levine ch. 7 [V] |
| 6 | **stride**, single and octave bass; ballad 10ths (`k-lh-10`, `accomp-4`) | a whole chorus over a standard's changes | RH notes under the melody (`k-tex-6`); shells under the melody (`k-harm-2`); a PD ballad in solo piano | Levine ch. 17 [V]; ABRSM Perf G6 head realised [V-repo]; level [P] |
| 7 | stride tenths; **walking-bass LH** in quarters (`accomp-11`, `k-nola-4`) | a chorus with the level's devices | block / drop 2 under the melody (`k-harm-3/4/9`); bass in 2 + RH shuttle or drape (`k-tex-7/8/9`); LH comps, RH improvises (`voicings-17`) | Levine ch. 19 [V]; Siskind ch. 7–8 [V-repo]; ABRSM Perf G7 [V-repo] |
| 8 | walking 10ths, broken tenths, stride on standards in all keys | improvised chorus over the whole form, at tempo | stride with an RH melody (`accomp-18`) or free RH (`accomp-16`); a whole PD tune arranged (`k-tex-20`); rubato ballad (`k-tex-15`) | ABRSM Perf G8 [V-repo]; Siskind ballads [V-repo]; Levine ch. 17 [V] |

### 4.3 Within-level difficulty axes (jazz)

| Axis | Ladder | Source |
|---|---|---|
| **H** harmonic rhythm | 1 chord in 2 bars → 1 a bar → 2 a bar | PD-D §D4 [V-repo] |
| **U** LH layer | root → shell → shell + colour → rootless → stride / walking | §4.2 sources |
| **X** cross-hand rhythm | LH on 1 and 3 under a held melody → LH on the beat under RH anticipations → Charleston LH under an 8th-note line → LH walking against RH syncopation | ABRSM Jazz G4–5 [V]; stage LH rhythm ladder `stageLadder.ts:40` [V-repo AUD] |
| **M** RH role | written head → embellished head → fills in the rests → improvised chorus by rule | PD-D §D3.3 [V-repo]; memory `improv-constraint-variety` [A] |
| **F** form | 8 bars → 12-bar blues → 16 → 32 AABA → whole form with key changes | PD-D §D4 [V-repo] |
| **T** tempo | tempo arc D(b); ballads by the slow floor | SPEC-TEMPO-ARC [V-repo] |
| **S** source | learned PD head → PD lead sheet at sight → the learner's own upload | PD-D §D3.3 [V-repo]; memory `standards-chords-only` [A] |

Standards are layered (owner 2026-12-15): each activity fixes one layer and grades the other, with two difficulty scores (melodic, harmonic). Chords-only (copyrighted) tunes give Solo **only an improvised RH over the LH**; a solo head needs a PD melody.

## 5. The measurement

### 5.1 What one take is

As EV §1: a drill take, a whole piece run, or one chorus over the form. The Solo grader runs on any take whose plan holds both roles (§1.1).

### 5.2 The independence check (the Solo signal)

All on onsets the engine already has (`analyze.ts`). RH-active windows = beats in which the RH plays at least one onset; RH-quiet windows = the rest.

| # | Measure | What it reads | Built? |
|---|---|---|---|
| I1 | **LH continuity** | expected LH onsets with no played LH onset in their window, counted **in RH-active windows** | **new** (AUD §5: not measured) |
| I2 | **LH steadiness under load** | the LH onset SD in RH-active windows ÷ the LH onset SD in RH-quiet windows (needs the per-hand split of the pooled SD, `analyze.ts:812-821`); the LH IOI CV `cvL` | split **new**; `cvL` built (`types.ts:1144`) |
| I3 | **LH hesitation** | LH `gap` marks (IOI ratio > 1.5) that start within ⅛ beat of an RH onset | ratio built (`analyze.ts:846-856`); the per-hand count **new** |
| I4 | **Cross-hand rhythm** | at shared onsets: `handsAbs` / `handsMean` (built, `analyze.ts:871-884`); at non-shared onsets: each hand's deviation from the grid, so an RH syncopation that drags the LH onto it is caught | shared built; non-shared **new** |

**Solo-clean** = I1 = 0 dropped LH onsets in RH-active windows (a drill) or ≤ a small count per 32 bars (a piece run or chorus), I2 ≤ a ratio, I3 ≤ a count, I4 within the item's timing window. All numbers are **guesses** run in shadow until the 2027-01-08 review (Q7); the pass rules stay frozen.

### 5.3 What it never reads

The melody's notes and shaping (Repertoire, Touch); the chord choice (Harmony · reharm / connect); the RH rule or vocabulary (Improv); the LH pattern's own notes (Comping · `lefthand` / `comping`). These come in only as the **material clean** precondition (§2.3): a take that is not clean as material credits nothing.

### 5.4 Credit from one take (no double count)

| Take | Solo (`melodychords`) | Other areas, each on its own signal |
|---|---|---|
| A Solo drill step (`k-tex`, `k-harm`, new classical steps) | the item itself | Touch cells by the variation axes (R1, unchanged) |
| A piece run (classical piece, PD jazz head) with LH accompaniment | a Solo evidence record at the piece's level (new record kind, below) | Repertoire item; Touch (EV §1.2) |
| A harmonize take (HZ items, melody + LH chords) | a Solo evidence record at the rule's level | Harmony · reharm item (the chord choice) |
| An improvisation stage with an LH role | a Solo evidence record at the stage level | Improv item (the RH rule) |
| A standard's head + comping (STANDARDS §12) | a Solo evidence record at the tune's level | Repertoire (standards) item |

**The record kind [P]:** `solo:<sourceId>:<tier>`, read by `subOf` as `melodychords`, written like the R1 `cell:` records into the same passLog / cell path (no new store, as EV §2). It is one Solo **item** per source (a piece, a rule, a stage, a tune), so a single piece can never pass the sub-area alone (EV E4).

### 5.5 Feedback lines (diagnostic, never a bare not-yet)

| Case | Line |
|---|---|
| I1 fails | "The left hand stopped under the run in bars 5 and 7 (aim: no gaps). Slow down and keep the bass going." / "יד שמאל נעצרה מתחת לריצה בתיבות 5 ו־7 (יעד: בלי הפסקות). האטו והמשיכו את הבס." |
| I2 fails | "The left hand wavers when the right hand moves: ±40 ms against ±15 ms when it rests (aim ±20). Practise the left hand alone, then add the right." / "יד שמאל מתנדנדת כשיד ימין זזה: ±40 מ״ש לעומת ±15 כשהיא נחה (יעד ±20). תרגלו יד שמאל לבד, ואז הוסיפו את ימין." |
| I4 fails | "Bar 3: the left hand moved onto the right hand's off-beat (aim: on the beat)." / "תיבה 3: יד שמאל עברה לאוף־ביט של יד ימין (יעד: על הפעמה)." |
| clean | "Both hands independent in 31 of 32 bars. Counts for <bdi>Solo piano</bdi>." / "הידיים עצמאיות ב־31 מתוך 32 תיבות. נספר עבור <bdi>Solo piano</bdi>." |

## 6. Inventory and gaps (read from the repo, 2026-12-15)

### 6.1 Solo (`melodychords`) items by content tier, after the §7 moves

| Tier | Jazz drill steps | Classical drill steps | Cross-credit sources (§5.4) |
|---|---|---|---|
| 0 | — | — | classical library pieces L0 (no texture tag) |
| 1 | — | — | `control-28` (T1, Touch · balance: a five-finger figure over held notes) |
| 2 | `k-tex-1` | — | `control-29` (T2); Clementi 36/1, *La Candeur* (L2); HZ `rb-I-V` (L2) |
| 3 | `k-tex-2` | — | Kuhlau 20/1 iii (L3); HZ `rb-I-IV-V` (L3) |
| 4 | `k-tex-3`, `k-tex-4` | — | `control-7` (T4, melody over Alberti); Beethoven Anh. 5/2 (L4); 6 Joplin *School of Ragtime* (L4) |
| 5 | `k-tex-5`, `k-harm-13`, `k-pop-6` (after its melody is replaced, Q6 of AUD) | — | 2 Alberti pieces (L5); 2 rags (L5) |
| 6 | `k-tex-6`, `k-harm-2` | — | 2 Alberti pieces (L6); 8 rags (L6) |
| 7 | `k-tex-7/8/9`, `k-harm-3/4/9`, `voicings-17` | — | 6 rags (L7) |
| 8 | `accomp-16`, `accomp-18`, `k-harm-5/6/7/8/10/11/12`, `k-tex-10/12/13/14/15/16/17/19/20`, `k-tune-6`, `k-tpair-10` (20) | — | *Maple Leaf Rag*, *Carolina Shout* (L8) |

Other cross-credit material: 60 of 63 improvisation stages hold an LH role (AUD §1.1); `k-tune-11…15`, `k-solo-11/12`, `k-bebop-7/11`; 7 served PD heads (`yankee`, `jingle`, `deck-halls`, `korobeiniki`, `swing-low`, `hard-times`, `music-in-the-air`); 40 PD songbook songs with melody + chords (songbook levels 1–5: children 8, folk 10, holiday 8, classical 8, spiritual 4, dance 2).

**Library facts.** The piano library tags `alberti` on 7 pieces (L2 1, L3 1, L4 1, L5 2, L6 2) and `broken-chords` on 48 (either hand: L0 8, L1 5, L2 5, L3 4, L4 3, L5 10, L6 7, L8 6). **No field marks melody-over-LH-accompaniment.** The `melacc` score feature measures melody and accompaniment in **one** hand (AUD §1.3).

### 6.2 LH role (`lefthand` jazz column + `comping`) by tier

| Tier | `lefthand` jazz (moved into Comping) |
|---|---|
| 0 | `k-lh-1` |
| 1 | `k-lh-2`, `k-lh-3` |
| 2 | `k-lh-4/5/6`, `accomp-2`, `k-nola-3` |
| 3 | `k-lh-7/8`, `accomp-5`, `k-nola-5` |
| 4 | `k-lh-9`, `accomp-3/6/7`, `k-nola-1/2/6/7` |
| 5 | `accomp-8`, `k-nola-8`, `k-cadlib-7` |
| 6 | `k-lh-10`, `accomp-4/9/10`, `k-nola-9`, `k-gig-2` |
| 7 | `accomp-11`, `k-nola-4` |
| 8 | `accomp-12/13/14/15/17`, `k-lh-17`, `k-reharm-7`, `k-cadlib-11/13/19` |

`comping` (93 steps) holds content at T2–T8 (AUD §1.2). The classical column holds **one** step: `accomp-1` (Alberti, T1, tagged `classical`). `accomp-10` mixes Alberti with pop, boogie and Latin and is tagged jazz.

### 6.3 Gaps

| Gap | Fill [P] |
|---|---|
| **G1** classical LH ladder: block (L1), broken (L2), Alberti through I–IV–V (L3), waltz (L3), march (L4), arpeggiated (L5), wide-span (L6) | new steps in the `accomp` family, generated from chords like the pedal spec's textures (PD-D §D2.8 already planned `accomp-19` waltz bass); tagged `classical`; append-only ids |
| **G2** classical Solo drill steps at every level | melody over each L≤t LH pattern, the melody from a **PD** source only (songbook classical / folk, or a library excerpt); never app-composed |
| **G3** a texture field in the library | `texture: 'melody-lh'` (and the LH pattern) per piece, hand-checked, so a piece run can emit Solo evidence; until then no piece credits Solo |
| **G4** jazz Solo at L0–L1 | head over held roots and root–5th on the 7 served PD heads (`k-tex` new steps, append-only) |
| **G5** classical Solo L7–L8 drills | none needed: pieces carry these levels once G3 lands |
| **G6** the Solo grader (§5.2 I1–I4) | the per-hand split and windows in `analyze.ts`; shadow first |
| **G7** `k-pop-6` melody | replace the app-written tune with a songbook PD melody (AUD Q7 default) before it counts |

## 7. Migration (ids never change)

1. **`lefthand`:** `area: 'solo'` → `'comping'`; display name "Left-hand patterns" → "Left-hand role" / "תפקיד יד שמאל" [P]; `first: 0`, `keyKind: 'key'`, kind V unchanged. `areaMap.ts:180-183`: `accomp`, `k-lh`, `k-nola` → `comping`; `k-tex` stays `solo`.
2. **`melodychords`:** stays in Solo, kind V, `first: 2`. Display name "Melody with chords" → "Melody or line over the left hand" / "מנגינה או אלתור מעל יד שמאל" [P] (text fit checked in the screenshot round).
3. **`STEP_SUB` moves** (AUD §1.1 by the §1.1 rule):
   - into `melodychords`: `accomp-16` (from `lefthand`), `voicings-17` (from `comping`), `k-pop-6` (from `comping`, after G7);
   - out of `melodychords`: `k-gig-4/6/8` → `comping` (no melody); `jazz-8` → `lines` (the LH doubles; owner's Improv definition); `k-harm-1` → `pieces` (the melody alone).
   - `k-reharm-7` stays in `lefthand` (its RH plays harmony, no melody; AUD).
4. **Tags:** `accomp-1` stays `classical`; new classical steps `classical`; `k-pop-6` and any pop Solo item get an `optional: 'pop'` marker (a field, **not** a track tag) so they credit Solo in either track and are never a required item (TR §1) [P].
5. **Gates:** `gatingSubs` unchanged in shape. The Comping area now gates in Classical through `lefthand` (L0 on). The opening rule (§2.2) is an offer-gate clamp only.
6. **DA:** the `lefthand` minutes move with it from the Solo share to the Comping share (one weighting system, TR T3).
7. **The owner's accounts** (no other users): earned records keep their ids; levels are recomputed. Before switching, run the sim on the owner's account and show the level changes (as with pass-by-average).
8. **Amendments this needs** (not made here): SPEC-TRACKS §2 (the Comping row: `comping` O-jazz + `lefthand` V; the Solo row: `melodychords` only); SPEC-EVIDENCE-RULE §1 (the `solo` profile and the `solo:` record); SPEC-STANDARDS-LIBRARY §12 (head + comping credits Solo by §5.4); PD-D §D2–D3 (superseded by §3–§4 here for these two sub-areas).

## 8. Tests (for the build)

- **SP1** ids: the set of `STEP_SUB` keys is unchanged; only the listed moves change a value.
- **SP2** classification: every `melodychords` step has an RH melody or line and an LH harmonic role in its spec; every `lefthand` step has `hands: 'L'` (or no RH part).
- **SP3** opening: an item at t is offered by default only when both roles are acquired at t; it is playable always; a clean take before opening counts once it opens.
- **SP4** no double count: a harmonize take never moves Solo by its chord choice, and never moves Harmony by I1–I4.
- **SP5** a classical-only learner reaches Solo L2 with no jazz item (sim).
- **SP6** a piece without the texture field emits no Solo record.
- **SP7** goldens of every other sub-area unchanged.

## 9. Owner questions (each with a default)

1. **Where do LH-alone patterns live?** Move `lefthand` (same id) into the Comping area as a V sub-area "Left-hand role", with a classical column (block → arpeggiated) and a jazz column (shells → walking). The Comping area then counts in Classical through it. *Default: yes.* The alternative keeps them in Solo, against the owner's definition.
2. **The classical LH levels** (§3.2): block L1, broken + Alberti on I–V L2, waltz + Alberti through I–IV–V L3, march L4, arpeggiated L5, wide-span L6. March bass has no source found. *Default: keep it at L4 as a proposal; drop it if the owner prefers sourced rungs only.*
3. **Jazz LH order:** stride after rootless (Levine, Open Studio, today's tiers) or stride first (Siskind's book)? *Default: after rootless, as §4.2.*
4. **Solo's first gating level:** *Default: L2 in both tracks, as today;* L0–L1 Solo items are practice and credit.
5. **An unseen melody with LH chords in Classical** (LCME G4–5): one of the classical Solo item kinds from L4, never the only kind. *Default: yes.*
6. **Improvisation stages with an LH role:** the RH rule credits Improv; the independence signal credits Solo; the LH chord-set check is a material precondition only. *Default: yes.*
7. **The Solo-clean thresholds (I1–I4):** run in shadow, show the numbers at the 2027-01-08 review, then set them. *Default: yes; until then a Solo item's evidence uses the material clean alone.*
8. **Opening and early evidence:** opening clamps default offers only; a clean take recorded before Solo t opens counts when it opens. *Default: yes.*
