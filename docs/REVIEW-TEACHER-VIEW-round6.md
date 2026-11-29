# Review round 6: SPEC-TEACHER-VIEW v6 (commit 57a9c963)

**Reviewer:** independent, spec-only. No spec or code was edited.

**How it was checked.**
- Read v6 cold. Read round 5 only to confirm its R1–R4 and its 18 minor notes.
- **Code on HEAD 57a9c963:**
  - storage/progress.ts (`applyResult` and all of its callers, `applyGameRun`, `recordCompletion`, `recordVocal`, `putProgress`, `drillLock`, `saveProgress`);
  - storage/sync.ts (`rebuildProgress`, `pendingUploads`), cloud/cloud.ts (`syncProgress`, `rowCounts`, `toRow`), ui/App.tsx (`runSync`, the piece-coach, practice-log and workout-block writers, `unit-mastered`, `improv-vocab`);
  - engine/practiceLog.ts, engine/xpOnly.ts, engine/practiceTime.ts, engine/streak.ts, storage/practice.ts (where the ledger is stored), storage/freshStart.ts;
  - cloud/snapshots.ts, cloud/social.ts (`course_levels`), engine/courseSocial.ts, engine/league.ts, i18n `leagueTiers`, cloud/teacher.ts and ui/TeacherLoop.tsx (how old clients read `class_detail`).
- **Live DB, read-only** (`db-query.py`), catalog and aggregate queries only, with no ids, emails or tokens printed:
  - the signatures and return types of every function the spec replaces;
  - every function that reads `toneturn_lesson_results`, `toneturn_progress_snapshots`, `toneturn_week_measure` or `toneturn_streak`;
  - the bodies of `snapshot_put`, `streak`, `practised_on` and `class_board`;
  - the constraints on `lesson_results`, `progress_snapshots`, `leagues` and `digest_links`;
  - row counts (post-cutoff results by `game-` / `log:`, leagues, snapshots).
- **Other specs:** SPEC-DIAGNOSTIC-FEEDBACK Appendix A, SPEC-SKILL-MAP v7 (§2.6, D4, D12), SPEC-DAILY-ALLOCATION (§9.7, §10.5, §11.2). There is no docs/SPEC-PROGRESS-MODEL.md on HEAD, so the progress model was checked against the brief: one skill scale, Level 0–8 per area; course level = the highest level that a strict majority of areas reached; pp–ff, the band words, Bronze ranks and XP Level retired; axis names in English for he.
- **I4 re-simulated independently.** The script, scratchpad `r6rev_i4.py`, was written from the spec text, not from `r5tv_i4b.py` / `r6_i4.py`. It shares only the t-distribution helper (`welch`/`betai`) with i4sim.py. It uses a different seed (11), and adds four nulls and three power cases that the author did not run.

## Verdict: NOT CLEAN

**What holds.**
- Round 5's R1 (games), R2 (frozen board copy), R3 (upload-only path, refused rows not blocking) and R4 (SE guard dropped, power restated) are fixed in substance. Code and DB agree with the new text:
  - `applyGameRun` writes `game-<key>` / `game:<runId>` rows with no duration;
  - the writers of `applyResult` are exactly `applyGameRun`, `recordVocal` and `recordCompletion`, plus `rebuildProgress`, which is not a writer;
  - live there are 0 `game-%` and 0 `log:%` post-cutoff rows out of 42;
  - `if (!sent) throw e2` is in `syncProgress`;
  - the 9 readers of `lesson_results` match;
  - the 7 `search_path=public` functions match;
  - the CHECK text matches.
- All 18 minor notes are applied, with the exceptions listed under minor notes 1, 2 and 6.
- **The I4 numbers reproduce** (table in §I4 below). The author's null and power tables hold under an independent implementation, within simulation noise.

**Four blockers:**
- **R1.** The old-client snapshot path (`snapshot_put(p_day, p_data)`) is not specified. Both obvious builds break: keeping the old function loses writes, and dropping it loses old clients' data.
- **R2.** The class board and goals, which classmates also see, have no defined floor. The default `join_floor` honours `share_history`, so a student's history shared with the teacher leaks to classmates.
- **R3.** When the device id is regenerated, the reset `ackSeq` makes catch-up re-push 90 days of `dev` minutes under the new id. Every one of those days is then counted twice.
- **R4.** The I4 null gate fails at 2.0 % for a steep tempo hinge (new scenario H).

