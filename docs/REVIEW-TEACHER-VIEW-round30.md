# Review round 30: SPEC-TEACHER-VIEW v30 (commit d30e6fb6)

**Reviewer:** independent. No spec or code was edited.

**How it was checked.**
- **Spec read cold:** the header, §0.2 (v29 → v30), §0.5, §4.2 (the dated logs, the merge, `rowCourse` and the new id rule), all of §4.2.1, and §8's relay rows. Then round 29 was checked item by item.
- **Code = HEAD.** `src/` is clean (0.150.3); the commits after it are docs only.
- **Files read (App.tsx unless named):**
  - `openFromPath` (:1901–1921), `openPathStep` (:1949–2023), `practiceMissing` (:2026–2043);
  - **`leaveMeasured` (:2075–2089)**, `techResult` (:2268–2276), `vocabCtx` / `onUses` (:2096–2111);
  - `drillQueueDone` (:2548–2682): the checkpoint, repertoire, path tech and **path `drills` game** branches;
  - **`notePathResult` (:2870–2925)**;
  - `workoutNext` / `runCurrent` (:3415–3482), `openBlock` (:3540–3680), the live-block effects (:3160–3180), **`noteWorkoutResult` (:3690–3707)**;
  - the `runCurrent` / `openPathStep` call sites (:3392, :3431, :3645, :4636–4677);
  - Lesson `onProgress` (:4292–4298), Licks / coach `onPathDone` / `onBack` (:4818–4852), ImprovStudio `onTake` (:4886–4896), Vocal `onProgress` (:5415–5420).
  - engine: `ladderFacts.workoutCreditsStep` (:131–137); `path.stepStars` / `recordStep` (:1979–1990); `rotationSheet.improvTake` (:283–290) and its 5 callers; `resultMinutes.resultArea`.
  - storage: `progress.ts` (items → rating events :872, event-id dedupe), `sync.ts` `rebuildProgress` (`g:` split).
  - every `id.startsWith` / `split(':')` reader in `src/`, to find anything that parses improv ids.
- **Live DB, read-only (catalog and aggregates only):**
  - `toneturn_lesson_results` has no `course` column, so the course really must ride in the id.
  - Its `session_id` CHECK is length 4–64 only, so colons pass. `lesson_id` is `^((log|tech):)?[a-z0-9]+(-[a-z0-9]+)*$`, ≤ 40, so `improv-<kind>` is fine.
  - **0** rows with an `improv:` session id, **0** with an `improv-` lesson id, **0** `comp-` rows; the longest session id is 22.
  - No `public` function mentions `improv`. The three functions that use `split_part` (`toneturn_clip_writable`, `toneturn_teaches_path`, `toneturn_in_path_class`) do not read result ids.
- **Other specs:** SPEC-BADGES v13.1, SPEC-PROGRESS-MODEL v9, and SPEC-DAILY-ALLOCATION v15 (95653a82: header, :115, :1348).

## Verdict: NOT CLEAN (one blocker, with a small fix)

**What holds.**
- **Round 29's R1 is fixed.**
  - While `activeRun` is set, a step-less `notePathResult(p)` now skips the step reads and `noteWorkoutResult`. The Vocal row on a Drills › Voice detour therefore books no `addSession` and consumes nothing. The run's exit then books the one credit through the normal path.
  - **The rule cannot starve a real result.** The only step-less callers are Lesson (:4294) and Vocal (:5417).
    - Lesson never runs during a run, because `lesson` is never in `allowed`.
    - A Vocal step or Vocal block always opens with no run. Every `openPathStep` / `openBlock` / `runCurrent` site is reached from `path`, `home`, `workoutrun` or the `lesson` recap (:3392, :3431, :3645, :4636–4677), and all of these end any run first. So a path vocal step or a workout vocal block still credits from Vocal's `onProgress`.
  - The live rep-review block (`live: true`) books by its clock, so skipping its `addSession(…, 0, …)` during a run loses only the row's items and score, not minutes.
