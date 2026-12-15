# SPEC-SOLO-PIANO v0.2 (2026-12-15): Solo piano as one area with two V sub-areas (the left-hand ladder `lefthand` and the two-role sub-area `melodychords`), a level per track, one independence signal, a rich classical LH ladder

Doc status: draft — v0.2 for owner review: rebuilt on the owner's final definitions (2026-12-15): Comping is always two hands and jazz only; every LH pattern, alone or under a melody or RH improvisation, is Solo; Improv is the RH with the LH resting or doubling; `lefthand` stays in Solo with a classical and a jazz column; 39 step moves between areas; the opening rule reads Solo's own `lefthand` column plus the voicing types open in Harmony or Comping; a classical LH ladder of 33 patterns L0–L8 with axes, Harmony needs and library pieces; classical L0–L3 Solo material from PD folk tunes and pre-1930 US popular songs; 6 owner questions (2026-12-15)

Docs only. This spec changes no app code. It builds on SPEC-TRACKS v0.4 (**TR**), SPEC-HARMONIZE v0.3 (**HZ**), SPEC-EVIDENCE-RULE v1.0 (**EV**) and the audit `docs/AUDIT-COMPING-SOLO-STYLE-2026-12-15.md` (**AUD**). It reuses the group-D depth spec `docs/piano-depth/D-comping-solo-improv.md` (**PD-D**, part of SPEC-PIANO-DEPTH v1) where that still fits the owner's definitions. Code read at `redesign-v2` cb6e62891: `src/engine/subAreas.ts` (`SUB_AREAS`, `STEP_SUB`, `SUB_SCOPE`), `src/engine/styles.ts` (`TRACK_OF_FAMILY`, `TRACK_OF_LEVEL`), `src/engine/drills/generate.ts` (the `accomp` family, `:7884-7918`), `src/engine/drills/latinStyles.ts` (`k-montuno`, `k-brazil`), `src/engine/drills/gigDrills.ts` (`k-gig`), `src/content/songbook.ts`, `src/content/heads.ts`, `src/content/library/{mutopia,pdmx,scanChecked}.ts` (piece levels and technique tags, read 2026-12-15).

**Tags.** **[V]** = a page or file opened on 2026-12-15, URL or exact citation given. **[V-repo]** = verified in an earlier session and recorded in the repo doc or file named. **[A]** = an owner decision. **[P]** = a proposal of this spec, or a claim whose source could not be opened (said so each time). No source is tagged [V] that was not opened.

## תקציר בעברית

- **ההגדרות של הבעלים סופיות.** ליווי (<bdi>Comping</bdi>) הוא תמיד שתי ידיים ובלי מנגינה, ורק בג׳אז. כל תבנית של יד שמאל, לבד או מתחת למנגינה או לאלתור, שייכת לסולו. אלתור הוא יד ימין, ויד שמאל נחה או מכפילה.
- **תבניות יד שמאל נשארות בסולו**, באותו מזהה, עם עמודה קלאסית ועמודה ג׳אזית. ההצעה מגרסה 0.1 להעביר אותן לליווי בוטלה.
- **39 תרגילים עוברים תחום** לפי ההגדרות. למשל: תבניות ליווי של יד שמאל לבד עוברות מליווי לסולו. תרגילים בשתי ידיים בלי מנגינה עוברים מסולו לליווי.
- **רמה בסולו נפתחת** כשתבנית יד שמאל באותה רמה נרכשה, וגם תפקיד יד ימין. סוגי האקורדים שהתבנית משתמשת בהם צריכים להיות פתוחים כבר בהרמוניה או בליווי.
- **סולם יד שמאל קלאסי עשיר:** 33 תבניות מרמה 0 עד רמה 8. לכל תבנית: רמה, צירי קושי, האקורדים שהיא צריכה, ויצירות מהספרייה שמשתמשות בה.
- **רמות 0–3 בקלאסי:** שירי עם ושירים פופולריים ישנים (שפורסמו בארה״ב לפני 1930), מעל תבניות יד שמאל קלאסיות. 47 מועמדים.
- 6 שאלות, לכל אחת ברירת מחדל (§9).

## 0. The owner's definitions (final, 2026-12-15 [A])

1. **Comping is always two hands:** (a) an LH bass line + RH voicings, or (b) two-hand voicings. No melody. What grows: voicing type, voicing density, voice leading, rhythm; in the LH, bass-line complexity. **Comping is jazz only;** Classical has no Comping.
2. **Every LH pattern, alone or under a melody or RH improvisation, is Solo piano, never Comping.** Solo = an LH harmonic pattern (jazz: root → bass line → shells / rootless / stride…; classical: block → broken → Alberti → waltz → …) + an RH melody **or** RH improvisation. The LH voicing vocabulary in Solo comes from progress in Comping and Harmony; Time feeds the LH rhythm. **LH-alone pattern drills are Solo's LH preparation.**
3. **Improv** = the RH; the LH rests or doubles.
4. **Solo is a separate area:** V sub-areas with a level per track. Its own signal is **two-role independence** (§5.2). Every other signal credits its own area: the melody → Repertoire / Touch; the chord choice → Harmony; the RH improvisation → Improv.

**v0.1 is withdrawn where it conflicts:** its Q1 (move `lefthand` to the Comping area), its §1.1 row "LH alone → Comping", and its §2.1 jazz row (LH role read from the Comping area).

## 1. What Solo is in the data

### 1.1 The classification rule (one rule for every step, piece and tune)

| What the take holds | Area · sub-area |
|---|---|
| LH alone: a bass, a pattern, a one-hand voicing or comp rhythm; no RH | **Solo · `lefthand`** (the LH preparation) |
| An LH pattern **and** an RH melody or RH improvisation | **Solo · `melodychords`** |
| An LH bass + RH voicings, or two-hand voicings; no melody | **Comping · `comping`** (jazz only) |
| An RH line; the LH rests, holds a drone or doubles the line | Improv (`lines` / `vocabulary`) |
| The melody alone | Repertoire (the head or the piece) |
| A voicing played in whole notes through a progression, with no comp rhythm and no form | Harmony (`build` / `connect`), unchanged [P] |

**The boundary rule [P].** The last row keeps Harmony's chord drills where they are: a voicing becomes Comping when it carries a comp rhythm on a form, with both hands. A drill step's point decides its row: a step built to train the **combination** of roles (title and grading name both hands) is Solo; an improvisation **stage** built to train an RH rule, with the LH as support, stays Improv and writes Solo evidence (§5.4; Q2).

A take that holds both roles may also credit other areas, each on its own signal (§5.4). It is still **one item** in **one** sub-area (`STEP_SUB`: one step, one sub-area).

### 1.2 The model on TR

