# Review round 27: SPEC-TEACHER-VIEW v27 (commit 4af79231)

**Reviewer:** independent. No spec or code was edited.

**How it was checked.**
- Read v27 cold: header, §0.2, §0.5, all of §4.2 (the `streakDays` block, the dated logs, the week start and `stubSessions`, the kind table, the ledger-kind table, R3a, the result writers), all of §4.2.1, §8. Then round 26.
- **Code = HEAD** (`src/` as of 1c82cbd4, 0.150.3).
- **Files read:**
  - ui/App.tsx: `go` / `openRep` / `backToRep` (:1253–1283); `gate` (:1316–1335) and the mini-lesson overlay (:3963–3976); `openTopic` (:1436); `openAssignItem` (:1489); `startCheckTech` (:1868); `openPathStep` / `practiceMissing` / `openTestOut` (:1950–2050); `leaveMeasured` (:2075–2089); `techResult` (:2268–2276); `openRepWay` / `noteRepSession` / `repAction` / `runQueue` (:2328–2452); `stepHome` (:2490–2507); `drillQueueDone` (:2548–2683); `realDrillsDone` / `tasteDrillsDone` (:2754–2780); `noteGameStep` / `tierFor` / `notePathResult` (:2829–2915); `openBlock`'s game branch (:3664–3679); Licks / Encore / transcribe-coach (:4763–4853); Improvise `onTake` (:4886–4896); Charts `onImprov` (:4932–4977); Drills `onFullPractice` / `onBack` / `onTestDone` (:5014–5081).
  - ui/LicksHead.tsx `LicksRoute` (:65–73) and the section tabs (:48); ui/practiceRoutes.ts `engineArg` (:34); engine/repLibrary.ts `pieceKey` (:27); engine/repertoire.ts `repLessonId` / `repResult` (:333, :364–379); engine/topicKit.ts `topicLesson` (:93–97); ui/Vocal.tsx:1132 (vocal lesson ids); engine/rotationSheet.ts:287–289 (improv ids); engine/path.ts `stepStars` (:1979); engine/ladderFacts.ts `workoutCreditsStep` (:131); engine/streak.ts (`weekCovers`, `streakState`).
- **Live DB, read-only (catalog and aggregates only):**
  - `toneturn_lesson_results` columns: no `course` column. `session_id` CHECK is length 4–64 only; the `lesson_id` CHECK is unchanged from round 26.
  - Row families: 10 legacy `tech-<ts>` rows, 32 others; **0** `rep-*`, `chart-comp`, `improv-*` or `tech-<course>-<ts>` rows.
- **Other specs:** SPEC-BADGES v13.1 (89afd4d0) :436–451 (`resultDays`, `firstRow`, `rowCourse`), m2 (:205: "never the local field"); SPEC-DAILY-ALLOCATION v14 working copy (:695, :1170, :1299 check C); SPEC-PROGRESS-MODEL v8 (pins TV v20).

## Verdict: NOT CLEAN (three blockers, all small fixes)

