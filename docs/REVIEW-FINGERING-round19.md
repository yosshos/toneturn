# Review: SPEC-FINGERING v19, round 19 (independent, 2026-11-28)

**Verdict: NOT CLEAN.**

R18-2 and all four of round 18's minor notes are fixed. R18-1 is fixed for the case round 18 named (A-7 and A-8 of a held A-6), but the sibling design that v19 introduces has two substantive gaps:
- **R19-1.** `sib` takes the hands of the cell's **main item**, so it misses the purest siblings: single-hand items of the flagged hand. It is also undefined for cells with no HT item.
- **R19-2.** Capped sibling cells get the cap, but none of the protections the held cell has: the shelving pause (§9.2.5), the H10 exclusions, a stated pass delay or attempts, and G3 modelling. The hold can now shelve or flatten cells that are not held, which §9.6 forbids.

Both are local fixes and need no new research.

**What I checked:**
- **The spec v19:** §1.1, §5.5, §9.2.0–§9.2.5, §9.6, §15.1 (`FingerCell.sib`), G3, G4, G12, G17, G22, G24 and the v19 log.
- **Round 18.**
- **Code** (unchanged since round 18; the last code commit is 6baed33e):
  - `stages.ts`: `comfortKey` 90, `ofComfort`, `lastCleanNps`, `markAbove` 166, `upLimit` 175, and `pianoScale` / `pianoHarm` 270–310.
  - `keyCoach.ts`: `takeDrill` 255 (the `ks.sep` hand override), `pulseBpm` / `setPulse` 266–290, `comfortOf`, `enter` 327–370, the closing branch of `openVisit` 425–460, the coord and speed clean branches 1000–1100.
  - `generate.ts`: `itemIdOf` 393, and the `scales` family levels 1–13 (around 5607).

## Round 18: status

| R18 | Status in v19 |
|---|---|
| R18-1 sibling stages | **Partly fixed.** A-7 and A-8 of a held RL A-6 match on `sib`, which is correct. Gaps: R19-1, R19-2, and minor notes 1, 3 and 6. |
| R18-2 unbounded closing step | **Fixed.** `upLimit(prev)` appears in the step rule, the start, the later-take branch, the KS2 entry, G4 and G12 (the ♩126 case). In code, `upLimit` is never under one mark (`stages.ts` 175). I swept the eighths ↔ triplets flips over ♩60–208: in every case the first mark ≥ 2 ♩ above `prev` lies within `upLimit(prev)` when the next Maelzel mark is under 2 ♩ (for example, eighths ♩88 → triplet ♩63, and triplet ♩63 → eighths ♩100). So the bound never ends a climb that has a legitimate one-mark rise. There is one wording leftover (minor 4). |
| Minor 1 attempt grid | Fixed (§9.2.3). |
| Minor 2 KS2 rule 3 | Fixed (KS2 entry). |
| Minor 3 "almost" counter | Fixed (§9.2.2). |
| Minor 4 header | Fixed. |

## Answers to the brief

- **Are the siblings correct?** `sib = family:kind:scale:key:hands` matches, in code terms, `itemIdOf`'s family, kind, key and hands plus the scale or minor flag. It ignores octaves, motion, variant, `perBeat`, articulation and swing.
  - **Correctly caught.** Same per-hand fingering at the same pitch classes:
    - A-7 and A-8;
    - old-coach levels 3, 4 (contrary), 8 and 13 (a 3rd, 6th or 10th apart; minor contrary), 9 (formula), 10 (4 octaves in sixteenths) and 11 (rhythm variants);
    - the HT items of the mode levels.
  - **Correctly excluded:**
    - broken or double 3rds, triads and 7ths (`hl-*` kinds);
    - other modes;
    - melodic vs harmonic minor;
    - chromatic.
  - **Unrelated items capped:** none found.
  - **Real siblings missed:** single-hand items (R19-1).
  - **Wording:** G12 calls the set "octave siblings", which undersells it (minor 1).
