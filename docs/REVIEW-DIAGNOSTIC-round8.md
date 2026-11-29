# Review: SPEC-DIAGNOSTIC-FEEDBACK v8, round 8 (2026-11-29)

This is an independent review of the spec (uncommitted v8) against `redesign-v2` at 0808ad3d. The source files in the main checkout are unmodified. The live DB was queried read-only (constraints and triggers on `toneturn_lesson_results`, functions that read it, drill item ids).

## Verdict: NOT CLEAN

v8's redesign is the right call. One row per void, written at the void, removes the whole class of round 7 problems: rebuild carry, dating, fresh-start order, lock nesting and flush duplicates. Round 7's S1, S2, S3a and S3b are resolved. S3c is resolved for the three readers it names. All 6 round 7 minor notes are resolved.

Four new gaps remain, all in the plumbing of the new row:
- **S1:** the deterministic id can exceed the server's 64-character `session_id` limit. That row is then refused on every sync, for ever.
- **S2:** the void row is the *only* carrier of its XP. A concurrent `recordCompletion` or `runSync` erases it for good, and the coach's time-up void triggers exactly that race.
- **S3:** the last-result readers skip XP-only rows, but the code that captures `after` (`lastSession()` and friends) does not. That breaks the "already seen" guard.
- **S4:** other local readers still treat each void row as a session: the Stats history list ("0/1"), the course-start session count, and effects keyed on `history.length`.

Each fix is small.

---

## Round 7 check

| # | Status |
|---|---|
| S1 (sync drops pending XP) | **Resolved by redesign.** There is no pending state. The row is in `history` from the void on, `pendingUploads` / `mergeResults` carry it (`sync.ts:6-14`, `:80-83`), and `rebuildProgress` recounts it with `xpCounted` false (`sync.ts:36`). |
| S2 (row dated at flush) | **Resolved.** `completedAt` = the take's end. |
| S3a (lock nesting) | **Resolved.** One `drillLock` callback, with no `recordCompletion` / `putProgress` inside (spec l.366). |
| S3b (duplicates) | **Resolved for duplication.** A re-write of the same void hits `applied` (`progress.ts:853-854`) and the `(user_id, session_id)` unique key with `ignoreDuplicates` (`cloud.ts:134`; live constraint `toneturn_lesson_results_user_id_session_id_key`). Loss under a race is a different problem, see S2. |
| S3c (last result) | **Resolved for the three readers** (`App.tsx:2350`, `:2855`, `:2874`, `:3675`). The capture side is missed, see S3. |
| Minor 1–6 | **All resolved.**<ul><li>1: the `toneturn_friends` drop + create, header and grants (l.392) match `20261127000000_toneturn_course_levels.sql:69-118`.</li><li>2: `minutesToday` and the achievement fallbacks are handled (l.384-386).</li><li>3: `unaided` follows the ear rule (l.77).</li><li>4: hands / octaves are voidable only when the brief names them (l.80).</li><li>5: the citations are correct (`channel.ts:12`, `:25`; `src/engine/channelPlan.ts:133-137`).</li><li>6: moot.</li></ul> |

Older mentions of `pendingVoidXp` / `flushVoidXp` / `ceil(xp/20)` appear only in the v7 and v6 change-log entries (l.707, l.718). The body has no leftovers. The status line (l.3) and §11 phase 1c (l.672) match v8.

---

## Substantive issues

### S1. `void-<itemId>-<take start ms>` can exceed the server's 64-character `session_id` limit

**Evidence**
- Live constraint: `toneturn_lesson_results_session_id_check`, `char_length(session_id) between 4 and 64` (also `20261104000000_toneturn_init.sql:17`).
- Item ids are allowed to be up to 200 characters (`toneturn_drill_items.item_id`, `20261211000000_toneturn_drill_items.sql:8`).
- The prefix, the separator and a 13-digit ms take 19 characters, which leaves 45 for the item id. Ids that are already longer than that:
  - **Teacher-assigned Encore phrases.** `teacherPhraseId` = `enc-as-` + up to 24 characters (`encore/assign.ts:288`). `phraseItemId` = `lick:<id>:<inst>:<key>[:hand]` (`encore/phrase.ts:31-35`). For example `lick:enc-as-<24>:guitar:10:RL` is 49 characters, so the session id is 68.
  - **`itemIdOf` (`drills/generate.ts:393-407`).** It appends scale, `m`, motion, octaves, articulation, dynamics, variant, `pb`, `sw` and `op`, so long technique ids pass 45 too.
  - **Custom drills.** `custom:<id>:<k>:<hands>` (`drills/custom.ts:482`).

