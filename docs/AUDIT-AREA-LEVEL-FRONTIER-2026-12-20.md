# Audit: area level = min, and the frontier (2026-12-20)

Read-only. No src edited. Scratch tests were run, then removed (copies are in the session scratchpad, not in the repo).
The owner's DB rows were read via `.claude/tools/db-query.py`; no ids were printed.

## 0. The brief's premise needs one correction

**Today's area level is not a median over sub-areas.** What the code does:

- `progressView.ts:604` ranks the area from its pooled exercises (`axisRank.ts` `tierTest`: at least min(3, available) exercises and min(2) keys at tier t).
- `progressView.ts:605-611` (`keyGatedReady`, `practice/keyState.ts:357`) then requires one pass in every key of the level's key set in each key-based gating sub-area. That is already a partial min, but only for key-based sub-areas. Touch and Time are `free` (no keys), so it does not hold them back.
- A promotion round (`progressView.ts:~620-640`) and the sticky high-water (`progressModel.ts:90` `areaShown`: max(shownHW, rank)) finish it.
- The per-sub-area level `subLevelsOf` (`progressView.ts:492-502`, `subCore`) is a plain unpromoted rank: no key coverage, no round, no high-water. It feeds `row.subs` and the gates only.

**The medians are all in the level test:**

| Where | What |
|---|---|
| `levelTest/result.ts:19` | `lowerMedian` = the area's placed level (via `unitsRun` in `write.ts:25`, `testPlacement.areaResult` `:157`, `levelTestWrite.ts:118` writes `placedTier`) |
| `levelTest/run.ts:233,253,472` | medians for reach, seed and passive baseline |
| `levelTest/run.ts:245` | `courseEstimate` |

So "swap median to min" has two separate meanings:

1. The placed area level, which is a one-line change.
2. The practised area level, which needs a per-sub-area condition inside the tier test. A min over `subLevel` is wrong, because it ignores key coverage and rounds, and it can fall.

## A. Gate audit (what reads an area, course or core level)

Key: **S** = must switch to the sub-area or step level. **K** = keep. **W** = would hold back a strong sub-area if the area level drops.

