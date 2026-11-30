# Review: SPEC-PROGRESS-MODEL v12.11, §15 "One offer gate" (round 17)

Reviewer: independent. Scope: §15 (all subsections), the changelog §0.25, and the morning-relevant code on redesign-v2 at HEAD `c6947ed7`:
- `src/engine/offer/gate.ts` and `graph.ts`;
- `src/ui/dailyPlan.ts` (0.151.1, plus the uncommitted `DEFAULT_CHAIN_OFF_UNTIL_OG2B` line, treated as intended);
- `src/engine/daHome.ts`, `drills/keyMatrix.ts`, `drills/keyIndex.ts`, `drills/plan.ts`, `workout2.ts` (`conceptStepOf`), `courseStart.ts` and `pathPrereq.ts`.

Also checked against SPEC-DAILY-ALLOCATION v16.5, SPEC-TEACHER-VIEW v32.4, SPEC-LEVEL-TEST v2.11, SPEC-PLACEMENT v3.12, SPEC-BADGES v13.8 and SPEC-SKILL-MAP v7. None of these has changed since round 16.

## Verdict: NOT CLEAN (2 major, 7 minor)

Round 16's two majors and seven minors are fixed as written. Two new problems remain:

1. **Due checks.** The code withholds due reviews of closed cells whose cadence, Harris or HS edge is unmet. The spec's E4 (i) forbids that. §15.8 does not list the gap, and its C5 row describes the code wrongly.
2. **Rows 1–3 in the hub.** Enforcing them in `drills.hub` is presented as "today's behaviour", but it is new. It empties the hub plan of a guitar "well" learner straight after the course-start taste. This is the same pattern as round 16's drummer, now caused by a row-1 edge.

---

## Round 16 findings: verification

| R16 | Status | Evidence |
|---|---|---|
| M1 playing-source edges in drill selectors | **Fixed**, except for the new major 2 | §15.2 (b): not applied in the listed drill selectors; applied as today in `buildPath` / `path.next` / `da.concept` / `da.earPath`. Row 13 is "path only until OG-2b". The OG-1 behaviour list says the same twice. C18 now reads "never capped by a tier floor". The `legacy` stamp counts only the edges the item's selectors apply. `og-playing-source` has the four drill-selector fixtures plus a path fixture. `og-interim-floors` names `jazz-1` / `voicings-2` / `control-11`. **Code agrees:** graph.ts holds only rows 1–3 (`harmonyFlow`, `harris`); `daLearner` passes no `steps`; `doseLevelsOf` sees no edge into `k-rhythm` / `control` |
| M2 taste per pick | **Fixed** | E3 defines the check per catalogue pick, with earlier picks counted as met. "Beyond" means the tier, or rows 1–3 / `OWNER_MUSICAL`. Synthetic and non-catalogue picks are never beyond. `tierOf` / `areaOf` take the maximum (`OfferItem` comment). The entry examples are corrected. `og-taste-labelled` has the no-label fixtures (guitar `g-chords-2`, drums `d-rock-1`, the Ear ramp) and the "well" label. Checked against courseStart.ts: guitar "new" `g-chords-2` (:415), "well" `g-jazz-4` (:423), drums `d-rock-1`, Ear `basics-highlow` 1 → `find-tonic` 1 → `basics-highlow` 2 (:390). Before OG-2b a non-rung level has no ceiling (OG-2a, "everything else"), so none of the new picks is beyond. The Ear "well" taste (`seventh-chords:1` ← `triads:1`, `OWNER_MUSICAL`) is labelled, as Q-OG-6 intends |
| m1 walk fixture | **Fixed** | "exactly two confirm checks, `topic:triads:1` and then `topic:seventh-chords:1`" (§15.6) |
| m2 walk fallback | **Fixed** | A ticked or Placed source is taken first, the lowest tier on an OR edge. Otherwise the first unmet source in graph order is taken and served as the ordinary next step with no confirm. The fixture is in `og-path-own-evidence` |
| m3 `tickb` prefix | **Fixed** | §15.1: writers write only `ax:all:tickb:8:<k>`; readers union both prefixes. `ax:all:tickb:` does not match LT §6.3's `ax:all:ticked:*` union (LT :749–755), so a pre-bits build never min-merges over an encoded value. A-LT-OG and C16 match. LT itself is amended only through the block, as the other relays are |
| m4 `entered` for tastes | **Fixed** | §15.1 Entered: "`start.taste` and `start.real` never write `entered`, in either mode" |
| m5 `OWNER_MUSICAL` contents | **Fixed** | 7 pairs. Each one checked at pathPrereq.ts: :27 `seventh-chords:1` ← `triads:1`; :32 `extensions:1` ← `seventh-chords:1`; :34 `borrowed-ext:1` ← `progressions:3`, `seventh-chords:1`; :101 `jazz-chains:1` ← `jazz-changes:2`; :102 `reharm-spot:1` ← `jazz-changes:2`; :109 `polychords:1` ← `extensions:2` |
| m6 the default chain on the legacy floor | **Fixed** | §15.3.1: before OG-2b the window and interim evidence (3) both read `levelTier` (dailyPlan.ts:121–126 at HEAD). Re-derived: a target in the shape has `levelTier` ≤ `matrixTierOf`, and the window and fallback sources are ≤ the target's tier, so (3) always holds. The no-op claim is sound. The uncommitted line turns the chain off in `daLearner`, which is the same result (minor 7) |
| m7 citations | **Fixed** | Preamble `opensAt` :587, with the §15.4 per-file line bases stated. At HEAD, 0.151.1 added one import line, so keyIndex.ts sits +1 (`opensAt` :588, `rungReady` :752, its call :895). That is consistent with the stated base `bdfbb1b5` |

