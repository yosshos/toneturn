# Review round 2: SPEC-LEVEL-TEST v2.1 and SPEC-PLACEMENT v3.2 (2026-11-30)

Independent reviewer. Read: docs/SPEC-LEVEL-TEST.md (v2.1), docs/SPEC-PLACEMENT.md (v3.2; §3.6, §5, §6, §8, §9),
docs/RELAY-LEVEL-TEST-TO-PM.md and docs/REVIEW-LEVEL-TEST-round1.md. Checked against SPEC-PROGRESS-MODEL (§2.2, §2.3,
§5.0–5.3), SPEC-HOLISTIC-2 (§1.3, §1.7a), SPEC-BADGES (D18, A-PM-3, B6), SPEC-TEACHER-VIEW §4.2 step 5,
SPEC-DAILY-ALLOCATION (§3.2, Q17), SPEC-SKILL-MAP (§2, §3.1, §3.6, §4.3, §4.8, §8.4) and the code on HEAD
(`redesign-v2`): src/engine/drills/levelTest.ts 140–160, 560–825; src/ui/Drills.tsx 685–707, 3195–3440;
src/engine/voiceLevelTest.ts; src/ui/VoiceLevelTest.tsx; src/engine/placement.ts 455–520, 595–625;
src/engine/courseStart.ts; src/engine/path.ts 987–1127; src/engine/ladderFacts.ts 148–187; src/engine/channelPlan.ts
245–315; src/engine/rating.ts 99–104; src/storage/sync.ts; src/storage/progress.ts 550–558.

What I ran:
- **Take budget (§3.3).** A throwaway enumeration (deleted afterwards) of `startState` / `recordTake` / `nextStep` with
  the v2.1 `strandTakes(n, start)` and `s.start`. For n = 2…16 and every start 0…n − 1, every step is offered and every
  final `lo` (−1…n − 1) is reachable; the maximum is 5 takes. **The §3.3 claim holds.**
- **`sectionStart` (§3.2)** on the `lt-prior-out-of-order-section` tier list: known T2 → index 0 (T1), known T4 →
  index 2 (T3). **The fixture is right.**

## Verdict: NOT CLEAN

Most round-1 findings are fixed (table below). The fixes leave or introduce 1 blocker, 9 major findings and 17 minor
ones. The main problems:
- the snapping of a "nothing proven" result places into areas that start high;
- several paths still let a test give, or a re-test take away, an Ear ✓;
- the per-area median is dragged to 0 by stray steps and the channel checks;
- the voice resume, the `drillStartLowered` merge and the re-test card's window cannot be built as written.

---

## Round-1 findings: status

| R1 | Status | Note |
|---|---|---|
| B1 | Fixed | `log` + `sectionAreaTier`. New issue: the wrong family is used for the axis (M3 below). |
| B2 | Fixed | The start and the result are on tiers; `lt-start-rule-every-section`; sorting deferred to Q3. |
| B3 | Fixed | A-LT-SM-2; relay §6.16 line. |
| M1 | Fixed | Per step. A microphone excludes the whole Touch axis, which is stricter than round 1 asked; acceptable. |
| M2 | Fixed for voice and the Ear skip. One new hole: Ear `timing` (M7 below). |
| M3 | Fixed | `start` in the state; enumeration passes. |
| M4 | Fixed for instruments. The Ear twin is open (m14 below). |
| M5 | Fixed | `measured`, one row per area. |
| M6 | Fixed | Starts > 1 only (an accepted upward bias, m11 below). |
| M7 | Fixed | Source-class merge. |
| M8 | Fixed | `testsAt` / `lastTestXpAt`; A-LT-TV-2, A-LT-B-2. |
| M9 | Fixed for ladders. **Not fixed for Ear** (M4 below). |
| M10 | Fixed in principle. N1L records are left out, and the voice examples are not areas (m1, m2 below). |
| M11 | Fixed | |
| m1 | Partly fixed | The checks are now sections, but their level formula is wrong and their weight is too high (M2 below). |
| m2–m12, m15, m16 | Fixed | m12: one voice copy issue remains (m16 below). |
| m13 | Partly fixed | The resume loses the earlier sections' evidence (M6 below). |
| m14 | Partly fixed | `drillStartLowered`'s merge cannot be built as written (M8 below). |

---

## Blocker

