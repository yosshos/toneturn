# Review round 19: SPEC-TEACHER-VIEW v19 (commit e84b5f76)

**Reviewer:** independent. No spec or code was edited.

**How it was checked.**
- I read v19 cold: the header, §0.2, §0.5, and §4.2 (the kind table, A-PM-3 steps 0, 0b, 5 and 6, the result writers, and the `mergeSynced` cell 3a–3d with its fixtures). I then read §8 and round 18, to confirm R1 and the 10 minor notes.
- **Code on HEAD plus the two uncommitted fixes, treated as HEAD.** cloud.ts pages the download (`RESULT_PAGE` 500, `.order('completed_at').order('session_id').range(…)`). courseStart.ts has `DRILL_PREFIX.keys = !/^(g|b|d|v)-/`.
- **Files read:**
  - ui/App.tsx:
    - all 16 tally-reset pairs;
    - `openPathStep` (:1950–2016), `startCheckTech` (:1869–1878), `practiceMissing` (:2026–2044) and `leaveMeasured` (:2075–2090);
    - `take` / `noteTake` / `techResult` (:2199–2276), `openRepWay` / `runQueue` (:2328–2414), and `drillQueueDone` (:2544–2682), with its `path` tech branch (:2598–2612);
    - the taste and real exits (:2705–2785), `notePathResult` (:2870–2925) and `noteWorkoutResult`;
    - the workout block starts (:3540–3680) and `practiseThis` / `openBlock` (:3568–3600);
    - `go` (:1253–1267), `onHashRoute` (:634–639, registered in a `[]` effect), every direct `setRoute(` (:623, :1259, :1273, :1368, :1649, :4458, :5463) and the Drills element (:4994–5060).
  - storage/practice.ts `bookResult` (:250–274), storage/progress.ts (`xpCounted` at :887 and :1575), storage/sync.ts (`mergeResults`, `localExtras`, `rebuildProgress`), and cloud.ts `rowCounts` / `toRow`.
  - engine: xpOnly.ts, repertoire.ts `repResult` / `REP_TOTAL`, path.ts :862 and :876 (step ids), and courseStart.ts :197–211.
- **Live DB, read-only** (catalog and aggregate queries only):
  - The `toneturn_lesson_results` CHECKs are unchanged:
    - `total` 1–50, `xp_plausible` (`xp ≤ total × 20`), `first_try ≤ total`, `xp ≥ 0`;
    - `session_id` 4–64 characters;
    - **`lesson_id` `^[a-z0-9]+(-[a-z0-9]+)*$`, ≤ 40 characters**;
    - `items` an array of ≤ 50, `duration_ms` ≤ 10 h, `completed_at ≤ now() + 5 min`;
    - unique (`user_id`, `session_id`).
  - `toneturn_result_kind`, `toneturn_test_of` and `toneturn_teacher_fields` do not exist yet. `week_xp`, `week_measure`, `friends`, `digest` and `my_classes` do.
  - The lesson ids live are `momentum-bonus` 22, `technique-assign` 8, `topic` 6, `technique` 2, and one row each of `vocal-warmup`, `basics-pitch`, `degrees-135` and `placement`. **No `tech:…` row exists.**
- **Other specs:**
  - SPEC-BADGES v8 (fffaf990): D19, D20, §1.1 `streakDays`, B14, step 5 and §10.
  - SPEC-PROGRESS-MODEL v7 (085c8743): the header, §3A.8 preamble (:732), :887–889, A-TV and E0.
  - SPEC-DAILY-ALLOCATION v10: the header pins and §8 `streakWeekly`.

## Verdict: NOT CLEAN (two blockers, both small to fix; one canonical-role gap)

**What holds.**
- **Round 18 R1's condition is fixed.**
  - The repertoire branch is keyed on `drillFrom.current === 'repertoire'`, matching `drillQueueDone` :2580.
  - `repResult` is written only when `repOpen.current?.kind === 'drill'`.
  - A stale `chart` / `session` `repOpen` (:2346, :2353, :2357, :2384) can no longer credit a piece.
  - Fixture `tv-flush-stale-rep-open` is right.