**What holds.**
- **Round 26's R1 is fixed.** `repertoire-melody` / `-voicings` / `-comping` sit in the `technique` row, are listed in `tv-kind-parity-sql` as `technique`, and are booked as technique with `durationMs` = laps + tail. R3a is limited to `repResult(…, true)`. The invariant `minuteArea(ledger bucket) === resultKind(row)` holds. `runQueue` (:2406–2413) and `techResult` (:2268–2276) match.
- **Round 26's R2 is fixed for the steps it names.** Only `endRun()` drops; `detachRun()` returns `{ run, step }`; `drillQueueDone(run, step, …)` → `notePathResult(p, step)`. The closing sheet, the `drills` game step's stars (:2615–2620) and the workout credit (`ps0` → `workoutCreditsStep`, :2873–2879) all read the passed step. `stepId` exists and is set by `openPathStep`'s tech / measured / `drills` game branches and by `practiceMissing`. `startCheckTech` needs no `stepId`, because the checkpoint's credit rides on `checkTech`.
- **The own-exit list is complete against HEAD.** Every exit that writes a tally on HEAD is listed: `leaveMeasured` (:2079), `drillQueueDone` (:2571, :2598), `realDrillsDone` / `tasteDrillsDone` (:2760, :2778), Encore `onBack` ×2 (:4776, :4833), Drills `onBack` (:5055), `onTestDone` (:5078), Songs `onBack` (:5146) and `onFullPractice`. Non-own exits, such as `onWhere` (:5013) and the transcribe-coach piece Back (:4852), go through the route rule.
- **The repertoire `technique` labels pass the live CHECK.**
- **`stubSessions` matches the weekly-target streak for n = 1…6 and L = 1…6** (detail under minor 3).
  - There are no rounding ties: 7 never divides (7 − n)·L for L ≤ 6.
  - The need never exceeds min(L, n).
  - It reproduces DA v14's L = 6 row: n 3/4/5/6/7 → 3/3/4/5/6.
- **Round 26's minors 2, 3, 5, 7, 8, 9 and 11 are fixed** (checklist below).

---

## Blockers

### R1. A step served by a run can outlive the run in `pendingResult`, and `notePathResult` then gives it stars from an unrelated lesson. This affects licks and transcription steps on every abandon, and any step that an own exit does not consume.

**Evidence.**
- **The step stays pending.**
  - `openPathStep` sets `pendingStep = { id: step.id, kind: step.kind, … }` for every step kind (:1953). For a licks or transcription step, that is `kind: 'game'`, with an id such as `licks:keys:3` (the `whereOfStep` ids, :4813).
  - v27's `endRun()` drops only "a `pendingStep` of kind `tech` or the path `drills` game step whose id is `run.stepId`" (§4.2.1). A licks or transcription step is neither, so after licks step → Home its `pendingStep` stays in `pendingResult`, while its `measuredStep` ends with the run.
