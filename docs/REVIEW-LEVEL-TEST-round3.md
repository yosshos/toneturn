# Review round 3: SPEC-LEVEL-TEST v2.2 and SPEC-PLACEMENT v3.3 (2026-11-30)

Independent reviewer. Read: docs/SPEC-LEVEL-TEST.md (v2.2), docs/SPEC-PLACEMENT.md (v3.3; §3.6, §5, §6, §8, §9),
docs/RELAY-LEVEL-TEST-TO-PM.md, docs/REVIEW-LEVEL-TEST-round1.md and -round2.md. Checked against SPEC-PROGRESS-MODEL
(§2.2, §3.2, §3A.8, §5.0–5.3, §6.15–6.17), SPEC-BADGES (A-PM-3, B6, D8, D18), SPEC-TEACHER-VIEW §4.2 (step 5,
`mergeSynced`, `PROGRESS_FIELD_CLASS`), SPEC-DAILY-ALLOCATION (§3.2, Q17), SPEC-SKILL-MAP (§3.6, §4.8, §8.4) and the code
on HEAD (`redesign-v2`): src/engine/drills/levelTest.ts 100–215, 690–825; src/ui/Drills.tsx 3197–3440;
src/engine/voiceLevelTest.ts; src/ui/VoiceLevelTest.tsx; src/engine/placement.ts 560–640; src/engine/courseStart.ts
40–60, 195–235; src/engine/path.ts 1040–1127; src/engine/ladderFacts.ts 140–190; src/storage/sync.ts;
src/storage/progress.ts 530–570, 850–875; src/cloud/cloud.ts; src/ui/App.tsx 725–750.

What I ran:
- **Take budget (§3.3).** A throwaway enumeration (deleted afterwards) of `startState` / `recordTake` / `nextStep` with
  `strandTakes(n, start)` and `s.start`. For n = 2…16 and every start 0…n − 1: every step is offered, every final `lo`
  (−1…n − 1) is reachable, at most 5 takes. **The §3.3 claim holds.**

## Verdict: NOT CLEAN

Most round-2 findings are fixed (table below). There are no blockers, but there are 9 major and 11 minor findings. The main
problems:
- **The durable ✓ and the Ear placed marks never leave the device.** `everTicked` and `earPlaced` are `Progress`
  fields. Only result rows and the settings blob are synced, so the "synced, union-merged" claims are false.
- **The `mergeDrillStart` merger** lets a stale `drillStart` come back after a later test.
- **M2 is not fixed for its own case:** a lone miss in a mixed section still counts 0. The channel checks cannot be
  run through `sectionAreaValue` as written.
- **The migrated seed, with its stated upward bias, cannot be corrected** by a first real test that measured one step.
- **An Ear "Placed" step can never earn a practice ✓** through `checkStep`.
- **A lower re-test's path rebuild** swaps unplayed ✓ steps out of the unit.
- **A Technique re-test can drop a sub-area from `into`** without the ≥ 2-step rule.

---

## Round-2 findings: status

| R2 | Status | Note |
|---|---|---|
| B1 | Fixed | `snapDown` returns null; §9.1 `earTierOfRating` returns null; fixtures added. |
| M1 | Fixed | "Almost" counts only at `s.edge === i`. A lone "almost" at the easiest step still counts as a miss (M3 below). |
| M2 | **Not fixed** | Its own example still gives 0, and the checks cannot be built as written (M3, M4 below). |
| M3 | Fixed | `areaOfLevel`. New: `startTierOf` is counted for the rung's area, not for the areas the start proves (m4 below). |
| M4 | Fixed in the strings, **with a new contradiction**: `'placed'` comes before any own answer (M6 below). |
| M5 | Fixed on one device only | `everTicked` is not synced (M1 below), and path rebuilds remove ✓ steps (M7 below). |
| M6 | Fixed | New holes: a skip after takes (m2) and a resume after a range change (m3). |
| M7 | Fixed | `placesArea` excludes `timing`; §9.6 skips it. |
| M8 | **Not fixed** | `drillStartAt` was added, but the merger compares with the max time of both sides (M2 below). |
| M9 | Fixed | Written when the card is answered. A stale settings push can still undo it (m9 below). |
| m1 | Fixed, with a new hole | A `gone` record passes every `MEASURED_SRC` filter (m1 below). |
| m2, m3, m5–m8, m10, m12, m14–m17 | Fixed | The §8 piano table now names `k-read`. |
| m4 | Fixed, except for the checks | Their entry in `runs` has no `Strand` shape (M4 below). |
| m9 | **Not fixed** | `earPlaced` is its own field, but a `Progress` field is never synced (M1 below). |
| m11 | Fixed | One area mismatch (m4 below). |
| m13 | Fixed, with a new hole | `into` is replaced on a re-test (M9 below). |

