# Review: SPEC-PROGRESS-MODEL v12.13, §15 "One offer gate" (round 19)

Reviewer: independent. Scope: §15 (all subsections), the changelog §0.27 and the status line. Code read at the committed HEAD `7dbad5e2`; its last code commit is `d05360f9` (0.151.2, the strengthen gate), on top of `c1399ec2`. Uncommitted work is not judged. Files read:
- `src/engine/offer/gate.ts` and `graph.ts`;
- `src/ui/dailyPlan.ts`;
- `src/engine/drills/keyMatrix.ts`, `keyIndex.ts`, `plan.ts`, `coach.ts`, `levelTest.ts`;
- `src/engine/pathMastery.ts`, `path.ts` (`ladderOrder`, `NON_MONOTONE_FAMILIES`), `App.tsx` (the strengthen call sites);
- `tests/strengthenGate.test.ts`.

Also checked against SPEC-DAILY-ALLOCATION v16.5, SPEC-TEACHER-VIEW v32.4, SPEC-LEVEL-TEST v2.11, SPEC-PLACEMENT v3.12, SPEC-BADGES v13.8 and SPEC-SKILL-MAP v7. None of these changed since round 18.

One measurement was run with a throwaway vitest file, deleted after use: per family, the legacy-floor tier of each level (rung `min`, else `styleRungTier`) and whether the level has an edge (`hasEdgesInto`).

## Verdict: NOT CLEAN (2 major, 3 minor)

Every round-18 finding is fixed as worded. Both majors come from the new class H current-level rule (C23), which v12.13 wrote for **any** family.

1. **`offerRank` order** reorders the hub and the coach in 32 families that have no edge at all. This contradicts `og-interim-floors` and §15.2 (c).
2. **"`drillStart` only for levels that have no explicit edge"** throws away the level test's placement for every level that carries a rows 1–3 edge. A pianist placed at `k-cadlib` 12 or `k-sharm` 21 is sent back to levels the test proved. This contradicts LT §4.

---

## Round 18 findings: verification

| R18 | Status | Evidence |
|---|---|---|
| M1 `strengthen` | **Fixed (spec)** | The §15.4 row now says: closed, due items go through E4 (i) (`e4: 'due-closed'`), and everything else goes through `'plan'`, Placed / `tested` and level-ticked steps included. The class D cell repeats this. `og-cadlib-first` names `strengthen` and has a placed variant. `og-strengthen-gated` and C26 are added. The committed code went further than the spec: see minor 1 |
| M2 hub and coach | **Fixed as worded, but the new rule is wrong** | Class H (1)–(3), §15.4 `coach.start` / `coach.next` / `drills.hub`, C23, the `og-interim-floors` exception and `og-hub-source-family` (2)–(3) all carry round 18's fix (a)–(c). Applied to every family, the rule produces majors 1 and 2 |
| m1 E4 discriminator | **Fixed** | `OfferCtx.e4` is required with `'retained'` (a missing `e4` throws). `OfferVerdict.exception` gains `'retained-due'` / `'retained-q17'` / `'retained'`. `assertOffered` checks `'due-closed'` in dev. C25 cites gate.ts:23 (`closedDue?`) and :146–147, both correct at 0.151.2 |
| m2 assertion 2 | **Fixed** | "unless the verdict is E2, E3 or E4 (i)–(ii) …; for E4 (iii) (`'retained'`), every musical edge is met by own evidence" |
| m3 C21 | **Fixed** | C21 says a cell closed on its full drills (`needOf(ds0, …)`) is never removed. When not due it stays listed but not offered. It records 0.151.2's `closedDue` (keyMatrix.ts:183–185, correct) as partly done. One citation is stale (minor 2) |
| m4 class K / C24 | **Fixed** | Class K now says "except partly for `key.week` and `today.week`". Both registry rows say "partly gated". C24 is added. Two line numbers are off (minor 2) |
| m5 default-chain wording | **Fixed** | OG-1 deltas: "the default chain on the path's window (row 14)". §15.3.1: "Before OG-2b drill selectors apply no default chain (row 14) … the path uses it with the legacy floors". `levelTier` is cited at :121–126, which is correct |
| m6 citations | **Mostly fixed** | C2 :110, C3 :189, C4 :173–177, C11 :895 / :752 all match. C6 and others still cite pre-0.151.2 lines (minor 2) |
| m7 A-H2-9 | **Fixed** | "Due checks and probes of **closed** items are E4 (i). A not-closed item's due cold check is E4 (iii) … the gate never causes one." |

