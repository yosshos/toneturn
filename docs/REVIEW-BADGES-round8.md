# Review: SPEC-BADGES v8, round 8 (independent)

**Reviewed:** docs/SPEC-BADGES.md at `fffaf990` (branch `redesign-v2`). Two uncommitted code changes count as part of HEAD:
- the offset-paged results download in src/cloud/cloud.ts (`RESULT_PAGE` 500, `.order('completed_at').order('session_id').range(…)`);
- `DRILL_PREFIX.keys = !/^(g|b|d|v)-/` in src/engine/courseStart.ts:157.

**Cross-spec basis:**
- SPEC-TEACHER-VIEW v18 (`e8b107bf`), canonical as briefed;
- SPEC-PROGRESS-MODEL v6 (`05b7e98b`);
- SPEC-DAILY-ALLOCATION v10 (`99e0ee33`; the working copy is v11 in progress);
- docs/REVIEW-BADGES-round7.md.

Two commits landed after v8 on the branch: **TV v19 (`e84b5f76`)** and **PM v7 (`085c8743`)**. I read both for point 7.

**Treated as decided, not as findings:**
- run recovery dropped (D19 on `flushTally()`);
- the test-id rules (`testOf`, `\d{1,16}`, `testSessionId(course, complete, ts)`, the unmount writer, `courseOfInstrument`, legacy placement rows count for `ear`);
- one `streakDays` and one `challengeMonth`;
- D20 companion rows;
- offset paging.

**What I re-ran or checked myself:**
- **Pacing.** `node scripts/badge-pacing-model.mjs --unreached --t3` reproduces §7.3 exactly:
  - T3 max 4 / 4 / 7 / 5 / 7 / 5;
  - T4: casual 4 of 24, placed 16 of 24;
  - T3 > 6 only for keys-daily seed 1 and guitar-dedicated (all four seeds), both at 7;
  - the same long-horizon list (T01 IV, D01 IV, D02 IV, D04 IV, E06 IV, S01 III–IV).
- **Live DB** (read-only catalog and aggregate queries only):
  - `toneturn_badge_facts`, `toneturn_result_kind`, `toneturn_test_of` and `toneturn_badge_facts_put` do not exist yet (expected);
  - there are 42 result rows. 10 are legacy `tech-<digits>` rows and 0 are `tech-<course>-<ts>`. 0 have a `test-` id, 1 is a test lesson and 0 are `xp-carry`. The longest `session_id` is 22 characters;
  - the CHECKs are unchanged: `total` 1..50, `xp ≤ 20 × total`, `session_id` 4..64, `items` ≤ 50, `lesson_id` `^[a-z0-9]+(-[a-z0-9]+)*$` ≤ 40, so `xp-carry` passes;
  - `toneturn_streak` still does not use a kind helper (as m12 of round 7 says).
