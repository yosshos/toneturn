# Review: SPEC-PROGRESS-MODEL v12.8, §15 "One offer gate" (round 14)

Reviewer: independent, spec-only. Scope: §15 and its pointers (§0.1b row OG, §0.22, §9.11, §11 row OG, §13, §14.2), checked against HEAD `6e496226` (code unchanged from the cited `099e8c64` on every line checked) and against SPEC-DAILY-ALLOCATION v16.5, SPEC-TEACHER-VIEW v32.4, SPEC-LEVEL-TEST v2.11, SPEC-PLACEMENT v3.12, SPEC-BADGES v13.8, SPEC-SKILL-MAP v7, SPEC-SOCIAL v2.6 and SPEC-HOLISTIC-2 v20. The rest of PM was clean in round 12 and was not re-reviewed.

## Verdict: NOT CLEAN (5 major, 17 minor)

Round 13's fixes are applied, and most of them work:
- The registry has 44 rows. Every new citation checks out: `repGoal` :410, `repGoalFor` :29, `pickTodayPhrase` :31 / :62, `nextLessonId` :87 / :110, the App.tsx:2895–2901 `tierFor` closure, `weeklyPuzzle` :326, `dailyPuzzle` :25, `dailySet` :150, `randomChallenge` :295, `freshInKey` :539 / :447, `ImprovStudio.tsx:184`, `keyWeekCoverage` :795, `keyCeilings` :834, `socialInfo` :1364, `startTier` :1185, and Tournament.tsx :58, :224, :323.
- The ordering rule now only filters.
- The teacher device runs no gate.
- The interim keeps the legacy floors.
- The minors are mostly closed.

Five things still stop it from being clean:

1. **The M2 fix stalls the concept frontier.** Explicit edges now need the source's own evidence. But a source that closed by "area level ≥ tier" shows ✓, and neither the path nor the DA concept line ever serves a ✓ step again. Successors on flow edges then have no way to open.
2. **OG-1 switches on the default chain before any level source exists.** In drill hubs and the key matrix, placement and tier then stop counting.
3. **The course-start taste and real-music cards are unregistered selectors.** They serve the 0.150.4 pattern on purpose: drop-2 ii–V–I before the guitar flow, and "tritone subs" for a self-reported "well" jazz learner. The scan cannot see them.
4. **The M7 budget still fails.** The shape cache is keyed by style focus, jazz and licks. The generator randomises all three, and the cache holds 8 entries.
5. **E4's legacy migration puts back the trigger item.** Any rung played before 0.150.4 returns to rotation past its prerequisite. `og-cadlib-first` contradicts E4 (iii).

---

## Round 13 findings: verification

| R13 | Status | Note |
|---|---|---|
| M1 registry + scan | **Partly fixed** | All the rows round 13 listed are added. Still unregistered: `tasteFor` / `realMusicFor` (major 3) and `todaysItems` (minor 4). Several registered entries cannot "still trigger" (minor 5) |
| M2 own evidence, `'level'` ticks | **Fixed, with a new defect** | The definitions are right. Nothing serves a level-ticked source (major 1). The writer cannot upgrade a source (minor 7) |
| M3 E4 split | **Fixed, with new defects** | Measurement and Q17 now waive (a) and (b). New: the legacy stamp (major 5); E4 (i) depends on `entered` (minor 8); no carrier for Ear and lesson items (minor 9); the interim `cap` is undefined (minor 10) |
| M4 filter-only | **Fixed** | `offerFilter` keeps input order; A-H2-9 and A-DA-OG match; property assertion 3 checks it |
| M5 interim floors | **Fixed, with gaps** | Every floor named in R13 is kept. `pickAt` and `warmOf` are missing, and `workoutGame` never had `minDiff` (minor 12) |
| M6 teacher | **Fixed, with gaps** | The size figure is wrong and the disclosure is not amended (minor 13) |
| M7 budget | **Not fixed** | The shape key still carries focus, jazz and licks (major 4) |
| m1 `og-level2-never-t8` | **Partly** | Fails for band-ready learners (minor 14) |
| m2 E4 bound | Fixed | |
| m3 E1 links | Fixed | |
| m4 OG-0 parity | Fixed | |
| m5 level source | **Partly** | Fixed for row 19 and row 15. Not fixed for row 14's default chain in the matrix and hubs (major 2) |
| m6 window | Fixed | |
| m7 `cadences-7` | Fixed | Edge and pick verified against topLadder.ts:126, :129 and cadPrereqOf |
| m8 exempt / one id | Fixed | `dueClosed` now has one id |
| m9 `ready` | Fixed | |
| m10 tiers, licks | Fixed | |
| m11 coach | Fixed | |
| m12 upward edges | **Fixed, but a live violation is not named** | minor 11 |
| m13 A-LT-OG | Fixed | |
| m14 consistency | Fixed | |
| m15 guard phases | Fixed | |

