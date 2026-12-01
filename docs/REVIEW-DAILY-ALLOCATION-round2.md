# Review: SPEC-DAILY-ALLOCATION v2, round 2 (independent)

**Reviewed.** docs/SPEC-DAILY-ALLOCATION.md v2 (uncommitted, 903 lines), on `redesign-v2` at 798fddaf. Read-only.

**Method.**
- I checked S1–S13 and the 22 minor notes of round 1 against v2.
- **New harness on the real shaper.** `scratchpad/da3/tests/da3.test.ts` (full path: `C:\Users\user\AppData\Local\Temp\claude\c436aed9916024df\7d95a6bd-c8e4-46b3-b5db-c36d5288cc2e\scratchpad\da3\tests\da3.test.ts`).
  - It holds a verbatim copy of `shapeCore` and of the block construction in `suggestInstrument` / `suggestEar`. `shapeCore` is not exported, so a copy is the only way to inject weights.
  - **Fidelity check.** With the default weights, the copy equals the real `suggestWorkout` in all 198 cases: 6 courses × 11 lengths (10–120) × 0 / 3 / 9 reviews due.
  - It then applies the v2 rules: floors, overhead, the carrier minute, path +1, the edge share, the base split, and the §4 hosting rules (rubato = warm-up, review block, path = the path segment, improv = the Improvisation segment from 4, keys = the rest). The hosted minutes go in as the weights, and the harness compares what the real shaper returns with what §4 intends.
  - It runs 28-day daily-pace runs with reviews on 4 of 7 days, plus ledger and row-size checks.
  - Output: `scratchpad/da3/out.txt`. Run with `npx vitest run --silent=false --dir <da3>` from the repo root.
- I re-read the writer's da2 output (`da2/out2.txt`) for §9.8.
- Two read-only helpers:
  - a cross-spec check against SPEC-SKILL-MAP v7, SPEC-SCALE-SWITCHING v2, SPEC-HOLISTIC-2 v20, SPEC-PRACTICE-SESSION and SPEC-SPIRAL-PRACTICE;
  - a source check of all 17 citations in §2 (Evans PDF, Aebersold PDF and Berklee transcript read in full; the rest through publisher, PMC or PubMed records).

## Verdict: **NOT CLEAN**

- Round 1's arithmetic issues are fixed:
  - S4, S5, S7 and S13 are resolved;
  - the preset minutes in §5.1 reproduce (they are conservative);
  - the §9.8 ledger numbers reproduce exactly from the writer's model.
- **§4's central premise is false.** "`shapeCore` unchanged … its output equals them" does not hold. On the real shaper, the path block is lost on most review days at 21–30 min. It never exists at ≤ 10 min. It is merged away for channel-axis path steps. From 45 min the shaper redistributes the segment minutes. Two of the five §6.1 worked days cannot be produced (S1).
- **The §9 ledger does not do what §9.4 / §9.6 say:**
  - with a constant target share it builds permanent debt on input-gated and supply-gated axes;
  - "debt decay" does not happen during a lapse;
  - "pure over the coverage rows" needs inputs the row does not hold (S2, S3).
- **The cover row breaks the 24 KB / 32 KB caps** at 2–3 devices (S4).
- **Several cross-spec conflicts are new or still open:**
  - v2 rests on SKILL-MAP v6 and HOLISTIC-2 v19, which are superseded;
  - `measure-v19` is not the current harness;
  - the H rota and `per.H` = 3 are not in SKILL-MAP v7;
  - written CH rungs are said to count for rank;
  - the HOLISTIC-2 quotas and skip gate collide with replacing `SHARES` and with "Something else" (S5–S9).

---

## Round-1 issues: status

