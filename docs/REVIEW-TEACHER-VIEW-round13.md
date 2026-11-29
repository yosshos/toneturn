# Review round 13: SPEC-TEACHER-VIEW v13 (commit 273d3a15)

**Reviewer:** independent. No spec or code was edited.

**How it was checked.**
- Read v13 cold, then round 12 to confirm R1–R6 and its 10 minor notes.
- **Code on HEAD 273d3a15.** `git diff --stat bb64f16b HEAD -- src supabase e2e scripts tests` shows only scripts/badge-pacing-model.mjs, so the spec's citations hold. Files read:
  - storage/sync.ts in full (`rebuildProgress` :34–81);
  - cloud/cloud.ts `syncProgress` (:125–148), `pushSettings`;
  - storage/freshStart.ts in full; storage/kv.ts (`KV` interface);
  - storage/progress.ts: `withEvents` / `withRatingGain` (:197–215), `applyResult` (:866–908), `recordDrillNow` (:1047–1068), `recordBonusXp` (:1103), `putProgress` / `drillLock` (:963–977), `mergeRewards` (:1530), `addSessionStats`, `practiceDays`;
  - engine/stats.ts `statsPart` / `statsAfterResult` (:380–406).
- **Migrations:** the live `toneturn_my_classes` (20261219:87), `toneturn_class_detail` and `toneturn_class_board` (20261216), `toneturn_class_vocal` (20261118), `toneturn_class_push_on_submit` (20261214).
- **Live DB, read-only** (`db-query.py -e`; catalog and aggregate queries only, nothing identifying printed):
  - the public teacher / class / snapshot / digest function list;
  - the columns of `toneturn_lesson_results` (no `course` column) and `toneturn_profiles` (`settings jsonb`);
  - the triggers on `toneturn_profiles` (`toneturn_profile_guard`, `toneturn_profiles_touch`);
  - 3 profiles, 0 with a `teacherSeesSeen` setting.
- **Other specs:** SPEC-BADGES v4 §10 A-PM-3 steps 0–8 and D8 / D18 (same commit); SPEC-PROGRESS-MODEL v5 (aa7e62fb) :1565, :1588, §4.4; SPEC-DAILY-ALLOCATION v9 :720, :1368.

## Verdict: NOT CLEAN

**What holds.**
- **Round 12 R1's two defects are gone.** `ratingEvents` merged by id no longer doubles `g:` events (checked against sync.ts:39–50: the next rebuild sees each `g:` event once), and extras applied with `xpCounted: false` count an in-flight technique row's XP once.
- **R3 is fixed.** `startupProgress()` is one section with unlocked internals. Its order (progress → drillLock → ledger) matches the stated lock order. Nothing inside it re-takes the progress lock (`keepStreak`, `rebuildProgress` and the settings store take none), and `indexedDB.deleteDatabase` is fire-and-forget today, so it cannot hang the section.
- **R5 is fixed in substance.** `src` / `out` / `xf` columns, a path grammar, a `teacher-own` class, `young`, level-test events, the per-teacher name in `class_vocal`, and the sections in both tests.
- **R6 is fixed.** `test` is excluded in the minutes table, the session rule, `week_measure`'s measured kinds, `dev.min` and §8's snapshot.ts row. `bookResult` attaches no `durationMs`, and the server ignores it.
- **R2 (old-tab import) is dropped** and the loss is accepted in §0.5. That is a settled trade-off; only its mechanism is flagged (R3 below).

**Four blockers:**
- **R1.** `mergeSynced` step 3 *replaces* fields that `rebuildProgress` *merges*. So other devices' rows never reach `counts`, `statsDays`, `records`, `peaks`, `stats.days` and more on this device. That is a regression from today, and it can break the streak.
- **R2.** The `test` row does not match the canonical A-PM-3 (SPEC-BADGES v4), which TV says it copies:
  - the writers and exits are different;
  - the abandon rule contradicts it;
  - step 0b is missing;
  - step 6 is only partly there.
