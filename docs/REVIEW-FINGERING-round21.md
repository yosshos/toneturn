# Review: SPEC-FINGERING v21, round 21 (independent, 2026-11-28)

**Verdict: NOT CLEAN.**

R20-1 and R20-2 are closed: parking is defined per item, against the H2 catalogue target, and no sibling attempts or windows are left. But the parking rule has four problems that a builder would have to guess at, and each guess changes what gets practised or measured:
- **R21-1.** Parking is keyed by item id, and the held cell's own items are shared with sibling cells. Across planners, a hold in one planner can therefore park the held cell's own item in the other planner.
- **R21-2.** "Clocks paused" has no definition and no storage. As written, it lets H2's guard, current form and readiness lose evidence selectively.
- **R21-3.** Parking also catches items far below the cap. The park and unpark thresholds also contradict each other.
- **R21-4.** "Minutes count as met" puts minutes the student never played into the teacher's measured-minutes data.

All four can be fixed by rewording; none needs new research.

**What I checked:**
- **The spec v21:** §0, §1.1, §9.2.0–§9.2.5, §11.4–§11.5, §15.1, §18 (G1, G3, G4, G12, G16, G17, G22, G24) and §20 v21.
- **Round 20.**
- **H2 v16:** §1.4, §1.6, §1.7 (rank "available", the guard record, shelving per cell, the reserve), §1.7a and §1.9.
- **Code:**
  - `generate.ts`: `itemIdOf` 393, scales levels 1–36, `EXAM_NPS`.
  - `stages.ts`: `pianoScale` 274–289 and `levelOf` 391, where the stage cell id is `key-${root}-${rung}~${code}`, with `~closing` added in the closing.
  - `keyCoach.ts`: `isOpen` / `playable` 224–232, `nextStage` 754.
  - `keyMatrix.ts` `cellDue` 156. The technique FSRS due date is derived from `passLog` days; there is no stored clock.
  - `progress.ts`: FSRS `ReviewEntry`, which serves theory questions only.
  - `todayPlan.ts`: maintenance.
  - `stretch.ts` `due`.
  - `plan.ts` `itemTargetBpm` 172.
  - App `submitAssign` ≈ 1474–1480, which sends `activeSince(t0)` as the submission's minutes.
  - `classCharts.ts` and `burnup.ts`, which read minutes.
  - `quests.ts` `min10`.

## Round 20: status

| R20 | Status in v21 |
|---|---|
| R20-1 per-cell boundness, ambiguous target | **Fixed for the target**: the catalogue `targetBpm` in nps; KS stage targets are never used. **Open for the cell:** H2's shelving count, reserve, "fresh cell" and readiness work per cell, and parking works per item. Round 20 asked for one cell-level rule; v21 gives none. Covered in R21-2. |
| R20-2 key-session sibling windows | **Fixed (moot).** There are no sibling attempts; `playable` can skip parked stages, since stages are independent apart from `after`. |
| Minor 1 B-6 | Fixed in G12. §9.2.1 line 451 still says "(A-6, B-6)" (minor 1). |
| Minor 2, 3, 5, 8 | Fixed. |
| Minor 4 one-cell runs | Replaced by the parking end rule. See R21-4. |
| Minor 6 breadth | **Not moot.** "Target above the cap" is the broad set: almost every sibling of a non-`preTop` hold. See R21-3. |
| Minor 7 sibling `preTop` | Moot. |

## Answers to the brief

**Is parking sound in every planner?**
- **Key session:** yes for A-7 and A-8 of a held A-6.
- **Holds outside A-6:** not defined. A-1–A-5 are siblings too, and A-4 is the held item itself (R21-1).
- **Old coach:** the spec does not say how a level's key passes when one of its specs is parked (minor 6).
- **Siblings that stay unparked:** in the old coach and list runs they have no held-at-cap rule (R21-3).

**Is the pause safe against H2 v16?** No, as written (R21-2).
- **The guard record and current form** lose the looks of exactly the cells where a slip is known. That bias points upward.
- **The threshold estimate** has a 10-day half-life against a fixed prior, so it decays towards the start tempo while the cell is parked. Readiness and readiness entry can then close, a planner effect that §9.6 forbids.
- **V1's 60-day pending expiry and the FSRS due date** run on real time, and the spec stores nothing that could pause them.

