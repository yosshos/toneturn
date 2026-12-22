# SPEC-WORKOUT-SUBAREA v0.2 (2026-12-18): the daily workout planned by sub-area, per track, content-proof, on the one selector

Doc status: canonical — approved: v0.2, approved by the owner 2026-12-18: Q1, Q4, Q5, Q6 per the defaults; Q2/Q3 replaced by the owner rule "ONE workout engine for every course" (piano, guitar, bass, voice, drums and the Ear course; a course without a track table is simply one track, no special track anywhere; the Ear course plans by its sub-areas like the rest). The daily workout's planning unit is the sub-area under each area, per track (SPEC-TRACKS; style focus removed); selection = weakest + closest to promotion + coverage of as many sub-areas as possible per window of sessions, inside the time budget; cold checks, warm-up (SPEC-WARMUP), new vs review, rising challenge, lead rotation, variation (rankAxes), hands-free and the offer gate built in; every hard-coded content id replaced by registry fields; one selection engine (select.ts) shared with the key session; spec-check run, red-team round 1 folded in (2026-12-18)

Docs only. This spec changes no app code.

Sources: owner rule 2026-12-18 (memory owner-answers-2026-12-16, 12-18 lines: "daily workout + level test must be content-proof … Workout = weakest + closest-to-promotion sub-areas per area, rotated in the time budget, max weekly coverage"; "there is NO style in the app now — piano uses tracks"); docs/research/WORKOUT-LEVELTEST-AUDIT.md §A, §C (style-focus leftovers); BYKEY-AUDIT (G2, G3, G6, G8, P3–P5); VARIATION-AUDIT (P1, P5); SUBAREA-DEPS-AUDIT (hard/soft edges); SPEC-TRACKS v0.7 §2–§3; SPEC-DAILY-ALLOCATION v16.8 (the allocation this spec keeps and amends); memory sessions-not-days, lead-rotation-rule, challenge-rises-without-rank, practice-session-rewards, practice-intelligence-decisions (Time/Touch doses at short paces), hands-free-practice, owner-uses-drills-piece (the workout is unused until this rebuild).

## 0. The rule in one paragraph

Each session the workout splits its minutes over the learner's **areas** with the one allocation (`allocate`, shares **per track**), then inside each area it chooses **sub-areas** (the planning unit) by one score: how **weak** the sub-area is against what the area needs next, how **close** it is to its next level, how many visits it is **owed** in the current window of sessions, and whether a **cold check** is due; it fills the area's minutes with as many sub-areas as fit, so that over a week of sessions every open sub-area is visited. Inside a sub-area the items come from the same `select.ts` that the key session uses. The plan is pure data over the registry: a new step, a moved step or a new sub-area changes the plan with no code change.

## 1. Today (from the audit; file:line)

- Allocation by **area** (`dailyAllocation.allocate`, AREA_MAP `da` rows: shares per **style group**, floor, host, dose); inside an area, cells = rung × key from `keyMatrix` through the offer gate and (piano) the sub-area gate; `pickBudget` / `needOf` per **exercise**; a promotion round per area (`areaRound`). Sub-areas enter only as an opening gate; guitar/bass have none (`rungSubOf` falls back to the block).
- Missing: sub-area weakness, sub-area closeness to promotion, sub-area weekly coverage, cold/retention by sessions (the week is ISO-day based: `weekCover`), lead rotation, variation at plan time, keyOnly rungs (`keyMatrix.ts:169`: Solo, Touch, Time, arpeggios L0–2 never in the workout).
- Hard-coded content (audit §A): `dailyPlan.ts:167` CHAIN_INSTS; `:199` fallback `'technique'`; `:288-294` `'improv'` for licks, `'repertoire'` excluded; `:299` DOSE_FAMILY (`k-rhythm`, `control`); `:300` WARM_ROTATION; `:382` doseOn (`course==='keys' && tier ≥ 3`); `:393-411` host strings; `:555,572,576` voice `'range'`; `:624` side `['improv','repertoire']`; `dailyAllocation.ts:20` DA_COURSES; `:30` JAZZ list; `:55-72` presetsOf by course/group; `:118` doseKinds by course; `:206-233` tilt on `'improv'`/`'technique'`; `keyMatrix.ts:169` `block !== 'K' && !keyOnly`.
- Style-focus leftovers (audit §C): `dailyPlan.ts:436` focusOf, `:587-588` styleGroupOf(focus.main / also), `:349` jazzFirst({focus}) → `keyIndex.ts:663` (`focus.main === 'jazz'`), `Drills.tsx:878, 977, 1070` (`ds.emphasis === 'jazz'`), `keyMatrix.ts:140` shapeKey includes `focus` and jazzFirst, `dailyPlan.ts:364` block H style rungs `tier === 'rest'`, `:407` improvStyleFor, `dailyAllocation.ts:30` JAZZ + styleGroupOf + the non-tracked 0.7 main / 0.3 also branch, `axesOf` group list.
- Selectors: `select.ts` (`needOf`, `pickSet`, `pickBudget`, `nextVisit`) is shared, but `dailyAllocation.pickCells` / `cellPool` add their own scoring (WEEK_KEY_BONUS), `dailyPlan.ts:478` its own pick, `keyCoach.leadRotate:1091` the lead rule (key session only, rung-based).

