# Review: SPEC-DAILY-ALLOCATION v11, round 11 (independent)

**Reviewed.** docs/SPEC-DAILY-ALLOCATION.md v11 (1600 lines), committed at `fcb4dde9` on `redesign-v2`. I worked read-only: no spec or code was edited.

While I reviewed, five commits landed after DA v11: `11ab16dc` (Badges round 8), `3d162874` (BADGES v9), `45e27f4d` (a migration, `20261220000000_toneturn_lesson_id_prefixes.sql`), `c5ac43ed` and `c1a941ca` (TV v20). I read DA against the versions the brief names: PM v7 `085c8743`, TV v19 `e84b5f76` and BADGES v8 `fffaf990`. All three were committed **before** DA v11.

**Method.**

**1. The writer's harnesses, re-run from `da12\`.** Every file I re-ran reproduces byte for byte:
- `ledger12.mjs`, `RUNS='[[6,20,7,7],[6,10,3,1]]' NSEED=256`, `BEH` = `honest05`, `aheadaway`, `aheadlater`, `follow`, `interrupt` → the five `outR_*.txt`.
- `ledger12.mjs DAILYONLY=1` → `outL12_daily.txt`, regenerated in one run, so round 10's minor 4 is closed.
- `ledger12.mjs`, the 4-day Custom grid (15 courses × 8 lengths, target 0, `BEH=follow NSEED=8`) → `grid_d4.txt`.
- `tests\streakpace12.test.ts` (vitest, real `streakState`) → `outStreak12.txt`.

