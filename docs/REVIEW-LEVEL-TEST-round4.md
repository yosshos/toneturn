# Review round 4: SPEC-LEVEL-TEST v2.3 and SPEC-PLACEMENT v3.4 (2026-11-30)

Independent reviewer. Read: docs/SPEC-LEVEL-TEST.md (v2.3), docs/SPEC-PLACEMENT.md (v3.4), docs/RELAY-LEVEL-TEST-TO-PM.md
and the round 1–3 reviews. Checked against SPEC-PROGRESS-MODEL (§5.0–5.3, §6.15–6.16), SPEC-BADGES (D18, A-PM-3),
SPEC-TEACHER-VIEW §4.2 (`PROGRESS_FIELD_CLASS`, the trim and rebuild notes), SPEC-DAILY-ALLOCATION (§3.2, Q17),
SPEC-SKILL-MAP (§3.6, §4.8, §8.4) and the code on HEAD (`redesign-v2`): levelTest.ts 90–230 and 680–825; Drills.tsx
3195–3445; voiceLevelTest.ts; VoiceLevelTest.tsx; placement.ts 336–404, 600–625; courseStart.ts 195–235; path.ts
340–375, 1040–1230, 2000–2010; ladderFacts.ts 140–190; sync.ts; cloud.ts; drillSync.ts; progress.ts 537–558, 854–872;
App.tsx 2866–2910.

What I ran (both throwaway files are deleted):
- **The take budget (§3.3).** I re-enumerated the spec's `strandTakes(n, start)` with HEAD's `recordTake` and
  `nextStep` for n = 2…16 and every start. Every step is offered, every final `lo` is reachable, and no section takes
  more than 5 takes. **The claim holds.**
- **Ear placed marks against the catalogue.** I listed every topic step whose difficulty is at or below
  `rungDifficulty(skill, 0)`, the `low` that a search with no passed rung returns.
  - Hits: `topic:basics-highlow:1` (700), `topic:basics-highlow:2` (820), `topic:octave:1` (pitch, virtual rung 0 at 850);
    `topic:rhythm-echo:1–2` and `topic:swing-ratio:1` (rhythm-dictation, 800); `topic:note-reading:1` (notes, 770);
    `topic:basics-contour:1` (sequences, 750).
  - Also: 840 topic steps, 99 sub-skills, up to 49 steps per sub-skill.

## Verdict: NOT CLEAN

There are no blockers, but there are 8 major and 11 minor findings.

Most round-3 findings are fixed. The new problems are mostly in the parts the fixes introduced:
- **The Ear placed marks** come from a `low` that exists even when nothing was passed.
- **"Own answer" is read per sub-skill.** One answer anywhere in a sub-skill ends "Placed" for up to 49 steps, and it
  can write a permanent ✓ with a false "quick check" reason.
- **The quick-check ✓ has no place in the rating rules.** Built where the text puts it, the repetitions rule blocks it.
- **A placed step drops to an ordinary step after one own take or answer.** It becomes "learning" or open, and the path
  steers back to it.
- **The mark time moves with every re-test.** A step the learner had practised returns to "Placed", and a legacy family
  has no mark time at all.
- **A nothing-proven result keeps a prior.** This contradicts "a prior is always replaced".
- **`mergePlaced` ranks `gone` below `n1l`.** A stale N1L brings back an area that a newer test removed.
- **The `drillStartAt` stamp rule is ambiguous, and it runs on a stale `prev`.** A concurrent test can then lose a raise
  or an accepted lower.

---

## Round-3 findings: status