## 2. The planning units

### 2.1 Course → track → area → sub-area

- **Track** (SPEC-TRACKS §1–§3): the learner's tracks from the course record (`tracksOf`). **One engine for every course** (owner 2026-12-18): piano, guitar, bass, voice, drums and the Ear course all plan through this spec. A course without an approved track table (guitar, bass, voice, drums and Ear today) simply has **one track**: its registry lists exactly one track row (id = the course id). Nothing names, shows or branches on that row: the engine iterates the course's tracks, and with one track the per-track split (§3 item 2) is the identity. No "core" concept exists in code, data or screens.
- **Planning unit** = (sub-area, track):
  - an **S** sub-area: one unit, shared by both tracks;
  - a **V** sub-area: one unit per chosen track (`reharm@classical`, `reharm@jazz`), each with its own level;
  - an **O** sub-area: one unit in its own track only (Comping and Improvisation only in Jazz).
- **The Ear course** plans by sub-areas like every other course (owner 2026-12-18): its areas are the seven of the one Ear area map (`earAreas.ts` `EAR_AREA_DEFS`), its sub-areas are each area's rating skills (`skills`), read through the same `unitOf('ear', …)` / `stepsOfUnit` function; its items are the Ear exercises at their tiers. There is no separate Ear plan and no Ear-only selection code.
- A course without a sub-area table (guitar, bass, voice and drums today): every area is one unit whose sub-area id is the area id, until its table is registered. `STEP_SUB` is piano-only (`subAreas.ts:227`, typed `PianoSubId`), so the engine reads steps through **one registry function** `unitOf(course, stepId)` / `stepsOfUnit(course, unit, level)`: piano from `STEP_SUB` / `stepsOfSub`; other courses from the family → area map (`areaMap.ts` families) and the rung's own tier (`keyIndex.ts:688`: guitar and bass keep the rung's tier). When a course's sub-area table lands, only that function's data changes. No other code path is piano-only.
- **Open** unit: at least one item passes the offer gate (`canOffer`, with the musical NEEDS edges and `closedBy`) inside the sub-area window (`subWindow`, gate − 2 … gate + 1). A unit whose first level (`firstLevelOf`) is above the learner's area level + 1 is not open (owner level-test-v2 rule: a sub-area that starts only at L appears when L is in reach).

### 2.2 Registry fields (replace every literal of §1)

