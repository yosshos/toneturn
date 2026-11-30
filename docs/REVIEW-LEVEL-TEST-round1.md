# Review round 1: SPEC-LEVEL-TEST v2 and SPEC-PLACEMENT v3.1 (2026-11-30)

Independent reviewer. Read: docs/SPEC-LEVEL-TEST.md (v2), docs/SPEC-PLACEMENT.md (v3.1; §3.6, §5, §6, §8, §9),
docs/RELAY-LEVEL-TEST-TO-PM.md. Checked against SPEC-PROGRESS-MODEL (§1, §2.2–2.10, §3.1, §3A.8, §5.0–5.3, §6.15–6.16,
§10.1), SPEC-BADGES (D8, D18, A-PM-3, B6), SPEC-TEACHER-VIEW §4.2, SPEC-DAILY-ALLOCATION (§3.1 "Measured take", §3.2,
§3.6), SPEC-SKILL-MAP §4.3, §4.8, §8.4, SPEC-HOLISTIC-2 §1.3, §1.7, §1.7a, and the code on HEAD (`redesign-v2`):
src/engine/drills/levelTest.ts, src/ui/Drills.tsx 690–712 and 3195–3470, src/engine/voiceLevelTest.ts,
src/ui/VoiceLevelTest.tsx, src/ui/Vocal.tsx 444–458, src/engine/placement.ts, src/engine/courseStart.ts,
src/engine/path.ts 1060–1100, src/engine/ladderFacts.ts 140–184, src/ui/Path.tsx 190–210, src/storage/progress.ts 550–558
and 897.

What I ran:
- **Take budget.** I enumerated every verdict path (clean / almost / not) of `recordTake` / `nextStep` for n = 2…16 and
  every start 0…n − 2. HEAD's budget fails only at **n = 9 from step 0**: step 8 is never offered and never a result.
  §3.3's `strandTakes(n, start)` fixes that, and every other case passes. **The §3.3 claim is correct.**
- **Tier order inside sections.** A throwaway vitest (deleted afterwards) printed each section's rung tiers on HEAD.
  `contentTierOf` is not built yet, so it used the proxy tests/levelTestPaths uses,
  `tierOfRating(techDifficulty(level), course)`. 13 of 35 sections are not in tier order (table in B2).

## Verdict: NOT CLEAN

There are 3 blockers, 11 major findings and 16 minor ones. Most of the take-search, XP and row mechanics line up with
TV §4.2, BADGES D18 and A-PM-3. The problems sit in four places:
- the new per-area tier computation (§3–§4);
- how a re-test or a skipped section can lower `placedTier`;
- migration and sync;
- the 30-day windows.

---

## Blockers

### B1. `sectionTier(onlyArea(x, area), s, …)` indexes the wrong rungs, and the state keeps too little evidence

- **Severity:** blocker
- **Where:** SPEC-LEVEL-TEST §4.2–§4.3

**Problem.**
- `StrandState.lo` and `edge` are indices into the full section (levelTest.ts:690–699). `onlyArea(x, area)` filters the
  rungs, so `x.rungs[s.lo]` inside `sectionTier` then points at a different rung, or past the end of the array.
- Even with the indices fixed, the state holds only `lo`, the highest clean index. In a two-area section, area B's clean
  evidence below `lo` is lost: the clean steps actually played are not recorded.
- The piano `comp` section has 16 rungs over Comping, Solo piano and Harmony (SM §8.4), so this case is common.

**Fix.**
- Add `clean: number[]` to `StrandState`. `recordTake` appends `s.at` on a clean take.
- Define the per-area proof as the max of `rungTier` over the clean rungs whose family maps to the area, plus the edge
  rule for that area's edge rung.
- Drop `onlyArea` from the call, or make it return the index subset.
- Add fixture `lt-placed-tier-two-area-section`: clean steps of area B below `lo` count for B, and `lo` in area A does not
  leak into B.

### B2. Sections are not in tier order, so `sectionStart` and `sectionTier` give nonsense

- **Severity:** blocker
- **Where:** SPEC-LEVEL-TEST §3.2, §4.2