| # | Status | Note |
|---|---|---|
| S1 path | **Partly** | `axisOfStep` is defined (§3.6). The hosting fails on the real shaper (new S1). |
| S2 Ear / Voice | **Partly** | `SHARES` is replaced. This now conflicts with the HOLISTIC-2 §5 quotas (S7). Voice at 20 loses the path on review days, and Ear ≥ 30 loses the review block (S1). |
| S3 warm-up, Improvisation host | **Partly** | One warm-up rule ✓, the Improvisation host by T ✓. The worked days are not "from the model": rows 2 and 5 are impossible (S1). |
| S4 10 × 7 | Resolved | |
| S5 reviews | Resolved | The arithmetic reproduces. "Up to 12 due" is needlessly narrow (minor 3). |
| S6 dependencies | **Partly** | Phase 0 is listed and the honesty lines are in §12. "Without F rungs, 20 × 5" fails on review days (S1d). |
| S7 Technique combos | Resolved | Matches SM §4.3 / SM-TECH-2. SM's rule needs scoping to Technique (minor 14). |
| S8 H rota | **Open** | Neither the rota nor `per.H` = 3 is in SM v7 (S8). |
| S9 channel supply | Mostly | GEN ids ✓, ≤ 2 sight items ✓, working-tier ear dose ✓. The pass-time table conflicts with SM:618 (minor 9). |
| S10 storage | **Partly** | The per-device grow-only design is right. The size claim is false (S4). The row is not registered in SM §4.8. Trim and resurrection, and the UTC `dow` in keyIndex, are open (S4, minor 12). |
| S11 block K | Mostly | The rotation-slot row fits SS D7. The "K has an open rung" gate is missing and the phase ids are wrong (minor 17). |
| S12 offered checks | **Partly** | "Not offered" is stated ✓. DA-MEAS-1 names a stale script. Nothing covers N1L timing at sub-daily paces, the guard-reserve change, or "Something else" against the skip gate (S6, S9). |
| S13 tilt | Resolved | |

**Round-1 minor notes.**
- Resolved: 1–6, 8–21, and the "unverified" removal in 22.
- **Minor 7 is only half fixed.** Wiseheart's final test was 5 min after learning, not 15 (§2.2 line 101).
- Minor 14: the "opens later" sheet rows still have no strings. `opens-later` appears only in §3.1.

---

## Re-run numbers (real shaper)

### Daily-from (arithmetic, unchanged by the shaper)

The §5.1 numbers reproduce: piano 30, guitar 25 (30 with Chord-melody), bass 25, drums 25, voice jazz 25, voice pop 20, ear 20.

They are **conservative**:
- `reviewMinutes` is capped at round(0.2 T). So at 30 min the review block is ≤ 6 minutes for *any* number due, and piano needs 19 + 2 + 1 + 6 = 28.
- Piano fits 25 with ≤ 3 due.

### What the real shaper returns for §4's hosted weights

| Case | §4 intends | Real `shapeCore` | Cause |
|---|---|---|---|
| Piano 30, 9 due (§6.1 row 2) | rubato 3 · review 4 · path 4 · keys 12 · improv 7 | rubato 3 · review 4 · keys 15 · improv 8 | `blockRange(30)` = [3, 4]: 2 fixed blocks leave 2 content slots (workout2.ts:323) |
| Piano 10, 1× (§6.1 row 5) | path 4 · keys 6 | keys 10 | `slots = 1` for T ≤ 10 (workout2.ts:323) |
| Piano 20, 3 due | rubato 2 · review 2 · path 4 · keys 8 · improv 4 | rubato 2 · review 2 · keys 16 | `hi` = 3 − 2 fixed blocks = 1 slot |
| Drums 25, 3 due, path = Fills | path 4 · keys 12 · grooves 4 | path 5 · keys 15 | 2 slots; the 4 / 4 tie goes to path (lower `pos`) |
| Piano 30, path step on By ear / Sight-reading | path 3 | merged into keys | 2 + 1 = 3 < `minInstrument` 4 (workout2.ts:338) |
| Piano 60, no review | path 6 · keys 38 · improv 10 | path 9 · keys 15 + 14 · improv 16 | The `tune` and `game` candidates take 2 of 5 slots, so the second `keys` half is dropped; its weight spreads to path / improv (× 1.5) |
| Ear 30, 3 due | review 2 · path 4 · strengthen 24 | path 6 · strengthen 12 + 12 | Review is a weighted candidate from 30; 2 < `minEar` 3, so it is merged away |
| Voice pop 20, 3 due | vocal 2 · review 2 · path 3 · strengthen 13 | vocal 2 · review 2 · strengthen 16 | 1 content slot |

