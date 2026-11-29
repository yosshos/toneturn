# Review round 10: SPEC-TEACHER-VIEW v10 (commit 3d3adee9)

**Reviewer:** independent. No spec or code was edited.

**How it was checked.**
- Read v10 cold, then round 9 to confirm R1–R3 and its 11 minor notes.
- **Code on HEAD 3d3adee9.** `git diff --stat b437d6ca HEAD -- src supabase` is empty, so the spec's citations still apply.
- **Write paths, re-grepped across `src/`:** `saveProgress`, `putProgress`, `kv.set('progress'`, `defaultKV().get('progress')`, every `store.<method>(` call (counted per method), every `applyResult(` caller and every `store.loadProgress()` reader. Files read:
  - storage/progress.ts: `putProgress`, `drillLock`, all 23 writers, `saveProgress`, `recordCompletion`, `withSessionRecord`, `applyResult` around :879;
  - storage/freshStart.ts in full; storage/sync.ts `rebuildProgress`; storage/kv.ts; storage/profile.ts :33–47; storage/practice.ts `loadLedger`, `commit`, `bookResult`;
  - cloud/cloud.ts `syncProgress`, `rowCounts`, `toRow`, `fromRow`;
  - engine/practiceLog.ts; engine/drills/tendency.ts `TakeTrace`; storage/takeTraces.ts;
  - ui/App.tsx: freshStart mount :604–615, `runSync` :647, `drillSyncNow` :368, awards :1652–1677, ranks :1790–1812, unit mastery :1850–1865, checkpoint :2560–2575, path steps :2885–2926, the piece coach :4698–4703; ui/Lesson.tsx :225.
- **Live DB, read-only** (`db-query.py -e`). Catalog queries only; no ids, emails or tokens were printed:
  - every constraint on `toneturn_lesson_results`;
  - the public functions that call `toneturn_practised_on(` or `toneturn_streak(`.
- **Other specs, as committed:**
  - SPEC-PROGRESS-MODEL v4 (f49c0ee4): §2.4, §2.10 size, §4.4, §13 A-TV;
  - SPEC-DAILY-ALLOCATION v8: §11.2;
  - SPEC-BADGES v2 (62eb9477): §1.3, §2.6, A-PM-3, B6, B12;
  - SPEC-DIAGNOSTIC-FEEDBACK v12.4: §5.5, §9;
  - SPEC-SKILL-MAP v7: D4, D12, §2.6.

## Verdict: NOT CLEAN

**What holds.**
- **The writer inventory is complete.**
  - The 23 store writers match HEAD line for line.
  - The 8 UI `saveProgress` sites and freshStart.ts:101 are the only other progress writers.
  - profile.ts:40, Lesson.tsx:225, SettingsScreen.tsx:1023 and App.tsx:372/:380/:611 only read.
  - `drillSyncNow` writes only through `mergeDrillItems`.
- **No live path deadlocks after the `payBonuses` split.** No writer's `f` awaits another progress section:
  - `withCourse` and `course()` await `loadSettings`, which is on the separate settings queue;
  - `bookResult` → `commit` → `dayListeners` only **queues** `markPracticeDay`.
- **The `navigator.locks` design is sound among new-build tabs.** Each section re-reads, so a second tab can only queue behind the first.
- **The other round 9 items are fixed** (checklist at the end):
  - the `practised_on` reader list matches the live catalog (`digest`, `due_reminders`, `duets_view`, `friends`, `gift_send`, `my_classes`, `nudge`);
  - the `isLog` reader list is complete: journal.ts:69, practiceLog.ts:27 and :49, resultMinutes.ts:19, progress.ts:879 and PracticeLog.tsx:28; practice.ts:254 already skips `piece-`;
  - minors 4, 5, 6 and 8–11.
- **`rowCounts` already clamps `total` to 50 on the client** (cloud.ts:89), so log rows longer than 50 minutes pass the live `total` 1..50 CHECK.

**Four blockers:**
- **R1.** `replaceProgress` contradicts itself. A wipe that is racing an old-build tab can bring the old history back, and the new `mergeSynced` keeps it.
- **R2.** The disclosure is still not exact.
  - Gate 0 serves session item chips and clean takes that the text names only at gate 2, and that `teacher_student` says it never returns.
  - The `profile` unit (lick vocabulary counts, the Encore count, `mixTarget`) appears in no gate row and no text.
  - Gates 2 and 4 serve hands, self-directed and slow counts, plus timing findings, and the text does not name them.