Added to the sub-area registry (`SUB_AREAS` / the course registry's sub-area table, SPEC-CONTENT-REGISTRY) and the area registry (`AreaDef.da`):

| Field | On | Replaces |
|---|---|---|
| `da.share: Record<TrackId, number>` (a one-track course: one entry) | area | shares per style group (`AreaDa.share: Record<StyleGroup,…>`), `JAZZ`, `styleGroupOf`, `axesOf` group lists, the 0.7 / 0.3 branch |
| `da.floor` (exists) | area | — |
| `host: 'matrix' \| 'family' \| 'improv' \| 'repertoire' \| 'sight' \| 'game' \| 'vocal'` | sub-area (default from area) | `dailyPlan.ts:199` fallback, `:288-294`, `:393-411` host strings, `daHostOf` per area |
| `dose?: { kind: 'time' \| 'touch'; from: number; minutes: number }` | sub-area | DOSE_FAMILY, doseOn (`keys` + tier ≥ 3), `doseKinds` by course, DOSE_MIN |
| `place?: 'open' \| 'close'` (session order) | sub-area | `dailyPlan.ts:624` side list |
| `tilt?: 'gain' \| 'give'` | area | `dailyAllocation.ts:206-233` |
| `minBlock` (minutes, default `SUB_MIN_BLOCK`) | sub-area | — |
| `vocalWarm?: true` | sub-area (voice Range) | `dailyPlan.ts:555, 572, 576` |
| `tracks: TrackId[]` (≥ 1), `presets: Record<TrackId, PresetRow>`, `chainInst` | course registry | DA_COURSES, `presetsOf` switch, CHAIN_INSTS |
| `keyOnly` items are ordinary candidates of their sub-area | items | `keyMatrix.ts:169` filter |

Engine constants (weights, counts) stay constants in `select.ts`; the no-literals sweep (§5 test 4) targets **content** ids and level numbers, not engine parameters.

## 3. The time split (kept from DA, per track)

1. `T` = the session's minutes (pace). Fixed lines first, as today: the due-review line (`reviewMinutes`), the game block (ear / voice games inside an instrument course; in the Ear course the ear exercises are the units' own items, not a fixed block), the concept line, the promotion-round block (`da-round`: an **area** round, promotion is per area and frozen).
2. Content minutes go to **areas** with `allocate` (floors, edge share, largest remainder, sums to T), the shares from `da.share` **per track**: S areas' minutes shared; V and O minutes split **equally** between two tracks (SPEC-TRACKS §3 "Time split"); Jazz electives ≤ 20 % of jazz-styled content (§9 Q3) applied at item level (an elective-tagged item is a candidate inside a jazz unit, capped by that share).
3. The weekly count per area (DA pace presets) stays, but its window is **sessions**, not ISO days (§4.3).
4. Doses (Time, Touch) are sub-area `dose` fields (2 each at daily pace; 3×: 1 + 1 a week; 1×: alternate weekly — owner 2026-11-29), hosted by the dose's sub-area.
5. **No warm-up block** (SPEC-WARMUP §3): the warm-up is a tempo rule on each item's first take; WARM_ROTATION and the `rubato` warm block go; their minutes return to the areas.

## 4. Selection inside an area (the one selector)

### 4.1 The unit score

For each open unit u (sub-area s, track t) in area a:

```
need(u) = W_WEAK·weak(u) + W_PROMO·promo(u) + W_OWED·owed(u) + W_DUE·due(u) + unlock(u) − W_RECENT·recent(u)
```

