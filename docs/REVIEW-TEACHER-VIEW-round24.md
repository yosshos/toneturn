# Review round 24: SPEC-TEACHER-VIEW v24 (commit 4dc3c9d9)

**Reviewer:** independent. No spec or code was edited.

**How it was checked.**
- Read v24 cold: header, §0.2, §0.5, §4.2 (the `streakDays` block, the dated logs, `setDated`, the week start, the reported streak), all of §4.2.1, §4.3's union-trigger and reported-streak rows, §4.4's `dev` unit, §8. Then round 23.
- **Code = HEAD.** `src/` is at 1c82cbd4 (0.150.3); later commits are docs only.
- **Files read:**
  - ui/App.tsx: `onHashRoute` (:628–643); `go` / `openRep` / `backToRep` (:1252–1283); `gate` (:1316); `openGenerated` (:1352–1369); `continueSession` (:1407); `startCheckTech` (:1869–1878); `openPathStep` (:1946–2022); `practiceMissing`, `openTestOut` (:2026–2049); `leaveMeasured` (:2075–2089); `noteTake` / `techResult` (:2262–2276); `openRepWay` / `noteRepSession` / `repAction` (:2328–2420); `openTechTest`, `openVoiceTest`, `openDepthLink` (:2520–2542); `drillQueue` / `drillQueueDone` (:2543–2683); `noteGameStep` / `tierFor` (:2829–2848); `notePathResult` (:2870–2925); `recapNext` (:3811–3823); the lesson element (:4255–4300); Insights `keys` (:4733–4740); Licks / Encore / transcribe-coach (:4793–4853); the Drills element (:4995–5080); vocal (:5406–5420). Every `setRoute(` and every `drillFrom.current = '…'` site.
  - engine/streak.ts (:21–160); cloud/cloud.ts `pushSettings` / `pullSettings` (:162–177); storage/freshStart.ts (`KEEP_SETTINGS`, `remoteSettingsForEpoch`); SettingsScreen.tsx:78, :84; Intake.tsx:320.
- **Live DB, read-only** (catalog only):
  - `toneturn_profiles` has two triggers, both `BEFORE UPDATE … FOR EACH ROW`: `toneturn_profile_guard` (photo hold and nickname ban; never touches `settings`) and `toneturn_profiles_touch` (`toneturn_touch_updated_at`).
  - `pushSettings` is an `upsert`. On a conflict it takes the `DO UPDATE` path, so a `BEFORE UPDATE` trigger does fire on it.
- **Other specs:** SPEC-BADGES v13.1 (89afd4d0) :9–19, :105, :556–559, :667; SPEC-DAILY-ALLOCATION v12 (121ef08a) and the v13 working copy (:66, :691, :1166–1178, :1295); SPEC-PROGRESS-MODEL v8 (pointers only).

## Verdict: NOT CLEAN (two blockers)

**What holds.**
- **The structure of round 23's R1 is right.** With one object and one rule, a tool's own Back to `'home'` ends the run, whoever calls it. A take → other-take abandon ends the old run under its own label. No exit field can outlive a run that the rule ends. The four reviewer fixtures are named. The route effect covers every direct `setRoute` site on HEAD: :1259 and :1266 are inside `go`; :1273, :1368, :1649, :4458 and :5463 are direct. :5157 reaches :1368 through `openTopic`.
- **Tool returns work.** Take screen → Sidebar › Metronome → the Metronome's Back sets `toolFrom = 'drills'` (:1261) and goes back to the origin, so the run continues. Tool → tool → Back reaches `'home'` and ends the run, as the fixture says.
- **Checkpoint flow works if written as the spec says.** The questions run on `lesson` (allowed while `checkTech` is set). The recap's "Technique part" (:3815) → `startCheckTech` is a session start. Its `ct` must be read before `endRun()` and passed into `startRun`, and "prepares state … passes it into `startRun`" covers that.
- **Round 23's R2 is fixed.** A `BEFORE UPDATE` union fires on `pushSettings`' upsert path. It does not interact with the guard trigger or the touch trigger. Triggers fire in name order (`profile_guard` < `profiles_settings_union` < `profiles_touch`), and neither existing trigger reads `settings`.
- **The streak rules are coherent.**
  - The `aliveThrough` reading and its bound fit together: a row day + 21 ≤ `aliveThrough`, read only from rows with day ≥ today − 22.
  - The lowest-target rule never costs a freeze, which matches `streakState`'s count model (streak.ts:73–83).
  - DA's v13 working copy already points to all of it (:66, :1166, :1178, :1295).
- **The refactor estimate is plausible for the mechanical part.** The counts are exact on HEAD: `drillFrom` 57, `chartQueue` 41, `drillSession` 27, `pendingStep` 24, `drillSessionXp` 22, `repOpen` 11, `checkTech` 10, `pathTech` 7, `measuredStep` 6, so 205 in all. R1 below adds to it.

