# Round 20: measurement review of SPEC-HOLISTIC-2 v19 (harness, MEASURE-V19 report, N1L)

**Verdict: NOT CLEAN**

The v19 rule changes are sound and the harness implements them faithfully. The v19 report numbers that I re-ran reproduce exactly. Three things block a clean verdict, and none of them needs a new idea, only a correction:

1. Several §9.1 "validated numbers" do not come from MEASURE-V19-REPORT, although the spec says every number does (S1).
2. HEAD is not the code the report was run on: the real catalogue changed after the report (piano/harmony T2 2 → 4, T3 11 → 15 exercises), and tests/topTiersHarness.test.ts is red on HEAD with no `it.fails`, although §18 step 1 requires the tests to be green (S2, S3).
3. §18 step 1, the build list for H2 step 1, still carries pre-v18 rules: "unplayed due checks above a 20 % skip share" and "merge downgrades out of the record". Both contradict the decided rules. With N1L now adopted (owner, relayed by the coordinator), the spec and the harness need a set of edits, listed in full under "N1L" (S4, S6).

Once these are fixed, I see no measurement reason not to build H2 step 1.

---

## What I checked and ran

- **Read:** SPEC-HOLISTIC-2 v19 (§0 H19/H20, §1.3, §1.4, §1.6, §1.7a, §9.1, §17.4, §18, Appendix A). The v19 harness diff (196308dd: simulate.ts, placement.ts, metrics.ts). itemPass.ts, the readiness and step-down code, tests/measureSim.test.ts (v19 block), tests/topTiersHarness.test.ts, scripts/measure-v19.ts, MEASURE-V19-REPORT. Round 19's findings, to check they are resolved: all five substantive issues and the underspecified items were addressed in v18/v19.
- **Ran:** HEAD = 295b787c (redesign-v2; it now includes two merges after the v19 harness commit). I did not edit anything in the repo. Scratch scripts are under my scratchpad.
  - `measure-v19 --quick --only=5` and `--only=s,cat`. Quick means N/5, so 60 learners per placement row and 8 climbs in S.
  - Section 5 at full n for N1 vs N1L, with offer appropriateness added (a scratch script on the report's set-up).
  - 120 fresh-seed climbs for guitar/harmony and guitar/independence under the v19, v18 and v17 rules.
  - piano/harmony H10 and top-tier checks on the HEAD catalogue.
  - `vitest run tests/measureSim.test.ts tests/topTiersHarness.test.ts`.
- **Reproduced exactly (full n, report seeds):**
  - **N1, fixed-tempo:** correctly placed 1/300 corrected. + 2 placed: 269/300 corrected (89.7 %), first drop day 9.
  - **N1L:** correctly placed 0/300. + 2 placed: 266/300 corrected (88.7 %), first drop day 19.
  - **Section S:** the first 6 runs are identical to the report for all four rule rows.

---

## Substantive issues

### S1. §9.1 quotes v19 numbers that are not in MEASURE-V19-REPORT

The spec says (line 23, line 843): "Every number in §1 and §9.1 comes from docs/MEASURE-V19-REPORT.txt". The report says "All sections come from one run on the final code". Several v19 cells in the §9.1 table do not match that report. In some rows the "v18" figures match the report and only the v19 figures differ, which looks like an intermediate v19 run was quoted.

| §9.1 row | spec (v19) | MEASURE-V19-REPORT (DEFAULT v19) |
|---|---|---|
| Stationary at the v17 points, primary, no gain; gain (p 0.5 / 0.75 / 0.85) | 6.0 / 4.0 / 4.0 %; 2.0 / 2.0 / 0.0 % | 4.0 / 4.0 / 8.0 %; 3.0 / 7.0 / 0.0 % (section 1) |
| Secondary (fresh cell), no gain; gain | 1.0 / 3.0 %; 11.0 / 20.0 % | 2.0 / 2.0 %; 11.0 / 26.0 % |
| Item gain, 300 learners (1x) | p 0.5 5.0 % ± 1.3 (2.5–7.5), pooled 4.3 ± 1.0; p 0.75 2.7 % ± 0.9 (0.8–4.5), pooled 2.5 ± 0.8; secondary 15.7 / 22.7 % | p 0.5 3.0 % ± 1.0 (1.1–4.9), pooled 3.0 ± 0.9; p 0.75 4.3 % ± 1.2 (2.0–6.6), pooled 5.0 ± 1.1; secondary 13.0 / 25.3 %. (The spec's p 0.75 "2.7 % ± 0.9, 0.8–4.5" is the v18 report's value.) |
| Re-promotion after a dip | 70.0 % slumped; 62.9 % back within 120 d (median 79); 97.9 %, p90 35 | 67.0 %; 61.2 % (median 89.5); 97.8 %, p90 52.8 |
| Posterior coverage per row (naive) | 80.9–84.4 % (73.3–77.2 %) | 80.8–86.0 % (73.5–79.0 %) |
| Looks per 90 d (share from reviews) | 75 / 124–125 (88.4–91.8 %) | 75 / 123–124 (85.4–90.2 %) |
| Keyless longest stalls | 24 / 32 / 40 / 16 / 12 | 24 / 32 / 40 / 16 / 16 |

**Impact:** no target flips. Every report value still passes (the worst is 8.0 % at p 0.85, against ≤ 10 %). But the spec's provenance claim is false, and a reviewer cannot tell which run any number came from.

**Fix:** re-transcribe every v19 cell of §9.1 (and §1 / §17.4 where they are quoted) from the report. Better still, re-run the report on HEAD (see S2) and transcribe from that. A mechanical check would prevent a repeat: a tiny script that greps the §9.1 table's numbers against the report.

### S2. The report no longer describes HEAD: the real catalogue changed after the run

MEASURE-V19 section C gives `piano/harmony (fixed-tempo): 6 5 2 11 13 10 14 17 12`. On HEAD, realCatalogues gives `6 5 4 15 13 10 14 17 12`.

**Cause:** the plain ii–V–I rungs `k-cadlib-27/28/29` were added in src/engine/drills/topLadder.ts, and ladderAreas.ts now matches `inv|root`. Both came in through 4979234e (0.147.1), which is merged at a0a753c2 but is not an ancestor of the v19 harness commit 196308dd.

**What still holds on HEAD:**

| piano/harmony on HEAD (60 learners) | v19 report |
|---|---|
| H10 slope 0.838, lag 0.538 (passes H20) | 0.78, lag 0.53 |
| plateau p 0.5 / 0.75: offered 0.453 / 0.448, hopeless 8.9 % / 6.9 % | 0.450 / 0.432; 19.2 % / 11.6 % |
| topTiers set-up: 0 stalls in 30 (worst 30 d); every median transition 13–26 d | passes |

The verdict for piano/harmony does not change, but its numbers do. **Not re-run on HEAD:** the stationary 1r rows, where piano/harmony was the worst area at 13.3 %, and the other piano/harmony rows.

This is not a §1 rule change, so §9.1's "re-run on any change to a §1 rule" did not trigger. But the report claims to score "the real catalogue from the T0–T8 ladders", and those ladders now differ.

**Fix:**
- Re-run `measure-v19` on HEAD before the v19 report is treated as final, at least sections C, T, 1r, 1b and 4r.
- Add to §9.1 (or §18): "any change to `topRungs` / `ladderAreas` re-runs the real-catalogue sections". The real catalogue is the harness's input, not a constant.
- Optionally, add a snapshot test of `perTierCounts(realCatalogues(...))`, so that a ladder edit fails a test and points at the report.

### S3. topTiersHarness is red on HEAD, and the fixed-seed, zero-tolerance bar measures the seed, not the rule

**State:** `vitest run tests/topTiersHarness.test.ts` on HEAD fails 1 of 13: guitar/independence, a 43-day stall, as reported. The test is a plain `it`, not `it.fails`. §18 step 1 says the harness's tests must stay green, with missed targets as `it.fails` with the measured numbers, and §9.1 / §1 make the same point ("its tests … must stay green"). As shipped, the suite is red. measureSim results are in the verification note at the end.

**Is "the 42-day bar is at sampling noise" sound? Half of it.**

- **Medians: sound.** At 120 runs the slowest transitions have medians of 38–41 days, with p90 60–73.
  - A 20-run median then has a standard error of roughly 1.25 · σ/√20 ≈ 5–6 days.
  - So a true median of 40 reads ≥ 42 in roughly a third of 20-run samples.
  - The test cannot separate a rule that is at 40 from one at 44. The spec's own reading of piano/independence T7→T8 and the v18 guitar failures as noise is correct.
  - But "at noise" also means the true values sit 1–4 days under the bar. The target is barely met, not comfortably met, and §9.1 should say so.
- **Stalls: not uniformly noise.** I ran 120 fresh-seed climbs per rule (seed base 20261127 + 9060):

| area | rule | stalls ≥ 42 d | ≥ 35 d | ≥ 30 d | worst |
|---|---|---|---|---|---|
| guitar/independence | v19 | 0 / 120 | 0 | 3 | 34 d |
| guitar/harmony | v19 | 2 / 120 | 4 | 14 | 44 d (at rank none) |
| guitar/harmony | v18 | 1 / 120 | 8 | 30 | 46 d (rank none) |
| guitar/harmony | v17 (harmony as a tempo area) | 1 / 120 | 1 | 2 | 43 d (rank none) |

- **guitar/independence:** the test's failure is a tail draw. Stalls ≥ 35 d were 0 in 120 fresh climbs, so calling it noise is right.
- **guitar/harmony:** this is a systematic tail, not noise.
  - It failed on 3 of the report's 4 seeds under v19 (50 / 42 / 42 d) and on 2 of 4 under v18. It never failed under v17.
  - Its stalls are long and frequent: 12 % of climbs stall ≥ 30 d under v19 and 25 % under v18, against 2 % under v17. Every worst stall is at rank none, the first rise.
  - The v18 fixed-tempo challenge control is the likely cause. guitar/harmony starts at T2 with only 3 + 3 exercises at T2/T3, then jumps to 9 and 19.
  - v19 halved the problem but did not remove it. §9.1's line "longest 37 d, 0 / 20" for guitar/harmony hides this, because 20 climbs rarely catch a 2 % tail.

**Fix:**
1. **The test:** make it statistical and stable, not seed-bound.
   - **Transitions:** the median from ≥ 60 runs (or a bootstrap upper 80 % bound) < 42 for the slow areas, or a bar of mean < 45 at 120 runs.
   - **Stalls:** a rate bar, for example ≤ 1 stall ≥ 42 d in 120 climbs per area. Report the ≥ 35-day tail as an early warning.
   - Pin it to several seeds (pooled), not one. If the run time is too long for CI, run only the 3–4 slowest areas at the larger n and keep the rest at 30.
   - Until then, mark the failing case `it.fails` with its numbers, so the suite is green as §18 requires.
2. **The spec:** split the §9.1 note. Medians at the bar are noise. guitar/harmony's first-rise tail is a known soft spot to fix, most likely in the fixed-tempo control while rank is none at a thin first tier.
3. **The harness:** report the per-area ≥ 30 / ≥ 35-day stall counts, so a fat tail is visible before it crosses 42.

### S4. §18 step 1 (the build list for H2 step 1) contradicts the decided rules

- **Line 1307:** "unplayed due checks above a **20 %** skip share". H19 set it to 10 %.
- **Line 1307:** "merge downgrades **out of the record**". v18 #5 (and §1.4/§1.6 line 186, §9.1 line 296) make a merge downgrade a warm-first skip, a miss that stays in the record. A builder who follows the step list reintroduces the round 19 #4 optional-stopping hole.
- **Line 186 (§1.6):** "the 20 % skip share of §1.7 step 6 applies only to due checks that go unplayed". Make it 10 % (H19), or drop the number and refer to §1.7 step 6.
- **v17–v19 rules are missing from step 1:** W1 (H18); the alpha-spending correction; the sticky, once-at-the-skip gate; a never-opened planned area that offers its checks; per-exercise coldness with "the cold check first, the working cell after"; the fixed-tempo challenge point; H20; and now N1L.
  - The catch-all "the harness is the reference implementation" partly covers this.
  - But step 1 is an explicit checklist, and it now lists stale versions of two of these rules.

**Fix:** add a v17–v19 bullet to §18 step 1, as v16 has one, and correct the two stale phrases. Appendix A history rows (lines 1782, 1794) can stay as history.

### S5. The N1L rationale in §17.4 is wrong about why the wait is safe; the real cost is measurable and modest

§17.4 (line 1209) says the extra ~10 days are acceptable because "the item stays appropriate meanwhile through the struggle step-down (§1.7a)". It does not:

- While placed, both step-downs are floored at `placedTier`. In simulate.ts, `strFloor() = max(placedTier, cf ?? rankHW)`.
- In the spec, §1.7a says the "content edge … never below max(`placedTier`, current form)", and the fixed-tempo step-down says "at or above current form".
- So an over-placed learner's offers cannot step below the very tier the correction is waiting to drop.

I measured the real cost on the report's set-up (fixed-tempo synthetic, true T1 at p 0.75, rate 0, 300 learners, seed + 70, the first 40 days):

| placed + 2 | N1 | N1L |
|---|---|---|
| corrected (180 d) | 89.7 % | 88.7 % |
| median first drop | day 9 | day 19 |
| practice days before the first drop, per learner | 9.4 | 13.1 |
| hopeless practice days (offered p < 0.3) before the drop, per learner | 3.9 | 5.3 |
| hopeless share of all practice days, days 0–39 | 21.6 % | 26.3 % |
| mean offered p, days 0–39 | 0.40 | 0.38 |

For improving learners (rate 0.05, 150 learners) the result is similar: 3.8 → 5.2 hopeless days before the drop.

**So the price of N1L is about 1.4 extra hopeless practice days per + 2 over-placed learner, plus ~4 more practice days at too hard a tier.** The appropriateness bar (≤ 35 % hopeless days) is not broken in this window. For correctly placed learners nothing changes (1.1 % hopeless share under both).

**Fix:** replace the rationale sentence with these numbers. Keep the floor at `placedTier`: a step-down below it would do the correction's job without the correction's evidence rule.

### S6. N1L is now the owner's decision: everything that must change

The coordinator relays that on 2026-11-29 the owner approved N1L (≥ 24 attempts on ≥ 8 offered days, clean share < 30 %) as the N1 rule. I can't see that decision recorded in the repo yet: the spec still lists N1L as an open question. I reviewed as if N1L were the default. Every spot that must change:

**Spec (docs/SPEC-HOLISTIC-2.md)**

1. §0 version line (line 23): "**new owner question** (§17.4)" → decided. Add an H21 row to the decisions table (after H20, line 50): "Non-tempo placement correction N1L: ≥ 24 cold attempts on ≥ 8 offered days, clean share < 30 % (owner 2026-11-29, §17.4 v19 q1)".
2. §0 line 54 (harness decisions): "the non-tempo placement correction is rule N1 (§1.3)". Add "→ N1L since v20 (H21)" in the "Entered in v20" sentence.
3. §1.3 line 103: the rule text "(rule N1) … ≥ 12 cold attempts on ≥ 4 offered days" → N1L, ≥ 24 on ≥ 8. Keep "all cells at `placedTier`", "first cold takes of the day", "count restarts at each drop".
4. §1.3 line 106 (harness case): restate as 1 of 2400 under N1L, with + 2 corrected 88.7–90.3 % and the first drop on day 19. Add the cost from S5. Keep N1's 6/2400 as history.
5. §1.4 line 136: "nothing the guard, … readiness or N1 reads". "N1" can stay as the rule's family name, or become "the placement correction". Pick one name and use it everywhere.
6. §9.1 rows, lines 875–877:
   - "Correctly placed learner corrected (tempo; fixed-tempo N1)" → N1L: 0.0 % on the report seed, 1 / 2400.
   - "Over-placed by + 2 corrected": 88.7 % / 90.3 % (day 19); + 1 7.3 %; reading area 0 / 300 and + 2 80.3 %.
   - The "N1 candidates and option" row becomes history: N1 6/2400, placedFloor 11/2400, n1Unstepped 11/2400.
7. §9.1 notes, line 888: rewrite as "decided: N1L". §9.1 soft spots, line 896: remove the N1 base-rate item, or replace it with "N1L's later first drop (day 19), ~1.4 extra hopeless days per over-placed learner".
8. §9.1 required-case wording (line 840, "a correctly placed learner is never corrected"): fine under N1L at 1/2400, but say "within what 2400 learners can show".
9. §17.4 (lines 1201–1209): move the question to "Decided by the owner, 2026-11-29: option B (H21)". Fix the rationale (S5).
10. §18 step 1, line 1304: "non-tempo areas: rule N1, ≥ 12 attempts on ≥ 4 offered days" → N1L, ≥ 24 on ≥ 8.
11. §9.1 line 825: the variant list "the N1 option `N1L`" becomes "N1 (as decided in H9) selectable as `nonTempoMode: 'N1'`".
12. Appendix A: a new "v20" table with H21. Line 1760 ("Harness (N1)") stays as history.
13. If H20's text is touched in the same pass, fix S7 too.

**Harness**

1. src/engine/measure/sim/placement.ts:
   - `DEFAULT_NON_TEMPO = 'N1L'`, and update its doc comment (2026-11-27 rationale → H21).
   - The header comment line "N1L (v19 option, owner question, NOT the default)".
   - Add `'N1L'` to `NON_TEMPO_MODES`; it is missing even as an option today.
   - `PlacementState.count` doc is fine.
2. src/engine/measure/sim/simulate.ts:333 (`nonTempoMode` doc, "default DEFAULT_NON_TEMPO") and readingSim.ts:78/132: no code change needed, because both fall through to `DEFAULT_NON_TEMPO`. Check that nothing passes `'N1'` explicitly. The measure script's section 5 does pass `mode`; see item 4.
3. src/engine/measure/sim/metrics.ts `placementRun`: no change. The default follows `DEFAULT_NON_TEMPO`.
4. scripts/measure-v19.ts section 5 (lines 471–497): in a new measure-v20, label N1L as the default and keep `mode: 'N1'` as the "v19 rule" comparison row. Header text: "N1L placement option for the owner" → default.
5. tests/measureSim.test.ts:
   - Lines 554–558: the `it.fails('N1 over all cells … never corrects a correctly placed learner')` becomes a passing `it` under the default. The report seed gives 0/300 under N1L. Add one more seed if a stronger guard is wanted.
   - Lines 982–984: rename to "N1L (default, H21)". Pin `DEFAULT_NON_TEMPO === 'N1L'` with the other v19/v20 defaults (lines 972–980).
   - Lines 164–171: add a unit case for N1L beside the N1 cases, for example 23 misses on 8 days does not fire, 24 does, and 24 attempts on 7 days does not.
   - Any test that asserts + 2 correction ≥ a bar on the reading area: check it against 80.3 %, down from 86 %.
6. The run report: a new MEASURE-V20 (or a v19 re-run on HEAD, S2), with section 5 under the new default.
7. The app (H2 step 1, when built): the placement correction implements N1L. "Offered day" = a day with ≥ 1 first-cold attempt at `placedTier`, which the harness already uses (`nonTempoPlacementDay` ignores days without attempts).

### S7 (small but binding wording). H20's scope lost the "≥ 10 exercises per tier" qualifier

The option the owner chose (§17.4, line 1225) reads "B. For real fixed-tempo areas **with ≥ 10 exercises per tier**: lag ± 0.6 and slope ≥ 0.55". H20 (line 50), §1.7a (line 361) and §9.1 drop the qualifier, and the harness (`h10Ok`) applies it to every real fixed-tempo area.

Read literally, the qualifier would cover neither harmony area: piano/harmony has 6 5 2|4 … and guitar/harmony 0 0 3 3 9 …. The dropped wording is probably what was meant, but a decision text and its rule must agree. **Fix:** state in H20 that the band applies to real fixed-tempo areas as scored, and say that the "≥ 10 per tier" phrase in option B meant the crowded upper tiers. Or ask the owner in one line.

---

## The v19 changes: is the harness faithful? (yes, with one undocumented choice)

- **Warm visits after an exercise has sounded (`warmAfterCold`).**
  - A cell whose exercise is busy and that has no due check (`checkDue`: probe band, `tracker.due`, not checked today) gets warm takes only. There is no cold take, no staircase trial, no counting check, no probeLog entry, no `logTierCold` and no frontier record. The cell keeps `lastSound` and `soundEx`.
  - Readiness (`ready`) reads only `probeLog` and the cold-trial threshold, so warm visits cannot feed it, as §1.4 says.
  - The N1 history needs ≥ 1 attempt (`nonTempoPlacementDay` returns early on an empty day), so the `offeredPlaced = true` set by a warm visit cannot add an N1 day.
  - A warm visit can complete the warm half of a pass whose cold half is already met. That is correct: the warm half is warm by definition.
  - **Same-day leak, checked and closed:** a warm visit cannot be followed by a counting check the same day. A cell without a first target cannot become due the same day (later-day rule), and a cell checked today has `lastColdDay === day`.
- **Warm first visits of new cells.** `busyIds` no longer blocks an exercise sounded by a review or look. The new cell's first visit then routes to the warm path, because `checkDue` is false for a cell with no first target. Its first cold take comes another hour or day. This matches §1.4. With `freshProbe` (not a default), such a cell skips its fresh probe; harmless.
- **Per-exercise coldness.** The cold path still times coldness per cell (`now - c.lastSound`), but every cold take is gated by `exBusy`. The sibling-transfer rows in section E are identical for t = 0 / 0.5 / 1, which confirms structurally that sibling warmth never reaches a counted take.
- **Not counted as H10 records: an undocumented metric choice.** §1.7a defines H10 over "offered" takes. A warm visit is an offered working visit, often at a new cell's start tempo, so it would lower the measured offer.
  - Excluding it is defensible (the cold take is the challenge offered), but the spec does not say so.
  - **Fix:** one sentence in §1.7a / §9.1: "warm-only visits (§1.4) are not H10 records".
  - Optionally, report the slope with them included once, to show the exclusion does not carry the 0.71 synthetic-tempo pass. The look-first variant shows how close that slope sits to the bar.
- **Ordering.** Warm-only cells are appended after the cold candidates, and due-check cells sort first (`firstTargetAt !== null`). So "the cold check first" holds within the block.
- **N1L code:** `n >= 24 && days >= 8 && share < 0.3` matches the stated rule.
- **The look-first, placedFloor and n1Unstepped candidates** are opt-in and default off. They are pinned in tests.

---

## §9.1 targets

- **Met per the report (and reproduced where I re-ran):**
  - Primary worst point 7.0 % / 4.5 % (≤ 10 %).
  - Real-area honesty 4.9 %. Day pickers within noise of honest.
  - H10 synthetic.
  - Real harmony under H20: piano/harmony 0.838 / 0.538 on HEAD; guitar/harmony 0.60 / 0.42. Real-harmony appropriateness.
  - Coverage ≥ 80 %, wrong demotion 0, keyless and 1-key climbs, the 1-exercise-tier synthetic (0/40), the rank-gaming guard.
- **Not met at the report's sample (soft spots, correctly listed):**
  - piano/arpeggios H10 0.65 at 60 learners (0.711 at 180).
  - The topTiers bar (S3).
  - The correctly-placed N1 case, which N1L resolves.
- **Not met and mislabelled as noise:** guitar/harmony's first-rise stall tail (S3).

---

## Loopholes and stalled honest learners

- **Day-picking.** Under the 10 % gate every picker the app can see ends at or below honest, on median and p90 rank. The largest primary excess is 2.5 points (< 1.2 SE).
  - **Residual:** the whole-app absentee (19.5 % at p 0.85) is the stated limitation, and it needs foreknowledge of a bad day.
  - **Residual:** a learner who skips just under 10 % of due checks when a take "feels bad" (senseSkipQ 5–9 %) measures 2.5–6.5 % against honest 1.5–7.5 %. Acceptable.
- **Sibling transfer.** Closed (section E identical across t).
- **Warm-first.** Always a miss (H15). Warm-first on every bad day lowers rank (median none/T2/T2). No gain.
- **Skipping.** Covered by the sticky gate. No new hole from warm visits, because they are planner-driven and touch nothing cold.
- **Honest learners stalled:**
  - **(a) Honest early stoppers and area-skippers** (20 % of days) pay p90 199–214 days per tier under 10 %, against 111–140 under 20 %. In practice they are stalled. The owner accepted this cost (it matches the 196 / 224 shown at decision time), so it is not a defect.
    - **Note for the build:** the bar-to-next reasons must say plainly that unplayed due checks are counting as misses because the skip share is above 10 %. The planner must keep due cold checks at the very front of each area's block (§1.4), or these learners will read the app as broken.
  - **(b) guitar/harmony's first rise** (S3): about 2 % of honest climbs stall ≥ 42 days at rank none, and 12 % ≥ 30 days.
  - **(c) Over-placed fixed-tempo learners under N1L** spend about 4 more practice days on a too-hard tier (S5).

---

## N1L recommendation

**Adopt N1L (agree with the owner's decision), with the rationale corrected, and measure one refinement.**

- **The benefit is real.**
  - Wrong corrections of correctly placed learners fall from 6/2400 to 1/2400. This is a paired comparison on the same seeds, with at most 7 discordant learners: a one-sided sign test gives p ≈ 0.03–0.06, depending on whether N1L's one case is among N1's six.
  - The direction is also what theory predicts. N1's 12 attempts on 4 days are heavily clustered by day and cell, so the effective n is far below 12.
  - A wrong correction lowers a correctly placed learner's entry by a tier, and only rank-climbing undoes it. That is a credibility cost at the moment the app is judging placement.
- **The price is modest and now quantified** (S5).
  - + 2 learners are still corrected about as often (88.7–90.3 % against 89.7–92.0 %).
  - The first drop comes on day 19 instead of day 9, at about 1.4 extra hopeless practice days per over-placed learner. The appropriateness target is not breached in the window.
  - The drop in + 1 corrections (12.0 % → 7.3 %) is not a loss. A + 1 placement is within the working edge, and correcting it is mostly noise.
  - The reading area's + 2 correction falls from 86.0 % to 80.3 %. That is the one real loss worth watching.
- **Refinement to measure, not to block on: a fast path.** Fire early when the evidence is overwhelming: N1L, or ≥ 12 attempts on ≥ 4 days with a clean share ≤ 10–15 %.
  - A + 2 learner at a true p near 0.2 often hits that early. A correctly placed learner at p 0.75 almost never does, even with day and cell clustering.
  - This would recover most of the day-9 first drop for badly over-placed learners at near-N1L false-correction rates.
  - Measure it at 2400 / 2 × 300 on the section 5 seeds before adopting. It is a harness decision, not a new owner question, unless it moves the correctly-placed count.

---

## Is the spec internally consistent and ready for H2 step 1?

**Not yet. Ready after these fixes:**

1. S1: re-transcribe §9.1 from the report.
2. S2: re-run the real-catalogue sections on HEAD, and transcribe from that run.
3. S3: make topTiers green, with `it.fails` now and a statistical bar next. Relabel guitar/harmony as a known soft spot, not noise.
4. S4: update the §18 step 1 list (10 % gate, merge downgrades as misses, the v17–v19 rules).
5. S6: enter N1L (H21) in the spec and the harness.
6. S5 and S7: wording fixes.

None of these changes a measurement rule other than N1 → N1L, which is the owner's decision. The rules themselves (V1, H8 + guard W1 + alpha spending, the sticky 10 % gate, per-exercise coldness with the cold check first, the fixed-tempo challenge point, H10 with the opening rule) are coherent and implemented as specified.

---

## Minor notes

- **`NON_TEMPO_MODES` omits `'N1L'`** (placement.ts). Iterating code (variant sweeps) silently skips it.
- **Stale comments:**
  - The test file header at tests/topTiersHarness.test.ts says "v16 defaults (the tier guard at P >= 0.9)". The describe block still reads "top tiers on the v16 harness".
  - placement.ts `DEFAULT_NON_TEMPO`'s doc ("0 / 800") predates the 2400-learner result.
- **piano/arpeggios 60 vs 180.** The 180-learner run at seed + 90 includes the 60-learner subset (same seeds via `childSeed`), so the two are not independent estimates. Treat 0.711 as "≈ 0.70 ± 0.02", not as a pass that overrides the 60-learner fail. Either score H10 at 180 learners by default, or adopt a "≥ 0.7 − 1 SE" bar explicitly.
- **The synthetic tempo H10 slope** passes at 0.71 (60) and 0.730 (180), with little margin. Together with the plateau-share harness bar (19 % at 60 learners, `it.fails`), the tempo planner sits close to its bars. Worth a look when the warm-visit H10 exclusion is documented (see "The v19 changes").
- **§9.1 "longest 37 d" for guitar/harmony** in 1b comes from 20 climbs. Report the ≥ 30-day count per area (see S3).
- **The quick section S run reproduces the report's first 6 runs exactly** for all four rows, a good sign that the harness is deterministic across machines.
- **`placementRun` mixes rates.** It defaults to rate 0.05 (improving) unless the caller passes `rate: 0`. Section 5's fixed-tempo rows pass 0, the tempo rows do not. Fine, but say "stationary" vs "improving" in the report labels.

## Verification note

- `vitest run tests/measureSim.test.ts tests/topTiersHarness.test.ts` on HEAD 295b787c: 126 tests: 122 passed, 3 expected fail (`it.fails`), 1 failed. The failure is topTiersHarness guitar/independence ("stalls: expected 1 to be 0"). measureSim.test.ts is fully green on HEAD.
- My runs did not write tracked files. docs/key-session-trace.txt and tsconfig.tsbuildinfo show as modified, with timestamps of 13:26. They are written by tests/keySession2.sim.test.ts and by `tsc -b`, which I did not run, so something else wrote them. I left them alone.
