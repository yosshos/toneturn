# Daily allocation: every skill, at a pace the learner chooses, kept in balance across days (v16.8, 2026-12-15)

Doc status: canonical — v16.8: the piano warm-up rotation has no Comping in Classical (SPEC-SOLO-PIANO v0.4 §0); the daily split by skill-map axis, the balance ledger, session hosting and the Ear round's minutes; v16 applied the pending amendments of PM v12, SPEC-LEVEL-TEST, SPEC-SOCIAL and TV v32, v16.1–v16.4 fix its four review rounds, v16.5 adopts PM v12.5's final A-DA-COV block, v16.6 restates the owner's 2026-12-01 streak rule, and v16.7 sets the owner's voice presets of 2026-12-06 (2026-12-06)

**Owner request (2026-11-29).** Today's practice (the workout and the time-first session) must be the complete answer for a learner who never browses the Practice screen.
- It splits the chosen time by skill-map axis.
- A learner who follows it practises **every axis** on a schedule they can see.
- Until now the workout split only technique and improvisation (`DAY_SHARES`, workout2.ts:422).

**Owner directions, same day.**
1. The learner chooses the trade-off between minutes and coverage by picking a **pace**. The app shows the minutes that pace needs, and what any other length means.
2. The daily-practice UI is revised in full (§10).
3. **Continuous rebalancing.** Learners play more, play less, or skip, and practice is never capped. A per-axis balance ledger keeps the target balance over time (§9).
4. **The path is a curriculum of concepts (Q18, decided 2026-11-29: model A+ of docs/ANALYSIS-PATH-ROLE.md).** Technique nodes on the path are derived from practice and never served; path minutes follow a **concept line**; `rankHold` is removed; ✓ comes from evidence (§3.6). The path is laid out in **level sections** (SPEC-PROGRESS-MODEL v4 §5).
5. **Time and Touch doses at short paces (owner, 2026-11-29; Q25).** 3× a week: one Time dose and one Touch dose a week. 1× a week: Time and Touch alternate weekly, one dose a week in total. The daily pace keeps 2 of each. The doses are reserved in the plan (§3.1 Fixed cost), and timing is still measured in every timed take (§3.4).
6. **Say the recommended minimum plainly (owner, 2026-11-29; Q26).** When a learner picks fewer sessions or shorter sessions than the course's recommended minimum, the app says what that minimum is, without blocking the choice (§5.4).

