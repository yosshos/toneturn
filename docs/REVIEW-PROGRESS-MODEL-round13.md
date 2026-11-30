# Review: SPEC-PROGRESS-MODEL v12.7, §15 "One offer gate" (round 13)

Reviewer: independent, spec-only. Scope: §15 (with §0.1b, §0.21, §9.11, §11 row OG, §13 pointer, §14.2), checked against HEAD `999deb42` (code identical to the cited `d64a34ad` for every line checked) and against SPEC-HOLISTIC-2 v20, SPEC-SKILL-MAP v7, SPEC-DAILY-ALLOCATION v16.5, SPEC-TEACHER-VIEW v32.4, SPEC-LEVEL-TEST v2.11, SPEC-BADGES v13.8. The rest of PM was clean in round 12 and was not re-reviewed.

## Verdict: NOT CLEAN (7 major, 15 minor)

The design is right. One gate, one graph, exceptions with labels, a registry, and a property test are the correct answer to the owner's directive. The file:line citations are very accurate: about 110 were checked and only 4 drift by 1–28 lines. The 0.150.4 trigger is closed on the key selectors.

What stops it from being clean:
- **The selector registry is not complete, and the guard cannot find the missing selectors.**
- **The Path ✓ route lets an area level meet an explicit musical prerequisite.** That reopens the trigger on the path.
- **E4 contradicts A-DA-OG** on prerequisites for due checks.
- **The ordering rule (c) overrides H2's owner-decided H10 draw.**
- **The OG-2 interim removes existing tier gates** before any replacement exists.
- **The teacher-side checks have no data to run on.**
- **The property test cannot fit its CI budget** as sized.

---

## Major

### M1. The registry misses live selectors, and the static scan cannot find them (§15.4, guard step 1)

**Problem.** Grepping src/ turned up selectors that are neither in `SELECTORS` nor in `OFFER_EXEMPT`:

| Selector | Where | What it offers |
|---|---|---|
| `repGoal` / `repGoalFor` | engine/repertoire.ts:410, engine/repStyleGoal.ts:29; called from ui/TodayCards.tsx:73, App.tsx:4237, :4241, Repertoire.tsx:111 | Today's **"Next repertoire goal · Next: {piece}"**. This walks tier 1 → 4 pieces with no level check, including "Your first advanced piece". `repertoire.due` lists only `repDueKey` / `tuneLadderStatus` |
| `pickTodayPhrase` | ui/encore/FeaturedToday.tsx:31 | Today's featured card: **a friend's shared phrase, else the week's**, at any tier. `encore.featured` covers only `pickFeatured`, and its only caller is `cloud/challengesMock.ts:242`, a mock |
| `nextLessonId` | ui/Home.tsx:87 (rendered at App.tsx:4040) | the next lesson by `LESSON_ORDER` |
| `tierFor` (closure) | App.tsx:2895–2901 | **the Stage every game actually opens at** (`tierInfo`, plus `forced` for path steps and friend challenges). The registry names only Arcade.tsx:911 |
| `weeklyPuzzle` / `dailyPuzzle` / `dailySet` | adaptive.ts:326 (App.tsx:1487, band from Elo), progPuzzle.ts:25 (Asides.tsx:69), tournament.ts:150 (Tournament.tsx:58) | daily and weekly content chosen by the app |
| `randomChallenge(maxLevel = 5)` | improvRules.ts:295 (ImprovRules.tsx:55 "random") | an improvisation challenge up to level 5 that the learner did not name |
| `freshInKey` | ui/PracticeKeys.tsx:539 | "now improvise with {lick}" on guitar and bass |
| `IMPROV_LEVELS[3]` default | ImprovStudio.tsx:184 | the preselected improvisation level when the studio opens |

The guard as written would not catch most of these:
- It scans "exported functions in `src/engine/**`, `src/ui/*.ts`, `src/cloud/*.ts`". That leaves out every `.tsx` file and every non-exported closure (App.tsx `tierFor`, FeaturedToday, Home, PracticeKeys).
- It triggers on a direct call to a catalogue accessor. Selectors that receive their pool as a parameter never call one: `repGoal` reads `repertoireFor`, `todayTechPlan(cells)`, `planWithFocus(pool)`, `todaysItems(…, candidates)`.
- Clause "a function reading `items` and returning an offerable type" cannot be checked with `rolldown/parseAst` (oxc). oxc has no type checker, so inferred return types are invisible.

So "closed in both directions" does not hold. Ungated selection stays in the app, which is exactly what the directive forbids.

