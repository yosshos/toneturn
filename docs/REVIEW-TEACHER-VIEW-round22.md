# Review round 22: SPEC-TEACHER-VIEW v22 (commit bb881841)

**Reviewer:** independent. No spec or code was edited.

**How it was checked.**
- Read v22 cold: header, §0.2, §0.4, §0.5, all of §4.2 (canonical line, `streakDays` and the dated target, the reported streak, the trim, kinds, A-PM-3, N2, writers, `mergeSynced`, `replaceProgress`, `startupProgress`, prompt upload), **§4.2.1**, §4.3's reader rows, §4.4's device identity, §8. Then round 21.
- **Code = HEAD bb881841**; `src/` last changed at 1c82cbd4 (0.150.3).
- **Files read:**
  - ui/App.tsx: `onHashRoute` (:634–639); the settings pull / merge (:728–749) and `updateSettings` → `pushSettings` (:966–978); `gems` (:550); `toolFrom` and `go` / `openRep` / `backToRep` (:1226–1283); `startCheckTech` (:1869–1878); `openPathStep` (:1949–2016) and `openPathTech` (:2030–2043); `onGroove` (:2300–2306); `openRepWay` / `repAction` / `runQueue` (:2328–2433); `openMixer` (:2512–2516); `drillQueue` / `drillQueueDone` (:2543–2683); the taste / real starts (:2710–2752); `notePathResult` (:2870–2925); `techResult` (:2268–2276); `leaveMeasured` (:2075–2089); `onPalette` / `sideNav` (:3828–3850); Sidebar / CommandPalette / TabBar renders (:3944–3947, :5493); the Licks element (:4795–4820); transcribe-coach (:4845–4853); drums improv (:4855–4868); charts (:4932–4965); Drills (:4995–5075); songs `onBack` (:5145–5148); every tool `onBack`.
  - engine/streak.ts (whole file); storage/progress.ts `mergeCloudSettings` (:550), `practiceDays` / `streakOf` / `gemsOf` (:1587–1610); cloud/cloud.ts `toRow` / `fromRow` / `syncProgress` / `pushSettings` / `pullSettings`; storage/snapshots.ts `recordSnapshotNow`; the other `weekCovers` / `gemsOf` callers (PracticeDiary.tsx:311, Lesson.tsx:241–242).
- **Live DB, read-only** (catalog and aggregates only):
  - Functions that call `toneturn_streak(`: `toneturn_digest`, `toneturn_due_reminders`, `toneturn_friends`, `toneturn_my_classes`.
  - `toneturn_due_reminders` uses `toneturn_streak` both to gate the push and as the number in it (`x.st > 0`, `x.st >= 3`, and the returned `streak`).
  - `toneturn_progress_snapshots` is `(user_id, day, data jsonb, updated_at)`. It has 8 rows. Their `data` keys are `practised`, `minutes`, `tempo`, `vocab`, `channels`, `status`, `keys`, `day`, `mixTarget`, `chTakes`, `level` and `chMinutes`. None has `streak` or `dev`.
  - Profiles: 3. None has `streakWeekly`, `weekStart`, `streakWeeklyLog` or `pace` in `settings`. 2 have `uiLang = he`.
- **Other specs:**
  - SPEC-BADGES v12 (f05ed7ab): header, §1.1 (:403), D19, B10, S02.
  - SPEC-PROGRESS-MODEL v8 (58ef7831): the pointers only.
  - SPEC-DAILY-ALLOCATION v12 (working copy): :32, :61–62, :224, :675, :1150–1152, :1279, :1619–1623.

## Verdict: NOT CLEAN (three blockers)

**What holds.**
- **Round 21's R1 is fixed as written.** A Sidebar or palette move to a tool no longer clears. A path tech run → Sidebar › Metronome → Back reaches `go('drills')` with `drillFrom`, `chartQueue` and `pendingStep` intact, and the memo (:2544) rebuilds the queue.
- **R2 is fixed.**
  - With `weekCovers(days, d, today, targetOn(d))`, each missed day is judged by the target in force on it. A change on the last day of a week leaves that week's earlier rest days as they were, in both directions.
  - A daily → weekly change leaves earlier misses as misses, so their freezes stay spent. A weekly → daily change leaves earlier rest days as rest.
  - The seed closes the "first change re-scores everything" hole, at least on the device that appends (minor 2 covers the gaps).
