# Review: SPEC-PROGRESS-MODEL v12.9, §15 "One offer gate" (round 15)

Reviewer: independent. Scope: §15 including the new §15.8, its pointers (§0.23, §14.1, §14.2), and the code at HEAD `bdfbb1b5`: `src/engine/offer/gate.ts`, `graph.ts` and their callers (`keyIndex.ts` `rungReady`, `keyMatrix.ts`, `ui/dailyPlan.ts`, `workout2.ts` `conceptStepOf`). Checked against SPEC-DAILY-ALLOCATION v16.5, SPEC-TEACHER-VIEW v32.4, SPEC-LEVEL-TEST v2.11, SPEC-PLACEMENT v3.12, SPEC-BADGES v13.8, SPEC-SKILL-MAP v7 and SPEC-SOCIAL v2.6. The working tree has no uncommitted changes under src/, so the parallel fix pass is not visible here.

## Verdict: NOT CLEAN (3 major, 10 minor)

Round 14's five majors are addressed in substance, and most of the minors are closed. Three things still stop it from being clean:

1. **The taste fix overshoots.** The E3 terms ("never credited", "never re-offered by any other selector", "before any measured take") apply to every taste, including the in-level "new" and "a bit" ones. That makes the first session of every new learner uncredited. It makes entry items such as `cadences-1`, `d-rock-1`, `g-chords-2` and `b-time-1` unofferable for good, and it rules out the day-3 real-music card.
2. **The confirm route does not work for technique, vocal or lick sources.** DA and A+ never serve technique nodes on the path or the concept line. Drill selectors have no confirm route at all. So musical edges with a playing source still stall: `topic:drum-style:1`, `topic:drum-read:1`, and row 13 in the hubs (`jazz-1` ← `k-vl-3`, …).
3. **§15.8 misses one built defect that offers wrongly.** `daLearner` gives every non-rung hub level the tier `styleRungTier(l)` against the matrix tier. So the Time and Touch doses lose their current level, against OG-2a's "everything else: no ceiling".

---

## Round 14 findings: verification

| R14 | Status | Note |
|---|---|---|
| M1 level-ticked source stalls the frontier | **Fixed for concept sources; not fixed for playing sources** | Flow edges take level-covered, and `og-flow-level` covers them. Musical topic sources get a `pquick` confirm. Musical technique, vocal and lick sources rely on "the source itself, served as the next step", which DA / A+ forbid and drill selectors cannot do (major 2). Class precedence is ambiguous (minor 1) |
| M2 interim chain evidence | **Fixed** | `drillStart`, `placedTier` and the legacy floor meet default-chain edges until OG-2b. `og-interim-floors` has the placed-at-T5 learner. That fixture still fails for families with a row-13 edge (major 2), and the behaviour list overstates the change (minor 4) |
| M3 taste | **Registered, but the terms are wrong** | `start.taste` / `start.real`, Trigger A names, the `assertShown` cards and Q-OG-6 are all present and the citations check out (courseStart.ts:385, :466, :483, :492, :498, :578, :610; App.tsx:2760, :2789, :2863, :4230, :4239, :4303; CourseStart.tsx:577, :580, :639). The bound and the no-credit rule are wrong (major 1) |
| M4 shape key, budget, PR sample | **Fixed** | The key is instrument, families, tier and rows. 32 entries ≥ 27. The v12.9 arithmetic reproduces (piano 30–34 s, guitar 19–22 s, ≈ 62–70 s single-thread, ≈ 35 s wall). Minor 9 covers probes that bypass the "matrix family" split and the sample sum |
| M5 legacy `entered` | **Fixed** | Stamped only when every musical edge is met. E4 (iii) never waives a musical edge. `og-cadlib-first` has a no-takes learner and the legacy variant |
| m7 tick source bits | **Fixed** | `yyyymmdd * 64 + srcBits` fits in 10 digits (20261130 × 64 + 63 = 1 296 712 383 < 2³¹). Merge is min / OR. `newlyTicked` upgrades. LT §6.3's writer filter is amended. No code reads these rows yet (grep: no `ticked:8` in src) |
| m13 `offerCeil` digest | **Fixed** | `oc: { [course]: number[] }`. The size checks out: 41 areas give about 145–150 bytes, and 177–185 bytes when every value is −1. It is in the drop order, the disclosure and `tv-disclosure-exact`. The old name is still used twice (minor 5) |
| Other minors (1–6, 8–12, 14–17) | **Fixed** | Checked: `planned` and its guard rule; the real card components (all 12 bindings exist at the cited lines); Trigger A only on selection; glob exemptions; `todaysItems` (ladder.ts:290, plan.ts:276 / :282); exist vs trigger; `BAND_TIER` and the chip choice as E1; E4 (i) without `entered`; `entered` on the first `EarTrial`; the interim cap; `g-cadlib-13` row-free (graph.ts:52; `closedIn` → `prereqEstablished` ignores the row); the "at least one source" rule; `pickAt` / `warmOf` / `plus2`; `minDiff` for path games only; the base-2 learner; `pickProbes`' fallback in `'plan'`; the teacher's added forms; OG-2a lands with OG-1; the §14.1 relays; `entered.by` widened; tiers ≤ 3. The registry has 46 rows, as stated |

