# Review round 8: SPEC-LEVEL-TEST v2.7 and SPEC-PLACEMENT v3.8 (2026-11-30)

Independent reviewer. Read: docs/SPEC-LEVEL-TEST.md (v2.7), docs/SPEC-PLACEMENT.md (v3.8),
docs/RELAY-LEVEL-TEST-TO-PM.md and the round 1–7 reviews.

Checked against:
- SPEC-TEACHER-VIEW v32.1 (committed in `6e67afa6`): §4.2.0 (TV:1398, :1415–1418), §4.2.2 teacher start (TV:1473–1479),
  `PROGRESS_FIELD_CLASS` (TV:1312), the relay row (TV:1775);
- SPEC-PROGRESS-MODEL (PM:149, :969, :1025–1055, :1887);
- SPEC-SKILL-MAP §4.8 (SM:553–566), SM:899–904 (Technique sub-areas), SM:964;
- SPEC-HOLISTIC-2 §1.7a (H2:364);
- SPEC-BADGES v13.4, SPEC-DAILY-ALLOCATION v16.1, SPEC-SOCIAL v2.3 (grep for `ax:all:starts`, `drillStart`, `pquick`,
  `quickPassed`, `everTicked`, `placedBy`: no conflicting text);
- the code on HEAD (`redesign-v2`):
  - App.tsx:1351–1369 (`openGenerated`), :1407–1410, :1949–2023 (`openPathStep`), :2886–2899, :3382–3395, :3795–3801;
  - path.ts:985, :1077–1127, :1210, :1605, :1673, :1710, :1788–1800, :2004–2007;
  - topicKit.ts:92–97; voiceFit.ts:52–80; Lesson.tsx:146–175, :226; progress.ts:379–382, :789–872; rating.ts:160–169;
  - coach.ts (drills) :262–285; Drills.tsx:88–96; levelTest.ts:751–767; plan.ts:22–23; voiceFamilies.ts:569, :587;
  - every `drillStart` token in src (grep).

**Scripts.** One throwaway vitest file (tests/zz-throwaway-r8.test.ts) computed the starts-row worst case from the
real catalogue and the step-id statistics; it has been deleted. Results:

| Instrument | Families | Max levels in a family | Worst case, all shards | Largest shard (of 4) |
|---|---|---|---|---|
| piano | 54 | **48** | 14.7 KB | 4.6 KB |
| guitar | 44 | 21 | 8.2 KB | 2.5 KB |
| bass | 50 | 24 | 9.3 KB | 3.1 KB |
| drums | 29 | 12 | 4.8 KB | 1.9 KB |
| voice | 28 | 14 refs | — | 1.5 KB |

Worst case = every family a strictly falling run of `max` ops from its top level number to 1, plus one `set`, in the
tuple encoding (`[48,0,"t5k2m1"],`), plus the family key and base. No family belongs to two instruments. The step
catalogue has 3 079 ids; none holds `.`, all match `[a-z0-9:-]`, the longest is `rep:keys:minor-two-five-keys` (28) and
the longest topic id is 26. `fnv1a32` test vectors confirmed (32979579 → shard 3, 2493213092 → shard 4).

## Verdict: NOT CLEAN

There are no blockers. There is 1 major and 13 minor findings.

Every round-7 finding is fixed in the text. The major is older than v2.7; earlier rounds missed it:
- **`everTicked` is one set keyed by step id across courses, but some step ids are scoped to a unit, not to a
  course.** Checkpoints are `check:u<n>` in every course's path, and HEAD keeps path facts per course
  (`pathFactsBy`). A checkpoint passed in one course's unit 3 would show "✓ kept" on unit 3's checkpoint of every other
  course.

---

## Round-7 findings: status