| Term | Definition | Weight (**guess**, §6.2) |
|---|---|---|
| `weak` (weakest) | `clamp01((next_a − L_u) / WEAK_SPAN)` for a gating unit, where `next_a` = the area's next level in track t, `L_u` = the unit's level (`subLevel`, per track for V); a credit-only unit (`gates: false`) scores half. Plus `(1 − cleanShare_u) × 0.5` from the unit's measured clean share over its last `WEAK_TAKES` takes (prior = the learner's mean, the `rankAxes` unknown-success rule) | `W_WEAK` 0.35, `WEAK_SPAN` 3, `WEAK_TAKES` 20 |
| `promo` (closest to promotion) | the share of the unit's evidence for its next level already met (`promote()` inputs: passed items / items needed at `L_u + 1`, per key set where key-based); 0 when 1 (ready: the round takes over) | `W_PROMO` 0.25 |
| `owed` (coverage) | `max(0, Q_u − visits_u(window)) / Q_u`, window = the last `N_w` sessions (`N_w` = the pace's sessions a week, ≥ 3), `Q_u` = 1 for every open unit (+1 for a gating unit with `weak ≥ 0.67`) | `W_OWED` 0.25 |
| `due` (cold retention) | 1 when an item of the unit is due its measuring (cold) take (`measureDue`: first take of the item in a session ≥ `COLD_GAP_H` after its last), or its spaced review is due (FSRS, calendar: forgetting is the one allowed calendar use) | `W_DUE` 0.25 |
| `unlock` | when an O/V unit has 0 offerable items only because of an unmet **hard** NEEDS edge, its teacher step's unit gets `UNLOCK_BONUS` (BYKEY P5; `closedBy`) | `UNLOCK_BONUS` 0.2 |
| `recent` | the unit was played in the last session (sessions, never days) | `W_RECENT` 0.3 |

**Why these weights, and what ships if the simulation fails.** The four positive weights mirror `needOf`'s proven item weights scaled to units (gap 0.45 → weak + promo 0.6, staleness 0.35 → owed 0.25, due 0.35 → 0.25; recent −0.3 unchanged); all are **guess**. A returner (every unit `owed` and `due`) is ordered by `weak` because `owed` and `due` tie at 1: the tie-break is the weak term, then `rankAxes`. If the §6.2 simulation fails any gate after at most 2 tuning rounds (memory agent-timebox), the build ships the **lexicographic fallback** instead of the weighted sum: (1) a due cold check, (2) owed units, weakest first, (3) the unit closest to promotion, (4) `rankAxes` — deterministic, no weights to tune.

### 4.2 Filling the budget (max coverage)

1. Order the area's open units by `need`, ties by `rankAxes` (least-used, then weakest: the one ranker, VARIATION-AUDIT P1) on the unit id.
2. Give each chosen unit `minBlock` (default `SUB_MIN_BLOCK` = 4 min, **guess**); take units in order while the area's minutes allow; leftover minutes go to the top unit (deeper work on the weakest), never a second visit of a unit while an owed unit fits.
3. If the area's minutes are below one `minBlock`, the area carries over: its owed count rises and the next session's allocation sees it (DA floor rule unchanged).
4. **Short paces:** an area with fewer minutes than one `minBlock` serves one unit every session it can and carries the rest: `owed` keeps rising for the units not served, so successive sessions rotate through them (sweep 3 runs the 1× pace explicitly). A unit whose open items cannot be judged on the learner's input (mic-blind) is not open for that learner and is never owed.
5. **Two tracks:** V and O minutes are split equally between the tracks by owner rule (SPEC-TRACKS §1: "both, when chosen, are equal: no main track"); inside each track's share the `weak` term sends the minutes to that track's weakest units, so a track at L0 is not starved and a strong track is not over-served.
6. **Coverage guarantee:** capacity per window = Σ over sessions of ⌊content minutes / SUB_MIN_BLOCK⌋. If capacity ≥ open units, every open unit gets ≥ 1 visit per window (sweep 3). If not, the units outside the capacity rotate over two windows, the weakest first, and the plan's reason line names it ("Pedal next session").

### 4.3 Sessions, not days

`needOf`'s `daysSince` and `week` become `sessionsSince` and `visits in the last N_w sessions` (`sessionsOf`, `COLD_GAP_H`); `SELECT_WEEK` = 2 visits per window for an item; `weekCover` by ISO day is deleted. The key of the week stays a key policy (calendar week is a display choice, not measurement; open question Q5).

### 4.4 Items inside a unit (shared with the key session)

Candidates = the unit's items in `subWindow` through `canOffer` (keyOnly included); `pickBudget` / `pickSet` with `group` = the unit (one slot per unit per round), `due` +0.35 (cold checks first), the piece-link bonus, the key round's `cover`. **New vs review:** the number of brand-new items a session comes from the **one existing source**, the learner-rate book (`mastery/learnerRate.ts:190, 214` `newMax`: base 2, +1 for a quick learner), split over the session's units (at most `SELECT_NEW_MAX` = 1 per unit per round, as today); no second `newMax` is added. Every due review of the plan's units comes first in its block (cold checks before new material).

### 4.5 Lead rotation (owner 2026-12-12)

The session's first item: the highest-need item whose **unit** did not lead the last session, unless (1) a tempo build is mid-way on it or (2) the hierarchy gate leaves nothing else open (memory lead-rotation-rule). `leadRotate` moves from `keyCoach.ts:1091` into `select.ts`, compares units (BYKEY P4), and serves the key session and the workout. The first item gets the warm-up (SPEC-WARMUP); there is no fixed opener (the key session's scale opener goes, SPEC-WARMUP §3; the scale's `must` stays).

### 4.6 Challenge rises without rank

Difficulty follows the working edge, not the shown rank (memory challenge-rises-without-rank): the window reaches gate + 1 (`GATE_STRETCH`), the coaches run the one challenge policy (`challenge.ts`) on the workout's list runs as today, and `promo` pulls the unit nearest its next level. Guard: sweep S7 (offered tier and tempo keep rising with true ability while rank is flat).

### 4.7 Variation

At plan time each chosen item gets its variation axis from `rankAxes` (variety × weakness × open level) over the axes open for its sub-area (`axesFor`, the combination load); the coach's `varyArm` uses that pick. A variation take credits the axis's home sub-area (owner 12-18); its coverage counts for that unit.

### 4.8 Hands-free

The plan is one run: blocks and items follow each other with the count-in, no tap between takes (memory hands-free-practice). Only a game block or a mode change that needs another input (mic ↔ MIDI) asks one tap; the plan orders blocks so each input mode is contiguous.

### 4.9 The offer gate

Every candidate (unit and item) passes `canOffer`; the gate is the only "may this be offered" rule (SPEC-PROGRESS-MODEL §15). Closed Comping/Solo steps with an unpassed Harmony prerequisite look closed (owner 12-18) and steer through `unlock`.

### 4.10 One selector, two modules

`select.ts` gains `unitNeed`, `pickUnits(units, minutes, ctx)` and `leadRotate`; it keeps `needOf`, `pickSet`, `pickBudget`, `nextVisit`. The **workout** calls `pickUnits` per area then `pickBudget` per unit. The **key session** (`keyCoach.keySelect`) calls `pickUnits` over the key-based units of the day's key (its slots = the session's units; the key round supplies `owed` for key-based units, BYKEY P2 gives Touch and Time their own units) then `pickSet`. Deleted: `dailyAllocation.pickCells` / `cellPool` scoring (it stays a candidate builder), `dailyPlan.ts:478` own pick, `keyCoach.leadRotate`, the `touchtime` shared group.

