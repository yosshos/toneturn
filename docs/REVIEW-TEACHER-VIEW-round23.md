# Review round 23: SPEC-TEACHER-VIEW v23 (commit 2a5af9bd)

**Reviewer:** independent. No spec or code was edited.

**How it was checked.**
- Read v23 cold: header, §0.2, §0.5, §4.2 (the `streakDays` block, the dated logs, the reported streak, the bounds table, the trim and prompt-upload hygiene), all of §4.2.1, §4.3's reader row, §4.4's `dev` unit, §8. Then round 22.
- **Code = HEAD.** `src/` is still at 1c82cbd4 (0.150.3). Later commits are docs only (BADGES v13.1 89afd4d0, review files).
- **Files read:**
  - ui/App.tsx: `onHashRoute` (:634–639); the settings pull (:728–749); `updateSettings` → `pushSettings` (:962–978); `gems` (:550); `go` / `openRep` / `backToRep` (:1252–1283); `toolFrom` (:1226, :1261, and every assignment); `openGenerated` / `openLessonNow` (:1355–1369, :1638–1650); `openTopic` (:1436); `openPathStep` (:1975–2016); `leaveMeasured` (:2075–2089); `drillQueue` / `drillQueueDone` (:2543–2683); `notePathResult` (:2870–2925); `onPalette` / `sideNav` (:3828–3850); the Licks element (:4793–4820); transcribe-coach (:4840–4853); charts (:4932–4960); the Drills element's exits (:4995–5075); songs (:5136–5160); vocal (:5406–5446); every tool `onBack`.
  - engine/streak.ts (whole); storage/progress.ts `mergeCloudSettings` (:550), `streakOf` / `gemsOf` (:1599–1606); cloud/cloud.ts `pushSettings` / `pullSettings` (:162–177); ui/PracticeDiary.tsx (:221–233, :311, :690); ui/Lesson.tsx:241–243; engine/achievements.ts:95; ui/Sidebar.tsx (nav ids); ui/Drills.tsx:677 (`onSing`), :1170 (`onVoice`).
- **Live DB, read-only** (catalog and aggregates only):
  - `toneturn_profiles` has a `tz` column, so "the student's today" can be computed.
  - Its only triggers are `toneturn_profile_guard` and `toneturn_profiles_touch`. Neither references `settings`, so there is **no server-side union** of settings keys.
  - Profiles: 3. None has `streakWeeklyLog` or `weekStart` yet.
  - `toneturn_progress_snapshots`: 8 rows for 3 users, newest day 2026-11-29. None has `dev` or `streak`.
- **Other specs:** SPEC-BADGES v13 (e4f321ad) and v13.1 (89afd4d0, now HEAD), with REVIEW-BADGES-round13 m2 and m3; SPEC-DAILY-ALLOCATION v12 (:224, :675, :1150–1162, :1279, :1619); SPEC-PROGRESS-MODEL v8 (pointers only).

## Verdict: NOT CLEAN (two blockers)

**What holds.**
- **Round 22's R1 is fixed for the path it named.** Take screen → Sidebar › Metronome → Sidebar › Home:
  - `leave()` rule 3 writes with `takeLeft()` = `detourRef.from`;
  - `sideNav` is an abandon exit, so `clearExitState()` runs.

  `writeTally()` comes first at all 14 reset sites. The list matches the code (:1876, :1984, :2013, :2042, :2304, :2339, :2411, :2721, :2750, :3554, :3602, :3642, :3677, :4865), and the two writer-internal resets (:2273, :2589) are allow-listed.
