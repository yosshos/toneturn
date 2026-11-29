# Review round 17: SPEC-TEACHER-VIEW v17 (commit b168425c)

**Reviewer:** independent. No spec or code was edited.

**How it was checked.**
- Read v17 cold: header, §0.2, §0.4, §0.5, §4.2 (kind table, A-PM-3 copy, `mergeSynced`, writers), §8. Then round 16, to confirm R1, R2 and its 11 minor notes.
- **Code on HEAD plus the two uncommitted fixes, treated as HEAD:**
  - cloud.ts `syncProgress` pages the download (`RESULT_PAGE` 500, ordered by `completed_at`, `session_id`). It is correct.
  - courseStart.ts has `DRILL_PREFIX.keys = !/^(g|b|d|v)-/`, and tests/courseStart.test.ts has the new asserts. `npx vitest run tests/courseStart.test.ts` passes (23/23). No keys family starts with `v-` (`voicings` has no hyphen); the only `v-` family in engine/ is `v-harmony`.
- **Files read:**
  - ui/App.tsx:
    - `go` (:1253);
    - the hash-route listener (:633–639);
    - every `drillSessionXp.current = 0` site (17 of them);
    - `take` / `afterTake` / `noteTake` / `techResult` (:2199–2276);
    - `drillWrites` (:2063);
    - `openRepWay` and `runQueue` (:2330–2414);
    - `drillQueueDone`'s checkpoint, repertoire and default branches (:2565–2600);
    - the taste and real exits (:2752–2785);
    - the Drills element's props (:4990–5080).
  - ui/Drills.tsx: the test view (:685–706), the hub's `onTest` (:723, :856), `head` callers.
  - storage/progress.ts: `drillLock`, `recordDrill` / `recordDrillNow`, `payBonuses`, `recordBonusXp`.
  - storage/sync.ts: `mergeResults`, `rebuildProgress`.
  - cloud.ts: `rowCounts` / `toRow`.
  - engine:
    - drills/events.ts `drillXp`;
    - stretch.ts `stretchXp` / `BAND_FACTOR`;
    - encore/connect.ts and encore/difficulty.ts (take XP, key and completion bonuses).
- **Live DB, read-only** (catalog and aggregate queries only):
  - The `toneturn_lesson_results` CHECKs are unchanged:
    - `total` is 1–50;
    - `xp_plausible` is `xp ≤ total × 20`;
    - `session_id` is 4–64 characters with no pattern;
    - `lesson_id` is `^[a-z0-9]+(-[a-z0-9]+)*$`.
  - `toneturn_test_of`, `toneturn_result_kind` and `toneturn_teacher_fields` do not exist yet.
  - There is 1 `placement` row (1 user) and there are 0 `technique-test` rows. No session id starts with `test-`.
  - There are 42 rows in all. None has `total` = 50. The only rows at the XP cap are 2 `momentum-bonus` rows (`total` 5, `xp` 100), which `payBonuses` sizes to fit.
- **Other specs:**
  - SPEC-BADGES **v7, now committed** (605a3f6a, after TV v17): header, D8, D19, §10 steps 0–5, B6, the "For TV's next round" note.
  - SPEC-PROGRESS-MODEL v6 (05b7e98b): :774, :836.
  - SPEC-DAILY-ALLOCATION v10: §9.7's dose table (:804–812) and the note to TV (:1507).

## Verdict: NOT CLEAN (one blocker)

**What holds.**
- **Round 16 R1 is fixed.** Step 5 is BADGES's unmount writer: `onTestEnd(complete, {takes, clean})` called once from `TechLevelTest`'s unmount, with the header back only navigating.
  - BADGES v7 now carries the same text, including TV's deltas: the `ts` argument, `\d{1,16}`, `regexp_match`, and the legacy `placement` → `ear` rule.
  - The two specs agree on dropping step 10 and `testRun` (BADGES D19) and on the fixture names.
  - The unmount design covers every in-app exit from the test: the header back (Drills.tsx:688), `onDone` → `onTestDone` → `go('path')`, the hub's `setView({k:'hub'})`, and Android back.
  - Under React StrictMode the dev mount/cleanup cycle runs at 0 takes, so it writes nothing.