---

## Blockers

### R1. The live 2-argument `snapshot_put` is never specified: kept, it overwrites merged rows; dropped, it breaks the `legacyMin` path (phase 0)

**Evidence.**
- Live: `toneturn_snapshot_put(p_day date, p_data jsonb) returns void`. Its body is `insert … on conflict (user_id, day) do update set data = excluded.data`, a **wholesale overwrite**, with a 400-day window and `search_path=public`.
  - The client calls it by name with `{p_day, p_data}` (cloud/snapshots.ts:42).
- v6 §4.3 specifies `toneturn_snapshot_put(p_dev, p_day, p_data)` returning jsonb, as "**DROP + CREATE**: the return type changes from `void` to `jsonb`, so `CREATE OR REPLACE` cannot be used".
  - That reason is wrong. A different argument list is a **new overload**, so `CREATE` succeeds without any DROP.
  - The real question is what happens to the 2-argument form. The spec never says.
- **If the 2-argument form is kept as it is** (the result of the literal "CREATE" with no DROP of the old signature):
  - every push from an old client replaces the whole merged `v: 2` row: every `dev` entry, every unit and `live` flag. That is a lost write of the new devices' data;
  - it bypasses the day window (today − 2 … + 1), the cutoff floor, the rate caps, the trims and the `board_days` update;
  - this contradicts §4.4 ("Old-client pushes never win a unit over any `v: 2` push") and `tv-snap-legacy-kept`.
  - A student with one updated and one old device, which is the normal state for one release, hits this every day.
- **If it is dropped:**
  - old student clients' pushes fail (PostgREST finds no function);
  - the `legacyMin` / legacy `practised` columns of §4.4 and the "day-total path … for one release" of §4.2 then never receive data;
  - the teacher sees "–" for those students, although the spec describes their minutes as merged.
- `tv-migration-snapshot-put-drop-create` tests a mechanic that does not apply.

**Fix.**
- Replace the 2-argument function **in place** (`CREATE OR REPLACE`, same signature, still `void`, `search_path = ''`). It routes the push into the §4.4 merge as a legacy push:
  - only `legacyMin` and legacy `practised`, merged by per-kind max / OR;
  - never a unit or `dev`;
  - the same day window, cutoff floor and `board_days` rule;
  - its own rate counter.
- Create the 3-argument jsonb function as a new overload, with grants.
- Rename the test to `tv-old-snapshot-put-merges`: an old push after a `v: 2` push leaves every `dev` entry and unit unchanged, and its minutes appear as `legacyMin`.
- Correct the §0.2 minor-11 row and the §4.3 cell.

### R2. The board and goals that classmates see have no defined floor, so the teacher-only `share_history` can reach classmates (phase 0, privacy)

**Evidence.**
- The live `toneturn_class_board` has **no floor at all**. It sums `week_measure(m.user_id, wk, …)` over every member.
- v6 §4.3 says only that "each student's rows are bucketed in their own zone and floored". `class_settings` goal progress is the same.
- The only floor the spec defines is `join_floor(teacher, student, p_membership_only default false)`. With the default, `share_history` on returns **the cutoff date**.
- The spec takes care to keep `share_history` away from every other non-teacher reader:
  - the median uses `p_membership_only = true` "so `share_history` never feeds a median that classmates see";
  - the digest uses the membership floor (minor 5).
- The board is returned to **every member** ("Reads the class's stored week for every caller, teacher or member"). So, built with the default floor, a student who joins mid-week and shares history with the teacher shows their pre-join days of that week to classmates.
  - That contradicts Q5 ("Sharing is per teacher") and §4.1's privacy floor.
- **A second, separate gap.** `join_floor` is the earliest `joined_at` over **all of the teacher's classes**. A student who joined class A last month and class B today therefore shows B's classmates the days of this week before they joined B.
- No test covers this. `tv-board-floor` does not state which floor it checks.

**Fix.**
- Board and goals (every member-visible output): floor each student by the **per-class membership date**, the student-local date of `joined_at` in *this* class. Never use `share_history`.
- State this in the `class_board` and `class_settings` cells.
- Add `tv-board-floor-per-class-no-share`, covering two cases: a sharing student who joined mid-week, and a student in two classes of the same teacher.

### R3. A regenerated device id makes 90 days of `dev` minutes count twice (phase 0, double counting)

