# Review: SPEC-FINGERING v24, round 24 (independent, 2026-11-28)

**Verdict: NOT CLEAN.**

R23-1 is fixed for main items, and R23-2 is fixed for the precedence, the inbox, burn-up and B1 in principle. Minor notes 1–4 and 6 are applied. Three substantive issues remain:
- **R24-1.** The "On hold" Home card reads the server's `'excused'` state, which lasts until a real submission arrives. Once the item is released (cap rises, "Don't hold", suspension, end of the hold), a tap still "shows the hold line without starting a run". So the assignment can never be redone from the Home card. The submit path after a Home-card exempt take is also undefined, and a partly withheld run can mark the assignment passed on a subset of its items.
- **R24-2.** v24's "a non-main withheld item gets the staircase take" (from R23 minor 5) creates a take H2 never produces. H2 cells have one cold check, the main item's, played first. A single-hand item played after it is warm (`lastSound` < 1 h). Played "exempt, uncapped", it is an uncapped warm take above the cap: a fingering leak, mislabelled as cold evidence.
- **R24-3.** "Don't hold" has no data path. `setAssignOpts` / `toneturn_assignment_set_opts` take only channel, minutes and ifShort. The switch is per assignment, while v24 shows it "per student". The student side fetches the options asynchronously after the run has opened, so the withhold snapshot can be taken before the switch is known.

**What I checked:**
- **The spec:** v24 §0, §9.2.0–§9.2.5, §9.4, §9.5, §15.1, §15.5, §17 F6, §18 and the §20 v24 log.
- **Earlier work:** review round 23.
- **H2 v16:** §1.4, §1.6 and §1.9.
- **SPEC-CLASS-NOTIFICATIONS.he.md:** §4.1–§4.5 and §5.
- **SPEC-TEACHER-CLASS.he.md:** 48.
- **Code:**
  - `cloud/teacher.ts`: `submitResult`, `inboxOf`, `passed`, `assignState` and `setAssignOpts` / `AssignOpts`;
  - `App.tsx`: `submitAssign` 1474, `openAssignItem` 1486–1506 and the `from === 'assign'` branch 2606–2624;
  - `Classes.tsx`: `doneLately` / `AssignedCard` 575–620;
  - `TeacherLoop.tsx`: `MyAssignmentsList` 559–612;
  - `ClassBell.tsx` 50–95;
  - `keyMatrix.ts`: `cellDue` 156 and its use at 147;
  - `todayPlan.ts`: `dueClosed` 85;
  - migrations `20261214000000_toneturn_class_push.sql` (the B1 trigger `toneturn_class_push_on_submit`) and `20261215000000` (the A2 query).

## Round 23: status

| R23 | Status in v24 |
|---|---|
| R23-1 "due" | **Fixed for main items.** "Due" now comes from the item's state alone, H2 §1.9 picks the kind, FSRS is limited to closed cells (consistent with `cellDue`'s `fsrsInit` fallback and with `keyMatrix` 147 setting `due` only for closed cells), and the counterfactual is gone. **The non-main extension is wrong (R24-2).** |
| R23-2 surfaces | **Mostly fixed.** The precedence matches the code's newest-first reading. The inbox exclusion, the burn-up tag and B1 are right in principle. **Open:** the Home card's release path, the submit path after an exempt take, the partial pass (R24-1), and "Don't hold" storage (R24-3). |
| Minor 1–4, 6 | Applied. Leftover wording: §9.2.3 ≈ 577 and G12 R22-1 still say "no take" rather than "no straight take". |
| Minor 5 | Applied, but it introduces R24-2. |

## Answers to the brief

- **G1:** holds for the item record. It does not hold for the teacher-visible assignment pass on a partly withheld run (R24-1c).
- **G3:** not until R24-2. It models "the staircase cold take of a non-main withheld item", which does not exist under H2.
- **G4, G16, G17, G20, G22, G24:** yes.
- **G20 analogue:** the item is never capped for good, but the assignment card can stay "On hold" for good (R24-1a).
- **G12:** not until R24-1 and R24-2. It lacks the release case and asserts the non-main staircase take.
- **Fingering-take leak:** none through `takeFingering()`. There are two uncapped-take leaks on the withhold side:
  - R24-2's warm "exempt" take;
  - R24-1b's Home-card exempt take, which may fall through to App's ordinary `takes > 0` submit.
- **Legitimate loss:** the assignment can't be redone from the Home card after release (R24-1a).
- **Consistency:**
  - **H2:** see R24-2.
  - **SPEC-CLASS-NOTIFICATIONS:** B1 is buildable once the trigger is named (minor 1). The A2, A4 and §4.5 counts need a sentence (minor 2).
  - **SPEC-TEACHER-CLASS:** "teacher digest" in §9.2.3 and Q3 (minor 3).
  - **KS2, SP and IS:** no new conflict found.
