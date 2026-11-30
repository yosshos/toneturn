# Review: SPEC-DAILY-ALLOCATION v16 and SPEC-BADGES v13.3 (amendment pass, independent)

**Reviewed:** docs/SPEC-DAILY-ALLOCATION.md v16 and docs/SPEC-BADGES.md v13.3 at `72ab9b8f` (branch `redesign-v2`), against their last clean versions (DA v15 `95653a82`, BADGES v13.2 `0f4e9fb0`) with `git diff`. Only the amended parts were reviewed in depth (DA §0, BADGES §0.17 and every line they touch).

**Sources checked:** SPEC-PROGRESS-MODEL v12 (`420ffe70`) §0.1a, §3.2, §3.3, §3A.1, §5.1–§5.3, §6.20, §8.13, §13 (A-DA, open relays); SPEC-TEACHER-VIEW v32 §4.2 (`setDated`, `dailyMinutesLog`, `minutesOn(course, day)`, `stubSessions`, `weekStartLog`); SPEC-LEVEL-TEST §5.3, §7, §14 (A-LT-B-1/2; the working tree is now v2.6, nothing new for DA or BADGES); SPEC-PLACEMENT v3.6; SPEC-SOCIAL §3.3, §3.4, §6, §9.3, §9.4 (the working tree is now v2.2); docs/ZOOMOUT-PLAN-2026-11-30.md. Code: src/engine/licks.ts (`LICKS`, `lickItemId`, `lickStars`), src/engine/statusLadder.ts (`lickLadder`), every `pathLeaveOut` / `leaveOut` reader and writer in src/.

**Re-run:** `node scripts/badge-pacing-model.mjs --unreached` as committed, and a throwaway variant that models the amendments pessimistically and optimistically: D08 slower (first closed lick at 16 h, then one per 10 h, against 12 h / 6 h) and D01 faster (one per 11 h, for the `keys12` licks). Result: every §7.1 target holds. Medians move by at most 0.2 events a month; the max week is unchanged for every persona; T3 for regular goes 4 → 5 (limit 6) and stays ≤ 7 for dedicated and daily; T4 is unchanged. The only reach change is that D01 IV becomes reachable in 2 years. The throwaway files are deleted.

## Verdicts

| Spec | Verdict | Findings |
|---|---|---|
| **SPEC-DAILY-ALLOCATION v16** | **NOT CLEAN** | 0 blockers, **2 major** (1, 2), minor 4–8 |
| **SPEC-BADGES v13.3** | **NOT CLEAN** | 0 blockers, **1 major** (3), minor 9–11 |

## The writer's own calls (task item 3)

| Call | Holds? | Why |
|---|---|---|
| Voice game blocks are balance-only, the same as Ear | **Yes** | PM M1 / R-game: games never count toward any level, and DA §3.1 now drops "or a game result" from "measured take". A Voice game answer therefore cannot feed `minTakes` or "fed". PM M6 names only Ear, so this is a consequence, not an extension. It inherits finding 1, though: a Voice Pitch segment hosted by a game has the same feeding gap. |
| D08 needs a closed lick (3+ keys, 2 sessions) | **Yes, as a rule** | PM §5.1 (M3) defines lick `closed` this way, and no badge read the 0–5 stars. The D08 row is right. §1.1 still states the old rule, and the close date has no set-once source (finding 3). |
| D01's supply rose by 39 | **Yes** | `LICKS` has 39 entries (34 `L(` + 4 `ST(` + 1 spread `ST`, licks.ts:187). `LickInstrument` is per instrument, so +39 applies to each of keys, guitar and bass. Line licks (`lineLicks()`, the `src` licks that reuse technique item ids) are not in `LICKS`, so there is no double count with D01's levels. |
| `pathLeaveOut` area entries are dropped | **Yes, as policy** | M9 allows leave-out for modes and hardware only. Every `pathLeaveOut` entry is a `DomainId` (rating.ts:29), that is, an area. The text leaves three things open (finding 6). |

## Findings

### 1. MAJOR: a game-hosted segment cannot be fed, and §9.1 contradicts §9.3a on the game block's C

**Where:** DA §4.2 rule 8, §9.1 (the `C(a, k)` formula), §9.3a (the `game` block row), §11.1, DA-GAME-1.

**Problem.**
- **§9.1 contradicts §9.3a.** §9.1 credits `C(a, k)` over "a's segments and lines" only **"when a was fed on day k"**. The new §9.3a row gives the game block C "**whenever it ran**". It also says the block "is never fed" and is "part of its axis's budget". If a builder follows §9.1, which is normative, the game minutes get C = 0 whenever the axis is unfed. That leaves a debt equal to the game block every time.
- **A follower is never fed under the natural reading.** Rule 8 gives the non-game item only "≥ 1 minute" and hands the rest of the segment to the game, with a ≥ 4-minute segment. Take that segment:
  - **`minTakes` route.** 1 minute holds about 4 Ear answers at 15 s each, against `minTakes` 6 (§11.1).
  - **Budget route.** This route needs the idle guard over **the segment's real clock**: E ≥ 0.3 W. Game answers add "no qualifying take", so if E excludes them, E ≈ 0.5 min against W ≈ 4–5 min. The guard binds, and the segment is not fed.
