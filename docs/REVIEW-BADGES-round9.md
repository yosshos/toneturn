# Review: SPEC-BADGES v9, round 9 (independent)

**Reviewed:** docs/SPEC-BADGES.md at `3d162874` (branch `redesign-v2`). Two uncommitted code changes count as part of HEAD:
- the offset-paged results download in src/cloud/cloud.ts (`RESULT_PAGE` 500, `.order('completed_at').order('session_id').range(…)`);
- `DRILL_PREFIX.keys = !/^(g|b|d|v)-/` in src/engine/courseStart.ts:157.

**Cross-spec basis:**
- SPEC-TEACHER-VIEW v19 (`e84b5f76`), canonical for the shared mechanisms as briefed;
- SPEC-PROGRESS-MODEL v7 (`085c8743`);
- SPEC-DAILY-ALLOCATION v11 (`fcb4dde9`);
- docs/REVIEW-BADGES-round8.md.

**Treated as decided, not as findings:**
- TV §4.2 is the canonical home of the shared mechanisms;
- run recovery is dropped;
- the TV v20 items listed in BADGES §10 are pending: keep rows until they are uploaded, step 0b's skipped list, and the unmount and `ProbeTake` build notes.

**What I re-ran or checked myself:**
- **Pacing.** `node scripts/badge-pacing-model.mjs --unreached --t3` reproduces §7.3 exactly:
  - T3 max 4 / 4 / 7 / 5 / 7 / 5;
  - T3 > 6 only for keys-daily seed 1 and guitar-dedicated (all four seeds), both at 7;
  - T4: casual 4 of 24, placed 16 of 24;
  - the same long-horizon list (T01 IV, D01 IV, D02 IV, D04 IV, E06 IV, S01 III–IV).