- **Solo area = two sub-areas, both kind V** (as today in `SUB_SCOPE`):
  - **`lefthand`**, "Left-hand patterns", `first: 0`: a **classical column** (the classical LH ladder, §3.3) and a **jazz column** (§4.2). Items tagged `classical` count for Classical, `jazz` (and Latin, and the elective styles as weights) for Jazz, `shared` for both.
  - **`melodychords`**, `first: 2`: the two-role items, a column per track.
- **Comping = one sub-area, `comping`, O-jazz** (TR §2, unchanged). It never counts in Classical.
- **The chain (owner):** Harmony (+ Comping in Jazz) → the LH voicing vocabulary; Time → the LH rhythm; `lefthand` → the LH role; Improv / Repertoire → the RH role; both → Solo `melodychords`.

### 1.3 Steps in the wrong area today, by the definitions (39 moves; ids unchanged)

| # | Steps | Today | What the hands do | Moves to | Evidence |
|---|---|---|---|---|---|
| 1 | `accomp-6` | Solo · `lefthand` | bossa and montuno, `hands: 'RL'`, no melody | **Comping** | `generate.ts:7899` [V] |
| 2 | `k-reharm-7` | Solo · `lefthand` | walking bass + RH voicings, no melody (`RH_FREE`) | **Comping** | `generate.ts:7779` [V]; AUD §1.1 |
| 3 | `k-gig-4` | Solo · `melodychords` | RH four-note voicings over the LH root | **Comping** | `gigDrills.ts` JT(4) [V] |
| 4 | `k-gig-6`, `k-gig-8` | Solo · `melodychords` | LH 10ths + RH four notes, "no melody on top" | **Comping** | `gigDrills.ts` JT(6), JT(8) [V]; AUD §1.1 |
| 5 | `jazz-8` | Solo · `melodychords` | locked hands: the LH doubles the line | **Improv · `lines`** | `generate.ts:7859` [V]; definition 3 |
| 6 | `k-harm-1` | Solo · `melodychords` | the melody alone, `hands: 'R'` | **Repertoire · `pieces`** | AUD §1.1 |
| 7 | `accomp-16` | Solo · `lefthand` | stride + RH improvisation | Solo · **`melodychords`** | `generate.ts:7916` [V] |
| 8 | `voicings-11`, `voicings-14` | Comping | LH-only comp rhythms / rootless on standards, `rh: []` | Solo · **`lefthand`** | AUD §2 (`chartDrills.ts:410-430`) |
| 9 | `k-ctx-3` | Comping | LH-only rootless | Solo · **`lefthand`** | AUD §2 |
| 10 | `k-comp-1, 2, 6, 7, 8` | Comping | LH-only Charleston, lead-ins, two-bar patterns, free comping, waltz | Solo · **`lefthand`** | AUD §2 |
| 11 | `k-souljazz-1…7` | Comping | LH-only guide tones / drop 2 (1, 2, 4, 5), LH walking bass alone (3, 6), LH shuffle with the band (7) | Solo · **`lefthand`** | AUD §2 (`chartDrills.ts:740-757`) |
| 12 | `k-brazil-1`, `k-brazil-10` | Comping | bossa root–5th, samba surdo, `hands: 'L'` | Solo · **`lefthand`** | `latinStyles.ts` L(1), L(10) [V] |
| 13 | `k-montuno-19` | Comping | bolero bass on 1 and 3, `hands: 'L'` | Solo · **`lefthand`** | `latinStyles.ts` L(19) [V] |
| 14 | `voicings-17` | Comping | LH comps, RH improvises | Solo · **`melodychords`** | AUD §2 (`chartDrills.ts:821`) |
| 15 | `k-pop-6` | Comping | an RH tune over LH root–5th | Solo · **`melodychords`**, after its app-written tune is replaced by a PD one (G7) | AUD §2 (`keysPop.ts:185`) |
| 16 | `k-solo-11`, `k-solo-12` | Improv | "Comp and solo": shells / rootless + an RH line | Solo · **`melodychords`** | `soloDrills.ts:491-492` [V] |
| 17 | `k-bebop-7`, `k-bebop-11` | Improv | "Both hands: shells and a line"; rootless cells under a bebop line | Solo · **`melodychords`** | `generate.ts:7875`, `:7880` [V] |
| 18 | `k-tune-11…15` | Improv | embellish the head over the LH | Solo · **`melodychords`** | AUD §1.1 (check at build: SP2) |
| 19 | `k-tpair-3`, `k-tpair-7` | Improv | a line over an LH role | Solo · **`melodychords`** | AUD §1.1 (check at build: SP2) |

**Count:** into Comping 5 steps (rows 1–4); out of Solo to Improv / Repertoire 2 (rows 5–6); inside Solo 1 (row 7); into `lefthand` 18 (rows 8–13); into `melodychords` 13 (rows 14–19). Total **39**.

**Not moved, flagged:**
- **`accomp-10`** mixes four LH-alone patterns with one two-hand bossa variant (`generate.ts:7903-7909`). It stays in `lefthand`; its bossa variant is removed (the two-hand bossa lives in `accomp-6`, now Comping) [P].
- **RH-alone comp figures, 11 steps:** `k-montuno-1…5, 10, 12, 13, 14` (ponchando, the montuno figure, songo, cha-cha block chords and octaves, all `hands: 'R'`, `latinStyles.ts:882-904` [V]) and `k-harrisline-8, 9` (RH off-beat hits, AUD §2). They are neither Comping (two hands) nor Solo (an LH pattern) (Q1).
- **`k-montuno-6, 8, 15, 17`** (the LH doubles the montuno figure) and `k-montuno-7, 9, 11, 16, 18` (anticipated and band versions, both hands): two-hand harmonic figures with no melody; they stay Comping as (b).
- **Improvisation stages** (60 of 63 hold an LH role, AUD §1.1): they stay Improv items; the take writes Solo evidence (§5.4; Q2).

## 2. The opening rule and the pass

### 2.1 What "acquired at t" reads (per track) [P]

