# Review round 10: SPEC-LEVEL-TEST v2.9, SPEC-PLACEMENT v3.10 and the relay (2026-11-30)

Independent reviewer. I read the working-tree text of docs/SPEC-LEVEL-TEST.md (v2.9), docs/SPEC-PLACEMENT.md (v3.10)
and docs/RELAY-LEVEL-TEST-TO-PM.md, the round-9 review, and the uncommitted v2.8 → v2.9 diff.

Checked against:
- SPEC-TEACHER-VIEW v32.3: TV:85, :123, :1443–1445 (`tv-practice-step-resume` exists at :1443);
- SPEC-PROGRESS-MODEL v12.2: PM:154, :1039;
- SPEC-BADGES, SPEC-DAILY-ALLOCATION, SPEC-SOCIAL and SPEC-SKILL-MAP (grep found no `check:u`, `game:u`, `everTicked`,
  `pathstep:` or `tickKey` in any of them);
- the code on `redesign-v2`:
  - engine/path.ts:363, :388, :862, :876, :884, :912, :1605, :1673–1710, :1788–1816;
  - engine/voiceFit.ts:9, :52–80; engine/channelPlan.ts:19, :30; engine/drills/types.ts:381; engine/courses.ts:219–225,
    :398–415;
  - ui/Drills.tsx:88–96, :464; ui/Path.tsx:157–228;
  - ui/App.tsx:1351–1362, :1407–1410, :1962–1972, :2017–2019, :2865–2910, :3384–3392, :3793–3797;
  - storage/resume.ts:60–75.

**Script.** One throwaway vitest file (`tests/zz-throwaway-r10.test.ts`) is now deleted. It walked 40 units of every
course with `walkPath`, on the explorer and pro tracks and the steady and placed models. It added every
`stepCatalogue()` id and every `NEIGHBOUR_MOMENTS` id, 3,719 ids in all. Then it applied the v2.9 regex. Results:
- The prefixes are `lesson`, `topic`, `game` (370), `check` (40), `rep`, `bonus`, `vocal`, `licks`, `transcribe`, `tech`
  and `moment`. No `review:` id appears, because `walkPath` uses `reviewDue: 0`.
- **No id contains `u` followed by a digit anywhere, unless the regex matches it.** The loose test `/u\d/` gave 0 hits
  outside the matches. No topic, tech level, lesson, rep item, licks, transcribe, bonus or moment id holds an
  accidental `u<n>`.
- Every match is one of `check:u<n>`, `game:u<n>:<game>` or `…~u<n>p<k>`. Every `game:` id and every `~` id matches.
- Two courses never share an id that is unqualified and outside the catalogue.
- The longest id is `topic:compound-intervals:1~u35p1`, at 32 characters.

## Verdict: NOT CLEAN

There are no blockers. There is 1 major and 4 minor findings.

All round-9 findings are fixed in the text. The structural regex is correct for every id `buildPath` emits today. The
major is in the m4 fix: the text now pins the checkpoint's save key `pathstep:check:u<n>`, and a guard asserts it. That
key is the same in every course. A half-done checkpoint therefore resumes in another course, and it ticks that course's
`check:u<n>`. This is the round-8 / round-9 M1 defect again, in the local save slots.

---

## Round-9 findings: status