---

## Major

### 1. A level-ticked source blocks its explicit successors, and nothing serves it again (§15.1 Own evidence / The tick source, §15.4 `path.next` / `da.concept`, A-DA-OG)

**Problem.**
- §15.2 (b) meets explicit edges only by own evidence.
- A step closed because "the step's area level ≥ the step's tier" (PM §5.1 line 1128; LT §6.2 order 1) is ticked `src: 'level'`, which is not own evidence.
- That step still shows ✓ and is "done", so the path never re-chooses it (LT §6.3 "never re-chosen").
- `path.next` falls back only to "the quick check of its blocking **Placed** step (row 19), else the next allowed step". A `'level'`-ticked step is not Placed, and `pquick` is defined only for steps "opened while placed" (PM :1124).
- The DA concept line ("oldest-ready-first", Ready = `canOffer(step).ok`, A-DA-OG) has no route to the source either. A-DA-OG's "DA serves its prerequisite first" covers only the Ear coverage picks.

Nearly every path edge is explicit: row 8 `STEP_PREREQ` / `FLOW_PREREQ`, row 10 game edges, row 12 repertoire edges and row 16 intake. So for any learner whose area level comes from playing, every step one tier above the level is blocked when its flow source sits at or below the level. Some examples from pathPrereq.ts:
- `topic:harmonize:1` ← `topic:function-ear:1`
- `topic:voicings:1` ← `lesson:inversions`, `topic:seventh-chords:1`
- `topic:figured-bass:1` ← `topic:roman-numerals:1`

In instrument and voice courses this is the whole concept frontier. Piano `k-cadlib` recovers through the key matrix. Concept and topic steps have no matrix.

`og-path-own-evidence` does not catch this. It asserts only "never served", and steps ✓ by level are skipped anyway. Its "every `k-cadlib` step shown ✓ by the level rule" is impossible for the T4–T8 steps at Level 3.

**Fix (choose one, and state it in Q-OG-2):**
- (a) **Confirm, don't replay.** When `path.next` or `da.concept` finds the next step blocked only by `'level'`-ticked sources, it serves **a quick check of the first such source**. This is the row 19 mechanism, extended: a `pquick`-style check opened while the source is level-ticked. Its pass writes `src: 'pquick'`. Extend PM §5.1 / LT §6.2 order 3 to "opened while placed **or level-ticked**".
- (b) **Split explicit edges.** Musical edges (`source` ∈ `cad`, `harris`, `hs`, `ladder-wait` and the owner-named edges of §15.3.2) need own evidence. Flow, game, repertoire and lesson edges (`flow`, `game`, `rep`, `lesson`, `beginner`, `sub`) also accept level-covered. Add `PrereqEdge.evidence: 'own' | 'own-or-level'`.

Either way, add a fixture: a learner at Ear (or Harmony) Level 3 with the flow sources ✓ by level only, whose next T4 concept step is served (a) after one quick check or (b) at once.

