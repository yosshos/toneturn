# Review round 9: SPEC-LEVEL-TEST v2.8 and SPEC-PLACEMENT v3.9 (2026-11-30)

Independent reviewer. Read: docs/SPEC-LEVEL-TEST.md (v2.8), docs/SPEC-PLACEMENT.md (v3.9),
docs/RELAY-LEVEL-TEST-TO-PM.md, the round-8 review, and the v2.7 → v2.8 diff (`2d4ba0fa`).

Checked against:
- SPEC-TEACHER-VIEW (now v32.3; §4.2.0 unchanged from v32.2): TV:1424 (`step-` row), TV:1443–1446, TV:94, TV:1175;
- SPEC-PROGRESS-MODEL (PM:161, :981, :1038, :1899);
- SPEC-SKILL-MAP §4.8 (SM:558–560);
- SPEC-BADGES, SPEC-DAILY-ALLOCATION, SPEC-SOCIAL v2.4 (grep: no conflicting `tickKey`, `pquick`, starts or ✓ text);
- the code on HEAD (`redesign-v2`):
  - engine/path.ts:363, :388, :862, :876, :884, :912, :1077–1090, :1248–1249, :1605, :1673–1710, :1786–1815,
    :1894–1915, :2004–2006;
  - engine/topicKit.ts:86–97; engine/voiceFit.ts:52–80;
  - engine/drills/coach.ts:259–285; engine/drills/keyCoach.ts:585–612; ui/Drills.tsx:88–96, :502, :635;
  - ui/App.tsx:1969, :2019, :3388, :3796; ui/Path.tsx:188–195; every `drillStart` token in src.

**Scripts.** Two throwaway vitest files (tests/zz-throwaway-r9.test.ts, tests/zz-throwaway-r9b.test.ts) walked
40 units of every course (`walkPath`, steady and placed models) and scanned the catalogue. Both have been deleted.
Results:
- Step-id prefixes found on real paths: `lesson`, `topic`, `topic…~`, `game`, `check`, `rep`, `bonus`, `tech`,
  `licks`, `transcribe`, `vocal` (plus `review:` and `moment:` from the code).
- **`game:u<n>:<game>` ids recur across courses** at the same unit number: keys/guitar `game:u16:playback`,
  `game:u11:elevator`, `game:u17:elevator`, …; keys/bass `game:u2:playback`, `game:u18:playback`; guitar/bass
  `game:u10:rush-fretboard`, `game:u6:tuneup`, `game:u27:rootsear`, … (13 shared ids for guitar/bass alone).
- No ladder family belongs to more than one instrument. The ladder instruments are exactly `piano`, `guitar`, `bass`,
  `drums` and `voice`, so `ax:<inst>:starts` keys are unambiguous.

## Verdict: NOT CLEAN

There are no blockers. There is 1 major and 7 minor findings.