- **R3a is fixed.** The target is a recorded choice in synced settings, and nothing comes from local row courses.
- **Minor 3 is buildable.** `syncProgress` downloads first, then upserts (cloud.ts:131–158). `serverIds` = the downloaded ids plus the `up` ids whose batch or one-row upsert returned no error. With `ignoreDuplicates`, "no error" means the row is on the server.
- **Minor 5 holds.** The invariant "`sectionRef` = the section of the current address, updated after acting on every hash change" is sound. `location.replace` and `openRep` both fire `hashchange`.
- **Minor 9 is fixed.** I7b now carries all of DA §9.7's states, and none renders "1 of 1".
- **Minor 10 is fixed.** The header pins are current.

---

## Blockers

### R1. Leaving a tool for anywhere but its run writes nothing and clears nothing (rows lost, late or mislabelled; stale step credit)

**The rule as written (§4.2.1, Tool routes).** "Leaving the tool for anywhere but its run is an ordinary exit of the take screen it came from: the tally is still pending and **is written then** (or by the next session start)."

**Nothing in the spec does that.** Every write and clear point is keyed on `routeRef.current ∈ TAKE_ROUTES`:
- `go()` (a);
- `onHashRoute`, where `left ∈ TAKE_ROUTES` is required;
- the route effect, whose `prevRoute` is the tool;
- the `clearExitState()` rule ("only when `routeRef.current ∈ TAKE_ROUTES`").

On a tool, `routeRef` is the tool. So in each of the flows below no write runs and no clear runs. The Sidebar renders on tools (`withSide`, :3827), and the tools' own Back goes to `toolFrom`, so these are all normal flows:
- drills (path tech step A) → Sidebar › Metronome → Sidebar › Home;
- → palette › a topic;
- → OS Back twice;
- → Metronome → Sidebar › Tuner. At :1261, `toolFrom` becomes `'home'` because `metronome` is not in its list, so the Tuner's Back goes home.

**What follows on HEAD's code:**
- **The row is missing, late, or under the wrong id.**
  - The pending takes are written only by the next session start, which may be days later. `techResult` stamps `completedAt: new Date()` (:2275), so the session lands on the wrong day for the teacher, the streak and the week.
  - Or the row is never written, if the app is closed or reloaded first. v21 wrote the row at the detour, so v22 turns a safe case into the "crashed or reloaded" loss of §0.5, from an ordinary exit.
  - Worse, (f) puts `writeTally` "**in place**" of the bare reset. At most of those sites the new session's state is assigned **before** the reset line:
    - :2037–2041: `pendingStep` = step B and `drillFrom = 'path'`;
    - :1874, :1982, :2302, :2337, :2409, :4863: `drillFrom`;
    - :2340: `repOpen`, which is assigned *after* the reset, so the old one is read.

    So run A's takes are written as `tech:<B>`, `checkpoint-tech`, or through the repertoire branch. Before v22 the tally was always 0 there, because every exit from a take screen wrote it. The tool deferral is what makes it non-zero.
- **The exit state is stale.** `pendingStep` (kind `tech`), `measuredStep`, `checkTech`, `drillFrom` and `chartQueue` survive.
  - `notePathResult` (:2877–2880) then credits step A's workout block from an unrelated lesson (`workoutCreditsStep` reads drill items, not the row).
  - A bare Sidebar › Technique reopens A's queue: `drillQueue` sees `drillFrom === 'path'` with `chartQueue`.
  - `leaveMeasured` reports a later Licks session's stars to the old lick step.

  This is the HEAD bug that `clearExitState()` exists to fix. *(The missing clear also existed in v21, which wrote but never cleared on tool → elsewhere; the missing write is new in v22.)*
- **It also merges rows** when the learner moves tool → another take screen. For example, drills → Metronome → Sidebar › Licks: the drill run's takes continue into the Licks row, labelled `licks`.

