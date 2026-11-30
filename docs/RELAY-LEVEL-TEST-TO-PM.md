# Relay: SPEC-LEVEL-TEST v2.11 / SPEC-PLACEMENT v3.12 → SPEC-PROGRESS-MODEL (v2.7 / v2.8 lines applied in PM v12.1–v12.2; **pending for PM:** the v2.9 / v2.10 lines — the structural `u<n>` unit scope (adds `game:u<n>:` and `review:u<n>`; PM:1039 still lists only `check:`, `review:` and `~`), the `pquickCount` seed, `newlyTicked(course, …)` with the post-render effect and an active-course session-end write, and save keys built from the tick key)

These pointer lines should go into PM. SPEC-LEVEL-TEST and SPEC-PLACEMENT §9 are the canonical homes; PM points to them and does not copy them. Updated for review rounds 1–11 (docs/REVIEW-LEVEL-TEST-round1.md … -round11.md; round 11 CLEAN) and SPEC-TEACHER-VIEW v32 (a teacher-set placed start).

## What syncs
- Three things leave a device: result rows, the settings blob (merged on pull by `mergeCloudSettings`), and SM §4.8's `ax:` rows, which have a stale-write guard.
- A plain `Progress` field is device-local unless it is derived from rows.

| State | Carrier |
|---|---|
| `placedTier` | `ax:<course>:store` |
| `drillStart` | `ax:<inst>:starts:4:<k>`, `inst` = `piano | guitar | bass | drums | voice` (per-family outcomes, sharded per instrument; rounds 5, 7, 8) |
| the durable ✓ | `ax:all:ticked:8:<k>` |
| mark days | `ax:all:marks:8:<k>` |
| `courseStart.*.retestOfferAt` | settings blob, max-merged |
| `testsAt`, `lastTestXpAt`, `quickPassed`, `pquickCount`, `ownAnswered`, the Ear placed marks | derived from result rows |

The sharded rows put the shard count in the key, use FNV-1a 32-bit over the tick key, store day numbers, and have a size guard; readers union every modulus. A row over the limit is refused with a logged error, never dropped.

## Decisions (technical, made 2026-11-30)
- **Voice test row.** The voice test writes one `test` row with lesson `technique-test` and session `test-voice-c-<ts>`, only when it had at least one take. This follows the owner's decision 6. TV §4.2 and BADGES D8 / B6 (d) need amendments A-LT-TV-1 and A-LT-B-1.
- **Priors.** `migrated`, `self` and (TV v32) `teacher` records and the "well" self-report are priors; a teacher start never replaces a measured record and is ignored wherever a `test`, `n1l` or `gone` record exists. The first real test replaces a prior from any number of steps, including `gone` when nothing is proven. Evidence with no counted step (skipped sections, channel checks) never lowers or removes one. Only `test` / `n1l` records are measured facts.
- **What counts.**
  - Only measured steps count, decided per step, with areas read through `LEVEL_HOME`.
  - A section that proved nothing for an area does not enter the median. An area is 0 only when nothing was proven and its easiest measured step sits at `areaFirstTier` and was a plain miss everywhere.
  - "Almost" is never a miss. It credits tier − 1 only at an "almost" edge.
  - Channel checks raise by max and never count as steps.
  - A re-test lowers a test / n1l record only from ≥ 2 measured section steps.
- **Snap down only.** "Nothing proven" below `areaFirstTier` writes no record on a first test, so H2 §1.7a gating is unchanged.
- **Record merge.** Per area, by source class (test = gone > n1l > migrated = self = teacher), then by time, then a deterministic tie-break. One exception: an n1l record that corrects exactly the record it was computed from (`base`), and is newer, wins over it.
- **Test placement rule.** SPEC-LEVEL-TEST §4 replaces SM §8.4's "Placement per axis" (A-LT-SM-2).
- **Placed steps.**
  - A placed step stays placed until the normal rules give near, closed or ✓, or a placed-step quick check passes. A miss never makes it worse.
  - A topic step's `stepSession` open (topic steps and their practice steps; lesson and check steps keep their own ids) writes the session id `step-<mode>-<stepEnc>-<ts36>`, with the step id's `:` written as `.`, parsed by `[a-z0-9.~-]` (TV v32.2 §4.2.0, canonical; A-LT-TV-3). No colon, so `sessionOf` (path.ts:985) still counts sessions.
  - **Round 6:** an own answer (an item of a row of that step) is used only to end a Placed state and for the `pquick` pass. The rating rules keep reading sub-skill evidence as today; a placed topic step ends only when they give ✓ and it has an own answer.
  - The Ear quick-check ✓ is any `pquick` row (a quick check opened while placed) whose question items (not the `:timing` / `:mem` sub-items) number exactly the row's `total`, at least 2, all first-try right, read from synced rows. The check is built fitted to the range and topped up to 3 questions from the same step; with fewer than 2 fitting, none is offered. A failed check may be retried.
  - **Save keys (round 10):** built from the tick key, `pathstep:${tickKey(course, id)}[:<mode>]` (`pathstep:keys/check:u3`), so a unit-scoped save never resumes in another course; `continueSession` switches to the save's course first; legacy unprefixed unit-scoped saves are skipped by a standing filter in `readAll` (resume.ts); the home card names the save's course.
  - App.tsx:2017's order: practice, then placed with a buildable check (`pquick`, resuming its own `pathstep:<id>:pquick` save), then probe, then quick, else step.
  - Ear placed marks come only from passed set items, and lower only from ≥ 2 answers.
  - The mark day is the first placement and gates no rule.
