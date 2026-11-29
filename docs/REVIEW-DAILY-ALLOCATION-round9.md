# Review: SPEC-DAILY-ALLOCATION v9, round 9 (independent)

**Reviewed.** docs/SPEC-DAILY-ALLOCATION.md v9 (1393 lines), committed at afdb6cb3 (HEAD of `redesign-v2`). I worked read-only: no spec or code was edited.

**Method.**
- **The writer's harnesses, re-run** from `da10\`:
  - `ledger10.mjs` reproduces `outL10.txt` byte-identically (8 min).
  - `conceptRace10.mjs` and `worked10.mjs` reproduce `outConcept10.txt` and `outW10.txt` byte-identically.
  - `run10.mjs` reproduces `out10.txt`, except for the trailing "done" line, which the writer's file has and the script does not print.
  - `BELOWONLY=1` and `ORDER=spec8 FAMFED=0` reproduce `outL10_below.txt` and `outL10_spec8.txt` on every profile the writer's files contain.
  - `tests\pathspeed10.test.ts` passes. With `PERDAY=2 RDAYS=0/1/2` it gives 23 / 20 / 17 at Ear 20, 34 / 32 / 30 at Ear exam 20 and 43 / 42 / 41 at Ear 25. These match §3.6.
- **My own models**, in `C:\Users\user\AppData\Local\Temp\claude\c436aed9916024df\7d95a6bd-c8e4-46b3-b5db-c36d5288cc2e\scratchpad\r9\`:
  - **`ledgerR9.mjs`** is `ledger10.mjs` plus switches. With none of them set it reproduces `ledger10` exactly. The switches:
    - `CFED`: a concept counts as introduced only when its line is played, and a cut concept stays first in the queue;
    - `RULE3`: the side host is cut as §4.2 rule 3 places it (ahead of the main host only when its axis is the most owed, otherwise after the whole main host);
    - `CFIRST`: the concept line(s) come right after the doses;
    - `UNDERP` / `UNDERLO` / `UNDERHI`: the early stopper's share of days and stop point;
    - `DOSEPRE`: the warm-up, the check pass and the review are timed before the doses, and the doses can be cut;
    - `DOSERES`: the doses are reserved in the fixed cost at sub-daily paces;
    - a weekly dose count (mean, weeks < 2, weeks = 0) for every profile.
  - Outputs: `o_cfed`, `o_habit`, `o_habit_cfirst`, `o_rule3`, `o_rule3_cfirst`, `o_dosepre`, `o_dosepre_def`, `o_doses_sub`, `o_doseres`, `o_seeds100` / `o_seeds500` / `o_seeds900` (64 other seeds each), and `outP10_rerun.txt`.
- **Citations.**
  - No `src/` or `supabase/` file has changed since 91a44226.
  - Every code citation I checked holds at HEAD:
    - workout2.ts :54, :62, :64–65, :79, :234, :264, :300, :317, :323, :338, :389, :422, :425, :433, :437, :451, :533, :946, :1003;
    - keyCoach.ts :28, :1337, :1345; keyIndex.ts :191, :460, :735, :743, :873, :880; stages.ts :418, :422;
    - path.ts :862, :876, :1707, :1923; ladderFacts.ts:148; pathMastery.ts:311;
    - App.tsx :1795 (`rankHold(pathView)` at the end of the line), :2933, :2976, :3998, :4619;
    - TaskBrief.tsx :79, :123; Workout.tsx :227, :353, :969; SessionEnd.tsx:177; SettingsScreen.tsx:66; SkillMap.tsx :37, :440; AreaProgress.tsx:66;
    - channelPlan.ts :277, :328; generate.ts:395; sectionRank.ts:67;
    - the migration :10 (32 768).
  - H2 :106, :128, :138–142, :228, :891 and :1212 hold.
  - ANALYSIS-PATH-ROLE §1.1's concept counts (piano 51, guitar 37, bass 33, voice 30, drums 12) hold.
- **Cross-spec reading:**
  - SPEC-HOLISTIC-2 v20;
  - SPEC-PROGRESS-MODEL v4 as committed (f49c0ee4), and its round-4 review (R1, the abandoned round);
  - SPEC-TEACHER-VIEW v11 (b8d069b7): §4.2 kinds, I7b, G4, Balance;
  - SPEC-BADGES v2 (D8, A-PM-3: the `test` kind);
  - SPEC-SKILL-MAP v7;
  - ANALYSIS-PATH-ROLE §1, §6 and §7.

## Verdict: **NOT CLEAN**

Round 8's five blockers are mostly fixed.
- **S1 at the daily pace is fixed.** There is one session order, doses count only when fed, and Time and Touch are promised by count.
- **S2 is fixed in §3.6 and DA-ROUND-1.** The `declineonce` learner is re-offered after 1 session at every Ear preset (reproduced).
- **S3 is fixed.** I checked every course × style at its 3× and 1× presets: the minimum weekly count over all profiles but skip and lapse is the pace's count in every row.
- **S5 is fixed.** The owner's decision is recorded, and 23 / 20 / 17 reproduces.
- **S4 is fixed in rule but measured by construction** (S3 below).

Four blockers remain. Two are new findings about the v9 rules themselves:

- **S1. At every sub-daily preset, the Time and Touch doses are never fed.** For the exact follower, `ledger10`'s own runs give 0 family doses and 0 Touch doses in 100 % of weeks. v9 makes the doses the *only* promise for Time and Touch. So above Level 3, Time and Touch get no primary practice at 3× or 1×. The zoom-out would then say "Time: 0 of 2 doses" every week.
- **S2. The Ear round's decline and abandonment rules contradict themselves and PM.**
  - Rule 2a and the Appendix D PM note still say "offered again from F only".
  - §3.6 treats an abandoned round as void and re-offers it with reserved minutes. That gives PM round-4 R1's quit-when-losing learner a guaranteed retry at the next session (cumulative false promotion 24–35 % against a < 10 % gate).
  - It is also opposite to PM's round rules: an abandoned round resumes, and a losing abandonment is a fail.
- **S3. The concept line is the last block of the session, and the harness counts a cut concept as introduced.**
  - A learner who habitually ends at 70–95 % of T loses the concept on 55–67 % of concept days (p95 wait 7, max 12 days, queue 6).
  - Placing the concept right after the doses removes every cut and *lowers* that learner's imbalance (0.18–0.19 → 0.10–0.13).
  - The pre-pass rule has no computable trigger on instruments or Voice, and it is modelled with an oracle.
- **S4. DA-LED-10's ≤ 0.35 bound and §9.8's worst-case figures fit one seed set.** On three other 64-seed sets:
  - the device split's |r| reaches **0.365, 0.387 and 0.422** (4 of 48 rows above 0.35);
  - the split's balance reaches 0.113 (stated ≤ 0.103), and the under learner's 0.155 (stated ≤ 0.130).
  - The harness also cuts the side host in an order that differs from rule 3. Under rule 3's order the under learner reaches 0.178.
  - The ±20 % promise holds in every case. The test bound and the quoted worsts do not.

---

## Round-8 issues: status

| # | Status | Note |
|---|---|---|
| S1 cut order, Time / Touch, device split | **Fixed at the daily pace; broken at sub-daily paces (S1); order text ≠ harness (S4)** | One order (§1, rule 3, §9.4); doses fed-counted; Time / Touch by count; split ≤ 0.35 bounded. But the dose promise fails at every 3× / 1× preset, and the harness ranks the side host as one more segment, whereas rule 3 puts it before or after the whole main host |
| S2 decline at sub-daily paces | **Fixed in §3.6 and DA-ROUND-1; stale in rule 2a and Appendix D; misaligned with PM's round rules (S2)** | Re-offer after 1 session at every Ear preset, by construction (the round is reserved and its area goes first) |
| S3 unmeasured presets | **Fixed** | Every course × style at 3× / 1×: the pace's count for every profile but skip / lapse (voice pop 15 × 5 gated is 4, Ear exam 15 × 5 decline-once 3) |
| S4 concept throughput | **Rule fixed; measured by construction (S3)** | ✓ by evidence and one F place for the second concept (§3.1, §3.6 and rule 5 agree). But `ledger10` dequeues a concept when it is planned, not when it is played; `conceptRace10` has no early stop; the pre-pass uses perfect foresight and changes the levelled-past share by ≤ 1.6 points |
| S5 Ear path supply | **Fixed** | Owner decision (Q24); reproduced |
| Minor 1 stale figures | Fixed | 333 520 cases, 131 120 Q17 cells, 4 752 / 5 498 rounds; `outL10.txt` regenerated and reproducible |
| Minor 2 the 2.00, normal minutes | Fixed | §3.1 falls back to the zero-deficit plan; §9.8 names the `opens` profile |
| Minor 3 citations | Fixed | §9.1 cites :1345; the Basis pin (f272f391) is one docs commit behind HEAD, with no code change |
| Minor 4 "rank" words | Fixed | DA-Q17-1 and Q17 read "level" |
| Minor 5 cold checks across devices | Fixed | §9.1 re-marks a replayed check warm at merge; the resume branch is stated |
| Minor 6 TV raw vs ledger | **DA side fixed; TV v11 not aligned** (minor 1) | |
| Minor 7 the review at 10 × 3 | Fixed | §3.6, §9.8 |
| Minor 8 concept-wait tests | Fixed | DA-SHAPE-3 and DA-CONCEPT-2 |
| Minor 9 `opens` weekly count | Fixed | Counted from week 4 |

---

## Substantive issues

### S1. At sub-daily paces the Time and Touch doses are never fed, and they are now Time and Touch's only promise

**Where:**
- §4.2 rule 6 (the family dose is owed 2 a week once Time ≥ Level 3, "on the practice days on which F ≥ 4"; the Touch dose likewise);
- §3.4 Cell caps;
- §9.7 ("Time and Touch are promised by dose count, not by share");
- §9.8 and §0 ("fed doses 2 every week for every profile");
- Q14, DA-LED-1, §10.5, Appendix D TV note.

**Measured.** `ledger10.mjs`'s own output shows `famMin=0` for **every** profile at **every** 3× and 1× preset of the instrument courses, the follower included. With `ledgerR9.mjs`'s weekly dose count (`o_doses_sub.txt`, 32 seeds × 12 weeks):

| Preset | Family doses a week (follow / under / switch) | Touch doses a week |
|---|---|---|
| Piano jazz / pop 20 × 5, 15 × 3 | **0.00 · 100 % of weeks at 0** | 0.00–0.09 (91–100 % at 0) |
| Piano classical 20 × 5, 15 × 3 | **0.00** | 0.00–0.04 |
| Guitar pop 15 × 5, 10 × 3; Chord-melody and classical 20 × 5, 15 × 3 | **0.00** | — |

**Why.**
- At sub-daily paces §3.5's rotation fits axes greedily into T − the fixed cost, so the F left is almost always below the next floor, and the 4-minute dose never fits.
- "Offered again on the next practice day with room" never finds room.
- At the daily pace the doses fit (2 / 2 every week, reproduced), which is the only place the spec measured them.

**Consequences.**
- v9 removed Time and Touch from the share metric and made the dose count their promise. At 3× and 1× there is now neither: the dose is never fed and the share is not bounded.
- Time and Touch cells cap at T3 (§3.4), and the primary families are how those areas rise. So a 3× or 1× learner whose Time (or Touch) has reached Level 3 has **no planned practice that can raise it further**, on piano, guitar and their styles.
- The zoom-out (§9.7) would show "Time: 0 of 2 doses this week" every week. That breaks DA-ZERO-1 and the owner's "no discouraging zeros" rule, and TV would show the same line to the teacher.

**What a fix costs** (`o_doseres.txt`; doses reserved in the fixed cost until the week's quota is fed):

| Preset | Doses fed a week | Weekly count of the segment axes |
|---|---|---|
| Piano jazz 20 × 5, 25 × 5 | family 2.00, Touch 1.88–1.94 | 3, held |
| Guitar with Chord-melody 20 × 5 | 1.98 | 3, held |
| Piano classical 20 × 5 | 2.00 / 1.89 | **2** (loses one) |
| Guitar pop 15 × 5 | 1.94 | **2** |
| 1× presets (quota 1) | family 0.8–1.1, Touch 0.5–0.9 | piano classical 15 × 3 and guitar pop 10 × 3 fall to **0** |

**Fix.** This is a trade-off, so it is a product question for the owner, with these numbers:
- **(a)** At sub-daily paces, Time and Touch at Level 3 or above become rotation members with a weekly count, the dose being their segment. Re-derive the presets: the measurements above suggest +5 minutes for piano classical and guitar pop.
- **(b)** Owe the dose at sub-daily paces only where it fits, and **state** that at 3× / 1× Time and Touch above Level 3 progress only through the extra time.
- **(c)** A smaller sub-daily quota (1 a week at 3×, 1 every other week at 1×), reserved.

In each case:
- put the sub-daily dose counts in §9.8 and DA-LED-1b;
- define the zoom-out line for k = 0, for Time below Level 3 (no dose owed) and for Touch without MIDI, never rendering "0".

### S2. The Ear round's decline and abandonment: three rules in one spec, and none of them is PM's

**Where:**
- §3.6 Declined / abandoned;
- §4.2 rule 2a;
- Appendix D "A note for SPEC-PROGRESS-MODEL v4";
- DA-ROUND-1, §9.3a (Ear round row);
- PM v4 §3.3 "Abandoned" (:414) and A-DA (:1568);
- REVIEW-PROGRESS-MODEL-round4 R1.

**(a) The spec states three different rules.**
- §3.6, §0 and DA-ROUND-1: a declined **or abandoned** round is re-offered at the next Ear session, its 3 minutes reserved from the segments; two declines in a row make it a pick.
- §4.2 rule 2a (:340): "A declined round writes P = 0 and is **offered again from F only**". This is v8's text.
- The Appendix D PM note (:1370): "A declined round is re-offered at the next session **from F only**, as PM's 'Skip' row allows". This is v8's text, and it is the note PM would copy.

**(b) The abandoned round is the wrong rule.**
- DA says "abandoned (left mid-way: void, PM v4 A-DA)", and then guarantees the void round a reserved slot at the next Ear session.
- PM's round 4 (R1) showed that a void, freely retried round lets a learner who quits when losing pass **55 %** of the rounds that decide, against 9 % (q = 0.5). That is a cumulative false promotion of **24–35 %** against PM's < 10 % ship gate.
- DA's reserved re-offer is the mechanism that makes the retry certain and immediate.
- The round rules PM is adopting are:
  - an abandoned round **resumes**: it keeps its LLR and its items, and continues with fresh items;
  - an abandonment after ≥ 5 items with LLR < 0 is a **fail**: cooldown and fresh readiness.
- So DA needs:
  - **a resumed round's planned minutes** = its expected remaining length, not 3;
  - **no re-offer after a losing abandonment** until PM's cooldown and fresh readiness;
  - abandonments **kept out of the "two declines in a row" count** (else two abandons hide the round as a pick);
  - a §9.3a row for a resumed or abandoned round. Its clock so far is real practice on the area (C), while its P is 0 that day.
- No harness models abandonment: `declineonce` and `skipround` only decline before the round starts.

**Fix.**
- Delete the "from F only" sentences in rule 2a and Appendix D.
- Write one decline rule. Write a separate abandonment rule that follows PM v5 (resume; a losing abandonment is a fail).
- Send PM the reserved-from-the-segments re-offer for declines.
- Add a `quitwhenlosing` profile to DA-ROUND-1, and assert that DA's scheduling never raises its pass rate above the completed-round rate (PM's G8-i, ± 2 points).

### S3. The concept line closes the session, so early stops cut it, and the harness counts a cut concept as introduced

**Where:**
- §1 Order in a session (… segments → **concept line(s)** → add-on);
- §4.2 rules 3–4;
- §3.6 Source / Which one (the pre-pass) / Levelled past;
- §4.3 competing-concepts table;
- DA-CONCEPT-1 / -2;
- `ledger10.mjs:281` (`conceptRan++; cq.shift()` at plan time) and `:302` (the concept line's budget is the tail);
- `conceptRace10.mjs`, which has no session or early stop.

**(a) By construction.**
- In v9's order the concept line is the first thing an early stop removes. §3.6 says a concept is fed only when "the step's own pass rule records a result", so a cut concept is not introduced and should stay ready.
- But `ledger10` removes it from the queue when it is *planned*, and `conceptRace10` serves every planned concept.
- So "concept ran/ready = 831 / 831" and every wait figure in DA-CONCEPT-2 assume that no session ever ends early.

**(b) Measured** (`ledgerR9.mjs CFED=1`; a cut concept stays first in the queue; 32 seeds × 84 days, daily presets):

| Learner | Concept days cut | Wait, ready → introduced (days): p50 / p95 / max | Queue at the end | Balance (segments) |
|---|---|---|---|---|
| Under (the spec's: 30 % of days at 0.6 T) | 27–30 % | 0 / 2 / 4–7 | ≤ 2 | 0.096–0.142 (stated ≤ 0.130) |
| **Habitual early ender** (every day, stops at 70–95 % of T; `o_habit.txt`) | **55–67 %** (piano jazz: 1 368 cut, 672 introduced) | 1–2 / **4–7** / **7–12** | **≤ 6** | 0.125–0.190 |
| The same, **concept line right after the doses** (`CFIRST`, `o_habit_cfirst.txt`) | **0** | 0 / 0 / 0 | 0 | **0.092–0.127** |
| The spec's under learner and device split with `CFIRST` and rule 3's order (`o_rule3_cfirst.txt`) | 0 | 0 / 0 / 0 | 0 | under ≤ 0.168, split ≤ 0.125 |

- Ending a session a few minutes early is the most common honest behaviour.
- In v9's order, such a learner gets most of the path's concept lessons late or never: the concepts left waiting when an area levels are then "closed ✓ by evidence".
- Moving the concept line forward costs nothing measurable, and the habitual ender's balance gets *better*: the cut then falls on surplus segment minutes, which the ledger already rebalances.
- It also matches the spec's own basis (Rosenshine, §2.1): a small new step first, then guided practice.

**(c) The pre-pass rule cannot be computed where it applies.**
- "A ready concept of an area whose next level is due within about 3 practice days (its readiness or round is pending)" has a defined signal only in Ear (PM §3.2 readiness, the round).
- But Ear has **no** concept line.
- On instruments and Voice the area level is `shownHW` over `axisRanks()`, with no pending state. `conceptRace10` gives the rule perfect foresight of each area's calendar level-up (`dueSoon`), and even then it moves the levelled-past share by only 0.5–1.6 points (21.0 → 19.4 %, 42.7 → 42.2 %).

**Fix.**
1. Put the concept line(s) right after the owed doses, before the segments, in §1, rule 3, §9.4 and the worked days.
2. A concept is dequeued only when fed, in both harnesses. Give `conceptRace10` early stops, and report DA-CONCEPT-2 from the fed rule, with the habitual-ender profile added.
3. Either define the pre-pass trigger for instruments and Voice (for example: an area with ≥ 1 exercise passed at the next level's tier, or "near" items there), or drop the rule, since its measured effect is ≤ 1.6 points.

### S4. A ship bound and the quoted worst cases are fitted to one seed set, and the harness's order is not rule 3's

**Where:**
- DA-LED-10 ("the device split ≤ 0.35 (harness ≤ 0.34)");
- §9.8 and Q14 ("device split ≤ 0.103 … under 0.130");
- §1 "every segment, most owed first, the side host included" versus §4.2 rule 3 ("the side host … goes ahead of the main host when its axis is the day's most owed, else after it");
- `ledger10.mjs:301` (it sorts every segment by r, the side host among them).

**(a) Other seeds** (`o_seeds100/500/900.txt`; `ledger10.mjs` unchanged, `SEED0` = 100 / 500 / 900, 64 seeds each, the 16 daily rows):

| | Writer's seeds 1–32 | Seeds 101–164 | 501–564 | 901–964 |
|---|---|---|---|---|
| Device split \|r\|, worst row | 0.34 | **0.365** (voice classical) | **0.422** (piano pop), 0.387 (voice pop), 0.351 (voice classical) | 0.344 |
| Device split balance, worst | 0.103 | 0.113 | 0.104 | 0.107 |
| Under balance, worst | 0.130 | 0.148 | **0.155** | 0.145 |

- DA-LED-10 as written fails on 2 of 3 fresh seed sets.
- The quoted worst figures are seed-specific.
- (With `CFED`, guitar classical's split |r| is already 0.350 on the writer's seeds.)

**(b) Rule 3's order** (`RULE3=1`, `o_rule3.txt`): the under learner's balance reaches 0.178 on piano pop (0.144–0.178 on the piano, guitar and drums rows; the harness's order gives 0.130), and the split's 0.10–0.125.
- The promise still holds.
- But the figures in §9.8 come from an order the spec does not state, and §1's wording ("placed by its debt") and rule 3's (all or nothing, ahead only when most owed) describe different plans. This is the class of discrepancy round 8's S1 was about.

**Fix.**
- Pick one wording for the side host. Make the harness cut in exactly that order, and re-quote §9.8.
- State DA-LED-10 and §9.8's worst cases over **≥ 256 seeds** as a percentile and a maximum, or set the bound with a margin. For example, |r| ≤ 0.45 would hold the measured 0.422.
- Keep "±20 %" as the promise, which every run here meets on the segment axes.

---

## Minor notes

1. **TV and BADGES versions.**
   - The Basis cites TV v10 (3d3adee9). TV v11 (b8d069b7) is committed and does **not** carry DA's note: I7b still reads "DA ledger beyond −15 %" → "Assign {axis}", and the Balance row "over the §9.2 ledger".
   - Re-address the Appendix D note to TV v12, and cite v11.
2. **The `test` result kind.**
   - DA's "Measured take" (§3.1: an Ear answer, a `passLog` write…) does not exclude level-test takes.
   - BADGES v2 D8 / A-PM-3 and TV v11 §4.2 say a test take gets no plan credit, no measured minutes and no practice day.
   - State that `test`-kind takes write no plan record, no C, no W (minimum session, the end line), no fed count and no cover-row cell, and that they are not "the first measured take" of the day.
3. **The dose line's zero** (with S1). "Time: {k} of 2 doses this week" renders 0 whenever no dose has been fed. It is also undefined for Time below Level 3 and for Touch without MIDI. DA-ZERO-1 forbids the 0.
4. **The carrier's place.**
   - §1 lists the carrier among "the owed doses (family, Touch, carrier)" played ahead of the segments.
   - §3.4 defines K3 / G2 / B2 as "the closing visit with a thinned click" that follows the Technique dose.
   - Say where the carrier is played.
5. **"Waits ≤ 1 session at 10 × 3"** (Appendix D PM note). `outL10.txt` gives `roundWaitMax=2` at Ear 10 × 3 and Ear exam 10 × 3, and the review yields on 174 / 174 and 171 / 171 rounds there.
6. **Doses timed from the session start.**
   - `ledger10` gives the doses an infinite budget on every early stop (`lineBudget.doses = Infinity`). It also never times the warm-up, the check pass or the review that precede them.
   - My falsifier (`DOSEPRE`; stops at 0.3–0.6 T on 30 % of days) keeps **2 fed doses every week** at every daily preset, so that promise survives.
   - But the under learner's segment balance is 0.147–0.210 (piano classical 0.210, above the ±0.20 line). Model the pre-dose blocks in the harness.
7. **Ear path steps at 2 per axis-day.** The strengthen slot shrinks to one answer on those days. Ear readiness (PM §3.2) is built from strengthen trials, so measure the strengthen answers and the rounds a week under `PERDAY=2` against `PERDAY=1`.
8. **"Closed ✓ by evidence."**
   - A+ §6 item 1 says Path ✓ means *introduced*. A concept the learner never saw should carry a distinct status (for example "known from your playing"), not the ✓ of an introduced step.
   - Say whether it earns the step's XP, counts toward `UNIT_MASTERY_XP` (pathMastery.ts:322) and opens the unit checkpoint ("once the unit's other steps are closed").
9. **Sub-daily concept throughput is not reported.**
   - `ledger10` (demand 0.3 a day) gives the follower 1.7–1.8 concepts a week at 3× and 0.9–1.3 at 1×, with queues of 8–27.
   - That is enough for the real catalogue's demand, but `conceptRace10`'s sub-daily `pNoF` (0.4 / 0.6) is an assumption. Derive it from `ledger10`'s F and report the sub-daily throughput in §4.3.
10. **§5.1's exceptions.** Voice pop 15 × 5 is at 4 for the gated learner, which is not named beside Ear exam's exceptions.

## Profiles checked

| Profile | Result |
|---|---|
| Follower, slow learner | 0.0000, \|r\| 0.000, reproduced; a consequence of the rules. OK |
| Near follower | 0.010–0.073, reproduced |
| Under (30 % of days at 0.6 T) | ≤ 0.130 on the writer's seeds, ≤ 0.155 on others, 0.178 in rule 3's order (S4); concepts cut on 27–30 % of concept days (S3) |
| Habitual early ender (every day at 70–95 % of T) | Balance ≤ 0.19; **55–67 % of concept days cut**, queue ≤ 6 (S3); with the concept line first: 0 cut, ≤ 0.13 |
| Shorter early stops (30 % of days at 0.3–0.6 T, pre-dose blocks timed) | Doses still 2 fed a week; balance up to 0.210 (minor 6) |
| Device split | ≤ 0.113 balance; \|r\| up to **0.422** on other seeds (S4) |
| Over (Keep going) | ≤ 0.170, reproduced |
| Bursty (binge, lapse) | Binge ≤ 12 days, lapse 0.50, reproduced |
| Sub-daily follower, Time / Touch at Level 3+ | **0 doses fed in 100 % of weeks** (S1) |
| Round decliner, decline-once | 0.0000; re-offer after 1 session at every Ear preset (by construction: reserved, area first) |
| Quit-when-losing round taker | Not modelled by DA; DA's reserved re-offer of a void round makes PM R1's 24–35 % false-promotion route certain (S2) |
| Course switcher / cross-course | As before: accepted and stated (A8) |
| Tapping, idle play | Closed by the idle guard |
| Level-test taker | Not addressed (minor 2) |

## Next round should see

- **S1:** an owner decision on Time / Touch at sub-daily paces, sub-daily dose counts in §9.8 and DA-LED-1b, and the zoom-out's k = 0 / below-Level-3 / no-MIDI cases.
- **S2:**
  - one decline rule (with the "from F only" leftovers deleted);
  - an abandonment rule aligned with PM v5 (resume; a losing abandonment is a fail), abandonments out of the pick count, and the §9.3a row;
  - a `quitwhenlosing` profile in DA-ROUND-1.
- **S3:** the concept line after the doses, concepts dequeued only when fed in both harnesses, a habitual-ender profile in DA-CONCEPT-2, and the pre-pass defined or dropped.
- **S4:** one side-host wording and the harness cutting in it; DA-LED-10 and §9.8's worst cases over ≥ 256 seeds, or with a margin.
- Minor notes 1–10.
