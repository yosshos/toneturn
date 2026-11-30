# Build: the new daily workout, slice 1 (0.151.0, 2026-11-30)

Doc status: build note for docs/SPEC-DAILY-ALLOCATION.md v16.5 (DA) with docs/SPEC-PROGRESS-MODEL.md v12.6 / v12.7 §15 (PM, "One offer gate"). It says what the morning slice holds, what it leaves out, and how the switch works.

## Goal

The owner (a pianist) practises tomorrow with the new daily workout end to end on the piano course; the old workout stays one tap away. Guitar and bass get the same plan because they share the key × exercise matrix. Ear, Voice and Drums keep the classic workout in this slice.

## The switch

- `Settings.dailyPlan`: `'new'` (the default when absent) or `'classic'`.
- Settings → Practice → "Daily workout: New / Classic".
- Today's card → "Pace: …" → "Classic daily workout" (one small link at the bottom of the pace sheet).
- The new plan is used only when the active course is piano, guitar or bass, no saved default template is in use, and the focus is "My plan". If building the plan throws, Today logs a warning and shows the classic plan.
- A run already started today keeps its blocks; the switch changes the next plan built.

## What is in

| DA item | In slice 1 | Where |
|---|---|---|
| Per-course pace (§8) | `pace[course] = { label, sessions, minutes }`; presets from §5.1 (piano 7 × 30 / 5 × 20 / 3 × 15, guitar pop 25 / 5 × 20 / 3 × 12, bass 25 / 5 × 15 / 3 × 10, …); an absent pace is the daily preset (not "5 days"); a Custom plan equal to a preset is that preset | `engine/dailyAllocation.ts` `paceOf`, `presetPace`, `labelOf` |
| Recommended-minimum hint (§5.4) | The minimum line ("For the best results in Piano: at least 5 sessions a week of 20 minutes.") under the pace pill while the plan is below it, and under the 1× row of the pace sheet; never blocks a choice | `belowMinimum`, `DaPanel` in `ui/Workout.tsx` |
| Streak target from the pace (§8, TV §4.2) | Choosing a pace writes `streakWeekly` (daily = every day, 3× = 5, 1× = 3), `dailyMinutes` and `practiceDays` | App.tsx `daInfo.onPace` |
| Dose quota (§3.1, rule 6) | `doseQuota(course, sessions, minutes)`: daily 2 + 2, 3× 1 + 1 reserved, 1× alternating by week; piano Time dose (`k-rhythm`, 4 min) from Time level 3, Touch dose (`control`, 3 min) from Touch level 3 with MIDI; counted when the block got ≥ 1 minute | `doseQuota`, `dosesOwed`, `ui/dailyPlan.ts` |
| Allocation across areas (§3.1–§3.5) | Base shares by course and style group (70 / 30 blend), floors 3 / 2 / 2 / 4, overhead, the review, the reserved doses, then F in DA's order (concept line, daily-class doses, edge share to the most lagging area, the rest by share, largest remainder); minutes always sum to T | `allocate` |
| Rotation at sub-daily paces (§3.5) | Ordered key: areas still owed this week first, then priority (owed / days left + 0.3 lag + days since); areas that do not fit wait | `allocate`, the week record |
| Session flow (§1, rule 3) | Warm-up (rubato, carved from Harmony / Comping, Lines / Groove) → review → doses → concept line → main-host segments (most lagging first) → side host (Improvisation / Repertoire) after them unless its area is the most owed. Between blocks the existing summary + 3 s countdown; each block opens the coach, whose brief on a new task kind waits for Ready, a new item starts rubato, then the tempo ladder (unchanged, hands-free) | `sessionOrder`, `daPlan` |
| Timer and end summary | The existing run timer per block and the session end screen; block labels are the area names | `Workout.tsx` `blockLabel` |
| Coverage-first picks (A-DA-COV, read for instruments) | Per area, the exercise played in the fewest keys first, then teaching order; each in the key of the week if open there, else its weakest key; round-robin to the segment's minutes; closed cells only when due | `pickCells` |
| Game-block rule (rule 8) | `gameBlockMinutes`: Ear / Voice only, from 30 min, one a day, segment ≥ 5 / ≥ 6; instrument plans never have a game block (the classic piano workout had one from 60 min) | `gameBlockMinutes` |
| Leave-out for modes and hardware only (§8, PM M9) | Touch needs MIDI; nothing is planned without any input (status line says so); `pathLeaveOut` area entries are not read by the new plan (a whole area is never left out) | `daPlan` `coverable` |
| Concept line (§3.6) | One concept step (lesson, topic, or the checkpoint once the unit's other steps are closed) of the current unit, through the gate; technique / game / vocal steps are never served; the block skips itself when none is allowed | `workout2.conceptStepOf`, `{ kind: 'path', gated: true }` |
| Sight-reading (§7) | Today's sight dose (one fresh reading item), only when one exists and is unplayed | `{ kind: 'family', sight: true }` |
| Today's card (§10, partial) | Pace pill, pace sheet (3 presets with their lines), one status line ("Today covers all {n} skills" / "Today: {n} skills · on pace for {k} this week" / no input), minimum line; en and he | `DaPanel` |
| The week record (stand-in for the cover row) | Device-local `toneturn.daCover`: per course and day, the areas that got ≥ 1 minute and the doses fed; feeds the rotation, days since, practice days left and owed doses | `noteCover`, `weekCover`, `ui/dailyPlan.ts` |

## The one offer gate (PM v12.7 §15, phases OG-0 / OG-1 for the new workout's selectors)

- `src/engine/offer/gate.ts`: `canOffer(item, learner, ctx)` with the §15.2 verdict (`ok`, `tier`, `ceiling`, `beyond`, `unmet`, `exception`, `rank`), `offerFilter`, `offerSpecs`, `offerRank`, `assertOffered`.
- `src/engine/offer/graph.ts`: the graph's explicit edges as data — the harmony flow (`cadPrereqOf`, piano and guitar, per row), the Harris options and the HS rungs — plus the path's step prerequisites (STEP_PREREQ, passed in) and the default chain (nearest lower level of the family, at most one tier down).
- `rungReady` (keyIndex.ts) is now one caller of the gate: its body is `offerSpecs` with the explicit edges, so the key matrix and the key session use the same edges. Parity with `cadPrereqOf` is tested.
- Defaults the review decided (owner may change them): every edge is met only by the source item's own evidence (closed in this key, or in 2 other keys; HS: 2 keys, any) — no "level-covered" route; items already entered (started cells, due reviews) pass; the gate only filters, the selector's order is unchanged; the existing floors (rung opening tiers, `styleRungTier`, the `*_FROM_TIER` variants) stay; the "not clearly standard" edges are not built; library licks sit under the ceiling (interim lick tier = the library level), the learner's own captured licks are exempt.
- OG-2 interim ceiling: today's single tier per instrument (`matrixTierOf`, with the jazz early opening as −1 on jazz rungs ≤ T5).
- Every pick of the new workout goes through the gate: matrix cells (`da.coverage`), dose levels (`da.dose`), the concept step (`da.concept`), the sight dose (`dose.sight`). A style rung outside the style focus ("rest") is not picked.

## What is out (later slices)

- The balance ledger (§9: D, r, deficit factor, Keep going chunks) — every area has r = 0 today; the cover row, server stamps, devices and the 16 KB checks (§11.2).
- The check pass, Q17 cells, the A7 starvation guard and pull-in (§4.2 rules 2, 6) — due reviews still run in the review block as before.
- The Time carrier and the K2 / K4 cells; the guitar Time dose (no dose family wired); per-area working tiers from `areaLevels()` (PM phase 1); `LEVEL_HOME` / Solo piano as its own area (its share joins Comping).
- Tilt ("More or less"), the plan sheet with reasons, the weekly zoom-out, the "Along the way" line, Settings' minimum line, the dayZone / weekStart setting (weeks start Monday here), the onboarding pace question.
- Teacher items (an assignment block is still added first, as before); add-ons (licks / pieces review) are not added to new plans.
- The AI tilt card on Today still shows and still speaks of the classic shares; it does not change the new plan.
- Ear, Voice and Drums plans (the game-block and dose functions exist and are tested; hosting them needs the Ear areas' blocks through the gate).
- The rest of OG-1: `buildPath`, `subPriorities`, the hub, the coach's start probe and every other selector of §15.4 still use their own rules; `offer-gate-registry` and `offer-gate-family-coverage` guards; the content audit's new edges.

## Tests

- `tests/dailyAllocation.test.ts`: presets, pace migration, dose quota, `belowMinimum` on DA-MIN-1's named cells, the 70 / 30 blend, allocation sums for every T 5–120 with reviews / concept / doses, the F order and the edge share, rotation at short lengths, the warm-up carve, the session order and the side host, the game-block rule, coverage-first picks, the week record, and the run's flow over a new-workout plan.
- `tests/offerGate.test.ts`: graph parity with `cadPrereqOf` (every cadence rung, both rows, both instruments), the keyed rule against `cadPrereqMet`, `og-cadlib-first`, `og-level2-never-t8`, lick ceiling and exemption, the exceptions and `assertOffered`, and a property test over 306 stratified random learners (shapes cached per tier) with `cadPrereqMet` as the oracle.
- `tests/dailyPlan.test.ts`: the plan end to end on piano (sums, order, no game block, every cell through the gate, paces, every length 10–90).

## 0.151.1 fixes (coordinator review and offer-gate round 14)

- **Every block picks only items homed in its own area** (`src/engine/daHome.ts`): SPEC-SKILL-MAP §3.1–§3.3's primary axis of the family, its §3.6 level moves (`LEVEL_HOME`), and one kind-level refinement: a scale in diatonic 3rds (`hl-3b`, `hl-3t`; `k-sharm-3` / `-4`, `g-harm`) is scale technique (ABRSM's "scales in thirds"); the harmonised triads, 7ths and voicings stay Harmony. Repertoire families (`k-keylick`, `k-tune`, …), coverage and hear-and-continue cells are not planned. An area with nothing allowed drops its block; its minutes go to the next lagging area.
- **Nothing twice in a session:** no exercise (rung) or family appears in two blocks; the warm-up is picked last, from an exercise no other block plays, or it is dropped and its minutes go back.
- **Entered items and explicit edges (round 14, item 1):** an item already started passes (E4) only when its explicit musical prerequisites are met, so a take played before the plain ii–V–I never puts `k-cadlib-3` back into rotation; its reviews wait too.
- **Placed learners (round 14, item 2):** until per-area levels exist, the default chain accepts the level test's start level (`drillStart`) as evidence (a level below the start counts as met); explicit edges still need the item's own evidence. Levels below the start count as covered in the coverage-first order, and the dose families start at the placed level.
- Tests: `tests/daHome.test.ts` (homing; 36 generated piano / guitar / bass learners: every pick homed in its block's area, no exercise or family twice); round-14 fixtures in `tests/offerGate.test.ts`.
- **Comping deadlock fixed:** the default chain runs over the levels the selector's catalogue holds (the matrix shape): the style block offers only each style's top levels, so a level whose lower levels are not in the matrix is a root (jazz Comping `k-comp-7` is offered again).
- **Hub levels (round 15):** the Time / Touch doses and the sight dose get no new ceiling and no default chain; they keep their family's existing floor (the current level, the placed start included). The sight dose is gated on its real level (`sightLevelOf`), not the spec kind.
- **Drill selectors (round 15 decision):** `rungReady` (key matrix, key session) enforces only the cadence, Harris and HS edges that existed before; playing-item waits (`LADDER_WAITS`, e.g. `jazz-1` ← `k-vl-3`) keep today's behaviour. The default chain applies only to the new workout's own picks.
- **Speed (PM v12.9 §15.8 C13, C12):** a per-snapshot closed index (`closedIndexOf`: clean families and a closed-in-key memo, one WeakMap per items object), an edge index (`hasEdgesInto` fast path: most rungs have no edge), `itemTargetBpm` memoised per drill, family drills cached in the ranks, the shape cache raised to 32. Warm piano `keyMatrix` with a ~300-item history: 8 / 12 / 18 ms at T4 / T6 / T8 (was 28 / 47 / 65 ms); warm `daPlan` ≈ 86 ms (was ≈ 280 ms). `tests/keyMatrixPerf.test.ts` asserts ≤ 60 ms and ≤ 150 ms. The shape cache key still carries style / jazz / licks (C12's split is left for later).
