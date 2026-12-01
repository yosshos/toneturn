# Review: SPEC-PROGRESS-MODEL v12.17, §15 "One offer gate" (round 23)

Reviewer: independent. Scope: §15 (all subsections), the changelog §0.31 and the status line. Code read at the committed HEAD `af6a2842`. The last code commit is `66b2b2e0` (0.151.3, merged as `154b97eb`), and `git status` shows no change under `src/` or `tests/`.

Files read:
- `src/engine/offer/gate.ts` (`OfferItem` :25–34, `ctxOf` :106–110) and `graph.ts` (`harmonyFlow` :36–58, `harris` :61–80, `edgesInto` / `applies` :107–120, `keyedMet` :158–182, `edgeMet` :189–198);
- `src/engine/pathMastery.ts` (`strengthenDrills` :219, `strengthenGate` :243–270);
- `src/engine/drills/tonality.ts` (`classifyOption` :156, `rowOfClass` :193, `rowAdmits` :196), `keyIndex.ts` (`rungReady` :752, its call at :895), `cadenceLibrary.ts` :113–120 and :371–373, `plan.ts` (`levelStars` :187–198, `levelDone` :228–230, `currentLevel` :233–237), `coach.ts` (:22, :224, :231, :266–273, :425, :437, :664);
- `src/storage/coachRun.ts` (:20–24, :89–95), and `src/ui/Drills.tsx` at :1582, :1599, :1601, :1632, :2300, :2357, :2609;
- `tests/strengthenGate.test.ts`.

**The other specs are unchanged since round 22:**
- SPEC-DAILY-ALLOCATION and SPEC-TEACHER-VIEW: `d381fe0a`;
- SPEC-LEVEL-TEST and SPEC-PLACEMENT: `8a9fb91f`;
- SPEC-BADGES: `ee3cc541`;
- SPEC-SKILL-MAP: `e65ff6d0`, an older commit than `ee3cc541`.

The §15.7 amendment blocks still match them. No throwaway files were made. Nothing was written except this file.

## Verdict: CLEAN (0 blockers, 0 major, 6 minor)

Every round-22 finding is fixed in the text. The citations were checked against the code. I found no new behaviour that would be wrong if built as written.

The most important minor is 1. The new "a narrowed level comes back" rule uses two terms it never defines: when a spec is "done", and how the app knows a spec "was blocked". A builder has to choose between keeping new state and changing today's completion test. The spec should make that choice.

---

## Round-22 findings: verification

