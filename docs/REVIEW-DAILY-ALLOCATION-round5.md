# Review: SPEC-DAILY-ALLOCATION v5, round 5 (independent)

**Reviewed.** docs/SPEC-DAILY-ALLOCATION.md v5 (uncommitted, 1064 lines), on `redesign-v2`. The spec pins code at 32a49e36; HEAD is now c4e86a95 (minor 14). Read-only. Q18 (path speed) and the path-line minutes are out of scope (ANALYSIS-PATH-ROLE pending), checked only for consistency.

**Method.**
- **Writer's harness re-run.** `da6/run6.mjs` and `da6/ledger6.mjs` reproduce `out6.txt` and `outL6.txt` **byte-identically**: 240 240 sweep cases with 0 errors, the 28-day runs, and 32 seeds. `worked6.mjs` reproduces all ten §4.3 worked days.
- **My own scripts.** In `C:\Users\user\AppData\Local\Temp\claude\c436aed9916024df\7d95a6bd-c8e4-46b3-b5db-c36d5288cc2e\scratchpad\r5\`:
  - `shape6v.mjs` / `run6v.mjs`: copies of the writer's files with two switches.
    - `LEAVE1ALL` applies rule 2's "leaving ≥ 1 min of it" to every course, as the spec text says. The harness applies it to instruments only.
    - `Q19` sets the Range floor to 4 at T ≥ 20.
  - `peraxis.mjs` / `peraxisT.mjs`: the waiting checks per axis over 56 days. Waiting checks are either **carried** (they stay due, A7) or redrawn daily (as run6 does).
  - `vnr.mjs`: Voice days without Range in the plan.
  - `q19f.mjs`: F under Q19.
  - `ledgerW.mjs` / `ledgerC.mjs`: a copy of `ledger6.mjs` with the `WM` switch for the wall-time model:
    - `spec` = ledger6's own model, verified identical to outL6;
    - `noshare`: wall = planned × noise;
    - `overrun`: + U(0, 1 take) per segment;
    - `underrun`: − U(0, 2 takes), the keyCoach stop rule;
    - `first`: the overhead minutes land on the first segment;
    - `clamp`: overrun with C capped at the segment's budget;
    - plus classical piano at 20 × 5 and 10 × 3.
- **Rebuilt from the text.** I rebuilt rules 1, 2 and 6, §9.1–§9.3a and §11.2 from the spec text, then compared them line by line with `shape6.mjs` and `ledger6.mjs`. The diffs are below.
- **Cross-spec.** H2:101–108, :125–143, :189, :226–232, :891 and :1212. SM §6.1 (SM:655–668). 34 code citations checked (minor 14).

## Verdict: **NOT CLEAN**

- **Round 4's six issues are fixed in structure.** One unit with no κ, a pure fold, exercise-level warm-up exclusion, the check pass before the review, "not offered" for capped checks, record-day N, the attribution table, the fork watermark and server-stamped days are all there, and the harness reproduces.
- **Four problems remain, each measured or shown by the spec's own worked days:**
  - **S1.** The wall-time unit has a **take-granularity bias** that the ±10 % multiplicative noise does not model. With a realistic segment clock (overrun up to one take, or keyCoach's own stop of up to two takes), a perfect follower is at **0.11–0.23**, "over" at up to **0.28**, and follower |r| at **0.35–0.60**. That breaks DA-LED-8b, DA-LED-10 and the ±20 % promise.
  - **S2.** At the **Voice preset (25 min)**, Range's due checks are almost never offered:
    - 27–32 % are offered, and the backlog grows to 20 with carry, under the harness's rule;
    - **0 %** are offered under the spec's own rule-2 text.

    The pooled 11.9–19 % hides this, and "delays them by one session" is false. Separately, Voice has **no warm-up on days without Range** in the rotation (sub-daily paces), and the harness test skips that case.
  - **S3.** A8 opens a **check dodge** that H2 v20 closes. On a bad day the learner practises through "Something else" or a focus session only: no record is written, nothing is offered, and nothing is unplayed.
  - **S4.** The decided **Q17 cells are not bound by the cold-check rules.** The worked day "Q17 open on Harmony" warms Harmony #0 just before the Harmony placed-tier cells.

---

## Round-4 issues: status

| # | Status | Note |
|---|---|---|
| S1 units | **Resolved in structure; new hole** | One unit, no κ, pure fold, idle guard: reproduced. OMEGA / DRIFT / noise are always on, follower 0.04–0.06. But the segment clock (when a segment ends, and whether C is capped at the budget) is undefined, and with take granularity the promise fails (new S1). §9.7 still says "effective units"; §5.2 and §10.0 still say "active" (minor 1). |
| S2 cold-check-first | **Partly** | (a) Exercise-level exclusion: resolved, 0 in every run. (c) The check pass before the review: resolved (the 1-minute fallback is unstated, minor 5). (b) Voice: a warm-up at every length **only when Range is planned** (shape6.mjs:98, check at :201); Range's checks are starved at the preset (S2). |
| S3 capped checks | **Partly** | A7 matches H2:139's waiting pattern and is coherent with v20's definitions. But the cap persists on Voice Range (S2), and A8's trigger opens a dodge (S3). Per-area share: done (per axis, labelled per area). |
| S4 N(a) | **Resolved** | Record-day mean × pd; follower \|r\| 0.068–0.091 daily, ≤ 0.219 sub-daily; lapse r ratio 0.4945–0.5041. Residuals: new axes, the row window, pace changes (minors 7, 8). |
| S5 attribution | **Mostly** | The table covers 15 lines. Missing: teacher items, K2, a path step on a non-axis line, the vocal warm-up's "fed" status (minor 9, S2). The ledger harness models none of the non-segment lines (minor 10). "Repertoire feeds Time" is removed, and C10 is updated. |
| S6 cover row | **Resolved** | The watermark removes the double count, and false fires are now harmless (only id churn). Residuals: collision-day under-count, offline-first re-dating (minor 11). |

**Round-4 minor notes.** All 19 are folded as Appendix B0 says, with three residuals:
- **6.** The binge figure is now 12 in §1 and §9.8 but 13 in Q14 and DA-LED-2 (minor 12).
- **10.** The tie-break is in §9.2 but not in §11.2's merge line, line 824 (minor 12).
- **16.** The empty "covered so far" state reuses "בדרך", which is already the "Along the way" label (minor 13).

---

## Re-run numbers

| Claim | Re-run | Holds? |
|---|---|---|
| Sweep 240 240, 0 errors | identical | yes, for what `check()` tests. The Voice-warm-up check is conditional on Range being planned (shape6.mjs:201), and Q17 cells are not modelled as cold takes (S4). |
| Worked days (10) | identical | yes, as harness output. Row 4 shows S4. |
| Waiting checks: instruments 0–2.5 %, Voice 1.6–19.0 % | identical (pooled, redrawn daily) | **Per axis, at the Voice preset:** Range is offered 12 / 44 (jazz 25) and 10 / 31 (classical 25). With carry, the backlog peaks at 20 and 8, and 32 of 56 days have 0 Range checks. Under the spec text's "≥ 1 min left": **0 / 44 and 0 / 31, never** (S2). |
| Per-area early-stop skip share 0.0 % | identical | yes, as modelled |
| Followers 0.04–0.06; worst 0.155 "(Ear over-practice)" | 0.0434–0.0594; worst **bass over 0.1549** (Ear 0.1442) | numbers yes; the label is wrong (minor 12) |
| Follower \|r\| ≤ 0.09 daily, ≤ 0.22 sub-daily | 0.068–0.091; 0.105–0.219 | yes ("≤ 0.09" is 0.091) |
| Lapse: r halves, 0.49–0.51 | 0.4945–0.5041 | yes, by construction |
| Binge ≤ 12 d | 10–12 | yes |
| Classical piano 20 × 5 at 3× (min 3, \|r\| 0.12); classical 10 × 3 at 1× | not in `ledger6.mjs`'s run list (it runs 15 × 5 and 15 × 3). My run: 20 × 5 min 3, \|r\| 0.121; 10 × 3 min 1, \|r\| 0.176 | the numbers hold; add the runs (minor 10) |
| Max segment ÷ normal 1.50 | daily 1.50; **sub-daily `NaN`** (ledger6.mjs:112) | not measured at sub-daily paces (minor 10) |

**Wall-time models** (`r5/ledgerW.mjs`, 32 seeds, worst follower / over / under, and follower \|r\| from day 3):

| Model | Piano 30 | Guitar 25 | Drums 25 | Ear 20 | Classical piano 30 |
|---|---|---|---|---|---|
| spec (= ledger6) | 0.055 / 0.140 / 0.099; 0.09 | 0.059 / 0.130 / 0.095; 0.09 | 0.059 / 0.153 / 0.095; 0.09 | 0.059 / 0.144 / 0.109; 0.09 | 0.048 / 0.124 / 0.107; 0.09 |
| noshare (W excludes the overhead share) | 0.043 / 0.123 / 0.117; 0.18 | 0.046 / 0.170 / 0.100; 0.21 | 0.046 / 0.151 / 0.100; 0.21 | 0.042 / 0.155 / 0.096; 0.23 | 0.058 / 0.128 / 0.103; 0.19 |
| **overrun ≤ 1 take** | **0.214** / 0.165 / 0.178; **0.60** | **0.204** / **0.208** / 0.160; **0.59** | **0.204** / **0.208** / 0.160; **0.59** | **0.228** / 0.193 / 0.180; **0.59** | 0.199 / 0.177 / **0.213**; **0.61** |
| **underrun ≤ 2 takes** (keyCoach.ts:1337) | **0.125** / 0.183 / 0.173; **0.52** | **0.168** / **0.232** / 0.188; **0.59** | **0.159** / **0.278** / 0.188; **0.59** | 0.109 / **0.211** / 0.119; **0.35** | **0.133** / 0.151 / 0.130; **0.53** |
| clamp (C ≤ the segment's budget) | 0.007 / 0.120 / 0.101; 0.02 | 0.005 / 0.145 / 0.095; 0.01 | 0.005 / 0.145 / 0.095; 0.01 | 0.007 / 0.129 / 0.097; 0.02 | 0.006 / 0.169 / 0.099; 0.01 |

Under overrun, binge settling takes 24–55 days, against the promised ≤ 13.

---

## Substantive issues

### S1. Take granularity breaks the wall-time unit; the segment clock is undefined

**Where:** §9.1 (lines 446–457, esp. 449 and 453), §9.2 (462), §7 "Time cap" (421), DA-LED-8 / -8b / -10 (896–898), Q12 / Q14 (924, 927).

**Problem.**
- §9.1 says "a follower's wall time equals the planned minutes **up to take overrun**" (453). But the overrun, or underrun, is a **fixed number of seconds per segment**, not a proportion of it:
  - when a budget runs out mid-take, the take finishes (overrun of 0–1 take, 45–60 s);
  - keyCoach's own visit rule ends a visit when "a new stage that can't get two takes time left isn't opened" (keyCoach.ts:1337–1338). That is an underrun of up to two takes.
- Relative to a 2-min channel floor, that is ±20–50 %; relative to a 7-min segment, it is ±5–10 %. The ledger reads this as a per-axis surplus or debt:
  - in the ±share balance, floor axes drift by 10–20 %;
  - D saturates the deficit factor on them;
  - a perfect follower's |r| reaches 0.35–0.61.
- `ledger6.mjs:131` models wall time as (planned + share) × U(0.9, 1.1). That noise is zero-mean and proportional, which is why it shows none of this.
- Related, and also undefined:
  - whether a segment's wall budget is planned or planned + overhead share. P uses the latter. If the player budgets the former, every axis carries a constant debt: `noshare`, follower |r| 0.18–0.23.
  - where the overhead block's wall minutes go, given that it sits "inside the main host's first chunk" (§3.1 line 123). The harness spreads them evenly; `first` puts them on one segment.

**Fix.**
1. Define the segment clock.
   - A planned segment's wall budget is planned + its overhead share.
   - C for a planned segment = min(W, budget). A segment the planner ends because its budget is reached counts as its whole budget, including keyCoach's "no room for two takes" stop.
   - Overrun beyond the budget is not credited. Extra time is credited only through Keep going, picks and explicit extensions, each at its own wall time.
   - With this clamp, my runs give followers 0.005–0.007, |r| ≤ 0.02, and over / under ≤ 0.17 (table above).
2. Say that the overhead share is spent inside each segment (briefs, count-ins) and not as a separate clock.
3. Add DA-LED-8c: per-segment overrun of U(0, 1 take) and underrun of U(0, 2 takes), for both followers and "over", within the promise.
4. Rename "active" in §5.2 (354), Q2 (915) and §10.0 (736) to W, and §9.7's "raw effective units" (542) to raw wall minutes (minor 1).

### S2. Voice: Range's checks are starved at the preset, and there is no warm-up when Range is not planned

**Where:** §4.2 rule 1, Voice (274); rule 2 (275); §4.3 waiting table and its notes (316–329); §0 S2 / S3 (42–43); Q19 (932); A7 (1039); DA-WARM-1 (888); C11 (1027); §11.1 (779–789).

**Problems.**
- **(a) Starvation.**
  - At Voice jazz / classical 25, `warmMinutes(25)` = 3 takes Range's whole floor of 3. Range then has 0–1 min for checks on most days.
  - The waiting checks are carried (A7: "still due"), not redrawn as in `run6.mjs:63`. Range's offered share is then 24 / 44 and 24 / 31, with a peak backlog of 20 and 8, and **32 of 56 days offer no Range check**.
  - Consequences:
    - Range cells rarely get counting checks;
    - N1L's ≥ 8 offered days at `placedTier` stall, so an over-placed singer is not corrected on Range;
    - §4.3's "delays them by one session" (328) is false.
- **(b) Text vs harness.**
  - Rule 2 says a check leaves "≥ 1 min of" the segment, for every course. `shape6.mjs:103` applies that only to instruments.
  - Under the text (`LEAVE1ALL`), Range checks are offered **0 / 44 (jazz 25), 0 / 31 (classical 25), 0 / 49 (jazz 20) and 0 / 40 (pop 15)**. The pooled waiting share becomes 14.5–32.8 %.
  - The spec's Voice numbers are those of the harness rule, not of the text.
- **(c) No warm-up without Range.**
  - `shape6.mjs:98` makes the vocal warm-up only when Range is in the plan, and `check()` tests only that case (:201).
  - At 3× and 1× the rotation leaves Range out on about 40–67 % of days. Then the check pass is the first sounding work: `vnr.mjs` gives "checks 2 [pitch] · strengthen …" at voice pop 10 and voice jazz 10 / 15.
  - H2:142 forbids this, and §0's "0 voice sessions without a warm-up" (42) holds only on Range days.
- **(d) Fed status.**
  - At 10–15 min, Range = 3 = warm-up 2 + 1 min.
  - §11.1 does not say the warm-up's sung items are Range takes toward `minTakes` (3). If they are not, Range is never fed at sub-daily Voice paces, so it has C = 0 and permanent debt.
  - H2:142's coldness is per voice item, so the warm-up must also avoid items with a due check. The harness's `'sovt'` (shape6.mjs:113) has no exclusion.

**Fix.**
- **Make Q19 a rule, sized by the warm-up:** Range floor = max(3, vocal warm-up minutes + 1), which is 4 at 25–34 min. Count the warm-up minutes as Range's "≥ 1 min left" (or apply that clause to instruments only, as the harness does, and say so).
  - With the harness rule, Q19 gives Range 44 / 44 and 31 / 31 with carry, backlog ≤ 2, and pooled waiting 0–6.9 %.
  - F at the presets stays ≥ 0 at 20 due (`q19f.mjs`). At voice classical 25 with 20 due, the Q17 minute is the one lost.
  - At voice pop 20, `warmMinutes` = 2, so no change is needed. A flat "floor 4 at ≥ 20" makes voice jazz / classical 20 infeasible at 20 due, and moves voice jazz's "+ path line, ≤ 3 due" cell in §5.1 from 20 to 25.
- **A starvation guard for A7:** a check that has waited ≥ 2 sessions takes 1 min from F (the guard-reserve rule) or displaces the warm-up minute. State a bound ("waits ≤ 2 sessions") in DA-OFFER-2.
- **Voice warm-up on every day:** when Range is not planned, the 2-minute vocal block comes first from F. If F < 2, it comes from the first planned voice segment, and that segment's axis is charged in P and C (§9.3a). A rotation day without Range still warms.
- §11.1: the warm-up's sung items count toward Range's `minTakes`, and the warm-up avoids items with a due check.
- DA-WARM-1: "every Voice session", with no Range condition; run6 must carry waiting checks; report the waiting share per axis.

### S3. A8 lets a learner skip checks selectively (not coherent with H2 v20)

**Where:** A8 (1040), A4 (1036), §7 "Offered checks" (425), §9.2 write rule (472–476), §9.5 explicit pick (525), DA-OFFER-1 / -2 (875, 889); H2:228, :231–232, :891.

**Problem.**
- H2 v20 makes the planned due checks **offered when the app builds the day's plan**, "whether or not the learner then opens the area" (H2:228). The only exempt day is one with no session at all. The 10 % gate exists because learners who leave on their worst 9–18 % of days still gained (H2:231).
- DA A8 moves the trigger to the plan record, which is written only at the first fed take of a **generated allocated plan**. §9.5 adds: "No record that day if the whole day was a pick". Read together:
  - on a bad day, the learner opens Today, sees "Checks first: 3", and practises through "Something else" or a focus session that avoids those exercises;
  - no record is written, so nothing is offered and nothing is unplayed;
  - the checks wait, and are taken on a good day.
- Unlike H2's no-session day, this day still has practice, the streak and the Momentum. That is exactly the selection H2 v18–v20 closed.
- A4 ("Something else keeps the plan's due checks offered") is true only when a plan take came first.

**Fix.**
- Split the two triggers.
  - The **ledger record** stays at the first fed take of a generated plan.
  - **"Offered"** fires at the first fed take of the day **in that course, of any kind** (plan, pick, focus, Keep going). It covers the due checks of the plan the app built for that day.
- State that focus and pick sessions still play their own exercises' due cold checks first (H2:138).
- Flag both to the H2 owner with A8, and have DA-MEAS-1 include a "bad-day picker" profile that switches to picks on its worst 15 % of days.

### S4. Q17's placed-tier cells are not covered by the cold-check rules

**Where:** §4.2 rule 6 Q17 (279), rule 1 (274), rule 2 (275), §5.3 (377), worked day 4 (306), A1 (1033), DA-Q17-1 (906); H2:106, :128, :139.

**Problem.**
- N1L counts only **first cold takes of the day at the probe band** (H2:106). The Q17 cells are therefore cold probes, but the spec places them only "in its segment".
  - They are not due checks for rule 1, so the warm-up may sound their exercise.
  - They are not in the check pass, so they come after the warm-up and in any order.
  - They are not under A3's cap.
- Worked day 4 shows it: "rubato 3 [Harmony #0] · keys 18 [Harmony +1 for the 2nd placed-tier cell]". With an N1L count open on Harmony, the warm-up sounds Harmony #0. The hash picks 2 of Harmony's exercises, so for a 3-exercise area the warm-up's exercise is among the two in about 2 of 3 cases. That attempt is then warm, so N1L does not count it, or worse, counts it.

**Fix.** Treat the 2 Q17 cells as due checks for rules 1 and 2:
- the warm-up avoids their exercises;
- they run in the check pass, cold, in hash order;
- they count under A3 item 1's cap, and the +1 min from F is that cap's room.

Add them to DA-WARM-1 and DA-Q17-1, and model them in `run6.mjs`, which today adds only the minute (shape6.mjs:67).

---

## New pathologies checked (requested)

- **Gaming the idle guard.**
  - The guard credits up to 3.3 × the effective minutes, and E clamps each take at 2 × cost (84 s). A take every 4.7 min therefore earns full credit, so about 70 % idle passes.
  - The stake is low:
    - the ledger feeds no reward (§9.3);
    - floors always hold;
    - the deficit factor is bounded at 0.5.
  - The only use is steering: fake-practising an axis in picks, at about 20 % effort, lowers its extra minutes later.
  - With S1's clamp, a planned segment cannot exceed its budget, so the exposure is picks and Keep going only. Acceptable once "pause" is defined (minor 2).
- **Wall time inflated by leaving the app open.**
  - "Foreground" excludes hidden time.
  - Whether a foreground app with no input for over 60 s is a "pause" is undefined (minor 2). If it is not, a focus session left open accrues W up to the guard.
- **The 60-second pause rule.**
  - Read literally ("pauses > 60 s excluded", 449), a 61-s gap is dropped whole while a 59-s gap counts in full. That is a cliff that hits honest learners reading a "Why?" expander or a first brief.
  - Exclude only the excess over 60 s after the last take or input event. That also bounds idle at about 60 s per take, so the 30 % guard rarely binds.
- **The guard against honest long takes.**
  - A single take longer than 2 × cost ÷ 0.3 = 280 s is under-credited.
  - Piece-coach runs have no cost constant (§9.1 lists content, channel and Ear only), so a 6-minute classical run in an 8-minute Repertoire segment gives C ≤ 4.7 against P = 8: permanent debt on Repertoire for an honest follower.
  - Give Repertoire runs (and play-along choruses) cost = the run's expected length (minor 3).

## Q19: a Range floor of 4

- **Needed, not optional.** Without it, the Voice preset starves Range's checks (S2a).
- **Size it by the warm-up:** max(3, vocal warm-up + 1) = 4 at 25–34 min, 5 at 35–44. A flat "4 at ≥ 20" over-reaches:
  - at 20, the warm-up is 2, so 3 already works (voice pop 20 waits 1.6 %);
  - it makes voice jazz / classical 20 infeasible with 20 due;
  - it moves §5.1's voice jazz "+ path line, ≤ 3 due" cell from 20 to 25.
- **The effect at the presets** (harness rule, carry): Range is offered 44 / 44 and 31 / 31, with backlog ≤ 2. The F left at 20 due is 0, so the edge share is gone on heavy-review days; at voice classical 25 the Q17 minute yields first.
- **It works only if** the warm-up minutes count as Range's "≥ 1 min left", or that clause applies to instruments only. Under the literal text, Q19 still leaves 6.5–25.9 % waiting.

---

## Minor notes

1. **Old unit words.**
   - §5.2 / Q2 "10 active minutes" (354, 915) and §10.0 "{a} = active minutes" (736): say W, foreground wall minutes of fed takes.
   - §9.7 "raw **effective** units" (542): E ÷ planned would show every axis 15–65 % below plan, and per-axis efficiency differences would distort shares. Use raw wall minutes.
   - "Active seconds" of a take (450) is now undefined. Define it (sounding time from the first onset to the take's end).
2. **Pause.** Define it as app hidden, or no take or input event for 60 s. Exclude the excess over 60 s, not the whole gap. Say whether listening to a prompt or a band chorus counts as input.
3. **Cost constants.** Add Piece-coach runs, block choruses and the vocal warm-up's items: cost = the item's expected length, so the idle guard never caps an honest long take.
4. **N for a newly coverable axis.** The 20-record mean includes the days before it opened, so N sits at the floor and r saturates after one missed day. Average over the record days since the axis first had P > 0.
5. **The 1-minute check pass that cannot grow.** When the axis has no spare minute (worked day 4), the harness runs the check as the first visit of the main host, ahead of the review (shape6.mjs:148–172). Write that into rule 2.
6. **Sounding reviews.** An FSRS review of a `tech` step is a due check (§3.1 line 122). Say that `reviewMinutes` counts only non-sounding reviews, so the time is not reserved twice (rule 2's "joins the check pass" sentence then follows).
7. **The fold window vs the row.** The trim keeps 6 week-buckets including the current one, so the row holds 36–42 days, not always 42. At 1× (3 records a week) it holds ≤ 18 record days, not 20.
   - Write "k from the oldest kept day" and "up to 20 record days".
   - Keeping 7 weeks would push the 3-device estimate past the 16 KB bound (≈ 13.9 × 7/6 ≈ 16.2 KB).
8. **A pace change.** N uses the old pace's records × the new pd for up to 20 record days, so after switching to a lower pace the ledger under-reacts for about 7 weeks. Acceptable; say so, or reset the mean at a pace change.
9. **§9.3a rows to add.**
   - Teacher items: C on their axes, P none, so it is surplus by design.
   - K2's lens take: P on Technique; C on Technique or none?
   - A path step routed to the non-axis line: P none.
   - Also say whether today's own record enters D during the session. Plan from D up to yesterday, as the harness does (ledger6.mjs:97); Keep going uses today's P − C.
10. **The ledger harness's coverage.**
    - `ledger6.mjs` models only the segment lines: no Time / Touch, carriers, family, Touch dose, path line or warm-up. So DA-LED-11 has no harness behind it.
    - The sub-daily max-segment figure is `NaN` (:112).
    - The classical 20 × 5 / 10 × 3 rows of §9.8 are not in its run list (:163). They hold in my run.
    - The 1-minute carrier (K3 / G2 / B2) holds 1 take, below Time's `minTakes` 2, so on carrier days Time has P = 1 and C = 0. Lower its `minTakes` to 1, or make the carrier 2 takes.
11. **Cover-row residuals.**
    - On a clone's collision days, both copies wrote under the old id, max-merged, so those days **under**-count (max, not sum). Accept and state it.
    - Takes stamped offline before the first server offset is known: say they are re-dated with the first offset, not held until a possibly wrong future day.
    - "Fed" must be derivable from the cell: `minTakes` depends on take length and on chorus vs take. Store a fed count or bit per axis, and say that the takes of all devices on a day are summed for "fed".
12. **Consistency.**
    - The binge figure is 12 days in §1 (65) and §9.8 (572), but 13 in Q14 (927) and DA-LED-2 (893). The promise should be 13 and the harness 12 everywhere.
    - §9.1's "worst case 0.155 (Ear over-practice)" (457): it is bass over (0.1549).
    - §11.2's merge line (824) lacks §9.2's smallest-string tie-break.
    - §0 S4 says "≤ 0.09"; the run gives 0.091.
13. **Hebrew.**
    - The empty "covered so far" state "בדרך" (702) is the same word as the "Along the way: בדרך" label (623). Use "התחלנו" / "Getting started".
    - The rest of the new v5 strings (checks plural, waiting, gate notice) are complete, plural-address and gender-free.
14. **Citations.**
    - Of the 34 I checked, all match at 32a49e36.
    - At HEAD (c4e86a95), `itemIdOf` has moved to generate.ts:395 (b9d6b971).
    - keyIndex, keyCoach, generate and stages live under `src/engine/drills/`; the spec gives bare names. Re-pin at build time.
    - workout2.ts:425 is `improvMode`, which returns `repertoire` mode, so the citation is fine.
15. **Path line (consistency only).** A path step whose takes are rubato-first (a new `tech` step, "Rubato then tempo") is not a qualifying Technique take. On a sub-daily day without a Technique segment, its 2 minutes give P = 2 and C = 0. Either route it as fed by the step's own pass rule (§11.1 row "The path line"), or say that C counts the step's wall time whether or not the axis is fed.

---

## Owner questions: reviewer's view (changes from round 4 only)

| # | View |
|---|---|
| Q12 | Agree with the wall-time unit and the 30 % guard, once the segment clock and the budget clamp are defined (S1) and "pause" is defined (minor 2). |
| Q14 | ±20 % holds under proportional noise only. Re-measure with take-granularity overrun and underrun after the S1 clamp. |
| Q17 | Agree with the decision and the conditions; the cells must be due checks for rules 1–2 (S4). |
| Q18 | Pending (out of scope). |
| Q19 | Adopt, sized as max(3, vocal warm-up + 1), together with the A7 starvation guard (S2). |

**Next round should see:**
- the segment clock and C ≤ budget, with DA-LED-8c (granular overrun and underrun) and the §9.7 / §5.2 unit words;
- Voice:
  - Range's floor sized by the warm-up;
  - the "≥ 1 min left" rule aligned between the text and the harness;
  - waiting checks carried in run6 and reported per axis, with a starvation bound;
  - a vocal warm-up on days without Range;
  - the warm-up items' fed status and their cold exclusion;
- "offered" at the first fed take of any kind that day (A8 revised), with a bad-day-picker profile in DA-MEAS-1;
- Q17 cells as due checks in the warm-up exclusion, the check pass and the A3 cap;
- the minor notes above.
