# Review: SPEC-FINGERING v23, round 23 (independent, 2026-11-28)

**Verdict: NOT CLEAN.**

R22-1 is fixed. R22-3 and R22-2 are fixed in principle, and the six minor notes are applied. Two substantive issues remain:
- **R23-1.** The new "due per kind" list leaves out the ordinary staircase cold check of an unpassed withheld item. That brings R21-2's measurement bias back for withheld items below the probe band. The list's last sentence ("due exactly when the feature-off planner would offer it") can't be computed.
- **R23-2.** The excused state is wired into the student's list (`TeacherLoop` ≈ 586), but not into the surfaces the teacher and the student actually act on:
  - the grading inbox still shows "0 %";
  - the Home card keeps the assignment open and marked "Next", so each tap sends another excused submission;
  - an excused submission can hide an earlier pass;
  - the digest's "Don't hold" line has no surface, because B1 is a push with numbers only.

**What I checked:**
- **The spec:** v23 §0, §2.3, §7, §8.1, §9.2.0–§9.2.5, §9.4, §9.5, §11.4, §11.5, §15.1, §15.5, §18 (G3, G12, G20) and the §20 v23 log.
- **Review round 22.**
- **H2 v16:** §1.4, §1.6 and §1.9.
- **SPEC-CLASS-NOTIFICATIONS.he.md:** §3 (A1–B4, B1 "בפוש רק מספרים").
- **SPEC-TEACHER-CLASS.he.md:** 185, 191 and 248.
- **Code:**
  - `cloud/teacher.ts`: `submitResult` 172, `PASS` / `passed` 206–207, `assignState` 214–224 and `inboxOf`;
  - `App.tsx`: `submitAssign` 1474–1485 and the `from === 'assign'` branch 2606–2622;
  - `burnup.ts`, all of it;
  - `classCharts.ts`: `askedMinutes` 52, `assignmentSpread` 68 and `tempoSpread` 88;
  - `ClassCharts.tsx` 77 and 90;
  - `TeacherProgress.tsx` 155;
  - `TeacherLoop.tsx`: `GradingInbox` 388–430 and `MyAssignmentsList` 559–612;
  - `Classes.tsx`: 429 and `doneLately` / `AssignedCard` 575–620;
  - `classes.ts` 70–90 (`perDay`);
  - `keyMatrix.ts`: `cellDue` 156;
  - migration `20261216000000` 330–372 (`done`).

## Round 22: status

| R22 | Status in v23 |
|---|---|
| R22-1: the hold is stranded in the other planner | **Fixed.** Progression is pooled by the main item id (§9.2.1 ≈ 463, §2.3 `item`, §9.4, §11.4, §11.5). The synced `lastPlayed` and the 7-day suspension of the whole hold replace the unbuildable lapse. G12 and G20 cover the cross-planner path. Three small loose ends are listed under minor notes 1–3. |
| R22-2: "excused" can't be built | **Partly fixed.** The submit path, the state and the chart readers are buildable against the code, which I checked. The UI surfaces and the state's precedence are open (R23-2). |
| R22-3: no serving path for exempt takes | **Partly fixed.** Each planner now has an exempt-only visit. The "due" definition is incomplete (R23-1). |
| Minor 1–6 | Applied. The digest placement in minor 6 is not buildable as written (R23-2). |

## Answers to the brief

- **The hold pooled by the main item id, with `lastPlayed` and the suspension.**
  - Sound, and it removes round 22's strand.
  - **G20 ("nothing capped for good"):** now holds on the cross-planner path.
  - **G12:** its R22-1 case is testable.
- **The excused state against the teacher code.**
  - **Buildable:**
    - `submitAssign` called directly: it nulls `activeAssign.current`, so the `takes > 0` branch can't send a second submission;
    - `assignState` gaining `'excused'`;
    - `burnup`, `assignmentSpread` and `tempoSpread` filtering the submission;
    - `askedMinutes` per student: `ClassCharts.tsx` 77 already has the selected student and the assignments.
  - **Not covered:** the readers in R23-2.
- **The exempt-only visit per planner.** The serving mechanism is right. "Due" is not (R23-1).
- **G1, G16, G17, G22, G24:** yes.
- **G4:** yes. The suspension can't re-withhold a sibling, because there is no cap while suspended.
- **G20:** yes.
- **G12:** not until R23-2. Its assertion "the teacher sees 'excused', not 0 %" fails in the grading inbox.
- **G3:** not until R23-1. It models exempt checks "on their due days", and for unpassed withheld items below the band the due set leaves out the take that feeds the staircase.
- **Fingering-take leak:** none found. Fingering takes still go only through `takeFingering()`. `lastPlayed` is set by straight takes only.
- **Legitimate loss:**
  - staircase and threshold-estimate evidence for withheld unpassed items below the probe band (R23-1);
  - an earlier pass hidden behind a newer excused submission (R23-2).
