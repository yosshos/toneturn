# Review round 25: SPEC-TEACHER-VIEW v25 (commit 6e082448)

**Reviewer:** independent. No spec or code was edited.

**How it was checked.**
- Read v25 cold: header, §0.2, §0.5, §4.2 (the `streakDays` block, the dated logs, `setDated`, the week start, the reported streak), all of §4.2.1, §4.3's union-trigger and reported-streak rows, §4.4's `dev` row, §8. Then round 24.
- **Code = HEAD** (`src/` as of 1c82cbd4, 0.150.3).
- **Files read:**
  - ui/App.tsx: `routeFromHash` (:334–343); `onHashRoute` (:628–643); `go` / `openRep` / `backToRep` (:1253–1283); the continue-place and transcribe effects (:1292–1306); `gate` (:1316–1335); `openGenerated` (:1351–1369); `continueSession` (:1407); `openAssignItem` (:1489–1590); `startCheckTech` (:1866–1878); `openPathStep` / `practiceMissing` / `openTestOut` (:1949–2050); `leaveMeasured` (:2075–2089); `take` / `noteTake` / `techResult` (:2199–2276); StyleCards (:2286–2320); `openRepWay` / `noteRepSession` / `repAction` / `runQueue` (:2328–2450); `stepHome` (:2486–2510); `openTechTest` / `openVoiceTest` / `openDepthLink` (:2519–2542); `drillQueue` / `drillQueueDone` (:2543–2683); `startTaste` / `startReal` (:2712–2785); `noteGameStep` / `tierFor` / `notePathResult` (:2829–2925); `openDrillItem` / `actOnPlateau` (:3868–3890); the Lesson element (:4250–4278); Insights (:4733–4740); Licks / Encore / transcribe-coach (:4763–4853); DrumImprov / Improvise (:4855–4900); Charts (:4946–4977); Drills (:4994–5081); Songs (:5136–5160); Vocal (:5405–5440).
  - storage/practice.ts:229–270 (`bookDrillTake`, the ledger's own `takeRun()`, `bookResult`); storage/freshStart.ts:17–59; cloud/cloud.ts:162–177; engine/streak.ts:15–35; ui/continuePlace.ts; ui/TodayExtras.tsx:13–21.
  - Every `pendingStep.current`, `measuredStep.current`, `checkTech.current`, `repOpen.current` site; every `drillFrom.current = '…'` site; every `setRoute(` site; every writer of `dailyMinutes` / `streakWeekly`.
- **Live DB, read-only (catalog only):**
  - `toneturn_profiles` still has exactly two triggers, both `BEFORE UPDATE … FOR EACH ROW`: `toneturn_profile_guard` and `toneturn_profiles_touch`.
  - `settings` is `jsonb NOT NULL DEFAULT '{}'`.
  - No function in `public` writes `toneturn_profiles.settings`, so only client pushes reach the union trigger.
- **Other specs:** SPEC-BADGES v13.1 (89afd4d0) :9, :13, :105, :439, :559, :1515; SPEC-DAILY-ALLOCATION v13 (6b6184a0) :66, :692–693, :1168–1180, :1297, :1361, :1662; SPEC-PROGRESS-MODEL v8 (pointers only).

## Verdict: NOT CLEAN (two blockers)

**What holds.**
- **Round 24's R1 is fixed for the off-take-screen sessions.**
  - A path lesson, game step, test-out, vocal step or checkpoint question set keeps its `pendingStep` through `→ lesson` / `→ <game>` / `→ vocal`, because routes never end `pendingResult`.
  - The repertoire topic and vocal sessions keep `repOpen` (`session`), and chart sessions keep `repOpen` (`chart`).
  - Resume through `continueSession` credits the step, as on HEAD.
  - Default runs cover every screen that calls `take` (Drills, Songs, the Licks route with its Mine section, Encore, transcribe-coach; :4774, :4800, :4831, :4848, :5034, :5143). No other screen calls `noteTake`.
- **Round 24's R2 is fixed.**
  - `go()` calls `onRoute` synchronously, and every own exit calls `takeRun()` first, so `go()` finds no run.
  - `go()` also sets `location.hash`, so a later `hashchange` → `onHashRoute` → `onRoute` runs too. It also finds no run, so it writes nothing.
  - The path-tech branch's `done.then(notePathResult)` after `go('path')` still reads `pendingStep`.
  - History-back exits (`backToRep`, the chart branch's `history.back()`) are safe for the same reason.
- **Tool and paired-screen returns work.** `TOOL_ROUTES` matches :1261's `toolFrom` set, plus `mixer` and `singalong`. `practiceRouteOf` maps Licks › Transcribe to `transcribe-coach`, so the licks ↔ transcribe-coach pair is a real route change.
- **The union trigger is sound against the live DB.**
  - It sorts between the two live triggers by name (`profile_guard` < `profiles_settings_union` < `profiles_touch`), and neither of them reads `settings`.
  - `pushSettings` upserts `{id, settings}`, so the `DO UPDATE` path fires it.
  - `Purchase.id` exists (streak.ts:21–28), and no client code ever removes a purchase, so "keep either copy by `id`" is safe.
  - `WHEN`, `search_path = ''` and `SECURITY INVOKER` are right.
- **The streak rules are coherent.**
  - The stub week: under 3 days needs nothing; otherwise `round(rest × L / 7)`. With rest = 7 − target and L ≤ 6, `rest × L / 7` is never a half, so `round` has no ties. No stub needs more practice days than a full week.
  - "Unset → 7 before the minimum" is right.
  - `setDated(key, value, course?)` covers every writer on HEAD: Intake.tsx:320, SettingsScreen.tsx:78 / :84, App.tsx:3122, :3301, :4506, :4728.
- **Round 24's minor 10 is applied** (§4.4's `dev[id]` row has `streak`, whole, by the larger `at`, exempt from trims).

---

## Blockers

### R1. The take-screen fields in `pendingResult` outlive their run. A stale licks or transcription step takes over later free sessions, and fixture `tv-transcribe-tool-back-clears` contradicts the model.

`pendingResult` holds two kinds of fields:
- fields read on **non-take** routes, which must survive a route change: `pendingStep` for lesson, game, vocal and check steps; `repOpen` of kind `session` / `chart`; `checkTech`;
- fields read **only by their own take screen's exit**: `measuredStep`, `repOpen` of kind `drill`, and `pendingStep` of kind `tech` or the `drills` game step.

v25 puts both kinds under "never ended by a route change". §0.5's reason (resume through Home's continue card) applies only to the first kind. For the second kind, v25 brings back round 23's R1, the stale exit state after a tool Back or a take → take move.