- **R3.** The build broadcast makes tabs of the **new** build reload each other forever.
- **R4.** The board, median and digest sections follow gate 0's consent, but their rows are outside every hash. A change to a section never re-asks, which is the exposure the hash exists to stop.

---

## Blockers

### R1. `mergeSynced` step 3 drops other devices' contributions to every merged aggregate (phase 0; data loss, a regression from today)

**Evidence.**
- §4.2's operations table, step 3: "every other local-only field `rebuildProgress` copies (`games`, `vocal`, `daily`, `awards`, `counts`, …) is **taken from `reRead`**: a replace, so repeated syncs change nothing".
- **Many of those fields are not local-only.** `rebuildProgress` (sync.ts:49–79) *merges* them with values the rebuild derives from **all** rows, the other devices' rows included:
  - `statsDays`, `statsHours`, `peaks`, `counts`, `records` come from `statsAfterResult` per row (stats.ts:380–406). `counts.lessons` and `counts.perfect` are row counts. `statsDays[day].xp / sessions / ms` are row sums;
  - `stats` (days, `goodSessions`, `xpByDay`) comes from `addSessionStats` per row (progress.ts:1568). sync.ts:49 picks the rebuilt one when it has more days;
  - `awards`, `ranks`, `badges`, `ratingBase`, `sessions`, `sessionTotals`, `puzzles`, `snapshots` and `mergeRewards` are max / union merges of local and rebuilt.
- **`reRead` holds only this device's view.** Its aggregates were last set by the previous `mergeSynced`, which, under step 3, also took them from its own `reRead`. So device B's rows **never** enter device A's stored `counts`, `statsDays`, `records` or `stats`. Today `saveProgress(merged)` keeps them.
- **Visible effects for the owner (more than one device):**
  - Stats charts, records and lesson / perfect counts (badges read `counts`) miss the other device's work.
  - `practiceDays` (progress.ts:1587) is `stats.days` ∪ the days of the last 100 `history` rows. Device B's practice days older than that window are lost on device A, so **A's streak can break** on days practised only on B.
  - `xpByDay` (the goal-day gems) loses B's days.
- Step 3 cannot be idempotent "because it replaces" and correct at the same time. The merges are already idempotent (max / union). Round 12 R1 said so ("`mergeCounts`, `mergeRanks`, `mergeRewards` … are idempotent; `ratingEvents` is the one that is not"). Only `ratingEvents` needed the change.
- `tv-merge-synced-idempotent` checks only `ratingEvents`, so it would not catch this.

**Fix.**
- Split step 3 into two lists, both named in the spec.
  - **Replace from `reRead`** (true device-local copies; sync.ts takes them from `local` with no merge): `games`, `daily`, `ghosts`, `tfBest`, `bests`, `vocal`, `lastTierClear`, `pitchMemory`, `gameKeys`, `gameTiers`, `gameXpDays`, `tierRuns`.
  - **Merge `reRead` into `merged` with the same function `rebuildProgress` uses:**
    - `mergeStatsDays`, `mergeStatsHours`, `mergePeaks`, `mergeCounts`, `mergeRecords`;
    - `mergeAwards`, `mergeRanks`, `mergeBadgeLog`, `mergeBase`;
    - `mergeSessions`, `mergeSessionTotals`, `mergeRewards`;
    - `puzzles` (union), `snapshots`;
    - `stats` as the union of days, with `xpByDay` max per day.

    These are max / union merges, so a repeated sync changes nothing.
- **Fixture `tv-merge-synced-other-device`:** device B uploads 3 rows on 2 days. After two `mergeSynced` calls on device A:
  - A's `counts.lessons`, `statsDays` and `stats.days` include B's rows;
  - they are unchanged by the second sync;
  - A's streak covers B's days after 100 newer local rows.

### R2. The `test` kind row does not match SPEC-BADGES v4 A-PM-3 (phase 0; two specs that cannot both be built)

BADGES v4 (same commit, §10 :1104) says: "PM v5 and SPEC-TEACHER-VIEW copy it word for word: TV §4.2 takes steps 0, 0b, 5 and 6". TV's kind row (§4.2 :695) and §8 do not.