## 5. Sweep tests (content-proof)

One fixture builder `fakeCatalogue()` (audit test 10) makes a synthetic registry (areas, sub-areas, steps with levels, NEEDS edges, tracks); every test below runs on it and on the real catalogue, so a content change breaks a test, never the spec.

| # | Test | Asserts |
|---|---|---|
| 1 | `wo-fixture-move` | step X moves L3 → L5 in sub-area S: a learner at S level 3 stops being offered X and is offered it at 4/5, with no code change (plans compared through the offer gate only) |
| 2 | `wo-fake-subarea` | a registered fake sub-area (registry row + 3 steps + KNOWN_EMPTY entries) is visited ≥ 1 time within a window at 20 min × 5 sessions |
| 3 | `wo-weekly-coverage` | 4 weeks × each pace × one- and two-track learners: every open unit visited ≥ 1 per window when capacity allows (§4.2 4), never below the DA table's area counts; the weakest unit visited more than the strongest |
| 4 | `wo-no-literals` | static: no family id (`'k-…'`, `'control'`, …), area id, track id or level number literal in `dailyPlan.ts`, `dailyAllocation.ts`, `select.ts`; the allowlist starts at today's count and only shrinks to zero |
| 5 | `wo-rotation` | 14 sessions with ≥ 2 open units in an area: no unit leads two sessions running unless a tempo build or the hierarchy gate holds |
| 6 | `wo-cold` | sessions < 2 h apart are one session: no new retention visit, no new `owed` credit, no second warm-up |
| S7 | `wo-challenge-rises` | a simulated learner improving at a fixed rate with rank frozen: the offered tier and tempo rise every window |
| S8 | `wo-one-selector` | static + spy: every unit/item choice in the workout and the key session goes through `select.ts` (no scoring elsewhere) |
| S9 | `wo-no-style` | no `focusOf`, `styleGroupOf`, `jazzFirst`, `emphasis`, `StyleGroup` reference outside the style taster; a one-track classical learner gets 0 jazz-O units |
| W1 | warm-up sweep | SPEC-WARMUP §5: the workout's first item of each block takes its warm-up from `warm.ts`; no warm block exists |
| 7–9 | level-test sweeps | SPEC-LEVEL-TEST-ADAPTIVE §7 (shared fixture) |

## 6. Measure

### 6.1 What the workout measures

The workout moves no level by itself: its takes are graded by the coaches and credited by the one engine (`creditOf`, `promote()`, frozen pass rules). It owns only **selection**. Procedure per item = the item's own (the step's practice procedure: staff / symbols / memory; memory measure-every-item); grader = the shared take grader; level inputs = the existing sub-area evidence; pass rule = frozen.

### 6.2 Calibrating the selection (guess constants)

