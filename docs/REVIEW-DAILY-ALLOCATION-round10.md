# Review: SPEC-DAILY-ALLOCATION v10, round 10 (independent)

**Reviewed.** docs/SPEC-DAILY-ALLOCATION.md v10 (1535 lines), committed at 99e0ee33 on `redesign-v2`. I worked read-only: no spec or code was edited.

During the review, TV v17 (`b168425c`) landed on the branch. It is docs only.

**Method.**

**1. The writer's harnesses, re-run from `da11\`.**
- `conceptRace11.mjs` reproduces both of the writer's files byte-identically:
  - with `PNOF='[0,0,0.65,0.56]'`, `outConcept11.txt`;
  - with the default PNOF, `outConcept11_v9pnof.txt`.
- `worked11.mjs` reproduces `outW11.txt` byte-identically.
- `ledger11.mjs DAILYONLY=1 SEED0=1000 NSEED=64 BEH=follow,slow,switch,under,skipround,declineonce` reproduces `outL11_seeds1000.txt` byte-identically.
- `ledger11.mjs DAILYONLY=1`:
  - all 226 course × profile rows it shares with `outL11_daily.txt` match on every metric (balance, |r|, minimum week, doses, concepts);
  - the writer's file came from an earlier build of the script. It has no `pNoF` / `pRoom` fields, and its `quitlose` / `interrupt` rows are in `outL11_eardaily_ab.txt`.
- `tests\pathspeed11.test.ts` passes, and its output matches `outP11.txt` (PERDAY 1, RDAYS 2: Ear 20 gives 12 steps and 241 strengthen answers).