---

## Major

### 1. Class H orders every family by `offerRank`, which reorders 32 edge-free families and breaks the climb (§15.2 (b) class H (1); §15.4 `coach.start`, `coach.next`, `drills.hub`; §15.8 C23; §15.5 `og-interim-floors`; §15.2 (c))

**What the spec says.** Class H (1): "the current level of **any family** in the hub and the coach is the first level that is allowed and not done, **in `offerRank` order**". `coach.next`: "the next level is the next allowed level by `offerRank`, not level + 1". `offerRank = [tier, depth, familyOrder, levelOrder, option]`, so **tier sorts first**.

**What the code does today.**
- `currentLevel` (plan.ts:233–237) takes the first not-done level in catalogue order, at or above `drillStart`.
- `coachStart` (coach.ts:266–273) starts from `bg.from` (the start or the skilled `firstTogether`) or from `bg.walk` / `resumeAt`, then takes the first level that is not `solid`, in catalogue order.

**Measured.** For piano, guitar and bass, I sorted each family's levels by (legacy-floor tier, level) and compared that with catalogue order. Of the families with **no edge at all**, 32 differ. Examples:

| Family | Catalogue order | Sorted by tier |
|---|---|---|
| `scales` | scales-4 (T2), then scales-5 (T1) | scales-5 before scales-4 |
| `arpeggios` | arpeggios-3 (T3), then arpeggios-4 (T1) | arpeggios-4 first |
| `k-reharm` | k-reharm-4 (T8), then k-reharm-5 (T1) | k-reharm-5 first |
| `advanced` | advanced-1 (T5), then advanced-2 (T0) | advanced-2 first |
| `g-solojazz` | g-solojazz-1 (T8), then g-solojazz-4 (T1) | g-solojazz-4 first |
| `b-std` | b-std-1 (T7), then b-std-4 (T1) | b-std-4 first |

Others: `fingers`, `control`, `k-bebop`, `k-indep`, `k-harrisline`, `k-tpair`, `k-dimcol`, `k-keylick`, `k-keyx`, `k-modes`, `g-fretting`, `g-picking`, `g-legato`, `g-scales`, `g-arps`, `g-harrisline`, `g-bebop`, `b-pluck`, `b-fret`, `b-chord`, `b-scale`, `b-walk`, `b-barry`, `b-cadlib`, `b-harrisline`, `b-legato`.

The families with rows 1–3 edges change too. For example, `k-sharm`'s appended levels 43–48 sit at T3–T5 among T7–T8 neighbours.

**Why it is wrong.**
1. **It contradicts `og-interim-floors`.** That test requires "the same hub current level, the same coach start … as before OG-1 … except families with a rows 1–3 edge". C23 changes the current level of every family above at OG-1, so the test cannot pass.
2. **It sends a learner backwards in the middle of a climb.**
   - A pianist working on `scales-4` (not done) is moved to `scales-5` because it is lower-tier.
   - `coach.next`'s "next allowed level by `offerRank`" is undefined after `scales-4`: `scales-5` ranks **below** it, so it is either skipped for good or served as a step down.
   - This is what §15.2 (c) forbids ("an item in progress keeps its own climb; nothing in §15 sends a learner back to an easier item"). §15.2 (c) also limits `offerRank` to a **tie-break** for selectors with no ordering rule of their own. The hub and the coach have one: catalogue order from `drillStart`.
3. **It drops the coach's own start rules**: the background `from`, the skilled `firstTogether`, and the `walk` / `resumeAt` resume.

**Fix.** Keep today's order and add the gate on top. Rewrite class H (1)–(3), the three §15.4 rows and C23 as:

> "The hub's and the coach's current level is **today's level** (`currentLevel`: the first not-done level in catalogue order from `drillStartOf`; `coachStart` with its background, skilled and resume rules), with these changes:
> - **(1)** when that level is blocked by rows 1–3 edges, serve the blocking source's current level: its first level, in catalogue order, that is allowed and not done (its own `drillStart` does not skip a flow source). This applies in the same family (`k-cadlib-4` → `k-cadlib-27` → `-28` → `-29`) or another (`g-jazz-1` → `g-cadlib-11` / `-12`). When the source is not allowed either, recurse;
> - **(2)** never serve a done level;
> - **(3)** `coach.next` promotes to the next level in catalogue order that the gate allows.
>
> `offerRank` stays a tie-break only."