- **Code read:**
  - `applyResult` (progress.ts:866–908: `history` `.slice(-100)` at :897, `applied` `.slice(-500)`);
  - `addSessionStats` (:1563–1574, `stats.days` `.slice(-800)`), `practiceDays` / `streakOf` / `gemsOf`, `payBonuses` (:1078–1090);
  - `rebuildProgress` / `mergeResults` / `pendingUploads` (sync.ts);
  - `syncProgress` (cloud.ts:128–159; uploads come only from `local.history`);
  - `mergeStatsDays` (stats.ts:441–466: max per day, `byArea` max);
  - `countedItem` / `addItems` / `statsAfterResult` / `statsAfterEvents` (stats.ts:314–418);
  - `challengeFor` / `challengeProgress` / `completedChallenges` (ranks.ts:379–409), `ChallengeCard` (Badges.tsx:111–135);
  - the five dedup sets (progress.ts:1022, :1063, :1213, :1286, :1298; the spec's line numbers are right);
  - `XP_ONLY_IDS` (xpOnly.ts:7);
  - the App `onTake` wrapper (ui/App.tsx:5034–5050) and `onBack`;
  - Drills.tsx:685–707, `TechLevelTest` → `SectionLevelTest` (:3197–3410: Skip :3378 is at the intro, before any take; Done :3404).

**Verdict: NOT CLEAN.** There are 2 blockers (R1, R2) and 12 minor notes. Both blockers sit in the R2 fix of round 7: the new row aggregates `resultAreas` (and `firstRow`) as v8 specifies them.

**What v8 fixed:**
- **Round 7 R1** (local-first cache, `'merge'` pull, signed-out store, first-fill put, three fixtures). The cache is written in the writer's own section, merged by `mergeBadgeFacts`, never replaced, and evaluated `'local'`. No fact value can go backwards or double: `max` / `min` / `first` are idempotent and commutative, and the per-device `chal:` keys are summed once per key. A new install id starts a new key at 0, so nothing is counted twice. V, T05, G01, R03 and P05 can card.
- **Round 7 R2** (`streakDays` restated, `resultAreas`, `firstRow`, two fixtures) is fixed for a signed-in device whose rows all reach the server.
- Round 7 m2–m10 and m12 are fixed. m1 and m11 are partly stale again (m1, m2 here).

---

## 1. Blockers

### R1. Rows that never reach the server fall out of the "rebuilt" aggregates. A learner who practises signed out (or offline) for more than 100 rows loses P05 card answers, P03 hours and F01 dates at the first sync, and the card regresses against HEAD

**Evidence**
- `applyResult` keeps `history: [...p.history, r].slice(-100)` (progress.ts:897). `syncProgress` uploads only `pendingUploads(currentResults(local.history), remote)` (cloud.ts:144–145). So a row that left the 100-row window before the device's first successful sync is **never uploaded**.
- That happens while signed out: App returns early on `!user`, and §2.3 itself relies on the signed-out mode. It also happens while offline. In both cases 100 rows is about 3–5 weeks for a regular learner, which is the normal "try it, then make an account" path.
- **v8 classes `resultAreas`, `firstRow` (and v5's `resultDays`) as `'rebuilt'`.** TV v19 3d takes them "from `merged` plus the extra rows", and `merged` is `rebuildProgress(mergeResults(mine, remote))`, which applies only server rows ∪ the last 100 local rows. At the first sync after sign-in, every aggregate built incrementally from the dropped rows **shrinks**:
  - **P05 / the challenge card.** The current month's row answers drop. HEAD's card reads `statsDays`, which `rebuildProgress` merges with the local copy by max per day (`mergeStatsDays`, stats.ts:449–456), so **HEAD keeps them**. v8's own claim (§1.1, P05: "it never shrinks when `history` drops old rows"; fixture "the card value never decreases within the month") is false on this path. The `badges-p05-over-100` fixture puts all 150 rows on the server, so it does not catch this.
  - **P03 / P04 / Best week** (`resultDays`): the hours and full days of the dropped rows vanish on every device.
  - **F01** (`firstRow`): the first row of a course practised only in the dropped rows moves later or disappears. The local log keeps the old key and date (union), but a second device derives a later date or no F01 at all. That breaks D1 / B10's "same keys with the same dates".
- **Other readers.** The badge log keeps the keys already earned, so nothing vanishes from the shelf. But Next up, the records strip (Best week) and the challenge card visibly go down, and future tiers are delayed by the lost amount.
- **TV v19** accepts the same XP loss only for an epoch bump (§0.5, "A signed-out device with more than 100 post-cutoff rows at an epoch bump loses the older rows' XP"). It does not cover the first sign-in or a long offline stretch. `uploadPending()` also reads only unconfirmed rows, and it needs a user.

**Fix** (TV-owned storage, BADGES-owned claim and fixture)
- **Keep every row until it is uploaded.** The `history` trim never drops a row whose `sessionId` is not yet in TV's `uploadedIds`. Use a hard bound, for example 2,000 rows, and above it drop the oldest and state the loss. A signed-out device therefore keeps its rows, and the first sign-in uploads them all. Then `'rebuilt'` really is "from every row". This also fixes HEAD's XP loss on the same path.
- Flag it to TV v20 next to `testsDone`. BADGES §1.1 should state that the aggregates are complete only over rows the server has or the device still holds.
- **Fixture `badges-signed-out-150-then-sign-in`:** 150 lesson rows signed out, in one month, with correct answers in the challenge area, then sign in and sync. `challengeMonth`, `resultDays` and `firstRow` are unchanged by the sync, and a second device derives the same values and F01 date.
- **Rejected alternative.** Max-merging the three fields against the re-read copy, as `mergeStatsDays` does, keeps the card from dropping. But neither copy is a superset, so it undercounts and makes the values device-dependent.

### R2. `resultAreas` carries counts only, so P05 has no evidence date and no crossing row id. B3(3) and §2.2 cannot be met as specified

**Evidence**
- v7's P05 iterated `practiceResults(p)` rows, so the crossing row (`row:<id>`, `completedAt`) was at hand. v8 replaces that with `resultAreas: Record<month, Partial<Record<DomainId, number>>>` (§1.1), which holds no id and no time.
- The spec still requires both:
  - §2.2: "**P05** returns the `chal:<month>:<device>` fact … or **the crossing row's `row:<id>`**";
  - §2.3 / B3(3): "every non-null value with v ≥ a tier carries an evidence `at` (no 'now')"; "a def whose evidence lacks a date fails B3(3)".
- **The `chal:` part does not help.** A `max` fact keeps only the `at` of its latest value, not the time the month's sum crossed a tier.
- **The `chalOwn` branch has no `at` at all.** When `chalOwn` exceeds the cache, `challengeMonth`'s own key has no date.
- **"The last row that added" is not stable.** Copying `resultDays`' rule (§2.2: "the id of the row that last added to it") would give a date that moves as more rows land in the month. An early device logs one date; a fresh device that derives later logs another. That breaks D1's "same keys with the same dates".
- So P05 cannot be built to its own guards. Either B3(3) fails, or a builder invents a date rule that differs between devices.

**Fix**
- **Date P05 by month.** P05's tier k evidence `at` is the k-th qualifying month itself, as `<month>-01`, and the fact renders the month ("{n} months · Nov 2026"). Every device gets the same date from the same month list.
- **Card evidence id `month:<m>`.** Every local writer that adds to `resultAreas[m]` (`recordCompletion`) or to the `chal:<m>:<device>` cache key (the five writers) appends `month:<m>` to `badgeEvidence` in its section. P05 returns `month:<m>` for the month that newly qualified. A merged month still never cards, because every merge evaluation is `'sync'` (§2.2).
- **Simplify `challengeMonth`'s own key.** Either give `toneturn.chalOwn` an `at` or drop the `max` with it (see m4).
- Update §2.2's P05 bullet and B3(3)'s allowance.
- **Fixture:** a month that crosses tier I on device A today, then a fresh device B a month later. Both log P05#1 with the same date.

---

## 2. Minor notes

1. **Stale header.**
   - The title still reads "(v7, 2026-11-30)".
   - "v8 is in the working tree": it is committed (`fffaf990`).
   - "PM v7, in progress": it is committed (`085c8743`), and it copies **v7's** A-PM-3 (PM :124, :730–732). So the §9 precondition now means a **recopy of v8's** A-PM-3: step 3's wrapper, step 5's build shape, the course and the shared id list.
   - §10's status line still says "PM copies v7's A-PM-3", while §9 says v8's. §10's A-PM-3 preamble still names "TV v17" as canonical for `openTakeXp` and "TV v17's client list".
2. **TV v19 has answered §10's list** (`e84b5f76`, TV :83, :1406):
   - `badgeFacts` is `'merge'`;
   - `resultAreas` and `firstRow` are `'rebuilt'`;
   - the companion id is **`xp-carry`** (in `XP_ONLY_IDS` and the SQL reward set), with session `xpc-<main>-<i>`, `first_try` 0, several rows past 1,000 XP, and the main row's `course` and `completedAt`;
   - `testsDone[course]` (rebuilt) backs `levelTested`.

   v9 should:
   - pin TV v19;
   - make D20 definite: `xp-carry`, split rows, and drop "if that rule reads `XP_ONLY_IDS`", because it does (TV :814);
   - replace step 5's "flag to TV … TV decides" with `testsDone[c]`, and drop `levelTested`'s B14 allow entry if it no longer reads `history`;
   - carry TV's "For v9" items (`flushTally`'s repertoire condition and call order, `tallyLesson`, the exit-state clear, `xpc-` ids).
3. **D20 cites the wrong guard.** "B13's fixture list gains a companion row": the fixture is in B10 (B13 is G-EV).
4. **`chalOwn` is redundant as specified, and its rationale contradicts its timing.**
   - P05 says the own key is max(cache, `chalOwn`) "so the card is current before the write section resolves". But the bump runs "only after the write … resolves", while the cache is written *inside* the section. `chalOwn` can never be ahead of the cache at evaluation time.
   - The key table also says the `chal:` value comes "from this device's own counter `toneturn.chalOwn`". If the in-section write reads a counter that is bumped only after an earlier section resolves, two quick writers lose one batch on the server copy: the cache is max(X+n1, X+n2) until the next write. A crash between resolve and bump loses it for good.
   - **State that** the in-section value is `cache own key + |deduped set|`, computed against the section's own `p`, and that the put sends that cache value. Then either drop `chalOwn` or keep it only as a floor, and give it an `at` (R2). The accepted two-tab undercount then disappears.
5. **§2.6 and B7 still describe put-only fact writes.**
   - §2.6 lists the mirrors in `recordVocal`, `recordGame2`, `applyGameRun` and `recordDrillNow` only. The `chal:` writers (`recordGameRounds`, `recordRatingEvents`, `recordTrueFalse`) are missing, and so is "write the cache in the section, then queue".
   - B7's "From memory" row says only "queues `toneturn_badge_facts_put`". State that it writes `piece:*` / `piecebpm:*` into the cache in its section and appends `fact:`.
6. **The first-fill trigger and put durability are unstated.** Name the trigger (for example a per-user flag `toneturn.factsFilled:<uid>`) and whether the retry queue persists across a reload.
   - A simpler rule covers both: **after each pull, put every cache key whose local value beats the pulled server value**. That makes the first-fill special case unnecessary, and a put lost on reload cannot leave this device's fact invisible to other devices (B10).
7. **Step 0b and the field lists miss the new aggregates.** These places name only `resultDays` and `finePitch`:
   - A-PM-3 step 0b's "Skipped" list (the canonical text TV and PM copy);
   - A-PM-9;
   - D17 ("fields `applyResult` derives from rows");
   - §2.3's context list.

   Add `resultAreas` and `firstRow`. §1.1 already excludes `test` from them, but the copied text should say so too.
8. **`resultDays`' row id.** §2.2 says `resultDays` "keeps, per day, the id of the row that last added to it". §1.1 types it `{ ms; n }`. Add `id` (and `at`) to the type, or drop the sentence.
9. **Months and areas for `challengeMonth` / `completedChallenges`.**
   - State that the month list is the union of the `resultAreas` months, the `chal:` months and the `chalwon:` months. HEAD enumerates `statsDays` months, which no longer feed it.
   - State that a local event's month is the local month of its `at` (as `addItems`' `localDay(at)`), not the month of the bump.
   - State that `resultAreas`' area is `domainOf(it.skill)` (stats.ts:324), counting `it.correct` only.
