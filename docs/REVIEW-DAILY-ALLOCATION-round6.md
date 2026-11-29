# Review: SPEC-DAILY-ALLOCATION v6, round 6 (independent)

**Reviewed.** docs/SPEC-DAILY-ALLOCATION.md v6 at commit 8f5dd785 (1179 lines), branch `redesign-v2`. During the review HEAD moved to 9285313b (5 code commits, no doc changes to DA, H2, SM, PM or ANALYSIS-PATH-ROLE). Code citations are checked at both 57a9c963 (the spec's pin) and 9285313b (HEAD). Read-only: no spec or code was edited.

**Method.**
- **Writer's harnesses re-run** from `da7\`:
  - `run7.mjs`, `worked7.mjs` and `ledger7.mjs` reproduce `out7.txt`, `outW7.txt` and `outL7.txt` **byte-identically**: 288 200 sweep cases with 0 errors, the 11 worked days, and 32 seeds.
  - `tests\pathspeed7.test.ts` passes, with the numbers of `outP7.txt`.
- **My own models**, in `C:\Users\user\AppData\Local\Temp\claude\c436aed9916024df\7d95a6bd-c8e4-46b3-b5db-c36d5288cc2e\scratchpad\r6\`:
  - `ledgerS.mjs`: a copy of `ledger7.mjs` with four switches.
    - `SLOW`: an honest slow learner. Each axis has a take-time multiplier U(1, 1 + SLOW), and "fed" is decided by take count against `minTakes` (§11.1), not by minutes.
    - `SWITCH`: an honest learner who splits 30 % of days across two devices. The second device has its own `WorkoutRun`, which is a per-device slot (App.tsx:2933 `loadSlot`), and replays the plan from its start.
    - `DAYCLAMP`: the clamp applied per day and axis across devices.
    - `REV`: the review block in the fixed cost.
  - `subdaily.mjs`: carried checks with the A7 guard at **sub-daily** paces, using the writer's own `allocate` / `shapeSegments`.
  - `earF.mjs`: F left on the Ear and Voice presets, by due count.
- **Rebuilt from the text.** I compared §3.6, §4.2 rules 1–2 and 6, §7, §9.1–§9.3a and §11.1 line by line with `shape7.mjs` / `ledger7.mjs`.
- **Cross-spec.** I read these against v6:
  - H2:106, :128, :138, :139, :142, :228–232, :891, :1212;
  - SM:660–668;
  - SPEC-PROGRESS-MODEL v1 (PM) §2.2–§2.3, §3.2–§3.3, §5 and Appendix A-DA;
  - ANALYSIS-PATH-ROLE §1.1, §5 and §6.

## Verdict: **NOT CLEAN**

**Round 5's four blockers are fixed at the daily pace, and the harness reproduces.** These are now in place: the segment clock and budget clamp, a vocal warm-up on every voice day, Range's floor sized by the warm-up, the A7 guard, "offered" at the first fed take, and Q17 cells treated as due checks.

**Five problems remain:**
- **S1.** The Ear design under A+ contradicts the approved progress model (PM §3.3). The merged checkpoint and promotion round has no slot and no minutes, and the Ear path capacity figure ignores A3.
- **S2.** "Fed" is a cliff for honest slow learners. The 2-minute By ear and Sight-reading doses have about 5 s of slack. A follower only 5 % slower than the cost constant breaks ±20 % and DA-LED-10. The harness hides this because it decides "fed" by minutes. Honest device-switchers also break DA-LED-10.
- **S3.** The A8 trigger, "first fed take of any kind in the course", is undefined. It leaves cross-course and out-of-Today bad-day routes open. The picker harness is arithmetic, not a model.
- **S4.** The A7 "≤ 2 sessions" bound holds only at the daily pace. At sub-daily Voice paces, Range checks back up for up to 23 days.
- **S5.** DA is not aligned with PM's A-DA amendments (lag source, rank = level) or with PM's level-section path ("which current unit").

---

## Round-5 issues: status

| # | Status | Note |
|---|---|---|
| S1 granularity / segment clock | **Fixed** | The clamp, pieces, pause, active seconds, cost per take and the idle guard against real time are all defined. The harness follower is 0.0000 by construction: planner-ended pieces return B (ledger7.mjs:120–121). Residuals: the C formula contradicts the text for underrun pieces (minor 1), and the per-device clamp (S2b). |
| S2 Voice Range starved | **Fixed at the daily pace** | At the presets Range is on time 33 / 37, 40 / 43 and 28 / 34, with backlog ≤ 2 (out7:63–79). The vocal block is first on every voice day: `check()` has no Range condition (shape7.mjs:222). The warm-up avoids Range items with a due check (:129), and its items count toward Range's `minTakes` (§11.1). Residual: sub-daily paces (S4) and the SOVT fallback line (minor 5). |
| S3 A8 dodge | **Partly** | The trigger moved to the first fed take, and the H2 amendment block is written. But the trigger's terms are undefined and other routes remain (S3). |
| S4 Q17 cells cold | **Fixed** | Worked day 4 warms on Harmony #2 with the cells on #0 / #1 (outW7). The sweep shows 115 280 cells, 100 % in the check pass and 0 warm-ups on their exercise. Residual: H2:139 within a session (minor 4). |

**Round-5 minor notes.** 13 of 15 are folded as Appendix B00 says. Two are not:
- **#5.** Rule 2 now describes the fallback, but it cites "(worked day 5)". Worked day 5 shows a normal 2-minute check block (`checks 2[technique:2] · warmup 2 · keys 6`), not the first-visit fallback (minor 2).
- **#14.** The re-pin is correct at 57a9c963, but HEAD has since moved (minor 3).

---

## Re-run numbers

| Claim | Re-run | Holds? |
|---|---|---|
| Sweep 288 200, 0 errors; Q17 100 % in the check pass, 0 warm-ups on their exercise | identical | yes, for what `check()` tests |
| Worked days 1–11 | identical | yes. Day 5 is cited for the wrong rule (minor 2) |
| 56-day runs, carried checks, ≤ 2 sessions (heavy ≤ 2, backlog ≤ 5) | identical | **daily paces only.** No sub-daily run carries checks (S4) |
| Ledger §9.8 (follower 0.0000; over 0.186 Ear; under 0.170 piano; binge ≤ 12; lapse 0.50) | identical | yes, as modelled. "Fed" is decided by minutes (ledger7.mjs:188), so a follower is always fed (S2). Reviews are not in the plan (minor 6) |
| Bad-day picker 13.4 %, above the gate in 89 % | identical | the run7.mjs:169–181 loop marks every due check of the worst 4 of 30 days as unplayed, so the result is 4 / 30 by construction (S3) |
| Ear capacity 53 / week at 20 | identical | counts every segment minute as a path step (pathspeed7.test.ts:34–35), against A3 (S1) |

**My stress runs** (`r6\`, 32 seeds; worst seed, with the median in brackets):

| Profile | Piano 30 | Guitar 25 | Voice jazz 25 | Ear 20 |
|---|---|---|---|---|
| Slow follower, takes 1.00–1.05 × the constant | **0.195** (0.097); \|r\| **0.44** | **0.238**; \|r\| **0.52** | — | 0.000 |
| Slow follower, 1.0–1.2 × | **0.197**; \|r\| 0.46 | **0.238**; \|r\| 0.56 | 0.037; 0.11 | 0.000 |
| Slow follower, 1.0–1.6 × | 0.197; 0.46 | 0.238; 0.56 | — | **0.260**; \|r\| **0.67** |
| Slow 1.0–1.6 ×, By ear / Sight-reading exempted | 0.000 | 0.000 | — | 0.043; 0.20 |
| Device-split follower (30 % of days, per-device clamp) | 0.070; \|r\| **0.45**; Time / Touch lines **0.18** | — | — | 0.058; \|r\| **0.36** |
| Same, clamp per day and axis | 0.000; 0.000 | — | — | 0.000; 0.000 |
| Reviews in the plan (REV): over / under | 0.155 / 0.167 | 0.164 / 0.133 | — | 0.162 / 0.090 |

**Sub-daily carried checks** (`subdaily.mjs`, 16 seeds × 84 days, the writer's shaper, with the A7 guard on):

| Run | p = 0.25 (normal): oldest wait, backlog | p = 0.6 (the writer's "heavy"): oldest wait, backlog |
|---|---|---|
| Voice jazz 10 × 3 | 7 days, 2 (Range) | **23–25 days, 8 (Range)** |
| Voice pop 10 × 3 | 5 days, 2 | **14 days, 7 (Range)** |
| Voice jazz 15 × 5 | 3 days, 2 | 7 days, 7 (Range) |
| Piano jazz 10 × 3 | 7 days, 2 | **14 days, 4** |
| Guitar pop 10 × 3 | 5 days, 1 | 7 days, 2 |

---

## Substantive issues

### S1. Ear under A+ contradicts PM §3.3: the merged checkpoint and promotion round has no slot, and the capacity is overstated

**Where:** DA §3.6 "Ear: the path stays the content sequencer" (lines 261–264), §4.3 worked day 10, Appendix D A3 item 4 (1162), §5.1 Ear exam 15 (348, 361). PM §3.3 (lines 300–313) and PM §5 "Unit seal" (456).

**Problems.**
- **(a) The shape contradicts PM.** PM §3.3 is approved today. It defines the round as:
  - a block "offered **at the start of the next Ear session** after an area becomes ready";
  - "10 items, about 2–3 minutes, all at tier `t`" of **one area**, with ≥ 3 topics of that area interleaved;
  - one that "never interrupts a running block".

  It replaces the unit checkpoint **only** "when the area's next level coincides with a unit end". DA instead dissolves the merged checkpoint into the new-item slots of **every** axis's segment ("its mixed questions are items on the segments' axes"), and assumes the two always merge. So DA has:
  - no round block;
  - no per-area 10-item run;
  - no case for a unit checkpoint that does not coincide with a level.
- **(b) No minutes.** The round needs 2.5 min of 15-s answers in one area. That exceeds a 2-minute Ear floor segment. F has no room on the preset days that carry reviews (`earF.mjs`):

  | Preset | F at due = 0 | due = 1–3 | due = 9–20 |
  |---|---|---|---|
  | Ear exam 15 (the v6 preset) | 3 | 1 | **0** |
  | Ear 20 | — | 4 | 2 |

  The v6 cut of Ear exam from 20 to 15 rests on "Ear has no concept line". PM gives Ear exactly such a line: one round at the start of a session. That cell of §5.1 is therefore unproven.
- **(c) The capacity ignores A3.** `pathspeed7.test.ts:34–35` counts ⌊(segment − its check pass) ÷ 1.5⌋ steps per axis-day. That treats every non-check minute as path steps, while A3 gives:
  - item 2, the guard reserve;
  - item 3, a confirmation slot;
  - item 4, "new item, only when ≥ 3 takes remain";
  - item 5, strengthen, **≥ 1 take**.

  A 2-minute Ear floor segment with one 1.5-minute lesson step has no room for those. So "53 a week against 20 today" is an upper bound for an Ear course that does nothing but new steps. It contradicts A3's measured 99 % "new items inside segments" for Ear, which already means almost no strengthening.

**Fix.**
- Adopt PM §3.3 as written.
  - The round is a per-area block at the start of an Ear session, after the check pass.
  - Its minutes are reserved like a waiting concept: from F, and before the rotation once it has waited one session.
  - Its takes are P and C on that area.
  - It is not an A8 "offered" check (PM: "Skipped … Never a miss").
- Keep the unit checkpoint as a separate concept-line item when it does not coincide with a level.
- Re-run §5.1 for Ear and Ear exam with a 3-minute round on its ready days. Restore Ear exam to 20 if 15 fails at 9+ due.
- In A3 item 4, say how many path steps one slot holds (1 per axis-day is my reading), and recompute the Ear capacity with A3's precedence intact.

### S2. "Fed" is a cliff for honest slow learners; per-device clamps double-credit device-switchers

**Where:** §11.1 By ear / Sight-reading "1 (2 in a 2-min dose)", Ear-course axes "6"; §9.1 "C … when a was fed"; §9.8 and the Q14 promise; DA-LED-1 / -10; §11.2 cells "credited (≤ budget)" per device.

**(a) The slow learner.**
- A 2-minute By ear or Sight-reading dose has B ≈ 2.33 min (with an overhead share of 0.33 min at 9 axes). Less the 15-s brief, that is 125 s. It must hold **2** novel attempts at the 60-s constant, so the slack is 5 s.
- A learner whose fresh attempts average ≥ 63 s is never fed at the floor. Such a learner listens to the call, or reads the page, before playing, which is ordinary for a beginner. Then C = 0 and P = 2 on every floor day.
- The ledger answers by growing the axis to its cap, 1.5 × normal. The ±share balance and r carry the debt meanwhile:
  - piano 30: worst 0.195 and |r| 0.44 at only 1.00–1.05 × the constant;
  - guitar 25: **0.238** (over the promise) and |r| 0.52–0.56.
- Exempting the two channel axes brings both to 0.000, so the channel doses are the cause.
- Ear-course axes need 6 answers in a 2-minute floor, which holds only up to about 17.5 s per answer. A 4-chord progression prompt alone is about 8 s. At 1.0–1.6 × Ear reaches 0.260 and |r| 0.67.
- `ledger7.mjs:188` sets `fed = play ≥ floor` (minutes), so a follower is always fed. That is why the harness shows 0.0000.

**(b) The device switch.**
- `WorkoutRun` is a per-device slot (App.tsx:2933), and the cover row stores "credited (≤ budget)" **per device** (§11.2).
- A learner who starts on the phone and finishes on the piano's tablet replays the first segments on the second device. Their two clamped credits are summed.
- Result: |r| 0.45 (piano) and 0.36 (Ear), with the Time / Touch lines off by 0.18. That breaks DA-LED-10 (≤ 0.3) for an honest learner.
- A day-and-axis clamp, C = min(Σ devices, B), gives 0.000.

**Fix.**
- Make "fed" for a **planned** segment robust to speed. Use either:
  - a segment that ran to its budget (planner-ended) with ≥ 1 qualifying take is fed; or
  - `minTakes` = min(the table value, ⌊(B·60 − brief) ÷ cost⌋), at least 1.

  The idle guard already covers a learner who idles.
- State what "1 (2 in a 2-min dose)" means (minor 8).
- Clamp per day and axis across devices for planned segments. The excess over B is surplus, credited at guard(W) like Keep going.
- Model "fed" by take count, with slow and device-split profiles, in `ledger7.mjs`. Add both profiles to DA-LED-1 and DA-LED-10.

### S3. The A8 trigger is undefined and leaves bad-day routes open; the picker harness is arithmetic

**Where:** §7 "Offered checks" (438), §9.2 (521), §9.5 (576), Appendix D A4 / A8 and the H2 amendment block (1146–1156), DA-OFFER-1 / -3, run7.mjs:169–181.

**Problems.**
- **"Fed take" has no definition.** "Fed" is defined per axis and day: ≥ `minTakes` qualifying takes (§3.1, §11.1). The trigger, "the first fed take of the day in the course", therefore reads as one of two things:
  - the take that first makes some axis fed;
  - any qualifying take.

  Under the first reading, a learner who plays 2 takes on each of several axes (below `minTakes` 3) triggers nothing.
- **Routes outside the list.** The listed kinds are plan, pick, focus, Keep going and teacher. Missing:
  - the Practice tab used directly (Play / Train / Study / Tools, per the practice-tab IA);
  - the Path tab's own steps;
  - Arcade games;
  - Encore / Licks.

  Each keeps the streak, XP and Momentum. A learner who on bad days practises only through one of them offers nothing, which is exactly round 5's S3.
- **Cross-course dodge.** The trigger is "in the course". A multi-course learner practises Ear on bad piano days: no piano take, so no piano checks are offered, while the streak and XP continue. Under H2 v20 the plan the app builds at open (the active course) made them offered.
- **Open-and-leave is loosened.** v6 makes "app opened, no fed take" offer nothing. H2:231's 10 % gate was measured on learners "who leave … on their worst days", and H2:228 counted an opened day. The amendment's "Why" calls that a flaw, but it is a deliberate H2 choice. It needs the H2 owner's sign-off and a `measure-v20` profile, not just a note.
- **The picker harness proves nothing.** The loop at run7.mjs:169–181 adds every due check of the 4 worst of 30 days to "unplayed". The 13.4 % is 4 / 30 by construction. It does not model routes, the cross-course case or sub-`minTakes` play.

**Fix.**
- Define the trigger as **the first measured take of the day in the course, from any screen**. A measured take is any take that writes `passLog`, `channelLog`, `cellPass`, an Ear answer or a game result.
- Add a cross-course clause. Either:
  - a learner's first measured take of the day in any course makes every course's planned checks offered, for courses practised in the last 7 days; or
  - state that cross-course selection is accepted, and measure it.
- Put the open-and-leave change to the H2 owner as an explicit question.
- Replace the picker arithmetic with DA-MEAS-1's `measure-v20` profiles: picker, cross-course switcher, sub-`minTakes` player.

### S4. A7's "≤ 2 sessions" bound is daily-only; sub-daily Voice Range backs up for weeks

**Where:** §4.2 rule 2 (the A7 guard), §0 S2 ("every check waits ≤ 2 sessions in every run"), Appendix D A7 ("Bound: ≤ 2 sessions (harness, every run)"), DA-OFFER-2, §7 "pull-in".

**Problem.**
- Every carried-check run in `run7.mjs` is at the preset (daily) length or at 60.
- At 10–15 min:
  - Range is 3 min = the warm-up 2 + 1 min, so at most **1 Range check per Range day**;
  - F ≈ 0, so the guard has no minutes;
  - the warm-up is already 2, so it cannot give one up;
  - on days without Range, the 2-minute Range line hosts no checks.
- Under the writer's own heavy load (p = 0.6):
  - voice jazz 10 × 3: the oldest Range check waits **23–25 days**, backlog 8;
  - voice pop 10 × 3: 14 days, backlog 7;
  - piano 10 × 3: 14 days.
- At normal load, voice jazz 10 × 3 serves checks after up to 7 days. That is about 3 course sessions, already over "≤ 2 sessions".
- §7's pull-in rule (≥ 3 due, or ≥ 3 days overdue) is unmodelled. It does not say what it displaces when the day has no room.

**Fix.**
- State the bound per pace, in sessions of the axis and in days. At sub-daily paces either:
  - let a starved axis take the vocal or rubato warm-up's minutes down to 2, and the Range line's minutes once its items are exhausted; or
  - pull the starved axis in ahead of the rotation (with its floor), and say what leaves.
- Add sub-daily carried-check runs, normal and heavy, to `run7.mjs` and DA-OFFER-2.
- Feed the measured waits into DA-MEAS-1 (N1L and guard latency).

### S5. Not aligned with the approved PROGRESS-MODEL and the level-section path

**Where:** DA Basis (21), §3.2 Lag and its mapping table (144–152), §3.6 "Ready" (244), §3.4 "rank T3".

**Problems.**
- **Lag source.** PM A-DA-1 (PM:1087) requires:
  - `lag(a)` reads `areaLevels()`, with null = −1;
  - `sectionRanks` (sectionRank.ts:67) "is deleted. The interim mapping table is struck";
  - "Voice and Ear now have levels, so their lag is no longer 0".

  DA v6 still specifies the interim source, the table, and "voice, ear — all unmapped". It does not list PM in its Basis.
- **Rank = level.** A-DA-2: "rank" in DA means the PM area level, a high-water that never falls. DA's thresholds read "rank": Time / Touch ≥ T3, F rungs below T5, and the lag median. They should say area level. Voice tops at 7 (PM:166).
- **Which current unit.** PM §5 turns the path into level sections, with "a unit never spans two levels" and a "Here:" marker **per area**. So a learner whose areas sit at different levels has several current units. DA's "Ready" rule ("the current unit's next open concept step"), with ≤ 1 concept a day, does not say which unit or area goes first.

**Fix.**
- Add PM v1 to the Basis.
- Replace §3.2's source and table with `areaLevels()` per A-DA-1, and state voice / Ear lag.
- Read every "rank" threshold as the area level (A-DA-2).
- Define the concept choice under level sections. My suggestion: the lowest-level area's unit first, then the largest `lag`, then path order. Say whether a concept can be ready in an area that has no level yet.

---

## Minor notes

1. **The C formula vs the planner-ended text.**
   - §9.1's `C = credit(Σ guard(min(W, B)))` uses the clock W. For an underrun piece (keyCoach's stop), W < B, so the formula gives W, while the text says the piece "counts as reaching its budget".
   - Write W* = Σ over pieces of (piece budget when planner-ended, else its clock).
   - Define a **piece budget**: the block minutes of that piece, plus the overhead share split in proportion. The harness uses B ÷ k.
2. **Rule 2's fallback reference.** Rule 2 cites "(worked day 5)" for "the check runs as the first visit of the main host". Worked day 5 does not show that. Add a worked day that does, or drop the reference.
3. **Citations at HEAD 9285313b** (all correct at 57a9c963).
   - Moved since the pin:
     - keyIndex.ts `per` :846 → **:873** and the weekday :853–854 → **:880**;
     - stages.ts `SHARE` / `ROTATION` :408 / :412 → **:418 / :422**;
     - path.ts +3 lines.
   - Not quite on target even at the pin:
     - path.ts:1919 is `checkpointParts`; the "4 random keys" comment is at :1704 (:1707 at HEAD);
     - workout2.ts:234 is `suggestRest`; `withLicks` is :264 (the :234–275 range still covers both);
     - keyIndex.ts:710 (`k-cadlib-27`) does not support "rungs ≥ 2 visits a week"; cite `weekDaysOf` at :743–750.
   - "Since v5's pin only generate.ts moved" was true at 57a9c963 and is false now. Re-pin.
4. **Q17 vs H2:139.**
   - The hash draws over all `placedTier` cells, so a Q17 cell can share its exercise with an axis's own due check. That is two cold cells of one exercise in a session, which H2:139 forbids.
   - It can also draw a cell that already has a due counting check, which counts it twice.
   - Exclude both from the draw. The harness's `addQ17` does neither.
5. **The vocal line's fallback.**
   - When every Range item has a due check, the line plays non-cell SOVT, which "does not count toward `minTakes`". The line is then unfed: P = 2 and C = 0 on Range, a debt for an honest learner. Either count SOVT toward the line's "fed" (as a line, not the axis), or take P = 0 that day.
   - Also state that the line does **not** count toward Range's weekly count or the rotation's `owed`. The harness does not count it (ledger7.mjs:216); the text is silent.
6. **The ledger harness has no review block.**
   - `planDay` omits reviews from the fixed cost, so F is larger than in the real plan.
   - With reviews on 4 of 7 days (`REV`): piano over 0.155 (vs 0.138), Ear over 0.162, guitar over 0.164. That is still inside ±0.20.
   - Add reviews to `ledger7.mjs` and quote those figures.
7. **Pull-in (§7).** "A not-in-plan axis is pulled in when ≥ 3 checks are due or the oldest is ≥ 3 days overdue" is in no harness. It does not say what it displaces at 10–15 min, where F < its floor (see S4).
8. **"1 (2 in a 2-min dose)" is ambiguous.** It can be read as "`minTakes` 2 in a 2-minute dose" or as "the 2-minute dose serves 2 items, fed at 1". S2(a)'s cliff exists under the first reading. Write it unambiguously.
9. **Choose mode.** The concept line runs "in guide mode" only. ANALYSIS-PATH-ROLE Q8 asks whether learners placed at T3+ start in "I choose". Say whether choose-mode learners ever get the concept line, for example on Start, or only from the Path tab.
10. **The "Why? (1×)" copy under PM.** "a level set too high takes at least 8 weeks to correct" contradicts PM P1, under which a level never falls. What is corrected is the **placement**.
    - en: "a placement set too high takes at least 8 weeks to correct".
    - he: "ושיבוץ גבוה מדי לוקח לפחות 8 שבועות לתיקון", matching PM's "שיבוץ: רמה N".
11. **N1L offered days and Q17.** Q17 cells are "not due" for offered / unplayed, but they run in the check pass. Say:
    - whether a day on which they are drawn but not played (an early stop, or a pick day under A8) counts toward N1L's "≥ 8 offered days";
    - whether a pick-only day with no attempts at `placedTier` counts toward that floor.
12. **Stale comments in the harness.** shape7.mjs:4 and the `allocate` doc (:43) say the guard applies to checks that "waited >= 2 sessions". The text and run7.mjs:86 use one session. The code is right; fix the comments.
13. **ANALYSIS citations.** "ANALYSIS §6.5" and "A+ §6.4" (§3.6) point at subsections that do not exist. ANALYSIS-PATH-ROLE §6 is a numbered list, so write "§6 item 5" and "§6 item 4". PM uses the same form, so align both.

---

## Gaming and stress profiles checked

| Profile | Result |
|---|---|
| Fast learner | Planner-ended pieces credit B, so there is no effect on balance. Path pace is bounded by readiness. OK |
| Bursty (binge, over, lapse) | Reproduced (binge ≤ 12 days, lapse 0.50). With reviews (minor 6) still inside the promise. OK |
| Slow learner | **Breaks the promise** through the "fed" cliff (S2a) |
| Device switcher | **Breaks DA-LED-10** through the per-device clamp (S2b) |
| Idle in a segment | The pause rule stops the clock, so the learner must end the piece (real time). Picks with fake takes earn only steering. Accepted as in v6 |
| Skip a disliked segment | Debt, then more of that axis (factor ≤ 1.5, cap 1.5 × normal). There is no escape and no reward. OK |
| Bad-day check dodger | Still open across courses, through screens outside Today, and by sub-`minTakes` play (S3) |
| Overload at sub-daily paces | Range checks wait weeks (S4) |

## Next round should see

- S1: PM §3.3's round as a block with minutes, the checkpoint kept where it does not coincide, the Ear / Ear exam presets re-run, and the A3-true Ear capacity.
- S2: a speed-robust "fed" for planned segments, a day-and-axis clamp across devices, and ledger profiles "slow" and "device-split" inside DA-LED-1 and DA-LED-10.
- S3: the trigger defined as the first measured take from any screen, a cross-course rule, the open-and-leave question put to the H2 owner, and a real picker model in DA-MEAS-1.
- S4: sub-daily carried-check runs with a stated bound and the pull-in rule modelled.
- S5: PM in the Basis, the A-DA-1 / A-DA-2 edits, and the concept choice under level sections.
- Minor notes 1–13.
