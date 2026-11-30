# Review round 29: SPEC-TEACHER-VIEW v29 (commit d900b112)

**Reviewer:** independent. No spec or code was edited.

**How it was checked.**
- **What I read.** I read v29 cold:
  - the header, §0.2 (the v28 → v29 table) and §0.5;
  - all of §4.2: the `streakDays` block, the dated logs, `setDated`, the seeds, the merge, `rowCourse`, the week start and `stubSessions`;
  - all of §4.2.1;
  - §4.3's settings-union trigger row, and §8.

  Then I read round 28 and checked each of its items.
- **Code = HEAD.** `src/` is clean (0.150.3); the commits after it are docs only.
- **Files read:**
  - ui/App.tsx:
    - the settings pull effect, with the purchases union (:727–749);
    - the `toolFrom` line (:1261); `gate` (:1316–1335);
    - `openAssignItem` (:1489–1495);
    - `openPathStep` / `practiceMissing` / `openTestOut` (:1949–2049);
    - `leaveMeasured` (:2075–2089); the repertoire transcribe branch of `repAction` (:2436–2450); `stepHome` (:2484–2509);
    - `drillQueueDone` (:2548–2660);
    - `noteGameStep` / `tierFor` / `notePathResult` (:2829–2915);
    - `workoutNext` / `runCurrent` (:3415–3482); `openBlock`'s game branch (:3664–3679);
    - **`noteWorkoutResult` (:3690–3707)**; `stepOpenNow` (:3795–3800);
    - `MiniLessonPlayer` `onFinish` (:3963–3976); Lesson `onProgress` (:4292–4294);
    - the diary props (:4727–4728); Drills `onFullPractice` / `onVoice` (:5014–5070); Vocal `onProgress` (:5415–5417).
  - engine/workout2.ts (`addSession` :1035–1043, `nextBlock`);
  - engine/ladderFacts.ts (`workoutCreditsStep` :131–137);
  - engine/streak.ts (`WEEKLY_TARGETS` :70, `weekCovers` :73, `streakState` :92–93);
  - ui/PracticeDiary.tsx (:295–311);
  - ui/LicksHead.tsx (tabs :48, `LicksRoute` :65–73) and ui/licksHub.ts;
  - ui/TranscribeCoach.tsx:120 (the coach shows the hub tabs only when `!pathLevel`);
  - engine/rotationSheet.ts (`improvTake` :283–290 and its 5 call sites in HarrisWay, ImprovStudio ×3 and ScaleRotation);
  - engine/courses.ts (`CourseId`);
  - storage/progress.ts (`mergeCloudSettings` :549–557);
  - cloud/cloud.ts (`pushSettings` is an `upsert`);
  - storage/freshStart.ts (`KEEP_SETTINGS`).
- **Live DB, read-only (catalog and aggregates only):**
  - `toneturn_profiles`: 3 rows. **0** carry `streakWeekly`, `streakWeeklyLog`, `dailyMinutesLog`, `weekStartLog`, `pace` or `weekStart`; 1 carries `dailyMinutes`; all 3 carry `purchases`.
  - `settings` is `jsonb NOT NULL DEFAULT '{}'`.
  - The triggers are `toneturn_profile_guard` (photo and nickname only, never `settings`) and `toneturn_profiles_touch`. The union trigger is not built yet, as expected. An upsert's conflict path fires `BEFORE UPDATE` triggers, so the planned trigger sees every client push.
  - No `public` function's source mentions `streakWeekly`, `dailyMinutes`, `weekStart` or `settings`, so no server reader of the target or the logs exists today.
- **Other specs:**
  - SPEC-BADGES v13.1 (89afd4d0);
  - SPEC-PROGRESS-MODEL v9 (0f350769);
  - SPEC-DAILY-ALLOCATION v14 (4c37cf53, committed), and the uncommitted v15 draft in the working tree (header, Q28 :1348, the S2 row :115).

## Verdict: NOT CLEAN (one blocker, with a one-line fix)

**What holds.**
- **Round 28's R1 is fixed as written for the path step.** A step-less `notePathResult` skips the `pendingStep` whose id is `activeRun?.stepId`. Only `detachRun()` hands that step out, so a Vocal level sung on a Drills › Voice detour can no longer give stars to, or consume, a `drills` game, tech, licks or transcription step.
  - The skip compares ids only, which is safe. Every `openPathStep` / `practiceMissing` site is on a route outside any run's `allowed` set, so no other step can carry the live run's id.
  - Lesson `onProgress` (:4294) cannot run during a run, because `lesson` is never in `allowed`. The gate's mini-lesson is an overlay and writes no result. The only step-less callers on HEAD are Lesson (:4294) and Vocal (:5417); the third caller (:2609) is the tech exit, which passes its step in v29.
- **Round 28's R2 is fixed.**
  - `mergeCloudSettings` keys `dailyMinutesLog` by (`from`, `course`), as §4.3's trigger does.
  - Both sides keep the existing entry on an equal `at` (the client keeps the remote one, the server keeps `OLD`). So two courses' seeds, which share `from` and `at`, both survive, and the copy is the same everywhere.
  - `tv-p04-minutes-dated` now covers two courses' seeds and same-day changes on two devices.