---

## Major

### 1. Due checks of closed cells are withheld when an explicit edge is unmet; the spec says they never are, and §15.8 does not list the gap (§15.2 E4 (i), §15.6 fixed fixtures, §15.7 A-DA-OG, §15.8 C5)

**Problem.**
- **What the spec requires.** E4 (i) says "every item with a measurement due, whether or not it carries `entered`" (due cold checks and FSRS reviews, `cellDue`) waives (a) **and (b)**. Three places repeat it:
  - `offer-gate-exceptions`: "E4 (i)–(ii) are never filtered by (a) or (b)";
  - the fixed fixture "a closed item whose prerequisite becomes unmet after a content audit still getting its due check (E4 (i))";
  - A-DA-OG: "never blocked by (a) or (b)".
- **What the code does.**
  - `keyMatrix` (keyMatrix.ts:180–181) runs `rungReady` → `offerSpecs` in mode **`'plan'`** on every shape cell, closed or not. A closed cell whose row-1–3 edge is unmet is dropped (`if (!lvl) return []`) before its `need.due` is looked at. This is the 0.150.4 behaviour.
  - Every consumer of that output never sees the cell: `key.matrix`, `today.tech`, `review.dueClosed` (`dueClosed`, todayPlan.ts:85) and `da.coverage`.
  - `daPlan` adds a second filter. A due closed cell (`s = 2`, picked by `pickCells` when `due ≤ today`, dailyAllocation.ts:253) goes through `canOffer(…, 'retained')`. Since 0.151.1 that branch is `ok = available && !unmet.some(e => e.kind === 'explicit')` (gate.ts:142), and its comment states the opposite rule: "its reviews wait too".
- **§15.8 is wrong about this.** C5's "Today" column says `'retained'` "passes whenever available". That was true at 0.151.0, not at 0.151.1. Its "Required" column says "E4 (i)–(ii) as now". No C row mentions `keyMatrix`'s plan-mode drop of due cells. §15 claims "every place the code must follow the spec is listed in §15.8", so the fix pass would leave this as it is.
- **Live cases.**
  - The owner's calibration accounts: any `k-cadlib` / `g-cadlib` cell closed before 0.150.4 without its flow source. The owner's trigger was `k-cadlib-3`.
  - From OG-1, every cell closed before a newly added edge: `cadences-7` ← `cadences-3` | `k-cadlib-27` (minor triads), and the audit's drill pairs.
  - Their FSRS reviews and cold checks silently stop until the source closes. The spec's own fixture fails.