---

## Major

### 1. The E3 taste terms remove in-level entry items for good and leave the first session uncredited (§15.2 E3, §15.4 `start.taste` / `start.real`, §15.6 `og-taste-labelled`, §14.2 Q-OG-6, §15.5 behaviour list)

**Problem.** E3 now covers every `tasteFor` / `realMusicFor` result. Its bound is "once per course, before any measured take there, never re-offered by any other selector", and its takes are "never practice and never credited (no `ItemState`, no `EarTrial`, no tick, no XP, no `entered`, no evidence)". `og-taste-labelled` asserts that a taste item "never appear[s] in another selector's output for a learner who saw them". Round 14 asked for this only because a few "well" tastes sit above the flow. The fix applies it to all 21 tastes and 18 real-music cards (courseStart.ts:385–496, :578–610), and most of those are entry items:

- **Entry items become unofferable for good.** Examples: keys "a bit" uses `cadences-1`, which `og-cadlib-first` requires as the T0–T1 entry; guitar "new" uses `g-chords-2`; bass "new" uses `b-time-1`; drums "new" uses `d-rock-1`; Ear "new" uses `basics-highlow` 1–2 and `find-tonic` 1. The taste takes write no `ItemState`, so they are not evidence either. Every default-chain successor of these items then rests on interim evidence until OG-2b, and on nothing after that. `og-taste-labelled` and `og-cadlib-first` contradict each other for any keys "a bit" learner.
- **The first session of every new learner earns nothing.** Today it does: App.tsx:2777–2781 resets `drillSessionXp` and runs the taste as a measured drill session, and "the vocal level's result is its first win" (App.tsx:2755). That breaks §15's own invariant ("It decides what may be offered, never what counts. A take on any item, offered or browsed, is measured and credited", the §15 preamble). It also collides with "no discouraging zeros" (0 XP and 0 minutes after a real first session) and with BADGES' firsts, which read practice events.
- **"Before any measured take" excludes the real-music card.** That card is the day-3 / sessions 1–6 moment ("Day 3 … measured", App.tsx:2786), which always comes after measured takes. "Under the same terms" (the `start.real` row) means it can never be shown.

**Fix.**
- Keep E3 only as the waiver. A taste item is offered under E3 (it waives (a) and (b)) **only when its plan-mode verdict would fail**. It carries "A taste of what's ahead" only then.
- Credit its takes as any take is credited (the §15 preamble): `ItemState`, `EarTrial`, XP, minutes and badges, but **no `entered`**, so it never enters E4 (iii) rotation. Those takes may count as own evidence, because they are measured takes on the item.
- Drop "never re-offered by any other selector". Replace it with: "a taste item above the ceiling or past an unmet edge is not re-offered by any `'plan'` selector until the gate allows it".
- Drop "before any measured take" for `start.real`. Its bound is once per course in sessions 1–6, as today.
- Rewrite `og-taste-labelled` to match: label only on waived items; `entered` absent; XP present. Add a fixture: a keys "a bit" learner who played the taste is still offered `cadences-1` by `key.matrix`.
- Restate Q-OG-6 as being about the waiver only.

### 2. Musical edges with a technique, vocal or lick source still stall: no selector can run their confirm route (§15.2 (b) "Confirm, don't stall", §15.3.2 rows 8 and 13, §15.5 OG-1 deltas and `og-interim-floors`, A-DA-OG)

