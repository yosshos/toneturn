# Piano app: the order of learning, Levels 0-8 (all 12 rounds in one file)

Merged on 2026-12-23 from the twelve round files, in their latest corrected versions. Markdown has no tabs, so this file uses a linked table of contents instead; every round ends with a link back here.

<a id="contents"></a>

## Contents

1. [Round 1: Summary & Part A](#round-01)
2. [Round 2: Technique](#round-02)
3. [Round 3: Touch](#round-03)
4. [Round 4: Time](#round-04)
5. [Round 5: Harmony & voicings](#round-05)
6. [Round 6: Comping](#round-06)
7. [Round 7: Solo piano](#round-07)
8. [Round 8: By ear](#round-08)
9. [Round 9: Sight-reading](#round-09)
10. [Round 10: Repertoire](#round-10)
11. [Round 11: Part C: the map](#round-11)
12. [Round 12: Part D & final table](#round-12)

Shortcuts: [the 20 most important changes](#top-20) · [open questions for you](#open-questions) · [final table of all engines by all areas](#final-table)


---

<a id="round-01"></a>

# Round 1 of 12: summary, what I understood, and Part A (cross-cutting)

Written against the updated context file (section 14 "Standing decisions" wins) and the one-engine requirement. Claim marks: **(a)** source checked now, link given; **(b)** known to me, not checked now; **(c)** my judgement. Every number marked (c) is a starting value that needs the app's data.

---

## 0. One page for the phone

1. **Your speed table for scales is right.** It equals ABRSM's current recommended speeds exactly, Initial to Grade 8 (a). Keep it. Add two rows beyond Level 8 from RCM: 6.9 and 8.0 notes/second (a).
2. **The arpeggio factor (x 0.78) is wrong at both ends.** ABRSM's own ratio runs from 0.96 at the bottom to 0.69 at Grade 6 (a). Your arpeggio targets are too slow at Levels 0-3 and too fast at Levels 5-7. Replace the factor with a per-level row (A2).
3. **"Never above the level's speed" must be stated as load, not notes per second.** Load = density x complexity. With that one change, Alberti at Level 1 and a Bach prelude at Level 7 pass the check, and the real offenders show up at once: about 25 steps target 1.5 to 2.5 times their level (A2 list), including triads at 4.5 notes/second at Level 0.
4. **One tempo rule covers everything.** A clean take adds a roughly constant amount of load (about a third of a note per second), which reproduces your own step table (+20 % at 2, +7 % at 5). The opening tempo comes from the best related record times a transfer factor. Your "4.6 in Hanon, new scale opened at 1.5" case opens at 2.4 and reaches its target in one clean take (tests, section 6).
5. **Two measurement limits measure the wrong thing.** (i) "All notes right" makes a 4-octave scale about three times harder to pass than a 1-octave scale at the same skill. (ii) A 5.5 % timing limit at 5.9 notes/second is 9 ms, which is at the edge of what professionals and MIDI hardware deliver (a, partly). I propose an error budget by length and a floor in milliseconds (A5).
6. **Chords need more keys than scales.** Two keys per level is fine for Technique and too few for Harmony. Proposed: 2, 4, 6, 12 keys by level band, softened by your "faster pass in a related key" rule (A5).
7. **Pieces should carry most of Touch from Level 2 up, Pedal at Levels 3 and 8, and Reading through the unused easy etudes.** They reach the learner through the variation engine as one more "carrier", not through a separate feature (A8).
8. **Selection:** one score with seven factors; weights shift from "owed and near promotion" for a beginner to "gap and challenge" for a strong player. Weakness work is capped and every block ends on a clean take (A9).
9. **Three places where section 14 contradicts earlier sections or itself.** I list them in section 2 with the reading I used.
10. **Not verified:** Trinity's and ABRSM Jazz Piano's speed tables. Trinity's PDFs are image-only for my tools; I saw only Grade 1-4 metronome marks. Everything about Comping and left-hand tempos has no exam board behind it and is my judgement.

---

## 1. What I understood about the app (10 lines)

1. A MIDI-first practice app: short takes (10-40 s), each graded clean / almost / not, with notation, click and band.
2. Ten areas with fixed boundaries; one take can feed several areas, but a hand never passes another hand's area.
3. Two tracks (Classical, Jazz); sub-areas are shared, separate or single-track; a one-track learner never meets the other track's material.
4. Levels 0-8 are meant to equal exam grades; each exercise, sub-area, area and the course has a level; levels never go down.
5. Passing is frozen by default: 95 % of target tempo, cold takes in two sessions, three exercises in two keys, then a random cold promotion round.
6. One shared engine per concern (tempo, measurement, passing, variation, selection, warm-up, challenge, feedback). Exercises supply data only.
7. Tempo is density (notes per second) with complexity, one curve with a comfortable middle; challenge takes up, slow challenges down, an easier take after misses.
8. Variation is a list of independent axes; one new axis per take; improvisation rules are axes; a combination has its own tempo record.
9. Learned pieces are meant to be material for Touch and Time, but no learner has met that yet.
10. Almost no learner data exists; the inventory (1,092 steps) has thin levels, misplaced steps and tempos that ignore the level table. Improvisation is designed elsewhere; here it only exchanges requirements. No graded step may rest on a copyrighted melody.

---

## 2. Questions and conflicts (none blocks me; I state the reading I used)

| # | Conflict | Reading used in this round |
|---|---|---|
| Q1 | Section 6: "cold = the FIRST take after 2 hours". Section 14: "the first take of a known item is slightly under last time's tempo; THEN the measuring take". | The first take of the session is the cold take. If the last clean tempo was at or above the target, the first take is set to max(95 % of target, last tempo minus one mark) and counts. Otherwise the first take is the warm-up and no cold take happens that visit. |
| Q2 | Section 10 opens "click only on 2 and 4" at Level 0. Section 14 says click thinning comes after the tempo is clean and trains Time. Your own first step for it is at Level 2 (k-vocab-1). | Click on 2 and 4 opens at Level 2. A Level 0 learner needs every beat. |
| Q3 | Section 4: "an exercise never targets more than its level's speed". About 20 steps do, and learned pieces must (a Level 5 invention has 6.7 notes/second). | The rule is kept, but on load (density x complexity), with mean and peak density as data. See A2. |
| Q4 | Section 8 counts "rule + 1 axis" at Levels 3-5; section 14 counts "2 rules together" at Levels 3-5. | One counter for all axes; a rule is an axis. Maximum axes per take 1 / 2 / 3 / 4 (Levels 0-2 / 3 / 4-7 / 8); of these at most 1 / 2 / 3 may be improvisation rules. |

Standing decisions I argue against openly (details where marked): zero wrong notes on long takes (A5), the timing limit without a millisecond floor (A5), two keys per level for Harmony (A5), "free tempo first" with no exit for strong evidence (A3; this follows your own rule that every gate has an exit).

---

## 3. The engines: one general rule each, with parameters

### 3.1 What a step supplies (data only)

| Field | Meaning |
|---|---|
| `level`, `track`, `sub_area`, `keys`, `hands` | as today |
| `type` | one of ten measurement types (3.3) |
| `k` | events per beat, per hand (an event = one note, or one chord) |
| `bpm_target` | so that target density `d = bpm x k / 60` |
| `d_mean`, `d_peak` | mean and peak density per hand (pieces and reading need both) |
| `c` | complexity (table below) |
| `family` | movement family, used for transfer between exercises |
| `tempo_role` | `climb` (default), `band` (has a groove floor), `piece` (never above target), `type` (fresh item every take), `fixed` (tempo is not the difficulty) |
| `bpm_floor` | lowest tempo at which the groove still works (band material only) |
| `untimed_first` | true for new technical and harmonic material |
| `risk` | `high` for octaves, double notes, tremolo, repeated chords, stretches |
| `measures` | which of the eight measures count, with limits if not the level default |
| `axes_allowed` | which variation axes may be applied |
| `ladder` | the next forms when the step is outgrown (hand form, key, variation, next step) |

**Complexity `c` (one table for all areas).** Load = `d x c`, in "scale-equivalent notes per second". The values for arpeggios, scales a 3rd apart and double 3rds are derived from ABRSM's own speed ratios (a, [ABRSM Piano syllabus 2025-2026](https://caswells-strings.co.uk/wp-content/uploads/2025/07/ABRSM-Piano-syllabus-2025-2026.pdf)); the rest are (c).

| Material | c |
|---|---|
| Stepwise line, hands alone or together in parallel or contrary motion | 1.0 |
| Repeating figure in one hand position (five-finger, Alberti, trill, broken chord without a shift) | 0.75 |
| Arpeggio: within one octave / 2 octaves hands together / 4 octaves | 1.05 / 1.25 / 1.4 |
| Scales a 3rd, 6th or 10th apart | 1.33 |
| Double 3rds or 6ths in one hand; octaves | 1.6-1.7; 2.2 |
| Chord change, smallest motion: 1 + 0.35 x (voices - 1) | 1.7 (triad), 2.05 (4 notes), 2.4 (5) |
| Same chord repeated in rhythm | 1.3 |
| Leaps (stride, waltz bass, jumps): x 1.8; with tenths x 2.3 | |
| Two hands with different jobs: x 1.2; polyrhythm: x 1.2 (corrected in Round 12 from 1.6: it is the value Round 2's targets use) | |
| Improvised line: 1.25 + 0.3 x chord changes per second + 0.15 per rule after the first | |
| At sight: x 1.6 | |

Level cap (the corrected "never above the level's speed"): `d_mean x c <= S(level)` and `d_peak x c <= 1.6 x S(level)`, where S is your speed table.

### 3.2 Engine 1: tempo (one rule; works on density and complexity)

**Opening tempo.** For a step x, take every related record r the learner has and compute
`E = max over r of  tau(r,x) x d_r x c_r / c_x x (1 - rho(days since r))`.
With no record at all, `E = 0.8 x S(level of the sub-area, or the level-test estimate) / c_x`.

- If `E >= 1.15 x target`: no untimed take; open AT the target as a check take ("too easy" path, below).
- Otherwise open at `clamp(E, 0.5 x target, 0.9 x target)`, rounded down to a metronome mark.
- `untimed_first` is skipped when `E >= 0.8 x target` (the material is not new to these hands), but only when E rests on a real record, never on the no-record default. The untimed take is itself a record: its own measured pace, with transfer 0.8 (both clauses added in Round 12, after running a true beginner).
- Band material: never below `bpm_floor`. If the floor is more than 25 % above E, the engine opens the EASIER FORM first (one hand, or the plain rhythm) instead of a slower groove.
- The click is given on the note value that puts the click interval between 0.4 and 1.0 s, so a slow density never means a slow click (b: the pulse is felt best around half a second and is lost near 1.5-2 s).

**Transfer factors tau (c; the weakest numbers in this document, see "needs data").**

| From record to new step | tau |
|---|---|
| Same step, related key (same fingering group, or within two accidentals) | 0.90 |
| Same step, distant key | 0.80 |
| Same notes, new start degree (a mode of a known scale) | 0.90 |
| Same family and hand, different step | 0.80 |
| Hands alone to hands together | 0.75 x the slower hand |
| Right hand to left hand / left to right | 0.70 / 0.85 |
| Plain step to the same step with one variation axis | kappa of the axis, 0.80-0.90 |
| Different family, same hand (Hanon to scales 0.70; scales to arpeggios 0.60; arpeggio to left-hand broken pattern 0.75; scales to an improvised line 0.70) | 0.60-0.75 |
| Known voicing to a new voicing on the same progression | 0.60 |

**Step up after a clean take.** `step % = 0.42 x load^-1.1 x q x h`, limited to 3 %-20 %, rounded to a metronome mark, never the same mark.

- `q` (quality): 1.0 when the timing spread is at most half the limit, falling linearly to 0.4 at the limit.
- `h` (headroom): 1.5 below 85 % of the learner's best on this record (a fast re-climb), 1.0 up to the best, 0.6 above it.
- The step lands ON the target once rather than jumping over it. After the target the climb continues (pieces excepted).
- In plain words: a clean, even take adds about 0.35-0.4 load units per second whatever the tempo. That is your own table: +20 % at 2, +12 % at 3, +7 % at 5, +4 % at 8.

**Down.** As decided in section 14: 90 % right or timing-only = hold; 75-90 % = one mark; 50-75 % = two marks, not below today's last clean tempo; under half = back to the last clean tempo and offer "show me". One miss far below a mastered tempo is ignored.

**Return after a break.** `rho(days) = min(22 %, 3 % x log2(1 + days))`, halved for a passed step. That gives 3 % after a day, 9 % after a week, 15 % after a month, 20 % after three months (half of each for passed steps). The re-climb uses h = 1.5, so a returning player is back in 2-3 clean takes.

**Too easy, and what it gives way to.** A check take at the target that is clean and even counts as the first cold take; the next take is offered at 120 % (your single-session pass). Then the step gives way along its `ladder`: other hand, hands together, the least practised key, one variation axis, the next step of the sub-area. Two such first-take passes in a row at level L make the engine offer level L + 1 steps directly, until the first take that is not clean.

**Challenge take.** As decided: about 45 % chance. Until there are 8 takes of history near the working tempo, use 1.18 x working tempo (c); after that, fit a simple success curve to the learner's takes and read off 45 %. Capped at 120 % of target, at the target for pieces, uncapped for improvisation.

**Slow challenge, easier take, free tempo first, warm-up:** as decided in section 14. Added parameter: steps with `risk = high` halve every step up and never get a challenge take (A10).

### 3.3 Engine 2: measurement (one verdict from eight measures)

Your list has seven measures; I add pedal as the eighth because Touch > Pedal cannot be graded by the other seven.

| Measure | What is measured | Default limit, Levels 0-1 / 2-3 / 4-5 / 6-8 |
|---|---|---|
| N notes | wrong, missing and extra notes | allowed errors = floor(notes / 64) (proposal, A5) |
| T timing | spread of onsets against the grid, as a share of the gap between notes, with a floor | 12 / 9 / 7 / 5.5 %, never tighter than 25 / 20 / 15 / 12 ms |
| C continuity | longest stop | 1 beat |
| H hands together | median gap between notes meant to sound together | 60 / 45 / 35 / 30 ms |
| D dynamics | velocity band hit, slope, difference between hands or voices | band hit 80 / 85 / 85 / 90 % of notes; difference 8 / 10 / 12 / 15 units after calibration |
| L note length | played length / written length | staccato below 60 / 50 / 50 / 45 %; legato above 85 / 90 / 95 / 95 % |
| P pedal | pedal change against the new harmony | inside 250 / 200 / 150 / 120 ms |
| R rule kept | share of notes or bars that keep the rule | 80 / 80 / 85 / 90 % |

All limits except T and N are (c). The 30 ms floor for H is deliberate: an emphasised melody usually sounds about 30 ms early even in expert playing, largely as a by-product of playing it louder (a, [Goebl 2001](https://iwk.mdw.ac.at/goebl/papers/Goebl_JASA2001_melodyLead.pdf)), so a tighter limit would punish good balance.

**Verdict rule (the same everywhere).** Clean = every counted measure inside its limit. Almost = every counted measure inside 1.5 x its tolerance and at most two of them outside the limit. Otherwise not. The tempo engine reads severity from N (its 90 / 75 / 50 % steps) and from "timing-only".

**Which measures count, by type (data, not logic).**

| Type | Used by | Counts | Notes |
|---|---|---|---|
| line | scales, arpeggios, fingers, licks | N T C, H if together | |
| untimed | first contact | N at 95 % | never passes |
| chords | Building, Connecting, Harmonize | N T C H | T at 1.5 x the level limit |
| groove | Bass, Left-hand harmony, Comping with band | N T C L, H if together | T against the band's grid |
| rule | Improvisation, rule-based harmonizing | R C T | N not counted |
| touch | Dynamics, Balance, Articulation, Pedal | one of D / L / P as the gate, N at 95 %, T at 1.5 x | |
| time | Pulse, Subdivision, Odd meters | T as the gate at the strict limit, N at 95 %, C | |
| ear | By ear | N, C if timed | |
| sight | Sight-reading | N at 85 %, C, T at 2 x | |
| piece | Repertoire | N at 95 %, T, C | free-time pieces: T off |

### 3.4 Engine 3: passing and promotion (your frozen rule, as parameters)

| Parameter | Default | Changed by data for |
|---|---|---|
| `tempo_share` | 95 % of target | - |
| `cold_takes` / `sessions` | 2 / 2 (or 3 clean, one cold) | Repertoire: 1 whole run |
| `fresh_items` / `sessions` | - | sight, ear: 8 / 3, at least 6 clean and at most 1 "not" (the share is my addition) |
| `min_steps` at the level | 3, at least one exactly at L | fewer where fewer exist |
| `min_keys` | 2 | Harmony, Comping, Solo piano: 2 / 4 / 6 / 12 by Levels 0-2 / 3-4 / 5-6 / 7-8 (proposal, A5) |
| `required_at_level` | true if the sub-area has at least 3 steps at L | makes Pedal at 0-1, Odd meters below 6 and Chord melody below 5 "not required" without special cases |
| promotion round | 3 random cold, at least 2 clean, none "not" | not for Repertoire |
| combination | 1 from Level 4, 2 at Level 8 | - |

### 3.5 Engine 4: variation (one axis list, one set of rules)

Axes, in five families. An improvisation rule is an axis of family R.

| Family | Axes |
|---|---|
| E expression | E1 loudness level; E2 loudness change; E3 accents; E4 note length; E5 note-length pattern (slur groups, a touch per hand); E6 balance; E7 swing; E8 pedal; E9 register |
| M material | M1 rhythm; M2 hand form (alone, together, contrary, 3rd / 6th / 10th); M3 start degree, order, direction; M4 inversion, voicing, hand split; M5 top voice; M6 texture, comping rhythm, left-hand pattern; M7 ornaments, approach notes; M8 substitutions; M9 key |
| T time | T1 click density; T2 slow and steady; T3 placement on the beat |
| D display | D1 from staff, from symbols, by ear, from memory |
| R rules | R1 pitch pool; R2 targets; R3 rhythm and density; R4 shape and register; R5 duties (approach, enclosure, lick); R6 phrase and form; R7 hands (octave, 6th, 10th, left hand alone) |

Rules (identical for exercises, licks, improvisation, pieces, reading):

1. **One new thing per take.** A new thing is: a tempo step up, a new axis, a new key, a new hand form, a thinner click. Never two.
2. **Count:** at most 1 / 2 / 3 / 4 non-default axes (Levels 0-2 / 3 / 4-7 / 8), by the learner's weakest area involved. At most one axis per family R1-R7 in a take.
3. **Carrier:** an axis is only added to material the learner has passed (an exercise, a lick, or a learned 8-bar piece excerpt).
4. **Tempo and axis never rise together:** climb the plain step to 85 % of target; add the axis at `kappa x` plain tempo; climb the combination to 95 % of the plain tempo; only then the next axis.
5. **Choice:** the axis used least or measured weakest among those open (section 12).
6. **Forbidden pairs (data):** two axes on the same physical parameter (E1 + E2; E3 + E6 unless thresholds are separated; staccato E4 + pedal E8); two axes that both move the timing judgement (E7 swing + M1 dotted; T3 placement + T1 thin click; T2 slow + a challenge take); M9 new key + anything new; first time hands together + any E axis; two R rules of one family (rest-bar + long-lines, reg-top + reg-low).
7. **Good pairs (preferred when a combination is required):** E1 + E4 (the Trinity Grade 4 pair); E2 + contrary motion; E7 + offbeat accents; E7 + click on 2 and 4; M1 + hands alone; E6 + E5 from Level 6.

### 3.6 Engine 5: selection

`score = sum of weight x factor`, each factor scaled 0-1, minus a penalty for the choice made last time. The same formula ranks sub-areas, steps, keys, hands and variations.

| Factor | Definition | Beginner (0-2) | Middle (3-5) | Strong (6-8) |
|---|---|---|---|---|
| owed | review due, cold check owed, an eased step that must return | 0.30 | 0.20 | 0.15 |
| promotion | 1 pass missing = 1, 2 missing = 0.5 | 0.20 | 0.15 | 0.10 |
| least | 1 - exp(-sessions since / 5), raised for few takes | 0.15 | 0.10 | 0.05 |
| weak | (85 % - recent clean rate) / 35 %, blended with distance below target | 0.15 | 0.20 | 0.20 |
| gap | (mean level of other areas - this sub-area's level) / 3 | 0.05 | 0.15 | 0.20 |
| challenge | 1 when the predicted chance of a clean take is 40-70 % | 0.05 | 0.10 | 0.20 |
| coverage | not visited inside the window | 0.10 | 0.10 | 0.10 |

All weights (c). Stop rules and hands are in A9.

### 3.7 Engine 6: feedback

One line, always the same shape: **the measure that missed by the most, measured against needed, and where.** "Timing: 11 % spread, 9 % allowed, worst at the thumb crossing in bar 2." "Balance: right hand 6 louder, 10 needed." "Rule: 6 of 8 bars landed on a chord tone, 7 needed." For "almost" the line names every measure outside its limit (at most two by definition).

### 3.8 Exceptions (kept to four, none is per-exercise logic)

| # | What differs | Why a parameter is not enough | Evidence |
|---|---|---|---|
| X1 | Pedal is an eighth measure | the seven listed measures cannot see the pedal | your own section 5 lists pedal timing |
| X2 | Microphone input: measures D, L, P, H are unavailable, so touch-type steps and hands-together asynchrony cannot pass | hardware, not material | your section 1 |
| X3 | Repertoire has no promotion round and passes on one whole run | frozen decision; expressed as `cold_takes = 1`, round off | section 6 |
| X4 | Tension-risk material (`risk = high`) caps takes per block and switches the challenge take off | the cost of a wrong setting is injury, which no take measures | A10 |

Improvisation's "no upper tempo limit", free-time pieces, fresh-item reading and untimed ear items are NOT exceptions: they are `cap = none`, `T off`, `tempo_role = type` and `tempo_role = fixed`.

---

## 4. PART A

### A1. The order between areas: a dependency map

"B at level L needs A" means: the selection engine does not SUGGEST B before A, unless one clean probe take of B opens it at once (your rule that every gate has an exit). Nothing is locked for a learner who chooses it by hand. All rows are (c) unless marked.

| # | A (must be known) | B (opens after it) | Rule | Proof step today |
|---|---|---|---|---|
| 1 | Fingers L0: five-finger position, finger numbers | every area at L0 | first session | k-first-1, k-first-5, fingers-1 |
| 2 | Pulse L0: quarters with the click | every timed take | first session | k-rhythm-17 |
| 3 | Thumb under | Scales L0 | inside the level | k-first-3 before scales-1 |
| 4 | Block triad in key K | Arpeggio / broken chord in K | same level, block first | k-first-10 is L1 but arpeggios-1 is L0: the block triad must exist at L0 (NEW, Round 2) |
| 5 | Scale in key K at L - 1 | Building chords in K at L | "Harmony opens keys one level later" (yours) | scales-1/-3 before k-sharm-43 |
| 6 | Building chords: voicing V | Connecting with V, then Comping / Left-hand harmony with V | yours (section 3) | voicings-3 > k-cadlib-1 > k-lh-5 > k-comp-9 |
| 7 | Technique carrier passed at L - 1 | Touch L and Time L on that carrier | an axis goes only on passed material | scales-17 before control-20 |
| 8 | Hands apart L - 1 and Dynamics L - 1 in each hand | Balance L | independence before a loudness difference | k-indep-14 before control-28 |
| 9 | Connecting chords L1-2 | Pedal L2 | legato pedal needs a change of harmony | cadences-1 before control-10 |
| 10 | Pulse L - 1 | Subdivision L | | k-rhythm-19 before k-rhythm-8 |
| 11 | Subdivision L4-5 (6/8, syncopation) | Odd meters L6 | | k-rhythm-10, -11 before k-rhythm-4 |
| 12 | Pulse L - 1 and Subdivision L - 1 (swing 8ths, anticipation) | Comping L, Bass L and Left-hand harmony L with a band | the band replaces the click | k-vocab-1 (L2) before k-comp-9 |
| 13 | Fingers: bass leaps | stride and waltz patterns | leap before pattern | k-keyx-4 (L3) before accomp-3 (L4) |
| 14 | Bass L - 1 and Left-hand harmony L - 1 | patterns that are both (stride, waltz, oom-pah) at L | | k-lh-19, k-lh-5 before k-lh-8 |
| 15 | Building chords L - 1 (chord tones known) | Harmonize a melody L | | k-first-10 before k-rbr-2 |
| 16 | Connecting L4 (drop 2), Left-hand harmony L4, Balance L3 (top note louder) | Chord melody L5 | | k-cadlib-42, control-6 before k-harm-13 |
| 17 | Melody by ear L - 1 | Transposition L; Vocabulary L (licks learned by ear) | | k-ear-4 before k-ear-19 |
| 18 | Building chords L - 1 (can play what is heard) | Harmony by ear L | | k-sharm-43 before k-ear-27 |
| 19 | Playing level about L + 2 | Sight-reading L | not a gate: sets the test order and the default tempo (b: boards set sight-reading well below the grade's pieces) | - |
| 20 | Technique L - 1 and Touch L - 1 | Repertoire L | advice only; pieces are never locked | - |

**What Improvisation needs from other areas (it is designed elsewhere).** Scales in the key about two levels earlier (yours); chord tones from Arpeggios / Building chords at L - 1 before any target-note rule; swing 8ths from Subdivision before a swing form (today form 1c is swing at Level 1 while swing 8ths are first taught at Level 2 in k-vocab-1: one of the two must move); call-and-response needs Melody by ear at L - 1. A line density above the level's scale speed must never be a pass condition (A2).
**What it gives back.** Evidence to Scales (clean density in the key), to Subdivision (swing ratio and placement), to Melody by ear; material for Vocabulary; the right-hand line for Solo piano "comp and solo" steps. Left-hand comping under a solo (today inside forms 6e and 7f) belongs to Solo piano > Left-hand harmony, where k-solo-11, k-solo-12 and voicings-17 already live.

**The same map inside one key (By key).** Scale hands alone > hands together > block triad and inversions > arpeggio > cadence (Connecting) > left-hand pattern on that cadence > a reading item in the key > an improvisation form in the key. The engine walks this chain and stops at the first link that is not yet open at the learner's level.

**Test order that follows from the map.** Pulse, Fingers, Scales, Arpeggios, Hands apart, Building, Connecting, Subdivision, Touch, Bass, Left-hand harmony, Comping, Harmonize, Chord melody, By ear, Sight-reading.

### A2. Required tempo per level: your table checked and corrected

**Scales: confirmed.** ABRSM's 2025-2026 syllabus gives crotchet 54, 60, 66, 80, 100, then minim 60, 72, 80, 88 for Initial to Grade 8 (a, [ABRSM Piano syllabus 2025-2026, p. 14](https://caswells-strings.co.uk/wp-content/uploads/2025/07/ABRSM-Piano-syllabus-2025-2026.pdf)). Read as two notes per crotchet (b: the grouping symbol did not survive text extraction; the older syllabus prints four quavers) this is 1.8, 2.0, 2.2, 2.67, 3.33, 4.0, 4.8, 5.33, 5.87: your table to the decimal. RCM reaches the same 5.87 at its Level 8 and is slower in the middle (2.3, 2.7, 2.7, 3.1, 3.5, 4.0, 5.1 for Levels 1-7), then gives 6.9 and 8.0 for Levels 9 and 10 (a for the metronome marks, b for the note values, which were garbled: [RCM 2022 technical requirements chart](https://colorinmypiano.com/wp-content/files/RCM_2022_Technical_Requirements_Charts_Prep-10.pdf)). Trinity: I could read only minimum marks of 70, 80, 90 and 100 for Grades 1-4 (a, [Trinity technical work](https://trinitycollege.com/resource?id=9174)); note values and Grades 5-8 are NOT verified. LCM recommends crotchet 69 at Grade 1 (a, [LCM keyboard technical work 2026](https://lcme.uwl.ac.uk/media/nndn54qs/electronic-keyboard-2026-technical-work-sample-tests.pdf)).

| Level | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9* | 10* |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **Scales, notes/s (keep)** | 1.8 | 2.0 | 2.2 | 2.7 | 3.3 | 4.0 | 4.8 | 5.3 | 5.9 | 6.9 | 8.0 |
| as quarter note (2 notes per beat to L5, then 4) | 54 | 60 | 66 | 80 | 100 | 120 | 72 | 80 | 88 | 104 | 120 |
| **Arpeggios, notes/s (new row, ABRSM)** | 1.73 | 1.93 | 2.1 | 2.4 | 2.67 | 2.93 | 3.33 | 3.73 | 4.4 | 5.6 | 6.1 |
| arpeggios in the app today (x 0.78) | 1.4 | 1.6 | 1.7 | 2.1 | 2.6 | 3.1 | 3.7 | 4.1 | 4.6 | | |
| Scales a 3rd / 6th apart | | | | | | | | 4.0 | 4.0 | | |
| Double 3rds legato, one hand | | | | | | | | 3.1 | 3.5 | | |
| Blocked 4-note chords through inversions, chords/s | | | | | | 1.0 | 1.2 | 1.3 | 1.7 | 1.7 | 2.0 |

*Levels 9-10 = your "beyond Level 8". Arpeggio and double-note rows: (a) ABRSM, with the Grade 7-8 column placement of the double-note rows inferred; beyond-8 arpeggios and the blocked-chord row: RCM, (a) for the marks, (b) for "one chord per beat".

Findings:

1. **Arpeggios.** Use the row above. Your steps arpeggios-1, -22, -23 and -3 (Levels 0-3) are 12-20 % slower than ABRSM asks; arpeggios-5/-24, -4/-11/-18/-26 and -15/-28/-30 (Levels 5-7) are 6-11 % faster; Level 8 at 4.6 equals RCM and is 5 % above ABRSM.
2. **Double 3rds and octaves.** advanced-4, advanced-12 and advanced-13 target 2.0 notes/second. ABRSM asks 3.1-3.6 at Grades 7-8, but in ONE key and hands separately (a). Keep your slower target and do not rotate these through 12 keys (also A10).
3. **Blocked chords.** arpeggios-25, -27, -29 and -13 sit at 1.2 chords/second from Level 5 to Level 8. The row above rises instead.
4. **Finger exercises.** No board sets a speed. Hanon's own instruction is 60 rising to 108 in sixteenths, that is 4.0 to 7.2 notes/second (a, [Hanon, preface to Part I](https://hanon-online.com/the-virtuoso-pianist-part-i)). So Hanon is by its author's design Level 5 to beyond-8 material; your Levels 0-4 Hanon steps (fingers-2, -15, -16) are slower adaptations, which is fine, but fingers-7 (Hanon 39-43 at Level 3 with 4.6) is not: Level 6, or target 2.7.
5. **In-position figures** (Alberti, five-finger, tremolo): c = 0.75, so the density cap is S / 0.75 = 2.7 at Level 1, 6.4 at Level 6, 7.9 at Level 8. accomp-1 (Alberti at Level 1, 2.5) is therefore legal, and accomp-35 (4.8 at Level 6) could go to 6.4: Mozart K. 545 I, a Level 6 piece in your library, needs about 8 at a normal Allegro (b).
6. **Connecting chords (c, no board).** Targets as changes per second: 0.4, 0.5, 0.6, 0.75, 0.9, 1.0, 1.2, 1.33, 1.5 for Levels 0-8. The check is against Comping: a medium swing at 140 with two chords a bar is 1.2 changes/second, so Connecting at level L must reach the harmonic rhythm that Comping asks at L. Your cadence steps (0.6 at every level from 0 to 8) do not rise at all.
7. **Left-hand patterns (c, no board).** Walking bass is one note per beat, so density is bpm / 60: 100, 112, 126, 160, 176, 200, 220 for Levels 2-8 (1.7 to 3.7). You have 100 at Level 2, 160 at Level 5 and nothing at Level 7. Stride has leaps (c = 1.8), so its cap is S / 1.8: quarter = 90, 110, 132, 160, 176, 196 for Levels 3-8. k-lh-8 (shell stride at Level 3, 132) is over its cap; accomp-17 ("up to tempo" at Level 8, 140) is under what stride repertoire needs (b).
8. **Comping (c, no board).** The tempo is the style's, not the level's: ballad 56-72, bossa 120-140, medium swing 120-160, up 200+. The level is set by load: chords per second x voicing complexity. Give each style a `bpm_floor` (ballad 50, pop 60, swing 80, bossa 100, mambo 140) below which the engine eases the form instead of the tempo.
9. **Reading (b: boards publish no speed; continuity is what is marked).** Cap for a single line at sight = S / 1.6: 1.1, 1.25, 1.4, 1.7, 2.1, 2.5, 3.0, 3.3, 3.7 for Levels 0-8, less for thicker textures. Your reading targets are not monotonic: 1.4 (L1), 2.9 (L3, over the cap), 1.4 (L4), 0.7 (L5), 1.4 (L6), up to 4.8 (L8).
10. **Improvisation.** A line of continuous 8ths equals the level's scale speed at quarter = 66, 80, 100, 120, 144, 160, 176 for Levels 2-8. The top of each form's range today (112, 126, 144, 160, 180, 200, 220) is 25-70 % above that. Keep "no upper limit" for the climb, but a PASS must not need more than the level's load: either the rule asks for 8ths in at most about half of the take, or the pass tempo is the lower figure. k-hlfast-1 to -4 (8.0-8.7 notes/second) are Level 10 by RCM's scale, not Level 8.

**Steps whose target breaks the level cap even with complexity counted** (id, level, target against level speed). Default fix: keep the level, lower the target to the cap; the area rounds decide case by case.

- Scales: k-sharm-3, -4 (L0: 3.7 against 1.8); k-sharm-1, -2 (L2: 4.0 against 2.2); k-sharm-45, -46 (L3: 4.0 against 2.7); k-switch-2, -3 (L3: 3.3); k-switch-4, -5 (L4: 4.0 against 3.3); k-switch-6 (L5: 4.8 against 4.0); k-switch-7 (L6: 5.9 against 4.8); fingers-7 (L3: 4.6).
- Fingers: k-indep-1, -9 (L1: 3.2 against 2.0); fingers-4, -5, k-indep-3, -10 (L2: 3.1-3.3 against 2.2).
- Hands apart: k-keyx-5 (L2: 3.3); k-indep-6, -11, k-keyx-3 (L3: 3.3 with two different hands).
- Building chords: k-sharm-7, -8 (L0: 4.5 against 1.8, the largest gap in the inventory).
- Time: k-vocab-1 (L2: 4.7); k-rhythm-1 (L2: up to 6.0); k-rhythm-9 (L3: 6.0).
- Comping and Solo piano: k-pop-2, k-pop-7 (L2: 3.3); k-pop-4 (L3: 4.4); k-lh-7 (L3: up to 4.7); k-lh-8 (L3: 2.2 with leaps).
- Reading: k-read-6 (L3: 2.9 at sight).
- Improvisation (for its designers): k-keylick-1 (L3: 4.2); k-istage-13, -19 (L2-3: 3.3-3.7); k-theory-10 (L6: 6.4); k-bebop-5, k-vocab-8 (L7: 6.0-7.0); k-hlfast-1 to -4.
- Repertoire steps placed two or three levels below your own library: k-classic-2 (Minuet in G at L1, library L2), k-classic-4 (Für Elise opening at L2, library L5).

### A3. Practice tempo

The rule is Engine 1 (3.2). Here are its answers to your questions, and the evidence.

| Your question | Answer |
|---|---|
| Opening tempo of a new exercise | best related record x transfer factor, between 50 % and 90 % of target; at the target if evidence is 115 % or more |
| How much speed transfers | 0.90 same step in a related key, 0.80 same family, 0.75 hands alone to together, 0.70 right to left hand, 0.60-0.75 across families (all c) |
| Step after a clean take | about 0.4 load units per second: 20 % at 2 notes/s, 12 % at 3, 7 % at 5, 4 % at 8; x 0.4-1.0 for evenness; x 1.5 while far below the personal best, x 0.6 above it |
| Drop after a miss | section 14 as written |
| Too easy | clean check take at target, then 120 %, then the ladder: other hand, together, new key, one axis, next step; two in a row = offer the next level |
| After a day / week / month / three months | 3 % / 9 % / 15 % / 20 % under the last clean tempo; half for passed steps; fast re-climb |
| Key rotation pulling the tempo down | cannot happen: a new key opens from the other keys' records x 0.90 or 0.80, not from a default |

Evidence and its limits:

- **A working success rate near 85 %** is where learning is fastest for a broad class of learning systems (a, [Wilson et al. 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6831579)). That result is for two-choice classification, so using it for motor practice is an analogy (c). It supports aiming the normal take at roughly 80-85 % clean and the challenge take well below.
- **Challenge point:** the best difficulty depends on the learner's skill; conditions that hurt performance in practice can help retention (a, [Guadagnoli and Lee 2004](https://experts.mcmaster.ca/scholarly-works/1313883)). It supports your challenge take, the easier take, and less rotation for novices.
- **Errors:** in a study of 17 advanced pianists learning a hard passage, the best results went with the fewest repeated errors and with errors addressed at once, not with more practice time (a, [Duke, Simmons and Cash 2009, JRME 56(4)](https://www.scribd.com/document/494219936/DukeEtAl2); I read the findings in summaries, for example [this one](https://hub.yamaha.com/music-educators/prof-dev/teaching-tips/12-practice-tips/), not the full paper). It supports "back to the last clean tempo at once" and looping a trouble spot.
- **Slow practice** is nearly universal and felt to be useful, but players themselves report that the movement at slow tempo can differ from the fast one (a, [Allingham and Wöllner, Psychology of Music 2022](https://sage.cnpereading.com/doi/10.1177/03057356221129650)). It supports early fast attempts (challenge takes) alongside the slow climb, and your rule that slow is not automatically easier.
- **Overnight consolidation** of keyboard sequences is real, and learning a second similar sequence straight after the first can reduce it (a, [Duke and Davis 2006, summary](https://www.bohrium.com/paper-details/procedural-memory-consolidation-in-the-performance-of-brief-keyboard-sequences/811914798185840641-5172)). It supports cold takes in a later session as the pass criterion, and a limit on new items of the same kind per session (A7).
- **Transfer factors and decay rates:** I found no study that gives numbers usable here. They are (c) and first in line for your data.

### A4. Variation: when each axis opens, what combines, how many

Opening level of each axis, by area (c unless marked). "-" = not used there.

| Axis | Technique carriers | Harmony, Comping, Solo piano | Pieces | Improvisation |
|---|---|---|---|---|
| E1 loudness level (p, mf, f) | 0 | 2 | 0 | 2 (dyn-p, dyn-f) |
| E2 crescendo, diminuendo | 1 | 4 | 2 (echo), 4 (long line) | 3 |
| E3 accents | 2 | 3 (comping accents) | 0 (beat 1), 1 (1 and 3) | 4 (off-beat) |
| E4 legato / staccato | 0 five-finger, 1 one octave, 4 full scale | 3 (stabs against pads) | 2 | - |
| E5 slur groups; a touch per hand | 2; 3 | - | 2; 4 | - |
| E6 balance between hands | 1 | 3 (line over chords) | 1 (RH louder), 3 (LH louder) | - |
| E7 swing | 1 Jazz, 3 Classical as a feel exercise | 2 | 1 where the rhythm allows | 1 |
| E8 pedal | - | 2 | 2 | - |
| M1 rhythm (long-short, dotted; triplets) | 3; 4 | 3 | - | 3 |
| M2 together, contrary; 3rd / 6th / 10th | 2; 7 | - | - | R7: 4; 5 |
| M3 start degree, direction, order | 2 | 2 | - | - |
| M4 inversion, voicing, hand split | 3 (arpeggios) | 2; 3 hand split (yours) | - | - |
| M6 left-hand pattern, comping rhythm | - | 2 | 2 (change the LH pattern of a tune) | - |
| M7 approach notes on the first note of each shape | 3 Jazz | - | - | R5: 4 |
| M9 new key | by level (yours) | one level later | 3 (first phrase), 5 (8 bars) | two levels later |
| T1 click on 2 and 4; on 1 only; silent bars; every 2, 4 bars | 2; 5; 6; 7, 8 | same | same | band replaces click |
| T2 slow and steady | 3 (yours) | 3 | 3 | 6 (ballad) |
| T3 behind / ahead of the beat | - | 5 Jazz | 4, groove pieces only (yours) | 4 (in code today), I suggest 5 |
| D1 from symbols; by ear; from memory | scales from memory always | 1; 3; 3 | 2 (8 bars from memory) | - |

Board backing: a loudness and a touch are set per scale in Trinity's technical work from the early grades, and staccato scales appear in its Grade 4 block (a, [Trinity technical work, Scribd copy](https://www.scribd.com/document/483583147/Piano-2018-20-digital-TW)); ABRSM asks staccato scales from Grade 5 hands separately and "legato or staccato" from Grade 6 (a, ABRSM syllabus above); LCM asks straight AND swung quavers on Grade 1 scales (a, LCM link above). All board scales are played from memory.

How many together, and the order of raising tempo and variation: rules 1-4 of Engine 4. In one line: **plain to 85 % of target, then one axis at a lower tempo, then that combination up to 95 % of the plain tempo, then the next axis.**

How much rotation (evidence):

- Random or interleaved order gave better results a day or two later than repeating one item, for beginning clarinettists (a, [Stambaugh 2011](https://digitalcommons.georgiasouthern.edu/music-facpubs/2)) and for trained pianists learning melodies, who nevertheless felt they had learned more from the fixed order (a, [Abushanab and Bishara 2013](https://pubmed.ncbi.nlm.nih.gov/23508339/)).
- With ten advanced clarinettists on real repertoire the advantage of interleaving was there but varied between raters (a, [Carter and Grahn 2016](https://pmc.ncbi.nlm.nih.gov/articles/PMC4989027)).
- Practising a left-hand leap at several distances instead of one gave only partial support for "more variety is better" (a, [Bangert, Wiedemann and Jabusch 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC4128393)).
- My reading (c): your rule "repeat until 2 clean takes, then visits of about 3 takes" is right. Rotation between KEYS and ITEMS is well supported; variation of the movement itself (register, distance) is not, so leaps and stretches should be practised at their real distance.

### A5. Level requirements: sensible for each area?

The rule is Engine 3. Verdict per area, then four proposed changes with reason and effect.

| Area | Verdict | What is wrong, if anything |
|---|---|---|
| Technique | right, with two faults | zero wrong notes punishes long takes; the timing limit has no floor in ms |
| Touch | right | the gate is the touch measure, the carrier only needs 95 % of notes; targets for a combination should be kappa x the plain target (control-21 at Level 7 asks the full 5.3 plus a crescendo) |
| Time | right | the gate must be timing in the bars WITHOUT a click; note accuracy is secondary |
| Harmony & voicings | too easy | two keys do not show a voicing is known |
| Comping, Solo piano | measures the wrong thing if graded on a click | at least one of the two cold takes must be with the band, no click (parameter `band_take = 1`) |
| Improvisation | (designed elsewhere) | needs from this engine: more takes per pass, because one take varies a lot (suggest 3 takes that keep the rule out of 4, over 2 sessions) |
| By ear, Sight-reading | right | the share that must be clean was never stated; I use 6 of 8, at most one "not" |
| Repertoire | slightly too easy | one clean run ever can be a lucky run |
| Promotion round | right | with a true 85 % clean rate the round is passed 87 % of the time; at 60 % clean, 54 %; at 50 %, 35 % (computed). A fair exam. |
| Combination from Level 4 | right | backed by Trinity |
| Course level by majority | acceptable | it hides a hole (course Level 5 with By ear at 1); show the profile next to the number |

**Proposed changes to frozen numbers (strong reason given; reject any of them and the rest still stands).**

1. **Error budget by length.** Reason: at a steady 0.5 % slip rate per note, a 16-note take is clean 92 % of the time, a 2-octave scale hands together (58 notes) 75 %, 4 octaves hands together (232 notes) 31 % (computed). The rule measures length. Change: allowed wrong or extra notes = floor(notes / 64). Effect: nothing changes below 64 notes; 4-octave takes go from 31 % to 97 % at that slip rate. One slip in 100 notes is also how a human examiner hears a "secure" scale (b).
2. **Timing floor in milliseconds.** Reason: 5.5 % of the gap at 5.9 notes/second is 9 ms. Trained pianists' note-to-note timing deviations in scales are of the order of a few milliseconds up to about 10 (a, [van Vugt, Jabusch and Altenmüller 2013](https://pmc.ncbi.nlm.nih.gov/articles/PMC3604639)), and wireless MIDI adds jitter of the same size (b). Change: limit = max(share x gap, 25 / 20 / 15 / 12 ms). Effect: nothing below about 3.5 notes/second; at Levels 6-8 the pass no longer depends on the cable.
3. **Keys for chord work.** Reason: the skill in Harmony IS doing it in any key; a ii-V-I passed in C and F says little at Level 5. Change: `min_keys` 2 / 4 / 6 / 12 for Levels 0-2 / 3-4 / 5-6 / 7-8 in Harmony, Comping and Solo piano, the keys chosen by the engine. Effect: more passes, softened by your standing rule (a step mastered in several keys passes in a related new key faster: one cold take).
4. **"Kept" for Repertoire.** Reason: performance on the day is not learning (the distinction behind the challenge-point work, a). Change: "learned" stays as it is; a level's three pieces must include ONE that was played clean again, cold, at least two sessions later. Effect: about one extra run per level.

### A6. Level test: the probes

General rule (one test engine): start each sub-area at the level predicted from sub-areas already tested (A1 order); one take at 90 % of target (yours); clean = up one level; not = down one; almost = one more probe at the same level, a different step. Stop when the learner is clean at L and not clean twice at L + 1. A probe must be plain (no axis), under 20 seconds, in a key open two levels earlier, and must be failed by a player one level lower. One clean take at 90 % shows the level is PLAUSIBLE, which is all the test is for.

| Sub-area | Band 0-2 | Band 3-5 | Band 6-8 | What a clean take proves |
|---|---|---|---|---|
| Scales | scales-1, scales-17, scales-3 | scales-3 in a Level 3-4 key at level speed, k-switch-3, scales-9; J: scales-29, scales-21 | scales-10, scales-8, scales-14; J: scales-38, scales-12 | thumb passing and evenness at the level's density; from 3, key fluency; from 6, four octaves and hands in intervals |
| Arpeggios | arpeggios-1, arpeggios-23 | arpeggios-3, arpeggios-2, arpeggios-5 | arpeggios-4, arpeggios-19, arpeggios-31 | the shift without a gap; chord shapes in the hand |
| Fingers | k-first-5, fingers-3, fingers-15 | k-indep-2, fingers-16, k-keyx-1 | fingers-11, advanced-4, advanced-3 | independence in position; from 6, double notes and octaves (ONE take only, risk = high) |
| Hands apart | k-indep-14, k-keyx-5 | k-indep-6, k-keyx-3, k-indep-5 | k-indep-8, advanced-6, advanced-11 | two different jobs at once; from 5, 3:2 and 4:3 |
| Dynamics | control-19, control-20, control-5 | control-14, control-15, control-16 | control-13, control-21, control-24 | velocity bands held, then a controlled slope, then soft at speed |
| Balance | control-28, control-29 | control-6, control-7, control-35 (C) / control-36 (J) | control-37 / -38, control-39 / -40, control-25 | a level difference between hands, then between voices in one hand |
| Articulation | control-17, control-31, control-22 | control-23, control-18, control-2 | control-9, advanced-12 | note length held while the notes stay even |
| Pedal | (not required at 0-1) control-10, k-pedal-1 | k-pedal-2, k-pedal-5 | k-pedal-7, k-pedal-3 | clean change with the harmony; from 6 with no marks |
| Pulse | k-rhythm-17, k-rhythm-19, k-rhythm-20 | k-rhythm-21, k-rhythm-26, k-rhythm-22 | k-rhythm-23, k-rhythm-24, k-rhythm-25 | the beat is kept when the click thins out |
| Subdivision | (thin at 0-1) k-rhythm-8 | k-rhythm-9, k-rhythm-10, k-rhythm-11 | k-rhythm-12, k-rhythm-14, k-rhythm-15 | switching the division of the beat without moving the beat |
| Odd meters | - | - | k-rhythm-4, k-odd-1, k-odd-7 | grouping in 5, 7 and 9 |
| Building chords (C) | k-first-10, k-sharm-43, voicings-2 | k-sharm-9, k-sharm-49, k-sharm-51 | cadences-18, cadences-22, cadences-24 | the chord found at once from the staff or symbol |
| Building chords (J) | k-sharm-71, k-sharm-66, voicings-3 | voicings-18, voicings-4, k-sharm-15 | k-sharm-61, jazz-4, k-sharm-26 | the voicing type of the level in the hand |
| Connecting (C) | cadences-1, k-vl-1, cadences-3 | k-vl-4, cadences-2, cadences-10 | cadences-16, cadences-13, cadences-26 | smallest motion between chords, in time |
| Connecting (J) | k-vl-1, k-cadlib-27, k-vl-3 | k-cadlib-1, k-cadlib-6, k-cadlib-30 | k-cadlib-34, k-cadlib-20, k-cadlib-12 | a ii-V-I family in the level's voicing, in a key the engine picks |
| Comping (J) | (none at 0-1) k-first-11, k-pop-1 | k-brazil-3, accomp-6, k-comp-17 | k-tune-3, k-comp-10, k-ctx-13 | voicing and rhythm together against a band |
| Bass (C) | accomp-21, accomp-22, accomp-23 | accomp-24, accomp-25, accomp-26 | accomp-27, accomp-28, accomp-29 | a bass line in the pattern of the level |
| Bass (J) | k-lh-1, k-lh-19, accomp-2 | accomp-5, k-souljazz-3, k-cadlib-7 | k-lh-10, k-cadlib-13 (nothing at 7) | roots, then approach notes, then a walking line through changes |
| Left-hand harmony (C) | accomp-30, accomp-1, accomp-31 | accomp-32, accomp-33, accomp-34 | accomp-35, accomp-36, accomp-37 | the accompaniment figure of the level, even |
| Left-hand harmony (J) | k-lh-3, k-lh-5, k-comp-9 | k-lh-8, accomp-3, k-comp-12 | accomp-4, voicings-17, accomp-14 | shells, then stride and rootless comping under a simple right hand |
| Harmonize (C) | k-rbr-1, k-rbr-2, k-rbr-4 | k-rbr-7, k-rbr-10, k-rbr-45 | k-rbr-46, k-rbr-38, k-rbr-51 | a correct chord chosen for a melody note by rule, in time |
| Harmonize (J) | k-rbr-1, k-rbr-2, k-rbr-4 | k-rbr-8, k-rbr-9, k-rbr-16 | k-rbr-17, k-ctone-4, k-ctone-7 | same, with 7ths, inserted ii-Vs and tensions |
| Chord melody (J) | - | k-harm-13 (5 only) | k-tex-42, k-harm-4, k-harm-8 | melody on top of a full texture; probes must use public-domain melodies |
| Melody by ear | k-ear-1, k-ear-2, k-ear-4 | k-ear-24, k-ear-30 / k-phrase-1, k-ear-31 / k-phrase-2 | k-ear-9, k-ear-32 / k-phrase-4, k-ear-33 / k-phrase-5 | heard once, played back; the length is the level |
| Harmony by ear | - | k-ear-26, k-ear-29, k-ear-5 | k-ear-6 / k-ear-10, k-ear-12, k-ear-15 (J) | bass line, then the chords of a progression |
| Transposition | k-ear-17, k-ear-18 | k-ear-19, k-ear-8, k-ear-20 | k-ear-21, k-ear-22, k-ear-23 | the melody held as scale degrees, not as keys |
| Sight-reading | k-first-7, k-read-2, k-read-4 | k-read-5, k-read-7, k-read-8 | k-read-10, k-read-11, k-read-13 (C) / k-read-14 (J) | continuity first on unseen notes |

Noted for the area rounds: k-ear-7 ("Harmonize a melody with I, IV, V", Classical Level 8) is Level 3 content; Bass (J) has no Level 7 probe; Subdivision cannot be tested below Level 2.

### A7. Daily workout

**General rule (same engine as selection).** Minutes per area = total x baseline share for (level, track), then shifted by the selection scores (a lagging sub-area takes up to a third of the session, yours). No block under 4 minutes; an area that would get less takes turns across sessions and must appear at least once in a coverage window of `ceil(4 x open areas / session minutes)` sessions.

**Order inside every session.** (1) Owed cold checks and reviews, at most 15 % of the time. (2) Technique. (3) New material, while fresh. (4) Harmony and left hand. (5) Reading and By ear, fresh items. (6) Touch and Time, mostly on a learned piece. (7) Repertoire or improvisation. (8) The last 2 minutes: something the learner plays well; no challenge take, no new axis (yours).

**New, climbing, review, challenge.**

| | Beginner (0-2) | Middle (3-5) | Strong (6-8) |
|---|---|---|---|
| New material (share of takes) | 20 % | 25 % | 30 % |
| Climbing known material | 55 % | 45 % | 35 % |
| Review and cold checks | 25 % | 20 % | 15 % |
| Challenge takes (inside the above) | 1 in 12 | 1 in 8 | 1 in 7 |
| New steps per session | 1 per 10 minutes, at most 1 per sub-area | 1 per 8 minutes | 1 per 6 minutes |

(c); the cap on new steps leans on the consolidation finding in A3.

**10-minute session (all levels).** Three blocks only: one owed check (about 1 minute), one 4-minute skill block chosen by score, one 5-minute application block (a piece, a standard or an improvisation form, with one Touch or Time variation take inside it). Rotation weights for the skill block over five sessions:

| | Classical | Jazz | Both |
|---|---|---|---|
| Level 1 | Technique 2, Reading 1, Harmony or Solo piano 1, By ear or Time 1 | Technique 2, Harmony or Solo piano 1, Improvisation 1, By ear or Reading 1 | Technique 2, Improvisation 1, Reading 1, Harmony / Solo / Ear 1 |
| Level 4 | Technique 1, Harmony 1, Solo piano 1, Reading 1, By ear 1 | Technique 1, Harmony 1, Comping or Solo piano 1, Improvisation 2 | Technique 1, Harmony 1, Comping / Solo 1, Improvisation 1, Reading / Ear 1 |
| Level 7 | Technique 1, Harmony or Solo 1, Reading or Ear 1, Touch on a piece 2 | Harmony 1, Comping 1, Solo piano 1, Improvisation 2 | Technique / Harmony 1, Comping / Solo 1, Improvisation 2, Reading / Ear 1 |

**20, 40 and 60 minutes.** Baseline minutes, written Classical / Jazz / Both. "rot." = one 4-minute block shared by the areas marked, taking turns. Every column sums to its total (checked by script).

*Level 1*

| Area | 20 min | 40 min | 60 min |
|---|---|---|---|
| Technique | 5 / 4 / 4 | 8 / 7 / 7 | 12 / 10 / 10 |
| Touch | in the piece | 4 rot. with Time / 4 rot. / 4 rot. | 5 / 4 / 4 |
| Time | in the piece | (same block) | 5 / 5 / 4 |
| Harmony | 4 rot. with Solo, Ear / 4 rot. with Solo, Ear, Reading / 4 rot. | 4 / 4 / 4 | 6 / 6 / 6 |
| Solo piano | (same block) | 4 / 4 / 4 | 5 / 6 / 5 |
| Comping | - (no steps below Level 2) | - | - |
| Improvisation | - / 4 / 4 | - / 7 / 6 | - / 10 / 8 |
| Sight-reading | 4 / (rot.) / (rot.) | 5 / 4 / 4 | 7 / 5 / 6 |
| By ear | (rot.) | 4 / 4 / 4 | 5 / 5 / 5 |
| Repertoire | 7 / 8 / 8 | 11 / 6 / 7 | 15 / 9 / 12 |

*Level 4*

| Area | 20 min | 40 min | 60 min |
|---|---|---|---|
| Technique | 4 / 4 / 4 | 6 / 5 / 5 | 9 / 7 / 7 |
| Touch | in the piece | 4 rot. with Time / 4 rot. / 4 rot. | 5 / 4 / 4 |
| Time | in the piece | (same block) | 5 / 4 / 4 |
| Harmony | 4 rot. with Solo / 4 rot. with Comping, Solo / 4 rot. | 5 / 5 / 5 | 7 / 7 / 6 |
| Solo piano | (same block) | 5 / 5 / 5 rot. with Comping | 7 / 7 / 6 |
| Comping | - / (rot.) / (rot.) | - / 5 / (rot.) | - / 7 / 5 |
| Improvisation | - / 5 / 4 | - / 7 / 6 | - / 10 / 8 |
| Sight-reading | 4 rot. with Ear / in the standard / - | 4 / 4 rot. with Ear / 4 rot. | 5 / 4 / 4 |
| By ear | (same block) | 4 / (rot.) / (rot.) | 5 / 4 / 4 |
| Repertoire | 8 / 7 / 8 | 12 / 5 / 11 | 17 / 6 / 12 |

*Level 7*

| Area | 20 min | 40 min | 60 min |
|---|---|---|---|
| Technique | 4 / 4 rot. with Harmony / 4 rot. | 6 / 5 / 5 | 8 / 7 / 6 |
| Touch | in the piece | 5 rot. with Time / 4 rot. / 4 rot. | 6 / 4 / 4 |
| Time | in the piece | (same block) | 4 / 4 / 4 |
| Harmony | 4 rot. with Solo, Reading, Ear / (rot.) / (rot.) | 4 / 5 / 4 | 6 / 7 / 6 |
| Solo piano | (rot.) / 4 rot. with Comping / 4 rot. | 4 / 5 / 5 rot. with Comping | 5 / 7 / 5 |
| Comping | - / (rot.) / (rot.) | - / 5 / (rot.) | - / 7 / 5 |
| Improvisation | - / 6 / 5 | - / 8 / 7 | - / 12 / 9 |
| Sight-reading | (rot.) | 4 / 4 rot. with Ear / 4 rot. | 5 / 4 / 4 |
| By ear | (rot.) | 4 / (rot.) / (rot.) | 4 / 4 / 4 |
| Repertoire | 12 / 6 / 7 | 13 / 4 / 11 | 22 / 4 / 13 |

Why these shapes (c): a beginner's motivation rides on pieces, so Repertoire and Technique lead; at Level 4 the harmony family grows because it is where most adults are weakest; at Level 7 a classical player's Touch and Time are carried by the pieces, and a jazz player's centre is improvisation over a standard, with the standard itself (Repertoire) small because comping, soloing and left hand are practised ON it.

### A8. Pieces as material

**Where a piece should carry the work instead of a separate exercise** (c). An exercise is better when one parameter must be isolated for the first time; a piece is better as soon as the parameter has to serve a phrase.

| Sub-area | Levels | Variation (axis) | Pieces from your library |
|---|---|---|---|
| Dynamics | 0-1 | accent on beat 1; whole phrase loud, then soft (exercises stay primary) | Gurlitt First Lessons 1-6, Türk The Merry Boy, Beethoven Ode to Joy |
| | 2-3 | echo; crescendo to the top of the phrase | Clementi Sonatina in C (I), Petzold Minuet in G, Burgmüller Arabesque, Schumann Soldiers' March |
| | 4-5 | a long line over 4-8 bars; sudden soft | Schumann First Loss, Beethoven Sonatina in F, Burgmüller Ballade, Chopin Prelude in E minor |
| | 6-8 | terraced loud / soft / very soft; long crescendo hands together; soft at speed | Chopin Prelude in C minor, Beethoven Pathétique (I), Debussy Arabesque No. 1 |
| Balance | 1-2 | right hand louder | Mozart Minuet in F, Schumann Melody, Petzold Minuet in G, Musette in D |
| | 3-4 | left hand louder; top note of a chord | Schumann The Wild Horseman, Tchaikovsky Old French Song, Bach chorales (Level 3-4 sets) |
| | 5 | melody over a flowing accompaniment | Mozart K. 545 (II), Mendelssohn Venetian Gondola Song, Chopin Prelude in E minor, Schumann Of Foreign Lands and Peoples |
| | 6-8 | melody and accompaniment inside one hand | Mendelssohn Op. 19 No. 1, Beethoven Pathétique (II), Schubert Impromptu in G-flat, Chopin Étude in A-flat, Liszt Consolations |
| Articulation | 0-1 | all legato; all staccato | Gurlitt The Chase, Türk pieces |
| | 2-3 | two-note slurs; staccato under legato | Petzold Minuets, Handel Gavotte in G, the Level 3 Minuets and Polonaises |
| | 4-5 | a touch per hand | Bach Inventions 1, 4, 8, Little Preludes, Clementi Sonatina in G |
| | 6-8 | all staccato hands together; portato | Bach Invention 13, Scarlatti Sonata in C minor, Schubert Moment musical in F minor, Mozart K. 331 variations |
| Pedal | 2 | direct pedal on cadence chords | Tchaikovsky Morning Prayer |
| | **3 (no steps today)** | legato pedal on each harmony | Bach chorales (Level 3), Tchaikovsky Old French Song |
| | 4-5 | syncopated pedal | Schumann First Loss, Beethoven Für Elise, Chopin Prelude in E minor, Burgmüller Harmony of the Angels |
| | 6-7 | pedal with no marks | Chopin Prelude in A, Liszt Consolation No. 1, Chopin "Raindrop", Schumann Träumerei |
| | **8 (no steps today)** | half pedal, long pedals | Debussy Clair de lune, Beethoven Pathétique (II), Brahms Intermezzo in A |
| Pulse | 0-1 | every beat; rests counted | Türk The Quarter Rest, Beyer Nos. 38-40 |
| | 2 | click on 2 and 4 | Schumann Soldiers' March, Clementi Sonatina in C (III) |
| | 3-5 | slow and steady; click on 1 only | Bach Little Preludes BWV 924 and 999, Prelude in C, Kuhlau Sonatina Rondo |
| | 6-8 | silent bars; very slow; behind the beat on groove pieces | Bach Sarabandes (French Suite 5, Partita 1), Joplin Solace, The Entertainer |
| Subdivision | 1-3 | swing feel on running 8ths; dotted rhythm | Petzold Minuet in G, Czerny Eight-Measure Exercises, Schumann Soldiers' March |
| | 4-5 | syncopation; 6/8 | Joplin School of Ragtime Exercises 1-6, Joplin Solace, Mendelssohn Venetian Gondola Song, Burgmüller Tarantella |
| | 6-8 | 3 against 2; 4 against 3 | Debussy Arabesque No. 1, Chopin Fantaisie-Impromptu |
| Building / Connecting chords | 3-6 | "block the harmony": play a broken-chord piece as one chord per bar or beat | Bach BWV 924, BWV 999, Prelude in C; Burgmüller Harmony of the Angels; chorales as four-part chords |
| Solo piano (Bass, Left-hand harmony) | 1-4 | change the left-hand pattern under a known tune: block, broken, Alberti, waltz, then stride | Ode to Joy, Beethoven Ukrainian Folk Song; Jazz: Down by the Riverside, Careless Love, When the Saints |
| Melody by ear, Transposition | 1-7 | first phrase with the score hidden, then in a nearby key | any learned piece at Levels 0-3; later a Bach invention subject or a chorale phrase |
| Sight-reading | 2-8 | NOT a learned piece: unlearned library items two levels below the learner's playing level, first 8 bars, each used once | about 110 items at Levels 0-2 (70 Czerny and Burgmüller studies, 40 pieces) for Reading 2-4; chorales for Reading 6-8 |
| From memory (no steps today) | 1-8 | a learned 8-bar section with the score hidden | any learned piece |
| Odd meters | - | nothing in the library is in 5 or 7 | exercises stay |

For Jazz the "piece" is the standard's chord changes: the variation axes are comping rhythm, left-hand pattern, feel, key and reharmonisation, exactly your rule that a standard stays with the learner across levels. Any step that needs the tune itself must use a public-domain melody; I have not relied on one anywhere in this round.

**How learners will actually meet it (all through the existing engines).**

1. A learned 8-bar excerpt is a CARRIER in the variation engine, next to exercises and licks. No separate feature.
2. Daily workout: in every Touch or Time block at least one visit in three uses a piece carrier when the learner has one. Where a level has fewer than three exercise steps (Pedal 3 and 8, most of Touch 5-8), the piece carrier is the default.
3. By topic: each Touch and Time page lists "On your pieces" first.
4. Piece coach: the moment a section is learned, one variation take is offered ("the same 8 bars, right hand louder").
5. By key: a learned piece in the key joins the rotation.
6. Unlocking: an axis opens on a piece if its opening level is at most max(sub-area level + 1, level of the piece). The learner of the Minuet in G then sees echo, right hand louder, two-note slurs and swing, not only "accent on beat 1".
7. The excerpt is the 8 bars tagged richest for that axis, not always bars 1-8.
8. Counting: a piece-carried pass is one of the level's required passes; where the level also has exercises, at least one pass must be on an exercise.

### A9. Selection and hands

The formula and weights are Engine 5 (3.6). The rest of the rule:

**When to stop working on a weakness** (c):

- at most one third of a session on one lagging sub-area (yours), and at most half of a session on weakness-driven choices altogether;
- leave an item after 3 takes in a row that are not clean (your easier-take rule runs first), or after 6 takes with no gain in tempo;
- every block ends on a clean take: if the last take was a miss, one more take at the last clean tempo closes the block;
- at least a fifth of every session goes to the learner's strongest or chosen area.

**May a strong area run ahead?** Yes, without limit, except along the dependency edges of A1: the engine does not SUGGEST B more than two levels above its prerequisite A. Technique at Level 7 with By ear at Level 2 is fine; Comping at Level 6 on Connecting at Level 3 is not suggested. A clean probe take removes the cap.

**Reviews.** After a pass, the step is owed again after 1, 3, 7, 16 and 35 sessions (c). Spacing has to grow with the retention you want: in a study of 1,350 people the best gap fell from about 20-40 % of a one-week delay to 5-10 % of a one-year delay (a, [Cepeda et al. 2008](https://pubmed.ncbi.nlm.nih.gov/19076480/); that study is about facts, so (c) for motor skills). For piano sequences, practice sessions a day apart beat sessions minutes or hours apart (a, [Simmons 2012, as reviewed here](https://pmc.ncbi.nlm.nih.gov/articles/PMC5553926)).

**Hands: the rule.** Let r = slower hand's clean density / faster hand's, on the same step and key.

- r above 0.92: equal shares (the difference is noise).
- otherwise the weaker hand gets a share of the hands-alone takes of `min(67 %, 50 % + 0.8 x (1 - r))`: 58 % at r = 0.90, 62 % at 0.85, the 2-to-1 ceiling from r = 0.79 down (computed).
- Hands together opens when each hand is at 70 % of target; a clean hands-together take counts for both (yours).
- The left hand is usually the weaker one for a reason: classical repertoire simply trains it less (a, noted in [Bangert et al. 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC4128393)).

**Where the hands should NOT be equal** (data on the step, not logic):

| Area | Rule |
|---|---|
| Scales, Arpeggios, Fingers | equal; both hands are examined by every board |
| Bass, Left-hand harmony | left hand only; no right-hand form |
| Comping | right-hand and two-hand voicings with a band; left-hand voicings belong to Solo piano |
| Building / Connecting chords (J) | rootless and shell voicings: left hand first, 2 to 1; the right hand gets them from Level 5 for two-hand voicings |
| Balance | both directions required, right-over-left twice as often (it is what repertoire asks) |
| Melody by ear | right hand; left from Level 3 (k-ear-25) |
| Improvisation lines | right hand; left-hand line at most a fifth of takes (levels are for that round) |
| Sight-reading | from Level 2 the skill IS two hands; no balancing |
| Double notes, octaves, tremolo (risk = high) | equal, but capped per session (A10) |

### A10. What the app cannot measure, and how the order of learning protects the player

| Not measured | Risk | Protection built into the engines or the order |
|---|---|---|
| Tension | pain, injury; speed bought with force | `risk = high` on octaves, double 3rds and 6ths, tremolo, repeated chords, 10ths: at most 4 takes in a row and 4 minutes a session (5 from Level 6), step up halved, no challenge take, never together with f or ff below Level 7. Fatigue signature the engine CAN see: across consecutive takes the evenness gets worse while the velocity creeps up; two such takes end the block (c) |
| Hand span | forcing a stretch | every step with a 9th or 10th has a rolled or reduced form as data; RCM prints small-hand alternatives for its octave tests (a, RCM chart above) |
| Fingering | a habit that caps speed later | fingering is shown on the untimed take; two things are measurable: (i) unevenness that returns at the same note (you have this); (ii) in a legato scale, a gap between key release and the next onset at a place where the standard fingering needs no lift. Either one triggers one slow take with the fingering shown (c) |
| Posture, hand shape | set in the first weeks | a 5-second prompt before the first take of a session at Levels 0-2, never graded; k-first-1 stays untimed and unpassable by the app alone; flag for the teacher |
| Tone | harsh or dead sound | proxies only: evenness of velocity inside a phrase, legato overlap, pedal clarity. Never a pass condition |
| Phrasing, musical interest | playing "correctly" and emptily | not graded (yours). Offer a model, a recording to listen back to, and a self-rating that changes nothing in the levels. Word feedback about the sound, not the fingers (b: an outward focus of attention helps motor performance) |
| Velocity is not loudness | keyboards differ | a 20-second calibration per instrument (play soft, medium, loud); bands are relative to it. Unweighted keys: Touch above Level 3 is marked unreliable |
| Microphone | no velocity, pedal or hands | exception X2: Touch, Pedal and hands-together timing cannot pass on a microphone |
| Practising errors in | the wrong note becomes the habit | "back to the last clean tempo at once"; after two misses at the same place the engine loops that spot, as the piece coach does (general rule, not only for pieces) |
| Speed without evenness | scrambling | the step up is multiplied by evenness (q); a clean but rough take earns 40 % of the step |

General or piano-only: the tempo, measurement, passing, variation, selection and feedback engines are general. Piano-only data: hands, pedal, velocity as loudness, thumb passing, hand span.

---

## 5. Tests: each general rule run on every area, for three players

Players: **B** = beginner at Level 1, **M** = middle at Level 4, **S** = strong at Level 7. The tempo table was produced by running the rule as code; nothing in it is hand-adjusted.

### 5.1 Tempo engine

Columns: target; load against the level cap; opening tempo from evidence; the tempos after each clean, even take until 95 % of target; the tempo after a take with 80 % of the notes; the return after 30 days away (step not yet passed); the challenge take once at target.

| Who | Area: step | Target, quarter (notes/s) | Load / cap | Evidence used | Opens at | Clean takes | After 80 % | After 30 days | Challenge |
|---|---|---|---|---|---|---|---|---|---|
| B | Technique: scales-17 | 60 (2.0) | 2.0 / 2.0 | scales-1 at 1.8, same family | 42 (1.4) | 50, 60 | 58 | 50 | 72 |
| B | Touch: control-20 | 60 (2.0) | 2.0 / 2.0 | the plain octave at 2.0, one axis | 50 | 60 | 58 | 50 | 72 |
| B | Time: k-rhythm-19 | 120 (2.0) | 2.0 / 2.0 | k-rhythm-17 at 108 | 84 | 100, 120 | 116 | 100 | 144 |
| B | Harmony: k-vl-1 | 100 (0.4) | 0.7 / 2.0 | k-first-10 block chords | 76 | 92, 100 | 96 | 84 | 116 |
| B | Comping: k-pop-1 (Level 2) | 100 (1.1) | 1.9 / 2.2 | block chords only, weak | 60 = groove floor, easier form first | 72, 88, 100 | 96 | 84 | 116 |
| B | Solo piano: accomp-1 | 75 (2.5) | 1.9 / 2.0 | arpeggios-22 left-hand broken chords | 50 | 60, 72 | 72 | 63 | 88 |
| B | Improvisation: form 1d | 84 | 0.9 / 2.0 | form 0c at 72 | 70 = floor | 84 | 80 | 69 | 100 |
| B | By ear: k-ear-3 | untimed | - | - | tempo engine idle (`fixed`) | - | - | - | - |
| B | Reading: k-read-2 | 84 (1.4) | 1.7 / 2.0 | earlier fresh items at 72 | 63 | 76, 84 (each on a new item) | 80 | 69 | 100 |
| B | Repertoire: k-first-9 | 88 (1.5) | 1.8 / 2.0 | hands alone at 80 | 60 | 72, 88 | 84 | 72 | none (piece) |
| M | Technique: scales-21 | 99 (3.3) | 3.3 / 3.3 | parent major scale at 3.3 | 88 | 99 | 96 | 84 | 116 |
| M | Touch: control-15 | 75 (2.5) | 2.5 / 3.3 | plain chromatic at 3.3, one axis | 66 | 75 | 72 | 63 | 88 |
| M | Time: k-rhythm-26 | 100 (3.3) | 3.3 / 3.3 | the same 8ths with a full click | 88 | 100 | 96 | 84 | 116 |
| M | Harmony: k-cadlib-6 | 120 (1.0) | 2.0 / 3.3 | shells on the same ii-V family | 60, after one untimed take | 72, 88, 104, 120 | 116 | 100 | 144 |
| M | Comping: k-brazil-8 | 150 (2.5) | 3.2 / 3.3 | k-brazil-3 at 120 | 100 = groove floor, easier form first | 116, 132, 150 | 144 | 126 | 176 |
| M | Solo piano: accomp-3 | 100 (1.7) | 3.0 / 3.3 | k-keyx-4 bass leaps at 120 | 88 | 100 | 96 | 84 | 116 |
| M | Improvisation: form 4c | 126 | 2.9 / 3.3 | form 3d at 110 | 100 = floor | 116, 126 | 120 | 104 | 144 |
| M | By ear: k-ear-8 | 88, fixed | - | - | 88; difficulty moves by length and key | - | - | - | - |
| M | Reading: k-read-7 | 84 (1.4) | 2.7 / 3.3 | k-read-5 items at 80 | 72 | 84 | 80 | 69 | 100 |
| M | Repertoire: k-classic-6 | 66 (4.4) | 3.3 / 3.3 | broken chords at 2.1 | 38, click on the 8th = 76 | 46, 54, 63 | 63 | 56 | none (piece) |
| S | Technique: scales-8 | 120 (4.0) | 5.3 / 5.3 | four-octave scales at 5.3 | 92 | 100, 108, 116 | 116 | 100 | 144 |
| S | Touch: control-21 | 80 (5.3) | 5.3 / 5.3 | scales-10 at 5.3, one axis | 69 | 76 | 76 | 66 | 96 |
| S | Time: k-rhythm-24 | 130 (4.3) | 4.3 / 5.3 | k-rhythm-23 at 120 | 108 | 120, 130 | 126 | 108 | 152 |
| S | Harmony: k-cadlib-20 | 120 (1.3) | 3.1 / 5.3 | rootless A / B, left hand only | 60, after one untimed take | 72, 88, 104, 120 | 116 | 100 | 144 |
| S | Comping: k-comp-10 | 150 (1.7) | 4.1 / 5.3 | k-cadlib-20 at 120 | 88 | 104, 116, 132, 144 | 144 | 126 | 176 |
| S | Solo piano: accomp-11 | 86 (1.4) | 3.3 / 5.3 | stride with octaves at 110 | 69 | 80, 86 | 80 | 72 | 100 |
| S | Improvisation: form 7a | 160 pass tempo | 5.3 / 5.3 | form 5b at 150 | 132 | 144, 152, then no upper limit | 152 | 132 | 192 |
| S | By ear: k-ear-22 | 108, fixed | - | - | 108 | - | - | - | - |
| S | Reading: k-read-11 | 76 (1.3) | 4.2 / 5.3 | k-read-9 items at 80, other texture | 46 | 52, 58, 66, 72, 76 (five new items) | 72 | 63 | 88 |
| S | Repertoire: k-classic-9 | 104 (6.9) | 5.2 / 5.3 | Hanon 16-20 at 4.8 | 60 | 69, 76, 84, 92, 100 | 100 | 88 | none (piece) |

Your known fault, re-run: a player with 4.6 notes/second in Hanon meets a new Level 3 scale (target quarter = 81, 2.7 notes/second). Evidence 2.9, so no untimed take; opens at 72 (2.4); one clean take lands on 81. Before: opened at 1.5.

**Results that were musically wrong, and the rule changes they caused** (the examples were left alone):

1. With a 25 % ceiling on the step, new rootless voicings went 60, 76, 96, 120 in three takes. The ceiling is now 20 %, your own largest step.
2. Band material opened at 50 for the beginner. A groove that slow is harder, not easier (your density curve). Hence `bpm_floor`, and "ease the form, not the tempo" when the floor is far above the evidence.
3. With c = 1.4, ABRSM's own Grade 7 requirement (scales a 3rd apart at 4.0) broke the Level 7 cap. c is now 1.33, the ratio in ABRSM's table.
4. A four-part chorale at sight came out above the Level 7 cap with "at sight x 2" and 0.5 per extra voice. Now x 1.6 and 0.35 per voice.
5. The Prelude in C opened at quarter = 38, which no one can feel. The density (2.5 notes/second) is fine; the click was wrong. Hence the rule that the click moves to the note value that gives 0.4-1.0 s.
6. Form 7a at its upper range (200) has a load of 7, far above Level 7. The pass tempo is the load-capped one (160); the range above it stays open as climb, not as requirement.

Still doubtful: the strong player needs five fresh chorales to reach the reading target, because the only evidence is another texture. If your data shows reading transfers better between textures than tau = 0.8, this shortens.

### 5.2 Measurement engine

Each cell: the sample take, then the verdict. Limits are the level defaults of 3.3.

| Area: step (B / M / S) | Beginner, Level 1 | Middle, Level 4 | Strong, Level 7 |
|---|---|---|---|
| Technique: scales-17 / scales-21 / scales-8 | 15 of 15 notes, spread 10 % (12 allowed): **clean** | 58 notes, 1 wrong (none allowed under 64), spread 6 %: **almost**, "Notes: 1 wrong, bar 3, right hand" | 232 notes, 2 slips (3 allowed), spread 16 ms (14 allowed): **almost**, "Timing: 16 ms, 14 allowed, worst at the turn" |
| Touch: control-20 / control-15 / control-21 | 12 of 15 notes inside the soft band (80 % needed): **clean** | 78 % inside the band (85 needed): **almost**, "Loudness: 78 % in the band, 85 needed, too loud at the top" | slope rises through all four octaves, notes 98 %: **clean** |
| Time: k-rhythm-19 / -26 / -24 | spread 14 % (12 allowed, 18 is the "almost" edge): **almost** | click on 2 and 4, spread 6 % (7 allowed): **clean** | back in 9 % early after two silent bars (limit 4 % x the root of 8 silent beats = 11 %, Round 4's drift rule): **clean** (corrected in Rounds 4 and 12; a flat 5.5 % was wrong) |
| Harmony: k-vl-1 / k-cadlib-6 / k-cadlib-20 | every chord complete, chord notes within 50 ms (60): **clean** | 1 wrong note in 8 chords: **almost**, "Notes: the 7th of bar 5 was B-flat, A-flat written" | **clean** |
| Comping: k-pop-1 / k-brazil-8 / k-comp-10 | 15 % spread against the band (12): **almost** | stabs held 70 % of the written length (short = under 50 %): **almost**, "Length: 70 %, 50 % needed" | **clean** |
| Solo piano: accomp-1 / accomp-3 / accomp-11 | **clean** | 88 % of notes, leaps missed: **not**; tempo one mark down | **clean** |
| Improvisation: 1d / 4c / 7a | 6 of 8 bars land on a chord tone (80 % needed): **almost** | guide tones reached in 88 % (85): **clean** | rule kept 92 % (90) but a stop of 2 beats: **not**, "Continuity: a stop of 2 beats in bar 11" |
| By ear: k-ear-3 / k-ear-8 / k-ear-22 | 3 of 3: **clean** | 7 of 8 notes: **almost** | **clean** |
| Reading: k-read-2 / -7 / -11 | 87 % of notes, no stop: **clean** | 90 %, one stop of 1.5 beats: **almost** | 80 % (85 needed): **almost** |
| Repertoire: k-first-9 / k-classic-6 / k-classic-9 | 96 %, in time: **clean** | 97 %: **clean** | 93 % (95 needed): **almost** |

Checked for sense: the same verdict rule gives "not" only for a broken pulse, a long stop or under 90 % of the notes, which is what a teacher would call "not yet"; one wrong note in a short take is "almost", never "not".

### 5.3 Variation engine

What the engine offers next on the same steps (maximum axes: B 1, M 3, S 3; required for the level: B 0, M 1, S 1).

| Area | Beginner | Middle | Strong |
|---|---|---|---|
| Technique | scales-17 passed: + soft (E1) at 54 | scales-21: + loud and staccato (E1 + E4, the Trinity pair) | scales-8: + crescendo (E2) + click on 1 only (T1) |
| Touch (carrier = piece) | Ode to Joy: accent on beat 1 | Schumann First Loss: right hand louder, then + a long line | Chopin "Raindrop": melody over the repeated note in one hand + pedal with no marks |
| Time | none: click thinning opens at Level 2 | click on 2 and 4 + swing (a preferred pair) | click every 2 bars + long-short rhythm |
| Harmony | k-vl-1: new key G, nothing else (a new key is the one new thing) | k-cadlib-6: + Charleston rhythm (M6) | k-cadlib-20: key chosen by the engine + tritone substitute (M8) |
| Comping | plain: first time with a band | k-brazil-8: + accents | k-comp-10: + soft + behind the beat |
| Solo piano | the ladder, not an axis: left hand alone, then a very simple right hand | accomp-3: new key | accomp-11: + right-hand guide tones in rhythm |
| Improvisation | 1 rule (a target) | 2 rules from different families (target + approach) | 3 rules, or 2 rules + both hands in octaves |
| By ear | none | k-ear-8: a second new key | + left hand |
| Reading | none, ever: an axis goes only on passed material, and a fresh item is never passed | none | none |
| Repertoire | once learned: accent on beat 1 (evidence to Dynamics) | slow and steady, or right hand louder | 8 bars from memory; click on 1 only |

The Reading row is the useful surprise: rule 3 alone, with no special case, keeps variations off sight-reading.

### 5.4 Selection engine

Six candidates per player, scored with the weights of 3.6 (computed).

| Player | Order chosen (score) |
|---|---|
| B | cold check of a learned piece (0.46); By ear k-ear-3, not visited in the window (0.38); Reading, fresh item (0.34); scales-17 left hand, one pass from done (0.32); k-vl-1 in G (0.21); a harder Hanon step (0.08) |
| M | By ear, two levels behind (0.45); Touch on Schumann First Loss, one pass from promotion (0.38); stride left hand, weak (0.38); a review that is due (0.29); scales-21 in A-flat (0.23); a Level 5 stretch (0.13) |
| S | stride tenths, weak and far behind (0.55); chorale at sight, behind (0.52); a Level 8 stretch in Time (0.33); cold check (0.30); scales-8 (0.25); a section of the current piece (0.24) |

Sense check: the beginner is led by what is owed and nearly done; the middle player by the hole in By ear; the strong player by weaknesses and a stretch, and the engine does not send them back to scales. One thing I would watch: for S the cold check ranks fourth; if promotions stall, raise `owed` for strong players from 0.15 to 0.20.

### 5.5 Passing engine

| Area | What "passed" needs on the example step | B | M | S |
|---|---|---|---|---|
| Technique | 2 cold clean takes at 95 % in 2 sessions, per hand form | 2 keys | 2 keys | 2 keys |
| Touch | same; the touch measure is the gate | carrier may be a piece | + one combination | + one combination |
| Time | same; timing in the bars without a click is the gate | - | click on 2 and 4 | click every 2 bars |
| Harmony | same | 2 keys | 4 keys; a related key passes on 1 cold take | 12 keys, chosen by the engine |
| Comping | same, and one cold take with the band | 2 keys | 4 keys | 12 keys |
| Solo piano | same, per left-hand role | 2 keys | 4 keys | 12 keys |
| Improvisation | 3 of 4 takes keep the rule, 2 sessions (for its designers) | | | |
| By ear, Reading | 8 fresh items in 3 sessions, 6 clean, at most 1 "not" | | | |
| Repertoire | one clean whole run; one of three pieces also "kept" | | | |

---

## 6. Parameter tables

### 6.1 Engine parameters by level (defaults for every area)

| Parameter | L0 | L1 | L2 | L3 | L4 | L5 | L6 | L7 | L8 |
|---|---|---|---|---|---|---|---|---|---|
| S, level speed (load cap), notes/s | 1.8 | 2.0 | 2.2 | 2.7 | 3.3 | 4.0 | 4.8 | 5.3 | 5.9 |
| Arpeggio target, notes/s | 1.73 | 1.93 | 2.1 | 2.4 | 2.67 | 2.93 | 3.33 | 3.73 | 4.4 |
| Timing spread, % of the gap | 12 | 12 | 9 | 9 | 7 | 7 | 5.5 | 5.5 | 5.5 |
| Timing floor, ms | 25 | 25 | 20 | 20 | 15 | 15 | 12 | 12 | 12 |
| Hands together, ms | 60 | 60 | 45 | 45 | 35 | 35 | 30 | 30 | 30 |
| Maximum axes in a take | 1 | 1 | 1 | 2 | 3 | 3 | 3 | 3 | 4 |
| of which improvisation rules | 1 | 1 | 1 | 2 | 2 | 2 | 3 | 3 | 3 |
| Axes required for the level | 0 | 0 | 0 | 0 | 1 | 1 | 1 | 1 | 2 |
| Keys required: Technique | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 |
| Keys required: Harmony, Comping, Solo piano | 2 | 2 | 2 | 4 | 4 | 6 | 6 | 12 | 12 |
| Thinnest click | every beat | every beat | 2 and 4 | 1 and 3, 2 and 4 | 1 and 3, 2 and 4 | 1 only | silent bar | every 2 bars | every 4 bars |
| Slow challenge down to (quarter) | - | - | - | 60 | 50 | 50 | 40 | 36-40 | 36-40 |
| Single line at sight, cap, notes/s | 1.1 | 1.25 | 1.4 | 1.7 | 2.1 | 2.5 | 3.0 | 3.3 | 3.7 |
| Continuous 8ths in improvisation: pass tempo | - | - | 66 | 80 | 100 | 120 | 144 | 160 | 176 |
| New steps per session | 1 per 10 min | 1 per 10 min | 1 per 10 min | 1 per 8 min | 1 per 8 min | 1 per 8 min | 1 per 6 min | 1 per 6 min | 1 per 6 min |

Level-independent: step up `0.42 x load^-1.1 x q x h`, 3-20 %; opening 50-90 % of target, at target from 115 % evidence; return 3 / 9 / 15 / 20 % after a day / week / month / three months; challenge 1.18 x working tempo, at most 120 % of target; weaker hand at most 67 % of hands-alone takes.

### 6.2 Engines by area, first version (completed area by area in Rounds 2-10, final in Round 12)

| Area | Tempo role | Untimed first | Measures that count | Keys | Axis families | Hands |
|---|---|---|---|---|---|---|
| Technique | climb | yes, unless evidence is 80 % | N T C H | 2 | E, M, T, D | equal; weaker hand boosted |
| Touch | climb, as a combination | no (carrier is known) | D or L or P as gate; N 95 %; T x 1.5 | 2 | E on a carrier | by sub-area (Balance 2 to 1) |
| Time | climb | no | T as gate; N 95 %; C | 2 | T, M1, E7 | together |
| Harmony & voicings | climb | yes | N T (x 1.5) C H | 2 / 4 / 6 / 12 | M4, M5, M6, M8, M9, D | left hand first for jazz voicings |
| Comping | band, with a floor | no | N T C L H | 2 / 4 / 6 / 12 | M6, M4, E1, E3, T3 | right hand and two hands |
| Solo piano | climb, or band | yes for a new pattern | N T C L H | 2 / 4 / 6 / 12 | M6, M9, E6, E7 | left hand owns the role |
| Improvisation (separate round) | band, no upper limit | no | R C T | by its own design | R1-R7, at most one per family | right hand; left by level |
| By ear | fixed | no | N, C if timed | fresh items | M9, M2 | right hand; left from Level 3 |
| Sight-reading | type (fresh item per take) | no | N 85 %, C, T x 2 | fresh items | none | together from Level 2 |
| Repertoire | piece, never above target | per trouble spot | N 95 %, T (off for free-time pieces), C | - | all E and T axes on learned excerpts | as written |

No contradiction between rows that I can find. Two tensions to keep in view: Touch and Time use Technique's carriers, so a change to a Technique target moves theirs; and Comping, Solo piano and Harmony must share one key requirement or a learner passes a voicing in one area that the other still treats as unknown.

---

## 7. Self-check for this round

- **Every level 0-8 at equal depth?** A2, A4, A6, A7 and 6.1 give a value for every level or band; where a level has nothing I say so (Pedal 0-1, Odd meters below 6, Subdivision below 2, Comping below 2, Chord melody below 5). A7 gives Levels 1, 4 and 7 as asked.
- **Every step tied to an id or marked NEW?** Yes. One NEW item appears (a block triad at Level 0, A1 row 4); full definitions of gaps come in the area rounds.
- **Any left-hand role inside Improvisation?** None proposed. I flagged that forms 6e and 7f carry left-hand comping today and that it belongs to Solo piano.
- **Any graded step resting on a copyrighted melody?** None proposed. Chord melody probes (k-harm-*, k-tex-*) and the k-tune-* steps must be checked for this in Rounds 6-7.
- **One engine per concern?** Six engines, one rule each; four exceptions, none per exercise. Two things I had first written as special cases became parameters: reading (`tempo_role = type`) and by ear (`fixed`).
- **Revised after your two updates?** The whole round was written after them. The syllabus and research checks were done before; none of their results changed.

## 8. What needs your data first (full list in Round 12)

1. The transfer factors tau: compare the first clean tempo on a new step with the best related record.
2. The decay rho: last clean tempo against first clean tempo after a gap, by gap length and by passed / not passed.
3. kappa per axis: the ratio you already store between a combination's tempo and the plain tempo.
4. The complexity values for chords, leaps and "at sight": the clean density learners actually reach on those steps, divided into their scale density.
5. The millisecond floor: the timing spread of your best players at 5 notes/second and above, by connection type.
6. The selection weights: sessions ended early and next-day returns, against the share of weakness-driven minutes.

## 9. Sources

Checked now (a):

- ABRSM Piano syllabus 2025 & 2026 (copy of the official PDF): recommended speeds p. 14, requirements by grade. https://caswells-strings.co.uk/wp-content/uploads/2025/07/ABRSM-Piano-syllabus-2025-2026.pdf
- RCM Piano Syllabus 2022, technical requirements as charted by J. Morin: https://colorinmypiano.com/wp-content/files/RCM_2022_Technical_Requirements_Charts_Prep-10.pdf (third-party chart; note-value symbols were garbled)
- Trinity piano technical work (Grades 1-4 marks only): https://trinitycollege.com/resource?id=9174 and https://www.scribd.com/document/483583147/Piano-2018-20-digital-TW
- LCM technical work 2026: https://lcme.uwl.ac.uk/media/nndn54qs/electronic-keyboard-2026-technical-work-sample-tests.pdf
- Hanon, The Virtuoso Pianist, note to Part I: https://hanon-online.com/the-virtuoso-pianist-part-i
- Wilson, Shenhav, Straccia, Cohen (2019), Nature Communications 10:4646: https://pmc.ncbi.nlm.nih.gov/articles/PMC6831579
- Guadagnoli and Lee (2004), Journal of Motor Behavior 36(2): https://experts.mcmaster.ca/scholarly-works/1313883
- Duke, Simmons, Cash (2009), JRME 56(4) (via summaries)
- Allingham and Wöllner (2022), Psychology of Music: https://sage.cnpereading.com/doi/10.1177/03057356221129650
- Duke and Davis (2006), JRME 54(2) (via summary)
- Stambaugh (2011), JRME 58: https://digitalcommons.georgiasouthern.edu/music-facpubs/2
- Abushanab and Bishara (2013), Memory & Cognition 41: https://pubmed.ncbi.nlm.nih.gov/23508339/
- Carter and Grahn (2016), Frontiers in Psychology 7:1251: https://pmc.ncbi.nlm.nih.gov/articles/PMC4989027
- Bangert, Wiedemann, Jabusch (2014), Frontiers in Human Neuroscience 8:598: https://pmc.ncbi.nlm.nih.gov/articles/PMC4128393
- Cepeda et al. (2008), Psychological Science 19: https://pubmed.ncbi.nlm.nih.gov/19076480/
- Simmons (2012), JRME 59(4), as reviewed in https://pmc.ncbi.nlm.nih.gov/articles/PMC5553926
- van Vugt, Jabusch, Altenmüller (2013), Frontiers in Psychology 4:134: https://pmc.ncbi.nlm.nih.gov/articles/PMC3604639
- Goebl (2001), JASA 110: https://iwk.mdw.ac.at/goebl/papers/Goebl_JASA2001_melodyLead.pdf

NOT checked in this round, so nothing above rests on them: Trinity Grades 5-8 speeds and its sight-reading and improvisation parameters; ABRSM Jazz Piano (the scale book has a speed table I could not read); RSL; LCM Jazz; Czerny, Cortot, Brahms, Taubman, Levine, Siskind, Harrison, Berklee, Barry Harris, Aebersold, Galper. Each is checked in the round of the area it bears on.

[Back to contents](#contents)


---

<a id="round-02"></a>

# Round 2 of 12: Technique (Scales, Arpeggios, Fingers, Hands apart)

Same frame, engines and marks as Round 1: **(a)** source checked now, **(b)** known, not checked now, **(c)** my judgement. Nothing here changes an engine; every proposal is data (level, track, target, keys, hand forms, risk) or a NEW step.

---

## 0. In brief (for the phone)

1. **Your key order and hand order match ABRSM grade by grade** (a). The rule hiding in it is simple and worth making explicit: the keys that are new at a level are played hands alone; the keys from the level before go hands together.
2. **32 of the 188 Technique steps break the level cap** when run through the load check (script). Most are two families: the right-hand-only "k-sharm" patterns (up to 4.0 notes/second at Levels 0-3) and the key-switching "k-switch" steps, each one level too fast.
3. **Level 1 of Scales has one step; Level 8 Jazz has 33.** Both are fixed by moves, not by writing much new material: Level 1 gets five rows (four moves, one new variant); of Level 8's 33 steps, 9 stay, 10 move down to Levels 4-7 and 14 merge or go beyond Level 8.
4. **A mode is the parent scale from another degree.** You already have that as a variation axis (starting degree) and as k-switch-1 at Level 2; k-modes-10 at Level 8 is the same exercise. Jazz needs Dorian and Mixolydian at Level 1, not 3 and 4: your own improvisation form 1a asks for them there.
5. **Duplicates** (often the same scale twice at two speeds), which a single tempo engine makes pointless; the six clearest: harris-1 / scales-30, harris-25 / scales-31, harris-26 / scales-38, k-modes-1 and -2 / natural minor, jazz-3 / scales-28 + -37 + -29, k-switch-1 / k-modes-10.
6. **Held-note independence at Level 1 is the one place I would move for safety**, not for syllabus reasons: Level 3 onward, capped. Double 3rds move from Level 6 to 7 and stay in ONE key per level, as ABRSM does (a).
7. **Hands apart is thin at Levels 2, 5 and 6 and empty at 0.** The best fill is not new drills: rhythm ratios between the hands (2:1, 3:1) at Levels 1-3, and excerpts of two-part pieces from your library (minuets, inventions, fugues) from Level 4.
8. **21 steps lack a hand form** you decided every technical step should have; the list is in B3.
9. Sixteen NEW steps are defined in B4: 11 must-have, 5 nice-to-have.

Not verified this round: Trinity's technical work (its PDFs are images to my tools) and the ABRSM Jazz Piano scale lists grade by grade (I saw only fragments). Where I lean on them it is marked.

---

## 1. What the boards ask, level by level (the yardstick for this round)

**ABRSM, current syllabus** (a, [ABRSM Piano 2025-2026](https://caswells-strings.co.uk/wp-content/uploads/2025/07/ABRSM-Piano-syllabus-2025-2026.pdf), in my words):

| Grade | Scales | Arpeggios |
|---|---|---|
| Initial | C major, D minor: 1 octave, hands alone. C major contrary motion over a 5th | C major, D minor over a 5th, hands alone |
| 1 | C major 1 octave together. G, F, A minor, D minor: 2 octaves alone. C contrary, 1 octave | G major, A minor: 1 octave, alone |
| 2 | G, F, Am, Dm together. D, A, Em, Gm alone. C contrary 2 octaves. Chromatic from D, 1 octave, alone | D, A, Em, Gm: 2 octaves, alone |
| 3 | D, A, Em, Gm together. B-flat, E-flat, Bm, Cm alone. E contrary. Chromatic contrary from D | D, A, Em, Gm together; B-flat, E-flat, Bm, Cm alone |
| 4 | B-flat, E-flat, Bm, Cm together. B, F-sharp, A-flat, F-sharp m, Fm alone. Contrary: E-flat, C harmonic minor. Chromatic together, 2 octaves | same pattern |
| 5 | A wider set together, 2 octaves, legato; A-flat and F minor staccato, alone. Contrary D-flat, C-sharp minor. Chromatic contrary a major 3rd apart | together, 2 octaves; diminished 7th from B, alone |
| 6 | 4 keys, 4 octaves, legato or staccato; contrary 2 octaves; chromatic a minor 3rd apart, 4 octaves | 4 octaves together, root position; dominant 7ths; diminished 7th |
| 7 | 4 keys; a 3rd apart; contrary; legato AND staccato 3rds in G, alone; chromatic contrary a minor 3rd apart | first inversion; dominant 7ths; diminished 7th |
| 8 | 4 keys; a 6th apart; legato 3rds in E-flat, staccato 6ths in C, alone; chromatic a major 6th apart; whole-tone | second inversion; dominant 7ths; diminished 7th |

Minor form: the candidate's choice of one form up to Grade 4, harmonic or melodic at 5, both from 6.

**RCM 2022** adds what ABRSM does not have (a, [chart by J. Morin](https://colorinmypiano.com/wp-content/files/RCM_2022_Technical_Requirements_Charts_Prep-10.pdf)): five-finger patterns legato and staccato ending on a blocked triad (Prep A-B); triads broken and blocked through the inversions from Prep B, hands alone for one octave, two octaves at Level 3, together at Level 4; the formula pattern from Level 2; arpeggios only from Level 4; dominant 7th chords broken and blocked from Level 5, diminished 7th from Level 6; four-note chords from Level 7; four octaves at Level 8; scales in octaves, with a broken-octave substitute for small hands, only at Levels 9-10; scales a 3rd and a 6th apart only at Level 10.

**Jazz boards (fragments only).** ABRSM Jazz Piano's scale book covers blues scales, a "flat-3 pentatonic" and modes (a, [publisher's description](https://lovereading.co.uk/book/9781860960086/isbn/Jazz-Piano-Scales-Grades-1-5.html)); its syllabus lists a five-note flat-3 pentatonic, a one-octave blues scale and arpeggios "to a ninth" (a, [syllabus extract](https://www.scribd.com/document/318957854/jazzPianoFull-pdf)); its recorded examples include Dorian on D and Mixolydian on G hands alone, Lydian, major and minor pentatonic, blues and chromatic scales, each "straight" or "swing" (a, [track list](https://www.iheart.com/artist/abrsm-43703933/songs)); which grade each belongs to is (b). Trinity's jazz technical work pairs a Dorian scale with a minor 7th arpeggio and a Mixolydian scale with a dominant arpeggio from its early grades (a, [Trinity jazz technical work](https://trinitycollege.com/resource/?id=9178); a wind syllabus, judging by its articulation marks). RSL puts C Dorian and C Mixolydian in its Grade 4 scale group and a Lydian-dominant study at Grade 6 (a, [RSL piano guide](https://rockschool.ameb.edu.au/wp-content/uploads/2021/02/Instrument-Guides-Piano-D-8-20191.pdf); the grade labels in the extract I read are ambiguous by one grade). LCM asks straight and swung quavers on Grade 1 scales, with a major pentatonic (a, [LCM 2026](https://lcme.uwl.ac.uk/media/nndn54qs/electronic-keyboard-2026-technical-work-sample-tests.pdf)).

**Method books and the Taubman objection.** Hanon orders his 60 exercises as 1-20 preparatory, 21-43 further patterns ending with scales and arpeggios, 44-60 virtuoso (repeated notes, trills, 3rds, octaves, tremolo), all at 60 rising to 108 (a, [Hanon](https://hanon-online.com/the-virtuoso-pianist-part-i); the content of Part III is (b)). Teachers in the Taubman tradition hold that isolating fingers, lifting them high, curling and stretching are sources of tension, and name exactly the held-note and "strength" exercises of Hanon, Pischna and Dohnányi (a, [Taubman-approach summary](https://crosseyedpianist.com/tag/piano-technique/), [interview](https://www.getclassical.org/amp/crafting-the-well-tempered-pianist-introducing-the-taubman-approach)). That is a school of teaching, not a controlled study; a 2026 biomechanics paper is only now translating its claims into testable terms (a, [Sabo, Journal of Piano Research](https://ruor.uottawa.ca/bitstreams/e8c34702-b092-4a46-80d8-76f72c32eff3/download)). I use it for one thing: where the app cannot see tension, the order should not put isolation exercises in front of beginners (c).

---

## 2. Technique > Scales

Tracks: one shared level; the Jazz table lists what a Jazz learner gets in addition. A Classical-only learner is never asked for the Jazz table.

Reading the tables: "Start" is the engine's default opening when the step before it is passed (0.8 x target, one mark down); with better evidence it opens higher (Round 1, 3.2). Tempo is the quarter note with 8ths up to Level 5 and 16ths from Level 6, the way ABRSM writes it; notes per second in brackets. Every step is measured as type `line`: notes, timing, continuity, and hands together when together.

### B1. Scales, shared core (Classical and Jazz)

| # | What is played: keys, hands, range | Start > target (notes/s) | Add once clean | A clean take proves; what it opens | Id |
|---|---|---|---|---|---|
| **Level 0** | | | | | |
| 0.1 | Black-key groups of two and three, each hand, any octave | 50 > 80 quarters (1.3) | register | knows the keyboard map; opens 0.2 | k-first-4 |
| 0.2 | Thumb under: C D E then thumb on F, and back; each hand, then together | 48 > 66 quarters (1.1) | - | the pass without a gap; opens 0.3 | k-first-3 |
| 0.3 | C major, 1 octave, each hand | 42 > 54 (1.8) | loud / soft | first whole scale, even; opens 0.4, 0.5 | scales-1 |
| 0.4 | D minor (natural or harmonic), 1 octave, each hand | 42 > 54 (1.8) | loud / soft | a black key inside the scale shape | scales-17, moved from L1 |
| 0.5 | C major contrary motion over a 5th, both thumbs on middle C | 42 > 54 (1.8) | - | first hands together, mirror fingering; opens Level 1 | NEW T-1 |
| **Level 1** | | | | | |
| 1.1 | Thumb-under drill: pass after 3, pass after 4, each hand | 48 > 60 (2.0) | legato / staccato | both passes of a 2-octave scale; opens 1.2 | fingers-8, moved from L4 |
| 1.2 | G and F major, 2 octaves, each hand | 48 > 60 (2.0) | loud / soft; crescendo | the turn at the octave; F major's right-hand fingering | scales-2, moved from L0 |
| 1.3 | A and D minor, 2 octaves, each hand | 48 > 60 (2.0) | same | same in minor | NEW T-2 (range variant of scales-17) |
| 1.4 | C major, 1 octave, hands together | 48 > 60 (2.0) | - | parallel motion: different fingers at the same time; opens Level 2 together | scales-16 (C major parallel variant), moved from L2 |
| 1.5 | C major contrary motion, 1 octave | 48 > 60 (2.0) | - | mirror fingering over a pass | scales-16 (contrary variant), moved from L2 |
| **Level 2** | | | | | |
| 2.1 | G, F major; A, D minor: 2 octaves together | 52 > 66 (2.2) | loudness; rhythm long-short | hands locked over two passes; opens Level 3 together | scales-3 |
| 2.2 | D, A major, 2 octaves, each hand | 52 > 66 (2.2) | loudness | two-sharp, three-sharp shapes | scales-2, new keys |
| 2.3 | E, G harmonic minor each hand; A, D harmonic minor together | 52 > 66 (2.2) | loudness | the augmented 2nd step | scales-5 |
| 2.4 | C major contrary, 2 octaves | 52 > 66 (2.2) | crescendo out, diminuendo in | mirror over two passes | scales-4 |
| 2.5 | Chromatic from D, 1 octave, each hand | 52 > 66 (2.2) | - | chromatic fingering (3 on black keys) | scales-7, hands-alone variants only |
| 2.6 | The scale from any degree: C, G, F, each hand | 52 > 66 (2.2) | - | the scale is known as notes, not as a run from the tonic; opens modes (Jazz) | k-switch-1, target lowered from 2.5 |
| **Level 3** | | | | | |
| 3.1 | D, A major; E, G minor: 2 octaves together | 63 > 80 (2.7) | loudness + touch | | scales-3 |
| 3.2 | B-flat, E-flat major; B, C minor, each hand | 63 > 80 (2.7) | loudness | black-key starts: thumb placement changes | scales-2, scales-5, new keys |
| 3.3 | Melodic minor (A, D, E, G), each hand | 63 > 80 (2.7) | - | different notes up and down | scales-15, moved from L2 |
| 3.4 | E major contrary, 2 octaves | 63 > 80 (2.7) | crescendo out | mirror with four black keys | scales-4 |
| 3.5 | Chromatic contrary motion from D, 1 octave, together | 63 > 80 (2.7) | - | chromatic fingering mirrored | NEW T-3 |
| 3.6 | Formula pattern, C major, 2 octaves together (up 2 parallel, out and in contrary, up, down, out and in) | 63 > 80 (2.7) | - | switching between parallel and contrary without a stop | scales-9, moved from L5 |
| 3.7 | Rhythm variants: long-short, short-long, together | 63 > 80 (2.7) | - | introduces the rhythm axis | scales-11 |
| 3.8 | Two keys a 5th apart, switching every 2 bars, each hand | 63 > 80 (2.7) | - | key change without a restart; opens 4.6 | k-switch-2, target lowered from 3.3 |
| **Level 4** | | | | | |
| 4.1 | B-flat, E-flat major; B, C minor: 2 octaves together | 80 > 100 (3.3) | loudness + touch (required combination) | | scales-3 |
| 4.2 | B, F-sharp, A-flat major; F-sharp, F minor, each hand | 80 > 100 (3.3) | loudness | the five-black-key shapes | scales-2, scales-5, new keys |
| 4.3 | Melodic minor together | 80 > 100 (3.3) | - | | scales-6 |
| 4.4 | Contrary motion: E-flat major, C harmonic minor | 80 > 100 (3.3) | crescendo out | | scales-4; scales-18 (harmonic contrary variant), moved from L2 |
| 4.5 | Chromatic from F-sharp, 2 octaves together | 80 > 100 (3.3) | staccato | chromatic with both hands | scales-7, together variant, moved from L2 |
| 4.6 | Up in one key, down in the next, each hand, then together | 80 > 100 (3.3) | - | key fluency at the turn | k-switch-3, moved from L3 |
| **Level 5** | | | | | |
| 5.1 | All 12 majors, 2 octaves together, legato | 96 > 120 (4.0) | loudness + touch; click on 1 only | every key at one speed | scales-3 |
| 5.2 | All harmonic and melodic minors together | 96 > 120 (4.0) | same | | scales-5, scales-6 |
| 5.3 | Contrary: D-flat major, C-sharp harmonic minor, then any key | 96 > 120 (4.0) | | | scales-4, scales-18 |
| 5.4 | Chromatic contrary, hands a major 3rd apart | 96 > 120 (4.0) | | | scales-41 |
| 5.5 | All 12 keys round the cycle, 2 bars each, each hand | 96 > 120 (4.0) | together | all keys in one take; opens 6.5 | k-switch-4, moved from L4 |
| 5.6 | Three octaves in triplets, together | triplets at 63 > 80 (4.0) | | accent falls on changing fingers; bridge to four octaves | NEW T-4 (nice) |
| **Level 6** | | | | | |
| 6.1 | Majors, 4 octaves together | 56 > 72 (4.8) | legato or staccato; loudness | range and stamina | scales-10 |
| 6.2 | Harmonic and melodic minors, 4 octaves | 56 > 72 (4.8) | same | | scales-33 (minor variants) |
| 6.3 | Contrary motion, 2 octaves, majors and harmonic minors, all keys | 56 > 72 (4.8) | | | scales-4, scales-18 |
| 6.4 | Chromatic, 4 octaves, hands a minor 3rd apart | 56 > 72 (4.8) | | | scales-14 (minor-3rd variants) |
| 6.5 | A new key every bar; distant pairs, together | 48 > 60 (4.0) | | no thinking time between keys | k-switch-5, moved from L4 |
| **Level 7** | | | | | |
| 7.1 | 4 octaves together, all keys | 63 > 80 (5.3) | legato or staccato | | scales-10 |
| 7.2 | A 3rd apart, 4 octaves: majors and harmonic minors | 48 > 60 (4.0) | | different fingering groups in each hand | scales-8 (3rd), scales-13 |
| 7.3 | Chromatic contrary, hands a minor 3rd apart | 63 > 80 (5.3) | | | scales-42 |
| 7.4 | Harmonic minor formula pattern, 4 octaves | 56 > 72 (4.8) | | | scales-36, moved from L6 |
| **Level 8** | | | | | |
| 8.1 | 4 octaves together, all keys, majors and both minors | 69 > 88 (5.9) | legato or staccato + loudness (two axes required) | exam speed in any key | scales-10, scales-33 |
| 8.2 | A 6th apart, 4 octaves | 48 > 60 (4.0) | | | scales-8 (6th), scales-13 |
| 8.3 | Chromatic, hands a major 6th apart, 4 octaves | 69 > 88 (5.9) | | | scales-14 (6th variants), moved from L6 |
| 8.4 | Whole-tone, 4 octaves together (only two transpositions exist) | 69 > 88 (5.9) | | | k-mmhm-21, track changed from J to CJ |
| 8.5 | The cycle and distant pairs at speed, 4 octaves | 69 > 88 (5.9) | | | k-switch-7, moved from L6 |
| beyond | A 10th apart; scales in octaves; 6.9 then 8.0 notes/second | | | | scales-8 (10th), advanced-1 |

### B1. Scales, Jazz additions

Order follows Levine and the Berklee chord-scale sequence (b): modes of the major scale, pentatonic and blues, bebop scales, modes of melodic minor, symmetric scales; Barry Harris's scales run beside it, kept apart as you decided. Each scale opens in the keys its level allows and reaches all 12 by Level 5.

| # | What is played | Start > target (notes/s) | Add once clean | Proves; opens | Id |
|---|---|---|---|---|---|
| **Level 0** | nothing separate: the shared core. 0.1 doubles as the map of the black-key pentatonic | | | | |
| **Level 1** | | | | | |
| J1.1 | Major pentatonic in C, G, F, 1 octave, each hand | 48 > 60 (2.0) | swing | the 5-note pool for forms 0a-1d | scales-28 (hands-alone variants), moved from L2 |
| J1.2 | Dorian on D, Mixolydian on G: the notes of C major, 1 octave, each hand | 48 > 60 (2.0) | swing | a mode heard and fingered from its own root; opens the mode vamp (form 1a) | NEW T-5 (start-degree variant of k-switch-1) |
| J1.3 | C, G, F major in swing 8ths, each hand | opens at 54 (1.8), climbs to 60 (2.0) | - | introduces the swing axis on a known scale | scales-2 + axis E7 (no new step) |
| **Level 2** | | | | | |
| J2.1 | Minor pentatonic on A, D, E, each hand | 52 > 66 (2.2) | swing; accents on the off-beat | | scales-37 |
| J2.2 | Blues scale on A, D, G, then C, each hand | 52 > 66 (2.2) | swing | the pool for the blues (form 2a) | scales-29, moved from L3; absorbs jazz-3 |
| J2.3 | Dorian and Mixolydian in the Level 2 keys, together | 52 > 66 (2.2) | swing | | scales-19, scales-20, scales-21, moved from L3 and L4 |
| J2.4 | The flat-3 pentatonic ("gospel" or major blues scale) on C, F, G, each hand | 52 > 66 (2.2) | swing | | k-gospel-12, moved from L6; needs a hands-alone form |
| **Level 3** | | | | | |
| J3.1 | Lydian on F, C, B-flat, E-flat, each hand | 63 > 80 (2.7) | swing | opens the Lydian vamp (form 3c) | scales-22, moved from L4 |
| J3.2 | 1-2-3-5 cells from every degree, 2 octaves, each hand | 63 > 80 (2.7) | swing | the scale in the commonest jazz cell | k-sharm-45, target lowered from 4.0; needs a left-hand form |
| J3.3 | Pentatonic and blues scales together, parallel and contrary | 63 > 80 (2.7) | | | scales-28, scales-37, scales-29 (together variants) |
| J3.4 | A half step below the first note of each scale shape | 63 > 80 (2.7) | | your rule: approach figures are met inside scales first | axis M7; the drill itself is k-keylick-1 in Vocabulary, not duplicated here |
| **Level 4** | | | | | |
| J4.1 | Bebop dominant in the Level 4 keys, each hand | 80 > 100 (3.3) | swing | chord tones land on the beat | k-modes-3, moved from L5 |
| J4.2 | The 6th-diminished scale, each hand, together, contrary | 80 > 100 (3.3) | | Harris's major scale | harris-1; absorbs scales-30 |
| J4.3 | Melodic minor, the same notes up and down, together | 80 > 100 (3.3) | | parent of Level 6's modes | scales-6 (ascending-form variant) |
| J4.4 | All seven modes through the parent scale, each hand | 80 > 100 (3.3) | | | k-modes-10, moved from L8 (it is k-switch-1 in more keys) |
| **Level 5** | | | | | |
| J5.1 | The minor 6th-diminished scale | 96 > 120 (4.0) | | | harris-25; absorbs scales-31 |
| J5.2 | Phrygian and Locrian, each hand | 96 > 120 (4.0) | | Locrian for the half-diminished ii | scales-24, scales-26 |
| J5.3 | All the modes on ONE root | 96 > 120 (4.0) | | the mode as a colour of its own, not a place in the parent | k-modes-9, moved from L8 |
| J5.4 | One root, the scale changes every 2 bars | 96 > 120 (4.0) | | chord-scale switching, which is what a solo needs | k-switch-6, target lowered from 4.8 |
| J5.5 | Bebop dominant together, and in the left hand | 96 > 120 (4.0) | | | k-modes-4, scales-34, moved from L6 |
| **Level 6** | | | | | |
| J6.1 | Lydian dominant | 48 > 60 (4.0) | | the backdoor and tritone-sub scale (your standing rule) | k-mmhm-3, moved from L8 |
| J6.2 | Altered | 48 > 60 (4.0) | | V to minor and altered V | k-mmhm-6, moved from L8 |
| J6.3 | Phrygian dominant | 48 > 60 (4.0) | | V with flat 9 and flat 13 in a minor ii-V | k-mmhm-10, moved from L8 |
| J6.4 | Harris's dominant 7th- and 7-flat-5-diminished scales | 48 > 60 (4.0) | | | harris-26; absorbs scales-38 |
| J6.5 | Whole-tone (2 transpositions) | 48 > 60 (4.0) | | | k-mmhm-21, moved from L8 |
| J6.6 | The modes, 4 octaves together | 56 > 72 (4.8) | | | scales-32 |
| **Level 7** | | | | | |
| J7.1 | Diminished half-whole and whole-half (3 transpositions) | 63 > 80 (5.3) | | | k-mmhm-22, k-mmhm-23, moved from L8 |
| J7.2 | Locrian natural 2 | 63 > 80 (5.3) | | the half-diminished chord's modern scale | k-mmhm-5, moved from L8 |
| J7.3 | Jazz scales at speed, right hand, then left | 63 > 80 (5.3) | | | scales-12; needs a left-hand form |
| J7.4 | Melodic minor: all modes on one root, and through the parent | 63 > 80 (5.3) | | | k-mmhm-25, moved from L8 |
| J7.5 | Harris scales: formula pattern; the dominant two in 4 octaves | 63 > 80 (5.3) | | | scales-40 |
| **Level 8** | | | | | |
| J8.1 | Lydian augmented, Dorian flat 2, Mixolydian flat 6 | 69 > 88 (5.9) | | the remaining melodic-minor colours | k-mmhm-2, k-mmhm-1, k-mmhm-4 |
| J8.2 | Harmonic minor: all modes on one root and through the parent | 69 > 88 (5.9) | | | k-mmhm-26 (replaces k-mmhm-7, -8, -9, -11, -12 as separate steps) |
| J8.3 | Symmetric scales over 3 and 4 octaves | 69 > 88 (5.9) | | | k-mmhm-24 |
| J8.4 | Melodic- and harmonic-minor modes over 3 and 4 octaves | 69 > 88 (5.9) | | | k-mmhm-17, -18, -19, -20 |
| beyond | modes a 3rd, 6th and 10th apart | | | | k-mmhm-13 to -16, k-modes-5 to -7, scales-39, scales-35 |

### B2. Scales: what a player must show to move up

The pass rule is the engine's (3 steps passed, 2 keys, cold takes, promotion round). This table says which three are the natural proof, so the random draw can be checked against it.

| To leave | Classical and Jazz | Jazz also |
|---|---|---|
| Level 0 | C major and D minor, 1 octave, each hand, at 1.8; the 5-note contrary scale | - |
| Level 1 | a 2-octave scale in each hand at 2.0 in two keys; C major together | major pentatonic; one mode from its root |
| Level 2 | 2 octaves together in two keys at 2.2; one harmonic minor; chromatic each hand | blues scale; Dorian or Mixolydian together |
| Level 3 | together in a sharp key and each hand in a flat key at 2.7; one contrary or formula | Lydian; a scale in swing with the click on 2 and 4 |
| Level 4 | together in two flat keys at 3.3; a five-black-key scale each hand; one combination (loudness + touch) | bebop dominant; 6th-diminished |
| Level 5 | any key the engine names, together, at 4.0; chromatic contrary; the 12-key cycle | modes on one root; scale switching on one root |
| Level 6 | 4 octaves together at 4.8 in two keys, major and minor; one combination | Lydian dominant and altered |
| Level 7 | 4 octaves at 5.3; a 3rd apart at 4.0 | a symmetric scale; melodic-minor modes on one root |
| Level 8 | 4 octaves at 5.9 in a key the engine names; a 6th apart; two axes together | harmonic-minor modes; 3-4 octave modes |

---

## 3. Technique > Arpeggios (shared)

Targets are the ABRSM row from Round 1 (1.73, 1.93, 2.1, 2.4, 2.67, 2.93, 3.33, 3.73, 4.4), which replaces x 0.78.

### B1. Arpeggios

| # | What is played | Start > target (notes/s) | Add once clean | Proves; opens | Id |
|---|---|---|---|---|---|
| **Level 0** | | | | | |
| 0.1 | Block, then break: the C triad together, then 1-3-5-3-1; then D minor; each hand | untimed, then 40 > 52 (1.7) | - | the chord shape is in the hand before it is spread (Round 1, A1 row 4) | NEW T-6 |
| 0.2 | C major broken triad over a 5th, each hand | 40 > 52 (1.7) | loud / soft | even skips in one position | arpeggios-1, target raised from 1.4 |
| 0.3 | D minor, the same | 40 > 52 (1.7) | | | NEW T-7 (minor variant of arpeggios-1) |
| **Level 1** | | | | | |
| 1.1 | G major, A minor, 1 octave, each hand | 46 > 58 (1.9) | loud / soft | the stretch to the octave | arpeggios-1, arpeggios-22, target raised from 1.6 |
| 1.2 | Left-hand broken chords in C, G, F | 46 > 58 (1.9) | | prepares Alberti (Solo piano, accomp-1) | arpeggios-22 (left-hand variant) |
| 1.3 | Hand-over-hand arpeggio, 3 octaves, C, G, F | 46 > 58 (1.9) | pedal (from L2) | crossing a hand over; the whole keyboard | arpeggios-20, moved from L4 |
| **Level 2** | | | | | |
| 2.1 | D, A major, 2 octaves, each hand | 50 > 63 (2.1) | loudness | the thumb passes under after 3 or 4 | NEW T-8 (major variant of arpeggios-23) |
| 2.2 | E, G minor, 2 octaves, each hand | 50 > 63 (2.1) | | | arpeggios-23, target raised from 1.7 |
| 2.3 | Broken triads through root position and both inversions, 1 octave, each hand: C, G, F | 50 > 63 (2.1) | | each inversion's fingering | arpeggios-8, moved from L3; needs a left-hand form |
| 2.4 | The same blocked | 48 > 60, one chord per 2 beats (0.5 chords/s) | | | arpeggios-13 if it is triads (see B3), moved from L8 |
| **Level 3** | | | | | |
| 3.1 | D, A major; E, G minor: 2 octaves together | 56 > 72 (2.4) | loudness | | arpeggios-3, target raised from 2.1 |
| 3.2 | B-flat, E-flat major; B, C minor, each hand | 56 > 72 (2.4) | | black-key starts | arpeggios-1, arpeggios-23, new keys |
| 3.3 | Broken triads through the inversions, 2 octaves, each hand, then together | 56 > 72 (2.4) | | | arpeggios-8 |
| **Level 4** | | | | | |
| 4.1 | B-flat, E-flat major; B, C minor together | 63 > 80 (2.7) | loudness + touch | | arpeggios-3 |
| 4.2 | B, F-sharp, A-flat major; F-sharp, F minor, each hand | 63 > 80 (2.7) | | | arpeggios-1, arpeggios-23, new keys |
| 4.3 | Skip arpeggios 1-5-3-8 through the inversions | 63 > 80 (2.7) | | rotation instead of stretch | arpeggios-21 |
| 4.4 | Broken and blocked triads with inversions, 2 octaves together | 63 > 80 (2.7); blocked 1.0 chords/s | | | arpeggios-8 (together), arpeggios-14, moved from L5 |
| **Level 5** | | | | | |
| 5.1 | All majors and minors, 2 octaves together | 69 > 88 (2.9) | loudness + touch | | arpeggios-3 |
| 5.2 | Diminished 7th from B, then from any note, 2 octaves, each hand | 69 > 88 (2.9) | | a four-note shape | arpeggios-5; needs a left-hand form |
| 5.3 | Dominant 7th chords broken, then blocked, through the inversions, 1 octave, each hand | broken 69 > 88 (2.9); blocked 1.0 chords/s | | | arpeggios-24, arpeggios-25 |
| 5.4 | Three octaves together | 69 > 88 (2.9) | | bridge to four | arpeggios-12, moved from L4 |
| **Level 6** | | | | | |
| 6.1 | 4 octaves together, root position | 40 > 50 (3.3) | loudness | | arpeggios-6 (parallel variant), target lowered from 3.7 |
| 6.2 | Dominant 7th arpeggio: each hand, then 4 octaves together | 40 > 50 (3.3) | | | arpeggios-4, arpeggios-16 |
| 6.3 | Diminished 7th: from every note each hand, then 4 octaves together | 40 > 50 (3.3) | | | arpeggios-11, arpeggios-16 |
| 6.4 | Diminished 7th chords broken and blocked through the inversions | broken 3.3; blocked 1.2 chords/s | | | arpeggios-26, arpeggios-27 |
| 6.5 | Triad arpeggios in inversion, 2 octaves, each hand | 40 > 50 (3.3) | | prepares Level 7 | arpeggios-2, arpeggios-9, moved from L4 |
| **Level 7** | | | | | |
| 7.1 | First inversion, 4 octaves together | 44 > 56 (3.7) | | a black-or-white start that changes the thumb | arpeggios-19 (first-inversion variant), target lowered from 4.1 |
| 7.2 | Inversions together, 2 octaves | 44 > 56 (3.7) | | | arpeggios-18, moved from L6 |
| 7.3 | Dominant and diminished 7th chords, broken and blocked, together | broken 3.7; blocked 1.3 chords/s | | | arpeggios-28, arpeggios-29 |
| 7.4 | Dominant and diminished 7th, 4 octaves, all keys | 44 > 56 (3.7) | | | arpeggios-16 |
| **Level 8** | | | | | |
| 8.1 | Second inversion, 4 octaves together | 52 > 66 (4.4) | loudness + touch | | arpeggios-19 (second-inversion variant) |
| 8.2 | Dominant 7th from every chord tone; dominant and diminished 7th from every inversion, each hand, then together | 52 > 66 (4.4) | | | arpeggios-10, arpeggios-30, moved from L7; arpeggios-31, target lowered from 4.6 |
| 8.3 | Broken four-note chords in alternate notes: I, V7, vii dim 7 | 52 > 66 (4.4) | | | arpeggios-17 |
| 8.4 | Four-note tonic chords blocked through the inversions | 1.7 chords/s | | | arpeggios-13 if it is four-note chords |
| nice | Contrary-motion arpeggios (no board asks for them) | | | | arpeggios-6 (contrary), arpeggios-15 |

**Jazz additions** (the chord arpeggio that belongs to each scale of the Jazz table; all hands alone first):

| Level | What | Target (notes/s) | Id |
|---|---|---|---|
| 0-1 | nothing separate | | |
| 2 | Minor 7th with the Dorian scale, dominant 7th with the Mixolydian, 1 octave: Dm7, G7, then Level 2 keys | 2.1 | arpeggios-7 (m7), moved from L4; dominant 7th variant NEW T-9 |
| 3 | Major 7th and half-diminished, 1 octave | 2.4 | arpeggios-7 (maj7, half-diminished), moved from L4 |
| 4 | 7th arpeggios together; arpeggios to the 9th (major 9, dominant 9, minor 9) | 2.7 | arpeggios-12 (jazz 7ths together); to the 9th: NEW T-10 (nice) |
| 5 | The four 7th-chord arpeggios round the cycle, one bar each | 2.9 | NEW T-11 (order variant of arpeggios-7) |
| 6-8 | the shared table (dominant and diminished 7ths are already there) | | |

### B2. Arpeggios: what a player must show to move up

| To leave | Show |
|---|---|
| Level 0 | block-then-break and the broken triad over a 5th in C and D minor, each hand, at 1.7 |
| Level 1 | a 1-octave arpeggio in each hand, major and minor, at 1.9 |
| Level 2 | 2 octaves each hand in a major and a minor key at 2.1; broken triads through the inversions |
| Level 3 | 2 octaves together in two keys at 2.4; each hand in a flat key |
| Level 4 | together in two flat keys at 2.7; triads with inversions together |
| Level 5 | any key together at 2.9; diminished 7th each hand; dominant 7th chords through the inversions |
| Level 6 | 4 octaves together at 3.3; dominant 7th and diminished 7th |
| Level 7 | first inversion, 4 octaves, at 3.7; 7th chords broken and blocked together |
| Level 8 | second inversion at 4.4; dominant 7th from any inversion |

---

## 4. Technique > Fingers (shared)

Two decisions run through this table (c). First, the five overlapping Level 0 steps become one step with a ladder (hand forms and keys), because that is what one engine does with them anyway. Second, a learned study tagged [fingers] in your library is a legal carrier for a Fingers pass (first 8 bars at the level's density), so Hanon is never the only road. Steps marked **risk** carry the caps of Round 1, A10.

### B1. Fingers

| # | What is played | Start > target (notes/s) | Add once clean | Proves; opens | Id |
|---|---|---|---|---|---|
| **Level 0** | | | | | |
| 0.1 | Posture and finger numbers: five fingers in C, each hand | untimed; not passable by the app alone | | | k-first-1 |
| 0.2 | Five-finger pattern up and down: each hand, then together; C, then G, F, D minor | 42 > 54 (1.8) | legato / staccato; loud / soft | five even fingers; opens everything | fingers-1 (absorbs k-first-2, k-first-5, k-first-6) |
| 0.3 | Five-finger skips and repeats: 1-3-2-4-3-5-4-2-1, each hand | 42 > 54 (1.8) | | fingers move out of order | NEW T-12 |
| carrier | Czerny, Practical Method for Beginners, the [fingers] studies of Level 0 | | | | library |
| **Level 1** | | | | | |
| 1.1 | Hanon No. 1 and Hanon-style patterns, each hand, then together | 48 > 60 (2.0) | accents every 4th note | the position moves stepwise | fingers-2, moved from L0 |
| 1.2 | Five-finger pattern in D, A, E (a black key under the middle finger) and in C, G minor | 48 > 60 (2.0) | legato / staccato | hand shape over black keys | fingers-1, new keys |
| 1.3 | Broken 3rds in position: 1-3, 2-4, 3-5 and back, each hand | 48 > 60 (2.0) | | rotation between non-neighbours | NEW T-13 |
| carrier | Czerny Eight-Measure Exercises 1-10 | | | | library |
| **Level 2** | | | | | |
| 2.1 | Hanon Nos. 2-5: No. 2 each hand, then together | 52 > 66 (2.2) | accents; rhythm | | fingers-15 |
| 2.2 | Trills on finger pairs (1-2, 2-3, 3-4, 4-5), each hand | 16ths at 34 > 44 (2.9) | | each neighbour pair | fingers-4, target lowered from 3.3; needs a left-hand form |
| 2.3 | Repeated notes with changing fingers 4-3-2-1 | 16ths at 34 > 44 (2.9) | | | fingers-5, target lowered from 3.3 |
| carrier | Czerny Eight-Measure Exercises 11-19; Burgmüller Arabesque, Innocence, Pastorale | | | | library |
| **Level 3** | | | | | |
| 3.1 | Hanon Nos. 6-10 together | 63 > 80 (2.7) | accents; rhythm | | fingers-16, moved from L4 |
| 3.2 | Left-hand bass leaps: waltz and stride on I-IV-V7-I | quarters at 72 > 90 (1.5) | | the leap is measured before the pattern is used (opens accomp-3 at L4) | k-keyx-4, target lowered from 2.0 (leaps: c = 1.8) |
| 3.3 | A mordent and a grace note inside a five-finger figure | 63 > 80 (2.7) for the figure | | the ornaments of Level 2-3 pieces | fingers-9 (its two simplest variants), moved from L5 |
| 3.4 | One finger holds, the others move, each hand. **risk** | 60 > 75 (2.5) | | | fingers-3, moved from L1 |
| carrier | Burgmüller La Chasse, Progrès, La Bergeronnette | | | | library |
| **Level 4** | | | | | |
| 4.1 | Hanon Nos. 11-15 together | 80 > 100 (3.3) | | | fingers-17, moved from L5 |
| 4.2 | The scale in octave leaps, each hand | quarters at 80 > 100 (1.7) | | | k-keyx-2 |
| 4.3 | Two voices in one hand | 50 > 92 (3.1) | | holding and moving in the same hand; opens Bach's two- and three-part writing | k-indep-3, moved from L2 |
| 4.4 | Two fingers hold, the others move. **risk** | 50 > 96 (3.2) | | | k-indep-1, moved from L1 |
| carrier | Czerny Op. 849 Nos. 3, 4, 8; Joplin School of Ragtime 1-6 | | | | library |
| **Level 5** | | | | | |
| 5.1 | Hanon Nos. 16-20 together | 96 > 120 (4.0) | | | fingers-18, moved from L6 |
| 5.2 | Hanon patterns in all keys | 96 > 120 (4.0) | | | fingers-6, moved from L2 |
| 5.3 | Ornaments: turn, trill with a turn | figure at 4.0; the burst up to 6.4 | | | fingers-9 |
| 5.4 | Broken octaves through the scale, each hand. **risk** | 72 > 92 (3.1) | | rotation at the octave | k-keyx-1, target lowered from 3.7 |
| 5.5 | A chord holds while the weak fingers move. **risk** | 50 > 96 (3.2) | | | k-indep-2, moved from L3 |
| carrier | Czerny Op. 849 Nos. 12, 14; Burgmüller Tarantella | | | | library |
| **Level 6** | | | | | |
| 6.1 | Measured trills, 6 and 8 notes per beat, each hand | 40 > 48 (4.8-6.4) | | | fingers-11 |
| 6.2 | Leaps: waltz bass, two-octave jumps, outward leaps | 60-90 > 75-113 (1.2-1.9) | | | advanced-5 |
| 6.3 | Hold 1 and 5, or hold the middle finger (Pischna / Dohnányi). **risk** | 60 > 75 (2.5) | | | fingers-10 |
| carrier | Czerny Op. 299 Nos. 1, 2; Op. 849 No. 21 | | | | library |
| **Level 7** | | | | | |
| 7.1 | Double 3rds, legato, G major, 2 octaves, each hand. **risk** | 60 > 92 (3.1) | staccato (Touch, advanced-12) | | advanced-4 (3rds), moved from L6; ONE key |
| 7.2 | Octaves: a staccato scale, 1 octave, each hand. **risk** | 54 > 68 (2.3) | | | advanced-3 (hands-alone variants) |
| 7.3 | Repeated chords; rotation in broken 6ths and octaves. **risk** | 40-60 > 50-75 (2.5-3.3) | | | fingers-12 |
| 7.4 | Tremolo in broken octaves, each hand. **risk** | 58 > 72 (4.8) | | | fingers-19, moved from L6 |
| 7.5 | Czerny-style velocity: runs over a left hand | 63 > 80 (5.3) | | | fingers-13, target raised to the level |
| carrier | Czerny Op. 849 Nos. 29, 30; Op. 740 No. 5 | | | | library |
| **Level 8** | | | | | |
| 8.1 | Double 3rds legato in E-flat; double 6ths in C, each hand. **risk** | 3rds 3.5; 6ths 3.6 | staccato 6ths (Touch, advanced-13) | | advanced-4 (6ths), advanced-9; ONE key each |
| 8.2 | Scales in octaves, each hand. **risk** | 54 > 68 (2.3) | | | advanced-1 |
| 8.3 | Chord tremolo, each hand. **risk** | 64 > 80 (5.3) | | | fingers-20, moved from L7 |
| 8.4 | Repeated notes and Hanon patterns in all keys at speed | 69 > 88 (5.9) | | | fingers-14, target raised from 4.8; needs a left-hand form |
| carrier | Chopin Études in A minor and F minor [fingers] | | | | library |
| beyond | Chromatic scale in octaves together (5.3 is RCM Level 10); octaves together | | | | advanced-10, advanced-3 (together) |

### B2. Fingers: what a player must show to move up

| To leave | Show |
|---|---|
| Level 0 | the five-finger pattern even in each hand and together at 1.8 in two positions |
| Level 1 | a moving pattern (Hanon 1 or a study) together at 2.0; a five-finger position with a black key |
| Level 2 | three of: a Hanon 2-5 pattern together at 2.2; trills on 3-4 and 4-5 in each hand; a [fingers] study |
| Level 3 | a pattern together at 2.7; clean left-hand leaps at 1.5; one simple ornament in time |
| Level 4 | a pattern at 3.3; two voices in one hand |
| Level 5 | a pattern at 4.0 in a key the engine names; a turn or trill ending in time |
| Level 6 | measured trills in each hand; leaps of two octaves landing in time |
| Level 7 | double 3rds in one key, each hand; a staccato octave scale; all inside the risk caps |
| Level 8 | double 6ths in one key; octaves; a velocity study at the level's speed |

---

## 5. Technique > Hands apart (shared)

What belongs here by your boundary: two hands doing different MOVEMENTS at speed. A different touch or loudness per hand is Touch (see B3). From Level 4 the best material is real two-part music, so library excerpts are carriers. Type `line` with hands-together timing; where the hands do different jobs the complexity is x 1.2, so the fast hand's cap is S / 1.2.

### B1. Hands apart

| # | What is played | Start > target of the faster hand (notes/s) | Add once clean | Proves; opens | Id |
|---|---|---|---|---|---|
| **Level 0** (empty today) | | | | | |
| 0.1 | Hands take turns: four notes right, four notes left, five-finger position | quarters at 44 > 80 (1.3) | | handing a line from one hand to the other in time | k-indep-14 (take-turns variants), moved from L1 |
| 0.2 | One hand holds a note, the other plays five notes; then swapped | quarters at 44 > 80 (1.3) | | one hand still while the other moves | k-indep-14 (hold variants), moved from L1 |
| 0.3 | Both hands the same five notes: this is Fingers 0.2 together; counted there | | | | fingers-1 |
| **Level 1** | | | | | |
| 1.1 | Contrary motion in the five-finger position | quarters at 44 > 80 (1.3) | | | k-indep-14 (contrary variants) |
| 1.2 | Two against one: right hand quarters over left-hand half notes, then swapped | quarters at 76 > 96 (1.6) | | two speeds at once | NEW T-14 |
| 1.3 | A five-note melody over a held 5th in the left hand | quarters at 76 > 96 (1.6) | right hand louder (Balance, control-28) | | NEW T-15 |
| **Level 2** | | | | | |
| 2.1 | The scale over a two-note left-hand ostinato | 44 > 54 (1.8) | | | k-keyx-5, target lowered from 3.3 |
| 2.2 | 8ths in one hand over quarters in the other, then swapped | 44 > 54 (1.8) | | | NEW T-14 (8ths variant) |
| 2.3 | Carrier: a learned Level 1-2 piece with a moving left hand, 8 bars | piece tempo | | | library: Mozart Minuet in F, Petzold Minuet in G |
| **Level 3** | | | | | |
| 3.1 | A canon: the second hand enters a beat later | 54 > 66 (2.2) | | the same line out of phase | k-keyx-3, target lowered from 3.3 |
| 3.2 | Triplets against quarters; dotted against even | triplets at 34 > 44 (2.2) | | | NEW T-16 |
| 3.3 | Left-hand ostinato under a right-hand melody (first variant) | 54 > 66 (2.2) | | | k-indep-4, first variant opened a level earlier |
| **Level 4** | | | | | |
| 4.1 | Left-hand ostinato under a syncopated right-hand melody | 66 > 80 (2.7) | | | k-indep-4, target lowered from 3.3 |
| 4.2 | The canon in harmonic minor, and at two beats | 66 > 80 (2.7) | | | k-keyx-7, moved from L3 |
| 4.3 | Carrier: 8 bars of a two-part piece | piece tempo | a touch per hand (Touch) | | library: the Level 3 anonymous Minuets and Polonaises; Bach Little Prelude BWV 924 |
| **Level 5** | | | | | |
| 5.1 | 3 against 2: on one note each, then as a figure | triplets at 52 > 66 (3.3) | | | k-indep-5 (3:2 variants), advanced-2 (3:2 variant, moved from L4) |
| 5.2 | Carrier: 8 bars of an invention | piece tempo | | imitation between the hands | library: Bach Inventions 1, 4, 8 |
| 5.3 | The scale in one hand over waltz-bass leaps in the other | 66 > 80 (2.7) | | | k-keyx-5 with the left-hand pattern of k-keyx-4 (variant) |
| **Level 6** | | | | | |
| 6.1 | 4 against 3 | 16ths at 48 > 60 (4.0) | | | k-indep-5 (4:3 variants), advanced-2 (4:3 variant), moved from L4 and L5 |
| 6.2 | A held note over triplets | 50 > 80 (4.0) | a touch per hand | | k-indep-8 |
| 6.3 | Carrier: an invention or a two-voice fugue | piece tempo | | | library: Inventions 13, 14; WTC I Fugue No. 10 in E minor |
| **Level 7** | | | | | |
| 7.1 | The polyrhythms with the hands swapped: 2:3 and 3:4 | 50 > 63 (4.2) | | | advanced-6 |
| 7.2 | One hand leaps two octaves, the other holds a pattern | 50 > 96 (3.2) | | | k-keyx-8 |
| 7.3 | Carrier: a three-voice fugue exposition | piece tempo | | | library: WTC I Fugue No. 6 in D minor |
| **Level 8** | | | | | |
| 8.1 | Polyrhythm with moving figures: a scale in 3 against broken chords in 4 | 48 > 60 (4.0) | | | advanced-11 |
| 8.2 | Carrier: 4 against 3 in real music; a fugue in three or four voices | piece tempo | | | library: Chopin Fantaisie-Impromptu; WTC I Fugues Nos. 16, 4 |
| 8.3 | Jazz only: a written right-hand line over a left-hand walking bass | 60 > 132 (4.4) | swing | | k-indep-13, track changed from CJ to J |

### B2. Hands apart: what a player must show to move up

| To leave | Show |
|---|---|
| Level 0 | a line handed between the hands without a gap; one hand still while the other plays |
| Level 1 | contrary five-finger motion; two against one in both directions |
| Level 2 | a scale over an ostinato; 8ths against quarters in both directions |
| Level 3 | a canon; triplets against quarters |
| Level 4 | an ostinato under a syncopated melody; 8 bars of a two-part piece |
| Level 5 | 3 against 2 as a figure; 8 bars of an invention |
| Level 6 | 4 against 3; a two-voice fugue or invention excerpt |
| Level 7 | both polyrhythms with either hand leading; a three-voice exposition |
| Level 8 | a polyrhythm with moving figures; a fugue excerpt; Jazz: a line over a walking bass |

---

## 6. B3. Audit of the inventory (Technique)

### 6.1 Wrong level

| Id | Today | Should be | Why |
|---|---|---|---|
| scales-2 | L0 | L1 | 2 octaves hands alone is ABRSM Grade 1 |
| scales-17 | L1 | L0 (D minor), with a 2-octave variant at L1 | ABRSM Initial has D minor, 1 octave |
| scales-16 | L2 | L1 for the C major variants | C major together and contrary over 1 octave is Grade 1 |
| scales-15, scales-6, scales-18 | all L2 | melodic each hand L3, together L4; contrary minor L4 | three minor forms, together and contrary, all at L2 is five new things at once; ABRSM lets the player choose one form until Grade 4 |
| scales-7 (together variant) | L2 | L4 | chromatic hands together is Grade 4 |
| scales-9 | L5 | L3 | RCM asks the formula pattern from its Level 2 |
| scales-36 | L6 | L7 | 4-octave formula pattern is RCM Level 8 |
| scales-14 (major 6th apart) | L6 | L8 | ABRSM Grade 8 |
| scales-8 | L7, three intervals at once | 3rd L7, 6th L8, 10th beyond | ABRSM Grades 7 and 8; a 10th apart is in no board |
| fingers-8 | L4 | L1 | the thumb pass is the Level 0-1 problem; the tempo engine carries it upward |
| k-switch-2, -3, -4, -5, -7 | L3, L3, L4, L4, L6 | L3 at 2.7, L4, L5, L6, L8 | each is one level too fast; k-switch-4 uses all 12 keys before they open at L5 |
| k-modes-10, k-modes-9 | L8 | L4 and L5 (Jazz) | the modes through the parent scale are the EASIEST way into modes; all modes on one root is intermediate |
| scales-19, -20, scales-21 | L3, L3, L4 | L2 (Jazz) | Dorian and Mixolydian are first-grade material in every jazz board I could see; form 1a needs them |
| scales-22 | L4 | L3 (Jazz) | form 3c is a Lydian vamp at L3 |
| scales-29 | L3 | L2 (Jazz) | the basic blues (form 2a) is at L2 |
| scales-28 (hands alone) | L2 | L1 (Jazz) | the pentatonic is the first improvising pool |
| k-gospel-12 | L6 | L2 (Jazz) | a five-note scale with one added note; in ABRSM's early jazz grades |
| k-modes-3; k-modes-4, scales-34 | L5; L6 | L4; L5 | bebop dominant is Mixolydian plus one note |
| k-mmhm-3, -6, -10, -21 | L8 | L6 | Lydian dominant, altered, Phrygian dominant and whole-tone are what your own standing harmony rules ask for at ii-V level |
| k-mmhm-22, -23, -5, -25 | L8 | L7 | |
| arpeggios-20 | L4 | L1 | hand-over-hand is a beginner's arpeggio in every method |
| arpeggios-8 | L3 | L2 (1 octave), L3 (2 octaves) | RCM: broken triads with inversions from Prep B |
| arpeggios-2, arpeggios-9 | L4 | L6 | arpeggios in inversion are ABRSM Grade 7, RCM Level 7; hands alone one level before |
| arpeggios-12 | L4 | L5 | boards stay at 2 octaves until Grade 5 |
| arpeggios-14 | L5 | L4 | RCM Level 4: triads broken and blocked together |
| arpeggios-18 | L6 | L7 | RCM Level 7 |
| arpeggios-10, arpeggios-30 | L7 | L8 | RCM Levels 9-10 |
| arpeggios-13 | L8 | L2 if it is triads; L8 only if four-note chords | the title does not say; RCM has blocked triads at Levels 1-3 and four-note chords at 9 |
| arpeggios-7 | L4, CJ | L2-3, Jazz | a 1-octave 7th arpeggio is an early-grade jazz requirement; no classical board asks for major 7th or half-diminished arpeggios |
| fingers-2 | L0 | L1 | Hanon moves the hand; Level 0 stays in one position |
| fingers-3, k-indep-1, k-indep-9 | L1 | L3, L4, L4, risk = high | finger isolation in front of a beginner the app cannot see (section 1) |
| k-indep-2 | L3 | L5, risk = high | holding a chord while 4 and 5 move is Dohnányi-level work |
| k-indep-3, k-indep-10 | L2 | L4 | two voices in one hand first appears in Level 4-5 repertoire |
| fingers-6 | L2 | L5 | "all keys" before the keys are open |
| fingers-16, -17, -18 | L4, L5, L6 | L3, L4, L5 | fills the empty Level 3; Hanon 1-20 is of even difficulty, the level is the speed |
| fingers-9 | L5 only | mordent and grace note at L3, the rest at L5 | Level 2-3 pieces already contain them |
| fingers-19, fingers-20 | L6, L7 | L7, L8 | tremolo is the last exercise in Hanon's book |
| advanced-4 | L6, many keys | L7 (3rds), L8 (6ths), one key each | ABRSM: Grade 7 in G; Grade 8 in E-flat and C |
| advanced-10 | L7 | beyond L8 | chromatic octaves at 5.3 is RCM Level 10 |
| advanced-2, k-indep-5 | 3:2 and 4:3 together at L4 and L5 | 3:2 at L5, 4:3 at L6 | 4:3 first appears in Level 7-8 repertoire |
| k-keyx-7 | L3 | L4 | Level 3 already has the canon |
| k-sharm-3, k-sharm-4 | L0 | L3 (major), Jazz L5 for the Harris scales | broken 3rds through a whole scale at 3.7 is not pre-grade |
| k-sharm-1, k-sharm-2 | L2 | merge, see 6.3 | |
| k-sharm-5, k-sharm-6 | L3 | L7, with advanced-4 | these are double 3rds in one hand |

### 6.2 Wrong area or wrong track

| Id | Issue | Proposal |
|---|---|---|
| k-indep-6, k-indep-11 | "legato in one hand, staccato in the other" is graded by note length. By your section 3 that is Touch > Articulation, where control-34 already does it | move to Articulation and merge with control-34; collected for Part C |
| k-indep-8 | half of it is "a touch per hand" | keep the held note over triplets here; the touch is an axis |
| k-indep-13 | a walking bass is a Jazz left-hand role, tagged CJ | Jazz only; the same take gives evidence to Solo piano > Bass |
| k-keyx-4 | left-hand-only leap drill filed under Fingers | fine as a real exception to "three hand forms"; say so in the data |
| k-mmhm-21 | whole-tone tagged Jazz | CJ at Level 8: ABRSM Grade 8 asks it of every pianist |
| arpeggios-7 | jazz 7th arpeggios tagged CJ | Jazz |
| k-gospel-12, k-sharm-45, -46 | tagged CJ | Jazz (optional for Classical) |
| scales-19 to -27, k-modes-1 to -11, scales-32 | church modes tagged CJ, so a Classical-only learner is asked for 20 mode steps no classical board contains | Jazz required, Classical optional (never counted, never suggested). This touches your track rule, so it is collected for Part C; the tables above already work either way |
| fingers-7 | Hanon 39-43 ARE scales and arpeggios | delete as a step: it duplicates scales-10, scales-14, arpeggios-4, arpeggios-5 |
| k-sharm-7, -8, -11, -12 (in Building chords) | arpeggios at 3.2-4.5 notes/second filed under Harmony | for Round 5; they are Arpeggios by "movement at speed" |

### 6.3 Duplicates (one engine makes "the same thing, faster" a single step)

| Keep | Absorb | Why |
|---|---|---|
| fingers-1 | k-first-2, k-first-5, k-first-6 | one five-finger step with a ladder of hand forms and keys |
| harris-1 | scales-30 | the same 6th-diminished scale at 2.5 and at 4.0 |
| harris-25 | scales-31 | same for the minor 6th-diminished |
| harris-26 | scales-38 | same for the dominant diminished scales |
| scales-15, scales-18 (natural minor variants) | k-modes-1, k-modes-2 | Aeolian is the natural minor |
| k-switch-1 | k-modes-10 | "the scale from any degree" and "the modes through the parent" |
| scales-33 | k-modes-11 (Aeolian part) | natural minor over 4 octaves |
| scales-32 | k-modes-8 | the modes hands together over 3 octaves and over 4 |
| scales-28, scales-37, scales-29 | jazz-3 | "blues and pentatonic scales" |
| scales-3 and the mode steps | k-sharm-1, k-sharm-2 | "note by note, 2 octaves" in the right hand only is the plain scale |
| scales-5, fingers-3, k-indep-3, k-indep-6, k-keyx-1, k-keyx-3 | k-indep-9, k-indep-10, k-indep-11, k-keyx-6, k-keyx-7 (partly), advanced-7 | "the same in harmonic minor" or "in more keys" is the key axis, not a step |
| k-indep-5 | advanced-2 | 3:2 and 4:3 twice in Hands apart (and a third time as k-rhythm-2 in Time, for Round 4) |

### 6.4 Wrong tempo (level kept)

From the load check (script, complexity values of Round 1): 32 clear cases.

- **Above the cap:** k-sharm-3, -4 (3.7 at L0); k-sharm-1, -2 (4.0 at L2); k-sharm-45, -46 (4.0 at L3); k-switch-1 (2.5 at L2); k-switch-2 to -7; fingers-7 (4.6 at L3); k-indep-1, -9 (3.2 at L1); fingers-4, -5 (3.3 at L2); k-indep-3, -10 (3.1 at L2); k-keyx-4 (leaps at 2.0, L3); k-keyx-1 (broken octaves 3.7 at L5); fingers-9 (bursts of 10); advanced-10; k-keyx-5 (3.3 at L2); k-indep-6, -11, k-keyx-3, -7 (3.2-3.3 at L3); k-indep-4 (3.3 at L4 with two jobs); advanced-2 (4.2 at L4); k-indep-5 (5.3 at L5).
- **Arpeggios against ABRSM (18 steps):** too slow: arpeggios-1 (1.4), -22 (1.6), -23 (1.7), -3 (2.1). Too fast: arpeggios-5, -24 (3.1 at L5, ABRSM 2.93); arpeggios-4, -6, -11, -16, -18, -26 (3.7 at L6, ABRSM 3.33); arpeggios-15, -19, -28, -30 (4.1 at L7, ABRSM 3.73); arpeggios-31, -17 (4.6 at L8, ABRSM 4.4).
- **Flat where it should rise:** blocked chords arpeggios-25, -27, -29, -13 all at 1.2 chords/second from L5 to L8; use 1.0, 1.2, 1.3, 1.7.
- **Below the level for no reason:** harris-1, harris-25, harris-26, jazz-5 (2.5-2.8 at Levels 4-6: they are plain scales); the mode steps scales-21 to -27, k-modes-3, -4 and all k-mmhm-1 to -12 sit at 4.0 at Levels 5-8; fingers-14 (4.8 at L8); fingers-13 (3.3 at L7). A scale is a scale: its target is the level's speed.

### 6.5 Unnecessary, or beyond Level 8

- k-mmhm-13 to -16 (36 variants: modes of melodic and harmonic minor a 3rd, 6th and 10th apart); k-modes-5, -6, -7 (church modes a 3rd, 6th, 10th apart); scales-39 (Harris scales a 3rd, 6th, 10th apart, 12 variants); scales-35 (melodic minor in intervals). No board, no jazz method I know (b) asks for modes in parallel intervals. Beyond Level 8, never required.
- k-mmhm-7, -8, -9, -11, -12 as separate 8-variant steps (Locrian natural 6, Ionian sharp 5, Dorian sharp 4, Lydian sharp 2, altered double-flat 7): one step, "harmonic minor from every degree" (k-mmhm-26), covers them.
- arpeggios-6 (contrary), arpeggios-15: contrary-motion arpeggios are in no board. Nice-to-have only.
- advanced-8 ("hand crossing; leaps and double 6ths in more keys"): three unrelated things in one step; split along the rows above or drop.
- jazz-5 (12 variants of seven chord scales in one step): replaced by the Jazz table's separate rows.

### 6.6 Hand forms missing (your decision: right, left and together unless there is a real exception)

Right hand only, or no left-hand form: k-sharm-1, -2, -3, -4, -5, -6, -45, -46; scales-12; k-mmhm-25, -26; arpeggios-8, -5, -14, -10; fingers-4; fingers-14. No right-hand form: scales-34, arpeggios-30, k-first-6. Real exception: k-keyx-4. Together only where a hands-alone form is needed first: k-gospel-12. The ABRSM pattern gives the default ladder for all of them: new key hands alone, the level after together.

---

## 7. B4. Gaps: new steps, defined for the generator

Format: pattern; rhythm; hands; keys; target; level and track; measured; must or nice; which kind of answer.

| NEW | Definition |
|---|---|
| **T-1** contrary 5 notes | RH 1-2-3-4-5 up from middle C and back; LH 1-2-3-4-5 down from middle C and back; 8ths; together; C major (then G, D minor as keys open); 1.8 notes/s (quarter = 54); L0, CJ; N T C H. **Must** (ABRSM Initial). New exercise |
| **T-2** minor 2 octaves | scales-17 with range = 2 octaves; 8ths; each hand; A, D minor, natural or harmonic by the learner's choice; 2.0; L1, CJ; N T C. **Must** (Level 1 has one step today). Variation of scales-17 |
| **T-3** chromatic contrary | both hands start on D (thumb RH, thumb LH) and move apart by semitones for 1 octave and back; 8ths; together; from D, then A-flat; 2.7; L3, CJ; N T C H. **Must** (ABRSM Grade 3). Variation of scales-7 |
| **T-4** 3 octaves in triplets | major and harmonic minor over 3 octaves, triplet 8ths, accent on each beat; together; all keys; 4.0 (quarter = 80); L5, CJ; N T C H, accents by D. Nice. Variation of scales-3 (rhythm + range) |
| **T-5** first modes | the notes of C major from D to D (Dorian) and from G to G (Mixolydian), 1 octave up and down; 8ths straight, then swing; each hand; then the same degrees of G and F major; 2.0; L1, J; N T C. **Must** (form 1a needs it). Variation of k-switch-1 |
| **T-6** block then break | bar 1: triad 1-3-5 as a half-note chord, twice; bar 2: 1-3-5-3 in quarters, end on 1; each hand; C major, D minor; untimed first, then 1.7; L0, CJ; N T C, and for the chord H (notes of the chord within the level's limit). **Must**. New exercise |
| **T-7** D minor over a 5th | arpeggios-1 in D minor (and A minor at L1); as arpeggios-1; L0, CJ. **Must** (ABRSM Initial). Variation |
| **T-8** major arpeggio 2 octaves | 1-3-5 over 2 octaves and back, standard fingering shown; 8ths; each hand; D, A (then keys by level); 2.1; L2, CJ; N T C. **Must** (only the minor exists). Variation of arpeggios-23 |
| **T-9** dominant 7th arpeggio, 1 octave | 1-3-5-flat 7-8 and back; 8ths, straight and swing; each hand; G7, C7, F7, then by level; 2.1; L2, J; N T C. **Must** for Jazz. Variation of arpeggios-7 |
| **T-10** arpeggio to the 9th | 1-3-5-7-9 and back for major 9, dominant 9, minor 9; 8ths; each hand; Level 4 keys; 2.7; L4, J; N T C. Nice (ABRSM Jazz has it, a) |
| **T-11** 7th arpeggios round the cycle | one bar each of ii m7, V7, I maj7 up from the root, moving down a 5th each bar, through 12 keys; 8ths; right hand, then left; 2.9; L5, J; N T C. Nice. Variation of arpeggios-7 (order) |
| **T-12** five-finger skips and repeats | fingers 1-3-2-4-3-5-4-2-1 on the five-finger position; second figure 1-2-1-3-1-4-1-5; 8ths; each hand, then together; C, G, F, D minor, A minor; 1.8; L0, CJ; N T C. **Must** (after merging, Level 0 has one real pattern). New exercise |
| **T-13** broken 3rds in position | 1-3, 2-4, 3-5, 2-4, 1-3 as 8ths; each hand, then together; five-finger positions of the level; 2.0; L1, CJ; N T C. Nice. New exercise |
| **T-14** two speeds | the five-finger pattern in quarters in one hand over half notes on 1 and 5 in the other, then swapped (Level 1, fast hand 1.6); the same with 8ths over quarters (Level 2, fast hand 1.8); C, G, F; CJ; N T C H. **Must** (this is what Level 1-2 pieces demand of the hands). New exercise |
| **T-15** melody over a held 5th | left hand holds 1 + 5 as whole notes; right hand plays a generated five-note melody in quarters (steps only, 4 bars); swap at Level 2; 1.6; L1, CJ; N T C H. Nice (a Level 0-1 library piece can stand in). Variation of a piece, or new |
| **T-16** three against one, dotted against even | right hand triplet 8ths on the five-finger pattern over left-hand quarters, then swapped; second figure: dotted quarter + 8th over even quarters; 2.2; L3, CJ; N T C H. **Must** (Level 3 loses two steps to Touch). New exercise |

**Zeros and thin levels judged.**

- Hands apart Level 0 = 0: not correct. Two variants of k-indep-14 belong there (no new material).
- Scales Level 1 = 1: not correct; five rows after the moves and T-2.
- Arpeggios Levels 0-2 = 1 each: not correct; T-6, T-7, T-8 and three moves give 3-4 rows each.
- Fingers Level 3 = 2: fixed by moving Hanon 6-10 down and splitting the ornaments.
- Hands apart Levels 2, 5, 6 = 1 each: fixed by T-14, k-indep-5 split, and library carriers.
- Scales Level 8 Jazz = 33: too much; 9 steps remain (in 4 rows), 10 move down to Levels 4-7, 14 merge or go beyond Level 8.

---

## 8. B5. Where Classical and Jazz should really differ

| Topic | Classical | Jazz |
|---|---|---|
| Core scales, arpeggios, speeds, keys, hand order | the same for both. A jazz pianist needs the major and minor scales at the same speeds | |
| Modes | optional; no board asks | required, and early: Dorian and Mixolydian at L1, Lydian at L3, the rest by L5 |
| Pentatonic and blues | optional | required at L1-2 |
| Bebop, Harris, melodic-minor modes, symmetric scales | never asked (your rule) | L4-8 as in the table |
| Whole-tone | L8 | L6 |
| Feel on scales | straight; swing only as a Time exercise from L3 | swing from L1; off-beat accents from L2 |
| Forms a 3rd / 6th apart, formula pattern, 4-octave stamina | required (ABRSM, RCM) | I would make them optional for a Jazz-only learner above Level 6: no jazz board has them. This touches your "shared level" rule: Part C |
| Arpeggio content | triads, then dominant and diminished 7ths from L5 | 7th-chord arpeggios from L2, to the 9th at L4; inversions of triads matter less |
| Double 3rds and 6ths, octave scales | required at L7-8 | optional; locked hands and octave melodies are trained in Solo piano |
| Hands apart from L4 | two-part and fugal excerpts | the same up to L5; from L6 the real independence work is a line over comping or a bass, which lives in Solo piano. Those takes should send their hands-together evidence here, so a Jazz learner is not asked for fugues |
| Start degree and order | from the tonic, as examined | from any degree, in cells (1-2-3-5), round the cycle: this is the bridge to improvising |

---

## 9. Parameter table for the engines: Technique

| Parameter | L0 | L1 | L2 | L3 | L4 | L5 | L6 | L7 | L8 |
|---|---|---|---|---|---|---|---|---|---|
| Scale target, notes/s | 1.8 | 2.0 | 2.2 | 2.7 | 3.3 | 4.0 | 4.8 | 5.3 | 5.9 |
| Arpeggio target | 1.73 | 1.93 | 2.1 | 2.4 | 2.67 | 2.93 | 3.33 | 3.73 | 4.4 |
| In-position figures, cap (S / 0.75) | 2.4 | 2.7 | 2.9 | 3.6 | 4.4 | 5.3 | 6.4 | 7.1 | 7.9 |
| Hands apart, fast hand, cap (S / 1.2) | 1.5 | 1.7 | 1.8 | 2.2 | 2.7 | 3.3 | 4.0 | 4.4 | 4.9 |
| Leaps, cap (S / 1.8) | - | - | - | 1.5 | 1.8 | 2.2 | 2.7 | 2.9 | 3.3 |
| Scales a 3rd / 6th apart | - | - | - | - | - | - | - | 4.0 | 4.0 |
| Double 3rds / 6ths, one hand | - | - | - | - | - | - | - | 3.1 | 3.5 |
| Blocked 4-note chords, chords/s | - | - | - | - | - | 1.0 | 1.2 | 1.3 | 1.7 |
| Range of the plain scale, octaves | 1 | 2 | 2 | 2 | 2 | 2 | 4 | 4 | 4 |
| Keys open | C; Dm | + G, F; Am | + D, A; Em, Gm | + B-flat, E-flat; Bm, Cm | + B, F-sharp, A-flat; F-sharp m, Fm | all | all | all | all |
| Hand form of a key | alone | new keys alone; C together | new alone, last level's together | same | same | together | together | together + a 3rd apart | together + a 6th apart |
| Minor forms | one, by choice | one | harmonic | + melodic alone | + melodic together | both | both | both | both |
| Timing spread / floor | 12 % / 25 ms | 12 / 25 | 9 / 20 | 9 / 20 | 7 / 15 | 7 / 15 | 5.5 / 12 | 5.5 / 12 | 5.5 / 12 |
| Hands together, ms | 60 | 60 | 45 | 45 | 35 | 35 | 30 | 30 | 30 |
| Keys required for a pass | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 |
| Axes open on a scale | loud / soft | + crescendo, legato / staccato (1 octave), balance; swing (J) | + accents, slur groups, start degree, click on 2 and 4 | + rhythm, a touch per hand, slow and steady | + staccato on the full scale, triplets | + click on 1 only | + silent bar | + 3rd apart | + 6th apart |
| Axes required | 0 | 0 | 0 | 0 | 1 | 1 | 1 | 1 | 2 |
| risk = high: takes in a row / minutes a session | - | - | - | 4 / 4 | 4 / 4 | 4 / 4 | 4 / 5 | 4 / 5 | 4 / 5 |
| Double notes and octaves: keys | - | - | - | - | - | - | - | 1 | 1 |

Engine roles for the area: `tempo_role = climb`; `untimed_first = true` unless evidence is 80 % of target; type `line` (N T C, H when together); `min_keys = 2`; weaker hand up to 67 % of hands-alone takes; no exceptions beyond X4 (risk) of Round 1.

---

## 10. Checks

- **Load check, before:** 32 of 188 Technique steps above their level cap, plus 18 arpeggio steps off ABRSM's row (script on the inventory; list in 6.4). **After:** every target in the B1 tables is at or under its cap by construction (scale rows at S, arpeggio rows at the ABRSM value, hands-apart rows at S / 1.2 or below, leaps at S / 1.8).
- **Every id in this file exists in the inventory** (checked by script against the 1,092 ids), and every new step is marked NEW T-1 to T-16.
- **Equal depth:** each of the four sub-areas has 3 to 8 rows at every level 0-8; the Jazz scale table has rows at Levels 1-8 and says why Level 0 has none.
- **Engines:** nothing in this round needs logic of its own. The one structural request is data: a step may name library excerpts as carriers (used for Fingers and Hands apart).
- **Left hand in Improvisation:** not touched. k-indep-13 (a walking bass under a line) is pointed to Solo piano, not to Improvisation.
- **Copyright:** every carrier named is from your public-domain library.
- **Agrees with Round 1?** Yes, with one refinement: Round 1 said "about 25 steps" across all areas exceed their level by a factor of 1.5 or more; the count of 32 here is Technique alone at any excess over 5 %.

**Collected for Part C** (not changed here): church modes required of Classical learners; articulation-per-hand filed under Hands apart; diatonic arpeggios filed under Building chords; whether a Jazz-only learner should be held to 4-octave and interval forms above Level 6.

**Needs your data:** whether Hanon steps predict anything (compare scale tempo gains of learners who do and do not practise them); the real clean-tempo ratio of arpeggios to scales per level (it sets c); how often held-note steps end in a fatigue signature.

**Not checked this round:** Trinity technical work; ABRSM Jazz Piano grade-by-grade lists; Cortot, Brahms, Dohnányi and Pischna texts (cited from memory, b); Levine and Berklee for the jazz scale order (b).

[Back to contents](#contents)


---

<a id="round-03"></a>

# Round 3 of 12: Touch (Dynamics, Balance, Articulation, Pedal)

Same frame, engines and marks as before: **(a)** source checked now, **(b)** known, not checked now, **(c)** my judgement. Nothing here adds engine logic. A Touch step is what Round 1 called a combination: a CARRIER the learner has already passed (an exercise, or 8 learned bars of a piece) plus ONE expression axis, graded by one gate measure.

---

## 0. In brief (for the phone)

1. **Touch is the thinnest area in the app: 49 steps for 4 sub-areas and 9 levels**, mostly one per level. The fix is not 60 new drills. Each level below gets two or three exercise rows and one piece row, and the piece row uses a feature you already built (section 10).
2. **Nine Touch steps from Level 3 to Level 6 all have the same tempo, 2.5 notes/second.** A Touch step should not have a tempo of its own: it takes 90 % of the speed its carrier was passed at, one level down. That gives 1.6, 1.6, 1.8, 2.0, 2.4, 3.0, 3.6, 4.3, 4.8.
3. **What the gate measures has to be written down exactly**, or Touch cannot be graded by code. Section 2 defines six dynamics tests, one balance test, four note-length tests and one pedal test, each with a limit per level.
4. **Velocity is not loudness until the keyboard is calibrated.** The same "piano" is velocity 36, 48 or 61 depending on whose convention you read (a). Twenty seconds of soft, medium, loud per instrument, then relative bands.
5. **Pedal: judge the result, not the milliseconds.** Research found no single timing rule for pedal changes across players and tempos (a). So the gate is "no old note caught, no gap in the sound", inside a wide window.
6. **Half-pedal needs hardware many learners do not have.** A basic pedal sends only on and off (a). Those steps are skipped, and not required, on such a pedal.
7. **Moves:** crescendo-up-diminuendo-down from Level 5 to Levels 2-3; "one hand loud, one soft" on the same notes from Level 1 to 3 (it is far harder than melody over held notes); voicing the top of a chord from Level 3 to 4-5; legato pedal through broken chords from Level 2 to 3.
8. **Empty levels judged:** Balance 0 and Pedal 0 are correct zeros. Pedal 1 gets one optional step. Pedal 3 and Pedal 8 are real gaps, filled by two new steps each plus pieces.
9. **21 NEW steps** are defined in section 8: 11 must-have, 10 nice-to-have.
10. Classical and Jazz share Touch almost entirely. They differ in the carrier (jazz scales, voicings, lines), in where accents fall (off-beat, with swing), and in Balance from Level 5, which you already split correctly.

Not verified this round: Trinity's per-grade dynamics and articulation lists beyond what Round 1 saw; any board's written guidance on when the pedal starts.

---

## 1. The yardstick

**Boards.**

- Trinity builds touch into its technical work at every grade: besides scales, the candidate prepares short exercises in three groups, one of which is "tone, balance and voicing" (a, [Trinity: piano technical work](https://resources.trinitycollege.com/piano/piano-technical-work)). Its scales carry a set loudness and touch (f, mf, p; legato, later staccato), as seen in Round 1.
- ABRSM asks staccato scales at Grade 5 hands alone, "legato or staccato" from Grade 6, and both legato and staccato 3rds at Grade 7 (a, Round 2 table). It sets no dynamics on scales; tone and shape are judged in the pieces (b).
- RCM starts with five-finger patterns legato AND staccato at its first level (a, Round 2).
- No board I could read says when the pedal begins. In ABRSM and Trinity lists, pieces that need pedal appear from about Grade 2-3 (b).

**Research on measuring touch from key data.**

- Articulation is measured in studies exactly as you can measure it: by key overlap between consecutive notes (positive = legato, negative = detached) and dynamics by key velocity. In a study of 36 expert pianists, they exaggerated both when demonstrating for a learner (a, [Scientific Reports 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9734145)). Two uses: the measures are standard, and the app's "show me" demonstration should exaggerate.
- In performances of a Mozart Andante, staccato notes lasted about 40 % of the gap to the next note, repeated notes about 60 %, and the overlap in legato depended on the note's length (a, [Bresin and Battel 2000](https://informahealthcare.com/doi/abs/10.1076/jnmr.29.3.211.3092)). So: a staccato limit of 50 % is realistic, a repeated note can never be held to a legato standard, and a legato limit must be a ratio, not a fixed overlap.
- Pedal timing relative to the keys follows no single rule across tempos or players (a, Repp 1996-97 as summarised in [a 2026 review of pedal sensing](https://www.preprints.org/manuscript/202608.1643)); the same review warns that a pedal trace can "quietly start passing as a pedagogical judgment". I take that seriously: the pedal gate below checks the sounding result.
- An emphasised voice usually sounds about 30 ms early as a by-product of being louder (a, Goebl 2001, Round 1). So in Balance steps the hands-together limit is relaxed to 50 ms and never counted against the louder part.

**Hardware.**

- Dynamic marks have no fixed velocity. One widely copied ladder puts p at 48, mf at 80, f at 96 (a, [course handout](https://myweb.liu.edu/jmeschi/sp21/mus14b/MIDI2DynamicsMarks.pdf)); a comparison of three programs finds "p" at 36, 48 and 61 (a, [Pianoteq forum](https://forum.modartt.com/viewtopic.php?id=6959)). Keyboards differ as much.
- A basic sustain pedal is a switch that sends 0 or 127; only "half-damper" pedals send the range in between (a, [Sweetwater glossary](https://www.sweetwater.com/insync/half-damper/)).

---

## 2. How Touch is measured: the gate tests (data for the measurement engine)

Type `touch` from Round 1: one gate test must pass; the carrier's notes need 95 %; timing is allowed 1.5 x the level's limit; continuity as always. Verdict rule as everywhere; for a gate with a minimum, "almost" = at least two thirds of the required value.

**Calibration (once per instrument, 20 seconds).** The learner plays five notes soft, five medium, five loud. The three means set the bands: **p** up to halfway between soft and medium, **mf** up to halfway between medium and loud, **f** above; **pp** = more than 12 below the soft mean, **ff** = more than 10 above the loud mean. Without calibration the defaults are pp to 40, p to 64, mf to 88, f to 112, ff above (c). All differences below are in velocity units after calibration.

| Test | Definition (computable) | Used for |
|---|---|---|
| D-level | share of notes inside the named band | "play it p" |
| D-even | standard deviation of velocity inside one dynamic | soft at speed, evenness |
| D-contrast | mean of the loud part minus mean of the soft part | loud / soft, echo, terraces |
| D-slope | straight line fitted to velocity against note number: total rise (or fall) and correlation r | crescendo, diminuendo |
| D-accent | accented notes minus the mean of the others; no other note within half that distance of the accents | accents, sf, ghost notes (negative accent) |
| D-balance | mean of the louder part minus mean of the softer part; the parts are hands, or voices tagged in the notation | all of Balance |
| L-short | held time / gap to the next onset, at most s | staccato |
| L-long | the same ratio at least l; from Level 4 also no overlap beyond 30 % of the gap; repeated notes exempt | legato |
| L-mid | ratio between 0.55 and 0.85 | portato |
| L-slur | inside a slur L-long; last note of the slur ratio at most 0.7 | slur groups |
| P-change | for every change of harmony: the pedal is up at some moment between 50 ms before and W after the new chord; it stays up at least 50 ms; it is down again before the new chord's keys are released; no key of the old chord is down or caught when it goes down; no silence between the chords | every pedal step |
| P-level | pedal value inside a zone (needs a pedal that sends the range) | half-pedal |

Data each step must carry beyond the usual: `carrier` (step id or piece excerpt), `axis`, `gate` (one test and its limit), and for D-balance on written music the tag of each note (melody, bass, inner). MIDI cannot tell hands or voices; the tags come from the notation.

---

## 3. Touch > Dynamics (shared)

**Touch tempo.** Target = 0.9 x the level speed one level down (the carrier's passed speed): 8ths at quarter = 48, 48, 54, 60, 72, 88, 108 for Levels 0-6, then 16ths at 63 and 72 (1.6, 1.6, 1.8, 2.0, 2.4, 2.9, 3.6, 4.2, 4.8 notes/second). A learner who has passed the carrier OPENS at this tempo; the challenge is the gate. "At speed" rows use 0.9 x the level's own speed. Piece carriers use 0.9 x the learned tempo.

### B1. Dynamics

| # | What is played (carrier; hands) | Gate and limit | Tempo | Proves; opens | Id |
|---|---|---|---|---|---|
| **Level 0** | two levels only: loud, soft | | | | |
| 0.1 | five-finger pattern, all loud, then all soft; each hand | D-contrast 15 between the two halves | Touch tempo | the arm can choose a level and keep it | control-19 |
| 0.2 | the same, hands together at one level | D-contrast 15; both hands within 8 of each other | Touch tempo | | control-19 (needs a together form) |
| 0.3 | piece: 8 learned bars loud, then soft; then accent on beat 1 | D-contrast 15; D-accent 10 | piece | | section 10 variation; Gurlitt First Lessons, Türk The Merry Boy |
| **Level 1** | three levels: p, mf, f | | | | |
| 1.1 | one octave at mf, at p, at f; each hand | D-level 80 % | Touch tempo | a named level, not just "more" | control-20 (level variants) |
| 1.2 | echo: two bars loud, the same two bars soft, in one take | D-contrast 15 | Touch tempo | changing level without stopping | NEW U-1 |
| 1.3 | crescendo up, diminuendo down, one octave, each hand | D-slope: rise 12, r 0.6 | Touch tempo | a gradual change | control-20 (crescendo variants) |
| 1.4 | piece: accents on beats 1 and 3 | D-accent 10 | piece | | section 10; Ode to Joy, Mozart Minuet in F |
| **Level 2** | | | | | |
| 2.1 | a 2-octave scale held at p, at mf, at f; each hand | D-level 85 %, D-even 10 | Touch tempo | evenness through the thumb pass | control-3 (three of its five levels; needs a left-hand form) |
| 2.2 | accents every 3rd, every 4th note; each hand | D-accent 12 | Touch tempo | an accent on any finger | control-5 (needs a left-hand form) |
| 2.3 | crescendo up, diminuendo down, 2 octaves, each hand | D-slope: rise 15, r 0.7 | Touch tempo | | control-4 (hands-alone variants), moved from L5 |
| 2.4 | piece: echo, a phrase loud then soft | D-contrast 15 | piece | | section 10; Clementi Sonatina in C (I), Petzold Minuet in G |
| **Level 3** | | | | | |
| 3.1 | crescendo up, diminuendo down, 2 octaves together | D-slope: rise 18, r 0.75, both hands | Touch tempo | two hands shaping as one | control-4 (together), moved from L5 |
| 3.2 | contrary motion: louder out, softer in | D-slope 18, r 0.75 | Touch tempo | | control-14 |
| 3.3 | terraces: one bar f, one bar p, together, no slope between | D-contrast 18 | Touch tempo | a sudden change | U-1 (one-bar variant) |
| 3.4 | piece: crescendo to the top of the phrase | D-slope 15, r 0.7 over the phrase | piece | | Burgmüller Arabesque, Schumann The Wild Horseman |
| **Level 4** | | | | | |
| 4.1 | chromatic scale with a crescendo and diminuendo | D-slope 20, r 0.8 | Touch tempo | | control-15 |
| 4.2 | the required combination: a scale f and staccato, then p and legato | D-level 85 % and L-short / L-long | Touch tempo x 0.9 | two axes at once (the Trinity pair) | scales-3 + two axes; no new step |
| 4.3 | accents on the off-beat 8ths (Jazz: in swing) | D-accent 12 on the "and" | Touch tempo | the accent leaves the beat | control-5 (off-beat variant) |
| 4.4 | piece: one line over 4-8 bars | D-slope 20, r 0.8 | piece | | Schumann First Loss, Beethoven Sonatina in F |
| **Level 5** | four levels: + pp | | | | |
| 5.1 | soft at speed: p, then pp | D-level 85 %, D-even 8, no missed note | 0.9 x level speed: 108 (3.6) | control, not weakness, when soft | control-16 |
| 5.2 | the reverse shape: diminuendo up, crescendo down | D-slope 20, r 0.8 | Touch tempo | shaping against the hand's habit | control-13, moved from L6 |
| 5.3 | sudden soft: crescendo for 2 bars, then p at once | D-slope 15 then D-contrast 20 across the bar line | Touch tempo | | NEW U-2 |
| 5.4 | piece: a long rise and fall | D-slope 20, r 0.8 | piece | | Chopin Prelude in E minor, Burgmüller Ballade |
| **Level 6** | | | | | |
| 6.1 | terraces over 4 octaves: p, mf, f, ff by octave, and back | D-contrast 10 between neighbours, D-even 7 inside each | Touch tempo | four distinct levels in one take | NEW U-3 |
| 6.2 | one accented note (sf) inside a soft line; the line stays soft after it | D-accent 25; D-even 8 on the rest | Touch tempo | an accent that does not drag its neighbours up | NEW U-4 |
| 6.3 | Jazz: ghosted notes: marked off-beat notes far below the line | D-accent -20 on the ghosts | Touch tempo, swing | | NEW U-5 (Jazz) |
| 6.4 | piece: three terraces | D-contrast 15 between them | piece | | Chopin Prelude in C minor, Schubert Moment musical in F minor |
| **Level 7** | five levels: + ff | | | | |
| 7.1 | 4 octaves together: crescendo up, diminuendo down | D-slope 30, r 0.9 | 0.9 x level speed: 16ths at 72 (4.8) | | control-21, target lowered from 5.3 |
| 7.2 | a long crescendo over 8 bars with no dip | D-slope 30, r 0.9 | Touch tempo | | control-21 (one-direction variant); on a piece: section 10 "long crescendo" |
| 7.3 | sf inside pp; fp (loud attack, the next note already soft) | D-accent 30; next note within the p band | Touch tempo | | U-4 (pp variant) |
| 7.4 | piece: from pp to ff and back | D-contrast 30 | piece | | Chopin "Raindrop", Beethoven Pathétique (I) |
| **Level 8** | | | | | |
| 8.1 | ff up, pp down, hands together | D-contrast 35, D-even 6 | 16ths at 72 (4.8) | the whole range at speed | control-24 |
| 8.2 | pp at full speed | D-level 90 %, D-even 6, no missed note | 0.9 x level speed: 16ths at 80 (5.3) | | control-16 (Level 8 variant) |
| 8.3 | five terraces, pp to ff, in 16ths | D-contrast 10 between neighbours | Touch tempo | | U-3 (five-level variant) |
| 8.4 | piece: sustained pp and ppp | D-level 90 % in the pp band | piece | | Debussy Clair de lune, Chopin Étude in A-flat |

Jazz learners get the same rows on jazz carriers (a mode, a bebop scale, a learned lick); that is the carrier field, so control-42 ("the same on jazz scales") is not a separate step.

### B2. Dynamics: what a player must show to move up

| To leave | Show |
|---|---|
| Level 0 | loud and soft, 15 apart, in each hand |
| Level 1 | three named levels on one octave; an echo; a rise over 8 notes |
| Level 2 | one level held through 2 octaves (spread 10); accents on any finger; a 2-octave crescendo each hand |
| Level 3 | the same shape in both hands together; a sudden change of level |
| Level 4 | a shape on the chromatic scale; one combination of loudness with touch |
| Level 5 | pp at speed without losing notes; the reverse shape |
| Level 6 | four terraces; an accent that stays alone |
| Level 7 | a 4-octave crescendo with r 0.9; an accent inside pp |
| Level 8 | pp to ff at speed; pp held at full speed |

---

## 4. Touch > Balance (shared to Level 4; separate material from Level 5)

Prerequisites from Round 1 (A1 row 8): Hands apart and Dynamics in each hand, one level down. That is why Level 0 is a correct zero: the learner cannot yet do two things at once, and cannot yet hold a level in each hand.

### B1. Balance

| # | What is played | Gate: D-balance | Tempo | Proves; opens | Id |
|---|---|---|---|---|---|
| **Level 0** | nothing: correct zero (see above) | | | | |
| **Level 1** | | 8 | | | |
| 1.1 | a five-finger figure, loud, over held notes in the other hand | right minus left 8 | quarters at 96 (1.6) | a moving hand over a still one | control-28 |
| 1.2 | a five-note melody over a held 5th; right hand louder | 8 | quarters at 96 | | T-15 (Round 2) + balance axis |
| 1.3 | piece: right hand louder | 8 | piece | | section 10; Ode to Joy, Mozart Minuet in F |
| **Level 2** | | 10 | | | |
| 2.1 | the figure, loud, over a moving left hand | 10 | Touch tempo | both hands move, one leads | control-29 |
| 2.2 | a melody over a broken chord in quarters (1-5-3-5) | 10 | Touch tempo | prepares melody over Alberti | NEW U-6 |
| 2.3 | piece: right hand louder over a flowing left hand | 10 | piece | | Schumann Melody, Petzold Minuet in G, Musette in D |
| **Level 3** | | 10 | | | |
| 3.1 | the SAME scale in both hands, one hand louder; then swapped | 10 | Touch tempo x 0.9 | the hands separate in loudness while doing the same movement | control-8 (absorbs k-indep-7 and k-indep-12) |
| 3.2 | left hand loud over a held right-hand note | left minus right 10 | Touch tempo | the left hand can lead | control-30 |
| 3.3 | piece: left hand louder | 10 | piece | | section 10; Schumann The Wild Horseman (middle section) |
| **Level 4** | | 12 between hands; 8 inside a hand | | | |
| 4.1 | melody over an Alberti bass | 12 | Touch tempo | | control-7 |
| 4.2 | two-note chords (6ths, 3rds): the top note louder; each hand | top minus bottom 8 | half-note chords at 60 | the first voicing inside one hand | control-6 (two-note variant), moved from L3 |
| 4.3 | piece: the top voice of a chorale; a melody over chords | 8 inside the hand; 12 between hands | piece | | Bach chorales (Level 3-4 sets), Schumann First Loss |
| **Level 5** | | 12; 8 inside a hand | | | |
| 5.1 C | melody over a flowing accompaniment | 12 | Touch tempo | | control-35 |
| 5.1 J | a right-hand line over quiet left-hand chords | 12 | Touch tempo, swing | the soloist's balance | control-36 |
| 5.2 | the left hand in two layers: bass note louder than the after-beat chords (waltz, stride) | bass minus chords 8 | quarters at 100 | a pattern with its own inner balance; opens three layers | NEW U-7 |
| 5.3 | three- and four-note chords: the top note louder | 8 | half-note chords at 60 | | control-6 (full-chord variants) |
| 5.4 | piece | 12 | piece | | Mozart K. 545 (II), Mendelssohn Venetian Gondola Song, Chopin Prelude in E minor |
| **Level 6** | | 15; 10 inside a hand | | | |
| 6.1 C | melody on top of chords, in one hand | 10 inside the hand | chords at 60 | | control-37 |
| 6.1 J | jazz chords with the melody on top, in one hand | 10 | chords at 72 | prepares chord melody | control-38 |
| 6.2 | three layers: melody, bass, inner chords | melody minus bass 6, bass minus inner 6 | quarters at 100 | | NEW U-8 |
| 6.3 | piece | as above | piece | | Chopin Waltz in B minor, Liszt Consolation No. 1 |
| **Level 7** | | 15; 12 inside a hand | | | |
| 7.1 C | melody on top of chords, growing and falling over the phrase | 12, and D-slope 20 on the melody | chords at 60 | balance and shape at once | control-39 |
| 7.1 J | locked hands with a singing top voice | top minus the rest 12 | chords at 80 | | control-40 |
| 7.2 | a melody in the middle: the thumbs carry it between bass and upper chords | melody minus upper part 10 | quarters at 88 | | NEW U-9 |
| 7.3 | piece | as above | piece | | Mendelssohn Op. 19 No. 1, Schumann Träumerei, Chopin "Raindrop" |
| **Level 8** | | 15; 12 inside a hand | | | |
| 8.1 | one hand grows and falls, the other stays soft | D-slope 25 in one hand; the other D-even 8 and 15 below | 16ths at 72 (4.8) | two dynamic plans | control-25 |
| 8.2 J | a solo line over a quiet moving bass | 15 | 8ths at 120 (4.0) | | control-41 |
| 8.2 C | a fugue: the subject louder in whichever voice it lies | subject minus other voices 8 at every entry | piece | | NEW U-10 (library carrier with tagged entries) |
| 8.3 | piece | as above | piece | | Beethoven Pathétique (II), Schubert Impromptu in G-flat |

### B2. Balance: what a player must show to move up

| To leave | Show |
|---|---|
| Level 1 | a moving hand 8 louder than a held one, on an exercise and on a piece |
| Level 2 | a melody 10 louder than a moving accompaniment |
| Level 3 | either hand 10 louder on the same notes; the left hand leading |
| Level 4 | melody over Alberti at 12; the top of a two-note chord at 8 |
| Level 5 | Classical: melody over a flowing accompaniment; Jazz: a line over chords; both: bass over after-beats |
| Level 6 | a melody on top of chords in one hand at 10; three layers |
| Level 7 | that melody shaped over a phrase; a melody in the middle of the texture |
| Level 8 | two independent dynamic plans; the subject of a fugue, or a line over a moving bass |

---

## 5. Touch > Articulation (shared)

### B1. Articulation

| # | What is played | Gate and limit | Tempo | Proves; opens | Id |
|---|---|---|---|---|---|
| **Level 0** | | short: 60 %; long: 85 %; 80 % of notes | | | |
| 0.1 | five-finger pattern legato; each hand | L-long 85 % | Touch tempo | one key goes down as the last comes up | control-17 (legato variants) |
| 0.2 | five-finger pattern staccato; each hand, then together | L-short 60 % | Touch tempo | a release that is chosen | control-17 (staccato variants) |
| 0.3 | legato from hand to hand: the line passes from right to left with no gap | L-long across the join | Touch tempo | | NEW U-11 (nice) |
| **Level 1** | | | | | |
| 1.1 | eight notes legato, then staccato; each hand | L-long 85 %; L-short 60 % | Touch tempo | touch survives the thumb pass | control-31 (absorbs control-32) |
| 1.2 | five-finger legato, hands together | L-long in both hands | Touch tempo | | control-17 (together) |
| 1.3 | piece: all staccato; all legato | as above | piece | | Gurlitt The Chase; Handel Menuet |
| **Level 2** | | short: 50 %; long: 90 %; 85 % of notes | | | |
| 2.1 | two-note slurs on the five-finger pattern | L-slur | Touch tempo | down-up: the basic gesture of phrasing | control-22 |
| 2.2 | two-note slurs on eight notes | L-slur | Touch tempo | | control-33 |
| 2.3 | three-note slurs and a lift | L-slur | Touch tempo | | NEW U-12 (nice) |
| 2.4 | piece: two-note slurs | L-slur | piece | | Petzold Minuet in G, Handel Gavotte in G |
| **Level 3** | | | | | |
| 3.1 | two slurred, two staccato; each hand | L-slur and L-short | Touch tempo | mixed touch in one hand | control-23 |
| 3.2 | slur three, staccato one; then two and two, hands together | the same | Touch tempo | | control-34 |
| 3.3 | Jazz: the two-note slur moved by an 8th: from the off-beat into the beat, in swing | L-slur starting on the "and" | Touch tempo | the basic jazz phrasing of 8ths (b) | control-33 (offset variant) |
| 3.4 | piece | as written | piece | | the Level 3 Minuets and Polonaises |
| **Level 4** | | | | | |
| 4.1 | staccato scale, 2 octaves; each hand | L-short 50 % | Touch tempo | | control-18 |
| 4.2 | legato in one hand, staccato in the other; then swapped | L-long in one, L-short in the other | Touch tempo x 0.8 | a touch per hand | k-indep-6, moved here from Hands apart L3 |
| 4.3 | piece: a touch per hand | as written | piece | | section 10; Clementi Sonatina in G, Bach Little Prelude BWV 924 |
| **Level 5** | | mid: 55-85 % | | | |
| 5.1 | staccato scale, 2 octaves together, any key | L-short 50 % in both hands | Touch tempo | | control-1 (redefined, see audit) |
| 5.2 | portato | L-mid | Touch tempo | a third length between the two | control-2 |
| 5.3 | piece: articulated 8ths against legato 16ths | as written | piece | | Bach Inventions 1, 4, 8 |
| **Level 6** | | short: 45 %; long: 95 %; 90 % of notes | | | |
| 6.1 | legato, staccato, portato, hands together | each in turn | Touch tempo | | control-9 |
| 6.2 | staccato over 4 octaves | L-short 45 % | 0.9 x level speed: 16ths at 66 (4.4) | what ABRSM may ask instead of legato | scales-10 + staccato axis; no new step |
| 6.3 | slur two, two staccato, in 16ths | L-slur, L-short | Touch tempo | mixed touch at speed | control-23 (16th variant) |
| 6.4 | piece | as written | piece | | Scarlatti Sonata in C minor, Bach Invention 13 |
| **Level 7** | | | | | |
| 7.1 | double 3rds legato, then staccato; G major, each hand | both notes of each 3rd pass; risk = high | 8ths at 92 (3.1) | | advanced-12 (hands-alone variants, one key) |
| 7.2 | finger pedal: the notes of a broken chord stay down under the fingers | each note held to the end of the figure | Touch tempo | | NEW U-13 (nice) |
| 7.3 | piece | as written | piece | | Mozart K. 331 variations, Bach French Suite No. 5 Courante |
| **Level 8** | | | | | |
| 8.1 | double 6ths staccato; C major, each hand | L-short 45 %; risk = high | 8ths at 108 (3.6) | | advanced-13 |
| 8.2 | two touches in one hand: top voice legato, lower voice staccato | L-long on the top notes, L-short below | 8ths at 72 | | NEW U-14 |
| 8.3 | piece: the subject articulated the same way in every voice | L-slur / L-short on the tagged subject notes | piece | | WTC I Fugues in the Level 7-8 library |

### B2. Articulation: what a player must show to move up

| To leave | Show |
|---|---|
| Level 0 | legato and staccato on five notes in each hand |
| Level 1 | both on eight notes; legato in two hands at once |
| Level 2 | two-note slurs on an exercise and in a piece |
| Level 3 | slurred and staccato notes mixed in one hand, and together |
| Level 4 | a staccato scale; a different touch in each hand |
| Level 5 | staccato together in a key the engine names; portato |
| Level 6 | three touches together; staccato over 4 octaves |
| Level 7 | double 3rds in both touches, one key |
| Level 8 | staccato 6ths, one key; two touches inside one hand |

---

## 6. Touch > Pedal (shared)

Zeros: Level 0 is a correct zero. Level 1 gets one optional step that is not required. Levels 3 and 8 are real gaps.

### B1. Pedal

| # | What is played | Gate: P-change | Tempo | Proves; opens | Id |
|---|---|---|---|---|---|
| **Level 0** | nothing: correct zero | | | | |
| **Level 1** | not required | | | | |
| 1.1 | pedal for colour: pedal down, a hand-over-hand arpeggio, pedal up after the last note | down before the first note; up within 300 ms after the last; no change inside | arpeggio tempo | the foot is independent of the hands | NEW U-15 (nice) |
| **Level 2** | | W = 250 ms; 80 % of changes clean | | | |
| 2.1 | direct pedal: down with the chord, up before the next; I-IV-V-I in half notes | down within 250 ms of the chord; up before the next onset | half notes at 60 | | control-10 (direct variants) |
| 2.2 | legato pedal on whole-note chords: up as the new chord sounds, down again at once | P-change | whole notes at 60 | the change that joins chords; opens everything below | control-10 (legato variants) |
| 2.3 | piece: pedal on the cadence chords | P-change | piece | | Tchaikovsky Morning Prayer |
| **Level 3** (empty today) | | | | | |
| 3.1 | legato pedal through broken chords, one harmony a bar | P-change | 8ths at 60 (2.0) | changing while the fingers keep moving | k-pedal-1, moved from L2, target lowered from 2.8 |
| 3.2 | legato pedal under a melody: change on each new bass note | P-change | quarters at 80 | | NEW U-16 |
| 3.3 | piece | P-change at every written change | piece | | Bach chorales (Level 3), Tchaikovsky Old French Song |
| **Level 4** | | W = 200 ms; 85 % | | | |
| 4.1 | change with the harmony when the harmony moves irregularly | P-change | 56 > 84 as today | reading the harmony, not counting bars | k-pedal-2 |
| 4.2 | pedal off for the run, on for the chords | pedal up through the marked bars; P-change in the others | Touch tempo | knowing when NOT to pedal (Jazz: lines stay dry) | NEW U-17 |
| 4.3 | piece | P-change | piece | | Schumann First Loss |
| **Level 5** | | | | | |
| 5.1 | pedal twice a bar: block chords | P-change | 50 > 76 | | k-pedal-4 |
| 5.2 | pedal twice a bar over a moving bass | P-change | 50 > 76 | | k-pedal-5 |
| 5.3 | waltz pedal: catch the bass note and keep it while the hand leaps to the chords | pedal down while the bass key is still held; P-change at the next bass | quarters at 100 | the pedal as a third hand; opens stride and nocturne textures | NEW U-18 |
| 5.4 | piece | P-change | piece | | Chopin Prelude in E minor, Burgmüller Harmony of the Angels, Beethoven Für Elise |
| **Level 6** | | W = 150 ms; 90 % | | | |
| 6.1 | pedal from the chord chart, no pedal marks | P-change at every chord of the chart | 50 > 76 | | k-pedal-6 |
| 6.2 | no marks and no chart | P-change at every change the notes imply | 46 > 72 | the ear decides | k-pedal-7 |
| 6.3 | piece (Jazz: a ballad in voicings) | P-change | piece | | Chopin Prelude in A, Chopin Waltz in B minor, Liszt Consolation No. 1; Jazz carrier: k-reharm-3 |
| **Level 7** | | W = 120 ms; 95 % | | | |
| 7.1 | half-pedal over a held bass (needs a pedal that sends the range) | P-level in the half zone during the change; bass still sounding | 50 > 72 | | k-pedal-3 |
| 7.2 | fast changes: legato pedal on every beat | P-change | quarters at 100-120 | | k-pedal-4 (rate variant) |
| 7.3 | left pedal: on for the pp phrase, off after it | left pedal down through the marked bars only | Touch tempo | | NEW U-19 (nice; needs a second pedal) |
| 7.4 | piece | P-change | piece | | Chopin "Raindrop", Schumann Träumerei, Liszt Consolation No. 4 |
| **Level 8** (empty today) | | | | | |
| 8.1 | long pedal: one harmony held for 2-4 bars with moving notes above; change exactly with the harmony | no change inside the harmony; P-change at its end | quarters at 66 | restraint; Debussy and late Romantic textures | NEW U-20 |
| 8.2 | half change: lift to about half and back, the bass survives (needs a range pedal) | P-level dips into the half zone under 150 ms; bass still sounding | quarters at 66 | | NEW U-21 (nice) |
| 8.3 | piece | P-change, P-level where marked | piece | | Debussy Clair de lune, Beethoven Pathétique (II), Brahms Intermezzo in A |

### B2. Pedal: what a player must show to move up

| To leave | Show |
|---|---|
| Level 2 | four of five legato changes clean on whole-note chords |
| Level 3 | clean changes while the hands keep moving, on an exercise and a piece |
| Level 4 | changes that follow an irregular harmony; a passage kept dry |
| Level 5 | two changes a bar; a caught bass under leaping chords |
| Level 6 | correct changes with no marks |
| Level 7 | a change on every beat at 100; half-pedal if the hardware allows |
| Level 8 | a long pedal that stays clean; a piece that needs it |

---

## 7. B3. Audit of the inventory (Touch)

### 7.1 Wrong level

| Id | Today | Should be | Why |
|---|---|---|---|
| control-4 | L5 | L2 hands alone, L3 together | crescendo up, diminuendo down is the first shape anyone is taught; at L5 it arrives after soft-at-speed |
| control-13 | L6 | L5 | the reverse shape follows the natural one by a level or two, not three |
| control-3 | L2, five dynamic levels | three levels at L2; pp from L5, ff from L7 | five levels on a 2-octave scale is beyond what L2 hands can separate; your own section 5 names three bands |
| k-indep-7 | L1 | L3, merged into control-8 | the same notes in both hands at two loudnesses is much harder than a melody over held notes; L1 keeps control-28 |
| control-6 | L3, all chord sizes | L4 for two-note chords, L5 for three and four notes | voicing inside one hand is a Grade 5+ expectation in repertoire (b) |
| k-pedal-1 | L2 | L3 | legato pedal with moving fingers, after the learner has it on held chords |
| control-21 | L7 at the full 5.3 | L7 at 4.8 | the carrier at full speed PLUS an axis asks more than the level |
| advanced-12 (together variants) | L7 | beyond L8 | ABRSM asks double 3rds hands alone only |

### 7.2 Wrong area, duplicates, unnecessary

| Id | Issue | Proposal |
|---|---|---|
| control-32 | control-31 "in harmonic form" | key axis; absorb |
| control-33 against control-22 | the same slur on eight notes and on five | one step with two carriers; kept as two rows only because both exist |
| k-indep-12 | k-indep-7 in harmonic minor | absorb into control-8 |
| control-42 | control-24 on jazz scales | carrier field; absorb |
| k-pedal-2 "syncopated pedal" against control-10 "legato pedal" | two names for one technique | keep both steps (held chords at L2, irregular harmony at L4) but name the technique once |
| control-1 "Legato vs staccato" at L5 | repeats control-31 (L1) and control-18 (L4) | redefine as the staccato scale hands together in any key, which nothing covers |
| advanced-12, advanced-13 | the hard part is the double notes (Technique), the graded part is the touch | right area by your rule, as combinations of advanced-4; they must come AFTER it in the level (Round 2 put advanced-4 at L7 and L8) |
| k-indep-6, k-indep-11, k-indep-8 (touch part) | filed under Hands apart | Articulation 4.2 (Round 2, B3) |
| section 10: "all staccato, hands together" opening at L6 | staccato together is L0-1 material here | open at L1 |
| section 10: "click only on 2 and 4" at L0 | Round 1, Q2 | L2 (belongs to Time) |

### 7.3 Wrong tempo

- **One tempo across four levels:** control-14 (L3), control-15 (L4), control-4 and control-1, control-2 (L5), control-13, control-9 (L6), control-8 (L3), control-7 (L4) all sit at quarter = 75, 2.5 notes/second. With the Touch tempo they become 2.0, 2.4, 2.9, 3.6.
- **Above what the level can carry:** control-19 (1.8 at L0), control-20 (2.0 at L1), control-3 (2.2 at L2): the plain level speed with an axis on top; use 1.6, 1.6, 1.8. k-pedal-1 (2.8 at L2).
- **"At speed" steps** (control-16, control-21, control-24, control-25): 0.9 x the level's own speed: 3.6, 4.8, 5.3, 5.3.

### 7.4 Hand forms and data missing

- Right hand only: control-3, control-5. No hands-together form: control-19, control-20, control-31, control-18.
- No step says which notes are melody, bass or inner part. Every Balance step from Level 4 and every piece carrier needs that tag.
- No step records what pedal the learner has. k-pedal-3 cannot be passed on a switch pedal.

---

## 8. B4. Gaps: new steps, defined for the generator

Carriers named are existing steps; "tags" are note labels in the generated notation.

| NEW | Definition |
|---|---|
| **U-1** echo | carrier: the five-finger pattern or a 1-octave scale, 2 bars; played twice in one take, first f then p (variant: alternate every bar); each hand, then together; L1 (one-bar variant L3); gate D-contrast 15 (18 at L3); CJ. **Must.** New exercise |
| **U-2** sudden soft | carrier: a 2-octave scale up and down; bars 1-2 crescendo, bar 3 starts p; each hand, then together; L5; gate D-slope 15 on bars 1-2 and D-contrast 20 across the bar line; CJ. Nice. Variation of control-4 |
| **U-3** terraces | carrier: scales-10 (4 octaves); one dynamic per octave: p, mf, f, ff up and the same back (five levels from pp at L8); together; L6, L8; gate D-contrast 10 between neighbouring octaves, D-even 7 inside each; CJ. **Must** (L6 has one step after the moves). Variation of scales-10 |
| **U-4** a lone accent | carrier: a 2-octave scale at p; one tagged note per bar is sf; L6 (inside pp, and fp, at L7); gate D-accent 25 (30), D-even 8 on the untagged notes; each hand; CJ. **Must.** New exercise |
| **U-5** ghost notes | carrier: a bebop or Dorian scale in swing 8ths at mf; tagged off-beat notes are ghosted; right hand; L6, Jazz; gate D-accent -20 on the tags, notes still sounding (velocity above 1). Nice. New exercise |
| **U-6** melody over a broken chord | right hand: a generated 4-bar melody in quarters and halves, steps and 3rds, tagged melody; left hand: 1-5-3-5 in quarters on I, IV, V; C, G, F, then D, A; L2; gate D-balance 10; CJ. **Must.** New exercise (a Level 1-2 piece may stand in) |
| **U-7** bass over after-beats | left hand alone: bass note on 1, chord on 2 and 3 (waltz) or on 2 and 4 (stride), I-IV-V7-I; bass tagged; L5; gate D-balance 8 bass minus chords; then with a right-hand melody: melody 12 above the chords; keys of the level; CJ. **Must.** Variation of k-keyx-4 / accomp-33 |
| **U-8** three layers | melody in the right hand (tagged), bass on the beat, inner chords off the beat in the left; 8 bars on I-vi-ii-V; L6; gate melody minus bass 6 and bass minus inner 6; CJ. **Must.** New exercise |
| **U-9** melody in the middle | bass in the left hand's 5th finger, melody shared by the two thumbs (tagged), chords above in the right hand; 4 bars; L7; gate melody minus upper chords 10; C (optional J). Nice. New exercise |
| **U-10** fugue subject | carrier: an 8-12 bar fugue excerpt from the library with every subject entry tagged; L8, Classical; gate D-balance 8 between the tagged notes and the rest, at every entry. Nice. Variation of a library piece |
| **U-11** legato between the hands | carrier: Hands apart 0.1 (four notes right, four left); gate L-long across the join (the last right-hand note overlaps or meets the first left-hand note); L0; CJ. Nice. Variation of k-indep-14 |
| **U-12** three-note slurs | carrier: eight notes in groups of three with a lift; gate L-slur; each hand; L2; CJ. Nice. Variation of control-33 |
| **U-13** finger pedal | carrier: a broken chord 1-3-5-8 in 8ths; every note stays down until the chord changes; no pedal; each hand; L7; gate: held time of each note reaches the end of the figure; CJ. Nice. New exercise |
| **U-14** two touches in one hand | right hand: upper voice in legato quarters (tagged), lower voice in staccato 8ths; 4 bars in 6ths and 3rds; then left hand; L8; gate L-long on the tagged notes, L-short on the rest; C (optional J). **Must** (L8 has one step). New exercise |
| **U-15** pedal for colour | carrier: arpeggios-20 (hand-over-hand); pedal down before the first note, up within 300 ms after the last; L1, not required; CJ. Nice. Variation |
| **U-16** legato pedal under a melody | left hand: one bass note or 5th per bar; right hand: a legato melody in quarters; pedal changes on each bass; keys of the level; L3; gate P-change; CJ. **Must** (L3 is empty). New exercise |
| **U-17** dry and wet | 2 bars of a scale run tagged "no pedal", 2 bars of chords tagged "pedal", twice; L4; gate: pedal up through the dry bars, P-change in the others; CJ. **Must.** New exercise |
| **U-18** waltz pedal | left hand: bass on 1, chords on 2 and 3, I-IV-V7-I; pedal down while the bass key is still held, change on the next bass; then with a melody; L5; gate P-change plus "bass caught"; CJ. **Must.** Variation of accomp-33 |
| **U-19** left pedal | carrier: a learned soft phrase; left pedal (controller 67) down through the tagged bars only; L7; needs a second pedal; C (optional J). Nice. |
| **U-20** long pedal | left hand holds a bass octave or 5th for 2-4 bars; right hand plays a pentatonic figure over it; the harmony then changes; L8; gate: no pedal change inside a harmony, P-change at its end; CJ. **Must** (L8 is empty). New exercise |
| **U-21** half change | as U-20, but at each tagged point the pedal lifts to the half zone and returns within 150 ms while the bass key is NOT held; L8; needs a range pedal; gate P-level; C (optional J). Nice. |

**Zeros and thin levels judged.** Balance L0: correct. Pedal L0: correct. Pedal L1: one optional step. Pedal L3 and L8: real gaps (U-16, U-20, k-pedal-1 moved, pieces). Every other level of every sub-area had one or two steps and now has three or four rows, one of them a piece.

---

## 9. B5. Where Classical and Jazz should really differ

| Topic | Classical | Jazz |
|---|---|---|
| The gate tests and limits | identical | identical |
| Carriers | scales, arpeggios, library pieces | the same, plus modes, bebop scales, voicings, learned licks; pieces are replaced by a standard's changes with a public-domain or generated line |
| Accents | on the beat, then against it at L4 | off-beat accents with swing from L2-4; ghost notes at L6 (U-5) |
| Slurs | from the beat | from the off-beat into the beat (3.3 in Articulation) |
| Balance from L5 | melody over figuration; melody inside chords; fugue subject | line over comping chords; top note of a voicing; locked hands; line over a walking bass (your control-36, -38, -40, -41) |
| Balance with a band | - | comping softer than the soloist is graded in Comping, not here |
| Pedal | from L2 to half-pedal and long pedals | the same technique, but mostly on ballads; the important Jazz pedal skill is U-17, keeping lines dry |
| Double 3rds and 6ths in two touches (L7-8) | required | optional, as in Round 2 |
| Terraced and long-line dynamics on 4 octaves | required | optional above L6; a Jazz learner shows the same control on a line over changes |

---

## 10. Parameter table for the engines: Touch

| Parameter | L0 | L1 | L2 | L3 | L4 | L5 | L6 | L7 | L8 |
|---|---|---|---|---|---|---|---|---|---|
| Touch tempo, notes/s (0.9 x the speed one level down) | 1.6 | 1.6 | 1.8 | 2.0 | 2.4 | 2.9 | 3.6 | 4.2 | 4.8 |
| "At speed" rows (0.9 x the level speed) | - | - | - | - | - | 3.6 | 4.4 | 4.8 | 5.3 |
| Dynamic levels in use | 2 | 3 | 3 | 3 | 3 | 4 (+ pp) | 4 | 5 (+ ff) | 5 |
| D-level, % of notes in the band | 80 | 80 | 85 | 85 | 85 | 85 | 90 | 90 | 90 |
| D-even, spread inside one level | 14 | 12 | 10 | 10 | 8 | 8 | 7 | 6 | 6 |
| D-contrast | 15 | 15 | 15 | 18 | 18 | 20 | 20 | 30 | 35 |
| D-slope: rise / r | - | 12 / 0.6 | 15 / 0.7 | 18 / 0.75 | 20 / 0.8 | 20 / 0.8 | 25 / 0.85 | 30 / 0.9 | 35 / 0.9 |
| D-accent | 10 | 10 | 12 | 12 | 12 | 15 | 25 (sf) | 30 | 30 |
| D-balance between hands | - | 8 | 10 | 10 | 12 | 12 | 15 | 15 | 15 |
| D-balance inside one hand | - | - | - | - | 8 | 8 | 10 | 12 | 12 |
| L-short, at most % of the gap | 60 | 60 | 50 | 50 | 50 | 50 | 45 | 45 | 45 |
| L-long, at least % | 85 | 85 | 90 | 90 | 90 | 90 | 95 | 95 | 95 |
| Share of notes that must meet L | 80 | 80 | 85 | 85 | 85 | 85 | 90 | 90 | 90 |
| Pedal window W, ms | - | 300 | 250 | 250 | 200 | 200 | 150 | 120 | 120 |
| Share of pedal changes clean, % | - | - | 80 | 85 | 85 | 90 | 90 | 95 | 95 |
| Hands together in Balance steps, ms | - | 60 | 50 | 50 | 50 | 50 | 50 | 50 | 50 |
| Axes in one take, maximum / required | 1 / 0 | 1 / 0 | 1 / 0 | 2 / 0 | 3 / 1 | 3 / 1 | 3 / 1 | 3 / 1 | 4 / 2 |
| Level the carrier must be passed at | 0 | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
| Keys for a pass | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 |
| Required sub-areas | Dynamics, Articulation | + Balance | + Pedal | all | all | all | all | all | all |

All gate limits are (c) and are the first thing your data should correct: collect the distribution of each test on takes that teachers or strong players would call right.

Engine roles for the area: type `touch`; `tempo_role = climb` as a combination (opens at the Touch tempo when the carrier is passed); `untimed_first = false`; forbidden pairs from Round 1 (level + change of level; staccato + pedal; accents + balance unless the thresholds are 10 apart). Exception X2 of Round 1 is widened from "microphone" to **input capability**: microphone (no Touch passes at all), switch pedal (P-level steps skipped and not required), keys without velocity (Dynamics and Balance skipped), one pedal only (U-19 skipped).

---

## 11. Checks

**The measurement rule run on three players** (the Dynamics case was in Round 1, 5.2):

| Sub-area | Beginner | Middle | Strong |
|---|---|---|---|
| Balance | control-28 (L1): right 78, left 66, difference 12, 8 needed: **clean** | control-7 (L4): melody 80, Alberti 71, difference 9, 12 needed, two thirds = 8: **almost**, "Balance: melody 9 louder, 12 needed" | control-39 (L7): top 84, inner notes 70, rise 22 over the phrase: **clean** |
| Articulation | control-31 (L1) staccato: 13 of 15 notes under 60 % of the gap, 80 % needed: **clean** | k-indep-6 (L4): right hand legato on 92 % of notes; left hand short on 70 %, 85 needed: **almost**, "Length: left hand short on 70 % of notes, 85 needed" | advanced-12 (L7) staccato 3rds: both notes short on 95 %: **clean** |
| Pedal | control-10 (L2): 3 of 4 changes clean, one 400 ms late: 75 %, 80 needed: **almost**, "Pedal: change 3 came 400 ms after the chord, 250 allowed" | k-pedal-2 (L4): 8 of 8: **clean** | k-pedal-3 (L7) on a switch pedal: not offered; "This pedal sends only on and off: half-pedal steps are skipped and not required" |

**Tempo rule on a Touch step.** A middle player has passed scales-3 at 2.7 (Level 3). Dynamics 4.1 opens at 0.9 x 2.7 = 2.4 (quarter = 72) with no untimed take. The gate fails (r = 0.6): the notes were 100 % right, so by the standing rule the tempo HOLDS; the feedback line names the slope. After three such misses the easier take removes the axis for one or two takes and brings it back. Musically right: slowing down does not teach a crescendo.

**Other checks.**

- Every id cited exists in the inventory (script). New steps are U-1 to U-21.
- Equal depth: Dynamics and Articulation have 3-4 rows at every level 0-8; Balance at 1-8 and Pedal at 2-8, with the zeros below them judged.
- No engine logic added. Data added: `carrier`, `gate`, note tags, input capability.
- No copyrighted melody: every piece named is in your public-domain library; Jazz rows use scales, voicings or generated lines.
- Agrees with Round 1 (A4 opening levels, A8 piece table) and Round 2 (advanced-4 before advanced-12; k-indep-6 moved here). One refinement to Round 1's A4: "all staccato together" opens at Level 1, not at Level 4.

**Collected for Part C.** (1) Touch has no material of its own: every step is a carrier plus an axis. It may be better shown to the learner as a layer over Technique and Repertoire than as an area with its own list. (2) Balance for Jazz from Level 5 overlaps Solo piano and Chord melody. (3) Pedal depends on hardware in a way no other sub-area does.

**Needs your data.** The distribution of every gate test on good takes (to set the limits); how much velocity bands move between keyboards after calibration; whether piece-carried takes are passed at the same rate as exercise-carried ones.

**Not checked this round.** Trinity's per-grade list of scale dynamics and touches beyond Grades 1-4; Banowetz and other pedalling texts (the pedal order is from teaching practice, b and c); any study giving velocity differences between melody and accompaniment in numbers.

[Back to contents](#contents)


---

<a id="round-04"></a>

# Round 4 of 12: Time (Pulse, Subdivision, Odd meters)

Same frame, engines and marks: **(a)** source checked now, **(b)** known, not checked now, **(c)** my judgement. Type `time` from Round 1: a timing test is the gate; the notes need 95 %; continuity as always.

---

## 0. In brief (for the phone)

1. **The Pulse ladder you built is right and is the best-ordered thing in the inventory**: every beat, 2 and 4, 1 only, a silent bar, every 2 bars, every 4 bars, one rung per level from 2 to 8. It needs two things: the slow direction as real steps (your standing decision has none), and a drift limit that grows with the length of the silence.
2. **That drift limit corrects Round 1.** A fixed 5.5 % after silent bars is wrong. Timing error adds up like a random walk, so the allowance is 4 % of a beat x the square root of the silent beats: 8 % after one bar, 11 % after two, 16 % after four. The basis is the measured variability of tapping, about 4 % of the interval in untrained adults (a).
3. **Swing has no home.** The only swing step (k-vocab-1) sits in Pulse at Level 2, with a thin click, at 4.7 notes/second. Swing is a subdivision, Jazz needs it at Level 1 with a full click, and it cannot be graded as 2:1: measured swing ratios run from about 3.5:1 at slow tempos to 1:1 at fast ones (a). The Jazz table of Subdivision below is new for that reason.
4. **Subdivision Levels 0-1 are not correct zeros.** "Triplets at Level 0" was the known fault; the cause is k-rhythm-1, which opens 8ths, triplets and 16ths together at Level 2. Split: 8ths at Level 1, triplets and 16ths at Level 3.
5. **Odd meters from Level 6 is a correct zero below** (boards bring 5 and 7 in at about Grades 6-7, b). Inside it, the order is reversed: 9/8 as 2+2+2+3 sits at Level 6 and plain 7/8 at Level 7.
6. **Polyrhythm is filed three times** (k-rhythm-2 here, advanced-2 and k-indep-5 in Hands apart). Rule: the one-note version lives here one level before the figure version there: 3:2 at Level 4 and 5, 4:3 at Level 5 and 6.
7. **Seven timing tests** are defined in section 2 (sync, drift, entry, ratio, ramp, place, tempo memory), each with a limit per level.
8. **16 NEW steps** in section 7: 10 must-have, 6 nice-to-have. Most of the must-haves are the Jazz feel ladder and the slow steps.

Not verified this round: ABRSM's sight-reading parameters, which I use from memory for the order of rhythmic figures (they are checked in Round 9).

---

## 1. The yardstick

**Boards.** Time is examined directly only in aural tests: clap the pulse with a stronger clap on the strong beat, and say whether the music is in 2 or 3 time at Grades 1-2, with 4 time added at Grade 3 (a, [ABRSM aural tests, summary](https://www.scribd.com/document/398812095/auralComplete11-pdf)); Trinity has the candidate clap the pulse, stressing the strong beat, from Initial, and name the time signature from Grade 4-5 (a, [Trinity aural parameters](https://www.trinitycollege.com/resource?id=8922)). One board that tests rhythm reading by grade adds 16ths and dotted 8ths at Grade 4, triplets and ties at Grade 5, syncopation at Grade 6 (a, [NZMEB musicianship](https://www.nzmeb.org/syllabuses/viola/musicianship)). ABRSM's sight-reading parameters bring in dotted rhythms and ties at about Grade 2, 16ths and 3/8 at 3, 6/8 and the upbeat at 4, syncopation at 5, 9/8 and 5-time at 6, 7-time at 7, 12/8 at 8 (b). Your k-rhythm-8 to -15 follow that order exactly.

**Research.**

- With a metronome, untrained adults vary by about 4 % of the interval between taps (20 ms at two beats a second); musicians vary less; people with poor beat-keeping cannot sustain tapping when the interval is longer than a second (a, [Tranchant et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC7239916); [Baer et al. 2013](https://pmc.ncbi.nlm.nih.gov/articles/PMC3653057)). Uses: your 12 % limit at Levels 0-1 is generous for tapping and about right for playing while reading; slow really is hard; and drift without a click can be budgeted (section 2).
- Jazz drummers' swing ratio falls steadily as the tempo rises, from about 3.5:1 at slow tempos to 1:1 at fast ones; 2:1 is true only around one tempo (a, [Friberg and Sundström 2002](https://cir.nii.ac.jp/crid/1362262943521999744)). In 456 recorded solos, soloists often place the downbeat slightly late while the off-beats stay with the rhythm section (a, [Communications Physics 2022](https://www.nature.com/articles/s42005-022-00995-z)). Uses: the swing gate is a window that moves with tempo; "behind the beat" is a measurable placement of downbeats.

---

## 2. How Time is measured: the gate tests

| Test | Definition | Used for |
|---|---|---|
| T-sync | spread of onsets around the grid while a click sounds, as a share of the beat, with the millisecond floor of Round 1 | every step with a click |
| T-drift | at each click that returns after silence: distance of the nearest played beat from it, as a share of the beat. Limit = d x square root of the silent beats | thin click, silent bars |
| T-entry | the first onset after a rest or a count-in, against the grid; limit 1.5 x T-sync | rests, starts |
| T-ratio | where each note falls inside its beat, against the ideal division (1/2, 1/3, 1/4, dotted); for swing: long / short inside a window set by the tempo | subdivision, swing, polyrhythm |
| T-ramp | tempo curve over the marked bars: falls (rit.) or rises (accel.) without reversing, by 15-40 %; after "a tempo" back within 4 % inside two beats | rit., accel., a tempo |
| T-place | mean signed offset of downbeats from the grid: behind = +3 to +10 % of the beat, ahead = -3 to -10 %, centre = within 2 %; spread inside the T-sync limit | placement |
| T-memory | tempo of the first two bars played after silence or after free time, against the set tempo | starting with no count-in; return after rubato |

Swing window for T-ratio (long / short), by quarter-note tempo (c, shaped by the drummer data; soloists play flatter than drummers, b): up to 100: 1.6-3.0; 100-160: 1.4-2.5; 160-220: 1.2-2.0; above 220: 1.0-1.6. Straight 8ths: 0.9-1.15.

**Tempo engine in Time.** `tempo_role = climb` to a moderate target (the comfortable middle of your density curve), and then the difficulty does NOT go on by speed: it goes on by a thinner click (axis T1), by the slow challenge (axis T2), or by the next step. A slow take never lowers a speed record (yours). Density caps as everywhere.

---

## 3. Time > Pulse (shared)

### B1. Pulse

| # | What is played | Click | Gate and limit | Tempo, quarter (notes/s) | Proves; opens | Id |
|---|---|---|---|---|---|---|
| **Level 0** | | every beat | T-sync 12 % | | | |
| 0.1 | tap the beat (any key) along a piece in 4/4 and 2/4 | the piece | T-sync | 80 > 112 | finds the beat in music | k-rhythm-16 (meter changed from 3/4) |
| 0.2 | quarters on five fingers, each hand | every beat | T-sync | 60 > 108 (1.8) | plays ON the click, not after it | k-rhythm-17 |
| 0.3 | piece: 8 learned bars with the click | every beat | T-sync, T-entry | piece | | Türk The Quarter Rest, Beyer Nos. 38-40 |
| **Level 1** | | every beat | T-sync 12 % | | | |
| 1.1 | tap the beat in 3/4 and 4/4 with a stronger tap on 1 | the piece | T-sync; accent 10 on beat 1 | 80 > 112 | hears the bar, not only the beat (the boards' first aural test) | k-rhythm-18 |
| 1.2 | quarters and halves, one octave, hands together | every beat | T-sync | 60 > 120 (2.0) | | k-rhythm-19 |
| 1.3 | whole notes, dotted halves and whole-bar rests, counted | every beat | T-entry; notes held full length | 80 | long sounds and silences are counted, not guessed | NEW M-1 |
| **Level 2** | | 2 and 4 opens | T-sync 9 % | | | |
| 2.1 | rests counted: back in on the beat | every beat | T-entry | 60 > 132 (2.2) | | k-rhythm-20 |
| 2.2 | quarters and 8ths on a scale, the click on 2 and 4 (Jazz: swing) | 2 and 4 | T-sync on all beats | 72 > 96, about 2.2 | the learner supplies beats 1 and 3 | k-vocab-1, redefined: mixed values, target lowered from 140 |
| 2.3 | piece: 8 bars with the click on 2 and 4 | 2 and 4 | T-sync | piece | | section 10 variation, moved from L0; Schumann Soldiers' March |
| **Level 3** | | 1 and 3, or 2 and 4 | T-sync 9 % | | | |
| 3.1 | half-note chords | 1 and 3, or 2 and 4 | T-sync | 60 > 96 | | k-rhythm-21 |
| 3.2 | slow and steady: a known scale in quarters, then 8ths | every beat | T-sync 9 %; T-place within 4 % (no rushing) | 60 | the first slow challenge | NEW M-2 |
| 3.3 | piece: slow and steady | every beat | the same | 60 | | section 10; Bach Little Preludes BWV 924, 999 |
| **Level 4** | | the same, on faster notes | T-sync 7 % | | | |
| 4.1 | steady 8ths | 1 and 3, or 2 and 4 | T-sync | 60 > 100 (3.3) | | k-rhythm-26 |
| 4.2 | chord changes on every beat | 1 and 3, or 2 and 4 | T-sync | 60 > 100 | changing harmony does not move the beat | k-rhythm-27 |
| 4.3 | slow and steady on chords, then on a piece | every beat | T-sync 7 %, T-place 4 % | 50 | | M-2 (variant) |
| **Level 5** | | 1 only | T-sync 7 %; T-drift 5 % x root of silent beats (8.7 % after 3) | | | |
| 5.1 | 8ths and chords with the click on 1 only | 1 only | T-drift at each click | 60 > 110 (3.7) | three beats carried alone | k-rhythm-22 (click variant) |
| 5.2 | a rit. over the last two bars | every beat until the rit. | T-ramp | 60 > 110 | a controlled slowing | k-rhythm-22 (rit. variant) |
| 5.3 | tempo memory: two bars of click, two bars of silence, then start | none while playing | T-memory within 4 % | 80-120 | the tempo is held inside | NEW M-3 (nice) |
| 5.4 | piece with the click on 1 only | 1 only | T-drift | piece | | Mozart K. 545 (II), Kuhlau Sonatina Rondo |
| **Level 6** | | a bar on, a bar off | T-sync 5.5 %; T-drift 4 % x root (8 % after a bar) | | | |
| 6.1 | 8ths: a bar with the click, a bar without | alternate bars | T-drift | 72 > 120 (4.0) | | k-rhythm-23 |
| 6.2 | rit., then a tempo | every beat | T-ramp | 60 > 100 | the tempo comes BACK | k-rhythm-24 (rit. and a tempo variants), opened a level early |
| 6.3 | slow and steady | every beat | T-sync, T-place | 40, click on the 8th | | M-2 (variant) |
| 6.4 | Jazz: a line on the beat, then 30 ms behind it | band or every beat | T-place: centre, then behind | 100-132 | placement as a choice | NEW variant of M-2: "placement"; improvisation rules tf-centre, tf-behind use the same test |
| **Level 7** | | every 2 bars | T-drift 11 % after two bars | | | |
| 7.1 | the click every 2 bars; rit., a tempo, accel. | every 2 bars | T-drift; T-ramp | 60-72 > 130 (4.3) | | k-rhythm-24 |
| 7.2 | 16ths kept even through a rit. and an a tempo | every beat | T-ratio on the 16ths while the tempo bends | 50 > 80 (5.3) | the subdivision survives a tempo change | k-rhythm-14, moved here from Subdivision |
| 7.3 | Jazz: the click on the "and" of each beat | off-beats | T-sync | 90 > 132 | | k-vocab-10 (the "and" variants), moved from L8 |
| 7.4 | slow ballad with subdivisions | every beat | T-sync, T-place | 36-40, click on the 8th | | M-2 (variant) |
| **Level 8** | | every 4 bars | T-drift 16 % after four bars | | | |
| 8.1 | the click every 4 bars | every 4 bars | T-drift | 72 > 140 (4.7) | | k-rhythm-25 |
| 8.2 | the click on beat 4 only; on the "and" of 4 | one click a bar, off the downbeat | T-drift | 90 > 160 | | k-vocab-10 (gap variants) |
| 8.3 | 8 bars strict, 4 bars free with no click, back in at the first tempo | off in the free bars | T-memory within 3 % | 60-100 | | M-3 (rubato variant) |
| 8.4 | piece: slow, with silent bars | a bar on, a bar off | T-drift | 40 | | Bach Sarabandes (French Suite No. 5, Partita No. 1) |

### B2. Pulse: what a player must show to move up

| To leave | Show |
|---|---|
| Level 0 | quarters on the click within 12 %; the beat tapped along a piece |
| Level 1 | the strong beat marked in 3 and 4 time; long notes and rests held for their count |
| Level 2 | a clean entry after rests; a take with the click on 2 and 4 |
| Level 3 | chords with half the clicks; a slow take at 60 without rushing |
| Level 4 | 8ths and changing chords with half the clicks; a slow take at 50 |
| Level 5 | three beats carried alone; a rit.; a piece with one click a bar |
| Level 6 | a silent bar inside 8 %; rit. and a tempo; a slow take at 40 |
| Level 7 | two silent bars inside 11 %; even 16ths through a tempo change |
| Level 8 | four silent bars inside 16 %; the tempo found again after free time |

---

## 4. Time > Subdivision (a separate level in each track)

### B1. Subdivision, Classical (Jazz learners do Levels 0-2 of this table too)

| # | What is played | Gate | Tempo, quarter | Proves; opens | Id |
|---|---|---|---|---|---|
| **Level 0** (empty today) | | T-ratio 12 % | | | |
| 0.1 | quarter and half notes on five fingers: "hold for two" | T-ratio; held length | 60 > 100 | one beat and two beats | NEW M-4 |
| 0.2 | piece: the rhythm of 8 learned bars exactly | T-sync on every onset | piece | | Gurlitt First Lessons 1-6 |
| **Level 1** (empty today) | | 12 % | | | |
| 1.1 | 8ths over the beat, two to a click, hands in time | T-ratio | 50 > 60 (2.0) | the beat divided in two | k-rhythm-1 (8ths variant), moved from L2 |
| 1.2 | cells in 3/4: dotted half; quarter + two 8ths | T-ratio | 60 > 96 | | M-4 (3/4 variant) |
| 1.3 | piece with running 8ths | T-sync | piece | | Czerny Eight-Measure Exercises 1-10 |
| **Level 2** | | 9 % | | | |
| 2.1 | dotted quarter + 8th; a tie over the bar line | T-ratio | 60 > 90 | a note longer than the beat | k-rhythm-8 |
| 2.2 | the "and" after a rest: 8th rest + 8th | T-entry on the off-beat | 60 > 90 | entering off the beat | NEW M-5 (nice) |
| 2.3 | piece | T-ratio | piece | | Schumann Soldiers' March |
| **Level 3** | | 9 % | | | |
| 3.1 | 16th cells; 3/8 | T-ratio | 16ths at 63; 3/8 at 8th = 160 | the beat divided in four | k-rhythm-9, target lowered from 90 and 180 |
| 3.2 | triplets over the beat | T-ratio | triplets at 54 (2.7) | the beat divided in three | k-rhythm-1 (triplet variant), moved from L2 |
| 3.3 | 16ths over the beat, four to a click, hands in time | T-ratio | 40, click on the 8th (2.7) | | k-rhythm-1 (16th variant), moved from L2, target lowered |
| **Level 4** | | 7 % | | | |
| 4.1 | 6/8 with an upbeat | T-ratio | 8th = 120 > 200 (3.3) | compound time | k-rhythm-10 |
| 4.2 | triplets and 8ths in turn, one hand | T-ratio on both | 50 > 66 (3.3) | switching the division without moving the beat | k-rhythm-12, moved from L6, target lowered |
| 4.3 | 3 against 2 on one note in each hand | T-ratio in each hand | 40 > 66 | the first polyrhythm, before any figure (Hands apart L5) | k-rhythm-2 (3:2 variant) |
| **Level 5** | | 7 % | | | |
| 5.1 | syncopation; dotted 8th + 16th | T-ratio | 56-60 > 90 | | k-rhythm-11 |
| 5.2 | displacement: a figure moves by an 8th, then by a quarter | T-ratio; T-sync on the unmoved hand | 70 > 116 | | k-rhythm-5, moved from L4 |
| 5.3 | 4 against 3 on one note in each hand | T-ratio | 40 > 60 | before Hands apart L6 | k-rhythm-2 (4:3 variant), moved from L4 |
| 5.4 | piece: ragtime syncopation | T-ratio | piece | | Joplin School of Ragtime Exercises 1-6, Solace |
| **Level 6** | | 5.5 % | | | |
| 6.1 | hemiola: the waltz in twos; 3+3+2 over 4/4 | T-ratio; accents on the groups | 66-80 > 120 | | k-rhythm-3 |
| 6.2 | 9/8 as 3+3+3 | T-ratio | 8th = 120 > 228 | | k-rhythm-13 |
| 6.3 | the ladder: 8ths, triplets, 16ths, sextuplets, a bar of each, one hand | T-ratio on each | 60 (2.0 to 6.0 peak) | four divisions of one beat | NEW M-6 |
| **Level 7** | | 5.5 % | | | |
| 7.1 | duplets in 6/8; triplets in 2/4 | T-ratio | 66 > 120 | the borrowed division | k-rhythm-15 (duplet and triplet variants), opened a level early |
| 7.2 | the ladder with quintuplets added | T-ratio | 60 | | M-6 (five variant) |
| 7.3 | piece: 3 against 2 in a real texture | T-ratio | piece | | Debussy Arabesque No. 1 |
| **Level 8** | | 5.5 % | | | |
| 8.1 | 12/8 and 2/2 | T-ratio | as today | | k-rhythm-15 |
| 8.2 | 5 against 4 on one note each (the rest of this step is beyond) | T-ratio | 40 > 60 | | k-rhythm-6 (5:4 variant), opened from "Level 9" |
| 8.3 | piece: 4 against 3 | T-ratio | piece | | Chopin Fantaisie-Impromptu |
| beyond | 5:3, 7:4; metric modulation | | | | k-rhythm-6, k-rhythm-7 |

### B1. Subdivision, Jazz (its own level; these rows replace the Classical rows from Level 1 where marked)

| # | What is played | Gate | Tempo, quarter | Proves; opens | Id |
|---|---|---|---|---|---|
| **Level 0** | the Classical Level 0 rows | | | | |
| **Level 1** | | | | | |
| J1.1 | straight 8ths, two to a click | T-ratio straight | 50 > 60 | | k-rhythm-1 (8ths variant) |
| J1.2 | swing 8ths on five notes with EVERY click: long-short | T-ratio inside the swing window | 72 > 96, quarters and 8ths mixed (about 2.0) | the swing feel, before anything is taken away; opens form 1c | NEW M-7 |
| **Level 2** | | | | | |
| J2.1 | swing 8ths on a scale, the click on 2 and 4 | T-ratio swing; T-sync | 72 > 96 | | k-vocab-1 (it gives evidence to Pulse 2.2 as well) |
| J2.2 | two bars straight, two bars swing, and back | T-ratio switches at the bar line | 80 > 100 | feel as a choice | NEW M-8 |
| J2.3 | the Charleston rhythm on one chord | T-ratio on the "and" of 2 | 80 > 120 | the first comping rhythm | carrier: k-souljazz-1 (Solo piano) |
| **Level 3** | | | | | |
| J3.1 | anticipation: the note of beat 1 played on the "and" of 4, tied over | T-ratio on the early note; T-sync after it | 90 > 120 | the beat is felt, not played | NEW M-9 |
| J3.2 | the clave on one note, 3-2 and 2-3, straight 8ths | T-ratio on the five strokes | 80 > 100 | opens montuno and bossa comping | NEW M-10 |
| J3.3 | triplets over the beat; swing 8ths against 8th-note triplets | T-ratio | 54 > 80 | | k-rhythm-1 (triplet variant) |
| **Level 4** | | | | | |
| J4.1 | the same swing line at 100, 140 and 180: the ratio flattens | T-ratio inside each tempo's window | 100, 140, 180 | swing is not one ratio | M-7 (tempo variants) |
| J4.2 | three feels in turn: swing, straight rock, Latin | T-ratio per feel | 100 > 132 | opens form 4d | M-8 (three-feel variant) |
| J4.3 | quarter-note triplets over two beats | T-ratio | 80 > 120 | | NEW M-11 (nice) |
| J4.4 | 3 against 2 on one note each | T-ratio | 40 > 66 | | k-rhythm-2 (3:2 variant) |
| **Level 5** | | | | | |
| J5.1 | displacement | T-ratio | 70 > 116 | | k-rhythm-5 |
| J5.2 | syncopation in swing | T-ratio | 90 > 120 | | k-rhythm-11 + swing axis |
| J5.3 | straight 16ths with accents off the beat (samba, funk) | T-ratio; accents 12 | 60 > 80 (4.0 at 60) | opens samba comping | NEW M-12 (nice) |
| **Level 6** | | | | | |
| J6.1 | double time: 16ths for two bars inside a medium swing or a ballad, and back | T-ratio; T-sync on the return | 60-100 | | NEW M-13 |
| J6.2 | hemiola; 3+3+2 | T-ratio | 66-80 > 120 | | k-rhythm-3 |
| J6.3 | 12/8 against 4/4: the shuffle and the gospel 12/8 | T-ratio triplet grid | 50 > 72 | | k-rhythm-15 (12/8 variant), opened early for Jazz |
| **Level 7** | | | | | |
| J7.1 | fast swing: even 8ths with the accent on the off-beat | T-ratio 1.0-1.6; accent 10 on the "and" | 200 as the pass tempo with 8ths in half the bars | | M-7 (fast variant) |
| J7.2 | groups of three 8ths across the bar line of 4/4 | T-ratio; accents on the groups | 100 > 140 | | k-rhythm-3 (3-over-4 variant) |
| J7.3 | 4 against 3 on one note each | T-ratio | 40 > 60 | | k-rhythm-2 (4:3 variant) |
| **Level 8** | | | | | |
| J8.1 | metric modulation: the triplet becomes the new 8th | T-memory on the new tempo within 4 % | 66-80 > 100 | | k-rhythm-7, opened from "Level 9" |
| J8.2 | 5 against 4 | T-ratio | 40 > 60 | | k-rhythm-6 (5:4 variant) |
| J8.3 | the ladder 2-3-4-5-6 in swing time | T-ratio | 60 | | M-6 |

### B2. Subdivision: what a player must show to move up

| To leave | Classical | Jazz |
|---|---|---|
| Level 0 | one-beat and two-beat notes exact | the same |
| Level 1 | two 8ths to a click, hands together | the same, and swing 8ths with a full click inside the window |
| Level 2 | a dotted quarter and a tie | swing with the click on 2 and 4; a switch between straight and swing |
| Level 3 | triplets and 16ths over the beat | an anticipation; the clave |
| Level 4 | 6/8; triplets and 8ths in turn; 3:2 on one note | swing at three tempos; three feels |
| Level 5 | syncopation; 4:3 on one note | displacement; syncopation in swing |
| Level 6 | hemiola; 9/8; four divisions in a row | double time and back |
| Level 7 | borrowed divisions | fast swing with off-beat accents; groups of three over four |
| Level 8 | 12/8 and 2/2; 5:4 | a metric modulation |

---

## 5. Time > Odd meters (shared)

Levels 0-5 are a correct zero (b: boards meet 5 and 7 at about Grades 6-7). One optional step at Level 5 prepares the ground. The steps use two-note shells; a Classical learner has those from Building chords Level 1 (k-sharm-71), so nothing here is Jazz-only.

| # | What is played | Gate | Tempo | Proves; opens | Id |
|---|---|---|---|---|---|
| **Levels 0-4** | nothing: correct zero | | | | |
| **Level 5** | not required | | | | |
| 5.1 | tap 5/4 as 3+2 and as 2+3 with a stronger tap on each group | T-sync; accents on the groups | quarter = 100-140 | | NEW M-16 (nice) |
| **Level 6** | | T-sync 5.5 %; accent 10 on each group | | | |
| 6.1 | 5/4 (3+2) and 7/8: a figure with the groups marked | T-sync, accents | 90-150 > 160; 8th = 267 | | k-rhythm-4 |
| 6.2 | 7/8 (2+2+3): shells on every group | T-ratio on the group starts | 8th = 120 > 220 | | k-odd-1, moved from L7 |
| 6.3 | 7/8: the first and the last group only | the same | 8th = 130 > 230 | the long group is felt, not counted | k-odd-2, moved from L7 |
| **Level 7** | | | | | |
| 7.1 | 9/8 as 2+2+2+3: shells on every group | T-ratio | 8th = 130 > 240 | | k-odd-3, moved from L6 |
| 7.2 | 9/8: the first and the last group | the same | 8th = 140 > 250 | | k-odd-4, moved from L6 |
| 7.3 | the chord changes on a group boundary, 7/8 and 9/8 | the same | 8th = 140 > 240 | | k-odd-5 |
| 7.4 | the next chord an 8th early | T-ratio on the early chord | 8th = 150 > 250 | anticipation in an odd meter | k-odd-6 |
| **Level 8** | | | | | |
| 8.1 | the 9/8 cycle: 2+2+2+3 three times, then 3+3+3 | T-ratio | 8th = 150 > 260 | | k-odd-7 |
| 8.2 | 7/8 regrouped: 2+2+3, then 3+2+2, then 2+3+2, two bars each | T-ratio; accents on the groups | 8th = 150 > 240 | the same bar, three shapes | NEW M-14 |
| 8.3 | bars of 4/4 and 7/8 in turn | T-sync across the change | quarter = 100-132 | | NEW M-15 (nice) |

**B2.** To leave Level 6: 5/4 and 7/8 with the groups marked, shells landing on each group. Level 7: 9/8 in uneven groups; a chord change placed on a boundary. Level 8: the 9/8 cycle; 7/8 in three groupings.

---

## 6. B3. Audit of the inventory (Time)

| Id | Today | Should be | Why |
|---|---|---|---|
| k-rhythm-16 | L0, "a piece in 3/4" | L0 in 4/4 and 2/4; 3/4 at L1 with the strong beat | boards start with 2 and 3 time and the strong beat; 3/4 alone first is arbitrary |
| k-vocab-1 | Pulse L2, right hand, 140 (4.7 notes/s) | Pulse 2.2 and Jazz Subdivision J2.1 at 72 > 96 with mixed values; needs a left-hand form | twice the Level 2 speed; swing AND a thin click are two new things unless swing was met first (M-7) |
| k-vocab-10 | L8, six variants: click on 2 and 4, "the gap", the "and" | 2 and 4 is Level 2 (drop that variant); the "and" at L7; the gap variants at L8 | three different rungs in one step |
| k-rhythm-22 | L5: click on 1 only AND a rit. | two variants, graded separately | two new things at once |
| k-rhythm-14 | Subdivision L7 | Pulse L7 | it tests tempo change, with the 16ths as carrier |
| k-rhythm-1 | L2: 8ths, triplets and 16ths, up to 6.0 notes/s | 8ths L1; triplets and 16ths L3 at 2.7 | the source of "triplets too early"; three divisions in one step |
| k-rhythm-9 | L3 at 6.0 notes/s | L3 with 16ths at 63 | more than twice the level speed |
| k-rhythm-12 | L6 | L4 | switching between 2 and 3 is the first use of triplets, not an advanced one |
| k-rhythm-2 | L4: 3:2 and 4:3 | 3:2 at L4, 4:3 at L5, on one note each | and it is duplicated: see below |
| k-rhythm-5 | L4 | L5 | after syncopation's simpler forms |
| k-rhythm-15 | L8, four meters | duplets and triplets L7; 12/8 and 2/2 L8 | L7 has nothing else in Classical |
| k-rhythm-6, k-rhythm-7 | "Level 9" | 5:4 and metric modulation open at L8; 5:3 and 7:4 stay beyond | L8 is thin; your rule that material beyond L8 is listed under 8 |
| k-odd-1, k-odd-2 against k-odd-3, k-odd-4 | 7/8 at L7, 9/8 (2+2+2+3) at L6 | swapped | a 7 in three groups is simpler than a 9 in four; k-rhythm-4 already has 7/8 at L6 |

**Duplicates.** k-rhythm-2 (Time), advanced-2 and k-indep-5 (Hands apart) are one topic three times. Keep k-rhythm-2 here as the one-note version, k-indep-5 there as the figure version, drop advanced-2 (Round 2). k-rhythm-16 and k-rhythm-18 are one step at two levels (the meter is the variant).

**Wrong area.** None, with k-rhythm-14 moved. One boundary to note: swing ratio is graded here, swing ACCENTS in Touch (Dynamics 4.3), placement here.

**Missing forms.** All Time steps are "together" only except k-vocab-1 and k-vocab-10. That is right for Pulse; in Subdivision the division should be shown in each hand alone first (k-rhythm-1, k-rhythm-9, k-rhythm-12).

**Standing decision without a step.** The slow challenge (60, 50, 40, 36-40) exists only as a piece variation. M-2 makes it a step at Levels 3-8.

---

## 7. B4. Gaps: new steps, defined for the generator

| NEW | Definition |
|---|---|
| **M-1** long notes and rests | 8 bars in 4/4 on five notes: whole notes, dotted halves, half rests and whole-bar rests; hands together in unison; C, G, F; quarter = 80, click every beat; L1; gate T-entry after each rest, each note held at least 90 % of its length; CJ. **Must.** New exercise |
| **M-2** slow and steady | carrier: any passed scale, cadence or 8 learned bars; tempo fixed at the level's slow floor (60 at L3, 50 at L4-5, 40 at L6, 36-40 at L7-8), click on the note value that keeps it between 0.4 and 1.0 s; gate T-sync at the level's limit and T-place within 4 % (rushing is the fault this catches); "placement" variant from L6: the same line at centre, then behind; CJ. **Must** (your slow challenge has no step). Variation of a carrier |
| **M-3** tempo memory | two bars of click, two silent bars, then the learner starts a known 4-bar carrier with no click; gate T-memory 4 % (L5); rubato variant at L8: 8 strict bars, 4 free, re-entry within 3 %; CJ. Nice. New exercise |
| **M-4** one and two beats | five-finger pattern in the rhythms half-quarter-quarter, quarter-quarter-half, half-half; 3/4 variant at L1 with a dotted half; each hand, then together; C, G, F; 60 > 100; L0; gate T-ratio 12 %, held length 85 %; CJ. **Must** (L0 is empty). New exercise |
| **M-5** the "and" after a rest | bars of 8th rest + 8th + quarter, on a scale; each hand; 60 > 90; L2; gate T-entry on the off-beat; CJ. Nice. New exercise |
| **M-6** the ladder of divisions | one bar each of 8ths, triplets, 16ths, sextuplets on a five-finger figure, then back (quintuplets added at L7, in swing time for Jazz L8); one hand, then the other; quarter = 60; L6; gate T-ratio on each bar at 5.5 %; CJ. **Must** (Classical L6-8 are thin). New exercise |
| **M-7** swing with a full click | five-finger pattern and one-octave scale as quarter + two 8ths, the 8ths long-short; click on every beat; each hand; C, G, F and the Dorian and Mixolydian of Round 2; 72 > 96; L1, Jazz; gate T-ratio inside the swing window for the tempo; tempo variants 100, 140, 180 at L4 and 200 at L7. **Must.** New exercise |
| **M-8** straight and swing in turn | a scale in 8ths: 2 bars straight, 2 bars swing, twice; L2; three-feel variant at L4 (swing, straight rock, a Latin 8th pattern with the clave accent); gate T-ratio must switch within the first beat of the new bars; Jazz. **Must.** New exercise |
| **M-9** anticipation | 4-bar figure on one chord or scale tone where every bar's first note is played an 8th early and tied; left hand or click keeps the beat; 90 > 120, swing; L3, Jazz; gate T-ratio on the early notes, T-sync on the rest. **Must** (comping at L3 anticipates). New exercise |
| **M-10** the clave | the five strokes of the son clave on one note or a shell, 3-2 then 2-3, straight 8ths, click on every beat, then on 1 and 3; 80 > 100; L3, Jazz; gate T-ratio on each stroke. **Must** (k-montuno-1 and k-brazil-3 need it). New exercise |
| **M-11** quarter-note triplets | three even notes over two beats, against a click on every beat; 80 > 120; L4, Jazz (Classical optional at L6); gate T-ratio. Nice |
| **M-12** straight 16ths with off-beat accents | a one-bar 16th pattern on a shell with accents on the second and fourth 16ths; 60 > 80; L5, Jazz; gate T-ratio and accent 12. Nice |
| **M-13** double time | 2 bars of swing 8ths, 2 bars of 16ths at the same beat, 2 bars back, over a ballad or medium tempo; right hand; 60-100; L6, Jazz; gate T-ratio in each feel, T-sync at each return. **Must** (form 8c needs it by L8). New exercise |
| **M-14** 7/8 regrouped | shells on the group starts: 2+2+3, 3+2+2, 2+3+2, two bars each, no break; 8th = 150 > 240; L8; gate T-ratio and accents on group starts; CJ. **Must** (L8 has one step). Variation of k-odd-1 |
| **M-15** changing bars | 4/4 and 7/8 alternating, the 8th constant; L8; gate T-sync across each change; CJ. Nice |
| **M-16** first 5 | tap 5/4 with stronger taps on 1 and 4 (3+2), then 1 and 3 (2+3); L5, not required; CJ. Nice |

**Zeros and thin levels judged.** Subdivision L0-1: not correct; filled by M-4 and the 8ths variant of k-rhythm-1. Odd meters L0-5: correct. Pulse L3, L5, L6, L7 (one step each): each now has three or four rows, mostly from splitting the multi-variant steps and from M-2.

---

## 8. B5. Where Classical and Jazz should really differ

| Topic | Classical | Jazz |
|---|---|---|
| Pulse | the same ladder for both | the same; the click on 2 and 4 means more, and the click on the "and" (L7) is Jazz |
| Tempo change | rit., a tempo, accel. from L5 | the same from L5, used less; tempo memory matters more (no conductor, no count-in) |
| Subdivision L1-3 | 8ths, dotted notes, 16ths, triplets | swing first: full click (L1), 2 and 4 (L2), anticipation and clave (L3) |
| Feel | straight; swing only as an exercise on a piece from L3 | swing, straight and Latin as a choice from L2; swing ratio by tempo from L4 |
| Compound and borrowed divisions | 6/8, 9/8, 12/8, duplets: the reading order of the boards | 12/8 as shuffle and gospel feel; double time |
| Polyrhythm | 3:2 then 4:3 on one note, then in Hands apart, then in repertoire | the same on one note; then groups of three over four in a line |
| Placement | not graded | centre and behind from L6 (the improvisation rules use the same test) |
| Odd meters | L6-8, the same | the same; they feed form 8d (5/4 vamp) |

---

## 9. Parameter table for the engines: Time

| Parameter | L0 | L1 | L2 | L3 | L4 | L5 | L6 | L7 | L8 |
|---|---|---|---|---|---|---|---|---|---|
| T-sync, % of the beat (floor ms) | 12 (25) | 12 (25) | 9 (20) | 9 (20) | 7 (15) | 7 (15) | 5.5 (12) | 5.5 (12) | 5.5 (12) |
| Thinnest click | every beat | every beat | 2 and 4 | 1 and 3 / 2 and 4 | the same on 8ths | 1 only | a silent bar | every 2 bars | every 4 bars |
| T-drift factor d (limit = d x root of silent beats) | - | - | - | - | - | 5 % | 4 % | 4 % | 4 % |
| Longest silence, beats; limit there | 0 | 0 | 1; T-sync | 1; T-sync | 1; T-sync | 3; 8.7 % | 4; 8 % | 8; 11 % | 16; 16 % |
| T-entry | 18 % | 18 % | 13.5 % | 13.5 % | 10.5 % | 10.5 % | 8 % | 8 % | 8 % |
| T-ratio, % of the beat | 12 | 12 | 9 | 9 | 7 | 7 | 5.5 | 5.5 | 5.5 |
| Divisions of the beat open (C) | 1, 2 beats | 2 | dotted, tie | 3, 4 | 6/8; 2 and 3 in turn | syncopation | hemiola, 9/8, 6 | borrowed | 12/8, 5 |
| Feel open (J) | - | swing, full click | swing on 2 and 4; switch | anticipation, clave | ratio by tempo; three feels | 16th feels | double time | fast swing | metric modulation |
| Polyrhythm on one note | - | - | - | - | 3:2 | 4:3 | - | - | 5:4 |
| Slow floor, quarter | - | - | - | 60 | 50 | 50 | 40 | 36-40 | 36-40 |
| T-place for slow takes | - | - | - | 4 % | 4 % | 4 % | 3 % | 3 % | 3 % |
| T-ramp | - | - | - | - | - | rit. | + a tempo | + accel. | all |
| T-memory | - | - | - | - | - | 4 % | 4 % | 3 % | 3 % |
| Odd meters | - | - | - | - | - | (tap 5) | 5/4, 7/8 | 9/8 uneven | cycle, regrouping |
| Required sub-areas | Pulse | Pulse, Subdivision | the same | the same | the same | the same | + Odd meters | all | all |

Swing window (long / short) by tempo: to 100: 1.6-3.0; 100-160: 1.4-2.5; 160-220: 1.2-2.0; above: 1.0-1.6. All limits except T-sync are (c).

Engine roles: type `time`; `tempo_role = climb` to a moderate target, then the click thins or the slow step takes over; `untimed_first = false`; forbidden pairs from Round 1 (swing + dotted rhythm; placement + thin click; slow + challenge take). No exception.

---

## 10. Checks

**The measurement rule on three players.**

| Sub-area | Beginner (L1) | Middle (L4) | Strong (L7) |
|---|---|---|---|
| Pulse | k-rhythm-19: spread 14 % of the beat, 12 allowed, edge 18: **almost** | k-rhythm-26, click on 2 and 4: 6 %: **clean** | k-rhythm-24: back in 9 % early after two silent bars; limit 11 %: **clean** |
| Subdivision | k-rhythm-1 (8ths): second 8th at 58 % of the beat, 50 +/- 12 allowed: **clean** | k-rhythm-12: triplets even, but the 8ths after them land at 45 %, 50 +/- 7: **clean**, 2 points inside | Jazz, M-7 at 200: ratio 1.9, window 1.2-2.0: **clean**; the same ratio at 240 would be outside 1.0-1.6: "Swing: 1.9 to 1, at this tempo 1.6 at most" |
| Odd meters | not open | not open | k-odd-3: the long group started 8 % late, 5.5 allowed, edge 8.25: **almost**, "Timing: the 3-group came 8 % late" |

The strong player's Pulse result differs from Round 1, section 5.2, where the same take was "not" under a flat 5.5 %. The drift rule of this round replaces that; Round 12's final table carries the correction.

**Tempo rule on a Time step.** Middle player, k-rhythm-26 passed at 100 with the click on 2 and 4. Next visit the engine does not push to 104: the step is at target, so it offers either the thinner click (1 only, which is Level 5: an early stretch) or M-2 at 50. A clean slow take leaves the 100 record untouched. Musically right.

**Other checks.**

- Every id cited exists in the inventory (script). New steps: M-1 to M-16.
- Equal depth: Pulse 3-4 rows at every level; Subdivision 2-4 rows at every level in each track; Odd meters 3-4 rows at Levels 6-8 with the zero below judged.
- No engine logic added. Data added: the click pattern per step, the swing window, the drift factor.
- Left hand in Improvisation: not touched. Copyright: carriers are library pieces or generated figures.
- Agrees with Rounds 1-3 except the drift correction above. Round 2's handling of 3:2 and 4:3 (Hands apart L5, L6) is kept and is why the one-note versions sit at L4 and L5 here.

**Collected for Part C.** Swing and placement straddle Time (ratio, offset), Touch (accents) and Improvisation (the tf rules). Tapping steps (k-rhythm-16, -18) are ear and pulse at once and are the only steps in the app that are not played as music.

**Needs your data.** The drift factor (plot error at the click's return against the square root of silent beats, by level); the swing ratios your stronger players actually produce at each tempo; whether slow takes are failed for rushing or for unevenness.

**Not checked this round.** ABRSM sight-reading parameters (b here, checked in Round 9); Trinity's rhythm requirements; texts on jazz time feel (the Jazz ladder is from teaching practice, c).

[Back to contents](#contents)


---

<a id="round-05"></a>

# Round 5 of 12: Harmony & voicings (Building chords, Connecting chords)

Same frame, engines and marks: **(a)** source checked now, **(b)** known, not checked now, **(c)** my judgement. Type `chords` from Round 1: notes (every note of the chord, no extra), timing at 1.5 x the level's limit, continuity, and "together" (the notes of one chord inside the level's limit).

This is the largest area: 230 steps, 1,005 variants. I audit it by family, not step by step, and say so where a judgement covers a whole family.

---

## 0. In brief (for the phone)

1. **Jazz Connecting chords is a table, not a list.** The 42 k-cadlib steps are 9 voicing types x 7 progression families. Treated that way, the level of any cell is simply the higher of two ladders: when the VOICING opens (Building) and when the PROGRESSION opens (Connecting). That one rule places all 42, removes the need to hand-level them, and is exactly your decision that a voicing is learned before it is used.
2. **The voicing ladder follows Levine's order** (a): triads, three-note shells, sus chords, added notes, tritone substitution, left-hand rootless voicings, altered notes, So What and fourth chords, upper structures, then block chords and drop 2. Your inventory mostly agrees; the exceptions are rootless voicings at Level 3 (and tagged for Classical learners), tenths at Level 1, 6th chords with inversions at Level 1, and locked hands at Level 4.
3. **Tempo does not rise with level anywhere in this area.** Nine tempo pairs cover 191 of the 230 steps regardless of level; every classical cadence from Level 0 to Level 8 is 60 > 75. Targets should be the chord-change rates of Round 1: 0.4 changes/second at Level 0 rising to 1.5 at Level 8.
4. **Level 0 is wrong at both ends.** It holds arpeggiated triads on every degree at 4.5 notes/second, and a four-chord cadence hands together. It should hold one block triad from the staff and I-V-I.
5. **Classical chromatic harmony is one level early against ABRSM's own theory grades** (a): pivot modulation belongs at Level 6 (you have it at 8), the Neapolitan and diminished 7th at 7 (you have 6), augmented 6ths at 8 (you have 6 and 7).
6. **Sixteen steps are in the wrong area** by your own boundaries: eight are arpeggios at speed, five are whole-chart comping, two are lines, one is harmonizing a melody.
7. **Barry Harris material is about a fifth of the Jazz side (some 45 steps).** I keep it, as you decided, but as a named strand the engine may not force: at most a third of Harmony time, and never the only way to pass a level.
8. **Hands are mislabelled** on 21 steps (two-hand and drop-2 voicings tagged "left hand").
9. **Only 7 NEW steps**, six of them must-have: almost all at Levels 0-1 and in the Classical middle. This area needs pruning and ordering, not material.

Not verified this round: Siskind, Mark Harrison and Berklee texts (b); RCM's keyboard-harmony syllabus beyond its practice papers; Barry Harris's own ordering (I order his material by what each step presupposes, c).

---

## 1. The yardstick

**Classical.**

- Most piano boards examine no keyboard harmony before the top levels; one does. LCM's 2026 piano syllabus has an optional Keyboard Harmony Test at every grade (a, [LCM sample tests](https://lcme.uwl.ac.uk/media/gplj3uwq/lcme-piano-2026-keyboard-harmony-tests-sample-tests.pdf)): Grade 1 chords I and V in C and G, left-hand root and right-hand triad in any position, under a melody the examiner plays; Grade 2 adds D; Grade 3 I, IV and V in five major keys over 8 bars; Grades 4-5 the candidate plays an unseen melody with left-hand chords, up to seven major keys; Grade 6 minor keys (i, iv, V) with inversions and a figuration; Grade 7 keys to three sharps and flats; Grade 8 I, ii, IV, V or i, iv, V, VI with the candidate choosing the chords, "diatonic" throughout. The pulse is about 70 at Grades 1-5 and about 110 from Grade 6, mostly one chord a bar: roughly 0.3 changes a second in the early grades.
- RCM attaches a cadence to its triads: I-V-I at Levels 5-6, I-IV-V-I at 7-8, I-vi-IV-V-V-I at 9-10 (a, [RCM technical chart](https://colorinmypiano.com/wp-content/files/RCM_2022_Technical_Requirements_Charts_Prep-10.pdf)); its separate keyboard-harmony exams start at Level 9 and ask for a progression in keyboard style under a given melody, an accompaniment from chord symbols, and added non-chord tones (a, [RCM Level 9 and 10 practice papers](https://admin.rcmusic.com/sites/default/files/files/Keyboard%20Harmony%209_Crossover%20Sample.pdf)).
- ABRSM's written theory grades give the order of chords: Grade 6 has the dominant 7th, figured bass with 5/3, 6/3 and 6/4, and modulation to close keys by pivot; Grade 7 adds the diminished 7th, secondary 7ths and the Neapolitan 6th; Grade 8 covers borrowed chords, augmented 6ths, secondary dominants and extended dominants (a, [Grade 6](https://mymusictheory.com/tag/abrsm6/), [Grade 7](https://mymusictheory.com/tag/abrsm7/), [Grade 8 chords](https://mymusictheory.com/harmony/chords-abrsm-grade-8/)). A theory grade is not a playing level, but it is the only published order.
- So your classical ladder is AHEAD of every board: a four-chord cadence at Level 0 against LCM's I and V at Grade 1 and RCM's cadence at Level 5; augmented 6ths at Level 6 against LCM's all-diatonic Grade 8. I keep it ahead in content, because the theory grades give an order and your Solo piano area needs the chords; but Level 0 and Level 1 should match LCM's Grade 1 (I and V, then IV), which is what H-5 and H-6 do. My change rates for Levels 0-2 (0.4 to 0.6 a second) are for a prepared progression; LCM's 0.3 is for chords found under an unheard melody, and is the rate Round 7 uses for Harmonize a melody.

**Jazz.** The order of Levine's chapters (a, [The Jazz Piano Book, contents](https://openlibrary.org/works/OL11300639W)): intervals and triads; the major modes and ii-V-I; three-note voicings; sus and Phrygian chords; adding notes to three-note voicings; tritone substitution; left-hand voicings; altering notes in left-hand voicings; scale theory; So What chords; fourth chords; upper structures; pentatonics; stride and Bud Powell voicings; block chords; comping. His later book treats left-hand voicings, upper structures, fourth chords, So What chords and the Kenny Barron chord as the standard menu, with drop 2 in an appendix (a, [How to Voice Standards](https://www.ejazzlines.com/wp-files/2/shhtvs.pdf)). RSL examines "chord voicings" of major 7th, minor 7th and dominant 7th in three voicings each in its middle grades (a, [RSL technical exercises](https://rockschool.ameb.edu.au/wp-content/uploads/2020/04/Technical-Exercises-Piano-2019-Online.pdf)).

---

## 2. The two ladders (the organising idea of this round)

**Voicing ladder: the level at which each voicing type opens in Building chords.**

| Level | Shared (C and J) | Jazz | Classical |
|---|---|---|---|
| 0 | root-position triad from the staff | | |
| 1 | triads from symbols; the three positions of ONE triad | two-note shells: root + 3rd, root + 7th | |
| 2 | triads and inversions on every degree; root-position 7th chords | three-note shells 1-3-7 and 1-7-3; guide tones (3rd and 7th alone) | |
| 3 | block triads with the melody note on top; block 7th chords over a left-hand root | shells on every degree; 6th chords | V7 and its inversions |
| 4 | 7th chords in all inversions; open (spread) triads | rootless A and B; sus chords; shells plus one note (9, 13) | |
| 5 | | drop 2; 9th chords; three-note fourths; 6/9; altered dominant, rootless; Harris 6th-diminished blocks; tenths (span) | diminished 7th; chords from figures (5/3, 6, 6/4) |
| 6 | | two-hand A and B; drop 3; So What and four-note fourths; four-way close and locked hands; sharp-11 chords | V7/V and secondary dominants; four-part texture |
| 7 | | upper structures; the Kenny Barron chord; Harris "colours" | leading-tone 7ths; the Neapolitan 6th; a phrase from numerals and figures |
| 8 | | planing; maj7 sharp 5; drop 2 and 4; the full Harris substitutions | augmented 6ths; common-tone diminished 7th |

**Progression ladder: the level at which each progression opens in Connecting chords.**

| Level | Classical | Jazz |
|---|---|---|
| 0 | I-V-I | I-V-I |
| 1 | I-IV-V-I in C, G, F; a triad to its nearest inversion | I-IV-I, I-V-I over a left-hand root |
| 2 | minor i-iv-V-i; half cadences; triads over a bass | ii-V-I in triads; guide tones: the 7th falls to the 3rd |
| 3 | I-IV-I6/4-V7-I; close-position 7th chords | the ii-V family in major; I-vi-ii-V |
| 4 | ii6-V7-I; plagal and deceptive; the circle of 5ths | minor ii-V-i; the blues; round the cycle |
| 5 | inverted V7; Phrygian half cadence; I-vi-IV-V6/4-V7-I; V/V | secondary dominants; a ii-V to every degree; intros (iii-VI-ii-V); major- and minor-3rd mediants |
| 6 | the rule of the octave; modulation by pivot chord | tritone ii-V; backdoor; passing diminished; turnarounds with VI7; rhythm-changes bridge; direct key change; substitutes and borrowed approaches; longer progressions |
| 7 | the Neapolitan in a cadence; modulation through the diminished 7th | a ii-V into a new key; pivot chords; chains of ii-Vs; minor plagal; half-step approach chords |
| 8 | augmented 6ths in a cadence; chromatic voice leading | Coltrane changes; octatonic and hexatonic cycles; non-functional sequences |

**The rule.** A Connecting step is (progression, voicing). It opens at the higher of the two levels. Its target is the level's change rate. Its keys are the level's requirement (2 / 4 / 6 / 12).

**Targets (changes per second; Round 1, A2):** 0.4, 0.5, 0.6, 0.75, 0.9, 1.0, 1.2, 1.33, 1.5 for Levels 0-8. As half-note changes that is quarter = 48, 60, 72, 90, 108, 120, 144, 160, 180; as whole-note changes, twice that. Building uses the same rate (one new chord every 2.5 s at Level 0, every 0.7 s at Level 8). New voicings start untimed (your rule).

---

## 3. Harmony > Building chords

### B1. Building chords, shared rows and Classical

| # | What is played; hands | Shown as | Target | Proves; opens | Id |
|---|---|---|---|---|---|
| **Level 0** | | | 0.4/s | | |
| 0.1 | the C, F and G triads in root position, one a bar; each hand | staff | whole notes at 96 | a chord is three notes read as one shape | NEW H-1 |
| 0.2 | the same named by letter; D minor added | symbol | the same | staff first, then symbols (your rule) | k-first-10, opened a level early |
| **Level 1** | | | 0.5/s | | |
| 1.1 | block chords from symbols in C, G, F | symbol | half notes at 60 | | k-first-10 |
| 1.2 | one triad in its three positions (root, first, second inversion), up and back; each hand | staff | half notes at 60 | the inversions as shapes | k-sharm-43 (single-chord variant), opened a level early |
| 1.3 | Jazz: two-note shells in the left hand: root + 3rd, root + 7th | symbol | half notes at 60 | the smallest jazz voicing | k-sharm-71 |
| **Level 2** | | | 0.6/s | | |
| 2.1 | triads on every degree in root position and both inversions; major, then minor keys | staff, then numerals | half notes at 72 | | k-sharm-43, k-sharm-44 (needs a left-hand form) |
| 2.2 | root-position 7th chords | symbol | half notes at 72 | four notes | voicings-2 |
| 2.3 | Jazz: shells 1-3-7 and 1-7-3, then in the Charleston rhythm | symbol | half notes at 72 | | k-sharm-66 |
| **Level 3** | | | 0.75/s | | |
| 3.1 | block triads with a given note on top | staff | half notes at 90 | choosing the inversion from the top note | k-sharm-9 |
| 3.2 | block 7th chords over a left-hand root | symbol | half notes at 90 | | k-sharm-13, moved from L4 |
| 3.3 C | V7 and its three inversions, each resolving to I | staff with figures | half notes at 90 | the dominant 7th under the hand | NEW H-2 |
| 3.3 J | shells on every degree; 6th chords | symbol | half notes at 90 | | k-sharm-57, k-sharm-58, moved from L4; k-sharm-72, moved from L1 |
| **Level 4** | | | 0.9/s | | |
| 4.1 | 7th chords in all four inversions | staff, then symbol | half notes at 108 | | k-sharm-49 |
| 4.2 | open triads in all three inversions | staff | half notes at 108 | spacing | k-sharm-53 |
| 4.3 C | a triad or V7 named by numeral in any open key | numerals | half notes at 108 | function, not letter | k-sharm-43 + display axis |
| 4.3 J | rootless A and B on ii, V and I, major and minor; sus chords; shells plus one | symbol | half notes at 108 | | voicings-4 (absorbs voicings-18); k-sharm-73, k-sharm-74, moved from L2 |
| **Level 5** | | | 1.0/s | | |
| 5.1 C | the diminished 7th chord and its resolution; in all inversions | staff | half notes at 120 | | NEW H-3 |
| 5.2 C | chords from figures over a given bass: 5/3, 6, 6/4, 7 | figured bass | half notes at 120 | | NEW H-4 |
| 5.3 C | 7th chords named by numeral, any key | numerals | half notes at 120 | | k-sharm-49 + display axis |
| 5.x J | see the Jazz table | | | | |
| **Level 6** | | | 1.2/s | | |
| 6.1 C | V7/V in four parts: 6/5 and 4/3 to V | staff, figures | half notes at 144 | | cadences-18 |
| 6.2 C | secondary dominants of vi and ii in inversion | staff, figures | half notes at 144 | | cadences-19 |
| 6.3 C | a four-part chord from a numeral with figures, any diatonic chord | numerals | half notes at 144 | | cadences-22 (single-chord variant), opened a level early |
| **Level 7** | | | 1.33/s | | |
| 7.1 C | the leading-tone 7th to the tonic; the leading-tone 7th of V | staff | half notes at 160 | | cadences-17, moved from L6; cadences-20 |
| 7.2 C | secondary dominants of iii and IV in inversion | staff | half notes at 160 | | cadences-21 |
| 7.3 C | a four-part phrase from numerals and figures | numerals | half notes at 160 | | cadences-22 |
| **Level 8** | | | 1.5/s | | |
| 8.1 C | the Italian and French 6ths in four parts | staff | half notes at 180 | | cadences-23, cadences-24 |
| 8.2 C | the common-tone diminished 7th of the tonic | staff | half notes at 180 | | cadences-25 |
| 8.3 C | any chromatic chord of Levels 6-8 by name, in a key the engine picks | name | half notes at 180 | | cadences-23 to -25 + display axis |

### B1. Building chords, Jazz from Level 4

| # | What is played; hands | Target | Proves; opens | Id |
|---|---|---|---|---|
| **Level 4** | (rows 4.1, 4.2 above, and:) | 0.9/s | | |
| J4.1 | rootless A and B for ii-V-I, major and minor; left hand | | the standard left-hand voicing | voicings-4 |
| J4.2 | 7sus4 shells: the 4th falls to the 3rd | | | k-sharm-73 |
| J4.3 | shells plus one: the 9th, the 13th | | | k-sharm-74 |
| J4.4 | block 7th chords in the minor scales | | | k-sharm-14 (minor variants) |
| **Level 5** | | 1.0/s | | |
| J5.1 | rootless A and B on every degree; left hand | | the voicing in any chord, not only ii-V-I | k-sharm-62 |
| J5.2 | drop 2 up and down the scale; two hands | | | k-sharm-15, k-sharm-16 |
| J5.3 | the altered dominant, rootless: flat 9, sharp 9, alt | | your rule for V in a minor ii-V | k-sharm-76 |
| J5.4 | three-note fourth chords; 6/9 grips | | | k-sharm-59; k-sharm-75, moved from L3; k-sharm-67 |
| J5.5 | ballad voicings | | | k-reharm-3 |
| J5.6 | Harris strand: 6th-diminished block chords, major and minor | | | harris-9, harris-10 |
| J5.7 | tenths in the left hand: root + 10th, then 1-7-10 (rolled if the hand cannot span it) | | | k-sharm-65, moved from L1 |
| **Level 6** | | 1.2/s | | |
| J6.1 | two-hand voicings A and B on every degree | | | k-sharm-61 (absorbs voicings-9) |
| J6.2 | drop 3 | | | k-sharm-17, k-sharm-18 |
| J6.3 | So What voicing; four-note fourths; fourths through the Dorian scale | | | voicings-7, moved from L5; k-sharm-60; voicings-8 |
| J6.4 | sharp-11 chords; block 9th chords; altered dominants in two hands | | | k-sharm-77, moved from L5; k-sharm-63, k-sharm-64; k-reharm-1, moved from L7 |
| J6.5 | locked hands on the 6th-diminished scale; filled octaves over a rootless left hand | | | k-sharm-69, moved from L4; k-sharm-68 |
| J6.6 | Harris strand: from the diminished to the four dominants and the four minor 6ths; the scale of chords | | | k-dimcol-1, moved from L5; k-dimcol-2; k-sixdim-1 |
| **Level 7** | | 1.33/s | | |
| J7.1 | upper-structure triads over dominants, then over maj7 and m7 | | | jazz-4, k-theory-2 |
| J7.2 | spreads in two hands | | | k-sixdim-4 |
| J7.3 | Harris strand: the colours; the elevator; drop 2 and 3 on the dominant diminished scales; the sixth on the fifth | | | k-dimcol-3, k-dimcol-4; k-sharm-33, k-sharm-40; k-sharm-34; k-sharm-36; k-sharm-41 |
| **Level 8** | | 1.5/s | | |
| J8.1 | upper structures over a pedal; planing; maj7 sharp 5; the V's colour | | | k-reharm-8, k-reharm-10, k-reharm-22, k-theory-3 |
| J8.2 | open, two-handed, quartal and upper structures in turn on one chord | | | voicings-16 (hands relabelled) |
| J8.3 | drop 2 and 4 | | | k-sharm-35, k-sharm-55, k-sharm-56, moved from L6 |
| J8.4 | Harris strand: the remaining colours; eight expressions of one dominant; minor 6th-diminished borrowing; one minor 6th, three basses | | | k-dimcol-5 to -7; k-sharm-26, k-sharm-39; k-sixdim-6, -7, -13, -14 |

### B2. Building chords: what a player must show to move up

| To leave | Classical | Jazz |
|---|---|---|
| Level 0 | three triads from the staff, each hand | the same |
| Level 1 | a triad from its symbol; one triad in three positions | + a two-note shell |
| Level 2 | any triad of the key in any position; a root-position 7th | + shells 1-3-7 and 1-7-3 |
| Level 3 | the inversion that puts a given note on top; V7 in inversion | shells on any degree; a 6th chord |
| Level 4 | 7th chords in inversion; a chord from its numeral, 4 keys | rootless A and B for ii, V, I in 4 keys |
| Level 5 | a diminished 7th; a chord from figures, 6 keys | rootless on any degree; drop 2; an altered dominant, 6 keys |
| Level 6 | a secondary dominant in four parts | a two-hand voicing; a fourth voicing; drop 3 |
| Level 7 | a four-part phrase from numerals, 12 keys | an upper structure in a key the engine names |
| Level 8 | an augmented 6th by name, 12 keys | planing; the V in three colours, 12 keys |

---

## 4. Harmony > Connecting chords

### B1. Connecting chords, Classical

| # | Progression; texture | Target | Proves; opens | Id |
|---|---|---|---|---|
| **Level 0** | | 0.4/s | | |
| 0.1 | I-V-I: the tonic triad and the nearest position of V (the top note stays); each hand | whole notes at 96 | two chords joined by a common note | NEW H-5 |
| 0.2 | the same with a left-hand root under right-hand chords | whole notes at 96 | | H-5 (together variant) |
| **Level 1** | | 0.5/s | | |
| 1.1 | a triad to its nearest inversion | half notes at 60 | smallest motion as the default (your rule) | k-vl-1 |
| 1.2 | I-IV-V-I in C, G, F, together | half notes at 60 | the first cadence | cadences-1, moved from L0 |
| 1.3 | I-IV-I and I-V-I, right-hand chords over a left-hand root | half notes at 60 | | NEW H-6 |
| **Level 2** | | 0.6/s | | |
| 2.1 | the minor cadence i-iv-V-i | half notes at 72 | the raised leading note | cadences-11, moved from L0 |
| 2.2 | I-IV-V-I in the keys open at the level, major and minor | half notes at 72 | | cadences-3 (keys by level, not "all keys") |
| 2.3 | half cadences: I-V, I-IV-V, I-ii6-V | half notes at 72 | | cadences-8 |
| 2.4 | triads over a bass; triads I-IV-V smooth in the left hand | half notes at 72 | | k-vl-2, voicings-1 |
| **Level 3** | | 0.75/s | | |
| 3.1 | I-IV-I6/4-V7-I in three top positions | half notes at 90 | the full classical cadence | cadences-2, moved from L4 |
| 3.2 | the progression I-IV-V6/4-5/3-I | half notes at 90 | | cadences-14, moved from L4 |
| 3.3 | close-position 7th chords moving by smallest motion | half notes at 90 | | k-vl-4 |
| **Level 4** | | 0.9/s | | |
| 4.1 | ii6-V7-I; the circle of 5ths | half notes at 108 | | cadences-4 (without V/V) |
| 4.2 | plagal and deceptive cadences | half notes at 108 | | cadences-6 |
| 4.3 | in minor: deceptive, plagal, Picardy 3rd; ii6 and the circle | half notes at 108 | | cadences-7 |
| 4.4 | round the cycle of 5ths | half notes at 108 | | k-vl-5 |
| **Level 5** | | 1.0/s | | |
| 5.1 | inverted V7 to the tonic | half notes at 120 | | cadences-10 |
| 5.2 | Phrygian half cadence | half notes at 120 | | cadences-9 |
| 5.3 | I-vi-IV-V6/4-V7-I | half notes at 120 | RCM's top-level cadence (a) | cadences-15 |
| 5.4 | V/V into the cadence | half notes at 120 | | cadences-4 (V/V variant), moved from L4 |
| **Level 6** | | 1.2/s | | |
| 6.1 | the rule of the octave, up and down | half notes at 144 | a harmony for every bass degree | cadences-16 |
| 6.2 | modulation by a pivot chord to a closely related key | half notes at 144 | | cadences-26, moved from L8 |
| 6.3 | secondary dominants inside a phrase | half notes at 144 | | cadences-19 used in a progression (variant) |
| **Level 7** | | 1.33/s | | |
| 7.1 | the Neapolitan 6th in a cadence, minor and major | half notes at 160 | | cadences-5 (Neapolitan variant), cadences-12, moved from L6 |
| 7.2 | the diminished 7th as a pivot: to ii and to IV | half notes at 160 | | cadences-28, moved from L8 |
| 7.3 | chromatic voice leading: the leading-tone 7th of ii | half notes at 160 | | cadences-27, moved from L8 |
| **Level 8** | | 1.5/s | | |
| 8.1 | the augmented 6th in a cadence | half notes at 180 | | cadences-5 (augmented-6th variant), moved from L6 |
| 8.2 | the German 6th in major: I-Ger+6-I6/4-V7-I | half notes at 180 | | cadences-13, moved from L7 |
| 8.3 | a modulating phrase that uses two of Levels 6-8's chords, in a key the engine picks | half notes at 180 | | cadences-26 + cadences-12 or -13 (generated variant) |

### B1. Connecting chords, Jazz: the grid

Each cell names the existing step. A cell opens at the higher of its row's and its column's level (section 2). Empty cells do not exist as steps today; "gen." marks those worth generating.

| Progression (opens) | Shells (L2) | Guide tones (L2) | Rootless A/B (L4) | Drop 2 (L5) | Four-way close (L6) | Drop 3 (L6) | Two hands A/B (L6) | Fourths, Barron (L6, L7) |
|---|---|---|---|---|---|---|---|---|
| ii-V-I, the ii-V family (L3) | k-cadlib-1 | k-cadlib-2 | k-cadlib-6 | k-cadlib-10, k-cadlib-42, k-vl-6 | k-cadlib-17 | k-cadlib-14 | k-cadlib-20 | k-cadlib-23, -24, -26 |
| secondary dominants to every degree (L5) | k-cadlib-30 | gen. | k-cadlib-31 | gen. | | | k-cadlib-32 | |
| a ii-V to every degree (L5) | k-cadlib-33 | gen. | k-cadlib-34 | gen. | | | k-cadlib-35 | |
| tritone ii-V (L6) | k-cadlib-36 | | k-cadlib-37 | | | | k-cadlib-38 | |
| backdoor iv7-flat-VII7 (L6) | k-cadlib-39 | | k-cadlib-40 | | | | k-cadlib-41 | |
| substitutes and borrowed approaches (L6) | k-cadlib-3 | k-cadlib-4 | k-cadlib-8 | k-cadlib-12 | k-cadlib-18 | k-cadlib-15 | k-cadlib-21 | |
| longer progressions (L6) | k-cadlib-5 | k-cadlib-5 | k-cadlib-9 | k-cadlib-16 | k-cadlib-22 | k-cadlib-16 | k-cadlib-22 | |

Resulting levels against today's: k-cadlib-3 (shells on substitutes) is at L3 today and becomes L6; k-cadlib-17 (four-way close) L4 becomes L6; k-cadlib-42 (drop 2 ii-V-I) L4 becomes L5; k-cadlib-31 L5 stays; k-cadlib-8, -18, -20, -21, -32, -35, -38, -41 (L7 today) become L6; k-cadlib-9, -12, -15, -16, -22 (L8 today) become L6; k-cadlib-26 (Barron) L6 becomes L7 with k-cadlib-25. Levels 7 and 8 lose 13 steps to Level 6, which is then too full to be "one level": that is honest. The grid's Level 6 is where a jazz pianist spends a long time, and the key requirement (6 keys, then 12) is what stretches it across Levels 6-8: **the same cells are re-passed in 12 keys at Level 7 and with the engine choosing key and voicing at Level 8.**

Rows of the Jazz table outside the grid:

| # | Progression; voicing | Target | Proves; opens | Id |
|---|---|---|---|---|
| **Level 0** | I-V-I as for Classical | 0.4/s | | H-5 |
| **Level 1** | | 0.5/s | | |
| J1.1 | a triad to its nearest inversion | | | k-vl-1 |
| J1.2 | I-IV-I, I-V-I: right-hand triads over a left-hand root | | pop and gospel accompaniment starts here | H-6 |
| **Level 2** | | 0.6/s | | |
| J2.1 | ii-V-I in triads, root position | | | k-cadlib-27 |
| J2.2 | guide tones: the 7th falls to the 3rd | | THE voice-leading fact of jazz harmony | k-vl-3 |
| J2.3 | triads over a bass, the keys of the level | | | k-vl-2 |
| **Level 3** | | 0.75/s | | |
| J3.1 | ii7-V7-Imaj7 in root position, then in inversions with smooth voice leading | | | k-cadlib-28, k-cadlib-29 |
| J3.2 | shells and guide tones through the ii-V family | | | k-cadlib-1, k-cadlib-2 (absorb voicings-3) |
| J3.3 | the diatonic turnaround I-vi-ii-V in shells | | forms 3b needs it | NEW H-7 |
| **Level 4** | | 0.9/s | | |
| J4.1 | rootless A and B through the ii-V family, major and minor | | | k-cadlib-6 |
| J4.2 | the blues in shells | | | voicings-6 |
| J4.3 | round the cycle of 5ths; quick changes against the clock | | | k-vl-5, voicings-5 |
| J4.4 | borrowed from minor: iv under the held tonic; flat-VI, flat-VII, I | | | k-reharm-11, moved from L3 |
| **Level 5** | | 1.0/s | | |
| J5.1 | drop 2 through ii-V-I | | | k-cadlib-10, k-cadlib-42, k-vl-6 |
| J5.2 | secondary dominants and a ii-V to every degree, in shells | | | k-cadlib-30, k-cadlib-33 |
| J5.3 | rootless A and B through longer progressions | | | voicings-13 |
| J5.4 | mediants with the common tone held | | | k-mediant-1, k-mediant-2 |
| J5.5 | intros: the iii-VI7-ii-V7 vamp (chords only; the right-hand fills are Improvisation) | | | k-gig-1 (chord part) |
| **Level 6** | the grid, plus: | 1.2/s | | |
| J6.1 | turnarounds with VI7 and the passing diminished; the tritone turnaround; the rhythm-changes bridge | | | k-keys-1, k-keys-2, k-keys-3 |
| J6.2 | direct key changes; one diminished, four keys | | | k-keys-4, k-keys-7, harris-13 |
| J6.3 | pedal points; spread voicings in two hands | | | k-reharm-12, k-vl-7 |
| J6.4 | endings (chords only) | | | k-gig-3 |
| J6.5 | Harris strand: borrowing with one voice; oblique motion over a held bass | | | k-sharm-19, k-sharm-20, k-sixdim-2, k-sixdim-3 |
| **Level 7** | the grid in 12 keys, plus: | 1.33/s | | |
| J7.1 | a ii-V into a new key; pivot chords; through the common diminished | | | k-keys-5, k-keys-6, k-keys-8 |
| J7.2 | chains of ii-Vs; minor plagal; half-step approach chords; minor ii-V-i in two hands; tritone substitution | | | k-reharm-6, k-reharm-13, k-reharm-14, k-reharm-2, voicings-10 |
| J7.3 | triad pairs voice-led | | | k-tpair-17 |
| J7.4 | the tag and the Dameron turnaround; the walk-down ending | | | k-gig-5, k-gig-7 |
| J7.5 | Harris strand: two and three voices borrowing; borrowing in drop 2 and drop 3; the "moves" | | | k-sharm-21, -22, -23, -24, -25, -37, -38 |
| **Level 8** | the grid with key and voicing chosen by the engine, plus: | 1.5/s | | |
| J8.1 | Coltrane changes; the augmented and minor-3rd cycles; octatonic and hexatonic cycles; doubly chromatic mediants | | | voicings-12; k-mediant-3 (moved from L6), k-mediant-4 (from L7), k-mediant-5 to -8 |
| J8.2 | borrowed colours; non-functional sus and maj7 sequences; Dameron's chords; borrowing in minor | | | k-reharm-9, -15, -17, -19, -20 |
| J8.3 | the other diminished chords; the 7 flat 9 from the diminished; a tritone sub into the new key | | | k-keys-9, k-keys-10, k-keys-11 |
| J8.4 | drop 2, drop 3 and block chords through a standard's changes | | | voicings-15 (hands relabelled) |
| J8.5 | Harris strand: ii-V-I the 6th-diminished way; a form in 6th chords and diminished; passing and auxiliary diminished; a substitute on each V | | | k-sixdim-5, -8, -9, -10, -11, -12; k-sharm-31, k-sharm-42; k-tpair-18 |

### B2. Connecting chords: what a player must show to move up

| To leave | Classical | Jazz |
|---|---|---|
| Level 0 | I-V-I with the common note held | the same |
| Level 1 | I-IV-V-I in two keys at 0.5/s | I-IV-I and I-V-I over a bass |
| Level 2 | the minor cadence; a half cadence | ii-V-I in triads; the 7th falling to the 3rd |
| Level 3 | I-IV-I6/4-V7-I from any top position, 4 keys | the ii-V family in shells AND guide tones, 4 keys |
| Level 4 | ii6-V7-I; a deceptive cadence, 4 keys | the ii-V family in rootless A and B, major and minor; the blues, 4 keys |
| Level 5 | an inverted V7; the long cadence with V/V, 6 keys | drop 2 through ii-V-I; a secondary dominant and a ii-V to any degree, 6 keys |
| Level 6 | the rule of the octave; a pivot modulation, 6 keys | three cells of the grid's Level 6 rows in 6 keys; a turnaround |
| Level 7 | the Neapolitan in a cadence, 12 keys | the grid in 12 keys; a ii-V into a new key |
| Level 8 | an augmented 6th in a cadence, 12 keys | the grid with voicing and key named by the engine; a Coltrane cycle |

---

## 5. B3. Audit of the inventory (Harmony)

### 5.1 Wrong level (single steps and families)

| Id | Today | Should be | Why |
|---|---|---|---|
| k-sharm-7, k-sharm-8 | L0, 4.5 notes/s | Arpeggios, L4-5 | an arpeggio on every degree at more than twice the Level 0 speed; the largest misplacement in the inventory |
| cadences-1, cadences-11 | L0 | L1, L2 | four chords hands together before the learner can play one; minor before any minor scale but D minor |
| cadences-3 | L2, "all keys" | L2 with the keys open at the level | all keys open at L5 for scales, L6 here |
| k-sharm-65 | L1 | L5, with a rolled form | a tenth is beyond many adult hands; no measure sees the strain |
| k-sharm-72 | L1 | L3 (Jazz) | 6th chords with inversions and shells is three ideas at L1 |
| k-sharm-73, k-sharm-74 | L2 | L4 (Jazz) | Levine: sus chords and added notes come after three-note voicings are secure |
| voicings-18 | L3, tagged CJ | L4, Jazz, merged into voicings-4 | rootless voicings are Levine's chapter 7, and no Classical learner should be given them |
| k-sharm-57, k-sharm-58 | L4 | L3 | shells on every degree is the natural next step after shells at L2 |
| k-sharm-69 | L4 | L6 | locked hands is block-chord playing, near the end of Levine |
| k-cadlib-3 | L3 | L6 | tritone substitutes and borrowed approaches in the same level as the first ii-V |
| k-cadlib-17 | L4 | L6 | four-way close |
| k-cadlib-42 | L4 | L5 | drop 2 before drop 2 is built (k-sharm-15 is L5) |
| k-reharm-11 | L3 | L4 | borrowed chords after the diatonic ones |
| k-sharm-75, voicings-7, k-sharm-77 | L3, L5, L5 | L5, L6, L6 | 6/9, So What and sharp-11 follow the rootless voicings |
| k-reharm-1 | L7 | L6 | altered dominants in ii-V-I are built at L5 (k-sharm-76) |
| k-sharm-35, -55, -56 | L6 | L8 | drop 2 and 4 is rare; it should not crowd L6 |
| k-cadlib-26 | L6 | L7 | with the other Barron step |
| cadences-2, cadences-14 | L4 | L3 | Classical L3 has one step, and the cadential 6/4 follows I-IV-V-I directly |
| cadences-26 | L8 | L6 | ABRSM theory Grade 6: modulation to a close key by pivot |
| cadences-17; cadences-5 (Neapolitan), cadences-12 | L6 | L7 | ABRSM theory Grade 7: diminished 7th, Neapolitan |
| cadences-5 (augmented 6th), cadences-13 | L6, L7 | L8 | ABRSM theory Grade 8 |
| cadences-27, cadences-28 | L8 | L7 | diminished-7th pivots follow the diminished 7th |
| k-mediant-3, k-mediant-4 | L6, L7 | L8 | cycles of mediants are Coltrane-level |

### 5.2 Wrong area

| Id | What it is | Belongs in |
|---|---|---|
| k-sharm-7, -8, -11, -12, -47, -48, -51, -52 | triads, 7ths and 9ths ARPEGGIATED on every degree, at 3.2-4.8 notes/second, right hand | Technique > Arpeggios (movement at speed) |
| k-vl-8 | "Harmonize a melody: it stays on top" | Solo piano > Harmonize a melody |
| k-gig-9, -10, -11, -12 | a whole jazz blues and a 16-bar chart "in one take" | Comping, or Solo piano; they are charts, not connections |
| k-ctx-11, k-ctx-12 and the right-hand parts of k-gig-1, -3, -5 | intros and endings with right-hand lines at 5.0 notes/second | the chords stay here; the lines are Improvisation > Vocabulary |
| k-keys-12, the line part of k-sharm-32 | 6th-diminished LINES from key to key | Improvisation > Lines |
| k-ctx-7 | "borrowed colours inside a tune", lines at 5.0 | split as above |

### 5.3 Duplicates

| Keep | Absorb | Why |
|---|---|---|
| voicings-4 | voicings-18 | rootless A / B ii-V-I twice |
| k-cadlib-1, k-cadlib-2 | voicings-3 | shells through ii-V-I |
| k-sharm-61, k-sharm-15 | voicings-9 | "two-handed voicings and drop 2" |
| k-cadlib-10 | k-vl-6 | drop 2 through ii-V-I |
| k-cadlib-36, -37, -38 | voicings-10 | tritone substitution ii-flat-II7-I |
| k-keys-1 | H-7 at L3 is the DIATONIC form; k-keys-1 keeps VI7 | not a duplicate once split |
| k-sharm-43 | k-sharm-44 (harmonic and melodic minor) | the scale is the variant |
| every "major and the modes" / "minor and the Harris scales" pair: k-sharm-9/-10, -13/-14, -15/-16, -17/-18, -49/-50, -53/-54, -57/-58, -63/-64, -47/-48, -51/-52 | | one step each with the scale as a variant; ten pairs |

### 5.4 Tempo

- **Flat across levels:** nine tempo pairs cover 191 of 230 steps (40 > 72, 60 > 100, 60 > 75, 60 > 120, 40 > 80, 60 > 96, 60 > 110, 56 > 92, 50 > 84), with no relation to level (script). All 28 "cadences" steps are 60 > 75 from L0 to L8.
- **Over the cap:** the arpeggiated steps of 5.2; k-gig-1, k-gig-3, k-gig-5, k-ctx-7, k-ctx-11 (lines at 5.0 at L5-8, to be split off).
- Replace with the change rates of section 2.

### 5.5 Hands and data

- Tagged "left hand" but written for two hands or the right hand: k-cadlib-10, -12, -14, -15, -16, -17, -18, -20, -21, -22, -23, -24, -25, -26, -32, -35, -38, -41, -42; voicings-15, voicings-16. 21 steps, about 190 variants. The grader assigns notes to hands from the written part, so these cannot be graded correctly as tagged.
- Right hand only where a left-hand form is needed: k-sharm-43, k-sharm-44, k-sharm-9, k-sharm-49, k-vl-1, k-vl-4.
- Your rule "staff first, then symbols" is not in the data: no step says how it is shown. Add the display field (staff, symbol, numeral, figures).

### 5.6 Too much, and the Harris strand

- Jazz Connecting has 25, 27 and 38 steps at Levels 6, 7, 8. With the grid, 13 of them fold into Level 6 cells that are then re-passed in more keys.
- Harris material: harris-9, -10, -13; k-dimcol-1 to -7; k-sixdim-1 to -14; k-sharm-19 to -42 (about 45 steps). Proposal (c): tag them `strand = harris`. The engine gives the strand at most a third of Harmony minutes, a level can be passed without it, and a learner who wants it can pin it. Nothing is deleted.
- Mediant and cycle steps (k-mediant-1 to -8) are colour, not core: never the only route to a level.

---

## 6. B4. Gaps: new steps

| NEW | Definition |
|---|---|
| **H-1** first triads | C, F and G major triads (D minor added as a variant) in root position, one whole-note chord per bar, 4 bars; right hand, then left; shown on the staff; untimed first, then whole notes at quarter = 96 (0.4 chords/s); L0, CJ; measured N, T x 1.5, C, chord spread 60 ms. **Must.** New exercise |
| **H-2** V7 and inversions | in each open key: V7 root position to I, V6/5 to I, V4/3 to I6, V4/2 to I6, in four parts, close position in the right hand over a left-hand bass; half notes at 90; L3, Classical; N T C H, exact notes. **Must** (Classical L3 has two steps). New exercise |
| **H-3** diminished 7th | vii dim 7 in root position and three inversions, each resolving to i or I; four parts; all open keys; half notes at 120; L5, Classical. **Must** (Classical L5 has one step, and it is an arpeggio). New exercise |
| **H-4** chords from figures | a generated 4-bar bass in half notes with figures 5/3, 6, 6/4 and 7; the learner plays the bass in the left hand and the chord above in the right, any correct spacing; half notes at 120; L5, Classical; graded as a rule: the right pitch classes over each bass, no parallel octaves with the bass counted. **Must.** New exercise (the first use of the `rule` type in Classical harmony) |
| **H-5** I-V-I | tonic triad in root position, V in first inversion (the top note stays), tonic; each hand, then right-hand chords over left-hand roots; C, then G, F, D minor; whole notes at 96; L0, CJ; N T C H. **Must** (Jazz Connecting L0 is empty; Classical L0 has only the full cadence). New exercise |
| **H-6** two chords over a bass | I-IV-I and I-V-I: right-hand triads in nearest position, left hand plays the root; C, G, F; half notes at 60; L1, CJ. **Must** (L1 has one step). New exercise |
| **H-7** diatonic turnaround | I-vi-ii-V (all diatonic 7ths) in shells, then in guide tones; left hand; then with roots in the left hand and guide tones in the right; keys of the level; half notes at 90; L3, Jazz. **Must** (form 3b and Level 3 comping need it; k-keys-1 at L6 already has VI7). Variation of k-cadlib-1 |

**Zeros and thin levels judged.** Connecting, Jazz, Level 0: not correct; H-5. Building, Classical, Levels 3 and 5: thin; H-2, H-3, H-4. Classical Connecting Levels 1, 3, 7: one step each; fixed by moves. Everything else in this area has more than it needs.

**Cells worth generating in the grid** (nice-to-have, no new definition needed: progression x voicing): guide tones and drop 2 through secondary dominants and through a ii-V to every degree.

---

## 7. B5. Where Classical and Jazz should really differ

| Topic | Classical | Jazz |
|---|---|---|
| Levels 0-2 | identical: triads, inversions, I-IV-V, smallest motion | identical, plus two- and three-note shells and the 7th-to-3rd rule |
| What a chord is read from | staff, then numerals and figures | symbol, then a chart |
| The unit | a cadence in four parts | a ii-V-I in a voicing type |
| Texture | three notes in the right hand over a bass; then four real parts | left hand alone (shells, rootless), then two hands |
| Doubling | allowed and required by part-writing | no doubled notes (your rule), except octaves in stride and locked hands |
| Chromatic chords | Neapolitan, augmented 6ths, by name and function | tritone substitutes, backdoor, altered dominants, by sound and by chord scale |
| Keys | 2 / 4 / 6 / 12 by level band | the same, and round the cycle as the default order |
| Rhythm | plain half notes until Level 8 | the Charleston appears inside Building from Level 2 (k-sharm-66); everything else rhythmic is Comping |
| Harris strand, fourths, upper structures | never | Levels 5-8 |
| The rule of the octave, figured bass | Levels 5-7 | never asked |

---

## 8. Parameter table for the engines: Harmony & voicings

| Parameter | L0 | L1 | L2 | L3 | L4 | L5 | L6 | L7 | L8 |
|---|---|---|---|---|---|---|---|---|---|
| Change rate, chords/s (target) | 0.4 | 0.5 | 0.6 | 0.75 | 0.9 | 1.0 | 1.2 | 1.33 | 1.5 |
| The same as half-note changes, quarter = | 48 | 60 | 72 | 90 | 108 | 120 | 144 | 160 | 180 |
| Notes in a voicing (typical) | 3 | 2-3 | 3-4 | 3-4 | 4 | 4 | 4-6 | 5-7 | 5-7 |
| Complexity c = 1 + 0.35 x (voices - 1) | 1.7 | 1.7 | 2.05 | 2.05 | 2.05 | 2.05 | 2.75 | 3.1 | 3.1 |
| Load at target / cap | 0.7 / 1.8 | 0.9 / 2.0 | 1.2 / 2.2 | 1.5 / 2.7 | 1.8 / 3.3 | 2.1 / 4.0 | 3.3 / 4.8 | 4.1 / 5.3 | 4.7 / 5.9 |
| Timing limit (1.5 x the level's) | 18 % | 18 % | 13.5 % | 13.5 % | 10.5 % | 10.5 % | 8 % | 8 % | 8 % |
| Notes of one chord within, ms | 60 | 60 | 45 | 45 | 35 | 35 | 30 | 30 | 30 |
| Keys required | 2 | 2 | 2 | 4 | 4 | 6 | 6 | 12 | 12 |
| Keys open (one level after Technique) | C | C, G, F | + D, A; Am, Dm | + B-flat, E-flat; Em, Gm | + flats and sharps to 4 | to 5; all by cycle | all | all | all |
| Display | staff | staff, symbol | + numeral | + figures (C) | + chart (J) | the same | + no display, by name | the same | engine picks |
| Voicing axis open (J) | - | 2-note shell | 3-note shell, guide tones | shells any degree | rootless | drop 2, fourths, altered | two hands, drop 3, So What | upper structures | planing |
| Hand split axis (yours: from L3) | - | - | - | 1+3, 2+2, 3+1 | the same | the same | the same | the same | the same |
| Harris strand, share of Harmony minutes | - | - | - | - | - | up to 1/3 | up to 1/3 | up to 1/3 | up to 1/3 |
| Axes in a take, maximum / required | 1 / 0 | 1 / 0 | 1 / 0 | 2 / 0 | 3 / 1 | 3 / 1 | 3 / 1 | 3 / 1 | 4 / 2 |

The load row confirms the targets are safe: chord work never comes near the level cap, which is why speed is the wrong thing to push here and keys are the right thing.

Engine roles: type `chords` (N T C H, exact notes); type `rule` only for H-4 and for "nearest inversion, your choice" variants (each voice moves by a step or stays; 85 % of moves); `tempo_role = climb`; `untimed_first = true` for every new voicing; `min_keys` as above with your faster pass in a related key; display is axis D1; the voicing is axis M4; the progression is the carrier. No exception.

---

## 9. Checks

**The rules run on three players.**

| Rule | Beginner (L1) | Middle (L4, Jazz) | Strong (L7, Jazz) |
|---|---|---|---|
| Opening tempo | cadences-1 in G after C is passed at 60: evidence 0.5 x 0.9, opens at half notes = 54, untimed take skipped | k-cadlib-6 (rootless, ii-V family) after shells are passed at 108: new voicing, transfer 0.6, opens at 63 after one untimed take | the grid cell "tritone ii-V x two hands" in D-flat after four other keys: transfer 0.9, opens at 144; your "faster pass in a related key" applies: one cold take |
| Step after a clean take | 54 > 60 (target) | 63 > 76 > 88 > 104 (20 % ceiling: chords are light) | 144 > 160 (target) |
| Measurement | one chord with a note missing out of 8: notes 23 of 24, **almost**: "Notes: the 5th of the F chord was missing in bar 3" | all notes right, the 13th of V arrived 80 ms after the rest (35 allowed, edge 52): **not**: "Together: the top note came 80 ms late in bar 2" | clean |
| Variation next | new key (F); nothing else | Charleston rhythm (one axis), then a new key | hand split 2+3 instead of 3+2, with the key chosen by the engine (two axes, both passed before) |
| Pass | 2 keys | 4 keys | 12 keys, of which 8 on one cold take each |

Sense check: the middle player's "not" is harsh for one late note, but it is what the rule says and what a teacher would stop for: a rolled voicing where a struck one was asked. The feedback line makes it fixable in one take.

**Other checks.**

- Every id cited exists in the inventory (script). New steps: H-1 to H-7.
- Equal depth: Building and Connecting have 2-4 rows at every level 0-8 in each track (the Jazz tables lean on the shared rows at Levels 0-3 and say so).
- No engine logic added. Data added: display, strand, corrected hands.
- Left hand in Improvisation: the right-hand lines found inside k-gig-1, -3, -5, k-ctx-7, -11, k-keys-12 are pointed to Improvisation as LINES; no left-hand role goes there.
- Copyright: "a standard's changes" means chords only; no step here needs a melody.
- Agrees with Round 1 (change rates, keys 2 / 4 / 6 / 12, complexity) and Round 2 (the arpeggiated k-sharm steps belong to Arpeggios).

**Collected for Part C.** (1) Building and Connecting are separate sub-areas, but in Jazz the grid shows they are two axes of one skill. (2) Classical "Harmony" here is keyboard harmony that only one board (LCM, as an option) asks for below the top levels, and always under a melody; as an area of its own it earns its place only through Solo piano and Harmonize a melody. (3) The Harris strand may deserve to be its own optional sub-area. (4) Theory (naming keys, chords, cadences) is assumed everywhere in this area and taught nowhere.

**Needs your data.** How many keys it takes before a new key passes on the first take (it sets the 2 / 4 / 6 / 12 ladder); whether learners reach the change rates at all, or stall on finding the chord (then the target should be time-to-first-chord, not rate); how many Jazz learners choose the Harris strand.

**Not checked this round.** Siskind, Harrison, Berklee (Santisi), Barry Harris workshop material; RCM's keyboard-harmony syllabus text; Trinity and ABRSM Practical Musicianship.

[Back to contents](#contents)


---

<a id="round-06"></a>

# Round 6 of 12: Comping (Jazz only)

Same frame, engines and marks: **(a)** source checked now, **(b)** known, not checked now, **(c)** my judgement. Your boundary: chords in rhythm BEHIND a melody or a soloist. The left hand comping under the player's own right hand is Solo piano (Round 7).

No exam board examines comping as such, and you said so yourself in section 13. This round is therefore mostly (c), ordered by two things that ARE fixed: the voicing ladder of Round 5 and the rhythm ladder of Round 4. Where a source exists I mark it.

---

## 0. In brief (for the phone)

1. **The area has no swing comping below Level 5.** Levels 2-4 hold bossa, montuno, gospel, pop and reggae; the first rootless Charleston on a standard is k-comp-17 at Level 5. The swing rhythm ladder exists, but in Solo piano (k-comp-9, k-comp-1, voicings-11), for the left hand under the player's own line. Comping needs the same ladder with a band and a soloist, from Level 2.
2. **Nothing in the area is what the name says: no step has a soloist.** Comping is answering someone. Three new rule-based steps add a soloist line and grade the one thing that defines the skill: the hits fall in the soloist's gaps.
3. **"With the drums" is a late step six times** (Levels 6-8). The band is the normal condition of this area, not an advanced one. It should be a variant of every step from Level 2, and one of the two cold takes must be with the band (Round 1).
4. **The k-tune steps are in reverse order of difficulty for their level.** Roots through a form at Level 6 is Level 2 work; guide tones and shells are Level 3; rootless Level 5; drop 2 Level 6.
5. **Styles are strands, not levels.** Swing is the core and is required at every level from 2. Bossa and samba, Afro-Cuban, gospel, pop and rock, and organ are strands: they count towards a level, none is required (your rule: nothing is locked by style). Organ has 9 of its 11 steps at Level 8 for no reason I can find; several are Level 4-5 material.
6. **55 of the 82 steps are tagged for both tracks, in an area that exists only in Jazz.** Either the tags are wrong or pop and gospel accompaniment is meant for Classical learners too. I treat it as a tag error here and raise the second reading in Part C.
7. **The Latin strand starts one level before its rhythm is taught.** Ponchando with the clave sits at Level 2; the clave is taught at Level 3 (Round 4, M-10). The strand moves up one level.
8. **Comping is rule-graded, like improvisation.** Section 2 lists nine comping rules that code can check reliably (hits per bar, anticipation, space, gaps, register, loudness below the soloist, variety, no roots with a bass player, every change sounded).
9. **6 NEW steps**: 5 must-have. The copyright rule bites here: every k-tune step is defined "through the head"; a head is a melody. They need no melody at all: they run on the form, and where a soloist is wanted the band plays a public-domain melody or a line assembled from your own Vocabulary licks.

---

## 1. The yardstick, such as it is

- Levine ends his book with Latin playing and then comping, after every voicing type (a, [contents](https://openlibrary.org/works/OL11300639W)): comping is the USE of voicings, last in the book and first on the bandstand. That is the dependency you already decided: a voicing is learned in Harmony before it is used here.
- Accompanying from chord symbols is examined from the first grade where it is examined at all. LCM's electronic keyboard exams have an accompanying test or a chord sequence test at every grade from 1: the examiner plays a melody and the candidate accompanies from chord symbols in a named style, at quarter = 72 at Grade 1 and 84-92 later; Grade 1 uses C, G, Am, Dm, G7, Grade 4 adds secondary dominants (E7, A7), Grade 6 diminished chords, Grade 7 slash chords and 7 flat 5 (a, [LCM 2026 technical work and sample tests](https://lcme.uwl.ac.uk/media/nndn54qs/electronic-keyboard-2026-technical-work-sample-tests.pdf)). LCM's piano Keyboard Harmony Test does the same with I and V at Grade 1 (a, Round 5). So an accompaniment with the band at Levels 1-2 is normal, not early.
- RSL's piano grades have a "chord voicings" group at every grade and a technical study from Grade 4 (a, the contents of its Grade 4 book as listed by booksellers). I could not open the studies themselves this round; that one of them is a comping study is (b).
- The standard comping rhythms taught first are the Charleston (beat 1 and the "and" of 2), its reverse, and anticipations of the next chord (b: Levine; McNeely; common practice). Your own voicings-11 lists exactly these, with "Red Garland".
- Swing ratio, anticipation, the clave and placement were given measurable definitions in Round 4.

---

## 2. How Comping is measured

Two types from Round 1, nothing new.

**Written pattern: type `groove`.** Notes (the voicing as written), timing against the BAND'S grid at the level's limit, continuity, note length (a stab is short, a pad is long: L-short, L-long from Round 3), chord together.

**Free comping: type `rule`.** The chart and the voicing type are given; the rhythm is the player's. Rules are axes of the variation engine (family R), at most one per group, 1 / 2 / 3 rules together by level band as for improvisation.

| Rule | What code checks | Opens |
|---|---|---|
| C-change | every chord of the chart is sounded at least once, on its beat or up to an 8th early | 2 |
| C-hits | at most n attacks per bar (n = 2, 3 or 4) | 3 |
| C-space | at least one full beat of rest in every bar; one empty bar in every four | 3 |
| C-antic | at least one chord in every two bars arrives an 8th early | 4 |
| C-noroot | with a bass player in the band: no chord root as the lowest note | 4 |
| C-register | every note inside a stated range (for example the top note between middle C and the C above); from Level 6: below the soloist's current register | 4 |
| C-soft | mean velocity at least 10 below the soloist's line; no chord above the mf band | 5 |
| C-vary | no one-bar rhythm more than twice running | 5 |
| C-gaps | at least 70 % of attacks begin while the soloist is holding or resting, not on the soloist's own attacks | 6 |

A rule is kept by the share of bars (or attacks) of Round 1: 80 / 80 / 85 / 90 % for Levels 0-1 / 2-3 / 4-5 / 6-8. The soloist for C-soft, C-register and C-gaps is a public-domain melody, or a line ASSEMBLED BY CODE from the app's own Vocabulary licks (context, section 15) with marked rests. Your rule "no melodies written by an AI" rules out a model-written line; a line assembled by fixed code from licks you already own is, in my reading, allowed. If it is not, the soloist is public-domain melodies only, and C-5 and C-6 still work.

**Band.** `tempo_role = band` with a floor per style (table in section 7). The click is replaced by drums and bass from the first take that is in time; "with the drums" is not a separate step. If the floor is far above what the learner's evidence supports, the engine eases the FORM (one hand, or long chords), not the groove (Round 1, 3.2).

---

## 3. B1. Comping, Levels 0-8

"Core" = swing and ballad, required. Other rows are strands. Tempo is the band's, with the target; density is low everywhere and is given in the parameter table.

| # | What is played | Type; gate | Band tempo | Proves; opens | Id |
|---|---|---|---|---|---|
| **Level 0** | nothing: correct zero. No chords in rhythm before chords (Building L0-1) | | | | |
| **Level 1** | not required | | | | |
| 1.1 | long chords with the band: two-note shells or triads, one per bar, on a two-chord vamp | groove; C-change | 80 > 100 | the first time the learner accompanies | NEW C-1 |
| 1.2 | roots only, one per bar, through a 12-bar blues with the band | groove | 80 > 100 | reads a chart in time | k-tune-1 (blues variant), moved from L6 |
| **Level 2** | | timing 9 % | | | |
| 2.1 core | the blues in two-note shells, in the Charleston rhythm | groove | 88 > 112 swing | the first comping rhythm over the first form | NEW C-2 |
| 2.2 core | roots through a 16- or 32-bar form | groove | 100 | the form is kept | k-tune-1 |
| 2.3 pop | left-hand root, right-hand triad; block chords in the pop rhythm | groove | 60 > 100 | | k-first-11, k-pop-1 |
| 2.4 gospel | IV/I over the tonic and the repeated plagal; I-IV and I-ii through the inversions; the minor plagal | groove | 60 > 90 | | k-gospel-1, k-gospel-2, k-gospel-3, k-gospel-4 |
| **Level 3** | | | | | |
| 3.1 core | guide tones (3rd and 7th), then shells, through a form | groove | 100 > 120 | the changes in the smallest voicing | k-tune-2, k-tune-3, moved from L6 |
| 3.2 core | Charleston, reverse Charleston and one anticipation a line, on ii-V-I and the blues, shells in two hands | groove | 100 > 120 swing | the three basic rhythms | NEW C-3 |
| 3.3 core | free rhythm, shells: every change sounded, at most 3 attacks a bar, a beat of rest in every bar | rule: C-change, C-hits | 100 > 120 | the first free comping | NEW C-4 |
| 3.4 bossa | the basic bossa figure with shells | groove | 100 > 120 straight | | k-brazil-2, moved from L2 |
| 3.5 Afro-Cuban | ponchando on one chord, clave 2-3 and 3-2 | groove | 70 > 90 | | k-montuno-1, k-montuno-2, moved from L2 |
| 3.6 pop, gospel | the pop ballad; IV/V and the sus that falls to the 3rd | groove | 56 > 84; 60 > 96 | | k-pop-3, k-gospel-6 |
| **Level 4** | | timing 7 % | | | |
| 4.1 core | free rhythm with shells or guide tones plus one colour: + an anticipation every two bars; no roots at the bottom | rule: C-antic, C-noroot | 112 > 132 | | C-4 (two-rule variant) |
| 4.2 core | long pads when another chord instrument plays | groove; L-long | 110 > 150 | knowing when to play less | k-brazil-9 (it is a bossa step, but the skill is general) |
| 4.3 bossa | the bossa-clave comp, 3-2 and 2-3, rootless; anticipated changes | groove | 100 > 130 | | k-brazil-3, k-brazil-4, k-brazil-6, moved from L3 (rootless opens at L4) |
| 4.4 Afro-Cuban | the montuno figure on one chord; I-IV-V-IV, clave 2-3; cha-cha block chords; ponchando over ii-V-I; the montuno line in the left hand | groove | 80 > 100 | | k-montuno-3, -4, -13, -40, moved from L3; k-montuno-12, moved from L7 |
| 4.5 pop, gospel | reggae; rock; flat-III7 to III7 into IV; 1-6-2-5 with an altered VI7; bolero | groove | by style | | k-pop-5; k-pop-4, moved from L3 with a lower target; k-gospel-7, k-gospel-8; k-montuno-20 |
| **Level 5** | | | | | |
| 5.1 core | rootless A and B through a standard's changes: Charleston and reverse | groove | 112 > 140 swing | THE comping voicing in THE comping rhythm | k-comp-17; k-tune-4, moved from L7 |
| 5.2 core | upbeat comping: the "and" of 2 and the "and" of 4 | groove | 100 > 160 | | k-harrisline-8 |
| 5.3 core | free rhythm, rootless: softer than the soloist; no bar's rhythm more than twice | rule: C-soft, C-vary | 120 > 140 | comping as accompaniment | C-4 (soloist variant) |
| 5.4 bossa, samba | vary the bossa figures; 6/9 and fourth voicings; samba | groove | 110 > 150; samba 60 > 80 | | k-brazil-8, moved from L4; k-brazil-7; k-brazil-11 |
| 5.5 Afro-Cuban | I-IV-V-IV, clave 3-2; the left hand doubles the line; cha-cha in octaves | groove | 90 > 120 | | k-montuno-5, -6, -14, moved from L4 |
| 5.6 gospel | walk-ups; IV to sharp-iv diminished to I/5; VI7sus to flat-VI7 to II7 to V7 | groove | 60 > 110 | | k-gospel-5, k-gospel-9, k-gospel-10 |
| 5.7 organ | organ blues with a held pad; held pads: the common-tone ladder, the 3rd on top, the plagal pad, one note held through the changes | groove; L-long | 70 > 130; ballads 50 > 72 | | k-organ-1; k-organ-6, -7, -9, -10, moved from L8 |
| **Level 6** | | timing 5.5 % | | | |
| 6.1 core | two-hand voicings A and B in the comping rhythms | groove | 120 > 150 | | k-comp-10, moved from L7 (two-hand voicings open at L6) |
| 6.2 core | drop 2 through a form; drop 2 in the Charleston | groove | 100 > 140 | | k-tune-5, moved from L7; k-comp-18, moved from L5 (drop 2 comping follows drop 2 connecting) |
| 6.3 core | only the off-beats | groove | 100 > 160 | | k-harrisline-9 |
| 6.4 core | behind a soloist: answer in the gaps | rule: C-gaps + one of C-soft, C-register | 120 > 160 | comping as conversation | NEW C-5 |
| 6.5 ballad | right-hand four-note voicings over the root | groove; L-long | 44 > 66 | | k-gig-4 |
| 6.6 modal | comping over a pedal | groove or rule | 70 > 120 | | k-reharm-5 |
| 6.7 strands | samba with chords a 16th early; montuno on ii-V and over four bars; anticipated changes; cha-cha hands together; gospel grace notes; organ stabs over a walking left hand, slides | groove | by style | | k-brazil-12; k-montuno-8, -9; k-montuno-7, -15, moved from L5; k-gospel-11; k-organ-2, k-organ-8, k-organ-11 |
| **Level 7** | | | | | |
| 7.1 core | a turnaround and a jazz blues with substitutions | groove | 100 > 160 | | k-sharm-30, moved from L8 |
| 7.2 core | behind a soloist at speed: three rules, and the register follows the soloist | rule: C-gaps, C-vary, C-register | 160 > 200 | | C-5 (three-rule variant) |
| 7.3 ballad | left-hand tenths with right-hand four notes; a whole ballad chart in two hands | groove | 44 > 66 | | k-gig-6, k-gig-8 |
| 7.4 gospel | the gospel 12/8 | groove | 50 > 72 | | k-gospel-13 (k-gospel-14 is its band variant) |
| 7.5 Afro-Cuban | songo; the montuno with clave and tumbao; mambo tempo | groove | 110 > 186 | | k-montuno-10, -11, -17 |
| 7.6 organ | a pad with a moving inner voice; minor blues, walk and pad; thin and full under a soloist | groove | 70 > 140 | | k-organ-3; k-organ-4, k-organ-5, moved from L8 |
| **Level 8** | | | | | |
| 8.1 core | an unseen 32-bar chart behind a soloist, the style named: all rules of Levels 3-7 available, three in force | rule | 140 > 220, or a ballad at 56 | the whole skill, cold | NEW C-6 |
| 8.2 core | ballad comping in two hands | groove; L-long | 44 > 72 | | k-ctx-13 |
| 8.3 core | side-slip comping on a Dorian vamp; comping with pair triads | groove | 80 > 140 | | k-reharm-21, k-tpair-12 |
| 8.4 Afro-Cuban | mambo at tempo | groove | 160 > 196 | | k-montuno-18 |
| 8.5 core | fast swing: sparse two-hand comping | rule: C-hits 2, C-space | 200 > 240 | at speed, less | k-comp-10 (fast variant) |

"With the drums" steps folded into their plain steps as the band variant: k-brazil-13, k-brazil-14, k-montuno-16, k-gospel-14. Duplicate folded: accomp-6 ("Latin: bossa nova and montuno") into k-brazil-2 and k-montuno-3. Moved out of the area: k-reharm-7 (its own title says Solo piano), and the walking left hands of k-organ-2 and k-organ-4 give their evidence to Solo piano > Bass.

---

## 4. B2. What a player must show to move up

At each level: three steps passed, at least ONE of them core, at least one cold take with the band, in the level's number of keys.

| To leave | Show |
|---|---|
| Level 1 (optional) | a chord on every bar of a vamp with the band |
| Level 2 | the blues in shells in the Charleston; roots through a 32-bar form without losing the form |
| Level 3 | guide tones or shells through a form; the three basic rhythms; a first free take that keeps two rules |
| Level 4 | free comping with an anticipation and no roots; one strand groove (bossa, montuno, pop or gospel), 4 keys |
| Level 5 | rootless A and B through a standard in the Charleston; a free take softer than the soloist, 6 keys |
| Level 6 | two-hand voicings in rhythm; a take that answers in the soloist's gaps, 6 keys |
| Level 7 | a blues with substitutions; three rules at 160 or more; a ballad, 12 keys |
| Level 8 | an unseen chart behind a soloist; a ballad in two hands; fast swing, sparse |

---

## 5. B3. Audit of the inventory (Comping)

### 5.1 Wrong level

| Id | Today | Should be | Why |
|---|---|---|---|
| k-tune-1 | L6 | L1 (blues), L2 | one root per bar is the first thing anyone does with a chart |
| k-tune-2, k-tune-3 | L6 | L3 | guide tones and shells are Level 2 voicings (Round 5) |
| k-tune-4 | L7 | L5 | rootless opens at L4 in Building, L4 in Connecting |
| k-tune-5 | L7 | L6 | drop 2: Building L5, Connecting L5 |
| k-comp-10 | L7 | L6 | two-hand voicings open at L6 |
| k-comp-18 | L5 | L6 | comping in drop 2 in the same level drop 2 is first built |
| k-brazil-2; k-montuno-1, -2 | L2 | L3 | syncopated figures before any syncopation is taught; the clave is Level 3 (Round 4) |
| k-brazil-3, -4, -6 | L3 | L4 | they use rootless voicings |
| k-montuno-3, -4, -13, -40 | L3 | L4 | one level after ponchando |
| k-montuno-5, -6, -14; k-montuno-7, -15 | L4; L5 | L5; L6 | the strand shifts up one level as a whole |
| k-montuno-12 | L7 | L4 | ponchando is the SIMPLEST Afro-Cuban comp; on ii-V-I it is still simple |
| k-brazil-8 | L4 | L5 | varying a figure follows playing it |
| k-pop-4 | L3 at 4.4 notes/s | L4 at 3.3 | over the level cap by 60 % |
| k-pop-2 | L2 at 3.3 | L2 at 2.2, or L3 | over the cap by 50 % |
| k-organ-6, -7, -9, -10 | L8 | L5 | a held pad on common tones is easy to play; the difficulty named in the titles is holding it |
| k-organ-4, -5 | L8 | L7 | |
| k-sharm-30 | L8 | L7 | substitutions open at L6 in Connecting |
| k-gospel-14, k-brazil-13, -14, k-montuno-16 | L6-8 | variants of their plain steps | the band is not an advanced condition |

### 5.2 Wrong area, track, duplicates

| Id | Issue | Proposal |
|---|---|---|
| k-reharm-7 | "Solo piano: walking bass, 10ths, two-feel" | Solo piano |
| k-organ-2, k-organ-4, k-brazil-5 | the left hand walks or plays the surdo: a bass role | stay here as steps; left-hand evidence goes to Solo piano > Bass |
| 55 steps tagged CJ (all k-brazil, k-gospel, k-montuno, k-organ, accomp-6) | the area is Jazz only | tag J; see Part C for the alternative |
| accomp-6 | bossa and montuno in one step | absorbed by k-brazil-2 and k-montuno-3 |
| k-comp-18, k-comp-17 | tagged left hand; drop 2 is two hands, and comping behind a soloist is normally two hands | relabel; the left-hand-only forms belong to Solo piano |
| k-gospel-1 to -4 | chord connections, plain half notes | they are Connecting chords in gospel colour; keep them here only with a rhythm, or move them to Harmony |
| k-tune-1 to -5 "through the head" | a head is a melody; 33 variants each means 33 tunes | rename them "through the form": comping needs the changes, not the melody; a soloist, where wanted, is a public-domain melody or assembled licks (section 2) |

### 5.3 Too much, too little

- Too much: Organ at Level 8 (9 steps); Afro-Cuban overall (21 steps against 6 swing steps).
- Too little: swing, the core of the area: 6 steps in all (k-comp-10, -17, -18, k-harrisline-8, -9, k-sharm-30), none below Level 5.
- Nothing with a soloist. Nothing unseen. Nothing free (the free step, k-comp-7, is in Solo piano).

### 5.4 Tempo

Density is never the problem here (0.4-2.5 events/second). The three steps over the cap are k-pop-2, k-pop-4 and k-montuno-20 (3.0 at L4, legal only as a figure in one hand position). The real tempo fault is conceptual: a groove has a floor. A bossa at 80 or a montuno at 70 is not an easier version, it is a different and harder task. Floors are in the parameter table.

---

## 6. B4. Gaps: new steps

| NEW | Definition |
|---|---|
| **C-1** long chords with the band | chart: a two-chord vamp (Dm7 / G7, or the library's two-chord Dorian vamp), 8 bars; the learner plays one chord per bar as a two-note shell or triad, right hand, then two hands (left hand root only if the band has no bass); band 80 > 100; L1, not required; type groove; gate C-change, timing 12 % on beat 1. Nice (**must** if you want Level 1 learners to accompany at all). New exercise |
| **C-2** blues in shells, Charleston | chart: 12-bar blues in F, B-flat, C; voicing: 3rd and 7th of each chord, right hand or split between the hands; rhythm: beat 1 and the "and" of 2, written; band swing 88 > 112; L2; type groove: N, T 9 % against the band, L-short on the second hit. **Must** (the core has nothing at Levels 2-4). New exercise |
| **C-3** the three rhythms | chart: ii-V-I (4 bars) and a blues; shells in two hands (left 1-7 or 3-7, right the remaining guide tone and one colour from L4); line 1 Charleston, line 2 reverse Charleston ("and" of 1, beat 3), line 3 with each chord an 8th early; band swing 100 > 120; L3; type groove. **Must.** New exercise (the two-hand counterpart of voicings-11) |
| **C-4** free comping by rule | chart: a blues or an 8-bar ii-V-I form; voicing type named (shells at L3, shells plus one at L4, rootless at L5); rhythm free; rules in force: L3 C-change + C-hits 3; L4 + C-antic or C-noroot; L5, with a soloist line (section 2): C-soft or C-vary; band swing 100 > 140; type rule; kept in 80 / 85 % of bars. **Must.** New exercise (the two-hand counterpart of k-comp-7) |
| **C-5** in the gaps | chart: a 12- or 16-bar form; the band includes a soloist line (section 2) that plays about two bars and rests one or two beats, irregularly; voicing: two-hand or rootless; rules: C-gaps (70 % of attacks outside the soloist's attacks) + one of C-soft, C-register at L6; three rules and register tracking at L7; band 120 > 200; type rule. **Must** (this is the area's definition). New exercise |
| **C-6** unseen chart | a fresh 32-bar chart each take from the level's progressions (Round 5 grid), style named (swing, ballad, bossa); a soloist line (section 2); three rules chosen by the engine from section 2; judged like reading: 8 fresh charts in 3 sessions, 6 clean; L8 (an easier 12-bar form may open at L5 as "quick chart"). **Must.** New exercise |

**Zeros judged.** Level 0: correct. Level 1: not required, one or two optional steps (C-1, a blues in roots). No other zeros; the thin part is the swing core at Levels 2-4, filled by C-2, C-3, C-4 and the moved k-tune steps.

---

## 7. B5 and the area's parameter table

**Classical and Jazz.** Comping exists in Jazz only. What a Classical learner needs that resembles it (accompanying from chord symbols, as LCM and RCM keyboard harmony ask) is Solo piano > Harmonize a melody and Left-hand harmony. Whether the pop and gospel accompaniment steps here should be offered to Classical learners is a map question for Part C.

| Parameter | L0 | L1 | L2 | L3 | L4 | L5 | L6 | L7 | L8 |
|---|---|---|---|---|---|---|---|---|---|
| Required | no | no | yes | yes | yes | yes | yes | yes | yes |
| Core swing tempo, target (floor 80) | - | 100 | 112 | 120 | 132 | 140 | 160 | 200 | 220-240 |
| Ballad (floor 44) | - | - | - | - | - | - | 66 | 66 | 56-72 |
| Voicing in the core (from Round 5) | - | 2-note shell, triad | 3rd + 7th | shells, guide tones | + one colour | rootless A / B | two hands, drop 2 | + substitutions | any, engine's choice |
| Rhythm in the core (from Round 4) | - | one per bar | Charleston | + reverse, anticipation | free, 2 rules | upbeats; free with soloist | off-beats; gaps | 3 rules | unseen; fast and sparse |
| Rules together | - | - | - | 2 (C-change + 1) | 2 | 2 | 2 | 3 | 3 |
| Rule kept, % of bars | - | - | 80 | 80 | 85 | 85 | 90 | 90 | 90 |
| Timing against the band | - | 12 % | 9 % | 9 % | 7 % | 7 % | 5.5 % | 5.5 % | 5.5 % |
| Stab at most / pad at least (share of written length) | - | - | 50 / 90 | 50 / 90 | 50 / 90 | 50 / 90 | 45 / 95 | 45 / 95 | 45 / 95 |
| Keys required | - | - | 2 | 4 | 4 | 6 | 6 | 12 | 12 |
| Core steps needed among the three | - | - | 1 | 1 | 1 | 1 | 2 | 2 | 2 |
| Cold takes with the band | - | - | 1 of 2 | 1 of 2 | 1 of 2 | 1 of 2 | 1 of 2 | 2 of 2 | 2 of 2 |
| Typical density, chords/s; load against cap | - | 0.4; 0.7 / 2.0 | 0.9; 1.5 / 2.2 | 1.0; 1.7 / 2.7 | 1.2; 2.5 / 3.3 | 1.3; 2.7 / 4.0 | 1.5; 4.1 / 4.8 | 1.7; 4.7 / 5.3 | 1.8; 5.0 / 5.9 |

**Style floors and targets (quarter note), data per step:** swing 80, 100-220; ballad 44, 56-72; bossa 100, 120-150; samba (in 2) 60, 80-100; son montuno 70, 90-130; cha-cha 90, 110-128; mambo 140, 180-200; bolero 56, 70-90; gospel 4/4 60, 80-110; gospel 12/8 44, 56-72; pop ballad 56, 70-84; rock 90, 110-132; reggae 60, 76-96; organ blues 70, 100-140. All (c), from common practice; they are the first thing a jazz teacher on your side should correct.

Engine roles: types `groove` and `rule`; `tempo_role = band`; `untimed_first = false`; `strand` on every step (core, bossa-samba, afro-cuban, gospel, pop-rock, organ); axes: voicing (M4), comping rhythm (M6), register (E9), loudness (E1), the nine rules (R); `min_keys` 2 / 4 / 6 / 12. No exception.

---

## 8. Checks

**The rules run on three players** (Comping does not exist at Level 1, so the beginner here is at Level 2).

| Rule | Level 2 | Level 4 | Level 7 |
|---|---|---|---|
| Opening tempo | C-2: evidence from shells in Connecting at half notes = 72 gives 0.7 of target; band floor 80, target 112: opens at 88 with the band; no untimed take (band material) | k-brazil-3 after the basic figure at 120: opens at 104, above the bossa floor of 100 | C-5 three-rule variant after C-5 at 160: opens at 160 |
| After a clean take | 88 > 100 > 112 | 104 > 120 | 160 > 176; no upper limit is NOT applied here: the pass target is 200 |
| After a miss | second hit late by 14 % (9 allowed, edge 13.5): **not**; notes were right, so timing-only: tempo HOLDS, feedback "Timing: the 'and' of 2 came 14 % late against the band" | voicing wrong in 2 of 8 bars: 75 % of notes: one mark down to 100 = the floor; a third miss triggers the easier form (shells instead of rootless), not a slower bossa | C-gaps kept in 62 % of attacks, 70 needed with 90 % of bars: **almost**; "Gaps: 62 % of your chords fell in the soloist's rests, 70 needed" |
| Variation next | new key (B-flat) | 2-3 clave instead of 3-2 | register rule added |
| Pass | 2 keys, one cold take with the band | 4 keys | 12 keys, both cold takes with the band |

Sense check: the Level 4 result shows why the floor matters. Without it the engine would have slowed the bossa to 92 and 84, which no one plays and which is harder to feel.

**Other checks.**

- Every id cited exists in the inventory (script). New steps: C-1 to C-6.
- Equal depth: 5-7 rows at each of Levels 2-8, of which 2-5 are core; Level 1 has two optional rows; Level 0 is a judged zero.
- No engine logic added: the nine rules are axes of family R; the soloist is part of the band data (never a model-written melody).
- Left hand: no left-hand ROLE is placed in Improvisation; left-hand-only comping stays in Solo piano.
- Copyright: no step here needs a tune's melody; k-tune steps are flagged.
- Agrees with Round 4 (clave at L3, anticipation at L3, swing windows) and Round 5 (voicing ladder; drop 2 at L5-6; two hands at L6). One consequence for Round 5: the gospel connections k-gospel-1 to -4 may belong there.

**Collected for Part C.** (1) Comping and Solo piano > Left-hand harmony hold the same rhythm ladder twice, split by "who is the melody": worth merging or cross-crediting. (2) Style strands cut across Comping, Bass and Left-hand harmony; a learner who wants "bossa" has to collect it from three places. (3) Accompanying for Classical learners has no home.

**Needs your data.** Whether learners keep C-gaps by listening or by counting (compare with a soloist whose rests are irregular); the real floors (the tempo below which clean-take rates fall again); how many learners touch each strand.

**Not checked.** McNeely, Galper, Mauleón and other comping and Latin texts; the content of RSL's technical studies; ABRSM Jazz Piano's treatment of left-hand comping in its tunes.

[Back to contents](#contents)


---

<a id="round-07"></a>

# Round 7 of 12: Solo piano (Bass, Left-hand harmony, Harmonize a melody, Chord melody)

Same frame, engines and marks: **(a)** source checked now, **(b)** known, not checked now, **(c)** my judgement. Your boundary: one player supplies everything. By your rule of section 14, every left-hand role other than doubling or playing the improvised line belongs here.

The area has 226 steps and 1,067 variants. As in Round 5, I audit by family and place steps by rule.

---

## 0. In brief (for the phone)

1. **A Solo piano step is three choices, not one thing:** what the left hand does (its ROLE), which chords (the CONTENT, from Round 5), and what the right hand does on top (the LAYER). The inventory already works this way without saying so: k-tex-28, -29, -30 are one bass role under three right-hand layers. Section 2 gives the three ladders; a step opens at the highest of its three levels. That one rule places about 150 of the 226 steps.
2. **The most common jazz piano texture is missing until Level 7.** Left-hand shells held, right hand improvising: that is how a jazz pianist plays from the first month, and by your boundary it is Solo piano. Today it appears at Level 7 (voicings-17) and Level 8 (k-solo-11, k-solo-12). It should start at Level 3. One new step and two moves fix it.
3. **More than half the area's variants hang on tunes.** 18 steps titled "under the melody", "through the head" or "reharm" carry 581 of the 1,067 variants. If every one of those melodies is public domain, nothing changes. If not, they break your copyright rule and the whole of Chord melody at Levels 7-8 rests on them. I cannot see which from the export.
4. **Harmonize a melody is the best-built ladder in the app**, and one outside source now confirms it (a): LCM's piano Keyboard Harmony Test runs I and V at Grade 1, I-IV-V at Grade 3, minor keys at Grade 6, the candidate's own choice of chords at Grade 8. Your ladder matches it level for level and goes further. Three repairs: it runs to a Level 9 that does not exist (8 steps); its tempo is flat; and it should begin, as LCM does, with the APP playing the melody.
5. **Chord melody starts at Level 5 and should start at Level 3**, with triads under a melody (k-harm-13, moved down). Levels 0-2 are a correct zero.
6. **Tenths.** Twelve steps need a struck tenth in the left hand, one of them at Level 2. Many adult hands cannot reach one, and no measure sees the strain. Every such step needs a rolled or reduced form, and no level may require the struck form.
7. **Classical has one step per level in Bass and in Left-hand harmony.** That is enough once the engine generates cells (pattern x progression x right-hand layer); it is not enough as a list. In Classical the two sub-areas are one skill (accompaniment patterns); I keep your map and note it for Part C.
8. **Stride is set a level or two early for its real load**, and "up to tempo" (accomp-17, 140) is still far below how stride is played. By the load rule, single-bass stride fits 80 at Level 4 and about 144 at Level 8.
9. **3 NEW steps, 2 must-have.** The area has the material; it lacks order, a melody pool it is allowed to use, and the improvising layer.

---

## 1. The yardstick

- **LCM piano, Keyboard Harmony Test, 2026** (a, [sample tests](https://lcme.uwl.ac.uk/media/gplj3uwq/lcme-piano-2026-keyboard-harmony-tests-sample-tests.pdf)). Grades 1-3: the examiner plays the melody; the candidate plays the named chords, root in the left hand and triad in the right; I and V in C and G, then D, then I, IV, V in five major keys over 8 bars. Grades 4-5: the candidate plays an unseen melody in the right hand with left-hand chords; up to seven major keys. Grades 6-7: minor keys, then keys to three sharps and flats; the candidate accompanies with inversions and a figuration. Grade 8: the candidate chooses the chords from I, ii, IV, V (major) or i, iv, V, VI (minor). Pulse about 70 to Grade 5 and about 110 after.
- **LCM electronic keyboard, 2026** (a, [technical work and sample tests](https://lcme.uwl.ac.uk/media/nndn54qs/electronic-keyboard-2026-technical-work-sample-tests.pdf)): from Grade 1 the candidate accompanies a melody from chord symbols; secondary dominants appear at Grade 4, diminished chords at Grade 6, slash chords at Grade 7.
- **RCM** examines keyboard harmony only at Levels 9, 10 and ARCT: a progression under a given melody, an accompaniment from chord symbols (a, Round 5).
- **Levine** puts stride and Bud Powell voicings, then block chords, near the end of his book, after every left-hand voicing (a, [contents](https://openlibrary.org/works/OL11300639W)).
- **Your own library** (context, section 15) is a yardstick for classical left-hand patterns: Clementi's Sonatina in C at Level 2 (broken-chord and Alberti figures), the Level 3 minuets (a bass line under a melody), Chopin's E minor Prelude at Level 5 (repeated chords), the Joplin rags at Levels 5-8 (march bass, the root of stride).
- Not found: any graded source for walking bass or stride at the piano by level. Those ladders are (c), bounded by the load rule of Round 1.

---

## 2. The three ladders

### 2.1 Left-hand roles and the level each opens

| Level | Jazz: bass roles | Jazz: harmony roles | Classical: patterns |
|---|---|---|---|
| 0 | single low notes, one a bar | - | a single bass note or an open 5th, held |
| 1 | roots and 5ths in half notes ("in 2") | two-note shell held (root + 3rd, root + 7th); one chord in several places | block triads; a bass line in quarters |
| 2 | in 2 with one approach note; bossa and bolero bass | shell 3rd + 7th; shells 1-3-7; shells in the Charleston | waltz bass; Alberti bass in 8ths; drum bass (repeated 8ths) |
| 3 | walking in quarters: roots, 5ths, one approach; boogie pattern | Charleston on other beats, lead-ins, anticipations; shell stride (bass note, then shell, inside an octave) | Alberti through a cadence; march bass (bass note, chord) |
| 4 | walking through a blues; boogie walking line | stride with a single bass, slow; two-bar comping patterns; shells 1-7-10 ROLLED | waltz bass through the circle; broken-octave bass; repeated chords |
| 5 | walking through ii-V-I and rhythm changes; walking BY RULE; samba | rootless A and B in comping rhythms; free comping by rule; stride at 100; jazz waltz | broken chords 1-5-8-5; a two-voice left hand (chorale) |
| 6 | walking through a minor blues and substitutions | drop 2 and altered voicings in the left hand; stride with octave bass | Alberti in 16ths; nocturne left hand with pedal |
| 7 | walking by rule, three rules, 12 keys; walking tenths (rolled form allowed) | stride with tenths or its reduced form; ballad left hand | wide arpeggiated left hand 1-5-10-5 or 1-5-8-5 |
| 8 | walking at 200 under a right hand | stride on standards; stride ballad; comping while soloing at tempo | patterns over chromatic harmony (Neapolitan, augmented 6th) |

### 2.2 The right-hand layer (data field `ladder`, not new steps)

| Layer | Right hand | Opens, relative to the role's level | Measured as |
|---|---|---|---|
| R0 | silent: left hand alone | same level | the role's own type |
| R1 | one long note a chord (a guide tone, or the root) | same level | notes, timing |
| R2 | guide tones or block chords in a written rhythm | same level | groove |
| R3 | a short written line | +1 | line |
| R4 | a melody (public domain or a library piece) | +1 | line, with balance from the level where Round 3 opens it |
| R5 | an improvised line under Improvisation's rules | +1, and never below Level 3 | rule (right hand) + the role's type (left hand) |

R5 is where your boundary bites. The left hand's role is graded here and the take counts here. The right hand's rules are Improvisation's axes, used as data; the take gives Improvisation tempo evidence only.

### 2.3 The rule

**Step = role x content x layer.** It opens at the highest of: the role's level (2.1), the content's level (Round 5's voicing and progression ladders), the layer's level (2.2). Chord melody adds one level to the voicing's level, because the melody note chooses the inversion. Keys are the level's requirement (2 / 4 / 6 / 12). Band tempo comes from Round 6's table with its floors.

---

## 3. Solo piano > Bass

### B1. Bass, Jazz

| # | What is played (left hand; band = drums, and the app's chords from R0) | Band tempo, start > target | Proves; opens | Id |
|---|---|---|---|---|
| **L0** | single low notes, one a bar, in the bass register | 60 > 80 | finds the register | k-lh-1 |
| **L1** | roots and 5ths in half notes | 80 > 100 | "in 2" | k-lh-19 |
| | the same under one guide tone a chord, then guide tones in rhythm | 80 > 100 | layers R1, R2 | k-tex-28, k-tex-29 |
| **L2** | in 2 with an approach note into each new root | 88 > 112 | the first bass-line idea | accomp-2 (two-feel variant) |
| | in 2 under a short line; a melody over bass notes | 88 > 110 | R3, R4 | k-tex-30, k-tex-1 |
| | strands: bossa (root on 1, 5th on 3); bolero | 70 > 90 | | k-brazil-1, k-montuno-19 |
| **L3** | walking in quarters: root, 5th, approach | 92 > 112 | four to the bar | accomp-2, moved from L2 |
| | boogie-woogie left hand | 80 > 100 | | accomp-5 |
| **L4** | walking under a soul-jazz blues | 100 > 126 | a whole form | k-souljazz-3 |
| | boogie: the 5-6 shuffle, the walking line | 80 > 120 | | k-nola-6, k-nola-7 |
| | pop left-hand patterns | 60 > 75 | | accomp-7 |
| **L5** | walking through ii-V-I and rhythm changes; the ii-V family | 112 > 144 | changes every two beats | accomp-8, k-cadlib-7 |
| | walking BY RULE over a blues, two rules | 112 > 144 | the line is the player's | NEW S-2 |
| | strands: samba surdo; boogie in broken octaves | 60 > 80; 80 > 120 | | k-brazil-10, k-nola-8 |
| **L6** | walking under a minor blues | 120 > 160 | | k-souljazz-6 |
| | walking through substitutes and borrowed approaches | 120 > 160 | | k-cadlib-13, moved from L8 |
| | walking by rule, three rules, through a 32-bar form | 120 > 160 | | S-2 (three-rule variant) |
| **L7** | walking by rule in 12 keys, under R2 (guide tones in rhythm) | 144 > 176 | bass and comp from one player | S-2 + layer R2 (fills today's zero) |
| | walking tenths, or roots with the 10th rolled | 80 > 120 | | k-lh-10, moved from L6 |
| **L8** | walking at speed under a right-hand line (R3, then R5) | 160 > 200 | | S-2 + layers R3, R5 |
| | walking and stride with tenths through longer progressions | 100 > 144 | | k-cadlib-19 |

### B1. Bass, Classical

One existing step per level; rows two and three at each level are generated cells, not new steps.

| Level | Pattern (existing step) | Speed, notes/s (target) | Cell 2: under right-hand chords | Cell 3: from a library piece |
|---|---|---|---|---|
| 0 | bass line in quarters I-IV-V-I (accomp-21) | 1.5 | under H-5's right-hand chords | the left hand of a Level 0 piece alone |
| 1 | the same with the cadential 6/4, more keys (accomp-22) | 1.7 | under cadences-1 | the bass of a Level 1 minuet |
| 2 | drum bass in 8ths (accomp-23) | 2.2 | under cadences-11, cadences-8 | the bass of Petzold's Minuet in G |
| 3 | drum bass: the circle and ii6 (accomp-24) | 2.7 | under cadences-2 | the bass of a Level 3 minuet or polonaise |
| 4 | broken-octave bass in 8ths (accomp-25) | 2.8 | under cadences-4, cadences-6 | the bass of a chorale |
| 5 | broken octaves: the circle and V/V (accomp-26) | 3.4 | under cadences-15 | the bass of a Level 5 bourrée |
| 6 | broken octaves through chromatic chords (accomp-27) | 4.1 | under cadences-16 | the bass of a Level 6 sonata movement |
| 7 | broken octaves in 16ths (accomp-28) | 4.5 | under cadences-12 | the left hand of a Level 7 gigue |
| 8 | broken octaves in 16ths: the rule of the octave (accomp-29) | 5.0 | under cadences-13 | the Pathétique's first-movement tremolo bass |

Targets are 0.85 x the level's scale speed (drum bass keeps the full speed: repeated notes are light). Today each is set at exactly the scale speed, which for a rocking or leaping left hand alone is 10-20 % over the load cap.

### B2. Bass: what a player must show to move up

| To leave | Jazz | Classical |
|---|---|---|
| L0 | a low note on every bar with the band | a bass line in quarters in C |
| L1 | roots and 5ths in 2 through a blues | the same in 2 keys under right-hand chords |
| L2 | in 2 with approach notes; a melody over bass notes | drum bass even at 2.2 notes/s |
| L3 | a walking blues in quarters, 4 keys | drum bass through a cadence, 4 keys |
| L4 | a walking line through a whole form with the band | broken octaves in 8ths, 4 keys |
| L5 | walking through ii-V-I; a rule-kept line of one's own, 6 keys | broken octaves under a cadence, 6 keys |
| L6 | walking by three rules through 32 bars | the same through chromatic chords |
| L7 | walking by rule under guide tones, 12 keys | broken octaves in 16ths, 12 keys |
| L8 | walking at 200 under a line | the rule of the octave over a 16th bass |

---

## 4. Solo piano > Left-hand harmony

### B1. Left-hand harmony, Jazz

| # | Role x layer | Band tempo | Proves; opens | Id |
|---|---|---|---|---|
| **L0** | correct zero: no chord in the left hand before Building L1. The held 5th of the Classical table is offered | | | |
| **L1** | two-note shell (root + 3rd), held; one chord in six places | 60 > 100 | | k-lh-3, k-lh-2 |
| **L2** | shell 3rd + 7th; shells 1-3-7 | 60 > 112 | | k-lh-4, k-lh-5 |
| | shells in the Charleston; the Charleston in guide tones I7-IV7 | 88 > 112 | first rhythm | k-comp-9 (absorbs voicings-11's first variant), k-souljazz-1 |
| | two-note shells under one guide tone, then guide tones in rhythm | 60 > 100 | R1, R2 | k-tex-31, k-tex-32 |
| **L3** | Charleston on 3; lead-ins; reverse and anticipations | 100 > 120 | the rhythm ladder of Round 4 | k-comp-1, k-comp-2, voicings-11 |
| | shell stride; the bass walks on 3 | 66 > 108 | first leap | k-lh-8, k-nola-5 |
| | shells under a short line; under a melody; bass shells under guide tones | 60 > 110 | R3, R4 | k-tex-33, k-tex-2, k-tex-34, k-tex-35, k-comp-11 |
| | **held shells under an improvised line** | 80 > 112 | the basic jazz texture | NEW S-1 |
| | strand: the soul-jazz blues | 80 > 130 | | k-souljazz-2 |
| **L4** | stride, single bass: I-VI7-II7-V7; through IV, sharp-iv diminished, I/5 | 60 > 80 | true stride, slow | k-nola-1 (absorbs accomp-3), k-nola-3 |
| | two-bar comping patterns; shells on the strong beats; comping rhythms on standards | 100 > 132 | | k-comp-6, k-lh-9, voicings-14 |
| | melody over bass shells; call and response; shell stride under guide tones | 60 > 120 | R4, R2 | k-tex-3, k-tex-4, k-tex-37 |
| | Charleston shells under an improvised line | 88 > 120 | R5 | k-solo-11, moved from L8 |
| **L5** | rootless comp rhythms under guide tones; free comping by rule; upbeat shells | 100 > 140 | | k-comp-12, k-comp-7, k-harrisline-37 |
| | stride under guide tones; melody over shell stride; bass shells under a short line | 60 > 100 | | accomp-19, k-tex-5, k-tex-36 |
| | rootless voicings under an improvised line | 100 > 140 | R5 | k-solo-12, moved from L8; voicings-17, moved from L7 |
| | jazz waltz comping | 100 > 150 | | k-comp-8, moved from L8 |
| | strand: the minor blues in guide tones | 80 > 130 | | k-souljazz-5 |
| **L6** | stride with octave bass; stride and walking lines | 80 > 116 | | k-nola-2, moved from L4; accomp-4 (its 10ths rolled or as 7ths) |
| | drop 2 with flat 9, sharp 9, flat 13 in the left hand | 80 > 130 | | k-souljazz-4, moved from L4 |
| | shells and a bebop line in both hands | 70 > 120 | | k-bebop-7, moved from L7 |
| | strands: soul-jazz with the band; stride and boogie with the drums | 90 > 150 | | k-souljazz-7, k-nola-9 |
| **L7** | stride tenths, or the reduced form; under guide tones | 62 > 100 | | k-nola-4 (absorbs accomp-11), accomp-20 |
| | a "brother" replaces the V: rootless comping (Harris strand) | 60 > 120 | | k-ctx-3 |
| | stride under a public-domain melody | 66 > 132 | R4 | accomp-18, moved from L8 (absorbs k-tex-13) |
| | stride-style comping | 80 > 150 | | k-lh-17, moved from L8 |
| **L8** | stride through the blues and rhythm changes; on standards; the bass walks to the next chord; broken tenths | 78 > 144 | | accomp-14, accomp-15, accomp-13, accomp-12 |
| | stride with the right hand free (improvising) | 78 > 104 | R5 over stride | accomp-16 |
| | stride ballad and straight-8th ballad | 48 > 72 | | k-tex-17 |
| | comping while soloing: rootless cells under a bebop line | 70 > 140 | R5 at speed | k-bebop-11 |
| | stride with tenths through the ii-V family | 70 > 140 | | k-cadlib-11 |

### B1. Left-hand harmony, Classical

| Level | Pattern (existing step) | Target | Cell 2: through the level's progression | Cell 3: under a melody |
|---|---|---|---|---|
| 0 | a held open 5th (variant of H-1, Round 5) | whole notes at 96 | I and V | under the right hand of a Level 0 piece |
| 1 | left-hand block chords I-IV-V-I (accomp-30) | one a beat at 92, not 150 | H-6 | under "Ode to Joy" (library, L1) |
| 2 | waltz bass (accomp-31); Alberti bass in 8ths (accomp-1, moved from L1) | waltz quarter = 100; Alberti 2.2 notes/s | cadences-3, cadences-11 | under a Level 2 minuet's melody |
| 3 | Alberti in 8ths through the cadence (accomp-32) | 2.7 notes/s | cadences-2 | under a sonatina's theme |
| 4 | waltz bass through the circle (accomp-33) | quarter = 150 | cadences-4 | under a public-domain waltz melody |
| 5 | broken chords 1-5-8-5 (accomp-34) | 3.8 notes/s | cadences-15 | Chopin's E minor Prelude: the left hand alone, then with the melody |
| 6 | Alberti in 16ths (accomp-35) | 4.8 notes/s | cadences-16 | under K. 545's first theme |
| 7 | arpeggiated left hand 1-5-10-5, or 1-5-8-5 for a smaller hand (accomp-36) | 4.2 notes/s, not 5.3 | cadences-12 | a Level 7 song without words: the left hand, then both |
| 8 | Alberti in 16ths over the Neapolitan and augmented 6th (accomp-37) | 5.9 notes/s | cadences-13 | under a Level 8 sonata theme |

### B2. Left-hand harmony: what a player must show to move up

| To leave | Jazz | Classical |
|---|---|---|
| L1 | a held shell on every chord of a blues | block chords I-IV-V-I under a melody |
| L2 | shells in the Charleston; shells under guide tones | a waltz bass and an Alberti bass, even |
| L3 | three comping rhythms; shells under a melody; **held shells under an improvised line that keeps its rules** | Alberti through a cadence under a theme, 4 keys |
| L4 | slow stride; Charleston shells under an improvised line, 4 keys | a waltz through the circle, 4 keys |
| L5 | rootless comping, free by rule; rootless under an improvised line, 6 keys | broken chords under a melody with the balance of Round 3, 6 keys |
| L6 | stride at 116; an altered left hand | Alberti in 16ths under a theme |
| L7 | stride under a melody; stride with tenths or the reduced form, 12 keys | a wide arpeggiated left hand with pedal, 12 keys |
| L8 | stride on a standard's changes; comping under a bebop line | a pattern through chromatic harmony |

---

## 5. Solo piano > Harmonize a melody

**How it is measured (type `rule`).** The melody is given; the chords are the player's. Rules, all checkable from pitches and onsets: **H-fit** (the melody note is a chord tone of the chord played, or a tension allowed at the level); **H-set** (the chord belongs to the level's set); **H-cad** (each marked phrase end has the cadence asked); **H-change** (a chord on every marked beat); **H-bass** (root in the bass, or an inversion once inversions open); **H-device** (the named device is used at least once: a secondary dominant, a tritone substitute). Share of chords that must keep a rule: 80 / 80 / 85 / 90 % by level band, as everywhere.

**Tempo.** Not a climb. The first take is untimed (the player is choosing). Then the pulse is fixed: 60 at Levels 0-1, 70 at Levels 2-5, 90 to 110 at Levels 6-8, which is LCM's (a). What grows is the chord rhythm: one a bar, then two, then one a beat.

**Passing.** From Level 3 on a FRESH melody each time (6 of 8 clean, at most one "not", Round 1). Below Level 3 the same melody may repeat.

**Who plays the melody** (LCM's order): the app at first (the player has both hands for bass and chord), then the player.

### B1. Harmonize a melody (shared to Level 4, then by track)

| # | Task | Chords allowed | Melody played by | Id |
|---|---|---|---|---|
| **L0** | one chord under a note that is its root | tonic | app | k-rbr-1 |
| **L1** | under a note that is the 3rd or the 5th | I | app | k-rbr-2, k-rbr-3 |
| | a 4-bar melody, the chords named | I, V in C, G | app | k-rbr-4 (app-melody variant), opened a level early: LCM Grade 1 |
| **L2** | only I and V, the chords not named | I, V | app, then player | k-rbr-4 |
| | one note, six triads; a new triad each time | all triads holding the note | player | k-ctone-1, k-rbr-5 |
| **L3** | only I, IV and V; with a cadence at each phrase end | I, IV, V | player | k-rbr-6, k-rbr-7 |
| | Jazz: the melody note is the 7th | 7th chords | player | k-rbr-8 |
| **L4** | the six triads of the key; first inversions | I to vi | player | k-rbr-10, k-rbr-44 |
| | Jazz: one note, seven 7th chords; any chord tone of a 7th chord; same function, another chord | diatonic 7ths | player | k-ctone-2, k-rbr-9, k-rbr-52 |
| **L5 C** | I, IV, V7, ii, vi with inversions; the cadential 6/4; passing and auxiliary notes | + V7, 6/4 | player | k-rbr-14, k-rbr-45, k-rbr-47 |
| **L5 J** | the note as 9th or 13th; a new role on every chord | + tensions 9, 13 | player | k-rbr-11, k-rbr-12, k-rbr-25 |
| | a secondary dominant; insert a ii-V | + V/x, ii-V/x | player | k-rbr-13, k-rbr-16 |
| **L6 C** | minor key: i, iv, V, VI, ii half-diminished; a predominant before V | minor set | player | k-rbr-18, k-rbr-46 (LCM Grade 6: minor) |
| **L6 J** | the note as 11th or sharp 11; drop 2 with the note on top | + sharp 11 | player | k-rbr-15, k-ctone-3 |
| | a passing diminished; a tritone substitute; back-cycling; ii-Vs down by half steps; diminished for a dominant | + substitutes | player | k-rbr-21 (moved from L5), k-rbr-17, k-rbr-29, k-rbr-30, k-rbr-35 |
| | each device under one held note; the 13th or an altered tone | | player | k-reharm-23, k-reharm-4, k-rbr-19 (moved from L7) |
| **L7 C** | a chord for every melody note; a stepwise bass; a V7 before every target | + secondary V7 | player | k-rbr-24, k-rbr-27, k-rbr-28 |
| | free diatonic with one modulation; the leading-tone diminished 7th; the Neapolitan 6th | + vii dim 7, N6 | player | k-rbr-38, k-rbr-48, k-rbr-49 |
| | a borrowed chord; a pedal point | + borrowed | player | k-rbr-20, k-rbr-23 |
| **L7 J** | the note as any tension; the counter-line; line cliché; chromatic bass | + all tensions | player | k-ctone-4, k-ctone-6, k-rbr-22, k-rbr-26, k-theory-5 |
| | each device in a ii-V-I with the melody on top | | player | k-reharm-24 |
| **L8 C** | an augmented 6th; four voices with one modulation | + augmented 6ths | player | k-rbr-50, k-rbr-51 |
| | an unseen 8-bar melody, chords of the player's choice (the LCM Grade 8 task, with your wider set) | all of L1-8 | player | k-rbr-38 (fresh variant) |
| **L8 J** | a common-tone phrase in tempo; one note eight ways; the sharp 11 of a tritone substitute; one colour for a phrase; upper structures; the sus reharmonization | everything | player | k-ctone-5, k-ctone-7, k-rbr-31, k-rbr-34, k-rbr-37, k-reharm-16 |
| | reharmonize a public-domain tune: substitutes and extra ii-Vs; backdoor, diminished, line cliché; borrowed chords | | player | k-tune-7, k-tune-8, k-tune-10 |
| | reharmonize at sight; constant structure, planing, quartal, Coltrane substitution, round the cycle | | player | k-rbr-42, k-rbr-32, -33, -36, -39, -40, k-reharm-18, k-tune-9 (all moved from "Level 9"; optional, never required) |

### B2. Harmonize a melody: what a player must show to move up

| To leave | Classical | Jazz |
|---|---|---|
| L0 | the tonic under its own root | the same |
| L1 | I and V, named, under a melody the app plays | the same |
| L2 | I and V, unnamed, under a melody the player plays | the same |
| L3 | I, IV, V with cadences on a fresh melody | + a melody note as a 7th |
| L4 | any triad of the key, with first inversions, fresh | any chord tone of a diatonic 7th chord, fresh |
| L5 | V7, ii, vi, the cadential 6/4, fresh | a tension on top; one secondary dominant used, fresh |
| L6 | a fresh minor-key melody | two named devices in one fresh phrase |
| L7 | one modulation; one chromatic chord by name | the same note harmonized four ways in time |
| L8 | an unseen melody, own chords, four voices | a public-domain tune reharmonized with a named device |

---

## 6. Solo piano > Chord melody (Jazz)

Type `chords` with a melody on top: the top note is the melody, the notes under it come from the chord symbol in the named voicing, no doubled notes (your rule), the chord sounds together, and from Level 5 the top note is louder than the rest (Round 3's balance test).

| # | What is played | Melody-note rate (target) | Proves; opens | Id |
|---|---|---|---|---|
| **L0-2** | correct zero: no chord with a chosen top note before Building 3.1 | | | |
| **L3** | triads under a melody, one chord a half note, left-hand root | 0.6/s | the melody chooses the inversion | k-harm-13, moved from L5 |
| | a block triad with a given note on top, in time (the bridge from Building) | 0.6/s | | k-sharm-9 as a melody variant |
| **L4** | the melody with one or two chord tones under it in the right hand, shell in the left | 0.75/s | the first real chord melody | k-tex-6, moved from L6 |
| | triads under a melody in quarter notes | 0.75/s | | k-harm-13 (quarter variant) |
| **L5** | the bass under melody blocks: left hand alone, then with guide tones, then with the melody | 0.9/s | | k-tex-21, k-tex-38, k-tex-39, k-tex-40 |
| **L6** | drop 2 under the melody | 1.0/s | one level after drop 2 is built | k-harm-4, moved from L7 |
| | bass in 2 under the melody, through its layers | 1.0/s | | k-tex-22, k-tex-41, k-tex-42, k-tex-43 (moved from L7) |
| | the melody an octave below, left hand alone; with guide tones | 1.0/s | towards locked hands | k-tex-23, k-tex-44 |
| **L7** | four-way close with the melody on top; locked hands | 1.2/s | | k-harm-3, jazz-8 |
| | drop 3 under the melody; So What voicings under a melody | 1.2/s | | k-harm-5, k-tex-12, both moved from L8; k-tex-24, k-tex-45 |
| | 6th-diminished blocks under the melody (Harris strand) | 1.2/s | | k-harm-9 |
| | octave melody, filled; bass in 2 with a right-hand shuttle or drape | 1.2/s | | k-tex-8, k-tex-7, k-tex-9 |
| | shared-hands voicings: the left-hand part, then with guide tones | 0.8/s | | k-tex-25, k-tex-46; k-tex-26, k-tex-55 |
| **L8** | shared hands under the melody | 1.33/s | | k-harm-8, k-tex-14 |
| | closed position with no bass; four-voice training | 1.33/s | | k-tex-10, k-tex-19 |
| | 6th-diminished blocks in drop 2; borrowing on long notes; a line that breaks into blocks (Harris strand) | 1.33/s | | k-harm-10, k-harm-11, k-harm-12 |
| | block chords with the melody on top of its triad; drop 3 layers | 1.33/s | | k-tpair-10, k-tex-27, k-tex-56 |
| | ballads: repeated quarters; free time; an arrangement | 48 > 72 | the whole craft | k-tex-16, k-tex-15, k-tex-20 |

**B2.** L3: a melody in triads over roots. L4: a melody with chord tones under it and a shell below, 4 keys. L5: a melody in blocks over a bass, the top note clearly louder, 6 keys. L6: a phrase in drop 2. L7: a phrase in four-way close or locked hands, and one in drop 3 or So What, 12 keys. L8: a whole public-domain tune arranged in two textures.

---

## 7. B3. Audit of the inventory (Solo piano)

### 7.1 Wrong level

| Id | Today | Should be | Why |
|---|---|---|---|
| k-solo-11, k-solo-12, voicings-17 | L8, L8, L7 | L4, L5, L5 | shells or rootless voicings under an improvised line are early skills (2.2: role + 1) |
| k-harm-13, k-tex-6 | L5, L6 | L3, L4 | Chord melody can start once a triad with a given top note exists |
| k-harm-4; k-harm-5, k-tex-12 | L7; L8 | L6; L7 | voicing level + 1 |
| k-lh-6 | L2 | L4, rolled | a tenth at Level 2 |
| accomp-2 | L2 | L3 (its two-feel variant stays at L2) | four notes a bar with approach notes follows playing in 2 |
| k-comp-8, k-lh-17 | L8 | L5, L7 | a jazz waltz is Level 5 rhythm (Round 4); stride-style comping follows stride |
| k-souljazz-4 | L4 | L6 | drop 2 with three alterations, two levels before drop 2 is built |
| k-cadlib-13 | L8 | L6 | walking through substitutes: the content opens at L6 |
| k-lh-10, k-bebop-7, accomp-18 | L6, L7, L8 | L7, L6, L7 | tenths late; shells under a written line is not Level 7; stride under a melody one level after stride |
| k-rbr-21, k-rbr-19 | L5, L7 | L6, L6 | Round 5's ladder: passing diminished at L6; altered dominants built at L5 |
| k-rbr-32, -33, -36, -39, -40, -41, -42, k-reharm-18 | "Level 9" | L8, optional | there is no Level 9 |
| accomp-1 | L1 | L2 | Alberti at 2.5 notes/s before any piece at the level uses it |
| k-rbr-4 (app-melody variant) | L2 | L1 | LCM Grade 1 does exactly this |

### 7.2 Tempo

| Id | Issue | Proposal |
|---|---|---|
| k-lh-7 | L3 at 4.7 notes/s: 75 % over the cap | target 80, or L5 |
| k-lh-8 | shell stride at 132 at L3: load 3.3 against 2.7 | target 108 |
| accomp-30, accomp-31 | chords every beat at 150 at Levels 1-2: load about 3.3 against 2.0 and 2.2 | 92 and 100 |
| accomp-36 | 1-5-10-5 at 5.3 notes/s at L7 | 4.2; and a 1-5-8-5 form |
| accomp-21, -22, -25 to -29 | set at exactly the scale speed for a leaping or rocking left hand | 0.85 x |
| k-pop-7 | L2 at 3.3 | 2.6 (quarter = 78) |
| accomp-3, k-nola-1, -2 | stride at 100-110 at L4: load about 4.0 against 3.3 | 80 at L4, 100 at L5 |
| accomp-17 | "up to tempo" = 140 | by the load rule stride with a single bass reaches about 144 at L8, with tenths about 112. Real stride (160-240, b) is beyond Level 8; say so on screen instead of calling 140 "tempo" |
| all Harmonize steps | 60 > 100 on 42 steps, 50 > 80 on 13, whatever the level | fixed pulse, section 5 |
| k-comp-1, k-comp-2, k-comp-6 | 90 > 160 at Levels 3-4 | the band targets of Round 6: 120, 132 |
| k-tex-15 | 56 > 56, "stop-start rubato" | free time: graded on notes, order and balance; no timing measure (Round 1, A10) |

### 7.3 Wrong area or sub-area

| Id | Issue | Proposal |
|---|---|---|
| k-montuno-30, -31, -32, -33, -34; k-brazil-15 | the left hand alone of a Comping montuno or bossa | hand forms of the Comping steps (k-montuno-1, -3, -10, -13, -14; k-brazil-5), not steps here |
| k-pop-6 | "a lead sheet: tune and accompaniment", filed under Bass | Left-hand harmony, layer R4 |
| k-gig-2 | "left-hand 10ths", filed under Bass | Left-hand harmony (a tenth is harmony); its tune "Evening Lamp" must be public domain or yours |
| k-reharm-7 (from Comping, Round 6) | walking bass, tenths, two-feel | arrives here: Bass L8 |
| forms 6e and 7f of Improvisation | carry left-hand comping | their left-hand evidence belongs to S-1's ladder |
| k-ctone-3 | "drop 2 with the note on top" under Harmonize | Chord melody L6 (it names a voicing, not a choice of chord) |

### 7.4 Duplicates

| Keep | Absorb | Why |
|---|---|---|
| k-tex-2 | k-harm-2, k-tune-6 | a melody over two-note shells, three times |
| k-nola-1 | accomp-3 | stride, single bass |
| k-nola-4 | accomp-11 | stride tenths |
| accomp-18 | k-tex-13 | stride under a melody |
| k-comp-9 | voicings-11 (first variants) | shells in the comp rhythms |
| k-harm-4, k-harm-5 | k-harm-6, k-harm-7 | "the next phrases" and "the rest of the head" are more bars of the same step: the form ladder, not new steps (111 variants) |
| k-solo-11 | k-bebop-7 | shells and a right-hand line |
| the role steps | accomp-9, accomp-10, accomp-17 | "in more keys" and "in all keys" are the engine's key axis |
| each chord-melody texture | its "LH alone" and "RH: guide tones" steps (k-tex-21 to -27, k-tex-38 to -46, k-tex-55, k-tex-56) | they ARE layers R0-R2 of 2.2; keep them as data, drop them as steps (18 steps) |

### 7.5 Tenths

k-lh-6, k-lh-10, k-gig-2, accomp-4, accomp-11, accomp-12, accomp-20, accomp-36, k-nola-4, k-cadlib-11, k-cadlib-19, k-gig-6 (Comping). Proposal (c): a data tag `span = 10`; the learner states once whether they can strike a tenth; if not, the engine serves the rolled form (the bass note before the beat, counted with a wider timing window) or the 1-7 and 1-5-8 form, and both count as passing.

### 7.6 Melodies (your copyright rule)

Steps that need a tune: k-harm-2 to -13, k-tune-6 to -10, k-tex-1 to -9, k-tex-12 to -17, k-tex-20, k-tex-40, k-tex-43, k-pop-6, k-gig-2, accomp-18, k-rbr-40, k-reharm-18, and every Harmonize step from Level 3 (fresh melodies). I count 50 such steps with 649 variants (titles that name a melody, a head or a tune, plus the k-harm and k-tune families); the 18 largest alone carry 581. Needed: a `melody_source` field on every variant with three legal values: a public-domain tune, a library piece, a folk or hymn tune. A variant with any other source is removed. No melody is to be written by a model (your rule); for the fresh-melody rule that means a POOL of real tunes tagged by the chords they need, transposed by the engine. Size needed: section 10.

### 7.7 Tracks

k-nola, k-souljazz, k-montuno, k-brazil steps are tagged CJ. Solo piano exists in both tracks, so the tag is legal; but no Classical learner should be REQUIRED to play boogie or a montuno. Tag them as strands (Round 6), required for neither track.

---

## 8. B4. Gaps: new steps

| NEW | Definition |
|---|---|
| **S-1** held shells under an improvised line | chart: a blues in F or B-flat, or a two-chord vamp; left hand: two-note shells (3rd + 7th, or root + 7th), one whole note per chord, placed on beat 1; right hand: an improvised line under the rules Improvisation has open at the learner's level (one rule at L3); band: drums and bass, 80 > 112; left hand graded as groove (notes exact, beat 1 within 9 %, held at least 90 % of the bar); right hand graded by rule; ONE verdict; counts for Solo piano; ladder: L4 Charleston shells (k-solo-11), L5 rootless (k-solo-12), L8 stride (accomp-16). **Must.** New exercise |
| **S-2** walking bass by rule | chart: a blues (L5), a 32-bar form (L6), any form in 12 keys (L7); left hand in quarter notes; rules: W-root (the chord's root on its first beat), W-approach (the beat before a new chord is a half step or a scale step from its root), W-norepeat (no pitch twice running), W-range (E1 to C3), W-full (every beat sounded); two rules at L5, three from L6; band 112 > 144 > 176 > 200; type rule; kept in 85 / 90 % of bars. **Must** (fills the zero at Jazz Bass L7 and gives Levels 5-8 a bass the player invents). New exercise |
| **S-3** two classical patterns | (a) repeated chords in 8ths, three notes, changing by smallest motion, under a slow melody (L4-5; the left hand of Chopin's E minor Prelude is the model and the library source); (b) nocturne left hand: bass note, then two rising chord notes in 8ths or triplets across a 10th or an octave, one pedal change per chord graded by Round 3's pedal test (L6-7). **Nice.** (a) is a variation of a library piece; (b) is a new exercise |

**Variants that need no new id:** the app-melody form of k-rbr-4 and k-rbr-6 (LCM's order); the Classical cells of sections 3 and 4; the two-feel form of accomp-2; rolled and reduced forms of every tenth.

**Zeros judged.** Left-hand harmony L0: correct for Jazz; one offered row for Classical. Chord melody L0-2: correct; L3-4: not correct, filled by moves. Bass, Jazz, L7: not correct, filled by S-2 and one move. Harmonize: no zeros; "Level 9" folded into Level 8.

---

## 9. B5. Classical and Jazz; and what Improvisation needs and gives

| Topic | Classical | Jazz |
|---|---|---|
| Bass and Left-hand harmony | one skill: an accompaniment pattern through a progression | two skills: a line (walking) and a comp (shells, stride) |
| Where the pattern comes from | the literature: Alberti, waltz, drum bass, broken octaves, nocturne | the band it replaces: bass player, guitar, drummer's hi-hat |
| Tempo | climbs with the level's scale speed | the band's, with a floor |
| Harmonize a melody | choose from a growing diatonic, then chromatic, set; four parts by Level 8 | choose the role of the melody note (3rd, 7th, 9th, sharp 11), then substitute |
| Chord melody | none as a sub-area; four-part chorale playing is Repertoire and Harmony | Levels 3-8 |
| Right hand over the left | a written melody (R4) | written, then improvised (R5) |
| Free by rule | only in Harmonize | Bass (S-2), comping (k-comp-7), the improvised layer |

**Improvisation needs from this area:** held shells by Level 3 (S-1), so that a line has harmony under it without a band; a left hand that keeps time alone while the right hand's rules are counted. **It gives:** the rules and the vocabulary that layer R5 uses, as data. **Boundary kept:** no left-hand role is placed in Improvisation; the octave, 6th and 10th doubling and the left-hand line alone stay there, as you ruled.

---

## 10. Parameter table for the engines: Solo piano

| Parameter | L0 | L1 | L2 | L3 | L4 | L5 | L6 | L7 | L8 |
|---|---|---|---|---|---|---|---|---|---|
| Bass J: band target (floor 80; in 2 to L2) | 80 | 100 | 112 | 112 | 126 | 144 | 160 | 176 | 200 |
| Bass C: pattern speed, notes/s | 1.5 | 1.7 | 2.2 | 2.7 | 2.8 | 3.4 | 4.1 | 4.5 | 5.0 |
| Left-hand harmony J: comp rhythms, band target | - | 100 | 112 | 120 | 132 | 140 | 160 | 176 | 200 |
| Stride, single bass / with tenths, target | - | - | - | shell stride 108 | 80 / - | 100 / - | 116 / - | 132 / 100 | 144 / 112 |
| Left-hand harmony C: Alberti or broken figure, notes/s | - | - | 2.2 | 2.7 | 3.3 | 3.8 | 4.8 | 4.2 (wide) | 5.9 |
| Harmonize: pulse, fixed | 60 | 60 | 70 | 70 | 70 | 70 | 90 | 100 | 110 |
| Harmonize: chords a bar | 1 | 1 | 1 | 1 | 1-2 | 2 | 2 | 2-4 | 4 |
| Harmonize: melody | repeats | repeats | repeats | fresh | fresh | fresh | fresh | fresh | fresh |
| Chord melody: melody-note rate, chords/s | - | - | - | 0.6 | 0.75 | 0.9 | 1.0 | 1.2 | 1.33 |
| Layers open (for a role opened at or below the level) | R0, R1 | R0-R2 | R0-R4 | + R5, one rule | R5, two rules | R5, two rules | R5, three rules | the same | the same |
| Rule kept, % | 80 | 80 | 80 | 80 | 85 | 85 | 90 | 90 | 90 |
| Timing: against the band / hands together | 12 % | 12 % | 9 % | 9 % | 7 % | 7 % | 5.5 % | 5.5 % | 5.5 % |
| Balance, melody over chords | - | - | - | C | C | C, J | C, J | C, J | C, J |
| Keys required | 2 | 2 | 2 | 4 | 4 | 6 | 6 | 12 | 12 |
| Fresh melodies needed in the pool, per track (c) | - | - | - | 24 | 24 | 24 | 24 | 16 | 16 |

Pool size: 8 fresh melodies per promotion round, three rounds without a repeat, each usable in the level's keys.

Engine roles. Bass: type `line` (written) or `rule` (S-2), `tempo_role = band` (Jazz) or `climb` (Classical). Left-hand harmony: `groove` for the left hand plus the layer's type for the right; one verdict. Harmonize: `rule`, `tempo_role = fixed`, `untimed_first = true`, fresh from Level 3. Chord melody: `chords`, `tempo_role = climb`, balance gate from Level 5. New data fields: `role`, `ladder` values R0-R5, `melody_source`, `melody_by` (app or player), `span`. No exception; the free-time ballad (k-tex-15) uses the existing "free time" handling of Round 1.

---

## 11. Checks

**The rules run on three players.**

| Rule | Beginner (L1, Classical) | Middle (L4, Jazz) | Strong (L7, Jazz) |
|---|---|---|---|
| Step | k-rbr-4, app-melody form: I and V named, in G | k-solo-11: Charleston shells under an improvised line, blues in F | k-harm-3: four-way close under a public-domain melody |
| Opening | untimed take first (chords are being found); then the fixed pulse 60. No climb | left hand passed alone at 132; right hand's improvisation evidence 100; together 0.75 x the slower = 75: under the band floor of 80. The engine opens at 80 and eases the FORM: held shells (S-1) for the first take | four-way close passed in Connecting at 1.2/s; the melody on top is one new constraint (0.8): opens at 0.96/s, half notes = 116 |
| After a clean take | next: the same melody in C, then a new melody | Charleston returns at 80; then 88, 100, 112, 120 | 116 > 132 > 144 (target) |
| A miss | plays C under a bar whose melody note is D: fit 3 of 4 bars = 75 %, 80 needed: **almost**. "Fit: bar 3, the note D is not in the C chord" | the left-hand hit on the "and" of 2 is 11 % late (7 allowed, edge 10.5): **not**; notes right, so the tempo holds. "Timing: the left-hand 'and' of 2 came 11 % late in bars 5-8" | a doubled note in 2 of 16 chords: 87.5 % against 90: **almost**. "Rule: the melody note was doubled an octave below in bars 3 and 7" |
| Pass | the same melody may repeat; 2 keys | 4 keys; one cold take with the band | 12 keys, 8 of them on one cold take |

Sense check: the middle player's result is the one that matters. Without the floor and the form ladder, the engine would have offered a swing blues at 75 that no rhythm section plays; with them it offers the same blues at 80 with an easier left hand.

**Other checks.**

- Every id cited exists in the inventory (script). New: S-1, S-2, S-3.
- Equal depth: each sub-area has 2-4 rows at every level where it exists, in each track; zeros are named and judged (Left-hand harmony L0 Jazz, Chord melody L0-2). Classical rows two and three in Bass and Left-hand harmony are generated cells and are marked so.
- No engine logic added: roles, layers and melody source are data; the walking and harmonizing rules are axes of family R.
- Left hand: every left-hand role under an improvised line is here, not in Improvisation.
- Copyright: every melody-bearing step is listed in 7.6 with the field that makes it legal.
- Agrees with Round 5 (voicing and progression levels; tenths; drop 2 at L5), Round 6 (band targets and floors; montuno left hands as hand forms) and Round 4 (jazz waltz at L5; Charleston at L2).

**Collected for Part C.** (1) Bass and Left-hand harmony are one sub-area in Classical. (2) Left-hand harmony (Jazz) and Comping share one rhythm ladder. (3) The improvising layer R5 means the commonest jazz texture is split across two areas by a boundary; the boundary is clear, but the learner should not feel it. (4) Building chords with a given top note, Harmonize a melody and Chord melody are one continuum filed in two areas. (5) Harmonize has a ninth level. (6) Style strands again cut across sub-areas.

**Needs your data.** Which tunes sit behind the 581 variants and whether each melody is public domain; how many learners can strike a tenth; whether a fresh-melody pool of 24 per level exists or must be collected; clean-take rates for stride against tempo (to check the load figures 80 to 144).

**Not checked.** ABRSM Jazz Piano's left-hand expectations by grade; any stride or walking-bass method (Riccardo Scivales, Judy Carmichael, Rufus Reid and others); Trinity's and ABRSM's Practical Musicianship harmonizing tests; the public-domain status of any single tune.

[Back to contents](#contents)


---

<a id="round-08"></a>

# Round 8 of 12: By ear (Melody, Harmony, Transposition, Sing & play)

Same frame, engines and marks: **(a)** source checked now, **(b)** known, not checked now, **(c)** my judgement. Your boundary: hear and play back AT THE KEYBOARD. Naming intervals and chords belongs to your separate ear-training course. Your frozen rule: By ear is judged on fresh material only, at least 8 fresh items in 3 sessions.

The area is small: 41 steps, and you marked it yourself as "many guesses". This round has a real yardstick for the first time: RCM's playback and chord-progression tests, level by level (a).

---

## 0. In brief (for the phone)

1. **Melody by ear is level with the only graded yardstick at the bottom and one to two levels ahead of it at the top.** RCM asks for about 4 notes at its preparatory level, 5 at its Levels 1-2, 6 to 8 at Level 4, 9 at Level 6, 11 at Level 8, the UPPER part of two parts at Level 9 and about four bars at Level 10 (a). RCM's ten levels cover the ground of your eight: by repertoire its Level 8 is your Level 6 and its Level 10 your Level 8 (the conversion is in Round 10, a). You ask for both parts at Level 6, the lower part at Level 7 and eight bars at Level 8. I set the table on RCM's converted values and keep your top a little above them.
2. **The Jazz half of Melody by ear cannot be judged by your own rule.** k-phrase-5 to -8 are bebop lines of 2 to 8 bars at up to 4.4 notes a second. Nobody echoes 32 notes after two hearings; they are learned over many takes. That is vocabulary shown by ear (your display axis), which is Improvisation. What By ear needs instead is TRADING: a one-bar call from your own lick library, answered at once.
3. **Nothing tells the engine how hard an item is.** Every step is 72 > 88, whatever the level. Speed is not the difficulty here. The parameters that climb are: notes in the item, range, leaps, chromatic notes, number of hearings, and whether the answer must be in time. Section 2 sets them per level.
4. **Harmony by ear starts at Level 3 and should start at Level 1.** LCM begins keyboard harmony with I and V at Grade 1; RCM asks for chords from the preparatory level (a). Two new steps: a triad played back (major or minor), and "I or V?" answered with the bass note.
5. **Jazz Harmony by ear is back to front.** A 12-bar jazz blues by ear sits at Level 8 beside tritone substitutes; ii-V-I by ear waits until Level 6 though shells open at Level 2. Moves fill the zeros at Levels 5 and 7 with no new material.
6. **k-ear-7 is the wrong area and five levels too high**: "Harmonize a melody with I, IV, V" at Classical Level 8 is Solo piano Level 3 (k-rbr-6).
7. **Transposition is one right-hand step per level** and never says by how much. The ladder should be the interval (to the dominant position, a tone, a semitone, a third, any) and the hands. ABRSM's Practical Musicianship asks for a four-bar melody up or down a tone or semitone at Grade 5 (a, seen in part).
8. **Sing & play has no steps, and should not gate anything.** It needs a microphone, and section 14 lists what measurement can be trusted with: singing is not on it. I define one step per level, all optional, all marked nice-to-have.
9. **Fresh items without AI-written melodies.** At Levels 0-1 the items are every possible pattern of a few notes (nobody wrote them). From Level 2 they are fragments cut by fixed rules from public-domain tunes, library pieces and your lick library. That needs a tagged pool; sizes in section 8.
10. **5 NEW steps (4 must-have) plus the nine optional singing steps.**

---

## 1. The yardstick

**RCM, Piano Syllabus 2022, ear tests** (a, [syllabus](https://teacherportal.rcmusic.com/getattachment/57f3734d-97e5-4777-b67e-4b1111ee31a3/piano-syllabus-2022-edition.pdf)):

| RCM level | Playback: the melody | Hearings | Chord progressions (identify) |
|---|---|---|---|
| Prep A, B | about 4 notes from the first three notes of the scale; C, G, then A minor | tonic triad, then twice | - |
| 1, 2 | 5 notes inside the five-finger position; starts on tonic or dominant | twice | - |
| 3 | 5 to 6 notes, five-finger; four keys | twice | - |
| 4 | 6 to 8 notes, five-finger | twice | - |
| 5 | up to 8 notes; or play back a 4-bar question and improvise the answer | three times; clap or sing after the second | I-IV-I or I-V-I, major |
| 6 | up to 9 notes on the whole scale | three | + minor |
| 7 | up to 10 notes | three | + I-IV-V |
| 8 | up to 11 notes, may have an upbeat | three | four chords with vi, each named |
| 9 | the upper part of a two-part phrase, up to 9 notes | three | I, IV, V, vi in any order |
| 10 | a diatonic melody of about four bars; or an 8-bar period improvised from a 2-bar opening | not seen | not seen |

**RCM levels are not your levels.** By the pieces each lists, RCM 1-2 is about your Level 1, RCM 3 your 2, RCM 4 your 3, RCM 5 your 4, RCM 7 your 5, RCM 8 your 6, RCM 9 your 7, RCM 10 your 8 (Round 10, a). Every comparison below uses that conversion.

RCM's 2024 addendum adds chords (triad qualities) from the preparatory level and intervals from Level 1 (a, [addendum](https://teacherportal.rcmusic.com/getattachment/ca8bb6d9-8334-4eef-b876-c8e1f17afaea/rcm-musicianship-addendum-2024.pdf); the lists by level were not visible).

**ABRSM Practical Musicianship**, Grade 5 (a, partly: the opening of the grade as shown by a [document listing](https://www.scribd.com/doc/91829743/pracComplete10-pdf); the rest of the syllabus could not be opened): "sing and play from memory a four-bar melody"; transpose a four-bar melody up or down a tone or semitone. So singing and playing are examined together, and transposition by a second is a middle-grade skill.

**LCM piano Keyboard Harmony** (a, Round 5): I and V at Grade 1.

**Not checked:** ABRSM and Trinity aural tests by grade; ABRSM Jazz Piano's aural tests and quick study by ear (b: they exist and include echo and answer); RSL's melodic and harmonic recall.

**Research** (b, not checked now): immediate memory holds about seven items, more when they form familiar groups. That is why the note counts above stop near 11 and why a scale fragment is easier than the same number of leaps. It is the reason section 2 counts leaps and chromatic notes, not only notes.

---

## 2. How By ear is measured, and what makes an item harder

**Type `ear`** (Round 1): notes and their order; from Level 3 also timing, at 1.5 x the level's limit; continuity. Chords are matched as a set of pitch classes over the right bass, in any spacing, unless a voicing is named.

**One item = one fresh call.** The app plays it; the learner answers. Data on every item, all of it countable from the notes:

| Field | Meaning | Climbs |
|---|---|---|
| `notes` | notes in the call (or chords, or bars) | 3 to 16 |
| `range` | lowest to highest | a third to a tenth and more |
| `leaps` | intervals of a fourth or more | 0 to 4 |
| `chromatic` | notes outside the key | 0 to 3 |
| `hearings` | how often the call may be heard before the answer | 2, then 3 |
| `timed` | answer in time with the click, or free | free, then timed |
| `start` | the first note is shown, or only the key | shown, then not |
| `parts` | one line, or two | 1, then 2 |
| `source` | pattern, public-domain fragment, library fragment, lick | by level |

**Tempo.** `tempo_role = fixed`: the call's own tempo, 72 to 88, with at most 0.6 x the level's speed in notes a second. Nothing climbs in tempo. After clean items the engine raises ONE field by one notch (the variation engine's "one new thing"); promotion is by your frozen rule.

**An extra hearing** is allowed and turns "clean" into "almost": the measure is honest and the learner is not blocked.

---

## 3. By ear > Melody by ear

### B1. Classical and shared rows

| # | The call | Notes; range; leaps; chromatic | Hearings; timed | Proves; opens | Id |
|---|---|---|---|---|---|
| **L0** | one note of the key; three notes by step, then with a skip | 1-3; a third to a fifth; 0; 0 | 2; free | finds a sound on the keys | k-ear-1, k-ear-2 |
| **L1** | two notes: an interval up, down, together | 2; up to an octave | 2; free | | k-ear-3 |
| | five notes in a five-finger position, first note shown | 5; a fifth; 1; 0 | 2; free | RCM Levels 1-2 | k-ear-2 (five-note variant) |
| **L2** | a two-bar melody, five-finger | 6; a fifth; 1; 0 | 2; free | | k-ear-4 |
| | the same starting on the 3rd or 5th, start not shown | 6; a sixth; 1; 0 | 2; free | | k-ear-4 (variant) |
| **L3** | a short melody with leaps inside the chords | 8; an octave; 2; 0 | 2; timed | chord shapes heard as shapes | k-ear-24 |
| | a short melody in the left hand | 6-8; a sixth; 1; 0 | 2; timed | | k-ear-25 |
| **L4** | a melody in a minor key with an upbeat or a dotted rhythm | 8; an octave; 2; 0-1 (the leading note) | 2; timed | minor, and rhythm with pitch | k-ear-30 |
| | the same heard once more slowly, then answered in the left hand | 8 | 2; timed | | k-ear-25 (Level 4 variant) |
| **L5** | a melody with a leap of a sixth and chromatic notes | 9-10; an octave; 2-3; 1-2 | 3; timed | | k-ear-31 |
| | the bass of a two-part phrase (the lower part alone) | up to 8; an octave | 3; timed | the first step into two parts | k-ear-32 (bass-only variant), opened two levels early |
| **L6** | the UPPER part of a two-part phrase | 9; a tenth | 3; timed | RCM Level 9's task, one level early | k-ear-9 (upper-part variant) |
| | a melody on the whole scale with an upbeat | 11; a tenth; 3; 1 | 3; timed | RCM Level 8 | k-ear-31 (longer variant) |
| **L7** | two parts: melody and bass together | 8 + 4; a tenth each | 3; timed | | k-ear-9, moved from L6 |
| | two parts from the classics: the lower part | 9; an octave | 3; timed | | k-ear-32 |
| **L8** | eight bars that turn to the dominant, in two halves of four bars | 2 x 8-12; a tenth; 3; 2 | 3 per half; timed | hears a modulation in a line | k-ear-33 |
| | two parts from a chorale phrase: soprano and bass | 8 + 8 | 3; timed | | k-ear-9 (chorale variant; source: the library's Bach chorales) |

### B1. Jazz from Level 3 (Levels 0-2 are the shared rows)

| # | The call (with the band from Level 3; swing unless stated) | Notes; chromatic | Hearings | Proves; opens | Id |
|---|---|---|---|---|---|
| **L3** | TRADING, one bar: a lick from the Level 1 library on one chord, answered in the next bar | 4-6; 0-1 | 1, then a second try | call and response in time | NEW E-3 |
| | the shared Level 3 rows | | | | k-ear-24, k-ear-25 |
| **L4** | one bar of chord tones | 6-8; 0 | 2 | | k-phrase-1 |
| | trading one bar over a blues: Level 1-2 licks, the chord changes | 6-8; 1 | 1, then a second try | | E-3 (blues variant) |
| **L5** | approach notes | 8; 1-2 | 2 | | k-phrase-2 |
| | trading two bars over ii-V-I | 8-12; 1-2 | 2 | | E-3 (two-bar variant) |
| **L6** | enclosures | 8-10; 2-3 | 3 | | k-phrase-3 |
| | the upper part of a two-part phrase; a guide-tone line heard under a melody | 8 | 3 | hears the inner line | k-ear-9 (upper-part variant) |
| **L7** | the bebop scale's passing half step | 10-12; 2 | 3 | | k-phrase-4 |
| | trading two bars at 132 and above, Level 3-4 licks | 12-16; 2-3 | 2 | | E-3 (fast variant) |
| **L8** | a two-bar line over ii-V-I; altered tensions on the V | 12-16; 3 | 3 | | k-phrase-5, k-phrase-6 |
| | trading four bars | 16-24 | 3 | | E-3 (four-bar variant) |

k-phrase-7 (a 4-bar solo phrase) and k-phrase-8 (8 bars over a form), at 4.4 notes a second, leave this table: see the audit.

### B2. Melody by ear: what a player must show to move up

On fresh items, 6 of 8 clean, at most one "not", within the hearings allowed.

| To leave | Classical | Jazz |
|---|---|---|
| L0 | three notes by step and skip | the same |
| L1 | five notes in a five-finger position | the same |
| L2 | six notes, start not shown | the same |
| L3 | eight notes with two leaps, in time; six notes in the left hand | + a one-bar trade in time |
| L4 | eight notes in minor with an upbeat | a bar of chord tones; a trade over the blues |
| L5 | ten notes with a chromatic note; a bass part | approach notes; a two-bar trade |
| L6 | the upper part of two; eleven notes | enclosures; the inner line |
| L7 | both parts; the lower part | a bebop-scale line; a fast trade |
| L8 | eight bars in two halves | a two-bar ii-V-I line; a four-bar trade |

---

## 4. By ear > Harmony by ear

The answer is always played: a bass note, a bass line, then the chords.

| # | The call | Answer | Chord set | Id |
|---|---|---|---|---|
| **L0** | correct zero: the learner has one triad | | | |
| **L1** | a triad on a shown root: major or minor? | the triad, played back | major, minor | NEW E-1 |
| **L2** | a 4-bar melody with a chord under each bar: I or V? | the bass note of each bar, in time | I, V in C, G, F | NEW E-2 |
| | the same, answered with the triad | right-hand triad over the bass | I, V | E-2 (chord variant) |
| **L3** | the bass line of I, IV and V | left hand | I, IV, V | k-ear-26 |
| | a progression of I, IV and V | right-hand chords | I, IV, V | k-ear-27 |
| **L4** | the bass line with ii and vi; a progression with ii, vi and V7 | bass; chords | + ii, vi, V7 | k-ear-28, k-ear-29 |
| | Jazz: ii-V-I by ear, as shells | shells in the left hand | ii7, V7, Imaj7 | k-ear-10, moved from L6 |
| **L5 C** | the bass line of four chords, with inversions (the bass is not always the root) | bass, then chords | + first inversions, the cadential 6/4 | k-ear-5 |
| | a progression in a minor key | chords | i, iv, V, VI | k-ear-29 (minor variant) |
| **L5 J** | ii-V-I by ear, rootless A and B; major or minor ii-V? | the voicing named | + minor ii-V-i | k-ear-11, moved from L6 (fills today's zero) |
| | I-vi-ii-V or ii-V-I: which turnaround? | shells | + vi7 | k-ear-10 (turnaround variant) |
| **L6 C** | a progression by ear: 4 bars with one secondary dominant | chords with the right bass | + V/V, V/vi | k-ear-6 |
| **L6 J** | a 12-bar jazz blues by ear | shells or rootless, with the band | blues changes | k-ear-15, moved from L8 |
| | a secondary dominant or a ii-V to another degree: where does it go? | the target chord, then the whole | + V/x, ii-V/x | NEW E-4 |
| **L7 C** | eight bars: secondaries and inversions | bass, then chords | all diatonic, inverted | k-ear-12 |
| **L7 J** | an AABA bridge by ear | shells, then rootless | cycle of dominants; ii-V chains | k-ear-16, moved from L8 (fills today's zero) |
| | tritone substitute or plain V? backdoor or plain? | the chord played | + flat-II7, flat-VII7 | k-ear-13 (two-way variant), opened a level early |
| **L8 C** | eight bars with one modulation and one chromatic chord (Neapolitan or augmented 6th) | bass, then chords | all of Round 5's Classical ladder | NEW E-5 |
| **L8 J** | tritone substitutes and the backdoor inside a tune's changes; altered dominants and upper structures | the voicing named | everything | k-ear-13, k-ear-14 |

**B2.** L1: major or minor, played back. L2: I or V under a fresh melody, bass in time. L3: I, IV, V as bass and as chords. L4: + ii, vi, V7 (Jazz: ii-V-I in shells). L5: inversions heard in the bass (Jazz: major or minor ii-V, in rootless voicings). L6: one secondary dominant found (Jazz: a blues by ear with the band). L7: eight bars (Jazz: a bridge). L8: a modulation and a chromatic chord (Jazz: substitutes and alterations inside changes).

---

## 5. By ear > Transposition (shared by both tracks)

Seen or heard in one key, played in another, without new notation. Not fresh-only by nature: the SAME melody in a new key is the task; freshness is in the pairing of melody and interval.

| Level | Melody | Moved by | Hands | Id |
|---|---|---|---|---|
| 0 | correct zero: one position is known | | | |
| 1 | three notes, five-finger | to the dominant or subdominant position (C to G, C to F) | right | k-ear-17 |
| 2 | four notes, five-finger | the same; then to D | right, then left | k-ear-18 |
| 3 | five notes with skips | up or down a tone | right, then left | k-ear-19 |
| 4 | a melody of 6-8 notes | a tone; a fourth or fifth | either hand | k-ear-8 |
| 5 | a two-bar melody | a semitone | either hand | k-ear-20 |
| 6 | a two-bar melody with wider leaps | a third, major or minor | either; then both in octaves | k-ear-21 |
| 7 | eight notes with leaps of a 5th; a four-bar melody | any interval but the tritone | both in octaves; melody over a bass note | k-ear-22 |
| 8 | eight notes over a tenth; a four-bar melody with its chords | any, the tritone included | melody with left-hand chords | k-ear-23 |

**B2.** Each level: the level's melody moved by the level's interval, in 3 different pairings on first takes, 2 of them clean.

For Jazz learners the engine's key rotation already transposes every lick and voicing; this sub-area adds only the unprepared case.

---

## 6. By ear > Sing & play (shared; microphone only; never required)

Why it is on your map: ABRSM examines singing and playing a melody from memory together (a, partly seen), and jazz teaching asks players to sing what they play (b). Why it must not gate: section 14 trusts MIDI pitch, onset, length, velocity and pedal; a sung pitch through a microphone is none of these.

Measured as: the sung pitch class within 50 cents of the target for at least 300 ms, any octave; order; no timing below Level 4, then within 25 % of a beat. Items no faster than 1.5 notes a second. Verdicts count as practice and feed Melody by ear's evidence; they never block a level. Without a microphone the sub-area is hidden (exception X2 of Round 1, "input capability").

| Level | Task | NEW |
|---|---|---|
| 0 | hear one note, sing it, then find it on the keys | V-0 |
| 1 | play three notes, then sing them; sing three notes, then play them | V-1 |
| 2 | sing a five-note melody while playing it | V-2 |
| 3 | play a triad and sing its root, then its 3rd, then its 5th | V-3 |
| 4 | sing a two-bar melody while playing only its bass notes | V-4 |
| 5 | sing a phrase from the staff before playing it; play, and check | V-5 |
| 6 | play the upper part and sing the lower (Classical); sing a one-bar lick, then play it (Jazz) | V-6 |
| 7 | sing the roots of a progression while playing its chords above (Classical: cadences; Jazz: rootless ii-V-I) | V-7 |
| 8 | sing a two-bar line of your own, then play exactly that | V-8 |

All nine are nice-to-have. V-8 is the one with a claim to matter for improvisers; it is also the hardest to measure.

---

## 7. B3. Audit of the inventory (By ear)

| Id | Issue | Proposal |
|---|---|---|
| k-ear-7 | "Harmonize a melody with I, IV, V" at Classical L8 | not By ear: Solo piano > Harmonize, Level 3, a duplicate of k-rbr-6. Remove here |
| k-phrase-7, k-phrase-8 | 4 and 8 bars of bebop line at 4.4 notes/s as an echo | cannot be judged on fresh items; they are licks learned over many takes: Improvisation > Vocabulary with display "by ear" |
| k-phrase-1 to -6 | tempo 72 > 100-120: a climb, in an area with a fixed tempo; fresh rule not stated | keep as fresh echo with the fields of section 2; items drawn from the lick library, transposed |
| k-ear-9 | both parts at L6 | L7; its upper-part variant at L6 (RCM asks the upper part only, at Level 9) |
| k-ear-32 | the lower part at L7, Classical only | stays; its bass-only variant opens at L5, both tracks |
| k-ear-10, k-ear-11 | ii-V-I by ear at L6 | L4 (shells), L5 (rootless): one level after the voicing is used in Connecting |
| k-ear-15, k-ear-16 | a blues and a bridge by ear at L8 | L6, L7: both are plain diatonic or cyclic changes |
| k-ear-13 | substitutes at L8 only | a two-way form ("tritone substitute or plain V?") opens at L7 |
| k-ear-6 | "A progression by ear": no content stated | 4 bars with one secondary dominant |
| k-ear-26 to -29 | tagged CJ, but each track has its own level here | fine; say so in the data |
| every step | 72 > 88 (k-ear) or a climb (k-phrase); "notes a second" from 0.1 to 4.4 | fixed tempo; the fields of section 2 carry the difficulty |
| every Transposition step | right hand only; the interval is never stated | add interval and hands (section 5) |
| Melody by ear, Classical | left hand appears twice (k-ear-25, k-ear-32) | a left-hand form of every item from Level 3 |
| Harmony by ear | zeros at L0-2 (both), L5 and L7 (Jazz); after removing k-ear-7, L8 (Classical) | L0 correct; the rest filled (section 4) |
| Sing & play | 0 steps | nine optional steps (section 6) |

No duplicates inside the area. Nothing is over the load cap: the densest step (k-phrase-8, 4.4 at L8) is under 5.9; its problem is memory, not speed.

---

## 8. B4. Gaps: new steps

| NEW | Definition |
|---|---|
| **E-1** triad, major or minor | the app shows the root and plays a root-position triad once; the learner plays the triad; 8 fresh items over the roots open at the level; free time; notes exact as a set; L1, CJ. **Must.** New exercise |
| **E-2** I or V? | the app plays a 4-bar public-domain melody in C, G or F with a triad under each bar (I or V, root position), twice; on the second hearing the learner plays the bass note of each bar on beat 1 (within 12 %); variant: the right-hand triad over the bass; L2, CJ; pool: the same tunes as k-rbr-4 of Round 7. **Must.** New exercise |
| **E-3** trading | the band plays; the app plays a call of 1 bar (L3-4), 2 bars (L5-7) or 4 bars (L8) drawn from the lick library at or below the level's vocabulary, transposed to the chord; the learner answers in the next bar or bars; notes and order exact, timing at 1.5 x the level's limit, swing ratio inside Round 4's window; one retry allowed and scored "almost"; L3-8, Jazz. **Must.** Variation of the library's licks (and the honest form of k-phrase-1 to -6) |
| **E-4** where does it go? | the band plays 4 bars: I, then a secondary dominant or a ii-V aimed at ii, IV, V or vi, then its target; twice; the learner plays the target chord on the second hearing, then the whole progression in shells; L6, Jazz. **Nice.** Variation of k-ear-10 |
| **E-5** modulation and one chromatic chord | 8 bars in four parts or in keyboard style: a phrase that moves to V, vi or IV and returns, with one Neapolitan 6th or augmented 6th; three hearings; the learner plays the bass line, then right-hand chords over it; chords matched as pitch-class sets over the right bass; L8, Classical. **Must** (Classical L8 is empty once k-ear-7 leaves). Variation of k-ear-12 |
| **V-0 to V-8** | section 6. **Nice**, microphone only |
| left-hand and both-hands forms | of every Melody item from L3 and every Transposition step: hand forms of existing steps, no new id |

**The fresh pool (your rule: no AI-written melodies).**

| Level | Source | How many are needed (c) |
|---|---|---|
| 0-1 | every pattern of 3 to 5 notes in a five-finger position, by rule: an enumeration, not a composition | hundreds exist |
| 2-4 | fragments of 6 to 8 notes cut at phrase marks from public-domain folk and hymn tunes and from library pieces of two levels below | 40 per level and track: 8 per round, 5 rounds without a repeat; keys multiply them |
| 5-8 Classical | fragments of 9 to 16 notes, and two-part fragments, from library pieces of two levels below (minuets, inventions, chorales) | 40 per level |
| 3-8 Jazz | the lick library (today Levels 1-4: about 40 licks) and fragments of public-domain blues and song melodies | 40 per level; the lick library needs Levels 5-8 |
| Harmony | progressions are generated from the level's chord set (a progression is not a melody); melodies over them come from the pool above | no limit |

---

## 9. B5. Classical and Jazz; and what Improvisation needs and gives

| Topic | Classical | Jazz |
|---|---|---|
| Levels 0-2 | identical | identical |
| The call | a melody without accompaniment; from Level 5 two parts | from Level 3 with the band, in swing; a lick on a chord |
| The answer | after the call ends | in the next bar: trading |
| What grows | length, leaps, chromatic notes, the second part | the same, plus tempo of the band and the harmony under the lick |
| Harmony by ear | bass first, then keyboard-style chords; inversions, then chromatic chords | shells, then the voicing named; substitutions |
| Source of items | folk tunes, minuets, chorales | the lick library, blues melodies |
| Transposition, Sing & play | shared | shared |

**Improvisation needs from this area:** trading (E-3), which is how vocabulary is tested without notation; and hearing the changes (Harmony by ear L4-7), without which a form is only counted. **It gives:** its lick library as the item pool. **Moved to it:** k-phrase-7 and k-phrase-8, as vocabulary shown by ear. No left-hand role is involved.

---

## 10. Parameter table for the engines: By ear

| Parameter | L0 | L1 | L2 | L3 | L4 | L5 | L6 | L7 | L8 |
|---|---|---|---|---|---|---|---|---|---|
| Melody: notes in the call | 3 | 5 | 6 | 8 | 8 | 10 | 11 | 12 (or 8 + 4 in two parts) | 16 in two halves |
| RCM, converted to your levels (a) | 4 | 5 | 5-6 | 6-8 | 8 | 10 | 11 | upper of 2 parts, 9 | about 4 bars |
| Range | a 5th | a 5th | a 6th | an octave | an octave | an octave | a 10th | a 10th | a 10th and more |
| Leaps of a 4th or more, at most | 0 | 1 | 1 | 2 | 2 | 3 | 3 | 3 | 4 |
| Notes outside the key, at most | 0 | 0 | 0 | 0 | 1 | 2 | 2 | 3 | 3 |
| Hearings | 2 | 2 | 2 | 2 | 2 | 3 | 3 | 3 | 3 |
| Answer in time | no | no | no | yes | yes | yes | yes | yes | yes |
| Timing limit (1.5 x the level's) | - | - | - | 13.5 % | 10.5 % | 10.5 % | 8 % | 8 % | 8 % |
| Tempo of the call (fixed); trading with the band | 72 | 72 | 76 | 80; 100 | 80; 112 | 84; 120 | 88; 132 | 88; 144 | 88; 160 |
| Density, at most (0.6 x level speed), notes/s | 1.1 | 1.2 | 1.3 | 1.6 | 2.0 | 2.4 | 2.9 | 3.2 | 3.5 |
| Parts | 1 | 1 | 1 | 1 | 1 | 1; bass alone | upper of 2 | 2 | 2 |
| Harmony: chords in the call | - | 1 | 4 | 4 | 4 | 4-6 | 4-12 | 8 | 8-12 |
| Harmony: set (Classical / Jazz) | - | major, minor | I, V | I, IV, V | + ii, vi, V7 / ii-V-I | inversions, minor / minor ii-V, vi | V/x / blues, ii-V/x | all diatonic / bridge, two-way substitutes | chromatic / substitutes, alterations |
| Transposition: interval | - | 4th, 5th | 4th, 5th, 2nd | a tone | a tone, 4th, 5th | a semitone | a 3rd | any but the tritone | any |
| Keys (Technique's order, Round 2) | C; D minor | + G, F; A minor | + D, A; E, G minor | the keys Technique has opened | the same | the same | all | all | all |
| Fresh items to pass | 6 of 8 | 6 of 8 | 6 of 8 | 6 of 8 | 6 of 8 | 6 of 8 | 6 of 8 | 6 of 8 | 6 of 8 |
| Sing & play | optional | optional | optional | optional | optional | optional | optional | optional | optional |

Engine roles: type `ear`; `tempo_role = fixed`; `untimed_first` is replaced by `timed = no` at Levels 0-2; promotion by the fresh-item rule (frozen); the variation engine raises one field of section 2 at a time; display is "by ear" by definition. Trading uses `tempo_role = band` with Round 6's floor. Exception used: X2 (input capability) for Sing & play. No new exception.

---

## 11. Checks

**The rules run on three players.**

| Rule | Beginner (L1) | Middle (L4, Classical) | Strong (L7, Jazz) |
|---|---|---|---|
| Item | E-1: a triad on D, minor | k-ear-30: eight notes in A minor with an upbeat, at 80 | E-3: a two-bar trade at 144 over ii-V-I in A-flat, a Level 4 lick |
| Tempo | free time; no tempo rule runs | fixed 80: no opening, no step. After two clean items the engine raises one field: leaps 2 to 3 | the band's 144 (floor 80): fixed for the item |
| A miss | plays D-F sharp-A: the set is wrong by one note: **not**. "Notes: you played major; the middle note was F" | all eight notes right, but after a third hearing where two are allowed: **almost**. "Hearings: 3 used, 2 allowed" | 15 of 16 notes right, and the swing ratio 1.1 where Round 4's window at 144 is 1.4 to 2.5: **almost**. "Rhythm: your 8ths were even; the call swung" |
| Next | a fresh triad on another root | a fresh melody, same fields | the same lick is NOT repeated: a fresh call; the missed lick goes to Vocabulary as "owed" |
| Pass | 6 of 8 fresh items clean | 6 of 8, within the hearings | 6 of 8, with the band |

Sense check: the middle player's "almost" for an extra hearing is the one result a teacher might call harsh. It is the only way hearings can be a parameter at all, and it costs nothing: "almost" items still count as work done.

**Other checks.**

- Every id cited exists in the inventory (script). New: E-1 to E-5, V-0 to V-8.
- Equal depth: Melody has two rows at every level in each track; Harmony two at most levels (one at L6 and L7 Classical, where the row is eight bars long); Transposition one row per level, which is all it needs; Sing & play one optional row per level.
- No engine logic added: item difficulty is data; the extra-hearing rule is one more measure with a limit.
- Left hand: nothing here touches the Improvisation boundary.
- Copyright and your no-AI rule: section 8 names the source of every fresh item.
- Agrees with Round 4 (swing window at 144), Round 5 (chord sets by level), Round 7 (the melody pool is shared with Harmonize a melody).

**Collected for Part C.** (1) By ear overlaps your separate ear-training course; the line "answered at the keyboard" holds, but placement between the two should be one decision. (2) Harmony by ear and Solo piano > Harmonize a melody are the same chords met from two sides. (3) Sing & play is the only sub-area that depends on an input the app does not trust. (4) Trading is half By ear and half Improvisation. (5) Transposition is really an axis (the key axis) applied without notation.

**Needs your data.** Clean rates by `notes`, `leaps` and `hearings` (this sets the whole table; today it is RCM's table converted to your levels); how often learners ask for an extra hearing; whether the microphone verdict on a sung pitch agrees with a human on a sample of 200 items; the size of the public-domain pool you already hold.

**Not checked.** ABRSM and Trinity aural tests; ABRSM Jazz Piano aural tests and quick study; the full Practical Musicianship syllabus; RSL ear tests; the memory research cited as (b).

[Back to contents](#contents)


---

<a id="round-09"></a>

# Round 9 of 12: Sight-reading

Same frame, engines and marks: **(a)** source checked now, **(b)** known, not checked now, **(c)** my judgement. Your boundary: new music at first sight. Your frozen rules: 85 % of the notes, no stop longer than a beat, continuity before notes; judged on fresh material only, at least 8 fresh items in 3 sessions; a separate level in each track, shared below Level 4.

This is the one area where an exam board publishes the whole ladder as a table. I checked it this round (a) and build on it.

---

## 0. In brief (for the phone)

1. **Take ABRSM's sight-reading table as the definition of each level.** It says, grade by grade, what is new: hands apart in a five-finger position at Initial and Grade 1, hands together from Grade 2, out of position from Grade 3, 6/8 and chromatic notes at Grade 4, four-part chords at Grade 5, pedal and triplets at Grade 6, tempo changes at Grade 7, ornaments at Grade 8 (a). Your 19 steps hold most of these features; six sit at the wrong level by one or two.
2. **Your reading tempos are too fast in Levels 1-3 and then fall.** Five steps at Levels 1-3 run at 2.8 to 2.9 notes a second; Level 4 drops to 1.4 and Level 5 to 0.7. With Round 1's factor for reading at sight (1.6), the ceiling is 1.25 notes a second at Level 1 and 3.7 at Level 8, rising every level.
3. **A second yardstick gives the material.** RCM sets its sight tests THREE of its levels below the playing level (its Level 5 reads Level 2 pieces, its Level 10 reads Level 7) (a); in your levels that is two and a half to three. So the pool for sight Level n is fragments of public-domain pieces three levels down, and for Levels 0-2 the beginner literature you already hold (Beyer, Köhler, Gurlitt, Türk, Czerny).
4. **Jazz has no reading ladder of its own**, though your map gives it a separate level from Level 4: 18 of 19 steps are shared and the one Jazz step is at Level 8. RCM offers lead-sheet reading as an alternative sight test from Level 5 (a). One new step, the lead sheet at sight, runs from Level 4 to Level 8.
5. **"Quick study" is not the same as sight-reading** and deserves its own definition: a short look, a few free tries, then one graded take. Your two quick studies sit at Levels 6 and 8, which is exactly where RSL places its Quick Study Pieces (a).
6. **Two things ABRSM tests that you do not:** the marks (dynamics and articulation are part of every test from the first grade) and the half-minute look. Both become data: a `look` field, and Touch's gates as an axis on sight items from Level 3.
7. **Length.** ABRSM runs from 4 bars to a page. Your takes are 10 to 40 seconds. Sixteen bars is the most that fits; Levels 7-8 need two takes per item or a longer take.
8. **The fresh pool is the real cost of this area.** No AI-written melodies means every item is a fragment of real music. Practice, not only testing, consumes fresh items: about 150 per level per track.
9. **1 NEW step (must-have)**, plus variants. This area needs re-levelling, a tempo table and a pool.

---

## 1. The yardstick

**ABRSM Piano 2025-2026, sight-reading parameters** (a, [syllabus](https://caswells-strings.co.uk/wp-content/uploads/2025/07/ABRSM-Piano-syllabus-2025-2026.pdf); the table is cumulative; note-value symbols and a few cells did not survive extraction and are marked "?"):

| Grade | Length | Time | Keys added | Hands and position | New features |
|---|---|---|---|---|---|
| Initial | 4 bars | 4/4 (others ?) | C major, D minor | each hand separately, five-finger position | legato, staccato, f and p |
| 1 | ? | + 3/4 | G, F major; A minor | any five-finger position | occasional accidentals (minor keys), slurs, accents, mf and mp, hairpins |
| 2 | ? | | D major; E, G minor | hands together | ties, pp, dotted patterns |
| 3 | up to 8 | + 3/8 | A, B-flat, E-flat major; B minor | outside the five-finger position | two-note chords in either hand, simple 16th patterns |
| 4 | about 8 | + 6/8 | | | upbeat, chromatic notes, pauses, tenuto |
| 5 | about 8-12 | | E, A-flat major; F-sharp, C minor | | four-part chords (two notes at most in a hand), simple syncopation, slowing at the end, ff |
| 6 | about 12-16 | + 9/8, 5/8, 5/4 | C-sharp, F minor | | triplets, clef changes, right pedal |
| 7 | about 16-20 | + 7/8, 7/4 | | | tempo changes, 8va, una corda |
| 8 | about a page | ? | B, D-flat major | | three-part chords in a hand, spread chords, simple ornaments, speeding up |

The candidate has "half a minute to look through" and may try out any of it (a).

**RCM Piano 2022, sight reading** (a, [syllabus](https://teacherportal.rcmusic.com/getattachment/57f3734d-97e5-4777-b67e-4b1111ee31a3/piano-syllabus-2022-edition.pdf)). Every level has two parts: a RHYTHM to tap over a steady beat, and PLAYING.

| RCM level | Playing | Keys |
|---|---|---|
| Prep A | two four-note melodies by step, one for each hand | ? |
| Prep B | a short melody divided between the hands | ? |
| 1, 2 | 4 bars, a melody divided between the hands; from Level 2 beyond the five-finger position | C, G, F; A minor; then D minor |
| 3, 4 | 4 bars, hands together | + D major; E minor |
| 5 | 8 bars, comparable to Level 2 repertoire; OR an accompaniment realized from a lead sheet | to 2 sharps or flats |
| 6 | 8 bars, comparable to Level 3 repertoire; or lead sheet | to 3 |
| 7 | 8-12 bars, comparable to Level 4 repertoire; or lead sheet | to 3 |
| 8 | 8-12 bars, comparable to Level 5 repertoire; or lead sheet | to 4 |
| 9 | up to 16 bars, comparable to Level 6 repertoire; or lead sheet | to 5 |
| 10 | up to 16 bars, comparable to Level 7 repertoire; or lead sheet | ? |

**RSL** has Quick Study Pieces in place of sight-reading at its upper grades (a, [RSL piano syllabus](https://cloud.rslawards.com/file/download/rockschoolpianosyllabus.pdf): Grades 6 and 8 in the edition I saw; the current site says Grades 6 to 8).

RCM levels are not your levels: by the pieces each lists, RCM 3 is about your Level 2, RCM 5 your 4, RCM 7 your 5, RCM 8 your 6, RCM 10 your 8 (Round 10, a). With that conversion the two boards agree on the shape (hands apart, then divided or together, then out of position) and on the level: the hands join at ABRSM Grade 2 and RCM Level 3, both your Level 2, which is where your inventory joins them.

**Not checked:** Trinity's and LCM's sight-reading parameters; ABRSM Jazz Piano's quick study; any research on sight-reading (b: eye-hand span and pattern recognition; it would bear on the `look` field and on why fragments of real music beat random notes).

---

## 2. How Sight-reading is measured, paced and fed

**Type `sight`** (Round 1). In this order: continuity (no stop longer than a beat; a restart is a stop), notes (85 %), timing at 2 x the level's limit (Round 1). "Almost" at 1.5 x: a stop up to a beat and a half, or notes down to 77.5 %. From Level 3 one Touch gate may be added as an axis (section 6).

**One item = one fresh piece of music**, seen once. Data on every item: `bars`, `key`, `meter`, `position` (five-finger, extended, shifting), `texture` (one hand, divided, melody and held notes, two parts, chords), `features` (the ABRSM list), `density` (mean and peak), `look` (seconds), `source`.

**Tempo.** `tempo_role = type` (Round 1: a fresh item every take). The tempo record belongs to the STEP, not the item: each fresh item opens where the last items of that step were clean (Round 1's transfer for the same family, 0.9) and the step's target is the level's reading speed. The ceiling at sight is the level speed divided by 1.6:

| | L0 | L1 | L2 | L3 | L4 | L5 | L6 | L7 | L8 |
|---|---|---|---|---|---|---|---|---|---|
| Mean density at sight, notes/s, at most | 1.1 | 1.25 | 1.4 | 1.7 | 2.1 | 2.5 | 3.0 | 3.3 | 3.7 |
| Typical pulse, quarter = (start > target) | 50 > 63 | 52 > 66 | 54 > 69 | 56 > 72 | 58 > 76 | 60 > 80 | 63 > 84 | 66 > 88 | 69 > 92 |

The learner is never asked to read fast; the engine asks for steady. A take slower than the opening tempo but unbroken is still clean at that tempo and simply does not move the record.

**The look.** 30 seconds before the take, at every level, with the keyboard live (ABRSM lets the candidate try the test out). Starting sooner is allowed.

**Quick study** is the same engine with two fields changed: `look = 120` seconds with free, ungraded tries, and the item one level harder than the learner's sight level. One graded take, sight standard.

**Material.** Sight Level n reads fragments of music that a player of Level n-3 would learn (RCM's rule, a), cut by fixed rules at phrase ends. Section 7 lists sources and numbers.

---

## 3. B1. Sight-reading, Levels 0-8

Shared rows serve both tracks at every level; Jazz adds its own rows from Level 4.

| # | The item | Bars; hands; position | Keys; meter | Features that are new | Id |
|---|---|---|---|---|---|
| **L0** | single notes on the treble staff, then the bass staff: play what is shown | 1 note at a time | C position | finding a note from the page | k-first-7; k-first-8, moved from L1 |
| | five-finger melodies | 4; each hand alone; five-finger | C major, D minor; 4/4 | quarter and half notes; legato and staccato seen | control-11 |
| **L1** | five-finger reading in any position | 4; each hand alone | + G, F, A minor; + 3/4 | an accidental in minor; slurs | k-read-1 |
| | a melody that passes from one hand to the other | 4; divided | the same | reading across the two staves (RCM Levels 1-2) | k-read-1 (divided variant) |
| | 8ths and rests | 4; each hand alone | the same | 8th pairs, quarter rests | k-read-2 (at the Level 1 ceiling) |
| **L2** | a melody over held notes | 4; together | + D; E, G minor | the hands at once, one of them still | k-read-4 |
| | wider range, mixed rhythms, hands together | 4; together; five-finger with one extension | the same | ties, dotted quarter and 8th | control-12 |
| **L3** | position shifts | up to 8; each hand, then together | + A, B-flat, E-flat; B minor; + 3/8 | leaving the five-finger position | k-read-3, moved from L2 |
| | a melody over a moving bass | up to 8; together | the same | two moving parts | k-read-5 |
| | keys with sharps and flats, accidentals | up to 8; together | the same | key signatures of two and three | k-read-6 |
| **L4** | minor keys with an upbeat and chromatic notes | 8; together | all keys so far; + 6/8 | upbeat, chromatic notes, a pause | k-read-7 |
| | two-note chords over a bass | 8; together | the same | double notes in the right hand | k-read-9, moved from L6 |
| | 6/8, read in two | 8; together | the same | compound time | k-read-10 (plain sight variant in 6/8) |
| **L4 J** | a lead sheet: the melody with roots in the left hand | 8; together | C, F, G, B-flat | chord symbols read in time | NEW R-1 |
| **L5** | left-hand chords under a melody | 8-12; together | + E, A-flat; F-sharp, C minor | four-part chords, two notes in a hand | k-read-8 |
| | simple syncopation; a slowing at the end | 8-12; together | the same | a tied off-beat | control-12 (Level 5 variant) |
| **L5 J** | a lead sheet: the melody over shells | 8; together | to 2 flats or sharps | RCM's Level 5 lead-sheet test | R-1 (shell variant) |
| **L6** | four voices: a chorale texture | 8-12; together | + C-sharp, F minor | two voices in each hand | k-read-11, moved from L7 |
| | triplets, a clef change, pedal marks | 12-16; together | + 9/8, 5/8, 5/4 | the pedal read from the page | k-read-5 (Level 6 variant) |
| | QUICK STUDY: 3/4 and 6/8 | 16; together | Level 7 keys | two minutes, free tries, one take | k-read-10 |
| **L6 J** | a chart with the band: slashes, symbols and three written hits | 12; together | to 3 | reads rhythm and harmony, plays own voicings | k-read-14 (simple variant) |
| **L7** | changing meters: 4/4, 3/4, 2/4 | 16; together | all so far; + 7/8 | meter changes, a tempo change, 8va | k-read-13, moved from L8 |
| | a 16-bar fragment of a Level 4 piece, with its marks | 16; together | the same | real texture at length | a variation of a library piece |
| **L7 J** | a lead sheet with band hits | 16; together | to 4 | syncopated hits with the band | k-read-14, moved from L8 |
| **L8** | written-out ornaments: mordents, turns, a trill | 12-16; together | + B, D-flat | ornaments in time | k-read-12 |
| | three-note chords in a hand, spread chords | 16; together | any | full chords at sight | k-read-8 (Level 8 variant) |
| | QUICK STUDY: any key | 16-24; together | any | two minutes, free tries, one take | k-read-15 |
| **L8 J** | an unseen lead sheet with repeats, first and second endings and a coda: melody over rootless voicings | 16-32; together | any | reads the form | R-1 (form variant) |

### B2. What a player must show to move up

Six of eight fresh items clean, at most one "not", in three sessions, at the level's reading speed.

| To leave | Classical | Jazz |
|---|---|---|
| L0 | four bars in C position, each hand, without a stop | the same |
| L1 | any five-finger position; a melody divided between the hands | the same |
| L2 | hands together, one hand holding | the same |
| L3 | eight bars out of position in a key of two or three sharps or flats | the same |
| L4 | eight bars in minor with chromatic notes; 6/8 | + a melody with roots from a lead sheet |
| L5 | chords under a melody; syncopation | a melody over shells from a lead sheet |
| L6 | a chorale texture; pedal read; one quick study | a chart with written hits, with the band |
| L7 | sixteen bars with meter and tempo changes | a lead sheet with hits, sixteen bars |
| L8 | ornaments; full chords; one quick study in any key | an unseen lead sheet with its form, at once |

---

## 4. B3. Audit of the inventory (Sight-reading)

### 4.1 Wrong level (against ABRSM's table)

| Id | Today | Should be | Why |
|---|---|---|---|
| k-first-8 | L1 | L0 | control-11 already asks the left hand to read at L0 |
| k-read-3 | L2 | L3 | leaving the five-finger position is Grade 3 |
| k-read-9 | L6 | L4 | two-note chords are Grade 3 |
| k-read-11 | L7 | L6 | four-part chords with two notes in a hand are Grade 5 |
| k-read-13 | L8 | L7 | tempo and meter changes are Grade 7 |
| k-read-14 | L8 | L7, with a simpler form at L6 | the only Jazz step cannot be the last |
| k-read-7 "minor keys" | L4 | stays, redefined | minor keys are read from the first grade (D minor at Initial); what is new at L4 is the upbeat and chromatic notes |
| 6/8 inside k-read-10 | L6 | plain sight at L4 | 6/8 is Grade 4; the quick-study format stays at L6 |

### 4.2 Tempo

| Id | Level | Notes/s today | Ceiling at sight | |
|---|---|---|---|---|
| k-read-2 | 1 | 2.8 | 1.25 | 2.2 times |
| k-read-3, k-read-4 | 2 | 2.9, 2.8 | 1.4 | 2 times |
| k-read-5, k-read-6 | 3 | 2.9 | 1.7 | 1.7 times |
| k-first-7, k-first-8, k-read-1 | 0-1 | 1.4 | 1.1, 1.25 | 12-27 % over |
| k-read-10 | 6 | 3.3 | 3.0 | 10 % over; as a quick study it has free tries, so acceptable |
| k-read-12 | 8 | 4.8 | 3.7 mean | acceptable if 4.8 is the peak inside an ornament |
| k-read-7, k-read-8, k-read-9, k-read-11 | 4-7 | 1.4, 0.7, 1.4, 1.3 | 2.1 to 3.3 | far UNDER: the ladder falls where it should rise |

The fall at Levels 4-5 is partly honest (chords are few events a second but several notes each). Counting notes, not events, k-read-8 at Level 5 is about 2.0 a second. The table of section 2 is in notes a second and applies to all.

### 4.3 Data that is missing

- No `bars`, `look`, `position` or `features` on any step: the engine cannot tell a Level 2 item from a Level 5 one except by its step id.
- No dynamics or articulation is asked at sight, though every ABRSM test carries them from the first grade.
- "Quick study" is a title, not a rule: nothing says how it differs from the other steps.
- Tracks: 18 steps are tagged for both tracks at every level, so the Jazz level "of its own" from Level 4 has nothing of its own until Level 8.
- No statement of where fresh items come from.

### 4.4 Duplicates, wrong area

- control-11 and k-read-1 are the same task at L0 and L1; keep both, as "C position" and "any five-finger position".
- k-first-7 and k-first-8 are note-FINDING, not sight-reading (no pulse, no continuity). They are the right entry to this area and belong at L0; they should be measured as type `untimed`.
- Elsewhere: Comping's unseen chart (C-6, Round 6) and Solo piano's "reharm at sight" (k-rbr-42) are sight tasks filed in other areas. They stay there; their takes should give this area evidence.

---

## 5. B4. Gaps: new steps and variants

| NEW | Definition |
|---|---|
| **R-1** lead sheet at sight | a fresh 8-bar lead sheet (public-domain melody, chord symbols above); look 30 s; right hand plays the melody as written; left hand: L4 the root of each chord on its beat; L5 a two-note shell; L6 shells in the Charleston with the band; L8 rootless voicings, and the sheet has repeats, endings and a coda (16-32 bars). Melody graded as sight (85 %, no stop over a beat); left hand graded as chords: the right pitch classes for each symbol on the right beat, 85 %. Keys by level (C, F, G, B-flat; then to 2, 3, any). L4-8, Jazz. **Must.** New exercise on public-domain songs |

**Variants that need no new id:**

| Variant | Of | Level | Mark |
|---|---|---|---|
| a melody divided between the hands | k-read-1 | 1 | must (RCM's Level 1-2 form; the bridge to hands together) |
| plain 6/8 at sight | k-read-10 | 4 | must |
| a chart with slashes and three written hits | k-read-14 | 6 (Jazz) | must |
| syncopation and a slowing at the end | control-12 | 5 | nice |
| triplets, clef change, pedal marks | k-read-5 | 6 | must (Classical L6 otherwise has one sight step) |
| a 16-bar fragment of a library piece three levels down | the library | 7 | must (Classical L7 otherwise has one step) |
| three-note and spread chords | k-read-8 | 8 | nice |
| the marks: one Touch gate on a sight item (loud or soft as written, short or long as written) | every step | from 3 | nice; never fails an item below Level 5, only shows in feedback |

**Zeros and thin levels judged.** No level is empty. Levels 4, 5 and 7 have one step each today; after the moves and variants every level has two or three shared rows, and Jazz has one row of its own at every level from 4.

**Rhythm at sight.** RCM tests a tapped rhythm at every level (a). In your map that is Time > Subdivision with fresh items, not this area. I add nothing here; Round 12 checks that Round 4's steps cover it.

---

## 6. B5. Classical and Jazz; and what Improvisation needs and gives

| Topic | Classical | Jazz |
|---|---|---|
| Levels 0-3 | identical | identical |
| What is on the page | two staves, every note written | one staff and symbols; or slashes, symbols and hits |
| What is read | pitches in both hands, marks, pedal | a melody, a harmony to be realized, a form |
| What is free | nothing | the voicing and, from Level 6, the comping rhythm between the hits |
| Rhythm | as written | written even 8ths played with the swing of Round 4 when the chart says swing |
| Top of the ladder | a page with ornaments and full chords | an unseen lead sheet with its road map, played at once |
| Level | its own; for many Jazz learners two or three levels under their playing | its own; the two-staff level may stay low without blocking anything (your rule: an exercise must not be blocked by weak reading) |

**Improvisation needs from this area:** reading a chart's form and symbols in time (R-1, and k-read-14), so that a new tune can be played on the day it is met. **It gives:** nothing. No left-hand role is involved beyond R-1's left hand, which is graded here as reading, not as a role.

---

## 7. The fresh pool (your rules: fresh only; no AI-written melodies)

| Sight level | Source (all public domain or already in your library) | Cut |
|---|---|---|
| 0-1 | every stepwise and skipping pattern of 4 bars in a five-finger position (an enumeration); the first exercises of Beyer, Köhler, Gurlitt, Türk, Czerny, one hand at a time | 4 bars |
| 2 | the same books, both hands; simple duets' primo parts | 4 bars |
| 3-4 | Level 0-1 pieces and etudes of your library and their neighbours in the same books | 8 bars at a phrase end |
| 5-6 | Level 2-3 pieces: sonatina movements, minuets, Burgmüller, Czerny's melodic studies; hymn settings and Bach chorales for the four-voice texture | 8-16 bars |
| 7-8 | Level 4-5 pieces: sonatinas, little preludes, inventions, Schumann's Album for the Young | 16 bars; two takes for longer |
| Jazz 4-8 | public-domain songs and blues as lead sheets | 8-32 bars |

A piece the learner has played is not fresh for them: the pool must exclude their own repertoire and anything served in the last 12 months. A transposed repeat counts as fresh only after 30 days (c).

**Size (c).** A learner who reads 5 fresh items a day for a month uses 150. Target: 150 items per level per track as a floor, 300 for comfort. The books named for Levels 0-2 alone hold several hundred short pieces; cut into 4-bar units, well over a thousand items.

---

## 8. Parameter table for the engines: Sight-reading

| Parameter | L0 | L1 | L2 | L3 | L4 | L5 | L6 | L7 | L8 |
|---|---|---|---|---|---|---|---|---|---|
| Bars | 4 | 4 | 4 | up to 8 | 8 | 8-12 | 12-16 | 16 | 16, or more in two takes |
| ABRSM length, for comparison (a) | 4 | ? | ? | up to 8 | about 8 | 8-12 | 12-16 | 16-20 | a page |
| Hands | each alone | alone; divided | together, one holding | together | together | together | together | together | together |
| Position | five-finger | any five-finger | one extension | shifting | free | free | free | free | free |
| Keys added (a) | C; D minor | G, F; A minor | D; E, G minor | A, B-flat, E-flat; B minor | - | E, A-flat; F-sharp, C minor | C-sharp, F minor | - | B, D-flat |
| Meters added (a) | 4/4 | 3/4 | - | 3/8 | 6/8 | - | 9/8, 5/8, 5/4 | 7/8, 7/4 | - |
| Chords | - | - | held notes | two notes | two notes | 2 + 2 | four voices | four voices | three in a hand, spread |
| Mean density at sight, notes/s, at most | 1.1 | 1.25 | 1.4 | 1.7 | 2.1 | 2.5 | 3.0 | 3.3 | 3.7 |
| Pulse, start > target | 50 > 63 | 52 > 66 | 54 > 69 | 56 > 72 | 58 > 76 | 60 > 80 | 63 > 84 | 66 > 88 | 69 > 92 |
| Look, seconds | 30 | 30 | 30 | 30 | 30 | 30 | 30; quick study 120 | 30 | 30; quick study 120 |
| Notes, at least (frozen) | 85 % | 85 % | 85 % | 85 % | 85 % | 85 % | 85 % | 85 % | 85 % |
| Longest stop (frozen) | 1 beat | 1 beat | 1 beat | 1 beat | 1 beat | 1 beat | 1 beat | 1 beat | 1 beat |
| Timing limit (2 x the level's) | 24 % | 24 % | 18 % | 18 % | 14 % | 14 % | 11 % | 11 % | 11 % |
| Marks graded (one Touch gate) | - | - | - | shown | shown | counted | counted | counted | counted |
| Material from playing level (RCM, a) | primers | primers | primers | 0 | 1 | 2 | 3 | 4 | 5 |
| Fresh items to pass (frozen) | 6 of 8 | 6 of 8 | 6 of 8 | 6 of 8 | 6 of 8 | 6 of 8 | 6 of 8 | 6 of 8 | 6 of 8 |
| Jazz, own row | - | - | - | - | melody + roots | melody + shells | chart with hits | lead sheet with hits | lead sheet with form |

Engine roles: type `sight` (k-first-7, k-first-8: `untimed`); `tempo_role = type` with the record on the step; `untimed_first = false`; promotion by the fresh-item rule; quick study = two fields (`look`, item level + 1). The variation engine adds one feature of the level at a time to the items it picks (a new key, then a new meter, never both first). No exception.

---

## 9. Checks

**The rules run on three players.**

| Rule | Beginner (sight L1) | Middle (playing L4 Jazz, sight L2) | Strong (sight L7, Classical) |
|---|---|---|---|
| Item | k-read-1: four bars in G position, right hand | k-read-4: a melody over held notes, four bars in D | k-read-13: sixteen bars, 4/4 to 3/4, at Level 4 texture |
| Opening | last items clean at 56: the next opens at 56 x 0.9 for a new key = 50, the floor of the range | the learner's playing level is 4, but the SIGHT record is what counts: opens at 54 | last items clean at 80: opens at 76 after the meter feature is added (0.95) |
| After a clean item | 50 > 56 > 60 > 66 over the next items | 54 > 58 > 63 > 69 | 76 > 84 > 88 |
| A miss | every note right, but a stop of two beats before bar 3: **not**. "Continuity: you stopped for 2 beats before bar 3; 1 is allowed" | 13 of 16 notes (81 %), no stop: **almost**. "Notes: 81 %, 85 needed; the misses were all in the left hand" | 93 % of notes, no stop, but the 3/4 bars were played as 4/4: timing outside the limit in 4 bars: **not**. "Timing: bars 9-12 are in 3/4" |
| Next | a fresh item at the same tempo; after two "not" the engine eases the form (two bars) before the tempo | a fresh item; weaker-hand rule gives the next item a left-hand melody | a fresh item with the same feature; no new feature until this one is clean twice |
| Pass | 6 of 8 fresh | 6 of 8 fresh; the gap between playing 4 and sight 2 blocks nothing | 6 of 8 fresh |

Sense check: the beginner's "not" with every note right is the frozen rule working as intended (continuity before notes), and the feedback says so in one line. The middle player shows why this area keeps its own level.

**Other checks.**

- Every id cited exists in the inventory (script). New: R-1.
- Equal depth: two or three shared rows at every level 0-8; one Jazz row at each of Levels 4-8.
- No engine logic added: the look, the item fields and the quick study are data; freshness is the existing rule.
- Left hand: R-1's left hand is graded as reading. No role is placed in Improvisation.
- Copyright and no-AI rule: section 7 names every source.
- Agrees with Round 1 (reading factor 1.6; continuity first), Round 3 (Touch gates as axes), Rounds 2 and 5 (reading keys follow ABRSM's own table and stay within one level of the keys Technique has opened; D minor at Level 0 is a white-key five-finger position), Round 7 (lead-sheet playing), Round 8 (the public-domain pool).

**Collected for Part C.** (1) "At sight" is a condition that appears in four areas (here, Comping C-6, Solo piano k-rbr-42, By ear's fresh items): it may be an axis as much as an area. (2) Note-finding (k-first-7, -8) and sight-reading are different skills in one sub-area. (3) Rhythm reading sits in Time. (4) Jazz reading overlaps Solo piano and Comping by nature. (5) The take limit of 40 seconds is shorter than ABRSM's tests from Grade 7.

**Needs your data.** Clean rates by density at sight (does 1.6 hold, or is it nearer 2 at Levels 0-2?); how many fresh items a learner uses a week; whether the look is used (time from display to first note); how far sight level trails playing level in your learners (RCM implies three levels).

**Not checked.** Trinity and LCM sight-reading parameters; the cells of the ABRSM table marked "?"; ABRSM Jazz Piano quick study; RSL's current quick-study rules by grade; sight-reading research.

[Back to contents](#contents)


---

<a id="round-10"></a>

# Round 10 of 12: Repertoire (Pieces, Etudes, Standards, From memory)

Same frame, engines and marks: **(a)** source checked now, **(b)** known, not checked now, **(c)** my judgement. Your boundary: whole pieces. Your frozen rules: a level needs 3 learned pieces, plus etudes in Classical (1 at Levels 0-2, 2 of different kinds from Level 3); in Jazz 2 standards per level. Learned = one continuous clean run of the whole piece at the target, 95 % of the notes, in time. Ornaments are optional for "learned" and required for "fully learned". Playing from memory is a separate achievement. Repertoire is shown beside the course level and is not tested by the level test.

This area is different in kind: it has 11 drill steps, and its real inventory is the library (233 pieces, 128 etudes, 84 standards and forms). So this round audits the LIBRARY and the rules around it. I checked the library against RCM's 2022 repertoire lists this round (a).

---

## 0. In brief (for the phone)

1. **Your pass rule is RCM's rule.** Three pieces; one etude at the lower levels and two from Level 3: that is exactly what RCM's syllabus asks (a). What RCM adds and you lack: the three pieces must come from three different lists (Baroque, Classical, Romantic and later). Without that, a learner can pass a level on three Bach inventions or three rags.
2. **The library's levels are sound.** Of 35 library works or groups I could find in RCM's graded lists, 34 sit within one level of RCM once RCM's ten levels are laid over your eight; one (Joplin's Solace) is three levels low. That is strong agreement, and it also gives the conversion table that Rounds 8 and 9 needed (section 1).
3. **17 of the 52 Level 8 pieces are beyond Level 8, and 14 more need checking.** RCM lists them for its diploma, not for its Level 10: the Pathétique, Mozart's K. 331 and K. 457, the Fantaisie-Impromptu, Brahms's Intermezzo in A, and the F-sharp minor Toccata (a); the 14 further entries are single movements of Partitas, which RCM lists whole for its diploma. And all six Level 8 etudes are Chopin études, which RCM lists only as diploma concert etudes (a). Level 8 therefore has no etude a Level 8 player can pass.
4. **One work is counted as many pieces.** K. 331 is eight entries at Level 8 (the theme, six variations, the finale); Clementi's Sonatina in C is three at Level 2. Three variations of one movement would pass a level. Each work needs a `work` tag, and at most one entry per work should count.
5. **Level 4 is the thin level:** 8 pieces, five of them chorales and one Romantic piece. Level 5 has 32.
6. **Jazz cannot pass Level 8 and barely Level 7.** The rule asks for 2 standards per level; Level 8 holds one tune (Giant Steps, twice), Level 7 holds three distinct sets of changes. Nine standards also look misplaced, Donna Lee at Level 4 most of all.
7. **"Learned" is undefined for a standard.** A classical piece is a text; a standard is changes, and most of yours have no melody for copyright reasons. I define a standard's run as data: a fixed order of choruses (comp, solo, and the head where the melody is public domain), each graded by the engines of Rounds 6 and 7 and by Improvisation's rules.
8. **Memory is RCM's too:** rewarded up to its Level 7, required from its Level 8, which is your Level 6 (a). I give From memory four measurable steps and the same shape: optional, then counted, then expected for one piece from Level 6.
9. **A piece's target tempo needs a rule.** Pieces are faster than the scales of their grade (an invention at Level 5 runs at 6.7 notes a second where the scale speed is 4.0). So the scale table cannot cap a piece. Proposal: learned = 85 % of the mark, fully learned = the mark; the load cap becomes a CHECK on the piece's level, not a limit.
10. **The 11 drill steps are a leftover.** Five disagree with the library about their own level, one is an etude filed as a piece, one depends on protected melodies. Every library piece should expose its sections through the same data; the eleven can go.

---

## 1. The yardstick, and the RCM conversion

**RCM Piano Syllabus 2022** (a, [syllabus](https://teacherportal.rcmusic.com/getattachment/57f3734d-97e5-4777-b67e-4b1111ee31a3/piano-syllabus-2022-edition.pdf)).

| RCM level | Repertoire | Etudes | Memory |
|---|---|---|---|
| Prep A, B | 3 | none | rewarded: 2 marks a piece |
| 1, 2 | 3, one from each of Lists A, B, C | 1 | rewarded |
| 3 to 7 | 3, one from each list | 2 | rewarded |
| 8 | 4 (Lists A to D) | 2 | required: marks are deducted otherwise |
| 9 | 4 | 2 | required |
| 10 | 5 (Lists A to E), within 30 minutes | 2, technically contrasting | required |
| Diploma (ARCT) | 6 | - | required: zero for a piece with the score |

Etudes need not be memorized at any level (a).

**Where RCM lists the works of your library** (a; "your level" is the library's):

| Work | RCM | Yours | | Work | RCM | Yours |
|---|---|---|---|---|---|---|
| Schumann, Soldiers' March | 2 | 2 | | Bach, Inventions 1, 4, 8 | 7 | 5 |
| Petzold, Minuets in G and G minor | 3 | 2 | | Beethoven, Für Elise | 7 | 5 |
| Clementi, Sonatina in C, first movement | 3 | 2 | | Chopin, Prelude in E minor | 7 | 5 |
| Beethoven, Sonatina in G | 3 | 2 | | Mendelssohn, Venetian Boat Song op. 30 no. 6 | 7 | 5 or 6 |
| Schumann, Melody | 3 | 2 | | Bach, the other Inventions | 8 | 6 (no. 12: 7) |
| Tchaikovsky, Morning Prayer | 3 | 2 | | Mozart, K. 545 | 8 | 5 and 6 |
| Burgmüller, Arabesque (etude) | 3 | 2 | | Chopin, Waltz in B minor | 8 | 6 |
| Schumann, The Wild Horseman | 4 | 3 | | Liszt, Consolation no. 1 | 8 | 6 |
| Tchaikovsky, Old French Song | 4 | 3 | | Schumann, An Important Event | 8 | 6 |
| Schumann, First Loss | 4 | 4 | | Czerny, op. 299 no. 3 (etude) | 8 | 6 |
| Burgmüller, Ballade (etude) | 4 | 4 | | Chopin, "Raindrop" Prelude | 9 | 7 |
| Beethoven, Sonatina in F | 5 | 4 | | Mendelssohn, op. 19 no. 1 | 9 | 7 |
| Bach, Little Prelude BWV 939 | 5 | 5 | | Liszt, Consolation no. 4 | 9 | 7 |
| Burgmüller, Harmony of the Angels (etude) | 5 | 5 | | Joplin, The Easy Winners | 9 | 7 |
| Schumann, Of Foreign Lands and Peoples | 6 | 5 | | Bach, Prelude and Fugue in C minor, WTC I | 9 | 8 (prelude) |
| Czerny, op. 139 no. 51 (etude) | 6 | 5 | | Liszt, Consolation no. 3 | 10 | 8 |
| | | | | Schubert, Impromptus in G-flat and A-flat | 10 | 8 |
| | | | | Debussy, Arabesque no. 1; Clair de lune | 10 | 8 |
| | | | | Joplin, Solace | 10 | **5** |

**The conversion this gives** (a for the pairs, c for the rounding):

| RCM | Prep | 1-2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | Diploma |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Your level | 0 | 1 | 2 | 3 | 4 | 4-5 | 5 | 6 | 7 | 8 | beyond 8 |

This is a conversion by REPERTOIRE. By scale speed the two boards line up differently: RCM's Level 8 scales run at ABRSM's Grade 8 speed (Round 1), and RCM goes on to 6.9 and 8.0 notes a second at its Levels 9 and 10. So RCM asks more speed than ABRSM for the same pieces. Your level speeds are ABRSM's; I leave them and list the question in Round 12.

**ABRSM** asks for three pieces, one from each of three lists, and does not require memory (b, not re-checked this round). **ABRSM Jazz Piano** (Grades 1-5) asks for three tunes, one each from Blues, Standards and Contemporary Jazz, all with improvisation and all played UNACCOMPANIED; the head is printed with its voicings (a, [syllabus extract](https://www.scribd.com/document/426160170/jazzpianofull-pdf), [publisher's summary](https://www.scorestore.co.uk/piano-jazz-exam-material.html)). Two things follow for you: three tunes of three kinds against your two of any kind; and no band, where your standards run with one. I keep the band as the default (it is what your Comping engine measures) and add "band off" as a variant of the run from Level 5: then the left hand must carry the bass or stride of Round 7. **Trinity, RSL, LCM** repertoire rules: not checked.

---

## 2. How Repertoire runs on the six engines

**A piece is data, like any step:** `work`, `list` (A Baroque, B Classical, C Romantic and later, D rag and jazz-age), `level`, `bars`, `mark` (the tempo printed or accepted), `free_time`, `sections` (bar ranges), `ornaments`, `pedal`, `melody_source`, and for each section its density, complexity and the technique families found in it (your code already finds scale, arpeggio and chord figures in a piece).

**The coach ladder** (data field `ladder`; your piece coach, said as parameters):

| Rung | What | Opens the next when |
|---|---|---|
| 1 | a section, each hand | clean at 60 % of the target |
| 2 | a section, hands together | clean at 80 % |
| 3 | two sections joined | clean at 85 % |
| 4 | halves | clean at 90 % |
| 5 | the whole, one run | clean at the target: LEARNED (frozen) |
| 6 | the whole with ornaments, marks and pedal as written, at the mark | FULLY LEARNED |
| 7 | the whole, score hidden | FROM MEMORY (section 6) |
| 8 | the whole, cold, 30 days later | KEPT (Round 1's proposal: one per level) |

**Tempo engine.** `tempo_role = piece`. Target for "learned" = 0.85 x `mark`; for "fully learned" = `mark`. A section's opening tempo comes from the same rule as everywhere: the best related record (the technique family found in the section, or the previous section of the same piece), times the transfer of Round 1. So a section that is a C major scale opens high for a learner whose C major scale is fast. Steps up and down as everywhere.

**The load cap is a check here, not a limit.** Pieces run faster than the scales of their grade. If a piece's densest bars at the learned target exceed 1.6 x the level's speed (Round 1's peak cap), the library flags it: its level is low or its mark is high. Run on your eleven drill steps (section 7.1) the check finds two faults, both real.

**Measurement.** Type `piece`: notes 95 % (frozen); timing at the level's limit, or off where `free_time` is set; continuity: no stop over a beat and no restart; hands together. Pedal, dynamics and note length count only on rung 6.

**Passing.** Exception X3 of Round 1 stands: one run, no promotion round, no keys, no variation. Proposed additions, both parameters: `min_lists` and "one entry per `work`" (section 3).

**Variation.** None towards "learned". The first 8 bars of a learned piece carry Touch and Time axes (your section 10; Rounds 3 and 4), and that evidence never returns here.

**Selection.** Repertoire takes its share of the workout (Round 1, A7); inside it the engine serves the rung that is owed, then the piece nearest to "learned".

---

## 3. Repertoire > Pieces

### B1. What each level asks, and what the library offers

| Level | Asked (frozen) | Proposed: different lists among the 3 | Library today, by list A / B / C / D | Section length | Notes |
|---|---|---|---|---|---|
| 0 | 3 pieces | 1 | 0 / 3 / 13 / 0 (16) | 2-4 bars | no Baroque piece exists at this level; none is needed |
| 1 | 3 | 2 | 5 / 3 / 2 / 0 (10) | 4 | |
| 2 | 3 | 2 | 5 / 5 / 4 / 0 (14) | 4 | Clementi's sonatina is 3 of the 5 in List B |
| 3 | 3 | 3 | 14 / 2 / 3 / 0 (19) | 4 | only Kuhlau in List B |
| 4 | 3 | 3 | 5 / 2 / 1 / 0 (8) | 4-8 | **thin: one Romantic piece, five chorales** |
| 5 | 3 | 3 | 23 / 4 / 3 / 2 (32) | 8 | |
| 6 | 3 | 3 | 25 / 6 / 9 / 8 (48) | 8 | |
| 7 | 3 | 3 | 19 / 2 / 7 / 6 (34) | 8 | |
| 8 | 3 | 3 | 25 / 16 / 9 / 2 (52) | 8-16 | 17 are beyond the level; 8 entries are one sonata |

Counts by list are by composer from your section 15 (script; the assignment of a composer to a list is mine): A = Bach, Handel, Petzold, Scarlatti and the anonymous notebook pieces; B = Türk, Clementi, Kuhlau, Mozart, Beethoven; D = Joplin, Turpin, Confrey, Johnson; C = the rest.

**Jazz.** Your rule for Jazz is standards, not pieces, so the zeros for Pieces (Jazz) at Levels 0, 2-5, 7 and 8 are CORRECT as a requirement. They are not harmless: a Jazz learner then owns no written piece, and your "learned pieces as material" for Touch and Time (section 10) has nothing to work on. Proposal: tag the Level 0-2 library pieces for both tracks (every other area is shared below Level 3), and tag the rags (Joplin, Turpin, Confrey, Johnson; Levels 5-8) for both tracks as optional Jazz pieces. Levels 3-4 then still lack a Jazz piece: see gaps.

### B2. What a player must show to move up (Pieces)

Three pieces learned (rung 5), from the number of lists in the table, no two from one work; one of them kept (rung 8) before the NEXT level's pieces count. Classical adds the etudes of section 4. Fully learned and from memory are shown as separate marks on the piece and never block.

---

## 4. Repertoire > Etudes (Classical)

**How an etude differs from a piece, as data:** `tempo_role = climb`, and the target is set like a technique step's: the tempo at which its densest bars meet the level's peak load, or 0.85 x the mark, whichever is lower. An etude is technique material, so the level's speed does apply to it. Czerny's own marks are famously fast (b); this keeps them from being asked.

**Kinds.** Today two: [fingers] and [figures]. The frozen rule "2 of different kinds" then means one of each, always. Six tags say more and cost nothing: scales and runs; broken chords and arpeggios; double notes and chords; repeated notes and staccato; left hand; melody and accompaniment (the Burgmüller kind). An etude's takes give tempo evidence to the Technique family of its tag.

| Level | Asked (frozen; RCM agrees, a) | Library today | Section | Notes |
|---|---|---|---|---|
| 0 | 1 | 15 (Czerny, Practical Method) | 4 bars | |
| 1 | 1 | 30 (Czerny) | 4 | |
| 2 | 1 | 25 (Burgmüller, Czerny) | 4 | La Candeur also appears as a "piece" drill step |
| 3 | 2 of different kinds | 17 (Burgmüller, Czerny's melodic studies) | 4-8 | |
| 4 | 2 | 12, of which 6 are Joplin's School of Ragtime exercises | 8 | the ragtime exercises are RHYTHM studies; as "fingers" they mislead. They are good Time material and the only Level 4 material a Jazz learner could share |
| 5 | 2 | 10 (Burgmüller, Czerny, Heller) | 8 | |
| 6 | 2 | 7 (Czerny op. 849, op. 299; Scriabin) | 8 | Scriabin's C-sharp minor étude is a slow chordal piece, not a "fingers" etude, and harder than Level 6 (b) |
| 7 | 2 | 6 (Czerny op. 849, op. 740) | 8 | enough, barely: three of each kind |
| 8 | 2 | 6, all Chopin | 8-16 | **none is a Level 8 etude** (RCM: diploma concert etudes, a). Level 8 needs etudes: Czerny op. 740, Cramer, Clementi's Gradus, Moszkowski op. 72 are public domain (b; levels to be checked) |

**B2.** The level's number of etudes at their targets (rung 5), of different tags from Level 3. No memory (RCM, a).

---

## 5. Repertoire > Standards (Jazz)

### 5.1 What "a standard, learned" means

One continuous run with the band, at the tune's band tempo for the level, in this order of choruses. Each chorus is graded by an engine that already exists; the run is clean when every chorus is.

| Level | The run | Graded by |
|---|---|---|
| 0 | 2 choruses of a blues or vamp: (1) roots or two-note shells, one a bar; (2) an improvised line under one rule, left hand holding shells | Round 6 groove; Round 7 S-1 |
| 1 | the same on a vamp or modal tune, 8 or 16 bars | the same |
| 2 | 2 choruses: (1) shells in the Charleston; (2) solo over held shells | Round 6 C-2; S-1 |
| 3 | 3 choruses: comp in shells with two rules; solo, two rules; comp | Round 6 C-4; S-1 |
| 4 | 3 choruses: comp; solo over Charleston shells; comp. With a public-domain melody: head, solo, head | C-4; Round 7 layers R4, R5 |
| 5 | the same in rootless voicings; chart hidden for the last chorus | Round 7; section 6 |
| 6 | 4 choruses: head or comp, two solo choruses, head or comp; chart hidden | the same |
| 7 | 4 choruses at 160 or more, three rules in the solo; chart hidden | the same |
| 8 | 4 choruses at the tune's real tempo; or a ballad with a double-time chorus; from memory | the same |

Rules for the solo choruses are Improvisation's, used as data at the learner's level there. The left hand under the solo is Solo piano's role (your boundary). No melody is needed unless `melody_source` is public domain.

### 5.2 The library of standards, checked against Round 5's progression ladder (c)

A tune's level should be the highest of: its hardest progression (Round 5), its tempo band, its form.

| Tune | Today | Should be | Why |
|---|---|---|---|
| Donna Lee | 4 | 7 | fast bebop changes with chains of ii-Vs |
| Groovin' High | 3 | 5 | ii-Vs to remote degrees |
| I Got Rhythm; Rhythm changes (three entries) | 4 | 5, and one entry | two chords a bar; your own Improvisation forms meet rhythm changes at 5 (5b) and 7 (7a) |
| Stella by Starlight; Have You Met Miss Jones? | 5 | 6 | remote ii-Vs; a bridge moving by major thirds |
| Along Came Betty | 6 | 7 | non-functional changes |
| Countdown | 7 | 8 | Coltrane changes at speed |
| Blue Bossa | 5 | 4 | minor ii-V and one key change: a first-year tune (b) |
| There Will Never Be Another You | 6 | 5 | diatonic with secondary dominants |
| Autumn Leaves | 3 | 3 or 4 | needs the minor ii-V-i, which Round 5 opens at 4; at 3 only with the app supplying voicings |
| Cantaloupe Island, Maiden Voyage | 1, 2 | stay, as vamps | sus chords are Level 4 voicings; here the voicing must be given |
| So What / Impressions; Impressions | 1 | one entry | the same changes |
| Cherokee; Ko-Ko | 7 | one set of changes | Ko-Ko is played on Cherokee's changes (b) |
| Giant Steps; Giant Steps (slow practice) | 8 | one tune | the slow form is a tempo, not a tune |

**Supply after these moves** (distinct sets of changes): Level 0: 3; 1: 4; 2: 14; 3: 12; 4: 16; 5: 16; 6: 8; 7: 4; 8: 2 (Giant Steps, Countdown). The rule asks for 2: every level can now be passed, Level 8 with no choice. Two or three more Level 8 sets of changes would give one (chords only, so no copyright question by your own practice).

**B2.** Two standards run as in 5.1, in the tune's key; from Level 5 one of them also in a second key (Round 5's key rule, lightly).

---

## 6. Repertoire > From memory (shared; 0 steps today)

Memory is the display "from memory" (your section 11) applied to a learned piece: the score is hidden and the same `piece` measures run. Four steps, all NEW, all data on the piece:

| NEW | What | Measured |
|---|---|---|
| **Y-1** a section from memory | one section of a learned piece, score hidden | `piece` measures on the section |
| **Y-2** the whole from memory | rung 7 | the frozen "learned" measures, score hidden |
| **Y-3** start anywhere | the app names a section mark; the learner starts there, score hidden; three marks in a row | the first two bars from each mark, notes 95 % |
| **Y-4** from memory, cold, a week later | rung 7 again after 7 days without the piece | as Y-2, first take |

For a standard, "from memory" is the chart hidden: the changes are comped through one chorus (Y-2), then in a second key from Level 6.

| Level | Classical | Jazz |
|---|---|---|
| 0-2 | optional: Y-1 on one piece | optional: a 12-bar blues without the chart |
| 3-5 | counted: Y-2 on one of the three pieces earns the level's memory mark | from 5: the last chorus of each standard without the chart |
| 6-8 | expected: Y-2 and Y-3 on one piece per level; Y-4 for the "kept" piece | both standards without the chart; one in a second key |

"Expected" means the level's Repertoire badge shows it as missing; it still does not block (your rule: a separate achievement). RCM turns memory from rewarded to required at its Level 8, your 6 (a).

---

## 7. B3. Audit

### 7.1 The eleven drill steps

| Id | Step | Library says | Load check at the step's target | Proposal |
|---|---|---|---|---|
| k-classic-1 | Ode to Joy, L0 | L1 | 1.6 notes/s: fine | L1, or keep as the first hands-together piece |
| k-classic-2 | Minuet in G, L1 | L2 (RCM 3 = your 2, a) | 3.7 at L1: over the peak cap of 3.2 | L2 |
| k-classic-3 | La Candeur, L2 | an ETUDE at L2 | 4.4 in a five-finger figure: load 3.3, under 3.5 | file under Etudes |
| k-classic-4 | Für Elise (opening), L2 | L5 (RCM 7 = your 5, a) | 4.0 in arpeggios: load 4.2 against 3.5 | L3 as an excerpt; an excerpt never counts as a learned piece |
| k-classic-5 | Clementi, Sonatina in C, first movement, L3 | L2 (RCM 3 = your 2, a) | 4.2 at 126: over L2's 3.5, inside L3's 4.3 | L2 with the learned target at 0.85 x 126 = 107 |
| k-classic-6 | Bach, Prelude in C, L4 | L5 | 4.4 in broken chords: fine | L5, to agree with the library |
| k-classic-7 | Invention 8, L5 | L5 (RCM 7, a) | 6.7 x 0.9 = 6.0, under 6.4 | stays |
| k-classic-8 | Invention 13, L6 | L6 (RCM 8, a) | 4.8: fine | stays |
| k-classic-9 | Bach, Prelude in C minor, L7 | L8 | 6.9 in a hand-position figure: fine | L7 in both (RCM lists the C minor Prelude and Fugue at 9 = your 7, a) |
| k-first-9 | A first piece, both hands, L1 | - | fine | stays, both tracks |
| k-harm-1 | "The melody alone", L6, Jazz, 33 variants | - | fine | not a piece: the right hand of a head. Belongs to Standards as a hand form, and only for public-domain melodies |

Proposal for all eleven: let every library piece expose its sections as steps through the data of section 2, and retire the special steps.

### 7.2 The library: wrong level (a where RCM is the evidence)

| Entry | Today | Should be | Evidence |
|---|---|---|---|
| Beethoven, "Pathétique", three movements | 8 | beyond 8 | RCM diploma list (a) |
| Mozart, Sonata in A (theme, six variations, Alla Turca) | 8 | beyond 8 as a sonata; single variations far lower | RCM diploma (a) |
| Mozart, Sonata in C minor, three movements | 8 | beyond 8 | RCM diploma (a) |
| Chopin, Fantaisie-Impromptu | 8 | beyond 8 | RCM diploma (a) |
| Brahms, Intermezzo in A | 8 | beyond 8 | RCM diploma (a) |
| Bach, Toccata in F-sharp minor | 8 | beyond 8 | RCM diploma (a) |
| Bach, Partita movements | 6, 7, 8 | check one by one | RCM lists the complete Partitas for its diploma (a); single movements vary (b) |
| Chopin, six études | 8 (etudes) | beyond 8 | RCM diploma concert etudes (a) |
| Joplin, Solace | 5 | 7 or 8 | RCM 10 (a) |
| Bach, Prelude in C minor (complete) | 8 | 7 | RCM 9 (a) |
| Bach, WTC I preludes nos. 6, 8, 9 and fugue no. 10 | 6 | 7 | RCM puts the WTC at 9 and 10 (a) |
| Bach, Little Prelude BWV 939; Schumann, First Loss; Burgmüller's Ballade and Harmony of the Angels | 5; 4; 4; 5 | one lower each, or stay | RCM 5; 4; 4; 5 (a): within one level, no change needed |

"Beyond 8" is not removal: show them as a shelf above the course, as your level speeds already do for 6.9 and 8.0 notes a second.

### 7.3 The library: structure

- **One work, many entries:** K. 331 (8 entries), the Pathétique (3), K. 457 (3), K. 545 (3 across Levels 5-6), Clementi in C (3), Kuhlau in C (3 across Levels 3 and 5), the Partitas, the suites. A `work` tag; one entry per work counts towards a level's three.
- **Thin places:** Level 4 pieces (8); Level 3 and Level 7 List B (2 each); Level 8 etudes (0 usable); Level 6-7 etudes (7, 6).
- **Free time:** 32 pieces are marked "free time". For them timing is off and "learned" rests on notes and continuity alone; from Level 6 that is nearly all of the Romantic list. The balance and pedal gates of Round 3 on rung 6 are what keeps "fully learned" meaningful for them.
- **No `mark`, `list`, `work` or `sections` in the export.** If the code has them, good; if not, they are the data this area runs on.
- **Standards:** duplicates and levels as in 5.2.

---

## 8. B4. Gaps

| Gap | Answer | Mark |
|---|---|---|
| "Learned" for a standard | the run of 5.1: data, no new engine | **must** |
| From memory has no steps | Y-1 to Y-4: the display "from memory" on a learned piece | **must** (Y-2); nice (Y-1, Y-3, Y-4) |
| `work`, `list`, `mark`, `sections`, etude tags | data on every library entry | **must** |
| `min_lists` and one entry per work | two parameters of the passing engine. This CHANGES a frozen rule. Reason: both boards force a spread (a, b). Effect: none at Level 0; at Levels 3, 4 and 7 the learner must take one of the two List B pieces, so the library must grow there first | **must**, after the library is filled |
| Level 8 etudes | four to six public-domain etudes at the level (b: Czerny op. 740, Cramer, Clementi, Moszkowski) | **must** |
| Level 4 pieces | six more: Romantic character pieces and sonatina movements at RCM 5 (the conversion gives the shopping list: RCM's Level 5 lists) | **must** |
| List B at Levels 3 and 7 | three more each | nice |
| Level 7-8 standards | changes only: three more sets at each | **must** for 8, nice for 7 |
| Jazz pieces at Levels 3-4 | public-domain early blues and rag sheet music at that level, if any exists at Level 3-4; Joplin's School of Ragtime exercises at 4 | nice |
| Pieces as material never reach a learner (your section 10) | the workout serves one piece variation per session to any learner with a learned piece; a `carrier_for` tag on pieces (melody over accompaniment for balance; a groove for placement) | **must**: Rounds 3 and 4 depend on it |
| A "kept" piece | rung 8 | nice |

**Zeros judged.** Etudes, Standards, From memory have 0 drill steps: correct for Etudes and Standards (the library is the inventory), not correct for From memory (Y-1 to Y-4). Pieces, Classical, Level 8 drill steps: 0, harmless. Pieces, Jazz: zeros correct as a requirement, costly as material.

---

## 9. B5. Classical and Jazz; and what Improvisation needs and gives

| Topic | Classical | Jazz |
|---|---|---|
| The unit | a text: every note | changes, and a way of playing them |
| Learned | one run, 95 % of the notes, 85 % of the mark | one run of choruses, every chorus's rules kept |
| How many | 3 pieces from different lists, plus 1 or 2 etudes | 2 standards |
| Tempo | the piece's own mark | the band's, with the floor of Round 6 |
| Memory | optional, then counted, expected for one piece from Level 6 | the chart hidden from Level 5: the tradition (b) |
| Etudes | yes; technique at the level's speed | none; their place is taken by licks and by the blues in 12 keys |
| Written pieces | the core | optional: beginner pieces at Levels 0-2, rags at 5-8 |

**Improvisation needs from this area:** nothing new; it supplies the rules for the solo choruses. **It gives and receives:** the same library tunes run in Improvisation's forms (your "std" forms 5b to 8f). A take there is practice for the standard's solo chorus and should raise its opening tempo here (same family, transfer 0.9); it does not make the standard "learned", which needs the one continuous run. The left hand of that run is Solo piano's, as you ruled.

---

## 10. Parameter table for the engines: Repertoire

| Parameter | L0 | L1 | L2 | L3 | L4 | L5 | L6 | L7 | L8 |
|---|---|---|---|---|---|---|---|---|---|
| Pieces to learn (frozen) | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3 |
| Different lists among them (proposed) | 1 | 2 | 2 | 3 | 3 | 3 | 3 | 3 | 3 |
| Entries per work that count (proposed) | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 |
| Etudes (frozen; RCM agrees) | 1 | 1 | 1 | 2 | 2 | 2 | 2 | 2 | 2 |
| Standards (frozen) | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 |
| Learned: share of the mark | 0.85 | 0.85 | 0.85 | 0.85 | 0.85 | 0.85 | 0.85 | 0.85 | 0.85 |
| Notes (frozen) | 95 % | 95 % | 95 % | 95 % | 95 % | 95 % | 95 % | 95 % | 95 % |
| Timing limit (off for free time) | 12 % | 12 % | 9 % | 9 % | 7 % | 7 % | 5.5 % | 5.5 % | 5.5 % |
| Longest stop in the run | 1 beat | 1 beat | 1 beat | 1 beat | 1 beat | 1 beat | 1 beat | 1 beat | 1 beat |
| Section length, bars | 2-4 | 4 | 4 | 4 | 4-8 | 8 | 8 | 8 | 8-16 |
| Level check: peak load at the learned target, at most (1.6 x level speed) | 2.9 | 3.2 | 3.5 | 4.3 | 5.3 | 6.4 | 7.7 | 8.5 | 9.4 |
| Etude target | the lower of 0.85 x mark and the level's peak load | same | same | same | same | same | same | same | same |
| Pedal, marks, ornaments | rung 6 only | same | same | same | same | same | same | same | same |
| Memory | optional | optional | optional | counted | counted | counted; Jazz: chart hidden | expected, one piece | expected | expected |
| Kept: cold run after, days | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 |
| Standard: choruses in the run | 2 | 2 | 2 | 3 | 3 | 3 | 4 | 4 | 4 |
| Standard: band tempo, target (floor 80; ballads 56): Round 7's whole-form ladder | 80 | 100 | 112 | 112 | 126 | 144 | 160 | 176 | 200 or the tune's own |
| Library after the moves: pieces / etudes / distinct standards | 16 / 15 / 3 | 10 / 30 / 4 | 14 / 25 / 14 | 19 / 17 / 12 | 8 / 12 / 16 | 31 / 10 / 16 | 44 / 7 / 8 | 40 / 6 / 4 | 34 (14 of them Partita movements to check) / 0 / 2 |

Engine roles: type `piece`; `tempo_role = piece` (pieces) or `climb` (etudes) or `band` (standards); `untimed_first = false`; exception X3 (one run, no promotion round); memory = display "from memory"; new passing parameters `min_lists`, one entry per `work`. No new exception.

---

## 11. Checks

**The rules run on three players.**

| Rule | Beginner (L1, Classical) | Middle (L5, Classical) | Strong (L7, Jazz) |
|---|---|---|---|
| Piece | Ode to Joy (theme), 16 bars, mark 112 | Invention no. 8, mark 100 in 16ths (6.7 notes/s) | Confirmation, 4 choruses, band 176 |
| Target | learned at 0.85 x 112 = 96 | learned at 85 (5.7 notes/s); level check: 5.7 x 0.9 = 5.1, under 6.4 | 176 with the band |
| Opening of a section | five-finger melody passed at 2.0 notes/s; section density 1.6 at target: opens at 0.9 x target = 86 | bars 1-4 are F major scale and broken chords; F major scale passed at 4.0: transfer 0.8 into a piece = 3.2 notes/s = quarter 48; the range floor is 0.5 x 85 = 43: opens at 48, hands apart | choruses practised in Improvisation at 160 (form 7a): transfer 0.9 = 144, under the target; the run opens at 144 with the band |
| Steps | 86 > 96 in one clean take | 48 > 54 > 60 > 66 > 72 > 80 > 85 (load is high, so steps are small) | 144 > 160 > 176 |
| The run | 62 of 64 notes (97 %), one stop of a beat and a half before bar 9: **almost**; not yet learned. "Continuity: 1.5 beats before bar 9; 1 allowed" | 96 % of notes, in time: **clean**: learned. Fully learned waits for the mark (100) and the ornaments | comp choruses clean; solo chorus 2 kept its three rules in 27 of 32 bars (84 %, 90 needed): **almost**. "Rule: bars 17-21 had no guide tone on the change" |
| Counts for | nothing yet | 1 of 3 pieces; List A | nothing yet; the solo rule goes to Improvisation as owed |

Sense check: the middle player's opening at quarter = 48 for an invention is slow but right for a first reading of two independent parts, and the engine reaches the learned tempo in six clean steps; a learner who already plays it will be moved up by the "too easy" path after one take.

**Other checks.**

- Every id cited exists in the inventory (script). New: Y-1 to Y-4. Library entries are cited by title, as your export gives them.
- Equal depth: every level 0-8 has its row in Pieces, Etudes, Standards and From memory.
- No engine logic added: the coach ladder, the standard's run and memory are data; two passing parameters are proposed openly as a change to a frozen rule.
- Left hand: the left hand of a standard's solo chorus is Solo piano's role.
- Copyright: heads are played only where `melody_source` is public domain; k-harm-1 is flagged.
- Agrees with Round 1 (X3; one kept piece), Rounds 3-4 (pieces as carriers), Round 5 (progression levels used to place standards), Rounds 6-7 (the choruses' engines). Rounds 8 and 9 were corrected today for the RCM conversion found here.

**Collected for Part C.** (1) From memory is a display, not a sub-area. (2) Standards are not repertoire in the classical sense: they are Comping, Solo piano and Improvisation performed in one run; the sub-area is a capstone. (3) Etudes sit between Technique and Repertoire. (4) Repertoire stands outside the course level, yet Touch and Time need its pieces. (5) A Jazz learner has no written pieces.

**Needs your data.** Whether the library holds `mark`, `list`, `work` and `sections`; how long learners take from rung 1 to rung 5 per level (it decides whether 3 pieces and 2 etudes a level is a fair load); how often a learned piece survives 30 days; which standards have public-domain melodies.

**Not checked.** ABRSM, Trinity, RSL and LCM repertoire lists and rules; ABRSM Jazz Piano's tune lists beyond the opening of Grades 1 and 2; the level of any Partita movement taken singly; the public-domain status of any tune or edition; which list a few composers belong to (Scarlatti, Türk, Bartók) is a matter of convention.

[Back to contents](#contents)


---

<a id="round-11"></a>

# Round 11 of 12: Part C. Is the map of areas right?

Marks as before: **(a)** source checked now or in an earlier round of this work, with the link there, **(b)** known, not checked, **(c)** my judgement. In Rounds 1-10 I used your map as given and collected every disagreement. This round is where they are argued.

---

## 0. In brief (for the phone)

**Verdict: keep the map, with small changes.** How sure: about four in five that this is better than replacing it; less sure of some single changes, and I say which.

Why keep:

1. Six of your ten areas are what every exam board examines under other names: Technique, Repertoire, Sight-reading, By ear, Improvisation, and keyboard harmony (your Harmony & voicings plus Harmonize a melody).
2. Two more (Comping, Solo piano) are what jazz and accompanying syllabuses test and classical ones do not.
3. The last two (Touch, Time) are not content in any board: they are how boards MARK a piece. Making them areas is your best departure from the boards, because they are exactly what a MIDI keyboard measures well and a learner cannot hear in themselves.
4. Every fault I found in ten rounds is at a boundary between sub-areas or in the filing of single steps. None needs a new map.

The small changes, in order of weight:

1. Four sub-areas are conditions on other material, not material: Touch (all of it), From memory, Transposition, Sing & play. Keep them on the learner's screen; define them in the data as carrier + axis.
2. One jazz skill is filed twice: the left hand's comping rhythms (Comping, and Solo piano > Left-hand harmony). Keep both places; credit each take to both.
3. In Classical, Bass and Left-hand harmony are one sub-area.
4. The chord ladders belong to Harmony & voicings alone; Harmonize a melody, Chord melody, Comping, Harmony by ear and the standards READ their content levels from it.
5. Style strands (bossa, Afro-Cuban, gospel, pop, organ, stride and boogie, Barry Harris) are tags with a "By style" view, not sub-areas and never required.
6. Open Improvisation Levels 0-3 to Classical learners as an option.
7. Give names and numerals a home: an untimed "find it" form inside Harmony & voicings. No Theory area.
8. Say plainly what "level" means in each area: an exam grade in five of them, the app's own scale in the other five.

I do not propose an alternative map. Section 5 says in a paragraph what one would look like and why it is not clearly better.

---

## 1. What the boards examine, side by side

| | ABRSM Piano | ABRSM Jazz Piano (Grades 1-5) | Trinity | RCM | RSL | LCM Piano |
|---|---|---|---|---|---|---|
| Pieces | 3, from Lists A, B, C | 3 tunes: blues, standard, contemporary; all with improvisation; unaccompanied | 3 (66 of 100 marks) | 3 to 5 from lists, plus 1-2 etudes | performance pieces with backing tracks | 3 |
| Technique | scales and arpeggios | scales, arpeggios, broken chords in jazz patterns | scales, arpeggios and exercises (14 marks) | scales, chords, arpeggios; etudes | scales, arpeggios, chord voicings, technical study | technical work |
| Reading | sight-reading | quick study, at sight or by ear, with an improvised answer | sight reading (compulsory from Grade 6) | rhythm and playing; or a lead sheet | sight reading, or improvisation and interpretation; quick study from Grade 6 | sight reading |
| Ear | aural tests | aural tests | aural (a choice) | intervals, chords, progressions, playback | ear tests | aural tests |
| Creating | - | in every tune | improvisation (a choice) | an improvised answer phrase (a choice from Level 5) | improvisation and interpretation (a choice) | - |
| Harmony at the keyboard | - (separate Practical Musicianship) | in the tunes | - | optional, Levels 9-10 | chord voicings | keyboard harmony test (a choice), Grades 1-8 |
| Knowing | Grade 5 theory needed before Grade 6 | - | musical knowledge (a choice) | theory co-requisites | general musicianship questions | discussion |
| Memory | not required | - | - | rewarded, then required from Level 8 | - | - |

Sources: ABRSM Piano (a, Rounds 1 and 9); ABRSM Jazz (a, Round 10); Trinity's shape and marks (a, [sample booklet](https://www.trinitycollege.com/resource?id=9080), [syllabus summary](https://www.trinitycollege.com/resource?id=5905)); RCM (a, Rounds 8-10); RSL (a, [grades page](https://www.rslawards.com/piano-grades/), Round 6); LCM (a, Rounds 5-6, and its [piano syllabus](https://lcme.uwl.ac.uk/media/sgsbiyh2/lcme-piano-syllabus-2026.pdf) for the list of components). ABRSM's theory rule: a, quoted in several ABRSM syllabuses. ABRSM's memory rule: b. Not checked: Berklee's keyboard proficiency levels (b: technique, voicings and comping, lead-sheet reading, tunes, improvisation); the Faber and Alfred method books (b: lesson, theory, technique, performance in parallel); Trinity's and ABRSM's marking criteria in detail (b: ABRSM marks a piece for pitch, time, tone, shape and performance).

**Three facts from the table.**

1. Pieces carry about two thirds of every graded exam (Trinity: 66 of 100, a). Your course level gives Repertoire no weight: it is "shown beside". That is your decision and I do not reverse it, but it is the largest difference between your map and every board.
2. Nobody examines Touch or Time as content. They are marking dimensions of a piece.
3. Keyboard harmony, comping and playing from chord symbols are thin or optional in classical syllabuses and central in jazz and contemporary ones.

---

## 2. Your map against that table

| Your area | Boards' name for it | Evidence behind the ladder I gave | Verdict |
|---|---|---|---|
| Technique | technical work | strong (a): ABRSM speeds, RCM lists | keep; Hands apart holds two Touch steps (Round 2) |
| Touch | a marking dimension ("tone", "shape") | weak (c) above Level 4 | keep as an area on screen; it is a layer in the data |
| Time | a marking dimension ("time"); RCM's rhythm tests | middling (a for meters and rhythm reading; c for placement) | keep; it has real content of its own (subdivision, odd meters, swing) |
| Harmony & voicings | keyboard harmony; chord voicings | middling (a: LCM, RCM, ABRSM theory order, Levine's order) | keep; make it the owner of the chord ladders |
| Comping (J) | accompanying tests; comping studies | weak (c), bounded by Rounds 4 and 5 | keep; share its rhythm ladder with Solo piano |
| Solo piano | keyboard harmony tests; ABRSM Jazz's unaccompanied tunes | strong for Harmonize a melody (a: LCM); weak for Bass and stride (c) | keep; one sub-area fewer in Classical |
| Improvisation (J) | improvisation; quick study | designed separately | keep; open the first levels to Classical |
| By ear | aural, playback | middling (a: RCM) | keep; two of its four sub-areas are conditions |
| Sight-reading | sight-reading | strong (a: ABRSM's table) | keep |
| Repertoire | pieces | strong (a: RCM's lists) | keep; Memory is a display; Standards are a capstone |

Half the areas stand on exam evidence and half on judgement. That is worth showing to the learner honestly: "Level 5" in Sight-reading means Grade 5; "Level 5" in Comping means the fifth step of your own ladder.

---

## 3. The disagreements collected in Rounds 1-10, each decided

### 3.1 Areas and sub-areas that are conditions, not material

| Found in | What | Decision |
|---|---|---|
| Round 3 | Touch has no material of its own: every step is a carrier (a scale, a chord pattern, 8 bars of a learned piece) plus one gate | **Keep the area and its level.** A learner should be able to say "I am working on my touch". In the data, a Touch step = carrier id + axis + gate; no Touch step owns notes. This is already how Round 3 is built |
| Round 10 | From memory is the display "from memory" on a learned piece | Keep the name on the piece's page as an achievement (your word). Drop it as a sub-area with a level of its own; nothing is lost, since it has 0 steps |
| Round 8 | Transposition is the key axis applied without notation | Keep as a small sub-area (8 steps, harmless), with the interval and hands as its ladder. Less sure: it could equally be an axis of Melody by ear |
| Round 8 | Sing & play needs a microphone, which section 14 does not trust | Optional sub-area, hidden without a microphone, never counted in By ear's level |
| Round 9 | "At sight" also lives in Comping (C-6), Solo piano (k-rbr-42), By ear (fresh items) and the quick studies | Keep Sight-reading as the area for two-staff and lead-sheet reading. The other "unseen" steps stay where they are and send evidence here |
| Round 3 | Pedal depends on hardware (half-pedal, one pedal, a switch) | Solved in Round 3 by the "input capability" exception; no map change |

### 3.2 One skill filed in two places

| Found in | What | Decision |
|---|---|---|
| Rounds 6, 7 | The left hand's comping rhythms (Charleston, anticipations, free comping by rule) are in Solo piano > Left-hand harmony; the two-hand forms are in Comping | Keep the boundary you drew (behind a soloist, or under your own right hand). Add a `credits` field: a left-hand-alone comping take counts for the same rung in both. Otherwise a learner climbs the same ladder twice |
| Rounds 5, 7, 8, 10 | Chords are met in Building, Connecting, Harmonize a melody, Chord melody, Harmony by ear, Comping and the standards | One owner: Harmony & voicings holds the voicing ladder and the progression ladder (Round 5, section 2). Every other area's step names its content and reads its level from there. This is a data rule, and it is the change that would have prevented most of the wrong levels I found |
| Rounds 7, 10 | Improvising over one's own left hand: the line is Improvisation, the left hand is Solo piano | Your boundary holds and is clear. One take, one verdict, counted in Solo piano; Improvisation receives tempo evidence. On screen the learner should meet it as one thing ("play a blues: left hand shells, right hand solo") |
| Round 10 | A standard is Comping + Solo piano + Improvisation in one run | Keep Standards in Repertoire as the capstone that it is |
| Round 4 | Swing and placement are in Time (ratio, offset), Touch (accents) and Improvisation (the tf rules) | Time owns the measurement (Round 4's gates); the others use it as an axis |
| Rounds 4, 9 | Rhythm reading: RCM tests it inside sight reading; your tapping steps are in Time | Stays in Time; its fresh items send evidence to Sight-reading |
| Round 8 | Trading is By ear and Improvisation at once | By ear (the answer is a copy, not an invention) |
| Round 8 | By ear overlaps your separate ear-training course | The rule "answered at the keyboard" is enough; the course's results set the opening level here (your section 11) |

### 3.3 Steps filed in the wrong area (not a map question; listed so the map is not blamed)

Arpeggiated chords in Building chords (Round 5: to Arpeggios); articulation per hand in Hands apart (Round 2: to Articulation); k-ear-7 in By ear (Round 8: to Harmonize a melody); k-phrase-7 and -8 in By ear (Round 8: to Vocabulary); whole-chart comping in Connecting chords (Round 5: to Comping); La Candeur among Pieces (Round 10: an etude); left-hand montuno forms in Solo piano (Round 7: hand forms of Comping steps); k-reharm-7 in Comping (Round 6: Solo piano).

### 3.4 Track questions

| Found in | What | Decision |
|---|---|---|
| Round 2 | Church modes are asked of Classical-only learners (20 steps) | Jazz required, Classical optional. No classical board asks for them (a for ABRSM and RCM technical lists) |
| Round 2 | Should a Jazz-only learner be held to four-octave and interval forms above Level 6? | No: optional for Jazz. ABRSM's own jazz grades stop at 5 and ask jazz patterns, not classical compass (a). Less sure: a jazz pianist's technique does not hurt from them |
| Round 6 | 55 Comping steps (pop, gospel, Latin, organ) are tagged for both tracks in a Jazz-only area | Tag them Jazz and as strands; a Classical learner may open any strand as an elective (your rule: nothing is locked by style). The classical need behind it, accompanying a melody from chord symbols, is already served by Harmonize a melody with the app playing the tune (Round 7) |
| Round 7 | Bass and Left-hand harmony in Classical | One sub-area for Classical ("Left-hand patterns"), two for Jazz |
| Round 10 | A Jazz learner owns no written piece, so Touch and Time lack carriers | Level 0-2 pieces and the rags are tagged for both tracks; a standard's head or a groove can be a carrier |
| Round 10 | Classical asks 3 pieces from different lists; Jazz 2 standards of any kind, where ABRSM Jazz asks three kinds (a) | Small change, less sure: from Level 3 the two standards should differ in kind (a blues and a song form) |
| Rounds 5-7 | Barry Harris material is a fifth of jazz harmony | A strand |
| - | Improvisation is Jazz only, though Trinity, RCM and RSL offer improvising to every pianist (a) and your Levels 0-2 forms are in straight time on I and V | Open Levels 0-3 to Classical as an option. It also gives By ear's "answer the phrase" a home for Classical learners |

### 3.5 What the map lacks

| Lack | Who has it | Decision |
|---|---|---|
| Knowing: names of notes, keys, chords, numerals, figures, signs | ABRSM (theory before Grade 6), Trinity, RSL, LCM, RCM (a) | No new area: nothing in it is played. But the map assumes it everywhere. Give it a form: untimed "find it" steps in Harmony & voicings (a numeral or a figure is shown, the chord is played), which Round 5's H-1 to H-4 and the display axis already provide. Your rule fits: a question whose answer is a note is answered by playing |
| Creative work for Classical | Trinity, RCM, RSL | the option above |
| Playing with others, accompanying a soloist | LCM keyboard, RSL | Comping for Jazz; Harmonize for Classical. Enough |
| A level 9 | - | Harmonize a melody has one (8 steps). Remove; use a "beyond Level 8" shelf, as for the diploma pieces and the speeds 6.9 and 8.0 |

### 3.6 What "level" means

| Area | Level n means | Source |
|---|---|---|
| Technique | ABRSM Grade n speeds and keys | a |
| Sight-reading | ABRSM Grade n test | a |
| Repertoire | pieces a Grade n player learns; RCM Level n + 2 from the middle up | a |
| By ear | RCM playback, converted | a |
| Harmony & voicings (Classical) | ABRSM theory order, played; ahead of LCM's tests | a for the order, c for the level |
| Harmony & voicings (Jazz), Comping, Solo piano | the nth rung of a ladder built from Levine's order and the load rule | a for the order, c for the level |
| Touch, Time | the nth rung of a ladder of measurable gates | c, with a for the lower rungs |
| Improvisation | yours | - |

Above Level 5 the Jazz track has no graded practical exam behind it at all: ABRSM's jazz practical grades end at 5 (a). That is not a fault of the map; it is a reason to treat Jazz Levels 6-8 as provisional until your own data sets them.

---

## 4. The small changes, as a list to act on

| # | Change | Kind | How sure |
|---|---|---|---|
| 1 | Harmony & voicings owns the voicing and progression ladders; other areas read content levels from it | data rule | very |
| 2 | Touch steps are carrier + axis + gate in the data; the area and its level stay | data rule | very |
| 3 | `credits`: left-hand comping takes count in Comping and in Left-hand harmony | data field | fairly |
| 4 | Classical: Bass + Left-hand harmony become one sub-area | map, small | fairly |
| 5 | Style strands and the Harris strand: a tag, a "By style" view, never required | data + one view | very |
| 6 | From memory: an achievement on a piece, not a sub-area with a level | map, small | fairly |
| 7 | Sing & play: optional, hidden without a microphone, outside By ear's level | rule | very |
| 8 | Church modes optional for Classical; four-octave and interval forms optional for Jazz above Level 6 | track rule | fairly; less on the second |
| 9 | Improvisation Levels 0-3 open to Classical as an option | track rule | fairly |
| 10 | Level 0-2 pieces and the rags tagged for both tracks | data | very |
| 11 | "Find it" steps for numerals and figures in Harmony & voicings; no Theory area | steps (Round 5) | fairly |
| 12 | No Level 9; one "beyond Level 8" shelf | data | very |
| 13 | Show on screen which areas' levels are exam grades and which are the app's own | text | fairly |
| 14 | Two standards of different kinds from Level 3 | pass parameter | less |

None of these moves a learner's existing progress except 4 and 6, and both only merge.

---

## 5. The alternative I considered and do not propose

A cleaner map exists on paper: six areas of CONTENT (technique; harmony at the keyboard; left hand and accompaniment; lines; reading; repertoire) crossed with four LAYERS that apply to any content (touch; time; display: staff, symbol, by ear, from memory, at sight; key). It matches the engines of Round 1 exactly, since a layer is an axis, and it removes every double filing in section 3.

It is not clearly better, for three reasons. First, the learner loses places they understand and want: "By ear", "Sight-reading", "Touch" and "Time" are how pianists name their weaknesses, and every board names the first two. Second, the layers still need levels and pass rules of their own, so the bookkeeping does not shrink; it moves. Third, it would re-file 1,092 steps and every learner's record to gain what the fourteen changes above gain without moving anything. Your brief asks for an alternative only if clearly better. This one is tidier, not better.

**One verdict: keep, with small changes.** About four in five. What would change my mind: data showing that learners do not understand the difference between Comping and Left-hand harmony, or between Harmony and Harmonize, after the cross-credits are in; or that Touch as its own area is simply not opened.

---

## 6. Checks

- Every disagreement collected in Rounds 2-10 appears in section 3 with a decision (Round 1 collected none of its own: its four conflicts were about rules, not the map, and were settled there).
- No engine is changed by this round. Changes 1, 2, 3, 5, 10 and 12 are data; 4, 6, 8, 9 and 14 touch the map or a track or pass rule and are marked.
- The Improvisation boundary is untouched: no left-hand role is placed there.
- Nothing here depends on the melody of a protected tune.

**Needs your data.** Share of practice time per area today (is Touch opened at all?); whether learners who pass Left-hand harmony's comping rhythms pass Comping's sooner; how many Classical learners open a Jazz strand when offered.

**Not checked.** Berklee's curriculum; the method books; ABRSM's and Trinity's marking criteria in their own words; ABRSM Jazz Piano's new performance grades 6-8 (announced for 2026, b).

[Back to contents](#contents)


---

<a id="round-12"></a>

# Round 12 of 12: Part D, the agreement check, and the final table

Marks as before: **(a)** source checked in this work, **(b)** known, not checked, **(c)** my judgement. This round adds no new research. It runs the rules on six learners, ranks the changes, names what I am least sure of, checks that Rounds 1-11 agree, and gives the one table of all engines by all areas that you asked for.

---

## 0. In brief (for the phone)

1. **The rounds agree, after nine corrections, all now in the files.** Six were made as I went. Three were found by this round's checks and are written back into Rounds 1 and 8 (re-sent): two clauses added to the tempo engine, found by running the beginner; one factor (polyrhythm) set to the value Round 2 actually used; By ear's first keys aligned with Technique's. Section 1 lists all nine.
2. **Running six learners changed two rules, not the examples** (your instruction): a first-ever take is never skipped as "too easy" without a real record, and the untimed take itself becomes the first record. Without these the engine opened a true beginner at 90 % of the target.
3. **The final table is in section 2.** It makes four things visible that are easy to miss: three different timing multipliers (1.5 for chords, touch and ear; 2 for sight; 1 elsewhere); two band-tempo ladders (short patterns, whole forms); three kinds of passing (cold takes, fresh items, one run); and that the level cap limits everything except pieces, where it only checks the piece's level.
4. **The 20 changes that matter most** are ranked in section 4. The first five: one tempo engine in density and complexity; the chord ladders owned by Harmony and read by everyone else; targets that rise with level in every area; the missing jazz core (swing comping from Level 2, shells under a solo from Level 3, walking by rule, trading, the lead sheet at sight); and Levels 0-1 repaired.
5. **What I am least sure of** (section 5): the transfer factors, the complexity table, how fast skills fade, the scale speeds at Levels 7-8, every Touch limit, and the Jazz ladders above Level 5. Each has the app data that would settle it.
6. **Everything waiting for your yes or no is collected in section 7**: 11 proposed changes to frozen rules, 20 readings I assumed, 13 map and track decisions, 5 points for the Improvisation design, 6 facts only you can supply.
7. **Totals:** 88 new steps defined in Rounds 2-10, of which 51 must-have; 9 of the 88 are the optional singing steps. Far more was gained by moving, merging and re-timing existing steps than by writing new ones.

---

## 1. Do the rounds agree?

### 1.1 Corrections

| # | What | First said | Now | Where fixed |
|---|---|---|---|---|
| 1 | Drift after silent bars | Round 1, 5.2: a flat 5.5 % | limit = d x square root of the silent beats (d = 5 % at Level 5, 4 % at 6-8). Round 1's strong Time example (9 % early after two silent bars) is CLEAN, not "not": the limit there is 11 % | Round 4; Round 1 re-sent |
| 2 | RCM's levels are not yours | Rounds 8, 9 compared level numbers directly | by repertoire RCM 3 = your 2, 5 = 4, 7 = 5, 8 = 6, 9 = 7, 10 = 8 (a) | Round 10; Rounds 8 and 9 re-sent |
| 3 | Keyboard harmony in graded exams | Round 5: "no board before the top levels" | LCM tests it at every grade (a) | Round 5 re-sent |
| 4 | The soloist behind the comper | Round 6: "generated" | a public-domain melody or a line assembled from your own licks; never a model-written melody | Round 6 re-sent |
| 5 | Sight-reading timing and tempo role | Round 9: 1.5 x; "climb" | 2 x and "type", as Round 1 set them | Round 9 re-sent |
| 6 | Standards' band tempo at Levels 0-2 | Round 10: 72, 84, 100 | 80, 100, 112: never under the band floor | Round 10 re-sent |
| 7 | "Untimed first" for a beginner | Round 1, 3.2: skipped when the default estimate is 80 % of target | skipped only on a REAL record; and the untimed take is itself a record (transfer 0.8 at the pace it was played) | Round 1 re-sent; found in section 3, learner 1 |
| 8 | Polyrhythm factor | Round 1's table: 1.6 | 1.2, the value Round 2's targets were built on (3:2 at 3.3 notes/s at Level 5; swapped hands at 4.2 at Level 7) | Round 1 re-sent |
| 9 | By ear's first keys | Round 8: C and G at Level 0 | C and D minor at Level 0, then G, F, A minor: Technique's order | Round 8 re-sent |

### 1.2 Differences that are deliberate

| Looks like a contradiction | Why it is not |
|---|---|
| Comping's band targets at Levels 7-8 are 200 and 220-240; Solo piano's and the standards' are 176 and 200 | Comping's are short patterns in two hands; the others are whole forms with one player doing two jobs (factor 1.2) |
| Harmony's major keys open with Technique's at Levels 1-2 and a level later from Level 3 (Round 5's row said "one level after" throughout) | C, G and F chords are needed at Level 1 for the first cadence; from Level 3 a key is played as a scale before it is used for chords |
| Pieces run faster than the level speed (an invention at 6.7 notes/s at Level 5) | pieces are `tempo_role = piece`; the cap checks their level and does not limit them (Round 10). Etudes are capped |
| Touch asks 0.9 x the speed of one level down; Technique asks the level's speed | a gate is one more job; and the carrier must already be passed |
| By ear's and Sight-reading's fresh rule against two cold takes elsewhere | your frozen rule; fresh items cannot be re-taken cold |
| Chord melody opens a voicing one level after Harmony builds it; Connecting opens it at the same level | the melody on top chooses the inversion: one more constraint |

### 1.3 Names that collide (aliases for the final table)

Round 1's axis families are E, M, T, D, R. Later rounds reused some letters. In section 2: Round 7's right-hand layers R0-R5 are written **Lay0-Lay5**; Round 9's new step R-1 is **RD-1**; Round 4's new steps M-1 to M-16 are **TM-1 to TM-16**; Round 2's T-1 to T-16 are **TQ-1 to TQ-16**. The gate tests keep their names (D-level, L-short, P-change, T-sync, T-drift and so on).

### 1.4 New steps by round

| Round | Area | New | Must |
|---|---|---|---|
| 2 | Technique | 16 | 11 |
| 3 | Touch | 21 | 11 |
| 4 | Time | 16 | 10 |
| 5 | Harmony & voicings | 7 | 6 |
| 6 | Comping | 6 | 5 |
| 7 | Solo piano | 3 | 2 |
| 8 | By ear | 5 + 9 singing | 4 + 0 |
| 9 | Sight-reading | 1 | 1 |
| 10 | Repertoire | 4 (memory) | 1 |
| | **Total** | **88** | **51** |

---

<a id="final-table"></a>

## 2. The final table: all engines by all areas

### 2.1 Roles (data, not logic)

| Area > sub-area | Type | Tempo role; where the target comes from | Untimed first | What decides the verdict | Passing | Axes | Hands | Exception |
|---|---|---|---|---|---|---|---|---|
| Technique (all four) | line | climb; the level speed, the arpeggio row, caps by complexity | yes, unless a real record reaches 80 % | N, T, C; H when together | 2 cold takes in 2 sessions; 2 keys; promotion round | E, M, T, D | each hand; the weaker up to 67 % of hands-alone takes | X4 (risk) |
| Touch (all four) | touch | climb, as a combination; 0.9 x the carrier's speed, one level down | no: the carrier is passed | one gate (D-, L- or P-test); N 95 %; T x 1.5 | as Technique | E on a carrier | by sub-area | X1 (pedal), X2 (input capability) |
| Time (all three) | time | climb to a moderate tempo; then the click thins or the slow step takes over | no | one T-gate, strict; N 95 %; C | as Technique | T, M1, E7 | together | - |
| Harmony > Building, Connecting | chords (rule for figured bass) | climb; change rate 0.4 to 1.5 a second | yes, for a new voicing | N exact; T x 1.5; C; H | 2 cold; keys 2 / 4 / 6 / 12; a related key on one cold take | M4, M5, M6, M8, M9, D1 | left hand first for jazz voicings | - |
| Comping | groove, or rule | band, with a floor per style | no | N, T against the band, C, L, H; or the nine comping rules | 3 steps, 1 core (2 from Level 6); 1 of 2 cold takes with the band (both from Level 7); keys 2 / 4 / 6 / 12 | M4, M6, E1, E9, R | two hands | - |
| Solo piano > Bass, Left-hand harmony | line, groove or rule for the left hand; the layer's type for the right; one verdict | band (Jazz), climb (Classical) | yes, for a new pattern | N, T, C, L, H; R for walking by rule | keys 2 / 4 / 6 / 12 | M6, M9, E6, E7, R; layers Lay0-Lay5 | the left hand owns the role | X4 for leaps and tenths |
| Solo piano > Harmonize a melody | rule | fixed pulse, 60 to 110 | always | fit, set, cadence, change, bass, device | fresh melodies from Level 3: 6 of 8 | M8, D1 | the app plays the melody, then the player | - |
| Solo piano > Chord melody | chords | climb; melody-note rate 0.6 to 1.33 a second | yes | N (top note = melody, nothing doubled); T x 1.5; C; H; balance from Level 5 | keys 4 / 6 / 12 | M4, M5, E6 | two hands | - |
| Improvisation (designed separately) | rule | band, no upper limit | no | R, C, T | its own design | R1-R7, one per family | right hand; the left only doubling or the line alone | - |
| By ear > Melody, Harmony, Transposition | ear | fixed; trading: band | no; free time at Levels 0-2 | N and order; T x 1.5 from Level 3; hearings | fresh: 6 of 8 in 3 sessions | the item's fields, one at a time; M9, M2 | right hand; left-hand forms from Level 3 | - |
| By ear > Sing & play | ear | fixed | no | sung pitch class within 50 cents | never counted | - | voice and hands | X2 |
| Sight-reading | sight (note-finding: untimed) | type: a fresh item every take; the record sits on the step; at most level speed / 1.6 | no | C first; N 85 %; T x 2 | fresh: 6 of 8 in 3 sessions | one feature of the level at a time; a Touch gate from Level 3 | apart; together from Level 2 | - |
| Repertoire > Pieces | piece | piece: learned at 0.85 x the mark; the cap only checks the level | per section (the coach's first rung) | N 95 %; T (off for free time); C | one whole run; 3 pieces; proposed: different lists, one entry per work | none towards "learned" | as written | X3 |
| Repertoire > Etudes | piece | climb; the lower of 0.85 x the mark and the level's peak load | per section | as Pieces | 1, then 2 of different tags | none | as written | X3 |
| Repertoire > Standards | groove and rule, chorus by chorus | band | no | every chorus inside its own limits | one run of 2 to 4 choruses; 2 standards | none | per chorus | X3 |
| Repertoire > From memory | piece, score hidden | as the piece | no | as the piece | an achievement, not a level | D1 | as written | - |

Exceptions, unchanged since Round 1 and still four: X1 pedal as the eighth measure; X2 input capability (microphone, switch pedal, no velocity, one pedal); X3 Repertoire passes on one run with no promotion round; X4 risk material caps takes and has no challenge take.

**Data fields added after Round 1:** `carrier`, `gate` (Touch, Time); `click` (Time); `voicing`, `progression`, `display`, `strand`, `span` (Harmony); `band`, `soloist`, `rules` (Comping); `role`, layers, `melody_source`, `melody_by` (Solo piano); `notes`, `range`, `leaps`, `chromatic`, `hearings`, `source` (By ear); `bars`, `look`, `position`, `features` (Sight-reading); `work`, `list`, `mark`, `sections`, `free_time`, etude `tag`, the run of a standard (Repertoire); `credits` (Part C). No field carries logic.

### 2.2 The numbers, by level

| | L0 | L1 | L2 | L3 | L4 | L5 | L6 | L7 | L8 |
|---|---|---|---|---|---|---|---|---|---|
| **Common to all areas** | | | | | | | | | |
| Level speed S (load cap), notes/s | 1.8 | 2.0 | 2.2 | 2.7 | 3.3 | 4.0 | 4.8 | 5.3 | 5.9 |
| Timing spread, % of the gap (floor, ms) | 12 (25) | 12 (25) | 9 (20) | 9 (20) | 7 (15) | 7 (15) | 5.5 (12) | 5.5 (12) | 5.5 (12) |
| Hands or chord notes together, ms | 60 | 60 | 45 | 45 | 35 | 35 | 30 | 30 | 30 |
| Rule kept, % | 80 | 80 | 80 | 80 | 85 | 85 | 90 | 90 | 90 |
| Axes in a take, at most / required | 1 / 0 | 1 / 0 | 1 / 0 | 2 / 0 | 3 / 1 | 3 / 1 | 3 / 1 | 3 / 1 | 4 / 2 |
| Rules together (improvising, comping, walking) | 1 | 1 | 1 | 2 | 2 | 2 | 3 | 3 | 3 |
| Keys: Technique, Touch, Time | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 |
| Keys: Harmony, Comping, Solo piano | 2 | 2 | 2 | 4 | 4 | 6 | 6 | 12 | 12 |
| New steps per session | 1 per 10 min | same | same | 1 per 8 | same | same | 1 per 6 | same | same |
| **Technique** | | | | | | | | | |
| Scales | 1.8 | 2.0 | 2.2 | 2.7 | 3.3 | 4.0 | 4.8 | 5.3 | 5.9 |
| Arpeggios | 1.73 | 1.93 | 2.1 | 2.4 | 2.67 | 2.93 | 3.33 | 3.73 | 4.4 |
| **Touch**: tempo, notes/s | 1.6 | 1.6 | 1.8 | 2.0 | 2.4 | 2.9 | 3.6 | 4.2 | 4.8 |
| **Time**: thinnest click | every beat | every beat | 2 and 4 | 1 and 3 | on 8ths | 1 only | a silent bar | every 2 bars | every 4 bars |
| Drift limit at the longest silence | - | - | - | - | - | 8.7 % | 8 % | 11 % | 16 % |
| **Harmony**: chord changes a second | 0.4 | 0.5 | 0.6 | 0.75 | 0.9 | 1.0 | 1.2 | 1.33 | 1.5 |
| **Comping**: core swing, band target (floor 80) | - | 100 | 112 | 120 | 132 | 140 | 160 | 200 | 220-240 |
| **Solo piano**: whole-form band target | 80 | 100 | 112 | 112 | 126 | 144 | 160 | 176 | 200 |
| Harmonize: fixed pulse | 60 | 60 | 70 | 70 | 70 | 70 | 90 | 100 | 110 |
| Chord melody: melody notes a second | - | - | - | 0.6 | 0.75 | 0.9 | 1.0 | 1.2 | 1.33 |
| **Improvisation**: continuous 8ths, pass tempo (Round 1) | - | - | 66 | 80 | 100 | 120 | 144 | 160 | 176 |
| **By ear**: notes in a call; hearings | 3; 2 | 5; 2 | 6; 2 | 8; 2 | 8; 2 | 10; 3 | 11; 3 | 12 or two parts; 3 | 16 in halves; 3 |
| **Sight-reading**: mean density, at most | 1.1 | 1.25 | 1.4 | 1.7 | 2.1 | 2.5 | 3.0 | 3.3 | 3.7 |
| Bars | 4 | 4 | 4 | 8 | 8 | 8-12 | 12-16 | 16 | 16+ |
| **Repertoire**: level check, peak load at most | 2.9 | 3.2 | 3.5 | 4.3 | 5.3 | 6.4 | 7.7 | 8.5 | 9.4 |
| Pieces / etudes / standards asked | 3 / 1 / 2 | 3 / 1 / 2 | 3 / 1 / 2 | 3 / 2 / 2 | same | same | same | same | same |

Level-independent: step up 0.42 x load^-1.1 x quality x headroom, 3 to 20 %, landing on the target once; opening between 50 % and 90 % of target from the best related record, at the target from 115 %; fade 3 / 9 / 15 / 20 % after a day / week / month / three months, halved for passed steps; challenge take 1.18 x the working tempo, at most 120 % of target; band material never under its floor: ease the form instead.

### 2.3 What the table makes visible

1. **Three timing multipliers.** 1 (lines, grooves, time), 1.5 (chords, touch, ear, chord melody), 2 (sight). Each has a reason; together they are one parameter, `t_factor`, and should be stored as one.
2. **Three kinds of passing.** Cold takes (most areas), fresh items (By ear, Sight-reading, Harmonize from Level 3), one run (Repertoire). All are settings of Round 1's passing engine.
3. **Two band ladders**, as explained in 1.2.
4. **One chord ladder used in seven places** (Building, Connecting, Comping, Left-hand harmony, Chord melody, Harmony by ear, and the placing of standards): the strongest argument for Part C's first change.
5. **Speed is the difficulty in only three places**: Technique, Etudes, and Improvisation's line tempo. Everywhere else something other than speed climbs, and the tempo columns are deliberately modest.

---

## 3. D1. Six learners, two weeks each

Conventions. Each session follows Round 1's order: owed checks; technique; new material; harmony and left hand; reading and ear; touch and time on a piece; a piece, a standard or an improvisation form; two minutes of something played well. "Cold" = the first take of the day on that step. Tempos are quarter notes unless a density is given. Improvisation forms are named by your codes and are not designed here.

### 3.1 A beginner (Level 0, Classical, 20 minutes, five days a week)

Day 1 knowledge: nothing. No level test.

| Day | The session | What the engines did |
|---|---|---|
| 1 | k-first-1 (posture, finger numbers); fingers-1 right hand, untimed, then timed; k-first-4 black-key groups; piece: Gurlitt, First Lessons no. 1, bars 1-4, right hand | fingers-1: the untimed take ran at 1.1 notes/s, so the first timed take opens at 0.9 (correction 7), not at 1.6. Two clean takes: 0.9 > 1.1 > 1.3. Two new steps (the cap for 20 minutes) |
| 2 | cold: fingers-1 right hand at 1.3: clean. Left hand opens at 0.7 x the right = 0.9. New: k-rhythm-17 (quarters on the click, 60). k-first-7 (treble notes, untimed). Piece: bars 1-4 left hand, then together at 60 % | right to left transfer 0.70. The piece's hands-together rung opens at 0.75 x the slower hand |
| 3 | fingers-1: right 1.55 > 1.8 (target); left 1.1 > 1.3. New: control-11 (first sight items, 4 bars, C position, look 30 s): 3 fresh items, 2 clean. k-ear-1 (one note by ear): 4 of 4 | sight tempo record starts at 50. Reading and ear begin on day 3, not day 1: one new thing at a time |
| 4 | cold: fingers-1 right at target: first cold pass. New: scales-1 (C major, one octave, right hand): untimed, then 42. Touch: control-19 (loud, then soft) on fingers-1, which is now a passed carrier | the first Touch step waits for a passed carrier (Round 3). scales-1 transfers from fingers-1 at 0.7 (another family) |
| 5 | cold: fingers-1 right: second cold pass: PASSED in C, right hand. Together form opens. k-first-3 (thumb under). Piece: whole of no. 1 at 80 %; one stop of two beats: "not" for the run, the section is offered again | "Continuity: 2 beats before bar 5; 1 allowed." Last two minutes: fingers-1 right hand, no challenge |
| 6 | (after the weekend) owed: scales-1 opens 6 % lower (fade after 3 days). fingers-1 in G: opens at 0.9 x the C record. New: H-1 (C, F, G triads from the staff). k-rhythm-16 (tap the beat of a piece) | key transfer 0.90. Harmony starts in week 2, after a five-finger pattern is passed (Round 1, A1) |
| 7 | scales-1 right hand at target; left hand at 1.3. control-11: 3 items, 3 clean, tempo 54. k-ear-2 (three notes): 3 of 4. Piece: no. 1, whole, at target: 97 %, no stop: LEARNED. Piece 2 opens: Türk, The Merry Boy | first learned piece on day 7. Its first 8 bars become a carrier for "accent on beat 1" |
| 8 | cold: scales-1 right: pass 1. New: TQ-6 (block the C triad, then break it). control-17 (legato, then staccato) on fingers-1. Sub-area Dynamics: piece variation "accent on beat 1" on Gurlitt no. 1 | the piece variation reaches the learner inside the workout (Round 10's must-have) |
| 9 | cold: scales-1 right: pass 2: PASSED right hand; left at target. fingers-1 together at 1.3. New: H-5 (I-V-I with the common note); k-rbr-1 (a chord under its root). control-11: items in D minor position | D minor is Technique's and reading's second key (correction 9) |
| 10 | owed checks where due; k-indep-14 (hands take turns); Round 4's "hold for two" step, TM-4; piece 2 at 80 % | end of week 2 |

After two weeks: Fingers: fingers-1 passed right hand in C, close in G and together. Scales: scales-1 passed right hand. One piece learned, one at 80 %. Sight-reading: 14 fresh items, 10 clean (not yet 6 of 8 in the last 8). By ear: Level 0 nearly passed. Nothing at Level 0 is passed as a whole area yet; that is right for ten sessions of 20 minutes.

### 3.2 A returning adult (played to about Grade 3 thirty years ago; Classical; 30 minutes, four days a week)

Day 1: the level test (your rule: it sets the start, grants nothing).

| Day | The session | What the engines did |
|---|---|---|
| 1 | level test, part 1 (20 minutes); a piece chosen: Petzold, Minuet in G (Level 2), section 1 each hand | estimates: Scales 3, Arpeggios 2, Fingers 3, Sight-reading 3, Time 3, Touch 1, By ear 2, Harmony 1, Solo piano 1. Reading outlived the fingers; harmony was never taught |
| 2 | scales-3 (D and A major together, target 80): opens at 63 (0.8 x, from the test's estimate): notes right, hands 55 ms apart (45 allowed): almost; again at 63: clean; 69. scales-2 in G, each hand (a Level 1 row, to be his first carrier): clean at its target. Harmony: cadences-1 in C: untimed, then half notes at 48, 54 | three new steps (the cap for 30 minutes at Level 3). Selection: the gap factor is high for Harmony and Solo piano (other areas near 3, these at 1): they take a third of the session |
| 3 | cold: scales-3 at 69: clean; 76. scales-2 in G: cold pass 1. New: k-vl-1 (a triad to its nearest inversion); accomp-30 (left-hand block chords) at 76; k-read-5 (Level 3 reading): 3 fresh items, all clean at 60. cadences-1: 60 in C; G opens at 54. Minuet: section 1 together at 80 % of its target | key transfer 0.9 |
| 4 | scales-3 at 80 (target). scales-2 in G: cold pass 2: PASSED, so Touch can start: control-20 (crescendo up, diminuendo down) on it. cadences-1: cold passes in C and G begin. By ear: k-ear-4 (a two-bar melody): 3 of 4 | a Touch step needs a passed carrier (Round 3); the level test grants none, so the engine first passes one easy carrier |
| 5 | (4 days later) every record opens about 7 % lower (fade; half that for passed steps); the re-climb runs at 1.5 x, so he is back in two takes. New: H-6 (I-IV-I and I-V-I over a bass); k-rbr-4 (I and V under a melody the app plays): 3 of 4; Round 4's "slow and steady" step TM-2 at 60: he rushes: placement +6 % (4 allowed): almost. Minuet: whole, at 90 % of its target: clean | "After a long break: lower opening tempos, familiar material first" is this same rule. Slow playing is his weak spot; the weak factor now raises Pulse |
| 6 | cold: scales-3 at 80: pass 1. scales-2 and scales-5 in B-flat and E-flat, each hand: keys he never knew: untimed, then 50. cadences-1 and k-vl-1: passed in C and G. Minuet at its target (0.85 x the mark): 96 %, no stop: LEARNED | new keys open at 0.8 x the step's record |
| 7 | cold: scales-3: pass 2: PASSED in D and A. H-6: cold passes. Second piece: Schumann, The Wild Horseman (Level 3; List C beside the Minuet's List A). Touch on the Minuet: "right hand louder" | the lists rule steers the second piece; the learned Minuet is now a carrier |
| 8 | promotion round, Connecting chords Level 1 (three random cold takes): 3 clean: passed. Level 2 opens: cadences-11 (the minor cadence). Solo piano: accomp-31 (waltz bass) at 84. Reading: k-read-6 (three flats): 2 of 3 clean | end of week 2 |

After two weeks: Scales working at Level 3 with one step passed; Sight-reading 3; Connecting chords from 1 to 2; one piece learned and in use as a carrier, one begun. The level test placed him; the fade and re-climb rules handled the rust; the gap factor sent a third of every session to the harmony he never had.

### 3.3 A classical Level 5 player who starts Jazz (40 minutes, five days a week; a quarter of the time stays Classical)

Day 1 knowledge: Classical records at Level 5 in Technique, Harmony (Classical), Sight-reading; a level test for the Jazz-only parts.

| Day | The session | What the engines did |
|---|---|---|
| 1 | Jazz level test (20 min); then Dorian and Mixolydian (the church-mode steps scales-19 to -27) | a mode is a known scale from another degree: transfer 0.9 x her 4.0 notes/s = 3.6 against a Level 1 target of 2.0: check take, clean, 120 %, clean: passed in one session each |
| 2 | Harmony (Jazz): k-sharm-71 (two-note shells), k-sharm-66 (shells 1-3-7): evidence from her triads x 0.6 for a new voicing still exceeds the Level 1-2 targets: check takes, both clean. k-vl-3 (the 7th falls to the 3rd). Time (Jazz): swing with a full click (Round 4's Level 1 row): her 8ths are even: ratio 1.1, window 1.6-3.0 at this tempo: almost | harmony is climbed in minutes; swing is not. "Rhythm: your 8ths were even; long-short is asked." The weak factor raises Jazz Subdivision for the fortnight |
| 3 | k-cadlib-27 (ii-V-I in triads): check take clean: the second first-take pass in a row at Level 2, so the engine offers Level 3. k-cadlib-1 (shells through the ii-V family): 0.75 changes/s asked; she opens at 0.68 and needs four keys. Solo piano: k-lh-4, k-comp-9 (shells in the Charleston) with the band at 88 | first real resistance: four keys, and the band |
| 4 | Comping: C-2 (blues in shells, Charleston) at 88: notes right, second hit 12 % late against the band (9 allowed): almost; tempo holds. Improvisation: forms 0c and 1d (I and V), then 2a (basic blues). Swing: ratio 1.5: inside the window | "timing-only" misses hold the tempo (your section 14) |
| 5 | k-cadlib-1 passes in C and F; B-flat and E-flat open at 0.9 x. C-2 clean at 88 and 100 with the band. Reading: RD-1 (lead sheet: melody and roots): her sight level is 5, so it opens at once: 3 fresh items clean. First standard: "Basic 12-bar blues in G", the Level 0 run: one chorus of shells, one chorus of solo over held shells | the Level 0 standard is learned on day 5: one continuous run, both choruses inside their limits |
| 6 | owed colds. Solo piano: S-1 (held shells under an improvised line, one rule): clean at 92. By ear: E-3 (trading one bar): 5 of 8: she copies the notes and misses the swing. Classical quarter: her current piece and a Level 5 etude | S-1 counts for Solo piano; Improvisation receives the tempo evidence |
| 7 | k-cadlib-1 in four keys: step passed. k-cadlib-2 (guide tones through the family): opens at 0.8 x (same family). H-7 (diatonic turnaround). C-3 (three rhythms) at 100 | |
| 8 | k-cadlib-2 and k-cadlib-28 pass. Comping: C-4 (free, two rules). Standard 2: "Jazz blues in F" (Level 2): the run fails on the solo chorus: a guide tone on the change in 9 of 12 bars (80 % asked: 10): almost | the rule that failed goes to Improvisation as "owed" |
| 9 | promotion round, Connecting chords Level 3 (Jazz): 2 clean, 1 almost: passed. Level 4 opens: voicings-4 (rootless A and B): a NEW voicing: untimed first, then 0.5 x target | rootless voicings are where a classical hand truly starts from zero |
| 10 | voicings-4: 54 > 60 > 66 (half-note changes). Swing on 2 and 4 (Round 4's Level 2 row): clean. "Jazz blues in F": the run is clean: LEARNED | end of week 2 |

After two weeks, Jazz side: scales at Level 3-4 (transfer did the work); Harmony at Level 4 working; Comping Level 2 passed, 3 working; Jazz Subdivision at Level 2; two standards learned (Levels 0 and 2); Improvisation at about Level 2. The engine let her skip what her hands knew and stopped her exactly where jazz begins for a classical player: swing, the band, rootless voicings.

### 3.4 A Jazz Level 5 player with weak reading (sight level 1; 40 minutes, four days a week)

| Day | The session | What the engines did |
|---|---|---|
| 1 | normal Level 5 work, shown as symbols and diagrams (your rule: nothing is blocked by weak reading): k-cadlib-10 (drop 2 through ii-V-I), k-comp-17, S-2 (walking by rule), form 5a. Reading block, 12 minutes: k-first-8 (bass-clef notes, untimed), k-read-1 (five-finger, each hand): 4 fresh items, 2 clean, at 52 | the gap factor (other areas 5, reading 1) is at its maximum; the block is capped at a third of the session |
| 2 | k-read-1: 5 items, 4 clean, 52 > 56. The divided-hands variant: 2 of 3. One passed voicing (shells through ii-V-I) is SHOWN ON THE STAFF as a display variant | the display leans to the weak channel on material he already owns: one new thing, and it cannot fail the step |
| 3 | k-read-1 and k-read-2: 5 items, 5 clean, 60. Last 8 fresh items: 7 clean, none "not", over 3 sessions: Sight-reading Level 1 PASSED. Level 2 opens: k-read-4 (a melody over held notes) | the fresh-item rule: 6 of 8 |
| 4 | k-read-4: 4 items, 2 clean: the left hand's notes are the misses, so the next items put the melody in the left hand | weaker-hand rule applied to reading |
| 5 | (5 days later) reading opens one mark lower (fade), back at once. control-12: 4 items, 3 clean. Jazz side: k-sharm-62 passes in 6 keys; promotion round for Building Level 5 | |
| 6 | k-read-4 and control-12: 5 items, 4 clean, 58. Standard: Tune Up, 3 choruses: clean: learned | reading costs him a third of each session and takes nothing else away |
| 7 | 5 items, 5 clean, 63. Last 8: 7 clean: Level 2 PASSED. Level 3 opens: k-read-3 (position shifts), k-read-6 (three flats) | |
| 8 | Level 3 items: 4, 2 clean at 56. By ear E-3 two-bar trade: 7 of 8 (his strong channel) | end of week 2 |

After two weeks: Sight-reading from 1 to 3 working. RD-1 (the lead sheet at sight) opens at reading Level 4, perhaps three weeks on. Everything else moved as for any Level 5 player.

### 3.5 A Level 7 player on both tracks (60 minutes, six days a week)

Baseline minutes, about (Round 1, A7): Technique 6, Touch 4, Time 4, Harmony 6, Solo piano 5, Comping 5, Improvisation 9, Sight-reading 4, By ear 4, Repertoire 13.

| Day | The distinctive part of the session | What the engines did |
|---|---|---|
| 1 | scales-8 (a 3rd apart, 4 octaves) in E-flat; advanced-4 (double 3rds, risk); grid cell k-cadlib-36 (tritone ii-V in shells) in keys 5 and 6 of 12; piece: Chopin, "Raindrop", sections 3-4 | advanced-4: four takes, then the risk cap stops it for the day, with no challenge take |
| 2 | challenge take on scales-8 at 1.18 x: not clean (timing): the working tempo holds. Comping: C-5, three rules, at 160: gaps 74 %, vary and register kept: clean. Standard: Confirmation, choruses practised singly at 160 | one challenge in about seven takes; a failed one costs nothing |
| 3 | promotion round, Connecting (Jazz) Level 7: three random cold cells in keys the engine picks: 2 clean, 1 almost: PASSED. Classical Harmony: cadences-12 (Neapolitan) in 12 keys: keys 9-12 each on one cold take | the "faster pass in a related key" rule makes 12 keys affordable |
| 4 | Time: k-rhythm-24 (click every 2 bars): back 9 % early: limit 11 %: clean (correction 1). Slow challenge: a known ballad at 40 with the click on the 8th. Sight: k-read-13, 16 bars: clean at 84 | |
| 5 | Solo piano: k-harm-3 (four-way close under a public-domain melody) 116 > 132; k-nola-4 in its reduced form (he cannot strike a tenth: `span`). By ear: k-ear-16 (a bridge): 3 of 4; E-3 fast trade | the reduced form passes like the struck one |
| 6 | "Raindrop": whole at 85 % of the mark: 96 %, in free time: LEARNED. Touch on it: the long crescendo (D-slope 30): rise 26: almost | free-time piece: no timing measure; pedal and marks wait for "fully learned" |
| 7 | rest day | |
| 8 | all openings about 5 % lower after two days (half that for passed steps). Kept piece: Mendelssohn, op. 19 no. 1, learned 31 days ago, cold: 94 %: almost: it goes back to the coach for one section | "kept" is the only place the engine tests retention of a whole piece |
| 9 | Etude: Czerny op. 740 no. 2: target is the lower of 0.85 x the mark and the Level 7 peak load: 5.3 x 1.6 / 0.75 allows 11 notes/s, so the mark decides. jazz-4 (upper structures) in 12 keys | |
| 10 | Confirmation: the run, 4 choruses at 176: the second solo chorus keeps its rules in 84 % of bars (90 asked): almost. Walking: S-2, three rules, under guide tones | the missed rule is owed in Improvisation |
| 11 | Improvisation form 7a at 176 with the owed rule; Harmony by ear: k-ear-13 two-way (tritone substitute or plain V?): 7 of 8. Sight (Jazz): k-read-14: clean | |
| 12 | Confirmation: the run is clean: LEARNED, chart hidden for the last chorus. "Raindrop" with pedal gate and marks at the mark: FULLY LEARNED fails on one pedal change (old harmony caught in bar 28) | |
| 13 | promotion round, Comping Level 7, both cold takes with the band: passed. Level 8 Comping opens: C-6 (an unseen chart) | end of week 2 |

After two weeks: two promotion rounds passed (Connecting, Comping); one piece and one standard learned; one kept piece sent back; nothing practised more than three takes in a row; Touch and Time fed entirely from his pieces and scales.

### 3.6 Strong hands, weak left-hand harmony (Classical; Technique 6, Repertoire 6, Sight-reading 5; Harmony 1, Solo piano 1, Harmony by ear 1; 30 minutes, five days a week)

| Day | The session | What the engines did |
|---|---|---|
| 1 | k-first-10 (block chords from symbols), k-vl-1 (a triad to its nearest inversion), cadences-1 in C | his hands can do all of it: his blocked chords in Technique give evidence far above the targets, so every step opens as a check take at the target. The check takes are NOT clean: he hunts for each chord: stops of 2-3 beats. "Continuity: 3 beats before the F chord; 1 allowed" |
| 2 | the same three steps: untimed, then at 0.5 x target: clean. k-rbr-4 (I and V under a melody the app plays): 3 of 4 | the evidence said "too easy", the take said no, and the engine believed the take |
| 3 | cadences-1: 48 > 54 > 60 in C; G opens at 54. accomp-30 (left-hand block chords, written out): check take clean at once | the split shows in the data: patterns from the staff are easy for him, chords from symbols are not. The display axis keeps the harmony steps on symbols and numerals |
| 4 | cadences-1 and k-vl-1: cold passes in C and G. H-6: clean on the first take. k-sharm-43 (triads and inversions on every degree, shown as numerals). Harmony by ear: E-2 (I or V? the bass note): 5 of 8 | the gap factor gives these sub-areas most of every session; Technique keeps its 4 minutes |
| 5 | promotion round, Connecting Level 1: 3 clean: passed. Level 2 opens: cadences-11, cadences-8. Solo piano: accomp-31 (waltz bass) and accomp-1 (Alberti) both pass on first takes: the engine offers Level 3: accomp-32 (Alberti through the cadence): clean | two first-take passes in a row open the next level (Round 1). Left-hand harmony will run up towards his Technique level wherever the notes are given |
| 6 | (after the weekend) openings 6 % lower, back at once. cadences-3 in D and A. voicings-2 (root-position 7th chords). k-rbr-6 (I, IV, V; a fresh melody each time): 2 of 4 | and it stops wherever he must choose the chords |
| 7 | cadences-11 and cadences-8: cold passes. k-rbr-6: 3 of 4. The piece he is learning (Chopin, Waltz in B minor): the app names the chords of bars 1-8 and asks for them as blocks before the section is practised | the link "figures found in a piece" used for harmony: his repertoire becomes harmony material |
| 8 | promotion round, Connecting Level 2: 2 clean, 1 almost: passed. Level 3 opens: cadences-2 (I-IV-I6/4-V7-I) at 0.6 changes a second; H-2 (V7 and its inversions) | four keys are asked from Level 3 |
| 9 | cadences-2 in C and G; k-vl-4; k-rbr-7 (with a cadence at each phrase end). Harmonize: of the last 8 fresh melodies with I, IV, V, 6 clean: k-rbr-6 done. Harmony by ear: k-ear-26 (the bass of I, IV, V): 6 of 8 | |
| 10 | cadences-2 in F and D: all four keys begun, cold takes owed. k-sharm-9 (a triad with a given note on top) | end of week 2 |

After two weeks: Connecting chords from 1 to 3 working (two promotion rounds); Left-hand harmony from 1 to 3 or 4 on written patterns; Harmonize at Level 3 working; Harmony by ear from 1 to 2. The engines separated two things a level number hides: what his hand can play, and what his head can find.

### 3.7 What the six runs showed

- The tempo engine needed two clauses (correction 7). Nothing else broke.
- The "offer the next level" path is what makes the app bearable for learners 2, 3 and 6. It must stop at the first take that is not clean, and it did.
- Selection's gap factor works when one area lags (learners 4 and 6). With three lagging areas (learner 6) they take most of the session; that is right for him and should be shown ("this week: harmony").
- The cap of one new step per 10 minutes is tight for a beginner's first sessions and right afterwards.
- Piece variations, fresh sight items and by-ear items reached the learners inside the workout, without being chosen from a menu.

---

<a id="top-20"></a>

## 4. D2. The 20 most important changes, ranked

| # | Change | Rounds |
|---|---|---|
| 1 | One tempo engine in density x complexity: opening from the best related record, steps by load, floors for band material, the untimed take as the first record | 1, 12 |
| 2 | The chord ladders (voicing, progression) owned by Harmony; every other area reads its content level from them. This alone re-levels about 150 steps | 5, 6, 7, 11 |
| 3 | Targets that rise with level in every area: chord changes 0.4 to 1.5 a second; Touch at 0.9 x its carrier; reading at level speed / 1.6; a fixed pulse where speed is not the point | 3, 5, 7, 9 |
| 4 | The jazz core that is missing: swing comping at Levels 2-4, comping behind a soloist, held shells under an improvised line from Level 3, walking bass by rule, the swing ladder from Level 1, trading, the lead sheet at sight | 4, 6, 7, 8, 9 |
| 5 | Levels 0 and 1 repaired: a block triad and I-V-I before any cadence; arpeggios out of Harmony Level 0; 8ths at Level 1 and triplets at Level 3; held-finger work out of Level 1; hands taking turns at Level 0 | 2, 4, 5 |
| 6 | Every gate written as a test code can run: 12 for Touch, 7 for Time, 9 comping rules, 6 harmonizing rules, 5 walking rules | 3, 4, 6, 7 |
| 7 | Learned pieces reach the workout as carriers for Touch and Time (built, never yet played by anyone) | 1, 3, 4, 10 |
| 8 | The copyright audit: `melody_source` on every melody-bearing variant; 50 steps and 649 variants in Solo piano alone; comping steps renamed "through the form" | 6, 7, 10 |
| 9 | Fresh pools made of real music: about 150 items a level for reading, 40 for the ear, 24 for harmonizing; enumerated patterns at Levels 0-1; nothing written by a model | 7, 8, 9 |
| 10 | The library: 17 pieces and 6 etudes shelved above Level 8; `work`, `list`, `mark` tags; more pieces at Level 4; etudes for Level 8; standards re-levelled and supplied for Levels 7-8 | 10 |
| 11 | Passing as parameters: error budget of one note in 64; keys 2 / 4 / 6 / 12; fresh items 6 of 8; a sub-area is required only where it has three steps; different lists for the three pieces | 1, 10 |
| 12 | "Learned" defined for a standard; four memory steps | 10 |
| 13 | The drift limit that grows with the silence; the swing window that narrows with tempo | 4 |
| 14 | Calibration per instrument, and "input capability" (pedal type, velocity, microphone) deciding which steps exist for a learner | 3 |
| 15 | The band as the normal condition from Level 2, with a floor per style; when the floor is too high, the form is eased, never the groove | 1, 6 |
| 16 | Tenths and other stretches: a `span` tag and a reduced form that passes | 5, 7 |
| 17 | Risk material: capped takes, halved steps, no challenge take | 1, 2 |
| 18 | Steps that are really axes become axes: "in more keys", "with the drums", "left hand alone", "the next phrases", the scale twice at two speeds. Fewer steps, same content | 2, 5, 6, 7 |
| 19 | Steps filed in the wrong area moved (the list in Round 11, 3.3) | 2, 5-10 |
| 20 | The map's small changes: cross-credit between Comping and Left-hand harmony; one left-hand sub-area in Classical; memory as an achievement; styles and Harris as strands; Improvisation 0-3 open to Classical; modes optional for Classical | 11 |

---

## 5. D3. The ten things I am least sure about, and the app data that would settle each

| # | Uncertain | Why it matters | Data that settles it |
|---|---|---|---|
| 1 | The transfer factors (0.9 related key, 0.75 hands together, 0.6 new voicing and the rest) | they set every opening tempo | for each kind of pair: first clean tempo on the new step divided by the record it was derived from. A few hundred pairs per kind fix the factor |
| 2 | The complexity table (chords 0.35 a voice, leaps 1.8, two jobs 1.2, at sight 1.6, the improvised line) | it sets every cap and every step size | clean-take rate against density, by material type and level; the complexity is the ratio of the tempos at equal clean rate |
| 3 | How fast skills fade (3 % x log2 of days, halved when passed) | it sets reviews and returns | first-take tempo after gaps of 1, 7, 30 and 90 days against the last clean tempo, for passed and unpassed steps |
| 4 | Scale speed at Levels 7-8: ABRSM's 5.3 and 5.9, or RCM's 6.9 and 8.0 for the same repertoire | Technique's top two targets | the scale tempos of learners who have learned Level 7-8 pieces |
| 5 | Every Touch limit (bands, slopes, balance of 8 to 15 units, pedal windows) | all are my judgement | the distribution of each test on takes that a teacher marks right, per instrument after calibration |
| 6 | The Jazz ladders above Level 5: the width of the grid's Level 6; comping thresholds such as 70 % of chords in the gaps | no practical exam stands behind them | time to pass per grid cell; rule-kept shares on takes that jazz teachers rate good and poor |
| 7 | Item difficulty for fresh material: By ear's table (notes, leaps, hearings) and reading's density | both are board tables converted, plus judgement | clean rate by field value; the level where it crosses 75 % |
| 8 | A piece's target (0.85 x the mark) and the level check (1.6 x level speed) | it decides what "learned" costs | the tempo at which learners first reach 95 % of the notes, against the mark, piece by piece |
| 9 | Selection weights, the workout shares and the cap on new steps | all judgement; the beginner run suggests the cap is tight on day 1 | within the app: promotions and return visits per practice minute under two weight sets |
| 10 | Stride and walking loads, and the band floors by style | no source; injury risk for stride | clean rate against tempo for each style: the floor is where the curve falls again at the slow end; fatigue signatures on stride takes |

Also less than sure, and already marked where they occur: the number of axes in one take; 6 of 8 as the fresh-item share; how many adults can strike a tenth; whether a microphone can judge a sung pitch; and the three "less sure" changes to the map in Round 11.

---

## 6. What was and was not checked in this work

**Checked at the source (a):** ABRSM Piano 2025-2026 (scale speeds, key order, sight-reading table); RCM Piano 2022 (technical requirements, ear tests, sight reading, repertoire and etude lists, memory rules; its 2024 musicianship addendum in part); LCM 2026 (piano keyboard-harmony tests, electronic-keyboard accompanying tests); ABRSM theory Grades 6-8 (chord order); ABRSM Jazz Piano (structure); Trinity (exam structure only); RSL (structure, quick study); Levine's chapter order; the research cited in Rounds 1, 3 and 4 with links there.

**Not checked (b or absent):** Trinity's technical and sight-reading requirements (its files would not open); ABRSM Jazz Piano grade by grade; ABRSM Practical Musicianship beyond one grade; Berklee; Siskind, Mark Harrison, Galper, Aebersold, Barry Harris's own ordering; stride and walking-bass methods; Cortot, Brahms, Taubman-based texts beyond what Round 2 cites; the public-domain status of any single tune or edition.

**Self-check for the whole task.** Every level 0-8 is covered in every area and track where the area exists, with zeros named and judged. Every step cited by id was verified against the inventory by script, round by round (1,092 steps parsed; no bad id in any delivered file). Every new step has a definition code can generate and grade. No left-hand role is placed in Improvisation. No graded step depends on the melody of a protected tune, and none on a melody written by a model. Pass rules are unchanged except where a change is proposed openly: the error budget, the key ladder, the fresh-item share, the lists rule.

---

<a id="open-questions"></a>

## 7. Open questions for you to check

Everything in Rounds 1-12 that is waiting for your yes or no, in one place. None of it blocked the work: the third column says what the files assume until you answer. "Needs your data" items (things only app data can settle) are not repeated here; they are in section 5 and at the end of each round.

### 7.1 Changes to your frozen pass rules (proposed; yours to accept or reject one by one)

| # | Question | The files assume, until you answer | Where |
|---|---|---|---|
| A1 | Allow wrong notes by length: floor(notes / 64) instead of zero? | yes | Round 1, A5 |
| A2 | A timing floor in milliseconds (25 / 20 / 15 / 12)? | yes | Round 1, A5 |
| A3 | Keys for chord work 2 / 4 / 6 / 12 by level band, instead of 2? | yes; Rounds 5-7 are built on it | Round 1, A5 |
| A4 | One "kept" piece per level (a cold run 30 days later)? | offered, marked nice-to-have; blocks nothing | Rounds 1, 10 |
| A5 | Fresh items: 6 of 8 clean and at most one "not"? (your rule gives 8 items in 3 sessions but no share) | yes | Rounds 1, 7, 8, 9 |
| A6 | A sub-area is required at a level only if it has at least 3 steps there? | yes | Round 1, 3.4 |
| A7 | Comping and Solo piano: one of the two cold takes with the band (both from Level 7)? | yes | Rounds 1, 6 |
| A8 | The three pieces from different lists, and at most one entry per work? | NOT applied; proposed for after the library grows at Levels 3, 4 and 7 | Round 10 |
| A9 | From Level 3, the two standards of different kinds (a blues and a song form)? | not applied; I am less sure | Round 11 |
| A10 | "Learned" for a piece at 0.85 x the printed mark, "fully learned" at the mark? (your rule says "at the target" and the export has no target for a piece) | yes | Round 10 |
| A11 | Scale speeds at Levels 7-8: keep ABRSM's 5.3 and 5.9, though RCM asks 6.9 and 8.0 for the same repertoire? | keep ABRSM's | Rounds 1, 10, 12 |

### 7.2 Readings of your rules that I assumed

| # | Question | The files assume | Where |
|---|---|---|---|
| B1 | Cold take against warm-up (sections 6 and 14 differ) | the first take of the session is the cold take when the last clean tempo was at the target; otherwise it is a warm-up and no cold take happens that visit | Round 1, Q1 |
| B2 | "Click on 2 and 4" at Level 0 (section 10) or later? | Level 2 | Round 1, Q2 |
| B3 | "Never above the level's speed" | kept, as load (density x complexity); pieces are exempt and only checked; etudes are capped | Rounds 1, 10 |
| B4 | Counting axes and rules (sections 8 and 14 differ) | one counter; a rule is an axis | Round 1, Q4 |
| B5 | "Free tempo first" | skipped only on a real record at 80 % of target; the untimed take is itself the first record | Rounds 1, 12 |
| B6 | "No melodies written by an AI": is a soloist line ASSEMBLED by fixed code from your own licks allowed? | yes; if not, public-domain melodies only, and the steps still work | Round 6 |
| B7 | The same rule: are enumerated patterns (every 3 to 5-note pattern in a five-finger position) and chord progressions generated from a chord set allowed? | yes: nobody "wrote" them | Rounds 8, 9 |
| B8 | Does an excerpt (the opening of Für Elise), a single variation or a single movement count as a learned piece? | an excerpt never; one entry per work | Round 10 |
| B9 | Jazz Repertoire: 2 standards and NO written pieces required? | yes (my reading of section 6); written pieces optional | Round 10 |
| B10 | The level test grants nothing: so a new strong learner has no passed carrier for Touch | the engine first passes one easy carrier; alternative: steps below the test's level count as carriers | Round 12, learner 2 |
| B11 | By ear: an extra hearing | allowed; turns "clean" into "almost" | Round 8 |
| B12 | Reading and pieces: a restart | counts as a stop | Rounds 9, 10 |
| B13 | The look before a sight item | 30 seconds, keyboard live, at every level | Round 9 |
| B14 | Quick study | 120 seconds with free tries, one graded take, the item one level harder | Round 9 |
| B15 | Take length: ABRSM's sight tests at Grades 7-8 are longer than 40 seconds | two takes per item; alternative: allow 60-80 second takes for reading | Round 9 |
| B16 | A piece or tune already seen: when is it "fresh" again? | never for the learner's own repertoire; a transposed repeat after 30 days | Round 9 |
| B17 | Tenths | the learner says once whether they can strike one; the rolled or reduced form passes equally | Round 7 |
| B18 | Calibration before Touch | 20 seconds of soft, medium, loud per instrument | Round 3 |
| B19 | Memory | optional to Level 2, counted at 3-5, "expected" from Level 6 but never blocking | Round 10 |
| B20 | A standard's run | with the band by default; "band off" as a variant from Level 5 | Round 10 |

### 7.3 The map and the tracks

| # | Question | The files assume | Where |
|---|---|---|---|
| C1 | Church modes: optional for Classical-only learners? | yes | Rounds 2, 11 |
| C2 | Four-octave and interval forms: optional for Jazz-only learners above Level 6? | yes; less sure | Rounds 2, 11 |
| C3 | The 55 pop, gospel, Latin and organ Comping steps tagged for both tracks: Jazz strands, electives for Classical? | yes | Rounds 6, 11 |
| C4 | Classical: Bass and Left-hand harmony as one sub-area? | proposed; the tables keep your two | Rounds 7, 11 |
| C5 | From memory: an achievement on a piece, not a sub-area with a level? | proposed | Rounds 10, 11 |
| C6 | Sing & play: optional, hidden without a microphone, never counted? | yes | Rounds 8, 11 |
| C7 | Improvisation Levels 0-3 open to Classical learners as an option? | proposed | Round 11 |
| C8 | Barry Harris material: a strand, at most a third of Harmony time, never required? | yes | Rounds 5, 11 |
| C9 | Level 0-2 pieces and the rags tagged for both tracks? | proposed | Rounds 10, 11 |
| C10 | Repertoire stays beside the course level (boards give pieces about two thirds of the marks)? | yes, your decision is kept | Round 11 |
| C11 | No Level 9; a "beyond Level 8" shelf for 17 pieces, 6 etudes and 8 Harmonize steps? | yes | Rounds 7, 10, 11 |
| C12 | Cross-credit: a left-hand comping take counts in Comping and in Left-hand harmony? | proposed | Round 11 |
| C13 | Retire the 11 piece drill steps once every library piece exposes its sections? | proposed | Round 10 |

### 7.4 For the Improvisation design (outside this work, but raised by it)

| # | Question | My view (c) | Where |
|---|---|---|---|
| D1 | Your own open question in section 14: at which level does each left-hand doubling open (today: line alone 3, octave 4, 6th and 10th 5)? | keep 3 and 4; the 6th and 10th not before Level 7: Technique first asks a WRITTEN scale a 3rd apart at Level 7 and a 6th apart at Level 8 | Round 2's table; not decided in this work |
| D2 | Forms 6e and 7f carry left-hand comping | their left hand belongs to Solo piano's ladder (S-1, from Level 3) | Round 7 |
| D3 | Swing form 1c at Level 1 | fine once Round 4's swing step (full click) sits at Level 1 | Round 4 |
| D4 | k-phrase-7 and -8 (long bebop lines "by ear") | Vocabulary, shown by ear | Round 8 |
| D5 | How many takes pass an improvisation step? | 3 of 4 takes keeping the rule, over 2 sessions: one take varies too much | Round 1, A5 |

### 7.5 Facts only you can supply

| # | Question | Why it matters | Where |
|---|---|---|---|
| E1 | Which tunes stand behind the 581 variants of the k-harm, k-tune and k-tex families, and is each melody public domain? Whose tune is "Evening Lamp" (k-gig-2)? | if not public domain, those steps break your copyright rule | Rounds 7, 10 |
| E2 | Does the library already hold a tempo mark, a list, a work id and sections for each piece? | Round 10 runs on them | Round 10 |
| E3 | Is there already a pool of public-domain melodies and fragments, and how large? | reading needs about 150 a level, the ear 40, harmonizing 24 | Rounds 7-9 |
| E4 | Does the lick library go beyond Level 4? | trading at Levels 5-8 draws on it | Round 8 |
| E5 | Which pedals and inputs do your learners have (continuous pedal, second pedal, microphone only)? | decides which Touch steps exist for whom | Round 3 |
| E6 | Do the standards without a melody outnumber those with one, and which have one? | decides where a head can be asked | Round 10 |

[Back to contents](#contents)
