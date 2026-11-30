# Review round 6: SPEC-LEVEL-TEST v2.5 and SPEC-PLACEMENT v3.6 (2026-11-30)

Independent reviewer. Read: docs/SPEC-LEVEL-TEST.md (v2.5), docs/SPEC-PLACEMENT.md (v3.6), docs/RELAY-LEVEL-TEST-TO-PM.md
and the round 1–5 reviews. Checked against SPEC-PROGRESS-MODEL (PM:1011, PM:1862), SPEC-TEACHER-VIEW §4.2 (kind table
TV:1075–1092, the session-id grammar §4.2.0 TV:1371–1385, xp-carry TV:1407), SPEC-SKILL-MAP §2.1, §4.8 (SM:550–565),
SM:699 / SM:973 (piano Improvisation tiers), SPEC-SOCIAL:586, SPEC-BADGES, and the code on HEAD (`redesign-v2`):
Lesson.tsx:156–226; progress.ts:62–76, 789–856; topicKit.ts:86–97; path.ts:2004–2007; placement.ts:370–405, 585–623;
App.tsx:1351–1368, 2017–2019, 2544, 3383–3395, 3808, 3883, 4139, 4735; todayTech.ts:43–59, 116, 218, 247;
CoachTilt.tsx:34; Drills.tsx:94–1246; Path.tsx:204–214; Vocal.tsx:450; cloud.ts:71–160; drillSync.ts;
freshStart.ts; supabase/migrations 20261104 (session_id), 20261106 (items), 20261211–13 (drill items),
20261220 (lesson_id).

**Recomputed:** FNV-1a 32-bit (basis 2166136261, prime 16777619, `Math.imul`, unsigned):
`topic:basics-highlow:1` = 32979579 (mod 8 = 3) and `tech:scales-1` = 2493213092 (mod 8 = 4). Both vectors are right.
**Enumerated** with a throwaway vitest file (deleted): 204 topics, 854 topic steps, longest step id 26 characters
(`topic:compound-intervals:1`); every id matches `[a-z0-9:-]+`. `stepOf` parses
`step-pquick-topic:compound-intervals:1-<ts36>` (47 characters) into `pquick` / the step id / the timestamp.
`session_id` has only the 4–64 length CHECK and `unique (user_id, session_id)`; no SQL in supabase/migrations reads
`session_id`.

## Verdict: NOT CLEAN

There are no blockers, but there are 3 major and 8 minor findings.

Every round-5 finding is fixed in the text. The new problems sit in what the fixes added:
- **The `ax:all:starts` reader list is incomplete.** Six live readers of `settings.drillStart` are not named. They
  would keep reading a frozen legacy value, and an empty value once the key is removed.
- **The `pquick` pass rule ("3 items all first-try correct") miscounts.** `resultFromSession` appends extra `:timing`
  and `:mem` items for rhythm-reading and sung questions, so those topics can never pass a quick check.
- **The two specs disagree on what the topic rating rules read.** SPEC-LEVEL-TEST says only the step's own answers;
  SPEC-PLACEMENT says sub-skill evidence, as today.

---

## Round-5 findings: status

| R5 | Status | Note |
|---|---|---|
| M1 | Fixed | `ax:all:starts` with outcomes folded in time order. All three traces were re-folded: 5, 9, 6. The merge is order-free and idempotent. The reader list is incomplete (M1 below). |
| M2 | Fixed | The carrier `step-<mode>-<stepId>-<ts36>` and the App.tsx:2017 placed case are named, and TV §4.2.0 carries it (TV:1377). The precedence and resume gaps are m5. |
| M3 | Fixed | `pquick` only, no day comparison. The item-count gap is M2 below. |
| M4 | Fixed | No `ax:ear:ticked` outside changelog rows (grep). |
| m1 | Fixed in name | `areaFirstTier` is defined, but its examples contradict the definition (m2 below). |
| m2 | Fixed | |
| m3 | Fixed | The vectors are verified; every modulus is unioned. |
| m4 | Fixed | `asked ≥ 2` to lower or remove; `asked` added to §8 item 1. |
| m5 | Fixed | Retry allowed; any passing `pquick` counts. |
| m6 | Fixed | `items[].correct` = `attempts[0].correct` (progress.ts:804). |
| m7 | Fixed | `quickPassed` is `'rebuilt'` over server rows. |
| m8 | Fixed | Step 0 "closed". |
| m9 | Fixed | |
| m10 | Fixed | Removed with M3. |
| m11 | Fixed for nothing-proven | A skipped section can still **lower** a prior through a clean low step (m1 below). |
| m12 | Fixed | |
| m13 | Fixed in §9.5 | §9.3 still has the old wording (m8 below). |

