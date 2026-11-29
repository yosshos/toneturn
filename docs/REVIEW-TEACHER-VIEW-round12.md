# Review round 12: SPEC-TEACHER-VIEW v12 (commit c1645a1e)

**Reviewer:** independent. No spec or code was edited.

**How it was checked.**
- Read v12 cold, then round 11 to confirm R1–R4 and its 10 minor notes.
- **Code on HEAD c1645a1e.** `git diff --stat bb64f16b HEAD -- src supabase e2e scripts tests` shows only scripts/badge-pacing-model.mjs, so the spec's file:line citations hold. Files read:
  - storage/sync.ts in full (`mergeResults`, `rebuildProgress` :34–81);
  - cloud/cloud.ts `syncProgress` (:125–148);
  - storage/freshStart.ts in full;
  - storage/progress.ts: `putProgress` / `drillLock` / `loadProgress` (:963–982), `withEvents` / `withRatingGain` (:197–215), `applyResult` XP (:887), `mergeRewards` (:1530), `practiceDays` (:1587), `recordCompletion` (:1405);
  - storage/practice.ts: `loadLedger` / `commit` (:73–98), `book`, `bookDrillTake`, `bookResult` (:217–275);
  - ui/App.tsx: `noteTake` / `techResult` (:2262–2275), the Drills route `onBack` / `onTestDone` (:5053–5079);
  - engine/courseStart.ts `sessionsSince` / `levelTested` (:197–210); cloud/teacher.ts :94–95 and Classes.tsx:380 (`young`).
- **e2e / tests:** a grep for writers of the `progress` key, compared with Appendix B; the in-page read-modify-write sites.
- **Live DB, read-only** (`db-query.py -e`). Catalog queries plus one aggregate; no ids, emails or tokens were printed:
  - the public function list for teacher, class, snapshot and digest RPCs;
  - the definitions of `toneturn_class_detail`, `toneturn_class_vocal` and `toneturn_class_snapshots`;
  - the CHECK constraints of `toneturn_lesson_results`;
  - post-cutoff rows: 41 in all, max `total` 34.
- **Other specs:**
  - SPEC-BADGES v3 (ce6091ba) §10 A-PM-3 steps 0–9 and D8;
  - SPEC-PROGRESS-MODEL v4 (f49c0ee4), plus the v5 working tree (§3A.8, A-TV, :1588);
  - SPEC-DAILY-ALLOCATION v9, the note to TV (:1368);
  - SPEC-SKILL-MAP v7, as cited in TV §8.

## Verdict: NOT CLEAN

**What holds.**
- **`{rows, merged}` fixes round 11 R1's 100-row loss.** `merged` is folded over the full server ∪ local set, so XP, `lessons` and stats from older rows survive.
- **The key migration is now a verbatim copy, run before the fresh start, and re-checked inside the lock.** That is the right split.
- **The `test` kind is a closed set that matches A-PM-3 step 0 word for word**, including the order (after `reward`) and the `testResult` / both-exit rule (step 5).
- **The `patchProgress` alias is gone on both sides.** PM v5's §3A.8 is the same text.
- **The writer inventory and the lock order are unchanged and still exact.** No live path deadlocks on the ledger lock: every booking except a clock flush already runs inside a progress section.
- **Round 11's stale-text minors are fixed** (pins, `TEACHER_FIELDS`, PM v4, the "Target" header, `done`).

**Six blockers:**
- **R1.** `mergeSynced` applies `rebuildProgress`'s local-field copy on top of an already-merged base. It duplicates every memory-game `g:` event on every sync, and it drops the in-flight technique row's XP.
- **R2.** The old-tab import uses the same copy rules. They *replace* the new build's `vocal`, `games`, `daily` and more with the old tab's copy, and the trigger re-imports on every `visibilitychange`.
- **R3.** The fresh start holds `toneturn-progress` and then calls `replaceProgress`, which requests the same lock. That deadlocks at every epoch bump.
- **R4.** The consent model is half-migrated. `{[gate]: hash}` is compared with `≥`, merged by max, and contradicted by "gate 0 keeps flowing". The server table has nowhere to keep the hash.
- **R5.** The generated field table cannot be built as written:
  - its leaf column mixes stored names and served names, with transforms;
  - served leaves are still missing (`young`, level-test events, `class_vocal.name`);
  - `class_vocal` is outside the exactness test.
