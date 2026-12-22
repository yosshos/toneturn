# SPEC-SOLO-PIANO v0.7 (2026-12-21): Solo piano as four sub-areas by the left hand's role (Bass, LH harmony, Harmonize a given melody, Chord melody), mixed patterns crediting both by component, LH alone as the first stage, one independence check; a level per track; the RH comp figures in two forms; Solo piano vs Repertoire by who chose the notes

Doc status: draft — v0.7 (2026-12-21, SPEC-LH-COMP-AXIS v0.3 B2): §10.2 item 3, a `partLog` entry may carry the comping `rung` of an improvisation stage take; `alsoPasses` then writes `also:<sub>:lhcomp-<rung>:<tier>` (one record id per rung across stages and keys, at the rung's tier); E4 restated: distinct steps' also-records are distinct sources, except LH-comping records of one sub-area, which are one source whatever the rung. v0.6 (owner decisions 2026-12-16, §10): four Solo sub-areas by the LH's role, Bass, LH harmony, Harmonize a given melody (moved whole from Harmony · reharm, ids kept; the learner plays the melody from L0, the app-played melody only a scaffold stage S0), Chord melody (from L5); `lefthand` / `melodychords` retired; mixed patterns (stride, waltz, oom-pah) keep one home in `STEP_SUB` and credit Bass and LH harmony by component through also-records; the 106 steps remapped by one rule (Bass 22, LH harmony 34, mixed 26, Chord melody 24; Harmonize 68); ladders per track re-derived with gaps V1–V8; build list; owner questions 9–12; v0.5 (owner decisions 2026-12-15): the jazz part of §1.4 rewritten for the three Roles of a jazz tune (Comp, Improvise, Solo piano; STANDARDS v1.4 §13): each Role take credits its own area + the tune card, the Solo Role credits Solo + the shared voicing / comp-rhythm vocabulary (+ Time for a bass line) and never the Comping level, Repertoire · standards reads the tune chip only; v0.4 for owner review: the owner decided the Solo / Repertoire line (who chose the notes: a written piece of any texture credits Repertoire only; a realisation by rules credits Solo; a jazz standard from a lead sheet credits both), which replaces the v0.3 §1.4 rules and answers Q7 and Q8; the texture field (G3) and the min(piece level, LH level + 2) rule are withdrawn. v0.3: the owner answered v0.2 §9 Q1–Q6 (all approved; Q1 chose to build each of the 11 RH-alone comp figures in two forms, a Comping form and a Solo form, §1.5); new §1.4 "Solo piano vs Repertoire" (one take, two records; which pieces emit Solo evidence; the Solo record's level; jazz lead sheet vs written arrangement); two new owner questions Q7 (counterpoint) and Q8 (jazz lead sheet vs arrangement); v0.2 rebuilt on the owner's final definitions (2026-12-15)

Docs only. This spec changes no app code. It builds on SPEC-TRACKS v0.4 (**TR**), SPEC-HARMONIZE v0.3 (**HZ**), SPEC-EVIDENCE-RULE v1.0 (**EV**) and the audit `docs/AUDIT-COMPING-SOLO-STYLE-2026-12-15.md` (**AUD**). It reuses the group-D depth spec `docs/piano-depth/D-comping-solo-improv.md` (**PD-D**, part of SPEC-PIANO-DEPTH v1) where that still fits the owner's definitions. Code read at `redesign-v2` cb6e62891: `src/engine/subAreas.ts` (`SUB_AREAS`, `STEP_SUB`, `SUB_SCOPE`), `src/engine/styles.ts` (`TRACK_OF_FAMILY`, `TRACK_OF_LEVEL`), `src/engine/drills/generate.ts` (the `accomp` family, `:7884-7918`), `src/engine/drills/latinStyles.ts` (`k-montuno`, `k-brazil`), `src/engine/drills/gigDrills.ts` (`k-gig`), `src/content/songbook.ts`, `src/content/heads.ts`, `src/content/library/{mutopia,pdmx,scanChecked}.ts` (piece levels and technique tags, read 2026-12-15).

**Tags.** **[V]** = a page or file opened on 2026-12-15, URL or exact citation given. **[V-repo]** = verified in an earlier session and recorded in the repo doc or file named. **[A]** = an owner decision. **[P]** = a proposal of this spec, or a claim whose source could not be opened (said so each time). No source is tagged [V] that was not opened.

## תקציר בעברית

- **ההגדרות של הבעלים סופיות.** ליווי (<bdi>Comping</bdi>) הוא תמיד שתי ידיים ובלי מנגינה, ורק בג׳אז. כל תבנית של יד שמאל, לבד או מתחת למנגינה או לאלתור, שייכת לסולו. אלתור הוא יד ימין, ויד שמאל נחה או מכפילה.
- **תבניות יד שמאל נשארות בסולו**, באותו מזהה, עם עמודה קלאסית ועמודה ג׳אזית. ההצעה מגרסה 0.1 להעביר אותן לליווי בוטלה.
- **39 תרגילים עוברים תחום** לפי ההגדרות. למשל: תבניות ליווי של יד שמאל לבד עוברות מליווי לסולו. תרגילים בשתי ידיים בלי מנגינה עוברים מסולו לליווי.
- **רמה בסולו נפתחת** כשתבנית יד שמאל באותה רמה נרכשה, וגם תפקיד יד ימין. סוגי האקורדים שהתבנית משתמשת בהם צריכים להיות פתוחים כבר בהרמוניה או בליווי.
- **סולם יד שמאל קלאסי עשיר:** 33 תבניות מרמה 0 עד רמה 8. לכל תבנית: רמה, צירי קושי, האקורדים שהיא צריכה, ויצירות מהספרייה שמשתמשות בה.
- **רמות 0–3 בקלאסי:** שירי עם ושירים פופולריים ישנים (שפורסמו בארה״ב לפני 1930), מעל תבניות יד שמאל קלאסיות. 47 מועמדים.
- **גרסה 0.3:** הבעלים אישר את 6 השאלות. בשאלה 1 הוא בחר לבנות כל אחת מ־11 דמויות הליווי של יד ימין בשתי צורות: צורת ליווי (בס ביד שמאל ויד ימין בדמות) וצורת סולו (הדמות ביד שמאל, מתחת למנגינה או לאלתור). הטבלה ב־§1.5.
- **סולו מול רפרטואר (§1.4, גרסה 0.4, החלטת הבעלים):** הקו הוא מי בחר את התווים. יצירה כתובה, בכל מרקם (גם קונטרפונקט וגם עיבוד ג׳אז כתוב), נזקפת לרפרטואר בלבד. ליווי שהנגן בונה בעצמו לפי כללים נזקף לסולו בלבד.
- **שיר ג׳אז (גרסה 0.5):** שלושה תפקידים: <bdi>Comp</bdi>, <bdi>Improvise</bdi>, <bdi>Solo piano</bdi>. כל טייק נזקף לתחום שלו ולכרטיס של השיר. יד שמאל בסולו לא מעלה את הרמה בליווי. הרמה של השיר נספרת לרפרטואר.
- יצירות כתובות עדיין מקדמות את הסולו בעקיפין: הן תפקיד יד ימין בכלל הפתיחה.
- שאלות 7 ו־8 נענו בהחלטה הזאת (§9). שדה המרקם וכלל הרמה של גרסה 0.3 בוטלו.
- **גרסה 0.6 (החלטות הבעלים, 16 בדצמבר):** לסולו ארבעה תת־תחומים, לפי מה שיד שמאל עושה. יד ימין מנגנת מנגינה או מאלתרת בכל אחד מהם.
  - **בס:** יד שמאל מנגנת קו בס.
  - **הרמוניה ביד שמאל:** יד שמאל מנגנת אקורדים.
  - **הרמוניזציה של מנגינה:** הנגן בוחר אקורדים לפי כלל מתחת למנגינה שהוא מנגן. עובר מתחום ההרמוניה לסולו, עם כל התרגילים שלו.
  - **מנגינה באקורדים:** המנגינה בתוך האקורדים. מתחיל ברמה 5.
- הלומד מנגן את המנגינה כבר מרמה 0. כשהאפליקציה מנגנת את המנגינה, זה רק שלב פתיחה, ולא עוברים ממנו.
- סטרייד, ואלס ואום־פה נזקפים גם לבס וגם להרמוניה ביד שמאל, כל אחד לפי החלק שלו. חלק שנכשל לא נזקף.
- יד שמאל לבד היא השלב הראשון בבס ובהרמוניה ביד שמאל. בדיקת העצמאות רצה בכל הארבעה.
- 106 תרגילים מופו מחדש לפי כלל אחד (§10.3). הפערים בסולמות ב־§10.5, ורשימת הבנייה ב־§10.6.

## 0. The owner's definitions (final, 2026-12-15 [A])

1. **Comping is always two hands:** (a) an LH bass line + RH voicings, or (b) two-hand voicings. No melody. What grows: voicing type, voicing density, voice leading, rhythm; in the LH, bass-line complexity. **Comping is jazz only;** Classical has no Comping.
2. **Every LH pattern, alone or under a melody or RH improvisation, is Solo piano, never Comping.** Solo = an LH harmonic pattern (jazz: root → bass line → shells / rootless / stride…; classical: block → broken → Alberti → waltz → …) + an RH melody **or** RH improvisation. The LH voicing vocabulary in Solo comes from progress in Comping and Harmony; Time feeds the LH rhythm. **LH-alone pattern drills are Solo's LH preparation.**
3. **Improv** = the RH; the LH rests or doubles.
4. **Solo is a separate area:** V sub-areas with a level per track. Its own signal is **two-role independence** (§5.2). Every other signal credits its own area: the melody → Repertoire / Touch; the chord choice → Harmony; the RH improvisation → Improv.

**v0.1 is withdrawn where it conflicts:** its Q1 (move `lefthand` to the Comping area), its §1.1 row "LH alone → Comping", and its §2.1 jazz row (LH role read from the Comping area).

### 0.4 Changes in v0.6 (owner decisions 2026-12-16 [A])

1. **Solo = four sub-areas by the LH's role** (§10.1): Bass, LH harmony, Harmonize a given melody (moved whole from Harmony · reharm; all `k-rbr` steps and the 17 moved reharm steps, ids unchanged), Chord melody (first level 5). The RH is the variable inside each (melody or improvisation, STANDARDS §13–14).
2. **Mixed patterns** (stride, waltz, oom-pah / march, polka) keep one home in `STEP_SUB` (LH harmony [P]) and credit Bass too through an also-record, each from its own component grade; over harmonize material, three sub-areas; a failed component credits nothing; one source never passes a sub-area alone (EV E4) (§10.2).
3. **LH alone is the first stage inside Bass and LH harmony;** `lefthand` and `melodychords` are retired; all their steps and the §1.5 Solo forms are remapped by one rule (§10.3).
4. **Harmony keeps** `build` and `connect`; Comping is unchanged. **Independence (I1–I4)** is one shared check on every two-hand Solo take in all four sub-areas, shadow until 2027-01-08.
5. **Replaced by §10:** §1.1 rows 1–2 and 7 (the two old sub-areas), §1.2, §1.3 row 5 (`jazz-8` is Chord melody, not Improv), §1.5's `lefthand` / `melodychords` targets (the Solo forms are LH harmony), §2.1–§2.3 where they name the two sub-areas, §3.2 and §4.2 (the ladders, re-derived in §10.4), §5.4's record (now `solo:<sub>:…`), §6.1–§6.2, §7 items 1–3 and 4a (sub-area targets). §1.4 (who chose the notes), §1.5's figures and levels, §3.3–§3.4 material, §5.2–§5.5 and the answered questions stand.
6. **Amended with it:** SPEC-HARMONIZE v0.4, SPEC-REHARM v2.1, SPEC-TRACKS v0.7 (scope table), SPEC-LEVEL-TEST v2.14, SPEC-SKILL-MAP v7.2, SPEC-STANDARDS-LIBRARY v1.6 (§13.5 note). Code: the build list §10.6.

