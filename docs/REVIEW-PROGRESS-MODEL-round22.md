# Review: SPEC-PROGRESS-MODEL v12.16, §15 "One offer gate" (round 22)

Reviewer: independent. Scope: §15 (all subsections), the changelog §0.30 and the status line. Code read at the committed HEAD (`04ca77d2`; the last code commit is `d05360f9`, 0.151.2, and `git status` shows no change under `src/` or `tests/`). The strengthenGate row fix being made in another branch is not considered.

Files read:
- `src/engine/offer/gate.ts` and `graph.ts`;
- `src/engine/drills/keyIndex.ts` (`rowAdmitsSpec`, `rungReady`, `cadPrereqOf`), `topLadder.ts` (the cadence rungs), `tonality.ts` (`classifyOption`, `rowOfClass`, `rowAdmits`), `cadenceLibrary.ts`, `plan.ts` (`levelStars`, `levelDone`, `currentLevel`, `candidates`), `coach.ts` (`keyClean`, `solid`, `keysOf`, `coachStart`, `nextKeyIdx`, `coachAfter`);
- `src/engine/cadences.ts`, `src/engine/pathMastery.ts`, `src/storage/coachRun.ts`, the coach call sites in `src/ui/Drills.tsx`;
- `tests/strengthenGate.test.ts`, `tests/topTiers.test.ts` (the 0-unresolved guard).

SPEC-DAILY-ALLOCATION, SPEC-TEACHER-VIEW, SPEC-LEVEL-TEST, SPEC-PLACEMENT, SPEC-BADGES and SPEC-SKILL-MAP have not changed since round 20 (the last commit to any of them is `ee3cc541`). The amendment blocks in §15.7 are unchanged and still match them.

A throwaway probe test (`tests/zz_r22probe.test.ts`, to classify the cadence specs) was started, did not finish in time, and was deleted. No finding depends on it: every claim below comes from reading the files. Nothing else was written except this file.

## Verdict: NOT CLEAN (1 major, 7 minor)

Every round-21 finding is fixed in the text: the per-spec rows, C23, C26 (3), the split-row fixtures, Harris narrowing, the coach's key order and `CoachState.origin`, and the two citations.

The major is new, but it comes from the round-21 fix meeting an older rule. The hub and the coach ask about a level with no key. For a target with no key, §15.3.1 "Keys" also counts an edge as met when **the source level's own closing rule** holds (`levelDone`). `levelDone` ignores the edge's `pick` and so ignores its row. A pianist who has the major plain ii–V–I in inversions in 3 keys therefore meets the **minor** row's edge as well. The hub and the coach would then serve minor-cadence specs before the minor flow, which is the very split that round 21's major removed. The split-row fixtures use one key (C), so they don't catch it.

---

## Round-21 findings: verification

