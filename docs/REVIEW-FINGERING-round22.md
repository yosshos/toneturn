# Review: SPEC-FINGERING v22, round 22 (independent, 2026-11-28)

**Verdict: NOT CLEAN.**

R21-2 and R21-3 are fixed in principle, and the 8 minor notes are applied. Three substantive issues remain. Each one makes a builder guess, and each guess changes what is practised, measured or shown to a teacher:
- **R22-1.** The shared-id fix caps the held item in the other planner, but nothing there can lift the cap. The 7-day lapse frees only the siblings, has no stored clock, has no end, and contradicts the held-at-cap rule.
- **R22-2.** The "excused" assignment can't be built against the real teacher code. There is no excused state, a run with zero takes submits nothing, the score has no defined value, and the named readers don't work the way the spec says.
- **R22-3.** "Due exempt takes stay offered" has no mechanism. The choosers the spec tells to skip withheld items (`playable`, `c.spec`, list queues, `todayPlan` maintenance) are the same paths that would serve those takes.

**What I checked:**
- **The spec v22:** §0, §1, §7, §9.2.0–§9.2.5, §9.4, §9.5, §9.8, §11.4–§11.5, §15, §18 and the §20 v22 log.
- **Review round 21.**
- **SPEC-HOLISTIC-2 v16 (H2):** §1.4 (the cell key).
- **SPEC-TEACHER-CLASS.he.md:** the class board, the weekly goal and submissions.
- **SPEC-PATH-TODAY-PRACTICE §5.2.**
- **Code:**
  - `stages.ts`: 279–289 (A-4 and A-6 share `{RL, octaves 2}`) and `levelOf` 391.
  - `keyCoach.ts`: `playable` 232.
  - `todayPlan.ts`: `dueClosed` 85–104.
  - `App.tsx`: `submitAssign` 1474–1485 and the `from === 'assign'` branch 2605–2622.
  - `cloud/teacher.ts`: `submitResult` 172, `PASS` / `passed` 206–207 and `assignState` 214–224.
  - `cloud/classes.ts` 88: `perDay`.
  - `engine/classCharts.ts`, all of it.
  - `engine/burnup.ts`, all of it.
  - `TeacherLoop.tsx`: 418 and 494.
  - `quests.ts`: `min10` 61.

## Round 21: status

| R21 | Status in v22 |
|---|---|
| R21-1 shared ids | **Partly fixed.** The held item is never withheld, and one attempts window per session is keyed by the main item id. **Open:** the cross-planner strand moved from the withheld siblings to the held item itself (R22-1). |
| R21-2 clocks | **Fixed in principle.** Only warm and climb practice is withheld, and only the 12-visit count pauses. **Open:** no planner has a way to serve the exempt takes (R22-3). |
| R21-3 threshold, held at cap | **Fixed.** There is one condition, evaluated at the snapshot, and held-at-cap applies to every sibling. One contradiction with the lapse remains (R22-1). |
| R21-4 minutes | **The minutes are fixed:** actual minutes are submitted. **"Excused" is not buildable** (R22-2). |
| Minor 1–8 | Applied. Minor 6 leaves one gap (minor 2 below). |

## Answers to the brief

- **Shared-id handling across the key session and the old coach.**
  - The cap is correct.
  - The `peDone` key is correct (`CoachState.peDone` holds main item ids).
  - What is missing is progression outside the held cell (R22-1).
- **The 7-day lapse.** It is underspecified: there is no field for it, no definition of "visit", no end, and it conflicts with the held-at-cap rule (R22-1).
- **Withholding blocks only warm and climb practice.** Correct as a rule, but not implementable as written (R22-3).
- **The single threshold.** Sound, with no flapping. Because `cleanBpm` only ever rises, the "clean best < cap − 1 mark" release clause can never fire. That is harmless (minor 1).
- **Held at cap, generalised.** Sound for the key session's A-7 and A-8, for `capHeld` in the old coach and for `go(i + 1)` in list runs. G4 holds for siblings, apart from R22-1's contradiction.
- **"Excused" against the real teacher code.** It fails (R22-2).
- **Can the guarantees be met on every path?**
  - **G1, G16, G17 and G24:** yes.
  - **G4:** yes, once R22-1's contradiction is fixed.
  - **G3:** not until R22-3. It models exempt checks that no planner serves.
  - **G12:** not until R22-1. Its cross-planner tests assert the cap but not that the hold can move.
  - **G22:** yes.
  - **G20 ("nothing is ever capped for good"):** fails on the cross-planner path (R22-1).
- **Fingering-take leak:** none found.
- **Legitimate loss:**
  - E, retirement and attempts for a held item played only in the other planner (R22-1);
  - a correct assignment state for the teacher (R22-2);
  - FSRS and cold evidence for withheld items, if a builder follows the "skip" lists literally (R22-3).
- **Consistency:**
  - **H2:** consistent once R22-3 is fixed. The H2 entry already promises the exempt takes.
  - **KS2:** consistent.
  - **SP:** consistent.
  - **IS:** consistent.
  - **SPEC-TEACHER-CLASS:** see R22-2.
