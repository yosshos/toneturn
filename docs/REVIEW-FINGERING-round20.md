# Review: SPEC-FINGERING v20, round 20 (independent, 2026-11-28)

**Verdict: NOT CLEAN.**

R19-1 is fixed. The per-hand `sibBase` index is correct against `itemIdOf` and `takeDrill`. R19-2 is fixed in principle: bound siblings get the shelving pause, the H10 exclusion, their own attempts, a stated pass delay, and an end for one-cell runs. But the new "bound sibling" object has two gaps that a builder would have to guess at, and the guess changes the measurement:
- **R20-1.** "Bound" is defined per cell, but caps and targets are per item. It is also unclear which target counts.
- **R20-2.** The key session has no hook or time reserve for a bound sibling's attempts window (A-7, A-8).

Both are local wording fixes and need no new research.

**What I checked:**
- **The spec v20:** §0, §1.1, §9.2.0–§9.2.5, §15.1, G1, G3, G4, G12, G16, G17, G22, G24 and the v20 log.
- **Round 19.**
- **Code:**
  - `generate.ts`: `itemIdOf` 393, and the `scales` levels 1–31 plus `MODE_LEVELS` (5519–5720).
  - `keyCoach.ts`: `takeDrill` 255, `pulseBpm` / `setPulse` 266–290, `enter` 327–367 (coord stages: `ks.target = 0`), the closing in `openVisit` 410–460, the coord branch 997, and the exits 1170–1200.
  - `stages.ts`: `pianoScale` and `pianoHarm` 270–310, and stage level ids 392 (`key-${root}-${rung}~${code}`, so each stage is its own cell).
  - `coach.ts`: `timeUp` 425.
  - H2 v16: §1.4 (main item) and §1.6 (V1).

## Round 19: status

| R19 | Status in v20 |
|---|---|
| R19-1 per-hand `sibBase` | **Fixed.** `heldCapBySib[sibBase:h]`, with each take reading the minimum over the hands it actually plays (`ks.sep` included), matches `takeDrill`'s hand override. It covers old-coach levels 1–2 and the "each hand" mode levels. The RH item of a sibling stays uncapped under an LH hold. The examples need small fixes (minor 1, 2). |
| R19-2 bound siblings | **Partly fixed.** Shelving and H10 (§9.2.1, §9.2.5 rule 1, the H2 entry, G22), the pass delay (§9.2.3) and G3 modelling are all present. The gaps are the definition (R20-1) and the key-session placement of the attempts (R20-2). |
| Minor 1 scope | Fixed. The lists are incomplete, but the rule is defined by `sibBase` (minor 2). |
| Minor 2 mode normalisation | Fixed in effect. The citation is inaccurate (minor 3). |
| Minor 3 one clamp | Fixed (§9.2.1, G17). |
| Minor 4 "at the cap" | Fixed (§9.2.2). |
| Minor 5 filter | Fixed (§9.2.1). |
| Minor 6 A-8 held pulse | Fixed (§9.2.1, G17). |

## Answers to the brief

**Which guarantees can be met on every path:**
- **G1 and G16:** yes. The cap only lowers or delays outcomes. The sibling attempts add takes at target, and any excess is reported, as for held cells.
- **G3:** yes once R20-1 says which sibling cells and which target it models.
- **G4:** yes. Sibling attempts follow the §9.2.3 tempo rule.
- **G12:** yes for the cap. The bound-sibling cases need R20-1, and the B-6 case cannot be written (minor 1).
- **G17:** yes for the cap. A bound A-7 or A-8 window needs R20-2.
- **G22:** yes once R20-1 says which cells are excluded.
- **G24:** yes. Siblings never play fingering takes, and `done()` is unchanged.

**Fingering-take leak:** none.

**Legitimate loss:**
- A timed one-cell sibling run ends at its first `capHeld`, so the assignment's minutes have no rule. The spec rejected that same outcome for held cells (minor 4).
- A held cell's own single-hand item of the unflagged hand is still capped (minor 5).