| R21 | Status | Evidence |
|---|---|---|
| M1 rows | **Fixed in the text** (but see major 1) | §15.2 `OfferItem` `kind: 'level'` now has `specIdx?` and `group?`. The "Rows for level items" paragraph says: each spec is judged on its own row, a spec that fits both rows passes when either row's edges are met, a level is blocked only when no spec is allowed and is otherwise served narrowed, and a level item with no group is never asked for a per-row family. Class H (1) redirects through "the first unmet edge of the first blocked spec, in graph order". C23 says how the hub and the coach ask (`kind: 'level'`, `specIdx`, `group`). **Checked against the code:** `rowAdmitsSpec` is at keyIndex.ts:531–534. Cadence specs classify through `d.tonic.minor` / `sp.minor` (tonality.ts:156), so "the cadence's `minor` flag" and `classifyOption` agree. topTiers.test.ts:154–173 guards "0 unresolved", so every spec has a row. The key session never offers a minor spec of `k-cadlib-1`: the rung is `'M'` only (topLadder.ts:135) and the row filter drops minor specs (keyIndex.ts:568). So "as `key.session` and `key.matrix` already decide" holds |
| C23 per-spec asks | **Fixed** | C23 has "each spec is judged on its own row … a level is blocked only when no spec is allowed, else served narrowed; Harris levels narrowed to their allowed options". The code-side change in gate.ts is not listed (minor 1) |
| C26 (3) | **Fixed** | C26's header says "not done: the row gap". Remaining (3) quotes `group = lv.keys === 'minor' ? 'minor' : 'major'`, which is right, but its line is :247, not :249 (minor 5) |
| Split-row fixtures | **Added, with gaps** | `og-strengthen-gated` (4) and `og-cadlib-first`'s split-row variant are added. They use one key, so they miss major 1. The "placed pianist" in the hub and coach case cannot get `k-cadlib-1` (minor 3). The phase column of `og-strengthen-gated` still says "done" (minor 4) |
| Harris narrowed | **Fixed** | Class H (1): `k-sharm-35` is narrowed to its allowed options and redirects only when none is allowed, by option (9 → `harris-1`, 10 → `scales-31`, 11 / 12 → `harris-26`; graph.ts:63–67). `k-sharm-12/14/16/18` are view-tagged (`tag: 'harris'`, graph.ts:66, `applies` :113–120). Fixture (9) is added |
| Coach key order | **Fixed** | Class H (2): "orders first the keys that reached target on an earlier day but are not yet closed". `keysOf` (coach.ts:231–235) and `nextKeyIdx` (:425–431) are cited correctly. Fixture (7) is extended |
| `CoachState.origin` | **Fixed in the engine text; the screen side is missing** | Class H (3) and C23 add `CoachState.origin?: { family }`, saved in `CoachSave` and restored by `resumedState` (coachRun.ts:89–95; Drills.tsx:1599, :2609). The return re-runs class H. But the screen holds the coach's family as a fixed value at mount time (minor 2) |
| Citations | **Fixed** | §15.3.1 "Keys" cites `levelDone`, plan.ts:228 (correct). `drills.inKey` cites `skillDrillsInKey` (plan.ts:374) (correct). There are new stale lines in pathMastery.ts (minor 5) |
| Old wording (R21 minor 1) | **Fixed** | `drills.hub`, the OG-2a cell and fixture (1) now say "the source level the edge names (recursing)", and keep plan.ts:236 |

---

## Major

### 1. Per-row checks are defeated for the hub and the coach, because `levelDone` meets a picked edge with no key (§15.3.1 "Keys", "For a non-keyed target"; §15.2 (b) class H (2); C23; `og-cadlib-first` split-row variant)

**The facts.**
- **The hub asks with no key.** §15.3.1 "Keys" covers "a level in a hub with no key chosen". C23's per-spec ask (`kind: 'level'`, `specIdx`, `group`) gives no key either. The coach's level choice (start, promote, redirect) is also made per level, not per key.
- **The rule for that case.** For a target with no key, an edge is met when "the source is closed **in ≥ 2 keys, any**, **or** when the source level's own closing rule holds (… `levelDone`, plan.ts:228)". Class H (2) repeats this: the source is served "until the edge's key rule is met (2 keys closed, or `levelDone`)".
- **The first alternative respects the pick.** "The source closed in key k" means every item of the source's `pick` closed in k.
- **The second alternative does not.** `levelDone` = `levelStars ≥ 3` (plan.ts:228–230). `levelStars` counts **any** drills of the level that pass at target and returns 3 at `n ≥ min(3, drills)` (plan.ts:187–198). It has no idea of a pick or a row.

**What goes wrong.**
- **The level.** `k-cadlib-29` has 4 specs × 12 keys = 48 drills (major triads and 7ths in inversions, minor triads and 7ths in inversions; cadenceLibrary.ts:120).
- **The learner.** A pianist with the **major** triads in inversions at target in C and F, and the major 7ths in inversions at target in C, has 3 drills at target, so `levelDone(k-cadlib-29)` holds.
- **Both rows open.** The minor row's `k-cadlib-*` edge (`set:iivi-m-`, graph.ts:46) is then met for a target with no key. So the hub and the coach serve `m-ii-v-i`, `m-turnaround` and `m-deceptive` in shells (`k-cadlib-1`) with no minor ii–V–i in root position or in inversions.
- **The same happens one step down.** `levelDone(k-cadlib-27)` with 3 major-triad drills opens `-28`'s minor spec, and `levelDone(-28)` opens `-29`'s minor specs.
- **The major row leaks too.** Three triads-in-inversions drills meet the major `k-cadlib-*` edge without any 7th chord in inversions, although the edge's pick is `set:iivi-(triads|sevenths)~` and closed means every picked item.
- **The same holds in the coach** wherever class H (2) accepts `levelDone` as "the edge's key rule". On the guitar, `levelDone(g-cadlib-12)` (2 specs × 12 keys) opens the minor `g-jazz-1` / `g-cadlib-1…3` specs from major grips.
- **Why the fixtures miss it.** `og-cadlib-first`'s split-row variant and `og-strengthen-gated` (4) close the major picks **in C only**. That is 2 drills of `-29`, below `levelDone`'s 3, so the hole never shows. (`strengthen` asks per key through `rungReady`, so it is not affected.)