- **Any ✓ once shown stays.**
  - One set across courses, in `ax:all:ticked:8:<k>`, keyed by `tickKey`: catalogue ids course-free (a bridge shares its ✓); unit-scoped ids, by the structural rule "any `u<n>` segment" (`check:u<n>`, `review:u<n>`, `game:u<n>:<game>`, practice ids `~u<n>p<k>`), course-qualified as `<course>/<stepId>`; a guard checks each id against its source in both directions (catalogue / moments vs unit generators; round 10).
  - It is written right after it is shown by a post-render effect on every course's path view (one write per batch, none when nothing is new), by the session-end handler for the active course (before and after the result), and by the build's first-start seed for every course; never during render.
  - Frozen units keep ticked steps; in projected units a ticked step reads as done.
- **`drillStart` sync (round 5).**
  - The starts rows `ax:<inst>:starts:4:<k>` hold a per-family base plus outcomes (tuples, base-36 seconds) (`max` / `set`, with time), folded in time order. The merge is order-free.
  - A family the test did not place gets no start; a finished test (`testsDone[courseOfInstrument(ds.instrument)]`, Drills' own course) stops the coach's placement probe for it, and it starts at level 1 (the self-report never lifts it).
  - The settings-blob path is dropped. Every read goes through `drillStartOf(p)`; "no start yet" = an empty result; a grep guard forbids direct `settings.drillStart` reads.
  - Compaction keeps one `set` plus a falling run of `max` ops per family; "Use the test's" writes `set` only when the result is really lower.
  - Traced: 7 → 4, a stale push, then 5 gives 5; an unmeasured family keeps 9; an offline re-test of 6 after an accepted lower gives 6.
- **Migration.**
  - `settings.drillStart` becomes the row's base, max across devices.
  - The `placedTier` seed reads only starts > 1 of families with a rung of their own, with `into`. This is a stated upward bias, written as a prior.
  - Voice is skipped without a range.
  - The marks and ticked rows are seeded at the build's first start.
  - HEAD's derived "✓ by test" ladder steps show as Placed; persisted seals stay.
  - Old Ear rows carry no `low`, so they give no placed marks.
- **Windows.**
  - The windows read ISO `testsAt` / `lastTestXpAt`, which are derived from rows.
  - `retestOfferAt` is written when the card is answered, max-merged.
  - Ear catch-up and domain placements pay the D18 20 XP inside the same window.
  - A test with every section skipped pays nothing and writes no row.
- **Re-test triggers.**
  - For instruments and voice, only the upward trigger ships until current form (H2 §1.7 Stage B) exists. N1L handles over-placement.
  - For Ear, both directions ship. They read the internal Elo median through `earPracticeTier`.

## PM lines
- **§1 table, row "Placed", Source:** "`placedTier` (H2 §1.3), computed by SPEC-LEVEL-TEST §4 (instruments, voice) and SPEC-PLACEMENT §9.1 (Ear)".
- **§2.2, new bullet:** "**Placed:** `placed` = `placedTier` (SPEC-LEVEL-TEST §4.3–4.5; Ear SPEC-PLACEMENT §9.1), a per-area record `{ t, src, at, base?, into? }` or `{ gone }` in `ax:<course>:store` (SM §4.8 as amended by A-LT-SM-1), merged by `mergePlaced`.
  - Written only by a complete level test with at least one take, self-report, N1L or the migration.
  - It snaps down only; an area with nothing proven below `areaFirstTier` has no record.
  - `migrated` and `self` are priors. An area the test did not measure keeps its record."
- **§2.6, internal readers:** add "`earPracticeTier` (SPEC-PLACEMENT §9.4), which reads the Ear Elo for the re-test offer only".
- **§2.8, "Not level-ups":** add "a change of `placedTier`, including a lower re-test (SPEC-LEVEL-TEST §5.1)".
- **§3.1, Placement:** "The Ear level test sets `placedTier`: the highest Ear tier whose anchor rating ≤ the area's set rating, for areas with a placing skill only, and no record below every anchor (SPEC-PLACEMENT §9.1); seeded by §3A.4 (SPEC-PLACEMENT §9.2)."
- **§3A.4, last line:** "**The Ear level test** starts each area's anchor skill one rung below its seeded t's anchor rating (`placementPriors`; SPEC-PLACEMENT §9.2)."
- **§3A.8, new first bullet:** "**Level-test rules:** SPEC-LEVEL-TEST (instruments, voice) and SPEC-PLACEMENT §9 (Ear) are canonical: start point, `placedTier`, `drillStart` outcomes (`ax:<inst>:starts:4:<k>`), re-tests (2-tier gap, once per 30 days, `testsAt` / `lastTestXpAt` from rows), Placed steps and the `step-<mode>-<stepEnc>-<ts36>` session id, the durable ✓ (`ax:all:ticked:8:<k>`), what a test writes."
- **§3A.8, voice bullet:** "VoiceLevelTest writes one `test` row at `onDone` when it had takes, and no `recordVocal` (SPEC-LEVEL-TEST §7; TV amendment A-LT-TV-1)".
- **§5.1, replace the order sentence** in the `stepLadder` bullet (today: "… (3) the Ear quick-check ✓ (the first quick check after the step's mark day, 3 of 3); (4) **placed**; …") with:
  > **Order** (SPEC-LEVEL-TEST §6.2):
  > 1. closed;
  > 2. ✓ kept: a step in `everTicked`, read from `ax:all:ticked:8:<k>` by `tickKey` (unit-scoped ids course-qualified), keeps its ✓, with "refresh" beside it on a slide or gap;
  > 3. the Ear quick-check ✓: any `pquick` session of the step, meaning a quick check opened while it was placed, whose question items number the row's `total` (≥ 2, normally 3) and are all first-try right, read from synced rows;
  > 4. **placed**;
  > 5. the normal rules.
- **§5.1, replace the `placed` bullet** (PM:916 at review round 5; today the "**placed** (position 4 above)" bullet) with: "**placed** (position 4 above): a step in `PathFacts.placedBy` while its normal state is below near (ladder), or, on a topic step, until the rating rules give ✓ **and** the step has an own answer; and no `pquick` pass.
  - It is hollow, with the line "Placed · play / sing / answer to confirm" and, on topic steps, the action "Quick check" (opened as `pquick`, App.tsx:2017), or "Practise" when no check can be built, decided at render with a seed from the step id and its `pquick` count (no day).
  - It is skipped by `nextStep` and `nextForBlock`, is not closed for the seal, and gives no XP.
  - A miss or a failed check never makes it worse. Ladder placed steps derive from the starts rows (SPEC-LEVEL-TEST §6.1–6.2)."
- **§5.2 / §5.3:**
  - "Frozen-unit rebuilds (the drift rebuild, the demote rebuild, P14) keep closed and ticked steps in their units. In projected units a ticked step reads as done."
  - "A Placed step is not closed. A step in `everTicked` counts as ✓. Persisted seals stay."
- **§6.15:** add a row for the summary layout, its one-line kept / not-placed copy and the per-area confirm copy (SPEC-LEVEL-TEST §4.6, §5.2), and the re-test cards (SPEC-LEVEL-TEST §5.3, SPEC-PLACEMENT §9.4). The summary header is §6.15's "Your starting levels are set" for every test, voice included.
- **§6.16:** "<AxisName> · Placed: Level 3"; Level 0 reads "Placed: First steps"; a gated unplaced area reads "Not placed yet". **Cite SPEC-LEVEL-TEST §4.6 and SPEC-PLACEMENT §9.1, not SM §8.4.** PM:1162 cited SPEC-LEVEL-TEST §4.5 for the placed copy; it should cite §4.6 (§4.5 is the record and its merge).
- **§10.1:**
  - Step 1: **replace** PM:1862's clause "`drillStartAt` and `drillStartPending` start empty, and `mergeCloudSettings` gains field mergers for `drillStart` / `drillStartAt` (last writer wins, pending outcomes replayed) …" (the v2.4 settings-blob design) with:
    - "`settings.drillStart` moves to the starts rows `ax:<inst>:starts:4:<k>` as the families' base (max across devices), and every reader reads `drillStartOf(p)` (SPEC-LEVEL-TEST §5.2, §12 step 1); `mergeCloudSettings` gains only the `courseStart.*.retestOfferAt` max merger;
    - the `placedTier` seed is a prior with `into`, from starts > 1 of families with a rung of their own (§12 step 2);
    - the `ax:all:marks:8:<k>` and `ax:all:ticked:8:<k>` rows are seeded at the build's first start (§12 step 3)".
  - Step 1: "A correction lowers `placedTier` only (N1L with `base`, or a lower re-test from ≥ 2 measured steps; a prior from any number)".
  - Step 2: "The old Ear placement becomes a `migrated` prior per SPEC-PLACEMENT §9.6 (from the `set` events when the row has left `history`; `timing` skipped). Placement rows gain `low` and `asked`; marks come only from passed items and lower only from ≥ 2 answers (§9.5)".
- **§10.1 `PROGRESS_FIELD_CLASS` line:** add "`testsAt`, `lastTestXpAt`, `earPlaced`, `quickPassed`, `pquickCount`, `ownAnswered`: class `rebuilt` (derived from rows; TV A-LT-TV-2). `everTicked`, the mark days and the start outcomes are not field classes: they are read from `ax:` rows (SM §4.8)".
