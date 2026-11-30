# Review: SPEC-PROGRESS-MODEL v12.12, §15 "One offer gate" (round 18)

Reviewer: independent. Scope: §15 (all subsections), the changelog §0.26 and the status line. Code read at HEAD `7bd5f0f1` (`git show HEAD:`, so the uncommitted Start-button / C21 work is not judged):
- `src/engine/offer/gate.ts` and `graph.ts`;
- `src/ui/dailyPlan.ts` (with the intended `DEFAULT_CHAIN_OFF_UNTIL_OG2B` lines, as §15.8 states its base);
- `src/engine/drills/keyMatrix.ts`, `keyIndex.ts`, `plan.ts`, `levelTest.ts`, `topLadder.ts`, `itemStatus.ts`;
- `src/engine/pathMastery.ts`, `courseStart.ts`, and `App.tsx` (the classic-workout fallback).

Also checked against SPEC-DAILY-ALLOCATION v16.5, SPEC-TEACHER-VIEW v32.4, SPEC-LEVEL-TEST v2.11, SPEC-PLACEMENT v3.12, SPEC-BADGES v13.8 and SPEC-SKILL-MAP v7. None of these changed since round 17.

## Verdict: NOT CLEAN (2 major, 7 minor)

Every round-17 finding is fixed as written. Two new problems can produce wrong behaviour, and both are on the owner's trigger, a cadence rung served before the plain ii–V–I:

1. **`strengthen`.** Its registry row classifies "closed or stale steps" as E4 (i). But v12.12 narrowed E4 (i) to due measurements of **closed** items. The row would therefore waive rows 1–3 for Placed or level-ticked `k-cadlib` steps that the learner never played.
2. **The hub and coach under C23.** C23 does not define what happens when the blocking edge stays inside one family (`k-cadlib-4` ← `k-cadlib-29`). This is the normal case for a pianist the level test placed, because the test writes `drillStart['k-cadlib']`. For that same learner, `og-interim-floors` contradicts `og-cadlib-first` and class H.

---

## Round 17 findings: verification

| R17 | Status | Evidence |
|---|---|---|
| M1 closed-cell reviews | **Fixed** | E4 (i) now reads "a due measurement of a closed item … always served, whatever its edges", and (iii) "edges block only items that are not closed". The (iii) row covers a not-closed item's due cold checks ("not offered, so not due, H2 §1.6: no miss"). C5's "Today" column quotes 0.151.1 exactly (gate.ts:142 at HEAD: `ok = available && !unmet.some(e => e.kind === 'explicit')`). C21 names keyMatrix.ts:180–181; at HEAD, `rungReady` sits at :182 and `return []` at :183 comes before `needOf` at :190, as described. `og-closed-review` lists `key.matrix`, `today.tech`, `review.dueClosed` and `da.coverage`. The fixed-fixture line and A-DA-OG are reworded. "Closed" is sticky, so a served review cannot reopen the item into a blocked state (`itemStatus` reads `itemPass` over the history, itemStatus.ts:17–19). Two leftovers are minors 1 and 2 |
| M2 rows 1–3 scope | **Fixed** | The §15.2 (b) class table: only class K enforces rows 1–3 now. Classes H and D apply none until OG-1's hub change, which ships with C23. `og-hub-source-family` covers the "well" guitarist both before and after the change. §15.5's OG-1 list and `og-interim-floors` say the same. Code agrees: `currentLevel` / `candidates` (plan.ts:233–262 at HEAD) apply no edge. New defect: major 2 |
| m1 §15.8 re-base | **Mostly fixed** | C5, C7 (the switch at :147 / :178 with the intended lines), C13 partial, C18 and C19 done, and C11 open are all correct. Some citations are still at 0.151.0 (minor 6) |
| m2 strict `<` | **Fixed** | §15.1 (1) reads "source level < `drillStartOf(family)`", matching dailyPlan.ts:165 at HEAD (:168 with the intended lines, as cited) |
| m3 C20 | **Fixed** | C20 lists both edges. The cited lines match: `g-jazz-4` at courseStart.ts:423, `cadences-7` at topLadder.ts:126 |
| m4 `conceptStepOf` / `tech:` sources | **Fixed** | C22 is accurate: graph.ts:193–195 at HEAD sends every `tech:` source to `keyedMet` and skips `ticked` |
| m5 row 19 | **Fixed** | Row 19's explicit-edge branch excludes playing-source edges, and §15.1 "Never evidence" carries the same exception |
| m6 classify every selector | **Fixed** | 8 K + 7 H + 16 D + 5 P + 7 E + 3 G = 46, and each §15.4 id appears exactly once (checked one by one). Wrong cells: major 1 (`strengthen`) and minor 4 (`key.week`, `today.week`) |
| m7 row 14 | **Fixed** | Row 14: no default chain in drill selectors until OG-2b, in the code's form. A stale echo remains in §15.5 (minor 5) |