| A-PM-3 v4 | TV v13 | Mismatch |
|---|---|---|
| Step 5: the instrument row is written by a new **`onTestEnd({takes, clean})`**, called from `TechLevelTest`'s `onDone` **and its header back**, in both modes. "`onTestDone` (App.tsx:5078) and `onBack` (:5053–5055) **never** write a test row" | "`testResult` writes it on both exits (**`onTestDone` and the hub route's `onBack`**)" | The writer and its call sites are reversed. TV's `onBack` would write a test row, which A-PM-3 forbids (A-PM-3's `onBack` writes `techResult` for the post-test practice takes only) |
| Step 5: header back calls `onTestEnd`; only "a test with 0 takes writes no row" | "a test abandoned before its last step writes **no row**, so `levelTested` stays false" (also pushed to BADGES in §8 :1213) | **Contradiction.** Under A-PM-3 an abandoned test with ≥ 1 take writes a row and `levelTested` becomes true. BADGES v4 did not adopt TV's §8 request, so the owner or coordinator has to pick one rule |
| Step 0b: `applyResult` on a `test` row keeps `history`, `lessons`, `applied` and the placement seeds and unlocks. It skips `statsAfterResult`, `addSessionStats`, XP, `bumpStreak`, `scheduleReview`, `snapshot`, `resultDays` and `finePitch`, and flags every row event `test` (derived, never stored) | Absent. TV's row lists only "no practice day, no streak day, no session and no measured minutes" | Step 0b is the part that keeps `statsDays` / `counts` / XP out. It is also what makes `mergeSynced` / `rebuildProgress` re-derive the flag |
| Step 6: `KINDS` gains `test`; **every level-test screen** sets clock kind `test` (the instrument test, Find my level and VoiceLevelTest); `measuredMsOn` excludes `test`; `resultMinutes` gives `null` | `KINDS` and `resultMinutes` are in §8. The clock kind on the Ear and voice screens and `measuredMsOn` are missing | TV's `dev.practised` = `measuredMsOn ≥ 5 min` (§4.2) depends on `measuredMsOn` excluding `test`. Without step 6 copied, the 5-minute rule can count test time |
| Step 0 pin: canonical in BADGES v4 §10 | "SPEC-BADGES v3 ce6091ba, A-PM-3 step 0; canonical as A-PM-3 in PM v5" (also :96, :861, §8 :1212, :1215) | Stale pin. PM v5's §3A.8 is the text BADGES v4 replaces |

**Fix.**
- Replace TV's `test` row text with A-PM-3 v4 steps 0, 0b, 5 and 6, as written.
- Re-pin to SPEC-BADGES v4 (273d3a15).
- Ask the owner one question: does an abandoned instrument test with ≥ 1 take count as "tested"? Write the answer into A-PM-3 first, then copy it.
- Rename `tv-start-test-one-row` / `tv-hub-test-is-test-kind` to match `onTestEnd`. Add the header-back exit.

### R3. The `reload` broadcast loops between tabs of the new build (phase 0; the app is unusable with two tabs open)

**Evidence.**
- §4.2 :854 (and §0.2 R2): "A new build broadcasts `reload` on `BroadcastChannel('toneturn-build')` at start, and **every open tab reloads**."
- Tabs A and B both run the new build:
  1. A starts and broadcasts;
  2. B reloads, starts, and broadcasts;
  3. A reloads, starts, and broadcasts again.

  This never ends. Nothing in the message or the rule lets a tab of the same build ignore it.
- The accepted trade-off in §0.5 (old tabs that cannot hear the channel lose late writes) is not affected. This is a separate defect in the stated mechanism.

**Fix.**
- The message carries the sender's build id (`{type: 'reload', build}`). A tab reloads **only if its own build is older** than the sender's, and never on an equal or newer build.
- Optionally throttle: at most one reload per tab per 30 s.
- Extend `tv-build-broadcast-reloads-tabs`:
  - two tabs of the same build: no reload;
  - an older-build tab: one reload, and it does not broadcast back.

### R4. Section rows are outside every consent hash, so a change to the board, median or digest never re-asks (phase 0; the privacy floor)