**Evidence.**
- §4.4: `devId` and `seq` live "in one device-local record and are regenerated together", and the same record keeps `ackSeq[day]`. "A day whose stored record is newer than its `ackSeq` is **unsynced** and goes through catch-up".
- Catch-up "sends its stored units and a recomputed `dev`" for every such day, ≥ today − 90. `dev[id].min` is recomputed from the device's ledger for the whole day.
- The ledger is **not** in that record. It is localStorage `toneturn.practice.v1` (storage/practice.ts:41). DA §11.2 also puts the device id in IndexedDB and **deliberately issues a new id** on a foreign writer, that is, a restored or cloned store.
- So whenever the id record is new while the ledger survives:
  - every pushed day now has an empty `ackSeq`;
  - catch-up re-pushes up to 90 days of `dev` under the new id;
  - the old id's entries stay (≤ 4 per row; eviction only at a fifth);
  - `dev(d,k)` = **Σ over entries**, so each of those days is doubled on the teacher's page, in `measured_minutes`, the median and the digest.
- The board is protected only for closed weeks, by the freeze.
- DA itself avoids this. After a fork it pushes "**only the takes not yet marked with the old id**". v6 has no counterpart, and `tv-snap-merge-order-free` explicitly leaves this out ("eviction and trim are outside its scope").

**Fix.**
- Store a **ledger watermark** with each id: the ledger position (or time) when the id was created.
- Under a new id, `dev[id].min` counts only bookings after the watermark. Days before the id's creation day are never pushed under it; their `dev` stays under the old id.
- Keep `ackSeq` across an id change. On an id change, mark the past days acknowledged rather than unsynced.
- Test `tv-new-devid-no-double`: an id regeneration with the ledger intact, then catch-up, leaves every past day's folded minutes unchanged.

---

## Minor notes

1. **The server streak loses freezes, repairs and the daily challenge** (§0.2 minor 3, §4.3, §8).
   - The live `toneturn_streak` is the union of results, `toneturn_daily_results` and `toneturn_streak_days` (freeze / repair, 20261116000000_toneturn_streak2.sql). The client streak also counts purchases (`streakState(…, purchases)`).
   - v6 says the server streak counts "a measured row … or a `dev.practised` day" and that "That matches the client rule". Read literally, a build drops the other two sources, and the streak on the profile line and in `friends` breaks for anyone who uses a freeze.
   - Say that only the results branch changes.
   - Also list `toneturn_due_reminders`, which calls `toneturn_streak`, among the affected readers.
2. **SPEC-DIAGNOSTIC-FEEDBACK Appendix A contradicts the new streak rule.**
   - A.1 says `toneturn_streak`, `practised_on`, the board's `days` and the digest's `days` keep counting XP-only rows "Unchanged, on purpose".
   - v6 now excludes reward rows from all of them.
   - §8 amends Appendix A only for the two added ids. Add this reversal to the §8 row.
3. **League tier names.** Leagues are Root / Third / Fifth / Seventh / Ninth / ♯11 / 13 (strings.ts:767 / :1701, `leagueTiers`; live `tier` 1–7). They were never Bronze–Diamond.
   - Bronze…Master are the **section rank** names (badges.ts `RankTier`), which the progress model retires.
   - §0.2 minor 1, §3.2 line 3 and §4.3 (`my_classes`) say the league's "Bronze–Diamond names are retired". Reword: the league keeps its own tier names (effort only), unless SPEC-PROGRESS-MODEL says otherwise.
4. **League row: two different rules.** §3.2 and §4.3 say "the latest row ≤ the current UTC week". The same sentences then say "With no row this week, the field is null".
   - A row is created only when the student opens the league (`toneturn_league()` lazily inserts). Live there are 2 rows for 2 users. So the first reading shows a tier that may be weeks old.
   - Pick one rule: "this week's row only" is the safer choice.
5. **Wording of the course level.** "The level reached in most of the course's areas" (§0.1 PM, §3.1) can be read as the mode. The approved rule is the **highest level that a strict majority of areas reached**. Use that wording, or say only "as SPEC-PROGRESS-MODEL defines it".
6. **`course_levels` keeps its key but changes meaning.**
   - Today it is `Record<course, DynName>` (pp–ff), written by every client through `toneturn_set_profile` (App.tsx:1179, social.ts:224).
   - After SPEC-PROGRESS-MODEL ships, old student devices keep writing pp–ff into the same field, and the latest write wins.
   - The spec says that "the retired pp–ff marks are never shown". So the teacher client must recognise the new encoding and hide the chip on a pp–ff value. Say so, or have SPEC-PROGRESS-MODEL version the field.