---

## Major

### 1. `strengthen` is mapped to E4 (i), which now waives rows 1–3 for unplayed Placed or level-ticked cadence steps (§15.4 `strengthen` row; §15.2 E4 and the class table; §15.6 `og-cadlib-first`)

**What the registry row says.** `strengthen` (`strengthenDrills`, pathMastery.ts:214) is listed "retained, plan | closed or stale steps → E4 (i); new keys of a closed level pass (a) by construction".

**What the code does.** `strengthenDrills` takes every technique step in `openedSteps`, i.e. `doneState` = `done` | `mastered` | **`tested`** (pathMastery.ts:33, :207). It keeps those below `MASTER_STARS` and pushes **all** drills of the step's level, including keys never played (:215–224). A `tested` step is a Placed step. Under §5.1 a step can also show ✓ only through "area level ≥ tier".

**Why it is wrong under v12.12.**
- E4 (i) now covers only "a due measurement of a **closed** item". A drill of an unplayed key in a Placed step is not a due measurement, and the item is not closed.
- Read as written, the row still sends these picks through E4 (i), which waives (a) and (b) outright.

**The live case.**
1. A pianist placed in the harmony section has `tech:k-cadlib-*` steps in the `tested` state, with no `k-cadlib-29` takes.
2. In the classic workout (still live for keys when DA is off or falls back, App.tsx:3044–3056, :3634, :3788), the strengthen block serves `k-cadlib-3` drills.
3. That is the owner's trigger, through a selector that `og-cadlib-first` claims to cover ("every selector that can return a `k-cadlib` … rung").
4. It also breaks `og-path-own-evidence`'s intent and row 19 ("a Placed step is not evidence").

**Fix.**
- Rewrite the row as: "retained, plan | class D. Items of the step that are **closed** and due go through E4 (i). Everything else, including new keys of an opened level and every item of a Placed or level-ticked step not closed on its own takes, goes through `'plan'`. From OG-1's hub change, rows 1–3 apply here as in class H."
- Name `strengthen` in `og-cadlib-first`'s trigger list.
- Add a fixture: a placed pianist with `tech:k-cadlib-3` `tested` and no `k-cadlib-29` gets no `k-cadlib-3` drill from `strengthenDrills` after OG-1's hub change.

### 2. C23 does not cover a block inside one family, and for placed pianists `og-interim-floors` contradicts `og-cadlib-first` (§15.2 (b) class H; §15.4 `drills.hub`, `coach.start`; §15.8 C23; §15.5 OG-2a `og-interim-floors`; §15.6 `og-cadlib-first`)

**What the level test does.** It writes `drillStart` for the cadence family. For example, passing `voicings-9` places `'k-cadlib': 4` (levelTest.ts:123); `k-keys-7` places 9 and `k-harm-4` places 12 (:128, :130).

**What the hub does with it today.**
- `activeFamilies` counts a family as used when `start[f.id] !== undefined` (plan.ts:240).
- `currentLevel(k-cadlib, …, start = 4)` returns `k-cadlib-4` (plan.ts:227–231).
- So today the hub and the coach serve `k-cadlib-4` to a placed pianist with no cadence takes.

**What the spec gives after OG-1's hub change.**
- `k-cadlib-4` waits for `k-cadlib-29` (the `k-cadlib-*` wildcard, graph.ts:46). That edge stays **inside the same family**.
- Class H and C23 define serving only "when a family's current level is blocked only by rows 1–3 edges whose source is **in another family**". They add "never a lower level of the blocked family".
- So the family's hub plan is either dropped (empty `k-cadlib`), or must serve `k-cadlib-27`, which the "never a lower level" clause can be read to forbid. §15.4's `drills.hub` row drops the "another family" condition, so the two texts disagree.
- The coach row says "for `k-cadlib` a fresh learner starts and stays at `k-cadlib-27`", but it does not say that `drillStart` is ignored for an explicit-edge target.

