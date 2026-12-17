# SPEC-LEVEL-TEST-ADAPTIVE v0.1 (2026-12-18): the level test as an adaptive staircase per sub-area, generic over the registry, per track

Doc status: draft — v0.1 for owner review: the instrument level test rebuilt over the sub-area registry and content tiers, per track; per sub-area a staircase of generated probes that jump in key, tempo, hands, range and variation (C major ♩80 → F ♩100 → D♭ hands together ♩120 → A♭ two octaves contrary ♩120), ≤ 4 takes per sub-area (a fifth only when borderline), stop on confidence; tempo from the tempo engine, variation from rankAxes, one occasional challenge take; result = sub-area evidence and area levels by the existing rules; the v2 rules kept; the 301 hand-written rungs migrated and deleted; spec-check run, red-team round 1 folded in (2026-12-18)

Docs only. This spec changes no app code.

Sources: owner rule 2026-12-18 (memory owner-answers-2026-12-16, 12-18 lines: "Level test = adaptive staircase per sub-area (few takes, jumps in key/tempo/hands/variation …), uses tempo + variation engines, occasional challenge take"); memory level-test-v2-after-subareas (2026-12-12: few takes, several measures per take, extra take only when unsure, a sub-area starting at L appears only once L is shown), level-test-rules (2026-11-13: sections, rising difficulty, changing keys, on the instrument, "Again" starts at once), level-test-decisions (2026-11-30, all 6); docs/research/WORKOUT-LEVELTEST-AUDIT.md §B, §C; VARIATION-AUDIT (rankAxes, open level); SPEC-LEVEL-TEST v2.14 (the spec this one replaces for instruments); SPEC-TRACKS v0.7 §5 ("Level test: per track; the S part is tested once").

## 0. The rule in one paragraph

The test measures every **gating sub-area** of the course, per track, with **generated probes**: a probe is a step of that sub-area at a content level L, realised with parameters that are all open at L (a key from the level's key set, the level's tempo from the tempo engine, hands, range, motion and a variation axis chosen by `rankAxes`). Each sub-area runs a small **Bayesian staircase** over the levels 0–8: the next probe sits where the learner is about 50 % likely to be clean, so a clean take jumps up and a miss bisects down; it stops when the level is known with confidence, after at most 4 takes (a 5th only when the result straddles a level boundary). One take can feed several sub-areas (hands together credits Hands, a crescendo credits Dynamics). The result is written as test-only sub-area evidence; area levels come out of the existing placement rules. Nothing in the engine names a level id, a family or a key.

## 1. Today (audit §B)

- `drills/levelTest.ts` (921 lines): 30 hard-coded strands (`StrandId` `:13`, titles `:35`), ~301 literal rungs `r('<levelId>', <key>, { family: start, … })` (`:72-290`), course compositions `pianoStrands :309-345`, `guitarStrands :475`, `bassStrands :611`, `drumStrands :721`, `TOUCH_FAMILIES :889`, `MIC_BLIND_FAMILIES :891`, `STYLE_CHECK_RUNGS :737` (a style strand), the bracket search `recordTake` / `nextStep` / `strandTakes` (`STRAND_TAKES` 4, 5 for ≥ 10 steps).
- One dimension only: a fixed ordered list per strand; key fixed per rung by hand; tempo = the level's own; no variation; result per **family start level** (`places`) and per area `placedTier`; no sub-area result (the test reads `STEP_SUB` only to file Solo vs Comping, `:301`). ~25–35 takes for piano.
- Breaks on content change: a step that moves level leaves stale `places` and a non-monotone strand; a new step or sub-area is never tested; `placedTier` has no track dimension.
- Kept and working: track filtering (`pianoStrands(tracks)`, `itemInTrack`), the v2 rules (start one below known, median `placedTier`, hollow "Placed", no silent lowering, test-only rows + 20 XP), the runner UI (`Drills.tsx:4739-4860`), the voice test (`voiceLevelTest.ts`, separate) and the Ear test (SPEC-PLACEMENT, separate).

## 2. Units, levels and probes

### 2.1 Units (the same as SPEC-WORKOUT-SUBAREA §2.1)