**Consistency:**
- **H2 v16:** consistent once R20-1 is fixed. H2 passes per item and reads the cell's main item for the cold half.
- **KS2:** the amendment entry does not mention sibling windows (R20-2).
- **SP and IS:** consistent.

**Buildable without guessing:** no, in two places: R20-1 and R20-2.

---

## Substantive issues

### R20-1. "Bound sibling" is defined per cell, but caps and targets are per item, and "its own target" is undefined for coord stages

**Evidence.**
- **The definition:** §9.2.1 says "a sibling cell whose target is above the cap it reads". But the cap is read per take, by `sibBase` plus the hands played.
- **Many sibling cells mix items that read different caps, or none.** A cell is family + level id + key (§1.1). Examples:
  - **Level 10:** C major in sixteenths plus C harmonic minor in sixteenths.
  - **Level 13:** harmonic plus melodic.
  - **Level 14:** chromatic, major in 3 octaves and harmonic in 3 octaves.
  - **Levels 16 and 18:** major and minor, parallel and contrary.
  - **Level 1, 2, 15, 17 and the mode "each hand" levels:** R and L items only.
  - So under a C-major LH hold, level 10 C has one capped item and one uncapped item, and level 1 C has one capped item (L) and one uncapped item (R). Whether the cell is "bound" decides its shelving pause and its H10 exclusion. Two builders will decide differently.
- **H2 passes per item:**
  - `passedAt` is set per item;
  - the warm half counts that item's takes;
  - the cold half reads the cell's **main item**: the HT item where one exists, otherwise the last spec (H2 §1.4).
  - The main item may be uncapped while a capped item still needs its pass, as with level 1 C under an RH hold, where the main item is L.
- **"Its own target":**
  - In the key session, A-7 is a coord stage, and `enter` sets `ks.target = 0` (keyCoach 349). So A-7 has no target that "its own probe band" or its attempts could use.
  - A-8's `ks.target` is `stretchTarget(speedNps(tier))`. That is the planner's target, not the H2 target that `passLog` and V1 read.
  - Stages share item ids. A-8 is old-coach level 10's major item, and A-7's 3-octave spec is level 14's item. So a "cell target" is ambiguous across planners.

