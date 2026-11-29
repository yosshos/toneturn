# Review round 18: SPEC-TEACHER-VIEW v18 (commit e8b107bf)

**Reviewer:** independent. No spec or code was edited.

**How it was checked.**
- Read v18 cold: header, §0.2, §0.5, §4.2 (kind table, A-PM-3 steps 0–6, result writers, `mergeSynced` 3c), §8. Then round 17, to confirm R1 and its 10 minor notes.
- **Code on HEAD plus the two uncommitted fixes, treated as HEAD.** cloud.ts pages the download (`RESULT_PAGE` 500, ordered by `completed_at`, `session_id`). courseStart.ts has `DRILL_PREFIX.keys = !/^(g|b|d|v)-/`.
- **Files read:**
  - ui/App.tsx: every tally reset (grep of `drillSessionXp.current = 0` / `drillSession.current = {`); `take` / `afterTake` / `noteTake` / `techResult` (:2199–2276); `leaveMeasured` (:2075); `openRepWay`, `noteRepSession`, `repAction` and `runQueue` (:2328–2414); `stepHome` (:2478); `drillQueueDone` (:2555–2612); the taste and real exits (:2705–2785); `notePathResult` (:2870); the workout block starts (:3540–3680); `go` (:1253); the hash listener (:628–639); the Licks / Encore / transcribe / songs / Drills elements (:4764–5150).
  - storage/progress.ts: `drillLock`, `recordDrill`, `payBonuses`, `recordBonusXp`, `recordRatingEvents`, `recordCompletion`, `applyResult`'s `xpCounted` use (:887, :1575).
  - storage/sync.ts: `mergeResults`, `rebuildProgress`, `pendingUploads`. cloud.ts: `rowCounts` / `toRow`.
  - engine: xpOnly.ts, repertoire.ts `repResult` / `REP_TOTAL`, encore/connect.ts and difficulty.ts (take, key and completion XP), pathMastery.ts `UNIT_MASTERY_XP`.
- **Live DB, read-only** (catalog and aggregate queries only):
  - The `toneturn_lesson_results` CHECKs are unchanged: `total` 1–50, `xp_plausible` (`xp ≤ total × 20`), `first_try ≤ total`, `xp ≥ 0`, `session_id` 4–64 characters, `lesson_id` `^[a-z0-9]+(-[a-z0-9]+)*$` ≤ 40, `completed_at ≤ now() + 5 min`, unique (`user_id`, `session_id`).
  - `toneturn_result_kind`, `toneturn_test_of` and `toneturn_teacher_fields` do not exist yet.
  - **The server's XP-only list is still hard-coded to `('momentum-bonus', 'challenge-learned')`** in `toneturn_week_measure`, `toneturn_friends`, `toneturn_digest` and `toneturn_my_classes`. `toneturn_week_xp` (the league) sums every row's `xp` in the week.
  - There are 42 rows (2 users): 22 `momentum-bonus` (max `xp` 100, max `total` 5), 2 `technique`, 18 others. None has `total` = 50. No `rep-*` and no `unit-mastered` rows exist yet.
- **Other specs:**
  - SPEC-BADGES v7 (605a3f6a): D19, §1.1 (`techOf`, `tech-<course>-<ts>`), step 5. The working tree holds BADGES v8 in progress, which already carries `flushTally`, the companion row, the test course and the id list.
  - SPEC-PROGRESS-MODEL v6 (:776).
  - SPEC-DAILY-ALLOCATION v10 §9.7 (the five dose states).
  - SPEC-DIAGNOSTIC-FEEDBACK Appendix A (built; the XP-only set and its four server readers).

## Verdict: NOT CLEAN (one blocker, small fix)