### 2. OG-1 turns on the default chain in the matrix and drill hubs before any level source exists, so placement stops counting (§15.5 OG-1 expected deltas, §15.3.2 row 14, §15.1)

**Problem.**
- §15.2 (b) meets default-chain edges by own evidence or level-covered.
- Level-covered needs a measured area level, which arrives only at OG-2b (PM phase 1 / Stage A, phase E). The v12.8 fix for R13 m5 says so for row 15 and row 19.
- But OG-1's expected deltas include "the default chain everywhere (row 14)", and §15.5's behaviour list says "the default chain applies in the matrix and drill hubs".
- `drillStart` start levels and `placedTier` are "never evidence" (§15.1).

So from OG-1 to OG-2b, each default-chain level waits for its predecessor's own takes, transitively down to the root. In practice:
- A learner placed by the level test loses the placement in every hub. Today `currentLevel(fam, items, order, start)` (plan.ts:227) starts at `drillStart`; it would now start at the first allowed level, the root.
- The matrix loses every rung whose same-series predecessor is not closed in this key or in 2 others.
- `coach.start` ("lowest-`offerRank` allowed level") falls back to the root as well.

This is what Q-OG-1's recommendation rejects ("the whole chain would make a placed learner replay every lower level"), and it is not listed as a behaviour change. The owner's calibration accounts are placed.

**Fix.**
- Move row 14's matrix and hub scope to OG-2b, area by area as level-covered lands. At OG-1 keep only the path's existing chain (`ladderPrev` / `prevLevel` / `measuredPrev`, with `passedBy`, as today).
- Or define an **interim level source** for default-chain edges until OG-2b:
  - for a hub level: `drillStartOf(family)` ≥ the source level;
  - for a matrix rung: the source's legacy floor ≤ `matrixTierOf`, which is the same tier that opens it today.
- Add to `og-interim-floors`: a learner placed at T5 by the level test, with no takes, gets the same hub current level and the same matrix rungs through the gate as before OG-1.

### 3. The course-start taste and the "real music" card are unregistered selectors that serve advanced items on self-report (§15.4, §15.2 exceptions)

**Problem.** `tasteFor(c, report, jazz)` (courseStart.ts:492, called at App.tsx:2760, :2863, :4230, :4303 and CourseStart.tsx:580) and `realMusicFor(c, report)` (courseStart.ts:610, App.tsx:2789, :4239) choose the items of the first session and of the sessions 1–6 card from **self-report alone**, which §15.1 lists as never evidence:
- **guitar "well"**: `g-jazz-4` drop-2 voicings on a ii–V–I (courseStart.ts, TASTES guitar.well). That is the 0.150.4 trigger on guitar: the flow requires `g-cadlib-11` → `-12` → shells → `-13` before any drop-2 (keyIndex.ts:695–707).
- **jazz "well"** (`JAZZ_TASTES`): "ii–Vs, tritone subs and the blues forms" via `topic:jazz-changes:2`.
- **keys "well"**: `voicings-6` shells on a blues.
- **ear "well"**: `topic:seventh-chords:1` and `topic:jazz-changes:1`.
- **voice "well"**: `topic:sing-intervals:5`.

Neither function is in `SELECTORS`, in `OFFER_EXEMPT`, or in any exception row:
- E3 names `pickProbes`, not the taste.
- The static scan misses them: `TASTES`, `REAL_MUSIC`, `JAZZ_TASTES` and `JAZZ_WELL` are not Trigger A names, and the functions take no pool parameter.
- The runtime backstop misses them: `CourseStartHero` and the real-music card are not in `assertShown`'s card list.

**Fix.**
1. Register `start.taste` (`tasteFor`, `tasteLessons.ts`) and `start.real` (`realMusicFor`).
2. Decide their mode with the owner (new **Q-OG-6**). The recommendation is a labelled **E3 row entry "course-start taste"**: once per course, before any measured take, its takes measured and never evidence. Its bound is that it is never re-offered by any other selector. The real-music card is a fixed showcase on the same terms.
   - The alternative is to gate both, so that a "well" self-report with no evidence gets the flow's entry items. That changes the designed first impression, so it needs the owner.
