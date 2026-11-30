# Review: SPEC-TEACHER-VIEW v32.1, round 33

**Verdict: NOT CLEAN.** 0 blockers, 2 major, 6 minor.

**Scope.** This round checks the v32.1 answers to round 32 (§0.2), and what those fixes added: the colon-free step session id and `stepOf`, the `sessionOf` `step-` branch, the slack-based `pendingThrough`, entry validity and `rest` reporting, `recordGame2`'s `opts.src = 'tool'`, the Perform cleanup regex, the teacher-start RPC and its RLS read path, §4.2.0 as a complete grammar, and the writer registry.

**Compared against:**
- SPEC-TEACHER-VIEW v32.1, read from the working tree (uncommitted);
- SPEC-PROGRESS-MODEL v12, SPEC-LEVEL-TEST v2.6, SPEC-PLACEMENT v3.7 and SPEC-SOCIAL v2.2 (f97e6993);
- SPEC-BADGES and SPEC-DAILY-ALLOCATION in the working tree;
- supabase/migrations up to 20261230000000;
- src/ at HEAD.

## Round-32 findings: status

| # | Status | Note |
|---|---|---|
| M1 `step-` ids with `:` | **Fixed, with a new defect** | The `.` encoding removes the colon, and `sessionOf`'s `split(':')[0]` now keeps the whole session id. But the narrowed `stepOf` character class rejects the practice-step ids that the same open path writes. See major 1 |
| M2 entry expiry | Fixed | Validity is `greatest(aliveThrough, pendingThrough) + 1` in §4.2, the bounds row and §4.3's `toneturn_shown_streak` row. The re-push triple includes `pendingThrough` |
| M3 stale `pendingThrough`, week-boundary dips | Fixed | The definition matches SOCIAL v2.2 §2.5 word for word. The fixtures trace correctly through the SQL (see "Checked and correct") |
| M4 cadence builder booked as `game` | Fixed | `opts.src = 'tool'` skips `bookGameRun` (progress.ts:1226), `statsAfterEvents` and `snapshot` (:1219–1220). The route's clock is `tool` (practiceTime.ts:58). No tier is passed, so `applyGameRun` (:1222) does not run |
| M5 Perform cleanup by prefix | Fixed | `^(improv\|read\|guitar\|clock):\d{13}$` matches only Perform.tsx:230, :354, :530 and :637. Every other `recordRatingEvents` caller is safe: App.tsx:4803 and :4897 (lick ids), :4975 (`improv:chart:`). So is rotationSheet.ts:287 (`improv:<kind>:<b36>`). Lesson event ids start with a session id that contains `-` |
| M6 RPC validates nothing | Fixed in the RPC | The new read path is broken; see major 2 |
| Minor 1 signature | Fixed | |
| Minor 2 read paths, lifetime | **Partly fixed** | See major 2 and minor 5 |
| Minor 3 §4.2.0 completeness | **Partly fixed** | Two row writers are still missing, and one claim about which steps carry `step-` is wrong. See minor 1 |
| Minor 4 stale text | Fixed | |
| Minor 5 step 0b Kept | Fixed | |
| Minor 6 registry | **Partly fixed** | See minor 2 |
| Minor 7 puzzle | **Fixed, with a new defect** | The values contradict the named writer; see minor 3 |
| Minors 8, 9, 10; A-SOC-TV-5 | Fixed | `g-rhythm`, `v-time`, `b-time`, `d-time`, `k-rhythm`, `k-read` and `g-reading` all exist in src/engine |

## Major

