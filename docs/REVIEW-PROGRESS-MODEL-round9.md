# Review: SPEC-PROGRESS-MODEL v10.1, round 9

**Reviewer.** Independent. I read the spec cold on `01eacf35` (PM v10.1, HEAD of `redesign-v2`). I checked it against:
- TV v31.1 §4.2 and §4.2.1;
- BADGES v13.2, including D18;
- DA v15;
- LT v2.1 and PL v3.2, including §9;
- SM §4.8;
- H2 §1.4;
- the code under src/engine, src/storage and src/ui.

**Verdict: NOT CLEAN.** There are 2 blockers, 9 major findings and 13 minor ones.
- Round 8's R1, R3 (the rule itself), R4a, R4c and R6 are fixed.
- R4b is **not** fixed: the G7 Step regex printed in §9.7 is unchanged (M5).
- R2 is fixed in the rule but opens two new holes (M1, M2).
- R5 is half fixed: the id is fixed, but the merge still has holes (B2, M7).

**Method.**
- **Simulation.** I copied `gate14.py` to a temp folder and ran it with `RETRY=a0.005 RTF=0.75`, which reproduces the spec's retry rule. I reran 8 of the spec's cells at N = 8 000, and 8 new cells with 6 eligible exercises at N = 6 000.
- **SPRT.** I re-simulated the SPRT pass rates at N = 100 000 with gate14's `sprt()`.
- **Tallies.** I re-tallied the 252 time-gate (G) cells in `f14_all.jsonl`.
- **Regexes.** I ran the §9.7 G7 Step regex, the §9.9 G9.7 he regex and the G2-h patterns, exactly as printed, in node.
- **Code.** I grepped src for every "First steps" / "צעדים ראשונים" string, the `RatingEvent` type, the event cap and the cited lines.
- All throwaway scripts are deleted.

---

## Blockers

### B1. The data that readiness is computed from is never defined: where trials are stored, what fields they carry, how they sync and how long they are kept (PM §3.2, §2.1, §10.1)

**What readiness needs, per trial (§3.2):**
- its exercise e (a topic level), because each e ∈ E(t) keeps "its own record (its own recency order, weights and running sums)";
- its guess rate g_a = 1/k;
- its weight v_a;
- whether it was two-choice, aided, `inRound: false`, or an answer inside a promotion round (all excluded);
- `ch` and `test`;
- the cold flag (H2 §1.4 `ev.cold`);
- `at`, because "the age a is the trial's rank by `at` after the sync merge".

**What exists:**
- `RatingEvent` (engine/rating.ts:42) has `id, skill, difficulty, correct, score, set, setN, fast, tags, at`. PM adds only `ch` and `test`; H2 adds `cold`.
- Nothing carries the exercise or topic level, the number of choices, a hint or aid flag, or a round-answer flag.
- `earLevel.ts` is listed in §2.1 with `earReadiness()`, but no store is named. SM §4.8's `ax:` row table has no trial row. §10.1 step 2 runs `earReadiness()` over a "legacy-event proxy" that has none of these fields.

**Loss.**
- `withEvents` keeps only the newest **3 000** rating events across all courses and folds the rest into the Elo base (storage/progress.ts:198, engine/stats.ts:182 `trimIntoBase`). A learner who also practises an instrument passes 3 000 events in weeks.
- §3.2 condition 4 needs "trials newer than that round" after cooldowns of 24, 48 or 96 days. The time-gate exceptions themselves take 31–86 days to reach readiness.
- Those trials silently disappear, and an Ear tier can become unready for reasons nothing in the spec names.
- **Running sums cannot replace the log either.** The recency weights are by rank after the merge, so two devices' sums cannot be merged without the trials themselves.

**Fix.**
1. Define `EarTrial = {id, area, t, ex /* topic:level */, at, k /* 0 = open */, s, v, cold, ch}`. Write it only for trials that count, so two-choice, aided, `inRound: false`, round and test answers are never written. The guard then becomes a type check.
2. Store it in `ax:ear:log:trial:<area>:<t>` rows: union by `id`, sorted by `at`.
3. Trim only:
   - trials older than the last failed or closed round at (area, t);
   - beyond the newest 100 per exercise, where r_a < 0.001. Keep per-exercise `n` and the distinct-day count as max-merged counters beside the log.