- **Buildable without guessing:** no.

---

## Substantive issues

### R22-1. The held item is capped in the other planner, but nothing there can raise or end the cap; the lapse frees only siblings and is undefined

**Evidence.**
- **The two cells are different.** The key session's A-6 C cell is `key-0-scale~A-6` + C (`stages.ts` 391; H2 §1.4: family + level id + key). Old-coach level 3 C is `scales` + level 3 + C. Both play `scales:scale:0:RL:o2`.
- **The spec ties all progression to the held cell.** §9.2.1 says "fingering visits, evidence, E, touch points, retirement and the attempts stay on the held cell". In detail:
  - `fingerEvidence` rows carry the take's own `cell` (§2.2, §2.3);
  - E rises on the held cell's top takes and touch points (§9.4);
  - confirmations need touch point 1 on the held cell (§11.2);
  - §11.5 counts only windows shown for that cell;
  - §11.4's 60-day reversion reads "a cold check" of the cell.
- **The resulting strand.** Take a hold that started in the old coach (held cell = level 3 C), with a player who now uses only the key session:
  - A-6 C and A-4 C are capped and "held" (G12 asserts this);
  - E never rises, because no top take or touch point of level 3 C happens;
  - there is no confirmation or retirement;
  - §11.5 never counts a silent day, since no window is shown;
  - for a non-`preTop` cell, Q8 (a)'s attempts stay disallowed, because the cap is frozen;
  - so the plain climb of the player's main scale stays at E + 1 mark indefinitely.

  The same happens the other way round. This is round 21's strand, moved from the siblings to the held item.
- **The lapse does not help.** It frees only the withheld siblings ("siblings play under the clamp"), and it is also not buildable:
  - **No storage.** `FingerCell` (§15.1) has no last-visit field, and "visit" is not defined: a fingering visit, any take of the cell, or any take of the held item. A device-only reading would lapse on one device while the player visits the held cell on another.
  - **No end.** The spec does not say whether withholding resumes when the held cell is visited again.
  - **It contradicts held-at-cap.** A sibling played after the lapse meets the condition again at its first clean cap take, and §9.2.1's held-at-cap rule says "it is withheld from its next visit". So the lapse undoes itself after one take.
  - **"While sibling items were withheld" can't be measured.** Withholding is derived, not stored.

**Fix (§9.2.1, §9.4, §11.4, §11.5, §15.1, G12, G20).** Recommended: make the hold follow the held item.
- **Pool progression by item.** Takes of the held cell's main item id in any cell count for the held cell:
  - evidence rows: add the item id to the row and pool by it;
  - top takes and touch points;
  - E rises;
  - confirmations and rechecks;
  - §11.5's window and silence count;
  - §11.4's cold-check clock.
  This is the same fingering on the same notes (§1.1 already pools by hand within a cell).
- **Define the lapse on a stored field.** Add a synced `FingerCell.lastPlayed` (merged by max), set by any straight take of the held item in any cell. The lapse holds while `today − lastPlayed > 7 days` and ends at the next such take. While lapsed, the held-at-cap rule leaves a sibling done for the session but does not re-withhold it.
- **Tests:**
  - G12: an old-coach hold on level 3 C, played only through the key session's A-6 C for 10 days, shows E rising and touch points shown;
  - G20: the same player who never answers reaches the §11.5 timeout;
  - a lapsed sibling is not withheld again after a clean cap take.
- **The simpler alternative:** suspend the whole hold, cap included, like `frozenAt`, while `lastPlayed` of the held cell itself is more than 7 days old.

### R22-2. "Excused: fingering hold" can't be built against the teacher code as specified

**Evidence.**
- **A run with no takes submits nothing.** In App's `from === 'assign'` branch (2605–2622), `takes > 0` submits; otherwise `activeAssign.current = null`. A run "whose only items are withheld" ends at once with zero takes, so no submission is sent and no metrics go anywhere. Timed coach assignments (`assignCoach`, 1539) end through the same branch.
- **There is no excused state.** `assignState` (`teacher.ts` 214) returns only `open | again | sent | passed`, derived from the score against `PASS[strictness]` or the teacher's mark. `submitResult` requires a numeric score in 0..1 (172), and the spec gives none:
  - **score 0:** the state is `sent`, which the student and the teacher see as a failed take shown as "0%" (`TeacherLoop.tsx` 418);
  - **score 1, or any passing score:** the state is `passed`, `burnup` closes the item (`burnup.ts` 68), and `tempoSpread` uses the score (`classCharts.ts` 94). Both are false credit.
- **The named readers don't read what the spec says.**
  - `classCharts.ts` reads **snapshot** minutes, not submission minutes.
  - `askedMinutes` (52–56) is class-level, from `opts.minutes` and `dueOn`, with no per-student input. "Treat an excused assignment as asking nothing" therefore needs a new parameter and a new caller.
  - `burnup` and `assignmentSpread` would count an excused student as "below the band" and name them (83).
  - The class board's minutes come from the server's sum of submission minutes (`toneturn_class_detail`). These are correct as long as ≈ 0 is sent.
