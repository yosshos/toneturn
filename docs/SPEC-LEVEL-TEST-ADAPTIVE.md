# SPEC-LEVEL-TEST-ADAPTIVE v0.5 (2026-12-21): one level-test engine for every course, a guessing game over difficulty per sub-area

Doc status: canonical — approved: 2026-12-18 owner; v0.4 approved 2026-12-18 owner: anchor exercises (each sub-area declares a few anchor families in the registry that together cover what it teaches; the test probes the one the learner practised least, keeps it through the bracket and confirms a borderline result on a different anchor, §3.5); Time and Touch measured passively (every probe feeds them, Time only from note-clean takes; dedicated takes, at most 2 per sub-area, only for what other takes cannot show; generic `passiveFrom` registry field, §3.6); hierarchical order (units in topological order of the hard `PREREQ_EDGES`, a dependent unit capped by and seeded from its prerequisites, §2.2); the mockup `docs/mock-level-test.html` approved by the owner 2026-12-18 (§13); the time table recomputed with these rules, old vs new (§5.3). v0.3 approved 2026-12-18 owner: sittings of up to 20 minutes, resumable after any sub-area (§5.4); the rest of an area is skipped once two sub-areas agree (§4.6); a learner clean about half the time is placed one level lower, and that is correct (a level up needs well over half clean; §4.4, §6.1). v0.3 adds the scope (the same engine tests a whole course, one area or one sub-area, in every course, with today's entry points routed through it and partial results written per sub-area, §2.3) the orientation rules of the runner (area · sub-area · level on every probe, a one-line why for every move, a progress line, §6.3), and unconfirmed steps (the test proves only what it played; every unplayed step at or below the placed level is "Not yet checked" until one clean take, or a clean take of a step that uses its feature or builds on it, confirms it; the workout and key session offer them within a window, §6.6); the mockup is the first build step (§13). Core unchanged from v0.2: one engine per course over its sub-areas, a two-way bracket over one difficulty scale per sub-area (jumps grow with consecutive cleans, a miss bisects, stop inside one level, one confirmation when borderline), siblings seeded, no challenge take, Repertoire not tested, probe tempo 0.9 of the target; spec-check run on the changed parts (§10) (2026-12-18)

Docs only. This spec changes no app code.

Sources: owner approval 2026-12-18 (v0.4: anchor exercises picked least-practised, passive Time and Touch, hierarchical order, the mockup); owner approval 2026-12-18 (v0.3: sittings, area agreement, the half-clean reading, scope, orientation UI, unconfirmed steps confirmed by step, by feature and along prerequisites); owner answers 2026-12-18 (memory owner-answers-2026-12-16, last lines: Repertoire not tested; the probe tempo may stay but tempo must JUMP, the more clean takes the bigger the jump, no single challenge take per area; the test is per COURSE, no voice test in piano; the Ear course uses the same adaptive engine; playing by ear is a sub-area inside; the core is a guessing-game bisection over difficulty; the target is a general level per sub-area, not the position inside the level; the spec must estimate the total time); owner rule 2026-12-18 ("daily workout + level test must be content-proof … C 80 → F 100 → D♭ HT 120 → A♭ 2 oct contrary 120"); memory level-test-v2-after-subareas (few takes, several measures per take, extra take only when unsure, a sub-area starting at L appears only once L is in reach), level-test-rules (2026-11-13: sections, rising difficulty, changing keys, on the instrument, "Again" starts at once), level-test-decisions (2026-11-30, all 6); docs/research/WORKOUT-LEVELTEST-AUDIT.md §B, §C; SPEC-LEVEL-TEST v2.14; SPEC-PLACEMENT v3.13 (the Ear test's accelerating search, the pattern this engine generalises); SPEC-TRACKS v0.7 §5; SPEC-WORKOUT-SUBAREA v0.2 §2.1 (units, one engine for every course).

## 0. The rule in one paragraph

Each course has one level test, run by one engine over that course's **sub-areas** (its registry: piano's sub-area table, the Ear course's seven areas and their skills, other courses' areas until their tables land). For each sub-area the engine plays a **guessing game over difficulty**: every possible probe of the sub-area sits on one ordered scale (its content levels, and inside a level its tempo, key, hands, range, motion, voicing and variation), shown as one number 0–100. The first probe sits one level below what is known; each clean take jumps **up**, and the jump grows with every clean in a row (the owner's C major ♩80 → F ♩100 → D♭ hands together ♩120 → A♭ two octaves contrary ♩120); the first miss turns the climb into a **bisection** (0–100 → 50 clean → 50–100 → 72 miss → 61 …). The goal is the **level band**, not the position inside it: the sub-area stops as soon as the clean and the missed probe are one level apart, with one confirmation take when the deciding take was borderline. The next sub-area of the same area starts where the first one landed, so it usually needs one or two takes, and once two sub-areas of an area agree the rest of the area takes their level. Repertoire is not tested. The result is test-only sub-area evidence, placed on the safe side by design (a level needs a clean own probe at it) and hollow ("Placed"); area levels come from the existing rules. The same engine runs a test of a whole course, one area or one sub-area (§2.3), and every probe tells the learner where he is and why the test moved (§6.3). Each unit is probed on one **anchor** exercise for its whole bracket, the one the learner practised least, so a level is proven on material that was not drilled (§3.5); Time and Touch are read from every other take and asked directly only where other takes cannot show them (§3.6); units are tested in prerequisite order, and a unit never probes material its prerequisites have not proven (§2.2). Nothing in the engine names a course, level id, family or key.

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

### 2.2 Order: hierarchical (owner-approved 2026-12-18, v0.4)

Units are tested in **topological order of the hard prerequisite edges** of the one graph (`PREREQ_EDGES`, `offer/graph.ts`: the `teaches` / `needs` edges and the rest). Generic: no area or course is special-cased.

- **Unit graph** (`unitEdges(course)`, derived on read, never typed): unit A → unit B when some edge with `strength` absent or `'hard'` has its target step in B and **every** `from` alternative in A (an OR edge whose alternatives span several units orders nothing; any one of them meets it). Ignored: soft edges, conditional edges (`when`), edges inside one unit, nodes with no unit (`subOf` undefined).
- **Cycles:** strongly connected units are one block, ordered inside by the registry order.
- **Ties** (units with no path between them): the existing order breaks them: areas in the course registry's order (piano: Technique first, so the first probes double as the warm-in), units inside an area in registry order. For piano today this keeps the area order (Harmony precedes Comping and Solo already); the order changes by itself when an edge changes.
- **Cap:** a step of a dependent unit B is a probe candidate only when each of its hard prerequisite steps is **proven**: the prerequisite's unit has a level at or above that step's level (placed in this test, or known: an earlier placement or a practice-derived level), or the step itself has a clean take. `cap(B)` = the highest level of B's `V` with a candidate in its anchor (§3.5). The bracket starts with `high` just above `cap(B)` (bounded by the cap, not by a miss). A unit with no candidate at all is "not reached yet: comes after <prerequisite unit>" (no level, no zero).
- **Seed:** a dependent unit starts at `min(its start or seed (§4.2 item 1, §4.4), cap(B))`, i.e. never above what its prerequisites proved. A unit placed at its cap shows "Placed at the top Harmony opens now" (legend) and is offered for its own test once the prerequisite's level rises (§6.2 re-offer).
- **Partial scopes** (§2.3), chosen: **the learner's known evidence first, a short prerequisite pass only when none exists.** Testing Comping alone uses Harmony's known level (placement or practice); only a prerequisite unit with no level at all is tested first, inside the same scope, with its bracket's top bounded at the dependent's start level + 1 (it only needs to show what Comping will probe), and its result is written as an ordinary placement. Why: a one-tap sub-area test must stay short (§2.3), known evidence is already the gate the practice engine trusts (an edge is met by a clean take or a closed level), and when nothing is known, probing Comping blind would break "never probe material the learner has not proven".
- **Two tracks:** the S units once, then the first track's V/O units, then the second track's V units (each seeded by the first track's result for the same sub-area, §4.4), each part in the order above.
- **Passive units** (§3.6) are not ordered by these edges: they are evaluated at each unit boundary and placed as soon as their evidence is ready.

### 2.3 Scope: a whole course, one area, or one sub-area (owner 2026-12-18)

The same engine runs three scopes, in every course: `scope` = `{ course }` | `{ course, area }` | `{ course, units }` (one sub-area, or a short list such as the Ear catch-up's unmeasured skills). The scope only filters the unit queue of §2.2; the game (§4), the probe generator, the tempo (§3.3), the sitting cap and resume (§5.4) and the result rules (§6) are the same code.

**Today (grep 2026-12-18):**
- Instruments (piano, guitar, bass, drums): only a whole-course test (`openTechTest`, `Drills.tsx` `strandsFor` → every strand). Entry points: Drills hub row "Level test" (`Drills.tsx:1854`), Me "Find my level" (`MeScreen.tsx:154`), skill map "Find my level" (`SkillMap.tsx:292`), Home first run (`Home.tsx:153-161`), the catch-up card (`App.tsx:5960-5961`), the course-start offer. The re-test card names the flagged areas but runs the whole test (`App.tsx:5504` → `findLevel`).
- Voice: only a whole-course test (`openVoiceTest`).
- Ear course: whole course (`openPlacement`), one area or several (`openEarAreaRetest`, from the re-test card), a list of skills (`openCatchUpPlacement`, the catch-up card's unmeasured skills).
- No sub-area test anywhere. The level card's "Level check" segment (`practice/levelBar.ts:117`, `LevelBar.tsx:66`) is a label with no tap action.

**After (all through `levelTest/run.ts`, one `openLevelTest(scope)`):**

| Entry point | Scope |
|---|---|
| Me, skill map and Drills hub "Find my level", Home first run, the catch-up card's "Find my level", the course-start offer | whole course |
| Progress / skill map **area row**: "Test this area" | that area (its in-reach units, every track the learner has) |
| The re-test card (every course, instruments included) | the flagged areas, in course order |
| The level card's **"Level check"** segment (now tappable) | that area |
| Progress / skill map **sub-area row**: "Test this sub-area" | that unit |
| The Ear catch-up card's "Measure" | the unmeasured units |

Rules per scope:
- **Start:** each unit starts one level below its own known level (v2 rule 1); with no known level, one below its area level, else the course estimate; never above its prerequisite cap (§2.2), and a prerequisite with no known level is tested briefly first (§2.2 partial scopes). A whole-course or area scope seeds sibling units (§4.4) and applies area agreement (§4.6); a sub-area scope does neither (one unit, its own bracket).
- **In reach** (§2.1) holds in every scope: a unit not in reach shows "not reached yet" and is not probed; a "Test this sub-area" row is shown only on units in reach.
- **The level card's "Level check"** opens the area scope with one line first: "A test of <area> places its sub-areas; Level <n> itself opens by practice" (פתיחת רמה <n> עצמה היא בתרגול). A test places (hollow) and never promotes: the frozen pass rules and the round stay the only way up (pass-rule-freeze).
- **Sittings:** the 20-minute cap and resume (§5.4) hold in every scope; an area or sub-area test almost always fits one sitting.

**How a partial test writes results:**
- Only the units **probed** in this test (and, in an area scope, the units placed by agreement, §4.6) get new test-only rows (v2 rule 6). Every other unit keeps its rows and levels untouched; an untested area is not recomputed.
- **Area level** of each touched area by the existing rules (§6.1, SPEC-LEVEL-TEST §4.3): the lowest level (owner 2026-12-20; was the median) over the area's units of each unit's newest placed level (this test's for the tested units, the earlier test's or practice-derived level for the rest; units never placed do not enter), rounded down, snapped, the S level capping both tracks. A lower result lowers a start only after the learner confirms (v2 rule 5); rank and ✓ never drop.
- **Course level** by SPEC-PROGRESS-MODEL from the area levels, unchanged.
- **XP and streak:** a partial test keeps the streak (streak-rule 2026-12-01) and gives no XP; the 20 XP stay once per whole-course test (§6.2), so repeated area tests cannot farm XP (**guess**, open Q2).
- **Re-offer clock:** a tested area's 30-day re-offer clock (v2 rule 4) restarts; other areas' clocks do not.
- **Resume:** the saved state carries the scope; a reload resumes the same scope at the same pending probe.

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

**The probe for level L** is the band's **middle** (D ≈ 100·(L + 0.5)/9: L4 = 50, L5 = 61, L6 = 72, L7 = 83, L8 = 94): a typical level-L realisation, not its easiest (low bias: a clean must show L). The generator picks it among the band-middle steps **of the unit's anchor** (§3.5), and by `rankAxes` the key and variation the learner practised least (a new key each take inside the test).

**Why the test only needs band middles:** the goal is the level band, not the position inside it (owner). A clean at L's middle and a miss at (L+1)'s middle decide the band; a probe between them could only tell where inside band L the learner sits, which the test does not need. So the bisection's midpoints are always whole levels, and the owner's example reads as levels: 0–100 → probe 50 (L4) clean → bracket 50–100 → probe 72 (L6) miss → probe 61 (L5) … The in-band order still decides **which** realisation each level's probe uses (its middle), the confirmation take (§4.2 item 6: another realisation at the same level) and what a jump changes (several dimensions at once: key and tempo, then hands, then range and motion, as in the owner's example).

**Snap:** a level with no content in the unit (`KNOWN_EMPTY`) is skipped by the scale (the next level's band follows directly); a probe never lands on an empty level. A level whose exercises this player cannot be given (his setup, what they build on, their size) is out of the search in the same way: it is never a miss (owner 2026-12-25). When nothing is placed and the unit's first level itself was not asked, the unit is "not checked", never "just starting".

### 3.3 The probe tempo (approved 2026-12-18)

`testProbeBpm(step)` (new, `tempo/start.ts`, the one tempo engine) = the step's catalogue target tempo × `TEST_PROBE_SHARE` = **0.9** (owner-approved), rounded to the metronome grid; nothing else sets it. (Named apart from the key session's existing `PROBE_SHARE` 0.6 / `levelProbeNps`, which stay as they are.) Why 0.9: a probe is one cold take with no warm-up; the full pass tempo (0.95, `PASS_SHARE`) asked cold would place returners and mic learners low; the start share (0.8) is where practice of L begins, so a clean there does not show L. Untimed units (sing-back by ear, free-time harmonize) probe untimed. **By-ear echo probes (A-LTA-5, owner 2026-12-21) are not probed at once at that tempo:** the first echo probe of a by-ear unit is free (no click, no count-in: the call, then the answer in the learner's own time, graded by the one free grader, rubato.ts `analyzeFree`); the unit's next echo probes start at the engine's slow start (`SLOW_START_BPM`, ♩60) and rise by the one step rule (`stretchTryBpm`, on the metronome marks), never past `testProbeBpm` of the step's target: `echoProbeBpm(n, target)` in `tempo/start.ts`, n = the unit's earlier echo probes. Timed echo probes keep the count-in and the timing cue. No warm-up (SPEC-WARMUP §2.7): the first probe, one level below the known level, is the warm-in.

### 3.4 One take, several units

A probe's take is graded once and credited by component through the one credit path (`alsoRecordsOf` / the axis's home sub-area, owner 12-18): hands together → Hands, a dynamics shape → Dynamics, a comp rhythm → Comping, an LH pattern → its Solo sub-area. A **secondary** credit can raise the **seed** of that unit (§4.4) but is never its own probe: every placed unit has ≥ 1 own probe, except a unit placed by its own declared passive measure (§3.6), which is its own evidence read inside other takes, not a credit.

### 3.5 Anchor exercises (owner-approved 2026-12-18, v0.4)

**Amended 2026-12-24 (owner): which exercises may set a level.** The test measures by the track the learner chose, and one hand alone never sets the level of a two-hand skill. A step may set a level (`UnitStep.sets`, `testUnits.ts setsLevel`) only when it is the core of its track (`tracks.ts trackCore`: no sub-tag such as `jazz:latin`, no style that is no track's own, such as pop) and asks for what the skill needs (`SubAreaDef.testNeeds`: both hands for Hands apart, Comping, Harmonize a melody and Chord melody; at least two notes at once for Building and Connecting chords and Left-hand harmony, three for Comping and Chord melody). A step that may not is never chosen as a probe; the anchors and the levels of a unit are those of the steps that may. **A side style never sets a level alone (owner 2026-12-25):** at a level where the core has no step, a side style that asks for the same skill serves (`sets: 'side'`; pop before Latin, `tracks.ts sideRank`; never one hand or a melody alone). Its clean counts only over a clean of the nearest core level below, which the test asks if it was not asked, and is void when that is missed; after a miss on it the nearest core level above is still asked (`game.ts` `side`). Such levels stay on the list of content gaps: jazz Comping 3 and 4 (pop serves), jazz Bass 3 (boogie serves), classical Building chords 5 (nothing serves: not probed) (`tests/levelTest/levelTestSetsLevel.test.ts`).

A sub-area teaches several families; probing a new family on every take would measure unfamiliarity with the format, and probing the family the learner drilled most would measure the drilling. So:

- **Registry field** `anchors: AnchorDef[]` on every unit with probes (`SubAreaDef`, and the Ear and other courses' unit rows): `AnchorDef = { id, families: string[] }`, an ordered chain of families (the next continues where the previous one ends: e.g. a triad family to L2, then a seventh-chord family), or for generator units (Ear skills, Sight-reading, Melody by ear) the generator's modes. Data only; the engine never names a family.
- **Valid anchors** (`anchorsOf(course, unit, track, input)`): the declared anchors with steps in the learner's track, minus `MIC_BLIND` families on a mic.
- **Pick: the least practised** (owner 2026-12-18, not random): at the unit's first probe, among the valid anchors with a step at the probed level, the one with the fewest takes in the learner's practice (then the oldest last take), from the same use data `rankAxes` reads; ties random. Inside it, each probe takes the least practised key and variation. Reason (owner): a level is proven on material that was not drilled. The pick is stored in the test state (resume).
- **Kept through the bracket:** every probe of the unit, the seed-rule take included, uses the same anchor; between probes only difficulty dimensions change (the anchor's step at the probed level, key, tempo, hands, range, motion, the feature inside the family, variation).
- **Confirmation on a different anchor** (§4.2 item 6): the least practised **other** valid anchor with a step at that level. With none at that level (a registry `anchorGap` level, §9 7m) the same anchor in a new key, logged.
- **Cover:** the anchors together cover what the unit teaches: every `teaches` feature of the unit's steps (for units without tags, every family with steps) lies in some anchor, or is named in `anchorExempt` with a reason. Steps outside the probed anchor stay unconfirmed until confirmed (§6.6); the least-practised pick spreads the probes over the anchors across tests.
- **Validation (sweep 7m):** every unit with steps has **≥ 2 valid anchors spanning its level range**: each has a step at every level of the unit's `V` (per track); a level where only one anchor has content must be listed in `anchorGap` (reported in the sweep output, fixed by data). Passive-only units (§3.6) need no anchors.

### 3.6 Passive measures: Time and Touch from every take (owner-approved 2026-12-18, v0.4)

A measure that is observable inside other takes is read there instead of asked again. Generic: any unit may declare it.

- **Registry field** `passiveFrom: { measure, gate, dedicated }` on a unit:
  - `measure`: the grader axis that is the unit's own measure (timing accuracy, velocity evenness, note-length evenness …);
  - `gate`: which takes count: `'note-clean'` (the take's notes axis within its clean threshold, whatever its timing) or `'notes-min'` (≥ `PASSIVE_NOTES_MIN` = 8 played notes, **guess**);
  - `dedicated`: the dimensions other takes cannot show (may be empty).
- **Evidence:** every probe take of every other unit in the test that passes the gate gives the passive unit one outcome **at the probe's level L**: clean when the measure meets the unit's own frozen threshold at L (the one grader; the tempo rises with L, so the demand does), else almost or miss by the same bands. The passive unit's bracket is derived from these outcomes exactly as in §4.1.
- **Isolation:** Time only from note-clean takes (a note slip never reads as a timing fault); Touch from every take with enough notes.
- **Placement (baseline):** placed when it has ≥ `PASSIVE_MIN` = 3 outcomes (**guess**) and its bracket is closed, or when every other unit of the scope is done: `P_u = V[low]`, hollow with its own mark "placed from your other takes" (legend). It enters the area median (it is the unit's own measure). With too few outcomes (a partial scope, a learner with few note-clean takes) the unit is probed as an ordinary unit on its anchors.
- **Dedicated takes** for the `dedicated` dimensions, **at most `PASSIVE_CONFIRM_MAX` = 2 per unit** (owner): the baseline is the area's passive level (or the unit's own), snapped into the unit's `V`; one take at the baseline: clean → placed there; almost or miss → one take one level lower: clean → placed there; miss → placed one level below that, flagged `passive-low` (hollow, never a seed; in the area's level like any other, owner 2026-12-25: asked and missed holds the area), or "just starting" at the first level. No upward climb (the baseline already comes from the whole test); a unit stronger than its baseline has its one-tap test. A dedicated dimension already met in ≥ `PASSIVE_MIN` gated takes of other units (e.g. syncopation inside Comping probes, balance inside Solo probes with a right-hand melody) needs no dedicated take.
- **Piano data at build** (registry values, not engine code):

| Unit | measure · gate | dedicated (other takes cannot show it) |
|---|---|---|
| Pulse | timing · note-clean | none |
| Subdivision | timing · note-clean | swing feel, syncopation |
| Odd meters | (baseline = Time's passive level) | odd meters |
| Dynamics | velocity evenness · notes-min | dynamic contrast |
| Balance | (baseline = Touch's passive level) | melody/accompaniment balance |
| Articulation | note-length evenness · notes-min | legato/staccato contrast (added by the rule itself: no other take asks a contrast) |
| Pedal | (baseline = Touch's passive level) | pedal |

- **Agreement** (§4.6): a passive-only placement never counts toward area agreement (it reads the same takes as its sources); a dedicated clean take does.
- Other courses declare `passiveFrom` when their tables land (e.g. a voice pitch-stability unit); nothing in the engine names Time or Touch.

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

1. **Start** (v2 rule 1, amended 2026-12-20, owner): the test starts at the unit's **known level** (placed or earned: its sub-area level, else its area level) **when that level is fresh** — the sub-area was practised within `KNOWN_FRESH_DAYS` = 28 days (**guess**, run.ts) — and **one level below** it when stale (the old rule). Stale or unknown freshness reads as stale. A first test starts one level below the course's self-placement answer (course start), else at L1, for the first unit; later units start from the course estimate or the seed (§4.4).
2. **Clean → step up. Top not bounded yet** (`high` = `len(V)`): the next probe is `low + J` levels, where **J grows with the run of cleans: 1, 2, 3 …** (owner: the more clean takes, the bigger the jump), capped at the last level. This is the only place jumps grow.
3. **Miss → step down into the bracket. Bottom not bounded yet** (`low` = −1): the next probe is `high − J`, J = 1, 2, 3 … by the run of misses, floored at index 0.
4. **Both ends bounded:** the next probe is the **midpoint** `⌊(low + high) / 2⌋`: it moves up after a clean and down after a miss, by halving the bracket. Jumps no longer grow.
5. **Stop** when `high − low = 1` (the bracket is inside one level): **placed = `V[low]`**. When `low` = −1 (the first level missed), the unit is **"just starting"**: a flag, not a level; it shows "just starting", enters no median and no seed (§6.1).
6. **Confirmation, once per unit, both ways** (owner: borderline or very clean → re-probe once): at the stop, if the take that set `high` was an **almost**, re-probe `V[high]` once (up); if the take that set `low` was a **near-clean**, re-probe `V[low]` once (down-check). Another realisation of the same level **on a different anchor**, the least practised one (§3.5); with no other anchor at that level, the same anchor in a new key (logged); if neither exists the confirmation is skipped and the unit is marked borderline in the log. A clean at `high` moves `low` up and the search continues (now bisecting above); a miss at `low` retracts that clean and the search continues below. A take that is clean **with margin** while the bracket is still open needs no extra take: the next step up already tests it.
7. **Budget per unit:** `UNIT_TAKES_MAX` = 5 own probes, the confirmation counted on top (6 at most; **guess**). At the budget the unit is placed at `V[low]` (low bias), or "just starting".
8. **The three-take rule (owner 2026-12-25).** A failure that would lower its area ("just starting", or placed under a level after the unit's own takes missed) is written only after `DENY_TAKES` = 3 failed takes of the unit, `DENY_AT` = 2 of them at the level it denies, each on another exercise or key where the level has one (else the same one again). "Too hard" counts among the three, never among the two. These extra takes are outside the budget (item 7); at most `DENY_MAX` = 4 of them a unit, then the unit is "not yet checked". A player who stops first is "not yet checked" too (no result). "Would lower" reads the area's other units heard so far, else the course estimate, else the known area level, else one under the self-report; with none, the area is just starting anyway and nothing extra is asked. A passive unit read as just starting from the others' takes needs two of them missed at its first level and no more clean than missed there, else it is probed on its own. Simulation on the real piano test (tests/levelTest/threeTakeSim.test.ts, 100 tests a profile): wrong failures that lowered an area fell from 5–23 in 100 to 0–2 at 90 % clean, for 0.1–0.4 extra takes a test; a beginner asks none.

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
- A **dependent unit** (§2.2) starts at most at its prerequisite cap; the seed is `min(seed, cap)`.
- The **first unit of an area** starts from the course estimate so far (the median placed level of the units already done; one below the self-placement for the very first unit, rule 1).
- **Every next unit of the same area** starts **at the seed** = the first unit's placed level (snapped into the unit's `V`). **Seed rule:** a clean at the seed (near-clean included) **stops the unit there in one take** (ceiling not searched, low bias by design); an almost or miss at the seed starts the downward search (§4.2 item 3). A secondary credit from an earlier take (§3.4) raises the seed when it is higher. A "just starting" unit is never a seed.
- **The second track's V unit** seeds from the first track's result for the same sub-area.
- Rule 1 (start one below known) is about a unit's **own** known level; a seed is an estimate and the test is warm by then, so a seeded start sits at the seed.
- **The seed rule is intended** (owner 2026-12-18): a unit stronger than its area's first unit is placed at the seed until it shows more; to be placed a level up, a learner shows it with a clean own probe there. This is the reading of the test, not an error to correct. Beyond it: the placement is hollow, the workout's window reaches gate + 1 (SPEC-WORKOUT-SUBAREA §4.6), the challenge keeps rising, and one tap tests that unit alone (§2.3). The §8 gate (± 1 for ≥ 90 %) includes this case.

### 4.5 No separate challenge take

The v0.1 challenge take per area is removed (owner 2026-12-18): growing jumps already push to the ceiling, and the confirmation (§4.2 item 6) is the only extra take. A learner clean at L8 is placed L8 (the top band).

### 4.6 Area agreement (approved 2026-12-18; amended 2026-12-20, owner)

**Amendment 2026-12-20 (area-level-min-rule):** a sub-area is never inferred from its siblings alone. A unit is placed by agreement **only if it has its own practice evidence at the agreed level or above** (`TestCtx.practice`: the unit's practice level, never a placement; the Ear course's accumulated rating is its evidence). Every other unit of the area is **probed**, starting at the siblings' level (the seed, §4.4: one or two takes). A unit not probed at the end shows "Not yet checked" and is outside the area level. The area level itself is the **lowest** level over the units placed by their own probes (§6.1; was the lower median): a neglected sub-area must not let the area rise. Earned ranks and badges never drop.

Once **two probed units of one area** (same track) are placed at the **same level**, the area's remaining in-reach units are not probed (`AREA_AGREE` = 2, the Ear test's rule today, owner-approved for every course):
- "Probed" = placed by its own probes; a seed-rule stop (one clean at the seed, §4.4) counts, being an own clean. A "just starting" unit never agrees. With three probed units at three different levels the search goes on until any two agree.
- Each skipped unit is **placed by agreement** at the agreed level, snapped down into its own `V` (the highest level of `V` at or below it). A unit with no level of `V` at or below it is probed as usual.
- A unit placed by agreement is written as a test-only row flagged `agreed` (the log names the two units), shows hollow Placed with its own mark ("placed with Scales and Arpeggios", legend), does not enter the area median (§6.1), is never a seed, and keeps its one-tap test (§2.3).
- Applies in the whole-course and area scopes, never in a sub-area scope; per track for V units.
- Cost: ≈ 10–15 % fewer takes (§5.3); ± 1 accuracy 92–96 % in the sketch, inside the §8 gate.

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

The table is the v0.2 sketch without area agreement (§4.6); with it the means drop ≈ 10–15 % (piano one track median ≈ 25–33 min, two tracks ≈ 34–42 min), to be re-run by the §8 simulation. **v0.4 recomputed below.** Beginners probe fewer units (≈ 4 piano units not yet in reach) but need more takes per unit (misses at the low end); advanced players climb fast and their seeds hold. Guitar, bass, voice and drums grow when their sub-area tables land (then about the piano numbers).

Accuracy in the same sketch: placed within ± 1 of the true level for 95–97 % of units; 2+ levels above for 2–4 %.

**v0.4 recomputed (2026-12-18, same method: the §8 learner model and curve, 300 learners per profile, the §5.1 seconds; rough).** Old = v0.3 rules (published table above, then re-run with area agreement); new = v0.4 (anchors, passive Time and Touch, hierarchical caps). Mean takes · median minutes (p90):

| Course | Profile | v0.3 table (no agreement) | v0.3 re-run (with agreement) | **v0.4** |
|---|---|---|---|---|
| Piano, one track, jazz | Beginner | 50 · 32 (39) | 43 · 28 (34) | **35 · 23 (27)** |
| | Mid | 60 · 38 (45) | 47 · 30 (36) | **38 · 25 (30)** |
| | Advanced | 45 · 29 (38) | 33 · 22 (29) | **28 · 19 (25)** |
| Piano, one track, classical | Beginner | 43 · 26 (33) | 39 · 25 (30) | **34 · 22 (26)** |
| | Mid | 51 · 32 (38) | 42 · 26 (31) | **35 · 23 (28)** |
| | Advanced | 40 · 25 (32) | 29 · 19 (26) | **27 · 18 (23)** |
| Piano, two tracks (scaled, not simulated) | B / M / A | 62 · 40 / 73 · 48 / 59 · 39 | ≈ 53 · 34 / 62 · 41 / 50 · 33 | **≈ 45 · 29 / 53 · 36 / 45 · 30** |
| Ear course, guitar, voice | all | as above | ≈ −10 % | **≈ as v0.3 re-run**: no `passiveFrom` declared yet; hierarchical caps only where hard edges cross units |

Where the saving comes from: the seven Touch and Time units fall from ≈ 11–13 takes at 32 s to ≈ 5–7 (Pulse none, the others 1–2 dedicated takes, some skipped by evidence); dependent units (Comping, Left-hand harmony, Harmonize a melody, Chord melody) bisect inside a capped bracket (≈ 0.5–1 take fewer each). Anchors add no takes. Accuracy (v0.4 sketch): ± 1 for 94–96 % of units, 2+ above for 2–3 %. Piano one track stays 2 sittings (median just over 20 min), two tracks 2 sittings at the median (p90: 3). The sketch's passive model is crude (outcomes at the probed level ± 1, notes-alone curve +0.5 level easier); the §8 simulation re-runs it on the real generator.

### 5.4 Cap and resumability (approved 2026-12-18)

A full piano test (25–40 min for one track) is too long for one sitting, and cutting takes to today's 25–35 would leave most sub-areas unplaced. Approved (owner 2026-12-18):
- **Sitting cap `TEST_SITTING_MIN` = 20 minutes** (owner-approved, ≈ today's test length): the sitting ends after the **unit** in progress (never mid-unit); an area's level is computed only when all its in-reach units are done, so a half-done area keeps its current start until the next sitting finishes it. A unit's placement is written as a test-only row when the unit stops (so a reload or device switch never loses it). Piano one track = 2 sittings, two tracks = 2–3 (v0.4, §5.3; the S part once); Ear, guitar, bass, voice, drums = 1.
- **Order inside the cap:** areas with no placed level first (a first test: registry order); a re-test: the areas flagged for re-test first.
- **Between sittings:** placed areas take effect at once (hollow Placed; the workout uses them); unplaced areas show "test continues next time" and keep their current start (never a zero, nothing locked). The Today test card offers "Continue the level test (about 15 min)".
- **Resume:** the state (per unit the probe outcomes, the pending probe's full descriptor: step, key, tempo, realisation; the sitting and unit pointer; the catalogue version) is saved before each probe is shown. A reload shows the same pending probe; a catalogue version change restarts only the unfinished units.
- **Resumable after any sub-area:** the line between units (§6.3) carries a small "Stop here"; stopping keeps every unit placed so far, and the next sitting starts at the next unit. Leaving mid-probe resumes at the same pending probe.
- **No total take cap:** `UNIT_TAKES_MAX` bounds each unit; the sitting cap bounds the session.
- **Area agreement** (§4.6, approved): the rest of an area is placed once two of its sub-areas agree.

## 6. Result

### 6.1 Levels

- **Unit placed level** `P_u` = `lo` at the stop (never above the highest clean own probe; almost counts one lower). Placed on the safe side on purpose (level-test-decisions: too high costs weeks, too low corrects in days). A learner clean about half the time at a level is placed one level below it, and that is correct (owner 2026-12-18: to be a level up needs well over half clean).
- **Area level per track** by the existing rule (level-test-decisions 2, SPEC-LEVEL-TEST §4.3): the median over the area's tested gating units (S + that track's V/O) of `P_u`, rounded down; snapped to a level with content; units placed by agreement (§4.6) and units not reached or not measured do not enter it; a unit with no measure of its own that was never asked (Balance, Pedal, Odd meters: estimated from their area only) has no level, "not yet checked", and holds nothing; where the result is lower than Progress goes on showing, the card says that what was reached stays; a "just starting" unit caps the area one level below the level the area first asks for it (owner 2026-12-25; never under Level 0; result.ts `justCap`); an area with only "just starting" units shows "just starting" (no zero); the S level caps both tracks (SPEC-TRACKS §3). Units not reached or not measured do not enter the median.
- **Ear course:** the same: a placed tier per skill, area levels by the median rule. Each skill's rating is set from its own placed tier through the one anchor table (`earTierAnchor`, inverse direction; SPEC-PLACEMENT §9.1), at the tier's lower-middle like today's `SET_AT`, so practice starts at the right difficulty; skills of one area differ when their placed tiers differ.
  - **Waiting list (owner 2026-12-25, not designed):** a results block at the end of the Ear test, with each area's level. Today the test ends on the general lesson recap, which names no level. With it comes the line "What you reached before stays", as in the instrument and voice results.

### 6.2 v2 rules (kept)

- Written as **test-only rows** (v2 rule 6): test-flagged sub-area evidence, no ladder fields, no per-take XP, 20 XP once per whole-course test (at its last sitting; area and sub-area tests: §2.3); the probes' takes are stored for the take log.
- **"Placed"** (v2 rule 3): units and their steps up to `P_u` show hollow "Placed" (the log records whether `P_u` came from the unit's own bracket or from the seed rule); they close only once practice confirms (the frozen pass rules).
- **No silent lowering** (v2 rule 5): a lower re-test lowers the start only after the learner confirms; rank and ✓ never drop.
- **Offered again** (v2 rule 4): when practice in an area runs ≥ 2 levels away from its placed level, at most once per 30 days; the learner may test one area or one unit alone (§2.3).

### 6.3 Screens: orientation rules (owner 2026-12-18; mockup first, §13 step 1)

The learner always knows where he is in the test and why it moved. Runner layout: today's one-exercise screen (exercise-fits-one-screen), with these rows added.

**1. Probe header, on every probe:** area · sub-area · level, e.g. "Harmony · Building chords · Level 5" / "<bdi>Harmony</bdi> · <bdi>Building chords</bdi> · רמה 5". Each Latin name sits in its own `<bdi>`; the separators stay outside; no isolate ever holds the whole line or any list (CLAUDE.md Hebrew rule). Under it the probe's parameters as whole chips (key, tempo, hands, range, motion) with a legend.

**2. Tempo by level:** the tempo chip reads "♩108 · Level 6 tempo" / "♩108 · קצב של רמה 6", so a faster or slower probe is explained by the level, never shown bare.

**3. Take line, then move line (one line each):** after a take, the shared feedback line names what happened, measured against the target (SPEC-DIAGNOSTIC-FEEDBACK, never a bare "not yet", never a count of zero), and under it one line says why the test moves where it moves:

| Move (§4.2) | English | Hebrew |
|---|---|---|
| clean, top open (growing jump) | Clean with room — up to Level 6 | נקי עם מרווח — עולים לרמה 6 |
| clean, bracket closed (bisect) | Clean — up to Level 6 | נקי — עולים לרמה 6 |
| miss | Level 5 missed — down to Level 4 | רמה 5 לא יצאה — יורדים לרמה 4 |
| almost | Almost at Level 5 — down to Level 4 | כמעט ברמה 5 — יורדים לרמה 4 |
| confirmation (§4.2 item 6) | Borderline — one more check at Level 5 | על הגבול — עוד בדיקה אחת ברמה 5 |
| unit placed | Building chords: Level 5 | <bdi>Building chords</bdi>: רמה 5 |
| unit just starting | Building chords: just starting | <bdi>Building chords</bdi>: בהתחלה |
| area agreement (§4.6) | Technique agrees at Level 5 — the rest placed with it | <bdi>Technique</bdi> מסכים על רמה 5 — השאר ממוקם איתו |
| next unit | Next: Harmony › Building chords | הבא: <bdi>Harmony</bdi> › <bdi>Building chords</bdi> |
| passive placement (§3.6) | Pulse: Level 5, from your other takes | <bdi>Pulse</bdi>: רמה 5, מהנגינה שלך עד עכשיו |
| dedicated take (§3.6) | One check for what other takes cannot show: swing | בדיקה אחת למה שלא נשמע בשאר: סווינג |
| capped (§2.2) | Comping up to Level 4 — Harmony is at Level 4 | <bdi>Comping</bdi> עד רמה 4 — <bdi>Harmony</bdi> ברמה 4 |

The level in every line is the real next probe's level (after a jump of two levels the line says that level). No difficulty numbers, no miss count.

**4. Header change:** when the sub-area changes, the header row updates with a short highlight; when the area changes, a one-line card ("Harmony · 4 sub-areas" / "<bdi>Harmony</bdi> · 4 תת-תחומים") shows for ≈ 1.5 s before the count-in. Hands-free (hands-free-practice): the count-in follows by itself; the between-units line has a small "Stop here" (§5.4).

**5. Progress line, always visible:** sub-areas done / to go and the time left in the sitting: "3 sub-areas done · 9 to go · about 12 min left" / "3 תת-תחומים נעשו · עוד 9 · עוד כ-12 דק׳". The first probe shows only "12 sub-areas · about 20 min" (no "0 done", no-discouraging-zeros); under a minute it reads "last sub-area of this sitting". In an area or sub-area scope the line counts that scope only.

**6. Result:** per area the placed level and its units with hollow Placed marks, units placed by agreement with their own mark, and the lines "not reached yet", "measured in practice", "test continues next time", "Repertoire: measured by your pieces"; no zeros; a legend for every mark. A partial test's result shows only the tested area(s) and names what changed ("Harmony: Level 4 → Level 5"; an unchanged area: "Harmony stays Level 5").

**7. Text:** the word for level is רמה (never דרגה); every line fits its row at 390 px; chips wrap as whole chips.

### 6.5 What the test feeds

The start engine (`subW`, SPEC-WARMUP's "no evidence" path), the sub-area gates (`subGatesFrom`), the workout's `L_u` (SPEC-WORKOUT-SUBAREA §4.1), the skill map (hollow), What's next per track; for the Ear course the Ear ratings (§6.1).

### 6.6 Unconfirmed steps (owner 2026-12-18)

The test proves only the steps it played. Every other step at or below a unit's placed level (a voicing, an LH pattern, a technique, a theory topic) is **unconfirmed**, not known. This extends the v2 hollow rule (a Placed step closes only once practice confirms it) from the probed steps to every step of the unit up to `P_u`.

**States of a step at or below `P_u`:**
- **Confirmed:** it was played clean, in the test or in practice, at its target (its catalogue target tempo, the one grader, its frozen thresholds), or it was confirmed by feature or by prerequisite (below). Shows hollow Placed, exactly as a probed step today; closes ✓ only by the frozen pass rules (pass-rule-freeze: nothing changes there).
- **Unconfirmed:** none of that yet. Shows **"Not yet checked"** / **"עוד לא נבדק"** on its Drills row: neutral, no zero, no red, with a legend entry ("Not yet checked: placed by your level test, not played yet; one clean take confirms it"). It counts as placed for the start engine and gates (no level drop), but is not "known" for the selection engine.

**Confirmation by feature and along prerequisites** (so an advanced player is not asked to re-check dozens of trivial low steps):
- **By feature:** every step carries the features it teaches (the `teaches` tags of SPEC-HARMONY-ORDER and the `NEEDS` vocabulary generated from them). A clean take (test probe or practice) of any step that uses feature F, at or above the level of the step that teaches F, confirms every step that teaches F.
- **Along prerequisites:** a clean take of step B confirms every step A with a path A → … → B in `PREREQ_EDGES` (`offer/graph.ts`, transitively), when A is at or below its unit's `P_u` (harder material played clean confirms the easier material it builds on).
- Both rules run at once after every clean take, from the test's own probes on: so most steps below a strong player's placement are confirmed before the test ends.

**Offer in practice** (the one selection engine, `drills/select.ts` need + `rankAxes`; the daily workout and the key session alike):
- An unconfirmed step whose features are all still unconfirmed gets a **need bonus** `UNCONFIRMED_NEED` and is offered as a **quick confirmation take**: one take at its target tempo (after the count-in; no tempo ladder, no warm-up, no rubato stage).
- **Which first:** inside a unit, the highest unconfirmed step of each prerequisite chain first (`rankAxes` order), so one clean take confirms the most below it.
- **Clean** → confirmed (and by feature and prerequisite as above). **Miss or almost** → it becomes a normal learning step at its own level (the step engine's start, SPEC-WARMUP's no-evidence path); `P_u`, the area level, rank and ✓ never drop (no silent lowering).
- **Cap:** at most `CONFIRM_PER_SESSION` = 2 confirmation takes per session and never more than 15 % of the session's takes (**guess**), so new material is not crowded out.
- **Cover window:** every unconfirmed step of a sub-area (after feature and prerequisite confirmation) is offered at least once within `CONFIRM_WINDOW` = 10 sessions of that course (≈ 2 weeks at five sessions a week; sessions, not days, sessions-not-days; **guess**). The planner spreads the set over the window per unit, highest first; if the set cannot fit under the cap, the window stretches and the log flags it (the sweep test 7l asserts it fits for every profile on the real catalogue).
- **Courses:** piano, guitar, bass, drums and voice by their steps; the Ear course n/a (a skill's rating is one continuous difficulty and its practice questions span it, so there is no unplayed step below a placed tier).

## 7. Measure

1. **Evidence unit:** one probe take; clean = the item's own verdict at the probe tempo (the one grader, the level's own thresholds, frozen); Ear: `EAR_PROBE_Q` answers of one exercise at the probe tier.
2. **Pass rule:** none: a test never passes an item (v2 rule 6); it places. A sitting is one session; a probe of a unit within `COLD_GAP_H` of a practice take of the same item is marked "warm" in the log (it still counts: the test asks ability, not retention).
3. **Memory vs skill:** every probe is generated in a new key and realisation (`rankAxes` avoid) and fresh units are always fresh, so a memorised item cannot fill the test.
4. **Through the one engine:** the credit path (`creditOf`, also-credits); placement through the existing placedTier rule; no second scorer.
5. **Ready / round / level:** the test places; promotion still needs the frozen evidence and rounds.
6. **Challenge rises:** the jumps (§4.2) inside the test; after it, the workout's window reaches gate + 1.
7. **Unconfirmed steps** (§6.6): evidence unit = one take of the step at its target; clean = the step's frozen verdict; confirmed also by a clean take using its taught feature (at or above its level) or by a clean take of a step it is a prerequisite of (`PREREQ_EDGES`, transitive). A miss changes the step's state to learning, never a level. Offer: need bonus `UNCONFIRMED_NEED`, cap `CONFIRM_PER_SESSION` 2 and 15 % of takes, cover window `CONFIRM_WINDOW` 10 sessions (all **guess**, calibrated by the §8 simulation and the take log: the confirmation clean share should be ≥ 0.8; lower means placements run high).
8. **Anchors** (§3.5): the bracket's probes share one anchor, the least practised; the confirmation is on a different anchor; nothing else of the evidence unit changes.
9. **Passive measures** (§3.6): evidence unit = one gated take of another unit, judged on the passive unit's own axis at the probe's level by its frozen threshold; Time only from note-clean takes; at most 2 dedicated takes per unit; `PASSIVE_MIN` 3 and `PASSIVE_NOTES_MIN` 8 are **guess**, calibrated by §8 and the calibration accounts (the passive level must agree ± 1 with a direct bracket on ≥ 85 % of units).
10. **Hierarchy** (§2.2): no new evidence; the cap only removes candidates whose prerequisites are unproven.

## 8. Simulation test (gate for build)

`tests/levelTest/levelTestSim.test.ts`, over the real generator and the real game (`fakeCatalogue()` and the real catalogue): ≈ 200 simulated learners per course and profile (beginner L0–2, mid L3–5, advanced L6–8), each with a known true level per sub-area (area level + N(0, 0.6), area = learner + N(0, 0.8)) and a clean chance per probe from the curve `P(clean | θ, L) = 1 / (1 + exp(−A·(θ − L + 0.5)))`, `A` = 2.5 (**guess**: a learner at θ = L is clean ≈ 78 % of the time at L's probe); near-clean and almost from the same latent margin; the search is the two-way bracket of §4 (the sketch behind §5 ran exactly these rules). Gates:
- **Placement:** within ± 1 level of the true level per sub-area for ≥ 90 % of units; 2+ levels above for ≤ 5 % (above is worse than below).
- **Takes per unit:** mean ≤ 3, max `UNIT_TAKES_MAX` + 1 confirmation; the confirmation fires on ≤ 30 % of units.
- **Two-way search:** the §4.3 worked examples are fixed cases (up, down, borderline up, borderline down, beginner, the owner's L4 → L6 → L5 case); every simulated path keeps `high − low` shrinking or the budget falling (no loop), and no probe lands on an empty level.
- **Total time:** per course and profile the distribution of minutes (by the §5.1 seconds), median and p90 printed; piano one track median ≤ 2 sittings of `TEST_SITTING_MIN`, two tracks ≤ 3; every other course median ≤ 1 sitting.
- **Returner** (true level dropped 1–2 below the known level): placed within ± 1 of the new true level for ≥ 90 %, through the downward steps.
- **Lucky-sloppy** (clean chance p = 0.3 / 0.5 / 0.7 at every level): p = 0.3 placed at ≥ L2 at most 0.4 of the time (sketch: 0.11); p = 0.5 placed at ≥ L1 at least 0.5 of the time (sketch: 0.54); a learner clean half the time is placed one level lower, which is correct (owner 2026-12-18: a level up needs well over half clean), so the spec-check 0.75 gate, written for pass rules, does not apply; p = 0.7 placed no higher than a true-L4 learner on average (sketch: mean 3.1).
- **Memoriser:** n/a by construction (asserted: no probe repeats within a test).
- **Strong genuine learner** (true L7–8): reaches L7 within 4 probes from L1 in every unit with content (the 1, 2, 3 jump path exists).
- **Borderline** (true θ within 0.1 of a band edge): the confirmation fires ≥ 40 % of the time.
- **Area agreement:** units placed by agreement are within ± 1 of their true level for ≥ 90 %, 2+ above for ≤ 5 % (counted in the placement gate too); mean takes per course ≥ 10 % below the run without agreement.
- **Unconfirmed cover:** after each simulated placement, the simulated workout and key session offer every unconfirmed step within `CONFIRM_WINDOW` sessions, never more than `CONFIRM_PER_SESSION` per session; a strong (L7–8) placement leaves ≤ 25 % of its steps below `P_u` unconfirmed after the test (feature and prerequisite confirmation; **guess**, reported); a missed confirmation never lowers `P_u`.
- **Scopes:** an area test and a sub-area test of a simulated learner place the tested units as the whole-course test does (± 1 for ≥ 90 %) and change no other unit.
- **Anchors (v0.4):** every probe of a unit's bracket is on one anchor; every confirmation is on a different anchor where one exists at that level; with simulated practice histories the picked anchor is always the least practised valid one (ties random), and a learner with 200 takes on one anchor is never probed on it while another anchor exists. Placement gate unchanged (± 1 ≥ 90 %).
- **Passive (v0.4):** with a separate true Time and Touch level per learner, passive placements within ± 1 for ≥ 90 %, 2+ above ≤ 5 %; no Time outcome from a take with a note miss; ≤ `PASSIVE_CONFIRM_MAX` dedicated takes per unit; a scope with too few gated takes falls back to ordinary probes; mean piano takes ≥ 10 % below the v0.3 run.
- **Hierarchy (v0.4):** over the real `PREREQ_EDGES` and the fake catalogue: no probe of a step whose hard prerequisites are unproven (0 cases); every dependent unit is tested after its prerequisite units (or a cycle block in registry order); a learner whose true Comping is above his Harmony is placed at the cap and flagged, never above it; a Comping-alone scope with known Harmony probes no Harmony, with no Harmony evidence runs the short Harmony pass first and probes Comping only within it.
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
| 7h | `lt-sitting` | a sitting ends after the sub-area in progress once `TEST_SITTING_MIN` is used; "Stop here" after any sub-area keeps every placed unit; a reload resumes at the same unit and probe with no repeat |
| 7i | `lt-scope` | whole course, one area, one sub-area and a unit list run on `levelTest/run.ts`; a partial test writes rows only for its probed (and agreed) units, recomputes only the touched areas, gives no XP, keeps the streak; every entry point of §2.3 calls `openLevelTest`; `openTechTest`, `openVoiceTest`, `openEarAreaRetest`, `openCatchUpPlacement` are gone (grep) |
| 7j | `lt-agree` | two probed units at the same level skip the rest of their area (whole-course and area scopes only), the skipped units are `agreed` rows snapped into their `V`, outside the median, never a seed |
| 7k | `lt-orient` | DOM over every probe and move of the §4.3 cases, he and en: the header holds area, sub-area and level; every move shows one line from the §6.3 table with the real next level; no `<bdi>` holds a separator-joined list; no visible "0" count; the progress line is present |
| 7l | `lt-unconfirmed` | sweep over every course × profile after a simulated placement: every step at or below `P_u` that no probe played is unconfirmed unless a clean take used its taught feature or a prerequisite descendant was clean; every unconfirmed step is offered within `CONFIRM_WINDOW` sessions by `select.ts` (workout and key session), at most `CONFIRM_PER_SESSION` per session; a miss makes it a learning step, `P_u` unchanged; its Drills row reads "Not yet checked" with a legend entry, he and en |
| 7m | `lt-anchors` | sweep over every course × unit with steps × track: ≥ 2 valid anchors, each with a step at every level of `V` (else the level is in `anchorGap`, printed); the anchors cover every `teaches` feature (or family) of the unit, else `anchorExempt` with a reason; a fake anchor added in `fakeCatalogue` is picked with no code change; the pick is the least practised anchor (take count, then last seen; ties random) and the least practised key and variation; a learner with 200 takes on one anchor is never probed on it while another anchor exists (also for the confirmation); all probes of one bracket share the anchor; the confirmation uses another |
| 7n | `lt-passive` | sweep over every unit declaring `passiveFrom` (none named in code): a gated take of another unit yields one outcome at its probe level; a take with a note miss yields no Time outcome; ≥ `PASSIVE_MIN` outcomes place the unit with the "from your other takes" mark, fewer fall back to ordinary probes; dedicated takes ≤ 2 and only for `dedicated` dimensions not already met in gated takes; a fake `passiveFrom` unit in `fakeCatalogue` works with no code change; static: no `time` / `touch` / sub-area id literal in `levelTest/*.ts` |
| 7o | `lt-hierarchy` | derived unit graph from the real `PREREQ_EDGES`: soft, conditional and mixed-unit OR edges ignored, cycles condensed; the queue is a topological order with ties in registry order for every course, scope and track; a fake hard edge added in data reorders the queue with no code change; no probe candidate has an unproven hard prerequisite; partial scopes use known evidence and run the bounded prerequisite pass only when it is missing |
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
10. Beginner day 1: start L1 (or one below the self-placement); 1–3 takes per unit; ≈ 4 piano units "not reached yet" (shown as such, no zeros); the first sitting ends at ≈ 20 min with Technique and Harmony placed and Touch and Time placed from those takes where ready (v0.4, §3.6).
11. Returner after 2 weeks / 3 months: a re-test starts one below known; forgetting shows as a lower bracket; lowering only after confirmation.
12. Strong player: jumps 1, 2, 3 reach L7 in 4 takes; seeds make his other units 1 take each; units starting at L5+ join as soon as their area shows L4+.
13. Teacher view: sees the placed levels (hollow) and the probe list per unit (read from the stored probe outcomes, §5.4, written with the test-only rows); may suggest a re-test.
14. Offline / reload / device switch: the test state (per unit `lo`, `hi`, run, probes asked; sitting and area pointer) is saved after every take and resumes on any device (never-lose-progress); a reload repeats no probe.
15. Gaming: sandbagging only places lower (corrects in days); a lucky clean moves one bracket end and the next probes test above it (§8 lucky-sloppy gate); a seed lifts a unit only with a clean own probe at the seed.
16. Wrongly held back: empty levels are skipped (§3.2); mic learners get "not measured"; a sub-area stronger than its seed is placed at the seed by design (§4.4, owner 2026-12-18: a level up needs a clean own probe) and has its one-tap test (§2.3); a learner who stops mid-test keeps his current starts.
17. Constants: `TEST_PROBE_SHARE` 0.9 (owner-approved); `NEAR_ACC`, `UNIT_TAKES_MAX`, `TEST_SITTING_MIN`, `EAR_PROBE_Q`, `A`, the curve offset and the §5.1 seconds are **guess**, calibrated by §8 (simulation, then the calibration accounts) and by the take log (seconds per probe recomputed from real test takes after release).
18–19a. Display: §6.3; mockup first (owner rule); then Hebrew and English screenshots at 390 px and 1280 px with the longest unit names ("Harmonize a melody", "Left-hand harmony") and the longest chip set ("D♭ major · ♩120 · hands together · 2 octaves · contrary"); chips wrap as whole chips, never mid-word; the result screen with Placed, "not reached yet", "measured in practice" and "test continues next time"; no zeros.
20. No two layers: §12.
21. Amendments: §13.
22. Owner principles: level-test-rules (on the instrument, changing keys, "Again" starts at once), level-test-decisions (all 6), level-test-v2-after-subareas (all 4), the 2026-12-18 answers (per course, Ear included, by ear inside, bisection over difficulty, growing jumps, no challenge take, Repertoire out, time estimate), tracks, sessions-not-days, unified-engines, content-registry, no-discouraging-zeros, symbol-legend, exercise-fits-one-screen, never-lose-progress, hands-free-practice, heart-of-the-app (jumps; a seeded sub-area has a one-tap test of its own), pass-rule-freeze (no pass rule touched), only-verified-theory (probes are catalogue steps).

Holes the checklist found, fixed in v0.2: (a) a unit could have been placed from a secondary credit alone → every placed unit needs ≥ 1 own probe (§3.4); (b) `lo` = −1 would have shown a zero → "just starting" at the unit's first level (§4.2 item 5); (c) a sitting cut mid-area would compute an area median from half its units → sittings end at area boundaries (§5.4); (d) the Ear ratings had no input from the new result → seeded through the anchor table (§6.1); (e) 20 XP per sitting would farm XP → once per course test (§6.2); (f) the chips line could overflow at 390 px → whole-chip wrap and a screenshot with the longest chip set (§10 item 18). Red team round 1 (2026-12-18, 3 blockers, all fixed): the stop rule could loop for units whose first level is above 0 or with empty levels → the search runs over the unit's list of non-empty levels (§4.1); a confirmation could overwrite the bracket → outcomes are stored per level and the bracket derived (§4.1); a no-tempo-penalty take was counted clean → it is "almost" (§4.1). Should-fix folded in: explicit seed stop rule (§4.4), "just starting" kept out of medians and seeds (§4.2, §6.1), Ear units over their area's tiers with per-choice probe sizes (§2.1, §5.1), the `placement.ts` export list (§12), resume with the pending probe and catalogue version (§5.4), one probe-tempo formula (§3.3), returner and p = 0.5 gates (§8), sittings end per unit (§5.4). Owner clarification 2026-12-18 folded in: the explicit two-way bracket with worked examples (§4.2, §4.3).

**v0.3 checklist on the changed parts (2026-12-18):**
- 1–2 Evidence and pass rule: unchanged; a scope or agreement never passes an item; the "Level check" entry places only, promotion stays the frozen round (§2.3, pass-rule-freeze).
- 3 Memory vs skill: a sub-area test asked again the next day probes new realisations (`rankAxes` avoid over the test log, not only this test).
- 4 One engine: one `openLevelTest(scope)`; the four openers and the Ear area / catch-up paths deleted (§12).
- 5 Retry: area and sub-area tests any time; the re-offer clock restarts per tested area (§2.3).
- 6 Challenge rises: agreement never places a unit above the agreed level; the workout window still reaches gate + 1.
- 7 Courses: scopes and agreement in every course (Ear: area = Ear area, unit = skill; voice: area = unit until its table lands, so area and sub-area scope coincide).
- 8 Modules: entry points listed in §2.3 (Progress / skill map rows, level card, re-test card, Me, Drills hub, Home, catch-up, course start).
- 9 Inputs: `MIC_BLIND` units are skipped in every scope ("not measured on this input"); a sub-area test of such a unit is not offered on that input.
- 10 Beginner: the progress line never shows "0 done"; a "just starting" line names the unit, never a zero.
- 11 Returner: a sub-area test starts one below known; a lower result asks before lowering.
- 12 Strong player: agreement and seeds make his area a few takes; the move line says "Clean with room — up to Level N" as he jumps.
- 13 Teacher: sees agreed units with their own mark and the two units they came from.
- 14 Reload / device switch: the scope is in the saved state; "Stop here" after any sub-area loses nothing.
- 15 Gaming: repeated area tests give no XP; agreement needs two own placements, so one lucky clean never places a whole area; a learner cannot steer the area test toward his strong unit (registry order).
- 16 Held back: an agreed unit stronger than the agreed level has its one-tap test; agreement never applies to "just starting".
- 17 Constants: `TEST_SITTING_MIN` 20 and `AREA_AGREE` 2 owner-approved; the partial-test XP rule and the 1.5 s area card are **guess**.
- 18–19a Display: the mockup (§13 step 1) covers the probe header with the longest names ("Harmony › Harmonize a melody", "Solo › Left-hand harmony"), the longest chip set, every move line of §6.3 in he and en, the area card, the progress line at its longest ("12 sub-areas done · 14 to go · about 18 min left"), the "Level check" line and a partial result, at 390 and 1280; no isolate holds a list; text fits its row.
- Unconfirmed steps (§6.6), checklist: 1 one take at target; 2 no pass rule touched, window in sessions; 3 a confirmation take is a fresh key and realisation (`rankAxes` avoid); 4 one engine (`select.ts` need, the one grader, the one credit path); 5 a miss → normal learning step; 6 confirmation takes never replace new material (cap); 7 every instrument course and voice, Ear n/a (why given); 8 workout and key session offer them, by topic shows the label, the test confirms by its probes; 9 a `MIC_BLIND` step on a mic stays unconfirmed and is not offered ("not measured on this input"); 10 a beginner has few such steps; 11 a returner's unconfirmed steps keep their state; 12 a strong player's steps mostly confirmed by feature and prerequisite; 13 the teacher sees the label; 14 states saved with the step's progress; 15 a lucky clean confirms one step (and what it builds on) only, as a practice clean would; 16 a miss never lowers anything; 17 constants **guess** with calibration (§7.7); 18–19 the Drills row label and legend are in the mockup.
- 20–21 No two layers and amendments: §12, §13.
- 22 Owner principles added: never-bare-not-yet, diagnostic-feedback, no-discouraging-zeros, symbol-legend, hands-free-practice, text-fits-buttons, critical-screenshot-review.

**v0.4 checklist on the changed parts (2026-12-18):**
- 1 Evidence unit: anchors and hierarchy change only which step is probed; a passive outcome is the unit's own axis on another take at its frozen threshold (§7.9); Time from note-clean takes only.
- 2 Pass rule: none touched (pass-rule-freeze); passive and dedicated takes place, never pass.
- 3 Memory vs skill: the least-practised anchor, key and variation (owner) is the strongest guard: the drilled exercise is never the proof while another exists (7m).
- 4 One engine: anchors through `rankAxes` use data, passive outcomes through the one grader, the cap through `PREREQ_EDGES` and the practice engine's edge-met rule; no new scorer, no Time/Touch or Harmony special case (7n, 7o static).
- 5 Ready / retry: a capped unit and a `passive-low` unit are re-offered for their own test (one tap).
- 6 Challenge rises: passive baselines come from the whole test's probes, so a strong player's Time rises with his top probes; the cap rises as soon as the prerequisite does.
- 7 Courses: all three rules are registry data; piano declares them now; Ear (anchors = generator modes), guitar, bass, drums, voice declare anchors with their tables, `passiveFrom` where their measures allow.
- 8 Modules: the test only; the workout and key session read the same anchors' use data (no change there).
- 9 Inputs: `MIC_BLIND` families are not valid anchors on a mic; a passive measure whose axis is `MIC_BLIND` on that input yields no outcomes there, and its unit shows "not measured on this input".
- 10 Beginner: few note-clean takes → Time falls back to ordinary probes (no guess); a dependent unit with an unproven prerequisite shows "comes after <unit>", no zero.
- 11 Returner: the cap reads current known levels; a lowered prerequisite lowers the cap only after the learner confirms the lowering (v2 rule 5).
- 12 Strong player: passive Time and Touch cost him ≈ 4–6 takes in all; anchors never hold him (the anchor spans every level).
- 13 Teacher: sees per unit the anchor probed, the passive outcomes count and the cap source.
- 14 Reload: the anchor pick, passive outcomes and the derived queue are in the saved state; a catalogue change re-derives the queue for unfinished units only.
- 15 Gaming: a learner cannot choose his strongest exercise (least practised, not chosen); passive Time cannot be gamed by slowing down: outcomes are judged at the probe's tempo; a lucky passive clean is one outcome among ≥ 3.
- 16 Held back: a unit above its cap is held at the cap by design (it has not shown its prerequisites) and named; a passive baseline below the true level is corrected by the one-tap test; a missing anchor level is a data fix (7m).
- 17 Constants: `PASSIVE_CONFIRM_MAX` 2 owner-approved; `PASSIVE_MIN` 3, `PASSIVE_NOTES_MIN` 8 **guess** (§7.9).
- 18–19a Display: three new move lines (§6.3); the approved mockup has none of them, nor the "from your other takes", "comes after" and cap marks with their legend: listed as differences, added to the mockup before the UI build (§13).
- 22 Owner principles: unified-engines, content-registry, conformance-not-patches (generic rules, no special case), heart-of-the-app (cap named, one-tap test), no-discouraging-zeros, symbol-legend.

Holes found and fixed in v0.4: (o) a random anchor could land on the learner's most drilled exercise → least practised (owner); (p) an anchor family that starts above L0 could not span the bracket → an anchor is a family chain (§3.5); (q) a note slip would read as a timing miss → Time only from note-clean takes; (r) a Time-alone test has no other takes → fallback to ordinary probes; (s) passive units would wait for the whole test before placing → placed as soon as ready, at any unit boundary; (t) passive placements agreeing with their own source units would skip a whole area on correlated evidence → passive-only placements never count for agreement; (u) a cycle in the unit graph would stall the order → condensed, registry order inside; (v) Comping alone with no Harmony evidence would probe unproven material → a bounded Harmony pass first; (w) an OR edge across units would over-order → it orders nothing; the cap's step check still applies.

Holes found and fixed in v0.3: (g) the level card's "Level check" could read as a promotion → its first line says the test places and the level opens by practice (§2.3); (h) a partial test could have recomputed untouched areas → only touched areas (§2.3); (i) repeated area tests could farm the 20 XP → none for partial tests (§2.3); (j) agreement by two seed-rule stops could place a whole area from one strong first unit → acceptable by design (each stop is an own clean at that level), and agreed units stay out of the median so they never lift the area alone (§4.6); (k) a progress line at the first probe would show "0 done" → it shows the total only (§6.3); (l) steps below the placement that the test never played were counted as known → unconfirmed until confirmed (§6.6); (m) an advanced player would face dozens of trivial confirmation takes → confirmation by feature and along `PREREQ_EDGES`, highest step first (§6.6); (n) confirmation takes could crowd out new material → cap per session and a cover window in sessions (§6.6).

Step 0 (`churn.py 7`, 2026-12-18): no constant re-tuned twice. Learner-facing delta: every gating sub-area placed (today: none), for about twice today's minutes, split into sittings of today's length. Cost ≈ 4 builder days (one engine replaces three), ~12 test files (`levelTestPaths`, `levelTestByDifficulty`, `levelTestCoverage`, the voice and Ear placement-search tests replaced). Safety net: practice corrects a wrong placement (low bias). Structural, owner rule: build.

## 11. Open questions (recommended defaults)

1. **Level check tap.** The level card's "Level check" segment opens the area test with a line saying the level itself opens by practice (§2.3). Default: yes. Alternative: keep the segment a label and offer "Test this area" only on the area row.
2. **XP for an area or sub-area test.** Default: none (the streak is kept; the 20 XP stay once per whole-course test). Alternative: 5 XP once per day.

Decided 2026-12-18 (v0.2 questions): sittings of up to 20 minutes, resumable after any sub-area (§5.4); the rest of an area skipped once two sub-areas agree (§4.6); a half-clean learner placed one level lower is correct (§4.4, §6.1).

Decided 2026-12-18 (v0.1 questions): probe tempo 0.9 of the target (approved); Repertoire not tested (approved); no challenge take (removed: jumps grow instead); voice on this engine now (per course); the Ear course on this engine (not separate); old Q6 (35 takes per track) replaced by §5.4.

## 12. What is deleted (no two layers)

- `drills/levelTest.ts`: `StrandId`, `STRAND_TITLE`, every `r(…)` rung and `places` object (the 301 rungs), `pianoStrands`, `guitarStrands`, `bassStrands`, `drumStrands`, `mergeRungs`, the `ear` strand at the keys (by ear = the `byear` units), `STYLE_CHECK_RUNGS` / `styleStrand` (style is gone; SPEC-TRACKS), `TOUCH_FAMILIES` / `MIC_BLIND_FAMILIES` (registry flags), `recordTake` / `nextStep` / `strandTakes` / `STRAND_TAKES` / `startState` (the bracket search), `inSolo` filing.
- `voiceLevelTest.ts` (sections, `VOICE_TEST_FAMILIES`; `SKIP` → registry `probe: false`, per mode where needed: the scat call-and-response that one take does judge (`ONE_TAKE_SCAT`, `voiceLevelTest.ts:54`) stays probed) and its runner wiring.
- `placement.ts`'s Ear search → the one engine. Deleted exports: `searchSkill`, `searchRange`, `SearchState`, `planPlacement`, `PlacementPlan`, `SkillPlan`, `PLACEMENT_BUDGET`, `placementTestBudget`, `AGREE` (its rule lives on as `AREA_AGREE` in `levelTest/run.ts`, §4.6), `DERIVE_DISCOUNT`, `DERIVE_HALF`, `CROSS_AREA_DISCOUNT`, `FIRST_PRIOR`, `PLACEMENT_EVIDENCE`, `PlacementRole`, `PlacementAnswer` (exact list confirmed by the build's grep; test 7g greps these names). Kept (used by practice, about 20 importers): `LADDERS`, `ladderOf`, `rungDifficulty`, `rungAt`, `SUNG_SKILLS`, `placementSkills` / `placementOfCourse` (re-pointed to the unit list), `SET_AT`, `EDGE`. `earPlacedTier.ts` keeps the anchor table.
- `testPlacement.ts` family-start mapping (`places` → family levels): results are sub-area levels.
- `levelTestWrite.ts` / `levelTestMigrate.ts` imports of `TRACK_IDS` / `tracksOf` from `styleFocus.ts` → the tracks module.
- The runner's `strandsFor` call → `levelTest/run.ts` (unit queue, scopes, sittings).
- The openers `openTechTest`, `openVoiceTest`, `openEarAreaRetest`, `openCatchUpPlacement` and the `findLevel` branch (`App.tsx:3860`) → one `openLevelTest(scope)` (§2.3); the re-test card's whole-test fallback for instruments goes with them.
- Tests `levelTestPaths`, `levelTestByDifficulty`, `levelTestCoverage` and the voice and Ear placement-search tests → replaced by §8–§9.
- Kept: the runner UI shell, the v2 result rules, the Ear anchor table.

## 13. Migration and amendments

- **Build step 1: the mockup** `docs/mock-level-test.html` — **approved by the owner 2026-12-18.** v0.4 additions not yet in it (to add before the UI build, then listed as differences): the passive-placement, dedicated-take and capped move lines (§6.3), the "from your other takes", "comes after <unit>" and cap marks with their legend. The original brief: (he and en, 390 px and 1280 px; owner approval before any UI build): the runner with the probe header, chips with legend, take line and every move line of §6.3, the area-change card, the confirmation probe, the between-units line with "Stop here", the progress line, the sitting-end and resume cards, the full and partial result screens, the entry points (area row, sub-area row, the level card's "Level check" line), and a Drills list with "Not yet checked" rows and their legend (§6.6). Built from the design kit; every difference from the mockup is listed at build.
- **Code:** new folder `src/engine/levelTest/` (`scale.ts`: the difficulty scale per unit; `probe.ts`: the band-middle probe generator; `game.ts`: the guessing game of §4; `run.ts`: scope → areas → units, seeds, area agreement, sittings; `result.ts`); `tempo/start.ts` gains `testProbeBpm`; the registry gains the `probe` and `MIC_BLIND` flags, `anchors` / `anchorGap` / `anchorExempt` (§3.5), `passiveFrom` (§3.6) and the Ear course's unit rows; `run.ts` gains `unitEdges` (§2.2); then delete §12. Order: piano, Ear, then guitar, bass, voice, drums (course priority order).
- **The 301 rungs:** nothing to carry: every rung's step has a unit and a tier, so the generator reaches the same steps (test 7d lists any registry mismatch to fix). Hand-typed keys and `places` are dropped.
- **Stored results:** finished old tests stay as they are (area `placedTier`; family starts read as the start engine's prior; a family start converts to a sub-area level as the max over its start step's unit, run on read); Ear ratings already set stay. An unfinished old test restarts on the new engine (no users; memory no-active-users).
- **Amended specs:** SPEC-LEVEL-TEST v2.14 (search, strands, start point, result per family and the voice sections → this spec; the v2 rules and re-test rules stay canonical there); SPEC-PLACEMENT v3.13 (the Ear test's search → this spec; the anchor table and placedTier mapping stay there); SPEC-TRACKS §5 row "Level test"; SPEC-PROGRESS-MODEL (placement inputs are sub-area levels); SPEC-VOICE-2 (the voice test on this engine); SPEC-WARMUP §2.7 (no warm-up in a test); SPEC-WORKOUT-SUBAREA §2.1 (the same units); SPEC-SKILL-MAP (area and sub-area rows gain "Test this area" / "Test this sub-area"; the level card's "Level check" becomes tappable, §2.3); SPEC-DIAGNOSTIC-FEEDBACK (the test's take line); SPEC-HARMONY-ORDER (`teaches` tags also confirm unconfirmed steps, §6.6); SPEC-WORKOUT-SUBAREA and the key session (the `UNCONFIRMED_NEED` bonus, cap and window in `select.ts`, §6.6); SPEC-SKILL-MAP and SPEC-WORKOUT-SUBAREA (the registry's `anchors` and `passiveFrom` fields, v0.4); SPEC-HARMONY-ORDER (`PREREQ_EDGES` hard edges also order the level test, v0.4); SPECS-INDEX "Level tests" line.

## Owner decisions 2026-12-18 (after v0.3)

1. Tapping Level check on an area card opens that area's test, with a line saying the level itself opens by practice.
2. XP: every test take earns the same per-take XP as any practice take (XP rewards playing time and effort). The fixed test bonus stays only on the whole-course test, once per 30 days; area and sub-area tests earn no bonus, only per-take XP.
3. Steps the test proved are not done: they stay in the practice pool and return harder (see SPEC-WORKOUT-SUBAREA, nothing leaves the pool).


## Owner decisions 2026-12-17 (evening): fresh-only channel evidence, mode by strongest channel (practice and test)

Supersedes Q9 and the parts of §5.1, §9 and §10.3 that conflict.

1. **Reading and By-ear levels come only from unseen, unnamed material.**
   - Reading: a new piece, or a passage generated on the spot, at first sight.
   - By-ear: generated melodies, progressions, chords and rhythms to identify or play back.
   - A structured exercise with a name or instruction (e.g. "C major scale", "rootless A") never moves the Reading or By-ear level in any mode, even on its first take in a key. Theory knowledge can stand in for reading or hearing there.
   - `reading-cell` and `byear-cell` are dropped.
2. **Structured exercises in staff or ear mode** are practice in that mode. They feed `modeEvidence` (rotation and the weak-mode lean) and nothing else.
3. **Diagnostics:** "reading is the likely cause" uses the measured Reading level, not staff/neutral pairs of structured takes.
4. **Mode choice is the same rule in practice and in the level test:**
   - The Reading and By-ear levels are measured first (the test opens with them when unknown; skipped when known).
   - Each unit is then presented in the learner's strongest fitting channel:
     - staff when the Reading level ≥ the unit's level;
     - else ear when By-ear is clearly stronger and the item is short enough to take in by ear;
     - else the neutral mode (diagram where it applies, else symbol).
   - This replaces "neutral probe for everyone" in §9.
   - The weak-mode lean still rotates practice toward the weaker channel.

## Owner decisions 2026-12-21: the section order and the bare name (amends 2026-12-17 evening item 4 and the 2026-12-18 re-probe)

Amendments: A-LTA-1 (order), A-LTA-2 (the bare name), A-LTA-3 (Show notes), A-LTA-4 (one mode filter), A-LTA-5 (echo timing).

1. **A-LTA-1, the order:** the Reading unit(s) open the test when their level is unknown; the By-ear unit(s) come after two technique units (`WARM_IN` = 2, the first two units of the hierarchical order: in the registry the technique units), which serve as a warm-in: the ear is not the first thing asked. A known channel unit is skipped, as before. Code: `levelTest/run.ts` `openLevelTest`.
2. **A-LTA-2, the bare name:** a probe is shown by its bare name (the symbol view with no chart on screen) only for an item learned: its name taught and the item played clean from the notation (`drills/takeMode.ts` `symbolTaught` + `playedFromNotation`). Otherwise it is shown on the staff. A symbol probe whose chart is on screen (Harmony, Comping from chord symbols) needs no such evidence. This reverses the part of the 2026-12-17 (late) decision that made the name the neutral fallback for everyone.
3. **A-LTA-3, Show notes:** every probe shown without the notation has a Show notes control (`ProbeTake`). A peek makes the take a staff take: it is recorded as one, and a miss on it is never a name miss (no re-probe).
4. **A-LTA-4, one mode filter:** `presentationFor` filters the strongest mode through the same `candidateModes` as practice (the sub-area's registry row narrowed by the step's own list): Touch and Time (staff only) never get a name, a keyboard or an ear probe. The symbol re-probe applies to every unit whose sub-area row allows the symbol (`TestUnit.modes`, registry data), not to two flagged units.

5. **A-LTA-5, echo timing (amends §3.3):** a by-ear echo starts with a free answer and only then a click, which starts slow and climbs through the one tempo engine; it never jumps straight to the step's target. Test: the first echo probe of a by-ear unit is free (`levelTest/echo.ts` `echoProbeDrill`: `rubatoOnly`, shown by `RubatoTake`, recorded as the item's free stage take and never as a take at a tempo); the unit's next echo probes are at `echoProbeBpm(n, target)` (♩60, then one engine step each, at most the §3.3 probe tempo). Practice: a by-ear echo item's stage a is free (`hasRubato` is true for an echo, `drills/echoFree.ts` `isEchoCall`: the pianist's-ear echo kinds), twice clean as every free stage, then stage b starts at the engine's slow start (`startBpm` for a fresh echo: at most `SLOW_START_BPM`) and climbs by the ladder's normal steps. Pass rules are unchanged; the free answer is graded by the existing free grader. Sweep: `tests/echoFree.test.ts`. Not covered: guitar, bass and phrase-by-ear items stay timed (their call-and-response is another grader).
