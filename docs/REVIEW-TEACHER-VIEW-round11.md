# Review round 11: SPEC-TEACHER-VIEW v11 (commit b8d069b7)

**Reviewer:** independent. No spec or code was edited.

**How it was checked.**
- Read v11 cold, then round 10 to confirm R1–R4 and its 10 minor notes.
- **Code on HEAD b8d069b7.** `git diff --stat 951f5e34 HEAD -- src supabase` is empty, so the spec's file:line citations still hold. Files read:
  - storage/progress.ts: `putProgress` / `loadProgress` / `saveProgress` (:966–:982, :1375), `applyResult` (:870–:905, the `history` cap at :897), `addSessionStats` (:1568), `practiceDays` (:1587), all store writers;
  - storage/sync.ts `mergeResults`, `rebuildProgress`; cloud/cloud.ts `syncProgress` (:125–:148); storage/freshStart.ts in full; storage/kv.ts; storage/profile.ts :33–:47; storage/practice.ts `commit` (:85), `book` (:218);
  - ui/App.tsx: `runSync` (:647–:660), `take` / `noteTake` / `techResult` (:2195–:2276), the Drills route `onBack` (:5053–:5055) and `onTestDone` (:5076–:5079), the Lesson `onStep` five-answer rule (:4280–:4283), the unit-mastered effect (:1850–:1865); ui/Drills.tsx :444, :688, :704; ui/Vocal.tsx :1140–:1162; engine/courseStart.ts :198–:210; src/pwa.ts (update and `controllerchange` handling);
  - e2e/freshStart.spec.ts and a count of every e2e / script / test file that seeds the IDB `progress` key directly.
- **Live DB, read-only** (`db-query.py -e`). Catalog and aggregate queries only; no ids, emails or tokens were printed:
  - the definitions of `toneturn_my_classes`, `toneturn_class_detail`, `toneturn_class_vocal`, `toneturn_class_median`, `toneturn_class_board`, `toneturn_streak`, `toneturn_practised_on`, `toneturn_week_measure`;
  - the public functions that read `toneturn_lesson_results` (9, which matches §4.3) and those that mention `placement` (`friends`, `my_classes`);
  - post-cutoff row counts: 2 users, at most 32 rows each, 0 `placement` and 0 `technique-test` rows.
- **Other specs:**
  - SPEC-BADGES v2 as committed (62eb9477), §10 A-PM-3;
  - SPEC-BADGES **v3 in the working tree** (uncommitted, in progress): D8, §0.4 R1, §2.4, §10;
  - SPEC-PROGRESS-MODEL v4 (f49c0ee4): it contains no A-PM-3 and no `test` kind yet.

## Verdict: NOT CLEAN

**What holds.**
- **The writer inventory is still exact.** The 23 store writers, the 8 UI `saveProgress` sites (App.tsx:1662, :1671, :1800, :1861, :2572, :2573, :2900, :2923), App.tsx:653 and freshStart.ts:101 are the only progress writers. profile.ts:40 is the only other direct reader of the `progress` key in `src/`.
- **The `lesson_results` reader list matches the live catalog** (9 functions).
- **No live path deadlocks on the progress lock.** The AsyncLocalStorage watchdog is buildable (round 10 minor 1).
- **Round 10 R2's gate texts are fixed.** Gate 2 now names hands, slow and self-directed takes. Gate 4 now names timing habits. Gate 0 now names sessions, `.u`, `done` and the `profile` unit.
- **`kb` is out of every phase, test and size table.** Two prose remnants remain (minor 3).

**Four blockers:**
- **R1.** `mergeSynced` and `replaceProgress` rebuild from `Progress.history`, which `applyResult` caps at 100 rows. Every sync then throws away XP, lesson counts, events and stats from all older rows.
- **R2.** The `progress.v2` key move is under-specified, and read literally it destroys data:
  - it fixes the old-build tab only for this one epoch;
  - it loses an old tab's unsynced writes;
  - two new tabs can race the migration;
  - the e2e suite seeds the old key.