7. **Ear gets two level sources at different gates.**
   - §4.1 serves "the Ear **level per area**" in the gate-0 area-progress group: `profile.level`, the Ear Elo ratings.
   - Under the progress model, Ear areas get Level 0–8 like any other area, via `axes` (gate 2).
   - Say which one the teacher sees and when. Otherwise phase 0–1 shows a non-model Ear value, contradicting §0.2 "Time and Ear no longer get their own wording".
   - Also note that SKILL-MAP v7 §2.6 ("an Ear axis has no rank … Rank waits for the linking study"; ear decision 2) and D4 (Time has its own measure) are superseded by the progress model. Add them to §8. The "≈ ABRSM n" hint on an Ear area is a grade claim from Ear data, so confirm that SPEC-PROGRESS-MODEL covers it.
8. **Axis names in he.** The progress model keeps axis names in English for he. v6 gives the he chip only for courses ("Keys · רמה 2"). State it for area chips, "What moved", Z3 › Levels, and the `{kind}` / `{axis}` slots of I7a / I7b. The definitions are translated; the names are not.
9. **"What moved" in phase 1.** Per-area Levels arrive with `axes` at gate 2 (phase 2). So in phases 0–1 the block can only use its fallback ("3 items closed"). Say so, so that the phase-1 test does not expect Level changes.
10. **`mix` can span the floor.** The projection computes `mix` from `chTakes(d)` minus the row ≤ d − 7 (within 14 days). In the first week after joining, that base row is pre-join, so the delta includes pre-join practice. Use a base row ≥ the floor only, else null.
11. **Creating a frozen row after `freeze_at`.** "Every day-row merge updates it, but only while `now() ≤ freeze_at`" does not say whether the **first** write of a day may create the `board_days` row after its `freeze_at`. A late first upload from an offline device would do that, and it is the catch-up / hand-crafted case of R2 in round 5.
    - State that no row is created after `freeze_at`.
    - Also, a row first written **before** the student joined (the join day, which counts whole) gets `freeze_at` = day + 8, which can fall after that class's week end + 1.
12. **`board_days` lacks the path flag.** The board reads the frozen `min`, but `measured_minutes` chooses between the per-kind and day-total paths from `kv` and `legacyMin`. Store the path (or both folds) in `board_days`, so board minutes and history minutes agree for the same closed week.
13. **The locked `runSync` merge restores rows, not state.**
    - Unioning results by `sessionId` into the rebuilt object keeps result R in `history`. But R's XP, stats and `applied` mark stay missing until the next rebuild, and a retried `recordCompletion(R)` is no longer idempotent.
    - Inside the lock, re-run `rebuildProgress(union, reRead)` instead.
    - Also, `recordCompletion` reads outside `drillLock` (only `putProgress` is inside). So the lock protects the re-read only if the merge's re-read and write are both inside it. Say so.
14. **`uploadPending` must do what `syncProgress` does:**
    - filter with `currentResults`, because pre-cutoff rows are never uploaded;
    - fall back to one-by-one when a batch upsert fails, because one refused row fails the whole statement.
15. **A pre-existing bug, outside this spec but on the same path.** `rebuildProgress` does not carry `vocal` (`best`, `passed`, `takes`, `rangeMap`) from `local`, so every `runSync` drops the singer's vocal progress. If the locked merge in §4.2 is built on `rebuildProgress`, fix it in the same change, or state it as known.
16. **Old teacher clients and submission minutes.** `class_detail` drops submission `minutes`, so the old TeacherLoop renders `{s.minutes ?? 0} min`, which is "0 min" on every submission (TeacherLoop.tsx:418). Add it to the §5.4 list and the release note.
17. **`tv-result-writers-listed`** scans for `applyResult(`. It will also find `rebuildProgress` (sync.ts:36). List it as a known non-writer.
18. **The I4 power claim is conditional.** "Three students in four within a term" assumes every key in the band practised ≥ 12 takes on ≥ 3 days, **every week for 12 weeks**. Real coverage is lower (see the table below). State the condition in §3.3 and in the "Why?" copy.
19. **"No practice since {day}"** when the last practice day is before the floor. The floored `last_practice_day` is null, and the copy for that case is undefined. Use "No practice since joining" / "אין אימון מאז ההצטרפות".

