# Review: SPEC-BADGES v4, round 4 (independent)

**Reviewed:** docs/SPEC-BADGES.md at `273d3a15` (branch `redesign-v2`). `git diff --stat 9ebbdb0a 273d3a15 -- src supabase` is empty, so the code basis is the spec's own HEAD.

**Cross-spec basis:**
- SPEC-PROGRESS-MODEL v5, read as committed (`git show aa7e62fb:…`). The working tree already holds a PM v6 in progress, which I did not review.
- SPEC-TEACHER-VIEW v13, read as committed (`git show 273d3a15:…`).
- docs/REVIEW-BADGES-round3.md.

**Coordinator ruling applied.** An abandoned test with ≥ 1 take writes one `test` row with `complete: false`, and only a complete test sets `levelTested`. v4 does not have this yet. I count that as already decided, not as a blocker (m3).

**What I re-ran and counted myself:**
- Catalogue counts (scratchpad `review3/cnt3.mjs`, `review2/cnt.mjs`, bundled from HEAD):
  - levels: keys 748, guitar 397, bass 444, drums 226;
  - items: keys 33,915, guitar 19,042, bass 11,447, drums 708;
  - `TX_LEVELS` 9;
  - ear shapes 51 / 54 / 59 / 29 and sight shapes 59 / 17 / 42 / 42;
  - 12-key levels 733 / 367 / 414 / 0;
  - `LICKS` 39; standards 22 / 14 / 16 / 8 / 7 / 7; games 30 / 22 / 16 / 12 / 11 / 9.
  - Path concept steps and topic steps match §1.2. Its "eligible steps" column is buildPath's `total`, not the eligible count (m6).
- Every tier in §1.3 is ≤ 0.6 × supply for `count` defs, recomputed by hand:
  - R01 12 ≤ 13.2, 8 ≤ 8.4, 9 ≤ 9.6, 4 ≤ 4.8 / 4.2 / 4.2;
  - E01 30 ≤ 30.6, 30 ≤ 32.4, 35 ≤ 35.4, 17 ≤ 17.4;
  - E02 10 ≤ 10.2, 25 ≤ 25.2 (×2);
  - B01 26 ≤ 30.6, 8 ≤ 10.2, 20 ≤ 25.2, 15 ≤ 17.4;
  - C02 within 0.6 × ⌊steps / 10⌋, also on the smaller eligible counts;
  - C03 voice 12 ≤ 12;
  - D02 drums 50 ≤ 135.6; T01 drums 250 ≤ 424.8; L06 3 ≤ 3.6; D03 / D08 20 ≤ 23.4.
- `node scripts/badge-pacing-model.mjs --unreached --t3` reproduces every §7.3 number, and the long-horizon list (T01 IV, D01 IV, D02 IV, D04 IV, E06 IV, S01 III–IV).
- Every `.ratingEvents` and `progress.history` reader on HEAD, by grep (§3).

**Verdict: NOT CLEAN.** There are 4 blockers (R1–R4), 1 major issue (R5) and 12 minor notes.

What v4 fixed:
- A-PM-3 now covers the result row (step 0b), the Ear placement writer, the five-answer mark, `resultMinutes`, `practiceResults()` + G-RES, `onTestEnd` and the `run` exclusion.
- B11 has value types, corrected supplies and one `'unbounded'` list, identical in D13, §1.4 and B11.
- Cards need local evidence, and P reads row-derived days.

What is still open:
- The sync design assumes that every server row reaches the rebuild. It does not.
- One P badge still reads a device-local field that test takes feed.
- The local-evidence test uses the wrong signal.

---

## 1. Blockers

### R1. `resultDays` is not derivable from server rows: the download has no pagination, so P01–P04, F20, F21 and the records regress after about 1,000 rows

**Evidence**
- **No pagination.** `syncProgress` reads results with one `select(…).order('completed_at')` and no `.range()` (cloud.ts:128). The hosted PostgREST default caps a response at 1,000 rows, and nothing in the repo raises it (no `supabase/config.toml`).
  - Drill items, by contrast, are paged (`toneturn_drill_items_get` loop, drillSync.ts:95–104).
  - Because the order is ascending, the **newest** rows are the ones cut.
- **The rebuild uses only what came back.** It runs `rebuildProgress(mergeResults(mine, remote), local)` (cloud.ts:146). `mine` is the local `history`, capped at 100 (progress.ts:897).
  - So past the cap, rows 1,001 … N − 100 are in neither input.
  - The return spreads `...rebuilt`, and `resultDays` is not among the fields kept from local (sync.ts:43–80). **Every sync therefore replaces the device's `resultDays` with the truncated rebuild.**