**Effect**
- The batch upsert fails and `syncProgress` falls back to row-by-row (`cloud.ts:135-144`). The long row is logged as "result not synced" and stays in `pendingUploads` for ever.
- Every later sync therefore runs the slow one-by-one path for the whole pending set.
- The void's XP never reaches the league (`toneturn_week_xp`), the streak / `practised_on`, friends or the teacher.
- Once 100 newer rows push it out of local `history`, the XP disappears from every later rebuild as well.

**Fix**
- Use a bounded id, for example `void-${hash36(itemId)}-${takeStartMs.toString(36)}` (the hash of `payBonuses`, `progress.ts:1071-1073`). That is ≤ 5 + 7 + 1 + 9 = 22 characters.
- Do **not** `.slice(0, 64)` as `applyGameRun` does (`progress.ts:929`): truncation cuts off the ms, which is the part that makes the id unique.
- Add a `diag-void-sinks` row: the session id is ≤ 64 characters for a 200-character item id and for every catalogue and phrase id kind.

### S2. A concurrent `recordCompletion` or `runSync` erases the void row, and nothing else carries its XP

**Evidence**
- `recordCompletion` reads progress **outside** `drillLock` (`progress.ts:1344`), awaits `withCourse` (a settings read), and then saves the whole object through `putProgress`. `putProgress` refreshes only `drillItems` from the store (`progress.ts:952-957`).
- `runSync` does the same around a network round trip (`App.tsx:647-650`), calling `store.saveProgress(merged)` → `putProgress` (`progress.ts:1313-1316`).
- A `recordVoid` write that lands between that read and that save is overwritten: the history row, `p.xp`, `xpByDay`, `stats.days` and `takeCounts` are all lost.

**Why this is new**
- Today the same race can drop a take's `p.xp` update from `recordDrill`, but the session's technique row carries `drillSessionXp` (`App.tsx:2251-2258`, `xpCounted: true`), and every rebuild recounts it from that row.
- In v8 the void XP is deliberately on **no** session row (l.373). The void row is its only carrier. Once overwritten before its first upload, it is gone from the device and the server for good.

**The trigger the spec itself creates**
- At `timeUp` a generic-coach void returns `end: true` (l.389). In the daily session `autoEnd` ends the run with no tap.
- So `onVoid` → `store.recordVoid` (queued on `drillLock`, an async `kv.get` and `kv.set`) and `onEnd` → `techResult` → `recordCompletion` (an immediate `kv.get`) start in the same tick.
- `recordCompletion` reads the pre-void object and saves it after `recordVoid`. Unless the session had no counted take, the last void row is erased.
- The same window exists for `runSync` at start-up when a resumed run voids before the sync lands (`App.tsx:744`), and after a lesson (`App.tsx:4285`).

The test bullet at l.638 ("replaying the same write … a race with `techResult` or `runSync` gives one row") checks duplication only, not loss.

**Fix (pick one, and state it):**
- **(a), preferred.** Make `recordCompletion`'s read-modify-write a single `drillLock` callback (load, `applyResult`, `kv.set`). `applyResult` is pure, so this is mechanical. Have `runSync` re-load inside the lock before saving, and `applyResult` any local history rows that `merged` lacks (or re-run `rebuildProgress` over `mergeResults(merged.history, current.history)`).
- **(b).** Chain `onVoid`'s write on `drillWrites.current` (as `take(…, chained)` does, `App.tsx:2204`), make `techResult` await `drillWrites.current` first, and give `runSync` the re-load-and-merge of (a).

Add tests:
- a time-up void followed at once by `techResult` keeps the void row and its XP;
- a void during a pending `runSync` survives the sync's save.

### S3. The `after` markers are captured as the last row, which can now be a void row

