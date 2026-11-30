# Review: SPEC-PROGRESS-MODEL v12.14, §15 "One offer gate" (round 20)

Reviewer: independent. Scope: §15 (all subsections), the changelog §0.28 and the status line. Code read at the committed HEAD. Its last code commit is `d05360f9` (0.151.2, live). Files read:
- `src/engine/offer/gate.ts` and `graph.ts`;
- `src/engine/drills/plan.ts`, `coach.ts`, `ladder.ts`, `itemStatus.ts`, `levelTest.ts`, `keyMatrix.ts`, `keyIndex.ts`;
- `src/engine/pathMastery.ts`, `src/ui/dailyPlan.ts`, `src/engine/channelPlan.ts`, and the `currentLevel` / `strengthen*` call sites in `src/ui/App.tsx` and `Drills.tsx`;
- `tests/strengthenGate.test.ts`.

Also checked against SPEC-DAILY-ALLOCATION v16.5, SPEC-TEACHER-VIEW v32.4, SPEC-LEVEL-TEST v2.11, SPEC-PLACEMENT v3.12, SPEC-BADGES v13.8 and SPEC-SKILL-MAP v7. None of them changed since round 19 (last commit to any of them: `ee3cc541`).

No throwaway files were created.

## Verdict: NOT CLEAN (1 major, 5 minor)

Every round-19 finding is fixed as worded. The one major comes from round 19's minor 3 fix, "done = each selector's own completion test". For the coach, that test is `solid`, which is much weaker than what meets an edge. So the coach's redirect to an edge source deadlocks.

---

## Round 19 findings: verification

| R19 | Status | Evidence |
|---|---|---|
| M1 hub / coach order | **Fixed** | Class H now keeps today's `currentLevel` (plan.ts:233–237) and `coachStart` (coach.ts:266–273), with their background, skilled, resume and placement rules. The only change is a level blocked by an unmet rows 1–3 edge, which is redirected to the blocking source, recursively. `orders: 'offerRank'` is gone from `drills.hub`, `coach.start` and `coach.next`. §15.2 (c) names the hub and the coach as keeping catalogue order. `og-interim-floors` ends with "every family with no edge keeps exactly today's hub current level and coach start". `og-hub-source-family` (6) adds the `scales-4` fixture |
| M2 `drillStart` | **Fixed** | "`drillStart` skips levels exactly as today; the only levels served below the start are sources of an unmet rows 1–3 edge". The fixtures are in `og-hub-source-family` (4) and (5). Their citations check out: levelTest.ts:130 is `k-harm-4` with `'k-cadlib': 12`, and :133 is `k-sharm-37` with `'k-sharm': 21`. `og-interim-floors`' exception is reworded as R19 proposed |
| m1 C26 / strengthen | **Fixed** | Class D excepts `strengthen` ("enforces rows 1–3 since 0.151.2"). The §15.4 row says it is gated since 0.151.2, with the drill as its unit. Both match `strengthenGate` (pathMastery.ts:243–261): a closed drill with `cellDue` ≤ today passes at :254, every other drill goes through `rungReady`, and levels without edges pass at :245. `og-interim-floors` excludes `strengthen`. `og-strengthen-gated` is "from 0.151.2 (done)", and its three cases are the three `it` blocks of tests/strengthenGate.test.ts. One gap remains in C26 (minor 5) |
| m2 §15.8 re-base | **Mostly fixed** | The header is at `d05360f9`. C5 (gate.ts:141–147 / :146), C6 (dailyPlan.ts:231–232), C21 (keyMatrix.ts:183–185, :234, :238, :256), C24 (keyIndex.ts:204, :807–813, :913), C25 (gate.ts:23) and C26 (pathMastery.ts:219, :228, :243–261, :253; App.tsx:3582, :3676, :3830) all match. A few gate.ts and plan.ts citations are still stale (minor 4) |
| m3 "done" | **Fixed as worded, but it causes the major** | `levelDone` (plan.ts:228) for the hub and `solid` (coach.ts:224, `KEYS_TO_PROMOTE` :22) for the coach, both correct citations. Applying `solid` to edge sources deadlocks the coach (major 1) |

---

## Major

### 1. The coach's "done" (`solid`) is weaker than "edge met", so its redirect to a source deadlocks (§15.2 (b) class H (1)–(3); §15.4 `coach.start`, `coach.next`; §15.8 C23)

**What the spec says.**
- Class H (1): a blocked level serves "the blocking source's **first allowed, not-done level** in catalogue order", recursing.
- (2): "a done level is never served; 'done' is each selector's own completion test … `solid` for the coach".
- (3): "`coach.next` promotes to the next level in catalogue order that the gate allows".