- **R6.** The `test` kind's exclusions are not carried into the operative tables (measured minutes, sessions, board `clean`). `bookResult` will also attach a `durationMs` to the test row, so level tests show measured minutes to the teacher.

---

## Blockers

### R1. `mergeSynced`: the copy step double-counts `g:` events and loses the in-flight technique XP (phase 0)

**Evidence.**
- §4.2 defines `next = copyLocalFields(extra.reduce(applyResult, merged), reRead)`, "where `copyLocalFields` is `rebuildProgress`'s local-field copy (sync.ts:43–80) factored out".
- **That copy is written for an empty base, not a merged one.**
  - sync.ts:39 takes `gameEvents` = every `g:` event of `local`.
  - sync.ts:50 appends them **unconditionally**: `[...rebuilt.ratingEvents, ...localLesson, ...gameEvents]`.
  - In `rebuildProgress` the base is folded from `emptyProgress()`, and result rows carry no `g:` events, so nothing is duplicated.
  - In `mergeSynced` the base is `merged`, which `syncProgress` already built with `rebuildProgress(…, local)` (cloud.ts:147). So it already holds `local`'s `g:` events.
  - The copy then appends `reRead`'s `g:` events again. Every `runSync` duplicates every memory-game event. The next sync starts from the doubled list, so the count doubles each time: 2ⁿ after n syncs.
  - This bypasses `withEvents`' trim (progress.ts:197), so nothing bounds it.
- **The duplicated events reach real readers:**
  - the Elo fold (`ratingsOf`, :192);
  - `withRatingGain` (Momentum);
  - `practiceDays`' `g:` branch (:1595);
  - snapshots, and from there the teacher.

  The other copy merges (`mergeCounts`, `mergeRanks`, `mergeRewards` with max / union) are idempotent. `ratingEvents` is the one that is not.
- **The in-flight technique row loses its XP.**
  - `applyResult` adds `r.xpCounted ? 0 : r.xp` (progress.ts:887). A technique row from `techResult` has `xpCounted: true` (App.tsx:2275), because its XP went into `reRead.xp` take by take.
  - `merged.xp` is folded from `rows` only, and `copyLocalFields` does not copy `xp`.
  - So `extra.reduce(applyResult, merged)` drops that row's XP until the next sync. `rebuildProgress` avoids this by rewriting `xpCounted: false` (sync.ts:36).
  - `tv-merge-synced-over-100` ("`xp` = Σ of all 151 rows") would catch this only if its in-flight row is a technique row. The spec does not say which kind it is.

**Fix.**
- Apply the extras as `rebuildProgress` does: `extra.reduce((p, r) => applyResult(p, r.xpCounted ? { ...r, xpCounted: false } : r, new Date(r.completedAt)), merged)`.
- Make the copy idempotent. Merge `ratingEvents` **by id** (`merged`'s, plus `reRead`'s events whose id is absent), never by appending `gameEvents`. Or define `copyLocalFields` as "the copy applied to a base folded from `emptyProgress()`" and say that `merged`'s own copied fields are replaced, not re-merged.
- **Fixtures:**
  - `tv-merge-synced-idempotent`: two consecutive `mergeSynced` calls with no new rows leave `ratingEvents` (with `g:` events) byte-equal;
  - make `tv-merge-synced-over-100`'s in-flight row a technique row with `xpCounted: true`.

### R2. Old-tab import: the copy merges overwrite new-build data, the trigger repeats, and rows get no aggregates (phase 0; data loss)