- **Consistency:**
  - H2: consistent once R23-1 is fixed;
  - KS2, SP and IS: consistent;
  - SPEC-TEACHER-CLASS and SPEC-CLASS-NOTIFICATIONS: see R23-2 and minor note 6.
- **Buildable without guessing:** no. The gaps are R23-1 and R23-2.

---

## Substantive issues

### R23-1. "Due, per kind" leaves out the staircase cold check, applies the FSRS rule to unpassed cells, and ends with a counterfactual

**Evidence.**
- **What reaches a withheld item.** Only due exempt takes (§9.2.1 ≈ 465–472). For an **unpassed** item the list has two kinds, and neither serves an item below the probe band:
  - **the counting cold check:** it exists only at the probe band, once the target was first reached (H2 §1.6);
  - **the pass probe:** it needs `cleanBpm` ≥ 0.95 × target (H2 §1.9).
- **Withheld items below the band are common.** By the condition (cap < 0.95 × target and `cleanBpm` ≥ cap − 1 mark), most withheld unpassed items sit in [cap − 1 mark, 0.95 × target). H2 §1.9 plays them an ordinary **staircase** cold check, and H2 §1.4 says "for FSRS and the staircase: every cold take counts". That kind is missing from the list. So for these items:
  - the staircase stops moving;
  - the threshold estimate (half-life 10 days) ages, along with readiness entry and the challenge point (H2 §1.7a);
  - all of this happens for exactly the items with a known slip.

  §9.2.1 claims the opposite ("the threshold estimate's recency weights … keep receiving real evidence"). This is R21-2's bias again, now for items below the band.
- **The FSRS rule is too broad.** The FSRS review probe is "due when `keyMatrix.cellDue` ≤ today". But `cellDue` (`keyMatrix.ts` 156) falls back to `fsrsInit(3, last)` for an item with no `passLog` days, so it also comes due for unpassed items. There it would schedule a probe at 0.95–1.0 × target, far above an item below the band. H2 §1.9 and §4.1 grade FSRS probes for closed cells; `todayPlan`'s `dueClosed` serves closed cells only.
- **The last sentence can't be computed.** "An exempt take is due exactly when the feature-off planner would offer it that day" requires running a counterfactual planner. The on and off runs schedule other cells differently, so the answer is undefined. The sentence also contradicts the list. For example, "the counting cold check is due when the cell is cold today and its pass is pending" makes it due every day, whatever the off-arm rotation would do.

**Fix (§9.2.1 "Due, per kind", §9.2.3 exempt list, G3, G12).**
- **Define "due" from the item's state alone, with no counterfactual:**
  - a withheld item's **first cold take of the day** is due whenever a planner reaches the item. That means the key session's stage order, the old coach's `c.spec`, a list queue, the rotation, or a need-ranked chooser (`todayPlan`, `keyMatrix`, `stretch`) picking it;
  - H2 §1.9 picks its kind and tempo: staircase, counting check, pass probe, confirmation, or the FSRS probe on a due day of a **closed** cell;
  - it is played at most once a day per item, as an exempt-only visit.