### 1. §4.2.0 `stepOf` rejects practice-step session ids, so a practice step never resumes
- **Where:** §4.2.0, the `step-` row, the "No colon" bullet and the "Open path" bullet; this also affects LT v2.6 §6.2's resume rule.
- **Problem.**
  - Consolidation fills units with **practice steps**, whose id is `` `${base.id}~u${n}p${++k}` ``, for example `topic:intervals-all:3~u4p1` (path.ts:1605, documented at :1786). They copy the base step's `kind: 'topic'` (path.ts:1789).
  - These steps open through the same `stepSession` → `openGenerated` branch (App.tsx:2016–2019). So the new open path writes `step-step-topic.intervals-all.3~u4p1-<ts36>`.
  - v32.1 narrowed the parser from LT's `(.+)` to `([a-z0-9.-]+)`. `~` is outside that class, so `stepOf` returns null for every practice-step session.
  - Consequences:
    - LT v2.6 §6.2 (cited by TV's "Open path" bullet) resumes a saved session "only when its `stepOf(sessionId).mode` equals the mode being opened". With a null parse, a practice step left mid-way never resumes and silently starts over. That breaks the never-lose-progress rule, and practice steps are common: up to two per new topic per unit.
    - `ownAnswered` and `quickPassed` (LT v2.6 3d) ignore these rows.
    - The new explicit `sessionOf` `step-` branch is specified as "returning the match of the full `step-` form". If it is built on `stepOf`'s pattern, it returns nothing for these ids, and every practice-step session collapses into one key in `subEvidence`. The plain `split(':')[0]` would have been correct.
  - The guards miss it. `tv-step-id-no-dot` and the 40-character bound are stated over step ids, but practice ids are generated per unit and are not in `stepCatalogue()`. None of the parity fixtures' sample ids has a `~`.
- **Fix.**
  - Widen the class to `^step-(step|probe|quick|pquick)-([a-z0-9.~-]+)-([0-9a-z]{6,10})$`, or use `([^:]+)`. Keep the decode `.` → `:`.
  - Specify the `sessionOf` branch as: an id starting with `step-` returns `id.split(':')[0]`. Equivalently, drop the branch and pin today's behaviour with a guard.
  - Extend `tv-step-id-no-dot` and the ≤ 40 guard to practice-step ids. Build them through `practiceStep` for the longest base and a 3-digit unit number.
  - Add `step-step-topic.intervals-all.3~u12p2-mi9xk2a1` to `tv-step-session-parity`, `tv-kind-parity-sql` and `tv-step-session-sessions-count`.
  - Add a fixture `tv-practice-step-resume`: a practice step left after 2 answers resumes with the same id and mode.
  - Relay the class to LT §6.2 and PL §9.5 with the `.` encoding already in §8.

### 2. §4.3 `toneturn_teacher_starts` RLS calls an internal function, so every read of the table fails
- **Where:** §4.3, the `toneturn_teacher_starts` row ("Read paths"); §4.2.2 M8 "Write"; §0.2 Minor 2.
- **Problem.**
  - The policy is `using (student = auth.uid() or (teacher = auth.uid() and public.toneturn_teacher_can_read2(teacher, student)))`.
  - §4.3 marks `toneturn_teacher_can_read2` as **internal**, which means "revoked from `authenticated` too" (§4.3, first paragraph).
  - A policy expression runs with the querying role's privileges. Postgres checks EXECUTE on every function in the expression when the executor starts, before any `or` short-circuit. So **every** `select` by an authenticated user, the student's own included, raises "permission denied for function toneturn_teacher_can_read2".
  - Result: the student's client can never read its starts at sync, M8 never folds, and `tv-teacher-start-prior` cannot pass.
  - The repo's precedent shows the rule. `toneturn_rooms`' policy helper `toneturn_is_room_member` is explicitly granted to `authenticated` (20261111000000:66, :264).
  - The obvious "fix" of granting `can_read2` to `authenticated` would be a **privacy hole**: any user could probe whether any teacher reads any student.
  - The teacher branch is also unnecessary. The teacher's view comes from `teacher_student`'s `starts[*]`, a definer function.
- **Fix.**
  - Make the policy `using (student = (select auth.uid()))` alone, with `grant select` and no insert, update or delete grants.
  - The teacher reads only through `teacher_student`, which is already gated by `can_read`.
  - Keep `can_read2` internal.
  - `tv-teacher-start-rls` adds two cases:
    - the student selects its own rows successfully, with RLS on and as `authenticated`, not as the owner;
    - a teacher's direct `select` returns no rows.

## Minor

### 1. §4.2.0 is still not the complete grammar
- **Problem.**
  - Two live row writers are missing from the session-id table:
    - `vocal-<level>-<ts36>`: Vocal.tsx:855 and VoiceTimed.tsx:104, through `recordVocal`;
    - `mysong-<course>-<ts36>`: MySong.tsx:838 and :941, written by App.tsx:4927 as lesson `my-song-<course>`.
  - The `step-` row says it covers "topic, `lesson:` and check steps". That is wrong.
    - Lesson steps open through `openLesson` (App.tsx:1957 → :1636), not `openGenerated`.
    - Check steps call `openGenerated` at App.tsx:1969, where no `how` is in scope.
    - The "Open path" bullet changes only the `stepSession` call (App.tsx:2019).
    - LT v2.6 (:897) says `step-` is "written only by `stepSession` lessons, so `stepId` is a topic step id".
  - Neither defect collides with any prefix; I checked src/.
- **Fix.**
  - Add the two forms, each with prefix parsing.
  - Restate the `step-` writer as "the `stepSession` open only (topic steps and their practice steps, App.tsx:2016–2019)", matching LT.
  - Drop the `lesson:` and check-step mention, or specify their open sites and mode.

### 2. §4.2 writer registry: the row half still names the wrong functions
- **Problem.**
  - `applyGameRun` has **no** UI call sites. It is called only inside progress.ts, at :1030, :1222 and :1243.
  - UI code reaches it through `store.recordTierRun` (progress.ts:1241; 3 UI call sites), which is in neither half. So a new `store.recordTierRun` call writes a game row and passes the guard.
  - The paragraph still says the registry lists "every call site of the row writers (`applyResult(`, TV's half)", that `tv-result-writers-listed` "scans the code for `applyResult(`", and that "an unlisted call of any of the seven fails CI". This contradicts the sentence v32.1 added: UI call sites of `recordCompletion`, `recordVocal` and `applyGameRun`, with `applyResult` internal.
- **Fix.**
  - Register the UI call sites of `recordCompletion`, `recordVocal`, `recordTierRun` and `payBonuses`.
  - `recordGame2` and `recordGameRounds` are already in the raw half.
  - Make the guard scan for those names, and correct the count and the two `applyResult(` sentences.

### 3. §4.2.2 progression puzzle: the stated row values contradict the writer named for it
- **Problem.**
  - "Written through `applyGameRun`" with `total` 1 and `firstTry` 1 is not what `applyGameRun` writes. It hard-codes `firstTry: 0` and `total: max(2, …)` (progress.ts:943), deliberately, "first_try 0 keeps games out of good sessions and perfect counts".
  - `applyGameRun` also needs a `tier: DynName` and moves `gameTiers` and `tierRuns` state, and the puzzle has no tier spec.
  - Its XP is `gameXp(...)` (gameTiers.ts:1277), not "the solve's points".
  - No store method is named. `applyGameRun` is pure, and `recordTierRun` prefixes the run id (`${game}-${runId}`), so the stated session `game:prog-puzzle:<course>:<yyyymmdd>` is not what it produces.
- **Fix.** Name a store method, for example `recordPuzzleSolve(pts, course)`. It applies `applyGameRun`'s daily cap (`gameXpDays`) and its `complete:game:<runId>` idempotency without the tier state, and writes `firstTry` 0 and `total` 2 like every game row. If `firstTry` 1 is intended, say why the puzzle may count as a first-try session. State the XP formula.

### 4. §4.2 / §4.4: `pendingThrough` has no server bound and is missing from the `dev` row
- **Problem.**
  - The bounds row ("Reported streak") clamps `aliveThrough ≤ row day + 21` but has no bound for `pendingThrough`.
  - A client with a bad clock or a bug that reports a far-future `pendingThrough` keeps its entry valid indefinitely. SOCIAL's `alive_on` clause 4 then keeps every current-week day alive, so the duet never breaks, and the friend and teacher `streak` never falls back.
  - §4.4's `dev[id]` row (TV:1567) still lists `streak {cur, best, aliveThrough, at}`.
- **Fix.**
  - Add the bound `pendingThrough ≤ row day + 6` to the bounds row. `snapshot_put` and `toneturn_shown_streak` drop a larger value as absent.
  - Add `pendingThrough?` to the §4.4 row and to `tv-projection-whitelist`.

### 5. §4.2.2 / §4.3 M8: the teacher's `starts[*]` has no fixed key and an underspecified status
- **Problem.**
  - `teacher_student`'s fixed-key list (§4.3, phase 1) does not include `starts`, so `tv-teacher-rpc-keys` would reject it.
  - `status` reads "the student's projected `placedTier[area].src`", but no projection or server source of the `ax:<course>:store` row is named.
  - With two teachers' starts for one area (the unique key is per teacher), both show `applied`, though only the later `at` is in effect.
- **Fix.**
  - Add `starts` to the fixed keys.
  - Name the server row that holds `ax:<course>:store` (SM §4.8), read by the definer function.
  - Define `applied` as: `placedTier[area].src = 'teacher'` **and** its `at` equals this row's `at`; otherwise `replaced`.

### 6. Unrelayed drift with PM §3A.1 (cadence builder, Perform)
- **Problem.**
  - PM v12 §3A.1 (:855) says the listed raw writers, the cadence builder among them, "stay in the internal Elo **and in effort (XP, minutes, streak, league, badges)**". TV §4.2.2 now says no row, no XP and `tool` time.
  - PM's source list still has `src: 'perform'`, and its G8-m fixtures include `read:` and `clock:`. All of these disappear with M2's Perform fold.
  - TV §8 relays neither change.
- **Fix.** Add a §8 relay to PM:
  - §3A.1 carves the cadence builder out of effort (TV §4.2.2);
  - `perform` becomes a forbidden source;
  - the `read:` and `clock:` fixtures become "absent after the fold", or move to `tv-perform-folded`.

## Checked and correct
- **No other `:` splitter of lesson ids.** I grepped every `split(':')`, `indexOf(':')` and `[^:]` pattern in src/. Only path.ts:985 (`sessionOf`) splits lesson item or event ids (`${sessionId}:${q.id}`, progress.ts:801, :822, :831; Vocal.tsx:1146, :1148, :1155; VoiceTimed.tsx:194). The others work on drill item ids, tags, lesson ids or step ids: courseSocial.ts:42 and :49, earSnapshot.ts:15, badges.ts, snapshot.ts and keyMastery.ts. No migration parses item ids with `split_part`.
- **Length.** 5 + 6 + 1 + 40 + 1 + 8 = 61 ≤ 64. Practice ids add at most about 7 characters to a 26-character base, so they stay within the 40-character bound once the guard covers them. `Date.now().toString(36)` is 8 characters until 2059.
- **`stepOf` structure.** The greedy middle group ends at the last `-`. A colon, a bad mode or a short ts36 is rejected. A step id never starts with a mode token, so mode parsing is unambiguous.
- **Duet fixtures, traced against SOCIAL v2.2 §2.5 SQL** (`toneturn_alive_on` clause 4: `p_day >= p_ws and p_day <= p_today and p_day <= p_through`, with `p_through = greatest(alive_through, pending_through)` and Postgres `greatest` ignoring NULL):
  - 6× silent after Monday: done 1, need 5, first Tuesday, rem 6, slack 1, so `pendingThrough` is Tuesday. Tuesday is alive, Wednesday is not. On Thursday the entry has expired, which is correct, because the week was lost on Wednesday.
  - 3×, Monday and Tuesday, read Thursday: `pendingThrough` is Saturday. Validity holds (Thursday ≤ Sunday). Wednesday and Thursday are alive.
  - Daily mode: no `pendingThrough`, and today > `aliveThrough`, so today is not alive.
  - Target met Wednesday, silent Saturday to Monday: `rest` rows for Thursday to Sunday fall within `current_date + 7`. Monday's walk starts at Sunday (a `rest` row), so there is no dip. Tuesday's lapse is SOCIAL's stated limit.
  - A device re-running on an unpractised day computes the same `pendingThrough`, so no re-push churn.
- **M4 path.** With `src: 'tool'`, only `withEvents` (rating events, base, `weekGains`), `bests` and `counts` remain. No `game` lap, no `stats.days`, no row.
- **M5 regex.** `Date.now()` is 13 digits; only Perform's ids are a bare prefix plus digits.
- **M6 RPC body.** It checks the course set, the fixed axis list with a guard against `axisLabel`, the level bound (voice ≤ 7) and `can_read2(auth.uid(), p_student)`, inside a security definer function, which may call the internal helper. Only the policy is wrong (major 2).
- **Minor 9 targets** exist: `g-rhythm` (guitarProbes.ts), `b-time` (bass.ts:2577), `d-time` (drumMore.ts:30), `v-time`, `k-rhythm` and `k-read` (badges.ts:420, :440).