- **R3.** The spec drifted from SPEC-BADGES v2 A-PM-3. Placement and level-test rows and ledger time still count as practice days and measured minutes in TV. The client stops counting them, so the streak and minutes parity tests would fail.
- **R4.** The `kb` merge is wrong. `s` is a signed sum, so it is not monotone, and component max corrupts it. The size budget and the server trim also ignore `kb` from other devices. This is phase 4 only.

---

## Blockers

### R1. The fresh start: `replaceProgress` cannot do what it says, and an old-build tab can bring the wipe back (phase 0)

**Evidence.**
- §4.2's table: "inside the section it **re-reads** and writes `keepStreak(reRead)`. A result recorded during the wipe whose `completedAt` ≥ `PROGRESS_CUTOFF` is **kept**."
  - `keepStreak` (freshStart.ts:83–88) returns `emptyProgress()` with only `streak` and `stats.days`. Its `history` is `[]`.
  - So writing `keepStreak(reRead)` drops the concurrent result, and `tv-fresh-start-concurrent-result` cannot pass as specified.
  - The signature `replaceProgress(p, {replaceDrills})` takes a `p` that the described body never uses.
- **"Kept if ≥ cutoff" means more than "concurrent".**
  - Every post-cutoff row already in the old store would also be kept. Today's wipe drops them, and `runSync` brings back only the ones the server has.
  - The rule is sound, because it is exactly `currentResults` (freshStart.ts:58), the same rule the cloud uses.
  - But it must be written as a rebuild. Then XP and stats come from the kept rows, while the drill items stay wiped.
- **The realistic concurrent writer is an old-build tab, and it holds no lock.**
  - An epoch bump ships with a new build, so a still-open tab of the previous build is the likeliest second writer.
  - That tab's writers run `loadProgress` → modify → `putProgress` (progress.ts:966) with no `navigator.locks`. If it read before the wipe and writes after it, the whole pre-wipe `history` and `xp` return. `putProgress` takes the stored, wiped `drillItems`, so only those stay wiped.
  - freshStart.ts:111 has already set `EPOCH_KEY`, so the device never wipes again.
- **v10's `mergeSynced` then keeps that resurrection.**
  - Today `syncProgress` rebuilds from `currentResults(local.history)` (cloud.ts:132, :147), so the next sync removes pre-cutoff rows.
  - §4.2's `mergeSynced` rebuilds from `union(reRead.history, merged.history)`. `reRead.history` is not filtered, so pre-cutoff rows re-enter XP and stats for good.
- **Side stores are cleared after the re-read.** freshStart.ts:102–109 removes `toneturn.practice` (the ledger), the coach-run keys and `PROGRESS_DBS` after the progress write. A result kept under the new rule loses its ledger minutes (`dev.min`) and any live coach run of the other tab.

**Fix.**
- Define `replaceProgress()` with no argument: inside the section, `next = rebuildProgress(currentResults(reRead.history), keepStreak(reRead))`, with `drillItems` emptied.
- State that kept results carry their XP, and that their drill items, ledger minutes and coach runs are wiped.
- Define `mergeSynced` as `rebuildProgress(mergeResults(currentResults(reRead.history), merged.history), reRead)`:
  - the cutoff filter stops a resurrection that slipped in;
  - `mergeResults` puts the server's row first and keeps the local extras, so the union is not left undefined.
- Name the old-build-tab gap. One option: the new build's fresh start runs only when no other client is open, using `navigator.locks.query()` or a BroadcastChannel ping; otherwise it shows "Close other ToneTurn tabs to continue". Or accept the gap and say that `mergeSynced`'s filter limits it to drill-free XP until the next sync.
- Fixtures:
  - `tv-fresh-start-concurrent-result`: a new-build tab records during the wipe. The row and its XP are kept, and every pre-cutoff row is gone;
  - `tv-fresh-start-old-tab`: an old-build write lands after the wipe. After the next `runSync`, no pre-cutoff row remains in `history` and none counts in `xp`.

### R2. The disclosure is still not exact at gates 0, 2 and 4 (phases 0–4; owner's "exactly what the teacher sees")

**Evidence.**
- **Gate 0 serves exercise names and clean takes per session.**
  - §3.2 Z2 says each session "shows part of day, kind, measured minutes or 'time not measured', **clean takes and item chips**".
  - The `sessions` key is phase 1 and gate 0 (§4.1 table, "part-of-day sessions").
  - The gate-0 text names neither exercises nor clean takes. They appear only in "+ 2: which exercises and keys you practised, with tempo and clean takes".
  - §4.3 `teacher_student` also says "Never returned: `note`, `items`, `missed`, row-level `first_try` / `total`". So the session sheet cannot be built from the RPC as specified.
