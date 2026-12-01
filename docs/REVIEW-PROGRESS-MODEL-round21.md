# Review: SPEC-PROGRESS-MODEL v12.15, §15 "One offer gate" (round 21)

Reviewer: independent. Scope: §15 (all subsections), the changelog §0.29 and the status line. Code read at the committed HEAD. The last code commit is `d05360f9` (0.151.2, live), and `git status` shows no change under `src/`. Files read:
- `src/engine/offer/gate.ts` and `graph.ts`;
- `src/engine/drills/coach.ts`, `plan.ts`, `ladder.ts`, `cadenceLibrary.ts`, `keyIndex.ts` (`rungReady`, `rowAdmitsSpec`), `stages.ts` (`isStaged`), `levelTest.ts`, `harmLadder.ts`;
- `src/engine/cadences.ts`, `src/engine/pathMastery.ts`, `src/storage/coachRun.ts`, and the coach call sites in `src/ui/Drills.tsx`;
- `tests/strengthenGate.test.ts`.

SPEC-DAILY-ALLOCATION, SPEC-TEACHER-VIEW, SPEC-LEVEL-TEST, SPEC-PLACEMENT, SPEC-BADGES and SPEC-SKILL-MAP have not changed since round 20 (the last commit to any of them is `ee3cc541`). Between round 20 and v12.15, only SPEC-PROGRESS-MODEL.md and SPECS-INDEX.md changed.

I created no throwaway files.

## Verdict: NOT CLEAN (1 major, 6 minor)

Every round-20 finding is fixed in §15.2 (b) class H, in the `coach.start` / `coach.next` rows, in C23 and in C26. Some older wording survives in the `drills.hub` row, the OG-2a cell and fixture (1) (minor 1).

The major is new and not caused by the round-20 fixes. A `kind: 'level'` offer item has no row (major / minor). The piano and guitar cadence levels mix major and minor cadences, and the cadence-flow edges are per row. So:
- the hub, the coach and `strengthen` have no defined way to ask the right row's edge;
- the live `strengthen` gate (0.151.2) asks the major row for every drill, so minor-cadence drills skip the minor flow.

---

## Round 20 findings: verification

| R20 | Status | Evidence |
|---|---|---|
| M1 coach redirect | **Fixed** | Class H (2) adds "a level that is the source of an unmet rows 1–3 edge on the redirect chain is not done for this purpose until that edge is met, whatever the selector's own test says". The reason it gives matches the code: `solid` is 2 keys at the start tempo (`cleanAtTempo`, coach.ts:192; `KEYS_TO_PROMOTE`, :22; `solid`, :224), while closed is 3 takes at ≥ 95 % of target on ≥ 2 days (`itemPass`, ladder.ts:52–59). (3) adds "when none is allowed, the coach stays on the current level and keeps going through its keys, as at a family's top step today (coach.ts:664)". :664 is "The family's top step is solid: keep going through its keys", and `nextKeyIdx` (:425) does that. The `coach.start` / `coach.next` rows and C23 repeat the rule. **Fixture (7) against the code:** promotion in the session needs target-tempo passes in 2 keys (coach.ts:595–597, :656–663), so a source is at target on day 1 but cannot close until day 2; the gate then refuses `-28` and the coach cycles keys. The next day, `coachStart` takes the first not-`solid` level ≥ `from` in catalogue order (:271). For a fresh pianist that is `k-cadlib-1`, because `-27…-29` are appended at the end of the family (cadenceLibrary.ts:112–119). `-1` is blocked, so the redirect recurses to `-27`, which is not done under the new (2). The fixture holds. **Fixture (8):** the chain `g-jazz-1` ← `g-cadlib-12` (`sev`) ← `g-cadlib-11` (`tri`) matches graph.ts:52–54, and `g-cadlib-11` has no edge into it (the `g-cadlib-*` exception list, :56). It holds, given minor 4 |
| m1 (2) scoped | **Fixed in class H, not everywhere** | Class H keeps `currentLevel`'s last-level fallback (plan.ts:236), `coachStart`'s :272–273 fallbacks and `walk` / `resumeAt` outside the redirect. The citations match. The old unscoped wording is still in the `drills.hub` row (minor 1) |
| m2 redirect target | **Fixed in class H, the `coach.start` row and C23** | The text now reads "the source level named by the edge (its first source, with its pick), recursing", and "a Harris option → the 6th-diminished scale level its edge names". A redirect into another family starts a run there (`CoachState.family`, `steps = fam.levels`, coach.ts:268). But `drills.hub`, OG-2a and fixture (1) still use the old reading (minor 1). Harris options are gated per option, so the case Harris was given as an example of is not defined at the level (minor 2) |
| m3 warm-up | **Fixed** | The `coach.start` row: "the warm-up side is an offer too (coach.ts:275–281 adds `fam.levels[step - 1]` in a clean key): it passes the gate, or the nearest allowed clean level below is used, or none is given". The citation matches |
| m4 citations | **Fixed** | gate.ts :45 `ticked`, :100 `offerRank`, :25 `OfferItem`, :23 `closedDue`. plan.ts :228 `levelDone`, :233 `currentLevel`, :240 `activeFamilies`, :256 `candidates`, :266 `todayDrills`, :281 / :282 / :288 `planWithFocus` / `todaysItems`. ladder.ts :290 `todaysItems`. All match. Two other citations are stale (minor 6) |
| m5 C26 | **Fixed as worded** | C26's remaining list names (1) the missing `'strengthen'` selector at pathMastery.ts:257 (`rungReady`'s default `'key.matrix'`, keyIndex.ts:752) and (2) the closed-and-due bypass at :254 that never calls `canOffer`. Both are correct. C26 misses a third gap (the major) |