**2. My models.** They are in `C:\Users\user\AppData\Local\Temp\claude\c436aed9916024df\7d95a6bd-c8e4-46b3-b5db-c36d5288cc2e\scratchpad\r11\`.
- **`tests\streakR11.test.ts`** uses the real `streakState` (src/engine/streak.ts:92). Test A changes the pace after 8 weeks. Test B uses DA's Sunday weeks (he / IL), with an exact follower whose session days vary.
- **`ledgerR11.mjs`** is `ledger12.mjs` plus one profile, `callLater`, with nothing else changed. It is the `interrupt` learner (3 % an item, true q 0.6–0.85) who answers "Later" to a resumed round's offer with probability 0.5 (`PLATER`). This is not gaming. It is PM's "Skip … never a miss", applied after a phone call.
- **The Custom grid under the promise profiles.** `o_grid_doses_adv_partial.txt` runs sessions 2–7 × the 8 lengths with `under`, `switch` and `focus`, 8 seeds. It covers piano jazz and 33 piano pop cells (81 cells); the run was stopped there for time. `o_grid_adv.txt` and `o_grid_ender.txt` cover 14 hand-picked cells, adding `near` and the habitual ender.
- **Fresh-seed Ear rows under the v11 round model.** `o_earfresh_1000–4000.txt`: Ear 20 and Ear exam 20, 4 × 64 seeds; follow, slow, switch, under, both decliners, `interrupt` and `aheadlater`.
- **`gsumR11.py`** summarises the dose grid.

**3. Citations.**
- `git diff 91a44226 fcb4dde9 -- src supabase public` is empty. At today's HEAD it shows only the migration above, which touches `lesson_id` and nothing DA cites.
- I spot-checked the code citations against HEAD, and all hold. The new ones:
  - streak.ts:92 (`streakState`);
  - progress.ts:529 (`streakWeekly`). The file is `src/storage/progress.ts`, not under `src/engine/` as the Basis's directory rule implies;
  - App.tsx:4727 (`weeklyTarget={s.streakWeekly ?? 0}`; the setter is :4728).
- The older ones I checked: workout2.ts :64, :65, :300, :422, :425, :946, :1003; keyCoach.ts:1345; keyIndex.ts :735, :743, :873, :880; stages.ts :418, :422; pathMastery.ts :311, :322; App.tsx :1795, :1858, :2933; ladderFacts.ts:148; path.ts :1707, :1923; Workout.tsx:353; SessionEnd.tsx:177; TaskBrief.tsx:123; generate.ts:395.
- H2 v20 :106, :128, :138, :139, :142, :228, :891 and :1212 hold. H2 is unchanged since `5a828ad9`.

**4. Cross-spec reading.**
- **PM v7.** §3.3 rows Offered, Time model, Decision, First round / yearly cap, At 30 items, Abandoned, Skip; the A-DA block; G8-i.
- **TV v19 §4.2.** The `test` kind, steps 0, 0b and 5; `streakDays`; I7b.
- **BADGES v8.** §1.1, D17, P01–P04, and :316 ("re-scores the past, upward only").
- **ANALYSIS-PATH-ROLE §6.**
- **H2 v20.**

## Verdict: **NOT CLEAN**

Round 10's three blockers are fixed **as round 10 framed them**:
- the round rules are quoted from PM, not restated, and the quote is current against PM v7 word for word;
- the pace sets `streakWeekly`, and the exact-follower figures reproduce;
- there is one `doseQuota`, and "below" comes from the measured outcome. The named cells 4 × 30, 6 × 20 and 7 × 15 behave as stated.

All 14 minor notes are folded, except that the version pins are stale again (minor 1).

The v11 changes open five new problems.

- **S1. A pace change re-scores the streak's whole history.** `streakState` applies today's `weeklyTarget` to every past week.
  - A 1× follower with a 24-day streak who picks the daily pace sees **0** (best 2).
  - One tap from daily to 3× turns a 5-day streak into 40. P01 is re-scored with it.
- **S2. A he / IL follower breaks the streak.** DA's weeks start on Sunday for he / IL; the streak's weeks start on Monday. An exact 3× or 1× follower whose session days vary breaks the streak within 8 weeks in **181 / 200** and **192 / 200** runs. On Monday weeks the same follower breaks it in **0 / 200**.
- **S3. "Later" on a resumed round costs an honest learner an axis.** The resumed round is reserved at every Ear session and never becomes a pick.
  - At Ear 10 × 3, an interrupted learner who sometimes says "Later" has an Ear axis at **0** in some week (gap 9 days).
  - The stated reason for "never a pick" does not hold: PM's R2 closes the round by date either way.
- **S4. The Custom grid's "fed in every week of all 720 cells" holds by construction for the follower.** Under the promise profiles it fails.
  - The same days × minutes behave differently as a preset and as Custom.
  - Guitar pop 20 × 5: the focus learner is short in 0.3 % of weeks as the preset and **21.3 %** as Custom.
- **S5. Global settings, per-course presets.** The pace writes one global `dailyMinutes` / `practiceDays`, but every number DA derives from it (`doseQuota`, `belowMinimum`, the presets) is per course. A two-course learner's second course runs at the first course's length, so its dose class and its minimum line contradict the pace pill.

---

## Round-10 issues: status

| # | Status | Note |
|---|---|---|
| S1 the round per PM v6 | **Fixed** | §3.6's three quoted rows match PM v7 :480, :481 and Skip word for word. `ledger12` runs α_k with lifetime halving, the 9 s / 11 s / 20 s time model, R2 by close and truncation only at item 30 in play. `aheadaway` / `aheadlater` reproduce: 2.2 / 2.4 % per readiness against 4.2 % for never quitting. A resumed round's "Later" is defined. That definition causes a new problem (S3) |
| S2 the streak at 3× / 1× | **Fixed as framed** (56 / 40 / 24 reproduced) | But the new coupling re-scores history (S1) and mixes week starts (S2) |
| S3 Custom plans | **Fixed as framed** | `doseQuota` is one function, and each preset lands in its own class. In the grid, 4 × 30 is below, 6 × 20 is not and 7 × 15 is; bass 3 × 25 is not. The "0 % short in 720 cells" claim is follower-only and holds by construction (S4) |
| Minor 1 concept budget | Fixed | `CBUDFIX` is the default. The ender's figures are as §4.3 says |
| Minor 2 phone call | Fixed | "292 of 859 are fails" reproduces |
| Minor 3 arithmetic | Fixed | 292 + 561 + 6 still open = 859 |
| Minor 4 reproducibility | Fixed | `outL12_daily.txt` is identical in one run |
| Minor 5 versions | **Stale again** (minor 1) | PM v7, TV v19 and BADGES v8 predate DA v11 |
| Minor 6 the carrier | Fixed | §3.4 is the one statement |
| Minor 7 the dose wording | Fixed in DA | TV v19's I7b still renders "1 of 1" (minor 4) |
| Minor 8 maqaf | Fixed | |
| Minor 9 Q14 | Fixed | |
| Minor 10 the ender row | Fixed | 0.27–0.40 reproduces from `outL12_ender_daily.txt` |
| Minor 11 PM v7's cap | Fixed in DA | PM v7 now answers the question DA still asks (minor 2) |
| Minor 12 sub-daily concept waits | Fixed | |
| Minor 13 teacher-set plans | Fixed | The sentence is gone |
| Minor 14 zoom-out placement | Fixed | |

---

## Substantive issues

### S1. Choosing a pace re-scores the streak's whole history, both ways

**Where:**
- §8 "Streak weekly target";
- DA-STREAK-1;
- Appendix D BADGES note;
- src/engine/streak.ts:92–134. `streakState` walks from the first practice day to today with **one** `target`, and `weekCovers` (:73) decides every past week's rest days with it;
- BADGES v8 :316: "**P01 and P04 read today's settings** (`streakWeekly`, `dailyMinutes`) for the whole history. A settings change re-scores the past, **upward only**, since the log only adds keys. Accepted."

**What v11 adds.** Until v10 only a learner's own tap in the Practice Diary (PracticeDiary.tsx:299–303) changed `streakWeekly`. Under v11 these change it as a side effect:
- every pace pick (the pace sheet, the pill, and onboarding in CourseStart);
- every change of the days.

v11 also overwrites a learner's own `streakWeekly` on the next pace pick (§8: "that choice stands until the learner next picks a pace or changes the days").

**Measured** (`tests\streakR11.test.ts` A; real `streakState`; 8 weeks from a Monday):

| History | Before | After one pace change (same day) |
|---|---|---|
| Exact 1× follower (Mon / Wed / Fri), target 3 | streak **24**, best 24 | picks **daily** (target unset): streak **0**, best **2** |
| Exact 3× follower (Mon–Fri), target 5 | 40, best 40 | picks daily: **5**, best 5 |
| Daily pace, practised Mon–Fri, target unset | 5, best 5 | picks **3×** (target 5): **40**, best 40. P01's 30-day badge comes from the past |

**Consequences.**
- **Stepping up hurts.** A learner who steps up from 1× to daily is shown 0, from the plan's own setting change. That breaks the owner's "no discouraging zeros" and "never lose progress".
- **P01 can be gamed.** A daily-pace learner earns Streak badges for the past by tapping 3×, then taps back.
- **BADGES's "upward only" is false.** Lowering the weekly target (3 → unset) lowers the visible streak and P01's `best`.
- **P04 has the same flaw.** It reads `settings.dailyMinutes` for every past day, and the pace now writes `dailyMinutes` too. Moving from 15 × 3 to the daily 30 halves the past days that count as "Full Sessions".

**Fix.**
1. Make the weekly target **dated**:
   - store the change day with the value (for example `streakWeeklyFrom: { day, n }[]`, synced);
   - `streakState` scores each Monday week by the target in force at that week's start;
   - a change applies from the current week on.
   - Do the same for P04's `dailyMinutes`.
2. Then DA-STREAK-1 can assert: a pace change never lowers the visible streak or `best` for days already played.
3. Add test A's three rows to DA-STREAK-1.
4. Send BADGES (and TV, now canonical for `streakDays`, TV v19 §4.2) a note: their :316 "upward only" claim is wrong once DA writes the setting.

### S2. DA's Sunday week and the streak's Monday week: an exact he / IL follower breaks the streak

**Where:**
- §3.1 Day / week ("Weeks start on Sunday (he / IL) or Monday (other locales)");
- §11.2 (streaks keep the device's day: "Not in scope: streaks");
- §8 and DA-STREAK-1 ("an exact follower of every pace keeps an unbroken streak");
- streak.ts:36–37 (`weekOf`, Monday-based) and :73 (`weekCovers`);
- BADGES v8 P02 ("ISO weeks … with ≥ 3 `streakDays` days").

**Two different weeks.**
- **DA's plan.** The rotation's `owed`, `practiceDaysLeft`, the weekly count and the dose quota all run on DA's week. A 3× follower on he / IL plays 5 sessions in every Sunday–Saturday week, on whichever days suit them.
- **The streak.** It checks the target per Monday–Sunday week. Such a week holds the Monday–Saturday part of one DA week and the Sunday of the next, so it can hold 4 sessions.
- **The result.** Below a target of 5, every missed day in that week needs a freeze, and at most 2 freezes are held.

**Measured** (`tests\streakR11.test.ts` B; 200 exact followers each, 8 weeks; `practiceDays` sessions in every DA week, on days drawn at random):

| Pace | DA week starts Monday | DA week starts Sunday (he / IL) |
|---|---|---|
| 3× (5 a week, target 5) | broken in **0 / 200** (lowest streak 40) | broken in **181 / 200** (lowest 5) |
| 1× (3 a week, target 3) | 0 / 200 (lowest 24) | **192 / 200** (lowest 3) |

**Scope of the gap.**
- The writer's test (`streakpace12.test.ts`) uses fixed weekdays from a Monday, so it cannot see this.
- P02 (Steady Weeks, ISO weeks with ≥ 3 days) misses weeks for a 1× he / IL follower in the same way.
- §10.1's dayZone explanation ("Streaks follow your device") says nothing about the week.

**Fix.** Either:
- have `weekCovers` and P02 use the synced `weekStart` (§11.2), so the streak, the badges and the plan share one week; or
- have DA's 3× / 1× weekly count use the streak's week.

Then add test B to DA-STREAK-1, Sunday and Monday weeks with varying days. Send the note to BADGES / TV with S1's.

### S3. "Later" on a resumed round is reserved at every Ear session and never becomes a pick, which costs an honest learner an axis

**Where:**
- §3.6 "A resumed round is never declined";
- §4.2 rule 2a;
- §9.8 sub-daily ("`aheadlater` drops one Ear axis to 0 in some week at Ear 10 × 3 … outside the promise");
- DA-LED-1b; DA-ROUND-1;
- `ledger12.mjs:123` (`afterDecline` also covers `st.roundResume`) and :290.

**The rule.** "Later" on a resumed offer keeps the round open, writes P = 0, and re-offers it, reserved, at every Ear session. It "never becomes a pick, so the two-decline rule cannot hold a round open".

**The reason does not hold.** PM's R2 closes a round open for more than 7 days **by date** ("A round left open for more than 7 days closes without a pass"), whether or not it is a pick. A pick can therefore not hold a round open.
- The harness closes a round only "when it is next offered" (`ledger12.mjs:285` requires `round`, i.e. a planned round that day), which is why a pick looks risky there.
- That is a harness artefact, not PM's rule.

**The cost falls on honest learners.**
- "Later" is PM's "Skip … never a miss", and a learner whose round was cut off by a call may well not want it at the next session.
- Each reservation plans the rotation around 3 minutes the learner then gives back. At 1× (3 sessions a week) that removes an axis from the week.

**Measured** (`ledgerR11.mjs`, 64 seeds; `callLater` = `interrupt` plus "Later" on a resumed offer at p 0.5; `PLATER=1` = always):

| Preset | `interrupt` minWk / gap | **`callLater`** minWk / gap | `callLater` p 1 |
|---|---|---|---|
| Ear 20 (daily) | 6 / 1 | 6 / 1 | 6 / 1 |
| Ear 15 × 5 | 3 / 3 | 3 / 3 | 3 / 3 |
| **Ear 10 × 3** | 1 / 7 | **0 / 9** | **0 / 9** |
| Ear exam 10 × 3 | 1 / 5 | 1 / 7 | — |

- The sub-daily promise is "the weekly count, for every profile but skip and lapse" (§9.8, DA-LED-1b).
- An honest learner who says "Later" after a call is in neither exception. Yet one Ear axis gets **0 sessions** in some week at the 1× preset.
- The writer's own `aheadlater` row shows the same thing (minWk 0, gap 7) and is set aside as gaming.

**A second effect: the review yields to a resumed round in the harness.** The spec says it is "reserved from the segments" (§3.6 Abandoned).
- `st.roundWaitRoom` is never reset at an abandonment (:313), so `waitRes` (:124) fires again for the resumed round.
- At Ear 10 × 3 the interrupted learner loses **1 258** review minutes in 64 seeds, against about 611 for the follower (2 446 in 256).
- The resumed round's figures therefore rest on minutes the spec does not give it.

**Fix.**
1. After one "Later" on a resumed offer, the round stops being reserved. It stays open as the "Check now" row (a pick, PM §3A.4) until it is taken or PM's 7-day close ends it, and the close is applied **by date**.
2. In the harness:
   - close by date;
   - reset `roundWaitRoom` at an abandonment, so a resumed round is reserved from the segments as §3.6 says.
3. Add `callLater` to DA-LED-1b's promise profiles and re-run the sub-daily Ear rows.
4. Strike "never a pick" from §3.6, rule 2a, DA-ROUND-1 and the Appendix D PM note. Ask PM only to confirm that "Later" on a resumed offer is neither a decline nor an abandonment.

### S4. The Custom grid's dose claim holds by construction; under the promise profiles it fails, and the same plan behaves differently as a preset and as Custom

**Where:**
- §0 S3 ("**the quota is fed in every week of all 720 cells**");
- §3.1 Dose quota ("read from the plan, never from the pace label, so presets and Custom plans use the same rule");
- §5.4 "Measured on the Custom grid";
- DA-DOSE-1;
- `ledger12.mjs:129` (`slack = daysLeft > maxOwed`, the dose's yield) and the Custom target (:464, the follower's projected weekly count).

**Why it holds by construction.**
- In the 3× and 1× classes the owed dose is in the fixed cost on every practice day until it is fed, and it is played ahead of the segments (rule 3).
- So a learner who plays the whole plan (the follower, the only grid profile) feeds it on the first practice day of the week, unless the yield fires.
- "0 % short" for the follower therefore cannot fail, short of an infeasible plan.

**The falsifying measurement.** I ran the same grid with the profiles DA-LED-1b names as promise profiles: `o_grid_doses_adv_partial.txt` (81 cells, 8 seeds), plus `o_grid_adv.txt` and `o_grid_ender.txt` (14 cells, 16 seeds).

| Profile | Cells with any week short of the quota | Worst cells | In the 3× / daily dose class |
|---|---|---|---|
| `under` (a promise profile) | 2 of 81 | piano jazz / pop 2 × 10: 2.5 %; `o_grid_adv` (16 seeds) 2 × 10: 3.1 % | none |
| `switch` (a promise profile) | 3 of 81 | piano jazz / pop 2 × 10: 2.5 %; **piano pop 5 × 25: 1.3 %** | 1 (piano pop 5 × 25) |
| `focus` (excluded from Q14, bounded at ≤ 6 % at the presets by DA-LED-1b) | **47 of 81** | piano 2 × 15 and 3 × 25: **27.5 %**; 2 × 25: 23.8 % | 8: **piano jazz 5 × 25 18.8 %, 7 × 25 17.5 %, 6 × 25 15.0 %**; piano pop 5 × 25 17.5 % |
| Habitual ender (reported only) | — | piano 2 × 10: **37.5 %** | piano jazz 7 × 25: 1.9 % |

The 81 cells are piano jazz (all 48) and the first 33 of piano pop. I stopped the run there: at about 3 cells a minute, the other four dose courses would take more than an hour. `o_grid_doses_adv_partial.txt` holds what ran.

**Preset vs Custom, the same plan.**
- A **Custom** plan's weekly target is the follower's projected count (§5.4 "the plan's weekly count projected with its doses reserved"). A preset's is the pace's count.
- For guitar pop 20 × 5 that is 4 against 3. The yield ("no spare session": `daysLeft > maxOwed`) then fires more often, and the focus learner goes from **0.3 %** of weeks short as the preset (`outL12_sub*`) to **21.3 %** as Custom (`o_grid_adv.txt`). Piano jazz 7 × 25 (Custom, 3× class) is **12.5 %**.
- So a learner who opens Custom and saves the preset's own numbers changes what the plan delivers. "The same rule" holds for `doseQuota`, but not for what the quota yields.

**Fix.**
1. Compute the yield against the **dose class's** weekly count (3× class: 3; 1× class: 1), not the projected count. Or set a Custom plan's `owed` target to its class's count, with the projected count used only for display.
2. Re-run the grid with `under`, `switch`, `near` and `focus`, and give DA-DOSE-1 a bound for them:
   - for example ≤ 2 % of weeks short for under / switch / near;
   - for focus, the preset's ≤ 6 %.
3. State in §0 / §5.4 that the follower-only figure holds by construction.

### S5. One global `dailyMinutes` / `practiceDays`, but presets, `doseQuota` and `belowMinimum` are per course

**Where:**
- §8 ("A preset sets `dailyMinutes`, `practiceDays` and the streak's weekly target");
- §5.1 / §5.4 (per course × style);
- §10 pace sheet (onboarding in CourseStart, per course);
- src/storage/progress.ts:449 / :451. `dailyMinutes` and `practiceDays` are single synced settings, not per course.

**The gap.** Take a learner with piano and Ear who picks "3× a week" at Ear's onboarding.
- That writes 15 × 5. Their piano plan is then 15 × 5:
  - `doseQuota(piano, 5, 15)` is the **1× class** (Time and Touch take turns);
  - `belowMinimum` is true;
  - the minimum line reads "at least 5 sessions a week of 20 minutes".
- All the while the pace pill says "Pace: 3× a week".
- The reverse order leaves Ear at 20 × 5.
- DA never says whether the pace is stored per course, or as a label that each course turns into its own preset length.
- The cross-course switcher is a profile DA already measures, so such learners are expected.

**Fix.** Store the **pace label** (daily / 3× / 1× / Custom).
- Each course derives its own `dailyMinutes` and `practiceDays` from §5.1.
- Custom stores days × minutes, either per course or globally, and says which.
- `doseQuota` and `belowMinimum` read the active course's derived plan.
- `streakWeekly` (global) follows the label's sessions: 5 or 3 for every course at 3× / 1×. Under Custom, state which course's days it takes.

---

## Minor notes

1. **Pins are stale again**, for the third round running.
   - **What DA still cites.** The Basis pins PM v6 ("v7 in progress"), TV v17 and BADGES v7. §3.6 says "the yearly cap … (PM v7, in progress)". §3.1 Measured take calls BADGES v7's A-PM-3 "the canonical text". DA-STREAK-1 cites "BADGES v7's `streakDays`".
   - **What is current.** PM v7 `085c8743`, TV v19 `e84b5f76` and BADGES v8 `fffaf990` were all committed before DA v11. TV v19 §4.2 is now the canonical home of the `test` kind and of `streakDays` (BADGES v9 header).
   - **Other pins.** Re-pin the code: the new migration does not touch DA. Give progress.ts its directory (`src/storage/`).
2. **PM v7 answers DA's cap question**, so §3.6 and the Appendix D PM note can stop asking. PM v7 :479 says:
   - at most 4 rounds per (area, tier) **start** in any 365 days;
   - "every round counts toward k: passed, failed, abandoned-then-failed and **closed** rounds".

   So a decline uses no slot, a pick-row round taken is a start, and each 7-day close (which then re-offers a new round) uses one slot and halves α. Say so in DA's minutes rules. A "Later"-prone honest learner (S3) burns lifetime α and yearly slots without playing. `ledger12` has no cap, which is conservative for the gaming pass rates but not for the round's reserved minutes.
3. **Open notes to PM, unadopted in v7.** PM v7's Offered row still reads "at most one session later". DA measures ≤ 2 sessions at 1× (`roundWaitMax` 2 at 10 × 3, reproduced). PM v7 has no "known from your playing" node tag. List both in §14 as open cross-spec items rather than as notes sent.
4. **TV I7b contradicts DA v11's wording.** TV v19's I7b k ≥ 1 state is "Time: k of n doses this week", which renders "1 of 1 doses" at n = 1 and "2 of 2" at k = n. DA v11 §9.7 forbids both ("done"). Appendix D's "nothing in TV contradicts DA" is therefore inaccurate. Send the v11 rows (k = n "done", the zoom-out's last-week lines) as a TV note.
5. **The `interrupt` figure, and the fresh seeds.**
   - §9.8 says "`interrupt` ≤ 0.030 daily". That is the 32-seed run (0.0299); `outR_interrupt.txt` (256 seeds) gives **0.0391**, and my fresh seeds 0.018–0.040.
   - §9.8's fresh-seed bullet still quotes `ledger11` (the old round) for the Ear rows. Re-run under v11's round (`o_earfresh_*`, 4 × 64), Ear 20 and Ear exam 20:
     - follower, slow learner and both decliners 0.0000, |r| 0.000;
     - device split ≤ **0.094**, |r| ≤ 0.427;
     - under ≤ **0.122**, |r| ≤ 0.585;
     - `interrupt` ≤ 0.040;
     - re-offer after a decline ≤ 1 session;
     - gap ≤ 3 days (≤ 2 unfed).

     All are inside the bounds. Quote these numbers.
6. **The follower round's maximum.** §0 and §9.8 say "follower rounds … max 5.27". `outR_follow.txt` gives 5.17 at Ear 20 and 5.22 at 10 × 3. In the writer's files, 5.27 appears only for `aheadlater` at Ear 10 × 3 (`outR_aheadlater.txt`). Quote the follower's own maximum, 5.22.
7. **The range of days a week.** §8 and progress.ts:451 say "3–7". The Custom grid, DA-DOSE-1 and DA-STREAK-1 say 2–7 / 2–6. A `streakWeekly` of 2 is also outside `WEEKLY_TARGETS` (streak.ts:70, `[3, 4, 5, 6]`), so the Practice Diary chips (PracticeDiary.tsx:299–303) would show nothing selected. Pick one range.
8. **`projectWeek` is undefined, and DA-MIN-1's oracle is a stochastic minimum.**
   - `projectWeek` is not in `src/` and not defined in DA.
   - The grid marks "below" from the follower's *measured* minimum over 8 seeds × 11 weeks. The app will compute one projection.
   - The harness's own one-seed projection (each cell's `target`) differs from that minimum in 34 of 720 cells, once across the threshold of 3: **voice classical 6 × 12 projects 3 (not below) and measures 2 (below)**.
   - Define `projectWeek` (its review days, its due load) and build the oracle from the same definition.
9. **"Pick when warm" is a scheduling route DA-ROUND-1 does not test.**
   - Two declines leave the round as a "Check now" row taken "by tap, as picks", at any point. That includes the end of a session after the area's strengthen work, or a day the learner feels sharp.
   - DA-ROUND-1's gaming profiles test only exits.
   - With PM's own per-q table (4-choice, α₁ 0.05), a warm or good-day lift of +0.1 at a true q of 0.5 turns 4.7 % into 18.5 %. This is an assumption; the project's own warm-peak concern (H2) makes it plausible.
   - Let a pick-row round open only as the first block of an Ear session, as the planned round does. Add a "pick when warm" policy to DA-ROUND-1 (and suggest it for PM G8-i).
10. **The habitual ender on Custom cells.** This is reported, not promised; the main session's decision stands. At piano 2 × 10 the ender is short of the dose quota in 37.5 % of weeks (`o_grid_ender.txt`). One line in §5.4 keeps it visible.

## Profiles checked

| Profile | Result |
|---|---|
| Follower, slow learner, both decliners | 0.0000, \|r\| 0.000 (reproduced; fresh Ear seeds the same) |
| Device split, under learner | Within 0.164 / 0.55 / 0.22; fresh Ear seeds ≤ 0.094 / 0.427, ≤ 0.122 |
| `interrupt` | 0.030 (32 seeds), 0.039–0.040 (256 seeds, fresh) (minor 5); 292 / 859 fails (reproduced) |
| `aheadaway`, `aheadlater` (gaming) | 2.2 / 2.4 % per readiness against 4.2 % (reproduced); no exit beats playing on |
| **`callLater`** (honest: a call, then "Later") | **Ear 10 × 3: an axis at 0 in some week, gap 9 (S3)** |
| **1× → daily pace change** | **Streak 24 → 0 (S1)**; daily → 3×: 5 → 40, P01 re-scored |
| **he / IL follower, varying days** | **Streak broken in 181 / 200 (3×) and 192 / 200 (1×) runs (S2)** |
| **Custom cells, promise profiles** | under / switch short in ≤ 3.1 % of weeks (switch 1.3 % at piano pop 5 × 25, a 3×-class cell); focus up to 27.5 %; **guitar pop 20 × 5: 0.3 % as the preset, 21.3 % as Custom (S4)** |
| Two-course learner | Pace pill vs per-course class and minimum line contradict (S5) |
| Pick-row round taken warm | Not modelled by DA; 4.7 → 18.5 % at +0.1 q (minor 9) |

## Next round should see

- **S1:** a dated weekly target (and P04's minutes), with test A in DA-STREAK-1, and a note to BADGES / TV.
- **S2:** one week start for the plan and the streak / P02, with test B in DA-STREAK-1.
- **S3:** a resumed round's "Later" makes it a pick row after one "Later"; R2 by date; `roundWaitRoom` reset in the harness; `callLater` in DA-LED-1b.
- **S4:** the dose yield against the class's count; the Custom grid under the promise profiles with a bound; the by-construction note.
- **S5:** the pace stored as a label, with each course's plan derived from its own preset.
- Minor notes 1–10.