A unit = (sub-area, track): S once, V per chosen track, O only in its track. A course without a sub-area table (guitar, bass, drums: `STEP_SUB` is piano-only, `subAreas.ts:227`): its areas are the units, and steps are read through the one registry function `unitOf(course, stepId)` / `stepsOfUnit(course, unit, level)` (SPEC-WORKOUT-SUBAREA §2.1: piano from `STEP_SUB` / `stepsOfSub`, other courses from the family → area map and the rung's own tier, `keyIndex.ts:688`). **Tested units** = units with `gates: true` and `keyKind ≠ 'outside'` (non-piano areas: every area except Repertoire).

- **Not probed:** Repertoire units (`pieces`, `standards`, `memory`: `outside`, a piece needs preparation) and credit-only units (`sing`). Their level is not placed by the test (they start from practice), and the result screen says so ("Repertoire: measured by your pieces").
- **Fresh units** (`reading`, `melodic`, `harmonic`): probes are fresh generated items at the probed tier (the reading and by-ear generators), never a stored passage.
- **Appears only when in reach** (level-test-v2): a unit whose first level `first(u)` (`firstLevelOf`, per track) is above the area's running estimate + 1 is not probed; it joins as soon as a clean probe in its area or the S core shows level ≥ `first(u) − 1`. Otherwise it is "not reached yet" (no level, no zero shown).

### 2.2 The probe generator (`levelTest/probe.ts`, pure)

`probeOf(u, L, track, testState) → Probe | null`:

1. **Step:** a step of the sub-area at content tier L (`stepsOfSub(s, L)`, filtered by the track tag, `itemInTrack`). When the sub-area has no step at L (`KNOWN_EMPTY`), the probe snaps to the nearest tier with content, below first (the existing "snap to a tier that has content" rule). The step is chosen by `rankAxes` over the tier's steps (least used in this test first, then the step's rating: the middle of the tier, not its easiest).
2. **Key:** from the unit's key set at L (`K_s(L)`, the same key sets promotion uses), chosen by `rankAxes` with the keys already used in this test as `use` (a new key each take; at L ≥ 3 a remote key from the outer tier of `K_s(L)` is preferred). Key-free units (`free`): no key.
3. **Tempo:** `levelProbeBpm(drill, L)` in the tempo engine (§2.3).
4. **Hands, range, motion and variation:** the axes open at L for the sub-area (`axesFor` + the combination load, SPEC-VARIATION-LOAD: an axis opens by the learner's level in the sub-area it credits; here by the **probe** level L), ranked by `rankAxes` (variety: never the previous axis; `use` = this test's takes). At most `PROBE_AXES(L)` axes stacked: 0 at L0–1, 1 at L2–4, 2 at L5+ (**guess**, the combination load's own caps when it is built).
5. **Probe level = L** only if every parameter opens at ≤ L and at least one parameter or the step itself opens at exactly L (otherwise the probe does not test L and the generator adds the next open axis or picks another step).

The owner's example as generator output for Technique · Scales: L1 C major ♩80 → (clean) L3 F major ♩100 → (clean) L5 D♭ major hands together ♩120 → (clean) L6 A♭ major two octaves, contrary motion ♩120. The numbers come from the registry and the tempo engine, not from this spec.

### 2.3 The probe tempo (tempo engine)

`levelProbeBpm(drill, L)` (new, `tempo/start.ts`): the level's benchmark speed for the sub-area (`benchNps`, the tier's speed scale, per instrument) divided by the item's complexity (`complexityOf`), clamped to the step's catalogue target at L, on the metronome grid, at `PROBE_SHARE_T` = 0.9 of the target (**guess**). Why not the pass share (`PASS_SHARE` 0.95, `ladder.ts:154`): a probe is one cold take with no warm-up, while the frozen pass needs warmed measuring takes over sessions; asking the full pass tempo cold would place every returner and mic learner a level low. Why not the start share (0.8): the start share is where practice of L begins, so a clean there does not show L. 0.9 sits between, and the likelihood (§3.3) is calibrated at that tempo (§6 calibration). Untimed sub-areas (by-ear sing-back, harmonize with free time) probe untimed. No warm-up (SPEC-WARMUP §2.7): the first probe one level under the known level is the warm-in.

### 2.4 Multi-extraction (one take, several units)