---

## I4: independent re-simulation

N = 1 000 students per row, 12-week term, 3-consecutive-week same-cell, same-sign recurrence, spread guard only, seed 11 (the author used 6). Same base generator assumptions as the spec: 3 keys × 3 bands, 4–6 days a week, 12–20 takes per cell on 3–4 days, take SD 15, day SD 10, spread 4 ♩ unless stated.

| Scenario | Band-weeks off | First window | Term | Author |
|---|---|---|---|---|
| A null | 1.5 % | 0.0 % | 0.00 % | 0.0 % |
| B null | 1.5 % | 0.0 % | 0.00 % | 0.0 % |
| C null (slope 1.0, keys spread) | 4.7 % | 0.0 % | 0.20 % | 0.2 % |
| D null (rush from ♩140) | 4.7 % | 0.0 % | 0.40 % | 0.5 % |
| E null (spread 2) | 100 % | 0.0 % | 0.00 % | 0.0 % |
| E edge (spread 3) | 67.0 % | 0.0 % | 0.00 % | 0.0 % |
| **New** F: C + key × day interaction SD 6 ms | 4.7 % | 0.0 % | 0.10 % | — |
| **New** G: slope 1.5, keys 122 / 140 / 158 | 29.4 % | 0.0 % | 0.40 % | — |
| **New** H: hinge at ♩140, 2.5 ms/♩, keys 122 / 140 / 158 | 29.4 % | 0.4 % | **2.00 %** | — |
| **New** I: hinge at ♩145, 2.0 ms/♩, spread 6 | 0.0 % | 0.0 % | 0.00 % | — |
| +40 ms, spread 4 | 1.5 % | 19.0 % | 75.6 % | 73.2 % |
| +25 ms, spread 4 | 1.5 % | 2.1 % | 16.3 % | 14.2 % |
| +40 ms, scenario C | 4.7 % | 15.7 % | 67.1 % | 64.6 % |
| **New** +40 ms, only 2 keys in each band | 4.1 % | 7.6 % | **38.2 %** | — |
| **New** +40 ms, each key practised in a week with p = 0.7 | 4.8 % | 4.3 % | **28.1 %** | — |
| **New** +40 ms, key × day SD 6 | 1.5 % | 14.0 % | 64.4 % | — |

**Reading.**
- Every author row reproduces within noise: A–E, +40, +25 and +40 under C.
- **New null H fails the gate at 2.0 %.** In H, rushing grows steeply above ♩140 and the band's keys sit at its edges. The linear within-band β cannot absorb a hinge that steep, and the residual lands on the fastest key. The same family at a milder slope (D at 1.5 ms/♩) passes at 0.4 %. So "at most 0.5 % under the realistic nulls" (§3.3) holds only for the hinge slopes tested. A student who "falls apart above ♩140" is a realistic case, and the key played fastest is exactly the one that would be flagged: a tempo problem, misreported as a key problem. This is a statistical claim that does not hold, so it is listed as blocker R4 below.
- **Power drops with realistic coverage:**
  - 38 % when a band holds only 2 keys;
  - 28 % when each key is practised in a given week with probability 0.7;
  - 64 % with a key × day interaction.
  
  The 50 % floor of `tv-ins-i4-power` is met only under full coverage. See minor note 18.

### R4. I4's null gate fails for a steep tempo hinge (phase 4)

**Evidence.** Above. Scenario H, with rushing of 2.5 ms/♩ above ♩140 and keys at 122 / 140 / 158 inside the 120–159 band, flags **2.0 %** of students per term against the ≤ 1 % gate. `tv-ins-i4-null` enumerates only A–E, so it would pass.

**Fix.** Do one of the following, then re-run H.
- Compare a cell only against takes in the **overlapping tempo range** of the other keys (trim each cell's takes to the band's common ♩ range before the Welch). When there is no overlap of ≥ 6 ♩, the cell is ineligible.
- Or add a hinge term to the adjustment: a two-segment β, split at the band median.

Then add H (and G) to `tv-ins-i4-null`.

Script: scratchpad `r6rev_i4.py` (`null`, `null2`, `power`); outputs `r6rev_null.txt`, `r6rev_null2.txt`, `r6rev_power.txt`.