- **Consequences for the follower.** The axis misses its weekly count on every game day. The rotation owes it again, the zoom-out reports a shortfall, and the DA-LED-1 / DA-LED-11 promise (follower 0.0000) no longer holds. The same holds for a Voice Pitch or Range segment hosted by a game (`minTakes` 3).
- **Nothing measured this.** The harness never modelled the M6 accounting, and DA-GAME-1 does not assert that the follower's segment is fed.

**Fix.**
- **(a)** In §9.1, add a term to C: "+ credit(min(guard(game clock), game block)) for a planned game block, whether or not a was fed". Exclude the game piece from the segment's `W*` so it is not counted twice.
- **(b)** In §11.1, judge "ran to its budget" and the idle guard over **the segment's non-game pieces only**: their clock and their takes. Game answers never enter E.
- **(c)** Size the non-game part so it can feed by count. Either make it ≥ 2 minutes on Ear (6 answers ≈ 1.5 min; ≥ 2 on Voice for 3 takes, or say that a planner-ended non-game piece with ≥ 1 qualifying take is fed by (b)), or give the game block the segment's minutes above max(1, ⌈`minTakes` × cost⌉). Re-state the rule's "less than 4 minutes" threshold to match.
- **(d)** Extend DA-GAME-1: a follower on an Ear 30 day with a hosted game block has that axis fed, counted in the weekly count, and |r| = 0.0000 on it over 56 days. Add the same for a Voice 30 day.

### 2. MAJOR: A-DA-COV's "highest not-yet-ready tier" picks the wrong tier, and DA-COV-EAR-1 cannot fail as written

**Where:** DA §3.6 "Coverage first", §0 row A-DA-COV, Appendix D A3 item 5, DA-COV-EAR-1. The same words are in PM v12 §3.2 condition 1 and §13 (relay to PM).

**Problem.**
- **The tier, read literally.** For an area at Level 2, every tier T3–T8 is "not yet ready", so "the area's highest not-yet-ready tier" is **T8**. A literal build would send the first 5 Ear-dose picks of every session to T8 exercises for a Level 2 learner. That is wrong behaviour, and it would also starve the tier that readiness actually needs.
- **The intent.** The coverage gate exists so that the tier the next round would test becomes ready (PM §3.2: "a path-driven learner can stall for ever"). That is the **lowest** not-yet-ready tier above the area level, the working tier; PM offers the highest **ready** tier, which is a different set.
- **The fixture.** DA-COV-EAR-1 does not state:
  - the learner's true accuracy;
  - a time bound;
  - which tier the never-reached exercise sits at.

  "Becomes ready" is therefore not a pass/fail assertion: a q 0.5 learner never becomes ready (PM §3.2), and a q 0.9 learner eventually does without the rule.

**Fix.**
- **(a)** Replace "the area's highest not-yet-ready tier" with **"the area's working tier: the lowest tier above the area level that is not yet ready (PM §3.2)"**, in DA §3.6, §0 and Appendix D A3 item 5. Relay the same wording to PM §3.2 condition 1 and §13 A-DA-COV.
- **(b)** Rewrite DA-COV-EAR-1:
  - the learner: an Ear learner at Level L, true q 0.85 on every exercise of tier L + 1, following only the path at Ear 25 daily, with one eligible exercise of tier L + 1 that the path never reaches;
  - with the rule: that exercise reaches n_e ≥ 6 on ≥ 2 days within N Ear sessions (state N from the harness, about 4–6 sessions at 5 picks), and the tier is ready within M sessions;
  - without the rule (`COV=0`): the tier never becomes ready in 180 days;
  - an exercise at tier L + 3 is never picked.

### 3. MAJOR: §1.1 still defines D08 by the old one-key rule, and the new rule's date has no set-once source

**Where:** BADGES §1.1, the "Set-once item dates" bullet (`closedAt`). It says: "D08's lick counts when its items in some key all have `closedAt`, dated by the earliest such key's latest". Also §1.2 (verification notes, ":488 F12 / D08 go through `lickItemId` / `lickLadder`") and the D08 row.