**28-day daily-pace runs** (path step's axis moving through the course; reviews on 4 of 7 days):

| Course, T | Path block present | Other |
|---|---|---|
| Piano 30 | **8 / 28** days | improv kept |
| Guitar 25 / 30 | 17 / 28 · 11 / 28 | |
| Bass 25 / 30 | 17 / 28 · 12 / 28 | |
| Drums 25 / 30 | 20 / 28 · 12 / 28 | Grooves block lost 8 / 28 at 25 (3 due) |
| Voice jazz 25 | 28 / 28 | |
| Voice pop 20 / 30 | 12 / 28 · 12 / 28 | |
| Ear 20 | 28 / 28 | review block lost on 3-due days at 30 and 60 |
| Any instrument, 60 | 28 / 28 | segment minutes changed on 13–28 of 28 days |

**What survives.** Axis *coverage* mostly survives, because the keys / strengthen block absorbs the lost minutes. *Path progress* and the block-level hosting do not.

**Existing behaviour.** Today the path is also absent on review days at 30 (same slot rule). So this is not a regression, but v2's claims about it are false.

### Ledger (writer's model, re-read)

- §9.8 reproduces row by row from `da2/out2.txt` (H = 10, κ = 1, deficit order).
- The 60-min rows (binge 3 days, max segment 1.50) depend on minutes the real shaper does not keep (above).
- At sub-daily paces the model gives steady |dev| 0.17–0.27 and skip-practiser gaps of 12 practice days. Ear at 20 has skip-practisers within ±20 % only after 41 days, and never within ±15 %.

---

## Substantive issues

### S1. §4's hosting does not survive the real `shapeCore`

- **Where:** §4 row 1 (line 267: "Unchanged … its output equals them"); §0 S1 (line 39); §3.6 (lines 251–254: path "≥ 4"); §6.1 rows 2 and 5 (lines 375, 378); §5.1 line 296 ("without them, 20 × 5"); §9.8 60-min rows; DA-SHAPE-1.
- **Problem.** `shapeCore` also does the following, independent of weights:
  - caps the content blocks at `blockRange(T)[1]` minus the fixed blocks (and at 1 for T ≤ 10);
  - merges any block under `minB`;
  - adds the `ending`, `tune` and `game` candidates;
  - splits `keys` from 45.

  The table above shows the effects:

  - (a) On review days at 21–30 min only two content blocks exist. The path block is lost: on piano 30 it is present on 8 of 28 days. Improv vs path ties at 25 go to the path.
  - (b) At ≤ 10 min no path block is possible.
  - (c) A path step on a 2-min-floor axis (playback → By ear, rush-note → Sight-reading) gives a 3-min block, which is merged.
  - (d) At 20 min with reviews there is no improv block. So "piano without F rungs → 20 × 5" cannot feed Improvisation on review days: with reviews on Mon / Wed / Fri, a 5-day learner gets 2 improv days a week.
  - (e) From 45 / 60 min the shaper moves minutes between blocks (path and improv ≈ × 1.5).
  - (f) In Ear / Voice from 30, a 2-min review block is merged away. The ending game's weight under the allocation is undefined.
- **Fix.** Pick one approach and state it.
  - **(i) Recommended.** For generated allocation plans, bypass the slot logic: a new `shapeSegments` that emits one block per host exactly as allocated. Keep `shapeCore` for templates and the non-allocated paths. Drop `tune` / `game` / `tech2` for allocated plans, or give them segments.
  - **(ii) Keep `shapeCore` and define the fallbacks:**
    - a path step without a block waits;
    - a path step on a 2-min axis is hosted in keys;
    - an improv segment without a block needs the F rungs.

    Then publish the real path-days per week (piano 30: about 2 a week) and correct §5.1 line 296 and the 60-min promise.
  - Either way:
    - regenerate §6.1 from the harness on the real shaper;
    - add DA-SHAPE-2: the shaper's output equals the hosted minutes, at 10–120 × reviews 0 / 3 / 9 × guide / choose;
    - say whether path progress (not only axis coverage) is promised daily.

### S2. The ledger's constant target share contradicts "no supply / no input → target 0, no debt"

- **Where:** §9.2 (lines 436–439: `dev = L / (s × ΣL) − 1`, a single `s(a)`); §9.4 "No supply" (line 479); §9.6 Novelty supply and Input changes (lines 502, 506); §9.1 (`projectWeek` × 2).
- **Problem.**
  - With one `s(a)`, a day on which an axis is not coverable still counts against it. Examples: Touch without MIDI, guitar Sight-reading dry from day 1 (§11.3), voice without the mic, a classical-gated Improvisation.
  - Harness: a Touch-like axis available 4 of 7 days, fed fully whenever available, settles at **dev −0.22 … −0.32 for ever**. The deficit factor then sits at 1.5 on it, and the zoom-out says "less Touch than planned" every week.
  - A per-day target ledger gives exactly 0: `P(a) = Σ 0.5^((day−k)/H) × planned(a, k)` and `dev = (L(a)/ΣL) / (P(a)/ΣP) − 1`.
  - Also, `projectWeek` runs on *today's* input and supply, so the target itself flips with today's input.
- **Fix.**
  - Define the target as that decayed sum of each day's zero-deficit plan, computed on *that day's* coverable set. A day with no plan (skipped) adds to neither side.
  - Store the day's coverable axes (and pace / length / tilt version) in the row, so the target can be rebuilt (S3).
  - Add DA-LED-7: an input-gated axis fed on every available day keeps |dev| ≤ 0.05.

### S3. "Pure over the coverage rows" and "debt decays" are not true as written

- **Where:** §0 Rebalancing, §1 line 73, §9.2 (lines 441–443), §9.4 "Debt decay" (line 477), DA-LED-4, DA-LED-5.
- **Problems.**
  - (a) **Debt decay.** `dev` is a ratio, and uniform decay leaves ratios unchanged. Harness: share 0.333 before a 14-day lapse, 0.333 after. Debt does not "halve every 10 days" while nothing is played. It shrinks only as new, balanced practice dilutes it. The "lapse: 0 days" column in §9.8 is true by construction and tests nothing.
  - (b) **Purity.** `dev` depends on more than the rows:
    - `s(a)`, from pace, length, tilt, lag / edge (ranks), input and supply;
    - the take cost (median per take over 30 days, from logs that keep only the newest 200 takes, SM:559);
    - "today", the reading device's local date.

    Two devices with different settings, ranks or time zones compute different ledgers from identical rows, so DA-LED-5 cannot pass as stated.
- **Fixes.**
  - Rewrite the decay row: an unpaid deficit fades only as new practice accrues, and it is frozen during a lapse. Then justify the re-entry rule ("read but not acted on that day") on that basis.
  - Make the ledger pure over (rows + the per-day plan record of S2).
  - Derive the take cost from the row itself (`ms / takes` per day) or store `effMs` only (already in the row) and drop the 30-day median.
  - DA-LED-5: identical given the same rows *and the same evaluation day*.

### S4. The cover row breaks the size caps; merge corner cases

- **Where:** §11.2 (lines 743–761).
- **Problems.**
  - (a) **Size.** In plain JSON with UUID device ids and the 4-number cell, 9 axes × 35 days measures **15.2 KB at 1 device, 29.9 KB at 2 and 44.5 KB at 3** (harness). That is over the SM §4.8 per-row cap of 24 KB (SM:563) and the server's 32 KB (SM:553). "Well under 24 KB" is false.
  - (b) **The row is not in SM §4.8.** The row table (SM:555–559) and `mergeAxisRow` do not know `ax:<course>:cover`.
  - (c) **Trim versus max-merge.** "Trimmed on write" is not monotone: a stale device's push re-adds trimmed days. It is harmless for reads, but it defeats the size bound unless the merge also drops days outside the window.
  - (d) **Device id.** A device id copied by a backup / restore would make two devices share one grow-only cell (max loses counts). Each new install is a new id (fine).
  - (e) **Time zones.** The local day is per device, but `keyIndex` still decides the H rota day and `daysLeft` in UTC (`getUTCDay`, keyIndex.ts:853, besides `weekOf` :191). §11.2 mentions only `weekOf`. For UTC+2 users, the rota and the allocation disagree from 00:00 to 02:00 local time on every day.
  - (f) **DST and midnight.** `localWeekOf` must step by calendar date, not by 7 × 86 400 000 ms. A session that crosses midnight splits across two days, which resets the diminishing-returns credit.
- **Fixes.**
  - Use a compact encoding: device index into a per-row device table, axis index, ms in seconds, `lastAt` as minutes from local midnight. Or shard by week (`ax:<course>:cover:<monday>`).
  - Add the row and its merge (max per day / device / axis cell, drop days < window) to SM §4.8 and SM-PASS-2.
  - Extend DA-SYNC-1: a 3-device encoded-size test, a stale push after a trim, a midnight-crossing session, a DST week, and a UTC+2 rota day.
  - Move keyIndex.ts:853 to the local day in the same phase as `weekOf`.

### S5. The basis is superseded (SKILL-MAP v6 → v7, HOLISTIC-2 v19 → v20)

- **Where:** lines 23, 25, 50, 339, 794, 852 (`measure-v19`).
- **Problem.**
  - `measure-v20` exists (package.json:32, scripts/measure-v20.ts). HOLISTIC-2 v20 makes MEASURE-V20 the source of every number, with N1L as the default (H21), the opening rule, and the H20 targets.
  - SM v7 §6 (SM:646–704) still quotes DA **v1** numbers: daily-from 25 / 20 / 20 / 20 / 20 / 15, "≥ 3× at 10 min on 7 days", "edge 15 %", and moved section numbers.
- **Fix.**
  - Rebase on SM v7 and H2 v20, and use `npm run measure-v20` with the v20 defaults in DA-MEAS-1.
  - List the SM v8 edits that DA v3 needs: §6 re-pointed, the rota, the cover row, CH rank and the SM-TECH-2 scope.

### S6. The sub-daily paces fall outside what HOLISTIC-2 v20 measured

- **Where:** §5.3, §7 "Offered checks" (line 401), DA-MEAS-1.
- **Problem.**
  - v20's harness offers each area on every practice day (MEASURE-V20-REPORT:32, :143, :199).
  - N1L counts only offered days and needs ≥ 8 of them (H2:106–107). At 1× a week that is about 8 weeks before an over-placed learner is corrected, against day 19 in the harness.
  - The H10 slopes are read over 4-week windows (H2:364).
  - The guard reserve is one working slot **per session** (H2:252, :600). DA serves it only on the axis's own days. That is a change to H2, not a reading of it.
- **Fix.**
  - DA-MEAS-1 should run v20 with DA's offered-day schedule. It should assert N1L timing, H10 / H20 and guard-reserve stalls per pace.
  - Quote the 1× correction latency in the pace sheet's "each skill progresses more slowly".
  - Write the reserve change as an H2 amendment.

### S7. Replacing `SHARES` removes quotas that HOLISTIC-2 relies on

- **Where:** §4 Ear / Voice row (line 269).
- **Problem.**
  - H2 §5 keeps the workout2 new / strengthen / review shares as quotas (H2:587). The no-easier rule and the review / confirmation quotas are defined on them (H2:361, :593, :599).
  - v2 deletes the review share whenever nothing is due, and S1(f) shows that the remaining review block can vanish from 30 min.
- **Fix.** Keep the quotas inside each axis segment (new item / strengthen / confirm per segment), or write the H2 §5 amendment and re-run v20.

### S8. The H rota, `per.H` = 3 and written CH rungs are not backed by SKILL-MAP v7

- **Where:** §0 S8 (line 46), §7 `per` row (line 386), §7 F row (line 387), DA-FLOW-1.
- **Problems.**
  - **The rota.** SM v7 has no Mon / Wed / Fri / Sun rota in its body; only Appendix F note 4 mentions one (SM:1069). SM §6.2 caps `per.H` at 1–2 (SM:676). The bass H1 is a Time & groove exercise in SM:688, not Comping.
  - **CH rungs.** "F and CH takes … count for rank" contradicts SM v7 D6 / §4.6. Rank comes only from rule-checked lines and unseen block takes (SM:24, :524). SS CH1–CH5 are written, note-graded rungs (SS:80–84).
- **Fix.**
  - Put the rota, H3 and the bass H1 into SM §6.2 (v8), or drop H3.
  - For CH: either amend SM §3 / §4.6 to admit written CH rungs as rank evidence, or make CH a feeder that does not count for rank. Then the "fed" rule in §11.1 needs a rank-eligible Improvisation take, or "fed" is decoupled from rank.

### S9. "Honoured at once, no warning" collides with the HOLISTIC-2 skip gate

- **Where:** §9.5 (line 491); §7 Focus (line 398).
- **Problem.**
  - In H2, "offered" means the day's planned session list. A planned area that is never opened makes its due checks unplayed, and above the 10 % skip share they count as misses (H2:228–231, :297).
  - H2:891 says the app must say plainly when unplayed checks count as misses.
  - A learner who takes "Something else" after Today was planned therefore accrues skips silently.
- **Fix.** On an explicit choice, rebuild today's planned list from what is actually played, so the skipped plan's checks are "not offered". Add that to DA-OFFER-1. Otherwise keep the H2:891 notice and drop "no warning".

---

## Minor notes

1. **§1 line 74 / §9.8.** "Every axis within ±15 %" has no Ear exception there; §9.8 gives Ear ±25 %. Say so in §1 and Q14. Ear skip-practisers reach ±20 % only after 41 days (da2): state that too.
2. **§9.4 sub-daily (line 482).** A follower's |dev| is 0.17–0.33, above the 0.10 dead band, so the deficit factor is always on at 3× and 1×. No oscillation shows in the da2 runs, but nothing tests it. Add DA-LED-1b: at 3× and 1×, the weekly count holds with the ledger on, and its week-to-week count varies by ≤ 1.
3. **"Up to 12 due" (§5.1 line 278, Q9).** The review block is capped at round(0.2 T). Piano 30 holds for any number due (≤ 6 min). Say "any number of reviews due".
4. **Cap with nowhere to spill (§3.2 line 145).** If every axis in the plan is at its cap or above target, the surplus target is undefined. Suggest: the edge axis, else the keys block's open items, uncapped.
5. **Overhead hosting.** ⌈0.25 × n⌉ min is in F's formula but in no block. State that it lives inside the host blocks (the harness put it in keys / strengthen).
6. **Zoom-out and diminishing returns (§9.7).** Say whether the "more / less than planned" comparison uses credited `e` or raw `e`. If credited, a learner who doubles one axis is told "more X than planned" less often than they did it. Recommendation: raw `e` for the display, credited `e` for the plan.
7. **End headline with nothing fed (§10.4).** A ≥ 10-min session in which every segment stayed "started" (long takes, early stop) renders "Practice done: {skills 0}". The "no axis fed" fallback exists only under the short-session row; apply it at every length (no-discouraging-zeros).
8. **DA-ZERO-1** scans for "0 " only. That misses "+0", "0 %", "0" at the end of a string and "0:00". Use a numeric-token scan (`/(^|\D)0(\D|$)/`) over the rendered strings and aria-labels.
9. **Channel pass-time table (§5.3 lines 331–337)** versus SM:618 (1 dose a day: about 1.5–2 weeks with nearly all attempts clean, about 3 weeks at 80 %). Relabel it as a per-exercise tier pass with 2 fresh items per dose (which needs GEN-2 / GEN-3), and add a per-rank-tier estimate. Rank needs ≥ 2 exercises (H2:220).
10. **Today card at 320 px.** `LENGTHS` (6) + "…" + the pace chip = 8 chips. At ≥ 44 px each plus gaps that is more than the 288-px content width. Say whether the row scrolls, wraps (adding a line), or drops 90 when the pace chip is added. The card has about 12 rows; give its height budget against 720.
11. **Strip aria on the day's first open.** "{axis}: next on {weekday}" when k = 0 can name today. Use "today" / "היום".
12. **keyIndex UTC.** See S4(e). It also affects `keyWeekCoverage` `daysLeft` (keyIndex.ts:853–854).
13. **Hebrew agreement.** "{axis} יקבל יותר זמן" and "{axis} מקבל עוד" assume a masculine subject for an English name in `<bdi>`. Use a gender-free form: "יותר זמן ל־{axis} בשבוע הבא" / "עוד {n} דק׳ ל־{axis}".
14. **SM-TECH-2 scope.** K1 relies on "Comping has no full-click rule", but SM:443 / :812 are written generically and would void Comping band takes. Ask SM v8 to scope the rule to Technique.
15. **§11.1 Time "fed"** leaves out full-click Time-family `passLog` takes (`k-rhythm`, `k-odd`), which §7 schedules on Time days (SM:592). Add "or a `passLog` take of a Time primary family".
16. **§11.1 rule 2.** "`played` takes count only as content" contradicts SM R2 (`played` takes feed Time / Touch, SM:612). K3 depends on that. Reword it to "never on a channel axis".
17. **SCALE-SWITCHING ids.**
    - P2 is block K; CH1–CH5 are P5 (SS:561, :564).
    - The guitar / bass rungs below T5 are GCH1–GCH4 and BCH1 / BCH3 (SS:112–131).
    - Add K's gate: a candidate only while it has an open K rung (SS:420).
18. **Coverable status (§3.1 line 128).** SM has no `open` value (`AxisStatus`, SM:467), and "gated" is a display rule (SM:211). Define coverable as status ∉ {opens-later, not-measured}, not gated, with `form-only` Ear axes included.
19. **Voice pop Improvisation.** §3.3 gives voice pop Improvisation 8 %, while §5.1 / §1 treat voice pop as having none. Resolve this with SM's gate.
20. **Second rebalancer.** SPEC-PRACTICE-SESSION §3.2 (±15 points by raw minutes, PS:79–93) still runs. State that DA supersedes PS §3.1–3.2 for generated plans. "Keep going" also extends PS §4, which offers a single +5 min block. Rename the DA "ledger" (for example "balance ledger"): PS's practice-time ledger is the device-only one.
21. **Focus citation (line 398).** Channel doses in key and family foci are not in SM §6.2; DA owns that rule. "SM §6.4 Solo piano 4× → daily" is stale: SM already withdrew those figures.
22. **SM combos G2 / B2** (SM:659) are missing from §3.4.
23. **First-day line.** "a short pass through every skill" cannot hold below daily-from (piano at 10 min). Say "a short pass through {skills n}".
24. **Citations (source check).**
    - **Evans 2015 is verified:** Paul Evans, *Musicae Scientiae* 19(1):65–83, doi:10.1177/1029864914568044, a self-described "conceptual overview". Its autonomy section supports offering choice, but it also warns that too many choices undermine competence, and that structure supports autonomy. Add that nuance: it backs the planned default plus "Something else", not unlimited choice.
    - **Wiseheart et al. 2017:** the final test came 5 min after learning, not 15. Cite *PLOS ONE* 12(8):e0182986.
    - **Simmons:** *JRME* 59(4):357–368 (2012, online 2011), doi:10.1177/0022429411424798.
    - **Cash 2009:** add 57(3):252–266.
    - **PMC4073287** is Platz et al. 2014, a meta-analysis (the same paper as the Platz entry in the same table), not a review. It does report Kopiez & Lee 2008 and Lehmann & Ericsson 1996.
    - **Zhukov 2014** (16(1):70–87): "reading regularly alone did not guarantee it" could not be confirmed from the abstract. Mark it unverified or quote the control-group result.
    - **CML "10 tips":** the page puts most practice on music "mostly playable by you". Tying it to "the working edge" overstates it.
    - **Verified as cited:** Coker (all seven numbers, p. 25), Berklee, Spanswick, Shea & Morgan, Stambaugh, Abushanab & Bishara, Carter & Grahn, Duke, Simmons & Cash, Macnamara.

---

## Owner questions: reviewer's view

| # | Spec recommendation | View |
|---|---|---|
| Q1 | Default pace: every skill daily at 30 | **Agree.** Arithmetic holds on every course. Make clear that "daily" means axes, not path steps: on review days at 30 the path waits (S1). |
| Q2 | 10 active minutes, summed across devices | Agree. Needs the S4 row to be readable at 3 devices. |
| Q3 | 3 / 2 / 1 labels | Agree. Quote 1× progress from `measure-v20` with the N1L latency (S6). |
| Q4 | Floors 3 / 2 / 2, `minTakes` 2 for takes > 45 s | Agree. A 2-min-floor path segment must not become a 3-min block (S1c). |
| Q5 | Edge share min(F, max(0.15 F, 0.10 T)) | Agree. |
| Q6 | Tilt ×1.5 / ×0.5, ±0.3, tilted target | Agree. |
| Q7 | Channel promises only after GEN-1–3 | Agree. The per-day target of S2 is required, or dry supply builds permanent debt. |
| Q8 | Sight and ear daily, given supply | Agree. |
| Q9 | Non-axis reviews counted in the preset minutes | Agree. Say "any number due" (minor 3). The licks / Encore / pieces "≤ 2 days" claim needs re-running on the real shaper, since add-ons also compete for `roomFor` / slots. |
| Q10 | Base tables as starting values | Agree. Resolve voice pop Improvisation (minor 19). |
| Q11 | Rotation C from F ≥ 3, ≥ 1× a week | Agree. |
| Q12 | H = 10, dead band ±0.10, 0.5–1.5, cap 1.5×, deficit-first | Agree with the constants. Conditional on the per-day target (S2) and the corrected decay semantics (S3). |
| Q13 | Diminishing returns 1.0 / 0.5 / 0.25, ledger and keep-going only | Agree. It is kept out of XP, streaks, Momentum and displayed minutes as written (§9.3). Use raw `e` for the zoom-out display (minor 6). |
| Q14 | ±15 % steady (Ear ±25 %), ±20 % in 14 days after a binge | Agree at the preset lengths, which reproduce. Drop the 60-min "3 days" until it is measured on the real shaper (S1e). State Ear's skip case. |
| Q15 | Ship only after phase 0, else with the three "not daily" lines | **Ship only after phase 0.** Without the F rungs, review days at 20–25 min have no Improvisation host at all (S1d), so the honest UI line would read "Improvisation: not daily" for most learners. |

**Next round should see:**
- §4 hosting that the real shaper reproduces (or `shapeSegments`), with §6.1 regenerated and DA-SHAPE-2;
- the per-day-target ledger with the corrected decay and purity statements;
- a cover-row encoding that fits 3 devices under 24 KB, registered in SM §4.8;
- a rebase on SM v7 / H2 v20 with `measure-v20`, the H2 amendments (quotas, guard reserve, skip gate on explicit choices) and the SM v8 edit list (rota and H3, CH rank, cover row, SM-TECH-2 scope).
