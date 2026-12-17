# SPEC-LEVEL-TEST-ADAPTIVE v0.2 (2026-12-18): one level-test engine for every course, a guessing game over difficulty per sub-area

Doc status: draft — v0.2 for owner review: core reworked on the owner's answers of 2026-12-18. The test is per COURSE (piano, guitar, bass, drums, voice and the Ear course; no voice part inside piano), one engine over each course's own sub-areas; playing by ear is a sub-area inside the instrument courses. Per sub-area a guessing game over one ordered DIFFICULTY scale (content levels × tempo, key, hands, range, motion, voicing/feature and variation, one number 0–100): an explicit bracket [highest clean, lowest miss] searched both ways (a clean steps up, a miss steps down into the bracket, the probe at the midpoint; jumps grow with consecutive cleans only while no miss bounds the top), stop when the bracket is inside one level (+1 confirmation take when borderline); the next sub-area of an area starts from the previous one's result. No separate challenge take. Repertoire not tested (decided). Probe tempo 0.9 of the probe's target (approved). Time estimate §5 (piano one track ≈ 25–40 min → sittings of ≤ 20 min, resumable). The v2 rules kept; the 301 hand-written rungs, `voiceLevelTest.ts` and the separate Ear placement search replaced. spec-check and one red-team round run, owner clarification on the two-way search folded in (2026-12-18)

Docs only. This spec changes no app code.

