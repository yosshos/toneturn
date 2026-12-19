# Red team: SPEC-PROMOTION-DECISIVE v0.1 (2026-12-19)

Fresh-context review of `docs/SPEC-PROMOTION-DECISIVE.md` against `src/engine/promotion.ts`, `areaRound.ts`, `drills/ladder.ts` (`coldRecord`, `itemPass`, `recordPairOk`, `oneDayPass`), `progressView.ts` (area rows, `roundPoolCands`), `axisRank.ts`, `axisWrite.ts`, `progressModel.ts` (`LevelUp`). No code run; findings are from reading. Items marked (verify) are claims I could not close from the code alone.

Verdict: 3 blockers, 6 serious, 5 minor. Do not build until B1-B3 are answered in the spec.

## Blockers

**B1. The evidence is volunteered, so the miss can be dodged (spec §2.1 D3, §7 item 15 "Avoiding a shaky exercise cannot remove its misses").**
`ladder.ts` `applyDrillTake` returns before the cold record for an own "Slower" take (~line 603, "never counts"), and `coldOk` is off for thinned click and licks (`Drills.tsx` ~3230). `coldRecord` also drops any take under `PASS_SHARE` of the target. So a learner who senses a miss presses Slower, or lets the tempo sit below 95 %, writes no check at all. D3 reads only what is stored, and only for exercises already item-passed. An exercise he keeps failing is never "item-passed", so it is not in D3's set. Survivorship decides the set, and the learner decides which takes are checks. A round fixes tempo and composition (most rested key first, `composeColdRound`) and a miss counts. The decisive path has no such force. The spec's gaming line is true only for a miss that was recorded.
Fix: D3 must also require that the last N sessions of each item were played at the target or better and were not "Slower"-only (a recorded check in each recent session), and say what a session with no check means (it must not read as spotless). Or require one planner-served cold check (the round, but only one take) when the newest check of any D2 exercise is older than N sessions.

**B2. "Session" in D3 is undefined across items, and the clean-in-a-non-counting-session loophole (D3, `sessionKeyOf`).**
`sessionKeyOf(st)` is per item: its keys are the start time of that item's own first take of a session. "The exercise's checks lie in at least 2 counting sessions" over several items is then a union of per-item keys. Two keys of one exercise played in one sitting have different per-item start strings and read as 2 sessions. One sitting passes the spread test. Use the area's `sessions` (the `areaSessions` list `promote()` already gets) and `COLD_GAP_MS`.
Also, `recordPairOk` drops a clean check in a session that does not `count` (fewer than 3 takes or 5 minutes) and keeps every miss. D3 as written ("last 6 checks all clean") has no such filter. A learner farms 1-take sessions two hours apart, each a clean check, and these fill the 6-window. Apply the same filter as the existing path: clean counts only in a counting session, misses always count.

**B3. D1 (ready on item passes alone) is a second ready computation and removes the evidence some areas rise on (§2.1 D1, §3 table).**
`ready` is `axisRankStageA` over all passes with area conditions (band, class and period, transfer, combo, slow, direction, memory, hand, own tempo, span, solo parts). D1 drops `avg`, `xfer`, `also`, `cell` and `blk` records. Touch and Time rise on cell records (R1, `cellsOf`), so D1 is never true for them, yet §3 lists both as decisive-capable. The same holds for any condition whose evidence is a `blk:` or `xfer:` record (`xferSource`). The spec must either list the areas where D1 can ever be true or define what D1 does with each condition. It must also say which `AxisPass` flags the item-only filter keys on (`avg`, `transfer`, `also`, `fresh`, `CELL_PREFIX`, `BLOCK_PREFIX`). It must also say how D1 is combined with `keyGatedReady` (the D1 key gate takes `coursePassesOf()`, not the item-only list). Stored sticky passes (`stored.passes`, merged into `all`) have no item state on this device: say what D3 does for a pass with no `ItemState` or with `coldRecord === null` (legacy items from before 0.174, licks, phrases). As written it is vacuously clean, which is a loophole, or it is not covered, which is a dead end (then it needs "≥ 2 sessions" from zero checks and fails).

