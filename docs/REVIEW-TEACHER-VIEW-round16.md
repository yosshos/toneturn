# Review round 16: SPEC-TEACHER-VIEW v16 (commit 172b1cc6)

**Reviewer:** independent. No spec or code was edited.

**How it was checked.**
- Read v16 cold (header, §0.2, §0.4, §0.5, §4.1, §4.2, §7 phase 0, §8), then round 15 to confirm R1, R2 and its 13 minor notes.
- **Code on HEAD plus the uncommitted paged download** in src/cloud/cloud.ts (`RESULT_PAGE` 500, `.order('completed_at').order('session_id').range(…)` until a short page). It is treated as HEAD. The paging is correct, and `syncProgress` still returns `rebuildProgress(mergeResults(mine, remote), local)`, so `rows` is the full set.
- **Files read:**
  - ui/App.tsx: `take` / `noteTake` / `techResult` (:2199–2276), `noteRepSession` (:2365–2372), `drillQueueDone`'s repertoire branch (:2578–2595), the drills screen's `onBack` / `onTestDone` (:5053–5080), the `levelTested` call (:3808);
  - ui/Drills.tsx: the test view (:685–706);
  - ui/Lesson.tsx: :154–156, :220–230;
  - ui/Vocal.tsx: :444–456; ui/VoiceLevelTest.tsx: `onDone` (:218);
  - engine/courseStart.ts: `DRILL_PREFIX` (:154–159), `courseHasProgress` (:161–172), `sessionsSince` (:197), `levelTested` (:206–210);
  - engine/courses.ts: `normCourse`;
  - engine/repertoire.ts: `repResult` (:364);
  - storage/progress.ts: the `Progress` interface (:88–166), `resultFromSession` (:789–), `markPracticeDay`, `recordBonusXp`, `mergeRewards` (:1530);
  - storage/sync.ts in full; cloud/cloud.ts: `rowCounts`, `toRow`, `fromRow`, `syncProgress`.
- **Every `xpCounted` writer:** a grep of `xpCounted`, `repResult(`, `techResult(` and `recordDrill(`.
- **Live DB, read-only** (catalog and aggregate queries only):
  - the `toneturn_lesson_results` CHECKs are unchanged: `session_id` is 4–64 chars with no pattern, `total` is 1–50, and `xp ≤ total × 20`;
  - no public function reads `session_id`, and `toneturn_test_of` / `toneturn_result_kind` do not exist yet;
  - there is **1 `placement` row (1 user) and 0 `technique-test` rows**; none has a `test-` or `tech-` id;
  - 42 rows in all, 10 of them `tech-*` and 0 `rep-*`.
- **Other specs:**
  - SPEC-BADGES **v6, now committed** (dc23656c, after TV v16): §10 step 5, step 10 and the "For TV's next round" note;
  - SPEC-PROGRESS-MODEL **v6, now committed** (05b7e98b): header, §3A.8;
  - SPEC-DAILY-ALLOCATION v10 working copy: §9.7's dose table and the note to TV (:1507).

## Verdict: NOT CLEAN

