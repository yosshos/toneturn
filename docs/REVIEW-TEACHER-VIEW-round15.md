# Review round 15: SPEC-TEACHER-VIEW v15 (commit 2719fba4)

**Reviewer:** independent. No spec or code was edited.

**How it was checked.**
- Read v15 cold, then round 14 to confirm R1, R2 and its 12 minor notes.
- **Code on HEAD 2719fba4 plus the uncommitted paged download** in src/cloud/cloud.ts (`RESULT_PAGE` 500, `.order('completed_at').order('session_id').range(…)` until a short page; treated as HEAD). The paging is correct: the order is total, because (user, session_id) is unique.
- Files read:
  - storage/sync.ts in full;
  - storage/progress.ts: the `Progress` interface (:88–166), `resultFromSession` (:789–862), `applyGameRun` (:919–948), `recordDrillNow` (:1047–1071), `recordBonusXp` (:1103), `markPracticeDay` (:1343), `withCourse` (:1367), `recordCompletion` (:1405), `mergeRewards` (:1530);
  - engine/courses.ts (`CourseId`, `normCourse`); engine/courseStart.ts (`DRILL_PREFIX`, `sessionsSince`, `levelTested`, `offerDue`); engine/repertoire.ts `repResult` (:364);
  - ui/App.tsx: `take` / `noteTake` / `techResult` (:2199–2276), `noteRepSession` (:2365), the repertoire drill exit (:2580–2595), `findLevel` (:2693), `openPlacement` (:1380), :5078;
  - ui/Lesson.tsx session id (:156, :226); ui/Drills.tsx test view (:685–706).
- **Every session-id format and reader on the client**: grep of `sessionId:` literals and of `sessionId.startsWith/split/match`.
- **Live DB, read-only** (`db-query.py -e`; catalog and aggregate queries only, nothing identifying printed):
  - `toneturn_lesson_results` CHECKs: `session_id` is 4–64 chars with **no pattern**; `lesson_id` `^[a-z0-9]+(-[a-z0-9]+)*$` ≤ 40; `total` 1–50; `xp ≤ total × 20`; unique (user, session_id);
  - **no public function reads `session_id`** (scan of every `pg_get_functiondef`), and no migration does;
  - session-id prefixes in use: `bonus`, `tech`, `vocal`, and base-36 Lesson ids; **1 live `placement` row, 0 rows with a `test-` id**;
  - `toneturn_class_detail`'s submission object: `id, user_id, name, created_at, score, minutes, metrics, comment, mark`.
- **Other specs:** SPEC-BADGES v5 (0a20bc12) §10 A-PM-3, compared step by step with TV's copy; SPEC-PROGRESS-MODEL v6 working copy (header, §3A.8, :815, A-TV block :1755); SPEC-DAILY-ALLOCATION v9 plus the v10 working diff.

## Verdict: NOT CLEAN

**What holds.**
- **The session id format is sound.** The longest id is `test-guitar-a-<13 digits>`, 27 chars, well under 64. The six `CourseId`s have no hyphen. No server function or migration reads `session_id`. No client prefix reader clashes with `test-`: the readers are `tech-` (resultMinutes.ts:20), `piece-` and `wk-` (practice.ts:257–258), and the `rep-` / `tech:` lesson-id regexes. No other writer makes a `test-` id.
- **The field map is complete for HEAD.** Every `Progress` field (:88–166) falls into 3a, 3b, the rebuilt set, step 2 (`ratingEvents`) or step 4 (`drillItems`), and `openTakeXp` is now in 3a. `granted` (3a) with `xp += Σ granted` is idempotent, because `merged.xp` is rebuilt from rows on every sync.
- **Round 14 R2's two-sync loss is fixed.** `openTakeXp` is replaced from `reRead`, so sync 2 adds the same amount as sync 1.
- **Steps 0, 0b and 6** match BADGES v5 word for word. The zero-take rule ("A test with 0 takes writes no row") is the same in both.

**Two blockers:**
- **R1.** A repertoire row written after a drill run carries its takes' XP with `xpCounted: true`, but `openTakeXp` is reduced only by technique rows. That XP is counted twice after the first sync.
- **R2.** TV's step 5 is not BADGES v5's step 5. The function names, the parser's strictness, the `onTestEnd` signature and the Ear test's course all differ, so the two canonical texts cannot both be built.