**What the code measures.**
- **`solid`** (coach.ts:224–228): the level is clean in `KEYS_TO_PROMOTE` = 2 keys at the **start** tempo (`cleanAtTempo`: `cleanBpm >= d.startBpm - 0.5`, coach.ts:192).
- **An edge is met** (§15.3.1 "Keys") when the source is **closed**. Closed means `itemStatus === 'closed'`, which is `itemPass(...).target`: 3 counted clean takes at ≥ 95 % of the **target** tempo on ≥ 2 days (itemStatus.ts:3, :18; ladder.ts:52–59).
  - For a keyed target: in key k, or in 2 other keys.
  - For a non-keyed target: in ≥ 2 keys, or the source's `levelDone` (3 drills at target, plan.ts:187–201, :228).
- **So a level can be `solid` long before it meets any edge.** After one good session at the start tempo, the coach counts it as done.

**The live case: a fresh pianist, or one placed at `k-cadlib` 4, in the coach.**
1. **Day 1.** Today's start is `k-cadlib-1` (or `-4`). It is blocked by `-29`, `-29` by `-28`, and `-28` by `-27`. So the coach serves `k-cadlib-27`, as `og-hub-source-family` (2) requires.
2. **During that session.**
   - `k-cadlib-27` becomes `solid` after clean start-tempo takes in 2 keys.
   - It cannot be closed in the same session: closing needs target-tempo takes on ≥ 2 days.
   - So `k-cadlib-28` stays blocked, and (3) finds no allowed next level.
   - The spec does not say what the coach does then.
3. **Day 2.** Today's start is again a blocked level. Recursing gives `-27`, which is allowed but `solid`, so it is done and never served (2). `-28`, `-29` and `-1…26` are all blocked.
4. **Result.**
   - **`coachStart` has no level to return** for `k-cadlib`.
   - It stays that way until another selector (the hub, the matrix) closes `k-cadlib-27`.
   - The coach is the very selector whose job is to climb this ladder.

The same happens across families: `g-jazz-1` is redirected to `g-cadlib-11`, which becomes `solid` but is not closed. Then `g-cadlib-12` is blocked and `-11` is done, so the guitar coach has nothing to serve.

**The hub is not affected.** A source that is `levelDone` meets every non-keyed edge, so the hub's "done" never runs ahead of "edge met". Only the coach's `solid` does.

**Fix.** Make the redirect stop on the edge's own predicate, not on the selector's completion test.
- Add to class H (2), the `coach.start` / `coach.next` rows and C23:

  > "A level that is the source of an **unmet** rows 1–3 edge on the redirect chain is **not done** for this purpose until that edge is met, whatever the selector's own completion test says. The coach keeps serving it (new keys, then the target tempo) until it closes in the keys the edge needs."

- Add to (3):

  > "When no later level is allowed, the coach stays on the current level and keeps going through its keys, as at the family's top step today (coach.ts:664). After a redirected source's edge is met, `coach.next` returns to today's level of the family the run started in, not to catalogue + 1 in the source family."

- Add fixtures to `og-hub-source-family`:
  - a pianist with `k-cadlib-27` `solid` but not closed (one session at start tempo in 2 keys) gets **`k-cadlib-27`** as the coach start the next day, never an empty start;
  - the same pianist in the middle of a session stays on `k-cadlib-27` (no promotion);
  - after `-27…-29` close, the coach start is `k-cadlib-1`, or `drillStart` when there is one.

---

## Minor

1. **Class H (2) "a done level is never served" is broader than today's code (§15.2 (b) class H (2); §15.4 `drills.hub`, `coach.start`).**
   - **The conflict.** (2) is written as a general rule, but today's selectors deliberately serve done levels in three cases:
     - `currentLevel` returns the **last level when every level is done** (plan.ts:236);
     - `coachStart` falls back to the first not-solid level below `from`, then to the last step (coach.ts:272–273);
     - the coach's `walk` mode serves **closed cells on purpose** ("review cells are closed ones on purpose", the `CoachBackground.walk` doc comment).
   - **Why it matters.** Read literally, (2) drops fully-done families from the hub plan and breaks `walk`. That contradicts the same section's "the current level stays today's" and `og-interim-floors`' "every family with no edge keeps exactly today's".
   - **Fix:** scope (2) to the redirect: "the redirect never lands on a done level (except an unmet edge's source, major 1); today's all-done fallbacks and the coach's `walk` / `resumeAt` stay".

2. **The redirect target is ambiguous: the source level itself, or the source family's first allowed not-done level (§15.2 (b) class H (1)).**
   - **The two readings.** "The blocking source's first allowed, not-done level in catalogue order" can mean:
     - **(a)** the source level, recursing into its own blockers;
     - **(b)** the source **family's** first allowed, not-done level.
   - **Where they differ.** Both give `k-cadlib-27` and `g-cadlib-11` in the named examples. They differ for Harris and HS sources. With (b), a `k-sharm-35` blocked by its 6th-diminished scale serves the `harris` family's current level, which may be an unrelated, easier level. With (a), it serves the scale level that the edge needs.
   - **A related gap: the coach crossing families.** The coach run is per family (`CoachState.family`, `steps = fam.levels`), so serving another family's level means starting a run in that family. The spec should say so.
   - **Fix:** state (a), "the source level named by the edge (its pick), recursing while that level is itself blocked", and add "a coach run redirected to another family starts a run in the source family".