- **Round 16 R2 is fixed in code,** as described above.
- **The write-order rule is correct for chained takes.** `take(…, chained = true)` (App.tsx:2219) queues `recordDrill` behind `drillWrites.current`, so awaiting that promise before `recordCompletion` puts the last take's `openTakeXp` add ahead of the subtraction. `drillWrites` never rejects (`.catch(() => {})`). Its tail includes `afterTake` → `payBonuses` → a bonus `recordCompletion`, which is a reward row and harmless.
- **`mergeSynced` and `openTakeXp` are sound otherwise.** Two syncs, an in-flight row (in `extra`, applied with `xpCounted: false`, while its subtraction is already in `reRead.openTakeXp`), `granted`, and an orphan tally that is later folded into another row (subtracted once) all count each take's XP once.
- **Test takes add nothing.** BADGES v7 step 3 / D8 keep test takes out of `App.take()`, so test takes never reach the tally or `openTakeXp`.
- **The legacy rules match the live data.** The owner's one `placement` row has a non-`test-` id, so under delta 3 it counts for `ear` on every device. No `technique-test` row exists on the server. A finished instrument test also writes `settings.drillStart` (Drills.tsx:702), so the `drillStart` branch already covers instrument courses on other devices.
- **The consent model and the field table are unchanged since v16** (§4.1 has no diff from 172b1cc6). Round 16's verification still stands, and no `Progress` field was added on HEAD. BADGES v7's `progress.badgeFacts` is classed `replace`, as TV says.

---

## Blockers

### R1. In-app exits from the drills screen write no row, but both specs say they do (phase 0; the teacher's sessions and the server XP lose real practice)

**Evidence.**
- **The spec's claim.**
  - TV §4.2 3c says "an exit that clears the session's take counts always writes a row", and `tv-result-writers-listed` is to enforce it.
  - §0.5 accepts only a **crashed or reloaded** drill run writing no row.
  - BADGES v7 D19 says: "In-app exits still write their rows: technique exits through `techResult`".
- **The code.** A practice session's row is written only by the Drills `onBack` (App.tsx:5053–5055), `onQueueDone` → `drillQueueDone`, `onTestDone`, and the taste, real, encore, songs and licks exits. These in-app exits leave the drills screen **without** any of them:
  - **Android / browser back.** `go('drills')` puts the screen on its own hash (`#/drills`). Back fires `hashchange` → `onHashRoute` → `setRoute(routeFromHash())` (App.tsx:633–639), and Drills unmounts.
  - **Drills props that navigate directly:**
    - `onWhere` → `go('path')` (:5013);
    - `onTodayScreen` → `go('home')` (:5029);
    - `onImproviseLick` → `go('charts')` (:5002–5008);
    - `onVoice` → `go('vocal')` (:5068);
    - `onFullPractice` → `stepHome` (:5014–5022). This one also clears `drillFrom` and `pendingStep` without a row.
- **What happens to the tally.** It stays in `drillSessionXp` / `drillSession`. Then one of two things happens:
  1. **It is zeroed with no row** by the next session start. 15 sites do this: :1875, :1983, :2012, :2041, :2338, :2410, :2720, :2749, :3553, :3601, :3641, :3676, :4864, and others. For example, the owner presses Android back after a key session, then opens the next path technique step (:1983).
  2. **It is folded into a later, unrelated row**, under that row's `lessonId` and `completedAt`, possibly days later.
- **The effect under TV.**
  - The session's XP stays only in this device's `openTakeXp`, so the server's weekly XP and the league miss it.
  - The teacher's Z2 has no session, clean count or topic chip for that practice.
  - In case 2, the takes land on the wrong day and the wrong lesson. The `dev.practised` minutes still arrive, so the teacher sees minutes with no session.