**Fix.**
1. Add rows for `repGoal`/`repGoalFor` (`repertoire.next`), `pickTodayPhrase` (into `encore.featured`, with the real call site), `tierFor` / App.tsx:2896 (as a call site of `games.arcade` and `workout.game`), `nextLessonId`, and `randomChallenge`. Either register the puzzle/tournament functions or put them in `OFFER_EXEMPT` with a reason (shared daily social content).
2. Extend the scan:
   - to `src/**/*.{ts,tsx}`;
   - to every function and arrow binding, exported or not;
   - to callers of any registered selector or of the accessor list plus `repertoireFor`, `LICKS`, `LESSON_ORDER`, `IMPROV_LEVELS`, `TOPICS`, `GAME_STEPS`;
   - to functions whose parameter or declared return type annotation names an offerable type (`Drill`, `LevelDef`, `MatrixCell`, `PlanCell`, `Block`, `UnitStep`, `Lick`, `RepItem`, `LessonId`, `TierInfo`). Require explicit return annotations on exported engine functions so this is visible to oxc.
3. State the remaining limit honestly: inline JSX picks are covered by the runtime `assertOffered` only.

### M2. Path ✓ and `everTicked` let the area level meet explicit edges; keyed edges on non-keyed items are undefined (§15.1 Measured evidence, §15.2 (b), Q-OG-2)

**Problem.**
- §15.1 counts as measured evidence "a Path ✓ by the §5.1 sources" and "a step in `everTicked`".
- PM §5.1 (line 1115) and LT §6.2 order 1 also close a step **"once the step's area level ≥ the step's tier"**, and every step that shows a ✓ enters `everTicked` for good (LT §6.3: "the step closes").
- The §1 table (line 475) defines Path ✓ as "Was this introduced?", not mastery.
- So an explicit edge whose source is a path step is met by the area level alone. Q-OG-2 and §15.2 (b) forbid exactly that ("explicit edges need the item's own evidence").

