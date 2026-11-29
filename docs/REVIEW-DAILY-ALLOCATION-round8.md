# Review: SPEC-DAILY-ALLOCATION v8, round 8 (independent)

**Reviewed.** docs/SPEC-DAILY-ALLOCATION.md v8 (1349 lines), committed at 3d1bf6a4 on `redesign-v2`. HEAD is now 543f0c41; the commits since then touch docs only. I checked the code citations at HEAD. I worked read-only: no spec or code was edited.

**Method.**
- **The writer's harnesses, re-run** from `da9\`:
  - `run9.mjs` reproduces `out9.txt` exactly. The only difference is a trailing "done" line, which the writer's file has and the script does not print.
  - `conceptRace9.mjs` reproduces `outConcept9.txt` byte-identically.
  - `tests\pathspeed9.test.ts` passes and gives the `outP9.txt` numbers.
  - `ledger9.mjs` reproduces `outL9.txt` except for the Ear 20 block (rounds 212 vs 199, reviewYield 8 vs 5, near 0.0119 vs 0.0104, and others). My re-run matches `outL9_ear.txt` and the §9.8 table, so `outL9.txt` holds a stale Ear block (minor 1).
- **My own models**, in `C:\Users\user\AppData\Local\Temp\claude\c436aed9916024df\7d95a6bd-c8e4-46b3-b5db-c36d5288cc2e\scratchpad\r8\`:
  - **`ledgerR8.mjs`** is `ledger9.mjs` plus the following:
    - |r| and the Time / Touch line balance reported for **every** profile (`rMaxAll`, `linesAll`, `lineMin`);
    - `SPECORDER`: an early stop cuts in §1's session order, with the side host (Improvisation, drums Grooves, classical Repertoire) after the family dose;
    - `LINESFIRST`: the doses (family, Touch, carrier) are played ahead of the surplus;
    - `FAMFED`: a dose counts for the week only when it is fed;
    - three courses the ledger never ran: voice classical, guitar with Chord-melody, Ear exam;
    - a `declineonce` profile (one "Later", then accept);
    - `SEED0` / `NSEED` for other seeds.
  - **`conceptRaceR8.mjs`** is `conceptRace9.mjs` plus a count of concepts an area **levels past without ever being served**.
  - **`tests\pathspeedR8.test.ts`** is `pathspeed9` with `RDAYS` (rounds a week: 0, 1 or 2) and `PERDAY` (path steps per axis-day: 1 or 2), and an Ear 25 row.
  - **`fear.mjs`**: Ear's F by due count and length.
  - Outputs: `outR8_base.txt`, `outR8_specorder2.txt`, `outR8_linesfirst.txt`, `outR8_linesfirst_famfed.txt`, `outR8_newcourses.txt`, `outR8_newpresets.txt`, `outR8_declineonce.txt`, `outR8_pathspeed.txt` and `outConceptR8.txt`.
- **Cross-spec reading.** I read v8 against these sources:
  - SPEC-HOLISTIC-2 v20 at :106, :128, :138–142, :228 and :891;
  - SPEC-PROGRESS-MODEL **v3 as committed** (`git show e1253a59`): §2.2–2.3, §3.1–3.3, §3A.4, §5.0–5.3 and the A-DA block (the working-tree copy is a v4 in progress, which I did not use);
  - SPEC-SKILL-MAP v7;
  - SPEC-TEACHER-VIEW v9: I7b, G4 and Balance;
  - ANALYSIS-PATH-ROLE §6–7;
  - ANALYSIS-EAR-COURSE-OVERLAP model A.

## Verdict: **NOT CLEAN**

Most of round 7 is fixed:
- oldest-ready concepts;
- the placed section;
- lag 0 until the first take;
- the sequential round, never cut by the budget;
- no Ear checkpoint line;
- one Ear criterion;
- the ordered key in both harnesses;
- voice jazz at 12 × 3.

Q21 is robust. Voice jazz 12 × 3 keeps a weekly count of 1 for follow, near, slow, switch, over, under, gated and focus under 64 fresh seeds, under a near follower who ends 15 % of segments early, and with reviews every day.

But five blockers remain. Four of the headline results hold only because of how they are measured:

- **S1.** The balance promise and the device-split result depend on **an early-stop order the spec does not specify**, and on **leaving Time and Touch out of the metric**.
  - Under §1's session order, the "under" learner reaches **0.61–0.73** and the device split **0.20–0.30**.
  - On the Time / Touch lines, the under learner reaches **−100 %**, with |r| up to **1.96**. This is unreported.
- **S2.** **At Ear 15 × 5 and 10 × 3, a declined promotion round is never offered again.** One "Later" freezes the learner's Ear level for the whole 84-day run. The decliner's 0.0000 holds by construction.
- **S3.** **Guitar with Chord-melody (3× and 1×) and voice classical 1× were never measured.** They fail for every profile, the exact follower included, by the same mechanism that moved piano (Q20) and voice jazz (Q21).
- **S4.** The concept wait bound (n − 1) is a queue property that the model guarantees. The loss it hides is throughput. In the writer's own high-demand profiles, **39–57 % of concepts are levelled past and never introduced** at the daily preset. The second-concept rule also contradicts itself.
- **S5.** The Ear 20 path slows to 0.6–0.9 × today's pace, and **faster learners get fewer path steps**. This needs an owner decision or a cheap, measured fix. As written, the spec claims there is no open question.

---

## Round-7 issues: status

| # | Status | Note |
|---|---|---|
| S1 concepts: choice, placed areas, bound | **Rule fixed; measurement by construction** | The rule is oldest first, and placed areas start at the placed section. But "≤ n − 1 days" is guaranteed by `conceptRace9.mjs`, which serves ≥ 1 concept on every practice day with no wait for F and no gating by input. The levelled-past loss is unmeasured. The second concept contradicts itself (S4) |
| S2 Ear round | **(b), (c), (d) fixed; (a) fixed at the daily pace only** | The decline no longer loops. At sub-daily paces it is never re-offered (S2) |
| S3 presets | **Fixed for voice jazz and Ear** | The same check was not run on guitar with Chord-melody or voice classical (S3) |
| Minor 1 device split | **Partly fixed** | Device 2 rebuilding from the record is specified. The model's 80 % resume branch does nothing by construction: the only effect modelled is an early stop. Cold checks across devices are not addressed (minor 5) |
| Minor 2 tapping | Fixed | §3.1 Fed, §11.1; the harness has `guardOk` |
| Minor 3 A8 | Fixed | Appendix D A8 and the §14 note |
| Minor 4 PM note | Fixed | Appendix D, the PM note |
| Minor 5 form-only | Fixed | §3.1 |
| Minor 6 words | **Mostly fixed** | "The honest final rank" remains in DA-Q17-1 (:1103) and in the Q17 row (:1127) |
| Minor 7 citations | **Mostly fixed** | §7 cites :1345, but §9.1 (:552) still cites keyCoach.ts:1337–1338 as the stop |
| Minor 8 sub-daily max segment | **Stated, but misattributed** | The 2.00 is the `opens` profile, not a spill to the edge axis (minor 2) |
| Minor 9 Ear capacity | Fixed | Two round days and the session cap are modelled (see S5) |

---

## Substantive issues

### S1. The balance promise holds only under an unspecified cut order, and without Time and Touch

**Where:**
- §1 "Order in a session" (…segments, most owed first → concept line → add-on → **family → Repertoire → improv / grooves / game**);
- §4.2 rules 3–8;
- worked days 1, 9 and 11, where the side host comes last;
- §9.4 "Segment order: … the most owed axes (an early stop cuts surplus)";
- §9.8 ("Balance … on the axes"; "device split ≤ 0.12"; "reported, not bounded");
- Q14;
- DA-LED-1 and DA-LED-10;
- §4.2 rule 6 (the family dose);
- §9.7;
- TV I7b.

**(a) The harness cuts early stops in an order the spec does not have.**
- `ledger9.mjs` (comment "in session order") cuts **all segments most-owed-first, then the lines**.
- The spec's plan puts the side host (Improvisation, Grooves, Repertoire) and the family dose **after** the main host, every day. The worked days show `… path 2 · improv 7`, `… grooves 6` and `keys 18 · repertoire 9`.
- So on an early stop:
  - the side-host axis, which is the largest share on piano jazz (20 %), drums (30–34 %) and classical (25 %), is cut every time;
  - the deficit factor then gives that axis *more* minutes, which are again at the tail.

`ledgerR8.mjs SPECORDER=1` cuts in §1's order (`outR8_specorder2.txt`; 32 seeds; worst / median):

| Course, T | Under: harness order → §1 order | Device split: harness order → §1 order |
|---|---|---|
| Piano jazz 30 | 0.164 → **0.644** (0.417) | 0.095 → **0.297** |
| Piano jazz 60 | 0.114 → **0.642** | 0.076 → **0.273** |
| Guitar 25 | 0.137 → **0.729** | 0.106 → **0.213** |
| Bass 25 | 0.125 → **0.620** | 0.103 → **0.236** |
| Drums 25 | 0.115 → **0.617** | 0.103 → 0.200 |
| Classical piano 30 | 0.140 → **0.613** | 0.088 → **0.261** |

The under learner is a DA-LED-1 profile with a ≤ 0.20 bound. As written, the spec breaks its own promise. The harness passes only because it runs a different session order.

**(b) Time and Touch are left out of the metric, and they are where the device split's |r| lives.**
- §9.8's balance runs only over the segment axes (`axOnly`).
- Time and Touch are skill-map axes on piano, and Time is one on guitar too. Their minutes come from the family dose, the Touch dose and the carrier, which sit at the session's tail.
- Reported for every profile (`outR8_base.txt`, the harness's own cut order), Time / Touch line balance and |r| from day 3:

| Course | Under: lines, \|r\| | Device split: lines, \|r\| | Over: lines |
|---|---|---|---|
| Piano jazz 30 | **−1.000**, **1.96** | −0.726, 1.12 | −0.189 |
| Guitar 25 | **−1.000**, **1.88** | −0.649, 1.04 | **−0.255** |
| Classical piano 30 | **−1.000**, **1.93** | −0.471, 1.08 | **−0.204** |

- The device split's |r| of 1.12 is not a device effect. It is the early-stop effect, and the "under" learner shows it larger. The harness simply never prints |r| for "under".
- **Nothing in the plan can act on that debt.**
  - r enters only the weights of *planned segment* axes.
  - The family dose is fixed: 4 minutes, 2 a week, "not carried past the week's end".
  - The harness counts a dose toward the week when it is *planned* (`st.famWk++` after `planDay`), so a cut dose is not offered again that week.
  - So the debt can only decay.
- Meanwhile, the zoom-out tells the learner "less Time than planned · **this week leans toward Time**" (§10.5), which the plan never does. TV I7b tells the teacher "less Time than planned → Assign Time".

**(c) A fix exists, and it is measured** (`outR8_linesfirst.txt`, `outR8_linesfirst_famfed.txt`): play the owed doses ahead of the surplus, so an early stop cuts surplus, as §9.4 already says. The table compares the device split with the under learner:

| | Device split: segments; lines; \|r\| | Under: segments; lines; \|r\| |
|---|---|---|
| Piano jazz 30 | 0.099; 0.125; **0.277** | 0.116; +0.265; 0.475 |
| Guitar 25 | 0.093; 0.120; 0.249 | 0.106; +0.272; 0.515 |
| Classical 30 | 0.094; 0.147; 0.302 | 0.109; +0.337; 0.525 |
| Ear, voice, bass, drums | ≤ 0.088; ≤ 0.07; ≤ 0.27 | ≤ 0.106; ≤ 0.10; ≤ 0.56 |

The follower stays at 0.0000 and |r| 0.000 in every row.

**Fix.**
1. **One session order.** Write it once in §1, §4.2 and §9.4:
   - the check pass;
   - then the owed doses (family, Touch, carrier);
   - then every segment most owed first, **the side host included**: the improv / grooves / Repertoire block moves forward when its axis is the most owed, or it is split into its floor early and its surplus at the tail;
   - then the surplus.

   Make the harness cut in that order, and update the worked days.
2. **A dose counts for the week only when it is fed.** Offer it again on the next practice day of the week with F ≥ its length (§4.2 rule 6).
3. **Put Time and Touch in the metric**, or state that they are promised by dose count, not by share. In that case, drop "this week leans toward {axis}" for them in §10.5, and have TV I7b skip them.
4. **Device split (the question asked).** As v8 stands, "≤ 0.12" is **not acceptable**: it rests on (a) and (b). After fixes 1 and 2 the split measures |r| ≤ 0.33. Bound it in DA-LED-10 (≤ 0.35), and report the under learner's |r| next to it. The ±20 % promise for the split then holds with margin.

### S2. A declined Ear round is never re-offered at sub-daily paces

**Where:**
- §3.6 "Declined" ("offered again at the next Ear session **from F only**, and … never reserved after a decline");
- §4.2 rule 2a;
- §3.5 (greedy fill);
- §9.8 "Round decliner 0.0000";
- DA-ROUND-1;
- PM v3 §3.3 ("Skip: **re-offered at the next Ear session**; never a miss") and §3.1 ("There is no other way to get an Ear level").

**Why.** At a sub-daily pace the rotation fills the day greedily while an axis still fits (§3.5). So the F that remains is **smaller than the next axis's floor** (2 in Ear), unless every axis fits. A round "from F only" (≥ 3) then essentially never fits. The first offer still happens, because a waited round is reserved. After one decline, reservation is barred for good.

**Measured** (`outR8_declineonce.txt`, the `declineonce` profile: one "Later", then accept; 32 seeds × 84 days):

| Pace | Areas ready 8 % of days | Areas ready 30 % of days |
|---|---|---|
| Ear 20 (daily) | re-offered after 1 session (p95 2) | same |
| Ear exam 15 × 5 | after 2 sessions (p95 3; ≤ 5 days) | same |
| **Ear 15 × 5** | **never: 32 declines, 0 rounds in 84 days** | **never** |
| **Ear 10 × 3** | **never** | **never** |
| **Ear exam 10 × 3** | **never** | **never** |

- The pending round also blocks any new round, so the learner's Ear level is frozen for 12 weeks or more by one tap.
- The `skipround` row's "0.0000 and no review minute lost" at 15 × 5 and 10 × 3 holds **because nothing is ever offered**.

**Fix.**
- A declined round is offered again at the next Ear session, as PM says.
- At that session it is **reserved from the segments** (the last segment gives up 3 minutes within its floor), **not from the review**. That keeps round 7's loop closed: reviews never pay for declines.
- After two declines in a row it becomes a pick: the PM §3A.4 card row "Check now", with no plan minutes, until it is taken.
- Add `declineonce` to DA-ROUND-1 at every Ear preset. Assert a re-offer within 2 sessions and no review minute lost.

### S3. Guitar with Chord-melody and voice classical: the sub-daily presets fail for every profile

**Where:**
- §5.1 ("Guitar with Chord-melody, voice classical and Ear exam are not in the ledger harness; they keep da2's counts (3 / 1)");
- the §5.1 table;
- §6;
- Appendix C C1;
- DA-COV-2;
- DA-LED-1b.

The da2 counts predate the review in the fixed cost (round-6 minor 6). That change moved piano (Q20) and voice jazz (Q21). I added the three missing courses to the ledger harness, with the same base tables, floors (classical Repertoire 4, the Range floor) and reviews on 4 of 7 days (`outR8_newcourses.txt`, `outR8_newpresets.txt`; minimum weekly count):

| Course, preset | follow | near | slow | switch | over | under | gated | focus |
|---|---|---|---|---|---|---|---|---|
| Guitar + Chord-melody 15 × 5 | **2** | 2 | 2 | 2 | 2 | 2 | 2 | 2 |
| Guitar + Chord-melody 10 × 3 | **0** | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Voice classical 10 × 3 | **0** | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Guitar + Chord-melody **20 × 5 / 15 × 3** | 3 / 1 | 3 / 1 | 3 / 1 | 3 / 1 | 3 / 1 | 3 / 1 | 3 / 1 | 3 / 1 |
| Voice classical **12 × 3** (also 15 × 3) | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 |
| Ear exam 15 × 5 / 10 × 3 | 5 / 1 | 5 / 1 | 5 / 1 | 5 / 1 | 5 / 1 | 5 / 1 | 4 / 1 | 5 / 1 |

**The causes:**
- **Guitar with Chord-melody** has 7 floor-3 or floor-2 axes, like piano, so it fits about 2 axes a day at 10 minutes with a review.
- **Voice classical** has Repertoire's 4-minute floor plus the vocal line: a Repertoire day holds Repertoire alone, and Harmony never fits in a 3-day week.
- The 1× label "you'll touch every skill" is false for both.

**Fix.**
- Guitar with Chord-melody: 3× = **20 × 5**, 1× = **15 × 3**. Voice classical: 1× = **12 × 3**.
- Update §1, §5.1, §6, Appendix C C1 and Q20 / Q21.
- Put all three courses in `ledger9` and in DA-LED-1b. No preset should "keep da2's counts".

### S4. The concept line: a bound that holds by construction, unmeasured throughput, and a second-concept rule that contradicts itself

**Where:**
- §3.6 "Which one" ("Bound: … at most n − 1 practice days (oldest first is a queue)") and "Source";
- §3.1 F order;
- §4.2 rules 5–6;
- §3.6 "Path speed" ("the path's pace is set by readiness … not by minutes");
- the §4.3 competing-concepts table;
- DA-CONCEPT-2.

**(a) The bound is built in.**
- Each area holds at most one ready concept, and `conceptRace9.mjs` serves ≥ 1 concept **every** practice day. That makes the maximum n − 1 = 8 automatic: it is 8 in every row, at every pace and in every profile.
- The model leaves out what can break the bound:
  - the wait for F (§3.6: up to 2 practice days before the reserve);
  - "coverable on today's input" (a voice concept on a no-mic day, a Touch concept without MIDI);
  - choose mode.
- DA-CONCEPT-2 asserts the bound as a test. On real input, it can fail.

**(b) The real cost is throughput, and it is unmeasured.**
- With a cap of 1 (or 2) concepts a day, an area whose level rises moves its current unit to the next section (§3.6 Current units).
- The unserved concepts of the old section are never ready again. PM §5.1 then closes them once the area level reaches their tier: ✓ without ever being introduced.
- `conceptRaceR8.mjs` counts the concepts **levelled past and never served**:

| Profile (the writer's) | daily 30, oldest first | daily 30, + second concept | 3× 15 × 5 | 1× 10 × 3 |
|---|---|---|---|---|
| Placed at Level 4, ~0.6 a day | 0.2 % | 0.0 % | 6.0 % | 28 % * |
| Placed, demand > 1 a day | **38.8 %** | **18.2 %** | 49 % * | 59 % * |
| Beginner, all areas unlevelled | **56.7 %** | **40.9 %** | 64 % * | 72 % * |

  \* The model levels areas on a calendar clock independent of pace, so the sub-daily cells overstate the loss. The daily cells stand.

  In the profiles the writer built to show demand above one a day, a beginner on the default plan never sees about half of the path's concept lessons. "The path's pace is set by readiness, not by minutes" is falsified there: the pace is set by the cap. The levelled-past rule decides what is lost.

**(c) The second concept is specified two ways, and it is not modelled.**
- §3.1 takes it **right after** the first concept, before the A7 minutes, the add-ons and the family dose.
- §3.6 takes it **after** the family dose, the Touch dose, the add-ons and Q17, before the edge share.
- §4.2 rule 5's precedence and rule 6's "F ≥ 4 after the concept line…" do not mention it.
- `ledger9.mjs` has one concept, so its cost to F (the ledger's correction room) and to the family dose is unmeasured. Its 5–7-of-7 room figure (`room.mjs`) is F ≥ 4 before any concept, with no A7 minutes.

**Fix.**
- Say what happens to a concept left behind when its area levels up. One option is a **catch-up queue**: served oldest first from F, or as the second concept, with "not yet introduced" kept distinct from ✓ on the path. The other is a deliberate decision, with the owner, that levelled-past concepts are skipped. The memory "pedagogy #1" argues for the first.
- Consider up to k concepts on days with room (k = ⌊F / L⌋, capped at 3).
- Pick one place for the second concept in the F order, and write it into rules 5 and 6.
- Model the F wait and the input gate in `conceptRace`. Put the concept line(s) in `ledger9`.
- Make DA-CONCEPT-2 assert a measured p95 and the levelled-past share, not n − 1.

### S5. Ear 20's path at 0.6–0.9 × today: a product regression decided inside DA, with an inversion

**Where:** §3.6 "Capacity under A3"; Appendix D A3 item 4 ("one path step per axis-day"); §14 ("No open owner question remains").

**Measured** (`outR8_pathspeed.txt`; path steps a week; today: 20 at Ear 20, 28 at Ear 25 or 30):

| Rounds a week | Ear 20, 1 step / axis-day | Ear 20, **≤ 2 steps / axis-day when room ≥ 2 × STEP_MIN** | Ear exam 20 (1 / ≤ 2) | Ear 25 (1 / ≤ 2) |
|---|---|---|---|---|
| 0 | 18 | **23** | 27 / 34 | 36 / 43 |
| 1 | 15 | **20** | 25 / 32 | 35 / 42 |
| 2 | 12 | **17** | 23 / 30 | 34 / 41 |

- The one-step-per-axis-day cap is DA's own choice. Neither PM nor ANALYSIS-PATH-ROLE asks for it.
- It makes the Ear path, which is the Ear course's content sequencer (A+ §6 item 3), slower than today at the preset.
- It is **slowest for the learners who promote fastest**: more rounds mean fewer path steps.
- PM v3 §3.2 readiness needs trials on ≥ 3 exercises at tier t, and new exercises arrive through those steps. So the slower supply can also delay the Ear level itself. The memory "close piano + ear first" makes this the owner's call.

**Fix.** Choose one:
- allow a second step on an axis-day with room ≥ 2 × `STEP_MIN`, which measures 17–23 a week at Ear 20 (today 20);
- raise the Ear preset to 25;
- put the trade-off to the owner as a question.

In each case, state it in §3.6 and Appendix D A3, and remove "No open owner question remains" if it goes to the owner.

---

## Minor notes

1. **Stale figures.**
   - §4.3 says "Q17: **121 000** cells" and "Ear rounds: **9 504 of 10 996**". `out9.txt` gives **115 280** and **4 752 of 5 498** (the v7 figures were left in).
   - `outL9.txt`'s Ear block is from an earlier run. The spec's figures match `outL9_ear.txt` and a fresh run, so regenerate `outL9.txt`.
   - §4.3's "222 … not counted as cases" sits next to `out9`'s "plan infeasible" wording. Say which Ear lengths these are.
2. **The 2.00 sub-daily maximum segment** comes from the `opens` profile at voice pop 15 × 5, not from "the cap's spill to the edge axis" (Appendix B00 #10, §9.8). No other profile exceeds 1.57.
   - The cause is a definition gap. "Normal minutes of a" (§3.1) is undefined for an axis that had no segment day in the trailing 28 records: an axis that is newly coverable after 7 records, or one returning from a long gate. The harness falls back to the floor, so the cap is 1.5 × the floor.
   - Define it: use the zero-deficit plan's minutes, as for the first 7 records.
3. **Citations.**
   - §9.1 (:552) still cites keyCoach.ts:1337–1338 as the two-take stop. The condition is at :1345.
   - The Basis says "44b6b444 (HEAD)". HEAD is 543f0c41. No `src/` or `supabase/` file changed since 91a44226, which I verified.
   - Every other citation I checked is correct at HEAD: workout2.ts (:54, :62, :64–65, :79, :234 / :264–275, :300, :317 / :323 / :338–345, :389, :422, :425, :433, :437, :451, :533, :946, :1003), keyIndex.ts (:191, :460–466, :735, :743, :873, :880), stages.ts (:418, :422), keyCoach.ts (:28–32, :1336–1340, :1345), path.ts (:862 / :876, :1707, :1923), ladderFacts.ts:148, pathMastery.ts:311, App.tsx (:1795 `rankHold(pathView)`, :2933), TaskBrief.tsx (:79, :123), Workout.tsx (:227, :353, :969), SessionEnd.tsx:177, SettingsScreen.tsx:66, SkillMap.tsx (:37, :440), AreaProgress.tsx:66, channelPlan.ts (:277, :328), generate.ts:395, sectionRank.ts:67, and the migration at :10; H2 :106, :128, :138–142, :228, :891, :1212.
4. **Words.** "The honest final rank" appears in DA-Q17-1 (:1103) and in the Q17 row (:1127); it should read "level" (PM A-DA).
5. **Device split and cold checks.** A device that replays offline from the start re-runs the check pass. The second take of each due check, within the hour, is then recorded as cold on a device that cannot know otherwise (H2:128, :139). That inflates N1L attempts and FSRS reviews.
   - Add a sync rule: a check take whose exercise already has a sounding take from another device within 1 h is marked warm.
   - Separately, the `switch` model's 80 % resume branch changes nothing by construction. Say so, or model a partial resume.
6. **TV I7b and G4 read "DA ledger beyond −15 %"**, and TV's Balance row says "§9.7 (over the §9.2 ledger)". DA §9.7 reads **raw wall minutes** against the records, not D or r. Align one of the two specs. With S1, keep Time and Touch out of "Assign {axis}" unless the plan can act on them.
7. **The review that yields at 10 × 3.** For the fast learner it yields on 30 % of review days. At T ≤ 10 the review is 2 minutes, so it is dropped whole on those days. State this beside the 30 %, or yield only every third session at 1×.
8. **DA-CONCEPT-2 and DA-SHAPE-3** both state concept waits ("≤ 2 practice days for minutes", "≤ n − 1"). Neither includes the other's wait. With S4, give one combined, measured figure.
9. **The `opens` profile and the weekly count.** Its weekly count of 0 at 12 × 3 and 15 × 3 counts the weeks before the axis opens. Count from its first coverable week, so that the profile tests something.

## Profiles checked

| Profile | Result |
|---|---|
| Follower, slow learner (1.0–1.2 ×) | 0.0000, \|r\| 0.000, reproduced. These follow from the rules, as the spec says. OK |
| Near follower | Reproduced: 0.012–0.073, \|r\| ≤ 0.174 |
| Under (early stopper) | **Breaks the promise under §1's order (0.61–0.73), with Time / Touch at −100 % and \|r\| 1.96** (S1) |
| Device split | 0.07–0.12 only under the harness's order and without the lines. With the S1 fix: ≤ 0.10, lines ≤ 0.15, \|r\| ≤ 0.33 |
| Over (Keep going) | Segments ≤ 0.170, but the Time / Touch lines reach −0.19 to −0.26, because Keep going never feeds a dose (S1) |
| Bursty (binge, lapse) | Binge ≤ 12 days and lapse 0.50, reproduced |
| Round decliner (always) | 0.0000, by construction at sub-daily paces (S2) |
| **Decline once, then accept** | **Never re-offered at Ear 15 × 5, Ear 10 × 3 or Ear exam 10 × 3** (S2) |
| Fast round-taker (30 %) | The review yields as stated, but the path slows to 12 a week at Ear 20 (S5) |
| Placed or beginner learner, high concept demand | 39–57 % of concepts levelled past and never introduced at the daily preset (S4) |
| Course switcher, cross-course | As round 7 found: accepted and stated (A8) |
| Tapping to keep the clock running | Closed by the idle guard on the budget route |
| Voice jazz 12 × 3 under stress (64 other seeds, 15 % early ends, reviews daily) | 1 for every profile. **Q21 holds** |

## Next round should see

- **S1:** one session order with doses ahead of the surplus and the side host placed by debt, and the harness cutting in that order; doses counted when fed; Time and Touch in the metric, or promised by count; DA-LED-10 bounding the device split, with the under learner's |r| reported.
- **S2:** a declined round re-offered at the next session, reserved from the segments; `declineonce` in DA-ROUND-1 at every Ear preset.
- **S3:** guitar with Chord-melody 20 × 5 / 15 × 3 and voice classical 12 × 3, all three missing courses in the ledger harness, and no "da2 counts" left.
- **S4:** a rule for levelled-past concepts, a measured levelled-past share, one F-order place for the second concept, and the F wait and input gate in the concept model.
- **S5:** the Ear path supply decided, either with the measured 2-step rule or as an owner question.
- Minor notes 1–9.