**The two fixtures cannot both pass.** Both run at OG-1 / OG-2a, which land together.
- `og-cadlib-first`: `coach.start` / `coach.next` serve only `k-cadlib-27` to a learner with no cadence takes at a technique tier of T2–T8.
- `og-interim-floors`: "a learner placed at T5 by the level test, with no takes, gets **the same hub current level, the same coach start** … as before OG-1".

For a placed pianist with `drillStart['k-cadlib']`, these give different answers.

**A second gap.** "The source family's **entry level** (its lowest allowed level)" serves an allowed level that is already done (for example `k-cadlib-27` or `g-cadlib-11` after it is done) instead of the next one, so the hub repeats a finished level and never reaches the blocking source.

**Fix.**
- **(a) Define the hub's and coach's current level under the gate, for any family:** the first level that is allowed and not done, in `offerRank` order (§15.2 (c)). `drillStart` raises the start only for levels that have **no explicit edge** (§15.1: `drillStart` is never evidence for an explicit edge). When that level is blocked only by rows 1–3, serve the blocking source's own current level. In the same family, that is the first allowed not-done level of the flow (`k-cadlib-27` → `-28` → `-29`). In another family, it is that family's first allowed not-done level (C23). Delete "never a lower level of the blocked family", or restate it as "never a level the flow puts after the blocked one".
- **(b) Make `og-interim-floors` read:** "… the same hub current level and coach start as before OG-1, **except families with a rows 1–3 edge after OG-1's hub change**, which start at the flow's first allowed level".
- **(c) Add to `og-hub-source-family`:** a placed pianist with `drillStart['k-cadlib'] = 4` and no cadence takes gets `k-cadlib-27` in the hub plan and as the coach start, never an empty `k-cadlib` and never `k-cadlib-4`. A guitarist with `g-cadlib-11` done gets `g-cadlib-12`, not `-11` again.

---

## Minor

1. **E4 (i) has no input in the interface (§15.2 `OfferCtx` / `OfferItem` / `OfferVerdict`; §15.8 C5, C21).**
   - **The problem.** `'retained'` now covers two rules with opposite edge handling: (i) waives everything, (iii) never waives a musical edge. But `canOffer` has nothing that says which one applies. "Closed" and "due" need the cell's drills, targets and pass log (`needOf` / `cellDue`, keyMatrix.ts:141–167), and the gate cannot rebuild those from an `OfferItem`. `OfferVerdict.exception` is `'retained'` for both, so neither the property test nor `assertOffered` can tell them apart.
   - **Fix.** Add a discriminator, e.g. `OfferCtx.retained?: 'due-closed' | 'q17' | 'entered'` (required when mode is `'retained'`). Mirror it in `exception` as `'retained-due' | 'retained-q17' | 'retained'`. Have `assertOffered` check, in dev, that a `'due-closed'` item is closed and due.
2. **`offer-gate-property` assertion 2 is weaker than the rule (§15.6).** It exempts any E4 verdict from the prerequisite check ("unless the verdict is E2, E3 or E4"). E4 (iii) must still meet every musical edge, as `offer-gate-exceptions` checks. **Fix:** "unless the verdict is E2, E3 or E4 (i)–(ii); for E4 (iii), every musical edge is met by own evidence". This needs minor 1's discriminator.
3. **C21 drops closed cells that are not due, so matrix counts change from day to day (§15.8 C21).**
   - **The problem.** "Keep a closed cell whose `need.due ≤ day`" still removes, through `rungReady`, a closed cell with an unmet edge on every day it is not due. `matrixSummary` (keyMatrix.ts:252–) and the key page then show that cell as closed only on its review days. A closed cell that is not due is not an offer anyway: `fillMinutes` stops at `s === 2` (:234), and `matrixOrder` lists closed cells last.
   - C21 also does not say that a closed cell's `need` must be computed on the **full** cell (`ds0`), because the narrowed `drills` do not exist when `lvl` is null.
   - **Fix.** C21: "a cell closed on its full drills (`needOf(ds0, …)`) is never removed by `rungReady`. It is stamped `'retained'` / `'due-closed'` when due, and is otherwise a listed, non-offered cell for counts."
