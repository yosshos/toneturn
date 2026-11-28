# Review: SPEC-FINGERING v25, round 25 (independent, 2026-11-28)

**Verdict: NOT CLEAN.**

The R24 simplification is the right call. The deletion is complete: outside the §0 and §20 logs and the v25 header, the spec no longer mentions `'excused'`, the Home-card guard, the inbox, `burnup`, `tempoSpread`, `assignmentSpread`, `askedMinutes`, B1 or the digest, and `FingerCell.dontHold` is gone. R24-2 is fixed for the planned exempt-only visits. R24-3 has a real storage path.

Two substantive issues remain:
- **R25-1.** Once withholding is gone, an assignment run of a capped item has no defined end. The safety argument ("submission targets stay uncapped") points at a take the code never plays, so a few capped clean takes can machine-pass the assignment.
- **R25-2.** The manual-play rule still makes a warm or non-main first take "the cold check, uncapped". This is the R24-2 leak on the manual path.

**What I checked:**
- **The spec:** §0, §1.4, §9.2.0–§9.2.5, §9.5, §14.4, §15.5, §17 F6, §18 (G1, G3, G4, G12, G16, G17, G20, G22, G24), §19 Q3 and the §20 v25 log.
- **Earlier work:** review round 24.
- **Other specs:** SPEC-TEACHER-CLASS.he.md principle 1 (≈ 141) and SP's `!` lines (≈ 23, 209, 233).
- **Code:**
  - `teacher.ts`: `passed` 207, `assignState` 215, `AssignOpts`, `setAssignOpts` and `assignOptsFor` 257–271, and `targetBpm`;
  - `App.tsx`: `submitAssign` 1474, `openAssignItem` 1486–1586 (the timed `assignCoach` plan with `scaleFormsFor` forms), the `from === 'assign'` submit 2606–2624 and `onTake` tally 5009;
  - `coach.ts`: `coachAfter`'s one-item, one-key branches 536 and 586, and `nextKeyIdx` 408;
  - migration `20261209000000_toneturn_assignment_opts.sql`;
  - every reader of the assignment `targetBpm` (`classCharts.ts` 94, `ItemHead.tsx` 174, `TeacherLoop.tsx` 584, `weekPlan.ts`).

## Round 24: status

| R24 | Status in v25 |
|---|---|
| R24-1 | **Replaced** by the coordinator decision. The deletion is clean, with no dangling references. **The replacement opens R25-1.** |
| R24-2 | **Fixed for exempt-only visits** (§9.2.1 ≈ 473: cold by `lastSound`, nothing for a non-main item; G3 and G12 corrected). **Still open on the manual path (R25-2).** |
| R24-3 | **Fixed in substance:** one source of truth, per-assignment scope stated, the run awaits its options. Buildability details are in minor notes 1 and 2. |
| Minor notes | Applied. |

## Answers to the brief

- **G1:** holds for item outcomes. It does not hold for the teacher-visible assignment pass (R25-1c).
- **G4 and G17:** not on every path. A sibling-only or `!` one-key assignment that reaches the cap has no defined continuation (R25-1a and b), so "never two straight takes at one tempo" has nothing to test against.
- **G12:** its R24 case asserts "submission-target takes are uncapped", but such takes don't exist in code (R25-1c). Its withholding case asserts "first manual take … is the uncapped cold check" (R25-2).
- **G3, G16, G20, G22, G24:** yes.
- **Fingering-take leak:** none through `takeFingering()`. One uncapped warm straight take remains through manual play (R25-2).
- **Legitimate loss:** a 15-minute sibling assignment can shrink to a few takes (R25-1a).
- **Consistency:**
  - **SP:** `!` is linear, while the one-cell variants rule conflicts with it (R25-1b).
  - **SPEC-TEACHER-CLASS principle 1** ("the machine suggests, the teacher decides") supports the fix in R25-1.
  - **SPEC-CLASS-NOTIFICATIONS:** no longer touched; consistent.
  - **H2 v16, KS2, IS:** no new conflict.
- **Buildable without guessing:** no. See R25-1, and minor note 1.

---

## Substantive issues

### R25-1. Capped items inside an assignment: no defined end of the run, and a machine pass on a few capped takes

**Evidence.**
- **(a) Siblings in a timed assignment.** A timed one-key assignment (`drill:<level>@<key>/<minutes>`) runs the old coach on `[cell, ...scaleFormsFor forms]` (`App.tsx` ≈ 1536). The forms are exactly the cell's `sibBase` siblings.
  - Under v25 a sibling that outside an assignment would be withheld (`cleanBpm` ≥ cap − 1 mark) enters at min(`tempoOf`, cap), which is one or two marks under the cap.
  - It reaches the cap in 1–3 clean takes and is then "held at cap", which ends its run (§9.2.1 ≈ 478, §9.2.2 ≈ 496).
  - Once every step is done, the old coach's one-key branches (`coach.ts` 536, 586) have only one key, so the run becomes a "one-cell run". §9.2.2 then says to continue "with fingering takes only".
  - A sibling has no fingering state ("siblings share only the cap", §9.2.1 ≈ 481), and fingering visits follow the held item, which this assignment may not contain (for example, assignment level 10 C under a hold on level 3 C).
  - So the rest of the teacher's minutes is undefined: the run loops at the cap, against G4 and G17, or ends with no rule. Before v25 this case was withheld and excused, so the gap is new.