**Problem.** For a level-ticked or Placed playing source, §15.2 (b) says "the source itself, served as the next step (mode `'plan'`)". No selector can do that:
- **DA / A+.** The path is a curriculum of concepts: "Technique nodes on the path are derived from practice and never served" (DA §0 decision 4, Q18; PM §5 A+). DA's concept line serves only `topic` / `lesson` steps and checkpoints (DA §3.6 "Ready"). So does the built `conceptStepOf` (workout2.ts:1026). A-DA-OG's confirm bullet does not amend this.
- **The sources are never served elsewhere.** A source at or below the area level is below the drill frontier. `drills.hub`'s current level starts at `drillStart` and moves up. H2 §1.7a weights below-frontier items at 0.5 and has a no-easier rule. §15.2 (c) says "nothing in §15 sends a learner back to an easier item". So the source never closes on its own takes.
- **Placement never helps.** `placedTier`, `drillStart` and Placed steps are "never evidence" for explicit edges (§15.1). The interim chain evidence meets only default-chain edges.

Live cases from pathPrereq.ts:
- **Concept targets with playing sources, row 8 (musical by §15.3.1):** `topic:drum-read:1` ← `tech:d-notation-2` and `tech:d-rock-2` (two AND edges, :134); `topic:drum-style:1` ← `tech:d-jazz-1` and `tech:d-latin-1` (:135). A drummer at Level 3 with those steps ✓ by level never gets either concept.
- **Row 13 in drill selectors**, which is new at OG-1 ("from OG-1 also in the key matrix and every drill selector"): `tech:jazz-1` ← `tech:k-vl-3`, `voicings-2` / `k-lh-4` ← `arpeggios-7`, `control-11` ← `k-read-1`, `g-reading-1` ← `g-first-8`, `b-read-1` ← `b-first-8`, `d-jazz-1` ← `d-shuffle-1` (pathPrereq.ts:177–199). A pianist placed past `k-vl-3` whose `jazz` family starts at level 1 loses `jazz-1` from every hub and Today plan. `k-vl-3` is below that family's start, so no planner serves it. Today the hubs do not apply row 13, and the path counts a Placed source as taken (path.ts:1382). `og-interim-floors` ("the same hub current level … as before OG-1") fails for such a learner.
- **Lick, transcription and repertoire steps:** `licks:keys:1` ← `tech:jazz-1` and `rep:drums:*` ← `tech:d-*` (pathPrereq.ts:119–125, :245–255). These have the same gap wherever those steps are not served as technique.

**Fix (choose one, and state it with A-DA-OG and §15.4's rows).**
- (a) **A measured confirm take.** A blocked selector (`path.next`, `da.concept`, `drills.hub`, `coach.*`, `da.dose`) serves a **confirm take of the source** in mode `'test'` (E3): one short take of the source level at its target tempo (keyed: in this key or 2 others). Passing it writes the tick bit `pquick` (path) or closes the source by `levelDone` (drills). Amend DA §3.6 so the concept line may carry one such take (2 min, `STEP_MIN`), and amend A+'s "never served" to "never served except as a confirm take".
- (b) **Until OG-2b, keep today's semantics for row 13 in drill selectors.** A row-13 source is also met when `drillStartOf(sourceFamily)` is above the source level, or the source step is Placed (path.ts:1382 parity). OG-2b then replaces this with (a).

Either way, add fixtures: the drummer at Level 3 gets `topic:drum-style:1` after at most one confirm per source; the placed pianist's `jazz-1` stays in the hub plan. Add row 13 to `og-interim-floors`.

### 3. §15.8 misses a built defect: `daLearner` puts a `styleRungTier` ceiling on every non-rung level (§15.8, §15.5 OG-2a "everything else: no ceiling")

**Problem.**
- `daLearner` (dailyPlan.ts:108) sets `tierOf` for any `kind: 'level'` item that is not a ladder rung to `styleRungTier(l)` = min(5, ⌊(level − 1) / 3⌋) (keyIndex.ts:327). It gives every area `ceiling: opts.tier` = `matrixTierOf` (dailyPlan.ts:126, :133).
- `doseLevels` (dailyPlan.ts:241–247) runs the Time and Touch dose families (`k-rhythm`, `control`; neither is a ladder rung) through `offerFilter` with that ceiling.
- So a learner whose core-scale tier is 3 loses every `k-rhythm` / `control` level ≥ 13 from the dose, the current level included. If every level is filtered out, `timeLv.length > 0` is false and the owed dose silently drops out of `allocate` (dailyPlan.ts:256).
- OG-2a allows `styleRungTier` only for "styled rungs and drum grooves" and says "everything else: no ceiling (as today)". `og-interim-floors` ("every legacy floor gives the same set") would fail.

A related defect: `dose.sight`'s gate item uses the spec kind as `levelId` (dailyPlan.ts:221: `levelId: String(sight.drill.spec.kind ?? 'read')`). Its node `tech:<kind>` does not exist, `chainOf` finds no level, and the gate is a silent no-op, although §15 lists `dose.sight` as gated in 0.151.0.

**Fix.** Add two rows to §15.8:
- **C18:** `daLearner.tierOf` returns no tier (no ceiling) for non-rung levels until OG-2b, except styled levels and drum grooves (the OG-2a list).
- **C19:** `dose.sight` passes the reading level's id (`sight.drill.levelId` or the family's current level).

