# Review round 14 (BADGES round 5 of the DA/BADGES pass): SPEC-BADGES v13.7 (independent)

**Reviewed:** docs/SPEC-BADGES.md v13.7 as committed in `c0618d37` (the working tree matches it). Compared with v13.6 (`bf9a6f82`) and with the round-4 review, docs/REVIEW-DA-BADGES-round4.md. DA was already CLEAN in round 4. Only the DA v16.4 lines that BADGES depends on were read: the header pins and §3.1 "Measured take".

**Checked against:**
- the code:
  - src/engine/licks.ts: `LICKS` :187–274, `Lick.src` :100, `lineLick` `src` :344, `lickItemId` :519, `lickStars` :601;
  - src/storage/progress.ts: `staleWrite` :952–956, `recordDrill` / `recordDrillNow` :1044–1072, `setDrillItem` :1114–1124, `mergeDrillItemsNow` :1179–1189;
  - src/ui/LickTrainer.tsx: :154, :157, :197, :466;
  - src/cloud/drillSync.ts: :107–112;
  - src/engine/vocab.ts:58;
  - src/engine/drills/types.ts: `passLog` :1190;
- the specs:
  - SPEC-PROGRESS-MODEL v12.2 §5.1 (the lick status rule, :1033);
  - SPEC-LEVEL-TEST v2.9 (:769, how a test take is routed);
  - SPEC-TEACHER-VIEW v32.3;
  - SPEC-SOCIAL v2.5 (its pins);
  - SPEC-DAILY-ALLOCATION v16.4 (its header pins and §3.1);
- `git log 57422c96..HEAD -- src supabase`.

**Throwaway files:** none were created. No tests/zz-* file was touched.

## Verdict

**SPEC-BADGES v13.7: CLEAN.** 0 blockers, 0 major; minors 1–3.

## Step 1: are the round-4 findings fixed?

| # | Round-4 finding | Fixed? | Evidence |
|---|---|---|---|
| 6 (major) | D08 against the line-lick clause | **Yes** | §1.1 now builds `lickOfItem: Map<itemId, {l, inst}>` (a single value, no array) from "the 39 static `LICKS`", and says that `src` is set only on `lineLicks()`, so the map is 1 : 1. The code agrees on every point:<br>• `LICKS` has 39 `L(…)` / `ST(…)` entries, counted by regex over :187–274;<br>• none of them sets `src`. The one spread entry, `sty-br-inner`, adds only `straight`;<br>• no code pushes into `LICKS`. `[...LICKS, ...lineLicks()]` appears only in vocab.ts:58 and LickTrainer.tsx:466, which are display lists, not the index.<br>The "several licks per item" wording is gone. B10's line-lick case is now the negative case. Q-LINE (§11, :1636) carries the product question with numbers (39 → 122) and no change in behaviour. D08 (:644) still reads "distinct `LICKS`", 5 · 12 · 20 ≤ 0.6 × 39 |
| — | The negative B10 line-lick case | **Yes** | B10 (:489): "technique practice in Drills.tsx on `k-bebop`, `k-vocab` or `k-harrisline` items never stamps `lickClosedAt` and never moves D08". This is satisfiable: those item ids are not in the index. It also holds for line licks played inside LickTrainer on piano (:466), because their ids come from `lickItemId` → `src.item`, a technique id that is not in the index |
| 7 | The `extra?.test` skip | **Yes** | §1.1 reads `extra?.test`, the 5th argument of `store.recordDrill(st, evs, 0, m, { test: true })` (A-PM-3 step 3, :1546). It explicitly says "never the item's `ItemState.test`". B10 adds the positive case: a normal closing take on an item that carries an earlier `ItemState.test` does stamp. The flag is not on HEAD yet (`extra` is `{ takeCounts? }`, progress.ts:1044); see minor 1 |
| 8 | The wording slips | **Yes**, all three | (a) "`next` … refreshes App's `progress` (not LickTrainer's own copies: `stateOf` keeps preferring `local.current`)". This matches LickTrainer.tsx:157. The merge reason is now the old `rev` → `staleWrite` → `mergeItem`.<br>(b) The carry is "the earlier of the two, or whichever is set (an absent value never drops the other)".<br>(c) `setDrillItem` stamps `qualifyingDate`. It can be computed: `passLog` holds `{at, bpm}` (types.ts:1190), which is enough to test "clean at target in ≥ 3 keys on ≥ 2 sessions ≥ 3 days apart", with the stated trim gap |
| — | `qualifyingDate` on the merge path | **Yes** | §1.1 :487: "every item of the lick gets the earlier of its value (if set) and `qualifyingDate`". The newly stamped items join `changed`, so they get the new `rev` (progress.ts:1184–1185). The remote item is re-pushed through drillSync.ts:111, because `sameItem` sees the added date. Local-only siblings get `markDrillDirty` |
| 9 | Pins | **Yes** | PM v12.2 `66670523`, TV v32.3 `6c57558e`, LT v2.9 / PL v3.10 / SOCIAL v2.5 `7d5a961b`. DA v16.4 is pinned as "working tree"; see minor 3 |