- **Key session, old coach and list runs:** the same `sib` string works across all three, because key-session items use the `scales` family and the same `itemIdOf` (A-4 and A-6 even share old-coach level 3's item id). This holds within R19-1's limits.
- **G1 and G16:** satisfiable. The cap only lowers or delays outcomes. The excess from the attempts is reported, as before.
- **G3:** satisfiable for the held cell, but it does not model capped siblings (R19-2).
- **G4 and G12:** satisfiable. G12 needs R19-1's single-hand case and R19-2's sibling shelving case.
- **G17:** satisfiable for A-7 and A-8 (with minor 3).
- **G24:** satisfiable. `done()` is unchanged.
- **Fingering-take leak:** none.
- **Legitimate loss:** sibling passes are blocked for the whole hold, unstated and without attempts (R19-2).
- **Consistency:**
  - **H2 v16:** inconsistent for siblings (shelving and H10, R19-2).
  - **KS2, SP and IS:** consistent.
- **Buildable without guessing:** no, in two places:
  - the `sib` of a cell with no HT item;
  - a one-cell sibling run in the old coach (R19-2).

---

## Substantive issues

### R19-1. `sib` uses the main item's hands, so single-hand siblings of the flagged hand escape the cap

**Evidence.**
- **The rule today:** §9.2.1 and §15.1 store one `sib` per cell, "the main item's". The main item is the HT item (§1.1), so a held cell's `sib` always ends in `:RL`.
- **What is missed.** Single-hand items in other cells play the flagged hand's fingering alone, at the same pitch classes:
  - old-coach `scales` level 1 and level 2 ("each hand, 1 / 2 octaves");
  - the mode levels' "each hand" levels;
  - the key session's A-1 and A-2.
- **The `ks.sep` case:** a hands-apart take of a sibling stage is also missed. `takeDrill` (keyCoach 255) overrides `hands`, so the take's `sib` ends in `:R` or `:L`.
- **Why it matters:** these items usually reach higher tempi than HT, so the flagged LH can climb level 2 above E. That is exactly the slip rehearsal R2 exists to prevent (RF2 §8.2), in the player's weaker hand.
- **The undefined case:** cells with no HT item have no defined main item, and so no `sib`. Examples are the key session's B-6 (R and L items) and old-coach levels 1 and 2. A builder must guess.
- **The over-cap:** a single `sib` also caps the unflagged hand's single-hand items, when they share the main item's hand.

**Fix (§9.2.1, §15.1, G12, G17).**
- **Store a base, not a `sib`:** each cell stores `sibBase = family:kind:mode:key`.
- **Index per hand:** `heldCapBySib[sibBase + ':' + h]` = the lowest cap (E_h + 1 mark) over held cells for each **flagged hand h**.
- **A take's cap:** a take with hands H is capped at the minimum over h ∈ H (RL reads both R and L).
- **The take's hands:** these are the hands actually played, including `ks.sep` overrides.
- **No main item needed:** this needs no main item, so cells without an HT item are covered too.
- **G12:** a held LH never lets old-coach level 2's LH item exceed the LH cap, and its RH item stays uncapped.

### R19-2. Capped siblings lack the held cell's measurement protections

**Evidence.**
- **The protections are keyed to "held cells" only:**
  - **Shelving:** §9.2.5 rule 1 pauses the 12-visit shelving count for a held cell that cannot pass.
  - **H10:** H10 (§9.2, G22) excludes held cells from the flat-rank slope and the appropriateness metric.
  - **Passes:** §9.2.3 gives held cells attempts and states their pass delay.
  - **Simulation:** G3 simulates held cells only.
- **Siblings are their own cells.** They are their own H2 cells (family + level id + key), with their own targets: A-8 has `speedNps(tier)`, and old-coach levels 8, 10 and 13 have SN-based ranges.
  - Under the cap they cannot reach the target for the whole hold, and they get no attempts.
  - Their visits still count toward shelving, and their capped tempi feed the slope.
  - So a hold on C major A-6 can shelve C major level 10, or flatten its slope. §9.2.5 calls this "a feature effect §9.6 forbids".
- **Old-coach one-cell runs are undefined:** "Old-coach and list-run siblings follow their planner's held-at-cap rule". For a one-cell run, that rule is "continue with fingering takes only", but a sibling has no fingering state, ladder or R1 cold check of its own. A builder must guess.

**Fix (§9.2.1, §9.2.3, §9.2.5, the H10 bullet, the H2 amendment entry, G3, G12, G22).**
- **Bound cells.** Define a **bound sibling**: a sibling cell whose target is above the cap it reads.
- **Shelving and H10.** Rule 1 of §9.2.5 and the H10 exclusions apply to bound siblings exactly as to held cells. They are reported apart as "capped siblings: n, days".
- **Passes.**
  - **Recommended:** a bound sibling's pass waits until the hold lifts or its cap reaches its own probe band. State this in §9.2.3's honest delay.
  - **Alternative, an owner choice:** give bound siblings their own attempts window under Q8 (a), with their own target.
- **One-cell runs.** A sibling's `capHeld` ends its run with the hold line. It never plays fingering takes, since those belong to the held cell.
- **Tests.** G3 models one held cell with an open bound sibling. G12 asserts the shelving pause for a bound sibling.

---

## Minor notes

1. **Scope wording.** G12 says "octave siblings"; say "same key, mode and hands: any octave count, motion (contrary, a 3rd, 6th or 10th apart, formula), rhythm variant, note value or articulation". This makes it explicit that capping level 11's rhythm variants is intended, consistent with capped rate-keeping feels. B, C and G structures stay the only takes allowed above the cap.
2. **Normalise mode** as in `itemIdOf`:
   - `scale ?? 'major'`, plus the `minor` flag;
   - key = the tonic pitch class mod 12.
   - Otherwise the key session's major (no `scale` field) and an explicit `'major'` could differ.
3. **State the sibling clamp generally:** every sibling take = min(the planner's pulse, cap). "A-7 starts at min(0.75 × `lastGood`, cap)" read literally ignores `enter`'s max(`comfortOf`, `flow`). `comfortOf` uses the shared `comfortKey`, the last clean tempo in any key × 0.9, and a clean attempt at target can put that above the cap. The clamp must apply:
   - at both A-7 specs (3, then 4 octaves);
   - at A-8's entry, which has no `from`.
4. **"At the cap" (§9.2.2, the minor 1 definition)** still reads "no qualifying mark ≤ the cap". Since v19 put `upLimit` into the step function, a case blocked by `upLimit` alone reads as "at the cap" / "reached the cap today", and so would open a cap visit. Say that "at the cap" ignores the `upLimit` clause, and that a block by `upLimit` alone only ends the climb.
5. **The `heldCapBySib` filter:**
   - include only cells with `hold`, in state `retraining`, without `frozenAt` (§9.2.5 rule 2: "kept but not applied") and without `stoppedAt`;
   - apply the teacher's `dontHold` per session for that assignment's siblings too;
   - keep exempt takes and checkpoint runs exempt for siblings.
6. **A-8 "held at cap":** define it as A-8's own climb (`gradedUp` → `setPulse`) clamped to the highest sixteenths mark ≤ the cap. It is held when the clamped pulse equals the take just played. The step function is not used there.
