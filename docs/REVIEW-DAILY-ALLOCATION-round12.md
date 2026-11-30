# Review: SPEC-DAILY-ALLOCATION v12, round 12 (independent)

**Reviewed.** docs/SPEC-DAILY-ALLOCATION.md v12 (1652 lines), committed at `121ef08a` on `redesign-v2`. I worked read-only: no spec or code was edited.

While I reviewed, four commits landed after DA v12: `52e4f36b`, `57422c96` (Badges round 13: CLEAN), `e4f321ad` (BADGES v13) and `2a5af9bd` (TV v23). I read DA against the versions the brief names: PM v8 `58ef7831`, TV v22 `bb881841`, BADGES v12 `f05ed7ab` and H2 v20 `5a828ad9`. Where TV v23 changes something DA points at, I say so (minor 2).

**Method.**

**1. The writer's harnesses, re-run from `da13\`.**
- `ledger13.mjs` with `RUNS='[[6,20,7,7],[6,10,3,1]]' NSEED=256`, for `BEH=callLater` and `BEH=aheadlater`. Both reproduce `outR_callLater.txt` and `outR_aheadlater.txt` byte for byte.
- `tests\streak13.test.ts` (vitest): it passes and reproduces `outStreak13.txt`.
- `gsum13.py`'s inputs, re-summarised with my own parser (`r12\cls.py`). The focus learner's class split is 4 of 19 (daily, ≤ 1.3 %), 28 of 71 (3×, ≤ 22.5 % at guitar classical 5 × 25) and 75 of 150 (1×, ≤ 27.5 % at piano jazz 3 × 25). The ender's balance is median 0.27, p90 1.0 and worst 7.42. All of this is as §5.4 states, except that §5.4 gives the median as 0.26.
- The figures I checked in the outputs hold:
  - `interrupt`, `follow`, `honest05`, `aheadaway`: review minutes given to rounds at 10 × 3 are 2 336 and 2 408; the pass rates per readiness are 4.4 / 4.2, 1.9 / 1.4 and 2.0 / 1.8 %; there are 148 and 140 closes;
  - `outEar13.txt`'s Ear 20 row (switch 0.093 / 0.31, over 0.137, under 0.096);
  - guitar pop 20 × 5 as Custom: target 3, focus 0.0 %.