**Problem.**
- `sectionStart` takes the *last* index whose tier ≤ known. `sectionTier` takes the tier of the *highest-index* clean
  rung. Both assume rung tiers rise with the index.
- They do not. Proxy tiers on HEAD:

  | Section | Rungs | Proxy tiers |
  |---|---|---|
  | piano `comp` | 16 | 1,4,3,5,8,2,6,3,8,2,4,4,3,3,2,4 |
  | piano `hands` | 14 | 0,1,2,2,5,2,4,8,8,8,8,7,6,8 |
  | piano `lines` | 13 | 2,4,5,3,6,6,6,8,8,7,8,8,8 |
  | guitar `jazz` | 14 | 2,3,4,5,5,5,6,6,7,5,6,8,7,8 |
  | bass `walk` | 14 | 1,2,2,4,7,5,7,7,6,5,7,8,8,8 |
  | bass `time` | 10 | 0,0,2,2,3,3,5,7,2,3 |
  | drums `reading` | 6 | 2,1,2,2,4,5 |

  Also out of order: piano `touch` and `ear`, guitar `rhythm` and `hands`.
- **The start inverts.** In piano `comp`, known = T2 starts at step 13 (a T3 rung), but known = T4 starts at step 14 (a
  T2 rung).
- **Clean evidence is lost.** In `sectionTier`, a clean T8 at index 4 followed by a clean T6 at index 6 reports T6.

**Fix.**
- **Start:** use `k = (the first index whose tier > known) − 1`, then clamp. Better still, choose the start index by
  tier, not by position.
- **Tier:** take the max tier over the clean rungs (B1).
- **Order:** either require every section to be in tier order, or split mixed sections. Add guard
  `lt-sections-tier-monotone`, run on `contentTierOf` once SM phase 2a lands.
- **Fixtures:** `lt-prior-one-step-below` needs a fixture on a section that is not in tier order.

### B3. Two placement rules: SM §8.4 and SPEC-LEVEL-TEST §4.3

- **Severity:** blocker
- **Where:** SPEC-LEVEL-TEST §4.3, §14; SPEC-SKILL-MAP §8.4; PM §6.16

**Problem.**
- SM §8.4 (binding, with guard SM-LT-1) says: "`placedTier(axis)` = the highest t with ≥ 2 distinct proven exercises at
  tiers ≥ t; one proven exercise alone places nothing."
- SPEC-LEVEL-TEST §4.3 uses the lower median over sections, and a section with nothing proven counts 0.
- The two disagree. Sections T5 and T2 give T2 by the median, and T2 by SM only if two exercises are ≥ T2. A single
  section at T6 gives T6 by the median and nothing by SM.
- PM §6.16 points to "SM §8.4 headers". §14 lists only A-LT-SM-1 (`src`), so a builder of SM phase 2 implements and
  guards the other rule.

**Fix.**
- Add A-LT-SM-2: "SM §8.4 'Placement per axis' is replaced by SPEC-LEVEL-TEST §4.3; SM-LT-1 checks headers only, and
  placement is checked by `lt-placed-tier-*`."
- Add the matching PM §6.16 pointer to the relay.

---

## Major

### M1. Inferred is decided per family, which drops measured rungs and lets mic-only re-tests lower Touch

- **Severity:** major
- **Where:** SPEC-LEVEL-TEST §4.2 `own()`, §4.4

**Problem.**
- `own(i)` rejects a rung whenever its family is in `inferred`. §4.4 puts into `inferred` every family that some *other*
  rung places through `Rung.places`.
- Drums:
  - `d-count` is placed by the `d-read-*` rungs (levelTest.ts:582–585) and by `d-prog-*` (:620–621), so it is inferred.
    The measured first rung of the odd-meter section, `d-count-3` (:619), therefore never counts.
  - The same happens to `d-form-2` (:625), because `d-form` is placed by `d-song-*`.
- Touch by microphone:
  - `control` is inferred once its place passes `MIC_TOUCH_PROVES` (:812). Every touch rung is then dropped, the section
    proves null, and §4.3 counts it as 0.
  - Touch is a MIDI-only area (SM §2.1). So a mic re-test **lowers** a Touch `placedTier` earned on MIDI to 0.

