# SPEC-EVIDENCE-RULE v1.0 (2026-12-15): one evidence rule for drills, pieces and tunes

Doc status: canonical — the owner's uniform rule for what counts as evidence for a cell, for every kind of material (2026-12-15)

## 0. The rule (owner 2026-12-15)

A skill counts when it was shown **clean, at the item's level and target tempo, in 2 separate sessions** (sessions >= 2 h apart, `COLD_GAP_H`; memory `sessions-not-days`). This is the same rule for every kind of material. Only two things change with the kind: what one *take* is, and what *clean* means for it.

Three numbers, kept apart (they measure different things):

| Number | What it measures | Where it lives |
|---|---|---|
| Clean take | one take's accuracy, by material profile | `VERDICT_PROFILES` (src/engine/drills/analyze.ts): timed drill 100 %, untimed drill 95 %, Harris 90 %, piece run 95 %, sight 85 % |
| Evidence | clean takes in 2 separate sessions | this spec; the R1 cell count (3 clean takes in 2 sessions, SPEC-LEVELS-BY-COMBINATION) is unchanged |
| Sub-area pass | all items, or mean >= 90 with no item < 80 | `passByAverage.ts` (owner 2026-12-15), every area, Repertoire included |

The piece profile's 95 % is not an exception: a whole piece run is 200–600 notes in one go, and its "clean" matches the untimed drill profile. A single formula for all profiles ("errors allowed by length") would be a pass-rule change; it is not made here and may be examined with data at the 2027-01-08 review.

## 1. What a take is, per material

1. **Drill:** one take, as today.
2. **Written piece (classical, or a standard's written melody):** the touch lines of the piece's level (SPEC-PIECE-TOUCH §4) in a whole run.
   - The piece credits its **Touch** cell at **tier = the piece's level** when both hold:
     - (a) it is fully learned (v:2): one whole run at target with every layer clean;
     - (b) the same level's touch lines were clean in an earlier session, in the music stage or an earlier whole run.
   - The coach path almost always supplies (b) on its own.
   - This replaces the earlier "one run is enough" reading (owner 2026-12-15, corrected the same day).
   - A piece is one item in the sub-area, never the whole sub-area.
3. **Jazz standard, improvisation and reharm:** one chorus over the form, graded by that sub-area's own grader. Improv: the constraint is met (memory `improv-constraint-variety`). Reharm: the rules hold (SPEC-REHARM v2, the `rbr` rules).
   - "Clean" is a profile in the same verdict engine, like the Harris profile, with its threshold set when the grader is built.
   - Clean choruses in 2 separate sessions credit the cell at the tune's level. Two different tunes of the same level count, and are preferred because they show transfer.
   - For sub-areas whose only material is repertoire, the tune simply supplies the takes; the rule does not change.

## 2. Build

- **Touch from pieces (first):**
  - a direct-tier evidence path beside `comboTier`, because `exprOpen` is null for pieces (`ownMarks`);
  - it records one Touch evidence entry per session in which (1)(b) held, at the piece's level;
  - the cell credits when entries from 2 sessions exist and the piece is fully learned;
  - no new store: reuse the passLog/cell path; no threshold changes.
- **Improv and reharm choruses on standards:** with SPEC-STANDARDS-LIBRARY §12, after the standards build.

## 3. Tests

- **E1:** a fully learned piece whose touch was clean in only one session does not credit Touch; adding a clean touch session credits it at the piece's level.
- **E2:** the credit never exceeds the piece's level, and moves no level by itself without the sub-area rule.
- **E3:** a drill cell is unchanged (golden).
- **E4:** a piece is one item, so the sub-area pass is still computed by `passByAverage`.