### B1. A "nothing proven" result snaps **up** into an area's first tier, placing a learner who failed into an area that starts high

- **Severity:** blocker
- **Where:** SPEC-LEVEL-TEST §4.3 (the "Nothing proven gives Level 0" bullet, `lt-placed-tier-median`,
  `lt-placed-tier-snaps-to-content`); SPEC-PLACEMENT §9.1 (`earTierOfRating` "the lowest content-bearing tier when none
  is"); H2 §1.3 (H2:103), §1.7a (H2:363).

**Problem.**
- §4.3 says every measured section at 0 "gives 0, snapped to the lowest non-empty tier". H2:103 snaps *up* to the
  lowest non-empty tier when no tier lies below.
- H2:363 names areas whose first non-empty tier is far up: piano arpeggios at T3, the line-jazz areas at T5. Such an
  area "opens only through placement (the learner places into it)".
- So a learner who misses every step of the jazz-lines section gets Improvisation `placedTier` = T5, entry T6.
  That opens the very area H2 keeps closed, at a tier the learner just failed. A re-test can also *raise* an area this
  way, after misses only.
- Over-placement is the costly direction: N1L needs ≥ 24 cold attempts on ≥ 8 days, about 13 practice days.
- The spec contradicts itself:
  - `lt-placed-tier-median` asserts "all measured sections 0 → 0";
  - the bullet and `lt-placed-tier-snaps-to-content` give the lowest non-empty tier.
- Ear has the same gap: "below every anchor" returns the lowest content-bearing tier.

**Fix.**
- A result of 0 that would snap up (the area has no content at T0) writes **no record**: the area stays absent, and
  absent is H2's reader rule, which does not open a far-above area through H2:363.
- Or store `t: 0` unsnapped with a "nothing proven" mark that H2 §1.7a does not count as "placed into".
- Snap only downward, and only for proven values > 0.
- Same in §9.1: a set rating below the area's first anchor writes no record.
- Fixtures:
  - `lt-nothing-proven-high-first-tier`: jazz lines all missed → no Improvisation record, area not opened;
  - `pl-ear-below-first-anchor-no-record`;
  - fix `lt-placed-tier-median` to match.

---

## Major

### M1. "Almost" earns a tier when `drillStart` earns nothing, so a single "almost" over-places

- **Severity:** major
- **Where:** SPEC-LEVEL-TEST §4.2 (`sectionAreaTier`), §2 rule 4.

**Problem.**
- `sectionAreaTier` credits `rungTier − 1` for any step whose log holds an "almost" and no clean take.
- The engine gives an "almost" one retry (`recordTake`, levelTest.ts:722). The log `[almost, not]` (the retry
  missed) therefore credits tier − 1, while `strandPlaces` proves nothing: no `lo`, no `edge`.
- The same happens for an "almost" on the last take of the budget, which never gets its retry.
- Rule 4's own wording places one level below only for a step played "almost" **twice**.
- So `placedTier` is more generous than `drillStart` on the same evidence, and in tier units, a much larger step than
  one level.

**Fix.**
- Credit tier − 1 only when the step's log holds two "almost" verdicts (`s.edge === i`).
- `[almost, not]` and a lone trailing "almost" prove nothing at that step.
- Fixture `lt-almost-then-miss-proves-nothing`.

### M2. Stray steps and the channel checks drag the area median to 0

- **Severity:** major
- **Where:** SPEC-LEVEL-TEST §4.1 (channel checks), §4.2, §4.3; Drills.tsx:3277–3285; channelPlan.ts:304–315.

**Problem.**
1. **A miss alone counts as "measured, nothing proven".** In a multi-area section, an area is often measured by one
   or two visited steps. Examples:
   - piano `comp`: Solo piano by `accomp-3`, Harmony by `voicings-6`;
   - drums `reading` holds `d-first-7`.

   When the bisection's only visit to that area's step is a miss above the learner's edge, the section counts **0** for
   the area. A miss at T6 is evidence of "not T6", not of "T0".
2. **The lower median of two values is their minimum.** Every area with exactly two sections therefore takes its worse
   section.
   - The channel checks add a second "section" to By ear and Sight-reading.
   - They are deliberately fresh (`ear-fresh`, `page-sight`), and §4.1 scores "not / Too hard → 0".
   - So one missed fresh phrase sets By ear to Level 0, whatever the ear section proved. On a re-test this **lowers**
     `placedTier` (§5.1).
3. **The check's level is mis-stated.** §4.1 says the level is `levelIdOf(family, places[family] ?? 1)`. The code
   differs:
   - `earCheckDrill` uses index `level − 2` and then searches *downward* for an unseen item (channelPlan.ts:308–309,
     253ff.);
   - `sightCheckDrill` uses `currentLevel(…, items)` − 1, which depends on practice state.

   The spec's tier is that of the start level, one above what was proven, so a clean check over-credits.

**Fix.**
- A section counts 0 for an area only when it missed that area's **lowest-tier** step in the section. Otherwise a
  section with misses only gives `null` for that area.
- Count the channel checks as evidence inside their area's section, not as a section of their own: a clean check can
  raise the area, and a missed check counts nothing. If they stay sections, never let a one-take check be one of only
  two values.
- The check rung's level is the generated drill's own level (`drill.spec` → level id), not a formula.
- Fixtures:
  - `lt-stray-miss-not-zero`;
  - `lt-channel-check-miss-keeps-area`;
  - `lt-channel-check-level-is-drill-level`.

### M3. The area of a step reads the raw family and ignores SM's `LEVEL_HOME`

- **Severity:** major
- **Where:** SPEC-LEVEL-TEST §3.1 (`knownTierOf`), §4.1 (`measuredStep`), §4.2, §5.2 (`mergeStarts`, rows), §12 step 2;
  SM §3.6.

**Problem.**
- SM §3.6 moves levels to another family "for axis, listing, snapshot and **level-test purposes**" (`LEVEL_HOME`).
- SM §8.4's header counts use family map + `LEVEL_HOME`.
- Every LT formula uses `axisOfFamily(familyOfLevel(r.level))`. On HEAD this misfiles three rungs:
  - `voicings-11` and `voicings-14` (levelTest.ts:151, :156) go to Harmony instead of Comping;
  - `d-first-7` (:580) goes to Rudiments instead of Sight-reading.
- The piano `comp` split is then not SM's Comping 7 / Solo 6 / Harmony 2.
- `mergeStarts` needs the raw family for the `drillStart` key, but the area for `lowerAreas`. The spec uses one
  `axisOfFamily(f)` for both.

**Fix.**
- Define `areaOfLevel(levelId) = axisOfFamily(LEVEL_HOME[levelId] ?? familyOfLevel(levelId))` and use it wherever an
  area is read (§3.1, §4.1, §4.2, the confirm rows, §12).
- Keep the raw family for `drillStart` keys only.
- `mergeStarts`'s `lower` reads the area of the family's measured levels.
- Fixture `lt-level-home-area` (`voicings-11` counts for Comping; `d-first-7` for Sight-reading).

### M4. Ear: a placement still gives a ✓ through `checkStep`'s rating path, and neither spec amends it

- **Severity:** major
- **Where:** SPEC-PLACEMENT §8 item 3, §9.5, §6.4; SPEC-LEVEL-TEST §6.2 (covers path.ts:1080 / :1083 only);
  path.ts:1101–1126.

**Problem.**
- For an Ear topic step, `checkStep` reads `pl = placed(events, skill)`, the last `set` that is not derived. It then:
  - lifts the P2 ceiling to `pl.r − 100` (:1107);
  - **waives the repetitions rule** (`if (!pl && …)`, :1110);
  - returns `'tested'` with "✓ from your level test" (:1123–1124).
- With the test events out of `subEvidence` (PM §847), one right *practice* answer plus the placement `set` still ticks
  a step: "✓ from your level test and 1 right answers". The test is what supplies the ✓.
- PLACEMENT says "a placement gives no ✓" and that placed steps are "Placed". But §9.5 sends the status to LT §6.2,
  which names only the ladder branch (path.ts:1080). The topic-step branch is unchanged.

**Fix.**
- In `checkStep`'s topic branch, a `set` no longer waives repetitions or lifts the ceiling, and the "✓ from your level
  test" strings go.
- A step in `placedBy` returns `'placed'` (new `CheckVerdict` state), for topic steps as for ladders.
- Name path.ts:1101–1126 in PLACEMENT §9.5.
- Fixture `pl-ear-no-tick-from-set` (a placement plus one right practice answer → `'placed'`, never `'tested'`).

### M5. Ear: a lower re-test lowers the internal ratings, and live ✓s fall with them

- **Severity:** major
- **Where:** SPEC-PLACEMENT §9.4 ("Never … a closed step or a ✓"), §5; rating.ts:101–104; path.ts:1091–1100.

**Problem.**
- A re-test writes new `set` events, and `rate()` *replaces* `r` with the set value (rating.ts:104).
- `checkStep`'s ✓ for topic steps is computed at render from `frontierOf` → `P = expected(F, difficulty)`, with
  `P < 0.85 → null`. A unit test-out ✓ is also withdrawn at `P < 0.7` (:1097).
- So a re-test that places lower un-ticks every topic ✓ whose P falls below the threshold. That is a re-test lowering
  a ✓, which §9.4 and `pl-ear-retest-never-lowers-level` forbid.
- The fixture checks only "closed steps", not the rating-derived ✓.

**Fix.** Pick one:
- (a) A re-test's `set` never lowers a skill whose rating is `measured`: `set = max(current r, test rating)`. The lower
  result goes only into `placedTier`, which §9.1 computes from the test's own set ratings before this clamp.
- (b) Freeze the ✓s present at the re-test into `pathFacts.steps` before writing the sets.

Then extend `pl-ear-retest-never-lowers-level` to assert that the rating-derived ✓s and the unit test-out ✓s are
unchanged.

### M6. The voice resume keeps only the current section's state, so a resumed test loses the earlier sections' evidence

- **Severity:** major
- **Where:** SPEC-LEVEL-TEST §3.3 ("Old saves"), §7 (voice "Counting" / "Leaving"); VoiceLevelTest.tsx:54–60, :126–131.

**Problem.**
- `Saved` holds `si`, the **current** `st`, `starts` and `take`. v2.1 adds `takes`, `clean` and `summary`.
- `placedTier` (§4.3) needs every section's `StrandState.log` (`runs`). After a resume, sections 0…si − 1 survive only
  as `starts`, which carry no log, no `takes` and no verdicts.
- So a learner who leaves after section 3 and resumes gets no area value for sections 1–3. Those areas become
  `NOT_TESTED` and keep a stale record, or, if a builder falls back to `lo` / `edge`, a different rule.
- `lt-voice-take-counter-resume` checks only the counter and the summary.

**Fix.**
- `Saved.runs: { family: string; st: StrandState }[]`: each finished section's final state, appended by `finishStrand`.
- `onDone` computes `placedTier` from `runs`.
- An old save without `runs` reads its finished sections as `null`, never 0.
- Extend `lt-voice-take-counter-resume`: the placement after a resume equals the placement without one.

### M7. Ear: the `timing` result derived from the rhythm-reading taps places Rhythm even when the Rhythm section was skipped

- **Severity:** major
- **Where:** SPEC-PLACEMENT §9.1 (`earAreaSetRating`, `earPlacedTiers`), §9.6; placement.ts:612–622.

**Problem.**
- `placementResults` pushes a `timing` item computed from the rhythm-reading taps, with `derived: false`,
  `asked: taps.length` and `n: PLACEMENT_EVIDENCE.own`. It does so whether or not the Rhythm section ran.
- `timing` is a **Rhythm** skill (SM §2.6); rhythm-reading is Sight-reading.
- §9.1 counts it as an asked Rhythm skill. So:
  - a skipped Rhythm section is still placed;
  - it can be **lowered** from Sight-reading answers, against "a skip never lowers";
  - in a test that did run Rhythm, the value is not Rhythm's own evidence.
- §9.6's "`setN ≥ follow` = asked" counts it again in the migration.

**Fix.**
- Exclude the tap-derived `timing` item from `earAreaSetRating`: mark it `derived` for placement, or give it its own
  flag.
- `timing` counts only when its own questions were asked.
- Fixture `pl-ear-timing-from-taps-not-rhythm` (Rhythm skipped, reading asked → Rhythm `NOT_TESTED`).

### M8. `drillStartLowered`'s merge rule needs a time that `drillStart` does not have

- **Severity:** major
- **Where:** SPEC-LEVEL-TEST §5.2 (Sync, m14), fixture `lt-drillstart-sync-max`; progress.ts:550–551.

**Problem.**
- The merge sets the family to `v` "unless the other side's `drillStart` rose after that `at` (a later test)".
- `drillStart` is a bare number map. Nothing records when a value rose, so "rose after `at`" cannot be computed.
- Also, `mergeCloudSettings` is remote-wins per top-level key (`{ ...local, ...remote }`). The spec does not say
  where the new per-family merge for `drillStart` and `drillStartLowered` is added.

**Fix.**
- Compare with the durable course time: the lower holds unless `testsAt[courseOfFamily(f)] > lowered.at` on the side
  whose `drillStart[f] > v`.
- Or store `drillStartAt: Partial<Record<FamilyId, string>>`, written by every test write.
- Name the change: `mergeCloudSettings` gains a field merger for `drillStart` (max per family) and `drillStartLowered`
  (later `at`), like `DEVICE_SETTINGS`' special case.
- Extend `lt-drillstart-sync-max` with that time.

### M9. The re-test card's window is written "when the card is shown", so the card vanishes on its next render

- **Severity:** major
- **Where:** SPEC-LEVEL-TEST §5.3 (`retestDue`, `retestOfferAt`); SPEC-PLACEMENT §9.4 (Window).

**Problem.**
- `retestDue` returns `[]` while `retestOfferAt` is under 30 days old, and `retestOfferAt` is written when the card
  is shown. Path and Today re-render, so the first render writes the field and the next one hides the card.
- The learner cannot reliably tap "Test now", and "Not now needs no extra field" relies on this.

**Fix.**
- Write `retestOfferAt` on "Not now", on "Test now", or when the day ends with the card unanswered.
- Or have `retestDue` ignore an offer made today: `daysBetween ≥ 1`.
- Fixture `lt-retest-card-stays-today`.

---

## Minor

### m1. The re-test area list drops `n1l` records

- **Where:** SPEC-LEVEL-TEST §5.3 (`areas` comment); SPEC-PLACEMENT §9.4.
- **Problem:** `areas` takes only `src` 'test' or 'migrated', while §3.1 `MEASURED_SRC` includes `n1l`. Once N1L
  corrects an area, its re-test card never fires again, even after the learner climbs two tiers.
- **Fix:** use `MEASURED_SRC` in both. Add the case to `lt-retest-offer-gap`.

### m2. The voice "untestable areas" are item kinds, not areas

- **Where:** SPEC-LEVEL-TEST §4.3 `NOT_TESTED`, §11 (Voice), fixture `lt-retest-offer-untestable-area`.
- **Problem:** vibrato, range and scat are item kinds. The voice areas (SM §2.5) are Pitch, Time, Range & agility,
  Harmony, Sight-reading and Improvisation, and each has a section: v-agility / v-runs / v-breath; v-part; v-sight;
  v-impro.
- **Fix:** name real cases (for example Improvisation when no `ONE_TAKE_SCAT` item fits the range), or drop the voice
  examples.

### m3. The summary no longer fits one screen

- **Where:** SPEC-LEVEL-TEST §4.5, §5.2, `lt-confirm-rows-per-area`; Drills.tsx:3384–3407.
- **Problem:** the summary keeps HEAD's per-family list (every family with a start > 1, dozens on drums or bass). On
  top of it come the per-area "Placed" rows and up to one confirm row per area with two buttons.
- **Fix:** specify the layout:
  - one row per area: "Placed: Level N", with an inline Keep / Use toggle when it applies;
  - the family starts folded behind "Details";
  - the fixture asserts the folded state.

### m4. The `onDone` signatures and the run list are unspecified

- **Where:** SPEC-LEVEL-TEST §4.3, §4.5, §5.2; Drills.tsx:3272, :3321, :702; VoiceLevelTest.tsx:99, :218.
- **Problem:**
  - `placed.current` keeps only `places`, not `{x, s}`.
  - `onDone(start)` and `onDone(starts)` carry only starts. They lack the runs, the setup, the `measured` set and the
    learner's `lowerAreas` choice, all of which §4.3 and §5.2 need at Done.
- **Fix:**
  - `finishStrand` pushes `{ x: strand, s }` (and the checks, §4.1);
  - `onDone(result: { starts, runs, setup, lowerAreas, takes, clean })` for both screens.

### m5. `Setup` is undefined

- **Where:** SPEC-LEVEL-TEST §4.1.
- **Problem:** `measuredStep(…, setup)` reads `setup.byMic`, which the spec never defines. HEAD has two different
  tests:
  - Drills.tsx:3238 `inputSource(inputKindOf(inst)).src !== 'midi'`;
  - :3324 `inputSource('keys')… && inst === 'piano'`.
- **Fix:** define `Setup = { byMic: boolean }` from the :3238 expression, captured at Start, and say whether drum
  microphones set it.

### m6. Nothing writes `src: 'seed'`

- **Where:** SPEC-LEVEL-TEST §4.5.
- **Problem:** §4.5 ranks `seed` (class 0), but §4.3 says H2's T0 is a reader rule, never stored. No writer of
  `seed` is named.
- **Fix:** name the writer (PM §3A.4's cross-course seed?), or drop the value.

### m7. `lastTestXpAt` and `testsAt` use different formats

- **Where:** SPEC-LEVEL-TEST §5.3, A-LT-TV-2.
- **Problem:** `lastTestXpAt` is "its day" (`yyyymmdd` from the session id), while `testsAt` is an ISO `completedAt`.
  Both go through `daysBetween`.
- **Fix:** store the `test-xp` row's `completedAt` (ISO) in both.

### m8. Ear XP and the row have no "≥ 1 answer" condition

- **Where:** SPEC-PLACEMENT §9.3 (XP row).
- **Problem:** §9.1 writes `placedTier` only with ≥ 1 answer, and A-LT-B-2 pays only "a complete test with ≥ 1 take".
  §9.3 pays whenever the window allows, so a Find my level with every section skipped still pays 20 XP.
- **Fix:** add "with ≥ 1 non-skipped answer" to §9.3's XP and placement rows. Add the case to `pl-ear-test-row-and-xp`.

### m9. The Ear `placedBy` sync claim is false

- **Where:** SPEC-PLACEMENT §9.5 (Store).
- **Problem:** `settings.pathFacts` is one top-level key, and `mergeCloudSettings` is remote-wins per key
  (progress.ts:551). A stale copy can drop `pathFacts.steps` and `pathFacts.tests` (unit test-out ✓s) as well as
  placed marks. "Never a closed step or a ✓" does not hold.
- **Fix:** store `placedBy` in its own key with a per-entry merge (later `at`; a re-test's removals carried as
  tombstones), or drop the claim.

### m10. Several areas due, but only one card

- **Where:** SPEC-LEVEL-TEST §5.3 (the card).
- **Problem:** `retestDue` returns a list, while the card copy holds one `<AxisName>`.
- **Fix:**
  - name the area with the largest gap (ties: the course's axis order);
  - or use "in Comping and 2 more" / "ב־Comping ועוד 2".

### m11. `startTierOf` reads a single level number

- **Where:** SPEC-LEVEL-TEST §3.1, §12 step 2.
- **Problem:** `levelIdOf(f, start − 1)` reads one level number.
  - Hidden levels leave gaps in the numbers (levelTest.ts:764), so the level may not exist.
  - Levels put in front later (b-walk 19–21, g-scales 13–15; levelTest.ts:770–774) make "start − 1" not the hardest
    proven level.

  In §12, "whose level is a step of its own" can be read as the family or as level start − 1. Starts > 1 from an
  "almost" edge (rung − 1) then never count.
- **Fix:**
  - `startTierOf` = the max `contentTierOf` over `testedLevelIds(f.levels, start, techDifficulty)`;
  - §12 reads "f has a rung of its own in the current strands";
  - state the upward bias of counting only starts > 1 (no misses) in §12.

### m12. Two kinds of "own take"

- **Where:** SPEC-LEVEL-TEST §6.2 (placed: "`takes` 0 for its items").
- **Problem:** A-PM-3 step 1 makes a test take write `ItemState.test` on the item. Pre-cutoff test takes wrote real
  ladder fields (§12 step 4). "Own take" is ambiguous for both.
- **Fix:** an own take is a non-test entry in the item's `passLog` or ladder fields. A state holding only `.test` is
  none.

### m13. Technique placement and its sub-areas

- **Where:** SPEC-LEVEL-TEST §4.3 (Technique); SM §4.3; H2 §1.7a.
- **Problem:** Technique's rank is the 2nd-best sub-area, and H2:363 reasons per sub-area ("piano/arpeggios, first tier
  T3"). §4.3 writes one Technique `placedTier`. The spec does not say whether it applies to each sub-area's entry, or
  whether it "places into" arpeggios.
- **Fix:** state it. Suggestion: one value for the axis; a sub-area counts as placed into only when a measured step of
  that sub-area proved its first tier (ties to B1).

### m14. Ear priors with no Ear level

- **Where:** SPEC-PLACEMENT §9.2 (`earPriors`).
- **Problem:** t = max(Ear level, measured `placedTier`, `seededTier`) has no rule for absent values. If a builder
  reads an absent Ear level as 0, every skill gets `earTierAnchor(a, 0)` minus a rung. The first test then never uses
  950 (round-1 M4's twin).
- **Fix:**
  - only non-null values enter the max;
  - an Ear level counts only when a round was passed;
  - an all-null max gives no prior;
  - add the case to `pl-ear-retest-prior-one-below`.

### m15. One start for a mixed section reads the strongest area

- **Where:** SPEC-LEVEL-TEST §3.1.
- **Problem:** `knownTierOf` takes the max over every area of the section. In piano `comp`, a T6 Harmony fact starts
  a T1 comper at a T5 step. The bisection recovers, but it spends the budget.
- **Fix:** take the median, or the min, of the section's area facts, or state the choice.

### m16. The voice summary's "level {n}" clashes with "Placed: Level N"

- **Where:** SPEC-LEVEL-TEST §4.5; VoiceLevelTest.tsx:27, :211.
- **Problem:** the voice summary shows each family's start as "level {n}". Next to "<AxisName> · Placed: Level N",
  "level" names two scales on one screen. The header "Your voice path starts here" is also not PM §6.15's.
- **Fix:**
  - en "stage {n}" (he "שלב {n}" already says stage);
  - the header per PM §6.15.

### m17. Smaller notes

- **Where:**
  - SPEC-LEVEL-TEST §6.1, §12 step 3, §8, §5.2;
  - PLACEMENT §9.1;
  - the relay.
- **Problem and fix:**
  - **§6.1 / §12 step 3.** The build turns HEAD's derived "✓ by test" into "Placed", so units sealed through those
    ✓s unseal. Say that persisted seals, seal XP and seal badges already awarded are kept.
  - **§8.** The piano table still lists "Reading: control-11 · control-12". The section is `k-read` (levelTest.ts:193–201).
  - **§5.2.** "{k} of them" reads badly at k = 1: use "1 of them" / "{k} of them" variants.
  - **§9.1.** `earAreaSetRating`'s "role anchor / follow / own" is not a field of `PlacementResult`. Write "`asked > 0`
    and not `derived`".
  - **The relay.** No line covers M8 or m9 for PM §10.1.

---

## Missing guard tests (new)

- `lt-nothing-proven-high-first-tier`, `pl-ear-below-first-anchor-no-record` (B1)
- `lt-almost-then-miss-proves-nothing` (M1)
- `lt-stray-miss-not-zero`, `lt-channel-check-miss-keeps-area`, `lt-channel-check-level-is-drill-level` (M2)
- `lt-level-home-area` (M3)
- `pl-ear-no-tick-from-set` (M4)
- the ✓ assertions in `pl-ear-retest-never-lowers-level` (M5)
- the placement-after-resume assertion in `lt-voice-take-counter-resume` (M6)
- `pl-ear-timing-from-taps-not-rhythm` (M7)
- `lt-drillstart-sync-max` with times (M8)
- `lt-retest-card-stays-today` (M9)
- the `n1l` case in `lt-retest-offer-gap` (m1)
- the skipped-everything case in `pl-ear-test-row-and-xp` (m8)

## Checked and consistent (no finding)

- **§3.3 budget.** Enumeration over n = 2…16 and every start: all steps offered, all results reachable, at most 5 takes.
- **§3.2 `sectionStart`.** Ties go to the lowest index; known 0 starts at the easiest step; the out-of-order fixture is
  right.
- **§7 against TV and BADGES.**
  - The instrument "complete = Done pressed" matches TV §4.2 step 5 (:1115, :1121), so the placement at Done and the
    `c` row agree.
  - D18's award conditions match A-LT-B-2.
  - `testsAt` / `lastTestXpAt` as `'merge'` fields work with `rebuildProgress` (sync.ts:34–80), which applies results
    and then merges local fields.
- **`drillStart` writers.** Only the two test writers set `drillStart` (Drills.tsx:703, Vocal.tsx:450), so
  `placedBy` derived from it stays test-only.
- **The §4.5 per-area class merge** closes round-1 M7 for both the instrument and the Ear migrations.