**Problem.**
- **Two definitions.** The D08 row (v13.3) now counts licks whose status is `closed`: a clean take at the target tempo in ≥ 3 keys, on ≥ 2 sessions ≥ 3 days apart (PM §5.1). §1.1, which is the normative mechanism section that B0 builds, still counts a lick once one key's items are all closed. A builder who follows §1.1 awards D08 for 1-key licks, which M3 retired.
- **No source for the date.** The row dates D08 "by the take that closed it" and marks it set-once. None of the set-once fields can give that date after the trims (`passLog` 60, `history` 200):
  - per-key `closedAt` dates when each key first closed, and needs only `PASS_DAYS` 2, not "≥ 2 sessions ≥ 3 days apart";
  - so the lick's close date, and whether the spacing held, cannot be rebuilt from synced state on a fresh device.
- **No function to read.** PM names no lick-status function either. PM only says the status "replaces" `lickStars` (licks.ts:601–610). So the row has nothing concrete to read.

**Fix.**
- **(a)** Replace §1.1's D08 clause with: "D08 counts a lick once its PM §5.1 status is `closed`, dated by its set-once **`lickClosedAt`**".
- **(b)** Add `lickClosedAt` to the set-once fields:
  - store it per (lick, instrument) in the synced `lickBook`, or on the lick's first-key `ItemState`;
  - set it in `applyTake` when PM's `lickStatus(l, inst, items)` (the replacement for `lickStars`, licks.ts:601) first returns `closed`;
  - merge it at the earliest date, like `closedAt`, with the same `min(a, b, qualifyingDate(merged))` rule;
  - backfill at B0 from the per-key `closedAt` dates when the spacing is provable, else `last`.
- **(c)** Point §1.2's licks row to `lickStatus` for D08. Keep `lickItemId` for F12, and keep `lickLadder` for D02's `fingers` rung.
- **(d)** Add a case to `badges-item-dates-second-device`: a lick closed in 3 keys on 2 sessions 4 days apart keeps its D08 date on a fresh device, and a lick clean in 3 keys on one day is not counted.
- **(e)** Relay to PM: name `lickStatus` in §5.1.

### 4. minor: a stale PM reference in DA §3.6

**Where:** DA §3.6, the "Measured against gaming" bullet.

**Problem.** It still says "PM v10's gate re-measures them under its own rules". DA is now pinned to PM v12, which owns the gate.

**Fix.** Write "PM v12 §3.3's gate".

### 5. minor: the scope of the coverage picks differs between §3.6 and Appendix D

**Where:** DA §3.6, Appendix D A3 item 5.

**Problem.**
- §3.6 says the first 5 picks are "its strengthen **and path-item** answers on that area", counted per area segment.
- A3 item 5 puts the picks in the **Strengthen** slot only, "of the session".

These give different answers on whether coverage displaces the path steps of item 4, and whether the 5 picks are per area or per session.

**Fix.** Pick one rule and state it in both places. Recommended: strengthen answers only (the path keeps its steps), 5 per under-covered area segment.

### 6. minor: the M9 leave-out readers, writers and the `voice` entry are not named

**Where:** DA §8 "Leave out", DA-LEAVE-1.

**Problem.** "Dropped at the build" does not say three things:
- **Path still reads the entries.** path.ts:932 (`eligible`), :1133 and :1314 (P15) still read `pathLeaveOut` through Path.tsx:170. Path would keep hiding a domain's steps, and both the concept line and the Ear segments' `nextForBlock` read Path's eligibility. The area would stay effectively left out, against M9. DA-LEAVE-1's "no effect" would catch this, but the text never names the reader.
- **Writers stay.** SettingsScreen.tsx:211–214, Intake.tsx:498–501 and `WaitingAsk`'s "Leave out" (App.tsx:4000) still write area entries.
- **The `voice` entry means "no singing" today.** path.ts:933 reads `s.sung && leaveOut.includes('voice')`. Dropping that entry silently turns sung items back on.