| # | file:line | What it gates | Verdict |
|---|---|---|---|
| 1 | `ui/dailyPlan.ts:207-225` (`daLearner`), `ui/dailyPlan.ts:376` (`tier`), `ui/todayTech.ts:54,88-92` (`coreTier`, `matrixTierOf`) | **The daily plan's offer ceiling for EVERY area and sub-area** is `areas[id].ceiling = opts.tier`. That is the core scales and arpeggios tier, else `priorTier`. `canOffer` (`offer/gate.ts:230-231`) refuses any item with tier above it. It is a course-level gate, not an area or sub-area one. | **S, W** (the biggest finding). It over-serves weak sub-areas up to L+2 and never serves a strong sub-area above the core tier. |
| 2 | `ui/todayTech.ts:103-111` (`priorTier`); `todayTech.ts:96` (`pianoGatesOf`); `ui/courseProgress.ts:142-170` (`keySubGates(items, placed=priorTier)`) | The fallback gate of every sub-area with no own level. `priorTier` is capped at 4: self-report "well" = 4, test start scales ≥ 8 = 4, any start > 1 = 2. The real per-area or per-unit placement is never read here. | **S, W**. A learner placed at L5 or L6 gets gate 4. |
| 3 | `practice/subGate.ts:114-126` (`subGatesFrom`) | Gate = own sub level, else `max(area−1, placed)`. Rule 4 already holds for evidenced sub-areas (own level wins). It does not hold for a placed-only sub-area (own = null). | **S**: add a per-sub placed level. The `area−1` term drops under min, but only matters when there is no own level. |
| 4 | `ui/Drills.tsx:1921` | Second copy of the same fallback: `gates?.[sub] ?? max(0, areaLevel−1)`. | **S**. Delete it and read `keySubGates` (one layer). |
| 5 | `ui/TopicTree.tsx:430,508` | Marks gate and "now" = area level (+1) when `subMarks` is absent (non-piano). Display. | K for display. |
| 6 | `practice/subGate.ts:94-107` (`subWindow`, `GATE_STRETCH` 1, `GATE_REVIEW` 2); `drills/keyIndex.ts:1130` | Key-session windows read the sub gate (already per sub). `keyLearner` has `areas: {}`, so no ceiling. | K |
| 7 | `drills/coach.ts:430` (`subW`) | Reads `subGatesFrom`. | K |
| 8 | `ui/dailyPlan.ts:422` | Time and Touch doses are owed only from area level ≥ 3. | **S, W**. Under min, Touch and Time drop (sim: 3 → 2) and the doses switch off. Read the dose's host sub-areas. |
| 9 | `engine/pathLadder.ts:173` (`byLevel`) | A step shows ✓ (closed, durable tick, source `level`) when area level ≥ step tier. | **S, W**. Use the step's sub-area level (`STEP_SUB`). Existing ticks are durable. |
| 10 | `engine/improvEvidence.ts:276` (`studioLevelOf`), `engine/workout2.ts:753` | Studio level = improv area level + 1. | **S, W** (min of Vocabulary and Lines). |
| 11 | `engine/tunes/roles.ts:78-80` (`takeCardLevel`), `ui/App.tsx:3434` | A tune take's credited level is clamped to min(level, improv `areaLevel`). | **S, W**. Use the role's sub-area level. |
| 12 | `engine/offer/gate.ts:101,106` (`areaCeiling`, `offerAreaOf`) | The documented ceiling max(level, HW, ready, placed−1)+1. **Not called outside `tests/areaMeasure.test.ts`**: a dormant path (OG-2b). | Delete or build per sub. No two layers. |
| 13 | `offer/graph.ts:158,299` (`PREREQ_EDGES`, `edgeMet`) | No edge reads an area level ("level-covered is not built"). Consumers: `practice/unconfirmedOf.ts:43`, `testUnits.ts:233` (`testEdges`). | K. Prerequisites are already step-based. |
| 14 | `ui/dailyPlan.ts:557,589,689,778` | Ear `known = areaTier ≥ e.t`. Ear areas have no sub-areas. | K |
| 15 | `engine/contentTier.ts` | Static tier per step. No learner read. | K |
| 16 | `levelTest/run.ts:196,293-297` (`startOf`), `ui/Drills.tsx:5341-5342` | Test start = `known(unit) ?? knownArea(area)`, minus 1. **`known: () => null`, `knownArea` = `placedT` only.** The unit's own practice level and the freshness are never read. | **S** (rule 3) |
| 17 | `levelTest/run.ts:251-255` (`inReach`), `:472` | Reach and passive baseline use the median of siblings. | K as an estimate. |
| 18 | `levelTest/run.ts:393-413` (`applyAgreement`, `AREA_AGREE` 2) | Skipped units are placed `agreed` at the sibling level with no own evidence. | **S** (rule 2) |
| 19 | `progressModel.ts:144,202` (`majorityLevel`, `courseLevel`) | Course level = strict majority of counted area levels. | K, but it moves (see B). |
| 20 | Badges, leagues, XP: `levelUpsFor` and `levelUpBonus` (`progressModel.ts`, `axisWrite.ts`), `course_levels` (`courseSocial.ts`, `teacherView.ts`) | Rewards on `shownHW` rises, once per area and level. Social display. No content gate. | K (display). |

Notes:

- **The sticky high-water means the min rule cannot lower an existing learner's shown area level.** `areaShown` takes max(shownHW, derived). The owner decided that earned ranks never drop, so min only slows future rises. Nothing needs migrating.
- Cross-area prerequisites do not read area levels. The only readers that gate content by area level are #1, #8, #9, #10 and #11, plus the fallbacks #2 to #4.