- **"Excused day by day" has no data structure behind it.** A minutes-a-day assignment is only `perDay` (`classes.ts` 88), which the workout's teacher block reads. No assignment state exists per day to excuse.
- **The v22 log is wrong.** It says this was "checked against `classCharts`, `burnup`". As shown above, those files don't support the text.

**Fix (§9.2.1 "Assignments", §9.5, §15.5, G12). Specify:**
- **The submit path.** When a technique assignment run ends because every item is withheld, App calls `submitAssign` directly, with:
  - score = the actual clean share, or 0 with no takes;
  - minutes = the actual minutes;
  - `metrics = { excused: 'fingering-hold', withheld: [ids] }`.
  This bypasses the `takes > 0` gate.
- **The state.** `assignState` gains `'excused'` when the newest live submission has `metrics.excused`. A later real submission supersedes it, as the code already does newest-first. So the assignment reopens once the item is released, rather than staying "done" for good.
- **The readers:**
  - `burnup` and `assignmentSpread` exclude excused submissions and leave an excused-only student out of the spread (not named as below the band);
  - `tempoSpread` skips excused submissions;
  - `TeacherLoop` shows "excused: fingering hold" instead of a percentage;
  - `askedMinutes`, in the student's own chart, skips assignments whose newest submission from that student is excused.
- **Minutes a day.** While its items are withheld, the workout's teacher block for that assignment is replaced by the hold line, and the digest says so. Drop "excused per day", or define the per-day record it needs.
- **`min10`.** It reads `minutesToday`, which comes from real practice, so it needs no change. Say so instead of naming it.
- **G12:** a zero-take excused run submits with score 0 and `excused`; the teacher sees "excused", not 0%; burnup doesn't close it; a later real pass closes it.

### R22-3. "Due exempt takes stay offered" has no serving path; the listed choosers skip withheld items entirely

**Evidence.**
- **What the spec promises.** §9.2.1 says a withheld item's counting cold check, pass probe, FSRS review probe, confirmation slot and guard probe "stay offered at their own tempo".
- **What the same section tells each planner to skip:**
  - **Key session:** "`playable` skips withheld stages; the closing and visit flow skip them". `playable` (`keyCoach.ts` 232) gates the whole stage, and a KS visit is cold-first, then warm. Nothing serves the cold or probe take alone.
  - **Old coach:** "`c.spec` skips a withheld spec". The spec's cold check is skipped with it.
  - **List-run queues and the SP rotation:** they skip the item.
  - **`todayPlan` maintenance:** this is how a closed cell's FSRS review is served today. `dueClosed` (`todayPlan.ts` 85–104) picks due closed cells for a minutes-budgeted review run, not a single probe. Skipping it removes the FSRS review the spec says continues.
- **Who carries the cost.** If the builder follows the skip lists, R21-2's bias returns: exempt evidence goes missing for exactly the cells with a known slip. If the builder doesn't follow them, the builder has to invent the exempt-only visit.

**Fix (§9.2.1, §9.2.5, H2 entry, G3, G12).** Define an **exempt-only visit** for a withheld item with a due exempt take. It plays only that take, or the H2 probe pair where H2 plays two, and is then left as done:
- **Key session:** `leave = 'done'`, pushed to `ks.finished`;
- **Old coach:** the spec's exempt take, then `c.spec` skips on;
- **List runs:** the item's exempt take, then `go(i + 1)`;
- **`todayPlan` maintenance:** a due withheld closed cell keeps one probe-take slot (≈ one take length) instead of its review minutes;
- **The rotation:** the same.

It does not count toward the 12 visits (already stated). Also define "due" for each take kind, by H2 §1.6 and §1.9 (counting cold check, pass probe, FSRS due, confirmation slot, guard probe). Then G3 and G12 assert that such a take is played on its due day in each planner.

---

## Minor notes

1. **The threshold's "clean best".** Name the field: `cleanBpm`, in nps at the item's note value. Since it only rises, release happens through cap ≥ 0.95 × target, the end of the hold, or the lapse. Say that the "< cap − 1 mark" clause is only for completeness. Also define "cap − 1 mark" in nps: one Maelzel mark below the cap, in the item's note value.
2. **Partly withheld one-key old-coach run** (a timed one-key assignment: level 10 C with its major item withheld and its minor item playable). After the playable spec passes or is `capHeld`, `nextKeyIdx` returns the same key and the run loops. Say that it ends with the hold line once every remaining spec is withheld or `capHeld`, with a normal submission if it had takes and R22-2's excused submission if it had none.
3. **The first manual take of the day.** It is the uncapped cold check only if no exempt take of that item was already played today, for example through R22-3's exempt-only visit. Otherwise it is capped.
4. **The §20 v22 log.** It states that the R21-4 fix was checked against `classCharts` and `burnup`; correct it with R22-2.
5. **The lapse wording.** "While sibling items were withheld" can't be evaluated, because withholding is derived. Drop the clause (R22-1 uses `lastPlayed` only).
6. **The teacher digest's "Don't hold".** Point it at SPEC-CLASS-NOTIFICATIONS' digest. Push stays without teacher text, which is already stated in §9.5.