- **The improv id rewrite is safe against every reader.**
  - All five `improvTake` call sites (HarrisWay:132; ImprovStudio:309, :359, :433; ScaleRotation:344, through ImprovStudio:524 / :536) reach **one** sink: App's ImprovStudio `onTake` (:4886). That sink uses `e.id` for the session id, the item id and therefore the rating event id (progress.ts:872 copies `it.id`). One rewrite there keeps all three equal.
  - **No reader parses improv ids.**
    - `sync.ts` and progress.ts:1595 split only on `g:`; the quests read `g:lick:` / `g:tx:`; snapshot.ts:233 reads `lick:`.
    - `keyMastery.kindOf` and `channelPlan` read drill item ids, not improv events.
    - `resultArea` reads only the lesson id (`improv-*` → `ear`, unchanged).
    - The server reads no ids.
  - The vocab XP rows use their own `phrase-` / `trade-` / `rot-` sessions, so they cannot collide with a rewritten take id.
  - The sizes match the spec: kind ≤ 7 characters, b36 ≈ 8.
- **Round 29's minor notes 1–8 are all applied** (see the checklist).
- **No R-level conflict with BADGES v13.1, PM v9 or DA v15.** The relays are open as stated in §8 (minor 5).

---

## Blockers

### R1. Exits that score their own step now also run `notePathResult`'s star half. A licks or transcription step can get stars on Back, and the workout's step credit uses a different rule from the step's own stars

**Evidence.**
- **What v30 adds.** §4.2.1 now has every own exit call **`notePathResult(p, step)`** "for the workout credit":
  - `leaveMeasured` "now also calls `notePathResult(p, step)`";
  - the `drillQueueDone` exit uses `step` "for … the `drills` game step's stars … and `notePathResult(p, step)`".
- **But `notePathResult(p, step)` is the whole function** (HEAD :2870–2925). Passing a step makes both of its reads use that step (§4.2.1). So after the workout credit it goes on to the star half:
  - `ps.kind === 'tech'` returns early, so tech steps are safe;
  - any other kind runs `stars = stepStars(ps.kind, r.firstTry, r.total)` and then `recordStep(...)`.
- **Licks and transcription steps** (kind `game`, set by `openPathStep` :1953, with `measuredStep` :2011). `leaveMeasured` writes the row through `techResult(kind)`, where `firstTry` is the clean takes and `total` is all takes.
  - **Back** (`onBack` → `leaveMeasured(kind, null)`, :4819 / :4852): HEAD records **no** stars. The licks screen alone reports the measured pass through `onPathDone(stars)`. Under v30 the star half records `stepStars('game', clean, takes)`, so 3 clean takes out of 3 and then Back give **3 stars** to a step whose measured rule never passed.
  - **`onPathDone(stars)`:** `leaveMeasured` records `stars`, and the star half records the clean-share stars as well. `recordStep` keeps the max, so clean-share stars can **raise** the measured result (for example, 1 measured star but 3/3 clean gives 3). `times` also goes up twice.
- **The path `drills` game step.** HEAD scores it with its own rule (:2615–2621: ≥ 0.8 → 3, ≥ 0.5 → 2, ≥ 3 takes → 1), and v30 keeps that rule. The added `notePathResult(p, step)` writes a second `recordStep` with `stepStars` (≥ 4/6 → 1, ≥ 5/6 → 2, all clean → 3). So `times` is counted twice, and the two rules disagree.
- **The workout credit uses a third yardstick.** `done0 = workoutCreditsStep(step, firstTry, total, …)`, which for non-tech steps is `stepStars(...) > 0`, a clean share of at least 4/6.
  - A `drills` game step played at 3/5 clean gets **2 stars** from its own rule, but `done0` is null. `addSession` books the minutes **without the step id**, so `nextForBlock(b, pathView, new Set(r.steps))` can **offer the same, already-starred step again** in the block.
  - In the other direction, a licks step left by Back at 4/6 clean credits the block with the step id although the step was never passed.
- **Scope.** This is the owner's own path stars and daily workout bookkeeping. The cause is v30's new call sites: HEAD's `leaveMeasured` and the `drills` game branch never call `notePathResult`. No fixture covers it: `tv-leave-measured-workout-credit` names only the block credit.

**Fix.**
1. Split the workout half out of `notePathResult` as **`creditWorkout(p, step, credited)`**: `noteWorkoutResult(p, credited ? step.id : null)` behind the same `after` guard.
2. Exits that score their own step (`leaveMeasured`, and the `drills` game and checkpoint branches) call **only** `creditWorkout`. Each sets `credited` = its **own** stars > 0: for `leaveMeasured`, `stars !== null && stars > 0`; for `drills`, the exit's rule.
3. `notePathResult(p, step)` stays for exits whose step's stars come from the row. Today that is only the tech exit, which returns before the star half.
4. State that a `drills` game, licks or transcription step is never scored by `stepStars`.