Simulation over the real selector (spec-check §2 style): 200 synthetic learners per pace and track mix, 8 weeks: (a) coverage ≥ 1 visit per open unit per window when capacity allows; (b) time to the next area level vs today's area-only workout must not be slower for any profile; (c) a learner weak in one sub-area gets ≥ 1.5× its visits. Then the two calibration accounts' real sessions replayed. Step 0 (`churn.py 7`, 2026-12-18): no constant re-tuned twice. Learner-facing delta: coverage of Touch/Time/Reharm/keyOnly sub-areas goes from ~0 to weekly (BYKEY table: touchtime 0–1 of 10 sessions); cost ≈ 2–3 builder days, ~15 test files (daGolden re-recorded once). No safety net catches "never visited": build.

## 7. Spec-check (the checklist, answered)

1. Evidence unit: unchanged (items, cold takes); the workout adds none.
2. Pass rule: frozen; every count here is sessions ≥ 2 h (`COLD_GAP_H`); calendar only for spaced-review forgetting.
3. Memory vs skill: the freshness decay of SPEC-AREA-MEASURE §1.2 applies to the items as today; `owed` prefers new realisations (rankAxes) over the same item.
4. Tier / level: through `creditOf`, `promote()`; the workout reads `subLevel` and `promote()` inputs only.
5. Ready → round → level: a unit with `promo` = 1 drops out of the score; the area round (`da-round`) serves it.
6. Challenge rises: §4.6, S7.
7. Courses: keys (full sub-areas, two tracks); guitar, bass (areas as units until their tables land); voice (its area/sub-area rows; `vocalWarm` field); drums (one track, its areas as units; its `da` share row is registry data, migration step 1); Ear (one track, the seven Ear areas with their skills as sub-areas, §2.1; same selector, same allocation, same coverage rule). Every course is on the one engine; no course keeps a separate plan.
8. Modules: daily workout (this spec), key session (shares the selector §4.10), By topic (item rotation, unchanged), Today plan (= the workout), level test (separate spec), rounds (area round kept), My song / piece coach (piece-link bonus only), games (game block), licks / Encore (hosted units).
9. Inputs: MIDI and mic items both candidates; a unit whose items cannot be judged on the learner's input (`MIC_BLIND_FAMILIES`-like registry flag) is "not measured" and gets practice minutes only when the learner opts in; never a guessed level.
10. Beginner day 1: units open at L0 (scales, dynamics, pulse, build, connect, bass, lines, melodic, reading, pieces …); the plan shows 3–4 blocks with names, no zeros, no empty block (an area with nothing open is not shown).
11. Returner after 2 weeks: `owed` is full for every unit and `due` lights retention checks: the first sessions favour cold checks of the weakest units; after 3 months the 60-day refresh trigger re-serves closed items (calendar), the warm-up's gap factor is at its cap.
12. Strong player placed high: placed sub-area levels (hollow "Placed") feed `L_u`; units below the window are review-only; `promo` steers to confirm placed levels.
13. Teacher view: the plan's units and reasons are visible to the teacher (existing coach "reasons" line), tilt stays ±10 % on registry `tilt` areas.
14. Offline / reload / device: the plan is computed from synced records and stored with the session (resume after Back/reload, memory never-lose-progress); a device switch recomputes from the same records (deterministic: seeded by session start).
15. Gaming: tiny sessions (< 2 h apart = one session) earn no new coverage; farming one easy unit is prevented by `recent` and `owed`; warm-up takes count as visits but credit nothing measured.
16. Wrongly held back: a missing content tier makes a unit not open (never owed); a hard NEEDS edge steers to its teacher; mic learners: not-measured units never block an area level beyond the existing rules.
17. Constants: §4.1 table and `SUB_MIN_BLOCK` are **guess** (reasons in §4.1), calibrated per §6.2, with the lexicographic fallback if the gates fail; `newMax` is the learner-rate book's (existing).
18–19a. Display: the workout screen's block row becomes "Area · Sub-area" (English area name in its own `<bdi>`, translated sub-area name) plus one reason line ("weakest", "closest to next level", "not this week", "check from last time"); a legend for the reason marks. Needs a mockup first (§9 Q1); then one Hebrew and one English screenshot at 390 px and 1280 px with the longest names ("Harmonize a melody", "Left-hand harmony") and long reasons; no mid-word breaks.
20. No two layers: §8.
21. Amendments: §9.
22. Owner principles checked: tracks (no style), sessions-not-days, lead-rotation, challenge-rises-without-rank, hands-free, everything-connects, exercise-fits-one-screen (blocks are lists, the exercise screen unchanged), no-discouraging-zeros, symbol-legend, unified-engines, content-registry, course-priority-order (piano first).