**Fix.** List the readers to change (path.ts:932, :1133, :1314; App.tsx:2984's `pathLeaveOut` part, keeping the course-scoping `INTAKE_AREAS` filter) and the writers to remove (the three controls above). Migrate a `voice` entry to `noSing: true` once, then clear `pathLeaveOut`. Add both to DA-LEAVE-1.

### 7. minor: the "PM M8" label collides with the owner's M8

**Where:** DA §0 row "PM M8", §3.6, rule 2a.

**Problem.** The rounds-only-in-Ear-sessions rule is PM's v11 review item M8 (PM §3.3 "(v11, M8)"). In ZOOMOUT-PLAN and PM §0.1a, M8 is the owner's decision "Teacher sets a level → placed start". The rule itself is right.

**Fix.** Write "PM v11 review M8 (§3.3 Offered)".

### 8. minor: pin freshness

**Where:** both headers.

**Problem.**
- TV v32 is cited as "working tree, after v31.1". It is committed as `f2ba6b37`.
- The working tree now holds SOCIAL v2.2 and LEVEL-TEST v2.6. Neither changes anything for DA.

**Fix.** Pin TV v32 `f2ba6b37`. SOCIAL v2.2's new A-SOC-B-1 (finding 11) is BADGES' next version's business.

### 9. minor: BADGES' D08 row cites a date it cannot reach without finding 3

**Where:** BADGES D08 row.

**Problem.** "Dated by the take that closed it" has no reader until finding 3's field exists.

**Fix.** After finding 3, write "dated by `lickClosedAt`".

### 10. minor: the §0.17 changelog omits the §1.1 and §1.2 lines that M3 touches

**Where:** BADGES §0.17, row Owner M3.

**Problem.** The "Where" column lists F09, D01, D08 and §1.4. The stale §1.1 and §1.2 lines (finding 3) are not listed, which is how they were missed.

**Fix.** Add §1.1 and §1.2 to the row when finding 3 is applied.

### 11. minor, for the next version (not a v13.3 defect): SOCIAL v2.2 A-SOC-B-1

**Where:** BADGES §5.9.

**Problem.** §5.9 matches SOCIAL v2.1: P and S02 pins are effort class. SOCIAL v2.2 (working tree, §9.3a) adds that **pinned firsts (every F id, F20 and F21 included) are effort class**. It is addressed to v13.4.

**Fix.** Apply A-SOC-B-1 in v13.4.

## Checked and correct (no finding)

**DA**
- **Measured take.** "Or a game result" is dropped (§3.1); a game-only session writes no minimum-session W and is never the first measured take.
- **Game steps.** They are "introduced", never `secured` or closed by play, done for the seal, never toward a level, and not served by the concept line. This matches PM §5.1 (§3.6 and its axis table).
- **Rounds.** They are planned only in Ear sessions, and Home's card starts an Ear session with the round first (PM §3.3 Offered).
- **SkillMap "Recommended next" and "For your level"** read `lag`, and `weakestSkill` / `recommendFor` leave the UI (PM §6.5, §8.13 G1-d).
- **Daily target.** Daily is written as `target: 7`, and readers accept unset, 0 and 7 as daily (TV §4.2).
- **`setDated`.** `setDated(key, value, course?)` writes for the active course only, and `dailyMinutesLog` is seeded per course (TV §4.2).
- **`stubSessions`** is cited from TV §4.2.
- **`weekStart`** is 0..6 with 0 = Sunday, in settings, `weekStartLog` and the cover row's `ws` (SOCIAL §9.4).
- **No LT amendment is needed:** §3.1 already excludes test takes.
- **Coverable axis** honours left-out modes and missing hardware (§3.1).
- **Cross-spec.** No other contradiction with PM v12, TV v32, LT, PL v3.6 or SOCIAL.

**BADGES**
- **A-LT-B-1.** D8, §2.4, B6 (d) / (d0) and A-PM-3 step 5 have the voice test write one `test` row (`technique-test`, `test-voice-c-<ts>`, `xp` 0) when it has takes, and none at 0 takes.
- **A-LT-B-2.** D18 and step 5 read `lastTestXpAt[course]` (class `'rebuilt'`). A complete test pays only with ≥ 1 take (Ear: ≥ 1 non-skipped answer), and B6 gains the past-100-rows and all-skipped cases. This matches LT §5.3, §7 and §14 and TV A-LT-TV-2.
- **SOCIAL v2.1 §9.3.**
  - The migration is `20270104000000_toneturn_badges.sql`, after S1 `20270103000000` (SOCIAL §6 order 5).
  - The `toneturn_friends()` block is gone, `since` comes from SOCIAL §3.1, and `FriendRow.since` stays.
  - m6, the TV cross-spec row and R4 are marked superseded or historical.
  - §6.5: the payload is `{id, tier}`, P posts are effort class and K summits are levels class.
  - §5.9: Pin to profile, up to 3 pins via `toneturn_set_pins`, `{b, t}` as SOCIAL §3.3's `toneturn_pins_ok`.
- **P3.** §4 is the only records surface, `RecordsCard` is deleted, and `longestStreak` retires. The SessionEnd volume chip is a session moment (PM §6.20, §6.24).
- **P04 per course.** `resultDays[d].c[course].ms ≥ 0.8 × minutesOn(course, d)` for some course, with the same fallback as TV §4.2 (`pace[course].minutes`, else `dailyMinutes`).
- **Session-run names.** `endRun` / `detachRun` replace `writeTally` / `clearExitState` / `ownExitRef`, as TV §4.2.1 has them.
- **F09 / D01 with `keys12` licks.** They are counted and dated by the latest `closedAt`, and the supply arithmetic is right (task item 3).
- **Pacing (task item 5).** It holds after the D08 and D01 changes (re-run above).