---

## Major

### M1. Six readers of `settings.drillStart` are not switched to `startsOf`

- **Severity:** major (after a re-test, today's technique queue and the matrix tier use a stale start; once the
  legacy key is removed, a tested learner reads as untested)
- **Where:**
  - SPEC-LEVEL-TEST §5.2 "Readers";
  - §12 step 1 ("`settings.drillStart` is read-only legacy: no writer, removed from the settings blob one release
    later");
  - fixture `lt-starts-migration`.

**Problem.** The spec names Drills.tsx (:94, :476, :502, :811, :1114, :1186, :1246), Path.tsx:204, coach.ts:241, the
`levelTested` call site and the voice readers. HEAD also reads `settings.drillStart` in places the spec does not name:
- **todayTech.ts:54–59, `priorTier`.** It reads `settings.drillStart` (`scales ≥ 8 → 4`, any start > 1 → 2) and is
  reached through `matrixTierOf` (todayTech.ts:43). `matrixTierOf` has callers at App.tsx:2099, :2164, :2185, :2981,
  :3516, :3635, :4882, at Drills.tsx:505 and at CoachTilt.tsx:34.
- **The `Pick<Settings, 'courseStart' | 'drillStart'>` signatures** of `ensureDayKey`, `todayTech` and
  `projectionInput` (todayTech.ts:116, :218, :247).
- **App.tsx:2544:** `todayDrills(…, settings.drillStart ?? {}, …)`, the path and workout drill queue.
- **App.tsx:3883 and :4735:** `skillDrillsInKey(…, s.drillStart?.[family])`.
- **App.tsx:4139:** the `onTechTest` gate `!s.drillStart`.
- **CoachTilt.tsx:34:** the memo depends on `s.drillStart`. The same applies to Path.tsx:214's dependency list.

Effects:
- **Before removal:** these readers keep the pre-build value forever, while the named readers follow the row. After a
  confirmed lower start (or a raise), the day's key-session ladder tier, the path/workout drill queue and the key
  drills start from the old start.
- **After removal:** `priorTier` returns 0 for a tested learner with few items.
- **Truthiness trap:** the gates `!settings.drillStart` (Drills.tsx:1186, :1246; App.tsx:4139) mean "never tested".
  `startsOf` of a missing row returns `{}`, which is truthy. A literal swap therefore never shows the first-test
  prompt.

**Fix.**
- List every reader above in §5.2.
- Better, state one rule: all reads go through one helper `drillStartOf(p: Progress): Starts` =
  `startsOf(p.axisRows['ax:all:starts'] ?? {})`. `matrixTierOf` / `priorTier` / `todayTech` / `projectionInput` /
  `ensureDayKey` take `starts: Starts` instead of `Pick<Settings, 'drillStart'>`.
- Define "no start yet" as `Object.keys(drillStartOf(p)).length === 0`.
- Extend `lt-starts-migration` with a grep guard: no read of `.drillStart` on a `Settings` value in src outside the
  §12 migration.
- Add one case to the fixture: after a confirmed lower start, `matrixTierOf` and `todayDrills` read the lowered value.

### M2. The `pquick` pass rule counts extra `:timing` / `:mem` items, so rhythm and sung topics can never pass

- **Severity:** major (a placed step on these topics can never get the quick-check ✓, and the action keeps saying
  "answer to confirm")
- **Where:**
  - SPEC-PLACEMENT §9.5 step 2 ("whose 3 items are all right at the first try");
  - SPEC-LEVEL-TEST §6.2 order 3, §14 A-LT-TV-2 (`quickPassed`: "3 items all first-try correct");
  - fixture `pl-ear-placed-then-practised`.

**Problem.** A quick check has 3 questions (`topicLesson(…, 3)`, path.ts:2006), but its row does not have 3 items in
general. `resultFromSession` (progress.ts:794–840) builds one item per answered question, then concatenates:
- a `${sessionId}:${q.id}:mem` item (skill `sequences`, correct = score ≥ 0.6) for every `sing-seq` / `sing-run`
  question;
- a `${sessionId}:${q.id}:timing` item (skill `timing`, correct = precision ≥ 0.5) for every `rhythm-read` question
  whose pattern was right.

Topics generate these kinds (rhythmEcho.ts, topicsRhythmGaps.ts, topicsTime2.ts, topicsSongs.ts, topicsPitch2.ts,
topicsEarStart.ts, …). Lesson.tsx:161 also turns rhythm questions into played-back `rhythm-read` questions
(`rhythmByPerformance`). So a 3-of-3 quick check on a rhythm-echo step writes 4–6 items:
- read as "exactly 3 items", it never passes;
- read as "all items", it also needs a tap precision of ≥ 0.5, which is not the rule.

**Fix.**
- Define the pass over the **question items** only: the items whose id is `` `${sessionId}:${q.id}` `` with no
  `:mem` / `:timing` suffix. There must be exactly 3 (each question answered), all with `correct === true`. Equivalent
  test: `items.filter((x) => !/:(mem|timing)$/.test(x.id))`.
- Use the same wording in PL §9.5, LT §6.2 and A-LT-TV-2.
- Add to `pl-ear-placed-then-practised`: a rhythm-echo `pquick` 3 of 3 with a sloppy tap precision → `'tested'`; a
  sung-sequence `pquick` 3 of 3 → `'tested'`.

### M3. The specs disagree on whether the topic rating rules read only the step's own answers

- **Severity:** major (two canonical texts give different ✓ behaviour for every topic step, placed or not)
- **Where:**
  - SPEC-LEVEL-TEST §6.2, "Own takes and answers (used by the normal rules)": "topic: answers to **that step's own
    questions** only … answers on another step of the same sub-skill never count";
  - versus SPEC-PLACEMENT §9.5: "The rating rules of step 4 still read the sub-skill evidence as today, so practice
    spread over two sessions on a harder step of the sub-skill can tick a placed step";
  - fixture `pl-ear-placed-own-answer-per-step` (the 2-session case → `'tested'`).

**Problem.**
- LT §6.2's row 5 says the normal rules for topic steps are `checkStep`'s rating rules, and the bullet says those
  rules use only own answers.
- A builder following LT would filter `checkStep`'s topic evidence (`ev`, path.ts:1086–1126) to rows whose
  `stepOf(sessionId).stepId` is the step. That changes the ✓ of **every** topic step: free practice (`openTopic`) and
  workout practice would stop ticking path steps. This contradicts PL §9.5 and its fixture.
- Under PL, the own-answer definition is used by no rule at all. The placed hold (order 4) depends only on "the rating
  rules would not give `'tested'`".

**Fix.**
- In LT §6.2, replace the topic half of the bullet with: "topic: the rating rules read the sub-skill evidence as today
  (SPEC-PLACEMENT §9.5). An own answer of step s (an item of a row whose `stepOf(sessionId).stepId === s.id`) is used
  only to name the step's own session (the `pquick` branch, the resume). Free practice is never an own answer, but it
  still feeds the rating rules."
- Or, if the owner wants own-only evidence for placed steps, say so in both specs, limited to steps in `placedBy`, and
  change the PL fixture.

---

## Minor

### m1. A skipped section can still lower a prior

- **Where:** SPEC-LEVEL-TEST §4.1 ("may raise `placedTier`, but … never counts toward lowering"), §4.4
  `placedRecord` ("A prior is always replaced, lower, higher or by `gone`, from any number of steps"); the relay ("A
  skipped section never removes one").
- **Problem:**
  - A voice section with one clean take at T1 and then "Skip this section" gives `{ t: 1, steps: 0 }`.
  - With a `migrated` or `self` T4 prior, `placedRecord` writes `{ t: 1, src: 'test' }`. That record is now measured,
    so later re-tests need ≥ 2 steps to correct it downward, but it was set by a skip.
  - The round-5 m11 fix covers only the nothing-proven case.
- **Fix:**
  - in `placedRecord`, when `r.steps === 0` (only skipped section evidence and checks) and `isPrior(prev)` and
    `t < prev.t`, return `'keep'`;
  - add to `lt-skipped-section-not-tested`: a clean T1, then skip, with a `self` T4 prior → kept.

### m2. `areaFirstTier`'s examples contradict its definition

- **Where:**
  - SPEC-LEVEL-TEST §4.3 (`areaFirstTier`: "Piano arpeggios: T3; the line-jazz areas: T5");
  - §4.4 ("piano arpeggios at T3, the line-jazz areas at T5");
  - fixture `lt-nothing-proven-high-first-tier` ("piano arpeggios (first tier T3) likewise"); Q2.
- **Problem:**
  - `area` is an SM axis. Arpeggios are not an axis: they sit in piano `technique` (SM §2.1), whose first tier comes
    from scales and is far below T3. A Technique sub-area is handled by `into` (§4.4).
  - Piano `improv` includes `k-impro-1` at T0 (SM:699, SM:973). By the definition ("over all styles and setups"),
    `areaFirstTier('keys', 'improv')` is 0, not 5. The H2 "line-jazz" area with first tier T5 is an H2 area, not this
    axis.
  - The fixture's arpeggios case cannot be written, and the jazz-lines case passes only because no jazz-lines step sits
    at T0.
- **Fix:**
  - replace the examples with values the definition gives (for example, list the computed `areaFirstTier` per course
    and axis in the fixture);
  - move the arpeggios case to `lt-technique-sub-areas` (`into`);
  - if H2 §1.7a gating needs the T5 line-jazz threshold, state how an H2 area maps onto the `improv` axis.

### m3. `ax:all:starts` grows without bound

- **Where:** SPEC-LEVEL-TEST §5.2 (merge, compaction), A-LT-SM-1, §6.3 size guard (named only for ticked and marks
  rows).
- **Problem:**
  - Every test appends one op per measured or raised family, about 50 bytes each.
  - Only a `set` compacts. A learner who keeps re-testing by hand (allowed, §5.3) adds roughly 1–2 KB per test to one
    unsharded row.
  - At 24 KB the push is refused for good (A-LT-SM-1), and the starts stop syncing.
- **Fix:**
  - add a safe compaction: drop a `max` op when the same family has a `max` op with a later `at` and `next` ≥ its
    `next`. Any fold of the remaining ops gives the same value, whatever `set` ops arrive later. So each family keeps
    at most one `set` plus a strictly falling run of `max` ops;
  - cover the row in `lt-ticked-rows-size` (100 tests × every family stays under 24 KB).

### m4. "Use the test's" writes `set` even when the test is not lower

- **Where:** SPEC-LEVEL-TEST §5.2 `startOps` (`lower` → `set`, whatever `v` is).
- **Problem:**
  - A family measured only in an area the learner set to "Use the test's" gets a `set` op even when `v ≥ cur[f]` (its
    own result was not lower).
  - That `set` erases any older-`at` raise from another device that this device had not yet seen. A `max` op would
    keep it.
- **Fix:** `if (lower && v < (cur[f] ?? 1)) set; else if (measured.has(f) || v > cur) max`.

### m5. App.tsx:2017: the precedence of `placed` and the resume of another mode

- **Where:** SPEC-LEVEL-TEST §6.2 (the carrier bullets); App.tsx:2017, :1359.
- **Problem:**
  - **Precedence.** HEAD computes `how` as `practice → step`, then `x.probe → probe`, then `quick`. The spec adds
    "`x.state === 'placed'` opens … `pquick`" without saying where. A placed step that is also a first-week probe
    would open `probe`, and the learner's "Quick check" tap could never confirm it.
  - **Resume.** `openGenerated` resumes any saved session under the same slot key (`loadSession('pathstep:<id>')`,
    App.tsx:1359), and the spec makes the resumed session keep its id and mode.
    - A learner who left a 6-question `step` session and then taps "Quick check" on the now-placed step gets the old
      `step` session back, and no `pquick` row.
- **Fix:**
  - order: `practice → step`, `placed → pquick`, `probe`, `quick`, else `step`;
  - a saved step session is resumed only when its `stepOf(sessionId).mode` equals the mode being opened, otherwise it
    is dropped (or give `pquick` its own slot key `pathstep:<id>:pquick`).

### m6. Carrier wording: scope, the `placedBy` condition, TV claims, arithmetic

- **Where:** SPEC-LEVEL-TEST §6.2, §14 A-LT-TV-3; SPEC-PLACEMENT §9.5 step 2.
- **Problem:**
  - **Scope.** "A session opened for a path step writes … `step-<mode>-<stepId>-<ts36>`" (and TV:1377's `tech:<level>`
    example) can be read as covering tech-step runs. Those must keep `tech-<course>-<ts>`: `techOf` and `rowCourse`
    read the course from it (TV:1043).
  - **The `placedBy` condition.** LT order 3 says "some `pquick` session of this step". PL step 2 adds "a step in
    `placedBy` with any `pquick` row".
  - **TV claims.** A-LT-TV-3 (and TV §4.2.0) says "`resultKind` reads the lesson id first", but TV's kind table
    matches session `log-*` (`self`) and `tech-*` (`technique`) by session id. The conclusion for `step-*` still holds,
    since no session rule matches it before `ear`. The prefix list names `improv-`, while TV's new id is
    `improv:<course>:…`.
  - **Arithmetic.** "≤ 40 characters (61 at most)": 5 + 6 + 1 + 40 + 1 + 9 = 62.
- **Fix:**
  - limit the carrier to `stepSession` lessons (topic steps, App.tsx:2017–2019);
  - pick one wording for the `placedBy` condition (`everTicked` covers the case anyway);
  - reword the `resultKind` sentence as "no session-prefix rule of the kind table matches `step-`";
  - correct the prefix list and the sum.

### m7. The relay adds to PM §10.1 but does not replace v2.4's `drillStart` merger text

- **Where:** RELAY §10.1 step 1 ("add: …"); PM:1862 ("`drillStartAt` and `drillStartPending` start empty, and
  `mergeCloudSettings` gains field mergers for `drillStart` / `drillStartAt` (last writer wins, pending outcomes
  replayed)").
- **Problem:** PM keeps the v2.4 settings-blob design beside the new `ax:all:starts` line. This is the same pattern as
  round 5 m9.
- **Fix:** "replace PM:1862's `drillStartAt` … `drillStart` / `drillStartAt` clause with: `settings.drillStart`
  becomes the `ax:all:starts` base …; `mergeCloudSettings` gains only the `courseStart.*.retestOfferAt` max merger".

### m8. SPEC-PLACEMENT §9.3 still has the old `low` wording and omits `asked`

- **Where:** SPEC-PLACEMENT §9.3 table, "The row" ("its set items carry `low` (the highest passed rung's difficulty,
  §3.4)").
- **Problem:** §9.5 and §8 item 1 say `low` is the search's clamped `lo` rung (round 5 m13), and set items also carry
  `asked`.
- **Fix:** "its set items carry `low` (the search's `lo` rung, §9.5) and `asked`".

---

## Missing guard tests (new)

- `lt-starts-migration`: a grep guard for `Settings.drillStart` reads; `matrixTierOf` / `todayDrills` follow a
  confirmed lower start; "no start yet" on an empty row (M1)
- `pl-ear-placed-then-practised`: rhythm-echo and sung-sequence `pquick` 3 of 3 → `'tested'` (M2)
- `lt-skipped-section-not-tested`: a clean low step, then skip, does not lower a higher prior (m1)
- `lt-ticked-rows-size` (or a new fixture): `ax:all:starts` after 100 tests stays under 24 KB; compaction never changes
  `startsOf` (m3)
- `lt-drillstart-sync-max`: "Use the test's" with a result that is not lower writes `max`, and keeps an unseen
  older raise (m4)
- `lt-step-session-id`: a placed probe step opens `pquick`; a saved `step` session is not resumed by a Quick check
  (m5)

## Checked and consistent (no finding)

- **`startsOf`:**
  - the comparator is total and deterministic (at, then `max` before `set`, then `next`);
  - folding gives the three traces (5, 9, 6);
  - the merge (max `base`, union of ops) is order-free and idempotent;
  - compaction of ops older than the newest `set` never changes the value, and a later `base` raise from a
    late-migrating device is overridden by any `set`.
- **The drill-item carrier:**
  - `toneturn_drill_items` allows `item_id` up to 200 characters and 32 KB states;
  - the 20261212 guard refuses a write built on an unseen row, and drillSync re-pulls and re-pushes it;
  - the rows are epoch-scoped, so a fresh start drops `ax:all:starts` together with the rest of progress
    (freshStart.ts does not keep `drillStart` either).
- **Session id:**
  - 47 characters at most on HEAD, inside the CHECK;
  - item ids `${sessionId}:${q.id}` grow but have no server check (20261106 checks only the array length);
  - no client parser splits item or session ids on `:` (grep);
  - `xpc-` companion rows are written only by `xpCounted` writers (tech, repertoire, `endRun`), never by topic
    lessons, so `xpc-step-…` never occurs;
  - `resultArea` and TV's kind table give `ear` for lesson `topic`;
  - "Again" on a path step opens a new id (`openPathStep(…, 'practice')`, App.tsx:3388–3392).
- **The `pquick` branch:**
  - `items[].correct` is the first attempt (progress.ts:804);
  - `quickPassed` is `'rebuilt'`, so the 100-row trim cannot hide a pass;
  - the session-end handler writes the tick from the row it just wrote.
- **Ear marks:** `PlacementResult.asked` exists (placement.ts:592), and `low` = `rungDifficulty(lo)`
  (placement.ts:402). Adding only with 1 answer and replacing from ≥ 2 matches `placedTier`'s ≥ 2-answer rule.
- **The ticked carrier:**
  - the FNV-1a vectors are correct;
  - the modulus is in the key, and readers union every modulus;
  - about 2,500 catalogue entries at about 35 bytes, over 8 shards, is about 11 KB per shard, inside 24 KB.
- **SOCIAL:586** excludes `test` rows from practised days through `toneturn_result_kind`, and a `step-*` topic row
  stays `ear`.