**Fix (choose one, and state it).**
- **(a) Keep the spec.**
  - Add a C row: `keyMatrix` keeps a closed cell with `need.due ≤ day` regardless of `rungReady`. Gate it in mode `'retained'` as E4 (i), or skip `rungReady` for `need.s === 2`.
  - gate.ts's `'retained'` branch splits (i) from (iii): a due measurement waives (a) and (b); continued practice needs `entered` and no unmet musical edge (C5).
  - Correct C5's "Today" column to the 0.151.1 code.
- **(b) Keep the code.** Amend E4 (i): "a due check of an item closed **before** its musical prerequisite closed waits for that prerequisite (the owner's `k-cadlib-3` case)". Remove or reword the "content audit … still getting its due check" fixture and `offer-gate-exceptions`' clause, and relay the change to A-DA-OG and A-H2-9. This one is an owner-visible measurement choice: a stopped review is not a miss under H2 §1.6, because "due" means "offered", but the item's FSRS state ages.

### 2. Rows 1–3 in `drills.hub` are new behaviour, not today's, and they empty a "well" guitarist's hub plan after the taste (§15.2 (b) "Playing-source musical edges until OG-2b", §0.25 M1, §15.5 OG-1 behaviour list and `og-interim-floors`, §15.4 `drills.hub`)

**Problem.**
- **The claim is wrong.** §15.2 (b) says drill selectors keep "today's behaviour exactly", with "only rows 1–3 … enforced there, **as `rungReady` does today**". §0.25 says the same. But today `rungReady` runs only in `key.session` and `key.matrix` (keyIndex.ts:895, keyMatrix.ts:181). `drills.hub` (`currentLevel` / `candidates`, plan.ts:233–262), `coach.*`, `dose.*`, `drills.inKey` and the classic workout apply **no** edge at all. So rows 1–3 there are an OG-1 delta. `og-interim-floors` ("every legacy floor gives the same set through the gate as before") cannot hold for them, and §15.5's behaviour list does not name them.
- **Live case: a new guitarist who reports "well".**
  1. `TASTES.guitar.well` plays `g-jazz-4` (courseStart.ts:421–423). Its takes are credited (E3), so `g-jazz` becomes the only "used" family. `activeFamilies` returns `used` as soon as it is non-empty (plan.ts:241–242).
  2. `currentLevel(g-jazz)` is `g-jazz-1` (not done).
  3. `g-jazz-1` waits for `g-cadlib-12`'s 7th grips (row 1; graph.ts:53; keyIndex.ts:704). The learner has no `g-cadlib` takes, so the edge is unmet.
  4. `drills.hub`'s required change is "none → `offerFilter`" on that current level. It drops `g-jazz-1`, and the hub's technique plan is **empty**.
  5. Even under an `offerRank` walk to the next allowed level, §15.3.1 makes `g-jazz` an `'explicit'` family: every level gets an edge or a `CHAIN_ROOTS` entry, and `g-jazz-4` now waits for `g-cadlib-13` (row 1, v12.11). So the walk either skips `g-jazz-1` upward or finds nothing.
  6. Nothing in the hub serves `g-cadlib-11` / `-12`, because `g-cadlib` is not an active family. Only the matrix on Today might, if the learner uses it.
- This is round 16 major 1's pattern again (a gate in a selector with no route to its source), caused by a row-1 edge instead of row 13.

**Fix.**
- Correct the wording in §15.2 (b) and §0.25. Rows 1–3 in `drills.hub`, `drills.inKey`, `coach.*`, `dose.*` and the classic workout's family blocks are an **OG-1 delta**. List them in §15.5's OG-1 behaviour list, and take them out of `og-interim-floors`' "same set as before".
- Give those selectors round 16's option (b) for rows 1–3: **when a family's current level is blocked only by rows 1–3 edges whose source is in another family, serve the source family's lowest allowed level in `'plan'`**. Flow entries such as `g-cadlib-11` and `k-cadlib-27` are roots, so they pass. Never serve a lower level of the blocked family. Register this as a duty of `drills.hub` and `coach.next`.
- Add an `og-playing-source` (or new) fixture: a guitarist who played the "well" taste has a non-empty hub plan containing `g-cadlib-11` or `-12` (or an allowed `g-jazz` level), never an empty one.