Adversarial simulation (spec-check §2): the workout moves no level; the four learner sims are run on §6.2 (coverage, time-to-level) to show no profile slows; memoriser: owed counts realisations (rankAxes avoids the last mark), so repeating one item never fills coverage.

## 8. What is deleted (no two layers)

- Style focus. **Selection sites deleted by this spec:** `dailyPlan.ts:14, 17, 46, 343, 349, 351, 436, 586-588` (`focusOf`, `styleGroupOf(focus.main/also)`, `jazzFirst`), `keyIndex.ts:660, 663, 758`, `keyMatrix.ts:10, 140` (`focus` / jazzFirst in `shapeKey`), `dailyPlan.ts:364` block H `tier === 'rest'` style rungs (an elective is a track tag, SPEC-TRACKS §6), `:407` `improvStyleFor`, `dailyAllocation.ts:30-32` `JAZZ`, `StyleGroup`, `styleGroupOf`, the 0.7 / 0.3 branch, `workout2.ts:458, 658`, `drills/plan.ts:547`, `todayTech.ts:16, 170, 272-273, 299`, `drillWarm.ts:14, 56`, `Drills.tsx:225, 878, 917, 977, 1070, 1121, 1185, 1239, 1289, 1379` (`ds.emphasis` and `focusOf`), `aiTilt.ts:23, 153`, `PracticeKeys.tsx:108, 255, 259`. **Other readers re-pointed to the tracks accessor** (`tracksOf` + the jazz electives; same behaviour where a style only labelled content): `App.tsx` (`:345, 4202, 4221, 4223, 4838, 4848, 5133, 5404, 5582, 6162, 6281, 7010`), `CoachTilt.tsx:24-25, 49-50`, `ProgressTime.tsx:15-16, 104-105`, `ImprovStudio.tsx:42, 186`, `LickTrainer.tsx:7, 581, 842`, `NameGroove.tsx:4, 74`, `Path.tsx:13, 199`, `SettingsScreen.tsx:17, 246`, `jazzFold.ts:60`. The style taster (`StyleTaster.tsx`, SPEC-STYLE-FOCUS §9, re-pointed to electives by SPEC-TRACKS §5) is the only survivor. S9's allowlist starts at today's count of these sites and only shrinks. The screens among them (`ProgressTime`, `CoachTilt`, `SettingsScreen`, `Path`) get the §7 item 18 screenshots when their text changes.
- The shared `touchtime` group: `subGate.ts:82, 85, 90` `TOUCH_TIME_GROUP`, `subRungs.ts:19`, `sessionFrame/drills.ts:88, 90` → Touch and Time are their own units (BYKEY P2).
- Literals: every item of §1's hard-coding list, replaced by §2.2 fields.
- Selection layers: `pickCells` / `cellPool` scoring, `dailyPlan.ts:478` pick, `keyCoach.leadRotate`, `touchtime` group, `weekCover` by ISO day, `keyMatrix.ts:169` keyOnly filter.
- Warm-up layers: per SPEC-WARMUP §3 (WARM_ROTATION, warm block, `warmMinutes`).
- The classic fallback (`todayPlan.ts`, `workout2.ts` classic path) and the Ear course's own game plan: deleted; every course is on the one engine (§2.1).

## 9. Decisions (owner 2026-12-18)

1. **Workout screen: block row "Area · Sub-area" + one reason line?** Decided: yes; mockup first (owner rule "build screens from the approved mockup").
2. **Courses without track tables.** Decided by owner rule (the separate "core" default is rejected): ONE workout engine for every course; a course without a track table is simply one track (§2.1); nothing about it is visible or special-cased. Each course's own track table, when one is approved (SPEC-TRACKS §7), only adds rows. Today's guitar "pop" preset becomes the guitar track's preset row.
3. **Ear course.** Decided by owner rule (the "keep its game plan" default is rejected): the Ear course uses the same sub-area planning (§2.1): its seven areas, their skills as sub-areas, the same selector.
4. **`SUB_MIN_BLOCK` 4 minutes?** Decided: 4 (the DA dose minimum of Time; enough for a warm take + 3 takes); calibrate in §6.2.
5. **Key of the week (calendar) stays?** Decided: yes, as a key policy for display ("this week's key"); it never counts coverage.
6. **Daily cap and XP** unchanged (6 full takes per item, then half; practice-session-rewards). Decided: yes.

