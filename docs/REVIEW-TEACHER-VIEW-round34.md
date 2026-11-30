# Review: SPEC-TEACHER-VIEW v32.2, round 34

**Verdict: CLEAN.** 0 blockers, 0 major, 5 minor.

**Scope.** This round checks the v32.2 answers to round 33 (§0.2) and what those fixes added:
- the widened `stepOf` class `[a-z0-9.~-]`, with `sessionOf` kept as `split(':')[0]`;
- the student-only RLS on `toneturn_teacher_starts`, and how `teacher_student` derives `starts[*].status`;
- the rewritten writer registry;
- `recordPuzzleSolve`;
- the `pendingThrough` and `runFrom` bounds and the `dev` shape;
- SOCIAL v2.3's A-SOC-TV-1, -2, -4, -6 and -7.

**Compared against:**
- SPEC-TEACHER-VIEW v32.2, read from the working tree (uncommitted);
- SPEC-PROGRESS-MODEL v12.1, SPEC-LEVEL-TEST v2.7, SPEC-PLACEMENT v3.8 and SPEC-SOCIAL v2.3;
- SPEC-BADGES and SPEC-DAILY-ALLOCATION in the working tree;
- supabase/migrations up to 20261230000000;
- src/ at HEAD.

## Round-33 findings: status

| # | Status | Note |
|---|---|---|
| M1 `stepOf` rejects practice-step ids | Fixed | See "Checked and correct" for the id check. Fixtures and guards are extended. The relay to LT and PL is in §8, but one sentence was left out (minor 3) |
| M2 RLS calls an internal function | Fixed | The policy is `student = (select auth.uid())` alone, with select-only grants. `can_read2` stays internal. The two RLS cases are added to `tv-teacher-start-rls` |
| Minor 1 grammar completeness | Fixed | `vocal-<level>-<ts36>` (Vocal.tsx:855, VoiceTimed.tsx:104) and `mysong-<course>-<ts36>` (MySong.tsx:838, :941; App.tsx:4927) are verified. The `step-` writer is restated as "`stepSession` open only" (App.tsx:2017–2019) |
| Minor 2 registry names | Fixed, with a guard-scan gap | The five row-writer names and the six raw names match every real call site (see "Checked and correct"). See minor 4 for the scan pattern |
| Minor 3 puzzle writer | Fixed, with a new gap | The values now match game rows: `firstTry` 0, `total` 2, the `gameXpDays` cap, and `complete:<sessionId>` (progress.ts:868–888). See minor 1 for its minutes |
| Minor 4 `pendingThrough` bound | Fixed | It appears in the bounds row (§4.2), §4.4's `dev[id]` row (TV:1585) and `tv-projection-whitelist` |
| Minor 5 `starts` key and status | Fixed, with a precision gap | `starts` is in the fixed keys. Status is read from `ax:<course>:store` in `toneturn_drill_items`. See minor 2 |
| Minor 6 PM relay | Fixed | It is in §8. PM v12.1 §3A.1 (:870) still lists the cadence builder and Perform as effort writers. That is now PM's to adopt |
| SOCIAL v2.3 §9.2a | Applied | The deterministic choice, the 4-column return, `runFrom`, the cross-week `pendingThrough` and the bounds all match SOCIAL :1221–1225 word for word. One name is stale (minor 5) |

## Minor

### 1. §4.2.2 progression puzzle: its minutes are booked as Ear, not as "Other measured practice"
- **Where:** §4.2.2, the "progression puzzle" bullet; the kind table's `games` row.
- **Problem.**
  - The spec says the puzzle row has "no `durationMs` (its minutes come from `dev`)". It also says the puzzle reaches "the teacher's 'Other measured practice'".
  - But the `puzzle` route's clock kind is **`lesson`** (practiceTime.ts:52, `puzzle: 'lesson'`), and `recordPuzzleSolve` does not call `bookGameRun`.
  - So the screen's time goes through the tail of `setPracticeContext` (practice.ts:139–152) into a ledger bucket of kind `lesson`. That bucket maps to `minuteArea` **`ear`** (§4.2: ear ↔ `lesson`). As a result:
    - the time shows in the student's and the teacher's **Ear** measured minutes;
    - it does not show in "Other measured practice";
    - the row itself is kind `games`.
  - That is the mismatch between row kind and ledger bucket that the ledger table (TV:1205–1217) is meant to rule out.
  - Two smaller gaps:
    - **The session id carries `<course>`.** So "the first solve of the day is the row" really means "the first solve per course per day". A solve in a second course writes a second row that also earns XP.
    - **The capped-day case is not stated.** When the day's games XP is used up, XP = 0. The spec does not say whether a 0-XP row is still written. One must be, to keep the streak day that `markPracticeDay` gave, but `applyGameRun` writes no row at XP 0 (progress.ts:938).
