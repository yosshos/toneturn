# Review: SPEC-BADGES v6, round 6 (independent)

**Reviewed:** docs/SPEC-BADGES.md at `dc23656c` (branch `redesign-v2`). The uncommitted paged download in src/cloud/cloud.ts (offset paging, `RESULT_PAGE` 500) is counted as part of HEAD. HEAD has since moved to `05b7e98b` (PM v6, docs only). `git diff --stat bbe70eec HEAD -- src supabase` is empty, so every code citation resolves on the current tree.

**Cross-spec basis:**
- SPEC-TEACHER-VIEW v16 (`172b1cc6`). It was committed **before** BADGES v6 and is canonical for the parser, `openTakeXp`, the field map and the fixture names.
- SPEC-PROGRESS-MODEL v6 (`05b7e98b`, committed).
- SPEC-DAILY-ALLOCATION v10 (`99e0ee33`, committed). Both working copies equal HEAD.
- docs/REVIEW-BADGES-round5.md.

**What I re-ran or checked myself:**
- **Pacing model.** `node scripts/badge-pacing-model.mjs --unreached --t3` reproduces every §7.3 number:
  - T3 max 4 / 4 / 7 / 5 / 7 / 5;
  - casual T4 4 of 24, placed 16 of 24;
  - the same long-horizon list.
- **Live DB.** Read-only catalog and aggregate queries only:
  - `toneturn_badge_facts` does not exist yet (expected);
  - no fresh-start SQL function exists, so the "server delete" is a manual step;
  - `toneturn_practised_on` and `toneturn_streak` are unchanged;
  - `toneturn_lesson_results` checks are `total` 1..50, `xp ≤ total × 20` and `session_id` 4..64 characters, plus the unique key `(user_id, session_id)`. `rowCounts` (cloud.ts:90) clamps the first two on upload, so more segments are safe;
  - 10 live `tech-<ts>` rows use the legacy format.
- **Code paths read:**
  - App.tsx: `noteTake` / `techResult` (:2262–2276); the repertoire, path, real and taste exits (:2571–2598, :2753–2778); Licks `onUsed` (:4801–4803);
  - progress.ts: `recordDrillNow` (:1047–1071); `recordCompletion` (:1405–1413);
  - storage/practice.ts: `bookDrillTake` / `takeRun` / `bookResult` (:230–270), and the existing `pagehide` hook (:194–211);
  - streak sources: `practiceDays` / `streakOf` / `gemsOf` (progress.ts:1587–1618); `streakState` (streak.ts:92–140); every `streakOf` / `practiceDays` caller; `rebuildProgress` (sync.ts:34–80);
  - challenges and P05: `challengeFor` / `challengeProgress` / `completedChallenges` (ranks.ts:379–409); `addItems` / `countedItem` (stats.ts:305–326); every `statsAfterEvents` caller (progress.ts:1025, :1066, :1219, :1289, :1305);
  - level test: the Drills test view (:684–707); `SectionLevelTest`'s Skip (:3378) and Done (:3404);
  - `levelTested` / `DRILL_PREFIX` (courseStart.ts:154–210); VoiceLevelTest's `onDone` (VoiceLevelTest.tsx:218, Vocal.tsx:450); `freshStart.ts:79`.

**Coordinator decisions applied (treated as decided, not as findings):**
- the builder becomes `testSessionId(course, complete, ts = Date.now())`, with the regex bounded to `\d{1,16}` and the SQL twin using `regexp_match`;
- `DRILL_PREFIX.keys` is already `!/^(g|b|d|v)-/` in the working tree (courseStart.ts:157, uncommitted, with a test in tests/courseStart.test.ts). I verified it, so a voice test no longer marks keys as tested.

**Verdict: NOT CLEAN.** There are 3 blockers (R1–R3), a list of cross-spec mismatches and 15 minor notes.