Concrete case:
- `k-cadlib` is a path family (`NON_MONOTONE_FAMILIES`, path.ts:765).
- A learner whose Harmony reaches Level 3 on block 7ths (Q-OG-2's own example) gets `tech:k-cadlib-29` (T3, topLadder.ts:131) closed by level. That puts it in `everTicked`.
- `path.next` / `nextForBlock` / `da.concept` can then serve `tech:k-cadlib-3` without the plain ii–V–I ever being played: **the 0.150.4 trigger on another selector.**

Related gap: `edgeMet(e, learner, key?)` defines keyed edges ("closed in this key or 2 others") only for keyed items. For a path step (no key), a keyed edge such as harmony flow, Harris or LADDER_WAITS in the matrix has no stated rule.

**Fix.**
1. Split evidence by edge kind. **Explicit edges** are met only by the source's own measurement:
   - `itemStatus === 'closed'`;
   - for steps, 3★ + `secured` from the step's own takes, a passed `pquick`, a passed test-out, or a `knows` record (§3A.3);
   - **never closure by area level ≥ tier**, and never an `everTicked` entry whose only cause was that closure. To make this possible, record the cause on the tick, or keep a separate `ownTicked` set.
2. **Default-chain edges** keep "level-covered".
3. Define keyed edges evaluated for a non-keyed target: the source closed in ≥ 2 keys, any, or the level's own "closed" rule. Add a fixture: Harmony Level 3 with no `k-cadlib` take, and the path never serves `tech:k-cadlib-1…26`.

### M3. E4 waives only (a), but A-DA-OG says due checks, reviews and Q17 cells are never blocked by (b); Q17 cells do not fit E4 (§15.2 E4, §15.6 property assertion 2, §15.7 A-DA-OG)

**Problem.** The text contradicts itself:
- E4's row says it waives "(a) only", and property assertion 2 waives (b) only for E2/E3.
- A-DA-OG says due checks, FSRS reviews, the check pass and the Q17 cells "are E4 … never blocked by (a) or (b)".

Either reading breaks something:
- **Read as §15.2:** a closed item's due check is filtered whenever its prerequisite is unmet, for example after OG-1's content audit adds new edges (scale → arpeggio, triad → 7th → extension, substitutions). H2 v15/H15 count **skipped due checks as misses** and gate rank on unplayed due checks (§1.7 step 6), so the gate would lower measured rank.
- **Q17 cells** are "a date-salted hash over all `placedTier` cells, working and passed" (DA §5.3, :677). Many have no `ItemState`, so they are not "learning or near … entered under an earlier ceiling". Filtering them by (b) makes the N1L sample depend on which prerequisites the learner met. That correlates with performance and breaks the owner-decided "performance-blind" rule (DA Q17).

**Fix.**
- Give measurement looks their own row, or put them under E3: due cold checks, FSRS reviews, confirmation looks, the check pass and Q17 placed-tier cells waive **(a) and (b)**, with a reason id `measure`.
- Keep E4 (waives (a) only) for **learning or near items in rotation**. That matches the directive for items like an in-progress `k-cadlib-3`.
- Update property assertion 2 and `offer-gate-exceptions` to match.

### M4. Ordering rule (c)(i) overrides H2 §1.7a's owner-decided draw and DA's coverage ties (§15.2 (c), A-H2-9, A-DA-OG)

**Problem.**
- §15.2 (c)(i) says: "never a new item while a new item of a lower `offerRank` in the same area and slot is allowed and unintroduced". `offerRank` starts with `tier`.
- H2 §1.7a (owner decisions H10 / H13, harness-validated in §9.1) draws new exercises with **weight 6 at the challenge point, 2 at the next tier, 0.5 below**.
- The fixed-tempo rule takes new items "from the target and the tier over it", and the no-easier rule keeps the target from falling.

Under (c)(i), a learner whose challenge point is T4 cannot be introduced to a T4 item while any allowed T2 or T3 item is unintroduced. Rank's band and the ceiling still allow those lower items. So every lower unintroduced item comes first, which contradicts the challenge point and no-easier rules. The §9.1 slope and lag figures were measured without this rule. A-DA-COV's "ascending weighted n_e (ties at random)" is also replaced silently. A-H2-9 says "H2 keeps the rules", which is not true as written. "Slot" is also undefined.

**Fix.**
- Limit (c)(i) to **items of the same tier**: depth, then family order, then level order, then option decide which new item of that tier comes first.
- Across tiers, the owning planner's rule decides: H2 §1.7a's weighted draw, DA coverage, the key-session needs.
- State in A-DA-OG that `offerRank` replaces the random tie-break inside one tier only, or keep random ties there.
- Define "slot" as the selector's quota (new / strengthen), or remove the word.

### M5. The OG-2 interim removes existing tier gates with nothing in their place (§15.5 OG-2, rows 6, 7, 10)

**Problem.** OG-2 retires the old tier gates now: "`styleRungTier` stops setting tiers (row 7)", `minDiff` becomes `GAME_STAGE_TIER` read by (a) (row 10), and the `*_FROM_TIER` / `CROSS_RHYTHM_FROM_TIER` variants become `TIER_OVERRIDE` read by (a) (row 6). But the interim ceiling until PM phase 1 is "today's single tier … for key rungs and **no ceiling elsewhere**". During the interim:
- `drumStyleBlock` (drumStyleBlock.ts:48, App.tsx:3690) loses its only tier filter, so a beginner drummer is offered every styled groove;
- path and workout games lose `minDiff` ("keeps some games out of early units", path.ts:539);
- the cross-rhythm variant (`canTrip`, keyCoach.ts:698) loses its T7 floor.

These are live regressions, and §15.5's list of behaviour changes does not mention them.

**Fix.** Until phase 1 (instruments) or phase E (Ear) provides `ceilingOf`, the interim keeps each legacy gate as that selector's interim ceiling:
- `styleRungTier(l) ≤ matrixTierOf` for styled rungs and drum grooves;
- `minDiff` against the unit difficulty for path games;
- `minTier` and `tierAllowed` for Arcade;
- each `*_FROM_TIER` for its variant.

Move rows 6, 7 and 10's replacement to the step where the real ceilings switch on. Add a fixture: interim, beginner drummer, no styled groove above `styleRungTier` 0.

### M6. A-TV-OG's teacher-side checks cannot be computed on the teacher's device (§15.7 A-TV-OG, §15.4 `teacher.suggest`)

**Problem.** A-TV-OG requires:
- the teacher's assign card to show "Beyond {name}'s level" and "Needs {item} first" for the first unmet edge;
- every TV §3.3 suggestion to "pass `canOffer` for the **student's** snapshot".

`canOffer` needs the student's `ItemState` per key, Path ✓, `everTicked`, area levels and placements. The teacher never has these:
- `toneturn_drill_items_get` returns only `auth.uid()`'s rows (migrations 20261213000000:16–31);
- the teacher reads daily snapshot digests (`class_snapshots`, TV §4.3's ≈ 8 KB day budget), which carry axes and status lines, not per-key item closure.

Also, `focusSuggestions` (cloud/teacher.ts:183, called at App.tsx:1074) is a **student-side** filter of the teacher's style-focus assignments. It is E2 data, not an app selector of items.

**Fix.**
- Option A: the student's device computes a compact **offer digest** into its snapshot: per area `ceiling`, plus, for each node a teacher can assign, `beyond` and the first unmet edge source. This needs a TV §4.3 size row and a privacy-floor line.
- Option B: the teacher's card shows only "Beyond {name}'s level", read from the synced area levels and `placedTier` (A-SM / LT `starts`), and the "needs first" tag appears on the student's side when the assignment arrives.
- Either way, move `focusSuggestions` out of `teacher.suggest` into `teacher.today` (E2). Mark TV §3.3's suggestion builder "to build" and give it the student-side or digest data path.

### M7. `offer-gate-property` cannot meet its PR budget as sized (§15.6 sizes and budget, §15.5 OG-2)

**Problem.** The spec claims 4 000 learners × 42 selectors in ≤ 90 s, with a per-selector median ≤ 0.5 ms "with the snapshot memo and `matrixShape`'s cache". Timings measured on this machine (a scratch vitest, deleted), piano, empty `items`:
- `keyMatrix` first call per tier: **335 ms (T2), 1 240 ms (T5), 2 114 ms (T8)**;
- warm calls: **0.5–7 ms**;
- `keyLadderPicks`: 3–8 ms.

With real generated histories and the prerequisite checks, warm calls cost more. `key.matrix`, `today.tech`, `today.week` and `key.session` (per key) all build on it, so these alone exceed 90 s.

Worse, OG-2 makes "`matrixShape`'s cache key carry the ceiling vector". The generator draws every other area at L + δ, δ ∈ {−2…+2}, so almost every learner has a new ceiling vector, misses the cache, and pays the 0.3–2 s cold build. The learner generator also writes a status for every item of the course in random key sets: thousands of `ItemState`s per learner, × 4 000.

**Fix.**
1. Keep the shape **independent of ceilings**: build once per instrument at the top tier, with every rung, and let the gate filter by per-area ceiling. That is cheap and keeps the cache hit rate near 100 %.
2. Size the PR run by selector cost:
   - 1 learner per cell for the cheap selectors;
   - a stratified ≈ 300-learner subset for the matrix family;
   - the full 2-per-cell grid nightly.
3. Generate only the items the selectors under test can return (lazily, from the seed), not the whole course.
4. Replace the 0.5 ms median claim with a measured budget per selector class, and keep the 120 s fail switch.

---

## Minor

1. **`og-level2-never-t8` contradicts its own parenthesis and H2 (§15.6).** "no item of tier > 3 (… + 2 only after every available exercise at T3 is passed)". H2 also opens T4 by readiness entry (§1.7a), and counts + 1 / + 2 over non-empty tiers. Ear groups thin tiers upward (Melody L6 → L8). The generator closes T3 items with p 0.15, so the fixture fails on correct behaviour. **Fix:** assert `tier ≤ entryCeiling(...)` (≤ the second non-empty tier above 2), and add a separate check that nothing at tier ≥ 5 (beyond any + 2) ever appears.
2. **The E4 bound and definition (§15.2 E4, `offer-gate-exceptions`, A-H2-9).**
   - "tier ≤ base + 2" is numeric, but H2's cap is "the second non-empty tier above the base". With an empty tier in between, a cell legitimately entered by readiness at base + 3 is dropped when readiness decays, against H2 §1.7a "cells already in the rotation stay".
   - "Entered under an earlier, higher ceiling" has no record behind it. Any `ItemState` from one E1 browse take would qualify.
   - **Fix:** bound by the no-stacking cap. Define "entered" as first served by a registered selector in mode `'plan'` (stamp `enteredBy`, `enteredAt`). State in A-H2-9 that H2's "items already in the rotation stay" is bounded by the cap.
3. **E1 "a deep link the learner tapped" is a loophole.** Any app-chosen suggestion rendered as a link becomes a "learner-chosen" browse. **Fix:** E1 applies when the learner chose the item (a list, search, library, or a link someone else sent, such as a friend or Encore share). A link the app chose is its selector's offer in mode `'plan'`. `SelectorDef.allowed` must not include `'browse'` for any Today, Path or workout selector.
4. **OG-0 is not "verbatim, no behaviour change" for every row (§15.5).**
   - Row 2 changes Harris to same-or-transfer, and `PrereqEdge.keys` cannot express "this key only".
   - Row 9 replaces the frontier < 900 with `when: 'area-level-null-or-0'`.
   - Rows 14 and 15 replace `ladderPrev`/`prevLevel` and `passedBy` with the new default chain.
   - Row 17 expands sub edges to topic levels.
   - **Fix:** `offer-gate-graph-parity` lists these as expected deltas (rows 2, 9, 14, 15, 17), checks parity on rows 1, 3, 8, 10–13 and 16, and adds `keys: 'same'` if a this-key-only rule must ever be reproduced.
5. **OG-1 depends on area levels that do not exist yet (§15.5, §11 OG row).** "Level-covered" reads the area's measured level. Before PM phase 1 / phase E there is none. Yet OG-1 retires `passedBy`, turns on the default chain, and makes Placed steps non-evidence. In the interim every default-chain edge to a Placed or Elo-passed step needs a quick check or the step's own ✓. **Fix:** state the interim level source (e.g. Stage A rank where present; none for Ear), or retire row 15 and switch row 19's default-chain branch only when the level source lands.
6. **The default chain's tier window (§15.3.1).**
   - "The nearest lower level … whose tier is ≥ tier(lᵢ) − 1" also admits a *higher*-tier predecessor. That contradicts "a chain never makes an easier item wait for a harder one".
   - A family with a 2-tier jump between consecutive levels gets a root with no prerequisite.
   - **Fix:** the window is tier ∈ [tier(lᵢ) − 1, tier(lᵢ)]. When no level is in the window, use the nearest lower available level of tier < tier(lᵢ) (level-covered as usual).
7. **`og-cadlib-first` on minor rows.** `cadences-7` (minor deceptive / plagal / Picardy, T2 until 3; topLadder.ts:126) has no edge in `cadPrereqOf`, so "the only cadence rung offered is the flow's entry" fails on piano minor rows at T2–T3. The existing test covers only major (keySessionFlow.test.ts:130). **Fix:** either scope the fixture to `k-cadlib` / `g-cadlib` rungs, or add `cadences-7 ← cadences-3 | k-cadlib-27 (minor triads)` through the audit. After OG-2, also say whose tier "tier T2–T8" means (the Harmony area's ceiling).
8. **Registry entries that cannot pass the guard as defined (§15.4).**
   - `key.open` (`openKeyRungs`) and `path.build` call no gate function (one is "the shape", the other is "layout, not an offer").
   - `rotation.scale` and `improv.challenge` output non-items and also match the "generators inside one item" exemption.
   - `dueClosed` sits in both `today.tech` and `review.dueClosed`.
   - **Fix:** move the shape and layout builders and the in-item generators to `OFFER_EXEMPT` (reasons `shape`, `layout`, `in-item`), with a guard that layout reads only `edgesInto`. Give each function exactly one id. The count is then about 38 plus the M1 additions.
9. **The entry base differs from SM (§15.2 (a), A-SM-13).** SM §4.4 computes `entryCeiling` "from max(`rankHW`, `ready`)", and SM §6.2 uses "≤ max(placed, rankHW, ready) + 1", where `ready` is band-ready. PM's base is max(`placedTier`, `rankHW`), one tier lower for band-ready learners. **Fix:** add `ready` to the base in §15.2 (a), or record the narrowing in A-SM-13.
10. **Repertoire and lick tiers (§15.1 `tierOf` / `areaOf`).**
    - SM §7 allows `card: null` ("pieces without either: no card"), so `offer-gate-tiers-complete` cannot pass for those pieces.
    - repertoire.ts uses `RepTier` 1–4, not T0–T8.
    - `areaOf(lick)` = Improvisation, while SM §3 puts `k-keylick` in Repertoire.
    - **Fix:** give a fallback (card-less piece → the course's lowest repertoire tier until audited, or a `RepTier` → T mapping), and align the lick axis with SM §3.
11. **The coach when the start level fails (§15.4 `coach.start` / `coach.next`).** `coachStart` takes level order. For `k-cadlib` the first unclosed level is `k-cadlib-1`, and the probe climbs `-1…-4`, which are the trigger rungs. The spec says only "the start level passes the gate". **Fix:**
    - the start is the lowest-`offerRank` allowed level of the family;
    - every probe step passes (a) and (b), or the probe is E3 with its takes counting as measurement only;
    - `coachAfter`'s next level is the next allowed level by `offerRank`, not level + 1.
12. **Upward explicit edges.** No rule forbids an explicit edge whose source tier is above its target's tier. For Ear, A-DA-OG serves "the prerequisite first", which is impossible above the working tier. §3.2 condition 1 (every eligible exercise covered) could then never hold: a readiness deadlock. **Fix:** a guard in `offer-gate-family-coverage`: for every explicit edge, tier(source) ≤ tier(target), else the audit fixes a tier.
13. **A-LT-OG wording.** "A test never satisfies a prerequisite" sits right after listing "the path's test-out" as a test. §15.1 counts a passed test-out (and a passed `pquick`) as evidence. **Fix:** "The level test, re-tests and the course-start probes never satisfy a prerequisite. A passed test-out or `pquick` is a Path ✓ (§5.1) and does."
14. **Smaller consistency points.**
    - H2 §1.3 says teacher-assigned forms are governed by SP §2.6's "at most 2 tiers up", but E2 is unbounded; state which wins in A-H2-9.
    - `tierAllowed` (gameTiers.ts:1168) is a lock today ("Why a tier is locked"), while E1 says "never a lock"; say whether the Arcade cap stays.
    - §15.2's `available` comment cites "§15.3 (d)", which does not exist (it is §15.2 (0)).
    - `keyWeekCoverage`'s "open" count (keyIndex.ts:796) still counts rungs the gate blocks. Give it the gated set, or a week can never complete.
    - The harmony flow's "2 other keys" should say it counts per source, as `cadPrereqMet` does (keyIndex.ts:726–731).
15. **Guard phases (§9.11, §15.5).** §9.11 says the guards go to fail mode "per §15.5", but §15.5 never places `og-cadlib-first`, `og-level2-never-t8` or `offer-gate-exceptions`. **Fix:**
    - `og-cadlib-first`: fail mode at OG-1 (it holds today on key selectors);
    - `offer-gate-exceptions`: OG-1;
    - `og-level2-never-t8`: OG-2 after phase 1 (it cannot hold under the interim's "no ceiling elsewhere").

---

## Checks that passed

- **Count:** the registry has 42 rows, as stated.
- **Line citations:** every keyIndex, keyMatrix, todayPlan, todayTech, coach, keyCoach, plan, channelPlan, workout2, path, pathPrereq, intake, scheduler, gameTiers, vocab, licks, encore, repLibrary, aiTilt, rotation, improvCoach, courseStart and itemStatus line was checked.
- **Drift found:** `drumStyleBlock` :66 → :68, `subPriorities` :96 → :87, `placedIds` :1249 → :1221 (the `taken` use is at :1248), `prereqIdsOf` "path.ts:1265–1325" holds. None matters.
- **Inventory:** rows 1–3 match the code exactly: the picks' `src` patterns, OR within `cadPrereqOf`'s array, `CAD_TRANSFER_KEYS` = 2, Harris this-key-only today, HS any-2 keys. Row 8's AND semantics match `stepPrereqs` + `waitsFor` (path.ts:1263–1320). Row 15's description of `passedBy` matches path.ts:1290. Rows 20–22 are correctly left out of the gate.
- **The 0.150.4 trigger on the key selectors:** `k-cadlib-3` (T3) ← `k-cadlib-29` (T3) with the inversions pick, explicit, same-or-transfer, not level-covered (Q-OG-2). With `rungReady` → `offerSpecs` in both `keyLadderPicks` and `keyMatrix`, `key.session`, `key.matrix` and `today.tech` cannot serve it. **It still leaks on the path (M2) and through the coach probe (minor 11).**
- **The ceiling formula:** §15.2 (a) matches H2 §1.3 / §1.7a (base, + 1 / + 2 over non-empty tiers, readiness entry, the no-stacking cap, the opening rule's −1) and `entryCeiling` (rank.ts:265). The only gap is SM's `ready` term (minor 9). The Ear ceiling matches A-DA-COV and §3.4 placed-only. Placement writes `placedTier` per area (LT §4, PL §9), which only raises the base, consistent with "a test never satisfies a prerequisite".
- **A-BADGES-OG** is consistent with SPEC-BADGES v13.8: the only link is "Start practising" → Today (BADGES :1230), and `supply()` stays catalogue-wide.
- **A-SM-13:** its `styleRungTier` facts are correct (keyIndex.ts:326, drumStyleBlock.ts:48).
- **A-DA-OG's** replacement of DA §3.6's Ready condition matches DA :455.

No spec was edited and nothing was committed. The scratch timing test was deleted after use.