## Serious

**S1. The feature may almost never fire in a real area (§6 sim, §7 delta).**
The sim has 8 items at one tier. D3 needs every item of every passed exercise at tier ≥ t clean. Take a real area with 40 items and an average of 3 recorded checks at p = 0.97: 0.97^120 is about 2.6 %. At 100 items it is under 0.1 %. The "45 skipped rounds" delta is for the toy size. Re-run with realistic breadth (exercises × 12 keys × hands) and a spiral planner that revisits an item rarely. One old miss in an item that is not revisited stays in its window for months (D3 note: "6 clean checks push it out" counts item sessions, not area sessions), and it blocks decisive for every tier at or below that exercise's tier. State the expected share of levels that go decisive for the owner's real data (the DB has no round rows, so use the owner's Technique items).

**S2. D3 includes exercises above t and unpassed keys (§2.1 D3).**
"Every item-passed exercise at tier ≥ t" means a miss in a tier-7 exercise blocks decisive at tier 2. A strong player placed high, with a few high-tier passes, is held to rounds at every lower tier. Is "each of its items (key × hand)" the passed items or every played item? If every played item, a new key under work (misses are normal at ≥ 95 %) blocks. If only passed items, see B1. Pick one in the spec and test both.

**S3. Rungs and the "3 different exercises" (§2.1 D2, `roundPoolCands`, `techniqueAreas.rungId`).**
Technique rung exercises (`<level>#r<t>`) share one item with different `rungBpm` targets. `composeColdRound` and `validComposition` count distinct `exerciseId`, so one drill passed at three rungs reads as three exercises. The round has the same property today, but the round is a 2-minute check and D2 would now be the only breadth test on the decisive path. D2 should use `levelOfExercise` (one level = one exercise). The spec is also silent on which target `coldRecord(st, target)` takes for a rung (the window depends on it) and on `keyOk`/`roundKeyOk` (the key sets of §4.3 that the round obeys but D2 omits).

**S4. Improvisation route is per device (§4, `roundKindOf` with `blockRoute`).**
For `improv`, `roundKindOf` returns `unseen-blocks` from t ≥ 2 only where this device has a block route (MIDI), else `cold-takes`. Decisive applies to the cold-takes kind, so a phone without MIDI can promote improv by decisive evidence on drills. `rankHW` is max-merged across devices, so the keys-with-MIDI laptop then never serves the held-out-key round that §4 says to keep. Decide: improv at t ≥ 2 never decisive for a learner who has a block route on any device, or on none at all. Compute `decisive` only inside the same `roundKindOf` call that picks the kind, and test it with `blockRoute` on and off.

**S5. Level-up record and the By tag (§2.2, §5, `progressModel.ts` `LevelUp`).**
- `LevelUp` is one record per area rise (`from` to `to`, jumps allowed, "earliest `at` wins whole", `mergeLevelUps`). A rise 1 to 4 where tiers 2 and 3 are decisive and 4 passes by a round has one `by`. `PromotionOut` carries no `by` today. Specify the rule (the top tier's path) and add `by` to `PromotionOut` rather than re-derive it.
- The tag is binary, but other rises have neither path: Repertoire, Études, level 0, sub-areas, Ear SPRT, and the first silent write. They must show no tag, not "By check". Existing records without `by` must show no tag, not "By check".
- If decisive and a passed round are true at once, which wins? Say so.
- The level is persisted as `rankHW` by the next session write. `decisiveAt` is evaluated at read time, so a miss in the same session after the 6th clean check can flip it before the write. Say whether the grant is taken at the first read that is true (and is then permanent, so a later miss never withdraws it) or at session end.
- It pays `LEVEL_UP_XP` (100) per area moment and momentum. Skipping the round means that XP arrives one session sooner with no check. State that this is intended, and check the badge/league facts that read `levelUps` (`badgeCatalog.ts`, level badges, "first round passed" style facts: grep for `round` in `badge*.ts`).

**S6. Returner (§7 item 11, §6 returner rows).**
The sim models a returner as a drop in p. In the app a returner's first take starts at the last finishing tempo; if he cannot reach 95 % of the target, no check is written (`coldRecord`, `ladder.ts`), so his decay does not appear in D3 and his old clean record stays spotless. D4 needs 3 recent checks but D3 judges all exercises, most of them stale (a pass at ≥ 6 months with one clean check is "spotless"). Require D4's recency for every exercise D3 reads (or weight stale ones out of D3 and D2), not only the 3 that D2 uses.

## Minor

- **M1. Failed round vs D3 (§2.1 note 1).** A round take counts in D3 only if it was a recorded cold check (`cold[].rid`, at ≥ 95 % of target, in `cold` or after one light warm-up in `checks`). A round take at a lower tempo with verdict `not` lives in the round record but may not be in `coldRecord`, so the spec's "a failed round is never undone faster" can be false. Read the failed `RoundRecord` directly: a failed round at (area, t) blocks decisive for k-th retry wait, same as `tryGate`.
- **M2. Mic learners.** Same item-pass bar, so no extra leak, but clean is judged by the mic verdict. Check that mic `almost` rates do not make decisive near-unreachable, and that the "Touch not measured" micOnly rule (`notMeasured`) still wins over a decisive grant.
- **M3. Mid-round flip.** A round record announced (open) when decisive turns true: say what happens to the open record and its partial takes (`closedRecords`), and whether the round UI is still served.
- **M4. Two devices.** `decisiveAt` is pure on merged items, but a device that has not yet synced another's recent miss can persist the grant, and `rankHW` never falls. Today's round has the same exposure for a passing round, so this is minor, but §7 item 14 "pure on merged states" overstates it.
- **M5. Display.** The row line "a 2-minute check confirms it" stays for borderline. A learner who is decisive on every exercise except one tier-7 exercise sees the check offered and no reason. The spec says it never says "not decisive"; check it also satisfies never-a-bare-not-yet for the exercise holding the level (the exercise that blocks decisive could be named in the Why? expander). The "On practice / By check" legend text is also too long for 320 px in Hebrew when it carries the two parts; the spec already asks for a 320 screenshot, so make that a gate.

## Scenarios the spec handles (checked, no finding)

- Repeating one memorised exercise: D2 needs ≥ 3 exercises in ≥ 2 keys (but see S3 for rungs). The round has the same memorising exposure today (it draws from the passed set), so no new leak.
- Warm-up then cold check in the same 2 h: `coldRecord` keeps one check per item-session and only after a single light warm-up.
- Farming tiny sessions: closed only for the "≥ 2 counting sessions" clause; see B2 for the window.
- Transferred or average records: excluded by D1, but see B3 on how.
- Sub-area vs area mismatch: sub-areas are `axisRankStageA` on their exercises with no round, so no change. The area row stays the only path.
- Level-test placement: `placedTier` only lifts the entry ceiling (`axisRank.ts` `entryCeiling`) and writes no item checks, so a placed player has no decisive evidence until items are played. Confirm the level test never writes `cold`/`checks` (spec §7 item 8 says it does not; the `coldOk` writers are the coach and the round run only).
- Études and Repertoire: `noRound` stays; `decisiveAt` must not be called from those two `promote()` sites (the `rrOneLayer` grep in §2.2 covers it).
- Pass rules: `RECORD_WINDOW`, `ONE_DAY_SHARE`, `PASS_SHARE` unchanged. B2 asks D3 to reuse `recordPairOk`'s counting-session filter, which is also unchanged.

## Required additions to the build brief

1. B1: define a check-per-recent-session requirement, or one served check, so a hidden miss cannot pass.
2. B2: area sessions (`areaSessions`, `COLD_GAP_MS`) for the spread, and the counting-session filter on clean checks.
3. B3: a table of areas where D1 can be true, and the item-only filter on `AxisPass`.
4. S1: re-run the sim at real breadth before the owner is told the saving.
5. Tests to add: a "Slower"-only history, a one-sitting two-key exercise, a stale-exercise case, rung-only breadth, improv with `blockRoute` on and off, a multi-tier jump `by`, a legacy item with `coldRecord === null`, Touch/Time (never decisive or defined).