What v6 fixed:
- **Flush timing.** The flush is on `pagehide` only, so a hide and resume keeps one row.
- **The tally fields.** The tally now carries `lessonId`, `course`, `lastAt` and `ms`.
- **Recovered rows** are dated by `lastAt`, carry `xpCounted` and subtract their XP from `openTakeXp`.
- **One `streakDays` function.** It really feeds the visible streak (`gemsOf` → `streakOf`, App.tsx:550) and every P reader, with `weeklyTarget`.
- **P05 double-counting is gone.**
- **Test exits** are tied to unmount.
- **The `badge_facts` checklist from round 5 §3** is closed.
- **The `day:` and `set:` evidence ids** exist.

What is still open:
- **Step 10's segment close** does not reach the counters that the exits actually write from. The flush can also drop a run.
- **P05's new sources** no longer match the monthly challenge the app shows.
- **`testRun` recovery** has no lock.

---

## 1. Blockers

### R1. Step 10: the closed segment still leaks into the exit row, and the flush can lose the run it closes

**Evidence**

**(a) The exit row is not built from the tally that the flush clears.**
- Every technique exit writes from App refs and from the screen's own counts:
  - `techResult` uses `t0 = Math.max(takes ?? 0, drillSession.current.takes)` and `xp = drillSessionXp.current` (App.tsx:2269–2271);
  - the repertoire exit (:2585–2587), `realDrillsDone` (:2755–2757) and `tasteDrillsDone` (:2773–2775) do the same;
  - `takes` / `clean` come from the Drills screen's own state.
- Step 10 says a flush "clears the tally, calls `takeRun()`, and releases the lock". The tally is the localStorage `toneturn.techRun`. It does not reset `drillSession` / `drillSessionXp`, and it cannot reset the screen's counts.
- After `pagehide` → `pageshow` (persisted), React state survives. Take the spec's own fixture: 5 takes, then `pagehide`, then 5 takes, then exit.
  - The exit row's `total` = max(10, …) = **10**, on top of the flushed 5. So 15 takes are counted, and `firstTry` is inflated the same way.
  - If the refs are not reset, the exit's `xp` also holds all 10 takes' XP.
  - On this device `openTakeXp` clamps at 0, so the device looks right.
  - But the server's `week_xp` sums both rows, and so does every rebuild, because `rebuildProgress` re-applies rows with `xpCounted: false` (sync.ts:36). That is doubled league XP and doubled XP on any second device.
- So the fixture "two rows that together hold all 10 takes, with XP counted once" fails on a faithful build of the text.

**(b) The flush can lose the run.**
- `recordCompletion` is an async IndexedDB read-modify-write: `await loadProgress()`, then `putProgress` (progress.ts:1405–1413).
- Started from a `pagehide` that unloads the page (`persisted: false`), the second transaction often never commits.
- Step 10 clears the tally in the same handler. So when the write does not land, nothing is left to recover. The takes are gone from the row, and with them from `resultDays`, P03, P04, Best week and the teacher view.
- This is exactly the "closed tab / swipe-away" case that step 10 exists for.

**(c) One key and one lock name per device.**
- `toneturn.techRun` and `navigator.locks.request('toneturn-techrun', …)` are one per origin.
- If a second tab or the installed PWA starts its own run while the first is live:
  - its lock request waits indefinitely, so the "holds it while the run lives" rule cannot be met;
  - its `recordDrillNow` overwrites the first run's tally.
- The two-tab fixture only *opens* the second tab, so it does not catch this.

**Fix**
- **One source.** The persisted tally is the only source of a technique row's `total`, `firstTry`, `xp` and `durationMs`.
  - `techResult` and the other `xpCounted` exits read and clear it.
  - `drillSession` / `drillSessionXp` either go, or are reset together with it.
  - An exit no longer takes the screen's own `takes` / `clean` through `Math.max`. If they are kept as a floor, they count only takes since the segment opened.