**Evidence.** These guards compare "the session just finished" with a marker taken when the step, assignment or piece opened:
- `pendingStep.after = lastSession()` (`App.tsx:1874`, used at `:1947`, `:2031`, `:2042`);
- `activeAssign.after` (`:1502`);
- `repOpen.after` (`:2314`, `:2367`).

`lastSession()` returns `history[last].sessionId`, which v8 can make a `void-…` id: for example, after a voids-only run (which writes no technique row, l.357) or after a Licks / Encore run whose last take voided.

The readers now pick the last **non**-XP-only row (l.374). That row then never equals a void-id marker, so the guards `r.sessionId === ps.after` (`:2875`), `lastR.sessionId !== asg.after` / `ps0.after` (`:2858`, `:2864-2865`) and `r.sessionId === rp.after` (`:2351`) all pass for the **previous** real session.

**Effect.** Any flow that calls `notePathResult` without writing a new row credits the new step, assignment or workout block with the previous session's result, and clears `pendingStep`. Examples are a game step whose run earned no XP, or a re-entry. Today the marker equals that row and the guard holds.

**Fix**
- `lastSession()` and the two other captures take the last non-XP-only row too. One shared helper (`lastRealResult(history)`) can serve both the captures and the readers.
- Add a `diag-void-sinks` row: with a void row last, opening a step and leaving without a result credits nothing.