Remove `orders: 'offerRank'` from `coach.start`, `coach.next` and `drills.hub`, or keep it only for ties. This also clears an internal contradiction: class H (1) defines the current level as an **allowed** level, but (2) then speaks of "that level" being blocked.

### 2. "`drillStart` only for levels that have no explicit edge" discards the level test's placement (§15.2 (b) class H (1); §15.4 `coach.start`, `drills.hub`; §15.8 C23; §15.5 `og-interim-floors`; LT §4)

**What the spec says.** "`drillStart` raises the start only for levels that have no explicit edge (§15.1: `drillStart` is never evidence for an explicit edge)".

**Why that does not follow from §15.1.** §15.1 forbids using `drillStart` to **meet an edge**. Skipping `k-cadlib-1…11` for a learner placed at 12 meets no edge, because none of those levels is a source of `k-cadlib-12`. Every `k-cadlib` level except 27–29 waits for `k-cadlib-29` (`k-cadlib-*` wildcard, graph.ts:46). LT §4 defines `drillStart` as "where that family's practice starts (the level after the hardest step beaten)", and LT owns what a test writes.

**Measured levels with an edge.**
- `k-cadlib`: levels 1–26 and 28–29 (only 27 has none).
- `k-sharm`: 12, 14, 16, 18 and 35 (Harris per-option edges; with no option in the context, `applies` drops them, so the level itself is allowed).
- `harris`: 27–29.
- Guitar: `g-harris-2`, `-7` and `g-harm-9`.

**The live cases.**
1. **`k-cadlib` placed at 12.** Passing `k-harm-4` places `'k-cadlib': 12` (levelTest.ts:130). Once `k-cadlib-27…29` are done, every `k-cadlib` level is allowed. `drillStart` is ignored for all of them, so the hub and the coach serve `k-cadlib-4` (T1), then `-5`, `-1`, and so on: eleven levels the test proved.
2. **`k-sharm` placed at 21** (`k-sharm-37`, levelTest.ts:133). `drillStart` is ignored for `k-sharm-12` (T6, an edge, allowed with options narrowed), so it comes before `k-sharm-21` (T7).
3. **Inconsistent tests.** `og-interim-floors`' exception says such families "start at the flow's first allowed level". That has no meaning for `k-sharm`, `harris` or `g-harm`, which have no flow entry.

**Fix.**
- **(a) In class H / C23:** "`drillStart` skips levels exactly as today. Only a **source of an unmet rows 1–3 edge** into the current level is served below the start (the flow `k-cadlib-27…29`, a Harris scale, an HS chain). Once that edge is met, the current level returns to today's level, which is ≥ `drillStart`."
- **(b) In `og-interim-floors`:** "… except where today's current level is blocked by a rows 1–3 edge; then the blocking source's current level is served (C23)".
- **(c) Add to `og-hub-source-family`:**
  - a pianist placed with `drillStart['k-cadlib'] = 12` and `k-cadlib-27…29` done gets `k-cadlib-12`, never `k-cadlib-1…11`;
  - a pianist placed with `drillStart['k-sharm'] = 21` gets `k-sharm-21`, not `k-sharm-12`.

---

## Minor

1. **The strengthen gate is committed, but the spec still schedules it for OG-1 and calls it ungated (§15.2 (b) class D; §15.4 `strengthen`; §15.6 `og-strengthen-gated`, `og-cadlib-first`, `og-interim-floors`; §15.8 C26).**
   - **What the code does.** `d05360f9` (0.151.2) passes every `strengthenDrills` pick through `rungReady` in `'plan'` now, through `strengthenGate` (pathMastery.ts:243–261). A closed item whose `cellDue` is ≤ today passes whatever its edges. `tests/strengthenGate.test.ts` covers the placed pianist, the flow opening in C only, and the due / not-due closed `k-cadlib-3`.
   - **What the spec says.** Class D: "none until OG-1 has fully landed". The `strengthen` row and `og-strengthen-gated`: "from / after OG-1's hub change". C26's Today column: "served ungated". `og-interim-floors`: "class … D selectors apply no edge before OG-1's hub change, so their sets equal today's".
   - **One more gap.** The code decides "closed and due" **per drill**: `itemStatus` plus `cellDue` on one item (pathMastery.ts:253). §15.2 E4 says the caller decides on "the **full** item (every drill of the cell, `needOf(ds0, …)`)".
   - **Fix.**
     - Move `strengthen` to class K's "enforced now" column, or add "except `strengthen`, enforced since 0.151.2" to class D.
     - Mark C26 "**done** in 0.151.2 (`d05360f9`); remaining: the `e4: 'due-closed'` field (C25)".
     - Change `og-strengthen-gated` / `og-cadlib-first` to "from 0.151.2" for `strengthen`, and exclude `strengthen` from `og-interim-floors`' class D equality.
     - State that `strengthen`'s unit is the drill item (a level drill in one key), so the per-drill closed / due test is the E4 (i) decision for it.

