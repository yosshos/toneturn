# SPEC — Measuring repertoire and reading (v1.1, 2026-12-14)
Doc status: canonical — approved by the owner, all 14 defaults; v1.1 applies the piano-depth amendments (last section); exact-terms and ladder amendments; amendment 2026-12-21: the credit of a clean whole run is accuracy x tempo share (§2.4, rule B); build pending (2026-12-08)

Earlier status: **draft for owner review**. When accepted, it supersedes SPEC-SKILL-MAP §7 (Repertoire beside rank) and the
Sight-reading rows of SPEC-SKILL-MAP §5.3 / §6 where they differ. It also supersedes repertoire.ts's "learned at 80 %"
rule and amends SPEC-PIECE §2.10 and stages.ts stage 6–8.

Owner brief (2026-12-08): the repertoire and reading treatment has been too shallow. Two corrections came in while this
was being written, and both are folded in:
- **Technique inside pieces must count** (§2.9).
- **The measure must not depend on reaching the original tempo** (§2.2, §2.3, §3.3).

Evidence grades used below:
- **[V]**: checked against the source in this session (the syllabus text, the publisher's page or the paper's abstract).
- **[V2]**: checked only through a secondary source (a review or meta-analysis quoting the paper).
- **[M]**: from memory, not checked this session. Do not cite outside this doc before checking.
- **[J]**: my own design judgement. It is tunable and is calibrated in §7.3.

---

## 0. Summary

### 0.1 The ten key decisions

| # | Decision | § |
|---|---|---|
| D1 | **Prepared repertoire and sight-reading are two measures fed by different takes.** A take is *first contact* (it feeds Reading) or *prepared* (it feeds Repertoire). It is never both. Prepared reading fluency (how fast a piece is learned) feeds the learner rate, not a level | §1, §3.5 |
| D2 | **Credit at the tempo actually reached, never a gate at full tempo.** Piece difficulty is split into tempo-free parts, each with its own floor, and tempo-dependent parts that rise with the clean tempo. A piece learned at 60 % counts, at a lower credited level. Reaching full tempo raises it (high-water) | §2.2–§2.4 |
| D3 | **One "learned" definition everywhere**: clean, continuous full runs (or full sections) on 2 different days, one of them cold, at tempo u. The four definitions in the code today (80 % first-try share, 2 full runs at target, the cold memory step, "learned" in SM §7) collapse into this one | §2.5 |
| D4 | **Repertoire gets a measured level through the same engine** (`axisRankStageA`): pieces are exercises, the credited tier is the exercise tier, keys are the keys union, and a *character* condition (ABRSM-style lists A/B/C, and periods) replaces the band condition slot. No second rank function | §2.6, §4 |
| D5 | **Repertoire has NO promotion round (owner decision 2026-12-18; it replaces the one-performance round of v1)**: 3 learned pieces (each one clean run) credited at tier ≥ t in ≥ 2 keys are Level t at once; the learner's own pieces are the evidence and nothing is asked on top. Reading keeps its round: 2 minutes of unseen excerpts at the ready tier | §4.2 |
| D6 | **Reading counts only fresh first-contact takes, at any tempo.** Tempo enters as notes-per-second read (a level factor), not as a gate. The current production rank, which counts tempo-ladder passes of repeated `k-read` items, is replaced by the pass test that today exists only in the simulation harness | §3 |
| D7 | **Decay never lowers a level.** A learned piece without a cold run for 8 weeks (or with modelled retention < 0.7) shows "ready for a refresh". The level is a high-water (P1). The "kept" count and the refresh invitation carry the maintenance signal | §2.7 |
| D8 | **Technique in pieces feeds the matching areas as transfer evidence**, tagged per passage (detected from MusicXML, plus manual tags for library essentials). One transfer cell per family per tier, never the only exercise at a tier, weight 0.5 in current form. Weak passages suggest the matching drill in the passage's key | §2.9 |
| D9 | **Piece difficulty needs a new piece model (v3), calibrated on verified labels.** Measured this session: encoreDifficulty v2 on 274 library pieces gives Spearman 0.62 against the library levels, a mean bias of +2.5 grades and saturation at grade 7–8 from Level 1 upward. v2 stays unchanged for phrases | §2.3 |
| D10 | **Expression, rubato, variants, hand span and device noise are handled inside the one judge**: light, marking-only expression credit that never gates below Level 4; a rubato tolerance by style flag; accepted ornament and edition variants; rolled chords beyond the hand span accepted without penalty (ABRSM allows it [V]); velocity normalised per device | §2.8 |

### 0.2 What is wrong with the current design (be critical)