10. **F01 has two date sources.** "From `firstRow[c]` … or from `courseStart`": take the **earlier** of the two, so two devices pick the same one.
11. **`stats.days` is capped at 800 days** (progress.ts:1573). §1.1 says it holds "every applied row's day". After 800 distinct practice days, a fresh device's `streakDays` lacks the oldest days, so its P01 `best` (and F21) can be lower than the earning device's. State the cap, or note that the earned log key survives (D1). It is far off, so not a blocker.
12. **The `onTestEnd` build shape is fine.**
    - `TechLevelTest` only renders `SectionLevelTest` (Drills.tsx:3197–3198), so the refs and the empty-deps cleanup can wrap its `onTake` / `onDone` props there.
    - Skip (:3378) is at the intro with 0 takes, so `complete = true` with 0 takes writes nothing.
    - The `ProbeTake` checks (:3440) must count in `takes`. Say so in one line, because the checks run after the strands.

---

## 3. Checklist answers

**1. The local-first `badgeFacts` cache.**
- The writers sit in their own `updateProgress` section. `mergeBadgeFacts` is commutative and idempotent. The pull merges and never replaces. Signed out, the cache is the store, and the first-fill put sends it.
- No fact goes backwards or doubles. Every fact def can card (`fact:` id in a `'local'` evaluation).
- Gaps: `chalOwn`'s ordering (m4), §2.6 / B7 text (m5), first-fill trigger and put durability (m6).

