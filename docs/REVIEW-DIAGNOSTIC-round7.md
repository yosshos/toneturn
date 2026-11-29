# Review: SPEC-DIAGNOSTIC-FEEDBACK v7, round 7 (2026-11-29)

This is an independent review of the spec alone. It was checked against `redesign-v2` at 0808ad3d; the source files are unmodified in the main checkout. The live DB was queried read-only. The live bodies of `toneturn_week_measure`, `toneturn_digest`, `toneturn_my_classes`, `toneturn_friends`, `toneturn_class_board`, `toneturn_streak` and `toneturn_practised_on` carry the features of the migration versions the spec cites (the 1a `toneturn_student_name`, `course_levels`, the `log:%` filter, the digest's `count(*)`).

## Verdict: NOT CLEAN

v7 resolves round 6's S1 and S2 and all 7 minor notes. Round 6's S3 is fixed in its main line: one persisted counter, one flush, no session reset touching it. But the new `pendingVoidXp` / `flushVoidXp` mechanism has three gaps of its own, each with a small fix:
- **S1:** a cloud sync drops `pendingVoidXp`. `rebuildProgress` carries only the local fields it names, so void XP that has not been flushed yet is lost for good. The start-up flush is also not ordered against the first sync or the fresh start.
- **S2:** the row is dated when it is flushed, not when the voids were played. An app-start flush on a later day creates a practice day (server and local) and moves the league XP into another week.
- **S3:** the flush mechanics are unsafe as written:
  - "under `drillLock`" combined with the Momentum precedent (`recordCompletion`) deadlocks;
  - a random `sessionId` lets races and two tabs duplicate rows;
  - the row can become the "last result" that the path, assignment and workout handlers read.

---

## Round 6 check

| # | Status |
|---|---|
| S1 | **Fixed.** D4 (l.73-80) now applies by channel (`ear-fresh` / `ear-known` at the call site, which covers by-ear `LickRun` takes, `LickTrainer.tsx:187`, and coach `byEar` takes, `channelPlan.ts:133-137` in `src/engine/`), by family (the real `EAR_FAMILIES`, `channel.ts:12`, plus `d-ear`) and for hidden notation. On an ear take every case is G except `hands-*` and `octaves-*`. Rhythm, harmony, section, drum-voice, groove and lick-key are listed. The test rows are in `diag-no-easy-void` (l.626). Every ear-ish family I found outside `EAR_FAMILIES` is covered by the hidden-notation rule. Examples: `b-gig` 9 "Intros and endings by ear" goes through `finishEar`, which sets `show: 'none'` + `listen` (`bassEar.ts:581`); `d-ear` drills are built with `show: 'none'` + `listen` (`drumEar.ts:88`). |
| S2 | **Fixed in its definitions.** The four functions and their "latest" definitions are right. A parse of every `create [or replace] function` in `supabase/migrations` (the last definition wins) gives:<ul><li>`toneturn_week_measure`: `20261130120000_toneturn_social_round.sql:38`;</li><li>`toneturn_digest`: `20261125000000_toneturn_teacher_loop.sql:178` (`sessions` at l.190);</li><li>`toneturn_my_classes`: `20261216000000_toneturn_teacher_1a.sql:322` (`lessons_done` l.346-347);</li><li>`toneturn_friends`: `20261127000000_toneturn_course_levels.sql:70` (l.97-98);</li><li>`toneturn_class_board`: 1a l.385 (l.406, 413-416);</li><li>`toneturn_streak` / `toneturn_practised_on`: `20261116000000_toneturn_streak2.sql:38` / `:60`.</li></ul>Nothing later (`teacher_1a_fix`, `calib_traces`) redefines them. Only one other function reads `toneturn_lesson_results` in its latest version: `toneturn_week_xp` (leagues, `sum(xp)`, which should count void XP). Nothing reads it in the edge functions. `toneturn_class_vocal` reads `items`, which are empty on the row. `toneturn_week_measure`'s other caller, `toneturn_quest` (social l.729), inherits the fix. The re-create loses nothing if each body is copied whole (see minor note 1 for `toneturn_friends`). |
| S3 | **Fixed in its main line.** It has new gaps, which are S1–S3 below. |
| Minor 1–7 | **All fixed.** The stale test text is gone (l.633). R9 writes the sounding and looked marks and no XP (l.330). `bookResult` is skipped for XP-only ids (l.378). `playedBpm` / `notes` (l.285). e = 17.31/29 ≈ 0.597 with k = 0, 7, 14 re-derives: 29 clusters, 5 coinciding. The demo replay is intended (l.389). Licks, Encore and Pieces show the line only (l.393, l.457). |

---

## Substantive issues

### S1. A cloud sync drops `pendingVoidXp`; the start-up flush is not ordered against sync or the fresh start

**The rebuild.** `runSync` (`App.tsx:645-651`) loads progress, calls `syncProgress` → `rebuildProgress(mergeResults(...), local)` (`cloud.ts:146`), and saves the result with `store.saveProgress(merged)`. `rebuildProgress` (`storage/sync.ts:34-79`) starts from `emptyProgress()`. It carries only the local fields it lists by name (`games`, `stats`, `drillItems` …, plus `mergeRewards`, `progress.ts:1463`). `pendingVoidXp` is not among them, so:
- every sync before a flush **sets `pendingVoidXp` to 0**;
- the rebuilt `p.xp` is recomputed from rows (`sync.ts:36`), and no row holds that XP yet;
- the unflushed void XP is therefore gone from the total, from the league and from every later rebuild. That breaks §5.3's promise that "every void XP point comes back" (l.369).

**When sync runs.** `runSync` runs on every start once the user and local settings are loaded (`App.tsx:725-744`). It also runs after every lesson result (`App.tsx:4285`), which can come between voids of a drill session and its exit, for example a lesson from the workout. A closed app (the case the start-up flush exists for) is therefore the case most likely to lose its XP: the sign-in effect's sync and the start-up flush run independently.

**The fresh start.** `freshStartIfNeeded` replaces progress with `keepStreak(old)` built on `emptyProgress()` (`freshStart.ts:79-82`, `:97`), so it correctly drops old pending XP. But if the start-up flush ran first, it would write a row dated *now*. That is after `PROGRESS_CUTOFF`, so `currentResults` (`freshStart.ts:64`) keeps it, and pre-wipe XP would survive the wipe.

**Fix.**
- `rebuildProgress` carries `pendingVoidXp` from `local` (in the explicit list or in `mergeRewards`), and adds it to the rebuilt `xp`: those points are in the local total but in no row yet. (`stats` / `statsDays` already come from the local copy or a max merge.)
- Order the start-up flush **after** `freshStartIfNeeded` (inside its `.then` chain, `App.tsx:603-611`) and **before** the first `runSync`. With the carry, a race only delays the flush and never loses XP.
- Tests (`diag-void-sinks`):
  - a sync between a void and its flush keeps `pendingVoidXp` and `p.xp`, and the later flush row restores the XP after another rebuild;
  - a fresh start with pending XP leaves no row;
  - the start-up flush runs after the fresh start.

### S2. The flush row is dated at the flush, not on the day the voids were played

**What happens.** `flushVoidXp` writes one row with `completedAt` = now (the Momentum precedent, `progress.ts:1073`). `recordVoid` already wrote the XP into `xpByDay[day]` and `stats.days` on the day of the void. When the flush comes later, the row lands on another day:
- the app was closed mid-session and reopened a day or a week later;
- a route exit happens the next day;
- a session runs past midnight.

**Server effects:**
- `toneturn_streak`, `toneturn_practised_on`, the class board's `days` and the digest's `days` all count XP-only rows by `completed_at`, by v7's own decision. So the reopen day becomes a **server practice day** and a streak day, and it suppresses that day's reminder, though nothing was played that day.
- `toneturn_week_xp` (`20261118000000_toneturn_leagues_duels.sql:19-23`) moves the XP into the league week of the flush.

**Local effects:**
- `statsAfterResult` adds `r.xp` to `statsDays[flush day].xp` (`stats.ts:392-395`);
- after a rebuild, the new `xpOnlyNotDay` rule makes the flush day a practice day through `practiceDays` (`progress.ts:1521-1526`).

All of this contradicts the owner's "only measured practice counts" rule and the per-day `xpByDay` that `recordVoid` wrote.

**Fix.**
- Keep the pending XP **per local day**, with the batch's first and last void times and its course. For example:
  `pendingVoid: Record<day, { xp: number; first: string; last: string; course?: CourseId }>`
- Flush one row per day, with `completedAt = last` (the last void of that day) and that day's course.
  - This also answers what `flushVoidXp(course)` should do at app start, where the active course need not be the course of the voids.
- Test: voids on day D flushed on day D+2 give a row dated D. D+2 is neither a local nor a server practice day, and the league week is D's.

### S3. The flush mechanics: lock nesting, duplicate rows, and the "last result"

**(a) Deadlock.** §5.3 says `flushVoidXp` "runs under `drillLock`" and records the row "on the Momentum precedent (`progress.ts:1064-1075`)", which calls `recordCompletion`. `recordCompletion` saves through `putProgress` (`progress.ts:1349`), and `putProgress` takes `drillLock` itself (`:952-957`). `drillLock` is a promise chain (`:959-963`), so a `drillLock` taken inside a `drillLock` callback waits on itself and never resolves. Writing the row and zeroing the counter "in the same write" is only possible in a dedicated writer.

**(b) Duplicates.**
- **The race with the session's own result.** `recordCompletion` reads progress *outside* the lock (`:1344`). If `techResult`'s write (`App.tsx:2258`) and the flush interleave, `techResult` can write back a copy that still holds `pendingVoidXp > 0` and lacks the void row.
- **The sync race.** `runSync`'s whole-object save can do the same (`App.tsx:650`).
- **What a random id does.** The pending XP is then flushed again. With a random `sessionId` (l.359), a second row is created. If the first row had already been uploaded, the server now has two rows and every rebuild counts the XP twice.
- **Two tabs.** Each tab has its own `drillLock`, so two tabs can both read the same pending XP and both flush it.

**(c) The "last result".** Several handlers take `p.history[p.history.length - 1]` to be the session just finished:
- `noteRepSession` (`App.tsx:2350`);
- `notePathResult` (`:2855`, `:2874`), which handles assignments (`submitAssign`), the workout credit, test-outs and the path step's stars (`runCurrent(r)`);
- `noteWorkoutResult` (`:3675`).

If the flush row is appended after the technique row, or is the only new row in a voids-only session, and the progress passed to these handlers includes it, then:
- a path step, an assigned lesson or a workout block is credited with `void-xp` (`firstTry 0`);
- `pendingStep` is cleared on it.

That breaks existing behaviour for mixed path sessions. The spec does not say where the flush goes relative to these handlers. (Momentum's `payBonuses` has the same exposure today.)

**Fix.**
- **(a)** Specify `flushVoidXpNow` as one `drillLock` callback: load; for each pending day, `applyResult` the row directly, with `bookResult` skipped; zero those days; one `kv.set`. Do not call `recordCompletion` or `putProgress` inside it.
- **(b)** Use a **deterministic** `sessionId` per batch, for example `void-${day}-${first}` from S2. A re-flush of the same batch then hits `applied` (`progress.ts:854`) and the server's `ignoreDuplicates` upsert (`cloud.ts:134`), so neither races nor two tabs can double the XP. Await the session's own result before flushing.
- **(c)** Do one of these:
  - flush **before** the session's own result is recorded (the real result stays last), and never pass the flush's progress to the handlers above; or
  - make every last-result reader skip XP-only ids.

  State which. Add `diag-void-sinks` rows:
  - a mixed path session's step and an assigned technique session are credited from the technique row;
  - two concurrent flushes, or a flush racing `techResult`, give one row.

---

## Minor notes

1. **`toneturn_friends` is not `create or replace`-able by default.** Its latest version is `drop function if exists … ; create function` and `returns table (…)` (`course_levels.sql:69-75`). `create or replace` works only with the identical signature and column list. Copy the whole header, and keep the `revoke` / `grant` lines (`:117-118`). `create or replace` keeps existing privileges, but the dry-run diff should show them unchanged.
2. **Local readers of XP-only rows outside the two registries.** These count `void-xp` rows (and momentum rows today):
   - `minutesToday` (`App.tsx:439-442`): `sum(total)/3` of today's history, a minutes count v7 says excludes XP-only rows;
   - `historyLessons` and `first-lesson`'s `history.length` (`achievements.ts:85`, `:90`);
   - `applyResult` creating `p.lessons['void-xp']` and calling `bumpStreak` (`progress.ts:875-884`);
   - each row taking one of the 100 local `history` slots (`:883`).

   Route the first two through the XP-only registry; note the others as the accepted Momentum precedent.
3. **The `unaided` channel.** `takeChannel` returns `'unaided'` for a take from memory: notation faded to a name or nothing, not by ear (`channelPlan.ts:137`). D4 does not mention it. For memorised material (heads, licks, piece chunks: `why: 'memory'`), a `section` / `previous-item` / `key` void would excuse a memory error, so D3-1 fails. Add: on an `unaided` take, every case is G except `hands-*` and `octaves-*`, as for ear takes. Or state why it is excluded.
4. **Why the ear-take exception holds.** `hands-*` / `octaves-*` stay voidable on ear takes because the brief's "how" line names the hands and octaves (B7), so they are read, not heard. State that reason, and make the cases G on an ear take whose brief does not name them. An example is a hidden-notation melody whose lower part is only heard.
5. **Small citation fixes.**
   - `EAR_FAMILIES` is at `channel.ts:12`, not `:11`.
   - The claim that `defaultChannel` gives `d-ear` `page-known` (l.75) holds only for a spec-only call. The `d-ear` drills themselves carry `show: 'none'` + `listen` (`drumEar.ts:88`), so `defaultChannel(drill)` already returns `ear-fresh` / `ear-known` (`channel.ts:25`). Naming `d-ear` explicitly is still right.
   - `channelPlan.ts` is `src/engine/channelPlan.ts`.
6. **"Every other route exit that can void" (l.366)** is open-ended. Leaving the drills route by the hash or the back button bypasses the exit handlers today: `drillSessionXp` is just reset at the next start. With S1's carry, app start is a safe backstop, so say that the list is best effort and app start is the guarantee.

## Answers to the brief

- **Contradictions:**
  - "runs under `drillLock`" against the Momentum precedent (S3a);
  - "every void XP point comes back" against the rebuild (S1);
  - "a voids-only *day* is a practice day" against a row dated at the flush (S2).
- **Loopholes where a void excuses the measured skill:** none new in the ear or reading channels; v7's D4 closes them. The memory (`unaided`) channel is unaddressed (minor note 3). The `hands-missing` / `octaves-fewer` easier-variant voids remain, as the owner decided (V3, V5), limited by the R7 cap and the 14-day rule.
- **Missed consumers:**
  - server: none (`toneturn_week_xp` should count the XP, and does);
  - local: `minutesToday` and the achievement fallbacks (minor note 2);
  - the last-result handlers (S3c).
- **Existing behaviour broken:** only through S3c, if the flush row becomes the last result of a path, assignment or workout session.
- **Buildable without guessing:** after S1–S3, yes. The minor notes can be settled during the build.