- **Effect.** The badge log keeps earned keys (union), but the values P01, P02, P03, P04, F21 and "Best week" fall back at each sync.
  - A row is written per lesson, technique exit, game run, vocal level and XP-only event, so a regular learner passes 1,000 rows in a few months.
  - That is before P01 III–IV (100 / 365 days), P02 III–IV (26 / 52 weeks) and P03 III–IV (100 / 500 h), which become **unreachable**. B11 cannot see it.
- §1.1 and P03 rest on the opposite claim ("A rebuild re-applies every server row"). TV v13's `{rows, merged}` keeps the full union of what was **downloaded**, so it inherits the same cap.

**Fix**
- Page the results download (a `range` loop until a short page), as drillSync does. Alternatively, add a server aggregate (`toneturn_result_days(p_tz)`: per local day, Σ `duration_ms` and count over kinds other than `test`, `self`, `reward` and `games`) and have badges read that.
- State the dependency in D17 and §1.1. Add a B10 fixture with 1,200 server rows on a fresh device.
- First confirm the project's "Max rows" API setting. If it was raised, state the new limit and the growth headroom instead.

### R2. P05 reads device-local `statsDays`, and level-test takes still feed it

**Evidence**
- **P05's source is device-local.** P05 = `completedChallenges`, which sums `statsDays[d].byArea` (ranks.ts:401–409). That is the field D17, B3 (5) and B10 ban ("`statsDays` … never read directly"). §1.4 gives P05 no synced source: its row lists only `resultDays`, `purchases` and `dailyMinutes`.
  - So P05 differs per device, and B3's Proxy would reject it.
- **Test takes still reach that field.** `recordDrillNow` runs `statsAfterEvents(base, fresh, …)` on the take's own events (progress.ts:1065–1066). `addItems` then adds every counted item to `statsDays[day].byArea` (stats.ts:316–326).
  - A-PM-3 step 4 stops `stats.days`, XP, counts, gains and take counts, but **not this call**.
  - Step 8 lists `statsAfterEvents` as a `practiceEvents()` reader. Here, though, it is handed `fresh` directly, not `p.ratingEvents`.
  - So an instrument test's takes still move the monthly challenge (P05), `statsHours`, `records` and the peaks (`addLevels`), and `snapshot` runs (:1067). B6 asserts `completedChallenges` is unchanged, but the build steps do not make that true.

**Fix**
- **A-PM-3 step 4:** with a test state, `recordDrillNow` adds the events (for the Elo fold) but skips `statsAfterEvents` and `snapshot`. Alternatively, `countedItem` drops `test` events, and that rule is stated.
- **P05:** give it a synced source. Either:
  - derive the challenge from `practiceEvents(p)` (row events) and the drill items; or
  - mirror `badgeFacts.challengeMonths: Record<month, { tier, at }>` (max tier, earliest `at`).

  Add the source to §1.4 and to B3's views.

### R3. "Evidence written on this device this session" uses `drillDirty`, which is a sync queue, so another device's practice can still be carded

**Evidence**
- `drillDirty` means "saved here since they last reached the cloud" (storage/drillDirty.ts:1–5). It is marked on three occasions:
  - by local writes (progress.ts:1069 …);
  - **by a pull whose merge differs from the server copy** (`repush`, drillSync.ts:111–112);
  - **for every item on a device's first pull** (`markAllIfFirst`, drillSync.ts:43).

  It is cleared on push.
- **How it leaks.** Device B pulls A's newer state of item X during B's session. If B's copy differs, X becomes dirty on B. A's evidence `at` (today) also lies inside B's session window. Both §2.2 checks pass.
  - §2.2 marks only evaluations "after `mergeSynced`" as `origin: 'sync'`. The drill merge (drillSyncNow → onMerged → `setProgress`) and the settings pull are not named, so their evaluation runs as `'local'`.
- **Two smaller gaps.**
  - "This session's local `applied` additions" is not a defined structure. `applied` is a synced-derived list capped at 500 (progress.ts:888).
  - A local take shortly before a push leaves `drillDirty` empty if the evaluation is late.