- **Why this is a blocker.** It is the same exit set that made the test writer move to the unmount (TV's own fixture `tv-test-end-unmount-incomplete` names "Today tab, Android back"). It is not covered by the accepted crash/reload loss, and as written `tv-result-writers-listed` cannot pass against these sites. The gap exists on HEAD today, but v17 states the opposite as an invariant that phase 0 relies on.

**Fix.** Pick one of these:
- **(a) Build it (recommended).** Add one App helper, `flushTally(lessonId = 'technique')`:
  - if `drillSession.current.takes > 0`, it writes the pending tally through the current exit's writer: `techResult(<the screen's lessonId>)`, or the repertoire branch when `repOpen` is set;
  - otherwise it does nothing.

  Call it:
  - from a `route` effect when the route leaves a take-producing screen (`drills`, `licks` / encore, the songs screen, `transcribe-coach`);
  - **in place of** every bare `drillSessionXp.current = 0; drillSession.current = {…}` at a session start.

  Fixtures:
  - `tv-drill-exit-android-back-row`;
  - `tv-drill-exit-onwhere-row`;
  - `tv-session-start-flushes-tally` (a key session left by Back, then a new path step: two rows, each on its own day and lesson).
- **(b) Accept it.** Add a §0.5 line ("an in-app exit other than the screen's own back writes no row; its XP stays device-local, and the teacher sees minutes without a session"). Remove the "always writes a row" sentence from 3c and `tv-result-writers-listed`, and tell BADGES to fix D19 the same way.

Option (a) is about 20 lines. It keeps the teacher view's "when and on what" true for the owner's real practice.

---

## Minor notes

1. **`techResult`'s null contract under the new `await`.**
   - If `techResult` becomes `async`, it always returns a promise.
   - Callers branch on its null result:
     - :2571–2573 (`if (done) … else if (stars > 0) saveProgress(award(progress))`; with a promise, `award(null)` is reached);
     - :2598–2599;
     - :2760–2761;
     - :2778–2779.
   - **Fix:** state that `techResult` returns `null` synchronously at 0 takes, and otherwise `drillWrites.current.then(() => recordCompletion(…))`.
2. **The repertoire fallback must use the tally before it is zeroed.**
   - The branch (App.tsx:2583–2589) reads `xp`, then zeroes `drillSessionXp` before testing `rp`.
   - A literal `else techResult('technique')` placed after that zeroing writes a row with `xp` 0. The subtraction then removes nothing, and the XP stays device-local.
   - **Fix:** say "the fallback is `techResult('technique', t0, c0)` called **before** the branch clears the tally" (or pass the captured `xp`).
   - Also, the fallback is not rare. `runQueue` (:2405–2414: a piece page's Comp and Voicings) sets `drillFrom = 'repertoire'` and never sets `repOpen`, so `rp` is null on that path every time. `runQueue` can also leave a stale `repOpen` from an earlier band visit (:2384), which credits the wrong item. That is worth one line.
3. **Non-chained takes and the write order.**
   - Encore, licks and songs takes call `take(…)` without `chained` (:4774, :4800, :4831, :4848–4849, :5143). Their `recordDrill` is not in `drillWrites`.
   - The order still holds, because `write()` enters `drillLock` / the progress lock **at call time** (`drillLock` appends to `drillChain` synchronously, progress.ts:973–977) and the lock is FIFO.
   - **Fix:** state this and keep it true in phase 0's `updateProgress`: request the lock synchronously, with no `await` before it. Add an encore case to `tv-open-take-xp-pending-write`.
4. **The XP cap rule is inconsistent, and Encore can reach it.**
   - **The server refuses, it does not cap.** `xp_plausible` and `total_check` are CHECKs; the cap is the client's `rowCounts` in `toRow`.
   - **Under v17's wording the fixture cannot pass.** With the local row clamped to C and the subtraction removing the row's C, `openTakeXp` keeps A − C for good. This device shows A before and after a sync, and other devices and the league show C. So "shows the capped XP from the start" is false: takes add A live, before any row exists.
   - **It is reachable.** A technique take is at most 8 XP (`drillXp` 4 × stretch 1.5 + `MEMORY_XP` 2), which needs more than 125 takes to reach the cap. But an Encore take pays `capped + completionBonus`, with `completionBonus` = 6 × base, up to about 72, plus key bonuses (connect.ts:79–84). A short Encore session that completes a phrase can therefore exceed 20 XP per take.
   - **Fix:** write the excess A − C as a companion reward row, sized like `payBonuses` (`total = ceil(excess / 20)`, a reward lesson id). The server then gets the full XP and every device agrees. Or define the residual explicitly and restate the fixture as "this device shows A; other devices show C".
5. **The binding text still has the old legacy rule.** §4.2 step 5's `levelTested` bullet (:827) says that a legacy row takes "its course from `h.course`". Delta 3 (:849) says an unparsed `placement` counts for `ear` whatever `h.course`. BADGES v7 (:1284) has delta 3 inline. Apply it inline in TV too, so the builder reads one rule.
6. **`testResult`'s course is not named.**
   - `onTestEnd(complete, {takes, clean})` carries no course. HEAD's pattern (`techResult`, App.tsx:2275) uses `settings.activeCourse`.
   - The hub's own test (Drills.tsx:723, :856) can run whatever the active course is. If App copies that pattern, a piano test taken while the active course is `ear` writes `test-ear-c-…`, and `levelTested('ear')` closes the Ear Find my level offer.
   - **Fix:** the course is `courseOfInstrument(ds.instrument)` (as `TechLevelTest` already uses for `mainStyle`), passed through `onTestEnd` or derived from `ds` in App. Add a fixture.
7. **I7b's dose line misses two of DA §9.7's states.** TV :648 has "k of n", k = 0 with n = 1, and the no-dose case. DA's table (:804–812) also has:
   - n = 2 with none fed: "Time: this week's doses are next" / "מנות השבוע הבאות בתור";
   - 1×, the other axis's week: "Touch: next week's dose".

   **Fix:** "DA v10 §9.7's state table, all five rows".
8. **A typo in §0.2 R1:** "`streakDays` is renamed `streakDays` throughout" should read `practiceDays` → `streakDays`.
9. **Pins and the copy source.**
   - BADGES v7 is committed (605a3f6a). Re-pin the header, the `test` kind row (:784) and §8 to v7.
   - Re-copy step 5 from v7, which adds one bullet: "`complete` means Done was pressed on the summary … leaving from the summary without Done writes an `a` row" (BADGES :1293).
   - The §8 row "To SPEC-BADGES v6" can close: v7's note (:1375) confirms the match.
   - BADGES v7's malformed-id list (:1281) lacks `test-keys-c-1a` and the 17-digit id that TV lists. The test is shared, so ask BADGES to align with TV's superset.
10. **PM v6 drift (PM's to fix; already flagged in §8).** :774 still has the old `onTestEnd({ takes, clean })`, and :836 still has `tv-hub-test-is-test-kind` / `tv-start-test-one-row`. PM should copy BADGES v7's A-PM-3 whole.

---

## Round 16 checklist

| Round 16 item | Status in v17 |
|---|---|
| R1 instrument writer vs BADGES v6 | **Fixed.** Unmount writer, deltas sent, and BADGES v7 matches. The same exit set for **practice** sessions is open (R1 here) |
| R2 voice marks keys tested | **Fixed in code** (courseStart.ts:157; test passes) |
| Minor 1 write order | **Fixed** for chained takes. The null contract (minor 1) and the non-chained FIFO statement (minor 3) remain |
| Minor 2 test takes and `openTakeXp` | Fixed (BADGES v7 steps 3–4 / D8) |
| Minor 3 repertoire exit without `rp` | Fixed in intent. The order relative to the zeroing must be stated, and the path is common through `runQueue` (minor 2) |
| Minor 4 regex bound | Fixed. BADGES's list is a subset (minor 9) |
| Minor 5 SQL capture | Fixed (`regexp_match`, `m[1]`, `m[2] = 'c'`) |
| Minor 6 legacy placement | Fixed in delta 3, but the binding bullet :827 is not updated (minor 5) |
| Minor 7 I7b dose wording | Partly fixed: two states are missing (minor 7) |
| Minor 8 stale BADGES flags | Fixed. BADGES v7 has fixed its header and fixture names |
| Minor 9 PM v6 drift | Flagged; still present in PM (minor 10) |
| Minor 10 pins | Fixed for v6; stale again after BADGES v7 (minor 9) |
| Minor 11 server XP cap | Stated, but the mechanism contradicts its fixture, and Encore can reach the cap (minor 4) |