| R7 | Status | Note |
|---|---|---|
| M1 | Fixed | LT §6.2, A-LT-TV-3, PL §9.5 step 2, the relay and the fixtures all use TV v32.1's `step-<mode>-<stepEnc>-<ts36>` with `.` for `:`, the same regex and the same scope. The false "no parser splits on `:`" claim is gone. `lt-step-session-id` now has the two-session `subEvidence` case. New gaps: m1 (practice-step ids hold `~`) and m6 (the check-step open site). |
| M2 | Fixed | `quickCheckLesson` (fit, top up, the 2-question fallback, `null`); `quickPassed` counts `total` ≥ 2; fixture `lt-quick-check-fitted`. New gaps: m2, m3, m4. |
| m1 | Fixed | The signatures keep `courseStart`; Drills.tsx:505 is listed under `priorTier`; `starts` / `hasStarts` props; a text guard. The guard's wording hits comments (m8). |
| m2 | Fixed | `!testsDone[course]` gates the probe. Two gaps remain (m9). |
| m3 | Fixed | Both parsers strip `:pquick`; there is one resume rule. The mode check for the shared key is not placed (m7). |
| m4 | Fixed | Per-instrument shards, tuple ops, a computed fixture. The premise "≤ 40 levels each" is wrong: piano has a 48-level family. The real worst case is far below the limit (m10). |
| m5 | Fixed | §4.5: `test`, `n1l` and `gone` all beat a teacher start; "Replaced by a test" is relayed. |
| m6 | Fixed in the mechanism | `subAreaFirstTier` is computed and pinned. The prose claim "none on today's catalogue" contradicts H2 (m11). |
| m7 | Fixed | PL §9.5 step 2 now reads as a sentence; `teacher` is in `pl-ear-retest-offer`. One leftover "3 question items" (m12). |
| m8 | Fixed | LT §14 has a "To TV" list. It misses the starts carrier (m13). |

---

## Major

### M1. `everTicked` across courses collides on unit-scoped step ids (`check:u<n>`, practice steps)

- **Severity:** major. A learner who passes the Ear checkpoint of unit 3 opens the keys path and sees keys unit 3's
  checkpoint already ✓. The step is skipped as done and kept as done by frozen-unit rebuilds, though the learner never
  played it.
- **Where:**
  - SPEC-LEVEL-TEST §6.3 ("One set, keyed by step id across courses"; "A step enters it when it … closes");
  - §6.2 order 2;
  - §12 step 3 (the seeding);
  - SPEC-PLACEMENT §9.5 step 1;
  - path.ts:1673 (`unitId = \`u${n}\``), :1710 (`check:${unitId}`), :1605 (`${base.id}~u${n}p${k}`);
  - progress.ts:379–382 (`pathFactsBy`: "the other courses wait in pathFactsBy … and swap in on a switch").

**Problem.**
- Every course's path numbers its units `u1, u2, …`. Its checkpoint ids are `check:u1, check:u2, …` (path.ts:1710),
  and its practice steps are `topic:<t>:<l>~u<n>p<k>` (path.ts:1605). So the same id appears in several courses' paths,
  usually for different content.
- On HEAD this is safe, because step facts (`pathFacts`) are per course and swapped on a course switch.
- LT §6.3 makes the ✓ set global: "one set, keyed by step id across courses", with no per-course scope.
- A checkpoint enters it once it "closes". PM:1025 says a checkpoint closes through the unit's promotion round (Ear)
  or a passing checkpoint take (instrument).
- Order 2 then shows that id as "✓ kept" in every path that holds it. `checkStep` returns `'tested'` for a step in
  `everTicked`. The frozen-unit rebuilds (§6.3, "a step that is closed or in `everTicked` counts as done") never
  re-offer it.
- For practice steps the collision is rarer: the same topic level has to be practised in the same unit number of two
  courses. The ✓ is still unearned in that path.
- The cross-course set was meant for topic steps reached as bridges (`withBridges`). For those, sharing the ✓ is
  right, because the id names the same content everywhere.

**Fix.**
- Key `everTicked` and the marks by **course-qualified** id for unit-scoped steps. For example, write `<course>/<stepId>`
  for ids matching `^(check|review):` or containing `~`. Keep plain step ids for catalogue steps (topic, `tech:`,
  `vocal:`, `lesson:`, `rep:`), so a bridge still shares its ✓.
- Or keep unit-scoped ids out of `everTicked` altogether. A checkpoint's ✓ then lives in the course's own
  `pathFacts`, as today.
- State the rule in LT §6.3 and SM §4.8 (A-LT-SM-1).
- Add to `lt-ever-ticked-shared-step`: Ear `check:u3` passed → keys `check:u3` is not ✓; a bridge topic step still is.