**Fix**
- Keep a session-scoped, device-local `badgeEvidence` set (sessionStorage) of `itemId@at`, `sessionId` and `badgeFacts` keys. Append to it inside `recordDrillNow`, `recordCompletion`, `recordVocal` and the `badgeFacts` writers.
- Make a key a card candidate only when its evidence id is in that set.
- Mark every merge path `origin: 'sync'`: `mergeSynced`, the drill merge and `mergeCloudSettings`.
- Add a B10 fixture: a drill merge during a session must not card the other device's badge.

### R4. Measured drill practice in a run that ends without an exit writes no row, so the persistence badges miss it and disagree with the app's streak

**Evidence**
- A technique row is written only at an exit: `techResult` at App.tsx:2079, :2571, :2598, :2760, :2778, :4776, :4833, :5055, :5146.
- Its tally (`drillSession`, `drillSessionXp`) is in React refs, and the duration (`run`) is a module variable (storage/practice.ts:237–244). Neither survives a closed tab, a PWA swipe-away or a reload, and there is no `pagehide` flush.
- **The takes themselves are measured and stored:**
  - drill items (synced);
  - ledger laps;
  - `stats.days` whenever XP > 0 (progress.ts:1061), which `practiceDays` reads (progress.ts:1587).
- **So the two streaks diverge.** The app's streak counts the day. P01 Streak, P02, P03 and P04 read only `resultDays`, so they do not.
  - One such day breaks a P01 run that the app still shows as unbroken. The spec accepts this ("The streak shown in the app keeps its own rule").
  - This is under-credit of measured practice in the owner's chosen persistence measures, and the visible mismatch looks like a bug.

**Fix (either option)**
- **Make the row reliable.** Persist the tally and run per device. Write the pending technique row on `visibilitychange: hidden` / `pagehide` and on the next start, idempotently through one `sessionId`.
- **Or widen badge days** to the union of `resultDays` days and synced drill-item take days (`passLog` / `history` days of practice takes, which test takes no longer touch), with minutes from `activeMs` deltas.

Add a B6-style fixture: 20 minutes of drill takes, then a reload, still gives a badge day and the hours.

---

## 2. Major issue

### R5. `settings.badgeFacts` is merged per key only at pull time, and every push overwrites the server copy whole

**Evidence**
- `pushSettings` upserts the whole `portableSettings(s)` blob (cloud.ts:150–153) on every settings change (App.tsx:974, :1050, :1109).
- The pull and merge happen once, at sign-in or settings load (App.tsx:728–749). The merged copy is pushed back only when `stale` (:744).
- `mergeCloudSettings` itself is `{ ...local, ...remote }` per top-level key (progress.ts:550–551). B0's per-key rules would run only inside that pull.
- **The race.** Devices A and B are both open. A writes `vocalPassed`, then B writes `rushBpm` from its stale copy: the server loses A's entry until A pushes again.
  - A then pushes its own view, which lacks B's entry. The server flips between the two devices.
  - A new or reset device gets whichever device pushed last.
- Nothing is lost while both devices live and restart, but D17 / B10's "same keys with the same dates on every device" holds only eventually. A fact recorded only on a device that is wiped before its next push is gone.
- Size is not a concern: the maps are bounded by levels, games and pieces, and `toneturn_profiles.settings` has no size CHECK.

**Fix**
- Give `badgeFacts` its own merge-on-write path: a `toneturn_badge_facts_put(p jsonb)` RPC that merges per key server-side (union, max, min, earliest `at`), or a separate row merged on read.
- At least, always push after a pull-merge, not only when stale, and state the eventual-consistency window in D17.

---

## 3. Minor notes

1. **B14 (G-RES) list is incomplete.** These raw `progress.history` reads on HEAD appear in neither the "moving" list nor the "allowed" list:
   - App.tsx:2984 (`repDueKey(progress.history, …)`);
   - App.tsx:2989 (`progress.history.length` in a dependency list);
   - App.tsx:3808 (the `levelTested(…, progress.history, …)` call site; the allow entry names only courseStart.ts:207);
   - Friends.tsx:334 (`history={progress?.history}` → `CourseXpLine`).

   None of them leaks a test row in substance (`xp` 0; repertoire rows), but the static guard would fail on build. The `.ratingEvents` list in step 8 is complete against HEAD.
2. **A row's `course` is local-only.** The server has no column for it, so only this device's copy keeps it (sync.ts:11–24; cloud.ts `toRow`/`fromRow`). Three things are therefore per device:
   - F01's row branch ("first row with `course === c`");
   - `levelTested` and `sessionsSince` (courseStart.ts:197–207);
   - so B10's "same keys, same dates" fails for F01 when `courseStart.win` is absent.

   Derive the course from `lessonId` / `sessionId` for badge use, or add the column.