| R9 | Status | Note |
|---|---|---|
| M1 | Fixed | The structural `isUnitScoped` regex matches every unit-scoped form on HEAD: `check:u<n>` (path.ts:1710), `review:u<n>` (:1675), `game:u<n>:<game>` (:1691) and `~u<n>p<k>` (:1605). It matches no catalogue id: 0 false positives in 3,719 ids. Every prefix is listed and course-free or course-qualified is correct for each. PL §9.5 step 1, the relay bullet and `lt-ever-ticked-shared-step` are updated. The guard is m1 below. |
| m1 | Fixed | `newlyTicked(course, view, everTicked): TickKey[]` is fixed. The readers use `tickKey(course, s.id)`, and with no course a unit-scoped id is never ticked. In practice `courseInput` always sets `course` (courses.ts:224). The first-start seed covers every course in `pathFactsBy`. The session-end write is still active-course only: m3 below. |
| m2 | Fixed in the mechanism | The seed is `fnv1a32(step.id + '\|' + pquickCount)` with no day, so the midnight case is gone. Render and tap read the same state, and a sync that changes the count re-renders the label before the tap. The source of the count is m2 below. |
| m3 | Fixed | With no range, only non-sung questions are kept, and null is returned when none are left. `fitQuestion` already treats "non-sung" as `sungNotes(q)` empty (voiceFit.ts:53–54), so a builder has the test. The parameter is typed `VoiceRange \| null \| undefined`. |
| m4 | Fixed as asked, but it exposes M1 | `pathstep:check:u<n>` is outside the per-mode rule, so checkpoint resume survives. That same key is M1. |
| m5 | Fixed | `tested` = `testsDone[courseOfInstrument(ds.instrument)]`. `ds.instrument` is `piano \| guitar \| bass \| drums` (types.ts:381), so `courseOfInstrument` (channelPlan.ts:30) agrees with `coachBackground`'s own mapping (Drills.tsx:91–92) for every value. The fixture covers a piano run while Ear is active. One relay line is stale: m4 below. |
| m6 | Fixed | Relay: "placed with a buildable check (`pquick`, resuming its own `pathstep:<id>:pquick` save), then probe, then quick, else step". |
| m7 | Fixed | Item 6 is marked done. Item 8 points at TV:1443's `tv-practice-step-resume`, which exists and reads `stepOf(sessionId).mode`. `ts36` is 8 characters in both specs: `Date.now()` ≈ 1.8·10¹² < 36⁸, so 47 and 61 are right. |

---

## Major

### M1. The checkpoint save key `pathstep:check:u<n>` is the same in every course, so a half-done checkpoint resumes in the wrong course

- **Severity:** major. Take a learner who does Ear and Keys. They leave the Keys unit-3 checkpoint after two answers,
  switch to Ear within 14 days, and tap Ear's unit-3 checkpoint:
  - The Keys questions open inside Ear.
  - Finishing them writes `facts.steps['check:u3']` into Ear's facts.
  - It also ticks `ear/check:u3`, which stays ticked for good (§6.3).
  - Ear's checkpoint is never actually taken, and Keys' half-done checkpoint is gone.
  - With v2.9 the spec states this key and a fixture pins it.