A probe's take is graded once and credited, by component, to every unit its parameters belong to, through the one credit path (`alsoRecordsOf` / the axis's home sub-area, owner 12-18): hands together → Hands; a dynamics shape → Dynamics; staccato → Articulation; a comp rhythm → Comping; an LH pattern → its Solo sub-area. A secondary credit counts as **half a probe** for that unit's staircase (likelihood weight `EXTRA_W` = 0.5, **guess**) and never as its only evidence (a unit needs ≥ 1 own probe to be placed, unless its posterior is already confident from secondary credits: then it is placed one level lower than the estimate, "Placed" hollow).

## 3. The staircase per unit

### 3.1 State

A posterior over levels 0–8 (9 points) per unit. Prior: centred on the **start** (§3.2), spread `PRIOR_SD` = 1.5 levels (**guess**); units of one area share the area's running estimate as their prior centre once one of them has a probe (the area pools: an advanced player's first Harmony probe moves the Comping prior).

### 3.2 Start (v2 rule 1)

- A re-test or later test: one level below what the app already knows for the unit (its sub-area level, else its area level).
- A first test with no data: the onboarding self-placement answer (SPEC-PLACEMENT / course start) mapped to a level, else L1; never above L2 with no evidence.

### 3.3 Likelihood

`P(clean | θ, L) = 1 / (1 + exp(−A·(θ − L + 0.5)))`, `A` = 2.5 (**guess**: a learner at θ = L is clean about 78 % of the time). "Almost" = clean at L − 1 and miss at L (v2: "almost counts one tier lower"). A no-penalty take (`noTempoPenalty`: a whole-octave slip, 1–2 wrong notes in a long take) = "almost". Secondary credits (§2.4) at weight `EXTRA_W`.