- **Key per session.** Use `toneturn.techRun:<sessionId>` with the lock `toneturn-techrun:<sessionId>`. Recovery walks every stored tally and writes the ones whose lock it can take (`ifAvailable`).
- **Clear only on commit.** On `pagehide`, write the row with the tally's own id, and **delete that tally only when the write resolves**. A tally that survives is written at the next start. That double write is a no-op by `applied` (`complete:<id>`, progress.ts:1407), which is exactly where idempotency by id is the right tool.
  - A `pageshow` (persisted) return opens a new id for the next take, whatever the old write's state.
- **Name the `bookResult` change.** HEAD's `xpCounted` branch always books the tail and calls `takeRun()` (practice.ts:262–266). It must skip both when the row carries `durationMs`.
- **Fixtures:**
  - bfcache with screen count 10: the rows' totals are 5 + 5, and server-side XP is the take XP once;
  - `pagehide` with the IndexedDB write aborted: the next start writes exactly one row with all the takes;
  - two tabs, each with a live run: two rows, neither overwritten.

### R2. P05 no longer equals the monthly challenge the app shows: game and lick answers left its sources

**Evidence**
- **What the visible challenge counts.** `challengeProgress(challengeFor(month), statsDays)` (ranks.ts:385–397, shown at Badges.tsx:112; `completedChallenges` :399) counts correct answers in `statsDays[*].byArea`. That is filled by:
  - rows, through `statsAfterResult` (progress.ts:880);
  - **every local event writer**, through `statsAfterEvents`: `recordGameRounds` (:1025), `recordDrillNow` (:1066), `recordGame2` (:1219), `recordRatingEvents` (:1289; e.g. Licks `onUsed`, App.tsx:4803, and 7 other UI calls) and `recordTrueFalse` (:1305).
- **What v6's P05 counts.** It reads only:
  - row items of `practiceResults(p)`;
  - `chal:<month>:<device>`, from a counter that "`recordDrillNow` bumps for practice takes".
- **Effect.**
  - A month whose challenge the app shows as reached through game rounds, true/false rounds or lick uses gives **no P05 tier**. The badge contradicts the screen the learner just saw ("challenge done").
  - The P family is the owner's main persistence measure, and P05 is defined as "months whose challenge tier is ≥ 1".
  - Under-credit is not unmeasured credit, but it is a real bug: two readers of one fact disagree. It is the same class as round 5 R2, which v6 fixed for the streak with one function.

**Fix**
- Bump `toneturn.chalOwn` at **every non-row `statsAfterEvents` call site**: the five writers above, practice events only (never `test` or `set`), and only `countedItem` events in `challengeFor(month).area`.
- Make the visible challenge card and `completedChallenges` read the **same** function as P05: row items plus Σ `chal:*` plus `chalwon:*`. Then they agree by construction, as the streak does.
  - Alternatively, state the divergence and drop "months whose challenge tier is ≥ 1".
- **Fixture:** a month reached by game rounds alone gives P05 I, and the challenge card shows the same tier on both devices.

### R3. `toneturn.testRun` recovery has no lock, so a second instance writes a second row for one test

**Evidence**
- **No lock.** The techRun recovery is guarded by a Web Lock. The testRun recovery is not: "At the next start, a `toneturn.testRun` left behind writes its row".
  - If a second tab or the installed PWA opens during a live test, it sees the testRun and writes a `test-<course>-a-<ts>` row.
  - The live test then finishes and its unmount writes a `c` row.
  - The result is **two rows for one test**. The teacher's `tests[*]` shows an abandonment that never happened. This breaks "exactly one row" (step 5) on the same two-instance path that step 10 guards against.
- **Clearing order.** Step 5 clears `toneturn.testRun` "in the unmount call", before the async write commits. A page that dies in between leaves no row.
  - The coordinator's `ts` argument makes the id deterministic. The text must also say that both the unmount write and the recovery pass `ts = startedAt`, so a repeat is a no-op by `applied`.

