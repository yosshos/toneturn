# Relay: SPEC-LEVEL-TEST v2.4 / SPEC-PLACEMENT v3.5 → SPEC-PROGRESS-MODEL (pending)

These pointer lines should go into PM after v10. SPEC-LEVEL-TEST and SPEC-PLACEMENT §9 are the canonical homes; PM points to them and does not copy them. Updated for review rounds 1–4 (docs/REVIEW-LEVEL-TEST-round1.md … -round4.md).

## What syncs
- Three things leave a device: result rows, the settings blob (merged on pull by `mergeCloudSettings`), and SM §4.8's `ax:` rows.
- A plain `Progress` field is device-local unless it is derived from rows.

| State | Carrier |
|---|---|
| `placedTier` | `ax:<course>:store` |
| the durable ✓ | `ax:all:ticked:<k>` |
| mark days | `ax:all:marks:<k>` |
| `drillStart`, `drillStartAt`, `courseStart.*.retestOfferAt` | settings blob, with field mergers |
| `testsAt`, `lastTestXpAt`, the Ear placed marks | derived from result rows |

The `ax:all:*` rows use `k = hash(stepId) mod 8`, store day numbers, and have a size guard; a row over the limit is refused with a logged error, never dropped.

## Decisions (technical, made 2026-11-30)
- **Voice test row.** The voice test writes one `test` row with lesson `technique-test` and session `test-voice-c-<ts>`, only when it had at least one take. This follows the owner's decision 6. TV §4.2 and BADGES D8 / B6 (d) need amendments A-LT-TV-1 and A-LT-B-1.
- **Priors.** `migrated` and `self` records and the "well" self-report are priors. The first real test replaces a prior from any number of steps, including `gone` when nothing is proven. Only `test` / `n1l` records are measured facts.
- **What counts.**
  - Only measured steps count, decided per step, with areas read through `LEVEL_HOME`.
  - A section that proved nothing for an area does not enter the median. An area is 0 only when nothing was proven and a step at its first content tier was its easiest measured step and a plain miss everywhere.
  - "Almost" is never a miss. It credits tier − 1 only at an "almost" edge.
  - Channel checks raise by max and never count as steps.
  - A re-test lowers a test / n1l record only from ≥ 2 measured section steps.
- **Snap down only.** "Nothing proven" in an area whose first content tier is above 0 writes no record on a first test, so H2 §1.7a gating is unchanged.
- **Record merge (round 4).** Per area, by source class (test = gone > n1l > migrated = self), then by time, then a deterministic tie-break. One exception: an n1l record that corrects exactly the record it was computed from (`base`), and is newer, wins over it.
- **Test placement rule.** SPEC-LEVEL-TEST §4 replaces SM §8.4's "Placement per axis" (A-LT-SM-2).
- **Placed steps (round 4).**
  - A placed step stays placed until the normal rules give near, closed or ✓. A miss never makes it worse.
  - An own answer counts only on the step's own questions.
  - The Ear quick-check ✓ is its own branch before the rating rules: the first quick check after the mark day, 3 of 3.
  - The mark day is when the step was first placed. It is never re-stamped; legacy marks take the migration day.
  - Ear placed marks come only from set items that passed a rung.
- **Any ✓ once shown stays.**
  - It is keyed by step id across courses, so a shared step shows its ✓ in every path that holds it.
  - It is written by the session-end handler from the pre-result progress, never in render, and the build's first start seeds it.
  - Frozen units keep ticked steps; in projected units a ticked step reads as done.
- **`drillStart` sync.**
  - Per family, last writer wins on `drillStartAt`. Only families the run measured or changed are stamped.
  - The write pulls settings first. Offline, pending outcomes are replayed at the next pull.
  - Traced: 7 → 4, a stale 7 push, then 5 merges to 5; an unmeasured family keeps 9; a stale `prev` with a lower gives 6.
- **Migration.**
  - The seed reads only starts > 1 of families with a rung of their own, with `into`. This is a stated upward bias, written as a prior.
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
  - It snaps down only; an area with nothing proven below its first tier has no record.
  - `migrated` and `self` are priors. An area the test did not measure keeps its record."