---

## Major

### 1. A `kind: 'level'` offer item has no row, so the per-row cadence edges are undefined for the hub, the coach and `strengthen`, and live `strengthen` applies the major row to minor drills (§15.2 `OfferItem`; §15.2 (b) class H; §15.4 `strengthen`, `drills.hub`, `coach.*`; §15.8 C23, C26; §15.6 `og-strengthen-gated`, `og-cadlib-first`)

**The facts.**
- **The edges are per row.** Row 1's edges carry `group: 'major' | 'minor'` with different picks (graph.ts:39–57). `k-cadlib-*` waits for `k-cadlib-29`'s `set:iivi-(triads|sevenths)~` on the major row and its `set:iivi-m-` on the minor row.
- **The levels mix rows.** `k-cadlib-1…26` are built from `of(['core'])` and similar groups (cadenceLibrary.ts:76–79), which include minor cadences such as `m-ii-v-i`, `m-turnaround` and `m-deceptive` (`minor: true`, cadences.ts:37, :42, :48). `-27…-29` carry both forms side by side (cadenceLibrary.ts:117–119).
- **Only the rung item carries a row.** §15.2's `OfferItem` gives `group` to `kind: 'rung'` alone. `kind: 'level'`, which the hub, the coach and `strengthen` use, has none. With no group, `edgesInto` applies both rows' edges as an AND (graph.ts:109). The spec does not say which row a level, or one drill of a level, is judged on.

**Live wrong behaviour (0.151.2).**
- `strengthenGate` sets `group = lv.keys === 'minor' ? 'minor' : 'major'` (pathMastery.ts:249). Cadence levels have `keys: CADLIB_KEYS`, so every drill is checked on the major row through `rungReady(…, group)` → `offerSpecs`.
- **The case.** A placed pianist (steps `tested`) has the major plain ii–V–I (`-27…-29` major picks) closed in C, but no minor flow. `strengthen` then serves the `m-ii-v-i` shell drills of `k-cadlib-1` in C. That puts a minor ii–V–i in shells before the minor ii–V–i in root-position triads and inversions.
- **The key session refuses it.** The minor row of the same rung waits for `-29`'s `set:iivi-m-` pick.
- **This is the split the directive forbids:** two selectors, two answers for the same item. `og-cadlib-first` claims "both rows" for `strengthen`. It and tests/strengthenGate.test.ts only use learners with no cadence takes, or with every drill of `-27…-29` closed (including the minor ones), so neither catches this.

