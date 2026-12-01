# Teacher view: when, how much, what, and what it means (v32.5, 2026-12-01)

Doc status: canonical — shared progress mechanisms (§4.2: result kinds, the session-id grammar, streak, the session run, the writer registry and the writers no other spec owns), the teacher view, and TV's server progress functions (§4.3) (2026-12-01)

**Status.** v32.5: **owner decision 2026-12-01** (no review round needed): the streak row rule is now "every row counts except `reward`", so a level test (`test`) and a practice-log entry (`self`) keep the streak; the log pays no XP (§0.1b). v32.4 was a minor pass: it applies SPEC-PROGRESS-MODEL v12.5's relay A-TV-2 (lick stars from `lickStatus`) and its `LevelUp` row, and re-pins PM v12.5, LT v2.11 / PL v3.12, SOCIAL v2.6 / BADGES v13.8 and DA v16.4. Review round 34 was clean. **§4.2 is the canonical home** of the shared progress mechanisms (its first paragraph lists them); the session-id grammar is §4.2.0, the session state §4.2.1, the unowned writers §4.2.2.

**The simplification rule (v13).** The app has no real users; the owner is the only one (memory: no-active-users). So this version **cuts every mechanism that exists only to protect existing users' data**, and states plainly what is accepted instead (§0.5).

- I4 and the raw per-key timing table stay deferred (Appendix A).
- Aligned with **SPEC-PROGRESS-MODEL v12.5 (497e4d1d)**, **SPEC-LEVEL-TEST v2.11** and **SPEC-PLACEMENT v3.12** (8a9fb91f), **SPEC-SOCIAL v2.6** and **SPEC-BADGES v13.8** (579106f3), and **SPEC-DAILY-ALLOCATION v16.4 (c0618d37)**; they point to §4.2. A-PM-3 steps 0, 0b, 5 and 6 live here (BADGES keeps pointers to them).

**How it was checked.** Against HEAD 497e4d1d (code as of 1c82cbd4 (0.150.3, which commits the paged download and the `DRILL_PREFIX.keys` fix with its test; later commits are docs only), plus the live migration 20261220000000 (applied after a dry run). `src/` is unchanged since bb64f16b, **except** the paged result download in cloud.ts `syncProgress` (`RESULT_PAGE` 500, ordered by `completed_at`, `session_id`), which `mergeSynced` relies on for the full `rows` set (as BADGES D17 does). No code is written.

Round 34 was clean; v32.3 is its minor-note pass.

**Owner's goal.** A teacher sees, comfortably:
- when and how much each student practised, and on which topics;
- an overview that drills down;
- the app's own conclusions;
- graphical views.

**How it fits.**
- It builds on SPEC-TEACHER-CLASS (TC) v2.
- TC §4.2 ("before the lesson") and §4.1 ("Today") become the student page and the teacher home.
- §10 amends TC §3 principle 2.

**Binding inputs.**
- TC §3: the teacher decides; frequency and quality before minutes.
- CN decisions: no teacher text in a push; student events reach the teacher as a digest.
- SKILL-MAP v7 D12: definitions always visible.
- `PROGRESS_CUTOFF` (freshStart.ts).
- No discouraging zeros; mature, clean UI; only measured practice counts; one screen per zoom level.

## 0. Decisions and changes

### 0.1 Binding decisions (2026-11-29)

| # | Decision | Where |
|---|---|---|
| Q1 | Per-exercise daily detail, after the merge, size and rename fixes | §4.4, phase 2 |
| Q2 | Part of day, never clock times | §3.2, §4.3 |
| Q3 | Self-reported minutes apart and labelled, both sides; tool time never measured | §4.2 |
| Q4 rev. | **The teacher sees no less than a friend does, within the student's privacy settings, except that XP, streak, league and the course and area levels are always shown to the teacher (owner, 2026-11-29); plus the measured practice detail behind the disclosure.** Named exceptions: lessons count, Ear rating, exact times. **Levels** are prominent. XP, streak and league form a small public-profile line: never a sort key, flag, insight input or headline metric. **Owner, 2026-11-29 (R1):** the teacher always sees that line, even when the student does not share activity with friends | §4.1 |
| Q5 | Pre-join history is not shared by default. Sharing is per teacher and resets on leave **and on class delete** | §4.3 |
| Q6 | No reads after leaving; only the student can re-join | §4.3 |
| Q7 | F1 for under-13s waits for the consent spec | §6 |
| Q8 | Full-threshold insights only, at most 3 | §3.3 |
| Q9 | Attention order: submission, due, no practice, stuck | §3.1 |
| Q10 | The same app, responsive | §5.2 |
| PM (progress model, owner 2026-11-29; **dependency: SPEC-PROGRESS-MODEL**) | **The only skill scale is Level 0–8 per area**: "First steps" (0) or "Level 1–8", with a small hint such as "≈ ABRSM 5". **Course level** = the **highest level that a strict majority of the course's counted areas reached** (PM P2, §2.3). Retired: the pp–ff course level, the Beginner…Advanced form words, the Bronze…Master **section-rank** names (engine/ranks.ts `RankTier`), "Your ear's degree", and the XP "Level N". XP, streak, league and Momentum are **effort only**. The teacher view shows the course level and the per-area levels **as SPEC-PROGRESS-MODEL defines and computes them**. This spec does not redefine them.<br>**PM inputs used here:**<br>• `course_levels` **v2** (PM §2.10, §10.2), `{<course>: {l?: 0..8, u?: date, a: {<axis>: AreaRec}}}`, with `AreaRec = {l?, i?, p?, v?, u?}`. For the teacher it is served **regardless of `shareStats`** (owner R1, matching `axes`);<br>• `levelLabel()` (PM §2.5) for every level word and hint;<br>• `axisLabel()` / `AxisName` (PM §2.7) for every area name: **English names in he and en** (inside `<bdi dir="ltr" lang="en" translate="no">`), translated definitions, and local + English for ja / ko / zh;<br>• Ear levels from promotion rounds (PM §3). **The Ear hint comes only from PM's `levelHint()`** (PM v4 §2.4). It shows only when **both** an [S] syllabus basis exists and the EI §4.6 reliability gate has passed; until then it is hidden on every teacher surface; after that it reads as content, not a grade: "Covers the aural content of ABRSM 5; not an exam result";<br>• **every** hint carries the tooltip "A rough guide, not a grade or exam result" / "הערכה גסה, לא ציון ולא תוצאת מבחן" (PM v3 §2.4);<br>• bars are drawn at **≤ 92 %** below the top (PM v3 D3; A-SM-2);<br>• "provisional" appears **only in the expanded row** (PM v3 §2.9);<br>• the league keeps its own tier names, Root … 13 (`leagueTiers`; PM §1, "chord tones"), effort only | §3.1, §3.2, §4.1, §4.4 |
| I4 (coordinator, 2026-11-29) | **Deferred out of the build.** The automatic I4 key-timing card failed review in rounds 5–8. Its design, simulations and open problem move to **Appendix A**, with a re-entry criterion. The raw per-key timing table is deferred too (Appendix A.6); **no per-key timing is shown in any phase** | §3.2, §3.3, App. A |
| R1 (levels) | Phases 0–1: one **course-level** chip per course. Phase 2: **per-area Level** chips from `axes`. Both come from SPEC-PROGRESS-MODEL (see §4.3 `course_levels`) | §3.1, §3.2 |
| R2 (disclosure) | Every enrolled teacher sees XP, streak, league, the course levels and the per-area levels (`course_levels.a`), **whatever the student's `shareStats`** (owner, 2026-11-29). The student is told exactly what the teacher sees when joining the class. Under-13s follow the same path | §4.1 |

**Round-4 rulings.**

| # | Ruling | Where |
|---|---|---|
| R1 | The `lesson_id` CHECK is widened (dry-run) so `log:*` is accepted. Every reader that assumed the old pattern is listed. Refused rows re-send once after the change. `logMinutes` reads `duration_ms`. This is a live student-side bug (§8) | §4.2, §4.3, §8 |
| R2 | The back-date guard applies to board weeks and goals only, by `created_at`. History readers use a wide window. Results upload promptly after every result. The effect on I12 is stated | §4.2, §4.3, §3.3 |
| R3 | A repertoire row opened as drills counts the drill takes once: its duration is the tail only. The test covers every ms. The per-kind path also needs `legacyMin` absent | §4.2 |
| R4 | `class_vocal` and the digest are floored, `mastered` included. Class delete resets `share_history`. A 2-argument `can_read` serves anon digest calls. `digest_links` is unique on (teacher, student). The 0-argument `link_create` is dropped | §4.3 |
| R5 | Each unit is stamped by **content time**. `dev` is recomputed from the ledger on every re-push. `pagehide` flushes | §4.4 |
| R6 | The class stores the teacher's zone and week start; members read them from there; the old 1-argument `class_board` is kept as the only signature | §4.3 |
| R7 | 12-week term horizon, 3-week recurrence, the reviewer's scenarios D and E, a low-tempo-spread guard, ≤ 1 % per term, power stated | §3.3 |
| R8 | Push budget about 8 KB of text, and an area touched today is never dropped. Item ratio 1.97–2.38. Client coalescing: ≤ 1 put per row per 30 s, plus `pagehide`. Caps re-checked | §4.4 |
| Blocker | `class_detail` returns the submission day as a string in `created_at`, so old clients do not throw | §4.3 |
| Minor 1–14 | All applied | throughout |

### 0.1b What changed from v32.4 (owner decision 2026-12-01, built in 278061f5): item → fix

| Source | Fix in v32.5 | Where |
|---|---|---|
| Owner 2026-12-01 | **The streak row rule, client and server, is "every row counts except `reward`"** (plus the client-only `stats.days` marks, `daily` and `g:` days, unchanged). `countsForStreak` (progress.ts) returns `resultKind(row) !== 'reward'`; `streakDays`, `addSessionStats` and the server `toneturn_streak` results branch (and SOCIAL's `toneturn_practised_on`, which is this rule) use it. It supersedes the streak halves of round-8 R2, round-7 R4, round-10 minor 3 and v18's `test` kind ("no streak day") | §4.2, §4.3, §8 |
| Owner 2026-12-01 | **A level test (`test`) keeps the streak.** `applyResult` now runs `bumpStreak` and `addSessionStats` on a `test` row with `xp` and `total` zeroed (so it adds only the day to `stats.days`: no good session, no XP-by-day). Still no practice XP per take, no teacher practice day, no measured minutes, no session stats (`statsAfterResult`), no review, no badge counters; its 20 XP is still only BADGES D18's `test-xp` row | §4.2 step 0, 0b |
| Owner 2026-12-01 | **A practice-log entry (`self`, every session `log-*` / `log:*` row) keeps the streak, like Insight Timer, but pays no XP**: `logXp` returns 0 (`LOG_XP_PER_DAY` no longer caps any pay). Its off-app minutes stay off-app, never measured minutes, and it never makes a teacher practice day | §4.2, §4.3 |

### 0.2 What changed from v32.3 (PM v12.5 relays, re-pins): item → fix

| Source | Fix in v32.4 | Where |
|---|---|---|
| PM v12.5 A-TV-2 | On a lick step, `leaveMeasured`'s `credited = stars !== null && stars > 0` reads the **Path stars mapped from `lickStatus`** (PM §5.1 (a): 0 only when the status is new), replacing `lickStars`; it credits exactly when the lick is not new. The effect is unchanged; the fixture names the source | §4.2.1 |
| PM v12.5 `LevelUp` row | `ax:<course>:log:level` (the `LevelUp` records, PM §2.8, A-SM-11) travels in `toneturn_drill_items` like every `ax:` row, merged by union by id with the earliest `at`, never trimmed; not a `Progress` field class | §4.2 3d |
| Pins | PM v12.5, LT v2.11 / PL v3.12, SOCIAL v2.6 / BADGES v13.8, DA v16.4; SPECS-INDEX TV rows | header, §8 |

### 0.2a What changed from v32.2 (round 34 CLEAN, minor-note pass): item → fix

| Review item | Fix in v32.3 | Where |
|---|---|---|
| Minor 1 puzzle | The `puzzle` route's clock kind moves from `lesson` to **`game`** in `ROUTE_KIND` (practiceTime.ts:52), so its time lands in ledger `game` ("Other measured practice"), never an Ear bucket; the session id drops `<course>`: **`game:prog-puzzle:<yyyymmdd>`**, the first solve of the day **across all courses**; a solve on a day whose games XP is used up **writes nothing**; `recordPuzzleSolve` joins the kind table's `games` writers; `tv-prog-puzzle-row` asserts no `lesson` bucket | §4.2 kind table, §4.2.2 |
| Minor 2 `applied` | The RPC stores `at = date_trunc('milliseconds', now())`; the client folds `new Date(at).toISOString()`; the definer function compares `(rec->>'at')::timestamptz = s.at`; `tv-teacher-start-prior` adds "folded and synced back reads `applied`" | §4.2.2, §4.3 |
| Minor 3 LT relay | Also: scope the step-session id to `stepSession` opens only (topic steps and their practice steps), and add a practice-step id (`~u123p2`) to `lt-step-session-id` | §8 |
| Minor 4 registry scan | The guard matches **`store.<name>(`** member calls in src/ (tests excluded) and lists the progress.ts internals explicitly (:1088, :1030, :1213, :1222, :1243, :1476); `recordGame2` and `recordGameRounds` also write `games` rows through `applyGameRun` | §4.2 |
| Minor 5 names | `toneturn_alive_on` → **`toneturn_day_state`**, called by `toneturn_duets_view` (A-SOC-TV-9); the digest is dropped from the readers of the reported streak (it returns no `streak`) | §4.2, §4.3, §8 |
| SOCIAL v2.4 | A-SOC-TV-6 revised (`runFrom` from the report-day `streakState`; `aliveThrough` eventual, evaluated at r + 21); A-SOC-TV-8 (`restPending` days never reported); A-SOC-TV-9 (the rename); re-pinned to v2.4 623c4284 | §4.2, §8 |

### 0.2b What changed from v32.1 (round 33): item → fix

| Review item | Fix in v32.2 | Where |
|---|---|---|
| **M1** practice-step ids fail `stepOf` | The class is widened to **`[a-z0-9.~-]`** (`^step-(step\|probe\|quick\|pquick)-([a-z0-9.~-]+)-([0-9a-z]{6,10})$`), so practice-step ids (`topic:intervals-all:3~u4p1`, path.ts:1605) parse; the `.` → `:` decode stays. **`sessionOf` stays `id.split(':')[0]`** (correct for every `step-` id, which has no colon; no separate branch). The no-dot and ≤ 40 guards cover practice-step ids built through `practiceStep`; the parity fixtures add `step-step-topic.intervals-all.3~u12p2-mi9xk2a1`; new fixture `tv-practice-step-resume`. Relayed to LT / PL (LT v2.7 copied the old class) | §4.2.0, §8 |
| **M2** RLS called an internal function | The `toneturn_teacher_starts` select policy is **`student = (select auth.uid())`** only; teachers read starts only through `teacher_student`; `can_read2` stays internal. `tv-teacher-start-rls` adds the student's own select (as `authenticated`, RLS on) and a teacher's direct select (no rows) | §4.2.2, §4.3 |
| Minor 1 §4.2.0 | Added `vocal-<level>-<ts36>` and `mysong-<course>-<ts36>`; `step-` is written by the **`stepSession` open only** (topic steps and their practice steps, App.tsx:2016–2019) | §4.2.0 |
| Minor 2 registry | The row half registers the UI call sites of `recordCompletion`, `recordVocal`, `recordTierRun`, `payBonuses` and the new `recordPuzzleSolve`; the guard scans those names; the count and the old `applyResult(` sentences are corrected | §4.2 |
| Minor 3 puzzle | A new store method **`recordPuzzleSolve(pts, course)`**: the games daily cap (`gameXpDays`) and `complete:<sessionId>` idempotency, no tier state; `firstTry` 0 and `total` 2 like every game row; XP = min(20, the day's remaining games XP) for pts > 0 | §4.2.2 |
| Minor 4 `pendingThrough` bound | **`row day ≤ pendingThrough ≤ row day + 13`** (A-SOC-TV-7), with `runFrom ≤ aliveThrough` and `runFrom ≤ row day`; out-of-bounds values dropped; in the bounds row and §4.4's `dev[id]` row; `tv-projection-whitelist` covers both new keys | §4.2, §4.4 |
| Minor 5 `teacher_student` `starts` | `starts` joins the fixed keys; `status` is read by the definer function from the student's `ax:<course>:store` row in `toneturn_drill_items` (SM §4.8): `applied` iff `placedTier[area].src = 'teacher'` and its `at` equals this row's `at`, else `replaced` (so of two teachers' starts the latest is applied) | §4.2.2, §4.3 |
| Minor 6 PM relay | §8: PM §3A.1 carves the cadence builder out of effort (a tool, no XP or minutes); `perform` is a forbidden source; the `read:` / `clock:` fixtures become "absent after the fold" (`tv-perform-folded`) | §8 |
| SOCIAL v2.3 §9.2a | A-SOC-TV-1 revised (deterministic choice: highest `cur`, then latest `at`, then greater device id; every date from that entry; return type adds `run_from`; dates null when none qualifies or `cur` = 0); -2 revised (`need` = 0 → the next week's opening slack, capped at report day + 13); -4 revised (the registry lists `store.recordCompletion(bingoResult(…))`); -6 `runFrom`; -7 the `dev` shape and bounds | §4.2, §4.3, §4.4 |
| LT v2.7 | `ax:all:starts` → the per-instrument shards `ax:<inst>:starts:4:<k>` | §4.2 |

### 0.2c What changed from v32 (round 32): item → fix

| Review item | Fix in v32.1 | Where |
|---|---|---|
| **M1** `step-` ids contain `:` | **The step session id carries no colon**: the step id is encoded with `.` for `:` (`step-pquick-topic.basics-highlow.1-<ts36>`), and `stepOf` decodes it. Step ids never contain `.` (guard). `sessionOf` (path.ts:985) recognises `step-` ids and keeps the whole session id (with no colon, `split(':')[0]` already does; the guard pins it). Every reader that splits an item or event id on `:` was checked: path.ts:985 only. Length bound and parity fixtures re-checked; fixture `tv-step-session-sessions-count`. Relayed to LT and PL (A-LT-TV-3's carrier text) | §4.2.0, §8 |
| **M2** entry expired before `pendingThrough` | A-SOC-TV-1: an entry qualifies while today ≤ **`greatest(aliveThrough, pendingThrough) + 1`**; re-push when `(cur, aliveThrough, pendingThrough)` changes; `tv-reported-streak-expires` gains the mid-week case | §4.2, §4.3, bounds |
| **M3** stale `pendingThrough`, week-boundary dips | A-SOC-TV-2: `pendingThrough` = first + slack − 1, clamped to the week end, absent when slack < 1, never in daily mode. A-SOC-TV-3: `rest` is reported as soon as the week's target is met, for the week's past and remaining missed days. Three fixtures | §4.2 |
| **M4** cadence-builder time booked as `game` | `recordGame2(game, score, memory?, detail?, opts?)` gains `opts.src`; with **`src: 'tool'`** it skips `bookGameRun`, `statsAfterEvents` and `snapshot`, and only records the tagged events (and bests). `tv-cadence-builder-no-evidence` asserts no `game` lap and no `statsDays` change | §4.2.2 |
| **M5** Perform cleanup by prefix | Keyed on **`^(improv\|read\|guitar\|clock):\d{13}$`**, verified against every writer in src/ (only Perform.tsx:230, :354, :530, :637 match; Improvise's `improv:<kind>:<b36>` and the chart player's `improv:chart:<ms>` do not; `itemKey`'s `improv:<n>` is an assignment key, not an event). Fixture seeds both and asserts they survive | §4.2.2 |
| **M6** teacher-start RPC validates nothing | The RPC raises unless the course is one of the six, the area one of that course's axis ids (a fixed list, guarded against PM's `axisLabel` keys), the level 0..8 (≤ 7 for voice) and `toneturn_teacher_can_read2(auth.uid(), p_student)`; areas are bounded by the fixed list. Starts live in their own table; the client folds only known axes, one record per area, so the 24 KB `ax:` row cannot overflow | §4.2.2, §4.3 |
| Minor 1 signature | `toneturn_teacher_can_read2(auth.uid(), p_student)` | §4.3 |
| Minor 2 read paths, lifetime | Grant `select` with RLS `student = auth.uid() or (teacher = auth.uid() and can_read2)`, no insert / update / delete grants; `teacher_student` serves `starts[*]` with a status (`applied` / `replaced`) from the student's projected `placedTier` `src`; after the student leaves, the rows stay and keep folding as a prior until replaced, but the teacher can no longer edit or read them | §4.2.2, §4.3 |
| Minor 3 §4.2.0 completeness | Lesson-id rules split from session forms; added the plain Lesson id, `rep-<ms>`, `bonus-<h36>-<ts36>`, `lrn-<fnv><fnv>`, `bingo-<roomCode>-<ts>`, the pre-rewrite `improv:<kind>:<b36>`, `perform-<b36>`; only `openGenerated` sessions (topic, `lesson:` and check steps) carry `step-`, tech runs write `tech-` | §4.2.0 |
| Minor 4 stale text | Step 0's voice line; step 5's `drillStart` premise (now `drillStartOf(p)` over the synced `ax:all:starts` row, LT v2.6 §5.2); §4.3's puzzle streak source; §7's phase-0 row | §4.2, §4.3, §7 |
| Minor 5 step 0b Kept | `testsDone`, `testsAt`, `earPlaced`, `quickPassed` derivations run for `test` rows | §4.2 |
| Minor 6 registry | `perform` is a **forbidden** source; the Bingo writer is `bingoResult` (A-SOC-TV-4); the row half registers UI call sites of `recordCompletion`, `recordVocal` and `applyGameRun` (`applyResult` stays internal) | §4.2 |
| Minor 7 puzzle | Writer `applyGameRun` (its `gameXpDays` cap); `total` 1, `firstTry` 1, XP from the solve's points within the cap; a 0-point solve writes nothing; the first solve of the day is the row (later ones that day, or on a second device, add nothing: accepted) | §4.2.2 |
| Minor 8 custom-drill label | DrillCreator's play action is a session start labelled `technique-custom` | §4.2.1, §4.2.2 |
| Minor 9 Perform gaps | Backing → the chart player (playback only, no writes); inner clock per course: `k-rhythm`, `g-rhythm`, `b-time`, `d-time`, `v-time` | §4.2.2 |
| Minor 10 SOCIAL-owned guards | The board, goal and quest fixtures run against SOCIAL S1 | §4.3 |
| A-SOC-TV-5 | `class_vocal`'s move to `toneturn_student_name` is now guarded by SOCIAL's `social-no-display-name` | §4.3 |

### 0.2d What changed from v31.1 (zoom-out amendments, 2026-11-30): item → fix

| Source | Fix in v32 | Where |
|---|---|---|
| A-LT-TV-1 (LT v2.5 §14) | The voice level test writes **one `test` row** at `onDone` when it had ≥ 1 take (`testResult('voice', takes, clean, true)`, session `testSessionId('voice', true)`, `xp` 0, `total` = min(takes, 50), no `durationMs`); it sets `testsDone.voice`; the `drillStart` branch stays for legacy. Fixtures `tv-voice-test-row`, `lt-voice-zero-takes-no-row` | §4.2 step 5 |
| A-LT-TV-2 | `testsAt`, `lastTestXpAt`, `earPlaced`, `quickPassed` are `'rebuilt'`; the placement set items and `set` events gain `low?` / `asked?`; `everTicked`, the mark days and the start outcomes (`ax:all:ticked:8:<k>`, `ax:all:marks:8:<k>`, `ax:all:starts`) are **not** `Progress` fields: they live in `Progress.axisRows` (SM §4.8) | §4.2 3d |
| A-LT-TV-3 | The step session id **`step-<mode>-<stepId>-<ts36>`** and its parser `stepOf` join TV's session-id grammar, now one canonical table (§4.2.0) | §4.2.0 |
| SOCIAL v2.1 §9.2 | Social function bodies leave TV (`class_board`, `quest_view`, `friends`, `class_settings`, the friends part of the streak readers): TV keeps only the helpers SOCIAL calls. New **`toneturn_shown_streak(p_user) → (cur, alive_through, pending_through)`**; `dev[id].streak` gains `pendingThrough`; the 5-argument `week_measure` gains a **`'days'`** metric and phase 0 no longer drops the 3-argument form; `weekStart` is an **integer 0..6 (0 = Sunday)**; `streakState` exposes its covered days by reason; the phase-0 migration is **`20270102000000_toneturn_teacher_view_0.sql`**; `ear-bingo` joins the `ear` set; `toneturn_streak_days` is unchanged (`toneturn_streak_cover` is SOCIAL's); §4.1's board row gains "hide yourself" and `hidden_me` / `self_hidden`; the `lessons_done` line and §9's follow-up close | §4.1, §4.2, §4.3, §8, §9 |
| Zoom-out decision 10 | Kinds and A-PM-3-style entries for **custom drills** (effort only), **Sing-along** (a tool, no writes), the **cadence builder** (a tool: no row, no XP, no level evidence) and the **progression puzzle** (a `games` row replaces its local streak mark) | §4.2.2 |
| M2 | **Perform folded in**: inner clock → Time takes, MIDI reading and guitar-from-tab → sight-reading drill takes, improvisation tab → Improvise. The tab is removed and its local-only events retired | §4.2.2 |
| M8 | A **teacher-set placed start**: a `placedTier` record with `src: 'teacher'`, of LT's **prior** class (the first measured test replaces it; it never replaces a measured record), shown "Placed: Level N", never the level. New RPC and table in §4.3; relayed to LT | §4.2.2, §4.3, §8 |
| Raw rating events | **One writer registry**, `tests/guards/writers.ts`, shared with PM v12's G8-m: every call site of `applyResult` (rows, TV) and of `recordRatingEvents`, `recordGameRounds`, `recordTrueFalse`, `recordGame2`, `gameEvents` and `markPracticeDay` (raw writers, each with PM's `src`) is listed; an unlisted call fails CI | §4.2 |
| Pins | PM v12, LT v2.5, PL v3.6, SOCIAL v2.1, BADGES v13.2; a `Doc status:` line; SPECS-INDEX rows re-pinned | header, §8 |

### 0.2e What changed from v31 (round 31 CLEAN, minor-note pass): item → fix

| Review item | Fix in v31.1 | Where |
|---|---|---|
| Minor 1 `tv-leave-measured-back-no-stars` | Restated: the step's stars = the measured `lickStars` (never `stepStars`' 3), and one `addSession` with the step id iff those stars are > 0; a 0-star, no-id variant seeds takes below the target tempo with fewer than 3 started keys | §4.2.1 |
| Minor 2 checkpoint branch | Passes **`null`** (minutes only): the questions' `notePathResult` gives the checkpoint's id credit; a tech-only checkpoint from a workout books the block's minutes. Fixture `tv-checkpoint-workout-once` | §4.2.1 |
| Minor 3 sheet and route | `pathSheetFor` is set only when the exit goes to `path`. The tech and `drills` game exits use the same `workoutPending ? 'workoutrun' : 'path'` rule as `leaveMeasured` | §4.2.1 |
| Minor 4 guards | `creditWorkout` runs only inside the written row's `then` (never with the current `progress` when `techResult` returns `null`). `endRun()` clears `workoutPending` for a run opened by `runCurrent`; an OS Back from a workout step writes its row and credits no block (§0.5) | §4.2.1, §0.5 |
| Minor 5 `test-xp`, pins | **`test-xp`** (BADGES v13.2 D18: 20 XP for a finished level test, once per course per 30 days, session `testxp-<course>-<yyyymmdd>`) joins `XP_ONLY_IDS`, the SQL reward set and `tv-kind-parity-sql`. BADGES re-pinned to v13.2 0f4e9fb0; §8's PM and DA rows cite TV v31.1 | §4.2, §8 |

### 0.2f What changed from v30 (round 30): item → fix

| Review item | Fix in v31 | Where |
|---|---|---|
| **R1** own-scoring exits also ran the star half | The workout half is split out as **`creditWorkout(p, step, credited)`** = `noteWorkoutResult(p, credited ? step.id : null)` behind the same `after` guard. Exits that score their own step (`leaveMeasured`; `drillQueueDone`'s `drills` game and checkpoint branches) call **only** `creditWorkout`, with `credited` = their **own** stars > 0 (`leaveMeasured`: `stars !== null && stars > 0`; `drills`: the exit's rule). `notePathResult(p, step)` stays only for the tech exit, which returns before the star half. A `drills` game, licks or transcription step is **never** scored by `stepStars`. Fixtures `tv-leave-measured-back-no-stars`, `tv-drills-game-workout-once` | §4.2.1 |
| Minor 1 workout-variant fixture | Seeded so the level's measured rule passes; the conditional case (rule not passed: no step id, step may be offered again, N12) is stated | §4.2.1 |
| Minor 2 null step | A passed `null` means **no step**: no step read, workout credit only with a null id; exits never call `notePathResult` for a free run | §4.2.1 |
| Minor 3 route after a workout's measured step | `leaveMeasured` goes to `workoutrun` when the step was opened by `runCurrent` (`workoutPending` set), else `path` | §4.2.1 |
| Minor 4 `improv-vocab` course | Named course-less (sessions `phrase-` / `trade-` / `rot-<b36>` / `vocab-<ts>`; XP-only, no `durationMs`), so no minutes go missing | §4.2 |
| Minor 5 pins | HEAD e190cc86; relays unchanged and still open (DA "daily unset" :115 / :1348, PM v10, BADGES' global P04) | header, §8 |

### 0.2g What changed from v29 (round 29): item → fix

| Review item | Fix in v30 | Where |
|---|---|---|
| **R1** Vocal detour credits the workout | **While `activeRun` is set, a step-less `notePathResult(p)` makes no step read and no workout credit** (it skips `noteWorkoutResult` too). The run's own exit owns both credits. `tv-vocal-detour-keeps-step` gains a workout variant | §4.2.1 |
| Minor 1 trigger key in §4.2 | The server sentence keys minutes by (`from`, `course`) | §4.2 |
| Minor 2 purchases citation | App.tsx:738–740 (the pull effect, local copy first); the log union is new code beside it; its equal-`at` rule is "keep remote" (moot for purchases, whose copies are identical) | §4.2 |
| Minor 3 paired-move label | The licks ↔ coach move labels by `licksSectionOf(location.hash)` with the default-run rule (`mine` → `encore`) | §4.2.1 |
| Minor 4 measured exits and the workout | Fixed in passing: `leaveMeasured` calls `notePathResult(p, step)`, so a licks or transcription step opened from a workout block credits the block; its route stays `path` (HEAD) | §4.2.1 |
| Minor 5 stale non-run steps on a detour | Closed by R1 (no reads while `activeRun` is set); a path vocal step left pending is credited from its path node. `submitAssign` (:2876) reading the Vocal row stays HEAD behaviour, outside the run model | §0.5 |
| Minor 6 pins, relays | §8 points DA to TV v30; "daily = 7" relayed to DA's Q28 and S2 row; PM v10 still pending | §8 |
| Minor 7 `improvTake`'s course | **App rewrites the id** in `onTake` (`improv:<kind>:<b36>` → `improv:<course>:<kind>:<b36>`, session, rating-event and item id alike), so no course prop threads through HarrisWay, ImprovStudio and ScaleRotation | §4.2 |
| Minor 8 Custom 1–2 | A target outside the chips' 3–6 (a Custom pace of 1–2 sessions) shows a selected **"Custom · n"** chip state; no clamp | §4.2 |

### 0.2h What changed from v28 (round 28): item → fix

| Review item | Fix in v29 | Where |
|---|---|---|
| **R1** Vocal detour credits the run's step | `notePathResult(p)` **without a step skips a `pendingStep` whose id is `activeRun?.stepId`**: that step belongs to the live run, and only `detachRun()` hands it out. Fixture `tv-vocal-detour-keeps-step` | §4.2.1 |
| **R2** client merge collapses per-course minutes | `mergeCloudSettings` keys `dailyMinutesLog` by **(`from`, `course`)**, as the trigger does; `tv-p04-minutes-dated` adds two courses' seeds and same-day changes on two devices | §4.2 |
| Minor 1 Ear-steps section | `onSection` ignores a switch to or from `transcribe`: the route rule's paired move handles it, so the two listeners never double-fire | §4.2.1 |
| Minor 2 refs set before `go()` | A UI ref set with no run (`stepHome`'s `lickOpen`, `repAction`'s `transcribePiece`) is **adopted** by the default run `onRoute` creates next | §4.2.1 |
| Minor 3 diary and `target: 7` | The diary's Daily chip writes `7`; readers treat unset, 0 and 7 as daily; the chips show 7 as Daily; the "d of n" line hides on daily. Q28 wording relayed to DA | §4.2, §8 |
| Minor 4 global `dailyMinutes` | A global `dailyMinutes` change writes through `setDated` **for the active course only**; another course with no entry and no `pace[course].minutes` falling back to the live value is an accepted edge (DA v14 migrates every course into `pace[course]`) | §4.2 |
| Minor 5 id inputs | The course is normalized (`exam` / `jazz` → `ear`) before `comp-` / `improv:`; `Math.round(bpm)`; `improvTake` gains a course parameter (the id is also the rating event and item id) | §4.2 |
| Minor 6 vocal id helper | A shared **`vocalLessonId(level)`** export, used by Vocal's writer and the vocal-way guard | §4.2.1 |
| Minor 7 PM pin | PM v9 0f350769; its `flushTally` / `writeTally` names (:7, :809) flagged for PM v10 (`endRun` / `detachRun`) | header, §8 |
| Minor 8 gate fixture | The live case is **Back while the overlay is open** (`mini` stays set; `onFinish` runs `then` later); the reload variant stays only as a smoke test | §4.2.1 |

### 0.2i What changed from v27 (round 27): item → fix

| Review item | Fix in v28 | Where |
|---|---|---|
| **R1** run-served steps outlive the run | `endRun()` drops **the `pendingStep` whose id is `run.stepId`, whatever its kind** (tech; `drills`, licks or transcription game; checkpoint). `detachRun()` **moves** it out of `pendingResult` (returns it and clears `pendingRef.pendingStep`); the exit consumes or discards it. The `drills` game step's stars read `max(takes, run.tally.takes)` / `max(clean, run.tally.clean)`. Fixtures `tv-stale-licks-step-no-lesson-credit`, `tv-drills-game-back-stars`, `tv-leave-measured-null-no-pending`, `tv-full-practice-no-pending` | §4.2.1 |
| **R2** wrong `repOpen` guards | `repOpen` stores its **way**: `{ k: 'topic', topic, level } \| { k: 'vocal', level }`. Topic ways score only if `r.lessonId === 'topic'` and the slot key is `topic:<topic>:<level>` (or the item ids name the topic); vocal ways only if `r.lessonId` is the level's vocal id; Charts only if `engineArg(location.hash) === pieceKey({ kind: 'rep', course: rp.course, id: rp.id })`. Fixtures: `tv-rep-topic-session-scores`, `tv-rep-vocal-session-scores`, `tv-rep-chart-score` (positive), and the two stale ones | §4.2.1 |
| **R3** course of `chart-comp` / `improv-*` rows | **Main-session decision:** new session ids carry the course: **`comp-<course>-<ts>-<bpm>`** (≤ 32 characters) and **`improv:<course>:<kind>:<b36>`** (≤ 52 with `kind` ≤ 24), inside the 64-character CHECK; `rowCourse` parses them with strict regexes, like `techOf`. `rep-jazz-*` → `ear`. Older rows stay course-less (0 live) | §4.2 kind table, §4.2, §8 |
| Minor 1 section-switch hook | `LicksRoute`'s own `hashchange` listener calls a new **`onSection(prev, next)`** prop, which App routes to the run. A switch to or from **Challenges** keeps the label; a licks step's `measuredStep` stays with the run across the switch | §4.2.1 |
| Minor 2 gate fixtures | HEAD's gate always runs `then`; the fixtures test a **reload, or Back while the overlay is open**: `then` starts the step only if the route is still the opener's | §4.2.1 |
| Minor 3 stub, daily mode, sentinel | A stub week's missed days are judged by `stubSessions(n, L)` in **both** modes; a need of 0 makes every stub day a rest day. **Daily is explicit, `target: 7`**, never a 0 sentinel. `tv-week-start-stub-week` adds n = 7 and n = 1; the garbled sentence is fixed | §4.2 |
| Minor 4 per-course seed | A course's first `dailyMinutesLog` append also writes its own `'0000-01-01'` seed with the previous value | §4.2 |
| Minor 5 UI-ref clears | Each of `lickOpen`, `lickReview`, `transcribePiece` carries its run's `startedAt` as owner; `endRun()` clears only those owned by the ending run, and starts call `endRun()` before setting them | §4.2.1 |
| Minor 6 field count | Ten fields: the nine listed plus `stepId` (0 references on HEAD) | §4.2.1 |
| Minor 7 `notePathResult` | `notePathResult(p, step?)`: without `step` it reads `pendingResult`; with it, both reads (`ps0` for the workout credit, `ps` for the stars) use the passed step | §4.2.1 |
| Minor 8 `repertoire-*` course | Its course is `techOf(session)`, the active course at the exit, even for a piece opened in another course (accepted for P04) | §4.2.1 |
| Minor 9 relays | DA v14 can cite TV v28 for `stubSessions` and its daily-mode rule; §8's BADGES row adds R3's `rowCourse` | §8 |

### 0.2j What changed from v26 (round 26): item → fix

| Review item | Fix in v27 | Where |
|---|---|---|
| **R1** `repertoire-*` kind | The three labels are kind **`technique`** (they match the `tech-*` session rule, and their takes are booked as technique); the row's `durationMs` is the run's laps + the tail, as for every `techResult` row; R3a stays limited to `repResult(…, true)` rows. The teacher's lesson-id chip shows "repertoire · melody" / "· voicings" / "· comping". `tv-kind-parity-sql` expects `technique` | §4.2 kind table, §4.2.1 |
| **R2** `detachRun` drops the step | **Only `endRun()` drops the step.** `detachRun()` returns **`{ run, step }`**, and the exit passes `step` down (`drillQueueDone(run, step, takes, clean)` → `notePathResult(p, step)`). `activeRun` gains **`stepId`**, set by every start that opens a step (`openPathStep`'s branches, `practiceMissing`, the path `drills` game step). Fixture `tv-detach-keeps-step-for-exit` | §4.2.1 |
| Minor 1 stale chart / session `repOpen` | Two-line guard: Charts' `onImprov` scores only if `engineArg(location.hash) === pieceKey(rp)`; `noteRepSession` only if the result's lesson id is the way's topic | §4.2.1, §0.5 |
| Minor 2 other take-screen refs | `endRun()` also clears `transcribePiece`, `lickReview` and `lickOpen` | §4.2.1 |
| Minor 3 gate and `pendingStep` | A `tech` step's `pendingStep` is set only in the gate's `then` | §4.2.1 |
| Minor 4 Encore label | Chosen per section switch: a library ↔ Mine switch inside `licks` writes the tally so far under the old label and sets the new one | §4.2.1 |
| Minor 5 parity | `licks` and `transcribe` join `tv-kind-parity-sql` (kind `technique`) | §4.2 |
| Minor 6 P04 courses | `rowCourse` gives `rep-*`, `chart-comp` and `improv-*` rows a course from their origin (the piece's or chart's course; the improv run's course); legacy course-less `tech-<ts>` rows are excluded. `minutesOn(course, d)` with no log entry returns the course's preset default (`pace[course].minutes`, else `dailyMinutes`) | §4.2, §8 |
| Minor 7 client tie-break | On an equal `at` the client keeps the existing (remote) entry and never re-pushes for it | §4.2 |
| Minor 8 §0.2 slips | The two v26 rows are fixed (`takeRun()` → `detachRun()`; `tv-full-practice-keeps-tally` → `tv-full-practice-splits-row`) | §0.2a |
| Minor 9 duplicate fixtures | Deduped in §4.2.1; the new names moved to §7's list | §4.2.1, §7 |
| Minor 10 field count | "ten fields", listed | §4.2.1 |
| Minor 11 PM pin | §8 relay: PM v8 pins TV v20; v9 can refresh it (no conflict) | §8 |
| DA round 13 | **`stubSessions(n, L)`** defined in §4.2 for DA to point to: the sessions a stub week of L days needs under a plan of n a week, equal to the streak's need (0 if L < 3, else L − `round(rest × L / 7)` with rest = 7 − n) | §4.2 |

### 0.2k What changed from v25 (round 25, main-session decisions): item → fix

| Review item | Fix in v26 | Where |
|---|---|---|
| **R1** take-screen fields outlive their run | **`measuredStep` and the drill repertoire reference (`run.rep`) move into `activeRun`** and end with the run; a `pendingStep` of kind `tech` or the path `drills` game step whose id is the run's step is dropped with it. `pendingResult` keeps only `pendingStep` (non-take kinds), `checkTech` and `repOpen` of kind `session` / `chart`. §0.5: a licks or transcription step left mid-way is reopened from its path node. Fixtures `tv-stale-measured-step-free-licks`, `tv-rep-drill-zero-takes-no-stale`; `tv-transcribe-tool-back-clears` kept | §4.2.1, §0.5 |
| **R2** repertoire runs without `run.rep` write nothing | `endRun()` and the repertoire own exit fall back to **`techResult(run.label)`**. `runQueue`'s runs are labelled by kind: **`repertoire-melody`**, **`repertoire-voicings`**, **`repertoire-comping`** (they pass the `lesson_id` CHECK; kind `repertoire`, in the kind table and `tv-kind-parity-sql`). This also fixes HEAD's ledger leak: the run's laps go into its own row's `durationMs`, not the next one's. Fixture `tv-rep-melody-queue-writes-row` | §4.2.1, §4.2 kind table |
| Minor 1 starts, own exits | The rule is generic: **every site that sets a run field is a start**. Six added: `startTaste`, `startReal`, StyleCards `onGroove`, DrumImprov `onLevel`, `openDrillItem` / `actOnPlateau`, `practiceMissing`. `tasteDrillsDone` / `realDrillsDone` are own exits | §4.2.1 |
| Minor 2 one detach per exit | The exit detaches once and passes the run down (`drillQueueDone(run, takes, clean)`, `tasteDrillsDone(run, …)`, `realDrillsDone(run, …)`) | §4.2.1 |
| Minor 3 `notePathResult` race | The exit captures `ps` and calls `notePathResult(p, ps)` | §4.2.1 |
| Minor 4 non-reader clears | Named as deliberate drops: Drills `onFullPractice`, Lesson `onHideTopic`, Lesson `onFullPractice`, `openPathStep`'s own nulls | §4.2.1 |
| Minor 5 Encore label | `go()` calls `onRoute` with the route it actually sets; the `licks` route is labelled by section (`mine` → `encore`) | §4.2.1 |
| Minor 6 initial route | The route effect calls `onRoute(null, initialRoute)` on mount, so a cold start or reload on a take-screen address gets a default run | §4.2.1 |
| Minor 7 dismissed gate | A run started behind a mini-lesson gate ends when the gate closes without starting | §4.2.1 |
| Minor 8 trigger | Seed entries carry `at = '0000-01-01T00:00:00Z'`; an equal `at` keeps `OLD`; merged arrays are sorted by `from`, then `course`, then `at` | §4.2, §4.3 |
| Minor 9 `KEEP_SETTINGS` | Also keeps `pace` and `practiceDays` | §4.2 |
| Minor 10 P04 per course | `resultDays[d].c[course].ms`, a per-course split; P04 counts a day when, for some course, its ms ≥ **0.8 ×** `minutesOn(course, d)` (BADGES' factor kept) | §4.2, §8 |
| Minor 11 DA relay | Closed (DA v13 dates the week start and counts stub weeks); kept only the < 3-day stub rule and `setDated`'s course stamping | §8 |
| Minor 12 name collision | `takeRun()` → **`detachRun()`** (practice.ts:242 keeps its own `takeRun`) | §4.2.1 |
| Minor 13 fixture name | `tv-full-practice-keeps-tally` → **`tv-full-practice-splits-row`**: the step's `tech:<level>` row is written and credits no step (`notePathResult` is not called); the key page starts a fresh default run | §4.2.1 |

### 0.2l What changed from v24 (round 24, main-session decisions): item → fix

| Review item | Fix in v25 | Where |
|---|---|---|
| **R1** run model too narrow | **Two objects.** `activeRun = { origin, label, tally, drillFrom, chartQueue, pathTech, startedAt }` keeps the take tally and follows the one route rule. **`pendingResult = { pendingStep, measuredStep, checkTech, repOpen }`** holds what is read on non-take routes: set by the flow that opens a step or piece, cleared only by its own reader once the result is noted (`notePathResult`, `noteGameStep`, `noteRepSession`, `leaveMeasured`, the repertoire branch) or replaced by the next step / piece start; **never ended by a route change**, so today's resume behaviour (Home's continue card) is kept. **Default runs:** entering a take screen with no run creates one labelled from the route (Practice-tab Drills, Songs, Licks, Encore, transcribe-coach, `onFullPractice`'s key page). The four missing starts are added (path `drills` game step, `openDepthLink`, the placement's technique section, Insights' key skill). `tv-run-single-object` checks both objects. Fixtures added | §4.2.1, §0.5 |
| **R2** own exit vs `go()` | **`takeRun()`** detaches the run without writing. Every own exit calls it first and writes from the detached fields; the later `go()` finds no run, so it cannot end or write it twice. `notePathResult` reads `pendingResult`, which survives the route change. Fixture `tv-own-exit-no-double-row` | §4.2.1 |
| Minor 1 `routeRef` | New: a `routeRef` updated synchronously by `go()`, `onHashRoute` and the route effect; `onRoute` never runs inside a state updater | §4.2.1 |
| Minor 2 field changes | Fields are set only by a start and consumed (nulled) only by their reader; the readers are listed | §4.2.1 |
| Minor 3 overlays, `singalong` | Overlays (log, mini-lesson, opener) are state, not routes, and never call `onRoute`. `singalong` (:5405) joins `TOOL_ROUTES` | §4.2.1 |
| Minor 4 line drift | Start sites are cited by function name | §4.2.1 |
| Minor 5 trigger | `purchases` keep either copy by `id` (no `at`); non-array or missing keys and a NULL `OLD.settings` are guarded; `WHEN (NEW.settings IS DISTINCT FROM OLD.settings)`; `search_path = ''`, `SECURITY INVOKER` | §4.3 |
| Minor 6 fresh start | The three logs and their live values (`streakWeekly`, `dailyMinutes`, `weekStart`) join **`KEEP_SETTINGS`**; the trigger makes every entry permanent (stated) | §4.2, §4.3 |
| Minor 7 stub floor | A stub of **fewer than 3 days needs no practice**; longer stubs use `round(rest × L / 7)`. `tv-week-start-stub-week` adds L = 1 and L = 6 | §4.2 |
| Minor 8 unset target | Unset (daily) maps to 7 before the minimum | §4.2 |
| Minor 9 `setDated` | `setDated(key, value, course?)`; global writers stamp the active course; `Intake.tsx:320` named | §4.2 |
| Minor 10 `dev` row | §4.4's `dev[id]` row gains `streak`, merged per id by the larger `at`, exempt from size trims | §4.4 |
| Minor 11 P04 relay | P04 per course defined for BADGES (a day counts if any course's measured minutes reach that course's `minutesOn`); DA's Custom wording "its sessions" | §4.2, §8 |

### 0.2m What changed from v23 (round 23, main-session structural decision): item → fix

| Review item | Fix in v24 | Where |
|---|---|---|
| **R1** stale exit state on tool Back / take → take | **One run object.** All session exit state lives in `activeRun = { origin, label, tally, pendingStep, measuredStep, drillFrom, chartQueue, checkTech, pathTech, repOpen, startedAt }`, one ref, set only by session starts. **One rule** on every route change, from any caller: the run continues only if the new route is in `allowed(run)` (its origin take screen, any tool route, the `log` overlay, and the paired screens: licks ↔ `transcribe-coach`, lesson / game during a checkpoint); otherwise **`endRun()`** writes the tally with `run.label` and drops the whole object. Session starts call `endRun()` first. `detourRef`, `ownExitRef`, `writeTally`, `clearExitState` and the abandon-exit lists are gone. Fixtures listed, including the reviewer's four. Code size estimated | §4.2.1, §0.5 |
| **R2** stale pushes drop log entries | A dry-run **`BEFORE UPDATE` trigger on `toneturn_profiles`** unions `streakWeeklyLog`, `dailyMinutesLog`, `weekStartLog` and `purchases` from `OLD` and `NEW` (by `from` / `id`, later `at` wins). Clients keep pushing their whole object. `tv-streak-log-merge` checks the **server row** | §4.2, §4.3 |
| Minor 1 / 2 default label, stale `detourRef` | Gone with R1: the label lives in `run.label` | §4.2.1 |
| Minor 3 `aliveThrough` | One reading: the last day d such that every day ≤ d is practised or covered with no further practice; readers show `cur` while today ≤ `aliveThrough + 1` | §4.2, §4.3 |
| Minor 4 bound, merge, freshness | `aliveThrough ≤` the row's day + 21; readers scan rows with day ≥ today − 22. In §4.4's `dev` unit, `streak` merges per id by the larger `at`; whitelisted in `tv-projection-whitelist`, exempt from size trims. Re-pushed whenever `(cur, aliveThrough)` changes | §4.2, §4.4 |
| Minor 5 week-start transition | The new start applies from its **first occurrence after the current week ends**; the days in between form a **stub week counted as its own week** (rest allowance scaled, no extra free-freeze refill). The release move follows the same rule | §4.2 |
| Minor 6 small fixes | `{ targetOn, weekStartOn }` throughout; `at` in `streakWeeklyLog`'s shape; the route effect covers the direct `setRoute` sites (fixture `tv-songs-sing-writes-songs-row`); placement / voice-test starts are session starts | §4.2, §4.2.1 |
| Minor 7 `weekCovers` callers | streak.ts:134 is the main site; PracticeDiary.tsx:221, :231, :311, :690 use `weekStartOn(today)` | §4.2 |
| Minor 8 BADGES r13 m3 | One setter, `setDated(key, value)`, for every writer: `dailyMinutes` (SettingsScreen.tsx:78, :84; `raiseGoal` App.tsx:3122; `onDailyGoal` :4506; :3301) and the diary's `streakWeekly` chips (:4728). Static guard `tv-dated-setters-only` | §4.2 |
| Minor 9 pins, relays | BADGES v13.1 89afd4d0 (§8's v14 row closes); `weekStartLog` and the transition rule relayed to DA v13 (`weekIndex`, :1150) | header, §8 |
| DA round 12 | The **change week is judged by the lowest target in force during it**, so a mid-week pace drop never costs a freeze or the streak (fixture `tv-streak-change-week-lowest-target`). **`minutesOn(course, day)`**: P04 is per course | §4.2 |

### 0.2n What changed from v22 (round 22, main-session decisions): item → fix

| Review item | Fix in v23 | Where |
|---|---|---|
| **R1** tool → elsewhere wrote and cleared nothing | A **`detourRef = { from, section }`**, set when a take screen opens a tool, remembers the take screen and its label inputs. Leaving a tool for anything other than its run (or another tool) **writes the tally with the remembered label**, then, if the exit is an abandon exit, **clears the exit state**. `writeTally()` is the **first statement of every session-start entry point**, before any of the new session's state is set; the tally is 0 at every session start except after a crash (guarded). §0.5: a reload on a tool loses that row. `sideNav('placement')` and the palette topic result call `writeTally()` + `clearExitState()` first. `vocal` is named in `TOOL_ROUTES`; `charts`' `onDrill` is a session start. Fixtures `tv-tool-detour-abandon-writes-and-clears`, `tv-tool-to-other-take-screen`, `tv-session-start-after-detour-label` | §4.2.1, §0.5 |
| **R2** reported streak contract | Per device: **`dev[id].streak = { cur, best, aliveThrough, at }`**. Readers show the **highest `cur`** across devices whose `aliveThrough ≥ today − 1`, else the server streak. Clamped `0 ≤ cur ≤ best ≤ 3 650`. The output field stays `streak`. §4.3 reader rows added; `toneturn_due_reminders` stays on the server streak (accepted). Device-only days can make devices differ (the max resolves it); BADGES B10 needs a P01 / P02 exception. Fixtures `tv-reported-streak-expires`, `tv-reported-streak-two-devices` | §4.2, §4.3, §0.5, §8 |
| **R3** log merge through settings sync | `mergeCloudSettings` **unions** `streakWeeklyLog`, `dailyMinutesLog` and `weekStartLog` as it does `purchases` (by `from`, later `at` wins); a pull whose union added local entries pushes again; every append is **read → merge → write**. **`weekStartLog`** dates the week start (effective from the next week); the release-time move to Sunday for he / IL applies from the release week and never re-scores the past | §4.2 |
| Minor 1 `ownExitRef` | Set **immediately before** `history.back()` only (not on the `openRep` / `go` fallback); `onHashRoute` consumes it on **every** `hashchange`; `go()` resets it | §4.2.1 |
| Minor 2 seeding | Seed entries use `from: '0000-01-01'` with the previous value (or the default: unset = every day; Monday weeks), so every day has a value and nothing depends on a device's first practice day | §4.2 |
| Minor 3 `weekStart` dated | `weekStartLog` (R3) | §4.2 |
| Minor 4 signatures | `weekCovers(days, d, today, targetOn(d), weekStartOn(d))`; PracticeDiary.tsx:311 and Lesson.tsx:241–242 (`gemsOf`) pass `{ targetOn, weekStartOn }` too | §4.2 |
| Minor 5 `refusedIds` leftover, typo | The 90-day bound applies to `uploadedIds` only; the "It it" typo is fixed | §4.2 |
| Minor 6 `charts` | `onDrill` (:4950) is a session start: `writeTally()` first (writing a detour's run with its remembered label), then `clearExitState()` | §4.2.1 |
| Minor 7 same-route starts | `sideNav('placement')` → `openTechTest` and `onPalette`'s topic hit run `writeTally()` + `clearExitState()` first | §4.2.1 |
| Minor 8 two devices | Stated; B10 carve-out for P01 / P02 flagged | §4.2, §8 |

### 0.2o What changed from v21 (round 21, main-session decisions): item → fix

| Review item | Fix in v22 | Where |
|---|---|---|
| **R1** Sidebar / palette clear on a tool detour | `clearExitState()` runs only when leaving a take screen for a target that is **not** a tool route (the `toolFrom` set of go :1261, plus `mixer` and `learned`), **not** the `log` overlay and **not** another take screen. The same rule for `onHashRoute`, `sideNav`, `onPalette`, `onWhere`, `onTodayScreen`. Fixture `tv-sidebar-tool-keeps-run` | §4.2.1 |
| **R2** change week re-scored | An entry is effective **from its own day** (`from: <day>`); `streakState` takes `targetOn(day)`, and `weekCovers` judges each missed day by the target in force on it. The first append seeds `{ from: <first practice day>, target: <previous value> }`. Fixture: a 1× follower switching to daily on the last day of week 8 keeps the streak (both directions, both week starts) | §4.2 |
| **R3a** derived course target | An entry is appended **only on an explicit pace change** (or a manual weekly-target change), read only from synced settings. "Most frequent active course" is removed: the global streak uses **the target of the last explicitly set pace**. `streakWeeklyLog` is in `portableSettings`, merged as a **union by `from`, a later write on the same day winning** | §4.2 |
| **R3b** teacher streak vs weekly target | The teacher, friends and the digest show **the streak the student's device reports**: a synced snapshot field `streak: {cur, best, at}` from `streakState(streakDays(p), …)`. The plain `toneturn_streak` remains only as the **fallback for old clients**, its divergence listed as expected. `tv-server-streak-matches-client` tests the reported value | §4.2, §4.3, §8 |
| Minor 1 tool detour splits the row | `writeTally()` is **deferred on tool routes**: `go()` and the route effect skip it when the target is in the tool set, so the run's tally continues when the learner returns and `notePathResult` sees it | §4.2.1 |
| Minor 2 `history.back()` exits | A screen exit that goes back through history (`backToRep` :2595, the `chart` branch :2675, songs `onBack` :5147, transcribe-coach :4852, charts `onBack`) sets a one-shot **`ownExitRef`**; `onHashRoute` honours it (writes, never clears) | §4.2.1 |
| Minor 3 `confirmedIds` seed | `syncProgress` returns **`serverIds`** (downloaded ids plus ids accepted in this call); `mergeSynced` seeds `confirmedIds` from those only, never from the local ∪ server `rows` | §4.2 |
| Minor 4 `refusedIds` window | Refused ids are kept for as long as their row is in `history` (no 90-day bound), so an old refused row is never protected again | §4.2 |
| Minor 5 `sectionRef` | Stated as an invariant: `sectionRef` holds the section of the **current** address; `writeTally` reads it, and `go()` / `onHashRoute` update it **after** acting, on every hash change (licks → licks tab switches included) | §4.2.1 |
| Minor 6 week start | §4.2 carries DA §11.2's `weekStart` definition. The weekly free-freeze refill (streak.ts:113–116) moves to the locale week. "P04" → **P02** (and B01, Best week) | §4.2 |
| Minor 7 sync | Covered by R3a (`portableSettings`, union by `from`) | §4.2 |
| Minor 8 P04 minutes | **Dated** like the target: `dailyMinutesLog` (same shape, seeding and merge), appended on an explicit pace change; P04 reads `minutesOn(day)` (following DA v12) | §4.2 |
| Minor 9 I7b | DA §9.7's full table: k = n renders "Time: this week's dose is done" / "Time: both doses done this week", never "1 of 1"; the zoom-out rows for the week that ended | §3.3 |
| Minor 10 pins | PM v8 58ef7831, BADGES v12 f05ed7ab; §8's PM row closes (PM v8 points to §4.2 and no longer states `levelTested(c, history, …)`) | header, §8 |

### 0.2p What changed from v20 (round 20, and DA round 11's streak decisions): item → fix

| Review item | Fix in v21 | Where |
|---|---|---|
| **R1** `onHashRoute` abandon test | **Hash resolution:** `#/play` resolves to `routeRef.current` when that is `lesson`, `game` or `duelplay` (HEAD :636), else `routeFromHash()`. **Keyed on the route left:** `onHashRoute` calls `writeTally()` only when `routeRef.current` is a take screen and the resolved route differs, and `clearExitState()` only when, in addition, the resolved route is **not** a take screen. Leaving a tool, a lesson or the path never clears. Fixture `tv-checkpoint-questions-then-tech`; `tv-tool-detour-keeps-run` adds an OS / browser Back | §4.2.1 |
| Minor 1 row rule and `stats.days` | The `MEASURED_STREAK_FROM` gate is dropped (2026-11-15 predates `PROGRESS_CUTOFF` 2026-11-24, so it is moot). `addSessionStats`' `counts` uses **the same rule** as `streakDays` (not `reward`, `test`, `self`; session `log-*` is `self`; `piece-*` counts), so a piece-coach day stays after its row leaves the window | §4.2, §8 |
| Minor 2 trim plumbing | `trimHistory(p, confirmed, refused)` runs in `updateProgress` (after `f`), `mergeSynced` and `replaceProgress`, never inside the pure `applyResult`. `mergeSynced` seeds `confirmedIds` from the download **before** the rebuild trims. `uploadPending` records confirmed ids in `uploadedIds` **and** `confirmedIds`. An epoch bump **keeps** `confirmedIds`. Write bound named | §4.2, §4.2 `startupProgress` |
| Minor 3 "refused" | A constraint violation only (SQLSTATE class 23 or 22). Network, timeout and auth errors never mark a row refused. A refused row's XP and aggregates leave at the next rebuild after its trim | §4.2 |
| Minor 4 `practiseThis` / `openBlock` | `writeTally()` is the **first** statement of `practiseThis`, Drills `onPractiseThis` and `openBlock` (:3551, :3599, :3640, :3675), before `drillFrom` is set | §4.2.1 |
| Minor 5 `tallyLessonOf` inputs | `tallyLessonOf(left, drillFrom, pendingStep, section)`: `left` is the route being left (`routeRef` before the change; a `prevRoute` ref in the route effect), `section` the Licks section read from the old hash (`licksSectionOf`) and captured in `sectionRef` by `go()` / `onHashRoute` before the address changes. `licksMode` is gone | §4.2.1 |
| Minor 6 take screens | `TAKE_ROUTES` = `drills`, `licks`, **`encore`**, `songs`, `transcribe-coach`. A move between two take screens is a section switch: write, no clear. The Licks "Ear steps" tab switches the route to `transcribe-coach`, so it writes a row and keeps `measuredStep` | §4.2.1 |
| Minor 7 abandon exits | The desktop `Sidebar` `sideNav` and its profile `go('settings')` (:3947), `CommandPalette` `onPalette` (:3945), `onWhere`, `onTodayScreen`, `onFullPractice`. The `TabBar` is never on a take screen (:5493). `enterPlay` is module-scope (:328); the `setRoute` after each call sets `routeRef` | §4.2.1 |
| Minor 8 0 takes, XP > 0 | `writeTally()` zeroes the tally; the XP is already in `openTakeXp` (the `onUsed` rule) and stays there, device-local | §4.2.1 |
| Minor 9 self-contained | The `xp-carry` row shape and the migrate-first order are in §4.2.1; the helpers have their own sub-heading | §4.2.1 |
| Minor 10 cross-spec, line refs | PM v8, BADGES v11 and DA v12 rows updated in §8; `pendingStep` :1953, `checkTech` :1967 | §8, §4.2.1 |
| DA round 11 | `weeklyTarget` is **dated** (a change applies from its week; earlier weeks keep theirs, so a pace change never re-scores history); the week starts on the learner's locale `weekStart` (Sunday for he / IL) for the streak and the weekly badges; with DA v12's per-course `pace[course]`, **the streak stays global** and its target is the most frequent active course's. Canonical here; DA v12's amendment points to it | §4.2 |

### 0.2q What changed from v19 (round 19, and BADGES v9's asks): item → fix

| Review item | Fix in v20 | Where |
|---|---|---|
| **R1** exit-state clear too broad | The helper is split. **`writeTally()`** writes the pending takes and zeroes the tally; it is used at every call point (`go()`, `onHashRoute`, the route effect, `onFullPractice`, the 14 session starts). **`clearExitState()`** runs **only on abandon exits**: Android / hash back, `onWhere`, `onTodayScreen`, the bottom bar and menu, `onFullPractice`. It never runs from `go()` in general, the route effect, a session start, a screen's own exit (`drillQueueDone`'s path branch included), the caller-set state at `openPathStep` / `startCheckTech` / :1983 / :2012 / :2041, or a `toolFrom` detour. Fixtures `tv-path-tech-step-credits-workout`, `tv-checkpoint-tech-only-opens`, `tv-tool-detour-keeps-run`; `tv-flush-clears-exit-state` is driven by Android back | §4.2 3c |
| **R2** `tech:` ids refused | **Fixed live** (coordinator, 2026-11-30): migration `20261220000000_toneturn_lesson_id_prefixes.sql`, dry-run then applied, widens the CHECK to `^((log\|tech):)?[a-z0-9]+(-[a-z0-9]+)*$`, ≤ 40. All 1,815 tech step ids fit (max 20). §4.3's `log:` widening is the same migration. `log:` rows now reach the server before phase 0's readers change, so the server streak and `week_xp` count them until then: accepted (the owner is the only user) | §4.3, §8, §0.5 |
| **R3** §4.2 as canonical home | A **`streakDays(p, weeklyTarget)` block**, the client function, stated as distinct from the teacher's practice day and why (from BADGES v9 §1.1: kind rule, games count, `log:*` unless `piece-`, the three device-local inputs, one `streakState` call for the streak and P01, `weeklyTarget` = `streakWeekly`, which DA v11 sets from the pace). One line at the top of §4.2 lists every mechanism it is canonical for | §4.2 |
| BADGES v9 asks | **Keep-until-uploaded trim:** a window-free `confirmedIds` set (not `uploadedIds`); trim to 100 as today but never an unconfirmed row; at most 500 unconfirmed rows kept, the oldest beyond that dropped (§0.5); a refused row is trimmed once refused; `history` ≤ 600 rows, so per-take writes stay bounded. This fixes HEAD's signed-out XP loss. Step 0b's skipped list names `resultAreas` and `firstRow`. Step 5 carries the unmount build notes and the `ProbeTake` note. The server streak change is cited (§4.3) | §4.2, §0.5 |
| Minor 1 `tallyLesson` | Derived **at write time**, `tallyLessonOf(route, drillFrom, pendingStep, licksMode)` with :2598's expression; no ref to set. A `game` kind `drills` step gets `technique` | §4.2 3c |
| Minor 2 `onHashRoute` | Latest-refs (`writeTallyRef`, `clearExitRef`) and a `routeRef` set synchronously by `go()`, `openRep`, `enterPlay` and the direct `setRoute` sites (:1259, :1273, :1368, :1649, :4458, :5463). `onHashRoute` acts only when `routeFromHash()` differs from `routeRef`. `go()` writes before its Encore early return | §4.2 3c |
| Minor 3 `bookResult` | Skips `reward` rows **before** its `xpCounted` branch: no booking, no `durationMs`. `xp-carry` joins `tv-duration-buckets-match` | §4.2 N2, §7 |
| Minor 4 `testsDone` | `levelTested(c, testsDone, drillStartFamilies)`; the row rule (with its legacy clauses) moves into `applyResult`'s `testsDone` setter; App.tsx:3808 passes `progress.testsDone`. At an epoch bump `replaceProgress` rebuilds from local rows, so a signed-out device can lose a `testsDone` entry until its next `mergeSynced` (§0.5). BADGES B14's allow-list entry flagged | §4.2, §0.5, §8 |
| Minor 5 BADGES D20 | The 1 000-XP split flagged to BADGES | §8 |
| Minor 6 `repOpen` | `clearExitState` clears `repOpen` when its kind is `drill` | §4.2 3c |
| Minor 7 `onFullPractice` row | Stated: the teacher sees a session of that step while the step gets no result | §4.2 3c |
| Minor 8 `xp-carry` order | The SQL reward set with `xp-carry` is migrated before the client release that writes companion rows | §0.5, §4.3 |
| Minor 9 pins | PM v7 085c8743, BADGES v9 3d162874, DA v11 fcb4dde9, HEAD 3d162874. PM v8 should point to TV §4.2 | header, §8 |
| Minor 10 DA source | DA v11's `streakDays` source should become TV §4.2 | §8 |

### 0.2r What changed from v18 (round 18, and BADGES v8's list): item → fix

| Review item | Fix in v19 | Where |
|---|---|---|
| **R1** `flushTally`'s repertoire condition | The repertoire branch is taken iff **`drillFrom.current === 'repertoire'`** (as `drillQueueDone`, App.tsx:2580), and inside it `repResult` is written only if **`repOpen.current?.kind === 'drill'`**; otherwise the `techResult` fallback. At every session start, `flushTally()` is called **first**, before the site sets `drillFrom` / `repOpen` / `pendingStep` / `pathTech` / `chartQueue` / `measuredStep` / `checkTech`. Fixture `tv-flush-stale-rep-open` | §4.2 3c |
| Minor 1 sites | The **14** session-start sites are listed (App.tsx:1875, :1983, :2012, :2041, :2303, :2338, :2410, :2720, :2749, :3553, :3601, :3641, :3676, :4864). `tv-result-writers-listed` allow-lists the two writer-internal resets (`techResult` :2272, the repertoire branch :2588) | §4.2 3c |
| Minor 2 lesson id | A **`tallyLesson`** ref, set at each session start and by the screen (Licks sections): the path step's id, `checkpoint-tech`, `technique-assign`, `encore`, `licks` / `transcribe`, `technique-songs`, else `technique`. `flushTally` writes it | §4.2 3c |
| Minor 3 `onFullPractice` | Calls `flushTally()` explicitly before `f()` (a ladder step stays on `drills`). Licks section switches and piece switches inside `songs` / `transcribe-coach` keep one tally: accepted, stated | §4.2 3c |
| Minor 4 companion ids | Lesson id **`xp-carry`**, added to `XP_ONLY_IDS`, the SQL reward set (the four server readers and `toneturn_result_kind`), §8 and the parity enumeration. Session id **`xpc-<main sessionId>-<i>`**, deterministic, never matching `techOf` or `testOf`. It carries the main row's `course` and `completedAt` and `xpCounted: true`; **not** written through `payBonuses`; the writer's promise resolves after all rows | §0.5, §4.2 3c, §8 |
| Minor 5 which writers | Every `xpCounted` writer: `techResult`, the repertoire branch (`repResult`, cap 200), `flushTally`'s two paths. Excess over 1 000 writes several companion rows (`i` = 0, 1, …, each ≤ 1 000). **`unit-mastered`** is XP-only and keeps its own rule: no companion, sized `total = max(n, ceil(xp / 20))` so it is never over the cap. Fixture `tv-row-xp-cap-rep-drill` | §0.5, §4.2 3c |
| Minor 6 Licks `onUsed` | Its XP is added to `openTakeXp` (and the device XP) when it is added to the tally, so the `xpCounted` row's subtraction matches | §4.2 3c |
| Minor 7 stale exit state | `flushTally` clears what `drillQueueDone` clears for a no-result exit: `pendingStep` (kind `tech`), `measuredStep`, `drillFrom`, `chartQueue`, `pathTech`, `checkTech`. This also fixes the HEAD bug. Fixture `tv-flush-clears-exit-state` | §4.2 3c |
| Minor 8 effect ordering | `flushTally` runs **synchronously in `go()` and `onHashRoute`** when the current route is a take screen and the next differs; the route effect stays as a backstop (idempotent at 0 takes) for takes finished during the child's unmount | §4.2 3c |
| Minor 9 `tech-` format | Cites BADGES v7 §1.1: `techResult` writes `tech-<course>-<ts>` with the active course at the exit | §4.2 kind table, 3c |
| Minor 10 slips | Header says BADGES v8 carries the helper; the duplicate `tv-open-take-xp-pending-write` bullet is merged | header, 3c |
| BADGES v8 list | `badgeFacts` is **`'merge'`** (`mergeBadgeFacts`); `resultAreas` and `firstRow` are **`'rebuilt'`**; the companion id is `xp-carry` in `reward`; **`testsDone[course]`** (rebuilt) backs `levelTested`, so the 100-row `history` window no longer drops a finished Ear test; the server streak's results branch by kind (§8) is what makes `tv-server-streak-matches-client` and BADGES B6 pass | §4.2, §8 |

### 0.2s What changed from v17 (round 17): item → fix

| Review item | Fix in v18 | Where |
|---|---|---|
| **R1** in-app exits write no row | **`flushTally(lessonId = 'technique')`**, one App helper (the reviewer's option a). If the session has takes, it writes them through the screen's writer (`techResult`, or the repertoire branch when `repOpen` is set); else it does nothing. Called:<br>• from a `route` effect whenever the route **leaves** a take-producing screen (`drills`, `licks` / Encore, songs, `transcribe-coach`), which covers hash / Android back, `onWhere`, `onTodayScreen`, `onImproviseLick`, `onVoice` and `onFullPractice`;<br>• **in place of** every bare `drillSessionXp.current = 0; drillSession.current = {…}` at the 15 session-start sites.<br>Fixtures `tv-drill-exit-android-back-row`, `tv-drill-exit-onwhere-row`, `tv-session-start-flushes-tally`. So "in-app exits write their rows" is true, and §0.5 accepts only crash and reload. Sent to BADGES (D19) | §4.2 3c, §0.5, §8 |
| Minor 1 `techResult`'s null contract | `techResult` returns **`null` synchronously** at 0 takes; otherwise `drillWrites.current.then(() => recordCompletion(…))`. Callers keep their null branch | §4.2 3c |
| Minor 2 repertoire fallback order | The fallback is `techResult('technique', t0, c0)`, called **before** the branch clears the tally. It is the common path from `runQueue` (`repOpen` never set); `runQueue` clears a stale `repOpen` | §4.2 3c |
| Minor 3 non-chained takes | Encore, licks and songs takes enter `drillLock` **at call time** (synchronous append to the FIFO chain), so first come, first served. Phase 0's `updateProgress` keeps that: it requests the lock with no `await` before it. Encore case added to `tv-open-take-xp-pending-write` | §4.2 3c, §4.4 |
| Minor 4 XP cap | The server **refuses** an over-cap row; the clamp is the client's `rowCounts`. The excess `A − C` is written as a **companion reward row** sized like `payBonuses` (`total = ceil(excess / 20)`), so every device and the league see the same total. `tv-row-xp-cap-consistent` restated | §0.5, §4.2 3c |
| Minor 5 delta 3 inline | Step 5 copied from BADGES v7 has the legacy rule inline (`placement` → `ear`; `technique-test` → `h.course`). The separate deltas block is gone | §4.2 |
| Minor 6 test course | **TV addition:** the test's course is `courseOfInstrument(ds.instrument)`, never `settings.activeCourse`. Fixture `tv-test-course-from-instrument` | §4.2 |
| Minor 7 I7b states | DA v10 §9.7's state table, all five rows | §3.3 |
| Minor 8 §0.2 typo | Fixed (`practiceDays` → `streakDays`) | §0.2a |
| Minor 9 pins, copy source, id list | BADGES v7 605a3f6a; step 5 re-copied (adds "Done pressed on the summary"); the §8 "To SPEC-BADGES v6" row closes. One malformed-id list for both specs: TV's (with `test-keys-c-1a` and a 17-digit id), asked of BADGES | header, §4.2, §8 |
| Minor 10 PM v6 drift | Still flagged; PM v7 is being written to copy BADGES v7 | §8 |

### 0.2t What changed from v16 (round 16): item → fix

| Review item | Fix in v17 | Where |
|---|---|---|
| **R1** instrument writer vs BADGES v6 | BADGES v6's step 5 writer is adopted **word for word**:<br>• `onTestEnd(complete, {takes, clean})`, called once from `TechLevelTest`'s unmount;<br>• the header back only navigates.<br>**Main-session change (2026-11-30):** BADGES step 10 (run recovery) and the `toneturn.testRun` recovery are **dropped**; BADGES v7 is written without them. This supersedes the step-10 mentions in the older changelogs below. The losses are accepted in §0.5.<br>**Marked deltas, sent to BADGES:**<br>• the builder `testSessionId(course, complete, ts = Date.now())`;<br>• the regex is `\d{1,16}`, with `regexp_match` in SQL.<br>**Fixtures renamed:** `tv-test-end-unmount-complete`, `tv-test-end-unmount-incomplete`, `tv-test-reload-no-row`.<br>Re-pinned to BADGES v6 and PM v6; the stale §8 flags are removed. `practiceDays` is renamed `streakDays` throughout, per BADGES v6 | §4.2, §0.5, §8 |
| **R2** voice marks keys tested | **Done in code by the coordinator:** `DRILL_PREFIX.keys` is `!/^(g\|b\|d\|v)-/.test(f) && f !== 'custom'`, with a test in courseStart.test.ts (uncommitted, same branch). The fixture `tv-voice-test-not-keys-tested` stays | §4.2 |
| Minor 1 write order | `techResult` and the repertoire exit **await `drillWrites.current`** before `recordCompletion`, so the last take's `recordDrillNow` is in `openTakeXp` before the subtraction. Fixture `tv-open-take-xp-pending-write` | §4.2 |
| Minor 2 test takes | Test takes add nothing to `openTakeXp` (A-PM-3 step 3: no XP) | §4.2 |
| Minor 3 repertoire exit without `rp` | An exit that clears the session's take counts always writes a row: with `repOpen.current` null, the exit falls back to `techResult('technique')`. `tv-result-writers-listed` enforces it | §4.2 |
| Minor 4 regex bound | `\d{1,16}`; the over-long case stays in the parity list. Malformed list aligned with BADGES (`tech-1`) | §4.2 |
| Minor 5 SQL capture | `regexp_match(p_session, '<regex>')` → `m[1]` (course), `m[2] = 'c'` (complete) | §4.2 |
| Minor 6 legacy placement | An unparsed `placement` row **always counts for `ear`**, whatever `h.course`. An unparsed `technique-test` row uses `h.course` (0 live rows). The fixture runs on a second device too | §4.2 |
| Minor 7 I7b dose wording | DA v10 §9.7: "Time: k of n doses this week"; at k = 0 "Time: this week's dose is next"; no dose line when no dose is owed (below Level 3; Touch without MIDI) | §3.3 |
| Minor 8 stale BADGES flags | The step-10 idempotence flag is dropped (step 10 itself is dropped). Flagged back instead: BADGES v6's header still calls the TV text `split_part`, and :1335 still names the old fixtures | §8 |
| Minor 9 PM v6 drift | Flagged back: PM v6's header pins, its old step 5 (:774), its old fixtures (:836), its stale note (:838). PM should copy BADGES v6's step 5 with the deltas | §8 |
| Minor 10 pins | PM v6 05b7e98b, BADGES v6 dc23656c everywhere | header, §4.2, §8 |
| Minor 11 server XP cap | Stated in §0.5. The server caps a row at `total ≤ 50` and `xp ≤ 20 × total`. So the client applies **the same clamp when it writes the row** (`rowCounts` on the local copy too), and the shown XP never drops after a sync. Fixture `tv-row-xp-cap-consistent` | §0.5, §4.2 |

### 0.2u What changed from v15 (round 15): item → fix

| Review item | Fix in v16 | Where |
|---|---|---|
| **R1** `openTakeXp` vs repertoire drills | The subtraction is keyed on the flag, not the kind: **every** row written with `xpCounted: true` (today `techResult` and `repResult(…, true)`; later BADGES step 10's recovered rows) does `openTakeXp = max(0, openTakeXp − row.xp)` in the same section. Fixture `tv-open-take-xp-rep-drill`. `tv-result-writers-listed` lists every writer that sets `xpCounted` | §4.2 |
| **R2** test-id rule vs BADGES | **Binding rule** (main session, both specs):<br>• **Names:** `testOf` / `toneturn_test_of`; one builder `testSessionId(course, complete)`; parity test `tv-test-session-parity`, with malformed ids.<br>• **Strict regex:** `^test-(keys\|guitar\|bass\|drums\|voice\|ear)-(c\|a)-\d+$`.<br>• **Completion flag:** `onTestEnd({takes, clean, complete})` and `testResult(course, takes, clean, complete)` carry it.<br>• **Ear test:** always `ear`, from a constant, chosen at Lesson.tsx:226 when `s.lesson.id === 'placement'`.<br>• **Voice:** writes no row; `levelTested('voice')` reads VoiceLevelTest's existing `settings.drillStart` `v-*` entries, through a new `DRILL_PREFIX.voice`.<br>• **Legacy rows:** an unparsed `placement` / `technique-test` row counts as complete.<br>• **`drillStart` branch:** kept | §4.2, §4.1, §8 |
| Minor 1 owner's live placement row | Counted as complete (legacy rule, R2) | §4.2 |
| Minor 2 `drillStart` branch | Kept and stated; flagged to BADGES | §4.2, §8 |
| Minor 3 voice source | It exists: VoiceLevelTest's `onDone` writes `settings.drillStart` for its `v-*` families (Vocal.tsx:450). `DRILL_PREFIX` gains `voice: f => f.startsWith('v-')`. Sent to BADGES / PM | §4.2, §8 |
| Minor 4 `never` class | **Removed.** Every `Progress` field is `replace`, `merge` or `rebuilt`. `ratingEvents` and `drillItems` are `merge` | §4.2 |
| Minor 5 BADGES fields | `resultDays`, `finePitch`: `rebuilt`; `badges`: `merge`; BADGES v6's device cache `toneturn.badgeFacts`: `replace` (the synced copy is BADGES's own `toneturn_badge_facts` table) | §4.2 |
| Minor 6 reload fixture | Restated for BADGES v6 step 10 (flush on `pagehide`, recover at the next start): the recovered row subtracts its own XP. Without step 10, the XP stays in `openTakeXp`. Orphan take XP is device-local, unseen by other devices and the league | §4.2 |
| Minor 7 step 10 idempotence | Flagged to BADGES: a flushed row must not block the session's later exit row (a new session id after a flush) | §8 |
| Minor 8 Ear id condition | Chosen at Lesson.tsx:226 from `s.lesson.id === 'placement'` | §4.2 |
| Minor 9 §8 contradiction | `levelTested` reads parsed ids, legacy rows and `drillStart` | §8 |
| Minor 10 submissions `name` | `class_detail.submissions[*].name` is `identity` (the teacher's own RPC). `minutes` lists its RPCs explicitly (`teacher_student.submissions`, `my_classes`), not `class_detail` | §4.1 |
| Minor 11 DA v10 | "Time: k of n doses this week", where n is the pace's own quota (DA §3.1) | §3.3 |
| Minor 12 old fixture names | Flagged to BADGES too | §8 |
| Minor 13 pins | HEAD e9604b59; the paged download cited; BADGES v5 0a20bc12 | header, §8 |

### 0.2v What changed from v14 (round 14): item → fix

| Review item | Fix in v15 | Where |
|---|---|---|
| **R1** `complete` has no server carrier | **The session id carries both facts:** `test-<course>-<c\|a>-<ts>` (`c` complete, `a` abandoned; ≤ 64 chars; course ids have no hyphen). One parser, `testOf(sessionId) → {course, complete} \| null`, with an SQL twin `toneturn_test_of(p_session)` (`split_part`). Both are in `tv-kind-parity-sql`. `levelTested` and the teacher's `tests[*]` read **only** `testOf`, never `h.course` or a `complete` field. The Ear test's writer is the Lesson path, which uses `test-ear-c-<ts>` for `placement` (it writes only on finish; the course comes from the row's own course, `ear`, `jazz` or `voice`). Fixtures check after a sync and on a second device | §4.2, §4.1, §8 |
| **R2** `openTakeXp` dropped | `openTakeXp` joins list 3a (replaced from `reRead`). Writing a technique row **subtracts that row's own take XP** (`openTakeXp = max(0, openTakeXp − row.xp)`) in the same section, so an orphaned earlier session's takes are kept. Fixtures: two syncs, and a mid-session reload followed by a later row | §4.2 |
| Field map (coordinator) | A type-level exhaustive map `PROGRESS_FIELD_CLASS: Record<keyof Progress, 'replace' \| 'merge' \| 'rebuilt' \| 'never'>` (3a / 3b / rebuilt from `merged` / not synced), checked by `tv-progress-field-map` in CI. A new `Progress` field fails CI until it is classified | §4.2 |
| Minor 1 identity scope | The name is consent-exempt **only** in the teacher's own roster and waiting state (`my_classes`, `class_detail.students`, `teacher_student.enrolment`). On `class_board`, `class_vocal` and `digest` the name follows gate 0 | §4.1 |
| Minor 2 reset marker | The guard keeps `teacherSeesResetAt = max(old, new)` and, on every push, drops each `teacherSeesSeen` entry older than it. The client's `mergeCloudSettings` applies the same rule. `remoteSettingsForEpoch` already drops older-epoch copies | §4.1 |
| Minor 3 `BUILD_ID` order | `BUILD_ID` = the build's UTC timestamp in ms (a number from vite's `define`), compared numerically; never the commit hash | §4.2 |
| Minor 4 table gaps | `class_board` `goal`, `metric`, `target`, `rows` (structural, teacher-own); `my_classes` `member_of`, `teaching`, `teacher` (structural) and `skills`' inner keys (in the never row, served null); `class_detail`'s submission day is `out` = `created_at` there and `day` in `teacher_student` | §4.1 |
| Minor 5 Ear test id | Covered by R1 | §4.2 |
| Minor 6 third set | Covered by the field map (`rebuilt`: `xp`, `version`, `applied`, `lessons`, `history`, `streak`, `review`, `placementUnlocks`, …) | §4.2 |
| Minor 7 case count | "four cases" | §4.1 |
| Minor 8 stale pins | 5aaec3c7 in the body; §8 cites PM v5 | §4.2, §8, App. B |
| Minor 9 PM-flagged items | TV's own text is fixed: `course_levels` is `{l?, u?, a}`, and the Ear-hint row says "only when `levelHint()` returns one: an [S] basis **and** the reliability gate" | §4.3, §5.3 |
| Minor 10 PM fixture names | Flagged back to PM in §8 (`tv-hub-test-is-test-kind` → `tv-hub-test-then-practice-onBack`; `tv-start-test-one-row` → `tv-test-end-on-done-one-row`) | §8 |
| Minor 11 webdriver skip | It covers **only** step 2 (the fresh start); the key copy always runs, so e2e tests run on the current key | §4.2 |
| Minor 12 `mergeRewards` order | `mergeRewards(reRead, merged)`, with `reRead` as `local` | §4.2 |

### 0.2w What changed from v13 (round 13): item → fix

| Review item | Fix in v14 | Where |
|---|---|---|
| **R1** step 3 replaced merged aggregates | Step 3 is split into two named lists:<br>• **replace from `reRead`** (true device-local copies): `games`, `daily`, `ghosts`, `tfBest`, `bests`, `vocal`, `lastTierClear`, `pitchMemory`, `gameKeys`, `gameTiers`, `gameXpDays`, `tierRuns`, `drillItems` (through `drillMerge`), `granted`;<br>• **merge with `rebuildProgress`'s own functions:** `mergeStatsDays`, `mergeStatsHours`, `mergePeaks`, `mergeCounts`, `mergeRecords`, `mergeAwards`, `mergeRanks`, `mergeBadgeLog`, `mergeBase`, `mergeSessions`, `mergeSessionTotals`, `mergeRewards`, `puzzles` (union), `snapshots` (longer), and `stats` (union of days; `xpByDay` max per day; `goodSessions` max).<br>**XP with no row:** `merged.xp` += `reRead.openTakeXp` (take XP of an unfinished technique session; a new counter set by `recordDrillNow`, cleared when its row is written) + Σ `reRead.granted`.<br>Fixture `tv-merge-synced-other-device` | §4.2 |
| **R2** `test` rows vs A-PM-3 | A-PM-3 steps **0, 0b, 5 and 6 are copied from SPEC-BADGES v4 §10**, including the clock kind on every level-test screen and `measuredMsOn` excluding `test`. The row is written only through `onTestEnd`, called from `TechLevelTest`'s `onDone` and its header back; `onTestDone` and `onBack` never write it.<br>**Main-session amendment to step 5:** an abandoned test with ≥ 1 take writes one `test` row with `complete: false`. Only a complete test sets `levelTested`, so an abandoned test keeps the offer.<br>Pinned to BADGES v4; fixtures renamed | §4.2, §8 |
| **R3** reload loop | The broadcast carries `{type: 'reload', build}`. A tab reloads only when **its own build is older**; it never reloads on an equal or newer build, and it does not broadcast back after a reload. Throttled to one reload per tab per 30 s | §4.2 |
| **R4** sections outside the hash | `hash(0)` covers gate 0's rows **and** the `board`, `median` and `digest` section rows. A fourth consent fixture: a changed board row stops gate 0 and the board and shows the card again; gates 2 and 4 keep flowing | §4.1 |
| Minor 1 epoch key | `putProgressUnlocked` writes `progress.<PROGRESS_EPOCH>`. `tv-no-read-then-put` allows `startupProgress`'s copy step | §4.2 |
| Minor 2 key listing | `KV` gains `keys(prefix)` (IDB `getAllKeys`). Old epoch keys are never deleted; they are small, and this is stated | §4.2 |
| Minor 3 startup keeps | `startupProgress` keeps the webdriver skip (freshStart.ts:95), the `used` test (:98), the settings write (`keepOnly` + `progressEpoch`, :100) and the `else` branch (:110) | §4.2 |
| Minor 4 server merge | `toneturn_profile_guard` merges `settings.teacherSeesSeen` per gate by newest `at` on every `pushSettings`. At an epoch bump the client sends `teacherSeesSeen: null` with a newer `resetAt`, so the guard clears it | §4.1 |
| Minor 5 jsonb key | `p_seen -> g::text ->> 'hash'` | §4.1 |
| Minor 6 waiting state | The name the student chose is **consent-exempt** (class `identity`). `lesson_dow` and `status` move to `teacher-own`. The waiting state is the one stated exception to "no less than a friend" | §4.1 |
| Minor 7 table gaps | Added:<br>• `skills` / `rating_provisional` (served null) to the never row;<br>• the teacher-own gaps: `assignments.lesson_id`, the submission `id` / `user_id` / `name`, the class `code` / `code_expires_at`;<br>• a board row for `goal.progress`, floored and consent-filtered;<br>• structural board keys (`me`, `hidden`, `teacher`, `kind`, `week`, `ends_at`) as teacher-own/structural.<br>New `xf` ids: `sum-dev` and `keys`. `course_levels` gets one `out` per RPC | §4.1 |
| Minor 8 `tests[*].course` | Derived from a course-coded session id, `test-<course>-<ts>` (set by `testResult`; the Ear test uses `ear`) | §4.1, §4.2 |
| Minor 9 DA note | Balance and G4 read DA §9.7's wall minutes against the plan records, not the §9.2 ledger | §3.2, §5.1 |
| Minor 10 XP with no row | Fixed (R1): `openTakeXp` and `granted` | §4.2 |
| Minor 11 `ratingEvents` past the trim | Stated: after a 3 000-event trim, re-added ids can count in both `ratingBase` and the list, as `rebuildProgress` does today. The Elo is internal; accepted (§0.5) | §4.2, §0.5 |
| Minor 12 pins | HEAD 69cff455; BADGES v4 273d3a15; PM v5 aa7e62fb | header, §8 |

### 0.2x What changed from v12 (round 12): item → fix

| Review item | Fix in v13 | Where |
|---|---|---|
| **R1** `mergeSynced` copy | `mergeSynced` never re-applies a local-field copy that appends.<br>• `ratingEvents` are merged **by id**: `merged`'s, plus `reRead`'s whose id is absent.<br>• Every other local-only field is **taken** from `reRead` (a replace, so it is idempotent).<br>• Extra rows are applied with **`xpCounted: false`**, as `rebuildProgress` does, so no XP is skipped or doubled.<br>Fixtures: `tv-merge-synced-idempotent` (repeated syncs, no `g:` duplication) and `tv-merge-synced-over-100`, whose in-flight row is a technique row with `xpCounted: true` | §4.2 |
| **R2** old-tab import | **Dropped.** A new build that starts broadcasts `reload` on `BroadcastChannel('toneturn-build')`, and every open tab reloads. An old build that cannot hear it and writes later loses those writes. **Accepted:** there are no users (§0.5). The import, its watermark and the 7-day re-import are deleted | §4.2, §0.5 |
| **R3** fresh-start deadlock | The key step and the fresh start are **one** locked section, `startupProgress()`, using the unlocked internals `putProgressUnlocked` and `replaceProgressUnlocked`. Fixture `tv-fresh-start-no-nested-lock` fails if the section takes the progress lock twice (both the `navigator.locks` path and the fallback) | §4.2 |
| **R4** consent | **One model, client and server:**<br>• `teacherSeesSeen = {[gate]: {hash, at}}`, merged by **newest `at`** per gate;<br>• a gate's leaves flow **only when the stored hash equals the current hash**;<br>• the hash is over the gate's field rows (`src`, `out`, `rpc`, `gate`), not the wording;<br>• the server table `toneturn_teacher_gates(gate, hash)` carries it, and every RPC compares `p_seen->>gate` with it.<br>**Everyone starts unconsented at release** (no users), so the teacher view shows a "waiting for {name} to confirm" state first. Every `seen ≥ gate` comparison is removed | §4.1, §4.3 |
| **R5** field table | The table has the columns `class`, `gate`, `src`, `out`, `xf`, `rpc`, `phrase`, with a defined path grammar.<br>**New rows:** `young`, level-test events, `class_vocal`, which now uses the per-teacher `toneturn_student_name`, and the class **teacher-own** (exempt from phrases).<br>**Real generated sections:** the digest, the board and the median.<br>**Tests:** `class_vocal`, the board, the median and the digest are in `tv-disclosure-exact` and `tv-teacher-fields-sql-parity` | §4.1 |
| **R6** `test` kind | `test` is excluded in every operative definition:<br>• the measured-minutes table;<br>• the session definition;<br>• `week_measure`'s "measured kinds" (`technique`, `improv`, `repertoire`, `ear`, `other`).<br>`bookResult` books the lap under ledger `test` and **never attaches `durationMs`** to a `test` row; the server also ignores `duration_ms` on `test` rows. The §8 snapshot.ts row is fixed, the test is renamed `tv-dev-min-no-offapp-tool-test`, and `tv-minutes-parity` adds a level-test day | §4.2, §4.3, §8 |
| Minor 1 stale call | `setProgress(await mergeSynced({rows, merged}))` | §4.2 |
| Minor 2 `replaceProgress` claim | Stated plainly: only the fresh start calls it. A signed-out device with more than 100 post-cutoff rows at the bump loses the older rows' XP. **Accepted** (§0.5) | §4.2 |
| Minor 3 previous key | No computed predecessor. The startup section takes the **newest existing** `progress*` key in IDB (`progress.<epoch>` or the legacy `progress`) | §4.2 |
| Minor 4 `pagehide` ledger | The unload path writes the ledger **synchronously without the lock** (delta on a fresh read). A two-tab race there is accepted (§0.5). `subscribePractice` listeners only re-render and never write progress | §4.2 |
| Minor 5 ledger wipe | The fresh start removes the ledger inside `toneturn-ledger`, nested inside the progress section in the stated order | §4.2 |
| Minor 6 e2e helpers | `seedProgress`, `readProgress` and `patchProgressInPage` (for encoreV2teach.spec.ts:145 and ownFingering.spec.ts:114). Appendix B has 89 files (tests/kokoro.test.ts removed) | §4.2, App. B |
| Minor 7 hub test edge | **No row at 0 takes.** A test abandoned before its last step writes **no row**, so `levelTested` stays false and the offer stays. Listed in §8 for SPEC-BADGES A-PM-3 step 5 | §4.2, §8 |
| Minor 8 DA note | I7b reads DA §9.7's wall-minutes-vs-plan comparison. It **never suggests "Assign Time / Touch"**; for those it shows "Time: k of 2 doses this week" | §3.3 |
| Minor 9 PM v5 roster | Flagged back to PM in §8: TV's roster projection is `.l` and `.u` per course plus `{l, i}` for the top two areas | §8 |
| Minor 10 `teacherSeesSeen` at a bump | Not in `KEEP_SETTINGS`, so each epoch bump re-asks for consent. That is the safe direction, and it is stated | §4.1 |

### 0.2y What changed from v11 (round 11): item → fix

| Review item | Fix in v12 | Where |
|---|---|---|
| **R1** rebuild from a 100-row history | `syncProgress` returns `{rows, merged}`:<br>• `rows` = the **full** server ∪ local row set;<br>• `merged` = the progress folded over all of it.<br>`mergeSynced({rows, merged})` never rebuilds from `Progress.history`. Inside the section it starts from `merged` and re-applies only the re-read local rows that are absent from `rows` (`applyResult`, cutoff-filtered), then copies the local-only fields from `reRead` with `rebuildProgress`'s copy rules. `replaceProgress` is stated as correct only at an epoch bump, where every kept row is newer than the new cutoff and so inside the last 100. Fixture `tv-merge-synced-over-100` (150 server rows + 1 in flight) | §4.2 |
| **R2** the key migration | **Progress is keyed per epoch:** `progress.<PROGRESS_EPOCH>`.<br>**Two separate operations:**<br>• the **key migration**, a verbatim copy from the previous key, inside the progress section, only if the new key is still absent when re-read there, and **before** `freshStartIfNeeded`;<br>• the **fresh start**, unchanged, on the new key, also run inside the section with `EPOCH_KEY` re-checked there.<br>**Old-tab writes:** imported on load and on `visibilitychange`. Rows with `completedAt` ≥ max(cutoff, migration time) go through `mergeResults`; local-only fields go through the rebuild merges. The previous key is deleted 7 days after the migration.<br>**Two new tabs:** idempotent, by the re-check inside the lock.<br>**Tests:** one e2e seeding helper `seedProgress()`; the 90 files that seed the old key move to it (Appendix B). Fixtures `tv-key-migration-verbatim`, `tv-key-migration-two-tabs`, `tv-old-tab-row-after-migration-imported`, `tv-epoch-bump-twice-old-tab`. freshStart.spec.ts reads the current key | §4.2, App. B |
| **R3** field table coverage and binding | New rows:<br>• `class_vocal`'s scores (takes, score, intonation, stability, vibrato evenness, transition, right notes; gate 0);<br>• the identity and enrolment fields;<br>• `teacher_student.submissions` with `minutes`;<br>• `teacher_student.levels`;<br>• the `dev` fields (`min` and `practised` are folded into minutes and days; `chMinutes` is served in the reading/ear mix; `improv {n, inSet}` is served as the in-scale rate; `kv` is stripped);<br>• the stamps, in the never row.<br>**SQL binding:** a build step generates the `toneturn_teacher_fields(leaf, rpc, gate)` seed migration from the TS table. `snapshot_project` and every teacher RPC read it. `tv-teacher-fields-sql-parity` compares the deployed table and the RPCs' real output.<br>**Consent per gate:** `teacherSeesSeen` = `{[gate]: hash}`, so a new row asks again. The digest, board and median exposures are in the same generated sheet (minor 9) | §4.1 |
| **R4** `test` kind | **Closed set:** `technique-test`, `placement`. Matched after `reward`, before every other kind (BADGES v3 A-PM-3 step 0).<br>**One row per test**, hub-launched included: BADGES v3's `testResult(course, takes, clean)` writes it on both exits (`onTestDone` and the hub `onBack`). `techResult` would return `null` once the session tally stops, so the row comes from `testResult`; `onBack` never writes a `technique` row of test takes.<br>**§8 amends:** `streakDays`, `addSessionStats`, the five-answer `markPracticeDay` (not for placement), `sessionsSince`, `resultMinutes`, `bookDrillTake` and the `xpCounted` tail (ledger kind `test`), and `KINDS` gains `test`. The ledger table gets `test → test`.<br>**Fixtures:** `tv-hub-test-is-test-kind`, `tv-start-test-one-row`. The parity list adds `technique-test`, `encore`, `technique-songs`.<br>**`patchProgress`:** the alias is **dropped**, matching BADGES v3; the badge writer is listed directly in `tv-update-progress-all-writers` | §4.2, §4.3, §8 |
| Minor 1 ledger merge | Inside `toneturn-ledger`, re-read, then **apply this booking's delta** (`bookTime` / `bookItem` on the re-read ledger), then write. Old-build tabs still write without the lock; stated | §4.2 |
| Minor 2 lock order | Order: `navigator.locks('toneturn-progress')` → `drillLock` → (briefly) `navigator.locks('toneturn-ledger')`. `dayListeners` fire **after** the ledger lock is released and are never awaited inside either lock. The watchdog covers the ledger lock | §4.2 |
| Minor 3 timing-table remnants | Removed from §0.1 and Appendix A's status | §0.1, App. A |
| Minor 4 stale text | The pins read ce6091ba; §7 reads `TEACHER_FIELDS`; §8 cites PM v4; the UI table header reads "Target" | §4.2, §7, §8 |
| Minor 5 `done` | "whether you completed each assignment" | §4.1 |
| Minor 6 session chips | Gate 0 `items` = the session's distinct **lesson ids** (a topic, a lesson, "technique", a piece), from its rows. Drill-item chips (family + key) come at gate 2, from that day's `itemDay` keys | §3.2, §4.1, §4.3 |
| Minor 7 `keepStreak` in the rebuild | `replaceProgress` sets `streak` from `keepStreak` explicitly after the rebuild. `stats.days` = the union of `keepStreak`'s days and the kept rows' days; `xpByDay` and `goodSessions` come from the kept rows | §4.2 |
| Minor 8 old-client divergence | Old student clients count placement days and book them as `lesson` (reaching `legacyMin`). Both are expected divergences in `tv-server-streak-matches-client` for one release | §4.3 |
| Minor 9 disclosure scope | The parent digest, the class board and the class median are sections of the same generated sheet | §4.1 |
| Minor 10 two tabs and the fresh start | The whole fresh start runs inside `toneturn-progress`, re-checking `EPOCH_KEY` there | §4.2 |

### 0.2z What changed from v10 (round 10): item → fix

| Review item | Fix in v11 | Where |
|---|---|---|
| **R1** fresh start | **Formulas:**<br>• `replaceProgress()` takes no argument and writes `rebuildProgress(currentResults(reRead.history), keepStreak(reRead))` with `drillItems` emptied. Kept rows carry their XP; drill items, ledger minutes and coach runs are wiped.<br>• `mergeSynced` = `rebuildProgress(mergeResults(currentResults(reRead.history), merged.history), reRead)`.<br>**Old-build tabs:** the progress record moves to a **new storage key `progress.v2`**. Old builds keep writing the old key, which the new build never reads after its one-time migration, so an old tab cannot bring the wipe back.<br>**Side stores:** the fresh start also clears `uploadedIds` and `refusedIds`.<br>**Fixtures:** `tv-fresh-start-concurrent-result`, `tv-fresh-start-old-tab` | §4.2 |
| **R2** disclosure | **One field table, `TEACHER_FIELDS`** (§4.1): every served leaf → its RPC, unit, gate and phrase. The disclosure text **and** the projection whitelist are both generated from it, so they cannot drift.<br>**What the texts now name:**<br>• **gate 0:** per-session exercises and clean takes; the course-level date `.u`; the assignment `done` count; the `profile` unit (licks learned and in your own playing, Encore phrase count, improvisation coverage and map, your reading/ear target);<br>• **gate 2:** which hand, slow takes, self-directed vs planned.<br>**RPC fixes:** `teacher_student.sessions` serves `clean` and an item-id list, and the "never returned" line is corrected. `teacher_student.profile` follows the owner's exception.<br>**Test:** `tv-disclosure-exact` enumerates the leaves of every unit and every RPC key | §4.1, §4.3 |
| **R3** BADGES v2 A-PM-3 | A new kind **`test`** (lessons `placement`, `technique-test` and the other level-test kinds A-PM-3 lists), matched before `technique` and `ear`, on the client and in SQL. It gives **no** practice day, streak day or measured minutes (*the streak day is superseded: owner 2026-12-01, §0.1b, a test keeps the streak*). Its ledger kind `test` is excluded from `dev.min`, as `tool` is. Placement-only days are added to the streak, practice-day and minutes parity tests. SPEC-BADGES v2 is cited. `patchProgress` (BADGES v2 §2.6) is defined as a thin wrapper over `updateProgress` | §4.2, §4.3, §8 |
| **R4** `kb` | **Deferred** (coordinator). The `kb` unit, the timing table, its caption, bounds, size and trim steps, and its tests are removed. Appendix A.6 records the reviewer's findings. Gate 4 keeps `diag`, `fg` and `findings` | §3.2, §4.1, §4.4, §7, App. A |
| Minor 1 nested-lock check | Test time only: node `AsyncLocalStorage` marks calls made inside a section, and a watchdog fails if a section is still running 2 s after an inner call was queued from its own context. Dev builds log only | §4.2 |
| Minor 2 App.tsx:1800 / :1662 | `f` returns `p` when `refreshRanksBadges` gives `null`. `f` hands back its `r`, which drives `promoted`, the offers, `newly` and the overlay. :1662 calls `firstLaunchAwards(p, extra, at)` | §4.2 |
| Minor 3 `runSync` display | `setProgress(await mergeSynced(merged))` | §4.2 |
| Minor 4 `uploadPending` window | Candidates are `currentResults` rows from the last 90 days, the same bound as `uploadedIds` | §4.2 |
| Minor 5 ledger cross-tab | `commit` runs under `navigator.locks.request('toneturn-ledger', …)`: it re-reads localStorage, merges (per-bucket max, `booked` union), then writes. Without the API, the gap is stated | §4.2 |
| Minor 6 PM v4 | The Ear hint comes from PM's `levelHint()`, which requires **both** an [S] syllabus basis and the reliability gate. PM v4 retires the 5★ seal and `mastered`, and replaces `promotionBonus` with `levelUpBonus`. TV's sites follow:<br>• App.tsx:1861 counts PM v4's level-section completions;<br>• the `unit-mastered` reward id stays in `XP_ONLY_IDS` for old rows;<br>• the digest's `mastered` becomes `closed`;<br>• App.tsx:1800 offers `levelUpBonus` | §0.1, §3.2, §4.3, §8 |
| Minor 7 HEAD pin | 951f5e34 everywhere | §4.2 |
| Minor 8 `teacher_student.profile` | Serves the friend fields with the owner's exception (XP, streak, league, `course_levels` whatever `shareStats` says). `tv-profile-line-share-stats` covers `teacher_student` too | §4.3 |
| Minor 9 `kb` details | Moot after R4; recorded in Appendix A.6 | App. A |
| Minor 10 fresh-start side stores | `uploadedIds` and `refusedIds` are cleared (R1) | §4.2 |

### 0.2aa What changed from v9 (round 9): item → fix

| Review item | Fix in v10 | Where |
|---|---|---|
| **R1** whole-object `saveProgress` callers | The public `saveProgress(p)` is **removed** and replaced by three operations:<br>• `mergeSynced(merged)` for `runSync`;<br>• `replaceProgress(p)` for the fresh start;<br>• `updateProgress(f)` for everything else.<br>**Moved:** all 8 UI call sites (App.tsx:1662, :1671, :1800, :1861, :2572, :2573, :2900, :2923) and freshStart.ts:101. Each change is computed from the fresh `p`. A re-grep of `saveProgress(` / `putProgress(` / `kv.set('progress'` found no other caller.<br>**`payBonuses`** is split into two sections, so it cannot deadlock.<br>**Guards:** the guard test fails on any of the three patterns outside the allowed functions, and a runtime section-depth check catches nested `updateProgress`.<br>**Cross-tab:** `navigator.locks` where it exists; the per-tab chain plus a `BroadcastChannel` re-read otherwise, and that fallback's gap is stated.<br>**New fixtures:** an award saved after `runSync` with a result in flight (both survive); the fresh start under a concurrent result (the history stays wiped, and the concurrent row is kept) | §4.2 |
| **R2** phase-0 disclosure vs `course_levels.a` | Option (a): **disclose at phase 0** everything `.a` serves. The disclosure names each area's level, progress bar (`i`), placement (`p`), the provisional mark (`v`) and the day each level was reached (`u`), plus country, avatar and photo as friends see them. The "+ 2" line keeps only exercise detail. `tv-disclosure-exact` maps **every leaf key** to a phrase in its gate's text | §4.1 |
| **R3** raw timing table has no data | `kb` is defined as a stored `dev` sub-unit with mergeable aggregates per (key, band): `n`, `s` (sum of signed offsets, ms), `ss` (sum of squares). It is merged per device by `seq` with component max, and summed across devices and days. The table shows the **mean** and `n`; there is no median. Added to the gate table (gate 4), the projection whitelist, the bounds, the size budget and the trim order. The caption says "Mean timing" | §3.2, §4.1, §4.2, §4.4, §5.3 |
| Minor 1 `practised_on` readers | Adds `toneturn_duets_view` (duet streaks), `toneturn_gift_send` and `toneturn_nudge`. The test gets a duet-streak case | §4.3, §8 |
| Minor 2 `isLog` readers | journal.ts:69, PracticeLog.tsx:28, `logXpOn` (practiceLog.ts:49) and `applyResult` (progress.ts:879) treat a `log:` row as self-reported only when its session is not `piece-*` | §8 |
| Minor 3 `uploadPending` hygiene | `uploadedIds` is seeded from the downloaded set after each `runSync`, so downloaded rows are never re-sent. Refused rows go to a `refusedIds` set and are retried only by `runSync`. Both sets are bounded to ids ≥ the cutoff and the last 90 days | §4.2 |
| Minor 4 cross-tab | `navigator.locks.request('toneturn-progress', …)` wraps each section where available (R1) | §4.2 |
| Minor 5 friend fields | Country, avatar and photo are in the phase-0 text | §4.1 |
| Minor 6 insight count | "11 ranked insights, plus I2 in a reserved slot (12 in all)" | §3.3 |
| Minor 7 HEAD pins | One pin: b437d6ca (`src/` unchanged since bb64f16b) | header, §8 |
| Minor 8 A.4 null | The permutation keeps each take's within-session position and tempo bin, and permutes key labels only among takes that share both. Under a fixed order the cell is untestable, as it should be | App. A |
| Minor 9 A.4 precision | ≥ 25 flagged students, and a 95 % lower confidence bound on precision ≥ 0.6 | App. A |
| Minor 10 A.4 data basis | Re-entry needs its own data and consent spec: per-take logs on the server are never served today | App. A |
| Minor 11 PM v4 size | `my_classes` serves a **projected** `course_levels`: `.l` and `.u` per course plus `{l, i}` for each course's top two areas, ≤ 512 bytes per student, so a roster payload stays ≤ 2 KB per student. The full value comes from `teacher_student` (one student), whatever PM v4's 16 KB limit becomes. The disclosure still names everything, because the full value reaches the teacher's student page | §4.3 |

### 0.2ab What changed from v8 (round 8): item → fix

| Review item | Fix in v9 | Where |
|---|---|---|
| **R1** I4 position guard fails; power rests on an order the app never produces | **I4 is deferred out of the build** (coordinator ruling). It is removed from the insight table, the priority list, the phases, the tests and the "Why?" copy. Appendix A keeps:<br>• the last rule;<br>• every simulation table (rounds 5–8, the author's and the reviewers');<br>• the rejected variants;<br>• the open problem: the session position is observable only among the keys played, the app's key orders are fixed (`fifths-up` by default), and a safe balance guard leaves about 23 % power;<br>• the re-entry criterion.<br>The teacher keeps a **raw per-key timing table** in Z3, with no flag, no insight and no causal claim | §3.2, §3.3, §7, App. A |
| **R2** streak rule keyed by `log:piece` | *Superseded by owner 2026-12-01 (§0.1b): every row but `reward` counts, so practice-log (`self`) days are streak days too.* Both streaks are stated **by result kind**: a row counts if `resultKind(row)` is not `reward` or `self`. **Every row with session `log-*` is `self`**, whatever its lesson id, so the practice log's "A piece / song" never makes a streak day. The piece coach (session `piece-*`) does. Client: `streakDays` and `addSessionStats` skip `log:*` unless the session starts with `piece-`. The test adds a practice-log `log:piece` day (not a streak day) next to a piece-coach day (a streak day). SPEC-BADGES P01, P02, F20 and F21 are affected readers (§8) | §4.2, §4.3, §8 |
| **R3** read-then-put writers lose results | **One update function, phase 0:** `updateProgress(f)` runs read → `f` → write inside `drillLock`, with `putProgressUnlocked` inside it. **All 23 progress writers** use it; they are listed with file:line in §4.2. The public read-then-`putProgress` pattern is removed, and a guard test scans for it. New test `tv-practice-day-chain-keeps-result`: `recordCompletion` → `bookResult` → `onMeasuredDay` → `markPracticeDay`; the result survives in the stored progress **and** is uploaded by `uploadPending` | §4.2, §7 |
| **R4** PM v3 drift | **Re-based on PM v3 (e1253a59):**<br>• the Ear hint is hidden until the reliability gate passes;<br>• every hint carries the "rough guide, not a grade" tooltip;<br>• bars are drawn at min(`i`, 0.92);<br>• "provisional" moves to the expanded row (Z3 › Levels);<br>• §8 adds TeacherLoop "Mastered this month" → "Closed this month" / "נסגר החודש" and Classes.tsx "רמת דרישה" → "קפדנות" | §0.1, §3.2, §5.3, §8 |
| **R5** phase-0 disclosure omits per-area levels | The phase-0 text says **"your course levels and your level in each area"**, because `course_levels.a` is served at gate 0. Q4 and §10 state the owner's exception for XP, streak, league and levels. `tv-disclosure-exact` compares **nested keys** (`course_levels.*.a.*`) | §0.1, §4.1, §10 |
| Minor 1 legacy tie | Among legacy units, the larger `srvAt` wins, still below every `v: 2` unit | §4.4 |
| Minor 2 `path` column | `toneturn_board_days` gains `path text` | §4.3 |
| Minor 3 `freeze_at` per day | The join hook uses the end, + 1 day, of the new class's week **containing that day** | §4.4 |
| Minor 4 baseline edges | The fixture states that the old id had pushed everything up to `base`. Creation-day minutes before `base` that the old id never pushed are dropped too. Catch-up skips days before the creation day even when the copied `ackSeq` shows them unsynced | §4.4 |
| Minor 5 client-only streak sources | Listed and accepted. `stats.days` from "five answers in" (App.tsx:4283), a solved puzzle with points > 0 (App.tsx:4759) and `withSessionRecord` (progress.ts:1420) are client streak days. On the server they count only through a result row or `dev.practised`. All are in `tv-server-streak-matches-client` as expected divergences | §4.3 |
| Minor 6 SPEC-BADGES | Added to §8 as an affected reader (§2.4, P01, P02, F20, F21) | §8 |
| Minor 7 stale text | §7 phase 4 has no I4 tests. The rename row reads `tv-course-levels-v2-only` → `tv-course-levels-v2-arearec`. The `teacher_student` key is now `levels`. D7 reads "levels and detail" | §0.2a, §1.2, §4.3, §7 |
| Minor 8 "0.0 % in every null" | Removed with I4. Appendix A states that the 0.0 % held only under the author's slot definition | §0.4, App. A |
| Minor 9 SPEC-SKILL-MAP untracked | It is now tracked (commit a92ccada); no change needed | — |

### 0.2ac What changed from v7 (round 7): item → fix

| Review item | Fix in v8 | Where |
|---|---|---|
| **R1** effort line vs PM `canSeeActivity` | **Owner-decided (2026-11-29): the teacher is an explicit exception.** XP, streak and league are always served to the teacher, whatever `shareStats` says; friends keep PM's `canSeeActivity` rule. `course_levels` is also served to the teacher regardless of `shareStats`, to match `axes`. The privacy rule and the disclosure no longer say "what friends see". The student sees the exact list when joining the class. §8 lists amendment A-PM-TV-1 to PM §4.4 / §6.13. Test `tv-profile-line-share-stats` | §0.4, §3.2, §4.1, §4.3, §8 |
| **R2** aligned to PM v1 | Re-based on **PM v2 (91a44226)**:<br>• `course_levels.a` holds `AreaRec` and `.l` is optional. With `.l` absent the chip shows "First steps" if `.a` has any area, else no chip.<br>• **A-TV-1** applied: `axes` is its own unit, `AreaRec` keyed `<course>:<axis>`, and it replaces `area[]` for levels; the bounds are `l` 0–8, `i` ≤ 0.95, `p` 0–8; `barHW` = max `i` per (area, level); "What moved" reads `AreaRec.u`; the assign labels say "Stage".<br>• Retired words removed: "Ranks", item status "almost" → **"near"** / "קרוב", "RL level" → "RL stage".<br>• PM step citations fixed (§10.2 step 2 is the cleaner, step 3 the wipe).<br>• `tv-course-levels-v2-only` → `tv-course-levels-v2-arearec` | §0.1, §3.1–3.3, §4.1–4.4 |
| **R3** watermark not buildable | The watermark is now a **per-bucket baseline**: at id creation, `base` = a copy of `ledger.days[creationDay]`. Under the new id:<br>• the creation day counts Σ max(0, ms − base[bucket]);<br>• later days count in full;<br>• earlier days are never pushed.<br>Days the old id never synced are **dropped** (a stated undercount). `tv-new-devid-no-double` now also checks the creation day: its folded minutes equal the ledger's day total, with the old entry present | §4.4 |
| **R4** streaks disagree | **One rule on both sides** (*row rule superseded by owner 2026-12-01, §0.1b: every row but `reward` counts*).<br>• Server: game rows **count** (as today and as the client does); `log:piece` counts; other `log:*` and reward rows do not.<br>• Client: `streakDays` stops skipping `log:piece` (a client change, §8).<br>• Memory-game `g:` events and `stats.days` (`markPracticeDay`) are client-only, and their server counterpart is `dev.practised`. A `g:`-only day under 5 minutes is an accepted, stated gap.<br>• The teacher's **practice day** (§4.2) is a separate definition, and it still excludes lone game rows.<br>• `tv-server-streak-matches-client` enumerates game, `log:piece`, practice-log, XP-only, daily-challenge, freeze and `g:`-only days | §4.2, §4.3, §8 |
| Minor 1 `board_days` double count | `board_days` stores the **snap side only** (dev fold + legacy, with the path flag). Rows are folded in at read time under the `created_at` rule. Board and history minutes are equal **unless a late row or push exists** | §4.4 |
| Minor 2 `freeze_at` hooks | `enroll_on_join` sets `freeze_at = least(existing, the new class's week end + 1 day)` on the student's `board_days` rows ≥ the join day, and creates missing rows for the current week. `class_set_week` recomputes `freeze_at` for rows not yet frozen. Frozen rows keep theirs | §4.4 |
| Minor 3 legacy units and the 8 v1 rows | The legacy put stores the old payload's `status`, `tempo`, `keys`, … as **non-live, stamp-0 units**, which any `v: 2` unit beats. So an old-client-only student keeps area rows. The migration converts the 8 live v1 rows the same way: `minutes` → `legacyMin`, `practised` → legacy `practised`, the rest → non-live units | §4.3, §4.4 |
| Minor 4 legacy cap | 3 000 legacy puts per user per UTC day (an old client pushes about 4 s after each booking). Beyond that, the day's later minutes are lost for that client, which is stated | §4.3 |
| Minor 5 class median floor | `class_median` uses `class_floor(p_class, …)`. The join day counts whole, so its pre-join hours reach **classmates** only as part of an aggregate of 3 or more students; this is stated | §4.3 |
| Minor 6 naming | One name: `toneturn_class_floor` | §0.2, §4.3 |
| Minor 7 non-reentrant `drillLock` | The writers are restructured, with no nested lock. Inside one `drillLock` section they read, apply and write with the **lock-free inner write** `putProgressUnlocked` (`kv.set`); `putProgress` keeps taking the lock for outside callers. Cross-tab: a `BroadcastChannel` "progress-changed" message makes other tabs re-read before their next write. A two-tab race inside the 15 s window stays open, and is stated | §4.2 |
| Minor 8 I4 power vs tempo spacing | The headline is restated (v8, with the position guard): about 1 in 2 when the keys share one tempo centre, 23 % at ±2 ♩, 10 % at ±3 ♩ and 3.5 % at ±4 ♩. The q10–q90 window = the cell's takes **that week**. "≥ 3 comparison days" counts (key, day) means. Spacing rows are added to `tv-ins-i4-power` | §3.3 |
| Minor 9 session order / fatigue | A **session-position guard**: a cell is eligible only if its takes come from ≥ 2 distinct within-session positions among the band's keys that week. Re-simulated (`r8_i4.py`, N 1 000): M, M2, M3 (fixed order) and M4 (mostly fixed) fall to **0.0 %**, from 0.1 / 3.7 / 30.6 / 7.3 % without the guard. Term power at +40 ms with rotated order is **50.9 %**, against 56.5 % without the guard; the floor is now 45 %. Position comes from the take timestamps | §3.3 |
| Minor 10 "live diagnostic case" | It is a case at the **void stage** (DF §9) or a DF §5.5 **fast-path** case. Line-stage cases are excluded on purpose: the student already sees their line | §3.3 |
| Minor 11 DA citation | Balance cites DA §9.7 (zoom-out line) and §9.2 (ledger) | §3.2 |
| Minor 12 stale text | Header HEAD, §8 HEAD, §11 "round 8", §7 "A–I", and the v7 and v8 tests are added to §7 phase 0 | §7, §8, §11 |
| Minor 13 `RankTier` | Cited as engine/ranks.ts | §0.2a |

### 0.2ad What changed from v6 (round 6): item → fix

| Review item | Fix in v7 | Where |
|---|---|---|
| **R1** legacy 2-argument `snapshot_put` | The live `snapshot_put(p_day, p_data) returns void` is **replaced in place** (`CREATE OR REPLACE`, same signature, `search_path = ''`). It becomes a **legacy push**: it merges only `legacyMin` and legacy `practised` (per-kind max / OR), never a unit or `dev`. It takes the same day window, cutoff floor and `board_days` rule, with its own rate counter. The 3-argument `snapshot_put(p_dev, p_day, p_data) returns jsonb` is a **new overload** with its own grants; no DROP is needed. The test becomes `tv-old-snapshot-put-merges`. The minor-11 row and the §4.3 cell are corrected | §4.3, §4.4 |
| **R2** member-visible board floor | The board and goals floor each student at their **per-class membership date** (the student-local date of `joined_at` in *this* class), and **never** use `share_history`, through `toneturn_class_floor`. New test `tv-board-floor-per-class-no-share`: a sharing student who joined mid-week, and a student in two classes of one teacher | §4.3 |
| **R3** regenerated device id doubles 90 days | Each device id stores a **ledger watermark**: the ledger booking time at the id's creation. Under a new id, `dev[id].min` counts only bookings after the watermark, and days before the id's creation day are never pushed under it. `ackSeq` is **kept across an id change**, and the past days are marked acknowledged. Test `tv-new-devid-no-double` | §4.4 |
| **R4** I4 fails steep hinge H (2.0 %) | **Tempo-overlap rule.** A cell is compared only against keys whose q10–q90 tempo range overlaps its own by ≥ 6 ♩; without such a key it is ineligible. Takes are not trimmed. Re-simulated by the author: nulls A–I **0.0 %** per term, H included. +40 ms term power is 59.8 % under full coverage. Two variants were rejected: trimming (power 31.9 %) and pooled overlap (H 1.30 %). `tv-ins-i4-null` now enumerates A–I (G and H added). The power condition on coverage is stated, and the power floor test runs under full coverage only | §3.3 |
| Minor 1 server streak sources | Only the **results branch** of `toneturn_streak` changes. The `daily_results` and `streak_days` (freeze / repair) branches and the client's purchases stay. `toneturn_due_reminders` (which calls `toneturn_streak`) is listed among the affected readers | §4.3, §8 |
| Minor 2 DF Appendix A reversal | §8 amends A.1: the streak, `practised_on`, the board's `days` and the digest's `days` **stop** counting XP-only rows. This reverses its "unchanged, on purpose" | §8 |
| Minor 3 league names | Leagues keep their own tiers, Root … 13 (`leagueTiers`, live tier 1–7). They were never Bronze–Diamond; Bronze…Master were the section ranks (engine/ranks.ts `RankTier`), which PM retires | §0.1, §3.2, §4.3 |
| Minor 4 league row rule | **This week's row only.** With no row for the current UTC week, the clause is omitted | §3.2, §4.3 |
| Minor 5 course-level wording | "The highest level a strict majority of areas reached" (PM §2.3) | §0.1, §3.1 |
| Minor 6 `course_levels` encoding | Read as PM v2 only (`.l`, `.a`). A pp–ff value, or any non-v2 shape, hides the chip. PM §10.2 step 3 wipes old marks, and step 2's `toneturn_clean_course_levels` v2 drops pp–ff writes | §3.1, §4.3 |
| Minor 7 Ear's two sources | The teacher sees **only PM Ear levels**: the course level from `course_levels` v2 in phases 0–1, and per-area levels from `axes` at gate 2. The snapshot's Elo-based `level` field is **removed** from the teacher projection (PM P4: Elo internal). §8 lists SKILL-MAP §2.6 (Ear has no rank) and D4 (Time's own measure) as superseded by PM. The Ear hint is PM §2.4's content wording | §4.1, §8 |
| Minor 8 axis names in he | Every area name goes through `axisLabel()` / `AxisName`: English in he (chips, What moved, Z3 › Levels, the I7 `{kind}` / `{axis}` slots), with translated definitions | §3.2, §3.3, §5.3 |
| Minor 9 What moved in phase 1 | Phases 0–1 show only the fallback ("3 items closed"), or the course level's change from `course_levels.l`. Per-area changes arrive with `axes` (phase 2) | §3.2 |
| Minor 10 `mix` across the floor | The base row must be ≥ the floor, else `mix` is null | §4.4 |
| Minor 11 `board_days` after `freeze_at` | No row is created after its `freeze_at`. A day before the student's first membership gets `freeze_at` from the first class's week | §4.4 |
| Minor 12 `board_days` path flag | `board_days` stores the folded minutes **after** §4.2's path choice (per-kind or day-total), plus the `path` used, so board and history agree for a closed week | §4.4 |
| Minor 13 locked merge | Inside the store lock, `runSync` re-reads and **re-runs `rebuildProgress(union, reRead)`**, so XP, stats and `applied` marks are restored. Both the re-read and the write happen inside `drillLock`. `recordCompletion` takes the same lock for its read-modify-write | §4.2 |
| Minor 14 `uploadPending` | Filters with `currentResults`, and falls back to one row at a time when a batch upsert fails, as `syncProgress` does | §4.2 |
| Minor 15 `vocal` in `rebuildProgress` | **Already fixed in code**: sync.ts keeps `local.vocal` and `lastTierClear` (tests/rebuildKeepsLocal.test.ts). No spec change | — |
| Minor 16 old TeacherLoop "0 min" | `class_detail` no longer returns submission `minutes`, so old clients render "0 min" on every submission (`s.minutes ?? 0`). Added to §5.4 and the release note | §5.4 |
| Minor 17 `rebuildProgress` | Listed in `tv-result-writers-listed` as a **known non-writer** | §4.2 |
| Minor 18 power is conditional | The power figures assume every key in the band practised ≥ 12 takes on ≥ 3 days every week. The coverage table is in §3.3, and the "Why?" copy says it | §3.3 |
| Minor 19 floored last practice | When the last practice day is before the floor: "No practice since joining" / "אין אימון מאז ההצטרפות" | §3.2 |
| **PM v1** | The course-level rule, `course_levels` v2 (`.l`, `.a`), `levelLabel`, `axisLabel`, the Ear hint wording and the league tier names, all taken from PM. The teacher line follows PM §4.4 | throughout |

### 0.2ae What changed from v5 (round 5): item → fix

| Review item | Fix in v6 | Where |
|---|---|---|
| **R1** games write result rows | `games` becomes a real kind: lesson `game-*`, session `game:*`, on the client and in SQL, placed before the `ear` set. Its minutes come from `dev` only, because the row has no duration. **A game row alone does not mark a practice day**; `dev.practised` (the 5-minute rule) does. D12 is corrected. Both parity tests enumerate **every result writer** (`recordCompletion`, `recordVocal`, `applyGameRun`, every other `applyResult` caller), and a guard test fails when a writer is unlisted | §1.2 D12, §4.2 |
| **R2** snapshot minutes and days reopen closed weeks | New table `toneturn_board_days`: a **frozen** per-day copy of the folded `min` by kind and `practised`, merged only until `freeze_at`. The board and goals read it; history readers keep the live values. `tv-board-backdate-closed-week` adds a catch-up `put_many` of a closed week (no change) and a re-push inside the grace day (change) | §4.3, §4.4 |
| **R3** prompt upload loses results | An **upload-only** path (`uploadPending`) upserts recent rows with no download, rebuild or save. `runSync`'s save becomes a merge under the store lock (results unioned by `sessionId`). The one-by-one retry no longer throws when only refused rows remain, so the download and rebuild still run. §8 states the live effect in full. Tests `tv-results-upload-no-lost-write`, `tv-sync-refused-row-not-blocking` | §4.2, §8 |
| **R4** the β-SE guard kills power | The SE(β) condition is **dropped**. The spread guard plus the 3-week recurrence meet the gate. The null and power tables are re-simulated by the author as **term** rates for A–E. `tv-ins-i4-power` fails if term power at +40 ms with spread 4 ♩ is below **50 %**, and reports the off-rate at spreads 2 / 4 / 6 / 10 ♩ | §3.3 |
| Minor 1 league | Read from `toneturn_leagues`, never `toneturn_league()` (v7: this week's row only; tier names Root … 13) | §3.2, §4.3 |
| Minor 2 `logXp` | Only the practice log is capped by `logXp`. Piece-coach rows (`log:piece`) take XP from `xpOfChannel`, and the off-app block has XP 0. League XP rises once these rows are accepted, and that is stated | §4.3 |
| Minor 3 server streak | `toneturn_streak` and `practised_on` count days with a measured row (kind not `reward`, `self` or `games`), or a `dev.practised` day. That matches the client rule (*superseded: owner 2026-12-01, §0.1b, kind not `reward`*) | §4.3 |
| Minor 4 0-argument revoke | `toneturn_digest_link_revoke()` is replaced with "revoke all links where student = me", so old clients can still revoke | §4.3 |
| Minor 5 digest and `share_history` | The parent view uses the **membership floor**. Sharing history with a teacher never reaches the parent link | §4.3 |
| Minor 6 `week_tz` | `class_set_week` rejects zones not in `pg_timezone_names` and `week_start` ∉ 0..6 | §4.3 |
| Minor 7 `put` cap | The cap is per (user, device), 1 000 a day. Yesterday is re-pushed only when its record changed | §4.3, §4.4 |
| Minor 8 carry-forward | A unit carries forward only if its content stamp ≥ the floor. Otherwise the area shows "–" (no data since joining) | §4.4 |
| Minor 9 size edge | Defines the trim when today's touched areas alone exceed the CHECK. `tv-snap-size-merged-worst` uses untouched areas; `tv-snap-size-all-touched` is added | §4.4 |
| Minor 10 `other` | States that the invariant holds only because the test forbids `other`. The client (`other`) and SQL (`ear`) fallbacks can differ for a lesson shipped without a migration; CI catches it | §4.2 |
| Minor 11 migration mechanics | *(corrected in v7, R1)*: the 3-argument `snapshot_put` is a new overload, so no DROP is needed, and the 2-argument form is replaced in place as the legacy push. The 5-argument `week_measure` is a new overload: create it, move `class_board` and `quest_view` to it, then drop the 3-argument form | §4.3 |
| Minor 12 attention item 2 | Uses I12's stale-sync rule | §3.1 |
| Minor 13 session start | A row starts at `completed_at − duration_ms`, or at `completed_at` when the duration is unknown | §4.2 |
| Minor 14 old TeacherLoop date | West of UTC the day string parses as the previous day. Added to the release note | §5.4 |
| Minor 15 `cf` | Stored as max(cf(d), cf(d − 1)), so it never falls after pass-log eviction | §4.4 |
| Minor 16 DF Appendix A | Listed in §8 as amended | §8 |
| Minor 17 `ends_at` | The end of the stored week in `week_tz`, so old clients' countdowns match | §4.3 |
| Minor 18 citation | A++ is at SettingsScreen.tsx:790 | §3.2 |
| **Progress model** | The old rank wording becomes **Levels** everywhere:<br>• header and column chips;<br>• Z1 "What moved", where Time and Ear no longer get their own wording;<br>• Z3 › Levels;<br>• G3, the gates, the copy, I10 (Level 2+), C4;<br>• the TC amendment.<br>`course_levels` is a dependency on SPEC-PROGRESS-MODEL (the meaning changes there). `axes` carries the model's per-area levels | throughout |

### 0.3 What changed from v4 (round 4)

| Issue | Change |
|---|---|
| R1 | **Live:** the CHECK `toneturn_lesson_results_lesson_id_check` is `^[a-z0-9]+(-[a-z0-9]+)*$`, so every `log:*` row is refused on every sync (`syncProgress` skips refused rows one by one). There are 0 `log:%` rows live.<br>**Change:** phase 0 widens the CHECK to `^(log:)?[a-z0-9]+(-[a-z0-9]+)*$` (≤ 40 characters). §4.3 lists the 9 live readers of `lesson_results` and what each must do with `log:` rows.<br>**Backlog:** the next sync uploads each device's refused rows once, with `created_at` = now. Pre-cutoff rows stay out of every reader by the cutoff floor. On the student's other devices, `rebuildProgress` now also gets post-cutoff log rows, so XP from the practice log matches across devices.<br>**Minutes:** `logMinutes` reads `durationMs`, falling back to `total` (clamped to 50 on the server). |
| R2 | **Board weeks and goals:** a row counts only if `created_at` ≤ the week's end + 1 day.<br>**Every other teacher reader:** accepts `completed_at` ∈ [`created_at` − 90 d, the live `not_in_future` + 5 min], floored by day.<br>**Upload timing:** results upload 15 s (debounced) after every `recordCompletion`, and on `pagehide`. Today only `runSync` at load and after a recap upload them.<br>**I12:** "not started" fires only when the student's devices synced within the last 24 h. Otherwise it reads "not seen yet (last sync {day})". |
| R3 | **(a)** A repertoire row recorded after a drill run (`repResult(…, xpCounted = true)` from a repertoire item) gets `durationMs` = the tail only. The run's takes are already booked as technique, so they count once. The test `tv-duration-buckets-match` checks every ms of every row's `duration_ms`, including an `xp-carry` row (no booking, no `durationMs`).<br>**(b)** The per-kind path needs every `dev` entry at `kv = 2` **and** no `legacyMin`. Otherwise the day-total path runs, and its mixed-device undercount is accepted for one release.<br>**Also:** the ledger table gains `other`, `games` and `self` rows. The explicit `ear` set names `placement`, `review`, `weekly-puzzle` and `runs-workshop`. `rep:*` is removed (code uses `rep-`). |
| R4 | `class_vocal` gets `can_read` plus the join floor. Every digest set is floored by `join_floor(teacher, student)`, `mastered` included. `enroll_on_class_delete` resets `share_history`. `can_read2(p_teacher, p_student)` is internal, and `can_read(p_student)` = `can_read2(auth.uid(), …)`. `digest_links.user_id` becomes `student`, with `teacher` added and unique on (teacher, student). The 0-argument `link_create` is dropped. `class_comment` needs `can_read`. The `done` count is floored. Cached former students are dropped from teacher devices. Floor precedence, the join-day hours and the class-move loss are stated |
| R5 | **Stamps:**<br>• area unit: max over its items of `ItemState.last`;<br>• global unit: max over all items;<br>• profile unit: max of the newest Ear-rating result, the newest `rotationStats[*].last` and the newest lick-book use.<br>Local changes count, so the device that practised has the newer stamp.<br>**Re-push:** `dev` is recomputed from the ledger with a new `seq`; area, global and profile units stay as stored.<br>**Recorder:** flushes on `pagehide`.<br>**Fallbacks:** `mix` uses the latest row ≤ d − 7 within 14 days, else null. Carry-forward looks back ≤ 60 days and uses only the carried unit |
| R6 | `toneturn_classes.week_tz` and `week_start` are set by the teacher's client through `toneturn_class_set_week`. The board and goals read them for every caller. `class_board(p_class)` keeps its 1-argument signature, so old clients keep working. Unset, they default to UTC and Monday (today's behaviour) |
| R7 | I4: term horizon 12 weeks, 3 consecutive weeks (same cell, same sign). Spread guard: no I4 in a band with pooled within-(key, day) ♩ SD < 3, or β SE > 0.25 ms/♩. Null scenarios A–E. Target ≤ 1 % of students per term. Power stated: +40 ms ≈ 21 % per 3-week window and ≈ 74 % within a term; +25 ms ≈ 2 % per window (v6 drops the SE condition, round 5 R4) |
| R8 | **Day push:** budget ≈ 8 KB text (≈ 13 KB stored at 1.60). An area touched today is never dropped; the 16 KB CHECK is the hard limit.<br>**Item rows:** 1.97 per push and 2.13–2.38 merged, so 10 KB of text is ≈ 20–24 KB stored.<br>**Coalescing:** ≤ 1 put per row per 30 s, plus `pagehide`.<br>**Caps:** `put` 600 per function per user per UTC day, day and item counted separately. `put_many`: 256 KB of request text, 4 calls per function per (user, device, UTC day) |
| §2.9 | `class_detail` returns `created_at` as `'YYYY-MM-DD'`, so old TeacherLoop sorts and parses. `toneturn_item_days` is created empty in phase 0 and used from phase 2 |
| Minor 1–14 | **Citations and kinds:** citations by symbol on 0.150.1; `rep:*` removed; the non-catalogue ids are listed for the kind test; the SQL `ear` fallback (minor 10).<br>**Friend and league fields:** league named by its source; `week_xp` = the friend list's calendar week in the teacher's zone; `joined_at` as a date; the Ear level per area is not the excluded rating; `photo_held` and `avatar_photo`.<br>**Floors and leaving:** the `done` floor; cached former students dropped; floor precedence; the class median uses the membership floor without `share_history`.<br>**Other:** licks get course `lick`; `barHW` sits in the `axes` gate; `not_in_future` is cited; `ackSeq` is stored with `devId`; `mastered` ids are mapped to names on the client; cross-midnight travel skew is stated; `teacherSeesSeen` can only be lowered by a stale device (the safe direction) |

### 0.4 Choices made in this version

- **Level-test session ids (main session, 2026-11-30; binding on TV and BADGES).** See the rule in §4.2: one builder, one strict parser, the completion flag carried by `onTestEnd`, the Ear test always `ear`, voice from `drillStart`, legacy rows counted as complete, and an abandoned test (≥ 1 take) recorded but never counted as tested.

- **R1, owner-decided (2026-11-29).** The teacher is an explicit exception to PM's `canSeeActivity`: they always see XP, streak and league, even when the student does not share activity with friends. `course_levels` follows the same exception for the teacher. Reasons:
  - the teacher already sees more detailed practice data (minutes, topics, tempo);
  - the student is told exactly what the teacher sees when joining the class (§4.1).

- **Board week (S8).** The board's week is the teacher's dates. Each student's rows go into those dates by the student's own zone, so the dates always match. A remote student's date can end some hours after the teacher's week ends in absolute time. That is accepted and labelled ("week of Sun 22.11").
- **Week start.** The board and goals follow the class's stored `week_start`, which the teacher's client sets from its own `weekStart` (DA §11.2: Sunday for he / IL). Friend quests keep their stored UTC Monday week. Each is labelled.
- **Parent links.** The teacher creates them, one per (teacher, student). The student lists and revokes them. There are 0 live links.
- **I4 deferred (coordinator, 2026-11-29).** The automatic key-timing card is out of the build until real class data can validate a rule (Appendix A). The 0.0 % null rates of v8 held only under the author's slot definition of the session position, which the app cannot observe.


### 0.5 Accepted because there are no users (v13 simplification)

| Accepted | Instead of |
|---|---|
| An old-build tab that misses the reload broadcast and writes later **loses those writes** | an old-tab import with watermarks |
| The `history` trim keeps every unconfirmed row, up to **500 unconfirmed rows** (§4.2). A device past that (signed out or offline for 500 rows) drops its oldest unconfirmed rows, and their XP, at the next rebuild; a refused row is trimmed normally once refused. At an epoch bump `replaceProgress` rebuilds from local rows only, so a signed-out device can also lose a `testsDone` entry set by an already-trimmed uploaded row, until its next `mergeSynced` | an unbounded local row store |
| Migration 20261220000000 lets `log:` and `tech:` rows reach the server **before** phase 0's kind-based readers ship: until then the server streak and `week_xp` count `log:` rows (the owner is the only user) | holding the CHECK until phase 0 |
| The unload-path ledger write is unlocked; a same-instant two-tab race there can lose a lap | an async locked write that may never run on a closing page |
| Everyone starts unconsented at release; teachers see a "waiting to confirm" state until each student presses OK | a per-leaf "since hash" transition for students who consented to older text |
| Each epoch bump re-asks for consent (`teacherSeesSeen` is not kept) | keeping consent across bumps |
| After a 3 000-event trim, a re-added rating event can count in both `ratingBase` and the list (the internal Elo only) | an id-aware trim |
| An abandoned test's row (session id `test-<course>-a-<ts>`) is a level-test event the teacher sees; it never counts as tested | dropping incomplete tests |
| A **crashed or reloaded** drill run writes no row: its take XP stays in `openTakeXp` on that device (counted once there, never seen by other devices or the teacher). Every **in-app** exit writes its row through `endRun()` (§4.2.1) | run recovery (BADGES step 10, dropped 2026-11-30) |
| An **OS / browser Back** from a workout's licks or `drills` step ends the run through `endRun()`: its row is written, no block is credited, and `endRun()` clears `workoutPending` for a run opened by `runCurrent`, so no later result inherits the block | crediting the block on an abandon |
| A **reload or close during a run** (on its take screen or on a tool it allows) loses the run's pending row, like a crash: `activeRun` is not persisted | persisting the run |
| A lesson, game, vocal or checkpoint step (or a topic / vocal / chart piece session) left without its result stays in `pendingResult` until its reader notes a result or the next step / piece start replaces it (HEAD's behaviour, which keeps resume through Home's continue card); `notePathResult` gets the detached step and keeps its own guard, and makes no reads while `activeRun` is set, so a stale pending step is never credited from a Vocal sung on a Drills › Voice detour (a path vocal step left pending is credited from its path node; `submitAssign`, :2876, reading the Vocal row stays HEAD behaviour, outside the run model); a stale chart / session `repOpen` scores nothing (Charts and `noteRepSession` check the piece / topic). A **licks or transcription step** left mid-way is reopened from its **path node**, not from the continue card: its `measuredStep` ends with the run | ending pending results on route changes |
| `toneturn_due_reminders` keeps the **server streak** for its gate and push text, so a weekly-target learner can get a "streak at risk" push on a rest day | a reminder reader of the reported streak |
| Device-only streak days (`daily`, `g:`, local `stats.days` marks) can make two devices' streaks differ; social readers show the highest live one (§4.2) | syncing those marks |
| A reloaded or closed **level test writes no row**, and the test is offered again | `toneturn.testRun` recovery (dropped 2026-11-30) |
| The server **refuses** a row over `total ≤ 50` or `xp ≤ 20 × total` (CHECKs); the clamp is the client's `rowCounts`. Every `xpCounted` writer (`techResult`, the repertoire branch, `endRun`) whose session XP `A` exceeds its row's cap `C` (reachable with Encore's completion bonus, and with a repertoire drill row's cap of 200) writes the excess as **companion rows**: lesson `xp-carry` (`reward` kind, in `XP_ONLY_IDS`), session `xpc-<main sessionId>-<i>`, `total = ceil(part / 20)`, `first_try` 0, no `items` and no `durationMs`, the main row's `course` and `completedAt`, `xpCounted: true`; one row per 1 000 XP of excess. So this device, other devices and the league all show `A`. The SQL reward set with `xp-carry` (the four server readers and `toneturn_result_kind`) is migrated **before** the client release that writes companion rows. `unit-mastered` is XP-only and keeps its own rule: `total = max(n, ceil(xp / 20))`, never over the cap, no companion | an over-cap row, or XP that differs between devices |
| Cached old teacher clients show "–" ratings, "0 min" submissions and the previous day west of UTC, for one release | compatibility shims |

---

## 1. Audit of today's teacher view

The whole teacher view is one scrolling card per class: `TeacherCard`, Classes.tsx:222–343.

### 1.1 What works (keep and move)

| Piece | Where |
|---|---|
| Enrolment row: lesson day, paused, private note | Classes.tsx:363–417; `setStudent` teacher.ts:164 |
| Grading inbox with the teacher's override of the automatic mark | TeacherLoop.tsx:389–471; `assignState` teacher.ts:215 |
| Phrase rows: a 12-key strip, best ♩ | TeacherLoop.tsx:437–466 |
| Daily snapshots synced for the teacher | cloud/snapshots.ts; `toneturn_class_snapshots` 20261208:31 |
| The hidden per-student drill-down | ClassCharts.tsx:75–101 |
| Chart kit | OverTimeCharts.tsx (`PracticeCalendar` :350, `HeatGrid` :166, `RadarWithChange` :288, `BandChart` :204, `DotStrip` :258); ProgressOverTime.tsx (`SmallLine` :68, `StackCols` :116); ExtraCharts.tsx |
| Stuck at the limit | snapshot.ts `stuckItems` |
| The per-key measure | keyIndex.ts `measure` :106, `itemCleanTakes` :139, `keyLine` :148 |
| Per-section ranks and their bars (to become the per-area Levels of SPEC-PROGRESS-MODEL) | engine/sectionRank.ts `sectionRanks`; AreaProgress.tsx `rankName` |

### 1.2 Data bugs (verified live)

| # | Bug | Evidence | Fix |
|---|---|---|---|
| D1 | Only today's snapshot is pushed | storage/snapshots.ts:108 | A history push from max(cutoff day, today − 90). The floor applies on read (§4.4) |
| D2 | 0 / 0 / 0 / 65 means: before the fresh start, then before joining. The 65 includes 5.2 min from 11-24, before the join | live: join 11-26 16:41 UTC. Per day: 11-24 5.2, 11-26 4.7, 11-27 54.9, 11-28 0.3. One result before the cutoff (11-19) | D8: no cell before joining. The P1 floor |
| D3 | Pushed days hold device-local minutes | storage/snapshots.ts:103–104 | §4.2 / §4.4 |
| D4 | Board minutes = answered items ÷ 3 | live `week_measure` (20261219:10–19); 59 = floor(177 / 3) | `measured_minutes` |
| D5 | The board week is a UTC Monday, but its days use the student's zone. For Asia/Jerusalem, Monday 00:00–02:00 local (03:00 in summer) falls into the previous week | 20261216:390, :415 | §4.3 |
| D6 | Class-map minutes are submission minutes | live `class_detail`; the label at TeacherLoop.tsx:49/60 | Remove the class map; drop `class_detail.minutes` |
| D7 | The skills table is Ear-only | 20261216:351, redefined at 20261219:87 | Replace with levels and detail |
| D8 | Missing data renders as 0 | TeacherProgress.tsx:34, :107–108; burnup.ts:97 | "–" for no data; no cell before joining |
| D9 | False "few days" alerts | burnup.ts:89–104 | Count practice days (§4.2) |
| D10 | Technique durations before 0.147.0 are 3–10 s; the table is insert-only | live median 4.0 s | Rows under 5 s: unknown (§4.2) |
| D11 | Reward rows carry durations and count as practice. `momentum-bonus` is excluded, but `unit-mastered` and `improv-vocab` (their `recordCompletion` calls in App.tsx) are not in `XP_ONLY_IDS` (engine/xpOnly.ts). `bookResult` books them as lessons | live: `momentum-bonus` rows with 999 / 1203 ms | §4.2 student-side fix |
| D13 | The device ledger counts self-reported (`offapp`) and tool time in snapshot minutes, and `practised` is any time > 0 | `bookResult` books `log:` as `offapp`; `minuteArea` maps unknown kinds to `other`, and `minutesOf` sums every bucket; `daySnapshot` sets `practised = total > 0`. The streak excludes both (`measuredMsOn`; `STREAK_MIN_MS` = 5 min, practiceTime.ts:25) | §4.2 N1 filter |
| D14 | The ledger books improvisation and repertoire results as `lesson` (Ear) | `bookResult` books every non-log, non-`xpCounted` lap as `lesson` / `vocal`. Affected: `improv-*` rows (the per-take `recordCompletion` in App.tsx), repertoire results (`repResult`); the `xpCounted` ones take a `technique` tail | §4.2 N2 ledger kinds |
| D15 | `log:*` rows never reach the server: the live `lesson_id` CHECK refuses the colon (R1; **fixed live 2026-11-30**, migration 20261220000000, which also admits `tech:`) | live: `^[a-z0-9]+(-[a-z0-9]+)*$`; 0 `log:%` rows; `syncProgress` skips refused rows | §4.3 widened CHECK |
| D16 | Most results upload only at the next cold start or after a recap (`runSync`) | live: 1 of 42 rows arrived 5.2 days late | §4.2 prompt upload |
| D12 | **Game runs that earn XP write a result row** (`applyGameRun`: lesson `game-<key>`, session `game:<runId>`, no `durationMs`, `first_try` 0). It goes through `applyResult` directly, not `recordCompletion`, so `bookResult` never sees it; game time is booked by `bookGameRun` under ledger `game`. Most improvisation writes only per-take `improv-*` rows plus the XP row `improv-vocab` | code; live: 0 `game-%` rows (no game played since the cutoff) | `games` kind; minutes from `dev`; practice days from `dev.practised` (§4.2) |

### 1.3 Live privacy gaps (all closed in phase 0)

| # | Gap | Evidence |
|---|---|---|
| P1 | `class_snapshots` returns pre-join days | no floor (20261208:31–40, live). Live: 11-24 and 11-25 are visible |
| P2 | The disclosure is false ("nothing else") | strings.ts:892 / :1826 |
| P3 | `class_detail` returns submissions from students who left | no membership filter |
| P4 | Exact times: `last_active` and submission `created_at` | `my_classes`; TeacherLoop.tsx:418 |
| P5 | The parent digest is anonymous (`anon=X`, live) and shows XP, streak, submission minutes and the last 3 comments of **every** teacher. The link never expires. The token is hashed (`token_hash`, live; 20261219:22–46). Live links: 0 | `toneturn_digest` (20261219:50); TC §4.7 |
| P6 | Raw snapshot `data` would carry device ids once `dev` ships | `class_snapshots` returns `s.data` |
| P7 | Several definer functions run with `search_path=public` | live `proconfig`: `class_median`, `class_median_on`, `class_set_median`, `class_snapshots`, `snapshot_put`, `drill_items_get`, `drill_items_put` |
| P8 | A teacher can set a student who left back to `active` | live `toneturn_teacher_set_student` writes `status = p_status` for 'active' / 'paused' without checking the current status |
| P9 | The class median reads every classmate's rows from 400 days back, pre-join included | live `toneturn_class_median` |

### 1.4 Violations of rules and specs

| # | Issue | Where |
|---|---|---|
| V1 | Roster shows the Ear rating ("1109?") and "lessons 2", both named exceptions to the friend floor and removed. XP 7d and streak move to the public-profile line (effort only), and the level column shows course levels from SPEC-PROGRESS-MODEL (phases 0–1) | Classes.tsx:258–277 |
| V3 | "+0 closed" | TeacherProgress.tsx:81 |
| V4 | "0 min", "—", and "85 %" with no unit | TeacherLoop.tsx:418 |
| V5 | One row per submission | teacher.ts:199 |
| V6 | Red-to-green heatmap | TeacherLoop.tsx:508 |
| V7 | A "behind" tag built from XP. It becomes "No practice for N days", from practice days | TeacherLoop.tsx:531–536 |
| V9 | "Since the last lesson" ignores the lesson day | SinceLesson.tsx:16 |
| V10 | The per-student view is hidden | ClassCharts.tsx:75 |
| V11 | One long page | Classes.tsx:232–341 |

---

## 2. Research summary

Method: web research on 2026-11-29. Product facts come from vendor pages and app listings. Findings come from abstracts. † marks an abstract-level number: kept out of user-facing copy.

### 2.1 Products

| Product | What the teacher sees about practice at home | Borrow |
|---|---|---|
| SmartMusic | Auto-assessment beside the take, which the teacher can override. Assigned and exploration practice shown separately ([makemusic](https://makemusic.com/?p=40280), [help](https://help.makemusic.com/hc/en-us/articles/360026372113)). Auto-grading covers notes and rhythm only ([SBO](https://sbomagazine.com/?p=6517)) | The assigned / own split; override while listening |
| Sight Reading Factory | Strictness setting per assignment ([SRF](https://sightreadingfactory.com/focus/assignmentsForEducators)) | Strictness (we have it) |
| MusicFirst | Portfolio of takes; export ([MusicFirst](https://www.musicfirst.com/software/practicefirst)) | Portfolio; export |
| Tonara (shut down 2023) | Practice minutes and completion. Teachers disliked forced minutes ([Viss](https://www.leilaviss.com/blog/transition-from-tonara-to-practice-space)) | Never force minutes |
| Practice Space | Comments on student videos ([App Store](https://apps.apple.com/us/app/-/id1477106977)) | Comment on a take |
| My Music Staff | "Hours since the last lesson" ([MMS](https://www.mymusicstaff.com/?p=64549)) | "Since the last lesson" |
| Piano Marvel | Sight-reading score history ([Piano Marvel](https://pianomarvel.com/schools)) | A level shown as a trend |
| Collabra, AWSOM | Time-stamped comments; "when to step in" ([TopMusic](https://topmusic.co/product-review-collabra-music-finally-a-way-to-track-students-practice/), [AWSOM](https://apps.apple.com/app/id6756286014)) | Pinned notes; an attention queue |
| Yousician | Teacher program ended ([Yousician](https://yousician.com/schools)) | — |
| Duolingo for Schools | Weekly summary, shareable with parents ([blog](https://blog.duolingo.com/duolingo-schools-equitable-learning/)) | Weekly digest |
| Khan Academy | Named mastery levels ([KA](https://support.khanacademy.org/hc/en-us/articles/360031129891)) | Named ranks, not percentages |
| Google Classroom | Tries per item; concepts to reteach ([Google](https://blog.google/outreach-initiatives/education/introducing-practice-sets)) | Tries to reach clean |

Gap: no product found reports *how* a student practised. F2 fills it.

### 2.2 Learning analytics

| # | Finding | Source | Rule here |
|---|---|---|---|
| B1 | Few dashboards reach impact | [Verbert 2013](https://lirias.kuleuven.be/bitstream/123456789/396821/1/American%20Behavioral%20Scientist-2013-Verbert-0002764213479363.pdf) | One action per insight |
| B2 | Tie data to goals | [Jivet 2017](https://research.ou.nl/en/publications/awareness-is-not-enough-pitfalls-of-learning-analytics-dashboards/) | Target beside each measure |
| B3 | Peer comparison can harm | Jivet 2017 | Compare the student with their own past |
| B4 | Prompts skew to middle and high achievers | [Molenaar & Knoop-van Campen](https://docs.edtechhub.org/lib/PU4U6A3D) | Attention queue |
| B5 | Real-time teacher analytics helped† | [Holstein 2018](https://scale.stanford.edu/ai/repository/student-learning-benefits-mixed-reality-teacher-awareness-tool-ai-enhanced-classrooms) | Few status words |
| B6 | Data changed lesson plans | [Xhakaj](https://ceur-ws.org/Vol-1738/IWTA_2016_paper4.pdf) | A lesson-prep page |
| B7 | Few usability tests | [Schwendimann 2017](https://infoscience.epfl.ch/record/220672) | Track whether insights get acted on |

### 2.3 Music practice

| # | Finding | Source | Rule here |
|---|---|---|---|
| C1 | How students practise predicts retention better than how much | [Duke et al. 2009](https://cml.music.utexas.edu/online-resources/intelligent-music-practice) | Lead with clean takes and tempo |
| C2 | Slowing down and chunking help | [Miksza 2011](https://journals.sagepub.com/doi/full/10.1177/0305735610361996) | F2 |
| C3 | Self-reported practice time is inflated† | [poster](https://voicefoundation.org/wp-content/uploads/2020/05/TVF20-Poster.pdf) | Show it apart |
| C4 | Strategy use rises with level | [Hallam](https://discovery-pp.ucl.ac.uk/id/eprint/1507372/1/Hallam2001development7.pdf) | Strategy insights only from Level 2 |
| C5 | Deliberate practice is teacher-designed | [PMC](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6731745/) | F4 |
| C6 | Parents want concrete things to do | [BJME](https://www.cambridge.org/core/journals/british-journal-of-music-education/article/abs/role-of-the-parent-during-a-wholeclass-beginner-instrumental-programme-an-investigation-into-the-attitudes-of-pupils-and-their-parents-towards-parental-support-in-relation-to-different-models-of-practising/E0A6800AAC446E9FA8FE5ABCC1F9AC31) | F6 |
| C7 | Better strategies, faster progress | [MacArthur 2023](https://researchonline.jcu.edu.au/81188/1/macarthur%2Cdavidson%26krause2023.pdf) | I10 |

---

## 3. Information architecture

The teacher view has four routes inside Community → Class. Each one restores after Back or a reload.

| Route | Purpose |
|---|---|
| `class/today` | Overview and attention queue (§3.1) |
| `class/student/:id` | Student page, with three zoom levels (§3.2) |
| `class/review` | "To review", grouped by student (§3.4) |
| `class/settings/:class` | Code, kind, median switch, board, weekly plans, assign form, delete |

**Zones.**
- The **teacher's zone and `weekStart`** set `lessonDow`, "today's lessons" and the board week.
- The **student's zone** (`profiles.tz`, set by the last device to sign in, cloud/social.ts:42) sets practice days. Travel can split a day. That is accepted until DA's `dayZone` lands.
- Every window is labelled with its dates: "since Tue 24.11" / "מאז שלישי 24.11", "week of Sun 22.11" / "שבוע 22.11".

### 3.1 Class overview

**Window.** Since the last lesson date: the teacher's lesson day, read on the same calendar date of the student's days. Without a lesson day, the last 7 days. A chip switches to 4 weeks.

**Row:**
- name;
- the **level column**:
  - phases 0–1: one **course-level** chip per course the student plays, e.g. "Keys · Level 2 · Ear · First steps" (`levelLabel`). The value is the PM course level (the highest level that a strict majority of the course's areas reached), read from `course_levels` **v2** `.l` (PM §2.10, §10.2). For the teacher it is shown whatever `shareStats` says (owner R1). `.l` is optional: when it is absent, the chip shows "First steps" if `.a` has any area, else there is no chip (as PM §6.13's friend card). Any non-v2 value (a pp–ff mark, a bare string, a number where an `AreaRec` belongs) hides the chip; the retired marks are never shown;
  - from phase 2: the student's two most advanced **per-area Levels** from `axes` ("Technique Level 3 · Harmony Level 2"), each with the model's hint (e.g. "≈ ABRSM 5") in the tooltip and the table fallback;
- status word;
- a 14-day strip ("–" for no data, no cell before joining);
- one line;
- at most one flag.

XP, streak and league never appear on the overview.

**Status words.** The first rule that matches wins.

| Id | en / he | Rule |
|---|---|---|
| `paused` | Paused / בהפסקה | enrolment `paused` |
| `new` | Joined recently / הצטרפות חדשה | current membership < 7 days |
| `noPractice` | No practice for N days / N ימים בלי אימון | no practice day (§4.2) for ≥ 4 days |
| `stuck` | Stuck on {item} / עצירה ב־{item} | ≥ 1 stuck item (local days) and none climbing |
| `climbing` | Climbing / בעלייה | ≥ 1 item whose confirmed tempo rose ≥ 5 %, or ≥ 1 item closed |
| `practising` | Practising / מתאמנים | otherwise |

**Attention order (Q9).**
1. Submission waiting.
2. Due within 1 day and not started, under I12's stale-sync rule: a student whose devices have not synced within 24 h is not ranked here ("not seen yet").
3. No practice.
4. Stuck.
5. The rest: today's lessons first, then by lesson day.
6. Paused, last.

So students who have not practised, or who are stuck, always come above students who are simply practising. A waiting submission comes first because it is a direct request.

**Groups only:** class goal, "One assignment across the class", "Areas of the class". Studios show rows only.

**Wide screen:** list on the left, page on the right.

### 3.2 Student page

**Header** (fixed, at most 3 lines):

| Line | Content | No-zero rule |
|---|---|---|
| 1 | Name · status word | — |
| 2 | **Levels** (SPEC-PROGRESS-MODEL).<br>• Phases 0–1: the course-level chips (§3.1).<br>• Phase 2+: one chip per area of the active course from `axes` (`AreaRec`, A-TV-1): "First steps" or "Level N" from `l`, the bar drawn at **min(`i`, 0.92)** (never full below the top), "Placed: Level N" when `p` > `l`, and the small hint ("≈ ABRSM 5") with the tooltip "A rough guide, not a grade or exam result". **The Ear hint** shows only when PM's `levelHint()` returns one (PM v4 §2.4: an [S] syllabus basis and the reliability gate). "Provisional" (`v`) shows only in the expanded row (Z3 › Levels).<br>• Wraps to 2 lines at most. "+n" opens Z3 › Levels (phase 2+) | An area not started is left out |
| 3 | **Public-profile line** (effort only, PM §4.4), in small secondary text, e.g. "This week 240 XP · ♭7 league · 12-day streak".<br>• XP and streak are friend fields; "this week" is the friend list's calendar week in the teacher's zone.<br>• League is the student's `toneturn_leagues` row for the **current UTC week only**, omitted if there is none, with its own tier name, Root … 13 (`leagueTiers`).<br>• There is never an XP "Level N" | Any clause at 0 is dropped. If every clause is 0, the line is hidden |

**Zoom control:** Week · Calendar · Detail.

**One screen per zoom.** Each zoom fits 390 × 844 in Hebrew at text size 1.3 (A++, SettingsScreen.tsx:790), with the catalogue's longest names. Tests: `tv-one-screen-390-z1/z2/z3`.

**Overflow:**
- a one-line block ellipsizes, and a tap opens its sheet;
- the Z1 sentence may take 2 lines;
- if Z1 still overflows, Balance drops first, then Last lesson;
- "Why?" always opens a sheet.

#### Z1. Week

| Block | Cap | Content | No-zero rule |
|---|---|---|---|
| Sentence | 2 lines | "5 practice days · 62 measured min · 3 of 4 assignments passed" | Clauses at 0 are dropped:<br>• "4 assignments open";<br>• "5 practice days · time not measured";<br>• with no days: "No practice since {day}" / "אין אימון מאז {day}", or "No practice since joining" / "אין אימון מאז ההצטרפות" when the last day is before the floor |
| Insights | 2 | §3.3 | — |
| Assignments | 2 | State, "♩84 / 96", a 12-key strip, "+n more" | — |
| What moved | 1 line | **Phase 2+:** "Moved up": the areas whose `AreaRec.u` (last level-up day) falls in the window (A-TV-1), e.g. "Moved up: Technique → Level 3 · Melody → Level 1". Area names come from `AxisName`, so they are English in he too. Every area, Time and Ear included, uses PM's one scale.<br>**Phases 0–1:** "Moved up: Keys → Level 2" when `course_levels[c].u` falls in the window, else "3 items closed" | Omitted when nothing moved |
| Balance | 1 line | Before DA: "Mostly Technique (78 %)" at ≥ 70 %. After DA: DA §9.7's comparison of **wall minutes against the plan records** (not the §9.2 ledger) | Omitted below the threshold |
| Last lesson | 1 line | The note's first line | Omitted without a note |
| Action | 1 | New lesson | — |

#### Z2. Calendar

**Heatmap:**
- 12 weeks × 7 days;
- each day has a state: `data`, `none` or `before`;
- the lesson day is ringed;
- a legend explains the marks.

**Day sheet** (its own scroll frame):
- **Sessions:** at most 4, then "+n more". Each shows part of day, kind, measured minutes or "time not measured", clean takes and item chips.
- **Level test:** a level-test or placement result appears as a **level-test event** ("Level test · Keys" / "מבחן רמה · Keys"). It has no minutes and never counts as practice.
- **Other measured practice:** "Other measured practice: N min" / "אימון מדוד נוסף: N דק׳", for device-measured minutes in kinds without a result session (games, most improvisation; D12).
- **Self-reported:** "Self-reported: N min", shown apart.

**Rhythm line:** "Practised on 9 of the last 14 days".
- "· longest gap N days" is added only when N ≥ 1.
- "· most practice the day before the lesson" is added only when that holds for ≥ 50 % over ≥ 2 cycles.
- With 0 practice days, the line falls back to "No practice since {day}". If the last practice day is before the floor (so it is null): "No practice since joining" / "אין אימון מאז ההצטרפות".

#### Z3. Detail

Grouping chip:
- **Key** (the default for keys, guitar and bass);
- **Area**;
- **Assignment**;
- **Levels** (phase 2+). The radar of per-area Levels (0–8) sits on top; below it, in a frame, the area list, each name with its translated definition always visible plus its Level and hint.

Key, Area and Assignment show a 12-key overview strip (fill + glyph, an `aria-label` per strip), then the exercise list in its own frame.

| Field | Content | Source |
|---|---|---|
| Name | "Scales in thirds · E major" | catalog |
| State | `keyLine` wording | item counters (§4.4) |
| Tempo | "confirmed ♩80 · best that day ♩88 / target 96" | `itemDay` |
| Trend | Confirmed ♩ per practice day (≤ 10 points), target dashed, ceiling as a band | `itemDay` |
| Slips (phase 4) | "Contrary motion for parallel ×3", live cases only | counters |
| Fingering (phase 4) | "Fingering, probably: thumb under" | counters |
| Hands | Clean takes R / L / together | counters |
| Game bests | Melody / rhythm best (friend fields), under Area › Games | `my_classes` / `teacher_student` |

A past day's target and status read "as of that day" / "נכון לאותו יום".

### 3.3 Insights

**Engine:** `engine/teacherInsights.ts`, pure.

**Never inputs:** XP, streak and league. Test `tv-xp-profile-line-only`: changing them changes no insight, status, order or flag.

**Definitions:**

| Term | Definition |
|---|---|
| Practice day | §4.2 |
| Confirmed tempo on local day d | The highest ♩ b such that the pass log has ≥ 2 entries at ≥ b on ≥ 2 distinct **local** days up to d. A single warm day never counts, though each counted day is still that day's warm peak. It is computed at push time and stored per day in `itemDay.cf` (max-merged, bounded ≤ 400), so it survives PASS_CAP (60, drillMerge.ts:10) |
| Self-directed take | A take outside a coach-run or key-session plan (`free` counters) |
| Live diagnostic case | A case at the **void stage** (DF §9), or a DF §5.5 **fast-path** case (live at once). Line-stage cases are excluded on purpose: the student already sees their line |

**Display:**
- at most 3 insights per student, 2 in Z1;
- I2 keeps a slot when it qualifies;
- full threshold only;
- "Why?" states the evidence.

| # | Insight (en / he) | Rule | Threshold | Action |
|---|---|---|---|---|
| I1 | Stuck 3 sessions on {item} at ♩{c} / עצירה של 3 אימונים ב־{item} על ♩{c} | `stuckItems` on local days | 3 practice days | Assign the slow-accuracy block at ♩{c} − 10 %, rubato first |
| I2 | Climbing: {item}, confirmed ♩{a}→♩{b} / בעלייה: {item}, ♩{a}→♩{b} מאושר | Confirmed tempo +≥ 5 % in the window | ≥ 2 practice days | Raise the target |
| I3 | Rushes {subdivision} by {n} ms / ממהרים ב{subdivision} ב־{n} מ״ש | model.ts rush / drag (:429, :439) | `confidence` ≥ 0.6, recurs ≥ 2 weeks | Assign `click-subdivide` |
| I5 | {key} is a weak key / {key} חלש יחסית | `weak-key` (:461) | `takeConf` ≥ 0.6 | Assign {key} scales and arpeggios, slowly |
| I6 | Hands together not practised on {family} / שתי ידיים עוד לא תורגלו ב־{family} | ≥ 5 self-directed R/L takes, 0 RL takes, and an RL **stage** open or assigned | ≥ 2 days | Assign the RL stage at −15 % |
| I7a | {d} days, mostly {kind} / {d} ימים, בעיקר {kind} | ≥ 3 practice days; one kind ≥ 70 % of measured minutes | — | Assign 10 min a day of another kind |
| I7b | After DA §9: less {axis} than planned | DA §9.7's wall-minutes-vs-plan comparison beyond −15 % | DA §9.7 | Assign {axis}. **Never "Assign Time / Touch"** (DA v9 note): for those it shows DA v10 §9.7's dose line, **all five states of its table**: n = 2, k = 1: "Time: 1 of 2 doses this week"; **k = n**: "Time: this week's dose is done" (n = 1) / "Time: both doses done this week" (n = 2), never "1 of 1"; none fed: "Time: this week's dose is next" / "this week's doses are next"; 1× in the other axis's week: "Touch: next week's dose"; zoom-out, the week that ended: "Last week, Time: 1 of 2 doses" / "dose done" / "both doses done", and no last-week line when none was fed; **no dose line** below Level 3 or for Touch without MIDI. n is the pace's own quota (DA §3.1). A 0 is never rendered (DA-ZERO-1) |
| I8 | Played {variant} for {asked} ×{n} / נוגן {variant} במקום {asked} ×{n} | Diag counters, live cases only | ≥ 2 on one item | Add "Clarify" to the lesson draft |
| I9 | Fingering, probably: {cell} / כנראה אצבוע: {cell} | A fired T1 / T2 flag (fingerFlags.ts), never a shadow flag | — | Add to the draft |
| I10 | Straight through only on {item} / רק מההתחלה עד הסוף ב־{item} | ≥ 8 self-directed takes, < 80 % clean, and none slow (< 85 % of confirmed, else of target, or rubato) or single-handed | ≥ 2 days; the area is at Level 2+ | Assign the slow block |
| I11 | No practice for {n} days / {n} ימים בלי אימון | No practice day for ≥ 4 days | Not paused, not new | Send reminder (no teacher text) |
| I12 | Due {day}, not started / להגשה ב־{day}, עוד לא נפתח | Due ≤ 1 day; not started; the student's devices synced within 24 h (§4.2). Otherwise the row reads "not seen yet · last sync {day}" and offers no reminder | — | Send reminder |
| I13 | Less reading than planned / פחות קריאה מהתוכנית (or by ear) | Page share = novel page ÷ (novel page + novel ear) over 7 days, against `mixTarget.page ÷ (page + ear)` | Below target by ≥ 0.15, with ≥ 20 novel takes | Assign a sight or by-ear dose |

**"Started" per assignment kind:**
- drill / phrase: ≥ 1 take since `created_at`;
- lesson / topic: a result with that lesson id;
- chart / piece: a repertoire result on the ref;
- focus: never "not started".

**I4 (key timing) is deferred** to Appendix A. There is no I4 card, no I4 input to the attention queue, and no I4 text in "Why?".

**Priority:** I12, I11, I1, I8, I6, I10, I3, I5, I9, I7, I13: 11 ranked insights, plus I2 in a reserved slot (12 in all; I4 is deferred). I2 takes the last slot when it qualifies.

**Suggestions:** up to 3 prefilled assign cards. Nothing is sent without a tap.

**Evaluation:** counters on the teacher's device only. They are informative while the owner is the teacher.

### 3.4 Assignment loop

| Step | Proposed |
|---|---|
| Assign | Prefilled from an insight, a Z3 row or a suggestion; "Add to lesson draft" |
| Progress | Z1 rows |
| Review | `class/review`, grouped by student and then by assignment; earlier takes folded.<br>• "85 % accurate"; minutes only when > 0; day + part of day.<br>• Shows only students the teacher can read (`can_read`) and submissions after the current floor |
| Comment | Text + great / good / again. "Again, slower" offers a reassign at ♩ − 10 % |
| Digest | CN decision 2, counts only |

---

## 4. Privacy and data

### 4.1 What the teacher sees

**Rule.** The teacher sees no less than a friend, plus the measured practice detail behind the disclosure, **plus the effort line (XP, streak, league) and the course levels whatever the student's `shareStats`** (owner R1, 2026-11-29). The teacher is an explicit exception to PM's `canSeeActivity`.
- **Named exceptions:** the lessons count, the Ear rating, exact times (shown as part of day).
- **Privacy settings:** apart from the owner's exception above, the floor honours the student's settings. The photo (`toneturn_privacy(student, 'photo')`) and any other field the student hides from friends are hidden from the teacher too.

**One source: the field table `TEACHER_FIELDS`** (`engine/teacherSees.ts`). Generated from it:
- the disclosure text of each gate and section;
- the SQL seed tables `toneturn_teacher_fields` and `toneturn_teacher_gates`;
- the projection whitelist of `snapshot_project` and of every teacher RPC.

**Columns.**

| Column | Meaning |
|---|---|
| `class` | `student` (needs a phrase and consent), `identity` (the name the student chose: has a phrase, but is **consent-exempt**, so the waiting state can show it), `teacher-own` (data the teacher wrote, ids, structure: listed for parity, exempt from phrases and consent), or `never` |
| `gate` | 0, 2 or 4, or a section: `digest`, `board`, `median` |
| `src` | the stored path: the push gate and the projection read it |
| `out` | the served key: the parity test checks it against the RPC's real output |
| `xf` | optional transform id: `sum-dev` (summed over a row's `dev` entries), `keys` (an object's keys as a list), `fold-minutes` (dev `min` → minutes), `fold-days` (dev `practised` → days), `rate-inscale` (`improv {n, inSet}` → `inScale`), `mix` (from stored `chTakes`), `gt0` (served only when > 0), `part` (time → part of day), `sql` (computed in SQL from rows) |
| `rpc` | `my_classes`, `teacher_student`, `class_detail`, `class_snapshots`, `class_vocal`, `class_board`, `class_median`, `digest`, `digest_snapshots` |
| `phrase` | en and he phrase ids; empty for `teacher-own` |

**Path grammar.** Segments are joined by `.`.
- A segment is a key, `*` (any key), or `[n]` (a tuple index).
- `{a, b}` is shorthand that expands to one row per key.
- `src` and `out` use the same grammar.

**Rows** (`src → out`, with `xf` where one applies; each `{…}` expands to rows):

| Class | Gate | `src` → `out` [xf] | RPC | Phrase (en) |
|---|---|---|---|---|
| student | 0 | `week_xp`, `total_xp`, `streak`, `league` | `my_classes`, `teacher_student.profile` | your XP, streak and league, even if you hide them from friends |
| student | 0 | `course_levels.*.{l, u}` → `my_classes.course_levels.*.{l, u}`; → `teacher_student.levels.*.{l, u}` | `my_classes` (projected), `teacher_student.levels` | your course levels and the day you reached each |
| student | 0 | `course_levels.*.a.*.{l, i, p, v, u}` | `teacher_student.levels`; top two areas' `{l, i}` in `my_classes` | for each area: your level, progress bar, placement, the "provisional" mark and the day you reached the level |
| student | 0 | `best_melody`, `best_rhythm`, `country`, `avatar_icon`, `avatar_color`, `has_photo` | `my_classes`, `teacher_student.profile` | your game bests, country, avatar and photo, as friends see them |
| student | 0 | rows → `days_14`, `minutes_7`, `self_minutes_7`, `last_practice_day` [sql]; → `last_practice_part` [sql, part]; `teacher_student.days.*` | `my_classes`, `teacher_student` | your practice days and minutes (times shown only as part of day; self-reported minutes apart) |
| identity | 0 | `teacher_students.name` → `name` (**consent-exempt only here**: the teacher's own roster and waiting state) | `my_classes`, `class_detail.students`, `class_detail.submissions[*].name`, `teacher_student.enrolment` | the name you chose for this teacher |
| student | 0 | `teacher_students.name` → `name` (follows gate 0) | `class_vocal`, `digest`, `class_board` | the name you chose for this teacher, shown with your singing scores, on the class board and in a parent link |
| student | 0 | `share_history`; `class_members.joined_at` → `joined_at`; `young` [sql: `birth_year is null or toneturn_is_young`] | `class_detail.students`, `teacher_student.enrolment` | the day you joined, whether you share earlier practice, and whether you are in young-player mode |
| student | 0 | rows → `sessions[*].{part, kind, minutes, clean, items}` [sql] (`items` = distinct lesson ids; `test` rows excluded) | `teacher_student` | for each session: when in the day, what kind, how long, which lessons or activities, and how many clean takes |
| student | 0 | `test` rows → `tests[*].{day, course, complete}` [sql; `course` and `complete` from `toneturn_test_of(session_id)` (strict regex); a `test`-kind row whose id does not parse (legacy) is served as `course: null, complete: true`] | `teacher_student` | the day and course of each level test, and whether you finished it, without minutes |
| student | 0 | `class_vocal.{takes, score, intonation, stability, vibrato_evenness, transition_ms, right_notes}` (30 days) | `class_vocal` | your singing scores over the last 30 days: intonation, steadiness, vibrato evenness, note changes and right notes |
| student | 0 | `dev.*.chMinutes` → `chMinutes`; `dev.*.improv` → `improv.inScale` [rate-inscale]; `dev.*.min` → `minutes` [fold-minutes]; `dev.*.practised` → `practised` [fold-days] | `class_snapshots`, `teacher_student.snapshots` | your minutes by ear, page and memory, and how often your improvised notes fit the scale |
| student | 0 | `area.*.{status, tempo, ladder}`; `global.{keys, stuck, channels, channelsBy, chTakes, vocab.played, vocab.closed}`; `global.chTakes` → `mix` [mix] | `class_snapshots`, `teacher_student.snapshots` | progress by area: items closed or near, tempo, keys, stuck items, reading/ear mix, licks played and closed |
| student | 0 | `profile.{vocab.learned, vocab.practice, vocab.language, vocab.encore, improv.cov, improv.map, mixTarget}` | `class_snapshots`, `teacher_student.snapshots` | licks learned and in your own playing, how many Encore phrases you have, your improvisation coverage and map, and your reading/ear target |
| student | 0 | submissions `{score, metrics, comment, mark}` (`class_detail`, `teacher_student.submissions`); `created_at` → `class_detail.submissions.created_at` (a day string) and `teacher_student.submissions.day` [part], `part` [part]; `minutes` [gt0] (`teacher_student.submissions` only); assignment `done` [sql] (`my_classes`) | as listed per leaf | the work you submit (score, minutes, details, teacher comments) and whether you completed each assignment |
| student | 2 | `axes.*.{l, i, p, v, u}`, `barHW.*` | `class_snapshots`, `teacher_student.snapshots` | the same area levels, kept day by day |
| student | 2 | `itemDay.*.[0..3]` → `{b, cf, t, st}`; `itemDay` → `chips` [keys] | `teacher_student.itemDays` | for each exercise and key: best and confirmed tempo, the target and its status that day |
| student | 2 | `dev.*.i.*.[0..7]` → `{n, c, hR, hL, hRL, fn, fc, fslow}` [sum-dev]; `open` | `teacher_student.itemDays` | how many takes and clean takes, which hand played, slow takes, whether you chose the exercise or it came from your plan, and which hands-together stages are open to you |
| student | 4 | `dev.*.d` → `diag` | `teacher_student.itemDays` | common slips (playing a different version than asked) |
| student | 4 | `dev.*.findings` → `findings` | `class_snapshots`, `teacher_student.snapshots` | timing habits (rushing or dragging a subdivision, weaker keys) |
| student | 4 | `dev.*.g` → `fg` | `teacher_student.itemDays` | fingering notes |
| student | digest | `name`; rows → `{days, minutes}` [sql]; `closed` [sql]; comments `{day, comment, mark}` [part] | `digest`, `digest_snapshots` | a parent link from your teacher shows your name, practice days and minutes, the items you closed, and your teacher's last comments |
| student | board | `{minutes, clean, days}` [sql]; `goal.progress` [sql; each member floored at `class_floor` and counted only with gate-0 consent] | `class_board` | in groups with the board on, classmates see your name and your week's minutes, clean takes and practice days, and your share of the class goal, unless you hide yourself; young students never appear to classmates (served keys gain `hidden_me`, structure, and the teacher-only row key `self_hidden`; `tv-disclosure-exact` updated; SOCIAL v2.1 §3.9) |
| student | median | `{tempo, minutes}` inside a median of ≥ 3 [sql] | `class_median` | your tempo and minutes count, without your name, in the class median when your teacher turns it on |
| teacher-own | — | assignment fields (`id`, `kind`, `lesson_id`, `ref`, `note`, `strictness`, `target_bpm`, `due_on`, `created_at`, `updated_at`, `archived_at`, `student_id`); `private_note`; `lesson_dow`, `status` (written by the teacher, `toneturn_teacher_set_student`); submission `id`, `user_id`; `user_id`; class fields (`id`, `name`, `code`, `code_expires_at`, `kind`); board structure (`me`, `hidden`, `teacher`, `kind`, `week`, `ends_at`, `goal`, `goal.metric`, `goal.target`, `rows`); `my_classes` structure (`teaching`, `member_of`, `teacher`) | `class_detail`, `my_classes`, `class_board` | — |
| never | — | `skills` and its inner keys (`placement`, `review`, `correct`, `n`), `rating`, `rating_provisional` (served as null for one release), lessons count, Ear rating, snapshot `level` (Elo), exact times, raw takes, note events, audio (except a submitted take), AI chats, friends list, pre-join data (unless shared), device ids, `seq`, `srvAt`, stamps (`at`, `live`, `v`, `itemDay.*.[4]`), `kv` | — (projected out) | — |

**Consent (one model, client and server; round 12 R4).**
- **Stored value:** `teacherSeesSeen = {[gate]: {hash, at}}`, a per-account synced setting merged by **newest `at` per gate**, on the client and **on the server**: `toneturn_profile_guard` merges `settings.teacherSeesSeen` per gate on every `pushSettings` (round 13 minor 4). A stale device can therefore only withhold data. At an epoch bump the client sends `teacherSeesSeen: null` with a newer `teacherSeesResetAt`. The guard keeps **`teacherSeesResetAt = max(old, new)`** and, on **every** push, drops each `teacherSeesSeen` entry whose `at` is older than it, so a later push from an old-epoch device cannot bring the old consent back. The client's `mergeCloudSettings` applies the same rule. `remoteSettingsForEpoch` already drops `teacherSeesSeen` from older-epoch cloud copies, because it is not in `KEEP_SETTINGS`.
- **The hash:** `hash(gate)` is computed over that gate's rows (`class`, `src`, `out`, `xf`, `rpc`, `gate`) only, not the wording, so a translation fix does not re-ask. **`hash(0)` also covers the `board`, `median` and `digest` section rows** (round 13 R4), because those sections follow gate 0's consent. It is generated into **`toneturn_teacher_gates(gate int, hash text)`**.
- **What flows:** a gate's leaves flow, are pushed by the client and served by the server, **only when `teacherSeesSeen[gate].hash` equals the current hash**. There is no other rule and no `≥` comparison. The board, median and digest sections follow gate 0's consent.
- **Everyone starts unconsented at release** (no users, §0.5). Until a student presses OK on gate 0:
  - the teacher sees only the `teacher-own` fields and the `identity` name (the one stated exception to "no less than a friend"), with "Waiting for {name} to confirm what you can see" / "ממתין ש-{name} יאשר מה אפשר לראות";
  - the student's Class screen shows the card at once.
- **A changed gate:** when a gate's hash changes, that gate's leaves stop flowing and the card shows again.
- **Epoch bumps:** `teacherSeesSeen` is not in `KEEP_SETTINGS`, so every epoch bump re-asks. That is the safe direction.
- **Server:** every teacher RPC and `snapshot_project` take `p_seen jsonb` (read server-side from the student's synced settings, never from the caller) and serve gate g iff `p_seen -> g::text ->> 'hash' = toneturn_teacher_gates.hash` (round 13 minor 5).

**Tests.**
- `tv-gate-per-field`: a leaf whose gate hash does not match is never pushed or served.
- `tv-consent-hash-per-gate`, four cases:
  - a student unconsented at release (the teacher sees only the waiting state);
  - a gate whose rows changed (that gate stops, the others flow);
  - a stale device's `pushSettings` (newest `at` wins, on the server too);
  - **a changed board row**: gate 0 and the board stop, the card shows again, and gates 2 and 4 keep flowing.

  Each case is asserted on the server as well as the client.
- `tv-disclosure-exact`: it enumerates every `out` of every RPC (`my_classes`, `teacher_student.*`, `class_detail`, `class_snapshots`, **`class_vocal`**, **`class_board`**, **`class_median`**, **`digest`**, **`digest_snapshots`**) on a fixture student. It fails if a returned key has no row, or a `student` row's phrase is missing from its gate's or section's text.
- `tv-teacher-fields-sql-parity`: the deployed `toneturn_teacher_fields` and `toneturn_teacher_gates` equal the generated ones.

**Text.** It is generated from the rows in table order. Gate 0 joins its phrases, adds "Not your AI chats or friends list.", then the board, median and digest sections as their own paragraphs. Gate 2 and gate 4 are separate cards. The he text is generated the same way.

**Who.** Every enrolled teacher, with no age exception (R2). F1 waits for consent (Q7).

**Social-spec follow-up (b): closed by SOCIAL v2** (`last_active` is not served to friends, D11; the Ear rating is not served to anyone; the lessons count is dropped from `toneturn_friends`, D1).

### 4.2 Kinds, durations, minutes, practice days, bounds

**Canonical home.** This section is normative, and SPEC-BADGES and SPEC-PROGRESS-MODEL point to it, for: the result kinds (`resultKind` and its SQL twin, the `test` kind, A-PM-3 steps 0, 0b, 5 and 6); `streakDays`; the keep-until-uploaded `history` trim; `testOf` / `toneturn_test_of` / `testSessionId` / `onTestEnd` / `testsDone`; `updateProgress`, `mergeSynced` and `PROGRESS_FIELD_CLASS`; `openTakeXp`; `activeRun` / `pendingResult` / `endRun` / `detachRun` and the `xp-carry` companion rows (§4.2.1); **the session-id grammar** with `testOf`, `stepOf` and `techOf` (§4.2.0); **the writer registry** (row and raw rating-event writers, shared with PM's G8-m); **the writers no other spec owns** (§4.2.2); and the fixture names.

**`streakDays(p)` — the client streak function (read with the dated target below)** (storage/progress.ts, replacing `practiceDays`, progress.ts:1587; content from SPEC-BADGES v9 §1.1). Its own definition, **distinct from the teacher's practice day** below.
- **Its days** (a `Set<day>`):
  - **every row day** except `reward` rows (**owner 2026-12-01**: `countsForStreak(row)` = `resultKind(row) !== 'reward'`; so **games count**, a level test (`test`) counts, and a practice-log entry (`self`, every session `log-*` / `log:*` row) counts, as in Insight Timer; the piece coach's `piece-*` `log:piece` rows count as before). Row days older than the 100-row window arrive through `stats.days`, which holds the day of every applied row **that this rule counts**: `addSessionStats`' `counts` uses **the same rule** (`countsForStreak`; `applyResult` calls it for a `test` row too, with `xp` and `total` zeroed, step 0b), so a test, log or piece-coach day stays a streak day after its row leaves the window (`addSessionStats` in `applyResult`, re-applied by `rebuildProgress`, unioned by `mergeSynced` 3b; capped at 800 days, accepted). There is **no `MEASURED_STREAK_FROM` gate**: its date (2026-11-15) predates `PROGRESS_CUTOFF` (2026-11-24), so it is moot and dropped;
  - **`stats.days`**, including its local marks (take and five-answer marks no row carries);
  - **`daily`** first plays (kept from local, sync.ts:47);
  - **`g:` event days** (memory games; kept from local, sync.ts:40, :53).
  The last three's local parts have no synced carrier, so they count on that device only, for the streak and the badges alike.
- **Input: the dated weekly target** (canonical; DA round 11 and TV round 21, main session; DA v12's amendment points here).
  - **`settings.streakWeeklyLog: { from: <day>, target, at }[]`**, in `portableSettings` (synced). **An entry is appended only when the learner explicitly changes a pace** (DA's pace choice, which sets the target to that pace's sessions a week: **daily → `7`**, written explicitly, never a 0 / unset sentinel; the diary's Daily chip writes `7` too (App.tsx:4728 today writes `undefined`), readers treat unset, 0 and 7 as daily, the chips show 7 as Daily, a target outside the chips' 3–6 (a Custom pace of 1–2 sessions) shows a selected **"Custom · n"** chip state (no clamp; `streakState` handles 1–2), and the diary's "d of n this week" line (PracticeDiary.tsx:308–311) hides on daily; 3× → 5, 1× → 3, Custom → its sessions) **or the weekly target by hand**. Nothing is derived from rows or local data, and it is read only from synced settings.
  - **Effective from its own day**, never from its week. `streakState` takes **`targetOn(day)`** (the target of the latest entry with `from ≤ day`), and `weekCovers(days, d, today, targetOn(d))` (streak.ts:73) judges each missed day `d` by the target in force on `d`. So every earlier week is scored as it was: **a pace change never re-scores history**, in either direction. **The change week** (a week containing an entry's `from`) is judged by **the lowest target in force on any of its days** (DA round 12; daily is `target: 7`, and a legacy unset target reads as 7), so a mid-week pace drop never costs a freeze or the streak, and a mid-week rise asks nothing more of that week. Fixture `tv-streak-change-week-lowest-target`.
  - **One setter.** Every writer of a dated value goes through **`setDated(key, value, course?)`**, which appends the entry (read → merge → write; a global writer with no course, e.g. Settings ±, writes for the **active course only**; another course with no entry and no `pace[course].minutes` then falls back to the live `dailyMinutes`, an accepted edge since DA v14 migrates every course into `pace[course]`): DA's pace choice; `dailyMinutes` from onboarding (**Intake.tsx:320**), Settings ± (SettingsScreen.tsx:78, :84), `raiseGoal` (App.tsx:3122), `onDailyGoal` (:4506) and :3301; the diary's `streakWeekly` chips (:4728); the week start. A static guard, `tv-dated-setters-only`, fails on any other writer of these keys.
  - **Seeding:** the first append also writes `{ from: '0000-01-01', at: '0000-01-01T00:00:00Z', target: <the previous streakWeekly, or the default `7` (every day)> }`, so every day has a target, nothing depends on a device's first practice day, and the first logged change cannot re-score the days before it. With no log, `targetOn` returns today's `streakWeekly` for every day (HEAD's behaviour).
  - **Merge (settings sync).** **On the server**, a `BEFORE UPDATE` trigger on `toneturn_profiles` (§4.3) sets `NEW.settings`' `streakWeeklyLog`, `dailyMinutesLog`, `weekStartLog` and `purchases` to the union of `OLD` and `NEW` (by `from`, plus `course` for minutes; `purchases` by `id`; the later `at` wins), so **no whole-object push can drop an entry**; clients keep pushing their whole object. **On the client**, new union code beside the existing purchases union (App.tsx:738–740, the pull effect, which keeps the local copy first; `mergeCloudSettings`, progress.ts:551, receives `purchases` as an argument) also **unions** `streakWeeklyLog`, `dailyMinutesLog` and `weekStartLog` by `from` (**`dailyMinutesLog` by (`from`, `course`)**, as the trigger keys it), the later `at` winning. On an **equal `at`** the client keeps the existing (remote) entry, as the server keeps `OLD`, and never re-pushes for it. A pull whose union added local entries the remote lacked **pushes the merged object again**. Every append is **read → merge → write** (`pullSettings` → union → `pushSettings`), so the device's own copy also carries every entry.
  - **Per-course pace (DA v12, `pace[course]`).** **The streak stays global** (one streak, one `streakDays`). Its target is **the target of the last explicitly set pace**, whichever course it belongs to: that change is the entry appended. No "most frequent course" rule.
  - **P04's minutes are dated the same way, per course:** `settings.dailyMinutesLog: { from: <day>, course, minutes, at }[]` (the same merge keyed by (`from`, `course`) and the same append rule, following DA v12's `pace[course].minutes`; **seeded per course**: a course's first append also writes its own `{ from: '0000-01-01', course, minutes: <previous value>, at: '0000-01-01T00:00:00Z' }`); P04 reads **`minutesOn(course, day)`** (with no log entry for the course, its preset default: `pace[course].minutes`, else `dailyMinutes`) and is per course (DA round 12): **`resultDays[d]` gains a per-course split `c[course].ms`** (written by `applyResult` beside `ms`, by `rowCourse(r)`; rebuilt; **`rowCourse`** reads the course from synced fields only: `rep-<course>-…` (with **`rep-jazz-*` → `ear`**, as `repResult` does); the new session ids (their course normalized first: legacy `exam` / `jazz` → `ear`; `bpm` = `Math.round(bpm)`; **App rewrites the id in `onTake`**, `improv:<kind>:<b36>` → `improv:<course>:<kind>:<b36>`, for the session, rating-event and item id alike, so no course prop threads through HarrisWay, ImprovStudio and ScaleRotation) **`comp-<course>-<ts>-<bpm>`** (`^comp-(keys|guitar|bass|drums|voice|ear)-\d{1,16}-\d{1,3}$`, ≤ 32 characters) and **`improv:<course>:<kind>:<b36>`** (`^improv:(keys|guitar|bass|drums|voice|ear):[a-z0-9-]{1,24}:[a-z0-9]{1,13}$`, ≤ 52), both inside the 64-character CHECK and parsed strictly like `techOf`; `tech-<course>-<ts>` via `techOf` (a `repertoire-*` row books under the active course at the exit, even for a piece opened in another course: accepted). Older `chart-comp`, `improv-*` and `tech-<ts>` rows without a course stay course-less and count for no course (0 live); **`improv-vocab`** rows (sessions `phrase-` / `trade-` / `rot-<b36>` / `vocab-<ts>`, App.tsx:2109) are course-less too, which costs nothing while they stay XP-only with no `durationMs`), and **a day counts for P04 when, for some course, `c[course].ms ≥ 0.8 × minutesOn(course, d)`** (BADGES' 0.8 factor kept), so a move from 15 × 3 to the daily 30 never re-scores past days.
  - **Signatures:** `weekCovers(days, d, today, targetOn(d), weekStartOn(d))` (streak.ts:73). Its main call site is **streak.ts:134** inside `streakState`, whose callers pass `{ targetOn, weekStartOn }`: `streakOf` / `gemsOf` (App.tsx:550) and **Lesson.tsx:241–242** (the lesson-end milestone, which today passes no target). **PracticeDiary.tsx:311** calls `weekCovers` directly (today one target, Monday weeks), and **PracticeDiary.tsx:221, :231 (`doneThisWeek`) and :690** use `practiceTime.weekStart(today)`: all four move to `targetOn` / `weekStartOn(today)`, so the diary's "d of n this week" agrees with the streak. achievements.ts:95 (`longestStreak`) is BADGES's to align.
- **Fresh start:** the three logs, their live values (`streakWeekly`, `dailyMinutes`, `weekStart`) and DA's live pace (`pace`, `practiceDays`) are in **`KEEP_SETTINGS`**, so an epoch bump keeps the streak's targets and `targetOn(today)` agrees with the live value. The union trigger makes every log entry **permanent**: no client can remove one (a correction is a new entry).
- **Week start** (DA §11.2, copied): `settings.weekStart` is **Sunday when the UI language is he or the region is IL, Monday otherwise**; set at sign-up, synced, changeable; **stored as an integer 0..6 (0 = Sunday)**, as `toneturn_classes.week_start`, and so is `weekStartLog[*].weekStart` (SOCIAL v2.1; SOCIAL's `toneturn_own_week_start` is the SQL twin of `weekStartOn`, `social-own-week-sql-parity`). **It is dated:** `settings.weekStartLog: { from: <day>, weekStart, at }[]`, with the same seeding (`'0000-01-01'`: `1` = Monday, HEAD's week), merge and read-merge-write append; `weekStartOn(day)` reads it. **Transition:** the new start applies from its **first occurrence after the current week ends**; the days in between form a **stub week counted as its own week**, which **needs no practice when it has fewer than 3 days**, and otherwise has the full week's rest-day allowance scaled to its length (`round(rest × L / 7)` for L days). **Shared definition (DA points here):** `stubSessions(n, L)` = the sessions a stub week of L days needs under a plan of n a week = `0` if `L < 3`, else `L − round((7 − n) × L / 7)`; the streak's need and DA's stub count are this one function. A stub week's missed days are judged by `stubSessions(n, L)` in **both** modes (daily walks and weekly targets alike); a need of 0 makes every stub day a rest day. The stub brings **no** free-freeze refill; P02 judges it with the same scaled allowance, and B01 (Best week) skips it. The **release-time** move to Sunday for he / IL is one such entry, made in the release week and following the same transition, so it never re-scores the past. Fixture `tv-week-start-stub-week` (L = 1, L = 6, both directions; n = 7 and n = 1). It is the one week everywhere: the streak's weekly-target weeks, the **weekly free-freeze refill** (`weekOf`, streak.ts:113–116, moves from Monday to `weekStart`), and the weekly badges **P02** and B01 (Best week).
- **It feeds** `streakOf` → `streakState(streakDays(p), purchases, today, { targetOn, weekStartOn })`, which is **the visible streak** (`gemsOf`, App.tsx:550), the **P badges** (P01 is that same call's `best`; P02, P04, F20, F21) and the **Longest-streak record**. One call, so the streak shown and P01 never disagree.
- **Why it differs from the teacher's practice day** (below): the streak rewards showing up, so a lone game run, a level test, a practice-log entry (owner 2026-12-01), a daily play or a memory-game day keeps it alive on the learner's own device. The teacher's practice day is a claim about measured practice that the teacher reads from synced data only: it excludes `games`, `test` and `self` rows and device-local marks, and needs `dev.practised` (5 measured minutes) for games and improvisation. So a game-only, test-only or log-only day is a streak day but not a practice day.
- **Covered days by reason** (SOCIAL v2.1): `streakState` exposes the days it covers, by reason (`rest`, `freeze`, `fermata`, `repair`). The covered-day output tags the in-reach rest days of the open week **`restPending`**, apart from the `rest` days of met weeks (and stub weeks with need 0); **`restPending` days are never reported** (A-SOC-TV-8). The client reports **`rest` days as soon as the week's target is met**, for every missed day of that week, past and remaining up to the week end (A-SOC-TV-3; `toneturn_report_streak_cover` accepts `rest` days up to `current_date + 7`), and claimed `fermata` days, through SOCIAL's `toneturn_report_streak_cover` (SOCIAL §2.5); `freeze` and `repair` keep going through `toneturn_report_streak_days`. **`toneturn_streak_days` is unchanged** (`kind in ('freeze', 'repair')`), and `toneturn_streak` keeps reading it alone; `toneturn_streak_cover` is SOCIAL's, read only by `toneturn_day_state` (called by `toneturn_duets_view`; A-SOC-TV-9).
- **Reported streak (rounds 21–22; SOCIAL v2.1).** Each device writes **`dev[id].streak = { cur, best, aliveThrough, pendingThrough?, runFrom?, at }`** into its synced snapshot (§4.4), from this same `streakState` call; **`aliveThrough` is eventual** (A-SOC-TV-6, revised): the last day d ≥ `runFrom` such that every day in [`runFrom`, d] is practised, or covered in `streakState(days, purchases, r + 21)` with no further practice, so an open-week day counts as covered only when its week is already met, or by a freeze or fermata the device would spend (the weekly free freeze included); clamped to ≤ the snapshot row's day + 21. In §4.4's `dev` unit, `streak` merges **per device id by the larger `at`** (never component-wise), is whitelisted in `tv-projection-whitelist` and is exempt from the server size trims. **`pendingThrough`** is **the last day that can still be skipped** (A-SOC-TV-2, revised): at report day r in week [ws, we] with target t, `done` = practised days in [ws, r], `need` = max(0, t − done), `first` = r if r is unpractised, else r + 1, `slack` = (days in [first, we]) − need; `pendingThrough` = first + slack − 1, clamped to we, absent when slack < 1. **When `need` = 0** (target met): `pendingThrough` = we + (L_next − n_next), the next week's opening slack, with t_next = `targetOn(we + 1)`, L_next = 7 or the stub's length, n_next = t_next or `stubSessions(t_next, L_next)`; absent when that slack < 1. **Always capped at the report day + 13, and always absent in daily mode (t = 7).** **`runFrom`** (A-SOC-TV-6, revised) comes from `streakState(days, purchases, r)` at the report day: the first day of the current run, where an in-reach rest day of the open week does **not** end the run (the first practised day after the last day that call counts as a break; a repaired break does not count); null when `cur` = 0. `runFrom` is a practised day, so `runFrom ≤ aliveThrough` always holds. Fixture `tv-reported-streak-eventual` (SOCIAL's "Monday and Thursday", "new-week gap", "silent after meeting the target"). It merges and expires with the rest of the entry. **An entry qualifies while the student's today ≤ `greatest(aliveThrough, pendingThrough) + 1`** (A-SOC-TV-1). The reader is one internal function, **`toneturn_shown_streak(p_user uuid) returns table (cur int, alive_through date, pending_through date, run_from date)`** (§4.3): among qualifying entries it chooses **the highest `cur`, then the latest `at`, then the greater device id**, and every returned date comes from that one entry; all dates are null when no entry qualifies or `cur` = 0 (the fallback returns `toneturn_streak`) (A-SOC-TV-1, revised), called by `toneturn_friends`, `toneturn_duets_view` (through `toneturn_day_state`), `my_classes` and `teacher_student`. The device **re-pushes `dev[me].streak` whenever `(cur, aliveThrough, pendingThrough, runFrom)` changes**: a day change, a pace or week-start change, a purchase or repair, a sync. **Readers** (the teacher, Q4 rev.; friends; duets) take each device's latest entry and show the **highest `cur` among devices whose latest entry has today ≤ `greatest(aliveThrough, pendingThrough) + 1`** (the student's today; only rows with day ≥ today − 22 are scanned); if none qualifies, they show the server `toneturn_streak` (also the old-client fallback, whose divergence is expected). Values are clamped `0 ≤ cur ≤ best ≤ 3 650`. The output field name stays **`streak`**, so old teacher clients show the new value. Device-only days (`daily`, `g:`, local `stats.days` marks) can make devices differ; the max is the stated resolution, and BADGES B10 needs a P01 / P02 exception. `toneturn_due_reminders` stays on the server streak (§0.5).
- **Fixtures:** `tv-streak-weekly-dated` (DA's case A: a 1× follower switching to daily on the last day of week 8 keeps the streak; the reverse change too; on Monday and Sunday weeks), `tv-streak-log-seeded` (the first change does not re-score earlier weeks), `tv-streak-log-merge` (two devices append on the same day: union by `from`, later write wins; B pushes an unrelated setting after A's append: the **server row** still holds A's entry, and B shows A's streak after its next pull, with no restart of A), `tv-week-start-dated` (a week-start change re-scores no past week), `tv-reported-streak-expires` (no practice after `greatest(aliveThrough, pendingThrough)` → the server streak; **mid-week case**: 3×, practised Monday and Tuesday, read on Thursday: the entry still qualifies), `tv-pending-through-slack` (6×, silent after Monday: Tuesday alive, Wednesday not), `tv-pending-through-daily-none` (daily mode: today not alive before practice), `tv-rest-reported-when-met` (a weekly student who met the target, silent Saturday to Monday: no dip), `tv-reported-streak-two-devices` (a stale device does not lower it), `tv-streak-week-start-locale` (he: Sunday weeks for the streak, the free-freeze refill and P02), `tv-streak-global-per-course-pace` (two courses, two paces: the last explicitly set pace's target), `tv-p04-minutes-dated` (two courses' seeds, and same-day changes to two courses on two devices: both survive on the client and the server).
- **Server fallback:** the results branch of `toneturn_streak` uses the row rule above (§4.3), for old clients only. `tv-server-streak-matches-client` tests **the reported snapshot value** against the client's `streakState`, and lists the fallback's weekly-target divergence as expected. Today the live `toneturn_streak` still unions every `lesson_results` day (since owner 2026-12-01 it differs from the rule only on `reward`-only days).

**Keep-until-uploaded `history` trim** (BADGES v9 §10 ask; progress.ts:897).
- **Confirmation is tracked per row with no time window**: a device-local `confirmedIds` set (KV, beside `uploadedIds`), holding every session id the server has confirmed, by an accepted upload or by appearing in a download. `uploadedIds`' 90-day window is not used for this. `uploadPending` records each confirmed id in **both** `uploadedIds` and `confirmedIds`. `confirmedIds` is pruned to the ids still in `history`, so it stays as small as `history`. An epoch bump (`startupProgress` step 2) **keeps** `confirmedIds`: the kept rows are on the server.
- **Where the trim runs:** a step **`trimHistory(p, confirmed, refused)`**, called inside the section by `updateProgress` (after `f`), `mergeSynced` and `replaceProgress`. It never runs inside the pure `applyResult` (which only appends; :897's trim moves out), so `rebuildProgress` stays pure. `syncProgress` returns **`serverIds`** (the downloaded ids plus the ids accepted in this call), and `mergeSynced` **seeds `confirmedIds` from `serverIds` only**, before its rebuild trims. It never seeds from `rows` (server ∪ local), so a local row whose upload failed stays unconfirmed, and a rebuild over more than 600 server rows never keeps old rows as unconfirmed.
- **The trim** keeps the newest 100 rows as today, and **never drops a row that is not yet confirmed**. At most **500 unconfirmed rows** are kept; beyond that the oldest unconfirmed rows are dropped, with their XP and aggregates at the next rebuild (an accepted loss, §0.5).
- **A refused row** counts as settled once refused. `refusedIds` keeps a refused id **for as long as its row is in `history`** (no 90-day bound, pruned like `confirmedIds`), so an old refused row is never protected again. It is no longer protected and leaves at the normal trim, so it never stays forever. Its XP and aggregates leave at the next rebuild after that trim. **"Refused" means a constraint violation only** (SQLSTATE class 23 or 22) on `syncProgress`'s or `uploadPending`'s one-row retry (cloud.ts:151–154). A network drop, a timeout or an expired session **never** marks a row refused; such rows stay unconfirmed and protected.
- **Bounded writes:** `history` holds at most 600 rows (100 + 500), each with ≤ 50 items, and more than 100 only while the device is offline or signed out, so the progress object written on every take stays bounded.
- A signed-out or offline device therefore keeps every row's XP and aggregates through sign-in (up to the cap), which also fixes HEAD's signed-out XP loss. Fixtures `tv-history-keeps-unuploaded` (150 rows signed out, then sign-in), `tv-history-unconfirmed-cap` (600 unconfirmed rows: the oldest 100 drop), `tv-history-refused-trims`, `tv-refused-is-constraint-only` (a network error mid-retry marks nothing refused), and BADGES's `badges-signed-out-150-then-sign-in`.

**Kind table** (one table, client and server, phase 0). `engine/resultKind.ts` holds `resultKind(sessionId, lessonId)`. Its SQL twin is `toneturn_result_kind(p_session, p_lesson)`, which is immutable and internal. Test `tv-kind-parity-sql` runs both over every catalogue lesson id and every `recordCompletion` call site.

| Kind (first match) | Rule |
|---|---|
| `reward` | `XP_ONLY_IDS`: `momentum-bonus`, `challenge-learned`, `unit-mastered`, `improv-vocab`, `xp-carry` (the companion row, §0.5), **`test-xp`** (BADGES v13.2 D18: a finished level test's 20 XP, once per course per 30 days, session `testxp-<course>-<yyyymmdd>`; the `test` row itself still pays no XP). This rule comes first, because `improv-vocab` can reuse a `tech-` session id (its `recordCompletion` in App.tsx) |
| `repertoire` (piece coach) | session `piece-*` with lesson `log:piece`. Measured on the coach's own clock and booked under ledger `piece`. `bookResult` skips the row for that reason. Its minutes come from `duration_ms` (`logMinutes` reads `durationMs`, falling back to `total`, which the server clamps to 50). Accepted once the CHECK is widened (§4.3) |
| `self` | **every row with session `log-*`**, whatever its lesson id (round 8 R2; the practice log, `log:piece` included), and every other `log:*` row (the workout's off-app block). Accepted once the CHECK is widened. **Owner 2026-12-01:** a `self` row keeps the streak (a streak day) but pays no XP (`logXp` = 0); its minutes stay off-app, never measured |
| `test` (A-PM-3, canonical here; BADGES v13.2 0f4e9fb0 points to it) | The closed set `technique-test`, `placement`. Matched after `reward`, before every other kind. The full rule is **A-PM-3 steps 0, 0b, 5 and 6, copied below** with the main-session amendment to step 5. Fixtures `tv-test-end-unmount-complete`, `tv-test-end-unmount-incomplete`, `tv-test-reload-no-row`, `tv-hub-test-then-practice-onBack` |
| `technique` | session `tech-*` (BADGES v7 §1.1: `tech-<course>-<ts>`); lessons `technique`, `technique-assign`, `checkpoint-tech`, `tech:*`, `vocal*`, `licks`, `transcribe`, **`technique-custom`** (custom drills, §4.2.2; v32), and the `runQueue` labels **`repertoire-melody`**, **`repertoire-voicings`**, **`repertoire-comping`** (v27: drill practice, booked as technique; they pass the live `lesson_id` CHECK; the teacher's chip reads "repertoire · melody" etc.) |
| `improv` | `improv-*` (rotationSheet.ts:289); new session ids `improv:<course>:<kind>:<b36>` (v28) |
| `repertoire` | `rep-*` (repertoire.ts; `rep:*` does not exist), `chart-comp` (new session ids `comp-<course>-<ts>-<bpm>`, v28), `my-song-*` |
| `games` (R1) | lesson `game-*` (`GAME_RESULT_PREFIX`), session `game:*`. Written by `applyGameRun` whenever a run earns XP (reached through `recordTierRun`, `recordGame2`, `recordGameRounds`), and by `recordPuzzleSolve` (§4.2.2); it has no `durationMs`, so its minutes come only from `dev` (ledger `game`, booked by `bookGameRun`). **A game row alone never marks a practice day**: `dev.practised` (the 5-minute rule) does. This rule sits before the `ear` set and the fallback, in the client and in SQL |
| `ear` | an explicit set:<br>• the path catalogue's lesson ids;<br>• `topic`, `topic:*`;<br>• the Ear quiz ids;<br>• `review`, `weekly-puzzle`, `runs-workshop`, **`ear-bingo`** (Ear Bingo, SOCIAL §3.8; v32) (`placement` is `test`).<br>In SQL, `ear` is also the **fallback** (minor 10), so a lesson shipped in a client release without a migration still counts as Ear on the server |
| `other` | the client-side fallback only. `tv-kind-parity-sql` enumerates every catalogue id and every non-catalogue id that reaches `recordCompletion` (`placement`, `review`, `weekly-puzzle`, `runs-workshop`, the vocal levels, `checkpoint-tech`, `technique`, `technique-assign`, `unit-mastered`, `improv-vocab`, `momentum-bonus`, `challenge-learned`, `test-xp`, `technique-test`, `ear-bingo`, `technique-custom`, `game-prog-puzzle`, `encore`, `technique-songs`, `log:*`, `rep-*`, `repertoire-melody`, `repertoire-voicings`, `repertoire-comping` (all three `technique`), `licks`, `transcribe`, `chart-comp`, `my-song-*`, `improv-*`, `topic`, `game-*`). It fails if any id lands in `other`. The invariant "`minuteArea(ledger bucket) === resultKind(row)`" holds **only because** this test forbids `other`, whose ledger kind `lesson` maps to `ear`. The client fallback is `other` and the SQL fallback is `ear`, so `tv-minutes-parity` can differ for a lesson shipped without a migration. CI's version check catches that. CI compares the client table's version with the deployed SQL twin's |

**A-PM-3 steps 0, 0b, 5, 6 (canonical here; from SPEC-BADGES v7–v9 §10, with TV's test course and build notes).**

  **0. The `test` result kind (client and server).**
  - `resultKind(sessionId, lessonId)` (TV engine/resultKind.ts) and its SQL twin `toneturn_result_kind(p_session, p_lesson)` return **`test`** for the lessons **`placement`** (the Ear level test, Find my level) and **`technique-test`** (the instrument level test). This set is closed: these are the only level-test result ids on HEAD (courseStart.ts:207 `levelTested`; App.tsx:5078; Lesson.tsx:226–228 for `placement`). A future level test adds its id here first. The voice level test writes one `test` row when it had ≥ 1 take (step 5, A-LT-TV-1).
  - The rule is matched **after `reward` and before every other kind**, so a level test is never `technique`, `ear` or `games`, whatever its session id.
  - **A `test` row gives:** **a streak day** (client `streakDays` and the server streak alike; owner 2026-12-01), but no teacher practice day, no session (`sessionsSince`, courseStart.ts:197), no good session or XP-by-day (`addSessionStats` sees it with `xp` and `total` zeroed, so it adds only the day), no measured minutes, no XP per take (its fixed 20 XP is BADGES D18's separate `test-xp` row). Its ledger kind is `test`.
  - It still counts for `levelTested` (courseStart.ts:207) and for the level-test result screens.
  - `tv-kind-parity-sql` enumerates `placement` and `technique-test` and expects `test` for both.

  **0b. `applyResult` on a `test` row** (progress.ts:866–908). Let `t = resultKind(r) === 'test'`.
  - **Kept:**
    - the row is appended to `history` (:897);
    - `lessons[r.lessonId]` is updated (:891–895; `levelTested` and the result screens read it);
    - `applied` gets the event id;
    - for `placement`: the `set` items' events, which seed the ratings (:872), and `placementUnlocks` (:882);
    - the A-LT-TV-2 derivations: `testsDone` and `testsAt` (complete `test` rows), `earPlaced` (`placement` rows), and `quickPassed` (for `pquick` rows, which are `ear`, not `test`, listed here for clarity);
    - **`bumpStreak` and `addSessionStats` with `xp` and `total` zeroed** (owner 2026-12-01: the test's day joins `stats.days` and the streak; no good session, no XP-by-day).
  - **Every event built from the row carries `test: true`**, the `set` events included. The flag is **derived from `resultKind(r)` inside `applyResult`, never stored**, so `rebuildProgress` (sync.ts:35, which re-applies server rows whose `items` jsonb has no `test` key) gives the same flag.
  - **Skipped:**
    - `statsAfterResult` (stats.ts:390–406): `statsDays` sessions, xp, ms and `byArea` items, `counts.lessons` (today only `placement` is excluded, :401), `counts.perfect`, `records.fastPerfect`;
    - `xp`;
    - `scheduleReview` (:901);
    - `snapshot`;
    - `resultDays`, `resultAreas`, `firstRow` (SPEC-BADGES §1.1);
    - `finePitch` (SPEC-BADGES E05).

    So a level test reaches no monthly challenge (`completedChallenges` sums `statsDays.byArea`, ranks.ts:385–409), no quest minutes (TodayCards.tsx:131), no Stats day (Stats.tsx:62, :554, :579, :679), no personal record (Stats.tsx:743) and no Compare "past me" (Compare.tsx:269).

  **5. The writers, one per test.**
  - **Test ids** (binding on BADGES and TV; TV round-15 ruling). The server row has no `complete` column, and the row's `course` is local-only (sync.ts:11–24; cloud.ts `toRow` / `fromRow`). So every level-test row's session id carries both: **`test-<course>-<c|a>-<ts>`**, where `c` = complete and `a` = abandoned.
    - **Parser:** `testOf(sessionId): { course: CourseId; complete: boolean } | null` (engine/resultKind.ts, beside `resultKind`). It uses the **strict regex** `^test-(keys|guitar|bass|drums|voice|ear)-(c|a)-\d{1,16}$`.
    - **SQL twin:** `toneturn_test_of(p_session) returns table(course text, complete boolean)`, immutable and internal, using the same regex through `regexp_match(p_session, '^test-(keys|guitar|bass|drums|voice|ear)-(c|a)-\d{1,16}$')`, never `split_part`. TV's `tests[*].{day, course, complete}` reads it.
    - **Parity test:** **`tv-test-session-parity`** runs both over the same ids, including malformed ones (`test-jazz-c-1`, `test-keys-x-1`, `test-keys-c-`, `test-keys-c-1a`, `tech-1`, a 17-digit `ts`), which return null on both sides. *(TV: this superset is the one shared list; asked of BADGES.)*
    - **One builder:** `testSessionId(course, complete, ts = Date.now())`. Every level-test writer uses it.
    - **`progress.testsDone: Partial<Record<CourseId, true>>`**, classed **`'rebuilt'`** (TV v19–v20). **`applyResult`'s `testsDone` setter** holds the row rule: it sets `testsDone[c]` for a row that has `testOf(h.sessionId)` with `course === c` and `complete`. **Legacy rows** (lesson `placement` or `technique-test` whose id does not parse) **count as complete**: an unparsed `placement` row **always counts for course `ear`**, and an unparsed `technique-test` row uses `h.course` on the device that holds it (legacy only; TV v17). No other row field is read. Fixture `tv-tests-done-past-100-rows`.
    - **`levelTested(c, testsDone, drillStartFamilies)`** (courseStart.ts:206–210): true iff `testsDone[c]` or **its `drillStart` branch** (courseStart.ts:208–209, kept). It never reads `history`; its call site App.tsx:3808 passes `progress.testsDone`.
      - **voice:** `DRILL_PREFIX` (courseStart.ts:154) gains `voice: (f) => f.startsWith('v-')`. The completion flag already exists: VoiceLevelTest's `onDone` records start outcomes for its `v-*` families, read through **`drillStartOf(p)`** over the synced `ax:<inst>:starts:4:<k>` row (LT v2.6 §5.2; `settings.drillStart` leaves settings sync), and only a finished test calls `onDone`. With A-LT-TV-1 the voice test also writes its `test` row, so `testsDone.voice` is the main signal; the `drillStart` branch stays for legacy, and `tv-voice-tested-from-drillstart` reads `drillStartOf` on a second device.
    - `sessionsSince` (courseStart.ts:197) skips every row whose kind is `test`.
  - **Instrument test.** `TechLevelTest` (Drills.tsx) **owns the counts and calls `onTestEnd(complete, { takes, clean })` exactly once, from its unmount cleanup**:
    - `complete` is true when its `onDone` (Drills.tsx:702–705) ran before the unmount, else false;
    - with `takes = 0` it calls nothing;
    - **build shape** (from BADGES v8): `takes`, `clean`, the `complete` flag, the course (captured at mount) and the `onTestEnd` prop are held in **refs**; **one effect with empty deps** does the cleanup (deps on the counts would write a row per take); `complete` is set inside `TechLevelTest`'s `onDone` wrapper **before** it calls the parent. HEAD renders without `StrictMode` (main.tsx:72); if one is added, the dev double mount's first cleanup sees 0 takes and writes nothing. A Drills remount through `drillsNonce` (App.tsx:1548, :3560, both user-started) and Skip at the intro (0 takes, no row) end the same way;
    - **the `ProbeTake` checks** (Drills.tsx:3440, run after the strands) count in `takes` (BADGES round 8).

    So navigation (menu, bottom bar, Android back on the hash route), the header back (Drills.tsx:688, which **only navigates** now) and a finished test all end the same way.
    - **`complete` means Done was pressed on the summary** (Drills.tsx:3404 → `onDone`). Leaving from the summary screen without Done writes an `a` row and drops the summary's starts, which is HEAD's `drillStart` behaviour. A UI choice, kept.
    - **Reload or close** gives no unmount, so it writes **no row** and the course keeps offering the test (D19). There is no `toneturn.testRun`.
    - *(TV addition, sent to BADGES.)* **The test's course is `courseOfInstrument(ds.instrument)`** (as `TechLevelTest` already derives `mainStyle`), passed through `onTestEnd` or derived from `ds` in App, **never `settings.activeCourse`**. A piano test taken while the active course is `ear` must write `test-keys-…`, not `test-ear-…`. Fixture `tv-test-course-from-instrument`.
    - App writes the row at once through **`testResult(course, takes, clean, complete)`**: lesson `technique-test`, id `testSessionId(course, complete)`, `xp` 0, no `durationMs`, `total = min(takes, 50)` and `firstTry` scaled to it (server CHECK `total` 1..50, TV §4.3). **0 takes, no row.**
    - `onTestDone` (App.tsx:5078) and `onBack` (App.tsx:5053–5055) never write a test row. `onBack` writes `techResult` only for practice takes after the test (step 3 keeps test takes out of the tally).
  - **Ear test (Find my level).** The named writer is the Lesson path (Lesson.tsx:226–228 → `resultFromSession` progress.ts:789 → `recordCompletion`). **Its course is always the constant `ear`**: the Lesson's `sessionId` for `placement` is `testSessionId('ear', true)`, whatever the active course. `jazz` is not a course id (courses.ts:9).
    - A Find my level left before its end writes no row today (the Lesson records only on finish), so the Ear test has no `a` id.
    - `resultFromSession` sets `xp: 0` (SPEC-BADGES D18).
    - **`bookResult`** (storage/practice.ts:251–274) books the lap under ledger kind `test` and returns the row **without `durationMs`**.
  - **Voice level test** (VoiceLevelTest.tsx; **A-LT-TV-1**, SPEC-LEVEL-TEST v2.5 §7): **one `test` row** at `onDone`, **only with `takes` ≥ 1**: `testResult('voice', takes, clean, true)`, lesson `technique-test`, session `testSessionId('voice', true)`, `xp` 0, `total` = min(takes, 50), `firstTry` scaled to it, no `durationMs`; it sets `testsDone.voice`; still no `recordVocal` (Vocal.tsx:838, VoiceTimed.tsx:114). 0 takes: no row, no `test-xp`, no placement. The `drillStart` branch of `levelTested` stays for legacy. Its time is handled in step 6. Fixtures `tv-voice-test-row` (= `lt-voice-test-row`), `lt-voice-zero-takes-no-row`.
  - *(The v31 "Server (TV-owned)" line about `toneturn_friends.lessons_done` is withdrawn: SOCIAL v2 D1 drops the lessons count.)*

  **Fixtures (step 5):**
  - `tv-test-end-unmount-complete`; `tv-test-end-unmount-incomplete` (header back, Today tab, Android back, each after 2 takes); `tv-test-reload-no-row`;
  - `tv-test-complete-survives-sync`, `tv-test-abandoned-survives-sync`, `tv-test-tested-on-other-device`;
  - `tv-test-legacy-placement-counts` (also on a second device); `tv-test-course-from-instrument`;
  - `tv-voice-tested-from-drillstart`, `tv-voice-test-not-keys-tested` (`DRILL_PREFIX.keys` excludes `v-`, done in code);
  - `tv-test-session-parity`.

  **6. Time and minutes.**
  - `KINDS` (practiceTime.ts:35) gains `'test'`. **Every level-test screen** sets the clock kind `test`: the instrument test, the Ear Find my level lesson and VoiceLevelTest.
  - `bookResult` books a `test` row under `ledgerKindOf('test') = 'test'`. Its `xpCounted` tail (:262–268) books under the row's own kind, never a hard-coded `technique`.
  - `measuredMsOn` (practiceTime.ts:300) excludes `test`, as it excludes `tool`. So `measuredDays` (:306) → `markPracticeDay` and the TV `dev.min` never see test minutes.
  - **`resultMinutes`:** `resultArea` (engine/resultMinutes.ts:15–22) returns `null` for kind `test`. `resultMinutesByDay` (:26), `resultMsByDay` (:41) and `withResultMinutes` (:62) therefore give a test row no minutes and no practised day. Today `placement` is classed `ear` and any `tech-*` session `technique`.

**Ledger kinds match row kinds (N2, a student-side fix).** `bookResult` **first skips `reward` rows** (no booking, returned without `durationMs`), before its `xpCounted` branch, so an `xp-carry` row (which has `xpCounted: true`) never books a `technique` tail or resets the run (practice.ts:262–268). Otherwise it books the lap under `ledgerKindOf(resultKind(r))`. In the `xpCounted` branch it books the tail under that same kind; today that branch always books `technique`.

| Row kind | Ledger kind |
|---|---|
| technique | `technique` or `vocal` |
| improv | `improv` |
| repertoire | `song` (`rep-*`, `my-song-*`), `chart` (`chart-comp`), `piece` (piece-coach sessions, booked on their own clock) |
| ear | `lesson` |
| games | `game` (`bookGameRun`; the row itself is never booked) |
| self | `offapp` (as today; never measured) |
| other | `lesson` |
| test | `test` (`bookDrillTake` and the `xpCounted` tail; `KINDS` gains `test`) |
| reward | not booked |

**A repertoire row recorded after a drill run (R3a).** This is `repResult(…, xpCounted = true)`, recorded after a drill run opened from a repertoire item.
- Its `durationMs` is the **tail only**. The run's takes were already booked under ledger `technique` by `bookDrillTake`, so they count once, as technique.
- The tail is booked under `song`.
- If the tail is < 5 s, the row's duration is unknown (§4.2 table).

As a result, `minuteArea(ledger bucket) === resultKind(row)` for every row.

**Result writers (R1).** Every function that writes a `LessonResult`:
- `recordCompletion`, which books through `bookResult`;
- `recordVocal`;
- `applyGameRun`, which calls `applyResult` directly;
- every other caller of `applyResult`.

**The writer registry (v32–v32.2; one definition with PM v12's G8-m).** One file, **`tests/guards/writers.ts`**, lists every **UI call site** of the **row writers** (TV's half): `recordCompletion`, `recordVocal`, `recordTierRun` (which reaches `applyGameRun`), `payBonuses` and the new `recordPuzzleSolve`; `applyResult` and `applyGameRun` are internals of progress.ts with no UI call sites. It also lists every call site of the **raw rating-event writers** (PM's half): `recordRatingEvents`, `recordGameRounds`, `recordTrueFalse`, `recordGame2`, `gameEvents`, `markPracticeDay`, each with PM's `src` (`game` / `tool` / `chart` / `lick-use` / `mysong`, or none for lesson and channelled drill events; **`perform` is a forbidden source** now that every Perform writer is deleted). **An unlisted call of any of these eleven names fails CI**: the scan matches **`store.<name>(`** member calls in src/ (tests excluded), plus an explicit list of the progress.ts internal calls (:1088 `payBonuses` → `this.recordCompletion`, :1030 and :1222 `applyGameRun` from `recordGameRounds` and `recordGame2`, :1243 from `recordTierRun`, :1213 the pure `gameEvents`, :1476 the pure `payBonuses` of momentum.ts); TV's `tv-result-writers-listed` checks the five row-writer names, PM's G8-m the six raw ones and the source rule (PM §3A.1), over the same file. `recordGame2` and `recordGameRounds` also write `games` rows through `applyGameRun`; they are listed in the raw half. Ear Bingo is listed as the **call site** `store.recordCompletion(bingoResult(…))` in the Online room screen's Bingo branch (to build); `bingoResult` (pure, `src/engine/bingo.ts`) is the row builder that `tv-kind-parity-sql` and `tv-duration-buckets-match` run over (A-SOC-TV-4, revised). It also lists **every writer that sets `xpCounted`** (`techResult`, `repResult(…, true)`), and tests that each one reduces `openTakeXp`, and that **an exit that clears the session's take counts always writes a row**: no bare tally reset remains outside `endRun` / `startRun`, with an allow-list for the two writer-internal resets (`techResult` App.tsx:2272, the repertoire branch :2588). Every row writer applies `rowCounts`' clamp to the local copy too. `rebuildProgress` (sync.ts) is listed as a **known non-writer**: it re-applies existing rows. Both `tv-kind-parity-sql` and `tv-duration-buckets-match` run over **every listed writer**, not only `recordCompletion` call sites.

**Test `tv-duration-buckets-match`** runs over every result writer. For a row with a duration, it checks that:
- **every ms** of a row's `duration_ms` lies in ledger buckets of the row's kind;
- no ms lies in two rows' durations.

The repertoire-after-drills case is a named fixture.

**Measured row minutes:**

| Row | Minutes |
|---|---|
| kind `reward`, `self` or `test` | not measured (`self` is shown apart; `test` is a level-test event, §3.2). The server ignores `duration_ms` on `test` rows |
| `duration_ms` absent, or < 5 000 | unknown; the row still marks a practice day |
| `completed_at` outside the history window [server `created_at` − 90 d, `created_at` + 5 min] (the live `not_in_future` CHECK already enforces + 5 min) | ignored by every teacher reader |
| **Board weeks and goals only:** a row counts in a week only if its `created_at` ≤ that week's end + 1 day | so nothing can be back-dated into a closed board week (R2). Practice days, sessions, minutes and "started" use the history window, so a late upload still counts there |
| otherwise | min(`duration_ms`, 3 h) ÷ 60 000 |

**Device minutes (N1).**
- `dev[id].min[k]` = Σ of this device's own ledger buckets for the day with `q ≠ 'offapp'`, `kind ≠ 'tool'` and `kind ≠ 'test'` (A-PM-3), grouped by `minuteArea`. It is never taken after `withResultMinutes`.
- `dev[id].practised` = `measuredMsOn(ledger, day) ≥ STREAK_MIN_MS` (5 min): the streak's rule.
- `dev[id].kv` = 2 when every booking of that day was made by a client with the N2 and R3a fixes. The client stores the first fixed day locally.

**Day minutes,** for student u, local day d (`p_tz`), kind k:
- `dev(d,k)` = Σ over the `dev` entries (≤ 4) of `min[k]`.
- `legacy(d,k)` = `legacyMin[k]`, from old clients without `dev`. For one release it still holds offapp and tool time, and its `practised` is "> 0". Accepted.
- `snap(d,k)` = max(`dev(d,k)`, `legacy(d,k)`).
- `res(d,k)` = Σ measured row minutes of kind k.
- **Per-kind path.** It runs when every `dev` entry of day d has `kv = 2` **and the day has no `legacyMin`** (R3b). Then minutes(d,k) = max(snap(d,k), res(d,k)), taken only within the same kind.
- **Day-total path.** It runs otherwise (kinds may disagree). The day total is T = max(Σk snap, Σk res), split by the shares of whichever side gave the max. In a mixed-version day with two devices this undercounts; that is accepted for one release.
- **Cross-midnight laps.** A lap is booked to its day in the device's zone, while rows use `profiles.tz`. Travel can split a day; this is accepted.
- If Σk > 8 h, all kinds are scaled by 8 h ÷ Σ.

**Practice day** (the teacher's; not the client streak's `streakDays`, see above). A local day with at least one of:
- a row whose kind is not `reward`, `self`, `games` or `test` (unknown durations included), inside the history window;
- a `dev` entry with `practised`;
- an old-client `practised`.

So games and improvisation count (through `dev.practised`), and a 16-second open or a single short game run does not.

**Session.** Rows of one kind on one local day, each starting ≤ 45 min after the previous one ended. **`test` and `games` rows form no session.** A row **starts** at `completed_at − duration_ms`, or at `completed_at` when the duration is unknown. **Ends** at `completed_at`. Game rows form no sessions: games appear in Z2 only as "Other measured practice" (from `dev`). Session ids are unique per row (init.sql:26), so they cannot group rows. The part of day comes from the first row: 05–12, 12–17, 17–22, 22–05.

**Prompt upload (R2 and R3, a student-side change).** Today results upload only through `runSync` (load, and after a recap). `runSync` is a full round trip:
- `loadProgress`;
- `syncProgress`, which downloads every row, upserts pending ones and rebuilds;
- `saveProgress`, which overwrites the stored progress.

A result recorded while that round trip is in flight is lost.

From phase 0:
- **Upload-only path, `uploadPending()`.** It runs 15 s (debounced) after every result writer, and on `pagehide`.
  - It reads the rows the device has not yet confirmed (a device-local `uploadedIds` set in its own KV, **not** in the progress object). It takes **only `currentResults` rows from the last 90 days**, the same bound `uploadedIds` keeps (round 10 minor 4), so pre-cutoff rows are never uploaded and old rows are never re-sent.
  - **Hygiene (round 9 minor 3).**
    - After each `runSync`, `uploadedIds` is seeded from the downloaded rows, so rows from other devices are never re-sent.
    - A row the server refuses goes to `refusedIds` and is retried only by `runSync`, not every 15 s.
    - `uploadedIds` keeps only ids of rows ≥ the cutoff and from the last 90 days; `refusedIds` and `confirmedIds` keep an id for as long as its row is in `history`.
  - When a batch upsert fails, it falls back to one row at a time, as `syncProgress` does, so one refused row cannot block the rest.
  - It upserts them with `on conflict (user_id, session_id) do nothing`, and records the confirmed ids.
  - It does **no download, no rebuild and no `saveProgress`**, so it cannot overwrite a concurrent `recordCompletion`.
- **One update function for every progress writer (round 8 R3, phase 0; a live data-loss bug today).**
  - **The bug.** Today `putProgress` takes `drillLock`, but most writers read **before** it (`loadProgress()` → modify → `putProgress`), and `putProgress` keeps only `drillItems` from the store. So any two writers that overlap lose one's changes.
  - **A live path.** `recordCompletion` → `bookResult` → `commit` → `dayListeners` → App.tsx:554 `onMeasuredDay(() => store.markPracticeDay())`. Here `markPracticeDay` reads the progress without the new result and writes after it, so the result, its XP and its `applied` mark are lost, and so is its upload.
  - **The fix.** `updateProgress(f: (p: Progress) => Progress | Promise<Progress>): Promise<Progress>` = `drillLock(async () => { const p = await loadProgress(); const next = await f(p); if (next !== p) await putProgressUnlocked(next); return next; })`.
    - `putProgressUnlocked` is `kv.set('progress.<PROGRESS_EPOCH>', …)` (round 13 minor 1).
    - A listener fired synchronously inside `f` (`onMeasuredDay`) calls `updateProgress` again. That call queues behind the current section, so its read sees the new result.
  - **Every writer moves to it** (storage/progress.ts, HEAD 1c82cbd4; unchanged since bb64f16b):

| # | Writer | Today |
|---|---|---|
| 1 | `recordGameRounds` :996 | read :1003, put :1032 |
| 2 | `recordDrill` / `recordDrillNow` :1044 / :1047 | inside `drillLock`, read :1048 |
| 3 | `payBonuses` :1078 | read :1079, put :1082 |
| 4 | `patchRewards` :1094 | read :1095, put :1097 |
| 5 | `recordBonusXp` :1103 | read :1104, put :1109 |
| 6 | `setDrillItem` :1114 | inside `drillLock`, read :1116 |
| 7 | `recordVoid` :1131 | inside `drillLock`, read :1133 |
| 8 | `markSound` :1143 | inside `drillLock`, read :1145 |
| 9 | `markLooked` :1162 | inside `drillLock`, read :1164 |
| 10 | `mergeDrillItems` / `…Now` :1176 / :1179 | inside `drillLock`, read :1180, `kv.set` :1187 |
| 11 | `recordGame2` :1191 | read :1192, put :1223 |
| 12 | `consumeTierClear` :1231 | read :1232, put :1236 |
| 13 | `recordTierRun` :1241 | read :1242, put :1245 |
| 14 | `recordGameBest` :1252 | read :1253, put :1257 |
| 15 | `recordDaily` :1262 | read :1263, put :1267 |
| 16 | `recordGhost` :1272 | read :1273, put :1277 |
| 17 | `recordRatingEvents` :1283 | read :1284, put :1291 |
| 18 | `recordTrueFalse` :1295 | read :1296, put :1307 |
| 19 | `recordVocal` :1315 | read :1316, put :1325 |
| 20 | `markDailySubmitted` :1330 | read :1331, put :1335 |
| 21 | `markPracticeDay` :1343 | read :1345, put :1351 |
| 22 | `recordSession` :1359 | read :1360, put :1362 |
| 23 | `recordCompletion` :1405 | read :1406, put :1413 |

  - **`payBonuses` (:1078) is split (round 9 R1c).** Today it writes, then awaits `recordCompletion` (:1088). Wrapped whole it would deadlock. It becomes two steps:
    1. `updateProgress(withBonuses)`;
    2. then, outside that section, the bonus `recordCompletion`, which takes its own section.

    The bonus is marked paid before its XP row exists, as it is today.
  - **`saveProgress(p)` is removed (round 9 R1)** and replaced by three named operations:

| Operation | Used by | What it does |
|---|---|---|
| `mergeSynced({rows, merged})` | `runSync` only (App.tsx:653) | `syncProgress` returns `rows` (the full server ∪ local row set) and `merged` (folded over all of it).<br>Inside the section:<br>1. `extra` = `currentResults(reRead.history)` rows whose `sessionId` is not in `rows`. Each is applied to `merged` with **`xpCounted: false`** (as `rebuildProgress` does), so an in-flight technique row's XP counts once;<br>2. `ratingEvents` = `merged`'s, plus `reRead`'s events whose **id** is absent (never appended wholesale);<br>3a. **replaced from `reRead`** (true device-local copies; sync.ts takes them from `local` with no merge): `games`, `daily`, `ghosts`, `tfBest`, `bests`, `vocal`, `lastTierClear`, `pitchMemory`, `gameKeys`, `gameTiers`, `gameXpDays`, `tierRuns`, `granted`, **`openTakeXp`**;<br>3b. **merged** with the same functions `rebuildProgress` uses, so other devices' rows reach this device and a repeated sync changes nothing: `mergeStatsDays`, `mergeStatsHours`, `mergePeaks`, `mergeCounts`, `mergeRecords`, `mergeAwards`, `mergeRanks`, `mergeBadgeLog`, `mergeBase`, `mergeSessions`, `mergeSessionTotals`, `mergeRewards(reRead, merged)` (with `reRead` as `local`, so `takeCounts` and `sessionEnd` prefer the fresh copy); `puzzles` (union); `snapshots` (the longer); `stats` = union of `days`, `xpByDay` max per day, `goodSessions` max;<br>3c. **XP with no row:** `merged.xp` += `reRead.openTakeXp` + Σ `reRead.granted`. `openTakeXp` is a new counter. `recordDrillNow` adds each take's XP to it. When `recordCompletion` writes **any row with `xpCounted: true`**, whatever its kind (today `techResult` and the repertoire drill exit `repResult(…, true)`, App.tsx:2580–2593; later BADGES step 10's recovered rows), it **subtracts that row's own XP**, `openTakeXp = max(0, openTakeXp − row.xp)`, in the same section. **Order:** `techResult` and the repertoire exit **await `drillWrites.current`** before `recordCompletion`, so the last take's `recordDrillNow` has already added to `openTakeXp` when the row subtracts. **`techResult` returns `null` synchronously at 0 takes**, and otherwise `drillWrites.current.then(() => recordCompletion(…))`, so callers keep their null branch (App.tsx:2571–2573, :2598–2599, :2760–2761, :2778–2779). **Non-chained takes** (Encore, licks, songs) enter `drillLock` **at call time**: `drillLock` appends to its FIFO chain synchronously (progress.ts:973–977), so writes run first come, first served; phase 0's `updateProgress` keeps this by requesting the lock with no `await` before it. **Test takes add nothing** to `openTakeXp` (A-PM-3 step 3: no XP). A repertoire drill exit with `repOpen.current` null **still writes a row**: the fallback is `techResult('technique', t0, c0)`, called **before** the branch clears the tally. This is the common path from `runQueue` (a piece page's Comp and Voicings set `drillFrom = 'repertoire'` but never `repOpen`), and `runQueue` clears any stale `repOpen` so the wrong item is never credited. Technique rows use BADGES v7 §1.1's session id `tech-<course>-<ts>` (the active course at the exit). **The session run** (`activeRun`, `endRun()`, the `xp-carry` rows) is specified in **§4.2.1** below.<br>So every in-app exit writes its row, on its own day and lesson. **Over the cap**, the row is clamped by `rowCounts` and the excess is written as `xp-carry` companion rows (§0.5) by every `xpCounted` writer, `repResult` included; their XP subtracts from `openTakeXp` like any `xpCounted` row, and the writer's promise resolves after all its rows. So no take XP is counted twice, and the take XP of an orphaned session stays in `openTakeXp`. Orphan take XP in `openTakeXp` is **device-local**: other devices and the league never see it;<br>3d. **the third set**: every other field (`xp`, `version`, `applied`, `lessons`, `history`, `streak`, `review`, `placementUnlocks`, `ratingEvents` by id, …) is **rebuilt**, taken from `merged` plus the extra rows. A type-level exhaustive map, `PROGRESS_FIELD_CLASS: Record<keyof Progress, 'replace' | 'merge' | 'rebuilt'>`, names the class of every field. **There is no `never` class**: a field `rebuildProgress` neither copies nor rebuilds would be dropped on every sync. `ratingEvents` (step 2, by id) and `drillItems` (step 4) are `merge`; `resultDays`, `finePitch`, BADGES v8's **`resultAreas`** and **`firstRow`**, and TV's **`testsDone`** are `rebuilt`; so are (A-LT-TV-2) **`testsAt`** and **`lastTestXpAt`** (`Partial<Record<CourseId, string>>`, ISO: a complete `test` row sets `testsAt[c]` = max(…, `completedAt`), a `test-xp` row `lastTestXpAt[c]`), **`earPlaced`** (SPEC-PLACEMENT §9.5, from placement rows) and **`quickPassed: Record<StepId, string>`** (rows whose `stepOf(sessionId).mode` is `pquick` with 3 items all first-try correct), all rebuilt over every server row so the 100-row trim never hides them; the placement row's set items and their `set` events gain `low?: number` and `asked?: number`; **`everTicked`, the mark days and the start outcomes are not `Progress` field classes**: they are read from `Progress.axisRows` (`ax:all:ticked:8:<k>`, `ax:all:marks:8:<k>`, `ax:<inst>:starts:4:<k>`; SM §4.8, A-LT-SM-1), and `settings.drillStart` leaves settings sync (LT §12); likewise PM v12.5's **`LevelUp`** records live in the row **`ax:<course>:log:level`** (PM §2.8, A-SM-11), which travels in `toneturn_drill_items` like every `ax:` row, merged by union by id with the earliest `at` and never trimmed, and is not a `Progress` field class; `badges` is `merge` (`mergeBadgeLog`); BADGES v8's **`badgeFacts`** is **`merge`** (`mergeBadgeFacts`, BADGES §2.3). CI test `tv-progress-field-map` fails while any `Progress` field is unclassified, so a new field cannot be left out;<br>4. the drill items are merged as today (`drillMerge`).<br>**Accepted:** after a 3 000-event trim, a re-added rating event can count in both `ratingBase` and the list, as in `rebuildProgress` today (§0.5).<br>**`runSync` displays its return value:** `setProgress(await mergeSynced({rows, merged}))`.<br>Fixtures:<br>• `tv-merge-synced-over-100`: 150 server rows plus one in-flight **technique row with `xpCounted: true`**; `xp` = Σ of all 151;<br>• `tv-merge-synced-idempotent`: two syncs with no new rows leave the whole progress byte-equal;<br>• `tv-merge-synced-other-device`: device B uploads 3 rows on 2 days. After two syncs on A, A's `counts.lessons`, `statsDays`, `records`, `badges` and `stats.days` include B's rows, are unchanged by the second sync, and A's streak covers B's days after 100 newer local rows;<br>• `tv-merge-synced-open-session`: a technique session with takes but no row yet keeps its take XP through **two** syncs, and a `granted` bonus is kept;<br>• `tv-open-take-xp-reload`: a page reload mid-session, then a later technique row. There is **no recovered row** (run recovery is dropped): the orphaned takes' XP stays in `openTakeXp` and counts once, the later row subtracts only its own XP, and every take counts once;<br>• `tv-open-take-xp-rep-drill`: a repertoire item practised as drills, then two syncs; `xp` equals the take XP once;<br>• `tv-open-take-xp-pending-write`: the exit happens while the last take's write is still pending, for a chained (technique) and a non-chained (Encore) take; its XP counts once;<br>• `tv-row-xp-cap-consistent`: an Encore session whose XP exceeds the row cap writes the clamped row plus a companion reward row; this device, a second device and the league show the same total, before and after a sync, and `openTakeXp` returns to 0;<br>• `tv-row-xp-cap-rep-drill`: a repertoire drill session over 200 XP writes the `rep-*` row plus `xp-carry` rows; every device and the league agree;<br>• `tv-drill-exit-android-back-row`, `tv-drill-exit-onwhere-row`: leaving the drills screen by Android back or `onWhere` writes one row;<br>• `tv-session-start-flushes-tally`: a key session left by Back, then a new path step: two rows, each on its own day and lesson;<br>• `tv-flush-stale-rep-open`: Band → back → Technique → 3 takes → Android back writes one `technique` row and no `rep-*` row;<br>• `tv-flush-clears-exit-state`: a path tech step left by **Android back**, then an unrelated lesson, credits no step;<br>• `tv-path-tech-step-credits-workout`: a step finished through its queue, with a workout path block open; `addSession` gets the step id;<br>• `tv-checkpoint-tech-only-opens`: a unit with no question steps opens its technique queue;<br>• `tv-tool-detour-keeps-run`: path tech run → Improvise lick → in-app or OS / browser Back resumes the queue, and the step is still credited at its end;<br>• `tv-history-keeps-unuploaded`: 150 rows signed out, then sign-in; every row uploads and XP is unchanged;<br>• `tv-flush-lesson-id`: an assigned session left by Android back writes `technique-assign`;<br>• `tv-licks-onused-xp-once`: Licks `onUsed` XP counts once on every device |
| `replaceProgress()` (no argument) | the fresh start only (freshStart.ts:101) | Inside the section: `next = rebuildProgress(currentResults(reRead.history), keepStreak(reRead))`, with `drillItems` emptied. Then `streak` is set from `keepStreak(reRead)` explicitly. `stats.days` = the union of `keepStreak`'s days and the kept rows' days. `xpByDay` and `goodSessions` come from the kept rows (round 11 minor 7).<br>• Only the fresh start calls it (as `replaceProgressUnlocked`, inside the startup section). A signed-out device that recorded more than 100 post-cutoff rows before first loading the bump's build loses the older rows' XP. **Accepted** (§0.5); a signed-in device is healed by the next `mergeSynced`.<br>• Every row at or after `PROGRESS_CUTOFF` is **kept with its XP**; every older row is wiped (the same rule the cloud uses).<br>• The drill items, the ledger (`toneturn.practice`), the coach runs, `PROGRESS_DBS`, `uploadedIds` and `refusedIds` are wiped. So a kept row's ledger minutes are gone; this is stated.<br>Test `tv-fresh-start-concurrent-result`: a new-build tab records during the wipe; the row and its XP are kept, and no pre-cutoff row remains |
| `updateProgress(f)` | every other writer | read → `f` → write |

  - **The UI's whole-object writers move to `updateProgress(p => …)`.** Each change is computed from the fresh `p`, and the screen takes the returned value through `setProgress`:

| Site | Today | Target |
|---|---|---|
| App.tsx:1662 | `saveProgress(next)`, first-launch awards from React `progress` | `updateProgress(p => ({ ...p, awards: firstLaunchAwards(p, extra, at) }))` |
| App.tsx:1671 | newly earned awards | the same, from fresh `p` |
| App.tsx:1800 | `r.next` from `refreshRanksBadges` | `updateProgress(p => { const r = refreshRanksBadges(p, …); out = r; return r ? r.next : p; })`. `promoted`, the bonus offers (PM v4 `levelUpBonus`, which replaces `promotionBonus`), `r.newly` and the unlock overlay are then driven from that fresh `r`, not the stale React one |
| App.tsx:1861 | `counts.unitsMastered` on `recordCompletion`'s return (PM v4 retires `mastered`: the counter follows PM's level-section completion) | `updateProgress(p => ({ ...p, counts: bumpCount(p.counts, 'unitsMastered', n) }))` |
| App.tsx:2572 / :2573 | `award(p)` / `award(progress)`: `counts.units`, `checkpoints3` | `updateProgress(award)` |
| App.tsx:2900 | `counts.stepsByTest` | `updateProgress(p => …bumpCount(p.counts, …))` |
| App.tsx:2923 | `counts.units`, `checkpoints3` | `updateProgress(award)` |

    A re-grep of `src/` for `saveProgress(`, `putProgress(` and `kv.set('progress'` (HEAD 5aaec3c7) found no caller beyond these, App.tsx:653 and the store methods.
  - **Progress keyed per epoch, one startup section (round 12 R2, R3, minor 3).** The store keeps progress under **`progress.<PROGRESS_EPOCH>`**. On load, before anything reads progress, **one** locked section runs, `startupProgress()`:
    0. it keeps `freshStartIfNeeded`'s webdriver skip (freshStart.ts:95), which covers **only step 2** (the key copy in step 1 always runs, so e2e tests work on the current key), its `used` test (:98), its settings write (`keepOnly` + `progressEpoch`, :100) and its `else` branch (:110);
    1. if the current key is absent, copy the **newest existing** `progress*` key verbatim, with `putProgressUnlocked`. `KV` gains **`keys(prefix)`** (IDB `getAllKeys`) to find it. Old epoch keys are never deleted; they are small, and this is stated;
    2. if `EPOCH_KEY` ≠ `PROGRESS_EPOCH`, run the fresh start: `replaceProgressUnlocked()` on the current key; inside `toneturn-ledger` (nested in the stated order), remove the ledger; clear the coach runs, `PROGRESS_DBS`, `uploadedIds` and `refusedIds` (`confirmedIds` is **kept**: the kept rows are on the server); set `EPOCH_KEY`.

    Nothing inside the section takes the progress lock again. Two new tabs are idempotent: the second finds the key present and the epoch set. Fixture `tv-fresh-start-no-nested-lock`: an epoch-bump load finishes on both the `navigator.locks` path and the fallback, and fails if the progress lock is requested twice.
  - **Old tabs: reload, don't import (round 12 R2; round 13 R3).** A new build broadcasts `{type: 'reload', build: BUILD_ID}` on `BroadcastChannel('toneturn-build')` at start. **`BUILD_ID` is the build's UTC timestamp in ms**, a number injected through vite's `define`, compared numerically; it is never the commit hash (vite.config.ts `__BUILD__` sorts by hash). A tab reloads **only if its own `BUILD_ID` is smaller** than the sender's; on an equal or newer build it ignores the message. A tab that reloads does not broadcast back as a result, and reloads at most once per 30 s. So two current tabs never reload each other. An old build that cannot hear it (it predates the channel) and writes later **loses those writes**. **Accepted** (§0.5). There is no import, no watermark and no re-import.
  - Direct readers of the key (profile.ts:40 `defaultKV().get('progress')`) move to `store.loadProgress()`.
  - **Test helpers.** `seedProgress(page, p)`, `readProgress(page)` and `patchProgressInPage(page, f)` write or read the current key. The 89 files in Appendix B move to them, including the in-page read-modify-writes at e2e/encoreV2teach.spec.ts:145 and e2e/ownFingering.spec.ts:114. e2e/freshStart.spec.ts reads the current key.
  - **Fixtures:**
    - `tv-key-migration-verbatim`: drill items, awards and vocal survive a non-epoch upgrade;
    - `tv-key-migration-two-tabs`;
    - `tv-build-broadcast-reloads-tabs`: two tabs of the same build do not reload; an older-build tab reloads once and does not broadcast back.
  - **No `patchProgress` alias** (matching SPEC-BADGES v7 §2.6): the badge writer calls `updateProgress` directly and is listed in `tv-update-progress-all-writers`.
  - **Guards.**
    - `tv-no-read-then-put` (static) fails on any `saveProgress(`, `putProgress(` or `kv.set('progress` outside storage/progress.ts, and on any progress write inside it that is not in `updateProgress`, `mergeSynced`, `replaceProgressUnlocked` or `startupProgress`'s copy step.
    - `tv-update-progress-all-writers` lists the 23 store writers plus the 8 UI sites and freshStart.ts:101, and checks each one goes through a named operation.
    - **Nested-section check (test time; round 10 minor 1).** Browsers have no async context, so in tests (node) each section runs inside an `AsyncLocalStorage` context.
      - A section call made from inside that context is recorded.
      - A **watchdog** fails the test if the outer section is still running 2 s after such an inner call was queued, which is a deadlock.
      - Queued listener calls (`dayListeners`) complete after the outer section, so they pass.
      - Dev builds only log a warning; production has no check.
  - **Unload path (round 12 minor 4).** On `pagehide` / `visibilitychange` the clock's flush writes the ledger **synchronously, without the lock** (the delta applied to a fresh read). A same-instant two-tab race there is accepted (§0.5). `subscribePractice` listeners run inside `commit`; they only re-render and never write progress.
  - **Ledger across tabs (round 11 minor 1).** Each booking runs under `navigator.locks.request('toneturn-ledger', …)`. It re-reads localStorage, **applies this booking's delta** (`bookTime` / `bookItem`) to the re-read ledger, and writes. A max-merge would lose another tab's increment. Old-build tabs and browsers without the API still write without the lock; this is stated.
  - **Lock order (round 11 minor 2).** `navigator.locks('toneturn-progress')` → `drillLock` → briefly `navigator.locks('toneturn-ledger')` (inside `bookResult` → `commit`). `dayListeners` fire **after** the ledger lock is released, and are never awaited inside either lock: `markPracticeDay` only queues a new progress section. The test watchdog covers both locks.
  - **Cross-tab (round 9 minor 4).** Each section runs inside `navigator.locks.request('toneturn-progress', …)` where the API exists (all current Chromium, Firefox and Safari 15.4+), so two tabs never interleave.
    - **Fallback:** the per-tab promise chain, plus a `BroadcastChannel('toneturn-progress')` re-read. A same-instant two-tab race stays open there, and is stated.
  - **New fixtures:**
    - `tv-award-after-sync-keeps-result`: an award (App.tsx:1671) saved right after `runSync` while a `recordCompletion` is in flight; both survive;
    - `tv-fresh-start-concurrent-result`.
  - **Test `tv-practice-day-chain-keeps-result`.** It runs a session whose result crosses `STREAK_MIN_MS`: `recordCompletion` → `bookResult` → `onMeasuredDay` → `markPracticeDay`. It asserts that the stored progress has the result, its XP and the practice day, and that `uploadPending` uploads the row.
- **Refused rows never block the sync.** When only refused rows remain in the one-by-one retry, `syncProgress` no longer throws (`if (!sent) throw e2`). It logs them and goes on to download and rebuild.
- **Tests:**
  - `tv-results-upload-no-lost-write`: a `recordCompletion` during an in-flight upload, and during an in-flight `runSync`, survives;
  - `tv-sync-refused-row-not-blocking`: with one refused row pending, the download and the rebuild still run.

**Effect on I12.**
- An online student's work shows as "started" within about 15 s.
- For an offline student, I12 fires only if the student's devices synced within the last 24 h, judged by the newest server `created_at` or snapshot `updated_at`.
- Otherwise the row reads "not seen yet · last sync {day}" / "עוד לא התקבל · סנכרון אחרון {day}", and no reminder is offered.
- Tests: `tv-completed-at-late-upload-kept` (a 5-day-late row counts for practice days and "started"), `tv-board-backdate-closed-week`, `tv-results-upload-prompt`, `tv-i12-stale-sync`.

**Parity.** `tv-minutes-parity`: the student's Progress and the teacher's page show the same measured minutes for the same day and zone.

**Bounds and the trust model.** Student data reaches the server self-reported. Results are client-inserted, and snapshot and item rows are written by the student's devices. The server clamps every teacher-visible number in the merge and again in the projection:

| Field | Bound |
|---|---|
| Row duration | 3 h |
| Day minutes | 8 h (proportional) |
| `completed_at` | history readers: [`created_at` − 90 d, `created_at` + 5 min]; board and goals: `created_at` ≤ week end + 1 d |
| Clean per row | ≤ `total` (live check) |
| Reported streak | `0 ≤ cur ≤ best ≤ 3 650`; `aliveThrough ≤` row day + 21; **row day ≤ `pendingThrough` ≤ row day + 13**; **`runFrom` ≤ `aliveThrough` and `runFrom` ≤ row day** (A-SOC-TV-7); an out-of-bounds value is dropped (clamped on merge; `snapshot_put` and `toneturn_shown_streak` treat it as absent); shown only while today ≤ `greatest(aliveThrough, pendingThrough) + 1` |
| Clean per day (board) | ≤ 1 500 |
| `itemDay.b`, `cf`, `t` | ≤ 400 ♩ |
| Item counters (`n`, `c`, `h*`, `f*`) | ≤ 2 000 per item, device and day; `c` ≤ `n` |
| Diag counters | ≤ 200 per case, item and day |
| `axes` (`AreaRec`) | `l` 0–8 (voice ≤ 7); `i` 0–0.95; `p` 0–8; `v` = 1; `u` an ISO date (PM §10.2 step 2) |
| `dev` entries | ≤ 4 per row |

Within these bounds a student can still inflate their own numbers. So the teacher view labels all minutes "measured by the student's app" / "נמדד באפליקציה של התלמיד", and device-only minutes "measured on the device" / "נמדד במכשיר".

#### 4.2.0 The session-id grammar (canonical)

**Lesson ids and session ids are separate.** A row's **kind** comes from the kind table (lesson id first, then a few session prefixes: `tech-*`, `log-*`, `piece-*`, `game:*`); its **session id** follows one of the forms below. The server CHECK on `session_id` is 4–64 characters, unique per user, no pattern; the `lesson_id` CHECK is `^((log|tech):)?[a-z0-9]+(-[a-z0-9]+)*$`, ≤ 40. Parsers are strict regexes, with SQL twins where the server reads them. No prefix below collides with another (checked against src/).

| Session id form | Writer (lesson id) | Parser |
|---|---|---|
| `<ts36>-<rand6>` | a plain Lesson (Lesson.tsx:156; lesson = the catalogue id, `topic`, `review`, …) | none |
| **`step-<mode>-<stepEnc>-<ts36>`** | the **`stepSession` open only** (topic steps and their practice steps, App.tsx:2016–2019; A-LT-TV-3; lesson and check steps keep their own ids): `mode` ∈ `step \| probe \| quick \| pquick`; `stepEnc` = the step id with **`.` in place of `:`** (`topic.basics-highlow.1` for `topic:basics-highlow:1`; a practice step `topic:intervals-all:3~u4p1`, path.ts:1605, becomes `topic.intervals-all.3~u4p1`); `ts36` = `Date.now()` in base 36; lesson `topic` | **`stepOf`**: `^step-(step\|probe\|quick\|pquick)-([a-z0-9.~-]+)-([0-9a-z]{6,10})$` → `{ mode, stepId: decode(stepEnc) }` (`.` → `:`) |
| `test-<course>-<c\|a>-<ts>` | level tests (step 5; `technique-test`, `placement`) | `testOf` / `toneturn_test_of` |
| `testxp-<course>-<yyyymmdd>` | the `test-xp` reward (BADGES D18) | prefix |
| `tech-<course>-<ts>` (legacy `tech-<ts>`) | `techResult` and every run (§4.2.1; technique labels, path tech steps' `tech:<level>`) | `techOf` |
| `rep-<ms>` | `repResult` (lesson `rep-<course>-<id>`; `rep-jazz-*` → `ear`) | prefix |
| `comp-<course>-<ts>-<bpm>` | chart comping (`chart-comp`; v28) | strict regex |
| `improv:<course>:<kind>:<b36>` (pre-rewrite `improv:<kind>:<b36>`) | Improvise (`improv-<kind>`; App rewrites the id, v30) | strict regex |
| `piece-*`, `log-*` | piece coach (`log:piece`), practice log (`log:*`) | prefix |
| `xpc-<main sessionId>-<i>` | `xp-carry` companion rows | prefix |
| `bonus-<h36>-<ts36>` | `momentum-bonus` (progress.ts:1087) | prefix |
| `lrn-<fnv><fnv>` | `challenge-learned` (sharerBonus.ts:23) | prefix |
| `vocab-<ts>`, `phrase-`, `trade-`, `rot-<b36>`, `perform-<b36>` (retired with Perform) | `improv-vocab` (course-less) | prefix |
| `unit-mastered-*`, `wk-<id>` | `unit-mastered`, the workout's off-app block (`log:other`) | prefix |
| `vocal-<level>-<ts36>` | `recordVocal` (Vocal.tsx:855, VoiceTimed.tsx:104; lesson `vocal*`) | prefix |
| `mysong-<course>-<ts36>` | My song (MySong.tsx:838, :941; App.tsx:4927; lesson `my-song-<course>`) | prefix |
| `bingo-<roomCode>-<ts>` | Ear Bingo (`ear-bingo`; `bingoResult`, SOCIAL v2.2 §3.8) | prefix |
| `game:*` | game rows (`game-*`), the progression puzzle (§4.2.2) | prefix |

- **Tech runs never carry `step-`**: a path tech step's row is a `tech-` row with lesson `tech:<level>` (§4.2.1).
- **No colon in `step-` ids (round 32 M1).** Lesson item and event ids are `${sessionId}:${q.id}` (progress.ts:801, :822, :831, :854), and `subEvidence` counts sessions with `sessionOf(e.id)` = `id.split(':')[0]` (path.ts:985, :1015). With the `.` encoding a `step-` session id has no colon, so **`sessionOf` stays `id.split(':')[0]`**, which returns the whole session id for every `step-` id (practice steps included); there is no separate branch, and a guard pins this behaviour. **Every reader that splits an item or event id on `:` was checked: path.ts:985 is the only one.** Step ids never contain `.` (guard `tv-step-id-no-dot`), **practice-step ids included**: the guard and the ≤ 40 bound run over `stepCatalogue()` and over practice ids built through `practiceStep` for the longest base and a 3-digit unit number (26 + `~u123p2` = 33). Fixture **`tv-step-session-sessions-count`**: two `step` sessions of one topic count as 2 sessions; one session counts as 1; a `step` and a `quick` session of different topics never merge; two practice-step sessions (`~u12p2`) count as 2. Fixture **`tv-practice-step-resume`**: a practice step left after 2 answers resumes with the same id and mode (LT §6.2's resume rule reads `stepOf(sessionId).mode`).
- **`step-` checked against the server:** 5 + 6 + 1 + 40 + 1 + 8 = 61 ≤ 64 with the guarded 40-character step id (the longest on HEAD is 26, so 48); the encoding keeps the length. The lesson id stays `topic`. No server migration is needed.
- **Open path:** `openGenerated` gains `extra.sessionId`; the path-step open passes `` `step-${how}-${step.id.replaceAll(':', '.')}-${Date.now().toString(36)}` ``; Lesson uses it, and the slot and `SavedSession` keep it, so a resumed session keeps its id and mode (LT v2.6 §6.2). A `step-*` row with lesson `topic` stays `ear`.
- **Parity:** `tv-kind-parity-sql` and `tv-test-session-parity` enumerate `step-pquick-topic.intervals-all.3-mi9xk2a1` and the practice-step id `step-step-topic.intervals-all.3~u12p2-mi9xk2a1`; `tv-step-session-parity` checks `stepOf` (and its decode) on valid and malformed ids (a colon inside, a bad mode, a short ts36).

#### 4.2.1 The session state: `activeRun`, `pendingResult`, `endRun()`, `detachRun()`, `xp-carry` (canonical)

**Main-session decisions (rounds 23–25).** The session state is **two objects, each in one ref**. `activeRun` holds everything read only on its own take screen and ends by **one route rule**; `pendingResult` holds only results whose readers run on **non-take** routes, and is never ended by a route change.

- **`activeRun`** = `{ origin, label, tally, drillFrom, chartQueue, pathTech, measuredStep, rep, stepId, startedAt } | null` (`runRef`). **`stepId`** is the path step the run serves, set by every start that opens a step (`openPathStep`'s tech, measured, `drills` game and checkpoint branches; `practiceMissing`). `origin` is the run's take screen; `label` the row's lesson id; `tally` = `{ takes, clean, xp }` (today's `drillSession` + `drillSessionXp`); **`measuredStep`** the licks / transcription path step; **`rep`** the drill-kind repertoire reference (today's `repOpen` of kind `drill`). **Labels:** the path step's `tech:<level>`, `checkpoint-tech`, `technique-assign`, `licks` / `transcribe` (`leaveMeasured`), `technique-songs`, `runQueue`'s **`repertoire-melody`** / **`repertoire-voicings`** / **`repertoire-comping`** (by the run's kind), else `technique`; the `licks` route is labelled by its section, **`mine` → `encore`**, chosen **per section switch**: `LicksRoute`'s own `hashchange` listener (the switch is a `location.replace`, LicksHead.tsx:48, seen only there) calls a new prop **`onSection(prev, next)`**, which App routes to the run: a library ↔ Mine switch writes the tally so far under the old label and sets the new one; a switch to or from **Challenges** (no takes) keeps the label; a switch to or from **`transcribe`** (Ear steps) is **ignored** by `onSection`, since it routes to `transcribe-coach` and the route rule's paired move handles it, so the two listeners never double-fire; a licks step's `measuredStep` stays with the run across the switch (a later own exit or `endRun()` ends it). The `repertoire-*` labels are kind **`technique`** (drill practice; `durationMs` = the run's laps + the tail).
- **`pendingResult`** = `{ pendingStep, checkTech, repOpen }` (`pendingRef`): `pendingStep` for the non-take kinds (lesson, game, vocal, check, test-out), `checkTech`, and `repOpen` of kind **`session` / `chart`** only, which now stores its **way**: `way: { k: 'topic', topic, level } | { k: 'vocal', level }` for `session`. **Set** by the flow that opens a step or piece (`openPathStep`, `startCheckTech`, `openRepWay`); a `tech` step's `pendingStep` is set **only in the mini-lesson gate's `then`**, so a dismissed gate leaves nothing pending. **Stale-piece guard:** Charts' `onImprov` scores `repOpen` (chart) only if `engineArg(location.hash) === pieceKey({ kind: 'rep', course: rp.course, id: rp.id })` (the address `repertoire/chart/rep:<course>:<id>`; `pieceKey(rp)` would give `chart:<id>`). `noteRepSession` scores `repOpen` (session) only if, for a **topic** way, `r.lessonId === 'topic'` (every topic lesson's id, topicKit.ts:96) and the lesson's slot key is `topic:<topic>:<level>` (or its item ids `<sessionId>:<topic>-<i>` name the topic); for a **vocal** way, `r.lessonId === vocalLessonId(level)`, a shared export that Vocal's writer (today the inline expression at Vocal.tsx:1132) and this guard both use. Fixtures `tv-rep-topic-session-scores`, `tv-rep-vocal-session-scores`, `tv-rep-chart-score` (positive) and `tv-stale-chart-repopen-no-score`, `tv-stale-session-repopen-no-score`. **Cleared** by its own reader once the result is noted (`notePathResult`, `noteGameStep` / `tierFor`, vocal's `onProgress`, `noteRepSession`), by the next step or piece start, or by these **deliberate drops** on HEAD: Drills `onFullPractice`, Lesson `onHideTopic`, Lesson `onFullPractice`, and `openPathStep`'s own nulls before a new step. Never by a route change (§0.5).
- **When a run ends by `endRun()`** (the abandon path), its fields go with it, **the `pendingStep` whose id is `run.stepId` is dropped too, whatever its kind** (tech; `drills`, licks or transcription game; checkpoint: every step a run serves has its only reader on the run's screen or in its own exit), and the take-screen UI refs **`transcribePiece`**, **`lickReview`** and **`lickOpen`** are cleared **if owned by the ending run** (each carries its run's `startedAt` as owner when set; starts call `endRun()` before setting them, so a value set for the next run survives; a ref set while **no run exists** (`stepHome`'s `lickOpen` before `go('licks')`, `repAction`'s `transcribePiece` before `go('transcribe-coach')`) is **adopted** by the default run `onRoute` creates next). **`detachRun()` writes nothing and drops nothing**: it moves the step to the own exit. So a stale licks / transcription step or drill repertoire reference can never take over a later free session.
- **Field rule.** Every field is set only by a start (or the flow that opens a step or piece) and consumed only by its reader, a listed drop, or its run's end; `tally` changes only by takes; `label` / `origin` change only on the paired Licks move. `tv-run-single-object` checks statically that the run fields live only in `activeRun` and the pending fields only in `pendingResult`.
- **`endRun()`.** If there is a run with `tally.takes > 0`, it writes the row: iff `run.drillFrom === 'repertoire'` **and `run.rep` is set**, `repResult` for that piece; **otherwise `techResult(run.label, takes, clean)`** (BADGES v7 §1.1's `tech-<course>-<ts>`), so a repertoire run without a drill reference (every `runQueue` melody, voicing and comping run) still writes its row, and the ledger's run laps go into that row's `durationMs` instead of leaking into the next `xpCounted` row (a HEAD bug, practice.ts:242–267). With 0 takes and `tally.xp > 0` (Licks `onUsed`), it writes nothing: that XP is already in `openTakeXp`. Then it drops the run as above.
- **`detachRun()`** (named so as not to collide with practice.ts:242's ledger `takeRun`). Returns **`{ run, step }`** (the run, and the `pendingStep` whose id is `run.stepId`, if any), sets `runRef` to null **without writing**, and **clears `pendingRef.pendingStep`** for that step, so the exit either consumes it or discards it and nothing stays pending. **Every own exit detaches once, at its entry, and passes both down**: `drillQueueDone(run, step, takes, clean)` (and its repertoire branch, which applies the same `run.rep` / `techResult(run.label)` choice), Drills' `onBack` (which dispatches to `drillQueueDone(run, step, 0, 0)` when `run.drillFrom` is set), `tasteDrillsDone(run, …)`, `realDrillsDone(run, …)`, `leaveMeasured` (which records its own measured stars as today, then calls **only `creditWorkout(p, step, stars !== null && stars > 0)`**; on a lick step those stars are the **Path stars mapped from `lickStatus(l, inst, items)`** (PM §5.1 (a), v12.5 A-TV-2: 0 only when the status is new), so it credits exactly when the lick is not new, so a licks or transcription step opened from a workout block credits the block, with the step id only when its measured rule passed; it goes to **`workoutrun`** when the step was opened by `runCurrent` (`workoutPending` set), else `path`), `onTestDone`, Encore's and Songs' `onBack`, `onFullPractice`. The later `go()` finds no run, so it can neither end it nor write it twice (`tv-own-exit-no-double-row`). The exit uses `step` for the closing sheet (`pathSheetFor`) and the credits. **`creditWorkout(p, step, credited)`** is the workout half of `notePathResult`, split out: `noteWorkoutResult(p, credited ? step.id : null)` behind the same `after` guard (`lastR.sessionId !== step.after`). **Exits that score their own step call only `creditWorkout`**, with `credited` = their **own** stars > 0: `drillQueueDone`'s `drills` game branch (its rule, :2615–2621: ≥ 0.8 → 3, ≥ 0.5 → 2, ≥ 3 takes → 1, from `max(takes, run.tally.takes)` / `max(clean, run.tally.clean)`, as `techResult` does, so Drills Back after 4 takes records them) and `leaveMeasured`. **The checkpoint branch passes `null`** (minutes only): a questions-first checkpoint's id credit comes from the questions' `notePathResult`, and a tech-only checkpoint from a workout books the block's minutes; so the block gets one `addSession` (fixture `tv-checkpoint-workout-once`). **Guards:** `creditWorkout` runs only inside the written row's `then`, never with the current `progress` when `techResult` returns `null` (so a null step can never book an older, unrelated `lastR`); `endRun()` clears `workoutPending` for a run opened by `runCurrent`. **Route and sheet:** the tech, `drills` game and measured exits all go to `workoutPending ? 'workoutrun' : 'path'`, and set `pathSheetFor` only when they go to `path`. **The tech exit** calls `notePathResult(p, step)`, which credits the workout and returns before the star half (`ps.kind === 'tech'`). **A `drills` game, licks or transcription step is never scored by `stepStars`**, so `times` rises once and the workout's step credit follows the step's own stars. **A passed `null` step means no step**: no step read, and the workout credit only with a null id; exits never call `notePathResult` for a free run (fixtures `tv-leave-measured-back-no-stars`: a licks step from a workout block, its screen's Back (which reports the measured result through `onPathDone`): the step's stars = the Path stars mapped from `lickStatus` (PM §5.1 (a); `lickStars` is retired), never `stepStars`' 3, and one `addSession` carrying the step id iff those stars are > 0; a variant with takes below the target tempo and fewer than 3 started keys gets 0 stars and an `addSession` with no step id; `tv-drills-game-workout-once`: a `drills` game step from a workout block, 3/5 clean, Done: 2 stars, `times + 1`, one `addSession` with the step id, the step not offered again). **`notePathResult(p, step?)`**: without `step` (Lesson and Vocal `onProgress`) it reads `pendingResult`, **and **while `activeRun` is set it makes no step read and no workout credit at all** (it skips `noteWorkoutResult` too; the run's own exit owns both credits), skipping in any case a `pendingStep` whose id is `activeRun?.stepId`** (that step belongs to the live run, and only `detachRun()` hands it out, so a Vocal level sung on a Drills › Voice detour never credits or consumes it; fixture `tv-vocal-detour-keeps-step`: a path `drills` game step → Drills › Voice → a Vocal level at 6/6 → Back → 4 takes → Done: the stars come from the takes, the closing sheet shows, the Vocal row credits nothing; **workout variant**: Today › a path block opens a `tech` step whose items are seeded so the level's measured rule passes → Drills › Voice › a Vocal level → Back → 3 takes → Done: one `addSession` for the block, carrying the step id, and the step is not offered again; if the rule does not pass, the one `addSession` carries no step id and the step may be offered again, by design, N12); with it, both of its reads (`ps0` for the workout credit, `ps` for the stars) use the passed step, so a step opened while the write resolves can never receive this row's credit (fixture `tv-detach-keeps-step-for-exit`).
- **`allowed(run)`**: its `origin`; any tool route (`TOOL_ROUTES` = :1261's `toolFrom` set: Tuner, Metronome, Drone, Groove, Slow down, Chord finder / builder, `vocal`, `learned`, `charts` for Improvise; plus `mixer` and `singalong`); and the paired screens `licks` ↔ `transcribe-coach` (the Licks "Ear steps" tab; the move writes the tally so far under the old label, then updates `origin` and `label`, the label by `licksSectionOf(location.hash)` with the default-run rule (`mine` → `encore`), keeping `measuredStep`). Overlays (the practice log, the mini-lesson, the opener) are state, not routes.
- **The rule.** On every route change, `onRoute(prev, next)`: if there is a run and `next ∉ allowed(run)`, `endRun()`; then, if `next` is a take screen and there is no run, **create the default run** (`origin = next`; label by route and section: `drills` → `technique`, `songs` → `technique-songs`, `licks` → `licks` or `encore` for section `mine`, `transcribe-coach` → `transcribe`, `encore` → `encore`). A new `routeRef` supplies `prev`, updated synchronously by `go()`, `onHashRoute` and the route effect. **`go()` calls `onRoute` with the route it actually sets** (`go('encore')` sets `licks` / `mine`, so one `licks` run labelled `encore`). `onHashRoute` resolves `#/play` to `routeRef` when that is `lesson`, `game` or `duelplay`. The route effect is the catch-all for direct `setRoute` sites, and **on mount it calls `onRoute(null, initialRoute)`**, so a cold start or reload on a take-screen address gets a default run. `onRoute` never runs inside a state updater, is idempotent, and is reached from the once-registered `onHashRoute` through `onRouteRef.current`.
- **Session starts.** **Every site that sets a run field is a session start**: it calls `endRun()` first, then `startRun({...})`; the flow that opens a step or piece sets `pendingResult` itself. By function: `startCheckTech`; `openPathStep` (ladder tech step, measured step, path `drills` game step, checkpoint); `practiceMissing` (the what's-missing sheet's path `tech`); `openRepWay`; `runQueue`; the chart and checkpoint queues; `practiseThis` → `runTargetBlock`; Drills' `onPractiseThis`; `openBlock`; the assignment starts; charts' `onDrill`; `openTechTest`, `openPlacement`, `openVoiceTest`; the palette topic hit; `openDepthLink`; the placement's technique section; Insights' key skill; `openDrillItem` / `actOnPlateau` (diary / plateau card); **`startTaste`**, **`startReal`** (the course-start taste); StyleCards' **`onGroove`**; DrumImprov's **`onLevel`**. `onFullPractice` detaches, writes the step's row (crediting no step; `notePathResult` is not called), then starts a default `drills` run for the key page.
- **A gate's late `then`.** A start behind a mini-lesson gate (`openPathStep`'s tech branch, `gate(…)`) creates its run and its `pendingStep` only in the gate's `then`. HEAD's gate always runs `then` (`MiniLessonPlayer` has only `onFinish`; the opener's Start and Skip both continue), but it can run late: after a reload, or after an OS Back while the overlay is open. So **`then` starts the step only if the route is still the opener's**; otherwise nothing is started or left pending (fixtures `tv-gate-dismissed-ends-run`, `tv-gate-dismissed-no-pending-step`: **Back while the overlay is open**, where `mini` stays set and `onFinish` runs `then` later; a reload variant only as a smoke test, since the `then` closure is gone after a reload).
- **Consequences.** A tool's Back to anything outside `allowed` ends the run. An abandon to a different take screen ends the old run under its own label. Path lessons, games, test-outs, vocal steps, topic / vocal / chart piece sessions keep their credit through `pendingResult`. Free practice writes its rows through default runs; repertoire queue runs write theirs under `repertoire-*`.
- **Licks `onUsed`** (:4801–4804) adds its 1–8 XP to `openTakeXp` and the device XP when it adds it to `run.tally`, so an `xpCounted` row's subtraction matches.
- **`xp-carry` companion rows.** Every `xpCounted` writer (`techResult`, the repertoire branch, `endRun()`) whose session XP `A` exceeds its row's cap `C` (`xp ≤ 20 × total`; a `rep-*` row's cap is 200) writes the excess as companion rows: lesson **`xp-carry`** (`reward` kind, in `XP_ONLY_IDS` with `test-xp`), session **`xpc-<main sessionId>-<i>`** (deterministic; never matches `techOf` or `testOf`), one row per ≤ 1 000 XP of excess, `total = ceil(part / 20)`, `first_try` 0, **no `items` and no `durationMs`**, the main row's `course` and `completedAt`, `xpCounted: true`; never through `payBonuses`; the writer's promise resolves after all its rows; `bookResult` skips them (N2). **Order:** the SQL reward set with `xp-carry` (`toneturn_result_kind` and the four server readers) is migrated **before** the client release that writes companion rows. `unit-mastered` keeps its own rule (`total = max(n, ceil(xp / 20))`, never over the cap, no companion).
- **Fixtures:** `tv-drill-exit-android-back-row`, `tv-drill-exit-onwhere-row`, `tv-session-start-flushes-tally`, `tv-flush-stale-rep-open`, `tv-flush-lesson-id`, `tv-path-tech-step-credits-workout`, `tv-checkpoint-tech-only-opens`, `tv-checkpoint-questions-then-tech`, `tv-tool-detour-keeps-run` (in-app and OS / browser Back), `tv-sidebar-tool-keeps-run`, `tv-tool-detour-abandon-writes-and-clears`, `tv-tool-to-other-take-screen`, `tv-session-start-after-detour-label`, `tv-session-start-tally-zero`, `tv-placement-from-sidebar-writes-first`, `tv-take-screen-switch-keeps-step`, `tv-practise-this-keeps-old-label`, `tv-onused-zero-takes`, `tv-licks-onused-xp-once`, `tv-row-xp-cap-consistent`, `tv-row-xp-cap-rep-drill`, and the reviewer's four: **`tv-tool-chain-back-clears`** (path tech A → Metronome → Tuner → the Tuner's Back: one `tech:<A>` row, and a later lesson credits nothing), **`tv-transcribe-tool-back-clears`** (a transcription path step → Metronome → its Back: one row; `measuredStep` ends with the run), **`tv-take-to-take-clears`** (path tech A → Sidebar › Licks → Sidebar › Home: two rows, the second `licks`; nothing credited to A), **`tv-rep-drill-to-licks-label`** (a repertoire drill run → OS Back to a Licks address: the drill row through the repertoire branch, the Licks row `licks`); plus `tv-songs-sing-writes-songs-row`, `tv-run-single-object` (a static check: the run fields exist only in `activeRun`, the pending fields only in `pendingResult`); and for round 24: `tv-path-lesson-step-credits`, `tv-path-game-step-tier-and-stars` (path → `rush-scale`), `tv-testout-credits`, `tv-path-lesson-resume` (left mid-way, resumed through Home's continue card: credited), `tv-checkpoint-resume-credits`, `tv-rep-topic-session-scores`, `tv-rep-chart-score`, `tv-free-drills-writes-row` (Practice tab → Drills → Back: one `technique` row), `tv-free-licks-writes-row`, `tv-free-songs-writes-row`, `tv-default-run-from-route`, `tv-full-practice-splits-row` (the step's `tech:<level>` row, crediting no step, then a fresh default run on the key page), `tv-own-exit-no-double-row`, `tv-stale-measured-step-free-licks` (licks step → Home → Licks tile: free level, no stars for the step, back to the arcade), `tv-rep-drill-zero-takes-no-stale` (drill way of X with 0 takes → Home → a melody `runQueue` of Y: nothing written for X), `tv-rep-melody-queue-writes-row` (piece page → Melody → 3 takes → Back: one `repertoire-melody` row whose `durationMs` is its own laps; the next row's `durationMs` holds none of them), `tv-cold-start-default-run`, `tv-gate-dismissed-ends-run`, `tv-encore-label-from-section`, `tv-note-path-result-captured-step`, `tv-taste-start-is-start`, `tv-detach-keeps-step-for-exit` (a path `drills` game step, 4 takes, Done: its stars are recorded; for a tech step, the workout credit too), `tv-stale-chart-repopen-no-score`, `tv-stale-session-repopen-no-score`, `tv-gate-dismissed-no-pending-step`, `tv-endrun-clears-ui-refs` (only refs owned by the ending run), `tv-stale-licks-step-no-lesson-credit` (licks step → Home → a Practice-tab quiz at 6/6: the licks step gets no stars), `tv-drills-game-back-stars` (a path `drills` game step, 4 takes, Drills Back: stars recorded, nothing pending), `tv-leave-measured-null-no-pending` (`leaveMeasured(…, null)` leaves no step pending), `tv-full-practice-no-pending`, `tv-rep-vocal-session-scores`, `tv-licks-section-switch-label`, `tv-row-course-comp-improv`, `tv-vocal-detour-keeps-step`, `tv-ui-ref-adopted-by-default-run`, `tv-licks-transcribe-tab-single-write`, `tv-vocal-detour-keeps-step-workout`, `tv-leave-measured-workout-credit`, `tv-leave-measured-back-no-stars`, `tv-drills-game-workout-once`, `tv-checkpoint-workout-once`, `tv-workout-exits-route-consistent`.

- **Code size (estimate).** A refactor of App.tsx state into two objects. App.tsx (5 519 lines) has about **205 `.current` references** to ten fields (the nine below plus the new `stepId`, 0 references on HEAD) (`drillFrom` 57, `chartQueue` 41, `drillSession` 27, `pendingStep` 24, `drillSessionXp` 22, `repOpen` 11, `checkTech` 10, `pathTech` 7, `measuredStep` 6), mostly mechanical; about 40 start sites become `startRun({...})` or set `pendingResult`; `onRoute`, `allowed`, `detachRun` and the default run are about 80 lines in a new `engine/activeRun.ts`, unit-testable without React. Roughly **300–400 changed lines in App.tsx**, about 120 new lines, and about 300 lines of tests.

#### 4.2.2 Writers no other spec owns (zoom-out decision 10, M2, M8; canonical)

A-PM-3-style entries: what each writer books, and what it never reaches. "Level evidence" means Path ✓, `secured`, `subEvidence`, the Ear frontier, `EarTrial` and any axis rank (PM §3A.1's source rule).

- **Custom drills** (DrillCreator; family `custom`, engine/drills/types.ts:107). **DrillCreator's play action is a session start** (§4.2.1: `endRun()`, then `startRun({ label: 'technique-custom', … })`), so takes go through `App.take()` inside a run labelled **`technique-custom`** (kind `technique`): XP, minutes (ledger `technique`), streak, league and Momentum, as **effort only**. Family `custom` maps to **no axis** (SM), so it gives no level evidence and no rank; DA counts it as no axis "fed". Fixture `tv-custom-drill-effort-only`.
- **Sing-along** (SingAlong.tsx), **Recordings** and **TakeReview**: **tools that write nothing** (no row, no event, no XP); clock kind `tool`, excluded from minutes. `singalong` is in `TOOL_ROUTES` (§4.2.1). Fixture `tv-singalong-no-write`.
- **The chord and cadence builder** (a tool, App.tsx:4981–4983). **No row, no XP, no level evidence**: it calls `recordGame2('cadence-builder', score, undefined, detail, { src: 'tool' })`. **`recordGame2` gains `opts.src`; with `src: 'tool'` it skips `bookGameRun` (so no `game` lap overrides the screen's `tool` clock, practice.ts:220, :282), `statsAfterEvents` and `snapshot` (progress.ts:1218–1225)**, and only records the tagged events (internal Elo only, PM §3A.1) and the bests. Its time stays clock kind `tool`, never measured (binding Q3). The "counts like a game (ratings, XP, path evidence)" comment goes. Fixture `tv-cadence-builder-no-evidence`: no `game` lap in the ledger, no `statsDays` change, no snapshot write, no row, no level evidence.
- **The progression puzzle** (ProgPuzzle). Its local `markPracticeDay` (App.tsx:4758–4759) is **replaced by a `games` row**: written by a new store method **`recordPuzzleSolve(pts, course)`**, which applies the games daily cap (`gameXpDays`) and the `complete:<sessionId>` idempotency without any tier state: lesson **`game-prog-puzzle`** (kind `games` by the `game-*` rule), session **`game:prog-puzzle:<yyyymmdd>`** (no course: the first solve of the day counts **across all courses**), **`firstTry` 0 and `total` 2** like every game row (first_try 0 keeps games out of good sessions and perfect counts, progress.ts:943), **XP = min(20, the day's remaining games XP)** for a solve with pts > 0, no `durationMs`, no rating events. **Its minutes:** the `puzzle` route's clock kind moves from `lesson` to **`game`** in `ROUTE_KIND` (practiceTime.ts:52), so the screen's time lands in ledger `game` ("Other measured practice"), never an Ear bucket. **A 0-point solve writes nothing, and so does a solve on a day whose games XP is already used up** (its time still counts through `dev`). The **first** solve of the day is the row; a later solve that day, or a second device on the same day, adds nothing (`complete:<id>` locally, the server's unique key): accepted. So it reaches XP, league, streak (games count) and the teacher's "Other measured practice", and never level evidence. (TV's `weekly-puzzle` id is a different writer and stays `ear`.) Fixture `tv-prog-puzzle-row` (one row a day across courses; no `lesson` bucket from the puzzle screen; nothing on a capped day).
- **Perform, folded in (M2).** The Perform tab is **removed**, and each part moves to the writer that owns its skill:
  - the **inner clock** → Time takes through `App.take()`, in each course's time drill: keys `k-rhythm`, guitar `g-rhythm`, bass `b-time`, drums `d-time`, voice `v-time` (`time-fresh` per PM §3A.1; `d-time` never qualifies there);
  - **MIDI reading** and **guitar from tab** → sight-reading drill takes (`page-sight` families, `k-read` / `g-reading`);
  - the **improvisation** tab → Improvise (ImprovStudio rows `improv:<course>:<kind>:<b36>`; its `perform-<b36>` vocab booking goes with it);
  - the **backing** tab → the chart player (play-along backing is playback only and writes nothing).

  Its **local-only events are retired**: the four raw writers (Perform.tsx:230, :354, :530, :637) are deleted, and the events they left on a device are dropped by a one-time local cleanup keyed on **`^(improv|read|guitar|clock):\d{13}$`** (no users, no notice). Verified against every writer in src/: only Perform.tsx:230, :354, :530, :637 produce a prefix followed by bare 13 digits; Improvise's `improv:<kind>:<b36>` (rotationSheet.ts:287, `improv:<course>:<kind>:<b36>` after the rewrite) and the chart player's `improv:chart:<ms>` (App.tsx:4975) do not match, and `itemKey`'s `improv:<n>` (itemAssigns.ts:62) is an assignment key, not a rating event. Fixture `tv-perform-folded` seeds an `improv:keys:scale:<b36>` and an `improv:chart:<ms>` event and asserts both survive while a `clock:<13 digits>` event goes.
- **A teacher-set placed start (M8).** A teacher sets **where a student starts** in a course area, never the level:
  - **Write:** `toneturn_teacher_set_start(p_student, p_course, p_area, p_level)` (§4.3, validated there) stores a row in `toneturn_teacher_starts`, **its own table**, never the student's `ax:` row. The student's client reads its own rows at sync (RLS `student = auth.uid()`, §4.3) and folds each into `placedTier[area]` as **`{ t: <level's tier>, src: 'teacher', at }`** through `mergePlaced`, **only for an area that is a known axis of the course** (others are skipped), one record per area whoever set it, so the 24 KB `ax:<course>:store` row can never overflow from teacher starts.
  - **Teacher's view:** `teacher_student` serves `starts[*] = { course, area, level, at, status }`, with `status` read by that definer function from the student's `ax:<course>:store` row in `toneturn_drill_items` (SM §4.8): **`applied` iff `placedTier[area].src = 'teacher'` and `(rec->>'at')::timestamptz = s.at`** (the RPC stores milliseconds, the client folds `new Date(at).toISOString()`, the comparison casts to timestamptz), else `replaced`. So Z2 never shows "Placed" after a measured test, and of two teachers' starts for one area only the latest `at` reads `applied`.
  - **After the student leaves:** the rows stay and keep folding as a prior until a measured record replaces them, but the teacher can no longer edit them (the RPC needs `can_read2`) or read them (`teacher_student` needs `can_read`; the table's RLS admits only the student).
  - **Record class:** LT's **prior** class (`isPrior` counts `'teacher'`, beside `migrated` and `self`; adopted in LT v2.6): the first measured test (`src: 'test'` or `'n1l'`) replaces it, and it **never replaces a measured record** (a teacher start arriving after a measured one is ignored). Among priors, the latest `at` wins.
  - **Shown** as **"Placed: Level N"** on the student's path and in the teacher's Z2, never as the level: the level stays PM's (`axisRanks`, promotion rounds).
  - Fixtures `tv-teacher-start-prior` (a teacher start, then a level test: the test's record; a start folded and synced back reads `applied`), `tv-teacher-start-never-over-measured`, `tv-teacher-start-not-level`.

### 4.3 Server changes (dry-run first)

Every function here is `security definer`, `set search_path = ''`, revoked from public and anon, and granted to `authenticated`, unless it is marked internal (then it is revoked from `authenticated` too).

**Migration `20270102000000_toneturn_teacher_view_0.sql` (phase 0; after SOCIAL S0 `20270101000000`, before S1 `20270103000000`, SOCIAL v2.1 round 1 B2).** SOCIAL v2.1 owns the final body of every social function (`toneturn_friends`, the league, week XP, `class_board`, `class_settings`, `quest_view`, the feed, `practised_on`); phase 0 does not redefine them, and TV keeps only the helpers SOCIAL calls (`toneturn_result_kind`, `toneturn_measured_minutes`, `toneturn_week_measure`, the floors, `can_read`, `toneturn_shown_streak`, `toneturn_streak`):

| Object | What |
|---|---|
| **`lesson_id` CHECK (R1; round 19 R2) — DONE LIVE** | Migration `20261220000000_toneturn_lesson_id_prefixes.sql` (dry-run, then applied, 2026-11-30) changed `toneturn_lesson_results_lesson_id_check` from `^[a-z0-9]+(-[a-z0-9]+)*$` to **`^((log|tech):)?[a-z0-9]+(-[a-z0-9]+)*$`**, still ≤ 40 characters. It admits `log:*` and the path technique steps' `tech:<level>` ids (all 1,815 fit, max 20 characters). Refused `tech:` rows re-send once, like the `log:` backlog below. Until phase 0's readers ship, the server streak and `week_xp` count `log:` rows (accepted, §0.5). Fixture `tv-tech-step-row-accepted`. The other live checks already admit log rows: `xp ≤ total × 20`, total 1..50, `first_try ≤ total`.<br><br>**Readers of `lesson_results`** (all 9 live), and what each does with `log:` rows:<br>• `week_measure`, `class_board`: they already exclude `log:%`, and move to the kind helper;<br>• `streak`, `practised_on` (minor 3; round 6 minor 1): **only the results branch changes**. **One rule with the client, by result kind (rounds 7–8 R4/R2; owner 2026-12-01):** a day counts if it has a result row whose `resultKind` is **not `reward`**, or a `dev.practised` day. So game rows count, and so do piece-coach rows (session `piece-*`), level-test rows (`test`) and practice-log rows (`self`, every session `log-*` / `log:*` row). The `toneturn_daily_results` and `toneturn_streak_days` (freeze / repair) branches stay as they are. On the client, `streakDays` and `addSessionStats` use `countsForStreak` (not `reward`). They count game, test and log rows and skip XP-only rows. Client-only sources (accepted, stated gaps; each is a test case):<br>• purchases (`streakState`);<br>• memory-game `g:` events;<br>• `stats.days` from "five answers in" (App.tsx:4283), and `withSessionRecord` (progress.ts:1420) (a solved progression puzzle is no longer one: it writes a `games` row, §4.2.2).<br>Their server counterpart is a result row or `dev.practised` (5 measured minutes). Below that they are client-only streak days.<br>The teacher's **practice day** (§4.2) is a separate definition: lone game, test and log rows do not make one.<br>**Since v22 (R3b), the teacher and friends read the student's reported `streak` snapshot field (§4.2); this function is the fallback for old clients.** Test `tv-server-streak-matches-client` checks the **reported value** against the client's `streakState`, and for the fallback enumerates: a game day; a piece-coach day (counts); a **practice-log `log:piece` day (counts, owner 2026-12-01)**; another practice-log day (counts); an XP-only day (does not count); a daily-challenge day; a freeze day; **a placement-only day and a `technique-test`-only day (both count, owner 2026-12-01)**; old student clients that still count placement days and book them as `lesson` (into `legacyMin`), as **expected divergences for one release**; and the client-only cases above, as expected divergences. **Affected readers:** `toneturn_friends`, `toneturn_my_classes`, `toneturn_due_reminders` (it calls `toneturn_streak`), the digest, and the three live callers of `toneturn_practised_on`: **`toneturn_duets_view`** (duet streaks), **`toneturn_gift_send`** and **`toneturn_nudge`**. The test adds a duet-streak case;<br>• `friends`: owned by SOCIAL v2 §3.1 (no lessons count); XP counts `log:` rows, as the client's XP does;<br>• `week_xp` (league): counts log rows' XP. The **practice log** pays no XP (owner 2026-12-01: `logXp` returns 0; before, it was capped at 20 a day); piece-coach rows (`log:piece`) take XP from `xpOfChannel`, and the off-app block has XP 0. So league XP rises once these rows are accepted. The cause is that they were refused, not new XP (minor 2);<br>• `my_classes`: moves to the kind helper; `done` counts only matching lesson ids;<br>• `digest`: moves to the kind helper (self minutes apart; never sessions);<br>• `class_vocal`: filters vocal ids, so it is unaffected.<br><br>**Backlog.** `syncProgress` retries every row the server lacks. So on the first sync after the migration, each device re-sends its refused log rows **once**, with `created_at` = now. What happens to them:<br>• pre-cutoff rows stay out, by the cutoff floor;<br>• post-cutoff rows reach the student's other devices through `rebuildProgress`, so practice-log XP (paid before owner 2026-12-01) becomes consistent across devices;<br>• under R2 they never enter closed board weeks.<br><br>Tests: `tv-log-row-accepted` (against the real constraint, in the dry run), `tv-log-readers` |
| `toneturn_result_kind` | the kind table (internal, immutable) |
| `toneturn_measured_minutes(p_user, p_from, p_to, p_tz)` | §4.2 → (day, kind, minutes, unknown_rows, self_minutes, practised) (internal) |
| `toneturn_join_floor(p_teacher, p_student, p_membership_only boolean default false) returns date`, and **`toneturn_class_floor(p_class, p_student) returns date`** (R2: the student-local date of `joined_at` in *that* class; NULL when not a member; never `share_history`) | **Precedence:**<br>• no current membership → **NULL**, whatever `share_history` says;<br>• else, `share_history` on and not `p_membership_only` → the cutoff date;<br>• else → the student-local date of the current earliest `class_members.joined_at` over the teacher's classes.<br><br>**Stated consequences:**<br>• the join day counts whole, so its pre-join hours are visible;<br>• moving from class A to class B of the same teacher (leave A, join B) resets the floor to B's join and loses A's history.<br><br>Both are stated in the student's disclosure sheet (internal) |
| `toneturn_teacher_can_read2(p_teacher, p_student)` (internal); `toneturn_teacher_can_read(p_student)` = `can_read2(auth.uid(), p_student)` | All of:<br>• a `teacher_students` row (p_teacher, p_student) with status ≠ 'left';<br>• a current `class_members` row in a class of p_teacher;<br>• a non-NULL floor.<br><br>The 2-argument form serves the anon digest, where `auth.uid()` is NULL |
| Floors everywhere | written as `day >= coalesce(floor, 'infinity'::date)`, so a NULL floor denies |
| `toneturn_teacher_set_student` (replace) | **refuses any change to a `left` row**. It never writes `share_history`. Only `enroll_on_join` sets `left` back to `active` |
| `toneturn_enroll_on_leave`, `toneturn_enroll_on_class_delete` (replace) | both set `share_history = false` when they set `left` |
| `toneturn_class_vocal` (replace) | `can_read` per student; rows only from the student's floor; `name` from `toneturn_student_name` (the per-teacher name), not `display_name`; consent per §4.1. Old clients keep calling it and now get floored data. The move to `toneturn_student_name` is guarded by SOCIAL's `social-no-display-name`, which no longer allow-lists this function (A-SOC-TV-5) |
| `toneturn_class_comment` (replace) | requires `can_read` for the submission's student |
| `toneturn_snapshot_project(p_data, p_view, p_seen jsonb)` | key whitelists from `toneturn_teacher_fields`; a gate's leaves only when `p_seen -> g::text ->> 'hash'` = `toneturn_teacher_gates.hash` (§4.1); clamps the §4.2 bounds; folds `dev` (never device ids, `seq` or `srvAt`); fills `minutes` from `measured_minutes`; computes `mix` from stored `chTakes` (§4.4) (internal) |
| `toneturn_class_snapshots` (replace) | `can_read`; day ≥ floor; carries areas forward (§4.4); returns `snapshot_project(…, 'teacher', seen)`, with `seen` read server-side from the student's synced settings |
| `toneturn_class_detail` (replace) | Submissions:<br>• only for `can_read` students, and only after the floor;<br>• `created_at` becomes the day string `'YYYY-MM-DD'`, which old TeacherLoop sorts (`localeCompare`) and parses without throwing;<br>• `part` is added;<br>• `minutes` is dropped.<br><br>Students gain `joined_at` as a **date** |
| `toneturn_my_classes` (replace; latest 20261219:87) | Teaching branch:<br>• named exceptions (`rating`, `rating_provisional`, `lessons_done`, `skills`, `last_active`) become null;<br>• **friend floor (N9):**<br>  – `week_xp` = `public.toneturn_week_xp_own(student)`: **the student's own week in the student's zone** (SOCIAL v2.1, owner C2; `social-week-xp-parity`);<br>  – `total_xp`, `streak`, `best_melody`, `best_rhythm`, `country`, `avatar_icon`, `avatar_color`, `course_levels`;<br>  – `has_photo` = `avatar_photo` AND not `photo_held` AND `toneturn_privacy(student, 'photo') in ('friends', 'everyone')` (under-16s get `none` through `toneturn_is_young`);<br>• `league`: not a friend field. It is read from **`toneturn_leagues`**, this week's row only; `toneturn_league()` reads `auth.uid()` and inserts rows, so it is never called for a student. **Only the current UTC week's row** is used; with no row this week, the field is null and the clause is omitted. The tier keeps its league name, Root … 13 (`leagueTiers`) (minor 1, round 6 minors 3–4);
• `course_levels`: passed through as stored, **regardless of `shareStats`** for the teacher (owner R1). **Its shape and meaning are PM's `course_levels` v2** (`{l?, u?, a}`, PM §2.10, §10.2); this spec does not redefine them. The teacher client reads `.l` (optional) and `.a[axis]` as `AreaRec` objects, and hides any non-v2 value.<br>**Payload bound (round 9 minor 11; PM v4 may allow 16 KB):** `my_classes` serves a **projection**: `.l` and `.u` per course plus `{l, i}` for each course's top two areas, ≤ 512 bytes per student. The whole per-student row stays ≤ 2 KB. The full `course_levels` comes only from `teacher_student` (one student at a time). Test `tv-myclasses-payload-bound`;<br>• `week_xp`, `total_xp`, `streak`, `league`: served **whatever `shareStats` says** (owner R1). Test `tv-profile-line-share-stats` (shown to the teacher under `'levels'` and `'nothing'`; friends follow `canSeeActivity`);<br>• `done` (per assignment): counts only completions after the student's floor;<br>• practice, floored: `days_14`, `minutes_7`, `self_minutes_7`, `last_practice_day`, `last_practice_part`.<br>All of it only for `can_read` students |
| `toneturn_week_measure(p_user, p_from, p_to, p_metric, p_tz)` — a **new overload** (SOCIAL v2.1). Phase 0 creates the 5-argument form and **does not drop the 3-argument form** (SOCIAL S1 drops it after replacing `class_board` and `quest_view`) | 'minutes' = Σ `measured_minutes`; 'clean' = Σ `first_try` over the **measured kinds** {`technique`, `improv`, `repertoire`, `ear`, `other`} (no `games`, `self`, `reward` or `test`), capped per day; **'days'** = §4.2's practice days, from the frozen `toneturn_board_days` copy, with the `created_at` ≤ week end + 1 day rule |
| `toneturn_classes.week_tz text`, `week_start smallint`, + `toneturn_class_set_week(p_class, p_tz, p_week_start)` (R6) | The teacher's client writes its zone and `weekStart` when the class is created, when settings change, and whenever either value changes. Until they are set: `'UTC'` and Monday, which is today's behaviour. **Validation:** `p_tz` must be in `pg_timezone_names` and `p_week_start` in 0..6, otherwise it raises, so an invalid zone can never break the board (minor 6) |
| `toneturn_class_board` | **Moved to SOCIAL v2.1 §3.9.** Phase 0 does not redefine it |
| `toneturn_class_settings` | **Moved to SOCIAL v2.1 §3.9.** Phase 0 does not redefine it |
| `toneturn_quest_view` | **Moved to SOCIAL v2.1 §3.10.** Phase 0 does not redefine it |
| `toneturn_class_median` | Each classmate's rows from **`class_floor(p_class, classmate)`**, the membership date in this class, never `share_history`; `snapshot_project(…, 'median')`. The join day counts whole, so its pre-join hours enter the classmates' median, an aggregate over 3 or more students; this is stated (round 7 minor 5) |
| `search_path = ''` | `class_median`, `class_median_on`, `class_set_median`, `class_snapshots`, `snapshot_put`, **`drill_items_get`, `drill_items_put`** (live: `public`) |
| `toneturn_friends` | **Moved to SOCIAL v2.1 §3.1** (it computes no lessons count, so it leaves TV's XP-only list). Phase 0 does not redefine it |
| **`toneturn_profiles_settings_union`** (round 23 R2; new, dry-run first) | A `BEFORE UPDATE` trigger on `toneturn_profiles`: `NEW.settings` gets, for each of `streakWeeklyLog`, `dailyMinutesLog`, `weekStartLog` (keyed by `from`, plus `course` for minutes) and `purchases` (keyed by `id`), the union of `OLD.settings` and `NEW.settings`, the entry with the later `at` winning; an **equal `at` keeps `OLD`**; the merged arrays are **sorted by `from`, then `course`, then `at`**, so the stored copy is deterministic. `purchases` have no `at` (streak.ts:21–28): either copy is kept by `id`, since they are identical. A missing or non-array key on either side reads as `'[]'` (`jsonb_typeof(…) = 'array'`), and a NULL `OLD.settings` as `'{}'` (moot live: `settings` is `NOT NULL DEFAULT '{}'`; kept as harmless). `WHEN (NEW.settings IS DISTINCT FROM OLD.settings)`; `set search_path = ''`; `SECURITY INVOKER` (no definer needed). Every entry becomes permanent. Clients keep pushing their whole object. Fixture `tv-streak-log-merge` reads the server row |
| **`toneturn_shown_streak(p_user uuid) returns table (cur int, alive_through date, pending_through date, run_from date)`** (internal; new in phase 0; SOCIAL v2.3) | The one reader of the reported streak. Qualifying entries: each device's latest entry (rows with day ≥ today − 22) with the student's today ≤ `greatest(aliveThrough, pendingThrough) + 1`, after the bounds (§4.2; out-of-bounds values absent). **Choice (deterministic):** the highest `cur`, then the latest `at`, then the greater device id; `alive_through`, `pending_through` and `run_from` all come from that one entry. With no qualifying entry, `cur` = `toneturn_streak` and all dates are null; with `cur` = 0 all dates are null (A-SOC-TV-1, -6). Called by `toneturn_friends` and `toneturn_duets_view` through `toneturn_day_state` (SOCIAL), `toneturn_my_classes` and `toneturn_teacher_student` (the digest returns no `streak`); the output field stays `streak`. `toneturn_due_reminders` stays on `toneturn_streak` (§0.5) |
| **`toneturn_teacher_starts`** + **`toneturn_teacher_set_start(p_student uuid, p_course text, p_area text, p_level int)`** (M8; new, dry-run first) | Table (`teacher`, `student`, `course`, `area`, `level` smallint, `at`), unique per (`teacher`, `student`, `course`, `area`). **The RPC** (security definer, `search_path = ''`) raises unless: `toneturn_teacher_can_read2(auth.uid(), p_student)` (the teacher may act for this student); `p_course` ∈ {`keys`, `guitar`, `bass`, `drums`, `voice`, `ear`}; `p_area` is one of that course's axis ids, a **fixed list in the function** (guard `tv-teacher-start-axes` against PM's `axisLabel` keys), so the areas per (teacher, student, course) are bounded by that list; `p_level` is 0..8, ≤ 7 for `voice`. It upserts with **`at = date_trunc('milliseconds', now())`**. **Read paths:** `grant select … to authenticated` with RLS **`using (student = (select auth.uid()))`** only; **no insert, update or delete grants** (writes only through the RPC). A policy expression runs with the caller's privileges, and `toneturn_teacher_can_read2` is internal, so the policy calls no function; granting it would let anyone probe who teaches whom. **Teachers read starts only through `teacher_student`** (a definer function gated by `can_read`), whose `starts[*]` carries `status` (`applied` iff `placedTier[area].src = 'teacher'` and its `at` equals the row's `at`, read from the student's `ax:<course>:store` row in `toneturn_drill_items`; else `replaced`). After the student leaves, the rows remain (a prior until replaced) but the teacher can no longer write or read them. It sets a **placed start** (§4.2.2), never a level. Fixtures `tv-teacher-start-prior`, `tv-teacher-start-rls` (a bad area, a bad course, level 9, voice level 8, a non-enrolled teacher: each refused; a student cannot insert directly; **the student selects its own rows as `authenticated` with RLS on**; **a teacher's direct `select` returns no rows**) |
| `teacher_students.share_history` + `toneturn_share_history(p_teacher, p_on)` | updates only (p_teacher, auth.uid()); a no-op without a row; reset on leave |
| **Legacy** `toneturn_snapshot_put(p_day date, p_data jsonb) returns void` (R1: **replaced in place**, `CREATE OR REPLACE`, the same signature, `search_path = ''`) | The old clients' path:<br>• merges `legacyMin` (per-kind max of `p_data.minutes`) and legacy `practised` (OR);<br>• stores the old payload's `status`, `tempo`, `keys`, `ladder`, `stuck`, … as **non-live, stamp-0 units** (round 7 minor 3). Any `v: 2` unit beats them, so an old-client-only student still has area rows;<br>• never touches a `dev` entry;<br>• the same day window, cutoff floor and `board_days` update rule (§4.4);<br>• its own rate counter: **3 000** per user per UTC day (an old client pushes about 4 s after each booking). Beyond that, the day's later minutes are lost for that client; this is stated.<br>**Migration:** the 8 live v1-shaped rows are converted the same way (`minutes` → `legacyMin`, `practised` → legacy `practised`, the rest → non-live units).<br>Test `tv-old-snapshot-put-merges`: an old push after a `v: 2` push leaves every `dev` entry and `v: 2` unit unchanged; its minutes show as `legacyMin` and its areas as non-live units |
| `toneturn_snapshot_put(p_dev, p_day, p_data) returns jsonb` (a **new overload**: a different argument list, so `CREATE` succeeds with no DROP; grants issued) | Day window: [student-local today − 2, today + 1], and ≥ cutoff.<br>Merge and trim per §4.4; also updates `toneturn_board_days` until its `freeze_at`. Returns `{trimmed, seq}`.<br>**Rate (minor 7):**<br>• backstop cap: 1 000 calls per **(user, device)** per UTC day, counted separately for day and item rows;<br>• the client coalesces to ≤ 1 put per row per 30 s, plus `pagehide`;<br>• yesterday is re-pushed only when its stored record changed;<br>• so a 5-hour practice day uses ≤ 600 per row, with headroom |
| `toneturn_board_days(user_id, day, min jsonb, path text, practised boolean, freeze_at timestamptz)`, pk (user_id, day), RLS on, no grants (R2) | The frozen board copy (§4.4) |
| `toneturn_snapshot_put_many(p_dev, p_days)` | Catch-up and history:<br>• entries newest first, up to 256 KB of **request text**; the rest come back `rejected: size` and are retried on the next call;<br>• days ≥ max(cutoff, today − 90);<br>• ≤ 4 calls **per function** (day and item rows counted separately) per (user, `p_dev`, UTC `current_date`), and ≤ 3 devices per user per UTC day (`toneturn_snapshot_bulk_log`, RLS on, no grants).<br>Returns `{accepted, rejected, trimmed}` |
| `toneturn_item_days(user_id, day, course, data jsonb check (pg_column_size(data) <= 32768), updated_at)`, pk (user_id, day, course), + `toneturn_item_day_put` / `_put_many` | Created **empty in phase 0**; clients write it from phase 2. The same windows, merge, bounds and gate, with its own rate counters. Licks (area `lick`) use course `lick`. RLS on, no grants |
| **Parent digest** (R4) | **Table `digest_links`:**<br>• `user_id` is renamed `student`;<br>• `teacher uuid` and `expires_at` are added;<br>• `unique (teacher, student)` replaces `unique (user_id)`;<br>• the token stays hashed.<br><br>**Links:**<br>• `toneturn_digest_link_create(p_student)` is called by the **teacher**. It needs `can_read`, sets teacher = auth.uid() and an expiry 30 days out; renewing issues a new token;<br>• the **0-argument `toneturn_digest_link_create()` is dropped**, so an old student client's `createDigestLink` fails with a clear message;<br>• the student lists and revokes links (`toneturn_digest_links_mine`, `_revoke(p_teacher)`);<br>• the live **0-argument `toneturn_digest_link_revoke()`** is replaced with "revoke all links where student = auth.uid()", so old clients' `revokeDigestLink` still works (minor 4).<br><br>**`toneturn_digest(p_token)`:**<br>• stays anon-callable; the token is the secret;<br>• dies at expiry, or once `can_read2(teacher, student)` stops;<br>• **every set is floored** by the **membership** floor, `join_floor(teacher, student, p_membership_only = true)`, the 30-day `mastered` included. So a student who shares history with a teacher never shares it with the parent link (minor 5);<br>• returns name, practice days, measured minutes, `closed` (item ids closed in the last 30 days; PM v4 retires "mastered"; the digest page maps them to names on the client) and that teacher's last 3 comments, with the **day** only;<br>• no `xp`, `streak` or `sessions`.<br><br>Live links: 0 |
| `toneturn_digest_snapshots(p_token, p_from)` | the same token, expiry and `can_read2` rules; floored by the membership floor; `snapshot_project(…, 'digest')`; minutes from `measured_minutes` |

Tests:
- floors and leaving: `tv-myclasses-floor`, `tv-board-floor`, `tv-median-floor`, `tv-floor-null-denies`, `tv-left-no-reactivate`, `tv-share-history-reset-on-leave`, `tv-share-history-reset-on-class-delete`, `tv-class-vocal-floored`, `tv-comment-needs-can-read`, `tv-done-floored`, `tv-detail-created-at-day-string`, `tv-board-member-same-week`, `tv-old-board-signature`, `tv-board-floor-per-class-no-share`, `tv-new-devid-no-double`, `tv-old-snapshot-put-merges`, `tv-locked-merge-rebuilds`, `tv-upload-pending-cutoff-and-fallback`, `tv-mix-base-floor`, `tv-board-days-no-late-create`, `tv-board-days-path`, `tv-course-levels-v2-arearec`, `tv-ear-level-pm-only`, `tv-axis-names-english-he`, `tv-share-history-scoped`;
- projections: `tv-class-snapshots-projected`, `tv-projection-whitelist`, `tv-projection-bounds`;
- digest: `tv-digest-teacher-created`, `tv-digest-unique-teacher-student`, `tv-digest-old-create-dropped`, `tv-digest-floored`, `tv-digest-anon-can-read2`, `tv-digest-dies-on-leave`, `tv-digest-expiry`, `tv-digest-no-xp-own-teacher`;
- vocal, comments, deletes: `tv-class-vocal-floored`, `tv-comment-needs-can-read`, `tv-share-history-reset-on-class-delete`, `tv-done-floored`, `tv-detail-created-at-day-string`;
- weeks: `tv-goal-week-teacher`, `tv-board-member-same-week`, `tv-board-backdate-closed-week` (rows **and** a catch-up `put_many` of a closed week: no change; a re-push inside the grace day: changes), `tv-board-ends-at-stored-week`, `tv-set-week-validates`;
- streak and league: `tv-server-streak-matches-client`, `tv-league-from-leagues-table`, `tv-digest-revoke-old-client`, `tv-digest-membership-floor`;
- migration mechanics: `tv-old-snapshot-put-merges`, `tv-migration-week-measure-overload-order`;
- member floors: `tv-board-floor-per-class-no-share`;
- configuration: `tv-search-path-empty`, `tv-friend-floor`, `tv-friend-photo-privacy`.

**SOCIAL-owned guards (round 32 minor 10).** `tv-board-floor`, `tv-board-member-same-week`, `tv-old-board-signature`, `tv-goal-week-teacher`, `tv-quest-week-both-sides`, `tv-board-teacher-week` and `tv-board-floor-per-class-no-share` test functions that SOCIAL v2.2 S1 defines; they run against S1 and are SOCIAL's to keep, not TV's migration.

**Migration `…_teacher_view_1` (phase 1): `toneturn_teacher_student(p_student, p_from)`.**
- Gate: `can_read`.
- Floor: greatest(p_from, today − 400), and ≥ `coalesce(floor, 'infinity')`, on every set.
- Fixed keys:
  - `enrolment` {name, lesson_dow, status, joined_at, share_history};
  - `profile`: the friend fields, with the owner's exception (XP, streak, league and `course_levels` whatever `shareStats` says; the photo per privacy). `tv-profile-line-share-stats` covers it;
  - `levels`;
  - `days`;
  - `sessions`;
  - `snapshots` (projected);
  - `submissions` {assignment, day, part, score, minutes > 0, metrics, comment, mark};
  - `starts` {course, area, level, at, status} (M8, §4.2.2; this teacher's rows only).
- `sessions` carry, per session, the summed `clean` and the **distinct lesson ids** of its rows (gate 0). Drill-item chips (family + key) come from that day's `itemDay` keys at gate 2 (round 11 minor 6).
- Never returned: `note`, the raw `items` answers, `missed`, row-level `first_try` / `total`, or times finer than part of day.
- Phase 2 adds `itemDays` (projected).
- Test: `tv-teacher-rpc-keys`.

**RLS and grants.**
- No table grants, RLS on: `progress_snapshots`, `item_days`, `snapshot_bulk_log`, `teacher_students`, `class_members`.
- `lesson_results` and `profiles` keep their live grants and own-row policies, and nothing is added. The teacher reads them only through the definer functions.
- **Teacher devices** drop cached pages of a student as soon as `my_classes` no longer lists them (§5.4).

**Fresh start.**
- `toneturn-snapshots` is added to `PROGRESS_DBS` (freshStart.ts:32).
- A one-time local prune drops days before the cutoff date. The cutoff date itself keeps its old-path hours (the floor works by day).
- The push and the server both floor at the cutoff.
- Tests: `tv-snap-history-cutoff`, `tv-snap-prune-precutoff`.

### 4.4 Snapshot and item-day rows

**Device identity.**
- `devId` (DA §11.2) and `seq` are kept **in one device-local record** and are regenerated together.
- `seq` = max(last seq + 1, `Date.now()`), so a lost store can never fall behind.
- The same record keeps `ackSeq[day]`, the last `seq` the server accepted for each day. A day whose stored record is newer than its `ackSeq` is **unsynced** and goes through catch-up (minor 12).
- **Per-bucket baseline (R3; round 7 R3).** The ledger is `day → bucket → ms`, with no booking times. So at id creation the record stores `base` = a copy of `ledger.days[creationDay]` (the bucket map). Under that id:
  - **creation day:** `dev[id].min` = Σ over buckets of max(0, ms − base[bucket]), grouped by `minuteArea`;
  - **later days:** counted in full;
  - **earlier days:** never pushed under it, **even when the copied `ackSeq` shows them unsynced** (catch-up skips them). Their minutes stay under the old id's entry if the old id pushed them. **Days the old id never synced are dropped**, a stated undercount (the safe direction). So are the creation day's minutes **before `base`** that the old id never pushed;
  - `practised` keeps the whole-day rule. It is OR-merged, so it cannot double.
- **An id change keeps `ackSeq`.** On a regeneration (a lost id record, or DA §11.2's foreign-writer rule), the new record copies the old `ackSeq` when it is readable. Otherwise it marks every day before the creation day **acknowledged**. So catch-up never re-pushes the past under the new id.
- Test `tv-new-devid-no-double`: an id regeneration with the ledger intact, then catch-up, leaves every past day's folded minutes unchanged. **The creation day's** folded minutes equal the ledger's day total, with the old entry present. The fixture states that the old id had pushed everything up to `base`.
- The server stamps each `dev` entry with `srvAt = now()` on merge.
- A row keeps ≤ 4 entries. A fifth evicts the entry with the oldest `srvAt` (server time, so a forged client `at` cannot pin an entry).

**Day row (`v: 2`): units and merge.**

| Unit | Fields | Source and stamp | Merge |
|---|---|---|---|
| `dev[id]` | `min`, `practised`, `kv`, `chMinutes`, `improv` {n, inSet}, `findings`, **`streak` {cur, best, aliveThrough, pendingThrough?, runFrom?, at}**, `seq` | this device's measured ledger and local stores | per id: ignore if incoming `seq` < stored. Otherwise numbers by component-wise max, `practised` by OR, `findings` from the larger (`seq`, `at`), **`streak` whole, from the larger `at`** (never component-wise; exempt from the server size trims; bounds as in §4.2's bounds row; `tv-projection-whitelist` asserts `pendingThrough` and `runFrom` survive the merge and the projection, A-SOC-TV-7) |
| `area[<course>:<section>]` | `status`, `tempo`, `ladder` (levels moved to `axes`, A-TV-1) | Drill items. **Content stamp** `at` = the max over the area's items of `ItemState.last`, the time of the item's latest take, local takes included (R5). `live` = written on its own day | Per area, the winner is:<br>1. `live` over back-filled;<br>2. the larger content stamp;<br>3. the larger canonical-JSON md5.<br><br>The device that practised always holds the newer stamp. Once synced, every device computes the same stamp |
| `global` | `keys`, `vocab.played`, `vocab.closed`, `stuck`, `channels`, `channelsBy`, `chTakes` | drill items; content stamp = the max of `ItemState.last` over all items; `live` | the same order |
| `profile` | `level` (Ear ratings), `vocab.learned`, `vocab.practice`, `vocab.language`, `vocab.encore` (lick book), `improv.cov`, `improv.map` (rotation stats), `mixTarget` (instrument) | Content stamp = the max of:<br>• the newest result feeding the Ear ratings;<br>• the newest `rotationStats[*].last`;<br>• the newest lick-book use.<br>`live`. `mixTarget` changes only with the instrument setting and carries no stamp of its own (accepted) | the same order |
| `mix` | — | **Not stored.** The projection computes it from the stored `chTakes` of this row and of the latest row ≤ d − 7 within 14 days **that is ≥ the floor**, else null | — |
| legacy units (non-live, stamp 0) | old payload's `status`, `tempo`, … | old clients | among legacy units the **larger `srvAt` wins** (round 8 minor 1); every `v: 2` unit beats any legacy unit |
| `legacyMin`, `practised` (legacy) | the top-level `minutes` / `practised` of pushes without `dev` | old clients | per kind max / OR. **Old-client pushes never win a unit** over any `v: 2` push |
| top-level `minutes` | kept for old teacher clients | — | display-only for them; the helper ignores it in `v: 2` rows |
| `axes[<course>:<axis>]` (phase 2, gate 2; A-TV-1) | `AreaRec` `{l?, i?, p?, v?, u?}` (PM §2.10) | PM's per-area level store, synced. Content stamp = `u`, else the PM store's newest pass | the same order as the area units: live, stamp, md5 |
| `axes` high-water | `barHW[<course>:<axis>:<l>]` (gate 2, with `axes`) | — | the server keeps the max `i` per (area, level), so every teacher device draws the same bar, never backwards |
| `carried` | — | — | refused; clients never push it |

**The frozen board copy (R2).** The table `toneturn_board_days` (user, day) holds **the snap side only** (round 7 minor 1):
- the dev fold and `legacyMin` by kind;
- the `path` flag of §4.2 (per-kind or day-total);
- `practised`.

At read time the board folds it with the result rows that pass the `created_at` rule, using the stored path. So board minutes equal history minutes **unless a late row or push exists**, which is the case the freeze is there for.
- **Updating.** Every day-row merge, legacy pushes included, updates it, but only while `now() ≤ freeze_at`. **No row is created after its `freeze_at`** (round 6 minor 11), so a late first upload never enters a closed board.
- **`freeze_at`.** Set when the row is first written: the **earliest** end, + 1 day, of the class week containing that day, across the student's current classes (each class's stored `week_tz` / `week_start`).
- **Hooks (round 7 minor 2).**
  - **Join:** `enroll_on_join` sets `freeze_at = least(existing, the end, + 1 day, of the new class's week **containing that row's day**)` on the student's rows ≥ the join day, and creates missing rows for the current week. So a row written that morning under another class's later-closing week is tightened when the student joins.
  - **Week change:** `class_set_week` recomputes `freeze_at` for its members' rows that are not yet frozen. Frozen rows keep theirs.
  - **No class:** rows are not created until a membership exists; the join hook then creates them. A class whose week closes later therefore freezes a little early for that student. That undercounts late practice inside that week; it is accepted, and it never reopens any class's closed week.
- **Readers.** The board and the goals read this copy, folded at read time with rows under the `created_at` rule. History readers keep the live values.
- **Abuse.** A catch-up `put_many`, or a hand-crafted push for a closed week, changes the live row but never the board.

**Areas without practice.** A day row carries only the areas whose items were touched in the last 30 days. The projection fills an absent area from the latest earlier row that carries it ("carry forward").
- **Look-back:** ≤ 60 days.
- **What is used:** only the carried unit, and only if its **content stamp ≥ the floor** (minor 8). An area last touched before the floor is shown as "–" ("no practice since joining"), never with its pre-join state.

**Live wins.**
- **Today:** `recordSnapshot` writes today's units with `live: true`.
- **Re-pushes:** a re-push of yesterday, or any catch-up, sends the **stored** area, global and profile units, with their `live` flag; these are never recomputed for a past day. The `dev` unit (`min`, `practised`, `kv`) **is recomputed** from the device-local, grow-only ledger on every re-push, with a new `seq` (R5). Test `tv-repush-dev-from-ledger`.
- **Flush:** the recorder (`installSnapshotRecorder`, 4 s debounce) also flushes on `pagehide`, so a take in the last 4 s before closing reaches the stored record.
- **Back-fill:** back-filled days (`backfillSnapshots`) carry `live: false`, so they can never replace a live unit.
- Test: `tv-history-push-keeps-live-days`.

**Item-day rows (`toneturn_item_days`), one per (day, course).**

| Field | Content | Merge |
|---|---|---|
| `itemDay[itemId]` = [`b`, `cf`, `t`, `st`, `at`] | Derived from the synced `history`, `passLog` and `targetBpm` at push time.<br>• `cf` is stored as **max(cf(d), cf(d − 1))**, so it never falls after the pass log's eviction (minor 15).<br>• `t` and `st` are "as of the latest push that day" | `b`, `cf`: max (≤ 400). `t`, `st`: from the larger `at` |
| `dev[id].i[itemId]` = [`n`, `c`, `hR`, `hL`, `hRL`, `fn`, `fc`, `fslow`] | this device's counters for the day, as an array | seq gate, then per-device component-wise max, bounded. Readers **sum over devices** |
| `dev[id].d[itemId]` = {case: n}, `dev[id].g` = [cell] | phase 4: diag and fingering | same |
| `open` | the RL **stages** open to the student | union |

Lick items (area `lick`) go to the item row with course `lick`.

**Size (N5, R8).** Measured stored / text ratios (rounds 3–4): day rows 1.58–1.68; item rows **1.97 per push and 2.13–2.38 merged** (jsonb stores each small integer as a numeric).

| Row | Client budget per push | Hard limit | Merged bound (server) | Trim order |
|---|---|---|---|---|
| Day | ≈ **8 KB text** (≈ 13 KB stored at 1.60) | the 16 KB CHECK | ≤ 15 KB stored | **Client:**<br>1. `dev[me].findings`;<br>2. `improv.map`;<br>3. `ladder`, `channelsBy`;<br>4. `stuck` beyond 2;<br>5. areas **not touched today**, least recently touched first (by content stamp).<br><br>**An area touched today is never dropped.** If a push is still over 8 KB, it goes as it is, up to the CHECK. A measured three-course heavy day is 8.2 KB text, about 13.2 KB stored, so it fits.<br><br>**Server, on the merged row:**<br>1. other devices' `findings`;<br>2. `improv.map`;<br>3. `ladder`, `channelsBy`;<br>4. areas not touched on that day;<br>5. the oldest `srvAt` entry's optional fields.<br><br>Untouched areas carry forward, so the bound is reachable |
| Item (per course) | ≤ 10 KB text (≈ 20–24 KB stored) | the 32 KB CHECK | ≤ 30 KB stored, reached by the server trim from about 50 items × 4 devices | **By need, never by lowest `c`.** Kept first: items stuck, assigned, or not closed with takes that day. Dropped first: (1) closed items with no take that day; (2) the oldest `at`. A dropped item loses every device's counters for that day, so this trim is not grow-only; that is stated and tested |

**When today's touched areas alone exceed the CHECK (minor 9).** The measured worst case is all 26 sections plus Ear plus licks, touched in one day: 17.9 KB stored. The client trims inside the touched areas, least recently touched first:
1. `ladder`;
2. `axes` (it carries forward from the day before);
3. `stuck` beyond 1;
4. `tempo`.

It never drops an area's `status`. The server applies the same order.

Every trim returns `{trimmed: [what]}`, which the client counts in `snapFail`. A refused push shows in Settings › Sync: "1 day did not sync" / "יום אחד לא סונכרן".

Size tests:
- `tv-snap-size-two-courses`: a two-instrument heavy day with every touched area kept is ≤ 13.5 KB stored, and not one touched area is dropped;
- `tv-snap-keeps-today-areas`;
- `tv-snap-size-merged-worst`: 26 sections, untouched that day, × 4 devices, trims to ≤ 15 KB;
- `tv-snap-size-all-touched`: all 26 sections touched in one day fit the CHECK after the touched-area trim, and every `status` is kept;
- `tv-item-size-push`: 40 items, ≤ 24 KB stored;
- `tv-item-size-merged-worst`: 50 items × 4 devices trims to ≤ 30 KB;
- `tv-item-trim-keeps-need`.

**Pushes.**
- **History and catch-up:** through `put_many`, newest first, chunked by 256 KB of request text, with 4 calls per function per device per UTC day. At the measured realistic sizes (≈ 3.7 KB a day row, ≤ 10 KB an item row), 90 days take 2 day-row calls and at most 4 item-row calls, so the history completes on the first or second day.
- **Catch-up path:** whenever a day older than 2 days is unsynced (`ackSeq`), the same path sends its stored units and a recomputed `dev`, under the same limits. Live still wins.
- **Daily:** today through `put`, and yesterday only when its record changed. Both are coalesced on the client to ≤ 1 put per row per 30 s, plus a flush on `pagehide`. `recordSnapshot` still runs 4 s after each booking, but only the coalesced push goes to the server. Test `tv-put-coalesce`.
- **Consent:** the client pushes a field group only when its gate's stored hash equals the current hash (§4.1), and the server projection checks the same.

**Order-free tests.**
- `tv-snap-merge-order-free`: ≤ 4 devices, shuffled and repeated pushes, older `seq` retries, untrimmed rows → the same row. Eviction and trim are outside its scope, and have their own tests.
- `tv-snap-dev-ledger-only`: device A measures 30 min; device B only opens the app → 30.
- `tv-snap-legacy-kept`: an old client's minutes survive.
- `tv-dev-min-no-offapp-tool-test` and `tv-practised-streak-rule`: the N1 filter and the 5-minute rule.
- `tv-item-counters-summed`: 5 + 7 = 12.
- `tv-itemday-derived-same`: devices agree on the derived fields.
- `tv-unit-tie-hash`: a tie on the stamp is broken by the content hash.

---

## 5. UI

### 5.1 Graphical views

| # | View | Built from | Rules |
|---|---|---|---|
| G1 | Practice calendar | `PracticeCalendar` + day state | one hue; "–" and hatching; legend; table fallback |
| G2 | Tempo over time per item | `SmallLine` / `MultiLine` | confirmed solid, best-that-day as faint dots, target dashed, ceiling as a band; ≤ 10 points |
| G3 | Levels over time (Z3 › Levels, phase 2) | `RadarWithChange` | per-area Level 0–8 (SPEC-PROGRESS-MODEL); 4-week ghost outline; definitions always listed; one scale for every area |
| G4 | Balance against target (after DA §9): DA §9.7's wall minutes against the plan records | new `BalanceBars` | ±15 % dead band; two neutral hues that differ in lightness |
| G5 | Key overview | `ib-strip` pattern | fill + glyph; `aria-label` |
| G6 | Class rhythm (groups) | `HeatGrid` | "–"; nothing before joining |

### 5.2 Layout

| Width | Overview | Student page |
|---|---|---|
| ≤ 600 | one column | full screen; header and zoom fixed |
| 600–1023 | two-line rows | G2 beside the Z3 list |
| ≥ 1024 | 360 px list | page on the right; Z1 and Z2 side by side; Z3 as a sortable table |

Style: the mature minimal design language. Small icon buttons, no emoji, text status tags, a small secondary profile line, numbers set `dir="ltr"`, names in `<bdi>`.

### 5.3 Copy (gender-neutral Hebrew; no discouraging zeros)

| Case | en | he |
|---|---|---|
| Practised, nothing closed | 14 clean takes · confirmed ♩72→80 | 14 ביצועים נקיים · ♩72→80 מאושר |
| Nothing new closed | 3 items climbing | 3 פריטים בעלייה |
| Item near its target | near | קרוב |
| No data | – (legend: no data) | – (מקרא: אין נתונים) |
| Duration unknown | time not measured | הזמן לא נמדד |
| Device-only minutes | measured on the device | נמדד במכשיר |
| Self-reported | 20 min self-reported | 20 דק׳ לפי דיווח |
| No assignment passed | 4 assignments open | 4 משימות פתוחות |
| No practice | No practice for 5 days | 5 ימים בלי אימון |
| Joined recently | Joined recently | הצטרפות חדשה |
| Stuck | Stuck on {item} | עצירה ב־{item} |
| Nothing to review | Nothing to review | אין מה לבדוק |
| Not started | Not opened yet | עוד לא נפתח |
| Past target or status | as of that day | נכון לאותו יום |
| Course level | Keys · Level 2 (`levelLabel`) | Keys · רמה 2 |
| Area name (any locale but ja / ko / zh) | `AxisName`: "Sight-reading" | "Sight-reading" (English, `<bdi lang="en" translate="no">`); the definition translated |
| Ear hint (only when PM's `levelHint()` returns one: an [S] syllabus basis **and** the reliability gate) | Covers the aural content of ABRSM 5; not an exam result | מכסה את תוכן השמיעה של ABRSM 5; לא תוצאת מבחן |
| Every hint's tooltip | A rough guide, not a grade or exam result | הערכה גסה, לא ציון ולא תוצאת מבחן |
| Area at level 0 | First steps | צעדים ראשונים |

A count shows only when it is > 0. Levels and their bars follow SPEC-PROGRESS-MODEL (never full below the top).

### 5.4 Loading and empty states

| State | Show |
|---|---|
| Loading | skeleton rows |
| No students | the class code and Copy |
| No data yet | "No practice synced yet. A summary arrives after the next session." / "עדיין לא סונכרן אימון. סיכום יגיע אחרי האימון הבא." |
| Older app, or a gate not yet seen | area rows only, plus "Exercise detail arrives when the student's app updates" / "פירוט תרגילים יגיע כשהאפליקציה של התלמיד תתעדכן" |
| Error | one line and Retry; cached data stays |

**Old cached teacher clients in phase 0.** For one release they show:
- "–" in the rating column (Classes.tsx:274 treats null as empty);
- 0 for lessons (`Number(null)`, cloud/classes.ts:104);
- empty skill columns.

Their old "behind" tag still works, because `week_xp` stays real. The submission date is now a day string, which `new Date('YYYY-MM-DD')` parses as UTC midnight, so **west of UTC it shows the previous day** (minor 14). `class_detail` no longer returns submission `minutes`, so old TeacherLoop renders `{s.minutes ?? 0} min`: "0 min" on every submission (round 6 minor 16). All this is acceptable only because the owner is the sole teacher, and the release note says so.

---

## 6. New feature proposals

| # | Proposal | Why | Size | Depends on |
|---|---|---|---|---|
| F1 | MIDI replay of a submitted take, with marks and time-pinned teacher notes | TC §0; Collabra | L | TC phase 2 storage; Q7 |
| F2 | "How they practised" per session, from self-directed takes | C1, C2, C7; the market gap | M | `free` counters |
| F3 | Lesson-prep brief on the lesson morning | B6 | S | lesson day |
| F4 | Assigned vs self-directed split | SmartMusic; C5 | S | counters |
| F5 | Studio week summary (count-only push) | B4 | S | CN digest |
| F6 | One concrete ask for parents (digest projection) | C6 | S | phase-0 digest |
| F7 | Goal lines on every chart | B2 | S | — |
| F8 | CSV export | MusicFirst | S | §4.3 |
| F9 | Student "question" chip | My Music Staff | S | TC phase 2 |
| F10 | Insight-usefulness review | B7 | S | — |

---

## 7. Build plan

Every phase: an independent review round, `npx tsc -b` before commit, migrations dry-run first, and a run on the owner's two accounts.

| Phase | Content | Size | Tests |
|---|---|---|---|
| **0. Truth and privacy** | **Server** (`…_view_0`), all of §4.3's phase-0 table:<br>• kind twin, minutes helper, NULL-safe floors, `can_read` with membership, `set_student` left guard, leave reset;<br>• projection with gates and bounds; `class_snapshots`, `class_detail`;<br>• `my_classes` with the friend floor and practice fields;<br>• `week_measure` (5 arguments, with `'days'`) with a zone; median floor; `toneturn_shown_streak`; teacher starts (M8);<br>• `search_path` (drill items included); (the board, goals, quest view and the friends function are SOCIAL S1's);<br>• `share_history`; `put` and `put_many` with rates and catch-up; the parent digest rebuilt;<br>• **the `lesson_id` CHECK widened** (R1); `class_vocal` floored; `class_comment` gated; `enroll_on_class_delete` resets `share_history`; `can_read2`; `digest_links` unique (teacher, student) and the 0-argument `link_create` dropped; class week fields + `class_set_week` (SOCIAL's `class_board` reads them); `class_detail` `created_at` as a day string; `toneturn_item_days` created empty.<br>**Client:**<br>• `resultKind.ts` and the ledger-kind fix in `bookResult`; `XP_ONLY_IDS` + the reward booking fix (`bookResult` skips `reward` before its `xpCounted` branch); the snapshot minutes filter (offapp / tool);<br>• `dev` from the measured ledger with the streak `practised`; `devId` + `seq` record;<br>• day-row units with stamps and `live`; carry-forward areas; size budgets and trims; `snapFail`; history, catch-up and daily pushes;<br>• one-time prune, `PROGRESS_DBS`, `stuckItems` on local days;<br>• remove the Student data table and `ClassHeatmap`; the course-level rank column; "No practice for N days"; D8; no-zero copy; part of day;<br>• `TEACHER_FIELDS` with gates, the phase-0 text and `teacherSeesSeen`;<br>• the upload-only `uploadPending`, the locked `runSync` merge, refused-only not throwing; the `games` kind; `toneturn_board_days`; the server streak rule; the league read from `toneturn_leagues`;<br>• `logMinutes` reads `durationMs`; prompt result upload (15 s debounce + `pagehide`); the repertoire-after-drills tail-only duration; the recorder's `pagehide` flush; `dev` recomputed on re-push; content-time stamps; `ackSeq`; put coalescing (30 s); the teacher's client writes the class week; cached former students dropped | L (~900 + 800 tests) | `tv-kind-parity-sql`, `tv-practice-day-chain-keeps-result`, `tv-merge-synced-over-100`, `tv-key-migration-verbatim`, `tv-key-migration-two-tabs`, `tv-build-broadcast-reloads-tabs`, `tv-fresh-start-no-nested-lock`, `tv-merge-synced-idempotent`, `tv-teacher-fields-sql-parity`, `tv-consent-hash-per-gate`, `tv-test-end-unmount-complete`, `tv-test-end-unmount-incomplete`, `tv-test-reload-no-row`, `tv-test-course-from-instrument`, `tv-drill-exit-android-back-row`, `tv-drill-exit-onwhere-row`, `tv-session-start-flushes-tally`, `tv-flush-stale-rep-open`, `tv-flush-clears-exit-state`, `tv-flush-lesson-id`, `tv-licks-onused-xp-once`, `tv-path-tech-step-credits-workout`, `tv-checkpoint-tech-only-opens`, `tv-tool-detour-keeps-run`, `tv-checkpoint-questions-then-tech`, `tv-take-screen-switch-keeps-step`, `tv-practise-this-keeps-old-label`, `tv-onused-zero-takes`, `tv-history-keeps-unuploaded`, `tv-streak-weekly-dated`, `tv-streak-log-seeded`, `tv-streak-log-merge`, `tv-p04-minutes-dated`, `tv-sidebar-tool-keeps-run`, `tv-own-exit-history-back`, `tv-tool-detour-abandon-writes-and-clears`, `tv-tool-to-other-take-screen`, `tv-session-start-after-detour-label`, `tv-session-start-tally-zero`, `tv-placement-from-sidebar-writes-first`, `tv-week-start-dated`, `tv-week-start-stub-week`, `tv-streak-change-week-lowest-target`, `tv-dated-setters-only`, `tv-tool-chain-back-clears`, `tv-transcribe-tool-back-clears`, `tv-take-to-take-clears`, `tv-rep-drill-to-licks-label`, `tv-songs-sing-writes-songs-row`, `tv-run-single-object`, `tv-path-lesson-step-credits`, `tv-path-game-step-tier-and-stars`, `tv-testout-credits`, `tv-path-lesson-resume`, `tv-checkpoint-resume-credits`, `tv-rep-topic-session-scores`, `tv-rep-chart-score`, `tv-free-drills-writes-row`, `tv-free-licks-writes-row`, `tv-free-songs-writes-row`, `tv-default-run-from-route`, `tv-full-practice-splits-row`, `tv-own-exit-no-double-row`, `tv-stale-measured-step-free-licks`, `tv-rep-drill-zero-takes-no-stale`, `tv-rep-melody-queue-writes-row`, `tv-cold-start-default-run`, `tv-gate-dismissed-ends-run`, `tv-encore-label-from-section`, `tv-note-path-result-captured-step`, `tv-taste-start-is-start`, `tv-detach-keeps-step-for-exit`, `tv-stale-chart-repopen-no-score`, `tv-stale-session-repopen-no-score`, `tv-gate-dismissed-no-pending-step`, `tv-endrun-clears-ui-refs`, `tv-stale-licks-step-no-lesson-credit`, `tv-drills-game-back-stars`, `tv-leave-measured-null-no-pending`, `tv-full-practice-no-pending`, `tv-rep-vocal-session-scores`, `tv-licks-section-switch-label`, `tv-row-course-comp-improv`, `tv-vocal-detour-keeps-step`, `tv-ui-ref-adopted-by-default-run`, `tv-licks-transcribe-tab-single-write`, `tv-vocal-detour-keeps-step-workout`, `tv-leave-measured-workout-credit`, `tv-leave-measured-back-no-stars`, `tv-drills-game-workout-once`, `tv-checkpoint-workout-once`, `tv-workout-exits-route-consistent`, `tv-voice-test-row`, `lt-voice-zero-takes-no-row`, `tv-step-session-parity`, `tv-custom-drill-effort-only`, `tv-singalong-no-write`, `tv-cadence-builder-no-evidence`, `tv-prog-puzzle-row`, `tv-perform-folded`, `tv-teacher-start-prior`, `tv-teacher-start-never-over-measured`, `tv-teacher-start-not-level`, `tv-teacher-start-rls`, `tv-writers-registry-raw`, `tv-step-session-sessions-count`, `tv-step-id-no-dot`, `tv-practice-step-resume`, `tv-reported-streak-eventual`, `tv-teacher-start-axes`, `tv-pending-through-slack`, `tv-pending-through-daily-none`, `tv-rest-reported-when-met`, `tv-reported-streak-expires`, `tv-reported-streak-two-devices`, `tv-streak-week-start-locale`, `tv-streak-global-per-course-pace`, `tv-refused-is-constraint-only`, `tv-history-unconfirmed-cap`, `tv-history-refused-trims`, `tv-tech-step-row-accepted`, `tv-row-xp-cap-rep-drill`, `tv-tests-done-past-100-rows`, `tv-voice-test-not-keys-tested`, `tv-open-take-xp-pending-write`, `tv-row-xp-cap-consistent`, `tv-hub-test-then-practice-onBack`, `tv-merge-synced-other-device`, `tv-merge-synced-open-session`, `tv-open-take-xp-reload`, `tv-progress-field-map`, `tv-test-complete-survives-sync`, `tv-test-abandoned-survives-sync`, `tv-test-tested-on-other-device`, `tv-test-legacy-placement-counts`, `tv-voice-tested-from-drillstart`, `tv-test-session-parity`, `tv-open-take-xp-rep-drill`, `tv-ledger-delta-merge`, `tv-placement-not-practice`, `tv-ledger-cross-tab`, `tv-ranks-null-keeps-p`, `tv-award-after-sync-keeps-result`, `tv-fresh-start-concurrent-result`, `tv-nested-section-runtime`, `tv-cross-tab-locks`, `tv-upload-pending-no-resend`, `tv-refused-backoff`, `tv-myclasses-payload-bound`, `tv-islog-piece-not-self`, `tv-duet-streak`, `tv-no-read-then-put`, `tv-update-progress-all-writers`, `tv-streak-practice-log-piece-not-counted`, `tv-ear-hint-gated`, `tv-hint-tooltip`, `tv-bar-cap-92`, `tv-provisional-expanded-only`, `tv-legacy-unit-srvat-wins`, `tv-new-devid-no-double`, `tv-board-floor-per-class-no-share`, `tv-locked-merge-rebuilds`, `tv-no-nested-lock`, `tv-upload-pending-cutoff-and-fallback`, `tv-mix-base-floor`, `tv-board-days-no-late-create`, `tv-board-days-snap-only`, `tv-freeze-at-join-hook`, `tv-board-days-path`, `tv-course-levels-v2-arearec`, `tv-ear-level-pm-only`, `tv-axis-names-english-he`, `tv-profile-line-share-stats`, `tv-legacy-units-nonlive`, `tv-v1-rows-migrated`, `tv-median-class-floor`, `tv-result-writers-listed`, `tv-results-upload-no-lost-write`, `tv-sync-refused-row-not-blocking`, `tv-games-kind-no-practice-day`, `tv-board-days-frozen`, `tv-snap-size-all-touched`, `tv-carry-forward-stamp-floor`, `tv-cf-monotone`, `tv-server-streak-matches-client`, `tv-league-from-leagues-table`, `tv-digest-revoke-old-client`, `tv-digest-membership-floor`, `tv-set-week-validates`, `tv-board-ends-at-stored-week`, `tv-old-snapshot-put-merges`, `tv-migration-week-measure-overload-order`, `tv-xp-only-complete`, `tv-xp-only-student-readers`, `tv-dev-min-no-offapp-tool-test`, `tv-practised-streak-rule`, `tv-snap-dev-ledger-only`, `tv-snap-merge-order-free`, `tv-unit-tie-hash`, `tv-history-push-keeps-live-days`, `tv-snap-legacy-kept`, `tv-snap-size-two-courses`, `tv-snap-keeps-today-areas`, `tv-snap-size-merged-worst`, `tv-repush-dev-from-ledger`, `tv-put-coalesce`, `tv-unit-content-stamp` (the device that practised offline wins its area), `tv-snap-fail-reported`, `tv-snap-history-cutoff`, `tv-snap-prune-precutoff`, `tv-put-window`, `tv-put-rate`, `tv-putmany-chunks`, `tv-putmany-catchup`, `tv-dev-cap-srvat`, `tv-minutes-under5s-unknown`, `tv-minutes-caps`, `tv-completed-at-late-upload-kept`, `tv-board-backdate-closed-week`, `tv-results-upload-prompt`, `tv-i12-stale-sync`, `tv-minutes-parity`, `tv-log-row-accepted`, `tv-log-readers`, `tv-log-self-reported`, `tv-piece-coach-measured`, `tv-duration-buckets-match`, `tv-practice-days-games-improv`, `tv-week-measure-consumers`, `tv-board-teacher-week`, `tv-goal-week-teacher`, `tv-board-floor`, `tv-quest-week-both-sides`, `tv-median-floor`, `tv-myclasses-floor`, `tv-join-floor`, `tv-floor-null-denies`, `tv-left-no-access`, `tv-left-no-reactivate`, `tv-detail-left-and-rejoin`, `tv-share-history-scoped`, `tv-share-history-reset-on-leave`, `tv-share-history-reset-on-class-delete`, `tv-class-vocal-floored`, `tv-comment-needs-can-read`, `tv-done-floored`, `tv-detail-created-at-day-string`, `tv-board-member-same-week`, `tv-old-board-signature`, `tv-class-snapshots-projected`, `tv-projection-whitelist`, `tv-projection-bounds`, `tv-gate-per-field`, `tv-digest-teacher-created`, `tv-digest-unique-teacher-student`, `tv-digest-old-create-dropped`, `tv-digest-floored`, `tv-digest-anon-can-read2`, `tv-digest-dies-on-leave`, `tv-digest-expiry`, `tv-digest-no-xp-own-teacher`, `tv-search-path-empty`, `tv-stuck-local-days`, `tv-no-practice-label`, `tv-xp-profile-line-only`, `tv-friend-floor`, `tv-friend-photo-privacy`, `tv-level-column-course-levels`, `tv-no-zero-teacher`, `tv-absent-not-zero`, `tv-disclosure-exact` |
| **1. IA, Week, Calendar** | Routes; header (course-level chips, profile line); rows, status words, order; `toneturn_teacher_student`; Z1 with caps and overflow; Z2 with sessions, other measured practice, self-reported, a capped list; wide layout; empty states | L (~700 + 400) | `tv-status-words`, `tv-attention-order`, `tv-lesson-dow-teacher-zone`, `tv-window-labels`, `tv-sessions-gap45`, `tv-z2-day-cap`, `tv-teacher-rpc-keys`, `tv-route-restore`, `tv-profile-line-no-zero`, `tv-one-screen-390-z1`, `-z2` |
| **2. Detail and levels** (the Q1 gate) | Item-day rows per course (the table exists from phase 0); `itemDay` + counters; `axes` (per-area Levels from SPEC-PROGRESS-MODEL) with the bar high-water; area chips and the level column from `axes`; Z3 (Levels, Key, Area, Assignment); G2, G3, G5; the phase-2 disclosure and gate; one-tap assign | L (~700 + 450) | `tv-itemday-derived-same`, `tv-item-counters-summed`, `tv-item-size-push`, `tv-item-size-merged-worst`, `tv-item-trim-keeps-need`, `tv-confirmed-tempo-local`, `tv-axes-unit-merge`, `tv-level-header`, `tv-level-bar-never-back`, `tv-disclosure-gate-phase2`, `tv-z3-group-key`, `tv-radar-defs-visible`, `tv-assign-prefill`, `tv-one-screen-390-z3` |
| **3. Insights** | I1, I2, I6, I7a, I10, I11, I12; suggestions; review grouped | M (~450 + 450) | `tv-ins-<id>`, `tv-ins-i2-slot`, `tv-ins-priority`, `tv-ins-started-per-kind`, `tv-ins-i10-target-fallback`, `tv-review-grouped` |
| **4. Device-measured and other specs** | `findings` → I3, I5; `diag` → I8 when live; `fg` → I9 out of shadow; I13;  I7b and G4 after DA §9; the phase-4 disclosure and gate | M each | `tv-ins-i8-live-only`, `tv-ins-i9-no-shadow`, `tv-ins-i13-novel-share`, `tv-disclosure-gate-phase4`, `tv-balance-deadband` |
| **5. Features** | F3, F4, F5, F7, then F2, F6, F8, F9, then F1 | S–L | per feature |

---

## 8. Amendments to other specs and code (student side included)

Citations are by symbol on HEAD 1c82cbd4 (`src/` unchanged since bb64f16b except 0.150.3's paged download in cloud.ts and the `DRILL_PREFIX.keys` fix in courseStart.ts; plus the live migration 20261220000000).

| Target | Amendment |
|---|---|
| **Live student-side bug (R1, R3)**: the server `lesson_id` CHECK refuses `log:*` | **The smaller part.** Every practice-log, off-app-block and piece-coach row is refused on every sync, and `syncProgress` skips it one row at a time with a warning. So self-reported minutes never reach the student's other devices or the league server.<br><br>**The larger part.** When **all** pending rows are refused, `sent` is 0 and `syncProgress` throws (`if (!sent) throw e2`). Every device with even one post-cutoff `log:` row is in that state on every sync that has no other new row. Then:<br>• the download and `rebuildProgress` never run, so other devices' results never arrive;<br>• `runSync`'s `drillSyncNow` is skipped;<br>• the sync status reads "error".<br><br>**The fix.** The CHECK is **widened live** (migration 20261220000000, which also admits `tech:<level>` path technique rows, round 19 R2; refused rows re-send once, §4.3); `syncProgress` no longer throws on refused-only (§4.2) |
| engine/practiceLog.ts `logMinutes` | read `durationMs`, falling back to `total` |
| Results upload (cloud/cloud.ts, ui/App.tsx `runSync`) | Three changes:<br>• the upload-only `uploadPending()`, 15 s after every result writer and on `pagehide`;<br>• `runSync`'s save is a locked merge (results unioned by `sessionId`);<br>• refused-only no longer throws.<br>Effect on I12: §4.2 |
| engine/xpOnly.ts `XP_ONLY_IDS` (gains `xp-carry` and `test-xp`), the SQL lists (`week_measure`, `my_classes`, `digest`; `toneturn_friends` leaves the list under SOCIAL v2.1, computing no lessons count), **and SPEC-DIAGNOSTIC-FEEDBACK Appendix A**, which defines the XP-only set (minor 16) | add `unit-mastered` and `improv-vocab` |
| Server streak (`toneturn_streak`, `toneturn_practised_on`) | The `practised_on` half and its readers point to **SOCIAL v2 §3.5**; `duets_view` reads `toneturn_day_state`. `toneturn_streak` stays TV's. **Fallback only** (R3b): the teacher and friends read the student's reported snapshot `streak` (§4.2); the function serves old clients, its weekly-target and week-start divergence expected. **The results branch only**, by kind: rows whose `toneturn_result_kind` is not `reward` (owner 2026-12-01: `test` and `self` rows count), or `dev.practised` days. The freeze / repair and daily-challenge branches are unchanged. Readers: `friends`, `my_classes`, `due_reminders`, digest, `duets_view`, `gift_send`, `nudge` |
| **Client `streakDays`, `addSessionStats`** (storage/progress.ts) | count every row but `reward` through `countsForStreak` (**owner 2026-12-01**, built in 278061f5; the `MEASURED_STREAK_FROM` gate is dropped: 2026-11-15 predates `PROGRESS_CUTOFF` 2026-11-24, so it is moot; `addSessionStats`' `counts` uses the same rule as `streakDays`), so the client and server streaks agree. Product effect: piece-coach, level-test and practice-log days all count for the streak |
| **engine/practiceLog.ts `logXp`** (owner 2026-12-01, built) | returns 0: a practice-log entry pays no XP; `LOG_XP_PER_DAY` no longer caps any pay |
| **Other `isLog` readers** (round 9 minor 2) | Each treats a `log:` row as self-reported **only when its session is not `piece-*`**:<br>• journal.ts:69 (`offApp`);<br>• PracticeLog.tsx:28 (the entry list);<br>• `logXpOn` (practiceLog.ts:49): piece-coach XP no longer spends the practice log's daily cap;<br>• `applyResult` (progress.ts:879): it keeps the piece coach's measured `durationMs`, rather than replacing it with `logMinutes(total)` |
| **Client readers of the `test` kind** (SPEC-BADGES v7 A-PM-3) | `streakDays` and `addSessionStats` count kind `test` as a streak day only (owner 2026-12-01; `addSessionStats` sees it with `xp` and `total` zeroed); the five-answer `markPracticeDay` (App.tsx:4283) is not called for placement; `sessionsSince` (courseStart.ts:198) skips `test`; `resultMinutes` treats `test` as not measured; `bookDrillTake` and the `xpCounted` tail book ledger kind `test`; `KINDS` (practiceTime.ts:35) gains `test`. `levelTested(c, testsDone, drillStartFamilies)` (courseStart.ts:207; App.tsx:3808 passes `progress.testsDone`) reads **`testsDone`** (rebuilt by `applyResult` from parsed test ids and legacy unparsed `placement` / `technique-test` rows) **and the `drillStart` branch** (§4.2), never `history` or a `complete` field |
| **SPEC-BADGES v13.2** (0f4e9fb0) | **v14 list closed:** v13.1 pins TV v23 and carries the B10 P01 / P02 carve-out, `weekStartOn` and `weekStartLog`. New in v24–v26 for BADGES to point at: `activeRun` / `pendingResult` / `endRun` / `detachRun` (§4.2.1; the own-exit primitive is `detachRun`, not practice.ts's ledger `takeRun` that BADGES :1515 cites; BADGES :13 and D19 :105 still name `writeTally` / `clearExitState` / `ownExitRef`), the server settings-union trigger, `aliveThrough`'s single reading and bound, the change week's lowest target, `minutesOn(course, day)` (**P04 per course: `resultDays[d].c[course].ms` (new per-course split, rebuilt; `rowCourse` from synced fields only: `rep-<course>-…` with `rep-jazz-*` → `ear`, and the new session ids `comp-<course>-<ts>-<bpm>` / `improv:<course>:<kind>:<b36>` parsed strictly; older course-less rows count for no course), and a day counts when, for some course, `c[course].ms ≥ 0.8 × minutesOn(course, d)` (the course's preset default when it has no log entry)**; BADGES v13.1 P04 :559 is still a single global count on `minutesOn(d)`), the stub-week rule (P02, B01), `setDated`; achievements.ts:95 (`longestStreak`) is BADGES's to align |
| **SPEC-PROGRESS-MODEL v12.5** (497e4d1d) | The raw rating-event guard is **one registry with TV's** (`tests/guards/writers.ts`; PM G8-m checks the raw half and the source rule, TV the row half). PM's pointers should pin TV v32.4 (v12.5 pins v32.3; A-TV-1 and A-TV-2 are absorbed) and name `endRun` / `detachRun` (v9 named `flushTally` / `writeTally`). **Relay (round 33 minor 6):** PM §3A.1 should carve the **cadence builder out of effort** (TV §4.2.2: a tool, no row, no XP, no minutes; its events stay in the internal Elo only); `perform` becomes a **forbidden** source (M2 deletes every Perform writer); G8-m's `read:` and `clock:` fixtures become "absent after the fold" (`tv-perform-folded`) |
| **To SPEC-LEVEL-TEST v2.11 / SPEC-PLACEMENT v3.12** (8a9fb91f) | A-LT-TV-1–3 applied (§4.2 step 5, 3d, §4.2.0); LT adopted the teacher prior and the `.` encoding; TV now reads the per-instrument starts shards `ax:<inst>:starts:4:<k>`. **Relay (round 33 M1):** LT v2.7 (:618, :940) copied the old class `[a-z0-9.-]`; LT §6.2 and PL §9.5 should adopt **`[a-z0-9.~-]`**, so practice-step ids (`~u<n>p<k>`, path.ts:1605) parse and resume, and add the practice-step sample id to their fixtures. **Also (round 34 minor 3):** LT §6.2 (:612–613) and A-LT-TV-3 (:938–939) should scope the carrier to **`stepSession` opens only (topic steps and their practice steps, App.tsx:2017–2019)**, not "topic, `lesson:` and check steps"; `lt-step-session-id` (:892) adds a practice-step id (`~u123p2`), keeping the ≤ 64 bound |
| **SPEC-SOCIAL v2.6** (579106f3) | §9.2 applied in full; §9.2a′ (A-SOC-TV-1..5), §9.2a (A-SOC-TV-1, -2, -4 revised; -6; -7) and v2.4's A-SOC-TV-6 (revised: report-day `runFrom`, eventual `aliveThrough`), -8 (`restPending`) and -9 (`toneturn_day_state`, called by `toneturn_duets_view`) applied. SOCIAL owns the social function bodies and the board / goal / quest guards; TV keeps the helpers it calls |
| **SPEC-DAILY-ALLOCATION v15** (95653a82) | **Relay:** v14 :1170 cites TV v26 and still asks TV to name `stubSessions`. It can cite **TV v31.1 §4.2** instead and close the ask: `stubSessions(n, L)` is defined there, and it judges a stub week's missed days in **both** modes (daily `target: 7` included; a need of 0 makes every stub day a rest day), as v14's check C assumes. Still to adopt: `setDated(key, value, course?)` writing for the active course only for global writers, the per-course seed, and **Q28's wording** (v15 still says "daily unset" at Q28, :1348, and the S2 row, :115): daily is `target: 7`, not "unset" (readers still treat unset and 0 as daily) |
| **To SPEC-PROGRESS-MODEL v5** (aa7e62fb, :1588; round 12 minor 9) | TV's `my_classes` roster projection is `.l` and `.u` per course plus `{l, i}` for each course's top two areas, not "only `l` per area" |
| **SPEC-BADGES v13.8** (579106f3; affected reader; A-PM-3 steps 0, 0b, 5, 6 copied, with one marked TV addition; no `patchProgress` alias) | §2.4 reads `streakDays`, so P01, P02, F20 and F21 move with the piece-coach change |
| TeacherLoop "Mastered this month" | → "Closed this month" / "נסגר החודש" (PM v3 §6.14) |
| Classes.tsx "רמת דרישה" | → "קפדנות" (PM v3 §6.14) |
| **A-PM-TV-1** (to SPEC-PROGRESS-MODEL v2 §4.4, §6.13, §10.3) | **Owner, 2026-11-29:** the friend line follows `canSeeActivity`; the **teacher line ignores `shareStats`**, and so does the teacher's `course_levels`. PM's privacy row gains "teacher: always" |
| TeacherLoop assign labels | "Stage" / "שלב" (A-TV-1, PM D1) |
| **SPEC-DIAGNOSTIC-FEEDBACK Appendix A.1** | **Reversed** for the streak, `practised_on`, the board's `days` and the digest's `days`: they stop counting XP-only rows (A.1 said "unchanged, on purpose") |
| **SPEC-SKILL-MAP v7 §2.6, D4** | Superseded by PM. §2.6 (an Ear axis has no rank) and D4 (Time has its own measure) give way to PM's one Level 0–8 scale for every area, with PM §2.4's content-wording Ear hint |
| **SPEC-PROGRESS-MODEL v12** (dependency; A-TV-1 applied; PM §4.4 / §10.3 already state the teacher exception) | The teacher view reads PM's course level (`course_levels` v2 `.l`, PM §10.2) and per-area Levels (`axes`; `.a` is also available), with `levelLabel` and `AxisName`. Retired terms (pp–ff, Beginner…Advanced, the Bronze…Master section ranks, "Your ear's degree", XP "Level N") appear nowhere on teacher screens. League tiers keep their names, Root … 13. PM §6.14 and §10.3 are the counterpart checklist |
| **Readers of the XP-only list.** Their behaviour changes; `tv-xp-only-student-readers` covers each | • storage/progress.ts: every `xpOnly(…)` call (the no-booking path; the "good" results; the streak day; a day with only an `improv-vocab` row no longer counts, which is rare, because the improvisation takes themselves are rows);<br>• App.tsx: `realResults` (history), `lessonsDone`, today's minutes (`isXpOnly`), every `lastRealResult` ("after" markers, last session);<br>• achievements.ts `historyLessons` (lesson badges);<br>• journal.ts (the `isXpOnly` skip);<br>• courseStart.ts (the `isXpOnly` filter);<br>• stats.ts `XP_ONLY_RESULTS` and the `kept` filter.<br>Live rows affected: 0, so no data migration |
| storage/practice.ts `bookResult` | • no booking for reward rows;<br>• the lap under `ledgerKindOf(resultKind(r))`, and the `xpCounted` tail under that kind;<br>• a repertoire row recorded after a drill run gets `durationMs` = the tail only (R3a);<br>• `piece-*` stays unbooked (measured on its own clock) |
| engine/snapshot.ts `minutesOf`, `practised` | minutes exclude `offapp`, `tool` and `test` buckets; `practised` = `measuredMsOn ≥ STREAK_MIN_MS`. This applies to the student's own charts too |
| engine/resultMinutes.ts | `resultArea` → `resultKind`; rows under 5 s are unknown; self-reported minutes are shown apart; `piece-*` `log:piece` is measured repertoire |
| storage/snapshots.ts | `dev` recomputed from the measured ledger on every push; the `devId` + `seq` + `ackSeq` record; units with content stamps and `live`; no carried pushes; a one-time prune; history and catch-up; the 8 KB budget; coalescing; the `pagehide` flush of `installSnapshotRecorder` |
| storage/freshStart.ts `PROGRESS_DBS` | add `toneturn-snapshots` |
| engine/snapshot.ts `stuckItems` | local days |
| The teacher's class settings | write `week_tz` / `week_start` through `toneturn_class_set_week` |
| Parent link UI (`ParentLinkCard`, `createDigestLink`) | creation moves to the teacher's student page (`p_student`); the student lists and revokes |
| SPEC-PROGRESS-CHARTS §6 | the digest and the median read projections only |
| SPEC-DAILY-ALLOCATION §11.2 | the snapshot `dev` reuses the DA device id; the class week follows the teacher's `weekStart` |

## 9. Social follow-up (closed)

Closed by SOCIAL v2: `last_active` is not served to friends (D11); the Ear rating is not served to anyone; the lessons count is dropped from `toneturn_friends` (D1).

## 10. Amendment to SPEC-TEACHER-CLASS §3, principle 2

**Old:** "No XP, points or ranking on teacher screens."

**New:** "The teacher sees no less than a friend does, within the student's privacy settings, **except that XP, streak, league and the course and area levels are always shown to the teacher, whatever the student shares with friends (owner, 2026-11-29); the student is told so when joining the class**. XP, streak and league appear on the student page as a small public-profile line. They are never a sort key, a flag, an insight input or a dashboard metric. Levels (SPEC-PROGRESS-MODEL: Level 0–8 per area, and the course level) are shown prominently. XP, streak and league are effort only. Measured practice days, minutes and tempo stay the main teacher data. Exceptions: the lessons count, the Ear rating, exact times."

## 11. Owner questions

None open. Q1–Q10, R1, R2 and the rulings of rounds 2–4 were decided on 2026-11-29. Next: review round 34.

---

## Appendix A. I4 (key timing): deferred until real class data exists

**Status.** Out of the build (coordinator, 2026-11-29). The automatic card failed review in rounds 5, 6, 7 and 8. No per-key timing is shown to the teacher in any phase (A.6).

**Why it is deferred.**
1. **The observable position does not support the guard.** A key's session position is known only among the keys **played** that day. With that definition, the v8 position guard leaves fatigue nulls at 11.6–25.8 % of students per term (round 8 reviewer, `r8rev_i4.py`, `POSDEF=played`). The author's 0.0 % used a nominal slot order that the app cannot observe.
2. **The app's key orders are fixed.** `KeyOrder` is one of six fixed orders (drills/types.ts), `fifths-up` by default. `focusSheet` sorts weak cells first, then by that order. Key sessions work one key per level. The rotated order behind the v8 power figure (about 1 in 2) is not produced.
3. **A safe guard costs too much power.** The balance guard ("not last- or first-played on more than half of the cell's days") brings every null to ≤ 0.3 %. But +40 ms term power falls to about **23 %**, and to about 5 % when keys are skipped some weeks.

**The last specified rule (v8, kept for re-entry).**
- the spread guard (band within-(key, day) ♩ SD < 3 → off);
- the β tempo adjustment;
- the tempo-overlap rule (q10–q90 overlap ≥ 6 ♩ with the comparison keys);
- the session-position guard;
- Welch on (key, day) means;
- Holm at α = 0.05, |d| ≥ 15 ms;
- the same cell and sign in 3 consecutive weeks;
- the gate: ≤ 1 % of students per 12-week term.

The v8 text follows.

### A.1 The v8 rule and the author's v8 simulation (historical)

**Data.** Signed onset bias per take, from a new `kb:<pc>:<band>` context. Bands: ♩ < 90, 90–119, 120–159, ≥ 160. **Window:** one week. Each cell's q10–q90 tempo range is computed over **that cell's takes that week**.

**Spread guard.** If a band's pooled within-(key, day) ♩ SD is < 3 ♩, I4 is off for that band that week.

**Tempo adjustment.** β = the within-band slope of bias on ♩, from within-(key, day) centred variation pooled over the band's keys. Adjusted bias = bias − β · (♩ − the band's median ♩).

**Tempo-overlap rule.** A cell is compared only against the band's keys whose q10–q90 ♩ range overlaps its own by **≥ 6 ♩**. Without such a key, the cell is ineligible. Takes are not trimmed.

**Session-position guard (v8, round 7 minor 9).**
- A key's **position** on a day is its rank among the band's keys in that day's session order, from the take timestamps.
- A cell is eligible only if its takes come from **≥ 2 distinct positions** that week.
- So a key always played last, and so always tired, is never compared as if its key were the cause. Planned key sessions rotate keys, so they pass. A fixed self-directed order does not.

**Statistic.** Welch test on the cell's day means of adjusted bias against the day means of the overlapping keys. "≥ 3 comparison days" counts **(key, day) means**.

**Eligibility.**
- ≥ 12 takes on ≥ 3 days in the cell;
- ≥ 3 comparison (key, day) means;
- ≥ 2 positions;
- the cell was practised in the window.

**Correction.** Holm over the week's eligible cells at α = 0.05; |d| ≥ 15 ms.

**Recurrence.** The same cell, with the same sign, in 3 consecutive weeks.

**Gate.** At most 1 % of students flagged at least once over a 12-week term.

**Simulation (author, v8).** Script: scratchpad `r8_i4.py`. It is the round-7 reviewer's independent generator `r7rev_i4.py`, plus a per-day session order (rotated, mostly fixed at 0.8, or fixed) and the position guard. N = 1 000 students per row, seeds 101+, 12 weeks, 3 keys × 3 bands, 4–6 days a week, 12–20 takes per cell on 3–4 days, take SD 15, day SD 10, spread 4 ♩, rotated order unless stated.

**Null scenarios, term rates:**

| Scenario | Flagged in the term |
|---|---|
| A (fast band +25), B (take SD 20, mid +10), C (slope 1.0, keys 125/140/155), D (hinge ♩140, 1.5 ms/♩), E (SD 2), F (key × day SD 6), G (slope 1.5, keys 122/140/158), H (hinge ♩140, 2.5 ms/♩, keys 122/140/158), I (hinge ♩145, 2.0, SD 6) | **0.0 %** each |
| J2 (keys 136/140/144, hinge 6.0), K2 (tempo SD 3/3/9, hinge 5.0), L3 (fixed weekdays, weekday SD 20), N2 (warm-up +35 ms, one key short), O (band-edge truncation) | **0.0 %** each |
| M / M2 / M3: **fixed** key order, fatigue +8 / +12 / +16 ms per position | **0.0 %** each (without the guard: 0.1 / 3.7 / **30.6 %**) |
| M4: mostly fixed order (0.8), fatigue +16 ms | **0.0 %** (without the guard: 7.3 %) |
| M5: rotated order, fatigue +16 ms | **0.0 %** |

**Power, term rates.** A real effect on one fast-band key.

| Case | First 3-week window | **Within the term** |
|---|---|---|
| +40 ms, full coverage, the keys at **one tempo centre**, rotated order | 11.5 % | **50.9 %** (56.5 % without the position guard) |
| +25 ms, same | 1.5 % | **8.4 %** |
| +40 ms, mostly fixed order | 1.1 % | **11.0 %** |
| +40 ms, fixed order | 0.0 % | **0.0 %** (ineligible by design) |
| +40 ms, only 2 keys a band | 6.0 % | **31.5 %** |
| +40 ms, each key practised with p = 0.7 a week | 1.7 % | **15.3 %** |
| +40 ms, key × day SD 6 | 7.1 % | **39.4 %** |
| +40 ms, keys at 138 / 140 / 142 (±2 ♩) | 3.3 % | **23.0 %** |
| +40 ms, keys at 137 / 140 / 143 (±3 ♩) | 0.9 % | **10.0 %** |
| +40 ms, keys at 136 / 140 / 144 (±4 ♩) | 0.3 % | **3.5 %** |
| +40 ms, keys at different tempi (C) | — | **0 %** (ineligible by design) |

**What this means, stated plainly.**
- **Headline (restated, round 7 minor 8).** I4 finds a persistent 40 ms key effect in about **one student in two** within a term. That holds only when the band's keys are played at **one shared tempo centre**, in a **varying order**, each with ≥ 12 takes on ≥ 3 days every week.
- **It falls quickly otherwise:**
  - about one in four at ±2 ♩ apart;
  - **under one in ten at ±3–4 ♩** (common with per-key tempo ladders);
  - about one in three with two keys a band;
  - about one in seven when keys are skipped some weeks;
  - zero with a fixed order or keys at different tempi.
- **Under every null tried** (A–O and M–M5), no simulated student was flagged.
- **"Why?" sheet:** "Shown only when the same keys are played at the same tempo, in a changing order, for three weeks. No card does not mean no key problem" / "מוצג רק כשאותם סולמות מנוגנים באותו טמפו, בסדר משתנה, שלושה שבועות; היעדר כרטיס לא אומר שאין בעיה בסולם".

**Test gates.**
- `tv-ins-i4-null` covers every null row above, and fails if any row exceeds 1 % per term.
- `tv-ins-i4-power` fails if term power at +40 ms under full coverage, one tempo centre and rotated order is below **45 %**. The floor drops from 50 % because the position guard costs about 6 points. The test reports every coverage, order and spacing row above.


### A.2 Rejected variants and their numbers

| Version | Variant | Failure |
|---|---|---|
| v5 | SE(β) > 0.25 → off | turned I4 off in about 98.5 % of band-weeks; power ≈ 0 (round 5 R4) |
| v6 | spread guard only | null H (steep hinge, keys 122 / 140 / 158) 2.0 % per term (round 6 R4) |
| v7 | trim takes to the shared range | H 0.0 %, power 31.9 % |
| v7 | overlap with the pooled other keys | H 1.30 % |
| v7 | pairwise tempo overlap | nulls A–I 0.0 %; fixed-order fatigue M2 3.7 %, M3 31.7 % (round 7 minor 9) |
| v8 | position guard (≥ 2 positions), slot definition | 0.0 % nulls with an unobservable definition; with the observable `played` definition, Q0 25.8 %, Q4 14.0 %, Q5 11.6 % (round 8 R1) |
| round-8 candidate | balance guard | nulls ≤ 0.3 %; +40 ms power 23.4 % (5.3 % with p = 0.7 key coverage) |

### A.3 The open problem

Separating a key effect from tempo and from fatigue needs keys played:
- at overlapping tempi;
- in a varying within-session order;
- on enough days.

The app's planner produces none of these by default. A position covariate (a pooled within-day slope on the played rank) is untested.

### A.4 Re-entry criterion

I4 may return only when **all** of these hold:
1. **Real data.** A rule is validated on real class data from at least **N = 30 students over 12 weeks**, using their own take logs (key, tempo, session order, timing). Per-take logs are never sent to the server today (§4.1). Re-entry therefore needs **its own data and consent spec** (what is uploaded, retention, the student and parent consent text) before any data is collected.
2. **False flags.** The rule flags ≤ 1 % of students per term on that data under a **permutation null**. The null keeps each take's within-session position and tempo bin, and permutes key labels only among takes that share both. Under a fixed order a cell is untestable, which is the right answer, because a fatigue artefact could not be told apart.
3. **Teacher agreement.** On a labelled subset of **at least 25 flagged** and 25 unflagged students, the teachers' own judgement agrees with the card, with a **95 % lower confidence bound on precision ≥ 0.6**.
4. **Power.** The planner's real key orders give term power of at least 30 % for a 40 ms effect, or the planner is changed to rotate the within-band order (a product decision for the owner).
5. **Review.** An independent review round passes on the new rule, with the simulations re-run on the observable position definition.

### A.5 Scripts

All are in the session scratchpad:
- `i4sim.py`, `r4i4*.py`, `r5tv_i4*.py`, `r6_i4.py`;
- `r6rev_i4.py`, `r7_i4.py`, `r7rev_i4.py`, `r8_i4.py`, `r8rev_i4.py`;
- outputs `r6_*.txt`, `r7*_*.txt`, `r7rev_out*.txt`, `r8_out.txt`, `r8_noguard.txt`, `r8rev_*.txt`.

### A.6 The raw per-key timing table (`kb`): deferred, needs a mergeable per-take timing source

**Status.** Out of the build (coordinator, 2026-11-29, round 10 R4), beside I4. The teacher sees no per-key timing in any phase.

**The v10 design (kept for re-entry).** A `dev[id].kb` sub-unit, `{ "<pc>:<band>": [n, s, ss] }`: the take count, and the sum and sum of squares of signed onset offsets (ms), per key and tempo band (♩ < 90, 90–119, 120–159, ≥ 160). The table showed the mean Σs/Σn with `n` and the SD.

**Why it is deferred (the round 10 reviewer's findings).**
1. **The merge.** Per-device component max corrupts `s`, a signed sum that falls when takes are early. Example: `n` 5, `s` +100, then `n` 10, `s` −50 merges to a mean of +10 ms instead of −5 ms, with the sign flipped. A device-day `kb` must be replaced whole by `seq`, or stored as two monotone sums (`sl` late, `se` early), with mean = (`sl` − `se`)/`n`.
2. **The source.** The only per-take timing on the device is `TakeTrace.lead` (tendency.ts). Traces are capped at 3 000, kept 90 days and wiped by the fresh start. Re-computing a past day after eviction sends a smaller cell, so each day's `kb` must be stored at push time and re-sent as stored. The pooling rules (`nc` mic-on-keys and `other` traces excluded; swung takes) are not defined.
3. **Size.** About 1.2 KB of text per device, about 2–2.4 KB stored, and up to about 9.6 KB for 4 devices on one day row. The server's merged-row trim had no `kb` step, so the heavy day could pass the 15 KB bound and the 16 KB CHECK.
4. **Trim bias.** Dropping day cells with `n` < 12 skews the week's mean toward heavy days. Only whole `kb` may be trimmed, and only after `improv.map` and `ladder`.
5. **Calibration.** Takes from devices with different latency calibrations would be pooled.

**Re-entry.** All of these:
- a mergeable per-take timing source with a defined pooling rule, stored per device-day at push time;
- a size test with `kb` × 4 devices on the heavy day;
- an independent review;
- a disclosure row in `TEACHER_FIELDS`.

## Appendix B. Files that seed the progress key directly (move to `seedProgress` / `readProgress` / `patchProgressInPage`)

Found by grep on HEAD 5aaec3c7 (unchanged since ce6091ba): 89 files that write the IDB `progress` key (tests/kokoro.test.ts is excluded: its `'progress'` is a download event).

`e2e/adv-games-fit.spec.ts`, `e2e/afroCubanPiano.spec.ts`, `e2e/audit7.spec.ts`, `e2e/audit7b.spec.ts`, `e2e/auditScales.spec.ts`, `e2e/beginner-games.spec.ts`, `e2e/channels.spec.ts`, `e2e/chartLoop.spec.ts`, `e2e/classicalOrnaments.spec.ts`, `e2e/depth3.spec.ts`, `e2e/depth3close.spec.ts`, `e2e/diagVoid.spec.ts`, `e2e/drums.spec.ts`, `e2e/drumsFeedback.spec.ts`, `e2e/encore.spec.ts`, `e2e/encoreChallenges.spec.ts`, `e2e/encoreGifts.spec.ts`, `e2e/encoreLeftovers.spec.ts`, `e2e/encoreLeftovers2.spec.ts`, `e2e/encoreOpen.spec.ts`, `e2e/encoreV2.spec.ts`, `e2e/encoreV2teach.spec.ts`, `e2e/euclid.spec.ts`, `e2e/examprep.spec.ts`, `e2e/extras.spec.ts`, `e2e/feedbackUi.spec.ts`, `e2e/fingerClip.spec.ts`, `e2e/firstSteps.spec.ts`, `e2e/freshStart.spec.ts`, `e2e/games-fit.spec.ts`, `e2e/games-fix.spec.ts`, `e2e/gig.spec.ts`, `e2e/guitarFollowups.spec.ts`, `e2e/guitarP2.spec.ts`, `e2e/harrisLines.spec.ts`, `e2e/heads.spec.ts`, `e2e/iconMotion.spec.ts`, `e2e/improvise.spec.ts`, `e2e/inputCheck.spec.ts`, `e2e/itemPage.spec.ts`, `e2e/jazzFold.spec.ts`, `e2e/keyMastery.spec.ts`, `e2e/keyMoves.spec.ts`, `e2e/keys-marks.spec.ts`, `e2e/keys.spec.ts`, `e2e/keys12.spec.ts`, `e2e/keysSound.spec.ts`, `e2e/leftovers97.spec.ts`, `e2e/licksTile.spec.ts`, `e2e/measurement.spec.ts`, `e2e/mirrorGame.spec.ts`, `e2e/mysong.spec.ts`, `e2e/new-games.spec.ts`, `e2e/new-games5.spec.ts`, `e2e/notation.spec.ts`, `e2e/oneToday.spec.ts`, `e2e/openers.spec.ts`, `e2e/ownFingering.spec.ts`, `e2e/paperChrome.spec.ts`, `e2e/pathBonus.spec.ts`, `e2e/pathRole.spec.ts`, `e2e/pathShape.spec.ts`, `e2e/phase8.spec.ts`, `e2e/phraseEar.spec.ts`, `e2e/pivotArp.spec.ts`, `e2e/practice3.spec.ts`, `e2e/practiceDiary.spec.ts`, `e2e/practiceFlow.spec.ts`, `e2e/practiceMethod.spec.ts`, `e2e/progGrid.spec.ts`, `e2e/progressAudit.spec.ts`, `e2e/recordings.spec.ts`, `e2e/recordingsWiring.spec.ts`, `e2e/reharm-still-open.spec.ts`, `e2e/reharmColor.spec.ts`, `e2e/rhythmEcho.spec.ts`, `e2e/skillmapCourse.spec.ts`, `e2e/soloPiano.spec.ts`, `e2e/stageC.spec.ts`, `e2e/studioLook.spec.ts`, `e2e/styleFocus.spec.ts`, `e2e/tonnetz.spec.ts`, `e2e/triad-pairs.spec.ts`, `e2e/verifiedContent.spec.ts`, `e2e/vocab.spec.ts`, `e2e/voicelead.spec.ts`, `e2e/workout.spec.ts`, `e2e/workoutGaps.spec.ts`, `scripts/shots.mjs`.
