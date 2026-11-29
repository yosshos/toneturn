# Review: SPEC-BADGES v5, round 5 (independent)

**Reviewed:** docs/SPEC-BADGES.md at `0a20bc12` (branch `redesign-v2`), with the uncommitted paged download in src/cloud/cloud.ts counted as part of HEAD. HEAD has since moved to `2719fba4` (TV v15, docs only); `git diff --stat 357ccc4e HEAD -- src supabase` is empty, so every code citation resolves on the current tree.

**Cross-spec basis:**
- SPEC-PROGRESS-MODEL v5 (`aa7e62fb`, its §3A.8), and the v6 working copy (which copies BADGES **v4**);
- SPEC-TEACHER-VIEW v14 (`357ccc4e`) and v15 (`2719fba4`, committed after BADGES v5);
- docs/REVIEW-BADGES-round4.md.

**What I re-ran or checked myself:**
- `node scripts/badge-pacing-model.mjs --unreached --t3` reproduces every §7.3 number: T3 max 4 / 4 / 7 / 5 / 7 / 5; casual T4 4 of 24; placed 16 of 24; the long-horizon list (T01 IV, D01 IV, D02 IV, D04 IV, E06 IV, S01 III–IV).
- Live DB, read-only catalog queries:
  - `toneturn_practised_on(p_user uuid, p_day date, p_tz text) returns boolean`, SECURITY DEFINER, EXECUTE granted only to `postgres` and `service_role`;
  - `toneturn_streak(p_user, p_tz) returns integer`, same grants;
  - no `toneturn_result_kind`, `toneturn_test_session`, `toneturn_test_of` or `toneturn_badge_facts` yet (expected: these are spec);
  - 2 users, at most 33 result rows each;
  - `toneturn_friends.lessons_done` excludes `placement` but not `technique-test`.
- Code: `recordCompletion` (progress.ts:1405–1407), `applyResult` (:866–868), `recordDrillNow` (:1047–1071), `practiceDays` / `streakOf` (:1587–1600), `streakState` (streak.ts:92), `rebuildProgress` (sync.ts:34–80), `bookDrillTake` / `takeRun` / `bookResult` (storage/practice.ts:230–275), `techResult` (App.tsx:2268–2276), the Drills test view (Drills.tsx:684–706), `challengeFor` / `challengeProgress` (ranks.ts:380–409), `addItems` (stats.ts:314–326), `levelTested` (courseStart.ts:206–210), `CourseId` (courses.ts:9), and the paged `syncProgress` diff.

**Verdict: NOT CLEAN.** There are 4 blockers (R1–R4), a list of cross-spec mismatches that must be settled before the build, and 12 minor notes.

What v5 fixed:
- **The paged download** really delivers every server row. `resultDays` is complete, and the 1,200-row fixture is right.
- **A-PM-3 step 4** now skips `statsAfterEvents` and `snapshot` at the exact call sites (progress.ts:1066–1067).
- **`badgeEvidence`** is sound for the writers it names: no merge path can append to it.
- **`badgeFacts`** has its own table, with a server-side merge per key.
- **The test session id** carries course and completeness through sync.

What is still open:
- The new run recovery (step 10) loses takes.
- The new badge-day source cannot be called by the client and does not equal the visible streak.
- The new P05 source double-counts.
- The abandoned-test ruling is met only for one exit.

---

## 1. Blockers

### R1. Step 10's flush on `visibilitychange: hidden` and its idempotency by `sessionId` together drop every take after the first hide

**Evidence**
- Step 10 writes the pending row "on `pagehide` and `visibilitychange: hidden`". It then relies on "`recordCompletion`, which is idempotent by `sessionId` … A normal exit writes the same `sessionId`".
- On HEAD, a second write with the same id is a no-op everywhere:
  - `recordCompletion` returns early: `if (p.applied.includes(\`complete:${r.sessionId}\`)) return p;` (progress.ts:1407);
  - `bookResult` returns early: `if (l.booked.includes(r.sessionId)) return r;` (practice.ts:252);
  - the upload uses `upsert(…, { ignoreDuplicates: true })` (cloud.ts:147, :152).