- **The route-effect backstop covers the direct `setRoute` sites.** Songs' "Sing" button (Drills.tsx:677 → App.tsx:5157 `openTopic` → `openGenerated` → `enterPlay(); setRoute('lesson')`, :1367–1368) never reaches `leave()`. `onHashRoute` sees `routeRef === 'lesson'`. The backstop's `prevRoute = 'songs'` still writes the row, with the right label. (Minor 6 asks for this to be stated.)
- **Round 22's R2 has a reader contract now:** per device, highest live `cur`, fallback, a clamp, the field name, and the §4.3 row. The due-reminders trade-off is accepted in §0.5. Minor notes 3 and 4 below sharpen it.
- **The union in `mergeCloudSettings` and the re-push after a pull are buildable.** They mirror the existing `purchases` union (:737–744).
- **Round 22's minor notes 1, 2, 5, 6, 7 and 8 are fixed.** Minor 4 is fixed in part (minor 7 here). Minor 3 is fixed, with a transition edge (minor 5 here).

---

## Blockers

### R1. Two kinds of exit write the row but leave stale exit state. Later rows get the wrong label, and the wrong step gets credit.

**The rule as written (§4.2.1).**
- `clearExitState()` runs only on the listed abandon exits, and "only when … the target is not a take screen".
- It runs "**Never** from `go()` in general".
- "A move between two take screens is a section switch (write, no clear)."

