# Relay: SPEC-LEVEL-TEST v2.1 / SPEC-PLACEMENT v3.2 → SPEC-PROGRESS-MODEL (pending)

These pointer lines should go into PM after v10. SPEC-LEVEL-TEST and SPEC-PLACEMENT §9 are the canonical homes; PM points to them and does not copy them. Updated for review round 1 (docs/REVIEW-LEVEL-TEST-round1.md).

## Decisions (technical, made 2026-11-30; round 1 updates marked)
- **Voice test row.** The voice test writes one `test` row with lesson `technique-test` and session `test-voice-c-<ts>`, only when it had at least one take (round 1, M11). This follows the owner's decision 6. TV §4.2 and BADGES D8 / B6 (d) need amendments A-LT-TV-1 and A-LT-B-1.
- **Self-report (round 1, M4).** Only "well" is a prior (T2). "new", "bit" and no report keep v1's default start. A `placedTier` with `src` `self` or `seed` is a prior, never a measured fact.
- **What counts (round 1).** Only measured steps count, decided per step. A measured section that proves nothing counts 0 in the area's median. A skipped section, a step this setup cannot measure, or an area no step measured counts nothing and never lowers anything.
- **Test placement rule (round 1, B3).** SPEC-LEVEL-TEST §4 (the lower median over sections) replaces SM §8.4's "Placement per axis" (amendment A-LT-SM-2).
- **Migration (round 1, M6, M7, m4).** The seed reads only starts > 1. It never beats a `test` record: the per-area merge ranks by source class, then by time. Ladder "✓ by test" was derived at render and becomes derived `placedBy`, so nothing is moved.
- **Ear D18 window.** Ear catch-up and domain placements pay the D18 20 XP inside the same once-per-30-days window. The windows read the durable `testsAt` / `lastTestXpAt` (round 1, M8).
- **Re-test triggers (round 1, m8).**
  - For **instruments and voice**, only the upward trigger ships until current form (H2 §1.7 Stage B) exists. N1L handles over-placement.
  - For **Ear**, both directions ship. They read the internal Elo median through `earPracticeTier`.

## PM lines
- **§1 table, row "Placed", Source:** "`placedTier` (H2 §1.3), computed by SPEC-LEVEL-TEST §4 (instruments, voice) and SPEC-PLACEMENT §9.1 (Ear)".
- **§2.2, new bullet:** "**Placed:** `placed` = `placedTier` (SPEC-LEVEL-TEST §4.3; Ear SPEC-PLACEMENT §9.1), a per-area record `{ t, src, at }` (SM §4.8 as amended by A-LT-SM-1), written only by a complete level test with at least one take, self-report, N1L or the migration. A test beats a migration or seed. An area the test did not measure keeps its record."
- **§2.6, internal readers:** add "`earPracticeTier` (SPEC-PLACEMENT §9.4), which reads the Ear Elo for the re-test offer only".
- **§2.8, "Not level-ups":** add "a change of `placedTier`, including a lower re-test (SPEC-LEVEL-TEST §5.1)".
- **§3.1, Placement:** "The Ear level test sets `placedTier`: the highest Ear tier whose anchor rating ≤ the area's set rating, and only for areas with an asked skill (SPEC-PLACEMENT §9.1); seeded by §3A.4 (SPEC-PLACEMENT §9.2)."
- **§3A.4, last line:** "**The Ear level test** starts each area's anchor skill one rung below its seeded t's anchor rating (`placementPriors`; SPEC-PLACEMENT §9.2)."
- **§3A.8, new first bullet:** "**Level-test rules:** SPEC-LEVEL-TEST (instruments, voice) and SPEC-PLACEMENT §9 (Ear) are canonical: start point, `placedTier`, re-tests (2-tier gap, once per 30 days, durable `testsAt` / `lastTestXpAt`), Placed steps, what a test writes."
- **§3A.8, voice bullet:** "VoiceLevelTest writes one `test` row at `onDone` when it had takes, and no `recordVocal` (SPEC-LEVEL-TEST §7; TV amendment A-LT-TV-1)".
- **§5.1:**
  - Change the signature to `stepLadder(opened, stars, secured, areaAtTier, placed)`.
  - Add the bullet: "**placed** (line by course: "Placed by your test · play / sing / answer it to confirm"): a step in `PathFacts.placedBy` with no own take; hollow, skipped by `nextStep` and `nextForBlock`, not closed for the seal, no XP; it closes by the rules above. A first-step family passed only by `placedBy` is placed, not ticked (SPEC-LEVEL-TEST §6.2)."
- **§5.3:** "A Placed step is not closed."
- **§6.15:**
  - Add a row for the per-area lower-start confirm copy (SPEC-LEVEL-TEST §5.2) and the re-test cards (SPEC-LEVEL-TEST §5.3, SPEC-PLACEMENT §9.4).
  - The summary header stays §6.15's "Your starting levels are set".
- **§6.16:** "<AxisName> · Placed: Level 3"; Level 0 reads "Placed: First steps". **Cite SPEC-LEVEL-TEST §4.5 and SPEC-PLACEMENT §9.1, not SM §8.4** (round 1, B3).
- **§10.1:**
  - Step 1: add "`placedTier` seeded from starts > 1 (SPEC-LEVEL-TEST §12 step 2); ladder "✓ by test" becomes derived `placedBy` (§12 step 3)".
  - Step 1: "A correction lowers `placedTier` only (N1L or a lower re-test)".
  - Step 2: "The old Ear placement becomes `placedTier` per SPEC-PLACEMENT §9.6 (from the `set` events when the row has left `history`)".