**Unbuildable as written for C23.**
- **The hub** judges a non-keyed level. With both rows ANDed, a major-cadence drill would wait for the minor flow too (too strict). Choosing one row lets minor drills through (too loose).
- **The coach** serves every spec of the level in each key (`keyClean` over `level.specs`, coach.ts:212–217), so it needs a per-spec answer.
- **The redirect** says "its first source, with its pick", but which row's edge comes first is not stated.

**Fix.**
- **§15.2 `OfferItem`:** add `group?: 'major' | 'minor'` to `kind: 'level'`. State: "a level item of a family with per-row edges is evaluated **per spec**, on the spec's own row (`rowAdmits(classifyOption(fam, spec).cls, …)`, keyIndex.ts:531–533; a cadence's `minor` flag). A spec that fits both rows passes when either row's edges are met. A level is *blocked* (class H (1)) only when none of its specs is allowed. The redirect takes the first unmet edge of the first blocked spec, in graph order."
- **§15.4 `strengthen` and C26 remaining (3):** "`strengthenGate` passes each drill's own row (from its spec), not `lv.keys`" (pathMastery.ts:249).
- **C23:** the same per-spec row rule for `drills.hub` and `coach.*`.
- **`og-strengthen-gated` (4), new:** a placed pianist with `k-cadlib-27…29` **major picks only** closed in C gets `k-cadlib-1` major-cadence drills in C, and **no** minor-cadence drill (`m-ii-v-i`) of `k-cadlib-1` in C.
- **`og-cadlib-first`:** add the same split-row learner to the selectors it lists.

---

## Minor

1. **Old round-19 wording survives in three places (§15.4 `drills.hub`; §15.5 OG-2a guard cell; §15.6 `og-hub-source-family` (1)).**
   - **Where it is.**
     - The `drills.hub` row still says "replaced by the blocking source's first allowed, not-done level in catalogue order … a done level (`levelDone`) never served".
     - The OG-2a cell says "the blocking source's first allowed, not-done level is served".
     - Fixture (1) says "`g-cadlib-11` or `-12` (the blocking source's current level, C23)".
   - **Why it matters.** These are the readings round 20 minors 1 and 2 retired. Class H, the `coach.start` row and C23 now say "the source level named by the edge, recursing", with today's all-done fallback kept. A builder working from the `drills.hub` row could implement the family-level reading, or drop the plan.ts:236 fallback.
   - **Fix:** replace all three with class H's wording: "replaced by the source level the edge names (recursing); a source of an unmet edge on the chain is not done until the edge is met; today's all-done fallback (plan.ts:236) stays". In fixture (1), use "`g-cadlib-11` (the source level the chain names)".

2. **Harris edges are per option, so "a Harris option → its scale level" does not say what the hub or coach does with the level (§15.2 (b) class H (1)).**
   - **What the code does.** The Harris edges carry `appliesTo.options` 9–12 (graph.ts:63–67), with the sources `harris-1`, `scales-31` and `harris-26`. On `k-sharm-12/14/16/18` they also need `tag: 'harris'`, so they never apply outside the ladder's Harris view. A `kind: 'level'` item with no `option` matches none of them (`applies`, graph.ts:113–119).
   - **Why that leaves a gap.** For `k-sharm-35`, some options are allowed and some are not. So the level is never "blocked" in the sense of class H (1), and the Harris clause has nothing to act on. A builder must choose between:
     - narrowing the level to its allowed options, which leaves the Harris options neither served nor redirected;
     - redirecting the whole level, which holds back allowed options and leaves open which of the three scale levels to serve.
   - **Fix:** in class H (1), add "a level with per-option edges is served narrowed to its allowed options (`offerSpecs`, as `rungReady`). It is blocked only when no option is allowed; then the redirect serves the first blocked option's source in graph order (option 9 → `harris-1`, 10 → `scales-31`, 11 / 12 → `harris-26`). `k-sharm-12/14/16/18`'s Harris edges are view-tagged and do not apply in the hub or coach." Add a fixture: a pianist at `k-sharm-35` with no Harris scale closed gets `k-sharm-35` without options 9–12.