- **§2.6, internal readers:** add "`earPracticeTier` (SPEC-PLACEMENT §9.4), which reads the Ear Elo for the re-test offer only".
- **§2.8, "Not level-ups":** add "a change of `placedTier`, including a lower re-test (SPEC-LEVEL-TEST §5.1)".
- **§3.1, Placement:** "The Ear level test sets `placedTier`: the highest Ear tier whose anchor rating ≤ the area's set rating, for areas with a placing skill only, and no record below every anchor (SPEC-PLACEMENT §9.1); seeded by §3A.4 (SPEC-PLACEMENT §9.2)."
- **§3A.4, last line:** "**The Ear level test** starts each area's anchor skill one rung below its seeded t's anchor rating (`placementPriors`; SPEC-PLACEMENT §9.2)."
- **§3A.8, new first bullet:** "**Level-test rules:** SPEC-LEVEL-TEST (instruments, voice) and SPEC-PLACEMENT §9 (Ear) are canonical: start point, `placedTier`, re-tests (2-tier gap, once per 30 days, `testsAt` / `lastTestXpAt` from rows), Placed steps, the durable ✓ (`ax:all:ticked`), what a test writes."
- **§3A.8, voice bullet:** "VoiceLevelTest writes one `test` row at `onDone` when it had takes, and no `recordVocal` (SPEC-LEVEL-TEST §7; TV amendment A-LT-TV-1)".
- **§5.1:**
  - Change the signature to `stepLadder(opened, stars, secured, areaAtTier, placed, normal, everTicked)`.
  - Add the bullet: "**Order** (SPEC-LEVEL-TEST §6.2):
    1. closed;
    2. ✓ kept (a step in `everTicked`, read from `ax:all:ticked` by step id in every path, keeps its ✓, with "refresh" beside it on a slide or gap);
    3. the Ear quick-check ✓ (the first quick check after the step's mark day, 3 of 3);
    4. **placed**: a step in `PathFacts.placedBy` while its normal state is below near (ladder) or not ✓ (topic). It is hollow, with the line "Placed · play / sing / answer to confirm", skipped by `nextStep` and `nextForBlock`, not closed for the seal, no XP. A miss never makes it worse;
    5. the normal rules.
    An Ear placement never gives a ✓ by itself (SPEC-PLACEMENT §9.5)."
- **§5.2 / §5.3:**
  - "Frozen-unit rebuilds (the drift rebuild, the demote rebuild, P14) keep closed and ticked steps in their units. In projected units a ticked step reads as done."
  - "A Placed step is not closed. A step in `everTicked` counts as ✓. Persisted seals stay."
- **§6.15:** add a row for the summary layout, its one-line kept / not-placed copy and the per-area confirm copy (SPEC-LEVEL-TEST §4.6, §5.2), and the re-test cards (SPEC-LEVEL-TEST §5.3, SPEC-PLACEMENT §9.4). The summary header is §6.15's "Your starting levels are set" for every test, voice included.
- **§6.16:** "<AxisName> · Placed: Level 3"; Level 0 reads "Placed: First steps"; a gated unplaced area reads "Not placed yet". **Cite SPEC-LEVEL-TEST §4.6 and SPEC-PLACEMENT §9.1, not SM §8.4.** PM:1162 currently cites SPEC-LEVEL-TEST §4.5 for the placed copy; change it to §4.6 (§4.5 is the record and its merge).
- **§10.1:**
  - Step 1: add "`placedTier` seeded as a prior, with `into`, from starts > 1 of families with a rung of their own (SPEC-LEVEL-TEST §12 step 2); `drillStartAt` and `drillStartPending` start empty, and `mergeCloudSettings` gains field mergers for `drillStart` / `drillStartAt` (last writer wins, pending outcomes replayed) and `courseStart.*.retestOfferAt` (max) (§5.2–5.3); the `ax:all:marks` and `ax:all:ticked` rows are seeded at the build's first start (§12 step 3)".
  - Step 1: "A correction lowers `placedTier` only (N1L with `base`, or a lower re-test from ≥ 2 measured steps; a prior from any number)".
  - Step 2: "The old Ear placement becomes a `migrated` prior per SPEC-PLACEMENT §9.6 (from the `set` events when the row has left `history`; `timing` skipped). Placement rows gain `low`; marks come only from passed items (§9.5)".
- **§10.1 `PROGRESS_FIELD_CLASS` line:** add "`testsAt`, `lastTestXpAt`, `earPlaced`: class `rebuilt` (derived from rows; TV A-LT-TV-2). `everTicked` and the mark days are not field classes: they are read from `ax:all:ticked` / `ax:all:marks` (SM §4.8)".