**Can parking strand items?** Yes, across planners (R21-1).
- **How:** the held cell lives in one planner, and parking can hide everything of that key and mode in the other planner. The hold then gets no visits and no shown windows.
- **How long:** §11.5's silent timeout never starts, so only §11.4's 60-day reversion ends it.
- **On mic:** holds last long even in the normal case, because E moves only on reports (R21-3).

**Is "minutes count as met" acceptable for teachers?** Not as worded (R21-4).

**Can the guarantees be met on every path?**
- **G1, G16 and G24:** yes. Parking only withholds practice, and it adds no take kind.
- **G3:** not until R21-2 defines what is paused.
- **G4:** at risk for unparked siblings at the cap in the old coach and list runs (R21-3).
- **G12:** needs R21-1.
- **G17:** yes in the key session.
- **G22:** needs the cell-level rule (R21-2).

**Fingering-take leak:** none.

**Legitimate loss:** below-cap, same-fingering sibling practice (R21-3); cross-planner strands (R21-1).

**Consistency:**
- **H2:** see R21-2.
- **KS2:** the entry names only A-7 and A-8.
- **SP:** consistent.
- **IS:** see R21-3.
- **SPEC-TEACHER-CLASS §2 and §6:** see R21-4.

**Buildable without guessing:** no.

---

## Substantive issues

### R21-1. Parking by item id collides with the held cell's own items, which several cells share

**Evidence.**
- **Shared items:** a cell is family + level id + key (H2 §1.4). Item state (`passLog`, `passedAt`, `cleanBpm`, stage marks via `withStage`) is per item id, and one item id appears in several cells:
  - `scales:scale:0:RL:o2` is the key session's A-4 and A-6 (`stages.ts` 283–285) and old-coach level 3 C.
  - A-2's item is level 1 C's L item.
  - A-8's item is level 10 C's major item.
  - A-7's 3-octave spec is level 14 C's major item.
- **The spec's own test assumes this** (G12: "level 1 C's L item is parked" is A-2's item).
- **§9.2.1 parks "sibling items whose catalogue target is above the cap".** For a non-`preTop` hold, the held cell's main item has exactly that property, and it is also an item of sibling cells. So:
  - **Contradiction.** The held A-6's item is parked in A-4 and level 3 C, so its shelving and FSRS clocks "pause" while the held cell plays it every session. §9.2.3 also says "a parked item's pass waits until it unparks", while the same item gets pass-evidence attempts as the held item.
  - **Cross-planner strand.** A hold that starts in the old coach (held cell = level 3 C) makes the key session's A-6 C a sibling stage with that item. All of A-1–A-8 of C can then be parked, the whole scale rung. A key-session player then never plays the held cell. There are no visits, no touch points and no shown windows, so §11.5 never counts a silent day, and the hold ends only through §11.4's "60 days without a cold check". The same happens the other way round (a key-session hold parks level 3 C, level 1 C L and level 10 C in the old coach).
- **The text assumes the hold sits on A-6.** "A-7 and A-8 of a held A-6 are parked" handles only that case.

**Fix (§9.2.1, §9.2.3 "Parked sibling items", §9.2.5, H2 and KS2 entries, G12).**
- **Never park the held item.** An item id that belongs to a held cell is never parked, in any cell or planner. Wherever it is played, it is the held item:
  - capped by the per-hand read;
  - `capHeld` in the old coach, or "held" in the key session;
  - its attempts window counted once per session per item. Key `peDone` by the held cell's main item id, so A-4, A-6 and level 3 C cannot each open one.
  - Its item-level clocks never pause.
- **Lapse when the held cell goes unplayed.** If the held cell has had no visit for 7 days while sibling items were withheld, the withholding lapses: siblings play under the clamp with R21-3's held-at-cap rule. Shortening §11.4's 60-day reversion for held cells to 14 days is the alternative. Choose one.
- **Tests (G12):**
  - a key-session hold, with old-coach level 3 C playing the held item capped, never parked;
  - an old-coach hold on level 3 C: the key session still plays A-6 C, capped and "held";
  - a held cell unplayed for 7 days releases its siblings.

