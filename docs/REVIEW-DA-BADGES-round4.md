# Review round 4: SPEC-DAILY-ALLOCATION v16.3 and SPEC-BADGES v13.6 (independent)

**Reviewed:** docs/SPEC-DAILY-ALLOCATION.md v16.3 and docs/SPEC-BADGES.md v13.6 as in the working tree. During this review they were committed unchanged in `66670523` (with SPEC-PROGRESS-MODEL v12.2). Compared against v16.2 / v13.5 (`b29b7bcb`) and the round-3 review docs/REVIEW-DA-BADGES-round3.md.

**Checked against:**
- the code: src/storage/progress.ts (`staleWrite` :952–956, `recordDrillNow` :1047–1074, `setDrillItem` :1114–1124, `mergeDrillItemsNow` :1176–1188), src/storage/drillMerge.ts (`mergeItem`, `mergeItems`), src/cloud/drillSync.ts (:107–112), src/ui/App.tsx (`take` :2199–2221, :2975, :2984), src/ui/LickTrainer.tsx (:154–197), src/engine/licks.ts (`LICKS` :187, `lineLicks` :298, `lineLick` :312–346, `lickItemId` :519), src/engine/path.ts, src/engine/workout2.ts, src/engine/courses.ts:230, src/engine/placement.ts:167–170;
- the tests that use `leaveOut`, and tsconfig.json (tests are included in `tsc -b`);
- SPEC-PROGRESS-MODEL v12.2 (`66670523`) §3.2 and §3.4, and SPEC-LEVEL-TEST v2.8 (which steps a level test plays).

**Out of scope, as instructed:** the coverage selection rule and DA-COV-EAR-1's N and M (TODOs pending PM v12.2).

**Throwaway files:** one throwaway vitest file counted the licks. It was deleted, and so was its output file. tests/zz-throwaway-r8.test.ts was not touched; it is no longer present. tests/zz-throwaway-r10.test.ts, which belongs to someone else, was not touched.

## Verdicts

| Spec | Verdict | Findings |
|---|---|---|
| **SPEC-DAILY-ALLOCATION v16.3** | **CLEAN** | 0 blockers, 0 major; minors 1–5 |
| **SPEC-BADGES v13.6** | **NOT CLEAN** | 0 blockers, **1 major** (6); minors 7–9 |

## Step 1: are the round-3 findings fixed?

| # | Round-3 finding | Fixed? | Notes |
|---|---|---|---|
| 1 | DA: the cover cell could not separate the game term, and the game term had no clamp of its own | **Yes** | The cell is now `takes.fed.eff10.cred10.wall10[.gcred10.geff10]`, with the non-game pieces in `cred10` / `eff10` and the game piece in the pair. The game term is now `min(Σ guard_g(G*), Bg)` inside the joint clamp. DA-GAME-1 covers the unfed day with a second-device replay (C = 3) and a cell round-trip. The arithmetic is recomputed below. Gaps: finding 1 (the non-game term still has no clamp of its own) and finding 2 (wording) |
| 2 | DA: "Improvisation L3 → T5" | **Yes** | §3.6, §0 and DA-COV-EAR-1 now say the T4–T6 group, and the relay is in §14 / Appendix D. PM v12.2 has since adopted the relay (placed-only content gaps). The fixture "T6 today" cannot be set up on today's code: see finding 4 |
| 3 | DA: dead `SuggestInput.leaveOut`, unnamed `PathInput.leaveOut`, two tests | **Yes**, but the test list is incomplete | Confirmed: workout2.ts reads `leaveOut` only in `validateTemplate` (:218), and no reader of `SuggestInput.leaveOut` exists. `PathInput.leaveOut` is named, with its readers and writers. Many more tests break: see finding 3 |
| 4 | Pins (both specs) | Yes, and stale again | TV v32.3 `6c57558e`, SOCIAL v2.4 `623c4284` and LT v2.8 / PL v3.9 `2d4ba0fa` are all correct. Each spec still cites the other as "working tree", and PM v12.2 is now committed: see finding 5 |
| 5 | BADGES: the `lickClosedAt` stamp was erased by the lick screen's next save | **Yes** for the erasure | A new `rev` on every stamped item, `markDrillDirty` on every stamped id, `staleWrite` carrying `min(stored, state)` when the revisions are equal, and a new own-copy B10 case. Traced below: the screen's next save now differs in `rev` and goes through `staleWrite` → `mergeItem`. The test-take skip reads the wrong field: see finding 7. "`setProgress` hands the screen the new copies" is not how LickTrainer works, though the result is still right: see finding 8 |
| 6 | BADGES: merge-hook wording | **Yes** | The re-check runs after `staleWrite` in `recordDrillNow` / `setDrillItem`, and `staleWrite` is called pure. The remote item is re-pushed by drillSync.ts:111 because it now differs, and local-only siblings get `markDrillDirty`. All three match the code |
| 7 | BADGES: reverse index | Index named, but **the premise was wrong** | `lickOfItem` is defined. But `LICKS` contains no line lick, so the line-lick clause and its B10 case contradict D08's own definition: see finding 6. The round-3 review's minor 7 assumed line licks were part of D08's set, and that error is mine to correct |