---

## Minor

### m1. Practice-step ids contain `~`, which TV's `stepOf` regex rejects

- **Where:** SPEC-LEVEL-TEST §6.2 (the carrier and `stepOf`), A-LT-TV-3; SPEC-PLACEMENT §9.5; fixtures
  `lt-step-session-id`, `pl-ear-own-answer-carrier`; path.ts:1605, :1786–1789.
- **Problem:**
  - A consolidation step has the id `topic:<t>:<l>~u<n>p<k>` (for example `topic:intervals:2~u5p1`). It is a topic
    step opened through `openGenerated` with `pathstep:<id>` (App.tsx:2019), so it is in the carrier's scope.
  - Its session id `step-step-topic.intervals.2~u5p1-<ts36>` does not match
    `^step-(step|probe|quick|pquick)-([a-z0-9.-]+)-([0-9a-z]{6,10})$`, so `stepOf` returns nothing for it.
  - `sessionOf` is unaffected (no colon). Practice steps are not in the catalogue, so `earPlaced` never marks them,
    and they never need `ownAnswered` or `quickPassed`. No learner is affected today.
  - But `lt-step-session-id` asserts the round trip for "every step id of every path", which fails on these ids. The
    spec also never says whether a practice step of a placed base step is placed.
  - The guard claim "the longest step id on HEAD is 26 characters" also ignores them. Catalogue ids reach 28
    (`rep:keys:minor-two-five-keys`, not opened through `openGenerated`); practice ids reach about 33. Both are still
    under the 40-character guard.
- **Fix:**
  - Relay to TV: widen the class to `[a-z0-9.~-]` (with `tv-step-id-no-dot`, `~` cannot collide with the encoding), or
    encode `~` too;
  - state that practice steps are never in `placedBy` (only catalogue ids are);
  - add `topic:intervals:2~u5p1` to the parity samples;
  - say "longest catalogue topic id 26, practice ids ≤ 40 by the guard".

### m2. The App.tsx:2017 order bullet still opens `stepSession(step, seed, 'quick')`, and the `null` case has no branch

- **Where:** SPEC-LEVEL-TEST §6.2, "App.tsx:2017's mode order" and "The quick check is built fitted"; SPEC-PLACEMENT
  §9.5 step 3 ("App.tsx:2017 opens it as `pquick`"); relay §5.1 placed bullet.
- **Problem:**
  - The order bullet says `x.state === 'placed'` → `pquick` with `stepSession(step, seed, 'quick')`, the unfitted
    builder that round-7 M2 replaced. The next bullet says `quickCheckLesson`.
  - When `quickCheckLesson` returns `null`, the order does not say what opens. It could be `step`, or `probe` for a
    first-week probe step.
- **Fix:** write the order as `practice → step`; else `placed` and `quickCheckLesson(…) !== null` → `pquick` (that
  lesson); else `probe` → `probe`; else `quick` → `quick`; else `step`. Make PL §9.5 step 3 and the relay's placed
  bullet say "Quick check, or Practise when none can be built".

### m3. The "Quick check" / "Practise" label cannot be known at render; the top-ups are seeded per tap