- **Fix.**
  - Make `recordPuzzleSolve` book the lap with `bookGameRun('prog-puzzle', { pass: true })`, or move `puzzle` to `game` in `ROUTE_KIND`. Then the time lands in ledger `game`, which is "Other measured practice".
  - Add "no `lesson` bucket from the puzzle screen" to `tv-prog-puzzle-row`.
  - State the course rule: either drop `<course>` from the session id, or say "first solve per course per day".
  - State that a pts > 0 solve on a capped day still writes the row with XP 0.
  - Add `recordPuzzleSolve` to the kind table's `games` writer text ("Written by `applyGameRun` …").

### 2. §4.2.2 M8 / §4.3: the `applied` status compares `at` values without a fixed format or precision
- **Where:** §4.2.2, "Teacher's view"; §4.3, the `toneturn_teacher_starts` row.
- **Problem.**
  - `applied` requires that `placedTier[area].at` **equals** the start row's `at`.
  - The row's `at` is `now()`, a timestamptz with microseconds. PostgREST returns it as text, for example `…T10:00:00.123456+00:00`.
  - If the client folds the value through `new Date(at).toISOString()`, as the codebase does elsewhere, it is cut to milliseconds with a `Z` suffix. The equality then never holds, and every applied start reads `replaced`.
  - `mergePlaced` (LT §4.5) also compares `at` strings by text order. Mixing `+00:00` and `Z` forms only misorders values inside the same second, so the effect is negligible, but it adds another reason to fix the format.
- **Fix.** Pin one of these two:
  - the RPC stores `at = date_trunc('milliseconds', now())`, the client folds `new Date(at).toISOString()`, and the definer function compares `(rec->>'at')::timestamptz = s.at`;
  - or the client keeps the server string verbatim, and the comparison casts both sides to timestamptz.

  Add a case to `tv-teacher-start-prior`: a start folded and synced back reads `applied`.

### 3. §8 LT relay: part of the LT text is left out
- **Where:** §8, the "To SPEC-LEVEL-TEST v2.7 / SPEC-PLACEMENT v3.8" row.
- **Problem.**
  - The relay asks for the new `[a-z0-9.~-]` class only.
  - But LT v2.7 §6.2 (:612–613) and A-LT-TV-3 (:938–939) still scope the carrier to "topic, `lesson:` and check steps". TV v32.2 corrected that to "the `stepSession` open only" (round 33 minor 1).
  - LT's `lt-step-session-id` (:892) and its length note (:942–944) do not cover practice-step ids.
- **Fix.** Extend the relay:
  - LT §6.2 and A-LT-TV-3 state the scope as "`stepSession` opens only (topic steps and their practice steps, App.tsx:2017–2019)";
  - `lt-step-session-id` adds a practice-step id (`~u123p2`), keeping the ≤ 64 bound.

### 4. §4.2 writer registry: a bare-name scan matches pure functions and store internals
- **Where:** §4.2, "The writer registry".
- **Problem.**
  - `tv-result-writers-listed` "scans for the five row-writer names", and the registry lists **UI** call sites. But each of these names also matches something that is not a UI call site:
    - **`payBonuses`** is also a pure function (momentum.ts:168), called inside progress.ts:1476;
    - the store's `payBonuses` calls **`this.recordCompletion`** (progress.ts:1088);
    - **`gameEvents`**, in the raw half, is pure (gameRating.ts:143) and is called at progress.ts:1213.
  - A literal name scan therefore either fails on these internal sites or needs an allow-list that the spec does not define.
  - There is no hole: every row write is still reached through one of the eleven names.
- **Fix.**
  - Define the scan as `store.<name>(` member calls in src/ (excluding tests), plus an explicit list of progress.ts internal calls: :1088, :1030, :1222, :1243, :1213 and :1476.
  - Note that `recordGame2` and `recordGameRounds` also write `games` rows through `applyGameRun` (:1222, :1030). They are listed in the raw half.

### 5. §4.2 / §4.3 / §8: stale `toneturn_alive_on`, and the digest named as a streak reader
- **Where:**
  - §4.2 "Covered days by reason" (TV:1099: `toneturn_streak_cover` "read only by `toneturn_alive_on`");
  - §4.2 "Reported streak" (TV:1100, the callers list);
  - §4.3, the `toneturn_shown_streak` row (TV:1513);
  - §8, the "Server streak" row (TV:1787: "`duets_view` reads `toneturn_alive_on`").
- **Problem.**
  - SOCIAL v2.3 (:122, :366–379, :724) **replaces** `toneturn_alive_on` with `toneturn_day_state`. It reads `toneturn_shown_streak` once per partner in `toneturn_duets_view`, so `duets_view` is the caller.
  - The same lists name "the digest" as a caller and reader of the reported streak. But §4.3's `toneturn_digest` row returns "no `xp`, `streak` or `sessions`".
- **Fix.**
  - Replace `toneturn_alive_on` with `toneturn_duets_view` (via `toneturn_day_state`) in the four places.
  - Drop "the digest" from the callers and readers of `toneturn_shown_streak`.