(Momentum's row has the same exposure today; the helper fixes it as well.)

### S4. Other local readers still count each void row as a session

v8 says a void row is excluded "from counts of sessions, lessons, minutes and clean" (l.377). These readers of `p.history` are not covered:

- **The Stats history list.** `historyRows` (`engine/stats.ts:765-777`, `ui/Stats.tsx:858`) lists every row as a tappable session. A void row shows as "Lesson · day · — · **0/1** · +1 XP" (`Stats.tsx:887-899`), and tapping it opens the session view.
  - That is a per-void failed session in the learner's own history, against the owner's no-discouraging-zeros rule and the spec's own "not a session".
  - It also moves `oldestKept`, which decides where the per-day rows start.
- **Course-start session counts.** `sessionsSince` (`courseStart.ts:195-201`, `App.tsx:3790`) counts distinct `sessionId`s in the course, and each void row has its own id. So:
  - two voids after the taste can trigger the level-test offer (`offerDue`, `sessionsAfterTaste >= 2`, `:215-219`);
  - they also move `firstWeekDay` (`:222`).
- **Effects keyed on `progress.history.length`.** Until now that length changed only when a session ended. With v8 it changes mid-run on every void (`recordVoid`'s progress goes to `setProgress`, like `take()` at `App.tsx:2203-2205`), and three effects re-run:
  - the recalibration effect (`App.tsx:1683-1702`) can call `setRecalOffer`. Its modal renders on any route except `lesson` (`:4535`), so it can open over a drill run, against the hands-free and one-screen rules;
  - `feedPost` (`:1712-1714`) posts on each void;
  - `migrateCourseStart` (`:2799-2804`) re-runs.

**Fix**
- Route `historyRows`, `bestSessions` / `trickyPairs` input (`Stats.tsx:781-786`) and `sessionsSince` through the XP-only registry (skip those ids).
- Key the three effects on the count of non-XP-only rows, not on `history.length`.
- Add these to the "Other local readers" list (l.383-386) and to `diag-void-sinks`.

---

## Minor notes

1. **Name the clock behind "take start ms".** No wall-clock take start exists today: `TakeMetrics` has none, and `DrillTake` uses audio and performance clocks. Specify `Date.now()` captured when the take starts (count-in end) in `DrillTake`, `LickRun`, `EncoreRun` and `Pieces`, and passed to `onVoid`. Never `performance.now()` or the AudioContext time: those restart at 0 on each load, so two sessions could produce the same id and the second void would be swallowed by `applied` / `ignoreDuplicates`.
   - With a wall-clock ms, the id cannot collide. One take voids once, for its intended item only: credit writes a `sideLog`, not a row. The same item at the same ms on two devices is only a theoretical collision and would at worst drop one 1-XP void.
2. **xp = 0 rows.**
   - `stretchXp(1, …)` is 1 for `nth` ≤ 15 (`Math.round(0.5)` = 1) and 0 after that (`stretch.ts:130-141`).
   - `rowCounts` (`cloud.ts:89-95`) passes total 1, first_try 0, xp 0. The live checks (`total` 1..50, `xp >= 0`, `xp <= total*20`, `first_try <= total`, `not_in_future`) all hold, and nothing breaks.
   - Still, `nth > 15` with the R7 cap (3 voids per item per day) implies at least 12 real takes of the item that day, so the day is already counted. A zero row adds nothing and uses a history slot. Suggest: write no row when xp = 0, and still write `takeCounts` and the marks.
3. **The 100-slot history is a shared resource.** v8 accepts the slots on the Momentum precedent. Name the readers that lose data on eviction, so the trade is explicit:
   - `lessonMastered` needs the lesson's last row (`progress.ts:1491-1496`; recommendations at `App.tsx:1615`, `:3383`, `SkillMap.tsx:188`);
   - `paidSoFar`'s weekly sharer cap (`encore/sharerBonus.ts:68-72`);
   - `examCard` (`examPrep.ts:62`);
   - the Stats best sessions.

   Note 2 and the R7 cap keep the pressure low; the risk is acceptable once named.
4. **`p.lessons['void-xp']` and course start.** `courseFactsOf.lessonsDone` counts every `p.lessons` entry with completions (`App.tsx:358`). `courseHasProgress('ear')` is true when `lessonsDone > 0` (`courseStart.ts:166`). A first void in an instrument course therefore marks the Ear course as started (Momentum has the same exposure today). Exclude XP-only ids from `lessonsDone`.
5. **The migration** is otherwise complete and correct. A live `pg_proc` scan finds exactly 9 public functions that read `toneturn_lesson_results`:
   - `toneturn_week_measure`, `toneturn_digest`, `toneturn_my_classes` and `toneturn_friends` are changed;
   - `toneturn_week_xp`, `toneturn_streak` and `toneturn_practised_on` are intentionally kept;
   - `toneturn_class_board` inherits the change through `toneturn_week_measure`, and its `days` is kept;
   - `toneturn_class_vocal` reads `items`, which are empty on the row.

   No edge function reads the table. There are no triggers. The cited latest definitions and line numbers match. `toneturn_week_measure` carries `revoke … from public, anon, authenticated` (`20261130120000_toneturn_social_round.sql:47`): `create or replace` keeps that ACL, but the dry-run diff should show it unchanged, as it does for `toneturn_friends`. `lessons_done` / `last_active` in friends and my_classes: `last_active` counting a void is consistent with "a voids-only day is a practice day".

## Answers to the brief

- **Id collisions:** none with a wall-clock ms (minor note 1). The length is the real defect (S1).
- **Server acceptance:** `lesson_id` `void-xp` passes `^[a-z0-9]+(-[a-z0-9]+)*$`, ≤ 40. `session_id` fails for long item ids (S1).
- **`applyResult` side effects:**
  - `lessons` map: minor note 4.
  - Mastery and ratings: none, since there are no items or events. `snapshot` recomputes harmlessly.
  - Path, assignments and workout: S3.
  - Achievements: handled at l.385.
  - Leagues: counts the XP, as intended.
  - Planner and review queue: `scheduleReview` with no cleared or missed items does nothing.
  - Weekly report / digest: handled by the migration.
  - AI coach inputs: read drill items and traces, not history; no effect found.
  - Stats, course start and effects: S4.
- **History cap:** minor notes 2–3.
- **xp = 0 with total 1:** valid; skip the row anyway (minor note 2).
- **`rowCounts` and xp ≤ 20·total:** hold (xp ≤ 1).
- **Migration coverage:** complete; nothing is lost if bodies are copied whole (minor note 5).
- **Loopholes:** none new. D4 with `unaided` and the brief-named hands / octaves rule closes the ear and memory channels. `lick-key`'s source-key void is limited to transpose-by-ear drills, where the target key is read from the brief.
- **Leftovers from earlier versions:** none in the body.
- **Buildable without guessing:** after S1–S4, yes. The minor notes can be settled in the build.