- **Where:**
  - SPEC-LEVEL-TEST §6.2, "One save key per mode" ("the checkpoint keeps its own key `pathstep:check:u<n>` and its own
    resume (App.tsx:1969)");
  - §13 `lt-step-session-id` ("a checkpoint save under `pathstep:check:u3` still resumes");
  - the per-mode keys `pathstep:<id>:<mode>` for practice ids;
  - App.tsx:1969, :1358–1361 (`loadSession(key)`; `setGenerated({ def: saved ? saved.lesson : def })`);
  - resume.ts:60–68 (one global list, matched on `key` alone, 14 days, 8 slots);
  - courses.ts:398–415 (`switchCourse` clears no save).
- **Problem:**
  - Every course numbers its units `u1, u2, …` (path.ts:1673). The walk shows `check:u1 … u40` in every course.
  - `openGenerated` resumes any save whose key matches, and it uses the **saved** lesson in place of the freshly built
    `checkpointSession(unit, seed)`.
  - `pendingStep` and `checkTech` meanwhile belong to the active course's unit, so the result and the technique part go
    to the wrong course.
  - The per-mode practice keys have the same flaw: `pathstep:topic:intervals:2~u5p1:step` is the same in every course.
    The content is the same topic level there, so that case only misplaces the credit, but the rule is the same.
- **Fix:**
  - Course-qualify the save key of every unit-scoped step with the tick key: `pathstep:${tickKey(course, step.id)}`
    for the checkpoint (`pathstep:keys/check:u3`), and `pathstep:${tickKey(course, step.id)}:${mode}` for step sessions.
    Catalogue topic steps keep `pathstep:<id>:<mode>`, so a bridge step's save is still shared, as its ✓ is.
  - The two slot-key parsers (App.tsx:3388, :3796) strip a trailing `:<mode>` and a leading `<course>/`. They treat a
    key whose course is not the active course as not on this path (no "✓ now", "Again" not offered).
  - `continueSession` either switches to the save's course first, or does not offer a save from another course.
  - Legacy unsuffixed `pathstep:check:u<n>` saves are dropped (no users).
  - Replace the fixture line with: "a checkpoint save under `pathstep:keys/check:u3` resumes on the Keys unit-3 tap and
    is not resumed by the Ear unit-3 tap; a practice save `pathstep:keys/topic:intervals:2~u5p1:step` is not resumed in
    Ear."
  - Relay: add one line under "Placed steps".

---

## Minor

### m1. `lt-unit-scoped-ids` cannot fail as written, misses `review:`, and exempts by prefix

- **Where:** SPEC-LEVEL-TEST §6.3, "Guard `lt-unit-scoped-ids`"; §13 row; flowWalk.ts (`baseInput.reviewDue: 0`).
- **Problem:**
  - The spec does not define "every id holding `u<n>`". If it means the same regex, "is `isUnitScoped`" is a
    tautology. A future unit-scoped form that writes its unit differently, such as `drill:unit3` or `topic:x:2#u5`,
    passes.
  - Nothing asserts the opposite direction, the "`u<n>` by accident" case. A future catalogue id with a bare `u<n>`
    segment (a topic, tech level or rep item named `u2`) would be course-qualified silently and lose its shared bridge
    ✓. There are none today (0 in 3,719).
  - The walk the guard copies never emits `review:u<n>`, because `reviewDue` is 0.
  - "Unless it is a catalogue id (one of the course-free prefixes above)" equates catalogue membership with a prefix.
    A future per-unit id under a course-free prefix would be exempted.
- **Fix:** define the guard by where an id comes from, not by the regex:
  1. no `stepCatalogue()` id and no `NEIGHBOUR_MOMENTS` id is `isUnitScoped`;
  2. every emitted id that is in neither set is `isUnitScoped`;
  3. two courses may share an unqualified id only if it is in `stepCatalogue()` or the moments list (membership, not
     prefix);
  4. the walk runs once with `reviewDue: 3` so `review:u<n>` is emitted.

  Note the cost: the round-10 walk took about 75 s for 960 builds. 40 units × 2 models × 6 courses is about 40 s of CI.

### m2. `pquickCount`'s source is not named, and a `history` count is neither monotone nor shared across devices

- **Where:** SPEC-LEVEL-TEST §6.2 ("`pquickCount` is the number of `pquick` rows of this step (derived from rows; it
  changes only when a check of this step is written)"); SPEC-PLACEMENT §9.5 step 2 ("Read from the synced rows, not from
  the 100-row `history`"); relay "What syncs" table.
- **Problem:**
  - The obvious local source is `history`, which is trimmed to 100 rows. A count taken from it falls when old rows trim
    away. The seed then repeats an earlier one, and the learner gets the exact three questions of a check they already
    failed. They saw the answers in that check's feedback, so a pass on the repeat is weaker evidence.
  - A count from `history` also differs between devices.
  - "It changes only when a check of this step is written" is false for that source.
- **Fix:** define `pquickCount: Record<StepId, number>` as a `'rebuilt'` field: `applyResult` counts the distinct
  `pquick` session ids per `stepOf(...).stepId` over all rows, as it does for `quickPassed`. It never decreases. Add it
  to A-LT-TV-2's list ("To TV" item 1) and to the relay's "derived from result rows" row. A device that is offline
  between two checks may still repeat a draw. That is acceptable, but say so.

### m3. The session-end tick write covers only the active course

- **Where:** SPEC-LEVEL-TEST §6.3 Writer ("the session-end handler … writes the pending ticks from the progress before
  the session's result is applied"; "So a ✓ shown before a lower re-test is written before the re-test's `set` events
  can compute it away"); App.tsx:2885–2889 (an Ear placement re-test also ends in `notePathResult`).
- **Problem:**
  - Since v2.9, the first-start seed builds every course's view, but the session-end write does not say which views it
    builds. HEAD builds only the active one (Path.tsx:212).
  - Example: a bridge topic step shows ✓ on the Keys path through the rating rules after Ear practice, and it is not in
    any Ear view built so far. The learner looks at it on the Keys path, switches to Ear and takes a lower Find-my-level
    re-test. The ✓ is computed away without ever being written. The "So …" sentence claims the opposite.
  - The case is narrow (bridge-only steps, a ✓ shown but not yet written, then a lower re-test), but it is exactly what
    the rule promises.
- **Fix:** "the pre-result write, like the first-start seed, builds the view of every course in `pathFactsBy` plus the
  active one". A non-active course's input is `pathInputFrom({ ...s, activeCourse: c, pathFacts: s.pathFactsBy[c],
  pathKeep: s.pathKeepBy?.[c] }, p)`, then `withLadderFacts` and `decorateMastery` as Path does. Alternatively, keep the
  `newlyTicked` result of every view rendered since the last write in memory, and flush it at the next session end.
  Add a case to `lt-ever-ticked-written-on-result`: a Keys-only bridge ✓ seen, then a lower Ear re-test, and the ✓ is
  kept.

### m4. Stale relay and PL lines

- **Where and fix:**
  - Relay, "What syncs": "use FNV-1a 32-bit over the step id". Since round 8 the hash is over the **tick key** (LT §6.3).
    Write "over the tick key".
  - Relay, "`drillStart` sync": "a finished test (`testsDone[course]`) stops the coach's placement probe". Write
    `testsDone[courseOfInstrument(ds.instrument)]` (Drills' own course; round 9 m5).
  - Relay header: it says PM v12.2 holds "the v2.8 / v3.9 changes" but does not flag the v2.9 / v3.10 lines as pending.
    PM:1039 still lists only "`check:`, `review:` and practice ids with `~`", and PM:154 pins LT v2.8. Add: "pending for
    PM: the structural `u<n>` rule (adds `game:u<n>:`), the `pquickCount` seed, `newlyTicked(course, …)`".
  - SPEC-PLACEMENT §9.6 step 3: "The ticked rows start empty". LT §12 step 3 seeds them at the first start with every
    ✓ shown under the new rules, for every course. Write "The ticked rows are seeded at the build's first start
    (SPEC-LEVEL-TEST §12 step 3); the topic ✓s shown from then on stay."

---

## Missing guard tests (new)

- `lt-step-session-id`: a Keys checkpoint save `pathstep:keys/check:u3` is not resumed by the Ear unit-3 tap, and the
  same holds for a practice-step save (M1).
- `lt-unit-scoped-ids`: catalogue and moment ids are never unit-scoped; non-catalogue emitted ids always are; the
  shared-id check uses membership; the walk includes `reviewDue: 3` (m1).
- `lt-quick-check-fitted`: after the 100-row trim drops an old `pquick` row, the next check does not repeat an earlier
  draw (m2).
- `lt-ever-ticked-written-on-result`: a ✓ seen only on a non-active course's path survives a lower Ear re-test (m3).

## Checked and consistent (no finding)

- **Regex edge cases:**
  - `(^|:)u\d+(:|$)` needs a whole `:`-separated segment. A topic like `sus2-…` or a level id with `u1` inside a word
    does not match.
  - `licks:<course>:<n>`, `transcribe:<course>:<n>` and `bonus:<course>:<game>` (path.ts:912, pathBonus.ts:66) do not
    match.
  - `~u\d+p\d+$` matches only the one practice form HEAD builds (path.ts:1605). v2.8's looser `includes('~')` covered no
    other form.
- **`tested`:** `ds.instrument` never holds `voice`. The voice test sets `testsDone.voice` through its own row (TV
  A-LT-TV-1), not through Drills.
- **No-range rule:** `fitLessonToRange`'s keep-all fallback is avoided. A placed sung topic with no range shows
  "Practise", and its step session still runs unfitted, as on HEAD. The step stays Placed until an own answer and the
  rating rules give ✓.
- **Length:** the longest id on today's paths is 32 characters, so 5 + 6 + 1 + 32 + 1 + 8 = 53 ≤ 64. The ≤ 40 guard
  holds.
- **Sibling specs:** BADGES, DA, SOCIAL and SKILL-MAP do not reference step ids, ticks or save keys. TV v32.3's
  §4.2.0 is adopted unchanged.