## B. Min-rule simulation (real progressView, rule swapped in a scratch copy)

**Owner's real data** (one account, 123 item rows, 18 `ax:` rows, read from the DB):

- Every area level displays null: course "First steps", no placed record, no shown HW.
- Only Technique is "started", and its sub-areas read Scales 3 and the rest null.
- Median to min changes no displayed level.
- A naive min over `subLevel` that ignores unmeasured sub-areas would show Technique 3. The real gate refuses it, because key coverage, the round and the other sub-areas are missing. That is why min must live inside the tier test, not over `subLevel`.

**Earned learners** (real catalogue items passed in 12 keys). "Today" is the pooled-ready tier. "Min" is the largest L where every sub-area required at L has own level ≥ L, with a null sub counting as unmet.

| Learner | Today (pooled) | Min | Course (majority of N = 10) |
|---|---|---|---|
| Balanced at 3 to 4 | Technique 2, all others 3 | all 3 (Technique 3 only because `subLevel` lacks key coverage) | 3 → 3 |
| One sub-area neglected (Connect, no passes) | **Harmony 1** (key coverage already holds it) | Harmony none or 1 | no change. Today's rule is already a min for key-based sub-areas. |
| Harmony strong (Build 6), Dynamics 2, Pulse and Subdivision 2, Vocabulary 2 | Touch 3, Time 3, Improv 3 | **Touch 2, Time 2, Improv 2** | **3 → 2** (4 of 10 areas at ≥ 3 is below the 6 needed) |

So min changes the **free-key sub-areas (Touch, Time) and Improv**, where today's pooled rule lets one strong sub-area carry the area. For key-based sub-areas the D1 key gate already acts as a min.

