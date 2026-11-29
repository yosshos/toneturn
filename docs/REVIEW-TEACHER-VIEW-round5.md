# Review round 5: SPEC-TEACHER-VIEW v5 (commit 232b3270)

**Reviewer:** independent, spec-only. No spec or code edited.

**How it was checked.**
- Read v5 cold. Read round 4 only to confirm its fixes.
- **Code on HEAD:**
  - storage/practice.ts (`bookResult`, `bookGameRun`, `bookDrillTake`);
  - storage/progress.ts (`applyGameRun`, `recordCompletion`, `recordVocal`, `putProgress`, `saveProgress`);
  - storage/sync.ts, cloud/cloud.ts (`syncProgress`, `toRow`, `rowCounts`);
  - ui/App.tsx (`runSync`, every result writer);
  - engine/practiceLog.ts, engine/xpOnly.ts, engine/snapshot.ts (`minuteArea`, `minutesOf`), engine/practiceTime.ts, engine/rotation.ts (`ModeStats`), engine/drills/types.ts (`ItemState.last`, `passLog`);
  - cloud/teacher.ts, cloud/classes.ts, ui/TeacherLoop.tsx, ui/Classes.tsx.
- **Live DB, read-only** (`db-query.py`), with catalog queries and aggregates only. No ids, emails or tokens were printed. I read:
  - every function that references `toneturn_lesson_results`;
  - constraints, policies and grants of the tables involved;
  - the bodies of `class_board`, `snapshot_put`, `week_xp`, `friends`, `league`, `privacy`, `streak`, `practised_on` and `enroll_on_class_delete`;
  - the return types of every replaced function;
  - row counts by lesson id and session prefix.
- **I4 re-simulated** with the v5 rule exactly: both guards, 3-week same-cell recurrence, 12-week term. The script is scratchpad `r5tv_i4.py` / `r5tv_i4b.py`. It reuses round 4's generator: 9 cells in 3 bands, 4–6 days a week, 12–20 takes a cell on 3–4 days, take SD 15, day SD 10.

## Verdict: NOT CLEAN