---

## Major

### M1. `everTicked` and `earPlaced` are device-local, so the "synced" claims and the cross-device guarantees are false

- **Severity:** major
- **Where:**
  - SPEC-LEVEL-TEST §6.3 ("Merge: union … synced with the progress"), §14 A-LT-TV-2;
  - SPEC-PLACEMENT §9.5 (Store), §9.6 step 3, fixture `pl-ear-placed-by-recomputed`;
  - the relay (§10.1 lines);
  - code: cloud.ts:128–175, sync.ts:35–80; SM §4.8.

**Problem.**
- **Nothing pushes `Progress`.** Only two things reach the server:
  - `toneturn_lesson_results` rows (`syncProgress`, cloud.ts:128–152);
  - the settings blob (`pushSettings`, cloud.ts:162).

  Progress is rebuilt from the rows (`rebuildProgress`). A field that no row derives can only survive through
  `rebuildProgress`'s keep-list of local fields (sync.ts:42–79), and it never reaches another device.
- **SM §4.8 says this itself:** "a plain `Progress` field would be dropped by the rebuild". That is why SM carries its
  records in `ax:` rows.
- **TV's `'merge'` class does not sync.** It merges `reRead` with the rebuilt copy on the same device. It does not
  move data between devices. Neither spec adds `everTicked` or `earPlaced` to sync.ts's keep-list either, so the
  plain `rebuildProgress` path (an epoch bump's `replaceProgress`) drops them.
- **Consequences:**
  - A ✓ shown on device A is unknown on device B and on a new install. After a lower Ear re-test (new `set` events
    *are* in the rows, so they reach B), B withdraws it.
  - "A stale copy of `settings.pathFacts` can therefore never drop a ✓" holds only on a device that already showed
    the ✓.
  - `earPlaced` is written at the finish on the test's device only. Other devices never show the Placed marks, and the
    tombstones protect nothing.
- **`earPlacedSteps` cannot be rebuilt from rows, and §9.6 step 3 cannot be built.** The function needs each skill's
  `low` (§9.5). The placement row's set items carry `difficulty`, `set`, `setN` and `fast` (progress.ts:854), not
  `low`. A `set` `RatingEvent` has no `low` either.

**Fix.**
- **`everTicked`:** carry it in a reserved drill-item row, `ax:<course>:ticked`. Merge: union by step id, earliest
  `at`. Shard by SM §4.8's 24 KB rule. Add the row to SM §4.8's table, and keep `Progress.axisRows` as SM does.
- **`earPlaced`:** do not store it. Derive it in `applyResult` from the latest `placement` row per skill, which is
  synced and deterministic.
  - Add `low?: number` to the set items (progress.ts:854) and to `RatingEvent`.
  - A later placement row of the same skill replaces that skill's marks, which makes tombstones unnecessary.
  - Class it `'rebuilt'`.
  - Rows without `low` (pre-build placements) derive marks from `rungAt(set) − 1`, or give none. State which, and use
    the same rule in §9.6 step 3.
- Correct A-LT-TV-2 and the relay to match.
- Fixtures:
  - `lt-ever-ticked-second-device`: ✓ shown on A, a lower Ear re-test on A, then B syncs: B shows the ✓;
  - `pl-ear-placed-from-rows`: a rebuild from server rows alone reproduces `earPlaced`.

### M2. `mergeDrillStart` brings a stale start back after a later test

- **Severity:** major
- **Where:** SPEC-LEVEL-TEST §5.2 (`mergeDrillStart`), fixture `lt-drillstart-sync-max`; progress.ts:550; App.tsx:741,
  :974 (`pushSettings` sends the whole blob).

**Problem.**
- The lower holds only while `low[f].at >= at[f]`, where `at[f]` is the **later of both sides' times**. Otherwise the
  merger returns `max(l, r)` with no regard to which side is newer.
- Trace:
  1. Device A accepts a lower of f, 7 → 4, at T1.
  2. Device B, which has not pulled since, holds 7 (time T0) and pushes its whole settings. Every settings change
     pushes the whole blob (App.tsx:974), so the cloud now holds 7 and no `drillStartLowered`.
  3. A re-tests at T2 and raises f to 5 (`drillStartAt` T2).
  4. On A's next pull: `at = T2`, `low = {4, T1}`, T1 < T2, so the result is `max(5, 7) = 7`.
- The learner's accepted lower **and** the later test are both lost to a stale copy. This is the case M8 was meant to
  close. The fixture tests only one later test with no stale side.

**Fix.**
- Make `drillStart` last-writer-wins per family on `drillStartAt`: take the value from the side whose
  `drillStartAt[f]` is later. Use the max only on a tie or when both times are missing (legacy).
- Every test write, an accepted lower included, writes `drillStartAt[f]`. `drillStartLowered` is then unnecessary;
  drop it, or keep it for display only.
- A stale device still never lowers a kept start, because its time is older.
- Extend `lt-drillstart-sync-max` with the trace above (expected result: 5).

### M3. M2 is not fixed: a lone miss in a mixed section still counts 0, and two sections still take the minimum

- **Severity:** major
- **Where:** SPEC-LEVEL-TEST §4.2 (`sectionAreaValue`, the "nothing proven" branch), §4.3, Q2; levelTest.ts:137–160
  (`COMP_JAZZ`).

**Problem.**
- **"Easiest" is taken inside the section, not over the area.** `missedEasiest` compares with the easiest tier of the
  area **within this section**. Whenever an area's only visited rung in a section is its lowest-tier rung there, a miss
  counts 0. That is always the case for an area with one rung in the section.
- **The example round 2 named still gives 0:**
  - In piano `comp`, Harmony has two rungs (SM §8.4), one of them `voicings-6`. That is step 1, which is the section's
    default start (n = 16), at T4 in the `lt-prior-out-of-order-section` list.
  - When that rung is the lower of the two, a T5 chord player who misses it gets Harmony 0 from `comp`.
  - With the chords section's T5, the lower median of (0, 5) is **0**.
  - On a re-test, `steps` ≥ 2 (one in `comp` plus the chords steps), so §4.4 **lowers** the record.
- A miss at T4 is evidence of "not T4", never of "T0". This breaks rule 9 ("only what was measured counts").
- **A lone "almost" counts as a miss.** `missedEasiest` treats a lone trailing "almost", or `[almost, not]`, at the
  easiest step as a miss. §4.2 says such a step "proves nothing … for either result".

**Fix.**
- A section counts 0 for an area only when it missed a rung at the area's **first content tier in the course**
  (`firstTier(course, area)`, the same table `snapDown` uses), or at tier ≤ 1.
- Any other nothing-proven section gives `null`.
- Only verdict `not` counts as a miss. A step whose log has an "almost" and no `not` gives `null`.
- Fixture `lt-stray-miss-not-zero`: add the `comp` case (voicings-6 missed, chords T5 → Harmony T5, and no lowering on a
  re-test).

### M4. The channel checks cannot be run through `sectionAreaValue`, and as written a missed check counts 0 and adds steps

- **Severity:** major
- **Where:** SPEC-LEVEL-TEST §4.1 (Channel checks), §4.2 (last bullet), §4.3 (`areaResult`, `mergeChecks`), §4.7
  (`runs` "plus the channel checks"); Drills.tsx:3274–3286, :3404–3427.

**Problem.**
- **A check has no strand.** On HEAD a check is `{ kind, drill }`, generated after the last section
  (Drills.tsx:3281–3285). It has no `Strand`, no `rungs` and no `StrandState`. §4.7 puts the checks in
  `runs: { x: Strand | VoiceStrand, s }[]`, and §4.3 calls `sectionAreaValue(r.x, r.s, …)` on **every** run before
  `mergeChecks`.
- **If a builder wraps the check as a one-rung strand:**
  - a missed check is a measured miss of the area's easiest (only) step in that "section", so it gives `{ t: 0, steps: 1 }`;
  - that contradicts §4.2's "a missed check gives `null`";
  - merged by max on `t` and **sum on `steps`**, it adds a step, so a one-step By ear area reaches the ≥ 2 steps that
    allow lowering;
  - standing alone (no section for that area), it places Level 0.
- **Nothing ties a check to its area.** `mergeChecks(vals, runs, area)` receives values with no run identity, so
  "merge into its area's own section" has nothing to match on.

**Fix.**
- Give `Run` a discriminant: `Run = { kind: 'section'; x; s } | { kind: 'check'; area: AxisId; level: string; verdict: Verdict }`.
- `sectionAreaValue` takes only sections. `checkAreaValue(run)` gives `{ t: tier(level), steps: 1 }` on a clean
  verdict and `null` otherwise.
- `areaResult`:
  - for each area, the clean checks raise the max `t` of that area's own section value, without adding to `steps`;
  - with no section value, a clean check stands alone;
  - a check never counts toward the ≥ 2-step lowering rule.
- Fixtures:
  - extend `lt-channel-check-miss-keeps-area` with "a missed check adds no step: a one-step area is still kept on a
    lower re-test";
  - add `lt-channel-check-alone-miss-no-record`.

### M5. The migrated seed cannot be corrected by a first real test that measured one step, which contradicts §12

- **Severity:** major
- **Where:** SPEC-LEVEL-TEST §4.4 (`placedRecord`: `lowering` uses `MEASURED_SRC`, which includes `migrated`), §12 step 2
  ("a re-test replaces the seed (class 2 beats class 1)"), §3.1.

**Problem.**
- §12 seeds `migrated` records from starts > 1 only, an upward bias that is stated and accepted because "a re-test
  replaces the seed".
- But `placedRecord` treats a `migrated` record as a measured `prev`. A real test that measures one step in the area
  and proves lower returns `'keep'`, so the biased seed survives.
- The seed also starts that area's sections high (§3.1 reads `migrated` as a fact). The test that should correct it
  starts above the learner and spends its takes there.
- The same holds for Ear (§9.1 hands the record to `placedRecord`; §9.6 seeds `migrated`).

**Fix.**
- `lowering` applies only to class-2 records: `prev.src` is `'test'` or `'n1l'`, and the record is not `gone`.
- A `migrated` or `self` record is always replaced by a measured result, lower or higher, from any number of steps.
- Fixture `lt-first-test-replaces-migrated-seed`: seed T5, then one measured step proves T2, giving `t: 2, src: 'test'`.
  Add the Ear twin.

### M6. An Ear "Placed" step never earns a practice ✓, and the quick check becomes unreachable

- **Severity:** major
- **Where:** SPEC-PLACEMENT §9.5 (the `checkStep` bullets), SPEC-LEVEL-TEST §6.2 (order table, the `checkStep`
  bullet); path.ts:1086–1126.

**Problem.**
- **The `'placed'` return has no exit.** §9.5 returns `'placed'` "before any rating test" for every step in `placedBy`,
  with no own-answer condition. A step stays in `placedBy` until a re-test tombstones it. So a placed Ear step's own
  correct answers never turn `checkStep` into `'tested'`. This contradicts:
  - "practice gives the ✓";
  - LT §6.2's "its first own take makes it an ordinary step".
- **The quick check is never offered on placed steps.** §9.5 keeps the "quick check" offer (:1104) as "confirmation".
  But `'placed'` returns first, and the steps a placement marks are exactly those where `pl.r − 100 ≥ difficulty`,
  the quick check's own condition.
- **Topic steps have no "own take".** LT §6.2's definition (m12: `passLog` or ladder fields) fits drill items only.
- **The order is not stated in one place.** §9.5 never says how `everTicked` and `placedBy` rank when a re-test marks
  a step that is already ticked. LT §6.2 puts ✓-kept first.
- **The ladder branch has the same gap.** LT §6.2's `checkStep` bullet ("returns `'placed'` for a ladder step in
  `placedBy`") also drops the "no own take" condition that its table has.

**Fix.**
- One order for both branches: `everTicked` → `'tested'`; else `placedBy` and **no own answer** → `'placed'`; else the
  rating rules.
- An own answer on a topic step is a non-`test` rated answer in the step's sub-skill (`subs.get(s.sub)`), after the
  mark's `at`.
- A placed step shows the quick-check offer as its action (the hollow line plus "a quick check?"), so P3 confirmation
  stays reachable.
- Fixture `pl-ear-placed-then-practised`: a placed step plus 3 right answers in 2 sessions → `'tested'` with "✓ because:
  …"; the quick-check offer shows while placed.

### M7. The path rebuild after a lower Ear re-test removes ✓ steps from the unit

- **Severity:** major
- **Where:** SPEC-PLACEMENT §6.1 (current unit: "its **unplayed** steps … re-chosen from the new frontier"), §6.2 (the
  demote rebuild), §6 table ("After a placement / area re-test: path rebuild"), §9.4; SPEC-LEVEL-TEST §6.3.

**Problem.**
- A step ticked by rating evidence (`checkStep` 'tested', P ≥ 0.85) is **unplayed**: it has no answers on the path.
- A lower re-test writes new `set` events. `ratingDrift` then exceeds 100 and §6.1 re-chooses the unit's unplayed
  steps of that skill from the lower frontier. The demote prompt does the same.
- The ✓ step leaves the unit. Its `everTicked` entry stays, but the learner no longer sees the ✓ where it was.
- §9.4 promises that a re-test never changes a ✓, and `pl-ear-retest-never-lowers-level` checks only that the ✓ "is
  still shown". A step no longer on the path cannot be shown.

**Fix.**
- In §6.1, §6.2 and P14's rebuild, a step in `everTicked` (or closed) counts as **done**: it stays, and it is never
  re-chosen.
- Projected units keep their ticked steps in the redraw too.
- Extend `pl-ear-retest-never-lowers-level`: after the rebuild, every previously ticked step is still in its unit.

### M8. A Technique re-test drops sub-areas from `into` without the ≥ 2-step rule

- **Severity:** major
- **Where:** SPEC-LEVEL-TEST §4.4 (Technique sub-areas, `into`), §4.5, §14 A-LT-H2-1 (H2:363 reads `into`).

**Problem.**
- `placedRecord` writes a fresh `{ t, src: 'test', at, into }`. `into` holds only the sub-areas this run proved.
- Example: a record `{ t: 5, into: ['arpeggios'] }`, then a re-test that proves Technique T5 but does not reach, or
  misses once, the arpeggios step. The new `into` lacks arpeggios.
- So the sub-area is no longer "placed into", and H2 §1.7a closes it again. That is a re-test lowering a placement from
  0 or 1 measured steps, against §4.4 and §5.1.

**Fix.**
- `into` = the previous record's `into` ∪ the sub-areas proved now.
- A sub-area leaves `into` only when the re-test measured ≥ 2 steps of that sub-area and proved none at its first
  tier.
- Extend `lt-technique-sub-areas` with the re-test case.

### M9. The removal path and N1L order across devices are under-specified

- **Severity:** major (sync)
- **Where:** SPEC-LEVEL-TEST §4.5 (merge "same class: later `at`"), §4.4 ('remove'); H2 N1L.

**Problem.**
- `test`, `n1l` and `gone` all rank as class 2, and the later `at` wins.
- An N1L drop is computed against the record that device holds. Example:
  1. Device A re-tests and raises the area to T6 at T1.
  2. Device B has not yet pulled A's `ax:` row. At T2 (later) it runs an N1L correction from the old T5 → T4.
  3. The merge keeps `n1l` T4, because its `at` is later. It overwrites a newer test result that the drop never saw.
- **The removal path has the same flaw:** a `gone` with a later `at` beats a test record it never saw.

**Fix.**
- Each record carries `base`: the `at` of the record it was computed from.
- An `n1l` record, or a `gone` record, whose `base` is older than the other side's `test` record loses to that test.
- Fixture `lt-placed-tier-merge-n1l-stale`.

---

## Minor

### m1. A `gone` record passes every `MEASURED_SRC` filter

- **Where:** SPEC-LEVEL-TEST §3.1 (`knownTierOf`), §4.4, §5.3 (`retestDue` `areas`), §4.5 type.
- **Problem:**
  - `{ gone: true, src: 'test', at }` has `src` in `MEASURED_SRC` and no `t`.
  - `knownTierOf` then calls `put(a, undefined)`. `undefined !== null` is true, so `Math.max(-1, undefined)` = NaN.
  - `retestDue` lists the area with `placed` undefined.
  - The `prev.t` reads in `placedRecord` do not type-check on the union.
  - `placedRecord`'s comment names a `first` parameter that it does not have.
- **Fix:**
  - define `isMeasured(rec) = !!rec && !('gone' in rec) && MEASURED_SRC.includes(rec.src)` and use it everywhere;
  - drop the `first` comment;
  - add a `gone` case to `lt-prior-one-tier-below` and `lt-retest-offer-gap`.

### m2. A voice "Skip this section" after some takes is undefined

- **Where:** SPEC-LEVEL-TEST §10 ("Skip … leaves the section unmeasured"), §4.3, fixture `lt-skipped-section-not-tested`
  (0 takes only); VoiceLevelTest.tsx:236 (`finishStrand(st)` with the current state).
- **Problem:**
  - Skip finishes the section with its log so far. Under §4.2, those takes count, and misses can give 0 and can lower
    on a re-test.
  - That contradicts §10 and the Ear rule "a skip never lowers".
- **Fix:**
  - a skipped section's run carries `skipped: true`;
  - its log may raise (clean or edge) but never gives 0 and never counts toward the ≥ 2-step lowering;
  - add the case with 2 takes to the fixture.

### m3. The voice resume indexes `runs` by rung position, which breaks when the range changes

- **Where:** SPEC-LEVEL-TEST §7 (The save), §3.3; VoiceLevelTest.tsx:54–62, :99.
- **Problem:**
  - `loadSaved` accepts a save when the family list matches. But `voiceStrands(range)` picks rungs by `itemFits(range)`,
    so a re-measured range can change a section's rungs while its family stays.
  - The saved `st` and `runs` logs then point at other levels.
  - The save also never expires: a test left at the summary in March is offered as "Continue" by a re-test card in May.
- **Fix:**
  - store each run's rung level refs (or `level` in each `log` entry) and drop the save on a mismatch;
  - drop a save older than 1 day, or older than `testsAt.voice`.

### m4. `startTierOf` is counted for the rung's area, not for the areas the start proves; `contentTierOf` arity

- **Where:** SPEC-LEVEL-TEST §3.1 (`put(a, startTierOf(familyOfLevel(r.level), …))`, `contentTierOf(id)`), §12 step 2.
- **Problem:**
  - For a family that spans areas through `LEVEL_HOME` (`voicings`: Harmony, plus `voicings-11` / `-14` in Comping),
    the max tier over all proven levels is put on the area of the rung being read.
  - A T6 Harmony start then counts as Comping known T6, which raises `comp`'s weakest-area start, against m15's intent.
  - §12 step 2 counts per area correctly. §3.1 should match.
  - `contentTierOf` is called with one argument here but with `(level, spec)` in §3.2. Spec-index groups differ in tier
    (`voicings-17`).
- **Fix:**
  - `startTierOf(f, start, area)` = max `contentTierOf(id, spec)` over the proven ids whose `areaOfLevel(id) === area`;
  - state which spec index a family-level start reads (the lowest).

### m5. The voice variants of `measuredStep` and `sectionAreaValue` are not defined

- **Where:** SPEC-LEVEL-TEST §4.1–4.3; voiceLevelTest.ts:36 (`VoiceRung.level` is a number ref).
- **Problem:** both functions call `areaOfLevel(x.rungs[i].level)`, which needs a level id. §4.3 says the voice area is
  the area of `strand.family`, but the functions do not branch on it.
- **Fix:** an `areaOfRung(x, i)` that returns `areaOfFamily(x.family)` for a `VoiceStrand`, used in both functions.

### m6. The `everTicked` writer runs in the path build

- **Where:** SPEC-LEVEL-TEST §6.3 ("Written by the path build (`decoratePath` after `checkStep`, inside one progress
  section)").
- **Problem:** `decoratePath` runs inside the path's render memo (Path.tsx:204 builds the facts there). A progress write
  from inside it is a render side effect, and every render re-enters the progress section.
- **Fix:** `decoratePath` returns the newly ticked ids. One effect, keyed on that list, writes them in a single
  `updateProgress` when the list is non-empty.

### m7. A summary row whose record was kept or removed has no copy

- **Where:** SPEC-LEVEL-TEST §4.6.
- **Problem:**
  - **'keep':** a lower result from 1 step keeps the record, and §4.6 does not say what that row shows.
  - **Gated areas:** "Not placed yet · your practice starts at its first steps" is wrong for an area that opens only
    through placement (the jazz lines at T5, H2 §1.7a). Its practice does not start at all.
- **Fix:**
  - every row shows the record **after** the write ("Placed: Level N");
  - a gated area left unplaced reads "Not placed yet · opens when you place into it" / "עוד לא שובץ · ייפתח כשתשובצו
    אליו", or the row is omitted;
  - add both cases to `lt-summary-one-screen`.

### m8. A family measured in two areas is lowered by one area's "Use the test's", against the other's "Keep"

- **Where:** SPEC-LEVEL-TEST §5.2 (`mergeStarts`: `[…measured.get(f)].some((a) => lowerAreas.has(a))`).
- **Problem:** `voicings` is measured in Harmony and Comping (`LEVEL_HOME`). If the learner chose Keep for Harmony and
  Use for Comping, the whole family is lowered. A family has one `drillStart`, so the Harmony choice is silently
  overridden.
- **Fix:**
  - a family is lowered only when **every** measured area of it is in `lowerAreas` (Keep wins);
  - or the confirm row is per family when a family spans areas;
  - add the fixture case.

### m9. `retestOfferAt` lives in a remote-wins settings key

- **Where:** SPEC-LEVEL-TEST §5.3; SPEC-PLACEMENT §9.4; progress.ts:550 (`courseStart` is one top-level key).
- **Problem:**
  - A stale device's whole-blob push (App.tsx:974) can drop an answered `retestOfferAt`, so the card comes back.
  - `retestDue` also returns `[]` with no `CourseStartState`. A course tested without one (a legacy player who tested
    by Find my level) is never offered a re-test.
- **Fix:**
  - add `courseStart.*.retestOfferAt` to the §5.2 field merger (later ISO per course);
  - in `retestDue`, read a missing `cs` as `{}`;
  - add the case to `lt-retest-card-stays-today`.

### m10. The voice migration needs a range

- **Where:** SPEC-LEVEL-TEST §12 step 2 ("a rung of its own in the current … `voiceStrands`").
- **Problem:** `voiceStrands(range)` depends on the learner's range, which may be unset at the build's first start.
- **Fix:** for the migration, read "has a rung of its own" against `VOICE_TEST_FAMILIES`, independent of range.

### m11. Smaller notes

- §4.2 (`easiest`) is computed over every rung of the area in the section, including rungs this setup cannot measure
  (a mic-blind step). When the easiest is unmeasurable, nothing-proven is always `null`. That is acceptable, but state it.
- The relay's "Any ✓ once shown stays" line says "union-merged and synced". Correct it with M1.
- PLACEMENT §9.1's `earPlacedTiers` returns `t: number | null` but says nothing of `null` with ≥ 2 answers on a first
  test. Writing nothing is the §4.4 behaviour (`'keep'`); say so in the comment.

---

## Missing guard tests (new)

- `lt-ever-ticked-second-device`, `pl-ear-placed-from-rows` (M1)
- `lt-drillstart-sync-max` with the stale-push trace (M2)
- the `comp` case in `lt-stray-miss-not-zero`; a lone-"almost" case (M3)
- `lt-channel-check-alone-miss-no-record`; the no-step case in `lt-channel-check-miss-keeps-area` (M4)
- `lt-first-test-replaces-migrated-seed` and its Ear twin (M5)
- `pl-ear-placed-then-practised` (M6)
- the rebuild assertion in `pl-ear-retest-never-lowers-level` (M7)
- the re-test case in `lt-technique-sub-areas` (M8)
- `lt-placed-tier-merge-n1l-stale` (M9)
- `gone` cases in `lt-prior-one-tier-below` and `lt-retest-offer-gap` (m1)
- the skip-after-2-takes case in `lt-skipped-section-not-tested` (m2)
- `lt-voice-resume-range-changed` (m3)
- the kept-row and gated-area cases in `lt-summary-one-screen` (m7)
- the two-area family case in `lt-retest-confirmed-lower-start` (m8)

## Checked and consistent (no finding)

- **§3.3 budget:** re-enumerated; holds (above).
- **The "almost" edge:** `s.edge` is set only by a second "almost" (levelTest.ts:723) and always lies above `lo`, so
  §4.2's `s.edge === i` matches `strandPlaces` (:757).
- **`timing`:** excluded by `placesArea`, and skipped in §9.6. The item is pushed at placement.ts:621 whether or not
  Rhythm ran, as round 2 said.
- **D18 / A-LT-B-2:** the 20 XP row's conditions match BADGES D18 and A-PM-3 step 5. `lastTestXpAt` and `testsAt` are
  derivable from synced rows, so the `'merge'` class works for them, unlike `everTicked` (M1).
- **PM §3.2 readiness** reads practice trials, not the Elo, so a lower Ear `set` does not touch readiness, as §9.4 says.
- **"Stage {n}"** for family starts matches PM §6.17's Stage word for ladder positions.
- **Copy:** no emoji, and Level 0 reads "Placed: First steps". The confirm-row copy has a k = 1 variant. The re-test
  cards use the course's own verb.