**What holds.**
- **Round 17 R1 is fixed in substance.** Take-producing screens are exactly `drills`, `licks` (which is also Encore: `go('encore')` sets the route to `licks`, App.tsx:1257–1259), `transcribe-coach` and `songs` (a `Drills` keyed `songs`). Every `take(…)` caller is on one of these four routes (:4774, :4800, :4831, :4848–4849, :5051, :5143).
  - **The route effect sees every route change.** `go` always calls `setRoute`. Hash and Android back go through `onHashRoute` → `setRoute(routeFromHash())`. So Android back, `onWhere`, `onTodayScreen`, `onImproviseLick`, `onVoice`, the bottom bar and Encore's `onDrills` all fire it.
  - **It cannot write a row twice.** `techResult` and the repertoire branch capture the counts and zero the tally **synchronously** (App.tsx:2270–2273, :2585–2589). Every screen-owned exit writes before it calls `go`, so the effect then sees 0 takes. Under StrictMode, the double effect runs only on mount, at 0 takes.
  - **A child unmount comes first.** The `Drills` passive cleanup (and `TechLevelTest`'s unmount writer) runs before App's route effect in the same commit, so a take finished during unmount is in the tally.
  - **Wrong day.** The row is stamped when the screen is left, the same as every existing writer.
- **The companion row passes the server's CHECKs** when it is sized like `payBonuses` (`total = ceil(excess / 20)` ≤ 50, `first_try` 0, `xp ≤ 20 × total`).
  - **It is idempotent.** It is written once locally (`applied` holds `complete:<sessionId>`), uploaded with `ignoreDuplicates`, and `mergeResults` keeps the server copy.
  - **XP counts once.** The main row is clamped locally to `C` ("Every row writer applies `rowCounts`' clamp to the local copy too", §4.2 result writers) and subtracts `C`. The companion row (`xpCounted: true`) subtracts `A − C`, so `openTakeXp` loses exactly `A`. `applyResult` adds nothing for `xpCounted` rows (progress.ts:887, :1575). `rebuildProgress` and `mergeSynced`'s `extra` step re-apply both rows with `xpCounted: false`, giving `A`.
  - **The league is correct.** `toneturn_week_xp` sums all rows in the week, so it shows `C + (A − C) = A`, provided the companion row carries the main row's `completedAt`.
- **The `techResult` contract holds.** It returns `null` synchronously at 0 takes, otherwise a promise, and all four null-branch callers (:2571–2573, :2598–2611, :2760–2761, :2778–2779) still work. The repertoire fallback placed before the zeroing is correct. `runQueue` (:2405–2414) is indeed the common `rp`-null path.
- **Step 5 matches BADGES v7**, with the TV addition (test course) marked. BADGES v8 (working tree) has already adopted it, captured at mount.
- **Round 17 minor notes 1–10 are applied** (checklist at the end). The only leftovers are noted below.

---

## Blockers

### R1. `flushTally`'s repertoire condition (`repOpen` set) is not the screen's own condition, and stale `repOpen` values credit the wrong piece

**Evidence.**
- **What the spec says.** §4.2 3c and §0.2 R1: `flushTally` writes "through the screen's writer (`techResult(<lessonId>)`, **or the repertoire branch when `repOpen` is set**)".
- **What the screen does.** The screen's own exit chooses the repertoire branch on **`drillFrom.current === 'repertoire'`** (`drillQueueDone`, App.tsx:2580), never on `repOpen`. `repOpen` is also set for kinds other than drills, and those values stay behind:
  - `kind: 'chart'` at :2346 (a piece's chart way) and :2384 (a piece page's **Band** action). These are cleared only by an `onImprov` take (:4964–4966).
  - `kind: 'session'` at :2353 and :2357 (topic and vocal ways). These are cleared only when that lesson finishes (`noteRepSession`, :2368–2369).
- **A reachable path.** It uses the owner's normal piece-page flow:
  1. On a piece page, press Band (`repOpen` = chart) → charts.
  2. Back out without an improvised take, so `repOpen` stays set.
  3. Press the piece page's Technique action (:2398–2404). This calls `go('drills')` and sets neither `drillFrom` nor `repOpen`.
  4. Play takes.
  5. Leave by Android back or `onWhere`.
- **What each exit writes.**
  - Under v18, `flushTally` sees `repOpen` set and writes `repResult(rp.course, rp.id, c0 / t0, xp, …, true)`. That credits the piece's score and status with technique takes that were not of it, and the teacher sees a repertoire session for it.
  - The same session left by the header back writes `techResult('technique')`. So two exits from one session write different rows. This is exactly what R1 (round 17) set out to remove.
- **The session-start half breaks the other way.** Most of the 14 session-start sites overwrite `drillFrom`, `pathTech`, `pendingStep` or `chartQueue` **before** their reset line:
  - :1874 / :1982 / :2040 / :2302 / :2337 / :2409 set `drillFrom` first;
  - :2037 sets `pendingStep` first;
  - :3550 / :3599 / :3640 / :3675 set `drillFrom = 'workout'` first.

  So a `flushTally` placed **"in place of"** the reset reads the **new** session's context. A branch keyed on `drillFrom` would then mislabel the old session.

**Fix (a few words in 3c).**
- Make the condition match `drillQueueDone`: take the repertoire branch iff `drillFrom.current === 'repertoire'`, and inside it write `repResult` only if `repOpen.current?.kind === 'drill'`. Otherwise use the `techResult('technique', t0, c0)` fallback that v18 already defines.
- At every session-start site, call `flushTally()` **first**, before the site assigns `drillFrom` / `repOpen` / `pendingStep` / `pathTech` / `chartQueue` / `measuredStep` / `checkTech`, and drop the bare reset.
- **Fixture:** `tv-flush-stale-rep-open`. Band → back → Technique → 3 takes → Android back writes one `technique` row and no `rep-*` row.

---

## Minor notes

1. **There are 14 session-start sites, not 15, and the spec should list them.**
   - The grep finds 16 reset pairs in App.tsx. Two are inside writers: `techResult` :2272 and the repertoire branch :2588.
   - The 14 session starts are :1875, :1983, :2012, :2041, :2303, :2338, :2410, :2720, :2749, :3553, :3601, :3641, :3676 and :4864.
   - `tv-result-writers-listed` ("no bare tally reset remains outside `flushTally`") needs an allow-list for the two writer-internal resets, or it fails on `techResult` itself.

2. **`flushTally`'s lesson id is unspecified for route-effect exits.**
   - The signature defaults to `'technique'`, and the route effect has no way to know the left screen's id. The screens' own exits use:
     - the path step's id;
     - `checkpoint-tech`;
     - `technique-assign`;
     - `encore`;
     - `licks` / `transcribe` (`leaveMeasured`);
     - `technique-songs`.
   - So "on its own … lesson" (3c and the fixture) is not met by the default. An assigned technique session left by Android back reaches the teacher as plain `technique`.
   - **Fix:** set a `tallyLesson` ref at each session start (and from the screen, for Licks sections), or derive the id from (route left, `drillFrom`, `pendingStep`) with the same expression as :2598. `flushTally` then uses it.

3. **`onFullPractice` does not leave the route.**
   - For a ladder step, `stepHome` (:2481–2497) stays on `drills` and only re-keys `Drills`. The route effect therefore never fires, and the step run's takes fold into the key page's later row.
   - This is not lost, but §0.2 / 3c list `onFullPractice` among the exits the route effect covers.
   - **Fix:** call `flushTally()` explicitly in `onFullPractice` (:5014) before `f()`. The `st.rep` case does change route.
   - **Same class:** switching Licks sections (mine ↔ library) or pieces inside `songs` / `transcribe-coach` keeps the route too, so their tallies merge. That is fine, but say so.

4. **The companion row's ids must be named. As written, a builder can leak phantom teacher minutes.**
   - **The lesson id.** "A reward lesson id" is not named. The live server excludes only `momentum-bonus` and `challenge-learned` (`week_measure`: `floor(sum(total) / 3)` minutes; the `friends` / `digest` / `my_classes` session counts).
     - A new id would add up to 16 phantom minutes per row to the class board and the friend quest until phase 0's kind-based `week_measure` ships. After that it would land in `other` (`tv-kind-parity-sql`) unless it is added to `XP_ONLY_IDS` and the SQL kind twin.
     - **Fix:** use `momentum-bonus` (`BONUS_RESULT_ID`), or name a new id and add it to `XP_ONLY_IDS`, the SQL reward set, §8's list (:1383) and the parity enumeration.
   - **The session id.** It must be deterministic from the main row (for example `bonus-x-<main ts>`), and it must **not** match BADGES v7's `techOf` (`^tech-(keys|guitar|bass|drums)-\d{1,16}$`). A `tech-<course>-<ts+1>` id would parse as a technique row.
   - **The other fields.** The row carries the main row's `course` and `completedAt` (the league week, the per-course breakdown) and `xpCounted: true`.
   - **Do not use `payBonuses` itself.** It writes a non-`xpCounted` row, so the excess would count twice locally.
   - **Order.** `techResult`'s promise resolves after both rows.

5. **Say which writers get the companion row. The repertoire drill row is the easiest to overflow.**
   - `repResult` has `total = REP_TOTAL = 10`, so its cap is **200 XP**: about 25–50 technique takes. That is far more reachable than Encore's completion bonus.
   - On HEAD today, such a session's XP **drops after a sync**: local `A`, server `C`.
   - §0.5 is phrased generally, but its fixture is Encore only.
   - **Fix:**
     - Name the companion writers as every `xpCounted` writer: `techResult`, the repertoire branch, and `flushTally`'s repertoire path.
     - Add `tv-row-xp-cap-rep-drill`.
     - Say whether non-session writers over the cap get one too. Today that is `unit-mastered`: `xp` 50·n with `total` n, so the server already keeps 20·n, and the new local clamp cuts the device to 20·n. The simpler choice there is `total = max(n, ceil(xp / 20))`.
   - **Edge:** past 1 000 XP of excess one row cannot hold it (`total` ≤ 50). Split it into more rows, or state that this is unreachable (Encore's caps are per phrase per day).

6. **Licks' `onUsed` XP rides in the tally without being counted on the device.**
   - `onUsed` (:4801–4804) adds 1–8 XP to `drillSessionXp` but writes no take: `recordRatingEvents` adds no XP. That XP never enters `openTakeXp`, yet the `xpCounted` row subtracts it.
   - The `max(0, …)` then eats other orphan XP on this device. With 0 takes, `techResult` returns `null` and the XP is lost everywhere.
   - **Fix:** route `onUsed` through `openTakeXp` (add it there, and count it locally), or keep it out of the `xpCounted` row.

7. **`flushTally` writes the row but leaves the exit state behind.** These are bugs on HEAD that the new helper is the natural place to close. After an Android back:
   - `pendingStep` (a `tech` step) stays, so the **next unrelated lesson** credits the step with its own score (`notePathResult`, :2890–2893);
   - `measuredStep` stays, so a later Licks visit from the arcade shows the old path level and credits that step on exit;
   - `drillFrom` and `chartQueue` stay, so a later bare `go('drills')` (the piece's Technique action, Insights, Encore's `onDrills`) reopens the old queue under the old `drillFrom`;
   - `checkTech` stays.

   **Fix:** have `flushTally` clear what `drillQueueDone` clears for a no-result exit: `pendingStep` when `kind === 'tech'` (the run was left, as in `onFullPractice`), `measuredStep`, `drillFrom`, `chartQueue`, `pathTech` and `checkTech`. Alternatively, state the gap as accepted.

8. **The route effect versus child mount effects.**
   - Child passive effects run before App's. A screen that starts a session in its own mount effect (for example a workout runner advancing to the next block) runs its session-start `flushTally` before App's route effect. That is correct only because every reset becomes `flushTally`.
   - **A sturdier placement:** call `flushTally` synchronously in `go()` and `onHashRoute` when the current route is a take screen and the next is not.

9. **BADGES v7's technique session id.** BADGES v7 §1.1 has `techResult` write `tech-<course>-<ts>` from v7 on, with the active course at the exit. TV's 3c and kind table still describe `tech-*` generically. That is compatible, but TV should cite the format, because `flushTally` and the companion row (note 4) depend on it.

10. **Small text.**
    - The header says "BADGES v7 is asked to carry the same helper"; §8 says v8.
    - The fixture bullet `tv-open-take-xp-pending-write` appears twice in 3c.

---

## Round 17 checklist

| Round 17 item | Status in v18 |
|---|---|
| R1 in-app exits write no row | **Fixed in design** (route effect plus session-start flush). The repertoire condition and the call position are wrong (R1 here). The lesson id, `onFullPractice` and exit-state cleanup remain (minor 2, 3, 7) |
| Minor 1 null contract | Fixed (3c) |
| Minor 2 repertoire fallback order | Fixed. `runQueue` clears a stale `repOpen`, but the chart / session kinds still leak (R1) |
| Minor 3 non-chained FIFO | Fixed. The Encore case is added (listed twice, minor 10) |
| Minor 4 XP cap | Fixed in mechanism: the local clamp is stated under the result writers, and the companion row is added. The lesson and session ids are not named, and the rep-drill and `unit-mastered` cases are not covered (minor 4, 5) |
| Minor 5 delta 3 inline | Fixed (step 5 `levelTested` bullet) |
| Minor 6 test course | Fixed (`courseOfInstrument(ds.instrument)`, fixture `tv-test-course-from-instrument`). BADGES v8 adopts it |
| Minor 7 I7b five states | Fixed (§3.3 I7b row) |
| Minor 8 typo | Fixed (§0.2a) |
| Minor 9 pins and id list | Fixed (header, kind row, §8; the superset is in step 5 and asked of BADGES; BADGES v8 has it) |
| Minor 10 PM drift | Still flagged in §8. PM v6 :776 is unchanged, and PM v7 is in progress |