Sources: owner answers 2026-12-18 (memory owner-answers-2026-12-16, last lines: Repertoire not tested; the probe tempo may stay but tempo must JUMP, the more clean takes the bigger the jump, no single challenge take per area; the test is per COURSE, no voice test in piano; the Ear course uses the same adaptive engine; playing by ear is a sub-area inside; the core is a guessing-game bisection over difficulty; the target is a general level per sub-area, not the position inside the level; the spec must estimate the total time); owner rule 2026-12-18 ("daily workout + level test must be content-proof … C 80 → F 100 → D♭ HT 120 → A♭ 2 oct contrary 120"); memory level-test-v2-after-subareas (few takes, several measures per take, extra take only when unsure, a sub-area starting at L appears only once L is in reach), level-test-rules (2026-11-13: sections, rising difficulty, changing keys, on the instrument, "Again" starts at once), level-test-decisions (2026-11-30, all 6); docs/research/WORKOUT-LEVELTEST-AUDIT.md §B, §C; SPEC-LEVEL-TEST v2.14; SPEC-PLACEMENT v3.13 (the Ear test's accelerating search, the pattern this engine generalises); SPEC-TRACKS v0.7 §5; SPEC-WORKOUT-SUBAREA v0.2 §2.1 (units, one engine for every course).

## 0. The rule in one paragraph

Each course has one level test, run by one engine over that course's **sub-areas** (its registry: piano's sub-area table, the Ear course's seven areas and their skills, other courses' areas until their tables land). For each sub-area the engine plays a **guessing game over difficulty**: every possible probe of the sub-area sits on one ordered scale (its content levels, and inside a level its tempo, key, hands, range, motion, voicing and variation), shown as one number 0–100. The first probe sits one level below what is known; each clean take jumps **up**, and the jump grows with every clean in a row (the owner's C major ♩80 → F ♩100 → D♭ hands together ♩120 → A♭ two octaves contrary ♩120); the first miss turns the climb into a **bisection** (0–100 → 50 clean → 50–100 → 72 miss → 61 …). The goal is the **level band**, not the position inside it: the sub-area stops as soon as the clean and the missed probe are one level apart, with one confirmation take when the deciding take was borderline. The next sub-area of the same area starts where the first one landed, so it usually needs one or two takes. Repertoire is not tested. The result is test-only sub-area evidence, low-biased and hollow ("Placed"); area levels come from the existing rules. Nothing in the engine names a course, level id, family or key.

## 1. Today (audit §B, grep 2026-12-18)

- **Instruments:** `drills/levelTest.ts` (921 lines): 30 hard-coded strands (`StrandId :13`), ~301 literal rungs `r('<levelId>', <key>, { family: start, … })` (`:72-290`), course compositions `pianoStrands :309-345`, `guitarStrands :475`, `bassStrands :611`, `drumStrands :721`, an `ear` strand at the keys (`:229`), `STYLE_CHECK_RUNGS :737`, the bracket search `recordTake` / `nextStep` / `strandTakes` (`STRAND_TAKES` 4, 5 for ≥ 10 steps). One dimension only (a fixed list per strand; key fixed per rung; tempo = the level's own; no variation); result per family start level (`places`) and per area `placedTier`; no sub-area result. About 25–35 takes for piano (≈ 15–20 min at ≈ 35 s per take, §5.1).
- **Voice:** `voiceLevelTest.ts`: its own sections over `VOICE_TEST_FAMILIES`, reusing `recordTake` / `startState` from `levelTest.ts`, its own `SKIP` kinds (range, vibrato-register, scat).
- **Ear course:** `placement.ts` ("Find my level" 3.0, SPEC-PLACEMENT): an accelerating search per rating skill (climb 1, 2, 4 rungs while right, bisect once missed), the first skill of an area searched fully, the next ones started where the area points, the rest of an area inferred once two skills agree; `earPlacedTier.ts` maps the ratings to a content tier per Ear area.
- So three search engines exist for one job. Breaks on content change: a step that moves level leaves stale `places`; a new step or sub-area is never tested; `placedTier` has no track dimension.
- Kept and working: track filtering (`itemInTrack`), the v2 rules (start one below known, median `placedTier`, hollow "Placed", no silent lowering, test-only rows + 20 XP), the runner UI shell, the Ear test's search pattern (generalised here).

## 2. Per course: which units are tested

### 2.1 One test per course

The test belongs to a **course** (owner 2026-12-18). The piano test probes only piano sub-areas; the voice course has its own test on the same engine; the Ear course's test is the same engine over the Ear sub-areas, not a separate one. A learner in several courses takes each course's test from that course.

A **unit** = (sub-area, track), as in SPEC-WORKOUT-SUBAREA §2.1, read through the one registry function `unitOf(course, stepId)` / `stepsOfUnit(course, unit, level)`:
- **Piano:** the sub-area table (`SUB_AREAS`); S units once, V units per chosen track, O units only in their track.
- **Ear course:** the seven areas of `earAreas.ts` (`EAR_AREA_DEFS`), their rating skills as sub-areas (22 today); one track. An Ear unit's levels are its area's content tiers that exist (`earTiers(area)`, mapped to ratings by the one anchor table `earTierAnchor`), not a fixed L0–8: the game runs over that unit's list of levels (§4.1), and a probe is the skill's `LADDERS` rung nearest the tier's anchor difficulty. Skills outside the seven areas (`absolute`, timbre, the sung skills `SUNG_SKILLS`) are not units of the Ear course test: the sung skills belong to the voice course, `absolute` and timbre are `probe: false`.
- **Guitar, bass, drums, voice:** their areas as units until their sub-area tables are registered (`areaMap.ts` families → area, the step's own tier); one track each. When a table lands, only the registry data changes.

**Tested units** = units with `gates: true`, the registry flag `probe !== false`, and not Repertoire:
- **Repertoire not tested** (owner 2026-12-18, decided): `pieces`, `standards`, `memory` and every course's repertoire area. The result screen says "Repertoire: measured by your pieces".
- **Credit-only units** (`sing`, Sing & play) are not probed.
- **`probe: false`** (registry): units one take cannot judge (voice range, vibrato-register, scat: today's voice `SKIP`); they show "measured in practice", never a guessed level.
- **Playing by ear inside an instrument course** (`melodic`, `harmonic`, `transpose` in piano; the `byear` area in guitar and bass) is an ordinary unit of that course's test, probed on the instrument with fresh generated material. It is not the Ear course.
- **In reach** (level-test-v2): a unit whose first level `first(u)` is above its area's current estimate + 1 is not probed yet; it joins as soon as the area (or, before the area has a result, the course estimate) reaches `first(u) − 1`. Otherwise it shows "not reached yet" (no level, no zero).
- **Not measurable on this input** (`MIC_BLIND` registry flag, replacing `TOUCH_FAMILIES` / `MIC_BLIND_FAMILIES`): "not measured on this input", never a guessed level.

### 2.2 Order

Areas in the course registry's order (piano: Technique first, so the first probes double as the warm-in), units inside an area in registry order. A two-track learner: the S units once, then the first track's V/O units, then the second track's V units (each seeded by the first track's result for the same sub-area, §4.4).

## 3. The difficulty scale (one number per probe)

### 3.1 What makes a probe harder

For each unit the engine builds one ordered list of possible probes from the registry and the engines, never from this spec:

| Dimension | Easier → harder | Source |
|---|---|---|
| Content level | the sub-area's steps at L0 … L8 | `stepsOfUnit(course, u, L)`, filtered by track (`itemInTrack`) |
| Tempo | follows the step: each step's target rises with its level | the tempo engine: `testProbeBpm(step)` (§3.3); not an independent dimension, so the owner's ♩80 → ♩100 → ♩120 comes from the step targets |
| Key / accidentals | few → many accidentals; inner → outer key tier | the unit's key set `K_s(L)` (promotion's key sets) |
| Hands | separate → together | the step's hands field, open level per sub-area |
| Range | 1 octave → 2 → 4 | the step's range axis |
| Motion | parallel → contrary (→ mixed) | the step's motion axis |
| Voicing / feature | the sub-area's own feature ladder (inversions, drop voicings, extensions, LH pattern …) | the steps' own tiers |
| Variation | none → one axis → two axes | `rankAxes` over `axesFor(u)`, open by level (SPEC-VARIATION-LOAD) |
| Ear course | tier, key and register, playback tempo, length (notes or chords per question), voicing spread and timbre | the Ear exercise's own tier and generator axes |

Every dimension value has an **open level** (the level at which the app first asks it). A probe "tests level L" only when every parameter opens at ≤ L and at least one opens at exactly L.

### 3.2 One number: D = 0–100

The nine levels are nine equal bands of the scale: level L covers D ∈ [100·L/9, 100·(L+1)/9). Inside a band, probes are ordered by their **combination load** (how many parameters sit at their band's top; SPEC-VARIATION-LOAD), so the band's easiest probe sits at its bottom and its hardest at its top. The number is the engine's coordinate (and the owner-facing explanation); the learner sees the probe's parameters as chips (§6.3), never the number.

**The probe for level L** is the band's **middle** (D ≈ 100·(L + 0.5)/9: L4 = 50, L5 = 61, L6 = 72, L7 = 83, L8 = 94): a typical level-L realisation, not its easiest (low bias: a clean must show L). The generator picks it by `rankAxes` among the band-middle candidates (least used in this test first: a new key and a new step each take).

**Why the test only needs band middles:** the goal is the level band, not the position inside it (owner). A clean at L's middle and a miss at (L+1)'s middle decide the band; a probe between them could only tell where inside band L the learner sits, which the test does not need. So the bisection's midpoints are always whole levels, and the owner's example reads as levels: 0–100 → probe 50 (L4) clean → bracket 50–100 → probe 72 (L6) miss → probe 61 (L5) … The in-band order still decides **which** realisation each level's probe uses (its middle), the confirmation take (§4.2 item 6: another realisation at the same level) and what a jump changes (several dimensions at once: key and tempo, then hands, then range and motion, as in the owner's example).

**Snap:** a level with no content in the unit (`KNOWN_EMPTY`) is skipped by the scale (the next level's band follows directly); a probe never lands on an empty level.

### 3.3 The probe tempo (approved 2026-12-18)

`testProbeBpm(step)` (new, `tempo/start.ts`, the one tempo engine) = the step's catalogue target tempo × `TEST_PROBE_SHARE` = **0.9** (owner-approved), rounded to the metronome grid; nothing else sets it. (Named apart from the key session's existing `PROBE_SHARE` 0.6 / `levelProbeNps`, which stay as they are.) Why 0.9: a probe is one cold take with no warm-up; the full pass tempo (0.95, `PASS_SHARE`) asked cold would place returners and mic learners low; the start share (0.8) is where practice of L begins, so a clean there does not show L. Untimed units (sing-back by ear, free-time harmonize) probe untimed. No warm-up (SPEC-WARMUP §2.7): the first probe, one level below the known level, is the warm-in.

### 3.4 One take, several units

A probe's take is graded once and credited by component through the one credit path (`alsoRecordsOf` / the axis's home sub-area, owner 12-18): hands together → Hands, a dynamics shape → Dynamics, a comp rhythm → Comping, an LH pattern → its Solo sub-area. A **secondary** credit can raise the **seed** of that unit (§4.4) but is never its own probe: every placed unit has ≥ 1 own probe.

## 4. The guessing game per unit

### 4.1 State: an explicit bracket

Per unit the engine keeps its **list of levels** `V` = the unit's levels that have content, in order (empty levels are not in it, so no probe can land on one; for an Ear unit, its area's tiers), and the **outcome of every probe asked** (level → outcomes, in order; the pending probe's full descriptor too, §5.4). From these it derives the bracket:

- `low` = the index in `V` of the highest level with a **clean** own probe that no later miss at the same level retracted (none = −1, "below the first level");
- `high` = the index of the lowest level with a **miss or almost** own probe above `low` (none = `len(V)`, "above the top").

So a confirmation that changes a result simply changes the derived bracket; nothing is overwritten.

Each probe take gets one outcome from the one grader at the step's frozen thresholds:
- **clean**, and inside it **near-clean** = clean with its accuracy within `NEAR_ACC` = 0.03 of the clean threshold (**guess**);
- **almost** = the grader's existing "almost" verdict (0.70, like every module, owner 12-18), which includes a no-tempo-penalty take (a whole-octave slip is "not clean, no tempo penalty", `types.ts:1251`);
- **miss.**

Only a clean raises `low`; almost and miss bound `high` ("almost counts one tier lower", v2). A near-clean raises `low` like any clean (it is clean by the frozen rule) and marks the level for confirmation.

### 4.2 The search: both ways, probe at the midpoint

1. **Start** (v2 rule 1, unchanged): a re-test starts one level below what the app knows for the unit (its sub-area level, else its area level). A first test starts one level below the course's self-placement answer (course start), else at L1, for the first unit; later units start from the course estimate or the seed (§4.4).
2. **Clean → step up. Top not bounded yet** (`high` = `len(V)`): the next probe is `low + J` levels, where **J grows with the run of cleans: 1, 2, 3 …** (owner: the more clean takes, the bigger the jump), capped at the last level. This is the only place jumps grow.
3. **Miss → step down into the bracket. Bottom not bounded yet** (`low` = −1): the next probe is `high − J`, J = 1, 2, 3 … by the run of misses, floored at index 0.
4. **Both ends bounded:** the next probe is the **midpoint** `⌊(low + high) / 2⌋`: it moves up after a clean and down after a miss, by halving the bracket. Jumps no longer grow.
5. **Stop** when `high − low = 1` (the bracket is inside one level): **placed = `V[low]`**. When `low` = −1 (the first level missed), the unit is **"just starting"**: a flag, not a level; it shows "just starting", enters no median and no seed (§6.1).
6. **Confirmation, once per unit, both ways** (owner: borderline or very clean → re-probe once): at the stop, if the take that set `high` was an **almost**, re-probe `V[high]` once (up); if the take that set `low` was a **near-clean**, re-probe `V[low]` once (down-check). Another realisation of the same level: a new step, else the same step in a new key; if neither exists the confirmation is skipped and the unit is marked borderline in the log. A clean at `high` moves `low` up and the search continues (now bisecting above); a miss at `low` retracts that clean and the search continues below. A take that is clean **with margin** while the bracket is still open needs no extra take: the next step up already tests it.
7. **Budget per unit:** `UNIT_TAKES_MAX` = 5 own probes, the confirmation counted on top (6 at most; **guess**). At the budget the unit is placed at `V[low]` (low bias), or "just starting".

"Again" is the learner's own instant retry of the same take (it replaces the take; it is not a new probe). Units are visited one at a time inside an area, areas in order (§2.2).

### 4.3 Worked examples (levels L0–L8 all with content; keys and tempi are the generator's picks)

| Case | Probes (outcome) | Bracket after each | Result |
|---|---|---|---|
| Owner's two-way example (seed L4) | L4 clean → L6 miss → L5 clean | [4, 9) → [4, 6) → [5, 6) | **L5**, 3 takes (had L5 missed: [4, 5) → **L4**) |
| Up, the owner's jump example (start L1) | L1 C major ♩80 clean → L2 F ♩100 clean → L4 D♭ hands together ♩120 clean → L7 A♭ two octaves contrary ♩120 miss → L5 clean → L6 miss | [1,9) → [2,9) → [4,9) → [4,7) → [5,7) → [5,6) | **L5**, 6 takes |
| Down, a returner (known L5, start L4) | L4 miss → L3 miss → L1 clean → L2 clean | [−1,4) → [−1,3) → [1,3) → [2,3) | **L2**, 4 takes; lowering the start waits for the learner's OK (v2 rule 5) |
| Borderline up (start L3) | L3 clean → L4 almost → confirm L4 (new key) clean → L5 miss | [3,9) → [3,4) stop? almost → confirm → [4,9) → [4,5) | **L4**, 4 takes |
| Borderline down (start L3) | L3 near-clean → L4 miss → confirm L3 (new step) miss → L2 clean | [3,9) → [3,4) → [−1,3)… [2,3) | **L2**, 4 takes |
| Beginner | L1 miss → L0 miss | [−1,1) → [−1,0) | **just starting**, 2 takes |

### 4.4 Seeding correlated sub-areas (fewer takes)

Sub-areas of one area are correlated (an L6 Scales player is rarely L1 in Arpeggios). So:
- The **first unit of an area** starts from the course estimate so far (the median placed level of the units already done; one below the self-placement for the very first unit, rule 1).
- **Every next unit of the same area** starts **at the seed** = the first unit's placed level (snapped into the unit's `V`). **Seed rule:** a clean at the seed (near-clean included) **stops the unit there in one take** (ceiling not searched, low bias by design); an almost or miss at the seed starts the downward search (§4.2 item 3). A secondary credit from an earlier take (§3.4) raises the seed when it is higher. A "just starting" unit is never a seed.
- **The second track's V unit** seeds from the first track's result for the same sub-area.
- Rule 1 (start one below known) is about a unit's **own** known level; a seed is an estimate and the test is warm by then, so a seeded start sits at the seed.
- Cost of the seed rule: a unit stronger than its area's first unit is placed at the seed (one or more levels low). Safety net: the placement is hollow, the workout's window reaches gate + 1 (SPEC-WORKOUT-SUBAREA §4.6), the challenge keeps rising, and one tap tests that unit alone (§6.4). The §8 gate (± 1 for ≥ 90 %) includes this case.

