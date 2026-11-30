# Review round 21: SPEC-TEACHER-VIEW v21 (commit f982a898)

**Reviewer:** independent. No spec or code was edited.

**How it was checked.**
- Read v21 cold: header, §0.2, §0.4, §0.5, all of §4.2 (canonical line, `streakDays`, the trim, kinds, A-PM-3 steps 0/0b/5/6, N2, writers, `mergeSynced`, `replaceProgress`, `startupProgress`), **§4.2.1**, §8. Then round 20.
- **Code = HEAD 1c82cbd4** (`src/` unchanged by the later doc commits 58ef7831, e7dfa2b9, f05ed7ab).
- **Files read:**
  - ui/App.tsx: `enterPlay` / `routeFromHash` (:328–345); `onHashRoute` (:634–639); `go` / `openRep` / `backToRep` (:1253–1283); `leaveMeasured` (:2075–2089); `techResult` (:2268–2276); `drillQueueDone` (:2548–2683, including the `chart` branch's `history.back()` at :2675 and the repertoire branch's `backToRep` at :2595); `notePathResult` (:2870–2925); `recapNext` (:3815); `onPalette` / `sideNav` (:3828–3850); the Sidebar render (:3947); the Licks / Encore / transcribe elements (:4764–4853); the charts element (:4932–4960); the Drills element (:4994–5065); the songs element (:5136–5150); every tool's `onBack` (`go(toolFrom.current)`, `go(mixerFrom.current)`); every `history.back()`.
  - ui/Sidebar.tsx (the Tools section: tuner, metronome, drone, groove, slowdown, mixer, chord finder / builder), ui/LicksHead.tsx, ui/licksHub.ts, ui/practiceRoutes.ts.
  - engine/streak.ts (`weekOf`, `weekCovers`, `streakState`); storage/progress.ts `addSessionStats`, `practiceDays`, `streakOf`; storage/sync.ts; cloud/cloud.ts `toRow` / `fromRow` / `syncProgress`.
- **Live DB, read-only** (catalog and aggregates only):
  - The `lesson_id` CHECK is `^((log|tech):)?[a-z0-9]+(-[a-z0-9]+)*$`, ≤ 40. `session_id` is 4–64 characters, so `xpc-<tech-…|rep-…>-<i>` fits.
  - Rows: 42. None are `tech:%`, `log:%`, `test-%` or `xp-carry`.
  - Of the phase-0 functions, only `toneturn_streak` and `toneturn_practised_on` exist.
  - `toneturn_streak(p_user, p_tz)` is a plain run of consecutive days: rows ∪ `daily_results` ∪ `streak_days`. It has no weekly target and no week start.
- **Other specs:**
  - SPEC-BADGES v11 (7c5af77e) and v12 (f05ed7ab, committed after v21): header, §1.1, P01, P02, P04, B01.
  - SPEC-PROGRESS-MODEL v8 (58ef7831): header, :665, :769.
  - SPEC-DAILY-ALLOCATION v12 (working copy): :210, :661, DA-STREAK-1, DA-PACE-1, and the "notes for TV" at :1581–1585.

## Verdict: NOT CLEAN (three blockers, each small to fix)

**What holds.**
- **Round 20's R1 is fixed as written.**
  - `resolveHash()` matches HEAD :636.
  - `go('lesson' | 'game')` and the direct `enterPlay()` + `setRoute` sites set `routeRef` before the asynchronous `hashchange`, so `r === left` and nothing runs. A checkpoint's `checkTech` survives its questions.
  - An OS or browser Back from a `toolFrom` detour has `left` ∉ `TAKE_ROUTES`, so it does nothing, and Drills resumes the queue (`drillQueue` :2544 still sees `drillFrom` / `chartQueue`).
- **The Licks "Ear steps" tab is handled.** `location.replace` fires `hashchange`. It is a take → take move: write, no clear, and `measuredStep` survives.
- **No double row on a screen's own exit.**
  - `techResult` zeroes the tally synchronously before its `go()` or `history.back()` (`leaveMeasured`, Encore `onBack`, Drills `onBack` → `drillQueueDone`, songs `onBack`). The later `writeTally` in `go()`, `onHashRoute` or the route effect therefore sees 0 takes.
  - The repertoire branch zeroes its tally inline (:2585–2587).