- **The 14 session-start sites are the right 14.** The grep gives 16 reset pairs. Two of them are writer-internal (`techResult` :2272 and the repertoire branch :2588). The allow-list in `tv-result-writers-listed` is right.
- **The `tallyLesson` values match the real writers:**
  - the path tech step's id (`techResult(tech.id)`, :2598);
  - `checkpoint-tech` (:2571);
  - `technique-assign` (:2598);
  - `encore` (:4776, :4833);
  - `licks` / `transcribe` (`leaveMeasured` :2079);
  - `technique-songs` (:5146);
  - `technique` for taste and real (:2760, :2778), workout, styletaste and the repertoire fallback.
- **The `xp-carry` rows pass every live CHECK:**
  - `xp-carry` matches the `lesson_id` pattern;
  - the session id `xpc-tech-keys-<13 digits>-0` is under 64 characters, and `xpc-rep-<ts>-<i>` is shorter;
  - `total = ceil(part / 20)` ≤ 50 for `part` ≤ 1 000, `xp ≤ 20 × total`, and `first_try` is 0;
  - `items` is `[]`.

  **The split is correct.** Each part is ≤ 1 000, so `total` ≤ 50, and a deterministic `i` makes the parts reproducible.

  **It is idempotent.** One device writes it once, with an id derived from the main row. It is uploaded `on conflict do nothing`, and `mergeResults` keeps the server copy.

  **XP holds.** Locally, C plus (A − C) is subtracted from `openTakeXp`, and the rebuild gives A. The league (`week_xp`, which sums all rows) gives A.

  **History order holds.** `xpc-…` sorts after `tech-…` / `rep-…` at the same `completed_at` (the server orders by `session_id`). Adding `xp-carry` to `XP_ONLY_IDS` keeps it out of `lastRealResult`, `realResults`, stats, `resultMinutes` and `sessionsSince`.
- **`testsDone` is rebuilt correctly on sync.** `rebuildProgress` folds `applyResult` over all rows (the paged download), and `mergeSynced` 3d takes `rebuilt` fields from `merged` plus `extra`. New test ids carry the course in the session id, so no local `course` is needed.
- **Licks `onUsed`** (minor 6) and the **`tech-<course>-<ts>` citation** (minor 9) are fixed.
- **BADGES v8 is consistent.** D19 names `flushTally`, D20 the companion, and its §10 list is answered in TV §0.2.

---

## Blockers

### R1. The exit-state clear runs at points where that state belongs to the flow that just finished, or to the one being started. A finished path technique step loses its workout credit, and a technique-only checkpoint cannot start.

**Evidence.**
- **The spec (3c).** `flushTally` "clears the exit state" (`pendingStep` of kind `tech`, `measuredStep`, `drillFrom`, `chartQueue`, `pathTech`, `checkTech`) whenever it runs, **including at 0 takes**. It runs:
  - (a) synchronously in **every** `go()` / `onHashRoute` that leaves a take screen;
  - (b) in the route effect;
  - (d) first at each session start.

**(i) A path technique step finished normally.** In `drillQueueDone`'s path tech branch (:2598–2612), the screen writes `techResult(tech.id)`, which zeroes the tally synchronously. It then schedules `done.then(p => { setProgress(p); notePathResult(p); })` and calls `return go('path')`.
- Under v19, `go('path')` leaves `drills`, so `flushTally` runs at 0 takes and clears `pendingStep` (kind `tech`) **before the promise resolves**.
- `notePathResult` (:2878–2882) then reads `ps0 = pendingStep.current = null`, so `done0` is null. It calls `noteWorkoutResult(p, null)`.
  - From the road (no `workoutPending`), the session does not fit the current path block (`stepId` null makes `fits` false), so it is **not added to today's workout at all**.
  - From the workout, it is added without the step id.
- Every path technique step finished through its queue loses this credit. HEAD credits it. The route-effect backstop (b) does the same clear a frame later, so moving only (a) does not fix it.

