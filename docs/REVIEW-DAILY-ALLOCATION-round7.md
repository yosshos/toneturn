# Review: SPEC-DAILY-ALLOCATION v7, round 7 (independent)

**Reviewed.** docs/SPEC-DAILY-ALLOCATION.md v7 (1279 lines) at bb64f16b, branch `redesign-v2`. Code citations checked at HEAD bb64f16b. Read-only: I edited no spec and no code.

**Method.**
- **The writer's harnesses, re-run** from `da8\`:
  - `run8.mjs`, `worked8.mjs` and `ledger8.mjs` reproduce `out8.txt`, `outW8.txt` and `outL8.txt` **byte-identically**: 313 940 sweep cases with 0 errors, 15 worked days, and 32 seeds × 28 runs.
  - `tests\pathspeed8.test.ts` passes, with the numbers in `outP8.txt`.
- **My own models**, in `C:\Users\user\AppData\Local\Temp\claude\c436aed9916024df\7d95a6bd-c8e4-46b3-b5db-c36d5288cc2e\scratchpad\r7\`:
  - **`ledgerR7.mjs`** is `ledger8.mjs` plus these switches:
    - `REVALL`: reviews due on every practice day, accumulated as FSRS does;
    - `GATEALL`: §3.5's gate on every axis, not only the gated one;
    - `TIER`: a strict owed-first rotation;
    - `ROUNDP`: how often an Ear area becomes ready;
    - `SKIPROUND`: an honest learner who declines the promotion round;
    - spill counters for the 1.57 exception;
    - `RUNS`: custom runs.
  - **`conceptRace.mjs`**: several areas' concept steps competing for the ≤ 1-a-day concept line under §3.6's choice rule.
  - Outputs: `outA_revall.txt`, `outB_gateall.txt`, `outB_base.txt`, `outC_spill.txt`, `outD_r30.txt`, `outD_skip.txt` and `outConcept.txt`.
- **Cross-spec reading.** I read v7 against these sources:
  - H2 v20 :100–110, :125–145 and :222–236 (offered, unplayed, the 10 % gate);
  - PM v2 §2.2–§2.3, §3.2–§3.3, §3A.2–§3A.4, §5 and §13 A-DA, plus REVIEW-PROGRESS-MODEL-round2 m13;
  - SM v7 §6;
  - ANALYSIS-PATH-ROLE §6;
  - ANALYSIS-EAR-COURSE-OVERLAP model A.

## Verdict: **NOT CLEAN**

Round 6's five blockers are fixed in their core:
- the promotion round is now a block with minutes;
- "fed" is robust to speed, and C is clamped per day and axis;
- H2:228 is kept as written, and the route model derives "offered";
- the A7 bounds are stated per pace;
- lag reads `areaLevels()`.

The harness reproduces exactly. Q20 holds: piano and classical piano at 20 × 5 and 15 × 3 keep the weekly count even with reviews on **every** practice day (`outA_revall.txt`). The 1.57 exception is what the spec says it is: 11 one-day spills over 32 seeds, each with no other axis under its cap (`outC_spill.txt`).

**Three blockers remain:**
- **S1.** The concept line's "lowest area level first" choice starves the other areas' concepts. Its "≤ 2 practice days" wait holds only by construction. A placed learner with no level yet is sent to first-steps concepts.
- **S2.** The Ear promotion round has three problems:
  - a learner who declines it, which PM allows ("never a miss"), triggers a reservation loop that starves Ear reviews and breaks the balance promise;
  - the Ear checkpoint concept line rests on PM v1 text that PM v2 removed;
  - the budget stop can cut the 10-item round.
- **S3.** Three preset claims hold only for the exact follower, or by mixed criteria:
  - voice jazz 1× (10 × 3);
  - the Ear and Ear exam presets;
  - the sub-daily check-wait table, which uses a rotation the spec does not specify.

---

## Round-6 issues: status

| # | Status | Note |
|---|---|---|
| S1 Ear vs PM §3.3 | **Mostly fixed** | The round is a block (rule 2a), with minutes from F, reserved after a one-session wait. The A3-true capacity of 18 / 27 / 42 reproduces. Two new problems arise from the fix: the decline loop and the PM v1 "coincides" clause (S2). The Ear exam 15 → 20 rationale is inconsistent with Ear 20 (S3b) |
| S2 "fed" cliff, device switch | **Fixed** | The slow learner at 1.0–1.2 × and 1.0–1.6 × gives 0.0000, and the day-and-axis clamp is specified. Residuals: the switch profile is 0.0000 by construction (minor 1), and the new "ran to its budget" rule can be met with one take plus taps (minor 2) |
| S3 the A8 trigger | **Fixed** | H2:228 is kept, and the route model's "offered" column derives from the rule. Residual: "for the course active at open" is a DA reading of H2:228, not H2's text (minor 3) |
| S4 A7 at sub-daily paces | **Fixed as stated** | The bounds are stated per pace, and pull-in is modelled. But the model's rotation is not §3.5's (S3c) |
| S5 PM alignment | **Mostly fixed** | `areaLevels()`, rank = level, and PM in the Basis are all in. Residuals: the current unit for a placed area with no level, and null = −1 lag (S1); Ear `form-only` (minor 5); `AxisName` (minor 6) |
| Minor 1–13 | **Folded**, except part of #3 | Two citations are still off: the keyCoach two-take stop and `LEVEL_HOME` (minor 7) |

## Re-run numbers

| Claim | Re-run | Holds? |
|---|---|---|
| Sweep 313 940, 0 errors; Q17 121 000 cells, 100 % in the check pass | identical | yes, for what `check()` tests |
| Worked days 1–15 | identical | yes |
| §9.8 daily rows: follower / slow / switch 0.0000; over ≤ 0.152; under ≤ 0.164; binge ≤ 12; lapse 0.50 | identical | yes. The switch row is by construction (minor 1) |
| §9.8 sub-daily: the follower's weekly count at every preset | identical | yes for the follower. **Voice jazz 10 × 3 fails for 5 more profiles, not just 2** (S3a) |
| Q20: piano 15 × 5 → 2 and 10 × 3 → 0; 20 × 5 / 15 × 3 → 3 / 1; REVYIELD keeps 3 but the review is short on 940 of 1376 review days | identical | **yes**, and also under `REVALL` |
| Max segment 1.57 (classical gated): a one-day spill with every other axis capped | 11 spills, the longest run 1 day, 0 with room left elsewhere | **yes** |
| Concept wait ≤ 2 practice days | identical | only with one pending concept at a time (S1) |
| Ear rounds: longest wait 1 session at Ear 20, the review yielding on 11 days | identical | for a learner who always takes the round (S2) |

---

## Substantive issues

### S1. The concept line's choice rule starves areas, and its wait bound holds only by construction

**Where:**
- §3.6 "Current units", "Which one" ("the area with the lowest level first (null = −1), then the largest lag, then Path's order") and "Source";
- §3.2 lag (null = −1);
- §4.3 "The concept line's wait";
- DA-SHAPE-3 ("a concept's wait ≤ 2 practice days at every pace") and DA-CONCEPT-1.

**Problems.**

**(a) The ≤ 2-day wait is built into the model.**
- `ledger8.mjs` keeps **one** pending concept on a random axis (`pendingConcept`, ledger8.mjs:198). The `run8.mjs` wait run likewise has a single concept ready every day.
- So "a concept's wait ≤ 2 practice days" measures only the F-reservation rule. It never measures competition between areas.
- Under level sections each counted area has its own current unit (§3.6). With ≤ 1 concept a day and a strict lexicographic choice, the lowest area wins **every** day it has a ready step.

**(b) Falsified (`conceptRace.mjs`, 64 seeds × 112 days, 9 areas).** The table shows the wait from ready to served:

| Profile | Spec rule: waits > 7 d; longest | Oldest-ready first: > 7 d; longest | Spec rule + a 3-day age cap |
|---|---|---|---|
| Placed at Level 4, one area with no level; 2–5 concepts per area-section; a level every 28–56 days (about 0.6 concepts a day) | 8.5 %; **32 d**, the top areas 25–32 d | 2.3 %; 8 d | 3.8 %; 30 d |
| Levels 1–5 spread, same demand | 8.3 %; **40 d** | 2.5 %; 8 d | 3.6 %; 30 d |
| Placed, 4–10 concepts per section (demand > 1 a day) | 13.7 %; **112 d** (the Level 4 areas are **never served**) | 19.1 %; 8 d | 12.4 %; 112 d |

The top areas, which are the learner's strongest and most interested, get no new concept for weeks. That runs against the memory "challenge rises without rank", and against A+'s claim that "the path's pace is set by readiness" (§3.6). When demand exceeds one concept a day, the pace is set by the ≤ 1 cap, and the choice rule decides who waits.

**(c) A placed area with no level yet.**
- §3.6 sends an area with no level to "its first-steps section".
- PM §2.2 gives a placed learner no level until passes arrive; `placed` is separate. PM §5 puts that area's "Here:" marker **hollow at the placed section**.
- So a learner placed at Level 4 in an area is either:
  - served Level 0 concepts in it; or
  - served nothing in it, when ✓-from-evidence has closed first steps, because the "current unit" never moves.
- The same area also has lag (median + 1) ÷ 2, usually 1, because null reads as −1. PM's round-2 reviewer flagged this as m13: unstarted and placed areas get full lag. So that area also takes the concept line every day under the choice rule, and the edge pull in the rotation (+0.3 × lag).

**Fix.**
- **Choose by age.** Serve the oldest ready concept first, with ties broken by lowest level, then lag, then path order. Alternatively, keep lowest level first but add a hard per-area bound: a ready concept that has waited ≥ N practice days goes first. The age-first rule gives ≤ 8 days in every profile above.
- **Consider a second concept on days with room.** On days with F ≥ 2L after the A7 minutes, a second concept from another area would remove most of the backlog at 30 min.
- **Placed areas.** The current unit of an area with no level is the unit at its **placed** section (PM's hollow marker) when it is placed, else first steps. Lag reads the counted set only and is 0 until the area's first measured take (PM m13). Alternatively, lag reads `placed` as the level while the area is placed.
- **Measure what the bound claims.** Replace DA-SHAPE-3's wait bound with a per-area latency measured with several areas competing. Report the p95 and the maximum per area, at the daily pace and the presets.

### S2. The Ear promotion round: a decline loop, a checkpoint PM v2 no longer has, and a budget stop that can cut the round

**Where:**
- §3.6 "Ear: the path stays…", "The promotion round", "The unit checkpoint stays a concept line…";
- §4.2 rule 2a;
- §9.3a "Ear promotion round";
- §11.1;
- §7 "Time cap";
- DA-ROUND-1;
- PM v2 §3.3, §3A.4 and §5 "Seal";
- ANALYSIS-PATH-ROLE §6 item 5.

**(a) Declining the round starves the reviews and breaks the promise.**
- PM §3.3 says: "Skip: offered again at the next Ear session; never a miss". PM §3A.4's seeded card has a "Later" button. Declining is therefore a legitimate, honest choice.
- In DA, a declined round has "waited one session", so it is **reserved** at the next session, and "the review giving up its minutes first". The same happens at every session until the learner takes it.
- The round's P (3 min on the area) also stays in the record with C = 0, so the ledger reads the learner's choice as under-practice.

`ledgerR7.mjs` with `SKIPROUND=1` (an honest Ear follower who declines every round; otherwise as in §9.8):

| Run | Balance (worst / median) | \|r\| from day 3 | Review days that lost review minutes | Review minutes lost |
|---|---|---|---|---|
| Ear 20 (daily) | **0.302** / 0.226 | **0.605** | 1310 of 1728 (76 %) | 3057 |
| Ear 15 × 5 | **0.392** / 0.384 | **1.051** | 984 of 1344 | 2291 |

Both rows break the ±0.20 promise (Q14) and DA-LED-10 (≤ 0.3). FSRS reviews in Ear are cut on three of every four review days for as long as the learner says "Later".

A milder honest profile shows the same pressure:
- a faster learner, or a learner with carry-over from an instrument, has an area ready on 30 % of days (`ROUNDP=0.3`): at Ear 15 × 5 the review yields on 257 days, with 582 review minutes lost (`outD_r30.txt`);
- the harness's 8 %-of-days input hides both cases.

**(b) The Ear checkpoint concept line cites text that PM v2 removed.**
- DA says the unit checkpoint "stays a concept line (2 min) when the unit's end does not coincide with the area's next level", and that a `check` step in Ear is "the promotion round when the area's next level coincides with the unit's end (PM §3.3), else a checkpoint concept line".
- That clause was in **PM v1** (d60dafa0, line 304: "It replaces the unit checkpoint when the area's next level coincides with a unit end"). **PM v2 (91a44226), which DA's Basis adopts, removed it.**
- PM v2 §5 "Seal" now reads: "the checkpoint passed **(Ear: the promotion round)**".
- ANALYSIS-PATH-ROLE §6 item 5 agrees: "For Ear, the checkpoint and the promotion round become one mechanism."
- So DA's Ear checkpoint line has no consumer. It seals nothing under PM v2 and raises no level, yet it costs 2 minutes of F. `ledger8.mjs` still models it (10 % of days), as does the sweep ("Ear: a checkpoint or not ready").

**(c) The budget stop can cut the round.**
- §7 "Time cap" says: "A segment ends when its clock reaches its budget: the running take finishes … and the rest resumes next time."
- §9.3a and §11.1 make the round "fed at 10 answers, or ran to its budget".
- The round's pass rule, however, is a mean over **10** items (PM §3.3: 8 / 10 for 4-choice).
- A learner who takes 18 s or more per answer reaches the 3-minute budget at 9 items or fewer. DA as written then ends the round, and PM cannot score it. That learner is slow but honest, and one replay per item is allowed.

**(d) Several areas ready at once.**
- PM §3A.4's first-open card lists one row per ready area ("Check it in about 3 minutes and start higher").
- DA allows "at most one round per session" and does not say which area goes first. PM's own order is "the highest ready tier" within an area.

**Fix.**
- **(a)** A **declined** round is not a wait. It writes P = 0 for the round line (its minutes return to F that day). It is offered again at the next session from F only, and it is reserved only after it has waited for **lack of minutes**. Add a `SKIPROUND` profile to DA-LED-1 / -10 and DA-ROUND-1, and an "area ready on 30 % of days" profile with its review-yield count.
- **(b)** Follow PM v2: in the Ear course the checkpoint **is** the promotion round. Remove the Ear checkpoint concept line from §3.6, the `check` row, rule 4 and §9.3a, and from the harnesses. If DA wants a non-level checkpoint, it needs a PM amendment; DA cannot cite PM §3.3 for it.
- **(c)** Exempt the round, and every concept line with a single pass result (a lesson, a checkpoint), from the budget stop. Each runs to its end. Its budget is its expected length: 10 × the answer cost plus the brief, the way §9.1 treats Piece-coach runs. Credit stays ≤ that budget.
- **(d)** With several areas ready, take the oldest-ready area first, then the lowest level. Say how PM §3A.4's multi-area card maps onto ≤ 1 round a session. One option: the first-open session is exempt, with one round per ready area while time lasts.

### S3. Three preset claims hold only for the exact follower, or by mixed criteria

**(a) Voice jazz 1× (10 × 3) holds only for the exact follower.**
- §9.8 says: "One profile falls short: on voice jazz 10 × 3 the over and under learners…".
- In `outL8.txt`, the writer's own output, five more profiles also give **minimum weekly count 0** there: **near**, over, under, focus and binge.
- The near follower ends 5 % of its segments up to one take early. That is the most realistic honest profile in the harness.
- The cause is capacity:
  - at 10 min with a review, voice jazz fits two axes a day at most, and often only Pitch + Sight-reading;
  - any perturbation of r reorders the rotation and leaves one of 5 axes out of a 3-day week;
  - the follower's count of 1 is a fragile coincidence of a deterministic order.
- **Measured:**
  - `GATEALL` (the spec's gate on every axis) gives the same result, and so does a strict owed-first rotation (`TIER=1`);
  - with no reviews (`NOREV=1`) every profile reaches 1, so the review in the fixed cost is the cause;
  - **12 × 3 and 15 × 3 give 1 for follow, near, over, under, slow and gated.**
- The 1× label promises "you'll touch every skill". At 10 × 3 a voice jazz learner who adds a Keep going chunk, or stops one take early now and then, loses a skill for the week.
- The logic that moved piano to 15 × 3 (Q20) applies here. **Fix:** voice jazz 1× = 12 × 3 (or 15 × 3). Change §1, §5.1, §6, Appendix C C1 and DA-LED-1b. DA-LED-1b should assert the near follower too.

**(b) The Ear and Ear exam presets use two different criteria.**
- §5.1 raises Ear exam from 15 to 20 because "15 minutes fits a reserved round only because the review gives up its minutes on every heavy day". The column header, however, is "Every skill + concept line (Ear: a reserved round), any number due". For that column `out8.txt` gives **Ear exam 15**.
- At Ear 20, too, the round fits only by the review yielding at 9+ due: F is 2, and a reserved round gives "review 0" at every due count (`out8.txt`: "ear 20: due 9: F 2 … due 20: F 2").
- The harness's "round from F (not reserved), 20 due" column gives **Ear 25** and Ear exam 20.
- So Ear uses the reserved criterion and Ear exam the from-F criterion. **Fix:** pick one criterion.
  - Reserved: Ear 20 / Ear exam 15.
  - From F at any due count: Ear 25 / Ear exam 20.
  - Either way, state the review-yield frequency at the preset, and with S2's decline fix in place.

**(c) The sub-daily check-wait table runs on a rotation §3.5 does not define.**
- `run8.mjs:186–189` sorts each sub-daily day **lexicographically**: axes still owed first, then pull-in axes, then the rest.
- §3.5 defines a **sum**: owed ÷ daysLeft + 0.3 lag + tilt + 0.3 r + gate − 0.5. Under that sum, an axis whose week is met and that carries debt (0.3 × r ≤ 0.3) can go ahead of an owed axis on any day but the last (owed ÷ 2 − 0.3 = 0.2).
- The pull-in rule ("ahead of every axis whose weekly count is already met; never displaces an axis still owed") also only makes sense as a tier.
- So "the pace's count in every run" in §4.3's sub-daily table holds by the model's tiering. `ledger8.mjs`, which uses §3.5's sum, is the one that shows the voice jazz failures.
- **Fix:** write §3.5 as an ordered key (owed this week, then pull-in, then the priority sum), and re-run both harnesses on one rotation. Or run §4.3's table on §3.5's formula.

---

## Minor notes

1. **The device-switch row is 0.0000 by construction.**
   - `ledger8.mjs` plays the full plan on device 1 first. Device 2's replay then adds `min(B, cred + m) − cred = 0` on every axis.
   - A real split looks different. Device 1 plays a fraction f of the plan, and device 2, if it has not synced, replays from the start for (1 − f) T. That is an early stop at max(f, 1 − f) T on about 6 % of days, which the "under" profile already bounds (0.6 T on 30 % of days). So the promise holds, but the row proves nothing.
   - Model the split. Also say which plan device 2 shows: the cover row's record carries the minutes per axis, not the blocks. My reading is that device 2 rebuilds with the record's minutes per axis and skips axes already at budget. `WorkoutRun.seg` indexes segments of a plan device 2 may not have.
2. **"Ran to its budget with ≥ 1 take" can be met by tapping.**
   - The clock counts gaps up to 60 s of input (taps count), so one 42-s take plus a tap every 59 s runs a 4-minute segment to its budget. The segment is then fed, and C = E ÷ 0.3 ≈ 2.3 min.
   - "Fed" drives the weekly count, the strip and "every skill on pace". Require the idle guard **not** to bind (E ≥ 0.3 × real wall time) for the budget route to "fed".
   - This costs the slow honest learner nothing, because sounding time stays high.
3. **"For the course active at open"** (§7, A8) is DA's reading of H2:228. H2 says "the session plan the app builds when the learner opens the app", and it intends to penalise staying away from an **area** on bad days.
   - The spec says the switch "has to happen before the app opens". In practice the active course persists from the previous session, so one tap at the end of any session sets it.
   - The reading is still the right one: offering every recent course's plan would put an honest piano + Ear alternator's piano checks "unplayed" on every Ear day.
   - State it as an H2 v21 clarification in Appendix D A8, with that trade-off, rather than "No amendment". As written, "No open owner question remains" understates it.
4. **PM §3.3 says the round is "offered at the next Ear session".** DA can wait one session at Ear 20 with 9 or more due, and up to 3 practice days at 1×. Either PM accepts "the next Ear session with room", or DA reserves at once.
5. **§3.1 "Ear `form-only` axes are included".** PM A-SM-4 retires `form-only`. Drop the clause.
6. **Area names.** §10 says "axis names in English in `<bdi>`". PM §2.7 and A-DA require `AxisName` (`axisLabel`, `translate="no"`, a local first line for ja / ko / zh). §5.3's "Rank tier" column and "the honest final rank" should read "Level" (A-DA-2).
7. **Citations.**
   - keyCoach's two-take stop is the condition at keyCoach.ts:**1345**; :1337–1338 is its comment.
   - `LEVEL_HOME` is not in the code. It is SM's planned map, so cite it as "SM's `LEVEL_HOME` (to build)".
   - All other file:line references I checked are correct at bb64f16b: workout2.ts, keyIndex.ts, stages.ts, src/engine/path.ts, pathMastery.ts, sectionRank.ts, App.tsx:1795 / :2933, TaskBrief.tsx, Workout.tsx, SessionEnd.tsx, SettingsScreen.tsx, SkillMap.tsx, AreaProgress.tsx, channelPlan.ts, generate.ts and the migration:10.
8. **Stale sub-daily max-segment claim.** Appendix B00 #10 still says "the sub-daily max segment is 1.50". `outL8.txt` gives **1.64** (Ear 10 × 3, follower) and 1.83 (gated). The promise is daily-only, so state the sub-daily figure, or drop the claim.
9. **The Ear capacity test.** `pathspeed8.test.ts` takes no round minutes out of F, and it charges one confirmation slot to every axis although the session cap is 3. On round days the 18 a week is lower. Say so, or model it.

## Gaming and stress profiles checked

| Profile | Result |
|---|---|
| Fast learner | Planner-ended pieces credit B, so balance does not move. OK |
| Slow learner (1.0–1.6 ×) | 0.0000, reproduced. OK |
| Bursty (binge, over, lapse) | Within the promise at the daily pace (binge ≤ 12 days, lapse 0.50). At sub-daily paces the over learner reaches 0.36–2.35, which is outside the promise by design, but at voice jazz 10 × 3 it loses a skill-week (S3a) |
| Device switcher | Holds analytically, but the row is built in (minor 1) |
| Honest course switcher | Each course's ledger is separate and no-record days add no debt. OK. Cross-course check selection is accepted (minor 3) |
| Heavy reviews at sub-daily paces (`REVALL`) | Every preset's follower keeps the weekly count. OK |
| Round decliner | **Breaks the promise** and starves reviews (S2a) |
| Placed learner, or one strong area | Concept starvation, and Level 0 concepts for placed areas (S1) |
| Tap to keep the clock running | Fed with one take; display only (minor 2) |
| Bad-day dodger | Every route offers the checks, except course selection at open (minor 3) |

## Next round should see

- **S1:** an age-bounded concept choice, the placed-area current unit and its lag, and a multi-area concept-latency harness.
- **S2:**
  - a declined round is not a wait;
  - no Ear checkpoint line (PM v2 §5);
  - the round and single-result lines exempt from the budget stop;
  - an order for several ready areas.

  The `SKIPROUND` and `ROUNDP` profiles go into DA-LED-1, DA-LED-10 and DA-ROUND-1.
- **S3:** voice jazz 1× at 12 × 3 or 15 × 3, with the near follower in DA-LED-1b; one Ear preset criterion; and §3.5 written as the ordered key that both harnesses run.
- Minor notes 1–9.