**Fix (a few lines in §4.2.1).**
- Keep a **`detourRef = { from: <take route>, section }`**, set when `go()`, `onHashRoute` or the route effect moves take → `TOOL_ROUTES`.
- Clear it when the learner arrives back at `detourRef.from`.
- On any route change from a tool route to a target that is **not** `detourRef.from` and **not** another tool:
  - call `writeTally(detourRef.from, detourRef.section)`;
  - then, when the target is not a take screen and no `ownExitRef` is set, call `clearExitState()`;
  - then drop the ref.
- Apply the same rule in `sideNav` / `onPalette` / `onWhere` / `onTodayScreen`: "the take screen being left" = `routeRef` if it is a take screen, else `detourRef.from`.
- Move (f)'s `writeTally()` to the **first statement** of each session start, as (e) already does. Also state the invariant "the tally is 0 at every session start except after a crash" and guard it with a test.
- State in §0.5 that a reload or close **on a tool** during a detour loses the run's row, like a crash. The alternative is round 21's other option: keep v21's write at the detour, and have the path branch call `notePathResult(progress)` when the step's row was already written.
- Fixtures:
  - `tv-tool-detour-abandon-writes-and-clears`: path tech run → Sidebar › Metronome → Sidebar › Home writes one row on the day of the exit, labelled `tech:<A>`, and a later unrelated lesson credits nothing;
  - `tv-tool-to-other-take-screen`: drills → Metronome → Licks gives two rows;
  - `tv-session-start-after-detour-label`: the old takes keep the old label.

### R2. The reported snapshot streak has no reader contract: it goes stale forever and has no row, precedence or bound

**The rule as written (§4.2, Reported streak).** "The student's device writes `streak: { cur, best, at }` into its synced snapshot … The teacher, friends and the digest show that value."

**Why that fails.**
- **It is stale with no end.**
  - Snapshots are written only after a session end: `installSnapshotRecorder` schedules on each ledger booking, and `recordSnapshotNow` writes only `days[today]` (storage/snapshots.ts:103–108). Live, the table holds one row per (user, day).
  - So a student who stops practising leaves their last practice day's `cur` in place. The teacher, friends and the parent digest show "12-day streak" for weeks after it broke.
  - The plain server streak at least decays to 0. Nothing in §4.2, §4.3 or §8 says which row is read, or when a reported value expires.
- **There is no precedence across devices.** Two devices write the same (user, day) row. §4.4's per-device `dev` entries cover minutes, but `streak` is a single top-level field, so the last push wins.
  - A phone that was offline computes `streakDays` before its `runSync` has merged the laptop's rows. Its `stats.days`, `daily` and `g:` days are device-local in any case.
  - So it can write a lower `cur` with a newer `at`, and the teacher sees the lower number. The fixture `tv-server-streak-matches-client` compares against "the client's `streakState`", but there are two clients.
- **There is no bound or reader change.**
  - The §4.2 bounds table (the server "clamps every teacher-visible number") has no `streak` row.
  - §4.3's `my_classes` / `friends` / `digest` rows still list the friend-floor `streak` with no change.
  - Nothing says whether the reported value reuses the existing `streak` output field (which old teacher clients read) or a new one.
  - The live `toneturn_due_reminders` reads `toneturn_streak` for its gate and for the number in the push. §8 lists it as a reader, but R3b keeps it on the fallback, so a weekly-target learner gets "streak at risk" pushes on rest days, quoting a streak the app does not show.

**Fix.**
- The device writes **`dev[id].streak = { cur, best, aliveThrough, at }`**, where `aliveThrough` is the last local day on which `cur` still holds with no further practice. The device knows this from the walk: the rest days the current week's target still covers, plus the freezes and fermatas in hand.
- The server reader takes the **newest snapshot day**, and among its `dev` entries the max `cur` (device-local days only add days).
  - It shows `cur` while the student's today ≤ `aliveThrough`.
  - After that it shows the fallback `toneturn_streak`, or omits the clause (no discouraging zero).
- Clamp `0 ≤ cur ≤ best ≤ 3 650`.
- Name the output field (keep `streak`, so old teacher clients show the new value).
- Add §4.3 rows for `friends`, `my_classes`, `teacher_student`, `digest` and `due_reminders`, or state that reminders stay on the fallback and accept it in §0.5.
- Fixtures: `tv-reported-streak-expires` (no practice after `aliveThrough` → fallback) and `tv-reported-streak-two-devices` (the stale device does not lower it).