Fixtures:
- **`tv-leave-measured-back-no-stars`:** a licks step from a workout block, 3/3 clean, Back. Expected: no stars, and one `addSession` with the block minutes and no step id.
- **`tv-drills-game-workout-once`:** a `drills` game step from a workout block, 3/5 clean, Done. Expected: 2 stars, `times + 1`, one `addSession` carrying the step id, and the step not offered again.

---

## Minor notes

1. **The workout-variant fixture overstates its expectation.** "Today › a path block opens a `tech` step → Drills › Voice → Vocal → Back → 3 takes → Done: one `addSession` … carrying the step id, and the step is not offered again."
   - For a tech step, `done0` carries the id only when `workoutCreditsStep` passes (`techStars ≥ 1`, the level's measured rule).
   - After 3 arbitrary takes it usually does not. So the expected `addSession` has **no** step id, and the step may be offered again by design (N12).
   - Fix: make the expectation conditional, or seed the items so the rule passes.

2. **`notePathResult(p, null)` vs `notePathResult(p)`.** `detachRun()` returns `step: null` for a free run. If an exit forwards `null` and the code treats it like "no step passed", it reads `pendingResult` with `activeRun` already null. A stale lesson step (kept for resume, §0.5) could then get stars from a Drills row.
   - Say that a passed `null` means "no step": no step read, and the workout credit only with a null id.
   - Better, under R1's split, exits never call `notePathResult` for a free run at all.

3. **The route after a measured step from a workout stays `path`.** With the credit fixed, the learner still lands on Path, not `workoutrun`, in the middle of the workout. This is HEAD behaviour and the spec names it, so it is not a blocker. Consider `go(workoutPending.current ? 'workoutrun' : 'path')` for a step opened by `runCurrent`.

4. **`improv-vocab` rows stay course-less.** `onUses` writes `improv-vocab` with session `phrase-` / `trade-` / `rot-<b36>` or `vocab-<ts>` (:2109). `rowCourse` cannot parse these. They are XP-only and carry no `durationMs` on HEAD, so P04 loses nothing today. Name them in the course-less list, or rewrite them as `vocab:<course>:…`, so a later `durationMs` never goes missing silently.

5. **Pins and relays (unchanged, open).**
   - DA v15 still says "daily unset" at :115 and :1348 (§8 relays this).
   - PM v10's re-pin is still pending.
   - BADGES v13.1's P04 is still global.
   - The header says "Against HEAD 7965dc46"; the latest commit is d30e6fb6 (docs only).

---

## Round 29 checklist

| Round 29 item | Status in v30 |
|---|---|
| R1 Vocal detour credits the workout, then the exit credits again | **Fixed** (no reads and no `noteWorkoutResult` while `activeRun` is set; verified that no legitimate Vocal or Lesson credit runs during a run). The new exit call sites cause **R1 here** |
| Minor 1 §4.2 server key | **Fixed** (:1019 "by `from`, plus `course` for minutes") |
| Minor 2 purchases citation | **Fixed** (App.tsx:738–740, local copy first; new union code beside it; `mergeCloudSettings` progress.ts:551 receives `purchases`) |
| Minor 3 paired-move label | **Fixed** (`licksSectionOf(location.hash)`, `mine` → `encore`) |
| Minor 4 measured exits and the workout | **Addressed**, but the chosen call (`notePathResult(p, step)`) is R1 here |
| Minor 5 stale non-run steps on a detour | **Fixed** (§0.5 :589; `submitAssign` named as HEAD behaviour) |
| Minor 6 pins and relays | **Fixed** (§8 :1661 cites TV v30 and Q28 / S2) |
| Minor 7 `improvTake`'s course | **Fixed** (App rewrites in `onTake`; verified single sink and no id parsers) |
| Minor 8 Custom 1–2 | **Fixed** (:1015 "Custom · n" chip, no clamp) |

## Consistency

- **SPEC-BADGES v13.1.** No conflict. The P04 per-course split and the new id forms are relayed in §8.
- **SPEC-PROGRESS-MODEL v9.** Pointers only; the v10 re-pin is pending. No conflict.
- **SPEC-DAILY-ALLOCATION v15.** `stubSessions`, `setDated` and the per-course `pace` agree. Only the "daily unset" wording differs, and it is relayed. No conflict.

## To be clean

1. **R1:** exits that score their own step credit the workout through a workout-only call, gated by their own stars, and never run `stepStars` on it. Add the two fixtures.

The minor notes can ride along.

**Verdict: NOT CLEAN.**