---

## Blockers

### R1. The run model covers only sessions that start on a take screen. Path lessons, games, test-outs and vocal steps lose their credit, and so do repertoire sessions and free practice.

`activeRun` holds `pendingStep`, `repOpen`, `checkTech` and `tally`. `origin` is limited to the five take screens. `allowed(run)` admits `lesson` / `game` only while `checkTech` is set. "Only session starts create it", and `tv-run-single-object` forbids any exit field outside it. On HEAD those fields serve much more than take-screen runs.

**(a) `pendingStep` is consumed on routes the run may not stay on.**

`openPathStep` sets it for every step kind (:1953). It is read:
- by a lesson's `onProgress` → `notePathResult` (:4294, :2890) for `lesson`, `check` and test-out steps (:2048);
- by `noteGameStep` and `tierFor` (:2829–2848) on the game routes (`rush-*`, `reharm`, `peakhunter`, …; none is a tool except `groove`);
- by vocal's `onProgress` (:5417).

Take a path lesson step under v24: path → `lesson`. `lesson` is not in `allowed(run)` (no `checkTech`), so `endRun()` drops `pendingStep`. When the lesson ends, `notePathResult` finds nothing and no stars are recorded. Every lesson step, game step (including its tier forcing) and test-out on the path breaks this way. That is the core loop.

The same happens after a pause. Today a path lesson or checkpoint that is left mid-way (→ Home) and resumed through Home's "continue" card (`continueSession`, :1407) still credits the step, because the refs survive. Under v24 it never does.

**(b) `repOpen` is consumed outside drills.**

`openRepWay` sets `repOpen` with kind `session` for a topic (→ `openTopic` → `lesson`, :2355) and for vocal (:2357). It sets kind `chart` for `charts` (:2346, :2384). None of these is a session start in §4.2.1's list, and none starts on a take screen. `noteRepSession` (:2875, :2368–2375) reads `repOpen` on the lesson or vocal route to record the piece's score. Under v24 it is either dropped on `→ lesson` or never inside a run at all.

**(c) A take screen entered without a start has no run, so its takes have no tally.**

These are the screens a learner reaches by free navigation:
- free Drills from the Practice tab (`onBack` → `techResult('technique')`, :5055);
- Songs (`technique-songs`, :5146);
- Licks from its tile or the Sidebar (`leaveMeasured('licks', null)`);
- Encore (:4833);
- transcribe-coach from a piece.

None of them passes through a listed start, yet `noteTake` (:2262) adds every take to `tally`. Drills' `onFullPractice` is worse: the spec calls it an own exit that ends the run (:5014–5023), yet the screen stays on `drills` for the key page. Its later takes then have no run either.

The spec's own `label` list (`technique-songs`, `licks`, "else `technique`") assumes such runs exist, but nothing creates them. On HEAD the free-practice rows feed the streak, the teacher view and the league.

**(d) The start inventory is incomplete.**

Four sites set `drillFrom` and go to `drills` but are not in §4.2.1's list:
- :2007, the path's `drills` game step;
- :2540, `openDepthLink`;
- :4258, the placement's technique section;
- :4738, Insights' key skill.

Their `drillQueueDone` branches (`path` game, `depth`, `test`, `keys`) need the field inside a run.

**Fix (one paragraph plus fixtures).**
1. **Implicit start.** In `onRoute`, after the allowed check, if `next` is a take screen and there is no run, create the default run: `origin = next`, and the label by route (`drills` → `technique`, `songs` → `technique-songs`, `licks` → `licks`, `transcribe-coach` → `transcribe`, `encore` → `encore`). After `onFullPractice`'s `endRun()`, start a default `drills` run in the same handler.
2. **Sessions off the take screens.** Either:
   - widen `origin` to every session screen: `lesson`, the game routes (an explicit `GAME_ROUTES` list), `vocal` and `charts` when started for a step or a piece. Then `allowed(run)` includes the origin and its recap, and the path step, test-out and repertoire starts become `startRun({ origin: 'lesson' | <game> | 'vocal' | 'charts', pendingStep | repOpen })`;
   - or keep `pendingStep` (non-`tech` kinds) and `repOpen` (`session` / `chart`) **out** of `activeRun`, as a separate "pending result" ref consumed by its reader, and narrow `tv-run-single-object` to the tally and the take-screen fields.