**Fix**
- **Lock.** `TechLevelTest` holds `navigator.locks.request('toneturn-testrun', …)` while mounted. Recovery runs only `ifAvailable`.
- **One id.** Both paths call `testSessionId(course, complete, startedAt)`. Clear `toneturn.testRun` only when the write resolves.
- **Fixtures:**
  - a second tab opened during a live test writes nothing, and the test's own end writes one row;
  - unmount with the write aborted, then a reload: one `a` row.

---

## 2. Cross-spec mismatches (to settle before the build)

### 2.1 TV v16 (`172b1cc6`) against BADGES v6

| Item | TV v16 | BADGES v6 |
|---|---|---|
| Pins | header: BADGES **v5** (0a20bc12) | header, §1.1, §2.3, §2.6, §3.4, step 10: **TV v15**. TV v16 was committed first (BADGES v6's parent is 172b1cc6) |
| Instrument test exits | §4.2 :809: `onTestEnd` from `onDone` (complete) **and the header back** (incomplete) | step 5: **only from the unmount**; the header back only navigates (the binding main-session rule) |
| Signature | `onTestEnd({takes, clean, complete})` (:73, :809, :1343) | `onTestEnd(complete, { takes, clean })` |
| Abandoned fixture | `tv-test-end-header-back-incomplete` (:763, :1320) | the unnamed "Abandoned exits (i)–(iv)" in 9b, while claiming "TV's fixture names" |
| Streak function | `practiceDays` (:776 copied step 0, :1340, :1342; :1346 "§2.4 reads `practiceDays`") | `streakDays` replaces `practiceDays` |
| SQL parser | :807 "never `split_part`" | header :9 still says "`split_part`" (step 5 says "not `split_part`") |
| `testSessionId` | `(course, complete)` | decided: `(course, complete, ts = Date.now())`, regex `\d{1,16}`, SQL `regexp_match`; both specs must write it in |
| Client-only streak sources | purchases, `g:` events, `stats.days` (:1047) | "the one device-dependent input" = `stats.days` marks (m1) |

The unmount ruling is the main session's, so TV v17 takes BADGES' exit rule. Then **one signature** must be chosen; TV's object form is the binding one. TV v17 must also rename `practiceDays` → `streakDays` and add the abandoned-exit fixture names.

### 2.2 PM v6 (`05b7e98b`) against BADGES v6

- **Pins.** The header pins BADGES **v4** and TV **v13** (:7, :29, :128).
- **§3A.8 is v4's A-PM-3:**
  - `onTestEnd({ takes, clean })` from `onDone` and the header back, with the old citations :701–704 / :687 (:774);
  - `practiceDays` (:727, :797, :822);
  - none of the following: test ids or `testOf`, the abandoned rule, steps 9b and 10, `streakDays`, the `chal:` writer exclusion in step 4, the unmount rule, or `testRun`;
  - the old fixture names `tv-hub-test-is-test-kind` / `tv-start-test-one-row` (:836, :1676);
  - its note for TV still says "TV v12".
- **E0.** E0 (:1676) lists "steps 0–9", but BADGES v6 E0 is 0–10.
- So "PM copies all of A-PM-3" has not happened.

### 2.3 DA v10 (`99e0ee33`) against BADGES v6

- **Pins.** DA pins BADGES v4 and TV v13 (:23, :191, :1283).
- **Content.** Its "Measured take" text (:191) is compatible with v6 D8, which is unchanged in substance. Only the pins need updating.
- **Naming.** DA's `practiceDays` is a *setting* (days per week, :200, :560, :630), not the deleted function. No clash, but worth one line in BADGES §1.1 so a reader does not take `streakDays` as a rename of DA's field.

### 2.4 Inside BADGES

- **Adoption list.** The header (:11) and step 10's preamble (:1196) say "TV copies steps 0, 0b, 5 and 6". :1382 adds the `streakDays` rule and step 10's `xpCounted` subtraction. Use one list.
- **Build phase.** §9's E0 row has steps 0–10, while B0 also lists "the step 10 tally, Web Lock, `pagehide` flush and recovery; `toneturn.testRun`". Pick one phase.

---

## 3. Minor notes

1. **`streakDays` has three device-local inputs, not one.**
   - `rebuildProgress` keeps `daily: local.daily` (sync.ts:47) and the `g:` events from local only (:40, :53), as well as the `stats.days` marks.
   - D17, §1.1 and §1.4 call the `stats.days` marks "the one device-dependent input". B10's exemption ("a day whose only source is a local `stats.days` mark") must name daily-only and `g:`-only days too, or the B10 fixture fails on a correct build.
   - The behaviour is fine: both readers move together.
2. **Evidence ids still missing or too coarse.**
   - P03 has no named evidence id: `resultDays` aggregates per day and loses the row id that crossed.
   - P05 has no named evidence id either.
   - P04's `day:<d>` is appended at the day's *first* take. A day whose plan minutes are reached in a later session that day (a new `sessionStorage`) never cards. Use the row that crossed (`row:<id>`) for P03 and P04.
   - The badge effect (§2.6) must never fold a merge and a local write into one `'local'` evaluation. `day:<today>` is in the evidence set all day, so a merged row from another device for today would otherwise card. State it: an evaluation is `'sync'` if any merge landed since the last one.
3. **Bound the tally's `ms` and the day.**
   - The tally's `ms` must follow `run`'s `RUN_STALE_MS` reset (practice.ts:239, :243). Otherwise the hide-and-resume fixture's "`resultDays` ms equals the ledger's technique ms" is undefined.
   - A run that crosses local midnight should close its segment, like a course change. Otherwise the earlier day's drill minutes land on the exit day (P03, P04, Best week).
4. **Licks `onUsed`** (App.tsx:4801–4803) adds XP to `drillSessionXp` outside `recordDrillNow` (and outside `progress.xp`). An exited row and a recovered row then differ. Either the tally takes it, or it leaves the row.
5. **The repertoire-as-drills exit** writes `repResult(…, true)` (App.tsx:2585–2593), not a `tech-` row. State the recovered row's shape for such a run: its lesson id, session id and score. Otherwise its kind and TV's parity are again undefined.
6. **`tech-<course>-<ts>` needs a named strict parser** for `rowCourse`. State that the 10 live legacy `tech-<ts>` rows give `null`, so they count for no course-scoped badge.
7. **`badge_facts` details:**
   - **Exact keys.** Match the prefix map by **exact key** for the colon-less keys (`vocalOctave` must not fall under `vocal`), and by `<prefix>:` otherwise.
   - **The cap.** At the cap, reject only **new** keys and accept updates to existing ones. A raised batch would block the retry queue for every later `max` / `min` update.
   - **Fresh start.** It must also clear `toneturn.chalOwn` and the install id. Otherwise the `max` re-push restores pre-cutoff counts with a new `at` that passes the cutoff filter.
8. **Fresh start carries old streak days.** freshStart.ts:79 copies `practiceDays(old)` into `stats.days`, so `streakDays`, and with it P01, P02, F20 and F21, re-earn from pre-cutoff days, and only on the device that ran the fresh start. State it, or filter those days out of the P readers.
9. **The test's `complete` flag means Done was pressed on the summary** (Drills.tsx:3404). Leaving from the summary screen writes an `a` row and drops the summary, which is HEAD's `drillStart` behaviour. State it, or treat "summary reached" as complete and apply the summary on unmount. This is a UI choice, so no owner question is needed.
10. **`toneturn_badge_facts.v` has no bounds.** It is the user's own data, so this is acceptable, but say so. A `CHECK (v between -1e6 and 1e6)` and `at ≤ now() + 5 min` (as on results) cost nothing.
11. **Paging.** Keyset paging on `(completed_at, session_id)` is right, and `session_id` is unique per user. It still misses a row inserted behind the cursor during one sync, for example a recovered row dated `lastAt`. That row arrives at the next sync and does no lasting harm. Say so in the header.
12. **Stale text:**
    - the header: "v6 is in the working tree" (it is `dc23656c`); "Verified against HEAD `bbe70eec`"; "TV v15 canonical";
    - F21 ("badge day") and the Records row ("badge days with freezes; **synced**"), which contradicts the stated device-dependence;
    - E05 still says "Merge: max `n` and `k` per level, union of days", although §0.7 m7 says the per-field merge was withdrawn (`finePitch` is `rebuilt`);
    - B6 asserts that `practiceDays` is unchanged, but it should be `streakDays`;
    - B7's test and §2.4 still name `pieceMemory`, but it is now `badgeFacts` `piece:*`;
    - §10's status line ("PM v6 copies both" of v4) and §9's precondition ("PM v4 absorbs A-PM-1 … A-PM-8");
    - §1.1 cites App.tsx:4727 for `weeklyTarget`. The streak call site is App.tsx:550 (`gemsOf`); :4727 is the StreakSheet prop.
13. **P04 and P01 read today's settings for the past.** P04 reads today's `settings.dailyMinutes` for every past day, and P01 today's `streakWeekly` for the whole history. A settings change re-scores the past (upward only, since the log only adds keys). State it as accepted.
14. **The `toneturn.techRun` write is not atomic with the progress write.** It sits beside `recordDrillNow`'s IndexedDB `kv.set` (progress.ts:1068), so it is not atomic with it. A crash between the two leaves one take's XP in `openTakeXp` but not in the tally. That is device-local only, but state it.
15. **Pacing and B11.** The model reproduces, and every tier is reachable by supply. The `'unbounded'` list is identical in D13, §1.4 and B11. P05's narrower v6 source makes it slower but not unreachable. R2's fix restores the old supply.

---

## 4. Checklist answers

**1. Step 10 recovery, end to end.**
- **What works.**
  - The `pagehide`-only rule removes round 5's hide-and-resume loss.
  - `lastAt`, `durationMs = ms`, `lessonId` and `xpCounted` with the `openTakeXp` subtraction are right. That subtraction matches TV v16 §4.2 3c.
  - The Web Lock is the right guard against a second instance flushing a live run.
- **Where it breaks.**
  - The "fresh id on bfcache return" is defeated by the exits' refs and screen counts, which doubles takes and (on the server) XP.
  - A flush on unload can drop the run because the tally is cleared before the async write commits.
  - One key and one lock name per device break two live runs (R1).

**2. `streakDays`.**
- **Unified.** One function feeds the visible streak (`gemsOf` → `streakOf`, App.tsx:550, `settings.streakWeekly`) and P01 (`.best`), P02, P04, F20, F21 and the record. `weeklyTarget` rest days and freezes are shared (streak.ts:93, :134). Games count, as in TV.
- **Device dependence.** The stated device-dependence is incomplete: `daily` and `g:` events are device-local too (m1).
- **Fresh start.** freshStart.ts:79 carries old days in (m8).

**3. P05.**
- **No double counting.** A device mirrors only its own counter, and row answers come from synced rows. Folding into `chalwon:` and pruning after 13 months are sound. A fold happens only at tier ≥ 1, so a late push from another device can still create one later.
- **New gap.** The sources dropped the game, true/false and rating-event answers that the visible challenge counts (R2).
- **Fresh start** must also clear the local counter (m7).

**4. Test exits.**
- **`onTestEnd`.** An unmount cleanup calls `onTestEnd` once per mount. Takes = 0 writes nothing, which also covers the StrictMode double mount. Skip (:3378) exists only at the intro, so it cannot write a row.
- **`testRun` recovery** covers reload and close.
- **Gaps.**
  - Two instances give two rows.
  - The unmount write and the recovery must both pass `ts = startedAt` (R3).
  - Leaving from the summary screen counts as abandoned (m9).
  - The voice rule no longer leaks into keys: fixed in the working tree (courseStart.ts:157). Step 5's "only that `DRILL_PREFIX` entry has to be added" should now also cite the keys change.

**5. `toneturn_badge_facts`.** Every check from round 5 §3 is met:
- select-only RLS, writes only through the SECURITY DEFINER RPC;
- the rule from a server-side prefix map, unknown prefixes rejected;
- the 2,000 cap and 64-character keys;
- the cutoff filter on pull, and the table in the fresh-start delete;
- `'replace'`, pulled after `mergeSynced`.

The remaining notes are details (m7, m10).

**6. `day:` / `set:` carding ids.** No merge can append to `badgeEvidence`, and every merge path evaluates with `origin: 'sync'`. So a merge alone never cards. Two residues:
- `day:<d>` is day-coarse, so the effect must not fold a merge into a `'local'` evaluation;
- P03, P04 and P05 need row-level ids (m2).

S01 and S02 stay dot-only, as stated.

**7. B11 and pacing.** The model reproduces exactly. No new unreachable tier was found (m15).

**8. Consistency.** See §2: TV v16 (exit rule, signature, fixture, `practiceDays`, pins), PM v6 (still v4's A-PM-3), DA v10 (pins only), and BADGES' own adoption list and phase.

**9. Round 5.**

| Item | Status |
|---|---|
| R1 step 10 | **Partly fixed.** `pagehide` only, tally fields, `lastAt` / `ms` / `lessonId` / `xpCounted`, the `openTakeXp` subtraction, a lock and the fixtures are all in. The closed segment still leaks through the refs and screen counts, the flush can drop the run, and the key and lock are one per device (R1 here) |
| R2 badge days | **Fixed** in design (one `streakDays`, `weeklyTarget`, games count, F20 and §2.3 fixed, the streak fixture). m1 and m8 are residues |
| R3 P05 | **Double-count fixed.** The source is now narrower than the visible challenge (R2 here) |
| R4 test exits | **Mostly fixed** (unmount, header back only navigates, `testRun`, the abandoned fixtures). The lock gap remains (R3). The voice / keys leak is fixed in code (working tree) |
| m1 stale text | Partly: changelog order and the E0 row are fixed. The header, the pins and `split_part` remain (m12, §2.1) |
| m2 evidence ids | Added (`day:`, `set:`). P03 / P04 / P05 are open (m2 here) |
| m3 recovered rows | Fixed |
| m4 `rowCourse` | Fixed (`stepCatalogue`, path.ts:341). The technique parser is unnamed (m6 here) |
| m5 keyset | Asked for. The residue is stated in m11 |
| m6 `lessons_done` | Fixed (TV-owned) |
| m7 field map | Fixed, but E05's row still carries the withdrawn merge (m12) |
| m8 `levelTested` | Fixed |
| m9 tally course | Fixed. Add the midnight rule (m3 here) |
| m10 Effect line | Fixed (holds by `streakDays`) |
| m11 B6 | Fixed (b3) |
| m12 B10 | Stated, but incomplete (m1 here) |

**Owner examples.** All six are still covered:
- persistence: P02, P03, P01, F21;
- a topic: C03, C01;
- a tempo rise: T02, T03;
- a new skill: L01;
- first hands together: F04;
- first contrary motion: F05.

Persistence is again where the open items sit (R1, R2).

## 5. To be clean

- **R1.** The tally is the single source of the exit row. Keep one tally and one lock per session id. Clear a tally only after its write commits, with a no-op repeat by id. Make the `bookResult` skip explicit. Add the bfcache, aborted-write and two-live-runs fixtures.
- **R2.** Mirror every non-row `statsAfterEvents` writer into `chalOwn`, and make the visible challenge read P05's function.
- **R3.** Add the `testRun` lock, pass `ts = startedAt` on both paths, and clear `testRun` on commit.
- **§2.** TV v17 takes the unmount rule and one `onTestEnd` signature, renames to `streakDays`, adds the `ts` builder and the fixture names. PM recopies v6's A-PM-3 (steps 0–10 and 9b). Update DA's pins. BADGES uses one adoption list and one phase for step 10.
- The minor notes can ride along.

**Verdict: NOT CLEAN.**