**Fix.**
- Decide "inferred" per rung, not per family. A rung always measures its own level, except where this setup cannot
  measure it: rungs above `MIC_TOUCH_PROVES` by mic, and pedal by mic.
- An area whose sections hold no measurable rung in this test is `NOT_TESTED`, not 0.
- Fixtures:
  - `lt-placed-tier-own-rung-of-placed-family`: `d-count-3` clean counts.
  - `lt-mic-retest-keeps-touch`: a MIDI-earned Touch `placedTier` survives a mic re-test.

### M2. Skipped sections count 0, so a re-test lowers areas that were never played

- **Severity:** major
- **Where:** SPEC-LEVEL-TEST §4.3, §15 Q2; SPEC-PLACEMENT §9.1

**Problem.**
- **Voice.** "Skip this section" (VoiceLevelTest.tsx:237) calls `finishStrand(st)` with 0 takes. Under §4.3 that section
  "was tested and missed" and counts 0. Because a lower result may lower `placedTier` (§5.1), skipping a section on a
  re-test drops the area.
- **Ear.** An area whose skills were all skipped is "covered", since its skills were in `placementSkills`, and it is
  placed at the lowest tier.
- Q2's argument ("it was tested and missed, which is evidence") holds for a "Too hard — next" or a miss. It does not hold
  for a skip with no take.

**Fix.**
- A section with `takes === 0` is `NOT_TESTED` for its areas.
- Ear: an area with no asked skill, where every skill was skipped, unmeasured or derived **because it was skipped**, is
  `NOT_TESTED`. Only "derived after agreement / budget" counts as covered.
- Fixtures: `lt-skipped-section-not-tested` (voice) and `pl-ear-skipped-area-unchanged`.

### M3. `strandTakes(n, start)` cannot reach `nextStep`, because the state does not carry `start`

- **Severity:** major
- **Where:** SPEC-LEVEL-TEST §3.3

**Problem.**
- `nextStep(s, n)` computes `left = strandTakes(n) - s.takes` (levelTest.ts:729), and `StrandState` has no start field.
- With the default parameter, a 9-step section started at 0 still gets 4 takes. The §3.3 fix (which my enumeration
  confirms is the right budget) does not land as written.
- VoiceLevelTest persists `StrandState` in `toneturn.voiceTest.v1`, so the field also has to survive resume.

**Fix.**
- Add `start: number` to `StrandState`, set by `startState(n, prior)`.
- `nextStep` uses `strandTakes(n, s.start)`.
- An old voice save without `start` reads the v1 default.
- `lt-prior-every-step-reachable` must drive `startState` / `advance`, not a hand-passed budget.

### M4. `knownTierOf` treats self-report and seed `placedTier` as measured, so the v1 default start never runs

- **Severity:** major
- **Where:** SPEC-LEVEL-TEST §3.1, §4.5 `src`

**Problem.**
- H2 §1.3 writes `placedTier` from self-report and starts every non-placed learner at T0. §4.5's `src` names these
  `'self'` and `'seed'`.
- `knownTierOf` reads `facts.placedTier[a]` with no `src` filter. The results:
  - with any self or seed value present, "self-report only when nothing else is known" is dead code;
  - with a seed T0, every first test starts at step 0, not v1's step 1. That costs one extra take per section and
    triggers the 5-take case.
- `lt-first-test-default-start` passes only on a fixture that cannot occur.

**Fix.**
- Only `src` ∈ {`test`, `migrated`, `n1l`} counts as measured.
- `self` and `seed` fall to the self-report branch.
- Shown level counts only when non-null.
- State in §4.3 that a first test has no stored `placedTier`. "Absent reads as T0" is a reader rule, not a stored seed.

### M5. The lower-start confirmation and `mergeStarts` cover families this test never measured

- **Severity:** major
- **Where:** SPEC-LEVEL-TEST §5.2

**Problem.**
- `testStart` returns a start for **every** family of the instrument, 1 when unproved (levelTest.ts:762–767).
- So `next < prev` holds for every family absent from this run, for example:
  - steps hidden by the setup: mic, add-ons, bass tuning, drum mic;
  - jazz steps cut by `noJazz`;
  - a different main style (`styleStrand`);
  - a section the learner skipped.