- **A later lesson credits it.** The next lesson that is not a path step (a Practice-tab Ear quiz, a repertoire topic way, the workout's lesson block) or a vocal result calls `notePathResult(p)` (:4294, :5417). It reads `ps = pendingStep.current`: kind `game`, not `tech`, not `testOut`. So it runs `stepStars('game', r.firstTry, r.total)` (path.ts:1979) and `recordStep(…, 'licks:keys:3', stars)` (:2899).
  - A 6/6 Ear quiz gives the licks step 3 stars.
  - The path counts any stars > 0 as done.
  - `noteGameStep` cannot consume the step first, because it matches only `:<game>` suffixes (:2831).
- **§0.5 does not cover this.** Its justification for leaving steps pending ("keeps resume through Home's continue card") does not apply: §0.5 itself says a licks or transcription step "is reopened from its **path node**, not from the continue card".
- **The same hole on own exits.** "`detachRun()` drops nothing: it hands the step to the own exit" does not say that the step leaves `pendingResult`. Three exits leave it there:
  - Drills `onBack` on a path `drills` game step calls `drillQueueDone(run, step, 0, 0)`. The stars need `takes > 0` from the parameter (:2615), so nothing is recorded and nothing is cleared.
  - `leaveMeasured(…, null)` (:4815) clears `pendingStep` only when stars > 0 (:2081).
  - `onFullPractice` discards the step.

  In all three, the `pendingStep` survives, and a later lesson credits it as above. For a tech step, `workoutCreditsStep` can also credit the workout block.
- **HEAD has the same behaviour**, but v26–v27 deliberately drop the path `drills` game step for exactly this reason. The licks and transcription steps (game kind, run-served, now `stepId`-tagged) were missed.

**Fix (two lines).**
- `endRun()` drops **the `pendingStep` whose id is `run.stepId`, whatever its kind**. Every step a run serves (tech; `drills`, `licks` or `transcribe` game; checkpoint) has its only legitimate reader on the run's screen or in the own exit.
- `detachRun()` **moves** that step out of `pendingResult` (it returns it and clears `pendingRef.pendingStep`). The exit then either consumes it or discards it.
- The `drills` game step's stars read `max(takes, run.tally.takes)` / `max(clean, run.tally.clean)`, as `techResult` does (:2269–2270), so Back after 4 takes records them.
- Fixtures:
  - `tv-stale-licks-step-no-lesson-credit`: licks step → Home → Practice-tab quiz at 6/6. The licks step has no stars.
  - `tv-drills-game-back-stars`: path `drills` game step, 4 takes, then Drills Back. Stars are recorded, and nothing is left pending.

### R2. Both stale-`repOpen` guards are wrong against the code: the topic guard rejects every real topic or vocal way, and `pieceKey(rp)` never equals the chart address.

**Evidence.**
- **The topic guard.** "`noteRepSession` scores `repOpen` (session) only if the result's lesson id is the way's topic" (§4.2.1, §0.2 minor 1).
  - Every topic lesson has lesson id **`'topic'`**: `topicLesson` returns `{ id: 'topic', … }` (topicKit.ts:96), and `resultFromSession` copies `s.lesson.id` (progress.ts:842). So `r.lessonId === way.topic` is never true. Every legitimate topic way of a repertoire piece stops being scored, which loses the owner's measured piece progress.
  - The **vocal way** is also a `session` `repOpen` (:2357). Its results carry `vocal-<…>` lesson ids (Vocal.tsx:1132), so it has no topic to match and is rejected too.
  - `repOpen` holds `{ course, id, after, kind, at }` (:2353, :2357). It holds no way, so the guard has nothing to compare against: an item can have several ways.
- **The chart guard.** "Charts' `onImprov` scores only if `engineArg(location.hash) === pieceKey(rp)`."
  - `pieceKey(r)` is `r.kind === 'rep' ? 'rep:<course>:<id>' : '<kind>:<id>'` (repLibrary.ts:27).
  - `rp.kind` is the `repOpen` kind `'chart'`, and `'chart'` is also a valid `PieceKind` (repLibrary.ts:32). So `pieceKey(rp)` type-checks and returns `chart:<id>`.
  - The address is `repertoire/chart/rep:<course>:<id>` (set via `engineArgNext = pieceKey({ kind: 'rep', course, id })`, :2349; and `= e.key`, :2386).
  - As written, therefore, **no repertoire chart take is ever scored**.

**Fix.**
- Store the way in `repOpen`: `way: { k: 'topic', topic, level } | { k: 'vocal', level }` for `session`.
- `noteRepSession` scores only if:
  - **topic:** `r.lessonId === 'topic'` and the result's items come from that topic (item ids are `<sessionId>:<topic>-<i>`, progress.ts:830ff and topicKit.ts:95). The alternative is to compare the lesson slot key `topic:<topic>:<level>` (:1437).
  - **vocal:** `r.lessonId` is the way level's vocal id (Vocal.tsx:1132 mapping).
- Charts: `engineArg(location.hash) === pieceKey({ kind: 'rep', course: rp.course, id: rp.id })`.
- Fixtures `tv-rep-topic-session-scores` and `tv-rep-chart-score` already exist. Name them as the positive counterparts of the two stale fixtures, and add `tv-rep-vocal-session-scores`.

### R3. `rowCourse` "from their origin" for `chart-comp` and `improv-*` cannot be built from synced data, and it contradicts BADGES' rule that a row's course never comes from the local field.

**Evidence.**
- `toneturn_lesson_results` has **no `course` column** (live catalog). BADGES v13.1 :443 and m2 (:205) therefore derive a row's course by `rowCourse(r)` from synced fields only, "never the local field". `resultDays` is `'rebuilt'` from every server row (BADGES :439).
- **`chart-comp`** rows have lesson `chart-comp` and session `comp-<ts>-<bpm>` (App.tsx:4952). A chart has no course. The row's `course` is the local `s.activeCourse`.
- **`improv-<kind>`** rows have session `improv:<kind>:<b36>` (rotationSheet.ts:287–289; App.tsx:4894). The course is again only the local field.
- So "the chart's course / the improv run's course" (§4.2, §8) exists only on the writing device. After `rebuildProgress`, any other device gets `null` for these rows. P04's per-course `c[course].ms` then differs between devices, which breaks BADGES' every-device rule.
- `rep-<course>-<id>` *is* derivable, with one caveat: `rep-jazz-*` must map to `ear`, as `repResult` does (repertoire.ts:378). `jazz` is not a `CourseId`.

**Fix (pick one, a few words).**
- **(a)** Put the course in the session id: `comp-<course>-<ts>-<bpm>`, and `improv:<course>:<kind>:<b36>` or similar, within the 64-character CHECK. `rowCourse` then parses it with a strict regex, like `techOf`.
- **(b)** State that `chart-comp` and `improv-*` rows are course-less, like the legacy `tech-<ts>` rows, and count for no course-scoped badge, P04 included.

Either way: `rep-jazz-*` → `ear`. Live rows affected: 0 in each family.

---

## Minor notes

1. **The section-switch hook is unnamed.**
   - **Where the switch is seen.** The library ↔ Mine switch is a `location.replace` (LicksHead.tsx:48), and only `LicksRoute`'s own listener sees it (:67–70). `onHashRoute` sets the same route `licks`, and `onRoute(licks, licks)` is idempotent. The spec has to say what detects the switch: for example, `routeRef` holds `licks/<section>`, or `LicksRoute` gains an `onSection(prev, next)` callback that App routes into `onRoute`.
   - **The Challenges section.** Challenges is a third section (no takes). State that a switch to or from it keeps the current label.
   - **A measured licks step.** The switch unmounts `LickTrainerScreen` without `leaveMeasured`. State that a licks step's `measuredStep` stays with the run, so that a later Encore `onBack` detaches and ends it. Per R1, it also drops the step.
2. **"A gate that closes without starting" has no UI path on HEAD.** `MiniLessonPlayer` has only `onFinish`, which always runs `then()` (:3969–3974), and the opener's Start and Skip both continue. The `then` can still run late, after an OS Back during the overlay, and start the step from another route. The fixtures `tv-gate-dismissed-ends-run` and `tv-gate-dismissed-no-pending-step` should therefore test the reload / Back-during-overlay case, or `then` should check that the route is still the opener's.
3. **`stubSessions` in daily mode and at a need of 0.**
   - **Daily mode.** HEAD's `streakState` calls `weekCovers` only for `0 < target < 7` (streak.ts:83, :133). Daily mode (n = 7) walks day by day, so a 1–2-day stub needs L days there, while `stubSessions(7, 1)` = 0. DA v14 check C ("1-day stub: 0 … 0 freezes" at n = 7) assumes the streak exempts it.
   - **A need of 0.** `stubSessions(1, 3)` = 0 for L ≥ 3, and HEAD's `target && weekCovers(…)` treats 0 as "daily".
   - **Fix.** State that a stub week's missed days are judged by `stubSessions(n, L)` in **both** modes: a need of 0 makes every stub day a rest day, never the daily sentinel. Add n = 7 and n = 1 rows to `tv-week-start-stub-week`.
   - **Garbled text.** §4.2 reads "…this one function **and which** brings no free-freeze refill".
4. **The per-course minutes seed.** "Same seeding" for `dailyMinutesLog` writes one `'0000-01-01'` entry at the first append. A course whose first entry comes later then has no seed, so its earlier days fall back to "the course's preset default", **today's** `pace[course].minutes`. That re-scores that course's past P04 days, contrary to "never re-scores past days". Seed per `(course)`: a course's first append also writes its own `'0000-01-01'` entry with the previous value.
5. **The order of the UI-ref clears.** `endRun()` now clears `lickOpen`, `lickReview` and `transcribePiece`, but `openAssignItem` (:1493), `stepHome` (:2502), `openBlock` (:3673) and `repAction` (:2449) set them **before** `go(…)`. If a run is live and the target is outside `allowed`, `onRoute` → `endRun()` wipes the value just set. State that starts call `endRun()` before setting them, or that `onRoute` ends the run before the setter runs.
6. **The field count.** "The ten fields" still lists nine (57 + 41 + 27 + 24 + 22 + 11 + 10 + 7 + 6 = 205). The new tenth is `stepId` (0 references on HEAD). Name it, or say nine.
7. **`notePathResult(p, step?)` signature.** Lesson and Vocal `onProgress` (:4294, :5417) still call it without a step. State that the parameter is optional, that without it the function reads `pendingResult`, and that with it both reads (`ps0` for the workout credit and `ps` for the stars) use the passed step.
8. **A `repertoire-*` row's course** is `techOf(session)`, the active course at the exit. A piece opened in another course (`openRepWay`'s `inCourse`) therefore books under the active course. This is acceptable for P04, but state it.
9. **Relays.**
   - DA v14 :1170 cites "TV v26 §4.2's stub rule (`6bfc8230`)" and still asks TV to name `stubSessions`. v27 now defines it, so DA v14 can cite v27 and close the ask.
   - §8's BADGES row should add R3's `rowCourse` outcome.

