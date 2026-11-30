# Relay: SPEC-LEVEL-TEST v2 / SPEC-PLACEMENT v3.1 → SPEC-PROGRESS-MODEL (pending)

These pointer lines should go into PM after v10. SPEC-LEVEL-TEST and SPEC-PLACEMENT §9 are the canonical homes; PM points to them and does not copy them.

## Decisions (technical, made 2026-11-30)
- **Voice test row.** The voice test writes one `test` row with lesson `technique-test` and session `test-voice-c-<ts>`. This follows the owner's decision 6. TV §4.2 and BADGES D8 / B6 (d) need amendments A-LT-TV-1 and A-LT-B-1.
- **Self-report tiers.** new = 0, bit = 1, well = 2.
- **Missed sections.** A section that proves nothing counts as 0 in the area's median.
- **Migration.** Existing "✓ by test" steps become "Placed". There are no users yet, so this is acceptable.
- **Ear D18 window.** Ear catch-up and domain placements pay the D18 20 XP inside the same once-per-30-days window.
- **Re-test triggers.** Only the upward re-test trigger ships until current form (H2 §1.7 Stage B) exists. N1L handles over-placement.

## PM lines
- **§1 table, row "Placed", Source:** "`placedTier` (H2 §1.3), computed by SPEC-LEVEL-TEST §4 (instruments, voice) and SPEC-PLACEMENT §9.1 (Ear)".
- **§2.2, new bullet:** "**Placed:** `placed` = `placedTier` (SPEC-LEVEL-TEST §4.3; Ear SPEC-PLACEMENT §9.1), written only by a complete level test, self-report, N1L or the migration (`src`, SM §4.8)."
- **§2.8, "Not level-ups":** add "a change of `placedTier`, including a lower re-test (SPEC-LEVEL-TEST §5.1)".
- **§3.1, Placement:** "The Ear level test sets `placedTier`: the highest Ear tier whose anchor rating ≤ the area's set rating (SPEC-PLACEMENT §9.1); seeded by §3A.4 (SPEC-PLACEMENT §9.2)."
- **§3A.4, last line:** "**The Ear level test** starts each area one rung below its seeded t's anchor rating (`placementPriors`; SPEC-PLACEMENT §9.2)."
- **§3A.8, new first bullet:** "**Level-test rules:** SPEC-LEVEL-TEST (instruments, voice) and SPEC-PLACEMENT §9 (Ear) are canonical: start point, `placedTier`, re-tests (2-tier gap, once per 30 days), Placed steps, what a test writes."
- **§3A.8, voice bullet:** "VoiceLevelTest writes one `test` row at `onDone` and no `recordVocal` (SPEC-LEVEL-TEST §7; TV amendment A-LT-TV-1)".
- **§5.1:**
  - Change the signature to `stepLadder(opened, stars, secured, areaAtTier, placed)`.
  - Add the bullet: "**placed** / "Placed by your test · play it to confirm": a step in `PathFacts.placedBy` with no own take; hollow, skipped by `nextStep`, not closed for the seal, no XP; it closes by the rules above (SPEC-LEVEL-TEST §6.2)."
- **§5.3:** "A Placed step is not closed."
- **§6.15:** add a row for the lower-start confirm copy (SPEC-LEVEL-TEST §5.2) and the re-test card (§5.3).
- **§6.16:** "<AxisName> · Placed: Level 3" (SPEC-LEVEL-TEST §4.5; SPEC-PLACEMENT §9.1).
- **§10.1:**
  - Step 1: add "`placedTier` seeded from `drillStart` and ✓-by-test moved to `placedBy` (SPEC-LEVEL-TEST §12 steps 2–3)".
  - Step 1: "A correction lowers `placedTier` only (N1L or a lower re-test)".
  - Step 2: "The old Ear placement becomes `placedTier` per SPEC-PLACEMENT §9.6".