3. **"Keeps serving it (new keys, then the target tempo) until it closes" works against closing (§15.2 (b) class H (2); §15.6 fixture (7)).**
   - **Why.** Closing needs takes at target on a **second day** in the same drill. But `keysOf` puts keys already clean at the start tempo last (coach.ts:231–235), and `nextKeyIdx` skips passed keys until every key is passed (:425–431). So on day 2 the coach plays new keys. It returns to day 1's keys only after all 12 keys × 2 forms of `k-cadlib-27` are passed (`CADLIB_KEYS`, cadenceLibrary.ts:29).
   - **Effect.** Each of `-27`, `-28` and `-29` then takes several sessions before its edge is met. That is no deadlock, but a fresh pianist spends one to two weeks of coach sessions on root-position ii–V–I before `k-cadlib-1`. The spec does not acknowledge this pace.
   - **Fix:** in class H (2), "while serving the source of an unmet edge, the coach orders first the keys that are at target on an earlier day but not yet closed (one more day closes them), then new keys, until the edge's key rule is met (2 keys closed, or `levelDone`)". Extend fixture (7): "on day 2 the coach's first keys are day 1's keys at target".

4. **The return to the original family needs state that `CoachState` and `CoachSave` do not have (§15.2 (b) class H (3); §15.4 `coach.next`; C23).**
   - **The gap.** "After a redirected source's edge is met, `coach.next` returns to today's level of the family the run started in". But the run's only family field is `CoachState.family`, and once the run moves to `g-cadlib` it holds that. The saved run (`resumedState`, coachRun.ts:89–95; Drills.tsx:1599, :2609) restores that state as it is.
   - **Effect.** After a reload or a stopped run (the never-lose-progress rule), the coach no longer knows to return to `g-jazz-1`.
   - **The return is also loosely stated.** Read literally, it could stop at the original level even when that level is still blocked by a deeper link in the chain.
   - **Fix:** add a `CoachState.origin?: { family: string }` field, written when a redirect crosses families and kept in `CoachSave`. State that "returns to today's level" means the class H rule run again, so a still-blocked original level redirects again: in fixture (8), `g-jazz-1` → `g-cadlib-12` after `-11` closes.

5. **C26 is "done" but misses the row gap of the major (§15.8 C26).** C26's remaining column lists (1) the selector id and (2) the closed-and-due bypass. Add "(3) the row of each drill (pathMastery.ts:249 uses `lv.keys`)", as in the major's fix.

6. **Two citations are stale.**
   - §15.3.1 "Keys" cites "`levelDone`, plan.ts:222". `levelDone` is at **plan.ts:228**, as class H already cites.
   - The `drills.inKey` row cites "`skillDrillsInKey` (plan.ts:368)". It is at **plan.ts:374**.

---

## Other checks that passed

- **Staged families.** `coachStart` hands staged families to `ksStart` (coach.ts:267). A family is staged only when every level has a `stage` (stages.ts:519). `k-cadlib` and `g-cadlib` are not staged, so class H's non-staged reading (`solid`, `keysOf`, `nextKeyIdx`) is the one that applies to the cadence fixtures.
- **The probe.** "Every probe step passes (a) and (b)" leaves the probe stuck in place for a fresh pianist redirected to `-27`. Up, `-28` and `-29` are blocked and `-29` is the last index. Down, `-1…-26` are all blocked. The probe's `done` test (coach.ts:516) ends it. For a run redirected to `g-cadlib-11`, `-10…-4` are blocked by `g-cadlib-*` and `-1…-3` by the grips. No probe step escapes the gate.
- **The warm-up.** After a redirect to `-27` the warm-up level would be `k-cadlib-26`, which is blocked. No lower `k-cadlib` level is allowed, so no warm-up is given. On `-28`, the warm-up is `-27` once it is allowed and clean.
- **`levelDone` against the edge.** `levelStars` counts drills whose `itemPass(...).target` holds (plan.ts:187–200), the same test as closed. So the hub's "done" never runs ahead of a non-keyed edge, as round 20 found.
- **`og-cadlib-first`, the `g-cadlib-13` row-free source, the E4 (i) bypass, and the 46-selector class table** are unchanged and consistent.
- **The status line and changelog §0.29** match the body.
- **The amendment blocks** A-DA-OG, A-TV-OG, A-LT-OG, A-BADGES-OG, A-SM-13 and A-H2-9 are unchanged and consistent with their unchanged specs.

No spec was edited and nothing was committed.