---

## Minor

1. **§15.8 describes 0.151.0, not 0.151.1 (§15.8 header, C5, C7, C11, C13, C18, C19).**
   - C5's "Today" column is wrong (major 1).
   - C7: `chainOf` now also accepts `drillStart` (dailyPlan.ts:163–169), and the uncommitted line turns it off entirely until OG-2b (:147, :178).
   - C13 is partly done: `closedIndexOf` cleans the families and shares the memo (graph.ts:132), while `prereqEstablished` still builds per key.
   - C18 is **done**: a non-rung level gets tier 0 and area `''`, so it has no ceiling (dailyPlan.ts:139–140). C19 is **done**: `sightItem` uses `sightLevelOf` (:244, :362).
   - C11 is still open: `keyLadderPicks` calls `rungReady` without `'key.session'` (keyIndex.ts:895).

   **Fix:** re-base §15.8 at 0.151.1. Mark C18 and C19 done and C13 partial, record the chain switch under C7 ("off in `daLearner` until OG-2b; remove the constant then"), and correct C5.
2. **Interim chain evidence (1) is one level too generous (§15.1 "Interim chain evidence", §15.3.2 row 14).** The spec says `drillStartOf(family)` **≥** the source's level number. So the target at `start + 1` is met by the start level itself, which the learner has not passed. That serves `start + 1` before `start`. The code uses **`lv.level < start`** (dailyPlan.ts:168: "a level below the family's placed / tested start"). **Fix:** read "the source's level number < `drillStartOf(family)`". Row 14's "(1) holds in a hub for every level up to its current one" stays true, through own evidence for the done levels.
3. **The v12.11 `g-jazz-4` ← `g-cadlib-13` edge and the `cadences-7` edge are missing from graph.ts, and §15.8 has no row for them.** They are OG-1 deltas (§15.5). But `og-taste-labelled`'s "well" fixture depends on `g-jazz-4`'s edge, and C1–C19 is the fix pass's list. **Fix:** add a C20: "`harmonyFlow` (graph.ts:36) gains `tech:g-jazz-4` ← `tech:g-cadlib-13` (inversions pick; a non-keyed hub target, §15.3.1) and `tech:cadences-7` ← `cadences-3` \| `k-cadlib-27` (minor triads pick)".
4. **`conceptStepOf` can never meet a `tech:` source (§15.2 (b), path bullet; workout2.ts:1037, graph.ts:193–195).**
   - `edgeMet` sends every `tech:` source to `keyedMet`. The learner `conceptStepOf` builds has no `closedIn` or `touched`, so `keyedMet` is always false.
   - The `else if (learner.ticked.has(...))` branch is then skipped, so a ✓ source never counts.
   - The spec says path selectors meet playing sources by any ✓ or Placed. No row covers this.
   - There is no live effect today: the only concept steps with `tech:` sources are `topic:drum-read:1` and `topic:drum-style:1` (pathPrereq.ts:134–135), and drums is not a DA course.

   **Fix:** add a C row: in `edgeMet`, a non-keyed path target whose source is a `tech:` step is also met by `ticked` (and Placed, until OG-2b), as the path bullet says.
5. **Row 19 contradicts the path interim for Placed playing sources (§15.3.2 row 19, §15.2 (b) path bullet, §15.1 "Never evidence").**
   - Row 19 says that from OG-1, any explicit edge to a Placed step waits for that step's `pquick`.
   - The path bullet says that until OG-2b, playing-source edges on the path are met by a Placed source.
   - `pquick` exists for topic steps only (LT §6.2 order 3), so row 19 cannot be met for a Placed `tech:` source. Example: `licks:keys:1` ← `tech:jazz-1` for a placed pianist.
   - §15.1 lists "a Placed step (for explicit edges)" as never evidence, without the interim exception.

   **Fix:** row 19's explicit-edge branch reads "explicit edges other than playing-source edges, which follow §15.2 (b) until OG-2b". Add that exception to §15.1's "Never evidence" row.