**Evidence.**
- §4.1 :657: "`hash(gate)` is computed over that gate's rows". The field table gives the board, median and digest rows their own `gate` values (`board`, `median`, `digest`, :649–651).
- §4.1 :658: "The board, median and digest sections follow gate 0's consent."
- `toneturn_teacher_gates(gate int, hash text)` has no row a text section could key into.
- So gate 0's hash does not cover the section rows. A later build that adds a leaf to the board (seen by classmates) or to the digest (seen by an anonymous link holder) leaves gate 0's hash unchanged. The new leaf then flows on the old consent. That contradicts "A changed gate: … that gate's leaves stop flowing and the card shows again" (:662), the exact case the hash model was built for (round 12 R4).
- At release nothing leaks: everyone starts unconsented, and the gate-0 card shows the section paragraphs. The defect is in the mechanism.

**Fix.**
- Define `hash(0)` over the rows of gate 0 **and** of the `board`, `median` and `digest` sections.
- Have `tv-consent-hash-per-gate` add a fourth case: a changed board row stops the board and gate 0 and shows the card again. The other gates keep flowing.

---

## Minor notes

1. **Stale key in `putProgressUnlocked`.** §4.2 :793 still says "`putProgressUnlocked` is `kv.set('progress', …)`", the legacy key that old tabs write. It should write `progress.<PROGRESS_EPOCH>`. `tv-no-read-then-put` (:863) also needs to allow `startupProgress`'s copy step, which is a progress write outside the three named operations.
2. **"Newest existing `progress*` key"** needs a key listing. `KV` (storage/kv.ts:3) has only `get` and `set`. Either:
   - add `keys(prefix)` (IDB `getAllKeys`), or
   - keep an `EPOCHS` list and probe newest first.

   Old epoch keys are now never deleted (the 7-day delete went with the import). They are small, but say so.
3. **What `startupProgress` keeps from `freshStartIfNeeded`.** State that it keeps:
   - the webdriver skip (freshStart.ts:95, which the e2e suite relies on);
   - the `used` test (:98);
   - the settings write (`keepOnly` + `progressEpoch`, :100) and the `else` branch (:110).