Add a `og-interim-floors` case: a Time Level 3 pianist at core tier 3 with `k-rhythm` current level 13 gets that level in the dose.

---

## Minor

1. **Edge classes have no precedence (§15.3.1 "Classes", §15.3.2 owner-named list).**
   - The owner-named bullet makes "triads → 7ths → extensions" and "substitutions" musical. Its own examples are row-8 edges with concept sources: `topic:seventh-chords:1` ← `topic:triads:1`, `topic:extensions:1` ← `topic:seventh-chords:1`, `topic:jazz-chains:1` ← `topic:jazz-changes:2`, `topic:borrowed-ext:1` ← ….
   - The mechanical rule ("row, then source kind") makes these `flow`, so `og-edge-class` cannot be built as written.
   - Default-chain edges "carry `flow` for the record" but belong to no row of the rule.

   **Fix:** an explicit `OWNER_MUSICAL` table of (target, source) pairs that takes precedence over row and source kind. `og-edge-class` checks that table first and exempts `kind: 'default-chain'`.
2. **"The first such source" is not well defined (§15.2 (b)).** In `og-path-own-evidence`, the first level-ticked source of `k-cadlib-5` is `k-cadlib-29`. That step is itself blocked by `k-cadlib-28`, then by `-27`. The spec says the source "passes the gate, since its own musical sources are met or confirmed first", which is circular. **Fix:** walk back to the deepest level-ticked or Placed source whose own edges are met, and confirm that one. This is what yields `k-cadlib-27` in the fixture.
3. **`pquick` for `lesson:` sources (§15.2 (b), A-LT-OG).** LT §6.2 order 3 is "topic steps only" (the quick check is built from the step's question items). Lesson sources are `flow` by §15.3.1, so they never need a confirm (unless minor 1 makes one musical). **Fix:** say "a topic source", or amend LT §6.2 for lessons.
4. **The default chain is a no-op in the matrix until OG-2b, but the spec lists it as a change (§15.1 interim (3), §15.3.2 row 14, §15.5 OG-1 list).** A chain source has tier ≤ the target's tier ≤ `matrixTierOf`, so interim evidence (3), "the source's legacy floor ≤ `matrixTierOf`", always holds. In the hubs, (1) holds for every level up to the current one. "The default chain applies in the matrix and drill hubs" is therefore not a behaviour change before OG-2b. **Fix:** say so in row 14 and the behaviour list. The OG-1 delta is the path's window, plus the coach's and hub's `offerRank` walk.
5. **Stale name `offerCeil` (A-TV-OG bullets 3 and 4, §0.22).** The leaf is now `oc`. **Fix:** rename it in both bullets.
6. **The Q-OG-2 recommendation is stale (§14.2).** It still reads "only default-chain edges are level-covered", but the v12.9 decision adds flow edges. **Fix:** "musical edges need own evidence (with a confirm check); flow and default-chain edges are level-covered".
7. **Citations drifted with 0.151.0.** §15 cites HEAD `099e8c64` for keyIndex.ts, but the cited lines moved:
   - `keyLadderPicks` :883 (cited :869); its `rungReady` call :897 (row 4 cites ":883" as the caller);
   - `rungReady` :751 (cited :750); `openKeyRungs` :557; `opensAt` :587; `jazzShift` :554;
   - `harrisPrereqOf` :627; `HS_PREREQ_KEYS` :640; `hsPrereqOf` :641; `hsPrereqMet` :651; `prereqEstablished` :668;
   - `cadPrereqOf` :685; `CAD_TRANSFER_KEYS` :721; `cadPrereqMet` :723; `PrereqMemo` :735;
   - `keyWeekCoverage` :809; `keyCeilings` :848.

   **Fix:** re-cite against `bdfbb1b5`, or state the base per table.
8. **C11 should also cover the selector id.** `keyLadderPicks` calls `rungReady` without a selector (keyIndex.ts:897), so `key.session` verdicts are stamped as `key.matrix` (the default at :751), and `assertOffered('key.session', …)` would fail. **Fix:** add this to C11.
9. **The PR budget's matrix-family split leaks (§15.6 Sizes).**
   - In 0.151.0, `da.dose` and `da.concept` come out of `daPlan`, which calls `keyMatrix` first (dailyPlan.ts:204). `review.dueClosed` comes out of `todayTechPlan`, which also uses the matrix.
   - If their probes call those entry points, all 67 piano learners pay a warm `keyMatrix` (≈ 1 s), and the estimate grows by about 67 s.
   - The proportional sample sums to 301, not 300.

   **Fix:** put these three in the matrix family, or have their probes call `daLearner` + `doseLevels` / `conceptStepOf` / `dueClosed` directly. Fix the rounding.
10. **Tick-row compatibility is stated loosely (§15.1 "The tick source").** LT §6.3 says readers union every modulus "so … an older build never lose[s] a tick". An older build reads `yyyymmdd * 64 + bits` as a day and min-merges it against its own plain values, dropping the bits on write-back. The decode rule (a value ≥ 10⁹ carries bits) is implicit. **Fix:** state the decode threshold, and state that pre-bits builds are unsupported after migration (no users).

---

## §15.8 C1–C17 against the code

| # | Cited | Verified | Note |
|---|---|---|---|
| C1 | graph.ts:13 | yes | `EdgeSource` at :12 has only `cad`, `harris`, `hs`, `flow`, `default-chain` |
| C2 | graph.ts:98 | yes | every `ctx.steps` edge is `source: 'flow'`, with no class |
| C3 | graph.ts:153 | yes | the comment at :150–151 says "level-covered is not built"; non-tech sources read `learner.ticked` |
| C4 | graph.ts:137–141 | yes | with no key, the source must be closed in ≥ 1 key. This also applies to gate.ts:129's default-chain edge (`keys: 'same-or-transfer'`), so a hub level's chain source must be *closed* in a key, not passed (`levelDone`). C4's fix covers it |
| C5 | gate.ts:138–142 | yes | `'retained'` returns `available` |
| C6 | dailyPlan.ts:210 | yes | |
| C7 | dailyPlan.ts:139 | yes | the loop returns the first predecessor whenever its tier ≥ t − 1, a higher tier included |
| C8 | gate.ts:42, workout2.ts:1016 | yes | `course: 'ear'` hard-coded at :1023 and :1026. See major 2: `conceptStepOf` cannot serve a technique confirm |
| C9 | gate.ts:97 | yes | depth = `edgesInto(...).length`; family order = `charCodeAt(0)` |
| C10 | dailyPlan.ts:137, :179 | yes | also :125 (`areaOfFam`) and :180 |
| C11 | keyIndex.ts:756 | yes | plus minor 8 |
| C12 | keyMatrix.ts:124, :138 | yes | |
| C13 | dailyPlan.ts:154, keyIndex.ts:766 | yes | |
| C14 | gate.ts:22 | yes | |
| C15 | courseStart / App | yes | but see major 1 for what "E3" should mean |
| C16 | LT §6.3 | yes (not in src yet) | |
| C17 | registry, scan, `assertShown` | yes (not built) | |
| **missing** | dailyPlan.ts:133, :221, :241–247 | — | major 3 (C18, C19) |

"Where the spec follows the code" also checks out: the `EdgeFrom` / `pick` shape, `*` + `except`, `group`, `appliesTo`, `TRANSFER_KEYS`, `EXPLICIT_FAMILIES` with `licks` (graph.ts:89), `edgesInto(n, ctx)` with `ctx.steps`, `closedIn` / `touched` injection with no keyIndex import, `offerFilter` keeping input order (gate.ts:156–158), `compareRank`, `assertOffered` through `learner.stamp`.

## Other checks that passed

- **SPEC-SOCIAL v2.6, SPEC-SKILL-MAP v7, SPEC-PLACEMENT v3.12:** no new conflicts from v12.9. A-SM-13, the Ear level test under E3, and friend challenges and shares under E1 are unchanged.
- **SPEC-TEACHER-VIEW v32.4:** the `oc` size, its drop-order position and the disclosure line are consistent with §4.3's 8 KB budget. The `entered` stamp and the tick bits are registered with §4.2's writer registry.
- **SPEC-BADGES v13.8:** A-BADGES-OG is unchanged and consistent, apart from the taste no-credit rule (major 1).

No spec was edited and nothing was committed. No throwaway files were created.