**What holds.** Most of v5 is right against HEAD and the live DB:
- the `lesson_id` CHECK text and the fix for it;
- the 9 live readers of `lesson_results`, an exact match;
- the 7 `search_path = public` definer functions, an exact match;
- the friend-list week (Monday, viewer's zone) and the photo rule (`toneturn_privacy`, under-16s → `none`);
- `enroll_on_class_delete` as the place to reset `share_history`;
- the old-client null handling (`Classes.tsx` rating `'–'`, `Number(null)`, `skills ?? {}`);
- the round-4 size and ratio figures;
- the content-stamp fields (`ItemState.last`, `ModeStats.last`).

**Four blockers remain:**
- **R1.** Two parts of the spec are wrong about game results:
  - it says no game writes a result, but every game run that earns XP writes one;
  - it says the kind-parity test covers every writer, but it misses this one.
- **R2.** The board's back-date guard covers result rows only. Snapshot `dev` minutes and practice days can still be pushed into a closed board week.
- **R3.** "Results upload 15 s after every completion" is unspecified. Built on today's `runSync`, it turns an existing lost-update race into a frequent loss of the student's own results.
- **R4.** The new β-SE guard (> 0.25 ms/♩ → off) turns I4 off in about 98.5 % of band-weeks at realistic tempo spread. The stated power (21 % / 74 %) does not hold under the final rule.

---

## Blockers

### R1. Games do write result rows. The kind table, the practice-day rule and the parity test miss them (phase 0)

**Evidence.**
- `applyGameRun` (storage/progress.ts, `GAME_RESULT_PREFIX = 'game-'`) is called from three store methods (progress.ts :1030, :1222, :1243). It writes a `LessonResult` with lesson id `game-<key>` and session id `game:<runId>` whenever `xp > 0`.
  - It calls `applyResult` directly, not `recordCompletion`. So `bookResult` never sees the row: game time is booked separately by `bookGameRun` under ledger `game`.
  - The row has no `durationMs`, and `first_try` is 0.
  - It has been in code since 815f168b (games tiers P1, 2026-11-11), and it syncs like any other result. All game keys are lowercase, so the live CHECK accepts them.
  - Live: 0 `game-%` rows. No game has been played since the cutoff.
- The spec's text that this contradicts:
  - §4.2, kind `games`: "reserved: no game writes a result today (`recordGameRun` books ledger time through `bookGameRun` only)";
  - §1.2 D12: "Games and most improvisation write no result row";
  - §4.2, row → ledger table: "games | `game` (reserved)".
- What follows under v5 as written:
  - **Kind mismatch.** On the client, `game-*` matches no rule and falls to `other`. In SQL it falls to the `ear` fallback. So `minuteArea(ledger bucket) === resultKind(row)` (§4.2) is false for every game row: the bucket is `game`, so its area is `games`. The client and the server also disagree on the row's kind.
  - **Practice days.** A game row is "a row whose kind is not `reward` or `self` (unknown durations included)", so one short game run with XP marks a practice day, Ear-labelled on the server. This contradicts §4.2, which says "a 16-second open does not" count, and the streak's 5-minute rule.
  - **Z2 sessions.** Games would appear as Ear sessions with "time not measured".
  - **Tests.** `tv-kind-parity-sql` and `tv-duration-buckets-match` enumerate "every `recordCompletion` call site". So they cannot catch this. They also miss `recordVocal` (progress.ts), the other writer that calls `applyResult` directly.

**Fix.**
- Make `games` a real kind: lesson `game-*` (session `game:*`), on the client and in SQL, placed before the `ear` set and the fallback.
  - Its minutes come from `dev` only: the row has no duration and stays unknown.
  - Decide whether a game row alone marks a practice day. The recommendation: no. Use `dev.practised`, the 5-minute rule, as for improvisation.
- Correct D12 and the reserved notes.
- Enumerate **every result writer** in both tests, not only `recordCompletion` call sites. That means `recordCompletion`, `recordVocal`, `applyGameRun`, and any other `applyResult` caller, with a guard test that lists them.
- Add `game-*` to the non-catalogue id list.

### R2. Snapshot minutes and days reopen closed board weeks and goals (phase 0)

**Evidence.**
- §4.2 and §4.3 promise "nothing can be back-dated into a closed board week (R2)". The guard is "a **row** counts only if `created_at` ≤ week end + 1 day".
- But the board itself is not built from rows alone:
  - board `minutes` = `week_measure` 'minutes' = Σ `measured_minutes`, which is max(snap, res) per day (§4.2, §4.3);
  - board `days` = practice days, which include `dev[id].practised`.
  - Both come from `progress_snapshots`. These have no `created_at` rule.
- Snapshots for old days keep arriving after the week closes:
  - `snapshot_put_many` accepts days ≥ max(cutoff, today − 90);
  - the catch-up path re-sends every day older than 2 days that `ackSeq` marks unsynced;
  - every re-push recomputes `dev` from the device ledger, which is grow-only and device-local.
- So minutes and days for a past week can change after the board closes. That happens honestly, when an offline device syncs late. It can also be done on purpose, since the ledger is device-local and self-reported.
- `tv-board-backdate-closed-week` as specified tests rows only, so it would pass while the promise fails.
- `srvAt` cannot be used as the guard, because every merge overwrites it with `now()`.

**Fix.** Give the board and goals a frozen view of each day.
- **The frozen copy.** The server keeps, per day row, a `board` copy: the folded `min` by kind and `practised`. It is updated by merges only while `now()` ≤ the end of the class week that contains the day + 1 day, in the class's stored `week_tz`. The store can be one copy per row, or a small `(user, day, frozen_at)` table.
- **Readers.** Board and goal readers use that copy. History readers keep the live value.
- **Timezone.** If classes of different teachers use different zones, freeze on the widest bound: the student's local day + 8 days.
- **Test.** Extend `tv-board-backdate-closed-week` with a `put_many` catch-up of a closed week, which must not change the board, and with a live re-push inside the grace day, which must change it.

### R3. The prompt result upload is unspecified, and the obvious build loses results (phase 0, student side)

**Evidence.**
- §4.2 / §8 say only that "results upload 15 s (debounced) after every `recordCompletion`, and on `pagehide`". Today the only upload path is `runSync` (App.tsx), and it works like this:
  1. `store.loadProgress()`;
  2. `syncProgress(local)`, which downloads **every** result row, upserts the pending ones and rebuilds;
  3. `store.saveProgress(merged)`.
- `saveProgress` → `putProgress` keeps only the stored `drillItems`; everything else in the object it is given is written. `recordCompletion` is a plain read-modify-write, and the results history has no lock (progress.ts). So a result recorded between steps 1 and 3 is overwritten, along with its XP, stats and applied mark.
- Today that window is rare: it opens at load and after a recap. With a sync 15 s after every completion it becomes frequent:
  - improvisation writes one result **per take** (App.tsx, the `improv-*` writer);
  - technique sessions, topic quizzes and the `momentum-bonus` rows written right after a session all fall inside a 1–3 s full-history round trip on a phone.
- **Live failure today (not stated in §8).** In `syncProgress`, if every pending row is refused, `sent` is 0 and the function throws (`if (!sent) throw e2`, cloud.ts). Every device with even one post-cutoff `log:` row is in that state on every sync that has no other new row. The consequences:
  - the download and `rebuildProgress` never run, so the other devices' results never arrive;
  - `runSync`'s own `drillSyncNow` is skipped;
  - the status reads "error".
  - Widening the CHECK fixes this. §8 should name it, because it is the larger part of the live bug.

**Fix.**
- Specify an **upload-only** path for the prompt upload: `pendingUploads` → `upsert`, with no download, no rebuild and no `saveProgress`. Keep `runSync` (full merge) at load and after a recap.
- Or, if `runSync` is reused, make its save a merge under the store lock: re-read the stored progress and union the results by `sessionId` before writing.
- Add a test, `tv-results-upload-no-lost-write`: a `recordCompletion` during an in-flight upload must survive.
- Make the one-by-one retry not throw when only refused rows remain, so a single refused row can never block the download.
- State the §8 live effect in full.

### R4. The β-SE guard turns I4 off for real students; the stated power is from a rule without it (phase 4)

**Evidence.** The v5 rule (§3.3): I4 is off in a band-week if the pooled within-(key, day) ♩ SD is < 3, **or if SE(β) > 0.25 ms/♩**.
- With take SD 15 ms and 36–60 takes per band per week, SE(β) ≈ 15 / (spread × √N). At a within-(key, day) spread of 4 ♩, the simulated SE(β) has a median of 0.61, and its 5th–95th percentiles are 0.46–0.83. To get below 0.25 the spread must be about 10 ♩ or more.
- Realistic practice gives less than that. A held tempo is ≈ 2 ♩; a tempo ladder rising each clean take is ≈ 4–6 ♩.
- Simulation with the v5 rule exactly (N = 1 000 students, 12 weeks, 3-week recurrence), +40 ms on one fast-band key:

| Within-(key, day) ♩ SD | Band-weeks off (SE guard) | First 3-week window | Within the term |
|---|---|---|---|
| 4, both guards | 98.5 % | 0.0 % | **0.0 %** |
| 6, both guards | 99.8 % | 0.0 % | **0.0 %** |
| 10, both guards | 69.1 % | 3.7 % | 25.5 % |
| 4, spread guard only | 0 % (SD guard 1.5 %) | 21.2 % | **75.0 %** |
| 4, no guards (round 4's power run) | — | 21.8 % | 76.6 % |

- Nulls with the **spread guard only** (same N, term rate):
  - C (slope 1.0, spread 4): 0.40 %;
  - D (rushing from ♩140, spread 4): 0.70 %;
  - E at the guard's edge (spread 3): 0.00 %.
- So the spread guard alone already meets the ≤ 1 % gate. The SE guard removes almost all power.
- The §3.3 power table ("+40 ms ≈ 21 % per window, ≈ 74 % within a term") is round 4's figure for a rule with **neither** guard. Under v5 the power is ≈ 0, so I4 would never fire.

**Fix.**
- Drop the SE(β) condition. The spread guard plus the 3-week recurrence meets the gate.
- Or recalibrate the SE condition. For example, bound the adjustment error at the band's key-tempo gaps: SE(β) × max |key ♩ − band median ♩| ≤ 5 ms. Then have `tv-ins-i4-power` report the off-rate at spreads 2 / 4 / 6 / 10 ♩.
- Restate the power table under the final rule. Make `tv-ins-i4-power` fail if term power at +40 ms with a spread of 4 ♩ is below a stated floor, for example 50 %. A rule that never fires should not pass silently.
- Fill the null table under the final rule for A–E, all as **term** rates. Today it mixes "per pair" (E) with term rates, and A and B are missing.

---

## Minor notes

1. **League field.** `toneturn_league()` takes no argument: it reads `auth.uid()` and lazily inserts the caller's row for the current week. So `my_classes` cannot call it for a student. Read `toneturn_leagues` instead (the latest row ≤ the current UTC week), and state what is shown when there is no row this week.
2. **"logXp already caps per day"** (§4.3, `week_xp`). This is true of the practice log only. Piece-coach rows (`log:piece`, App.tsx) take their XP from `xpOfChannel`, outside `logXp`, and the off-app block has xp 0. Say so. League XP rises once those rows are accepted.
3. **Server streak.** `toneturn_streak` and `practised_on` count **any** row. That includes `momentum-bonus` (22 live rows), the other reward ids, and game rows. v5 excludes only `log:`. The streak is shown on the teacher's profile line, so either exclude reward (and games, per R1) or state the difference from the client streak (XP-only excluded, 5 measured minutes).
4. **The 0-argument `toneturn_digest_link_revoke()`.** It is live and called by the old client (`revokeDigestLink`, cloud/teacher.ts). After `user_id` is renamed to `student`, its body breaks. Replace it, for example with "revoke all of my links", so an old client can still revoke, or drop it explicitly.
5. **Digest and `share_history`.** The digest uses `join_floor(teacher, student)` with `p_for_median = false`. So a student who shares history with the teacher also shares it with the parent link. State whether that is intended, or pass a flag so the parent view uses the membership floor.
6. **`week_tz` validation.** `class_set_week` should reject zones that are not in `pg_timezone_names`. An invalid zone makes `at time zone` throw, which breaks the board for every member.
7. **The `put` cap has no headroom.**
   - 600 a day = 120 an hour × exactly 5 hours. The cap is counted per **user**, so two devices share it.
   - Yesterday's row uses the same counter if it is re-pushed.
   - Either make the cap per (user, device), or push yesterday only when it changes and raise the cap to about 1 000.
8. **The carry-forward rationale is not exact.** Take an area last touched 30–60 days before a post-join view. No post-join row carries it, because rows carry only areas touched in the last 30 days. A pre-join row can still supply it. That is the same kind of data (current state), so it is not a new class of leak. But "which a post-join row would show anyway" is false. Either carry only units whose content stamp ≥ the floor, or reword the claim.
9. **Size edge.** Round 4 measured a day push with all 26 sections + Ear + lick at 17.9 KB stored, which is over the 16 KB CHECK. Neither the client nor the server may drop an area touched that day. So `tv-snap-size-merged-worst` is satisfiable only if its 26 sections are untouched that day. Say so, and define what is trimmed when touched areas alone exceed the CHECK, for example the `ladder` and `axes` of the least recently touched area first.
10. **Kind rule `other`.** `other` books ledger `lesson`, and `minuteArea('lesson')` is `ear`. So "`minuteArea` = `resultKind` for every row" holds only because the test forbids `other`. Say that. Also, the client fallback is `other` while the SQL fallback is `ear`, so `tv-minutes-parity` can differ for a lesson shipped without a migration.
11. **Migration mechanics.**
    - `snapshot_put` returns `void` live, and v5 returns `{trimmed, seq}`. That needs `DROP FUNCTION` + `CREATE` + grants again, because `CREATE OR REPLACE` cannot change a return type.
    - The 5-argument `week_measure` is a new overload. `class_board` calls the 3-argument form today, so the order of drops matters.
    - State both in the dry-run plan.
12. **Attention order, item 2.** "Due within 1 day and not started" should use I12's stale-sync rule ("not seen yet"), or the queue ranks a student who did the work offline.
13. **Session grouping.** Say what a row's start is: `completed_at − duration_ms`, or `completed_at` when the duration is unknown.
14. **Old TeacherLoop.** `new Date('YYYY-MM-DD').toLocaleDateString()` parses as UTC midnight, so it shows the previous day west of UTC. That is acceptable for one release; add it to the release note.
15. **Confirmed tempo `cf`.** `cf` is computed at push time from a pass log capped at 60. A later day can therefore show a lower `cf` after eviction. Either store max(cf(d), cf(d − 1)), or accept it and say so. The drop is in the safe direction for I2.
16. **SPEC-DIAGNOSTIC-FEEDBACK Appendix A.** That appendix defines the XP-only set. §8 should list it as amended for `unit-mastered` and `improv-vocab`, beside engine/xpOnly.ts.
17. **Board fields under the stored week.** The old `class_board(p_class)` returns `week` and `ends_at`. State that `ends_at` becomes the end of the stored week in `week_tz`, so old clients' countdown matches.
18. **Citation.** The A++ text size is at SettingsScreen.tsx:790, not :778.

## Round-4 items, confirmed

| Item | Status |
|---|---|
| R1 CHECK + readers | Fixed in text. The live CHECK and the 9 readers match exactly. The live effect is larger than stated (R3 above) |
| R2 back-date guard | Rows only. The snapshot side is still open (R2 above) |
| R3 repertoire tail + `legacyMin` | Fixed. `bookResult`'s `xpCounted` branch is where the tail rule applies |
| R4 floors, digest, `can_read2` | Fixed, apart from the 0-argument revoke (minor 4) and the digest's use of `share_history` (minor 5) |
| R5 content stamps | Fixed. The fields exist (`ItemState.last`, `ModeStats.last`), and `dev` is recomputed |
| R6 class week | Fixed. Add zone validation (minor 6) |
| R7 I4 | The recurrence and horizon are fixed. The added SE guard breaks power (R4 above) |
| R8 size, rate | Fixed. On headroom, see minors 7 and 9 |
| `class_detail` `created_at` | Fixed. The old client sorts and parses it; minor 14 |