### R3. The `streakWeeklyLog` merge cannot work through the current settings sync, so two devices compute different streaks

**The rule as written.** "Two devices' logs merge as the union of entries by `from` … `pushSettings`' whole-object upsert therefore never loses a concurrent append."

**Why that fails on HEAD.**
- `pushSettings` upserts this device's whole `portableSettings(s)` (cloud.ts:162–165). It runs on any synced change (App.tsx:974), with no read first.
- `pullSettings` runs **once**, on sign-in or start (the effect at :728, deps `[user, runSync, localSettingsLoaded]`).
- `mergeCloudSettings` is `{ ...local, ...remote }` (progress.ts:551). Only `purchases` is unioned (:739–740), and the union is pushed back only when the copy is `stale` (:744).

So:
1. Device A appends E (a pace change) and pushes.
2. Device B, started earlier, changes any setting and pushes its object without E. **The server loses E.**
3. A keeps E only if `mergeCloudSettings` gains a union (the spec does not say so). Even then, A pushes again only on its next change.
4. Until that happens, B and every new device read the older target for the days after the change. The owner's rest days count as misses there, and B's streak breaks while A's does not.

With R2's "last push wins", the teacher may see B's broken streak. The same holds for `dailyMinutesLog` (P04).

**Fix.**
- Union both logs **in `mergeCloudSettings`**, like `purchases`: by `from`, the later `at` winning.
- After a pull whose union added a local entry the remote lacked, push the merged object.
- Make the append a **read-merge-write**: `pullSettings` → union → `pushSettings`, or a small server RPC that does `jsonb` union on `streakWeeklyLog` / `dailyMinutesLog`. That way a stale whole-object push cannot drop an entry.
- Fixture `tv-streak-log-merge` already names the case. Extend it to "B pushes an unrelated setting after A's append; A and B then show the same streak after one restart each".

---

## Minor notes

1. **`ownExitRef` hygiene.**
   - It is set "first", but `backToRep` takes `history.back()` only when `h && location.hash !== h` (:1281). Songs and transcribe-coach fall back to `openRep` / `go` otherwise. On the fallback, nothing consumes the one-shot, and a later Android Back abandon skips its clear.
   - The `chart` branch's `history.back()` lands on `charts`, a tool route, where the stated `onHashRoute` branch (which needs `r ∉ TOOL_ROUTES`) never reaches the consume.
   - Fix: set it **immediately before** `history.back()` only; `onHashRoute` consumes it on **every** `hashchange`; `go()` resets it.
2. **Seeding edge cases.** "From the first practice day" depends on the device, because `streakDays` has local-only parts. DA's onboarding sets the pace before any practice day exists. Days before the earliest `from` (rows that arrive later from another device) have no target: `targetOn` returns nothing. Seed `from` as `PROGRESS_CUTOFF` (or `0000-01-01`), or define `targetOn(day < first.from) = first.target`.
3. **`weekStart` is changeable but not dated.** Changing it shifts every past week's boundaries, both for the weekly-target weeks and for the free-freeze refill. So it re-scores history, the very thing R2 of round 21 removed.
   - The same happens once at release for he / IL users. Two of the three profiles are `he`, and the freeze refill moves from Monday to Sunday.
   - Either date it like the target, or accept it in §0.5. For daily streaks (all live profiles) only the refill moves, a one-off ±1 freeze.
4. **Signatures and call sites.**
   - `weekCovers(days, d, today, targetOn(d))` has no `weekStart` argument. Write `weekCovers(days, d, today, targetOn(d), weekStart)`.
   - Name the other callers:
     - PracticeDiary.tsx:311 (`weekCovers` with one target, Monday weeks);
     - Lesson.tsx:241–242 (`gemsOf` with **no** target, so the lesson-end milestone toast already disagrees with the visible streak on HEAD).

     Both must pass `{ targetOn, weekStart }`, or "one call, so the streak shown and P01 never disagree" does not hold.