2. **§15.8 and the strengthen row are not re-based at 0.151.2, although the status line says "re-cited at 0.151.1 / 0.151.2".**
   - The §15.8 header still reads "HEAD `c6947ed7` plus the fix pass's **intended** `DEFAULT_CHAIN_OFF_UNTIL_OG2B`". The constant has been committed since `c1399ec2` (dailyPlan.ts:147, :178).
   - Stale lines:

     | Row | Cites | At `d05360f9` |
     |---|---|---|
     | C5 | gate.ts:142; Today column omits 0.151.2's `closedDue` | :146 |
     | C6 | dailyPlan.ts:224 / :230; Today column should add the `closedDue` it passes since 0.151.2 | :232 |
     | C21 | `matrixSummary` :252; `s === 2` :234 | :256; :238 (`fillMinutes` itself :234) |
     | C24, class K, `key.week`, `today.week` | `pickWeekKey` :203; `coverageOf(built, …)` :910 | :204; :913 (keyIndex.ts unchanged since `ef939338`) |
     | `strengthen` row, C26 | pathMastery.ts:214, :33, :207, :215–224 | `strengthenDrills` :219, `doneState` :38, `openedSteps` :211–212, the gate :228 / :243–261 |
     | `strengthen` row, C26 | App.tsx:3500, :3567, :3680 | :3582 (`strengthenStep`), :3676, :3830 |

   - **Fix:** re-base the header at `d05360f9` and update these rows.

3. **"Done" is not one predicate for the hub and the coach (§15.2 (b) class H (3); §15.4 `coach.start`).**
   - **The problem.** "A level that is already done is never served again" reads as one test for both selectors. They use different ones: the hub `levelDone` (3 stars, plan.ts:228) and the coach `solid` (`KEYS_TO_PROMOTE` clean keys, coach.ts:224–228).
   - **Fix:** "done = the selector's own completion test (`levelDone` for the hub, `solid` for the coach)". Alternatively, choose one and list the change as an OG-1 delta.

---

## Other checks that passed

- **Status line and changelog.** §0.27 and the v12.13 lines in the §15 header match the body.
- **The registry.** It still lists 46 selectors, and the class table covers each one exactly once. No Today, Path, workout, dose, DA or coach selector lists `'browse'`.
- **`OfferCtx` / `OfferVerdict` and the guards.** `offer-gate-exceptions` checks the missing-`e4` throw and the `exception` kind. Assertion 1 and assertion 2 use the same E4 split.
- **E4 and C21 against the code.** keyMatrix.ts:183–185 computes `need0` on the full cell (`ds0`) and skips `rungReady` only when `need0.s === 2 && need0.due <= day`. A closed cell that is not due is still dropped by `return []` (:187). C21 lists this as remaining.
- **Default chain.** `DEFAULT_CHAIN_OFF_UNTIL_OG2B` is checked at dailyPlan.ts:147 and defined at :178. §15.1's strict `<` matches :168.
- **The `k-cadlib` flow and the placed fixture.** graph.ts:44–46 (28 ← 27, 29 ← 28, `k-cadlib-*` except 27–29 ← 29) supports `og-hub-source-family` (2) and `og-cadlib-first`'s placed variant. Under the major-1/2 fix, a learner placed at 4 still gets `k-cadlib-27`: today's level `k-cadlib-4` is blocked, and its source chain resolves to 27.
- **Amendment blocks.** A-DA-OG, A-TV-OG, A-LT-OG, A-BADGES-OG and A-SM-13 are unchanged and consistent with their specs. A-H2-9 is fixed. DA's family dose (`doseLevelsOf`, dailyPlan.ts:373–379) reads `currentLevel` with `drillStart`. Its Time and Touch families carry no rows 1–3 edge, so majors 1 and 2 do not reach it.

No spec was edited and nothing was committed. The one throwaway probe test was deleted; `git status` shows no new file under `tests/`.