## Checked and correct
- **Every `step-` id against `split(':')[0]` and `stepOf`.**
  - `stepSession` returns a session only for `kind === 'topic'` (path.ts:2005).
  - Its step ids are `topic:<topic>:<level>` (path.ts:363). Every `TOPIC_GEN` key matches `^[a-z0-9-]+$`, and the longest is 18 characters.
  - Practice steps are `${base.id}~u${n}p${k}` (path.ts:1605), always from `kind: 'topic'` bases (:1610, :1626, :1628).
  - Neighbour moments (`moment:<course>:…`) point at `tech:` levels, so they never reach `stepSession`.
  - After the `.` encoding, every id is in `[a-z0-9.~-]` and holds no `:`. So `sessionOf` returns the whole id. Its `g:` branch (path.ts:984) does not apply.
  - The greedy middle group still ends at the last `-`, and the ts36 group has no `-`, so practice ids parse unambiguously and decode to the id that `virtualStep` rebuilds (`split('~')[0]`, path.ts:1794–1796).
  - The slot parsers `key.slice(9)` (App.tsx:3389, :3797) take the `~` as is.
  - Length: at most 27 + 7 = 34 ≤ 40, so 5 + 6 + 1 + 34 + 1 + 8 ≤ 64.
- **No other session-id parser is affected.** I grepped every `sessionId.` method (resultMinutes.ts:20, practice.ts:257–258) and every builder (`sessionId:` literals, Lesson.tsx:156, Vocal.tsx:855, VoiceTimed.tsx:104, MySong.tsx:838, :941, ImprovStudio's `phrase-` / `trade-` / `rot-`, sharerBonus.ts:23). All are in §4.2.0's table, and none collides with `step-`.
- **Teacher-starts RLS.**
  - The policy calls no function, and there are no write grants. The definer function `teacher_student` reads `toneturn_drill_items`, which is revoked from `authenticated` (20261211:16) but readable by the definer.
  - Only the latest epoch's rows survive a put (20261213:19), so the status reads the live store row.
  - The status leaks only "applied or replaced" for this teacher's own rows.
  - With two teachers' priors, the later `at` wins in `mergePlaced` (LT §4.5), so only the later start reads `applied`.
- **Writer registry against src/.**
  - Row half, UI call sites:
    - `recordCompletion`: App.tsx:547, :1133, :1858, :2109, :2275, :2371, :2592, :4669, :4702, :4894, :4927, :4952, :4967; Lesson.tsx:228;
    - `recordVocal`: Vocal.tsx:1162, VoiceTimed.tsx:199;
    - `recordTierRun`: Tournament.tsx:112, :357; TrueFalse.tsx:287;
    - `payBonuses`: App.tsx:1804, :1822, :2259, :3030.
  - Raw half: `recordGame2` (11 App sites), `recordGameRounds` (Games.tsx:353), `recordTrueFalse` (TrueFalse.tsx:283), `recordRatingEvents` (App.tsx:4803, :4897, :4975; Perform ×4) and `markPracticeDay` (App.tsx:554, :4283, :4759).
  - No row is written outside these names. `applyResult` and `applyGameRun` have no callers outside progress.ts, except sync.ts:36, the listed non-writer.
  - The allow-listed resets are at App.tsx:2272–2273 and :2588–2589.
- **`recordPuzzleSolve`.** The values below are checked; the gaps are in minor 1.
  - Lesson `game-prog-puzzle` passes the `lesson_id` CHECK.
  - The session `game:prog-puzzle:guitar:20261130` is 32 characters, within 4–64.
  - XP ≤ 20 ≤ 20 × `total`.
  - A second device's same-day row is dropped by the upsert's `ignoreDuplicates` (cloud.ts:147, :152), not marked refused.
- **`pendingThrough` and `runFrom` bounds.**
  - The largest `pendingThrough` is at r = ws, t = 1: we + 6 = r + 12 ≤ r + 13.
  - The smallest is `first` ≥ r. So `row day ≤ pendingThrough ≤ row day + 13` never drops a valid value written to today's row, or to yesterday's.
  - `runFrom` ≤ `aliveThrough`, because a run's first day is practised or covered.
  - The scan window today − 22 still covers the longest validity (row day + 21, + 1).
  - The `dev` row (TV:1585) has the new shape. The merge takes `streak` whole by `at`.
- **SOCIAL v2.3.**
  - `toneturn_shown_streak`'s 4 columns match `duets_view`'s `select s.run_from, s.alive_through, s.pending_through` (SOCIAL :724) and friends' `s.cur` (:454).
  - The function is internal. Its callers (`friends`, `duets_view`, `my_classes`, `teacher_student`) are definer functions.
  - Null dates when `cur` = 0 make `day_state` fall back to durable data only, as SOCIAL states.
  - A-SOC-TV-4's call-site wording is applied verbatim.