### 0.3 Changes in v0.5 (owner decisions 2026-12-15 [A])

1. **A jazz tune has three Roles** (STANDARDS v1.4 §13): Comp (two hands, no melody), Improvise (RH improvises, LH roots), Solo piano (an LH pattern with the RH melody if PD, else RH improvisation). Each Role take credits its own area plus the tune card.
2. **The Solo Role credits Solo + the shared voicing / comp-rhythm vocabulary, never the Comping level;** the Comping level rises only from two-hand takes. An LH bass line under the RH credits Solo + Time.
3. **Repertoire · standards reads the tune chip** (the lowest level among the open Roles, each at target tempo), never a single take. The v0.4 "lead-sheet standard credits both areas" is withdrawn: no take credits two areas' levels.
4. **Applied:** §1.4.1 (the jazz row), §1.4.4, §1.4.5 (rewritten), §5.4 (the two jazz rows), SP12. PIANO-DEPTH Q12 and group D Q2 answered with item 2.

### 0.2 Changes in v0.4 (owner decision 2026-12-15 [A])

1. **The Solo / Repertoire line is who chose the notes** (§1.4, rewritten). A **written** piece of any texture (melody + accompaniment, counterpoint, Bach inventions, a PD written jazz arrangement) credits **Repertoire only**, never Solo; it still feeds Solo through the opening rule (Repertoire as the RH role, §2.1). An **unwritten realisation by rules** (a melody given, the player adds the LH; chords given, the player comps and improvises a little; a folk tune over an LH pattern the player picks; harmonize takes) credits **Solo**, not Repertoire. A **jazz standard from a lead sheet** credits both: the tune is marked learned in Repertoire · standards, the player's own accompaniment writes Solo.
2. **Withdrawn:** the v0.3 §1.4.3 texture table, the texture field (G3) as a Solo trigger (nothing else needs it, so G3 is withdrawn), and the §1.4.4 rule "Solo record level = min(piece level, LH pattern level + 2)".
3. **Q7 and Q8 answered** by this decision (§9): counterpoint is a written piece (Repertoire only); a written jazz arrangement is a written piece (Repertoire only, no standard marked learned, no Solo).
4. **Applied through the spec:** §1.1 (a written-piece row), §3.2 (Solo items at L6–L8 are realisations, not whole written pieces), §3.3 (the library column is "Repertoire examples", not Solo credit), §3.4, §5.1, §5.4 (the piece-run row removed; a lead-sheet comp-and-improvise row added), §6.1, §6.3, §7, tests SP6, SP11, SP12.
5. **Other specs that still need the line** are listed in §7 item 9 (flagged, not edited).

### 0.1 Changes in v0.3 (owner answers 2026-12-15)

1. **Q1 answered by the owner:** each RH-alone comp figure is built in two forms, both valid: a **Comping form** (LH bass + the RH figure; jazz / Latin only) and a **Solo form** (the figure in the LH under an RH melody or RH improvisation). §1.5 characterises the 11 figures one by one and proposes 22 new step ids (append-only). The RH-alone steps stay where they are, as the RH preparation.
2. **Q2–Q6 approved** as written (§9).
3. **New §1.4, Solo piano vs Repertoire:** what each asks, one take with two records, which pieces emit Solo evidence, the Solo record's level (a rule is recommended), and the jazz lead-sheet vs written-arrangement split.
4. **Two new owner questions:** Q7 (counterpoint) and Q8 (jazz lead sheet vs arrangement), each with a default.
5. **Corrections found while checking:** (a) `k-harrisline-8` is not RH-alone: its generator plays the LH Harris shell (root + 7th) with the RH 3rd and 5th on every upbeat (`harrisLineDrills.ts:527-554` [V], `hands: 'RL'`); the step template says `'R'`, AUD §2 read the template. It is already a Comping form; only `k-harrisline-9` is RH-alone. (b) The *Salsa Guidebook for Piano and Ensemble* is Rebeca Mauleón's (Sher, 1993), not Mark Levine's; Levine's salsa material is *The Jazz Piano Book* ch. 20 "Salsa and Latin Jazz" (p. 207) [V: contents page, https://www.jazzbooks.com/mm5/samples/D-JP.pdf, opened 2026-12-15; the chapter itself not read]. (c) §5.2 pointed at "Q7" for the shadow review; it is Q6.
6. **Open harmonize points** are listed in §9 as a pointer; SPEC-HARMONIZE is not edited here.

## 1. What Solo is in the data

**v0.6:** wherever §1–§7 file a step under `lefthand` or `melodychords`, §10 (four sub-areas by the LH's role) replaces it; read §10 first.

### 1.1 The classification rule (one rule for every step, piece and tune)

| What the take holds | Area · sub-area |
|---|---|
| LH alone: a bass, a pattern, a one-hand voicing or comp rhythm; no RH | **Solo · `lefthand`** (the LH preparation) |
| An LH pattern **and** an RH melody or RH improvisation | **Solo · `melodychords`** |
| An LH bass + RH voicings, or two-hand voicings; no melody | **Comping · `comping`** (jazz only) |
| An RH line; the LH rests, holds a drone or doubles the line | Improv (`lines` / `vocabulary`) |
| The melody alone | Repertoire (the head or the piece) |
| A **written** piece or arrangement, any texture, both hands read from the score | **Repertoire only** (the piece); never Solo (§1.4) |
| An accompaniment the player **realises** by rules (from a melody or from chords) under an RH melody or line | **Solo · `melodychords`** by a `solo:` record (§1.4, §5.4); not Repertoire |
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
- **RH-alone comp figures, 11 steps:** `k-montuno-1…5, 10, 12, 13, 14` (ponchando, the montuno figure, songo, cha-cha block chords and octaves, all `hands: 'R'`, `latinStyles.ts:882-904` [V]) and `k-harrisline-8, 9` (off-beat hits, AUD §2; `-8` is in fact two hands, §0.1 item 5). Owner 2026-12-15 (Q1): each is built in two forms, a Comping form and a Solo form; the RH-alone steps stay in `comping` as the RH preparation (§1.5).
- **`k-montuno-6, 8, 15, 17`** (the LH doubles the montuno figure) and `k-montuno-7, 9, 11, 16, 18` (anticipated and band versions, both hands): two-hand harmonic figures with no melody; they stay Comping as (b).
- **Improvisation stages** (60 of 63 hold an LH role, AUD §1.1): they stay Improv items; the take writes Solo evidence (§5.4; Q2).

### 1.4 Solo piano vs Repertoire: who chose the notes (owner decision 2026-12-15 [A], v0.4)

v0.3's §1.4 (a texture field decides; Solo record level = min(piece level, LH pattern level + 2)) is withdrawn. **The line is who chose the notes.**

**1.4.1 The rule**

| The take | Who chose the accompaniment notes | Repertoire | Solo piano |
|---|---|---|---|
| A **written piece**, any texture: melody + accompaniment (Clementi Op. 36/1 i, *La Candeur*), counterpoint (Bach inventions, minuets with a melodic bass), the melody in the LH, three layers (Mendelssohn Op. 19/1) | the composer | **yes**: the piece | **no** |
| A **written PD jazz arrangement** (a rag, a PD stride or song arrangement) | the arranger | **yes**: a piece in the jazz / ragtime column; it does not mark a standard learned | **no** |
| **Realisation by rules**: given a melody, the player adds the LH / accompaniment (§3.4 material, HZ harmonize takes); a folk tune over an LH pattern the player picks; given chords, the player comps and improvises a little | the player | no | **yes**: a `solo:` record (§5.4) |
| A **jazz tune in a Role** (STANDARDS §13): Comp, Improvise or Solo piano, from the chord chart; the voicings, the LH pattern and the comp rhythm are the player's own | the player (the tune itself is given) | **via the tune chip only** (STANDARDS §13.6): no single take credits Repertoire | **the Solo Role only**: a `solo:<tuneId>:<tier>` record at the LH pattern's level (§1.4.5) |

No take credits two areas' levels (v0.5). A jazz tune reaches Repertoire through its chip, the lowest level among its open Roles.

**1.4.2 Why**

- **The owner's reasoning [A]:** the Solo skill is realising a texture yourself, choosing the accompaniment and keeping it going under a melody or a line. A written piece hands both hands their notes; it trains reading and playing those notes, not that choice.
- **Interpretation is not realisation.** The phrasing, touch and shaping of a written piece stay Repertoire / Touch. Phrasing alone does not make a take Solo; choosing the accompaniment notes does. (In a lead-sheet standard the melody's phrasing is the player's too, but the Solo record rests on the accompaniment the player built.)
- **The classical analogue:** keyboard-harmony and figured-bass realisation tests are examined apart from the prepared pieces. The LCME Keyboard Harmony Test asks for I–V, then I–IV–V, then **an unseen melody with LH chords (G4–5)** as its own test, not as a piece [V-repo HZ §3.1]. A realised accompaniment is the Solo skill; a prepared piece is Repertoire.
- **The jazz analogue:** the ABRSM Jazz Piano Performance Grades from 2026 ask at G6–8 for an "accompaniment realised from the chord sequence" [V-repo HZ §4.1]; the realisation, not a written arrangement, is what is examined.

**1.4.3 How written pieces still feed Solo**

- **Through the opening rule only (§2.1):** Repertoire · `pieces` at t is the classical RH role (and Repertoire · standards for jazz). Learning written pieces opens Solo levels sooner; the Solo item itself is earned only by realisation takes.
- **As examples of the LH patterns:** the library pieces in §3.3 are the Repertoire examples of each pattern (the learner hears and plays the pattern in real music), never Solo credit.

**1.4.4 One take, its records, no double count**

- A **written piece run** writes its Repertoire item and its Touch cells (EV §1.2), never a `solo:` record, whatever its texture. No texture field is needed.
- A **realisation take** writes one `solo:<sourceId>:<tier>` record (§5.4) at the source's level (the rule's, the stage's, the LH role's), and no Repertoire item. A jazz tune's Solo Role take is such a take; the tune's Repertoire item comes from its chip (STANDARDS §13.6).
- Each area reads its own signal. Solo reads only I1–I4 (§5.2) on a take that is clean as material (§5.3); Repertoire never reads I1–I4.
- **A take that is not clean as material credits nothing to Solo.** A realisation take with a failed independence check credits nothing to Solo; the Solo line names what failed (§5.5).
- One source = at most one Solo record per level; one source can never pass a Solo sub-area alone (EV E4).

**1.4.5 Jazz: the three Roles of a tune vs a fixed written arrangement (owner 2026-12-15 [A], v0.5)**

A jazz tune from a chord chart is played in three Roles (STANDARDS v1.4 §13). A fixed written arrangement is a written piece.