**Evidence.**
- **What §4.2 says.** "its new rows … are imported through `mergeResults`. Its local-only fields (`vocal`, `games`, `daily`, `awards`, `counts`, …) are imported by `rebuildProgress`'s copy merges."
- **Many of those rules replace rather than merge** (sync.ts:45–74). Each sets the field from `local`, which here is the **old key**:
  - `games: local.games`, `daily: local.daily`, `ghosts`, `tfBest`, `bests`;
  - `vocal: local.vocal`, `pitchMemory`, `drillItems`;
  - `gameKeys`, `gameTiers`, `gameXpDays`, `tierRuns`, `lastTierClear`;
  - `stats` (taken whole when it has ≥ the days).

  So one old-tab result replaces every vocal take, game best and daily-challenge mark the new build recorded since the migration. The old tab's `g:` events are appended again, as in R1.
- **The trigger repeats.** "if the previous key's high-water moved since `migratedAt`". After the first old-tab row, the high-water has moved since `migratedAt` on **every** later load and `visibilitychange` for 7 days. So the overwrite repeats each time the user returns to the new tab. Nothing records what was already imported.
- **Rows have no aggregates.** "through `mergeResults`" only unions arrays (sync.ts:6). The XP, `lessons`, `stats.xpByDay`, `applied` marks and so on of an imported row need `applyResult`. The only other way to get them is a rebuild from `history`, which is the lossy path that round 11 R1 removed.
- **Rows are not the only old-tab writes.** A high-water on `history` misses local-only writes that make no row: a vocal take before its session ends, a game round without XP, a puzzle, a daily mark. They are lost even though the import exists. This is less severe, but it should be stated.

**Fix.**
- Import with a **merge, never a replace**:
  - rows absent from the current key → applied with `applyResult` (`xpCounted: false`, as in R1);
  - `ratingEvents` by id;
  - the max / union merges where they exist (`counts`, `awards`, `ranks`, `badges`, `sessions`, rewards, `statsDays`);
  - for the replace-only fields, either:
    - per-field merges (`games` / `bests` by max per key, `daily` by union, `vocal.takes` by id, `drillItems` through `drillMerge`), or
    - a stated rule that these fields are **not** imported (old-tab vocal / game data is lost, which is accepted for ≤ 7 days).
- Store an **import watermark** (`importedRev` or the last imported `completedAt`) and import only what is newer. A repeat then does nothing.
- If the old key carries a `rev` (it does: `loadProgress` keeps `stored.rev`, progress.ts:955), trigger on `rev`, not on the `history` high-water.
- **Fixtures:**
  - `tv-old-tab-import-keeps-new-vocal`: the new tab records a vocal take; then the old tab records a result; then a `visibilitychange`. The new vocal take survives, and the old row's XP is counted once;
  - `tv-old-tab-import-idempotent`: two `visibilitychange` events with no further old-tab write change nothing.

### R3. The fresh start deadlocks on `toneturn-progress` (phase 0; the app hangs at every epoch bump)

**Evidence.**
- §4.2 says:
  - "**Fresh start.** The whole of `freshStartIfNeeded` runs inside `toneturn-progress`, re-checks `EPOCH_KEY` there, and applies `replaceProgress` to the current key";
  - `replaceProgress`: "Inside the section: …";
  - "Each section runs inside `navigator.locks.request('toneturn-progress', …)`".
- `navigator.locks` is not reentrant. A request for a held exclusive lock from inside its own callback waits forever. The fallback is the per-tab promise chain (`drillLock`, progress.ts:973), where an inner call queues behind the outer one that awaits it, so it deadlocks too.
- The key migration ("On load, inside `toneturn-progress`") has the same shape if it calls a section-taking write.
- `freshStartIfNeeded` runs before the app reads settings or progress (freshStart.ts:83). So when a device first loads a build with a new epoch, startup never finishes.
- The test watchdog (§4.2, "Nested-section check") would flag this in node, but the spec as written cannot be built.