- **L is the probe's actual tier,** after any snap (§2.2 step 1), never the nominal level asked: a snapped-down probe's clean is evidence for its own tier only.
- **A miss on a stacked probe** (step + axes) is evidence against the **primary** unit only, and at weight `EXTRA_W` (the miss may belong to an axis); secondary units get no miss evidence from it. The next probe of that unit drops one stacked axis (the step-down's "ONE axis off", SPEC-VARIATION-STEPS §2.3), so a second miss separates the step from the axis.
- **Calibrating the curve:** `A` and the 0.5 offset are fitted, before release, on the two calibration accounts' practice takes (cold first takes of items at known sub-area levels, at the probe share of their targets): the share clean at θ = L must be 0.7–0.85; and the owner takes the test once per account: placed `P_u` within ± 1 of the practice-derived sub-area level in ≥ 80 % of units. The §6 simulation checks the staircase, this checks the curve.

### 3.4 Next probe

The next probe level = the posterior median rounded (the 50 % point), with two guards: after a clean at L the next is ≥ L + 1 (adaptive tests climb), after a miss at L it is ≤ L − 1; snapped to a tier with content. Units are visited **breadth-first** (level-test-decisions): one probe per unit per pass, the units with the widest posterior first; a miss moves on to the next unit (no repeat of the same probe; "Again" is the learner's own retry of the same take, which starts at once).

### 3.5 Stop (confidence)

A unit stops when **any** holds:
- **Confident:** the posterior mass within ± 0.5 of its mode ≥ `CONF` = 0.75 (**guess**), after ≥ 2 own probes (1 when the first probe is a miss at L0–1 or a clean at L8);
- **Budget:** 4 own probes;
- **Borderline extra:** after 4, if the top two levels differ by one, their masses are within `BORDER` = 0.15, and they straddle the unit's next promotion-relevant level, one 5th probe at the higher level (the owner's "only when borderline");
- **Test budget:** the whole test stops at `TEST_TAKES_MAX` = 35 takes per track (**guess**; today ~25–35); remaining units are "not reached yet" and the learner can continue them later (resumable).
- **Budget priority (coverage before precision):** when the takes left are fewer than the units not yet probed (including units that just came "in reach"), no unit gets a 3rd or later probe until every in-reach unit has had one; a unit with one probe and a wide posterior is then placed by the low rule (§4) and marked for a short follow-up the next time the learner opens the test. So a strong player's late-opening units (chord melody, odd meters) are probed in the same sitting rather than left behind.

### 3.6 The occasional challenge take

At most one per **area** per test, when a unit stopped on a clean at its highest probe below L8 (the ceiling was not found): one probe two levels higher, its tempo sized by the challenge policy's jump (`challenge.ts` `chalSize`, the measurement half only; the hazard clock is not used in a test). It can only **raise** the posterior (a miss is not recorded against the unit: it was announced as a stretch, "Try a harder one?"). It is skippable.

### 3.7 Input and measurability

A unit whose takes cannot be judged on the learner's input (touch on a mic, `MIC_BLIND`) is "not measured on this input" (a registry flag replacing `TOUCH_FAMILIES` / `MIC_BLIND_FAMILIES`), never a guessed level.

## 4. Result

- **Unit placed level** `P_u` = the highest level L with posterior P(θ ≥ L) ≥ `PLACE_P` = 0.6 (**guess**), never above the highest clean own probe, never above the highest "almost" + 0 ("almost" counts one lower). Biased low on purpose (level-test-decisions: too high costs weeks, too low corrects in days).
- **Area level per track** by the existing rule (level-test-decisions 2, SPEC-LEVEL-TEST §4.3): the median over the area's tested gating units (S + that track's V/O) of `P_u`, rounded down; snap to a tier with content; nothing proven = L0; the S level caps both tracks (SPEC-TRACKS §3).
- **Written as test-only rows** (v2 rule 6): test-flagged sub-area evidence (`also:`/sub-area records with `test: true`), no ladder fields, no per-take XP, 20 XP on finishing; the probes' takes are stored for the take log.
- **"Placed"** (v2 rule 3): units and their steps up to `P_u` show hollow "Placed"; they close only once practice confirms (the frozen pass rules).
- **No silent lowering** (v2 rule 5): a lower re-test lowers the start (`drillStart` reads `subW`) only after the learner confirms; rank and ✓ never drop.
- **Offered again** (v2 rule 4): when practice in an area runs ≥ 2 levels away from its placed level, at most once per 30 days; the learner may also test one area or one unit alone (the same engine with a unit filter).
- **What the test feeds:** `subW` (the start engine, SPEC-WARMUP's "no evidence" path), the sub-area gates (`subGatesFrom`), the workout's `L_u` (SPEC-WORKOUT-SUBAREA §4.1), the skill map (hollow), What's next per track.

## 5. Measure

1. **Evidence unit:** one probe take; clean = the item's own verdict at the probe tempo (the one grader; the level's own thresholds, frozen). Per level the clean thresholds are the step's (no new numbers).
2. **Pass rule:** none: a test never passes an item (v2 rule 6); it places. Sessions: the test may span sessions (resumable); a probe of a unit within 2 h of a practice take of the same item is not cold and is marked "warm" in the log (it still counts: the test asks ability, not retention).
3. **Memory vs skill:** probes are generated in new keys / realisations per take (`rankAxes` avoid), so a memorised item cannot fill the test; fresh units are always fresh.
4. **Through the one engine:** the credit path (`creditOf`, also-credits), placement through the existing placedTier rule; no second scorer.
5. **Ready / round / level:** the test places; promotion still needs the frozen evidence and rounds.
6. **Challenge rises:** §3.6; after the test the workout starts at the placed edge (gate + 1 window).

## 6. Adversarial simulation (spec-check §2, gates for build)

Over the real generator and staircase (`fakeCatalogue()` + the real catalogue), 200 synthetic learners per sub-area with a true level θ* and clean probability by the §3.3 curve:
- **Accuracy:** placed within ± 1 of θ* for ≥ 90 %; placed above θ* + 1 for ≤ 2 % (above is worse than below).
- **Takes:** mean ≤ 2.5 own probes per unit, max 4 (+1 borderline), total ≤ `TEST_TAKES_MAX`.
- **Lucky-sloppy** (clean p = 0.3 / 0.5 / 0.7 independent of level): p = 0.3 placed at ≥ L2 at most 0.4 of the time; p = 0.7 placed no higher than a true-L4 learner on average.
- **Memoriser:** n/a by construction (fresh keys / realisations; asserted: no probe repeats within a test).
- **Strong genuine learner** (θ* = 7): reaches L7 within 4 probes per unit (start at L1 → 3 → 5 → 7 path exists for every unit with content).
- **Borderline:** learners at θ* = L ± 0.1 get the 5th probe ≥ 50 % of the time; others ≤ 10 %.

## 7. Sweep tests (content-proof)