## Step 2: recomputed arithmetic (DA §9.1, v16.3)

credit(m) is 1.0 per minute up to 2f, then 0.5 to 4f. For Ear 30, f = 2, so 2f = 4.

**Ear 30, a 5-minute segment (2 non-game + 3 game)**

| Case | Inputs | C | Against P |
|---|---|---|---|
| Fed follower | 2 + min(3, 3) = 5 | credit(5) = **4.5** | = P ✓ |
| Unfed | 0 + min(3, 3) = 3 | credit(3) = **3** | ✓ |
| Unfed, game replayed on a second device | 0 + min(3 + 3, 3) = 3 | **3** | ✓ the round-3 hole is closed |
| Fed, game ended early (G* = 1) | 2 + 1 | credit(3) = **3** | ✓ |
| **Fed on both devices (non-game replayed offline), game skipped** | min(2 + 2 + 0, 5) = 4 | credit(4) = **4** | P = 4.5. The non-game replay fills the game's share: finding 1 |

**Voice 30, a 7-minute segment (3 + 4), Pitch f = 3:** P = credit(7) = 6.5. The fed follower gets C = 6.5 ✓. The unfed replay gets credit(min(8, 4)) = 4.

**Cell reading.**
- `guard(cred10, eff10)` = min(cred10, eff10 / 0.3) is exact without a separate wall field, because W* ≤ the real clock:
  - when E ≥ 0.3 × wall, E / 0.3 ≥ wall ≥ W*, so the guard never binds;
  - when E < 0.3 × wall, the guard is E / 0.3 by definition.
- The same holds for the game pair, so `gcred10` / `geff10` are enough for `guard_g`, and no `gwall10` is needed.
- The per-device clamps (`cred10` ≤ the non-game B, `gcred10` ≤ Bg) together with the cross-device `min(·, Bg)` reproduce the worked example.

**16 KB.**
- 8 characters × 7 days × 6 weeks × 3 devices = 1 008 characters, so ≈ 1.0 KB ✓.
- The instrument heavy case behind the 15.9 KB figure is modelled with **9** axes (REVIEW-DAILY-ALLOCATION round 2, :178), not 8. The Ear and Voice margin is therefore larger than stated, so the conclusion holds.
- DA-SYNC-2 now measures the Ear and Voice heavy cases with the pair ✓.

## Step 3: BADGES code trace

**The own-copy path after the fix.**
1. The closing take on key 3 goes through `App.take` → `recordDrill` → `recordDrillNow`.
2. The stamp gives keys 1–3 `lickClosedAt` and a new rev `m…`, and marks them dirty.
3. `LickTrainer` keeps `local.current[key3]` with its old `rev`. `applyTake` never writes `rev`: ladder.ts has no `rev` write, and `local.current` is never refreshed from `items`.
4. The next save of key 3 from that copy has `rev` ≠ stored, so `staleWrite` runs `mergeItem(state, stored, true)`. With v13.6's explicit `lickClosedAt` merge the earliest date is kept, and the result keeps `stored.rev`.
5. Every later save from the screen merges the same way.
6. `takes` and `activeMs` merge by max (drillMerge.ts), so nothing is counted twice.

The B10 own-copy case therefore holds. The equal-`rev` carry in `staleWrite` is belt and braces: it covers only an item whose `rev` was not changed.

**The merge path.**
- The re-check runs inside `mergeDrillItemsNow` before the re-rev loop (:1183–1185). Stamped ids are added to `changed`, so they get the new `rev`.
- `repush` (drillSync.ts:111) is built from `remote` ids that now differ. The local-only siblings are covered by the new `markDrillDirty`.
- The devices converge.