- "Measured families only" is not defined. The summary would list dozens of rows ("This test placed it at Stage 1"), and
  a confirmed "Start at Stage 1" drops a family the test never asked.

**Fix.**
- Define `measured` = the own families of rungs that had a take in this run, minus the per-rung inferred set (M1).
- `mergeStarts` and the confirm rows iterate only `measured`. Every other family keeps `prev`.
- Cap or group the rows per area, so the summary fits one screen.
- Fixture: `lt-retest-untested-family-kept` (jazz family with `noJazz`; no row, start kept).

### M6. The migration seed is dragged to 0 by default starts

- **Severity:** major
- **Where:** SPEC-LEVEL-TEST §12 step 2

**Problem.**
- Every old test saved every family of the instrument (`testStart`), most of them at 1.
- §12 counts "per family f with a `drillStart` entry": `startTierOf(f, 1) ?? 0 = 0`.
- The median per area is therefore mostly 0, even for a learner placed at T5 in the families the test did ask.
- The owner's two calibration accounts are real data for this.

**Fix.** Count only families with start > 1, plus the families that are a rung's own family in the instrument's current
`strandsFor` (they were asked, so 1 means "missed"). Ignore families that were never a rung.

### M7. A migration can overwrite a real test result through "latest epoch wins"

- **Severity:** major
- **Where:** SPEC-LEVEL-TEST §4.5, §12 step 2; SPEC-PLACEMENT §9.6

**Problem.**
- `ax:<course>:store` merges `placedTier` by the latest epoch (SM §4.8).
- Device A finishes a v2 test (src `test`, epoch Monday). Device B first starts the build on Tuesday, before A's ax row
  has reached it. B's check "no `src: 'test'` entry" passes locally, and it writes `migrated` with epoch Tuesday.
- After sync, B's older data wins. The same applies to the Ear §9.6 seed.
- Separately, §4.5 writes `src: { [area]: 'test' }`, which drops the `src` of every untested area.

**Fix.**
- Write the migration with `epoch` = the source test's `completedAt` (instruments: the newest test row's time, or
  `PROGRESS_EPOCH` when unknown), so any real test wins.
- Write `src: { ...prev.src, ...tested }`.
- Consider a per-area epoch.
- Fixture: `lt-migrate-never-overwrites-test` (two devices).

### M8. The 30-day windows read `p.history`, which keeps only 100 rows

- **Severity:** major
- **Where:** SPEC-LEVEL-TEST §5.3 `lastCompleteTestAt`; SPEC-PLACEMENT §9.4 window; BADGES D18

**Problem.**
- `p.history` is trimmed to 100 rows (storage/progress.ts:897; TV built `testsDone` for exactly this reason).
- A learner with more than 100 rows in 30 days (about 3.3 sessions a day) loses the test and `testxp-` rows from the
  window. The re-test card then shows inside the window, and D18 pays a second 20 XP.

**Fix.**
- Add rebuilt fields `testsAt: Partial<Record<CourseId, string>>` (the latest complete test) and `testXpAt` (the latest
  award), set by `applyResult` like `testsDone` and classed `'rebuilt'`.
- `retestDue`, `earRetestDue` and D18's writer read them.
- Relay the D18 part to BADGES.
- Fixture: `lt-retest-window-past-100-rows`.

### M9. The first steps still get a ✓ from the test

- **Severity:** major
- **Where:** SPEC-LEVEL-TEST §6.2 (checkStep)

**Problem.**
- §6.2 has `playsPastFirstSteps` read `placedBy` where it read `tests`.
- `checkStep` then still returns `'tested'` with "✓ you already play past the first steps" (path.ts:1083). That is a ✓
  derived from a test placement (k-first, g-first and similar are themselves inferred families, §4.4).
- This contradicts "Never a ✓" and PM §1's "Placed … never means a level reached".