4. **Server-side merge of `teacherSeesSeen`.**
   - `pushSettings` upserts the whole `settings` object (cloud.ts), so "newest `at` per gate" only happens if a device pulls before it pushes. The server case of `tv-consent-hash-per-gate` (a stale device's push) needs a server merge. `toneturn_profile_guard` already exists and could do it.
   - Say which side wins at an epoch bump. A per-gate union lets an older present entry beat the bumped device's absent one. That breaks "every epoch bump re-asks", though it is harmless, because the hash is unchanged.
5. **jsonb key type.** `p_seen->g->>'hash'` with `gate int` indexes a jsonb **array**, which is NULL on an object, so nothing would ever flow. Write `p_seen -> g::text ->> 'hash'`.
6. **Waiting state vs. the gate rule.**
   - The waiting state shows "the `teacher-own` fields and the name". But the name is a gate-0 `student` row (:635), and `tv-gate-per-field` says an unconsented gate-0 leaf is never served. Mark the name as consent-exempt in the table.
   - `lesson_dow` and `status` are written by the **teacher** (`toneturn_teacher_set_student`), yet they sit in the same `student` row. So in the waiting state the teacher loses their own lesson-day and paused controls. Move them to `teacher-own`.
   - The waiting state also shows less than a friend sees (country, avatar). State this as the one exception to Q4's "no less than a friend".
7. **Field-table gaps against live outputs.**
   - `my_classes` still returns `skills` and `rating_provisional`, as nulls (§4.3 :930). They are in no row, including "never".
   - The `teacher-own` row lacks:
     - `assignments.lesson_id` (my_classes :99, class_detail :292);
     - the submission `id`, `user_id` and `name`;
     - the class `code` and `code_expires_at`.
   - `class_board` returns:
     - `goal.progress`, an aggregate of every member's measure; with two members it reveals the other's number;
     - `me`, `hidden`, `teacher`, `kind`, `week` and `ends_at`.

     Give `goal.progress` a board-section row that is floored and consent-filtered, and mark the rest `teacher-own` / structural.
   - Transforms without an `xf` id: "summed" over devices (`dev.*.i.*`), and "`itemDay.*` keys → `chips`".
   - The `course_levels` row serves different shapes to `my_classes` (projected) and `teacher_student.levels`. It needs one `out` per RPC.
8. **`tests[*].course` has no server source.** `toneturn_lesson_results` has no `course` column (live columns: … `duration_ms`, `note`), and `toRow` does not send one. Neither `technique-test` nor its session id names the instrument. Either:
   - encode the course in the session id (`test-<course>-<ts>`), or
   - add a `course` column in `…_view_0` and send it.
9. **DA v9 note, partly applied.** I7b is fixed. But the Balance row (§3.2 :487, "the zoom-out line of DA §9.7 (over the §9.2 ledger)") and G4 still read the ledger. DA :720 / :1368 say §9.7 is raw wall minutes against the plan records. Phase 4, text only.
10. **XP with no row.**
    - Take-by-take XP of a technique session still in progress (`recordDrillNow` :1064) is not in `merged`. Its row later arrives with `xpCounted: true`, so that XP is missing until the next `runSync`.
    - `recordBonusXp` (:1103) XP and `granted` have no row and are not copied by `rebuildProgress`, so every sync drops them. That is pre-existing.

    Fix or state both, since §0.2 claims "no XP is skipped or doubled".
11. **`ratingEvents` by id after a trim.** When `merged` has folded old events into `ratingBase` (cap 3 000, progress.ts:197), `reRead` events with those ids are "absent" and are added back. They then count in both the base and the list. `rebuildProgress`'s `localLesson` has the same behaviour today, and it only matters past 3 000 events (the Elo is internal), so state it rather than fix it.
12. **Stale pins.** The header still says "Aligned with SPEC-PROGRESS-MODEL v4 … and SPEC-BADGES v3 (ce6091ba)" and "Against HEAD 7846a1bc". The same commit ships BADGES v4.

---

## Round 12 checklist

| Round 12 item | Status in v13 |
|---|---|
| R1 `mergeSynced` copy | **The two named defects are fixed** (`ratingEvents` by id, `xpCounted: false`). The new "replace from `reRead`" step drops other devices' aggregates (**R1**) |
| R2 old-tab import | **Dropped and accepted (§0.5).** The reload broadcast that replaces it loops between same-build tabs (**R3**) |
| R3 fresh-start deadlock | **Fixed.** One section, unlocked internals, the ledger in lock order, a fixture on both lock paths. Text gaps: minors 1–3 |
| R4 consent | **Fixed in model:** `{hash, at}`, an equality rule, a server gates table, `p_seen jsonb`, the waiting state. The sections are outside the hash (**R4**). Also the merge side (minor 4), the key type (minor 5) and the waiting-state rows (minor 6) |
| R5 field table | **Fixed in substance.** Small coverage gaps against the live outputs (minor 7); `tests[*].course` (minor 8) |
| R6 `test` kind | **Fixed** (minutes, sessions, measured kinds, `bookResult`, §8 snapshot row, test names, parity day). The row itself now drifts from BADGES v4 (**R2**) |
| Minor 1 stale call | Fixed |
| Minor 2 `replaceProgress` claim | Fixed (stated, §0.5) |
| Minor 3 previous key | Fixed in rule; it needs a key listing (minor 2) |
| Minor 4 `pagehide` ledger | Fixed (stated) |
| Minor 5 ledger wipe | Fixed |
| Minor 6 e2e helpers | Fixed (89 files, three helpers) |
| Minor 7 hub test edge | **Stated in TV, but contradicted by BADGES v4 step 5** (**R2**) |
| Minor 8 DA note | I7b fixed; Balance / G4 not (minor 9) |
| Minor 9 PM roster | Flagged in §8; PM v5 :1588 is still unchanged (PM's to fix) |
| Minor 10 `KEEP_SETTINGS` | Fixed (stated) |