- **The `profile` unit is not in the gate table.** §4.4's day row stores a `profile` unit:
  - `vocab.learned`, `vocab.practice`, `vocab.language`, `vocab.encore` (the lick book's own phrases), from snapshot.ts:295;
  - `improv.cov`, `improv.map`;
  - `mixTarget`, the instrument's target mix;
  - `level` (the Ear ratings), which is excluded.

  §4.1's "Area progress" row names only "the day row's area units and global unit". The `global` unit also carries `vocab.played` and `vocab.closed`. The text says "items closed or near … improvisation map", but nothing about licks learned, licks in your own playing, or the number of your Encore phrases. As written, `tv-disclosure-exact` either fails on `vocab.*`, `mixTarget` and `improv.cov`, or the projection strips them, and then the spec does not say so.
- **Gate 2 serves how the student practised.** The counters `n c h free` = [`n`, `c`, `hR`, `hL`, `hRL`, `fn`, `fc`, `fslow`] (§4.4) reveal:
  - which hand played;
  - whether a take was self-directed or from a plan;
  - slow takes.

  F2 and I6 and I10 are built on them. The "+ 2" text says only "which exercises and keys you practised, with tempo and clean takes".
- **Gate 4 serves timing findings.** `findings` (rush or drag by subdivision, weak key: I3, I5) and the SD and `n` of `kb` are served there. The "+ 4" text says "common slips, fingering notes, and your mean timing by key and tempo". "Slips" is `diag`. Rushing a subdivision, or a weak key, is a different claim.
- **Smaller exactness gaps:**
  - the course level's `.u` (the day the course level was reached) is not named; the text scopes "the day you reached each level" to areas;
  - the per-assignment `done` count from `my_classes` is not named.

**Fix.**
- **Sessions.** Pick one:
  - **(a)** At gate 0, serve only part of day, kind and minutes. Item chips and clean takes join at gate 2.
  - **(b)** Disclose them at gate 0.

  Either way, have `teacher_student.sessions` serve aggregated `clean` and an item-id list per session, and amend the "never returned" line to say so.
- **`profile` unit.** Add it to the gate table. Either name `vocab.*`, `improv.cov` and `mixTarget` in the gate-0 text ("licks played, learned and in your own playing; how many Encore phrases you have; your reading/ear target"), or strip them from the teacher projection.
- **Gate texts.**
  - "+ 2": "… with tempo, clean takes, which hand played, slow takes, and whether you chose the exercise or it came from your plan."
  - "+ 4": "… common slips and timing habits (rushing or dragging, weaker keys), fingering notes, and your mean timing and its spread by key and tempo."
- **Gate 0.** Add "the day you reached each course level" and "how many times you completed each assignment".
- **The test.** Make `tv-disclosure-exact` enumerate the leaves of every unit (`area`, `global`, `profile`, `dev`, `itemDay`, `kb`) and every RPC key (`my_classes`, `teacher_student.*`, `class_detail`, `class_snapshots`).

### R3. Drift from SPEC-BADGES v2 A-PM-3: test and placement rows still count as practice in TV (phase 0; the streak and minutes parity tests)

**Evidence.**
- SPEC-BADGES v2 A-PM-3 (§6.12 block, a bug fix shipped with E0):
  - **step 3:** `practiceDays` skips `test` events;
  - **step 5:** `bookResult` books `lessonId === 'placement'` as ledger kind **`test`**, and `measuredMsOn` excludes `test` "as it does `tool`";
  - **§1.3:** "`practiceDays(p)` … after A-PM-3 never gets a day from a test take or a placement row";
  - **B6:** no badge from a level test alone.
- What TV v10 still does:
  - **§4.2 kind table:** `placement` is in the explicit `ear` set, so it is a measured kind;
  - **practice day:** any row "whose kind is not `reward`, `self` or `games`" counts, so a placement-only day is a teacher practice day;
  - **server streak (§4.3):** "a result row whose `resultKind` is not `reward` or `self`" counts, so a placement-only day is a server streak day while the client's is not;
  - **`dev.min` (§4.2 N1):** it filters `q ≠ 'offapp'` and `kind ≠ 'tool'` only, so level-test minutes stay teacher-measured minutes, while `measuredMsOn` (the client's 5-minute `practised` rule) drops them;
  - **§8** still says "SPEC-BADGES v1".
- The consequences:
  - `tv-server-streak-matches-client`, `tv-minutes-parity` and `tv-duration-buckets-match` (ledger kind `test` versus row kind `ear`) would all fail once A-PM-3 ships;
  - if TV ships first, the teacher sees a level-test day as practice.

**Fix.**
- Add a **`test`** kind to `resultKind` and its SQL twin, before `ear`:
  - lesson `placement`;
  - every row that A-PM-3 flags as a level-test result.
- That kind gives no practice day, no streak day and no measured minutes.
- Its ledger kind is `test`. Exclude it from `dev.min`, as `tool` is.
- Add a placement-only day to `tv-server-streak-matches-client` and `tv-practice-days-games-improv`.
- Re-cite SPEC-BADGES v2. Its §2.6 rewrites the same App.tsx:1788–1817 effect that TV moves, and it writes through a `patchProgress` that TV's three-operation list does not contain. Name it as `updateProgress`, so `tv-no-read-then-put` passes.

### R4. `kb`: component-max corrupts the signed sum, and the size budget ignores other devices' `kb` (phase 4; it does not block phases 0–3)

**Evidence.**
- **The merge is wrong for `s`.**
  - §4.4: per device, "ignore if incoming `seq` < stored. Otherwise numbers by component-wise max".
  - §4.4 also claims: "Component-max per device within a day is exact, because each cell only grows."
  - `n` and `ss` only grow. **`s`, the sum of signed offsets, does not.** Early takes make it fall.
  - Example: push 1 has `n` 5, `s` +100. Later takes are early, so push 2 has `n` 10, `s` −50. The max gives `n` 10, `s` +100, so the teacher sees a mean of +10 ms instead of −5 ms, and the wrong sign.
- **The source and re-push are not defined.**
  - The only per-take timing on the device is `TakeTrace.lead` ("Mean onset vs the click (ms, + = late)", tendency.ts:152), in storage/takeTraces.ts.
  - Those traces are capped at 3 000, kept 90 days, and wiped by the fresh start.
  - §4.4 says `dev` is "recomputed from the ledger on every re-push", but `kb` is not in the ledger. A catch-up push of an old day that is recomputed from evicted traces would send a smaller cell.
  - Which traces count is not stated either: `nc` mic-on-keys and `other` traces are "never pooled".
- **Size.**
  - §4.4's "`kb` size" gives about 1.2 KB of text per device. At the measured 1.6–2× stored ratio that is about 2–2.4 KB stored per device, and up to about 9.6 KB for 4 devices on one day row.
  - The server's merged-row trim (steps 1–5) has no `kb` step. Only "the oldest `srvAt` entry's optional fields" touches one device.
  - The measured heavy day (8.2 KB text, about 13.2 KB stored) and every size test predate `kb`. With `kb` the merged row can exceed the 15 KB server bound and the 16 KB CHECK, and the push is refused.
- **The client trim biases the mean.** Step 1 drops `dev[me].kb` cells with `n` < 12. A day cell with fewer than 12 takes is normal: the 12-take floor applies to the **week's** sum. On heavy days most cells go, so the week's mean leans toward the days with many takes.

**Fix.**
- Merge `kb` per device **whole by `seq`** (the newer `seq` replaces that device's `kb`). Or store two non-negative sums, `sl` (late) and `se` (early), each monotone, with mean = (`sl` − `se`) / `n`. Correct the "exact" sentence.
- Source it from `TakeTrace.lead` of judged takes, excluding `nc`, `other` and swung takes, and keyed by the trace's key and band.
- Store each day's `kb` locally at push time and re-send it as stored. Never recompute it for a past day.
- Define the bands in §4.4: ♩ < 90, 90–119, 120–159, ≥ 160. Today they appear only in historical Appendix A.1.
- Add `kb` to the server merged-row trim, after `findings`: other devices' `kb`, then the oldest entry's `kb`. Re-measure the heavy day with `kb` × 4 devices, and add `tv-snap-size-merged-worst-kb`.
- In the client trim, drop whole `kb` only after `improv.map` and `ladder`. Never drop cells by their day `n`.

---

## Minor notes

1. **The runtime nested-lock check cannot be built as stated.**
   - §4.2 says a section-depth counter throws when a section is "awaited while depth > 0 in the same async chain", while "a call that only *queues* a new section (a listener) is allowed".
   - Browsers have no async context, so a global counter cannot tell an awaited inner call from the allowed `dayListeners` call. Both happen while `f` is running. It also cannot tell either of them from an unrelated UI write that arrives while `f` is suspended.
   - So it either throws on `tv-practice-day-chain-keeps-result` or catches nothing.
   - Use node's `AsyncLocalStorage` in tests to mark calls made inside a section, plus a watchdog: fail if a section is still running N ms after an inner call was queued from its own context. In dev builds, log only.
   - No live path deadlocks today (see "What holds").
2. **App.tsx:1800, the ranks effect.**
   - `refreshRanksBadges` returns `null` when nothing changed (App.tsx:1795–1796), so `updateProgress(p => refreshRanksBadges(p, …).next)` throws. Return `p` on null.
   - `promoted`, the bonus offers, `r.newly` and the unlock overlay are still computed from the stale React `r` outside the section. Have `f` hand back its `r`, and drive those side effects from it.
   - The 1662 row should call `firstLaunchAwards(p, extra, at)`, not `earnAwards`.
3. **`runSync` display.** App.tsx:654 `setProgress(merged)` should use `mergeSynced`'s return value. Otherwise the screen drops a result recorded during the round trip until the next write.
4. **`uploadPending` window.** `uploadedIds` keeps only ids from the last 90 days, but the candidate filter is `currentResults` (all post-cutoff rows). After 90 days every older row looks unconfirmed and is re-upserted after every result. Filter candidates by the same 90-day window.
5. **Cross-tab ledger.** storage/practice.ts keeps the ledger in a module variable (`loadLedger` returns the cached `ledger`) and `commit` writes the whole object to localStorage. Two tabs therefore overwrite each other's bookings and `booked` marks. `dev.min` relies on a "grow-only ledger" (§4.4), so state the gap, or re-read and merge before `commit`, under the same lock name.
6. **PM v4 drift** (TV still says "aligned with v3", v4 "in progress"; v4 is committed at f49c0ee4):
   - the Ear hint needs **both** an [S] syllabus basis and the reliability gate, read from `levelHint()` (PM §2.4, A-EI-3, §13 "flagged back to TV"). TV §0.1 and §3.2 name only the reliability gate;
   - PM retires the 5★ seal and `'mastered'`, which affects App.tsx:1861 `unitsMastered`, the `unit-mastered` reward id and the digest's `mastered` set. It also replaces `promotionBonus` with `levelUpBonus`, which affects App.tsx:1800. Say how each TV site follows.
7. **Stale HEAD pin (round 9 minor 7 not fully fixed).** §4.2's writer-table heading still reads "storage/progress.ts, HEAD a92ccada". Use b437d6ca, or now 3d3adee9; `src/` is unchanged.
8. **`teacher_student.profile`** is "the friend fields, per privacy". The owner's R1 ruling says XP, streak, league and `course_levels` are served whatever `shareStats` says. Say so here as `my_classes` does, and extend `tv-profile-line-share-stats` to `teacher_student`.
9. **`kb` details.**
   - Clamp the variance at 0 (√max(0, ss/n − mean²)). The independent clamps on `s` and `ss` can make it negative.
   - "This week" should name the zone and week (the teacher's week, the student's days, as on the board).
   - Takes from devices with different latency calibrations are pooled. The caption is otherwise honest ("shows what was played, not why"); add "measured by the student's app" as the other minutes do.
10. **Fresh start, side stores.** `uploadedIds` and `refusedIds` live in their own KV. Add them to the fresh start's cleanup, or state that the cutoff filter makes stale ids harmless.

---

## Round 9 checklist

| Round 9 item | Status in v10 |
|---|---|
| R1 whole-object `saveProgress` writers | **Mostly fixed.** All 8 UI sites, the fresh start and the `payBonuses` split are covered, and the inventory is complete. Leftovers: R1 (`replaceProgress` and `mergeSynced` formulas, the old-build tab) and minor notes 1–3 |
| R1c `payBonuses` | Fixed |
| R2 phase-0 disclosure vs `course_levels.a` | Fixed for `.a`. **New gaps**: sessions, the `profile` unit, the gate 2 and 4 texts (R2) |
| R3 `kb` data definition | **Partly fixed.** Defined, gated, bounded and captioned. The merge is wrong for `s`, and the size and trim leave out other devices' `kb` (R4) |
| Minor 1 `practised_on` readers | Fixed; matches the live catalog |
| Minor 2 `isLog` readers | Fixed; the list is complete |
| Minor 3 upload hygiene | Fixed, except the 90-day window (minor 4) |
| Minor 4 cross-tab | Fixed for progress; the ledger is open (minor 5) |
| Minor 5 friend fields | Fixed |
| Minor 6 insight count | Fixed |
| Minor 7 HEAD pins | **Not fully fixed** (minor 7) |
| Minors 8–10 (Appendix A.4) | Fixed |
| Minor 11 `my_classes` payload | Fixed. The projection is ≤ 512 B, and PM v4's worst case (6 × 12 areas) fits |