**(ii) Session-start placement cannot be "first" at :1983 and :1875.**
- **:1983 (the ladder tech step).** `openPathStep` sets `pendingStep = {id, kind: 'tech', …}` at :1955, before branching. A `flushTally()` placed "first … before the site sets `pendingStep`" must therefore sit at :1953. That clears `checkTech` for the checkpoint branch below it, and `pendingStep` / `pathTech` for every other branch. A `flushTally()` at the reset line (:1983) clears the `pendingStep` set at :1955 and the `pathTech` set at :1981, so the step can never be credited.
- **:1875 (`startCheckTech`).** It reads `checkTech.current`, which `openPathStep` set at :1964 for a unit with no question steps. As the first statement there, `flushTally` nulls `checkTech`, and `startCheckTech` takes `if (!ct) return go('path')`. **A technique-only checkpoint never opens.** At the reset line instead, it clears the `chartQueue` / `drillFrom = 'check'` just set at :1872–1873, so Drills opens with no queue.
- The same holds at :2012 (`measuredStep` set at :2011, `drillFrom` at :2007) and :2041 (`pendingStep` set at :2037).
- So the instruction "first at each of the 14 sites, before the site sets … `pendingStep` / `checkTech` …" cannot be implemented. The state a site needs is often set by its caller, before the site runs.

**(iii) Detours that return to the run.**
- Some routes come back to the take screen through `toolFrom = 'drills'` (go :1261): `onImproviseLick` → `charts` (:5006), `onVoice` → `vocal`, and the tools.
- Under v19, leaving for one of them clears the run's queue, `drillFrom`, `pathTech` and `checkTech`. Coming back reopens a bare Drills: the path step, the checkpoint or the workout block is gone.
- HEAD keeps them. The owner's rule is that every flow resumes after Back (memory: never-lose-progress).

**Fix (3c, small).**
- **Split the helper.**
  - `writeTally()` writes the pending takes through the chosen writer and zeroes the tally. It is used at (a), (b), (c) and (d).
  - `clearExitState()` is the round-18 minor 7 clear.
- **Call `clearExitState()` only on abandon exits:**
  - `onHashRoute`, when the hash route differs from the route `go()` / `openRep` last set (Android or browser back; see minor 2);
  - `onWhere`, `onTodayScreen`, the bottom bar and the menu;
  - `onFullPractice` (it already clears).
- **Never call it from:**
  - `go()` in general;
  - the route effect;
  - a session start;
  - a screen's own exit (`drillQueueDone`, `leaveMeasured`, `onTestDone`);
  - a `toolFrom` detour.
- **At session starts, `writeTally()` only.** The new session's state overwrites the old one by assignment, as on HEAD.
- **Fixtures:**
  - `tv-path-tech-step-credits-workout`: a step finished through its queue, with a workout path block open; `addSession` gets the step id;
  - `tv-checkpoint-tech-only-opens`: a unit with no question steps opens its technique queue;
  - `tv-tool-detour-keeps-run`: path tech run → Improvise lick → Back resumes the queue, and the step is still credited at its end.
- Keep `tv-flush-clears-exit-state`, and drive it by Android back.

### R2. Every path technique-step row is refused by the live `lesson_id` CHECK, and `tallyLesson` inherits this. The spec widens the CHECK for `log:` only.

**Evidence.**
- **The step id has a colon.** A ladder step's id is `` `tech:${lv.id}` `` (path.ts :862, :876). `drillQueueDone` writes `techResult(tech ? tech.id : …)` (:2598), so the row's `lesson_id` is `tech:<level>`.
- **The server refuses it.** The live CHECK is `^[a-z0-9]+(-[a-z0-9]+)*$`, which has no colon. `toRow` sends `lesson_id: r.lessonId` unchanged (cloud.ts :99). So every path technique session fails the upsert and is skipped with "result not synced" (:153). There are 0 `tech:%` rows live.
- **What this costs:**
  - **Data loss for the owner's own use.** The second device and the league (`week_xp`) never see that session's XP, and other devices never get its streak day.
  - **The teacher never sees path technique sessions** (minutes, sessions, practice days), although the kind table lists `tech:*` as `technique`.
- **v19 makes it wider.** `tallyLesson` = "the path step's id" carries the same id into every `flushTally` row of a path step, including `onFullPractice` (which now writes a row under the step id).
- §4.3's CHECK change (`^(log:)?[a-z0-9]+(-[a-z0-9]+)*$`) does not admit it. The 368 drill-level ids (a regex count) are short enough with the prefix (`tech:` + id ≤ 40). The count also found 4 ids outside `[a-z0-9-]`; check that none of them is a ladder level.