4. **Class K claims `key.week` and `today.week` enforce rows 1–3 "now". They do not (§15.2 (b) class K; §15.4 `key.week`, `today.week`; §15.8).**
   - `keyWeekCoverage` counts `openKeyRungs(...).built` with no `rungReady` (keyIndex.ts:807–813). `keyLadderPicks`' own `coverageOf(built, …)` (:910) also uses the ungated `built`, so block C's `owed` includes `k-cadlib` rungs the session cannot serve.
   - `pickWeekKey` reads `tabDrills` with no gate (:203).
   - §15.4 already states the required change ("count only the gated set"), but no C row carries it.
   - **Fix.** Mark those two "partly: the coverage counts ungated rungs". Add a C24: `coverageOf` in `keyWeekCoverage` and inside `keyLadderPicks` counts only the rungs that `rungReady` keeps.
5. **Stale default-chain wording (§15.5 OG-1 "Expected deltas"; §15.3.1 "Default chain").**
   - OG-1's delta list still says "the default chain everywhere (row 14)". Row 14 and the OG-1 behaviour list say drill selectors get no chain until OG-2b.
   - §15.3.1 still argues that the chain is "a no-op in the matrix by construction" before OG-2b, as if it were applied, and cites dailyPlan.ts:120–123 (`levelTier` is :121–126).
   - **Fix.** OG-1 deltas: "the default chain on the path's window (row 14)". §15.3.1: "before OG-2b drill selectors apply no default chain (row 14); the path uses it with the legacy floors."
6. **§15.8 citations not re-based (header "re-based v12.12 at 0.151.1").** 0.151.1 (`ef939338`) added `closedIndexOf` to graph.ts and shifted keyIndex.ts, but these rows still carry 0.151.0 lines:

   | Row | Cites | At HEAD |
   |---|---|---|
   | C2 step injection | graph.ts:98 | :110 |
   | C3 `edgeMet` | :153 | :189 |
   | C4 `keyedMet` with no key | :137–141 | :173–177 |
   | C11 `rungReady` default selector | :751 | :752 |
   | C11 the call | :897 | :895 |
   | C6 `da.coverage`'s mode | dailyPlan.ts:210 | :224 (:230 with the intended lines) |

   **Fix:** update these lines, or state the base per row.
7. **The H2 relay still calls every due check E4 (i) (§15.7 A-H2-9).** "Due checks and probes are E4 (i)" contradicts v12.12: a not-closed item's due cold check is E4 (iii) and waits behind an unmet musical edge. **Fix:** "Due checks and probes of **closed** items are E4 (i). A not-closed item's due cold check is E4 (iii): when a musical edge is unmet it is not offered, so it is not due (H2 §1.6). A skipped due check is still a miss, and the gate never causes one."

---

## Other checks that passed

- **Status line and changelog.** §0.26 and the status line match the body.
- **The per-pick taste rule (E3).**
  - `g-jazz-4` is not a guitar matrix rung (topLadder.ts lists only `g-jazz-1` at :273 and `g-jazz-5` at :316). So C20's `g-jazz-4` edge reaches only the hub (class H, after the hub change) and the taste label, as `og-taste-labelled` and `og-hub-source-family` assume.
  - `cadences-7` (minor row, T2, until T3, topLadder.ts:126) ← `cadences-3` | `k-cadlib-27` (minor triads, T2, :129) mirrors `cadences-2`. Once `cadences-3` retires through `openUntil`, `k-cadlib-27` remains a reachable source at the same tier, so there is no deadlock. Because class K enforces rows 1–3 now, building C20 in the fix pass brings this OG-1 delta forward. That is harmless, but row 1's "parity" note could say so.
- **Amendment blocks.**
  - A-DA-OG's E4 wording matches E4.
  - A-TV-OG's `oc` digest is unchanged.
  - A-LT-OG's `tickb` prefix and A-BADGES-OG are unchanged.
  - A-SM-13 is consistent with SM v7.
- **The registry.** It still lists 46 selectors, and no Today, Path, workout, dose, DA or coach selector lists `'browse'`.

No spec was edited and nothing was committed. No throwaway files were created; all code was read through `git show` and `grep`.
