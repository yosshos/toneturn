# SPEC-PIECE-TOUCH v0.2 (2026-12-15): when and how the piece coach teaches and grades touch

Doc status: canonical — approved by the owner, all recommendations and Q1–Q5 at their defaults; v0.2 citations checked, see §9 (2026-12-15)

Touch here means dynamics, articulation, hand balance, voicing and phrase shape inside a piece. Pedal stays with SPEC-PEDAL, ornaments with the two-marks rule (memory `ornaments-two-marks`). No code changed with this spec.

Source tags: **[V-code]** read in the code this session; **[V-repo]** a source already verified and cited in a repo doc (named); **[V-web]** checked on the web this session; **[M]** from general knowledge, not re-checked this session (verify before it becomes canonical); **[J]** our judgement.

## 0. Summary

1. **Motion marks (staccato, slurs, accents) are shown from the first reading and named only when grossly off; they are graded from the music stage.** This is the proposed direction, with one change: a gross articulation miss is *named* (not graded) during the untimed stages too, because a motion practised the wrong way for twenty takes is the motion that gets learned (specificity of practice).
2. **Dynamics, balance and shape are graded in the music stage, which keeps starting at 80 % of the target on each marked chunk (`MUSIC_FROM`), not after a clean run at target.** Here I disagree with the brief's point 2. Expression practised through the last rungs of the tempo climb is the performance motion. Adding it after the piece is at tempo means relearning the motion at full speed (§2). The *verdict* (the second mark) is still a whole run at target.
3. **Two marks, one engine.** "Learned" keeps today's rule at every level; nothing in it moves. "Fully learned" becomes *every layer the piece's level asks for*: the ornaments (today) plus the touch items of §4. A piece without ornaments and without touch items at its level has one mark only, as now.
4. **Requirements by level (§4).** L0–3: printed marks only, never part of "learned". L4–5: printed marks gate "learned" (today's frozen W6 rule, unchanged); melody over accompaniment joins "fully learned" where the texture has it. L6–8: tighter tolerances, plus phrase shape (in shadow until calibrated).
5. **Feedback (§6):** only graded lines are shown (the fixer's change), one line, measured vs target with bars, at most once per visit per line, and the stage is labelled as working toward the second mark below L4. The owner's Czerny No. 21 case gets no balance line at all (L1, no marked balance).
6. **The stac threshold (§7)** stays at ≤ 60 % of the gap on ≥ 80 % of the notes. A short-gap floor is proposed (in shadow first), because at fast tempos 60 % of a sixteenth is shorter than a key can be played.

## 1. What the owner saw, and the code behind it (verified)

Czerny Op. 599 No. 21 is library level 1 (`imslpOmr.ts`, `level: 1`), with LH staccato as its only touch mark [V-code].

| Fact | Where | Verified |
|---|---|---|
| The music stage turns on per marked chunk from 80 % of the target (`MUSIC_FROM = 0.8`). It needs 2 good reps (`MUSIC_STREAK`), and a miss does not reset the count | `stages.ts:40–41, 244–247, 464–475` | yes |
| `musicGates(level)` is true only for a piece level ≥ 4 (`MUSIC_GATE_FROM_LEVEL = 4`). Below that, a full run counts toward "learned" without the music layer | `stages.ts:448–450, 459` | yes |
| Below L4 the music stage still runs: it serves the chunk tasks, keeps the streak and shows touch lines. It just never blocks. This is what the owner saw: remarks after every take, and no effect on passing | `stages.ts:275–276`; `Pieces.tsx:2405` | yes |
| The graded lines are `zones, hair, subito, accents, stac, slur, pedal`. `melody` and `voicing` are added only when the piece is tagged `voicing` | `take.ts:85–86, 211–215` | yes |
| `melodyOf` compares the melody's median velocity with the accompaniment's, per bar. It needs a gap of max(6, 0.08 × span) on ≥ 75 % of bars and ≥ 2 bars. Strictly it is "melody over accompaniment" (top line against LH and RH voice 2), not "RH against LH" | `touch.ts:1005–1047` | yes (start line ~1005) |
| Staccato is met when held / (gap to the same hand's next played onset) ≤ 0.6, on ≥ 80 % of the dotted notes, with ≥ 2 dots in the take. Slurs need overlap ≥ −10 ms | `touch.ts:535–573` | yes (the pass is at line 568) |
| The screen shows touch lines only in the music stage, at most 1, misses only. The balance line the owner saw was an ungraded `melody` line passing this filter; the fixer is removing it | `Pieces.tsx:2404–2405` | yes |
| "Fully learned" exists only for pieces with ornament signs (`ornamentsOpen`); `addOrnaments` serves the add-the-ornaments step on a learned plan; `PlanState.full` holds the mark; merges never lose it | `coach.ts:810–830`; `pieceMerge.ts:93` | yes |
| `RepLog` stores `ornOk` per take but no touch verdict | `coach.ts:~105–132` | yes |

## 2. What the canon says

### 2.1 Exam boards: touch is judged at every grade, but it is compensatory

- **ABRSM Practical Grades.** Every piece is marked on the same five qualities from Initial Grade to Grade 8: pitch, time, tone, shape and performance. Tone covers control and projection of sound; shape covers the effectiveness and clarity of the musical shaping and detail. Marks go up or down from the pass mark. No section has to pass on its own [V-web: third-party copies of the ABRSM criteria; the band wording is still to be checked against the current syllabus]. Sight-reading adds touch elements in order: f/p, legato and staccato at Initial; accents, mf/mp and hairpins at Grade 1; pp at Grade 2; ff at Grade 5 [V-repo: RESEARCH-CONCURRENT-AXES-2026-12-14 §1, piano-depth/B-touch §B1.2]. **Reading for us:** printed marks are expected from the very first grade. A beginner with no shape still passes, but only lower in the band.
- **Trinity.** Each piece is marked under fluency & accuracy, technical facility, and communication & interpretation; dynamics and touch fall under the last [M]. The exercise group "tone, balance and voicing" runs from Initial, a left-hand melody appears at Grade 3, and Grade 8 sight-reading asks for different dynamics in each hand [UNSUPPORTED 2026-12-15: the syllabus PDF could not be read; these three details are not used as evidence].
- **RCM.** Metric accentuation is asked from Prep A [V-repo: B-touch §B1.2]. (The claim that RCM repertoire marks name tone and dynamics at every grade was not found and is withdrawn.)

**Reading for us:** no board waits a grade or two before judging printed marks. All boards let a performance pass with weak expression at low grades. The weight of touch grows by *what the pieces ask for* (more marks, harder textures), not by a later starting grade. This supports "printed marks from L0, never part of 'learned' below L4", with the second mark as the place where they count.

### 2.2 Methods: marks come in with the piece, implicit touch comes later

- **Faber Piano Adventures.** f and p appear from the Primer; articulation marks start at Level 1, not at the Primer [CORRECTED 2026-12-15]. Crescendo and diminuendo enter at Level 2A as short phrase shaping, and scale shaping at 3A [V-repo: RESEARCH-HAIRPIN-SPAN-2026-12-14]. (A claim about the Technique & Artistry books was not found and is withdrawn.) **Reading for us:** the printed mark is part of the piece from the first contact.
- **Suzuki.** Tone ("tonalization") is taught from the first piece. (A claim that refinement is done mostly on review pieces was not found in a primary source and is withdrawn; the second mark rests on the owner's ornaments-two-marks decision, not on Suzuki.)
- **Chang, *Fundamentals of Piano Practice*.** Add full loudness only after the technique is secure [CORRECTED 2026-12-15: Chang supports "loudness after technique", not a fixed order after pedal].

### 2.3 Motor learning: when to add an expressive layer

- **Specificity of practice** (Proteau 1992) [CORRECTED: Proteau's finding is about the sensory information present in practice; applying it to legato vs staccato motor programs is this spec's own extension]. What gets learned is the motion actually practised. Legato practised where staccato is written trains another motor program. **→** Motion marks must be visible and roughly right from the first reading (§0.1).
- **Whole vs part practice by task organisation** (Naylor & Briggs 1963) [CORRECTED: the source is about independent vs interdependent task parts; the split below is this spec's own application]. Parts that belong to one motion (articulation, the accent inside a gesture) are best practised whole. Separable layers (a dynamic level over a learned motion, balance) can be added later. **→** Articulation comes early; dynamics and balance come from the music stage.
- **Load** (Cowan 2001, a central capacity of about 3–5 chunks, secondary) [V-repo: RESEARCH-CONCURRENT-AXES §3]. Notes, time and touch compete for attention until notes and time are automated. **→** Touch is not graded while notes and time are new (the untimed and early ladder stages).
- **Experts integrate expression early and practise through the transitions.** Chaffin & Imreh 2002: performance cues are expressive as well as basic [V-web]; but expressive cues were rehearsed mainly in the final weeks before performance, in a single-pianist case study [CORRECTED 2026-12-15], so this does not show expression early. Duke, Simmons & Cash 2009 (JRME 56(4)): the best-retaining pianists corrected errors at once and varied tempo deliberately [V-web: the citation and main finding]. (A claim that they used musical inflection early was not confirmed and is withdrawn.) **→** The research does not settle when to start; grading from 80 % of target is the owner's decision (Q1, 2026-12-15) and is reviewed against shadow data at the 2027-01-08 review.
- **Feedback frequency: the guidance hypothesis** (Salmoni, Schmidt & Walter 1984; Winstein & Schmidt 1990, reduced relative frequency) [M]. Feedback after every trial helps during practice but hurts retention; faded or summary feedback retains better. **→** The owner's "a remark after every take" is a measured cost, not only an annoyance (§6 rule 4).
- **External focus** (Mornell & Wulf 2018: an external focus helps expression) [V-repo]. **→** Copy names the sound ("the left hand short"), not the finger motion.

### 2.4 Where I agree and disagree with the brief's direction

| Brief point | Verdict | Why |
|---|---|---|
| 1. Motion marks shown from the first reading, not graded until notes and time are secure | **agree, with one addition** | Specificity of practice: a *gross* miss (< 50 % of the dots short) is named once during the untimed stages, never graded (§3) |
| 2. Dynamics/balance graded after a clean run at target | **disagree in part** | Grading starts in the music stage at 80 % per chunk (as today). Only the second-mark *verdict* needs the whole run at target. Waiting until then means relearning at full speed (Chaffin; specificity) |
| 3. Two marks, as for ornaments | **agree** | One "add a layer" step serves ornaments and touch (one engine) |
| 4. Printed marks only at L1–3, implicit from L4 with level-scaled tolerance | **agree**, and L0 is the same as L1–3 | Gating stays at L4 for "learned" (frozen, SPEC-REPERTOIRE-READING §2.5.1); implicit items gate only "fully learned"; phrase shape in shadow first |

## 3. Stage order (one flow; what each stage shows and grades)

| # | Stage (stages.ts) | Touch shown on the staff | Touch named in feedback | Touch graded |
|---|---|---|---|---|
| 1 | Read-through (probe) | all printed marks | none | none |
| 2 | Hands separate | all printed marks | one gross articulation line per chunk visit: dotted notes < 50 % short, or slurred notes < 50 % joined [J] | none |
| 3 | Untimed hands together (rubato) | all | the same gross line | none |
| 4 | Tempo ladder, chunks and joins, < 80 % of target | all | the same gross line | none |
| 5 | **Music stage**, marked chunks ≥ 80 % of target (`musicOn`, unchanged) | all | the worst failed graded line of this level (§4), measured vs target | graded lines of this level; 2 good reps → `music.done` (unchanged) |
| 6 | Whole run at target | all | the worst failed line, if any | L4+: the printed lines gate "learned" (frozen W6); every level: all lines of §4 → "fully learned" if they pass in this run |
| 7 | Learned, second mark open: the **"add a layer" step** (today `addOrnaments`, generalised) | all | the open layer's worst line | visits to the failing bars from ~90 % of target, then the whole run at target with every layer → "fully learned" |
| 8 | Memory (optional mark, unchanged) | — | — | — |

Rules:
- **Announced = marked = graded** (owner 2026-12-13): a line is shown in feedback only if it is graded at that stage, except the stage 2–4 gross line, which the stage's opening line announces ("Watch the staccato dots; we check the touch later").
- **The layer step** reuses `addOrnaments`: a learned plan with an open layer gets `bps.orn`-like spans for bars whose touch failed in the last whole run at target, visits them, then asks for the whole run. One function `addLayer(plan, 'orn' | 'touch')`, not a second step [J; memory `unified-engines`].
- **Never pulled back.** A learned piece is never un-learned for touch (memory `piece-learned-one-run`).

## 4. Requirements by level (the piece's level L*, as `musicGates` uses it)

"Printed" = the lines in `MUSIC_LINES` that the score marks in the take's bars. "Implicit" = expected without a mark. The numbers in bold are today's code; the others are [J] proposals (owner decision).

| L | Printed lines graded | Implicit lines graded | Tolerances | Part of "learned" | Part of "fully learned" |
|---|---|---|---|---|---|
| 0 | f/p contrast (`zones`), `stac`, `slur`, `accents` where printed | none | **stac 0.6 / 80 %; slur ≥ −10 ms / 80 %; zones and hair as today** | no | printed |
| 1 | + `hair` (1–2 bar hairpins) | none | as L0 | no | printed |
| 2 | + pp, `subito` | none | as L0 | no | printed |
| 3 | + printed pedal (SPEC-PEDAL) | none | as L0 | no | printed |
| 4 | all printed lines | **melody over accompaniment** where `melodyTexture` finds one (untagged pieces) | melody need **max(6, 0.08 × span)** on ≥ 60 % of bars [J] | printed (**frozen W6, today**) | printed + implicit melody |
| 5 | all printed lines | melody | ≥ 60 % of bars [J] | printed (today) | printed + melody |
| 6 | all printed lines; `voicing`-tagged: melody + voicing (**today, REP §2.5.1**) | melody (untagged); **phrase shape in shadow** | melody ≥ **75 %** of bars (today's value) | printed + tagged voicing (today) | + melody; phrase shape once calibrated (Q4) |
| 7 | as 6 | melody; phrase shape (shadow → graded) | melody ≥ 75 %; top-of-chord `voicing` need **max(8, 0.1 × span)** | as 6 | as 6 + phrase shape |
| 8 | as 6, plus different dynamics per hand where printed | as 7 | melody ≥ 80 % of bars [J] | as 6 | as 7 |

Notes:
- **Phrase shape** (L6+): at each phrase end (`phraseEndWindows`, take.ts), the closing bar's median velocity sits below the phrase's peak bar by ≥ max(6, 0.08 × span), on ≥ 2/3 of the phrase ends [J]. It is logged in shadow for the calibration accounts and goes live only after the 2027-01-08 review shows it separates musical runs from flat ones (Q4).
- **Implicit lines never gate "learned"** at any level. They count only toward the second mark. This keeps every frozen "learned" rule as it is.
- **Device:** touch is graded only where `inst.musicGraded(src)` (MIDI). On a mic take the touch layer is never open or failed. The second mark then needs a MIDI run, and the status line says so (§5).
- **No printed marks and below L4:** the piece has no touch layer. "Fully learned" comes from ornaments only, or the piece has one mark (as today).

## 5. How the marks show in Repertoire

- **The same two drawn marks** (PieceMarks.tsx): an outlined disc with a check for Learned, a filled disc with a check for Fully learned. A piece gets the second mark when it has any open layer: ornaments, or touch items at its level.
- **Status line** (one line, under the title; names what is open, never a bare "not yet"):
  - EN: `Learned. Fully learned: the left-hand staccato, bars 3–8.`
  - HE: `נלמדה. נלמדה במלואה: הסטקטו ביד שמאל, תיבות 3–8.`
  - With ornaments and touch both open: `Fully learned: the ornaments and the dynamics.`
  - Mic only: `Fully learned: the touch is checked on a MIDI keyboard.`
- **The legend** (the symbol-legend rule) gets the second mark's meaning: "Fully learned: notes, time, and every ornament and touch mark at this piece's level."
- **Celebration** (PieceDone.tsx): the `both` path ("Learned, and fully learned") is reused. Its line names the layers that were in the run ("every ornament and the written dynamics").
- **Credit:** today, Repertoire level credit reads "learned" (SPEC-REPERTOIRE-READING). This spec proposes no change. The Touch sub-area may credit a fully-learned run as Touch evidence (SPEC-LEVELS-BY-COMBINATION, Repertoire to Touch link), as an owner decision (Q5).

## 6. Feedback copy rules

1. **One line**: the worst failed graded line only (`max={1}`, as today). A pass is said once, when the line first passes in a visit ("The staccato is there.").
2. **Measured vs target, with where**: "Left-hand staccato: 5 of 12 short, bars 3–6 held; aim 10 of 12." Hebrew: "סטקטו ביד שמאל: 5 מתוך 12 קצרים, בתיבות 3–6 מוחזקים; היעד 10 מתוך 12." The aim is the pass count (`ceil(0.8 × n)`). Bar ranges go in their own `<bdi>`.
3. **Never a bare "not yet"**, and **no discouraging zero**. When nothing passed, name the bars and the aim instead of "0 of 12" ("The dots in bars 3–8 were held; aim: lift each one half way").
4. **Faded frequency** (guidance hypothesis): the same failed line is shown at most once per chunk visit, and not on two takes in a row unless the measured count moved. Between those takes the strip marks (`STRIP_LINES`) stay on the staff without words.
5. **Below L4, label the stage**: the music stage's opening line says the touch counts toward the second mark ("Now the touch too. It counts for Fully learned, not for Learned."), so a remark that does not block is never a mystery.
6. **Sound words, not finger words** (external focus): "short", "joined", "the melody above", "softer at the phrase end".
7. **Stage 2–4 gross line**: only for a motion mark under 50 %, once per visit, with no aim count ("The left-hand dots are long. Lift them short.").
8. **Only graded lines are shown** (the fixer's change). An implicit line below its level (the owner's balance line on a level 1 piece) is never shown, not even as a hint.

## 7. The staccato threshold

- **Kept (frozen):** per note, held / gap ≤ 0.6; line passes at ≥ 80 % of dotted notes; ≥ 2 dots in the take (`touch.ts:531–573`, the pass at line 568). It agrees with SPEC-REPERTOIRE-READING §2.8 ("≤ 60 % of the written value") on the written grid. The code's gap is to the next *played* onset of the same hand, which also follows rubato, and that is right.
- **Problem found [J]:** at fast tempos the 60 % ratio asks for less than a key can do. Sixteenths at ♩140 leave a gap of about 107 ms, and 60 % of that is about 64 ms. A clearly detached sixteenth on a real action is often held 70–90 ms [M]. So a clean, detached run can fail. This bites L5+ études (Czerny Op. 299/740).
- **Proposed (owner decision, shadow first):** a dot also passes when the gap is < 250 ms and the silence before the next onset of that hand is ≥ 35 ms [J]. Log both verdicts per take (`ax.m`) for 2 weeks on the calibration accounts. Go live only if no take that the old rule passed now fails, and the new passes are on runs the owner judges detached (Q3).
- **Not level-scaled:** the dot's meaning does not change with level. Level scales *which* lines count and the melody share (§4), not what a staccato is.
- **Gross line (stage 2–4):** < 50 % short [J].

## 8. Migration (existing learned pieces)

- **"Learned" never changes**, for any piece. No frozen rule moves.
- **Pieces already "fully learned"** (ornaments, `PlanState.full`): keep the mark (memory `never-lose-progress`; pieceMerge never loses it). They get `full.v = 1` (ornaments only), so data stays honest. If their level has touch items, the status line shows nothing open, because the mark is earned (Q2 offers the alternative).
- **Learned pieces with a touch layer and no second mark:** if every marked chunk already has `music.done` and the piece has no ornaments, grant the second mark from the existing flow at migration time (`full = { at: <the learned run's day>, tempo, v: 2, migrated: true }`). Otherwise the layer is open and the "add a layer" step is offered on the piece page, the way add-ornaments is today.
- **New log field:** `RepLog.tOk` (every graded touch line of the level passed on this take), so "fully learned" can be recomputed from the log, like `ornOk`. Old entries without it are never read as a fail.
- **No server migration.** The plan lives in the piece's synced state; pieceMerge takes the earlier `full` of the two copies, as today.

## 9. Acceptance tests (vitest, TZ=UTC and local)

| # | Test | File |
|---|---|---|
| T1 | L1 piece, LH staccato only: at stage 5 a failed `melody` line is never shown or graded; a failed `stac` line is shown with measured vs target and bars | `tests/pieceTouch.test.ts` |
| T2 | L1 piece: a clean whole run at target with `stac` failing → Learned, not Fully learned; the status line names the staccato bars | same |
| T3 | L4 piece: a clean run at target with a printed line failing is not a learned run (today's W6, unchanged); the same with only implicit `melody` failing → Learned, second mark open | same |
| T4 | Stage 2–4: dots 40 % short → one gross line, once per visit; 60 % → no line; never affects `recordRep` | same |
| T5 | Faded feedback: the same failed line with the same count on two takes in a row → shown once | same |
| T6 | `addLayer('touch')` and `addLayer('orn')` are one function; a piece with both open needs one whole run with both clean for the mark | `tests/coachLayers.test.ts` |
| T7 | Migration: a plan with `full` (ornaments) keeps it; a learned plan with every marked chunk `music.done` and no ornaments gets `full.migrated`; a learned plan with a chunk not done gets no mark and the step is offered | `tests/pieceMerge.test.ts` |
| T8 | Mic take (`musicGraded` false) never opens or fails the touch layer; status line says MIDI | `tests/pieceTouch.test.ts` |
| T9 | Copy sweep: every touch line over the library fixtures has a number and a target, or bars and an aim; never a bare "not yet"; no "0 of" | principle sweep (`tests/principleSweep*.test.ts`) |
| T10 | Stac floor in shadow: both verdicts logged; live verdict unchanged until switched | `tests/touch.test.ts` |
| T11 | Hebrew: bar ranges and tempos in their own `<bdi>`; no isolate holds a list | existing bidi sweep |
| Screens | Repertoire row and piece page with the second mark open, the stage-5 line: HE and EN at 390 px, piece page also 1280 | screenshots |

## 10. Owner questions (each with a recommended default)

1. **Where does touch grading start?** (a) the music stage at 80 % of target per chunk, as today, with the second mark judged on the whole run at target; (b) only after "learned". **Default (a).** Expression practised through the last tempo rungs is the performance motion (Chaffin; specificity of practice). Below L4 it never blocks.
2. **Pieces already "fully learned" with ornaments only:** keep the mark, or reopen it for the touch layer? **Default: keep.** No progress is lost. The mark records `v: 1`, and the touch step stays available as practice on the piece page.
3. **The staccato short-gap floor** (a dot passes when the gap is < 250 ms and the silence before the next onset is ≥ 35 ms): log in shadow for 2 weeks, then decide? **Default: yes, shadow first.** The 0.6 / 80 % rule is untouched meanwhile.
4. **Phrase shape at L6+** (softer phrase ends): grade it for "fully learned" now, or shadow until the 2027-01-08 review? **Default: shadow until 01-08.** The measure is unvalidated, and a wrong implicit rule would teach the wrong thing.
5. **Does a fully-learned run credit the Touch sub-area?** **Default: yes, as one Touch evidence take at the piece's level**, through the existing Repertoire to Touch link. It never counts as a Repertoire level condition.

## 11. Sources

- ABRSM Practical Grades marking criteria (pitch, time, tone, shape, performance; marked from the pass mark; no section pass needed): third-party copies read 2026-12-15, e.g. thepiano.sg "What are the marking criteria for the ABRSM graded practical piano exams"; ABRSM 2025–26 sight-reading table, via SPEC-REPERTOIRE-READING §1 and piano-depth/B-touch §B1.2.
- Trinity College London Piano syllabus from 2023 (exercise groups; G3 LH melody; G8 per-hand dynamics), via piano-depth/B-touch §B3.2. Piece mark categories [M].
- RCM Piano Syllabus 2022 (metric accentuation from Prep A), via B-touch §B1.2.
- Faber Piano Adventures 2A, 3A, via RESEARCH-HAIRPIN-SPAN-2026-12-14; Primer/Level 1 marks [M]. Bastien [M]. Suzuki tonalization and review [M].
- Chang, *Fundamentals of Piano Practice*; Chaffin & Imreh 2002, *Psychological Science* 13(4); Cowan 2001, *BBS* 24; Mornell & Wulf 2018, *JRME* 66(4): all via RESEARCH-CONCURRENT-AXES-2026-12-14.
- Duke, Simmons & Cash 2009, "It's not how much; it's how", *JRME* 56(4): 310–321 (citation and main finding checked; inflection detail [M]).
- Proteau 1992 (specificity of practice); Naylor & Briggs 1963 (task organisation); Salmoni, Schmidt & Walter 1984 and Winstein & Schmidt 1990 (feedback frequency): [M].

## 9. Citation check (2026-12-15)

Full table: `docs/RESEARCH-PIECE-TOUCH-CITATIONS-2026-12-15.md`. Numbers with no external support, all [J] and all calibrated from shadow data at the 2027-01-08 review, never tuned by feel: the staccato floor (gap < 250 ms, silence ≥ 35 ms; shadow only), the gross line (< 50 % short), the music-stage start at 80 % of target (owner decision Q1), the L8 per-hand dynamics row, and the melody and voicing share thresholds. The frozen staccato rule (0.6 / 80 % / ≥ 2 dots) is unchanged.
