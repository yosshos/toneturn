# Review: SPEC-DAILY-ALLOCATION v15, round 15 (independent)

**Reviewed.** docs/SPEC-DAILY-ALLOCATION.md v15, committed at `95653a82` on `redesign-v2`. I worked read-only: no spec or code was edited.

**Commits that landed after DA v15 (none of them blocks this review):**
- `7965dc46` TV round-29 review;
- `d30e6fb6` **TV v30**;
- `5b7f8db9` PM round-8 review. PM v10 is not committed yet.

**My files** are in `C:\Users\user\AppData\Local\Temp\claude\c436aed9916024df\7d95a6bd-c8e4-46b3-b5db-c36d5288cc2e\scratchpad\r15\`. That folder holds a copy of `da16\` plus:
- `ledger16r.mjs`, built by `mk_retry.py`: the ledger with real retries;
- `skipretry16s.mjs`: the 1× criterion with a `SEED0` offset;
- the outputs `rep_retry_ledger.txt`, `rep_noretry_ledger.txt` and `rep_seeds_retry.txt`.

## Method

**1. The writer's harnesses, re-run.**
- `fcheck.mjs` reproduces §5.1's F table: at Ear 20 a retry waits at 3 due; Ear 25 fits a retry even at 9 due; Ear exam 20 fits a retry at 3 due.
- `skipretry16.mjs SUB=1 RL=sprt RETRYP=0.5` reproduces `outRetry3_0.5.txt` exactly (Ear 12 × 3 9.0 %, Ear 15 × 3 0.0 %).
- `outSkipInst3.txt`: 0.0 % for every instrument and Voice 1× preset, at normal and heavy load. That matches DA-OFFER-2.
- I read `outEar25daily.txt`, `outEar15x3.txt` and `outWarm_*.txt` against §5.1, DA-OFFER-2 and Appendix D.

**2. Diffs of the writer's harnesses against their parents.**
- `shape16.mjs` vs `shape14.mjs`: the round block's own length (`RM`), its F test, its reservation and the review yield. This is correct.
- `skipretry16.mjs` vs the round-14 `skipretry.mjs`: each round's retry flag is drawn at plan time, and a retry is planned at 5.
- `ledger16.mjs` vs `ledger15.mjs`: **only a retry counter**, plus Ear 25 and Ear 15 × 3 as presets. It plans every round at 3 minutes with α 0.05 (minor 2).
- `ledger16w.mjs`: adds `WARMAREAS`. An inline comment swallows the `SP.warmDays` counter; this is cosmetic.

**3. My own models, built to falsify.**
- **(a) Seed robustness of the 1× criterion.** Five disjoint 200-seed blocks (`SEED0` 0, 1000, 2000, 3000, 4000), each at retry shares 0, 0.5 and 1.
- **(b) `ledger16r.mjs`.** A fresh round at an area with a failed or closed round since its last pass is a retry, per PM v9 :532. It is planned and reserved at 5 minutes. It runs α 0.005, with truncation at ¾ · ln((1 − β)/α), and its decline and overrun accounting use its own block. It ran at Ear 25 / 20 daily, Ear 15 × 3 / 12 × 3 and Ear exam 20 / 12 × 3, with 64 seeds and every profile, and against a `RETRY=0` control.
- **(c) Ear daily 25 as a measured decision.** Is there a measured outcome that separates 25 from 20 once retries are real?

**4. Citations.**
- `git diff 58ef7831 HEAD -- src supabase public` is still empty, at `5b7f8db9`, so every code citation stands.
- `streak.ts`, `progress.ts`, `App.tsx`, `workout2.ts` and the other cited files are unchanged.

**5. Cross-spec reading.**
- **PM v9 §3.3** rows :527 to :538, and the A-DA block :1752.
- **TV v29** (`d900b112`), and its relay to DA.
- BADGES v13.1, H2 v20 :228 and ANALYSIS-PATH-ROLE A+, through DA's pointers.

## Verdict: **CLEAN**

I found no blocker.
- **Round 14's four blockers are closed in DA's own text.** S1 is fixed: a retry has its own 5-minute block, F test, reservation and yield, and the criteria were re-run. S2–S4 move to PM's ownership, as the main session decided.
- **The three measured decisions hold when I try to break them.**
  - Ear 1× = 15 × 3 still holds over 1 000 seeds, though by a much thinner margin than the spec prints (minor 1).
  - Ear exam 12 × 3 passes in every block.
  - Ear daily 25 rests on the F criterion, which is construction and is decided. My retry ledger shows what 25 buys over 20 (minor 3), so the owner can confirm it knowingly.
- **The weekly-count and balance claims at Ear 15 × 3 and Ear 25 were run without retries** (minor 2). Re-run with real retries, they hold for every profile.

The remaining items are text, pins and pending PM v10 pointers. Fold them before build.

---

## Round-14 issues: status

| # | Status | Note |
|---|---|---|
| S1 PM v9 retries | **Fixed** | 4.5 → a 5-minute block, with its own F test, reservation and review yield (`shape16.mjs`). Ear criterion → 25 (Q32), 1× criterion → Ear 15 × 3 (Q31), Ear exam 12 × 3 stays. The precedence clause is gone and PM owns the rows. Figures are noisy (minor 1); the ledger claims lack retries (minor 2) |
| S2 two-course learner | **Fixed (pending PM v10)** | Measured under the area-scoped rule (`outWarm_*`). That rule is not in PM v9 (:527 is still day-wide, any Ear-course take), so it is a v10 dependency, not a blocker. The runs are at the old presets Ear 20 / 12 × 3 (minor 6) |
| S3 level-test warm-up | **Moved to PM (pending v10)** | §3.6 :404 names "own-area level-test takes" as PM's. PM v9 does not have it yet |
| S4 blocked-day clocks | **Moved to PM (pending v10)** | Appendix D :1736 states the intended clocks (the 7-day close skips item- and carry-blocked days, the cooldown counts calendar days, away days are never blocked) as PM's. PM v9 :537 still says "by date" |
| Minor 1 pins | **Not fixed** | Minor 4 |
| Minor 2 carried-check trigger | Moved to PM | — |
| Minor 3 old cold definitions | **Half** | The cold restatements are gone. §3.6 :414 still says "an abandoned round resumes within 1 session" (the harness gives a median of 1–2 days, max 3–7) |
| Minor 4 dodge bound | Moved to PM / DA-MEAS-1 | — |
| Minor 5 wait maxima | Moved to PM | But PM v9 :527 still promises ≤ 2 sessions at 1× (minor 5) |
| Minor 6 carry-blocked days | Moved to PM | — |
| Minor 7 stub dose turn | Fixed | §11.2: the turn skips a stub with `stubSessions` = 0 |
| Minor 8 instruments under the criterion | Fixed | `outSkipInst3.txt`: 0.0 % everywhere |
| Minor 9 reproducibility | Fixed | The outputs reproduce; the vitest command is corrected |

---

## Substantive issues

None.

---

## Minor notes (ranked)

### 1. The 1× criterion figures are one 200-seed block, so the stated margins are noise

`skipretry16s.mjs`, five disjoint 200-seed blocks (1 000 seeds), 3 a week, normal load. The cell is the share of early-stopper runs above H2's 10 % gate.

| Retry share | Ear 12 × 3 per block | **mean** | Ear exam 12 × 3 per block | **mean** | Ear 15 × 3 / Ear exam 15 × 3 |
|---|---|---|---|---|---|
| 0 | 6.0 / 4.0 / 3.0 / 5.5 / 4.5 | **4.6 %** | 2.5 / 2.5 / 2.5 / 2.0 / 3.5 | **2.6 %** | 0.0 / 0.0 |
| 0.5 | 9.0 / 5.0 / 3.0 / 6.5 / 4.5 | **5.6 %** | 1.0 / 4.0 / 4.0 / 1.0 / 5.0 | **3.0 %** | 0.0 / 0.0 |
| 1 | 5.5 / 7.0 / 4.0 / 6.5 / 6.5 | **5.9 %** | 1.5 / 3.5 / 1.5 / 3.0 / 3.0 | **2.5 %** | 0.0 / 0.0 |

**What this shows.**
- Q31 holds: at shares ≥ 0.5 Ear 12 × 3 fails, by 0.6–0.9 pp. Ear 15 × 3 is 0.0 % in all 15 blocks.
- Ear exam 12 × 3 passes in all 15 blocks. Its worst block is 5.0 %, exactly at the bar.
- Three statements in the text are not supported:
  - **(a)** "9.0 %" is the top of the spread, not the estimate.
  - **(b)** "6.0 % at share 0" implies that Ear 12 × 3 failed even without retries. Over 1 000 seeds it passes at 4.6 %, so v14's Q29 was not wrong; the retries are what tip it.
  - **(c)** "Ear exam 12 × 3 1.0 % (1.5–2.5 %)": a single block's spread is 1.0–5.0 %.
- The binomial SE at 200 seeds near 5 % is about 1.5 pp. A single block cannot decide a preset within about 3 pp of the bar.

**The retry share.** §5.1 uses 0.5, "the long-run share when ≈ 44 % of rounds fail". The writer's own ledger prints a **retry share of 12–21 %** (`outEar25daily.txt` 17 %, `outEar15x3.txt` 12 %; my retry ledger 13–21 %), and the spec does not reconcile the two.
- 0.5 is the right long-run figure. For an (area, tier) chain of fails ending in a pass, the share of retries equals the fail rate, about 0.5. The 84-day ledger undercounts because of the horizon and the growing cooldown.
- At the ledger's 0.15, Ear 12 × 3 would sit at about 4.8 % and pass. So Q31 rests on that long-run argument, and the spec should say so.

**Fix.**
- Quote the 1 000-seed means (or run ≥ 1 000 seeds) for every preset within 3 pp of the 5 % bar.
- Drop "6.0 % at share 0".
- State why 0.5, not the ledger's 12–21 %, is the planning share.

### 2. The "with retries" weekly-count and balance claims were measured without retries

**What the spec says.** §5.1 ("With retries (v15)") and the Basis row for `ledger16.mjs` say that Ear 15 × 3 keeps the weekly count of 1 for every profile and give Ear 25's balance figures.

**What the harness does.** `ledger16.mjs` plans every round at 3 minutes with α 0.05 (:131, :149, :316). Its line still reads "rounds (PM v8)", and its round lengths (mean 3.1, max 5.2) are first-round lengths. §3.6 :406's "the harness uses both" holds only for `skipretry16.mjs`.

**My retry ledger.** `ledger16r.mjs`, 64 seeds, every profile; retry rounds have a mean of 3.5–3.7 min, a p90 of 4.9 and a max of 5.3.
- **Ear 15 × 3:** `minWk` 1 for every profile except skip, lapse and aheadaway, which miss weeks by design. That is identical to the control. Follower `roundWaitMax` 5, balance ≤ 0.40 (over).
- **Ear 25:** follower 0.0000; switch 0.083, over 0.114, under 0.120; `roundWaitMax` 2; `minWk` 7 for every promise profile.
- **Ear exam 12 × 3 and 20:** unchanged from the control in every promise profile. The one exception: declineonce, interrupt and callLater fall to `minWk` 6 at Ear exam 20 with retries.

So the claims hold.

**Fix.** Re-run them on a ledger that plans retries, or label the files "first-round lengths; retries checked in round-15 review".

### 3. Ear daily 25 (Q32): what the measurement separates, for the owner's confirmation

The F criterion is construction: at 3 due F = 4 < 5. My falsification test asks whether anything a learner experiences differs between 20 and 25 once retries are real (`ledger16r.mjs`, 64 × 84 days).

| | Ear 20 | Ear 25 |
|---|---|---|
| Follower `roundWaitMax` | 3 sessions | 2 |
| Review minutes lost to a reserved round | 1 260 over 64 209 review days (≈ 0.02 min a review day) | 174 |
| Review yields (follower) | 24 | 0 |
| Weekly count, declineonce / interrupt / callLater / aheadlater / skipround | **6** in some week | 7 |
| Rounds run (follower) | 371 | 351 |

**What this shows.**
- The real difference is the weekly count of the round-declining and interrupted learners: at Ear 20 one axis drops to 6 days in some week. That happens with and without retries, so it was already present in v14.
- The wait and review costs at 20 are small.

**What the owner should be told.** Ear 25 costs 35 minutes a week to keep a retry from waiting one session and to keep the daily count at 7 for decliners.
- **Ear 22 also meets the F criterion** (`fcheck.mjs`), but 22 is not an offered length.
- The criterion's "shortest length" should name the offered set (10, 12, 15, 20, 25, 30 …).

### 4. Pins are stale

**The Basis.**
- It says "SPEC-TEACHER-VIEW v28 (`54d5ea84`)" and "`git diff …` is empty at HEAD 54d5ea84". TV v29 (`d900b112`) landed before DA v15. HEAD is now `5b7f8db9`, and the diff is still empty.
- It also says PM v9 has "α 0.05 for every round … no α halving". PM v9 :530 / :532 has α 0.005 for retries. This is round-14 S1's misquote, surviving in the Basis line and contradicting DA's own §3.6.

**§11.2** reads "TV v28 §4.2 defines (`4af79231`" (`4af79231` is v27). Appendix D :1728 and :1732 still cite TV v27.

**TV v29's relay to DA**, still open:
- `setDated(key, value, course?)`: global writers write for the active course only. §8 shows `setDated(key, value)`.
- the per-course seed;
- **Q28 :1348 still says "daily unset"**. TV v28/v29 make daily an explicit `target: 7`, and §8 itself says "daily → every day".

TV v30 (`d30e6fb6`) has landed since. Re-pin at the next revision.

### 5. PM v9's wait bound contradicts DA's measured waits (relay to PM v10)

- PM v9 :527 says a ready round waits "at most 2 sessions" at 1× ("DA v12 measures ≤ 2"), and A-DA :1752 repeats it.
- DA's own harness at the new preset Ear 15 × 3 gives a follower `roundWaitMax` of **5** (`outEar15x3.txt`, and in my retry ledger). Ear exam 12 × 3 also gives 5.
- DA now leaves waits to PM, but the figure comes from DA's planner. Appendix D's PM note should hand PM v10 the measured waits per preset, so PM does not carry a bound that DA's plan breaks.

Pending, not a blocker.

### 6. Two-course runs at the old presets

- `outWarm_*.txt` runs Ear 20 and 12 × 3, not the presets Ear 25 and 15 × 3.
- Appendix D quotes 399 vs 409 and 286 vs 283, which are those old presets.
- The area-scoped rule is PM v10's, still pending.

**Fix.** Re-run at 25 and 15 × 3 when PM v10 lands, or label the presets.

### 7. Stale sentence: an abandoned round resumes within 1 session

§3.6 :414: "an abandoned round resumes within 1 session". The current outputs give a resume delay of median 1–2 days, max 3–7 (`outEar25daily.txt`, `outEar15x3.txt`). Delete the clause or point to PM.

### 8. PM v10 dependencies to track

DA now points to PM for the rules below. PM v9 has none of them; all are PM v10 work and none is a DA blocker. Each should be checked once v10 lands:
- the **area-scoped** cold rule (PM v9 :527 is day-wide);
- **own-area level-test takes** as warmth;
- **the 7-day close skipping item- and carry-blocked days** (PM v9 :537 says "by date");
- **away days never blocked**;
- carried checks after an interrupted round;
- the warmed-area mitigation for the two-course learner.

### 9. Harness hygiene

- `ledger16w.mjs`: the `// v15 …` comment swallows `if (warmBlock) SP.warmDays …`, so the counter is never incremented. Nothing in the spec quotes it.
- `skipretry16.mjs` draws the retry flag with an extra `R()` even at `RETRYP=0`. That shifts the random stream against v14's `skipseeds15.mjs`, and is part of why "share 0" reads 6.0 % instead of v14's 1.5–2.0 %.

