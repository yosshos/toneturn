# Review round 31: SPEC-TEACHER-VIEW v31 (commit 6cace368)

**Reviewer:** independent. No spec or code was edited.

**How it was checked.**
- **Spec read cold:** the header, §0.2 (v30 → v31), §0.5, §4.2's course-less list (:1032), all of §4.2.1, and §8's relay rows. Then round 30 was checked item by item.
- **Code = HEAD.** `git diff 1c82cbd4 HEAD -- src` is empty (0.150.3; later commits are docs only).
- **Files read (src/ui/App.tsx unless named):**
  - `openFromPath` / `openPathStep` / `practiceMissing` (:1901–2043), `startCheckTech` (:1869);
  - **`leaveMeasured` (:2075–2089)**, `techResult` (:2268–2276);
  - **`drillQueueDone` (:2548–2683)**: the checkpoint, repertoire, path tech and path `drills` game branches;
  - **`notePathResult` (:2870–2925)**, **`noteWorkoutResult` (:3690–3707)**;
  - `workoutNext` / `runCurrent` (:3415–3482), `openBlock` (:3589–3681), the live-block effects (:3157–3184), the `WorkoutRunScreen` props (:4626–4680);
  - the Licks / Encore / Transcribe routes (:4763–4852);
  - Path.tsx's `sheetFor` effect (:349–361); LickTrainer.tsx `leave` (:496–502, :723); TranscribeCoach.tsx `leave` (:66–69, :101, :120);
  - engine: `ladderFacts.workoutCreditsStep` (:130–137), `workout2.nextForBlock` (:946–977), `licks.lickStars` (:601–610).
- **Live DB, read-only (aggregate only):** `toneturn_lesson_results` holds 2 `technique` rows and **no** `licks`, `transcribe`, `encore`, `checkpoint-tech`, `tech:*` or `xp-carry` rows. Nothing live depends on this round's paths. The workout run is a per-device slot, not in the DB.
- **Other specs:** SPEC-BADGES v13.1 (89afd4d0) and v13.2 (0f4e9fb0, committed during this round), SPEC-PROGRESS-MODEL v9 (0f350769), SPEC-DAILY-ALLOCATION v15 (95653a82). None of them names `notePathResult`, `creditWorkout`, `leaveMeasured` or `noteWorkoutResult`, so the split touches no other spec's text.

## Verdict: CLEAN

**What holds.**

**Round 30's R1 is fixed.**
- `creditWorkout(p, step, credited)` maps exactly onto HEAD's workout half (:2876–2883): the same `after` guard, then `noteWorkoutResult(p, id | null)`. What it drops is the `workoutCreditsStep` yardstick, and only for exits that score their own step.
- **No `stepStars` on own-scored steps.** `leaveMeasured`, the `drills` game branch and the checkpoint branch never reach `notePathResult`'s star half. A licks, transcription or `drills` game step therefore gets one `recordStep` (`times + 1`), from its own rule.
- **The tech exit is unchanged.** It still runs the full `notePathResult(p, step)`, which returns at `ps.kind === 'tech'` (:2905) before the star half. Its workout credit still follows N12 (`workoutCreditsStep` → `techStars ≥ 1`).

**Every credit path, traced.**

| Exit | Step scored by | Workout credit | Double? |
|---|---|---|---|
| Path tech (Done / Back / `practiceMissing`) | measured rule (`withLadderFacts`) | `notePathResult(p, step)` → `done0` by N12 | no: `detachRun` clears `pendingStep` |
| Path `drills` game (Done / Back) | `:2615–2621` rule, from `max(takes, tally)` | `creditWorkout`, id iff its stars > 0 | no |
| Licks / transcription (`onPathDone`) | `lickStars` / `txLevelStars` | `creditWorkout`, id iff stars > 0 | no: the screen calls `onPathDone` **or** `onBack`, never both (`leave`, LickTrainer :496) |
| Checkpoint tech part | `min(qStars, tStars)` | `creditWorkout` (see minor 2) | no |
| Lesson / Vocal `onProgress` | `notePathResult(p)` | skipped while `activeRun` is set | no |
| Lick-review block (`openBlock`, `game: 'licks'`) | none (no `measuredStep`) | `creditWorkout(p, null, false)` → `noteWorkoutResult` with no `workoutPending` → `fits` false → nothing; the live clock books the minutes | no |