3. **Resume.** Decide it and state it. Either derive the step from the save-slot key `pathstep:<id>` / `testout:<unit>` on resume (`continueSession`), or accept in §0.5 that a left-and-resumed path lesson or checkpoint credits nothing.
4. **Add the four missing starts.**
5. **Fixtures:**
   - `tv-path-lesson-step-credits`;
   - `tv-path-game-step-tier-and-stars` (path → `rush-scale`);
   - `tv-testout-credits`;
   - `tv-rep-topic-session-scores`;
   - `tv-free-drills-writes-row` (Practice tab → Drills → Back: one `technique` row);
   - `tv-free-licks-writes-row`;
   - `tv-full-practice-keeps-tally`;
   - `tv-path-lesson-resume` (either outcome, as decided).

### R2. The screen's own exit order cannot happen as written: `go()` ends the run before the async `notePathResult` reads it.

**The claim (§4.2.1).** A screen's own exit "writes its result as today and then calls `endRun()` after anything that still reads the run (`notePathResult` reads `run.pendingStep` before the drop)".

**On HEAD (drillQueueDone, path-tech branch, :2600–2612):**

```ts
if (done) void done.then((p) => { setProgress(p); notePathResult(p); });
...
return go('path');
```

`notePathResult` runs when the write promise resolves. `go('path')` runs synchronously first, and v24 makes `go()` call `onRoute(prev, 'path')` → `path ∉ allowed` → `endRun()`, which **drops the run**. When the promise resolves, `notePathResult` reads `run.pendingStep` = nothing. So:
- `done0` is null, and `noteWorkoutResult(p, null)` (:2878–2882) never credits the workout block with the step;
- the `lastR.sessionId !== ps0.after` guard is gone.

The same holds for any own exit that writes asynchronously and then navigates. `tv-path-tech-step-credits-workout` would fail as specified.

**There is a second trap.** If `endRun()` reads `run.tally`, the own exit must zero it synchronously, as `techResult` does today (:2272–2273). Otherwise the `endRun()` inside `go()` writes the same takes a second time.