- `visibilitychange: hidden` is not the end of a run. It fires on every app switch, screen lock or notification shade on a phone, and the run then goes on.
  - Every take after the first hide is lost from the row: its `total`, `firstTry`, `durationMs` and `xp`.
  - So it is lost from `resultDays`, P03, P04, Best week and the server's `week_xp`.
  - On this device the take XP stays in `progress.xp`. Under TV v15 it also stays in `openTakeXp` for good, because the dropped write never subtracts it. Device XP and server XP diverge.
- **Four more gaps in the same step:**
  - **`completedAt` of a recovered row is not stated.** Written "at the next start", the natural value is *now*. That credits the badge day, the streak day and the hours to the wrong day. The tally has `startedAt` but no last-take time.
  - **Duration at recovery.** The row goes through `bookResult`'s `xpCounted` branch, whose `ms = takeRun() + tail` (practice.ts:262–266). After a restart `run` is empty, and the tail books the new page's first lap as technique time. The row must carry `durationMs = tally.ms` and skip both `takeRun()` and the tail.
  - **A second tab or window steals a live run.** "At the next start if `toneturn.techRun` holds an unwritten run" also fires when a second tab or the installed PWA opens while the first tab's run is live. That tab writes the row, and the live tab's own exit is then dropped (as above). The key is one per device, not one per tab.
  - **`lessonId` is not in the tally.** Exits write `technique`, `technique-songs` and others (App.tsx:2079 … :5146). A recovered row's kind is undefined, so `resultKind` and the B10 kind parity are too.
- Step 10 does not mention `xpCounted: true` or TV v15's `openTakeXp` subtraction for flushed or recovered rows. Both are needed so XP counts once.

**Fix**
- **A flush closes the segment.** Write the row, clear the tally, call `takeRun()`, and rotate the session id. The next take opens a new `tech-<ts>` row. A hidden-then-resumed run then gives two rows that together hold every take, which is idempotent and loses nothing.
  - Alternatively, flush only on `pagehide` with `event.persisted === false`, plus next-start recovery, and never on `visibilitychange`.
- The tally holds `{ sessionId, lessonId, course, takes, clean, xp, ms, startedAt, lastAt }`. A recovered row has `completedAt = lastAt`, `durationMs = ms`, no tail, `xpCounted: true`, and TV v15's `openTakeXp` subtraction.
- **The live run holds a Web Lock** (`navigator.locks.request('toneturn-techrun')` for the life of the run). Next-start recovery runs only when it can take that lock.
- **Fixtures:**
  - hide → 5 more takes → exit: every take is in the rows, and `resultDays` ms equals the ledger's technique ms;
  - reload the next day: the row is dated the practice day;
  - two tabs: the live tab's run is not flushed by the other.

### R2. Badge days "from `toneturn_practised_on`" cannot be built as written, and they do not equal the streak the app shows

**Evidence**
- **The function returns no days.** On the live DB, `toneturn_practised_on(p_user, p_day, p_tz)` returns a **boolean** for one day. EXECUTE is granted only to `postgres` and `service_role`. TV v14 and v15 change its predicate but keep it boolean and server-internal; its callers are `duets_view`, `gift_send` and `nudge`.
  - So "the days `toneturn_practised_on` returns …, cached on each sync" (§1.1, D17) has no client call.
  - The cache field is not named, so it is also missing from `rebuildProgress`'s keep list and from TV v15's `PROGRESS_FIELD_CLASS`.