**2. My models.** All are in `C:\Users\user\AppData\Local\Temp\claude\c436aed9916024df\7d95a6bd-c8e4-46b3-b5db-c36d5288cc2e\scratchpad\r10\`.
- **`ledgerR10.mjs`** is `ledger11.mjs` plus two switches. With neither set, it is identical to `ledger11.mjs`.
  - Custom plans of 4 and 6 practice days.
  - `CBUDFIX`: the concept line's budget is what the warm-up, the check pass, the review and the doses leave. That is rule 3's order. `ledger11` charges the concept line before the warm-up and the check pass.
- **Fresh seeds:** `f5000` … `f8000`, 4 × 64 more seeds, every daily row, device split and under learner.
- **Habitual ender in the ledger:** `o_ender_orig`, `o_ender_fix` and `o_ender_sub`. Every session ends at 0.4–0.7 T, at daily and sub-daily paces.
- **Custom plans:** `o_custom_a` reads the dose quota by the weekly count; `o_custom_b` reads it as "daily: 2 + 2 from F".
- **`aheadaway.py`:** the SPRT of §3.6 under DA v10's 7-day rule against PM v6's, 200 000 rounds a cell.
- **`streakpace.test.ts`:** the real `streakState` (src/engine/streak.ts:92), fed 8 weeks of exact pace following.
  - It was run once from `tests/` and then deleted. Nothing is left in the repo.
- Interrupt-only and quitlose-only Ear runs.

**3. Citations.**
- `git diff 91a44226 HEAD -- src supabase public` is empty.
- These code citations hold at HEAD:
  - workout2.ts :54, :62, :64, :65, :79, :234, :264, :300, :317, :323, :338, :389, :422, :425, :433, :437, :451, :533, :946, :1003;
  - pathMastery.ts :311, :322;
  - App.tsx :1795 (`rankHold(pathView)`), :1858 (`unit-mastered`), :2933, :2976, :3998, :4619;
  - ladderFacts.ts:148;
  - keyCoach.ts :28–32, :1337, :1345;
  - keyIndex.ts :191, :460, :735, :743, :873, :880;
  - stages.ts :418, :422;
  - path.ts :862, :876, :1707, :1923;
  - generate.ts:395; sectionRank.ts:67; channelPlan.ts :277, :328;
  - TaskBrief.tsx :79, :123; Workout.tsx :227, :353, :969; SessionEnd.tsx:177; SettingsScreen.tsx:66; SkillMap.tsx :37, :440; AreaProgress.tsx:66;
  - the migration :10 (32 768).
- H2 v20 :106, :128, :138, :139, :142, :228, :891 and :1212 hold.

**4. Cross-spec reading**, at the stated commits:
- PM v6 (`05b7e98b`): §3.3, §5.3, A-DA, G8-i;
- TV v16 (`172b1cc6`) I7b, and v17;
- BADGES v6 (`dc23656c`): D8, A-PM-3, `streakDays`, P01 / P02 / P04;
- H2 v20;
- ANALYSIS-PATH-ROLE §1, §6.

## Verdict: **NOT CLEAN**

Round 9's four blockers are fixed as round 9 framed them.

- **S1 is fixed.** The owner's dose quota is fed every week for every promise profile.
  - I re-ran it, and my habitual ender at 3× and 1× is still fed in ≥ 99 % of weeks.
- **S3 is fixed.** The concept line is after the doses, and it is dequeued only when fed. The pre-pass rule is dropped.
- **S4 is fixed.** On 4 × 64 further fresh seeds:
  - device split ≤ 0.136, |r| ≤ 0.449;
  - under learner ≤ 0.194.
  - All of these are inside the stated 0.164 / 0.55 / 0.22.
- **S2 is fixed against PM v5.** But PM v6 was committed before DA v10, and it changed the rule DA copies.

Three blockers remain:

- **S1. The Ear round follows PM v5, not PM v6.**
  - DA's 7-day rule decides an open round by truncation on the items it has. That reopens the "ahead and away" false promotion that PM v6 R2 closed.
  - At a true q of 0.5 the pass rate per first round becomes 12.9 %, against 4.8 % for never quitting. Under PM v6's rule it is 1.9 %.
- **S2. The 3× and 1× paces break the visible streak of a learner who follows them exactly.**
  - DA's `practiceDays` never sets the streak's `weeklyTarget`.
  - After 8 weeks of following the plan: the 3× learner's streak is 5, and the 1× learner's best is 2.
- **S3. Custom plans have no dose quota, and the recommended-minimum test disagrees with the measured minimum.**
  - Depending on the reading, a 7 × 20 piano plan gets 100 % or 0 % of its doses.
  - The minimum line fires on a 4 × 30 plan that beats the minimum on every measure.

---

## Round-9 issues: status

| # | Status | Note |
|---|---|---|
| S1 Time / Touch at sub-daily paces | **Fixed** | Owner quota (Q25), reserved at 3× and 1×, yielding on a day with no spare session; reproduced (`outL11_seeds1000` identical; sub-daily follower 1.00 + 1.00 at 20 × 5, 0.50 + 0.50 at 15 × 3). My habitual ender (every session 0.4–0.7 T): fed in ≥ 99.1 % of weeks at 3× and 1×. The zoom-out's k = 0 / not-owed states are defined (wording issue, minor 7) |
| S2 decline / abandonment | **Fixed against PM v5; not aligned with PM v6** (S1) | The "from F only" leftovers are gone (only history rows keep the phrase). Abandonments are out of the pick count. §9.3a has its row. `quitlose` and `interrupt` profiles exist. But the 7-day rule, α and the time model are PM v5's |
| S3 concept place, fed rule, pre-pass | **Fixed** | Reproduced (`outConcept11` identical). With `CBUDFIX` the spec's under learner still has 0 cut lines. The 0 for the habitual ender depends on the harness's budget (minor 1) |
| S4 seed fitting, cut order | **Fixed** | Rule 3's order in the harness. On 256 more fresh seeds (`f5000`–`f8000`): split ≤ 0.136 / \|r\| ≤ 0.449, under ≤ 0.194 |
| Minor 1 TV / BADGES versions | **Stale again** (minor 5) | TV v16 already carries the pace's n; v17 carries the k = 0 and no-line parts. PM v6, BADGES v6 and TV v16 are not cited |
| Minor 2 `test` kind | Fixed | Matches BADGES v6 D8 / A-PM-3 |
| Minor 3 the dose line's 0 | Fixed (new wording issue, minor 7) | |
| Minor 4 the carrier's place | **Not consistent** (minor 6) | §1 / rule 3 vs §3.4 |
| Minor 5 round wait at 10 × 3 | Fixed | |
| Minor 6 pre-dose blocks timed | Fixed | `DOSEPRE` is the default |
| Minor 7 strengthen answers at 2 steps | Fixed | Reproduced |
| Minor 8 "closed ✓ by evidence" | Fixed | "Known from your playing"; consistent with PM v6 §5.3 |
| Minor 9 sub-daily concept throughput | Fixed (see minor 12) | |
| Minor 10 §5.1's exceptions | Fixed | |

---

## Substantive issues

### S1. The Ear round's 7-day rule, α and time model are PM v5's; PM v6 (committed first) closed the "ahead and away" route DA reopens

**Where:**
- Basis ("SPEC-PROGRESS-MODEL v5 (`aa7e62fb`) … **R1 abandonment rule**");
- §0 S2 ("PM v5 §3.3 R1, word for word");
- §3.6 Abandoned (third bullet);
- §4.2 rule 2a; DA-ROUND-1;
- Appendix D PM note;
- §3.6 "2.5–3.5 minutes";
- `ledger11.mjs:278` (`out = llr >= 0.5 * A ? 'pass' : 'fail'` for a round open > 7 days) and `:275` (α = 0.08).

**What DA v10 says.** "A round open for more than 7 days is decided at its next Ear session by the 30-item truncation rule on what it has (pass when LLR ≥ ½ · ln((1 − β)/α), else a fail), with no items played."

**What PM v6 says** (`05b7e98b`, committed before DA v10 `99e0ee33`):
- §3.3 "Abandoned (R1, R2)": "**A round left open for more than 7 days closes without a pass (R2)** … So quitting while ahead and staying away can never pass."
- §3.3 "At 30 items": "Only a round that **reaches item 30 in play** is decided by truncation."
- G8-i: "a round left at LLR 1.2 after 5 items and reopened 8 days later **does not pass**".
- PM's A-DA lists what "DA v10" must carry: "a round open more than 7 days is closed without a pass … re-offered later as a new round", and "the round time reads 2.7–3.8 minutes (α₁ 0.05)".

**Measured** (`aheadaway.py`; 4-choice, β 0.25, 200 000 first rounds a cell).

The "ahead and away" policy is PM's own fourth policy: leave as soon as LLR ≥ ½ · ln((1 − β)/α) before item 10, then no round for 8 days. Pass rate per round:

| α | true q | Never quits | **Ahead and away under DA v10's text** | of which decided at < 10 items (median n) | Under PM v6 R2 |
|---|---|---|---|---|---|
| 0.05 (PM v6 α₁) | 0.4 | 0.8 % | **5.4 %** | 5.1 % (6) | 0.3 % |
| 0.05 | 0.5 | 4.8 % | **12.9 %** | 11.1 % (6) | 1.9 % |
| 0.05 | 0.6 | 19.0 % | **30.1 %** | 22.2 % (6) | 7.9 % |
| 0.08 (`ledger11`) | 0.5 | 9.0 % | **20.1 %** | 16.4 % (5) | 3.7 % |

- At a true q of 0.5, DA's rule makes leaving while ahead 2.7 times as good as playing on.
- Most of those passes rest on 5–9 answers, below PM's 10-item floor.
- PM's 90-day gate (< 10 % cumulative at q 0.5) was measured with R2 in place. Under DA's rule one ahead-and-away round alone exceeds it.

**The route needs no time away.** DA defines no decline of a *resumed* round. If "Later" on the resumed offer is an ordinary decline, then two declines make it a pick (the "Check now" row, no plan minutes). The learner keeps practising Ear daily and simply does not tap the row for 7 days, and the round is then truncated.

An honest learner hits the same path by accident: a call at item 8 with LLR 1.2, then a week's trip.

**Also PM v5, not v6:**
- **α 0.08 in `ledger11`**, not α₁ = 0.05 with the lifetime halving.
- **The round-time model.** `ledger11` gives the follower rounds a mean of **2.38 min**, 23 % over 3 min (`outL11_eardaily_ab.txt`). PM v6: mean 2.7–3.8, p90 4.8, max 5.8 min. DA's §3.6 says "2.5–3.5".
  - So the Ear "minutes past T" and the last-segment draw in §9.8 are understated, and the Ear rows were not run at PM's lengths.
- **"Quit-when-losing route closed" is by construction in the harness.** `quitlose` abandons only at n ≥ 6 with LLR ≤ 0.6 · ln(β/(1 − α)) < 0, which is exactly the fail region. My `quitlose`-only Ear 20 run gives 187 abandonments and 187 fails.
  - The falsifiable quantity is the false-promotion rate, and DA measures none.

**Fix.**
1. Replace the 7-day bullet with PM v6's text: closed without a pass; counts for α_k; a fail if LLR < 0, else re-offered later as a new round. Only a round played to item 30 is truncated.
2. Define a decline of a resumed round. Either it does not exist (a resumed round is a continuation; "Later" is an abandonment), or it is a decline that never turns the round into a pick.
3. Cite PM v6 (`05b7e98b`). Use α₁ 0.05 with the lifetime halving and PM's time model (9 s an item, 11 s cap, 20 s brief) in `ledger11`. Re-quote the Ear rows of §9.8, the minutes past T and "2.7–3.8 minutes".
4. Add an `aheadaway` profile to DA-ROUND-1. Assert that DA's scheduling never raises the pass rate above PM's G8-i figure (± 2 points).

### S2. The 3× and 1× paces break the streak of a learner who follows them exactly

**Where:**
- §5.1 (3× = 5 practice days, 1× = 3);
- §8 "Days a week 3–7";
- §10 ("counts for your streak");
- §11.2 (streaks out of scope);
- BADGES v6 §1.1 / D17 / P01, P02, F20: `streakDays(p)` and `streakState(…, { weeklyTarget: settings.streakWeekly })` (streak.ts:92–93; progress.ts:529 `streakWeekly` "practice days a week (3–6); absent / 0 = every day"; App.tsx:4727).

**The gap.**
- DA adds `practiceDays` and the paces.
- The streak's rest-day rule reads a **separate** setting, `streakWeekly`, which DA never mentions or sets.
- With `streakWeekly` unset, a missed day breaks the streak unless a freeze is banked. One free freeze is added per week, and at most 2 are held (`MAX_FREEZES` 2).

**Measured** (`streakpace.test.ts`, the real `streakState`; 8 weeks of exact pace following, from a Monday):

| Pace (as DA schedules it) | `weeklyTarget` unset (DA as written) | `weeklyTarget` = the pace's days |
|---|---|---|
| Daily (7) | 56 / best 56 | 56 / 56 |
| **3× (5 days, the recommended minimum)** | **5 / best 5** | 40 / 40 |
| **1× (3 days)** | **0 / best 2** | 24 / 24 |

**Consequences.**
- The plan the app recommends as its minimum (§5.4) resets the visible streak every week for a perfect follower.
- So do P01 (Streak), P02 (Steady Weeks, ≥ 3 streak days a week) and F20, which call the same function (BADGES D17, "the same call as the visible streak").
- This is a discouraging signal produced by following the plan exactly: the owner's "no discouraging zeros" and "everything connects" rules.
- It also undercuts DA's own copy: "Short practice · counts for your streak" holds, while a full plan on the plan's own days does not.

**Fix.**
- State in §8 / §5.1 that choosing a pace sets the streak's weekly target: `streakWeekly` = `practiceDays` when it is < 7, and unset at 7. Or have `streakState` read `practiceDays`.
- Say which wins when the learner sets `streakWeekly` by hand.
- Add a DA test: a learner following each preset for 8 weeks keeps an unbroken streak (BADGES P01 equals the visible streak).
- Send BADGES a one-line note, since `weeklyTarget`'s source changes.

### S3. Custom plans: no dose quota, and the recommended-minimum test does not match the measured minimum

**Where:**
- §3.1 Dose quota and Fixed cost (quota and reservation keyed to "the daily pace", "3×", "1×");
- §4.2 rule 6; §8 ("a manual change → Custom"; Days a week 3–7);
- §10 pace sheet (Custom rows);
- §5.4 ("Recommended minimum … the smallest plan the harness shows keeping every axis at ≥ 3 sessions a week and every Time and Touch dose"; "**Below** = `practiceDays` < 5, or `dailyMinutes` < the recommended length. A daily learner below the daily-from length is not 'below'");
- DA-MIN-1, DA-DOSE-1.

**(a) The dose quota is undefined for Custom, and the reading decides everything.**
- Custom is a normal state: any manual change of days or length.
- `ledger11`'s `quota()` silently keys the quota to the weekly count (target ≥ 7 → 2 + 2; ≥ 3 → 1 + 1; else alternating), and reserves only when target < practice days. The spec says none of this.

Measured with `ledgerR10.mjs` (32 seeds, piano jazz):

| Custom plan | Weekly count | Quota read by the weekly count (harness's implicit rule) | Quota read as "daily, 2 + 2 from F" |
|---|---|---|---|
| 7 × 20 | 5 | 1 + 1 fed, 0 % of weeks short | **0.00 + 0.01 fed, 100 % of weeks short** |
| 7 × 15 | 3–4 | 1 + 1, 0 % short | **0.00 + 0.06, 100 % short** |
| 4 × 30 | 4 | 1 + 1, 0 % short | 2 + 2, 0 % short |
| 4 × 25 | 4 | **0.67 + 0.20, 80 % of weeks short** (target = days, so not reserved) | — |
| 6 × 20 | 4 | 1 + 1, 0 % short | — |

So:
- under one reading the dose line shows "Time: this week's doses are next" every week, all year;
- under the other the plan is fine;
- at 4 × 25 the harness's own implicit rule leaves 80 % of weeks short.

**(b) The minimum line misfires.**
- 4 × 30 piano gives every axis 4 a week and the doses in full (both readings), more than the 5 × 20 minimum on every measured criterion. It is still "below" by `practiceDays` < 5, so it shows "at least 5 sessions a week of 20 minutes".
- The "smallest plan the harness shows" claim was measured only at the presets and at the lengths below them (15 × 5, 10 × 3). No Custom days × length combination was run.
- The two §5.4 sentences contradict each other for a 7-day learner below the recommended length:
  - 7 × 15 is "below" by the definition (15 < 20);
  - it is "not below" by the daily-learner exception.
  - DA-MIN-1 tests the first.

**Fix.**
1. Define the quota and the reservation from the plan, not the pace label. For example:
   - 2 + 2 from F when every axis is planned on every practice day and the measured F holds the doses;
   - otherwise 1 + 1 reserved when the weekly count is ≥ 3;
   - otherwise alternating, reserved.
   Measure the Custom grid (days 3–7 × the length chips) in `ledger11` and put it in DA-DOSE-1.
2. Define "below" by the measured outcome of the learner's plan: the minimum weekly count < 3, or the dose quota not fed, from `projectWeek` or the measured grid. Not by `practiceDays` < 5.
   - Or, if the owner wants the literal "fewer or shorter sessions" trigger, drop "smallest plan the harness shows" and say the line is a convention.
3. Make DA-MIN-1 assert the chosen rule on 4 × 30, 6 × 20 and 7 × 15.

---

## Minor notes

1. **The concept line's budget in `ledger11` skips the warm-up and the check pass.**
   - At `ledger11.mjs:337`, `cFirstBud` subtracts the review and the doses but not `warmMinutes(T) + 2`. The doses' budget subtracts all three (`preX`).
   - With the budget as rule 3 orders it (`CBUDFIX`):
     - the spec's under learner still cuts 0 lines;
     - the habitual ender cuts 5–58 lines in 32 × 84 days (≤ 7 %, waits ≤ 3 days), against 0 in `ledger11`.
   - `conceptRace11` itself gives the ender 655 cut lines at daily 30 (24 % of its concept lines), with 0.0 % levelled past.
   - §0's "0 concepts cut for every profile" should read "for the ledger's profiles (stops at ≥ 0.6 T)". Fix the budget.
2. **"A phone call costs nothing (the round resumes)"** (§3.6) and DA-ROUND-1's "the `interrupt` learner's rounds resume within 1 session".
   - In an interrupt-only Ear 20 run, **36 of 106 abandonments (34 %) are fails**: interrupted while losing at ≥ 5 items. PM accepts that.
   - Reword: a call costs nothing unless the round was losing.
3. **Arithmetic.** §9.8's "293 abandoned, 223 fails, the other 69 resumed" leaves one round open at the run's end. Say so.
4. **Reproducibility.** `outL11_daily.txt` came from an earlier build of `ledger11.mjs` (no `pNoF` / `pRoom`, no `quitlose` / `interrupt` rows). Its numbers match the current script on all 226 shared rows. Regenerate it in one run, as round 8 asked of `outL10.txt`.
5. **Versions.**
   - Basis cites PM v5, TV v13 / "HEAD v14" and BADGES v4. PM v6 (`05b7e98b`), BADGES v6 (`dc23656c`) and TV v16 (`172b1cc6`) were committed before DA v10.
   - TV v16 I7b already reads "k of n … the pace's own quota (DA §3.1, v10)". TV v17 (`b168425c`) adds the k = 0 wording and the no-line case. The Appendix D TV note is done; cite it as applied.
   - The code pin is 0a1a0514, while HEAD is now `b168425c`. That is docs only, so the citations stand.
   - ANALYSIS-PATH-ROLE.md, the basis of Q18, is untracked in git. Cite a committed copy.
6. **The carrier's place.**
   - §1 and rule 3 put the carrier inside the dose group, before the concept line: "the owed doses (family, Touch; on a carrier day the main host opens with Technique and its carrier take) → concept line(s)".
   - §3.4 says the carrier sits "after the family and Touch doses and the concept line".
   - §3.4's "an early stop does not cut it" overclaims: a stop before the dose group does cut it. Pick one place and say "an early stop after the dose group".
7. **The dose line's wording.**
   - "Time: {k} of {n} doses this week" reads "1 of 1 doses" at n = 1. The plural table has no "doses" row.
   - The zoom-out is shown "once a week (the first session of a new week)". At that moment this week's k is always 0, so it always says "this week's dose is next".
   - Say which week the line reports. If it is last week, define a wording for a week that ended with k = 0 that is neither "0" nor "next".
8. **Hebrew maqaf.** `AxisName` renders Latin (`translate="no"`), so "{Time} ו{Touch}" renders "וTouch". The spec's own convention is "ל־{axis}". Use "ו־{Touch}", and "ב־ / ל־{course}" when the course name can be Latin.
9. **Q14 is stale.** It still says "Time and Touch by dose count (2 fed a week)" and "at sub-daily paces the weekly count for every profile". §9.8 says the quota, and "but skip and lapse".
10. **The habitual ender's balance is not reported** (no change to the promise; the main session's decision stands).
    - In the ledger (every session 0.4–0.7 T), the segment balance is **0.25–0.42** at the daily presets (median 0.18–0.29) and 0.31–0.50 at 3×.
    - Round 9 reported this profile. One §9.8 row keeps it visible.
11. **The rule's gaps for PM v7** (cap of 4 rounds per area × tier per year, in progress).
    - DA plans and reserves a round whenever an area is "ready". It should do so only when PM would offer one (cap, cooldown).
    - Say whether a decline or a pick-row round uses a cap slot.
12. **Sub-daily concept waits in the ledger.** At a demand of 0.3 a day (2.1 a week, above the 3× capacity of 1.56–2.03), the follower's wait at piano jazz 20 × 5 is p50 8, p95 22, max 37 days, with a queue of 12. Piano classical 15 × 3: p95 46, max 58.
    - DA-CONCEPT-2's 3× p95 ≤ 11 is the catalogue-sized race. State that the ledger's demand is a stress demand above capacity, and quote these waits beside the throughput.
13. **"Teacher-set plans show it to the teacher"** (§5.4). TV v16 defines no teacher-set pace or days. Define the source, or drop the sentence.
14. **The zoom-out and "never inside a session".** The zoom-out appears at "the first session of a new week". Say that it is on Today before Start, so the minimum line on it is not "inside a session" (DA-MIN-1).

## The DA-MIN-1 copy

- The tone is mature and free of guilt words: no "only", "just", "should" or "don't miss"; numbers never 0. "For the best results in {course}" is a neutral claim.
- The values match §5.1's 3× presets and daily column in every row.
- The mismatch is in the trigger and the "smallest plan" claim (S3), and in the Hebrew maqaf (minor 8).

## Profiles checked

| Profile | Result |
|---|---|
| Follower, slow learner | 0.0000, \|r\| 0.000 (reproduced; a consequence of the rules) |
| Near follower | 0.010–0.073 (reproduced) |
| Device split | ≤ 0.164 / \|r\| ≤ 0.506 on the writer's seeds; ≤ 0.136 / ≤ 0.449 on 256 more fresh seeds; within the bounds |
| Under (30 % of days at 0.6 T) | ≤ 0.200 writer's / fresh; ≤ 0.194 on my 256 seeds; gated at 0.22 (main-session decision, not reopened) |
| Habitual ender (every session 0.4–0.7 T) | Balance 0.25–0.42 daily (unreported, minor 10); doses fed ≥ 99 % of weeks at 3× / 1×; concept lines 0–7 % cut, nothing levelled past daily |
| Over, binge, lapse, gated, opens | As stated (reproduced) |
| Round decliner, decline-once | 0.0000, re-offered after 1 session (reproduced) |
| Quit-when-losing | 187 / 187 abandonments are fails (by construction: S1) |
| Interrupted (3 % an item) | 34 % of its abandonments are fails (minor 2) |
| **Ahead and away** (gaming) | **12.9 % per round at q 0.5 under DA's 7-day rule vs 1.9 % under PM v6 (S1)**; with "decline twice → pick" it needs no time away |
| **Exact 3× / 1× pace follower** | **Streak 5 / best 2 after 8 weeks (S2)** |
| **Custom 7 × 20, 7 × 15, 4 × 25** | **Doses 0–100 % of weeks depending on an undefined rule; 4 × 30 shown "below" while above the minimum (S3)** |
| Switching course / cross-course | As before (A8, accepted) |
| Tapping, idle play | Closed by the idle guard |
| Level-test taker | `test` kind: matches BADGES v6 |

## Next round should see

- **S1:** PM v6's 7-day close word for word; a defined decline of a resumed round; α₁ 0.05 with lifetime halving and PM's time model in `ledger11`, with the Ear rows re-quoted; an `aheadaway` profile in DA-ROUND-1.
- **S2:** the pace sets the streak's weekly target (or the streak reads `practiceDays`), with a test, and a note to BADGES.
- **S3:** a dose quota and reservation rule for any days × length, measured on the Custom grid; "below" defined by the measured outcome (or the "smallest plan" claim dropped); DA-MIN-1 on 4 × 30, 6 × 20 and 7 × 15.
- Minor notes 1–14.