| R22 | Status | Evidence |
|---|---|---|
| M1: a picked edge with no key | **Fixed** | §15.3.1 "For a non-keyed target" now reads: "an edge with a `pick` … is met only when its picked items are closed in ≥ 2 keys, any; `levelDone` never meets a picked edge". It says why, citing plan.ts:187–198 and :228, both correct. Class H (2) now ends "until the edge's own non-keyed rule is met (§15.3.1 …: for a picked edge, its picked items closed in ≥ 2 keys)". C28 targets `keyedMet`'s no-key branch (graph.ts:173–177, which today needs only 1 key and has no pick rule; correct). The picks the rule relies on exist in graph.ts: `-28` ← `-27` `tri`, `-29` ← `-28` `sev`, and `k-cadlib-*` ← `-29` with `set:iivi-m-` or `set:iivi-(triads\|sevenths)~` (:44–46). They match the spec kinds in cadenceLibrary.ts:118–120. The split-row fixtures (b) and (c) are added. C4 was not updated (minor 2) |
| Minor 1: C27 | **Fixed** | C27 cites gate.ts:27 and `ctxOf` :106–110. Both match: a level item has no `group`, and `ctxOf` passes `group`, `kind` and `tag` for rungs only. It also cites the `!ctx.group` AND (graph.ts:109) and `applies` dropping `kind` edges (:118; `g-harm-9` :72, `harris-27` :76). All correct |
| Minor 2: Drills.tsx changes in C23 | **Fixed** | C23 lists :1582 (`const coach = saved0 ? saved0.fam : (fresh0 ?? coachIn)`, verbatim), :1632 (`saveCoachRun({ key: resumeKey, … fam: coach …`), :2300 (`coachAfter(coach, …)`) and :2357 (`coachTake(coach, …)`). It also adds saving under the origin's key with `fam` set to the current family, and fixture (11). One citation is off by two lines (minor 6) |
| Minor 3: the split-row learner for the hub and coach | **Fixed** | Variant (b) uses "no `drillStart['k-cadlib']`" or `k-cadlib-4`. With no start, `currentLevel` starts at level 1 (plan.ts:234–235), so `k-cadlib-1` is reachable |
| Minors 4–5: C26 done, and new citations | **Fixed, one sub-case overstated** | C26 now has (1) the selector id (pathMastery.ts:263; `rungReady`'s selector type at keyIndex.ts:752 includes `'strengthen'`) and (3) the per-row split (:253), both done in 0.151.3. (2) stays open. The citations :243–270, :253, :258 and :263 match the file. The `og-strengthen-gated` case-4 one-key fixture is in tests/strengthenGate.test.ts:67–89. The "3 keys" sub-case is not (minor 5) |
| Minor 6: narrowed levels revisited | **Decided and stated** | "Rows for level items" says: "A level served narrowed is offered again for its blocked specs once their edges are met". This is also in C23, and fixture (10) is added. The rule leaves two terms undefined (minor 1) |
| Minor 7: `rowOfClass` | **Fixed** | "Rows for level items" and C23 now give the row as `rowOfClass(classifyOption(fam, spec).cls)` (tonality.ts:193, correct) and contrast it with `rowAdmitsSpec`. `rowOfClass` can also return `'unresolved'`. The cited guard (topTiers.test.ts, 0 unresolved) covers that |

---

## Minor

### 1. The revisit rule doesn't define a spec's "done", or how the app knows a spec "was blocked" (§15.2 "Rows for level items"; class H; C23; `og-hub-source-family` (10))

**The problem.**
- **"Done" is defined for whole levels only.** The rule says the hub and the coach "do not treat [a narrowed level] as done while a spec that was blocked is now allowed and not done". But each selector's completion test works on a whole level:
  - `levelDone` counts any 3 drills of the level at target (plan.ts:187–198, :228);
  - `solid` asks for 2 clean keys of the level (coach.ts:22, :224).
- **"Was blocked" is history**, and neither the gate nor `currentLevel` / `coachStart` keeps history. The spec names no store for it.

**Two readings, with different behaviour.**
- **Stateless:** a level is done only when every edge-gated spec that is allowed now is done. This also changes the test for a level that was never narrowed. A pianist whose two rows were both open from the start would have to finish `k-cadlib-1`'s minor specs as well. Today, 3 major drills finish the level. The same goes for `k-sharm-35` with all Harris scales closed: every option 9–12 would be needed.
- **Stateful:** remember which rows or options were blocked when the level was served. This needs a field the spec doesn't define.

**Wording.** The rule speaks of "specs". Fixture (10) and the Harris narrowing speak of "options".

**Fix.** Add one sentence to "Rows for level items", and repeat it in C23. For example, the stateless form:

> For a level with per-row or per-option edges, the hub's "done" is `levelDone` **and**, for each row (Harris: each option) whose edges are now met, `levelStars` over that row's (option's) drills ≥ 3. The coach's "done" is `solid` with the same per-row restriction. No state is kept. A level whose rows were all open from the start therefore also needs each open row done (intended).

Or, if the change to today's test is not wanted, name the stored field. For example, `narrowed: Record<levelId, ('major' | 'minor' | number)[]>`, written when a level is served narrowed and read by the class H wrapper.

### 2. C4 still says the opposite of C28 (§15.8 C4)

C4's "Required" cell still reads "closed in ≥ 2 keys, any, **or the source level's own closing rule**", with no pick restriction. C28 says it "extends C4", but a builder who works from C4 would let `levelDone` meet a picked edge. That reopens the round-22 major.

**Fix.** Change C4's cell to "closed in ≥ 2 keys, any; for an edge with no `pick`, also the source level's own closing rule (C28)". Or fold C4 into C28.

### 3. C22 would let any tick meet a rows 1–3 edge on the path (§15.8 C22; §15.3.1; `og-path-own-evidence`)

- **What C22 says.** It requires that "a non-keyed path target's `tech:` source is also met by `ticked` (any tick source) and, until OG-2b, by a Placed source".
- **What it should say.** Its reference (§15.2 (b), the path bullet) covers playing-source edges **other than rows 1–3**, but C22's own text has no such limit.
- **Why it matters.** `tech:k-cadlib-3` is a non-keyed path target, and its source is the picked `tech:k-cadlib-29`. A step's own ✓ is `levelDone` (§5.1), and "any tick source" includes `level` ticks. Built as written, C22 would meet the picked edge from 3 major drills, or from a level tick. That contradicts C28, §15.2 (b)'s own-evidence rule for musical edges, and `og-path-own-evidence`.

**Fix.** Add to C22's "Required" cell: "edges of rows 1–3 excepted (they keep §15.3.1's picked rule and own evidence); never a `level` tick for a musical edge".

### 4. Split-row variant (c) can't pass as written (§15.6 `og-cadlib-first`)

The variant: "a pianist with **only** the triads in inversions of `-29` at target in 3 keys gets `k-cadlib-29`'s 7ths in inversions from the hub and the coach". Three problems:
- **The redirect never reaches `-29`.** Taken literally ("only"), `-27` and `-28` have no takes. The class H redirect then recurses: `k-cadlib-1` → `-29` (blocked, because `-29` ← `-28` `sev` is unmet, graph.ts:45) → `-28` → `-27`. So the learner gets `k-cadlib-27`, not `-29`.
- **"At target" is not "closed".** It doesn't change the outcome here, but the fixture should say which it means.
- **The hub serves a level, not a pick.** Once `-29` is allowed it is served as a level (`candidates` / `todaysItems`), so its triads can come too.

**Fix.** Rewrite (c) as: "`k-cadlib-27` and `-28` closed on both rows in ≥ 2 keys, and of `-29` only the triads in inversions at target (not closed) in 3 keys. The hub and the coach serve `k-cadlib-29`, including its 7ths in inversions, and nothing of `k-cadlib-1…26`".

### 5. The 3-key sub-case of `og-strengthen-gated` case 4 is marked done but has no test (§15.6; status line; §0.31)

- **What the spec says.** Case 4 now includes "the same with the major picks closed in 3 keys: no minor-cadence drill in any key", and its phase column reads "case 4: 0.151.3 (`66b2b2e0`, done)".
- **What the test does.** In tests/strengthenGate.test.ts:57–89, `closeRow` closes key 0 only and `k1` keeps key 0 only. No test closes 3 keys or checks other keys.
- **The behaviour itself is right.** `strengthenGate` asks `rungReady` per key and per row (pathMastery.ts:259–265), so no minor drill opens.

**Fix.** Set the phase to "case 4 (one key): 0.151.3; 3-key sub-case: test to add". Or add a test that closes the major `-27…-29` in keys 0, 5 and 7 and checks that `strengthenDrills` returns no minor drill in any key.

### 6. Citations (§15.2 (b) class H (3); C23)

- **C23 cites the wrong line for `coachStart`.** It says "passes that `FamilyDef` to `coachStart` / `coachTake` / `coachAfter`, :1601, :2300, :2357". But `coachStart(coach, …)` is at Drills.tsx **:1599**; :1601 is `coachTake`.
- **Class H (3) and C23 cite the wrong lines for `CoachSave`.** They say "`CoachSave`, coachRun.ts:89–95". Those lines are `resumedState`; the `CoachSave` interface starts at coachRun.ts:20.

**Fix.** Cite ":1599 (`coachStart`), :1601 / :2357 (`coachTake`), :2300 (`coachAfter`)", and "`CoachSave`, coachRun.ts:20; `resumedState` :89–95".

---

## Other checks that passed

- **Status line and §0.31** match the body. The class table still covers all 46 selectors.
- **No new picked-edge leak.**
  - `cadences-2` ← `cadences-1` (no pick) \| `-27` `tri`: `levelDone` may meet it, but both cadence rungs are `'M'` only (topLadder.ts:125), so no row is crossed.
  - Harris per-option edges and `g-harris-*` have no pick and no group.
  - HS edges use `{ any: 2 }`, which `keyedMet` handles in its own branch (graph.ts:168–171) whether or not a key is given.
- **Variant (b) holds against the rules:**
  - `k-cadlib-1`'s major specs pass: `-29`'s major pick is closed in ≥ 2 keys.
  - The minor specs fail: `set:iivi-m-` has no take.
  - So the level is served narrowed, not redirected.
  - Nothing minor of `-28` / `-29` opens: their minor edges come from the minor `tri` / `sev` picks.
- **Fixture (11) and C23's save under the origin's key** fit `CoachSave.key` (`fam:<inst>:<family>`, coachRun.ts:21) and the screen's `resumeKey` (Drills.tsx:637, :1632).
- **The `rowOfClass` contrast** with `rowAdmitsSpec` is right. Cadence specs classify through `sp.minor` (tonality.ts:156; cadenceLibrary.ts:113's `minor: true`).

No spec was edited and nothing was committed.