**Fix (§9.2.1, §9.2.3, §9.2.5 rule 1, H2 entry, G3, G12, G22).**
- **Define boundness per item.** A **bound item** is a sibling item whose hands include a flagged hand and whose H2 target (the catalogue `targetBpm` that `passLog` and V1 read, converted to nps at the item's note value) is above `min over its hands of heldCapBySib`.
- **Attempts:**
  - attempts run per bound item, with that item's target, under Q8 (a);
  - `peDone` is keyed by `itemId` for siblings, so items shared across planners, like A-8 and level 10, get one window per session;
  - KS stage targets (`ks.target`, `stretchTarget`, 0 for coord) are never used for boundness or attempts.
- **A cell is bound** (for the shelving pause and the H10 exclusion) when its main item (H2 §1.4) is bound, **or** any of its items that has not passed is bound. State which rule you choose. The second is the protective reading.
- **Tests:** G12 adds level 10 C and level 1 C under an LH and an RH hold. G3 states that it models a bound item.

### R20-2. The key session has no hook and no time reserve for a bound sibling's attempts window

**Evidence.**
- **The rule:** §9.2.1 gives a bound sibling "its own attempts-only window … at its planner's hooks".
- **The key-session hooks:** §9.2.3 lists only the held cell's hooks: the main scale's closing and the exit of a run rung's visit.
- **A-7:** it is played in the closing (`openVisit` 450). The closing sets `visitBudget = remaining`, and every exit returns `end` (keyCoach ≈ 1187: `timeUp || (ks.closing && leave)`).
  - So a bound A-7 whose attempts are allowed has no yield, and no `budgetMs` in `closingDue`.
  - The window could only follow the held cell's window and A-7's own takes, and a time-up exit ends the session without it.
- **A-8:** it is a speed stage of the scale visit (visit 0), not a run rung. The closing never returns to it, since `a6 = idx.find(kind === 'speed')` is A-6. Nothing defines when its window opens or how its time is reserved.
- **The KS2 amendment entry** says nothing about sibling windows.

**Fix (§9.2.3 "The hook at every exit", the KS2 entry, G12, G17).**
- **A-8 (and any bound sibling stage in visit 0):** its window opens when its visit is left (`leave` = `'done'` / `'budget'`, a held-at-cap, or `closingDue`), before `nextVisit` / `openVisit(closingV)`. Its `budgetMs` is added to the visit budget and to the `closingDue` test, as for run rungs.
- **A-7 in the closing:**
  - the order is: the held cell's window, then A-7 (capped), then A-7's window, then the end;
  - `closingDue` adds both windows' `budgetMs`;
  - the yield-before-the-first-take and the during-the-climb yield ("time left ≤ window + one take") also cover A-7's window;
  - the `≈ 1187` exit opens A-7's window instead of `end` when it is due.
- **Once per session per bound item** (`peDone`, see R20-1).
- **Tests:** G17 adds a 5-minute session with a held A-6 and a bound A-7 that are both allowed: both windows fit, in that order.

---

## Minor notes

1. **The B-6 example is out of scope.** B-6 is a harmonised kind (`hl-*`, `pianoHarm`), not `kind: 'scale'`. In v1 it is never held and never a sibling of a scale cell, so G12's case "a cell without an HT item (B-6) is covered" cannot be written. Use old-coach levels 1, 2, 15 or 17, or a mode's "each hand" level.
2. **The scope lists are incomplete.** §9.2.1 and G12 list old-coach levels 1–4, 8–11 and 13. `sibBase` also catches:
   - level 5 (harmonic minor R/L/RL, a sibling of the key session's harmonic-minor rung);
   - level 14's 3-octave major and harmonic items;
   - levels 15–18, and 16's contrary items;
   - 30 and 31 (six-dim), if those modes have expected fingering.
   Say "for example". Since the rule is by `sibBase`, a builder follows the rule, not the list.
3. **The `itemIdOf` citation.** `itemIdOf` does **not** map a missing `scale` to `'major'`: it pushes nothing when `scale` is undefined and `'major'` when it is set. `scale ?? 'major'` is this spec's own normalisation. The rule is fine; say "following `itemIdOf`'s fields, plus `?? 'major'`" rather than "exactly as".
4. **One-cell sibling runs and assignment minutes.** Ending at the first `capHeld` leaves a timed one-key assignment short. That is exactly the reason §9.2.2 gives for not ending a held cell's one-cell run. Also state that the run's attempts window (if due) comes before the end. Say what the assignment records: for example, the time counts as met with "held" named, or the run continues with the held cell's variants if that cell is in the run.
5. **The held cell's own items.** "The cap is the lowest over the flagged hands … every plain straight take of the cell, on all its items" caps the unflagged hand's single-hand item of a held cell (for example, level 5's or a mode level's RH item under an LH hold). The same item in a sibling cell stays uncapped. Use the per-hand read (`heldCapBySib`) for the held cell's own items too, so both paths agree.
6. **The breadth of boundness.** Rule 1 pauses a bound sibling's shelving count on every visit while its cap is more than 2 marks below its band. This happens even when its own climb never reached the cap, for example a harder motion such as 10ths or formula, whose ability in nps is below the cap. Consider counting the visit unless the cap actually lowered a planned take in it. Either way, G3 should report P(a bound sibling still working past the off arm's shelving day).
7. **The sibling's `preTop`.** "Or it is `preTop`" has no storage: `FingerCell.preTop` belongs to the held cell. Define it as the bound item's `cleanBpm` in nps ≥ 0.95 × its target when the hold started, stored on the held cell (for example `sibPreTop: Record<itemId, number>`), or say it is computed live.
8. **When a sibling cap changes.** §9.2.4 applies a rise "from the cell's next visit". `heldCapBySib` is "rebuilt whenever the fingering store changes", so it could move mid-visit for a sibling played after the held cell's report. Snapshot each take's sibling cap at the start of the sibling's visit.
