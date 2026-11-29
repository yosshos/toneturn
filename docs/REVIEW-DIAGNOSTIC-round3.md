# Review: SPEC-DIAGNOSTIC-FEEDBACK v3, round 3 (2026-11-29)

An independent review of the spec only. It was checked against `redesign-v2` at 0808ad3d, SPEC-HOLISTIC-2 v18 on disk, the v19 draft and its harness (worktree `agent-a8619921015a69b0d`), and the Phase 0 build (worktree `agent-a128abd3823d1999a`).

## Verdict: NOT CLEAN

v3 fixes most of round 2:
- N1, N2, N6 and N7 are fixed. N1's arithmetic re-derives exactly.
- Minor notes 1–11 are fixed. Note 7 is only partly fixed (S3).
- N3, N4 and N5 are fixed in structure, but each still has a gap in the real code that leaks into measurement or loses something legitimate.

Seven issues block CLEAN:
- S1: credit still leaks.
- S2: `onVoid` persists nothing.
- S3: the coach void branch is incomplete.
- S4: the void skip does not match HOLISTIC exactly.
- S5: voiding can be gamed.
- S6: Show me leaks into the measured channels.
- S7: motion siblings are missing for arpeggios.

S7 carries no measurement risk.

---

## Round 2 check

| # | Status |
|---|---|
| N1 | **Fixed.** Re-derived from `genScale` (`generate.ts:589-605`): parallel puts the LH at `base − 12`, while contrary puts both hands on `base` with the LH at `−k`, so the RH is identical. The LH pitch classes coincide only where 2k ≡ 0 (mod 7), that is at k = 7 (up and down) and k = 14. That gives 24 clusters at 0.667, 3 at 0.26 and 2 unison clusters at 0.5: e = 17.78 / 29 = 0.613. G2 0.05 ≤ 0.20 ✓. G3 0.62 ≥ 0.43 ✓ and 0.57 ≥ 0.31 ✓. G5: RH alone gives (27 · 0.5 + 2 · 0) / 29 = 0.466, so the margin is 0.47 ✓. A-5's 2-octave contrary spec and the motion sibling of A-6 have the same `itemIdOf`, so the de-duplication holds. Two numbers in the neighbouring rows are wrong (minor 1). |
| N2 | **Fixed.** Up only and the pitch-class rule run before the cap. The slot count of ≤ 19 holds (the kind count is unclear, minor 2). The relative-key slot has no case (minor 3). Motion is restricted too narrowly (S7). |
| N3 | **Mostly fixed.** The guard-only miss above 10 %, the sticky verdict, staying out of the V1 share and the pair, no re-offer the same day, one skip per cell and the V13 dependency all match v18 l.184/l.222-227/l.334 and v19 H19. **Not fixed:** readiness (S4a), and the skip class of `toCell`'s check when no credit is given (S4b). |
| N4 | `stageDone`, `LickRun`, `EncoreRun`, `Pieces` and `lastSoundAt` are all fixed. **`onVoid` is not buildable as written (S2).** |
| N5 | `ItemState` only, no rating event, units and no bonuses are fixed. **But `ItemState.cleanBpm` and `passLog` are themselves read by measurement and planners (S1).** |
| N6 | **Fixed.** All four rows follow D3, and `diag-no-easy-void` lists them. The `key` row was not re-checked against D3 (S5). |
| N7 | **Fixed.** `voided`, `last: 'void'` and the order in `nextStep` work against `levelTest.ts:714-738`. Typing details are in minor 7. |
| Minor 1–6, 8–11 | Fixed. Every en line is ≤ 12 words. The Hebrew fixes are in. |
| Minor 7 | Partly fixed. The hold list exists, but it is incomplete (S3). |

---

## Substantive issues

### S1. Credit still reaches measurement and planners through `cleanBpm` and `passLog` (N5 residue)
R6(b) writes `cleanBpm` and side `passLog` entries "through `ItemState` only". R6(c) and (h) promise no level input and no planner movement. But the code reads both fields everywhere:
- **`cleanBpm`:**
  - `tiers.ts:83` `playerTier` sets the grading tolerance tier;
  - `keyCoach.ts:352,367,471` and `coach.ts:358` set the start pulse and tempo;
  - `keyMatrix.ts:95,101,141`, `keyMastery.ts:112`, `rankBadges.ts:35`, `sessionNeed.ts:42` and `snapshot.ts:148,232` read it;
  - `itemStatus` reads it for 'almost'.
- **`passLog`:** `keyMatrix.ts:158` (cell days), `plateau.ts:45`, `snapshot.ts:325`, `profile.ts:119`, the encore and lick bests, and `Drills.tsx:2044` `liveOn`.
- **Closure:** `itemStatus` is computed when it is read, from `itemPass`. So "status changes to closed only when a normal take is recorded" (R6 d) has no mechanism. A side entry that completes the warm half after the cold half is met closes the item on the credit write itself.

**Fix:**
- Credit does not touch `cleanBpm`.
- Side entries go into a separate `ItemState.sideLog` (merged as a union in `drillMerge.ts`). Only the H9 warm-half evaluator reads it, and only inside the normal-take write path.
- `passedAt` is stamped only there.
- `diag-credit-side` asserts that `cleanBpm` and `passLog` are unchanged.