- **Buildable without guessing:** no. R24-1 and R24-3 leave real choices to the builder.

---

## Substantive issues

### R24-1. The excused assignment on the Home card: no way back, an undefined submit after the exempt take, and a partial pass

**Evidence.**
- **(a) No way back.** `assignState` is derived from the server's submissions. An `'excused'` state lasts until a later real submission (§9.2.1 ≈ 480: "the assignment reopens once the item is released").
  - The Home card's tap rule (≈ 482) is "opens its exempt-only take if one is due, and otherwise shows the hold line without starting a run".
  - After any release, the assignment's items are no longer withheld, so no exempt-only take is "due" in v24's sense, which is defined for withheld items. The tap shows the hold line, no run starts, no real submission can arrive, and the state never leaves `'excused'`. Releases include:
    - the cap reaching 0.95 × target;
    - the teacher's "Don't hold";
    - the 7-day suspension;
    - retirement or "Stop".
  - The class page's `MyAssignmentsList` (`TeacherLoop.tsx` ≈ 600) calls the same `onOpen` (`openAssignItem`). If the guard is built in `openAssignItem`, the deadlock is everywhere. If it is built in `AssignedCard`, it is only on Home. The spec doesn't say which.
- **(b) The submit after the Home-card exempt take.**
  - By R23-1, the item's first cold take of the day is due whenever it is reached, so the first tap of each day plays one take inside the assignment run (`activeAssign` is set). The run then ends with `takes = 1`.
  - Dedupe forbids a second excused submission when the newest one is already excused for the same set (≈ 481), which is every day after the first.
  - The spec doesn't say whether App then falls through to its ordinary `takes > 0` submit (`App.tsx` 2618: `submitAssign(clean / takes, …)`, with no `excused` flag). If it does, one exempt cold take at the staircase tempo becomes a real submission. If clean (score 1.0 ≥ `PASS`), it closes the assignment as `'passed'`.
- **(c) Partial pass.** A partly withheld one-key run "submits normally if it had takes" (≈ 476). Take level 10 C with its major item withheld: clean minor takes give score 1.0 and the assignment becomes `'passed'` with no trace of the withheld item. This is a teacher-visible measured outcome that can exceed the feature-off run (§9.6, G1).

**Fix (§9.2.1 "Assignments", §9.5, G12).**
- **The card and the open path read the live local state, not the server state.**
  - "On hold: fingering" is shown, and the tap guarded, only while at least one item of the assignment is **currently withheld**. The withheld snapshot is computed with the assignment's `dontHold`.
  - Otherwise the row shows as open (or "Next") and the tap starts the ordinary run, even though `assignState` is still `'excused'`. Its real submission then supersedes the excused one.
  - Put the guard in `openAssignItem`, so the Home card and `MyAssignmentsList` behave the same.
- **An exempt take from an excused assignment is played outside the assignment.** Open it with `activeAssign` unset, as an ordinary exempt-only visit. Alternatively, state that an assignment run whose remaining items are all withheld always ends through the excused path, with `activeAssign.current = null`, and never through App's `takes > 0` submit. Either way, write which one.
- **A partial submission carries `metrics.withheld`.**
  - `passed()` never counts a submission with a non-empty `withheld` list. The state rule treats it like an excused row for precedence.
  - The teacher's row shows its score with "part withheld: <items>".
  - A later full real submission supersedes it.
- **G12:**
  - after release (each of the four releases), the Home card shows the assignment open, and one tap starts the run and sends a real submission that clears `'excused'`;
  - a Home-card tap on a withheld day sends no ordinary submission;
  - a partly withheld run with clean takes is not `'passed'`.

### R24-2. "A non-main withheld item gets the staircase take" is a warm, uncapped take that H2 does not produce

**Evidence.**
- **What H2 says:**
  - "First cold take of the day always refers to the cell's main item" (§1.4);
  - "there is no hand group: RH, LH and HT share one cell" (§1.4);
  - a take is cold only when ≥ 1 h has passed since any sounding take of any item in the cell (`lastSound`);
  - the main item's cold check is played "before any other sounding take of that cell" in every planner (§1.4).
