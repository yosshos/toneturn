# Review round 20: SPEC-TEACHER-VIEW v20 (commit c1a941ca)

**Reviewer:** independent. No spec or code was edited. One throw-away vitest file was run and deleted (tech step ids, below).

**How it was checked.**
- Read v20 cold: header, §0.2, §0.5, all of §4.2 (canonical line, `streakDays`, the trim, kind table, A-PM-3 steps 0/0b/5/6, N2, writers, `mergeSynced` 3a–3d with `writeTally` / `clearExitState`, `replaceProgress`, `startupProgress`), §4.3's CHECK row, §7 phase 0 and §8. Then round 19.
- **Code = HEAD plus the three outside changes.** cloud.ts pages the download (`RESULT_PAGE` 500, ordered by `completed_at`, `session_id`). courseStart.ts has `DRILL_PREFIX.keys = !/^(g|b|d|v)-/`. The CHECK migration is live.
- **Files read:**
  - ui/App.tsx: `routeFromHash` / `enterPlay` (:324–344); `onHashRoute` (:634–639); `go` / `openRep` (:1253–1274); `openGenerated` (:1351–1369); `openLessonNow` (:1638–1650); `startCheckTech` (:1869–1878); `openPathStep` (:1949–2023); `practiceMissing` (:2026–2044); `leaveMeasured` (:2075–2089); `techResult` (:2268–2276); `openRepWay` / `runQueue` (:2328–2413); `drillQueueDone` (:2548–2683); `notePathResult` (:2870–2925); `runTargetBlock` / `practiseThis` / `openBlock` (:3540–3682); the Licks / Encore / transcribe elements (:4764–4853); the Drills element (:4994–5069); every `toolFrom` return; every `history.back()`; every direct `location.hash =`.
  - ui/LicksHead.tsx (`LicksRoute`, the tabs' `location.replace`), ui/licksHub.ts, ui/practiceRoutes.ts.
  - storage/progress.ts `applyResult` (:866–908), `addSessionStats` (:1568–1579), `practiceDays` / `streakOf` / `gemsOf` (:1587–1609); storage/sync.ts; cloud/cloud.ts `rowCounts` / `toRow` / `syncProgress`; engine/courseStart.ts (:154–212); engine/practiceLog.ts.
- **Live DB, read-only** (catalog and aggregates only):
  - `toneturn_lesson_results_lesson_id_check` is `^((log|tech):)?[a-z0-9]+(-[a-z0-9]+)*$` and ≤ 40. The other CHECKs are unchanged.
  - Rows: 42, none `tech:%` or `log:%` yet.
  - Of the phase-0 functions, only `toneturn_streak` exists. `toneturn_result_kind` and `toneturn_test_of` do not yet, as the spec expects.
- **Tech step ids, verified by running `stepCatalogue()`:** 1,815 distinct `tech:*` ids out of 3,079 steps; max length 20; 0 fail the new CHECK.
- **Other specs:**
  - SPEC-BADGES v9 (3d162874): header, D17, D19, D20, §1.1, step 5, §10.
  - BADGES v10 (af1d0ba8, now committed) and REVIEW-BADGES round 10, for TV-side notes.
  - SPEC-PROGRESS-MODEL v7 (085c8743): :732–889, A-TV.
  - SPEC-DAILY-ALLOCATION v11 (fcb4dde9): §8, DA-STREAK-1, §9.7 note.

## Verdict: NOT CLEAN (one blocker, small to fix)

**What holds.**
- **The split is right where round 19 said it broke.**
  - A path tech step finished through its queue keeps `pendingStep` for `notePathResult`. `go('path')` only writes, `techResult` already zeroed the tally, and `routeRef` = `path` matches the hash. So the workout credit survives.
  - `startCheckTech` (technique-only checkpoint) and :1984 / :2013 / :2042 keep the state their callers set.
  - An in-app Back from a tool detour (`go(toolFrom)`) resumes the queue.
- **R2 is fixed live.** The constraint matches the spec exactly, and every ladder id fits.
- **`tallyLessonOf`'s values match the real writers** (:2571, :2598, :4776, :4833, :2079, :5146).
- **The other round-19 notes are fixed:**
  - `bookResult`'s reward skip comes before the `xpCounted` branch;
  - `repOpen` of kind `drill` is cleared;
  - `onFullPractice`'s row is stated;
  - the 1,000-XP split, PM and DA are flagged in §8.
- **`levelTested(c, testsDone, drillStartFamilies)`** is a clean replacement for courseStart.ts:208. The setter's legacy clauses are stated. The epoch case is stated in §0.5, and it is correct: `replaceProgress` rebuilds from local rows only, and `mergeSynced` heals a signed-in device.
- **The trim is sound in principle.**
  - The cap of 500 unconfirmed rows plus the 100 trim gives ≤ 600 rows.
  - No history reader breaks with more than 100 rows. I checked every `history.length`, `slice` and `[0]` use, `lastRealResult`, `sessionsSince`, `courseHasProgress` and the workout memo at :2989.
  - It fixes the signed-out loss that BADGES v9 :344 describes.

---

## Blockers

### R1. `onHashRoute`'s abandon test fires on normal flows. As written ("acts only when `routeFromHash()` differs from `routeRef`"), `clearExitState()` runs (i) every time a lesson or game opens on `#/play`, which skips every checkpoint's technique part, and (ii) on a browser or OS Back out of a tool detour, which discards the run that §4.2 says must resume.

**Evidence.**

**(i) The `#/play` mismatch.**
- `routeFromHash()` has no entry for `lesson`, `game` or `duelplay`; `play` maps to `'home'` (App.tsx:343; a script diff of the `Route` union against the list gives exactly `duelplay`, `game`, `home`, `lesson`).
- HEAD's `onHashRoute` handles this itself. On the play hash it keeps `r` when `r` is `lesson`, `game` or `duelplay` (:636). The spec's comparison does not.
- So `openGenerated` (`enterPlay()` :1367, then `setRoute('lesson')` :1368, which sets `routeRef = 'lesson'`) fires a `hashchange` for which `routeFromHash()` = `'home'` ≠ `'lesson'`. The same happens at :1648–1649, :4457–4458 and :5462–5463, and when `go('lesson' | 'game')` sets `/play` (:1265).
- `clearExitState()` then runs, and it is not limited to take screens ("onHashRoute when the hash route differs from routeRef").
- **The concrete loss is a checkpoint with questions.**
  - `openPathStep` sets `checkTech` (:1967) and opens the questions with `openGenerated` (:1969). The play-hash event nulls `checkTech`.
  - At the end, `notePathResult` finds `checkTech.current?.id !== ps.id` (:2909). It records the checkpoint from the questions alone (:2917), and never offers "Technique part" (:3815).
  - This is every unit checkpoint that has ≥ 2 question steps and technique levels, in every instrument course. HEAD runs both parts.

**(ii) The tool-detour Back.**
- The Drills screen's Improvise lick (:5002–5007) and the other `toolFrom` routes push a new hash entry.
- An Android, iOS-swipe or browser Back from the tool returns to `#/drills`. `routeFromHash()` = `'drills'` ≠ `routeRef` = `'charts'`, so `clearExitState()` runs.
- It clears `drillFrom`, `chartQueue`, `pathTech` and `pendingStep`. Drills then reopens bare (`drillQueue` :2544 yields `undefined`), and the step can never be credited.
- HEAD keeps all of it. 3c says a `toolFrom` detour must never clear ("so Back resumes the run", never-lose-progress), but the detour's return through history reaches exactly the branch that clears.
- `tv-tool-detour-keeps-run` passes only for the in-app Back.

**Fix (3c, two sentences).**
- **Resolve the hash the way `onHashRoute` already does.** The play hash resolves to `routeRef.current` when that is `lesson`, `game` or `duelplay`, and to `routeFromHash()` otherwise.
- **Key both helpers on the route being left.** `onHashRoute` calls `writeTally()` only when `routeRef.current` is a take screen and the resolved route differs. It calls `clearExitState()` only when, in addition, the resolved route is **not** a take screen. Leaving a tool, a lesson or the path never clears; Back out of a take screen to anything else still does.
- **Fixtures:**
  - `tv-checkpoint-questions-then-tech`: a unit with ≥ 2 question steps and a technique part; the questions pass and "Technique part" opens the queue;
  - extend `tv-tool-detour-keeps-run` with an OS / browser Back from the tool.

---

## Minor notes

1. **The `streakDays` block and `stats.days` disagree on the row rule.**
   - **The date gate.** The block says row days count "except `reward`, `test` and `self`". §8 (:1444) and HEAD (progress.ts:1591, :1574) gate the `log:*` exclusion on `MEASURED_STREAK_FROM` (2026-11-15). That date is before `PROGRESS_CUTOFF` (2026-11-24), so the gate is moot. Say so in the block, or drop it from §8. This is BADGES round 10's m10.
   - **The `stats.days` claim.** The block says `stats.days` "holds the day of every applied row". It does not: `addSessionStats`' `counts` (:1574) excludes every `log:*` row, `piece-*` included, and every XP-only row.
     - Since the block counts `piece-*` rows, a piece-coach day counts while its row is in the window, then falls out of the streak (and P01's `best`) once it leaves the window.
     - State that `addSessionStats`' `counts` uses **the same rule** as the block: not `reward`, `test` or `self`, and a session `log-*` row is `self` whatever its lesson id.
2. **The trim's plumbing is unstated.**
   - `applyResult` is pure and shared by `rebuildProgress` and `replaceProgress`, and the trim at :897 has no access to a KV set.
   - Say where the trim runs: `confirmedIds` passed in, or a `trimHistory(p, confirmed)` step in `updateProgress` / `mergeSynced` / `replaceProgress`.
   - Say that `confirmedIds` is seeded from the download **before** the rebuild trims. Otherwise a rebuild over more than 600 server rows keeps 500 old rows that look unconfirmed.
   - Also:
     - `uploadPending` "records the confirmed ids" (:1020) should name `confirmedIds` beside `uploadedIds`;
     - `startupProgress` step 2 should say whether an epoch bump keeps `confirmedIds`. It should keep it: the kept rows are on the server;
     - name the bound on each take's write: up to 600 rows with ≤ 50 items each, only when offline or signed out.
3. **"Refused" needs a definition.** `syncProgress`'s one-row retry (cloud.ts:151–154) counts **any** error as a skip: a network drop, a timeout or an expired session.
   - Since a refused row loses its trim protection, a flaky retry over a long offline backlog could mark good rows refused. The trim then drops them, with their XP, at the next rebuild.
   - Define refused as a constraint violation only (SQLSTATE class 23 or 22).
   - State that a refused row's XP and aggregates leave at the next rebuild after its trim.
4. **Some session starts run while a take screen is open.** `practiseThis` → `runTargetBlock` (:3551–3554), `openBlock` (:3599–3602, :3640–3642, :3675–3677) and the Drills `onPractiseThis` all set `drillFrom` **before** the reset line.
   - So `writeTally()` "in place" labels the old takes by the new session: an assigned run is written as `technique`, and a repertoire drill run takes the `techResult` fallback and its piece credit is lost.
   - Call `writeTally()` first in `practiseThis` and `onPractiseThis`, as `onFullPractice` does.
5. **`tallyLessonOf`'s inputs.**
   - `licksMode` does not exist in App. The section lives in `LicksRoute`, read from the hash (`licksSectionOf`).
   - In `onHashRoute`, `location.hash` is already the new address.
   - The route effect (c) sees the **new** route, so a take that finishes during the Licks unmount would be labelled `technique`.
   - Pass the route being left, and the section read from the hash before the change: a `prevRoute` ref, or the section captured in `go()` / `routeRef`.
6. **The take-screen set and take-to-take moves.**
   - Encore's own links set `#/encore/…` (Encore.tsx:71, :476). `routeFromHash` maps these to route **`encore`**, so name it in the take-screen set.
   - The Licks "Ear steps" tab (`location.replace('#/licks/transcribe')`, LicksHead.tsx:48) switches the route to `transcribe-coach`. So "switching Licks sections keeps the route" is false for that tab. Under v20 it also clears `measuredStep`, so a path lick or transcription step is lost after a tab round trip.
   - Treat a move between two take screens as a section switch: write only, no clear. This follows from the R1 fix.
7. **The abandon-exit list.**
   - The bottom `TabBar` renders only on tab routes (:5493), so it is never on a take screen.
   - The real menu exits from a take screen are the desktop `Sidebar` `sideNav`, its profile `go('settings')` (:3947), and `CommandPalette` `onPalette` (:3945). Name them.
   - `enterPlay` is module-scope (:328), so it cannot set `routeRef`. The `setRoute` lines after it already do.
8. **`writeTally()` at 0 takes.** With 3c's Licks `onUsed` rule (round 18 minor 6), `drillSessionXp` can be > 0 with 0 takes. Say whether `writeTally()` zeroes it in that case.
   - If it does, the XP stays as an orphan in `openTakeXp`, on that device only.
   - If it does not, the XP rides on the next session's row.
   - Either is consistent; the 14 sites' `drillSessionXp = 0` lines depend on the choice.
9. **Is §4.2 self-contained?** Mostly.
   - The `xp-carry` row shape lives only in §0.5 (:418). So does the order "SQL reward set migrated before the companion-writing client": §0.2 says "§0.5, §4.3", but §4.3 does not have it. Copy both into 3c, which the canonical line names.
   - `writeTally` / `clearExitState` sit inside the `mergeSynced` table cell (3c). They would be easier to point at as their own sub-heading.
10. **Cross-spec.**
    - **PM v7** still states `levelTested(c, history, drillStartFamilies)` (:795), B14's "needs `test` rows" (:862) and a TV v17 pin. That is PM v8's job (§8 asks).
    - **BADGES v10** (af1d0ba8) already points to the v20 names, the trim and `testsDone`, and is consistent. Its round-10 m10 is note 1 here.
    - **DA v11** still pins TV v17 / BADGES v7 for `streakDays`. §8 asks; this is not a conflict.
    - **Line refs drift by 2–3.** 3c cites `pendingStep` :1955 and `checkTech` :1964; HEAD has them at :1953 and :1967.

---

## Round 19 checklist

| Round 19 item | Status in v20 |
|---|---|
| R1 exit-state clear too broad | **Fixed for `go()`, the route effect, the session starts and the screens' own exits.** The `onHashRoute` trigger is still too broad (R1 here: the `#/play` mismatch and the history Back from a detour) |
| R2 `tech:` ids refused | **Fixed live.** The constraint was verified, and all 1,815 ids pass (max 20) |
| R3 §4.2 as canonical home | **Fixed.** The `streakDays` block and the canonical line are there. The date gate and `stats.days` rule need aligning (minor 1); the `xp-carry` shape is still in §0.5 (minor 9) |
| Minor 1 `tallyLesson` | Fixed in values. Its inputs need stating (minor 5) |
| Minor 2 `onHashRoute` refs | The refs are fixed. The comparison rule is R1 here |
| Minor 3 `bookResult` reward skip | Fixed (N2, §7) |
| Minor 4 `testsDone` | Fixed: the signature, the setter, App.tsx:3808, the epoch case in §0.5, and B14 flagged |
| Minor 5 BADGES D20 split | Flagged. BADGES v10 has applied it |
| Minor 6 `repOpen` | Fixed |
| Minor 7 `onFullPractice` row | Fixed |
| Minor 8 `xp-carry` order | In §0.5 only; §0.2 also claims §4.3 (minor 9) |
| Minor 9 pins | Fixed (PM v7, BADGES v9, DA v11, HEAD 3d162874; `src/` unchanged) |
| Minor 10 DA source | Flagged in §8 |

## To be clean

Make R1's two-sentence change to 3c: resolve the play hash, and key `writeTally()` / `clearExitState()` in `onHashRoute` on the route being left. Add its two fixtures. The minor notes can ride along.

**Verdict: NOT CLEAN.**