| | Comp | Improvise | Solo piano | Fixed written arrangement (a PD rag, stride or song score) |
|---|---|---|---|---|
| What the hands do | two hands, no melody (definition 1) | the RH improvises, the LH plays roots (definition 3) | an LH pattern (voicings, time or a bass line) + the RH melody if it is PD, else RH improvisation (definition 2) | reads every note of both hands |
| Its own area | Comping, at the take's voicing / density / rhythm level | Improv, at the rule's level | Solo · `melodychords`: a `solo:<tuneId>:<tier>` record at the LH pattern's level (§4.2 jazz column) | Repertoire · pieces (the jazz / ragtime column) |
| Also | the Comp card | the Improvise card | the shared voicing / comp-rhythm vocabulary; Time when the LH is a bass line; the Solo card | — |
| Never | Solo | Solo, Comping | **the Comping level** (it rises only from two-hand takes) | Solo; no standard marked |

- **Each Role card** shows the highest level at which this tune was played clean in that Role at the level's target tempo, capped by the learner's level in that area, and the top clean tempo (STANDARDS §13.2, §13.4).
- **Repertoire · standards** reads the **tune chip** = the lowest card level among the Roles open at the learner's level (STANDARDS §13.6). A Role not yet open is not required.
- **Why the Solo Role never raises the Comping level:** Comping is the two-hand band role; an LH under an RH line does one hand's job (definition 2). The voicing types and comp rhythms it uses are the vocabulary both areas share, so they are credited as vocabulary, not as a Comping level.

**1.4.6 Checked against the owner's definitions (§0)**

- *Comping = two hands, jazz only:* no piece run and no head-over-LH take credits Comping; only the Comp Role (two hands) raises the Comping level; Classical never credits Comping. ✓
- *An LH pattern, alone or under a melody or RH improvisation = Solo:* read with v0.4, an LH pattern the **player** places under a melody or line is Solo; a written LH pattern is the composer's and credits the piece (Repertoire). ✓
- *Improv = the RH, the LH resting or doubling:* an improvised chorus over an LH role stays an Improv item and writes Solo evidence (Q2). ✓
- *Solo's own signal is independence; every other signal credits its own area:* 1.4.4. ✓

### 1.5 The 11 RH comp figures in two forms (owner 2026-12-15, Q1)

**The owner's answer:** build each figure in **two** forms, both valid:
- **(a) Comping form** → Comping · `comping` (jazz; Afro-Cuban as the elective Latin weight, TR §1): the LH plays a bass (a root or a bass line, e.g. the tumbao) and the RH plays the figure.
- **(b) Solo form** → Solo: the same figure moved into the **LH** under an RH melody or RH improvisation. The LH alone is the `lefthand` preparation; LH figure + RH role is `melodychords`.

**Step ids (proposed, append-only; no existing id changes).** One step = one sub-area (`STEP_SUB`), so the RH-alone steps **stay** in `comping` as the RH preparation (no conflict: each is one step in one sub-area), and each form gets its own new ids:
- **Comping forms:** `k-montuno-21…29` (one per RH-alone montuno step, in the order 1, 2, 3, 4, 5, 10, 12, 13, 14) and `k-harrisline-36` (for `-9`). `k-harrisline-8` needs none: it already is the Comping form (§0.1 item 5). **10 new ids.**
- **Solo `lefthand` (the figure in the LH alone), one per figure type:** `k-montuno-30` ponchando (options: 2-3, 3-2, ii–V–I), `-31` montuno figure (one chord, I–IV–V–IV, both claves), `-32` songo, `-33` cha-cha block chords, `-34` cha-cha octave figure; `k-harrisline-37` upbeat hits. **6 new ids.**
- **Solo `melodychords` (LH figure + RH role), one per figure type:** `k-montuno-35…39` in the same order, `k-harrisline-38`. **6 new ids.**
- Total **22 new ids**. Families end today at `k-montuno-20` and `k-harrisline-35` [V: `latinStyles.ts:883-904`, `harrisLineDrills.ts` level rows]. Ids are confirmed free at build.

**The voicing check (owner asked for drop 2 or drop 3 in the RH).**
- **Block-chord figures** (ponchando, songo, cha-cha block chords, the Harris hits): drop 2 and drop 3 fit, as a **split**: the LH plays the bass **and** the dropped voice, the RH the upper three. A four-note drop 2 spans about a 10th and a drop 3 about a 12th, too wide for one hand over an LH bass; the split is how the repo already teaches them ("drop 2 / drop 3 split between the hands (the dropped voice in the LH)", `AUDIT-SCALES.md` [V-repo]; Harris: "drop 3 is for LH shells", `BARRY-HARRIS-THEORY.md` §6 [V-repo]); Harris's own upbeat comping is this split (LH root + 7th, RH 3rd + 5th, `harrisLineDrills.ts:527-530` [V]). Close position stays the entry rung (ponchando = block chords, close, voice-led: `latinStyles.ts:517-520` [V]; Wikipedia *Guajeo* via STYLE-AFROCUBAN §2.1 [V-repo]). Drop 2 enters when drop 2 is open in Harmony · `build` (L4–5, AUDIT-DEPTH-3 [V-repo]); drop 3 one rung later.
- **Octave figures** (the montuno figure, the cha-cha octave figure): **drop 2 / drop 3 is not idiomatic.** Every source opened voices the montuno as **a chord tone in octaves (fingers 1 and 5) with two chord tones inside, alternating outer–inner**, the LH either doubling the line or playing the tumbao (Piano With Jonny, "Piano Montunos: The Complete Guide" [V, opened 2026-12-15: outer–inner; LH tumbao on the "and" of 2 and on 4, the 5th on the "and" of 2 and beat 4 anticipating the next root; or unison an octave apart]; THEORY-QUESTIONS q13: The Jazz Piano Site, MusicRadar / Keyboard, Pianote, Wikipedia *Guajeo* [V-repo]). This spec keeps the octave figure as the RH voicing of these two figures and does **not** apply drop 2 / drop 3 to them. That is the one place §1.5 departs from the owner's wording; it is the figure's identity, not a choice.
- Not read: Mauleón 1993 and *101 Montunos*, Levine ch. 20 (title only). Each [P] below is checked against them at build if a copy is available.

| # | RH step (stays, `comping`, RH prep; level today) | Figure | (a) Comping form: new id · LH bass · RH voicing · level | (b) Solo form: LH register / voicing in the LH · what the RH plays · `lefthand` id (level) · `melodychords` id (level) | Harmony / Comping prerequisites | Sources |
|---|---|---|---|---|---|---|
| 1 | `k-montuno-1` (L2) | ponchando, one chord, clave 2-3 | `k-montuno-21` · LH root on 1, then the tumbao (5th on 2&, root on 4 anticipated) · close triad; drop 2 split when open · **L3** | the block triad on the montuno attack points, close, top voice ≤ C4, root position first; no 3rds below C3 [P] · a PD melody in the RH (a PD son / bolero melody or a PD jazz head) · `k-montuno-30` (L3) · `k-montuno-35` (L4) | triads close + voice leading (build L1); I–V (`rb-I-V`); for drop 2: drop 2 open in build | ponchando [V-repo Wikipedia *Guajeo*]; tumbao [V Piano With Jonny]; Solo form [P] |
| 2 | `k-montuno-2` (L2) | ponchando, one chord, clave 3-2 | `k-montuno-22` · as 1, 3-2 grid · as 1 · **L3** | option of `k-montuno-30` / `-35` (the 3-2 grid) | as 1 | as 1 |
| 3 | `k-montuno-3` (L4) | the montuno figure, one chord (octave + inner tones) | `k-montuno-23` · the tumbao · **octave figure** (not drop 2 / 3) · **L5** | the line in LH octaves alternating with one inner tone, line note C3–C4 [P]; the full outer–inner shape needs a large LH span, so the inner pair becomes one note · an RH melody or RH improvisation over the one-chord vamp · `k-montuno-31` (L5) · `k-montuno-36` (L6) | triads, inner tones (build L1–2); Comping: `k-montuno-3` (the RH figure) | montuno shape and LH [V Piano With Jonny; V-repo THEORY-QUESTIONS q13]; Solo form [P] |
| 4 | `k-montuno-4` (L4) | montuno I–IV–V–IV, clave 2-3 | `k-montuno-24` · the tumbao on I–IV–V–IV · octave figure · **L5** | option of `k-montuno-31` / `-36` (I–IV–V–IV) | `rb-I-IV-V` (L3); as 3 | I–IV–V–IV vamp [V-repo q13]; as 3 |
| 5 | `k-montuno-5` (L5) | montuno I–IV–V–IV, clave 3-2 | `k-montuno-25` · as 4, 3-2 · octave figure · **L6** | option of `k-montuno-31` / `-36` (3-2) | as 4 | onbeat / offbeat motif [V-repo STYLE-AFROCUBAN §2.1]; as 3 |
| 6 | `k-montuno-10` (L8) | songo: RH close chords on the four beats, minor vamp | `k-montuno-26` · LH bass on the minor vamp (i–♭VII–♭VI) [P: the songo LH cells are unsourced, `latinStyles.ts:486-487` [V]] · close; drop 2 split · **L8** | close chords on the beats in the LH, C3–C4 · an RH melody or improvisation over the vamp · `k-montuno-32` (L7) · `k-montuno-37` (L8) | minor triads, ♭VII and ♭VI (build); drop 2 open | songo RH onbeats [V-repo Wikipedia *Tumbao*, Moore]; LH bass and Solo form [P] |
| 7 | `k-montuno-12` (L8) | ponchando over ii–V–I | `k-montuno-27` · the tumbao on ii–V–I · close sevenths, voice-led; drop 2 split, then drop 3 split · **L8** | option of `k-montuno-30` / `-35` (ii–V–I; LH shells 3–7 under the RH) | ii–V–I shells and rootless (build / Comping); drop 2 open | ponchando [V-repo]; drop 2 split [V-repo]; Solo form [P] |
| 8 | `k-montuno-13` (L4) | cha-cha: block chords on the four beats | `k-montuno-28` · the cha-cha bass (root on 1, 5th on 2&, octave on 4) [P: STYLE-AFROCUBAN §3 marks it unverified] · close; drop 2 split when open · **L5** | LH block chords on the four beats, root at the bottom on 1, C3–C4 · a PD melody in the RH (cha-cha melodies favour onbeats [V-repo Moore 2009 via Wikipedia]) · `k-montuno-33` (L5) · `k-montuno-38` (L6) | triads, I–IV–V (`rb-I-IV-V`) | cha-cha on the beats [V-repo `latinStyles.ts:497-499` citations]; bass and Solo form [P] |
| 9 | `k-montuno-14` (L5) | cha-cha montuno: octaves and inner tones on the beats | `k-montuno-29` · the cha-cha bass [P] · octave figure (not drop 2 / 3) · **L6** | as 3, on the beats · an RH melody · `k-montuno-34` (L6) · `k-montuno-39` (L7) | as 8 | as 3 and 8 |
| 10 | `k-harrisline-8` (L5) | upbeat comping: hits on 2+ and 4+ | **is already the Comping form** (LH shell root + 7th, RH 3rd + 5th on the upbeats, `hands: 'RL'` [V]); moves nothing; its RH voicing grows to the drop 2 / drop 3 split as an axis · L5 | LH Harris shell (root + 7th or 3rd + 7th) on 2+ and 4+, below C4 · an RH bebop line (an Improv rule) · `k-harrisline-37` (L5) · `k-harrisline-38` (L6) | Harris shells (build); drop 2 / drop 3 (`harris-9`, L5); for the RH line: Improv `lines` at L5 | Harris upbeat comping [V-repo code citation R1 ch. 4, R2]; drop 2 / 3 [V-repo BARRY-HARRIS-THEORY §6]; LH comping under an RH line: Levine ch. 7 "Left-Hand Voicings" [V title]; Solo form [P] |
| 11 | `k-harrisline-9` (L6) | hit only the "ands": the 3rd on every "and" | `k-harrisline-36` · LH root on 1 and 3, then a walking bass [P] · the 3rd, growing to the upper three of a drop 2 split · **L6** | option of `k-harrisline-37` / `-38` (the 3rd alone on every "and" in the LH, tenor register) · an RH line | 3rds of the chords (build L1); walking bass (Comping LH rung) | Harris "hit only the ands" [V-repo code]; Solo form [P] |