### 10. Wording

- "a 4.5-minute plan, which the whole-minute plan holds as a 5-minute block" is clear.
- PM v9 :529 says "DA plans … a retry at 4.5". PM v10 should say "a 5-minute block (4.5 rounded up)", so the two specs read the same.

---

## Profiles checked

| Profile | Result |
|---|---|
| Writer's F check, 1× criterion with retries, instrument and Voice 1× criterion | Reproduced exactly |
| **1× criterion, 1 000 seeds** | Ear 12 × 3: 4.6 / 5.6 / 5.9 % at shares 0 / 0.5 / 1, so it fails at ≥ 0.5. Ear exam 12 × 3: 2.5–3.0 %, passes. Both 15 × 3 presets: 0.0 % (minor 1) |
| **Ledger with real retries (5-min block, α 0.005)** | The weekly count and balance claims at Ear 25, Ear 15 × 3 and Ear exam 12 × 3 / 20 hold (minor 2) |
| **Ear 20 vs 25 with retries** | 25 buys a wait 3 → 2, review loss 1 260 → 174 min / 64 k review days, and a weekly count of 6 → 7 for decliners and interrupted learners. 22 also passes F (minor 3) |
| Waits vs PM v9's ≤ 2 sessions at 1× | 5 at Ear 15 × 3 and Ear exam 12 × 3 (minor 5) |
| Two-course learner | Old presets only. The area-scoped rule is pending PM v10 (minor 6) |
| Citations | src unchanged since 58ef7831; TV and PM pins stale (minor 4) |

## Next round should see

- Minors 1–2: 1 000-seed figures and the retry-share rationale; the ledger claims re-run with retries or relabelled.
- Minor 3's table, for the owner's confirmation of Q32.
- Minors 4, 5 and 7: pins, the Basis α sentence, Q28's "unset", the waits relay, and the stale "within 1 session".
- After PM v10: the minor 8 checklist and minor 6's re-run at the new presets.