### S2. `onVoid` persists nothing (N4a residue)
XP, `stats.days` / `xpByDay` and `takeCounts` are persisted only by `store.recordDrill` (`progress.ts:1030-1060`; `take()` passes `{ takeCounts: tc }`). `techResult` records the session with `xpCounted: true` (`App.tsx:2257`), so its XP is never added again (`progress.ts:873`).

`onVoid` as written ("no `store.recordDrill`") therefore:
- loses the void XP;
- loses the daily-repeat count after a reload;
- skips `bookDrillTake`, so the practice ledger and minutes are lost;
- skips `activeMs`.

Also, `band: 'normal'` is not a `TakeBand` band (stretch / work / comfort).

**Fix:** define `store.recordVoid(itemId, xp, takeCounts, soundAt)`:
- it adds the XP, `xpByDay`, the practice day and `takeCounts`;
- it writes `lastSoundAt`;
- no events, no `withDrillGains` gains, no `afterTake`;
- it books ledger time with a neutral quality;
- band `work`, factor 1.

Assert all of this in `diag-void-sinks`.

### S3. The coach void branch is incomplete
- **The non-key-session coach has no void branch.** `coachAfter` (`coach.ts:420-445`) dispatches to `ksAfter` only when `c0.ks` is set. The generic coach moves `takes`, `clean`, `sinceReview` and the thin-click ladder; a miss drops one click level (`coach.ts:437-440`). `diag-void-planners` requires "coach … runs hold the item", but §5.3 has no row for this path.
- **The `ksAfter` hold list leaves out fields that cause tempo drops.** The KsState fields `bad`, `stepTakes`, `stepped`, `easy`, `ks.clean`, `good` / `back`, `lastBy`, `dayStart`, `flow`, `warmLeft`, `comfort` / `rungMin` and `limited` are not held. Missed takes in a row drive the step-back and `limit()`. `limit()` writes a `ceiling`, and `withCeiling` rests the item for `COOLDOWN_DAYS` (`Drills.tsx` `coachNext`). A builder who follows the list can let a void rest the item for days.

**Fix:** in `coachAfter`, before the `ks` dispatch, a void returns `c0` unchanged except:
- `ks.visitTakes + 1` (or elapsed time only, for the generic coach);
- the R7 counter;
- the line.

There is no `ceiling`. Test both paths.

### S4. The void skip does not yet match HOLISTIC's unplayed rules (N3 residue)
**(a) Readiness.** §5.4(c) says a void skip counts in readiness "exactly as an unplayed skip does: a miss only when over the gate (the sim's `probeLog`)". In both harnesses, an unplayed or gated skip never touches `probeLog`:
- v18: `simulate.ts:865` `logUnplayed`, and `:1274`;
- v19: `:903-909` and `:1368-1374`.

Only ungated warm-first skips push `{clean: false}` (v18 `:895,:1280`). HOLISTIC §1.7a (v19 l.349) lists "skipped due checks as misses", where "skipped" means sounded first. **Fix:** "a void skip, like an unplayed check, makes no entry in readiness's last ≤ 3 probe-band takes". Or have v19 define unplayed checks in §1.7a, and follow that.

**(b) The `toCell` due check when there is no credit.** R3 now sounds `toCell` on every gate pass, including graded + line, uncredited voids, the level test, the mic and items without an `ItemState`. Amendment item 2 and R6(e) classify only voids and side credit. Under HOLISTIC as written (l.184), a cell sounded before its offered due check is a **warm-first skip, always a miss** (H15). So an honest wrong-variant take that falls on another item's due day costs that item a counting miss. The spec does not say whether that is intended. **Fix:** state that `toCell`'s offered due check, when it is sounded first by any gate-passing diagnosis, is a `void` skip (unplayed reading), one per cell. Add this to amendment item 2, `diag-sounding` and `diag-credit-due`.

### S5. A void can stand in for a warm-first skip; the `key` row breaks D3
- **The disguised warm-first skip.** H15 made a warm-first skip always a miss, because a learner who feels a bad day could warm up before the check. A void gives the same move a gated price:
  1. play a voidable variant first (the previous item, or the previous key);
  2. the due check becomes a `void` skip, a miss only above 10 %;
  3. practise warm afterwards.

  The harness rows (§5.4 item 6) model only honest confusion and sibling credit. The H19 numbers measured unplayed pickers who *leave*, not pickers who stay and practise.
- **The `key` row is V without a condition.** It fires for any transposition the histogram prefilter ranks in the top 2, so C major played for F♯ major voids. That breaks D3(2): the played variant is easier, and nothing was missing. The lick-key row already uses the narrower rule.

**Fix:**
- `key` is V only for the previous item's key or the previous rotation key (or a key at least as hard by the family's key tier). Other transpositions are G. Add this to `diag-no-easy-void`.
- Add a **void-picker learner** to the harness: on the worst 9 % / 18 % of days it plays a voidable sibling before the due check, then practises. Its targets are those of H19's pickers.