## 10. Migration

- No stored data changes except: coverage moves from ISO-day `weekCover` to session-based counts read from the take log (computed, nothing written); the `da.share` column keys change from style groups to tracks (code table, not user data); `styleFocus.main/also` already map to tracks (SPEC-TRACKS §6).
- Order: (1) registry fields (every course's `tracks` row, the `da` share rows of drums and the Ear areas) + no-literals sweep (allowlist frozen); (2) `select.ts` `unitNeed` / `pickUnits` / `leadRotate` with tests 1–6, S7–S9 on `fakeCatalogue`; (3) the workout on units; (4) the key session on `pickUnits` (BYKEY P2–P5 land here); (5) delete §8; (6) `daGolden` re-recorded once, `keySessionSubArea` extended (BYKEY regression test).
- Amended specs: SPEC-DAILY-ALLOCATION (§3.3 shares per track, §3.4 doses as registry fields, DA rule 1 warm line removed, coverage by sessions), SPEC-DAILY-WORKOUT (superseded for the matrix by this spec), SPEC-PRACTICE-BY-SUBAREA §10 (the workout plans by sub-area, not only gates), SPEC-KEY-SESSION / KEY-SESSION-2 (the unit selector, lead by unit), SPEC-STYLE-FOCUS (fully superseded except the taster), SPEC-TRACKS §5 row "Daily workout and DA" (points here), SPEC-WARMUP.

## Owner decision 2026-12-18: nothing leaves the pool

A step passed anywhere (practice, level test, a confirmation take) never leaves the selection pool of the workout, the key session or the variation engine. Its visits get rarer as it is retained (spacing by need), and each return is harder in proportion to how far the learner's sub-area level is above the step's level: tempo from the tempo engine at the learner's level, then an extra variation axis from rankAxes (key, hands, range, voicing, rhythm). Sweep test: a passed step at least two levels below the learner is offered again within the review window, and never at its original pass tempo or without a variation.

## Owner decision 2026-12-17 (late): level-gap weight

The pick also weighs each area's and sub-area's gap below the learner's weighted level in the other areas (target: an even profile), capped at about one third of a session. One term in `rankAxes`, shared with every mode of practice; see SPEC-PRESENTATION-MODES, owner decisions 2026-12-17 (late).

## Owner decision 2026-12-22: when material returns

1. **Checks owed lead a block.** An item at its target that still owes checks is back every 2–3 sessions, before new work, in at most half of the block's minutes (`CandCell.check`, `select.ts checkCarriers`, `CHECK_SHARE`). A check counts one minute of the budget. The rest of the block is planned as in §4. The rule is in SPEC-SPIRAL-PRACTICE §5.
2. **A return after a break** (`engine/comeback.ts`):

| Days away | Plan | Tempo |
|---|---|---|
| 1–6 | the usual plan | as left |
| 7–14 | the comeback: one short easy block (10 minutes) | as left |
| 15–30 | the comeback | down with the gap (`decayOf`, SPEC-WARMUP §2.1) |
| more than 30 | the **return session** (`RETURN_MINUTES` = 15, never over the learner's own length) | down with the gap |

   The return session: a short welcome line; first the exercises the learner was on (at most 3, one area), opened down by the gap; then the cold checks (`dailyPlan.ts returnChecksOf`, at most 6 takes): passed cells whose review is due, in a key their level requires, one per sub-area before a second, the highest level first; then items that still owe a check. Each is one take at the target, every hand. A clean one restores the key at once. A missed one costs nothing and is practised after the checks.
   The level test is offered on Today to a tested learner: never forced, once per gap (`courseStart.returnOfferFor`).
   Nothing shown counts days, names a loss or shows a zero (the streak chip shows the flame alone at 0).
3. **The challenge clock is the session's.** A workout is one coach run per block. Each block started the hazard's clock again, so in blocks of 5–9 minutes almost no challenge came. `chalSessionStart` carries the clock, the gap and the count over the blocks (SPEC-PRACTICE-LOOP §3.6.2).

Guesses: `CHECK_RETURN`, `CHECK_SHARE`, `RETURN_GAP_DAYS`' session length, 3 easy exercises, 6 checks.