**What holds.**
- **Round 15 R1 is fixed.** The `openTakeXp` subtraction is keyed on `xpCounted`, whatever the row's kind. The grep finds exactly these `xpCounted: true` writers:
  - `techResult` (App.tsx:2275);
  - `repResult(…, true)` at App.tsx:2371 (xp 0) and :2592 (the drill run's XP).

  Each row's `xp` equals what `noteTake` / `recordDrillNow` added for the same takes. `recordDrill` has one caller (App.tsx:2218).
- **Sync and reload behave correctly.** A row's XP that the server clamps is consistent too: `rowCounts` caps it, the rebuild uses the server value, and the subtraction used the local value, so nothing is counted twice. Specifically:
  - `rebuildProgress` re-applies every row with `xpCounted: false`, and `extra` rows likewise;
  - `openTakeXp` is replaced from `reRead`, after the subtraction, inside the same section;
  - so two syncs add the same amount, and a mid-session reload leaves the orphaned takes counted once (device-local).
- **Most of round 15 R2 is fixed.** v16 and BADGES v6 now share:
  - the names (`testOf` / `toneturn_test_of`, `testSessionId(course, complete)`, `tv-test-session-parity`) and the strict regex;
  - the Ear constant `ear`, chosen at Lesson.tsx:226 from `s.lesson.id === 'placement'`;
  - voice through `drillStart` and `DRILL_PREFIX.voice`;
  - legacy rows counting as complete, and the kept `drillStart` branch.

  `resultFromSession` takes `lessonId` from `s.lesson.id`, so the id choice and the `test` kind agree.
- **The field map is complete.** Every `Progress` field on HEAD is classed, and no `never` class remains:
  - 3a: `games`, `daily`, `ghosts`, `tfBest`, `bests`, `vocal`, `lastTierClear`, `pitchMemory`, `gameKeys`, `gameTiers`, `gameXpDays`, `tierRuns`, `granted`, plus the new `openTakeXp`;
  - 3b: `statsDays`, `statsHours`, `peaks`, `counts`, `records`, `awards`, `ranks`, `badges`, `ratingBase`, `sessions`, `sessionTotals`, `puzzles`, `snapshots`, `stats`, and the six `mergeRewards` fields;
  - merge: `ratingEvents`, `drillItems`;
  - rebuilt: `version`, `xp`, `applied`, `lessons`, `history`, `streak`, `review`, `placementUnlocks`, and BADGES's `resultDays` / `finePitch`.

  `markPracticeDay` writes only `stats.days`, which is merged by union.

**Two blockers:**
- **R1.** BADGES v6, committed after TV v16, rewrote the instrument writer of the "same binding text". The two specs now differ on where, when and with which signature the test row is written.
- **R2.** The voice rule relies on `settings.drillStart` `v-*` entries, but `DRILL_PREFIX.keys` already matches every `v-*` family. So a finished voice test also makes `levelTested('keys')` true.

---

## Blockers

### R1. TV's instrument-test writer is not BADGES v6's (phase 0; two committed texts for one writer)

**Evidence.**
- TV v16 §4.2 (:809): `TechLevelTest` calls **`onTestEnd({takes, clean, complete})`** from its `onDone` (`complete: true`) and from its **header back** (Drills.tsx:688, `complete: false`). Nothing is said about other exits or reloads.
- BADGES v6 §10 step 5 (dc23656c, :1264–1272) says `TechLevelTest` "calls **`onTestEnd(complete, { takes, clean })`** exactly once, from its **unmount cleanup**". In addition:
  - the header back "**only navigates** now";
  - a reload or close is covered by persisting **`toneturn.testRun`** after each take, with a row (`complete: false`) written at the next start.
- **The texts differ on three points:**
  - **Signature:** argument order and shape.
  - **Call site:** unmount versus `onDone` plus the header back. Built literally, TV's header-back call plus BADGES's unmount call would write two rows for one abandoned test. The second is dropped only by luck: the two calls build different `test-…-a-<ts>` ids, so they are two rows.
  - **Coverage:** under TV's text, an exit by the menu, the bottom bar or Android back, or a reload, writes **no** abandoned row. The teacher's `tests[*]` and §0.5's "an abandoned test's row … is a level-test event the teacher sees" then miss it.
- BADGES v6 :1382 asks TV to copy v6's step 5. TV's fixture names `tv-test-end-on-done-one-row` and `tv-test-end-header-back-incomplete` describe the TV design, while BADGES :1364 already reads "one … row **from the unmount**".
- **A new inconsistency in BADGES v6, which TV must not copy blindly:**
  - The recovered `testRun` row uses "the session id built from `startedAt`" (:1270), but the one builder is `testSessionId(course, complete)` with "`ts` = `Date.now()` inside it" (:1258).
  - Also, `completedAt` = "the last test take's time", but the stored shape `{ course, takes, clean, startedAt }` has no last-take time.

**Fix.**
- Adopt BADGES v6's unmount design in §4.2's binding block, word for word: `onTestEnd(complete, {takes, clean})`, called once from the unmount, with the header back only navigating, plus `toneturn.testRun` and its recovery at the next start.
- Rename the fixtures: `tv-test-end-header-back-incomplete` → e.g. `tv-test-end-unmount-incomplete`. Add a reload fixture (`tv-test-run-recovered-incomplete`).
- Fix the shared builder so that recovery can use it: `testSessionId(course, complete, ts = Date.now())`. Add `lastAt` to `toneturn.testRun`. Send both to BADGES.
- Re-pin TV's basis to BADGES v6 dc23656c: header :8, the `test` row :763, §8.

### R2. A finished voice test marks the keys course as tested (phase 0; `DRILL_PREFIX.keys` swallows `v-*`; owner-visible)

**Evidence.**
- **The keys entry matches every voice family.** courseStart.ts:155 is `keys: (f) => !/^(g|b|d)-/.test(f) && f !== 'custom'`, so every family that is not guitar, bass, drums or `custom` counts as keys. The voice families are `v-*`: `v-breath`, `v-pitch`, `v-range`, `v-time`, `v-ear`, `v-dyn` and `v-songs` (voiceFamilies.ts:537–547), `v-jazz1` and others (voiceAudit7.ts:148–150), and `v-harmony` (voiceLevelTest.ts:161).
- **The voice test writes those families into `drillStart`.** VoiceLevelTest's `onDone` writes `settings.drillStart` entries for them (Vocal.tsx:450, from VoiceLevelTest.tsx:218).
- **The keys offer reads every `drillStart` key.** App.tsx:3808 passes `Object.keys(s.drillStart ?? {})` as `levelTested`'s third argument. `levelTested('keys', …)` (:208–209) is therefore true after a voice test, and the keys course's Find my level offer (`offerDue`) closes without a keys test.
- **The spec makes this path load-bearing.** §4.2 :811 makes `drillStart` `v-*` the voice course's "tested" source, and BADGES v6 :1263 says "Only that `DRILL_PREFIX` entry has to be added". Built as written, the keys false positive ships with the fix.
- **It reaches more than one reader.** `courseHasProgress` (:167–169) uses the same map. No keys family starts with `v-` (`voicings` has no hyphen after the `v`), so excluding the prefix is safe.
- The owner uses both the piano and the voice courses.

**Fix.**
- In the binding block, change `DRILL_PREFIX.keys` to `!/^(g|b|d|v)-/.test(f) && f !== 'custom'` alongside the new `voice` entry.
- Add fixture `tv-voice-test-not-keys-tested`: after VoiceLevelTest's `onDone`, `levelTested('voice')` is true and `levelTested('keys')` is false.
- Send the change to BADGES and PM, which copy step 5.

---

## Minor notes

1. **Write order and the `max(0, …)` clamp.**
   - `noteTake` adds a take's XP to `drillSessionXp` synchronously. `recordDrill` runs later: on the chained path it is queued behind `drillWrites.current`, which includes `afterTake`'s `payBonuses` (App.tsx:2219).
   - If `techResult` → `recordCompletion` takes the progress section **before** the last take's `recordDrillNow`, the sequence is:
     1. the subtraction clamps at 0;
     2. the late take then adds its XP to `openTakeXp`;
     3. that XP is counted twice from then on (once in the row, once in `openTakeXp`).
   - The window is small, because hands-free ends wait for `hfSchedule` or `COACH_END_MS`. But the spec relies on an order it does not state.
   - **Fix:** `techResult` and the repertoire exit await `drillWrites.current` before `recordCompletion`, or the counter is allowed to go negative for a moment (no clamp). Add a fixture where the last take's write is still pending at the exit.
2. **Test takes and `openTakeXp`.**
   - The test row has `xp` 0. If test takes still paid XP through `recordDrillNow`, that XP would sit in `openTakeXp` forever (subtracting 0 removes nothing).
   - It is safe only because BADGES/PM step 3 gives test takes no XP and keeps them out of the tally, but TV copies only steps 0, 0b, 5 and 6.
   - Say in 3c that test takes add nothing to `openTakeXp` (A-PM-3 step 3). The same step is why `onBack`'s `techResult` holds "only practice takes after the test".
3. **A repertoire drill exit without `rp`.**
   - App.tsx:2584–2593 zeroes `drillSessionXp` and `drillSession` even when `repOpen.current` is null, and then writes no row.
   - The takes' XP then stays in `openTakeXp` for good (device-local), and the takes have no row.
   - Rare, but `tv-result-writers-listed` should require that zeroing the tally always writes a row. For example, fall back to `techResult('technique')` when `rp` is null.
4. **The parity test's "over-long id".**
   - `^test-(…)-(c|a)-\d+$` accepts any number of digits, so an over-long `test-keys-c-<60 digits>` parses on both sides. §4.2 :808 says it must be `null`.
   - Bound the digits (`\d{1,16}`), or drop the case as BADGES v6 :1257 did. Also align the list: TV has `tech-123`, BADGES has `tech-1`.
5. **The SQL twin's `substring`.**
   - `substring(p_session from '<regex>')` returns only the **first** capture group, so it cannot yield both `course` and `complete`.
   - Write it as `regexp_match(p_session, '<regex>')` → `m[1]`, `m[2] = 'c'`, in both specs.
6. **The legacy placement rule depends on a device-local course.**
   - The legacy branch matches `normCourse(h.course) === c`, but `course` is not a server column. It survives only on the device that wrote it (`localExtras`, sync.ts:22).
   - `normCourse(undefined)` is `null`, not `ear`. So the owner's one live placement row counts only on its own device, and only if it was written after 0.61 while the active course was `ear`. On a second device, or for an older row, Find my level is offered again. The same holds if it was written under another active course, where it counts for that course.
   - Placement is always the Ear test, so the legacy rule should be: an unparsed `placement` row counts for `ear` whatever `h.course`, and an unparsed `technique-test` row uses `h.course` (0 live rows).
   - `tv-test-legacy-placement-counts` should run on a second device too.
7. **I7b's dose line versus DA v10 §9.7.**
   - TV :627 now has "k of n", but DA's table (:806–811) has two more cases:
     - k = 0 takes the "next" wording ("Time: this week's dose is next"), and a 0 is never rendered (DA-ZERO-1);
     - no dose line is shown when no dose is owed (below Level 3, or Touch without MIDI).
   - DA's note to TV (:1507) asks for both. Without them, I7b can show "Time: 0 of 2", a discouraging zero.
8. **Stale cross-spec flags in §8.**
   - BADGES v6 now answers the step-10 idempotence flag ("the flush closes the segment, so a later normal exit uses a fresh id"). Drop it from §8.
   - Other BADGES v6 drift to flag back:
     - its header (:9) still calls TV v15 canonical "(`split_part`)";
     - :1335 still names `tv-hub-test-is-test-kind` / `tv-start-test-one-row`.
9. **PM v6 drift (PM's to fix; flag back).**
   - PM v6 (05b7e98b) is now committed, but still pins TV v13 and BADGES v4 (header).
   - It carries the old step 5 at :774: `onTestEnd({ takes, clean })` from `onDone` and the header back, with no session-id rule.
   - It cites the old fixtures at :836, and its "For TV's next round" note at :838 is stale.
   - TV's §8 row "To SPEC-PROGRESS-MODEL" should name v6 and point PM at BADGES v6's step 5 once R1 settles it.
10. **Pins.**
    - TV pins PM "v5 (aa7e62fb; v6 in progress)" and BADGES "v5 (0a20bc12; v6 in progress)". Both v6s are now committed (05b7e98b, dc23656c).
    - The `test` row in the kind table (:763) still says "SPEC-BADGES v5 0a20bc12 §10".
11. **Server XP clamp (pre-existing, not TV's mechanism).**
    - `rowCounts` caps an uploaded row at `total ≤ 50` and `xp ≤ 20 × total`. A technique session with more than 50 takes, or more than 20 XP per take on average, therefore loses XP after the first sync: the rebuild uses the server value.
    - `openTakeXp` stays consistent, because nothing is double-counted. But the owner can see XP drop after a sync.
    - Worth one line in §0.5, or a check that per-session XP stays under the cap.

---

## Round 15 checklist

| Round 15 item | Status in v16 |
|---|---|
| R1 `openTakeXp` vs repertoire drills | **Fixed.** Keyed on the flag, both writers listed, fixture added. The write order is unstated (minor 1); test takes rely on step 3 (minor 2) |
| R2 step 5 vs BADGES | **Fixed against BADGES v5 and the binding rule** (names, regex, `complete`, Ear `ear`, voice, legacy, `drillStart`). **Reopened by BADGES v6's unmount writer** (R1). The voice rule exposes the keys prefix (R2) |
| Minor 1 live placement row | Fixed in text. The legacy match depends on a device-local `course` (minor 6) |
| Minor 2 `drillStart` branch | Fixed |
| Minor 3 voice source | Fixed (Vocal.tsx:450 verified). Needs the keys exclusion (R2) |
| Minor 4 `never` class | Fixed (removed; `ratingEvents` / `drillItems` are `merge`) |
| Minor 5 BADGES fields | Fixed |
| Minor 6 reload fixture | Fixed (both orders; device-local stated) |
| Minor 7 step 10 idempotence | Flagged; BADGES v6 has resolved it, so the flag is stale (minor 8) |
| Minor 8 Ear id condition | Fixed (`s.lesson.id === 'placement'` at :226; `resultFromSession` uses the same id) |
| Minor 9 §8 contradiction | Fixed |
| Minor 10 submissions `name`, `minutes` RPCs | Fixed |
| Minor 11 DA v10 | Partly fixed: "k of n" is there, but not the k = 0 wording or the no-dose case (minor 7) |
| Minor 12 old fixture names to BADGES | Flagged; still present in BADGES v6 :1335 (minor 8) |
| Minor 13 pins | Fixed for the paged download and HEAD; the BADGES and PM pins are stale again after their v6 commits (minor 10) |