- **Supply.** I re-checked every per-course tier against 0.6 × supply in §1.2 and §1.4. All hold: C01, C02, C03, B01, R01, E01, E02, D03, D08, L06 and T01 drums. The tightest are C01 voice 18 / 18.0, C01 guitar 22 / 22.2, E02 bass and drums 25 / 25.2, and E02 guitar 10 / 10.2.
- **Live DB** (read-only aggregate and catalog queries only):
  - 42 result rows, at most 33 per user;
  - 10 legacy `tech-<digits>` rows, 0 `tech-<course>-` rows, 0 `test-` ids, 1 test lesson, 0 `xp-carry` rows;
  - the longest `session_id` is 22 characters;
  - 1 `vocal*` row carries items (used in m4);
  - `toneturn_badge_facts`, `toneturn_badge_facts_put`, `toneturn_result_kind` and `toneturn_test_of` do not exist yet (expected);
  - `toneturn_streak` and `toneturn_practised_on` still use no kind helper (§10's fourth TV v20 bullet stands).
- **Code read:**
  - `practiceDays` / `streakOf` / `gemsOf` (progress.ts:1586–1606);
  - `addSessionStats` (:1567–1579);
  - `applyResult`'s trims (`history` −100 :897, `applied` −500 :888, `stats.days` −800);
  - `recordVocal` (:1315) and Vocal.tsx:1140–1162 (vocal rows carry `items`);
  - `applyGameRun` (:919–946: game rows carry no `items`, so neither `resultAreas` nor HEAD's `statsDays` counts them twice);
  - every caller of `recordRatingEvents`, `recordTrueFalse`, `recordGameRounds` and `recordGame2` (none also writes a row with the same answers as `items`, so `chal:` and `resultAreas` never double-count);
  - `countedItem` / `addItems` / `statsAfterEvents` (stats.ts:314–418), `challengeFor` / `challengeProgress` / `completedChallenges` (ranks.ts:379–409);
  - `CourseStartState` and `markTasteDone` (courseStart.ts:40–62, :112).
- **TV v19 read for every pointer:**
  - §0.5;
  - §4.2's kind table, steps 0, 0b, 5 and 6, and its "Practice day";
  - 3a–3d of `mergeSynced` (`flushTally`, `PROGRESS_FIELD_CLASS`), `uploadPending` / `uploadedIds`;
  - §4.3's streak row;
  - §8 rows 1403–1409.

**Verdict: NOT CLEAN.** There is 1 blocker (R1, a pointer that leads to the wrong definition) and 12 minor notes. Round 8's R1 and R2 are fixed in BADGES's own text, and so are its 12 minor notes; m1 is stale again (m6 here).

---

## 1. Blockers

### R1. `streakDays` points to TV §4.2 "Practice day", which is a different definition (game rows excluded), and TV v19 has no `streakDays` definition anywhere. v9 deleted its own, so the function the visible streak, P01, P02, P04, F20, F21 and the record all read cannot be built from BADGES plus TV

**Evidence**
- v9's header, line 18: "`streakDays` (TV §4.2, Practice day)". §1.1 then says it is "normative in SPEC-TEACHER-VIEW §4.2 (Practice day: one function for the visible streak and the badges, replacing `practiceDays`, with its kind rule, games counting, and its sources)".
- **TV §4.2 "Practice day"** (TV:955–960) is the **teacher's** day. It counts:
  - a row whose kind is not `reward`, `self`, **`games`** or `test`, inside the history window;
  - a `dev` entry with `practised`;
  - an old-client `practised`.

  TV itself says it is not the streak's day. TV:284 reads "The teacher's **practice day** (§4.2) is a separate definition, and it still excludes lone game rows". TV:1110 (§4.3, the server streak) reads "game rows count".
- **TV v19 never defines `streakDays(p)`.** It names it only as an affected reader in a few places:
  - step 0 ("no streak day (client `streakDays` …)");
  - §8 rows 1403 and 1405 (skip `log:*` unless `piece-*`, skip `test`);
  - the changelogs.

  It does not say that it is one pure function replacing `practiceDays` (progress.ts:1586). It does not list the function's day sources:
  - row days by kind, from both the 100-row window and `stats.days`;
  - `daily` first plays;
  - `g:` event days;
  - the local `stats.days` marks.

  Nor does it say that `streakOf` becomes `streakState(streakDays(p), purchases, today, { weeklyTarget })`.
- **v8 held that definition** (§1.1 "Its days", fffaf990:309–313). v9 removed it and kept only the additions: P01 = the same call, the row days beyond 100 through `stats.days`, the three device-local inputs, `weeklyTarget`, the fresh start. Two other specs also say the definition lives elsewhere:
  - PM v7 §3A.8 (PM:732) says "TV copies … the `streakDays` definition";
  - DA v11 points to "BADGES v7's `streakDays`".

  None of the three specs holds it now.
- **It is not in §10's pending list for TV v20**, so the brief's exemption does not apply.
- **The consequence is concrete.** A builder who follows the pointer implements the teacher's rule, which excludes game rows. Then:
  - a games-only day stops being a streak day for the visible streak and for P01 alike, which reverses TV R4 (TV:284) and HEAD (`practiceDays` counts `game-*` rows today);
  - `tv-server-streak-matches-client` fails on its "game day" case.

**Fix** (either one; the first is smaller)
- **(a)** Restore v8's five-line "Its days" block in §1.1 as a BADGES-held definition until TV carries one. Add `log:*` rows, which do not count unless the session is `piece-*` (TV §8:1403), to the excluded kinds (`test`, `self`, `reward`). Change the header pointer to "§1.1, with the server twin in TV §4.3".
- **(b)** Add "`streakDays(p)`: the definition, sources and `streakOf` rewrite" to §10's TV v20 list. Point to TV §4.3's streak row and §8:1403 / :1405, never to §4.2 "Practice day", and say in one line that the teacher's practice day is a different set.

---

## 2. Minor notes

1. **The keep-until-uploaded ask (§1.1, §10) uses a test that over-keeps.**
   - The ask is "never drop a row whose `sessionId` is not in `uploadedIds`". But TV's `uploadedIds` keeps only ids "from the last 90 days" (TV:973–977), and `runSync` reseeds it only from downloaded rows of that window. So every row older than 90 days is never "in `uploadedIds`" and is never trimmed. Every learner past three months of use then grows `history` to the hard bound of about 2,000 rows.
   - The whole progress object is written on every take (`updateProgress`), so that is a performance regression on phones.
   - A server-refused row is also kept forever on its device only, so the aggregates differ by device.
   - R1's claim in §1.1 stays true; only the ask's wording is wrong. Word the ask as "trim only rows confirmed on the server: in `uploadedIds` **or** in the last full download's id set (or a per-row `uploaded` flag)". Name refused rows as a stated, device-local exception.
2. **The reconcile re-sends pruned `chal:` rows.**
   - The RPC prunes `chal:<month>:<device>` 13 months after the month. But the cache merges and never drops keys, and §2.3's reconcile puts "every cache key whose local value beats the pulled server value". A pruned key beats an absent one, so every device re-creates it at every pull, and the prune never sticks.
   - At the 2,000-row cap, these re-sends are new keys, so they are rejected and retried forever.
   - **Fix:** apply the same prune to the cache (drop `chal:<m>:*` once `chalwon:<m>` is held and m is 13 months old), or exempt keys the RPC prunes from the reconcile.
3. **`chalwon:` has no named writer.** §2.3 says "any device, when it evaluates a closed month". But §2.1 and §2.6 say the evaluation writes only `progress.badges` (B8's wording too), and §2.6's writer list does not include it. **Name it:** the §2.6 effect writes `chalwon:<m>` into the cache inside its `updateProgress` section, then queues the put. It adds no evidence id. Adjust §2.1's "writes only `progress.badges`".
4. **`month:<m>` names only `recordCompletion`.** `recordVocal` also calls `applyResult` with `items` (Vocal.tsx:1140–1157; 1 such row is live), so vocal answers add to `resultAreas[m]`, but no `month:<m>` is appended. A voice learner whose month qualifies through a vocal session never gets the P05 card. **Fix:** say "every local row writer (`recordCompletion`, `recordVocal`)", as §2.2 already does for `row:<id>`.
5. **One `at` per value, but tiers cross at different times.**
   - `value` returns one `{ v, at }`, and §2.1 says "every tier passed through gets its own key, with the same `at`". So a device that derives several tiers at once (a second device, a rebuild, the migration) dates P03 I–III, T01 I–II and so on with one date. The earning device dated each tier when it crossed. Two devices then show different dates for the same key, which contradicts D1's "same keys with the same dates".
   - P05 is now per-tier (the k-th month), which shows the gap.
   - For `count` defs over dated evidence, a per-tier `at` is computable (the k-th dated unit). For `max` facts (T05, V02–V04) it is not, because a fact keeps only the `at` of its best value.
   - **Fix:** either give `value` a per-tier `at` where the evidence allows it, or state the edge in D1 and B10 as accepted. Either way, say whether `badgeLogAfter` lowers an existing key's date when the evidence date moves earlier: a late upload can make an earlier month qualify, which shifts P05's k-th month.
6. **The header is stale again.**
   - "v9 is in the working tree": it is committed as `3d162874`.
   - "Verified against HEAD `fcb4dde9`": HEAD is now `3d162874`, with docs only since then.
   - "DA v11 (`fcb4dde9`, which pins BADGES v4…)": DA v11 pins **BADGES v7** (DA:23, :202, :1569).
7. **D8 says "Canonical text: A-PM-3 … copied word for word by PM and TV".** Since the pointer decision, TV §4.2 is canonical for steps 0, 0b, 5 and 6, and PM copies only steps 1–4b, 7, 8, 8b and 9. Align D8 with the header and §10.
8. **§3.4 "TV §4.4 the three operations"** points to the wrong section. TV §4.4 is snapshot and item-day rows. The operations table (`mergeSynced`, `replaceProgress`, `updateProgress`) is in TV §4.2 (TV:1022–1026).
9. **F01's "`courseStart` date" is not named.** `CourseStartState` has no single date. The first win is written with `tasteDoneAt` (`markTasteDone`, courseStart.ts:112). Name `courseStart[c].tasteDoneAt`, and state that an F01 dated by it never cards: it has no evidence id, and `set:` does not list `courseStart`.
10. **P05's write rule is worded for one month.** "the cache's own key plus the size of the writer's deduplicated set … of the month's area": one batch can span two local months, for example a game session across midnight on the 30th. Say it per month: for each month m in the set, `chal:<m>:<device>` += the batch's `countedItem` practice events of m in `challengeFor(m).area`, and `month:<m>` is appended for each m. `resultAreas`' month key has the same cross-zone edge that §1.1 states for `resultDays`; say so in one clause.
11. **DA v11 now changes `streakWeekly` automatically.** Each pace or day-count change re-scores P01 and P04 over the whole history (§1.1 "today's settings … accepted"). The log keeps its keys, but the **Longest streak** record (§4, which reads P01's value) and P01's Next up row can go down when a learner switches to a pace with a higher target. State it beside the accepted re-score, or read the record from the log's highest P01 value.
12. **DA's open question for BADGES.** DA:1569 asks BADGES to judge one point: a missed session in a rest-day week still costs the streak after the two freezes. v9 says the note "feeds `streakDays` unchanged" but does not judge it. One line ("accepted: streak.ts's rule, P01 follows the visible streak") closes it.

---

## 3. Checklist answers

**1. Pointers.**
- These are correct and sufficient:
  - `flushTally` (TV 3c);
  - `xp-carry` / `xpc-` (TV §0.5, 3c);
  - test ids, `testOf`, `testSessionId`, `onTestEnd`, `testsDone` (TV step 5);
  - the `test` kind and steps 0 / 0b / 6;
  - `mergeSynced` and `PROGRESS_FIELD_CLASS` (TV 3d: `resultDays`, `finePitch`, `resultAreas`, `firstRow` and `testsDone` are `'rebuilt'`; `badgeFacts` is `'merge'`).
- `streakDays` is the one that leads to the wrong place (R1).
- Smaller slips: §3.4's §4.4 (m8) and D8's wording (m7).
- TV v19 step 0b's skipped list still names only `resultDays` and `finePitch`. That is pending in §10, so it is not counted.

**2. P05.**
- **Month dating:** sound. Tier k = the k-th qualifying month as `<month>-01`. It is the same on every device for the same month list. The only caveat is a late-qualifying month (m5).
- **`month:` evidence:** sound for `recordCompletion` and the five event writers. Missing for `recordVocal` (m4). A merged month never cards, because every merge evaluation is `'sync'`.
- **In-section value without `chalOwn`:** correct. The own key is read from the section's fresh `p` under `updateProgress`'s cross-tab lock. The put sends the cache value, and the rule is `max`. So there is:
  - no lost increment across tabs (TV's lock; the no-locks fallback race is TV's stated gap);
  - no lost increment on reload (the reconcile re-sends);
  - no double count: each device sums only its own key, and the dedup sets drop replays.
- **No row / event double count:** game rows carry no `items`; `techResult` rows carry `items: []`; Perform, TrueFalse and Licks write no row with the same answers.
- **Re-put after pull:** correct for live keys. It undoes the RPC's prune (m2).

**3. R1's statement.**
- "Complete over rows the server holds or the device still keeps" is true. The four aggregates are rebuilt from server ∪ kept rows, and after TV v20's rule a signed-out device keeps every row up to the hard bound, so the first sign-in uploads and rebuilds them all.
- Today's 100-row trim makes it true only for signed-in, online learners. That is exactly what the pending rule fixes.
- The ask's test (`uploadedIds`, 90-day bound) over-keeps (m1).

**4. Triggers and supply.**
- No new error in the 70 definitions. F01's date field is unnamed (m9), and P05's write rule needs a per-month wording (m10).
- Every tier is ≤ 0.6 × supply or within its ordinal maximum (T5).
- The model reproduces §7.3 exactly.

**5. Consistency.**
- **TV v19:** consistent except R1 and m8.
- **PM v7:** holds v7's A-PM-3, as v9 states. The §9 precondition (recopy v9's badge-specific steps and A-PM-9 with four fields) covers it. PM:732's claim that "TV copies … the `streakDays` definition" is part of R1.
- **DA v11:** compatible. The pace sets `streakWeekly`, which `streakState` reads through P01's call. The pin is misquoted (m6), the re-score effect is unstated (m11), and DA's open question is unanswered (m12).

**6. Round 8.**

| Item | Status |
|---|---|
| R1 never-uploaded rows | Fixed in BADGES (claim, fixture `badges-signed-out-150-then-sign-in`, §10 ask). The ask's wording over-keeps (m1) |
| R2 P05 date | Fixed (`<month>-01`, `month:<m>`, B3(3), fixture `badges-p05-month-date`). `recordVocal` gap (m4) |
| m1 header | Stale again (m6) |
| m2 TV v19 pins, D20, `testsDone`, B14 | Fixed |
| m3 D20 → B10 | Fixed |
| m4 `chalOwn` | Dropped; in-section value stated. Fixed |
| m5 §2.6 / B7 cache-first | Fixed. `chalwon` writer missing (m3) |
| m6 reconcile | Fixed. Prune interaction (m2) |
| m7 four fields in 0b / A-PM-9 / D17 / ctx | Fixed |
| m8 `resultDays.id` | Fixed |
| m9 months, event month, area | Fixed. Multi-month batch wording (m10) |
| m10 F01 earlier date | Fixed. Field unnamed (m9) |
| m11 800-day cap | Fixed |
| m12 `ProbeTake` note | Sent to TV v20 (§10). Fixed as a pending item |

**Owner examples:** all still covered:
- persistence: P02, P03, P01, F21;
- topics: C03, C01;
- tempo rise: T02, T03;
- new skill: L01;
- hands together: F04;
- contrary motion: F05.

## 4. To be clean

- **R1:** give `streakDays` a home. Either restore v8's "Its days" block in §1.1, or add it to §10's TV v20 list with a pointer to TV §4.3 and §8, never §4.2 "Practice day".
- m1–m5 are worth doing in the same pass: m1 before TV v20 copies the ask, m2 and m3 for P05's server side, m4 for voice P05 cards, and m5 for D1's date claim.

**Verdict: NOT CLEAN.**