- **Where:** SPEC-LEVEL-TEST §6.2 (`quickCheckLesson`, "no quick check is offered and the step's action is its step
  session"); App.tsx:1956 (the seed is random per tap).
- **Problem:**
  - Whether ≥ 2 questions fit depends on the drawn seeds (seed … seed + 8), and the seed is made at the tap.
  - The path renders the action before any seed exists. A borderline topic can show "Quick check" and open a practice
    session, or show "Practise" while a check could have been built.
  - Bad luck can also give a 2-question check in a topic where 3 usually fit.
- **Fix:** derive the seed for the check deterministically (for example `fnv1a32(step.id + day)`), so render and tap
  build the same lesson. Or decide "offered" from the topic at its level alone: "the topic can emit a fitting sung
  question" by enumeration, cached per range.

### m4. The top-ups reuse question ids, so one row holds duplicate item and event ids

- **Where:** SPEC-LEVEL-TEST §6.2 (`quickCheckLesson`: "`topicLesson` of the same topic and level with seeds seed + 1 …
  seed + 8"); topicKit.ts:95; progress.ts:801, :872; rating.ts:160–169; Recap.tsx:297.
- **Problem:**
  - `topicLesson` numbers its questions `${topic}-1 … ${topic}-n` whatever the seed. A top-up question therefore often
    has the id of a kept question (`sight-1` from seed and from seed + 1).
  - Item ids are `` `${sessionId}:${q.id}` ``, so the row holds two items with one id, and `applyResult` makes two
    rating events with one id.
  - `foldRatings` drops the second as a duplicate, so one answer's evidence is lost. The recap lists rows by `key={q.id}`.
  - The `pquick` count is unaffected.
  - The spec also leaves the top-up's `n` unstated (`topicLesson` defaults to 6).
- **Fix:** `quickCheckLesson` renumbers the final questions `${topic}-1 … -n` (ids unique in the lesson), and names its
  draw size (for example `n` = 3 per top-up). Add "question ids unique" to `lt-quick-check-fitted`.

### m5. "then `fitLessonToRange`" keeps all the questions when none fits

- **Where:** SPEC-LEVEL-TEST §6.2 (`quickCheckLesson`); voiceFit.ts:76–80.
- **Problem:** `fitLessonToRange` returns the **original** questions when none fits
  (`questions.length ? questions : def.questions`). Built literally on it, `quickCheckLesson` can see 3 "fitting"
  questions that no octave shift fits. It then offers an unsingable check instead of `null`, and Lesson.tsx:160's own
  fit keeps them too.
- **Fix:** build with `fitQuestions` (voiceFit.ts:71) and count the questions it returns. State that "fitting" means
  `fitQuestion(q, range) !== null`.

### m6. The scope names check steps, but the check-step open is not told to pass the id

- **Where:** SPEC-LEVEL-TEST §6.2 ("topic, `lesson:` and check steps" … "the path-step open (App.tsx:2017–2019)
  passes …"), A-LT-TV-3; App.tsx:1969.
- **Problem:**
  - The checkpoint opens through `openGenerated` at App.tsx:1969, not at :2017–2019. Only :2017–2019 is told to pass
    `extra.sessionId`.
  - A builder following the bullet leaves checkpoints on Lesson's own id, while the scope sentence says they carry
    `step-`.
  - It is inert for placement. But `tv-step-session-parity` and TV's row-kind tables enumerate `step-` rows, so the two
    sites should agree.
- **Fix:** name App.tsx:1969 beside :2017–2019 (`step-step-check.u<n>-<ts36>`), or narrow LT's and TV's scope to topic
  steps.

### m7. The mode check for the shared `pathstep:<id>` slot is not placed

- **Where:** SPEC-LEVEL-TEST §6.2 ("Every other open resumes only a save of its own mode"); App.tsx:1358–1359.
- **Problem:**
  - `step`, `probe` and `quick` share the slot key `pathstep:<id>`.
  - `openGenerated` resumes whatever `loadSession(key)` returns, with no mode test. So today a saved 4-question probe
    resumes on a later `step` tap.
  - The new rule needs a check that `openGenerated` does not have. The spec does not say where it goes, or what
    happens to the other mode's save (overwritten or kept).
- **Fix:** "`openGenerated` with `extra.sessionId` resumes a save only when `stepOf(saved.sessionId).mode` equals the
  mode being opened; otherwise the save is dropped and the new session takes the slot."

### m8. The text guard as worded fails on HEAD's comments and on `drillStartFamilies`

- **Where:** SPEC-LEVEL-TEST §5.2 ("fails on any `drillStart` token in src outside the §12 migration, the type
  declaration … and `drillStartOf`"), `lt-starts-migration`; §5.2's `drillStartAt[f]`.
- **Problem:**
  - Comments hold the token: coach.ts:241, ladderFacts.ts:178, voiceFamilies.ts:586 and voiceLevelTest.ts:150.
    Round 7 listed them as comments.
  - `levelTested`'s parameter `drillStartFamilies` (courseStart.ts:208, :211) holds it as a substring.
  - Any helper named `drillStartAt`, which §5.2 names, would trip it too.
- **Fix:** match `\bdrillStart\b` (or `\.drillStart\b`) outside comments, and exempt `drillStartOf` / `drillStartAt` by
  name.

### m9. The coach-probe rule needs `testsDone` inside Drills, and self-reporters start above level 1

- **Where:** SPEC-LEVEL-TEST §2 rule 4 ("it begins at its first level"), §5.2 "The coach's probe after a test";
  Drills.tsx:90–96; coach.ts:269–270, :284.
- **Problem:**
  - `coachBackground` lives in Drills. The spec gives Drills `starts` and `hasStarts` props, but not `testsDone`, so
    `!testsDone[course]` cannot be read there as written.
  - For a family the test did not place, `bg.from` is now `undefined` (HEAD saved 1). Then
    `from = bg.from ?? (skilled ? firstTogether(fam) : 1)`. A learner who reported "a bit" or "well" starts that family
    at `firstTogether`, not at level 1 as rule 4 says.
- **Fix:**
  - pass `tested: boolean` (or `noProbe`) with the other props, and set `bg.noProbe` from it;
  - either write "(it begins at its first level, or at the coach's self-report start)" in rule 4, or have
    `coachBackground` return `from: 1` for an unplaced family when `testsDone[course]`.
  - Add the case to `lt-retest-untested-family-kept`.

### m10. The starts-row size premise is wrong, though the real worst case is far below the limit

- **Where:** SPEC-LEVEL-TEST §5.2, the size comment ("piano's 54 families at ≤ 40 levels each", "ops ≤ levels(f) + 1");
  levelTest.ts:765.
- **Problem:**
  - A piano family has 48 levels (table above).
  - Starts are capped at the family's **top level number**, which exceeds the level count in 7 families with hidden
    levels. So the bound is `topLevel(f)` `max` ops plus one `set`, not `levels(f) + 1`.
  - Computed this way, the real worst case is 4.6 KB for the largest shard of any instrument. The 20 KB CI bar is
    safe, and the spec's 36.5 KB / 9 KB figures are an over-estimate built on a false premise.
  - Also, `inst ∈ keys | …` names the course, but the family's instrument in code is `'piano'` (plan.ts:22). Say which
    string goes in the key.
- **Fix:** "ops ≤ topLevel(f) + 1; on today's catalogue the largest shard is about 4.6 KB (piano), computed by
  `lt-starts-rows-size`"; "`inst` = the course id (`keys` for piano)".

### m11. "No Technique sub-area above the axis's first tier" contradicts H2 §1.7a

- **Where:** SPEC-LEVEL-TEST §4.4 (`into`: "while the catalogue has none (SM:964 puts piano arpeggios at T0)"),
  fixtures `lt-technique-sub-areas`, `lt-migrate-placed-tier` ("none on today's catalogue"); H2:364 ("today
  piano/arpeggios, first tier T3, … opens only through placement").
- **Problem:**
  - SM:964's `arpeggios 1:r0` is an `r` proposal. SM says such a proposal "can never pass the gate". H2's harness,
    built on the ladder rungs, reads piano arpeggios' first tier as T3 and names it as gated.
  - So the spec asserts a catalogue fact the two canonical sources disagree on. The parentheticals invite a builder to
    treat `into` as dead code.
  - H2's gate is also relative to the learner's working edge (a gap of 2 or more), not to the axis's first tier. The
    LT criterion is a harmless superset, but it is worded as H2's rule.
- **Fix:** drop "none on today's catalogue" from the prose and both fixtures. Write "`into` is computed for every
  Technique sub-area; `lt-area-first-tier` prints which are above the axis's first tier (H2:364 expects piano
  arpeggios at T3 once the audit lands)". Reword the gating sentence as "a sub-area can be gated (H2 §1.7a) only when
  its first tier is above the axis's".

### m12. PL §9.5 step 2 still says "whose **3 question items**"

- **Where:** SPEC-PLACEMENT §9.5 step 2 (line 438), against the same paragraph's "number exactly the row's `total`, at
  least 2".
- **Fix:** "whose question items are all right at the first try …". Also update the relay header: "rounds 1–7
  (docs/REVIEW-LEVEL-TEST-round1.md … -round6.md)" should end "-round7.md".

### m13. The "To TV" list misses the starts carrier

- **Where:** SPEC-LEVEL-TEST §14 "To TV"; TV:1312 (`PROGRESS_FIELD_CLASS`: "…the start outcomes … `ax:all:starts`").
- **Problem:** TV v32.1 still names `ax:all:starts` and still says `quickPassed` needs "3 items". Item 2 covers the
  latter. Nothing relays the move to `ax:<inst>:starts:4:<k>`.
- **Fix:** add item 6: "TV §4.2 / TV:1312: the start outcomes are read from `ax:<inst>:starts:4:<k>` (union of every
  `ax:*:starts:*`), not `ax:all:starts`". Add M1's course-qualified ✓ keys and m1's `~` class once decided.

---

## Missing guard tests (new)

- `lt-ever-ticked-shared-step`: `check:u3` passed in Ear is not ✓ in keys; a bridge topic step still shares its ✓ (M1).
- `lt-step-session-id`: a practice step `topic:…~u5p1` round-trips through `stepOf` (or is excluded by rule), and the
  checkpoint open writes the agreed id (m1, m6).
- `lt-quick-check-fitted`:
  - render and tap agree on "Quick check" / "Practise" (m3);
  - question ids are unique after top-ups (m4);
  - a topic where no question fits returns `null`, not 3 unfitted questions (m5);
  - `null` on a placed probe step opens `step` (m2).
- `lt-step-session-id`: a saved `probe` is not resumed by a `step` tap (m7).
- `lt-retest-untested-family-kept`: a "well" reporter's unplaced family after a test → no probe, and the stated start
  level (m9).

## Checked and consistent (no finding)

- **Carrier adoption:**
  - LT §6.2, A-LT-TV-3, PL §9.5 and the relay match TV:1398 character for character (prefix, modes, `.` encoding,
    regex, decode, scope);
  - `sessionOf` (path.ts:985) keeps a colon-free id whole, so two `step` sessions count as 2;
  - no catalogue step id holds `.` (script);
  - `step-` collides with no TV prefix.
- **Length:** 5 + 6 + 1 + 40 + 1 + 9 ≤ 64. `Date.now().toString(36)` is 8 characters, so 9 is conservative.
- **`quickPassed`:**
  - `total` = `s.records.length` (progress.ts:847), so "question items = `total`" means every question answered;
  - skipped questions write no item (progress.ts:796);
  - `:mem` / `:timing` items are excluded;
  - first-try = `attempts[0].correct` (progress.ts:804).
- **Slot keys:**
  - only App.tsx:3388–3392 and :3796–3797 parse `pathstep:` (grep);
  - no step id ends in `:pquick`, so stripping the suffix is safe;
  - `continueSession` resumes a `pathstep:<id>:pquick` save through `openGenerated` with its key.
- **Starts shards:**
  - no family belongs to two instruments (`families(inst)`), so "the family's instrument" is unique;
  - the FNV vectors are right;
  - compaction (rules 1–2) never changes `startsOf`;
  - base-36 seconds sort correctly as equal-length strings while they stay 6 characters, which lasts until
    36^6 s ≈ December 2038. A pad-to-7 note would make that explicit.
- **Teacher start:**
  - `CLASS` gives `test` = `gone` (3) > `n1l` (2) > priors (1), so a teacher start after any of the three loses every
    merge;
  - TV's `status` (`applied` iff `src = 'teacher'` and `at` equal, TV:1475) shows "replaced" in exactly those cases;
  - `retestDue` never offers on a `teacher` record.
- **`subAreaFirstTier`:** it is declared beside `areaFirstTier`, computed the same way and pinned in
  `lt-area-first-tier`. `intoAfter`'s removal still needs ≥ 2 measured steps of the sub-area. (Only the prose claim is
  m11.)
- **Sibling specs:** BADGES v13.4, DA v16.1 and SOCIAL v2.3 hold no `ax:all:starts`, `pquick`, `quickPassed`,
  `everTicked` or `placedBy` text. PM (PM:149, :969, :1887) already carries the v2.7 relay (`ax:<inst>:starts:4:<k>`,
  the `.` carrier).
