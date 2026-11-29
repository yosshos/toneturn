# Review round 14: SPEC-TEACHER-VIEW v14 (commit 357ccc4e)

**Reviewer:** independent. No spec or code was edited.

**How it was checked.**
- Read v14 cold, then round 13 to confirm R1–R4 and its 12 minor notes.
- **Code on HEAD 357ccc4e** (`src/` unchanged since bb64f16b). Files read:
  - storage/sync.ts in full (`mergeResults`, `localExtras` :19–25, `rebuildProgress` :34–81);
  - storage/progress.ts: the `Progress` interface (:88–166), `recordBonusXp` (:1103), `markPracticeDay` (:1343), `mergeRewards` (:1530), `practiceDays` (:1587), `sessionEnd` writers;
  - cloud/cloud.ts `toRow` / `fromRow` (:97–119), `syncProgress`, `pushSettings`, `pullSettings`;
  - storage/freshStart.ts in full; engine/courseStart.ts `levelTested` (:206–210);
  - ui/App.tsx `techResult` (:2268–2276); ui/Lesson.tsx session id (:156, :226);
  - pwa.ts update flow, sw-template.js, vite.config.ts `__BUILD__` (:43);
  - every reader of session-id prefixes (`startsWith` on `sessionId`, and `session_id like` in the migrations).
- **Live DB, read-only** (`db-query.py -e`; catalog and aggregate queries only, nothing identifying printed):
  - the columns and CHECKs of `toneturn_lesson_results` (no `course` or `complete` column; `session_id` 4–64 chars);
  - `toneturn_profile_guard`'s body and both triggers (BEFORE UPDATE);
  - the public class / teacher / digest function list, and the served keys of `class_board`, `class_detail`, `my_classes` and `digest`;
  - 3 profiles, 0 with `teacherSeesSeen`.
