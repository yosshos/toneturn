# Relay: SPEC-LEVEL-TEST v2.3 / SPEC-PLACEMENT v3.4 → SPEC-PROGRESS-MODEL (pending)

These pointer lines should go into PM after v10. SPEC-LEVEL-TEST and SPEC-PLACEMENT §9 are the canonical homes; PM points to them and does not copy them. Updated for review rounds 1–3 (docs/REVIEW-LEVEL-TEST-round1.md, -round2.md, -round3.md).

## What syncs (round 3)
- Only three things leave a device: result rows, the settings blob (merged on pull by `mergeCloudSettings`), and SM §4.8's `ax:` rows.
- A plain `Progress` field is device-local unless it is derived from rows.

| State | Carrier |
|---|---|
| `placedTier` | `ax:<course>:store` |
| `everTicked` | `ax:<course>:ticked` |
| `drillStart`, `drillStartAt`, `courseStart.*.retestOfferAt` | settings blob, with field mergers |
| `testsAt`, `lastTestXpAt`, the Ear placed marks | derived from result rows |

## Decisions (technical, made 2026-11-30)
- **Voice test row.** The voice test writes one `test` row with lesson `technique-test` and session `test-voice-c-<ts>`, only when it had at least one take. This follows the owner's decision 6. TV §4.2 and BADGES D8 / B6 (d) need amendments A-LT-TV-1 and A-LT-B-1.
- **Priors.** `migrated` and `self` records and the "well" self-report are priors. The first real test replaces a prior from any number of steps. Only `test` / `n1l` records are measured facts. Nothing writes `seed`.
- **What counts.**
  - Only measured steps count, decided per step, with areas read through `LEVEL_HOME`.
  - A section that proved nothing for an area does not enter the median. An area is 0 only when nothing was proven and its easiest measured step was a plain miss in every section.
  - "Almost" is never a miss. It credits tier − 1 only at an "almost" edge.
  - Channel checks raise by max and never count as steps.
  - A re-test lowers a test / n1l record only from ≥ 2 measured section steps.
- **Snap down only.** "Nothing proven" in an area whose first content tier is above 0 writes no record, so H2 §1.7a gating is unchanged.
- **Record merge (round 3).** Per area, by source class (test > n1l > gone > migrated = self), then by time. An n1l or gone record that corrects exactly the record it was computed from (`base`) and is newer wins over it.
- **Test placement rule.** SPEC-LEVEL-TEST §4 (the lower median over the sections that proved something) replaces SM §8.4's "Placement per axis" (A-LT-SM-2).
- **Any ✓ once shown stays.**
  - It lives in the synced `ax:<course>:ticked` rows, merged by union, so it holds on every device.
  - It is written in the session-end result handler, never in render.
  - Path rebuilds keep ticked steps in their units.
  - An Ear placement gives "Placed", never a ✓.
  - A placed step follows the normal ✓ rules once own takes or answers exist, and its quick check confirms it.
- **`drillStart` sync.** Per family, last writer wins on `drillStartAt`; legacy entries merge by max. Traced case: 7 → 4, a stale 7 push, a later test 5 merges to 5.
- **Migration.**
  - The seed reads only starts > 1 of families with a rung of their own. This is a stated upward bias, written as a prior.
  - Voice is skipped without a range.
  - The ticked rows start empty: HEAD's derived "✓ by test" steps show as Placed from this build on, and persisted seals stay.
  - Old Ear placement rows carry no `low`, so they give no placed marks.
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
- **§3A.8, new first bullet:** "**Level-test rules:** SPEC-LEVEL-TEST (instruments, voice) and SPEC-PLACEMENT §9 (Ear) are canonical: start point, `placedTier`, re-tests (2-tier gap, once per 30 days, `testsAt` / `lastTestXpAt` from rows), Placed steps, the durable ✓ (`ax:<course>:ticked`), what a test writes."
- **§3A.8, voice bullet:** "VoiceLevelTest writes one `test` row at `onDone` when it had takes, and no `recordVocal` (SPEC-LEVEL-TEST §7; TV amendment A-LT-TV-1)".
- **§5.1:**
  - Change the signature to `stepLadder(opened, stars, secured, areaAtTier, placed, ownSince, everTicked)`.
  - Add the bullet: "**Order:** closed; ✓ kept (a step in `everTicked`, read from `ax:<course>:ticked`, keeps its ✓ whatever its live record says, with "refresh" beside it on a slide or gap); **placed** (a step in `PathFacts.placedBy` with no own take or answer since the mark's time: hollow, line by course "Placed by your test · play / sing / answer it to confirm", the quick check as its action, skipped by `nextStep` and `nextForBlock`, not closed for the seal, no XP); then the normal rules. An Ear placement never gives a ✓; a passed quick check does (SPEC-LEVEL-TEST §6.2–6.3, SPEC-PLACEMENT §9.5)."
- **§5.2 / §5.3:**
  - "Path rebuilds (the drift rebuild, the demote rebuild, P14) keep closed and ticked steps in their units."
  - "A Placed step is not closed. A step in `everTicked` counts as ✓. Persisted seals stay."
- **§6.15:** add a row for the summary layout, its kept / not-placed copy and the per-area confirm copy (SPEC-LEVEL-TEST §4.6, §5.2), and the re-test cards (SPEC-LEVEL-TEST §5.3, SPEC-PLACEMENT §9.4). The summary header is §6.15's "Your starting levels are set" for every test, voice included.
- **§6.16:** "<AxisName> · Placed: Level 3"; Level 0 reads "Placed: First steps"; a gated unplaced area reads "Not placed yet · opens when you place into it". **Cite SPEC-LEVEL-TEST §4.6 and SPEC-PLACEMENT §9.1, not SM §8.4.**
- **§10.1:**
  - Step 1: add "`placedTier` seeded as a prior from starts > 1 of families with a rung of their own (SPEC-LEVEL-TEST §12 step 2); `drillStartAt` starts empty and `mergeCloudSettings` gains field mergers for `drillStart` / `drillStartAt` (last writer wins) and `courseStart.*.retestOfferAt` (max) (§5.2–5.3); the `ax:<course>:ticked` rows start empty, so ladder "✓ by test" shows as Placed (§12 step 3)".
  - Step 1: "A correction lowers `placedTier` only (N1L with `base`, or a lower re-test from ≥ 2 measured steps)".
  - Step 2: "The old Ear placement becomes a `migrated` prior per SPEC-PLACEMENT §9.6 (from the `set` events when the row has left `history`; `timing` skipped). Placement rows gain `low`, from which the Ear placed marks are derived (§9.5)".
- **§10.1 `PROGRESS_FIELD_CLASS` line:** add "`testsAt`, `lastTestXpAt`, `earPlaced`: class `rebuilt` (derived from rows; TV A-LT-TV-2). `everTicked` is not a field class: it is read from `ax:<course>:ticked` (SM §4.8)".