- **"By construction" equality with the visible streak is false.** The visible streak is `streakOf(p, purchases, now, weeklyTarget)`, which is `streakState(practiceDays(p), …)` (progress.ts:1599–1600, with `weeklyTarget={s.streakWeekly}` at App.tsx:4727).
  - `practiceDays` adds `stats.days` (the five-answer mark, puzzles with points, `withSessionRecord`, any take with XP), `daily`, and `g:` event days (progress.ts:1587–1596).
  - TV §4.3 lists these as **client-only, expected divergences** from the server rule.
  - Badge days take only today from the client rule. So on any past day with only such a source, the app shows an unbroken streak while P01 breaks. That is round 4 R4's symptom, narrowed but not gone.
  - P01 also ignores `weeklyTarget` rest days (streak.ts:93, :134), which the visible streak forgives.
- **The day rules disagree.** §1.1 says the server rule excludes `games`. TV v14 and v15 §4.3 count game rows (only `reward`, `self` and `test` are excluded; the older v14 note at :247 still says `games`).
- **Stale text in BADGES itself still defines badge days as `resultDays`:**
  - F20 "(§1.1: days of `resultDays` with n ≥ 1)";
  - §2.3 "badge days (`resultDays`, §1.1)".

**Fix**
- **One function for both readers.** Define a client `streakDays(p, s)` that both the visible streak and P01, P02, P04, F20, F21 and the Longest-streak record call.
  - Its days come from the full paged row set by TV's kind rule (games included; `test`, `self` and `reward` excluded), plus `daily` and today's local mark.
  - The client-only sources either join both readers through a synced carrier (a row, or `dev.practised`) or leave both. Then the streak and P01 agree by construction.
- **Or use a server day list.** Add a client RPC `toneturn_my_practice_days(p_tz) returns setof date` (SECURITY DEFINER, `auth.uid()`, the same predicate), cache it in a named `Progress` field classified in TV's field map, and state the remaining divergence honestly. Do not claim "by construction".
- Either way:
  - pass `weeklyTarget` to P01;
  - fix F20 and §2.3;
  - settle the `games` rule with TV;
  - add a fixture with a puzzle-only past day and a weekly-target rest day, in which P01 equals `streakOf(...).best`.

### R3. P05's `area:<day>:<area>:<device>` writer in `applyResult` counts other devices' answers, so P05 is reached on fewer real answers

**Evidence**
- §2.3 and P05 name the writers "`recordDrillNow` and `applyResult`". They sum the per-device values, and rely on "each device writes its own counted answers".
- **`applyResult` is the rebuild reducer.** `rebuildProgress` folds every server row through it (sync.ts:36), and TV's `mergeSynced` applies extra rows through it too.
  - A writer there either runs a side effect inside a pure reducer, or (if it fires) writes device A's row answers under device B's key on B's next sync. The sum over devices then counts A's answers twice.
  - Any value taken from local `statsDays` has the same flaw, because `mergeStatsDays` (sync.ts:55) and TV's `mergeSynced` merge other devices' days into it.
- **The result is unmeasured credit.** `challengeProgress` compares the month's correct answers in one area with fixed tiers (ranks.ts:385–397), so a doubled count reaches tiers early.
- **Row answers need no mirror at all.** With the paged download, every row's `items` are on every device.

**Fix**
- **Row answers:** P05 reads them from `practiceResults(p)` items (`countedItem`, kind ≠ `test`).
- **Drill-take answers:** mirror only these, from `recordDrillNow`, out of a **device-local counter of this device's own takes**. The counter is never rebuilt or merged.
- **Key:** only the month's challenge area counts (`challengeFor(month).area`, ranks.ts:380), so key the mirror `chal:<month>:<device>`. That is 12 rows a year per device instead of days × areas × devices.
- **Fixture:** device A answers 40 Ear items. After B syncs, B's P05 value is 40, not 80.

### R4. The abandoned-test ruling is met only for the header back; every other way out of a test writes no row