- **Other specs:** SPEC-BADGES v4 §10 A-PM-3 (compared line by line with TV's copy); SPEC-PROGRESS-MODEL v6 working copy (§3A.8, :815, :1655, :1764); SPEC-DAILY-ALLOCATION v9 :1368.

## Verdict: NOT CLEAN

**What holds.**
- **Round 13 R1 is fixed in substance.** Every `Progress` field that `rebuildProgress` merges is in list 3b, and every field it takes from `local` is in 3a. The 3b functions are max / union merges, so a repeated sync changes nothing. `stats` as a union keeps the other device's streak days (`practiceDays` reads `stats.days`). `granted` (3a) plus `xp += Σ granted` is idempotent, because `merged.xp` is rebuilt from rows on every sync.
- **R2's copy is faithful.** Steps 0, 0b, 5 and 6 match SPEC-BADGES v4 §10 :1106–1169 word for word, and the amendment is marked as an amendment. No reader parses session ids in a way that clashes with `test-`: the only prefix readers are `tech-` (resultMinutes.ts:20), `piece-` and `wk-` (practice.ts:257–258), and the migrations have none. Course ids contain no hyphen.
- **R3 is fixed.** The reload depends on the build id, does not reply, and is throttled, so same-build tabs never reload each other. The update path (pwa.ts: `SKIP_WAITING`, then `clients.claim`) means a reloaded old tab really gets the new build.
- **R4 is fixed.** `hash(0)` covers the section rows, and there is a fourth fixture.

**Two blockers:**
- **R1.** The `complete` flag has no carrier through the server, so after the first `runSync` a finished instrument test becomes untested again. The Ear placement row gets no `complete` at all.
- **R2.** `openTakeXp` is not carried by `mergeSynced`, so the take XP that round 13 minor 10 meant to keep is lost on the second sync.

---

## Blockers

### R1. `complete: false` / `complete: true` is lost on the first sync (phase 0; a broken test offer and a teacher field with no source)

**Evidence.**
- §4.2's amendment (:767): "`levelTested` (courseStart.ts:207) reads only `complete: true` rows". §4.1 :663 serves `tests[*].complete` from `[sql]`.
- **The server has nowhere to store it.** The live columns of `toneturn_lesson_results` are `id, user_id, session_id, lesson_id, lesson_version, first_try, total, xp, missed, completed_at, created_at, items, duration_ms, note`. `toRow` (cloud.ts:97–106) sends none of them for `complete`. No §4.3 change adds one, and the session id format `test-<course>-<ts>` does not encode it.
- **The same device loses it as well.** `mergeResults` (sync.ts:8–13) keeps the **server** copy of every row it has, and adds back only `localExtras` (`durationMs`, `note`, `course`, :19–25). So once `uploadPending` sends the row (≤ 15 s) and the next `runSync` downloads it:
  - `merged.history` holds the row without `complete`;
  - `levelTested` either never sees `complete: true` (the finished test is offered again, for ever), or treats an absent flag as complete (the abandoned test counts as tested). Both break the amendment.
- **The Ear test.** The amendment only says the instrument test writes `complete`. The Ear `placement` row comes from the Lesson path (Lesson.tsx:226 → `resultFromSession`), which writes no `complete`. Read literally, "reads only `complete: true` rows" makes **every Ear placement untested**.
- **The course has the same gap on a second device.** `levelTested` also filters on `h.course`, which is a local extra and never reaches the server. The session id now carries the course for SQL, but the client still reads `h.course`. A test taken on device A is "not tested" on device B. This was already true before v14, but the fix below covers it at no extra cost.

**Fix.**
- Encode both facts in the session id, which the server already stores and returns. For example:
  - `test-<course>-c-<ts>` for a complete test, `test-<course>-a-<ts>` for an abandoned one;
  - ≤ 64 chars;
  - course ids have no hyphen.
- Add one parser, `testOf(sessionId) → {course, complete} | null`, used by:
  - `levelTested`, which tests `h.course ?? testOf(...).course`, and `complete`;
  - the SQL `tests[*]` projection, which uses `split_part`.

  Put both in `tv-kind-parity-sql`.
- The Ear placement row always has `complete` (the Lesson path writes only on finish), and the spec says so.
- Fixtures:
  - `tv-test-complete-survives-sync`: a finished test, then upload and `runSync`, and the course is still tested;
  - `tv-test-abandoned-survives-sync`: still offered after the same steps;
  - `tv-test-tested-on-other-device`.
- Carry the same text in the §8 note to BADGES v5.

### R2. `openTakeXp` is dropped by `mergeSynced` itself, so open-session XP survives only one sync (phase 0; XP loss, and the stated idempotence fails)

**Evidence.**
- Step 3c (:904): `merged.xp += reRead.openTakeXp`. `openTakeXp` is a new `Progress` field.
- **It is in neither list.**
  - It is not in 3a, so it is not copied from `reRead`.
  - `merged` comes from `rebuildProgress`, which builds `{...rebuilt, …}` (sync.ts:43) and never copies an unknown local field.

  So the stored result of sync 1 has the take XP in `xp`, but `openTakeXp` is absent.
- **On sync 2,** `merged.xp` is rebuilt from rows again, and `reRead.openTakeXp` is now 0, so the take XP disappears.
  - This contradicts `tv-merge-synced-idempotent` ("two syncs with no new rows leave the whole progress byte-equal").
  - It defeats `tv-merge-synced-open-session`, which checks only one sync.
- **The case this targets is the common one.** `runSync` runs on load and after a recap. A load (a reload in the middle of a session) resets App's `drillSessionXp` ref (App.tsx:2271), so that session's row is **never written**. Its take XP lives only in `openTakeXp`.
- **There is a second loss in the same field.** "`recordCompletion` clears it when it writes the session's `xpCounted` row" clears the **whole** counter. The row's `xp` is only that session's `drillSessionXp`, so the takes of an orphaned earlier session are dropped at that point too.

**Fix.**
- Add `openTakeXp` to list 3a, so it is replaced from `reRead`.
- Clear it by the amount the row covers: `openTakeXp = max(0, openTakeXp − row.xp)` in the same section, not by setting it to 0.
- Extend the fixtures:
  - `tv-merge-synced-open-session` runs **two** syncs;
  - a case where the page reloads mid-session and a later technique row is written: the earlier takes' XP is kept.
- Add a guard (see minor 6) so a new `Progress` field cannot be left out of every list again.

---

## Minor notes

1. **The scope of the `identity` exemption.** The name row lists `class_board` and `digest` among its RPCs and is "consent-exempt". The exemption exists for the teacher's waiting state. As written, an unconsented student's name could appear on the class board (seen by classmates) and in a digest (an anonymous link). Limit the exemption to the teacher's own RPCs (`my_classes`, `class_detail`, `teacher_student.enrolment`). On `class_board`, `class_vocal` and `digest`, the name follows gate 0.
2. **The epoch reset marker on the server.** `pushSettings` upserts the whole `settings` object (cloud.ts:165), and the guard is BEFORE UPDATE only (live). Say that the guard:
   - keeps `teacherSeesResetAt = max(old, new)`;
   - on every push, drops each `teacherSeesSeen` entry whose `at` is older than it.

   Otherwise a later push from an old-epoch device, which has no marker, deletes the marker and its old entries come back. That is harmless (the hash is unchanged), but it contradicts "every epoch bump re-asks". Also say that the client's `mergeCloudSettings` applies the same rule. Note that `remoteSettingsForEpoch` already drops `teacherSeesSeen` from older-epoch cloud copies, because it is not in `KEEP_SETTINGS`.
3. **The order of `BUILD_ID` is undefined.** The only build id on HEAD is the service worker's `__BUILD__` = `<commit>-<yyyymmddhhmm>` (vite.config.ts:43). Compared as strings, it is ordered by the commit hash. Define `BUILD_ID` as the build time (a number) or `APP_VERSION`, and compare it numerically. With a hash order, a newer tab could reload on an older tab's broadcast. The throttle stops a loop, but not a wrong reload.
4. **Field-table gaps against the live outputs** (`tv-disclosure-exact` would fail):
   - `class_board` also serves `goal`, `metric`, `target` and `rows`: teacher-own / structural;
   - `my_classes` serves `member_of`, `teaching` and `teacher` (the student-side branch and the structure), and `skills`' inner keys (`placement`, `review`, `correct`, `n`). They become null, but they need a row or an explicit "removed";
   - `class_detail` serves the submission day under **`created_at`** (a day string, §0.3 §2.9), not `day`. Give that row one `out` per RPC, as `course_levels` has.
5. **The Ear test session id.** Lesson.tsx:156 makes a random id. Say that the Lesson path uses the test id format for `placement`. Take the course from the row's own course, not the hard-coded `ear`: `levelTested`'s comment says placement serves "ear / jazz / voice".
6. **Name the third set.** `xp`, `version`, `applied`, `lessons`, `history`, `streak`, `review` and `placementUnlocks` come from `merged` (plus the extra rows), but the spec never says so. Add a type-level exhaustive map, `Record<keyof Progress, 'replace' | 'merge' | 'rebuilt'>`, checked in CI, so that a new field (R2) cannot be left out.
7. `tv-consent-hash-per-gate` says "three cases" and then lists four.
8. **Stale pins:**
   - :920 and :1478 cite HEAD ce6091ba;
   - one §8 row still names "SPEC-PROGRESS-MODEL v4 (dependency, f49c0ee4)", while the header aligns with PM v5.
9. **PM-flagged items still open** (PM v6 :1764):
   - :1004 calls `course_levels` `{l, a}`; it is `{l?, u?, a}`;
   - :1215's Ear-hint copy row says "only after the reliability gate passes", without the [S] basis that :48 requires.
10. **PM v6 (working copy) still uses the old fixture names** `tv-hub-test-is-test-kind` and `tv-start-test-one-row` (:815, :1655). TV v14 renamed them. This is PM's to fix; flag it back.
11. **`startupProgress` step 0.** Say whether the webdriver skip covers only step 2 (the fresh start) or the key copy too. The e2e helpers write the current key, so either works, but the text should say which.
12. **`mergeRewards` argument order.** State `mergeRewards(reRead, merged)`, with `reRead` as `local`, so that `takeCounts` and `sessionEnd` prefer the fresh copy.

---

## Round 13 checklist

| Round 13 item | Status in v14 |
|---|---|
| R1 merged aggregates | **Fixed.** Lists 3a and 3b match `rebuildProgress` field for field. The new field `openTakeXp` is in neither list (**R2**) |
| R2 `test` rows vs A-PM-3 | **Fixed:** a faithful copy and a marked amendment. The amendment's `complete` flag has no carrier (**R1**) |
| R3 reload loop | **Fixed.** The build order is undefined (minor 3) |
| R4 sections outside the hash | **Fixed** |
| Minor 1 epoch key | Fixed |
| Minor 2 key listing | Fixed (`keys(prefix)`; old keys kept, as stated) |
| Minor 3 startup keeps | Fixed (minor 11 is wording only) |
| Minor 4 server merge | Fixed for the entries; the reset marker's own merge is unstated (minor 2) |
| Minor 5 jsonb key | Fixed |
| Minor 6 waiting state | Fixed. The exemption's RPC scope is too wide (minor 1) |
| Minor 7 table gaps | Mostly fixed; the rest are in minor 4 |
| Minor 8 `tests[*].course` | Fixed for SQL; the client and `complete` are not (**R1**) |
| Minor 9 DA note | Fixed (Balance and G4 read DA §9.7's plan comparison) |
| Minor 10 XP with no row | `granted` fixed; `openTakeXp` lost on the second sync (**R2**) |
| Minor 11 trim | Fixed (stated, §0.5) |
| Minor 12 pins | Header fixed; two body pins are stale (minor 8) |