6. **Some selectors are in neither list of §15.2 (b).**
   - The drill list and the path list leave out: `workout.suggest` / `workout.game` (the classic workout, which is still Today for drums, voice and Ear), `strengthen`, `lessons.next`, `encore.featured`, `legacy.workout`, `path.game`, `path.probe`, `games.*`, `daily.sets` and `teacher.today`.
   - For those, the general rule (b) would apply row 13 from OG-1. That would bring round 16's drummer stall back wherever the classic workout picks a drum family level itself instead of through `drills.hub` / `coach.*`.

   **Fix:** classify every §15.4 id. `workout.*`, `strengthen` and `encore.featured` go with the drill selectors; `lessons.next`, `path.game` and `path.probe` with the path. `games.*` and `daily.sets` carry no musical playing edges (row 10 is `flow`). State that E2 / E3 selectors are unaffected.
7. **The default chain is described two ways (§15.3.2 row 14, §15.5 OG-1 list, dailyPlan.ts:145–147).** The spec says the chain applies "everywhere, from OG-1", is a no-op in the matrix and the hubs, and changes "the coach's / hub's walk" at OG-1. The intended code says that until OG-2b, drill selectors keep today's behaviour and the chain stays off. For the matrix and the doses the two are equivalent (minor m6 above holds). For the coach and the hub walk they are not: the spec has a delta there, the code's rationale has none. **Fix:** say in row 14 and the OG-1 list that drill selectors apply no default-chain edge until OG-2b (the code's form, equivalent in the matrix by construction). Keep the OG-1 delta only for the path's window, or state explicitly that the coach and hub walk is an OG-1 delta and that `DEFAULT_CHAIN_OFF_UNTIL_OG2B` covers `daLearner` only.

---

## Morning-relevant rules: code against spec

| Rule | Spec | Code (HEAD + the intended uncommitted line) | Agree? |
|---|---|---|---|
| Rows 1–3 only in drill selectors | §15.2 (b) | graph.ts `PREREQ_EDGES` = `harmonyFlow` + `harris` only; `daLearner` passes no `steps`; default chain off (`DEFAULT_CHAIN_OFF_UNTIL_OG2B`) | **Yes** for `da.coverage` / `da.dose` / `dose.sight` / `key.*`. The hub is major 2. `g-jazz-4` / `cadences-7` are not built yet (minor 3) |
| Entered items respect explicit edges | E4 (iii): never waives a musical edge; E4 (i): due checks waive (b) | `'retained'` blocks on any unmet explicit edge, for due checks too; `keyMatrix` drops them first | **(iii) yes; (i) no** (major 1). "Played" in place of `entered` is C6 |
| Placement and `drillStart` kept | §15.1 interim evidence; OG-2a | matrix tier = `matrixTierOf` (placement); doses use `currentLevel(…, drillStart)` (dailyPlan.ts:374); sight uses `start` (:243–244); `placedBelow` only orders cells | **Yes** (strict `<` against the spec's `≥`: minor 2) |
| Hub doses: no new ceiling | C18; OG-2a | `tierOf` = 0 and `areaOf` = `''` for `kind: 'level'`, so the ceiling is ∞; `doseLevelsOf` filters only on edges, and rows 1–3 reach no `k-rhythm` / `control` level | **Yes** |

## Other checks that passed

- **Data shapes:**
  - The taste's `OfferItem` (`kind: 'taste'`) and its per-pick rule are consistent with E3 and `start.taste` / `start.real` (`'plan'`, then `'test'`).
  - The `oc` digest (A-TV-OG) is unchanged and consistent with TV v32.4.
- **Relays to the other specs:**
  - A-LT-OG's prefix change matches LT §6.3's union rule. PL v3.12 is unaffected.
  - A-BADGES-OG and A-SM-13 are unchanged.
  - DA v16.5's Ready row (:455) is replaced by `canOffer(step).ok` as stated.
- **The registry** still lists 46 selectors, and its `allowed` modes satisfy E1's ban on `'browse'` for Today, Path, workout, dose, DA and coach.

No spec was edited and nothing was committed. No throwaway files were created.