**(a) `measuredStep` has no guard.**
- `openPathStep` sets it for a licks or transcription step (:2011).
- It is read by:
  - `pathLevel={measuredStep.current?.level}` on Licks (:4813) and on transcribe-coach (:4850);
  - the transcribe quick-lesson effect (:1305);
  - `leaveMeasured` (:2076–2087), which records the step's stars with no `after` check and routes to `path`.

Under v25: path → licks step L (level 3) → Sidebar › Home. The route rule writes the `licks` row, but `measuredStep` survives. Days later the learner opens Licks from its tile, the Sidebar or the Practice "continue" card (TodayExtras.tsx:21 sets the hash; it is the same route event). Then:
- the free Licks screen opens on level 3;
- a finished take set fires `onPathDone`, which records stars for L;
- the learner lands on Path instead of the arcade.

The same happens with transcribe-coach (:4850–4851). It also suppresses the coach's first-time quick lesson (:1305).

The spec contradicts itself here. §4.2.1 lists the fixture **`tv-transcribe-tool-back-clears`** ("a transcription path step → Metronome → its Back: one row; **`measuredStep` gone**"), yet §4.2.1 and §0.5 say `pendingResult` is cleared only by its reader and never by a route. A builder cannot meet both.

**(b) `repOpen` of kind `drill` goes stale after a 0-take abandon.**
- `endRun()` nulls `repOpen` only inside its write branch, that is, only when `tally.takes > 0`.
- Take this flow: `openRepWay` (drill way) for piece X (:2340) → Drills → Sidebar › Home with 0 takes. `repOpen = {X, drill}` stays.
- The next repertoire run started by `runQueue` sets no `repOpen` (:2406–2412). That covers a piece's melody, its voicings, and comping on a chart without a road item (:2414–2433). Its exit then reads the stale X:
  - through the own exit on HEAD (:2583–2593: `rp = repOpen.current`);
  - or through `endRun`'s branch (`repOpen?.kind === 'drill'`).