**D08 pacing (the brief's question).**
- `LICKS` has **39 entries and none has `src`**. The line licks (`ln-*`, built by `lineLick`, licks.ts:312–346) live only in `lineLicks()`.
- Measured with a throwaway test: **83 line licks** from `k-bebop`, `k-vocab` and `k-harrisline`.
- **No item id maps to more than one lick**, neither within `LICKS` (`lick:<id>:<inst>:<k>` is unique) nor within the line licks.
- So, with the index built from `LICKS` as specified:
  - the map is 1 : 1;
  - "one item id can map to several licks" never happens;
  - no technique take ever reaches a D08 lick;
  - **D08 pacing is unchanged**.
- If an implementer follows the line-lick clause instead and adds `lineLicks()` to the index (and so to the count), piano's D08 supply grows from 39 to 122. Technique practice on those three families would then close licks without the learner ever opening the lick trainer, and tiers 5 / 12 / 20 (sized as ≤ 0.6 × 39) would come far sooner. See finding 6.

## Findings

### 1. minor (DA): the non-game term has no clamp of its own, so an offline replay of the non-game part fills the game's share

**Where:** DA §9.1 (C), DA-GAME-1.

**Problem.**
- v16.3 clamps the game term by Bg, but the non-game term is clamped only by the joint `Σ B + Bg`.
- Each cell is capped at the non-game B, but the sum over devices is not.
- Fed on two devices (the non-game part played offline on each: 2 + 2) with the game skipped gives C = credit(min(4, 5)) = 4 against P = 4.5. The game minutes look almost played.
- This contradicts §9.1's "a device that replays offline before it syncs adds nothing beyond B". It mirrors round 3's 1(b) in the other direction.
- It is a minor because the replayed minutes are real measured takes and the ledger only steers.

**Fix.** Clamp both terms by their own plan:

```
C = credit( [fed ? min(Σ_dev guard(W*), Σ B) : 0] + min(Σ_dev guard_g(G*), Bg) ) + …
```

The outer clamp then becomes redundant. Add a DA-GAME-1 case: fed on both devices, game skipped, C = credit(2) = 2.

### 2. minor (DA): wording left over from v16.2, the `geff10` definition, and the merge of a cell without the pair

**Where:** DA §9.1 "Across devices" (:803), §9.3a game row (:879), §11.2 cell comment (:1271) and the bullet at :1276.

**Problem.**
- :803 still says "(the `min(…, Σ B)` above)", and :1276 still says "C is the minimum of the sum over devices and the day's budget". Neither mentions Bg or the game clamp.
- The §9.3a row says only "inside the same `credit` and cross-device clamp", not "clamped by Bg".
- The cell comment defines `geff10` as "its answers' effective time at 15 s each". §9.1 defines E as Σ min(active seconds, 2 × cost), with "or the game's own per-answer constant". The comment reads as count × 15 s.
- The merge is "component-wise max". The spec does not say how a cell without the pair merges with one that has it (for example, a write before the game started and one after).

**Fix.**
- Update :803 and :1276 to `min(…, Σ B) + min(…, Bg)`, matching finding 1.
- Add "clamped by Bg" to the §9.3a row.
- Define `geff10` as Σ over the game's answers of min(active seconds, 2 × cost_g) / 10 s.
- State that a missing pair counts as 0 in the max-merge and is written only when non-zero.
- Optionally correct "8 axes" to 9 in the Size bullet, and say "one game block per day" in rule 8 itself (rule 8 says "a `game` block", and the Size bullet relies on there being only one).

### 3. minor (DA): dropping `PathInput.leaveOut` / `SuggestInput.leaveOut` breaks far more tests than the two named, and one rewrite does not fit its test

**Where:** DA §8 Leave out, DA-LEAVE-1.

**Problem.**
- tsconfig.json includes `tests` in `tsc -b`, and the memory rule is "typecheck before every commit".
- **41 test files** contain `leaveOut`, almost all as typed literals: `const base: PathInput = { … leaveOut: [] … }`, `eligible(s, { leaveOut: [], … })`, and `suggestWorkout({ … leaveOut: [] … })`.
- Once the fields are dropped, each of these is an excess-property error.
- Beyond the two the spec names:
  - **tests/workout2.test.ts:86** asserts `validateTemplate`'s area filter (`leaveOut: ['voice']` removes block `c`). The spec changes that reader but neither lists the test nor says whether `validateTemplate`'s `ok.leaveOut` parameter goes.
  - **tests/drumKit.test.ts:164** sits in a drums-course test, and its `base` (:154) carries `leaveOut: ['instrument']`. Rewriting it "to assert `noSing: false` for Voice" tests nothing about drums.

**Fix.** DA-LEAVE-1:
- "remove `leaveOut` from every test literal (`npx tsc -b` lists them; 41 files)";
- "drop `validateTemplate`'s `ok.leaveOut`, and rewrite workout2.test.ts:86 to assert that an `area` block is kept";
- "drumKit.test.ts:164 drops its `leaveOut` assertion and its `base` field (:154)". Only courses.test.ts:76 asserts Voice's `noSing: false`.

### 4. minor (DA): the "Improvisation Level 3 → T6 today" fixture cannot be built on today's content

**Where:** DA-COV-EAR-1 "Grouped tiers"; §3.6's example.

**Problem.**
- On today's src, Improvisation has no Ear content above `call-response` L4 (placement.ts:167–170).
- PM v12.2 §3.4 now marks T1–T3 as placed-only content gaps: no level is awarded there. So no learner can hold "Improvisation Level 3".
- T6 is "[A] 6–8" in PM's table, an anchor rather than a counted |E|.
- So the fixture has neither its learner nor its target tier.

**Fix.**
- Build the grouped-tier case on a **fixture tier table** (as round 3 suggested), for example T4 = T5 = ∅ and T6 = 2.
- Or drop the Improvisation case, since Melody L6 → T8 already exercises grouping on live data.
- Keep §3.6's example with "(once Improvisation content exists)".

### 5. minor (both): pins

**Where:** DA header; BADGES header and §0.20.

**Problem.**
- DA cites BADGES v13.6 as "working tree", and BADGES cites DA v16.3 as "working tree". Both are now committed in `66670523`.
- DA still pins PM v12.1 `2369783f` "with v12.2 pending". PM v12.2 is committed in `66670523`, and it adopts DA's §14 Improvisation relay. The coverage TODOs themselves are out of scope.

**Fix.**
- Pin DA v16.3, BADGES v13.6 and PM v12.2 to `66670523`.
- Mark the §14 / Appendix D PM §3.4 relay as answered by PM v12.2 §3.4.

### 6. MAJOR (BADGES): the line-lick clause and its B10 case contradict D08's own definition. `LICKS` has no line licks, so the case cannot pass as specified, and building it the other way changes D08's pacing

**Where:** BADGES §1.1, the `lickClosedAt` bullet ("**piano line licks (`src`) reuse the technique family's item ids**, so a plain technique take in Drills.tsx on such an item counts toward that lick's close"; "one item id can map to several licks"); the B10 "Line-lick case"; §0.20 row 7; D08 ("distinct `LICKS`", 5 · 12 · 20 ≤ 0.6 × 39).

**Problem.**
- `lickOfItem` is "built once from `LICKS`". `LICKS` (licks.ts:187) is 39 static `L(…)` / `ST(…)` entries, and **none has `src`**. `src` is set only by `lineLick` (licks.ts:344) for the 83 `lineLicks()`.
- So, with the index as defined:
  - no technique item is in it;
  - the B10 line-lick case ("a piano line lick closed through Drills.tsx technique takes gets `lickClosedAt`") **cannot pass**;
  - "one item id can map to several licks" never happens (measured: 0 multi-mapped ids, even across the line licks).
- An implementer who makes the case pass by adding `lineLicks()` to the index either:
  - stamps technique items for licks D08 never counts. This is wasted: a `lickStatus` run on every technique take, and new revs and dirty pushes on 83 × 12 technique items. Or:
  - counts them too. Piano's D08 supply then grows from 39 to 122, and k-bebop / k-vocab / k-harrisline technique practice closes "licks" without the learner ever opening the lick trainer. Tiers 5 / 12 / 20 then arrive far ahead of the paced design, and B2 pacing (§7.2) was not modelled that way.
- The spec reads both ways, and the fixture is unbuildable under its own definition.
- This came from round 3's minor 7, which wrongly assumed line licks were in D08's set.

**Fix.** Keep D08 on the 39 static licks.
- Delete the `src` clause and "one item id can map to several licks". Replace them with "`LICKS` has no line licks (`src` is only on `lineLicks()`), so every indexed id is `lick:<id>:<inst>:<k>` and the map is 1 : 1; technique takes never reach `lickOfItem`".
- Delete the B10 line-lick case, or replace it with its negative: "a technique take on a line lick's family item never stamps and never moves D08".
- If line licks are meant to count, that is a product change: it needs D08's supply, thresholds and a B2 pacing rerun, and an owner decision.

### 7. minor (BADGES): the test-take skip reads `state.test`, which is a persistent accumulator, not the take's flag

**Where:** BADGES §1.1 ("**A test take (`state.test`) never stamps**"), §0.20 row 5.

**Problem.**
- `ItemState.test = { n, clean, sight, fresh, bestBpm, at }` is written by every test take and merged max per field (A-PM-3 step 1; B12). It stays on the item for good, and a later practice take's state still carries it.
- So `if (state.test) skip` would disable the stamp for **every later practice take** on any item that was ever tested.
- The take's own flag is the 5th argument: `store.recordDrill(st, evs, 0, m, { test: true })` (A-PM-3 step 3).
- No D08 lick item is played by a level test today: LT tests `tech:<level>` ladder steps (SPEC-LEVEL-TEST :590). So no wrong D08 value results now. It would become real if lick items are ever tested, or if line licks entered the index (finding 6).

**Fix.** "A test take (`extra?.test`, the take's flag from A-PM-3 step 3; never the item's `ItemState.test` accumulator) never stamps." Make the B10 test case play a normal closing take on an item that has an earlier test take, and expect the stamp.

### 8. minor (BADGES): two mechanism slips in the own-copy fix

**Where:** BADGES §1.1, the `lickClosedAt` bullet.

**Problem.**

(a) The claim "is returned in `next`, so `setProgress` hands the screen the new copies" is wrong for LickTrainer.
- `stateOf` prefers `local.current` (LickTrainer.tsx:157), and `local.current` is never refreshed from `items`.
- The fix still works, but for another reason: the stored `rev` changed, so the screen's next save differs in `rev` and merges (step 3 trace).

(b) `min(stored.lickClosedAt, state.lickClosedAt)` needs "absent = the other value". A literal `min` over `undefined` drops the date.

(c) In `setDrillItem` there is no take, so "the take's date is stamped" has no date.

**Fix.**
- Say "the screen's copy keeps its old `rev`, so its next save differs from the stored `rev` and goes through `staleWrite` → `mergeItem`. `next` refreshes App's `progress`, not LickTrainer's own copies."
- Write the carry as "the earlier of the two, or whichever is set".
- In `setDrillItem` (and the merge path), stamp `qualifyingDate` (the date of the take at which the passes first meet the closed rule).

### 9. minor (BADGES): pins

See finding 5. BADGES' pin of DA v16.3 as "working tree" is now `66670523`.

## Checked and correct (no finding)

**DA**
- The cell layout and both new clamps reproduce every worked number (step 2).
- `guard` / `guard_g` read correctly from (cred, eff) without a wall field.
- The 1.0 KB arithmetic is right.
- DA-SYNC-2 now covers Ear and Voice.
- DA-GAME-1's round-trip reaches 4.5 and 3 under component-wise max per device, once finding 2's missing-pair rule is stated.
- `SuggestInput.leaveOut` is unread: workout2.ts touches `leaveOut` only at :83 (declaration) and :214–218 (`validateTemplate`'s own `ok.leaveOut`), and no other src module reads it.
- The `PathInput.leaveOut` sites are exactly path.ts:206, :925, :932, :933, :1133 and :1314, Path.tsx:170 and courses.ts:230.
- The Improvisation relay matches PM v12.2 §3.4.

**BADGES**
- The new `rev` (`m<time36><rand>`) on stamp makes the screen's later saves merge, not overwrite.
- `mergeItem`'s max on `takes` / `activeMs` means those merges double-count nothing.
- `markDrillDirty` on every stamped id pushes signed-out stamps at the next sync.
- Adding stamped ids to `changed` in `mergeDrillItemsNow` before the re-rev loop gives them the new `rev`.
- drillSync.ts:111's `repush` re-pushes the stamped remote item, because `sameItem` ignores `rev` (`portable`) but sees the added date.
- The re-check placement (after `staleWrite` in `recordDrillNow` and `setDrillItem`, after `mergeItems` in `mergeDrillItemsNow`) matches the code.
- The B10 own-copy case is satisfiable.