| # | Test | Asserts |
|---|---|---|
| 7a | `lt-fixture-move` | a step moved L3 → L5 in `fakeCatalogue` is probed at L5, never at L3, with no code change |
| 7b | `lt-new-step` | a new step at L4 in an existing sub-area is a probe candidate at L4 |
| 7c | `lt-fake-subarea` | a registered fake gating sub-area is tested, gets a placed level, and enters its area's median |
| 7d | `lt-reach` | every (unit × level with content) is reachable by some answer path within the budget; a learner of known ability is placed within ± 1 (the §6 sim) |
| 8 | `lt-generic` | static: no level id, family name, key name or level number literal in `levelTest/*.ts`; strands/units derived from the registry |
| 9 | `lt-engines` | spy: every probe tempo comes from `tempo/` (`levelProbeBpm`), every axis and key from `rankAxes`; no warm-up call (`warmPlan` with `take: 'test'` → none) |
| 7e | `lt-tracks` | a classical-only learner gets no O-jazz unit; a two-track learner's S units are probed once, V units per track |
| 7f | `lt-v2-rules` | start one below known; no silent lowering; hollow Placed; test-only rows and 20 XP |
| 10 | shared fixture | `fakeCatalogue()` shared with SPEC-WORKOUT-SUBAREA tests 1–6 |
| W1 | warm-up sweep | SPEC-WARMUP §5 (the test is the one module with no warm-up) |

## 8. Spec-check (the checklist, answered)