- **The new v29 rules match HEAD.**
  - **Section switches.** LicksRoute's listener is registered after `onHashRoute`. So on a Library / Mine → Ear-steps tab click, both listeners see the same `hashchange`, and ignoring `transcribe` in `onSection` removes the double write. In the other direction (coach → Library / Mine), LicksRoute is not mounted yet, so only the paired move fires.
  - **UI-ref adoption.** It closes round 28's minor 2 for `stepHome`'s `lickOpen` (reached from the lesson recap's `stepOpenNow`) and `repAction`'s `transcribePiece`. In both cases `go()` reaches a take screen at once, so the adopting default run is always the next run.
  - **The daily target 7.** It is safe against HEAD's `streakState`: its `< 7` test makes 7 daily. The diary mapping (the chip writes 7; unset, 0 and 7 read as daily; the "d of n" line hides) is stated. There are 0 live values to migrate, and no server reader.
- **The arithmetic is right.**
  - `stubSessions` as in round 28.
  - The id lengths: `comp-guitar-<13 digits>-120` is at most 32 characters; `improv:guitar:<24>:<13>` is exactly 52. Both are under the 64-character CHECK, and the regex course set equals `CourseId`.
- **No R-level conflict with BADGES v13.1, PM v9 or DA v14 / v15-draft.** The open relays are listed under minor note 6.

---

## Blockers

### R1. A Vocal detour still credits the workout from the Vocal row, and v29's own exit then credits it a second time

**Evidence.**
- **What the skip leaves out.** The v29 skip makes the step-less `notePathResult` ignore the run's step for **both** reads, so `ps0` is null. But the next line still runs on HEAD (:2882):

  ```ts
  if (lastR && (!ps0 || lastR.sessionId !== ps0.after)) noteWorkoutResult(p, done0);
  ```

  With `ps0` null, the condition is true, so `noteWorkoutResult(p, null)` runs **on the Vocal row**.
- **How the run is reached.** A workout path block goes through `runCurrent`. That sets `workoutPending.current = { t0 }` (:3481), then `nx.open()` → `openPathStep(…)` (:3452) for a `tech` or `drills` game step. `openPathStep` never clears `workoutPending`; only `practiceMissing` does (:2036). Drills › Voice keeps the run alive, since `vocal` is a tool route.
- **What `noteWorkoutResult(p, null)` does with the Vocal row** (:3690–3706):
  - it clears `workoutPending`;
  - it calls `addSession(r, activeSince(t0), vocal.total, vocal.firstTry, undefined)`. That books the block's whole active time since it opened, plus the Vocal row's items and score, with **no step id**. If the block's time is used up, `addSession` moves the run on to the next block (workout2.ts:1042).
- **What the exit does afterwards.** The run resumes, and its own exit calls **`notePathResult(p, step)`** (v29 §4.2.1, "the workout credit"). That is `noteWorkoutResult(p, done0)` again:
  - `workoutPending` is now null, so the exit takes the "from the road" branch;
  - if the current block (possibly the *next* one) has a `path` target, or an `area` target matching the step's domain, it books a **second** session of `lastR.total × 30 s` with the step id;
  - otherwise it returns, and the step id never reaches `r.steps`. Then `nextForBlock(b, pathView, new Set(r.steps))` can offer the **same step again** in the workout.
- **Why it is new in v29.** On HEAD and in v28, the detour consumed the step, so the exit had nothing left to credit: one wrong-source credit. v29 keeps the step for the exit, but leaves the Vocal row's workout credit in place, so the result is **two credits, one of them from an unrelated row**.
- **It contradicts v29's own fixture.** `tv-vocal-detour-keeps-step` says "the Vocal row credits nothing". That holds only when no workout is live.
- **Scope.** This is the owner's own daily workout: block time and step bookkeeping. §0.5 does not accept it, and no fixture covers it.

**Fix (one line).** While `activeRun` is set, a step-less `notePathResult(p)` makes **no workout credit**: it skips `noteWorkoutResult` as well as the step reads. The run's own exit owns both credits.

Extend `tv-vocal-detour-keeps-step` with a workout variant:
1. Today › a path block opens a `tech` step;
2. Drills › Voice › a Vocal level;
3. Back, 3 takes, Done.

Expected: one `addSession` for the block, carrying the step id, and the step is not offered again.

---

## Minor notes

1. **§4.2's server sentence still omits `course`.** §4.2 :1005 says the trigger unions the three logs "by `from`, `purchases` by `id`". Only the client half gained "`dailyMinutesLog` by (`from`, `course`)". §4.3's trigger row is right. Since §4.2 is the canonical home, add "plus `course` for minutes" to the server sentence too.

2. **The purchases-union citation.**
   - The spec cites progress.ts:739–740, but that is `scheduleReview`.
   - The purchases union lives in App.tsx's pull effect (:738–740), and it keeps the **local** copy first. `mergeCloudSettings` itself unions nothing: it receives `purchases` as an argument.
   - Fix: cite App.tsx:738–740, and state that the log union is new code, either inside `mergeCloudSettings` or beside the purchases union. Its equal-`at` rule is "keep remote", unlike the purchases dedupe. That difference is moot for purchases, whose copies are identical.

3. **The paired Licks move's new label.** §4.2.1 says the `licks` ↔ `transcribe-coach` move "updates `origin` and `label`", but not to what.
   - The coach's tabs can go straight to **Mine** (`#/licks/mine`), and LicksRoute mounts after that event and fires no `onSection`.
   - So state that the paired move labels by `licksSectionOf(location.hash)`, using the default-run rule (`mine` → `encore`).

4. **Workout credit on HEAD's measured exits.** HEAD's `leaveMeasured` never calls `notePathResult`, so a licks or transcription step opened from a workout block gives the block no credit, and the exit goes to `path`, not `workoutrun`. That is HEAD behaviour, and outside R1. Name it (an accepted edge, or have the measured exits call `notePathResult(p, step)`) so the "every own exit" list stays honest.

5. **Stale non-run steps on a detour (accepted, worth a line).** Take a lesson or vocal step left pending (§0.5), then a free Drills run, then Drills › Voice, then a Vocal level. The stale step is still credited from the Vocal row, because the skip covers only the run's own step. §0.5 accepts "until its reader notes a result", so this is not a blocker.
   - With R1's fix ("no step or workout reads while `activeRun` is set"), this case closes for free.
   - Under that fix, a path vocal step left pending and then sung on a Drills › Voice detour gets no credit there. It can still be reopened from its path node, where `activeRun` is null.
   - One related gap stays open: `activeAssign`'s lesson / topic `submitAssign` (:2876) also reads the Vocal row. It is HEAD behaviour, outside the run model.

6. **Pins and relays.**
   - **DA.** §8's DA row says DA "can cite TV **v28**". Make that v29. DA v14 and its v15 draft still say "daily **unset**" at Q28 (draft :1348) and in the S2 row (draft :115), so the relay is still open for v15.
   - **PM.** The v10 re-pin is still pending (PM :7, :809).
   - **BADGES.** v13.1's P04 is still global (`minutesOn(d)`), as already relayed.
   - **Header.** It says "Against HEAD d0666778". The latest commit is d900b112, but that is docs only.

7. **`improvTake`'s course reaches it from four components.** HarrisWay:132, ImprovStudio:309 / :359 / :433 and ScaleRotation:344 build the event id. Each needs the (normalized) course as a prop, or App must rewrite the event id in `onTake`. Say which, so the id and the rating event id stay equal.

8. **A Custom pace of 1–2 sessions.** DA's Custom can set `streakWeekly` to 1 or 2, but the diary's chips are `WEEKLY_TARGETS` 3–6, so no chip shows as selected. `streakState` handles 1–2 fine. Either show a "Custom" chip state, or clamp.

---

## Round 28 checklist

| Round 28 item | Status in v29 |
|---|---|
| R1 Vocal detour credits the run's step | **Fixed** for the step. Its workout credit still runs from the Vocal row, and is now doubled by the exit (**R1 here**) |
| R2 client merge collapses per-course minutes | **Fixed** (client key (`from`, `course`); fixture extended). §4.2's server sentence lags (minor 1) |
| Minor 1 Ear-steps section | **Fixed** (listener order verified; the reverse direction fires only the paired move; its label is minor 3) |
| Minor 2 refs set before `go()` | **Fixed** (adoption; both named sites reach a take screen at once) |
| Minor 3 diary and `target: 7` | **Fixed** (mapping stated; 0 live values; Custom 1–2 is minor 8) |
| Minor 4 global `dailyMinutes` | **Fixed** (accepted edge, named) |
| Minor 5 id inputs | **Fixed** in rule (normalization, `Math.round`, course parameter); the call sites are minor 7 |
| Minor 6 `vocalLessonId` | **Fixed** |
| Minor 7 PM pin | **Fixed** (header PM v9; v10 relay stated) |
| Minor 8 gate fixture | **Fixed** (Back while the overlay is open; reload as a smoke test only) |

## Consistency

- **SPEC-BADGES v13.1.** The P04 per-course split, `rowCourse` and the stub-week rule are relayed in §8. No conflict.
- **SPEC-PROGRESS-MODEL v9.** Pointers only; the `flushTally` / `writeTally` names are relayed for v10. No conflict.
- **SPEC-DAILY-ALLOCATION v14 / v15 draft.**
  - `stubSessions`, the per-course `pace` and `setDated` agree.
  - Only the "daily unset" wording (Q28, S2) differs from TV's explicit 7. It is a relay, not a conflict: unset still reads as daily.

## To be clean

1. **R1:** while `activeRun` is set, the step-less `notePathResult` makes no workout credit either. Add a workout variant of `tv-vocal-detour-keeps-step`.

The minor notes can ride along.

**Verdict: NOT CLEAN.**