### 4.5 No separate challenge take

The v0.1 challenge take per area is removed (owner 2026-12-18): growing jumps already push to the ceiling, and the confirmation (§4.2 item 6) is the only extra take. A learner clean at L8 is placed L8 (the top band).

## 5. Time estimate

### 5.1 Seconds per take (measured, then padded)

From `toneturn_take_details` (the owner's real takes; median time from one take to the next, which includes count-in, playing and the feedback line; queried 2026-12-18): scales 21 s (q3 26 s), piece passages 16–24 s, left-hand harmony (`k-sharm`) 42 s (q3 59 s), cadence and key lines 39 s. A probe adds ≈ 5 s to read its chips (new key, tempo, hands). Used:

| Unit type | Seconds per probe take | Basis |
|---|---|---|
| Technique (scales, arpeggios, fingers, hands) | 25 | 21 s measured + chips |
| Touch, Time (several bars, a shape or a groove) | 32 | **guess** (between technique and harmony) |
| Harmony, Comping, Solo, Improvisation (progressions, LH patterns) | 45 | 39–42 s measured + chips |
| By ear, Reading (listen to or read a fresh passage, then play) | 45 | **guess** (listen phase ≈ the played length) |
| Ear course (one probe = `EAR_PROBE_Q` questions of one exercise: 3 when the question has ≥ 4 choices, 4 when it has 2–3 choices (a 2-choice 3/3 is a lucky clean 12.5 % of the time, 4/4 6 %); clean = all right, almost = one wrong; **guess**) | 25 | ≈ 7–8 s per question, **guess** |
| Voice (a sung phrase with count-in) | 30 | **guess** |

### 5.2 Takes per unit (the bisection math)

Nine levels need ⌈log₂ 9⌉ ≈ 3–4 decisions from scratch; the growing climb costs about one more for strong players, and the confirmation adds ≈ 0.3. Simulated with the §4 rules (a sketch of the §8 simulation, 200 learners per profile; true sub-area level = area level + N(0, 0.6), area = learner + N(0, 0.8), clean chance by the §8 curve): the first unit of a course ≈ 3–4 takes, the first unit of each further area ≈ 2.5–3.5, a seeded unit ≈ 1.1–2.5 (one take when the seed holds).

### 5.3 Total per course (sketch simulation: mean takes · median minutes, p90 minutes in brackets)

| Course (units probed) | Beginner (L0–2) | Mid (L3–5) | Advanced (L6–8) |
|---|---|---|---|
| Piano, one track, jazz (24) | 50 · 32 min (39) | 60 · 38 min (45) | 45 · 29 min (38) |
| Piano, one track, classical (21) | 43 · 26 min (33) | 51 · 32 min (38) | 40 · 25 min (32) |
| Piano, two tracks (24 + 9 V units again) | 62 · 40 min (50) | 73 · 48 min (57) | 59 · 39 min (49) |
| Ear course (22 skills) | 47 · 20 min (24) | 52 · 21 min (26) | 40 · 17 min (22) |
| Guitar (8 areas as units) | 28 · 19 min (23) | 29 · 20 min (24) | 20 · 14 min (18) |
| Voice (7 areas as units) | 24 · 12 min (14) | 26 · 13 min (16) | 17 · 9 min (12) |
| **Today's piano test** | 25–35 takes ≈ 15–20 min, no sub-area placed | | |

Beginners probe fewer units (≈ 4 piano units not yet in reach) but need more takes per unit (misses at the low end); advanced players climb fast and their seeds hold. Guitar, bass, voice and drums grow when their sub-area tables land (then about the piano numbers).

Accuracy in the same sketch: placed within ± 1 of the true level for 95–97 % of units; 2+ levels above for 2–4 %.

### 5.4 Cap and resumability (decides the old Q6)

A full piano test (25–40 min for one track) is too long for one sitting, and cutting takes to today's 25–35 would leave most sub-areas unplaced. Proposal:
- **Sitting cap `TEST_SITTING_MIN` = 20 minutes** (**guess**, ≈ today's test length): the sitting ends after the **unit** in progress (never mid-unit); an area's level is computed only when all its in-reach units are done, so a half-done area keeps its current start until the next sitting finishes it. A unit's placement is written as a test-only row when the unit stops (so a reload or device switch never loses it). Piano one track = 2 sittings, two tracks = 3 (the S part once); Ear, guitar, bass, voice, drums = 1.
- **Order inside the cap:** areas with no placed level first (a first test: registry order); a re-test: the areas flagged for re-test first.
- **Between sittings:** placed areas take effect at once (hollow Placed; the workout uses them); unplaced areas show "test continues next time" and keep their current start (never a zero, nothing locked). The Today test card offers "Continue the level test (about 15 min)".
- **Resume:** the state (per unit the probe outcomes, the pending probe's full descriptor: step, key, tempo, realisation; the sitting and unit pointer; the catalogue version) is saved before each probe is shown. A reload shows the same pending probe; a catalogue version change restarts only the unfinished units.
- **No total take cap:** `UNIT_TAKES_MAX` bounds each unit; the sitting cap bounds the session.
- Alternative (open Q1): infer the rest of an area once two units agree (the Ear test's rule today, SPEC-PLACEMENT): ≈ 10–15 % fewer takes, ± 1 accuracy drops to 92–96 %.

## 6. Result

### 6.1 Levels

- **Unit placed level** `P_u` = `lo` at the stop (never above the highest clean own probe; almost counts one lower). Biased low on purpose (level-test-decisions: too high costs weeks, too low corrects in days).
- **Area level per track** by the existing rule (level-test-decisions 2, SPEC-LEVEL-TEST §4.3): the median over the area's tested gating units (S + that track's V/O) of `P_u`, rounded down; snapped to a level with content; "just starting" units and units not reached or not measured do not enter it; an area with only "just starting" units shows "just starting" (no zero); the S level caps both tracks (SPEC-TRACKS §3). Units not reached or not measured do not enter the median.
- **Ear course:** the same: a placed tier per skill, area levels by the median rule. Each skill's rating is set from its own placed tier through the one anchor table (`earTierAnchor`, inverse direction; SPEC-PLACEMENT §9.1), at the tier's lower-middle like today's `SET_AT`, so practice starts at the right difficulty; skills of one area differ when their placed tiers differ.

### 6.2 v2 rules (kept)

- Written as **test-only rows** (v2 rule 6): test-flagged sub-area evidence, no ladder fields, no per-take XP, 20 XP once per course test (at its last sitting); the probes' takes are stored for the take log.
- **"Placed"** (v2 rule 3): units and their steps up to `P_u` show hollow "Placed" (the log records whether `P_u` came from the unit's own bracket or from the seed rule); they close only once practice confirms (the frozen pass rules).
- **No silent lowering** (v2 rule 5): a lower re-test lowers the start only after the learner confirms; rank and ✓ never drop.
- **Offered again** (v2 rule 4): when practice in an area runs ≥ 2 levels away from its placed level, at most once per 30 days; the learner may test one area or one unit alone (§6.4).

### 6.3 Screens (mockup first)

- **Runner:** today's layout (one exercise per screen) plus the unit name ("Technique · Scales"), the probe's parameters as chips (key, tempo, hands, range, motion) with a legend, a progress line by area ("Technique 2 of 4") and the sitting's time left ("about 8 min"). No difficulty numbers, no miss count.
- **Between units:** one line ("Next: Arpeggios"), hands-free (the count-in follows; memory hands-free-practice).
- **Result:** per area the placed level and its units with hollow Placed marks, and the lines "not reached yet", "measured in practice", "test continues next time", "Repertoire: measured by your pieces"; no zeros; a legend for every mark.
- Hebrew: the word for level is רמה; English area names in their own `<bdi>`.

### 6.4 One area or one unit alone

The same engine with a unit filter (By topic or the skill map: "Test this sub-area"): the unit starts one below its known level, no seed, one sitting.

### 6.5 What the test feeds

The start engine (`subW`, SPEC-WARMUP's "no evidence" path), the sub-area gates (`subGatesFrom`), the workout's `L_u` (SPEC-WORKOUT-SUBAREA §4.1), the skill map (hollow), What's next per track; for the Ear course the Ear ratings (§6.1).

## 7. Measure

1. **Evidence unit:** one probe take; clean = the item's own verdict at the probe tempo (the one grader, the level's own thresholds, frozen); Ear: `EAR_PROBE_Q` answers of one exercise at the probe tier.
2. **Pass rule:** none: a test never passes an item (v2 rule 6); it places. A sitting is one session; a probe of a unit within `COLD_GAP_H` of a practice take of the same item is marked "warm" in the log (it still counts: the test asks ability, not retention).
3. **Memory vs skill:** every probe is generated in a new key and realisation (`rankAxes` avoid) and fresh units are always fresh, so a memorised item cannot fill the test.
4. **Through the one engine:** the credit path (`creditOf`, also-credits); placement through the existing placedTier rule; no second scorer.
5. **Ready / round / level:** the test places; promotion still needs the frozen evidence and rounds.
6. **Challenge rises:** the jumps (§4.2) inside the test; after it, the workout's window reaches gate + 1.

## 8. Simulation test (gate for build)

`tests/levelTest/levelTestSim.test.ts`, over the real generator and the real game (`fakeCatalogue()` and the real catalogue): ≈ 200 simulated learners per course and profile (beginner L0–2, mid L3–5, advanced L6–8), each with a known true level per sub-area (area level + N(0, 0.6), area = learner + N(0, 0.8)) and a clean chance per probe from the curve `P(clean | θ, L) = 1 / (1 + exp(−A·(θ − L + 0.5)))`, `A` = 2.5 (**guess**: a learner at θ = L is clean ≈ 78 % of the time at L's probe); near-clean and almost from the same latent margin; the search is the two-way bracket of §4 (the sketch behind §5 ran exactly these rules). Gates:
- **Placement:** within ± 1 level of the true level per sub-area for ≥ 90 % of units; 2+ levels above for ≤ 5 % (above is worse than below).
- **Takes per unit:** mean ≤ 3, max `UNIT_TAKES_MAX` + 1 confirmation; the confirmation fires on ≤ 30 % of units.
- **Two-way search:** the §4.3 worked examples are fixed cases (up, down, borderline up, borderline down, beginner, the owner's L4 → L6 → L5 case); every simulated path keeps `high − low` shrinking or the budget falling (no loop), and no probe lands on an empty level.
- **Total time:** per course and profile the distribution of minutes (by the §5.1 seconds), median and p90 printed; piano one track median ≤ 2 sittings of `TEST_SITTING_MIN`, two tracks ≤ 3; every other course median ≤ 1 sitting.
- **Returner** (true level dropped 1–2 below the known level): placed within ± 1 of the new true level for ≥ 90 %, through the downward steps.
- **Lucky-sloppy** (clean chance p = 0.3 / 0.5 / 0.7 at every level): p = 0.3 placed at ≥ L2 at most 0.4 of the time (sketch: 0.11); p = 0.5 placed at ≥ L1 at least 0.5 of the time (sketch: 0.54; the spec-check 0.75 gate is for pass rules, a placement errs low by design and practice corrects it in days); p = 0.7 placed no higher than a true-L4 learner on average (sketch: mean 3.1).
- **Memoriser:** n/a by construction (asserted: no probe repeats within a test).
- **Strong genuine learner** (true L7–8): reaches L7 within 4 probes from L1 in every unit with content (the 1, 2, 3 jump path exists).
- **Borderline** (true θ within 0.1 of a band edge): the confirmation fires ≥ 40 % of the time.
- **Calibrating the curve:** `A`, the 0.5 offset and `TEST_PROBE_SHARE` are checked before release on the two calibration accounts' practice takes (cold first takes of items at known sub-area levels, at 0.9 of their targets: the clean share at θ = L must be 0.7–0.85), and the owner takes each course's test once per account: `P_u` within ± 1 of the practice-derived sub-area level in ≥ 80 % of units.

## 9. Sweep tests (content-proof)

| # | Test | Asserts |
|---|---|---|
| 7a | `lt-fixture-move` | a step moved L3 → L5 in `fakeCatalogue` is probed in band 5, never 3, with no code change |
| 7b | `lt-new-step` | a new step at L4 in an existing sub-area is a band-4 candidate |
| 7c | `lt-fake-subarea` | a registered fake gating sub-area is tested, placed, and enters its area's median; a fake Ear skill likewise |
| 7d | `lt-reach` | every (unit × level with content) is reachable by some answer path within `UNIT_TAKES_MAX`; every old rung's step is a probe candidate at its tier |
| 7e | `lt-tracks` | a classical-only learner gets no O-jazz unit; a two-track learner's S units are probed once, V units per track, the second seeded by the first |
| 7f | `lt-v2-rules` | start one below known; no silent lowering; hollow Placed; test-only rows; 20 XP once per course test |
| 7g | `lt-per-course` | the piano test probes no voice and no Ear-course unit; the voice and Ear tests run on the same `levelTest/` engine; `voiceLevelTest.ts` and the §12 `placement.ts` search exports are gone (grep by name) |
| 7h | `lt-sitting` | a sitting ends after the area in progress once `TEST_SITTING_MIN` is used; a reload resumes at the same unit and probe with no repeat |
| 8 | `lt-generic` | static: no course id, level id, family name, key name or level number literal in `levelTest/*.ts` |
| 9 | `lt-engines` | spy: every probe tempo comes from `testProbeBpm`, every key and axis from `rankAxes`; no warm-up call |
| 10 | shared fixture | `fakeCatalogue()` shared with SPEC-WORKOUT-SUBAREA tests 1–6 |
| S | the §8 simulation | the §8 gates |

## 10. Spec-check (the checklist, answered)

1. Evidence unit and clean: §7.1 (the step's frozen thresholds per level; Ear 3 of 3).
2. Pass rule: none (places only); sittings and the warm mark by sessions (`COLD_GAP_H`), never days; the 30-day re-offer is the v2 rule (an offer, not a measurement).
3. Memory vs skill: §7.3.
4. One engine: §7.4; the three search engines of §1 become one.
5. Ready / round / level: §7.5; retry: §6.2 re-offer; one unit alone any time (§6.4).
6. Challenge rises: §4.2 jumps, §7.6.
7. Courses: piano (sub-areas, tracks), guitar, bass, drums (areas as units, one track), voice (areas as units, `probe: false` for range, vibrato, scat), Ear course (seven areas, skills as units). Every course, one engine.
8. Modules: the level test per course, its re-offer (Today, Progress), per-area and per-unit tests (By topic, skill map); it feeds the workout, key session, start engine, skill map, What's next, Ear ratings. Module × area: every gating non-Repertoire unit is probed by the test; Repertoire by none (decided).
9. Inputs: MIDI and mic both probe; `MIC_BLIND` units "not measured on this input"; voice and Ear by mic or taps as their exercises do.
10. Beginner day 1: start L1 (or one below the self-placement); 1–3 takes per unit; ≈ 4 piano units "not reached yet" (shown as such, no zeros); the first sitting ends at ≈ 20 min with Technique, Touch, Time and Harmony placed.
11. Returner after 2 weeks / 3 months: a re-test starts one below known; forgetting shows as a lower bracket; lowering only after confirmation.
12. Strong player: jumps 1, 2, 3 reach L7 in 4 takes; seeds make his other units 1 take each; units starting at L5+ join as soon as their area shows L4+.
13. Teacher view: sees the placed levels (hollow) and the probe list per unit (read from the stored probe outcomes, §5.4, written with the test-only rows); may suggest a re-test.
14. Offline / reload / device switch: the test state (per unit `lo`, `hi`, run, probes asked; sitting and area pointer) is saved after every take and resumes on any device (never-lose-progress); a reload repeats no probe.
15. Gaming: sandbagging only places lower (corrects in days); a lucky clean moves one bracket end and the next probes test above it (§8 lucky-sloppy gate); a seed lifts a unit only with a clean own probe at the seed.
16. Wrongly held back: empty levels are skipped (§3.2); mic learners get "not measured"; a sub-area stronger than its seed is the known low bias (§4.4) with its safety net; a learner who stops mid-test keeps his current starts.
17. Constants: `TEST_PROBE_SHARE` 0.9 (owner-approved); `NEAR_ACC`, `UNIT_TAKES_MAX`, `TEST_SITTING_MIN`, `EAR_PROBE_Q`, `A`, the curve offset and the §5.1 seconds are **guess**, calibrated by §8 (simulation, then the calibration accounts) and by the take log (seconds per probe recomputed from real test takes after release).
18–19a. Display: §6.3; mockup first (owner rule); then Hebrew and English screenshots at 390 px and 1280 px with the longest unit names ("Harmonize a melody", "Left-hand harmony") and the longest chip set ("D♭ major · ♩120 · hands together · 2 octaves · contrary"); chips wrap as whole chips, never mid-word; the result screen with Placed, "not reached yet", "measured in practice" and "test continues next time"; no zeros.
20. No two layers: §12.
21. Amendments: §13.
22. Owner principles: level-test-rules (on the instrument, changing keys, "Again" starts at once), level-test-decisions (all 6), level-test-v2-after-subareas (all 4), the 2026-12-18 answers (per course, Ear included, by ear inside, bisection over difficulty, growing jumps, no challenge take, Repertoire out, time estimate), tracks, sessions-not-days, unified-engines, content-registry, no-discouraging-zeros, symbol-legend, exercise-fits-one-screen, never-lose-progress, hands-free-practice, heart-of-the-app (jumps; a seeded sub-area has a one-tap test of its own), pass-rule-freeze (no pass rule touched), only-verified-theory (probes are catalogue steps).

Holes the checklist found, fixed in v0.2: (a) a unit could have been placed from a secondary credit alone → every placed unit needs ≥ 1 own probe (§3.4); (b) `lo` = −1 would have shown a zero → "just starting" at the unit's first level (§4.2 item 5); (c) a sitting cut mid-area would compute an area median from half its units → sittings end at area boundaries (§5.4); (d) the Ear ratings had no input from the new result → seeded through the anchor table (§6.1); (e) 20 XP per sitting would farm XP → once per course test (§6.2); (f) the chips line could overflow at 390 px → whole-chip wrap and a screenshot with the longest chip set (§10 item 18). Red team round 1 (2026-12-18, 3 blockers, all fixed): the stop rule could loop for units whose first level is above 0 or with empty levels → the search runs over the unit's list of non-empty levels (§4.1); a confirmation could overwrite the bracket → outcomes are stored per level and the bracket derived (§4.1); a no-tempo-penalty take was counted clean → it is "almost" (§4.1). Should-fix folded in: explicit seed stop rule (§4.4), "just starting" kept out of medians and seeds (§4.2, §6.1), Ear units over their area's tiers with per-choice probe sizes (§2.1, §5.1), the `placement.ts` export list (§12), resume with the pending probe and catalogue version (§5.4), one probe-tempo formula (§3.3), returner and p = 0.5 gates (§8), sittings end per unit (§5.4). Owner clarification 2026-12-18 folded in: the explicit two-way bracket with worked examples (§4.2, §4.3).

Step 0 (`churn.py 7`, 2026-12-18): no constant re-tuned twice. Learner-facing delta: every gating sub-area placed (today: none), for about twice today's minutes, split into sittings of today's length. Cost ≈ 4 builder days (one engine replaces three), ~12 test files (`levelTestPaths`, `levelTestByDifficulty`, `levelTestCoverage`, the voice and Ear placement-search tests replaced). Safety net: practice corrects a wrong placement (low bias). Structural, owner rule: build.

## 11. Open questions (recommended defaults)

1. **Test length.** A full piano test is ≈ 25–40 min for one track (§5.3). Default: sittings of ≤ 20 min, resumable by area (§5.4). Alternative: also infer the rest of an area once two units agree (the Ear test's rule today): ≈ 10–15 % fewer takes, slightly less precise.
2. **Sitting cap `TEST_SITTING_MIN` = 20 min?** Default: yes (≈ today's test length).

Decided 2026-12-18 (v0.1 questions): probe tempo 0.9 of the target (approved); Repertoire not tested (approved); no challenge take (removed: jumps grow instead); voice on this engine now (per course); the Ear course on this engine (not separate); old Q6 (35 takes per track) replaced by §5.4.

## 12. What is deleted (no two layers)

- `drills/levelTest.ts`: `StrandId`, `STRAND_TITLE`, every `r(…)` rung and `places` object (the 301 rungs), `pianoStrands`, `guitarStrands`, `bassStrands`, `drumStrands`, `mergeRungs`, the `ear` strand at the keys (by ear = the `byear` units), `STYLE_CHECK_RUNGS` / `styleStrand` (style is gone; SPEC-TRACKS), `TOUCH_FAMILIES` / `MIC_BLIND_FAMILIES` (registry flags), `recordTake` / `nextStep` / `strandTakes` / `STRAND_TAKES` / `startState` (the bracket search), `inSolo` filing.
- `voiceLevelTest.ts` (sections, `VOICE_TEST_FAMILIES`; `SKIP` → registry `probe: false`, per mode where needed: the scat call-and-response that one take does judge (`ONE_TAKE_SCAT`, `voiceLevelTest.ts:54`) stays probed) and its runner wiring.
- `placement.ts`'s Ear search → the one engine. Deleted exports: `searchSkill`, `searchRange`, `SearchState`, `planPlacement`, `PlacementPlan`, `SkillPlan`, `PLACEMENT_BUDGET`, `placementTestBudget`, `AGREE`, `DERIVE_DISCOUNT`, `DERIVE_HALF`, `CROSS_AREA_DISCOUNT`, `FIRST_PRIOR`, `PLACEMENT_EVIDENCE`, `PlacementRole`, `PlacementAnswer` (exact list confirmed by the build's grep; test 7g greps these names). Kept (used by practice, about 20 importers): `LADDERS`, `ladderOf`, `rungDifficulty`, `rungAt`, `SUNG_SKILLS`, `placementSkills` / `placementOfCourse` (re-pointed to the unit list), `SET_AT`, `EDGE`. `earPlacedTier.ts` keeps the anchor table.
- `testPlacement.ts` family-start mapping (`places` → family levels): results are sub-area levels.
- `levelTestWrite.ts` / `levelTestMigrate.ts` imports of `TRACK_IDS` / `tracksOf` from `styleFocus.ts` → the tracks module.
- The runner's `strandsFor` call → `levelTest/run.ts` (unit queue, sittings).
- Tests `levelTestPaths`, `levelTestByDifficulty`, `levelTestCoverage` and the voice and Ear placement-search tests → replaced by §8–§9.
- Kept: the runner UI shell, the v2 result rules, the Ear anchor table.

## 13. Migration and amendments

- **Code:** new folder `src/engine/levelTest/` (`scale.ts`: the difficulty scale per unit; `probe.ts`: the band-middle probe generator; `game.ts`: the guessing game of §4; `run.ts`: course → areas → units, seeds, sittings; `result.ts`); `tempo/start.ts` gains `testProbeBpm`; the registry gains the `probe` and `MIC_BLIND` flags and the Ear course's unit rows; then delete §12. Order: piano, Ear, then guitar, bass, voice, drums (course priority order).
- **The 301 rungs:** nothing to carry: every rung's step has a unit and a tier, so the generator reaches the same steps (test 7d lists any registry mismatch to fix). Hand-typed keys and `places` are dropped.
- **Stored results:** finished old tests stay as they are (area `placedTier`; family starts read as the start engine's prior; a family start converts to a sub-area level as the max over its start step's unit, run on read); Ear ratings already set stay. An unfinished old test restarts on the new engine (no users; memory no-active-users).
- **Amended specs:** SPEC-LEVEL-TEST v2.14 (search, strands, start point, result per family and the voice sections → this spec; the v2 rules and re-test rules stay canonical there); SPEC-PLACEMENT v3.13 (the Ear test's search → this spec; the anchor table and placedTier mapping stay there); SPEC-TRACKS §5 row "Level test"; SPEC-PROGRESS-MODEL (placement inputs are sub-area levels); SPEC-VOICE-2 (the voice test on this engine); SPEC-WARMUP §2.7 (no warm-up in a test); SPEC-WORKOUT-SUBAREA §2.1 (the same units); SPECS-INDEX "Level tests" line.