3. **The coach's warm-up side is not gated (§15.4 `coach.start`).**
   - **The gap.** `coachStart` adds a warm-up on `fam.levels[step - 1]` in a key where it is already clean (coach.ts:275–281). After a redirect to `k-cadlib-27`, the step below in catalogue order is `k-cadlib-26`, a blocked level.
   - **When it bites.** Only for a learner who once played `-26` clean, through browse (E1) or before 0.150.4. The coach would then put a blocked level in front of them in `'plan'`.
   - **Fix:** in the `coach.start` row, "the warm-up side is an offer too: it passes the gate, or none is given (or the nearest allowed clean level below is used)".

4. **Some §15.8 and §15.4 citations are still not re-based at 0.151.2, although the header says re-based.**
   - **gate.ts** (0.151.2 added three lines for `closedDue`): C8 cites `OfferLearner.ticked` at gate.ts:42, which is now **:45**. C9 cites `offerRank` at :97, now **:100**. C14 cites `OfferItem` at :22, now **:25**.
   - **plan.ts:**
     - C23 cites plan.ts:227–262 for `currentLevel` / `activeFamilies` / `candidates`. They are at **:233 / :240 / :256** (–262). Class H in the same spec already cites :233–237 and :228 correctly.
     - §15.1's interim-chain row cites "`currentLevel`, plan.ts:227", now **:233**.
     - The `drills.hub` registry row (:227, :234, :250, :260, :275) is consistent with the registry's declared `099e8c64` base, so it is acceptable. Re-basing it too would be tidier.
   - **Fix:** update those numbers.

5. **C26 "remaining: the `e4` field" misses the selector id and the gate call (§15.8 C26; §15.4 `strengthen`).**
   - **What the code does.** `strengthenGate` calls `rungReady(...)` without its `selector` argument (pathMastery.ts:257). `rungReady` defaults to `'key.matrix'` (keyIndex.ts:752), so `strengthen`'s verdicts are stamped as `key.matrix`, the same defect as C11 for `key.session`. Its closed, due bypass (:254) never calls `canOffer`, so nothing is stamped and nothing is asserted.
   - **Fix:** C26's remaining column: "`rungReady(…, 'strengthen')` (or `offerSpecs` with `selector: 'strengthen'`); the closed, due drills through `canOffer` with `mode: 'retained'`, `e4: 'due-closed'` (C25), so `assertOffered` sees them". Widen `rungReady`'s `selector` type to include `'strengthen'`.

---

## Other checks that passed

- **The status line and changelog §0.28** match the body. §0.27's superseded wording ("first allowed not-done level in `offerRank` order") is only historical. The live text no longer says it anywhere.
- **The registry and the class table** still cover 46 selectors, each once. `orders: 'offerRank'` stays only as an optional `SelectorDef` field for legacy lists. C9 ties it to selectors that declare it.
- **The placed fixtures under the new rule.**
  - Placed at 4 with no cadence takes: today's `k-cadlib-4` is blocked, and the source chain resolves to `k-cadlib-27` (graph.ts:44–46).
  - Placed at 12 with `-27…-29` done: `k-cadlib-12` (`currentLevel`'s `l.level >= from`).
  - Placed at `k-sharm` 21: `k-sharm-21`. It carries no Harris edge; the Harris edges sit at 12, 14, 16, 18 and 35.
  - `scales-4`: unchanged.
- **Duplicates.** A level redirected into a family that is also active (for example `g-cadlib-11` from both `g-jazz` and `g-cadlib`) is not served twice: `todaysItems` dedupes by `itemId` (ladder.ts:307–310).
- **Other readers of `currentLevel`.** These are DA's `doseLevelsOf` (dailyPlan.ts:376), `channelPlan.ts:281`/`:288`, `skillDrillsInKey` (plan.ts:375) and `Drills.tsx:1114`/`:1334`.
  - DA's Time and Touch dose families carry no rows 1–3 edge, so C23 does not change them.
  - C23 should be built as a wrapper used by the class H selectors, not as a change inside `currentLevel` itself. Otherwise those callers inherit cross-family results. This is an implementation note, not a finding.
- **E4 (i) and `strengthen`.** The per-drill closed / due test is now declared as `strengthen`'s E4 (i) unit, and it matches the code. `og-strengthen-gated`'s three cases match tests/strengthenGate.test.ts. That includes "closed in C only opens `k-cadlib-3` in C only": one other key is fewer than `CAD_TRANSFER_KEYS` = 2.
- **Amendment blocks** A-DA-OG, A-TV-OG, A-LT-OG, A-BADGES-OG, A-SM-13 and A-H2-9 are unchanged and still consistent with their specs.

No spec was edited and nothing was committed.