**Placed by the real test** (real engine, 12 seeds per profile, area level by the test's lower median vs min over own-evidence units):

| Profile | Area rows moved | Mean drop on moved rows | Max drop | Course mean (median → min) | Runs where the course drops |
|---|---|---|---|---|---|
| Balanced, true level 4 | 8 % | −1.0 | −1 | 4.00 → 3.92 | 1 of 12 |
| Balanced, true level 2 | 9 % | −1.2 | −2 | 2.08 → 1.92 | 2 of 12 |
| One sub-area at 1, rest 5 | 15 % | −1.2 | −2 | 4.92 → 4.58 | 4 of 12 |
| Two sub-areas at 1, rest 5 | 10 % | −1.6 | −4 | 4.75 → 4.25 | 5 of 12 |

Units placed by agreement with no own evidence make up **10 to 14 %** of placed units. Rule 2 turns these into "Not yet checked".

**Open question for the owner.** Rule 2 puts an unprobed sub-area outside the area level. A practised-but-neglected sub-area also has no level, so it would also fall outside. Then neglect never holds the area back. The sim above counts a null required sub-area as unmet (variant A). Excluding nulls (variant B) gives the same numbers for the earned cases listed, but would not stop a learner skipping a whole sub-area. Decide: unmet or outside.

## C. Frontier re-measure (real records)

**What was built:**

- **Placed L3 and placed L5.** The real engine (`levelTest/run.ts` `simulate`) ran a whole-course piano test for a learner with true level 3 or 5 in every unit. `unitsRun` and `levelTestWrite.levelTestRows` wrote the real rows: `placedTier` per area, `starts`, `marks`, `placedlv`.
  - Placed unit levels came out at 2 to 4 for theta 3, and 4 to 6 for theta 5.
  - 3 and 1 of 24 units were placed by agreement.
  - No practice items, as at the end of a test.
- **Earned L3.** Real catalogue items (`pmFixtures.passItems`) for every step with tier ≤ 3 in every gating sub-area, in all 12 keys.
- **Sub at L5 in area L3.** Same, with Connect earned to 5.

**Caveat on both earned learners.** Area levels were set by stored `shownHW` of 3, which is what a passed round writes, not by replaying a round. The placed learners do not include the test's own take items (the real flow also stores them via `applyDrillTake test:true`, `Drills.tsx:5447`).

**Method.** 5 consecutive `daPlan` days at T = 45. Each served rung cell is compared with the learner's level L in that cell's sub-area. The key-session candidate pool (`keyMatrix` with the real `gates`) is measured separately.

| Learner | Core tier and gates | Plan cells | Below L | At L | At L+1 or above | Key-session pool (below / at / above) |
|---|---|---|---|---|---|---|
| Placed L3 | tier 4, every gate 4 | 55 | 15 (27 %) | 15 (27 %) | **25 (45 %), weak sub-areas reach L+2** | 30 / 18 / 52 % |
| Placed L5 | tier 4, every gate 4 | 35 | **30 (86 %)** | 5 (14 %) | 0 | **74 / 20 / 6 %** |
| Earned L3 | tier 3, gates 2 to 3 | 55 + 40 lick cells with no tier | **50 (91 %)** | 0 | 5 (9 %) | 5 / 0 / **94 %** |
| Sub-area at L5 in area 3 | tier 3, Connect gate 5 | 55 + 40 lick cells | 50 (91 %) | 0 | 5 | pool has Connect up to 6; **0 Connect cells served in 5 days** |

**Paths that serve below the frontier:**

1. **Closed-review-due** (`dailyAllocation.ts:344-347`, `cellPool`: a closed cell is eligible when its review is due). That is all 50 below-L cells for earned L3. Review cells have zero need and still outranked 408 open L+1 matrix cells, which the daily ceiling refuses (see 3).
2. **Placed known filler** (`dailyAllocation.ts:400,420`) and confirmation takes (cap `CONFIRM_TAKE_MINUTES`). 10 of 55 cells for placed L3, 10 of 35 for placed L5.
3. **Daily ceiling = core tier** (`dailyPlan.ts:225`, finding A1). This is inferred from the code path and consistent with the numbers; it was not separately instrumented.
4. **Fallback gate 4** (`priorTier`, A2). This is what makes 86 % of placed-L5 takes land below L. It is the stub-gate-4 behaviour the earlier pass hit, here shown for a real record: placed L3 and placed L5 both get gate 4, so the real placement never reaches the gates.
5. **Review window** (`subGate.ts` `GATE_REVIEW` = 2) is why the key-session pool has 30 % below L even when working. Intentional, but uncapped.
6. **Not measured:** doses (time and touch, `doseLevelsOf`), the sight dose, the fresh slot (reading and by-ear), and the Repertoire picker (`workoutPick.ts`, which reads `pieceShelf`).

## D. Fix outline

1. **Area-level switch (practised).** Do not min `subLevel`.
   - Add a `subs` condition beside `parts` in `axisRank.ts`: `TierChecks.subs = { of(exerciseId), requiredAt(t) }`, evaluated in `tierTest` (`:196-307`) next to the `need`/`have` test (`:224`, `:307`). Ready(t) then needs each required sub-area's own need and keys, so `keyGatedReady`, rounds and the high-water compose unchanged.
   - Wire it at `progressView.ts:604` from `SUB_AREAS` / `firstLevelOf` / `aheadOf` (`subAreas.ts:474-496`) and `subInTrack`.
   - `progressModel.ts:144` (course majority) stays.
   - Placed area level: `levelTest/result.ts:19` `lowerMedian` → min over own-evidence units. `testPlacement.ts:157` follows.
2. **Gates to sub-area or step level.**
   - `dailyPlan.ts:207-225`: replace `ceiling: opts.tier` per area with a per-sub ceiling = gate(sub) + `GATE_STRETCH`, from the `gates` already built at `dailyPlan.ts:379`. Guitar and bass keep the tier.
   - `todayTech.ts:96-111` and `courseProgress.ts:142-170`: drop `priorTier`'s cap 4 as the fallback.
   - `subGate.ts:114-126`: add a placed-sub level (see 6).
   - `Drills.tsx:1921`: delete the duplicate fallback.
   - `dailyPlan.ts:422`, `pathLadder.ts:173`, `improvEvidence.ts:276` + `workout2.ts:753`, `tunes/roles.ts:78-80`: read the host sub-area level.
   - `offer/gate.ts:101,106`: delete (dormant) or build per sub.
3. **Level term and L+1 tilt.**
   - Add `lvl` (cell tier − sub gate) to `CandCell` (`dailyAllocation.ts:~300`).
   - In `pickCells` (`:371-398`), give the frontier cell (tier = gate + 1) a need bonus and cap closed-due reviews (≤ one third of a block's minutes while open frontier cells exist).
   - In `cellUnits` (`:357-368`), mark units with an open frontier cell so `pickUnits` weights them.
   - `cellPool` (`:344`) keeps the eligibility rule, with the cap above.
4. **Confirm by a harder step.** Keep `unconfirmedOf.ts` covers. `pickCells` should prefer the harder cell that covers a `confirm` cell. That cell is inside the window automatically once the placed level is the gate (6).
5. **Cap the placed-known filler.** `dailyAllocation.ts:400,420`: at most one cell or 15 % of minutes, and only when the pool has no open frontier cell.
6. **Placed level = own gate.** Per-sub placed levels are not persisted today. `run.units` has them, but only `placedTier` per area, `starts` per family and `placedlv` step days are written (`levelTestWrite.ts:118,146`). Either write a per-sub placed level or derive it from `placedlv` (max `contentTier` of placed steps per `STEP_SUB`). Read it in `subGatesFrom`.
7. **Test start and agreement.**
   - `Drills.tsx:5341-5342`: `known(unitKey)` = the unit's sub level with its last practice date; `knownArea` = max(placed, area level).
   - `run.ts:293-297` (`startOf`): fresh (practice within 28 days) → start at known, else known − 1.
   - `run.ts:393-413` (`applyAgreement`): place a unit by agreement only when `ctx.ownEvidence(unit)` equals the agreed level. Otherwise leave it "Not yet checked" (new `ResultHow`), outside the area level.

**Tests to add** (the engine sweep set in CLAUDE.md also runs: practiceNoStall, keySession2.sim, ownTempoSweep, notYetAndZeroSweep, achievementSweep, areaTierSweep, progressSweep, measureSim):

- `areaLevelMin`: neglected required sub-area holds the area; ahead sub-areas do not; HW never falls; owner-data golden (every level null, Scales 3, Technique stays null).
- `subGateOwn`: area 3 with sub 5 gives gate 5 and a window up to 6. A placed-only sub-area gets its placed level, not 4.
- `dailyFrontier` (this harness, committed with real records): for placed 3, placed 5, earned 3 and sub-at-5, assert below-L ≤ 40 %, at least one gate+1 cell per sub with open content in 5 plans, never L+2, review share capped.
- `levelTestStartFresh`: known at ≤ 28 days starts at known, stale starts one below. Agreement without own evidence leaves "Not yet checked". Placed area level is the min.
- Switch tests for doses (`dailyPlan.ts:422`), path ✓ by sub level, `studioLevelOf`, and tune credit.
- Update `tests/areaMeasure.test.ts` (`areaCeiling`), `tests/pmGuards.test.ts`, `tests/pmScreens.test.ts`, and the `levelTestSim` §8 gate (± 1 for ≥ 90 %).

**Risks:**

- The course level falls where Touch, Time or Improv lag (sim 3 → 2).
- The sub-area level has no promotion or HW of its own, so a "sub level" shown next to the area can fall. It must stay a gate input, not a displayed claim, or get its own HW.
- Per-sub ceilings change what the daily plan serves for every piano learner. Run the golden plans (`daGolden`) on purpose.
- Open question from B: neglected sub-area unmet or outside?