1. Evidence unit and clean: §5.1.
2. Pass rule: none (places only); sessions for cold marking, never days.
3. Memory vs skill: §5.3.
4. One engine: §5.4.
5. Ready / round / level: §5.5; retry: re-test ≤ once per 30 days unless the learner starts it.
6. Challenge rises: §3.6, §5.6.
7. Courses: keys (full: two tracks), guitar and bass (areas as units until their sub-area tables; their strands' content maps through `STEP_SUB`-like rows of their registries), drums (same engine, its areas as units), voice (stays on `voiceLevelTest.ts` until its registry rows exist; open Q4), ear (SPEC-PLACEMENT, separate engine: open Q5).
8. Modules: the level test (this), its re-offer from Today / Progress, per-area / per-unit tests from By topic; it feeds the workout, key session, start engine, skill map, What's next.
9. Inputs: §3.7.
10. Beginner day 1: start L1 (or the self-placement), 1–2 probes per unit, about 15–20 takes; the result shows levels and "not reached yet" (never a zero).
11. Returner after 2 weeks / 3 months: the re-test starts one below known; forgetting shows as a lower posterior, lowering only after confirmation.
12. Strong player placed high: climbs L1 → 3 → 5 → 7 in 4 probes; the challenge take finds a higher ceiling; units starting at L5+ (chord melody, odd meters) join as soon as their area shows L4+.
13. Teacher view: sees the placed levels (hollow) and the probe list per unit; may suggest a re-test.
14. Offline / reload / device switch: the test state (posteriors, probes asked, takes) is saved after every take and resumes on any device (memory never-lose-progress); a reload repeats no probe.
15. Gaming: sandbagging a test only places lower (corrects in days); a lucky clean is a single take against a 78 % curve (§6 gate); retaking the test within 30 days is the learner's choice and lowering needs confirmation.
16. Wrongly held back: a missing content tier snaps to the nearest tier (never blocks); mic learners get "not measured" not low; the bias low is deliberate and corrected by practice.
17. Constants: `PRIOR_SD`, `A`, `CONF`, `BORDER`, `PLACE_P`, `EXTRA_W`, `PROBE_AXES`, `PROBE_SHARE_T`, `TEST_TAKES_MAX` are **guess**; the staircase constants by the §6 sim, the curve (`A`, offset, `PROBE_SHARE_T`) by the calibration accounts (§3.3).
18–19a. Display: the runner screen keeps today's layout (one exercise per screen); new: the probe's parameters as chips (key, tempo, hands, range) with a legend, the unit name ("Technique · Scales") and a progress line by area ("Harmony 2 of 3"). Mockup first (owner rule); then Hebrew + English screenshots at 390 px and 1280 px with the longest unit names and the longest parameter chips; the result screen with "Placed" hollow marks and "not reached yet" text, no zeros.
20. No two layers: §10.
21. Amendments: §11.
22. Owner principles: level-test-rules (on the instrument, changing keys, "Again" starts at once), level-test-decisions (all 6), level-test-v2-after-subareas (all 4), tracks, sessions-not-days, unified-engines, content-registry, no-discouraging-zeros, symbol-legend, exercise-fits-one-screen, pass-rule-freeze (no pass rule touched), only-verified-theory (probes are catalogue steps; no invented content).

Step 0 (`churn.py 7`, 2026-12-18): no constant re-tuned twice. Learner-facing delta: a test that stays correct after every content move and places sub-areas (today: none placed); takes about equal (≤ 35). Cost ≈ 3–4 builder days, ~10 test files (`levelTestPaths`, `levelTestByDifficulty`, `levelTestCoverage` replaced). Safety net: practice corrects a wrong placement (low bias). Structural, owner rule: build.

## 9. Open questions (recommended defaults)

1. **Probe tempo = 0.9 of the level's target (between the start share 0.8 and the pass share 0.95)?** Default: 0.9, because a probe is one cold take with no warm-up (§2.3); refit with the curve (§3.3).
2. **Repertoire not probed by the test?** Default: yes; Repertoire starts from practice; the result screen says so.
3. **The challenge take: one per area, skippable, can only raise?** Default: yes.
4. **Voice:** move `voiceLevelTest.ts` onto this engine once the voice sub-area rows exist? Default: yes, after piano and guitar (course priority order).
5. **Ear (SPEC-PLACEMENT):** keep separate? Default: keep for now; its staircase is already rating-based; align the stop rule later.
6. **Test budget `TEST_TAKES_MAX` 35 per track, resumable across sessions?** Default: yes; a two-track learner's S part is tested once, so about 45 in all.

## 10. What is deleted (no two layers)

- `drills/levelTest.ts`: `StrandId`, `STRAND_TITLE`, every `r(…)` rung and every `places` object (the 301 rungs), `pianoStrands`, `guitarStrands`, `bassStrands`, `drumStrands`, `mergeRungs`, `STYLE_CHECK_RUNGS` / `styleStrand` and the `style` strand (style is gone; SPEC-TRACKS), `TOUCH_FAMILIES` / `MIC_BLIND_FAMILIES` (registry flags), `recordTake` / `nextStep` / `strandTakes` / `STRAND_TAKES` / `startState` (the bracket search), `inSolo` filing (`:301`).
- `testPlacement.ts` family-start mapping (`places` → family levels): results are sub-area levels.
- `levelTestWrite.ts` / `levelTestMigrate.ts` imports of `TRACK_IDS` / `tracksOf` from `styleFocus.ts` → the tracks module.
- `Drills.tsx:4739` `strandsFor` call → `levelTest/run.ts` (unit queue).
- Tests `levelTestPaths`, `levelTestByDifficulty`, `levelTestCoverage` → replaced by §7.
- Kept: the runner UI shell, the v2 result rules, `voiceLevelTest.ts` (until Q4), SPEC-PLACEMENT's Ear test.

## 11. Migration

- **Code:** new folder `src/engine/levelTest/` (`probe.ts`, `stair.ts`, `run.ts`, `result.ts`); `tempo/start.ts` gains `levelProbeBpm`; the registry gains `MIC_BLIND` flags; then delete §10.
- **The 301 rungs:** nothing to carry for piano: every piano rung's level id has a sub-area (`STEP_SUB`) and a content tier, so the generator reaches the same steps. Guitar, bass and drums rungs map through `unitOf` (family → area, the rung's own tier); their per-rung hand-typed keys and `places` are dropped (keys come from the key sets). A one-time check (test 7d) asserts every step a rung used is a probe candidate at its tier; any step that is not (an untagged or KNOWN_EMPTY mismatch) is a registry fix, listed by the check.
- **Stored results:** finished old tests stay as they are (area `placedTier`, family starts read as the start engine's prior) until the next test; a family start converts to a sub-area level as the max over the family's start step's `STEP_SUB` (one function, run on read). An unfinished old test (`StrandState`) restarts on the new engine (no users; the owner's accounts only; memory no-active-users).
- **Specs:** SPEC-LEVEL-TEST v2.14 becomes partly superseded (search, strands, start point, result per family → this spec; the v2 rules and re-test rules stay canonical there); SPEC-TRACKS §5 row "Level test" points here; SPEC-PROGRESS-MODEL (placement inputs are sub-area levels); SPEC-PLACEMENT (unchanged, cross-reference); SPEC-WARMUP §2.7 (no warm-up in a test).