- **No unrelated row is credited while a step is carried.** A non-null step keeps the `after` guard (`step.after` = `lastSession()` at `openPathStep`). With 0 takes `techResult` returns `null`, so nothing resolves and nothing is credited.
- **A step is not offered again after credit.** Once stars > 0 the step's state leaves `open` / `current` / `quick` / `refresh` (`nextForBlock`'s `open()`), so a credited, starred step is skipped whether or not its id reached `r.steps`.
- **Round 30's scenario cannot recur.** In the failing case, a 3/5 `drills` game step got 2 stars while `done0` was null. Now `credited` = 2 > 0 carries the id.

**The `leaveMeasured` route change works against the workout UI.**
- `workoutPending` is set only by `runCurrent` (:3481), and `openFromPath` / `practiceMissing` null it (:1911, :1919, :2036). So "opened by `runCurrent`" ≡ `workoutPending` set at exit time.
- **Order is safe.** `go()` runs synchronously and `creditWorkout` runs in `techResult(...).then`, so the route reads `workoutPending` before `noteWorkoutResult` clears it.
- `workoutrun` shows `WorkoutRunScreen`. Its Go is `openBlock(wrun)`, which for a path block falls through to `runCurrent` (:3624), so the block continues or advances as usual. The `addSession` that lands a moment later re-renders the run, `between` included.

**Consistency.** No conflict with BADGES v13.1 / v13.2, PM v9 or DA v15. The relays are open as §8 states, plus the new `test-xp` relay (minor 5).

---

## Blockers

None.

---

## Minor notes

1. **`tv-leave-measured-back-no-stars` describes an exit HEAD cannot reach as written.**
   - On a path licks or transcription step (`pathLevel` set), the screen's in-app Back always goes through `leave()` → `onPathDone(measured stars)` (LickTrainer :496–499, :723; TranscribeCoach :66–68, :101, :120). `leaveMeasured(kind, null)` is reached only with no `pathLevel`, that is, with no measured step.
   - So "3/3 clean, Back: no stars" holds only if `lickStars` is 0. With 3 clean takes in one key at the target tempo, `lickStars` gives **2** (`n ≥ 1`, licks.ts:608).
   - **Fix:** restate the fixture. Expected: the step's stars = the measured `lickStars` (never `stepStars`' 3), and one `addSession` with the step id iff those stars are > 0. Seed the takes below the target tempo, with fewer than 3 started keys, for the 0-star, no-id variant.

