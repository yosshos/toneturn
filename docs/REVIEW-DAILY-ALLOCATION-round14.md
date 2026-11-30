# Review: SPEC-DAILY-ALLOCATION v14, round 14 (independent)

**Reviewed.** docs/SPEC-DAILY-ALLOCATION.md v14 (1 748 lines), committed at `4c37cf53` on `redesign-v2`. I worked read-only: no spec or code was edited.

**Two commits landed after DA v14, and both bear on it:**
- `0f350769`, **SPEC-PROGRESS-MODEL v9**. It is committed, not in progress. It does **not** carry v14's cold rule, item floor or blocked-day clocks; it carries DA v12 / round-12 versions of them, and it adds stricter retry rounds (S1).
- `54d5ea84`, **SPEC-TEACHER-VIEW v28**. Daily is now an explicit `target: 7`, and a stub week's missed days are judged by `stubSessions` in both modes. Both are consistent with DA §8 and §11.2. TV v28 itself invites DA to cite it (minor 1).

My files are in `C:\Users\user\AppData\Local\Temp\claude\c436aed9916024df\7d95a6bd-c8e4-46b3-b5db-c36d5288cc2e\scratchpad\r14\`. That folder holds a copy of `da15\` plus `ledger15w.mjs` (a warm-day model), `skipretry.mjs` (PM v9 retry rounds) and the `rep_*.txt` outputs.

## Method

**1. The writer's harnesses, re-run from a copy of `da15\`.** All of these reproduce:
- `skipseeds15.mjs SUB=1` gives the same figures as `outSkip3.txt`. The writer's file lacks the trailing "rounds held" lines that the current script prints, so it came from an earlier version of the script.
- `skipseeds15.mjs SUB=1 CARRY=1 SKIPMODE=interrupt` is byte-identical to `outSkipCarry1.txt`.
- `ledger15.mjs NEX=3 PDUE=0.25 NSEED=64`, follow / declineonce / interrupt, Ear and Ear exam at 20 × 7, 15 × 5 and 12 × 3. The figures are identical to `outItem15_p0.25.txt`, except that the current script adds a "resume delay" line the writer's file lacks.
- `stub15.mjs` is byte-identical to `outStub15.txt`.
- `tests\streak15.test.ts`: 2 / 2 pass. The Basis's command (`npx vitest run --dir <folder>` from the repo root) finds no tests, because the repo config includes only `tests/**`. It needs `--root /` and the file path (minor 9).
- I also checked §3.6's figures against `outItem15_p0.6.txt`, `outItem15_off.txt` and `outCarry1.txt`:
  - heavy-load follower waits 15 / 23 / 18 sessions;
  - closes by date at heavy-load 12 × 3: 8 on Ear, 8 on Ear exam;
  - with the carry, 3 closes at each 12 × 3 preset.

  They match.

**2. My own models.**
- **`ledger15w.mjs` (two-course or warm days).** On each Ear session with a round pending, the session is warm with probability `WARMP`, as for a learner who played piano or voice first (S2).
- **`skipretry.mjs`.** This is `skipseeds15.mjs` with `RL=sprt`. A share `RETRYP` of the rounds are PM v9 retries: α 0.005, truncation at ¾ · ln((1 − β)/α) (S1).
- **Seed robustness.** `ledger15.mjs SEED0=1000` re-draws the follower's `roundWaitMax` (minor 5).
- **Carried-check dodging**, the cold-rule edges (midnight, travel, level test), the stub week (dose turns, 1-day stub) and Custom plans, worked from the text and the outputs.

**3. Citations.**
- `git diff 58ef7831 HEAD -- src supabase public` is empty at `54d5ea84`.
- These hold at HEAD:
  - workout2.ts :62, :64, :65, :234, :264, :300, :317, :422, :425, :451, :946;
  - streak.ts :36–37, :70, :73, :92;
  - progress.ts :449, :451, :529;
  - App.tsx :773, :1795, :1858, :2933, :2938, :3026, :3083, :3084, :3089, :4727;
  - pathMastery.ts :311, :322;
  - path.ts :862, :876, :1707, :1923;
  - ladderFacts.ts :148;
  - keyCoach.ts :28, :1336, :1345;
  - keyIndex.ts :735, :873;
  - practiceSession.ts :61;
  - PracticeDiary.tsx :299;
  - generate.ts :395;
  - TaskBrief.tsx :79, :123.
- The Basis still says "empty at HEAD 4af79231" (minor 1).

**4. Cross-spec reading.**
- PM v9 §3.3: the rows Offered :527, Items :528, Time model :529, Decision :530, Retries :532, Abandoned :534 and Skip / Later :537; also §3A.2 and the A-DA block :1752.
- TV v27 / v28 §4.2: `stubSessions`, `targetOn` and the daily target.
- BADGES v13.1 P04 (:559) and its pins (:9).
- H2 v20 :228.

## Verdict: **NOT CLEAN**

Round 13's four blockers are fixed in DA's own text and harness:
- **S1, item-blocked days.** They neither reserve nor age the 7-day close. The waits are restated as measured and reproduce.
- **S2, the one 1× criterion.** It runs over 200 seeds at the real cadence. Ear exam moves to 12 × 3, and the figures reproduce.
- **S3, `stubSessions`.** It is TV's function, and 0 freezes / 0 breaks reproduce.
- **S4, cold.** The rule now covers 8 h, the `dayZone` day, any course and a merge rule.

11 of round 13's 12 minor notes are closed; note 3 is half-closed (minor 3).

Four blockers remain:
- **S1.** PM v9 is now committed with retry rounds that DA does not plan. With them, Ear 20 no longer meets DA's own Ear criterion, and 12 × 3 fails the 1× criterion once half the rounds are retries. PM v9 also restates the round-12 cold rule, the "≤ 2 sessions at 1×" wait bound and a 7-day close by date with no blocked-day exception. DA's own precedence clause ("where DA's text and PM's differ, PM's wins") then makes those older rules govern.
- **S2.** A two-course learner who plays the instrument or Voice course first is never offered an Ear round. The cost is unstated and unmeasured, and which §3A rows count as "Ear evidence" is not buildable as written.
- **S3.** "Pick when warm is closed by the cold definition" is false. A level-test take is excluded from "measured", and a closed level test writes no row, so the test is a free, invisible warm-up.
- **S4.** "Does not age … the cooldown: their clocks count only days the round was offerable" is circular for the cooldown, and the harness does not implement it, though §3.6 says it implements both. Away days are undefined.

---

## Round-13 issues: status

| # | Status | Note |
|---|---|---|
| S1 item-blocked days | **Fixed** | No reservation (`ledger15.mjs` :333), the 7-day close not aged (:283). The waits 3 / 5 / 5 (normal) and 15 / 23 / 18 (heavy), the re-offer max 4–5 / 11–17 and the closes (0 normal; 8 at heavy 12 × 3) reproduce. The cooldown half of the rule is S4. The maxima are seed-sensitive (minor 5) |
| S2 one criterion, Ear exam 12 × 3 | **Fixed for PM v8** | 9.0 / 11.0 / 1.5 / 0.0 % reproduce. PM v9's retries break it (S1). Instruments and Voice are not run under the criterion (minor 8) |
| S3 `stubSessions` | **Fixed** | It is TV v27 §4.2's function (TV v28 adds both modes, n = 7 / 1). Only L = 1 and L = 6 can occur, and both are covered. The 1× dose turn is minor 7 |
| S4 cold everywhere | **Fixed as framed; new holes** | 8 h, `dayZone`, any course, merge, a day that turns warm, fixtures (2)–(2d). The over-inclusion is S2 and the level-test hole S3. Two old definitions remain (minor 3) |
| Minor 1 pins | Fixed then, stale now | TV v28 and PM v9 have landed (minor 1) |
| Minor 2 old-order sentences | Fixed | |
| Minor 3 "next cold Ear session", the resume | **Half** | Fixed in rule 2a and the cold bullet. Two places still use the v12 definition (minor 3) |
| Minor 4 a day that turns warm | Fixed | |
| Minor 5 Ear 12 × 3 a preset | Fixed | `L1X` has Ear; `gridE15_*.txt` re-run |
| Minor 6 change-week counts | Fixed | §8: the lower pace's count and quota |
| Minor 7 weekly gaming | Fixed | Accepted and stated |
| Minor 8 BADGES P04 | Fixed (relayed) | BADGES :9 pins TV v22 and v23, and P04 :559 reads `minutesOn(d)`; the relay is accurate |
| Minor 9 global readers | Fixed | :773, :3026, :3083 verified |
| Minor 10 worked days 17–18 | Fixed | `out15.txt`: 5 551 fallback visits, all of the "other" kind. Shown as a guard |
| Minor 11 H2 v21 | Fixed | Appendix D note |
| Minor 12 stale text | Fixed | The `streak15.test.ts` daily → 1× row starts from a daily follower (56 / 56) |

---

## Substantive issues

### S1. PM v9 is committed with rules DA v14 contradicts, and its retry round breaks two of DA's measured preset results

**What landed.** `0f350769` (PM v9, 2026-11-30) is the rule owner's text. DA §3.6 says that where DA's text and PM's differ, PM's wins. PM v9 §3.3 says the following:

| PM v9 row | PM v9 text | DA v14 |
|---|---|---|
| Retries :532, Decision :530 | A retry is any round within 365 days of a failed or closed round at that (area, tier): **α 0.005**, truncation at ¾ · ln((1 − β)/α), **24–28 items, ≈ 4–4.5 min** | Quotes PM v8 (α 0.05 for every round) "verbatim" |
| Time model :529, A-DA :1752 | "DA plans a first round at 3 minutes and **a retry at 4.5**" | Every round is planned at 3 minutes (§3.6, rule 2a, DA-ROUND-1) |
| Offered :527 | Cold = "no measured Ear-course take earlier that day" | 8 h + the `dayZone` day, any course's Ear evidence, the merge rule |
| Offered :527 | "at the 1× pace a ready round waits at most **2 sessions**" | Withdrawn in v14: ≤ 5 (normal), ≤ 18 (heavy) |
| Offered :527 | Floor: fewer than 2 **ready exercises** (per-exercise readiness, §3.2 condition 1) with no check due | Fewer than 2 **exercises at the tier** with no check due. Measured on a supply of 3 exercises at the tier, not 3 ready ones |
| Skip / Later :537 | "The 7-day close still ends any open round by date" | Item-blocked days do not age the close or the cooldown |

**The retry round, measured.**
1. **DA's Ear daily criterion (§5.1).** "The round fits from F, with the review not yielding, on a typical day": Ear 20 has F = 4 at 3 due. A 4.5-minute retry does not fit, so on a typical review day **Ear 20 no longer meets the criterion that chose it**. Ear exam 20 (F = 6) still meets it.
2. **The 1× criterion at 12 × 3** (`skipretry.mjs SUB=1 RL=sprt`, 200 seeds; the share of early-stopper runs above H2's 10 % gate):

| Share of rounds that are retries | Ear 12 × 3 | Ear 12 × 3, heavy | Ear exam 12 × 3 | Ear exam 12 × 3, heavy |
|---|---|---|---|---|
| 0 (PM v8, SPRT lengths) | 2.0 % | 8.0 % | 3.0 % | 0.5 % |
| 0.5 | **6.0 %** | 17.0 % | **6.0 %** | 2.0 % |
| 1 | **15.5 %** | 24.5 % | **10.5 %** | 9.0 % |

- 15 × 5 stays at 0.0 % in every variant.
- In the writer's ledger, about 44 % of readiness chains end in a fail (`outItem15_p0.25.txt`: 492 fails against 619 passes), so the next round at that (area, tier) is a retry. A retry share near 0.5 is therefore realistic.
- At that share, **both 12 × 3 presets fail §5.1's own "≤ 5 %" criterion.**
- This run also plans retries at 3 minutes. Reserving 4.5, as PM v9 directs, takes another 1.5 minutes from F at 12 minutes, where F is 3 on review days.
- The 3-minute plan also feeds the review yield (3 min), the "minutes past 3 from the last segment", and the cost of the carried checks.

**Fix.**
1. Re-pin PM v9 (`0f350769`) and re-quote its §3.3 rows.
2. Plan a retry block at 4.5 minutes, with its own F test and its own reservation and review-yield size.
3. Re-run the Ear criterion (§5.1) and the 1× / 3× criterion with PM v9's first-round and retry lengths at a measured retry share. Then either move the presets (Ear daily 25? Ear 1× 15 × 3?) or state that a retry may wait for a non-review day.
4. Either list the five contradicted PM v9 rows for PM v10 by name, or scope the precedence clause: "PM wins, except where a main-session decision recorded in DA §0 supersedes PM's text until PM adopts it".
5. Re-measure the item floor on **ready** exercises, or settle with PM which count is the rule.

### S2. A two-course learner who plays another course first is never offered an Ear round; the cost is unstated, and "Ear evidence" cannot be built as written

**The rule.** §3.6 says "No measured Ear-evidence take, from any course … in the previous 8 hours, nor earlier that `dayZone` day". Ear evidence is "any measured take that writes Ear credit, from any course … the by-ear takes of instrument and Voice courses that feed Ear credit (PM §3A)". DA-ROUND-1 fixture (2) adds "a piano By-ear segment".

**Why it bites.**
- At the daily preset an instrument plan holds every axis (`shape14.mjs` :55, plan = all non-carrier axes). So piano, guitar and bass plan a By-ear segment and a Reading segment **every day**.
- PM v9 §3A.2 writes Ear credit from instrument and Voice takes in five rows:
  - row 2, fresh by-ear playing;
  - row 3, every fresh sung item (Voice);
  - row 4, `page-sight` reading;
  - row 5, playing from a symbol (Theory `knows`);
  - row 6, `time-fresh` rhythms (`k-rhythm`).
- So a piano + Ear or voice + Ear learner who practises the other course first on a given day makes that whole `dayZone` day warm, plus 8 h past midnight.

**Measured** (`ledger15w.mjs`, the follower, 64 seeds × 84 days, normal load; `WARMP` = the share of Ear sessions that follow the other course the same day):

| `WARMP` | Ear 20 × 7: rounds / `roundWaitMax` / 7-day closes | Ear 12 × 3: rounds / `roundWaitMax` / 7-day closes |
|---|---|---|
| 0 | 409 / 5 / 0 | 283 / 4 / 0 |
| 0.5 | 369 / 9 / 1 | 250 / 12 / **13** |
| 0.8 | 289 / 30 / 23 | 164 / 27 / **31** |
| 1 (always the instrument first) | **0 / 84 / 0** | **0 / 36 / 0** |

- A learner who always plays piano before Ear never gets a round in 84 days. Promotion in Ear stops.
- A learner who mixes the order sees open rounds closed by date: each close grows PM's cooldown (3 · 2^(k − 1)) for a wait the app's own rule created.
- §3.6 names the route-first learner's cost and its mitigation (the first-open card), but the card does not help here: the learner is warm before opening Ear.
- **Buildability.** "The by-ear takes … that feed Ear credit" does not say which of rows 2–6 count. Row 4 (weight 0.5, Sight-reading tiers 0–3 only) and row 5 (Theory `knows`, never Elo) are not "by-ear". Row 3 is every Voice session. The scope decides whether voice + Ear learners ever get rounds.

**Fix.** This is not a reopening of the cold rule; it states its scope and cost.
1. List the §3A.2 rows that make a day warm, by number.
2. Consider scoping warmth to the round's **area** (PM's own cold trials are per skill / contrast, PM :499), so that a piano reading take does not warm an Ear Harmony round.
3. Measure and state the two-course cost (the table above) in §3.6 and DA-ROUND-1.
4. Add a mitigation. One option: when an Ear round is pending, the other course's Today shows a one-line "Ear check waiting: do Ear first today", or orders the Ear session first in the day plan.
5. Add a fixture: piano with a By-ear segment at 18:00, then Ear at 19:00 and at 09:00 the next day (no round), then the next Ear-first day (round).
6. Send the scope to PM.

### S3. "Pick when warm is closed by the cold definition" is false: the level test is a free, invisible warm-up

**The text.**
- §3.6 Gaming: "Pick when warm is closed by the cold definition above (8 hours and the `dayZone` day, any course's Ear evidence, the merge rule across devices), not by measurement".
- Cold counts only **measured** takes, and §3.1 Measured take says: "… from any screen, **except a level-test take**".

**The route.**
- The Ear level test can be retaken. App.tsx :1371: "fewer questions on a retake".
- TV §4.2 (:546): "A reloaded or closed level test writes no row, and the test is offered again".
- So a learner can start the Ear level test, answer a dozen Ear items of the round's kind, close it (nothing is written), and open the round or a "Check now" pick. By DA's definition the round is cold, and no merge rule can see the warm-up, because no row exists.
- Round 12's `warm.py`: +0.05 of warmth doubles the per-round pass chance at PM's SPRT (4.75 → 9.88 %). Under PM v9 a retry's α is 0.005, so the relative lift is larger still.

**Fix.**
1. Define warmth by **any Ear item answered**, measured or not: level-test items (closed tests included), two-choice items (PM: "not in the record") and lesson demos.
2. Read it from a device-local `lastEarItemAt` that is synced like the settings logs, and check it at start and at merge.
3. Or keep the definition and strike "closed", stating the level-test route as accepted.
4. Add a fixture: a closed level test, then "Check now" within 8 h, must not open.

### S4. The blocked-day clock rule is circular for the cooldown, unimplemented for it, and undefined on away days

**The text.**
- §3.6: an item-blocked day "never counts toward PM's 7-day close or the cooldown: their clocks count only days the round was offerable (a note to PM; `ledger15.mjs` implements both)".
- Rule 2a and DA-ROUND-1 say the same.

**Problems.**
1. **Circular.** A round is never offerable while its cooldown runs (PM §3.2 condition 4: "no cooldown running"). A cooldown clock that "counts only days the round was offerable" therefore never advances. The intended rule ("days the item floor blocked") is not what is written.
2. **Not implemented.** `ledger15.mjs` :283 extends only `rOpenDay` (the 7-day close). The cooldown is `coolUntil = d + 3 · 2^(k − 1)` (:96), by date. The item check runs only while a round is pending (:283), so no cooldown day is ever tested for blocking. "Implements both" holds only if "both" means "no reservation, and the close"; for the cooldown it is not implemented.
3. **Away days.** The item floor is "checks due that day". On days the learner does not practise, checks still fall due, and a backlog makes blocked days more likely. Whether an away day can be item-blocked (and so freeze R2) is unstated.
   - The harness evaluates only practice days, so away days age R2 by date.
   - If a builder evaluates away days, R2 freezes for exactly the learner R2 targets: one who quits while ahead and stays away while unplayed checks pile up.
   - PM's "quitting while ahead and staying away can never pass" then rests on an unstated choice.
4. **PM v9 says the opposite** (S1 table: "The 7-day close still ends any open round by date").

**Fix.**
1. Write the rule as: "An item-blocked day is a practice day of the course on which PM would offer or resume the round and fewer than 2 qualifying exercises are free. Only such days are excluded from R2's 7-day count. Away days and cooldown days age by date."
2. Either drop "or the cooldown", or define its own clock and implement it.
3. Correct "implements both".
4. Add a fixture: an open round, 8 away days with a check due on every exercise. R2 closes it.

---

## Minor notes

1. **Pins.**
   - The Basis says "empty at HEAD 4af79231". HEAD is now `54d5ea84`, and the diff is still empty.
   - PM v8 → v9 is S1.
   - TV v28 (`54d5ea84`) makes daily an explicit 7 and judges stub weeks by `stubSessions` in both modes. DA §8 and §11.2 agree, so re-pin, and cite TV v28 for the daily-mode rule (TV v28 §0.2 minor 9 invites it).
2. **Carried checks: the trigger is undefined.**
   - "If a session ends during the round" does not say what ends a session. PM's abandonment includes Back, which does not end the session.
   - If Back counts, a learner can leave the round and play the Arcade or segments while that day's checks stay un-offered.
   - If only a close or a call counts, say so, and say what happens when the learner returns the same day. Under the rule the carried checks open that second session, which is right, but no fixture shows it.
   - The carried checks' "offered at the start of the next session" should be phrased in H2:228's terms: offered in the next plan built for that course, at open, so that open-and-leave the next day is a miss.
3. **Two old cold definitions remain.**
   - DA-ROUND-1: a pick is "opened only on a cold day (no measured Ear take earlier that day)".
   - §3.6, "A resumed round after Later": "opened only on a cold day (no measured Ear take earlier that day)".
   - Both should read the v14 definition.
   - Also: §3.6's "an abandoned round resumes within 1 session" (`ledger11` row) is stale under the carry, where the median is 2–5 days. DA-ROUND-1 fixture (5) says "harness 5–16 % of round days", while §3.6 says 14–16 %.
4. **"A learner cannot dodge a check without abandoning a round, and abandoning while losing is a fail"** (DA-OFFER-2). This is true but incomplete.
   - Leaving a fresh round before its 5th answer is free (PM :534). So on any fresh-round day a bad-day learner can open, start the round, close, and move that day's checks to the next session.
   - The dodge is bounded at one per fresh round: the resumed round is a fail if abandoned again. That is about the round rate, ≈ 7 % of Ear days at Ear 20 (380 rounds in 64 × 84 days, `outItem15_p0.25.txt`).
   - State the bound, and add the round-abandoning picker to DA-MEAS-1's bad-day picker.
5. **The wait maxima are one 64-seed stream.**
   - `ledger15.mjs SEED0=1000` gives the Ear 20 follower `roundWaitMax` 4 (§3.6: ≤ 3), Ear exam 20 3, and Ear 12 × 3 5.
   - Inserting one extra random draw per pending day (my `WARMP=0` control) gives Ear 20 5.
   - Quote them as "max over 64 seeds (another 64: 4–5)", or over ≥ 200 seeds, as §5.1 now does.
6. **Carry days age R2, item-blocked days do not.**
   - The carry makes the next session warm by the app's own ordering; that costs 3 closes by date at each 12 × 3 preset (`outCarry1.txt`).
   - The item rule's rationale (the app's own supply should not lengthen the learner's cooldown) applies here too.
   - Either treat a carry-blocked day like an item-blocked day, or state the difference as accepted.
   - The carry is not measured under heavy load.
7. **Stub weeks and the 1× dose turn.**
   - The week index counts stub weeks (§11.2), and the 1× turn alternates by week index (rule 6).
   - The Sunday → Monday change makes a 1-day stub that needs 0 sessions, so its dose quota is round(1 × 0 / 3) = 0. That week's turn (Time or Touch) is lost, and that dose then has a 3-week gap.
   - Either skip stub weeks with `stubSessions` = 0 in the turn index, or state the gap.
   - §11.2 also repeats the sentence "DA plans … sessions in the stub" twice.
8. **The criterion for instruments and Voice.** DA-OFFER-2's "instruments and Voice 0.0 % at every preset (`run14.mjs`)" comes from the single-seed model, not from §5.1's 200-seed criterion at the real cadence. The risk is low, because their check pass precedes anything an early stop cuts. Still, scope the claim, or run `skipseeds15.mjs` on the instrument 1× presets.
9. **Reproducibility.**
   - `outSkip3.txt` and `outItem15_*.txt` came from earlier versions of their scripts: the figures agree, but lines are missing. Regenerate them in one run.
   - The vitest command in the Basis needs `--root /` and a file path.

## Profiles checked

| Profile | Result |
|---|---|
| Writer's skip seeds (3 a week), carry, item rule at normal load, stub, streak tests | Reproduced (figures identical; two outputs predate their scripts, minor 9) |
| Heavy-load waits and closes; carry closes | Match §3.6 and DA-OFFER-2 |
| **PM v9 retry rounds at 12 × 3** | **Retry share 0.5: 6.0 % / 6.0 % above the gate (Ear / Ear exam); 1.0: 15.5 % / 10.5 %. Ear 20 F = 4 < 4.5 (S1)** |
| **Two-course learner (instrument or Voice first)** | **Always first: 0 rounds in 84 days; half the days: 13 closes by date at 12 × 3 (S2)** |
| **Level test as a warm-up** | **Not measured, no row when closed: cold by definition (S3)** |
| **Away days and the cooldown under the item rule** | **Circular or undefined; the harness ages both by date (S4)** |
| Carried checks as a dodge | One free move of the checks per fresh round, ≈ 7 % of Ear days (minor 4) |
| Midnight / travel | The 8 h window closes 23:40 → 00:05. A traveller far from `dayZone` whose sessions straddle `dayZone` midnight can lose a day; this is rare and follows from the decided rule |
| Stub week | Only L = 1 and L = 6 can occur (the new start's first occurrence after the current week). Both are covered. 1× dose turn (minor 7) |
| Custom plans | Ear Custom 3 × 10 fails the gate for 9 % of early stoppers: reported, not promised (main-session decision). `belowMinimum` fires for every 3-a-week Ear plan, presets included |
| Seed robustness | Wait maxima 3 → 4–5 on re-draw (minor 5) |
| Citations | All DA citations hold at HEAD; src unchanged since 58ef7831 |

## Next round should see

- **S1:** PM v9 re-pinned; retries planned at 4.5 min; the Ear and 1× criteria re-run with PM v9's lengths; the five contradicted rows either sent to PM v10 by name or covered by a scoped precedence clause; the item floor's exercise count settled with PM.
- **S2:** the §3A rows that warm a day listed; the two-course cost measured and stated, with a mitigation and a fixture.
- **S3:** warmth from any Ear item answered (level tests included), or "closed" struck.
- **S4:** the item-blocked day defined (practice days only, the 7-day close only, or a real cooldown clock), the harness claim corrected, and an away-day fixture.
- Minor notes 1–9.