**Level rule used in the table [P]:** the Comping form = the RH-alone level + 1 (one more hand), capped at 8; the `lefthand` form = the Comping form's level (one hand, a figure already known); the `melodychords` form = the `lefthand` form + 1 (§2.1: the LH role at t opens Solo t + 1 at the earliest), capped at 8. When a grouped Solo step holds options of different levels, each option keeps its own tier (as `contentTier` does today).

**Counts.** 11 figures. **Comping forms: 8 sourced** (rows 1–5, 7, 10, 11 for the bass and the voicing), **3 with an unsourced LH bass [P]** (6 songo, 8 and 9 cha-cha). **Solo forms: all 11 [P]**: no source opened places these figures in the LH under a melody. They are built from the sourced figure and the sourced register rule of §3.3 only; the owner's decision (Q1) is their basis.

**Not double-built:** the two-hand montuno steps where the LH **doubles** the line (`k-montuno-6, 8, 15, 17`) stay Comping form (b) (two-hand voicing, no bass); they are not the Comping form of §1.5 (no bass) and not Solo (a doubling LH is not a second job).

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
- **The app's own library** [V, read 2026-12-15]: piece levels and technique tags in `src/content/library/*.ts` (the "Library pieces" column). A piece listed for a pattern is placed by its title and tags; the pattern itself is checked against the score when the pattern's step is built (G1) [P]. These pieces are Repertoire examples of the patterns and level evidence only; as written pieces they never credit Solo (§1.4).
- **Not found:** no source opened places murky bass, drum bass, the polka bass, the tremolo accompaniment or the "LH melody under RH chords" texture at a grade. Their levels are [P].

Level mapping as HZ §3.2: Grade N ≈ Level N [P]; RCM levels by content.

### 3.2 The ladder L0–L8 (roles)

The Solo item at every level is a **realisation** (§1.4): the player places the level's LH pattern under a PD melody from its chords. The library pieces in the Sources column place the level; they credit Repertoire only.

| L | LH role (`lefthand`, classical column; §3.3 in full) | RH role (Repertoire, classical) | Solo item at L (`melodychords`, classical) | Sources |
|---|---|---|---|---|
| 0 | held notes, held 5th / drone, in five-finger position | a five-finger melody | a folk tune over held LH notes (§3.4) | Alfred Units 3–6 [V order]; RCM Prep A [V] |
| 1 | block I and V(7); open-5th bass; a stepwise quarter-note bass (minuet texture) | a melody in position, one hand moving | folk tune over block I–V7 the player places | Alfred Unit 11 [V]; LCME G1 [V-repo]; library minuets L1 [V] |
| 2 | broken chords; Alberti on I–V; drum bass | a phrased melody with dynamics | folk / oldie over broken chords or Alberti (gate) | Alfred Units 11–12 [V]; Hutchinson §14.3 [V]; *La Candeur* L2 [V] |
| 3 | waltz bass; Alberti on I–IV–V and minor; march / oom-pah; ground bass | a wider-range legato melody | folk / oldie over waltz, march or Alberti; harmonize with I–IV–V (HZ `rb-I-IV-V`) | Alfred Unit 12 [V]; Clementi 36/1, Kuhlau 20/1 iii L3 [V] |
| 4 | patterns in inversions; Alberti in triplets; polka; Baroque running-8ths bass; LH melody under RH chords; chorale block | ornaments, articulation contrast | an unseen melody with LH chords (LCME G4–5); melody over any L≤4 pattern | LCME G4–5 [V-repo]; Beethoven Anh. 5/2, Kuhlau 20/1 i L4 [V] |
| 5 | arpeggiated over an octave (6/4 arpeggio) with pedal; broken octaves; habanera; drum bass with a moving inner voice | cantabile over a moving bass | melody over arpeggiated LH with pedal | Hutchinson §14.3.1 [V]; MyMusicTheory [V]; Mozart K. 545 i–ii L5, Chopin Op. 28/4 L5 [V] |
| 6 | barcarolle 6/8; nocturne LH; wide waltz at tempo; passacaglia variations | rubato, ornamented | a PD melody over a barcarolle, nocturne or wide-waltz LH the player realises from its chords | Mendelssohn Op. 19/6, 30/6 L6, Chopin Op. 69/2 L6 [V] |
| 7 | wide arpeggios (10th+); tremolo; ostinato pedal; melody and accompaniment in one hand (`melacc`) | a melody in an inner voice or the LH | a PD melody over wide arpeggios or an ostinato pedal the player realises; the melody in the LH under realised RH chords | Mendelssohn Op. 19/1, Chopin Op. 28/15, Liszt *Consolation* 4 L7 [V] |
| 8 | the full Romantic texture; murky bass at tempo | a singing line voiced inside chords | a three-layer realisation of a PD melody from its chords at tempo | Beethoven Op. 13 i, Schubert D. 899/3, Liszt *Consolation* 3 L8 [V] |

### 3.3 The classical LH pattern ladder (owner 2026-12-15: much richer)