2. **The checkpoint branch's `step` is always `null`, so its "credited = own stars" clause never carries an id.**
   - A tech-only checkpoint nulls `pendingStep` before `startCheckTech` (:1964). A questions-first checkpoint has its `pendingStep` consumed by the questions' `notePathResult` (:2894).
   - In the questions-first case, the questions' `notePathResult` already credited the block with the checkpoint id, by the **questions'** `stepStars`, and consumed `workoutPending`. A failed tech part (stars 0) therefore still leaves the checkpoint in `r.steps`. This is HEAD behaviour, but it contradicts §4.2.1's "the workout's step credit follows the step's own stars".
   - Under the null rule the tech part credits nothing more (`!fromWorkout`, `fits` false), so there is no double credit. **But** if a builder gives `startCheckTech` a `pendingStep` (`{ id: ct.id, after }`) so that the clause works, a questions-first checkpoint would get a second `addSession` estimated at `total × 30 s`.
   - **Fix:** say it outright. Either the checkpoint branch passes `null` (minutes only: tech-only from a workout books the block's minutes, which HEAD never did), or it passes `{ id: ct.id, after: <tech-part start> }` and the questions' `notePathResult` skips the workout credit while `checkTech.current?.id === ps.id`. Add a fixture: a questions-first checkpoint from a workout block → one `addSession`.

3. **The route change leaves `pathSheetFor` set off the path.**
   - With stars > 0 and the step from `runCurrent`, v31 sends the learner to `workoutrun`, but the exit still sets `pathSheetFor` (:2084). Path.tsx's effect (:349–361) shows the "step is open … Keep practising now" sheet the next time Path renders, possibly after the workout, out of context.
   - **Fix:** set `pathSheetFor` only when the exit goes to `path`.
   - **Related inconsistency (HEAD).** The tech exit and the `drills` game exit still `go('path')` even when the step came from `runCurrent` (:2611, :2622), so one workout returns to two different screens. Consider the same `workoutPending ? 'workoutrun' : 'path'` rule there. The lick-review block's Back goes to `arcade` (`workoutPending` is null for own-screen blocks); `liveBlock` could select `workoutrun` the way the improv block does (:4898).

4. **`creditWorkout` with a null step has no guard of its own.**
   - State that `creditWorkout` is called only inside the written row's `then` (never with the current `progress` when `techResult` returns `null`). Otherwise `noteWorkoutResult(p, null)` with a live `workoutPending` books an older, unrelated `lastR`.
   - Separately, an OS / browser Back from a workout's licks or `drills` step goes through `endRun()`, which writes the row but credits no block. `workoutPending` then lingers and is consumed by the next result anywhere, with `activeSince(t0)` minutes. This is HEAD behaviour (HEAD wrote no row at all), not a regression. A sentence in §0.5 would make it an accepted trade-off.

5. **Pins and relays.**
   - **New (coordinator, owner-decided):** BADGES v13.2 (0f4e9fb0) adds a `test-xp` reward row: 20 XP for a finished level test, once per course per 30 days, session `testxp-<course>-<yyyymmdd>`. TV v31 has no `test-xp` (0 occurrences). The next version adds it to `XP_ONLY_IDS` (§4.2 `reward` row :1054, §8 :1665), the SQL reward set (`toneturn_result_kind` and the four readers) and `tv-kind-parity-sql`, and re-pins BADGES to v13.2.
   - §8's PM and DA rows still say "pin TV v30" / "cite TV v30 §4.2" (:1671–1672); they should now say v31.
   - Still open as stated: DA "daily unset" (:115 / :1348), the PM v10 re-pin, BADGES' global P04.

---

## Round 30 checklist

| Round 30 item | Status in v31 |
|---|---|
| R1 own-scoring exits ran the star half | **Fixed.** `creditWorkout` is split out; own exits call only it, gated by their own stars; `stepStars` never scores `drills` game, licks or transcription steps; the tech exit keeps `notePathResult` and returns before the star half. Verified against :2870–2925. Fixture 1's wording needs restating (minor 1) |
| Minor 1 workout-variant fixture | **Fixed.** Seeded so the measured rule passes; the not-passed case (no id, may be offered again, N12) is stated |
| Minor 2 null step | **Fixed.** A null step means no step, credit with a null id, and no `notePathResult` for a free run. See minor 4 for the guard |
| Minor 3 route after a workout's measured step | **Fixed.** `workoutrun` when `workoutPending` is set, else `path`. Checked against `runCurrent` / `openFromPath` and the run screen. See minor 3 for the sheet |
| Minor 4 `improv-vocab` course | **Fixed.** Named course-less at :1032 with its sessions |
| Minor 5 pins | **Fixed** for the header (e190cc86 was HEAD when written; the later commit is the spec itself). The §8 v30 pins are now stale by one (minor 5) |

## Consistency

- **SPEC-BADGES v13.1 / v13.2.** No conflict on the split. The `test-xp` adoption is a relay (minor 5).
- **SPEC-PROGRESS-MODEL v9.** Pointers only; the v10 re-pin is pending. No conflict.
- **SPEC-DAILY-ALLOCATION v15.** DA's workout and allocation text does not describe block crediting at the level of `notePathResult` / `addSession`, so it does not conflict. The "daily unset" relay stays open.

**Verdict: CLEAN.**
