# Review: SPEC-DAILY-ALLOCATION v13, round 13 (independent)

**Reviewed.** docs/SPEC-DAILY-ALLOCATION.md v13 (1 697 lines), committed at `6b6184a0` on `redesign-v2`. I worked read-only: no spec or code was edited.

Two commits landed after DA v13: `d8cac8ca` (TV round-24 review) and `6e082448` (**TV v25**). I read DA against the versions the brief names: PM v8 `58ef7831`, TV v24 `4dc3c9d9`, BADGES v13.1 `89afd4d0` and H2 v20. Where TV v25 changes something DA points at, I say so (S3, minor 1). PM v9 is not committed, so PM v8 still has no cold definition and no item rule.

My files are in `C:\Users\user\AppData\Local\Temp\claude\c436aed9916024df\7d95a6bd-c8e4-46b3-b5db-c36d5288cc2e\scratchpad\r13\` (copies of `da14\` plus my models).

## Method

**1. The writer's harnesses, re-run from `da14\`.** Each of these reproduces the writer's output byte for byte:
- `run14.mjs`, both modes (`out14b.txt`, `out14b_i.txt`). The sweep has 333 520 cases with 0 errors. 4 752 of the 5 498 round cases are hosted. The Q17 cells are 131 120, all of them in the check pass.
- `worked14.mjs` (`outW14.txt`).
- `midweek14.mjs` (`outMidweek14.txt`).
- `ledger14.mjs` with `NEX=3 PDUE=0.25 NSEED=64`, RUNS Ear 20 × 7, 10 × 3 and Ear exam 20 × 7 (`outItem_n3_p0.25.txt`).
- `tests\streak13.test.ts` (vitest): 2 / 2 pass.

**2. Falsification tests on results that could hold by construction.**
- **The round-first assertion (mutation test).** I moved the round back after the check pass in a copy of `shape14.mjs` and kept the v13 checks. The sweep then reports 4 691 errors, of the kinds "Ear practice before the round" and "check pass before the round". So the check does real work.
- **The item rule with the rule switched off.** I ran `ITEMRULE=0` against `ITEMRULE=1` at Ear 20 × 7, 15 × 5, 12 × 3, 10 × 3 and Ear exam 20 × 7, with 64 seeds, at normal and heavy load (S1).
- **`skipseeds.mjs`.** This is `run14.mjs`'s 56-day block for Ear and Ear exam at 10, 12, 15 and 20 minutes, run over **200 seeds** (seed 0 is the writer's own `rng(17 + T)` and reproduces their figures). I ran three variants:
  - the writer's model (daily);
  - `SUB=1`, which plays only 3 days a week, the real 1× cadence;
  - `RL=sprt`, which takes round lengths from PM's SPRT at a ready learner's true q of 0.6–0.75.

  The outputs are in `outSkipSeeds.txt` (S2).
- **The lowest-target rule.** For an exact follower the 0 / 0 result holds by construction: the follower always plays at least min(old target, new target) sessions in the change week. So I tested the other side, the gaming side (minor 7).
- **`stub.py`.** This compares what TV v24 and TV v25 require of a stub week with three readings of DA's "scaled" plan (`outStub.txt`, S3).

**3. Citations.**
- `git diff 58ef7831 HEAD -- src supabase public` is empty at `6e082448`.
- These citations hold at HEAD:
  - practiceSession.ts:61 (`weeklyGoalMin`);
  - App.tsx:2938 (`baseMinutes`), :3084 and :3089 (`dailyMin`, `tomorrow.minutes`), :4727 and :4728 (the diary);
  - progress.ts:449 and :451;
  - PracticeDiary.tsx:299–303;
  - streak.ts:37 (`weekOf`), :70, :73 and :92.
- "`weeklyGoalMin` … read at App.tsx:780" is off: it is read at :773, :3026 and :3083 (minor 9).

**4. Cross-spec reading.**
- **TV v24 §4.2** (:911–:920): `targetOn`, the change week's lowest target, `setDated`, the union trigger, `minutesOn(course, day)` and `weekStartLog` with its stub week. I also read the TV v25 diff.
- **BADGES v13.1:** P01, P04 and the TV pin.
- **PM v8 §3.3:** the Items row (:502) and the cold trials (:473, "after ≥ 8 h").
- **H2 v20:** :106, :128, :138, :139, :142, :228 and :891 (the 10 % gate, H19).

## Verdict: **NOT CLEAN**

Round 12's three blockers are fixed in substance:
- **S1, the Ear order.** It is written once in §1, rule 3 and §9.4. It is asserted in the sweep, and the assertion is not vacuous. The worked days are regenerated. Two stale sentences remain (minor 2).
- **S2, cold.** The definition is now "no measured Ear-course take earlier that day". It applies to rounds, picks, re-offers and card rows, and it has fixtures.
- **S3, the mid-week drop.** TV v24 adopts the lowest-target rule, and the writer's `midweek14.mjs` gives 0 broken and 0 freezes in all 12 pairs.

Ten of round 12's 11 minor notes are closed; note 1 (the pins) is half-closed (minor 1).

v13's own additions open four blockers:
- **S1.** The item rule breaks the round-wait bounds that DA still states. The writer's own outputs show this. The harness also models an item-blocked day as a wait for lack of minutes, which the spec does not.
- **S2.** The Ear 1× decision and DA-OFFER-2 rest on one 56-day seed. Across 200 seeds, at the real 3-days-a-week cadence, **Ear exam 10 × 3 breaks H2's 10 % gate in 11 % of runs**, as Ear 10 × 3 does (9 %). The spec keeps the first and moves the second. Ear 12 × 3's "0.0 %" is 1.5–3.5 % of runs above the gate.
- **S3.** The stub week is planned "scaled to its practice days", with no rounding rule. The rounding decides whether an exact follower spends a freeze at the he / IL release (a 6-day stub). The right rounding changed between TV v24 and TV v25.
- **S4.** "Pick when warm is closed by rule" is not true across devices, nor across midnight. PM's own cold trials use ≥ 8 h.

---

## Round-12 issues: status

| # | Status | Note |
|---|---|---|
| S1 one Ear order | **Fixed** (re-measured) | Sweep: 0 errors with the round-first checks. A mutation puts the round after the check pass and gets 4 691 errors. `outW14.txt` matches §4.3's table. Two old-order sentences remain in §3.6 (minor 2) |
| S2 one definition of cold | **Fixed as framed** | "No measured Ear-course take earlier that day", with fixtures (1)–(5). The cross-device and midnight gaps are S4 |
| S3 mid-week drop | **Fixed** | TV v24 :912 (lowest target in force). Reproduced: 0 / 0 in 12 pairs on both week starts. The day rule spends freezes in 49–73 % of runs and breaks the streak in 16 % at 4 → 3. TV v25 now states that unset counts as 7 |
| Minor 1 pins | **Half** | Minor 1 |
| Minor 2 `weekStartLog` | **Fixed, but under-specified** | S3 |
| Minor 3 +minutes not monotone | Fixed | Reported in DA-DOSE-1 |
| Minor 4 stale figures | Fixed | 293 of 847, the `aheadlater` sentence, the ender median 0.27. §3.6 :386 still names `ledger12.mjs` (minor 2) |
| Minor 5 `projectWeek` | Fixed | §5.4 now defines it as the harness's computation. The harness's preset map lacks Ear 3 × 12 (minor 5) |
| Minor 6 global readers, P04, migration | Fixed | :3026 and :3083 are unnamed (minor 9). BADGES has not adopted P04 per course (minor 8) |
| Minor 7 signature | Fixed | |
| Minor 8 "its days" | Fixed | TV v25 says "its sessions" |
| Minor 9 Q16 / DA-SYNC-3 | Fixed | |
| Minor 10 item rule | **Fixed as a rule; the cost is unreported** | S1 |
| Minor 11 choosing the day | Fixed | Relayed in the PM note |

---

## Substantive issues

### S1. The item rule breaks the round-wait bounds DA still states; the harness reserves after an item-blocked day, which the spec does not

**What the spec claims.**
- §3.6 Minutes: the next Ear session with room is "at most one session later at the daily and 3× paces, at most two at 1× (harness `roundWaitMax` 1 / 1 / 2)".
- DA-ROUND-1: "the round waits ≤ 1 session at the daily and 3× presets and ≤ 2 at 1×", and a declined round is "re-offered on the next cold day".
- §9.8 says the same, and so does the open PM item in §14 ("≤ 2 sessions at 1×").
- About the item rule, §3.6 says only: "The weekly count and the balance are unchanged (follower 0.0000)".

**What the writer's v13 outputs show.** `outItem_*.txt` and `outEar12x3.txt` give the follower's `roundWaitMax` as follows; my 64-seed runs give the same:

| Preset | Item rule off (`ITEMRULE=0`) | On, normal load (p 0.25, 3 exercises) | On, heavy load (p 0.6) |
|---|---|---|---|
| Ear 20 × 7 | 1 | **2** | **15** |
| Ear exam 20 × 7 | 0 | **3** | 11 |
| Ear 15 × 5 (3×) | 1 | **4** | — |
| **Ear 12 × 3 (the new 1×)** | 2 | **5** | **16** |
| Ear 10 × 3 | 2 | 3 | 11 |

Other measured effects:
- **Decline-once at Ear 12 × 3:** the re-offer comes at a median of 1 session, a p95 of 2 and a **max of 5** with the rule on, against 1 / 1 / 1 with it off.
- **Honest `interrupt` learners under heavy load:** their resumed rounds wait past PM's 7-day close. There are **24 closes at Ear 12 × 3** (49 resumes) and **8 at Ear 20**, against **0 with the item rule off**.
  - Each close counts toward PM's growing cooldown, 3 · 2^(k − 1) days. So the app's own supply, not the learner, lengthens the learner's next wait.
  - The spec says "PM's 7-day close still counts by date", but it does not report this cost.

**A harness and spec mismatch.**
- In `ledger14.mjs` :332, an item-blocked day falls into `st.roundWait++; st.roundWaitRoom++`, which counts it as a wait **for lack of minutes**. So the next day reserves the round, and the review may yield.
- The spec says an item-blocked day is "no decline, no P, no minutes". It reserves only after a wait "for that reason", meaning lack of minutes.
- So the review-yield and review-minute figures under the item rule come from a rule the spec does not state. At Ear exam 20, `reviewYield` is 0 with the rule off and 20 with it on.

**Fix.**
1. State the new bounds as measured, per preset and load: normal 2 / 4 / 5 (daily / 3× / 1×), heavy 15–16. Do the same in §3.6, DA-ROUND-1, §9.8 and the PM item in §14. Alternatively, keep the old bounds and say they hold only for waits for lack of minutes.
2. Report the item rule's other costs: the re-offer max and the closes by date for `interrupt`.
3. Choose and state one of two rules:
   - (a) an item-blocked day is not a wait for minutes, and fix `ledger14.mjs` to match; or
   - (b) it is, and the spec says so.
4. Put to PM: a round that is **open and blocked by the item rule** does not age toward R2 on that day, or R2 does not count toward the cooldown when the close comes from supply. PM owns that rule; DA should name the cost.

### S2. Ear 1× and DA-OFFER-2 rest on one 56-day seed; across seeds, Ear exam 10 × 3 fails the criterion that moved Ear to 12 × 3

**The claim.**
- Q29: "10 × 3 skips 10.8 % … 12 × 3 gives 0.0 %".
- §5.1: "Ear exam 1× stays 10 × 3 (2.3 %)".
- DA-OFFER-2 claims a skip share "< 10 % on every preset".
- Each figure is `skip share max` from **one** 56-day run (`run14.mjs` :101, `R = rng(17 + T)`). It is the per-area maximum for a single learner. That learner plays **every day** at T, not 3 days a week.

**Over 200 seeds** (`skipseeds.mjs`, `outSkipSeeds.txt`; seed 0 reproduces 10.8 / 0.0 / 2.3 / 7.3). Each cell gives the share of 56-day runs whose skip share is above 10 %, with the maximum in brackets.

| Length | Daily play (the writer's model) | 3 days a week (`SUB=1`) | 3 a week, heavy load | Daily, rounds from PM's SPRT at true q 0.6–0.75 |
|---|---|---|---|---|
| Ear 10 | 4.0 % (14.7) | 9.0 % (26.3) | 17.5 % | 18.0 % |
| **Ear 12** | 0.0 % (5.9) | **1.5 % (12.5)** | **3.5 %** | 0.5 % |
| **Ear exam 10** | 1.5 % (12.0) | **11.0 % (26.7)** | **17.0 %** | 10.0 % |
| Ear exam 12 | 0.0 % (7.3) | 0.0 % (9.5) | 0.0 % | 0.0 % |
| Ear / Ear exam 15, 20 | 0.0 % | 0.0 % | 0.0 % | 0.0 % |

The writer's figures are:
- 10.8 % at Ear 10 (seed 0 sits in the tail: the median is 2.6 %);
- 2.3 % at Ear exam 10 (the median is 0.0 %, but the cadence is daily).

At the real 1× cadence the two presets are alike. Ear exam 10 × 3 puts 11 % of early stoppers above H2's gate, and H2 makes such learners' unplayed checks count as misses (H2:891).

The direction of Q29 holds, and I do not reopen it. But:
- "decided by measurement" for Ear and "stays (2.3 %)" for Ear exam apply one criterion two ways;
- DA-OFFER-2's "0.0 % at Ear 12 × 3" is a single draw.

The interrupt row has the same single-seed origin. Its range "10.5–22 %" also leaves out Ear 10's 28.0 % (`out14b_i.txt`).

**Fix.**
1. Make DA-OFFER-2 a multi-seed test at the preset's real cadence: 3 days a week at 1×, 5 at 3×, ≥ 200 learners. State the criterion, for example "≤ 2 % of learners above H2's gate".
2. Apply that criterion to both Ear presets. Ear exam 1× then moves to 12 × 3 (0.0 % in every variant), or the spec states that 11 % of its early stoppers cross the gate.
3. Restate Ear 12 × 3 as measured, for example "1.5 % of learners above the gate, 3.5 % at heavy load".
4. Quote the `interrupt` figures the same way.

### S3. The stub week's plan is "scaled" with no rounding rule; the rounding decides whether a follower spends a freeze

**Where.**
- §11.2: the stub week is planned "as a week of its own (its weekly count and dose quota scaled to its practice days)".
- The cover row's `weekIndex`: "stub weeks count".
- DA-STREAK-1 has no week-start change in either part (A) or (B).

**Why it is load-bearing.**
- The streak judges a stub of L days by an allowance scaled from the week's rest days.
- The follower plays the sessions DA's plan shows for that stub ("This week ▣▣▣", the strip's "k of t").
- If DA's count is lower than the streak's, an exact follower spends a freeze. That is round 11's S2 again: plan and streak on different weeks.
- **Every he / IL learner** meets one stub: the release-time move to Sunday weeks makes a **6-day** stub (Mon–Sat). The reverse change makes a 1-day stub.

`stub.py` gives the sessions the streak needs against DA's three readings of "scaled" (n = the target):

| Case | TV v24 needs (`floor(rest × L / 7)` allowance) | TV v25 needs (L < 3: none; else `round`) | DA floor(nL/7) | DA round(nL/7) | DA ceil(nL/7) |
|---|---|---|---|---|---|
| 3× (n 5), L 6 (he / IL release) | 5 | 4 | 4 | 4 | 5 |
| 1× (n 3), L 6 | 3 | 3 | **2** | 3 | 3 |
| n 4, L 6 | 4 | 3 | 3 | 3 | 4 |
| n 3, L 1 (Sun → Mon) | 1 | 0 | 0 | 0 | 1 |

- Under the TV v24 that DA pins, only `ceil` is safe. A `round` plan costs every 3× he / IL follower a freeze at release.
- Under TV v25 (`6e082448`), `round` is safe and `floor` is not.
- DA leaves the choice to the builder, and the safe choice depends on which TV the builder reads.

**Fix.**
1. Define DA's stub plan as **exactly the streak's need**: `stubSessions(n, L)` = TV §4.2's count (v25: 0 for L < 3, else L − round((7 − n)L / 7)), one shared function. Scale each axis's weekly count and the dose quota from it, and state the rounding. A 1× stub owes at least 1 per axis only when stubSessions ≥ 1.
2. Re-pin TV v25.
3. Add to DA-STREAK-1 the he / IL release stub (L = 6) and Sunday → Monday (L = 1). Run them for every pace, with an exact follower of DA's stub plan, and assert 0 freezes and 0 breaks.

### S4. "Pick when warm is closed by rule" is not true across devices or across midnight

**The claim.** §3.6 says "Pick when warm is closed by the cold definition above (no measured Ear take earlier that day), not by measurement". The PM note relays the same definition.

**Three routes the rule as written leaves open.** The first two are honest patterns, not only gaming.
- **(a) Two devices.**
  - A learner practises Ear on the phone offline (the commute), then opens the tablet at home. The tablet knows no Ear take today, so it offers the planned round, or a pick, warm.
  - DA already handles the same problem for checks: at merge, a check take that another device's take preceded within the hour is re-marked warm (§9.1, H2:128, :139).
  - No such rule exists for a round.
- **(b) Midnight.**
  - Ear practice at 23:40, then "Check now" at 00:05: the round is cold by "that day" but 25 minutes warm.
  - PM's own cold trials need **≥ 8 h** since the last practice (PM v8 :473). H2's cold take needs ≥ 1 h (H2:128).
  - "That day" is also undefined: DA's canonical `dayZone` day or the device's local day (§11.2 keeps H2 and the streak on the device day).
- **(c) "Ear-course take."**
  - A piano learner's By-ear segment, an Ear topic on the piano course's concept line (§3.6 "→ the non-axis line"), or a workout Ear block in another course all write Ear-like evidence.
  - PM counts "the workout's Ear blocks" among its cold-trial sources (:473), so whether these count toward warmth matters. Whether they are "Ear-course" takes is unstated.

The warm lift is worth a doubling of the pass chance at +0.05 (round 12's `warm.py`: 4.75 → 9.88 %).

**Fix.**
1. Define cold as "no measured take writing Ear evidence, from any course, **earlier that `dayZone` day or within the previous 8 h**", which aligns with PM :473.
2. Add a merge rule: a round whose first item follows, by server time, another device's Ear take within that window is **re-marked warm**. PM decides what a warm round's result means (void, or not counted toward a pass).
3. Add both to DA-ROUND-1's fixtures and to the PM note.
4. Strike "closed by rule" until then, or qualify it: "on one device".

---

## Minor notes

1. **Pins.**
   - The Basis says "`git diff 58ef7831 HEAD -- src` is empty at HEAD 4dc3c9d9". DA v13 itself is `6b6184a0`, and HEAD is now `6e082448`. The diff is still empty.
   - §3.1 "Measured take" cites "TV v24 §4.2, `bb881841`", but `bb881841` is TV v22.
   - TV v25 (`6e082448`) has landed. It maps "unset" to 7 before the minimum, which the reference model in `midweek14.mjs` already assumes. It adds the stub floor (S3), and it adds `KEEP_SETTINGS` for the three logs. Re-pin to TV v25.
2. **Two old-order sentences remain** (round-12 S1 residue).
   - §3.6, What DA owns: "It is placed **right after the check pass**, never mid-block". It also says "`ledger12.mjs` uses it".
   - §3.6, Concept line "Place in the session (v10)": "the check pass, the round, the review, the doses …".
   - Both contradict rule 2a and rule 3. Replace them with rule 3's wording.
3. **"Next Ear session" against the cold rule.**
   - Rule 2a and §3.6 still say a declined round is "re-offered at the next Ear session", while DA-ROUND-1 fixture (4) says the next day.
   - DA-ROUND-1 also says "≤ 1 a session"; under the cold rule it is ≤ 1 a day.
   - An abandoned round's **resume** is not named in the cold sentence ("a round, a pick, a re-offer or any other card row"). Under the rule it waits for the next day, while PM R1 says "the next Ear session with room". Name the resume, and tell PM.
4. **A plan built at open with a reserved round, on a day that turns warm.** A learner opens Today (the plan reserves the round), plays an Arcade Ear game, then starts the session. The round may not start. Say that the plan is rebuilt without it:
   - its 3 minutes return to the segments;
   - the day is not a "wait" and not a decline.

   Also state the cost for a route-first learner, one who starts with the Path or the Arcade every day: no round is ever offered. The fix could be to show the round row on PM's first-open card on every Ear screen.
5. **Ear 12 × 3 is not a preset in the harness.**
   - `ledger14.mjs` :500, `L1X`, has no Ear entry, so `presetTarget` still treats Ear 3 × 10 as the preset and 3 × 12 as Custom.
   - `outGrid13.txt` (DA-MIN-1's oracle) predates Q29.
   - Add `ear: 12` and re-run the Ear rows of the grid.
   - Also stale for Ear: §3.5 "piano / guitar / Ear 10 × 3", §4.3's sub-daily table "Ear 15 × 5 / 10 × 3", and Appendix C C1 (it lists 1× = 10 × 3 except four courses and voice; guitar pop 12 × 3 and Ear 12 × 3 are missing).
6. **The change week for DA's own counts.** The streak judges a change week by its lowest target, but DA does not say which n its weekly-count strip and its dose line ("k of n") use in that week. A 1× → 3× change on Friday cannot reach 3 per axis or 1 + 1 doses. State that DA's change week uses the lower pace's count and quota, as the streak does, so the zoom-out never reports a shortfall the change created.
7. **The lowest-target rule can be gamed weekly** (by construction for followers, so this is the falsifying side).
   - A daily-pace learner who practises 3–4 days and lowers the pace for one day each week (then raises it the next day) has every week judged by 3. The pace still shows daily.
   - The learner could set 3 by hand anyway, so the gain is small: the streak and P01 / P02 under a "daily" label.
   - State it as accepted, as DA does for its other gaming notes.
8. **BADGES v13.1 has not adopted P04 per course.**
   - BADGES P04 (:559) reads `minutesOn(d)` (TV v22).
   - DA-PACE-1 asserts `minutesOn(course, day)` (TV v24 and v25).
   - Add this to §14's open cross-spec items.
   - Also say in Appendix D that BADGES pins TV v23, not v24.
9. **Readers of the old global settings.**
   - `weeklyGoalMin` is read at App.tsx:773 and :3026 (the session goals) and :3083 (passed to SessionEnd), not at :780.
   - :3026 and :3083 are not scoped in §8.
10. **Worked days 17–18** are labelled "rule 2 fallback after the round" in `worked14.mjs`. Their output is an ordinary check pass, `checks 2 [Melody]`, not a fallback first visit inside the main host.
    - The Ear exception to rule 2 is therefore shown by no worked day.
    - It holds in the shaper by construction: `blocks.unshift` puts the round at index 0, and the mutation test shows the assertion would catch a breach.
    - Add one day where the fallback actually fires.
11. **An abandoned round and H2's gate.**
    - With the round first, a call that ends the session leaves that day's planned checks offered and unplayed. The `interrupt` profile (3 % an item) gives 10.5–28 % at Ear lengths.
    - The spec states this honestly. A follow-up for H2 v21 would be that checks planned after a round abandoned by an interruption are not counted as offered that day, so the honest interrupted learner does not pay H19's 42-day cost.
    - That is H2's decision; list it in Appendix D.
12. **Stale text.**
    - §14 says "No open owner question remains in v12".
    - §14's open-items header says "(v12; …)".
    - §0's changelog row says "All folded (Appendix B000000000)": it is fine, but the cross-reference to minor 10's "item rule's shortfall … measured" should now point to S1's wait figures.
    - DA-STREAK-1 (A)'s "daily → 1× (played Mon / Wed / Fri)" row in `streak13.test.ts` still starts from 0 / 2. Round 12 asked for a daily follower there, and the test is unchanged.

## Profiles checked

| Profile | Result |
|---|---|
| Sweep, worked days, Ear skip share (writer's seed), interrupt mode | Reproduced byte for byte; 0 errors; the mutation gives 4 691 errors |
| Mid-week pace changes, 12 pairs × 2 week starts | Reproduced: 0 / 0 under the lowest-target rule. It holds by construction for exact followers, and is gameable weekly (minor 7) |
| End-of-week changes, 200 random-day followers × 3–7 sessions | Reproduced (`streak13.test.ts`): 0 / 200 on both week starts |
| **Item rule: the follower's round wait** | **Ear 12 × 3: 5 sessions (2 with the rule off); heavy load 16; decline-once re-offer max 5 (S1)** |
| **Item rule: honest interrupted learner, heavy load** | **24 closes by date at Ear 12 × 3, 8 at Ear 20 (0 with the rule off) (S1)** |
| **Ear early-stopper skip share, 200 seeds, 3 days a week** | **Ear exam 10 × 3: 11 % of runs above the gate; Ear 12 × 3: 1.5 % (3.5 % heavy) (S2)** |
| **Stub week (he / IL release, L = 6)** | **The safe rounding differs between TV v24 (ceil) and TV v25 (round); DA does not say (S3)** |
| **Cold round: two devices, midnight, cross-course Ear evidence** | **Open; PM's cold trials use ≥ 8 h (S4)** |
| Two-course learner | `pace[course]`, `minutesOn(course, day)`, the global streak on the last set pace: consistent; the BADGES lag is minor 8 |
| Custom edges | Ear 3 × 12 treated as Custom by the harness (minor 5); Ear Custom 7 × 10 early stopper: 4 % of daily runs above the gate (reported, not promised) |

## Next round should see

- **S1:** the round-wait bounds restated under the item rule, or the rule changed; one rule for an item-blocked day, and the harness matching it; the cost of closes by date named for PM.
- **S2:** DA-OFFER-2 over ≥ 200 learners at the real cadence, with a stated criterion; Ear exam 1× decided by the same criterion.
- **S3:** `stubSessions(n, L)` equal to TV v25's need; stub rows in DA-STREAK-1.
- **S4:** cold over `dayZone` day + 8 h, any course's Ear evidence, and a merge-time warm re-mark for rounds; "closed by rule" qualified until then.
- Minor notes 1–12.