**Fix.**
- When the evidence is only `placedBy`, return `'placed'` for first-step families.
- Keep `'tested'` / the ✓ only when `facts.steps` (own takes) show a later step.
- Remove the ✓ glyph from the string (house rule).
- Fixture: `lt-first-steps-placed-not-ticked`.

### M10. The re-test card fires for areas the test cannot place

- **Severity:** major
- **Where:** SPEC-LEVEL-TEST §5.3 `retestDue`; SPEC-PLACEMENT §9.4

**Problem.**
- `areas` is "the course's counted areas". This includes:
  - areas no section tests: voice vibrato, range and scat, which are `NOT_TESTED` and absent (read as T0);
  - Touch on a mic-only setup.
- If `placed` is filled with the T0 reading, the card says the playing "moved past where the test placed you" as soon as
  the area reaches Level 2. The re-test cannot change that area, so the card returns every 30 days.

**Fix.**
- Pass only areas with `src` ∈ {`test`, `migrated`} that have a measurable section in the current setup's `strandsFor` /
  `voiceStrands`.
- Never substitute T0 for an absent value.
- Fixture: `lt-retest-offer-untestable-area`.

### M11. A voice test with 0 takes writes an invalid row, and there is no take counter

- **Severity:** major
- **Where:** SPEC-LEVEL-TEST §7 voice column, §14 A-LT-TV-1

**Problem.**
- The voice summary is reachable with every section skipped (0 takes). §7 then writes `total` = min(0, 50) = 0.
- That breaks the server CHECK (`total` 1..50, TV §4.3) and TV's "0 takes, no row". D18 already says 0 takes pays no
  award.
- VoiceLevelTest has no take count: its `take` state also increments per section and on resume (VoiceLevelTest.tsx:152,
  :131). So "takes" is undefined.

**Fix.**
- Count `onTake` calls and store them in `Saved`.
- With 0 takes, `onDone` writes no row, no `test-xp` and no placement (M2).
- `total` = min(takes, 50) otherwise. Pass `clean` too, as `testResult(course, takes, clean, complete)` does.

---

## Minor

### m1. The channel checks have no state, no tier and the wrong line numbers

- **Where:** SPEC-LEVEL-TEST §4.3

**Problem.**
- The by-ear and at-sight checks are said to be "sections of one step". They have no `StrandState` and are not in
  `placed.current` (Drills.tsx:3418–3427).
- The tier of the generated check drill (`earCheckDrill` / `sightCheckDrill` at `places[family] ?? 1`) is not defined.
- The line reference "Drills.tsx:3267–3279" is wrong: the checks are at :3274–3286.

**Fix.**
- Define the rung tier as `contentTierOf` of the check's level.
- clean → that tier; not or "Too hard" → 0.
- Record the checks into the runs list with a one-step state.

### m2. Voice needs its own variants of the prior and tier functions

- **Where:** SPEC-LEVEL-TEST §3.1, §4.2, §5.2

**Problem.**
- `VoiceStrand` rungs carry a numeric `level` (a ref), not a level id, and `familyOfLevel` does not apply.
- Saved voice starts are shifted by `before` (`savedVoiceStart`, voiceLevelTest.ts:151). So
  `startTierOf(f, start)` = `levelIdOf(f, start − 1)` names the wrong vocal level.

**Fix.**
- Specify voice variants: `knownTierOf` and `sectionTier` take `VoiceStrand`, and the family is `strand.family`.
- Use `voiceStartNow` in `startTierOf`, and for the Stage numbers in the voice confirm rows.

### m3. A lower `placedTier` sits beside a kept higher start

- **Where:** SPEC-LEVEL-TEST §5.1; SPEC-PLACEMENT §9.4–§9.5

**Problem.**
- When the learner keeps the higher `drillStart`, the "Placed" steps stay (`nextStep` skips them), while entry falls to
  the lowered `placedTier`. The path and the planner then disagree.
- For Ear, which has no `drillStart`, nothing says what happens to persisted `placedBy` entries above a lowered
  `placedTier`.

**Fix.**
- State the accepted divergence, or cap the lowering at the tier of the kept starts.
- For Ear, say a re-test recomputes `placedBy` for its re-tested skills from the new `low`. Placed only, never a closed
  step.