3. Add `TASTES`, `REAL_MUSIC`, `JAZZ_TASTES`, `JAZZ_WELL` and `CHALLENGES` (improvRules.ts) to Trigger A.
4. Add the course-start cards to `assertShown`'s list.

### 4. The PR budget still rests on one cached shape per instrument, but the cache key carries focus, jazz and licks, and the generator randomises them (§15.6 Shape and cache, Sizes and CI budget)

**Problem.**
- `matrixShape`'s key is `instrument | families | tier | jazzFirst | groups | licks | focus` (keyMatrix.ts:124).
- The cache is cleared at 8 entries (:138).
- §15.6 removes only the tier and claims "every generated learner of one instrument hits one cached shape".
- The generator draws "jazz main style on / off, a random style focus" per learner. The licks of block G come from the learner's pool, and `styleRungs` and the jazz rungs are built into the shape (keyIndex.ts:586, :605–609).

Almost every piano and guitar learner therefore misses the cache and pays the measured T8 cold build of 2.8–3.1 s (piano) or 3.4–4.4 s (guitar). That is about 50 × 3 + 50 × 4 ≈ 350 s single-threaded against a 60 s budget. Separately, a proportional sample of 300 from 404 cells gives about 67 piano and 59 guitar learners, not 50 and 50, so the warm estimate is about 64 s single-threaded, not 55 s.

Building "every rung at T8" is also not the same as calling `openKeyRungs(…, 8)`:
- `openUntil` drops rungs retired below T8;
- `pickAt(sp, t)` narrows options by tier (topLadder.ts:221, `g-harm-1`);
- `warmOf(inst, minor, t)` picks a tier-specific warm-up (keyIndex.ts:396).

**Fix.**
- Make the shape independent of the learner's settings too: every style's block-H rungs, every jazz rung, every option, every warm-up candidate and every rung regardless of `openUntil`. Focus, jazz, `openUntil`, `pickAt` and the warm-up choice become per-learner filters (availability (0) or OG-2a floors). Append block G licks per learner, which is cheap.
- Or fix the generator's settings to a small enumerated set (for example 4 focus/jazz combinations per instrument) and raise the cache cap to cover it.
- Re-measure and correct the per-course learner counts in the estimate.

### 5. E4's legacy migration puts back items the 0.150.x bug served, and `og-cadlib-first` contradicts E4 (iii) (§15.1 Entered (migration), §15.2 E4 (iii), §15.6 `og-cadlib-first`)