**Fix.**
- Run the key migration and the fresh start as **one** section: `withProgressLock(async () => { migrateKeyIfAbsent(); if (epoch differs) replaceProgressUnlocked(); setEpoch(); })`.
- `replaceProgressUnlocked` is the body without the lock. `replaceProgress()` stays as a section only if anything else ever calls it (nothing does).
- State the same for the migration's copy: it writes through `putProgressUnlocked`.
- Add `tv-fresh-start-no-nested-lock` (an epoch-bump load finishes, under both the `navigator.locks` path and the fallback).

### R4. Consent per gate: the hash model is half-migrated and the server cannot enforce it (phase 0; the privacy floor)

**Evidence.**
- §4.1 "Consent per gate" defines `teacherSeesSeen` = `{[gate]: hash}`, served only if the gate "was seen **and** the gate's stored hash equals the current one".
- Several places still use the v11 scalar:
  - "the projection whitelist …: a leaf is served only if it has a row and `seen` ≥ its gate" (:570);
  - "The client pushes a unit only when `teacherSeesSeen` ≥ its gate" (:572);
  - "**The seen mark.** OK writes `teacherSeesSeen = phase`, a per-account synced setting **merged by max**" (:632). A max of a map of hashes is undefined;
  - `snapshot_project(p_data, p_view, p_seen)` and `class_snapshots` "returns `snapshot_project(…, 'teacher', seen)`" (§4.3) take one value.
- **Gate 0 before OK is contradictory.**
  - :633 says "Gate-0 data keeps flowing while the value is 0".
  - Under the hash rule, a student who has never pressed OK has no gate-0 hash, so gate 0 is not "seen".
  - v12 also adds rows to gate 0 (`class_vocal`, identity, `dev` minutes), so even a student who pressed OK on v11's text now has a stale gate-0 hash.

  Read one way, every teacher's view goes blank at release until each student presses OK. Read the other way, new gate-0 leaves (singing scores) flow before the student has seen their phrase. That second reading is the gap round 11 R3 asked to close.
- **The server has nowhere to compare.**
  - The generated table is `toneturn_teacher_fields(leaf, rpc, gate)`, with no hash column and no phrase text.
  - The hash is "computed over that gate's rows and phrases", and only the TS side has the phrases. So the RPCs cannot tell whether a stored hash is current.
  - `tv-teacher-fields-sql-parity` compares only leaf, RPC and gate.

**Fix.**
- **One definition.** Add a `toneturn_teacher_gates(gate int, hash text)` table, generated with `toneturn_teacher_fields`. The hash is over the gate's **leaf rows only** (leaf, rpc, gate), so a wording or translation fix does not re-ask everyone. Or, if phrases are included, state that every locale's phrase is part of it.
- The projection takes `p_seen jsonb` and serves gate g iff `seen->>g = hash(g)`.
- **State the gate-0 transition explicitly.** One choice: keep serving the leaves of gate 0 that were already in v11's text until OK, and hold the new ones. That needs a per-leaf "since hash" column. The other choice: serve nothing new and show the card at once. Pick one.
- **Merge rule.** Keep the newest `{hash, at}` per gate (not max). A stale device can then only withhold.
- Replace every `≥ its gate` with "gate seen at the current hash".
- `tv-consent-hash-per-gate` asserts:
  - a v11-consented student under v12's gate 0;
  - a stale device's `pushSettings`;
  - the server enforcing it, not only the client.

### R5. The generated field table: the leaf column cannot drive the SQL, and served leaves are still missing (phase 0; round 11 R3 is not closed)