### m4. Instrument `placedBy` is derived, not stored

- **Where:** SPEC-LEVEL-TEST §6.1, §12 step 3

**Problem.**
- The instrument `tech:*` / `vocal:*` "tested" facts are derived at render from `drillStart` (Path.tsx:204;
  ladderFacts.ts:166, with `at` = render time). They are never persisted.
- Persisted `pathFacts.tests` holds only unit test-outs (App.tsx:2898). So:
  - "(the test's time)" is not available;
  - §12 step 3 moves nothing;
  - a confirmed lower start removes `placedBy` automatically.
- The Ear `placedBy` (§9.5) is persisted (where? `settings.pathFacts`, LWW per key).

**Fix.** Say that `placedBy` for ladders is derived from `drillStart`, drop or reword step 3, and name the Ear store and
its merge.

### m5. A-LT-H2-1 is incomplete

- **Where:** SPEC-LEVEL-TEST §14

**Problem.**
- H2 §1.7a ("the tier-wide entry ceiling never falls (except through the placement correction)") and the §1.7 summary
  (H2:310, "falling only through the placedTier correction") also need the amendment.
- Unstated:
  - whether a test write restarts the N1L and tempo-correction counts ("since the last drop");
  - whether a lowered re-test counts as "a `placedTier` drop" for the no-easier-session exemption.

**Fix.** Extend A-LT-H2-1. A test write restarts both counts; a lowering is a drop for the exemptions.

### m6. Wrong section references

- **Where:** SPEC-LEVEL-TEST §4.5, §5.1, §7
- **Problem:** "§13, A-LT-SM-1", "§13 A-LT-H2-1" and "(§13, A-LT-TV-1)" all point to §13. The amendments are in §14.
- **Fix:** change them to §14.

### m7. Uncounted areas get a placement

- **Where:** SPEC-LEVEL-TEST §4.3
- **Problem:** Repertoire and other uncounted areas get an `areaPlacedTier` (for example the classical style strand).
  SM §8.4 says Repertoire rungs place nothing.
- **Fix:** restrict areas to the course's ranked axes.

### m8. The relay and SPEC-PLACEMENT disagree on the down trigger

- **Where:** RELAY "Re-test triggers"; SPEC-PLACEMENT §9.4

**Problem.**
- The relay says only the upward trigger ships until current form exists. PLACEMENT §9.4 ships an Ear down trigger from
  the internal Elo median, with fixture `pl-ear-retest-offer` asserting it.
- PM §1 names Ear current form as EI §4.4.

**Fix.**
- Scope the relay line to instruments and voice.
- Base Ear `down` on EI §4.4 current form, or state that the Elo is read internally only (PM §2.6 reader list).
- Define "since the area's last placement" (per skill: its last `set`).

### m9. `earPlacedTiers` has the wrong signature and contradicts its own bullet

- **Where:** SPEC-PLACEMENT §9.1

**Problem.**
- `earPlacedTiers(results)` cannot tell "covered" from "not in the test": `placementResults` drops skipped and unmeasured
  skills (placement.ts:607).
- Its comment ("null → NOT_TESTED") contradicts the bullet that says an all-derived area goes to the lowest tier.

**Fix.** Make the signature `earPlacedTiers(results, skills, skipped)` and state both cases in the code comment.

### m10. Priors replace the area's live estimate

- **Where:** SPEC-PLACEMENT §3.6, §9.2

**Problem.**
- In `planPlacement`, `opts.priors?.[k]` wins over the area's live estimate for follows (placement.ts:490).
- With §9.2's self-report fallback, every skill of a first Ear test gets a prior. The follow and cross-area logic, the 950
  start and the −100 discount then stop applying.
- This contradicts "A first test with no data keeps 950", unless a self-report counts as data, which neither spec says.

**Fix.**
- Apply priors to each area's anchor (and own skills) only. Follows keep the in-test estimate.
- Say explicitly whether a self-report alone makes a test "with data".

### m11. The Ear migration loses rows past the history window

- **Where:** SPEC-PLACEMENT §9.6
- **Problem:** "The latest `placement` row's `set` items" is gone after 100 newer rows.
- **Fix:** fall back to the latest `set` `RatingEvent`s per skill (they carry `setN`).