3. **Abandoned test (decided).** v4 step 5 writes a row from the header back at ≥ 1 take, with no completeness flag. TV v13 (:695, :1213) says an abandoned test writes no row. Apply the main session's ruling in v5:
   - a `complete: false` row;
   - only a complete test sets `levelTested`;
   - B6 (b1) / (b2) gain an abandoned case.
4. **`resultDays` day key.** State it as the local day of `completedAt` in the device's zone. Two devices in different zones key one row differently, which is an accepted, stated edge.
5. **B11's ordinal rule is undefined in two cases.**
   - Lower-better defs (D05, E04, E05) need "best tier ≥ the minimum reachable".
   - "No cap" ordinals (T04, T05) still need `supply()` to return a number, because `'unbounded'` is reserved for the list.
6. **The §1.2 path table** labels buildPath `total` as "eligible steps". Eligible is keys 452, guitar 262, bass 296 and voice 188 (`total` 456 / 266 / 301 / 191). C02 still fits: bass ⌊296 / 10⌋ = 29 → 17.4 ≥ 15; voice 18 → 10.8 ≥ 10.
7. **T02's maximum "1.6 / 0.6 = 2.67" is not the code's.** The default start is target ÷ 1.25 (`DEFAULT_TARGET_FACTOR`, targetTempo.ts:9). On default items the ratio is therefore ≤ 1.6 × 1.25 = 2.0. ×2.5 is reachable only on range-tempo items (target / start ≥ 1.56) or from a first clean take below the start. Name the items that carry tier III per course, or drop it where none exist.
8. **Stale text.**
   - The header says it was verified against `9ebbdb0a` and based on TV v12, while TV v13 is in the same commit.
   - The status says v4 is "not committed by me", but it is `273d3a15` (round-3 m1 again).
   - §2.6 reads "one TV v10 operation"; §3.4 is titled "PM v4 and TV v10".
   - §7.3 says the script header is stale, but `273d3a15` fixed it. Its T3 label ("F counted from week 2") is still stale.
9. **Which steps TV adopts.** BADGES says TV takes steps 0, 0b, 5 and 6; PM v5 says "steps 0 and 6". Use one list.
10. **Citations.** The test's header back is Drills.tsx:688 (not :687), and `onDone` is :702–705 (not :701–704).
11. **"Earliest `at`" for `badgeFacts` max keys.** For `vocalOctave`, `rangeNotes`, `steadySec`, `rushBpm` and `gameStage`, say that a tie in `v` keeps the earliest `at`. Otherwise two devices can date the same tier differently.
12. **Drill-item sync cap.** At most 5,000 drill rows per player (drill_items_guard.sql); beyond that, every push raises. T01 / T03 tiers (≤ 500) sit far below it, so no tier changes, but `supply()` should be min(catalogue, 5,000) for B11's honesty.

---

## 4. Cross-spec mismatches today (PM v6 and TV must copy A-PM-3)

**PM v5 §3A.8 (`aa7e62fb`) against BADGES v4 A-PM-3:**

| Step | PM v5 has | v4 has |
|---|---|---|
| header | "TV adopts steps 0 and 6"; cites BADGES v3 | "TV takes 0, 0b, 5, 6"; v4 |
| 0 | no Lesson.tsx:226–228 citation | cites it |
| 0b | **absent** | `applyResult` on a `test` row: keep / skip lists, flag derived from the kind |
| 1 | no `targetBpm`, no `passLog` conversion, no test-only item rule | all three |
| 2 | Ear answers flagged "the same way" (impossible: they are row items) | row events flagged by step 0b |
| 4 | no `run` exclusion for `bookDrillTake` | `bookDrillTake(…, test)` does not add to `run` |
| 4b | **absent** | the five-answer mark skipped for placement |
| 5 | "both exits write it" (`onTestDone`, `onBack`); one `testResult` for both tests | `onTestEnd`; `total` ≤ 50; no row at 0 takes; the Ear writer is the Lesson path (`xp` 0, no `durationMs`); voice writes no row |
| 6 | no `resultMinutes`; no VoiceLevelTest clock | both |
| 8 | allowed list lacks sync.ts:39–50 and the `?.length` deps | has them |
| 8b | **absent** (`practiceResults`, G-RES) | present |
| 9 | no (b2), (d), (e), B14, `tv-hub-test-is-test-kind`, `tv-start-test-one-row` | present |
| A-PM-9 | absent | new |
| new | — | R2 (step 4 skips `statsAfterEvents` / `snapshot`) and m3 (`complete: false`) still to add |