**Hole (a): a tool's own Back.**
- Every tool's Back is `go(toolFrom.current)` (Tuner :4979, Metronome :4985, Chord finder :4980, Slow down :4914, Drone :5402, Learned :3983, Vocal :5441, charts :4946 by its fallback).
- `toolFrom` is `'home'` whenever the tool was opened from:
  - another tool (`metronome` is not in :1261's list);
  - `songs`, `transcribe-coach` or `encore` (also not in that list).
- So the tool's Back lands on a target that is not `detourRef.from`. Rule 3 then writes the row. But `go()` is never an abandon exit, so nothing is cleared.
- Example: path tech step A (drills) → Sidebar › Metronome → Sidebar › Tuner → the Tuner's Back. This is round 22's own flow 4. v23's fixture covers only Sidebar › Home.
- Example: a transcription path step (`measuredStep` set, :2011) → Sidebar › Metronome → the Metronome's Back.

**Hole (b): an abandon exit to a different take screen.**
- Path tech A → Sidebar › Licks, directly or through a tool.
- A repertoire drill run → OS Back to a Licks address.
- Licks → Sidebar › Technique.
- Each one writes and keeps every exit field.

**What follows on HEAD's code.**
- **Wrong credit.**
  - `pendingStep` (kind `tech`) survives, so the next unrelated lesson's `notePathResult` credits A's workout block and consumes the step (:2877–2882, :2885–2887).
  - A bare Sidebar › Technique rebuilds A's queue (`drillQueue` :2544, `drillFrom === 'path' && chartQueue`).
  - A surviving `measuredStep` gives a later Licks session the old step's `pathLevel`. `leaveMeasured` then records that session's stars on the old step id (:2075–2083).
- **Wrong labels in hole (b).** The Licks session's later rows are mislabelled whenever its exit is an abandon exit (`writeTally`):
  - **Stale `drillFrom = 'repertoire'`:** `writeTally` picks the repertoire branch, `repOpen` is null, and the fallback `techResult('technique', …)` writes the Licks takes as `technique` instead of `licks`.
  - **Stale `drillFrom = 'path'` with `pendingStep.kind === 'tech'`:** `tallyLessonOf` puts the path step id first (:2598's expression), so the row is written as `tech:<A>`.
- This is the bug `clearExitState()` exists to fix. The no-clear exception is needed for only one move: the Licks "Ear steps" tab, licks ↔ `transcribe-coach`, which must keep `measuredStep`.

**Fix (a few lines in §4.2.1).**
1. **Any exit from a detour** (on a tool, `detourRef` set) to a target that is neither `detourRef.from` nor another tool is an abandon, **whoever calls it**, `go()` included. Write, then `clearExitState()` unless an `ownExitRef` is consumed or the target is the licks ↔ `transcribe-coach` pair.
   - Optional UX fix: moving tool → tool keeps `toolFrom`; add `songs`, `transcribe-coach` and `encore` to :1261's list. Then a tool's Back returns to the take screen.
2. **Narrow "a move between two take screens"** to the licks ↔ `transcribe-coach` section switch: write, keep `measuredStep`. Every other take → take abandon exit writes and then clears.
3. **Fixtures:**
   - `tv-tool-chain-back-clears`: path tech A → Metronome → Tuner → the Tuner's Back. One `tech:<A>` row, and a later lesson credits nothing.
   - `tv-transcribe-tool-back-clears`.
   - `tv-take-to-take-clears`: path tech A → Sidebar › Licks → Sidebar › Home. Two rows, the second labelled `licks`; nothing is credited to A.
   - `tv-rep-drill-to-licks-label`.
   - Keep `tv-take-screen-switch-keeps-step`.

### R2. A stale whole-object `pushSettings` from another device still drops log entries. The read → merge → write append does not prevent it.

**The claim (§4.2).** "Every append is **read → merge → write** … so a stale whole-object push from another device cannot drop an entry."

**Why that fails on HEAD.**
- A stale push is not an append. `updateSettings` pushes this device's whole `portableSettings(next)` on **every** synced change (App.tsx:974, also :1050, :1109). It does not read first, and `pullSettings` runs only once per start (:728–748).
- The database has no `settings` union either: the only triggers on `toneturn_profiles` are the guard and the touch trigger.

So the following sequence loses an entry:
1. Device A appends E (a pace change) by read → merge → write. The server now has E.
2. Device B was started earlier, so it pulled before E. B changes any other setting, and its object, which lacks E, **overwrites the server**.
3. E now exists only in A's local settings. It returns to the server only when A **restarts** (pull → union → re-push). B gets it only on a restart *after* that.
4. Until then:
   - B, and every new device, judge the days after the change by the old target, so the owner's rest days are misses there;
   - B's visible streak, P01/P02 and P04 differ from A's.

   If A's storage is evicted first (iOS evicts non-installed web-app storage after about 7 days of disuse), E is **lost for good**.

The same holds for `dailyMinutesLog`, `weekStartLog`, and symmetrically for entries B appended, which A's plain pushes drop. The fixture as written ("A and B show the same streak after one restart each") passes only if A restarts first, so it would not catch this.

**Fix (pick one, one paragraph):**
- **Server union (preferred, atomic).** A dry-run migration adds a `BEFORE UPDATE` trigger on `toneturn_profiles`. It sets `NEW.settings`' `streakWeeklyLog`, `dailyMinutesLog`, `weekStartLog` and `purchases` to the union, by `from` (or `id`) with the later `at` winning, of `OLD.settings` and `NEW.settings`. No client push can then drop an entry.
- **Client.** `pushSettings` itself becomes pull → union of the four keys → upsert, for every caller. A small read–write window remains (accept it in §0.5).

**Fixture.** Change `tv-streak-log-merge` to: "after B's unrelated push, the **server** row still holds E, and B shows A's streak after its next pull, with no restart of A".

---

## Minor notes

1. **`writeTally()`'s default label inputs on a tool.**
   - **The contradiction.** The signature is `writeTally(left = routeRef.current, section = sectionRef.current)`. A session start fired on a tool therefore writes the detour's run with `left` = the tool. Those starts are charts' `onDrill`, and the palette topic hit when it happens on a tool.
   - **The effect.**
     - Licks → "use it in improvisation" (:4807–4811) → `onDrill` writes the Licks takes as `technique`, without the Licks section.
     - §0.2's own line says `onDrill` writes "with its remembered label". `tv-session-start-after-detour-label` would catch this.
   - **Fix.** Default to `left = takeLeft()`, with section = `detourRef.section` when `routeRef` is a tool.
2. **A stale `detourRef`.**
   - **How it goes stale.** A palette topic hit or `sideNav('placement')` on a tool writes and clears, then reaches `lesson` through a direct `setRoute`. Charts' `onDrill` may end the same way. In each case `leave()` never runs, so `detourRef` is never dropped.
   - **The effect.** A later visit to a tool from a non-take screen finds the old `detourRef`. Leaving that tool runs the abandon clear against unrelated state. Example: checkpoint questions passed (`checkTech` waiting) → Sidebar › Metronome → Sidebar › Home clears `checkTech`.
   - **Fix.** Drop `detourRef` whenever `routeRef` becomes a non-tool route, and at every write made from it.
3. **The exact meaning of `aliveThrough`.**
   - **The two readings.** `streakState` holds `count` on an unpractised today (streak.ts:43, :133). So "the last day on which `cur` still holds" read literally is the day **after** the last covered day. With the reader's `≥ today − 1`, that shows a broken streak for one extra day.
   - **Fix.** Define `aliveThrough` = the last day d such that every day ≤ d is practised or covered (rest, freeze, fermata) with no further practice, computed by walking `streakState` forward. The reader shows `cur` while today ≤ `aliveThrough + 1`.
4. **The reported streak's bound, merge and freshness.**
   - **No bound on `aliveThrough`.** Clamp it to ≤ the row's day + 21 (two freezes, seven fermatas, a weekly refill and rest days fit under that). The reader then needs only rows with day ≥ today − 22, which bounds the friends and teacher scans.
   - **Not in §4.4's `dev` unit.** Add `streak` to the field list (:1335) with its own merge: per id, the entry with the larger `at` wins. Component-wise max would keep a stale, higher `aliveThrough` after a pace change. Add it to `tv-projection-whitelist`, and exempt it from the server size trims.
   - **Freshness.** Snapshots are written only after a ledger booking. Re-push `dev[me].streak` whenever `(cur, aliveThrough)` changes: day change, a pace or week-start change, a purchase or repair, a sync.
5. **The `weekStartLog` transition week is undefined.**
   - **The overlap.** `weekOf(d, weekStartOn(d))` per day makes the change week overlap. Monday → Sunday from the next Monday overlaps by a day. Sunday → Monday leaves a 1-day stub, and `weekCovers`' 7-day loop then reads the next week's days.
   - **What it affects.** The free-freeze refill (one extra), P02 and B01 in that week, and DA's `weekIndex` (DA :1162).
   - **Fix.** State the rule, for example: "the new start applies from its first occurrence after the current week ends; the days in between extend the last old week".
   - **Wording.** "From the release week" (:902) contradicts "from the next week".
6. **Small spec inconsistencies.**
   - :903 still says `{ targetOn, weekStart }`; :901 and BADGES v13.1 say `weekStartOn`.
   - `streakWeeklyLog`'s shape (:895) lacks the `at` that the merge rule ("later `at` wins") needs.
   - State that the route-effect backstop also covers the direct `setRoute('lesson')` sites (songs' `onSing` → `openTopic`, :5157), and add a fixture `tv-songs-sing-writes-songs-row`.
   - `sideNav('placement')`'s write-and-clear should sit at the `sideNav` entry, covering all three `findLevel` branches. `openPlacement` and `openVoiceTest` also bypass `leave()`.
7. **Callers of the new `weekCovers` signature.**
   - **Callers.** On HEAD, `weekCovers` is called only at streak.ts:134 (inside `streakState`) and PracticeDiary.tsx:311. The spec's list names `streakOf` / `gemsOf` (App.tsx:550) and Lesson.tsx:241–242, which are `streakState` callers through `gemsOf`; that is fine, but name streak.ts:134 as the main site.
   - **Missed Monday-week sites.** PracticeDiary.tsx:221, :231 (`doneThisWeek`, shown next to the rest-day hint) and :690 use `practiceTime.weekStart(today)`. They need `weekStartOn(today)`, or the diary's "d of n this week" disagrees with the streak.
   - **BADGES's own rule.** achievements.ts:95 (`longestStreak(c.days)`, a daily rule) is BADGES's to align (the Longest-streak record).
8. **BADGES round 13 m3 is unanswered.**
   - **The gap.** `dailyMinutes` is also written by Settings ± (SettingsScreen.tsx:78, :84), `raiseGoal` (App.tsx:3122), `onDailyGoal` (:4506) and :3301. `streakWeekly` is written by the diary's chips (:4728).
   - **Fix.** One setter, `setDated(key, value)`, appends for every writer, with a static guard. Alternatively, `targetOn` / `minutesOn` fall back to the live value for days after the last entry.
9. **Pins and relays.**
   - **BADGES.** It is now v13.1 (89afd4d0, pinning TV v23) and already carries the B10 P01/P02 carve-out, `weekStartOn` and `weekStartLog`. Update the header pin and close §8's "for v14" row.
   - **DA v12.** It still says `weekStart` is "changeable" with no date (:1150), and its `weekIndex` (:1162) uses the live start. Relay `weekStartLog` and minor 5 to DA v13, or "one week start everywhere" (DA :224) breaks after a change.

---

## Round 22 checklist

| Round 22 item | Status in v23 |
|---|---|
| R1 tool → elsewhere wrote and cleared nothing | **Fixed for abandon exits** (Sidebar, palette, OS Back, `onWhere`, `onTodayScreen`). Open: a tool's own Back to `toolFrom ≠ detourRef.from`, and take → other-take abandons (R1 here) |
| R2 reported streak contract | **Fixed** (per device, max of live, fallback, clamp, field, §4.3 row); definition, bound, merge row and freshness (minors 3, 4) |
| R3 log merge through settings sync | Union and re-push **buildable**; the claim "cannot drop an entry" **does not hold** against another device's plain push (R2 here) |
| Minor 1 `ownExitRef` | **Fixed** |
| Minor 2 seeding | **Fixed** (`'0000-01-01'`); `streakWeeklyLog` lacks `at` (minor 6) |
| Minor 3 `weekStart` dated | **Fixed** (`weekStartLog`); transition-week rule (minor 5) |
| Minor 4 signatures | **Fixed** for the named callers; PracticeDiary :221/:231/:690 missed (minor 7) |
| Minor 5 `refusedIds`, typo | **Fixed** (:1084, :913) |
| Minor 6 `charts`, `vocal` | **Fixed** (`onDrill` a session start; `vocal` named); default label on a tool (minor 1) |
| Minor 7 same-route starts | **Fixed**; place it at the `sideNav('placement')` entry (minor 6) |
| Minor 8 two devices | **Fixed** (stated; BADGES v13.1 B10 carve-out exists) |

## Consistency

- **SPEC-BADGES v13 / v13.1.**
  - v13.1 adopts v23 by pointer: `{ targetOn, weekStartOn }`, `weekStartLog`, the reported `streak`, and B10's P01/P02/P04/F20/F21 exception. No conflict.
  - TV's header pin and §8 relay row are behind (minor 9). BADGES m3 is still open (minor 8).
- **SPEC-PROGRESS-MODEL v8.** Pointers only (it pins TV v20 §4.2); no conflict.
- **SPEC-DAILY-ALLOCATION v12 (121ef08a).**
  - The pace → target mapping (:675) matches TV.
  - Its `weekStart` is undated (:1150) and its `weekIndex` (:1162) uses the live start. A relay to DA v13 is needed (minor 9).

## To be clean

1. **R1:** make every exit from a detour to a non-origin, non-tool target an abandon (any caller, `go()` included). Limit the take → take no-clear exception to licks ↔ `transcribe-coach`. Add the fixtures.
2. **R2:** union the three logs (and `purchases`) on **every** settings write: a server `BEFORE UPDATE` trigger (dry-run), or a pull-union-push inside `pushSettings`. Make the fixture check the server row.

The minor notes can ride along.

**Verdict: NOT CLEAN.**