**Why it's major.** Built as written, OG-1's hub and coach would offer the minor cadence library before the minor flow, and the 7th-chord inversions could be skipped. That breaks the owner directive in the case the round-21 fix was written for.

**Fix.**
- **§15.3.1 "For a non-keyed target":** "… or, **for an edge with no `pick`**, when the source level's own closing rule holds (`levelDone`). An edge with a `pick` (rows 1 and 3's picked sources) is met only when its picked items are closed in ≥ 2 keys, any (or `levelDone` computed over the picked specs only)."
- **Class H (2):** change "(2 keys closed, or `levelDone`)" to "(the edge's own non-keyed rule, §15.3.1)".
- **`og-cadlib-first` split-row variant and `og-strengthen-gated` (4):** add a second learner with the major picks of `-27…-29` closed in **3 keys** and no minor take. Nothing minor of `k-cadlib-1` (or of `-28` / `-29`) is served by the hub or the coach.
- **Add a learner with only the triads in inversions at target in 3 keys:** the hub and the coach serve `k-cadlib-29`'s 7ths in inversions, not `k-cadlib-1`.

---

## Minor

1. **No code-alignment item for the gate's `kind: 'level'` (§15.8; gate.ts:27, :106–110).**
   - **Where the code is.** gate.ts:27's `kind: 'level'` has no `group` or `specIdx`. `ctxOf` (gate.ts:106–110) passes `group`, `kind` (`specKind`) and `tag` only for `kind: 'rung'`.
   - **What happens today.** A level item asked as C23 says:
     - gets **both rows' edges ANDed** (`edgesInto`'s `!ctx.group` branch, graph.ts:109);
     - **drops every `appliesTo.kind` edge**: `applies` returns false when `c.kind` is undefined (graph.ts:118). That covers `g-harm-9`'s `^hl-d24$` (graph.ts:72) and `harris-27`'s `^h24-m6chain$` (:76), so those prerequisites silently don't apply.
   - **Why it matters.** C14 lists only `'set'` and `'taste'` for `OfferItem`.
   - **Fix.** Add to §15.8, or into C23: "gate.ts:27 `kind: 'level'` gains `specIdx` and `group`. `ctxOf` passes `group`, and the spec's kind (from `levelId` + `specIdx`) for level items, as for rungs."

2. **A coach run that crosses families needs a screen change that C23 does not list (§15.2 (b) class H, "starts a run in the source family" and (3); C23).**
   - **What the screen does.** Drills.tsx fixes the coach's family at mount: `const coach = saved0 ? saved0.fam : (fresh0 ?? coachIn)` (:1582). It passes that `FamilyDef` to `coachTake` / `coachAfter` (:1601, :2300, :2357). It saves it as `CoachSave.fam` under the run key `fam:<inst>:<family>` (:1632; coachRun.ts:21).
   - **What goes wrong.** A `CoachState` whose `family` / `steps` switch to `g-cadlib` would still be played against `g-jazz`'s levels (`fam.levels[c.step]`). The return to the origin family has the same problem.
   - **Fix.** Add to C23's code column: "Drills.tsx :1582, :1601, :1632, :2300, :2357: the screen's family follows `CoachState.family` (state, not a mount-time constant), and the run is saved under the origin's key with `fam` = the current family". Add a fixture: a reload in the middle of `g-cadlib-11` resumes `g-cadlib` drills, and the return lands on `g-jazz-1`.

3. **The split-row variant's "placed pianist" cannot be served `k-cadlib-1` by the hub or the coach (§15.6 `og-cadlib-first`).**
   - **Why.** Placement puts `drillStart['k-cadlib']` at 4, 9 or 12 (levelTest.ts:123–134). Class H keeps "`drillStart` skips levels exactly as today". So a placed pianist's hub current level is `k-cadlib-4` or higher, never `-1`. (`strengthen` can serve `-1` only if the step `tech:k-cadlib-1` is opened.)
   - **Fix.** For the hub and the coach, use "a pianist with no `drillStart['k-cadlib']`", or use `k-cadlib-4`. `-4`, guide tones over the substitutes, includes `m-tritone-sub`, `m-plagal` and `m-flat-six-seven`. Keep "placed, with `tech:k-cadlib-1` tested" for `strengthen`.