| # | Problem | Where | Consequence |
|---|---|---|---|
| W1 | **Reading is ranked by memorised takes.** Production `instrumentRows` (progressView.ts) ranks every axis, Sight-reading included, from `stageAPasses` of item tempo passes. A `k-read` item is laddered from its start tempo to its target over many takes (keysFirst.ts `L(…, [56, 84])`), so the pass is a known take. SM §5.3's fresh-attempt test (`READING_PASS`: P(p ≥ 0.6) ≥ 0.95, ≥ 8 attempts, ≥ 3 days) exists only in `measure/sim/readingPass.ts` | progressView.ts:150–175; measure/sim/readingPass.ts | The Sight-reading level measures practice of a fixed melody, not reading |
| W2 | **Two reading levels.** `pianoReadingLevel` (notationPrefs.ts:43) reads the legacy `sectionRanks` model, not the v7 area. The cursor hint and Settings show a number that the skill map does not | notationPrefs.ts | The "no two layers" rule is broken |
| W3 | **Repertoire is `not-measured`.** SM §7's `RepItem` (learning / learned / kept / refresh) was specified but never built (no code reference). Four conflicting "learned" rules exist: repertoire.ts (best first-try share ≥ 80 %), coach.ts (2 full runs at target on 2 days), SM §7 (the cold memory step), stages.ts (memory "never a gate"). There is also a fifth scale, `RepTier` 1–4, mapped to T only "once audited" | repertoire.ts, coach.ts:1075–1085, SPEC-SKILL-MAP §7, stages.ts | The learner's most musical work earns no level, and no two screens agree |
| W4 | **All-or-nothing at target tempo.** A piece is `done` only with full runs at `task.tempo >= s.target` (coach.ts:1076) | coach.ts | A careful learner at 70 % of a hard piece gets nothing. A fast easy piece earns as much as a slow hard one |
| W5 | **Piece levels are unverified hints.** Many library records say "from memory, unverified" or "common teaching order (hint)" (`levelBasis`). The library has no difficulty model of its own, and v2 does not transfer (D9) | content/library/*.ts | Any level built on them is only as good as a guess |
| W6 | **The music layer gates performance runs at every level** (stages.ts:316 `recordFlowRep(…, { fullRun: ready })`) | stages.ts | Contradicts the owner's "expression never a gate at low levels" |
| W7 | **Technique inside pieces is invisible.** `transfer.ts` covers études only, works per piece rather than per passage, and is not wired into any rank. `TECHNIQUE_TAGS` exist only at piece level | library/transfer.ts, schema.ts | A pianist who learns 10 Alberti-bass sonatinas shows nothing in Solo piano |
| W8 | **First-contact data is thrown away.** The probe stage (stage 1, a wait-mode pass per chunk) is "data only". It is the one natural sight-reading take of a piece, but it is untimed and is preceded by the listen of stage 0 | stages.ts | Free reading evidence is lost, and the evidence it could give is biased by the listen |
| W9 | **Reading supply runs out off piano** (SM §5.3 table: `g-reading` from day 1 at level 2, `b-read` at day 24, `d-read` at days 4–23) | SPEC-SKILL-MAP §5.3 | A fresh-only rule (W1's fix) would starve those courses unless the library adds supply (§3.2) |

---

## R. Research basis

### R.1 How graded exams separate pieces from reading

| Board | Prepared pieces | Sight-reading | What this spec takes from it |
|---|---|---|---|
| **ABRSM Practical Grades, piano 2025–2026** [V] | 3 pieces, one from each list: **A** "generally faster moving and require technical agility", **B** "more lyrical and invite expressive playing", **C** "a wide variety of musical traditions, styles and characters". 30 marks each = 60 % of 150. Pass 100, Merit 120, Distinction 130. No pass per section needed. Marking by "pitch, time, tone, shape and performance". **Memory: "No extra marks are directly awarded for playing from memory."** Hand stretch: candidates "may occasionally adapt the music by 'spreading' chords or omitting notes at wide stretches". Editorial ornament realisations "do not need to be strictly observed". Repeats are not played except da capo / dal segno (or very short ones) | 21 marks (14 %). "A short unaccompanied piece that they have not seen before", half a minute to look and try out. A cumulative parameter table per grade: length (Initial 4 bars … Grade 8 c. 1 page), time signatures (2/4, 3/4, 4/4 → 3/8, 6/8 → 9/8, 5/8, 5/4 → 7/8, 7/4, 12/8), keys (C, D minor → … E, A♭ majors, F♯, C minors at G5 → B, D♭ majors at G8), hand position (5-finger, each hand separately → hands together at G2 → outside 5-finger position at G3), features (occasional accidentals, ties, 2-note chords G3, chromatic notes G4, syncopation G5, triplets / clef changes / pedal G6, tempo changes / 8va G7, 3-part chords / spread chords / simple ornaments G8). Marking: "Fluent, rhythmically accurate · Accurate notes/pitch/key · Musical detail" (Distinction), "Adequate tempo, usually steady pulse · Mainly correct rhythm · Largely correct notes" (Merit) | Lists A/B/C → the **character condition** (§2.6). The sight-reading table → the **reading tier table** (§3.3). The ABRSM sight criteria put **continuity and pulse before notes** → the reading "clean" rule (§3.4). Memory is optional (§2.8). Spread chords are allowed (§2.8). Ornament realisations are free (§2.8) |
| **Trinity College London, piano** [V2] | 3 pieces × 22 marks = 66 of 100. Technical work 14 | Supporting tests 20 marks in total. Sight reading is optional up to Grade 5 and compulsory from Grade 6. Pass / merit / distinction cut-offs were **not verified** | Another board that puts about 60 % of the weight on pieces |
| **RCM Certificate Program (Canada)** [V2 structure, M details] | Repertoire from lists plus **études under Technical Requirements** (technique learned through études). Out of 100, pass 60 (secondary source). Memory marks exist on some instruments; the piano rule was **not verified** | Sight reading is a separate component | Études count as technique → §2.9 (technique credited through pieces) |
| **Henle difficulty levels** [V] | Nine levels in three groups: 1–3 easy, 4–6 medium, 7–9 difficult. Developed by Rolf Koenen. Level 1 is playable after about a year of good instruction; level 9 is for the few works that combine "exceeding structural complexity with extreme technical demands". Examples: Notebook for Anna Magdalena Bach at 1; WTC I Prelude in C at 2; Beethoven op. 81a at 8; Schumann Toccata op. 7 at 9. Levels 1–6 are roughly UK Grades 1–8 and 7–9 roughly diploma (secondary blog) [V2] | — | Henle labels are **the best external anchor** for the piece model (§2.3). They are also the labels of the CIPI dataset (652 pieces, restricted access) [V] |

**What exams do NOT do, and why we must:** an exam grades one performance on one day. It has no notion of a piece
learned at 70 % tempo, of decay, or of reading measured continuously. Exams are the anchor for *what a level means*.
How the evidence accumulates is our own design, and it is marked [J] where it is ours.

### R.2 Sight-reading research

| Claim | Source | Grade |
|---|---|---|
| Sight-reading correlates with many variables. A meta-analysis of 92 correlational studies | Mishra 2014, *JRME* 61, doi 10.1177/0022429413508585. The effect sizes per variable were **not** read this session | [V] existence |
| Predictors of expert sight-reading: psychomotor speed, sight-reading expertise acquired early, mental speed and auditory imagery (inner hearing). Working memory has a complex role | Kopiez & Lee 2006 (dynamic model); Kopiez & Lee 2008, *Music Education Research* 10(1):41–62 | [V2] |
| **Accumulated volume of the specific activity predicts it**: accompanying experience (r ≈ .63) and hours of sight-reading practice (r ≈ .48) | Lehmann & Ericsson 1996, *Psychomusicology* 15:1–29, the r values as quoted in a meta-analysis | [V2] |
| Deliberate practice explained about half of the variance in piano sight-reading. Working memory capacity added more on top | Meinz & Hambrick 2010, *Psychological Science* | [V2] |
| Eye-hand span is about **1 s in time** at every skill level. Professionals are more consistent. Span in notes grows with skill | Furneaux & Land 1999, *Proc. R. Soc. B* 266:2435–2440 | [V] |
| Performance skill is made of five distinct types: rehearsed performance, sight-reading, playing by ear, playing from memory, improvising | McPherson 1995, *Psychology of Music*; McPherson, Bailey & Sinclair 1997, *JRME* (path model) | [V] existence; the size of the correlations [M] |

**Consequences for the design.**
- Sight-reading is a **skill of its own** that grows with **volume of fresh reading** (Lehmann & Ericsson). It must be
  measured on fresh material only, and it needs supply.
- The claim "largely separate from performance skill" rests on McPherson's distinct types and on task-specific
  predictors. The papers report the types as *correlated*, not independent [M]. So Reading and Repertoire are separate
  areas, and neither borrows rank from the other.
- The eye-hand span result says a reader looks about 1 s ahead. So "notes read per second" is a natural reading-load
  unit, and a slower tempo lowers the reading load (§3.3). This is my inference, not a finding of the paper [J].

### R.3 Retention, decay and maintenance

| Claim | Source | Grade |
|---|---|---|
| Skill loss grows with nonuse, from d ≈ −0.01 right after training to −1.4 after more than a year. **Overlearning is the strongest protector** | Arthur, Bennett, Stanush & McNelly 1998, *Human Performance* (meta-analysis, 53 articles) | [V] abstract |
| Procedural skills: about half of the initial gains are lost after ~6.5 months (accuracy), ~13 months (speed) and ~11 months (mixed measures) | "Procedural skill retention and decay: a meta-analytic review", *Psychological Bulletin* 2025, 151(6):696–736 (Tatel et al.) | [V2] |
| A concert pianist's memory of a Bach Presto held up over about two years. Recall was best at performance cues | Chaffin & Imreh 2002, *Psychological Science* 13(4) | [M] |
| Spaced review with stability grows on success (FSRS family) | already in tempoEstimate.ts (R = (1 + 19/81·Δ/S)^−0.5) | built |

**Consequence:** a learned piece loses accuracy before speed (Psych. Bull. 2025). So the refresh check is a **cold run
judged on accuracy and continuity**, not on tempo. The 8-week default (D7) is well inside the half-life [J].

### R.4 What "a piece is learned" means measurably

| Criterion | Basis | Measured from |
|---|---|---|
| Notes right | ABRSM "pitch"; Duke, Simmons & Cash 2009 (*JRME* 56:310–321, correct repetitions predict quality) | `acc`, `be` per bar (judge.ts) |
| Rhythm and tempo stability | ABRSM "time" | judge.ts timing tolerances; for flexible pieces rubato.ts residual jitter |
| Continuity (no stops) | ABRSM Merit "sustained"; sight criteria "fluent" | `stopped`, restarts, recovery.ts |
| Cold run on a separate day | spacing (Simmons & Duke 2006 [M]); retention §R.3 | the day's first take (tempoEstimate's cold take) |
| Dynamics and articulation | ABRSM "tone, shape" | MIDI velocity, durations, CC64 (the music layer) |
| Memory (optional) | ABRSM gives no marks for it [V] | stage 8, score hidden |

### R.5 Competitors (features only; nothing copied)

| App | What it measures |
|---|---|
| **Piano Marvel SASR** [V vendor pages] | An adaptive test over thousands of excerpts in **90 levels**, 10–15 minutes. The excerpt difficulty was calibrated from strong readers' scores. Each test gives a score and a progress chart (vendor: the average non-piano-major college student scored 429, Oct 2022). The public sample uses a self-rating (Easy / Manageable / Difficult / Impossible). The scoring formula is not published |
| **Yousician** [V2 reviews, support pages] | Points for correct notes in a row → 3 stars (+ gold). Practice vs Play mode. Auto-adjust speed on songs. Missions on one "master level" since the 2021 syllabus. Leaderboards. No sight-reading measure found |
| **Flowkey** [V store page] | Wait mode, hands separate, loop and slow motion, microphone or MIDI. No published level measure |
| **Simply Piano** | Scoring and reading features **not verified this session**. Earlier research said "step-based songs, mic detection" [M] |
| **Tonestro** (wind instruments) [V store listing] | Microphone feedback on pitch, rhythm and intonation. Scales and études "to improve … sight reading". No graded reading levels found |

**The white space:** no app found measures *repertoire as a level* (breadth, the hardest piece learned, kept up) with
credit at the reached tempo, or keeps a continuous reading level from fresh first-contact takes inside normal practice.
SASR is a separate test, not continuous evidence. This rests on a negative search [M].

### R.6 Technique and pieces in pedagogy

- **ABRSM List A** is defined by technical agility [V]. The board picks pieces *for* their technique.
- **RCM** puts études inside Technical Requirements [V2]. The études of Czerny and Burgmüller are named after their
  figure, and the library already tags them (`TECHNIQUE_TAGS`, `TAG_FAMILY`).
- Graded teaching guides list technical issues per piece. Magrath, *The Pianist's Guide to Standard Teaching and
  Performance Literature* (Alfred, 2003), grades pieces 1–10 with technical notes [M].
- Automatic score difficulty research uses figure-level features such as playing speed, fingering, hand displacement,
  polyphony, irregular rhythm and accidentals: Sébastien et al. 2012, ISMIR "Score Analyzer" [M]; Ramoneda et al. 2024,
  *Expert Systems with Applications* 238:121776 (CIPI) [V]. **The best CIPI model reached 39.5 % balanced accuracy over
  the 9 Henle levels** [V]. Automatic difficulty is uncertain to about ±1 level, so it is shown as "≈" and discounted
  until confirmed (§2.10).

---

## 1. Definitions

| Term | Definition |
|---|---|
| **Prepared repertoire** | Music the learner has worked on: takes after the first contact with that passage. Measured as *what is learned, how hard, how broad, how well kept* |
| **Sight-reading** | Playing notation at **first contact**: the first timed or untimed take of material whose fingerprint (SPEC-PROGRESS-MODEL §3A.1 key-relative fingerprint, `channelSeen`) was never taken, never heard as a demo or listen, never shown in a wait-mode probe before. Any tempo the learner chooses |
| **Prepared reading** | How fluently the learner reads *while* learning: probe accuracy, takes to the first clean take (`ItemState.acq`), errors of reading kinds (wrong octave, missed accidental). It feeds the **learner rate** and diagnostic feedback, **never a level** |
| **Quick study** | Fresh material with a short look (30 s), then one take. It is a Sight-reading tier type (SM D9, `k-read-10`, `-15`) |
| **Piece key** | `pieceKey` = the `StoredPiece.id` (a library item's `libId` when present, else the upload's id). Never a new id for an existing piece |
| **Section** | A score section (`PlanState.sections`) or a movement (its own library item) |
| **u** | The reached clean tempo as a share of the piece's target: u = tempo / target |

**The take classifier (one function, `takeRole`):**
- `first-contact` → Reading, through `channelLog`.
- `prepared` → Repertoire (and transfer, §2.9).
- `memory` → the memory mark.
- `performance` → a performance run.

A take has exactly one role. The judge runs once, and the role decides where the result goes.

---

## 2. The repertoire measure

### 2.1 The evidence model (from data we already store)

Per take, the plan log (`RepLog`) already has: `at`, `chunk`, `tempo`, `acc`, `clean`, the worst `bar`, and `be`
(errors per bar). The plan has: `fullRuns` (days), `trouble`, `maint`, `bps` (per-bar `TempoEst` μ, v, S, R),
`sections`, `phraseEnds`. The session store has `SummaryTake` with `src`, `kind`, `durMs`.

Missing per take (§5): `cold` (first take of the piece that day), `stops`, `restarts`, `fc` (first contact), and `u`.
All of these can be derived at take time from data the screen already has.

**Per bar**: the in-context clean-tempo estimate from bps.ts (μ_b in log units of the target, lower bound L_b = μ_b −
z√v_b). **Per passage** (a section or the whole piece): its weakest bar (min over bars, tempoEstimate §6.6 item 5).

**The reached clean tempo of a passage**: u_P = exp(min_b μ_b) on the evidence of **full-passage clean continuous
runs** only. A bar's estimate alone (from loops) never makes a passage learned. The estimate picks the tempo to credit;
the runs prove it.

### 2.2 Difficulty as a function of tempo (owner correction 2026-12-08)

The difficulty of a passage P at tempo share u:

```
D_P(u) = 700 + Σ_k  w_k · φ_k(P) · g_k(u)   +   T_P(u)
         └ tempo-free components ┘            └ tempo-dependent ┘
```

The scale is the app's 700–1900, where grade G ↔ 700 + 90·G (levelPlacement.ts). The credited level is
L(u) = (D_P(u) − 700) / 90 (§2.4 anchors it).

**Tempo-free components** (k). Each is demonstrated by a slow but clean, continuous, *timed* take above its floor.

| k | What it measures (features from the score) | Floor f_k (share of target) | Why this floor [J] |
|---|---|---|---|
| `shape` | stretches, chord size per hand, simultaneous notes per hand, black-key thumb / 5th (the v2 `PW` terms, with stretch given a weight again) | 0.30 | a chord shape placed in time is shown at any playing tempo |
| `read` | key signature size, accidentals per bar, ledger lines, clef changes, tuplets, syncopation density | 0.30 | in a *prepared* take reading load is a learning cost, so it carries a low weight here (§2.3); Reading credits it fully (§3) |
| `poly` | number of independent voices, held notes against moving notes in one hand, voice crossings | 0.35 | voices are heard as lines only when they move in time |
| `voice` | melody over accompaniment in one hand, top voice in chords (needs MIDI velocity) | 0.35 | the same, plus velocity data |
| `hands` | hand independence (onset divergence), cross-rhythm (3:2, 4:3), contrary motion | 0.45 | a cross-rhythm far below half tempo is counted subdivision, not a rhythm |

g_k(u) = 0 below the floor, then a smoothstep ramp over 0.15 of the target to 1. One absolute safety floor binds only
for very slow material: the passage's median gap between onsets must be ≤ 2.0 s (a longer gap is note-finding, not
playing) [J]. So the floor used is f*_k = max(f_k, the u at which the median gap is 2.0 s), **capped at 0.75** (a
largo still credits from 75 %). Wait-mode (untimed)
takes credit no tempo-free component, because they show the notes, not the playing.

**Tempo-dependent components.** They rise continuously with the clean tempo. They have no floor of their own, but no
credit exists before the passage reaches the lowest floor as a whole (§2.4).

| Term | Feature | Curve |
|---|---|---|
| `runs` | stepwise onsets per second in one hand (scale runs, passagework) | the v2 tempo curve T = amp·m̂^0.75·r²/(1 + r²), r = nps / NPS_REF |
| `rep` | repeated notes per second, one finger or alternating | the same, its own amp |
| `orn` | notes per second inside written-out ornaments (trills, turns, mordents) | the same |
| `leap` | leaps ≥ an octave per second within a hand | linear in leaps/s, saturating at 2/s |

**The shape of the curve:**
- At u below the lowest floor: no credit.
- From the floors up, the tempo-free parts come in over 15 % of the target. So a slow, clean, continuous take of a
  chorale earns nearly all of its difficulty.
- The tempo-dependent part grows like r²/(1 + r²): slowly at first, steepest near the reference speed, then
  saturating. So a velocity étude loses most at half tempo (worked example, §2.4).

**Passage aggregation.** The piece's difficulty is the **80th percentile** of the D over 4-bar windows (hop 2 bars). A
piece is as hard as its hard passages, but one freak bar does not define it [J]. For partial learning (§2.5) it is
computed over the learned sections only.

### 2.3 The piece model (v3) and its calibration

**Measured this session** (scratch harness, `difficultyOf` v2 applied to 4-bar windows of every piano library
MusicXML; target = the record's tempo):

| Library level | n | median v2 grade at target | median D0 (tempo-free) | median T at target |
|---|---|---|---|---|
| 0 | 16 | 3 | 975 | 11 |
| 1 | 42 | 6 | 1168 | 60 |
| 2 | 38 | 7 | 1218 | 82 |
| 3 | 26 | 7 | 1229 | 113 |
| 4 | 16 | 7 | 1234 | 123 |
| 5 | 24 | 6 | 1208 | 115 |
| 6 | 28 | 7 | 1263 | 127 |
| 7 | 32 | 8 | 1289 | 123 |
| 8 | 52 | 8 | 1319 | 110 |

Overall: Spearman ρ(level, D) = 0.62 (tempo-free D0: 0.67); mean |error| 2.63 grades; within ±1 grade 37 %; bias +2.49.

**Why v2 fails on pieces:**
- `hands`: handsIndep is 0.93 on a plain Czerny op. 821 accompaniment. Rhythmic difference is read as independence.
- The piano `chords` term sits at its 250 cap on a four-part chorale.
- `length` saturates at about 24 effective notes.
- `nct` has no chord context in pieces, so it is measured against the key.

v2 was fitted on 1–4-bar drill phrases (its own comment: ρ 0.84 against 72 grade-cited drill levels). **v2 stays as it
is for phrases.** Pieces get `pieceDifficulty` (v3, `PIECE_DIFF_V = 3`):
- the components of §2.2 as new features (voice count; per-hand chord-shape cost with stretch; a real
  hand-independence measure from onset divergence *and* contour independence; reading load; the four rate terms);
- the v2 material terms kept where they are hand-local (density, leaps, range, chromatic);
- weights fitted by the same coordinate search as v2, against **verified labels only**.

**Calibration set** (in priority order):
1. Henle levels of pieces Henle publishes (piano), converted Henle → app level with an audited table. The secondary
   source says Henle 1–6 ≈ UK grades 1–8; the conversion is built on the pieces in both sets, not assumed.
2. ABRSM / Trinity / RCM syllabus listings: the grade the board lists the piece at. The listing year is stored.
3. The owner's level, with a reason (`levelSource.kind = 'owner'`).

Library records whose `levelBasis` says "hint" or "unverified" are **not** in the fit; they are the hold-out to
check. The fit targets [J]:
- Spearman ≥ 0.80 on verified labels;
- within ±1 level ≥ 70 %;
- |bias| ≤ 0.3.

The CIPI state of the art (39.5 % balanced accuracy exact, 9 classes) says exact agreement will stay low. The
target is ±1. If the fit misses, the model still supplies **Δ(u)**, the tempo drop (§2.4), which needs only the
*ratio* of tempo-free to tempo-dependent parts. The level itself then comes from the verified label.

### 2.4 The credited level of a piece at a tempo

```
L_cred(u) = L*  − ( D_P(1) − D_P(u) ) / 90          when the piece has a verified label L*
L_cred(u) = round( (D_P(u) − 700) / 90 ) − δ       otherwise (δ = 0.5 for a model-only estimate, 0 when a teacher confirms; §2.10)
tier      = clamp( round(L_cred(u)), 0, 8 )          (round, as gradeOf)
```

- **No credit below the lowest floor**, and none from untimed takes. The piece shows "learning" (never 0).
- **Amendment 2026-12-21 (owner, rule B): the credit at u is read through the run's score, accuracy x tempo share** (the amendment near the end of this spec).
- **A rise in u raises the tier** (high-water `tierHW`, §5).
- **A drop never lowers it** (P1).

**Worked example.** These numbers are illustrative v3 components (the fit will move them). The v2 columns are the
measured values.

| Piece (library) | Label | Components at target (points) | Tempo | u | Tempo-free credited | T(u) | D(u) | **Credited level** | Evidence that gives it |
|---|---|---|---|---|---|---|---|---|---|
| **A. Burgmüller, Arabesque op. 100/2** (easy, fast; staccato 16ths at ♩152). v2 measured: D 1120 / 1157 / 1196 at 50 / 75 / 100 % | L2 (hint) | read 10, shape 20, hands 30; T(1) = 120 (one-hand 16ths ≈ 10 nps, r ≈ 1.45) | ♩76 | 0.50 | read + shape full (floor 0.30, full at 0.45) → 30; hands g = 0.26 (floor 0.45, full at 0.60) → 8 | 60 (r 0.72 → 0.34 / 0.68 of T(1)) | 798 | **1** (1.09) | 2 clean continuous full runs at ♩≥ 76 on 2 days, one cold |
| | | | ♩114 | 0.75 | all 60 | 95 | 855 | **2** (1.72) | the same at ♩≥ 114 |
| | | | ♩152 | 1.00 | 60 | 120 | 880 | **2** | the same at ♩152 |
| **B. Bach chorale BWV 269 (bach-chorale-001)** (slow, polyphonic, four parts) v2: 1204 / 1218 / 1236 | L3 (hint "ABRSM 3–5, unverified") | poly 120, shape 70, voice 30, read 25; T(1) = 25 (≈ 1.7 nps) | ♩50 | 0.50 | all components past their floors (shape / read 0.30 → full at 0.45; poly / voice 0.35 → full at 0.50) → 245 | 6 | 951 | **3** (2.79) | the same run rule; voicing is credited only with MIDI velocity: on a keyboard that sends no velocity its 30 points are left out, giving 2.46, credited 2 |
| | | | ♩75 | 0.75 | 245 | 14 | 959 | **3** (2.88) | |
| | | | ♩100 | 1.00 | 245 | 25 | 970 | **3** | |
| **C. Bach Invention 6 in E (bach-invention-06)** (reading-heavy: 4 sharps, double sharps in bars 30 and 32, syncopated RH over steady LH) v2: 1421 / 1485 / 1535 | L6 (hint) | poly 150, hands 120, read 90, shape 30; T(1) = 150 | 0.50 | 0.50 | hands g = 0.26 → 31; the rest full → 301 | 57 | 1058 | **4** (3.98) | runs as above. **Reading** is separate: its first-contact probe at, say, 40 % feeds Reading at the excerpt's reading tier × the notes-per-second factor (§3.3), whether or not it is ever learned |
| | | | 0.75 | 0.75 | 390 | 104 | 1194 | **5** (5.49) | |
| | | | 1.00 | 1.00 | 390 | 150 | 1240 | **6** | |

**Reading the table:**
- **A** loses a level at half tempo: its difficulty *is* its speed.
- **B** keeps its level even at half tempo, which is the owner's case of a piece "technically hard even at half
  tempo".
- **C** loses two levels at half tempo but still counts at Level 4. That matches teaching practice, where a slow
  but secure Invention is real Level-4 work [J].

### 2.5 "A piece is learned" (D3) — per level

**Learned at u** (one rule, every course that has pieces):
- **(a) Runs.** 2 full-passage runs on 2 different local days at tempo ≥ u·target, each one clean (§2.5.1) and
  continuous (0 stops, ≤ 1 restart of ≤ 2 bars).
- **(b) Cold.** At least one of them is cold: the first take of that piece that day, ≥ 8 h after its last take.
- **(c) Not wait mode.** Wait mode is never a run.

The credited u is the lower of the two runs' tempos.

#### 2.5.1 Clean for a learned run, by level

The thresholds tighten with the level, like exam expectations.

| Level of the piece (L*) | Notes right | Timing | Continuity | Expression (§2.8) |
|---|---|---|---|---|
| 0–3 | ≥ 95 % (CLEAN_ACC today) | judge.ts tolerance | 0 stops | never required; a bonus mark only |
| 4–5 | ≥ 96 %, no bar under 85 % | the same, tighter near target (exists) | 0 stops, ≤ 1 recovered slip per 16 bars | the music layer where marked |
| 6–8 | ≥ 97 %, no bar under 90 % | the same | 0 stops, ≤ 1 recovered slip per 16 bars | the music layer where marked, plus voicing balance where `voicing` is tagged |

The 96 / 97 % values are [J]. Calibrate them against the owner's runs (§7.3).

**Exact terms (2026-12-08 amendment, the owner asked for every measured term to be defined):**
- **Stop**: a gap with no onset longer than 1 beat at the take's tempo, where the score has no rest or fermata.
- **Restart**: the learner plays a bar again that they already played in this take (jumps back ≤ 2 bars, otherwise
  the take is no longer continuous).
- **Recovered slip**: a wrong or missing note, or a hesitation under 1 beat, after which the next 2 beats are on time
  (judge tolerance) with no restart.
- **Notes right**: matched onsets / score onsets over the passage (chords note by note), extra notes subtracted at
  half weight, exactly as judge.ts scores a take today.
- **Bar accuracy**: the same ratio per bar, used for the "no bar under X %" columns.
- **Tempo of a run**: the median local beat tempo over the run (rubato-tagged pieces: over the whole take), so one
  hurried bar neither earns nor costs a tier.
- **Pass-rule alignment (D11, 2026-12-08)**: the drill rules approved today apply to pieces like this:
  cross-key retention does **not** apply (a piece has one key; a transposed piece is the same piece);
  the 120 % margin **does**: a cold run clean at ≥ 1.2 · u · target counts as both days for the tier of u (the
  lower tier), never for the higher tier it was played at.

**Partial learning.**
- A **section** (or movement) that meets (a)–(c) on its own is learned on its own. A movement is already its own
  library item.
- A piece with learned share λ = learned bars / all bars counts as one exercise when λ ≥ 0.5, at tier
  round(L_cred(u) − (1 − λ)). XP and Momentum are proportional to λ.
- The headline says "K. 545 I: 2 of 3 sections".

**Performance run** (a separate, higher bar, D5):
- one uninterrupted take from the first bar to the last;
- cold, cursor and bar highlight off if the learner chooses (shown, never required);
- no restarts, notes ≥ the level's threshold;
- the shown count-in only.

It earns the **"performed"** mark (✓✓). It is NOT a promotion round: Repertoire has none since owner 2026-12-18 (§4.2), and it is never needed for the
piece's own "learned".

**Memorisation** (optional, never a gate; ABRSM gives no marks for it [V]):
- the existing stage 8: cold, score hidden, 3 random cue starts clean, plus 1 full run;
- earns the "by heart" mark.

This **retires SM §7's "learned = the cold memory step"**.

### 2.6 The repertoire area level (D4)

**Same engine.** `axisRankStageA` with:

| Input | Repertoire value |
|---|---|
| `exercises` | the course's library pieces at their tier (verified label, else the model estimate) **plus** the learner's own pieces at their credited estimate. So \|E(t)\| ≈ 10 per level on piano and the min(3, \|E\|) rule needs 3 pieces |
| `passes` | one sticky record per learned piece: `{exerciseId: 'rep:' + pieceKey, tier: tierHW, key: tonic pc, at}` (tonic from `fifths` and the mode). **Merge by exerciseId keeping the max tier**, then the earliest `at` for that tier (`mergeRepPasses`, new; `mergePassRecords` keeps the earliest and would drop an upgrade) |
| keys union | ≥ min(2, …) distinct tonics, as on every axis: pieces in two keys |
| **character condition** (replaces the band step for this axis) | from T2: the pieces at tiers ≥ lo cover ≥ 2 of the classes **A agile** (tags velocity / scales / arpeggios / repeated-notes / trills), **B lyrical** (legato / voicing / rubato, `timing: 'flexible'`; with `staccato`, only legato / rubato make it B: review 2026-12-10), **C other** (a style or period other than the dominant one; standards and lead sheets count here). From T4, ≥ 2 periods or styles as well. Exams ask for lists A/B/C at every grade [V]; requiring them from T2 is [J] |
| promotion | none (owner 2026-12-18): the ready tier is the level at once (§4.2) |

**The repertoire ladder in one rule (worked: "Level 2 done").** The area stands at Level t when **all** hold:
1. **3 learned pieces credited at tier ≥ t** (§2.4–2.5). Not every library piece of the level: about 10 exist
   per level, and 3 is the min(3, |E(t)|) rule every axis uses. A piece credited at Level 4 also counts toward 2.
2. **In ≥ 2 different keys** (tonics), as on every axis.
3. **Character**: from Level 2, ≥ 2 of the classes A agile / B lyrical / C other style among those pieces;
   from Level 4 also ≥ 2 periods or styles.
(Former condition 4, a promotion round of one cold performance run, was removed by the owner on 2026-12-18: there is no round, §4.2.)
Conditions 1–3 make the tier "ready" and ready is the level. Nothing else enters (no minutes, no XP, no count of attempts).

The condition is generalised in axisRank.ts as `conditions: { id: 'band' | 'character'; ok; source }[]` (§4.1).
The bar names what is missing in one line: "Next: Level 3 · one lyrical piece".

**Counted in the course level?** Today `isCounted` excludes Repertoire (SM D3, "beside rank"). The exam boards put
60–66 % of the marks on pieces [V]. **Owner question Q1 (§8); the default is to count it** on piano and guitar from
the build of phase P2, and keep it beside rank on bass, drums and voice until each has a piece source.

**Guards that keep it honest:**
- Placement: a level-test repertoire rung still places nothing (unchanged). Repertoire is placed only by the
  learner's own learned pieces, or by a promotion run on a piece they bring.
- Uploads: a model-only estimate is discounted by δ = 0.5 (§2.10).
- A teacher override is a logged record (§2.10).

### 2.7 Maintenance and decay (D7)

| State | Rule | What the learner sees (one line) |
|---|---|---|
| `learning` | started, not learned | "Learning · bars 1–24 at ♩96" |
| `learned` | §2.5, within its maintenance window | "Learned at ♩132 · Level 4" |
| `kept` | learned and a clean cold run within the window | "Kept · last played cold 9 days ago" |
| `refresh` | no clean cold run for **max(8 weeks, the current maintenance gap MAINT_DAYS[step])**, or the piece's modelled retention R (bps per-bar, lower quartile) < **0.7** | "Ready for a refresh · about 5 min" |

**A refresh:**
- One cold run.
- Clean → `kept`. The maintenance step rises (coach.ts rules, unchanged). The run is a retention event for the
  learner rate (`<area>:ret`, already in rateEvents.ts).
- Not clean → the coach's review flow (weak bars first, built). The state stays `refresh` until a clean cold run.

**Never shown:**
- a falling level;
- "forgotten";
- a count of overdue pieces in red.

The headline counts `kept + learned`. Refresh pieces are listed as an invitation in Today ("2 pieces ready for a refresh").

**Basis:** accuracy decays before speed (Psych. Bull. 2025 [V2]), so the refresh check is judged on accuracy and
continuity at the learned tempo − 10 %. The 8 weeks and R 0.7 are [J], well inside the measured half-lives; calibrate
in §7.3.

### 2.8 Inside the one judge: expression, rubato, continuity, variants, hand span, noise

| Topic | Rule | Weight / gate |
|---|---|---|
| **Expression (MIDI)** | **Dynamics:** velocity normalised per device (below), compared by *contrast* between marked regions (p vs f, hairpin direction), never absolute. **Articulation:** legato overlap ≥ 0 ms and staccato length ≤ 60 % of the written value. **Pedal:** CC64 down / up against `Piece.pedal` spans (tolerance ½ beat). **Voicing balance:** the melody's median velocity minus the accompaniment's ≥ +8 normalised units where `voicing` is tagged | **only where the score marks it**; never a gate below Level 4 (fixes W6: stages.ts `fullRun: ready` becomes `ready \|\| L* < 4`); a "music" mark below 4 |
| **Rubato and style** | `timing: 'flexible'` (schema.ts) → rubato.ts: residual jitter around a smoothed local tempo (window ≈ 1 bar); a ritardando into a phrase end (`phraseEnds`) down to −30 % is not instability; the **reached tempo of a flexible run = the median local tempo**, not the minimum. Strict pieces: jitter around a steady tempo (judge.ts) | style flag per library piece; uploads default to strict, and a teacher can flip it |
| **Continuity and recovery** | stops (a gap > 1.5 × the expected inter-onset interval with no note), restarts (a jump back of ≥ 1 beat), recovery (recovery.ts: beats to 3 right onsets) are **a separate signal from accuracy**, stored per take (§5) | learned runs: 0 stops; Reading: the main criterion (§3.4) |
| **Edition and ornament variants** | a written ornament region (`Piece.ornaments`) accepts any alternation of its two notes, count within [½, 2] × written, starting on either note; turns and mordents in their common forms; **`variants`** per bar (alternative note sets from the record's edition notes, e.g. BWV 924's last bar) are accepted; repeats: a run with or without the non-da-capo repeats aligns to whichever expansion fits better (ABRSM's repeat rule [V]) | none of these are errors |
| **Hand span** | Setting `handSpan` = octave / 9th / 10th (12 / 14 / 16 semitones; default 9th). A chord whose span in one hand exceeds it accepts an arpeggiated onset (spread ≤ 150 ms) or one inner note omitted, **without penalty** (ABRSM permits spreading and omitting at wide stretches [V]) | none |
| **Device noise** | MIDI latency and jitter: the device calibration (device settings, per MIDI device) offsets onsets before judging. Velocity curves: per device, map velocity to its percentile over the learner's last 2 000 notes on that device, then compare contrasts only. Microphone piano takes make no note claims (summary.ts rule): they can count continuity and tempo, never a learned run | piano mic: list only, never rank; guitar pieces graded score-informed by mic (instrument.ts) count |
| **Transposition** | a piece or standard learned in a second key earns a "transposed" mark and adds that key to the keys union; it never raises the piece's tier | breadth only |

### 2.9 Technique inside repertoire (owner addition 2026-12-08)

#### (a) Tagging per passage

One detector, `passageFigures(piece)`, works per hand per bar span on `Piece.notes`. It is deterministic and has no
AI. It reuses the library's closed `TECHNIQUE_TAGS` list. Two tags are appended (ids are never changed):
`cross-rhythm` and `polyphony-hand`.

| Tag | Detection rule (from the notes) [J], checked by the library hand-tags |
|---|---|
| `scales` | ≥ 6 consecutive notes in one hand, stepwise (1–2 semitones), one direction, equal values |
| `arpeggios` | ≥ 4 consecutive chord tones in one hand, steps ≥ a 3rd, span > an octave |
| `broken-chords` | as arpeggios, span ≤ an octave, the pattern repeats |
| `alberti` | the LH pattern low–high–middle–high over one triad, equal values, ≥ 2 beats |
| `octaves` | simultaneous notes 12 semitones apart in one hand, ≥ 3 in a row |
| `double-notes` | parallel 3rds / 6ths (3–4 or 8–9 semitones) in one hand, ≥ 3 in a row |
| `trills`, `ornaments` | `Piece.ornaments`, or alternation of two neighbouring notes ≥ 4 times at ≥ 6 nps |
| `repeated-notes` | the same pitch ≥ 3 times in one hand at ≥ 4 nps |
| `leaps` | a skip ≥ 9 semitones within a hand with an inter-onset interval ≤ 1 beat |
| `hand-crossing` | an LH note above the RH's lowest current note, or the reverse |
| `voicing` | a melody in one hand together with accompaniment in the same hand (top voice longer or accented), or chords whose top voice carries the slur |
| `independence`, `cross-rhythm` | onset divergence between the hands ≥ 0.5 (and contour independence); a 3:2 or 4:3 grouping across the hands |
| `polyphony-hand`, `held-notes` | a held note under moving notes in the same hand |

Each detection gives `{from, to, hand, tag, nps (at target), key (local tonic), conf}`.

**Library essentials get hand-checked `techSpans`** (owner or reviewer, dated). These override the detector where
both exist, and they are the detector's test fixtures. The piece-level `technique[]` stays as the library filter.

#### (b) Feeding the areas: one model, weighted, no double counting

**Tag → family → axis**, by the drills' own homes (SM §3 primary axes, `TAG_FAMILY` extended). Never a new area.

| Tag | Family that trains it | Axis / sub-area |
|---|---|---|
| scales | `scales` | Technique / scales |
| arpeggios, broken-chords | `arpeggios` | Technique / arpeggios |
| alberti | `accomp` (Alberti bass level, generate.ts:7608) | Solo piano |
| trills, ornaments, repeated-notes, five-finger | `fingers` | Technique / independence |
| octaves, leaps, double-notes, hand-crossing | `advanced` | Technique / independence |
| independence, cross-rhythm, polyphony-hand, counterpoint | `k-indep` | Technique / independence |
| voicing, dynamics, pedal | `control`, `k-pedal` | Touch (with MIDI only, SM §5.2) |
| guitar: slurs, shifts, barre, campanella, rest-stroke | `g-legato`, `g-fretting`, `g-chords`, `g-fingerstyle` | Technique sub-areas / Harmony per SM A.1 |

**The evidence.** A **clean passage inside a clean continuous run** (or section run) that played the tagged span at
≥ its credited tempo gives one **transfer record** `{exerciseId: 'xfer:' + family + ':' + tier, tier, key, at, src:
'piece', transfer: true}`:
- **Tier** comes from the passage's rate on the same tables the drills use: the highest tier t whose
  `rungTargetNps(t, inst)` ≤ the played nps for rate tags (scales, arpeggios, alberti, repeated notes, trills).
- Shape tags (octaves, double notes, independence, voicing) use the passage's `pieceDifficulty` window tier at the
  played tempo.

**Weighting and double counting:**
- **One cell per family per tier** (not per piece, not per bar). Ten Alberti sonatinas give one Solo piano exercise per
  tier.
- **Never the only exercise at a tier** (the `atT` check needs a drill or a second family; transfer forms are "alone
  never rank", as SM already says for transfer forms).
- In current form and Stage B, a transfer record counts **0.5** of a drill pass, because context differs from an
  isolated drill and runs are in context [J]. The bps prior ρ = 0.92 (in-context ÷ isolated) already holds this
  difference for tempo.
- The take feeds Repertoire (the piece), the transfer cell, and Time (timing only, as repertoire families already do).
  Nothing else.

This **extends `transfer.ts`** from études-per-piece to passages-per-family. It does not add a second path.

#### (c) The reverse direction: piece errors suggest drills (spot-fix linked to drills)

When a tagged span overlaps ≥ 2 trouble bars (the coach's trouble memory: ≥ 2 days, < 3 cleans since), or a visit
fails twice on it:
- the selection engine gets a **candidate**: that family's level at the passage's tier, in the passage's local key,
  starting at 0.8 × the passage nps;
- `need` is boosted through the one engine's `needOf`;
- the candidate is offered in mode `'plan'`, never forced.

The summary line: "Bars 12–15 (Alberti bass) slipped: 3 minutes of Alberti in G?" A clean run of the span afterwards
closes the link.

#### (d) Breadth credit

A transfer record counts in the breadth rule (`have`, keys union) on its axis like any exercise, within the limits of
(b). A learner who meets octaves in a Chopin waltz has one Technique exercise for the octave tier from it, and needs a
drill or a second family to fill the rest.

### 2.10 Teacher and self-uploaded pieces

| Source | Level | Counts toward Repertoire |
|---|---|---|
| library, verified label | L* | fully |
| library, hint label | the label until verified, **with δ = 0.5** (round(L − 0.5)) | yes, discounted |
| teacher score (`toneturn_teacher_scores`) with a level | the teacher's level, logged with a reason | fully |
| teacher or self upload without a level | `pieceDifficulty` estimate, shown "≈ Level N" with the "Why?" list; δ = 0.5 | yes, discounted until a teacher confirms |
| a teacher-assigned **section** (`assigned.from/to`) | the section's own windows | as a section (§2.5 partial) |

**Teacher confirm or override:**
- `teacher: {tier?, learned?, reason, by, at}` on the plan.
- The pass record carries `src: 'teacher'`.
- The override is shown to the student ("Confirmed by your teacher").
- It is logged and can be undone, and it never deletes the measured evidence.
- **Self-assessment** (a piano microphone take, an acoustic piano without MIDI) adds to the list, never to the
  level.

### 2.11 Lead sheets and standards

Realising a lead sheet is a different skill from playing a written piece. It is already measured as content on Comping
and Harmony (the tuneLadder steps, `k-tune`, and the chart drills).

As **repertoire**, a standard is **learned** when its head (melody) and one realisation (melody + chords, or comping
behind the head) are both clean at the tune's tempo on 2 days, one cold, in its lead-sheet key. Its tier is the head
difficulty card (SPEC-HOLISTIC-2 §8.2) or the realisation's tuneLadder step tier, whichever is lower. It belongs to
character class C. The "first standard" goal (repGoal) reads this state and no longer reads the 80 % share.

A standard in a second key is a transposition mark (§2.8). The comping takes still feed Comping as before; the
repertoire record adds no Comping credit (no double counting).

### 2.12 My Songs

Own recordings are measured only as far as the honesty line allows (SPEC-MY-SONG: timing + notes, timing only, or
nothing). A song is a repertoire **list item** (`kind: 'song'`, `card: null`) with learning / learned by the same run
rule on its sections. It is **never in the level** (no verifiable tier). It counts in the "N pieces" headline and in
XP / Momentum.

### 2.13 What Repertoire feeds (everything connects)

| Feed | Rule |
|---|---|
| **XP** | per measured take (unchanged); **completion bonus** at learned = `completionBonus(D0)` of the piece model at the credited tier; performance run +50 % of it once per piece per tier; refresh run 1× base |
| **Leagues** | through XP (one weekly league, per-course breakdown); no separate repertoire league |
| **Level test** | repertoire rungs place nothing (unchanged); a promotion run on a piece the learner brings is the only placement path (§2.6) |
| **Daily workout** | DA add-on `pieces` / `rep-review` (3 min) becomes: a due **refresh** first, else the BPS highest-need segment of the current piece; the Reading dose is separate (§3) |
| **Path** | repertoire steps: `secured` = learned at u ≥ the step's stated share (default 0.8) on 2 days (PM §5.1 row, rephrased to D3) |
| **Skill map** | the Repertoire row with a level (§6); the transfer records appear under "What fed this axis" on Technique, Solo piano and Touch |
| **Badges** | SPEC-BADGES F13 / R01 / R02 read the one state (`repStateOf`) |
| **Streak** | any measured take, as today |

---

## 3. The reading measure

### 3.1 The unseen-material protocol

A **first-contact take** is graded once. **No repeat of that material ever counts again** for Reading. Its later
takes are prepared and feed Repertoire or drills.

- **Fresh** = a fingerprint never seen, by the existing §3A.1 key-relative rule (`channelSeen`; R3: a transposed
  repeat is not fresh).
- **Forfeits** (R5, extended):
  - a demo or listen of the same notes before the take;
  - a wait-mode probe of the same bars;
  - **the piece coach's stage 0 "listen"** (fixes W8: when the piece is new, the meet screen offers "Read it first"
    as the first button; listening first is allowed and costs only the reading credit);
  - a void or Show me (exists).
- **The look**: the learner may look at it before playing, up to the tier's look time (30 s, as ABRSM [V];
  quick-study tiers have their own).

**Sources of first-contact takes** (all through the one `channelLog`):
1. **Generated excerpts** of the Reading families (`k-read`, `g-reading`, `b-read`, `d-read`, `v-sight`), salted
   daily (the existing C6 seed).
2. **Library excerpts**: 4–16-bar windows of library pieces the learner has never opened, chosen by reading tier
   (§3.3). The library has 280 piano and about 130 guitar files: a large, real, never-ending supply (fixes W9's
   piano / guitar part).
3. **The first take of each chunk of a new piece** in the probe stage, when not forfeited (D1). Untimed probes count
   for the notes-and-continuity part only, at the untimed reading factor (§3.3).
4. **Secondary pool** (SM §3.0): a fresh `page-sight` take of a novel item of another family (a chart at sight, a
   new head).

### 3.2 Supply per course

| Course | Generated | Library / other | Gap |
|---|---|---|---|
| Piano | `k-read` 1–15 (salted) | 280 library files | none |
| Guitar | `g-reading` (needs the salt, SM C5) | ≈ 130 guitar library files; tab and staff | the salt |
| Bass | `b-read` melody kinds | none yet | the chart generator (SM C5b) |
| Drums | `d-read`, `d-notation` | none | the salt and `d-read-5`'s throw (SM) |
| Voice | `v-sight` L1–L6 (salted) | library melodies (top voice of chorales: real, PD) | the lead-sheet melody generator (SM C9) |

### 3.3 Reading level and its tiers

The **reading tier of an excerpt** comes from a table built on the ABRSM sight-reading parameters [V] (Level L ≈ the
grade, Initial = Level 0). Each column is a dimension. The excerpt's tier is the **max** over its dimensions, because
the hardest feature is what a reader must manage.

| Tier | Range / position | Rhythm values and metre | Keys | Hands | Density / texture | Length |
|---|---|---|---|---|---|---|
| 0 | 5-finger, tonic–dominant | half, quarter, 8th pairs; 4/4, 2/4 | C, D minor | each hand separately | one line | 4 bars |
| 1 | any 5-finger position | dotted half, 8ths, rests; 3/4; slurs, accents | G, F, A minor | separately | one line | 4–6 |
| 2 | — | whole, dotted quarter–8th; ties | D, E minor, G minor | **together** | melody over held notes | 6–8 |
| 3 | outside 5-finger position | simple 16ths; 3/8 | A, B♭, E♭, B minor | together | 2-note chords in a hand | up to 8 |
| 4 | — | anacrusis, chromatic notes, pause; 6/8 | — | together | melody over a moving bass | c. 8 |
| 5 | — | simple syncopation | E, A♭, F♯ minor, C minor | together | 4-part chords (≤ 2 notes a hand) | 8–12 |
| 6 | clef changes | triplets; 9/8, 5/8, 5/4; pedal | C♯ minor, F minor | together | — | 12–16 |
| 7 | 8va | tempo changes; 7/8, 7/4 | — | together | — | 16–20 |
| 8 | — | 12/8; simple ornaments; spread chords | B, D♭ | together | 3-part chords in a hand | c. 1 page |

**The tempo factor (D6, owner correction).** Reading is measured at **any tempo the learner chooses**. The credited
reading tier of a first-contact take is:

```
R = tier(excerpt) − κ · log2( nps_ref(tier) / nps_read ),  clipped to [tier − 2, tier]
```

- κ = 1: each halving of the notes read per second below the tier's reference costs one tier.
- nps_read = onsets read per second (both hands, chords once).
- Untimed (wait-mode) first contact: R = tier − 2, notes and continuity only.
- **nps_ref(tier)**: the reference reading speed per tier, initially the median nps of the k-read tier items at their
  *start* tempo. It is then refitted from the two calibration accounts and the simulation (§7.3).
- Basis: the eye-hand span is about 1 s at every skill level [V], so reading load scales with notes per second. κ and
  nps_ref are [J].

**The reading pass** (the existing `READING_PASS` test, moved from `measure/sim/` to `measure/`): per tier t, over the
fresh attempts with R ≥ t, the posterior P(p ≥ 0.6) ≥ 0.95 with ≥ 8 attempts on ≥ 3 days (half-life 10 attempts,
the day-clustering design effect). One exercise per family per tier, plus the secondary pool, as SM §3.0. **The area
rank** is the same `axisRankStageA` over these reading passes. It **replaces** the item-tempo-pass derivation for the
Sight-reading axis (W1). `pianoReadingLevel` returns this area level (W2), and the cursor hint reads it.

### 3.4 Clean for a first-contact take

Exam sight criteria put continuity and pulse first [V]. A first-contact take is **clean** when all of these hold:
- **continuity**: 0 stops > 1 beat, ≤ 1 restart;
- **pulse**: the onset spread is within the judge's tolerance at the take's tempo (loose, as for an early ladder take);
- **notes ≥ 85 %**, with key-signature misses counted.

The take also stores a graded score p = 0.5·notes + 0.3·continuity + 0.2·rhythm (for current form and the teacher
view), but the pass uses the binary clean. These weights are [J].

### 3.5 Continuous evidence and the seen-material bias

| Situation | Counts for Reading? |
|---|---|
| a fresh generated or library excerpt, first take | yes |
| the same excerpt again (any key) | no: prepared |
| a piece's first chunk take after "Read it first" | yes (timed: full; untimed: R = tier − 2) |
| after listening, a demo, a wait-mode probe of the same bars | no |
| a fixed melody seen before (voice songs, licks, a heard demo) | no (R3c) |
| a fixed chart after ≥ 60 days (R3d) | yes, once |
| a memorised take (a repeat with the score hidden, or played without looking) | no: a repeat is never fresh, whatever the screen shows |

**Prepared reading fluency**: the probe accuracy, takes to the first clean take, and reading-kind errors (an
accidental missed, a wrong octave, a clef slip; judge.ts names them). These feed the **learner rate** (the acquisition
signal A, rateEvents.ts) and the diagnostic line ("You missed the F♯ in the key signature 4 times"). Never a level.

### 3.6 Per instrument

| Course | Reading measure | Notes |
|---|---|---|
| Piano | staff, both clefs, the §3.3 table | the reference |
| Guitar | **staff in positions** (1st → 2nd–5th → 7th and up, SM `g-reading`) is the Sight-reading level. **Tab reading** is shown as its own line "Tab reading", never in the level (owner Q8): tab tells where to put the fingers, not pitch reading | the library guitar files give staff and tab of the same music: only the first of the two views is fresh |
| Bass | bass clef in positions, then charts (Nashville, roadmaps, `b-read` 6–12): a chart's first contact is fresh once per shape (R3a) | the chart generator gap (§3.2) |
| Voice | **sight-singing**: pitch within the voice grader's cents band, rhythm on the pulse (SPEC-SUNG-TIME); the tier table uses range in steps / leaps instead of hand position; movable-do help is allowed and shown | Ear's Sight-reading area keeps its own `EAR_TIER` rows; one take counts for one course only (AUDIT-SKILL-MAP F7) |
| Drums | rhythm notation: subdivisions, rests, ties, limbs per staff (1 → 2 → 4 limbs), tuplets, odd metres, charts with kicks / fills | the e-kit over MIDI (owner's setup) |

### 3.7 Cursor and highlight settings

- The **cursor** helps *finding the place*; it does not read the notes. Reading credit is **unaffected** by cursor
  on or off, and so is the highlight opacity.
- The hint "try without the moving cursor" reads the **one** Reading area level (≥ 5), not `sectionRanks` (W2).
- A **performance run** offers cursor off (§2.5). It is a choice, never a requirement, and is recorded as a mark.

---

## 4. The shared engine

### 4.1 One rank function, one store

| Piece of the engine | Repertoire | Reading |
|---|---|---|
| Exercises | pieces at their tier (library + own) | one per Reading family per tier, plus the secondary pool |
| Pass record | `rep:<pieceKey>`, the learned tier, merged by max tier | `read:<family>:<tier>` when `READING_PASS` holds |
| Breadth | min(3, \|E\|) pieces, ≥ 2 keys, the character condition | min(3, \|E\|) families or pool, ≥ 2 keys |
| Conditions slot | `character` | none |
| Status / bar / statuses | `axisRankStageA` unchanged (never "0 of N", `barView` ≤ 92 %) | the same |
| High-water | `rankHW`, `shownHW` (never falls) | the same |

The one code change in axisRank.ts: the band step becomes a list of named conditions with the same semantics
(`bandAxis` → `conditions: [{id: 'band'}]`). Comping and Time keep theirs; Repertoire gets `character`. No other rank
code path is added. A grep guard test asserts that no other module derives a Repertoire or Reading level (§7.1).

### 4.2 The level structure: Repertoire is its tier test; Reading is ready, then a 2-minute promotion round

| Area | Ready | Promotion round (≤ 2 min, cold) | Pass |
|---|---|---|---|
| Repertoire | the tier test holds on practice evidence: 3 learned pieces (one clean run each) credited at ≥ t, in ≥ 2 keys, with the character condition | **none** (owner decision 2026-12-18: `roundKindOf` is null for Repertoire; `promote()` takes `noRound`) | ready is the level, at once, in the session the third piece is learned |
| Reading | `READING_PASS` holds at tier t | **3–4 unseen excerpts at tier t**, a 30 s look each (ABRSM style) | ≥ 3 of 4 clean (§3.4) |
| Failing a round | — | "Not this time: one more week of pieces at this level" (no zero, no loss); a retry after 3 days of practice | — |

Reading keeps the structure Ear has (ready → round), as the unified-engine rule asks. Repertoire does not: a learned piece is already one clean run of the whole piece at its credited tempo, so a second performance of it would only repeat the evidence (owner 2026-12-18). A level Repertoire rises to is celebrated by the one session-end moment every module shares (`ExitLevelUp`, SessionFrame exit).

### 4.3 Selection (one engine, two axes) and challenge without rank

- **Repertoire selection** is the spiral's third axis (bps.ts already is: segments of a piece). The *next piece* is
  chosen by `needOf` over the library at the area's next tier, filtered by the missing character class or key. **It
  rises with the credited u even when the rank lags**: a piece learned at 0.7 of Level 4 opens Level-4 pieces, so
  challenge rises without rank.
- **Reading selection**: the dose (`dose.sight`) picks fresh excerpts at the current tier and one tier above, 2:1 (the
  harness's "challenge rises" rule).
- **Learning rate**: it moves pacing only (paceKnobs: visit length, how soon units open, the climb), as today. The
  Reading dose length rises with the reading pace (more excerpts a day for a fast reader), never the pass bar. The
  rate of a piece's prepared reading (§3.5) is one more event stream in the same book (`area: 'piece:read'`).

---

## 5. Data and storage (exact fields; no existing id changes)

| Where | Field | Type | Notes |
|---|---|---|---|
| `LibraryMeta` (schema.ts) | `levelSource?` | `{ kind: 'henle' \| 'abrsm' \| 'trinity' \| 'rcm' \| 'owner' \| 'hint'; ref: string; checked: string }` | `level` stays; absent = `hint` |
| | `techSpans?` | `{ from: number; to: number; hand: 'R' \| 'L' \| 'RL'; tag: TechniqueTag; by: string; at: string }[]` | hand-checked |
| | `variants?` | `{ bar: number; alt: number[][] }[]` | accepted alternative MIDI note sets per written bar |
| | `character?` | `'A' \| 'B' \| 'C'` | derived from tags when absent |
| `TECHNIQUE_TAGS` | + `'cross-rhythm'`, `'polyphony-hand'` | appended | never renamed |
| `TAG_FAMILY` | + `alberti: 'accomp'`, `voicing: 'control'`, `'cross-rhythm': 'k-indep'`, `'polyphony-hand': 'k-indep'` | — | alberti and voicing were unmapped |
| `RepLog` (coach.ts) | `cold?`, `stops?`, `restarts?`, `fc?`, `u?`, `memory?`, `perf?` | boolean / number | written at take time |
| `PlanState` (coach.ts) | `rep?` | `{ learned?: { u: number; tier: number; runs: string[]; at: string }; tierHW?: number; sections?: Record<string, { u: number; at: string }>; perf?: { at: string; u: number }[]; memoryAt?: string; teacher?: { tier?: number; learned?: boolean; reason: string; by: string; at: string } }` | derived from the log, cached; the source of truth stays the log |
| `StoredPiece` | — | — | unchanged (`libId`, `assigned` already there) |
| Axis store `stageAPass[course]` | records for `repertoire`: `exerciseId: 'rep:' + pieceKey`; `src?: 'piece' \| 'teacher' \| 'std'`; `cls?: 'A' \| 'B' \| 'C'`; `period?` | — | merged by `mergeRepPasses` (max tier) |
| | transfer records: `exerciseId: 'xfer:' + family + ':' + tier`, `transfer: true`, `src: 'piece'` | — | on the tag's axis |
| | reading records: `exerciseId: 'read:' + family + ':' + tier` | — | written when `READING_PASS` first holds |
| `channelLog[course]` | entries with `src: 'piece' \| 'lib-excerpt'`, `shape` = the §3A.1 fingerprint of the bar range, `R` (credited tier), `nps` | — | unchanged schema plus two fields |
| `Settings` | `handSpan?: 12 \| 14 \| 16` | synced | default 14 |
| device settings (on device) | `velMap?: Record<midiDeviceId, number[]>` (100 percentile points) | device only | per connected MIDI device |
| code | `pieceDifficulty()` (`PIECE_DIFF_V = 3`), `passageFigures()`, `takeRole()`, `repStateOf()`, `mergeRepPasses()`, `readingTier()`, `READING_PASS` moved to `src/engine/measure/` | — | v2 `difficultyOf` untouched |

**Migration:**
- Existing plans derive `rep` from `log` and `fullRuns` at first open. Pieces done before this keep "learned at the
  target" (u = 1). A plan made before `be` was stored uses the chunk tempos.
- Existing `k-read` item passes stay in the item store but **stop feeding the Sight-reading rank**. The shown level
  keeps its high-water (P1), and new passes come from fresh attempts only.
- No level id, item id, axis id or library id changes.

---

## 6. UI (one line each)

| Where | Learner sees |
|---|---|
| Skill map, Repertoire row | "Level 3 · 7 pieces, 2 periods · next: one lyrical piece" |
| — nothing learned yet | "Learning 2 pieces · the Minuet is at ♩96 of 112" |
| — refresh | "2 pieces ready for a refresh · about 5 min each" |
| Skill map, Sight-reading row | "Level 2 · 31 new pieces read · next: both hands together" |
| — not enough fresh takes yet | "Reading new music: 5 so far · the level shows after 8 on 3 days" |
| Piece page | "Counts as Level 2 at ♩114 · Level 3 at ♩152" (the next tempo that raises it) |
| Piece page, model-only level | "≈ Level 4 (estimated) · Why?" (the feature list) |
| After a run | "Learned at ♩120 · Level 4 piece" / "Played from memory" / "Performed: start to end, no stops" |
| Technique row, What fed this axis | "Octaves in the Chopin Waltz, bars 17–24" |
| Summary, reverse link | "Bars 12–15 (Alberti bass) slipped: 3 minutes of Alberti in G?" |
| Meet a new piece | "Read it first (counts for your reading) · Listen first" |
| Promotion offer | Reading only: "Level 4 ready · a short check confirms it". Repertoire has no offer (owner 2026-12-18): the level rises when the third piece is learned |

### 6.1 "Your next level" shelf and choosing pieces (2026-12-08 amendment, owner's concern: a learner picks two Bach
pieces, sees no rise and does not know why)

The ladder (§2.6) is never a hidden rule. It shows in four places, with no lock anywhere:
1. **Top of the library: the "Toward Level N" shelf.** Three slots for the 3 pieces: filled ones show the learned
   piece; empty ones name what is still missing and offer 2–3 pieces that would fill it, each with a one-line reason:
   "Lyrical · F major · fills the missing lyrical piece and a second key". Picks are ranked: fills the most missing
   conditions, then near the learner's credited level, then the style focus (style-focus memory), then the piece not
   offered for longest. A "Why these?" line opens the ladder in 3 lines.
2. **Every piece card**: small tags for its character class (Agile / Lyrical / Other style), key and level, and a
   chip "Fills: lyrical, new key" when it fills something; nothing when it adds no new condition.
3. **On choosing a piece that fills nothing new** (e.g. a third agile piece in C): one soft line on the piece page,
   never a dialog: "Good practice. For Level 3 you still need a lyrical piece: Bach, Minuet in G minor?" The learner
   just continues.
4. **The Repertoire row / bar** names the missing condition ("Next: Level 3 · one lyrical piece") and taps through
   to the library filtered to pieces that fill it.

Character is by the piece's tags, not the composer: two Bach pieces (an agile invention and a lyrical sarabande)
already meet the Level-2 condition. Periods or styles are only required from Level 4. Pieces that fill nothing still
give minutes, XP, Momentum and technique transfer, so practice is never "wasted".

**The teacher sees, per student:**
- the repertoire list with state, credited level, reached tempo vs target, last cold run and refresh due;
- the transfer feeds;
- the Reading level with fresh attempts and the tier test's progress ("6 of 8 attempts, 2 of 3 days");
- the reading-kind errors;
- buttons: **Confirm level**, **Mark learned**, **Set style: strict / flexible**, each with a required reason (logged,
  visible to the student, can be undone).

---

## 7. Test plan

### 7.1 Principle sweep tests (each over every activity kind that makes a piece or reading take)

| Test | Asserts |
|---|---|
| `rr-connects` | every take kind (piece ladder, run, section, performance, memory, refresh, probe, library excerpt, generated read, chart at sight, standard head, My Song section) reaches path, map, XP, league, level test (placement rule) and workout per §2.13, or is listed as an explicit exception |
| `rr-one-role` | every take has exactly one `takeRole`; no take counts for both Reading and Repertoire |
| `rr-no-zero` | no Repertoire or Reading string renders "0" after real practice (pieces learning, reads below 8) |
| `rr-no-full-bar` | `barView` on both areas ≤ 92 % below the top |
| `rr-tempo-monotone` | for every library piece, L_cred(u) is non-decreasing in u, and > null for some u < 1 |
| `rr-no-gate-low` | a Level ≤ 3 piece becomes learned with no expression mark met |
| `rr-one-engine` | grep guard: only `axisRankStageA` derives a Repertoire or Sight-reading level; `pianoReadingLevel` equals the area level |
| `rr-fresh` | a repeated, transposed, listened-to or probed excerpt never adds a reading attempt |
| `rr-transfer-cap` | 20 Alberti pieces give ≤ 1 transfer cell per tier; a transfer cell alone never makes a rank |
| `rr-variants` | an alternative trill or edition variant scores clean; a rolled chord beyond `handSpan` scores clean |
| `rr-ids` | no level / item / axis / library id differs from HEAD |

### 7.2 Simulation: does the measure track true skill?

Use the harness style (measure/sim). There are 400 synthetic learners, each with true latent values: repertoire skill
(the clean tempo they reach on a piece of difficulty D after practice, from the bps logistic), reading skill (a tier and
a speed), technique skill per family, a learning rate, and a forgetting rate. They play the library for 16 weeks under
the real scheduler.

| Profile | Must show |
|---|---|
| typical | Spearman(true repertoire, measured) ≥ 0.85; bias ≤ 0.5 level; reading the same |
| slow-careful (u ≈ 0.6 on everything) | credited levels below the labels by the model's Δ; never null once a clean run reaches the credit floor (amended 2026-12-21, rule B: u ≈ 0.6 is under it, so this learner shows no level until its tempo share reaches 0.70); above a fast-sloppy learner of equal true skill |
| fast easy pieces only | Repertoire held back by the character condition; Technique not inflated (transfer cap) |
| memoriser (repeats the same `k-read` items) | Reading level does not rise (it rises under today's rule: a regression test of W1) |
| reads a lot, plays few pieces | Reading rises, Repertoire does not (separation, R.2) |
| returner (6 months away) | levels unchanged; refresh states on; back to `kept` after one clean cold run each |
| upload gamer (hard uploads at 40 %) | credit limited by the floors and δ; never above true skill + 1 |
| teacher override | logged; the rank follows; undo restores |

### 7.3 Calibration plan (the owner's two calibration accounts)

The ids stay server-side only (as in the calibration-accounts rule).

1. A server script reads both accounts' synced piece plans (`log` with `be`, `fullRuns`, `maint`, `bps`) and their
   `channelLog`.
2. It computes the measure (learned u, credited tier, refresh state, transfer cells, reading attempts with R).
3. It **compares with the owner's own judgement**: a short form, "which pieces do you consider learned, at what tempo,
   at what level; which would you play cold today".
4. It fits:
   - the clean thresholds of §2.5.1;
   - the floors f_k and the ramp width;
   - the refresh window (8 weeks, R 0.7) against the owner's cold-run results after gaps;
   - nps_ref per reading tier from his fresh reading takes.
   Each refit is a dated table change with its before / after numbers, like encoreDifficulty v2.
5. Re-run the §7.2 simulation with the fitted values. Ship only if no profile regresses.

---

## 8. Owner questions (plain language, each with a default)

| # | Question | Recommended default |
|---|---|---|
| Q1 | Should your pieces count toward your **course level** (in exams, pieces are about 60 % of the marks)? | **Yes**, on piano and guitar. Bass, drums and voice later |
| Q2 | Should playing **from memory** stay an optional mark, never needed for "learned"? | **Yes** (ABRSM gives no marks for memory) |
| Q3 | To confirm a new repertoire level, is **one cold performance of a piece you know (≤ 2 min)** right? | ~~Yes~~ **Superseded 2026-12-18 (owner): no round; 3 learned pieces in 2 keys are the level at once** |
| Q4 | After how long without playing a piece cold should it say "ready for a refresh"? | **8 weeks**, or sooner if the model thinks it is slipping |
| Q5 | Should pieces you upload yourself count toward your level, at an estimated difficulty half a level lower until a teacher confirms? | **Yes** |
| Q6 | Should we spend research time checking the library's levels against Henle and the exam lists, starting with the essential pieces? Until then, they count half a level lower | **Yes**, the essentials first (about 90 pieces) |
| Q7 | Should we ask for the academic CIPI dataset (Henle levels for 652 pieces, access on request) to calibrate the difficulty model? | **Not now**; use our own checked labels, and ask only if the fit misses |
| Q8 | Guitar **tab** reading: its own line, outside the Sight-reading level? | **Yes** |
| Q9 | When a piece is new, should the app offer **"Read it first"** before "Listen", so the first try counts as sight-reading? Listening first stays allowed | **Yes** |
| Q10 | Your **hand span** for chords: octave, 9th or 10th? Beyond it, rolled chords are accepted | **9th** |
| Q11 | Dynamics, articulation and pedal: needed for "learned" only **from Level 4**, and only where the score marks them? | **Yes** |
| Q12 | A standard counts as learned when you play its melody and one way of chords (comping or melody with chords) in its key on 2 days? | **Yes** |
| Q13 | Your own recordings (My Songs): in the list and XP, but not in the level? | **Yes** |
| Q14 | Should a slow but secure piece (say 60 % of the marked tempo) count, at a lower level, as described? | **Yes** (your correction; listed for the record) |

---

## 9. Build order (agent-hours; my earlier estimates ran 4–7× long, these are adjusted)

| Phase | Work | Est. |
|---|---|---|
| **P0** | Fix the two-layer bugs first: move `READING_PASS` to `measure/`; the Sight-reading rank from fresh attempts (`channelLog`); `pianoReadingLevel` = the area level; the music layer gates only from Level 4 (W1, W2, W6); sweep tests `rr-one-engine`, `rr-fresh`, `rr-no-gate-low` | 3 |
| **P1** | `pieceDifficulty` v3: features, the tempo split, floors; the calibration harness on library files; the verified-label table (Henle / boards) for the essentials (research time, Q6) | 6 + labels |
| **P2** | `takeRole`, the `RepLog` fields, `rep` state, learned-at-u, partial sections, refresh states; the Repertoire area through `axisRankStageA` with the `conditions` slot and `mergeRepPasses`; `isCounted` per Q1 | 5 |
| **P3** | Promotion round (unseen reading round; the Repertoire performance run was removed, owner 2026-12-18) through the shared ready → round structure | 3 |
| **P4** | `passageFigures` plus library `techSpans` for the essentials; transfer records with the caps; the reverse drill link in the selection engine | 6 |
| **P5** | Reading tiers (`readingTier`), the tempo factor, library excerpts as supply, first-contact probes ("Read it first"); guitar / bass / voice / drums parameters and the salts (SM C5) | 5 |
| **P6** | The judge: expression by contrast, the rubato reached-tempo rule, variants and ornaments, hand span, velocity maps, continuity fields | 5 |
| **P7** | UI rows, piece page, Today refresh card, teacher view with override and reason | 4 |
| **P8** | §7.2 simulation, the full principle sweep, calibration from the two accounts (§7.3), one review round | 4 |
| | **Total** | **≈ 41 agent-hours** plus label research |

**Order of value:** P0 (correctness today) → P2 + P1 (Repertoire gets a level) → P3 → P5 → P4 → P6 → P7 → P8. The
P8 calibration can start right after P2 on the owner's existing piece logs.

---

## Sources

- ABRSM Piano Practical Grades syllabus 2025–2026 (PDF, read in full this session: lists A/B/C, marks 30 × 3 / 21 /
  21 / 18, result bands, memory, hand stretch, ornaments, repeats, the sight-reading parameter table and the marking
  criteria): https://caswells-strings.co.uk/wp-content/uploads/2025/07/ABRSM-Piano-syllabus-2025-2026.pdf
- Trinity piano exams at a glance: https://sogwww.trinitycollege.co.uk/qualifications/music/grade-exams/piano/exams-at-a-glance
  (the page was down at fetch time; figures from the search summary of Trinity pages)
- RCM structure: https://www.dacapomusic.ca/blog/rcm-exams-complete-guide ;
  https://teacherportal.rcmusic.com/getattachment/f400ad6f-ca83-427e-bbd6-29da0e298fef/practicalexaminationssyllabus_2023.pdf
- Henle levels of difficulty: https://www.henle.de/Levels-of-Difficulty/ ; the cross-reference blog
  https://pianodao.com/2017/07/20/at-the-piano-mozart/
- Ramoneda et al., Combining piano performance dimensions for score difficulty classification (ESWA 238, 2024):
  https://arxiv.org/pdf/2306.08480 ; CIPI on Zenodo: https://zenodo.org/records/8037327
- Mishra 2014 (JRME): https://profiles.umsl.edu/en/publications/factors-related-to-sight-reading-accuracy-a-meta-analysis/
- Kopiez & Lee 2006: https://edisciplinas.usp.br/pluginfile.php/5556036/mod_resource/content/0/Artigo-KopiezLee-DynamicModelSightReading-2006.pdf
- Lehmann & Ericsson 1996 and Meinz & Hambrick 2010, via https://pmc.ncbi.nlm.nih.gov/articles/PMC4073287 and
  https://journals.sagepub.com/doi/abs/10.1177/0956797610373933
- Furneaux & Land 1999: https://pmc.ncbi.nlm.nih.gov/articles/PMC1690464
- McPherson 1995: https://findanexpert.unimelb.edu.au/scholarlywork/1231874-the-assessment-of-musical-performance--development-and-validation-of-five-new-measures
- Arthur et al. 1998: https://Www.Gwern.net/doc/psychology/spaced-repetition/1998-arthur.pdf
- Procedural skill retention and decay (Psych. Bull. 2025): https://pubmed.ncbi.nlm.nih.gov/40455501/
- Piano Marvel SASR: https://pianomarvel.com/feature/sasr ; https://pianomarvel.com/en/info/get-your-score
- Yousician: https://support.yousician.com/hc/en-us/articles/201558362-Practice-vs-Play-mode-Guitar- ;
  https://yousician.com/blog/new-guitar-syllabus-2021
- Flowkey: https://apps.apple.com/app/id1020357408
- Tonestro: https://apps.apple.com/us/app/tonestro-learn-to-play-music/id1365630760
- In-repo: docs/RESEARCH-CLASSICAL-PIECES-2026-12-01.md (Duke, Simmons & Cash 2009 and the other piece-learning
  sources), docs/SPEC-SKILL-MAP.md §4–§7, docs/SPEC-PIECE.md, src/engine/encore/difficulty.ts (v2), piece/bps.ts,
  mastery/*.ts.
- Not checked this session, marked [M] where used: Chaffin & Imreh 2002; Simmons & Duke 2006; Sébastien et al. 2012;
  Magrath 2003; McPherson, Bailey & Sinclair 1997 results; the RCM piano memory rule.
---

## Amendments from the piano-depth sections (v1.1, 2026-12-14)

Applied from the amendment lists of SPEC-PIANO-DEPTH v1's six sections. Where a pair rule here differs from the one matrix, SPEC-VARIATION-LOAD §18 (data `docs/piano-depth/matrix.json`) wins: it is the spec of record for every pair.

- **§2.9 (A §11.5).** The harmony figure tags `cadence`, `chord-change` and `block-chords` map to `cadences-*`, `k-vl-*` and `k-sharm-9 / -13`, so pieces link to Build and Connect. These are drill links (drillLink.ts); a piece run gives them no credit.
- **§2.5 (a)–(b) (E §12).** Both are owner rules:
  - "learned" = one clean whole run at the target tempo ([A] 2026-12-13);
  - memorisation is optional at L1–L7 and **required at L8** in the memory sub-area ([A] 2026-12-11). It replaces "memorisation never a gate".

## Amendment 2026-12-21 (owner): rule B, the credit of a piece run is accuracy x tempo share

Owner decision 2026-12-21 (a pass-rule change, approved; memory `piece-credit-rule-b`). It replaces "credit at u whatever the
accuracy" in §2.4 and "one clean run counts at its own u" in §2.5. The first case that showed it: Clementi Op. 36 No. 1 was
credited at level 2 from ♩101 of the typesetter's 156 (65 %), a tempo that was not the piece's own.

- **The gate stays:** a whole-piece run must be clean (coach.ts `runOk`: 95 % of the notes, no stop, at most one restart).
- **Score of a run:** `s = acc × u`, with `acc` the run's note accuracy (the measure the clean judge reads) and
  `u = min(1, played tempo / target)`. A tempo above the target never makes up for wrong notes.
- **Credit by score:** `s ≥ CREDIT_FULL` (0.855): the full level, the rest of §2.4 unchanged; `s ≥ CREDIT_LESS` (0.70): one level
  less; under `CREDIT_LESS`: no credit, the piece stays "learning" (never a zero) and the run is practice.
- **Final level** = the model's `L − δ − drop(u)` less the step above (repState `creditedTier(u, ctx, acc)`; one function, the
  caller passes the run's accuracy; `learnedU` picks the run the credit ranks highest, not simply the fastest).
- **The constants are guesses** anchored on exam criteria (ABRSM "suitable tempo", RIAM "cautious tempo" still passes; no board
  gives a tempo percentage). They live in one place, `repState.ts` (`CREDIT_FULL`, `CREDIT_LESS`, `CREDIT_STEP`), and tests read
  them. Calibrate with the sims and the calibration accounts; change them only on an owner decision (the pass rules are frozen).
- **A teacher's "Mark learned"** and a plan learned before the log was kept credit at accuracy 1 (a person heard it).
- **At once:** the take that makes a piece learned or raises its credited level shows a card in the take result: the level, the
  reason (`creditCard.ts reasonSegs`: "♩101 of 120 (84%), 97% notes", the one text the level-up line and the piece page also use),
  and, when the level is below the piece's own, the next target computed from the constants ("At ♩103 with every note right, or
  ♩108 at 95% notes, it counts at level 2"). The end-of-session level-up stays; it does not repeat a reason a card already gave.
- **§7.2 slow-careful target:** "never null" becomes "never null once a clean run reaches the credit floor" (`s = acc × u ≥ CREDIT_LESS`). The sim's slow-careful learner plays at u ≤ 0.6, under the floor, so under rule B it is null by the owner's decision (no credit below 0.70: the piece stays "learning", never a zero); the test pins that, and `tests/pieceCreditRuleB.test.ts` pins the other half (a clean run at or above the floor is credited).
- **Targets:** the stored difficulty table (`pieceFacts.ts`) is read against the record's target tempo, so a changed target
  regenerates it (`PIECE_FACTS_WRITE=1`; `tests/pieceDifficulty.test.ts` fails on a stale table). Clementi Op. 36 No. 1 mvt I is at its
  editorial 120 (not the MIDI 156).

## Amendment 2026-12-19 (owner): Études inside Repertoire on the classical track

- **§2.6.** On the piano's classical track Repertoire has two sub-areas that both count: Repertoire › Pieces (the ladder above, unchanged) and Repertoire › Études (SPEC-ETUDES §13.1 / §14: one learned étude at L0–2, two of contrasting kind from L3). The Repertoire level is the lower of the two once the étude catalogue holds every level (SPEC-ETUDES §3.3 latch); until then it is the Pieces level. A learned étude counts only in Études, never toward the three pieces. The jazz track is unchanged (Pieces / Standards).
- **§2.13.** The daily plan's Repertoire share on the classical track takes the former Études share (18 + 10 = 28).
- The next-need line and its picks (repLadder `shelfOf` / `pieceNeedOf`) are reported per sub-area; the Repertoire row shows the one that holds the level.
