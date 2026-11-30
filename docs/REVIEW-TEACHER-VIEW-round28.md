# Review round 28: SPEC-TEACHER-VIEW v28 (commit 54d5ea84)

**Reviewer:** independent. No spec or code was edited.

**How it was checked.**
- Read v28 cold: header, §0.2 (the v27 → v28 table), §0.5, all of §4.2 (the `streakDays` block, the dated logs, the week start and `stubSessions`, the kind table, `mergeSynced`), all of §4.2.1, §4.3's settings-union trigger row, §8. Then round 27.
- **Code = HEAD** (`src/` clean; 0.150.3, unchanged since 1c82cbd4).
- **Files read:**
  - ui/App.tsx: `routeFromHash` (:331–343); the `toolFrom` line (:1261); `gate` (:1316–1335) and `MiniLessonPlayer` `onFinish` (:3963–3976); `openGenerated` (:1351–1366, `slot.key`); `openTopic` (:1436); `startCheckTech` (:1868–1877); `openPathStep` / `practiceMissing` / `openTestOut` (:1949–2048); `leaveMeasured` (:2075–2090); `techResult` (:2275); `openRepWay` / `noteRepSession` / `repAction` / `runQueue` (:2328–2452); `stepHome` (:2488–2508); `noteGameStep` / `tierFor` / `notePathResult` (:2829–2915); the Licks route, Encore and the transcribe coach (:4763–4853); Improvise `onTake` (:4886–4896); Charts `onComp` (:4950–4953); Drills `onVoice` (:5070); Vocal `onProgress` (:5415–5417).
  - ui/LicksHead.tsx (`LicksHead` tabs :48, `LicksRoute` :65–73); ui/licksHub.ts (`LICKS_SECTIONS` :9, `licksSectionOf` :25–29); ui/practiceRoutes.ts (`ENGINE_HASH`, `engineArg` :24–37); engine/repLibrary.ts (`pieceKey` :27, the entry key :80); engine/repertoire.ts (`repLessonId` :333, `repResult` :364–379); engine/topicKit.ts `topicLesson` (:93–97); storage/progress.ts `resultFromSession` (item ids `${sessionId}:${q.id}`); ui/Vocal.tsx:1132 (the vocal lesson-id mapping, inline); engine/rotationSheet.ts (`ImprovTakeKind` :268, `improvTake` :283–290); engine/streak.ts (`WEEKLY_TARGETS` :70, `weekCovers` :73, `streakState` :92–93); ui/PracticeDiary.tsx (:295–311); engine/path.ts (`measuredSteps` :905–920, the instrument game list :1891); engine/pathBonus.ts.
- **Live DB, read-only (catalog and aggregates only):**
  - `toneturn_lesson_results` constraints: `session_id` CHECK is length 4–64 only; the `lesson_id` CHECK is the 20261220000000 pattern. No `course` column.
  - No `public` function's source mentions `session_id`, so no server reader parses a session id today.
  - Row families: 10 legacy `tech-<ts>`, 32 others; **0** `comp-*`, `improv:*`, `rep-*` or `tech-<course>-<ts>`.
  - `toneturn_profiles`: 3 rows; **0** carry `streakWeekly` or `streakWeeklyLog`. The triggers are `toneturn_profiles_touch` and `toneturn_profile_guard` (the union trigger is not built yet, as expected).
- **Other specs:** SPEC-BADGES v13.1 (P04, m2 `rowCourse`), SPEC-PROGRESS-MODEL v9 (0f350769: header :7, :809), SPEC-DAILY-ALLOCATION v14 (4c37cf53: :102, :711–712, :1187, :1316, Q28 :1351).

## Verdict: NOT CLEAN (two blockers, both one-line fixes)

**What holds.**
- **Round 27's R1 is fixed as written.** `endRun()` drops the `pendingStep` whose id is `run.stepId`, whatever its kind. `detachRun()` moves the step out of `pendingResult`. The `drills` game stars read `max(takes, run.tally.takes)`.
  - The id-based drop is safe against the next step. Every `openPathStep` / `practiceMissing` call site is on a route outside any run's `allowed` (`path`, `home`, the recap's `lesson`, `workoutrun`), so the old run has already ended before the new `pendingStep` is set.
  - The run-served path steps on HEAD are exactly the four v28 names:
    - `tech` and `practiceMissing`;
    - the `drills` game step (path.ts:1891);
    - the `licks:<c>:<n>` / `transcribe:<c>:<n>` measured steps (path.ts:912);
    - the tech-only checkpoint, whose `pendingStep` is nulled before `startCheckTech` (:1969), so its `stepId` drop is a harmless no-op.
  - No other path game kind opens a take screen: `bonus:*` transcribe is the Race, and `repertoire` nulls its step (:2003).