- **Need-ranked choosers** may pick a withheld item for that one cold take, and for nothing else.
- **The guard probe** stays as it is (the reserve's pick).
- **Delete the "feature-off planner" sentence.**
- **Restrict the FSRS review probe to closed cells,** matching `dueClosed`.
- **G3** models the staircase take of a withheld unpassed item below the band and reports its threshold-estimate staleness on and off.
- **G12** asserts that such an item gets one cold take at the staircase tempo when a planner reaches it.

### R23-2. The excused state misses the teacher's inbox, the Home card, the precedence over a pass, and its digest surface

**Evidence.**
- **The teacher's grading inbox shows 0 %.** `GradingInbox` (`TeacherLoop.tsx` 392–418) lists every submission with no comment, with `${score × 100}%` and the class `passed(a, s) ? 'ok' : 'low'`. An excused zero-take submission therefore shows as an ungraded "0 %" with "great / good / again" buttons. §9.2.1 changes only ≈ 586, which is the **student's** list (`MyAssignmentsList`). G12's "the teacher sees 'excused: fingering hold', not 0 %" can't be met.
- **The Home card keeps it open, and taps repeat the submission.**
  - `AssignedCard` and `doneLately` (`Classes.tsx` 575–620) treat everything `!== 'passed'` as open, and mark the first one "Next".
  - An excused assignment therefore stays at the top as "Next". Each tap opens the run, which ends at once ("every item is withheld") and sends another zero-take excused submission. Nothing in the spec dedupes this.
  - Each row is a new submission: it fills the inbox and raises SPEC-CLASS-NOTIFICATIONS B1's daily count of new submissions.
- **An excused submission can hide a pass.**
  - `assignState` returns `'passed'` if **any** live submission passed (`live.some(…passed)`).
  - v23 returns `'excused'` when the **newest** live submission is excused, without saying which check comes first. A student who passed, opens the assignment again (a done assignment stays tappable on the Home card for 7 days) and is now withheld would flip from `passed` to `excused`. `burnup` would still count the assignment as closed.
- **The digest has no place for "Don't hold".**
  - SPEC-CLASS-NOTIFICATIONS B1 is a daily **push with numbers only** ("בפוש רק מספרים") plus an in-app mark on "לבדיקה". There is no digest page.
  - "One line per excused student naming the held cell, with a 'Don't hold' action" therefore can't live in the digest. A student's name and a cell name in a push would also break its §1 rules 6–7.
- **Smaller readers, for completeness:**
  - `Classes.tsx` 429 (the teacher's assignment row) needs no change;
  - SPEC-TEACHER-CLASS 191 ("3 מתוך 4 משימות עברו") and the planned `assignment_status` row (185) should leave excused assignments out of the denominator, or list them as a state.

**Fix (§9.2.1 "Assignments", §9.5, G12).**
- **Precedence in `assignState`:**
  1. the teacher's mark on the newest submission;
  2. any live real (non-excused) pass → `'passed'`;
  3. the newest live submission excused → `'excused'`;
  4. otherwise `'sent'`.

  `passed()` and `burnup` never count an excused row.
- **Dedupe:** send no excused submission when the student's newest submission on that assignment is already excused for the same withheld set. Send at most one excused submission per assignment per day.
- **The Home card** (`AssignedCard`, `doneLately`):
  - an `'excused'` assignment is neither "Next" nor done. It shows "On hold: fingering" ("בהמתנה: אצבוע") and sorts after the open ones;
  - tapping it opens its exempt-only take if one is due, and otherwise shows the hold line without starting a run.
- **The grading inbox:**
  - `inboxOf`, or `GradingInbox`, leaves excused submissions out of "to grade";
  - the assignment row shows "Excused: fingering hold" ("פטור: החזקת אצבוע") with the **"Don't hold"** switch (`setAssignOpts` → `dontHold`).
- **The digest:** B1's push stays numbers-only, and excused submissions don't count toward it. "Don't hold" lives on the class page (the assignment row and the inbox), not in the digest. Fix §9.2.1 ≈ 486, §9.5 and the §20 v23 line to match.
- **G12:**
  - the inbox shows no excused row to grade;
  - the Home card shows "On hold" and repeated taps send no second excused submission that day;
  - a pass followed by an excused submission stays `'passed'`.

---

## Minor notes

1. **The suspension and `heldCapBySib`.**
   - §9.2.1's filter (≈ 458) lists hold, `retraining`, not `frozenAt` and not `stoppedAt`. Add "not suspended (today − `lastPlayed` > 7 days)".
   - `heldCapBySib` is rebuilt only "whenever the fingering store changes", but suspension depends on time. Also rebuild it at session start and on a day change.
   - §9.2.4 ("Lifted …") should name the suspension.
2. **Starting and writing `lastPlayed`.**
   - Set it when the hold starts. Unset, it must not read as "suspended".
   - Store it as a **day** and write it at most once a day. A timestamp written on every straight take dirties the `fg:` row on every take, which is the churn §15.2 rejected for `fgDay.played`.
   - Add it to the §15.1 merge bullet (max), next to its field comment.
3. **"Take" vs "straight take".** §9.2.1 says a visit, and the resume, is "any take of the held item", while `lastPlayed` is "any straight take". Say "straight take" in both places. In practice it makes no difference, because R1 puts a straight cold check first.
4. **Fingering visits in the other planner's cell.** ≈ 488 says fingering visits "belong to the hold, pooled". Say whether §7.1 visits run where the held item is played in another cell (for example the key session's A-6 C for an old-coach hold), or only in the held cell. E rises either way, so this only affects how fast the variants progress.
5. **Exempt-only visits and the counting cold check of a non-main item.** H2's counting check is defined on the cell's **main** item. A withheld item that is not its cell's main item (for example a single-hand sibling) has none. Say that it gets its staircase or FSRS cold take only (R23-1).
6. **Per-student burn-up rows** (`ClassCharts.tsx` 90, `TeacherProgress.tsx` 155). With excused rows filtered out they show "0 closed". Add an "excused" tag so the teacher doesn't read it as no progress.