**The own-copy path, re-traced on HEAD.**
1. LickTrainer's `done` writes `local.current[id] = lad.state` (:197). `applyTake` never writes `rev`.
2. After the stamp, the stored item carries the new `m…` rev. The screen's next save therefore differs in `rev` (:953), and `mergeItem(state, stored, true)` runs. That merge keeps the earliest `lickClosedAt` and `stored.rev` (:954–955).
3. `takes` and `activeMs` merge by max, so nothing is counted twice.

B10's own-copy case holds.

## Step 2: remaining defects

### 1. minor: A-PM-3 step 4 and B12 still say "a test state", and the `extra` type is never widened

**Where:** §10 A-PM-3 step 4 ("**`recordDrillNow`** (progress.ts:1047–1068) with a test state", :1548); B12 (:1150, "`recordDrillNow` writes no `stats.days`…").

**Problem.**
- v13.7 fixed the stamp skip so that it reads the take's flag, because `ItemState.test` is a persistent accumulator.
- The same choice appears in step 4: skip `statsAfterEvents`, `snapshot`, `stats.days`, XP, counts, `withDrillGains` and `takeCounts`.
- Step 4 still keys that skip on "a test state". Read literally as `state.test`, it would strip the stats, XP and counts from every later practice take on any item that was ever tested.
- Step 3 does pass `{ test: true }` as `extra`, so the intent can be recovered. That is why this is a minor.
- No step says that `recordDrill` / `recordDrillNow`'s `extra` type (progress.ts:1044, :1047, today `{ takeCounts?: TakeCounts }`) gains `test?: true`.

**Fix.**
- In step 4, write "with a test take (`extra?.test`, as in §1.1; never `state.test`)".
- Widen the signature to `extra?: { takeCounts?: TakeCounts; test?: true }` in step 3 or step 4.
- In B12, write "`recordDrillNow` with `extra.test`".

### 2. minor: line references have drifted in §1.1

**Where:** §1.1 `lickClosedAt` bullet (:481).

**Problem.**
- "`markDrillDirty` … :1072": the call is at progress.ts:1069. Line 1072 is the end of the function.
- "`mergeDrillItemsNow`, progress.ts:1183–1185": the rev lines are :1184–1185.
- A-PM-3 step 4's range "1047–1068" ends before `kv.set` (:1068) and `markDrillDirty` (:1069). The function ends at :1072.

**Fix.** Use :1069, :1184–1185 and :1047–1072.

### 3. minor: stale header statements

**Where:** the header "Verified against HEAD" block (:7–8); Status (:5); the v13.7 pins (:11).

**Problem.**
- "Since `bbe70eec`, `src/` and `supabase/` changed only in `1c82cbd4` … Everything after `1c82cbd4` is docs" is no longer true. Since then:
  - `715edc74` added the migration `20261221000000_toneturn_league_names` (and tests/boardNames.test.ts);
  - `d0590c4a` added the migration `20261230000000_toneturn_league_unknown_age`.
  Both change only the display-name expressions in `toneturn_league` and the boards. None of them changes a tier, a cohort or anything else S02 reads, so no badge behaviour moves.
- The Status paragraph still ends with "v13.1 is in the working tree".
- DA v16.4 is pinned as "working tree", but it is committed in `c0618d37`.

**Fix.**
- Re-verify against the current HEAD, and name the two league-name migrations as not affecting badges.
- Drop the "v13.1 is in the working tree" clause.
- Pin DA v16.4 and BADGES v13.7 to `c0618d37`.

## Checked and correct (no finding)

**Lick index and D08**
- `lickOfItem` is built over 39 licks × 4 `LickInstrument`s (licks.ts:19) × 12 keys, and `lickItemId` runs forward only.
- No static lick takes the `src` branch of `lickItemId` (:519), so every id is `lick:<id>:<inst>:<k>`. The map is therefore 1 : 1.
- The rule cited for D08 matches PM v12.2 §5.1 :1033 word for word: ≥ 3 keys, ≥ 2 sessions, ≥ 3 days apart. That `lickStatus` is not yet named in PM is stated as an open relay (§0.18), so it is not a defect.

**Write path and merge path**
- On the write path the stamp runs after `staleWrite` (:1051 / :1118), under `drillLock`.
- `mergeDrillItemsNow` runs the re-check before the re-rev loop, so newly stamped ids get the new `rev`.
- A `mergeSynced` rebuild keeps the local `drillItems`, so not hooking the re-check there is correct.

**Test takes**
- B10's test case and its new positive case can both be built.
- LT v2.9 :769 sends test takes through `recordDrillNow` with the flag from step 3, as §1.1 says.

**Pins against DA v16.4**
- DA v16.4 pins BADGES v13.7, and its §3.1 "Measured take" (test takes and game results excluded) is consistent with BADGES B12 and A-PM-3.

**Q-LINE** is an open owner question, not a defect.