**Fix (one line in §4.3 and §8).**
- **Option A, widen the CHECK** to `^((log|tech):)?[a-z0-9]+(-[a-z0-9]+)*$` (≤ 40, dry-run). Add `tech:` rows to the backlog note: each device re-sends its refused rows once. Add a fixture `tv-tech-step-row-accepted` against the real constraint.
- **Option B, keep the CHECK** and have `techResult` map a step id to a colon-free lesson id (for example `tech-step`, with the step id in `items` or `missed`).
- A is smaller, and it keeps `notePathResult` and the kind rule unchanged. Either way, list it in §8 as a live student-side bug next to the `log:` one.

---

## Gap in the canonical role (rank 3; a blocker for the move, not for the code)

### R3. §4.2 does not hold `streakDays`, so it cannot yet be the canonical home that BADGES and PM point to.

**Evidence.**
- **The brief lists `streakDays` as a mechanism of §4.2.** TV names it in several places:
  - §4.2 step 0 ("client `streakDays`");
  - the §4.3 streak rule ("one rule with the client, by result kind");
  - §8 :1403 and :1405.
- **The definition is not in TV.** It is the pure `streakDays(p): Set<day>`, which replaces `practiceDays` (progress.ts :1587). Its definition lives only in BADGES §1.1 (:309) and D17, and nowhere in TV:
  - its inputs: rows whose kind is not `reward`, `self` or `test`, plus the three local inputs (the `stats.days` marks, `daily` plays and `g:` events);
  - the `streakState(streakDays(p), purchases, today, {weeklyTarget})` call shared with P01;
  - the `log:*` / `piece-` rule.
- **PM v7 :732** says "TV copies … steps 0, 0b, 5 and 6 **and the `streakDays` definition**". TV does not.
- If BADGES v9 and PM v8 replace their copies with a pointer to TV §4.2, the definition disappears.

**Fix.**
- Add a short `streakDays` block to §4.2 next to step 0. Cover the signature, the three row rules (kind, `log:*` unless `piece-`, games count), the three local inputs (stated as device-dependent), the single `streakState` call used by the visible streak and P01, and the `weeklyTarget` source (DA v10 §8).
- Name it canonical, together with `mergeSynced`, `PROGRESS_FIELD_CLASS`, `flushTally`, `xp-carry`, `testOf` / `onTestEnd` and `testsDone`.
- Add one line at the top of §4.2 listing these canonical mechanisms, so the pointer target is unambiguous.

---

## Minor notes

1. **`tallyLesson` is "set at each session start", but technique sessions start outside the 14 sites too.**
   - The assignment starts at :1544, :1557, :1566 and :1586 (`technique-assign`) set `drillFrom` with no reset, so they are not among the 14. Neither are :2007 (a path `drills` game step), :2521 (`test`), :2540 (`depth`), :4738 (`keys`) and :4956 (`chart`).
   - A ref set only at the 14 sites gives an Android-back exit from an assigned session `technique`, and `tv-flush-lesson-id` fails.
   - **Fix.** Derive the id at write time from (route, `drillFrom`, `pendingStep`) with :2598's expression, plus the route for Licks / Encore / songs / transcribe. Or list every `drillFrom =` site. For the path step, the id applies only when `pendingStep.kind === 'tech'`; a `game` kind `drills` step gets `technique`, as on HEAD.

2. **`onHashRoute` cannot call `flushTally` as written.**
   - It is registered once in a `[]` effect (:628–643), so it closes over the first render's `flushTally` (stale `settings`, so a stale course in `tech-<course>-<ts>`). It also knows the current route only inside the `setRoute(r => …)` updater, where side effects are double-invoked under StrictMode.
   - `go()` sets `location.hash`, so its own navigation fires `hashchange` too.
   - **Fix.** Keep a `flushRef` to the latest helper and a `routeRef` that `go()`, `openRep`, `enterPlay` and the other direct `setRoute` sites (:1259, :1273, :1368, :1649, :4458, :5463) set synchronously. `onHashRoute` writes, and with R1 also clears, only when `routeFromHash()` differs from `routeRef`.
   - Put the `go()` flush before its Encore early return (:1257–1259).

3. **`bookResult` must skip `reward` rows before its `xpCounted` branch** (practice.ts :262–268).
   - An `xp-carry` row has `xpCounted: true`. Today it would book a `technique` tail, reset the run, and return the row **with** a `durationMs`. That contradicts §0.5 ("no `durationMs`") and the ledger table ("reward: not booked").
   - Say it explicitly in N2 and in the "`XP_ONLY_IDS` + the reward booking fix" item of phase 0. Add the `xp-carry` row to `tv-duration-buckets-match`.