### R21-2. "Clocks paused" is undefined and unstored, and as written it biases H2's evidence; the per-cell rule is still missing

**Evidence.**
- **No storage.** §15.1 has no field for parking. Parking is derived from `heldCapBySib`, so no time span is stored that a reader could subtract.
- **The technique FSRS due date is a pure function of `passLog` days** (`keyMatrix.cellDue` 156; `todayPlan` maintenance; `stretch` `due`). Unless it is shifted, a parked passed cell comes back "most overdue first".
- **Other readers on real time that the spec does not mention:**
  - V1's pending first-clean expiry (60 days, H2 §1.6);
  - the threshold estimate's 10-day recency weights against a fixed prior centred on the start tempo (H2 §1.9). This drifts the estimate down, decays readiness, and can close readiness entry or lower the content edge (H2 §1.7a);
  - the unplayed-due-check and skip share (§1.7 step 6);
  - the struggle step-down's 21-day window.
- **Selection bias.** Parked items get no offered cold checks, FSRS review probes, confirmation slots or guard probes. They are exactly the cells of the key and hand with a known slip above the edge, the cells most likely to miss at the probe band. Removing them:
  - thins the guard record and current form's looks in the direction of success;
  - hides passed cells' looks at tiers with no fresh cell left (§1.7 step 6). The guard was built so that "passes alone can be picked from the easiest of many cells; this record cannot".
- **The cell question is still open.**
  - H2 shelves a cell after 12 visits (§1.7, "cells, shelving and resuming"), and the reserve picks "a working cell" or "a fresh cell".
  - Readiness and the H10 metrics read cells.
  - Level 10 C under a C-major LH hold has a parked major item and an unparked harmonic-minor item, and its main item is the last spec (the minor).
  - Whether that cell's visits count toward shelving, or whether it is H10-excluded, is not stated.

**Fix (§9.2.1 "State kept, clocks paused", §9.2.3, §9.2.5 rule 1, H2 entry, G3, G12, G22). Recommended:**
- **Withhold only warm practice.** Parking withholds only warm and climb practice. A parked item's **due exempt takes stay offered** at their own tempo (§9.2.3's exempt list), exactly as the held cell's own exempt takes already are:
  - its counting cold check and pass probe;
  - its FSRS review probe, confirmation slot and guard probe.
- **What this removes:** FSRS, V1's expiry, the threshold estimate, readiness and the guard record then need no pause and receive no biased gap. Delete "FSRS / review clocks pause".
- **What still pauses:** only H2's 12-visit count. A visit that holds only exempt takes of a parked item does not count.
- **Cell rule:**
  - a cell is **parked**, for shelving and the H10 exclusion, when every one of its unpassed items is parked;
  - a partly parked cell plays its unparked items, and its visits count normally;
  - parked items stay "available" for rank (H2 §1.7) and for the reserve's choice of exempt checks.
- **If the full pause is kept instead,** add `parked: Record<itemId, { since: string; ms: number }>` to the synced store with a merge rule (`ms` by max, `since` by min). List every reader above with its shift: FSRS due + `ms`, the V1 expiry + `ms`, the threshold estimate frozen at `since`, never due while parked. G3 must then report the guard-record and current-form look counts on and off.

### R21-3. Parking catches items the cap never binds, and the park and unpark thresholds contradict each other

**Evidence.**
- **Breadth.**
  - Under a non-`preTop` hold, cap = E + 1 mark is below the held item's target, and most siblings have targets at or above it. Examples: level 8's 10ths reach `EXAM_NPS` 4.2 nps; levels 10 and 33 reach 5.87 nps; level 9 is the formula pattern; A-3–A-5 and A-7 are RL stages.
  - So the rule parks, for the whole hold, items played well below the cap. Examples: 10ths or the formula at 2.9 nps under a 3.7 nps cap; the key session's A-2 LH one-octave stage under an LH hold (G12's own example).
  - That is slow practice with the same fingering, the kind RF2 §8.2 favours. Only practice above the edge rehearses the slip.
  - On mic, E moves only on reports, so the loss can last until §11.5's timeout.
  - The v21 log calls round 20's minor 6 "moot", but the change makes it larger, not smaller.