4. **The `og-strengthen-gated` phase column says "0.151.2 (done)", but its new case (4) "needs C26 (3)", which is not done (§15.6).** Fixture (4) fails on the committed 0.151.2. **Fix:** "0.151.2 (cases 1–3); case (4) with C26 (3)".

5. **Stale pathMastery.ts lines (§0.30, §15.4 `strengthen`, C26).**
   - `group = lv.keys === …` is at **pathMastery.ts:247**, not :249 (cited in §0.30 and in C26 (3)).
   - The closed-and-due test (`itemStatus(...) === 'closed' && cellDue(...) <= day`) is at **:254**, not :253 (cited in the `strengthen` row and in C26's "Today" cell).
   - `strengthenGate` spans :243–262.

6. **Blocked specs of a narrowed level are never served by the hub or the coach (§15.2 "Rows for level items"; class H (1)).** Two facts combine:
   - a level is redirected only when no spec is allowed;
   - `levelDone` can be met from the allowed specs alone (3 drills).

   So the hub and the coach pass a narrowed level without ever serving the sources of its blocked specs:
   - **Cadences.** `k-cadlib-1`'s minor cadences, and the minor flow itself, because `-27…-29` are already "done" through their major drills (and major 1's fix does not change `levelDone` as the hub's completion test).
   - **Harris.** `k-sharm-35`'s options 9–12, and the Harris scales.

   This is no deadlock, and the key session still trains both. But the spec should say which it intends.

   **Fix:** state it in class H (1). Either "blocked specs of a narrowed level are left to the key session" (intended), or "once the allowed specs of a narrowed level are done, the redirect serves the first blocked spec's source before the next catalogue level". If the second, add a fixture.

7. **"The row from `rowAdmits(classifyOption(fam, spec).cls, …)` (keyIndex.ts:531–533)" names a yes/no test, not a row (§15.2 "Rows for level items"; C23).**
   - **Why it's loose.** `rowAdmits(cls, group)` answers whether a given row admits the spec. The spec's row (major, minor or both) is `rowOfClass` (tonality.ts:193). keyIndex.ts:531–534 is `rowAdmitsSpec`, which also admits every spec for view tags and blocks C, R, G and H. Those don't apply to a level item, but a builder copying the citation could inherit them.
   - **Fix:** "the spec's row is `rowOfClass(classifyOption(fam, spec).cls)` (tonality.ts:193): `'both'` passes when either row's edges are met. Guard: topTiers.test.ts's 0-unresolved check".

---

## Other checks that passed

- **The status line and §0.30** match the body. The class table still lists 46 selectors.
- **Fixture (7)** holds against the code. `coachStart` takes the first not-`solid` level ≥ `from` (coach.ts:271). The `-27…-29` levels are appended (cadenceLibrary.ts:117–119), so the redirect from `-1` recurses to `-27`. The new key-order rule makes day 2's first keys day 1's keys at target.
- **Fixture (8).** The chain `g-jazz-1` ← `g-cadlib-12` (`sev`) ← `g-cadlib-11` (`tri`) matches graph.ts:51–53. The return by re-running class H passes through `g-cadlib-12` before `g-jazz-1`, which agrees with `coach.next`'s catalogue + 1 inside `g-cadlib`.
- **The per-option edges.** `k-sharm-35`'s edges have no `tag` (graph.ts:67), so they apply to a level item that carries `option`, as class H (1) needs. `k-sharm-12/14/16/18`'s carry `tag: 'harris'` (graph.ts:66), and a level item without a tag never matches them.
- **The strengthen row and C26 (1) and (2).** The `rungReady` call without a selector (pathMastery.ts:257; default `'key.matrix'`, keyIndex.ts:752) and the bypass that never calls `canOffer` (:254) are stated correctly.
- **The amendment blocks** A-DA-OG, A-TV-OG, A-LT-OG, A-BADGES-OG, A-SM-13 and A-H2-9 are unchanged, and so are their specs.

No spec was edited and nothing was committed.