### S6. Show me and Listen first leak into measured channels
Show me is in §6.1, and Listen first is in §6.1 and R7 ("the coach plays Listen first"). Neither respects:
- `noHear`: `Drills.tsx:2036`. There is no Listen before a page-sight take or while the notation is hidden, because reading is measured.
- the level test's `hear={false}` (`DrillTake.tsx:784`).

A void writes no `applyTake`. So after a void on a first take, the next take is still read as `page-sight` (or `ear-fresh`), even though the learner has just heard the intended version or seen it highlighted. In the level test, the re-offered step (R9) would follow a model.

**Fix:**
- Where `noHear` holds, and in the level test: the line only, with no audio or notation reveal.
- Otherwise, Show me or Listen marks the item as heard or shown (`shownIds`, and channel `page-known` / `ear-known`) for the next take.
- Add a `diag-show-channel` test.

### S7. Motion siblings exist for arpeggios and for every scale type, not only "HT 7-note scales"
`genArp` (`generate.ts:768-775`) builds contrary motion, and the path has HT contrary arpeggio levels (`generate.ts:5905-5907`). `genScale` keeps contrary for any scale type (`:563`), chromatic included. Only `third` / `sixth` / `tenth` are limited to 7-note scales, with chromatic 3rd / 6th as the exception. §3.2 makes the owner's case unreachable on arpeggios, which contradicts V11 and B5 ("scales and arpeggios").

**Fix:**
- Motion siblings for every HT family whose generator accepts `motion: 'contrary'`.
- Apart siblings per `genScale`.
- Add an HT arpeggio row to `diag-hit`.

---

## Minor notes
1. **§3.4 neighbouring rows.**
   - In A-2 → A-3 the runner-up, RH alone, is D ≈ 0.46, not ≈ 1. The LH and RH notes share pitch classes an octave apart, so J = 0.7 / 1.3 and the cost is 0.46. The margin is still ≈ 0.48 ✓.
   - The key-rotation e ≈ 0.9 is not derived. Global alignment of a shifted up-and-down run is cheaper.
   - `diag-owner-case` should compute these values, not assert the spec's numbers.
2. **The kind slot** says "≤ 4", but the kind list has 7 entries. Say which kinds apply to a scale (are the block kinds only for block items?).
3. **The relative major/minor slot** (priority 7) has no `CaseId`, class or line. Is it `key` (V) or `mode` (G)?
4. **De-duplicate by drill content, not `itemId`.** `itemIdOf` keeps `motion` on one-hand specs that `genScale` ignores. Two ids can then give the same notes, which ties G5. Hash the generated (beat, midi, hand) list.
5. **R6(a) units:** use the sibling's own notes per beat: `wholeBpm(playBpm · per / notesPerBeat(sibling), target)`. "`bpm / kq`" uses the overloaded `bpm`. It is correct only when the intended item and the sibling share a note value.
6. **R9 typing:**
   - `StrandState.last` is `Verdict | null` and needs `'void'`.
   - The second void must set `last: 'not'` explicitly. Otherwise the literal fall-through keeps `last: 'void'`, and `nextStep` re-offers the step until R7's cap.
7. **`lastSoundAt`:**
   - `mergeItem` (`drillMerge.ts:72`) takes it from the base copy only, so make it a max;
   - also write `local.current`, or the next take's `stateOf` overwrites it;
   - creating `takes: 0` states for unplayed items needs every item counter to filter `takes > 0`; a per-cell map would avoid that.
8. **Phase 0 consistency.**
   - The build's comments cite "SPEC-DIAGNOSTIC-FEEDBACK §8 / §8.1" (v2 numbering) and should be §7 / §7.1.
   - The spec says `axisDiff`, while the build has `specSwitch` (keyCoach) plus `prev` in `taskBriefOf`. Name the equivalence so that `axis-diff` tests the real function.
9. **V12 against the build.**
   - On a compact return, the build auto-counts-in (`DrillTake.tsx:857`, where `autoGo` needs only `!briefOpen`).
   - Open briefs in a flowing run auto-start after `briefAutoMs` (owner 2026-11-26).
   - "No auto count-in" must say which of these it means. The same applies to `reopen(kind)`.
10. **The `EncoreRun` void row** must also skip `phraseTake` / `onBook` (`EncoreRun.tsx:115-118`).
11. **R3:** "if the day had a due cold take" should read "if a due check of the cell is still pending (offered, not yet taken)".
12. **Hands:** there is no case for the other single hand (LH played for an RH item).

## Answers to the brief
- **Can every guard test be met?**
  - Yes for N1/N2/N6/N7 as written.
  - `diag-void-planners` cannot pass on the generic coach (S3).
  - `diag-void-sinks` and `diag-credit-side` would pass while XP and practice time are lost and `cleanBpm` leaks (S2, S1).
- **Gaming or leaks:** S1, S5 and S6.
- **Legitimate loss:** void XP and practice minutes (S2); arpeggio motion (S7).
- **Buildable without guessing:** after S1–S7 and minor notes 2, 3 and 6, yes.