4. **`testsDone` versus `levelTested` is half-moved.**
   - §4.2 step 5 says `levelTested` reads `testsDone[c]`. The very next bullet still defines `levelTested(c, history, drillStartFamilies)` "for rows: true iff some row …".
   - §8 :1405, BADGES B14's allow-list entry ("`levelTested` … needs `test` rows") and the call site App.tsx :3808 (`progress.history`) all still read `history`.
   - **Fix.** State the new signature, `levelTested(c, testsDone, drillStartFamilies)`. Move the row rule (with its legacy clauses) into `applyResult`'s `testsDone` setter. Update §8, and flag B14's allow-list entry to BADGES v9.
   - **Also note** that `replaceProgress` at an epoch bump rebuilds from the 100 local rows. A signed-out device then loses a `testsDone` set by older rows until its next `mergeSynced`. Add this to §0.5 row 2, next to the XP.

5. **BADGES D20 still says one companion row** (`total = ceil(excess / 20)`), and its fixture list has no split. TV §8's "For v9" list names the `xpc-` ids but not the 1 000-XP split. Add the split.

6. **`flushTally` never clears `repOpen`.** After an Android back from a repertoire drill run with 0 takes, a `drill` kind `repOpen` stays while `drillFrom` is cleared. This is harmless today: `openRepWay` overwrites it and `runQueue` clears it. Add it to the clear list, or state that it is harmless.

7. **The `onFullPractice` flush writes a row under the step's lesson id while the step gets no result.** This is acceptable, but say so in 3c: the teacher sees a session of that step. Today the row is refused anyway (R2).

8. **Deployment order for `xp-carry`.**
   - Until the kind-based `week_measure`, `friends`, `digest` and `my_classes` are live, an `xp-carry` row adds `floor(total / 3)` minutes and a session on the server.
   - State that the SQL reward set (with `xp-carry`) is migrated before the client release that writes companion rows. The only user is the owner, so this is a sentence, not a mechanism.

9. **Stale pins.**
   - The header (:8, :10) and §8 (:1407, :1416) still pin SPEC-PROGRESS-MODEL **v6** (05b7e98b, "v7 in progress"). PM v7 is committed (085c8743).
   - The header's "Against HEAD fffaf990" predates v19's own commit. §8 :1394 cites HEAD b090dffd.
   - PM v7 in turn pins TV v17 and is silent on `flushTally`, `xp-carry` and `testsDone`. Its v8 should point to TV §4.2 (after R3).

10. **DA v10** pins TV v17 and BADGES v7 for `streakDays`. This is consistent today. Once R3 lands, its source should become TV §4.2.

---

## Round 18 checklist

| Round 18 item | Status in v19 |
|---|---|
| R1 repertoire condition and call order | **The condition is fixed.** The call order is stated, but it is not implementable at :1875 / :1983 / :2012 / :2041, and the exit-state clear it carries breaks real flows (R1 here) |
| Minor 1 sites and allow-list | Fixed. The 14 sites are correct, and so is the allow-list |
| Minor 2 lesson id | Fixed in values. The set points miss the assignment and other `drillFrom` starts (minor 1). The step id is refused by the server (R2) |
| Minor 3 `onFullPractice` | Fixed. The accepted shared tally inside Licks, songs and transcribe is stated |
| Minor 4 companion ids | Fixed (`xp-carry`, `xpc-<main>-<i>`, `course`, `completedAt`, `xpCounted`, not `payBonuses`, promise order). `bookResult` needs the reward skip (minor 3) |
| Minor 5 which writers / `unit-mastered` / split | Fixed. The split is correct, and `unit-mastered` is sized under the cap. BADGES D20 lags (minor 5) |
| Minor 6 Licks `onUsed` | Fixed |
| Minor 7 stale exit state | Added, but it is applied far too broadly (R1) |
| Minor 8 sync flush in `go` / `onHashRoute` | Added. It needs `routeRef` and a latest-ref, and the direct `setRoute` sites must be covered (minor 2) |
| Minor 9 `tech-` format | Fixed |
| Minor 10 slips | Fixed (the header, and the single `tv-open-take-xp-pending-write`) |