- **R3.** `TEACHER_FIELDS` does not cover every leaf the teacher RPCs serve, so the generated whitelist would strip live fields or `tv-disclosure-exact` fails. `class_vocal` is the main gap. Nothing binds the TS table to the SQL projection, and nothing versions the disclosure.
- **R4.** The `test` kind is incomplete and does not match the A-PM-3 text that BADGES v3 is drafting:
  - a level test started from the hub ends in a `technique` row;
  - "App.take() books nothing" leaves `technique-test` with no row;
  - the client practice-day and minutes readers are not amended.

---

## Blockers

### R1. `mergeSynced` / `replaceProgress` rebuild from a 100-row history (phase 0; lost data on every sync)

**Evidence.**
- `applyResult` keeps `history: [...p.history, r].slice(-100)` (progress.ts:897), while `xp`, `lessons`, `ratingEvents`, `stats`, `counts` and so on accumulate over **every** row.
- `syncProgress` returns `rebuildProgress(mergeResults(mine, remote), local)` (cloud.ts:147). Its XP and aggregates are folded over all server rows, but the returned `history` holds only the newest 100.
- §4.2 defines `mergeSynced(merged)` = `rebuildProgress(mergeResults(currentResults(reRead.history), merged.history), reRead)`. Both inputs have at most 100 rows. So the rebuild folds at most about 100 rows:
  - XP falls to the newest ~100 rows' XP;
  - `lessons` (best and completions), `ratingEvents` from results, `stats.xpByDay` and `goodSessions`, and `placementUnlocks` lose every older row;
  - `rebuildProgress` restores only the fields it copies from `local` (sync.ts:43–80).
- This happens on **every** `runSync` (load, and after each recap) for any student with more than 100 post-cutoff results. A daily technique-plus-Ear user passes 100 rows within weeks. Live there are at most 32 per user, so no data is hit yet.
- `replaceProgress` and the progress.v2 migration (R2) use the same `rebuildProgress(currentResults(reRead.history), …)`.
  - A signed-out user has no server copy, so a migration that rebuilds loses their XP for good.
  - At an epoch bump the kept rows are recent, so `replaceProgress` itself is mostly safe, but the formula is wrong in principle.

**Fix.**
- Have `syncProgress` return the full merged row list (for example `{ rows: mergeResults(mine, remote), progress }`). Define `mergeSynced(rows)` = `rebuildProgress(mergeResults(currentResults(reRead.history), rows), reRead)`, with `rows` the **complete** server ∪ local set.
- Or keep the rebuilt `merged`, and inside the section re-apply to it only the local rows that are absent from `rows`: `reRead.history` rows whose `sessionId` is not in the downloaded set, folded with `applyResult`, plus the `rebuildProgress` local-field copy from `reRead`.
- For `replaceProgress`, state that it is correct only because the kept rows are a subset of the last 100. Or rebuild from the server set after the next `runSync`.
- **Fixture `tv-merge-synced-over-100`:** 150 post-cutoff rows on the server and 1 recorded in flight. After `mergeSynced`, `xp` = Σ of all 151 rows and `lessons[*].completions` count all of them.

### R2. `progress.v2`: the migration rule destroys data, the fix covers one epoch only, and old-tab writes are lost (phase 0)

**Evidence.**
1. **The migration rule.** §4.2 says the new build migrates the old `progress` value once, "through `replaceProgress`'s rule (`currentResults`)".
   - `replaceProgress` = `rebuildProgress(currentResults(…), keepStreak(reRead))` with `drillItems` emptied, plus wiping the ledger, coach runs, `PROGRESS_DBS`, `uploadedIds` and `refusedIds`.
   - `keepStreak` (freshStart.ts:83–88) is `emptyProgress()` with only `streak` and `stats.days`. So `rebuildProgress` copies **empty** `games`, `daily`, `ghosts`, `vocal`, `awards`, `counts`, `ranks`, `badges`, `bests`, `pitchMemory`, `gameTiers`, `sessions` and rewards from it (sync.ts:43–80).
   - Nothing says the migration is tied to an epoch bump. Applied on a normal upgrade, it wipes every user's drill items, awards, badges, counts, vocal data and ledger, and with R1 their XP too.
   - Even read charitably as "filter `history` only", it is a rebuild, which R1 makes lossy.