| R3 | Status | Note |
|---|---|---|
| M1 | Fixed | The `ax:<course>:ticked` rows carry the ✓, and the placed marks are derived from rows. New holes: `low` without a pass (M1 below) and the granularity of "own answer" (M2 below). |
| M2 | Fixed for the traced case | The stamp rule and the stale `prev` (M8 below). |
| M3 | Fixed for the `comp` case | A residual: 0 can still come from misses that all sit above the area's first tier (m1 below). |
| M4 | Fixed | The `Run` kinds, `checkTier`; checks never add steps. |
| M5 | Fixed, except for the nothing-proven branch | M6 below. |
| M6 | Restructured | The order is now one. New: the quick-check rule's position (M3), the per-sub-skill own answer (M2), status regression (M4). |
| M7 | Fixed for frozen units | The projected-unit clause cannot be built as written (m5 below). |
| M8 | Fixed | `intoAfter`. The migration seeds no `into` (m7 below). |
| M9 | Fixed for `n1l` | `gone` is ranked below `n1l` (M7 below). |
| m1 | Fixed | `isMeasured` / `isPrior`. |
| m2 | Fixed for `placedTier` | The skipped section's family in `mergeStarts` (m3 below). |
| m3 | Fixed | `range` and `savedAt`, 7-day expiry. |
| m4 | Fixed | `startTierOf(f, start, area)`, lowest spec index. |
| m5 | Fixed | `areaOfRung`. |
| m6 | Fixed in intent | `decoratePath` does not exist, and the handler runs after the result is applied (m4 below). |
| m7 | Fixed | Kept and gated copy. The copy is long for one line (m9 below). |
| m8 | Fixed | Keep wins per family. |
| m9 | Fixed | `retestOfferAt` max-merged; a missing `cs` reads as `{}`. |
| m10 | Fixed | The voice seed waits for a range. |
| m11 | Fixed | |

---

## Major

### M1. The Ear placed marks are written from `low` even when the learner passed nothing

