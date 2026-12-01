# Review: SPEC-DAILY-ALLOCATION v4, round 4 (independent)

**Reviewed.** docs/SPEC-DAILY-ALLOCATION.md v4 (uncommitted, 983 lines), on `redesign-v2`. The spec pins code at 798fddaf; HEAD is now 32a49e36 (see minor 18). Read-only.

**Method.**
- **Rebuilt from the spec text first.** Before opening the writer's code, I wrote my own allocation and shaper from §3.1–§3.6 and §4.2: `scratchpad/r4/mine.mjs`, run by `r4/run.mjs`. Full path: `C:\Users\user\AppData\Local\Temp\claude\c436aed9916024df\7d95a6bd-c8e4-46b3-b5db-c36d5288cc2e\scratchpad\r4\`.
  - It covers the path line (2 min from F, charged to the step's axis, yielding to the next coverable step), the warm-up rotation that skips due axes, add-on precedence, the family dose, the classical Repertoire segment, the side host and rule 9.
  - It reproduces **all 15 worked days of §4.3** to the minute. The only differences: my first version lacked the 12-block cap (the 180-minute row), and I listed the add-on and family lines in a different order.
  - My own sweep of 649 440 cases (12 profiles, 22 lengths, 5 due counts, guide / choose, every axis as the path step, Touch and Time included, family, add-ons, mic) found Σ = T, no warm-up on a due axis, and Repertoire ≥ 4 whenever it is planned. It also found two things the writer's checks do not test: S2b and minor 1.
- **Then the writer's harness.** `da5/run5.mjs`, `ledger5.mjs` and `size5.mjs` re-run **byte-identical** to `out5.txt`, `outL.txt` and `outS.txt`: 360 360 cases with 0 errors; the 28-day runs; 32 seeds.
- **The ledger, stress-tested.** `r4/ledgerK.mjs` is a copy of `ledger5.mjs` with three switches:
  - `OMEGA`: per-axis active ÷ wall time of 0.70–0.95;
  - `DRIFT`: efficiency rising +0.3 over 84 days on half the axes;
  - `PURE`: the spec's pure-function ledger, with today's κ applied to the 42-day row.

  `r4/ledgerN.mjs` checks the N(a) divisor in weeks 1–4. `r4/cap.mjs` / `cap2.mjs` count the due checks that exceed A3's per-segment cap in run5's own 28-day model.
- **Cross-spec.** I read H2:47, :106–107, :128, :138–139, :142, :189, :226–231, :252, :891, :1212 and SM §6–§7. I spot-checked 28 code citations (minor 18).

## Verdict: **NOT CLEAN**

- **Round 3's ten issues are addressed in structure.** The path line, add-ons, Repertoire, the record write rule, the ±20 % promise, A3 precedence, the check pass and the latency copy are all in place, and the harness reproduces.
- **Four problems remain, three of them carried over from round 3:**
  - **The ledger is still in two units** when "active seconds" is per take, as §9.1 reads. κ cancels to first order, so it fixes nothing (S1). This is round-3 S4, not fixed in substance.
  - **Cold-check-first still has holes** (S2):
    - the warm-up is excluded by axis, not by exercise;
    - Voice below 20 min has no warm-up before its check pass;
    - the review block sits before the check pass.
  - **The A3 cap leaves due checks offered and unplayed:** 7–15 % on content axes at the preset length, near or above the 10 % gate. The 0.0–0.8 % skip share leaves them out (S3).
  - **The N(a) divisor:** r reaches 2.4 for a perfect follower in the first 4 weeks, and DA-LED-4's "so r halves too" is false (S4).
- **Two are new and undefined:**
  - what each non-segment line puts in C, which conflicts with SM §6.1 (S5);
  - the foreign-writer re-push double-counts, and day-level clock skew is unhandled (S6).

---

## Round-3 issues: status

| # | Status | Note |
|---|---|---|
| S1 path | **Resolved** | My rebuild agrees: 2 min from F, charged by `axisOfStep`, yields when not coverable; no host collisions. Residuals in minors 13 and 14. |
| S2 warm-up | **Partly** | Rotating, and skips due axes (0 in every run). But: the exclusion is by axis, not exercise; there is no Voice warm-up below 20 min; and the review block comes before the check pass (S2). |
| S3 add-ons, Repertoire | **Resolved** | Wait ≤ 2 d reproduced. Wording gaps: family vs a waiting add-on (minor 1); "at every length" (minor 4). |
| S4 units | **Not resolved in substance** | κ is eff ÷ **active**, and the harness sets active = planned minutes (ledger5.mjs:129). The gap round 3 named (briefs, count-ins, listening, feedback) is untouched (S1). |
| S5 promise | **Resolved under the harness's assumptions** | 0.1890 worst, binge ≤ 13 d, gated 1× min 1: all reproduced. It fails under S1. |
| S6 record | **Mostly** | Write rule, no-record days and settings-free N are in. Open: the N divisor (S4); which first fed take writes the record (minor 12); H2's "offered" trigger (S3). |
| S7 row | **Mostly** | Future-week clamp, 6 buckets, 3-char start and size are right. New: the re-push double-counts, and the clamp is by week only (S6). |
| S8 A3 | **Resolved, with a consequence** | Precedence and numbers are in, but the cap itself creates S3. Minor 5 corrects some measured ranges. |
| S9 early stops | **Resolved for early stops** | The check pass is first; 0.0–0.8 % reproduced. Capacity-capped checks are a separate leak (S3). |
| S10 latency | **Resolved** | "At least 8 weeks" / "לפחות 8 שבועות" in place; Q17 added (see Q17). |

**Round-3 minor notes.** Of the 22, 18 are folded as Appendix B says. Four are open or only partly folded:
- **6.** Touch's dose still has no minutes source and no place in the F precedence (minor 2).
- **16.** The new feeder words contain a mistranslation (minor 16).
- **17.** The height budget holds only if nothing else sits above the card (minor 17).
- **20.** DA-LED-4 still asserts the share and adds a false r claim (minor 7).

---

## Re-run numbers

| Claim | Re-run | Holds? |
|---|---|---|
| Sweep 360 360 cases, 0 errors; path line in 127 488 of 180 180 guide cases | identical | yes, for what `check()` tests. It does not model the check pass or "most owed first" order (minor 19). |
| Presets §5.1, all four columns | identical (run5 "presets") | yes |
| ±20 % steady at 32 seeds (worst 0.1890, median ≤ 0.137) | identical | under active = planned. **OMEGA: follower 0.25–0.27; with DRIFT + PURE: 0.28–0.30** (S1) |
| Binge back within ±20 % in ≤ 13 days | 12 / 9 / 12 / 13 / 12 / 12 / 11 / 12 | yes (DA-LED-2 says 14: minor 6) |
| Debt halves in exactly 10 days | 0.5000 | yes, an identity of λ = 0.5^(1/10) with C = 0 |
| r halves too (DA-LED-4) | N shrinks to 18/28 during the lapse, so r × ≈ 0.78 | **no** (S4) |
| Skip share 0.0–0.8 % | identical | only as modelled. Due checks over the A3 cap are dropped silently: 7.1–15.2 % on content axes, 23–45 % with channel axes (S3). |
| Cover row ≈ 13.9 KB jsonb at 3 devices, under 16 KB | 13 916 B estimated | yes (estimator, not `pg_column_size`; DA-SYNC-2 must measure it) |
| Family 2 a week | [2,2,2,2] | the harness asks every day until 2 are placed (run5.mjs:85), which is not the spec's "first two days" (minor 1) |
| A3 measured ranges | guard 88–100 % ✓; confirmations **50**–75 %; new **14–36** %; floor growth **0.2**–0.9 min/day | partly (minor 5) |

**Ledger stress runs** (`r4/ledgerK.mjs`, 32 seeds, worst follower / over / under):

| Switches | Piano 30 | Guitar 25 | Ear 20 |
|---|---|---|---|
| none (= ledger5) | 0.093 / 0.189 / 0.125 | 0.090 / 0.177 / 0.145 | 0.087 / 0.184 / 0.117 |
| PURE | 0.095 / 0.136 / 0.133 | 0.080 / 0.169 / 0.125 | 0.079 / 0.199 / 0.130 |
| OMEGA | **0.253** / **0.233** / **0.246** | **0.260** / **0.223** / **0.205** | **0.270** / **0.245** / **0.208** |
| DRIFT | 0.121 / 0.188 / 0.107 | 0.118 / 0.196 / 0.141 | 0.142 / **0.218** / 0.116 |
| OMEGA + DRIFT + PURE | **0.298** / **0.217** / **0.244** | **0.285** / **0.288** / **0.250** | **0.288** / **0.267** / **0.233** |

**The N divisor** (`r4/ledgerN.mjs`, the maximum |r| over all axes on days 3–27, worst seed):

| | Follower | Under |
|---|---|---|
| ÷ 4 (as built) | **2.38** | **2.53–2.62** |
| ÷ weeks covered | 0.25 | 0.38–0.43 |

---

## Substantive issues

### S1. The ledger is still in two units; κ cancels and fixes nothing

**Where:** §9.1 (lines 431–445), §5.2 (341), §11.2 cell `act10` (776), DA-LED-8 (860), Q12 (883).

**Problems.**

(a) **"Active seconds" is per take** ("Effective seconds of a take = min(active seconds, 2 × cost)", line 435). P is in planned wall minutes. The time between takes is in neither eff nor act, yet it is inside the segment's planned minutes:
- briefs (the A3 model itself assumes 15 s per segment, line 973);
- count-ins;
- listening to the prompt;
- reading feedback and the page;
- the overhead minutes.

κ = eff ÷ act therefore corrects only the 2 × cost clamp, not active ÷ wall. With a per-axis active ÷ wall of 0.70–0.95, a perfect follower is at 0.25–0.27, above the ±20 % promise, on every course (table above). The harness hides this by setting active = planned minutes (ledger5.mjs:129, `actD[x] = raw[x]`).

(b) **κ cancels to first order.**
- P = credit(m) · κ and C = credit(eff/κ) · κ ≈ credit(act) · κ, while N ∝ κ, so r = D / N is nearly independent of κ.
- So the ledger really compares active minutes with planned minutes, and idle time inside a take is credited in steady state. §9.1's sentence "An axis that runs idle … is not credited for the idle time" holds only relative to the learner's 28-day norm.
- The learner cannot game κ for benefit: it is capped at 1, it cancels, and the ledger feeds no reward.

(c) **Which κ for which day is undefined.**
- The spec says one κ(a) over the trailing 28 days, and a pure function of the rows. Read literally, today's κ applies to every day in the 6-week row.
- The harness instead accumulates D incrementally with each day's own κ (ledger5.mjs:101, :134–137), which is not a pure function of a 42-day row.
- With efficiency drifting as a learner gets faster, either reading biases the follower to 0.12–0.14, and Ear "over" to 0.218 (DRIFT).

**Fix.**
- Define **active = the segment's foreground wall time** (from `WorkoutRun.seg`, line 678, so briefs, count-ins and feedback are included; pauses over 60 s excluded), and the same for picks. Then κ absorbs the overhead.
- Or drop κ: P = credit(planned), C = credit(wall minutes of fed segments and fed picks), and keep the effective-seconds cap only as an idle guard (C ≤ credit(eff / 0.3)).
- State that the ledger is evaluated with **today's κ over the whole row** (the pure reading).
- State where the overhead minutes go (S5).
- Add DA-LED-8b: a follower with active ÷ wall of 0.70–0.95 and +0.3 efficiency drift has |balance| ≤ 0.12, computed by the pure evaluation.

### S2. Cold-check-first: three holes

**Where:** §4.2 rule 1 (254), rule 2 (255), rule 3 (256); §1 order (62); §7 cold check first (402); Appendix D A6 (959); H2:128, :138, :142.

**Problems.**

(a) **The warm-up is excluded by axis, but coldness is per exercise** (H2:128: "any item of the same exercise in any other key").
- Combos put secondary-axis cells on another axis's exercises: K1 (a Comping rung's Time cell), K4 (a Solo-piano rung's Touch cell), K5, G1 and B1.
- On a day with a due Time-cell check on a K1 comping rung, and no due Comping check, rule 1 may warm Comping with that same exercise. The Time check is then a warm-first skip, which is always a miss (H15, H2:189).
- Neither harness ever puts a due check on Touch or Time (run5.mjs:82 draws due checks only over non-carrier axes).

(b) **Voice below 20 min has no warm-up.**
- `warmMinutes(T)` is 0 under 20 (workout2.ts:298), and rule 1 takes min(warmMinutes, segment). SM §6.1 says the same: "vocal warm-up (≥ 20 min, mic)", SM:668.
- So at the Voice 3× pace (15 × 5) and 1× pace (10 × 3), the check pass is the first sounding work of the session. H2:142 forbids this: "never scheduled before ≥ 2–3 minutes of warm-up".
- My sweep: 24 480 Voice cases at T < 20 with no warm-up. The spec's "Voice always warms" (line 254) is false there.

(c) **The review block sits between the warm-up and the check pass** (rule 2 before rule 3; §1 line 62). §3.6 says a review key can be a `tech` step on an axis. If such a review sounds an exercise with a due cold check, it warms that check, and the claim that the check pass runs before any other sounding take (H2:138) fails. It also inverts H2:139's priority, under which a passed cell's review waits for the working cell's counting check.

**Fix.**
- (a) Exclude the warm-up from every **exercise** with a due check on any axis, secondary cells included. Add due Touch and Time cells to DA-WARM-1.
- (b) Give Voice a 2-minute `vocal` warm-up at every length (from the first segment, as now), or let Voice's check pass follow ≥ 2 min of non-due voice cells. Amend SM §6.1's "≥ 20 min" (Appendix C).
- (c) Either move the review block after the check pass, or state that it holds only non-sounding question reviews, and that a sounding review whose exercise has a due check joins the check pass behind that check.

### S3. A3's cap leaves due checks offered and unplayed; "offered" is not aligned with H2

**Where:** Appendix D A3 item 1 (962: "at most (takes − 1)"); §7 early stops (403); DA-OFFER-2 (853); H2:228–231.

**Problems.**

(a) **What happens to due checks beyond the cap is not stated.** H2:228 defines a due check as offered when it is in the area's planned session list for the day; unplayed offered checks count toward the 10 % gate.
- In run5's own model (1–3 checks on 55 % of axes a day), the checks above (takes − 1) are **7.1–15.2 % of content-axis due checks at the preset length** (piano 12.9, classical piano 15.2, guitar 12.8, bass 9.0, drums 8.0, voice 7.1–9.6). Counting By ear / Sight-reading, whose 2-min floor holds 1 take and so 0 checks, the range is 23–45 %. At 60 min it is 0–4 %.
- `run5.mjs:102` drops them silently, so the 0.0–0.8 % figure does not cover them. If they are offered, an honest daily follower crosses the 10 % gate on the most capped areas.

(b) **The skip share is pooled across axes** (run5.mjs:114–116). H2's share is per area over 30 days, and the check pass runs in deficit order, so the surplus axes' checks are last every day. Report the per-area maximum.

(c) **The triggers differ.**
- H2 "offered" starts when the learner **opens the app** (H2:228).
- DA's record starts at the **first fed take** (§9.2).

A learner who opens Today and leaves writes no record, so there is no debt, but every planned due check is offered and unplayed. At the daily pace that is every axis's checks.

**Fix.**
- An A7 amendment: a due check that does not fit its segment's cap is **not offered**. It waits, still due (as H2:139 does for the one-hour rule), neither a skip nor unplayed. Alternatively, the segment grows by 1 min from F for it (the guard-reserve rule), and only the rest wait.
- State the waiting checks' effect on guard and N1L latency, and add it to DA-MEAS-1.
- Align "offered" with the session: a due check is offered once the learner presses Start on a plan that contains it, not when Today renders. That is an H2 v21 edit; flag it to the H2 owner.
- Make DA-OFFER-2 per area, and include the capped checks.

### S4. N(a)'s divisor: early over-reaction and a false re-entry claim

**Where:** §9.2 N(a) (452), §9.4 re-entry (483), DA-LED-4 (858).

**Problems.**

(a) **"Trailing 28-day mean weekly P" is computed as Σ P over 28 days ÷ 4** (ledger5.mjs:88). In the first four weeks, the window holds 1–27 days of records, so N is 1/4 to 27/28 of its steady value and r is inflated up to 4 × 7 = 28-fold on day 1.
- Measured: a **perfect follower reaches |r| = 2.38** on days 3–27 (dividing by the weeks covered gives 0.25). The deficit factor saturates at 1.5 on noise in every new learner's first weeks.
- The §9.8 numbers start at day 28, so they do not show this.
- The cap's "normal minutes" has a 7-record warm-up (§3.1 line 124); N has none.

(b) **The lapse.** Over a 10-day lapse, the window loses 10 days of records, so N falls to about 18/28 of its value while D halves: r × ≈ 0.78, not 0.5. DA-LED-4's "(so r halves too, N being settings-free)" is false. The §9.4 re-entry figures (0.47–0.62) are measured with this N, so they stand. Only the parenthetical is wrong.

**Fix.**
- N(a) = Σ P(a) over the window ÷ (days covered by the window since the first record ÷ 7), with days covered ≥ 7.
- Or N = mean P per record day × the pace's planned days a week of a, from the records.
- Delete "so r halves too", or choose a definition that makes it true and test it.
- Add DA-LED-10: the follower's |r| ≤ 0.3 from day 3.

### S5. What C counts outside a segment is undefined (and conflicts with SM §6.1)

**Where:** §9.1–§9.2 (P "the path line's axis +2"); §3.4 combos and carriers (188–213); §3.3 Repertoire (179–182); §4.2 rules 1, 2, 5, 6; SM §6.1 (SM:658–668), SM §7.

**Problem.** P is defined per axis from the record (segments, the path line's +2, presumably the family's 4). The spec does not say which axis, if any, receives C from:
- **the warm-up.**
  - Rubato takes are untimed; is a rubato take a `passLog` take of its axis?
  - Voice's `vocal` block is SOVT, not a Range or Pitch take, yet the rotation charges it to Range or **Pitch** (line 254), while SM:668 says it "counts to Range".
  - If the warm-up minutes are in P and its takes are not in C, the warm-up axis carries a phantom 2–8 min of debt a day.
- **add-ons.** If licks / Encore takes count C on Improvisation while P has no add-on line, Improvisation shows surplus on every add-on day, and the deficit factor moves minutes away from it.
- **combos and carriers.** Does a K1 comping take's time count on Comping only, or on Time too? Does K2's lens take count on Technique or Touch? K3's 1-min carrier: whose P is it in?
- **the review block, the overhead and the "non-axis review line"** (§3.6): are they in neither P nor C, or in P pro rata?
- **classical Repertoire** "feeds Time" (line 181), but SM §6.1's Time row lists the only takes that feed Time, and Piece-coach runs are not among them. SM §7 says Repertoire feeds "Momentum and goals; never rank". Appendix C's C10 does not edit SM §6.1.

**Fix.**
- Add an attribution table, one row per line kind: segment, warm-up, check pass, path line, family, Touch dose, add-on, carrier, combo secondary, review, overhead. Give the P axis and the C axis of each, identical by construction.
- Then add C11 to Appendix C: either SM §6.1 Time gains Piece-coach runs, or §3.3 drops "They feed Time".
- Align the Voice warm-up's axis with SM:668, or amend SM.

### S6. The cover row: the re-push double-counts, and clock skew within a week is unhandled

**Where:** §11.2 device id and writers (779–782), merge (784–790), §9.2 determinism (467).

**Problems.**

(a) **"Takes a new id and re-pushes its cells under it."** Cells are grow-only and max-merged per device id, so the old id's cells stay.
- A cloned or restored device re-pushes its whole local log, which includes the pre-fork takes already under the old id, so every pre-fork take is counted twice.
- That inflates C, the 10-active-minute sum (§5.2) and κ's inputs.

(b) **False positives.** The test "pulled cell > own local log" also fires when the local log no longer holds the takes: retention shorter than the 6-week row, or a partial eviction (Safari's 7-day script-storage eviction for a non-installed PWA can drop IndexedDB). Each false fire mints a new id and double-counts again.

(c) **Clock skew below one week.**
- The clamp ignores only buckets more than one week ahead of server time.
- A device clock 1–6 days fast writes cells and a **record** into a future day, and §9.2 then runs every device's ledger to max(today, newest record). That decays D early and adds a P day with no C (phantom debt), until real time catches up.
- A clock a few minutes off also decides "earliest record wins".

**Fix.**
- (a) Under the new id, push only takes **not already pushed** under the old id. The local log marks each take with the id it was pushed under; a restored or cloned log keeps those marks, so only post-fork takes move.
- (b) Keep the local take log ≥ 6 weeks, in the same IndexedDB database as the device id, so they are evicted together. Only fire the check when the log covers the cell's day.
- (c) Stamp days against server time when online. Hold any record or cell dated after the server's today (in `dayZone`) locally until that day. Have the "max(today, newest record)" rule apply only to the westward `dayZone` case.
- Add all three to DA-SYNC-1.

---

## Minor notes

1. **Family vs a waiting add-on.**
   - Rule 6 says "the first two practice days of the week with F ≥ 4 (after the path line)" (259), but rule 5 places a waiting add-on before the family dose (258).
   - In my rebuild, a waiting add-on takes the family's slot at the preset length in 8 configurations (piano jazz / classical 30, guitar 25 / 30).
   - The harness re-asks for the family every day until 2 are placed (run5.mjs:85), which is a carry within the week.
   - Write: "the first two practice days on which F ≥ 4 after the path line and any waiting add-on".
2. **Touch's primary dose** (3 min, "the same rule inside keys", 259) still has no minutes source and no place in §3.1's F order (round-3 minor 6). It is not in either harness.
3. **Classical piano warm-up order.** The harness uses Harmony → Solo → Comping (shape5.mjs:12); the spec says Harmony → Comping → Solo piano (254).
4. **"Its own repertoire block at every length"** (§0 line 41). At 10 min, classical piano floors (20) do not fit, and the rotation decides. Say "on every day Repertoire is planned", and give Repertoire's weekly count at 3× and 1×.
5. **A3 measured ranges** (977–980), from run5's own output:
   - confirmations: classical piano 77 / 155 = **50 %** (the spec says 55–75 %);
   - new items: voice 34–36 % (the spec says 14–34 %);
   - floor growth: voice jazz / classical **0.2 min a day** (the spec says 0.6–0.9).
6. **DA-LED-2 says "within 14 days"** (857); §1, §9.8 and Q14 say 13.
7. **DA-LED-4** still asserts "the share back within ±0.15 ≤ 3 days" (round-3 minor 20 asked for r) and contains the false "r halves too" (S4).
8. **Q17's halved latencies fall below the day floor.** N1L needs ≥ 8 offered days. At 1× that is 8 weeks, so "6–12 weeks" should be **8–12**; at 3× it is ≈ 2.7 weeks, so "2–4 weeks" should be **≈ 3–4**.
9. **§0 S8** says the floor grows from F "only for the guard reserve" (46). Q17 adds a second +1 min. Update it if Q17 is approved.
10. **Record tie-break.** Two records with the same start minute: say "the lexicographically smallest record string". size5.mjs does this (it compares whole strings); the spec says only "earliest start minute" (788).
11. **§9.2 lists "the coverable set" as part of the record** (458), but the §11.2 encoding has no field for it. Drop it, or say that it is implicit (P = 0).
12. **"The first fed take of the day"** (456) should read "the first fed take of a generated allocated plan". A focus or "Something else" take that comes first must not write the record (§9.2's no-record days).
13. **A path-line-only day at sub-daily paces.** The path step's axis may not be in today's rotation. Say whether its 2 min count toward that axis's weekly count. They should not, being under the floor.
14. **`axisOfStep` for Ear `lesson` / `topic` steps in an instrument course** (230) names an Ear-course axis that the instrument ledger does not have. Route them to the non-axis review line, as reviews already are.
15. **Skip share per area.** See S3(b).
16. **Hebrew and copy.**
    - Feeder word `free` (726): "בזמן חופשי" means leisure time. The musical sense is free tempo, so use **"בקצב חופשי"**. The English "in free time" is ambiguous too: use "in free tempo".
    - Custom is "קצב: אישי" in the pill (588) but "מותאם אישית" in the sheet (640). Pick one.
    - "הבא לעבודה: {axis}" (712) reads awkwardly. Use "הבא בתור: {axis}" or "כדאי לעבוד על: {axis}".
    - "קודם בדיקות: {n} קצרות" (667) needs a "checks" row in the plural table (1 "בדיקה אחת", 2 "שתי בדיקות", n "{n} בדיקות"). The "Checks due" reason (626) needs it too.
    - §10.0's "{T} min of practice" (703) uses {T}, the plan length, for active minutes. Rename it {a}.
    - "Covered so far: {axes}" (669) has no state for an empty list, for example after an unfed first block. Give it one, per DA-ZERO-1.
    - The rest of the Hebrew is complete and gender-free. Plural address is used throughout. Verbs agree with Hebrew nouns ("אימון … נספר", "תיקון … לוקח") or are gender-neutral ("{axis} עולה").
17. **Height budget** (733–735). 630 ≤ 720 is right for the card plus the top bar and nav, but only if nothing else on Today sits above PlanCard, and before iOS safe-area insets in standalone mode. Add a test id: a 320 × 720 screenshot in both locales, with Start fully visible and the two-line status state.
18. **Citations.**
    - Of the 28 I checked, 27 match at HEAD (32a49e36).
    - The 28th, TaskBrief.tsx `useBriefGate`, matches at 798fddaf (:63), where the spec pins it, but HEAD has moved it to :123. Re-pin at build time.
    - workout2.ts:234 is `suggestRest`, which calls `withLicks` (:235, defined at :264); the range 234–275 is fine.
19. **Harness gaps** (not errors in the spec, but DA-SHAPE-2 must close them):
    - `shape5` does not model the check pass or "most owed first": main segments run in course order (shape5.mjs:114).
    - Its family block sets `rem.time` negative (:101), so its hosting check never compares the family's 4 min with the allocation.
    - The path line's fallback is a fixed `stepAlt: 'harmony'`, not "the next open coverable step".

---

## Q17: 2 placed-tier cells during an open N1L count

- **Sound in direction.** N1L's binding constraint is the attempt count (24), not the day count (8), so 2 cold attempts a day at `placedTier` cut the latency toward the 8-day floor. But the floor binds: 8–12 days daily, ≈ 3–4 weeks at 3×, 8–12 weeks at 1× (minor 8).
- **Bias risks.**
  1. **Distinct exercises.** H2:139 allows one cold take per exercise per hour, so the 2 cells must be of different exercises. In thin tiers (1–3 exercises) the second is often impossible, or warm-only and not counted, so the gain is smaller than stated.
  2. **Selection must be performance-blind.** If `need(item)` picks the weakest cells at `placedTier`, the clean share is biased down and correctly placed learners get false drops. Choose by a date-salted hash, rotating across all `placedTier` cells, working and passed, in the proportion N1L already counts.
  3. **Within-day correlation.** At 2 attempts a day the 24 attempts span fewer days. With ρ_d = 0.15 (H2 §9.1), n_eff falls from ≈ 23 to ≈ 21, which raises the false-correction rate (1 / 2400 in v20, H2:1212) by an unmeasured amount.
  4. **Capacity.** A 3-min floor holds about 3 content takes. With 2 probes, A3 item 1's cap (takes − 1 = 2) is used up, so the guard reserve and new items wait. That is why the "+1 min from F" is needed; say it is not from a floor.
- **Checkable without `measure-v20`:**
  - the latency arithmetic (attempts a day vs the day floor);
  - the capacity and precedence in the DA harness;
  - the count of tiers with ≥ 2 distinct exercises at each `placedTier` (a catalogue query).
- **Not checkable without v20:**
  - the false-correction rate of correctly placed learners;
  - the honest learner's final rank;
  - H10 / H20.

  These depend on v20's day and cell random-effect model. So: adopt only after DA-MEAS-1 runs it, with the performance-blind selection written in.

## Owner questions: reviewer's view

| # | View |
|---|---|
| Q1 | Agree: every skill daily at 30, with the path line on every day with F ≥ 2 (reproduced 28 / 28). Note that the path now moves about 1 step a day (2 min; `STEP_MIN` 1.5), against about 6 min (20 %) today. Tell the owner that path progress slows by roughly 3×. |
| Q2 | Agree, once the re-push no longer double-counts (S6a) and "active" is defined (S1). |
| Q3 | Agree; the "Why?" copy is right. |
| Q4 | Agree. The 2-min channel floor holds no due check under A3 item 1 (S3). |
| Q5 | Agree; the rounding is stated. |
| Q6 | Agree. |
| Q7 | Agree. |
| Q8 | Agree. |
| Q9 | Agree: wait ≤ 2 d reproduced. Fix the family wording (minor 1). |
| Q10 | Agree. Repertoire now has a host. |
| Q11 | Agree. |
| Q12 | Agree with the constants, except κ. As written it cancels and does not solve the unit problem; define active as segment wall time, or drop κ (S1). |
| Q13 | Agree. |
| Q14 | Agree with ±20 %, but it holds only once S1 is fixed. Re-measure with the OMEGA and DRIFT cases. |
| Q15 | Agree. |
| Q16 | Agree with the scope and the locale week start. Add the server-time day stamp (S6c). |
| Q17 | Conditionally agree (above). Correct the halved figures to the day floor, require performance-blind selection of distinct exercises, and adopt only after v20 measures it. |

**Next round should see:**
- "active" defined as segment wall time (or κ dropped), plus the OMEGA / DRIFT / PURE ledger cases;
- the warm-up excluded by exercise, a Voice warm-up at every length, and the review block's place relative to the check pass;
- the fate of capped due checks (not offered, or grown from F), a per-area skip share, and the "offered" trigger;
- the N divisor fixed and DA-LED-4 corrected;
- a P / C attribution table and the SM §6.1 edit;
- the re-push of only post-fork takes, the log retention, and the day-level clock clamp;
- the 19 minor notes.