---

## Blockers

### R1. `openTakeXp` is not reduced by repertoire `xpCounted` rows, so a repertoire drill run's XP counts twice (phase 0; owner-visible XP inflation)

**Evidence.**
- §4.2 step 3c: "`recordDrillNow` adds each take's XP to it. When `recordCompletion` writes a **technique** `xpCounted` row, it subtracts that row's own take XP."
- **A second `xpCounted` writer exists.** It is the repertoire drill exit, App.tsx:2580–2593: `xp = drillSessionXp.current` → `recordCompletion(repResult(rp.course, rp.id, c0 / t0, xp, new Date(), true))`.
  - `repResult` (repertoire.ts:364–374) gives it session `rep-<ts>` and lesson `rep-<course>-<id>`, so it is kind **`repertoire`**, not technique.
  - Its `xp` is the sum of the same takes' XP that `take()` → `recordDrill(st, evs, final, …)` (App.tsx:2213, :2218) added to `p.xp`. Under v15, the same takes were also added to `openTakeXp`.
- **What happens.**
  1. No subtraction runs, so `openTakeXp` keeps those takes.
  2. On the next `runSync`, `rebuildProgress` re-applies the row with `xpCounted: false` (sync.ts:36), so its XP counts once from the row.
  3. Then 3c adds `reRead.openTakeXp`, which still holds the same takes.