**Axes for every pattern** (within a level, in this order): **T** tempo (the tempo arc D(b), SPEC-TEMPO-ARC), **S** span (5th → octave → 10th → 2 octaves), **K** key (the level's key set K(L), major before minor), **H** harmonic rhythm (one chord in 2 bars → 1 a bar → 2 a bar), **Pd** pedal (none → one change a bar → per harmony → syncopated legato pedal; Touch · `pedal` gates from L4). A pattern enters at its level on the easiest value of each axis; its harder values are the within-level ladder and the rungs above (`PIANO_SUB_RUNGS`).

**Harmony needs** = the HZ rules (v0.3 ids) or Harmony · `build` content that must be open before the pattern is offered (§2.1). **Melody to realise (Solo)** = PD melodies the player puts over the pattern from their chords (§3.4); these takes credit Solo. **Repertoire examples** = PD written pieces in the repo library whose LH uses the pattern, with the library's own level; they credit Repertoire only (§1.4), never Solo.

| # | Pattern | L | Axes at entry → top | Pedal | Harmony needs | Melody to realise (Solo) | Repertoire examples (level; not Solo) | Source |
|---|---|---|---|---|---|---|---|---|
| 1 | single held notes (tonic, dominant) | 0 | 5th span, 1 chord / 2 bars | none | `rb-root` | five-finger folk tunes (§3.4) | Behr *In May* (0) | Alfred Units 3–6 [V]; level [P] |
| 2 | held 5th / drone (bagpipe bass) | 0 | held → re-struck each bar | none | intervals (build L0) | *Au clair de la lune*, *Frère Jacques* | *Musette* in D Anh. 126 (1) | RCM Prep A [V]; level [P] |
| 3 | open-5th bass on 1 and 3 ("horn" 5ths) | 1 | per bar → per half bar | none | `rb-fifth` | *Twinkle*, *Mary* | — | [P] |
| 4 | **block chords** I, V(7), close position | 1 | 1 chord / 2 bars → 1 a bar | none | `rb-third`, `rb-fifth`; V7 in its five-finger shape (build) | *Mary*, *Hot Cross Buns*, *Yonatan* | Tchaikovsky *Old French Song* Op. 39/16 (3) | Alfred Unit 11 [V]; RCM L1 [V]; LCME G1 [V-repo] |
| 5 | stepwise quarter-note bass (two-part minuet texture, continuo-like) | 1 | quarters → with leaps of a 5th / octave | none | `rb-I-V` (implied) | — (no realisation item yet; the written pieces are Repertoire) | Minuets Anh. 114, 116, 113 (1); Handel *Menuet* (1) | library levels [V]; level [P] |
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
| 17 | Baroque running-8ths bass | 4 | stepwise 8ths → with broken-chord leaps | none | `rb-diatonic` | — (no realisation item yet; the written pieces are Repertoire) | Little Prelude in F (4); Bach bourrées (5–6) | library levels [V]; level [P] |
| 18 | chorale-style block LH (two or three voices) | 4 | block → with passing notes | none → per harmony | `rb-diatonic`, `rb-inv6` | hymn tunes: *Joy to the World*, *Good King Wenceslas* | Tchaikovsky *Morning Prayer* Op. 39/1 (2); Bach chorale settings BWV 510, 512 (1–2) | library levels [V]; level [P] |
| 19 | LH melody under RH chords | 4 | short LH phrase → a whole section | none | `rb-I-IV-V` | the same folk tune, hands swapped | Burgmüller *Ballade* Op. 100/15 (4) (check the score) | [P] |
| 20 | **arpeggiated** over an octave (the 6/4 arpeggio, prelude figure) | 5 | octave → 10th; 1 chord a bar | **one change a bar** | `rb-v7-inv` (L5, S in HZ v0.3), `rb-cad64` | *Beautiful Dreamer*, *Brahms Lullaby* | Mozart K. 545 ii (5); Chopin Op. 28/7 (5) | Hutchinson §14.3.1 [V]; MyMusicTheory [V]; RCM L5 [V] |
| 21 | broken octaves (LH octave alternation) | 5 | quarters → 8ths | none | — (the bass line) | *Musette*-type dance tunes | *Musette* Anh. 126 (1, slow form) | [P] |
| 22 | habanera / tango bass | 5 | habanera rhythm on I–V | none → per bar | `rb-v7-inv` | *La Paloma* (Yradier, Spanish, 1860s) [P] | — (Joplin *Solace*, a habanera, in the rag library at L5) | Wikipedia "Habanera (music)" [V]; level [P] |
| 23 | drum bass with a moving inner voice | 5 | one moving voice → chromatic voice leading | per harmony | `rb-v7-inv`, `rb-nct` | — | Chopin Prelude Op. 28/4 (5) | library [V]; level [P] |
| 24 | **barcarolle** 6/8 arpeggio | 6 | octave → 10th; per bar | per harmony | `rb-minor`, `rb-predom` | — (no realisation item yet; the written pieces are Repertoire) | Mendelssohn *Venetian Gondola Songs* Op. 19/6, 30/6 (6) | Wikipedia "Barcarolle" [V]; library [V] |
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

**Existing PD arrangements in the library at L0–L3 with a melody over an LH pattern** [V: library levels]: Behr *In May* (0), *Musette* Anh. 126 (1), the Anna Magdalena minuets (1–2), March Anh. 127 (2), Tchaikovsky *Morning Prayer* (2) and *Wooden Soldiers* (2), Burgmüller *La Candeur* (2), Tchaikovsky *Old French Song* (3), Clementi Op. 36/1 (3), Kuhlau Op. 20/1 iii (3). They are written pieces: they credit Repertoire only (§1.4) and serve as Repertoire examples of the L0–L3 patterns; they feed Solo only through the opening rule (§2.1).

**Total: 47 tune candidates** for Solo realisation (31 in the repo + 16 to add); the 11 library pieces are Repertoire examples.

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

As EV §1: a drill take, a realisation take (a harmonize take, a PD melody over an LH the player builds, a standard's head over the player's own LH), or one chorus over the form. The Solo grader runs on any take whose plan holds both roles **and** whose accompaniment the player realised (§1.1, §1.4). A written piece run is a Repertoire take only.

### 5.2 The independence check (the Solo signal)

All on onsets the engine already has (`analyze.ts`). RH-active windows = beats in which the RH plays at least one onset; RH-quiet windows = the rest.

| # | Measure | What it reads | Built? |
|---|---|---|---|
| I1 | **LH continuity** | expected LH onsets with no played LH onset in their window, counted **in RH-active windows** | **new** (AUD §5: not measured) |
| I2 | **LH steadiness under load** | the LH onset SD in RH-active windows ÷ the LH onset SD in RH-quiet windows (needs the per-hand split of the pooled SD, `analyze.ts:812-821`); the LH IOI CV `cvL` | split **new**; `cvL` built (`types.ts:1144`) |
| I3 | **LH hesitation** | LH `gap` marks (IOI ratio > 1.5) that start within ⅛ beat of an RH onset | ratio built (`analyze.ts:846-856`); the per-hand count **new** |
| I4 | **Cross-hand rhythm** | at shared onsets: `handsAbs` / `handsMean` (built, `analyze.ts:871-884`); at non-shared onsets: each hand's deviation from the grid, so an RH syncopation that drags the LH onto it is caught | shared built; non-shared **new** |

**Solo-clean** = I1 = 0 dropped LH onsets in RH-active windows (a drill) or ≤ a small count per 32 bars (a whole realisation run or chorus), I2 ≤ a ratio, I3 ≤ a count, I4 within the item's timing window. All numbers are **guesses** run in shadow until the 2027-01-08 review (Q6, approved); the pass rules stay frozen.

### 5.3 What it never reads

The melody's notes and shaping (Repertoire, Touch); the chord choice (Harmony · reharm / connect); the RH rule or vocabulary (Improv); the LH pattern's own notes (Solo · `lefthand`). These come in only as the **material clean** precondition (§2.3): a take that is not clean as material credits nothing.

### 5.4 Credit from one take (no double count)

| Take | Solo (`melodychords`) | Other areas, each on its own signal |
|---|---|---|
| A Solo drill step (`k-tex`, `k-harm`, new classical steps) | the item itself | Touch cells by the variation axes (R1, unchanged) |
| A harmonize take (HZ items, melody + LH chords) | a Solo evidence record at the rule's level (new record kind, below) | Harmony · reharm item (the chord choice) |
| A PD melody (folk tune, pre-1930 song, §3.4) over an LH pattern the player picks and places from its chords | a Solo evidence record at the pattern's level (or the item itself when it is a drill step) | none (not a piece) |
| A jazz tune's **Solo piano Role** (STANDARDS §13): an LH pattern + the PD melody or RH improvisation | a Solo evidence record at the LH pattern's level | the shared voicing / comp-rhythm vocabulary; Time when the LH is a bass line; the Solo card; **never the Comping level** |
| An improvisation stage with an LH role | a Solo evidence record at the stage level | Improv item (the RH rule) |
| A jazz tune's **Comp** or **Improvise Role** (STANDARDS §13) | none | Comping item (two hands) or Improv item (the RH rule; LH roots), + that Role's card. Repertoire · standards only through the tune chip |
| A written piece run, any texture (classical piece, counterpoint, PD written jazz arrangement) | **none** (§1.4) | Repertoire item; Touch (EV §1.2) |

**The record kind [P]:** `solo:<sourceId>:<tier>`, read by `subOf` as `melodychords`, written like the R1 `cell:` records into the same passLog / cell path (no new store, as EV §2). It is one Solo **item** per source (a rule, a stage, a tune, a lead sheet), so a single source can never pass the sub-area alone (EV E4). No written piece is a source.

### 5.5 Feedback lines (diagnostic, never a bare not-yet)

| Case | Line |
|---|---|
| I1 fails | "The left hand stopped under the run in bars 5 and 7 (aim: no gaps). Slow down and keep the bass going." / "יד שמאל נעצרה מתחת לריצה בתיבות 5 ו־7 (יעד: בלי הפסקות). האטו והמשיכו את הבס." |
| I2 fails | "The left hand wavers when the right hand moves: ±40 ms against ±15 ms when it rests (aim ±20). Practise the left hand alone, then add the right." / "יד שמאל מתנדנדת כשיד ימין זזה: ±40 מ״ש לעומת ±15 כשהיא נחה (יעד ±20). תרגלו יד שמאל לבד, ואז הוסיפו את ימין." |
| I4 fails | "Bar 3: the left hand moved onto the right hand's off-beat (aim: on the beat)." / "תיבה 3: יד שמאל עברה לאוף־ביט של יד ימין (יעד: על הפעמה)." |
| clean | "Both hands independent in 31 of 32 bars. Counts for <bdi>Solo piano</bdi>." / "הידיים עצמאיות ב־31 מתוך 32 תיבות. נספר עבור <bdi>Solo piano</bdi>." |

## 6. Inventory and gaps (read from the repo, 2026-12-15)

### 6.1 Solo · `melodychords` by content tier, after §1.3

| Tier | Jazz drill steps | Classical drill steps | Cross-credit realisation sources (§5.4) |
|---|---|---|---|
| 0–1 | — | — | `control-28` (T1); §3.4 folk tunes over held / block LH (G2) |
| 2 | `k-tex-1` | — | `control-29`; HZ `rb-I-V` |
| 3 | `k-tex-2` | — | HZ `rb-I-IV-V` |
| 4 | `k-tex-3/4`, `k-bebop-7` | — | `control-7` (melody over Alberti); HZ `rb-inv6` |
| 5 | `k-tex-5`, `k-harm-13`, `k-solo-11`, `k-pop-6` (after G7) | — | HZ `rb-v7-inv`; lead-sheet heads over the assigned LH role |
| 6 | `k-tex-6`, `k-harm-2`, `k-solo-12`, `k-bebop-11` | — | HZ rules at L6; lead-sheet heads |
| 7 | `k-tex-7/8/9`, `k-harm-3/4/9`, `voicings-17`, `k-tune-11…15`, `k-tpair-3/7` (tiers read at build) | — | HZ rules at L7; lead-sheet heads |
| 8 | `accomp-16`, `accomp-18`, `k-harm-5…8, 10…12`, `k-tex-10, 12…17, 19, 20`, `k-tune-6`, `k-tpair-10` | — | HZ rules at L8; lead-sheet heads |

`jazz-8`, `k-harm-1`, `k-gig-4/6/8` leave (§1.3). Other cross-credit material: 60 of 63 improvisation stages, the 7 served PD heads, the songbook PD songs (§3.4). Library pieces and rags (written) credit Repertoire only (§1.4); v0.3 listed them here.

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
| **G3** (withdrawn in v0.4) | no texture field: written pieces never credit Solo (§1.4), and nothing else needs it |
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
4a. **The §1.5 figures (22 new ids, append-only):** `k-montuno`: `comping` gains 21…29; `lefthand: [19, 30…34]`; `melodychords: [35…39]`. `k-harrisline`: `comping: [8, 9, 36]`; `lefthand: [37]`; `melodychords: [38]`. `k-harrisline-8` keeps its id and its sub-area; its step template's `hands` is corrected from `'R'` to `'RL'` to match its generator.
4b. **No texture field** (v0.4: G3 withdrawn). No library piece emits a `solo:` record; the record is written only by realisation sources (§5.4).
5. **Tags:** unchanged except new classical steps (`classical`). Pop Solo items get an `optional: 'pop'` field (not a track tag): they credit Solo in either track and are never required (TR §1) [P].
6. **Gates:** `gatingSubs` unchanged. Comping still never counts in Classical. The opening rule (§2.2) is an offer-gate clamp only.
7. **DA:** the moved steps carry their minutes to their new sub-area's share (one weighting system, TR T3).
8. **The owner's accounts** (no other users): earned records keep their ids; levels are recomputed. Before switching, run the sim on the owner's account and show the level changes per area (Comping and Improv both lose steps).
9. **Amendments this needs** (made 2026-12-15, merge of 9a5958a61: EVIDENCE-RULE v1.1, STANDARDS-LIBRARY v1.3, PIANO-DEPTH v1.1, group D v1.1, TRACKS v0.5, LEVELS-BY-COMBINATION v1.2, DAILY-ALLOCATION v16.8, LEVEL-TEST v2.13, VARIATION-STEPS v1.2, SKILL-MAP v7.1):
   - SPEC-TRACKS §2 (the Solo row: `lefthand` V + `melodychords` V; the Classical cell lists the §3.3 patterns).
   - SPEC-EVIDENCE-RULE §1: the `solo` profile and the `solo:` record. It must say the record comes only from realisation sources (§5.4) and never from a written piece, including a §1 item 2 "written piece" run of any texture.
   - SPEC-STANDARDS-LIBRARY §12: item 2 "the melody plus comping" reworded to "the melody over the player's own LH" (§1.4.5); the lead-sheet take credits Solo by §5.4; a written PD arrangement is a Repertoire piece only (no Solo, no standard marked learned).
   - SPEC-PIANO-DEPTH (row Solo · `lefthand`, "stride PD scores after the check") and PD-D §D2 (stride and ragtime LH in PD rags as Solo material, `D-comping-solo-improv.md:294`, `:311`): written rags and stride scores are Repertoire only; their LH can only be a Repertoire example of the §4.2 pattern. PD-D §D2–D3 are superseded here for `lefthand` and `melodychords`; SPEC-PIANO-DEPTH Q12 (a comp-and-solo take's LH writes a Comping record) conflicts with definition 2 and §5.4.
   - `tests/subAreas.test.ts` pins the moved steps.

## 8. Tests (for the build)

- **SP1** ids: the set of `STEP_SUB` keys is unchanged; only the 39 listed moves change a value.
- **SP2** classification: every `lefthand` step has no RH part; every `melodychords` step has an RH melody or line **and** an LH part; every `comping` step has both hands and no melody, except the Q1 RH-alone list; no `lines` / `vocabulary` step has an LH harmonic part other than rest or doubling, except the stages (Q2).
- **SP3** opening: a `melodychords` item at t is offered by default only when both roles are acquired at t; a `lefthand` item only when its chords are open (§2.1); every item stays playable; a clean take before opening counts once it opens.
- **SP4** no double count: a harmonize take never moves Solo by its chord choice, and never moves Harmony by I1–I4.
- **SP5** a classical-only learner reaches Solo L2 with no jazz item and no Comping item (sim).
- **SP6** a written piece run, any texture (melody + accompaniment, counterpoint, LH melody, a PD written jazz arrangement), writes its Repertoire item and no `solo:` record.
- **SP7** no §3.3 pattern at L names an HZ rule above L (a data test over the pattern table).
- **SP8** every §3.4 song has a PD credit with a year before 1930, and no `Original, written for` credit.
- **SP9** goldens of every other sub-area unchanged.
- **SP10** §1.5: every Comping-form step has an LH bass part and the RH figure; every Solo-form `lefthand` step has no RH part; every Solo-form `melodychords` step has the figure in the LH and an RH melody or line; the octave figures (montuno, cha-cha octaves) are never served in drop 2 / drop 3.
- **SP11** §1.4.4: a realisation take (harmonize, a PD melody over an LH the player places, a lead-sheet comp-and-improvise take) writes one `solo:` record at the source's level and no Repertoire item; a take not clean as material writes no `solo:` record.
- **SP12** §1.4.5 (v0.5): a Solo Role take on a jazz tune writes a `solo:<tuneId>` record at the LH pattern's level and vocabulary credit (+ Time for a bass line), never a Comping level or a Repertoire item; a Comp Role take writes Comping only; Repertoire · standards changes only with the tune chip; a written PD jazz arrangement writes a Repertoire piece only, never a `solo:` record.

## 9. Owner questions (each with a default)

1. **RH-alone comp figures (11 steps: 9 montuno / cha-cha figures, 2 Harris off-beat hits).** They are not Comping (one hand) and not Solo (no LH). *Default: they stay in `comping` as Comping's RH preparation, the mirror of the LH preparation in Solo.* The alternative rebuilds each as two hands (LH bass under the RH figure).
   - ליווי של יד ימין לבד (11 תרגילים): להשאיר בליווי כהכנה של יד ימין? ברירת מחדל: כן.
   - **Owner 2026-12-15: build each figure in two forms, both valid:** (a) a Comping form, an LH bass + the RH figure in drop 2 or drop 3 (jazz / Latin only); (b) a Solo form, the figure in the LH under an RH melody or RH improvisation (`lefthand` as preparation, `melodychords` with the RH role). Done in §1.5 (22 new ids). The octave figures keep their octave voicing (the idiom, §1.5 voicing check); `k-harrisline-8` is already a Comping form.
2. **Improvisation stages with an LH role (60 of 63).** *Default: they stay Improv items, graded on the RH rule; the LH is support, and the same take writes Solo evidence by the independence check.* Moving them to Solo would leave Improv almost empty. Drill steps built on the two roles together (13, §1.3) do move to Solo.
   - שלבי האלתור עם יד שמאל נשארים באלתור, והטייק נזקף גם לסולו? ברירת מחדל: כן.
   - **Owner 2026-12-15: approved.**
3. **The classical LH ladder of §3.3** (33 patterns L0–L8; march down to L3 by the library; 9 patterns with no source marked as proposals). *Default: approve; build the sourced patterns first, the [P] ones after.*
   - סולם יד שמאל הקלאסי, 33 תבניות? ברירת מחדל: לאשר, קודם התבניות עם מקור.
   - **Owner 2026-12-15: approved** (sourced patterns built first).
4. **Classical L0–L3 Solo material (§3.4):** 31 PD tunes from the repo + 16 US popular songs published before 1930, each over the level's classical LH pattern generated from the song's own chords. *Default: yes; the 16 enter only after their first-edition year is checked.*
   - שירי עם ושירים ישנים (לפני 1930) מעל תבניות יד שמאל קלאסיות ברמות 0–3? ברירת מחדל: כן.
   - **Owner 2026-12-15: approved** (the 16 songs only after the first-edition year is verified pre-1930 US).
5. **Jazz LH order:** stride after rootless (Levine, Open Studio, today's tiers) or stride first (Siskind)? *Default: after rootless, as §4.2.*
   - סטרייד אחרי <bdi>rootless</bdi>? ברירת מחדל: כן.
   - **Owner 2026-12-15: approved.**
6. **Measurement and opening:** the Solo-clean thresholds (I1–I4) run in shadow until the 2027-01-08 review; until then a `melodychords` item uses the material clean alone. Opening clamps default offers only; a clean take before opening counts when it opens. *Default: yes.*
   - ספי העצמאות בצל עד 8 בינואר, והפתיחה משפיעה רק על ההצעות? ברירת מחדל: כן.
   - **Owner 2026-12-15: approved.**
7. **Counterpoint and Solo (answered 2026-12-15).** Do contrapuntal pieces, two independent voices (Bach inventions; minuets with a melodic bass; §3.3 patterns 5 and 17), count for Solo independence, and in which column? *Default: yes, in the classical column only.* The texture field gets `melody: 'counterpoint'`; the take would have written a `melodychords` record by the v0.3 min rule (withdrawn); I1–I4 read the LH exactly as under a melody (an LH that stops or wavers when the RH moves fails). Reason: keeping two voices going at once is the purest form of the two-jobs question, and §3.3 already places the melodic bass (5, 17) in the classical LH ladder. The alternative (Repertoire only) leaves the Baroque core of the classical library outside Solo.
   - יצירות בקונטרפונקט (שני קולות עצמאיים, כמו אינבנציות של באך): נספרות לעצמאות בסולו? ברירת מחדל: כן, רק בעמודה הקלאסית.
   - **Answered by the owner's decision 2026-12-15 (§1.4), not the default:** a contrapuntal piece is a written piece and credits **Repertoire only**, never Solo. No `melody: 'counterpoint'` field; patterns 5 and 17 stay in the LH ladder as patterns, with their pieces as Repertoire examples.
8. **Jazz: lead sheet vs written arrangement (answered 2026-12-15; §1.4.5).** *Default:* a **lead-sheet realisation** (the player's own LH from the chords + the PD melody) credits Repertoire · standards (*learned*) and Solo at the level of the LH role the plan assigns; a **fixed written arrangement** (a PD score) credits Repertoire as a **piece** and (v0.3, withdrawn) Solo by the texture field, and does **not** mark the standard learned. Neither credits Comping. Reason: a standard is learned per level by realising it (keys, LH role, reharm, feel; memory `jazz-standards-levels`); reading a fixed score shows the piece, not the realisation.
   - ג׳אז: תווים מלאים של עיבוד נספרים כיצירה ולא מסמנים את הסטנדרט כנלמד, וליד־שיט שהנגן ממלא בעצמו נספר לסטנדרט ולסולו? ברירת מחדל: כן.
   - **Answered by the owner's decision 2026-12-15 (§1.4):** the lead-sheet half as the default (Repertoire · standards learned + Solo at the assigned LH role; the only case crediting both). **v0.5 (owner 2026-12-15):** the lead-sheet half is refined by the three Roles (§1.4.5, STANDARDS §13): Repertoire reads the tune chip; the Solo Role writes Solo. The written arrangement differs from the default: it is a written piece, Repertoire only, **no** Solo record and no standard marked learned.

**Open in SPEC-HARMONIZE (pointer only; not edited here):** HZ v0.3 **Q6** (inversions shared: `rb-inv6` L4 and `rb-v7-inv` L5 count for both tracks; §3.3 patterns 14, 15, 18, 20, 22, 23 depend on it) and HZ v0.2 **Q3–Q5** (`rb-seventh` jazz only; the jazz spread of HZ §4.3; four voices graded from L7). Their answers are recorded in SPEC-HARMONIZE.

## 10. v0.6: four sub-areas by the left hand's role (owner decisions 2026-12-16 [A])

This section is canonical over §1–§7 where they differ (§0.4 lists what it replaces). One engine for every course: the sub-areas, the home-plus-also credit and the independence check are general (an N-track course config, as TR §7); guitar and bass get their own tables later, with no piano-only layer.

### 10.1 The four sub-areas

The LH's role names the sub-area. The RH is the variable inside each: a melody (Repertoire material, PD only) or an improvisation (Improv rules), as in STANDARDS §13–14.

| Sub-area (id [P]) | The LH's job | Classical material | Jazz material | First gating level [P] |
|---|---|---|---|---|
| **Bass** (`bass`) | a bass line: single notes, octaves, root–5th / root–octave dyads, a line, tenths whose lower note leads the line | held notes and drones, open 5ths, stepwise bass, ground bass, Baroque running bass, broken octaves, habanera bass, ostinato pedal, murky bass | roots, roots and 5ths, two-note bass, boogie lines, walking, walking and broken tenths, bossa / samba / bolero bass | 0 |
| **LH harmony** (`lhharmony`) | chords: any grip or figure holding a 3rd or a 7th (block, broken, arpeggiated, comp rhythm) | block, broken, Alberti, drum bass, arpeggiated (6/4), barcarolle, nocturne, chorale LH, tremolo | shells, bass shells, rootless, LH comp rhythms, guide-tone figures, Latin figures in the LH (§1.5 Solo forms), voicings from Harmony · `build` | 1 |
| **Harmonize a given melody** (`reharm`, moved from Harmony; id kept [P]) | the player chooses the chords by a rule under a melody the player plays | functional harmonization (HZ §3.4: `rb-I-V`, `rb-I-IV-V`, cadences …) | reharmonization (HZ §4.4) | 1 (as today) |
| **Chord melody** (`chordmelody`) | the melody sits inside the voicing: RH voicings with the melody on top over an LH bass, two-hand voicings with the melody on top (locked hands), or melody and accompaniment in one texture | a singing line voiced inside chords; `melacc`; the LH melody under RH chords; the three-layer texture | block-chord melody (four-way close, drop 2 / 3, 6-dim), shared hands, Shearing locked hands, ballad textures | 5 |

- **Harmonize moves whole** from Harmony to Solo: all 51 `k-rbr` steps and the 17 moved reharm steps of REHARM §2 / HZ §4.4 (`k-reharm-4, 16, 18, 23, 24`, `k-theory-5`, `k-tune-7…10`, `k-ctone-1…7`); ids, rules, ladders and the S1–S5 cycle are unchanged. The sub-area keeps the id `reharm` so no stored record changes [P]; its display name becomes "Harmonize a melody" / "הרמוניזציה של מנגינה" [P] (text fit in the screenshot round).
- **The learner plays the melody from Level 0** (replaces REHARM §7.1 "below L4 the app plays the melody"). The app playing the melody is a **scaffold stage S0** before S1 in the rule's first key: untimed, the app plays the melody, the learner plays only the chords; one clean S0 take opens S1; S0 never writes an item pass, never covers a key and never writes an also-record. Sources named by the owner [A; not opened in this pass, so [P] as citations]: *Berklee Today* (Christine Jacob on "Akatonbo" and solo piano versions), the University of Oxford jazz applicant task (harmonize a given melody at the keyboard), and the Levine / Terefenko order (reharmonization after functional harmony).
- **Harmony keeps** `build`, `connect` (and its voicings): chords without a melody. **Comping is unchanged** (two hands, no melody, jazz only, `comping` O-jazz).
- **`lefthand` and `melodychords` are retired** (no old layer beside the new one, memory `no-two-layers`). Their 106 steps are remapped by §10.3; no step id changes.

### 10.2 LH alone, the RH role, mixed patterns and independence

1. **LH alone is the first stage inside Bass and LH harmony.** A pattern is learned LH alone first, then under an RH melody, then under an RH improvisation. The old split (`lefthand` = LH alone, `melodychords` = LH + RH) is gone: LH-alone steps and LH + RH steps of one LH role sit in one sub-area.
2. **The RH role at L ≥ 2 [P]:** from L2 a Bass or LH-harmony pass at L needs at least one clean item at L whose take held an RH melody or line over the LH (a `missing: 'rh'` entry on the bar when it lacks one, named with the next step, memory `never-bare-not-yet`). Below L2 LH-alone items suffice. This keeps v0.5's `melodychords` first gating level (L2) as a condition instead of a sub-area. A level with no LH + RH item in the learner's track waives it, shown, never silent (the `character` waiver pattern, STANDARDS §14.4).
3. **Mixed patterns** (stride, waltz bass, oom-pah / march, polka, any LH pattern with a bass component and a chord component at separate onsets) credit **both Bass and LH harmony**:
   - **Home:** each step keeps ONE home sub-area in `STEP_SUB` (placement, Drills menu, DA minutes). A mixed step's home is **LH harmony** [P].
   - **Also-credits:** a new table `STEP_ALSO: Record<stepId, { sub; part: 'bass' | 'chord' }[]>`, written like the `solo:` cross records (§5.4): a clean take writes `also:<sub>:<stepId>:<tier>` into the same passLog path; `subOf` reads it as `<sub>`.
   - **By component:** the bass part (the LH notes on the pattern's bass onsets) and the chord part (the other LH notes) get their own note verdict from the take. A failed component credits nothing to its sub-area; the home credit follows the whole take's verdict as today.
   - **On harmonize material:** a harmonize take whose LH plays a mixed pattern credits three sub-areas: Harmonize (home, the chord choice), Bass (bass part), LH harmony (chord part). A harmonize take with a plain bass or chord LH credits two.
   - **One source never passes a sub-area alone** (EV E4): an also-record is one item from its source, one per source per level; a sub-area level needs at least two distinct sources. v0.7: distinct steps' also-records are distinct sources, **except the LH-comping records** below: every one of a sub-area, whatever its rung, is one source (`AxisPass.srcKey`).
   - **LH comping under an improvisation (v0.7, SPEC-LH-COMP-AXIS v0.3 §4).** A `partLog` entry may carry `rung` (the comping rung or stage-form voicing the take served, e.g. `'V4'`; written only for the rung's own part, MIDI only). For such entries `alsoPasses` writes `also:<sub>:lhcomp-<rung>:<tier>` instead of `also:<sub>:<stepId>:<tier>`: one id for every stage and key of the rung, at the rung's tier. Sessions are counted per (part, rung) in the item (`EVIDENCE_SESSIONS`); a clean entry at a higher rung of the same part counts toward each lower rung the item served. Entries without `rung` (written before it, and every other step) keep the per-step id. `subOf` reads the new id by its `<sub>` as before.
   - **Chord melody over an LH bass** (`k-tex-7`, `-9`): home Chord melody, also Bass by the same component rule.
4. **Independence (I1–I4, §5.2) is one shared check** run on every Solo take that holds both hands, in all four sub-areas; it never runs on an LH-alone take. Shadow until the 2027-01-08 review (Q6); the pass rules are frozen. A take that fails I1–I4 credits no Solo sub-area (home or also); its other areas read their own signals (§5.3).
5. **The opening rule (§2.1) per sub-area:** an LH + RH item at t is offered by default when the same LH role is clean LH alone at t (the sub-area's LH-alone stage), the RH role is acquired at t (Repertoire · `pieces` / standards, or Improv), and the pattern's chords are open (Harmony · `build`, or Comping in Jazz). Chord melody at t also needs Harmony · `build` at t for its voicing type. Harmonize keeps HZ's own order (the melody is the rule's material at the rule's level). Offers only; access stays open; earlier clean takes count when the item opens.
6. **The `solo:` record** (§5.4) becomes `solo:<sub>:<sourceId>:<tier>`: a realisation take (a PD melody over an LH the player places, a jazz Solo-piano Role take) is filed by the LH pattern it used (Bass / LH harmony; a mixed pattern writes its home record + its also-record), and by Chord melody when the melody was voiced inside the chords. Written pieces still write none (§1.4).

### 10.3 The mapping (one rule, every current step)

**The rule (decide in this order; the first that holds wins):**
1. The take grades a rule for choosing chords under a given melody → **Harmonize**.
2. The melody sits inside the voicing (RH voicings or two-hand voicings with the melody on top, locked hands, the melody in an inner or LH voice under chords, `melacc`) → **Chord melody**.
3. The LH has a bass part and a chord part at separate onsets (stride, waltz, oom-pah, march, polka, "bass first, shell on the beat") → **mixed: home LH harmony, also Bass**.
4. The LH plays a line or single bass notes, octaves, a root–5th / root–octave dyad (no 3rd, no 7th), or tenths whose lower note leads the line → **Bass**.
5. Otherwise (the LH plays a grip or figure holding a 3rd or a 7th) → **LH harmony**.

A grouped step whose options fall in different rows takes the row of its first option and lists the others as also-credits (`accomp-9`, `-10`; split at build if the component grader cannot tell them apart). Steps marked "check" have a title that does not settle the LH part; the build reads the generator (SP2) and may move them by the same rule.

| Home | Steps (LH alone) | Steps (LH + RH melody or line) | Count |
|---|---|---|---|
| **Bass** | `k-lh-1`, `k-lh-2`, `k-lh-10` (walking 10ths), `accomp-2`, `accomp-5` (boogie), `accomp-7` (pop LH, optional; check), `accomp-8`, `k-nola-6, 7, 8` (boogie 5–6 shuffle, walking line, broken octaves), `k-brazil-1`, `k-brazil-10`, `k-montuno-19`, `k-gig-2` (ballad 10ths), `k-cadlib-7`, `k-cadlib-13`, `k-souljazz-3, 6` (walking), `k-souljazz-7` (LH shuffle; check) | `k-tex-1` (melody + bass notes), `k-pop-6` (tune over root–5th; after G7), `k-tpair-3` (triad pairs over the root; check) | **22** |
| **LH harmony** | `accomp-1` (Alberti), `k-lh-3, 4, 5, 6, 9`, `voicings-11`, `voicings-14`, `k-ctx-3`, `k-comp-1, 2, 6, 7, 8`, `k-souljazz-1, 2, 4, 5` | `k-tex-2, 3`, `k-tex-4` (check), `k-harm-2`, `k-tune-6`, `voicings-17`, `k-solo-11, 12`, `k-bebop-7, 11`, `k-tune-11…15` (check), `k-tpair-7` (check) | **34** |
| **Mixed: home LH harmony, also Bass** | `k-lh-7`, `k-lh-8`, `k-lh-17`, `accomp-3, 4, 9, 10, 11, 12, 13, 14, 15, 17`, `k-nola-1, 2, 3, 4, 5, 9`, `k-cadlib-11`, `k-cadlib-19` | `accomp-16`, `accomp-18`, `k-tex-5`, `k-tex-13`, `k-tex-17` | **26** |
| **Chord melody** | — | `k-tex-6, 7, 8, 9, 10, 12, 14, 15, 16, 19, 20` (`-7`, `-9` also Bass), `k-harm-3…13`, `k-tpair-10`, `jazz-8` | **24** |
| **Harmonize** | — | `k-rbr-1…41, 44…52` (as `STEP_SUB` today; `k-rbr-42`, `-43` keep their status), `k-reharm-4, 16, 18, 23, 24`, `k-theory-5`, `k-tune-7…10`, `k-ctone-1…7` | **68** (51 + 17) |
| **§1.5 Solo forms (new ids, append-only)** | `k-montuno-30…34`, `k-harrisline-37` → LH harmony | `k-montuno-35…39`, `k-harrisline-38` → LH harmony | **12** |

**Totals.** The 106 `lefthand` + `melodychords` steps of v0.5 (58 + 48, after the §1.3 moves): Bass 22, LH harmony 34, mixed 26 (home LH harmony), Chord melody 24. So LH harmony is home to 60 and Bass is credited by 48 (22 home + 26 also). Harmonize 68 moved from Harmony. The 12 §1.5 Solo forms go to LH harmony (their figures hold chord tones; the octave figures keep the octave + inner tone, §1.5). The 10 §1.5 Comping forms stay Comping.

**Changes to v0.5's moves:** `jazz-8` (locked hands) is no longer Improv · `lines` (§1.3 row 5): the owner's chord-melody definition names locked hands, so it is Chord melody. `k-harm-1` (the melody alone) stays Repertoire. `k-gig-4, 6, 8` stay Comping (no melody on top). Everything else in §1.3 stands, re-filed by this table.

**Classical patterns of §3.3 (33; only pattern 7 has a step, `accomp-1`):** Bass 11 (1, 2, 3, 5, 13, 17, 21, 22, 27, 30, 32), LH harmony 15 (4, 6, 7, 8, 10, 11, 14, 15, 18, 20, 23, 24, 25, 28, 29), mixed 4 (9 waltz, 12 march / oom-pah, 16 polka, 26 wide waltz), Chord melody 3 (19 LH melody under RH chords, 31 `melacc`, 33 the three-layer texture). Pattern 19 moves from L4 to **L5** [P]: Chord melody opens at L5 (owner: "first level about 5"); it had no source at L4.

### 10.4 The ladders per track, L0–L8 (re-derived; every source and [P] mark kept from §3.3, §4.2, §6 and HZ)

Each cell lists the home items; "+" lists items that credit the cell by an also-record (mixed). Classical items are the §3.3 pattern numbers (no step yet unless named); jazz items are step ids at their `contentTier` (§6.1–6.2, AUD §2 [V-repo]). An LH + RH item is in *italics*.

**Bass**

| L | Classical (§3.3 # · source) | Jazz |
|---|---|---|
| 0 | 1 held notes (Alfred Units 3–6 [V]; level [P]); 2 held 5th / drone (RCM Prep A [V]; level [P]) | `k-lh-1` (ABRSM Jazz G1 [V]; level [P]) |
| 1 | 3 open-5th bass [P]; 5 stepwise quarter bass (library [V]; level [P]) | `k-lh-2` (ABRSM Jazz G1 [V]; level [P]) |
| 2 | **gap** (no home pattern) | `accomp-2`, `k-brazil-1`, `k-montuno-19`; *`k-tex-1`* (Open Studio lesson 2 [V]; ABRSM Jazz G3 [V]); + `k-nola-3` |
| 3 | 13 ground bass (Wikipedia [V]; level [P]); + 9 waltz, 12 march (Alfred Unit 12 [V]; library [V]) | `accomp-5`; + `k-lh-7`, `k-lh-8`, `k-nola-5` |
| 4 | 17 Baroque running bass (library [V]; level [P]); + 16 polka [P] | `k-nola-6`, `k-nola-7`, `accomp-7` (optional pop) (**ABRSM Jazz G4 "a very simple bass line" [V]**); + `accomp-3`, `k-nola-1`, `k-nola-2` |
| 5 | 21 broken octaves [P]; 22 habanera bass (Wikipedia [V]; level [P]) | `accomp-8`, `k-nola-8`, `k-cadlib-7`, `k-brazil-10`; *`k-pop-6`* (after G7) (ABRSM Jazz G5 [V]); + *`k-tex-5`* |
| 6 | 27 passacaglia (Wikipedia [V]; level [P]); + 26 wide waltz (library [V]) | `k-lh-10`, `k-gig-2` (Levine ch. 17 [V]; level [P]); + `accomp-4, 9, 10`, `k-nola-9` |
| 7 | 30 ostinato pedal (HZ `rb-pedal` L7 [V-repo]; library [V]) | **gap at home** but *`k-tpair-3`* (tier read at build); + `accomp-11`, `k-nola-4`, *`k-tex-7, 9`* (Siskind ch. 7–8 [V-repo]) |
| 8 | 32 murky bass [P] (no source opened) | `k-cadlib-13`; + `accomp-12…15, 17`, `k-lh-17`, `k-cadlib-11, 19`, *`accomp-16, 18`*, *`k-tex-13, 17`* (Siskind ballads [V-repo]) |

`k-souljazz-3, 6, 7` sit at T2–T6 (AUD §2); exact tiers at build.

**LH harmony**

| L | Classical | Jazz |
|---|---|---|
| 0 | **empty cell** (first gating level 1; TR Q15 empty-cell rule) | **empty cell** |
| 1 | 4 block I, V(7) (Alfred Unit 11 [V]; RCM L1 [V]; LCME G1 [V-repo]); `accomp-1` Alberti sits at T1 today | `k-lh-3` (ABRSM Jazz G1 [V]; level [P]) |
| 2 | 6 broken chords (Alfred Unit 11 [V]; Hutchinson §14.3.1 [V]); 7 Alberti I–V (Hutchinson §14.3.2 [V]); 8 drum bass [P] | `k-lh-4, 5, 6`, `k-nola-3` (Open Studio lesson 2 [V]; ABRSM Jazz G3 [V]) |
| 3 | 10 Alberti I–IV–V and minor (Alfred Unit 12 [V]; level [P]); 11 Alberti 1-3-5-3 [P]; 9 waltz, 12 march (home) | `k-lh-7, 8`, `k-nola-5`, `voicings-11`, `k-comp-1, 2`, `k-montuno-30` (§1.5 [P]); *`k-tex-2`* (Open Studio lesson 5 [V]; Levine ch. 3 [V]) |
| 4 | 14 inversions (RCM L1–4 [V]; HZ `rb-inv6` [V-repo]); 15 Alberti in triplets [P]; 18 chorale block (library [V]; level [P]); 16 polka (home) [P] | `k-lh-9`, `accomp-3`, `k-nola-1, 2`, `voicings-14`, `k-comp-6`; *`k-tex-3, 4`*, *`k-bebop-7`*, *`k-montuno-35`* (ABRSM Jazz G4 [V]; Open Studio lesson 8 [V]) |
| 5 | 20 arpeggiated 6/4 (Hutchinson §14.3.1 [V]; MyMusicTheory [V]; RCM L5 [V]); 23 drum bass with a moving inner voice (library [V]; level [P]) | `k-comp-7`, `k-montuno-31, 33`, `k-harrisline-37`; *`k-tex-5`*, *`k-solo-11`* (ABRSM Jazz G5 [V]; Levine ch. 7 [V]) |
| 6 | 24 barcarolle (Wikipedia [V]; library [V]); 25 nocturne LH (library [V]; level [P]); 26 wide waltz (home) | `accomp-4, 9, 10`, `k-nola-9`, `k-montuno-34`; *`k-harm-2`*, *`k-solo-12`*, *`k-bebop-11`*, *`k-montuno-36, 38`*, *`k-harrisline-38`* (Levine ch. 17 [V]; level [P]) |
| 7 | 28 wide arpeggios (library [V]; level [P]); 29 tremolo [P] | `accomp-11`, `k-nola-4`, `k-ctx-3`, `k-montuno-32`; *`voicings-17`*, *`k-tune-11…15`*, *`k-tpair-7`*, *`k-montuno-39`* (Levine ch. 19 [V]; Siskind ch. 7–8 [V-repo]) |
| 8 | **gap** (33 is Chord melody now) | `accomp-12…15, 17`, `k-lh-17`, `k-cadlib-11, 19`, `k-comp-8`; *`accomp-16, 18`*, *`k-tex-13, 17`*, *`k-tune-6`*, *`k-montuno-37`* (Siskind ballads [V-repo]; Levine ch. 17 [V]) |

**Harmonize:** the HZ ladders unchanged: classical HZ §3.4 (L0 `rb-root` … L8 `rb-aug6`, `rb-satb`; 8+ `rb-chorale` waits G-R8), jazz HZ §4.4 (L0–L2 the shared base … 8+ the experimental record), with every source grade and [P] there. Rules per level per track: HZ §6.

**Chord melody**

| L | Classical | Jazz |
|---|---|---|
| 0–4 | none by design (first gating level 5) | none by design |
| 5 | 19 LH melody under RH chords (moved from L4; Burgmüller Op. 100/15 example to check; [P]) | *`k-harm-13`* (triads under the melody) |
| 6 | **gap** | *`k-tex-6`* |
| 7 | 31 `melacc` (`pieceDifficulty.ts:55` [V-repo]; Mendelssohn Op. 19/1 example [V]; level [P]) | *`k-tex-7, 8, 9`*, *`k-harm-3, 4, 9`*, *`jazz-8`* (Levine ch. 19 "Block Chords" [V]) |
| 8 | 33 the three-layer texture (ABRSM G8 lists [V-repo]; Schubert D. 899/3, Liszt *Consolation* 3 examples [V]) | *`k-harm-5…8, 10…12`*, *`k-tex-10, 12, 14, 15, 16, 19, 20`*, *`k-tpair-10`* (Siskind shared hands [V-repo]) |

Classical Solo items are realisations (§1.4): the player puts the cell's pattern under a §3.4 PD melody from its chords; the written pieces in §3.3 stay Repertoire examples.

### 10.5 Gaps

| Gap | Fill [P] |
|---|---|
| **V1** classical Bass L2 has no home pattern | a root–5th quarter bass with octave leaps under a §3.4 L2 tune (pattern 5 extended), or 3 at L2; ask a source |
| **V2** classical LH harmony L8 | the Romantic accompaniment alone (pattern 33's middle layer, LH alone) |
| **V3** classical Chord melody L6 | a hymn / chorale melody voiced on top of RH chords over an LH bass (the chorale texture with the tune in the soprano) |
| **V4** jazz Bass L7 has only mixed items | walking 10ths at tempo through a standard (a `k-lh` step), or `k-cadlib-13` options split |
| **V5** jazz LH harmony and Bass L0 / L1 under an RH role | heads over held roots and root–5th (G4) as Bass items; head over the 3rd alone as an LH-harmony item |
| **V6** LH + RH items in jazz Bass beyond `k-tex-1`, `k-pop-6`, `k-tpair-3` | a PD head or an improvised chorus over walking bass at L5–L8 (Siskind ch. 7 [V-repo]) |
| **V7** every classical cell: one step built (`accomp-1`) | G1 and G2 stand, now filed by sub-area |
| **V8** Chord melody L5 has one item per track | a second L5 item per track before the cell can pass under E4 |

### 10.6 Build list (code; none of it is in this commit)

1. `subAreas.ts`: retire `lefthand`, `melodychords`; add `bass` (solo, first 0), `lhharmony` (solo, first 1), `chordmelody` (solo, first 5); move `reharm` to area `solo` with the new name; `SUB_SCOPE` all V; `STEP_SUB` rows per §10.3; `gatingSubs`: Harmony = `build`, `connect`; Solo = the four.
2. `STEP_ALSO` table + the `also:<sub>:<stepId>:<tier>` record in `subOf`; the per-component (bass / chord) note verdict in the grader; E4 guard (a level needs ≥ 2 sources).
3. `solo:` record → `solo:<sub>:<sourceId>:<tier>` (§10.2 item 6); not built yet, so no migration.
4. `rbrDrills.ts`: `rbTop` true at every level; the S0 scaffold stage in `rbrCycle.ts` (app plays the melody, no pass, no key cover, no also-record); the harmonize LH pattern writes its also-records.
5. `soloIndependence` run on every two-hand take of the four sub-areas (shadow); not on LH-alone takes.
6. The RH-role condition at L ≥ 2 (§10.2 item 2) beside `classesOk`, with its waiver and `missing: 'rh'` line.
7. `areaMap.ts` `LEVEL_HOME` / family areas: `k-rbr`, `k-ctone`, the moved `k-reharm` / `k-theory` / `k-tune` steps, `k-harm`, `jazz-8` → `solo`.
8. `levelTest.ts`: the `reharm` strand joins the Solo piano section; the section files by the four sub-areas (LT v2.14).
9. Skill map: the `solo` axis text, Harmony loses the harmonize families (SKILL-MAP v7.2).
10. DA: minutes follow the home sub-area (TR T3).
11. UI: four Solo rows and labels, Hebrew and English screenshots at 390 / 1280 px; the "also counts for" line on the debrief.
12. The v0.5 §1.3 moves still not applied (`k-comp-1/2/6/7/8`, `k-solo-11/12`, `k-bebop-7/11`, `k-tune-11…15`, `k-tpair-3/7`, `k-pop-6`) land with item 1, after the key-session round-capacity sim (LT v2.13 note).
13. The owner's accounts: recompute levels; show the per-area change (Harmony loses Reharm, Solo gains four rows) before switching.
14. Tests: `subAreas.test.ts` (the §10.3 table; every Solo step in exactly one home; `STEP_ALSO` only on mixed / chord-melody-over-bass steps), `trackTags.test.ts`, `keySessionSubArea.test.ts`, the rbr tests (S0 never passes), SP13–SP16 below; UTC and local time.

**Tests added:** **SP13** every step of §10.3 has exactly one home, and the rule's order reproduces the table from step data. **SP14** a mixed take with a failed bass part writes the home record and no Bass also-record; a harmonize take over stride writes three records. **SP15** an S0 take never writes an item pass or a key cover. **SP16** a Bass or LH-harmony level at L ≥ 2 does not pass on LH-alone items when an LH + RH item exists in the track.

### 10.7 Owner questions (v0.6, each with a default)

9. **Mixed home.** Stride, waltz, oom-pah: home LH harmony (also Bass)? *Default: yes* (the chord part carries the harmony; the bass is credited by the also-record).
   - סטרייד, ואלס ואום־פה: הבית הוא הרמוניה ביד שמאל, ונזקף גם לבס? ברירת מחדל: כן.
10. **The RH role from L2** (§10.2 item 2): a Bass or LH-harmony level from L2 needs at least one item played under an RH melody or line? *Default: yes.*
    - מרמה 2, רמה בבס או בהרמוניה ביד שמאל צריכה לפחות תרגיל אחד עם יד ימין? ברירת מחדל: כן.
11. **Single-note harmonize steps** (`k-ctone-1, 2, 4, 7`, `k-reharm-23`: chords under one held note, no line). They move with Harmonize (HZ counts them in its ladders), or stay in Harmony · `build` as chords without a melody? *Default: move with Harmonize.*
    - תרגילים של אקורדים מתחת לצליל אחד: עוברים עם ההרמוניזציה? ברירת מחדל: כן.
12. **Pattern 19 (LH melody under RH chords)** to Chord melody at L5 (from L4)? *Default: yes.*
    - מנגינה ביד שמאל מתחת לאקורדים ביד ימין: לעבור למנגינה באקורדים, רמה 5? ברירת מחדל: כן.
