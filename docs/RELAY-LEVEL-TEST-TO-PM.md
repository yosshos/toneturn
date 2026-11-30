# Relay: SPEC-LEVEL-TEST v2.2 / SPEC-PLACEMENT v3.3 → SPEC-PROGRESS-MODEL (pending)

These pointer lines should go into PM after v10. SPEC-LEVEL-TEST and SPEC-PLACEMENT §9 are the canonical homes; PM points to them and does not copy them. Updated for review rounds 1 and 2 (docs/REVIEW-LEVEL-TEST-round1.md, -round2.md).

## Decisions (technical, made 2026-11-30)
- **Voice test row.** The voice test writes one `test` row with lesson `technique-test` and session `test-voice-c-<ts>`, only when it had at least one take. This follows the owner's decision 6. TV §4.2 and BADGES D8 / B6 (d) need amendments A-LT-TV-1 and A-LT-B-1.
- **Self-report.** Only "well" is a prior (T2). "new", "bit" and no report keep v1's default start. A `placedTier` with `src` `self` is a prior, never a measured fact. Nothing writes a `seed` source.
- **What counts.**
  - Only measured steps count, decided per step, with areas read through `LEVEL_HOME`.
  - A measured section counts 0 for an area only when it missed that area's easiest step in it. A skip, a lone higher miss, a missed channel check and an unmeasurable step count nothing.
  - "Almost" credits tier − 1 only at an "almost" edge.
  - A re-test lowers an area only from ≥ 2 measured steps or answers.
- **Snap down only (round 2, B1).** "Nothing proven" in an area whose first content tier is above 0 writes no record, so H2 §1.7a gating is unchanged. The same holds for Ear below every anchor.
- **Test placement rule.** SPEC-LEVEL-TEST §4 (the lower median over sections) replaces SM §8.4's "Placement per axis" (A-LT-SM-2).
- **Any ✓ once shown stays (round 2, M5).** The durable `everTicked` set is union-merged and synced. Neither a re-test nor a stale `pathFacts` copy removes a ✓. An Ear placement gives "Placed", never a ✓ (`checkStep` topic branch amended).
- **Migration.**
  - The seed reads only starts > 1 of families with a rung of their own. This is a stated upward bias.
  - It never beats a `test` record: the per-area merge ranks by source class, then by time.
  - `everTicked` starts empty. HEAD's derived "✓ by test" steps show as Placed from this build on, and persisted seals stay.
- **Windows.** The windows read the durable ISO `testsAt` / `lastTestXpAt`. `retestOfferAt` is written when the card is answered. Ear catch-up and domain placements pay the D18 20 XP inside the same window. A test with every section skipped pays nothing and writes no row.
- **Re-test triggers.**
  - For instruments and voice, only the upward trigger ships until current form (H2 §1.7 Stage B) exists. N1L handles over-placement.
  - For Ear, both directions ship. They read the internal Elo median through `earPracticeTier`.

## PM lines
- **§1 table, row "Placed", Source:** "`placedTier` (H2 §1.3), computed by SPEC-LEVEL-TEST §4 (instruments, voice) and SPEC-PLACEMENT §9.1 (Ear)".
- **§2.2, new bullet:** "**Placed:** `placed` = `placedTier` (SPEC-LEVEL-TEST §4.3–4.4; Ear SPEC-PLACEMENT §9.1), a per-area record `{ t, src, at, into? }` or `{ gone }` (SM §4.8 as amended by A-LT-SM-1).
  - Written only by a complete level test with at least one take, self-report, N1L or the migration.
  - It snaps down only; an area with nothing proven below its first tier has no record.
  - A test beats a migration or a self-report. An area the test did not measure keeps its record."
- **§2.6, internal readers:** add "`earPracticeTier` (SPEC-PLACEMENT §9.4), which reads the Ear Elo for the re-test offer only".
- **§2.8, "Not level-ups":** add "a change of `placedTier`, including a lower re-test (SPEC-LEVEL-TEST §5.1)".
- **§3.1, Placement:** "The Ear level test sets `placedTier`: the highest Ear tier whose anchor rating ≤ the area's set rating, for areas with a placing skill only, and no record below every anchor (SPEC-PLACEMENT §9.1); seeded by §3A.4 (SPEC-PLACEMENT §9.2)."
- **§3A.4, last line:** "**The Ear level test** starts each area's anchor skill one rung below its seeded t's anchor rating (`placementPriors`; SPEC-PLACEMENT §9.2)."
- **§3A.8, new first bullet:** "**Level-test rules:** SPEC-LEVEL-TEST (instruments, voice) and SPEC-PLACEMENT §9 (Ear) are canonical: start point, `placedTier`, re-tests (2-tier gap, once per 30 days, durable `testsAt` / `lastTestXpAt`), Placed steps, the durable ✓, what a test writes."
- **§3A.8, voice bullet:** "VoiceLevelTest writes one `test` row at `onDone` when it had takes, and no `recordVocal` (SPEC-LEVEL-TEST §7; TV amendment A-LT-TV-1)".
- **§5.1:**
  - Change the signature to `stepLadder(opened, stars, secured, areaAtTier, placed, everTicked)`.
  - Add the bullet: "**✓ kept:** a step in `Progress.everTicked` keeps its ✓ whatever its live record says; a slide or a 60-day gap shows "refresh" beside it (SPEC-LEVEL-TEST §6.3)."
  - Add the bullet: "**placed** (line by course: "Placed by your test · play / sing / answer it to confirm"): a step in `PathFacts.placedBy` with no own take; hollow, skipped by `nextStep` and `nextForBlock`, not closed for the seal, no XP; it closes by the rules above. A first-step family passed only by `placedBy` is placed, not ticked. An Ear placement never gives a ✓ (SPEC-LEVEL-TEST §6.2, SPEC-PLACEMENT §9.5)."
- **§5.3:** "A Placed step is not closed. A step in `everTicked` counts as ✓. Persisted seals stay."
- **§6.15:** add a row for the summary layout and the per-area confirm copy (SPEC-LEVEL-TEST §4.6, §5.2) and the re-test cards (SPEC-LEVEL-TEST §5.3, SPEC-PLACEMENT §9.4). The summary header is §6.15's "Your starting levels are set" for every test, voice included.
- **§6.16:** "<AxisName> · Placed: Level 3"; Level 0 reads "Placed: First steps"; an unplaced area reads "Not placed yet". **Cite SPEC-LEVEL-TEST §4.6 and SPEC-PLACEMENT §9.1, not SM §8.4.**
- **§10.1:**
  - Step 1: add "`placedTier` seeded from starts > 1 of families with a rung of their own (SPEC-LEVEL-TEST §12 step 2); `drillStartAt` / `drillStartLowered` start empty and `mergeCloudSettings` gains their field merger (§5.2); `everTicked` starts empty, so ladder "✓ by test" shows as Placed (§12 step 3)".
  - Step 1: "A correction lowers `placedTier` only (N1L or a lower re-test from ≥ 2 measured steps)".
  - Step 2: "The old Ear placement becomes `placedTier` per SPEC-PLACEMENT §9.6 (from the `set` events when the row has left `history`; `timing` skipped). Ear placed marks move to the synced `Progress.earPlaced` (§9.5)".
- **§10.1 `PROGRESS_FIELD_CLASS` line:** add "`testsAt`, `lastTestXpAt` (max per course), `everTicked` (union, earliest), `earPlaced` (later `at` per entry, tombstones): class `merge` (TV A-LT-TV-2)".