**Fix (a few lines).**
- Give the own exit one primitive, **`takeRun()`**: return the run and set `runRef` to null **without writing**. Call it before the write and the navigation.
- Pass the taken run's fields to the readers: `notePathResult(p, run.pendingStep)` and `noteWorkoutResult` through it.
- State that every own exit (`drillQueueDone`'s branches, `leaveMeasured`, `onTestDone`, Encore's and Songs' `onBack`) begins with `takeRun()`. `go()`'s `endRun()` then finds no run.
- Keep the fixture, and add `tv-own-exit-no-double-row`.

---

## Minor notes

1. **`routeRef` does not exist on HEAD.**
   - `onHashRoute` resolves `#/play` inside the `setRoute` updater (:635–638). The spec's `onRoute(prev, next)` needs `prev` outside it.
   - State that a new `routeRef` is updated synchronously by `go()`, `onHashRoute` and the route effect.
   - State that `onRoute` never runs inside a state updater. Updaters must be pure, and StrictMode or concurrent rendering may call them twice.
2. **What changes during a run.** "The only fields changed during a run are `tally` … and `label` / `origin`" does not match the consumers. `notePathResult` clears `pendingStep` (:2893) and sets `checkTech.qStars` (:2905). `leaveMeasured` clears `measuredStep`. `noteRepSession` clears `repOpen`. `drillQueueDone` nulls `drillFrom` and `chartQueue`. List these consumers, or say "fields are set only by a start and consumed (nulled) only by their reader".
3. **The `log` overlay is not a route.** It is `setLogOpen(true)` (:3848), so "the `log` overlay" in `allowed(run)` is a no-op. Say instead that overlays (log, mini-lesson, opener) never call `onRoute`. Also: `singalong` (reached from `vocal`, :5405) is not a tool, so a sing-along inside a vocal-step run ends it. Add it to the tools, or state it.
4. **Line references drift.** Charts' `onDrill` is :4954 (not :4950), and the 14 reset sites are now :1876, :1984, … (each +1). Cite them by function name.
5. **Union trigger details** (§4.3, prose only, no SQL yet):
   - `Purchase` has no `at` (streak.ts:21–28). Say that `purchases` keep either copy by `id`, since they are identical.
   - Guard non-array or missing keys (`jsonb_typeof(…) = 'array'`, else `'[]'`) and a NULL `OLD.settings`.
   - Add `WHEN (NEW.settings IS DISTINCT FROM OLD.settings)`.
   - Keep `set search_path = ''` and leave it `SECURITY INVOKER`. It needs no definer.
6. **The fresh start and the logs.**
   - `KEEP_SETTINGS` keeps `purchases` but not the three logs, nor `streakWeekly` / `dailyMinutes` / `weekStart`. After an epoch bump the client pushes an object without the logs, the trigger restores them, and the next pull brings them back. So the logs survive while their live values reset, and `targetOn(today)` disagrees with the live `streakWeekly` until the next `setDated`.
   - The owner keeps the streak across fresh starts, so add the three logs (and their live values) to `KEEP_SETTINGS`. Also note that the trigger makes every entry permanent: no client can remove one.
7. **The stub week's floor.** `floor(rest × L / 7)` gives a 1-day stub (a Sunday → Monday change) 0 rest days for every target. That 1-day stub must be practised or it costs a freeze, which contradicts "never costs" in spirit. Use `round`, or make a stub of fewer than 3 days need nothing (or fold it into the previous week). Add L = 1 and L = 6 to `tv-week-start-stub-week`.
8. **"Lowest target" with daily mode.** In `streakState`, target 0 / unset means daily, the strictest. Map unset to 7 before taking the minimum, or `min(0, 3)` picks daily as the "lowest".
9. **`setDated` details.**
   - `Intake.tsx:320` (onboarding `dailyMinutes`) is a writer missing from the list. The guard will catch it, but name it.
   - `dailyMinutesLog` is per course, yet `setDated(key, value)` has no course, and the global writers (Settings ±, `raiseGoal`, `onDailyGoal`, :3301) have none either. Define `setDated(key, value, course?)` and say which course a global writer stamps: the active course, or every course.
10. **Round 23 minor 4 is only partly applied.** §4.4's `dev` unit row (:1342) still lists `min, practised, kv, …, seq` without `streak`, and its merge still reads "numbers by component-wise max". That contradicts §4.2's per-id merge by the larger `at`. Add `streak` to the row with its own merge, and note the size-trim exemption there.
11. **The P04 relay to BADGES.** TV now says "P04 … is per course". BADGES v13.1 P04 (:559) is a single global day count on `minutesOn(d)`. Define which course's plan judges a day with two courses (for example, any course whose `resultDays` share reaches its own `minutesOn`). Keep this in §8's BADGES row. BADGES :13 and D19 (:105) still name `writeTally` / `clearExitState` / `ownExitRef`, so the §8 relay already covers that.

---

## Round 23 checklist

| Round 23 item | Status in v24 |
|---|---|
| R1 stale exit state on tool Back / take → take | **Fixed structurally** (one object, one rule; the four fixtures). New gaps in run *creation* and off-take-screen fields: R1 here. Own-exit order: R2 here |
| R2 stale pushes drop log entries | **Fixed** (a `BEFORE UPDATE` union fires on the upsert; the fixture reads the server row). Details in minors 5 and 6 |
| Minor 1 default label on a tool | **Gone** (`run.label`) |
| Minor 2 stale `detourRef` | **Gone** |
| Minor 3 `aliveThrough` meaning | **Fixed** (one reading, `+ 1` reader) |
| Minor 4 bound, merge, freshness | **Bound and freshness fixed.** §4.4's table is not updated (minor 10) |
| Minor 5 week-start transition | **Fixed** (stub-week rule; release wording consistent). Floor edge (minor 7) |
| Minor 6 small fixes | **Fixed** (`weekStartOn`, `at` in the shape, direct `setRoute` sites, placement / voice-test starts) |
| Minor 7 `weekCovers` callers | **Fixed** (streak.ts:134 main; PracticeDiary :221, :231, :311, :690) |
| Minor 8 `setDated` | **Fixed**; Intake.tsx:320 and the course argument (minor 9) |
| Minor 9 pins, relays | **Fixed** (BADGES v13.1 pinned; DA v13 working copy adopts `weekStartLog`, the stub week, the lowest target) |

## Consistency

- **SPEC-BADGES v13.1.** Its pointers to the §4.2 streak block, the dated logs and B10's carve-out hold. Its session-tally pointer names the retired v23 mechanisms (:13, D19). The P04 "per course" change needs a definition (minor 11). Both are relayed by §8.
- **SPEC-PROGRESS-MODEL v8.** Pointers only; no conflict.
- **SPEC-DAILY-ALLOCATION v12 / v13.** v12 is superseded by the v13 working copy, which points to TV v24 for the lowest target, the stub week and `weekStartOn` (:66, :1166, :1178, :1295). The pace → target map (:691: daily → every day, 3× → 5, 1× → 3, Custom → its count) matches TV's (TV says "Custom → its days"; DA says the count, not the weekday list, so align the wording).

## To be clean

1. **R1:** create a default run on entering a take screen without one. Cover the sessions that live off the take screens: `pendingStep` for lesson, game, vocal and test-out steps, and `repOpen` for session and chart. Either give those sessions an origin, or keep the pending-result fields out of `activeRun`. Decide resume. Add the four missing starts and the fixtures.
2. **R2:** an own exit takes the run (`takeRun()`, no write) before its async write and its navigation, and passes the fields to `notePathResult`.

The minor notes can ride along.

**Verdict: NOT CLEAN.**