4. Shard as SM §4.8 does.
5. Add the row to §8 / SM §4.8.
6. Write the §10.1 legacy proxy explicitly: which events can be mapped to an exercise and a k, and that the rest are dropped.
7. Guards:
   - `pm-ear-trial-fields`: every readiness input comes from `EarTrial`;
   - `pm-ear-trial-survives-event-cap`: 3 500 instrument events after the Ear trials leave readiness unchanged.

### B2. The round-record merge can revoke a level, double a pass chance, and is blind to offline rounds on different days (PM §3.3 "The round record", "Offered", G8-i)

**(a) Merge-time reclassification contradicts "a level never falls" (P1, §3.1).** Device B, offline, takes a cold round and passes it. It shows the moment and writes the `LevelUp` with +100 XP (§6.11: "Written with the `LevelUp`"). At merge, one of two rules can then hit B's round:
- it lies inside A's warm window, so it is marked `warm` and "neither passes nor fails, its answers are discarded";
- or it was the later of two same-`localDay` first rounds, so it "counts as a retry", and its α 0.05 pass may not meet the retry thresholds (α 0.005, ¾ truncation).

Either the level stays from a discarded round, or it falls and the XP is lost. The merge order also makes `passed` beat `warm`, because status is ordered while `warm` is only or-ed. So the record says `passed` + `warm` with no rule for which wins.

**(b) A parallel resume doubles the pass chance.**
1. A round is abandoned on A and synced.
2. A and B both go offline and both resume it under the same id, with fresh items continuing the same LLR.
3. "passed > failed" with every field from the winner gives P(pass) = 1 − (1 − p)²: two attempts at one SPRT.

The table sentence "A round abandoned on one device and resumed on another counts as abandoned again" does not stop this. It is also ambiguous: is the cross-device resume itself a second abandon, and so a fail, or only its next exit?

**(c) Offline rounds on different days bypass the cooldown and the retry rule.**
- A fails on day 1, offline. B, offline on day 3, sees no failed record, so it starts a **first** round (α 0.05) inside A's 3-day cooldown and without fresh readiness.
- The cross-id rule covers only the same `localDay`.

**Fix.**
- **A decided pass stands** (P1). Warmth and retry reclassification apply only to rounds that did not pass: a warm fail is discarded, and a warm pass is kept.
- Alternatively, and the simpler buildable rule: **a round may start only on a device whose round log was synced after the last round start on any other device** (`roundLogSyncedAt`). Otherwise it starts as a retry with the retry thresholds, and the cooldown is read from the last synced state.
- **A resume is allowed only on the starting `deviceId`.** Another device starts a new round, a retry, and the abandoned record becomes `failed` at merge.
- Add G8-i fixtures:
  - (a) a warm pass is kept, with its XP once;
  - (b) a parallel resume on two devices merges to one outcome with no second chance;
  - (c) a day-3 offline round after a day-1 fail on the other device is a retry.

---

## Major

### M1. E(t) counts topics while §3.1 says "an exercise = one topic level". The time gate is measured only at |E| = 3 (PM §3.1, §3.2, §3.4 counts table, §3.3 time gate)

**The two counts disagree.** §3.1: "an Ear exercise = one topic level (as H2 counts exercises)". But the §3.4 count table counts topics:

| Tier | Table | Topic levels by §3.1 |
|---|---|---|
| Melody L1 | 2 | 4 (`basics-samediff` 1–3, `sight-read` 2) |
| Melody L3 | 2 | 3 |
| Melody L6 | 2 | 3 |
| Harmony L4 | 2 | 3 |
| Harmony L6 | 2 | 4 |
| Harmony L7 | 3 | **6** (`cadence-types` 4–5, `chorale-rn` 3–4, `modulation` 4–5) |
| Rhythm L2 | 2 | 3 |
| Rhythm L4 | 2 | 3 |