5. **The `refusedIds` leftover.** The prompt-upload hygiene still says "**Both sets** keep only ids of rows ≥ the cutoff and from the last 90 days" (§4.2, :1064). That is round 21's minor 4, and it contradicts the v22 trim rule ("for as long as its row is in `history`"). Scope the 90 days to `uploadedIds` only. There is also a typo at :893: "It it is no longer protected".
6. **`charts` is listed as a tool but hosts sessions.** From an Improvise detour, `onDrill` (:4950) sets `drillFrom = 'chart'` and a new `chartQueue` with no reset. Under the deferral, the path run's pending takes continue into the chart drill row (`technique`), and `pendingStep` stays as kind `tech`.
   - Make `onDrill` a session start with `writeTally()` first, or exclude `charts` from `TOOL_ROUTES` when it is entered as a session.
   - `TOOL_ROUTES` should also name `vocal` explicitly. It is in :1261's set and in the "never" list, but the parenthesis omits it. `learned` is already in :1261.
7. **Same-route starts on a take screen.**
   - `sideNav('placement')` from drills runs `openTechTest` → `go('drills')` with `r === left`, so nothing writes. The path run's takes then mix into the post-test `techResult` in `onBack`, and `pendingStep` survives.
   - `onPalette`'s `topic` hit calls `openTopic` directly, so the order of its clear against `openTopic`'s own state is unstated.
   - One line each: `writeTally()` + `clearExitState()` first.
8. **Two devices, by design.** `streakDays`' local parts (`daily`, `g:`, local `stats.days` marks) already make device streaks differ, as §4.2 states. With a reported streak that is now the canonical social number, R2's max rule is the stated resolution. BADGES B10 ("two devices … derive the same keys") should carve out P01 / P02 accordingly.

---

## Round 21 checklist

| Round 21 item | Status in v22 |
|---|---|
| R1 Sidebar / palette clear on a tool detour | **Fixed** for the detour and its return; the exit *from* the tool is unhandled (R1 here) |
| R2 change week re-scored | **Fixed** (`targetOn(day)`, seeded); seed edge cases (minor 2) |
| R3a derived course target | **Fixed** (recorded choice, synced settings only) |
| R3b teacher streak vs weekly target | **Decided** (reported value), but no reader contract or freshness (R2 here) |
| Minor 1 tool detour splits the row | Deferral adopted; it causes R1 here |
| Minor 2 `history.back()` exits | `ownExitRef` added; one-shot hygiene (minor 1) |
| Minor 3 `confirmedIds` seed | **Fixed** (`serverIds`; buildable) |
| Minor 4 `refusedIds` window | Fixed in the trim block; stale "90 days" line at :1064 (minor 5) |
| Minor 5 `sectionRef` | **Fixed** (invariant) |
| Minor 6 week start | Fixed (definition, refill, P02 / B01); `weekCovers` argument and call sites (minor 4); changeable `weekStart` (minor 3) |
| Minor 7 sync | Stated, but not workable on HEAD's settings sync (R3 here) |
| Minor 8 P04 minutes | **Fixed** (`dailyMinutesLog`, `minutesOn`); same merge gap (R3) |
| Minor 9 I7b | **Fixed** |
| Minor 10 pins | **Fixed** |

## Consistency

- **SPEC-BADGES v12** still says "each week read with the target in force that week" (§1.1 :403) and "P04 reads today's `dailyMinutes`". §8 relays both to v13, together with `TOOL_ROUTES` / `ownExitRef` and the reported streak. Add R1's `detourRef`, R2's `aliveThrough` / max rule, and R3's merge site to that list.
- **SPEC-DAILY-ALLOCATION v12** points to TV v22 §4.2 throughout (:61, :224, :675, :1279, :1619), and its `weekStart` definition (:1150) matches the copy. Its "changeable" `weekStart` is minor 3.
- **SPEC-PROGRESS-MODEL v8** points to §4.2, with no conflict.

## To be clean

1. R1: handle the exit from a tool (`detourRef`: write with the take screen's label, then clear on abandon). Put `writeTally()` first at every session start. Accept a reload on a tool in §0.5.
2. R2: give the reported streak a reader contract: a per-device entry, the max over devices, `aliveThrough` expiry, a bound, the output field name, and the readers in §4.3 (or due-reminders accepted on the fallback).
3. R3: put the log union in `mergeCloudSettings`, and make the append a read-merge-write (or a server union), so a stale whole-object push cannot drop an entry.

The minor notes can ride along.

**Verdict: NOT CLEAN.**