- **Severity:** major
- **Where:**
  - SPEC-PLACEMENT §9.5 ("the step's difficulty is ≤ that set item's `low`"), §8 item 1, §3.4 ("none passed → virtual
    rung 0");
  - placement.ts:341, :402.

**Problem.**
- `searchRange` sets `low = rungDifficulty(skill, 0)` when no rung was passed. That is the ladder's first rung minus
  `EDGE` (150), a virtual value: "a bit lower is fine".
- §9.5 marks every topic step of the skill whose difficulty is ≤ `low`, with no condition that anything was passed.
- On the current catalogue, a learner who **missed every item** is marked "Placed" on:
  - `topic:basics-highlow:1`, `topic:basics-highlow:2` and `topic:octave:1` (pitch);
  - `topic:rhythm-echo:1`, `topic:rhythm-echo:2` and `topic:swing-ratio:1` (rhythm-dictation);
  - `topic:note-reading:1` (notes);
  - `topic:basics-contour:1` (sequences).
- `nextStep` and `nextForBlock` then skip exactly the beginner steps this learner needs.
- This breaks rule 9 ("only what was measured counts").

**Fix.**
- A set item gives marks only when it passed a rung: `correct === true` on the item. That field already exists
  (progress.ts:854: `correct: x.passed > 0`).
- Or write `low` only when `lo ≥ 1`, and give no marks when it is absent.
- Add the case to `pl-ear-placed-steps`: every item of a skill missed → no marks, including the steps under the virtual
  rung.

### M2. "Own answer" is read per sub-skill, so one answer ends "Placed" for a whole sub-skill and can write false ✓s

- **Severity:** major
- **Where:**
  - SPEC-PLACEMENT §9.5 ("An own answer … in the step's sub-skill (`subs.get(s.sub)`)", and the quick-check bullet "its
    3 own answers all right, after the mark");
  - SPEC-LEVEL-TEST §6.2 (topic step own take);
  - path.ts:358–368 (`sub: tag.sub`).

**Problem.**
- **A sub-skill is wide.** The catalogue has 840 topic steps in 99 sub-skills, up to 49 steps per sub-skill.
- **One answer ends "Placed" for the whole sub-skill.** Practice starts just above the placed steps, usually in the same
  sub-skill. Its first answer is an "own answer" for **every** placed step of that sub-skill, so all of them leave
  `'placed'` together after one answer on another step (M4 shows what follows).
- **The quick-check ✓ can fire from practice elsewhere.** "A placed step whose quick check passed (its 3 own answers all
  right, after the mark)" cannot tell a quick check from three right answers on a harder step of the same sub-skill.
  - Read per sub-skill, one practice session with 3 right answers turns every placed step of the sub-skill into
    `'tested'`, with the reason "✓ because: 3 right in a quick check".
  - None of those steps was checked.
  - §6.3 then writes them into `ax:ear:ticked`, where they stay for good.

**Fix.**
- An own answer on a topic step is a non-`test`, non-`set` answer to a question generated from **that step**:
  `topic:<topic>:<level>`, from the result row of a session opened for the step (`stepSession`), or a question tag
  carrying the step id.
- The quick-check ✓ reads only the answers of a `stepSession(s, …, 'quick')` session of that step, after the mark.
- Fixture `pl-ear-placed-own-answer-per-step`:
  - 3 right answers on a harder step of the same sub-skill leave the placed steps `'placed'` and unticked;
  - a passed quick check on one step ticks only that step.

### M3. The quick-check ✓ has no position in the rating rules, and built at the end the repetitions rule blocks it

- **Severity:** major (cannot be built unambiguously; the natural build never fires)
- **Where:**
  - SPEC-PLACEMENT §9.5, step 3 ("otherwise the rating rules, amended", with "a placed step whose quick check passed …"
    as a bullet);
  - SPEC-LEVEL-TEST §6.2 ("A passed quick check confirms");
  - path.ts:1100–1126.

**Problem.**
- After the quick check the step has own answers, so it reaches step 3, the rating rules. Those run in order:
  1. `P < 0.85` → null (:1100);
  2. P3 `anyRight`;
  3. the P2 ceiling (`h = ev?.h ?? 0` once the `pl` lift goes);
  4. the repetitions rule, amended to `if (!ev || ev.n < 3 || ev.sessions < 2)`;
  5. the slide, speed and recency rules;
  6. `'tested'`.
- A quick check is **one session of 3 answers**, so the amended repetitions rule returns null before any "tested" line.
- The spec does not say where the quick-check bullet sits, or which rules it bypasses. Built where the text puts it (in
  the rating rules, beside the existing `'tested'` return), a passed quick check never confirms. The fixture
  `pl-ear-placed-then-practised` would fail.
- A lower re-test can also push `P` under 0.85. Whether a quick check passed after it still confirms is undefined.

**Fix.**
- Make it its own step 2b, after `'placed'` and before the rating rules: a step in `placedBy` whose first quick-check
  session after the mark has all 3 answers right returns `'tested'` with its reason.
- It ignores the P, ceiling and repetitions rules, because the placement plus 3 own right answers is the evidence.
- State this in SPEC-PLACEMENT §9.5 and SPEC-LEVEL-TEST §6.2, and add a "first quick check 2 of 3" case (normal rules,
  no ✓) to the fixture.

### M4. One own take or answer drops a placed step to an ordinary step, so confirming makes it worse

- **Severity:** major
- **Where:**
  - SPEC-LEVEL-TEST §6.2 (order 3 "`placedBy[step]` and **no own take**"; "A placed step with own takes follows the
    normal rules"; "a ladder step follows its own take (order 4)");
  - SPEC-PLACEMENT §9.5 step 2 and the "own answer" bullet;
  - PM §5.1 (`stepLadder`: learning when stars < 3).

**Problem.**
- **Ladder.** The placed step's action is "play it to confirm", one take.
  - After that take, clean or not, the step has an own take and follows order 4. With fewer than 3★ it is
    **learning**.
  - The step was hollow and skipped by `nextStep` / `nextForBlock`. It is now a to-do, and `nextStep` stops on it.
  - Following the confirm action moves the learner's path **back** to a step the test placed, and the hollow mark
    becomes "learning". A missed take does the same.
- **Topic.** The same happens to a placed topic step after one answer.
  - Combined with M2, one answer on the next step of the sub-skill turns every placed step of it into an open, unticked
    step.
  - From the next render, the path's "next" points at the lowest of them.
  - They come back only after ≥ 3 answers in ≥ 2 sessions of evidence.
- In both cases the placement's purpose (skipping proven material) is lost on the first touch. The "play / answer it to
  confirm" copy promises the opposite.

**Fix.**
- `'placed'` holds while the normal rules give less than their top states: ladder below **near**, topic no ✓. The normal
  rules take over only when they give near, closed or ✓.
- A miss on a placed step keeps `'placed'`. The test's evidence stands until the normal rules confirm, or a re-test /
  lower start removes the mark.
- Update PM §5.1's `placed` bullet and the relay line.
- Fixtures:
  - `lt-placed-step-status`: one clean or missed own take keeps `'placed'` and keeps it skipped; 3★ → near;
  - the topic twin in `pl-ear-no-tick-from-set`.

### M5. The mark time moves with every re-test, and legacy families have none

- **Severity:** major
- **Where:**
  - SPEC-LEVEL-TEST §6.1 (`placedBy` value = `drillStartAt[f]`), §6.2 ("no own take since the mark's time"), §5.2
    ("Every family the write sets or changes gets `drillStartAt[f]`"), §12 step 1 (`drillStartAt` starts empty);
  - SPEC-PLACEMENT §9.5 (`at` = the latest placement row's `completedAt`; own answers "after the mark's `at`").

**Problem.**
- **A re-test resets the mark.** The mark is the family's latest `drillStartAt` (Ear: the latest row of the skill). A
  re-test re-stamps it, and §5.2's "sets" covers every family `testStart` returns.
- **The step returns to "Placed".** A step the learner has practised to **near** (3★, own takes before the re-test) has
  "no own take since the mark" again, so order 3 returns `'placed'`.
  - Its stars and near status disappear behind a hollow mark.
  - `nextStep` skips a step the learner is part-way through.
  - The re-test lowered a step's shown status, which §5.1 says it never does.
- **Legacy families have no mark time.** `drillStartAt` starts empty, so `placedBy: Record<StepId, string>` has no value
  for any legacy family, the owner's two calibration accounts included.
  - "Since the mark's time" then has no defined meaning.
  - It reads either as "every take ever counts" or as "nothing counts".

**Fix.**
- A step's mark time is the **first** time it was marked: the earliest `drillStartAt[f]` (or row `completedAt`) under
  which the step was in `placedBy`. Simpler: `'placed'` needs **no own non-test take ever** on the step.
- For legacy families, read a missing time as `testsAt[course] ?? PROGRESS_EPOCH`.
- Fixture `lt-placed-step-survives-retest`: a step at 3★ before a re-test that keeps the family's start stays near, not
  placed.

### M6. A nothing-proven result keeps a prior, against "a prior is always replaced"

- **Severity:** major
- **Where:**
  - SPEC-LEVEL-TEST §4.4 (`placedRecord`: `if (t === null) return isMeasured(prev) && lowering ? { gone … } : 'keep'`),
    the bullet "A prior is always replaced", §12 step 2 (the stated upward bias, accepted because "any real test replaces
    it");
  - SPEC-PLACEMENT §9.1 (the comment says priors are always replaced; `t: null` is handed to `placedRecord`).

**Problem.**
- **The prior survives a measured result.** When `snapDown` returns null (the area has nothing at or below the result)
  and `prev` is a prior, `lowering` is false (it needs `isMeasured`) and the function returns `'keep'`.
  - Example: a `migrated` T5 seed in the piano jazz lines (first tier T5). A first real test misses every lines step.
    Improvisation stays placed at T5 and open, and its entry stays at T5.
  - The same holds for piano arpeggios (first tier T3).
  - This is exactly the upward-biased seed §12 accepts only because a real test replaces it.
- **The Ear path cannot be built as written.** It passes `{ t: null, steps }`, but `placedRecord` is typed
  `t: number`.
  - In JS, `null < prev.t` is true, so `lowering` is decided by accident.
  - `snapDown(…, null)` is undefined.
  - With a `migrated` prior, a below-every-anchor result keeps the seed.

**Fix.**
- `if (t === null) return isPrior(prev) || (isMeasured(prev) && lowering) ? { gone: true, src: 'test', at, base } : 'keep';`.
  The ≥ 2-step guard above still protects measured records.
- Type the input `t: number | null`, and say that the Ear's below-every-anchor case passes `t: null` (or −1), so that
  `lowering` is decided by `isMeasured(prev)` alone.
- Fixtures:
  - `lt-first-test-replaces-migrated-seed`: a `migrated` T5 lines seed, every lines step missed → `gone`, the area
    unplaced;
  - add the Ear twin to `pl-ear-first-test-replaces-migrated`.

### M7. `mergePlaced` ranks `gone` below `n1l`, so a stale N1L brings back an area a newer test removed

- **Severity:** major (sync)
- **Where:** SPEC-LEVEL-TEST §4.5 (`CLASS`: test 4 > n1l 3 > gone 2), fixture `lt-placed-tier-merge`; relay "Record
  merge".

**Problem.**
- **The trace:**
  1. Record `test{T5, at T0}` on both devices.
  2. Device B runs N1L at T2 and writes `n1l{T4, at T2, base T0}`.
  3. Device A, which has not pulled, re-tests at T3. It measures ≥ 2 steps, proves nothing at or below the first tier,
     and writes `gone{at T3, base T0}`.
  4. The merge: `corrects` fails both ways, because neither `base` is the other's `at`. Class `n1l` 3 beats `gone` 2,
     so the **stale correction wins over the newer test**, and the area is placed again at T4.
- **A live result behaves the other way.** Had A's re-test produced a live lower result, `test{T2, at T3}` would beat
  the `n1l` by class.
- **`gone` also loses to an unseen older test.** Device B tests at T2 (`test`, base T0) while A writes `gone` at T3
  (base T0). The older test wins, while a live result at T3 would win by time.
- A `gone` is a test result (`src: 'test'`), not a correction. Ranking it as a correction makes a test removal lose to
  records that a test lowering beats.

**Fix.**
- Give `gone` the test class: `CLASS = gone || src === 'test' ? 4 : n1l ? 3 : 1`, so tests and removals merge by time
  among themselves.
- Keep the `base` exception only for `n1l` (a correction of exactly the record it was computed from).
- Update the comment, the relay line and `lt-placed-tier-merge`.
- Add `lt-placed-tier-merge-gone-vs-stale-n1l` (the trace above → `gone`).

### M8. The `drillStartAt` stamp rule is ambiguous, and `mergeStarts` runs on a stale `prev`

- **Severity:** major (sync)
- **Where:** SPEC-LEVEL-TEST §5.2 (`mergeStarts`; "Every family the write sets or changes gets `drillStartAt[f]`";
  `mergeDrillStart`); Drills.tsx:703; Vocal.tsx:450.

**Problem.**
- **"Sets" covers every family.** `testStart` returns a start for every family of the instrument, so `mergeStarts`
  sets every family, measured or not, changed or not. If all are stamped:
  1. A measures f and raises it 7 → 9 at T2.
  2. B, not yet pulled, re-tests at T3 without measuring f (a hidden add-on, the jazz pack closed). It writes
     `max(7, v) = 7` with stamp T3.
  3. Last-writer-wins keeps B's 7. The raise is lost, against "never lowered" for an unmeasured family (§5.1).
- **Stamping only changes still fails on a stale `prev`.** `mergeStarts` reads the device's own, possibly stale,
  `settings.drillStart`:
  1. A accepts a lower 7 → 4 at T1.
  2. B still holds 7 and re-tests at T2. It measures f = 6 with no confirmation and writes `max(7, 6) = 7`.
  3. If stamped (T2 > T1), the accepted lower is lost. If not stamped (unchanged), A's 4 wins and the test's 6 is
     lost.
  4. The intended result, the max of the current value 4 and 6, is 6. Neither reading gives it.

**Fix.**
- Stamp only families this run **measured** or **changed**.
- Before writing a result, pull and merge settings once (`pullSettings` → `mergeCloudSettings`), then apply
  `mergeStarts` to the merged value.
- Offline, write the per-family test outcome (`next[f]`, measured or inferred, lowered or kept) with its time, and let
  the merger replay it onto the newer value: a kept-higher outcome = max(current, next); an accepted lower = next.
- Extend `lt-drillstart-sync-max` with both traces (expected: 9, and 6).

---

## Minor

### m1. A miss above the area's first tier can still give 0 (residual of round-3 M3)

- **Where:** SPEC-LEVEL-TEST §4.3 (the nothing-proven branch: "easiest measured … across ALL sections").
- **Problem:**
  - The rule compares with the easiest **measured** tier, not with the area's first tier in the course.
  - An area measured only by steps at T4–T5, all missed, gets `t: 0`:
    - a first test places Level 0;
    - a re-test with ≥ 2 such steps lowers a measured T6 to 0;
    - the evidence only says "not T4". The search usually descends to a low step, so this needs an area whose low steps
      the run never visited.
- **Fix:**
  - 0 only when the missed easiest tier ≤ `firstTier(course, area)` (or ≤ 1); otherwise `null`;
  - add a case to `lt-placed-tier-median`.

### m2. `earPlaced`: the "same skill" replacement and `asked` are undefined on the row

- **Where:** SPEC-PLACEMENT §9.5 ("a later placement row of the same skill replaces that skill's marks"; "`setN` ≥
  follow with `asked` > 0").
- **Problem:**
  - A domain re-test in which the skill was **derived** (`setN` 2) holds a set item of that skill. If that counts as
    "a row of the same skill", an inferred value removes measured marks.
  - The set items carry no `asked` (progress.ts:854).
- **Fix:**
  - the marks come from the latest row in which the skill **places** (`setN` ≥ follow, not `timing`); a derived or
    absent item leaves them;
  - drop "`asked` > 0", which `setN` ≥ follow already implies;
  - or store `{ skill: { low, at } }` and derive the step ids at render, which also survives catalogue changes.

### m3. A skipped voice section's family is "measured" for `mergeStarts`

- **Where:** SPEC-LEVEL-TEST §4.1 (skipped), §5.2 (`measured`: "the areas of its measured section steps in this run"),
  fixture `lt-retest-untested-family-kept`.
- **Problem:** a section skipped after takes has measured steps, so its family gets a confirm row and can be lowered.
  That contradicts "a skip never lowers".
- **Fix:**
  - `measured` leaves out runs with `skipped: true`;
  - add the after-takes case to the fixture.

### m4. The ✓ writer names a function that does not exist, and it runs after a test result is applied

- **Where:** SPEC-LEVEL-TEST §6.3 (Writer), §12 step 3; App.tsx:2870–2906 (`notePathResult(p)` receives the progress
  **after** the session).
- **Problem:**
  - There is no `decoratePath` (Path.tsx:204–228 builds the view with `withLadderFacts` + `decorateMastery` inside a
    memo).
  - At a re-test's end, `notePathResult` computes the ✓s on the progress **after** the new `set` events. A ✓ shown
    before the re-test but not yet written (one that first appeared after a sync, or at the build's first start) is
    computed away and never written.
  - The early returns at :2892 and :2906 must not skip the write.
- **Fix:**
  - name a pure `newlyTicked(view, everTicked)` over the same view Path builds;
  - write the pending ticks from the **pre-result** progress before applying any test or placement result;
  - at the build's first start, seed `ax:<course>:ticked` with every step that shows a ✓ under the new rules.

### m5. "Projected units keep their ticked steps" cannot be built

- **Where:** SPEC-LEVEL-TEST §6.3; SPEC-PLACEMENT §6.1.
- **Problem:** projected units are recomputed by `buildPath` on every build (path.ts:1733, not persisted), so they have
  no earlier membership to keep.
- **Fix:** say that a ticked step counts as `'tested'` (done) for the projection, as `checkStep` already returns, and
  limit the "stays in its unit" rule to frozen units.

### m6. The migration seeds no `into`

- **Where:** SPEC-LEVEL-TEST §12 step 2, §4.4 (`into`), A-LT-H2-1 (H2:363 reads `into`).
- **Problem:** a legacy player whose old test proved piano arpeggios gets a `migrated` Technique record without `into`,
  so H2 §1.7a closes the sub-area until a real test.
- **Fix:**
  - seed `into` per sub-area from the same starts (a start proving a level at or above its first tier);
  - add the case to `lt-migrate-placed-tier`.

### m7. The ticked rows: size and sharding

- **Where:** SPEC-LEVEL-TEST §6.3; SM §4.8; drillSync.ts:18, :60.
- **Problem:**
  - The Ear path alone has 840 topic steps. At about 55 bytes per `{stepId: ISO}` entry, `ax:ear:ticked` passes 24 KB
    with about 450 entries.
  - "Sharded by a hash at 24 KB" does not fix the shard count, so devices can shard differently.
  - drillSync silently drops a row above 30,000 characters and never retries it, so a mis-sharded ✓ row never syncs.
- **Fix:**
  - a fixed shard count per course from the start (for example `hash(stepId) mod 4`);
  - a day number instead of a full ISO;
  - a size guard test on the Ear catalogue fully ticked.

### m8. The ✓ is kept per course, but shared steps appear in several paths

- **Where:** SPEC-LEVEL-TEST §6.3 ("`course` = the course whose path holds the step").
- **Problem:** a topic step reached as a bridge in the keys path (`withBridges`) and also in the Ear path is ticked in
  one row only. The Ear path can withdraw it after a lower Ear re-test, against "any ✓ once shown stays".
- **Fix:** key topic steps by step id in one `ax:topic:ticked` set, or read the union of every course's rows for topic
  steps.

### m9. Copy

- **Where:** SPEC-LEVEL-TEST §4.6, §5.2.
- **Problems:**
  - **The kept row is too long.** "<AxisName> · Placed: Level N · kept: this test measured too little to change it"
    wraps to 2–3 lines at 320 px. A piano course has about 9 tested areas, so `lt-summary-one-screen` is at risk. This
    is also against compact one-line feedback.
  - **The k = 1 confirm row is grammatically off.** "keep your current starting point? This test placed one of them
    lower" (he "אחת מהן") reads wrongly.
  - **"opens when you place into it"** is awkward.
- **Fix:**
  - kept row: "<AxisName> · Placed: Level N · kept" / "· נשמר", with the reason in the Details sheet;
  - k = 1: "This test placed it lower." / "המבחן הזה שיבץ אותה נמוך יותר.";
  - gated row: "Not placed yet · opens when a test places you" / "עוד לא שובץ · ייפתח כשמבחן ישבץ אתכם".

### m10. The ladder "own take" names fields that have no time

- **Where:** SPEC-LEVEL-TEST §6.2 ("ladder fields (`cleanBpm`, `takes`, `history`) with a time after the mark's time").
- **Problem:** `cleanBpm` and `takes` carry no time.
- **Fix:** read own takes only from the timed entries (`passLog`, `history`), non-test.

### m11. Smaller notes

- SPEC-LEVEL-TEST line 12 says "only two things … plus SM §4.8's `ax:` rows"; the relay says "three". Use one wording.
- `mergeCloudSettings` is at progress.ts:550, not :551.
- PM:1162 cites SPEC-LEVEL-TEST §4.5 for the placed copy; the relay asks for §4.6. Align them.
- The same-class tie in `mergePlaced` (`a.at >= b.at ? a : b`) is not commutative for equal times. Add a deterministic
  tie-break (for example by `src` and then by `t`).

---

## Missing guard tests (new)

- `pl-ear-placed-steps`: every item of a skill missed → no marks (M1)
- `pl-ear-placed-own-answer-per-step` (M2)
- `pl-ear-placed-then-practised`: the 2 of 3 quick-check case; the quick check ✓ passes despite one session (M3)
- `lt-placed-step-status`: one clean or missed own take keeps `'placed'`; the topic twin (M4)
- `lt-placed-step-survives-retest`; a legacy family without `drillStartAt` (M5)
- `lt-first-test-replaces-migrated-seed`: a nothing-proven case → `gone`; the Ear twin (M6)
- `lt-placed-tier-merge-gone-vs-stale-n1l` (M7)
- `lt-drillstart-sync-max`: the unmeasured-family and stale-`prev` traces (M8)
- the high-easiest case in `lt-placed-tier-median` (m1)
- the after-takes case in `lt-retest-untested-family-kept` (m3)
- `lt-ever-ticked-written-on-result`: a ✓ shown before a lower re-test and not yet written is written (m4)
- the `into` case in `lt-migrate-placed-tier` (m6)
- a size test of the fully ticked Ear row (m7)

## Checked and consistent (no finding)

- **§3.3 budget:** re-enumerated with the spec's `strandTakes(n, start)`; holds.
- **The `Run` kinds:**
  - `areaResult` reads sections and checks apart;
  - checks never add steps;
  - a missed check is `null`;
  - a check alone places a first test and never lowers (steps 0 < 2).
  - The check's level comes from `places[ef]` after `testStart` (Drills.tsx:3281–3283), so a clean check proves one
    level above the section, as intended.
- **"Almost":** `missedEasiest` excludes "almost" steps, and an edge credits tier − 1 only at `s.edge`
  (levelTest.ts:723, :757).
- **`mergeDrillStart`:** the round-3 trace (7 → 4, stale 7, then 5) gives 5. Legacy entries merge by max. Only the level
  tests write `drillStart` (Drills.tsx:703, Vocal.tsx:450), so no practice writer bypasses the stamp.
- **`mergePlaced` with `n1l`:** both M9 traces (a stale N1L vs a newer test; an N1L of the newest test) resolve as the
  fixture says.
- **Carriers:**
  - `ax:` rows exist as described: `toneturn_drill_items`, the stale-write guard, `Progress.axisRows` in the keep-list
    per SM §4.8;
  - the placement row's `items` is JSON on the server, so `low` survives `fromRow` (cloud.ts:115);
  - `testsAt`, `lastTestXpAt` and `earPlaced` are rebuilt over all server rows (`syncProgress` → `rebuildProgress` of
    the union).
- **`retestDue`:** a missing `cs` reads as `{}`; `n1l` / `migrated` are offered, `gone` / `self` never; the windows read
  derived ISO times.
- **Copy:** no emoji; Level 0 reads "Placed: First steps"; the voice card says "about 15 minutes"; the Ear card says
  "check" and "answer".