---

## Round 26 checklist

| Round 26 item | Status in v27 |
|---|---|
| R1 `repertoire-*` kind | **Fixed** |
| R2 `detachRun` drops the step | **Fixed** for tech and `drills` game steps; licks / transcription steps and unconsumed steps stay pending (R1 here) |
| Minor 1 stale `repOpen` guards | **Added, but both wrong against the code** (R2 here) |
| Minor 2 UI refs | **Fixed**; setter order (minor 5) |
| Minor 3 gate and `pendingStep` | **Fixed** (no UI dismiss on HEAD, minor 2) |
| Minor 4 Encore label | **Fixed in rule**; the detecting hook is unnamed (minor 1) |
| Minor 5 parity `licks` / `transcribe` | **Fixed** |
| Minor 6 P04 `rowCourse` / `minutesOn` | `rep-*` derivable (jazz → ear); `chart-comp` / `improv-*` not derivable (R3); `minutesOn` default stated, per-course seed missing (minor 4) |
| Minor 7 client tie-break | **Fixed** |
| Minor 8 §0.2 slips | **Fixed** |
| Minor 9 duplicate fixtures | **Fixed** (no duplicates in §4.2.1's list) |
| Minor 10 field count | **Not fixed** ("ten", nine listed; minor 6) |
| Minor 11 PM pin | **Fixed** (relay) |

## Consistency

- **SPEC-BADGES v13.1.** `resultDays`, `firstRow` and the legacy `tech-<ts>` exclusion agree. Live: 10 legacy rows, as BADGES states. The `rowCourse` extension conflicts with m2 for `chart-comp` and `improv-*` (R3). P04 per course with the 0.8 factor is relayed.
- **SPEC-DAILY-ALLOCATION v13 / v14 draft.**
  - `stubSessions` matches DA's L = 6 numbers.
  - DA's 1-day / n = 7 claim needs minor 3's both-modes rule.
  - The pace → target map (3× → 5, 1× → 3) is consistent with n = the streak target.
- **SPEC-PROGRESS-MODEL v8 (v9 in progress).** Pointers only (pins TV v20). No conflict with v27's run model, kind table or stub rule.

## To be clean

1. **R1:** `endRun()` drops the run's step whatever its kind; `detachRun()` moves it out of `pendingResult`; the `drills` game stars read the run tally.
2. **R2:** store the way in `repOpen` and guard by topic (lesson `topic` + item ids or slot key) or by vocal id; build the chart key as `pieceKey({ kind: 'rep', course, id })`.
3. **R3:** encode the course in `chart-comp` / `improv` session ids, or declare them course-less; map `rep-jazz-*` → `ear`.

The minor notes can ride along.

**Verdict: NOT CLEAN.**