- **The `addSessionStats` rule keeps piece-coach days.**
  - A `piece-*` / `log:piece` row is kind `repertoire` (the kind table matches it before `self`), so `counts` is true and its day enters `stats.days`.
  - Pre-cutoff rows are wiped, so dropping `MEASURED_STREAK_FROM` is moot, as stated.
- **The trim plumbing is buildable.**
  - `trimHistory` lives outside the pure `applyResult`, so `rebuildProgress` stays pure.
  - The SQLSTATE class 22/23 test works with supabase-js: `PostgrestError.code` carries the SQLSTATE, while a fetch failure and an expired JWT give `''` / `PGRST3xx`.
  - Keeping `confirmedIds` across an epoch bump is consistent with the cloud keeping post-cutoff rows.

---

## Blockers

### R1. The Sidebar and the CommandPalette clear the run on a tool detour (normal flow, state lost)

**The rule as written.** §4.2.1 lists "the desktop `Sidebar` `sideNav` and its profile `go('settings')`, the `CommandPalette` `onPalette`" as abandon exits that call `clearExitState()`. It does not qualify them. The same section says a `toolFrom` detour must **never** clear.

**Why that clashes.**
- The Sidebar renders on take screens: `withSide` excludes only intake, welcome and coursestart (:3938).
- Its Tools section holds Tuner, Metronome, Drone, Groove, Slow down and Mixer, and the guitar section adds Chord finder / Chord builder (Sidebar.tsx:73–89).
- `sideNav` sends these through `go(id)` (:3849). `go()` sets `toolFrom = 'drills'` (or `'licks'`) for exactly these routes (:1261), and the tools' `onBack` is `go(toolFrom.current)` (:4979, :4985, :5402, :4914, :4980, :4983). Mixer goes through `openMixer` → `mixerFrom` (:2513, :4913).
- `sideNav('log')` (:3847) only opens the practice-log overlay and does not leave the screen at all.
- On HEAD, a path tech run → Sidebar › Metronome → Back reopens Drills with the queue and the step intact.
- Under v21, `clearExitState()` nulls `drillFrom`, `chartQueue`, `pathTech` and `pendingStep`. Drills then reopens bare and the step can never be credited.
- The same holds for a path lick step (`measuredStep`) and for a checkpoint's technique part (`checkTech`).
- This is the desktop twin of round 20's R1(ii).

**Fix (one sentence in §4.2.1).** `sideNav` / `onPalette` call `clearExitState()` only when:
- `routeRef.current ∈ TAKE_ROUTES`; and
- the target is not a tool detour (the `go()` :1261 set, `mixer`, `learned`), not the `log` overlay, and not another take screen.

Add a fixture, `tv-sidebar-tool-keeps-run`: a path tech run → Sidebar › Metronome → Back resumes the queue; the step is credited at its end.

### R2. The dated target re-scores the change week (DA measured it: 24 → 0)

**The rule as written.** §4.2 says a change "appends an entry effective **from the week it is made**" (`from: <week start date>`), and claims "a pace change never re-scores history".

**Why that fails.** `weekCovers` (streak.ts:73) judges each missed day of a week against that week's target. Applying the new target to the whole change week turns that week's already-past rest days into misses.
- DA v12's harness (`tests\streak13.test.ts`, `DATEMODE=week`; DA:1582) measures this: a 1× follower (Mon / Wed / Fri) who steps up to daily on the last day of week 8 drops from 24 to 0 on Monday weeks, and to 1 on Sunday weeks.
- With the past days keeping the old target, every change in both directions leaves the streak and `best` unchanged.
- BADGES v12 (f05ed7ab §1.1) has already copied v21's "each week read with the target in force that week".
- This is a real streak loss for the owner on the first pace change DA's onboarding makes.

**Fix.** The entry is effective **from its day** (`from: <day>`). `weekCovers(days, d, today, targetOn(d))` reads, for each missed day d, the target in force on d. This is DA's default mode, and every direction measured as unchanged. The other option is "from the next week".
- Seed the log on first use. The first append also writes `{ from: <first practice day>, target: <the previous streakWeekly> }`. Otherwise "a device with no log reads today's `streakWeekly` … from the first day" makes the very first logged change re-score all earlier weeks.
- `streakState`'s option becomes a function, `targetOn(day)`. The call at :860 passes `weekTargetOf(streakWeeklyLog)` as if it were one number.