**2. `resultAreas` and `firstRow`.**
- Rebuilt from the full paged set plus local extras: correct when every row reached the server. P05, the card and `completedChallenges` call one function, so they agree. F01 holds over 100 rows on a fresh device.
- They break for rows that never reached the server (R1). P05 has no evidence date or id (R2). The month list is unstated (m9).

**3. `chalOwn`.**
- The dedup is right: the five deduped sets are at progress.ts:1022, :1063, :1213, :1286, :1298.
- max(cache, `chalOwn`) is harmless but redundant, and its rationale contradicts its timing (m4). The accepted undercount is real only because of that ordering.

**4. D20 companion rows.**
- `reward` matches `XP_ONLY_IDS` in TV, and TV v19 names `xp-carry` in it. So:
  - `statsAfterResult` adds no session, lesson or perfect (`xpOnly` early return);
  - `addSessionStats`, `practiceDays` and `gemsOf` skip it;
  - `practiceResults`, `resultDays`, `resultAreas`, `firstRow` and the server readers skip it by kind;
  - no `items` and no `durationMs`, so P03, P04, P05 and F01 never count it.
- Only text updates are needed (m2, m3).

**5. The `onTake` wrapper and `onTestEnd`.**
- Step 3 now skips `creditTodayTake`, the assignment tally, the checkpoint and the taste for `m.test` (App.tsx:5035–5049), then calls `take`.
- The unmount build shape is buildable (m12).