- The take XP is therefore counted twice, and it stays doubled on every later sync, because 3c is a replace and not a delta.
- This is a common owner path: Practice → a piece → "practise as drills".
- (App.tsx:2371's repertoire row has `xp` 0 with `xpCounted: true`; subtracting 0 is harmless.)

**Fix.**
- Key the subtraction on the flag, not the kind: **every** row written with `xpCounted: true` does `openTakeXp = max(0, openTakeXp − row.xp)` in the same section (today: `techResult` and `repResult(…, true)`; later also BADGES step 10's recovered `tech-<ts>` rows).
- Add a fixture, `tv-open-take-xp-rep-drill`: a repertoire item practised as drills, then two syncs. `xp` equals the take XP once.
- Add the rule to `tv-result-writers-listed`: every writer that sets `xpCounted` is listed and tested.

### R2. TV's copy of A-PM-3 step 5 contradicts SPEC-BADGES v5, which is now canonical (phase 0; two incompatible texts for one parser and one writer)

**Evidence.** These are BADGES v5 §10 step 5 (:1205–1225) and TV v15 §4.2 (:779–798), side by side.

| Point | BADGES v5 (canonical) | TV v15 |
|---|---|---|
| Client parser | `parseTestSession(id): {course: CourseId; complete; ts} \| null`, strict regex `^test-(ear\|voice\|keys\|guitar\|bass\|drums)-(c\|a)-([0-9]+)$` | `testOf(sessionId) → {course, complete} \| null` |
| SQL twin | `toneturn_test_session(p_session) returns table(course text, complete boolean)`, immutable, internal | `toneturn_test_of(p_session)` (`split_part`), return type unstated |
| Parity test | `badges-test-session-parity`, including malformed ids → null on both sides | inside `tv-kind-parity-sql`, no malformed cases |
| Builder | `testSessionId(course, complete, now)` is the only builder | none named |
| Instrument callback | `onTestEnd({ takes, clean, complete })`, `testResult(course, takes, clean, complete)` | `onTestEnd({ takes, clean })`, `testResult(course, takes, clean)`. App cannot tell `onDone` from the header back, so the `c` / `a` letter has no source, while the amendment says "`testResult` builds the id from … how the test ended" |
| Ear test's course | `testSessionId('ear', true, now)`: always `ear` | "the course taken from the row's own course (`ear`, `jazz` or `voice`), not hard-coded" |
| `sessionsSince` | skips rows whose id parses | skips kind `test` |
| Drills.tsx cites | :702–705 / :688 (correct on HEAD) | :701–704 / :687 |
| Pins | — | header and :743 / :751 still say "BADGES v4 (273d3a15) … BADGES v5 will carry it" |

**The Ear course rule is not only a naming gap.** TV's version is wrong against the code:
- `jazz` is not a `CourseId` (courses.ts:9). `normCourse` maps the legacy `jazz` to `ear`, so `test-jazz-…` would never match `levelTested('ear')` unless the parser normalised it, and TV does not say it does.
- The voice course's Find my level is VoiceLevelTest, which writes no row (App.tsx:2693 `findLevel`; :1382 "Find my level belongs to the course … the voice and instrument courses have their own tests").
- The Lesson's row has **no course** at the time the id is built. `resultFromSession` sets none, and `withCourse` adds `activeCourse` later, inside `recordCompletion` (progress.ts:1367, :1408). So "the row's own course" does not exist at Lesson.tsx:226.

BADGES's `ear` is the buildable rule.

**The `split_part` parser is also weaker than the regex.**
- Rows are client-inserted, and `session_id` has no pattern CHECK.
- So `toneturn_test_of` would serve an arbitrary string of up to about 50 chars as `tests[*].course` to the teacher.
- The strict regex returns null for it.

**Fix.**
- Replace TV's step 5 and the amendment block with BADGES v5 step 5 word for word, and drop the "main-session amendment" framing.
- Re-pin the header, :743, :751, §0.4, §8 :1316–1317 and :1320 to BADGES v5 0a20bc12.
- Rename `testOf` → `parseTestSession` and `toneturn_test_of` → `toneturn_test_session` everywhere (§0.2, §4.1 :684, §4.2, §8).
- Cite `badges-test-session-parity` beside `tv-kind-parity-sql`.
- In §4.1 :684, `tests[*]` reads `toneturn_test_session`. A `test`-kind row whose id does not parse is served with `course: null, complete: null` (or dropped; say which).

---

## Minor notes

1. **The owner's live placement row stops counting.**
   - There is 1 live `placement` row, with a base-36 id. Under v15 `levelTested('ear')` reads only parsed ids, so after the build the Ear course offers Find my level again.
   - Either say this in §0.5 (no users; the owner re-takes it), or let `levelTested` count a `placement` / `technique-test` row whose id does not parse as complete (legacy, before the build).
2. **Keep `levelTested`'s third argument.**
   - `levelTested(c, history, drillStartFamilies)` (courseStart.ts:206–209) is also true from `settings.drillStart`, which a finished instrument test writes (Drills.tsx:703) and which syncs with settings.
   - BADGES v5 writes the signature as `levelTested(c, history)`. TV should state that the `drillStart` branch stays, so the rewrite does not drop it, and flag it to BADGES.
3. **Voice has no "tested" source** (pre-existing, but TV's text implies one).
   - VoiceLevelTest writes no row, and `DRILL_PREFIX` has no `voice` entry, so `levelTested('voice')` is never true. The voice level-test offer therefore never closes after the voice test.
   - Drop "voice" from TV's Ear-test sentence, and send the gap to BADGES / PM, which own step 5.
4. **The `never` class in `PROGRESS_FIELD_CLASS` has no `mergeSynced` behaviour.**
   - `rebuildProgress` spreads only `rebuilt` plus named fields, so a field classed `never` would be **dropped** on every sync: the round 14 R2 pattern again.
   - Either say `never` = kept from `reRead` (then it is `replace`), or forbid `never` on `Progress` fields.
   - Also name `ratingEvents` (step 2, by id) and `drillItems` (step 4, `drillMerge`) as `merge` in the map. Today 3d lists `ratingEvents` under "rebuilt".
5. **The map should name BADGES v5's new `Progress` fields.** `resultDays` and `finePitch` are derived in `applyResult`, so they are `rebuilt` (A-PM-9). `badges` is `merge` (`mergeBadgeLog`, D1). CI would force this anyway, but the spec text should match.
6. **The premise of `tv-open-take-xp-reload` is stale against BADGES v5 step 10.**
   - Step 10 persists the run's tally (`toneturn.techRun`) and writes the orphaned `tech-<ts>` row at the next start. So "that session's row is never written" (§4.2 3c) no longer holds once step 10 ships.
   - The fixture should assert both orders: with step 10, the recovered row subtracts its own XP; without it, the XP stays in `openTakeXp`.
   - Also say that orphan take XP held in `openTakeXp` is device-local: other devices and the league never see it.
7. **Cross-spec, for BADGES / PM (step 10, not TV's).**
   - Step 10 writes the pending row on `visibilitychange: hidden` and then lets "a normal exit write the same `sessionId`". `recordCompletion` is idempotent by `applied` (progress.ts:1407), so after a phone app-switch mid-session the exit row is dropped.
   - The takes after the switch then lose their row (minutes, takes and streak evidence). Their XP survives only in `openTakeXp`.
   - Step 10 should start a new session id after a flush, or the flush should not mark the id as applied.
8. **Ear test id: the condition.**
   - Placement can arrive as a generated def whose `lessonId` prop is not `placement` (Lesson.tsx:155 checks both `lessonId` and `lessonDef?.id`).
   - The test id must therefore be chosen at Lesson.tsx:226 from `s.lesson.id === 'placement'`, not from the prop at :156. The id is used only at :226, so this is easy.
9. **§8 :1316 contradicts the amendment.** It says "`levelTested` … still reads the rows". It reads only the parsed session id.
10. **`class_detail.submissions[*].name` has no row.**
    - The live RPC serves `name` (via `toneturn_student_name`) in each submission. v14 listed it under teacher-own; v15's teacher-own row lists only submission `id`, `user_id`. `tv-disclosure-exact` would fail.
    - Classify it as `identity` (the teacher's own RPC) or as gate 0 with the submissions.
    - Also, row :689 lists `minutes` [gt0] with `class_detail` among its RPCs, while §4.3 :1033 drops submission `minutes` from `class_detail`. Give `minutes` its RPCs explicitly (`teacher_student.submissions`, `my_classes`).
11. **DA v10 (in progress) changes the Time / Touch line.** DA now says "n = the pace's own quota (§3.1)", not 2. TV's I7b (:607) and §0.2b minor 8 say "Time: k of 2 doses this week". Make it "k of n" from DA §3.1 when DA v10 lands.
12. **PM v6 drift (PM's to fix; flag back).**
    - PM v6's header pins TV v13 and BADGES v4.
    - Its §3A.8 still carries BADGES v4's step 5 (`testResult(course, takes, clean)`, no session-id rule, no abandoned row).
    - :815 still names `tv-hub-test-is-test-kind` / `tv-start-test-one-row`.
    - **BADGES v5 :1282 has the same old fixture names.** TV's §8 flags them only to PM; add BADGES.
13. **Pins.**
    - "`src/` unchanged since bb64f16b" (header, §8) is no longer true: cloud.ts `syncProgress` is now paged.
    - TV's `mergeSynced` relies on `rows` being the full server set, so cite the paged download, as BADGES v5 does (D17).
    - Re-pin PM to v6 once it is committed.

---

## Round 14 checklist

| Round 14 item | Status in v15 |
|---|---|
| R1 `complete` has no carrier | **Fixed in substance.** The session id carries course and completeness, and it survives `mergeResults` (the server keeps `session_id`). But TV's parser, builder, callback signature and Ear-course rule differ from BADGES v5 (**R2**), and the legacy row is unaddressed (minor 1) |
| R2 `openTakeXp` dropped | **Fixed** for the two-sync loss (3a) and for orphaned sessions (subtract by `row.xp`). The subtraction misses repertoire `xpCounted` rows (**R1**) |
| Minor 1 identity scope | Fixed (:680–681) |
| Minor 2 reset marker | Fixed (guard `max(old, new)`, drop older entries, the same rule in `mergeCloudSettings`) |
| Minor 3 `BUILD_ID` order | Fixed (UTC ms through `define`, compared numerically) |
| Minor 4 table gaps | Fixed for `class_board`, `my_classes` and `created_at`. `class_detail.submissions.name` fell out of the teacher-own row (minor 10) |
| Minor 5 Ear test id | Covered by R1, but the course rule is wrong (**R2**) and the condition is underspecified (minor 8) |
| Minor 6 third set | Fixed by `PROGRESS_FIELD_CLASS` plus `tv-progress-field-map`. The `never` semantics are undefined (minor 4) |
| Minor 7 case count | Fixed ("four cases") |
| Minor 8 stale pins | Fixed for 5aaec3c7 and PM v5 in §8. The BADGES pins are now stale (**R2**), and so is the `src/` claim (minor 13) |
| Minor 9 PM-flagged items | Fixed (:1246 and the `{l?, u?, a}` shape) |
| Minor 10 PM fixture names | Flagged back to PM. BADGES v5 has the same old names (minor 12) |
| Minor 11 webdriver skip | Fixed (:953) |
| Minor 12 `mergeRewards` order | Fixed (`mergeRewards(reRead, merged)`) |
