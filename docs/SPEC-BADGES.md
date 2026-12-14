# Badges: 78 measured definitions, one shelf, one quiet moment (v14, 2026-12-14)

Doc status: canonical — badges (70 definitions), the records strip (the only personal-records surface) and the unlock moment; v13.3 applied the pending amendments of PM v12, SPEC-LEVEL-TEST, SPEC-SOCIAL and TV v32; v13.4–v13.7 fix its review rounds (v13.7 CLEAN, round 14) and add SOCIAL A-SOC-B-1; v13.8 is a minor pass; v13.9 applies the owner's 2026-12-01 streak rule; v14 adds the owner's 2026-12-14 badges (D09–D11, F22–F25), one evidence id = one event and the device-local card queue (§12) (2026-12-14)

**Status.** v14: **owner decision 2026-12-14** (O6): seven badges join existing families, D09 Combinations, D10 Rule Plus, D11 Expression Range, F22 New Expression (per axis), F23 Slow and Steady, F24 First Variant, F25 Swing Feel Study, read from the one combination record engine (VAR, VL, LBC), with a single clean take for I–III and firsts and VL mastery for Combinations IV, one event per evidence id (D22) and a device-local card queue (D21); the pacing model rerun keeps T1–T5 (§12.5); 2 owner questions with defaults (§12.10); §12, §0.24. v13.9: **owner decision 2026-12-01** (no review round needed): a level test and a practice-log entry keep the streak, so `streakDays` (P01, P02, P04's day set, F20, F21, Longest streak) counts every row but `reward`; the log pays no XP; §0.23. v13.8 was a minor pass on v13.7, which review round 14 found **CLEAN** (docs/REVIEW-BADGES-round14.md, minors 1–3: A-PM-3 step 4 and B12 key on `extra?.test`, line references, the header); nothing structural changed; §0.22. v13.7 was v13.6 plus review round 4's fixes (docs/REVIEW-DA-BADGES-round4.md finding 6 and minors 7–9: D08 stays on the 39 static licks, the test skip reads the take's flag, three wording slips); §0.21. v13.6 was v13.5 plus review round 3's fixes (docs/REVIEW-DA-BADGES-round3.md finding 5 and minors 4, 6, 7: the `lickClosedAt` stamp survives the lick screen's own copy, test takes skip it, the item→lick index); §0.20. v13.5 was v13.4 plus review round 2's fixes (docs/REVIEW-DA-BADGES-round2.md finding 3 and minor 10: `lickClosedAt` written in `recordDrillNow` and re-checked after `mergeItems`; the backfill caveat) and re-pins; §0.19. v13.4 was v13.3 plus the review fixes of docs/REVIEW-DA-BADGES-2026-11-30.md (finding 3 and minor 9–11: the closed-lick rule in §1.1 with a set-once `lickClosedAt`) and SOCIAL v2.2's A-SOC-B-1 (pinned firsts are effort class); §0.18. v13.3 was v13.2 plus the amendments other specs addressed to it (§0.17): SPEC-LEVEL-TEST v2.5 A-LT-B-1 / A-LT-B-2, SPEC-SOCIAL v2.1 §9.3, the owner's zoom-out decisions P3 and M3 (docs/ZOOMOUT-PLAN-2026-11-30.md) and TV's P04-per-course relay; nothing structural changed. v13.2 was v13.1 plus one owner decision (2026-11-30, D18: a finished level test pays a fixed 20 XP through an XP-only row, at most once per course in 30 days; §0.16). v13.1 was a minor-note pass on v13 (`e4f321ad`), which review round 13 found **CLEAN** (docs/REVIEW-BADGES-round13.md, minor notes 1–8; m3 is TV's and is relayed). Nothing structural changed. v13 answered review round 12 (docs/REVIEW-BADGES-round12.md: NOT CLEAN, blockers R1 (S02 credited the rating placement) and R2 (the `bound` retry could not land), minor notes 1–9), taking the reviewer's fixes, and adopts SPEC-TEACHER-VIEW v22's streak and session-tally rules by pointer. **SPEC-TEACHER-VIEW §4.2 / §4.2.1 (v22, `bb881841`) stays the canonical home of the shared data-layer mechanisms**; this spec gives one-line pointers plus what badges add, and A-PM-3 holds only its badge-specific steps, to which PM points. Changelogs §0.3 (v1 → v2) to §0.15 (v13 → v13.1), in order. Spec only. The coordinator committed v2 `62eb9477`, v3 `ce6091ba`, v4 `273d3a15`, v5 `0a20bc12`, v6 `dc23656c`, v7 `605a3f6a`, v8 `fffaf990`, v9 `3d162874`, v10 `af1d0ba8`, v11 `7c5af77e` and v12 `f05ed7ab`; v13 is `e4f321ad`; v13.1 to v13.7 are committed, v13.7 in `c0618d37`; v13.8 is in the working tree.

**Verified against HEAD `c2484f1f`** (branch `redesign-v2`, v13.8; v13 is `e4f321ad`). Since `1c82cbd4`, `src/` and `supabase/` changed only in two league-name migrations: `715edc74` (`20261221000000_toneturn_league_names`, with tests/boardNames.test.ts) and `d0590c4a` (`20261230000000_toneturn_league_unknown_age`). **Both change display names only** (the name expressions in `toneturn_league` and the friends boards); no tier, cohort or other value S02 or any badge reads moves.
- Since `bbe70eec`, `src/` and `supabase/` changed only in `1c82cbd4` (0.150.3: the paged results download and `DRILL_PREFIX.keys = !/^(g|b|d|v)-/`, both now committed) and the live `lesson_id` migration `20261220000000_toneturn_lesson_id_prefixes.sql` (the CHECK accepts `tech:` / `log:` prefixes). After `1c82cbd4`, only the two league-name migrations above touch `supabase/`; the rest is docs.
- HEAD holds the paged results download (src/cloud/cloud.ts `syncProgress`, `RESULT_PAGE` 500, committed in `1c82cbd4`), which this spec relies on. **It pages by offset** (`.order('completed_at').order('session_id').range(from, from + 499)`, cloud.ts:136), and that is accepted: a row inserted behind the cursor during one sync makes the boundary row arrive twice, which `mergeResults` dedupes by `sessionId` (storage/sync.ts:6–14), and the inserted row itself arrives at the next sync. A server delete during paging can skip one row until the next sync. Neither does lasting harm. (v5–v7 asked for keyset paging; withdrawn.)
- **Cross-spec basis:**
  - **v13.8 pins:** SPEC-PROGRESS-MODEL v12.2 (`66670523`; it does not yet name `lickStatus`: the §0.18 relay stays open), SPEC-TEACHER-VIEW v32.3 (`6c57558e`; §4.2 canonical), SPEC-LEVEL-TEST v2.10 (working tree; v2.9 is `7d5a961b`) and SPEC-PLACEMENT v3.10 (`7d5a961b`), SPEC-SOCIAL v2.6 (working tree; v2.5 is `7d5a961b`; it owns every social server function, `toneturn_friends()` included; K badges are levels class for posts and pins) and SPEC-DAILY-ALLOCATION v16.4 (`c0618d37`). The older pins below are history;
  - **SPEC-TEACHER-VIEW v22** (`bb881841`): the canonical home of the shared mechanisms listed below (§4.2; the session tally in §4.2.1). v22 makes a weekly-target entry effective **from its own day** (`targetOn(day)`), **seeds** the log on the first change, takes the global target from **the last explicitly set pace** with logs **merged as a union** by `from`, dates P04's minutes (`dailyMinutesLog`, `minutesOn(day)`), moves the **free-freeze refill** to the locale `weekStart`, gives social readers the device-**reported `streak`**, and adds `TOOL_ROUTES` and `ownExitRef` to the session tally. **TV v23 (`2a5af9bd`)** adds the dated week start (`weekStartLog`, effective from the next week, read through `weekStartOn(day)`), log unions in `mergeCloudSettings`, and the per-device reported streak; this spec's streak calls use `{ targetOn, weekStartOn }`;
  - **SPEC-PROGRESS-MODEL v8** (`58ef7831`): its §3A.8 **points to** this spec's A-PM-3 (badge-specific steps) and to TV §4.2 for steps 0, 0b, 5 and 6, instead of copying them;
  - DA v11 (`fcb4dde9`, which pins BADGES v7; its "Measured take" is compatible; v12 in progress points to TV v22 for the dated target): the pace sets `streakWeekly`, which TV v23 logs per day in `streakWeeklyLog` (§1.1 answers DA's rest-week question). Its `practiceDays` is a setting (days per week), not the function `streakDays` replaces.
- **Shared mechanisms are normative in SPEC-TEACHER-VIEW §4.2** (main session, 2026-11-30), and this spec only points to them:
  - the session run: `activeRun` / `pendingResult` / `endRun()` / `detachRun()` (the own-exit primitive; v13.3 replaces v13.2's `writeTally()` / `clearExitState()` / `ownExitRef` names), the `onHashRoute` hash-resolution and route-left rule, `TAKE_ROUTES`, `TOOL_ROUTES` (a detour to a tool writes nothing) and `tallyLesson` (TV §4.2.1);
  - the `xp-carry` companion rows with `xpc-` session ids, split past 1,000 XP (TV §0.5, §4.2 3c);
  - test ids, `testOf` / `toneturn_test_of`, `testSessionId`, `onTestEnd` and `testsDone` (TV §4.2 A-PM-3 step 5);
  - the `test` kind, `applyResult` on a test row, test time (TV §4.2 steps 0, 0b, 6);
  - `mergeSynced` and `PROGRESS_FIELD_CLASS` (TV §4.2, the update operations);
  - the keep-until-confirmed `history` trim (`confirmedIds`, at most 500 unconfirmed rows, `history` ≤ 600; TV §4.2);
  - `streakDays(p)` and its `streakState(…, { targetOn, weekStartOn })` call: the day-effective, seeded, union-merged weekly-target log, `minutesOn(course, day)`, the dated locale week start (`weekStartLog`, `weekStartOn(day)`, effective from the next week; it governs the weekly-target weeks, the free-freeze refill and the weekly badges) and the reported `streak` (TV §4.2's `streakDays` block). It is **not** TV's teacher "Practice day", which is a different set (it excludes lone game rows).
  **PM points to A-PM-3's badge-specific steps (1–4b, 7, 8, 8b, 9).**

**Basis.**
- **docs/ANALYSIS-BADGES.md ("AB").** The owner approved all four recommendations on 2026-11-29:
  1. replace the generated badges with the 70 definitions, keeping the curated guitar / bass / voice specials;
  2. no badge XP;
  3. firsts hidden, milestones in "Next up" only once started;
  4. persistence by steady weeks and hours; streak badges 7 · 30 · 100 · 365 days; a hidden "Back at it".
- **PM v5** (v4's content, which v5 keeps), used for:
  - D5 (a Level 0 rise gives no moment and no XP; "SPEC-BADGES v2 shows its per-area 'First steps' badge as a badge card");
  - §2.5 `levelLabel()` / `LEVEL_WORDS`, §2.7 `axisLabel()` / `<AxisName>`, §2.8 `LevelUp` (ids `<course>:<area>:<to>`);
  - §3A.1 phase E0 (freshness, `RatingEvent.ch`, `channelSeen`, `time-fresh`, row 4 `READ_FAMILIES` ∪ `d-notation` / `d-indep` staff items);
  - §8.1 (`techniqueOf` deleted with rankBadges.ts);
  - §6.11 the moment (a shared host, "one card per session");
  - §6.12 (defers to this spec);
  - §9 G-rules; `tests/guards/ast.ts` is PM phase 0's helper, which this spec's guards depend on.
- **TV v15**, used for:
  - §4.2's kind table (`resultKind`, the SQL twin `toneturn_result_kind`, `ledgerKindOf`);
  - the three progress operations (`updateProgress`, `mergeSynced`, `replaceProgress`) that replace `saveProgress`.
- **Owner principles (memory):**
  - mature, serious design with no emoji;
  - the Paper icon language;
  - readable contrast;
  - no discouraging zeros;
  - no bar shown full below the top;
  - only measured practice counts;
  - the novelty rule (AUDIT-FRESH-ITEMS R1–R5, built by PM E0);
  - everything connects;
  - no change notices or toasts (no users yet).

**Visual reference.** docs/prototypes/progress-model.html:
- slide 6 (`.lu`, `slideLevelUp` :571) for the card;
- slide 2 for "Next up" rows.

**Tokens.**
- src/studio.css: `--card`, `--st-tonal`, `--st-tonal-ink`, `--ink-dim`, `--radius`, `--shadow-s`, `--st-card-title`, `--st-body`, `--st-caption`;
- src/v2.css: `--lemon`, `--purple`, `--teal`, `--tangerine`, `--lilac`, `--sky`, `--pink`.

**Sections.**
- §0 Decisions
- §1 Catalogue
- §2 Engine
- §3 Retirement and guards
- §4 Records
- §5 Shelf
- §6 Unlock moment
- §7 Pacing
- §8 Fix list
- §9 Build phases
- §10 Amendments to PM v4 (A-PM-3 is the canonical test-take definition, also for TV)
- §11 Owner questions

---

## 0. Decisions

### 0.1 Owner decisions (2026-11-29, binding)

| # | Decision | Where |
|---|---|---|
| O1 | 70 definitions replace the generated badges; the curated guitar, bass and voice specials stay | §1, §3 |
| O2 | Badges pay no XP | §2.1 |
| O3 | Firsts hidden until earned; a milestone appears in "Next up" once started; Levels are previewed in the area rows | §1, §5 |
| O4 | Persistence: steady weeks and hours first; streak 7 · 30 · 100 · 365; a hidden "Back at it" | §1.3 P, F21 |
| O6 | **Badges of 2026-12-14** (owner): Combinations I–IV, Rule plus I–III, Expression range (3 · 5 · 8 · 10 axes, set by the owner over B11's 0.6 rule) with a quiet first per axis, and the firsts ♩40 steady, first variant, swing feel on a classical piece; no XP, I–IV pips, no zeros, firsts hidden, one quiet moment a session | §12 |
| O5 | **"New skills" badges** (owner's request, AB §0; AB §4 L family row 1, "an area's First steps (the 'new skill' moment)") | §1.3 L01 |

### 0.2 Decisions this spec makes (UI and measurement; memory: ui-judgment)

| # | Decision | Why |
|---|---|---|
| D1 | **One log per device, keyed per tier.** `progress.badges: Record<string, string>` keys look like `<def>[:<instance>]#<tier>` (singles carry no `#`), mapped to the ISO **evidence** date. **The log does not sync**: nothing uploads it, and a rebuild has none (sync.ts:61 merges local with an empty rebuilt log). Each device derives it from synced data (D17), and every tier's date is its **crossing date**, computed from that data (§2.1), so two devices hold the same keys with the same dates (within the accepted edges: a late upload or a removed friend moving a date, §2.1, and the unconfirmed-row loss above TV's cap). `mergeBadgeLog` (badges.ts:1272) stays a pure union with the earliest date, for the rebuild. Keys outside the catalogue are ignored at read. Retired keys are cleaned once, at migration | Idempotent and device-independent (R4, round 3) |
| D2 | **Earned = shown.** A badge is on the shelf the moment it is earned, with its true evidence date. **Only the moment is paced:** at most one card per session, and **a card only for a badge whose evidence happened in this session on this device** (§2.2). The rest go to the SessionEnd line and a "new" dot | Badges are information (AB §3). Withholding them is dishonest and engagement-contingent (R2); a card for another device's practice would misdate it (R4, round 3) |
| D3 | **Retired ids are dropped. An old key maps to a new one only where the old rule implies the new rule** (§2.7) | No users. The mappings are honest (R6) |
| D4 | **Fine pitch and steady note get written records** (B0): fine pitch as the guess-corrected `progress.finePitch` (v3), steady note as `counts.steadySec` | The data is on the result / the vocal take |
| D5 | Resolved from the code: the chorus bar 0.9 (statusLadder.ts:140); walking lines `b-walk` / `b-up-walk` / `g-bass:walking`; the My song marker `my-song-<course>` + a new `lessons[id].share` | v1 §1.2, confirmed by the review |
| D6 | **A "First steps" badge per area** (L01), on the area's Level 0 `LevelUp`. Hidden; no level-up moment, no XP (PM D5); it gets a badge card when it is the session's chosen card | Restores O5 (R1) |
| D7 | Per-game stages (G02) live on game pages only: not on the shelf, no card, no feed, not in pacing | AB §4 G |
| D8 | **A level test is a `test` result kind, client and server.** Its takes are flagged per take and reach:<br>• no ladder field;<br>• no `App.take()` booking (take count, session tally, band time, plan credit, measured time);<br>• no visible event reader (all go through `practiceEvents()`);<br>• no practice day, client or server (it **does** make a streak day, owner 2026-12-01);<br>• no measured minutes.<br>• no stats, XP, review or snapshot from its row (`applyResult` step 0b; only its day reaches `stats.days` and the streak).<br>The instrument test ends in exactly one `technique-test` row, written at its end by `onTestEnd`. The Ear test ends in one `placement` row that still seeds ratings and unlocks, with `xp` 0 and no `durationMs`. The voice test writes **one `test` row when it has takes** (SPEC-LEVEL-TEST §7: `testResult('voice', takes, clean, true)` at VoiceLevelTest's `onDone`, only with `takes` ≥ 1; A-LT-B-1), and none at 0 takes. Every event of a test is flagged, row events by their row's kind. The test-kind mechanics (A-PM-3 steps 0, 0b, 5, 6) are normative in SPEC-TEACHER-VIEW §4.2; this spec's A-PM-3 holds the badge-specific steps 1–4b, 7, 8, 8b and 9, which PM points to (phase E0) | R1 (rounds 2–3). It is a bug today, beyond badges |
| D9 | Plain names: ≤ 3 words and ≤ 22 characters. Composed names (L01–L04) use only `<AxisName>`, `levelLabel()` and `LEVEL_WORDS` | PM G3 / G6 / G7 |
| D10 | No metals, no "Master". A tier is shown as I · II · III · IV pips, never by colour alone | PM D4 |
| D11 | **The pacing unit is an event.** All badges earned in one evaluation from one `LevelUp` (a jump), or several tiers of one definition at once, count as 1. **AB's bands are applied to non-Level events.** Level events (L01–L03) are reported beside them, not inside them (§7.1) | Levels are 1:1 with measured progress (PM §2). Each level and each First steps is an owner-requested badge. The learner-visible cadence is held by D2's one card per session |
| D12 | **S02 League is accepted as an effort badge**, like the P family. B3 allows its XP-derived source by name | R8 |
| D13 | **Every tier is reachable.** Every tiered definition declares a **value type** and a `supply()`.<br>• A **`count`** def has every tier ≤ 0.6 × supply on each course it is offered on; tiers above that are dropped there.<br>• An **`ordinal`** def (a level, stage, ratio or measured quantity) has its top tier ≤ the maximum reachable value.<br>**The one `'unbounded'` list** (stated here, in §1.3 and in B11, identically) holds `count` defs only: P01–P05 (days and time), S01, S03, S04, S05 (social), E06 (weekly), D04 (own phrases), R03 (own pieces), E01 on Ear (cold trials), B01 on Ear (cold trials), E02 on keys (the daily seeded piano dose). B11 fails on anything else. **v14:** D11 Expression Range is the one owner-set exception, checked by strict reachability (§12.7) | R4 (round 1), R2 (rounds 2–3) |
| D14 | **"By heart" is measured.** R03 counts a whole piece played clean from memory in a measured run. The hand-ticked memo checklist (practiceMethod.ts:259–272, device-local `tt.tuneMemo.v1`) never counts; it stays a study aid. D02 drops its piece rung. The count stays 70 | R3 (round 2) |
| D15 | **The card names up to two more of the session's badges** ("Also: …"). F04 and F05 (the owner's examples) rank with L01, ahead of the rest of F | R5 (round 2) |
| D19 | **Accepted losses, no recovery** (main session, round 6; no users): a drill run ended by a crash, close or reload writes no row (its XP stays in `openTakeXp`), and an instrument level test interrupted by a reload or close writes no row (the course keeps offering it). **Normative in SPEC-TEACHER-VIEW §4.2**: the session run (TV §4.2.1: `endRun()` and `detachRun()`, keyed on the route left, with `onHashRoute`'s hash resolution and `TOOL_ROUTES` detours; `detachRun()` is the own-exit primitive) writes and clears every in-app practice exit, and the unmount `onTestEnd` (step 5) every in-app test exit. Badges add: the streak and the P badges still agree after a lost run, because both read `streakDays`, whose `stats.days` marks the takes set | Simplicity. v5–v6's recovery machinery (tally, Web Locks, `pagehide`, bfcache) cost more than it bought once `streakDays` made the two streaks one |
| D16 | **Writes go through TV v15's operations:** the badge log is written by `updateProgress(f)`, never by a read-then-put. B0's writers live inside store functions that TV moves to `updateProgress` | m6 (round 2) |
| D17 | **Badges read only data that syncs.** The badge context reads:<br>• **result rows**: all of them, through the **paged download** (`syncProgress`, cloud.ts, `RESULT_PAGE` 500), so the rebuild sees every server row;<br>• fields `applyResult` derives from rows (`resultDays`, `resultAreas`, `firstRow`, `finePitch`, `lessons`), complete over every row the server holds or the device still keeps (rows are kept until confirmed: SPEC-TEACHER-VIEW §4.2, TV v20; §1.1);<br>• **streak days** from `streakDays` (normative in SPEC-TEACHER-VIEW §4.2), which the visible streak also calls, so the two never disagree. Its device-dependent inputs are stated in §1.1, not hidden;<br>• drill items (drillSync, drillMerge.ts; at most 5,000 rows per player);<br>• synced settings (`courseStart`, `improvBest`, `lickBook`, `pathFacts`, `purchases`, `dailyMinutes`, `assignDone`, `classLessons`);<br>• the friends list with each friendship's date (`toneturn_friends()` `since`, §2.3 migration);<br>• **`badgeFacts`**, a new table of its own (`toneturn_badge_facts`, merged per key on the server, §2.3), for the measured facts that today live only on one device; select-only for its owner, written only through its RPC.<br>`statsDays`, `counts`, `sessions`, `vocal`, `gameTiers`, `pitchMemory` and a row's local `course` are never read directly (§2.3) | R4 (round 3), R1 / R2 / R5 (round 4) |
| D18 | **A finished level test pays a fixed 20 XP, at most once per course in any 30 days** (owner, 2026-11-30, replacing "a level test pays no XP"). The amount never depends on the number of answers or takes.<br>• **The award is its own XP-only row**, never the test row: lesson **`test-xp`** (added to `XP_ONLY_IDS`, engine/xpOnly.ts:7, so TV's `reward` kind matches it, as `xp-carry`), session **`testxp-<course>-<yyyymmdd>`** (the local day the test finished; it never matches `testOf` or `techOf`), `xp` 20, `total` 1 (inside the server's `xp ≤ 20 × total`), no `items`, no `durationMs`.<br>• **Only a complete test with ≥ 1 take pays** (Ear: ≥ 1 non-skipped answer; A-LT-B-2): an instrument test whose `onTestEnd` has `complete` (A-PM-3 step 5), a finished Find my level, and a VoiceLevelTest that reached its `onDone`. An abandoned (`a`) test, a test with 0 takes and an Ear test with every answer skipped pay nothing.<br>• **The 30-day window is read from `lastTestXpAt[course]`** (an ISO `completedAt` that `applyResult` derives from the synced `test-xp` rows, class `'rebuilt'`, beside `testsAt[course]` for `test` rows; SPEC-LEVEL-TEST §5.3, TV A-LT-TV-2): the writer pays only when it is absent or ≥ 30 days old. It survives the 100-row `history` trim. The deterministic id still makes a same-day retry or a second device on the same day idempotent (the server's unique `(user_id, session_id)`); two devices finishing tests on different days inside one window before either syncs can both pay, an accepted edge (no users).<br>• **Still not practice:** the test row stays `xp` 0 and kind `test`; the award row is kind `reward`, so neither gives a practice day, measured minutes, a session or a non-streak badge (`practiceResults`, `resultDays`, `resultAreas` and `firstRow` exclude both; `streakDays` excludes `reward`, D20). **Owner 2026-12-01:** the `test` row itself makes a streak day (TV §4.2); the award row never does. League `week_xp` counts the 20 XP | A test places; a small fixed reward for finishing one, capped so it cannot be farmed. Recorded as an owner decision |
| D20 | **The companion reward row is not practice.** Normative in SPEC-TEACHER-VIEW §0.5 and §4.2 3c: XP over a row's cap goes into companion rows with lesson id **`xp-carry`** (in `XP_ONLY_IDS`, so TV's `reward` kind matches it) and session ids **`xpc-<main sessionId>-<i>`**; an excess over 1,000 XP is **split into several `xp-carry` rows** (`i` = 0, 1, …), each within the row cap, with **no `items` and no `durationMs`**. Badges add: `reward` is excluded from `practiceResults`, `resultDays`, `streakDays`, `resultAreas` and `firstRow` (§1.1), so P03, P04, P05 and F01 never count it. **B10's** fixture list holds a companion row | Keeps XP totals equal on every device without inventing practice |
| D21 | **A device-local card queue** (§12.6): the session's leftover local candidates wait (cap 3, 14 days) for a later session with no card of its own; the shelf never waits | Owner 2026-12-14: one quiet unlock a session, nothing lost; fresh evidence still wins |
| D22 | **One evidence id, one event** (§12.5): badges crossed by the same take, row or fact are one pacing event and one card | Extends D11; without it T3 reached 8 (§12.5) |
| D23 | **A single clean (conjunctive) take for Combinations I–III, Rule Plus and every first; VL §5.4 mastery for Combinations IV** (§12.2) | Mastery already means ratio ≈ 1, which is IV; one record, no new counter |

### 0.3 Changelog v1 → v2 (review round 1)

| Item | Fix | Where |
|---|---|---|
| R1 new skill | L01 "First steps" per area restored; v1's "Every Area Open" removed; the card follows PM v3 D5 / §6.12 | §0.1 O5, D6, §1.3 L01, §6 |
| R2 release queue | Removed (queue, reserve, `badgeShown`, `releaseArrivals`). Earned = shown with the true date. Pacing is on the card. Recent, Next up and the pips read one log. Two devices: a card only for keys earned on this device in this session | D2, §2.1–§2.2, §5, §6 |
| R3 test takes | A per-take flag `TakeOpts.test` / `RatingEvent.test`. Ladder state is untouched, only `ItemState.test` is written; events, days, ledger and XP skip it. Moved into PM phase E0 (A-PM-3, buildable, file:line). B6(b) fixed: no F01 from a test | D8, §2.4, §10, §3.5 B6 / B12 |
| R4 pacing evidence | New model on real supply (fresh / sight shapes per course), Levels and First steps included, a placed persona, the spec's course lists. Reported as assumptions only. Per-course tiers from supply; B11 reachability guard; AB bands kept and applied to non-Level events with the rationale (D11) | §1.3, §7 |
| R5 voice sight | Voice removed from F06 / E02 until vocal takes carry a fresh flag | §1.3 |
| R6 migration | Map only where the old rule implies the new. `even-*` and `lick-10` dropped. A new counter `counts.evenCvTarget` replaces the stale `evenCv` min | §2.7, D5 row |
| R7 sync | Pure union; filter at read; one-time cleanup. `statsDays.am` merge is explicit (max per day, the loss documented) | D1, §1.3 P03, §2.1 |
| R8 guards | B2 applies to template text only (names in `data-name`), and L03 / F19 facts are reworded. B3 is enforced through a ctx-only API and a static import check; S02 is accepted by name (D12). B11 and B12 added | §3.5 |
| m1 F12 | via `lickItemId` (licks.ts:519), so line licks count | §1.3 |
| m2 F04 | piano families = `catalog()` ids (generate.ts), not hands alone (drum items are `RL`) | §1.3 |
| m3 F17 | the drum kind is `<level>:<name>`; d-prog in, d-song out | §1.3 |
| m4 T02 | the record must be ≥ 14 days after the first clean take, so it no longer repeats F03 | §1.3 |
| m5 C01 | steps at near / closed (PM §5.1); `pathFacts.tests` excluded | §1.3 |
| m6 E02 / E04 | E02 not offered on Ear; E04 becomes a precision badge (cents) with a day floor | §1.3 |
| m7 P03 | test and placement time leave the ledger's measured kinds (A-PM-3 step 5) | §10 |
| m8 cleanView | stated: it suppresses cards and the SessionEnd line, not the shelf | §6.2 |
| m9 release budget | moot (no queue) | — |
| m10 inventory | Menu.tsx:96, CommandPalette.tsx:33, practiceTime.ts:45, paper/art-core.ts:238, Compare.tsx:11, paper/art-badge.ts added | §3.3 |
| m11 K count | 11 instances | §1.3 K |
| m12 contrast | lemon, teal and sky sheets carry ink glyphs | §5.7 |
| m13 card title | 30 px, as slide 6 | §6.3 |
| m14 id format | A-PM-6 replaces PM's placeholder ids | §10 |
| m15 BadgeTone | A-PM-1 checked against PM v3 §6.12 point 4 | §10 |

### 0.4 Changelog v2 → v3 (review round 2)

| Item | Fix | Where |
|---|---|---|
| R1 test takes | A **`test` result kind** (client `resultKind` and SQL twin), matched before `technique` / `ear`. `App.take()` books nothing for a test take. The test ends in exactly one `technique-test` / `placement` row, hub-launched tests included. `practiceDays`, `addSessionStats`, `sessionsSince`, `markPracticeDay`, F01, B01 and the server streak skip kind `test`. `bookDrillTake` and the `xpCounted` tail book ledger kind `test`. One helper, **`practiceEvents(p)`**, plus guard G-EV against raw `ratingEvents` reads; every raw reader found on HEAD is listed and assigned. A-PM-3 rewritten as the canonical cross-spec text (PM E0; TV adopts) | D8, §2.4, §10 A-PM-3, §3.5 B6 / B12 / B13 |
| R2 supplies | `supply()` for C01, C02, C03 (voice reads the voice course's own topic steps) and B01, from real path counts per course. Per-course tiers ≤ 0.6 × supply. B01 tiers bounded by the fresh-only areas' supply (guitar and bass work, voice off until a voice sight source exists). B11 is strict, with a named `'unbounded'` list | D13, §1.2, §1.3, §3.5 B11 |
| R3 by heart | R03 = a clean whole-piece run from memory in the piece coach, measured. B0 adds a "From memory" run to the coach (score hidden), written to synced `progress.pieceMemory`. R03 is off the shelf until it lands. D02 drops `pieceLadder`. Count stays 70 | D14, §1.3 R03 / D02, §9 |
| R4 targets | T3 counts non-Level, non-F events (firsts are front-loaded by design; beyond the card they go to the shelf only). T4 applies to the non-placed personas. The "raise F08 / T02" lever is deleted. Only the acceptable misses are handed to B2 | §7 |
| R5 card | names up to 2 more ("Also: Hands together · Time · First steps"); F04 / F05 rank with L01 | D15, §6.2 |
| R6 precision | E04 = the best 7-day median of Pitch Memory error. E05 = a Wilson 95 % lower bound ≥ 0.75 over ≥ 20 trials on ≥ 2 days at a level | §1.3 E04 / E05 |
| m1 | `last`, `activeMs` added to A-PM-3's unchanged fields and B12; `test` merged in drillMerge.ts | §10, §3.5 |
| m2 | selection (`unseenIn` channelPlan.ts:263, piano dose :295) reads `channelSeen` / `test`, not `takes` | §10 A-PM-3 step 7 |
| m3 | V01 cumulative; migration re-derives it | §1.3 V01, §2.7 |
| m4 | D05 is earned anew (no seed): `history.cv` is not proven to be the same measure as `m.cv` | §1.3 D05, §2.7 |
| m5 | `techniqueOf` goes, as PM v4 §8.1 says; the badge views parse `ItemState` themselves | §3.1, A-PM-8 |
| m6 | `updateProgress` (D16) | §2.6 |
| m7 | TV drift noted for TV's next round (A-PM-3 has the full id list) | §10 |
| m8 | `achievements` route sites App.tsx:321, :343, :569; Arcade.tsx:108; Menu.tsx:17 | §3.3 |
| m9 | `tiersCleared` is gameTiers.ts:1296 and takes a `DynName` | §1.3 G01 |
| m10 | F11 / E03 are global (tx items carry no course) | §1.3 |
| m11 | L03 starts at n ≥ 1 | §1.3 |
| m12 | T03's above-target source stated (coach `over` mode) | §1.3 |
| m13 | P03 backfill from the 400-day ledger at migration | §2.7 |
| m14 | B3: the Proxy covers `instances`, `remains` and `supply` and runs over the B2 fixtures; the views' construction is tested apart; the `tests/guards/ast.ts` dependency is stated | §3.5 |
| m15 | the status line is corrected | header |
| m16 | the model file is to move into the repo at `scripts/badge-pacing-model.mjs` as a B2 deliverable (copying it now would touch the repo outside this spec) | §7.3 |
| m17 | PM v4 still lacks A-PM-1…8; listed as a precondition of E0 | §10 |
| m18 | F17 leaves out `d-brush` / `d-oddtempo` on purpose | §1.3 |

### 0.5 Changelog v3 → v4 (review round 3)

| Item | Fix | Where |
|---|---|---|
| R1 test rows | A-PM-3 rewritten as the complete canonical text, a superset of TV v12's client list. New in it:<br>• step 0b: `applyResult` on a `test` row keeps `history`, `lessons`, `applied`, and for `placement` the rating seeds and unlocks. It skips `statsAfterResult`, `addSessionStats`, XP, `bumpStreak`, `scheduleReview`, `snapshot`, `resultDays` and `finePitch`. Every row event gets `test`, derived from the row's kind, so a rebuild keeps it;<br>• step 5: the writers named. Instrument: `testResult` via `onTestEnd`, `total` ≤ 50, no row at 0 takes. Ear: the Lesson path, with `xp` 0 and no `durationMs`. Voice: no row;<br>• step 4b: the five-answer mark (App.tsx:4283) is skipped for placement;<br>• step 6: `resultMinutes` returns null for `test`; every level-test screen books clock kind `test`;<br>• step 8b: `practiceResults()` plus guard G-RES (B14), with the HEAD `history` readers listed and assigned.<br>B6 gains (d) voice and (e) Ear placement with a rebuild | D8, §2.4, §3.5, §10 |
| R2 B11 | Each tiered def has a value type, `count` or `ordinal` (§1.4). Corrected supplies:<br>• TX 9 (E03 ordinal, tiers kept);<br>• L06 6 courses (tiers 2 · 3);<br>• T01 on drums 708 (tiers 25 · 100 · 250);<br>• D02 = all technique levels + `LICKS`;<br>• V01 / D06 / G01 / S02 ordinal maxima.<br>One `'unbounded'` list, identical in D13, §1.4 and B11, with E01-Ear, B01-Ear and E02-keys added | D13, §1.3, §1.4, B11 |
| R3 hub test | `onTestEnd` from Drills (`onDone`, header back; both modes). `bookDrillTake(…, test)` does not add to `run`. B6 (b2) = a test, then 3 practice takes, then `onBack` | A-PM-3 steps 4–5, B6, B12 |
| R4 sync | Badges read only synced data (D17). The log is per device and not synced (D1). A card only for local evidence in this session (§2.2, `origin`). P01 / P02 / P04 / F20 / F21 read **badge days** and P03 reads **`resultDays`**, both derived from server rows. P04 = days at the daily plan. A new synced `badgeFacts` carries the device-local measured facts. `firstClean` merges earliest. Records drop the two device-local rows | D1, D2, D17, §1.1, §1.3, §2.2–§2.3, §4 |
| m1 | status and basis lines (v4; PM v5; TV v12, `test` kind since v11) | header |
| m2, m3 | the model's repo location stated; its stale header and T3 label named for the next script edit | §7.3 |
| m4 | T3 tolerance ≤ 7 for dedicated and daily | §7.2, §7.3 |
| m5 | placed T4: report mode with the narrow rule; the empty voice / Ear / bass / drums weeks stated | §7.1 |
| m6 | fine-pitch fixture 19/20 (0.764) passes, 18/20 (0.699) fails | §9 B0 |
| m7 | `targetBpm` and the `passLog` conversion unchanged; test-only items count for no "started" reader | B12, A-PM-3 step 1 |
| m8 | B13 allow-list adds sync.ts:39–50 and the `?.length` dependency reads | B13 |
| m9 | voice level test: no row, clock kind `test`, fixture (d). *Superseded in v13.3: one `test` row when it has takes (A-LT-B-1)* | A-PM-3 steps 5–6, B6 |
| m10 | P order P02, P03, P01, P04, P05 | §5.3, §2.5, §6.2 |
| m11 | one combined "Also" line: level-ups first, then badges, at most 2 names | §6.2 |
| m12 | `total` clamped to 50; no row at 0 takes | A-PM-3 step 5 |
| m13 | F04 / F05 ahead of L01 | §6.2 |
| m14 | an evidence `at` for every def; no "now" fallback | §2.3, B3 |
| m15 | the §1.2 / §1.4 D02 supply corrected | §1.3, §1.4 |
| m16 | placement XP 0 recorded as D18 | D18 |
| m17 | B6 fixtures (a)–(e) | B6 |
| m18 | E03 "9 levels"; `UNIT_LEN` :281, `unitLenOf` :282 | §1.2, §1.3 |

### 0.6 Changelog v4 → v5 (review round 4, the abandoned-test ruling, TV round 14)

| Item | Fix | Where |
|---|---|---|
| R1 row download | Relies on the coordinator's paged `syncProgress` (`RESULT_PAGE` 500, a `.range()` loop). `resultDays` is built from every server row. B10 fixture: 1,200 server rows on a fresh device. Cap-assuming wording removed | header, D17, §1.1, P03, B10 |
| R2 P05, test takes | A-PM-3 step 4: a test take skips `statsAfterEvents` and `snapshot`, so challenges, `statsHours`, records, peaks and snapshots never move. P05 reads synced per-day area answers: `badgeFacts` `area:<day>:<area>:<device>`, summed over devices | §1.3 P05, §1.4, §2.3, §10 |
| R3 evidence | `drillDirty` replaced by `badgeEvidence`, a session-scoped device-local set that only local writers append to. Every merge path (`mergeSynced`, drill merge, facts pull, settings pull) runs `origin: 'sync'`. B10 fixture: a drill merge during a session cards nothing | §2.2, B10 |
| R4 runs without an exit | A-PM-3 step 10: the run's tally persists per device and the pending row is written on `pagehide` / `visibilitychange` and at the next start, idempotent by `sessionId`. Badge days = the streak's own synced days (`toneturn_practised_on`), so P01–P04 agree with the visible streak. Reload fixture. *Historical (superseded by R2; v13.3: `toneturn_practised_on` is a server function owned by SPEC-SOCIAL v2.1 §3.5, and BADGES reads none of it)* | §1.1, P01–P04, §10 |
| R5 `badgeFacts` | Moved to its own table, `toneturn_badge_facts`, merged per key on the server by one RPC (`max` / `min` / `first`; a tie keeps the earliest `at`). The simpler option: settings are pushed whole, so a settings-merge would need two server changes | §2.3, D17 |
| Abandoned tests (ruling) and TV round 14 | One row with `complete: false` at ≥ 1 take; 0 takes, no row. The session id `test-<course>-<c\|a>-<ts>` carries course and completeness through sync, read by one parser on client and server. `levelTested` reads only the id. The Ear test's writer is named (`testSessionId('ear', true)`). Second-device fixtures | A-PM-3 step 5, 9b |
| m1 | `progress.history` readers App.tsx:2984, :2989, :3808 and Friends.tsx:334 classified | step 8b |
| m2 | a row's course derived by `rowCourse` (the id for test rows), never the local field; F01 uses it | §1.1, F01 |
| m3 | the abandoned-test ruling | step 5 |
| m4 | `resultDays` day key = local day of `completedAt`, zone edge stated | §1.1 |
| m5 | B11 for lower-is-better and uncapped ordinals (numbers from `supply()`) | §1.4, B11 |
| m6 | the path table labels buildPath `total`, with the eligible counts | §1.2 |
| m7 | T02's real maximum is 2.0 (`DEFAULT_TARGET_FACTOR` 1.25 × `OVER_MAX` 1.6); tiers ×1.4 · ×1.8 | T02, §1.4 |
| m8 | status, basis, §2.6 and §3.4 versions; the script's header and T3 label fixed | header, §2.6, §3.4, §7.3, scripts/badge-pacing-model.mjs |
| m9 | one adoption list: TV takes 0, 0b, 5, 6; PM all | header, §10 |
| m10 | Drills.tsx:688 (header back), :702–705 (`onDone`) | step 5 |
| m11 | `badgeFacts` ties keep the earliest `at` | §2.3 |
| m12 | drill-based count supplies capped at the 5,000-row sync limit | §1.4, B11 |

### 0.7 Changelog v5 → v6 (review round 5 and the main session's round-5 decisions)

| Item | Fix | Where |
|---|---|---|
| R1 step 10 | Flush on `pagehide` only, never `visibilitychange`; recovery at the next start. The tally holds `lessonId`, `course`, `lastAt` and `ms`. A recovered row: `completedAt = lastAt`, `durationMs = ms` (no `takeRun`, no tail), the run's `lessonId`, `xpCounted: true` with TV v15's `openTakeXp` subtraction (for every `xpCounted` row of any kind). A Web Lock guards the live run. The flush closes the segment, so a later normal exit uses a fresh id: rows add up, none replaced. Hide, bfcache, next-day and two-tab fixtures | A-PM-3 step 10, 9b |
| R2 streak days | `toneturn_practised_on` dropped. One pure `streakDays(p)` replaces `practiceDays` and feeds both the visible streak (`streakOf`) and P01, P02, P04, F20, F21 and the record, with `weeklyTarget`. Games count (TV §4.3). The local `stats.days` marks are the stated device-dependent input. F20, §2.3, §1.4 fixed. Streak fixture | §1.1, D17, P rows, B10 |
| R3 P05 | Row answers from `practiceResults` items; only this device's own drill-take answers mirrored, from a device-local counter, as `chal:<month>:<device>`, counting the month's challenge area only; closed months fold into `chalwon:<month>`; old `chal:*` pruned after 13 months. 40-not-80 fixture | P05, §2.3 |
| R4 test exits | `TechLevelTest` calls `onTestEnd(complete, counts)` exactly once from its unmount; the header back only navigates; `toneturn.testRun` recovers reload / close at the next start. Abandoned-exit fixtures | A-PM-3 step 5, B6 (b3), 9b |
| Cross-spec (TV v15 + TV round-15 ruling) | `testOf` / `toneturn_test_of` with the strict regex; one builder `testSessionId(course, complete)`; `tv-test-session-parity` with malformed ids; the Ear course always `ear`; voice writes no row, and `levelTested('voice')` reads VoiceLevelTest's existing `drillStart` flag (only a `DRILL_PREFIX` entry is added); legacy unparsed rows count as complete; `levelTested` keeps its `drillStart` branch; TV's fixture names; `toneturn_friends.lessons_done` excludes `test`. *Superseded in v13.3: the voice test writes a row (A-LT-B-1), and the lessons count is dropped (SOCIAL D1)* | step 5, 9b |
| `toneturn_badge_facts` | Select-only RLS, writes only through the RPC; rule derived from the key prefix; unknown prefixes rejected; 2,000-row cap, keys ≤ 64; `PROGRESS_CUTOFF` filter on pull and the table in the fresh-start delete; cache classified `'replace'`, pulled after `mergeSynced`; §2.6, §2.7, B0, B7 describe the table write | §2.3, §2.6, §2.7, §9 |
| m1 | header, D16, §3.4, changelog order, E0 row (steps 0–10) | header, §0, §3.4, §9 |
| m2 | evidence ids `day:<d>` (P01, P02, P04, F20, F21 card when this device's own take completes the day) and `set:<field>@<at>` (C02, F10, D03, S03, S04); S01 / S02 stay dot-only | §2.2 |
| m3 | a recovered row is never appended to `badgeEvidence`, so it never cards a past session | §2.2, step 10 |
| m4 | `rowCourse` for lesson rows from the path catalogue by `lessonId` | §1.1 |
| m5 | keyset paging on `(completed_at, session_id)` asked for | header |
| m6 | `lessons_done` excludes `test`. *Superseded in v13.3: the lessons count is dropped (SOCIAL D1)* | step 5 |
| m7 | `PROGRESS_FIELD_CLASS`: `resultDays` and `finePitch` rebuilt, `badgeFacts` replace, `badges` merged by `mergeBadgeLog`; E05's per-field merge withdrawn | §2.3, §2.7 |
| m8 | `levelTested` "for rows"; its `drillStart` branch kept | step 5 |
| m9 | the tally carries `course`; a run that changes course closes its segment | step 10 |
| m10 | step 10's "Effect" now holds by `streakDays` | step 10 |
| m11 | B6 gains the abandoned exits (b3) | B6 |
| m12 | B10 states the streak-day exemption | B10 |

### 0.8 Changelog v6 → v7 (review round 6 and the main session's round-6 decisions)

| Item | Fix | Where |
|---|---|---|
| R1, R3 | **Step 10 (run recovery) and the `toneturn.testRun` recovery dropped**, with the Web Locks, the tally, the `pagehide` / bfcache rules and their fixtures. The accepted losses are stated as D19. `onTestEnd(complete, { takes, clean })` stays, from `TechLevelTest`'s unmount; the header back only navigates; a reload or close writes no test row | D19, A-PM-3 steps 5 and 9b |
| R2 | P05 and the visible challenge card (Badges.tsx:112, `completedChallenges`) call one `challengeMonth`; `toneturn.chalOwn` is bumped at all five local `statsAfterEvents` writers; the fresh start clears it and the install id. Game-rounds-only fixture | P05, §2.3 |
| Cross-spec | Pins TV v17 (`b168425c`) and PM v6 (`05b7e98b`); one adoption list (TV: steps 0, 0b, 5, 6 and `streakDays`; PM: all); named abandoned-exit fixtures; the header's `split_part` wording fixed (strict regex `\d{1,16}`, `regexp_match`); `testSessionId(course, complete, ts = Date.now())` | header, §10 |
| TV v17 | Cited (`b168425c`); legacy rule: an unparsed `placement` row always counts for `ear`, an unparsed `technique-test` row uses `h.course`; fixture names `tv-test-end-unmount-complete`, `tv-test-end-unmount-incomplete`, `tv-test-reload-no-row` | header, step 5, 9b, B6 |
| m1 | `streakDays` has three local inputs (`stats.days`, `daily`, `g:`); B10's exemption names all three | §1.1, B10 |
| m2 | P03 / P04 card by the crossing row's `row:<id>`; P05 by its `chal:` fact or row; an evaluation is `'sync'` if any merge landed since the last | §2.2 |
| m3, m4, m5, m14 | moot with step 10 gone | — |
| m6 | `techOf` strict parser for `tech-<course>-<ts>`; the 10 legacy `tech-<ts>` rows give no course, accepted | §1.1 |
| m7 | `badge_facts`: exact match for colon-less keys; at the cap only new keys rejected; fresh start clears `chalOwn` and the install id | §2.3 |
| m8 | freshStart.ts:79's old streak days: re-earning on that device accepted | §1.1 |
| m9 | `complete` = Done on the summary; leaving from the summary writes `a` and drops the summary (HEAD's behaviour) | step 5 |
| m10 | `v` and `at` bounds on `toneturn_badge_facts` | §2.3 |
| m11 | a row behind the paging cursor arrives at the next sync | header |
| m12 | stale header, F21, Records, E05 (`finePitch` rebuilt), B6 (`streakDays`), B7 / §2.4 (`piece:*`), §9 / §10 status lines, App.tsx:550 for `weeklyTarget` | throughout |
| m13 | P01 / P04 read today's settings for the past: accepted | §1.1 |
| m15 | pacing and B11 unchanged; P05's source is the old supply again | §7 |


### 0.9 Changelog v7 → v8 (review round 7 and TV v18)

| Item | Fix | Where |
|---|---|---|
| R1 `badgeFacts` cache | Local writers write the fact into `progress.badgeFacts` inside their own section by the prefix rule, add the `fact:` evidence id, then queue the put. The pull **merges** (`mergeBadgeFacts`, TV field class `'merge'`, not `'replace'`). Signed out, the cache is the whole store; the first sign-in sends a first-fill put. `challengeMonth`'s own key = max(cache, `toneturn.chalOwn`). Fixtures `badges-facts-signed-out`, `badges-facts-local-card`, `badges-facts-queued-put` | §2.2, §2.3, P05, B10 |
| R2 100-row window | New rebuilt `progress.resultAreas[month][area]` (written in `applyResult`) feeds `challengeMonth`; new rebuilt `progress.firstRow[course]` feeds F01. `streakDays`' row days restated: the window **and** `stats.days`, which holds every applied row's day. Fixtures `badges-p05-over-100`, `badges-f01-old-course` | §1.1, F01, P05, §1.4, §2.7, B10 |
| TV v18 `flushTally` | D19 rests on `flushTally()` (TV §4.2 3c) for practice exits | D19 |
| TV v18 test course | `courseOfInstrument(ds.instrument)`, captured at mount, never `activeCourse` | step 5 |
| TV v18 companion row | D20: over-cap XP in a `reward`-kind companion row with no `items` or `durationMs`, so it is never practice | D20, B10 |
| TV v18 id list | One shared malformed-id list (adds `test-keys-c-1a` and a 17-digit `ts`) | step 5 |
| m1 | Header: v7 committed `605a3f6a`; HEAD `a7e6e166` | header |
| m2 | Offset paging stated as built and accepted (dedupe by `sessionId`, sync.ts:6–14); keyset request withdrawn | header |
| m3 | `chalOwn` bumps from each writer's deduplicated set, after the write resolves; two-tab lost bump accepted | P05, §2.3 |
| m4 | The App `onTake` wrapper skips `creditTodayTake`, the assignment tally, the checkpoint and the taste for `m.test` | step 3 |
| m5 | The unmount writer's build shape (refs, one empty-deps effect, `complete` set before the parent call, StrictMode note); `drillsNonce` remount and Skip named | step 5 |
| m6 | `chalwon:` rule `max` (earliest `at` on a tie) | §2.3 |
| m7 | B3 allows the streak view for F20 and F21 by name | B3 |
| m8 | as TV v18 `flushTally` above | D19 |
| m9 | as TV v18 companion row above | D20 |
| m10 | `levelTested`'s 100-row read flagged to TV (a rebuilt `testsDone[course]`) | step 5, §10 |
| m11 | Pins: TV v18 `e8b107bf`, PM v6 with v7 pending (build precondition), DA v10 | header |
| m12 | The live `toneturn_streak` still counts test, log and XP-only rows; TV's SQL twin change lands in its phase 0, before B6 can pass | §10 |

### 0.10 Changelog v8 → v9 (review round 8 and the main session's pointer decision)

| Item | Fix | Where |
|---|---|---|
| Pointer decision | SPEC-TEACHER-VIEW §4.2 (v19 `e84b5f76`) is canonical for `flushTally`, `xp-carry` / `xpc-` rows, test ids / `testOf` / `testSessionId` / `onTestEnd` / `testsDone`, the test kind, `mergeSynced` / `PROGRESS_FIELD_CLASS` and `streakDays`. BADGES keeps one-line pointers plus its additions. A-PM-3 keeps steps 1–4b, 7, 8, 8b and 9; steps 0, 0b, 5 and 6 are pointers. v8's restated step-5 build notes go to TV v20 | header, D19, D20, §1.1, §2.3, §10 |
| R1 never-uploaded rows | The aggregates are complete over rows the server holds or the device keeps; the keep-until-uploaded `history` rule is TV's (asked of v20). Fixture `badges-signed-out-150-then-sign-in`; max-merge rejected | §1.1, D17, B10, §10 |
| R2 P05 date | Tier k is dated by its k-th qualifying month, `<month>-01`, shown as the month; local writers append `month:<m>`. Fixture `badges-p05-month-date` | P05, §2.2, B3(3), B10 |
| m1, m2 | Title, status and pins: v8 `fffaf990`, TV v19, PM v7 (recopy of v9 needed), DA v11, HEAD `fcb4dde9`. D20 definite (`xp-carry`, `xpc-<main>-<i>`); `testsDone` replaces the step-5 flag; `levelTested` leaves B14's allow list | header, D20, step 5, 8b, B14 |
| m3 | D20 cites B10 | D20 |
| m4 | The `chal:` value is the cache's own key plus the deduplicated set, in the section; `toneturn.chalOwn` dropped | P05, §2.3 |
| m5 | §2.6 lists every fact writer, cache first, then the put; B7 writes the cache | §2.6, B7 |
| m6 | After each pull, put every key whose local value beats the server's; no first-fill special case; the queue need not persist | §2.3 |
| m7 | `resultAreas` and `firstRow` added to step 0b (badge addition), A-PM-9, D17 and the context list | §10, D17, §2.3 |
| m8 | `resultDays` gains `id` | §1.1 |
| m9 | `challengeMonth`'s months (union of three sources), an event's month (its `at`), the area (`domainOf`, `it.correct`) | P05, §1.1 |
| m10 | F01 takes the earlier of `firstRow` and `courseStart` | F01 |
| m11 | `stats.days`' 800-day cap stated | §1.1 |
| m12 | The `ProbeTake` checks count in `takes`: sent to TV v20 with the build notes | §10 |

### 0.11 Changelog v9 → v10 (review round 9 and the main session's rulings)

| Item | Fix | Where |
|---|---|---|
| R1 `streakDays` pointer | Points to TV §4.2's client `streakDays` block (TV v20, pending in §10), never to the teacher's "Practice day"; the block's content is listed in the §10 ask; the build waits for it | header, §1.1, §9, §10 |
| m1 | The keep-until-uploaded ask: per-row confirmed-upload flag, no 90-day window, cap on unconfirmed rows, refused rows dropped | §1.1, §10 |
| m2 | The reconcile skips pruned keys (the cache prunes too) and keys refused at the cap (never retried) | §2.3, B10 |
| m3 | `chalwon:` is written by the badge evaluation effect in its section, then put; §2.1's "writes only" adjusted | §2.1, §2.3, §2.6 |
| m4 | `recordVocal` appends `month:<m>` | §2.2 |
| m5 | Per-tier crossing dates, deterministic from synced data; `tier:` first-rule keys for `max` / `min` facts; `badgeLogAfter` lowers a date, never raises it. Fixtures `badges-tier-dates-second-device`, `badges-p05-late-month` | D1, §2.1, §2.3, B10 |
| m6 | Header and pins: v9 `3d162874`, HEAD `45e27f4d` (one migration), DA v11 pins BADGES v7 | header |
| m7 | D8 aligned with the pointer decision | D8 |
| m8 | §3.4 points to TV §4.2 for the three operations | §3.4 |
| m9 | F01's date names `courseStart[c].tasteDoneAt`; an F01 dated by it never cards | F01 |
| m10 | P05 writes per month (a batch can span two); `resultAreas`' cross-zone edge stated | P05, §1.1 |
| m11 | DA's pace changes `streakWeekly`: keys stay, live P01 and Next up can drop, the Longest-streak record keeps its best | §1.1, §4 |
| m12 | DA's rest-week question answered: accepted, P01 follows the visible streak | §1.1 |
| TV v20 (`c1a941ca`) | Pinned. `streakDays` points to its block (no longer pending); the keep-until-confirmed trim (`confirmedIds`, 500, 600) and step 0b's four fields pointed to; its §8 asks applied: `flushTally` renamed to `writeTally()` / `clearExitState()` in the normative text (changelog rows keep the old name as history), D20's 1,000-XP split into several `xp-carry` rows, B14's allow entry moved to the `testsDone` write | header, D19, D20, §1.1, B14, §9, §10 |

### 0.12 Changelog v10 → v11 (review round 10)

| Item | Fix | Where |
|---|---|---|
| R1 social dates | **S05** reads server-written `badgeFacts` `ded:<giftId>` (`at` = the gift's `done_at`, written by `toneturn_dedication_done`, backfilled), never `granted`. **S02** reads a `badgeFacts` `league` max fact mirrored by `onBestTier`, with `tier:S02#k`. **S01** reads `toneturn_friends()`'s new `since`. The RPC and gifts change is written as a migration in §2.3. `granted` and `bestLeague` join B3(5); the B3(3) fixtures cover all three. Fixture `badges-social-dates` | S01, S02, S05, §1.4, §2.3, B3, B10 |
| m1 | Set-once `ItemState.closedAt` / `overAt` / `climbAt`, merged earliest, for T01, T03, D01, D08, T02. Fixture `badges-item-dates-second-device` | §1.2, §2.1, B0, B10 |
| m2 | E05 dated by `finePitch[L].at`, stored once when the rule first holds in `completedAt` order; never falls. Fixture `badges-e05-never-falls` | E05, §2.1 |
| m3 | Tiers met before their `tier:` key keep the fact's old `at`; a writer writes missing keys before overwriting; the migration too; a later rise never moves a lower tier. Fixture `badges-tier-before-key` | §2.1, §2.7 |
| m4 | Singles use `tier:<def>` (no `#`) | §2.1, §2.3 |
| m5 | `BadgeEval.closedMonths`; `chalwon:` `at` = `<month>-01` | §2.1, §2.3 |
| m6 | `toneturn_badge_facts_put` returns `{ refused }`; a bad key rejects only itself | §2.3 |
| m7 | The Longest-streak record keeps its real best length and date (`badgeFacts` `streakBest`) | §4, §2.3, §2.6 |
| m8 | Lowering never makes a card; it can back-date P tiers with the re-score (accepted); D1 qualified | §2.1, D1 |
| m9 | Pins: v10 `af1d0ba8`, HEAD `91c2d437`; D17 and the v19 cites now say TV v20 | header, D17, §1.1, §2.3, §2.7 |
| m10 | `MEASURED_STREAK_FROM` gate flagged to TV | §10 |

### 0.13 Changelog v11 → v12 (review round 11)

| Item | Fix | Where |
|---|---|---|
| R1 undated firsts | Set-once `channels[ch].at` (merged earliest in `mergeChannels`): F06 / F07 / F08 date by it; E01 (instruments) and E02 count items with a clean take in the channel, dated by `at` (B11 holds: item supply ≥ shape supply); D02 by the latest of `closedAt` and `unaided.at`. Set-once `settings.improvAt` for F10. Named dates: `firstClean.at` for F02, F04, F05, F11, F12, F14–F17; `closedAt` for F03 (earliest) and F09 (latest over the level's items) | §1.1, F rows, E01, E02, D02, §2.1 |
| R2 T02 slots | `climbAt` has two slots indexed by T02's `tiers` (×1.4, ×1.8); the earned test and the date read the same slot | §1.1 |
| m1 | The friends migration keeps `revoke … from public, anon`; "four lines" | §2.3 |
| m2 | S01's carrier: `badgeCtx`'s `social.friendsSince` from the `toneturn.friendsSince` cache; the unfriend date edge stated | S01, §2.1 |
| m3 | S02 is server-written from `toneturn_leagues(week, tier)` by a trigger (the real promotion week), backfilled; `onBestTier` and `bestLeague` are not read | S02, §2.3 |
| m4 | Migrated values with no `at` take a row / take date, else the migration time (the one stated B3(3) exception) | §2.7, §2.3 |
| m5 | One-time backfill of the set-once item dates from `passLog` / `history`, else `last` (stated gap); B12 and A-PM-3 step 1 list the new fields | §1.1, B12, §10 |
| m6 | D01 / D08 rows restated (ever-closed, all of the level's items) | D01, D08, F09 |
| m7 | E05's late-upload edge stated with the other date edges | §2.1, D1 |
| m8 | Refusals carry a reason; `bound` is retryable, the rest permanent, kept in `toneturn.factsRefused` | §2.3, B10 |
| m9 | `chalwon:` and P05 dates clamped to ≥ `PROGRESS_CUTOFF` | P05, §2.3, B10 |
| m10 | B3(2) and §2.3's evidence list updated | B3, §2.3 |
| m11 | Pins: v11 `7c5af77e`, HEAD `58ef7831` (code in `1c82cbd4`), TV v21, PM v8 | header |
| m12 | PM v8 points (not copies); TV v21's dated weekly target and locale `weekStart` in §1.1 (P02, P04, B01, Best week); D19 on §4.2.1's session tally and `onHashRoute` rule | header, D8, D19, §1.1, §9, §10 |

### 0.14 Changelog v12 → v13 (review round 12 and TV v22)

| Item | Fix | Where |
|---|---|---|
| R1 S02 placement | The trigger and the backfill count a tier only for a real promotion (previous-week row with a lower tier); every threshold up to the new tier without a key gets the promotion week. A rating placement or a decay gives nothing. Fixture `badges-social-dates` extended | S02, §2.3, B10 |
| R2 clock skew | The RPC clamps `at := least(at, now())`; the `bound` reason is gone. Fixture `badges-facts-fast-clock` (10 minutes fast for the whole run) | §2.3, B10 |
| m1 | F10 reads a `badgeFacts` `chorus:<level>` `first` fact; `improvBest` is display only; `improvAt` dropped | F10, §2.1, §2.3 |
| m2 | D02 counts units that ever reached the fingers rung (every item, every key, `closedAt` and `unaided.at`) | D02 |
| m3 | `mergeItem` merges each set-once field explicitly and stamps a rule first met on merge with the qualifying entry's date | §1.1 |
| m4 | The `closedAt` / `overAt` backfill uses the first entry at which `PASS_TAKES` and `PASS_DAYS` both hold | §1.1 |
| m5 | `badgeCtx` / `evaluateBadges` take `social` everywhere; `friendsSince` and `factsRefused` keyed by user, cleared on sign-out and fresh start; a refresh runs a `'sync'` evaluation | §2.1, §2.6, S01, §2.3 |
| m6 | S02's server dates and `streakBest` are clamped to ≥ `PROGRESS_CUTOFF` | §2.3 |
| m7 | Prefixes match longest first, server-only rows before client rows | §2.3 |
| m8 | E01 / E02 supply = shapes (+ the keys daily dose) | §1.1 |
| m9 | Pins: v12 `f05ed7ab`, HEAD `53371100`, TV v22 `bb881841` | header |
| TV v22 | By pointer: day-effective `targetOn`, a seeded log, the last explicit pace, union merge; P04 on `minutesOn(day)`; P02 and B01 the weekly badges on `weekStart`; the free-freeze refill on `weekStart`; the reported `streak` for social readers; `TOOL_ROUTES` and `ownExitRef` in D19. The `dailyMinutes` re-score edge is gone from D1 and §2.1 | header, D1, D19, §1.1, P04, §2.1 |

### 0.15 Changelog v13 → v13.1 (round 13: CLEAN, minor notes)

| Item | Fix | Where |
|---|---|---|
| m1 | Every streak call is TV v23's `streakState(streakDays(p), purchases, today, { targetOn, weekStartOn })`; §1.4 reads the three logs | P01, §1.1, §1.4, header, §9, §10 |
| m2 | The week start points to TV v23's `weekStartLog` (from the next week), so past weeks are never re-bucketed | §1.1, header |
| m3 | Relayed to TV (`dailyMinutes` writers and `dailyMinutesLog`) | §10 |
| m4 | Merge-stamped dates are `min(a, b, qualifyingDate(merged))`, independent of sync order | §1.1 |
| m5 | S01 wording (offline: last cache; signed out: none); the `friendsSince` refresh is in §2.2's `'sync'` list | S01, §2.2 |
| m6 | S02 after an epoch bump stated; its date shows as its UTC week | §2.3, S02 |
| m7 | F10 writes when score ≥ 0.9 and no `chorus:` key exists, outside the `improvBest` comparison | F10, §2.3 |
| m8 | Pins: v13 `e4f321ad`, HEAD `57422c96`, TV v23 `2a5af9bd`, A-PM (v13.1) | header, §9 |

### 0.16 Changelog v13.1 → v13.2 (owner decision, D18)

| Item | Fix | Where |
|---|---|---|
| D18 | A finished level test pays a fixed 20 XP, at most once per course in 30 days, through an XP-only `test-xp` reward row with session `testxp-<course>-<yyyymmdd>` (idempotent; window read from synced rows). Abandoned tests pay nothing. Still no practice day, minutes or badge. Fixture `badges-test-xp-award`. **For TV:** add `test-xp` to `XP_ONLY_IDS` and the SQL reward set, and a `testxp-` row to the parity enumeration | D18, A-PM-3 steps 0, 0b, 5, B6 |

### 0.17 Changelog v13.2 → v13.3 (pending amendments)

| Source | Change | Where |
|---|---|---|
| Pins | PM v12, TV v32, LT v2.5, PL v3.6, SOCIAL v2.1, DA v16; a `Doc status:` line | header |
| **A-LT-B-1** (LT v2.5 §14) | The voice level test writes **one `test` row when it has takes** (LT §7: `testResult('voice', takes, clean, true)` at `onDone`, `xp` 0), and none at 0 takes; B6 (d) asserts that row and its `test-xp`, and still no badge | D8, §2.4 "Level test", B6 (d), A-PM-3 step 5 |
| **A-LT-B-2** (LT v2.5 §14) | D18's 30-day window reads the durable **`lastTestXpAt[course]`** (with `testsAt`, derived by `applyResult` from synced rows, class `'rebuilt'`, TV A-LT-TV-2), which survives the 100-row `history` trim; only a complete test with ≥ 1 take (Ear: ≥ 1 non-skipped answer) pays; `badges-test-xp-award` gains the past-100-rows and all-skipped cases | D18, A-PM-3 step 5, B6 |
| **SOCIAL v2.1 §9.3** | The migration is **`20270104000000_toneturn_badges.sql`** (after SOCIAL S1 `20270103000000`); its `toneturn_friends()` block is deleted (SOCIAL §3.1 serves `since`, friends only; `FriendRow.since` stays BADGES' client change); rows m6 and the TV cross-spec row (`lessons_done` excludes `test`) are superseded (SOCIAL D1 drops the count); R4's `toneturn_practised_on` is historical (SOCIAL §3.5 owns it; BADGES reads none of it) | §2.3, S01, §0.6, §0.7 |
| **SOCIAL v2.1 §9.3** | §6.5 points to SOCIAL §3.4: payload `{id, tier}`; **P posts are effort class, K summits levels class** (as K pins); the server enforces it at post and read time. §5 gains **Pin to profile** (up to 3 earned badges, `toneturn_set_pins`, SOCIAL §3.3) | §6.5, §5.9 |
| **Owner P3** (PM §6.20) | §4's strip is **the only personal-records surface**; `RecordsCard` is deleted; achievements.ts:95 `longestStreak` retires with achievements.ts | §4 |
| **Owner M3** (PM §5.1) | Lick stars become the shared statuses plus "all 12 keys". No badge read the 0–5 lick stars; **D08 counts licks whose status is `closed`**, and **F09 / D01 count a lick with `keys12` as one level** (supply + 39 per instrument) | F09, D01, D08, §1.4; §1.1, §1.2 (v13.4) |
| **P04 per course** (TV relay; PM open relay) | P04 counts a day when, for some course, that course's measured minutes reach 0.8 × `minutesOn(course, d)` (`resultDays[d].c[course].ms`) | P04 |
| "Contrary Motion" | Already fixed: F05 reads the item id's `contrary` segment (§8 F1); no change | — |

### 0.18 Changelog v13.3 → v13.4 (review docs/REVIEW-DA-BADGES-2026-11-30.md; SOCIAL v2.2)

| Finding | Fix (the reviewer's) | Where |
|---|---|---|
| **3 (major)** §1.1 kept the one-key D08 rule; no date source | §1.1's D08 clause reads the closed-lick rule; new set-once **`lickClosedAt`** on the lick's items, set in `applyTake` when PM's `lickStatus(l, inst, items)` first returns `closed`, merged at the earliest date (`min(a, b, qualifyingDate(merged))`), backfilled at B0; `badges-item-dates-second-device` gains the lick cases; §1.2's licks row points D08 to `lickStatus` | §1.1, §1.2, D08, B10 fixture |
| 9 | D08 is dated by `lickClosedAt` | D08 |
| 10 | §0.17's M3 row also lists §1.1 and §1.2 | §0.17 |
| 11 / **SOCIAL v2.2 A-SOC-B-1** | **Pinned firsts are effort class:** every F id (F20, F21 included) shows on the friend card only to friends at `'activity'`, like P and S02 | §5.9 |
| Pins | TV v32.1 (working tree; v32 `f2ba6b37`), SOCIAL v2.2, LT v2.6 / PL v3.7 (`f97e6993`), DA v16.1 | header |
| **Relay to PM** | PM §5.1 names the lick-status function **`lickStatus(l, inst, items)`**, replacing `lickStars` (licks.ts:601–610), so D08 and `lickClosedAt` read it (PM v12.1 is being edited with this) | — |

### 0.19 Changelog v13.4 → v13.5 (review round 2, docs/REVIEW-DA-BADGES-round2.md)

| Finding | Fix (the reviewer's) | Where |
|---|---|---|
| **3 (major)** `lickClosedAt`'s hooks could not see the lick's other items | **Written in `recordDrillNow`** (progress.ts:1047, after `staleWrite`, under `drillLock`), which holds `p.drillItems`; `applyTake` keeps only the per-item fields. **Re-checked after `mergeItems`** inside `mergeDrillItemsNow` (progress.ts:1179–1181; reached from `drillSyncNow` → `store.mergeDrillItems`, App.tsx:366–375, progress.ts:1176) for each (lick, instrument) in `r.changed`, and in `staleWrite`'s merge (progress.ts:954), never after `mergeSynced` (which keeps local drill items, sync.ts:69); newly stamped items join `changed` so the push converges. B10's two-device lick case goes through `mergeDrillItems` | §1.1, B10 fixture |
| 10 | The backfill date may be later than the true close (conservative); a backfilled lick stays counted if `lickStatus` later reads below `closed`, as `closedAt` does | §1.1 Backfill |
| Pins | PM v12.1 `2369783f`, TV v32.2 (working tree; v32.1 `6e67afa6`), LT v2.7 / PL v3.8 / SOCIAL v2.3 `2951bc70`, DA v16.2 | header |

### 0.20 Changelog v13.5 → v13.6 (review round 3, docs/REVIEW-DA-BADGES-round3.md)

| Finding | Fix (the reviewer's) | Where |
|---|---|---|
| **5 (major)** the stamp was erased by the lick screen's next save (same `rev`); test takes could stamp | When the stamp fires in `recordDrillNow`, **every stamped item gets a new `rev`** (`m<time36><rand>`, as `mergeDrillItemsNow`), **is marked dirty** (`markDrillDirty`) and is returned in `next`; **`staleWrite` carries `lickClosedAt` forward** (`min(stored, state)`) even when the revisions are equal; **a test take (`state.test`) skips the stamp** (B12). New B10 case: LickTrainer saves from its own copies after the close, signed out, and the date does not move | §1.1, B10 |
| 6 | Mechanism wording: the cross-item re-check runs after `staleWrite` in `recordDrillNow` and `setDrillItem` (progress.ts:1118), not inside the pure per-item `staleWrite`; on merge the lick's remote item is re-pushed by drillSync.ts:111–112 because it now differs, and local-only siblings are marked dirty | §1.1 |
| 7 | **Reverse index `lickOfItem: Map<itemId, {l, inst}[]>`**, built once from `LICKS` × 4 instruments × 12 keys; one item id can map to several licks; piano line licks (`src`) reuse technique item ids, so technique takes in Drills count toward the lick's close; new B10 case | §1.1, B10 |
| 4 | Pins: TV v32.3 `6c57558e`, DA v16.3 (v16.2 `b29b7bcb`), SOCIAL v2.4 `623c4284`, LT v2.8 / PL v3.9 `2d4ba0fa` | header |

### 0.21 Changelog v13.6 → v13.7 (review round 4, docs/REVIEW-DA-BADGES-round4.md)

| Finding | Fix | Where |
|---|---|---|
| **6 (major)** the line-lick clause contradicted D08's 39 static licks | **D08 stays on the 39 static `LICKS`.** `LICKS` has no line licks (`src` is only on `lineLicks()`, licks.ts:344), so every indexed id is `lick:<id>:<inst>:<k>`, the map is 1 : 1, and technique takes never reach `lickOfItem`. The "several licks per item" and line-lick clauses are deleted; the B10 line-lick case becomes its negative (technique practice on `k-bebop`, `k-vocab` or `k-harrisline` never closes a D08 lick). Counting line licks is an owner question (§11), with no behaviour change | §1.1, B10, §11 |
| 7 | The test skip reads **`extra?.test`**, the take's own flag (A-PM-3 step 3), never the item's persistent `ItemState.test`; the B10 test case plays a normal closing take on an item with an earlier test take and expects the stamp | §1.1, B10 |
| 8 | Wording: `next` refreshes App's `progress`, not LickTrainer's own copies (the screen's old `rev` is what makes its next save merge); the carry is "the earlier of the two, or whichever is set"; `setDrillItem` and the merge path stamp `qualifyingDate` | §1.1 |
| 9 | Pins: PM v12.2 / DA v16.3 `66670523` (BADGES now pins DA v16.4), TV v32.3 `6c57558e`, SOCIAL v2.5 / LT v2.9 / PL v3.10 `7d5a961b` | header |

### 0.22 Changelog v13.7 → v13.8 (round 14: CLEAN, minor notes)

| Minor | Fix | Where |
|---|---|---|
| 1 | A-PM-3 step 4 and B12 key on the take's flag, **`extra?.test`** (never `state.test`); `recordDrill` / `recordDrillNow` take **`extra?: { takeCounts?: TakeCounts; test?: true }`** (progress.ts:1044, :1047) | §10 A-PM-3 steps 3–4, B12 |
| 2 | Line references: `markDrillDirty` :1069, the rev loop :1184–1185, `recordDrillNow` :1047–1072 | §1.1, A-PM-3 step 4 |
| 3 | Header: verified against `c2484f1f`; the two league-name migrations (`715edc74`, `d0590c4a`) change display names only; the stale "v13.1 is in the working tree" clause fixed; DA v16.4 pinned at `c0618d37`; SOCIAL v2.6 (working tree; v2.5 `7d5a961b`); LT v2.10 (working tree; v2.9 `7d5a961b`) | header |

### 0.23 Changelog v13.8 → v13.9 (owner decision 2026-12-01, built in 278061f5)

| Item | Fix | Where |
|---|---|---|
| Owner 2026-12-01 | **The streak row rule is "every row but `reward`"** (TV v32.5 §4.2, `countsForStreak`): a level test (`test`) and a practice-log entry (`self`) make streak days, so they feed P01, P02, F20, F21, P04's day set and the Longest-streak record. A test still gives no practice XP per take, no measured minutes, no session stats, no review and no other badge counter (`resultDays`, `resultAreas`, `firstRow`, `finePitch` stay skipped); its 20 XP stays D18's `test-xp` row. A practice-log entry pays **no XP** (was up to 20 a day) and its minutes stay off-app | D8, D18, §1.1, §2.4, §3.5 B6, §10 A-PM-3 0b |

### 0.24 Changelog v13.9 → v14 (owner decision 2026-12-14)

| Item | Fix | Where |
|---|---|---|
| O6 | D09 Combinations, D10 Rule Plus, D11 Expression Range (family D) and F22–F25 (family F) defined on the combination records of SPEC-VARIATIONS v2, SPEC-VARIATION-LOAD and SPEC-LEVELS-BY-COMBINATION; the catalogue is 78 (it was 71 in code: P06 Steady Piece, badgeCatalog.ts:500, still has no §1.3 row) | §12.1–§12.3 |
| D21–D23 | the card queue, one evidence id = one event, single take vs mastery | §0.2, §12.2, §12.5, §12.6 |
| Pacing | the §7.3 model rerun with the 7 definitions: T3 within tolerance only with D22; new harness rows T6 (queue) and T7 (D22) | §12.5 |
| B11 | D11 is the one owner-set exception to the 0.6 rule, checked by strict reachability per input | §12.7 |
| Amendments | A-VL-B-1 (`masteredAt`), A-VAR-B-1 (`con` suffix), A-VAR-B-2 (fully measured takes only), A-LBC-B-1 (`pv:` is a drill item), A-B8-B-1 ("70 stay 70") | §12.9 |

---

## 1. The catalogue as data

### 1.1 Shape (`src/engine/badgeCatalog.ts`, new)

```ts
export type BadgeFamily = 'F' | 'L' | 'P' | 'T' | 'D' | 'C' | 'B' | 'R' | 'E' | 'V' | 'G' | 'S' | 'K';
export interface BadgeDef {
  id: string;                         // 'F04', 'P02', 'K05' … unique (B4); the log key's first segment
  slug: string;                       // 'hands-together': share-file names and docs only
  family: BadgeFamily;
  courses: CourseId[] | 'all';
  hidden: boolean;                    // every F and L01
  tiers: number[] | Partial<Record<CourseId, number[]>> | null;   // per-course tiers where supply differs; null = single
  lowerBetter?: boolean;
  instances?: (c: BadgeCtx) => string[];
  value: (c: BadgeCtx, inst?: string) => { v: number; at?: string; fact: FactArgs } | null;
  supply?: (cat: CatalogueView, course: CourseId) => number | 'unbounded';   // B11
  remains?: (c: BadgeCtx, tier: number, inst?: string) => Remains | null;
  name: { en: string; he: string } | 'composed';
  fact: { en: string; he: string };   // template; dynamic names are FactArgs rendered in data-name (B2)
  feed: 'never' | 'tiers3+';
  effort?: true;                      // P family and S02 only (D12, B3)
  source: SourceLink;
}
```

- **`BadgeCtx` is the only input to `value`** (B3). It is built from `Progress`, `Settings` and the catalogues by `badgeCtx()` (§2.3), and exposes only the filtered views of §2.4. It has no field holding `Progress`, `Settings` or a storage type.
- **clean(st)**: the item has a clean practice take, i.e. `st.cleanBpm > 0` (types.ts:1173). From B0 test takes never touch `cleanBpm` (D8), so no subtraction is needed.
- **closed(st)**: `itemPass(st, 0, st.targetBpm).target` (ladder.ts:52) for an item with `targetBpm` (types.ts:1188).
- **Set-once item dates** (new `ItemState` fields, B0; written in `applyTake`, merged at the **earliest** date in drillMerge.ts like `firstClean`), because `passLog` keeps 60 passes (ladder.ts:171), `history` 200 (ladder.ts:165), and a later `targetBpm` rise can make `closed` false again:
  - **`closedAt`**: set when `closed(st)` first holds. T01 and D01 count items with `closedAt` set (an item once closed stays counted, as PM §5.2 keeps a closed step's ✓ when it goes stale), and date by it: T01's tier k = the k-th `closedAt`; a D01 level counts when every one of its items (keys × specs, plan.ts:133) has `closedAt` in all 12 keys, dated by the latest (a lick with `keys12` likewise, over its 12 key items);
  - **`lickClosedAt`** (v13.4): **D08 counts a lick once its PM §5.1 status is `closed`** (a clean take at its target tempo in ≥ 3 keys on ≥ 2 sessions ≥ 3 days apart), **dated by its set-once `lickClosedAt`**. **It is written in `recordDrillNow`** (progress.ts:1047, after `staleWrite` :1051, under `drillLock`), not in `applyTake`, which is pure and per item (ladder.ts:119) and cannot see the lick's other keys: when the recorded item id maps to a (lick, instrument) through the reverse index **`lickOfItem: Map<itemId, {l, inst}>`** (built once from the 39 static `LICKS` × the 4 `LickInstrument`s × 12 keys by `lickItemId`, licks.ts:519, which runs forward only; v13.7: `LICKS` has no line licks, since `src` is set only on `lineLicks()`, licks.ts:344, so every indexed id is `lick:<id>:<inst>:<k>`, the map is 1 : 1, and **technique takes never reach `lickOfItem`**) and PM's **`lickStatus(l, inst, p.drillItems ∪ {state})`** (the replacement for `lickStars`, licks.ts:601) first returns `closed`, the take's date is stamped on **every existing item of that (lick, instrument)** (`lickItemId(l, inst, k)` for each key k the lick has an item in). **A test take never stamps** (B12): the skip reads **`extra?.test`**, the take's own flag passed as `store.recordDrill(st, evs, 0, m, { test: true })` (A-PM-3 step 3; LT A-PM-3 step 4 routes test takes through `recordDrillNow`), **never the item's `ItemState.test`**, which is a persistent accumulator that stays on the item after any test take. **So the stamp survives the screen's own copy** (LickTrainer keeps `local.current[itemId]`, LickTrainer.tsx:157 / :197, and saves from it with the same `rev`): every stamped item **gets a new `rev`** (`m<time36><rand>`, as `mergeDrillItemsNow`, progress.ts:1184–1185), **is marked dirty** (`markDrillDirty` for every stamped id, not only `state.itemId`, :1069) and **is returned in `next`**, which refreshes App's `progress` (not LickTrainer's own copies: `stateOf` keeps preferring `local.current`). The screen's copy keeps its old `rev`, so its next save differs from the stored `rev` and goes through `staleWrite` → `mergeItem`, which keeps the earliest `lickClosedAt`. **Belt and braces: `staleWrite` (progress.ts:952–956) carries `lickClosedAt` forward from `stored` even when the revisions are equal**, as **the earlier of the two, or whichever is set** (an absent value never drops the other). The same check runs after `staleWrite` in `setDrillItem` (progress.ts:1118); there is no take there, so it stamps **`qualifyingDate`**: the date of the take at which the item set's passes first meet the closed rule. `applyTake` keeps only the per-item fields (`closedAt`, `overAt`, `climbAt`, `firstClean`, `channels[ch].at`). D08 reads the earliest `lickClosedAt` over the lick's items, so any one synced item carries it. Per-key `closedAt` cannot give this date (it needs only `PASS_DAYS` 2, not the 3-day spacing), and `passLog` / `history` are trimmed;
  - **`overAt`**: set when T03's condition (closed and `cleanBpm` ≥ 1.25 × `targetBpm`) first holds; T03 counts and dates by it;
  - **`climbAt: [string?, string?]`**, **indexed by T02's own `tiers` array** (×1.4, ×1.8), so the two cannot drift: slot k − 1 is set when the item's T02 ratio (with the ≥ 14-day rule) first reaches tier k. **T02's earned test and its date both read the slots**: tier k is met when some item has `climbAt[k − 1]`, dated by the earliest such slot;
  - **`channels[ch].at`**: set when the channel's `clean` first becomes ≥ 1 (written in `applyTake`, merged at the earliest date in `mergeChannels`, drillMerge.ts). F06 (`page-sight`), F07 (`ear-fresh`) and F08 (`unaided`) date by the earliest `at`. **E01 (instruments) and E02 count items with `clean ≥ 1` in their channel** (`ear-fresh`, `page-sight`), and tier k is dated by the k-th `at`. Under PM E0's novel-only rule a transposed repeat is known, so an item is fresh about once per shape: **supply = the shape count** (§1.4), plus the daily sight dose on keys (`sightDrill`, channelPlan.ts:277, makes a new item id each day, so E02-keys stays `'unbounded'` up to the 5,000-row drill cap). B11 holds because the tiers were set at ≤ 0.6 × the shape counts. D02's unit date is the latest of `closedAt` and `channels.unaided.at` over the unit's items;
  - **the remaining item firsts** date by: `firstClean.at` for F02, F04, F05, F11, F12 and F14–F17; the earliest `closedAt` for F03 (instruments); the latest `closedAt` over **all of the level's items** for F09 (a level holds keys × specs items, plan.ts:133);
  - **Backfill at B0** (one time, in the migration): `lickClosedAt` = the earliest date at which ≥ 3 of the lick's key items have `closedAt` with those dates spanning ≥ 2 sessions ≥ 3 days apart, when that spacing is provable from the per-key dates, else `last` when `lickStatus` returns `closed`. **The backfill date may be later than the true close** (per-key `closedAt` needs `PASS_TAKES` + `PASS_DAYS` 2, stricter than PM's one clean take at target: conservative), and **a lick stamped by the backfill stays counted even if `lickStatus` later reads below `closed`** (a `targetBpm` rise), as `closedAt` does; `closedAt` = the date of the **first `passLog` entry at which both `PASS_TAKES` and `PASS_DAYS` (2) hold** when `closed(st)` holds, else `last`; `overAt` the same for T03's condition; `firstClean` from the oldest clean `history` entry; `channels[ch].at` = `last` for a channel with `clean ≥ 1` (no per-channel date exists); `climbAt` from the first qualifying `history` entry where it still exists. Where `passLog` (60) or `history` (200) no longer holds the entry, the date is `last`: a stated gap (no users; the owner's calibration accounts are the only ones affected).
  - **Stamped on merge too.** `mergeItem` (drillMerge.ts) merges **each** new field explicitly at the earliest date (`closedAt`, `overAt`, each `climbAt` slot, `firstClean`, `lickClosedAt`, and `channels[ch].at` in `mergeChannels`), because `out = { ...base }` would otherwise keep the base copy's value. The merged field is always **`min(a.field, b.field, qualifyingDate(merged))`**, where `qualifyingDate` is the date of the `passLog` / `history` entry at which the rule first holds in the merged state (two devices' passes can close an item, or reach T03 or a T02 ratio, together). So the date is a function of the union, never of sync order. For `lickClosedAt` the rule spans several items, so `mergeItem` merges only the per-item earliest value, and **the cross-item re-check runs after `mergeItems`** inside `mergeDrillItemsNow` (progress.ts:1179–1181; reached from `drillSyncNow` → `store.mergeDrillItems`, App.tsx:366–375, progress.ts:1176) **for each (lick, instrument) touched by `r.changed`** (through `lickOfItem`): if `lickStatus` is `closed` on the merged items, every item of the lick gets the earlier of its value (if set) and `qualifyingDate`, the date of the take at which the merged passes first meet the closed rule, and the newly stamped items are added to `changed` (so they get a new `rev`). The lick's remote item is re-pushed by drillSync.ts:111–112 because it now differs, which carries the date; local-only siblings are marked dirty with `markDrillDirty`. (`staleWrite` itself is a pure per-item function and runs no lick-level check; on the write path the check runs after it, in `recordDrillNow` and `setDrillItem`.) It never hangs on `mergeSynced`, whose rebuild keeps the local `drillItems` (sync.ts:69) and never sees the other device's items. The re-push (drillSync.ts:111–112) then converges the devices.
  - **A test take never writes these fields** (B12; A-PM-3 step 1).
  Fixture `badges-item-dates-second-device` (B10): 70 more passes after T01 I, then a fresh device; T01 I, T02 I and II, T03 I, D01 I, F06 and E01 (instrument) keep the earning device's dates, and F10's `chorus:` fact gives both devices the same date. **Lick cases (v13.4):** a lick closed in 3 keys on 2 sessions 4 days apart keeps its D08 date on a fresh device (and when its 3 keys were played on two offline devices, keys 1–2 on A and key 3 on B, **the merge through `mergeDrillItems`** (not `runSync`) stamps both devices with the qualifying take's date, with no further lick take). **Own-copy case (v13.6):** signed out, close a lick on key 3, then save two more takes on key 3 and one on key 1 from the same `LickTrainer` copies: `lickClosedAt` and the D08 date do not change. **Test case:** a level-test take (`extra.test`) on a lick item never stamps, and a normal closing take on an item that carries an earlier `ItemState.test` **does** stamp. **Line-lick negative case (v13.7):** technique practice in Drills.tsx on `k-bebop`, `k-vocab` or `k-harrisline` items (the families line licks reuse) never stamps `lickClosedAt` and never moves D08; a lick clean in 3 keys on one day is not counted.
- **Fresh / sight counts** read `st.channels['ear-fresh' | 'page-sight'].clean` (types.ts:1195), which **PM E0 makes novel-only** (shape key unseen, no demo; seeds per PM v6, which has no seed high-water until SM C6; transposed repeats are known; PM §3A.1).
- **Streak days** (P01, P02, P04, F20, F21 and the Longest-streak record) come from **`streakDays(p)`, normative in SPEC-TEACHER-VIEW §4.2's `streakDays` block (TV v23)**: one pure function for the visible streak and the badges, replacing `practiceDays`; its days are row days of every kind except `reward` (owner 2026-12-01: **games, level tests and practice-log entries count**), plus `stats.days`, `daily` first plays and `g:` event days; its `streakState` call takes `{ targetOn, weekStartOn }`. TV's teacher "Practice day" is a different set and is not this function. What badges add:
  - **P01** is the `best` of the same `streakState(streakDays(p), purchases, today, { targetOn, weekStartOn })` call the visible streak makes (`gemsOf`, App.tsx:550; streak.ts:92, :93, :134), so the streak shown and P01 can never disagree.
  - **Row days older than the 100-row window** reach it through `stats.days`, which holds every applied row's day (rebuilt and unioned by TV's `mergeSynced`). **`stats.days` is capped at 800 days** (`addSessionStats`, progress.ts:1578): after 800 distinct practice days a fresh device's `best` can be lower than the earning device's. The earned P01 / F21 key survives in the log (D1). Accepted; it is years away.
  - **Three device-local inputs**, with no synced carrier: the local `stats.days` marks (not its row days, which every device rebuilds), `daily` (kept from local by `rebuildProgress`, sync.ts:47) and the `g:` events (kept from local, :40, :53). A day from one of them counts on that device only, for the streak and for P01 alike, so the two readers move together. B10 exempts such days by name.
  - **The weekly target and P04's minutes are normative in TV §4.2** (v22): each `streakWeeklyLog` entry is effective **from its own day** (`targetOn(day)`), the first change **seeds** the log, the global target is the **last explicitly set pace**, and two devices' logs **merge as a union** by `from`; P04 reads **`minutesOn(course, day)`** per course from the matching `dailyMinutesLog`, seeded per course (v13.3; P04's row). So no pace or minutes change re-scores history. **Weeks start on the locale week start, dated by `weekStartLog`** (TV v23 §4.2: `weekStartOn(day)`; a change takes effect **from the next week**) for the weekly-target weeks, the **free-freeze refill**, and the weekly badges **P02 and B01** (and the Best-week record). So a Monday ↔ Sunday change never re-buckets past weeks. P01 follows all of it through the one `streakState` call.
  - **The reported `streak`** (`{ cur, best, at }`, written to the synced snapshot from this same call) is what the teacher, friends and the digest show. No badge reads another learner's streak, and P01 reads the call, not the snapshot.
  - **The Longest-streak record keeps its real best** (`streakBest`, §4).
  - **DA v11's rest-week question** (DA:1569: one missed session in a rest-day week still costs the streak after the two freezes): **accepted**. That is streak.ts's rule for the visible streak; P01 follows the visible streak by construction and never has its own rule.
  - **Fresh start:** freshStart.ts:79 copies the old practice days into `stats.days`, so the device that ran the fresh start re-earns P01, P02, F20 and F21 from pre-cutoff days. Accepted (no users; the epoch is the owner's tool).
- **`progress.resultDays: Record<day, { ms: number; n: number; id: string }>`** (P03, P04, Best week) is written by `applyResult` for every row of a kind other than `test`, `self`, `reward` and `games` (`n + 1`, `ms + durationMs`; `id` = the session id of the day's latest row by `completedAt`, used only as P03 / P04 card evidence, §2.2). The day key is the local day of `completedAt` in the evaluating device's zone (two devices in different zones may key one row differently, an accepted and stated edge). `rebuildProgress` (sync.ts:35) re-applies **every** server row, which the paged download now delivers, so the map is complete on every device. The B10 fixture has 1,200 server rows on a fresh device.
- **`progress.resultAreas: Record<month, Partial<Record<DomainId, number>>>`** (P05 and the challenge card, through `challengeMonth`) is written by `applyResult` beside `resultDays`: for every row of a kind other than `test`, `self` and `reward`, `+1` per `countedItem` item (engine/stats.ts:314) with `it.correct`, under its area `domainOf(it.skill)` (engine/stats.ts:325, as `addItems` does), keyed by the **local month of `completedAt`** in the evaluating device's zone (the same accepted cross-zone edge as `resultDays`). A game row, a `techResult` row (`items: []`, App.tsx:2268–2275) and a companion reward row (D20) add nothing. Its class is TV's (`'rebuilt'`, SPEC-TEACHER-VIEW §4.2, v20), so `mergeSynced` builds it from the full row set (completeness below). Fixture `badges-p05-over-100` (§3.5 B10).
- **`progress.firstRow: Partial<Record<CourseId, { at: string; id: string }>>`** (F01) is written by `applyResult`: for every row of a kind other than `test`, `self` and `reward`, it keeps per `rowCourse(r)` the row with the earliest `completedAt` (the smaller `sessionId` on a tie). Class `'rebuilt'` (TV §4.2, v20). A course practised long ago keeps its first row after any number of newer rows, on every device. Fixture `badges-f01-old-course`.
- **Completeness of the row aggregates** (`resultDays`, `resultAreas`, `firstRow`, `finePitch`). They are rebuilt, so they are complete over every row the server holds **or the device still keeps**. A row that leaves the 100-row `history` (progress.ts:897) before it is uploaded (signed out, or offline for 100 rows) would drop out of all four at the first sync, while HEAD's `statsDays` keeps it. **The keep-until-confirmed `history` trim is normative in SPEC-TEACHER-VIEW §4.2** (TV v20: a window-free `confirmedIds` set; the trim keeps the newest 100 and never drops an unconfirmed row; at most 500 unconfirmed rows, the oldest beyond that dropped as a stated loss; a refused row leaves at the normal trim; `history` ≤ 600 rows). So the aggregates are complete for a signed-out or offline device up to that cap. Badges add the fixture `badges-signed-out-150-then-sign-in` (B10). Max-merging the aggregates against the local copy was rejected: neither copy is a superset, so it undercounts and differs by device.
- **A row's course** is local-only (no server column; sync.ts:11–24, cloud.ts `toRow` / `fromRow`), so badges derive it with `rowCourse(r)`:
  - test rows: `testOf(r.sessionId).course` (normative in SPEC-TEACHER-VIEW §4.2 step 5; the Ear test is always `ear`);
  - `my-song-<c>`: c;
  - `vocal*`: voice;
  - lesson and topic rows: **the course whose path catalogue holds `r.lessonId`** (`stepCatalogue`, path.ts), so voice's 10 and keys' 4 lesson steps are not mistaken for Ear (m4);
  - technique rows: `techOf(r.sessionId)`, the strict parser `^tech-(keys|guitar|bass|drums)-\d{1,16}$` for the session id `techResult` writes from v7 on (`tech-<course>-<ts>`, the active course at the exit). **The 10 live legacy `tech-<ts>` rows give null** and count for no course-scoped badge. Accepted, not defaulted to keys.

  Otherwise the row is null and counts for no course-scoped badge.
- **Events**: always `practiceEvents(p)` (A-PM-3 step 8): no `set`, no `test`.
- **Items**: the badge views parse `ItemState` fields themselves (family, key, hands, kind by family shape). They never use `techniqueOf` / `cleanItemsOf`, which PM v4 §8.1 deletes.

**Fact templates.**
- Placeholders: `{item}` `{key}` `{bpm}` `{n}` `{course}` `{area}` `{date}` `{level}` `{lick}` `{tune}` `{piece}` `{unit}` `{topic}` `{friend}` `{phrase}`.
- Dynamic names (`{item}`, `{level}`, `{tune}`, `{piece}`, `{lick}`, `{phrase}`, `{unit}`, `{topic}`) render inside `<span data-name>`, and numbers inside `<bdi dir="ltr">`.

### 1.2 Verification notes (v1's, confirmed by the review, plus round-1 additions)

| Item | Finding on HEAD | Result |
|---|---|---|
| `RL`, `:contrary` | `itemIdOf` (generate.ts:395, motion :399); `scales:scale:0:RL:contrary:o2` (level 4, generate.ts:6120) | correct |
| drum ids | `${family}:${kind}:${option}` with `kind = ${level}:${name}` (drums.ts:114, :939), e.g. `d-rock:1:rock:0`; every drum item is `hands: 'RL'` (drums.ts:933) | the parser keeps `kind` as two segments; F04 never reads drums |
| piano families | `catalog()` (generate.ts) is the piano catalogue; `guitarCatalog()` (drills/guitar.ts) holds `g-` / `b-` / `d-` | F04 / F05 use `PIANO_FAMILIES = new Set(catalog().map((f) => f.id))` |
| licks | `lickItemId` (licks.ts:519): line licks (`src`) reuse the source drill's item id on piano; others are `lick:<id>:<inst>:<key>`. `LICKS` (licks.ts:187) has 39 entries | F12 goes through `lickItemId`; **D08 through PM's `lickStatus` and `lickClosedAt`** (v13.4); `lickLadder` (statusLadder.ts:119) stays for D02's `fingers` rung |
| ladders | `levelLadder` (statusLadder.ts:114), `lickLadder` (:119), `pieceLadder` (:132), `inMyLanguage` (vocab.ts:75) | readable, pure |
| fixed-seed voice sight | `SIGHT(1, 11, 72, 1050)` … (vocal.ts:1205–1211): fixed melodies | voice leaves F06 / E02 (R5) |
| level-test takes | full `applyTake` + `drillEvents` + XP (Drills.tsx:3358–3359, :3423–3424; ladder.ts:119; events.ts:233–238); no `set`, no test flag | A-PM-3 |
| history cap | `history` ≤ 200 entries (ladder.ts:166) | new `ItemState.firstClean` |
| `pitchCents`, `steadySec` | never written | B0: `steadySec`; fine pitch moves to `finePitch` (E05) |
| piece memory | the memo steps are hand-ticked (`toggleMemoStep`, practiceMethod.ts:259–272) in device-local `tt.tuneMemo.v1` (:279–281). The piece coach has "no memory or by-ear presentation" (Pieces.tsx:300 comment): every chunk is read from the score. Its whole-piece chunk is the `join` from bar 0 to the end (piece/coach.ts:291, :426) | R03 needs the new measured "From memory" run (D14) |
| Pitch Memory log | one entry per local day (`pitchMemory` replaces the day's entry, progress.ts:1194); `counts.pitchMemoryCents` is a min over single trials (:1209); the log is device-local in sync (sync.ts:68) | E04 = a 7-entry median, per device |
| tx items | `tx:L<n>` carries no instrument or course (badges.ts:719) | F11 / E03 are global |
| raw event readers | listed in A-PM-3 step 8 (`grep -rn "\.ratingEvents\b" src`) | `practiceEvents()` |

**Supply on HEAD** (scratchpad `badges/supply.ts`, `supply2.ts`, `supply3.ts`; the reviewer's `review2/cnt.ts` for the path; run with rolldown):

| Course | Fresh-ear shapes (`patternIdOf` over `D4_EAR_FAMILIES`) | Sight shapes (`READ_FAMILIES`) | 12-key technique levels | Standards / all pieces (`REPERTOIRE`) |
|---|---|---|---|---|
| keys | 51 (612 items) | 59 (708 items) + 1 seeded dose per practice day (channelPlan.ts `sightDrill`) | 733 | 22 / 36 |
| guitar | 54 (648) | 17 (193) | 367 | 14 / 23 |
| bass | 59 (686) | 42 (482) | 414 | 16 / 24 |
| drums | 29 | 42 | 0 | 8 / 13 |
| voice | — | — (R5) | — | 7 / 14 |
| ear | — | — | — | 7 / 12 |

**Drum sight.** PM v4 row 4 adds the `d-notation` (16 shapes) and `d-indep` staff items (≤ 27) to `d-read`'s 42. The drum tiers below use 42, the safe lower bound.

`LICKS` = 39 per instrument (piano, guitar, bass, voice; `LickInstrument`, licks.ts:19), plus own licks. `TX_LEVELS` = 9 (transcribe.ts:34–44). `IMPROV_LEVELS` = 14 (charts.ts:377). Verified course games: ear 30, keys 22, guitar 16, bass 12, drums 11, voice 9 (`COURSE_GAMES`, courseRows.ts:24).

**Path supply** (`buildPath(courseBase(c, 'student', [], jazz))`, all eligible steps, jazz pack off, which is the lower bound):

| Course | Path steps (buildPath `total`; eligible: keys 452, guitar 262, bass 296, voice 188) | Concept steps (kinds `topic` + `lesson`) | Topic steps | Units at the longest unit length (10: `UNIT_LEN` path.ts:281, `unitLenOf` :282) |
|---|---|---|---|---|
| ear | 475 | 466 (437 + 29) | 437 | 47 |
| keys | 456 | 51 (47 + 4) | 47 | 45 |
| guitar | 266 | 37 (33 + 4) | 33 | 26 |
| bass | 301 | 33 (30 + 3) | 30 | 30 |
| voice | 191 | 30 (20 + 10) | 20 | 19 |
| drums | 225 | 12 (12 + 0) | 12 | 22 |

**Full-week supply (B01).** A full week needs a novel take in each fresh-only area (By ear, Sight-reading), so the supply of full weeks is the smallest fresh supply among the course's fresh-only areas that have no seeded daily dose:

| Course | Full-week supply |
|---|---|
| keys | ear 51 (piano reading has a daily dose) |
| guitar | sight 17 |
| bass | sight 42 |
| drums | ear 29 |
| Ear | unbounded (cold trials) |
| voice | 0 today: the voice Sight-reading area has no fresh source (R5; SM C9 plans one), so B01 is off on voice until it exists |

### 1.3 The 70 definitions

#### F · Firsts (21; hidden; single; `feed: 'never'`)

v14: F22–F25 are defined in §12.3.

| id | en / he | Courses | Trigger | Fact (en) |
|---|---|---|---|---|
| F01 | First Session / אימון ראשון | instance per course | `firstWinCourses(settings.courseStart)` includes c (courseStart.ts:565), or **`progress.firstRow[c]`** exists (§1.1: the earliest non-`test`, non-`self`, non-`reward` row per `rowCourse`, rebuilt from every row, so it never depends on the 100-row window; never the local `course` field). The date is the **earlier** of `firstRow[c].at` and `courseStart[c].tasteDoneAt` (written by `markTasteDone`, courseStart.ts:112), so every device picks the same one. The card evidence is `row:<id>` when `firstRow` gives the date; **an F01 dated by `tasteDoneAt` never cards** (it has no evidence id, and `set:` does not list `courseStart`), and gets the dot only. **A level test alone gives no F01** | "{course} · {date}" |
| F02 | Clean Take / ביצוע נקי | keys, guitar, bass, drums | some item of the course with clean(st), dated by the earliest `firstClean.at` | "{item} · ♩{bpm} · {date}" |
| F03 | First Closed / נסגר ראשון | all (instance) | instruments: some item with `closedAt` (dated by the earliest); voice: `badgeFacts` `vocal:<level>` rows non-empty (D17); Ear: a step at closed (PM §5.1) | "{item} · {date}" |
| F04 | Hands Together / ידיים יחד | keys | an item with `PIANO_FAMILIES.has(st.family)`, `st.hands === 'RL'` (types.ts:1171) and clean(st) | "{item} · {key} · ♩{bpm} · {date}" |
| F05 | Contrary Motion / תנועה נגדית | keys | as F04, and `st.itemId.split(':')` includes `'contrary'` | "{item} · {key} · ♩{bpm} · {date}" |
| F06 | First Sight / מבט ראשון | keys, guitar, bass, drums | some item with `channels['page-sight'].at`, dated by the earliest | "{item} · {date}" |
| F07 | First by Ear / לראשונה בשמיעה | keys, guitar, bass, drums | some item with `channels['ear-fresh'].at` (`D4_EAR_FAMILIES`, channel.ts:15), dated by the earliest | "{item} · {date}" |
| F08 | From Memory / מהזיכרון | keys, guitar, bass, drums | some item with `channels.unaided.at` (statusLadder.ts:86), dated by the earliest | "{item} · {date}" |
| F09 | All Twelve Keys / בכל 12 הסולמות | keys, guitar, bass | a level whose items (keys × specs) all have `closedAt` in all 12 keys, dated by the latest (§1.1); **a lick with the "all 12 keys" mark (`keys12`, PM v12 §5.1) counts as one level** | "{level} · {date}" |
| F10 | First Chorus / כורוס ראשון | keys, guitar, bass, voice | **`badgeFacts` `chorus:<level>`** (rule `first`, `at` = the take), written by the improv score writer (App.tsx:4972) inside an `updateProgress` section whenever **score ≥ 0.9 and no `chorus:<level>` key is in the cache**, gated outside the `improvBest` comparison (`score > improvBest[level]`, so a stale remote `improvBest` cannot block it), with its `fact:` evidence id, then put (§2.3). `settings.improvBest` (a remote-wins settings key, progress.ts:550) is read for display only, never for the earned test; voice: a `v-scat` level (voiceFamilies.ts:556) in `badgeFacts` `vocal:<level>` rows | "{level} · {date}" |
| F11 | First Transcription / תמלול ראשון | **global** (one key; shown in keys, guitar, bass and ear, because `tx:L<n>` carries no course) | a clean `tx:L<n>` item (badges.ts:719 pattern) | "{level} · {date}" |
| F12 | First Lick / ליק ראשון | keys, guitar, bass, voice | some `LICKS` l and key k with clean(`items[lickItemId(l, inst, k)]`) (licks.ts:519) | "{lick} · {key} · {date}" |
| F13 | First Standard / סטנדרט ראשון | all (instance) | `repertoireOf(p)[c].standards` ≥ 1 (rankBadges.ts:16; repertoire.ts:361) | "{tune} · {date}" |
| F14 | First Barre / ברה ראשון | guitar | a clean `g-chords` item of kind `barre-check` | "{item} · {date}" |
| F15 | Bend in Tune / בנד מדויק | guitar | a clean `g-lead` item of kind `bend` / `prebend` (badges.ts:785) | "{item} · {date}" |
| F16 | Walking Line / קו מהלך | bass, guitar | a clean `b-walk` / `b-up-walk` item whose kind ≠ `two-feel`, or `g-bass` kind `walking` | "{item} · ♩{bpm} · {date}" |
| F17 | First Groove / גרוב ראשון | drums | a clean item of `d-rock`, `d-funk`, `d-shuffle`, `d-jazz`, `d-latin`, `d-mideast`, `d-prog`, or `d-first` with kind `5:rock`. `d-song` (form) is out. `d-brush` and `d-oddtempo` are left out on purpose: they come after a first groove, so the course-change checklist must not flag them | "{item} · ♩{bpm} · {date}" |
| F18 | Phrase in Tune / משפט מדויק | voice | a `v-pitch` / `v-songs` level (voiceFamilies.ts:537, :539) in `badgeFacts` `vocal:<level>` rows | "{level} · {date}" |
| F19 | First Dictation / הכתבה ראשונה | ear, voice | one session (event-id prefix) with ≥ 4 non-`set`, non-`test` events of skill `dictation`, ≥ 80 % correct | "{n} right · {date}" |
| F20 | Three Days Running / שלושה ימים ברצף | all | three consecutive `streakDays` days (§1.1) | "{date}" |
| F21 | Back at It / חוזרים לשגרה | all | a `streakDays` day d0 whose previous one is ≥ 8 days earlier, with another `streakDays` day in [d0 + 1, d0 + 6]; never the first-ever day | "After {n} days away · {date}" |

#### L · Levels (6; composed names except L05 / L06; never in "Next up"; +100 XP stays with the level-up event, PM §2.8)

| id | Name | Courses | Trigger | Tiers | Fact |
|---|---|---|---|---|---|
| L01 | **First steps:** `<AxisName> · LEVEL_WORDS.first` ("Technique · First steps" / "Technique · צעדים ראשונים"). Hidden | instance `<course>:<area>` | `LevelUp` id `<course>:<area>:0` in `ax:<course>:log:level` (PM §2.8). Also when a measured jump passes through Level 0. **Never from placement** (a `placedTier` change is not a LevelUp) | single | "{item} · {date}" (from `rests[0]`) |
| L02 | `<AxisName> · levelLabel(n)` | instance `<course>:<area>:<n>`, n = 1 … top | `LevelUp` `<course>:<area>:<n>`; a measured jump awards every level passed through | instance | "{item} · ♩{bpm} · {date}" (from `rests[0]`) |
| L03 | `<Course> · levelLabel(n)` | instance `<course>:<n>`, **n ≥ 1** (a course rise to Level 0 is L01's and PM's SessionEnd line) | `courseHW` rose to n (PM §2.3) | instance | "{k} areas there · {date}" / "‏{k} תחומים ברמה · {date}" |
| L04 | `LEVEL_WORDS.allAreas` with n = 1 ("Every area at Level 1", PM v4 §6.12) | instance per course | every counted area (PM §2.3) has level ≥ 1 | single | "{course} · {date}" |
| L05 | Area Peak / פסגת תחום | instance `<course>:<area>` | `AreaLevel.level === top` (8; voice 7) | single | "<AxisName> · {date}" |
| L06 | Two Courses / שני קורסים | all | `courseHW` ≥ 1 in 2 / 3 courses. `count`, supply 6 courses: 0.6 × 6 = 3.6, so the v3 tier III (4 courses) is dropped | I 2 · II 3 | "{course}, {course} · {date}" |

#### P · Persistence (5; tiered; `effort: true`)

| id | en / he | Trigger | Tiers | Fact |
|---|---|---|---|---|
| P01 | Streak / רצף | `streakState(streakDays(p), settings.purchases, today, { targetOn, weekStartOn }).best` (streak.ts:92; `targetOn` from `settings.streakWeeklyLog`, `weekStartOn` from `settings.weekStartLog`, TV v23 §4.2), **the same call as the visible streak** (§1.1) | 7 · 30 · 100 · 365 days | "{n} days · {date}" |
| P02 | Steady Weeks / שבועות יציבים | locale weeks (`weekStart`, TV v22 §4.2) with ≥ 3 `streakDays` days | 3 · 12 · 26 · 52 (AB's tier I 4 → 3: harness, §7.3) | "{n} weeks · {date}" |
| P03 | Hours Played / שעות נגינה | Σ `resultDays[d].ms` / 3.6 × 10⁶. **`resultDays`** (new, §1.1) is written in `applyResult` from each row's `durationMs` for kinds other than `test`, `self`, `reward` and `games`, the same rows and durations `resultMsByDay` reads (engine/resultMinutes.ts:41). `rebuildProgress` re-applies every server row, which the paged download (`syncProgress`, `RESULT_PAGE` 500) delivers, so the map is synced-derived and independent of the local `history` list's length. **`statsDays.am` (v2–v3) is dropped**: per-device minutes never reach P03 | 5 · 25 · 100 · 500 h | "{n} hours · {date}" |
| P04 | Full Sessions / אימונים מלאים | **days whose measured minutes reach the plan, per course** (v13.3; TV §4.2, DA's per-course pace): `streakDays` days on which, **for some course**, `resultDays[d].c[course].ms` ≥ 0.8 × **`minutesOn(course, d)`** (TV §4.2, from the synced `dailyMinutesLog`, seeded per course; with no log entry for the course, its preset default `pace[course].minutes`, else `dailyMinutes`). `c[course]` is `resultDays`' per-course split, rebuilt by `applyResult` through `rowCourse` (synced fields only; course-less legacy rows count for no course). `sessions` (progress.ts:150) are device-local until the DB stores them (sync.ts:76), so they are not read | 30 · 90 · 200 · 365 | "{n} full days · {date}" |
| P05 | Monthly Challenges / אתגרי החודש | months whose challenge tier is ≥ 1, from **one function, `challengeMonth(p, month)`**, which **the visible challenge card (Badges.tsx:112) and `completedChallenges` (ranks.ts:401) also call**, so badge and card agree by construction.<br>**Months:** the union of the `resultAreas` months, the `chal:<month>:*` months and the `chalwon:` months (HEAD enumerates `statsDays` months, which no longer feed it).<br>It counts the month's correct answers in that month's challenge area (`challengeFor(month).area`, ranks.ts:380) from:<br>• **row answers:** `progress.resultAreas[month][area]` (§1.1);<br>• **local event answers:** Σ over devices of the `badgeFacts` keys `chal:<month>:<device>`. Each device writes only its own key, at **all five local `statsAfterEvents` writers**: `recordGameRounds` (progress.ts:1025), `recordDrillNow` (:1066), `recordGame2` (:1219), `recordRatingEvents` (:1289; Licks `onUsed`, App.tsx:4803, and the other UI calls) and `recordTrueFalse` (:1305). **Inside the writer's own section, per month:** for each local month m present in the writer's deduplicated set (`fresh` at :1022, :1063, :1286, :1298; the filtered `evs` at :1213), `chal:<m>:<device>` += that set's `countedItem` practice events whose month is m and whose area is `challengeFor(m).area`, computed against the section's own `p`; `month:<m>` is appended for each such m. An event's month is the **local month of its `at`** (as `addItems`' `localDay(at)`), not the month of the write, so a batch across midnight on the last day of a month writes two keys. The put sends the cache values. A retried write or a staleWrite replay adds nothing. **There is no separate device counter**: v7–v8's `toneturn.chalOwn` is dropped. Practice events only (never `test` or `set`);<br>• **closed months:** `chalwon:<month>`.<br>**Evidence date:** tier k's crossing date is the k-th qualifying month as max(`<month>-01`, `PROGRESS_CUTOFF`) (§2.1), the same on every device. The card id is `month:<m>` (§2.2).<br>`statsDays.byArea` is no longer read for challenges. Test takes never reach it (A-PM-3 step 4) | 1 · 4 · 8 · 12 | "{n} months · {month}" (for example "Nov 2026") |

#### T · Tempo (5)

| id | en / he | Courses | Trigger | Tiers | Fact |
|---|---|---|---|---|---|
| T01 | At Target Tempo / בטמפו היעד | keys, guitar, bass, drums | closed items. `count`; supply = the course's items: keys 33,915, guitar 19,042, bass 11,447, **drums 708** (review3 `cnt3.ts`) | keys, guitar, bass 25 · 100 · 250 · 500; **drums 25 · 100 · 250** (0.6 × 708 = 425 drops IV) | "{n} exercises · {date}" |
| T02 | Tempo Climb / טיפוס בטמפו | keys, guitar, bass, drums | max over items of `cleanBpm / firstClean.bpm`, counting only items whose record day is **≥ 14 days after** `firstClean.at` (new `ItemState.firstClean`, B0). The default start is target ÷ 1.25 (`DEFAULT_TARGET_FACTOR`, targetTempo.ts:9) and the coach's cap is 1.6 × target (`OVER_MAX`, coach.ts:143), so the ratio is ≤ 2.0 on default items | ×1.4 · ×1.8 (v4's ×2.5 dropped: unreachable on default items) | "{item} · ♩{from} → ♩{bpm} · {date}" |
| T03 | Beyond the Target / מעבר ליעד | keys, guitar, bass | closed items with `cleanBpm` ≥ 1.25 × `targetBpm`. **Source:** above-target takes come from the coach's `over` mode (coach.ts:143 `OVER_MAX` = 1.6, cap :357), entered past the last step of an item (:619–637). Every closable item can enter it, so supply = closable items (thousands per course, §1.2) | 1 · 10 · 50 · 150 | "{item} · ♩{bpm} · {date}" |
| T04 | Chord Changes / החלפות אקורדים | guitar | `changesPerMin` (badges.ts:771) | 30 · 45 · 60 a minute | "{n} a minute · {date}" |
| T05 | Rudiment Speed / מהירות רודימנטים | drums | `badgeFacts.rushBpm` (max), mirrored from `counts.rushBpm` (progress.ts:1206). `ordinal`; Rush rounds step up without a cap (rudimentRush.ts:170) | ♩100 · 120 · 140 | "♩{bpm} · {date}" |

#### D · Depth (8)

v14: D09–D11 are defined in §12.3.

| id | en / he | Courses | Trigger | Tiers | Fact |
|---|---|---|---|---|---|
| D01 | Around the Keys / סביב הסולמות | keys, guitar, bass | levels whose items (keys × specs, plan.ts:133) all have `closedAt` in all 12 keys, plus licks with `keys12` (PM v12 §5.1), counted once closed and dated by the latest `closedAt` (§1.1; supply 733 / 367 / 414 levels + 39 licks) | 3 · 10 · 30 · 60 | "{n} exercises in 12 keys · {date}" |
| D02 | In the Fingers / באצבעות | keys, guitar, bass, drums | units that have **ever** reached the `fingers` rung: **every item of the unit, in every key, has `closedAt` and `channels.unaided.at`** (set-once, §1.1; the live `keyedLadder` rung, statusLadder.ts:86–96, can turn off after a `targetBpm` rise and is not read), dated by the latest of those dates over the unit's items: `levelLadder` and `lickLadder`. `keyedLadder` lights `fingers` over any key count (statusLadder.ts:92–98), so **every** technique level counts. **`pieceLadder` is out** (D14). `count`; supply = the course's technique levels + `LICKS` on its instrument: keys 748 + 39, guitar 397 + 39, bass 444 + 39, drums 226 | 1 · 5 · 20 · 50 | "{item} · from memory · {date}" |
| D03 | In My Language / בשפה שלי | keys, guitar, bass | licks with `inMyLanguage(settings.lickBook.uses, id)` (vocab.ts:75) | 1 · 5 · 12 · 20 (≤ 0.6 × 39) | "{lick} · {date}" |
| D04 | Your Phrase / המשפט שלכם | keys, guitar, bass | own `enc-` phrases with `phraseRank` ≥ 5 (encore/phrase.ts:592); supply = own phrases (unbounded) | 1 · 3 · 10 · 25 | "{phrase} · all keys · {date}" |
| D05 | Even Hands / ידיים אחידות | keys | `badgeFacts.evenCvTarget` (min), mirrored from the new `counts.evenCvTarget`. That counter is written only from clean piano `RL` practice takes at ≥ 95 % of `targetBpm` (progress.ts:1059 rule replaced; `m` gains `bpm`). `evenCv` is no longer read. **Earned anew:** nothing seeds it, because `history[].cv` is not shown to be the same measure as `m.cv`. `ordinal` (cv ≥ 0) | ≤ 4 % · ≤ 3 % · ≤ 2 % (lowerBetter) | "{n} % apart · {item} · {date}" |
| D06 | Neck Positions / מצבים על הצוואר | guitar | value = the highest k such that: k ≥ 1, the 5 minor-pentatonic boxes clean in one key (badges.ts:791); k ≥ 2, also the 5 CAGED positions in one key (:794); k ≥ 3, both in 3 keys; k = 4, both in 6 keys | I–IV | "{key} · {date}" |
| D07 | Barre, Six Keys / ברה בשישה סולמות | guitar | the `g-barre` rule (badges.ts:799) | single | "{n} keys · {date}" |
| D08 | Lick Vocabulary / אוצר ליקים | keys, guitar, bass, voice | distinct `LICKS` whose **lick status is `closed`** (PM v12 §5.1, M3: a clean take at its target tempo in ≥ 3 keys on ≥ 2 sessions ≥ 3 days apart; the 0–5 lick stars are retired and no badge reads them), counted once closed and dated by its set-once **`lickClosedAt`** (§1.1) | 5 · 12 · 20 (≤ 0.6 × 39) | "{n} licks · {date}" |

#### C · Path (3)

| id | en / he | Courses | Trigger | Tiers | Fact |
|---|---|---|---|---|---|
| C01 | Concepts Learned / מושגים במסלול | all (instance) | concept steps (path kinds `topic` and `lesson`) whose PM §5.1 status is `near` or `closed`. **`pathFacts.tests` (path.ts:136, jump-ahead "✓ by test") and `placementUnlocks` (progress.ts:113) never count**. `supply` = eligible concept steps of the course with the pack state off (§1.2) | ear 20 · 60 · 120 · 250; keys 10 · 20 · 30; guitar 8 · 15 · 22; bass 8 · 12 · 19; voice 5 · 10 · 18; drums 3 · 7 | "{n} concepts · {date}" |
| C02 | Units Sealed / יחידות חתומות | all (instance) | `settings.pathFacts.sealed` (path.ts:141) under PM §5.3. `supply` = ⌊eligible steps ÷ 10⌋ (the longest unit: `UNIT_LEN` path.ts:281, `unitLenOf` :282), pack state off | ear 3 · 10 · 25; keys 3 · 10 · 25; guitar 3 · 8 · 15; bass 3 · 8 · 15; voice 3 · 6 · 10; drums 3 · 8 · 12 | "{unit} · {date}" |
| C03 | Topics Secured / נושאים מבוססים | ear, voice | topic-levels at closed (3★ and secured, PM §5.1). **Ear reads the Ear course's topic steps** (437); **voice reads the voice course's own topic steps** (20), never the Ear course's | ear 5 · 20 · 60 · 150; voice 3 · 6 · 12 | "{topic} · {date}" |

#### B · Breadth (1)

| id | en / he | Courses | Trigger | Tiers | Fact |
|---|---|---|---|---|---|
| B01 | Full Week / שבוע מלא | keys, guitar, bass, drums, ear (instance per course); **not voice** until a voice sight source exists | locale weeks in which every counted area of c got ≥ 1 measured practice take or answer. Area from SM `axes.ts`; days from `passLog` / `history` (items, synced), `practiceEvents(p)` dates (synced rows), Ear cold trials. Kind-`test` rows and test takes never count. Known channels don't count for the By ear / Sight-reading areas. `count`, supply = the full-week supply of §1.2 (Ear: `'unbounded'`, D13) | keys 1 · 8 · 26; guitar 1 · 4 · 8; bass 1 · 8 · 20; drums 1 · 8 · 15; ear 1 · 8 · 26 · 52 | "Week of {date}" |

#### R · Pieces & songs (4; header "Pieces & songs" / "יצירות ושירים")

| id | en / he | Courses | Trigger | Tiers (per course, ≤ 0.6 × supply) | Fact |
|---|---|---|---|---|---|
| R01 | Standards / סטנדרטים | all (instance) | `repertoireOf(p)[c].standards` (repertoire.ts:394) | keys 3 · 6 · 12; guitar 3 · 5 · 8; bass 3 · 6 · 9; drums, voice, ear 2 · 4 | "{tune} · {date}" |
| R02 | Advanced Piece / יצירה מתקדמת | all (instance) | `repertoireOf(p)[c].advanced` ≥ 1 | single | "{piece} · {date}" |
| R03 | By Heart / בעל פה | keys (the piece coach is the piano's) | **A measured whole-piece run from memory** (D14): a clean take of the coach's whole-piece chunk (the `join` from bar 0 to the last bar, piece/coach.ts:291, :426) at ≥ the piece's target tempo, played with the score hidden through the new **"From memory" run** (B7), and recorded in **`badgeFacts` `piece:<pieceId>` rows** (the `badgeFacts` table: `first` row, `max` bpm). The memo checklist never counts. **Off the shelf until the run lands** (B7). `count`, `'unbounded'` (own pieces) | 1 · 3 · 10 | "{piece} · {n} bars · {date}" |
| R04 | My Song / השיר שלי | all (instance) | `lessons['my-song-<c>'].share` ≥ 0.85 (new; `applyResult`, progress.ts:866, rebuilt from rows), or voice: 1308 (voiceFamilies.ts:397) in `badgeFacts` `vocal:<level>` rows | single | "{tune} · {date}" |

#### E · Hearing & reading (6; header "Hearing & reading" / "שמיעה וקריאה בתווים")

| id | en / he | Courses | Trigger (novelty rule) | Tiers (per course) | Fact |
|---|---|---|---|---|---|
| E01 | Fresh Ears / אוזן רעננה | keys, guitar, bass, drums, ear | instruments: items with `ear-fresh` clean ≥ 1, dated by `channels['ear-fresh'].at` (novel-only under PM E0; §1.1). **Ear course:** correct cold trials (PM §3.2: the first 5 trials of a skill / contrast after ≥ 8 h), non-`set`, non-`test` | keys 5 · 15 · 30; guitar 5 · 15 · 30; bass 5 · 15 · 35; drums 5 · 10 · 17; **ear 100 · 500 · 1,500 · 4,000** (about 18 correct cold trials per 30 minutes) | "{n} fresh · {date}" |
| E02 | Read at Sight / קוראים ממבט ראשון | keys, guitar, bass, drums | items with `page-sight` clean ≥ 1, dated by `channels['page-sight'].at` (§1.1). **Not voice** (R5), **not Ear** (no Ear-course source) | keys 25 · 100 · 250 (59 shapes + 1 dose a practice day); guitar 3 · 6 · 10; bass 5 · 12 · 25; drums 5 · 12 · 25 | "{n} at sight · {date}" |
| E03 | Transcription / תמלול | **global** (one key; shown in keys, guitar, bass and ear) | max n of clean `tx:L<n>`. `ordinal`, max = `TX_LEVELS` = **9** (transcribe.ts:34–44) | L2 · L4 · L6 · L8 | "{level} · {date}" |
| E04 | Pitch Memory / זיכרון גובה | ear, voice | **A sustained result:** the lowest median of `\|cents\|` over any 7 consecutive entries of the Pitch Memory log (one trial per local day; `pitchMemory`, progress.ts:1194; `doneOn`, PitchMemory.tsx:83). The device that logs an entry computes it and mirrors the best into **`badgeFacts.pitchMemoryBest: { v, at }`** (merge: min `v`, its `at`). The log itself is device-local (sync.ts:68), so 7 entries means 7 days played on one device. `ordinal` (cents ≥ 0) | ≤ 30¢ · ≤ 20¢ · ≤ 10¢ (lowerBetter) | "{n}¢ over 7 days · {date}" |
| E05 | Fine Pitch / גובה עדין | ear, voice | **Guess-corrected:** per fine-pitch level L (topicsEar.ts:12–31, a 2-choice question), a new synced `progress.finePitch: Record<L, { n: number; k: number; days: string[] }>`. It is written in `applyResult` (progress.ts:866) from first-try items whose tag matches `^choice:fine-pitch:(\d):` (`questionTag`, lesson.ts:1991); placement and `test` rows are skipped. It is `'rebuilt'` from rows (TV `PROGRESS_FIELD_CLASS`); no per-field merge. **A level counts when n ≥ 20, on ≥ 2 days, and the Wilson 95 % lower bound of k / n ≥ 0.75**, tested on the trials in `completedAt` order. `applyResult` stores **`finePitch[L].at` once**, when the rule first holds; once set, level L counts for good, so E05 never falls, and its date is that `at`. `rebuildProgress` re-applies rows in `completedAt` order (`mergeResults` sorts, sync.ts:15), so every device gets the same `at`. A pure guesser (p = 0.5) passes with probability < 0.1 %. Value = [50, 25, 10][L − 1]¢ for the highest such L. Replaces the v2 `counts.pitchCents` rule | ≤ 50¢ · ≤ 25¢ · ≤ 10¢ | "{n}¢ · {date}" |
| E06 | Weekly Puzzle / החידה השבועית | all | `progress.puzzles` entries with a medal (progress.ts:107) | 4 · 12 · 26 · 52 | "{n} puzzles · {date}" |

#### V · Voice (4)

| id | en / he | Trigger | Tiers | Fact |
|---|---|---|---|---|
| V01 | Singer's Path / דרך הזמר | **cumulative:** tier k needs the refs of milestones 1 … k all in **`badgeFacts` `vocal:<level>` rows** (level → first pass date; union, earliest; mirrored by `recordVocal`, progress.ts:1315, whenever `vocal.passed` grows). I [1303], II + [703, 1104, 405], III + [1405, 1503], IV + [1407, 1504, 307] (badges.ts:939–944). Passing III's refs alone gives nothing. `ordinal`, max 4 milestones | I–IV | "{level} · {date}" (milestone names: Song singer · Musician singer · Jazz singer · Jazz artist / זמר שירים · זמר מוזיקאי · זמר ג׳אז · אמן ג׳אז) |
| V02 | Steady Note / צליל יציב | `badgeFacts.steadySec` ≥ 8 (max), written by `recordVocal` (progress.ts:1315): max `m.duration` with `m.stability` ≤ 12 | single | "{n} s · {date}" |
| V03 | Octave in Tune / אוקטבה מדויקת | `badgeFacts.vocalOctave` ≥ 0.8 (max), mirrored from `vocal.best['v8-3']` | single | "{date}" |
| V04 | Range Mapped / מנעד ממופה | `badgeFacts.rangeNotes` ≥ 5 (max), mirrored from `Object.keys(vocal.rangeMap).length` | single | "{date}" |

#### G · Games (2)

| id | en / he | Courses | Trigger | Tiers | Fact |
|---|---|---|---|---|---|
| G01 | Course Games / משחקי הקורס | instance per course | ≥ 3 games of `COURSE_GAMES[c]` (courseRows.ts:24) at `badgeFacts` `game:<game>` ≥ tier index 2 / 4 / 5. That mirror (max) is written whenever `gameTiers[game].cleared` rises; the same rule as `tiersCleared` (gameTiers.ts:1296, `DynName` `'mp'` / `'f'` / `'ff'`). `ordinal`, max Stage 6; and ≥ 3 verified games per course (B11) | Stage 3 · 5 · 6 in 3 games | "{n} games · {date}" |
| G02 | (none; `stageLabel(n)`) | per game | `gameClearedIndex` (gameBadges.ts:81) ≥ 2 / 4 / 5 | Stage 3 · 5 · 6 | game page only (D7) |

#### S · Together (5)

| id | en / he | Trigger | Tiers | Fact |
|---|---|---|---|---|
| S01 | Friends / חברים | friends in `toneturn_friends()` with `relation = 'friend'`, each with its **`since`** (the friendship's `created_at`, the request date; served by SPEC-SOCIAL v2.6 §3.1, friends only). Tier k is dated by the k-th smallest `since`. **Carrier:** `badgeCtx` and `evaluateBadges` take a fourth input, `social: BadgeSocial` (§2.1), read from a device cache **`toneturn.friendsSince:<userId>`** (KV, keyed by user) that `listFriends` (social.ts:47–53; callers Friends.tsx:57, GrooveOff.tsx:82) refreshes. **A refresh runs a `'sync'` evaluation** (never a card). Offline, the user's last cache is used; signed out there is none, and earned keys stay. The cache and `toneturn.factsRefused:<userId>` are **cleared on sign-out and by the client fresh start**, so a second account on the device inherits neither. An unfriend or block lowers the live value but never removes an earned key; a fresh device then dates later tiers later (accepted edge, §2.1). `counts.friends` (device-local) is not read | 1 · 5 · 10 · 25 | "{n} friends · {date}" |
| S02 | League / ליגה | **server-written `badgeFacts` `league`** (`max`) and **`tier:S02#<k>`** (`first`), dated by **the real promotion week**: a trigger on `toneturn_leagues(user_id, week, tier)` writes them **only for a real promotion**: the user's previous-week row exists (`p.week = new.week − 7`) with a lower tier. A promotion into tier t writes `tier:S02#k` for **every** threshold 4 / 5 / 6 / 7 (league.ts:27–30) ≤ t that has no key yet, dated by that `week` (clamped to ≥ `PROGRESS_CUTOFF`); an existing key keeps its earlier date. So no tier is held without the ones below it. **A first row placed by rating** (`toneturn_league()`: rating ≥ 1300 → tier 4) and a returner's decayed row are not promotions and give nothing, so S02 reads no Elo (§2.3) (§2.3 migration; backfilled). `settings.bestLeague` and `onBestTier` are not read. **Effort badge (D12)** | ♭7 · 9 · ♯11 · 13 | "{n} · week of {date}" (its `at` is the league week's Monday 00:00 UTC, shown as that **UTC week**, never shifted by the viewer's zone) |
| S03 | Assignments Done / משימות שהושלמו | new mirror `settings.assignDone` (id → day), written when `classesFromRaw` (classes.ts:92) returns a member assignment with `done` (classes.ts:136) and its channel met (`meetsChannel`, assignChannel.ts:25) | 1 · 10 · 30 · 100 | "{item} · {date}" |
| S04 | Between Lessons / בין השיעורים | new mirror `settings.classLessons` (lesson days); gaps in which ≥ 3 items became closed (the 3rd counted `passLog` day) | 1 · 5 · 15 · 40 | "{n} closed before {date}" |
| S05 | Shared and Learned / שיתוף שנלמד | **`badgeFacts` `ded:<giftId>`** (rule `first`, `at` = the gift's `done_at` in `toneturn_gifts`), **written by the server** when the receiver finishes a dedication (`toneturn_dedication_done`) and backfilled once (§2.3 migration). Every device of the sender pulls it. Tier k is dated by the k-th `done_at`. `progress.granted` (device-local; only the claiming device holds `ded:<gift>:from`, cloud/gifts.ts:262–273) is not read. The friend and phrase come from the gifts view when the gift is in its 60-day window, else the fact shows the date only | 1 · 5 · 15 | "{friend} · {phrase} · {date}" |

S03 and S04 are off the shelf until their mirrors land (B7).

#### K · Kept curated specials (outside the 70; ids unchanged; 6 definitions, **11 instances**)

| id | en / he | Trigger |
|---|---|---|
| `tech:g-vibrato` | Vibrato Range / טווח ויברטו | badges.ts:788 |
| `tech:g-jukebox` | Every Strum Pattern / כל תבניות הפריטה | badges.ts:807 |
| `tech:g-bassist` | Every Bass Shape / כל צורות הבס | badges.ts:810 |
| `tech:g-bass:exam-<board>` ×5 | "{board} Covered" / "{board} מכוסה". Fact: "Every bass stage for {board} closed — not an exam result" | badges.ts:853–862 |
| `tech:g-bass:summit-jazz`, `-prog` | Jazz Summit / פסגת הג׳אז; Prog Summit / פסגת הפרוג | badges.ts:864–876 |
| `tech:g-bass:setlist` | Set List / רשימת שירים | badges.ts:878–887 |

- **Triggers** keep their rules: stage reached via `familyLevel` (ladder.ts:359) and, for the three guitar specials, the clean-item rules at badges.ts:788 / :807 / :810. They are re-expressed over the badge item views (§1.1), not over `techniqueOf` / `cleanItemsOf`, which PM v4 deletes. After D8 they read only practice takes.
- **Display:** they show under D.
- **Voice:** voice's curated milestones are V01.

### 1.4 Value types, supplies and sync sources (B11, D13, D17)

| Def | Type | Supply or maximum (per course) | Synced source |
|---|---|---|---|
| L06 | count | 6 courses | LevelUp log (PM `ax` store) |
| P01–P04 | count | `'unbounded'` | `streakDays` (rows, `daily`, `g:` days, local `stats.days` marks: the stated device-dependent input), `resultDays` (rows), `settings.purchases`, `settings.streakWeeklyLog`, `settings.dailyMinutesLog`, `settings.weekStartLog` |
| P05 | count | `'unbounded'` | `resultAreas` (rebuilt from every row), `badgeFacts` `chal:*` and `chalwon:*`; dated by month |
| T01 | count | min(items, 5,000 synced drill rows): keys 5,000 · guitar 5,000 · bass 5,000 · drums 708 | drill items |
| T02 | ordinal | ratio ≤ 1.6 × 1.25 = 2.0 (`OVER_MAX` coach.ts:143 × `DEFAULT_TARGET_FACTOR` targetTempo.ts:9); top tier ×1.8 | drill items (`firstClean`, merged earliest) |
| T03 | count | as T01 | drill items |
| T04 | ordinal | `supply` = 1.6 × the highest one-minute item's target ♩ × per-beat (`g-chords` `one-minute`, computed from the catalogue) | drill items |
| T05 | ordinal | Rush steps up without a cap (rudimentRush.ts:170); `supply` returns the named ceiling `RUSH_CEILING_BPM` = 240 | `badgeFacts.rushBpm` |
| D01 | count | 12-key levels: 733 · 367 · 414, + 39 `LICKS` each (`keys12`) | drill items |
| D02 | count | technique levels + `LICKS`: 787 · 436 · 483 · 226 | drill items |
| D03, D08 | count | `LICKS` 39 | `settings.lickBook`, drill items |
| D04 | count | `'unbounded'` (own phrases) | `settings.lickBook`, drill items |
| D05 | ordinal | cv ≥ 0 | `badgeFacts.evenCvTarget` |
| D06 | ordinal | 4 conditions | drill items |
| C01, C02, C03 | count | §1.2 path table | `settings.pathFacts`, events from rows |
| B01 | count | §1.2 full-week table; Ear `'unbounded'` | drill items, events from rows |
| R01 | count | standards: 22 · 14 · 16 · 8 · 7 · 7 | rows (`lessons`) |
| R03 | count | `'unbounded'` (own pieces) | `badgeFacts` `piece:*` |
| E01 | count | fresh shapes 51 · 54 · 59 · 29; Ear `'unbounded'` (cold trials) | drill items, events from rows |
| E02 | count | sight shapes 59 + daily dose (keys `'unbounded'`) · 17 · 42 · 42 | drill items |
| E03 | ordinal | `TX_LEVELS` 9 | drill items |
| E04, E05 | ordinal | cents ≥ 0; E05 max level 3 (10¢) | `badgeFacts.pitchMemoryBest`; `finePitch` (from rows) |
| E06 | count | `'unbounded'` (weekly) | `puzzles` (from rows) |
| V01 | ordinal | 4 milestones | `badgeFacts` `vocal:<level>` rows |
| G01 | ordinal | Stage 6, ≥ 3 verified games per course | `badgeFacts` `game:*` |
| S01, S03, S04, S05 | count | `'unbounded'` (social) | friends list with `since`, `assignDone`, `classLessons`, `badgeFacts` `ded:*` |
| S02 | ordinal | league tier 7 | server-written `badgeFacts` `league` and `tier:S02#*` (from `toneturn_leagues`) |
| K (11) | ordinal / count as their rules | stage counts of their families | drill items |

**Lower-is-better ordinals** (D05, E04, E05) need their best tier ≥ the minimum reachable value (cv 0, 0¢, 10¢). **Uncapped ordinals** (T04, T05) return a number from `supply()`: a catalogue ceiling or a named physical ceiling. `'unbounded'` stays reserved for the count list below.

**The one `'unbounded'` list** (D13 = this table = B11): P01–P05, S01, S03, S04, S05, E06, D04, R03, E01 on Ear, B01 on Ear, E02 on keys.

---

## 2. The engine

### 2.1 API (`src/engine/badgeEngine.ts`, new; pure)

```ts
export interface EarnedBadge { key: string; def: BadgeDef; inst?: string; tier: number; at: string; fact: FactArgs }
export interface NextUp { def: BadgeDef; inst?: string; tier: number; remains: Remains; into: number /* ≤ 0.92 */ }
export interface BadgeEval { earned: EarnedBadge[]; next: NextUp[]; records: BadgeRecords; closedMonths: { month: string; tier: number }[] }  // closed months at tier ≥ 1, for chalwon:
export interface BadgeSocial { friendsSince: string[] }                          // S01, from toneturn.friendsSince:<userId>
export function badgeCtx(p: Progress, s: Settings, social: BadgeSocial, now: Date): BadgeCtx;   // the only place Progress / Settings are read
export function evaluateBadges(progress: Progress, settings: Settings, social: BadgeSocial, now: Date): BadgeEval;   // = evaluate(badgeCtx(...))
export function badgeLogAfter(log: BadgeLog | undefined, ev: BadgeEval): { log: BadgeLog; newly: EarnedBadge[] };
export const readLog = (log: BadgeLog | undefined): Record<string, string>;     // catalogue keys only (filter at read)
```

- **Earned.** Every (def, instance, tier) whose threshold the value meets.
- **One date per tier: the crossing date.** `value` returns `at` **per tier** (`ats: string[]`, one per met tier), never one date for all and never "now" (B3(3)). Tier k's date is the earliest date at which the dated evidence, taken in date order (ties by id), reaches tier k's threshold:
  - **count defs over dated units** (items, rows, days, months, LevelUps): the date of the unit that makes the count reach the threshold (P05: the k-th qualifying month as `<month>-01`; P01 / P02: the day the run reaches the length);
  - **sums** (P03 hours): the day the running sum of `resultDays` crosses;
  - **ordinal defs over dated items** (T02 by `climbAt`, T04): the earliest date among items whose value reaches the tier; item count defs date by the set-once `closedAt` / `overAt` (§1.1);
  - **E05:** `finePitch[L].at`, stored once (E05);
  - **social:** S01 by the friends' `since`, S05 by the `ded:` facts' `at`, S02 by its server-written `tier:S02#k` keys (the league week);
  - **channel and item firsts, E01, E02:** the set-once dates of §1.1; **F10** by its `chorus:` fact;
  - **ordinal defs over a single `max` / `min` fact** (T05, V02–V04, G01, E04, D05): the fact keeps only its best value's `at`, so the writer also records the crossing itself. When its new value crosses a tier of a def that reads the fact, it writes **`tier:<def>[:<inst>]#<k>`** (`v` = k, `at` = the crossing) into the cache in the same section; the server rule for the `tier:` prefix is `first` (§2.3). The def dates tier k from that key, else from the fact's `at`. **Singles** (V02–V04) use **`tier:<def>`** with no `#` (as D1's single keys). **Tiers met before a `tier:` key existed:** whenever a writer is about to overwrite a fact, it first writes a `tier:` key, dated by the **old** `at`, for every tier the old value already met that has no key; the migration (§2.7) does the same for migrated values. So such a tier keeps the fact's earliest date, and **a later rise never moves a lower tier**.
  So a second device, a rebuild and the migration date every tier as the earning device did.
- **Tier upgrades.** Every tier passed through gets its own key with its own crossing date. Together they are one pacing event (D11).
- **No XP.** The evaluation writes `progress.badges` and the `chalwon:` and `streakBest` cache keys (§2.6). It never touches `xp`, `granted`, `paidBonuses` or `weekGains` (B8).
- **Idempotent and sync-safe.** `badgeLogAfter` adds missing keys and **lowers an existing key's date when the derived crossing date is earlier** (a late upload can make an earlier month qualify, which moves P05's k-th month earlier); it never raises a date. So every device converges on the earliest date the synced data supports. **A lowered key is not in `newly`, so lowering never makes a card.** With the day-effective target and `minutesOn(day)` (TV v22), a pace or minutes change neither re-scores nor back-dates P tiers. **Accepted date edges** (D1, B10): a late upload of earlier rows can move a P05 month or an E05 `finePitch[L].at` earlier, or remove an E05 prefix on a fresh device (the earning device keeps its key and date); an unfriend or block removes a friend from the current list, so a fresh device dates later S01 tiers later or not at all. `mergeBadgeLog` (badges.ts:1272) is a pure union with the earliest date. Unknown keys survive the merge and are ignored by `readLog` (D1).

### 2.2 Earned = shown; pacing the moment (D2)

- **The shelf, Recent, Next up, the pips and the records all read `readLog(progress.badges)` plus `evaluateBadges`.** They are one source, so they never disagree. Recent orders by earned date.
- **Each device derives the log; it never syncs** (D1, D17). Two devices therefore earn the same keys with the same evidence dates, because the evidence is synced.
- **Card candidates** (device-local `sessionStorage` `toneturn.badgeCards`) are the keys `newly` added by an evaluation with **`origin: 'local'`** whose **evidence id is in `badgeEvidence`**.
- **`badgeEvidence`** is a session-scoped, device-local set in `sessionStorage` (`toneturn.badgeEvidence`). Only the local writers append to it, inside their own `updateProgress` section:
  - `recordDrillNow` adds `item:<itemId>@<take at>` for each practice take (never a test take);
  - `recordCompletion` and `recordVocal` add `row:<sessionId>`. **P03 and P04 use the `row:<id>` of the row that crossed the tier** (`resultDays[d].id`, §1.1);
  - each local fact write adds `fact:<key>@<at>` in the same section that writes the fact into the `progress.badgeFacts` cache (§2.3), so a `'local'` evaluation sees the new value and matches the id (V, T05, G01, R03 and P05 can card);
  - **`day:<d>`** when this device's own take or result completes today's streak day (the first local write that puts today into `streakDays`). P01, P02, F20 and F21 return `day:<d>` as their evidence id, so a streak tier reached by today's local practice can be carded;
  - **`month:<m>`**: every local writer that adds to `resultAreas[m]` (the local row writers `recordCompletion` and `recordVocal`; vocal rows carry `items`, Vocal.tsx:1140–1157) or to this device's `chal:<m>:<device>` key (the five writers, one id per month m they touch) appends it in its section. **P05** returns `month:<m>` for the month that newly qualified. A merged month never cards, because every merge evaluation is `'sync'`;
  - **`set:<field>@<at>`** when the local settings writer changes a field a badge reads (`pathFacts.sealed` for C02; `lickBook.uses` for D03; `assignDone` / `classLessons` for S03 / S04). S01 (friends list) and S05 (server-written `ded:` facts) come from the server, so they never card; S02's facts are server-written too, so it never cards; they get the dot.

  **Nothing pulled or merged ever enters it**: not `mergeSynced`, not the drill merge (drillSync.ts `onMerged`, which also marks items dirty through `repush` / `markAllIfFirst`, so v4's `drillDirty` test was wrong), not the `badgeFacts` pull, not `mergeCloudSettings`.
- **Every def's `value`** returns its evidence id beside `at`: the take, row, fact, day or setting that crossed the tier. A key is a candidate only if that id is in `badgeEvidence`.
- **An evaluation is `'sync'` if any merge landed since the previous evaluation**, even when a local write also happened; a merge and a local write are never folded into one `'local'` evaluation (otherwise `day:<today>`, held all day, would card a merged row). **Every merge path** runs its evaluation with `origin: 'sync'`, which never makes candidates: `mergeSynced`, the drill merge, the `badgeFacts` pull, the settings pull and the `friendsSince` refresh (S01). A badge whose evidence came from device A shows on device B as a "new" dot only. B10 has a fixture for a drill merge during a session.
- **The "new" dot** reads a device-local `localStorage` `toneturn.badgeSeen` (key → true), set when the shelf is opened. It is not synced.

### 2.3 Context (`badgeCtx`)

Built once per evaluation and memoised on the progress object's identity. It holds:
- items (practice-only after D8; `kind` parsed per family shape, §1.2);
- closed and clean;
- `streakDays(p)` (§1.1), `resultDays` and locale weeks (`weekStart`, TV v22);
- area and course levels and the `LevelUp` log (PM §2.1–§2.8);
- ladders from `catalog()`, `guitarCatalog()`, `LICKS`, repLibrary and `settings.drillSettings.keyOrder`;
- `repertoireOf(p)` (rankBadges.ts:16; it moves to repertoire.ts when PM v4 deletes rankBadges.ts, A-PM-8);
- `badgeFacts` (D17: vocal, steady note, Rush, evenness, game stages, Pitch Memory best, piece memory), `progress.finePitch`, `progress.resultDays`, `progress.resultAreas` and `progress.firstRow` (all derived from rows);
- events only through `practiceEvents(p)`; result rows only through `practiceResults(p)` (A-PM-3 step 8b);
- **never** `statsDays`, `counts`, `sessions`, `vocal`, `gameTiers`, `pitchMemory` or `stats` (device-local; B3's Proxy rejects them);
- `pathFacts` steps at near or closed;
- the Ear cold trials and secured topics (PM §3);
- vocal, counts, games, social and streak views.

It reads no Elo (PM §2.6). The `CatalogueView` given to `supply()` holds the drill catalogues, `LICKS`, `REPERTOIRE`, `COURSE_GAMES`, `TX_LEVELS` and `VOICE_FAMILIES`.

**`badgeFacts`** lives in **its own table**, not in settings. The settings blob is pushed whole (`pushSettings`, cloud.ts:162), so concurrent devices would overwrite each other.

- **Table:** `toneturn_badge_facts(user_id uuid, key text check (length(key) <= 64), v numeric, at timestamptz, primary key (user_id, key))`.
  - RLS gives the owner **select only**. No insert, update or delete policy exists, so a client cannot write a row directly.
- **Writes** go only through `toneturn_badge_facts_put(p jsonb) returns jsonb`, SECURITY DEFINER on `auth.uid()`, which upserts a batch and returns **`{ "refused": [{ "key": text, "reason": "prefix" | "server-only" | "cap" }] }`**. **A bad key rejects only that key**; the rest of the batch is applied. Every reason is **permanent**: the client marks the key refused in device-local KV (`toneturn.factsRefused:<userId>`, kept across reloads) and never retries it. **A future `at` is clamped on the server, never refused:** the RPC stores `at := least(at, now())`, so a device whose clock runs fast still syncs every fact (a `first` key dated a few minutes off is harmless).
  - **The server derives the rule from the key prefix**, through a fixed map in the function, never from the payload:

    | Prefix | Rule |
    |---|---|
    | `vocal:`, `piece:`, `tier:`, `chorus:` | `first` |
    | `ded:` and `tier:S02#` (**server-written only**: `toneturn_dedication_done` and the league trigger; a client put is refused) | `first` |
    | exact key `league` (**server-written only**) | `max` |
    | exact keys `vocalOctave`, `rangeNotes`, `steadySec`, `rushBpm`, `streakBest`; prefixes `game:`, `piecebpm:`, `chal:`, `chalwon:` | `max` |
    | exact keys `evenCvTarget`, `pitchMemoryBest` | `min` |

    Colon-less keys match **exactly** (so `vocalOctave` never falls under `vocal:`); the others match by prefix, **longest prefix first**, and the server-only rows are checked before the client rows (so a client put of `tier:S02#1` matches `tier:S02#`, server-only, and is refused, never `tier:`). Unknown keys are rejected.
  - On conflict: `max` keeps `greatest(v)` and the `at` of the larger value (the earliest `at` on a tie); `min` is the same with `least`; `first` keeps the earliest `at`.
  - **Bounds:** a per-user cap of 2,000 rows. **At the cap only new keys are rejected**; updates to existing keys are accepted, so a `max` / `min` update never blocks the retry queue. Keys ≤ 64 characters; `CHECK (v between -1e6 and 1e6)`, and `at` clamped to `now()` by the RPC (§2.3 writes). The values are the user's own data, so these bounds are hygiene, not security. `chal:<month>:<device>` rows **are pruned by the RPC 13 months after their month**, once a `chalwon:<month>` row exists.
- **Cutoff and fresh start** (memory: fresh-start round):
  - the pull keeps only rows with `at ≥ PROGRESS_CUTOFF`;
  - **the server fresh-start delete includes `toneturn_badge_facts`**, and the client fresh start empties the cache and clears the install id (this device then starts a new `chal:` key at 0), so an epoch bump never brings V01, T05, G01, R03 or P05 back. **S02 is the stated exception:** `toneturn_leagues` survives the epoch, so a tester who holds tier 6 gets S02 I–III back, dated by their next real promotion week (the fill-up rule); defensible, because the tier is held through a real promotion.
- **The client cache** `progress.badgeFacts` is the badges' only reader of facts, and it is **written locally first**:
  - **Local writers** apply their fact to `progress.badgeFacts` **inside their own `updateProgress` section**, by the same prefix rule as the server (`first` / `max` / `min`, earliest `at` on a tie), append `fact:<key>@<at>` to `badgeEvidence` (§2.2), and **then**, after the write resolves, queue `toneturn_badge_facts_put` (retried, idempotent; the queue need not survive a reload, because the reconcile below re-sends anything lost). The section's evaluation is `'local'`, so the new value is seen at once and can card.
  - **The pull merges, never replaces.** A paged pull after `mergeSynced` folds the server rows into the cache by the same rules (`mergeBadgeFacts(a, b)`, pure, commutative, in badgeEngine.ts), so a put still queued is never lost and a `max` / `min` value never goes down on screen. Its class is TV's: **`'merge'`** with `mergeBadgeFacts` (SPEC-TEACHER-VIEW §4.2 `PROGRESS_FIELD_CLASS`, v20).
  - **Reconcile after each pull:** put every cache key whose local value beats the pulled server value by its rule (`max` higher, `min` lower, `first` earlier), **except keys the server has pruned or refused**, which are never re-sent:
    - **pruned:** `chal:<m>:*` keys more than 13 months after m once `chalwon:<m>` is held. The cache applies the same prune at each pull, so the key is gone on both sides;
    - **server-only:** `ded:`, `league` and `tier:S02#` keys are never put by a client;
    - **refused:** a key refused for a permanent reason is marked refused on the device and never retried (it still counts locally; a stated device-local edge, unreachable at today's key counts).
    This covers the first sign-in, a long offline stretch and a put lost on reload with one rule, so no device's fact stays invisible to the others (B10).
  - **Signed out**, the app runs without an account (App.tsx:507, :533, :592, :729 return early on `!user`): no put is sent and no pull runs, so **the cache is the whole store** and every fact badge and the challenge card work from it. At the **first sign-in**, the first pull's reconcile sends the whole cache, and the server's rules merge it with any other device's rows.
  - **Fixtures** (§3.5 B10): `badges-facts-signed-out` (signed out, a `vocal:1303` pass and a month of game rounds: V01 I is earned and the challenge card counts the game answers); `badges-facts-local-card` (signed in, a Rush round crossing ♩100: T05 I is a card candidate in the same session, before any sync); `badges-facts-queued-put` (an offline put lost on reload, then a pull without it: the cache value does not drop, and the reconcile re-sends it).
- **Migration** (**`20270104000000_toneturn_badges.sql`**, after SOCIAL S1 `20270103000000`; dry-run first; with the table and RPC above):
  - **`toneturn_friends()` is not in this migration** (SOCIAL v2.6 §9.3): SPEC-SOCIAL v2.6 §3.1 owns its final body and serves `since` (friends only). Client: `FriendRow` (cloud/social.ts:6) gains `since: string | null`, read by the friends mapper (BADGES' client change). `toneturn_friendships` has no acceptance time, so `since` is the request date; accepted.
  - **`toneturn_dedication_done` writes the S05 fact** for the sender, after its `done_at` update (20261205000000:166):

    ```sql
    insert into public.toneturn_badge_facts (user_id, key, v, at)
    values (g.from_user, 'ded:' || g.id, 1, now())
    on conflict (user_id, key) do nothing;
    ```

    and a one-time backfill:

    ```sql
    insert into public.toneturn_badge_facts (user_id, key, v, at)
    select g.from_user, 'ded:' || g.id, 1, g.done_at
    from public.toneturn_gifts g
    where g.kind = 'dedication' and g.done_at is not null
    on conflict (user_id, key) do nothing;
    ```

    Server inserts bypass the client cap; `ded:` keys (40 characters) are never pruned. The fresh-start delete and the cutoff filter apply as to every fact.
  - **The league trigger writes S02's facts** from the real promotion week:

    ```sql
    create function public.toneturn_league_badge_facts() returns trigger
    language plpgsql security definer set search_path = '' as $$
    declare
      prev int;
      at_ timestamptz := greatest(new.week::timestamptz, timestamptz '2026-11-24T18:45:00Z');  -- PROGRESS_CUTOFF
    begin
      select p.tier into prev from public.toneturn_leagues p
      where p.user_id = new.user_id and p.week = new.week - 7;
      if prev is null or prev >= new.tier then return new; end if;            -- placement, decay or no rise
      insert into public.toneturn_badge_facts (user_id, key, v, at)
      values (new.user_id, 'league', new.tier, at_)
      on conflict (user_id, key) do update set v = excluded.v, at = excluded.at
        where excluded.v > public.toneturn_badge_facts.v;
      insert into public.toneturn_badge_facts (user_id, key, v, at)
      select new.user_id, 'tier:S02#' || t.k, t.k, at_
      from unnest(array[4, 5, 6, 7]) with ordinality as t(min_tier, k)
      where t.min_tier <= new.tier
      on conflict (user_id, key) do update set at = least(public.toneturn_badge_facts.at, excluded.at);
      return new;
    end $$;
    revoke execute on function public.toneturn_league_badge_facts() from public, anon;
    create trigger toneturn_leagues_badge_facts after insert or update of tier on public.toneturn_leagues
      for each row execute function public.toneturn_league_badge_facts();
    ```

    and a one-time backfill that runs the same logic over every existing `toneturn_leagues` row in `week` order, **with the same promotion condition** (`exists` a row of the same user at `week − 7` with a lower tier; every threshold ≤ the tier). Live: 2 rows, max tier 1, so nothing qualifies today. The cutoff literal is the one `PROGRESS_CUTOFF` (freshStart.ts:13); an epoch bump updates it in the same migration as the fresh-start delete.
- **Key catalogue** (a tie in `v` keeps the earliest `at`):

| Key | Written by (the local writer queues a `badge_facts_put`) | Rule (from prefix) |
|---|---|---|
| `vocal:<level>` | `recordVocal` (progress.ts:1315) when `vocal.passed` grows | `first` |
| `vocalOctave`, `rangeNotes`, `steadySec` | `recordVocal` | `max` |
| `rushBpm` | `recordGame2` (progress.ts:1191; the :1206 counter) | `max` |
| `evenCvTarget` | `recordDrillNow` (the D05 rule) | `min` |
| `game:<game>` | `applyGameRun` when `cleared` rises | `max` |
| `pitchMemoryBest` | `recordGame2` (the :1194 log), as the best 7-entry median | `min` |
| `piece:<pieceId>` (`v` = the piece's bars) and `piecebpm:<pieceId>` (`v` = bpm) | the piece coach's "From memory" run (B7) | `first` and `max` |
| `chal:<month>:<device>` (P05) | the five local `statsAfterEvents` writers, in their own section: the cache's own key plus the writer's deduplicated `countedItem` practice events of that month's challenge area (P05). `<device>` is a random install id in localStorage. Never written by `applyResult` or any merge | `max` (a device's own count only grows) |
| `tier:<def>[:<inst>]#<k>`, `tier:<single>` | the writer of the `max` / `min` fact the def reads, in the same section, when its new value crosses tier k, and for tiers the old value met before it is overwritten (§2.1) | `first` |
| `chorus:<level>` (F10) | the improv score writer (App.tsx:4972), in its section, when score ≥ 0.9 and no `chorus:<level>` key exists (outside the `improvBest` comparison) | `first` |
| `league`, `tier:S02#<k>` (S02) | **the server**, in the `toneturn_leagues` trigger (and the backfill); `at` = the league week | `max` / `first` |
| `streakBest` (Longest streak, §4) | the badge evaluation effect, when the live P01 `best` exceeds it; `v` = the run length, `at` = max(the run's last day, `PROGRESS_CUTOFF`) | `max` |
| `ded:<giftId>` (S05) | **the server**, in `toneturn_dedication_done` (and the backfill) | `first` |
| `chalwon:<month>` (P05) | **the badge evaluation effect (§2.6)**, on any device: for each entry of `BadgeEval.closedMonths` (a closed month, evaluated the month after, at tier ≥ 1) it writes `chalwon:<m>` (`v` = the tier, **`at` = max(`<month>-01`, `PROGRESS_CUTOFF`)**, as P05's date, so the cutoff month's `chalwon:` passes the pull's `at ≥ PROGRESS_CUTOFF` filter) into the cache inside its `updateProgress` section, then queues the put. It adds no evidence id | `max` (a device that was offline can still raise a closed month's tier after its `chal:` rows are pruned; `completedChallenges` reads the per-month tier) |

**The evidence date.** Every def's `value` returns an `at` from synced evidence: a row's `completedAt`, a LevelUp `at`, a badge day, a `badgeFacts` entry's `at`, a set-once item date (`firstClean.at`, `closedAt`, `overAt`, `climbAt`, `channels[ch].at`), `finePitch[L].at`, or a friendship's `since`. **The one exception** is a migrated value with no date of its own (§2.7 point 2), dated by the migration time. There is no "now" fallback (m14), so every device dates a badge alike. A def whose evidence lacks a date fails B3(3).

### 2.4 Exclusions

| Excluded | How |
|---|---|
| Placement | `ratingEvents` with `set` (rating.ts:50); history lessonId `placement`; `placementUnlocks`; `placedTier` changes (PM §2.8) |
| Level test | **One definition, A-PM-3:**<br>• Test takes are flagged per take. `applyTake` writes only `ItemState.test`; `App.take()` books nothing; the events carry `RatingEvent.test`; the ledger books kind `test`.<br>• The instrument test ends in exactly one `technique-test` row (`onTestEnd`), and the Ear test in one `placement` row whose events are flagged from its kind; `applyResult` adds no stats, XP, review or snapshot for either (step 0b); only the day reaches `stats.days` and the streak (owner 2026-12-01). The voice test writes one `test` row when it has takes, none at 0 takes (SPEC-LEVEL-TEST §7, A-LT-B-1).<br>• Readers see this only through `practiceEvents()` and `practiceResults()`, so no badge counter, practice day, session count or measured minute comes from a level test; its streak day reaches the streak badges (P01, P02, F20, F21) through `streakDays`, as any streak day does. |
| Jump-ahead tests | `pathFacts.tests` (path.ts:136) never count toward C01 |
| XP-only rows, logs | `isXpOnly` (xpOnly.ts:10); `isLog` (practiceLog.ts:24); ledger `offapp` / `tool` / `test` kinds (practiceTime.ts:296–303, :35) |
| Demo and Listen first | not takes (`lastSoundAt`, types.ts:1212); the next take is never fresh (`lookedAt` :1214; PM E0 demo rule) |
| Known material | E01, E02, F06 and F07 read novel-only channels (PM E0); voice sight is out (R5) |
| Own drills, hidden content | family `custom`, except the piece coach's `piece:` items, which only R03 reads through the `badgeFacts` `piece:*` rows; levels not on show (`levelShown`, badges.ts:985) |
| Hand-ticked steps | the memo checklist (practiceMethod.ts:259–272) and any other self-report never count (D14) |

### 2.5 Next up

At most 3 rows, from the active course plus general.
- **Which rows:** non-hidden definitions whose next tier is started (value > 0 and above the previous tier). Never F, L01–L04 or G02.
- **Wording:** "2 more keys" / "עוד 2 סולמות", "3 more steady weeks" / "עוד 3 שבועות יציבים".
- **Bar:** `into` is clamped to 0.92.
- **Order:** by `into`, then family priority (§6.2), with P in the O4 order P02, P03, P01, P04, P05.

Every tiered def has a checked `supply()` or a named `'unbounded'` (B11), so a "Next up" row always has a reachable target.

### 2.6 Where it runs (D16)

- **When:** in the App effect that replaces App.tsx:1788–1817, after the write that changed progress resolves.
- **How:** inside `requestIdleCallback`, falling back to `setTimeout(…, 0)`. It never runs inside `take()` (App.tsx:2199), so a take's feedback never waits.
- **Writes:** one TV operation (`updateProgress`, SPEC-TEACHER-VIEW §4.2):

  ```ts
  updateProgress((p) => {
    const ev = evaluateBadges(p, settings, social, now);
    const r = badgeLogAfter(p.badges, ev);
    const facts = withStreakBest(withClosedMonths(p.badgeFacts, ev.closedMonths), ev.records.longestStreak); // chalwon:<m> at <m>-01; streakBest; rule max
    newly = r.newly;
    return r.log === p.badges && facts === p.badgeFacts ? p : { ...p, badges: r.log, badgeFacts: facts };
  })
  ```

  After the section resolves, the effect queues the put for any new or raised `chalwon:` or `streakBest` key.

  `newly` feeds the card candidates (§2.2). There is no `saveProgress` and no `patchProgress`. TV v12 dropped the `patchProgress` alias (still out in v15), so the badge writer is listed directly in `tv-update-progress-all-writers`.
- **B0's writers:**
  - `finePitch`, `resultDays`, `resultAreas`, `firstRow` and `lessons[id].share` sit inside `applyResult`;
  - `firstClean` inside `applyTake` (merged earliest-`at` in drillMerge.ts);
  - the `badgeFacts` writers inside `recordVocal`, `recordGame2`, `applyGameRun`, `recordDrillNow`, `recordGameRounds`, `recordRatingEvents`, `recordTrueFalse` and the piece coach's From memory run (B7) and the chorus writer (F10).

  They run inside `updateProgress` (TV's writer list). **Each writes its fact into the `progress.badgeFacts` cache in its own section** (§2.3) and appends its `fact:` or `month:` evidence id; **then**, after the write resolves, it queues the `toneturn_badge_facts_put`. It never goes through `updateSettings`.
- **`origin`**: the effect passes `'local'` after a local write and `'sync'` after any merge path (§2.2).
- **Budget:** ≤ 15 ms for 3,000 items (ladders memoised on `drillItems` identity).

### 2.7 Migration (local; no users, no notices)

**1. Map only where the old rule implies the new rule (R6).** The old date is kept:

| Old | New | Why it implies |
|---|---|---|
| `special:first:<c>` | `F01:<c>` | a measured first session |
| `tech:clean-10` | `F02` | ≥ 1 clean take |
| `special:hat-trick` | `F20` | 3 consecutive days |
| `tech:lick-first` | `F12` | a clean `lick:` take |
| `tech:tx-first` | `F11` | the same rule |
| `tech:g-bend-tune` | `F15` | the same rule |
| `tech:g-barre` | `D07` | the same rule |
| `tech:g-five-boxes` | `D06#1` | the same condition |
| `tech:g-changes-30` / `-60` | `T04#1` / `T04#1 … #3` | the same rule |
| `special:rep:<c>:first-standard` | `F13:<c>` | the same rule |
| `special:rep:<c>:five-standards` | `R01:<c>` tiers whose threshold ≤ 5 | five standards learned |
| `special:rep:<c>:advanced` | `R02:<c>` | the same rule |
| `season:first` / `season:year` | `P05#1` / `P05#1 … #4` | 1 / 12 months completed |
| `special:fortnight` / `half-century` / `two-hundred` | `P01#1` / `#1–#2` / `#1–#3` | a consecutive run ≥ 14 / 50 / 200 days ≥ the `streakState.best` thresholds |
| the 11 K ids | unchanged | the same rules |

**Dropped and re-derived from data:**
- `tech:even-3` / `even-2` (the any-tempo rule, F10);
- `tech:lick-10` (clean takes ≠ closed);
- `tech:g-caged` (D06 tier II needs tier I's condition too);
- `tech:voice:milestone:*`: the old milestones were independent rules, while V01 is cumulative. A lone `jazz-singer` does not imply tiers I–II, so V01 is re-derived from `vocal.passed`, which is the same data;
- `special:unit-mastered*` (the seal rule changed, PM §5.3);
- every other key.

**2. Counters.** The migrated facts (`rushBpm`, `evenCvTarget`, `game:*`, `pitchMemoryBest`, `vocal:*`, `vocalOctave`, `rangeNotes`) also get `tier:` keys for every tier their value already meets, dated by the fact's `at` (§2.1). **A migrated value with no date of its own** (`counts.rushBpm`, `gameTiers` cleared, `vocal.passed`, the `vocal.best['v8-3']` and `rangeMap` mirrors) takes a row or take date where one exists (`vocal.takes`, `lastTierClear.at`), **else the migration time**: the one stated exception to B3(3)'s no-"now" rule (no users).
- `counts.evenCv` is dropped from progress. `evenCvTarget` starts empty, so D05 is earned anew.
- `counts.pitchCents` and `counts.pitchMemoryCents` are no longer read: E05 and E04 use `finePitch` and the `pitchMemory` log.
- `progress.awards` (progress.ts:126) is dropped.
- **`resultDays`, `resultAreas`, `firstRow` and `finePitch`** are built by one `rebuildProgress` (sync.ts:35), which re-applies every server row through the new `applyResult`. All four are classified **`'rebuilt'`** in TV's `PROGRESS_FIELD_CLASS` (SPEC-TEACHER-VIEW §4.2, v20). E05's v3 per-field merge is withdrawn: `finePitch` has one rule, rebuilt from rows. There is no ledger backfill.
- **`badgeFacts` first fill:** each device puts its local `vocal`, `counts.rushBpm`, `counts.evenCvTarget` (empty), `gameTiers` and `pitchMemory` once through `toneturn_badge_facts_put`. The server merge then joins the devices. No settings write is involved.
- **Legacy level-test takes** (before A-PM-3) carry no flag and cannot be told apart. They stay as practice data. There are no users, and the owner's accounts re-derive.

**3. One-time cleanup.** `progress.badges` keeps only catalogue keys. A later union with a stale device may re-add retired keys; `readLog` ignores them (D1).

**4. The first derivation is silent** (as PM §10.1): no card, no SessionEnd line, no feed, no toast. `toneturn.badgeSeen` is set for every key earned then.

---

## 3. Retirement inventory and guards

All rows go in B4, in the same release as the shelf (B3), so the shelf never shrinks (PM §6.12 point 1).

### 3.1 Generated families (badges.ts; 1,784 badges on HEAD from `badgeCounts()`)

| Family | Count | file:line |
|---|---|---|
| Area titles | 48 | `AREA_TITLES` :182–192, `TIER_ICON` :193, `areaBadges` :195–214 |
| Skill levels | 108 | `SKILL_LEVELS` :219–224, `SKILL_TITLES` :254–282, `skillBadges` :286–309 |
| Sub-skills | 120 | `SUB_MASTERY` :313, `SUB_HONOURS` :314–323, `subBadges` :324–340 → C03 |
| Family levels | 946 | `PIANO_BADGE_FAMILIES` :349, `GUITAR_BADGE_FAMILIES` :350, `BADGE_FAMILIES` :351, `FAMILY_ICON` :468, `FAMILY_TITLES` :572–699, `familyLevelCount` :700, `levelTone` :701, generator :989–1004 → L02 |
| Around the Clock | 95 | `KEYS_FAMILIES` :353, :1005–1014 → F09 / D01 |
| Bass milestones | 141 (+ 8 K kept) | `FIRST_NAMES` :817–823, `bassBadges` :826–846 |
| Drum milestones | 78 | `drumBadges` :894–915 |
| Voice families | 74 (+ 4 → V01) | `voiceBadges` :920–938; `MILESTONES` :939–946 → V01 |
| Pianist's ear | 3 | `KEYS_EAR_ITEMS` :953, `keysEarBadges` :954–970 |
| Evenness, clean, tempo records | 8 | :1015–1065 |
| Guitar specials | 9 (3 K, 6 → F14 / F15 / D06 / D07 / T04) | `guitarSpecials` :773–812 |
| Licks / transcription | 5 | `lickBadges` :716–728 |
| Game tiers | 16 | `TIER_TONE` :1087, `COURSE_TIER_NAME` :1088, `tierBadges` :1089–1100 → G01 |
| Per-game | 96 | gameBadges.ts `GAME_BADGE_GAMES` :28–72, `TIERS` :74–78, `gameBadgeSeeds` :99–123, `gameBadgeCourse` :126–131 (`gameClearedIndex` :81 stays) |
| Repertoire, first session, units | 27 | `repBadges` :1103–1108, `firstBadges` :1111–1115, `unitMasteryBadges` :1121–1125 |
| Specials | 16 | `specialBadges` :1127–1149; `derived` dawn / night / weekend :172–174 |
| Seasons | 7 | `ss` :1153, `seasonBadges` :1162–1170 → P05 |
| Plumbing | — | `BadgeCat` / `BADGE_CATS` / `BADGE_CAT_NAME` :32–41, `BadgeInput` :44–85, `Badge.tone` :103, `AREA_COURSE` :1176, `badgeCourse` :1191–1223, `BADGES` :1227, `BADGE_BY_ID` :1231, `badgeCounts` :1232, `badgeStates` / `earnedBadges` / `badgeProgress` / `earnBadges` :1245–1271. **Kept:** `BadgeLog` :1243, `mergeBadgeLog` :1272 |
| rankBadges.ts | — | `badgeInputOf` :43, `refreshRanksBadges` :67, **`techniqueOf` :26** (deleted, as PM v4 §8.1 says; its Arcade.tsx:35 use is PM's), the whole file. `repertoireOf` :16 moves to repertoire.ts (A-PM-8) |

### 3.2 Awards (achievements.ts)

All 39 `RULES` (:90–140) go, together with their emoji icons (:92–139).

**Successors:**

| Old rule | Successor |
|---|---|
| `first-lesson` | F01 |
| `days` | P02 |
| `streak` | P01 |
| `units` | C02 |
| `fine-pitch` | E05 |
| `octave-leap` | V03 |
| `steady-8` | V02 |
| `range-map` | V04 |
| `puzzle-gold` | E06 |
| `league-*` | S02 |
| `friends` | S01 |
| `pitch-memory*` | E04 |
| the game rules | records (§4) |

**No successor:** `ten-lessons`, `all-lessons`, `steps-test`, `checkpoints`, `area-level`, `all-areas`, `overall`, `perfect-lesson`, `mode-ear`, `vocal-ladder`, `mode-singer`, `even-vibrato`, `first-tuneup`, `tuneup-5c`, `fretboard-all`, `eq-third`, `flight-100`, `duels-won`, `learned-*`.

**Also going:**
- `AwardCategory` :14–15
- `TierName` :16
- `LEVEL_BANDS` :74
- `tierNames` / `tierName` :144–148
- `earnAwards` :196
- `firstAwardsLine` :213
- `firstLaunchAwards` :218
- `mergeAwards` :225
- the `ProgressStats` type :50 (its importers move to `Progress`)

### 3.3 UI and other sites

| Site | Goes / changes |
|---|---|
| BadgeUnlock.tsx:22–30 `TX`, :33–37 `PARTICLES`, :65–67 auto-advance, :82–84 Toni, :150 counter, :154 metal note, :124–159 `BadgeUnlock`, :160–198 rank variant | replaced by `BadgeCard` in `ui/UnlockHost.tsx` (the PM §6.11 host) |
| Badges.tsx:32–52 `BX` (metals :44–48; "Area ranks" / "Unranked" :34, :40), :57–107 `RankCrest` / `AreaRanks`, :111–135 `ChallengeCard` (to challenges, tiers I · II · III, no :131 counter), :154–174 `shareBadge` (:168), :176–214 `BadgeTile` (:191, :194, :199), :222–313 `BadgesView` (:249, :274, :298), :315–320 | go |
| Stats.tsx:150–161, :176–218 `AWARD_TEXT` / `awardName` / `awardHint`, :220–230 `TierBadge`, :962–996 `AwardCard`, :998–1042 `AwardsView` (:1012), :1044–1069 `TrophyCase`, :1076 `TIER_HEX`, :1124 `shareAward` | go |
| Stats.tsx:329–334, :91 tab | → `<BadgeShelf>`; the tab is labelled "Badges" / "תגים" |
| Stats.tsx:1250, :1303–1309 | month review → "Badges this month" from `readLog` |
| Extras.tsx:155–… `AchievementsScreen`; strings.ts:795, :1729 `achievementsCount` | go |
| **The `achievements` route:**<br>• Menu.tsx:96 `['achievements', 'medal', t.achievementsTitle]` and Menu.tsx:17 (the `onNavigate` union);<br>• CommandPalette.tsx:33 `{ id: 'achievements', … }`;<br>• practiceTime.ts:45 (route list);<br>• App.tsx:321 (the `Route` union), :343 (the hash list), :569 (the redirect list), :5404 (the render);<br>• Arcade.tsx:108 (the `NavIcon` id type) | go. Menu and CommandPalette point to Progress → Badges |
| **paper/art-core.ts:238** `case 'achievements'` | goes with the route |
| **Compare.tsx:11** `import type { ProgressStats } from '../engine/achievements'` | → `Progress` |
| **paper/art-badge.ts** (the badge-only drawings and the glyph-key map, imported by BadgeArt.tsx:18) | retired; `BadgeDisc` uses the paper kit directly (§5.7). Drawings worth keeping (`count`, laurel) move into `paper/kit.ts` |
| App.tsx:1652–1677 award effect and toast; :1788–1817 badge effect, :1810 first-run toast; :1813–1814 `setUnlock` / `feedPost`; :4320 trophies `onPin`; :4360, :4364; :4985–4992 unlock render | → §2.6, §6 |
| BadgeArt.tsx:29–47 `METALS`, :1882–1901, :1927–1935 `FRAMES`, :1995 `PAPER_TIER`, :2163 `tierGlow`, retired `GLYPHS` keys | go (`BadgeDisc` replaces) |
| paper/Gallery.tsx:5, :275; studio/ElementsGallery.tsx:5, :33 | read `BADGE_DEFS` |
| socialRound.ts:75–78 `BIG_TONES` / `feedWorthyBadge`; :88; :136–139 | → `def.feed`, `readLog` |
| sync.ts:59 `mergeAwards` | goes; :61 `mergeBadgeLog` stays |
| Settings `awardsInit`, `trophies` (progress.ts:436); Progress `awards` (:126); counters `fretboardAll`, `eqThird`, `duelsWon`, `tempoRecords`, `evenCv`, `pitchCents` (stats.ts:55–82) and the `tempoRecords` / `evenCv` writers (progress.ts:1058–1059) | go |
| The memo checklist (practiceMethod.ts:259–281; Repertoire.tsx:292, :441) | stays as a study aid; no badge reads it (D14) |

**Tests.** 50 files import a retired module:

```
grep -rlE "engine/(badges|achievements|gameBadges|rankBadges)'|ui/(Badges|BadgeUnlock|BadgeArt)'" tests
```

- The per-family `FAMILY_TITLES` / `KEYS_FAMILIES` assertions are deleted.
- badges.test.ts and badgeArt.test.ts are rewritten.
- The course-change checklist item becomes: "check the F06 / F07 / F16 / F17 family lists and the per-course supply tiers (B11) when adding a family".

### 3.4 Alignment with PM v8 and TV v22

| PM v8 / TV v22 | This spec |
|---|---|
| PM §8.1 rankBadges row (`techniqueOf` deleted) | agreed (§3.1, A-PM-8) |
| TV §4.2 kind table, row `test` | normative in TV §4.2 (A-PM-3 steps 0, 0b, 5, 6 live there); this spec's A-PM-3 holds only the badge-specific steps |
| TV §4.2 the three operations (`mergeSynced`, `replaceProgress`, `updateProgress`) | D16, §2.6 |
| §6.12 point 1 (remove the rank badges in the same phase) | B3 + B4 ship together |
| §6.12 point 2 (vocabulary; game Stage 3 · 5 · 6) | met: G01 / G02 |
| §6.12 point 3 ("Level 0 'new skill' … appears as a badge card") | L01 + §6.2 |
| §6.12 point 4 (renames of the generated titles; `BadgeTone` tone1…top) | moot: those families retire, and tiers are pips, so no tone is needed (A-PM-1) |
| D5 | L01 earns no XP, no level-up moment |
| §2.8 jumps | L01 / L02 award every level passed through; placement never awards |
| §3A.1 E0 | gains the test-take flag (A-PM-3) |
| §8 / §9 G1, G2, G3, G6, G7 | apply unchanged; B1 reuses G2's lists |

### 3.5 Guards (`tests/badgesGuard.test.ts`; `tests/guards/ast.ts`)

| Rule | Check |
|---|---|
| **B1** no metals | no G2-a / G2-a2 word in any def name, fact template, remains, K name or the 8 catalogues; no import of `METALS` / `TIER_NAME` / tone types in `badge*.ts` / `Badge*.tsx` |
| **B2** no "x / y" | Render (he, en; 320 / 390) of `BadgeShelf`, `BadgeCard`, the records strip and the share text, **with every `[data-name]` subtree removed**: no text matches `/\d+\s*\/\s*\d+/` or `/\d+\s*(of\|מתוך)\s*\d+/`; no bar wider than 92 %. **Static:** the same patterns on every fact and remains template. Fixtures: "Snare reading in 2/4, 3/4 and 6/8" inside `data-name` passes; "4 / 645" fails |
| **B3** measured, enforced | **Depends on** PM phase 0's `tests/guards/ast.ts` (not on HEAD yet).<br>(1) **Static:** badgeCatalog.ts imports no module under `src/storage/` and no `Progress` / `Settings` type. `BadgeCtx` declares no field of type `Progress`, `Settings`, `unknown` or `any`.<br>(2) **Runtime:** every def's `value`, `instances`, `remains` and `supply` run on a ctx Proxy **over the B2 learner fixtures** (for branch coverage). The Proxy reports the fields touched, which must lie in `MEASURED_VIEWS`. `xp`, ratings, `statsHours` and `counts.{tempoRecords, drillClean, lessons, perfect, evenCv, pitchCents, pitchMemoryCents}` are not views. **Allowed only on `effort: true` defs:** the `league` / `tier:S02#*` view (S02), and the streak, hours and session views (P). **By name, also:** the streak view (`streakDays`) for **F20 and F21** (family F, not effort), as S02 is allowed by name. S05 reads the `badgeFacts` `ded:*` view; S01 the `social.friendsSince` input.<br>(3) `value(emptyCtx)` is null or 0 for every def, and every non-null value with v ≥ a tier carries an evidence `at` (no "now"). P05's `at` is its qualifying month as `<month>-01`, a date from synced evidence.<br>(5) **Device-local fields are not views:** `statsDays`, `counts`, `sessions`, `sessionTotals`, `vocal`, `gameTiers`, `pitchMemory`, `stats`, `records`, `games`, `granted`, `settings.bestLeague` (read through `badgeFacts` `league`) (D17). **The B3(3) fixture set includes a learner with friends, a league tier and a done dedication**, so S01, S02 and S05 are exercised.<br>(4) **The views' construction** is tested apart in `badgeCtx.test.ts`. Each view has a fixture showing that placement rows, `test` rows and events, demo / Listen-first marks, known channels and hand-ticked memo steps never reach it. The Proxy shows *which* views a def reads; (4) shows the views are measured |
| **B4** unique | def ids, generated keys, K ids |
| **B5** names | plain ≤ 3 words and ≤ 22 characters (≤ 26 in the translated catalogues); composed names contain no string literal |
| **B6** never from placement or a test | **Fixtures:**<br>(a) placement only (a `placement` row seeding ratings);<br>(b1) an instrument level test opened by `startTest`, ending in `onTestDone`;<br>(b2) **a hub-launched test, then 3 practice takes, then `onBack`** (`tv-hub-test-then-practice-onBack`);<br>(b3) **abandoned exits** (`tv-test-end-unmount-incomplete`): the header back, the Today tab and Android back, each after 2 takes; a reload writes nothing (`tv-test-reload-no-row`, D19);<br>(c) a Show me / Listen first and nothing else;<br>(d) **the voice level test** (VoiceLevelTest.tsx) finished with takes, and (d0) one with 0 takes;<br>(e) **an Ear Find my level with ≥ 5 answers, then `rebuildProgress` from the server copy of its row**.<br>**Asserts:**<br>• `earned` is empty for all of them (no F01 from a test);<br>• (b1), (b2): exactly one new row of kind `test`, written from `TechLevelTest`'s unmount by `onTestEnd` (`tv-test-end-unmount-complete`); (b3): one `a` row each from the unmount. (b2) also has one `technique` row whose `total` and `durationMs` cover only the 3 practice takes;<br>• for (a)–(e): `resultDays`, `statsDays`, `completedChallenges`, `counts.lessons`, `measuredMsOn`, `takeCounts`, `sessionsSince`, the quests (`dailyQuests`) and `resultMinutesByDay` are unchanged; `streakDays`, `stats.days` and the server streak (through the SQL twin's fixture) gain only the test row's day (owner 2026-12-01), and nothing at all when no `test` row is written (d0);<br>• (e): the ratings are seeded from the `set` items, `placementUnlocks` are set, and **every** event of the row, before and after the rebuild, carries `test` (derived from `resultKind`), so none reaches `practiceEvents()` or E01's cold trials;<br>• (d): exactly one `test` row (`technique-test`, `test-voice-c-<ts>`, `xp` 0) and its `test-xp` row, and still no badge; (d0): no row and no `test-xp`; both: screen time is ledger kind `test`;<br>• **`badges-test-xp-award`** (D18): a complete keys test writes one `test-xp` row with 20 XP whatever its take count, and P03–P05, F01, `resultDays` and `measuredMsOn` are unchanged (the `test-xp` row adds nothing to `streakDays`; only the `test` row's own day does, owner 2026-12-01); an abandoned test writes none; a second complete keys test 10 days later writes none; one 31 days later writes one; a same-day retry and a second device on the same day give one row (same session id); a guitar test on the same day pays separately; **a second complete keys test 10 days later, with the first `test-xp` row pushed past the 100-row `history` trim, still writes none** (the window reads `lastTestXpAt`); **a Find my level with every answer skipped writes no row and no award** |
| **B7** hidden | no hidden def in `next`, "Next up" or any locked tile |
| **B8** no XP | the engine writes no `xp`, `granted`, `paidBonuses` or `weekGains` |
| **B9** no emoji | no emoji code point in the badge modules |
| **B10** idempotent, union, device-independent | `badgeLogAfter` twice = once; `merge(a, b) = merge(b, a)`; earliest date wins; unknown keys survive and `readLog` drops them. **Two devices** given the same synced data (rows, drill items, settings, `badgeFacts`, streak days) derive the same keys with the same dates. A device-local field changed on one device only (`statsDays`, `counts`, `sessions`, `vocal`, `gameTiers`, `pitchMemory`, a row's local `course`) changes no key, **except** P01, P02, P04, F20 and F21 on a day whose only source is one of `streakDays`' three local inputs (a `stats.days` mark, a `daily` play or a `g:` event, §1.1); there they move together with the visible streak. **Fixtures:**<br>• **1,200 server rows on a fresh device:** after `syncProgress`, `resultDays` and the P values equal those built from all 1,200;<br>• **a drill merge during a session** brings device A's newer item: device B's evaluation makes no card candidate, only a dot;<br>• **a direct client insert into `toneturn_badge_facts` is refused** (select-only RLS), and a put with an unknown prefix is rejected;<br>• **two devices write `badgeFacts` concurrently** (`vocal:1303` on A, `rushBpm` on B): after both syncs, both rows exist on the server and on each device;<br>• **`badges-facts-signed-out`**, **`badges-facts-local-card`**, **`badges-facts-queued-put`** (§2.3);<br>• **`badges-p05-over-100`**: 150 lesson rows in one month with correct answers in the challenge area; `challengeMonth` equals the sum over all 150, on a fresh device too, and the card value never decreases within the month;<br>• **`badges-f01-old-course`**: a guitar session, then 120 keys rows; F01:guitar keeps its date on a fresh device;<br>• **`badges-signed-out-150-then-sign-in`**: 150 lesson rows signed out in one month, with correct answers in the challenge area, then sign in and sync. `challengeMonth`, `resultDays` and `firstRow` are unchanged by the sync, and a second device derives the same values and the same F01 date (relies on TV's keep-until-uploaded rule, §1.1);<br>• **`badges-p05-month-date`**: a month crosses tier I on device A today; a fresh device B derives it a month later. Both log P05#1 with the date `<month>-01`;<br>• **`badges-tier-dates-second-device`**: device A crosses P03 I and II on different days and T05 I and II in different weeks; a fresh device B derives all four keys with A's dates;<br>• **`badges-p05-late-month`**: a late upload makes an earlier month qualify; every device lowers P05#k's date to the same month;<br>• **`badges-facts-prune-not-resent`**: a `chal:` key past the prune window is dropped from the cache and never re-sent;<br>• **`badges-item-dates-second-device`** (§1.1);<br>• **`badges-e05-never-falls`**: level 2 passes, then 30 wrong trials; E05 keeps 25¢ and its date on the earning device and on a fresh device;<br>• **`badges-social-dates`**: three friends; a first league row **placed at tier 4 by rating gives no S02**; a later promotion from 4 to 5 in week w gives S02 I and II, both dated w; two done dedications; a second device derives S01, S02 and S05 with the same dates;<br>• **`badges-chalwon-cutoff-month`**: the cutoff month qualifies; after its `chal:` rows are pruned, a fresh device still derives that month from `chalwon:`;<br>• **`badges-facts-fast-clock`**: the device clock runs 10 minutes fast for the whole run; every put lands with `at` clamped to the server's now, and a second device sees the facts; a `prefix` refusal is never re-sent;<br>• **`badges-tier-before-key`**: a fact that met T05 I before `tier:` keys existed, then rises past II; T05 I keeps the old `at`;<br>• a **companion reward row** (D20) changes no P03, P04, P05 or F01 value |
| **B11** every tier reachable (strict) | **Every tiered def declares `type: 'count' \| 'ordinal'` and `supply`**; a tiered def without both fails.<br>• `count`: for each course a def is offered on, every tier ≤ 0.6 × `supply(cat, course)`.<br>• `ordinal`: the top tier ≤ the maximum `supply` returns (TX 9, 4 milestones, 4 conditions, Stage 6, league 7, T02's 2.0, T04's catalogue ceiling, T05's ♩240). For lower-is-better ordinals (D05, E04, E05) the best tier ≥ the minimum reachable value (cv 0, 0¢, 10¢). `supply()` always returns a number for ordinals.<br>• `count` supplies that come from drill items are capped at the 5,000-row drill sync limit (drill_items_guard.sql).<br>• `'unbounded'` is allowed only for the §1.4 list, checked against one literal list in the test, which D13 and §1.4 also cite.<br>• Path supplies (C01, C02, C03) are computed by `buildPath(courseBase(c, 'student', [], 'off'))`, as `review2/cnt.ts` does; B01's is the full-week supply of §1.2; T01 / T03 / D02 count catalogue items and levels per course (`review3/cnt3.ts`).<br>• Also: G01 has ≥ 3 verified games per offered course; V01 refs are verified levels; D01 / F09 only on courses with 12-key levels; B01 is not offered where a fresh-only area has supply 0 (voice) |
| **B12** test takes stay out | **`applyTake(…, { test: true })`** leaves `cleanBpm`, `goalBpm`, `streak`, `fails`, `ewma`, `takes`, `last`, `activeMs`, `history`, `passLog` (no conversion from `history` either, ladder.ts:125), `channels` (with `channels[ch].at`), `rubato`, `firstClean`, `closedAt`, `overAt`, `climbAt`, `vyN` and **`targetBpm`** (ladder.ts:127) unchanged. It writes only `test` (plus E0's `channelSeen`). **A test-only item** (`takes: 0`) counts for no "started" reader: `familyLevel` (ladder.ts:360 filters `takes > 0`), axis ranks, projection, Level 0. **`drillMerge.ts`** merges `test` (max per field, latest `at`) and `firstClean` (earliest `at`, its `bpm`). `drillEvents(…, { test: true })` events carry `test`. **`App.take()` with a test take** books nothing (A-PM-3 step 3). `recordDrillNow` with `extra.test` writes no `stats.days`, XP, counts, `withDrillGains` or `takeCounts`. **`bookDrillTake(…, test)`** books ledger kind `test` and does **not** add to the module `run` (storage/practice.ts:237–238), so no later technique row's `durationMs` holds test minutes. `measuredMsOn` excludes kind `test` |
| **B13** one event reader (G-EV) | **Static, AST:** no read of `.ratingEvents` in `src/ui/**`, `src/engine/**` or `src/storage/**`, except the reasoned entries in `tests/guards/allow.ts`:<br>• storage/progress.ts writers (id dedupe and trim, `ratingsOf`, `practiceEvents` itself);<br>• the Elo fold (`foldFromMemo` / `trimIntoBase`);<br>• the placement-aware `catchup.ts` and App.tsx `recalibration` (:1693, :1698);<br>• **the rebuild merge**, sync.ts:39–50;<br>• **`?.length` in effect dependency lists**: Path.tsx:214, App.tsx:1677, App.tsx:1817.<br>Everything else reads `practiceEvents(p)` |
| **B14** one result reader (G-RES) | **Static, AST:** no read of `.history` on a `Progress` value in `src/ui/**` or the visible engines, except the reasoned entries in `tests/guards/allow.ts`: the writers (`applyResult`, including its `testsDone` write, TV §4.2 step 5, and the store), the sync merge and upload (sync.ts, cloud.ts:132 `currentResults`), `freshStart.ts:98` (any row means the app was used), the practice log screen (PracticeLog.tsx:28, :33, `self` rows only), and the history list (Stats.tsx:817, :895), which shows a `test` row as "Level test · Keys" (TV §4.2). Everything else reads `practiceResults(p)` (A-PM-3 step 8b) |

Report mode from B0; fail mode from B4.

---

## 4. Records strip

**Where:** Progress → Badges below "Earned", plus a two-record line on Profile that shows two rows of this same strip. **This strip is the only personal-records surface** (owner P3, PM v12 §6.20): `RecordsCard` (Stats.tsx:741–772) is deleted, Overview links here, and achievements.ts:95 `longestStreak` retires with achievements.ts (the Longest-streak row below is its one home). SessionEnd's volume chip (PM §6.24) is a session moment, not a record. Records are not badges: no card, no pip, no feed.

| Record | en / he | From |
|---|---|---|
| Longest streak | Longest streak / הרצף הארוך ביותר: "{n} days" / "{n} ימים" | **its real best run with a date**: the larger of the live P01 `best` (`streakDays` with freezes and weekly-target rest days; device-dependent on the three local inputs of §1.1) and `badgeFacts` **`streakBest`** (`max`; `v` = the run length, `at` = the run's last day), which the evaluation effect raises whenever the live best exceeds it. So the record keeps its best length and date, never a tier threshold, and never goes down when `streakWeekly` changes |
| Best week | Best week / השבוע הטוב ביותר: "{h} h {m} min" | the best locale week of Σ `resultDays[d].ms` (synced; `sessionTotals` is device-local and not read) |
| Fastest clean | Fastest clean / הנקי המהיר ביותר: "{item}: ♩{bpm}", ≤ 3 | the 3 most-played families: max `cleanBpm` over items at ≥ 95 % of target (practice-only after D8) |
| Kit records | Kit records / שיאים במערכת | `levelRecord` (drumRecords.ts:19) ≤ 2; "Rudiment Rush: ♩{bpm}" (`badgeFacts.rushBpm`) |
| Game | Furthest game stage / השלב הרחוק במשחק: "{item}: `stageLabel(n)`" | max `badgeFacts` `game:*` |

Every record reads synced data only (D17). The v3 rows "Longest run of right answers" (`records`) and "Longest echo chain" (`games`) read device-local fields, so they are dropped. A row shows only when its value exists and is ≥ 1. With no rows there is no strip.

---

## 5. The shelf (Progress → Badges, `ui/BadgeShelf.tsx`)

**Layout.** One column; cards on `--card` with `--radius` and `--shadow-s`; card titles `--st-card-title`. A course filter ("This course · {course}" / "All courses") uses the Badges.tsx:236–244 pattern.

### 5.1 Recent

"Recent" / "לאחרונה". The last 3 keys by **earned date** (true and consistent; D2). Each shows a 72 px disc, the name and the fact line, e.g. "C major · hands together · ♩72 · 3 Dec".

### 5.2 Next up

"Next up" / "הבאים בתור". At most 3 rows (§2.5).
- **Each row:** a 40 px outline disc, the name, `remains`, and a bar (`--st-tonal` track, `--st-tonal-ink` fill, ≤ 92 %).
- **Absent** when there is no row.
- **Consistent:** it reads the same log as the pips.

### 5.3 Earned by family

One card per family with an earned badge, ordered L, F, D, T, C, R, E, B, V, P, S, G:

| Family | Header en / he |
|---|---|
| L | `LEVEL_WORDS.levelsFamily` (Levels / רמות) |
| F | Firsts / ראשונים |
| D | Depth / עומק |
| T | Tempo / טמפו |
| C | Path / מסלול |
| R | Pieces & songs / יצירות ושירים |
| E | Hearing & reading / שמיעה וקריאה בתווים |
| B | Breadth / רוחב |
| V | Voice / קול |
| P | Persistence / התמדה |
| S | Together / ביחד |
| G | Games / משחקים |

Within P, the shelf and "Next up" order is **P02 Steady Weeks, P03 Hours Played, P01 Streak, P04 Full Sessions, P05 Monthly Challenges** (O4: steady weeks and hours lead).

- **Headers show a count only:** "8 badges" / "8 תגים"; "1 badge" / "תג אחד".
- **Tiles:** a 64 px disc, the name, pips (filled = earned, one outline = the next tier when it exists). The tier lives only in the disc's `aria-label` ("II of IV" / "II מתוך IV"), never in rendered text, and "דרגה" is never used (G2-e).
- **The Levels card groups by area:** First steps and then the highest level (`<AxisName> · <LevelName n>`); course levels first; the earlier levels are in the detail sheet.

### 5.4 Records

§4.

### 5.5 Empty state

"Your first badges come with your first exercises." / "התגים הראשונים מגיעים עם התרגילים הראשונים."

One small button: "Start practising" / "להתחיל לתרגל" → Today.

### 5.6 Links to sources

| Badge | Opens |
|---|---|
| F, T, D | the item page |
| L | the area row (PM §6.2) |
| C | the path node |
| R | repertoire / My song |
| E01 / E02 | Over time (channels) |
| E03 | the transcription coach |
| E04 / E05 | the Ear area |
| V | the vocal level |
| G01 | the course games |
| S | Friends / the class |
| P | Over time |
| K | the family hub |

The detail sheet shows the earned tiers with their dates, and the next tier's `remains` only.

### 5.7 The disc (`ui/BadgeDisc.tsx`)

- **Construction:** three stacked tonal sheets from `paper/kit.ts`, no outlines. One glyph per family plus a corner course tab.
- **Tier:** pips under the disc, never colour alone.
- **Sheet hues:**

  | Family | Hue |
  |---|---|
  | F | lemon |
  | L | purple |
  | P | teal |
  | T | tangerine |
  | D | lilac |
  | C | sky |
  | R | pink |
  | E | sky |
  | B | teal |
  | V | teal |
  | G | lilac |
  | S | pink |

- **Contrast:** the lemon (#ffd43b), teal (#12c9b4) and sky (#3ab8ff) sheets carry **ink glyphs** (`--ink-c` #1e1033), never white. There is no yellow-on-white and no pale yellow behind a glyph. `scripts/contrast.mjs` and `scripts/yellow.mjs` must pass.
- **Next up rows** use the outline state (`--line-strong` sheet, `--ink-dim` glyph).

### 5.8 Sharing

- **The card:** 1080 × 1080 through `shareCanvas` (Stats.tsx:1079, kept). It shows the disc, the name (700 64 px), the fact (40 px `#ddd3f5`), the date and course, the tier numeral, and the wordmark.
- **Never:** a metal, "unlocked!" or emoji.
- **File name:** `toneturn-badge-<slug>.png`.
- **Firsts are shareable by the learner.**

### 5.9 Pin to profile (SOCIAL v2.6 §9.3, A-SOC-B-1)

- **Pin to profile** / "להצמיד לפרופיל" in an earned badge's detail sheet: **up to 3 earned badges**, written by `toneturn_set_pins` (SPEC-SOCIAL v2.6 §3.3) as `{b, t}` (`b` = `<def>[:<inst>]` or a K id, `t` = the tier 1–4 or null) and shown on the friend card.
- The client offers only earned badges; a fourth pin replaces the oldest after a confirm; unpinning is one tap.
- **Visibility is SOCIAL's:** effort pins (the P family, S02 and, since SOCIAL v2.6 A-SOC-B-1, **every pinned first**: each F id, F20 and F21 included) show only to friends at `'activity'`; other pins, K summits included, are levels class (shown unless `'nothing'`). Firsts stay private unless the learner pins one.

---

## 6. The unlock moment

### 6.1 Timing

**Shown:** at a block or session end, after a lesson's result, or on a non-practice route after a save.

**Never shown:**
- during a take, a count-in or a coach run (`useCoachQuiet`);
- while a practice run is active on drills, licks, vocal or game routes (fix F5).

### 6.2 One card per session

| Case | What shows |
|---|---|
| Budget | At most one card per practice session (`SessionRecord.id`); outside a session, at most one per local day |
| **Priority** (D15) | **F04, F05** (the owner's named firsts, once each) > **L01** (recurs per area) > the rest of F > D / T > C / R / E / B / V / K > **P02, P03, P01, P04, P05** (O4 order) > S. Ties: earlier evidence first. G02 never gets a card |
| A level-up moment is due (PM §6.11) | It leads. **One combined "Also" line** for the level-up card: first PM §6.11's extra level-ups, then the session's badges by priority, **at most 2 names in all**, on one line at 320 px. E.g. "Also: Time · Level 2 · Hands together" / "וגם: Time · רמה 2 · ידיים יחד". Level badges are already the card's content |
| Otherwise | One `BadgeCard` for the highest candidate (§2.2). Its "Also" line names **up to two more** candidates by priority, e.g. card "Technique · First steps", line "Also: Hands together · Time · First steps". An "Also" name is plain text, one line at 320 px; a third name never squeezes in |
| The rest | The SessionEnd line "+2 badges on the shelf" / "‏2 תגים חדשים על המדף", plus the "new" dot. No toast. Beyond the card and its "Also" line, firsts go only to the shelf. That is the week-1 lever T3 relies on (§7.1). **v14:** this device's leftover candidates also wait in the card queue (§12.6, D21) |
| `settings.cleanView` (App.tsx:1806) | Suppresses the card and the SessionEnd badge line. The shelf still updates |

### 6.3 The card (`BadgeCard` in `UnlockHost`)

Slide 6 (`.lu`, progress-model.html:218–230):

| Part | Value |
|---|---|
| Background | `#1a0d30` |
| Disc | `BadgeDisc` 120 px; the sheets stack in, ≤ 0.8 s (paper/motion.ts `playIcon`) |
| Kicker | "Badge · Piano" / "תג · פסנתר" (12 px, letter-spaced, `#c9bbef`) |
| Title | **700 30 px**, white |
| Fact | 14 px, `#ddd3f5`, ≤ 2 lines at 320 px |
| Tier | pips |
| Button | one "Continue" / "המשך": 52 px, `--lemon` with `#1e1033` ink |

**Never:** particles, auto-advance, Toni celebrating, confetti, emoji, metal words, "New badge!", "Nice!".

**Reduced motion:** a static disc and a 120 ms fade.

**Accessibility:** `role="dialog"`, `aria-modal`, `aria-labelledby`; `aria-live="polite"` with "{kicker}. {name}. {fact}"; focus on Continue; Esc closes; focus returns.

**Fit:** 320 × 720.

### 6.4 Combination with the level-up

The host and the budget are shared. A jump gives one moment and all its level badges.

### 6.5 The feed and privacy

**The rules are SPEC-SOCIAL v2.6 §3.4's** (v13.3; this section only lists what badges post). The badge payload is `{id, tier}`.

**Posted** (as `badge`): P01–P05 at tiers III–IV (tier 3 or 4) and the K summits (a K id, tier null). **P posts are effort class:** posted and shown only under `'activity'`. **K summits are levels class:** shown unless sharing is `'nothing'`, the same class as K pins (§5.9). The server enforces both at post time and at read time; the client still respects `effectivePrivacy(...).feed` (App.tsx:1712).

**Not posted:**
- Levels and the first standard (they already have `level` / `standard` rows, PM §6.13, socialRound.ts:111–114);
- firsts (private).

`activityText` (socialRound.ts:136): "earned a badge: {name}" / "קיבלו תג: {name}". Unknown keys render nothing.

---

## 7. Pacing

### 7.1 Targets (unit: an event, D11)

| Period | AB target (non-Level events) | Level events (L01–L03), reported |
|---|---|---|
| Week 1 | about 1 per practice day | First steps as areas start |
| Weeks 2–4 | about 2 a week | — |
| Months 2–3 | about 1 a week | Level 1s |
| Months 4–12 | 2–3 a month | — |
| Year 2 on | 1–2 a month | — |

**Targets the harness checks** (met by tuning thresholds, not by runtime rules; R2):

| # | Target |
|---|---|
| T1 | ≤ 1 card per session; cards a week ≤ practice days (hard, by construction) |
| T2 | non-Level medians within ±50 % of AB's targets per persona, for casual, regular and daily |
| T3 | **≤ 6 non-Level, non-F events in any week.** The F family (hidden, single and front-loaded by design: a dedicated learner's week 1 holds F01–F08 and F20) is outside T3. Its week-1 burst reaches the learner through the lever that exists, D2 / §6.2: one card a session naming up to three badges, and the rest on the shelf only |
| T4 | no week in weeks 1–6 without an event (any family) for **non-placed** learners practising ≥ 3 days, in ≥ 90 % of runs. **The placed persona runs in report mode with the narrow rule** (only weeks before its first measured level-up are exempt), and is never in fail mode. **Stated honestly:** in the model, placed learners on **voice, Ear, bass and drums** have an empty week in weeks 2–6 in every run (keys and guitar in none). Their measured jumps land in week 1, and the next level and the next firsts are weeks away. No source is added to fill those weeks: a badge made to fill an empty week would be the engagement-contingent reward R2 removed |
| T5 | every tier reachable (B11), hard |

The old H3 / H4 (queue waits) are retired with the queue. v14's card queue (§12.6, D21) holds no badge back from the shelf; it is checked by T6 and D22 by T7 (§12.5).

**Cards the learner sees in week 1:** at most one per session (T1). In the model that is about 1 a practice day for every persona, which is AB's "about 1 per practice day" as experienced.

**Why Levels are apart (D11):**
- Every Level badge and every First steps badge is an owner-requested badge that maps 1:1 to a measured `LevelUp` (PM §2.8). Its cadence belongs to the measurement model, not to badge tuning.
- Counting them inside AB's bands would force cutting owner-requested badges.
- What the learner experiences is still capped by T1.

### 7.2 The harness (`tests/badgePacing.test.ts`, B2): the only evidence

**Learners.** `tests/fixtures/badgeLearners.ts` builds real `Progress` + `Settings` per course (keys, guitar, bass, drums, voice, ear) × persona:

| Persona | Pattern |
|---|---|
| casual | 3 days, 15 min |
| regular | 5 days, 30 min |
| dedicated | 6–7 days, 60 min |
| returner | 4 days, 25 min, with a 3-week gap |
| daily | 7 days, 20 min |
| placed | regular, placed at Level 3; levels awarded only from measured jumps |

Each runs with 4 seeds, and each seed takes about half of the optional branches. Every learner also runs one level test in week 1 (B6), which must change nothing.

**Writers:**
- takes go through `applyTake` (ladder.ts:119), on items drawn from the real catalogue in path order, with PM E0 channels (so fresh and sight follow the real shape supply);
- results go through `applyResult` (progress.ts:866);
- sessions go through `withSessionRecord` (progress.ts:1420);
- Ear trials and LevelUps go through the PM modules.

**Run:** `evaluateBadges` after each practice day, then `badgeLogAfter`; the card choice is simulated per session. It asserts T1–T5.

**Fail modes:**
- T1 and T5: fail from B2.
- T3 and T4: fail from B4, with these accepted tolerances until real data exists:
  - T3 ≤ 7 for the dedicated and daily personas;
  - T4 ≥ 80 % for casual.

  Both are named in §7.3.
- T2: a report (warning), because the AB bands are medians of a crude estimate.

The owner's two calibration accounts are checked by a local script, `scripts/badge-pacing-real.ts`, on exported JSON outside the repo. Ids never enter the repo.

### 7.3 Assumptions model (not evidence)

**The model** lives in the repo at **`scripts/badge-pacing-model.mjs`** (committed with v3; header and T3 label refreshed in v5). Run it with `node scripts/badge-pacing-model.mjs --unreached --t3`; it is self-contained, with no imports.
- The file's header and its T3 label ("non-Level, non-F events, every week") were updated in this round; the code always excluded F in every week, as the spec does.
- **v4–v5 catalogue changes are not in the model:** the synced streak days for P, T01 drums tiers, L06 at two tiers, `resultDays` and T02 at ×1.4 · ×1.8. None moves the early weeks (L06, T01 IV, P04's day rule and T02's top tier fall late), so the numbers below stand as assumptions.

v3 of the model:
- has no queue and counts events;
- includes First steps, Levels and a placed persona;
- uses the spec's course lists and per-course tiers;
- bounds by supply: fresh and sight shapes (§1.2), **concept steps, units, topic steps and full weeks (§1.2 path and full-week tables)**;
- uses assumed rates:
  - 0.4 new ear shapes and 0.3 sight shapes an hour, plus the piano daily dose;
  - 24 cold trials an hour for Ear;
  - concepts about 1 an hour on Ear and 1 per 3 h elsewhere;
- models areas opening one every 2 practice days;
- uses Level costs of 1.6 · L^1.75 area-hours.

Its numbers only show that the thresholds are plausible.

**Medians, 6 courses × 4 seeds:**

| Persona | Non-Level: week 1 per practice day | Weeks 2–4 a week | Months 2–3 a week | Months 4–12 a month | Year 2 a month | T3 max (non-Level, non-F) | Level events, year 1 | All events, week 1 per practice day | All, months 2–3 a week |
|---|---|---|---|---|---|---|---|---|---|
| casual | 1.0 | 1.0 | 0.9 | 2.3 | 0.8 | 4 | 20 | 2.0 | 1.2 |
| regular | 1.0 | 2.7 | 1.8 | 3.1 | 0.8 | 4 | 37 | 1.8 | 2.7 |
| dedicated | 1.67 | 3.7 | 2.4 | 2.6 | 0.8 | **7** | 61 | 2.5 | 4.0 |
| returner | 1.0 | 2.0 | 0.9 | 3.3 | 1.2 | 5 | 29 | 1.75 | 1.3 |
| daily | 0.86 | 2.3 | 1.9 | 3.2 | 0.9 | **7** (1 of 24 runs) | 35 | 1.57 | 2.9 |
| placed | 1.0 | 3.0 | 1.7 | 3.1 | 0.8 | 5 | 23 | 2.4 | 1.7 |

**Against T1–T5:**

| Target | Result | Status |
|---|---|---|
| T1 | ≤ 1 card a practice day by construction | met |
| T2 | casual, regular and daily within ±50 % except regular and daily months 2–3 (1.8–1.9 against about 1) and casual weeks 2–4 (1.0 against about 2) | **acceptable, handed to B2** (the round-2 review judged these real-threshold misses; levers: G01 / R04 / D02 tier I for months 2–3, P02 / P03 tier I for casual) |
| T3 | ≤ 6 for casual, regular, returner and placed; 7 for guitar-dedicated (all seeds; week 3 or 6, when several tier I's cross for a 7-hour-a-week learner) and for one keys-daily seed | **acceptable, handed to B2**, with a ≤ 7 tolerance for dedicated **and daily**; lever: guitar T04 / D07 / K tier I. The model already moved T04 to 10 / 32 / 70 h and K to 52 h |
| T4 | non-placed: every run has an event in each of weeks 1–6, except casual in 4 of 24 runs (83 %) | **acceptable, handed to B2** (round-2 judgement), tolerance ≥ 80 % for casual. Placed: report only, with the narrow rule and the empty voice / Ear / bass / drums weeks stated above |
| T5 | B11, by the §1.3 tiers | met |

The v2 lever "raise F08 / T02" is deleted: F08 is a single first, and T02 cannot fire in week 1.

**Long-horizon tiers** that no modelled persona reaches within 2 years (reachable by supply, slow by design): T01 IV, D01 IV, D02 IV, D04 IV, E06 IV, S01 III–IV.

---

## 8. Fix list (current bugs)

| # | Bug (HEAD) | Fix |
|---|---|---|
| F1 | "Contrary Motion" = `tech:scales:5` (badges.ts:573), while scales level 4 is contrary (generate.ts:6120): titles are indexed by position | retired; F05 reads the itemId |
| F2 | 26 of 98 families' title lists don't match their level counts; 201 shown levels have no badge. Examples: scales 7 / 36, harris 7 / 29, k-sharm 7 / 48, k-cadlib 7 / 29, k-lh 18 / 17, g-hlfast 5 / 4. Full list: scales, arpeggios, fingers, control, advanced, harris, jazz, voicings, accomp, k-sixdim, k-bebop, k-reharm, k-vl, k-keys, k-vocab, k-phrase, k-solo, k-tune, k-ctx, k-harrisline, k-lh, k-gig, k-cadlib, k-keylick, k-keyx, g-hlfast | retired (L02) |
| F3 | `pitchCents` is never written (achievements.ts:107) | replaced by `finePitch` (E05, B0) |
| F4 | `steadySec`, `fretboardAll`, `eqThird` and `duelsWon` are never written (stats.ts:68–75) | `steadySec`: B0 (V02); the rest dropped |
| F5 | the overlay opens between drill takes (App.tsx:4985–4987, effect :1817) | §6.1 |
| F6 | toasts (App.tsx:1810, :1665, :1673; achievements.ts:213) | removed |
| F7 | zeros and counters: Badges.tsx:84, :131, :199, :249, :274, :298; Stats.tsx:1012; Extras.tsx:166; strings.ts:795, :1729 | removed (B2) |
| F8 | metal words: Badges.tsx:44–48, :168, :191; BadgeUnlock.tsx:154; Stats.tsx:161 | removed (B1) |
| F9 | `tempoRecords` counts every rise of the ladder's goal (progress.ts:1058) | retired |
| F10 | `evenCv` takes any tempo (progress.ts:1059) and is a persistent min | `evenCvTarget` (D05); `evenCv` dropped |
| F11 | `cleanItemsOf` (badges.ts:743–756) misparses drum ids | parse by `ItemState` fields; drum `kind` = `<level>:<name>` |
| F12 | **A level test is recorded as practice.**<br>• Its takes write ladder state, events, XP and time (Drills.tsx:3358–3359, :3423–3424).<br>• `App.take()` books the take count, session tally, band time and plan credit (App.tsx:2199–2218, :5034–5035, :3240).<br>• `bookDrillTake` books ledger `technique` (storage/practice.ts:230–239).<br>• The result row `technique-test` (App.tsx:5078), or `technique` for a hub-launched test (:5055), makes a practice day, a streak day and a session (progress.ts:1568–1578, :1589–1593; courseStart.ts:197).<br>• Its sight and ear checks use up the items' fresh chance (channel.ts:25) and today's sight dose (channelPlan.ts:263, :295) | A-PM-3 (PM E0) |
| F17 | raw `ratingEvents` readers see placement-free but test-full events: quests (quests.ts:43, :65, via TodayCards.tsx:136), Path (Path.tsx:176), plateaus (PracticeDiary.tsx:667), SkillMap (:136, :206), Arcade (:310, :393), Compare (:78), Stats (:503, :553, :576), Extras (:64), App.tsx :576, :4083, :4617 | `practiceEvents()` + B13 (A-PM-3 step 8) |
| F18 | the memo checklist would have counted as "by heart" (Repertoire.tsx:292, :441 → `pieceLadder`) | D14 |
| F19 | E04 / E05 were luck-driven (a single-trial min; a 2-choice test at 8 items) | §1.3 E04 / E05 |
| F13 | `feedWorthyBadge` posts firsts (socialRound.ts:78) | `def.feed` |
| F14 | emoji in `RULES` (achievements.ts:92–139) | retired |
| F15 | the Hebrew-only weekend default (App.tsx:1795) | retired |
| F16 | voice sight levels are fixed melodies (vocal.ts:1205–1211) but would count as sight-reading | voice is out of F06 / E02 (R5) |

---

## 9. Build phases

- `npx tsc -b` before every commit.
- Spec-only review rounds until clean before B3.
- **Order:** TV phase 0 (`updateProgress`, `resultKind` with the `test` row and its SQL twin) and PM phase 0 (`LEVEL_WORDS`, `AxisName`, `tests/guards/ast.ts`) → **PM E0 with A-PM-3** → B0 …
- **Precondition:** PM v8 points to this spec's A-PM-1 … A-PM-9 (v13.1) before E0 is built, TV v20–v23 carry the `streakDays` block, the keep-until-confirmed trim, the field classes and step 0b's list; the server streak's phase-0 SQL change (§10) must ship before B6 can pass.

| Phase | Content | Tests |
|---|---|---|
| **(PM E0)** | freshness + **the `test` kind and test-take flag**, all of A-PM-3 steps 0–9 (0b, 4b, 8b and 9b included) | **B6, B12, B13**; PM G8-a, b, c, h; TV `tv-kind-parity-sql` with `technique-test` and `placement` → `test` |
| **B0** | writers: `firstClean`, `closedAt`, `overAt`, `climbAt` and `channels[ch].at` (+ their earliest-date drillMerge / `mergeChannels` rules, and the one-time backfill, §1.1), the `chorus:` fact writer, `finePitch[L].at`, `resultDays`, `resultAreas`, `firstRow`, `lessons[id].share` and `finePitch` (`applyResult`); the local-first `badgeFacts` cache writes and `mergeBadgeFacts`; `steadySec`, `evenCvTarget` (+ `m.bpm`); **`toneturn_badge_facts`** (table, select-only RLS, `toneturn_badge_facts_put` with the prefix rules, 2,000-row cap, cutoff filter, fresh-start delete) and its queued writers; `streakDays` (one function for the visible streak and P); the `assignDone` / `classLessons` mirrors stubbed; guards B1–B14 in report mode; extract and translate the strings (8 catalogues) | writer round-trips; merges (`resultDays` rebuilt from rows; `evenCvTarget` min; `finePitch` max / union; every `badgeFacts` key); **fine pitch: 19 of 20 trials at level 2 over 2 days (Wilson lower bound 0.764) gives 25¢; 18 of 20 (0.699) gives nothing; 8 of 8 in one lesson gives nothing**; two devices with the same synced data derive the same badge log (B10) |
| **B1** | `badgeCatalog.ts` (70 + K) with `supply()`, `badgeEngine.ts` (`badgeCtx`, `evaluateBadges`, `badgeLogAfter`, `readLog`), `badgeRecords.ts` | positive / negative per def (placement, test, demo, known-channel negatives); jumps; tiers passed through; B3 Proxy; B10; B11; ≤ 15 ms |
| **B2** | `badgeLearners.ts`, `badgePacing.test.ts`, `scripts/badge-pacing-real.ts`; the model copied to `scripts/badge-pacing-model.mjs` | T1–T5 per §7.2 fail modes |
| **B3** | `BadgeShelf`, `BadgeDisc`, records, `BadgeCard` in `UnlockHost`, SessionEnd line, share, App wiring (§2.6, §6); the LevelUp "Also" line with PM phase 3 | he / en × 320 / 390 / 1280 × light / dark; B2 and B7 renders; contrast.mjs + yellow.mjs; 320 × 720 |
| **B4** (with B3) | §3 deletions; migration §2.7; tests updated; guards → fail | migration fixture (implied maps only; `even-*` / `lick-10` re-derived); a stale device's union keeps unknown keys and `readLog` ignores them |
| **B5** | L01–L06 on PM phase 1 (LevelUp log) + phase 3 | a placed L3 learner's measured jump to L4 awards L01 and L02 1–4 (passed through) in one event, with no award at placement |
| **B6** | the feed with PM phase 6 | P III posts only with `'activity'`; F never; L not duplicated |
| **B7** | teacher mirrors; S03 / S04 on the shelf. **The piece coach's "From memory" run** (Pieces.tsx: a run of the whole-piece `join` chunk with the score hidden, graded like any chunk; on a clean pass at ≥ target it writes `piece:<pieceId>` and `piecebpm:<pieceId>` into the `badgeFacts` cache in its section, appends `fact:`, then queues the put); R03 on the shelf | class fixtures; a hidden-score clean whole-piece run writes the `badgeFacts` `piece:*` rows, a shown-score run does not, and memo ticks never do |
| **UI audit** | PM §12 matrix for the shelf, card, records and share | as PM §12 |

**Everything connects:**

| Connection | How |
|---|---|
| Path | C01 / C02 link to path nodes |
| Map | L01–L03 = the area levels |
| XP | none (O2) |
| Leagues | S02 |
| Level test | one `test` row; excluded from earning and from practice data (A-PM-3) |
| Workout | P04; cards at session end |

---

## 10. Amendments to SPEC-PROGRESS-MODEL (to apply there; not edited here)

**Status:** PM v8 (`58ef7831`) points to this A-PM-3 (the badge-specific steps 1–4b, 7, 8, 8b, 9) and to TV §4.2 for steps 0, 0b, 5 and 6, and to A-PM-9, instead of copying them.

- **A-PM-1 (§6.12, checked against v3 and v4).**
  - Point 4's rename table and the `BadgeTone` (tone1…top) row are moot: the generated families retire, and SPEC-BADGES shows tiers as pips with no tone.
  - "The badge system stays" is implemented by SPEC-BADGES (`BadgeShelf`, `UnlockHost`, share). The files badges.ts, gameBadges.ts and achievements.ts are replaced.
- **A-PM-2 (§11 phase 5).** The badge part of phase 5 is SPEC-BADGES B3 + B4; phase 5 merges with them.
- **A-PM-3: Level tests are not practice.** Canonical text (v12) for the **badge-specific steps 1–4b, 7, 8, 8b and 9**, for PM §3A.8 and phase E0; PM points to these. **The test-kind mechanics are normative in SPEC-TEACHER-VIEW §4.2** (v20 `c1a941ca`, its A-PM-3 steps 0, 0b, 5 and 6); here each is a pointer plus what badges add. It is a bug fix and ships with E0, which already rewrites `defaultChannel` and extends `drillEvents` at the level-test call sites. It replaces v8's A-PM-3, which restated TV's steps, and PM v7's copy of v7's.

  **0. The `test` result kind.** Normative in SPEC-TEACHER-VIEW §4.2 (kind table and step 0: lessons `technique-test` and `placement`, matched after `reward`). Badges add: no `test` row reaches a badge view (B6, B12), and F01 never counts one (§1.1). The D18 award row (`test-xp`) is kind **`reward`**, not `test` (matched first, through `XP_ONLY_IDS`).

  **0b. `applyResult` on a `test` row.** Normative in SPEC-TEACHER-VIEW §4.2 step 0b (kept: `history`, `lessons`, `applied`, the placement seeds; every derived event carries `test`; skipped: stats, XP, review, snapshot and the four badge fields `resultDays`, `resultAreas`, `firstRow`, `finePitch`, TV v20; owner 2026-12-01: `bumpStreak` and the day in `stats.days` are kept, TV v32.5). Badges add: so a level test reaches no P03, P04, P05, F01 or E05 value. The test row's own `xp` stays 0; D18's 20 XP arrives only through the separate `test-xp` reward row, which `applyResult` treats like any XP-only row (XP only; no stats, day or badge field).

  **1. `TakeOpts.test?: true`** (ladder.ts:21). `applyTake` (ladder.ts:119) with `test` returns the state with every ladder field unchanged: `cleanBpm`, `goalBpm`, `streak`, `fails`, `ewma`, `takes`, `last`, `activeMs`, `history`, `passLog` (no conversion from `history` on old items, :125), `channels` (with `channels[ch].at`), `rubato`, `firstClean`, `closedAt`, `overAt`, `climbAt`, `vyN`, `targetBpm` (:127). Today :150 and :152 write `last` and `activeMs`.
  - It writes only `ItemState.test = { n, clean, sight, fresh, bestBpm, at }`. drillMerge.ts merges it as max per field, latest `at`, beside `activeMs` (:77).
  - It records the shape key in E0's **`channelSeen`**, so the item's next practice take is never fresh.
  - A test-only item (`takes: 0`) counts for no "started" reader: `familyLevel` (ladder.ts:360 filters `takes > 0`), axis ranks, projection, Level 0.

  **2. Events.**
  - **Drill events:** Drills.tsx:3358 and :3423 pass `test: true` to `applyTake`. Drills.tsx:3359 and :3424 call `drillEvents(d, m, at, session, n, ch, { test: true })` (events.ts:233, the signature E0 extends with `ch`), which adds **`RatingEvent.test?: true`** (rating.ts:42). These events live only on the device and in its drill items, never in a row.
  - **Row events** (Ear placement answers): flagged by step 0b from the row's kind.
  - The internal Elo fold keeps test events for adaptivity (PM §2.6), because that is never visible. No other reader sees them (step 8).

  **3. `App.take()` with a test take** (App.tsx:2199) books nothing:
  - no `bumpTake` / `takeCounts` (:2206);
  - no `noteTake` / `drillSession` (:2213);
  - no `saveRun(… bandMs)` (:2217);
  - no `creditTodayTake` (:5035, :3240);
  - **the App `onTake` wrapper (App.tsx:5034–5049), which runs before `take()`, skips all four of its credits for `m.test`**: `creditTodayTake` (:5035), the assignment tally (`asg.tally = tallyTake(…)`, which reaches S03 and the teacher's done), the checkpoint (`ct.clean.add`) and the taste (`tasteTake`). So a hub-launched test inside an `assign`, `check` or `taste` Drills session credits none of them;
  - no channel note.

  It calls only `store.recordDrill(st, evs, 0, m, { test: true })`. The flag reaches App through `onTake`'s `m.test`, which the level test sets in Drills.tsx.

  **4. `recordDrillNow`** (progress.ts:1047–1072) with a test take (**`extra?.test`**, as in §1.1; never `state.test`, the item's persistent accumulator). Its signature, and `recordDrill`'s (progress.ts:1044), widen to **`extra?: { takeCounts?: TakeCounts; test?: true }`**:
  - adds the test events to `ratingEvents` (`withEvents`, :1065) for the internal Elo fold only;
  - **skips `statsAfterEvents`** (:1066), so `addItems` (stats.ts:316–326) puts nothing into `statsDays[day].byArea`, and `statsHours`, `records` and the peaks (`addLevels`) do not move;
  - **skips `snapshot`** (:1067);
  - writes no `stats.days`, no XP, no counts, no `withDrillGains`, no `takeCounts` and no `badgeFacts` `chal:*` entry.

  So monthly challenges (ranks.ts:385–409), `statsHours`, records and snapshots never move from a test. **`bookDrillTake(state, prev, verdict, test)`** (storage/practice.ts:230–239) books ledger kind **`test`** and **does not add the lap to the module `run`** (:237–238). So the next technique row's `durationMs`, which is `takeRun()` + tail (:261–267), never holds test minutes. Placement outputs (`placedTier`, start goals) come from the level test's own result path (Drills.tsx:700–704 `summary` → `drillStart`), not from takes.

  **4b. The five-answer practice day.** Lesson `onStep` (App.tsx:4281–4283) does **not** call `store.markPracticeDay()` when the lesson is `placement`. `markPracticeDay` (progress.ts:1343–1352) would otherwise add a `stats.days` day from Find my level.

  **5. The writers, one per test.** Normative in SPEC-TEACHER-VIEW §4.2 step 5: the ids `test-<course>-<c|a>-<ts>`, `testOf` / `toneturn_test_of` (strict regex), the one shared malformed-id list, `testSessionId(course, complete, ts)`, `levelTested` on the rebuilt `testsDone[c]` with its `drillStart` and voice branches, the unmount `onTestEnd(complete, { takes, clean })` with the course from `courseOfInstrument(ds.instrument)`, the Ear test always `ear`, and the voice test writing one `test` row when it has takes (A-LT-TV-1 / A-LT-B-1; none at 0 takes); the lessons count of `toneturn_friends` is dropped (SOCIAL D1). Badges add only:
  - `rowCourse` reads `testOf(r.sessionId).course` for a test row (§1.1), and a test row never gives F01;
  - `testResult` and the Ear row pay `xp` 0. **On a complete test** (instrument `onTestEnd(true, …)`, a finished Find my level, VoiceLevelTest's `onDone`) the same handler then writes **`testXpResult(course)`**: the D18 row (`test-xp`, `testxp-<course>-<yyyymmdd>`, 20 XP), only if `lastTestXpAt[course]` is absent or ≥ 30 days old (A-LT-B-2). An abandoned test, 0 takes, or an Ear test with every answer skipped writes no award.

  The unmount writer's build notes (refs, one empty-deps cleanup, `complete` set before the parent call, StrictMode, Skip, the `drillsNonce` remount) and the `ProbeTake` note (the checks at Drills.tsx:3440 count in `takes`) are in TV v20's step 5.

  **6. Time and minutes.** Normative in SPEC-TEACHER-VIEW §4.2 step 6 (`KINDS` gains `test`, ledger kind `test`, `measuredMsOn` excludes it, `resultMinutes` null). Badges add nothing: P03 and P04 read `resultDays`, which step 0b skips.

  **7. Selection.** `unseenIn` (channelPlan.ts:263) and the piano sight dose (:295) read E0's `channelSeen` and `ItemState.test`, not `takes`. A tested item is not "unseen".

  **8. One event reader: `practiceEvents(p)`** (storage/progress.ts) = `p.ratingEvents` without `set` and without `test`.
  - **Moving onto it:**
    - quests (`dailyQuests`, quests.ts:43, :65, via TodayCards.tsx:136);
    - Path (Path.tsx:176); PracticeDiary `plateausOf` (:667);
    - SkillMap (:136, :206); Arcade (:310, :393); Compare (:78); Extras (:64); Insights (:70) and Lesson (:233), if they survive PM;
    - Stats (:503, :553, :576);
    - App.tsx :576 (`recentBySkill`), :4083, :4617;
    - `streakDays`' `g:` branch (today `practiceDays`, progress.ts:1595);
    - `withRatingGain` / `weekGains` (:205–214);
    - `statsAfterEvents`; snapshots;
    - `earTagsOf`, `subEvidence`, Ear readiness and the cold trials (PM §3.2, §3A);
    - SPEC-BADGES `badgeCtx`.
  - **Allowed raw readers** (each with a reason in `tests/guards/allow.ts`):
    - storage/progress.ts writers (id dedupe :207, :1021, :1063, :1213, :1285, :1297; trim :198; `ratingsOf` :192);
    - the Elo fold;
    - `catchup.ts` (:36, reads `set`);
    - App.tsx `recalibration` (:1693, :1698);
    - the rebuild merge (sync.ts:39–50);
    - `?.length` in dependency lists (Path.tsx:214, App.tsx:1677, :1817).

    achievements.ts:168 and rankBadges.ts:49, :71 go with their files.
  - **Guard G-EV** (SPEC-BADGES B13).

  **8b. One result reader: `practiceResults(p)`** (storage/progress.ts) = `p.history` without rows of kind `test`, `reward` or `self`.
  - **Moving onto it** (the `progress.history` readers on HEAD that count practice):
    - the quests' `sessions` and minutes (TodayCards.tsx:129–136) and `examCard` (:40);
    - Compare (:219);
    - Stats (:297 `resultMinutesByDay`, :376 `useWeekMinutes`);
    - App.tsx :360, :444, :1130, :1505, :1686, :1880, :2367, :2872, :2891, :3692, :3746, :3753, :3768, :3807 (`sessionsSince`), :4297, :4325, :5090, :5421, :5431;
    - Asides.tsx:58; Extras.tsx:21; Home.tsx:115; PracticeDiary.tsx:539;
    - courseStart.ts:165, :167;
    - momentum.ts:154;
    - App.tsx:2984 (`repDueKey`), App.tsx:2989 (`progress.history.length` in a dependency list), Friends.tsx:334 (`CourseXpLine`);
    - progress.ts:1561, :1589 (`streakDays`, today `practiceDays`), :1606, :1608 (gems);
    - snapshotInputs.ts:34.
  - **Allowed raw readers** (with reasons):
    - the writers (`applyResult`, the store);
    - sync.ts and cloud.ts:132 (`currentResults`, the upload);
    - `applyResult`'s `testsDone` write (TV §4.2 step 5; `levelTested` now reads `testsDone[c]`, not `history`, so it leaves this list);
    - freshStart.ts:98 (any row means the app was used);
    - PracticeLog.tsx:28, :33 (`self` rows by design);
    - the history list (Stats.tsx:817, :895), which shows a `test` row as "Level test · Keys" (TV §4.2) and never counts it.
  - **Guard G-RES** (SPEC-BADGES B14).

  **9. Tests.**
  - SPEC-BADGES B6 fixtures (a)–(e): placement only; `startTest`; the hub test, then 3 practice takes, then `onBack`; Show me; the voice test; Ear Find my level with a rebuild. Each asserts one `test` row or none, unchanged practice data, seeded ratings and unlocks, and `test` on every placement event after the rebuild. Also B12, B13 and B14.
  - G8: a level-test `ear-fresh` check writes no Ear skill, and a Find my level answer is never an Ear cold trial.
  - **TV-owned, specified in SPEC-TEACHER-VIEW §4.2**: `tv-kind-parity-sql`, `tv-server-streak-matches-client`, `tv-hub-test-then-practice-onBack` and the step-5 fixtures (`tv-test-end-unmount-complete`, `tv-test-end-unmount-incomplete`, `tv-test-reload-no-row`, `tv-test-session-parity`, `tv-test-course-from-instrument`, `tv-tests-done-past-100-rows`, the survives-sync, other-device, legacy and voice fixtures).

  **9b. Badge fixtures on the test path:**
  - **Second device** (after `syncProgress` on device B, which never saw the tests): an Ear Find my level from A leaves every badge view on B unchanged; a practice row from A gives B's F01 for that course through `rowCourse` / `firstRow`, never a `course` field (which B's copy lacks).
  - **Streak fixture:** a puzzle-only past day and a weekly-target rest day. P01 equals `streakOf(...).best` on the same device.
  - **P05 fixtures:** device A answers 40 Ear items in the month's challenge area; after B syncs, B's P05 count is 40, not 80. **A month reached by game rounds alone** gives P05 I, and the challenge card shows the same tier on both devices.
  - **A test-takes-do-not-move fixture:** an instrument test, then `completedChallenges`, `statsHours`, `records`, the peaks and `snapshots` are unchanged.

  **TV v20 (`c1a941ca`) and v21 (`f982a898`) have answered v9's to v11's asks** (v21: the `MEASURED_STREAK_FROM` gate is moot after the cutoff; the dated weekly target and locale `weekStart`): the client `streakDays(p)` block (distinct from the teacher's practice day; its call takes `{ targetOn, weekStartOn }` since TV v22–v23), the keep-until-confirmed trim (`confirmedIds`, 500 unconfirmed rows, `history` ≤ 600; it owns `tv-history-keeps-unuploaded`, BADGES owns `badges-signed-out-150-then-sign-in`), step 0b's four badge fields, and the step-5 build and `ProbeTake` notes. **Relayed to TV (round 13 m3):** which `dailyMinutes` writers (Settings ±, `raiseGoal`, `onDailyGoal`, App.tsx:3301) append to `dailyMinutesLog`, or a `minutesOn` fallback to the live setting after the last entry; P04 follows TV's answer. **Still open, TV-owned:** the live `toneturn_streak` still unions every `lesson_results` day (XP-only rows included; test and log rows now count by the rule too, owner 2026-12-01); TV's phase-0 SQL change is what makes `tv-server-streak-matches-client` and B6 pass.
- **A-PM-9 (§3A.8 cross-reference, sync).** Badges read only synced data (SPEC-BADGES D17). The four `progress` fields A-PM-3 step 0b skips for a `test` row, `resultDays`, `resultAreas`, `firstRow` and `finePitch`, are derived in `applyResult`, so `rebuildProgress` rebuilds them from server rows. PM's `ax:<course>` store and LevelUp log (§2.8) must sync, merged by union / max as PM states, because SPEC-BADGES L01–L06 read them.
- **A-PM-4 (§2.5).** `LEVEL_WORDS` gains `levelsFamily` ("Levels" / "רמות"). `allAreas` is already in PM v4 ("Every area at Level {n}"), and so is `first` ("First steps").
- **A-PM-5 (§9.3).** "The badge shelf" in the render set = `BadgeShelf`, `BadgeCard` and the records strip.
- **A-PM-6 (§6.12 ids).** Badge ids are SPEC-BADGES's: `L01:<course>:<area>` (First steps), `L02:<course>:<area>:<n>`, `L03:<course>:<n>`. They replace the placeholder `level:<course>:<area>:<n>` / `courselevel:<course>:<n>`.
- **A-PM-7 (D5 / §6.12 point 3).** "First skill" badge = SPEC-BADGES L01 "First steps", hidden. It gets a badge card when it is the session's chosen card, or a name in that card's "Also" line (§6.2); otherwise the PM §6.9 SessionEnd line carries it.
- **A-PM-8 (§8.1 rankBadges row).** PM's deletion of `techniqueOf` stands. SPEC-BADGES does not use it: its item views parse `ItemState` themselves (§1.1). `repertoireOf` (rankBadges.ts:16) moves to repertoire.ts before rankBadges.ts is deleted; SPEC-BADGES F13 / R01 / R02 read it there.

---

## 11. Owner questions

**One open question (v13.7; no behaviour change):**
- **Q-LINE: should line licks count for D08?** The 83 `lineLicks()` (licks.ts:344) reuse piano technique item ids (`k-bebop`, `k-vocab`, `k-harrisline`), so counting them would let technique practice close "licks" without the lick trainer and raise piano's D08 supply from 39 to 122. D08 stays on the 39 static `LICKS` unless the owner decides otherwise; a yes needs new D08 supply and thresholds and a B2 pacing rerun (§7.2). Recommendation: keep D08 on `LICKS`. **Decided 2026-11-30 (owner): accepted. D08 counts the 39 static `LICKS` only; line licks never count.**

**Settled without a question:**
- **R1:** the owner asked for "new skills" (AB §0) and approved AB's L family, which had it, so L01 is restored without a question.
- **R3:** R03 keeps its place in the 70 through a measured run (D14), so O1's count holds and nothing has to be put to the owner.
- **The rest:** UI and measurement details (D1–D16), thresholds from supply (B11) and the harness (§7).

---

## 12. Badges approved 2026-12-14 (v14)

**Owner decision 2026-12-14 (O6).** Seven definitions join, all inside existing families:
- **tiered, family D:** D09 Combinations, D10 Rule Plus and D11 Expression Range;
- **hidden firsts, family F:** F22 New Expression (one instance per axis), F23 Slow and Steady, F24 First Variant and F25 Swing Feel Study.

The catalogue goes from 71 to **78** (70 + P06 Steady Piece, built 2026-12-05 at badgeCatalog.ts:500 with no row in §1.3 yet, + 7).

Every existing rule applies unchanged:
- no XP (O2, B8);
- tiers I–IV as pips, with no metal word (D10, B1);
- no "x / y" text (B2);
- firsts are hidden until earned (O3, B7);
- one card per session (§6.2), now with the queue of §12.6;
- names are plain, at most 3 words and 22 characters (D9, B5).

**Ids.** Badge ids D09–D11 are definition ids (two digits). D1–D23 are decisions. To keep them apart, this section always writes a badge with its name ("D10 Rule Plus").

### 12.1 One record engine: what the triggers read

No new counter. Every trigger reads a record that an approved spec already defines, through the badge item views (§1.1, B3).

| Record | Defined in | Fields read |
|---|---|---|
| **Combination item:** a drill item whose id carries `:x-<axis>-<value>` suffixes (VAR §8.1), with its own tempo record (VL §5) | SPEC-VARIATIONS v2 §8.1, §5.1; SPEC-VARIATION-LOAD §5 | `firstClean.at` (set-once, §1.1); **`masteredAt`**, the date of VL §5.4's mastered flag (set-once, A-VL-B-1); the suffixes (its axes) |
| **Improvisation constraint item:** a stage take's rule plus axes, with its own tempo record (VL §11.1, "Improvisation stages") | SPEC-VARIATION-LOAD §4.1, §11.1 | the same fields; the main rule is the suffix `:x-con-<ruleId>` (A-VAR-B-1) |
| **Piece variant record** `pv:<piece>#<section>:x-…` | SPEC-LEVELS-BY-COMBINATION §6.7 | the same fields (A-LBC-B-1: a `pv:` record is a drill item of the one engine, synced by drillSync, merged by `mergeItem`) |
| **Slow item** `…:x-slow-<bpm>` | SPEC-VARIATION-LOAD §9.2, §9.6 | `firstClean.at`; the bpm in the suffix |
| **Beyond-zone combination record** `combo: { axes, tempoRatio }` | SPEC-LEVELS-BY-COMBINATION §13a; SPEC-BEYOND-L8 §2.0 | read by the records strip only (§4); no badge reads it, so the badge and the record never disagree on the date. Both come from the same item records |

**What "clean" means: the conjunctive multi-axis pass** (LBC §6A.2 R7; VAR §5.1). A take is clean for its combination only when **the notes ∧ the tempo and timing ∧ every active axis** are met.
- The notes use the material's own rule: a drill's slip allowance, or ≥ 95 % on a piece variant.
- The tempo and timing are the served tempo, on the AM §3.2 row of the material's tier.
- Every active axis passes its own threshold (LBC §6A.1). For `slow`, that is VL §9.4: onset error scaled by IBI, reaction taps under 30 %, `STEADY`, `driftOk`.

Two rules make the item's dates carry exactly this meaning:
- **Fully measured only (A-VAR-B-2).** A variation item's `firstClean`, `cleanBpm` and `masteredAt` are written only by a take in which **every suffix axis was measured** (`ax[axis]` has `n = 1`). An axis that the input cannot measure (mic Touch) is not active, so it neither blocks nor counts (LBC §6A.2). A take that leaves one unmeasured therefore writes the item's per-axis credit and nothing else. Without this rule, a MIDI-born combination replayed on the mic would date a clean take that never met all its axes.
- **Never from a test, a warm-up, "Slower" or a challenge miss:** B12 and the BEYOND-L8 §2.0 gate apply as for every item date.

**Counting axes.** `axesOf(id)` is one parser in the badge views. It returns the sorted `:x-` suffixes of an id.
- **Expression axes:** the 10 VAR v2 axes `loud`, `loud-shape`, `accent`, `artic`, `artic-shape`, `balance`, `pedal`, `swing`, `click` and `place`, plus `slow` (VL §9.2: it stacks under K like any axis).
- **Rule suffixes** (`con`) are counted apart.
- The notes, the key, the hands and the base tempo are never axes (LBC §2.2).

### 12.2 Single take or mastery (recommendation)

**Recommended: a single clean take for Combinations I–III, Rule Plus I–III and every first. VL §5.4 mastery (2 sessions) for Combinations IV only.**

Why:
1. **Mastery is IV.** VL §5.4 defines mastered as clean at ≥ 0.95 × the ceiling in 2 sessions ≥ `COLD_GAP_H` apart. The ceiling is the base's own clean tempo over its last 2 sessions (VL §5.3). So a mastered combination *is* "the full plain tempo, tempo ratio ≈ 1". If I–III also required mastery, they would already sit at ratio ≈ 1, and IV would add nothing beyond an axis count. The owner's four tiers only differ if I–III mark the first clean take.
2. **A conjunctive take is no cheap event.** It needs the notes, the tempo and k measured axes at once, at a tempo the learner has climbed to. A lucky pass of every verdict is a product of k + 2 probabilities.
3. **One record, no new counter.** I–III read the existing set-once `firstClean.at`, and IV reads VL's flag, dated `masteredAt`. A "clean in 2 sessions at any tempo" rule would need a third set-once field that nothing else uses.
4. **Firsts are single moments by definition** (owner).

### 12.3 The definitions

#### D · Depth (8 → 11)

| id | en / he | Courses | Trigger | Tiers | Fact |
|---|---|---|---|---|---|
| D09 | Combinations / שילובים | keys; drums; guitar, bass (tiers by axis supply) | `ordinal`, **cumulative** (as V01: tier k needs tiers 1 … k − 1 held). Over combination items and piece variant records with **no `con` suffix**:<br>**I:** a clean take (§12.1) of a combination with ≥ 2 expression axes;<br>**II:** with ≥ 3;<br>**III:** with ≥ 4 (VL §4.1: K = 4 only at W_min 8, the beyond-Level-8 zone, LBC §13a);<br>**IV:** a combination with ≥ 3 expression axes that is **mastered** (VL §5.4: ≥ 0.95 × its ceiling, the base's plain clean tempo, in 2 sessions), with III held.<br>Dates: tier I–III by the earliest `firstClean.at` among qualifying items; IV by the earliest qualifying `masteredAt`, never earlier than III's date (the cumulative rule) | keys, drums: I · II · III · IV; guitar: I · II (time axes plus mic `artic`, VAR §11: at most 3 measurable at once); bass: I · II (MIDI bass with `place`, else I only) | "{n} together · {item} · ♩{bpm} · {date}" / "‏{n} יחד · {item} · ♩{bpm} · {date}" |
| D10 | Rule Plus / כלל ועוד | keys, guitar, bass | `ordinal`, cumulative, over improvisation constraint items (§12.1): n = the number of suffixes **besides the main rule** (a second rule counts, VL §4.1). **I:** a clean take with the rule + 1; **II:** rule + 2; **III:** rule + 3, **off the shelf** (no tile, no "Next up", not in B11) until the owner opens it (Q-B14-1). VL §4.1 caps the improvisation column at rule + 2 even at W 8, and VL §8.3 adds a challenge axis only inside K, so no take can reach it today. Dated by the earliest qualifying `firstClean.at` | I · II (III held back) | "{rule} + {n} · {item} · {date}" / "{rule} + {n} · {item} · {date}" |
| D11 | Expression Range / מנעד הבעה | **global** (one key, as F11; shown in keys, guitar, bass and drums) | `count` of distinct VAR v2 axes (the 10 of §12.1, **not** `slow`, which is F23's) that are **passed**. An axis is passed when some combination item, piece variant record or constraint item holding it has a `firstClean.at`, i.e. it was met in a clean take. The axis's date is the earliest such `firstClean.at`; tier k is dated by the k-th axis date | **3 · 5 · 8 · 10** (owner-set; O6 exception to B11's 0.6 rule, §12.7) | "{n} kinds of expression · {date}" / "‏{n} סוגי הבעה · {date}" |

#### F · Firsts (21 → 25; hidden; single; `feed: 'never'`)

| id | en / he | Courses | Trigger | Fact (en / he) |
|---|---|---|---|---|
| F22 | New Expression / הבעה חדשה | instance per axis (`F22:<axis>`, 10 instances); global | the axis's first pass (D11's rule, same date). **The same evidence as the D11 tier it may complete: one event, one moment** (D22) | "{axis} · {item} · {date}" / same |
| F23 | Slow and Steady / לאט ויציב | keys, guitar, bass, drums (where VL §9.2 offers `slow`) | the earliest `firstClean.at` of a slow item with bpm ≤ 40 (`:x-slow-40`, or `:x-slow-36` on ballad material). Clean per VL §9.4. VL §9.3 offers ♩40 only from Time · pulse W 6, so the first is a real milestone, never a drill default | "♩{bpm} · {item} · {date}" / same |
| F24 | First Variant / גרסה ראשונה | keys (the piece coach is the piano's) | the earliest `firstClean.at` of any `pv:` record. LBC §6.1 rule 1 offers variants only on a piece with `rep.learned`, so "on a learned piece" holds by construction | "{piece} · {variant} · {date}" / same |
| F25 | Swing Feel Study / תרגיל בתחושת סווינג | keys | the earliest `firstClean.at` of a `pv:` record whose suffixes hold `swing-light`, `swing-triplet` or `swing-heavy`, on a library piece with **`style: 'classical'`** (e.g. src/content/classicalLibrary.ts:47, library/chorales.ts). Uploaded pieces (no style) and `swing-straight` on a swing tune never count. The copy follows LBC §6.1 rule 5: a feel exercise, never "Baroque swing" or "jazz version" | "{piece} · swing feel exercise · {date}" / "{piece} · תרגיל בתחושת סווינג · {date}" |

**New placeholders** (§1.1 fact templates):
- `{axis}`, `{rule}` and `{variant}` are dynamic names in `<span data-name>`. They render from the one axis-name table that the take screen uses (VAR §6.2–6.3), the improvisation rule names and the LBC §6.2 "What" column.
- **`<bdi>` rules:**
  - an English axis, rule or area name gets its own isolate;
  - ♩ tempos and counts are in `<bdi dir="ltr">`;
  - **no isolate holds a list.** D09's fact names a count ("3 together"), never the axis list; a card that names axes renders one span per axis.
- Hebrew uses רמה for a level and never דרגה (§5.3).

**Family, glyph, hue:**
- D09–D11 sit on the D card (Depth / עומק, lilac).
- F22–F25 sit on the F card (Firsts, lemon with an ink glyph, §5.7).
- **Glyph need: none.** §5.7 draws one glyph per family. The axis appears in words in the fact, so no unlegended mark is added.
- The piece screen's variant glyphs (LBC §6.6) stay on the piece screen with their own legend.

### 12.4 "Next up" (§2.5 rules; never F22–F25, never D10 III)

| Def | Shown when | Wording (en / he) | Bar `into` (≤ 0.92) |
|---|---|---|---|
| D09 I–III | **started:** a combination of the next tier's size has been **played** (any take, clean or not), **and** VL's `comboRoom` admits that size now (K(W_min) ≥ n). It never promises a combination the selector cannot serve | "A clean take with {n} together" / "ביצוע נקי עם {n} יחד" | the best clean axis count ÷ the next tier's count (a bar only; no number is rendered) |
| D09 IV | III held and a ≥ 3-axis combination clean at least once | "{n} together at full tempo" / "‏{n} יחד במלוא הטמפו" | best clean tempo ratio (`cleanBpm` ÷ ceiling) on such an item ÷ 0.95 |
| D10 I–II | as D09, over constraint items, with K's improvisation column | "The rule + {n}, clean" / "הכלל ועוד {n}, נקי" | as D09 |
| D11 | value ≥ 1, and the next tier ≤ the axes the learner's courses and input can still pass (§12.7 supply per input). A mic-only keyboard player never sees "10" | "{k} more kinds of expression" / "עוד {k} סוגי הבעה" | value ÷ next tier |

Family priority inside "Next up" and the card: D09–D11 rank with D (§6.2). F22–F25 rank with "the rest of F".

### 12.5 Pacing (D11 extended by D22)

**D22: one evidence id, one event.** Badges whose `value` returns the **same evidence id** (§2.2) form one pacing event, and they share one card line. In practice this is F22 plus the D11 tier it completes, or F24 / F25 plus the F22 of the same take. The card shows the highest by priority and names the others in "Also". This extends D11's "one evaluation from one LevelUp = 1". The learner meets one moment, not two.

**The model run (assumptions, §7.3; v14 extension, run 2026-12-14).** The extension is a copy of `scripts/badge-pacing-model.mjs` with the 7 definitions added. Its assumptions:
- D09 needs the Touch / Time proxy area at W 3 / 4 / 8 (+ 0.3–0.5 area-h after opening), and IV 4 area-h past III;
- D10 needs Improvisation and the proxy at W 3 / 6;
- D11 / F22: one new axis every 3 h, capped by the axes open at the proxy level (keys 3 at L0, 7 at L1, 9 at L4, 10 at L5; drums 6; guitar 3; bass 2);
- F23 needs W 6; F24 needs 25 h and F25 30 h on keys; F24, F25 and D10 are optional branches;
- D22 is applied.

The change goes into the committed model and B2's `badgeLearners.ts` at build (§12.8). Medians over 6 courses × 4 seeds:

| Persona | Non-Level: week 1 per practice day (v13.9 → v14) | Weeks 2–4 a week | Months 2–3 a week | T3 max | T4 empty-week runs | Queue: shown / expired / over cap (max wait) |
|---|---|---|---|---|---|---|
| casual | 1.0 → 1.0 | 1.0 → 1.3 | 0.9 → 1.0 | 4 → 4 | 4 → 4 / 24 | 37 / 0 / 0 (5 d) |
| regular | 1.0 → 1.2 | 2.7 → 3.0 | 1.8 → 1.9 | 4 → 4 | 0 → 0 | 45 / 0 / 0 (4 d) |
| dedicated | 1.67 → 2.0 | 3.7 → 3.7 | 2.4 → 2.4 | 7 → 7 | 0 → 0 | 116 / 0 / 10 (9 d) |
| returner | 1.0 → 1.0 | 2.0 → 2.3 | 0.9 → 0.9 | 5 → 5 | 0 → 0 | 49 / 0 / 0 (5 d) |
| daily | 0.86 → 0.86 | 2.3 → 3.0 | 1.9 → 2.0 | 7 → 7 | 0 → 0 | 56 / 0 / 0 (2 d) |
| placed | 1.0 → 1.6 | 3.0 → 3.3 | 1.7 → 1.8 | 5 → 5 | 16 → 16 (report mode) | 52 / 0 / 0 (11 d) |

**Against T1–T5:**
- **T1** (≤ 1 card a session) holds by construction, and it holds with the queue (§12.6).
- **T3** stays within its tolerances: ≤ 6, or ≤ 7 for dedicated and daily, in the same runs as v13.9.
  - Without D22, guitar-dedicated reached **8**. D11 I lands in week 3 beside five tier I's, and the take that crosses it also earns a first. **D22 is required, not optional.**
- **T4** is unchanged.
- **T5:** no new tier stays unreached in 2 years except as designed. Keys-regular reaches D09 I in week 43 and II in week 70. Keys-dedicated reaches III in week 89 and IV in week 94 (the beyond zone). D11 IV comes at week 101 for regular.
- **T2** (report) moves up a little in weeks 2–4 (regular 2.7 → 3.0 against AB's about 2). That band was already over before this change. The per-axis firsts carry most of the rise, and they are F, the week-1 lever by design (§7.1 T3 note).

**New harness rows** (`tests/badgePacing.test.ts`, B2; report mode from B2, fail mode from B4):

| # | Target |
|---|---|
| T6 | **The queue converges.** Over every persona × course × seed run: no queued moment waits more than 14 days. Expired entries ≤ 5 % of queued; over-cap drops ≤ 10 % (dedicated) or 0 % (the rest). The model gives 0 % expired, and over cap 8 % for dedicated and 0 for the rest |
| T7 | **D22 holds.** No week's T3 count includes a D11 tier whose evidence id also earned an F22 instance. A fixture asserts that one take crossing D11 I yields one card with "Also: …" |
| T3 (re-run) | with D09–D11 counted as non-F: ≤ 6; ≤ 7 for dedicated and daily (unchanged tolerances) |

### 12.6 The guard: one unlock per session, with a queue (D21)

**§6.2 stays the budget:** at most one `BadgeCard` per practice session (`SessionRecord.id`), and outside a session at most one per local day. Its "Also" line names up to two more. What changes is the **rest**. Today they go only to the SessionEnd line and the dot. Now **this device's own** leftover candidates also wait for a later quiet session.

| Rule | Value |
|---|---|
| Store | `localStorage` `toneturn.badgeQueue:<userId>`: entries `{ key, evidence, at, queuedAt }`. **Device-local, never synced**, keyed by user. Cleared on sign-out and by the client fresh start (as `friendsSince`, S01) |
| Entry | at a card decision, every candidate (§2.2: `origin: 'local'`, evidence in `badgeEvidence`) that is neither the card nor named in its "Also" line. Merged evidence never enters (every merge evaluation is `'sync'`) |
| Show | **Only at the end of a session (or day) with no candidate of its own.** Fresh evidence always wins, so the queue never delays a new moment. The queued card takes the highest priority (§6.2), and its "Also" line takes the next two **from the queue** |
| Cap | 3 entries; over the cap, the lowest priority leaves the queue (it stays on the shelf with its dot) |
| Expiry | 14 days after `queuedAt`: the entry leaves the queue silently |
| Honesty (D2 amended) | The badge is **on the shelf at once** with its true date. Only the *moment* waits, and the card's fact shows the true date, never "today". The R2 queue that withheld the shelf stays removed. This one holds no badge back, so H3 / H4 stay retired, and T6 is its own check |
| Suppressed | `settings.cleanView` empties the queue and shows nothing. A level-up moment (§6.4) leads and the queue waits. Never during a take, a count-in or a coach run (§6.1) |
| Quiet | the card of §6.3: no sound, no particles, no auto-advance; reduced motion as §6.3 |

**`badgeMoment.ts`** (src/engine/badgeMoment.ts, the card choice) gains `queueAfter(queue, decision, now)` and `pickCard(own, queue)`, both pure.

### 12.7 Supply and B11 (O6 exception)

- **D09, D10:** `ordinal`. The top tier ≤ the largest combination VL's K serves on the course and input: keys and drums 4 (W 8), guitar 3 (mic), bass 2–3. Guitar's and bass's tiers above that are dropped there (D13's per-course rule). **D10 III is held back** (Q-B14-1), so B11 never sees it.
- **D11:** a `count` over a closed set of 10. B11's 0.6 rule would cap it at 6 and drop the owner's 8 and 10. **O6 overrides it by name.** D11 is checked by **strict reachability** instead: every tier ≤ the axes reachable on the learner's input. MIDI keys reach 10; mic keys reach 4 (`loud-shape`, `artic`, `swing`, `click`; VAR §11 Inputs).
  - D11 is listed beside the `'unbounded'` list in D13 and B11 as the **one owner-set exception**. B11 fails on any other.
- **F22–F25:** single.

### 12.8 Tests to write

| File | Cases |
|---|---|
| `tests/badgeCombos.test.ts` (new) | **D09:**<br>• I–III on 2 / 3 / 4-axis clean takes;<br>• a 3-axis take with one axis missed gives nothing (conjunctive);<br>• a mic take with an unmeasured suffix writes no `firstClean` (A-VAR-B-2);<br>• IV needs `masteredAt` on a ≥ 3-axis item **and** III held (cumulative);<br>• IV's date is never earlier than III's;<br>• a combination's `firstClean` from a test take, warm-up or "Slower" take gives nothing (B12).<br>**D10:**<br>• rule + 1 / + 2 counted besides the main rule;<br>• a second rule counts;<br>• D10 III is absent from shelf, "Next up" and B11.<br>**Tier dates:** two devices with the same items give the same dates (B10) |
| `tests/badgeExpression.test.ts` (new) | **D11:**<br>• distinct axes only (the same axis on 5 bases = 1);<br>• `slow` never counts;<br>• tier k dated by the k-th axis date.<br>**F22:** one instance per axis, hidden until earned.<br>**D22:** a take that passes the 3rd axis yields one event and one card naming D11 I in "Also"; a merged item never cards.<br>**"Next up":** a mic-only learner never gets a D11 row above 4 (no 5, 8 or 10) |
| `tests/badgeFirstsV14.test.ts` (new) | **F23:**<br>• `:x-slow-40` clean → earned;<br>• `:x-slow-46` never;<br>• reaction taps ≥ 30 % (not clean) never.<br>**F24:** the first `pv:` clean take; a `rep:` take never.<br>**F25:**<br>• `pv:` with `swing-triplet` on a `style: 'classical'` piece → earned;<br>• on an uploaded piece, or `swing-straight` on a standard, never.<br>**All four:** a single take suffices; hidden until earned |
| `tests/badgeMoment.test.ts` (extend) | **The queue:**<br>• one card per session;<br>• the leftovers queue, with a cap of 3 and a 14-day expiry;<br>• a session with its own candidate never shows the queue;<br>• a queued card shows its true date;<br>• `cleanView` empties it;<br>• sign-out clears it;<br>• a `'sync'` evaluation never adds to it |
| `tests/badgeEngine.test.ts` (update) | `DEF_COUNT` 71 → 78; family counts F 25 and D 11; F22–F25 hidden |
| `tests/badgesGuard.test.ts` (update) | B4 (unique ids), B5 (names ≤ 3 words / 22 chars, he ≤ 26), B1 / B2 / B9 renders of the new facts (`[data-name]` removed: no "x / y"); B11 with D11 as the named O6 exception; no `<bdi>` holding a list in the new facts (axis names one span each) |
| `tests/badgePacing.test.ts` (B2, extend) | T6, T7 and T3 re-run (§12.5); `badgeLearners.ts` gains combination, constraint, `pv:` and slow items drawn from VAR / VL / LBC catalogues |
| `scripts/badge-pacing-model.mjs` (extend) | the v14 additions of §12.5, so `--t3` and `--unreached` cover them |

Run them in UTC and local time, related files only (CLAUDE.md).

### 12.9 Amendments to other specs (to apply there; not edited here)

| Id | Spec | Amendment |
|---|---|---|
| A-VL-B-1 | SPEC-VARIATION-LOAD §5.4 | The mastered flag carries a set-once date **`masteredAt`**: the second qualifying session's take, merged at the earliest in `mergeItem` (as `closedAt`, §1.1). The flag is unchanged as a selector input |
| A-VAR-B-1 | SPEC-VARIATIONS §8.1 | The suffix short-id list gains `con` (`:x-con-<ruleId>`) for improvisation rules, so constraint items share the one id grammar and record |
| A-VAR-B-2 | SPEC-VARIATIONS §5.1 | A variation item's `firstClean`, `cleanBpm` and `masteredAt` are written only by a take in which every suffix axis was measured |
| A-LBC-B-1 | SPEC-LEVELS-BY-COMBINATION §6.7 | A `pv:` record is a drill item of the one engine (synced by drillSync, merged by `mergeItem`, B12's test-take rule) |
| A-B8-B-1 | SPEC-BEYOND-L8 §6 | "The 70 badges stay 70" becomes "the catalogue grows only by owner decision (O6, 2026-12-14: D09–D11, F22–F25)". D09 III–IV are reached in the zone and are read from the same item records as the `combo` record |

### 12.10 Owner questions (2, each with a default)

- **Q-B14-1. Rule Plus III (rule + 3) can never be played today.** VL §4.1 caps the improvisation column at rule + 2 at every level (the research ceiling), and the challenge adds an axis only inside that cap. **Default: III stays off the shelf.** Recommended alternative: in the beyond zone (every credited area at 8), allow one rule + 3 **challenge** take (VL §8.3 step 3, never a working take). Then III goes on the shelf.
- **Q-B14-2. How large is Combinations IV's "large combination"?** **Default: ≥ 3 axes mastered at full plain tempo, after III.** The model reaches it about 5 weeks after III for a dedicated player. Alternative: 4 axes at full tempo, the research ceiling. That may be out of reach for most players, because the load budget allows a 4-axis start at 45 % of the plain tempo.