### m12. Copy breaks house rules

- **Where:** SPEC-LEVEL-TEST §5.3, §6.2, §4.5

**Problem.**
- The re-test card says "Your playing" / "הנגינה שלכם" and "about 8 minutes" for voice too. The voice test says about
  15 minutes (VoiceLevelTest.tsx:18).
- "Play it to confirm" is shown on Ear and voice steps.
- "Placed: Level 0" must render as "First steps" (`placedLabel`, PM §1.1 and no discouraging zeros).
- The summary header "Your level is set" / "הרמה שלך נקבעה" (Drills.tsx:3211, :3224) contradicts "never a level
  reached". PM §6.15 renames it; LT should point there.

**Fix.**
- Use course-specific verbs: sing / answer / play.
- Voice card: "about 15 minutes".
- State the Level 0 label.
- Point to PM §6.15.

### m13. Leaving at the voice summary loses the test

- **Where:** SPEC-LEVEL-TEST §7 ("a left test resumes")
- **Problem:** `finishStrand` calls `clearSaved()` before `setSummary` (VoiceLevelTest.tsx:145). Leaving at the summary
  therefore loses the test: no row and no resume. This breaks the never-lose-progress rule.
- **Fix:** keep the save until `onDone`, and resume to the summary.

### m14. Settings sync can lower a kept start

- **Where:** SPEC-LEVEL-TEST §5.2
- **Problem:** `drillStart` is one settings key merged last-writer-wins (`mergeCloudSettings`, storage/progress.ts:551).
  A stale device's merge can lower a kept start that `mergeStarts` meant to protect.
- **Fix:**
  - Merge `drillStart` by max per family.
  - Carry confirmed lowers as `{family: {v, lowerAt}}`.
  - Or record the edge as accepted.

### m15. Placed steps on the Ear path

- **Where:** SPEC-LEVEL-TEST §6.2; SPEC-PLACEMENT §9.5
- **Problem:** Ear segments draw "the next open path steps" through `nextForBlock` (DA §3.6, workout2.ts:946), not the
  path's `nextStep`. It is not said whether placed steps are skipped there.
- **Fix:** name `nextForBlock` beside `nextStep`.

### m16. Missing guard fixtures and one ambiguous one

- **Where:** SPEC-LEVEL-TEST §13; SPEC-PLACEMENT §9.7

**Problem.** Fixtures are missing for these findings:
- B1: two-area section;
- B2: tier order;
- M1: `d-count-3`; mic Touch;
- M2: skipped section; Ear skipped area;
- M3: the `start` field in the state;
- M5: an untested family is kept;
- M7: two-device migration;
- M8: more than 100 rows;
- M9: first steps;
- M10: untestable area;
- M11: a voice test with 0 takes;
- m10: priors on follows.

Separately, `lt-prior-one-step-below`'s "index of the hardest rung ≤ known − 1" can be read two ways.

**Fix.** Add the fixtures and reword that one: "(index of the hardest rung with tier ≤ known) − 1".

---

## Checked and consistent (no finding)

- **§7 against TV §4.2, BADGES D18 and A-PM-3.** The test-only takes match: Drills.tsx:3358–3359 and :3423–3424 are the
  right sites. So do `onTestEnd`, `testResult`, the session ids and D18's `testxp-<course>-<yyyymmdd>` row (kind
  `reward`).
- **Stale texts covered by the amendments.** BADGES D8, §2.4, B6 (d) and step 5 still say "voice writes no row", and TV
  step 5 says the same; A-LT-B-1 and A-LT-TV-1 cover all of them.
- **Code citations.** These match HEAD:
  - levelTest.ts:712, :751–821, :775;
  - Drills.tsx:703, :3268, :3333;
  - Vocal.tsx:450;
  - voiceLevelTest.ts:87;
  - courseStart.ts:13, :219;
  - placement.ts:644–646, :702, :716, :725.
- **DA's placed current unit.** "Lag 0 until the first measured take" and "test takes are never measured takes" match DA
  §3.1 and §3.6.