**Coordinator refinements** (to put to the owner; all in §9):
- measured practice in one unit (the segment's foreground wall time, credited up to its budget), not unmeasured minutes;
- the learner's explicit choices are honoured;
- diminishing returns within a day;
- the ledger is a pure function over the coverage rows.

**Basis.**
- SPEC-SKILL-MAP v7, SPEC-HOLISTIC-2 v20 (MEASURE-V20; N1L = H21), **SPEC-PROGRESS-MODEL v12.5 (PM, `497e4d1d`; its §14.1 A-DA-COV block is adopted verbatim, §3.6): its §3.3 owns every promotion-round rule (readiness over every eligible exercise, the cold rule, the SPRT, the growing cooldown, rounds only inside Ear sessions) (DA keeps only the minutes, §3.6); its §5 level sections, §5.1 closing rules (game steps "introduced"), §5.3 seal and its §13 A-DA block (v10 and v12 additions, A-DA-COV) are adopted**, **SPEC-TEACHER-VIEW v32.3 (TV, `6c57558e`): its §4.2 is the canonical home of the result kinds, the `test` kind (A-PM-3 steps 0, 0b, 5, 6), `streakDays`, `setDated(key, value, course?)`, `stubSessions(n, L)`, the dated weekly target, the locale week start and the global streak under per-course pace; DA points there (Appendix D)**, **SPEC-BADGES v13.8 (`579106f3`; it points to TV §4.2 for `streakDays` and the `test` kind, and its P04 reads `minutesOn(course, day)`)**, **SPEC-LEVEL-TEST v2.11 and SPEC-PLACEMENT v3.12 (`8a9fb91f`; test takes are never measured takes, §3.1)**, **SPEC-SOCIAL v2.6 (`579106f3`; the `weekStart` encoding, §11.2)**, ANALYSIS-PATH-ROLE (committed in `b090dffd`), SPEC-SCALE-SWITCHING v6.1, AUDIT-FRESH-ITEMS, SPEC-PRACTICE-SESSION, SPEC-KEY-SESSION-2 §5, SPEC-SPIRAL-PRACTICE, ANALYSIS-PATH-ROLE (model A+, owner-approved), and REVIEW-DAILY-ALLOCATION rounds 1–14.
- **Words.** "Area level" (PM §1) is what DA earlier called "rank": a high-water per area that never falls; Level 0–8 (voice to 7). Every DA threshold reads the area level: "Time / Touch ≥ Level 3", "F rungs below Level 5", "cell caps at Level 3". "Tier" stays the content tier of an item (T0–T8).
- **Code as of 58ef7831** (`git diff 58ef7831 HEAD -- src` is empty at HEAD 54d5ea84). Since v7's pin (91a44226) only src/cloud/cloud.ts (the paged download), src/engine/courseStart.ts, src/version.ts and the migration `20261220000000_toneturn_lesson_id_prefixes.sql` changed (0.150.3); none of them holds a line DA cites, so v7's citations stand (round 11 re-checked them); v11–v12 add src/engine/streak.ts:36–37 (`weekOf`), :70 (`WEEKLY_TARGETS` 3–6), :73 (`weekCovers`), :92 (`streakState`), src/storage/progress.ts:449 / :451 (`dailyMinutes`, `practiceDays`), :529 (`streakWeekly`), App.tsx:4727, PracticeDiary.tsx:299–303; two are corrected (round 7): keyCoach's two-take stop is the condition at keyCoach.ts:1345 (its comment :1337–1338), and `LEVEL_HOME` is SM's planned map, not code ("SM's `LEVEL_HOME`, to build"). Moved since v6's pin: keyIndex.ts `per` :873 and the weekday :880, the week-visit count `rungWeekVisits` :743 (`WEEK_VISITS` :735); stages.ts `SHARE` :418 and `ROTATION` :422; path.ts `tech` steps :862 / :876, the checkpoint's technique-part comment :1707, `checkpointParts` :1923. keyIndex.ts, keyCoach.ts, generate.ts and stages.ts live under `src/engine/drills/`; the other engine files under `src/engine/`, the UI files under `src/ui/`. Re-pin at build time.

**Verification (v15 harness).** v15's files are in `C:\Users\user\AppData\Local\Temp\claude\c436aed9916024df\7d95a6bd-c8e4-46b3-b5db-c36d5288cc2e\scratchpad\da16\`, v14's in `da15\`, v13's in `da14\`, v12's in `da13\`, v11's in `da12\`, v10's in `da11\`. Run the `.mjs` files with `node <file>`; a `tests\*.test.ts` file with `npx vitest run --root / --silent=false <absolute path to the file>` from the repo root. v11's and v10's files are listed first; v9's (`da10\`), v8's (`da9\`) and v7's (`da8\`) are kept for the history rows.

| File | Built on | What it adds | Output |
|---|---|---|---|
| **`da16\shape16.mjs`** + `fcheck.mjs` | `shape14.mjs` | a round block of its own length (`o.round.minutes`: 3 first, 5 retry), its F test, reservation and review yield | `fcheck.mjs` output (§5.1) |
| **`da16\skipretry16.mjs`**, `skipinst16.mjs` | the round-14 reviewer's `r14/skipretry.mjs` | the 1× criterion with retries decided per round (`RETRYP`), planned at 5 min, PM v9 retry lengths (`RL=sprt`); the instrument and Voice 1× presets with a rotated plan | `outRetry3_*.txt`, `outRetry5_*.txt`, `outRetry7_*.txt`, `outSkipInst3.txt` (regenerated in one run each) |
| **`da16\ledger16.mjs`**, `ledger16w.mjs` | `ledger15.mjs`, the reviewer's `r14/ledger15w.mjs` | the retry share; Ear 15 × 3 and Ear 25 as presets; the two-course learner with area-scoped warmth (`WARMAREAS`) | `outEar15x3.txt`, `outEar25daily.txt`, `outWarm_*.txt` |
| **`da15\ledger15.mjs`** | `ledger14.mjs` | v14: an item-blocked day is not a wait (no reservation) and does not age the 7-day close (`ITEMAGE=1` for v13's rule); Ear and Ear exam 12 × 3 as presets (`L1X`) | `outItem15_*.txt`, `outExam12x3.txt`, `gridE15_*.txt` |
| **`da15\skipseeds15.mjs`** | the round-13 reviewer's `r13/skipseeds.mjs` | 200 seeds per preset at the real cadence (`SUB=1` 3 a week, `SUB=5` 5 a week, daily), normal and heavy, `SKIPMODE=interrupt` | `outSkip3*.txt`, `outSkip5*.txt`, `outSkip7*.txt` |
| **`da15\stub15.mjs`** | the round-13 reviewer's `r13/stub.py` | the streak across a week-start change, DA planning `stubSessions` | `outStub15.txt` |
| **`da15\run14.mjs`** + `shape14.mjs` | da14 | counts rule 2's fallback first visits by course kind | `out15.txt` |
| **`da15\tests\streak15.test.ts`** | `streak13.test.ts` | the daily → 1× row from a daily follower | `outStreak15.txt` |
| **`da14\shape14.mjs`** + `run14.mjs`, `worked14.mjs` | da11 `shape11.mjs` / `run11.mjs` | v13: **the Ear round first** (before the check pass, the fallback visit and the review; `ROUNDFIRST=0` for the old order), asserted in the sweep; PM v8 round lengths in the skip share, `SKIPMODE=interrupt` (a call ends the session); Ear 10 / 15 in the 56-day runs; guitar pop at 20 × 5 / 12 × 3 | `out14.txt`, `out14_interrupt.txt`, `out14_roundafter*.txt`, `outW14.txt` |
| **`da14\ledger14.mjs`** | `ledger13.mjs` | the item rule (`NEX`, `PDUE`; no round on a day with < 2 exercises free of a due check) | `outItem_n*_p*.txt` |
| **`da14\midweek14.mjs`** | the round-12 reviewer's `r12/midweek.mjs` | 12 mid-week pace changes, both directions, both week starts, the day rule and the lowest-target rule | `outMidweek14.txt` |
| **`da13\ledger13.mjs`** | the round-11 reviewer's `r11/ledgerR11.mjs` (= `ledger12.mjs` + `callLater`) | v12: **PM v8's round** (α 0.05, the growing cooldown 3 · 2^(k − 1) days per area after a failed or closed round, `PMV=7` for the old rule); **the 7-day close by date**; **one "Later" on a resumed round makes it a pick**, taken only at a session's start (`PTAKE`); **the review never yields to a resumed round** (the wait count reset at an abandonment); **a Custom plan equal to a preset takes the preset's weekly target**; 3–7 days | `outR_*.txt` (256 seeds), `outEar13.txt`, `outEarFresh1000–4000.txt`, `gridP0–5.txt`, `gridE2_0–1.txt`, `gridEnder*.txt` → `outGrid13.txt` (`gsum13.py`), `outEnder2x10.txt` |
| **`da13\tests\streak13.test.ts`** | the reviewer's `r11/tests/streakR11.test.ts` | a reference model of TV v22–v24's streak rules (dated target, locale `weekStart`), pace changes in both directions, 200 followers on random days per week start; `DATEMODE=week` for TV v22's change week as written | `outStreak13.txt` |
| **`da12\ledger12.mjs`** | the round-10 reviewer's `r10/ledgerR10.mjs` (= `ledger11.mjs` + 4- and 6-day plans + `CBUDFIX`) | v11: **`doseClass` / `doseQuota(course, sessions, minutes)`** (one function; `QUOTA=target` reproduces v10's implicit rule); Custom plans (target 0: the weekly count projected with the plan's doses reserved), 2–7 practice days; **the concept line's budget after the warm-up, check pass, review and doses** (`CBUDFIX` default); **the round per PM v6 §3.3**: SPRT with α_k = 0.05 · 0.5^(k − 1) per area over the lifetime, 9 s an item capped at 11 s, a 20 s brief, the 7-day close without a pass, "Later" on a resumed round, the 3-day cooldown; profiles **`aheadaway`**, **`aheadlater`**, **`honest05`** (true q 0.5) and `interrupt`; `quitlose` removed | `outL12_daily.txt` (one run), `outL12_ender_daily.txt` (the habitual ender), `outL12_sub0–4.txt`, `outR_*.txt` (256 seeds, round profiles), `grid_d2–7.txt` → `outGrid12.txt` (`gsum.py`) |
| **`da12\tests\streakpace12.test.ts`** | the reviewer's `r10/streakpace.test.ts` | the real `streakState` with `weeklyTarget` = the pace's days, 2–7 days a week, and one missed session | `outStreak12.txt` |
| **`da11\ledger11.mjs`** | the round-9 reviewer's `r9/ledgerR9.mjs` (= `ledger10.mjs` + CFED, RULE3, CFIRST, DOSERES, DOSEPRE) | v10 defaults: **the owner's dose quota** (daily 2 / 2, 3× 1 / 1, 1× alternating; `QUOTA=v9` for the old 2 / 2), **reserved** at 3× and 1× (`DOSERES`), yielding when the week has no spare session (`DOSEYIELD`); **the concept line right after the doses** (`CFIRST`) and **dequeued only when fed** (`CFED`); **rule 3's cut order** (`RULE3`); **the warm-up, check pass and review timed before the doses** (`DOSEPRE`); the PM v5 abandonment rule with a real SPRT, profiles **`quitlose`** (PM's quit-when-losing policy) and **`interrupt`** (3 % per item); per-week dose counts against the quota; the derived `pNoF` | `outL11_daily.txt`, `outL11_sub_part0–5.txt`, `outL11_subY0–4.txt`, `outL11_seeds1000–4000.txt`, `outL11_below.txt`, `outL11_eardaily_ab.txt`, `outL11_gpop_*.txt`, `outL11_yield.txt` |
| **`da11\conceptRace11.mjs`** | `conceptRace10.mjs` | rule `v10` (no pre-pass, concept line after the doses, dequeued only when fed), `v9last` (v9's placement), stop models `under` and `ender` (every session ends at 0.4–0.7 T), the session position of the line, `pNoF` from `ledger11` | `outConcept11.txt` (`_v9pnof`: v9's assumed pNoF) |
| **`da11\tests\pathspeed11.test.ts`** | `pathspeed10.test.ts` | Ear strengthen answers a week at 1 and 2 path steps per axis-day | `outP11.txt` |
| **`da11\run11.mjs`**, `worked11.mjs` + `shape11.mjs` | da10 | the shaper with the concept line after the doses | `out11.txt`, `outW11.txt` |
| **`ledger10.mjs`** | the round-8 reviewer's `r8/ledgerR8.mjs` (= da9 `ledger9.mjs` + switches) | v9: **the session order of §1** (doses ahead of the segments, the side host placed by debt) in every cut; doses counted only when fed; a declined round re-offered and reserved from the segments; two concepts a day in one F place; **every course × style** (15 profiles, piano pop, guitar classical, bass pop and drums jazz-main added) at its daily, 3× and 1× presets, and the lengths below them; Time / Touch reported for every profile, and the weekly count of fed doses; `opens` counted from the axis's first week; `ORDER=v8 / spec8` for the old orders | `outL10.txt`, `outL10_*.txt` |
| **`conceptRace10.mjs`** | the reviewer's `r8/conceptRaceR8.mjs` | v9: the F wait and its 2-day reserve, an input-gated area, the pre-pass rule, ✓ by evidence, a catch-up variant and k ≤ 3; the share of concepts **levelled past before they were introduced**; a catalogue-sized profile | `outConcept10.txt` |
| **`tests\pathspeed10.test.ts`** | the reviewer's `r8/tests/pathspeedR8.test.ts` | Ear path supply at 1 and **≤ 2 steps per axis-day**, 0 / 1 / 2 rounds a week, with and without a 10 % input gate | `outP10.txt` |
| **`run10.mjs`** + `shape10.mjs` | da9 | the sweep, worked days and carried-check runs on the v9 shaper (guitar classical, bass pop, drums jazz-main added) | `out10.txt` |
| **`run9.mjs`** + `shape9.mjs` | da8 | v8: §3.5's **ordered key** in the sub-daily carried-check runs; no Ear checkpoint concept; the Ear preset criterion; voice jazz 12 × 3 and 15 × 3; 293 920 sweep cases | `out9.txt` |
| **`ledger9.mjs`** | da8 `ledger8.mjs` and the round-7 reviewer's `r7/ledgerR7.mjs` | v8: the ordered-key rotation; the **sequential Ear round** (10–30 items, 8–11 s an item, never cut by the budget, its clock its P and C); a **declined** round (P = 0, offered again from F only); the review yielding to a reserved round at most every other Ear session; a **real device split**; "fed" by the budget route only when the idle guard does not bind; profiles `skipround`, `ROUNDP`, `REVALL`, `ROT=sum` | `outL9.txt`, `outL9_*.txt` |
| **`conceptRace9.mjs`** | the reviewer's `r7/conceptRace.mjs` | Several areas' concepts competing for the concept line: v7's lowest-level rule vs v8's oldest-ready rule, with and without a second concept on days with room; placed areas at their placed section; 4 paces, 4 profiles, 64 seeds | `outConcept9.txt` |
| **`tests\pathspeed9.test.ts`** | the real `suggestWorkout` | Ear capacity with the round's minutes on 2 of 7 days and the confirmation session cap | `outP9.txt` |
| `shape8.mjs` + `run8.mjs` | da7 and the round-6 reviewer's `r6/subdaily.mjs`, `earF.mjs` | The v7 rules (§4): the **Ear promotion round** (from F; reserved after one session's wait, the review yielding first) and the Ear checkpoint as a concept line; Q17 cells drawn only from exercises with no due check; presets; 313 940 sweep cases; daily carried-check runs; **sub-daily carried-check runs** with the A7 guard and the **pull-in** rule, normal and heavy load; sub-daily Voice; the concept wait; a **route model** of "offered" | `out8.txt` |
| `worked8.mjs` | `shape8.mjs` | The §4.3 worked days, the 1-minute check fallback and the round included | `outW8.txt` |
| `ledger8.mjs` | da7 `ledger7.mjs` and the reviewer's `r6/ledgerS.mjs` | A **take-level** simulation: each piece is played take by take at the learner's own speed; the planner ends pieces at the budget (the running take finishes) or by keyCoach's two-take stop; credit is W* (§9.1); **"fed" is decided by take count**; reviews in the fixed cost; the Ear round and checkpoint; profiles `slow` (speed 1.0–1.2 ×, 1.0–1.6 ×) and `switch` (a second device that resumes the synced clocks, or replays offline); the day-and-axis clamp; 32 seeds | `outL8.txt`; variants `outL8_*.txt` |
| `tests\pathspeed8.test.ts` | the real `suggestWorkout` | Path speed today vs A+, with the Ear capacity counted under A3's precedence | `outP8.txt` |
| `da5\size5.mjs` | the reviewer's jsonb estimator | The cover row's size (v6 estimate kept) | `da5\outS.txt` |

**What the harness measures and what it builds in.** The follower's 0.0000 in §9.8 is a consequence of the rules, not an input: planner-ended pieces count their budget (§9.1) and a planned segment that ran to its budget is fed (§11.1). The take-level model shows where that stops: a learner who ends pieces early (the near follower), the v6 "fed" rule with a slow learner (`outL8_fedv6_slow.txt`), and a replaying second device without the day clamp (`outL8_switch_surplus.txt`). The route model derives "offered" from the trigger rule and the route a learner takes that day; only the profile's route choice is an input.

---

## 0b. What changed from v16.6 (owner decision 2026-12-06): changelog

| Source | v16.7 change | Where |
|---|---|---|
| **Owner 2026-12-06** (SPEC-VOICE-2 §4.4 release gate) | The voice presets are lengthened (at most +5 min) so that each of the 7 voice areas (SPEC-VOICE-2) keeps its weekly count: **daily jazz 25 (unchanged), pop 20 → 25, classical 25 → 30; 3× 15 × 5 → 20 × 5 (every style); 1× pop 10 × 3 → 15 × 3, jazz / classical 12 × 3 → 15 × 3**. Measured in the app's harness (`tests/voice2Da.test.ts` DA-COV-1…3: `daPlan` day by day, 4 weeks, profiles new / bit / well / songs): the old presets left 14 cells short; the smallest lengths that hold are daily jazz / pop 24, classical 26; 3× jazz / pop 17, classical 18; 1× 11, rounded up to the 5-minute grid on which a pace is stored (`paceOf`; a 12 reads back as 10). With them no cell is short and the voice daily plan is on (`VOICE_DA_ON`). The other columns of the voice rows are the older measurement and are not re-run | §5.1 table |

## 0a. What changed from v16.5 (owner decision 2026-12-01): changelog

| Source | v16.6 change | Where |
|---|---|---|
| **Owner 2026-12-01** (TV v32.5 §4.2) | The restated test rule now says a level test's row **makes a streak day** (every row but `reward` keeps the streak); it is still no practice day, no measured minutes and no plan credit. DA's own rules are unchanged | §3.1 "Measured take" |

## 0. What changed from v16.4 (PM v12.5's final A-DA-COV block): changelog

| Source | v16.5 change | Where |
|---|---|---|
| **PM v12.5 §14.1 A-DA-COV** (adopted verbatim) | The working tier (PM §3.4 grouping; no level: the lowest content tier; a `placedTier` above the level: the content tier at or above it; otherwise no working tier), **open** once the first Path unit holding one of its eligible exercises is reached; **least-covered first, never stopping until the tier is ready**: the first 5 Ear-dose picks of each area segment in each Ear session, ascending weighted n_e, ties at random; DA's condition becomes **"the area's working tier is open and not ready"**. **Ear Improvisation has no working tier today** (every `call-response` item is two-choice); v16.2–v16.4's "Improvisation with no level → T1" and the grouped Improvisation examples are withdrawn | §3.6, Appendix D A3 item 5 |
| Coverage-selection TODO | Filled by the block above (least-covered first, until ready) | §3.6, A3 item 5, DA-COV-EAR-1 |
| The coverage fixture | DA-COV-EAR-1 rewritten to PM's fixtures (T3 never T8; Melody L6 → L8; path-driven learner ready; Improvisation with no level gets no picks). PM gives no N / M, so **N and M are harness-derived bounds from `gate17`** (PM's harness) for the fixture's cell, recorded in `outCov17.txt` | DA-COV-EAR-1 |
| Open relays | The PM v12.2 selection relay and the working-tier relay are closed (PM v12.5 §14.1) | §14, Appendix D |
| Pins | PM v12.5 `497e4d1d`, BADGES v13.8 / SOCIAL v2.6 `579106f3`, LT v2.11 / PL v3.12 `8a9fb91f` | header |

### 0.000000000000 v16.4 (review round 4 minor pass) changelog

| Finding | v16.4 fix | Where |
|---|---|---|
| 1 | **The non-game term has its own clamp:** C = credit([fed ? min(Σ guard(W*), Σ B) : 0] + min(Σ guard_g(G*), Bg)) + unplanned; the outer clamp is gone (redundant). New DA-GAME-1 case: fed on two devices, game skipped → C = credit(2) = 2 | §9.1, DA-GAME-1 |
| 2 | Every line describing the old clamp updated (§9.1 Across devices, §9.3a, §11.2); **`geff10` = Σ over the game's answers of min(active seconds, 2 × cost_g) / 10 s**; **a cell without the game pair counts the pair as 0 in the max-merge**, and the pair is written only when non-zero; the instrument heavy case has **9** axes; rule 8 says **one game block per day** | §9.1, §9.3a, §11.2, rule 8 |
| 3 | `leaveOut` removal: every test literal loses `leaveOut` (`npx tsc -b` lists them; 41 files); `validateTemplate`'s `ok.leaveOut` is dropped and tests/workout2.test.ts:86 asserts an `area` block is kept; tests/drumKit.test.ts:164 drops its `leaveOut` assertion and its `base` field (:154); only tests/courses.test.ts:76 asserts Voice's `noSing: false` | §8, DA-LEAVE-1 |
| 4 | The Improvisation grouped-tier case runs on a **fixture tier table** (T4 = T5 = ∅, T6 = 2); §3.6's example reads "once Improvisation content exists"; the PM §3.4 relay is answered by PM v12.2 §3.4 | §3.6, DA-COV-EAR-1, §14, Appendix D |
| 5 | Pins: PM v12.2 / BADGES v13.6 `66670523` (DA now pins BADGES v13.7), TV v32.3 `6c57558e`, SOCIAL v2.5 / LT v2.9 / PL v3.10 `7d5a961b` | header |

### 0.00000000000 v16.3 (review round 3) changelog

| Finding | v16.3 fix (the reviewer's fixes) | Where |
|---|---|---|
| **1 (major)** the cover cell could not separate the game term; no game clamp | **The cell gains `gcred10` / `geff10`** on game axes (`takes.fed.eff10.cred10.wall10[.gcred10.geff10]`; `cred10` / `eff10` are the non-game pieces only), so C is a pure fold of the rows; **the game term is clamped by its own plan**: C = credit(min([fed ? Σ guard(W*) : 0] + min(Σ guard_g(G*), Bg), Σ B + Bg)); the 16 KB bound re-checked (≈ +1.0 KB worst case, under the bound on Ear and Voice); DA-GAME-1 covers the unfed day with a second-device replay (C = credit(Bg) = 3) and a cell round-trip (4.5 and 3) | §9.1, §11.2 row and Size, DA-GAME-1, DA-SYNC-2 |
| 2 | Improvisation Level 3 → **the T4–T6 group** (T4 and T5 have no content until the ABRSM G5 answer lands; then T5); the fixture uses "the next content-bearing tier above 3 (T6 today)"; **relay to PM §3.4**: `call-response`'s four levels are all two-choice (topicsSkills.ts:449–470; level 4 placed at placement.ts:167–170), so Improvisation T1–T3 have no round-eligible exercise on today's code | §3.6, DA-COV-EAR-1, §14, Appendix D |
| 3 | `SuggestInput.leaveOut` is **dropped** with its App.tsx:2984 argument (unread); **`PathInput.leaveOut`** (path.ts:206, :925; written at Path.tsx:170 and courses.ts:230) is dropped; tests/courses.test.ts:76 and tests/drumKit.test.ts:164 are rewritten to assert `noSing: false` for Voice | §8, DA-LEAVE-1 |
| 4 | Pins: TV v32.3 `6c57558e`, BADGES v13.6 (v13.5 `b29b7bcb`), SOCIAL v2.4 `623c4284`, LT v2.8 / PL v3.9 `2d4ba0fa` | header |

### 0.0000000000 v16.2 (review round 2) changelog

| Finding | v16.2 fix (the reviewer's fixes) | Where |
|---|---|---|
| **1 (major)** C > P on game days | **One `credit` over the axis's day total:** P = credit(Σ B + Bg), C = credit(min([fed ? Σ guard(W*) : 0] + Σ guard_g(G*), Σ B + Bg)), the game term inside the cross-device clamp; **the game minutes Bg are in P and in the plan record** (`<m>g<g>` per axis); the game block is a P/C-only line; **a game answer costs 15 s** (or the game's own per-answer constant). Worked example below: P = C = 4.5 on a 5-minute hosted Ear segment | §3.1 Line, §9.1, §9.2, §9.3a, §11.2 record, DA-GAME-1 |
| **2 (major)** content-less working tier | **The working tier is defined through PM §3.4's grouping**: the lowest content-bearing tier above the level with the content-less tiers grouped into it; null level: above −1; a placed area: at or above its placed tier. Examples: Melody L6 → T8 (T7 grouped), Improvisation L3 → T5 (T4 grouped), Theory or Improvisation with no level → T1, Level 2 → T3. **The selection rule** (which exercises, when the service stops) is **per PM §3.2 (v12.2), TODO** until PM lands; an open relay | §3.6, Appendix D A3 item 5, DA-COV-EAR-1, §14 open items |
| 4 | Rule 8's lead sentence: the game block hosts part of the segment when the game part gets ≥ 3 (segment ≥ 5 Ear, ≥ 6 Voice); DA-SHAPE-2's sweep and §4.3's game-host counts are to be re-run under it | §4.2 rule 8, DA-SHAPE-2 |
| 5 (coordinator's ruling) | **The vocal warm-up does not count toward the non-game part**: a Range segment hosting `runcatcher` needs warm-up + 3 + 3 minutes | §4.2 rules 1, 8 |
| 6 | Leave-out sites added: writers TodayExtras.tsx:32 / :40 and Onboarding.tsx:110; reader courses.ts:230; `Intake.leaveOut` dropped (intake.ts:36, Intake.tsx:312, Onboarding.tsx:104); `SuggestInput.leaveOut` (workout2.ts:83) renamed `outOfCourse` | §8, DA-LEAVE-1 |
| 7 | DA-COV-EAR-1 names its harness (`da17\cov17.mjs`, built on PM's `gate16`); N and M are **TODO** until PM's rerun gives numbers (N ≥ 2 by construction) | DA-COV-EAR-1 |
| 8 | "worded as PM v12.1" → PM v12.1 §3.2 condition 1 plus the working-tier relay (Appendix D) | §3.6, Appendix D |
| 9 | Pins: PM v12.1 `2369783f`, TV v32.2 (working tree; v32.1 `6e67afa6`), LT v2.7 / PL v3.8 / SOCIAL v2.3 `2951bc70`, BADGES v13.5 | header |

### 0.000000000 v16.1 (review round 1) changelog

| Finding | v16.1 fix (the reviewer's fixes) | Where |
|---|---|---|
| **1 (major)** game-hosted segments | **C gains a game-block term**, credited whether or not the axis was fed, and the game piece leaves the segment's `W*`; **"ran to its budget" and the idle guard are judged on the segment's non-game pieces only** (game answers never enter E); **the non-game part is sized to reach `minTakes` by count**: ≥ max(2, ⌈`minTakes` × cost ÷ 60 + brief⌉) minutes (Ear 2 for 6 answers, Voice 3 for 3 takes), the game block takes the rest and is planned only when it gets ≥ 3; DA-GAME-1 asserts the follower's hosted axis is fed, counted and \|r\| = 0.0000 over 56 days, on Ear 30 and Voice 30 | §4.2 rule 8, §9.1, §9.3a, §11.1, DA-GAME-1 |
| **2 (major)** coverage tier | A-DA-COV targets **the area's working tier: the lowest tier above the area level that is not yet ready (PM §3.2)**, the same wording as PM v12.1; DA-COV-EAR-1 rewritten (q 0.85, Ear 25 daily, a with / without-rule pair, an L + 3 exercise never picked) | §3.6, Appendix D A3 item 5, DA-COV-EAR-1 |
| 4 | "PM v10's gate" → "PM v12 §3.3's gate" | §3.6 |
| 5 | The coverage picks are **strengthen answers only** (the path keeps its item-4 steps), **5 per under-covered area segment**, in §3.6 and Appendix D alike | §3.6, Appendix D A3 item 5 |
| 6 | Leave-out: the `pathLeaveOut` readers (path.ts:932, :933, :1133, :1314 via Path.tsx:170; App.tsx:2975 `validateTemplate`, App.tsx:2984 / :2989, :3376) and writers (SettingsScreen.tsx:211–214, Intake.tsx:328 / :498–501, App.tsx:4000 `WaitingAsk` "Leave out") are named; a `voice` entry migrates once to `noSing: true`, then `pathLeaveOut` is cleared; DA-LEAVE-1 checks both | §8, DA-LEAVE-1 |
| 7 | The rounds-only-in-Ear-sessions rule is labelled **PM v11 review M8 (§3.3 Offered)**, not the owner's M8 | §0 v16 row, §3.6, rule 2a |
| 8 | Pins: TV v32.1 (working tree; v32 `f2ba6b37`), SOCIAL v2.2, LT v2.6 / PL v3.7 (`f97e6993`), BADGES v13.4 | header |

### 0.00000000 v16 (the pending amendments) changelog

| Source | v16 change | Where |
|---|---|---|
| **Pins** (PM m11) | Re-pinned to PM v12, TV v32, BADGES v13.3, LT v2.5, PL v3.6, SOCIAL v2.1 and SPEC-SCALE-SWITCHING v6.1; DA's stale "PM v9, v10 in progress" pins and its TV v27 / v28 pointers in normative text now read PM v12 and TV v32; a `Doc status:` line | header, §3.1, §3.6, §8, §11.2, §13, Appendix D |
| **PM M1** (DA:257) | **A game result is not a measured take.** Games never count toward any level and never tick a Path step, so the "Measured take" definition drops "or a game result" | §3.1 |
| **PM M6** | In an Ear session a `game` block fills **balance minutes only** (its clock is P and C on its axis; it never feeds readiness, `minTakes`, "fed" or the weekly count), and the axis keeps **at least one short non-game Ear item** (≥ 1 min) that day; Voice game blocks follow the same accounting (a consequence of M1) | §4.2 rule 8, §9.3a, §11.1, DA-GAME-1 |
| **PM M9** | **Leave-out applies to modes and hardware only** (no microphone, no singing, no MIDI); a whole area is never left out; less of an area is the pace, the tilt or the focus | §3.1 Coverable axis, §8 Leave out, DA-LEAVE-1 |
| **PM v11 review M8** (§3.3 Offered) | Rounds are planned only inside Ear sessions; Home may show PM's round card, which starts an Ear session opening with the round | §3.6, rule 2a |
| **PM §5.1** (game steps) | DA §3.6's "game steps take their status from the game's tier" is replaced: a game step shows **"introduced"** once played at its tier, never closed, done for the seal, never toward a level | §3.6 |
| **A-DA-COV** (PM §3.2 condition 1) | While an area's highest not-yet-ready tier (v16.1: **the working tier**, the lowest not-yet-ready tier above the area level) has an under-covered eligible exercise, **the first 5 Ear-dose picks of each Ear session go to that tier's least-covered eligible exercises**; fixture: a path-driven learner becomes ready | §3.6, Appendix D A3 item 5, DA-COV-EAR-1 |
| **PM A-DA v12** (SkillMap) | SkillMap's "Recommended next" reads DA's `lag` choice | §3.2 |
| **Daily unset wording** (TV relay; PM open relays) | Daily is **`target: 7`**, written explicitly, never "unset" (readers still treat unset, 0 and 7 as daily) | the S2 row (v10 changelog), §8, Q28 |
| **TV relay** | `setDated(key, value, course?)`: a global writer with no course writes for the active course only; `dailyMinutesLog` is seeded per course; `stubSessions(n, L)` cited from TV §4.2 (the ask closed) | §8, §11.2 |
| **SOCIAL v2.1 §9.4** | `weekStart` is stored as an integer 0..6 (0 = Sunday), in the synced settings, `weekStartLog` and the cover row's `ws`; `streakState`'s covered days by reason are TV's (SOCIAL §9.2) and DA reads none of them | §3.1, §8, §11.2 |
| **LT v2.5** | No DA amendment: LT's "DA §3.2" for measured takes means §3.1's definition, which already excludes test takes | — |
| Open items | PM v10's round items and PM's "known from your playing" tag are closed (PM v12 §3.3, §5.1); BADGES' P04 relay is closed by BADGES v13.3; the H2 v21 note stays open | §14, Appendix D |

### 0.0000000 v15 (round 14) changelog

| Review item | v15 fix (main-session decisions as stated) | Where |
|---|---|---|
| **Rules** | **PM §3.3 is the sole owner of every promotion-round rule** (cold, area-scoped; the item floor; the clocks; carried checks; waits; the 4.5-minute retry). DA removed every restated round rule and the "PM wins where they differ" clause, and keeps only the minutes | §3.6, rule 2a, DA-ROUND-1, Appendix D |
| **S1** retries | **A retry is planned at 4.5 min (a 5-minute block)**, with its own F test, reservation and review yield. Re-measured: the Ear daily criterion fails at 20 (F = 4) → **Ear 25 (Q32)**; the 1× criterion (200 seeds, retry share 0.5) fails Ear 12 × 3 (9.0 %) → **Ear 15 × 3 (Q31, 0.0 %)**; Ear exam 12 × 3 (1.0 %) and 20 stay; 15 × 5 0.0 % | §3.6, §5.1, Q31, Q32, DA-OFFER-2 |
| **S2** two-course learner | Re-measured under PM's area-scoped cold rule: at half of Ear sessions after the instrument, rounds unchanged (399 vs 409), no close; always-instrument-first no longer stops unrelated areas, but the warmed area's own round never becomes cold (PM's to mitigate) | Appendix D |
| **S3, S4** | Covered by PM §3.3 (the level-test warmth, the clocks); DA points there | §3.6 |
| Minor 1–9 | All folded (Appendix B00000000000) | — |

### 0.000000 v14 (round 13) changelog

| Review item | v14 fix (main-session decisions as stated) | Where |
|---|---|---|
| **S1** item-blocked days | **Not a wait for minutes**: never reserves the round, and does not age PM's 7-day close or cooldown (their clocks count only offerable days; a PM note); `ledger15.mjs` implements it. Waits restated as measured: item rule off ≤ 1 / 1 / 2; normal ≤ 3 / 5 / 5; heavy ≤ 15 / 23 / 18 sessions; decline-once re-offer max 4–5 normal, 11–17 heavy; the old 1 / 1 / 2 claim withdrawn. Closes by date for `interrupt`: 0 at normal load; 8 at Ear 12 × 3 under heavy load (24 when blocked days aged) | §3.6, rule 2a, DA-ROUND-1, §14, Appendix D |
| **S2** one 1× criterion | 200 seeds at the real cadence; a preset passes when ≤ 5 % of early-stopper runs exceed H2's gate. Ear 12 × 3 1.5 %, **Ear exam 10 × 3 11.0 % → 12 × 3 0.0 % (Q30)**; 15 × 5 and the daily 20 0.0 %. 12 × 3 is a preset in the harness. **The call-ends-session worst case** (73–99 % of runs above the gate) is closed by the main session's **check carry-over** (the planned checks open the next session, before any round): 0.0–0.5 % at the presets; the resume waits one more session (12 × 3: median 2 → 5 days) | §5.1, Q29, Q30, DA-OFFER-2 |
| **S3** one `stubSessions(n, L)` | DA points to TV v27 §4.2's shared function and plans exactly it; per-axis counts and the dose quota scale from it. Stub rows in DA-STREAK-1 (C): the 6-day he / IL release stub and the 1-day reverse, n 3–7: 0 freezes, 0 breaks | §11.2, DA-STREAK-1 |
| **S4** cold everywhere | No measured Ear-evidence take, any course (PM §3A included), in the previous 8 h nor earlier that `dayZone` day; every start (planned, pick, re-offer, resume, card row); a merge rule marks a round warm after another device's Ear take; a day that turns warm drops the reserved round. Fixtures (2)–(2d) | §3.6, rule 2a, DA-ROUND-1, Appendix D |
| Minor 1–12 | All folded (Appendix B0000000000) | — |

### 0.00000 v13 (round 12) changelog

| Review item | v13 fix (main-session decisions as stated) | Where |
|---|---|---|
| **S1** one Ear session order | **The round first** on Ear, written once (§1, rule 3, §9.4) and applied in rule 2's fallback (the fallback visit follows the round), §4.3, §7, DA-SHAPE-2/3, DA-WARM-1. **Re-run, not hand-edited:** the sweep (`run14.mjs`, 333 520 cases, **0 errors** with round-first assertions), the worked days (`outW14.txt`, days 17–18 added) and DA-OFFER-2's skip share with PM's round lengths: **0.0 % everywhere except Ear 10 (10.8 %) and Ear exam 10 (2.3 %)** for the early stopper; **Ear's 1× moves to 12 × 3 (Q29, main session): 0.0 %**; a call that ends the session: 10.5–22 % on Ear (worst case, stated) | §1, §4.2 rules 2–3, §4.3, §7, §9.4, DA-SHAPE-2/3, DA-WARM-1, DA-OFFER-2, §14 |
| **S2** one definition of cold | A round, a pick, a re-offer or any other card row starts only if the learner made **no measured Ear-course take earlier that day**; a second session the same day offers none; the first-open card's other rows wait for a later day (one round a day). Fixtures in DA-ROUND-1 | §3.6, rule 2a, DA-ROUND-1, Appendix D |
| **S3** a mid-week pace drop | **The change week is judged by its lowest target in force** (TV v24 §4.2, canonical; DA points there). `midweek14.mjs`: 12 mid-week changes in both directions, from a 4-week streak, both week starts: **0 broken, 0 freezes** (day rule: freezes in 49–73 % of lowering runs, 4 → 3 broken in 16 %) | §8, DA-STREAK-1 |
| Item rule (main session) | Fewer than PM's 2 exercises free of a due check at the tier → no round that day; measured 5–16 % of round days (modelled supply 3–4 exercises, p 0.25) | §3.6, rule 2a, DA-ROUND-1 |
| Minor 1–11 | All folded (Appendix B000000000) | — |

### 0.0000 v12 (round 11) changelog

| Review item | v12 fix (main-session decisions as stated) | Where |
|---|---|---|
| **S1** a pace change re-scored the streak | **The weekly target is dated** (TV v22 §4.2, canonical; DA points there): entries take effect from their own day (`targetOn`), the log is seeded, and P04's minutes are dated the same way (`dailyMinutesLog` / `minutesOn`). DA's reference model: every pace change in both directions leaves the streak and `best` unchanged (1× → daily: 24 stays 24; today's code: 0) | §8, DA-STREAK-1, Appendix D |
| **S2** two week starts | **One week start everywhere**: the learner's locale `weekStart` for DA, the streak and the weekly badges (TV v22 §4.2). 200 exact followers on random days in every plan week: **0 / 200 broken on both week starts** (today's Monday-week code: 180–195 / 200 on Sunday plan weeks) | §3.1, §11.2, §10.1, DA-STREAK-1 |
| **S3** "Later" on a resumed round | **After one "Later" the round becomes a pick**, opened only at a session's start, until taken or closed by PM's 7-day rule **by date**; the review never yields to a resumed round (harness reset). `callLater` (honest) now keeps the weekly count at every Ear preset (Ear 10 × 3: 1; v11: 0) and joins DA-LED-1b's promise profiles. Rounds per **PM v8** (α 0.05, growing cooldown; no cap, no halving), quoted verbatim | §3.6, §4.2 rule 2a, §9.8, DA-ROUND-1, DA-LED-1b |
| **S4** Custom vs preset; the grid's dose claim | **A Custom plan equal to a preset takes the preset's weekly target.** The grid (sessions 3–7 × minutes 10–40, all 15 course × style rows) is re-run with **every profile**: the follower's 0 % is by construction (stated); on the six dose courses (240 cells) near, slow, over, under, gated and opens are fed in every week of every cell, switch in all but one (piano pop 5 × 25: 1.3 % of weeks); the focus learner is short in 107 of 240 cells (worst 27.5 % at piano jazz 3 × 25; in the 3× class up to 22.5 %); guitar pop 20 × 5 as Custom now equals the preset (focus 0.0 %) | §3.1, §5.4, DA-DOSE-1 |
| **S5** one global pace | **`pace[course] = { label, sessions, minutes, days }`**; the pill, `doseQuota` and `belowMinimum` read the active course's entry; migration from the single settings; a two-course fixture (DA-PACE-1); one global streak on the last pace set explicitly (TV v22) | §8, DA-PACE-1 |
| Minor 9, cold rounds (main session) | A promotion round is taken only cold, as an Ear session's first block; a pick opens a round only at a session's start; a declined round waits for the next session's start (a note to PM). The planned round now precedes the check pass (worked days 13–15) | §3.6, §4.2 rule 2a, §4.3, Appendix D PM note |
| Minor 1–8, 10 | All folded (Appendix B00000000) | — |

### 0.000 v11 (round 10) changelog

| Review item | v11 fix | Where |
|---|---|---|
| **S1** the round followed PM v5 | **DA stops restating round rules** (main session). §3.6 quotes PM §3.3's "At 30 items", "Abandoned (R1, R2)" and "Skip" **verbatim from PM v6/v7** and points to PM for every rule (abandonment, the 7-day close, declines, retry halving, the yearly cap, α); DA keeps only the minutes. **A resumed round is never declined**: "Later" keeps it open and reserved and never turns it into a pick, so R2 closes it. The harness runs PM v6: α_k 0.05 halving per lifetime round, 9 s items capped at 11 s, a 20 s brief (follower rounds: mean 3.46 min, max 5.27). `quitlose` is replaced by **`aheadaway`** and **`aheadlater`** (true q 0.5, 256 seeds), which measure a pass rate and are not true by construction: **2.2 % and 2.4 % per readiness at Ear 20 against 4.2 % for never quitting** (1.8 / 1.6 / 3.9 % at 10 × 3; PM's first round 4.7 %) | §3.6, §4.2 rule 2a, §9.3a, §9.8, DA-ROUND-1, Appendix D PM note |
| **S2** the 3× / 1× paces broke the streak | **Choosing a pace sets `streakWeekly`** to its sessions a week (daily `7`, 3× 5, 1× 3, Custom its days); the learner may still change it. Real `streakState`: an exact follower keeps 56 / 40 / 24 days over 8 weeks at daily / 3× / 1× (v10: 56 / 5 / best 2) | §8, Q28, DA-STREAK-1, Appendix D BADGES note |
| **S3** Custom plans | **One function `doseQuota(course, sessions, minutes)`**: daily class from 7 sessions of the daily-from length, 3× class from 5 sessions of the 3× length, else the 1× class. Measured on the Custom grid (sessions 2–7 × minutes 10–40, all 15 course × style rows): **the quota is fed in every week of all 720 cells**. **The minimum line fires exactly when the measured outcome says so** (an axis < 3 a week, or the 1× dose class): 4 × 30 piano is below (Time and Touch take turns), 6 × 20 is not, 7 × 15 is; v10's contradictory "daily learner" sentence is withdrawn | §3.1, §4.2 rule 6, §5.4, DA-DOSE-1, DA-MIN-1, Q25, Q26 |
| Minor 1–14 | All folded (Appendix B0000000) | — |

### 0.00 v10 (round 9) changelog

| Review item | v10 fix | Where |
|---|---|---|
| **S1** Time / Touch never fed at sub-daily paces | **Owner decision (2026-11-29, Q25): the dose quota.** Daily 2 Time + 2 Touch a week; **3× 1 + 1; 1× Time and Touch alternate weekly, one dose in all** (a course with only Time, guitar, gets Time every week). At 3× and 1× the owed doses are **reserved in the fixed cost** until fed, and the reservation **yields on a day the week has no spare session** (the owed axes need every remaining session). Measured on every course × style preset (`ledger11.mjs`, 32 seeds): **the quota is fed in 100 % of weeks for every profile but focus, skip and lapse** (focus 1.3–5.3 % of weeks one dose short), and the weekly count holds, with **guitar pop raised to 20 × 5 and 12 × 3** (Q27, measured: 15 × 5 gives the focus learner 2; 10 × 3 gives 0 for every profile). The zoom-out says "Time: {k} of {n} doses this week" with the pace's n and never a 0 ("Time: this week's dose is next"); below Level 3 or without MIDI there is no dose line. Timing is still measured in every timed take | §1, §3.1, §3.4, §4.2 rule 6, §5.1, §9.7, §9.8, DA-LED-1 / -1b, Q25, Q27 |
| **S2** the round's decline and abandonment vs PM v5 | **PM v5 §3.3 R1, word for word:** an abandoned round **resumes** with its LLR at the next Ear session with room (DA reserves its 3 minutes from the segments); abandoned **while losing** (≥ 5 answered, LLR < 0) or **abandoned again after a resume**, it is a **fail**; open > 7 days, it is decided by the 30-item rule. A decline is re-offered at the next Ear session, reserved from the segments; **abandonments are not declines** and never count toward the two-decline pick. Every "from F only" leftover is gone (rule 2a, Appendix D). New profiles `quitlose` and `interrupt`: at every Ear preset the balance is 0.0000 (`quitlose`) and ≤ 0.028 daily (`interrupt`); every abandoned-while-losing round is a fail and is never re-offered (Ear 20: 223 of 293 abandonments), every other abandonment resumes within 1 session | §3.6, §4.2 rule 2a, §9.3a, §9.8, DA-ROUND-1, Appendix D PM note |
| **S3** the concept line's place, pre-pass, ✓ by evidence | **The concept line moves right after the owed doses** (§1, rule 3, §9.4, worked days): an early stop now cuts segments first. **Both harnesses dequeue a concept only when fed.** Daily: 0 concepts cut for every profile (v9's order: 27–30 % of concept days for the under learner, round 9); the habitual ender (every session ends at 0.4–0.7 T) loses 0.0 % on the catalogue-sized path at the daily pace (v9's placement: 70–73 %). **The pre-pass rule is dropped**: its signal ("the next level is due within 3 practice days") cannot be computed on any course (Ear has no concept line); without it the catalogue-sized path loses 0.0 % daily, 0.8 % at 3× and 9.3 % at 1× (with it 0.0 / 0.2 / 6.6 %). **"Known from your playing"** is its own status: no ✓ of an introduced step, no XP, counts as closed for the seal (PM §5.3), opens the checkpoint, never blocks `UNIT_MASTERY_XP`; the checkpoint itself is never closed this way | §1, §3.6, §4.2 rules 3–4, §4.3, §9.3a, §9.4, DA-CONCEPT-1 / -2, Appendix D PM note |
| **S4** DA-LED-10 fitted to one seed set; the harness's cut order | `ledger11.mjs` cuts in rule 3's order (one wording in §1, rule 3, §9.4), with the warm-up, check pass and review timed before the doses. **Fresh seeds: 4 × 64 (SEED0 1000 / 2000 / 3000 / 4000) plus the 32 writer's seeds**: device split \|r\| ≤ 0.440 fresh, 0.506 on the writer's seeds (drums); **DA-LED-10's bound becomes ≤ 0.55**. The under learner in rule 3's order: ≤ 0.175 on the writer's seeds, **≤ 0.200 on the fresh ones** (piano pop), median ≤ 0.118; DA-LED-1 now gates it at ≤ 0.22 and reports it, and the ±20 % promise names the profiles it covers (§9.8) | §9.4, §9.8, DA-LED-1 / -10, Q14 |
| Owner item (2026-11-29, Q26) | **The recommended minimum, said plainly**: per course × style, the 3× preset (5 sessions a week of its length) and the daily-from length; shown in the pace picker, in Settings and as one quiet weekly line; never in a session, never blocking; en / he copy | §5.4, §8, §9.7, §10.1, DA-MIN-1 |
| Minor 1–10 | All folded (Appendix B000000) | — |

### 0.0 v9 (round 8) changelog

| Review item | v9 fix | Where |
|---|---|---|
| **S1** cut order, Time / Touch | **One session order** (§1, §4.2 rule 3, §9.4): the check pass, the round, the review, **the owed doses**, then **every segment most owed first, the side host and Repertoire placed by their debt**, then the concept line(s) and the add-on. An early stop or an offline device split cuts from the end, and `ledger10.mjs` cuts in exactly this order. **A dose counts only when fed** and is offered again later in the week. **Time and Touch are promised by dose count** (2 fed doses a week), not by share; the zoom-out and the teacher view say so (§9.7). Measured, 15 course × style rows: the under learner **0.096–0.130** (v8's §1 order: 0.61–0.73); the device split ≤ **0.103**, its Time / Touch lines ≤ 0.18 and **\|r\| ≤ 0.34**, now **bounded by DA-LED-10 (≤ 0.35)**; fed doses 2 every week for every profile | §1, §4.2 rules 3, 6, 8, §9.4, §9.7, §9.8, DA-LED-1 / -10 |
| **S2** decline at sub-daily paces | A declined (or abandoned, PM v4) round is **re-offered at the next Ear session, its 3 minutes reserved from the segments, never from the review**; two declines in a row make it a pick (the "Check now" card row). Measured with the `declineonce` profile: re-offered after **1 session** at Ear 20, Ear exam 20, Ear 15 × 5, 10 × 3, Ear exam 15 × 5 and 10 × 3; no review minute lost to a decline | §3.6, §4.2 rule 2a, DA-ROUND-1 |
| **S3** unmeasured presets | **Every course × style** at its presets in `ledger10.mjs` (15 rows, 32 seeds, 14 profiles). **Guitar with Chord-melody 3× = 20 × 5, 1× = 15 × 3** and **voice classical 1× = 12 × 3** (Q22, Q23, decided by measurement: 15 × 5 gives 2, 10 × 3 gives 0 for every profile); **guitar classical** is added (daily 30, 20 × 5, 15 × 3). No preset keeps a da2 count | §1, §5.1, §6, Q22, Q23, Appendix C C1 |
| **S4** concept throughput | Modelled with the F wait, an input gate and k ≤ 2 (`conceptRace10.mjs`, and the second concept in `ledger10.mjs`). **Pre-pass:** a concept whose area is about to level goes first; a concept still left when the area levels past it is **closed ✓ by evidence** (A+), counted apart. On a catalogue-sized path the cap rarely binds (levelled past 0.0 % daily, 0.1 % at 3×); in the stress profiles it is 19–77 %, reported. **One F place for the second concept** (after Q17, before the edge share), in §3.1, §3.6 and rule 5 | §3.1, §3.6, §4.2 rule 5, §4.3, DA-CONCEPT-1 / -2 |
| **S5** Ear path supply | **Decided (owner): up to 2 path steps per Ear axis-day** when ≥ 2 × `STEP_MIN` remains. Ear 20: **23 / 20 / 17 steps a week** with 0 / 1 / 2 rounds (21 / 18 / 15 with a 10 % input gate), against 20 today | §3.6, Appendix D A3 item 4, Q18 |
| Minor 1–9 | All folded (Appendix B00000) | — |

### 0.1 v8 (round 7) changelog


| Review item | v8 fix | Where |
|---|---|---|
| **S1** concept choice starves areas; placed areas | **Oldest-ready first** (ties: lowest level, then lag, then path order), and **a second concept from another area** on a day whose F still holds ≥ 2 L after the A7 minutes. A placed area's current unit is its **placed** section (PM's hollow marker); its lag is 0 until its first measured take (PM A-DA, m13). **Multi-area harness** (`conceptRace9.mjs`, 9 areas, 4 paces, 4 profiles): worst area's maximum wait **8 practice days** in every case (v7's rule: 32–111), p95 4–8 | §3.2, §3.6, DA-CONCEPT-1 / -2 |
| **S2** the Ear round (PM v3) | The round is **sequential** (PM v3 §3.3: 10–30 items, about 16–20, 2.5–3.5 min). Its block is planned at 3 minutes and **never cut by the budget**: it runs to its decision; its clock is its P and C; the difference comes from or goes to the session's last segment within its floor and cap, and any rest is time past T, accounted. **The Ear seal is the round** (PM v3 §5.3): no Ear checkpoint concept line. **A declined round** ("Later") writes P = 0 and is offered again from F only; it is reserved only after it waited for lack of minutes, and **the review yields to it at most every other Ear session**. Several ready areas: oldest ready first, then lowest level, then path order; the first-open card's other rows are picks. Harness: the decliner **0.0000**, no review minute lost to declines; a fast learner (an area ready on 30 % of days) at Ear 20: the review yields on 1.8 % of review days | §3.6, §4.2 rule 2a, §7, §9.1, §9.3a, §11.1, DA-ROUND-1 |
| **S3** presets | **Voice jazz 1× = 12 × 3** (10 × 3 fails the near, over, under, switch and focus profiles; 12 × 3 holds the weekly count for every profile but skip, lapse and opens, which miss weeks by design), Q21 decided by measurement. **One Ear criterion:** the round fits from F, with the review not yielding, on a typical day (3 due): Ear 20, Ear exam 20. §3.5 is written as the **ordered key** both harnesses run | §1, §3.5, §4.3, §5.1, §6, Q21, Appendix C C1 |
| Minor 1–9 | All folded (Appendix B0000) | — |

### 0.2 v7 (round 6) changelog


| Review item | v7 fix | Where |
|---|---|---|
| **S1** Ear vs PM §3.3 | **The promotion round is a block** (PM §3.3): one area, 10 items, 3 minutes, at the start of the Ear session right after the check pass. Its minutes come first from Ear's F; once it has waited one session it is **reserved** in the fixed cost, and the review gives up its minutes first. Its takes are P and C on that area; it is never an "offered" check (PM: skipped is never a miss). **The unit checkpoint** stays a concept line when it does not coincide with a level. **Ear exam is back to 20** (15 held only because the review yielded every heavy day). **Ear capacity counted under A3**: one path step per axis-day when the slot has room: **18 a week at Ear 20** (today 20), 27 at Ear exam 20, 42 at Ear 30 (today 28) | §3.6, §4.2 rule 2a, §4.3, §5.1, Appendix D A3 item 4 |
| **S2** the "fed" cliff, device switch | **A planned segment that ran to its budget with ≥ 1 qualifying take is fed**; otherwise ≥ `minTakes` (table made unambiguous: By ear / Sight-reading 1). **C is clamped per day and axis across devices**, and a second device resumes the synced segment clocks from the cover row; an offline replay beyond B earns nothing. Take-level harness: follower, slow learner (1.0–1.2 × and 1.0–1.6 ×) and device switcher all **0.0000**, \|r\| 0.000; under v6's rule the slow learner reaches 0.21 and \|r\| 0.43, and a replay credited as surplus \|r\| 0.28 | §9.1, §11.1, §11.2, DA-LED-1 / -10 |
| **S3** the A8 trigger | **H2 v20's trigger is kept as written** (H2:228): the planned checks are offered when the app builds the day's plan at open, on any screen, for the course active at open. The v6 amendment block is withdrawn, so open-and-leave stays H2's choice and needs no owner question. "Measured take" is defined for the ledger record and the minimum session. **Route model:** picks, the Path tab, the Arcade, sub-`minTakes` play and open-and-leave on bad days all give 13.3 % (above the gate in 90 % of learners); the **cross-course switcher** (another course active at open on bad days) offers nothing: accepted, stated, and a DA-MEAS-1 profile | §7, §9.2, §9.5, Appendix D A4 / A8, DA-OFFER-1 / -3, DA-MEAS-1 |
| **S4** A7 at sub-daily paces | **The pull-in rule is defined and modelled**: an axis with a carried check that has waited one of its sessions (or ≥ 3 due) goes ahead of every axis whose weekly count is already met, never displacing an axis still owed. **Bounds stated per pace** (sub-daily runs, 16 seeds × 84 days): normal load ≤ 2 sessions of the axis (≤ 7 days) at every pace; heavy load ≤ 2 sessions daily, ≤ 3 at 3×, and at 1× Voice Range is capacity-bound (9–15 sessions) | §4.2 rule 2, §4.3, §7, A7, DA-OFFER-2 |
| **S5** PM alignment | Lag reads **`areaLevels()`** (null = −1); `sectionRanks` and the interim table are deleted; Voice and Ear get lag. "Rank" means the **area level** everywhere. The concept line's **current unit** is defined per area under level sections: the lowest-level area's unit first, then the largest lag, then path order; an area with no level can have a ready concept | §3.2, §3.4, §3.6, Basis |
| Measurement found | With reviews in the ledger's fixed cost, **piano and classical piano need 20 × 5 at 3× and 15 × 3 at 1×** (15 × 5 gives 2, 10 × 3 gives 0); the other courses keep 15 × 5 / 10 × 3 | §5.1, §6 |
| Minor 1–13 | All folded (Appendix B000) | — |

### 0.3 v6 (round 5) changelog

History. Where v7 changed a v6 figure or rule (the Ear capacity, Ear exam 15, the A8 trigger, the harness counts), §0 above and the body govern.


| Review item | v6 fix | Where |
|---|---|---|
| **S1** take granularity, segment clock undefined | **The segment clock and the budget clamp.** A segment's budget B = its planned minutes + its overhead share. Its clock runs across all its pieces (warm-up, check pass, main host) in the foreground, pauses excluded. **C = credit(min(W, B))** for a fed segment; a piece the planner ends (budget reached, or keyCoach's "no room for two takes" stop) counts as reaching its budget; overrun past the budget is never credited. Extra time is credited only through Keep going, picks and explicit extensions, at their own wall time. The overhead share is spent inside each segment (briefs, count-ins), not as a separate clock. Harness with overrun U(0, 1 take) and underrun U(0, 2 takes): **followers 0.0000, \|r\| 0.000** (the v5 rule under the same model: 0.09–0.42, \|r\| up to 0.70). New DA-LED-8c | §9.1, §7, DA-LED-8 / -8b / -8c |
| **S2** Voice Range starved, no warm-up without Range | **Range floor = max(3, vocal warm-up + 1)**, i.e. 3 below 25 min, 4 at 25–34, 5 at 35–44 (Q19, decided by necessity). A vocal warm-up on **every** voice day: Range's own segment when Range is planned, else a fixed 2-minute Range line in the day's fixed cost. Its items are Range items with no due check, and they count toward Range's `minTakes`. **A7 starvation guard:** a check that has waited one session gets the minutes it needs from F at the next session (Voice Range with F = 0: the warm-up gives up a minute, never below 2). Harness, checks carried: Range offered on its due day 33 / 37 (jazz 25), 28 / 34 (classical 25), 40 / 43 (pop 20); **every check waits ≤ 2 sessions** in every run, the heavy-load stress included (v5 with carry: 20-check backlog, 32 of 56 days with no Range check). No §5.1 cell moves for Q19 (Ear exam's preset moves 20 → 15 for Q18) | §4.2 rules 1–2, §4.3, §11.1, A7, C11, DA-WARM-1, DA-OFFER-2 |
| **S3** A8 check dodge | (Withdrawn in v7: H2:228 is kept as written.) **"Offered" fires at the first fed take of the day in the course, of any kind** (plan, pick, focus, Keep going), for the due checks of the plan the app built that day. The ledger record stays tied to the generated plan. Focus and pick sessions play their own exercises' due cold checks first (H2:138). Bad-day picker: skip share 13.4 % mean, above the 10 % gate in 89 % of seeds (v5 trigger: 0 %). An explicit H2 amendment block replaces H2:228's trigger sentence. DA-MEAS-1 gains the profile | §7, §9.2, §9.5, Appendix D A4 / A8 / H2 amendment, DA-OFFER-1 / -2, DA-MEAS-1 |
| **S4** Q17 cells outside the cold-check rules | The 2 Q17 placed-tier cells **are due checks for rules 1–2, the warm-up exclusion and the A3 cap**: the warm-up avoids their exercises, they run cold in the check pass (hash order, after the axis's own due checks), and the +1 min from F is the cap's room. They are never carried. Sweep: 115 280 cells, 100 % in the check pass, 0 warm-ups on their exercise. Worked day 4 fixed: `rubato 3 [Harmony #2] · checks 2 [Harmony: the 2 cells]` | §4.2 rules 1, 2, 6, §4.3, §5.3, A1, DA-WARM-1, DA-Q17-1 |
| Pause, long takes, idle guard | **Pause** = the app hidden, or > 60 s with no take or input event; **only the excess over 60 s** is excluded. Prompt, demo and band playback count as input while they sound. **Active seconds** of a take are defined. **Cost per take** = max(the kind's constant, the take's own expected length): Piece-coach runs, block choruses and the vocal warm-up's items are never capped. The idle guard compares E with the **real** wall time. A note on gaming it | §9.1 |
| **Q18 path minutes** | **Decided (owner): A+.** The path line becomes the **concept line**: on a day a concept step is ready, its own length (2 min: `STEP_MIN` / `CHECK_MIN`); otherwise 0. ≤ 1 concept a day; a concept that waited 2 practice days is reserved before the rotation. Technique (and vocal-ladder) nodes are derived, never served; `rankHold` removed; ✓ from evidence. **Ear:** the path stays the content sequencer, and each Ear segment's new-item slot draws its axis's next open steps, the checkpoint's questions included, so Ear has no concept line (capacity 53 steps a week at 20 min, against 20 today); Ear exam's preset falls to 15. The 2-min / 20 % options are removed | §1, §3.1, §3.6, §4.2 rule 4, §9.3a, §11.1, §12, Q18, DA-CONCEPT-1 |
| **Q19** Range floor | Decided by necessity (S2): without it the Voice preset starves Range's checks | §4.2 rule 1, Q19 |
| Minor 1–15 | All folded (Appendix B00) | — |

---

## 1. Summary

| Item | Decision |
|---|---|
| Unit | Axis segments inside blocks |
| Floors | 3 min content; 2 min By ear / Sight-reading; 2 min Ear-course axis; classical Repertoire 4 min; **Voice Range max(3, vocal warm-up + 1)**. Time and Touch ride on carriers and doses (credit floor 2, §9.3). |
| Shaper | `shapeSegments` (§4) for generated allocated plans; `shapeCore` unchanged for templates and focus sessions |
| Order in a session | **Instruments and Voice:** warm-up (on an exercise with no due check; Voice always, Range items) → **check pass** (every planned axis's due checks that fit, Q17 cells included) → review → **the owed doses** (family, Touch; on a carrier day the main host opens with Technique and its carrier take) → **concept line(s)** → **the main host and the side host by debt** (the side host, and Repertoire, ahead of the main host only when its axis is the day's most owed) → add-on → Keep going. **Ear (no warm-up): the promotion round first** (cold, §3.6; sequential, runs to its end) → check pass → review → the segments by debt → add-on. An early stop cuts from the end of this order, so it cuts surplus and the least owed first (§4.2 rule 3, §9.4) |
| Every skill daily, concept line included, any number of reviews due (Ear: the round fits from F on a typical day) | piano jazz / pop **30**; piano classical **30**; guitar pop **25**; guitar with Chord-melody **30**; bass **25**; drums **25**; voice jazz **25**; voice pop **20**; voice classical **25**; Ear **25** (Q32); Ear exam **20** |
| 3× a week | 15 min × 5 days; **piano, classical piano, guitar (pop, Chord-melody, classical) 20 × 5** |
| Once a week | 10 min × 3 days; **piano, classical piano, guitar with Chord-melody and guitar classical 15 × 3; guitar pop, voice jazz, voice classical and Ear exam 12 × 3; **Ear 15 × 3** (Q31)** |
| Time and Touch doses (owner, Q25) | Daily 2 + 2 a week; 3× 1 + 1; 1× alternating, one a week in all; reserved at 3× and 1×; promised by fed count (§9.7) |
| Recommended minimum (owner, Q26) | The 3× preset: 5 sessions a week of its length; shown plainly when the learner picks below it, never blocking (§5.4) |
| Default pace | Every skill daily at the default 30 min |
| Balance promise (32 writer's seeds and 4 × 64 fresh seeds, take-level play, reviews in the fixed cost, efficiency drift, rule 3's cut order) | ±20 % steady at the daily pace and preset length for the follower, slow learner, device split, over learner and round decliners (follower, slow learner and decliners 0.0000; device split ≤ 0.164; over ≤ 0.155); the under learner reported and gated at ≤ 0.22 (≤ 0.200 measured); ±20 % within 13 days after a 5-day binge (harness ≤ 12); debt and r halve every 10 days; no segment > 1.5 × normal |
| Path progress | The concept line: the oldest ready concept step across the areas' current units (a second one on days with room), at its own length; technique nodes ✓ from practice evidence; Ear: the segments draw the path's steps, the promotion round has its own block |
| Ship | Only after phase 0 |

---

## 2. Evidence (verified unless marked)

### 2.1 How teachers split practice time

| Source | Split | Use |
|---|---|---|
| J. Coker, "How to Practice Improvisation", in Aebersold's *Jazz Handbook*, p. 25 ([PDF](https://www.jazzbooks.com/mm5/download/FQBK-handbook.pdf)) | 7 items, 75 min: slow melody 5 · scales and patterns 15 · pattern application 10 · improvisation exercise 5 · transcribed solo 15 · special disciplines (weak areas) 10 · learn a tune 15. Times scale proportionally; the material changes weekly. | Proportional scaling; the edge share ("inspired by" his 13 %); the jazz base tables |
| Aebersold, *Jazz Handbook* | Improvise and listen daily | Improvisation daily on jazz paces |
| Berklee PULSE practice routine ([PDF](https://pulse.berklee.edu/content/public/pub_unit_assets/Casio_Video_Series/video_1/Planning%20for%20an%20Effective%20Practice%20Routine_video%20transcript.pdf)) | Technique incl. warm-up 20 · repertoire 25 · free playing 15 | Technique ≈ ⅓ ceiling |
| M. Spanswick, *Pianist* ([link](https://pianistmagazine.com/blogs/5-top-tips-for-creating-the-perfect-practice-schedule)) | Warm-up 5 · sight-reading 10 · technique 10 · repertoire 35 | Classical base and the Repertoire host |
| UT Austin CML, "10 tips" ([link](https://cml.music.utexas.edu/online-resources/intelligent-music-practice/10-tips-for-effective-practice)) | Cycle goals about 5 min each; most practice on music mostly playable by you | Segment length |
| Rosenshine 2012 (via ANALYSIS-PATH-ROLE §3) | New material in small steps, guided practice, then independent practice and review | The concept line (§3.6): a small new step, then hand-off to the segments |

### 2.2 Interleaving, spacing, massed practice

| Study | Finding | Caveat |
|---|---|---|
| Shea & Morgan 1979, *J. Exp. Psych.: HLM* 5:179 | Random order worse in practice, better at retention | Lab |
| Magill & Hall 1990, *Hum. Mov. Sci.* 9:241–289 | Review: contextual interference helps retention and transfer | Weaker in applied settings |
| Wulf & Shea 2002, *Psychon. Bull. Rev.* 9:185 | Simple-skill principles may not hold for complex skills | — |
| Stambaugh 2011, *JRME* 58:368 | Random order faster at retention (clarinet) | No accuracy effect |
| Abushanab & Bishara 2013, *Mem. Cogn.* 41:928–937 | Random order faster at 2-day retention; learners misjudged it | Speed only |
| Carter & Grahn 2016, *Front. Psychol.* 7:1251 | 3-min interleaved blocks beat 12-min blocks for some raters | n = 10 |
| Simmons 2012, *JRME* 59(4):357–368 (doi:10.1177/0022429411424798) | Fewest errors after a 24-h gap | No retention test |
| Wiseheart et al. 2017, *PLOS ONE* 12(8):e0182986 | Novices, gaps of 0–15 min, test 5 min after learning: no spacing effect | Short gaps |
| Duke, Simmons & Cash 2009, *JRME* 56(4):310–321 | How they practised mattered, not how long | — |
| Cash 2009, *JRME* 57(3):252–266 | 36 non-musicians: early rest gave the largest overnight gains | No session length |

**Consequence:** return to each axis across days; use segments of ≥ 3 min; give extra time on an already-practised axis less credit in the ledger (§9.3).

### 2.3 Dose, reading, motivation

| Source | Finding |
|---|---|
| Platz et al. 2014, *Front. Psychol.*, meta-analysis ([PMC4073287](https://pmc.ncbi.nlm.nih.gov/articles/PMC4073287)) | Deliberate practice correlates with performance (r 0.61). It reports Kopiez & Lee 2008 and Lehmann & Ericsson 1996 on reading volume: Sight-reading minutes are novel-only. |
| Macnamara et al. 2014 | Minutes are not the target |
| Zhukov 2014, *Music Educ. Res.* 16(1):70–87 | Targeted training improved sight-reading (the control-group claim is unverified and not used) |
| P. Evans 2015, *Musicae Scientiae* 19(1):65–83, doi:10.1177/1029864914568044 | Autonomy supports internalised motivation, but too many choices undermine competence, and structure supports autonomy. So: one planned default and a bounded "Something else". |
| — | No controlled study says what 10–30 min a day achieves |

---

## 3. The allocation model

### 3.1 Terms

| Term | Meaning |
|---|---|
| **Coverable axis** | `AxisStatus` ∉ {`opens-later`, `not-measured`}; not hidden by the display gate (SM §2.6); for channel axes, ≥ 1 novel item today; **not left out by mode or hardware** (§8 Leave out: an axis whose every item today needs a left-out mode or missing hardware is not coverable that day). `material-top` gets 1× a week. (PM A-SM-4 retires Ear `form-only`.) |
| **Segment** | One axis's minutes inside one or more host blocks (its warm-up, check-pass and main-host pieces) |
| **Line** | A planned dose outside the axis's segment: the Time carrier, the family dose, the Touch dose, the concept line, the vocal warm-up line, the Ear promotion round; **the `game` block** (rule 8) is a **P/C-only line** of its axis: in P and C (§9.1), never in "fed", `minTakes` or the weekly count |
| **Dose quota** (owner, 2026-11-29; one function since v11) | **`doseQuota(course, sessionsPerWeek, minutes)`**, read from the plan, never from the pace label, so presets and Custom plans use the same rule:<br>• **daily class** when sessions ≥ 7 and minutes ≥ the course's **daily-from** length (§5.4): **2 Time + 2 Touch** a week, from F;<br>• **3× class** when sessions ≥ 5 and minutes ≥ the course's **3× length** (§5.1: 20 for piano and guitar, 15 elsewhere): **1 Time + 1 Touch**, reserved;<br>• otherwise the **1× class**: **Time and Touch alternate weekly, one dose a week in total**, reserved (a course with only Time, guitar, gets Time every week).<br>The presets fall in their own class (daily 30 × 7 → daily, 20 × 5 → 3×, 15 × 3 → 1× on piano). **A Custom plan equal to a preset** (same sessions and minutes) **is planned exactly as that preset**: it takes the preset's weekly target (7 / 3 / 1), so its reservation and its yield behave the same way (round 11 S4: guitar pop 20 × 5 as Custom had been short in 21.3 % of the focus learner's weeks against 0.3 % as the preset). A dose is owed only once its area is at Level 3 or above (Touch: with MIDI) (§4.2 rule 6). Measured on the Custom grid (sessions 3–7 × minutes 10–40, every course, every profile; §5.4, `outGrid13.txt`) |
| **Budget** | B(s) = a segment's planned minutes + its overhead share; a line's budget is its planned minutes. A **piece budget** is the minutes of one block piece of the segment plus the segment's overhead share split in proportion to its pieces' minutes |
| **Segment clock** | §9.1 |
| **Fed** | A planned segment or line that ran to its budget with ≥ 1 qualifying take **and the idle guard not binding**, or ≥ `minTakes` qualifying takes (§11.1); the takes of all devices that day summed |
| **Measured take** | A take that writes `passLog`, `channelLog` or `cellPass`, or an Ear answer, from any screen, **except a level-test take and a game result**. **A game result is never a measured take** (PM v12 M1, §3A.1: games never tick a Path step and never count toward any level; they keep their XP, league and badges); its minutes reach the ledger only as balance minutes (§4.2 rule 8, §9.3a), never the minimum session, the fed count or "the first measured take" of a day. A level test is a `test` result kind, client and server (TV v32 §4.2, the canonical home that PM and BADGES point to): its takes are flagged per take and reach no ladder field; no `App.take()` booking (take count, session tally, band time, plan credit, measured time); no visible event reader (all go through `practiceEvents()`); no practice day, client or server (its row does make a streak day, owner 2026-12-01); no measured minutes; no stats, XP, review or snapshot from its row (`applyResult` step 0b). **For DA that means:** a `test`-kind take writes no plan record, no C, no W (the minimum session, the end line), no fed count and no cover-row cell, and it is never "the first measured take" of a day (§11.2) |
| **Area level** | PM §2.2 `areaLevels()`: Level 0–8 (voice to 7), null = none yet; a high-water that never falls. DA's "rank" |
| **Fixed cost** | Σ floors + overhead + the Time carrier + the review + the vocal warm-up line (2 min on a voice day without Range) + a **reserved** Ear round (3) or concept (L) + **in the 3× and 1× dose classes, the doses the week still owes under the dose quota** (family 4, Touch 3), reserved on every practice day of the week until fed, except on a day the week has no spare session (§4.2 rule 6). In the daily class the doses come from F (§3.1 F order), where the harness feeds 2 + 2 every week for every promise profile (§9.8) |
| **Single-result line** | A line whose measurement is one result: the Ear promotion round, a lesson, a checkpoint. It is never cut by the budget (§9.1) |
| **F** | T − the fixed cost. Taken from F, **in this one order** (§3.6 and §4.2 rules 5–6 read it): the **Ear promotion round** (3, Ear only), the **concept line** (its length L, on a day a concept is ready), the **A7 starvation minutes**, an add-on that has waited ≥ 2 days, the family dose (4) and the Touch dose (3, MIDI) in the daily dose class (in the 3× and 1× classes they are reserved in the fixed cost and take no F), another add-on, the Q17 minute (1, while an N1L count is open), **a second concept** (another area, L, when F ≥ L still remains here), then the edge share and the base split. |
| **Due checks** | Cold counting checks, FSRS review probes, due confirmation looks and guard probes of **cells** (H2 §1.4), and, for rules 1–2 and the A3 cap, **Q17's two placed-tier cells** (§4.2 rule 6). By ear, Sight-reading and classical Repertoire have none: their measurement is the fresh dose or the piece run itself. |
| **Overhead** | ⌈0.25 × segments⌉ min, planned inside the main host's first chunk and **spent inside each segment** (briefs, count-ins); each segment's share is part of its budget |
| **Normal minutes of a** | The mean planned **segment** minutes of a (lines excluded) on the days it had a segment in the trailing 28 days of plan records. **Until 7 records exist, and whenever a had no segment day in those records** (newly coverable, or back from a long gate): a's minutes in the zero-deficit plan of a day on which a is planned. |
| **Day / week** | The canonical day (§11.2). Weeks start on Sunday (he / IL) or Monday (other locales): the synced `weekStart`, an integer 0..6 with 0 = Sunday (SOCIAL v2.5 §9.4; §11.2). **One week start everywhere (v12, main session):** DA's weekly count, rotation and dose quota, the visible streak's weekly target and the weekly badges all use this `weekStart` (TV v32 §4.2 is canonical for the streak side) |
| **practiceDaysLeft** | min(days left in the week, `practiceDays` − sessions this week), ≥ 1 |

### 3.2 Weights

```
w(a)       = base(a) × tilt(a) × deficit(a) × due(a)            over today's planned axes
due(a)     = 1 + 0.25 × min(dueChecks(a), 4) / 4
deficit(a) = clamp(1 + dz(r(a)), 0.5, 1.5);  dz(v) = 0 if |v| ≤ 0.10, else v − sign(v) × 0.10
edge       = the planned axis with the largest r (then lag, then days since the last dose)
edgeMin    = min(F, round(max(0.15 F, 0.10 T)))          (round half up: 4.5 → 5)
cap        = a segment ≤ max(floor, ⌊1.5 × normal⌋); spill to the most owed axis under its cap, else to the edge axis
```

**Lag** (level-based edge pull; PM v3 A-DA): `lag(a)` = clamp((median area level over the course's **counted** areas (PM §2.3) − level(a)) / 2, 0, 1), with `level(a)` from **`areaLevels()`** (PM §2.2). **An area's lag is 0 until its first measured take** (PM m13), so an unstarted or placed-but-untried area gets no edge pull; after that a null level reads as −1. `sectionRanks` (sectionRank.ts:67) and v6's interim mapping table are **deleted**. Every course has levels now, so **Voice and Ear areas get lag** (Voice areas top at Level 7). `need(item)` (H2 §5) picks the items inside each segment; the allocation is only the quota per axis. With `rankHold` removed (§3.6), the levels the lag reads never wait for a path checkpoint. **SkillMap's "Recommended next" and "For your level" read this choice** (PM v12 §6, A-DA): the coverable area with the largest `lag`, ties by the largest r, then the course's area order; `weakestSkill` / `recommendFor` leave the UI.

### 3.3 Base shares (starting values)

Style groups:

| Group | Styles |
|---|---|
| Jazz | jazz, neworleans, soul, brazil, afrocuban |
| Classical | classical |
| Pop / rock | pop, prog, fingerstyle, flamenco, metal, country, reggae |

Blend: 70 % main group + 30 % the mean of the "also" groups, when an "also" style is in another group.

| Course | Group | Shares (%) |
|---|---|---|
| Piano | Jazz | Technique 18 · Touch 4 · Time 6 · Harmony 14 · Comping 14 · Solo piano 6 · Improvisation 20 · By ear 12 · Sight-reading 6 |
| Piano | Classical | Technique 22 · Touch 12 · Time 4 · Harmony 8 · Comping 2 · Solo piano 6 · By ear 8 · Sight-reading 13 · **Repertoire 25** |
| Piano | Pop / rock | Technique 18 · Touch 4 · Time 10 · Harmony 14 · Comping 20 · Solo piano 8 · Improvisation 10 · By ear 10 · Sight-reading 6 |
| Guitar | Jazz | Technique 18 · Time 8 · Harmony 15 · Comping 15 · Chord-melody 8 · Improvisation 20 · By ear 10 · Sight-reading 6 |
| Guitar | Pop / rock | Technique 22 · Time 12 · Harmony 12 · Comping 22 · Chord-melody 2 · Improvisation 16 · By ear 10 · Sight-reading 4 |
| Guitar | Classical | Technique 28 · Time 8 · Harmony 10 · Comping 2 · Chord-melody 10 · By ear 10 · Sight-reading 17 · **Repertoire 15** |
| Bass | Jazz | Technique 15 · Time & groove 20 · Lines & harmony 30 · Improvisation 15 · By ear 12 · Sight-reading 8 |
| Bass | Pop / rock / Latin | Technique 18 · Time & groove 35 · Lines & harmony 20 · Improvisation 10 · By ear 12 · Sight-reading 5 |
| Drums | Jazz main | Rudiments 15 · Coordination 20 · Grooves 30 · Fills & form 17 · By ear 10 · Sight-reading 8 |
| Drums | Other | Rudiments 18 · Coordination 18 · Grooves 34 · Fills & form 14 · By ear 8 · Sight-reading 8 |
| Voice | Jazz | Pitch 26 · Time 8 · Range & agility 16 · Harmony 12 · Sight-reading 14 · Improvisation 24 |
| Voice | Pop / rock | Pitch 32 · Time 12 · Range & agility 22 · Harmony 14 · Sight-reading 12 · Improvisation 8 (only when the SM §2.6 gate shows it) |
| Voice | Classical | Pitch 30 · Time 6 · Range & agility 22 · Harmony 14 · Sight-reading 22 · **Repertoire 6** |
| Ear | Default | Melody 25 · Harmony 25 · Rhythm 18 · Sight-reading 12 · Theory 12 · Improvisation 8 |
| Ear | Exam prep | Melody 24 · Harmony 22 · Rhythm 18 · Sight-reading 18 · Theory 18 |

**Repertoire in a classical focus.**
- It is a planned segment with a **4-minute floor**, hosted by the `repertoire` block (`improv` in `repertoire` mode, workout2.ts:425).
- Its takes are Piece-coach runs; "fed" = 1 run; a run's cost is its own expected length (§9.1), so an honest long run is never capped. Runs feed Repertoire only (Momentum and goals, SM §7), **not Time** (SM §6.1 lists Time's feeders).
- On every day Repertoire is planned it has its block. Weekly count: daily pace daily; **3× at 20 × 5 and 1× at 15 × 3 for classical piano** (the presets; `ledger11.mjs` gives 3 and 1 there under the dose quota, `ledger10.mjs` 2 at 15 × 5 and 0 at 10 × 3).
- It is **not** a skill-map axis: no rank, never on the radar (SM §7). It is a ledger line like an axis.

### 3.4 Combos and carriers

Rules (SM v7 §3.0): content counts only on the primary axis; secondary axes are reached through cells or the secondary pool; Technique counts only full-click, lens-free takes.

| Id | Course | Take | Feeds | State |
|---|---|---|---|---|
| K1 | Piano | H1 comping rung, thinned (2 & 4) or with the band | **Comping** + Time cell | thinned: built; band: P5 |
| K2 | Piano | **carrier**: a lens take after Technique's full-click takes | Touch cell only (MIDI) | phase 0 |
| K3 | Piano | **carrier**: the closing visit with a thinned click | Time cell only | built |
| K4 | Piano | Solo-piano rung with a top-voice goal | **Solo piano** + Touch cell (MIDI) | touch cell: phase 0 |
| K5 | Piano / guitar / bass | Improvisation-block chorus with the band, or an F rung with a thinned click | **Improvisation** + Time cell | block: built; F rungs at content tiers below T5: phase 0 |
| K6 | All instruments | Sight-dose take, timed | **Sight-reading** + Time | piano built; others GEN-2 |
| K7 | Piano / guitar | Novel voicing chart at sight | **Harmony** + Sight-reading pool (classification for SM v8) | GEN-PROG |
| G1 | Guitar | `g-rhythm` / `g-jblues`, thinned or with the band | **Comping** + Time cell | built |
| G2 | Guitar | **carrier**: the closing visit with a thinned click | Time cell only | built |
| B1 | Bass | Walking take with the band | **Lines & harmony** + Time & groove cell | built |
| B2 | Bass | **carrier**: the closing visit with a thinned click | Time & groove cell only | built |
| V1 | Voice | Any sung take with pulse | its axis + Time | built |
| — | Drums, Ear | none | — | — |

**Carriers.**
- **Time.** When no planned axis carries Time (piano and guitar: Comping, Improvisation, Sight-reading; bass: Lines with the band), a 1-min K3 / G2 / B2 carrier is played. **Its place (the one statement; §1 and rule 3 point here):** the carrier is the **last item of the dose group**, after the family and Touch doses and **before the concept line**: on a carrier day the main host opens with Technique's piece, and the carrier is that piece's last take, the same exercise once more with a thinned click. An early stop **after the dose group** does not cut it; a stop before the dose group ends does (worked day 5; `ledger12.mjs` counts it with the doses). **It holds one take, and the carrier line is fed at 1 qualifying take** (§11.1): a 2-take carrier would add a minute to the fixed cost on exactly the short days where it appears.
- **Timing is measured in every timed take.** The dose quota sets how often Time gets its own dose; it does not change measurement. Every take with a click, a band or a count-in is graded for time as today (the timing analysers, H2's Time evidence), whatever axis it belongs to, so Time's area level keeps reading the learner's time on every course day.
- **`played`-channel takes** feed Time and Touch, never a channel axis.

**Cell caps.** Time and Touch cells cap at content tier T3. From **area level 3** on Time (or Touch) the primary families are owed doses by the **dose quota** (§3.1): 2 a week at the daily pace, 1 at 3×, and at 1× Time and Touch take turns (§4.2 rule 6). **Amended 2026-12-24:** the step a dose opens on is chosen by its content level against the learner's level in the step's own sub-area (`dailyPlan.ts familyStepNow`), never by the family's step number: at most the highest level open to him, and only the area's own steps (a family's number had put 5 against 4, past Level 8, in the first workout of a player at Time Level 6). The kit's family blocks read the same rule against their area's level.

- **K2 (the lens take)** is a strengthen-slot take inside the Technique segment. It is used only when ≥ 2 takes remain after the check pass and the guard reserve; otherwise it waits for the next Technique day (A3 precedence). Its minutes and wall time are Technique's (P and C on Technique); it feeds the Touch **cell** only (coverage, not balance), like a combo secondary.
- The full-click rule is scoped to Technique in SM v8 (Appendix C, C5).

### 3.5 Rotation (sub-daily paces)

The rotation orders the coverable axes by an **ordered key** and fits them greedily into T − the fixed cost (§3.1):

```
key(a)      = ( tier(a), −priority(a), −(days since a's last session) )            ascending
tier(a)     = 0 if owed(a) > 0 this week; 1 if a is pulled in (A7, below) and owed(a) = 0; 2 otherwise
priority(a) = owed(a) / practiceDaysLeft + 0.3 × lag(a) + tilt(a) + 0.3 × clamp(r(a), −1, 1) + gate(a)
              − 0.5 if fed yesterday and the pace is below daily
gate(a)     = 1 when a is coverable today, owed(a) > 0, and a's coverable practice days left this week ≤ owed(a)
```

- **The tier comes first.** v7 wrote only the sum, under which an axis whose week is met but which carries debt could go ahead of an owed axis; `ledger8.mjs` ran the sum, `run8.mjs` a tier. v8 specifies the tier, and both harnesses run it (`ledger9.mjs` default; `ROT=sum` is the v7 variant).
- **Pull-in (A7):** an axis that has a carried check which has already waited one of its sessions, or ≥ 3 due checks, is tier 1: ahead of every axis whose week is met, never ahead of an axis still owed.
- **A reserved item goes first:** an Ear round reserved for its area (§3.6) puts that area first in the order, so the minutes it reserved are used.
- The gate term fixes the 1× gated case. Harness: piano / guitar 1× and Ear 10 × 3 (v9; Ear's 1× is 12 × 3 since Q29, with more room), gated axis available Mon–Thu: minimum weekly count **1**.
- On a voice day without Range the 2-minute vocal line is part of the fixed cost, so the rotation never plans a voice day without a warm-up. A concept that has waited 2 practice days is reserved (its L) before the rotation fills the day (§3.6).

### 3.6 The path in the allocation (Q18, decided: model A+; PM §3.3 and §5)

**What changed (owner, 2026-11-29, ANALYSIS-PATH-ROLE §6).**
- The path is the **curriculum of concepts**: it teaches a concept and runs the first measured try, then hands the item to daily practice. Path ✓ means *introduced*; the area level means *mastered*.
- **Technique nodes are derived, never served.** A `tech` step's status is derived live from drill items wherever they were played (ladderFacts.ts:148; PM v3 §5 `unitStatus`). DA reads the voice **vocal-ladder** steps (79 % of the voice catalogue, ANALYSIS §1.1) the same way: Voice segments serve their rungs, and the path shows them.
- **`rankHold` is removed** (pathMastery.ts:311, read at App.tsx:1795; PM §5): promotion never waits for a checkpoint. The checkpoint is a check plus correction (ANALYSIS §6 item 5).
- **✓ comes from evidence**, so the path never sits below the learner; the frozen unit is rebuilt (ANALYSIS §6 item 4).
- **Level sections** (PM §5): the path is laid out in Levels 0…top; a unit sits inside one section; each counted area has a "Here:" marker at its level's section.
- **Game steps (PM v12 §5.1, M1)** are **never `secured` and never closed by play**: played at their tier (rule 8's game host, the Arcade), they show **"introduced"** / "הוכר" (a ✓-less state), count as done for the seal once introduced and never toward an area level. The concept line does not serve them. Whether games stay unit capstones is ANALYSIS §7 Q7, outside DA.
- The checkpoint's technique part (4 random keys; path.ts:1707, `checkpointParts` :1923) is technique served by the path. Under "derived, never served" DA reads it from practice evidence and gives it no minutes; the path spec settles its form.

**The concept line** (replaces v5's 2-minute path line; rule 4).

| Item | Rule |
|---|---|
| Current units | Under level sections each area has its own **current unit**: the unit of the area's section at its "Here:" marker (PM §5). **A placed area** (placed, no level yet) has its current unit at its **placed** section, where PM draws the hollow marker; an area neither placed nor levelled starts at its first-steps section. The units are per area, so a learner can have several. |
| Ready | A **concept step** (a `topic` or `lesson` step, or an instrument or voice unit's checkpoint once the unit's other steps are closed) is ready when it is the next open concept step of some area's current unit in Path's order, its prerequisites are met (`STEP_PREREQ` / `FLOW_PREREQ` / `LADDER_AFTER` / `BEGINNER_PREREQ`), it is coverable on today's input, and the learner is in guide mode. It never works ahead of its unit (`nextForBlock`, workout2.ts:946). Its **ready day** is the first practice day it was ready. |
| Which one | **Up to 2 concepts a day.** The first is the oldest ready concept (the earliest ready day); ties: the lowest area level (a placed area reads its placed level; else null = −1), then the largest lag, then Path's order. **The second concept**, from another area, takes the F place named in §3.1 (after Q17, before the edge share) when F ≥ L remains there. **v9's pre-pass rule is dropped** (round 9 S3): it needed "the area's next level is due within about 3 practice days", and no course can compute that. On instruments and Voice a level rises when the hardest items are beaten (PM §2.2), which no count predicts; Ear has no concept line. Measured without it (`conceptRace11.mjs`, §4.3), the catalogue-sized path loses nothing at the daily pace and 0.8 % at 3× (0.2 % with it) and 9.3 % at 1× (6.6 % with it); those concepts get "known from your playing". A per-course signal was checked: Ear's promotion readiness is computable but Ear has no concept line; PM's `near` item status is per item, not a level forecast |
| Minutes | **L = the step's own length**: a topic / lesson step 2 (`STEP_MIN` 1.5, workout2.ts:64, rounded up to the 2-minute block minimum); the checkpoint 2 (`CHECK_MIN`, :65). A step whose mini-lesson carries a longer length uses it (≤ 4). **On a day no concept is ready: 0.** |
| Source | First in F after the Ear round (§3.1). If F < L, the concept waits; once it has waited **2 practice days** for lack of minutes, it is reserved (L) before the rotation fills the day. A concept whose axis is not coverable today (no MIDI, no microphone) is not ready that day. |
| Place in the session (v10; rule 3's wording) | **Right after the owed doses** (§1, rule 3): the warm-up, the check pass, the review, the doses, **the concept line(s)**, then the segments (instruments and Voice; Ear has no concept line). An early stop therefore cuts segments before it cuts a concept. **A concept is introduced only when its line is fed**; a concept line cut by an early stop leaves the concept ready (same ready day, so it goes first next time), and both harnesses dequeue it only when fed |
| Levelled past | A topic or lesson step still waiting when its area's level passes its section gets its own status, **"known from your playing" / "מוכר מהנגינה"** (A+ §6 item 1: Path ✓ means *introduced*, and this concept was not introduced). It is not the ✓ of an introduced step: the node shows the area's level glyph with that tag, not a check mark. Its lesson stays in Study with a quiet "Open the lesson" link, and it no longer takes concept-line minutes. It is counted apart from the concepts the line introduced (§4.3). The unit checkpoint is never closed this way: it is a check, not a concept, and stays ready on the concept line |
| "Known from your playing": XP and the seal | **It earns no XP** (PM: XP is effort; this status writes no lesson result, so no `xp` row, no league `week_xp`). **For the seal it counts as closed**: PM v5 §5.3 seals a unit when every concept is ✓ and lists "✓ by evidence" among the sources of Path ✓ (PM's "Path ✓" row of its measures table); DA reads that source as this status. So it **opens the unit checkpoint** ("once the unit's other steps are closed") and does not block `UNIT_MASTERY_XP` (pathMastery.ts:322, paid at App.tsx:1858 when the unit seals): the +50 is paid at the seal, which still needs the checkpoint passed and every technique node closed, i.e. practice. A note goes to PM to add the tag to its node tags (PM §6, "introduced · concept"; Appendix D) |
| Charge | The step's axis (table below), in P and C. A concept on the non-axis line (an Ear topic in an instrument course) puts nothing in the ledger. |
| Fed | The step's own pass rule records a result (a lesson result, a checkpoint result). |
| Weekly count | The concept line's minutes do **not** count toward its axis's weekly count or the rotation's `owed` (they are under its floor). |
| Choose mode | "I choose" learners get no concept line in Today; the Path tab serves the same ready concept, and its takes are C on its axis (an explicit pick, §9.5). ANALYSIS §7 Q8 (placed at Level 3+ starting in "I choose") does not change this rule. |

| Step / key | Axis charged |
|---|---|
| `tech` step, vocal-ladder step | none: derived, never served |
| Ear `lesson` / `topic` in the Ear course | drawn by the Ear segments (below) |
| `lesson` / `topic` in an instrument or voice course | the step's axis by SM's `LEVEL_HOME` map (to build; Voice: Pitch / Range / Harmony / Sight-reading / Improvisation); an Ear `lesson` / `topic` → the non-axis line |
| `game` step | not served by the concept line (§4.2 rule 8 map when hosted); its status is "introduced" (PM §5.1), and its minutes are balance minutes only |
| `check` step | instruments and voice: the unit strand's axis (a concept line). **Ear: the promotion round of the unit's main area at the unit's section level** (PM v3 §5.3: the Ear seal is the round); never a concept line |
| A review key | its step's axis; ear-question keys in an instrument course → the non-axis review line |

**Ear: the path stays the content sequencer, and the promotion round has its own block (PM v3 §3.3).**
- **Path steps.** Each Ear segment's new-item slot (A3 item 4) draws the **next open path steps of its axis's skills**, in Path's order, never working ahead (`nextForBlock` with an area or skill target, workout2.ts:946). **Up to 2 steps per axis-day** (owner, 2026-11-29): one when the segment still has ≥ `STEP_MIN` (90 s) after its brief, its check pass, the guard reserve, a confirmation slot (while the session cap of 3 lasts) and ≥ 1 strengthen answer; a second when ≥ 2 × `STEP_MIN` remains. A step that is not coverable today (a sung step without a microphone) waits.
- **Ear coverage (A-DA-COV; PM v12.5 §14.1, adopted verbatim; the rule is PM §3.2 condition 1's, DA serves it).**
  - **The working tier** of an Ear area is the next tier or group above its level that has round-eligible content (PM §3.4 grouping: tiers with |E| = 0 group upward, so Melody Level 6 works toward L8). With no level: the area's lowest content tier (Theory: its first content tier). With a `placedTier` p above the level: the content tier at or above p, so the first round confirms the placement. An area with no content tier above its level, or without a level at or above its placed tier, has **no working tier**, and coverage serves nothing there. **Today Ear Improvisation has no working tier**: every `call-response` item is two-choice, so the area is placed-only (PM §3.4).
  - **Open:** the working tier is open once the first Path unit holding one of its eligible exercises is reached; coverage then serves every eligible exercise of the tier, including those in units not yet reached.
  - **Least-covered first, never stopping until ready:** while the working tier is open and not ready, **the first 5 Ear-dose picks of each area segment in each Ear session** go to its eligible exercises in ascending weighted n_e (ties at random), whatever their coverage, after the round and the due checks; never to a higher tier. It stops when the tier is ready.
  - DA's condition "an under-covered area segment" / "an eligible exercise below coverage (… or below the tier's median Kish size)" becomes **"the area's working tier is open and not ready"**.
  - Fixtures: a Level 2 learner's coverage picks come from T3, never T8; Melody Level 6 works toward L8; a path-driven learner (one unit at a time, one exercise never reached by the path) becomes ready; Ear Improvisation with no level gets no coverage picks (DA-COV-EAR-1).
  - *DA hosting (unchanged):* the picks are the segment's strengthen answers (Appendix D A3 item 5); the path's item-4 steps keep their place, and the picks change no minutes.
- **The promotion round** (rule 2a). **Every promotion-round rule is PM's** (main session, v15): SPEC-PROGRESS-MODEL §3.3 is the sole owner of when a round is offered and may start (readiness; **the cold rule, area-scoped**: own-area Ear evidence, own-area by-ear instrument takes and own-area level-test takes), the item floor, the SPRT and its α (first rounds and retries), truncation, abandonment and resumes, the 7-day close and the cooldown with their clocks (item-blocked and carry-blocked days, away days), skips, declines and picks, **carried checks after an interrupted round**, the waits, and the cards. DA restates none of them and does not interpret them; it plans minutes for a round when PM says one is offered and keeps only the accounting below. Pinned: PM v12 (`420ffe70`). **Rounds are planned only inside Ear sessions** (PM v11 review M8, §3.3 Offered): an instrument or Voice session never plans one; Home may show PM's round card, which starts an Ear session whose first block is the round.
  - **Minutes, first round:** a **3-minute** block. **A retry** (PM's stricter round, ≈ 4–4.5 min): a **4.5-minute** plan, which the whole-minute plan holds as a **5-minute block** (main session, v15). Each round, first or retry, has its own F test (F ≥ its block), its own reservation when it waited for lack of minutes, and a review yield of at most its own block, at most every other Ear session (every third at 1×).
  - **Never cut by the budget:** the round runs to its decision (§9.1, single-result line); its real clock is its P and C on its area; the difference from the planned block comes from, or goes to, the session's last segment within its floor and cap, and any rest is time past T (PM A-DA). PM's time model gives a first round ≈ 2.7–3.8 min (max ≈ 5.8) and a retry ≈ 4–4.5 min; the harness uses both.
  - **Place:** the session's first block on Ear, before the check pass (§4.2 rule 3), when PM's cold rule allows it; otherwise DA plans no minutes for it that session.
  - **A round PM declares not startable** (declined, a pick, blocked, warm, carried checks first): P = 0 for it that day; its planned minutes return to the segments up to their caps; a re-offer PM schedules is reserved from the segments, never from the review.
  - **An abandoned round, in minutes:** the minutes it ran that day are P = C on its area; the rest of its block goes back to the session's last segment within its cap; a resume PM schedules is planned like a fresh round of its kind.
  - **Measured against gaming and honest interruption** (v12–v14 harness, under PM v8's rules then; PM v12 §3.3's gate re-measures them under its own rules): never-quitting 4.4 % per readiness at a true q 0.5, ahead-and-away 1.9 %, ahead-then-Later 2.0 % (`da13\outR_*.txt`).
- **The Ear seal is the round** (PM v3 §5.3: the checkpoint of an Ear unit is the promotion round of its main area at the unit's section level). v7's separate Ear checkpoint concept line rested on PM v1 text that v2 removed; it is withdrawn.
- **Capacity under A3** (`pathspeed10.test.ts`, reviews on 4 of 7 days, the confirmation cap, 0 / 1 / 2 rounds a week; today 20 at Ear 20, 28 at Ear 25–30): **with ≤ 2 steps per axis-day, 23 / 20 / 17 path steps a week at Ear 20** (with a 10 % input gate 21 / 18 / 15); one step per axis-day gave 18 / 15 / 12. Ear exam 20: 34 / 32 / 30; Ear 25: 43 / 42 / 41; Ear 30: 67 / 64 / 61. So Ear 20 now runs at 0.85–1.15 × today's pace (0.75–1.05 × with the gate), and faster learners (more rounds) lose 3 steps a week per round, not 6.
- **What the second step costs the strengthen slot** (`pathspeed11.test.ts`, round 9 minor 7; Ear readiness, PM §3.2, is built from strengthen trials). Strengthen answers a week at 1 → 2 steps per axis-day, 0 / 1 / 2 rounds: **Ear 20: 229 / 235 / 241 → 199 / 205 / 211 (−13 %)**; Ear exam 20: 189 → 147 (−22 %); Ear 25: 249–261 → 207–219 (−16 %); Ear 30: 341–365 → 215–227 (−37 %, and 7 axis-days a week at the 1-answer minimum). At the presets no axis-day falls to the minimum, and ≈ 200 strengthen answers a week stay far above PM's readiness trials (cold trials come from the check pass, not this slot). The rounds a week are an input of this model, so the round rate itself is unchanged; DA-MEAS-1 reads Ear readiness latency under PERDAY 2.
- **Rounds in the ledger harness** (`ledger11.mjs`; an area ready on 8 % of days, 30 % for a fast learner): see §9.8; the decline-once learner is re-offered at the next cold Ear session at every Ear preset; an abandoned round resumes within 1 session; a losing or second abandonment is a fail.

**Concept pace on instruments and Voice (the true claim).** The concept line introduces min(readiness, 1–2 a day). On the real catalogue the cap rarely binds: piano's path holds 51 concept steps (47 topics, 4 lessons; ANALYSIS §1.1), guitar 37, bass 33, voice 30, drums 12, so a learner rising a level a month in every area meets well under one concept a day. In the stress profiles where demand exceeds the cap, the levelled-past concepts become "known from your playing" and the share is reported (§4.3). **Sub-daily throughput** (`ledger11.mjs`, a concept ready on 30 % of days, the follower): **1.56–2.03 concepts a week at 3× and 0.91–1.33 at 1×**; the first concept waits for minutes on 52–68 % of its ready days there (the derived pNoF; 0 at the daily presets), and the 2-day reserve then runs it. Today's path block gives 9 steps a week at the preset, mostly technique levels that A+ now derives from practice. Every minute the concept line does not take stays in F, the ledger's correction room.

---

## 4. Hosting: `shapeSegments`

### 4.1 Why not `shapeCore`

`shapeCore` (workout2.ts:317) caps content blocks at `blockRange(T)[1]` minus the fixed blocks (1 at T ≤ 10; :323), merges blocks under `minB` (:338–345), adds `ending` / `tune` / `game` candidates and splits keys from 45, independent of the weights. On the allocation's minutes it loses the path block on review days at 21–30 min, never makes one at ≤ 10, has no improv host at 20 with reviews, and moves minutes from 45 (412 instrument cases in the round-2 harness). Generated allocated plans therefore use `shapeSegments`; `shapeCore` stays for templates and focus sessions.

### 4.2 Rules (generated allocated plans only)

| # | Rule |
|---|---|
| 1 | **Warm-up** (`rubato`; `vocal` in Voice; **none in Ear**). Rotation: piano (jazz and pop) Harmony → Comping → Solo piano; piano (classical) Harmony → Solo piano (Comping is jazz only, SPEC-SOLO-PIANO v0.4 §0); guitar Harmony → Comping → Chord-melody; bass Lines & harmony → Time & groove; drums Coordination → Fills & form (Rudiments is Technique and Grooves the side axis: neither warms). Start at (day index mod n). The warm-up material is an **exercise** of the first rotation axis that has **no due check of any kind on that exercise**: secondary cells included (a Time cell on a Comping rung, K1; a Touch cell on a Solo rung, K4), and **Q17's placed-tier cells included** (H2:128 coldness is per exercise). No such exercise → the next axis; none → no warm-up. Minutes = min(`warmMinutes(T)`, what the segment keeps after its checks); a block only when ≥ 2. **Voice, every voice day:** the vocal warm-up is first, before the check pass (H2:142, SM:668; Appendix C, C11). When Range is planned it is `vocalWarm(T)` = max(2, `warmMinutes(T)`) minutes carved from Range's segment, whose **floor is max(3, vocalWarm + 1)** (3 below 25 min, 4 at 25–34, 5 at 35–44, … up to 9), so ≥ 1 minute stays for Range's checks. When the rotation leaves Range out, it is a **fixed 2-minute Range line** in the day's fixed cost. Its items are **Range items with no due check** (H2:142's coldness is per voice item); when every Range item has one, non-cell SOVT exercises, which do not count toward Range's `minTakes` but **do feed the line** (the 2-minute line is fed by its own takes, SOVT included, so it never leaves a debt). Its sung Range items count toward Range's `minTakes` (§11.1). **The line never counts toward Range's weekly count or the rotation's `owed`.** The carved warm-up never counts toward a game-hosted Range segment's non-game part (rule 8). |
| 2 | **Check pass** (`checks`). Its own block, before the review: every planned axis's due checks (1 take each: 45 s content, 15 s Ear), the axis's carried checks first (oldest first), then its fresh checks, then its Q17 cells (hash order). Per axis at most (takes − 1) of its segment; **on instruments also leaving ≥ 1 min of the segment**; on Voice and Ear the (takes − 1) bound leaves ≥ 1 take for the rest of A3 (item 5); on Range the warm-up's minutes are that remaining practice. Deficit order; side-block axes included. A 1-minute pass grows to 2 with the axis's next segment minute. **When the axis has no spare minute** (worked day 12), the check runs as the first visit of the main host, ahead of the review, which follows that first host chunk. **Ear exception:** on a round day the round stays the session's first block and the fallback visit follows it, so no Ear practice ever comes before a round (the sweep asserts it). **Checks above the cap wait (not offered, A7).** **A7 starvation guard:** an axis whose checks have already waited one session gets ⌈n × take ÷ 60⌉ minutes from F (n = those checks; §3.1 order); on Voice Range with no F left, the warm-up gives up one minute (never below 2). **Pull-in** (§3.5) brings a starved axis that is not in today's rotation ahead of the axes whose week is already met. **Bounds** (§4.3, measured): normal load ≤ 2 sessions of the axis (≤ 7 days) at every pace; heavy load ≤ 2 sessions at the daily pace, ≤ 3 at 3×; at 1× Voice Range holds one check per Range day, so a heavy backlog waits up to 9–15 of its sessions (capacity-bound; DA-MEAS-1 reads the latency). Then the **review** (`warmup`) when reviews are due (`reviewMinutes`, workout2.ts:300, ≤ round(0.2 T)). **`reviewMinutes` counts only non-sounding reviews** (path-question reviews); a sounding review (the FSRS probe of a cell) is a due check, joins its axis's check pass, and its time is not reserved twice. |
| 2a | **Ear promotion round** (`round`, Ear only). **All its rules are PM §3.3's** (when it is offered and may start, cold, the item floor, clocks, carried checks, declines, picks, resumes, waits). DA's part: when PM offers a round that may start, one block on that area **as the session's first block, before the check pass**, in Ear sessions only (PM v11 review M8, §3.3 Offered); **3 minutes for a first round, 4.5 for a retry (a 5-minute block)**; from F when it fits, else reserved after waiting for lack of minutes, the review yielding at most its own block, at most every other Ear session (every third at 1×); run to its decision; P and C on that area = its clock. Never an offered check. |
| 3 | **Main host** (`keys` / `strengthen`). The segments, most owed first; the warm-up's segment continues first. From 45 min it is 2 blocks; from 90, ⌈total / 20⌉ blocks, capped so the day has ≤ 12 blocks (`LIMITS.maxBlocks`, workout2.ts:62). Blocks are equal in size (largest remainder); a segment may continue into the next block; its minutes never change. **Session order (v13, the one wording §1, §9.4, both harnesses and the sweep use):** on Ear **the round first** (cold), then the check pass and the review; elsewhere the warm-up, the check pass and the review; **the owed doses** (rule 6; on a carrier day the main host opens with Technique and its carrier take, §3.4); **the concept line(s)** (rule 4); then the main host and the side host (rule 8) **by debt: the side host (and Repertoire, rule 7) goes ahead of the main host when its axis is the day's most owed axis, else after the main host**; the add-on closes the session (worked days 1 and 16). An early stop cuts from the end of this order. |
| 4 | **Concept line** (`path`, L min on a day a concept is ready, §3.6; else none). Played right after the owed doses (rule 3); introduced only when fed |
| 5 | **Add-on** (`game:licks` / `encore` 2 min, `pieces` / `rep-review` 3 min). From F only, **never from a segment**. Precedence in F (§3.1): (Ear) round → concept line → starvation minutes → an add-on waiting ≥ 2 days → the family dose → the Touch dose → an add-on → Q17 → **the second concept**. `withLicks` / the piece review (workout2.ts:234–275) no longer run after the shaper for allocated plans. |
| 6 | **`family`** (Time primary dose, 4 min). Owed once Time's **area level ≥ 3**, **by `doseQuota` (§3.1), read from the plan's sessions per week and minutes: 2 a week in the daily class, 1 in the 3× class; in the 1× class Time and Touch alternate weekly, one dose a week in total (a course with only Time gets Time every week)**. Daily class: on the practice days on which F ≥ 4 after the concept line, the starvation minutes and any waiting add-on; **3× and 1× classes: reserved in the fixed cost** on every practice day of the week until the quota is fed, **except on a day the week has no spare session** (the most owed axis needs every remaining session), when the dose comes from F if it fits. In both cases **until the quota has been fed that week**: a dose cut by an early stop or left unfed does not count and is offered again on the next practice day of the week with room; not carried past the week's end. **Doses are played ahead of the segments** (rule 3). **Touch dose** (`control` / `k-pedal`, 3 min, MIDI): owed by the dose quota once Touch's area level ≥ 3, next in the F order (§3.1) at the daily pace and reserved at 3× and 1×, hosted inside keys, played ahead of the other segments, counted only when fed (as the family dose). **At 1× the week's turn** alternates by the week index since the course's first week (even weeks Time, odd weeks Touch); a week whose turn falls on a dose that is not owed (Touch without MIDI, or below Level 3) gives the turn to the other one. **Q17 minute** (1, from F): while an area's N1L count is open, its segment plays **2 cells at `placedTier` from 2 different exercises**, chosen by a date-salted hash over its `placedTier` cells (working and passed) **whose exercise has no due check today** (H2:139: no two cold cells of one exercise in a session; a cell that already has a due counting check is never drawn a second time), never by performance. With fewer than 2 such exercises, fewer cells are drawn. **The 2 cells are due checks for rules 1 and 2 and for A3 item 1's cap**: the warm-up avoids their exercises, they run cold in the check pass after the axis's own due checks, and the +1 minute is that cap's room. A cell that does not fit is simply not drawn that day (it is not due, so it never waits or counts as unplayed). |
| 7 | **Repertoire** (classical): the `repertoire` block, the whole segment (≥ 4) |
| 8 | **Side host.** Improvisation (drums: Grooves) from 4 min, counted after the warm-up carve; else an F rung inside keys. In Ear / Voice from 30 min, **one** `game` block a day (v16.4) hosts **part** of its axis's segment when the game part gets ≥ 3 (segment ≥ 5 Ear, ≥ 6 Voice; v16.2; DA-SHAPE-2's sweep and §4.3's game-host counts were measured under the old "segment ≥ 3" threshold and are re-run). **A game block fills balance minutes only (PM v12 M6):** it is a P/C-only line on its axis (§3.1, §9.1, §9.3a), but its answers are not measured takes (§3.1), so it never serves Ear readiness (PM §3.2a `EarTrial`), `minTakes`, "fed" or the weekly count. **The axis keeps a non-game part** that day, sized to feed by count: **≥ max(2, ⌈`minTakes` × cost(take) ÷ 60 + brief⌉) minutes** of the same axis's strengthen or path items, outside the game, in the same segment (Ear: 6 answers × 15 s + a 15 s brief → **2 min**; Voice: 3 takes × 45 s + brief → **3 min**). The game block takes the segment's minutes above that part and is planned only when it gets **≥ 3**, so a game block needs a segment of ≥ 5 min on Ear and ≥ 6 on Voice. **The vocal warm-up never counts toward the non-game part** (coordinator, v16.2): a Range segment hosting `runcatcher` needs `vocalWarm(T)` + 3 + 3 minutes, else no game block. **The segment's "fed" and idle guard read its non-game pieces only** (§11.1); the game block's clock is credited by its own term (§9.1). Voice game blocks follow the same accounting (a consequence of §3.1). Its place in the session follows its axis's debt (rule 3). Map: highway, euclid → Rhythm; rush-interval, melodypuzzle, holdnote → Melody; rush-chord, rush-progression, darkside, tonnetz, rush-voicing, reharm, thirdjump, whichpair → Harmony; rush-note → Sight-reading; bordercontrol, crossword, mirror → Theory; voice: flight, singinterval, rush-interval, singback → Pitch, runcatcher → Range. |
| 9 | **A main host below its minimum** (counting the check pass) takes back the side segment; still short → it may run at ≥ 2. The side host qualifies on its whole segment (≥ 4); after its check-pass minutes it may run at ≥ 2. Nothing is merged away. |
| 10 | **Non-main hosts over 20 from 90** (improv, Repertoire) split into equal same-axis blocks |
| 11 | **Slipping items** (closed items that failed twice this week, workout2.ts:451) join their axis's check pass as refresh probes. They no longer make a separate warm-up. |

### 4.3 Harness

**Sweep** (`run14.mjs`, the v13 shaper `shape14.mjs`: rule 3's session order, the concept line after the doses, **the Ear round first**): **333 520 cases**, **0 errors** with the round-first checks (no Ear practice, check pass or review before a round); Ear rounds hosted 4 752 of 5 498 round cases, as before. Re-run, not hand-edited: `out14.txt`, `outW14.txt`. 222 Ear and Ear exam cases at 10–15 minutes with a reserved round make the greedy test plan infeasible (the rotation then drops an axis, as §3.5 says); they are not counted as cases.
- Matrix: 12 profiles × T = 10 … 180 (22 steps) × 0 / 1 / 3 / 9 / 20 due × guide / choose × the concept (on every axis, the non-axis line, or not ready; Ear: none) × every game axis × family on / off × {none, Touch dose, Q17, licks, a starved axis; Ear: a round fresh or reserved} × MIDI / mic. On every third voice case the rotation leaves Range out.
- Each case draws a random set of due **exercises** (3 per axis, p = 0.25, plus a Time cell on Comping#0 and a Touch cell on Solo#0 with p = 0.3), Q17's hash-chosen cells (only from exercises with no due check) as due checks, and a random most-owed order.
- Checks: Σ = T; block minimums; ≤ 20 from 90; ≤ 12 blocks; hosted = allocated per axis; the concept line, the Ear round, review, add-on, family and Repertoire never lost; **on Ear the round is the session's first block** (before the check pass, the 1-minute fallback visit and the review; no Ear practice before it); **no warm-up (instrument or voice) on an exercise or item with a due check**, Q17 cells included; **every voice session starts with a ≥ 2-minute vocal block, before its check pass, Range planned or not**; the check pass never after the review; the improv block kept when its segment qualifies.
- Q17: 131 120 cells placed, **100 % in the check pass, 0 warm-ups on their exercise**, none sharing an exercise with a due check.
- Ear rounds: 4 752 of 5 498 round cases hosted; the rest waited (F < 3 and not yet reserved).

**Maximum blocks:**

| T | 10 | 11 | 12–15 | 17–20 | 22–27 | 30–40 | 45–75 | 90 | ≥ 105 |
|---|---|---|---|---|---|---|---|---|---|
| Blocks | 5 | 4 | 5 | 6 | 7 | 8 | 9 | 11 | 12 (cap) |

**Worked days** (`worked14.mjs`, v13 block order, regenerated in `outW14.txt`; days 17–18 add Ear rounds with a 1-check day; piano jazz on MIDI unless stated; `{x}` = the concept line's charge):

| # | Case | Blocks |
|---|---|---|
| 1 | 30, Harmony #0–#2 due, a Time cell due on Comping #0; concept on Solo | rubato 3 [Comping #1] · checks 4 [Harmony 3, Comping 1] · path 2 {Solo} · keys 14 · improv 7 |
| 2 | 30, 9 reviews due, concept on Touch, a Touch cell due on Solo #0 | rubato 3 [Comping #0] · checks 2 [Solo 1] · review 4 · path 2 {Touch} · keys 13 · improv 6 |
| 3 | 30, no concept ready, family day, Touch dose, licks waiting | rubato 3 [Solo #0] · **family 4** · keys 21 [… Touch 3 …] · addon 2 |
| 4 | 30, Q17 open on Harmony (its cells on Harmony #0 and #1) | rubato 3 [**Harmony #2**] · checks 2 [**Harmony: the 2 Q17 cells**] · path 2 {Solo} · keys 16 · improv 7 |
| 5 | 10, 3 reviews due | checks 2 [Technique] · review 2 · keys 6 [**Technique 1, its carrier take 1**, Harmony 3] |
| 6 | Voice pop 10 (1×), a day without Range | vocal 2 [the Range line, Range #0] · checks 2 [Pitch] · path 2 {Pitch} · strengthen 4 |
| 7 | Voice jazz 25, 3 due, Range #0 due, concept on Improvisation | vocal 3 [Range #1] · checks 3 [Pitch, Range, Harmony] · review 2 · path 2 {Improvisation} · strengthen 15 |
| 8 | Voice classical 25, 20 due, a Range check waited one session (F = 0) | vocal **2** [Range #2] · checks 2 [Range 2] · review 5 · path 2 {Pitch} · strengthen 10 · repertoire 4 |
| 9 | Drums 25, Coordination #0–#2 due, concept on Grooves | rubato 3 [Fills #0] · checks 2 [Coordination] · review 2 · path 2 {Grooves} · keys 10 · grooves 6 (one Coordination check waits) |
| 10 | Ear 20, 3 due (no concept line: the segments draw the path's steps) | checks 2 [Melody, Harmony] · review 2 · strengthen 16 |
| 11 | Piano classical 30, no concept ready | rubato 3 [Harmony #1] · keys 18 · repertoire 9 |
| 12 | Piano 20, 3 reviews due, a Harmony #0 check, no spare Harmony minute | rubato 2 [Harmony #1] · keys 16 [**Harmony first: the 1-minute check**, then the rest] · review 2 (rule 2's fallback) |
| 13 | Ear 20, 3 due, a promotion round ready on Harmony | **round 3 [Harmony]** (first, cold) · checks 2 [Melody, Harmony] · review 2 · strengthen 13 |
| 14 | Ear 20, 20 due, the round waited one session | **round 3 [Rhythm]** (first, cold; reserved, the 4-minute review yields) · checks 2 [Melody] · strengthen 15 |
| 15 | Ear exam 20, 9 due, a round ready on Theory | round 3 [Theory] (first, cold) · checks 2 [Melody] · review 4 · strengthen 11 |
| 16 | Piano 30, family day, **Improvisation the most owed** | rubato 3 [Harmony #2] · family 4 · path 2 {Solo} · **improv 6** · keys 15 (the side host goes ahead of the main host by its debt) |
| 17 | Ear 10, 3 due, a round waited one session, Melody #0 due (an ordinary check pass after the round) | **round 3 [Harmony]** (first, cold) · checks 2 [Melody] · strengthen 5 |
| 18 | Ear 15, 9 due, a round waited, Rhythm #0 due (an ordinary check pass) | **round 3 [Melody]** · checks 2 [Rhythm] · strengthen 10 |
| — | **Rule 2's fallback on Ear** | not reachable on Ear: in the 333 520-case sweep the fallback first visit fires 5 551 times, all on instruments and Voice, never on Ear (`out15.txt`), because an Ear floor of 2 minutes with 15-second checks always leaves the check pass a second minute. The round-first exception is therefore a guard: the sweep asserts it, and the round-13 reviewer's mutation (the round after the fallback visit) gives 4 691 errors |

**56-day runs** (`run8.mjs`) at the preset length and at 60. Reviews on 4 of 7 days; random exercise-level dues; **waiting checks carried** (still due, oldest first) with the A7 guard; an early stop at 60 % of T on 30 % of days.

| Course, preset | Warm-up on a due exercise / item | No warm-up possible (instrument) | Voice without warm-up | Per-area early-stop skip share (max) | Checks offered on their due day | Longest wait (sessions), largest backlog | Family / Touch dose a week | Errors |
|---|---|---|---|---|---|---|---|---|
| Piano jazz / pop 30 (also with Q17) | 0 | 12–20 days | — | 0.0 % | 92.8–94.0 % | 1, 2 | 2 / 2 every week | 0 |
| Piano classical 30 | 0 | 5–10 | — | 0.0 % | 97.1 % | 1, 2 | 2 / 2 | 0 |
| Guitar 25; Chord-melody 30 | 0 | 10–17 | — | 0.0 % | 95.1 %; 99.5 % | 1, 2 | 2 / — | 0 |
| Bass, drums 25 | 0 | 3–11 | — | 0.0 % | 100 %; 99.4 % | 0–1, 1 | — | 0 |
| Voice jazz 25 | 0 | — | 0 | 0.0 % | 96.9 % (Range 33 / 37) | 1, 1 | — | 0 |
| Voice pop 20 | 0 | — | 0 | 0.0 % | 97.7 % (Range 40 / 43) | 1, 1 | — | 0 |
| Voice classical 25 | 0 | — | 0 | 0.0 % | 94.3 % (Range 28 / 34) | 1, 2 | — | 0 |
| Voice, Q17 open (Range included) | 0 | — | 0 | 0.0 % | 91.4–97.5 % | ≤ 2, 2 | — | 0 |
| Ear 20, Ear exam 20 (rounds on a quarter of the days) | — | — | — | 0.0 % | 100 % | 0, 0 | — | 0 |
| Every course at 60 | 0 | 0 | 0 | 0.0 % | 100 % | 0, 0 | 2 / 2 | 0 |

- **Heavy-load stress** (due checks at p = 0.6 per exercise, more than the segments hold): with the A7 guard every check waits **≤ 2 sessions** at the daily pace (backlog ≤ 5); without it, up to 7 sessions on piano and **11–14 on Voice Range** (backlog 19–23).
- **Sub-daily carried checks** (`run10.mjs`, 16 seeds × 84 days, **§3.5's ordered key** (owed first, then pull-in, then the priority sum; lag, tilt and r are 0 in this model), the A7 guard; dues arise for the axes practised that session, as in the reviewer's `r6/subdaily.mjs`). Oldest wait in sessions of its axis / calendar days, and the minimum weekly count:

| Run | Normal (p 0.25) | Heavy (p 0.6) | Heavy without pull-in |
|---|---|---|---|
| Piano 20 × 5 (3×) / 15 × 3 (1×) | 1 / 3 d; 1 / 5 d | 2 / 5 d; 2 / 7 d | 2 / 4 d; 3 / 14 d |
| Guitar 15 × 5 / 10 × 3 | 1 / 4 d; 1 / 5 d | 2 / 5 d; 1 / 7 d | 2 / 5 d; 1 / 7 d |
| Bass, drums 10 × 3 | 1 / 5 d | 1 / 7 d | 1 / 7 d |
| Voice jazz 15 × 5 / 12 × 3 (the new 1×) | 2 / 4 d; 2 / 5 d | 3 / 6 d; **15 / 34 d** (backlog 25) | 4 / 7 d; 12 / 28 d |
| Voice pop 15 × 5 / 10 × 3 | 1 / 3 d; 1 / 5 d | 2 / 4 d; **4 / 14 d** | 2 / 4 d; 3 / 14 d |
| Voice classical 10 × 3 | 2 / 7 d | **9 / 30 d** (backlog 19) | 9 / 30 d |
| Ear 15 × 5 / 10 × 3 (v9; the 1× preset is 12 × 3 since Q29, with more room) | 0 | 0 | 0 |
| Weekly count | the pace's count in every run | the pace's count in every run | — |

  - At normal load every check waits ≤ 2 sessions of its axis (≤ 7 days) at every pace (this table runs §3.5's ordered key on the v8 shaper's lengths; v9's added presets keep the same rotation). Pull-in shortens the heavy waits on piano 15 × 3 and voice jazz 15 × 5 and never costs a weekly count (it only displaces axes whose week is met).
  - **Voice at 1× under heavy load is capacity-bound:** Range is 3 minutes there (warm-up 2 + 1), so it holds one check per Range day while more arrive; at 12 × 3 more axes are planned per day, so more Range checks arrive and the heavy backlog is longer than at 10 × 3. That is stated as the bound, and DA-MEAS-1 reads the latency into N1L and the guard.
- **Q19 settled.** v5's Range floor of 3 gave Range's checks 0–1 minute at the Voice preset; carried, that was a 20-check backlog and 32 of 56 days with no Range check (round 5). The warm-up-sized floor removes it with no change to §5.1.
- **Sub-daily Voice** (rotations that leave Range out; T = 10, 15, 20, 28 days each): days without Range 5 / 28 (jazz 10), 3 / 28 (jazz 15), 8 / 28 (pop 10), 5 / 28 (classical 10); **0 days without a warm-up**, 0 warm-ups on a due item, 0 errors. Example (voice pop 10): `vocal 2 [Range line] · checks 2 [Harmony] · review 2 · strengthen 4`.
- **The concept line's minutes** (one concept ready every day, the worst case; 56 days at the preset; every course but Ear): L = 2 runs on 56 / 56 days everywhere; L = 3–4 waits ≤ 1 day for minutes.
- **Competing concepts: latency and throughput** (`conceptRace11.mjs`, 9 areas, 64 seeds × 112 days; the F wait with its 2-day reserve at the **pNoF derived from `ledger11.mjs`** (0 at the daily presets, 0.65 at 3×, 0.56 at 1×; v9 assumed 0.05 / 0.15 / 0.4 / 0.6), one input-gated area, ≤ 2 a day; **a concept is introduced only when its line is fed**: the line sits after the check pass, the review on 4 of 7 days and the day's doses, and a stop before its end leaves the concept ready. Wait from ready to served in practice days, p95 / max (worst area p95), and the share levelled past before introduction ("known from your playing")):

| Profile | Pace | v10: no stop | v10: under (30 % of sessions end at 0.6 T) | v10: habitual ender (every session ends at 0.4–0.7 T) | v9's placement (line last), ender |
|---|---|---|---|---|---|
| **Catalogue-sized** (piano's 51 concept steps over 9 areas × 9 levels) | daily 30 | 2 / 5 (3) · 0.0 % | 2 / 7 (4) · 0.0 % | 4 / 10 (6) · 0.0 % | 31 / 35 · **73.1 %** |
| same | daily preset 25 | 3 / 8 (4) · 0.0 % | 3 / 7 (5) · 0.0 % | 5 / 13 (7) · 0.0 % | 33 / 35 · 70.5 % |
| same | 3× 15 × 5 | 10 / 18 (13) · 0.8 % | 10 / 19 (13) · 0.8 % | 13 / 23 (16) · 3.8 % | 23 / 24 · 71.3 % |
| same | 1× 10 × 3 | 9 / 15 (11) · 9.3 % | 10 / 16 (12) · 13.5 % | 15 / 21 (18) · 32.5 % | 13 / 14 · 72.0 % |
| Placed at Level 4, ~0.6 a day | daily 30 | 4 / 9 (6) · 0.0 % | 4 / 9 (6) · 0.0 % | 6 / 13 (8) · 0.2 % | 33 / 35 · 69.4 % |
| Placed, demand > 1 a day | daily 30 | 5 / 10 (6) · 18.7 % | 5 / 11 (6) · 20.1 % | 8 / 16 (10) · 31.9 % | 35 / 35 · 76.1 % |
| Beginner, every area without a level | daily 30 | 5 / 9 (6) · 41.0 % | 5 / 11 (7) · 42.2 % | 8 / 13 (9) · 51.3 % | 19 / 19 · 83.5 % |

  - **The placement is what matters for early stoppers**: with the line last, a habitual ender reaches it on ~5 % of concept days and 70–84 % of concepts are levelled past; after the doses, the catalogue-sized path loses nothing at the daily pace for any stopper.
  - **The pre-pass rule** (v9) bought 0.6 points at 3× and 2.7 at 1× on the catalogue-sized path (0.2 % vs 0.8 %, 6.6 % vs 9.3 %) and nothing daily; it is dropped because its signal cannot be computed (§3.6).
  - The combined wait is the DA-CONCEPT-2 figure. With the derived pNoF the 3× wait is longer than v9 stated (p95 10, not 7): the first concept finds no F on 65 % of its ready days at 15 × 5 and runs on the reserve.
  - A catch-up queue (left-behind concepts kept ready) stays **not adopted** (v9: it only grows when demand exceeds the cap). The model levels areas on a calendar clock, independent of the pace, so the sub-daily shares overstate the loss there.
  - **In the ledger** (`ledger12.mjs`, a concept ready on 30 % of days, **the line's budget after the warm-up, check pass, review and doses**, rule 3's order; round 10 minor 1): at the daily presets **0 concepts cut for the ledger's stopping profiles** (under, switch: stops at ≥ 0.6 T); **the habitual ender** (every session ends at 0.4–0.7 T) cuts 0–58 lines in 32 × 12 weeks (≤ 7 % of its concept lines; piano 45, voice pop 58), each wait ≤ 3 days; nothing is levelled past (`conceptRace11`: 0.0 % daily, though 24 % of its concept lines there are cut once). At 3× and 1× the under and switch learners have 1–36 cut lines (≤ 11 %), each of which stays ready.
  - **Sub-daily waits in the ledger are a stress test** (round 10 minor 12): its demand of a concept on 30 % of days (≈ 2.1 a week at 3×) is above the 3× capacity (1.56–2.03 a week), so the queue grows: the follower waits p50 5–8, **p95 13–22, max 22–37 days** at 3× and p50 15–24, **p95 32–49, max 41–61** at 1× (queue ≤ 26). DA-CONCEPT-2's figures are the catalogue-sized race, whose demand is below capacity.
- **Two concepts a day in the ledger** (v9's `ledger10.mjs`, a stress demand of 1.5 concepts a day; the v10 move puts both lines in the same place, so the F arithmetic is unchanged): the second concept runs on 1 230–1 380 days in 32 × 84, keeps the queue at ≤ 14 (one a day: ≤ 57), and changes neither the balance nor the fed doses.

---

## 5. Paces and minimums

### 5.1 Presets (`run10.mjs` "presets" for the daily columns; `ledger11.mjs` for 3× and 1×, every course × style, under the dose quota)

- The Range floor and the vocal line move no cell (Q19).
- **The Ear criterion (one for both Ear presets; v15 with retries):** the shortest length at which **a retry's 5-minute block** (PM's 4.5) fits **from F, with the review not yielding, on a typical day** (3 due; reviews fall on 4 of 7 days) (`fcheck.mjs`). **Ear 20 no longer meets it** (F = 4 at 3 due: a first round fits, a retry waits); **Ear 25 does** (a retry fits even at 9 due) → **Ear daily = 25 (Q32)**. Ear exam 20 meets it (F = 6 at 3 due; a retry waits only at 9 due) and stays. On heavier days the round waits or is reserved, and the review then yields at most every other Ear session: at Ear 20 on 0.5 % of review days (1.8 % for a learner with an area ready on 30 % of days). v7 used a different criterion for each Ear preset; the "reserved round, any due" column would give Ear 20 / Ear exam 15 and "from F at 20 due" Ear 25 / Ear exam 20.
- **Piano and classical piano at 3× and 1× change.** With the review in the fixed cost (round-6 minor 6), `ledger8.mjs` gives piano 15 × 5 a minimum weekly count of **2** and 10 × 3 **0**; classical piano 10 × 3 **0**. **20 × 5 and 15 × 3 give 3 and 1** on both. A variant in which the review yields to the rotation at sub-daily paces keeps 15 × 5 at 3, but leaves the review short on most review days, so it is not adopted.

| Course | Every skill + concept line, any number due (Ear: the Ear criterion above) | + concept line, ≤ 3 due | Every skill, ≤ 3 due (the concept line may wait on review days) | 3× a week | 1× a week |
|---|---|---|---|---|---|
| Piano jazz / pop | **30** | 25 | 25 | **20 × 5** | **15 × 3** |
| Piano classical | **30** | 30 | 25 | **20 × 5** | **15 × 3** |
| Guitar pop | **25** | 25 | 20 | **20 × 5** | **12 × 3** |
| Guitar with Chord-melody | **30** | 25 | 25 | **20 × 5** | **15 × 3** |
| Guitar classical (v9) | **30** | 30 | 25 | **20 × 5** | **15 × 3** |
| Bass, drums | **25** | 25 | 20 | 15 × 5 | 10 × 3 |
| Voice jazz | **25** | 20 | 20 | **20 × 5** | **15 × 3** |
| Voice pop | **25** | 20 | 15 | **20 × 5** | **15 × 3** |
| Voice classical | **30** | 25 | 20 | **20 × 5** | **15 × 3** |
| Ear | **25** (Q32) | 25 | 25 | 15 × 5 | **15 × 3** (Q31) |
| Ear exam | **20** | 20 | 15 | 15 × 5 | **12 × 3** (Q30) |

- **With retries (v15):** §5.1's 1× criterion re-run with PM v9's retry rounds planned at 5 minutes and their SPRT lengths (`skipretry16.mjs`, 200 seeds, 3 a week; a retry share of 0.5, the long-run share when ≈ 44 % of rounds fail, with 0 and 1 beside it): **Ear 12 × 3 puts 9.0 % of runs above H2's gate (6.0 % at share 0, 5.5 % at 1; heavy 7.5–10 %) and fails; Ear 15 × 3 0.0 % → Ear 1× = 15 × 3 (Q31)**; **Ear exam 12 × 3 1.0 % (1.5–2.5 %) passes and stays**; 15 × 5 and the daily presets 0.0 % at every share (`outRetry3_*.txt`, `outRetry5_*.txt`, `outRetry7_*.txt`). **Instrument and Voice 1× presets, same criterion** (`skipinst16.mjs`, 200 seeds, 3 a week, normal and heavy): **0.0 % for every course × style** (`outSkipInst3.txt`). Ear 15 × 3 keeps the weekly count of 1 for every profile (`outEar15x3.txt`); Ear 25 daily: follower 0.0000, device split 0.080, over 0.131, under 0.120 (`outEar25daily.txt`).
- **Ear and Ear exam 1× were 12 × 3** (Q29, Q30, v13–v14; Ear moves to 15 × 3 in v15). **The 1× / 3× preset criterion (v14, main session; one rule for Ear and Ear exam):** at the preset's real cadence (3 sessions a week at 1×, 5 at 3×, daily at the daily pace), over **200 seeds** of 56-day runs, an early stopper (stops at 60 % of the session on 30 % of days), normal load: **a preset passes only if ≤ 5 % of runs exceed H2's 10 % skip-share gate** (`skipseeds15.mjs`, the round-13 reviewer's `skipseeds.mjs` with a 5-day cadence added; `outSkip3.txt`, `outSkip5.txt`, `outSkip7.txt`). With the round first (§3.6), a 10-minute check pass follows a 3–5-minute round: at 3 sessions a week **Ear 10 puts 9.0 % of runs above the gate and Ear exam 10 11.0 %** (both fail); **12 × 3 puts 1.5 % (Ear) and 0.0 % (Ear exam)** above it (heavy load 3.5 % / 0.0 %); **15 × 5 at 5 a week: 0.0 % for both**; **the daily 20: 0.0 %**. 12 × 3 keeps the weekly count of 1 for every profile on both courses (`outEar12x3.txt`, `outExam12x3.txt`). v13's single-seed figures (10.8 %, 2.3 %) are withdrawn. The Ear figures quoted at 10 × 3 elsewhere in §9.8 and DA-ROUND-1 are v12 runs, kept as the harder case and labelled so.

- **Voice jazz 1× becomes 12 × 3** (Q21, decided by measurement). With the review in the fixed cost, 10 × 3 fits two voice jazz axes a day at most, and any perturbation of r leaves one of five axes out of a 3-day week: the follower holds 1, but the near, switch, over, under and focus learners fall to 0. 12 × 3 and 15 × 3 give 1 for every profile but skip, lapse and opens (which miss whole weeks by design), under both the ordered key and v7's plain sum.

- **Guitar with Chord-melody, guitar classical and voice classical** (Q22, Q23, decided by measurement). The ledger harness now runs every course × style (piano jazz / pop / classical, guitar pop / Chord-melody / classical, bass jazz / pop, drums jazz-main / other, voice jazz / pop / classical, Ear, Ear exam). Guitar with Chord-melody and guitar classical have 7–8 floor-2/3 axes, like piano: 15 × 5 gives a weekly count of **2** and 10 × 3 **0** for every profile, the exact follower included; 20 × 5 and 15 × 3 give 3 and 1. Voice classical's 10 × 3 gives 0 (a Repertoire day holds Repertoire alone); 12 × 3 gives 1.

- **The dose quota and the presets** (Q25, Q27; `ledger11.mjs`, 32 seeds, round 9 S1). With the owed doses reserved at 3× and 1× (family 4, Touch 3), the presets were re-measured on every course × style. **Bass, drums, voice and Ear carry no doses** (Time is a segment axis on bass and drums; no family or Touch line elsewhere), so their counts are unchanged. **Piano, classical piano, guitar with Chord-melody and guitar classical** keep 20 × 5 and 15 × 3 once the reservation **yields on a day the week has no spare session** (the most owed axis needs every remaining session of the week): without that yield the focus learner (one session in five given to a free pick) falls to 2 at 20 × 5 and to 0 at 15 × 3. **Guitar pop** (Time only, so a Time dose every week at 1×) needs more: **15 × 5 gives the focus learner 2 and 10 × 3 gives 0 for every profile; 20 × 5 and 12 × 3 give 3 and 1 for every profile** (Q27). The yield costs the focus learner a dose in 1.3–5.3 % of weeks; every other profile is fed its quota every week.

Weekly counts at the sub-daily presets (`ledger11.mjs`, 32 seeds, reviews on 4 of 7 days, the ordered key, rule 3's session order, the dose quota reserved): **every course × style keeps the pace's count (3 at 3×, 5 for voice pop and Ear exam at 15 × 5, 1 at 1×) for follow, near, slow, switch, over, under, gated, focus, opens (from its first week), the round decliner, the decline-once learner and the two abandoning learners**. The named exceptions, all still at or above the 3× count: **Ear exam 15 × 5** at 4 for the gated and round-declining learners and 3 for the decline-once and interrupted learners; **voice pop 15 × 5** at 4 for the gated learner (its gated axis is coverable on 4 of 5 days). 10 × 7 is not offered (no slack).

### 5.2 Minimum effective session

**10 minutes of W** (the day's foreground wall minutes of measured takes, §3.1 and §9.1), summed across devices from the cover row. Basis: short practice consolidates (Cash 2009, non-musicians); 3–5-min goal cycles (Carter & Grahn 2016; CML); one climb in the coach is 2 warm takes + up to 6 on a tempo step (keyCoach.ts:28–32) ≈ 5–6 min, and a second segment makes ≈ 10. `LIMITS.minTotal` stays 5.

### 5.3 Minimum weekly frequency, and the correction latency (S10)

- **Minimum weekly frequency per axis: 3 days.** Channel pass: ≥ 8 novel attempts on ≥ 3 days; cells: 3 takes on ≥ 2 days; rungs ≥ 2 visits a week (SM v7 §5.1–§5.3; `WEEK_VISITS` keyIndex.ts:735, counted by `rungWeekVisits` :743). Returns across days beat same-session returns (Simmons 2012; Shea & Morgan 1979).
- **Channel tier time** (2 fresh items per dose, all clean; ×1.5–2 at 80 % clean):

| Pace | Exercise pass | A new Level (≥ 2 exercises) |
|---|---|---|
| daily | ≥ 4 days | ~1–2 weeks |
| 3× | ~1.5 weeks | ~3–4 weeks |
| 1× | ≥ 4 weeks | ~8–10 weeks |

**Over-placement correction (N1L: ≥ 24 cold attempts on ≥ 8 offered days, H2:106).**
- The day count gives a **floor** of ≥ 8 offered days: ≥ 8 days daily, ≥ 3 weeks at 3×, **≥ 8 weeks at 1×**.
- The attempt count is often the binding one. A 3-min floor segment reaches 1–2 cells at `placedTier`, so 24 attempts take 12–24 offered days:

| Pace | Without Q17 (estimate) | With Q17 (decided): 2 cells / offered day, floor-bound |
|---|---|---|
| daily | 12–24 days | **8–12 days** |
| 3× | 4–8 weeks | **≈ 3–4 weeks** |
| 1× | 12–24 weeks | **8–12 weeks** |

- **Q17 conditions:** the 2 cells come from **2 different exercises** (H2:139, one cold take per exercise per hour), chosen by a **date-salted hash** over all `placedTier` cells, working and passed, in the proportion N1L counts. They are never chosen by `need(item)` or by performance. The +1 minute comes from F, not from a floor. **They are due checks for the warm-up exclusion, the check pass and the A3 cap** (§4.2 rule 6), so N1L counts cold first takes, as H2:106 requires. In the 56-day runs the 2 cells are drawn on 87–100 % of days (Voice Range 87–94 %: Range's own checks come first).
- In thin tiers with one exercise, the second cell is unavailable and the gain is smaller.
- **N1L's offered days and Q17** (H2:106 as written): a day counts as an N1L offered day when items at `placedTier` were in that day's plan as the app built it at open (H2:228). Q17's cells are in the plan, so a day on which they were drawn counts **even if they were not played** (an early stop, a pick day). That only advances N1L's day floor (≥ 8); the attempt floor (≥ 24 cold attempts) still needs the takes, so an unplayed day never corrects anyone by itself. A pick-only day with no attempt at `placedTier` is an offered day under the same reading. The cells are never "unplayed" for the skip share (they are not due). DA-MEAS-1 measures the effect.
- **Not yet measured (needs `measure-v20`, DA-MEAS-1):** the false-correction rate of correctly placed learners (v20: 1 / 2400, H2:1212) under 2 attempts a day (within-day correlation ρ_d = 0.15 lowers n_eff), the honest learner's final level, and H10 / H20. Q17 ships with the build, but its measured gate is DA-MEAS-1.

| Weekly count | Label en / he |
|---|---|
| ≥ 3 | steady progress / התקדמות יציבה |
| 2 | progress, a little slower / התקדמות, קצת לאט יותר |
| 1 | you'll touch every skill; each one progresses more slowly / תגעו בכל מיומנות; כל אחת מתקדמת לאט יותר |

### 5.4 The recommended minimum, said plainly (owner, 2026-11-29; Q26)

**The principle.** The learner decides; the app explains the trade-off. Any pace and length stays selectable, and nothing is locked or nagged. When a choice is below what the course needs for its full design, the app says so once, in plain words, with what the choice still gives: "At 3 sessions a week, every skill comes once a week, and Time and Touch take turns."

**Two numbers per course × style, both read from §5.1's measured presets:**
- **Recommended minimum** = the 3× preset: **5 sessions a week of its length**. It is the plan the line *suggests*: the measured preset that keeps every axis at ≥ 3 sessions a week and every Time and Touch dose each week (§5.1, §9.8). Whether a learner's own plan is below it is not read from this number but from the plan's measured outcome (next paragraph).
- **Daily-from** = the daily preset length: the shortest session at which, every day, every axis is served at its full dose (its floor, the concept line, any number of reviews; Time and Touch 2 + 2 a week).

| Course × style | Recommended minimum | Daily-from |
|---|---|---|
| Piano jazz / pop | 5 × 20 min | 30 |
| Piano classical | 5 × 20 | 30 |
| Guitar pop | 5 × 20 | 25 |
| Guitar with Chord-melody | 5 × 20 | 30 |
| Guitar classical | 5 × 20 | 30 |
| Bass jazz / pop | 5 × 15 | 25 |
| Drums (every style) | 5 × 15 | 25 |
| Voice jazz | 5 × 15 | 25 |
| Voice pop | 5 × 15 | 20 |
| Voice classical | 5 × 15 | 25 |
| Ear | 5 × 15 | 25 (Q32) |
| Ear exam | 5 × 15 | 20 |

**Below (v11, one rule, round 10 S3)** = the plan's **measured outcome** falls short of the minimum's: `belowMinimum(course)`, reading that course's `pace[course]`, is true exactly when
- some axis of the plan comes **fewer than 3 times a week** by **`projectWeek(course, sessions, minutes)`**: for a plan equal to a preset, the preset's measured count (§5.1: 7 / 3 / 1); otherwise **one computation, the same one the grid uses** (`ledger14.mjs`, the Custom target): the plan builder run for 12 weeks (84 days) on the course's coverable axes, a fixed due load (reviews on days 0, 2, 4 and 5 of each week, 9 due when the day number is a multiple of 3, else 3), its doses reserved with the reservation's yield off, the follower playing each plan exactly; a first pass aims at every practice day, a second pass aims at the first pass's result; it returns the minimum weekly count over the axes in weeks 2–12 (the same number §10's Custom lines show), or
- on a course with Time or Touch doses, the plan's **dose quota is below the 3× class** (`doseQuota` gives the 1× class: Time and Touch share one dose) or a dose of its quota goes unfed.

It is not "fewer than 5 sessions" or "shorter than the 3× length": a 3 × 25 bass plan reaches every axis 3 times a week and has no doses, so it is **not** below; a 4 × 30 piano plan reaches every axis 4 times a week but falls in the 1× dose class (Time and Touch take turns), so it **is** below, and the line says so; a 6 × 20 piano plan (every axis 4 a week, 1 + 1 doses) is not below; 7 × 15 piano (every axis 3 a week, the 1× dose class) is below. v10's "a daily learner below the daily-from length is not below" is withdrawn: the rule above decides every plan, daily ones included.

**Measured on the Custom grid** (`ledger13.mjs`, sessions **3–7** × minutes 10, 12, 15, 20, 25, 30, 35, 40, all 15 course × style rows = 600 cells, 8 seeds, **every profile**: follow, near, slow, switch, over, under, focus, gated, opens, and on Ear also declineonce, interrupt, callLater; the habitual ender in its own run; `outGrid13.txt`). **The follower's dose figure holds by construction**: a reserved dose is played ahead of the segments, so a learner who plays the whole plan feeds it on the week's first practice day unless the yield fires; it is the promise (DA-DOSE-1) and is fed in every week of every cell. **The other profiles are reported, not promised:** on the six dose courses (240 cells), **near, slow, over, under, gated and opens are fed in every week of every cell; switch in all but one** (piano pop 5 × 25, 1.3 % of weeks); **focus** is short in some week in 107 of 240 cells (daily class: 4 of 19, ≤ 1.3 %; 3× class: 28 of 71, ≤ 22.5 % at guitar classical 5 × 25; 1× class: 75 of 150, ≤ 27.5 % at piano jazz 3 × 25), because its free-pick sessions leave fewer planned sessions than the reservation needs; at the presets it stays at ≤ 5.3 % (§5.1). **The weekly count:** the follower reaches its projected count in all 600 cells; the other profiles fall below it in some week in 14 (near), 1 (slow), 17 (switch), 24 (over), 27 (under), 58 (focus) and 15 (opens) cells, and the gated learner in 366 (its gated axis is coverable on 4 days a week by design); on Ear, declineonce, interrupt and callLater in 16, 14 and 13 of 80. Outside the presets these are reported, not promised. **The habitual ender** (reported): balance median 0.27, p90 1.0, worst 7.4 (piano pop 3 × 10, where some axis gets nothing in a week); doses short in some week in 29 of 240 dose cells, worst 28.8 % (piano classical 6 × 25); at Custom 2 × 10 (no longer offered) 37.5 % (`outEnder2x10.txt`). **`belowMinimum` against the follower's measured minimum:** the oracle is `projectWeek` itself; it differs from the follower's measured minimum in one cell: voice classical 6 × 12 projects 3 (not below) and the follower measures 2 in some week, so the line does not fire there although a week can dip; the definition wins, and the cell is listed in DA-MIN-1. On piano and guitar "below" equals "< 5 sessions or < 20 minutes" in every cell; on the other courses it differs where every axis still comes ≥ 3 times a week (bass 3 × 25, Ear 6 × 10).

**Where it appears.**
1. **The pace picker** (§10's pace sheet): each pace row carries its dose clause (the class `doseQuota` gives that row's plan); a plan for which `belowMinimum` is true (the 1× row on every course, a Custom plan when its outcome says so) adds the minimum line under the row. The row stays selectable.
2. **Settings** (days a week, length): the same minimum line under the controls while the setting is below it.
3. **The weekly zoom-out** (§9.7): one quiet line, once a week, while below; it is the last line of the zoom-out and has no button.

It **never appears inside a session**, never as a toast or a modal, and never blocks or delays a choice. It disappears as soon as the plan is no longer below. The weekly zoom-out is on Today before Start (§9.7), not inside a session.

| Line | en | he |
|---|---|---|
| Minimum | For the best results in {course}: at least 5 sessions a week of {min} minutes. | לתוצאות הטובות ביותר ב־{course}: לפחות 5 אימונים בשבוע, {min} דקות כל אחד. |
| Dose clause, appended to §10's Daily pace row | · {Time} and {Touch}: 2 doses each a week | · {Time} ו־{Touch}: 2 מנות לכל אחד בשבוע |
| Dose clause, 3× row | · {Time} and {Touch}: one dose each a week | · {Time} ו־{Touch}: מנה אחת לכל אחד בשבוע |
| Dose clause, 1× row | · {Time} and {Touch} take turns: one dose a week | · {Time} ו־{Touch} מתחלפים: מנה אחת בשבוע |
| Daily-from (under the Daily row while the length is below it) | Every skill every day from {min} min | כל מיומנות בכל יום, החל מ־{min} דק׳ |
| Zoom-out (weekly, quiet) | Your plan: {d} × {T} min. Recommended for {course}: 5 × {min} min. | התוכנית שלכם: {d} × {T} דק׳. מומלץ ל־{course}: 5 × {min} דק׳. |

§10's pace rows and Custom lines already state how often each skill comes up ("Every skill once a week · … · each skill progresses more slowly"); §5.4 adds only the dose clause, the minimum line and the daily-from line. The `{Time}` / `{Touch}` parts are dropped on a course without them (one dose name, or none: "Every skill once a week."). The tone is the app's: no "only", "just", "you should", "don't miss" or other guilt words; numbers are never 0 (DA-ZERO-1); a Hebrew prefix before a Latin-rendered `AxisName` or course name takes a maqaf ("ו־{Touch}", "ב־{course}", §9.7); `{course}` is `courseName()` with the style when one is set ("Piano · jazz").

---

## 6. What each length covers

Minimum weekly count of any axis, with a lagging axis and reviews on 4 of 7 days (7 practice days / 5 practice days). From da2 (v2 / v3), except the 5-day cells that `ledger8.mjs` measured with the review in the fixed cost (bold).

| Course | 10 min | 15 min | 20 min | 25 min | 30 min |
|---|---|---|---|---|---|
| Piano jazz | 2 / 2 | 4 / **2** | 5 / **3** | daily with ≤ 3 due | **daily** |
| Guitar pop | 3 / 2 | 5 / 3 (**2 for the focus learner under the dose quota**, so the 3× preset is 20 × 5) | daily with ≤ 3 due | daily | daily |
| Guitar with Chord-melody, guitar classical | — | — / **2** | — / **3** | — | daily (30) |
| Bass, drums | 3 / 2 | 5 / 3 | daily with ≤ 3 due | daily | daily |
| Voice jazz | 3 / 2 (1× preset: 12 × 3) | 5 / **3** | daily with ≤ 3 due | daily | daily |
| Voice pop | 4 / 3 | daily | daily | daily | daily |
| Ear | 4 / 2 | 6 / **3** | daily | daily | daily |

Time (instruments with carriers): daily at every length. Touch (piano, MIDI, after phase 0): 22 of 28 days at 10 min, daily from 15.

---

## 7. The key session, the H block and the other feeders

| Piece | Rule |
|---|---|
| `per` (keyIndex.ts:873) | H = 1 + [Solo piano / Chord-melody in today]; bass H1 = Time & groove; F = 1 when Improvisation is in keys; R = 1 when By ear is in the plan. **The check pass is the key session's first visits** (probe-band takes of the due rungs, H2:138). |
| F / CH | F: SM §6.3 rule-checked rungs (rank). CH (SS v2 P5; GCH1–4, BCH1 / BCH3): practice, not rank. |
| R | Salted call-and-response at the By ear working tier (GEN-3) |
| Rotation slot | D / K (SS P2, only while K has an open rung) inside Technique; E inside Harmony; C (licks) from F ≥ 3, ≥ 1× a week |
| Budgets | = segment budgets (§9.1); they bound the scale stretch (keyCoach.ts:1336–1340). A visit the coach ends because a new stage cannot get two takes in the time left (the condition at keyCoach.ts:1345; its comment :1337–1338) is planner-ended: the segment counts as having reached its budget. |
| `minTakes` | 2 for takes > 45 s |
| Drums at 10–12 | keys hosts Grooves and Fills & form |
| Cold check first | **Due checks run before any other sounding take of that exercise** (H2:138). The check pass is its own block, right after the warm-up and before the review; on Ear, which has no warm-up, it follows the round (PM §3.3's item floor keeps the checks after it cold). The warm-up never sounds an exercise with a due check on any axis, Q17 cells included (§4.2 rule 1). A due check whose exercise sounded within the hour is not offered (H2:139). |
| Early stops | The check pass comes before any surplus; checks above the cap are not offered. Harness (`run8.mjs`, **per area**, as H2 computes it): the "under" learner's skip share is **0.0 %** on every area and course, against the 10 % gate. |
| Hands-free | A new axis is a new task kind: brief, count-in on Ready (a tap, a key, or a MIDI note; `useBriefGate`, TaskBrief.tsx:123). Repeats flow. Briefed kinds survive a reload. |
| Timing cue | Count-in + click + now-cue on every timed segment |
| Time cap | Segments sum to T. A segment ends when its clock reaches its budget: the running take finishes (its overrun is not credited) and the rest resumes next time. **Single-result lines** (the Ear round, a lesson, a checkpoint) are exempt: each runs to its result, and the difference from its planned minutes is taken from (or given to) the session's last segment within its floor and cap; any rest is time past T, recorded |
| Focus sessions | Allocation off. The channel doses run in key and family foci (DA's rule). **No plan record**, so there is no debt (§9.2). **A focus or pick session plays its own exercises' due cold checks first** (H2:138). The day's planned checks were already offered when the app built the plan at open (A8). |
| Teacher | First; its items credit their axes; a teacher-only day writes no plan record (its planned checks were offered at open, as on any day) |
| Re-entry | The first session back writes the **re-entry plan** as its record |
| Offered checks | **H2 v20 as written (H2:228):** a due check is offered when it is in the plan the app builds when the learner opens the app that day: the first foreground of the app on the device's local day (H2's day), **on any screen** (Today, Practice, Path, Arcade, Encore / Licks, a lesson, a deep link), for the **course active at open**. A later rebuild that day (a length change, a course switch back) adds its new checks. A check of an axis not in that plan, or above its segment's cap, is not offered. A not-in-plan axis is pulled in (§3.5) when it has a carried check that waited one of its sessions or ≥ 3 checks due. **Accepted and measured:** a learner whose active course at open is another course offers nothing in this one that day (cross-course selection; route model §9.5, DA-MEAS-1). |
| Supersedes | PS §3.1–3.2 for generated plans; PS §3.3's block counts; PS §4 "+5 min" is extended by Keep going |

---

## 8. Learner controls

| Control | Rule |
|---|---|
| Length | Chips + the pace's own length (§10.1); a change shows its consequence for 4 s |
| Days a week | **3–7** (the streak's `WEEKLY_TARGETS` 3–6 plus every day; 2 is not offered). Below the recommended minimum (§5.4), the minimum line appears under the control; the choice is never blocked |
| Pace | **Stored per course (v12, main session): `pace[course] = { label, sessions, minutes, days }`** (label daily / 3× / 1× / Custom; `sessions` = practice sessions a week, `minutes` = the session length, `days` = which weekdays when the learner set them). A preset fills that course's entry from §5.1 (piano 3× = 5 × 20, Ear 3× = 5 × 15); a manual change makes that course's entry Custom. **The pace pill, `doseQuota` and `belowMinimum` all read the active course's entry**, never another course's. **Every old global reader is scoped to a course:** `weeklyGoalMin` (src/engine/practiceSession.ts:61, `minutes × sessions`) reads the active course's entry at App.tsx:773 (the goals), :3026 (the session goals) and :3083 (passed to SessionEnd), the last two from the course of the session just built or ended; the session length `baseMinutes` (App.tsx:2938) reads the course being built; SessionEnd's "Tomorrow: {T} min" (`dailyMin` and `tomorrow.minutes`, App.tsx:3084 / :3089) reads the course of the session just ended. Writers go through TV v32's `setDated(key, value, course?)` (§8 next row). **Migration:** the single synced `dailyMinutes` / `practiceDays` (src/storage/progress.ts:449 / :451) are copied into every existing course's entry once; **an absent value migrates to the default pace, daily at the course's daily preset** (not progress.ts:451's "absent = 5", which would make a learner who never chose a pace Custom 5 × 30; Q1's default is daily 30). Then they are read only through `pace[course]`. A two-course fixture is DA-PACE-1 |
| Streak weekly target (v11; per TV §4.2 since v15) | **Choosing a pace sets the streak's weekly target to that pace's sessions a week** (daily → **`7`**, written explicitly, never an unset or 0 sentinel; readers still treat unset, 0 and 7 as daily; 3× → 5, 1× → 3, Custom → its `sessions`, the count, not the weekday list). **The rules are TV v32 §4.2's** (canonical): every dated value is written through **one setter, `setDated(key, value, course?)`** (DA's pace choice included; a global writer with no course writes for the active course only, and `dailyMinutesLog` is seeded per course on that course's first append); a **server trigger** (`toneturn_profiles_settings_union`) unions `streakWeeklyLog`, `dailyMinutesLog` and `weekStartLog`, so no push drops an entry; logs are seeded from `'0000-01-01'`; an entry takes effect **from its own day** (`targetOn`), and **the change week is judged by the lowest target in force during that week**, so neither raising nor lowering the pace mid-week costs a follower a freeze or the streak (DA-STREAK-1); **P04's minutes are per course**, `minutesOn(course, day)`; weeks start at **`weekStartOn(day)`**, and a week-start change applies from its first occurrence after the current week, the days between forming a **stub week**; **the streak stays global**, its target the last pace set explicitly. The learner can still set the target by hand in the Practice Diary (App.tsx:4727, PracticeDiary.tsx:299–303), through the same setter **DA's own counts in a change week** follow the same rule: the weekly-count strip, the rotation's `owed`, and the dose line ("k of n") use **the lower pace's count and quota** for the week a pace changes, so the zoom-out never reports a shortfall the change created (a 1× → 3× change on Friday asks for 1 per axis and the 1× dose that week). **Accepted gaming:** a learner can lower the pace for one day each week and raise it the next, so every week is judged by the lower target while the pill shows the higher; the gain is small (they could set the lower target by hand), and it is stated, not prevented |
| Leave out (PM v12 M9) | *Removed 2026-12-03 (owner): topics cannot be left out; only modes and hardware. Built on branch no-leaveout (also *Hide this topic* / `pathHidden`).* **Modes and hardware only:** no microphone (sung and mic-graded items), no singing (sung items in any course), no MIDI (Touch and MIDI-only items). A left-out mode makes the items that need it not coverable (§3.1), so the plan skips them and an axis with no coverable item that day is not planned; the plan never shows a debt for them. **A whole area is never left out.** `pathLeaveOut` (progress.ts:366, area `DomainId`s) is retired at the build:<br>• **readers changed:** path.ts:932 (`eligible`; the area test goes), :933 (the sung test reads `noSing` only), :1133 and :1314 (P15), all fed through Path.tsx:170; App.tsx:2975 (`validateTemplate`'s `leaveOut`, workout2.ts:214–218: the `ok.leaveOut` parameter is dropped), App.tsx:2984's `leaveOut` argument (dropped with **`SuggestInput.leaveOut`**, workout2.ts:83, which nothing in workout2.ts reads; course scoping already comes from the course's own blocks), **`PathInput.leaveOut`** (path.ts:206, and `eligible`'s `Pick<PathInput, 'leaveOut' | …>` at :925; written at Path.tsx:170 and courses.ts:230: dropped), courses.ts:230 (`courseInput`'s voice / jazz / instrument filter of `leaveOut` goes; `noSing: c === 'voice' ? false : …` stays) and the dependency lists App.tsx:2989, :3376, Path.tsx:214;<br>• **writers removed:** SettingsScreen.tsx:211–214 (the area chips), Intake.tsx:498–501 (the area chips) with Intake.tsx:328's copy, App.tsx:4000 (`WaitingAsk`'s handler) with TodayExtras.tsx:32 (its `onLeaveOut` prop) and :40 (the `data-wait="out"` button), and Onboarding.tsx:110 (`pathLeaveOut: []`);<br>• **field dropped:** `Intake.leaveOut` (engine/intake.ts:36; Intake.tsx:312; Onboarding.tsx:104's `leaveOut: []`);<br>• **migration, once:** a stored `voice` entry (today "no singing", path.ts:933) becomes `noSing: true`; then `pathLeaveOut` is cleared.<br>A learner who wants less of an area uses the pace, the tilt ("Less of") or the focus. DA-LEAVE-1 |
| Style focus | Selects and blends the base table |
| Tilt | "More of" up to 2 axes, "Less of" 1: share × 1.5 / × 0.5, priority ±0.3, and the tilted target in the plan record. Floors stay; "less" never falls below the pace count; the sheet shows the real effect (`projectWeek`). AI tilt (±0.1, workout2.ts:437, :533) is a factor of 1 ± 0.5 on Improvisation; AI × learner, clamped to [0.5, 1.5]. Bounded choices, per Evans 2015. |

---

## 9. The balance ledger

### 9.1 Units: the segment clock and the clamp

```
B(s)    = planned minutes of segment s + its overhead share              (a line: its planned minutes)
b(p)    = the piece budget of piece p of s (§3.1): its block minutes + its share of s's overhead
W*(s)   = Σ over the pieces p of s of ( b(p) when the planner ended p, else p's clock )
Bg(a, k) = Σ planned game-block minutes on a on day k                    in the day's plan record (§9.2)
P(a, k) = credit( Σ B over a's segments and lines on day k + Bg(a, k) )  from the day's plan record
C(a, k) = credit( [a fed on day k ? min( Σ over devices and over a's segments and lines of guard(W*), Σ B ) : 0]
                  + min( Σ over devices and a's game blocks of guard_g(G*), Bg(a, k) ) )
          (v16.4: each term is clamped by its own plan, Σ B and Bg, so neither can fill the other's share; both are
           read from the cover cells: the non-game part from cred10 / eff10, the game part from gcred10 / geff10, §11.2)
          + credit of unplanned time on a (Keep going, picks, extensions) at its own guard(W)
G*      = a game piece's clock, or its block minutes when the planner ended it (as W*); inside the same cross-device clamp
guard(x) = x, or min(x, E / 0.3) when E < 0.3 × the real wall time      (the idle guard)
E       = Σ over takes of min(active seconds, 2 × cost(take)) / 60
W*, B, E of a game-hosted segment: its non-game pieces only (the game piece is outside W*, so it is never counted twice; game answers never enter E)
guard_g = the idle guard over the game piece itself, with its answers as takes; cost(game answer) = 15 s (the Ear answer constant),
          or the game's own per-answer constant where it has one (balance only; it decides no "fed")
```

**Worked example (v16.2; Ear 30, exact follower, one hosted 5-minute segment: 2 non-game + 3 game; Ear floor f = 2, so 2f = 4).** P = credit(2 + 3) = 4 × 1.0 + 1 × 0.5 = **4.5**. The follower plays the 2-minute non-game part to its budget (planner-ended, ≥ 1 qualifying take, idle guard not binding: fed, W* = 2) and the game piece to its block (G* = 3, `guard_g` not binding). C = credit(min(2, 2) + min(3, 3)) = **4.5**. So P = C and r stays 0 on every game day; v16.1's credit(2) + credit(3) = 5.0 is gone. An unfed day (the non-game part skipped) gives C = credit(0 + min(3, 3)) = **3**; **fed on two devices (the non-game part played offline on each: 2 + 2) with the game skipped** gives C = credit(min(4, 2) + 0) = **2** (v16.3 gave 4); **the same unfed day with the game replayed on a second device** (G* = 3 on each) gives min(6, 3) = 3, so C = **3** again (v16.2 gave 4.5: the replay erased the debt). A game ended early (G* = 1, fed) gives C = credit(3) = 3. Voice 30, Pitch f = 3, a 7-minute segment (3 + 4): P = credit(7) = 6 + 0.5 = 6.5 = C. Overhead shares sit inside B on both sides and change nothing.

**The segment clock.**
- A segment is clocked across **all its pieces**: its warm-up block, its check-pass minutes and its main-host chunks, whichever blocks they sit in. The clock runs while the app is in the foreground on that segment: briefs, count-ins, takes, feedback, the gate page and the "Why?" expander included.
- It **starts** when the segment's first brief or take begins and **stops** when the planner moves to another segment or block, or the learner ends the session.
- **A piece the planner ends counts as reaching its budget:** the budget ran out and the running take finished (that take's overrun is not credited), or the key coach did not open a stage that could not get two takes in the time left (the condition at keyCoach.ts:1345; its comment :1337–1338). So a follower's C equals B whatever the take granularity.
- **A piece the learner ends** (Next, End, leaving) counts at its real clock time. W* is the clock with these two rules applied piece by piece; the formula uses W*, never the raw clock.
- **Single-result lines run to their end** (the Ear round, a lesson, a checkpoint): their budget is their own length; P and C both read their clock (the record's minutes for the line are fixed when it ends), and the planner takes the difference from the session's last segment (§7 Time cap). The idle guard still applies.
- **Overrun beyond B is never credited.** Extra practice is credited only through Keep going chunks, explicit picks and explicit extensions, each at its own clock time (no budget, no record).
- **The overhead share is spent inside each segment** (its briefs and count-ins), not on a separate clock.
- The clock is stored per segment in `WorkoutRun.seg` (segment index, elapsed time), so a resume continues it.
- **Across devices.** `WorkoutRun` is a per-device slot (App.tsx:2933 `loadRun` / `loadSlot`). The cover row's cells carry each device's credited time per axis (§11.2), and its record the planned minutes per axis, not the blocks. **A second device that opens the day's plan rebuilds it from the record's minutes per axis**, with `shapeSegments` on that device, and **skips every axis already at its budget**; a partial axis continues from its credited time (its `WorkoutRun.seg` index is the rebuilt plan's, not the first device's). C is **clamped per day and axis across devices**, each term by its own plan (the `min(…, Σ B) + min(…, Bg)` above). A device that replays offline before it syncs adds nothing beyond B: the replay is the plan played twice, not extra practice the learner chose. **Cold checks across devices:** at merge, a check take whose exercise already has a sounding take from another device within the previous hour is **re-marked warm** (H2:128, :139), so an offline replay of the check pass never adds a cold attempt to N1L, FSRS or the guard. **The split as measured** (`ledger10.mjs` `switch`; the 80 % resume branch changes nothing by construction, so the measured effect is the offline replay alone): on 30 % of days the first device plays a share f ∈ [0.3, 0.7] of the plan; the second resumes the synced clocks 80 % of the time, and otherwise replays from the start for (1 − f) T, so that day reaches max(f, 1 − f) T, like an early stop. Explicit extra time (Keep going, picks) still counts as surplus.

**Pause.** A pause is time with the app hidden (`visibilityState` hidden), or a gap of more than 60 s since the last take or input event. **Only the excess over 60 s is excluded**: a 61-s gap counts 60 s. Input events: taps, keys, MIDI notes, the onsets a take detects on the microphone. **Playback the learner started** (a prompt, a demo, a band chorus) counts as input while it sounds. Reading a brief, a lesson's gate page or a "Why?" expander therefore counts up to 60 s per gap, which bounds idle time at about 60 s per take.

**Active seconds** of a take: its sounding time, from its first onset (after the count-in) to its end (the last note, or the take's end event). For an Ear answer: from the prompt's start to the answer.

**Cost per take** = max(the kind's constant, the take's own expected length):
- constants: content 42 s; novel channel item 60 s; Ear answer 15 s;
- **expected length** from the take's spec (bars × beats per bar × 60 ÷ bpm, plus its count-in): a Piece-coach run, a block chorus, a play-along chorus, a vocal warm-up item.
- So an honest long take is never capped: a 6-minute classical run in an 8-minute Repertoire segment gives E ≈ 6 and E ÷ 0.3 = 20 ≥ 8, so C = min(W, 8). (Under v5's constants it gave C ≤ 4.7, a permanent debt.)

**The idle guard** stops credit for a segment left running: when its takes fill under 30 % of its **real** clock time (E < 0.3 W), C is capped at E ÷ 0.3. It compares E with the real time, never with the credited budget, so a planner-ended stop is never mistaken for idling.
- **Gaming it** (round 5): with the pause rule, idle time is about 60 s per take, so the guard rarely binds for an honest learner. Faking practice in picks (a take every ~4.7 min passes the guard) earns only steering: the ledger feeds no reward (§9.3), floors always hold, and the deficit factor is bounded at 0.5. Planned segments cannot exceed their budget. Accepted.

**Harness** (`ledger8.mjs`, 32 seeds, take-level play: each piece is played take by take at the learner's speed; the planner ends it at its budget, the running take finishing, or by keyCoach's two-take stop on 30 % of the chances; reviews in the fixed cost; OMEGA 0.70–0.95 and efficiency drift +0.3 on half the axes feed the idle guard). Courses: piano 30, guitar 25, drums 25, voice jazz 25, Ear 20, classical piano 30 (the quick set), and all nine daily rows of §9.8 for v7.

| Model | Follower | Follower \|r\| from day 3 | Over |
|---|---|---|---|
| **W*, the clamp, "fed" by take count with the planner-ended rule** (v7, kept; v8 numbers) | **0.0000** on every course | **0.000** | 0.064–0.170 |
| v7, slow learner 1.0–1.2 × / 1.0–1.6 × the cost | 0.0000 / 0.0000 | 0.000 / 0.000 | — |
| v6 "fed" rule (≥ `minTakes` only), slow 1.0–1.2 × | 0.089–0.208 (Ear 0.000) | 0.26–0.43; 1.25 at piano 15 × 3 | — |
| **v8, a real device split** (on 30 % of days the first device plays a share f ∈ [0.3, 0.7]; the second resumes the synced clocks 80 % of the time, else replays from the start, so that day reaches max(f, 1 − f) T) | 0.070–0.125 (`ledger11`, daily, rule 3's order, the pre-dose blocks timed; ≤ 0.164 on 4 × 64 fresh seeds) | 0.27–0.51 (≤ 0.440 fresh; DA-LED-10 bounds it at 0.55; v8's 1.12 came from the old cut order) | — |
| v7's device switcher (device 1 played everything first; 0.0000 by construction, withdrawn) | — | — | — |
| v5 rule (C = raw clock), take-level | 0.098–0.497 | 0.34–0.96 | 0.18–0.48 |
| **Near follower** (v7; 5 % of segments have one piece the learner ends up to one take early) | 0.012–0.073 | 0.027–0.174 | — |

The 0.0000 rows (follower, slow learner) follow from the rules, not from the model: a planner-ended piece counts its budget and a segment that ran to its budget is fed. The other rows show the rules doing work: without the planner-ended "fed" rule the slow learner's 2-minute channel doses go unfed and build debt; without the day clamp a replay is double-counted.

### 9.2 Definition and write rule

```
D(a, today) = Σ_{k ≥ today − 41} λ^(today − k) · (P(a, k) − C(a, k)),    λ = 0.5^(1/10)    (a pure fold of the rows)
N(a)        = max( mean of P(a, ·) over the last ≤ 20 record days since a first had P > 0  × pd ,  credit(floor(a)) )
              pd = the practice days a week stored in the latest record
r(a)        = D(a) / N(a)
```

- **A pure fold:** D is recomputed from the rows at each evaluation. There is no stored balance. k runs from the oldest kept day: the row keeps 6 week-buckets including the current one, so it holds 36–42 days.
- N uses **record days**, not calendar days, and at most 20 of them (at 1×, 3 records a week, the row holds ≤ 18). It does not inflate in a learner's first weeks. **A newly coverable axis** averages only the record days since it first had P > 0, so its N is not diluted by the days before it opened (`opens` profile, near follower, `ledger8`: the new axis's \|r\| from day 24 is 0.03–0.12 at the daily pace against 0.07–0.32 when N averages all 20 records (`outL8_nv5.txt`); at piano 15 × 3, with only a few records, the two are alike, 0.55 and 0.49). N does not move during a lapse, so **r halves exactly as D does** (0.50 over 10 days; DA-LED-4).
- **A pace change:** N uses the old pace's records × the new pd for up to 20 record days, so after a switch to a lower pace the ledger under-reacts for up to ≈ 7 weeks. Accepted: the deficit factor is bounded and floors hold.
- **During a session** the plan is built from D up to yesterday (today's record is not yet folded). Keep going uses today's P − C on top of it.

**The plan record.**
- It is written at the **first measured take of a generated allocated plan** (§3.1; "session" = ≥ 1 measured take of such a plan), from the plan shown at that moment:
  - the planned minutes per axis (segment budgets), including the concept line's axis, the Ear round, the family / Touch / Q17 / starvation minutes, the Time carrier, the vocal warm-up line **and the planned game-block minutes** (Bg; written `<m>g<g>` for the axis, m including g, so the non-game B = m − g);
  - T, pace (pd) and tilt.
- The coverable set is implicit: P = 0 for an axis not coverable that day.
- A focus, "Something else", template or teacher-only take that comes first writes no record. A day with no generated-plan take has **no record** and adds only C (surplus), never debt.
- **The record and "offered" are separate (A8).** The record (P) needs a measured take of a generated plan; "offered" follows H2:228 as written: the plan the app builds at open (§7).
- The re-entry day records the re-entry plan. A second session the same day does not replan.
- **Two devices on one day:** the record with the lexicographically smallest record string wins (the 3-char start minute leads it). The other device's takes count as C under the day-and-axis clamp (§9.1), and an axis it adds is surplus that day. This is accepted.

**Inputs:** the cover row (cells and records), the evaluation day (server-stamped, §11.2), and the constants (H, floors, credit factors, cost constants). No settings and no ranks.

**Determinism:** the same rows and evaluation day give the same ledger. A westward `dayZone` change can leave records dated after the new "today"; only in that case the ledger runs to max(today, the newest record).

### 9.3 Diminishing returns (our judgement)

credit(m), m = the day's minutes on an axis with floor f: 1.0 per minute up to 2f, 0.5 from 2f to 4f, 0.25 beyond 4f; applied identically to P and C. Time and Touch have no planning floor; their credit uses **f = 2**. Rationale: more of one axis on one day is massed practice, and returns across days help retention (§2.2). No study gives the factors. It affects only the ledger and Keep going, never XP, streaks, Momentum or displayed minutes.

### 9.3a What each line puts in P and C (the same axis on both sides)

| Line | P | C |
|---|---|---|
| Segment | credit(its budget) on its axis | its W*, ≤ its budget per day across devices, on its axis, when fed |
| Warm-up (rubato) | part of its segment's budget | part of its segment's clock (its takes count toward "fed" except on Technique, which never warms) |
| Voice warm-up, Range planned | part of Range's budget | part of Range's clock; its Range items count toward Range's `minTakes` |
| Voice warm-up line (Range not planned) | 2 min on Range | its clock, ≤ 2, on Range (fed by its own takes, SOVT included); not in Range's weekly count or `owed` |
| Check pass | part of each checked axis's segment | the check takes' clock on their axis |
| Review block | none (a non-axis line) | none; a sounding review is a due check and counts on its axis in the check pass |
| Concept line | L on the step's axis | its clock, ≤ L, on the step's axis, fed by the step's own pass rule; a concept cut by an early stop stays ready |
| "Known from your playing" | none | none (no line ran; no XP) |
| Concept on the non-axis line | none | none |
| Ear promotion round | its own minutes (planned 3; the record holds its real length) on its area; a declined round: none | its clock on that area (a single-result line, never cut) |
| Ear round abandoned, then resumed (PM §3.3 R1) | the minutes it ran that day on its area; the resumed part when PM resumes it, reserved 3 | each part's clock on that area; a losing or second abandonment ends it as a fail (no further P) |
| A `test`-kind take (level test) | none | none: no C, no W, no fed count, no cover-row cell (§3.1 Measured take) |
| `game` block (Ear / Voice side host, rule 8; a P/C-only line) | Bg: its block minutes on its axis, inside the one `credit` over the axis's day total (outside the segment's B for "fed") | `guard_g(G*)` inside the same `credit`, **clamped by Bg** across devices (the non-game term is clamped by Σ B), whether or not the axis was fed (balance minutes only, PM M6); it is never fed, adds no qualifying take and no readiness trial; the axis's non-game part (≥ 2 min Ear, ≥ 3 Voice) feeds the segment |
| Family dose | 4 min on Time | its clock, ≤ 4, on Time |
| Touch dose | 3 min on Touch | its clock, ≤ 3, on Touch |
| Q17 minute, starvation minutes | inside that axis's budget | inside that axis's clock |
| Add-on (licks, Encore, pieces) | none | none (Repertoire / Momentum only) |
| Carrier (K3, G2, B2) | 1 min on Time | its clock, ≤ 1, on Time; fed at 1 take |
| K2 lens take | part of Technique's budget | part of Technique's clock (its Touch cell is coverage only) |
| Combo secondary (K1's Time cell, K4's Touch cell, K5, G1, B1, V1) | none: the minutes are the primary axis's | none on the secondary axis (coverage, not balance) |
| Overhead | spread over the day's segments (in each budget) | inside each segment's clock |
| Classical Repertoire | its segment | its block's clock, ≤ its budget, when fed (1 run) |
| Teacher items | none (no plan) | their clock on their axes: surplus by design |
| Keep going chunk, explicit picks | none (no plan) | their own clock on the chosen axis |

`ledger11.mjs` models every line above except teacher items, the add-ons, K2 (inside Technique's segment) and test takes, the sequential Ear round, a declined round and an abandoned / resumed round included: **follower deviation on the Time and Touch lines 0.0000** (DA-LED-11). Under the v5 carrier rule (`minTakes` 2 on a 1-take carrier) the carrier never feeds and Time builds a permanent debt on carrier days (v7's `outL8_carrier2.txt`: at piano 10 × 3, a run with carrier days, the Time line sits at −100 % and the follower's \|r\| reaches 1.11).

### 9.4 How the plan follows the ledger

| Rule | Value |
|---|---|
| Deficit factor | clamp(1 + dz(r), 0.5, 1.5), dead band ±0.10 |
| Rotation | + 0.3 × clamp(r, −1, 1) |
| Segment order | §4.2 rule 3's one session order: (Ear) the round first; the check pass, the review, the owed doses, the concept line(s), then the main host and the side host by debt (the side host first only when its axis is the day's most owed), then the add-on. An early stop cuts from the end, so it cuts the least owed segments and the surplus; `ledger11.mjs` cuts in exactly this order, the warm-up, check pass and review before the doses timed (§9.8) |
| Cap | ≤ max(floor, ⌊1.5 × normal⌋); spill to the most owed axis under its cap, else the edge axis |
| Floors | Always hold; a surplus axis keeps its floor and its pace count |
| Sub-daily paces | The promise is the weekly count; the ledger orders the rotation and the extra time |
| Re-entry | D and r halve every 10 days (harness: r × **0.50** over 10 lapse days). The deficit factor uses r from the day after the re-entry session. |

### 9.5 Extra time and choice

| Situation | Behaviour |
|---|---|
| Keep going | 5-min chunks to the largest share deficit × marginal credit; each chunk credited at its own clock |
| Explicit pick ("Something else", focus, an exercise, an assignment, the Path tab, the Arcade, Encore) | Honoured. No record that day if the whole day was a pick; otherwise the record stays and the picked time is C. **Either way, the day's planned due checks were offered when the app built the plan at open** (§7): the sheet shows the waiting count and, above the 10 % gate, the miss notice (H2:891). |
| Ends early | The check pass has already run (§7). What was fed counts. |
| Skipped days | Debt decays |

**Route model of "offered"** (`run8.mjs`, 2000 learners × 30 days, the worst 4 of 30 days taken by the profile's bad-day route; per-area skip share against the 10 % gate). "Offered" is derived from the rule and the route; the planned checks are played only on the plan route.

| Profile (bad-day route) | H2 v20 rule, kept (plan built at open) | v6 rule, withdrawn (first fed take in the course) |
|---|---|---|
| Honest (always the plan) | 0.0 % | 0.0 % |
| Picks ("Something else") | 13.3 %, above the gate in 90 % | 13.3 %, 90 % |
| The Path tab | 13.3 %, 90 % | 13.3 %, 90 % |
| The Arcade | 13.3 %, 90 % | 13.3 %, 90 % |
| Sub-`minTakes` play (2 takes per axis, avoiding the check exercises) | 13.3 %, 90 % | **0.0 %** (nothing is "fed") |
| Open and leave | 13.3 %, 90 % | **0.0 %** |
| Another course active at open (cross-course switcher) | **0.0 %** | 0.0 % |
| Stays away (no open) | 0.0 % | 0.0 % |

- Keeping H2's trigger closes every route v6 left open (sub-`minTakes`, open-and-leave). The remaining route, the **cross-course switcher**, is accepted: the switch has to happen before the app opens (the active course is the one left from the previous session), and the switcher practises the other course for real. It is stated here and measured in DA-MEAS-1.
- The 13.3 % is the share of due checks that fall on the 4 bad days of 30, as the model's route choice implies; the model's job is the "offered" column, which comes from the rule.

### 9.6 Interactions

| With | Rule |
|---|---|
| Pace, tilt | Each day's record keeps its own target; changes affect future records only |
| Focus, "Something else", teacher-only | No record that day: surplus only (checks still offered, §7) |
| Novelty supply, input | P = 0 on days the axis is not coverable |
| Due checks | In the check pass; their takes count in C |
| Concept line | Its L is in P on the step's axis |
| Repertoire | A ledger line in a classical focus |

### 9.7 Zoom-out

Once a week (the first session of a new week) and on Progress › Over time: the last 7 days (daily pace) or 28 days (sub-daily) of **raw wall minutes** (each line's clock, uncredited) against the plan records' minutes. Only axes beyond ±15 % are named, at most one above and one below. This raw comparison, not D or r, is what the zoom-out and the teacher view read (Appendix D, TV note).

**Time and Touch are promised by dose count, not by share.** Their minutes are the family dose, the Touch dose and the carrier; the plan acts on them by offering an unfed dose again later that week (§4.2 rule 6), not through the deficit factor. So the zoom-out names them by count, **n = the pace's own quota** (§3.1), never "less Time than planned · this week leans toward Time", and the teacher view does not suggest "Assign Time / Touch" from the share. The share is still computed and reported (§9.8). **Timing is still measured in every timed take** (§3.4), so the Time area level does not depend on the dose count.

**Which week.** On **Progress › Over time** the line reports the **current week**, k from the fed doses so far. On the **weekly zoom-out** (Today, the first session of a new week, before Start) it reports **the week that just ended**, k from that week's fed doses (the real data, never a planned count).

| State | en | he |
|---|---|---|
| Current week, n = 2, k = 1 | Time: 1 of 2 doses this week | {Time}: מנה 1 מתוך 2 השבוע |
| Current week, k = n (1 or 2) | Time: this week's dose is done / Time: both doses done this week | {Time}: מנת השבוע בוצעה / {Time}: שתי המנות בוצעו השבוע |
| Current week, none fed yet | Time: this week's dose is next / Time: this week's doses are next | {Time}: מנת השבוע הבאה בתור / {Time}: מנות השבוע הבאות בתור |
| Zoom-out, the week that ended, k ≥ 1 | Last week, Time: 1 of 2 doses / Last week, Time: dose done / both doses done | בשבוע שעבר, {Time}: מנה 1 מתוך 2 / בשבוע שעבר, {Time}: המנה בוצעה / שתי המנות בוצעו |
| Zoom-out, the week ended with none fed | no line about last week; the current-week line instead ("Time: this week's dose is next") | — |
| 1× class, the other dose's week | Touch: next week's dose | {Touch}: המנה בשבוע הבא |
| below Level 3, or Touch without MIDI | no dose line (no dose is owed) | — |

The singular never reads "1 of 1 doses": at n = 1 the line is "done" or "next". Touch uses the same strings with its own `AxisName`. A 0 is never rendered (DA-ZERO-1). `AxisName` renders Latin (`translate="no"`), so a Hebrew prefix letter before it takes a maqaf: "ל־{Time}", "ו־{Touch}", "ב־{course}".

**The recommended-minimum line** (§5.4) appears here once a week, quiet, below the balance lines, only while the learner's plan is below the recommended minimum by §5.4's measured rule. The zoom-out is on Today before Start, so this is not "inside a session".

### 9.8 Harness (`ledger13.mjs` / `ledger14.mjs`; non-Ear rows unchanged from `ledger11.mjs`, 32 seeds, worst seed, 4 decimals; median in brackets; fresh-seed maxima below the table)

Balance = credited share ÷ planned share − 1 over the trailing 14 days (28 sub-daily), **on the segment axes** (Time and Touch are promised by dose count, §9.7; their share is reported in its own column). Always on: take-level play, **rule 3's session order in every early stop and device split, with the warm-up, check pass and review timed before the doses** (round 9 minor 6), the concept line after the doses and dequeued only when fed, doses counted when fed under the dose quota, reviews in the fixed cost (4 of 7 days), §3.5's ordered key, OMEGA, efficiency drift, the pure fold, the non-segment lines, the sequential Ear round with PM v8's SPRT (α 0.05), cooldown, time model and abandonment rules.

| Course × style, T | Follow | Slow | Device split: axes / Time-Touch share / \|r\| | Near | Over | Under: axes / Time-Touch share / \|r\| | Fed doses a week (under, split) | Binge (days to ±20 %) | Lapse r ratio | Gated |
|---|---|---|---|---|---|---|---|---|---|---|
| Piano jazz, 30 | 0.0000 | 0.0000 | 0.118 / 0.16 / 0.40 | 0.070 | 0.141 (0.105) | **0.175** (0.113) / 0.41 / 0.61 | 2 + 2, 2 + 2 | 12 | 0.50 | 0.0000 |
| Piano pop, 30 | 0.0000 | 0.0000 | 0.125 / 0.14 / 0.33 | 0.073 | 0.155 (0.105) | 0.131 (0.105) / 0.38 / 0.58 | 2 + 2, 2 + 2 | 12 | 0.50 | 0.0000 |
| Piano classical, 30 | 0.0000 | 0.0000 | 0.114 / 0.19 / 0.34 | 0.073 | 0.120 (0.100) | 0.154 (0.118) / 0.37 / 0.65 | 2 + 2, 2 + 2 | 12 | 0.50 | 0.0000 |
| Piano jazz, 60 | 0.0000 | 0.0000 | 0.101 / 0.16 / 0.28 | 0.012 | 0.064 (0.046) | 0.149 (0.101) / 0.44 / 0.58 | 2 + 2, 2 + 2 | 0 | 0.50 | 0.0000 |
| Guitar pop, 25 | 0.0000 | 0.0000 | 0.107 / 0.18 / 0.34 | 0.056 | 0.137 (0.106) | 0.143 (0.102) / 0.44 / 0.61 | 2, 2 | 12 | 0.50 | 0.0000 |
| Guitar with Chord-melody, 30 | 0.0000 | 0.0000 | 0.113 / 0.19 / 0.33 | 0.066 | 0.133 (0.099) | 0.141 (0.105) / 0.39 / 0.62 | 2, 2 | 12 | 0.50 | 0.0000 |
| Guitar classical, 30 | 0.0000 | 0.0000 | 0.108 / 0.16 / 0.34 | 0.068 | 0.141 (0.100) | 0.142 (0.099) / 0.47 / 0.63 | 2, 2 | 12 | 0.50 | 0.0000 |
| Bass jazz / pop, 25 | 0.0000 | 0.0000 | 0.086–0.092 / — / 0.32–0.35 | 0.053–0.063 | 0.131–0.146 | 0.129–0.154 / — / 0.57–0.60 | — | 12 | 0.50 | 0.0000 |
| Drums other / jazz-main, 25 | 0.0000 | 0.0000 | 0.111–0.114 / — / 0.32–**0.51** | 0.053–0.061 | 0.142–0.149 | 0.130–0.141 / — / 0.60–0.61 | — | 12 | 0.50 | 0.0000 |
| Voice jazz, 25 | 0.0000 | 0.0000 | 0.070 / — / 0.29 | 0.059 | 0.135 (0.083) | 0.125 (0.083) / — / 0.51 | — | 12 | 0.50 | 0.0000 |
| Voice pop, 20 | 0.0000 | 0.0000 | 0.082 / — / 0.31 | 0.049 | 0.152 (0.086) | 0.099 (0.083) / — / 0.62 | — | 11 | 0.50 | 0.0000 |
| Voice classical, 25 | 0.0000 | 0.0000 | 0.075 / — / 0.27 | 0.049 | 0.107 (0.085) | 0.122 (0.087) / — / 0.60 | — | 12 | 0.50 | 0.0000 |
| Ear, 25 (Q32) | 0.0000 | 0.0000 | 0.080 / — / 0.29 | 0.013 | 0.131 (0.088) | 0.120 (0.081) / — / 0.56 | — | 11 | 0.50 | 0.0000 |
| Ear exam, 20 | 0.0000 | 0.0000 | 0.072 / — / 0.36 | 0.014 | 0.133 (0.085) | 0.113 (0.083) / — / 0.56 | — | 12 | 0.50 | 0.0000 |
| **Habitual ender** (every session ends at 0.4–0.7 T; reported, not promised) | — | — | — | — | — | **0.27–0.40** (median 0.18–0.29), Ear 0.21–0.22 | quota fed every week | — | — | — |

- **Fresh Ear seeds under PM v8** (`outEarFresh1000–4000.txt`, 4 × 64, Ear 20 and Ear exam 20): follower, slow learner and both decliners 0.0000, \|r\| 0.000; device split ≤ 0.094, \|r\| ≤ 0.427; under ≤ 0.122, \|r\| ≤ 0.585; `interrupt` ≤ 0.040; `callLater` ≤ 0.087; re-offer after a decline ≤ 1 session; gap ≤ 3 days.
- **Fresh seeds** (round 9 S4; `outL11_seeds1000–4000.txt`: 4 × 64 seeds, SEED0 1000 / 2000 / 3000 / 4000, every daily row, follow / slow / switch / under / round decliner / decline-once). Follower, slow learner and both decliners **0.0000, \|r\| 0.000** on all 256. **Device split: ≤ 0.164 on the axes** (median ≤ 0.077), **\|r\| ≤ 0.440** (the four sets: 0.408 / 0.427 / 0.440 / 0.428). **Under learner: ≤ 0.200** (piano pop, set 3000; the four sets 0.169 / 0.176 / 0.200 / 0.186), median ≤ 0.118, \|r\| ≤ 0.72. Fed doses 2 + 2 every week for all six profiles.
- **DA-LED-10's bound is set from these runs with margin:** the largest device-split \|r\| over all 288 seeds is 0.506 (drums, writer's seed set), so the bound is **≤ 0.55**; v9's ≤ 0.35 held only on the writer's seeds (round 9 found 0.422 on others).
- **The under learner in rule 3's order** (30 % of sessions end at 0.6 T, the warm-up, check pass and review timed): 0.099–0.175 on the writer's seeds and ≤ 0.200 on the fresh ones. It is higher than v9's 0.096–0.130 because the blocks before the segments are now timed and the concept line sits before them, both of which an early stop no longer cuts. It is **gated at ≤ 0.22 and reported**, not part of the ±20 % promise (Q14): its stops are its own choice on 30 % of days, and the zero margin at ±0.20 would make the gate a coin toss on new seeds.
- **The session order matters:** with v8's §1 order (side host and family dose after the main host, a dose counted when planned) the under learner reaches 0.61–0.73 and the device split 0.20–0.30 (v9's `outL10_spec8.txt`). With the concept line last (v9) the habitual ender loses 70–73 % of its concepts (§4.3).
- **Time / Touch** by share: the under learner's +0.37 to +0.47 (doses come first, so an early stop cuts the segments, not the doses); by the promise that counts, **the quota fed every week** for every profile but skip, lapse and focus (focus: 2 of 2 in 98.4–99.1 % of weeks at the daily presets; skip and lapse give whole sessions away).
- **The round's minutes and its learners** (v12–v14 measurements under the round rules DA then restated; PM §3.3 now owns those rules and its gate re-measures them; `ledger13.mjs` under PM v8: α 0.05 for every round, the growing cooldown 3 · 2^(k − 1) days per area after a failed or closed round, the 7-day close by date, one "Later" on a resumed round making it a pick; `outR_*.txt`, 256 seeds; `outEar13.txt`, 32 seeds). Follower rounds (true q 0.6–0.85): **mean 3.39–3.40 min, max 5.22** (PM: 2.7–3.8, max 5.8). **The review no longer yields to a resumed round**: review minutes given to rounds at Ear 10 × 3 are 2 336 for `interrupt` against 2 408 for the follower (256 seeds; round 11 measured about twice the follower's share before the fix). **`interrupt`** (3 % per item): **≤ 0.040** on 256 and on 4 × 64 fresh seeds at Ear 20 (0.034 / 0.040; 0.095 at 10 × 3, where the weekly count is the promise and holds); 847 abandonments at Ear 20, **293 of them fails** (interrupted while losing, or a second abandonment), 549 resumed within 1 session, the rest still open at the run's end. **`callLater`** (honest: `interrupt` plus "Later" on half the resumed offers, the pick then taken on a cold day on half the sessions): **the weekly count holds at every Ear preset** (Ear 10 × 3: 1; v11's rule gave 0); balance 0.077 daily, 0.087 on fresh seeds; at 10 × 3 0.35 above plan on the round's area, the explicit picks' surplus (C with no P, §9.5); 264 "Later" at Ear 20, 250 picks taken, 5 rounds closed by the 7-day rule. Decliners: 0.0000, re-offered after 1 session. **Gaming, per readiness at a true q 0.5:** never quitting **4.4 % / 4.2 %** (Ear 20 / 10 × 3), `aheadaway` **1.9 % / 1.4 %**, `aheadlater` **2.0 % / 1.8 %**; every early exit closed by the 7-day rule (148 / 140 at Ear 20), none truncated. **The round waits at most 1 session at the daily and 3× presets and 2 at 10 × 3.**
- **Max segment ÷ normal:** 1.50 except the gated profile's one-day spill to the edge axis when every other axis is at its cap (1.57 classical piano, 1.50 Ear, **1.67 Ear exam** under PM's longer rounds (v8 unchanged)). At sub-daily paces only the `opens` profile exceeds 1.5, on the first days after the new axis opens; outside the daily promise.
- **Focus learners** stay above plan on their axis by choice; **skip** (2 of 7 days at random): 0.0000.

**Sub-daily paces** (the weekly count is the promise; `outL12_sub0–4.txt`, re-run under the concept budget after the warm-up; the Ear rows re-run under PM v8 in `outEar13.txt`, `callLater` included): every course × style at its 3× and 1× presets keeps the pace's count for every profile (follow, near, slow, switch, over, under, gated, focus, opens counted from its first week, the round decliner, the decline-once learner, `interrupt`), with the named exceptions of §5.1 (Ear exam 15 × 5 at 3–4, voice pop 15 × 5 at 4 for the gated learner). The gaming profiles are outside the promise: `aheadlater` keeps the weekly count (1 at Ear 10 × 3 since v12, `outR_aheadlater.txt`), and `aheadaway` is away by design. **Doses at the sub-daily presets, under the quota:**

| Preset | Quota | Fed a week (follow; every promise profile) | Weeks short of the quota |
|---|---|---|---|
| Piano jazz / pop 20 × 5, classical 20 × 5 | 1 Time + 1 Touch | 1.00 + 1.00 | 0 % (focus 1.3–1.6 %) |
| Piano jazz / pop 15 × 3, classical 15 × 3 | 1 a week, alternating | 0.50 + 0.50 | 0 % (focus 3.8–5.0 %) |
| Guitar pop 20 × 5, Chord-melody 20 × 5, classical 20 × 5 | 1 Time | 1.00 | 0 % (focus 0.3–1.6 %) |
| Guitar pop 12 × 3, Chord-melody 15 × 3, classical 15 × 3 | 1 Time | 1.00 | 0 % (focus 3.1–5.3 %) |

The lengths below the presets fail for every profile (piano 15 × 5 2 and 10 × 3 0; classical piano, guitar with Chord-melody, guitar classical and voice classical 10 × 3 0; voice jazz 10 × 3 0 for near, switch, over, under; guitar pop 10 × 3 0, 15 × 5 2 for focus; `outL11_below.txt`, `outL11_gpop_cand.txt`). The near follower's and the device split's \|r\| at 1× is large because N is small there; it is not in the promise.

**Promise (Q14):** at the daily pace and preset length, on every course × style, with the stress conditions on and in rule 3's session order (32 writer's seeds and 4 × 64 fresh ones):
- |balance| ≤ 0.20 steady on the segment axes for the follower, slow learner, device split, over learner, round decliner and decline-once learner (follower, slow learner and decliners 0.0000; device split ≤ 0.164; over ≤ 0.155; median ≤ 0.12);
- the habitual ender reported (0.27–0.40), not promised;
- the under learner reported beside it (≤ 0.200; gated at ≤ 0.22, DA-LED-1);
- Time and Touch: the dose quota fed every week (they are promised by count, not share);
- ≤ 0.20 within 13 days after a 5-day binge (harness ≤ 12);
- D and r halve every 10 days;
- no segment > 1.5 × normal, except a one-day spill to the edge axis when every other axis is at its cap (harness max 1.67);
- no axis unfed > 2 practice days.

Sub-daily paces: the weekly count, for every profile but skip and lapse; the dose quota every week for every profile but focus, skip and lapse.

---

## 10. UI

**Global rules.**
- Mature, clean language; small icon buttons; the mega button only for Start and inside exercises; no emoji.
- RTL and LTR; **area names only through `AxisName`** (`axisLabel()`, `translate="no"`; PM §2.7 and A-DA), with the translated definition beside them in sheets, on tap on the card, and in the brief. Levels read "Level N" through `levelLabel` (PM §2.5).
- Paper glyphs; 320 × 720; touch targets ≥ 44 px.
- Hebrew is gender-free with an English subject ("ל־{axis}"; nouns rather than verbs agreeing with it).

**Plural forms.**

| Count | Hebrew | English |
|---|---|---|
| Skills | 1 "מיומנות אחת"; 2 "שתי מיומנויות"; n "{n} מיומנויות" | "1 skill"; "{n} skills" |
| Times | 1 "פעם אחת"; 2 "פעמיים"; n "{n} פעמים" | "once", "twice", "{n} times" |
| Days | 1 "יום אחד"; 2 "יומיים"; n "{n} ימים" | "1 day", "{n} days" |
| Minutes | 1 "דקה"; n "{n} דק׳" (never 0) | "1 min", "{n} min" (never 0) |
| Checks | 1 "בדיקה אחת"; 2 "שתי בדיקות"; n "{n} בדיקות" | "1 check"; "{n} checks" |

**Today: the plan card** (PlanCard, Workout.tsx:353):

```
┌────────────────────────────────────────┐
│ Practice today                          │
│ [◔ Pace: daily ›]                       │  own row, 44 px
│ Starts with: E♭ major scale, slow       │
│ [10][20][30][45][60][90][25*][…] min  → │  scrolls sideways (*pace chip)
│ [My plan][Technique]…[Key…][Exercise…] →│  focus row (PS §2), scrolls sideways
│ ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬            │
│ Technique 4 · Harmony 4 · Comping 4 ·   │  2 lines max
│ Solo piano 4 · +3 ›                     │
│ Along the way: Time, Touch              │
│ This week ▣▣▣▣▣▣▣▣▣                     │  one tap target
│ Today covers all 9 skills               │  status (≤ 2 lines)
│ [        ▶ Start · 30 min        ]      │
│              More or less ›  Edit ›     │
└────────────────────────────────────────┘
```

| Element | en | he |
|---|---|---|
| Pace pill | Pace: daily · Pace: 3× a week · Pace: weekly · Pace: custom | קצב: יומי · קצב: 3 בשבוע · קצב: שבועי · קצב: מותאם אישית |
| Chip overflow | +{n} › | +{n} › |
| Along the way | Along the way: {axes} | בדרך: {axes} |
| Strip label | This week | השבוע |
| Strip aria per axis | {axis}: {k} of {t} this week · k = 0: {axis}: today / {axis}: next on {weekday} · gated: {axis}: on days it can be measured | {axis}: {k} מתוך {t} השבוע · k = 0: {axis}: היום / {axis}: הבא ב{weekday} · מוגבל: {axis}: בימים שבהם יש מדידה |
| More / less | More or less › | יותר או פחות › |
| Edit | Edit › | עריכה › |

**Status line (exactly one).**

| State | en | he |
|---|---|---|
| Full day | Today covers all {m} skills | היום מכסה את כל {m} המיומנויות |
| On pace | Today: {skills n} · on pace for {times k} this week | היום: {skills n} · בקצב של {times k} השבוע |
| Behind pace | Today: {skills n} · more time for {axis} next week | היום: {skills n} · יותר זמן ל־{axis} בשבוע הבא |
| Short length (< 10) | Short practice · counts for your streak · today: {axes} | אימון קצר · נספר לרצף · היום: {axes} |
| Length changed (4 s) | {T} min: {skills n} today · every skill {times k} this week | {T} דק׳: {skills n} היום · כל מיומנות {times k} השבוע |
| First day | First practice: a short pass through {skills n} to set your plan | אימון ראשון: מעבר קצר ב־{skills n} כדי לבנות את התוכנית |
| Lapsed (≥ 7 days) | Welcome back: a short check of each skill, then today's plan | ברוכים השבים: בדיקה קצרה בכל מיומנות, ואז התוכנית של היום |
| Teacher's work | Your teacher's work first · then {skills n} | קודם העבודה מהמורה · אחר כך {skills n} |
| Focus | Focus today: {axes} · the plan balances the rest this week | מיקוד היום: {axes} · התוכנית תאזן את השאר השבוע |
| Instrument, no input | Connect your instrument or allow the microphone to measure today's practice | חברו את הכלי או אפשרו מיקרופון כדי למדוד את האימון של היום |
| Voice, no mic | Singing needs the microphone · today: ear and theory items | שירה צריכה מיקרופון · היום: פריטי שמיעה ותיאוריה |
| Weekly zoom-out | §10.5 (once a week) | §10.5 |

**Other states.**

| State | en | he |
|---|---|---|
| First day / lapsed strip | Your week starts today | השבוע שלכם מתחיל היום |
| No new material (chip) | Sight-reading · no new piece today | Sight-reading · אין היום קטע חדש |
| Voice without a mic (icon button) | Turn on | הפעלה |

**Plan sheet** (tap the bar or a chip): one row per axis with the name, the definition beside it, the minutes and one reason.

| Reason | en | he |
|---|---|---|
| Lag | Most behind your other skills | הכי מאחור ביחס לשאר |
| Checks due | {checks n} due | {checks n} ממתינות (1: "בדיקה אחת ממתינה", 2: "שתי בדיקות ממתינות") |
| Rebalancing | Back to plan after extra {axis} last week | חוזרים לאיזון אחרי יותר זמן ל־{axis} בשבוע שעבר |
| On pace | On pace: time {i} this week | בקצב: הפעם ה־{i} השבוע |

**Pace sheet** (Settings row PracticeLength, SettingsScreen.tsx:66; onboarding in CourseStart; inline from the pill):

| Text | en | he |
|---|---|---|
| Title | Your pace | הקצב שלכם |
| Sub | How often each skill comes up. The minutes follow. | כל כמה זמן כל מיומנות עולה. הדקות נגזרות מזה. |
| Daily | Every skill, every day · about {T} min a day | כל מיומנות, כל יום · כ־{T} דק׳ ביום |
| 3× | Every skill 3 times a week · about {T} min, {days d} a week | כל מיומנות 3 פעמים בשבוע · כ־{T} דק׳, {days d} בשבוע |
| 1× | Every skill once a week · about {T} min, {days d} a week · each skill progresses more slowly | כל מיומנות פעם בשבוע · כ־{T} דק׳, {days d} בשבוע · כל מיומנות מתקדמת לאט יותר |
| Why? (1×) | Each skill comes up once a week, so a new level takes about 8–10 weeks, and a placement set too high takes at least 8 weeks to correct. | כל מיומנות עולה פעם בשבוע, ולכן רמה חדשה לוקחת כ־8–10 שבועות, ושיבוץ גבוה מדי לוקח לפחות 8 שבועות לתיקון. |
| Recommended / Custom / Save | Recommended / Custom / Save | מומלץ / מותאם אישית / שמירה |
| Custom, all daily | {T} min × {days d}: every skill on every practice day | {T} דק׳ × {days d}: כל מיומנות בכל יום אימון |
| Custom, min ≥ 3 | {T} min × {days d}: every skill {times k} a week | {T} דק׳ × {days d}: כל מיומנות {times k} בשבוע |
| Custom, min 1–2 | {T} min × {days d}: every skill at least {times k} a week · each progresses more slowly | {T} דק׳ × {days d}: כל מיומנות לפחות {times k} בשבוע · כל אחת מתקדמת לאט יותר |
| Custom, not all fit | {T} min × {days d}: {skills n} this week, the rest next week | {T} דק׳ × {days d}: {skills n} השבוע, השאר בשבוע הבא |
| Custom, T < 10 | Under 10 min: a short practice. It counts for your streak. | פחות מ־10 דק׳: אימון קצר. נספר לרצף. |
| Onboarding | How often should each skill come up? | כל כמה זמן כל מיומנות תעלה? |
| Settings row | Pace · {pill label} › | קצב · {pill label} › |

**Tilt sheet.**

| Text | en | he |
|---|---|---|
| Title / sub | More or less / Every skill keeps its place. This only moves the extra minutes and days. | יותר או פחות / כל מיומנות נשארת. זה מזיז רק את הדקות והימים הנוספים. |
| Sections | More of (up to 2) · Less of (1) | יותר (עד 2) · פחות (1) |
| Effect, days | {axis}: {times k} this week instead of {times j} | {axis}: {times k} השבוע במקום {times j} |
| Effect, minutes | {axis}: about {n} min a day instead of {m} | {axis}: כ־{n} דק׳ ביום במקום {m} |
| No effect | No room for more at {T} min · at {T2} min, {n} more min for {axis} | אין מקום ליותר ב־{T} דק׳ · ב־{T2} דק׳, עוד {n} דק׳ ל־{axis} |
| Today line / Done | More {axis}, by your choice / Done | יותר {axis}, לפי בחירתכם / סיום |

**In-session and end.**

| Element | en | he |
|---|---|---|
| Skills strip (BlockBar, Workout.tsx:227) | {axis} · {i} of {n} | {axis} · {i} מתוך {n} |
| Combo line | also measures {axis} | מודד גם {axis} |
| Brief eyebrow (BriefCard, TaskBrief.tsx:79) | {axis} + definition | {axis} + הגדרה |
| Check pass eyebrow | Checks first: {checks n} | קודם בדיקות: {checks n} (1: "בדיקה אחת", 2: "שתי בדיקות") |
| Concept line eyebrow | New on the path: {step title} | חדש במסלול: {step title} |
| Segment change | Next: {axis}, {feeder words} | הבא: {axis}, {feeder words} |
| Between blocks (Workout.tsx:969) | Covered so far: {axes} · when none yet: **Getting started** · next: {axis} | כוסו עד עכשיו: {axes} · כשעוד אין: **התחלנו** · הבא: {axis} |
| Keep going / Something else | Keep going · 5 min of {axis} / Something else › | ממשיכים · 5 דק׳ של {axis} / משהו אחר › |
| Something else: waiting (n ≥ 1) | {n} checks still waiting today (1: "1 check still waiting today") | {n} בדיקות עדיין ממתינות היום (1: "בדיקה אחת עדיין ממתינה היום") |
| Something else: above the gate (H2:891) | Checks you often skip now count as misses | בדיקות שמדלגים עליהן לעיתים קרובות נספרות עכשיו כהחמצה |
| End headline (SessionEnd.tsx:177) | Practice done: {skills n} · {axes} | האימון הסתיים: {skills n} · {axes} |
| End, short session | Short practice, counted for your streak · today: {axes} · next: {axis} | אימון קצר, נספר לרצף · היום: {axes} · הבא: {axis} |
| End, week | This week: every skill on pace / This week: on pace · {axis} comes up {weekday} | השבוע: כל מיומנות בקצב / השבוע: בקצב · {axis} עולה ב{weekday} |
| Tomorrow | Tomorrow: {T} min · starts with {axis} | מחר: {T} דק׳ · מתחילים ב־{axis} |

`WorkoutRun` (workout2.ts:1003) gains `seg` (segment index and the segment clock's elapsed time) for resume.

**Zoom-out line (§10.5).**

| Case | en | he |
|---|---|---|
| In balance | Last week matched your plan | השבוע שעבר תאם את התוכנית |
| One above, one below | Last week: more {axisA} than planned, less {axisB} · this week leans toward {axisB} | בשבוע שעבר: יותר {axisA} מהתוכנית, פחות {axisB} · השבוע נוטה ל־{axisB} |
| Only above | Last week: more {axisA} than planned · this week balances the rest | בשבוע שעבר: יותר {axisA} מהתוכנית · השבוע מאזן את השאר |
| Only below | Last week: less {axisB} than planned · this week leans toward {axisB} | בשבוע שעבר: פחות {axisB} מהתוכנית · השבוע נוטה ל־{axisB} |
| Progress detail | {axis} +30 % · {axis} −20 % (tens, beyond ±15 %, `<bdi dir="ltr">`) | same |

**Existing surfaces.** Practice tab: none. Skill map (`CourseSectionsMap`, SkillMap.tsx:440; `EarSkillMap`, dispatch at :37) and Progress "by area" (AreaProgress.tsx:66): the week / today line (§10.1 below). Strip → plan sheet → skill map row; skill map "Practice" → today's segment, else a focus session.

**Component changes.** New `src/engine/dailyAllocation.ts`, `shapeSegments.ts`, `balanceLedger.ts`, `src/storage/coverRow.ts`. workout2.ts: `Block.segments` (:54), `SuggestInput` (:79), `suggestInstrument` (:433) / `suggestEar` (:389) build hosts and call `shapeSegments`; `withLicks` / the piece review (:234–275) skipped for allocated plans; `WorkoutRun.seg` (:1003); the concept line through `nextForBlock` (:946). keyIndex.ts `per` (:873), R (:460–466), `weekOf` (:191) and the weekday (:880) in the canonical zone. stages.ts budgets (`SHARE` :418), rotation (:422); keyCoach.ts stretch bound and the two-take stop (:1336–1340). channelPlan.ts `sightDrill` (:277), `sightForToday` (:328), `earDose`. practiceSession.ts `pace`; settings `dayZone`, `weekStart`. ui: Workout.tsx, TaskBrief.tsx, SessionEnd.tsx, SettingsScreen.tsx, CourseStart.tsx, SkillMap.tsx, AreaProgress.tsx, App.tsx (:2976, :3998, :4619). i18n: every string here.

The v4 changes follow.

### 10.0 Fixes

| Item | en | he |
|---|---|---|
| No MIDI (was "Touch נמדד רק ב־MIDI") | Touch: measured with MIDI only | Touch: מדידה רק ב־MIDI |
| Opens later row | {axis} · later on · {feeder words} | {axis} · בהמשך הדרך · {feeder words} |
| Not measured row | {axis} · no measurement on this input | {axis} · אין מדידה בקלט הזה |
| End, nothing fed (never "0 min") | When W ≥ 1 min: {a} min of practice · next: {axis} ({a} = the day's W, the foreground wall minutes of measured takes, §9.1; not T). Below 1 min: A short practice · next: {axis} | {a} דק׳ אימון · הבא: {axis} / אימון קצר · הבא: {axis} |
| Minutes display | Every displayed minute value is floored at 1; a 0 is never rendered (DA-ZERO-1) | — |

### 10.1 Missing strings

| Item | en | he |
|---|---|---|
| Skill-map / Progress row | This week: {k} of {t} · in today's plan, {n} min | השבוע: {k} מתוך {t} · בתוכנית של היום, {n} דק׳ |
| Same, k = 0 | This week: today / This week: next on {weekday} | השבוע: היום / השבוע: הבא ב{weekday} |
| Next to work on | Next up: {axis} | הבא בתור: {axis} |
| Weekday names | `Intl.DateTimeFormat(locale, { weekday: 'long' })` | he gives "יום שני", so "הבא ב{weekday}" renders as "הבא ביום שני" |
| dayZone row (Settings) | Practice day · {zone city} › | יום האימון · {zone city} › |
| dayZone explanation | Your daily plan and balance count days in this time zone. Streak days follow your device; every week starts on {weekday}. | התוכנית היומית והאיזון סופרים ימים באזור הזמן הזה. ימי הרצף נספרים לפי המכשיר; כל שבוע מתחיל ב{weekday}. |
| Week start | The week starts on {weekday} (from your language and region) | השבוע מתחיל ב{weekday} (לפי השפה והאזור) |
| Dose lines (zoom-out, Progress) | §9.7's table: "Time: {k} of {n} doses this week", "Time: this week's dose is next", "Touch: next week's dose" | §9.7's table |
| "Known from your playing" (path node tag) | Known from your playing | מוכר מהנגינה |
| Its lesson link (Study, the node sheet) | Open the lesson | לפתוח את השיעור |
| Recommended minimum, trade-off and daily-from lines | §5.4's table | §5.4's table |

**Feeder words:**

| Key | en | he |
|---|---|---|
| band | with the band | עם הלהקה |
| keyweek | in the key of the week | בסולם השבוע |
| ear | by ear | בשמיעה |
| page | from the page | מהדף |
| free | in free tempo | בקצב חופשי |
| thin | with a lighter click | עם קליק מדולל |
| path | from the path | מהמסלול |
| piece | in your piece | ביצירה שלכם |

### 10.2 Height budget (320 × 720)

- v3's 446 + the focus row (44) + a two-line status (+20) = **510**.
- With the top bar (56) and bottom nav (64): **630 ≤ 720**.
- The focus row sits under the length chips. It uses PS §2's compact pills and scrolls sideways when the course has several sheets.
- The budget assumes PlanCard is the first card on Today and excludes iOS safe-area insets in standalone mode. **DA-UI-1** checks it: a 320 × 720 screenshot in he and en, standalone with insets, in the two-line-status state, with Start fully visible.

---

## 11. Measurement, storage, supply

### 11.1 "Fed"

**The rule (round 6 S2).** A **planned** segment or line is fed when:
- it **ran to its budget** (every piece planner-ended, §9.1) **with ≥ 1 qualifying take, and the idle guard did not bind** (E ≥ 0.3 × its real clock); or
- it has ≥ `minTakes` qualifying takes (the table), whatever ended it.

**A game-hosted segment** (rule 8) is judged on its **non-game pieces only**: "ran to its budget" means the non-game part's budget, and the idle guard compares their E with their own clock; game answers never count (PM M6). Its non-game part is sized to reach `minTakes` by count (§4.2 rule 8).

So a slow honest learner who fills the budget with fewer, longer takes is fed (their sounding time stays high), while one take plus a tap every 59 s does not feed the segment: the clock runs, but E < 0.3 W. A learner who ends a segment early needs the table's count. **Unplanned** time (Keep going, picks) is fed by the table's count. The takes of all devices that day are summed.

| Axis kind | Measure | `minTakes` |
|---|---|---|
| Content axes | `passLog` take of a primary family; Technique: full-click, lens-free only | 3 (2 for takes > 45 s) |
| Voice Range | sung Range takes, **the vocal warm-up's Range items included** (not its non-cell SOVT items) | 3 |
| Improvisation | a rule-checked F take, a CH take (practice, not rank) or a scored block chorus | 2 takes or 1 chorus |
| By ear | `channelLog` fresh novel attempt at the working tier (R3, R5) | **1** (a 2-minute dose serves up to 2 items; it is fed at 1) |
| Sight-reading | fresh `page-sight` novel attempt | **1** (likewise) |
| Time | cell-qualifying timed takes, or a `passLog` take of a Time primary family | 2; **the 1-minute carrier line: 1** |
| Touch | a lens take with `touchOk` (MIDI), or a `control` / `k-pedal` take | 1 |
| Ear-course axes | graded non-game answers on the axis's skills (a game block's answers never count, PM M6) | 6 |
| Ear promotion round | graded round answers | the round's decision (PM v3 §3.3: 10–30 items); it runs to its end |
| Voice Sight-reading / Improvisation | fresh `v-sight` / a scat take in a graded mode | 1 / 1 |
| Classical Repertoire | 1 Piece-coach run (feeds Repertoire only, not Time) | 1 |
| The vocal warm-up line | its own takes, SOVT included | 1 |
| The concept line | the step's own pass rule records a result (its takes count on the step's axis) | — |

A segment is allocated only with a feeder, a recordable measure and (channel axes) supply ≥ 1. `played` takes never count on a channel axis. A segment that is neither fed nor ran to its budget is "started": not counted, and nothing is shown as missed. At 10–15 min Range is 3 minutes: the 2-minute warm-up's Range items plus one more take make it fed.

### 11.2 The cover row (S7)

**Canonical day and week (Q16).**
- `dayZone` (IANA) and `weekStart` (Sunday when the UI language is he or the region is IL; Monday otherwise) are set at sign-up and stored in the synced settings. **`weekStart` and every `weekStartLog[*].weekStart` are integers 0..6, 0 = Sunday** (SOCIAL v2.5 §9.4, as `toneturn_classes.week_start`); SOCIAL's `toneturn_own_week_start` is the SQL twin of `weekStartOn`. Both are changeable. **The week start is dated** (TV v32 `weekStartLog`): DA reads **`weekStartOn(day)`** everywhere (the plan week, the weekly count, the rotation, the dose quota), so **DA's plan week moves at the same next-week boundary as the streak's**: a change applies from the new start's first occurrence after the current week ends, and the days between form a **stub week** that DA plans as a week of its own. **Its plan is exactly the streak's need: the shared `stubSessions(n, L)` that TV v32 §4.2 defines** (canonical, the same function the streak uses for its need; n = the week's sessions, 7 for daily). DA plans that many sessions in the stub. **The 1× dose turn skips a stub with `stubSessions` = 0** (the 1-day stub): the turn index counts only weeks that plan sessions, so the dose due that week moves to the next full week and keeps its turn, with no 3-week gap. DA plans stubSessions sessions in the stub, each axis's weekly count scaled from it (round(k × stubSessions / n), at least 1 per owed axis when stubSessions ≥ 1), and the dose quota scaled the same way (round(quota × stubSessions / n)). The he / IL release move (Monday → Sunday weeks) makes a **6-day** stub: 3× (n 5) plans 4, 1× (n 3) plans 3, daily plans 6; the reverse change makes a 1-day stub that needs none (DA-STREAK-1, `stub15.mjs`).
- **Scope:** the allocation, the balance ledger, the cover row, and keyIndex's `weekOf` (:191) and weekday (:880), because keyIndex serves the allocation.
- **Not in scope:** H2's offered days and skip share, SM's day counts, `workoutGame`'s day. They keep the device's local day. The streak keeps the device's local **day**, but its **week** follows `weekStartOn(day)` (§3.1; TV v32 §4.2).
- **Impact:**
  - They disagree only when the device zone ≠ `dayZone` (travel), within the offset hours around midnight. A session there can count on day X for the streak and day Y for the plan.
  - Sunday weeks shift the rotation, the bucket boundaries and the zoom-out by one day for he / IL users.
- Days step by calendar date in the zone.

**Row `ax:<course>:cover`:**

```
{ v: 1, z: "<dayZone>", ws: 0..6,                   // ws = weekStartOn(day) at the write, 0 = Sunday (SOCIAL v2.5 §9.4)
  w: { [weekIndex]: {                                   // weeks since the reference week in dayZone, by weekStartOn(day) (stub weeks count)
        p: { [dow]: "sss.T.pace.tilt.m1.m2…" },         // plan record: start minute (3 base-36 chars, fixed), length, pace,
                                                        // tilt hash, planned minutes per axis (course order, lines included;
                                                        // an axis with a game block reads <m>g<g>, v16.2)
        d: { [devId]: { [dow]: "takes.fed.eff10.cred10.wall10[.gcred10.geff10]|…" } } } }  // per device, per day, per axis: takes, the
                                                        // qualifying-take count toward "fed", effective, credited (≤ budget) and raw
                                                        // (v16.3: eff10 / cred10 hold the NON-GAME pieces only, cred10 ≤ the non-game B;
                                                        // on a game axis the trailing pair holds the game piece: gcred10 = G* (≤ Bg) / 10 s,
                                                        // geff10 = Σ over the game's answers of min(active seconds, 2 × cost_g) / 10 s,
                                                        // cost_g = 15 s or the game's own per-answer constant; absent on other axes;
                                                        // the pair is written only when non-zero, and a missing pair counts as 0 in the max-merge)
                                                        // foreground wall time / 10 s
```

- **"Fed" is derivable from the cell:** each cell stores its qualifying-take count, and "fed" sums that count over all devices' cells for the day and axis against `minTakes` (which depends on take length and on chorus vs take, so a raw take count would not do).
- **Credited and raw time** are both stored: C reads the credited time (W*, ≤ the budget); the zoom-out (§9.7) reads the raw time. **C clamps each term by its own plan:** the non-game sum over devices by Σ B, the game sum by Bg, per day and axis (§9.1). A device that opens the day's plan reads the other devices' credited time and resumes from it (a segment at its budget is done).

**Device id and writers.**
- **Device id:** 8 random characters in a device-only store (IndexedDB, excluded from sync and from the synced settings).
- **Local take log:** IndexedDB, in the **same database as the device id** (so they are evicted together), retained ≥ 6 weeks. Each take records the id it was pushed under (the **fork watermark**).
- **Foreign writer** (a restored or cloned store): the check runs only for a day the local log fully covers (its oldest take ≤ that day). If the pulled cell for the own id exceeds what the local log gives for that day and axis, the device takes a new id and pushes **only the takes not yet marked with the old id** (post-fork) under it. Pre-fork takes stay under the old id, so nothing is counted twice.
  - **Residual:** on a collision day (both copies wrote under the old id before the fork was seen), the cells max-merge, so that day **under-counts** (max, not sum). Accepted: the error is one day's surplus lost, never a debt invented.
- **Two tabs:** a device's cell is always **recomputed from its local take log** (idempotent; a duplicate `takeId` is one take). Tabs notify each other via BroadcastChannel to re-read. Harness: three writes from two tabs give 1, 2, 2; max-merge = 2 distinct takes.

**Merge.**
- **Server-stamped days:** the device keeps the server's clock offset from each sync response. Every take, cell and record is dated by server time in `dayZone`. A cell or record dated after the server's today (a device clock ahead, by any amount) is **held locally** until that day and never pushed early.
- **Offline before the first offset:** takes recorded before the device has ever learned a server offset are dated by the device clock and **re-dated with the first offset it learns**, before they are pushed; they are not held for a possibly wrong future day.
- Buckets more than 1 week ahead of server time from an older client are ignored and never used for the trim.
- The trim drops weeks ≤ min(newest, server week + 1) − 6 **inside the merge**.
- Cells: component-wise max per (week, device, day, axis); **a cell without the game pair counts `gcred10` / `geff10` as 0** (v16.4), so a write before the game started and one after merge to the later pair.
- Records: the earliest start minute (3 fixed chars; harness: 07:00 "0bo" < 21:40 "104" ✓); **on a tie, the lexicographically smallest record string** (§9.2).
- Sorted keys; idempotent and order-free.
- Harness: a device 10 weeks ahead does not trim real weeks ✓; a stale push after the trim is dropped ✓.

**Size** (jsonb estimated per the reviewer's layout model; heavy case, every axis every day on every device, realistic field widths, **6 weeks**; v6 adds the fed count and the credited time, about 4 characters per axis-cell):

| Devices | 1 | 2 | 3 |
|---|---|---|---|
| jsonb (v5 layout) | ≈ 6.2 KB | ≈ 10.1 KB | **≈ 13.9 KB** |
| v6 estimate (+ ≈ 4 chars per cell) | ≈ 6.9 KB | ≈ 11.4 KB | **≈ 15.9 KB** |

- **Game pair (v16.3), re-checked:** `.gcred10.geff10` is ≈ 8 characters, present only on a game-hosted axis: at most one per (device, day) (one game block per day, rule 8), so the worst case adds 8 × 7 days × 6 weeks × 3 devices ≈ **1.0 KB**. It occurs only on Ear and Voice courses, whose heavy case has fewer axes than the instrument heavy case that sets the 15.9 KB above (Ear 6, Voice 5 axis-cells per day against the instrument case's 9, so ≈ 6 / 9 of it or less): ≈ 12–13 KB with the pair, under the bound. DA-SYNC-2 measures the Ear and Voice heavy cases with the pair on every day; if one exceeds 16 KB, the fallback below applies.
- DA-SYNC-2 bound: ≤ 16 KB measured as `pg_column_size`; the v6 heavy case sits at the bound, so DA-SYNC-2 must measure it at build. If it exceeds 16 KB, drop the raw wall field from cells older than the current week (the zoom-out reads 7 / 28 days). Keeping 7 weeks is not possible (≈ 16.2 KB already under v5's layout). The SM §4.8 cap is 24 KB; the server is 32 KB (20261211000000_toneturn_drill_items.sql:10).

### 11.3 Supply

| Id | What | Size |
|---|---|---|
| GEN-1 | `spec.seed` in `itemIdOf` (generate.ts:395), mixed into every rng | S–M |
| GEN-2 | Salted sight dose on every instrument; `sightForToday` returns ≤ 2 items; fix `d-read-5` | S–M |
| GEN-3 | `earDose` at the By ear working tier (phraseEar `ph-*`); also block R | S |
| GEN-3b | Widened `ph-bebop` / `ph-alt` (T3+) | S–M |
| GEN-PROG | Seeded progression / voicing generator by tier | M–L |
| Voice | `sightMelody` L6–7; lead-sheet / quick-study melodies | S–M / M |

Today: piano sight ∞ (1 item a day); guitar dry from day 1 at level 2; bass dry at day 24–122; drums dry at day 4–23; voice L1–6 salted, L7–9 fixed. Channel promises on guitar, bass and drums wait for GEN-1–3.

---

## 12. Phased build plan

| Phase | Content | Size |
|---|---|---|
| **0** | AUDIT-FRESH-ITEMS B.4; GEN-1, -2, -3, -3b; the lens take and the touch cells; F rungs below T5 (SM §6.3); SS P2 (block K) and P5 (CH); SM v7 phases 1 and 3; the SM v8 edits (Appendix C); the H2 amendments (Appendix D); **PM v3's `areaLevels()` and the sequential Ear promotion round** (PM §2.2, §3.3; DA reads both); **the A+ path changes** (concept steps, derived technique and vocal-ladder nodes, `rankHold` removed, ✓ from evidence, the rebuilt frozen unit; ANALYSIS-PATH-ROLE §6, its own spec) | per those docs |
| 1 | `dailyAllocation.ts`, `balanceLedger.ts` (the segment clock, the clamp, the pause rule, cost per take) | M (~750) |
| 2 | `shapeSegments` (rules 1–11 and 2a, the check pass, the A7 guard and pull-in, Q17 cells), Ear / Voice hosting (the vocal line, the promotion round), the key-session `per` / budgets / rotation slot, the `family` block, Repertoire, add-ons, the concept line across per-area current units | M–L (~850) |
| 3 | The cover row (fed count, credited and raw time, the per-day clamp across devices and the resume from synced clocks), `dayZone` / `weekStart`, the device-only id, the fork watermark and the foreign-writer check, the log retention, the BroadcastChannel refresh, server-stamped days and offline re-dating, the keyIndex zone; `WorkoutRun.seg` with the segment clock | M (~550) |
| 4 | UI (§10), both locales, the plural helper | L (~750) |
| 5 | The harnesses as tests, the `measure-v20` rerun per pace (DA-MEAS-1 with its profiles); spec-only review rounds until clean | M (~500) |
| C | GEN-PROG, voice generators | separate |

Gates: `npx tsc -b` before every commit; the course-change checklist; the contrast sweep in phase 4. **Ship only after phase 0.**

---

## 13. Tests

Profiles, matrix and the v3 ids stay, in full:
- DA-COV-1…5 (presets, 3× / 1× counts, the §6 table, the consequence line);
- DA-SHAPE-1 (templates and focus via `shapeCore`);
- DA-FILL-1 / -2;
- DA-NOVEL-1;
- DA-FLOW-1 (`per.H` ≤ 2, bass H1);
- DA-OFFER-1 (the day's planned checks are offered when the app builds the plan at open, on any screen, for the active course; "Something else", focus, the Path tab, the Arcade and Encore leave them offered; the notice);
- DA-TILT-1;
- DA-LED-3, -5, -6;
- DA-PART-1;
- DA-DET-1;
- DA-MEAS-1 (`npm run measure-v20` with the allocation's offered-day schedule at daily / 3× / 1×, including early stoppers and these profiles: **a bad-day picker** (picks, the Path tab or the Arcade on its worst 15 % of days), **a cross-course switcher** (another course active at open on its worst days), **a sub-`minTakes` player**, and **open-and-leave**: N1L latency (with the measured sub-daily check waits of §4.3 and Q17's offered-day reading, §5.3), H10 / H20, guard stalls, and every profile's final level ≤ the honest learner's);

New and changed:

| Id | Assertion |
|---|---|
| DA-SHAPE-2 | The `run14.mjs` matrix (333 520 cases: exercise-level dues incl. secondary cells and Q17 cells drawn away from due exercises, the concept on every axis / non-axis / not ready, the Ear round fresh and reserved, every game, family / Touch dose / Q17 / add-ons / a starved axis, mic, voice days without Range, every course × style): 0 errors; blocks in rule 3's session order (the concept line right after the doses; **on Ear the round first**, asserted as "no Ear practice before the round", "no check pass before the round", "no review before the round") |
| DA-SHAPE-3 | 56-day runs: the concept line on every day a concept is ready and F ≥ L; the Ear round hosted as the session's first block, the check pass after it; the **improv block** whenever its segment is ≥ 4, placed by its debt; the owed doses ahead of the segments; family 2 fed a week; add-on wait ≤ 2 days (the concept wait itself is DA-CONCEPT-2) |
| DA-WARM-1 | No warm-up sounds an **exercise** (instrument) or **item** (voice) with any due check, secondary Time / Touch cells and Q17 cells included; **every Voice session**, Range planned or not, starts with ≥ 2 min of vocal warm-up before its check pass; the check pass never comes after the review; on Ear the round precedes the check pass and no round item comes from an exercise with a check due that day |
| DA-OFFER-2 | Per area (H2's 30-day share), under the round-first order and PM's round lengths, **first rounds and retries** (a retry planned at a 5-minute block): **§5.1's criterion** (200 seeds, the preset's real cadence, the early stopper, normal and heavy load; a preset passes when ≤ 5 % of runs exceed H2's 10 % gate). **Measured:** Ear 15 × 3 and Ear exam 12 × 3 0.0 % / 1.0–2.5 % of runs above the gate at retry shares 0–1; 15 × 5 0.0 %; the daily Ear 25 and Ear exam 20 0.0 %; every instrument and Voice 1× preset 0.0 % (`skipinst16.mjs`). Checks carried after an interrupted round are PM §3.3's rule (v14 measured 0.0–0.5 % of interrupted learners above the gate with them, `da15\outSkipCarry*.txt`). A capped check is never offered and never a skip. **Waiting checks are carried; the wait per pace** (§4.3): normal load ≤ 2 sessions of the axis (≤ 7 days) at every pace; heavy load ≤ 2 sessions daily, ≤ 3 at 3×; at 1× Voice Range is capacity-bound and DA-MEAS-1 reads its latency. Pull-in never costs an owed axis its weekly count |
| DA-OFFER-3 | The route model (§9.5): under H2:228 as written, picks, the Path tab, the Arcade, sub-`minTakes` play and open-and-leave on bad days all leave the planned checks offered and unplayed (13.3 %, above the gate in 90 %); the cross-course switcher offers nothing (accepted, measured in DA-MEAS-1) |
| DA-A3-1 | Precedence and the served shares of Appendix D A3 reproduce |
| DA-LED-1 | Daily pace, preset length, **every course × style**, **32 writer's seeds and ≥ 3 × 64 fresh seeds**, take-level play, reviews in the fixed cost, **rule 3's session order in every cut, the blocks before the doses timed**: \|balance\| on the segment axes ≤ 0.20 for follow / slow (1.0–1.2 × and 1.0–1.6 ×) / device split / round decliner / decline-once / `interrupt` / `aheadlater` / over / skip from day 28; **the under learner ≤ 0.22** (reported; harness ≤ 0.200); median ≤ 0.15; Time and Touch: the dose quota (2 + 2) fed every week for every profile but focus, skip and lapse |
| DA-LED-1b | 3× / 1× at the presets of §5.1, **every course × style, the dose quota reserved**: the weekly count holds for follow, near, slow, switch, over, under, gated, focus, opens (from its first week), the round decliner, the decline-once learner, `interrupt` and **`callLater`** (named exceptions of §5.1); variation ≤ 2; **the quota (3×: 1 + 1; 1×: one, alternating; guitar: 1 Time) fed in every week** for every profile but focus (≤ 6 % of weeks short), skip and lapse |
| DA-DOSE-1 | **`doseQuota(course, sessionsPerWeek, minutes)`** (§3.1), one function for presets and Custom plans, **reading the active course's `pace[course]`**; a Custom plan equal to a preset takes the preset's weekly target; reserved in the 3× and 1× classes until fed, yielding on a day with no spare session in the week; at 1× the turn alternates by week index and passes to the other dose when the week's one is not owed; no dose below Level 3 or (Touch) without MIDI; a dose counts only when fed; the zoom-out's n is the class's quota and k = 0 renders "next", never 0 (§9.7). **On the Custom grid (sessions 3–7 × minutes 10–40, every course) the follower is fed in every week of every cell** (by construction, stated); the other profiles are reported (`outGrid13.txt`: near, slow, over, under, gated, opens 0 cells short; switch 1 cell, 1.3 %; focus 107 of 240, ≤ 27.5 %; habitual ender 29 of 240, ≤ 28.8 %) **Reported, not promised: +minutes is not monotone for the focus learner** in the same dose class, because a longer Custom plan projects a higher weekly count and the yield then fires more often (25 steps of more than 5 points, e.g. piano jazz 5 × 20 → 5 × 25: 0.0 % → 18.8 % of weeks short; guitar classical 5 × 20 → 5 × 25: 2.5 % → 22.5 %; `r12/mono.py` over `gridP*.txt`); the follower is fed in every cell |
| DA-LED-2 | Binge: ≤ 0.20 within 13 days (harness ≤ 12) |
| DA-LED-4 | Over a 10-day lapse: D × 0.5000 ± 0.001 and **r × 0.50 ± 0.01** (N from record days) |
| DA-LED-7 | A gated axis: \|balance\| ≤ the follower noise + 0.03 |
| DA-LED-8 | One unit: P = credit(budget: planned minutes + overhead share); C = credit(W*, clamped per day and axis across devices) for fed segments; planner-ended pieces count their piece budget; overrun never credited; pauses excluded only beyond 60 s |
| DA-LED-8b | A follower with active ÷ wall 0.70–0.95 and efficiency drift +0.3, evaluated by the pure fold: \|balance\| ≤ 0.01 (harness 0.0000) |
| DA-LED-8c | **Take granularity (take-level play):** pieces played take by take at the learner's speed, planner-ended at the budget (the running take finishing) or by keyCoach's two-take stop: follower \|balance\| < 0.01 and \|r\| ≤ 0.02; "over" ≤ 0.20 (harness: 0.0000 / 0.000; over ≤ 0.155) |
| DA-LED-9 | Focus / "Something else" / teacher-only days write no record: D rises on no axis |
| DA-LED-10 | \|r\| from day 3 at the daily presets, **on ≥ 3 × 64 fresh seeds plus the writer's 32**: the follower, the slow learner and the round decliners ≤ 0.3 (harness 0.000); **the device split ≤ 0.55** (harness ≤ 0.440 fresh, 0.506 writer's); the under learner's \|r\| reported beside it (≤ 0.72) |
| DA-LED-11 | The P / C attribution table (§9.3a): every line credits the same axis on both sides; add-ons, the review and non-axis concepts credit none; the harness models carriers, family, Touch dose, concept line, the vocal line and the Ear round (follower lines 0.0000) |
| DA-LED-12 | A newly coverable axis: N averages only the record days since its first P > 0 (`opens` profile) |
| DA-LONG-1 | A take longer than 2 × the kind's constant ÷ 0.3 (a Piece-coach run, a chorus) is never capped by the idle guard: its cost is its expected length |
| DA-FED-1 | A planned segment that ran to its budget with ≥ 1 qualifying take and the idle guard not binding is fed (slow learner); one take plus taps is not; a segment the learner ended early needs `minTakes`; By ear / Sight-reading `minTakes` is 1 |
| DA-ROUND-1 | **The round's minutes** (DA's only round rules, §3.6): a block only when PM offers a round that may start; **3 minutes for a first round, a 5-minute block for a retry (PM's 4.5)**, each with its own F test, reservation and review yield (at most its block, at most every other Ear session, every third at 1×); the session's first block on Ear; run to its decision, its clock its P and C, the difference to or from the last segment within its floor and cap, any rest time past T; a round PM declares not startable writes P = 0 and its minutes return to the segments; an abandoned round's minutes are P = C. **Every other round rule, and its fixtures, are PM §3.3's** (PM v12: the area-scoped cold rule, the item floor, the clocks, carried checks, the waits). Ear presets chosen with retries (§5.1 criteria, Q31, Q32) |
| DA-PAUSE-1 | A 61-s gap counts 60 s; a hidden app counts 0; playback the learner started counts as input |
| DA-CONCEPT-1 | The concept line runs only on a day a concept step is ready and coverable in some area's current unit (a placed area: its placed section), at its own length; ≤ 2 a day, oldest ready first (no pre-pass), the second in §3.1's F place; **played right after the owed doses; introduced only when fed (a cut line leaves it ready)**; never ahead of its unit; a topic or lesson step still waiting when its area levels past it gets "known from your playing" (no ✓, no XP, closed for the seal and the checkpoint's readiness; the checkpoint itself never); `tech` and vocal-ladder steps are never served; Ear has no concept line; Ear segments draw up to 2 path steps per axis-day when A3 leaves room |
| DA-CONCEPT-2 | **The concept wait and the levelled-past share, measured together** (`conceptRace11.mjs`, the F wait at `ledger11`'s pNoF, its 2-day reserve, the input gate, a concept introduced only when fed, **no stop, the under learner and the habitual ender**): on a catalogue-sized path, p95 ≤ 4 / 11 / 11 practice days and the worst area's maximum ≤ 10 / 20 / 18 at the daily / 3× / 1× pace without a stop (harness 3 / 10 / 10 and 8 / 19 / 16); levelled past ≤ 0.1 % daily for every stopper (harness 0.0 %), ≤ 1 % at 3× without a habitual ender (0.8 %); the 1× share, the ender's and the stress profiles' reported (§4.3) |
| DA-SYNC-1 | Order-free, idempotent; a stale push after the trim dropped; a foreign writer gets a new id and re-pushes only post-fork takes (no double count); no false fire when the local log does not cover the day; cells / records dated after the server's today are held locally; offline takes re-dated with the first offset; two tabs recompute from the log; "fed" from the summed fed counts |
| DA-SYNC-2 | `pg_column_size` ≤ 16 KB at 3 devices, 6 weeks, heavy case (v6 layout); **also the Ear and Voice heavy cases with the game pair on every day** (v16.3) |
| DA-SYNC-3 | 3-char start minute ordering and the string tie-break; the dayZone scope (the streak's day unchanged; its week by `weekStartOn(day)`); `weekStart` from locale |
| DA-ZERO-1 | No count "0" in any rendered string or aria-label; minutes floored at 1; the dose line at k = 0 uses the "next" wording |
| DA-MIN-1 | The recommended minimum (§5.4): **the line fires exactly when `belowMinimum` is true** (some axis < 3 a week by `projectWeek` as §5.4 defines it, or the 1× dose class or an unfed dose on a course with doses), asserted on every cell of `outGrid13.txt`, with `projectWeek` as the oracle (§5.4) and by name on **piano 4 × 30 (below: the 1× dose class), 6 × 20 (not below), 7 × 15 (below)** and bass 3 × 25 (not below); the one cell where the follower's measured minimum dips below `projectWeek` (voice classical 6 × 12: projects 3, measures 2) is listed and follows the definition; in the pace picker, Settings and once a week in the zoom-out (Today, before Start); never in a session, never a toast or modal, never blocking a selection; the suggested values equal §5.1's 3× presets and daily column; en and he strings as §5.4, with the maqaf before Latin names, no 0 and no guilt words (a word-list test: only, just, should, don't miss, אל תפספס, רק) |
| DA-STREAK-1 | **The pace sets the streak's weekly target**, by TV v32 §4.2's rules (day-effective entries, the change week judged by its lowest target, `weekStartOn(day)` with the stub week, one global streak on the last pace set explicitly, `minutesOn(course, day)`; TV's fixtures, including `tv-streak-change-week-lowest-target`). DA's own checks with the reference models (`tests\streak13.test.ts`, `midweek14.mjs`): (A) a pace change on the last day of week 8, both directions, both week starts: the streak and `best` for days already played do not change; **(A2) a change on a random day 1–6 of week 5, from a 4-week streak, 2 000 exact followers per pair, 12 pairs in both directions** (5 → 3, 7 → 3, 7 → 5, 6 → 3, 5 → 4, 4 → 3, 6 → 4, 3 → 5, 3 → 7, 5 → 7, 4 → 6, 3 → 4), Monday and Sunday weeks: **0 broken and 0 freezes spent** under the lowest-target rule (`outMidweek14.txt`; judging the change week by the day's own target instead spends a freeze in 49–73 % of the lowering runs and breaks 4 → 3 in 16 %); (B) 200 exact followers each at 3–7 sessions a week on random days within every plan week keep an unbroken streak for 8 weeks on both week starts (0 / 200 broken); P01 equals the visible streak (one call) **(C) Stub weeks** (`stub15.mjs`, `outStub15.txt`, 500 exact followers of DA's stub plan per row): the he / IL release stub (Monday → Sunday, L = 6) and the reverse (L = 1), at n = 3, 4, 5, 6, 7: **0 freezes, 0 breaks** with `stubSessions` (6-day stub: 3 / 3 / 4 / 5 / 6 sessions; 1-day stub: 0); a `floor(nL/7)` plan instead breaks every 1× follower at the release stub (plans 2, needs 3) |
| DA-PACE-1 | **The pace is per course** (§8): a learner with piano and Ear who picks 3× at Ear's onboarding gets Ear 5 × 15 and keeps piano's own entry; picking 3× for piano too gives piano 5 × 20. Each course's pill, `doseQuota`, `belowMinimum`, `weeklyGoalMin`, session length and SessionEnd "Tomorrow" read its own entry: piano 5 × 20 → the 3× dose class, not below; Ear 5 × 15 → not below. P04 reads `minutesOn(course, day)`; the global streak's target is the last pace set explicitly (TV v32). The migration copies the old values into every course once, an absent value becoming the daily preset |
| DA-GAME-1 | A game result is never a measured take (§3.1): an Ear 30 day with a hosted game block puts its clock in C through §9.1's game term (fed or not), adds 0 to `minTakes`, "fed", the weekly count and `EarTrial`, and plans ≥ 2 minutes of non-game items on that axis (Voice 30: ≥ 3); **the follower's hosted axis is fed by its non-game part, counted in the weekly count, P = C on it on every game day (also when the segment is ≥ 2f: the §9.1 worked example, 4.5 = 4.5 on Ear, 6.5 = 6.5 on Voice) and \|r\| = 0.0000 on it over 56 days, on Ear 30 and on Voice 30**; Bg is in the plan record and the game term is clamped by Bg across devices (a replay on a second device adds nothing: **on an unfed day with the game replayed on a second device, C = credit(Bg) = 3**; **fed on two devices with the game skipped, C = credit(Σ B) = credit(2) = 2**, v16.4); **a cell round-trip** (write `cred10` / `eff10` and `gcred10` / `geff10`, merge, fold) reproduces the worked example's 4.5 (fed) and 3 (unfed); a Range segment hosting `runcatcher` plans `vocalWarm(T)` + 3 + 3 or no game; no game block below a 5-minute (Ear) / 6-minute (Voice) segment; a game-only session writes no minimum-session W and is never the day's first measured take |
| DA-LEAVE-1 | Leave-out (§8): "no microphone" / "no singing" / no MIDI makes exactly the items needing them not coverable and plans no debt for them; no control leaves out a whole area (the writers SettingsScreen, Intake, `WaitingAsk` / TodayExtras and Onboarding are gone; `Intake.leaveOut` no longer exists; courses.ts:230 has no `leaveOut` filter; `SuggestInput.leaveOut` and `PathInput.leaveOut` no longer exist); **tests changed so `npx tsc -b` passes** (tsconfig includes `tests`): every test literal loses its `leaveOut` field (`PathInput`, `eligible(…)`, `suggestWorkout({…})`; `npx tsc -b` lists them, 41 files); `validateTemplate`'s `ok.leaveOut` parameter is dropped and **tests/workout2.test.ts:86** now asserts that an `area` block is kept; **tests/drumKit.test.ts:164** drops its `leaveOut` assertion and its `base` field (:154); **tests/courses.test.ts:76** (`not.toContain('voice')`) now asserts that `courseInput` keeps `noSing: false` for Voice (the only Voice assertion); old `pathLeaveOut` area entries have no effect on Path's `eligible`, the P15 rows, `validateTemplate` or the concept line; **a stored `voice` entry becomes `noSing: true` once** and sung items stay hidden, then `pathLeaveOut` is empty |
| DA-COV-EAR-1 | A-DA-COV (§3.6, PM v12.5 §14.1's fixtures): **(a)** a Level 2 learner's coverage picks come from T3, never T8; **(b)** Melody Level 6 works toward L8 (T7 grouped); **(c)** a path-driven learner (one unit at a time, one eligible exercise of the working tier never reached by the path; true q 0.85, Ear 25 daily) becomes ready: the skipped exercise reaches n_e ≥ 6 on ≥ 2 days within **N** Ear sessions of that area and the tier is ready within **M**, where **N and M are the `gate17` (PM's harness) p90 values for that cell** (PM gives no fixed numbers; N ≥ 2 by construction), recorded with DA's run in `da17\cov17.mjs` → `outCov17.txt`; the fixture passes when DA's p90s are ≤ gate17's + 1 session; without the rule (`COV=0`) the tier is not ready within 180 days; **(d)** Ear Improvisation with no level gets no coverage picks (no working tier today); **(e)** a `placedTier` above the level targets the content tier at or above it; **(f)** the picks never stop while the tier is open and not ready, and stop once it is ready |
| DA-TEST-1 | A `test`-kind take (§3.1) writes no plan record, no C, no W, no fed count and no cover-row cell, and is never the day's first measured take |
| DA-UI-1 | 320 × 720 screenshots of Today in he and en, standalone with safe-area insets, in the two-line-status state: Start fully visible |
| DA-Q17-1 | While an N1L count is open: 2 `placedTier` cells from 2 different exercises a session, chosen by the date-salted hash (performance-blind), +1 min from F; **the warm-up avoids their exercises, they run cold in the check pass, under the A3 cap, and they are never drawn from an exercise that has a due check**; DA-MEAS-1 measures the false-correction rate, the honest final level and H10 / H20 |

---

## 14. Open questions (product defaults, each with a recommendation)

| # | Question | Recommendation |
|---|---|---|
| Q1 | Default pace | Every skill daily at 30, with the concept line on ready days |
| Q2 | Minimum session | 10 minutes of W (foreground wall minutes of measured takes), summed across devices |
| Q3 | Weekly labels | 3× steady · 2× a little slower · 1× slower per skill, with "Why?" (at least 8 weeks) |
| Q4 | Floors | 3 / 2 / 2 (classical Repertoire 4; Voice Range max(3, warm-up + 1)); `minTakes` 2 for long takes |
| Q5 | Edge share | min(F, round(max(0.15 F, 0.10 T))) |
| Q6 | Tilt | ×1.5 / ×0.5, ±0.3, the tilted target, the real effect shown |
| Q7 | Channel promises on guitar / bass / drums | After GEN-1–3 |
| Q8 | Daily slot | Sight and ear both daily, given supply |
| Q10 | Base tables | Starting values; voice pop Improvisation only when gated in |
| Q11 | Approach licks | From F ≥ 3, ≥ 1× a week |
| Q12 | Ledger constants | H = 10; dead band ±0.10; factor 0.5–1.5; cap 1.5 × normal; check pass then deficit-first; **the segment clock, W* and C ≤ budget per day and axis across devices**; "fed" for a planned segment that ran to its budget; the idle guard at 30 % of real wall time, pauses excluded beyond 60 s, cost per take = max(constant, expected length); N over the last ≤ 20 record days since the axis's first planned day |
| Q13 | Diminishing returns | 1.0 / 0.5 / 0.25 at 2 and 4 floors (Time / Touch f = 2); ledger and Keep going only; the zoom-out shows raw wall minutes |
| Q9 | Add-ons | Spare-minute lines from F with the §4.2 rule 5 precedence. Harness: wait ≤ 2 days at every preset length. |
| Q14 | Balance promise | **±20 % steady** on the segment axes at the daily pace, on every course × style (32 writer's seeds and 4 × 64 fresh seeds, take-level play, reviews in the fixed cost, rule 3's session order; follower, slow learner and round decliners 0.0000, device split ≤ 0.164, over ≤ 0.155; the under learner reported at ≤ 0.200 and gated at ≤ 0.22; the habitual ender reported at 0.27–0.40); **Time and Touch by the dose quota of the plan's class, fed every week for every profile but focus, skip and lapse**; at sub-daily paces the weekly count for every promise profile but skip and lapse, with §5.1's named exceptions |
| Q15 | Ship | Decided: after phase 0 |
| Q16 | Canonical day | The allocation, ledger and cover row only (not the streak's **day**; the streak's **week** follows `weekStartOn(day)`, §11.2); `dayZone` at sign-up; week start Sunday for he / IL, Monday otherwise; impact as §11.2 |
| Q17 | Over-placement correction at sub-daily paces | **Decided (owner, 2026-11-29):** while an N1L count is open, its segment plays 2 `placedTier` cells from different exercises, chosen performance-blind, +1 min from F; **they are due checks for the cold-check rules (v6)**. Latency 8–12 days daily, ≈ 3–4 weeks at 3×, 8–12 weeks at 1×. The false-correction rate and the honest final level still need `measure-v20` (DA-MEAS-1). |
| Q18 | Path minutes | **Decided (owner, 2026-11-29): model A+** (ANALYSIS-PATH-ROLE). The path is a curriculum of concepts; technique nodes are derived and never served; path minutes follow the **concept line** (the ready step's own length, otherwise 0); `rankHold` removed; ✓ from evidence. Ear: the path stays the content sequencer and the Ear segments draw from it. v5's 2-minute / share options are withdrawn (§3.6). |
| Q22 | Guitar with Chord-melody and guitar classical at 3× and 1× | **Decided by measurement (v9):** 20 × 5 and 15 × 3 (15 × 5 gives 2 and 10 × 3 gives 0 for every profile, §5.1) |
| Q23 | Voice classical 1× | **Decided by measurement (v9):** 12 × 3 (10 × 3 gives 0 for every profile) |
| Q25 | Time and Touch doses at short paces | **Decided (owner, 2026-11-29):** daily 2 + 2; 3× one Time and one Touch; 1× Time and Touch alternate weekly, one dose in all. **v11 (main session): one function `doseQuota(course, sessions, minutes)` for presets and Custom plans** (§3.1). Reserved in the 3× and 1× classes (yielding on a day with no spare session); "k of n" with the class's n, never 0, never "1 of 1"; timing measured in every timed take (§3.1, §3.4, §4.2 rule 6, §9.7) |
| Q29 | Ear 1× | **Decided by measurement (main session, v13; restated v14):** **12 × 3**. By §5.1's criterion (≤ 5 % of 200 early-stopper runs at 3 sessions a week above H2's 10 % gate): 10 × 3 puts 9.0 % above it, 12 × 3 1.5 % (heavy 3.5 %); the weekly count of 1 holds for every profile |
| Q31 | Ear 1× with retries | **Decided by measurement (main session, v15):** **15 × 3**. With PM v9's retry planned at 4.5 min (a 5-minute block), Ear 12 × 3 puts 9.0 % of early-stopper runs above H2's gate at a retry share of 0.5 (fails the ≤ 5 % criterion); 15 × 3 0.0 %; the weekly count holds for every profile. Supersedes Q29 |
| Q32 | Ear daily with retries | **Decided by measurement (main session, v15):** **25**. Ear 20 no longer fits a retry from F on a typical day (F = 4 < 5); Ear 25 does (also at 9 due). Ear exam 20 fits and stays |
| Q30 | Ear exam 1× | **Decided by measurement (main session, v14):** **12 × 3**, by the same criterion: 10 × 3 puts 11.0 % of runs above the gate (heavy 17.0 %), 12 × 3 0.0 % (heavy 0.0 %); the weekly count of 1 holds for every profile (`outExam12x3.txt`) |
| Q28 | The streak's weekly target | **Decided (main session, round 10):** choosing a pace sets `streakWeekly` to its sessions a week (daily `7`, 3× 5, 1× 3, Custom its days); the learner can still change it (§8, DA-STREAK-1) |
| Q26 | The recommended minimum | **Decided (owner, 2026-11-29):** say it plainly when the learner picks below it (§5.4): the 3× preset as the suggested minimum, the daily preset as "daily-from"; pace picker, Settings, one quiet weekly line; never in a session, never blocking. **v11 (main session): "below" is the plan's measured outcome** (an axis < 3 a week, or the 1× dose class / an unfed dose), not "< 5 sessions" |
| Q27 | Guitar pop at 3× and 1× | **Decided by measurement (v10):** 20 × 5 and 12 × 3 under the dose quota (15 × 5 gives the focus learner 2; 10 × 3 gives 0 for every profile, §5.1) |
| Q24 | Ear path steps per axis-day | **Decided (owner, 2026-11-29):** up to 2 when ≥ 2 × `STEP_MIN` remains (§3.6): Ear 20 at 17–23 path steps a week against today's 20 |
| Q21 | Voice jazz 1× | **Decided by measurement (v8):** 12 × 3 (10 × 3 holds the weekly count only for the exact follower, §5.1) |
| Q20 | Sub-daily presets for piano | **Decided by measurement (v7):** piano and classical piano 3× = 20 × 5, 1× = 15 × 3 (15 × 5 and 10 × 3 do not hold the weekly count once the review is in the fixed cost, §5.1) |
| Q19 | Voice Range floor | **Decided by necessity (v6):** Range floor = max(3, vocal warm-up + 1). Without it the Voice preset gives Range's checks 0–1 minute a day: carried, a 20-check backlog and 32 of 56 days with no Range check (round 5). Sized by the warm-up, it moves no §5.1 cell (a flat "4 from 20 min" would make voice jazz / classical 20 infeasible at 20 due and move a cell). |

**Open cross-spec items (v16.2):**
- **H2 v21:** checks carried after an interrupted round (offered at the next session, before any round).
- *Closed in v16.5 (PM v12.5 §14.1 adopted):* **PM v12.2 (coverage selection):** which under-covered exercises the 5 picks serve, in what order, and when the service stops (least-covered vs bottleneck-first, chosen by PM's harness): DA §3.6, A3 item 5 and DA-COV-EAR-1 carry a TODO until it lands; N and M of DA-COV-EAR-1 wait for PM's `gate16` rerun.
- *Answered by PM v12.2 §3.4 (T1–T3 marked placed-only content gaps):* **PM §3.4 (Improvisation content, v16.3):** `call-response`'s four levels are all two-choice ("A call, then two answers", topicsSkills.ts:449–470), and level 4 is placed in src (placement.ts:167–170) while PM places only levels 1–3. Two-choice trials never count (PM §3.2), so Improvisation T1–T3 have no round-eligible exercise on today's code; PM should note the quick-format change or mark them content gaps. DA's "Improvisation with no level → T1" holds only after that fix.
- *Closed in v16.5:* **PM §3.2 condition 1 and §13 A-DA-COV (working tier):** PM v12.1 says "current level + 1"; DA asks PM to adopt the grouped definition (§3.6), which equals it on content-bearing tiers and differs on Melody L6, Improvisation L3 and a null Theory / Improvisation level.
- *Closed in v16:* PM v12 §3.3 owns every promotion-round rule (including the warmed area's two-course cost); PM v12 §5.1 has the "known from your playing" tag; BADGES v13.3's P04 reads `minutesOn(course, day)`.

No open owner question remains in v15; rounds 10–14 were decided by the main session (§0). As in v10: the two product questions of round 9 and the coordinator's item were decided by the owner (Q25, Q26); the guitar pop presets are a measured decision (Q27). Three notes go to other spec owners: the H2 v21 clarification of "for the course active at open" (Appendix D A8), the PM note (the round's wait at 1×, the "known from your playing" tag), and the TV note (the pace's own n in "k of n doses").

---

## Appendix A00000000000. Round-14 substantive issues

| Issue | Where |
|---|---|
| S1 PM v9 rows, retries at 4.5, the criteria re-run | §3.6 (PM owns the rows), §5.1, Q31, Q32, DA-OFFER-2 |
| S2 two-course cost | Appendix D (measured under the area-scoped rule) |
| S3 level-test warmth; S4 the clocks | PM §3.3 (main session) |

## Appendix B00000000000. Round-14 minor notes

| # | Note | Where |
|---|---|---|
| 1 | Pins | TV v28 `54d5ea84`, PM v9 `0f350769` (v10 to re-pin); HEAD 54d5ea84 |
| 2 | Carried checks' trigger | PM §3.3 (PM-owned) |
| 3 | Old cold definitions | removed with the restatements |
| 4 | The dodge bound | PM §3.3; DA-MEAS-1's bad-day picker includes the round-abandoning picker |
| 5 | Wait maxima | PM §3.3 owns the waits; DA no longer states them |
| 6 | Carry-blocked days | PM §3.3 (the 7-day close skips them, main session) |
| 7 | The 1-day stub's dose turn | §11.2: the turn index skips a stub with 0 sessions |
| 8 | Instruments under the 200-seed criterion | §5.1: 0.0 % for every course × style |
| 9 | Reproducibility | the v15 outputs regenerated in one run each; the vitest command fixed (`--root /` and a file path) |

## Appendix A0000000000. Round-13 substantive issues

| Issue | Where |
|---|---|
| S1 item-blocked days, the waits | §3.6, rule 2a, DA-ROUND-1, §14, Appendix D PM note |
| S2 one 1× criterion; Ear exam 12 × 3 | §5.1, Q29, Q30, DA-OFFER-2 |
| S3 `stubSessions` | §11.2 (TV v27), DA-STREAK-1 (C) |
| S4 cold over 8 h, any course, across devices | §3.6, rule 2a, DA-ROUND-1, Appendix D |

## Appendix B0000000000. Round-13 minor notes

| # | Note | Where |
|---|---|---|
| 1 | Pins | TV v27 `4af79231` (newer than v26 named); HEAD 4af79231; §3.1's TV hash fixed |
| 2 | Old-order sentences | §3.6 "What DA owns" and "Place in the session" use rule 3's wording |
| 3 | "Next cold Ear session"; the resume | §3.6, rule 2a, DA-ROUND-1 (≤ 1 a day); the resume named in the cold rule; PM note |
| 4 | A day that turns warm | §3.6: the round is dropped from the rebuilt plan, not credited; the route-first learner's cost |
| 5 | Ear 12 × 3 a preset; stale 10 × 3 | `L1X` (`ledger15.mjs`); Ear grid rows re-run (`gridE15_*.txt`); §3.5, §4.3 and C1 labelled |
| 6 | DA's counts in a change week | §8: the lower pace's count and quota |
| 7 | Weekly gaming of the lowest target | §8: accepted and stated |
| 8 | BADGES P04 per course | Appendix D relay, §14 |
| 9 | Global readers | §8: App.tsx :773, :3026, :3083 |
| 10 | Worked days 17–18 | relabelled; the fallback cannot fire on Ear (0 of the sweep's 5 551 fallback visits), shown as a guard |
| 11 | H2 v21 | Appendix D note |
| 12 | Stale text | §14 headers; the daily → 1× streak row now starts from a daily follower (`streak15.test.ts`: 56 stays 56) |

## Appendix A000000000. Round-12 substantive issues

| Issue | Where |
|---|---|
| S1 one Ear order, re-measured | §1, §4.2 rules 2–3, §4.3, §7, §9.4, DA-SHAPE-2/3, DA-WARM-1, DA-OFFER-2, §14 |
| S2 one definition of cold, card rows, fixtures | §3.6, rule 2a, DA-ROUND-1, Appendix D PM note |
| S3 the mid-week pace drop | §8 (TV v24), DA-STREAK-1 |

## Appendix B000000000. Round-12 minor notes

| # | Note | Where |
|---|---|---|
| 1 | Pins | BADGES v13.1 `89afd4d0`, TV v24 `4dc3c9d9` (newer than the v23 named); code as of 58ef7831 |
| 2 | `weekStartLog` | §11.2: DA reads `weekStartOn(day)`, its plan week moves at the same next-week boundary, stub weeks planned as their own week; the cover row's `weekIndex` uses it; v22's seeding text replaced by TV v24's |
| 3 | +minutes non-monotone | DA-DOSE-1: reported, not promised (25 steps) |
| 4 | Stale figures | 293 of 847; the `aheadlater` sentence; §9.8's heading; the ender median 0.27 |
| 5 | `projectWeek` | §5.4 now defines it as the harness's computation, one definition for the grid and the line |
| 6 | Old global readers; P04; migration default | §8 Pace: `weeklyGoalMin`, App.tsx:2938, :3084 / :3089 scoped; P04 per course (`minutesOn(course, day)`, TV v24); an absent value → the daily preset |
| 7 | `belowMinimum` signature | `belowMinimum(course)` reading `pace[course]` |
| 8 | "its days" vs "its sessions" | DA §8 says the count; TV note in Appendix D |
| 9 | Q16 / DA-SYNC-3 | narrowed to the streak's day |
| 10 | The item rule's shortfall | §3.6: no round that day; measured |
| 11 | Choosing the day | Appendix D PM note |

## Appendix A00000000. Round-11 substantive issues

| Issue | Where |
|---|---|
| S1 a dated weekly target (and P04's minutes) | §8 (points to TV v22 §4.2), DA-STREAK-1, Appendix D |
| S2 one week start | §3.1, §11.2, §10.1, DA-STREAK-1 |
| S3 "Later" on a resumed round → a pick; the 7-day close by date; the review never yields to a resumed round; `callLater` | §3.6, §4.2 rule 2a, §9.8, DA-ROUND-1, DA-LED-1b |
| S4 Custom equal to a preset; the grid under every profile; the by-construction note | §3.1, §5.4, DA-DOSE-1 |
| S5 the pace per course | §8, DA-PACE-1 |

## Appendix B00000000. Round-11 minor notes

| # | Note | Where |
|---|---|---|
| 1 | Pins | PM v8 `58ef7831` (supersedes the v7 pin the main session named), TV v22 `bb881841`, BADGES v11 `7c5af77e`; code at 58ef7831; `src/storage/progress.ts` |
| 2 | The cap question | dropped: PM v8 has no yearly cap; DA points to PM §3.3 |
| 3 | Open PM items | §14: the 2-session wait at 1×, "known from your playing", the cold-round rule |
| 4 | TV I7b "1 of 1" | closed in TV v22 (k = n reads "done", never "1 of 1") |
| 5 | `interrupt` and fresh Ear seeds | §9.8: `interrupt` ≤ 0.040; fresh Ear seeds re-run under PM v8 |
| 6 | The follower round's maximum | 5.22 |
| 7 | Days a week | 3–7 everywhere (2 dropped; the streak's `WEEKLY_TARGETS` 3–6 plus every day) |
| 8 | `projectWeek` | defined in §5.4; DA-MIN-1's oracle is that definition |
| 9 | Cold rounds | §3.6 (main session); a note to PM |
| 10 | The habitual ender on Custom cells | §5.4 (Custom 2 × 10, no longer offered: 37.5 % of weeks short; over the 3–7-day grid ≤ 28.8 %) |

## Appendix A0000000. Round-10 substantive issues

| Issue | Where |
|---|---|
| S1 the round per PM v6: quote, don't restate; a resumed round's "Later"; α_k and PM's time model in the harness; adversarial profiles | §3.6, §4.2 rule 2a, §9.8, DA-ROUND-1, Basis, Appendix D PM note |
| S2 the pace sets the streak's weekly target | §8, Q28, DA-STREAK-1, Appendix D BADGES note |
| S3 Custom plans: one dose-quota function, the measured minimum rule, the §5.4 contradiction | §3.1, §4.2 rule 6, §5.4, DA-DOSE-1, DA-MIN-1, Q25, Q26 |

## Appendix B0000000. Round-10 minor notes

| # | Note | Where |
|---|---|---|
| 1 | The concept line's budget | `ledger12.mjs` charges it after the warm-up, check pass, review and doses (`CBUDFIX` default); the habitual ender re-measured (§4.3: ≤ 7 % cut, 0.0 % levelled past); §0's claim narrowed to "the ledger's stopping profiles" |
| 2 | The phone-call claim | §3.6: a call costs nothing unless the round was losing; `interrupt`: 292 of 859 abandonments are fails |
| 3 | Arithmetic | §9.8 states the rounds still open at the run's end |
| 4 | Reproducibility | `outL12_daily.txt` regenerated in one run of the current script |
| 5 | Versions | Basis: PM v6, TV v17 (note applied), BADGES v7, ANALYSIS-PATH-ROLE committed (`b090dffd`); code pin b090dffd |
| 6 | The carrier's place | §3.4 is the one statement: the last item of the dose group, before the concept line; "an early stop after the dose group" |
| 7 | The dose line's wording | §9.7: no "1 of 1"; "done" at k = n; the zoom-out reports the week that ended from real data, and says nothing about a week with no fed dose |
| 8 | Hebrew maqaf | §5.4 and §9.7: "ו־{Touch}", "ל־{Time}", "ב־{course}" |
| 9 | Q14 | rewritten to the quota and the named exceptions |
| 10 | The habitual ender's balance | §9.8 row (0.27–0.40), reported, not promised |
| 11 | PM v7's cap | §3.6: minutes only for a round PM offers; the cap slot of a decline, pick or close is PM's (Appendix D) |
| 12 | Sub-daily concept waits | §4.3: the ledger's demand is a stress demand above capacity; its waits quoted |
| 13 | Teacher-set plans | the sentence is dropped |
| 14 | The zoom-out and "inside a session" | §5.4 and §9.7: the zoom-out is on Today before Start |

## Appendix A000000. Round-9 substantive issues

| Issue | Where |
|---|---|
| S1 Time / Touch at short paces (owner's dose quota), reserved, every preset re-measured, the zoom-out's n and its 0 | Owner directions 5, §1, §3.1 Dose quota / Fixed cost / F, §3.4, §4.2 rule 6, §5.1 (guitar pop 20 × 5, 12 × 3), §6, §9.7, §9.8, DA-LED-1 / -1b, DA-DOSE-1, DA-ZERO-1, Q25, Q27 |
| S2 decline and abandonment aligned with PM v5 R1; "from F only" removed; `quitlose` profile | §3.6 Minutes / Declined / Abandoned, §4.2 rule 2a, §9.3a, §9.8, DA-ROUND-1, Appendix D PM note |
| S3 the concept line after the doses; dequeued only when fed in both harnesses; pre-pass dropped; "known from your playing" with its XP and seal rule | §1, §3.6 Which one / Place / Levelled past / XP, §4.2 rules 3–4, §4.3 (worked days, the race table), §9.3a, §9.4, §10.1, DA-CONCEPT-1 / -2, Appendix D PM note |
| S4 DA-LED-10 and §9.8 on fresh seeds; the harness cuts in rule 3's order; the under learner under it | §0, §1 Balance promise, §9.4, §9.8 (fresh seeds, bound ≤ 0.55, under ≤ 0.200 gated at 0.22), DA-LED-1 / -10, Q14 |
| Owner item: the recommended minimum | Owner directions 6, §1, §5.4, §8, §9.7, §10.1, DA-MIN-1, Q26 |

## Appendix B000000. Round-9 minor notes

| # | Note | Where |
|---|---|---|
| 1 | TV and BADGES versions | Basis: TV v13 (`273d3a15`, which already applies DA's I7b / Balance / G4 note), BADGES v4; Appendix D TV note re-addressed (only the pace's n remains) |
| 2 | The `test` result kind | §3.1 Measured take copies SPEC-BADGES v4 D8 / A-PM-3's list and states DA's consequences (no plan record, C, W, fed count, cover-row cell; never the first measured take); §9.3a row; DA-TEST-1 |
| 3 | The dose line's zero, below Level 3, no MIDI | §9.7's state table ("this week's dose is next", "next week's dose", no line when no dose is owed); DA-ZERO-1 |
| 4 | The carrier's place | §3.4: the main host opens with Technique and its carrier take, in the dose group; worked day 5; §1 and rule 3 say the same |
| 5 | "Waits ≤ 1 session at 10 × 3" | §3.6 Minutes and Appendix D PM note: ≤ 1 session at the daily and 3× presets, ≤ 2 at 1× (`roundWaitMax` 2 at Ear and Ear exam 10 × 3); DA-ROUND-1 |
| 6 | Doses timed from the session start | `ledger11.mjs` times the warm-up, check pass and review before the doses (`DOSEPRE` on by default) and no longer gives the doses an infinite budget; the under learner is reported under it (≤ 0.175 writer's, ≤ 0.200 fresh) |
| 7 | Ear strengthen answers at 2 steps per axis-day | §3.6: `pathspeed11.test.ts`, Ear 20 229–241 → 199–211 a week (−13 %), Ear exam −22 %, Ear 30 −37 % |
| 8 | "Closed ✓ by evidence" | §3.6: its own status "known from your playing" / "מוכר מהנגינה", no XP, closed for the seal and the checkpoint's readiness, `UNIT_MASTERY_XP` unaffected, the checkpoint itself never closed this way; §10.1; Appendix D PM note |
| 9 | Sub-daily concept throughput | §3.6 (1.56–2.03 a week at 3×, 0.91–1.33 at 1×; pNoF 0.52–0.68 derived from `ledger11`), §4.3 race at the derived pNoF |
| 10 | §5.1's exceptions | §5.1 and §9.8 name voice pop 15 × 5 at 4 for the gated learner beside Ear exam 15 × 5 |

## Appendix A00000. Round-8 substantive issues

| Issue | Where |
|---|---|
| S1 the cut order, Time / Touch, the device split | §1, §4.2 rules 3, 6, 8, §9.4, §9.7, §9.8, worked days 1–4, 9, 16, DA-LED-1 / -10, Appendix D TV note |
| S2 a declined round at sub-daily paces | §3.6 Declined, §4.2 rule 2a, §9.8, DA-ROUND-1 |
| S3 guitar with Chord-melody, voice classical, every course × style | §1, §5.1, §6, Q22, Q23, Appendix C C1, DA-LED-1 / -1b |
| S4 concept throughput, the second concept | §3.1 F, §3.6 Which one / Source / Levelled past / pace claim, §4.2 rule 5, §4.3, DA-CONCEPT-1 / -2 |
| S5 the Ear path supply | §3.6 Path steps and Capacity, Appendix D A3 item 4, Q24 |

## Appendix B00000. Round-8 minor notes

| # | Note | Where |
|---|---|---|
| 1 | Stale figures | §4.3 (333 520 cases, 131 120 Q17 cells, 4 752 of 5 498 rounds, the 222 infeasible cases at Ear / Ear exam 10–15 min); `outL10.txt` regenerated in one run |
| 2 | The 2.00 attribution; normal minutes with no recent segment day | Appendix B00 #10, §9.8 (the `opens` profile); §3.1 Normal minutes (falls back to the zero-deficit plan) |
| 3 | Citations | §9.1 cites keyCoach.ts:1345; Basis pinned at HEAD f272f391 |
| 4 | "Rank" leftovers | DA-Q17-1 and Q17 read "level" |
| 5 | Offline replay and cold checks | §9.1 (a check take within an hour of another device's sounding take of the exercise is re-marked warm at merge); the switch model's resume branch changes nothing by construction, stated in §9.8 via the offline-only effect |
| 6 | TV ledger vs raw | §9.7 and Appendix D TV note (raw minutes against the records; no "Assign Time / Touch") |
| 7 | The review at 10 × 3 on round days | §3.6 Minutes (every third session at 1×; the 2-minute review then waits one session), §9.8 (13 %) |
| 8 | Consistent concept-wait tests | DA-SHAPE-3 no longer states a wait; DA-CONCEPT-2 states the combined, measured figure |
| 9 | The `opens` profile's weekly count | `ledger10.mjs` counts from the axis's first coverable week; DA-LED-1b |

## Appendix A0000. Round-7 substantive issues

| Issue | Where |
|---|---|
| S1 concept choice starves areas; placed areas; the wait bound by construction | §3.2 (lag 0 until the first measured take), §3.6 Current units / Which one / Source, §3.1 F order, §4.3 competing-concepts table, DA-CONCEPT-1 / -2 |
| S2 the Ear round: decline loop, the PM v1 checkpoint, the budget stop, several ready areas | §3.6 Ear, §4.2 rule 2a, §7 Time cap, §9.1 single-result lines, §9.3a, §11.1, Appendix D PM note, DA-ROUND-1, DA-LED-1 / -10 |
| S3 presets: voice jazz 1×, one Ear criterion, the rotation the check-wait table runs | §1, §3.5 ordered key, §4.3 sub-daily table, §5.1, §6, Q21, Appendix C C1, DA-LED-1b |

## Appendix B0000. Round-7 minor notes

| # | Note | Where |
|---|---|---|
| 1 | The device switch row was 0.0000 by construction; which plan device 2 shows | §9.1 Across devices (device 2 rebuilds from the record's minutes per axis and skips axes at budget); `ledger9.mjs` models the split (f of the plan, then resume or an offline replay to max(f, 1 − f) T); §9.8 |
| 2 | "Ran to its budget" met by tapping | §3.1 Fed, §11.1 (the idle guard must not bind); `ledger9.mjs` checks it |
| 3 | "For the course active at open" | Appendix D A8, now a clarification for H2 v21 with the trade-off; §14 note |
| 4 | PM's "offered at the next Ear session" | §3.6 (the next Ear session with room, at most one session later); Appendix D PM note |
| 5 | Ear `form-only` | §3.1 (retired by PM A-SM-4) |
| 6 | Area names and "Level" | §10 (`AxisName`, `levelLabel`); §5.3 ("A new Level", "final level") |
| 7 | Citations | keyCoach.ts:1345 (the two-take stop's condition); SM's `LEVEL_HOME` (to build); re-pinned at 44b6b444 (no `src` change since 91a44226) |
| 8 | The stale sub-daily max-segment claim | Appendix B00 #10 and §9.8 sub-daily table (up to 2.00 at voice pop 15 × 5; outside the daily promise) |
| 9 | The Ear capacity test | `pathspeed9.test.ts` takes a round's minutes on 2 of 7 days and applies the confirmation session cap; §3.6 (12 a week at Ear 20, 18 in a week without rounds) |

## Appendix A000. Round-6 substantive issues

| Issue | Where |
|---|---|
| S1 Ear vs PM §3.3 (the round, its minutes, the A3-true capacity, Ear exam) | §3.6, §4.2 rule 2a, §4.3 worked days 13–15, §5.1, §9.3a, §11.1, Appendix D A3 item 4, DA-ROUND-1 |
| S2 the "fed" cliff, device switch | §3.1 Fed, §9.1 (W*, the clamp across devices, resume), §11.1, §11.2, §9.8, DA-FED-1, DA-LED-1 / -10 |
| S3 the trigger, routes, cross-course, open-and-leave, the picker model | §3.1 Measured take, §7 Offered checks, §9.2, §9.5 route model, Appendix D A4 / A8 (no amendment), DA-OFFER-1 / -3, DA-MEAS-1 |
| S4 A7 at sub-daily paces, pull-in | §3.5, §4.2 rule 2, §4.3 sub-daily table, §7, A7, DA-OFFER-2 |
| S5 PM alignment | Basis (PM, words), §3.1 Area level, §3.2 lag, §3.4, §4.2 rule 6, §3.6 current units and choice |

## Appendix B000. Round-6 minor notes

| # | Note | Where |
|---|---|---|
| 1 | The C formula vs planner-ended pieces | §9.1 (W*, the piece budget; §3.1 Budget) |
| 2 | Rule 2's fallback reference | §4.2 rule 2 cites worked day 12, which shows the fallback |
| 3 | Citations at HEAD | Basis: re-pinned at 91a44226 (keyIndex `per` :873, weekday :880, `rungWeekVisits` :743 / `WEEK_VISITS` :735; stages :418 / :422; path.ts :862 / :876, :1707, `checkpointParts` :1923); §5.3, §7, §10, §11.2 updated; workout2.ts:234–275 covers `suggestRest` (:234) and `withLicks` (:264) |
| 4 | Q17 vs H2:139 | §4.2 rule 6 (drawn only from exercises with no due check; never a cell already due); `run8.mjs` `addQ17` |
| 5 | The vocal line's fallback | §4.2 rule 1, §9.3a, §11.1 (SOVT feeds the line; the line is not in Range's weekly count or `owed`) |
| 6 | No review block in the ledger harness | `ledger8.mjs` (reviews in the fixed cost on 4 of 7 days); §9.8 numbers; it also moved the piano sub-daily presets (§5.1) |
| 7 | Pull-in | §3.5, §7, §4.3 (modelled; never displaces an owed axis) |
| 8 | "1 (2 in a 2-min dose)" | §11.1 (`minTakes` 1; the dose serves up to 2 items) |
| 9 | Choose mode | §3.6 (no concept line in Today; the Path tab serves it as a pick) |
| 10 | The "Why? (1×)" copy | §10 ("a placement set too high" / "ושיבוץ גבוה מדי לוקח לפחות 8 שבועות לתיקון") |
| 11 | N1L offered days and Q17 | §5.3 (a drawn day counts as an offered day under H2:106 / :228; the attempt floor still binds; never unplayed) |
| 12 | Stale harness comments | `shape8.mjs` header and `allocate` doc (the guard: one session) |
| 13 | ANALYSIS citations | §3.6 and §4.2 use "ANALYSIS §6 item 4 / 5" and "§7 Q7 / Q8" |

## Appendix A00. Round-5 substantive issues

| Issue | Where |
|---|---|
| S1 take granularity, segment clock | §9.1, §7 (Budgets, Time cap), §11.2 (credited / raw time), DA-LED-8 / -8b / -8c |
| S2 Voice Range starved; warm-up without Range; fed status | §4.2 rules 1–2, §3.1 fixed cost, §3.5, §11.1, §4.3, Appendix C C11, Appendix D A6 / A7, DA-WARM-1, DA-OFFER-2, Q19 |
| S3 A8 check dodge | §7 Offered checks, §9.2, §9.5, Appendix D A4 / A8 and the H2 amendment block, DA-OFFER-1 / -3, DA-MEAS-1 |
| S4 Q17 cells as due checks | §3.1, §4.2 rules 1, 2, 6, §4.3 worked day 4, §5.3, Appendix D A1, DA-WARM-1, DA-Q17-1 |
| Pause, long takes, idle guard | §9.1, DA-LONG-1, DA-PAUSE-1 |
| Q18 (A+) | §3.6, §4.2 rule 4, §9.3a, §11.1, §12 phase 0, DA-CONCEPT-1 |

## Appendix B00. Round-5 minor notes

| # | Note | Where |
|---|---|---|
| 1 | Old unit words | §5.2 and Q2 ("10 minutes of W"), §10.0 ({a} = W), §9.7 (raw wall minutes), §9.1 ("active seconds" defined) |
| 2 | Pause | §9.1 (hidden or > 60 s without an event; only the excess excluded; playback counts as input) |
| 3 | Cost constants | §9.1 (cost = max(constant, expected length): Piece-coach runs, block / play-along choruses, vocal warm-up items), §3.3 |
| 4 | N for a newly coverable axis | §9.2 (record days since the first P > 0), DA-LED-12, `opens` profile |
| 5 | The 1-minute check pass that cannot grow | §4.2 rule 2 (first visit of the main host, ahead of the review) |
| 6 | Sounding reviews | §4.2 rule 2 (`reviewMinutes` counts only non-sounding reviews) |
| 7 | Fold window vs the row | §9.2 ("k from the oldest kept day", 36–42 days; "up to 20 record days", ≤ 18 at 1×); §11.2 (7 weeks not possible) |
| 8 | A pace change | §9.2 (under-reacts up to ≈ 7 weeks; accepted) |
| 9 | §9.3a rows | §9.3a (teacher items, K2, the non-axis concept, the vocal line, the carrier); §9.2 (plan from D up to yesterday; Keep going uses today's P − C) |
| 10 | The ledger harness's coverage | `ledger7.mjs`: the carrier, family, Touch dose, concept line, vocal warm-up line (DA-LED-11 backed); the sub-daily max segment is a number again (the v5 `NaN` came from an axis missing in the zero-deficit plan; normal now uses the plan of a day the axis is planned); v9: at sub-daily paces only the `opens` profile exceeds 1.5 (2.0 voice pop 15 × 5, 2.5 Ear exam 15 × 5, the first days after the axis opens; round 8 corrected v8's attribution), and "normal minutes" now falls back to the zero-deficit plan whenever an axis had no segment day in the records (§3.1); classical 20 × 5 and 10 × 3 in the run list; the Time carrier fed at 1 take (§3.4, §11.1) |
| 11 | Cover-row residuals | §11.2 (collision-day under-count accepted; offline takes re-dated with the first offset; a fed count per cell, summed across devices) |
| 12 | Consistency | Binge: promise 13, harness 12, everywhere (§1, §9.8, Q14, DA-LED-2). The v5 worst case was bass over (0.1549), not Ear; v6's worst cases are named in §9.8. §11.2's merge line has the tie-break. §0 / §9.8 quote 0.091-type figures exactly. |
| 13 | Hebrew | §10 "Between blocks": the empty state is "התחלנו" / "Getting started" (בדרך stays the "Along the way" label) |
| 14 | Citations | Re-checked at 57a9c963: `itemIdOf` generate.ts:395; directory prefixes in the Basis; workout2.ts:425 (`improvMode`) confirmed |
| 15 | Path line, rubato-first tech steps | Resolved by A+: `tech` steps are never served (§3.6); the concept line is fed by the step's own pass rule (§11.1) |

## Appendix A0. Round-4 substantive issues

| Issue | Where |
|---|---|
| S1 units | §9.1, DA-LED-8 / -8b |
| S2 cold-check-first | §4.2 rules 1–2, §7, DA-WARM-1 |
| S3 capped checks, offered | §4.2 rule 2, §7, Appendix D A7 / A8, DA-OFFER-2 |
| S4 N(a) | §9.2, DA-LED-4, DA-LED-10 |
| S5 attribution | §9.3a, §3.3, Appendix C C11, DA-LED-11 |
| S6 cover row | §11.2, DA-SYNC-1 |

## Appendix A. Round-3 substantive issues

| Issue | Where |
|---|---|
| S1 | §3.6, §4.2 rule 4, §4.3 |
| S2 | §4.2 rules 1 and 3, §7, DA-WARM-1 |
| S3 | §3.3, §4.2 rules 5 and 7, §5.1, Q9 |
| S4 | §9.1, DA-LED-8 |
| S5 | §3.5 gate, §9.8, Q14 |
| S6 | §9.2, DA-LED-9 |
| S7 | §11.2, DA-SYNC-1 / -2 / -3 |
| S8 | §3.4 K2, Appendix D A3 |
| S9 | §7, DA-OFFER-2 |
| S10 | §5.3, §10 "Why?" ("at least 8 weeks" / "לפחות 8 שבועות"), Q17 |

## Appendix B0. Round-4 minor notes

| # | Where |
|---|---|
| 1 | §4.2 rule 6 wording (after the concept line and any waiting add-on) |
| 2 | §3.1 F order, §4.2 rule 6 (Touch dose source and place) |
| 3 | §4.2 rule 1 (one piano rotation; harness aligned) |
| 4 | §3.3 (on every day Repertoire is planned; weekly counts) |
| 5 | Appendix D A3 measured ranges corrected |
| 6 | DA-LED-2 (13 days) |
| 7 | DA-LED-4 (r, not the share) |
| 8 | §5.3 Q17 latencies (floor-bound) |
| 9 | Appendix D A3 (+1 min for the guard reserve and for Q17) |
| 10 | §9.2 tie-break (smallest record string); §11.2 merge line (v6) |
| 11 | §9.2 (the coverable set is implicit) |
| 12 | §9.2 (the first fed take of a generated allocated plan) |
| 13 | §3.6 (a concept-line-only day does not count toward the weekly count) |
| 14 | §3.6 (Ear steps in an instrument course → non-axis) |
| 15 | §7, DA-OFFER-2 (per area) |
| 16 | §10 strings (בקצב חופשי / in free tempo; מותאם אישית in both places; הבא בתור; the checks plural; {a}; the empty "covered so far" state, v6: התחלנו) |
| 17 | §10.2, DA-UI-1 |
| 18 | Basis and §7 (re-pinned; TaskBrief.tsx:123, :79) |
| 19 | `run6.mjs` → `run7.mjs` (check pass and most-owed order modelled; the family hosted in its segment; the open-step fallback, now the concept line) |

## Appendix B. Round-3 minor notes

| # | Where |
|---|---|
| 1 | §5.1 columns |
| 2 | §3.1 F (the concept line takes L from F after it is formed) |
| 3 | §3.2 edgeMin rounding (half up) |
| 4 | §4.2 rule 8 (after the warm-up carve); the drums warm-up rotation excludes Grooves |
| 5 | §4.3 maximum blocks; the 12-block cap |
| 6 | §4.2 rule 6 (first two days with F ≥ 4, no carry; Touch's dose) |
| 7 | §4.2 rule 8 map (Ear jazz games; voice rush-interval → Pitch); the sweep varies the game axis |
| 8 | §4.2 rule 11 (slipping items) |
| 9 | §0 and DA-SHAPE-3 (the improv **block**) |
| 10 | §4.2 rule 1 (none in Ear) |
| 11 | §11.2, Q16 |
| 12 | §9.2 (a westward change) |
| 13 | §10.0 (never "0 min") |
| 14 | §7, §9.2 (re-entry record) |
| 15 | §10.0 (Hebrew agreement) |
| 16 | §10.1 (missing strings) |
| 17 | §10.2 (height budget) |
| 18 | §7 cites H2:138 |
| 19 | §2.2 (Magill & Hall verified) |
| 20 | §9.4, DA-LED-4 (measured on r) |
| 21 | §3.1 (normal minutes) |
| 22 | §3.4 (K2 in the strengthen slot) |

## Appendix C. SPEC-SKILL-MAP v8 edits

| # | SM v7 place | Edit |
|---|---|---|
| C1 | §6 intro | Replace the DA v1 figures with DA v14 §5.1 (piano 30, classical piano 30, guitar 25 / 30 / classical 30, bass 25, drums 25, voice 25 / 20 / 25, Ear 20, Ear exam 20); 3× = 15 × 5 (piano, classical piano, guitar with Chord-melody and guitar classical 20 × 5); 1× = 10 × 3 (those four 15 × 3; guitar pop, voice jazz, voice classical, Ear and Ear exam 12 × 3); the edge formula |
| C2 | §6.1 rows, §6.2 Size | H = 1 + [Solo / Chord-melody in today]; the Time family is a `family` block |
| C3 | §6.1 Improvisation | CH rungs (SS P5) as non-rank practice feeders |
| C4 | §4.8, SM-PASS-2 | Register `ax:<course>:cover`, its merge (DA §11.2), the ≤ 16 KB `pg_column_size` test |
| C5 | §4.3, SM-TECH-2 | Scope the full-click rule to Technique |
| C6 | §5.3 seeds / pass time | 2 fresh items per dose; per-exercise vs per-level times |
| C7 | §3.0 vs SM-MULTI-3 | Settle K7 |
| C8 | Appendix F note 4 | Remove the rota note |
| C9 | §6 references | Re-point to DA v9 sections |
| C10 | §7 Repertoire | In a classical focus Repertoire is a planned ledger line with a 4-minute floor (not an axis, never on the radar); it feeds Repertoire only, not Time |
| C11 | §6.1 Voice axes (SM:668) | The vocal warm-up runs on **every voice day** (Range's own segment when Range is planned, `vocalWarm(T)` = max(2, `warmMinutes(T)`) minutes; otherwise a 2-minute Range line), counts on Range, and its Range items count toward Range's `minTakes`. Range's floor is max(3, vocal warm-up + 1). (SM:668 says "≥ 20 min, mic": the length condition goes.) |

## Appendix D. Amendments required in SPEC-HOLISTIC-2 (v21), with a `measure-v20` rerun

| # | Amendment |
|---|---|
| A1 | N1L offered days are per area. At sub-daily paces the rule is unchanged. **Q17 (decided):** while a count is open, 2 `placedTier` cells from different exercises per session, performance-blind (date-salted hash), +1 min from F; latency per §5.3. **They are scheduled as due cold checks** (the warm-up avoids their exercises; they run cold in the check pass under the A3 cap), so N1L reads first cold takes (H2:106). v20 must measure the false-correction rate and the honest final level under it. |
| A2 | The guard reserve: one working slot per area per session in which the area is planned, served in the check pass or its segment |
| **A3 (S8)** | See below |
| A4 | No change to H2:228. DA reads it as written (§7): the planned checks are offered when the app builds the plan at open, on any screen, for the course active at open; "Something else", focus, the Path tab, the Arcade and Encore leave them offered; they play their own exercises' due cold checks first (H2:138); the waiting count and the miss notice are shown (H2:891) |
| A5 | Rerun v20 with the allocation's offered-day schedule at daily / 3× / 1×, including early stoppers (the check pass), the sub-daily check waits (§4.3) and DA-MEAS-1's profiles: bad-day picker, cross-course switcher, sub-`minTakes` player, open-and-leave |
| A6 | Cold check first (H2:138) is met by the check pass, its own block before the review. The warm-up never sounds an exercise with a due check, secondary cells and Q17 cells included (§4.2 rule 1). Voice: ≥ 2 min of warm-up before its check pass on **every voice day** (H2:142), on Range items without a due check. |
| **A7** | A due check that does not fit its segment's cap ((takes − 1), and on instruments ≥ 1 min of the segment left) is **not offered**. It waits, still due, for the next session's check pass, as H2:139 does for the one-hour rule; carried checks go first, oldest first. It is neither unplayed nor a skip. **Starvation guard:** a check that has already waited one session gets the minutes it needs from F at the next session (Voice Range with F = 0: the warm-up gives up a minute, never below 2). **Pull-in:** an axis with such a check, or ≥ 3 due, goes ahead of the axes whose week is already met. **Bounds (measured, §4.3):** normal load ≤ 2 sessions of the axis (≤ 7 days) at every pace; heavy load ≤ 2 sessions daily, ≤ 3 at 3×; at 1× Voice Range is capacity-bound (9–15 sessions). These waits go into DA-MEAS-1's N1L and guard latency. |
| **A8** | **A clarification for H2 v21 (not a change of rule).** H2:228 reads "the session plan the app builds when the learner opens the app that day". DA reads it as: the first foreground on the device's local day, on any screen; **the plan built for the course active at open** (later rebuilds that day add their checks). H2 intends to penalise staying away from an *area* on bad days; this reading leaves one route open: a learner who makes another course active (one tap at the end of any session) offers nothing in this course the next day. The alternative, offering every recently practised course's plan, would mark an honest piano + Ear alternator's piano checks unplayed on every Ear day, so DA keeps the active-course reading, states the trade-off here, and measures the cross-course switcher in DA-MEAS-1. **Flag to the H2 owner for v21** to write this reading into H2:228. The ledger's plan record is separate (§9.2). |

**The v6 H2 amendment block is withdrawn** (A8 above): H2:228–232 and H2:142 stand as written.

**SPEC-TEACHER-VIEW §4.2 (v32; v27 `4af79231` first), the `streakDays` block, is canonical** (v25–v27 add the stub floor, `stubSessions(n, L)` and the trigger guards) for the streak rules DA relies on: day-effective weekly-target entries (`targetOn`), **the change week judged by the lowest target in force during it** (fixture `tv-streak-change-week-lowest-target`), logs seeded from `'0000-01-01'`, **one setter `setDated()`** for every dated writer, a **server trigger** that unions the settings logs, **`minutesOn(course, day)`** (P04 per course), the dated **`weekStartLog`** with the stub-week transition, and one global streak on the last pace set explicitly. TV also takes DA §9.7's dose wording in I7b. DA §8 points there and writes no amendment of its own; DA's findings of rounds 11–12 (the change week, the mid-week drop, P04's minutes, I7b) are closed by TV v22–v24. One wording item for TV: its "Custom → its days" should read "its sessions" (the count), as DA §8.

**Measured against TV v24's rules** (reference models `streakV12`, `tests\streak13.test.ts`, and `midweek14.mjs`): every pace change at a week's end or mid-week, in both directions and on both week starts, costs an exact follower no freeze and no break (`outStreak13.txt`, `outMidweek14.txt`), and 200 exact followers at 3–7 sessions a week on random days keep an unbroken streak on both week starts.

**A note for SPEC-BADGES (closed in v13.3).** P01, P02, P04 and F20 follow TV §4.2 (dated target, the change week's lowest target, `minutesOn(course, day)`, `weekStartOn(day)`, `stubSessions`). BADGES v13.3's P04 reads `minutesOn(course, day)` per course, so the relay is closed.

**A note for SPEC-HOLISTIC-2 v21: checks carried after an interrupted round.** With the round first (§3.6), when a session ends during the round, the check pass planned after it is not yet offered: it carries to the next session of that course as its first block, before any round, and is offered there (main session, v14; DA-OFFER-2). H2 v21 should state that a check carried this way is offered at the next session, not on the interrupted day, so it is neither a miss nor a skip there; measured, 0.0–0.5 % of early-interrupted learners then exceed H2's 10 % gate at the presets. One missed session in a rest-day week still costs the streak after the two freezes (5 sessions a week: 40 → 20, `outStreak12.txt`); that is streak.ts's rule, for BADGES to judge.

**Relay to PM (v16.2; closed by PM v12.5 §14.1, adopted in DA v16.5 §3.6): the working tier.** PM §3.2 condition 1 and §13 A-DA-COV should read: "the target is the area's working tier: the tier or group PM would round next, the lowest content-bearing tier (|E| ≥ 1) above the area level (null: above −1; a placed area: at or above its placed tier, §3.3), together with the content-less tiers grouped into it (§3.4)". PM v12.1's "current level + 1" is the same on content-bearing tiers and never fires on Melody L6, Improvisation L3, or a null Theory / Improvisation level. The selection rule is PM v12.2's (open).

**SPEC-PROGRESS-MODEL (v12.1 `2369783f`) owns every promotion-round rule** (main session, v15): the area-scoped cold rule (own-area Ear evidence, own-area by-ear instrument takes, own-area level-test takes), the item floor, the clocks (the 7-day close skips item-blocked and carry-blocked days; the cooldown counts calendar days; days away are never blocked), carried checks after an interrupted round, the waits and the 4.5-minute retry. DA v15 removed its restatements and keeps the minutes (§3.6). DA's measurements PM may use: the 1× criterion with retries (§5.1); the two-course learner under the area-scoped rule (§3.6 table below; `da16\outWarm_*.txt`); the item-floor and carry costs measured in v14 (`da15\outItem15_*.txt`, `outCarry*.txt`).
- **Two-course learner, measured (`ledger16w.mjs`, 64 seeds, the follower; WARMP = the share of Ear sessions that follow the other course that day; the piano's by-ear takes warm Ear Melody, its reading Ear Reading).** Day-wide warmth (v14): Ear 20 at WARMP 0.5 waits up to 9 sessions; at 1, no round in 84 days. **Area-scoped:** at WARMP 0.5 rounds are unchanged against WARMP 0 (399 vs 409 at Ear 20, 286 vs 283 at 12 × 3), waits ≤ 7 / 6 sessions, no 7-day close; **at WARMP 1, rounds in unrelated areas proceed, but a round of the warmed area (Melody) never becomes cold** (the harness holds one pending round, so it also delays others: 215 rounds against 409). PM's mitigation for that area (order Ear first on such a day, or a note) is PM's to write.
- **Node tags (§6, "introduced · concept"; closed: PM v12 §5.1 carries the tag).** DA gives a concept the area levelled past its own status, **"known from your playing" / "מוכר מהנגינה"** (not the ✓ of an introduced step; A+ §6 item 1). PM's Path ✓ row lists "✓ by evidence" as a source; DA reads it as this status, counted closed for the §5.3 seal and earning no XP. PM should add the tag to its node tags and say so in §5.3.

**A3 precedence.** Inside each axis's segment, in this order:
1. **Due checks** (cold counting checks, FSRS probes, due confirmation looks; carried checks first; Q17's cells last), at most (takes − 1). They run in the check pass.
2. **Guard reserve** (1, when owed). If it does not fit, the segment floor grows by **1 min from F**; with no F, it waits. (Q17's +1 min and the A7 starvation minutes are the other floor growths, §4.2 rules 2 and 6.)
3. **Confirmation slot** (≤ 1 per area; session cap 2 / 3 / 4 at < 20 / 20–44 / ≥ 45 min), only when ≥ 2 takes remain.
4. **New item**, only when ≥ 3 takes remain. In the Ear course this slot holds **up to two path steps per axis-day** (the second when ≥ 2 × `STEP_MIN` remains), the next open step of the axis, when ≥ `STEP_MIN` (90 s) remains after items 1–3 and one strengthen answer (§3.6); the promotion round is its own block (§4.2 rule 2a).
5. **Strengthen**: the rest, ≥ 1 take. In the Ear course, **while the area's working tier is open and not ready, the first 5 Ear-dose picks of each area segment in each Ear session** go to that tier's eligible exercises in ascending weighted n_e (ties at random), never to a higher tier, until the tier is ready (A-DA-COV, PM v12.5 §14.1; §3.6); the path's item-4 steps keep their place.

SHARES (0.22 / 0.48 / 0.30) and `DAY_SHARES.path` are **retired for allocated plans**:
- "new" = the concept line + new items in segments (Ear: the path's steps);
- "review" = the review block + due checks;
- "strengthen" = the rest.

**Measured** (`da5/run5.mjs`, re-read by the round-4 reviewer; a take = 45 s content, 60 s channel, 15 s Ear, 15 s brief per segment):

| | At the preset length | At 60 min |
|---|---|---|
| Guard reserve served | 88–100 % (piano 94 %, classical piano 88 %, guitar 100 %, bass / drums 91 %, voice 96–100 %, Ear 100 %) | 100 % |
| Floor growth | +0.2–0.9 min a day on average (voice 0.2) | ≈ 0 |
| Confirmations, of the session cap | 50–75 % (classical piano 50 %, Ear 100 %) | 100 % |
| New items inside segments | 14–36 % of segments (voice 34–36 %, Ear 99 %); the concept line gives the path's new concept on its ready days. Ear path steps under item 4's room rule: 17–23 a week at Ear 20 (2–0 rounds; `pathspeed10`); strengthen answers 199–211 a week at 2 steps per axis-day against 229–241 at 1 (`pathspeed11`) | 69–100 % |

v20 re-measures the effect on placement, H10 and confirmations. v6's Range floor adds 1 minute to Range at 25–34 min, which only adds room to these figures; they are not re-run.
