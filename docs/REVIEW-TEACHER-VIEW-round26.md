# Review round 26: SPEC-TEACHER-VIEW v26 (commit 6bfc8230)

**Reviewer:** independent. No spec or code was edited.

**How it was checked.**
- Read v26 cold: header, §0.2, §0.5, §4.2 (the `streakDays` block, the dated logs, fresh start, the kind table, the ledger-kind table, R3a, the result writers), all of §4.2.1, §4.3's union-trigger row, §8. Then round 25.
- **Code = HEAD** (`src/` as of 1c82cbd4, 0.150.3).
- **Files read:**
  - ui/App.tsx: `go` / `openRep` / `backToRep` (:1253–1283); the continue-place and transcribe effects (:1292–1306); `continueSession` (:1407); `startCheckTech` (:1866–1878); `openPathStep` / `practiceMissing` / `openTestOut` (:1949–2050); `leaveMeasured` (:2075–2089); `techResult` (:2268–2276); `openRepWay` / `noteRepSession` / `repAction` / `runQueue` (:2328–2452); `drillQueueDone` (:2548–2683); `noteGameStep` / `tierFor` / `notePathResult` (:2829–2925); the recap's "Technique part" (:3815); Licks / Encore / transcribe-coach (:4763–4853); Charts `onDrill` / `onImprov` (:4946–4977); Drills `onFullPractice` / `onTake` / `onBack` / `onTestDone` (:5010–5081).
  - Every site that sets `drillFrom`, `chartQueue`, `pathTech`, `drillSession(Xp)`, `measuredStep`, `repOpen`, `checkTech`, `pendingStep`.
  - storage/practice.ts:216–275 (`book`, `bookDrillTake`, the ledger's own `takeRun()`, `bookResult`); storage/freshStart.ts:17–59; engine/practiceSession.ts:56–61; ui/continuePlace.ts.
- **Live DB, read-only (catalog only):**
  - `toneturn_lesson_results_lesson_id_check` = `lesson_id ~ '^((log|tech):)?[a-z0-9]+(-[a-z0-9]+)*$' AND char_length ≤ 40`. The table has no `course` column.
  - `toneturn_profiles` has exactly two non-internal triggers, `toneturn_profile_guard` and `toneturn_profiles_touch`; neither trigger function reads `settings`.
  - No `public` function classifies rows by `rep-` / `tech-` yet (no server kind reader exists before phase 0).
- **Other specs:** SPEC-BADGES v13.1 (89afd4d0) :439–451 (`resultDays`, `rowCourse`), :559 (P04); SPEC-DAILY-ALLOCATION v13 (6b6184a0) :692–693, :1168, :1180, :1297, :1361; SPEC-PROGRESS-MODEL v8 (58ef7831; pointers to TV v20).

## Verdict: NOT CLEAN (two blockers, both small fixes)

**What holds.**
- **Round 25's R1 is fixed.** `measuredStep` and `rep` live in `activeRun` and end with it.
  - A licks step followed by Home ends the run. A later Licks tile opens a default run with no `measuredStep`: free level, no stars, back to the arcade (`tv-stale-measured-step-free-licks`).
  - A drill way with 0 takes, then Home, drops `rep`. A later `runQueue` run has no `rep`, so nothing is written for X.
  - `tv-transcribe-tool-back-clears` is now consistent with the model. Metronome's `toolFrom` set has no `transcribe-coach` (:1261), so its Back goes to `home`, outside `allowed`. One `transcribe` row is written, and `measuredStep` ends with the run.
- **Round 25's R2 is fixed in its writer rule.** A run with no `rep` writes `techResult(run.label)`, so every `runQueue` melody, voicing and comping run writes a row. The ledger run's laps are consumed by that row's `bookResult` (practice.ts:262–265), so they no longer leak into the next `xpCounted` row. The kind it is given is wrong (R1 here).
- **The start inventory is complete.** Every App.tsx site that sets a run field maps to a listed start:
  - `openAssignItem` ×4;
  - `startCheckTech`;
  - `openPathStep` (ladder tech, path `drills` game, measured steps);
  - `practiceMissing`;
  - StyleCards `onGroove`;
  - `openRepWay`;
  - `runQueue`;
  - `openTechTest`;
  - `openDepthLink`;
  - `startTaste` / `startReal`;
  - `runTargetBlock` / `openBlock` ×3;
  - `openDrillItem` / `actOnPlateau`;
  - Lesson `onExit`, which is the placement's technique section;
  - Insights' key skill (:4737);
  - DrumImprov `onLevel`;
  - Charts `onDrill`.
- **Non-own exits are covered by the route rule.** The transcribe-coach piece Back (`backToRep`, :4852) is not in the own-exit list, but it changes the route to `repertoire`, outside `allowed`, so `endRun` writes the `transcribe` row.
- **The new labels pass the live CHECK.** `repertoire-voicings` is 19 characters and matches `[a-z0-9]+(-[a-z0-9]+)*`.
- **The trigger is sound against the live DB.**
  - By name, `profile_guard` < `profiles_settings_union` < `profiles_touch`, because `_` (0x5F) sorts before `s`. Neither neighbour reads `settings`.
  - Equal `at` keeps `OLD`. The seed carries `at`. The sort order is defined.
- **`KEEP_SETTINGS`.** `practiceDays` exists on HEAD (practiceSession.ts:56). `pace` is DA v12's new key. Both are now kept, so the pill and `targetOn(today)` agree after an epoch bump.
- **P04.** The per-course split and BADGES' 0.8 factor are stated (§4.2, §8).

---

## Blockers

### R1. The `repertoire-*` rows are classified `repertoire`, but the kind table makes them `technique`, and the ledger books their time as `technique`. The v26 R2 fix contradicts itself, so `tv-kind-parity-sql` and `tv-duration-buckets-match` cannot both pass.

**Evidence.**
- **The writer.** `techResult` writes session id `tech-<ts>` on HEAD (App.tsx:2275), or `tech-<course>-<ts>` in BADGES v7 §1.1.
- **The kind table (§4.2, :974–987) is first-match.** The `technique` row ("session `tech-*`") comes **before** the `repertoire` row, so a row with session `tech-…` and lesson `repertoire-melody` is `technique`. Yet:
  - §0.2's R2 row and the kind table (:984) list these labels under kind `repertoire`;
  - `tv-kind-parity-sql` enumerates them, and would have to expect `repertoire`.
- **The ledger.** Even if the order were changed to make them `repertoire`:
  - the run's takes are booked by `bookDrillTake` under ledger `technique` (practice.ts:235);
  - the ledger-kind table (:1065) has no ledger kind for a `repertoire-*` row (`song` / `chart` / `piece` are keyed by other lesson ids);
  - R3a (:1073–1076) gives a repertoire row recorded after a drill run `durationMs` = **the tail only**. That contradicts v26's own claim that "the run's laps go into its own row's `durationMs`".

  So either the stated invariant `minuteArea(ledger bucket) === resultKind(row)` (:1078) breaks, or the row loses its laps.
- **Who is affected.** The teacher's per-kind minutes and the topic split would show the same session as technique minutes on the `dev` path and as repertoire minutes on the results path. The totals are unaffected, because `week_measure`'s measured kinds include both.

**Fix (recommended; a few words).**
- Classify the three labels as **`technique`**. Move them from the `repertoire` row to the `technique` row (they already match it by session `tech-*`).
- Keep them in `tv-kind-parity-sql` with expected kind `technique`.
- State that they are drill practice: the takes are booked as technique, and the row's `durationMs` = the run's laps + the tail, as for every `techResult` row. R3a stays limited to `repResult(…, true)` rows.
- The teacher still sees "repertoire · melody" through the lesson-id chip.
- If the owner wants these minutes to count as repertoire instead, the run must book its takes under ledger `song` (`bookDrillTake` takes the run's kind), and a lesson-id rule must precede the `tech-*` session rule. That is a larger change, and it is not needed for correctness.

### R2. `detachRun()` drops the path step before the exit captures it, so every path technique step and path `drills` game step loses its credit.

**Evidence.**
- **§4.2.1 :1273.** "When a run ends (`endRun()` **or `detachRun()`**) … a `pendingStep` of kind `tech` or the path `drills` game step whose id is the run's step is dropped too (its readers run only on the run's own screen)."
- **§4.2.1 :1276.** "Every own exit detaches once, **at its entry** … The exit **captures `ps = pendingRef.current.pendingStep`** and calls `notePathResult(p, ps)`."
- **The literal order** is: detach (which drops the step), then capture (which reads `null`). The parenthetical reason is false: the readers do **not** all run on the run's screen.
  - `drillQueueDone`'s path branch reads `pendingStep` for:
    - the step's closing sheet (`pathSheetFor`, :2604);
    - the path `drills` game step's stars (:2615–2620, `ps.kind === 'game' && ps.id.endsWith(':drills')`).
  - `notePathResult` runs in `done.then(…)` **after** `go('path')`. It needs the step for the workout credit: `ps0` → `workoutCreditsStep` → `noteWorkoutResult(p, done0)`, :2873–2879.
- **As written, then:**
  - no path `drills` game step ever gets stars;
  - no technique step opens its closing sheet or credits its workout block;
  - `tv-path-tech-step-credits-workout` and `tv-take-screen-switch-keeps-step` fail by the spec's own rule.

**Fix (one line).** Only `endRun()` (the abandon path) drops the step. `detachRun()` returns `{ run, step }`: the run plus the `pendingStep` it detaches, if that step belongs to the run. The exit passes `step` down (`drillQueueDone(run, step, takes, clean)` → `notePathResult(p, step)`).

Also name the run's step-id carrier. `practiceMissing` and the path `drills` game step set no `pathTech` and no `measuredStep`, so "whose id is the run's step" has nothing to compare against. Add `stepId` to `activeRun`, set by `openPathStep` / `practiceMissing`.

Fixture `tv-detach-keeps-step-for-exit`: a path `drills` game step, 4 takes, then Done. Its stars are recorded, and the workout credit is given for a tech step.

---

## Minor notes

1. **Stale chart / session `repOpen` can still score the wrong piece.** HEAD behaviour, accepted in §0.5.
   - **The chart case.** A piece's band chart (`repOpen` chart X) → Home. Later, Improvise or Licks › "use it in improvisation" opens Charts, and its `onImprov` (:4963–4967) records `repResult` for **X** from an unrelated improvisation.
   - **The session case.** A topic way of X left mid-way → Home → any later lesson. `noteRepSession` (:2365–2371) scores X from that lesson.

   §0.5's reason (resume through the continue card) does not cover these readers. A two-line guard closes both:
   - Charts' reader checks that its address names the piece (`engineArg(location.hash)` = `pieceKey(rp)`);
   - `noteRepSession` checks that the result's lesson id is the way's topic.

   Otherwise, name both cases in §0.5.
2. **Other take-screen refs outside `activeRun`.** These HEAD refs are read only on a take screen and can go stale after an abandon, as `measuredStep` did. None of them changes a row or credit, so this is a UI matter only. Either name them in `tv-run-single-object`'s scope or state that they are accepted.
   - `transcribePiece` (:2376): a stale piece makes the next free Licks › Transcribe open on its phrases, and its Back goes to Repertoire.
   - `lickReview` (:2073): the workout's review block.
   - `lickOpen`.
3. **A gate dismissed after `pendingStep` is set.** `openPathStep` sets `pendingStep` (kind `tech`) at :1953, before `gate(…)`. v26 creates the run only in the gate's `then`. If the gate is dismissed, no run exists, so no run end ever drops that step. A later lesson's `notePathResult` then runs `workoutCreditsStep` on it. Set the tech `pendingStep` inside `then` too, or drop it when the gate closes.
4. **The Encore label is chosen only at creation.** `licks` library → Mine (a hash change inside route `licks`, `onRoute(licks, licks)` idempotent) keeps the `licks` label, and the reverse keeps `encore`. Both are kind `technique`, so only the chip changes. State it.
5. **`tv-kind-parity-sql` misses the labels `licks` and `transcribe`** (the `leaveMeasured` labels, §4.2.1's label list). Add them. They are `technique` by session `tech-*`.
6. **P04's per-course split and `rowCourse`.** BADGES :443–451 `rowCourse` gives `null` for `rep-*`, `chart-comp` and `improv-*` rows, and for the 10 legacy `tech-<ts>` rows. Under the per-course P04, a day of 20 min repertoire + 10 min technique on a 30-min plan no longer counts, though BADGES v13.1's global P04 counted it.
   - Either extend `rowCourse` (`rep-<course>-…` carries its course; `chart-comp` / `improv-*` need a rule);
   - or state that course-less minutes are excluded.

   Also say what `minutesOn(course, d)` returns for a course with no `dailyMinutesLog` entry: today's `pace[course].minutes`, else `dailyMinutes`.
7. **Client tie-break for the logs.** The server keeps `OLD` on an equal `at`, but the client union (`mergeCloudSettings`) states no tie-break. Two devices whose seeds differ (both `at = 0000-01-01T00:00:00Z`) could keep re-pushing: "a pull whose union added local entries … pushes again". State that an equal `at` keeps the **remote** copy on the client, which matches the server.
8. **§0.2 text slips.**
   - Minor-12 row: "`detachRun()` → **`detachRun()`** (practice.ts:242 keeps its own `detachRun`)". It should read `takeRun()` → `detachRun()`, and practice.ts keeps its own `takeRun`. §4.2.1 :1276 has it right.
   - Minor-13 row: "`tv-full-practice-splits-row` → `tv-full-practice-splits-row`". It should read `tv-full-practice-keeps-tally` → `tv-full-practice-splits-row`.
9. **Duplicate fixtures in §4.2.1 :1284.** Eight are listed twice: `tv-stale-measured-step-free-licks`, `tv-rep-drill-zero-takes-no-stale`, `tv-rep-melody-queue-writes-row`, `tv-cold-start-default-run`, `tv-gate-dismissed-ends-run`, `tv-encore-label-from-section`, `tv-note-path-result-captured-step` and `tv-taste-start-is-start`. Keep the described copy of each.
10. **The code-size estimate (:1286)** says "eleven fields" but lists nine.
11. **SPEC-PROGRESS-MODEL v8 still pins TV v20** for its pointers. It has no conflict, since everything it points to lives in §4.2. v9 can refresh the pin, and §8 could add it as a one-line relay.

---

## Round 25 checklist

| Round 25 item | Status in v26 |
|---|---|
| R1 take-screen fields outlive their run | **Fixed** (`measuredStep`, `rep` in `activeRun`; fixtures). Detach-time drop of the step: R2 here |
| R2 repertoire runs write nothing | **Fixed** (`techResult(run.label)`, ledger leak closed). Kind contradiction: R1 here |
| Minor 1 starts | **Fixed** (generic rule; inventory verified complete) |
| Minor 2 one detach per exit | **Fixed** (run passed down); also pass the step (R2) |
| Minor 3 `notePathResult` race | **Fixed in intent**; ordering against the drop: R2 |
| Minor 4 non-reader clears | **Fixed** |
| Minor 5 Encore label | **Fixed** (`go` reports the route it sets); label fixed at creation (minor 4) |
| Minor 6 initial route | **Fixed** |
| Minor 7 dismissed gate | **Fixed for the run**; the `pendingStep` set before the gate (minor 3) |
| Minor 8 trigger | **Fixed**; client tie-break (minor 7) |
| Minor 9 `KEEP_SETTINGS` | **Fixed** |
| Minor 10 P04 per course | **Fixed** (carrier + 0.8); `rowCourse` coverage (minor 6) |
| Minor 11 DA relay | **Fixed** |
| Minor 12 name collision | **Fixed** in §4.2.1; §0.2 row garbled (minor 8) |
| Minor 13 fixture name | **Fixed** in §4.2.1; §0.2 row garbled (minor 8) |

## Consistency

- **SPEC-BADGES v13.1.**
  - §8's relay names `detachRun` vs the ledger `takeRun`, the stale `writeTally` / `clearExitState` / `ownExitRef` at :13 / :105, and the P04 per-course carrier with the 0.8 factor. The relay is complete.
  - `rowCourse` coverage for the per-course split: minor 6.
- **SPEC-DAILY-ALLOCATION v13.**
  - `pace[course] = {label, sessions, minutes, days}` (:692) and the target map (:693) match TV §4.2.
  - The week start is dated (:1168), and stub weeks count (:1180). The relay of the < 3-day rule and `setDated` stands.
- **SPEC-PROGRESS-MODEL v8.** Pointers only (TV v20 pin; minor 11). No conflict with the run model or the kind table.

## To be clean

1. **R1:** classify `repertoire-melody` / `-voicings` / `-comping` as `technique` (or move their bookings to ledger `song` and add a lesson rule before `tech-*`), and make `tv-kind-parity-sql`'s expectation match.
2. **R2:** `detachRun()` hands the run's step to the exit instead of dropping it, and `activeRun` gets a `stepId` carrier. Add `tv-detach-keeps-step-for-exit`.

The minor notes can ride along.

**Verdict: NOT CLEAN.**