**Evidence**
- **The ruling:** an abandoned test with at least 1 take writes one test row. Step 5 calls `onTestEnd` only from `onDone` (Drills.tsx:702–705) and from the header back (Drills.tsx:688).
- **Other exits write nothing.** A test also ends when:
  - the learner leaves the drills route by the app's navigation (menu, bottom bar, Android back on the hash route);
  - the page reloads;
  - the tab closes.

  In each case `TechLevelTest` unmounts, and no row is written. Step 10 does not cover it, because "Test takes never enter this tally".
- **The header back cannot pass the counts as written.** The header back is Drills' own `head(tx.test, () => …)` (:688), which does not hold `TechLevelTest`'s take and clean counts. The spec says "`TechLevelTest` calls it … from the test's header back".
- **Effect:** the teacher's `tests[*]` (TV §4.1, an abandoned test is "a level-test event the teacher sees") misses most real abandonments.

**Fix**
- `TechLevelTest` calls `onTestEnd` exactly once:
  - from `onDone` with `complete: true`;
  - otherwise from its unmount cleanup, with `complete: false` when takes ≥ 1.
- Persist `toneturn.testRun` (`{ course, takes, clean, startedAt }`) after each test take. Write the `a` row at the next start when the test did not end, with the session id built from `startedAt`.
- The header back only navigates.
- **Fixtures:** 2 takes, then the Today tab, gives one `test-<course>-a-<ts>` row; 2 takes, then a reload, gives one row at the next start.

---

## 2. Cross-spec mismatches (to settle before the build)

### 2.1 TV v15 (`2719fba4`) against BADGES v5 A-PM-3

| Item | TV v15 | BADGES v5 |
|---|---|---|
| Parser | `testOf(sessionId) → {course, complete} \| null`; SQL `toneturn_test_of(p_session)` with `split_part`; checked in `tv-kind-parity-sql` | `parseTestSession(id) → {course, complete, ts} \| null`, regex `^test-(ear\|voice\|keys\|guitar\|bass\|drums)-(c\|a)-([0-9]+)$`; SQL `toneturn_test_session(p_session) returns table(course, complete)`; checked in `badges-test-session-parity` |
| Ear test course | from the row's own course, "`ear`, `jazz` or `voice`" | hard-coded `testSessionId('ear', true, now)` |
| `openTakeXp` | subtracted when a technique row is written; assumes an orphaned session's row is never written | step 10 writes orphaned and flushed rows without naming `openTakeXp` or `xpCounted` (R1) |
| Server streak | game rows count | §1.1: `games` excluded (R2) |
| Fixture names | `tv-hub-test-then-practice-onBack`, `tv-test-end-on-done-one-row` | step 9: `tv-hub-test-is-test-kind`, `tv-start-test-one-row` |
| Pin | aligned to BADGES v4 | — |

The main-session ruling is "one parser shared by client and SQL", so one name, one SQL form and one Ear rule have to be chosen.

Two further problems:
- `jazz` is not a `CourseId` (courses.ts:9: ear, voice, keys, guitar, bass, drums), so TV's Ear rule cites a course that does not exist.
- BADGES' hard-coded `ear` mislabels a placement opened under another active course (`openPlacement` reads `s.activeCourse`, App.tsx:1384).

### 2.2 TV v14 (`357ccc4e`) against BADGES v5