Every round-8 finding is fixed in the text, and m6 is decided (checkpoints keep Lesson's own id). The major is a gap in
the round-8 M1 fix:
- **`isUnitScoped` misses the unit game step `game:u<n>:<game>`.** It is unit-scoped exactly like `check:u<n>`, and the
  walk shows the same id in two courses' paths.

---

## Round-8 findings: status

| R8 | Status | Note |
|---|---|---|
| M1 | Fixed for `check:`, `review:` and `~` | `tickKey` / `isUnitScoped` (§6.3), the marks carrier (§6.1), PL §9.5 step 1, the relay and `lt-ever-ticked-shared-step` all agree. Catalogue ids are truly shared: one catalogue (`stepCatalogue`), `otherDone` admits only catalogue ids (path.ts:1249), and no ladder family spans two instruments. **Gap: `game:u<n>:` (M1 below).** |
| m1 | Fixed | The class is `[a-z0-9.~-]`, matching TV:1424 character for character; practice steps are never in `placedBy`; the practice sample is in the parity list and in `lt-step-session-id`; the length text is corrected. |
| m2 | Fixed | The order bullet uses `quickCheckLesson(…) !== null`; `null` falls through to `probe` / `quick` / `step`; PL §9.5 step 3 says "or Practise". |
| m3 | Fixed | A deterministic seed `fnv1a32(step.id + '|' + localDay)`. `topicLesson` is a pure function of its seed (topicKit.ts:92–96, `rng(seed)`; no `Math.random` in the topic generators). The day rollover is m2 below. |
| m4 | Fixed | Renumbering `${topic}-1 … -n`; top-ups of 3; "question ids unique" in the fixture. |
| m5 | Fixed | `fitQuestion(q, range) !== null`; a non-sung question returns itself (voiceFit.ts:53–54), so "always fits" is true. A missing range is m3 below. |
| m6 | Decided | Checkpoints keep Lesson's own id, per TV v32.2's scope (TV:1424). LT §6.2 and the fixture say so. |
| m7 | Fixed | One save key per mode. The legacy rule's wording around the checkpoint key is m4 below. |
| m8 | Fixed | Comments stripped, `\bdrillStart\b`. The remaining tokens on HEAD (App.tsx:2544, :3808, :3883, :4139, :4735; Drills.tsx:94, :476, :502, :703, :811, :1114, :1186, :1246; Path.tsx:204, :214; CoachTilt.tsx:34; todayTech.ts:43–247; Vocal.tsx:450) are all real reads or writes that §5.2 must migrate anyway, so the guard catches exactly the right set. |
| m9 | Fixed in the mechanism | `tested` is passed; `from: 1` makes `coachStart` start at level 1 (coach.ts:269–270: `from = bg.from ?? …`, so an explicit 1 wins over `firstTogether`), and `noProbe` stops the probe (:284). Staged families (`ksStart`, keyCoach.ts:585) ignore `from` anyway. Which course's `testsDone` is m5 below. |
| m10 | Fixed | The bound uses the top level number; the measured figures are copied; `inst` = `piano | guitar | bass | drums | voice` (verified above). |
| m11 | Fixed | "Piano arpeggios start at T3 and are gated" (H2:364); both fixtures updated. |
| m12 | Fixed | PL §9.5 step 2 says "question items"; the relay header ends at round 8. |
| m13 | Fixed | "To TV" items 6–7. TV v32.3 already reads `ax:<inst>:starts:4:<k>` (TV:94, :1175), so item 6 is done on TV's side (m7 below). |

---

## Major

### M1. `game:u<n>:<game>` is unit-scoped but `isUnitScoped` keeps it course-free

- **Severity:** major. A learner who plays the unit-16 Playback round in keys opens the guitar path and sees guitar
  unit 16's Playback round already ✓. Frozen-unit rebuilds then keep it as done and never re-offer it, though the
  learner never played it on guitar. This is the round-8 M1 defect for one more id form.
- **Where:**
  - SPEC-LEVEL-TEST §6.3, `isUnitScoped` and the sentence "Catalogue step ids (…) stay course-free";
  - SPEC-PLACEMENT §9.5 step 1 ("unit-scoped ids such as `check:u<n>`");
  - relay, "Any ✓ once shown stays" bullet ("unit-scoped ids (`check:`, `review:`, practice ids with `~`)");
  - path.ts:1691 (`virtualStep(\`game:${unitId}:${game}\`, …)`), :1809–1813, :1913–1914 (`ok[n % ok.length]`);
  - path.ts:1086–1090 (a game step that is not `licks` / `transcribe` / bonus falls through to the rating rules, so it
    can return `'tested'`).

**Problem.**
- The unit's game round has the id `game:u<n>:<game>`. Its unit number comes from the same `u${n}` as checkpoints,
  and `gameForArea` picks the game from `n`, so two courses with overlapping game lists produce the same id at the
  same unit number.
- The walk confirms it on today's catalogue: keys and guitar share `game:u16:playback`, `game:u11:elevator`,
  `game:u17:elevator`; keys and bass share `game:u2:playback`; guitar and bass share 13 ids such as
  `game:u10:rush-fretboard` and `game:u6:tuneup`.
- `isUnitScoped` matches only `^(check|review):` and `~`, so `tickKey` leaves `game:u16:playback` course-free.
- A game step enters `everTicked` when it shows a ✓ (rating rules give `'tested'`) or closes (played in its own
  course's `pathFacts`). Order 2 then shows it "✓ kept" in every course whose path holds the same id. The content
  differs too: the step's difficulty is the median of its own unit (path.ts:1812).
- The spec's prose list of catalogue prefixes also omits `game:`, `licks:`, `transcribe:`, `bonus:` and `moment:`, so
  a builder reading the prose cannot tell which side `game:` falls on. (`licks:<course>:`, `transcribe:<course>:`,
  `bonus:<course>:` and `moment:<inst>:` already name their course or instrument, so course-free is right for them.)

**Fix.**
- `isUnitScoped = (id) => /^(check|review):/.test(id) || /^game:u\d+:/.test(id) || id.includes('~')`.
- Better, make the rule structural so a future form cannot slip through: "an id is unit-scoped when it holds a unit id
  `u<n>` as a `:`-separated segment or after `~`" (`/(^|:)u\d+(:|$)|~u\d+p\d+$/`), and pin it with a guard test that
  enumerates every id `buildPath` emits for every course (as the throwaway walk did) and asserts that every id holding
  `u<n>` is unit-scoped.
- List every prefix in the prose: course-free `topic:`, `tech:`, `vocal:`, `lesson:`, `rep:`, `licks:`, `transcribe:`,
  `bonus:`, `moment:`; course-qualified `check:`, `review:`, `game:u<n>:`, `…~u<n>p<k>`.
- Update PL §9.5 step 1 and the relay bullet.
- Add to `lt-ever-ticked-shared-step`: keys `game:u16:playback` closed does not tick guitar `game:u16:playback`.

---

## Minor

### m1. The ✓ writer and readers need the course, and `PathInput.course` is optional

- **Where:** SPEC-LEVEL-TEST §6.3 (`newlyTicked(view, everTicked)`, the readers `stepLadder` / `checkStep`), §12
  step 3; path.ts:224–225 (`course?: CourseId; /** none = the old mixed path */`).
- **Problem:**
  - `newlyTicked(view, everTicked): StepId[]` returns step ids, but the row is keyed by `tickKey(course, id)`. The
    signature has no course, and `checkStep`'s membership test needs `tickKey(inp.course, s.id)` while `inp.course`
    may be undefined.
  - §12 step 3 seeds "every step that shows a ✓ under the new rules at that moment". Path builds only the active
    course (Path.tsx:188–195); the other courses' facts sit in `pathFactsBy`. The spec does not say whether the seed
    builds every course's view. If it builds only the active one, a ✓ in another course can be computed away by a lower
    re-test before that course is opened.
- **Fix:**
  - `newlyTicked(course, view, everTicked): TickKey[]`, and the readers test `everTicked.has(tickKey(course, s.id))`;
    with no course (the old mixed path) treat unit-scoped ids as never ticked.
  - §12 step 3: "for every course in `pathFactsBy` plus the active one, build its view and seed its ticks under
    `tickKey(course, …)`".

### m2. The render-time seed can change between render and tap at midnight

- **Where:** SPEC-LEVEL-TEST §6.2, "Decided at render, with a deterministic seed" ("The tap rebuilds the same lesson
  from the same seed, so the label never lies").
- **Problem:**
  - The seed includes `localDay`. A path rendered at 23:59 and tapped at 00:01 renders with day D and, if the tap
    recomputes, builds with day D + 1.
  - On a borderline topic the label can read "Quick check" while the tap opens a 6-question step session, or read
    "Practise" while the tap opens `pquick`. It is rare and harmless, but it contradicts "never lies", and a fixture
    built on that claim will be flaky around midnight.
- **Fix:** the action carries the seed (or the memoised lesson) it was rendered with, and the tap uses that. Or, if
  the tap's day differs from the render's, re-render first. Add a midnight case to `lt-quick-check-fitted`.

### m3. `quickCheckLesson` with no voice range is not defined

- **Where:** SPEC-LEVEL-TEST §6.2 (`quickCheckLesson(step, seed, settings.voiceRange)`, "fit" = `fitQuestion(q,
  range) !== null`); voiceFit.ts:52 (`fitQuestion(q, range: VoiceRange)` requires a range), :75–76
  (`fitLessonToRange` returns the lesson unchanged when `!range`).
- **Problem:** many learners have no `voiceRange`. Called literally with `undefined`, `fitQuestion` reads the range
  and throws, or a builder guesses whether sung questions count as fitting.
- **Fix:** "with no range set, every question fits (as `fitLessonToRange`, voiceFit.ts:76)", and type the parameter
  `VoiceRange | null | undefined`.

### m4. "A legacy `pathstep:<id>` save resumes only on a `step` open" also describes the checkpoint's own key

- **Where:** SPEC-LEVEL-TEST §6.2, "One save key per mode"; App.tsx:1969 (the checkpoint opens with
  `key: \`pathstep:${step.id}\``, no mode, and keeps it after v2.8).
- **Problem:** a builder who puts the legacy rule inside `openGenerated` ("an unsuffixed `pathstep:` key resumes only
  when the open's mode is `step`") breaks checkpoint resume. The checkpoint is not a `stepSession` open and passes no
  mode.
- **Fix:** "Per-mode keys apply to the `stepSession` open only. The checkpoint keeps `pathstep:check:u<n>` and its own
  resume. A legacy unsuffixed save of a topic step resumes only on that step's `step` open."

### m5. `tested` names `testsDone[course]` without saying which course Drills means

- **Where:** SPEC-LEVEL-TEST §5.2 ("App passes `tested` (= `testsDone[course]`) into Drills"); Drills.tsx:90–93
  (`coachBackground` derives its course from `ds.instrument`: `piano` → `keys`).
- **Problem:** Drills can run while the active course is another course. If App passes `testsDone[activeCourse]`, a
  piano run opened from Ear reads Ear's flag.
- **Fix:** "`tested` = `testsDone[courseOfInstrument(ds.instrument)]`". Or pass `testsDone` and let `coachBackground`
  index it with the course it already computes.

### m6. The relay still says the `pquick` open is "always a fresh session"

- **Where:** RELAY-LEVEL-TEST-TO-PM.md:37 ("App.tsx:2017's order: practice, then placed (`pquick`, always a fresh
  session), then probe, then quick").
- **Problem:** LT §6.2 resumes a saved `pquick` under `pathstep:<id>:pquick`, and opens `pquick` only when
  `quickCheckLesson` is non-null. The relay contradicts both.
- **Fix:** "practice, then placed with a buildable check (`pquick`, resuming its own `:pquick` save), then probe, then
  quick, else step".

### m7. The "To TV" list is partly stale against TV v32.3, and the length arithmetic differs

- **Where:** SPEC-LEVEL-TEST §14 "To TV (relay, open after v32.2)"; TV:94, :1175 (starts shards already adopted),
  TV:1443 (`tv-practice-step-resume`: "LT §6.2's resume rule reads `stepOf(sessionId).mode`"), TV:1444 (`… + 1 + 8 =
  61`) vs LT A-LT-TV-3 (`… + 1 + 9 = 62`).
- **Problem:**
  - Item 6 is already done in TV. TV v32.3 also still describes LT's resume as reading `stepOf(…).mode`, while v2.8
    resumes by per-mode save key. Both work, but the two specs describe different mechanisms.
  - The two specs use 8 and 9 characters for `ts36`. Both bounds pass 64.
- **Fix:** mark item 6 done (TV v32.3). Add item 8: "TV:1443 `tv-practice-step-resume`: the resume is by the per-mode
  save key `pathstep:<id>:<mode>` (LT v2.8 §6.2); the mode in the id agrees with it". Optionally align on 9.

---

## Missing guard tests (new)

- `lt-ever-ticked-shared-step`: keys `game:u16:playback` closed does not tick guitar `game:u16:playback` (M1).
- A new `lt-unit-scoped-ids`: every id `buildPath` emits for every course that holds `u<n>` is `isUnitScoped` (M1).
- `lt-ever-ticked-written-on-result`: the first-start seed covers a non-active course in `pathFactsBy` (m1).
- `lt-quick-check-fitted`: a render at 23:59 and a tap at 00:01 open what the label said (m2); no `voiceRange` → every
  question fits (m3).
- `lt-step-session-id`: a checkpoint save under `pathstep:check:u3` still resumes (m4).
- `lt-retest-untested-family-kept`: a piano run opened while Ear is active reads `testsDone.keys` (m5).

## Checked and consistent (no finding)

- **`tickKey` for the other prefixes:** `licks:<course>:`, `transcribe:<course>:`, `bonus:<course>:`,
  `moment:<inst>:` carry their course or instrument, so course-free keys cannot collide. `rep:` and `lesson:` are
  catalogue content. `topic:` ids name one catalogue entry; shared credit on HEAD (`otherDone`, path.ts:1249) already
  admits only catalogue ids, which matches.
- **Shard hash:** `k` is now over the tick key. The test vectors (catalogue ids, key = id) still hold.
- **Marks:** only `placedBy` steps get marks. They are catalogue ids, so `tickKey` = id there.
- **Renumbering:** `topicLesson` ids are `${topic}-${i+1}` whatever the seed (topicKit.ts:95), so renumbering is
  needed and sufficient. `fitQuestion` keeps `id`. The `:mem` / `:timing` suffixes stay distinct.
- **Determinism:** `stepSession(…, 'quick')` = `topicLesson(topic, level, seed, 3)` (path.ts:2004–2006). `genTopic` is
  seeded, so render and tap agree for one seed.
- **Slot-key parsers:** stripping a trailing `:step | :probe | :quick | :pquick` is safe (no step id ends so), and a
  practice key `pathstep:topic:x:2~u5p1:step` strips correctly.
- **Token guard:** the word boundary spares `drillStartOf`, `drillStartAt` and `drillStartFamilies`, and catches every
  real HEAD read listed under m8 above.
- **`from: 1`:** an explicit 1 bypasses `firstTogether` (coach.ts:270). `skilled` still sets the self-report's other
  effects, which the spec does not restrict.
- **Size bounds and keys:** the instrument strings match the ladder (`piano`, not `keys`). No family spans two
  instruments. The measured per-shard figures are copied faithfully from round 8.
- **Sibling specs:** PM already carries the v2.7 lines (PM:161, :981, :1899); the v2.8 lines are listed as pending in
  the relay header. BADGES, DA and SOCIAL v2.4 hold nothing that conflicts.