**2. My models.** They are in `C:\Users\user\AppData\Local\Temp\claude\c436aed9916024df\7d95a6bd-c8e4-46b3-b5db-c36d5288cc2e\scratchpad\r12\`.
- **`midweek.mjs`** uses the writer's reference streak loop (`streakV12`, TV v22's day-effective `targetOn(d)`). Its followers change pace on a random day 1–6 of week 5, both week starts, 2 000 runs per pair. The follower plays exactly its plan: before the change, the old pace's sessions on random days; at the change, the new pace's sessions minus those already played (DA §3.1 `practiceDaysLeft`) on random remaining days. Mode `min` is a candidate fix.
- **`warm.py`** runs PM v8's SPRT (4-choice, α 0.05, β 0.25, items 10–30), 200 000 rounds per q. It measures what a warm round is worth.
- **`mono.py`** reads the writer's Custom-grid files and checks whether a plan with more minutes in the same dose class can deliver fewer doses.
- **`cls.py`** re-summarises the grid by dose class, plus the ender.

**3. Citations.**
- `git diff 58ef7831 HEAD -- src supabase public` is empty.
- Since v7's pin (`91a44226`), only the four files the Basis names changed.
- Spot checks at HEAD all hold:
  - streak.ts :36–37, :70, :73, :92;
  - progress.ts :449, :451, :529, :1587;
  - App.tsx (`src/ui/`) :1795, :1858, :2933, :4727 and :4728;
  - PracticeDiary.tsx :299–303;
  - workout2.ts :54, :62, :64, :65, :79, :234, :300, :317, :389, :422, :425, :433, :437, :451, :946, :1003.
- H2 v20 :106, :128, :138, :139, :142 and :228 read as DA uses them.

**4. Cross-spec reading.**
- **PM v8 §3.3:** the Decision, Retries, At 30 items, Abandoned and Skip rows. **DA's five quoted rows match PM v8 :504, :506, :507, :508 and Skip word for word.**
- **TV v22 §4.2:** `streakWeeklyLog`, `targetOn`, the seeding, `dailyMinutesLog`, `weekStart`, and the last explicitly set pace. Every DA pointer resolves.
- **BADGES v12:** the header and P04.
- **H2 v20:** :128, :138 and :139.
- **The TV v23 diff:** `weekStartLog` and seeding from `'0000-01-01'`.

## Verdict: **NOT CLEAN**

Round 11's five blockers are fixed as round 11 framed them:
- the target is dated;
- there is one week start;
- "Later" on a resumed round makes it a pick, closed by date, and `callLater` keeps the weekly count (10 × 3: minWk 1);
- a Custom plan equal to a preset equals that preset;
- the pace is stored per course.

Seven of the ten minor notes are closed. Minor 1 (the pins) is stale again, minor 8 (`projectWeek`) is half-fixed, and minor 9 (cold rounds) is the subject of S1 and S2.

v12's own changes open three new blockers:
- **S1.** The cold round's new place in the session (first, ahead of the check pass) is written in §3.6, rule 2a and worked days 13–15. Everywhere else, the spec and its tests still put the round after the check pass. The sweep and the worked days were not re-run.
- **S2.** "Cold" is defined two ways: "before any Ear practice that day" and "at a session's start". Under the second, a learner can take the pick row warm at the start of a second session. A +0.05 warm lift doubles a q 0.5 learner's pass chance per round (4.75 → 9.9 %); +0.10 gives 19.0 %. The spec says pick-when-warm is "closed by rule", but the rule as written does not close it.
- **S3.** A pace lowered mid-week makes an exact follower of the new plan spend freezes, and in some cases breaks the streak. 3× → 1× spends a freeze in 69 % of runs; Custom 4 → 1× breaks the streak in 18 %. The reason is that a day-effective target judges the days before the change by the old target. DA-STREAK-1 tests changes only on a week's last day, so it cannot see this.

---

## Round-11 issues: status

| # | Status | Note |
|---|---|---|
| S1 the streak re-scored | **Fixed as framed** | Changes on the last day of week 8, both directions, both week starts: unchanged (reproduced). A mid-week lowering is not covered: S3 |
| S2 two week starts | **Fixed** | 0 / 200 broken on both week starts (reproduced); today's code 180–195 / 200. The test builds the follower's weeks from the model's own `weekStart`, so 0 holds by construction. TV v23's `weekStartLog` (effective from the next week) is a new case for DA's plan week: minor 2 |
| S3 "Later" on a resumed round | **Fixed** | `callLater` at Ear 10 × 3: minWk 1, gap 9 (was 0). Review minutes given to rounds at 10 × 3: `interrupt` 2 336, follower 2 408 (reproduced). §9.8 still carries v11's `aheadlater` sentence: minor 4 |
| S4 Custom vs preset | **Fixed as framed** | Guitar pop 20 × 5 as Custom: focus 0.0 %. The cause, a yield against the projected count, remains one step off the preset cell: minor 3 |
| S5 per-course pace | **Fixed** | `pace[course]`, DA-PACE-1. Readers of the old global settings are not all named: minor 6 |
| Minor 1 pins | **Stale again** | BADGES v11 (`7c5af77e`) is pinned. BADGES v12 (`f05ed7ab`) was committed before DA v12 |
| Minor 2 the cap | Fixed | PM v8 has no cap |
| Minor 3 open PM items | Fixed | §14 |
| Minor 4 TV I7b | Fixed | TV v22 minor 9 |
| Minor 5 `interrupt` | Fixed | ≤ 0.040. But §3.6 still says "292 of 859": minor 4 |
| Minor 6 the follower's round maximum | Fixed | 5.22 |
| Minor 7 3–7 days | Fixed | |
| Minor 8 `projectWeek` | **Half-fixed** | It is defined in §5.4, but the grid's oracle is a different computation: minor 5 |
| Minor 9 pick when warm | **Open** | S1, S2 |
| Minor 10 the ender on Custom | Fixed | |

---

## Substantive issues

### S1. The cold round's place in the session is written in three places and contradicted in eight; the shaper's harness and tests still assert the old order

**The v12 rule.** §3.6 "Cold only" and §4.2 rule 2a: the round is "the session's first block, **before the check pass**". Worked days 13–15 show `round 3 · checks 2 · …`.

**Still written the other way:**
- **§1** Summary, "Order in a session": "warm-up → **check pass** → **Ear: the promotion round** → review …".
- **§4.2 rule 2**, the no-spare-minute fallback: "the check runs as the first visit of the main host, **ahead of the review and the Ear round, which follow that first host chunk**". On Ear this puts a block of Ear practice before the round, so the round is warm by the spec's own rule.
- **§4.2 rule 3**, "the one wording §1, §9.4 and both harnesses use": "the check pass, the round, the review".
- **§9.4**, Segment order: the same.
- **§4.3 Sweep**, the Checks bullet: "the round **after the check pass** (or the 1-minute first visit) and before the review".
- **DA-SHAPE-2**: "blocks in rule 3's session order".
- **DA-SHAPE-3**: "the Ear round hosted **after the check pass**".
- **DA-WARM-1** / §7: "the check pass is its own block, right after the warm-up". Ear has no warm-up, so the round fits there only by accident of wording.

**Not re-measured.**
- `da11\outW11.txt` rows 13–15 read `checks 2 · round 3 · …`. v12's worked days 13–15 are hand-reordered and appear in no v12 output file.
- The 333 520-case sweep (`run11.mjs`, §4.3) checks the old order. Its "0 errors" and "4 752 of 5 498 round cases hosted" were measured under the old order.
- DA-OFFER-2's "early-stop skip share 0.0 %" comes from `run8.mjs`, with the check pass before the round. Under the new order, an early stop or a call during a round on a short Ear day comes **before** the check pass. Take Ear 10 × 3 and the under learner (stop at 6 min): a round longer than 4 min (round mean 3.1, max 5.2) now cuts the check pass. The effect is small, but it is no longer the measured 0.0 %.
- `ledger13.mjs` plays the round first, with the check pass folded into the segments, so the ledger's figures are unaffected.

**Fix.**
1. Write the Ear order once (warm-up none; round, then check pass, review, doses, …) in §1, rule 3 and §9.4.
2. Give rule 2's fallback an Ear exception. On a round day the round stays first, and the fallback first visit follows it.
3. Re-run `run11.mjs` (sweep and worked days) with the round first and the check "round before check pass" inverted. Quote the new counts.
4. Re-run the `run8.mjs` per-area skip share for Ear with the round first, under `under` and `interrupt`.
5. Update DA-SHAPE-2, DA-SHAPE-3 and DA-OFFER-2 to the new order.

### S2. "Cold" has two definitions; under the one DA tests, a warm round is open at the start of any second session

**The two readings.** §3.6 "Cold only" defines a cold round two ways:
- (a) "as the first block of an Ear session, **before any Ear practice that day**";
- (b) "A pick row ('Check now') opens a round **only at a session's start**", and "a round declined in a session waits for **the next session's start**".

The rest of the spec uses (b):
- §0 ("a pick opens a round only at a session's start");
- rule 2a;
- DA-ROUND-1 ("opened only at a session's start");
- §3.6's gaming bullet ("Pick when warm is closed by rule …: a pick row opens a round only as a session's first block");
- the harness (`PTAKE`, "taken only at a session's start", with one session a day).

**The gap.** A session can be started straight after another. Under (b), a learner can:
- play today's Ear session, or Arcade Ear games, Ear lessons or the Path;
- start a new session;
- tap "Check now" as its first block.

The round is then warm, which is exactly the route round 11's minor 9 and the main session's decision meant to close. Rule (b) opens other warm routes too:
- **A round declined in the morning** waits "for the next session's start", which may be a second session that day after practice.
- **§3.6's "several areas ready"** lets "the learner … take the other rows by tap, as picks". That second row comes after the session's planned round, so its first answers follow 3–6 minutes of round items in the same session.

**What warmth is worth** (`warm.py`, PM v8's SPRT, 4-choice, 200 000 rounds each):

| True q | Pass per round |
|---|---|
| 0.50 (cold) | 4.75 % (PM: 4.7 %) |
| 0.55 (+0.05 warm) | **9.88 %** |
| 0.60 (+0.10 warm) | **18.98 %** (PM's table: 18.5 %) |

PM's 365-day gate (≤ 6.3 %) assumes rounds taken cold.

**Fix.**
1. Write one definition: **a round may open only when the learner has no measured Ear-course take** (any screen: Today, Path, Arcade, lessons, picks) **in the previous 1 h**. That is H2:128's cold window, applied to the course. Or use "that day", if the main session prefers the stricter rule.
2. The first-open card's other rows wait for a later session that meets the same rule. That keeps "at most one round a session" consistent.
3. Add fixtures to DA-ROUND-1:
   - a pick tapped at the start of a second session 5 minutes after an Ear session is not opened;
   - the same pick ≥ 1 h later is;
   - a second ready area's row is not opened after the planned round.
4. Strike "closed by rule" until the rule says this.
5. Relay the definition to PM (it has "the same decision").

### S3. A pace lowered mid-week makes an exact follower spend freezes, or breaks the streak

**Where.**
- §8 "Streak weekly target" (TV v22 §4.2: "effective from its own day … `weekCovers(days, d, today, targetOn(d))` judges each missed day d by the target in force on d");
- §3.1 `practiceDaysLeft`;
- DA-STREAK-1 (A) and (B).

**Mechanism.**
- Take a 3× follower (target 5) who has played 2 sessions and missed 2 days when they pick 1× (target 3) on Thursday.
- DA re-plans the week with `practiceDays − sessions` = 1 more session. The learner follows it, so the week ends with 3.
- The two missed days before Thursday are judged by target 5. The week has 3 < 5, so each of them needs a freeze. With more than 2 such days, the streak breaks.
- The change re-scores nothing on the day it is made. While the week is open, those days are covered because done + left ≥ target. The cost lands when the week closes, on a learner who did exactly what the plan asked.

**Measured** (`midweek.mjs`, 2 000 exact followers per pair, a change on a random day 1–6 of week 5, 8 weeks; the same on Sunday weeks):

| Change | Streak broken | A freeze spent | Candidate fix `min` (broken / freeze) |
|---|---|---|---|
| 3× → 1× (5 → 3) | 0 % | **69 %** | 0 / 0 % |
| Custom 6 → 1× (6 → 3) | 0 % | 51 % | 0 / 0 % |
| Custom 5 → 4 | 0 % | 66 % | 0 / 0 % |
| **Custom 4 → 1× (4 → 3)** | **18 %** | 73 % | 0 / 0 % |
| daily → 1×, daily → 3×, 1× → 3×, 1× → daily | 0 % | 0 % | 0 / 0 % |

- Freezes are gem-bought (200 gems, streak.ts:8), so spending one for following the plan is a real cost.
- DA-STREAK-1 (A) puts every change on the last day of week 8, and (B) never changes pace. Neither can see this.
- (A)'s "daily → 1× (played Mon / Wed / Fri)" row starts from a streak of 0 / 2, so it shows nothing either way.

**Fix** (TV §4.2 owns the rule; DA owns the claim and the test). Either:
- **(i)** in the change week, judge a missed day before a **lowering** change by the lowest target in force at any time that week. That is mode `min`: 0 broken and 0 freezes in every row. It lets a learner forgive at most the current week by lowering their pace, which is bounded and honest about the new plan. Or:
- **(ii)** DA keeps the higher weekly count for the rest of the week in which a pace is lowered. The new pace's sessions start from the next week start, and the target entry is dated from that week start.

Then:
- add mid-week changes in both directions to DA-STREAK-1 (A), on both week starts, asserting 0 broken and 0 freezes spent for an exact follower;
- replace the 0 / 2 row with a daily follower;
- send the note to TV (now v23) and BADGES (P01).

---

## Minor notes

1. **Pins.**
   - The Basis pins **BADGES v11 `7c5af77e`**; BADGES v12 `f05ed7ab` was committed before DA v12. Appendix B minor 1 repeats the old pin.
   - "Code at redesign-v2 58ef7831 (HEAD)": HEAD is now later. The source is identical (`git diff 58ef7831 HEAD -- src` is empty), so say "code as of 58ef7831".
   - Since then TV v23 (`2a5af9bd`) and BADGES v13 (`e4f321ad`) have landed. Re-pin to them for v13.
2. **TV v23's `weekStartLog`.** TV v23 dates the week start: a change takes effect from the next week, and the he / IL Sunday move applies from the release week. TV v23 also seeds the logs from `'0000-01-01'`.
   - DA §11.2 says `weekStart` is "changeable" but not when DA's own plan week moves. If the plan week moves at once and the streak's week moves next week, DA and the streak run on different weeks for up to a week. That is round 11's S2 in miniature.
   - State that DA's week reads the same `weekStartOn(day)`.
   - DA's text on the seeding ("the log is seeded from the first practice day", §8) is TV v22's and is now superseded.
3. **The Custom dose yield is still against the projected count, one step off the preset.** Main-session decision: non-follower shortfalls are reported, not promised, so this is not a blocker. The reported numbers show a rule artefact all the same: **more minutes deliver fewer doses in the same dose class.** The cause is the one round 11 S4 named: a higher projected count makes the yield fire more often. The fix it proposed (compute the yield against the dose class's own count: 3× → 3, 1× → 1) would remove the artefact. Add a monotonicity line to DA-DOSE-1 either way. `mono.py` over `gridP*.txt`, focus learner, weeks short:

   | Plan → plan + 5 min, same class | Target | Focus weeks short |
   |---|---|---|
   | piano jazz 5 × 20 → 5 × 25 (3×) | 3 → 4 | 0.0 % → **18.8 %** |
   | guitar classical 5 × 20 → 5 × 25 (3×) | 3 → 4 | 2.5 % → **22.5 %** |
   | piano classical 7 × 20 → 7 × 25 (3×) | 5 → 6 | 2.5 % → 21.3 % |
   | piano jazz 3 × 15 → 3 × 20 (1×) | 1 → 2 | 3.8 % → 13.8 % |

   25 such steps of more than 5 points appear in the grid.
4. **Stale figures in the text.**
   - §3.6 "A phone call, honestly": "**292 of 859** abandonments (34 %) are fails". The v12 run (`outR_interrupt.txt`) gives **293 of 847**, as §9.8 says.
   - §9.8, the sub-daily paragraph: "`aheadlater` drops one Ear axis to 0 in some week at Ear 10 × 3 (its resumed round is reserved every session and then declined)". That is v11's rule. v12 gives minWk 1 there (`outR_aheadlater.txt`, `outEar13.txt`).
   - §9.8's heading still names `ledger12.mjs`.
   - §5.4's ender median: 0.26 against 0.27 in the files.
5. **`projectWeek`: the definition and the oracle differ.**
   - §5.4 defines it as "the plan builder run 4 weeks ahead … reviews on 4 of 7 days, 3 due on two of them and 9 on two … the minimum weekly count from the second week".
   - The grid's projected count (`ledger13.mjs:498`) is a different computation:
     - a follower run of **84 days** (seed 999) with the yield off;
     - the review pattern `d % 3 === 0 ? 9 : 3` on days {0, 2, 4, 5};
     - the minimum over weeks 2 to 11;
     - a second pass at the found target.
   - So DA-MIN-1's "the oracle is `projectWeek` itself; it differs … in one cell" is measured against a different function. Implement §5.4's definition in the harness, or change §5.4 to the harness's.
6. **Readers of the old global settings.** DA says that after migration the settings are "read only through `pace[course]`". These readers need saying which course they read:
   - `weeklyGoalMin` (practiceSession.ts:61, `dailyMinutes × practiceDays`, read at App.tsx:780);
   - App.tsx:2938 (`baseMinutes`);
   - :3084 / :3089 (SessionEnd's "Tomorrow: {T} min").

   Two more points:
   - **P04's minutes.** TV's `dailyMinutesLog` is global ("the last explicitly set pace"). A two-course learner whose last pace was piano 20 × 5 has full 15-minute Ear sessions that are not "Full Sessions". Note it to BADGES / TV.
   - **The migration default.** `practiceDays` defaults to 5 when absent (progress.ts:451), so copying it would turn a learner who never set it into a Custom 5 × 30, against Q1's daily-30 default. Say that absent values migrate to the default pace.
7. **Signature.** §5.4 still writes `belowMinimum(course, practiceDays, dailyMinutes)`; under §8 it reads `pace[course]`.
8. **"Custom → its days" (TV §4.2:876) against "Custom → its sessions" (DA §8).** DA's `pace[course].days` is the list of weekdays, so TV's wording can be read as that list. Align the wording to `sessions`.
9. **Q16 and DA-SYNC-3** still say "(not streaks)" / "(streaks unchanged)". Under v12 the streak's **week** is in scope (§3.1, §11.2), so narrow both to "the streak's **day**".
10. **The item rule and PM's "≥ 2 exercises (≥ 3 when available)"** (PM v8 §3.3 Items). DA's cold item rule draws round items only from exercises with no check due that day. DA does not say what happens when fewer than 2 such exercises remain at the round's tier, and no harness counts how often that is.
    - Candidate behaviour: the round waits one session, no decline and no P.
    - Report the share of round days affected on the Ear catalogue.
11. **Choosing the day.** This is outside DA's rules and for PM. "Two declines → pick" lets a learner choose the day a round is taken, such as a day they feel sharp. The cold rule (S2) removes warmth, not that choice. `warm.py` gives the size of a +0.05 / +0.10 lift. Worth a line in the PM note.

## Profiles checked

| Profile | Result |
|---|---|
| Follower, slow learner, decliners; `interrupt`; `callLater`; `aheadaway`; `aheadlater`; `honest05` | Reproduced byte for byte (256 seeds). `callLater` at 10 × 3: minWk 1, gap 9. Gaming 1.9 / 2.0 % against 4.4 % |
| Streak: end-of-week pace changes, random-day followers on both week starts | Reproduced (unchanged; 0 / 200) |
| **Streak: a mid-week lowering of the pace, exact follower** | **3× → 1×: a freeze spent in 69 %; Custom 4 → 1×: broken in 18 % (S3)** |
| **A warm round at a second session's start** | **Allowed by "at a session's start"; +0.05 q doubles the pass chance per round (S2)** |
| **Ear session order** | **Round first in three places, after the check pass in eight; the sweep and worked days not re-run (S1)** |
| Custom grid, preset-equal cells | Fixed (guitar pop 20 × 5: 0.0 %) |
| Custom grid, preset + 5 min | Focus 0.0 → 18.8 % at piano jazz 5 × 25 (minor 3) |
| Two-course learner | Pace pill, `doseQuota` and `belowMinimum` per course: consistent. P04's global minutes and the unscoped global readers (minor 6) |

## Next round should see

- **S1:** one Ear session order everywhere, an Ear exception to rule 2's fallback, and the sweep, worked days and Ear skip share re-run with the round first.
- **S2:** one definition of a cold round (no Ear-course measured take in the previous hour, or that day), applied to picks, re-offers and the card's other rows, with fixtures.
- **S3:** a mid-week lowering that costs an exact follower no freeze (a TV rule, or DA keeping the week's count), with mid-week rows in DA-STREAK-1.
- Minor notes 1–11.