- **Session id:** `test-<course>-<ts>`, with `complete: false` as a row field that has no server carrier (:767, :663). v5 codes it in the id instead.
- **`onTestEnd`:** `onTestEnd({ takes, clean })` with no `complete` (:759), and the old citations :701–704 / :687.
- **Server streak:** the "not `reward`, `self` or `games`" note (:247) contradicts its own §4.3 (:990, games count).
- **Stale reader row:** :1288 says "SPEC-BADGES §2.4 reads `practiceDays`, so P01, P02, F20 and F21 move with the piece-coach change". v5 reads streak days instead, and the piece-coach change still needs to reach badge days (R2's single function covers it).

### 2.3 PM v5 (`aa7e62fb`, §3A.8 = BADGES v3) and PM v6 (working copy = BADGES v4) against BADGES v5

**PM v5:** every round-4 row still applies. In short:
- the header says "TV adopts steps 0 and 6";
- steps 0b, 4b, 8b, 9b and 10, and A-PM-9, are absent;
- step 1 lacks `targetBpm`, the `passLog` conversion and the test-only rule;
- step 2 flags Ear answers "the same way";
- step 4 lacks the `run` exclusion and the `statsAfterEvents` / `snapshot` skip;
- step 5 says "both exits write it" (`onTestDone`, `onBack`), with no session ids, no `total` ≤ 50, no Ear writer and no voice rule;
- step 6 lacks `resultMinutes` and the VoiceLevelTest clock;
- step 8's allow-list lacks sync.ts:39–50 and the `?.length` dependencies;
- step 9 lacks the v4 and v5 fixtures.

**PM v6 (in progress)** copies v4, so it lacks all of v5:
- step 4: skip `statsAfterEvents` and `snapshot`, and no `badgeFacts` `area:*` entry;
- step 5: the `test-<course>-<c|a>-<ts>` ids, `parseTestSession` / `toneturn_test_session`, `levelTested` by id, `onTestEnd({ takes, clean, complete })`, the abandoned `a` row, the Ear `testSessionId`;
- step 9b (the abandoned, second-device, reload and test-takes-do-not-move fixtures);
- step 10;
- the v5 preamble ("superset of TV v14's client list", "follows TV round 14").

PM v6 also pins BADGES v4 and TV v13. And PM v6 says "no seed high-water until SM C6", while BADGES §1.1 still says "seed above the high-water".

---

## 3. `toneturn_badge_facts` (checklist item 4)

**What is good:**
- its own table, keyed `(user_id, key)`;
- one RPC that merges on write;
- the `max` / `min` / `first` rules, with a tie keeping the earliest `at`;
- the client cache filled by a pull.

This answers round 4 R5.

**Open (minor unless noted):**
- **Write path not closed.** RLS "reads and writes only their own rows" still lets a client upsert directly and overwrite a key, which brings the R5 race back.
  - Make the table select-only for the owner, and allow writes only through the SECURITY DEFINER RPC.
  - **Derive `rule` on the server from the key prefix** (a fixed map), never from the payload, and reject unknown prefixes.
- **Fresh start.** Facts carry no cutoff. After an epoch / `PROGRESS_CUTOFF` bump, old `vocal:*`, `rushBpm`, `game:*`, `piece:*` and `area:*` rows would bring back V01, T05, G01, R03 and P05 in the new epoch.
  - Filter `at ≥ PROGRESS_CUTOFF` on pull, and add the table to the fresh-start server delete (memory: fresh-start round).
- **Size.** `area:<day>:<area>:<device>` grows without bound, at days × areas × devices. It is pulled whole into `progress` on every sync, and there is no row cap; drill items have a 5,000-row guard.
  - R3's `chal:<month>:<device>` removes the problem.
  - Add a per-user cap, for example 2,000 rows, and a key-length CHECK.
- **The cache is wiped by every rebuild.** `progress.badgeFacts` is not in `rebuildProgress`'s keep list (sync.ts:43–80), so every sync resets it until the pull lands.
  - State that the pull runs after the rebuild, or keep it from local.
  - Classify it in TV v15's `PROGRESS_FIELD_CLASS` ("replace from the pull").
- **Stale settings-store text** contradicts the table:
  - §2.6: "The `badgeFacts` write is an `updateSettings`";
  - §2.7: first fill "through `updateSettings`";
  - B0: "`badgeFacts` with its `mergeCloudSettings` rules";
  - B7: "writes `badgeFacts.pieceMemory[pieceId]` through `updateSettings`", while R03 and §2.3 use `piece:<pieceId>` and `piecebpm:<pieceId>` rows.

---

## 4. Minor notes

1. **Stale text.**
   - The header says "v5 is in the working tree" (it is `0a20bc12`) and pins HEAD `357ccc4e`.
   - D16 says "TV v12's operations".
   - §3.4's column header still reads "PM v4 / TV v10".
   - The §0 changelogs run 0.3, 0.6, 0.5, 0.4.
   - §9's E0 row says "A-PM-3 steps 1–9", which leaves out 0, 0b and 10.
2. **Some defs have no defined evidence id, so they can never get a card.** §2.2 appends only `item:`, `row:` and `fact:` ids. These defs have none:
   - day-based: P01, P02, P04, F20, F21;
   - settings-based: C02 (`pathFacts.sealed`), S02, D03, F10, S01, S03, S04.

   They therefore never get a card, even for local practice. That includes the owner's main persistence measures. Add `day:<d>` (appended when the local rule marks today) and `set:<field>@<at>` (appended by the local settings writer).
3. **A step-10 recovery at the next start appends `row:<id>` in a new session**, so it cards practice from a previous session. Either exclude recovered rows from `badgeEvidence` or state the exception.
4. **`rowCourse` maps kind `ear` to `ear`.** That misattributes the voice course's 10 and the keys course's 4 lesson steps. Take the course from the path catalogue by `lessonId` (F01's row branch).
5. **Offset paging can skip a row.** If a row with an earlier `completed_at` is inserted between pages (a step-10 recovery or a late upload from another device), it shifts the offsets, and one row is missed for that sync. Use keyset paging on `(completed_at, session_id)`.
6. **`toneturn_friends.lessons_done`** (live) excludes `placement` but counts `technique-test`. Exclude kind `test` (TV owns this; A-PM-3 step 0 says a test row is no session).
7. **TV v15's `PROGRESS_FIELD_CLASS`** must classify BADGES' new fields:
   - `resultDays`: rebuilt;
   - `finePitch`: rebuilt. E05's "merge: max `n` and `k`, union of days" then contradicts A-PM-9's "rebuilt from server rows"; keep one;
   - `badgeFacts`: replace;
   - the streak-day cache (R2);
   - `badges`: merged by `mergeBadgeLog`, which D1's "does not sync" should say.
8. **`levelTested`** keeps its `drillStartFamilies` branch (courseStart.ts:208–209). "Reads only the id" should read "for rows".
9. **The tally needs `course` per take**, or a rule for a run that changes course. `rowCourse` for technique rows already depends on it.
10. **Step 10's "Effect" line** ("P01–P04 agree with the streak the app shows") overclaims until R2 is fixed.
11. **B6 (b1)** still names `onTestDone` as the end of the flow. That is fine, but add the R4 exits to B6.
12. **B10's two-device list** should include the streak-day source once R2 names it.

---

## 5. Checklist answers

**1. A-PM-3 as a whole (steps 0–10).** I followed every path a test take or test row takes:
- `applyTake` (step 1);
- `drillEvents` (step 2);
- `App.take()` (step 3);
- `recordDrillNow`, which skips `statsAfterEvents` and `snapshot` at :1066–1067, with `xp` 0 so no `stats.days` (step 4);
- `bookDrillTake` and `run` (step 4);
- the five-answer mark (step 4b);
- `testResult` and the Ear Lesson path (step 5);
- `bookResult`, `measuredMsOn` and `resultMinutes` (step 6);
- `applyResult` 0b, which skips `statsAfterResult`, XP, `bumpStreak`, review, snapshot, `resultDays` and `finePitch`;
- `practiceEvents` and `practiceResults`.

Nothing on the client still counts a test as practice. One server-side count remains: `toneturn_friends.lessons_done` counts `technique-test` (m6). The level test still produces its own result: one `technique-test` row (`c` or `a`), one Ear `placement` row that seeds ratings and unlocks, and `placedTier` / `drillStart` from `summary`. Only the abandoned exits are incomplete (R4).

**2. Step 10, run recovery.** Idempotency by `sessionId` is real on the client, in the ledger and on the server. Combined with the flush on hide, it loses takes and splits XP. The recovery date, duration, kind and multi-tab handling are undefined (R1).

**3. `badgeEvidence`.** No merge path can append to it, so a merge cannot produce a card. The gaps are that some defs can never card (m2) and that a recovery row cards across sessions (m3).

**4. `toneturn_badge_facts`.** The design is right. The write lock-down, server-derived rules, cutoff, size and cache classification are open (§3). P05's key is wrong (R3).

**5. Badge days from `toneturn_practised_on`.** Not buildable as written, and not equal to the client streak, neither under TV v14 nor under v15's exclusions (R2).

**6. B11 and pacing.** The model reproduces. Every tier is reachable by supply, so no new unreachable tier was found. T02 ×1.8 ≤ 2.0, and T01 / T03 ≤ 0.6 × min(items, 5,000).

**7. Consistency.** See §2.

**8. Round 4.**

| Item | Status |
|---|---|
| R1 row download | **Fixed** (cloud.ts paged loop, `RESULT_PAGE` 500; the 1,200-row fixture). m5 here is a small residue |
| R2 P05 and test takes | **Half fixed.** Step 4 is right. The new P05 source double-counts (R3) |
| R3 evidence | **Fixed** for merges (`badgeEvidence`, every merge path `origin: 'sync'`, the B10 fixture). m2 and m3 remain |
| R4 runs without an exit | **Not fixed.** Step 10 loses takes (R1), and the badge-day source is not buildable or equal to the streak (R2) |
| R5 `badgeFacts` | **Fixed in design** (table plus RPC merge). §3's lock-down, cutoff and stale text remain |
| m1 B14 list | Fixed (App.tsx:2984, :2989, :3808 allowed, Friends.tsx:334) |
| m2 row course | Fixed (`rowCourse`), with the `ear` misattribution (m4 here) |
| m3 abandoned test | Applied for the header back only (R4) |
| m4 day key | Fixed |
| m5 B11 ordinals | Fixed |
| m6 path table | Fixed |
| m7 T02 | Fixed (×1.4 · ×1.8 ≤ 2.0) |
| m8 stale text | Partly (m1 here: §3.4 column header, header pin, D16) |
| m9 adoption list | Fixed in BADGES and TV v15 (0, 0b, 5, 6) |
| m10 citations | Fixed (:688, :702–705), but :688 is Drills' header, not `TechLevelTest` (R4) |
| m11 ties | Fixed |
| m12 5,000 cap | Fixed |

**Owner examples.** All six are still covered:
- persistence: P02, P03, P01, F21;
- a topic: C03, C01;
- a tempo rise: T02, T03;
- a new skill: L01;
- first hands together: F04;
- first contrary motion: F05.

Persistence is again the area at risk, through R1 and R2.

## 6. To be clean

- **R1:** a flush closes the segment, or flush on `pagehide` only. Recovered rows get `lastAt`, `durationMs`, kind and `xpCounted`, with the `openTakeXp` subtraction. A Web Lock guards the live run. Add the hide, next-day and two-tab fixtures.
- **R2:** one `streakDays` for the streak and P, or a client day-list RPC with a named cache. Pass `weeklyTarget`. Settle `games` with TV. Fix F20 and §2.3.
- **R3:** row answers from `practiceResults`; drill-take answers from a device-own counter; `chal:<month>:<device>`.
- **R4:** `onTestEnd` from unmount, plus `toneturn.testRun` recovery.
- §2: one parser name, SQL form and Ear course rule, shared with TV. PM v6 copies v5.
- §3 and the minor notes can ride along.

**Verdict: NOT CLEAN.**