- **Contradiction.** §9.2.1 parks while "target is above the cap" and unparks at "cap ≥ 0.95 × target". An item with cap = 0.97 × target is parked by the first rule and unparked by the second, so it flaps every visit.
- **Unparked siblings at the cap repeat.** Unparked siblings are those with a target ≤ cap, plus anchors on the over-target climb (SP §2.5). "Held at cap" is defined for held cells and A-8 only. In the old coach and list runs, a sibling whose clamped tempo reaches the cap is replayed at the cap. That adds `stall` and `PLATEAU_TAKES`, triggers `withCeiling` and the matrix rest (a planner effect §9.6 forbids), and breaks G4's no-repeat rule.

**Fix (§9.2.1, §0 R20 row, KS2 entry, G4, G12, G17).**
- **One condition.** An item is parked iff **cap < 0.95 × its target and its clean best (nps) ≥ cap − 1 mark**, so the cap actually binds. It is evaluated at the snapshot (start of the visit or list item).
- **Below the cap:** a sibling below that point plays normally under min(pulse, cap).
- **Held at cap everywhere.** A clean plain take of any sibling at the clamped cap is "held at cap" in every planner, generalising A-8's rule. The visit or list item is left as done, and the old coach marks it `capHeld`: no `stall`, `PLATEAU_TAKES` or `ceiling`, then `go(i + 1)`. The item is parked from its next visit.
- **Fix the log entry** for minor 6.

### R21-4. "Minutes count as met" puts minutes the student never played into the teacher's measured minutes

**Evidence.**
- **What is submitted.** A submission carries real active time: `submitResult(id, score, activeSince(x.t0) / 60000, …)` (App ≈ 1480).
- **Who reads it:**
  - SPEC-TEACHER-CLASS's class board ("measured minutes", sorted by minutes);
  - the weekly class minutes goal;
  - `classCharts.ts` ("minutes a day against what the teacher asked");
  - `burnup.ts`.
- **What breaks:**
  - If "count as met" means submitting the assigned minutes, the measured data is false.
  - A minutes-a-day assignment (SPEC-PATH-TODAY-PRACTICE §5.2) would end at once and count as met every day of the hold.
  - The teacher cannot foresee this, although the teacher's "Don't hold" switch would unpark.

**Fix (§9.2.1 "One-cell sibling runs", §9.5, §15.5, G12).**
- **Submit the actual minutes** (≈ 0) with `metrics.parked = [itemIds]` and the hold line.
- **Mark the assignment "excused: fingering hold"**: done for the student's list, never counted as minutes, never credited to `min10` or any minutes quest.
- **The teacher digest** names the held cell and offers "Don't hold" for that assignment.
- **A minutes-a-day assignment** stays open and is excused per day while parked.

---

## Minor notes

1. **§9.2.1 line 451:** "(A-6, B-6)". B-6 is out of v1 scope; drop it.
2. **Name collision.** "Park" already means the old coach's park path (`weak`, §9.8 item 9), and line 469 says "a parked held cell" in that sense. Call the new state "withheld by fingering hold" in code and text, or rename the old one in this spec.
3. **"Never chosen automatically" should list every chooser:** `todayPlan` maintenance, `keyMatrix` need and suggestions, `stretch` `due`, the path's next step, the guard reserve and the challenge-point draw. Checkpoints and the level test stay exempt and still include parked items at target (§9.2.3).
4. **Rank "available".** State that parked items stay available (H2 §1.7). Otherwise breadth denominators and "available keys" move with every hold.
5. **Resume.** The per-visit cap and park snapshot must be saved in `KsState`, `CoachState` and the queue save, so that a reload mid-visit does not re-derive it (never-lose-progress).
6. **Old coach with several specs.** Say how `c.spec` skips a parked spec and whether the key can pass while one spec is parked. The likely answer: not until it unparks; the coach moves to the next key.
7. **Manual parked takes.** Say that the first manual take of the day is still the cell's cold check, which is exempt and uncapped. "A parked manual take is capped" reads as if it capped the cold check too.
8. **G3:** report the distribution of parked durations (MIDI and mic) and, under R21-2's recommended form, the exempt checks of parked items.