Extend `tv-streak-weekly-dated` with DA's case (A): a change on the last day of a week, in both directions, on both week starts.

### R3. "Most frequent active course" cannot be computed the same way on two devices, and the teacher's streak ignores the weekly target

**(a) The course rule.** The target is "the course with the most `streakDays` days in the last 28 days (ties: `settings.activeCourse`)", and "a new dated entry is appended" when that course changes. That fails in three ways.
- **The inputs have no course.** A row's `course` is local-only: `toRow` (cloud.ts:97–106) does not send it, and `fromRow` does not return it. Three of `streakDays`' four inputs (`stats.days`, `daily`, `g:` days) carry no course at all.
- **So devices disagree.** Two devices compute different "most frequent" courses from the same synced data. Each appends its own entry to the synced settings (a last-write-wins upsert, `pushSettings`), so the target can flip-flop between syncs.
- **The tie-break flips too.** With two courses near 14 / 14 days, every switch of `activeCourse` flips the tie-break, and each flip appends a new entry. Nothing gives the rule hysteresis.
- So "stable week to week" does not hold, and neither does "one streak" across devices.

**(b) The teacher's streak.** The teacher's streak (Q4 rev.: always shown) comes from the server `toneturn_streak`, and the live function has no weekly target and no week start.
- With DA setting `streakWeekly` from the pace (3× → 5), a learner who follows the plan exactly sees an unbroken streak in the app.
- Their teacher, friends and the digest see a streak that resets every week.
- `tv-server-streak-matches-client` (§4.3, §7 phase 0) cannot pass for any learner with a weekly target, and §8's server-streak row changes only the row rule.
- This divergence predates v21, but v21 makes the weekly-target streak canonical and global, so it is now in scope.

**Fix.**
- **(a)** Make the target a recorded choice, not a derived one. An entry is appended only on an explicit pace change or a manual Practice Diary change, with the target of the course whose pace changed. If the owner wants one global number under per-course paces, use a deterministic rule over synced settings only, for example the **lowest** target among the courses with a pace. Nothing derived from local row courses.
- **(b)** Either:
  - the phase-0 results branch of `toneturn_streak` reads `settings.streakWeeklyLog` and `weekStart` from `toneturn_profiles` and ports `weekCovers` (freezes stay client-side, as stated); or
  - the teacher / friend streak line reads a client-reported streak from the student's snapshot.

  State which, and list the weekly target as an expected divergence in `tv-server-streak-matches-client` until it ships.

---

## Minor notes

1. **A `go()` write on a tool detour splits the run's row.**
   - `go('charts')` from Drills (`onImproviseLick`) or from Licks (`onImprovise`) writes the take tally at the detour. Writing is right: the row is not lost.
   - But if the learner returns and leaves the queue with 0 more takes (Back → `drillQueueDone(0, 0)`), `techResult` returns null, and the path branch drops `pendingStep` without calling `notePathResult` (:2602–2611).
   - So the workout block is not credited, even when the measured rule had passed before the detour. HEAD credits it, because the tally still held the takes.
   - Either skip the write on a `toolFrom` detour (and in the route-effect backstop for the same move), or have the path branch call `notePathResult(progress)` when the step's row was already written.
2. **Screen exits that use `history.back()` reach the abandon branch.**
   - `drillQueueDone`'s repertoire branch (`backToRep`, :2595), its `chart` branch (:2675), songs `onBack` (:5147), transcribe-coach with a piece (:4852) and charts `onBack` all go back through history.
   - From a take screen to a non-take route, that runs `clearExitState()`. It is harmless today (their state is already cleared, or does not apply), but it contradicts "never from a screen's own exit".
   - Either state that these are harmless, or have the exit set a one-shot `ownExitRef` that `onHashRoute` honours.
3. **The `confirmedIds` seed source.** `mergeSynced` gets `rows` = server ∪ local, so "seeds from the download" cannot be done from its inputs. Seeding from `rows` would mark a local row confirmed even when its upload failed (now that refused-only no longer throws).
   - Have `syncProgress` return `serverIds`: the downloaded ids plus the ids accepted in this call. Seed from those only.