- **Round 27's R2 is fixed.**
  - **Chart guard.** `pieceKey({ kind: 'rep', course: rp.course, id: rp.id })` equals both chart addresses: `openRepWay`'s `engineArgNext` (:2349) and `repAction`'s band (`e.key`, built by repLibrary.ts:80 from the same course). `engineArg` decodes the URI component (practiceRoutes.ts:34).
  - **Topic guard.** `topicLesson` gives `id: 'topic'` and question ids `<topic>-<i>`. `resultFromSession` makes item ids `<sessionId>:<topic>-<i>`, and `openTopic`'s slot key is `topic:<topic>:<level>` (:1437), which `noteRepSession` can see through `slot`.
  - **Vocal guard.** Vocal ids are the Vocal.tsx:1132 mapping (see minor 6).
- **Round 27's R3 is fixed.** Two strict regexes are added: `comp-<course>-<ts>-<bpm>` (≤ 32 characters) and `improv:<course>:<kind>:<b36>` (≤ 52; `ImprovTakeKind` ≤ 8 characters).
  - Both fit the live 4–64 CHECK. They cannot match the old ids: the old improv id has three segments, and `rotation` etc. is not a course.
  - No server function or client reader parses `comp-` or `improv:` today. The only client `sessionId` prefix readers are `tech-` (resultMinutes.ts:20), `piece-` and `wk-` (practice.ts:257–258).
  - `rep-jazz-*` → `ear` matches `repResult`.
- **Round 27's minors 2, 3, 6, 7, 8 and 9 are fixed.** Minors 1, 4 and 5 are fixed in rule, with the gaps below (R2, minors 1 and 2).
- **The streak arithmetic is right.** `stubSessions(7, L)` = L for L ≥ 3 and 0 for L < 3. `stubSessions(1, L)` = 0 for L = 3–5 and 1 for L = 6. Both agree with DA v14 :1187 and check C.
- **No R-level conflict with BADGES v13.1, PM v9 or DA v14.** The relays are listed under minor 7.

---

## Blockers

### R1. A Vocal session opened from the Drills screen during a run credits or consumes the run's step

**Evidence.**
- **The Vocal screen opens during a run.** Drills has a Voice button: `onVoice={… go('vocal')}` (App.tsx:5070). `vocal` is in `TOOL_ROUTES` (§4.2.1 `allowed(run)`; the `toolFrom` line :1261 sets it from `drills`). So a path `tech`, `drills`-game or `practiceMissing` run **stays alive** while the learner sings a Vocal level.
- **The Vocal result reads the run's step.** Vocal's `onProgress` calls `notePathResult(p)` **without a step** (:5417). Per v28, that form "reads `pendingResult`". The run's step is still there: v28 moves it out only at `detachRun()` or `endRun()`. The function then does the following (:2890–2907):
  - it sets `pendingStep = null`;
  - for a **`drills` game step** (kind `game`), it runs `stepStars('game', r.firstTry, r.total)` on the **Vocal row** and `recordStep(step.id, stars)`. That is an unrelated result giving the step its stars, and the path counts any stars > 0 as done;
  - for a **`tech` step**, it consumes the step, and `ps0` can credit the workout block from the Vocal row (:2879–2884).
- **What happens after the detour.** The run resumes, and its own exit then gets `step = null` from `detachRun()`. So there is no closing sheet, no `notePathResult(p, step)` workout credit, and a `drills` game step keeps the Vocal-derived stars.
- **This contradicts v28's own invariant:** "every step a run serves has its only reader on the run's screen or in its own exit" (§4.2.1). The Vocal screen is a non-take reader on an allowed tool route.
- **Scope.** HEAD has the same path. §0.5 does not accept it: it covers only *non-take* kinds left pending. No fixture covers it. `tv-tool-detour-keeps-run` uses Improvise and the Metronome, which call no `notePathResult`.

**Fix (one line).** `notePathResult(p)` without `step` **skips a `pendingStep` whose id is `activeRun?.stepId`**. That step belongs to the live run, and only `detachRun()` hands it out. An equivalent fix is to keep the run-served step in `activeRun` (`run.step`) rather than in `pendingResult`.