- Either way it writes **piece X's score from another piece's takes**.

HEAD's own exit always nulls `repOpen` (:2584). v24 dropped it with the run. v25 brings the stale case back.

**Fix (a few lines plus fixtures).** Split the second kind from the first:
- **Option 1 (recommended; matches the fixtures).** Move `measuredStep` and the drill-kind repertoire reference (for example `run.rep`) into `activeRun`. Have `endRun()` / `takeRun()` also drop a `pendingStep` of kind `tech` or `game:…:drills` whose id matches the run's step. Their readers run only on the run's own screen, so nothing is lost.
  - State in §0.5 that a licks or transcription step left mid-way is reopened from its path node, not from the continue card.
  - Keep `tv-transcribe-tool-back-clears`.
  - Add:
    - `tv-stale-measured-step-free-licks` (licks step → Home → Licks tile: free level, no stars for the step, back to the arcade);
    - `tv-rep-drill-zero-takes-no-stale` (drill way of X, 0 takes, Home → a melody `runQueue` of Y: nothing written for X).
- **Option 2 (keeps the continue card as a resume path).** Give `measuredStep` the route it was opened for. Then:
  - any default run created on `licks` / `transcribe-coach` from another entry clears it;
  - `runQueue` (a piece start) clears `repOpen`;
  - the fixture is rewritten to say so.

Either way, §4.2.1's field rule has to name which `pendingResult` fields a run's end may clear.

### R2. Repertoire runs without a drill `repOpen` write no row. A piece's melody, voicings and chart comping never reach the server, the teacher or the league.

**Spec.** `endRun()`: "iff `run.drillFrom === 'repertoire'` the repertoire branch, writing `repResult` only if `pendingResult.repOpen?.kind === 'drill'` … otherwise `techResult(run.label, …)`". The "otherwise" belongs to the `drillFrom` test, so a repertoire run with no drill `repOpen` writes **nothing**.

**HEAD.** `drillQueueDone`'s repertoire branch has the same shape (:2580–2595):
- it zeroes `drillSessionXp` and `drillSession`;
- it records only `if (rp && t0 > 0)`.

`runQueue` (:2406–2412) never sets `repOpen`, and it is the way in for:
- every piece's **melody** practice (`a.k === 'melody'`, :2424–2433, road items included: `songWay` comes from `e.item` but still goes through `runQueue`);
- **voicings** (:2414, :2420–2422);
- **comping** on any chart without a road item (:2418).

So none of these sessions writes a `lesson_results` row:
- **The server and the league.** The takes' XP stays device-only (`xpCounted` takes in `openTakeXp`), so `week_xp` never sees it.
- **The teacher.** Their sessions list and practice days miss the session (§4.2's practice day needs a row or `dev.practised`).
- **The ledger.** The ledger's own run (practice.ts:238, `run.ms` from `bookDrillTake`) is not consumed, so its laps go into the `durationMs` of the **next** `xpCounted` row within `RUN_STALE_MS` (practice.ts:242–246, :262–267). That inflates an unrelated session.

This contradicts §0.5 ("Every **in-app** exit writes its row through `endRun()`") and §4.2.1 ("Free practice … writes its rows"). It is pre-existing on HEAD, but this spec is the canonical writer rule and specifies the gap into `endRun`. This is data loss for the owner's own repertoire practice.

**Fix (one line plus a fixture).**
- In `endRun()` and in the own exit's repertoire branch: when the run has no drill repertoire reference (with R1's option 1, `run.rep`), write `techResult(run.label, takes, clean)` with label `technique`, as every other run does.
- Optionally use a dedicated label such as `technique-rep`, added to the kind table under `technique` and to `tv-kind-parity-sql`.
- Fixture `tv-rep-melody-queue-writes-row`: a piece page → Melody → 3 takes → Back gives one `technique` row whose `durationMs` is its own laps; the next session's `durationMs` holds none of them.

---

## Minor notes