**TV v13 (`273d3a15`) against BADGES v4:**
- §4.2 `test` row (:695) and changelog R4 (:96): "`testResult` writes it on both exits (`onTestDone` and the hub route's `onBack`)". v4 has `onTestEnd` from `onDone` and the header back.
- :695, :84 and :1213: "a test abandoned before its last step writes no row". This is superseded by the `complete: false` ruling (m3).
- :695 and :1212 cite BADGES v3 (`ce6091ba`) and "canonical as A-PM-3 in PM v5". TV lacks:
  - step 0b (no stats, XP, streak, review or snapshot from a `test` row; events flagged from the kind);
  - the Ear writer (Lesson path, `xp` 0, D18);
  - the voice test (no row, clock kind `test`);
  - `practiceResults()` / G-RES;
  - the `run` exclusion.
- The §8 client-reader row (:1212) has to gain those items.

---

## 5. Round 3 items

| Item | Status |
|---|---|
| R1 test rows | **Fixed in text.** Step 0b, the writers, 4b, 6, 8b and B6 (e) are present and match the code (`applyResult` :866–908, `statsAfterResult` stats.ts:390–406, `resultFromSession` :789, `bookResult` practice.ts:251–274, App.tsx:4283). New holes: R2 (`statsAfterEvents` in `recordDrillNow`) and m1 (list gaps) |
| R2 B11 | **Fixed.** Value types; TX 9; L06 2 · 3; T01 drums 25 · 100 · 250; D02 = levels + `LICKS`; one `'unbounded'` list, identical three times. Re-counted: every tier fits. Open: m5, m7 |
| R3 hub test | **Fixed** (`onTestEnd`, `run` excluded, B6 (b2)), subject to m3 |
| R4 sync | **Partly fixed.** D1, D2 and D17, carding by local evidence, `resultDays`, the `badgeFacts` store and the `firstClean` merge are all specified. But the row download is capped (R1), P05 is still device-local (R2), the evidence signal is wrong (R3) and `badgeFacts` writes are blind (R5) |
| m1 status / basis | **Not fixed** (m8) |
| m2 model location | **Fixed** in the file. The spec text is now the stale part (m8) |
| m3 T3 label | **Not fixed** (m8) |
| m4 T3 tolerance | Fixed (dedicated and daily ≤ 7) |
| m5 placed T4 | Fixed (report mode, narrow rule; the empty weeks stated and reproduced: 16 / 24) |
| m6 fine-pitch fixture | Fixed (19 / 20 = 0.764) |
| m7 `targetBpm`, test-only items | Fixed in BADGES (missing in PM v5) |
| m8 B13 allow-list | Fixed |
| m9 voice test | Fixed (no row, clock `test`, fixture d) |
| m10 P order | Fixed |
| m11 combined "Also" | Fixed |
| m12 `total` ≤ 50, no row at 0 | Fixed (TV still differs on abandonment, m3) |
| m13 F04 / F05 ahead of L01 | Fixed |
| m14 evidence `at` | Fixed in the rule (B3 (3)) |
| m15 D02 supply | Fixed |
| m16 placement XP | Fixed (D18) |
| m17 B6 fixtures | Fixed (a)–(e) |
| m18 E03 / `UNIT_LEN` | Fixed |

## 6. Owner examples

All six are still covered:
- persistence: P02, P03, P01, F21;
- a topic: C03, C01;
- a tempo rise: T02, T03;
- a new skill: L01;
- first hands together: F04;
- first contrary motion: F05.

Persistence is the one at risk, through R1 and R4: the owner's main measures undercount on a long horizon and on drill-only days.

## 7. To be clean

- **R1:** paged result download or a server aggregate, plus a > 1,000-row fixture.
- **R2:** test takes skip `statsAfterEvents` / `snapshot`, and P05 gets a synced source.
- **R3:** a device-session evidence set, and every merge path marked `origin: 'sync'`.
- **R4:** a reliable technique row (or wider badge days), plus a reload fixture.
- **R5:** a server-side merge for `badgeFacts`, or push after every pull-merge.
- The minor notes can ride along. m3 is already decided.

**Verdict: NOT CLEAN.**