Add the fixture `tv-vocal-detour-keeps-step`: a path `drills` game step, then Drills › Voice, a Vocal level at 6/6, Back, 4 takes, Done. The step's stars come from the takes, the closing sheet shows, and the Vocal row credits nothing.

### R2. The canonical client merge collapses `dailyMinutesLog`'s per-course entries

**Evidence.**
- **The per-course entries.** v28 seeds `dailyMinutesLog` **per course** (§4.2 :992): every course's first append writes its own `{ from: '0000-01-01', course, …, at: '0000-01-01T00:00:00Z' }`.
- **The client merge has no `course` in its key.** The rule is "same merge and append rule", and §4.2 :990 states it as: `mergeCloudSettings` "unions … `dailyMinutesLog` … **by `from`**, the later `at` winning. On an **equal `at`** the client keeps the existing (remote) entry".
- **Two courses' seeds therefore collide.** They share both `from` and `at`, so after a pull only one course's seed survives on the device. Two courses changed on the same day also keep only one entry.
- **The result.** The losing course's `minutesOn(course, d)` falls back to its preset default, which is **today's** value. That re-scores that course's past P04 days, which is exactly what round 27's minor 4 fixed. It can also differ between devices.
- **§4.3 has the right key.** The trigger row keys by "`from`, plus `course` for minutes" and sorts by `from`, then `course`. So the server keeps both entries, but the client copy that P04 reads does not.

**Fix.** In §4.2 :990 and :992, key `dailyMinutesLog` by **(`from`, `course`)** in `mergeCloudSettings` too, as §4.3's trigger does. Extend `tv-streak-log-merge` (or `tv-p04-minutes-dated`) with two courses' seeds and same-day changes on two devices.

---

## Minor notes

1. **The Licks "Ear steps" section is not covered by `onSection`.**
   - **Why both listeners fire.** `LICKS_SECTIONS` has a fourth section, `transcribe` (licksHub.ts:9). Its tab is a `location.replace('#/licks/transcribe')` (LicksHead.tsx:48), which routes to `transcribe-coach`. So one `hashchange` reaches both `onHashRoute` (the paired `licks` → `transcribe-coach` move) and `LicksRoute`'s own listener, which is still mounted during that event.
   - **The gap.** v28's `onSection(prev, next)` defines library ↔ Mine and Challenges, but not `transcribe`.
   - **Fix.** State that `onSection` ignores a switch to or from `transcribe`, because the route rule's paired move handles it. That avoids a second tally write or label change.
2. **UI-ref ownership when the owner run does not exist yet.**
   - **Where it happens.** Some sites set the ref *before* `go(…)`, and the run is the default run that `onRoute` creates afterwards:
     - `stepHome`'s lick page sets `lickOpen` (:2502), then `go('licks')`;
     - `repAction`'s transcribe sets `transcribePiece` (:2449), then `go('transcribe-coach')`.
   - **The effect.** At set time there is no run whose `startedAt` it could carry. As written, the ref is never "owned by the ending run" and is never cleared. That is round 26's stale-ref case again: a later free Licks or coach open shows the old lick or piece.
   - **Fix.** State that an unowned ref is adopted by the next run that `onRoute` creates, or that these sites call `startRun` themselves before setting the ref.
3. **The explicit `target: 7` against HEAD's diary and DA.**
   - **The diary.** PracticeDiary's Daily chip is `!weeklyTarget` and writes `onWeekly(0)` → `undefined` (App.tsx:4728). The "d of n this week" line shows for `weeklyTarget > 0` (:308–311). With a live `streakWeekly = 7`, no chip is selected and the diary shows "d of 7".
   - **DA v14.** Its Q28 (:1351) and its v11 row (:102) still say "daily **unset**".
   - **Fix.** State the live mapping: the Daily chip writes 7; readers treat unset, 0 and 7 as daily; the chips show 7 as Daily. Relay Q28 to DA.
   - **No conflict in the data.** There are 0 live `streakWeekly` / `streakWeeklyLog` values, and `streakState`'s `< 7` test already treats 7 as daily.
4. **Global `dailyMinutes` writers and course fallbacks.**
   - **The case.** `setDated` stamps the active course for a global writer (Settings ±). Take a course with no `pace[course].minutes` and no log entry. Its `minutesOn` falls back to the live `dailyMinutes`, so changing the global value while another course is active re-scores that course's past days.
   - **Why it is minor.** DA v14 :711 migrates every course into `pace[course]`, so the fallback is rare.
   - **Fix.** Name the fallback as an accepted edge, or have a global writer seed every course that has no entry.