4. **`refusedIds`' 90-day bound.** It conflicts with "a refused row … leaves at the normal trim".
   - A refused row older than 90 days leaves `refusedIds`. It then reads as unconfirmed and is protected again, within the 500 cap, indefinitely.
   - Either keep refused ids for as long as their row is in `history` (like `confirmedIds`), or trim by "refused at least once".
5. **The `sectionRef` wording.** "Captured … by `onHashRoute` before the address changes" cannot happen, because `location.hash` is already new there.
   - State the invariant instead: `sectionRef` holds the section of the **current** address. `writeTally` reads it, then `go()` / `onHashRoute` update it after acting, on every hash change, including licks → licks tab switches where `r === left`.
6. **The week start beyond `weekCovers`.**
   - `streakState`'s weekly free freeze also keys on `weekOf` (Monday, streak.ts:113–116). Say whether the refill moves to the locale `weekStart` too. It should, as one week everywhere.
   - "The weekly badges (P04 and the others)" and the fixture "Sunday weeks for the streak and P04" should name **P02** (and B01, Best week). P04 is a day count.
   - Copy DA §11.2's definition of `weekStart` into the block (Sunday when the UI language is he or the region is IL, Monday otherwise; synced; changeable), so §4.2 is self-contained.
7. **`streakWeeklyLog` sync.**
   - Name it in `portableSettings`.
   - Say how two devices' appends merge. Today `pushSettings` is a whole-object last-write-wins upsert, so a concurrent append is lost. A union by `from` with the latest entry per `from` is enough.
8. **P04's minutes** (DA:1583). DA v12's pace now writes the minutes, so P04 needs the same dated treatment (`dailyMinutesLog`), or say it is accepted. BADGES v12 keeps "P04 reads today's `dailyMinutes`".
9. **I7b** (DA:1584). The k ≥ 1 state renders "1 of 1" / "2 of 2". Take DA §9.7's "done" at k = n and its zoom-out rows.
10. **Pins.**
    - The header still says "aligned with SPEC-PROGRESS-MODEL v7" and BADGES v11. PM v8 (58ef7831) and BADGES v12 (f05ed7ab) now point to TV v21's §4.2, and PM v8 no longer states `levelTested(c, history, …)`.
    - So §8's PM row is answered. Re-pin in v22.

---

## Round 20 checklist

| Round 20 item | Status in v21 |
|---|---|
| R1 `onHashRoute` abandon test | **Fixed**: the play hash is resolved, and the rule is keyed on the route left. The same class of bug remains for the unqualified Sidebar / CommandPalette abandon exits (R1 here) |
| Minor 1 row rule, `stats.days` | Fixed; piece-coach days are kept |
| Minor 2 trim plumbing | Fixed in structure; the seed source needs naming (minor 3) |
| Minor 3 "refused" | Fixed (SQLSTATE 22 / 23); `refusedIds`' window (minor 4) |
| Minor 4 `practiseThis` / `openBlock` | Fixed (the refs are the `drillFrom` assignments the write must precede) |
| Minor 5 `tallyLessonOf` inputs | Fixed; `sectionRef` wording (minor 5) |
| Minor 6 take screens | Fixed (`encore`; take → take = write, no clear) |
| Minor 7 abandon exits | Listed, but unqualified (R1) |
| Minor 8 0 takes, XP > 0 | Fixed |
| Minor 9 self-contained | Fixed (§4.2.1; `xp-carry` shape and order copied); `weekStart` definition still external (minor 6) |
| Minor 10 cross-spec, refs | Fixed (`pendingStep` :1953, `checkTech` :1967 verified) |

## Self-containment (question 4)

§4.2 / §4.2.1 are self-contained for:
- the kinds;
- test ids and `testsDone`;
- `mergeSynced` and the field map;
- the tally and its routing;
- `xp-carry`;
- the trim.

The streak block still leans on DA for:
- `weekStart`'s definition (minor 6);
- the merge of the dated log (minor 7);
- P04's minutes (minor 8).

## To be clean

1. R1: qualify the Sidebar / CommandPalette clear (take screen left, not a tool, not the log overlay, not a take screen), with its fixture.
2. R2: make the dated target effective from its day, seed the log, and turn `targetOn(day)` into a function.
3. R3: (a) make the global target a recorded choice from synced settings only; (b) decide how the server or teacher streak honours the weekly target.

The minor notes can ride along.

**Verdict: NOT CLEAN.**