**Why it matters.** "Every e usable at n_e ≥ 6 on ≥ 2 days" multiplies with |E|. The harness runs E = 1–5, and its time-gate (G) cells use E = 3 only.

**My runs** (4-choice, 5 days a week, 10 a day, q 0.75, N = 6 000; spec claim: "holds (≤ 30 days)", P(90 d) 0.76–0.98):

| E | Mix / policy | Population median | P(promoted in 90 d) |
|---|---|---|---|
| 3 | pure / never quits | 18 | 0.89 |
| 6 | pure / never quits | 28 | 0.85 |
| 6 | pure / quits when losing | 30 | 0.81 |
| 6 | carry-over / quits when losing | **32** | 0.80 |
| 6 | half two-choice / never quits | **39** | **0.76** |
| 6 | half two-choice / quits when losing | **44** | **0.72** |
| 7 | pure / never quits | 29 | 0.83 |

So cells the spec says hold fail at the tier sizes the content tables imply.

**Fix:**
- State the unit: topic level, as §3.1 says, or topic.
- Recount §3.4 in that unit.
- Run the time-gate and learning-learner matrices at the largest real |E| (at least 6), or cap |E(t)| for readiness (for example, the round-eligible exercises of the tier's current unit) and say how.

### M2. Nothing guarantees that every e ∈ E(t) is ever practised. Readiness can stall for a learner who only follows Today (PM §3.2 condition 1; DA §3.6)

- v10 makes a tier ready only when **every** eligible exercise is usable.
- No rule in PM or DA serves the unusable ones. DA picks concepts by "oldest ready concept … then Path's order" (DA §3.6 :382), and calls Ear readiness "built from strengthen trials" (DA :413).
- A unit can close its ✓ on one exercise before another reaches n_e ≥ 6 on 2 days. That exercise then returns only through reviews.
- The harness gives every exercise an equal share every day (`SH: [1,1,1]`), which is the best case. Round 8's practised-subset cells show what happens otherwise: 0 % promoted, ever.

**Fix:**
- Add a PM-owned "readiness gap" rule that DA serves: when an area's highest near-ready tier has an unusable e, the Ear session's strengthen picks include e until it is usable.
- Add a harness cell with path-driven shares (a unit at a time) and a liveness gate: ≥ 90 % of q 0.75 learners promoted within 120 days.
- Add a DA fixture.

### M3. The harness counts every practice trial; the spec counts only the cold first 5 per skill or contrast per 8 h (PM §3.2 "Trials that count"; H2 §1.4; gate14)

- §3.2 counts "the cold first 5 trials of a skill / contrast after ≥ 8 h (H2 §1.4)". H2:141 says the same.
- gate14 adds all `pd` trials of a day (5, 10 or 20) to the record.
- "Contrast" is defined nowhere in PM. If it means the skill, a tier whose exercises share one skill (Melody's `intervals-all` levels, Harmony's `cadence-types` / `modulation`) gets at most 5 counted trials per 8 h. Then the "20 a day" cells behave like the 5-a-day cells, which are the accepted exceptions (31–86 days).

**Fix:**
- Define the contrast key (for example, item kind × answer pair) and its count per tier.
- Model the cap in the harness.
- Re-state the time gate.

### M4. §3.4's grouping rules contradict each other (PM §3.4)

- **Line 616:** "A tier with one eligible exercise is **not** grouped".
- **Line 619:** "If nothing is above a single-exercise tier, it groups downward". This contradicts line 616.
- **Improvisation (:711):** "Tier 1 and tier 2 group (2 exercises; passing gives L2). Tier 3 groups with tier 5". Each of those tiers has one eligible exercise.
- **Sight-reading L4 (:687):** "Single exercise: grouped with the next content tier". The same contradiction.
- **The ≥ ½-from-hi rule becomes vacuous.** Grouping now happens only when |E(lo)| = 0, so all of a group's eligible exercises sit at hi and the rule "≥ half the items from hi" (§3.3 Items, §3.4) always holds.
- **Missing counts.** The counts table has no Theory or Improvisation rows, though Ear-MAP-2 needs them.

**Fix:**
- Pick one rule.
  - **Either** v10's, in which case Improvisation offers L1, L2, L3 (and L5 only with tier-5 content) and Sight-reading L4 is offered alone (a content gap);
  - **or** an explicit "single-exercise tiers group upward" rule, re-measured.
- Delete line 619, or restate it.
- Delete "≥ half from hi".
- Add Theory and Improvisation rows to the counts table.

### M5. G7's English Step regex is still the old one (recurs: round 8 R4b) (PM §9.7)

The printed pattern is still `/\bsteps?\s*(?:\d+|⟨x⟩)(?=\s*(?:of\b|[·:—–/)]|$))/i`. The parenthesis then claims "the lookahead is `[·:—–/),.!?]`".

Run as printed, it returns false for the four positive fixtures "Step 2, then …", "Step 2. Play it again", "Step 3!" and "Step 3?". It returns true for "Step 1: …" and "Step 12 of 20".

The changelog (§0.11 R4) says this is fixed, so a builder has two patterns.

**Fix:** print `(?=\s*(?:of\b|[·:—–/),.!?]|$))` in the pattern itself.

### M6. A G8-i fixture contradicts the v10 offerable-day clock (PM §9.8 G8-i vs §3.3 Abandoned)

- **The fixture:** "a round left at LLR 1.2 after 5 items and reopened 8 days later does not pass: it is closed".
- **The rule (v10):** the close counts **offerable days**, and "days away from Ear are … not offerable".
- **The clash:** a learner away from Ear for 8 days has 0 offerable days. The round is still `abandoned`, not losing, so it resumes. The fixture fails a correct build.

**Fix:** "…after 7 Ear sessions on unblocked days, it is closed; after 8 calendar days away it resumes".

### M7. The round log is "never trimmed" in one row, but SM caps rows at 24 KB (PM §3.3 "The round record"; SM §4.8)

- `ax:ear:log:round` holds every round of every Ear area for life, with 15 fields each (about 250–300 B as JSON).
- SM §4.8 keeps every row ≤ 24 KB, and the server limit is 32 KB.
- **Honest learners:** 6 areas × 9 tiers × about 1.5 rounds ≈ 80 records ≈ 24 KB.
- **Gap learners:** about 6.7 rounds a year per tier; warm records add more.
- No shard rule exists, so the push fails and round data stops syncing.

**Fix:**
- Shard per area: `ax:ear:log:round:<area>`.
- Compact final records older than 365 days into a per-(area, tier) summary `{k, lastFailAt, lastPassAt}`, which is enough for the cooldown and the retry window.
- Add a size test.

### M8. "The first session of the day in any course opens with the round card" has no owner for its minutes (PM §3.3 Offered vs DA v15 rule 2a, §3.6)

- **PM:** a pending round "opens the day's first session in **any** course".
- **DA rule 2a:** the round is "Ear only", "the session's first block **on Ear**". DA :43 adds: "otherwise DA plans no minutes for it that session".

So in a piano session the round has:
- no block or F test;
- no reservation, and no review yield;
- no P/C clock;
- no rule for what happens to the piano plan.

**Fix (PM):** the round card in a non-Ear session is a one-tap hand-off into an Ear session, which DA plans as usual. Or relay a DA rule: the round as a cross-course first block, its minutes on the Ear area.

### M9. The A-H2-7 amendment text still states v9's rule (PM §13 A-H2-7)

- **A-H2-7 says:** "In short (v9): readiness per exercise (usable at n_e ≥ 6 on ≥ 2 days, **≥ 2 usable, the unweighted mean of their p̂**)".
- **§3.2 v10 says:** **every** e ∈ E(t) must be usable, the mean is over **all** of E(t), and `inRound: false` exercises are excluded.

H2 copies this block, and it carries the rule round 8 R2 rejected. It also re-uses round 8 m10's "≥ 2 usable" phrase.

**Fix:** rewrite the summary to v10 (every eligible exercise usable; mean over all of E(t); dictation excluded), or cut it to the reference alone.

---

## Minor

- **m1. `n_eff` overstates the information in a plain mean** (§3.2 condition 1).
  - The variance of the unweighted mean of E estimates is (1/E²) Σ Var_e, so its effective size is E² / Σ (1/n_e), not Σ n_e.
  - Example: n = (6, 6, 60) with Kish sizes (5.6, 5.6, 25). The spec gives n_eff = 36. The plain mean carries 22.7, so the posterior SD is understated by ×1.26.
  - The gate includes the effect, because gate14 uses the same formula, so the gate figures stand. But "P(q ≥ 0.70) ≥ 0.9" is not what is computed.
  - **Fix:** `n_eff = min(Σ n_e / deff, E² / Σ (1 / K_e))`, then re-run, or rename the threshold.
- **m2. Where the floor applies is ambiguous.** Condition 2 says "only the average p̂ is floored", but the per-exercise p̂_e are then averaged. gate14 floors each p̂_e before averaging (`np.clip(...)` per exercise), which biases a weak, little-practised exercise upward. State which.
- **m3. §3A.4 has two contradictory "The Ear level test" lines** (:799 "starts each area at its seeded t"; :801 "one rung below its seeded t's anchor rating"). Delete :799. PL §9.2 is canonical; it quotes the old wording as PM's.
- **m4. A pass at any tier resets the area's retry window** ("since that area's last pass").
  - After a fail at t + 2, a pass at t or t + 1 makes the next t + 2 round a first round at α 0.05 again. This is bounded by the number of lower tiers.
  - **Fix:** reset the window only on a pass at a tier ≥ the failed tier.
  - Also state whether `warm` records count for the retry window. They do not count for the cooldown.
- **m5. §8.10a misses sites.**
  - engine/badges.ts:441 `'g-first'`: "First steps on guitar" / "צעדים ראשונים בגיטרה".
  - content/mini/audit7.ts:99: "The drone in the first steps helped" / "בצעדים הראשונים". G2-k is case-insensitive, so it fails here.
  - G2-k's literal "צעדים ראשונים" misses the definite form "הצעדים הראשונים". Add it, or match `/צעדים\s+ה?ראשונים/`.
- **m6. The Ear "placed" copy promises confirmation by playing** (§6.2 "Placed: Level 3 · confirmed as you play", §6.15). This is wrong twice for Ear:
  - an Ear level comes only from a round;
  - PL §9.7 `pl-ear-copy` says Ear copy uses "answer" / "check", never "play".
  - **Fix:** add an Ear variant: "Placed: Level 3 · a short check confirms it" / "שיבוץ: רמה 3 · בדיקה קצרה תאשר".
- **m7. "בדרך" now carries two meanings.**
  - D2 makes "בדרך" the milestone word, while §6.6 uses "נפתחות בדרך" and G3's status pattern keys on "בדרך".
  - §6.5's "{n} stages closed" can render "0 stages closed", against the no-discouraging-zeros rule. Hide it at 0, as §6.2 does.
- **m8. Two figures are off.**
  - §3.3 says "a retry takes 24–28 items on average". That holds for q ≥ 0.7. At q 0.5 a 4-choice retry averages 17.0 items (my run).
  - §3.2 "Readiness and the round" still says "0–3.3 %" (v9). The v10 gate gives 0–3.1 %.
- **m9. G9.7's he arm misses multi-letter prefixes.** "שבדרגה", "מהדרגה" and "ובהדרגה" do not match. These are false negatives only. Allow `{0,3}` prefixes as G7's Hebrew level pattern does, and keep the מ-stairs and בהדרגה AL. The "הדרגתי" AL is unnecessary: the pattern never matches it.
- **m10. D8's seventh column is still empty for 7 locales.** es, pt, fr, it, ja, ko and zh list six words. G9.1's "Level ≠ grade word" check cannot run for them. Fill in a placeholder per locale, flagged for native review. Round 8 m11 is only partly fixed.
- **m11. The relay list is incomplete.**
  - It misses SPEC-LEVEL-TEST's **A-LT-B-2**: D18's 30-day window reads synced rows in BADGES (:1527), while LT and PL use durable `lastTestXpAt` (`pl-ear-window-past-100-rows`).
  - DA v15 still pins PM v9 (DA:23, "v10 in progress").
- **m12. "Warm-up evidence in that area" is undefined for multi-tagged Ear items.** Does a Melody item that tags a Harmony sub warm Harmony? State whether the primary skill counts or any tag ≥ 0.5 does.
- **m13. Citations and wording.**
  - path.ts:986 → `subEvidence` is at :987, and the `t.w >= 0.5` filter at :991.
  - In the time-gate exception list, "3 days a week at 5 or 10 a day (every mix)" overstates by one cell: 5-choice, 3 days a week, 10 a day, pure, never quits holds at 30 days. The count of 76 is right.

---

## Round 8 status

| Item | Status |
|---|---|
| R1 leftovers | **Fixed:** §8.10a, G2-k, the G2-h prose arm and the AiExplain target. Missed sites in m5 |
| R2 chosen subset | **Fixed in the rule** (every e ∈ E(t)). New: the counting unit and the time gate (M1); no rule serves every exercise (M2) |
| R3 round eligibility | **Fixed:** `inRound`, floor min(2, \|E\|), counts listed. Grouping text contradicts itself (M4) |
| R4a G9.7 he | **Fixed** for the stated fixtures (basics.ts:106 no match, rotationSheet.ts:295 match). Multi-prefix false negatives (m9) |
| R4b G7 Step | **Not fixed** (M5) |
| R4c G8-i α | **Fixed** |
| R5 round record | Id, total order and field source **fixed**. Reclassification, parallel resume and offline cross-day holes (B2); size (M7) |
| R6 cold rule, clocks, waits, carried checks | **Fixed in PM** and consistent with DA v15's pointers, except the any-course card (M8) |
| m1 pins | Fixed (TV v31.1 `14f81d07`, BADGES v13.2 `0f4e9fb0`, LT / PL `79191163`, DA v15 `95653a82` all verified) |
| m2, m4, m5, m6, m9, m12, m13 | Fixed |
| m3 time gate | Fixed (76 exceptions, 5 lose5 cells with no median: re-tallied from `f14_all.jsonl`); wording in m13 |
| m7 tiers | Keyed per area; the reset hole is in m4 |
| m8 check bias | Measured; I reproduce 0.16 % (spec 0.15 %) |
| m10 "≥ min(3, …)" | Gone from §3.2; its successor phrase survives in A-H2-7 (M9) |
| m11 grade column | Partly fixed (m10) |

## Gate spot-checks (gate14 as written, `RETRY=a0.005 RTF=0.75`)

| Cell | Spec | Mine (N) |
|---|---|---|
| gap 0.8, 4-choice, 5 days a week, 10 a day | 6.9 % ± 0.25 | 7.1 % ± 0.56 (8 000) |
| honest worst (3-choice, 7 days a week, 20 a day, carry-over) | 0.16 % | 0.10 % ± 0.07 |
| single exercise, honest | 3.3 % | 3.25 % |
| check bias | 0.15 % | 0.16 % |
| time gate, 4-choice, 5 days a week, 10 a day, E = 3 | median ≤ 30 | 18 days, P(90 d) 0.89 |
| learning learner | ≥ 92.9 % | 93.2 % |
| SPRT, first round, 4-choice, q 0.5 / 0.75 | 4.7 % / 69.4 % | 4.8 % / 69.2 % (100 000) |
| SPRT retry, 4-choice, q 0.5 / 0.75; open answers, q 0.8 | 0.2–0.4 % / 24–53 % / 42–77 % | 0.36 % / 31.5 % / 76.7 % |

**What the model implements:**
- readiness over every exercise (`usable.all`), Σ n ≥ 20 on ≥ 3 days, the Kish cap and the 0.9 posterior (with m1's n_eff and m2's floor);
- the item floor min(2, E);
- the first/retry α and the ¾ truncation;
- the growing cooldown with a fresh record;
- the cold rule as an iid day share;
- `inRound` implicitly, since only eligible exercises are modelled.

**What it does not model:**
- the 5-per-contrast cold cap (M3);
- practice during cooldown (round 8 found this immaterial);
- the 7-day offerable close;
- DA waits;
- group rounds;
- any |E| > 3 in the time gate (M1).