| Track | LH role at t acquired when | RH role at t acquired when | Voicing precondition (the LH pattern's chords open) |
|---|---|---|---|
| Classical | Solo · `lefthand`, classical column, level ≥ t | Repertoire · `pieces` (classical) level ≥ t | each chord type and inversion the pattern uses is open in Harmony · `build` (classical) or named by an open HZ rule (the "Harmony needs" column of §3.3) |
| Jazz | Solo · `lefthand`, jazz column, level ≥ t | Improv area level ≥ t **or** Repertoire · `pieces` (standards) level ≥ t | each voicing type the pattern uses (shell, rootless, 10th, drop 2…) is open in Harmony · `build` (jazz) **or** in Comping |

Below a sub-area's first gating level, "acquired" reads the sub-area's own level from its credit (TR §3; `aheadOf`). **Solo t opens** when all three columns hold.

### 2.2 What "opens" does

- **Offers:** the offer gate clamps the Solo `melodychords` ceiling for a track at min(LH role, RH role) + 1, and offers a `lefthand` item only when its voicing precondition holds. Written in `offerAreaOf` (AUD §3.4.6), not as a new mechanism.
- **Access stays open** (TR §1, owner: no locks).
- **Evidence before opening is kept.** A clean Solo take at t recorded before Solo t opens counts the moment it opens (memory `never-lose-progress`).
- **No cycle.** Comping feeds `lefthand` only through the voicing precondition, and only in Jazz, where Harmony · `build` is the other way in; nothing in Comping waits for Solo. Improv is always a way out for the RH role, so the AUD §3.4.5 circle cannot close.

### 2.3 The pass (frozen rules, unchanged)

- **Item evidence (EV §0):** clean at the item's level and target tempo in 2 separate sessions (≥ 2 h apart, `COLD_GAP_H`).
- **"Clean" for a `melodychords` take = the material's own clean** (its `VERDICT_PROFILES` profile) **and the independence check** (§5.2), a new verdict profile `solo` in the same engine; thresholds set in shadow (Q6). A `lefthand` take uses the drill profile, as today.
- **Sub-area pass:** all items, or mean ≥ 90 with no item < 80 (`passByAverage`, owner 2026-12-15).
- **First gating levels unchanged:** `lefthand` L0, `melodychords` L2, both tracks. A track with no item in a cell yet is not held by it (TR Q15 empty-cell rule): the classical `lefthand` column holds one step today (`accomp-1`).

## 3. The classical ladder

### 3.1 Sources (opened 2026-12-15 unless marked)

- **Lancaster & Renfrow, Alfred group-piano text, table of contents** [V]: https://content.alfred.com/catpages/00-30368.pdf. Unit 11 "Tonic and Dominant", "The V7 Chord", "Block Chords and Broken Chords" (p. 153); Unit 12 "Tonic and Subdominant", "Alberti Bass and Waltz Bass Accompaniment" (p. 162); Unit 13 primary chords; Units 19–21 ii, vi, iii; Unit 23 seventh chords. (The series title is [P].)
- **RCM Piano Syllabus 2022, technical requirements** [V], third-party chart: https://colorinmypiano.com/wp-content/files/RCM_2022_Technical_Requirements_Charts_Prep-10.pdf. Prep A: triads broken and blocked; L1–4 tonic triads broken and blocked, root position then inversions; L5 inversions HT 2 octaves, "end with I-V-I"; L7 four-note chords broken; L8 "end with I-IV-V6/4-5/3-I"; L10 broken alternate-note pattern.
- **Hutchinson, *Music Theory for the 21st-Century Classroom*, §14.3 "Arpeggiated Accompaniments"** [V]: https://musictheory.pugetsound.edu/mt21c/ArpeggiatedAccompaniments.html. §14.3.1 broken chords over a bass; §14.3.2 Alberti bass "low–high–middle–high".
- **MyMusicTheory, "Keyboard Accompaniment Styles"** (ABRSM Grade 7 harmony) [V]: https://mymusictheory.com/harmony/keyboard-accompaniment-styles/. Bass line; LH chords (a waltz); broken-chord patterns / Alberti; arpeggio 6/4; thirds and sixths; ostinato.
- **LCME Piano 2026, Keyboard Harmony Test** [V-repo HZ §3.1]: I–V (G1) → I–IV–V (G3) → **an unseen melody with LH chords (G4–5)** → minor, inversions (G6–7) → modulation (G8).
- **Wikipedia, "Barcarolle"** [V]: https://en.wikipedia.org/wiki/Barcarolle. "Almost invariably in 6/8 metre at a moderate tempo"; names Mendelssohn's three Venetian Gondola Songs (Opp. 19, 30, 62).
- **Wikipedia, "Ground bass"** [V]: https://en.wikipedia.org/wiki/Ground_bass. A repeating bass line under variations; links Pachelbel's Canon.
- **Wikipedia, "Habanera (music)"** [V]: https://en.wikipedia.org/wiki/Habanera_(music). The tango bass took the habanera rhythm (dotted quarter + three eighths); Joplin's *Solace* (1909) "is considered a habanera".
- **The app's own library** [V, read 2026-12-15]: piece levels and technique tags in `src/content/library/*.ts` (the "Library pieces" column). A piece listed for a pattern is placed by its title and tags; the pattern itself is checked against the score at build (G3) [P].
- **Not found:** no source opened places murky bass, drum bass, the polka bass, the tremolo accompaniment or the "LH melody under RH chords" texture at a grade. Their levels are [P].

Level mapping as HZ §3.2: Grade N ≈ Level N [P]; RCM levels by content.

### 3.2 The ladder L0–L8 (roles)

| L | LH role (`lefthand`, classical column; §3.3 in full) | RH role (Repertoire, classical) | Solo item at L (`melodychords`, classical) | Sources |
|---|---|---|---|---|
| 0 | held notes, held 5th / drone, in five-finger position | a five-finger melody | a folk tune over held LH notes (§3.4) | Alfred Units 3–6 [V order]; RCM Prep A [V] |
| 1 | block I and V(7); open-5th bass; a stepwise quarter-note bass (minuet texture) | a melody in position, one hand moving | folk tune over block I–V7; minuet two-part texture | Alfred Unit 11 [V]; LCME G1 [V-repo]; library minuets L1 [V] |
| 2 | broken chords; Alberti on I–V; drum bass | a phrased melody with dynamics | folk / oldie over broken chords or Alberti (gate) | Alfred Units 11–12 [V]; Hutchinson §14.3 [V]; *La Candeur* L2 [V] |
| 3 | waltz bass; Alberti on I–IV–V and minor; march / oom-pah; ground bass | a wider-range legato melody | folk / oldie over waltz, march or Alberti; harmonize with I–IV–V (HZ `rb-I-IV-V`) | Alfred Unit 12 [V]; Clementi 36/1, Kuhlau 20/1 iii L3 [V] |
| 4 | patterns in inversions; Alberti in triplets; polka; Baroque running-8ths bass; LH melody under RH chords; chorale block | ornaments, articulation contrast | an unseen melody with LH chords (LCME G4–5); melody over any L≤4 pattern | LCME G4–5 [V-repo]; Beethoven Anh. 5/2, Kuhlau 20/1 i L4 [V] |
| 5 | arpeggiated over an octave (6/4 arpeggio) with pedal; broken octaves; habanera; drum bass with a moving inner voice | cantabile over a moving bass | melody over arpeggiated LH with pedal | Hutchinson §14.3.1 [V]; MyMusicTheory [V]; Mozart K. 545 i–ii L5, Chopin Op. 28/4 L5 [V] |
| 6 | barcarolle 6/8; nocturne LH; wide waltz at tempo; passacaglia variations | rubato, ornamented | a whole short piece of this texture | Mendelssohn Op. 19/6, 30/6 L6, Chopin Op. 69/2 L6 [V] |
| 7 | wide arpeggios (10th+); tremolo; ostinato pedal; melody and accompaniment in one hand (`melacc`) | a melody in an inner voice or the LH | three layers across two hands | Mendelssohn Op. 19/1, Chopin Op. 28/15, Liszt *Consolation* 4 L7 [V] |
| 8 | the full Romantic texture; murky bass at tempo | a singing line voiced inside chords | a whole three-layer piece at tempo | Beethoven Op. 13 i, Schubert D. 899/3, Liszt *Consolation* 3 L8 [V] |

### 3.3 The classical LH pattern ladder (owner 2026-12-15: much richer)

**Axes for every pattern** (within a level, in this order): **T** tempo (the tempo arc D(b), SPEC-TEMPO-ARC), **S** span (5th → octave → 10th → 2 octaves), **K** key (the level's key set K(L), major before minor), **H** harmonic rhythm (one chord in 2 bars → 1 a bar → 2 a bar), **Pd** pedal (none → one change a bar → per harmony → syncopated legato pedal; Touch · `pedal` gates from L4). A pattern enters at its level on the easiest value of each axis; its harder values are the within-level ladder and the rungs above (`PIANO_SUB_RUNGS`).

**Harmony needs** = the HZ rules (v0.3 ids) or Harmony · `build` content that must be open before the pattern is offered (§2.1). **Library pieces** = PD pieces in the repo library whose LH uses the pattern, with the library's own level.

| # | Pattern | L | Axes at entry → top | Pedal | Harmony needs | Melody over it (Solo) | Library pieces (level) | Source |
|---|---|---|---|---|---|---|---|---|
| 1 | single held notes (tonic, dominant) | 0 | 5th span, 1 chord / 2 bars | none | `rb-root` | five-finger folk tunes (§3.4) | Behr *In May* (0) | Alfred Units 3–6 [V]; level [P] |
| 2 | held 5th / drone (bagpipe bass) | 0 | held → re-struck each bar | none | intervals (build L0) | *Au clair de la lune*, *Frère Jacques* | *Musette* in D Anh. 126 (1) | RCM Prep A [V]; level [P] |
| 3 | open-5th bass on 1 and 3 ("horn" 5ths) | 1 | per bar → per half bar | none | `rb-fifth` | *Twinkle*, *Mary* | — | [P] |
| 4 | **block chords** I, V(7), close position | 1 | 1 chord / 2 bars → 1 a bar | none | `rb-third`, `rb-fifth`; V7 in its five-finger shape (build) | *Mary*, *Hot Cross Buns*, *Yonatan* | Tchaikovsky *Old French Song* Op. 39/16 (3) | Alfred Unit 11 [V]; RCM L1 [V]; LCME G1 [V-repo] |
| 5 | stepwise quarter-note bass (two-part minuet texture, continuo-like) | 1 | quarters → with leaps of a 5th / octave | none | `rb-I-V` (implied) | — (the piece is the material) | Minuets Anh. 114, 116, 113 (1); Handel *Menuet* (1) | library levels [V]; level [P] |
| 6 | **broken chords** 1-3-5, 1-5-8 | 2 | quarters → 8ths; within an octave | none | `rb-I-V` | *London Bridge*, *Row, Row* | *La Candeur* Op. 100/1 (2); Little Prelude BWV 924, 939 (2) | Alfred Unit 11 [V]; Hutchinson §14.3.1 [V] |
| 7 | **Alberti 1-5-3-5** on I–V | 2 | 8ths, I–V | none | `rb-I-V`; triads | *Yankee Doodle*, *Alouette* | Clementi Op. 36/1 i (3) | Alfred Unit 12 [V]; Hutchinson §14.3.2 [V] |
| 8 | drum bass (repeated chords in 8ths) | 2 | repeated triad → repeated dyad with moving bass | none | `rb-I-V` | *Saints*, *Clementine* | — | [P] |
| 9 | **waltz bass** (bass–chord–chord), 3/4 | 3 | bass within an octave of the chord | none → one change a bar | `rb-I-IV-V` | *Daisy Bell*, *Silent Night*, *Clementine* | — (Chopin Op. 69/2 at L6) | Alfred Unit 12 [V]; MyMusicTheory [V] |
| 10 | Alberti on I–IV–V and in minor | 3 | major → minor; 1 chord a bar | none | `rb-I-IV-V`, `rb-cadence` | *Oh! Susanna*, *Korobeiniki* (minor) | Kuhlau Op. 20/1 iii (3) | Alfred Unit 12 [V]; level [P] |
| 11 | Alberti variant 1-3-5-3 | 3 | as 10 | none | `rb-I-IV-V` | *Simple Gifts* | — | [P] |
| 12 | **march / oom-pah** (2/4, bass–chord, octave bass) | 3 | single bass → octave bass | none | `rb-I-IV-V` | *Yankee Doodle*, *When Johnny Comes Marching Home* | March in E♭ Anh. 127 (2); Tchaikovsky *Wooden Soldiers* Op. 39/5 (2) | library levels [V]; v0.1 had L4, moved down by the library [P] |
| 13 | ground bass (a short repeating bass line) | 3 | 2-bar → 4-bar ground | none | `rb-I-IV-V`; first inversion named later | songbook *Canon in D* (its ground) | — | Wikipedia "Ground bass" [V]; songbook `canon-d` level 3 [V]; level [P] |
| 14 | patterns in **inversions** (block, broken, Alberti with I6, V6/5) | 4 | root position → smoothest bass | none | **`rb-inv6`** (L4, S in HZ v0.3) | *Amazing Grace*, *Auld Lang Syne* | Beethoven Sonatina in F Anh. 5/2 i (4) | RCM L1–4 inversions [V]; HZ `rb-inv6` [V-repo] |
| 15 | Alberti in triplets (12/8 or 3/4 triplet 8ths) | 4 | triplets at the slow floor | none | `rb-inv6` | *Greensleeves* | — | [P] |
| 16 | polka bass (fast 2/4 bass–chord) | 4 | march → polka tempo | none | `rb-I-IV-V` | *Cucaracha* | — | [P] |
| 17 | Baroque running-8ths bass | 4 | stepwise 8ths → with broken-chord leaps | none | `rb-diatonic` | — (the piece is the material) | Little Prelude in F (4); Bach bourrées (5–6) | library levels [V]; level [P] |
| 18 | chorale-style block LH (two or three voices) | 4 | block → with passing notes | none → per harmony | `rb-diatonic`, `rb-inv6` | hymn tunes: *Joy to the World*, *Good King Wenceslas* | Tchaikovsky *Morning Prayer* Op. 39/1 (2); Bach chorale settings BWV 510, 512 (1–2) | library levels [V]; level [P] |
| 19 | LH melody under RH chords | 4 | short LH phrase → a whole section | none | `rb-I-IV-V` | the same folk tune, hands swapped | Burgmüller *Ballade* Op. 100/15 (4) (check the score) | [P] |
| 20 | **arpeggiated** over an octave (the 6/4 arpeggio, prelude figure) | 5 | octave → 10th; 1 chord a bar | **one change a bar** | `rb-v7-inv` (L5, S in HZ v0.3), `rb-cad64` | *Beautiful Dreamer*, *Brahms Lullaby* | Mozart K. 545 ii (5); Chopin Op. 28/7 (5) | Hutchinson §14.3.1 [V]; MyMusicTheory [V]; RCM L5 [V] |
| 21 | broken octaves (LH octave alternation) | 5 | quarters → 8ths | none | — (the bass line) | *Musette*-type dance tunes | *Musette* Anh. 126 (1, slow form) | [P] |
| 22 | habanera / tango bass | 5 | habanera rhythm on I–V | none → per bar | `rb-v7-inv` | *La Paloma* (Yradier, Spanish, 1860s) [P] | — (Joplin *Solace*, a habanera, in the rag library at L5) | Wikipedia "Habanera (music)" [V]; level [P] |
| 23 | drum bass with a moving inner voice | 5 | one moving voice → chromatic voice leading | per harmony | `rb-v7-inv`, `rb-nct` | — | Chopin Prelude Op. 28/4 (5) | library [V]; level [P] |
| 24 | **barcarolle** 6/8 arpeggio | 6 | octave → 10th; per bar | per harmony | `rb-minor`, `rb-predom` | — (the piece is the material) | Mendelssohn *Venetian Gondola Songs* Op. 19/6, 30/6 (6) | Wikipedia "Barcarolle" [V]; library [V] |
| 25 | nocturne LH (wide broken chord, bass + 10th) | 6 | 10th → 2 octaves | per harmony, legato | `rb-predom`, `rb-v7-inv` | — | Liszt *Consolation* 1 (6); Schumann *Träumerei* (6) | library [V]; level [P] |
| 26 | waltz with wide leaps at tempo | 6 | octave leap → 2-octave leap | per bar | `rb-minor` | — | Chopin Waltz Op. 69/2 (6); Mazurka Op. 33/1 (6) | library [V] |
| 27 | passacaglia: variations over a ground | 6 | the ground in the LH, variations above | none → per harmony | `rb-minor` | — | — | Wikipedia "Ground bass" [V]; level [P] |
| 28 | wide arpeggios (10th and beyond), Chopin type | 7 | 10th → 2 octaves at tempo | per harmony, syncopated | `rb-secdom-all`, `rb-dim7` | — | Liszt *Consolation* 4 (7); Debussy *Arabesque* 1 (7) | library [V]; level [P] |
| 29 | tremolo accompaniment (broken chord or octave tremolo) | 7 | 8ths → 16ths | half-pedal [P] | `rb-dim7` | — | — | [P] |
| 30 | ostinato pedal (a repeated note under moving harmony) | 7 | one pitch → an inner-voice ostinato | per harmony | `rb-pedal` | — | Chopin *Raindrop* Op. 28/15 (7) | HZ `rb-pedal` L7 [V-repo]; library [V] |
| 31 | melody and accompaniment shared or in one hand (`melacc`) | 7 | accompaniment shared → melody in the LH thumb | per harmony | `rb-per-note` | — | Mendelssohn *Song without Words* Op. 19/1 (7) | `pieceDifficulty.ts:55` [V-repo]; level [P] |
| 32 | murky bass (broken-octave tremolo) at tempo | 8 | 8ths → 16ths at tempo | none | — | — | Beethoven *Pathétique* i (8) | [P] (no source opened) |
| 33 | the full Romantic texture: bass, middle accompaniment, melody | 8 | as written | as written | `rb-aug6`, the whole L7 set | — | Schubert Impromptu D. 899/3 (8); Liszt *Consolation* 3 (8) | ABRSM G8 lists [V-repo catalogue] |

**Reading the order.** Alfred puts block and broken chords one unit before Alberti and waltz bass [V]; RCM runs blocked and broken triads from Prep A to L4 and inversions with I–V–I at L5 [V]. The library moves march down: two march pieces sit at L2 [V], so the march / oom-pah bass enters at L3. **Pedal-dependent patterns start at L5**, the level after Touch · `pedal` first gates (L4, `subAreas.ts:75`): pattern 20 is the first that asks for a pedal change, and every pattern from 24 on needs one per harmony. The patterns with no source (3, 8, 11, 15, 16, 19, 21, 29, 32) are offered but marked as proposals (Q3).

**Harmony checks against HZ v0.3.** No pattern at L asks for an HZ rule above L. Patterns 14, 15, 18 at L4 need `rb-inv6` (L4); 20, 22, 23 at L5 need `rb-v7-inv` (L5). These two rules are shared in HZ v0.3 (§0.2 there), so the same LH pattern can serve a jazz learner's Solo item too.

### 3.4 Classical L0–L3 Solo material: folk tunes and pre-1930 PD popular songs (owner 2026-12-15)

- **What it is:** classical-track Solo material. Not the optional "Songs & grooves (pop & rock)" choice; no rock grooves. The LH is a classical pattern from §3.3 at the same level (held, block, broken, Alberti, waltz, march).
- **How it is made (no newly composed music):** (a) an existing PD arrangement, or (b) the PD melody (`SONGBOOK` / `HEADS` data) with an LH **generated by the engine's pattern data** from the song's own `chords` field: the pattern's figure (§3.3), placed on the given chord, nothing invented. The harmonization is the song's, not the app's.
- **Law (US):** the melody must be PD in the US. Folk tunes: traditional. Popular songs: **published in the US before 1930** only (owner rule; memory `us-copyright-law`). A later arrangement, recording or lyric revision is not used; the melody is read from a first edition or a PD source [P: each year below is checked against a first-edition scan at import].
- **Level mapping [P]:** songbook level 1 → L0–L1, 2 → L2, 3 → L3 (the melody's own range and rhythm; the LH pattern sets the Solo level).

**From the repo (31, melody data present) [V: `songbook.ts`, `heads.ts`, read 2026-12-15]:**

| Songbook level → L | Songs (id) |
|---|---|
| 1 → L0–L1 (7) | `twinkle`, `mary` (Lowell Mason, 1830s), `yonatan`, `jacques`, `london`, `hot-cross-buns`, `au-clair` |
| 2 → L2 (8) | `old-macdonald`, `yankee`, `row`, `alouette`, `saints`, `michael-row`, `clementine` (1884), `good-king` (1582) |
| 3 → L3 (14) | `happy-birthday` (Hill, 1893), `jingle` (Pierpont, 1857), `auld`, `amazing` (1835), `swing-low`, `silent-night` (1818), `deck-halls`, `we-wish`, `tannenbaum` (1824), `korobeiniki` (1861), `hevenu`, `cucaracha`, `simple-gifts` (1848), `oh-susanna` (Foster, 1848) |
| heads, L3 (2) | `hard-times` (Foster, published 1854), `music-in-the-air` (Root, published 1857) |

Left out: the 7 songbook entries credited "Original, written for The 7th Sense (2026)" (app-written; CLAUDE.md: no Claude-composed music), and the classical themes (`ode`, `minuet-g`, `canon-d`…), which are Repertoire material, not folk.

**To add (16, US-published popular songs, year [P] until checked at import):** *Camptown Races* (Foster, 1850), *Old Folks at Home* (Foster, 1851), *Jeanie with the Light Brown Hair* (Foster, 1854), *Beautiful Dreamer* (Foster, 1864), *Aura Lee* (Poulton, 1861), *When Johnny Comes Marching Home* (1863), *Home on the Range* (1873), *After the Ball* (Harris, 1892), *Daisy Bell* (Dacre, 1892), *The Sidewalks of New York* (1894), *In the Good Old Summertime* (1902), *Meet Me in St. Louis, Louis* (1904), *Take Me Out to the Ball Game* (1908), *Shine On, Harvest Moon* (1908), *By the Light of the Silvery Moon* (1909), *Let Me Call You Sweetheart* (1910).

**Existing PD arrangements in the library at L0–L3 with a melody over an LH pattern** [V: library levels]: Behr *In May* (0), *Musette* Anh. 126 (1), the Anna Magdalena minuets (1–2), March Anh. 127 (2), Tchaikovsky *Morning Prayer* (2) and *Wooden Soldiers* (2), Burgmüller *La Candeur* (2), Tchaikovsky *Old French Song* (3), Clementi Op. 36/1 (3), Kuhlau Op. 20/1 iii (3). They credit Solo once the texture field (G3) marks them.

**Total: 47 tune candidates** (31 in the repo + 16 to add) and 11 library pieces.

## 4. The jazz ladder

### 4.1 Sources (opened 2026-12-15 unless marked)

- **ABRSM Jazz Piano syllabus, Grades 1–5** (2013 update) [V]: https://www.abrsm.org/sites/default/files/2023-12/jazz-piano-syllabus-grades-1-5.pdf. Tunes "unaccompanied" from G1 (head + an improvised section). Quick study: G1 one hand; G3 one hand; **G4 "with both hands for pianists, the left hand playing a very simple bass line"**; **G5 the RH may include two-note chords**.
- **ABRSM Jazz Piano Performance Grades from 2026** [V-repo HZ §4.1]: G6–8 "accompaniment realised from the chord sequence".
- **Levine, *The Jazz Piano Book*, Sher 1989, contents** [V]: https://www.jazzbooks.com/mm5/samples/D-JP.pdf. Ch. 3 three-note voicings; ch. 7 left-hand voicings; ch. 17 stride and Bud Powell voicings; ch. 19 block chords; ch. 21 'comping.
- **Open Studio, "Solo Piano Basics: Medium Tempo"** [V]: https://www.openstudiojazz.com/courses/solo-piano-basics-medium-tempo/. Two-note shells → three-note shells → LH shuttle → LH bass – RH chords.
- **Siskind, *Playing Solo Jazz Piano*, 2nd ed. 2024** [V-repo `docs/research/SISKIND-SOLO-PIANO.md`]: stride ch. 1–4, bass lines ch. 7, shared hands 9–16.

**Open (Q5):** Levine teaches stride (ch. 17) after rootless LH voicings (ch. 7); Siskind opens with stride.

### 4.2 The ladder L0–L8

LH role = **Solo's LH ladder, the jazz column of `lefthand`** (its own steps plus the 18 LH-alone steps moved in by §1.3). Its voicing types must be open in Harmony · `build` (jazz) or in Comping (§2.1). RH role = Improv or Repertoire (standards).

| L | LH role (Solo · `lefthand`, jazz column) | Voicings needed (Harmony / Comping) | RH role (Improv / Repertoire) | Solo item at L (`melodychords`, jazz) | Sources |
|---|---|---|---|---|---|
| 0 | the root once a chord (`k-lh-1`) | roots (build L0) | a PD folk head; 2-bar one-hand answer | head over held roots (G4) | ABRSM Jazz G1 [V]; level [P] |
| 1 | root–5th, root–octave, the 3rd alone (`k-lh-2/3`) | triads (build L1) | head with swing 8ths | head over root–5th (G4) | ABRSM Jazz G1 [V]; level [P] |
| 2 | two-note shells 3–7 (`k-lh-4`, `accomp-2`); bossa root–5th (`k-brazil-1`); bolero bass (`k-montuno-19`) | shells (build) | a blues head; 4-bar answer | head + bass notes (`k-tex-1`, gate) | Open Studio lesson 2 [V]; ABRSM Jazz G3 [V] |
| 3 | three-note bass shells (`k-lh-5/6`); LH Charleston and lead-ins (`k-comp-1/2`); LH guide tones (`k-souljazz-1/2`) | shells + colour | a 12-bar line by rule | head over two-note shells (`k-tex-2`) | Open Studio lesson 5 [V]; Levine ch. 3 [V] |
| 4 | LH shuttle (`k-lh-7/8/9`); a very simple walking line; LH comp patterns (`k-comp-6`, `voicings-14`) | rootless A/B open in build or Comping | 4-bar improvised continuation over the LH bass | head over bass shells (`k-tex-3/4`); `k-bebop-7`; quick study LH bass + RH line | **ABRSM Jazz G4 [V]**; Open Studio lesson 8 [V] |
| 5 | rootless LH (`k-comp-7`, `k-ctx-3`); samba surdo (`k-brazil-10`); LH walking alone (`k-souljazz-3`) | rootless | RH line with two-note chords | `k-tex-5`, `k-harm-13`, `k-solo-11`; `k-pop-6` (after G7) | **ABRSM Jazz G5 [V]**; Levine ch. 7 [V] |
| 6 | stride single and octave; ballad 10ths (`k-lh-10`, `accomp-4`, `k-gig-2`) | 10ths | a whole chorus over a standard | `k-tex-6`, `k-harm-2`, `k-solo-12`, `k-bebop-11` | Levine ch. 17 [V]; level [P] |
| 7 | stride tenths; walking-bass LH in quarters (`accomp-11`, `k-nola-4`) | drop 2 open (build / Comping) | a chorus with the level's devices | `k-tex-7/8/9`, `k-harm-3/4/9`, `voicings-17`, `k-tune-11…15` | Levine ch. 19 [V]; Siskind ch. 7–8 [V-repo] |
| 8 | walking 10ths, broken tenths, stride on standards in all keys | the full set | improvised chorus over the whole form | `accomp-16`, `accomp-18`, `k-tex-20`, `k-tex-15` | Siskind ballads [V-repo]; Levine ch. 17 [V] |

The step tiers in this table are `contentTier` values as read in v0.1 (AUD §1.2); moved Comping steps keep their tiers [V-repo AUD §2].

### 4.3 Within-level difficulty axes (jazz)

| Axis | Ladder | Source |
|---|---|---|
| **H** harmonic rhythm | 1 chord in 2 bars → 1 a bar → 2 a bar | PD-D §D4 [V-repo] |
| **U** LH layer | root → shell → shell + colour → rootless → stride / walking | §4.2 sources |
| **X** cross-hand rhythm | LH on 1 and 3 under a held melody → LH on the beat under RH anticipations → Charleston LH under an 8th-note line → LH walking against RH syncopation | ABRSM Jazz G4–5 [V]; `stageLadder.ts:40` [V-repo AUD] |
| **M** RH role | written head → embellished head → fills → improvised chorus by rule | PD-D §D3.3 [V-repo] |
| **F** form | 8 bars → 12-bar blues → 16 → 32 AABA → whole form with key changes | PD-D §D4 [V-repo] |
| **T** tempo | tempo arc D(b); ballads by the slow floor | SPEC-TEMPO-ARC [V-repo] |
| **S** source | learned PD head → PD lead sheet at sight → the learner's own upload | PD-D §D3.3 [V-repo] |

Chords-only (copyrighted) tunes give Solo **only an improvised RH over the LH**; a solo head needs a PD melody.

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

The melody's notes and shaping (Repertoire, Touch); the chord choice (Harmony · reharm / connect); the RH rule or vocabulary (Improv); the LH pattern's own notes (Solo · `lefthand`). These come in only as the **material clean** precondition (§2.3): a take that is not clean as material credits nothing.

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

### 6.1 Solo · `melodychords` by content tier, after §1.3

| Tier | Jazz drill steps | Classical drill steps | Cross-credit sources (§5.4) |
|---|---|---|---|
| 0–1 | — | — | classical library L0–L1 (no texture tag yet); `control-28` (T1) |
| 2 | `k-tex-1` | — | `control-29`; *La Candeur*, Little Preludes BWV 924 / 939 (L2); HZ `rb-I-V` |
| 3 | `k-tex-2` | — | Clementi 36/1, Kuhlau 20/1 iii (L3); HZ `rb-I-IV-V` |
| 4 | `k-tex-3/4`, `k-bebop-7` | — | `control-7` (melody over Alberti); Beethoven Anh. 5/2, Kuhlau 20/1 i (L4); Joplin *School of Ragtime* (L4) |
| 5 | `k-tex-5`, `k-harm-13`, `k-solo-11`, `k-pop-6` (after G7) | — | Mozart K. 545 i–ii (L5); rags (L5) |
| 6 | `k-tex-6`, `k-harm-2`, `k-solo-12`, `k-bebop-11` | — | Beethoven 49/2 i, Mendelssohn Op. 19/6, 30/6 (L6); rags (L6) |
| 7 | `k-tex-7/8/9`, `k-harm-3/4/9`, `voicings-17`, `k-tune-11…15`, `k-tpair-3/7` (tiers read at build) | — | Mendelssohn Op. 19/1, Liszt *Consolation* 4 (L7); rags (L7) |
| 8 | `accomp-16`, `accomp-18`, `k-harm-5…8, 10…12`, `k-tex-10, 12…17, 19, 20`, `k-tune-6`, `k-tpair-10` | — | *Maple Leaf Rag*, Schubert D. 899/3 (L8) |

`jazz-8`, `k-harm-1`, `k-gig-4/6/8` leave (§1.3). Other cross-credit material: 60 of 63 improvisation stages, the 7 served PD heads, the songbook PD songs (§3.4).

### 6.2 Solo · `lefthand` by tier, after §1.3

| Tier | Jazz column | Classical column |
|---|---|---|
| 0 | `k-lh-1` | — |
| 1 | `k-lh-2/3` | `accomp-1` (Alberti) |
| 2 | `k-lh-4/5/6`, `accomp-2`, `k-nola-3`, `k-brazil-1`, `k-montuno-19` | — |
| 3 | `k-lh-7/8`, `accomp-5`, `k-nola-5`, `voicings-11`, `k-comp-1/2` | — |
| 4 | `k-lh-9`, `accomp-3/7`, `k-nola-1/2/6/7`, `voicings-14`, `k-comp-6` | — |
| 5 | `accomp-8`, `k-nola-8`, `k-cadlib-7`, `k-comp-7`, `k-brazil-10` | — |
| 6 | `k-lh-10`, `accomp-4/9/10`, `k-nola-9`, `k-gig-2` | — |
| 7 | `accomp-11`, `k-nola-4`, `k-ctx-3` | — |
| 8 | `accomp-12…15, 17`, `k-lh-17`, `k-cadlib-11/13/19`, `k-comp-8` | — |

`k-souljazz-1…7` (soul, elective weight) sit at T2–T6 (AUD §2); their exact tiers are read at build. `accomp-6` and `k-reharm-7` leave for Comping. The tiers of the moved Comping steps are AUD §2's [V-repo]; a step's tier is never changed by its move.

### 6.3 Gaps

| Gap | Fill [P] |
|---|---|
| **G1** the classical LH column: 32 of the 33 §3.3 patterns have no step | new steps in the `accomp` family, generated from a chord list (the song's or a progression's) and the pattern's figure; tagged `classical`; append-only ids (`accomp-19…`; PD-D §D2.8 already planned `accomp-19` waltz bass) |
| **G2** classical `melodychords` steps at every level | §3.4 material: a PD melody over the §3.3 pattern of its level; never app-composed |
| **G3** a texture field in the library | `texture: { lh: <pattern #>, melody: 'rh' \| 'lh' \| 'shared' }` per piece, hand-checked against the score, so a piece run can emit Solo evidence; until then no piece credits Solo |
| **G4** jazz `melodychords` at L0–L1 | head over held roots and root–5th on the 7 served PD heads (new `k-tex` steps, append-only) |
| **G5** the 16 popular songs of §3.4 | melody + chords into `SONGBOOK` from a first-edition PD scan, year checked; `credit` names the edition |
| **G6** the Solo grader (§5.2 I1–I4) | the per-hand split and windows in `analyze.ts`; shadow first |
| **G7** `k-pop-6` melody | replace the app-written tune with a songbook PD melody before it counts |

## 7. Migration (ids never change)

1. **`lefthand`** stays in Solo: `area: 'solo'`, kind V, `first: 0`, `keyKind: 'key'`, unchanged. Name unchanged ("Left-hand patterns" / "דפוסי יד שמאל"). `areaMap.ts`: `accomp`, `k-lh`, `k-nola`, `k-tex` stay `solo`.
2. **`melodychords`** stays in Solo, kind V, `first: 2`. Display name "Melody with chords" → "Melody or line over the left hand" / "מנגינה או אלתור מעל יד שמאל" [P] (text fit checked in the screenshot round).
3. **`STEP_SUB` rows** (the 39 moves of §1.3):
   - `accomp`: `lefthand` loses 6 and 16; `comping: [6]`; `melodychords: [16, 18]`.
   - `k-reharm`: `lefthand: [7]` → `comping: [5, 7, 21]`.
   - `k-gig`: `melodychords: [4, 6, 8]` → `comping: [4, 6, 8]`.
   - `jazz`: `melodychords: [8]` → `lines: [1, 6, 7, 8]`. `k-harm`: 1 → `pieces`.
   - `voicings`: `comping: [11, 14, 17]` → `lefthand: [11, 14]`, `melodychords: [17]`.
   - `k-ctx-3`, `k-comp-1/2/6/7/8`, `k-souljazz-1…7`, `k-brazil-1/10`, `k-montuno-19` → `lefthand`.
   - `k-pop-6` → `melodychords` (after G7); `k-solo-11/12`, `k-bebop-7/11`, `k-tune-11…15`, `k-tpair-3/7` → `melodychords`.
4. **`accomp-10`:** its bossa variant is removed (the step id stays).
5. **Tags:** unchanged except new classical steps (`classical`). Pop Solo items get an `optional: 'pop'` field (not a track tag): they credit Solo in either track and are never required (TR §1) [P].
6. **Gates:** `gatingSubs` unchanged. Comping still never counts in Classical. The opening rule (§2.2) is an offer-gate clamp only.
7. **DA:** the moved steps carry their minutes to their new sub-area's share (one weighting system, TR T3).
8. **The owner's accounts** (no other users): earned records keep their ids; levels are recomputed. Before switching, run the sim on the owner's account and show the level changes per area (Comping and Improv both lose steps).
9. **Amendments this needs** (not made here): SPEC-TRACKS §2 (the Solo row: `lefthand` V + `melodychords` V; the Classical cell lists the §3.3 patterns); SPEC-EVIDENCE-RULE §1 (the `solo` profile and the `solo:` record); SPEC-STANDARDS-LIBRARY §12 (head + comping credits Solo by §5.4); PD-D §D2–D3 (superseded here for `lefthand` and `melodychords`). `tests/subAreas.test.ts` pins the moved steps.

## 8. Tests (for the build)

- **SP1** ids: the set of `STEP_SUB` keys is unchanged; only the 39 listed moves change a value.
- **SP2** classification: every `lefthand` step has no RH part; every `melodychords` step has an RH melody or line **and** an LH part; every `comping` step has both hands and no melody, except the Q1 RH-alone list; no `lines` / `vocabulary` step has an LH harmonic part other than rest or doubling, except the stages (Q2).
- **SP3** opening: a `melodychords` item at t is offered by default only when both roles are acquired at t; a `lefthand` item only when its chords are open (§2.1); every item stays playable; a clean take before opening counts once it opens.
- **SP4** no double count: a harmonize take never moves Solo by its chord choice, and never moves Harmony by I1–I4.
- **SP5** a classical-only learner reaches Solo L2 with no jazz item and no Comping item (sim).
- **SP6** a piece without the texture field emits no Solo record.
- **SP7** no §3.3 pattern at L names an HZ rule above L (a data test over the pattern table).
- **SP8** every §3.4 song has a PD credit with a year before 1930, and no `Original, written for` credit.
- **SP9** goldens of every other sub-area unchanged.

## 9. Owner questions (each with a default)

1. **RH-alone comp figures (11 steps: 9 montuno / cha-cha figures, 2 Harris off-beat hits).** They are not Comping (one hand) and not Solo (no LH). *Default: they stay in `comping` as Comping's RH preparation, the mirror of the LH preparation in Solo.* The alternative rebuilds each as two hands (LH bass under the RH figure).
   - ליווי של יד ימין לבד (11 תרגילים): להשאיר בליווי כהכנה של יד ימין? ברירת מחדל: כן.
2. **Improvisation stages with an LH role (60 of 63).** *Default: they stay Improv items, graded on the RH rule; the LH is support, and the same take writes Solo evidence by the independence check.* Moving them to Solo would leave Improv almost empty. Drill steps built on the two roles together (13, §1.3) do move to Solo.
   - שלבי האלתור עם יד שמאל נשארים באלתור, והטייק נזקף גם לסולו? ברירת מחדל: כן.
3. **The classical LH ladder of §3.3** (33 patterns L0–L8; march down to L3 by the library; 9 patterns with no source marked as proposals). *Default: approve; build the sourced patterns first, the [P] ones after.*
   - סולם יד שמאל הקלאסי, 33 תבניות? ברירת מחדל: לאשר, קודם התבניות עם מקור.
4. **Classical L0–L3 Solo material (§3.4):** 31 PD tunes from the repo + 16 US popular songs published before 1930, each over the level's classical LH pattern generated from the song's own chords. *Default: yes; the 16 enter only after their first-edition year is checked.*
   - שירי עם ושירים ישנים (לפני 1930) מעל תבניות יד שמאל קלאסיות ברמות 0–3? ברירת מחדל: כן.
5. **Jazz LH order:** stride after rootless (Levine, Open Studio, today's tiers) or stride first (Siskind)? *Default: after rootless, as §4.2.*
   - סטרייד אחרי <bdi>rootless</bdi>? ברירת מחדל: כן.
6. **Measurement and opening:** the Solo-clean thresholds (I1–I4) run in shadow until the 2027-01-08 review; until then a `melodychords` item uses the material clean alone. Opening clamps default offers only; a clean take before opening counts when it opens. *Default: yes.*
   - ספי העצמאות בצל עד 8 בינואר, והפתיחה משפיעה רק על ההצעות? ברירת מחדל: כן.