**6. Guards and pacing.**
- B1–B14 hold, apart from B3(3) for P05 (R2).
- The model reproduces §7.3. Every tier is reachable by supply (T5).

**7. Consistency.**
- TV v18: consistent. TV v19 has answered §10, and v9 must pin it (m2).
- PM v7 is committed with v7's A-PM-3, so a recopy is needed (m1).
- DA v10 / v11: compatible. Its v11 `streakWeekly` note feeds `streakDays` unchanged.

**8. Round 7.**

| Item | Status |
|---|---|
| R1 cache | Fixed (local-first, `'merge'`, signed out, first fill, fixtures). Leftovers m4–m6 |
| R2 100-row window | Fixed for server-held rows. New: R1 (never-uploaded rows), R2 (P05 dating) |
| m1 header | Partly stale again (m1 here) |
| m2 paging | Fixed |
| m3 deduped bumps | Fixed, but the ordering note is m4 here |
| m4 `onTake` wrapper | Fixed |
| m5 unmount build shape | Fixed |
| m6 `chalwon` `max` | Fixed |
| m7 B3 for F20 / F21 | Fixed |
| m8 `flushTally` | Fixed |
| m9 companion row | Fixed (B10 / B13 slip: m3 here) |
| m10 `levelTested` window | Flagged; TV v19 answered with `testsDone` (m2 here) |
| m11 pins | Stale again: TV v19, PM v7 (m1, m2 here) |
| m12 server streak | Stated; the live function is still unchanged (checked) |

**Owner examples.** All six are still covered:
- persistence: P02, P03, P01, F21;
- a topic: C03, C01;
- a tempo rise: T02, T03;
- a new skill: L01;
- first hands together: F04;
- first contrary motion: F05.

## 4. To be clean

- **R1.** Rows are kept until uploaded (a flag to TV v20). The claim in §1.1 / P05 is restated. Add the fixture `badges-signed-out-150-then-sign-in`.
- **R2.** P05 is dated by month, with the `month:<m>` evidence id appended by the local writers. Fix §2.2 and B3(3). Add the cross-time fixture.
- The minor notes can ride along. m1, m2 and m4 are the ones worth doing in the same pass.

**Verdict: NOT CLEAN.**