2. **One epoch only.** The resurrection that round 10 R1 described happens at **every** epoch bump: memory "fresh-start-round" treats bumps as a recurring tool. The next bump ships in a build whose old tabs already write `progress.v2`, so the same old-tab write lands again.
3. **Old-tab writes are lost, not only blocked.**
   - pwa.ts:71–74 reloads only the tab that asked for the update (`updateRequested`). Other open tabs keep running the old JS, so old-build tabs are real.
   - Once `progress.v2` exists, the new build "never reads the old key again". Anything an old tab writes afterwards is gone locally:
     - results not yet uploaded: old builds upload only in `runSync`, at load and after a recap (D16);
     - every local-only field: `vocal`, `games` / `gameBests`, `g:` events, `daily`, `puzzles`, `awards`, `counts`.
   - The spec says those writes reach the new build "only through the server". For rows written after the old tab's last `runSync`, and for every local-only field, they never do.
4. **Two new-build tabs.** The spec does not say that the migration runs inside the `toneturn-progress` section, or that it re-checks "v2 absent" there. Two tabs that open together can each migrate. The second overwrites v2 with the old key after the first tab has recorded a result.
5. **Ordering with the fresh start.** `freshStartIfNeeded` reads through `store.loadProgress()`. The spec does not say whether the migration runs before it (so the wipe sees the user's data) or after it. If the wipe runs first and v2 is empty, then `used` can be false and the epoch is marked as done with nothing wiped. Then the migration copies the old, unwiped progress.
6. **Tests and tools seed the old key.** 91 e2e, script and test files write `kv.put(progress, 'progress')` directly (e.g. scripts/shots.mjs:41). e2e/freshStart.spec.ts:40 reads `progress` back and expects `history.length === 0`, which fails once the wipe writes v2.
7. **The old key is never removed**, so a pre-wipe copy stays in IDB for good. A downgrade, or a cached old SW, reads it back.

**Fix.**
- **Separate two operations.**
  - **Key migration:** a verbatim copy, `v2 = old`. Run it inside the progress section, only if v2 is still absent when re-read there. Run it **before** `freshStartIfNeeded`.
  - **Fresh start:** `replaceProgress`, unchanged, on v2.
- **Key per epoch.** Store progress under `progress.<PROGRESS_EPOCH>` (or record the epoch inside the record and refuse writes whose epoch is stale), so every future bump also shuts out old tabs. The key move then is the general fix, not a one-off.
- **Import old-tab writes that are not resurrections.** On each load, and on `visibilitychange`, if the previous key changed after the migration (a `rev` or `history` high-water stored at migration), import from it:
  - rows with `completedAt` ≥ max(cutoff, migration time), through `mergeResults`;
  - the local-only fields by the same merges `rebuildProgress` uses.

  At an epoch bump, import only rows ≥ the new cutoff. Then delete the old key once no old tab can still be open (for example 7 days after the migration).
- Give e2e one seeding helper that writes the current key. Update freshStart.spec.ts.
- **Fixtures:**
  - `tv-v2-migration-verbatim`: drill items, awards and vocal survive a non-epoch upgrade;
  - `tv-v2-migration-two-tabs`;
  - `tv-old-tab-row-after-migration-imported`;
  - `tv-epoch-bump-twice-old-tab` (a second bump with an old v2 tab).

### R3. `TEACHER_FIELDS` does not cover the served leaves, and nothing binds it to the SQL projection (phase 0; the "cannot drift" claim)

**Evidence.**
- **`class_vocal` is a teacher RPC, and it has no row.** Live it returns per student, over 30 days:
  - `takes`;
  - `score`;
  - `intonation`;
  - `stability`;
  - `vibrato_evenness`;
  - `transition_ms`;
  - `right_notes`.

  §4.3 keeps it ("old clients keep calling it and now get floored data"). It is missing from the gate table, from every gate text, and from `tv-disclosure-exact`'s RPC list (`my_classes`, `teacher_student.*`, `class_detail`, `class_snapshots`). A student who sings is never told that their teacher sees their intonation and vibrato scores.
- **Other served leaves with no row.** Under the rule "a leaf is served only if it has a row", the generated whitelist strips each of these, or the test fails on them:
  - **`teacher_student.enrolment`** {`name`, `lesson_dow`, `status`, `joined_at`, `share_history`};
  - **`class_detail` students** (`joined_at`, `name`, `status`, `lesson_dow`, live);
  - **`my_classes` identity** (`user_id`, `name`);
  - **`teacher_student.submissions`** {`assignment`, `minutes > 0`, …}. The table has a row only for **`class_detail`** submissions, which drop `minutes`, and §3.4 needs "minutes only when > 0";
  - **`teacher_student.levels`**: the RPC key is not mapped to the `course_levels` rows;
  - the day-row **`dev`** fields that §4.4 stores beside `findings`: `min`, `practised`, `kv`, `chMinutes` (minutes by ear, page and memory), and `improv {n, inSet}` (served through snapshot.ts:332 as `inScale`, a quality measure). `tv-disclosure-exact` enumerates "every leaf of `dev`", so it either fails on these or they are folded or stripped, and the spec does not say which;
  - the unit stamps (`at`, `live`, `v`, the fifth `itemDay` element `at`). The "never" row names only `seq`, `srvAt` and device ids.
- **The TS table and the SQL whitelist are not bound.**
  - `TEACHER_FIELDS` lives in `engine/teacherSees.ts`.
  - The whitelist lives in the plpgsql `snapshot_project` and in each RPC's `jsonb_build_object`.
  - "Generated from it" names no codegen step and no parity check. `tv-kind-parity-sql` does that job for kinds, but nothing does it here.
  - So a migration can serve a new leaf, or a client release can render a new phrase, independently. That is exactly the drift the table is meant to prevent.
- **The consent is not versioned.** `teacherSeesSeen` stores a phase number. If a row is added to an existing gate (for example `class_vocal` at gate 0), students who pressed OK on that gate's old text never see the new phrase, and the data still flows.

**Fix.**
- **Add rows:**
  - `class_vocal` (gate 0: "your singing scores: intonation, steadiness, vibrato evenness, note changes and right notes, over 30 days"), or retire `class_vocal`;
  - an **identity / enrolment** row ("your name and the day you joined");
  - a `teacher_student.submissions` row with `minutes`;
  - the day-row `dev` fields, or state that the projection folds `min` and `practised` into `minutes` and `days` and strips `kv`, `chMinutes` and `improv`;
  - the stamps, in the "never" row.
- **Generate the SQL side.** A build step emits a migration that seeds `toneturn_teacher_fields(leaf, rpc, gate)`. `snapshot_project` and the RPCs read that table. A test, `tv-teacher-fields-sql-parity`, compares the deployed table with the TS table, the way CI compares kind versions. Run `tv-disclosure-exact` against the deployed functions' real output.
- **Version the consent.** Store `teacherSeesSeen` as `{gate, hash}`, where `hash` is computed over that gate's rows. When the hash changes, show the card again. Until the student presses OK, serve the new leaves only if their gate is ≤ the gate already seen **and** the hash matches.

### R4. The `test` kind: hub tests, the `technique-test` row and the client readers (phase 0; parity tests; consistency with BADGES)

**Evidence.**
- **A test started from the hub ends in a `technique` row.**
  - Drills.tsx:688 / :704: a test opened from the hub, with no `startTest`, returns to the hub, not to `onTestDone`.
  - The route's `onBack` (App.tsx:5053–5055) then calls `techResult('technique')`, which records session `tech-*` with lesson `technique`.
  - TV's `test` rule matches lesson ids only (`placement`, `technique-test`). So that test is a teacher practice day with measured minutes.
  - BADGES v3 (working tree, §0.4 R1, D8, B6 b2) requires "exactly one `technique-test` / `placement` row, hub-launched tests included".
- **"App.take() books nothing … session tally" leaves `technique-test` with no row.**
  - `noteTake` (App.tsx:2262–2265) is the tally that `techResult` reads. `techResult` returns `null` when `t0 = 0` (:2274).
  - So `onTestDone` → `techResult('technique-test')` (:5078) writes nothing.
  - Yet Z2 shows a "Level test · Keys" event, `tv-server-streak-matches-client` uses a `technique-test`-only day, and courseStart.ts:207 `levelTested` reads `technique-test` rows.
  - BADGES v3 says the test "ends in exactly one" row, which implies its own counts are passed to `techResult`. TV does not say so.
- **The client readers are not amended.** §8 amends `practiceDays` and `addSessionStats` only for `log:*`. On HEAD:
  - `practiceDays`' history loop (:1589–1593) and `addSessionStats` (:1574) count a `placement` row as a practice day;
  - the Lesson `onStep` rule (App.tsx:4283) calls `markPracticeDay` after five answers, placement included;
  - `sessionsSince` (courseStart.ts:198) counts placement as a course session;
  - `resultMinutes` (§8) counts its duration as Ear minutes.

  So the client still counts a placement-only day, and `tv-server-streak-matches-client` ("neither counts"), `tv-practice-days-games-improv` and `tv-minutes-parity` fail. BADGES v3's changelog lists `practiceDays`, `addSessionStats`, `sessionsSince`, `markPracticeDay` and `bookDrillTake` (ledger kind `test`). TV does not.
- **The ledger table** (§4.2 "Row kind → Ledger kind") has no `test` row, although the kind table says "Its ledger kind is `test`". The `xpCounted` tail of `technique-test` would therefore fall to `technique`. §8 `snapshot.ts minutesOf` and `tv-dev-min-no-offapp-tool` name only offapp and tool.
- **An open-ended set.** "every other level-test kind A-PM-3 lists": A-PM-3 v2 lists none, and v3 names exactly `technique-test` and `placement`. `tv-kind-parity-sql` cannot enumerate an open set, and its enumerated id list omits `technique-test` (and `encore`, `technique-songs`).
- **The canonical source does not exist yet.** TV cites "canonical in SPEC-PROGRESS-MODEL E0 amendment A-PM-3". PM v4 has no A-PM-3. Committed BADGES v2 A-PM-3 is per take and has no result kind. The kind exists only in the uncommitted BADGES v3 draft. BADGES v3 also says the `patchProgress` alias "is not needed" (its §2.6 note), while TV v11 adds it and lists it in `tv-update-progress-all-writers`.

**Fix.**
- **State the closed set:** kind `test` = lesson `technique-test` or `placement`. Give the TV-side obligations that follow from BADGES v3 D8:
  - every level test, hub-launched included, ends in exactly one `technique-test` row, with its counts passed explicitly to `techResult`, XP 0;
  - the hub `onBack` path writes no `technique` row for test takes.
- **Amend in §8:**
  - `practiceDays` and `addSessionStats`: skip kind `test`;
  - the five-answer `markPracticeDay`: not for placement;
  - `sessionsSince`: skip `test`;
  - `resultMinutes`: `test` is not measured;
  - `bookDrillTake` and the `xpCounted` tail: ledger kind `test`;
  - the ledger table: `test → test`.
- **Add fixtures:** a hub-launched test (`tv-hub-test-is-test-kind`) and a `startTest` test (exactly one `technique-test` row). Add `technique-test`, `encore` and `technique-songs` to the parity list.
- **Pin and align.** Pin the citation to BADGES v3 once it is committed. Agree with BADGES on `patchProgress`: either both specs keep the alias, or TV lists the badge writer directly.

---

## Minor notes

1. **The cross-tab ledger merge is wrong (round 10 minor 5 fix).**
   - The ledger buckets are counters incremented by `book()` (practice.ts:218–227).
   - Two tabs that each add to the same bucket from different cached bases produce two values. Per-bucket max keeps one and loses the other tab's increment. The same holds for `bookItem` counts.
   - "Exact because a bucket only grows" is true only for a single writer.
   - Fix: inside `toneturn-ledger`, re-read, then **apply this booking's delta** (`bookTime` / `bookItem` on the re-read ledger), then write. Old-build tabs still write without the lock; state that.
2. **Lock nesting.** `recordCompletion` holds `toneturn-progress`, then `bookResult` → `commit` takes `toneturn-ledger`, then `dayListeners` → `markPracticeDay` requests `toneturn-progress`. State that listeners fire **after** the ledger lock is released and are never awaited inside it. Extend the watchdog to the ledger lock. Also state the nesting order of `drillLock` and `navigator.locks`.
3. **Deferred-feature remnants.** §0.1's I4 row still says "The teacher still sees a raw per-key timing table in Detail … (§3.2 Z3)". Appendix A's status line says "The teacher sees only the raw per-key timing table (§3.2 Z3)". Both contradict A.6 ("no per-key timing in any phase"). Nothing else depends on `kb` or I4.
4. **Stale text.**
   - §4.2 :763 still pins "HEAD b437d6ca" (round 10 minor 7 is again not fully fixed).
   - §7 phase 0 says `TEACHER_SEES`; it should be `TEACHER_FIELDS`.
   - §8's dependency row still reads "SPEC-PROGRESS-MODEL v3 (e1253a59)".
   - The UI-sites table header reads "v10".
5. **`done` wording.** Live `my_classes` `done` is the number of class members with a matching result after `created_at`: 0 or 1 for a student-specific assignment. The phrase "how many times you completed each assignment" overstates it. Use "whether you completed each assignment".
6. **Session item chips have no source.** `teacher_student.sessions[*].items` is "the list of item ids practised". Technique rows carry `items: []` (App.tsx:2275), and Ear rows carry question ids. Define the source (lesson ids per row, or drill item ids from the ledger's `bookItem` per session) and its gate. Drill item ids per day are otherwise gate 2.
7. **`keepStreak` inside `rebuildProgress`.**
   - `rebuildProgress` never copies `local.streak`, so the kept `streak.count` is replaced by one rebuilt from the kept rows. That is the value achievements.ts:95 reads.
   - `stats` is taken whole from `keepStreak` when it has ≥ the days, which drops the kept rows' `xpByDay` and `goodSessions`.
   - State both, or merge them.
8. **Old-client divergence.** Old student clients still count placement days (client streak) and book them as `lesson`, so they reach `legacyMin`. Add both to `tv-server-streak-matches-client`'s expected divergences for one release.
9. **The disclosure's scope.** The parent digest (practice days, minutes, `closed` items, the teacher's comments) and the class board and median exposures sit outside `TEACHER_FIELDS`. Put them in the same generated sheet as their own sections, so that one table covers everything the student is told.
10. **Two new-build tabs and the fresh start.** `freshStartIfNeeded` reads `EPOCH_KEY` outside any lock. Two tabs started together can both wipe, and the second wipe clears the first tab's fresh ledger, coach run and settings changes. Run the whole fresh start under `toneturn-progress`, and re-check `EPOCH_KEY` inside it.

---

## Round 10 checklist

| Round 10 item | Status in v11 |
|---|---|
| R1 `replaceProgress` / `mergeSynced` formulas, old-build tab | **Partly fixed.** The formulas follow the round 10 fix, but they rebuild from the 100-row `history` (R1). The `progress.v2` move blocks this epoch's old tab, but it is under-specified, it loses old-tab writes, and it does not cover later epochs (R2). Side stores are cleared (minor 10 fixed) |
| R2 disclosure exactness | **Partly fixed.** Every gap round 10 named has its phrase. The new single table misses `class_vocal`, enrolment and identity, the submission minutes and the day-row `dev` fields, and nothing binds it to SQL (R3) |
| R3 BADGES A-PM-3 drift | **Partly fixed.** The `test` kind exists, but hub tests, the `technique-test` row, the client readers and the ledger row are missing, and it is out of step with BADGES v3 (R4) |
| R4 `kb` | Fixed by deferral. Two prose remnants (minor 3) |
| Minor 1 nested-lock check | Fixed (AsyncLocalStorage plus watchdog); extend it to the ledger lock (minor 2) |
| Minor 2 App.tsx:1800 / :1662 | Fixed |
| Minor 3 `runSync` display | Fixed, subject to R1 |
| Minor 4 `uploadPending` window | Fixed |
| Minor 5 ledger cross-tab | **Fixed incorrectly**: max loses increments (minor 1) |
| Minor 6 PM v4 | Mostly fixed; §8 still cites PM v3 (minor 4) |
| Minor 7 HEAD pin | **Not fully fixed** (:763, minor 4) |
| Minor 8 `teacher_student.profile` | Fixed |
| Minor 9 `kb` details | Moot |
| Minor 10 fresh-start side stores | Fixed |