1. **The start inventory is still incomplete.** These sites set run fields today, and each is a session start that §4.2.1 does not list:
   - `startTaste` (:2718–2723, `taste`);
   - `startReal` (:2746–2752, `taste`);
   - StyleCards `onGroove` (:2300–2306, `styletaste`);
   - DrumImprov `onLevel` (:4861–4867, `improv`);
   - `openDrillItem` / `actOnPlateau` (:3868–3887, `diary` / `keys`, from the diary and Insights' plateau card);
   - `practiceMissing` (:2026–2044, path `tech` from the what's-missing sheet).

   `tasteDrillsDone` / `realDrillsDone` (:2756–2785) also read the tally directly, so they are own exits.

   Under `tv-run-single-object` the compiler will flag each site. Still, state the rule generically: every site that sets a run field is a start (`endRun()`, then `startRun`). Without that, the course-start taste could be built as a default run with `drillFrom` null, and it would never reach `tasteDrillsDone`.
2. **One `takeRun()` per exit.** Drills' `onBack` dispatches to `drillQueueDone(0, 0)` when `drillFrom` is set (:5054). If both call `takeRun()`, the second gets `null` and takes the wrong branch. Pass the taken run: `drillQueueDone(run, takes, clean)`. The same applies to `tasteDrillsDone` / `realDrillsDone`.
3. **`notePathResult` race.** The path-tech branch calls `go('path')` before its write resolves.
   - If the learner opens step B in that window, `openPathStep` replaces `pendingStep`.
   - B's `after` is `lastSession()`, read before the tech row is in state.
   - So `notePathResult` credits B with A's tech row.

   The window is short (one IndexedDB write), but round 24's fix closes it. Capture `ps` at the exit and call `notePathResult(p, ps)`.
4. **Non-reader clears on HEAD.** These null `pendingStep` without being its reader:
   - Drills `onFullPractice` (:5021);
   - Lesson `onHideTopic` (:4268);
   - Lesson `onFullPractice` (:4274);
   - `openPathStep`'s own nulls (:1959, :1970, :2002, :2021).

   The field rule ("cleared only by its own reader … or replaced by the next start") should name them as deliberate drops.
5. **The Encore label.**
   - `go('encore')` sets the hash `licks/mine` and renders route `licks` (:1257–1259). The `hashchange` then calls `onRoute(…, 'licks')`.
   - The "before its Encore early return" call creates an `encore` default run, and the same `go` immediately ends it with 0 takes.
   - The `licks` default run follows, so Licks › Mine takes are written as `licks`. On HEAD, the hub Encore `onBack` writes `encore` (:4776).

   Both labels are kind `technique`, so only the teacher's lesson-id chips change. Either:
   - let `go()` call `onRoute` with the route it actually sets, and label the Licks route by section (`mine` → `encore`);
   - or drop `encore` from the default-run map and `tv-default-run-from-route`, and accept `licks`.
6. **The initial route.** A cold start or reload on a take-screen hash makes no `go()` call. State that the route effect calls `onRoute(null, initialRoute)` on mount, or that `noteTake` with no run creates the default run for the current route. Otherwise takes made after a reload on Drills have no tally. §0.5 accepts losing only the pre-reload row.
7. **A started run whose screen never opens.** `openPathStep`'s tech branch goes through `gate(…)` (:1988). If the mini-lesson overlay is dismissed without `then`, the run stays live on `path`. A Sidebar › Drills from `path` then inherits the step's queue and label (`drills` ∈ `allowed`). This matches HEAD. State it, or end a started run when its gate overlay closes without starting.
8. **Trigger details.**
   - `settings` is `NOT NULL DEFAULT '{}'` live, so the NULL `OLD.settings` guard is moot. It is harmless; keep it.
   - The seed entries are written as `{ from: '0000-01-01', target }` with no `at` (§4.2, the seeding bullet). Give seeds an `at`, or define the tie-break: an equal or missing `at` keeps `OLD`.
   - Say that the merged arrays are sorted by `from` (then `course`), so the stored copy is deterministic.
9. **`KEEP_SETTINGS` and DA's live pace.** v25 keeps `streakWeekly`, `dailyMinutes` and `weekStart`. DA v12/v13's live pace is `pace[course]` (DA :692), and HEAD also has `practiceDays` (`weeklyGoalMin`, practiceSession.ts:61). If `pace` / `practiceDays` are not kept, the pill shows the default pace after an epoch bump while `targetOn(today)` keeps the logged target. Add them, or state the reset.
10. **P04 per course is not computable as defined.** `resultDays[d]` is `{ms, n, id}` with no course split (BADGES :439). "Its `resultDays` share" therefore has no carrier. TV's wording "reach … `minutesOn`" also drops BADGES' `≥ 0.8 ×` factor (:559). Add a per-course split (for example `resultDays[d].c[course].ms`) and the factor to §8's BADGES relay.
11. **§8's DA row is out of date.** It still asks DA v13 to date `weekStart` and use `weekStartOn` in `weekIndex`. DA v13 (6b6184a0) already does this at :1168, :1170, :1180 ("stub weeks count"), :1297 and :1361. Close the relay, and keep only the items DA lacks: the < 3-day stub rule and `setDated`'s course stamping.
12. **Name collision.** storage/practice.ts:242 already has a module-private `takeRun()`: the ledger run's ms, consumed by `bookResult`. BADGES :1515 cites it by that name. Rename the new primitive (for example `detachRun()`), or the two specs' `takeRun()` mean different things.
13. **Fixture wording.** `tv-full-practice-keeps-tally` now **splits** the tally: `onFullPractice` writes the step's `tech:<level>` row, and the key page starts a fresh default run. Rename it (for example `tv-full-practice-splits-row`), and say that the split row credits no step (`notePathResult` is not called).

---

## Round 24 checklist

| Round 24 item | Status in v25 |
|---|---|
| R1 run model too narrow | **Fixed for lesson, game, test-out, vocal, topic / vocal / chart repertoire sessions and free practice** (two objects, default runs, four starts added). The take-screen fields placed in `pendingResult` outlive their run: R1 here. The repertoire `runQueue` gap: R2 here. Six starts still unlisted (minor 1) |
| R2 own exit vs `go()` | **Fixed** (`takeRun()`; `go()` and the later `hashchange` find no run). One `takeRun` per exit (minor 2); pass the captured step (minor 3) |
| Minor 1 `routeRef` | **Fixed** |
| Minor 2 field changes | **Mostly fixed**; non-reader clears unlisted (minor 4) |
| Minor 3 overlays, `singalong` | **Fixed** |
| Minor 4 line drift | **Fixed** (function names) |
| Minor 5 trigger | **Fixed**; seed `at` and order (minor 8) |
| Minor 6 fresh start | **Fixed**; `pace` / `practiceDays` (minor 9) |
| Minor 7 stub floor | **Fixed** (< 3 days free; `round`; no ties) |
| Minor 8 unset target | **Fixed** |
| Minor 9 `setDated` | **Fixed** (all seven writers on HEAD are named) |
| Minor 10 `dev` row | **Fixed** |
| Minor 11 P04 relay | **Relayed**; the carrier and the 0.8 factor are missing (minor 10) |

## Consistency

- **SPEC-BADGES v13.1.** Its pointers to the streak block, the dated logs and B10 hold. :13 and D19 (:105) still name `writeTally` / `clearExitState` / `ownExitRef`, and §8 relays this. P04 per course needs a carrier (minor 10). BADGES :1515's `takeRun()` is the ledger function (minor 12).
- **SPEC-PROGRESS-MODEL v8.** Pointers only; no conflict.
- **SPEC-DAILY-ALLOCATION v13 (6b6184a0).** DA already points to TV v24 for the lowest target, `weekStartOn`, stub weeks, `minutesOn(course, day)` and `setDated`. Its pace map (:693, "Custom → its `sessions`") matches TV's wording. §8's relay is stale (minor 11).

## To be clean

1. **R1:** fields read only by a run's own take screen (`measuredStep`, the drill-kind repertoire reference, a `tech` / drills-game `pendingStep`) end with the run, or are cleared by any free entry. Make `tv-transcribe-tool-back-clears` consistent with the rule, and add the two fixtures.
2. **R2:** a repertoire run with no drill reference writes `techResult(run.label)`. Add `tv-rep-melody-queue-writes-row`.

The minor notes can ride along.

**Verdict: NOT CLEAN.**