**Evidence.**
- **Stored leaves and served leaves are mixed.** "`snapshot_project` and every teacher RPC build their output from that table", and the parity test checks "that every returned leaf has a row". But several rows name a **stored** leaf and describe a **transform**:
  - `dev.*.improv {n, inSet}` "(served as … the in-scale rate)": snapshot.ts:332 serves it as `inScale`;
  - `dev.*.{min, practised}` "are folded into minutes and days";
  - "projected `mix`";
  - `days_14`, `minutes_7`, `last_practice_part`, which are computed in SQL;
  - `minutes > 0`, a predicate, not a leaf.

  A `(leaf, rpc, gate)` table has no column for the output name or the transform, so a generic whitelist cannot serve `inScale` from a row keyed `dev.*.improv`. The parity test sees `inScale` returned with no row. The leaf grammar is not defined either: `*`, `{…}` key sets and `[…]` tuple positions (`dev.*.i.*.[n, c, …]`, `itemDay[*][4]`).
- **Served leaves still without a row** (live `class_detail` read from the catalog, plus the spec's own features):
  - `class_detail.students[*].young` (`p.birth_year is null or toneturn_is_young(…)`). It is read by cloud/teacher.ts:95 and shown to the teacher as "Young" / "צעיר" (Classes.tsx:380). It is an age band, it is in no row, and it is not in the "never" row. So the whitelist strips it, which breaks the tag, or `tv-disclosure-exact` fails;
  - **level-test events.** Z2 shows "Level test · Keys" (§3.2 :465), from `test` rows. `teacher_student.sessions` excludes `test` rows, and no fixed key or field row serves the event (day, course);
  - **`class_vocal.name`** is `profiles.display_name` (live), not the per-teacher name that the identity row names ("the name you chose for this teacher");
  - teacher-owned leaves: `class_detail.assignments.*` (`note`, `strictness`, `target_bpm`, …), `students[*].private_note`, `user_id` / `student_id`. They are not student data, but "every returned leaf has a row" fails on them unless the table has an exempt class.
- **`class_vocal` is outside the exactness check.** `tv-disclosure-exact` enumerates `my_classes`, `teacher_student.*`, `class_detail` and `class_snapshots` (:616). `class_vocal` now has a row but is never enumerated, so its leaves can drift.
- **The "Other exposures" sections have no SQL binding.** Digest, board and median are text-only: no `toneturn_teacher_fields` rows, and `digest`, `class_board` and `class_median` do not read the table. The digest also returns the student's name, which its phrase omits.

**Fix.**
- Give the table **two columns**: `src` (stored path, for the projection whitelist and the push gate) and `out` (the served key, for the parity test). Add an optional `xf` id that names the transform (`fold-minutes`, `rate-inscale`, `mix`, `predicate-gt0`).
- **Define the path grammar** once (object keys, `*`, tuple index) and generate both sides from it.
- **Add rows:**
  - `class_detail.students.young` ("whether you are in young-player mode"), or strip it and remove the tag;
  - a gate-0 row for level-test events ("the day and course of each level test, without minutes");
  - `class_vocal.name`, or switch it to `toneturn_student_name`.
- **Add a `teacher-own` class** of leaves (assignment fields, private note, ids) that is exempt from phrases but still listed, so the parity test passes.
- **Add `class_vocal`**, plus `class_board`, `class_median`, `digest` and `digest_snapshots` under their own sections, to `tv-disclosure-exact` and to `tv-teacher-fields-sql-parity`.

### R6. The `test` kind is excluded only in its own row: minutes, sessions and board `clean` still count it (phase 0; a bug the teacher sees)

**Evidence.**
- The kind-table row says that a `test` row "gives no practice day, no streak day, no session and no measured minutes", with "`xp` 0 and no `durationMs`".
- **But the tables the SQL and the client are built from do not carry that.**
  - **Measured row minutes** (§4.2 :696–702): only "kind `reward` or `self`" is not measured. A test row with a duration falls to "otherwise: min(`duration_ms`, 3 h)", so `res(d, test)` > 0. In the per-kind path, max(snap(test) = 0, res(test)) shows test minutes. In the day-total path it inflates T.
  - **The duration will exist.** `testResult` → `recordCompletion` → `bookResult` (progress.ts:1412). For a non-log, non-XP-only row, `bookResult` books the current lap and returns `{ ...r, durationMs: ms }` whenever `ms > 0` (practice.ts:272–274). Neither TV nor BADGES A-PM-3 step 5 says that `testResult` skips that, or that `bookResult` leaves `test` rows without a duration. So "no `durationMs`" is false on the code path as specified, and `tv-minutes-parity` fails against the client's `resultMinutes` (which §8 says treats `test` as not measured).
  - **Session** (§4.2 :726): "Rows of one kind on one local day…". Only game rows are excluded, so test rows form sessions in `teacher_student.sessions`.
  - **`week_measure` `'clean'`** = Σ `first_try` "over measured kinds" (§4.3). "Measured kinds" is never defined. A test row's `first_try` is its clean test takes (A-PM-3 step 5), so it can reach the class board's clean count.
  - **§8's engine/snapshot.ts row** still reads "minutes exclude `offapp` and `tool` buckets", and the test is still `tv-dev-min-no-offapp-tool`. §4.2 :705 adds `test`, but round 11 R4 named exactly this line.

**Fix.**
- Add `test` to the measured-minutes table's first row ("kind `reward`, `self` or `test`: not measured").
- Add "`test` rows form no session" to the session definition.
- Define "measured kinds" for `week_measure` as `{technique, improv, repertoire, ear, other}` (no `games`, `self`, `reward` or `test`).
- State that `testResult` writes the row with `durationMs` omitted **and** that `bookResult` books the lap under `test` without attaching it. Or say that the server ignores `duration_ms` on `test` rows. Push the same line to BADGES A-PM-3 step 5 / PM §3A.8.
- Fix §8's snapshot.ts row and rename the test `tv-dev-min-no-offapp-tool-test`.
- Extend `tv-minutes-parity` with a level-test day: 0 measured minutes on both sides.

---

## Minor notes

1. **Stale call.** §4.2's operations table still says "`runSync` displays its return value: `setProgress(await mergeSynced(merged))`". It should be `mergeSynced({rows, merged})`.
2. **The "only at an epoch bump" claim for `replaceProgress`.**
   - It holds as a call-site fact: only `freshStartIfNeeded` calls it, and only when `EPOCH_KEY` ≠ `PROGRESS_EPOCH`.
   - The reason given does not hold: "every kept row is newer than the cutoff and inside the last 100". `PROGRESS_CUTOFF` is a fixed constant (freshStart.ts:13), and a device first loads the new build some time after it. Meanwhile it records post-cutoff rows on the old build, and its `history` can pass 100 of them.
   - A signed-in user is healed by the next `mergeSynced`, because `merged` is folded over every server row. A signed-out user loses the older post-cutoff rows' XP.
   - State this, or rebuild from `currentResults` plus the kept aggregates.
3. **"The previous epoch's key" is not computable.**
   - `PROGRESS_EPOCH` is a date string ('2026-11-24', progress.ts:573), so there is no E − 1. The store needs an `EPOCHS` list, or a scan of `progress.*` keys taking the newest one older than the current epoch.
   - With today's wording, a device that skipped an epoch falls back to the legacy `progress` key. That key is stale, or already deleted after 7 days, so the user loses the streak that `keepStreak` was meant to keep.
4. **The ledger lock and `pagehide`.**
   - `commit` is synchronous today (practice.ts:85). The clock flushes it on `pagehide` / `visibilitychange`.
   - Under `navigator.locks.request` the write happens in a later task, which may never run on a closing page. The last lap of a session is then lost.
   - State a synchronous unlocked delta-write for the unload path (accepting the two-tab gap there), or accept the loss.
   - Also: the `subscribePractice` `listeners` run inside `commit`, so they run inside the ledger lock. Say that they only re-render and never write progress.
5. **The fresh start's ledger wipe** (`l.removeItem('toneturn.practice')`, freshStart.ts:104) is not under `toneturn-ledger`. Take it inside, so a concurrent booking cannot write a pre-wipe base back.
6. **`seedProgress` covers only writes.**
   - e2e/encoreV2teach.spec.ts:145 and e2e/ownFingering.spec.ts:114 read-modify-write the key in the page. They need a `readProgress` / `patchProgress` test helper too, beside freshStart.spec.ts:40.
   - Appendix B lists tests/kokoro.test.ts, which does not touch the progress key (its `'progress'` is a download-event type). So it is 89 files, not 90.
7. **A hub test with no takes.**
   - Today `techResult` returns `null` at 0 takes (App.tsx:2274). `testResult(course, 0, 0)` would write `total` 0, which the live `total` CHECK (1..50) refuses.
   - A hub test abandoned after one take now writes `technique-test`. That makes `levelTested` (courseStart.ts:207) true and removes the course's level-test offer. Today a hub exit writes `technique`, which does not.
   - Say "no row at 0 takes", and decide whether an abandoned hub test counts as tested. This also goes to BADGES A-PM-3 step 5.
8. **DA v9's note to TV is not applied** (DA :1368).
   - I7b still reads "DA ledger beyond −15 %" with the action "Assign {axis}". DA says to read §9.7's wall-minutes-vs-plan comparison, and never to suggest "Assign Time / Touch"; show "Time: k of 2 doses this week" instead.
   - It is phase 4, so this is not a blocker, but the text should be aligned now.
9. **PM v5 (working tree) misdescribes TV's roster projection.** PM :1588 says it is "only `l` per area and the course level". TV §4.3 serves `.l` and `.u` per course plus `{l, i}` for the top two areas. Flag it back to PM before PM v5 is committed.
10. **`teacherSeesSeen` is not in `KEEP_SETTINGS`** (freshStart.ts:17–29), so every epoch bump re-asks for consent. That is the safe direction; state it.

---

## Round 11 checklist

| Round 11 item | Status in v12 |
|---|---|
| R1 rebuild from a 100-row history | **Fixed in substance.** `{rows, merged}` folds every row. The new copy step is not idempotent (`g:` events) and drops the in-flight technique XP (R1) |
| R2 key migration | **Mostly fixed.** Per-epoch key, a verbatim copy, ordered before the fresh start, re-checked in the lock, `seedProgress`. The old-tab import overwrites and repeats (R2). The fresh start's nesting deadlocks (R3). The previous-epoch key is not computable (minor 3) |
| R3 field coverage and SQL binding | **Partly fixed.** `class_vocal`, enrolment, submissions `minutes`, `levels`, `dev` fields and stamps were added; the SQL table and parity test exist. The leaf grammar and transforms cannot drive the SQL, served leaves are still missing, `class_vocal` is not in the exactness test (R5), and the hash consent is half-migrated (R4) |
| R4 `test` kind | **Mostly fixed.** Closed set, `testResult` on both exits, §8 readers, ledger row, parity list, `patchProgress` dropped, BADGES v3 pinned. The operative minutes, session and `clean` tables do not exclude `test`, and `bookResult` adds a duration (R6) |
| Minor 1 ledger delta merge | Fixed. The `pagehide` path is new (minor 4) |
| Minor 2 lock order | Fixed; no live deadlock on the ledger lock. The fresh-start nesting is R3 |
| Minor 3 timing-table remnants | Fixed |
| Minor 4 stale text | Fixed (one new stale call, minor 1) |
| Minor 5 `done` | Fixed |
| Minor 6 session chips | Fixed |
| Minor 7 `keepStreak` in the rebuild | Fixed |
| Minor 8 old-client divergence | Fixed |
| Minor 9 disclosure scope | **Text only.** The sections exist but are not bound to SQL or the tests (R5) |
| Minor 10 two tabs and the fresh start | **Fixed, but deadlocks as written** (R3) |