5. **Inputs to the new ids.**
   - **The course.** `s.activeCourse` can hold the legacy `exam` (courses.ts:13) or `jazz`. Normalize it (`exam` / `jazz` → `ear`) before `comp-<course>` / `improv:<course>`. Otherwise the strict regex makes the row course-less.
   - **The bpm.** `\d{1,3}` assumes an integer: `setBpm(d.next.bpm)` (Charts.tsx:830) and a chart's own `bpm` are not rounded by type. Say `Math.round(bpm)`.
   - **The improv id.** It is also the rating event id and the item id (`improvTake` builds it in the engine without a course), so `improvTake` gains a course parameter. State it.
6. **The vocal-way guard needs a shared helper.** "The level's vocal id (Vocal.tsx:1132)" is an inline expression in `VocalScreen`. Name a `vocalLessonId(level)` export that both sides use, so the guard cannot drift from the writer.
7. **Pins and relays.**
   - **PM v9.** The header still says "Aligned with SPEC-PROGRESS-MODEL **v8** (58ef7831)", although PM v9 (0f350769) exists. PM v9 still pins TV v23 and names the retired `flushTally` / `writeTally` (PM :7, :809).
   - **Fix.** Refresh §8's PM row: v9 can point to `endRun` / `detachRun`. There is no content conflict.
8. **The gate fixtures' reload case is vacuous.** After a reload the overlay's `then` closure is gone, so nothing can run late. The live case is **Back while the overlay is open**: `mini` stays set across the route change, and `onFinish` then runs `then` (:3969–3974). `tv-gate-dismissed-*` can drop the reload variant or keep it as a smoke test.

---

## Round 27 checklist

| Round 27 item | Status in v28 |
|---|---|
| R1 run-served steps outlive the run | **Fixed** for `endRun` / `detachRun`; a live run's step is still readable by a Vocal tool detour (R1 here) |
| R2 `repOpen` guards | **Fixed** (chart key, topic slot key / item ids, vocal id; helper name, minor 6) |
| R3 course of `chart-comp` / `improv-*` | **Fixed** (strict ids within the CHECK; input normalization, minor 5) |
| Minor 1 section hook | **Fixed** for library / Mine / Challenges; `transcribe` section unaddressed (minor 1) |
| Minor 2 gate fixtures | **Fixed** (the reload variant is vacuous, minor 8) |
| Minor 3 stub in both modes, explicit 7 | **Fixed**; diary / DA mapping (minor 3) |
| Minor 4 per-course seed | **Rule added, but the client merge key collapses it** (R2 here) |
| Minor 5 UI-ref clears | **Fixed in rule**; unowned refs set before a default run (minor 2) |
| Minor 6 field count | **Fixed** (ten, `stepId` named) |
| Minor 7 `notePathResult(p, step?)` | **Fixed** |
| Minor 8 `repertoire-*` course | **Fixed** (stated) |
| Minor 9 relays | **Fixed** (DA and BADGES rows) |

## Consistency

- **SPEC-BADGES v13.1.**
  - `rowCourse` from synced fields only now holds for every family: `rep-<course>-…` (jazz → ear), `comp-<course>-…`, `improv:<course>:…`, `tech-<course>-…`, and the test ids. Legacy course-less rows count for no course.
  - P04's per-course split and the 0.8 factor are relayed in §8. BADGES still carries a global `minutesOn(d)`; it is a relay, not a conflict.
- **SPEC-DAILY-ALLOCATION v14.**
  - `stubSessions` matches :1187 and check C (the 6-day stub gives 3 / 3 / 4 / 5 / 6; the 1-day stub gives 0).
  - The per-course `pace` and `setDated` rows agree.
  - Only Q28's "daily unset" wording differs (minor 3).
- **SPEC-PROGRESS-MODEL v9.** Pointers only. No reader of the run model, the session ids or the streak logs; a stale pin only (minor 7).

## To be clean

1. **R1:** `notePathResult` without a step ignores the live run's step (`pendingStep.id === activeRun?.stepId`), plus a Vocal-detour fixture.
2. **R2:** key `dailyMinutesLog` by (`from`, `course`) in the client merge, as the trigger does.

The minor notes can ride along.

**Verdict: NOT CLEAN.**