- **The consequence.** A single-hand item of a cell has no cold take of its own in any session in which its cell is reached. It is played after the main item's cold check, so it is warm, with feature off as well.
- **What v24 says.** §9.2.1 ≈ 472 says such an item's "cold take is the staircase take", played in an exempt-only visit, "uncapped (exempt)". The typical case: the HT item plays under the clamp with `cleanBpm` below cap − 1 mark, while the LH item meets the withhold condition.
  - **Built literally,** it is a warm take at the staircase tempo, which can lie above the cap, of the very hand with a known slip. That is the rehearsal above the edge that R2 exists to prevent (RF2 §8.2). It would also enter the staircase and threshold estimate as if it were cold.
  - **Built strictly** (only if cold), it almost never plays, and G3 and G12 test a take that cannot occur.

**Fix (§9.2.1 "Due", §9.2.3, G3, G12).**
- **An exempt take of a withheld item is offered only if it is cold under H2 §1.4 at that moment** (`lastSound` ≥ 1 h for its cell). A non-cold "due" take is not played, neither uncapped nor as a capped substitute (that would be warm practice, which is withheld).
- **A non-main withheld item has no exempt take of its own.** Its cell's cold evidence is the main item's cold check and its closed-cell FSRS probe, as with feature off. Its warm half waits for release, as §9.2.3 ≈ 577 already states.
- **Delete** "(a non-main withheld item included)" from G12's R23-1 case and the matching words in G3.
- **G12:** a withheld LH item in a cell whose HT item was played first that session gets no uncapped take.

### R24-3. "Don't hold" has no storage, no API and an inconsistent scope

**Evidence.**
- **API and storage.** `AssignOpts` is `{ channel, minutes, ifShort }`. `setAssignOpts` calls `toneturn_assignment_set_opts(p_assignment, p_channel, p_minutes, p_if_short)`, and `assignOptsFor` reads only those columns (`teacher.ts` 257–271). §15.5 adds `fingering: 'pin'` and `dontHold: true` to the assignment options, but §17 lists no migration, RPC parameter or type change.
- **Two sources of truth.** §15.1 also stores `dontHold?: string[]` on the student's synced `FingerCell`, but the teacher can't write a student's fingering store. Nothing says who writes it, or which source wins.
- **Scope.** §9.2.1 ≈ 489 shows the switch "per student" on the assignment row and in the inbox. `setAssignOpts` is per assignment, so for a class assignment one student's switch lifts the hold for every student.
- **Timing.** `openAssignItem` sets `activeAssign` and only then fetches `assignOptsFor` asynchronously (`App.tsx` 1502–1506). The run can start, and take its persisted per-visit withhold and cap snapshot (≈ 491), before `dontHold` arrives, so the first visit is wrongly held or withheld.

**Fix (§9.2.1, §15.1, §15.5, §17).**
- **One source of truth.** Add `dont_hold boolean` and `fingering text` to `toneturn_assignment_opts`, with the RPC parameters, the `AssignOpts` type and `assignOptsFor` (dry-run migration). Drop `FingerCell.dontHold`; the student reads the assignment's options.
- **Scope.** State it: per assignment. For one student, the teacher uses a personal assignment. Alternatively, add a per-(assignment, student) row and say so. Make the class-page wording match.
- **Timing.** The assignment run awaits its options, or uses a cached copy, before the first snapshot. G12 covers a run started before the options arrive.

---

## Minor notes

1. **The B1 trigger.** "B1 does not count excused submissions" means changing `toneturn_class_push_on_submit` (`20261214000000`), which queues every submission insert, to skip rows whose `metrics ->> 'excused'` is set. The push's "N waiting for review" count comes from those queue rows. Name the trigger and add the migration to F6.
2. **Other class-notification readers.** Say which way each goes:
   - **A2:** the "due tomorrow" query skips any student with a submission, so an excused one silences the reminder. That is probably right; say so.
   - **"Send a reminder" (A4, §4.8):** it goes only to students who haven't submitted, so excused students are excluded.
   - **The teacher's §4.5 review count and the app badge** come from `ClassBell` → `inboxOf`. Put the exclusion in `inboxOf`, not only in `GradingInbox`, or the bell and the badge still count excused rows.
3. **"The teacher digest" in §9.2.3 ≈ 580 and Q3.** "Held at ♩116 while the fingering settles" has no digest surface: B1 is a numbers-only push, and SPEC-TEACHER-CLASS 48 has only the daily digest and the bell. Map it to the class page's submission row (`fgHeld`), as v24 did for "Don't hold".
4. **Wording.** §9.2.3 ≈ 577 ("no take of the held item") and G12's R22-1 case ("7 days with no take") should say "no straight take", like §9.2.1.
5. **Dedupe.** Once the "same withheld set" clause applies, "at most one excused submission per assignment per day" never fires. Keep one rule, or say that a changed withheld set may send one more, at most once a day.