- **(b) `!` assignments.** For the held item, §9.2.2's one-cell rule continues with C, B or G variants. But §9.5 says "`!`: no fingering visits or blocks unless pinned", and SP keeps `!` "linear, byte-for-byte". A held item in a `!` one-key assignment therefore has two contradictory instructions.
- **(c) The pass argument rests on a take the code doesn't have.**
  - §9.2.1 ≈ 479, §9.2.3 ≈ 539, G12 and Q3 say that "teacher submission targets stay exempt … so a target take is played at its own tempo".
  - The assignment's `targetBpm` never reaches a run. Its only readers are display (`ItemHead`, `TeacherLoop` 584), `classCharts` 94 and `weekPlan`. No assignment run plays a "submission target" take.
  - `passed(a, s)` is the clean share `s.score ≥ PASS[strictness]`, and `score` = clean/takes over the run's straight takes (`App.tsx` 2618). Fingering takes are excluded by G24.
  - A capped run is a few clean takes at or below the edge, so its score is about 1.0, while the feature-off run climbs into the misses. The capped run can therefore turn the assignment `'passed'` (Home card, burn-up) where the feature-off run would not.
  - G12's "never passes an assignment the existing rule would not pass **on the same real takes**" is true by definition but tests nothing, because the takes are not the same.

**Fix (§9.2.1 "Never inside a teacher assignment", §9.2.2 one-cell rule, §9.2.3, §9.5, `teacher.ts`, G12).**
1. **The end of an assignment run under the cap.** When every remaining item of the run is "held at cap" (or `capHeld`) and its attempts window, if due, is played:
   - **not `!`, and the run contains the held item:** §9.2.2's fingering-only continuation, as now;
   - **otherwise** (`!` unless pinned, or a run of siblings only): **the run ends with the hold line** and submits its real takes and real minutes, with `metrics.fingeringHold`. No variants are played in `!` unless "Positions" is pinned.
   - Say this explicitly, so the §9.2.2 one-cell rule doesn't apply to sibling-only runs.
2. **No machine pass under a binding cap.** In `passed(a, s)`: a submission whose `metrics.fingeringHold.cap` is < 0.95 × the item's catalogue target (or < `a.targetBpm` when the teacher set one) is **not machine-passed**. `assignState` then gives `'sent'`, and the teacher's mark decides. This matches SPEC-TEACHER-CLASS principle 1 and needs no new state. The client is the only reader of `passed`, so there is no migration.
3. **Delete "teacher submission targets" from the exempt list and the argument,** or define them as a take that exists. G12: a sibling-only timed assignment under a hold ends with the hold line after held-at-cap, with no repeated cap take; a `!` held one-key assignment plays no variant unless pinned; a held-cap submission at score 1.0 is `'sent'`, not `'passed'`.

### R25-2. The manual-play rule reopens the R24-2 leak

**Evidence.** §9.2.1 ≈ 475: "the first manual take of the day on a withheld item is the cell's cold check, exempt and uncapped, provided no exempt take of that item was already played today". G12 repeats it.
- **A non-main item** (an LH sibling) never has a cold check of its own: under H2 §1.4 the first cold take of the day belongs to the cell's main item.
- **A main item played manually within 1 h** of any sounding take of its cell (the player has just played its LH item) is warm.

In both cases the rule produces the same uncapped warm take above the cap that R24-2 removed from the exempt-only visits. That rehearses the slip above the edge (RF2 §8.2), and it would also be recorded as a cold result.

**Fix (§9.2.1 ≈ 475, G12).** The first manual take of the day is exempt and uncapped **only when the item is its cell's main item and the cell is cold by `lastSound` (≥ 1 h)**, with no exempt take played today. Every other manual take of a withheld item is capped. G12 cases:
- a manual LH sibling take after the HT item is capped;
- a manual main-item take 20 minutes after its LH item is capped.

---

## Minor notes

1. **The migration's shape (R24-3).**
   - **The old function stays.** `create or replace` with a fifth parameter adds an overload next to the 4-argument `toneturn_assignment_set_opts`. The migration must `drop function … (uuid, text, int, text)` and redo the grants, or PostgREST calls become ambiguous.
   - **Teachers' choices get erased.** The RPC upserts every column, so `TeacherLoop` 154 and `WeekPlans` `sendItems`, which don't know `dontHold`, would reset it to false on any re-send. A class-page switch would also have to resend channel, minutes and ifShort.
   - **Fix:** add a separate `toneturn_assignment_set_dont_hold(p_assignment, p_on)` (and one for `fingering`), or give the new parameters a "keep" meaning for null in the upsert. Constrain `fingering` with `check (fingering is null or fingering = 'pin')`. Extend `toneturn_assignment_opts_for`'s return columns.
2. **Waiting for the options.**
   - "Awaits its options" needs a failure rule: offline, or the fetch rejecting. Use the Home cache (`App.tsx` 516–520); without one, apply the hold (the conservative arm) and say so.
   - Name how `dontHold` reaches the planners on all three assignment paths: the `assignCoach` timed run, the level page (`setDrillsLevel`, `wayIn: 'teacher'`) and the list run (`levelDrills`). "Assignment run" means `drillFrom === 'assign'` with `activeAssign` set.
3. **Copy.** The class page's "fingering hold at ♩N" has no he/en row in §14.4 (G14).
4. **The §0 R20/R21 row** still says "manual play open, first take of the day uncapped as the cold check". Align it with R25-2.