**Problem.**
- Migration stamps `entered = { by: 'legacy' }` on any item with `takes > 0` whose tier is ≤ the cap.
- E4 (iii) then keeps such an item in rotation while it is learning or near, **waiving (b)**.
- Any `k-cadlib` rung the matrix served before 0.150.4 (the owner's trigger: `k-cadlib-3`, T3, before `k-cadlib-29`) and that was played once is therefore re-offered past its explicit prerequisite after OG-1. The only learners are the owner's calibration accounts, which are where the trigger came from.
- `og-cadlib-first` requires "a learner with no closed cadence item: the only cadence rung offered is the flow's entry". That learner may hold a learning, entered `k-cadlib-3`, which E4 (iii) offers. The fixture and the exception contradict each other.

For items entered after OG-1 this cannot arise: they passed (b) when first served, or were E2. Only the migration admits items that never passed the gate.

**Fix.**
- Stamp the legacy `entered` only when the item's **explicit** edges are met at migration (own evidence, with the key rule). Items that fail get no stamp; they return through the gate once the source closes.
- Optionally, let E4 (iii) waive (a) and default-chain edges only, never explicit edges. A content audit that adds an explicit edge then pauses an in-progress item until its source closes, while E4 (i) keeps its due checks.
- State in `og-cadlib-first` that its learner has no cadence takes at all, and add a variant: a learner with a pre-0.150.4 learning `k-cadlib-3` and no `k-cadlib-29` gets no `k-cadlib-3` after migration.

---

## Minor

1. **The registry's planned entries cannot "exist" (§15.4 guard step 1).** `ai.coach` (supabase/functions, outside the scan), the four `da.*` rows ("to build") and `level.test`'s Ear level test have no binding in src/. "Every entry must exist" fails. **Fix:** add `planned: true` to `SelectorDef`. The guard skips the existence check for it and fails once the binding appears without the gate.
2. **The backstop's card components do not exist (§15.4 step 2).** There is no `ItemCard`, `StepCard`, `GameTile`, `LickCard` or `RepCard` in src/ui. **Fix:** name the real components (TodayCards.tsx cards, `FeaturedPhraseCard`, `EncoreTodayCard`, the Path node, Arcade tiles, `FirstWeekCard`, the course-start hero, the plan-cell row in Drills.tsx). Add a static check that each listed component calls `assertShown`.
3. **The scan's false-positive volume is not addressed.**
   - Trigger A identifiers (`families`, `familyById`, `CAT`, `TOPICS`, `GAME_STEPS`, `tierInfo`, …) appear in about 213 files outside `measure/sim`.
   - Trigger B's syntactic pattern on `view`, `steps`, `levels`, `blocks`, `entries` and similar names appears about 309 times in 131 files.
   - Every hit needs a closed `OFFER_EXEMPT` entry.
   - **Fix:** allow file-glob exemptions with a reason (`ui/**/*Analyze*`, render-only components). Limit Trigger A to bindings whose result is derived from the accessor by a selection (`.filter`, `.find`, `[i]`, `Math.random`, `seeded`). State the expected exempt count.
4. **`todaysItems` (ladder.ts:290) is not listed.** It chooses new items from `candidates` (Trigger B) and is called only by `planWithFocus` (plan.ts:276, :282). **Fix:** list it as a helper of `drills.hub`.
5. **Registered entries that do not trigger.** These read no Trigger A name and take no `POOL_NAMES` parameter, so "every entry must … still trigger" fails:
   - `proposeTilt`, `tasterNudge` (aiTilt.ts:88, :145);
   - `keptWeekKey` (todayTech.ts:64);
   - `pickTodayPhrase` (parameter `g`);
   - `randomChallenge` (a local `pool` over `CHALLENGES`);
   - `weeklyPuzzle`, `dailyPuzzle`.

   **Fix:** require only "exists" for `SELECTORS` entries. Keep "still triggers" for `OFFER_EXEMPT`.
6. **`daily.sets` (§15.4).**
   - The learner already picks the band from chips (own and one above; Tournament.tsx:54–57). That is a browse choice, but the row allows only `'plan'`.
   - "Items all allowed" needs `tierOf` / `areaOf` for tournament questions and puzzle shapes. They have neither, and `offer-gate-tiers-complete` names only "puzzle sets".
   - **Fix:** allow `browse` for the band chips. Define the band → (area, tier) map (`bandTiers` → `EAR_TIER` areas) as an audited table.
7. **The tick source cannot be upgraded by the current writer, and the carrier format is not amended (§15.1, A-LT-OG).**
   - `newlyTicked` returns only keys not yet in `everTicked`, and the writer filters with `!everTickedOf(p).has(k)` (LT §6.3), so a later own pass never adds `'own'`.
   - The rows are `{ [tickKey]: yyyymmdd }`, merged "earliest day per key" with a 24 KB shard guard (`lt-ticked-rows-size`).
   - **Fix:** A-LT-OG amends `newlyTicked` to also emit a key whose source set grows. It fixes an encoding, for example `yyyymmdd * 64 + srcBits` or `[day, bits]`, merged as min(day) with OR(bits). It re-runs `lt-ticked-rows-size` and registers the change with TV §4.2's writer registry.
8. **E4 (i) depends on `entered`, but measurement looks must not depend on the gate.** A cell closed through E1 browse, an E3 test, or before migration above the cap carries no `entered`. Its FSRS reviews and confirmation looks are then filtered by (a) and (b). Under H2 §1.6 a check that is not offered is not due, so no false miss arises, but those passes never get their reviews, and current form decays unmeasured. **Fix:** E4 (i) applies to every item with a measurement due (a cell with `due` or a pending check), whether or not it carries `entered`. `entered` bounds only (iii).
9. **No `entered` carrier for Ear exercises and lesson items.** `entered` lives on `ItemState` and on step ticks or results. Ear exercises (`EarTrial`) and `review.lesson`'s questions have neither, so E4 cannot apply to them. `review.lesson`'s only allowed mode is `'retained'`. **Fix:** stamp `entered` on the first `EarTrial` of an exercise served in `'plan'`. Or state that Ear review needs no E4, because exercises below the working tier pass (a), and give `review.lesson` `'plan'`.
10. **E4 (iii)'s bound is undefined before OG-2b.** `areas[a].cap` comes from H2's entry ceiling, which does not exist at OG-1 or OG-2a, and neither does the migration's "tier ≤ cap". **Fix:** before OG-2b, cap = the legacy floor tier (`matrixTierOf` + 1 for rungs, no bound elsewhere), and the migration uses the same value.
11. **A live upward explicit edge is not named (§15.3.1 guard, §15.3.2 row 1).**
    - `g-cadlib-13` (T4, both rows; topLadder.ts:272) ← `g-jazz-1` (T3, major row only) | `g-cadlib-1` (T5, `cad(1, 5, …)`, :279).
    - On the minor row, the only source sits a tier above its target. "tier(every source) ≤ tier(target)" fails at OG-1.
    - The rule also reads "every source" of an OR edge, where one source within reach is enough to avoid the deadlock.
    - **Fix:** name this edge in the OG-1 audit list (give `g-cadlib-1` minor a T4 entry, or add a minor-row shells source at ≤ T4). Decide whether the rule is "every" or "at least one" source.
12. **The OG-2a floors list is incomplete, and one item is new behaviour (§15.5 OG-2a).**
    - `pickAt(sp, t)` (option narrowing by tier) and `warmOf(inst, minor, t)` are tier gates inside `openKeyRungs` but are not listed, so `og-interim-floors`' "the same set as before" fails.
    - `jazzShift`'s + 2 depends on items (`plus2`, keyIndex.ts:588–592), which the matrix never passes.
    - `workoutGame` (workout2.ts:153) has no `minDiff` today, so "path and workout games: `minDiff`" is a change, against "OG-2a changes nothing".
    - **Fix:** add `pickAt`, `warmOf` and `plus2` (per selector, as today). Apply `minDiff` to path games only.
13. **The A-TV-OG digest size and disclosure.**
    - `offerCeil` with keys `"<course>:<axis>"` for about 41 counted areas (the generator's own count) is about 1–1.9 KB of JSON text, not "under 0.3 KB". A measured heavy day is already 8.2 KB against the 8 KB budget (TV §4.3), so it needs a place in the client drop order.
    - TV's `tv-disclosure-exact` maps every leaf key the teacher sees to a disclosure phrase. A new leaf must be named.
    - The ceiling also encodes item facts beyond area levels ("+ 2 once every exercise at + 1 is passed", `ready`), which TV's "+ 2 line keeps only exercise detail" floor touches.
    - **Fix:** use a compact encoding (one array per course in axis order) and give the real size. Add `offerCeil` to the drop order (with areas not touched today), to the disclosure text and to `tv-disclosure-exact`. State that it reveals at most the H2 ceiling.
14. **`og-level2-never-t8`'s "no item at tier ≥ 5" fails for band-ready learners (§15.6).** SM §4.4 puts `ready` in the base, and SM-PROF-1 shows a learner `band-ready` at T6 with rank T4. A Comping learner with rank 2 and `ready` = 3 or 4 legitimately reaches T5–T6, and generated histories have no band takes, so this occurs. **Fix:** define the fixture's learner by base (max(`placedTier`, `rankHW`, `ready`) = 2), or drop the absolute T5 clause and keep "≤ `entryCeiling`".
15. **`pickProbes`' fallback is practice under E3.** When the unit has no probe step, `pickProbes` returns the unit's **current step** (courseStart.ts:249–252). It is also the source of `FirstWeekCard` (App.tsx:4246), which is practice ("More of the same skill, and something new"), so E3 waives (a) and (b) for a normal practice step. **Fix:** probe steps are E3. The fallback current step and `FirstWeekCard`'s picks go through `path.next` in `'plan'`.
16. **The app-generated forms in a teacher assignment have no mode.** App.tsx:1585–1593 adds "forms of the same scale in the same key" to a teacher's drill assignment by scanning `keyMatrix` over tiers 0–9. A-H2-9 says SP §2.6 bounds them, but their `ctx.mode` and (b) are not stated. **Fix:** the assigned rung is E2. The added forms run in `'plan'` (gated) with SP §2.6's bound as their ceiling.
17. **Sequencing and pointers.**
    - OG-2a is labelled "(interim, now)" but sits after OG-1, and OG-0 says "(a) returns ok". State that OG-2a lands with OG-1, because callers switch at OG-1 and `learner.floors` must exist then.
    - None of DA, TV, LT, PL, BADGES, SM, H2 or SOCIAL yet points to §15 (no "§15" or `canOffer` in any of them). §15 says each "points here", so list the relay (the A-*-OG blocks to paste) in §14.1.
    - Smaller points:
      - `entered.by: 'legacy'` is not a `SelectorId`; widen the type.
      - `og-path-own-evidence`'s "every `k-cadlib` step shown ✓" should read "every `k-cadlib` step of tier ≤ 3".

---

## Checks that passed

- **Registry count:** 44 rows, as stated. Every v12.8 citation listed in the verdict was checked; none drift.
- **`cadences-7` edge:** matches topLadder.ts:126 (`m`, T2, until 3) and the `set:iivi-m-triads~` pattern used by `k-cadlib-27` minor (:129).
- **Cadence flow:** `cadPrereqOf` / `cadPrereqMet` (keyIndex.ts:684, :722) match row 1. The flow counts each source separately and `CAD_TRANSFER_KEYS` = 2.
- **`rungReady` (:750):** matches the 0.150.4 description.
- **Legacy floors:** `MINOR_FROM_TIER` = 2 (keyMatrix.ts:45), `CROSS_RHYTHM_FROM_TIER` = 7 (crossRhythm.ts:13), `opensAt` (keyIndex.ts:586) with `openUntil` and `jazzShift`, `minDiff` values including 1050 (path.ts), and `minTier` (gameTiers.ts:88, :1163) all exist as cited.
- **Prerequisite scans:** keyIndex.ts:651 and :725 scan `Object.values(items)` as the measured-cost note says.
- **Teacher side:** `focusSuggestions` (cloud/teacher.ts:183) is a student-side filter of the teacher's focus assignments, called at App.tsx:1074. `teacherInsights` does not exist yet, as stated ("to build"). Drill items merge on the client only (drillMerge.ts:70; the server upserts whole rows), so `entered` needs no server change.
- **Filter-only (R13 M4):** A-H2-9, A-DA-OG and property assertion 3 agree. `offerRank` is now confined to selectors that declare `orders: 'offerRank'`.
- **A-BADGES-OG and A-SM-13:** consistent with BADGES v13.8 and SM v7 (§4.4 `ready`, §4.5 `opens-later`, D3 licks in Repertoire).
- **SPEC-SOCIAL v2.6:** selects no items; friend challenges and shares are E1, as §15.2 says.

No spec was edited and nothing was committed. No throwaway files were created.
