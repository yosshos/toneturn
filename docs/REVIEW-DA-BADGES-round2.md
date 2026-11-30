# Review round 2: SPEC-DAILY-ALLOCATION v16.1 and SPEC-BADGES v13.4 (independent)

**Reviewed:** docs/SPEC-DAILY-ALLOCATION.md v16.1 and docs/SPEC-BADGES.md v13.4 as committed in `6e67afa6` (branch `redesign-v2`), against v16 / v13.3 (`72ab9b8f`) and the round-1 review docs/REVIEW-DA-BADGES-2026-11-30.md.

**Checked against:**
- SPEC-PROGRESS-MODEL v12 (`420ffe70`). No v12.1 exists in the repo; BADGES calls it "in progress";
- SPEC-TEACHER-VIEW v32.1 (`6e67afa6`), §4.2 `mergeSynced`;
- SPEC-LEVEL-TEST v2.6 and SPEC-PLACEMENT v3.7 (`f97e6993`);
- SPEC-SOCIAL v2.2 (`f97e6993`). The working tree now holds v2.3, uncommitted; nothing in it is addressed to DA or BADGES;
- the code in src/: path.ts, workout2.ts, courses.ts, App.tsx, Path.tsx, Intake.tsx, Onboarding.tsx, SettingsScreen.tsx, TodayExtras.tsx, progress.ts, drillMerge.ts, sync.ts, licks.ts, ladder.ts.

No throwaway files were written.

## Verdicts

| Spec | Verdict | Findings |
|---|---|---|
| **SPEC-DAILY-ALLOCATION v16.1** | **NOT CLEAN** | 0 blockers, **2 major** (1, 2), minor 4–9 |
| **SPEC-BADGES v13.4** | **NOT CLEAN** | 0 blockers, **1 major** (3), minor 10 |

## Step 1: are the round-1 findings fixed?

| # | Round-1 finding | Fixed? | Notes |
|---|---|---|---|
| 1 | Game-hosted segment cannot be fed; §9.1 vs §9.3a | **Partly** | "Fed", the idle guard and the sizing are fixed (§4.2 rule 8, §11.1), and DA-GAME-1 is extended. The new C term breaks P = C for the follower: see finding 1 |
| 2 | Coverage tier; DA-COV-EAR-1 | **Partly** | "Working tier" replaces "highest" in §3.6, Appendix D A3 item 5 and §0. It is undefined on content-less tiers: see finding 2. The fixture is rewritten, but N and M are still open (minor 7) |
| 3 | §1.1 D08 rule; no date source | **Partly** | §1.1, §1.2, the D08 row and the B10 lick cases are written, and `lickClosedAt` is added. Its write and merge hooks cannot see the lick's other items: see finding 3 |
| 4 | Stale "PM v10's gate" | Yes | §3.6 now says "PM v12 §3.3's gate" |
| 5 | Coverage-pick scope | Yes | Strengthen answers only, 5 per under-covered area segment, the same in §3.6 and A3 item 5 |
| 6 | Leave-out readers, writers, `voice` | Mostly | Named in §8 with the migration and DA-LEAVE-1. A few sites are missing (minor 6) |
| 7 | "PM M8" label | Yes | "PM v11 review M8 (§3.3 Offered)" in §0, §3.6 and rule 2a |
| 8 | Pins | Yes, now stale again | See minor 9 |
| 9 | D08 cites a date it cannot reach | Yes | The D08 row reads `lickClosedAt` |
| 10 | §0.17 M3 row | Yes | The row now lists §1.1 and §1.2 |
| 11 | A-SOC-B-1 | Yes | §5.9 makes every F pin (F20 and F21 included) effort class. This matches SOCIAL v2.2 §2.1 line 151, the `toneturn_set_pins` filter regex `^(P[0-9]{2}\|S02\|F[0-9]{2})(:\|$)` (SOCIAL :467) and the `social-pins` fixture |

## Findings

### 1. MAJOR (DA): the game-block term makes C exceed P for an exact follower, so DA-GAME-1's |r| = 0.0000 cannot hold

**Where:** DA §9.1 (the C formula and the "W*, B, E of a game-hosted segment" line), §9.3 (`credit`), §9.3a (`game` block row), §3.1 "Line", §9.2 "The plan record", DA-GAME-1.

**Problem.** The fix adds C's game term as a separate `credit(...)` summand. It also takes the game piece out of the segment's `B`. Two things follow.

1. **The P side loses the game minutes.**
   - P(a, k) = credit(Σ B over a's segments and lines).
   - §9.1 now defines B of a game-hosted segment as "its non-game pieces only".
   - The game block is not a "Line" (§3.1 lists the Time carrier, family dose, Touch dose, concept line, vocal warm-up line and Ear round).
   - The plan record's list of planned minutes (§9.2) does not name it either.
   - So under the normative formula the game block's minutes are in **no** P term. §9.3a's P column says they are "inside the axis's P", which the formula does not do.
2. **`credit` is applied to the parts, not the day.**
   - §9.3 defines credit(m) on **the day's minutes on an axis** (1.0 up to 2f, 0.5 to 4f, 0.25 beyond). It is concave.
   - C = credit(non-game) + credit(game) is therefore larger than credit(non-game + game) whenever the sum passes 2f.
   - That is always the case for a hosted Ear segment: ≥ 5 min against 2f = 4, since the Ear floor is 2.

**Worked example (Ear 30, exact follower, one 5-minute hosted segment: 2 non-game + 3 game; f = 2).**
- P with the game minutes included, as §9.3a intends: credit(5) = 4 + 0.5 = **4.5**.
- C: credit(2) + credit(3) = 2 + 3 = **5.0**, which is 0.5 over P on every game day.
- If P is built literally from §9.1's B: P = credit(2) = 2, so C is 3 over P.

Either way the hosted axis drifts into surplus, and the rotation and deficit factor under-serve it. The same holds for Voice: Pitch f = 3, and a 7-minute segment gives P = 6.5 against C = 7. DA-GAME-1 ("|r| = 0.0000 on it over 56 days, on Ear 30 and on Voice 30") fails by construction.

**Smaller gaps in the same term:**
- the cross-device clamp (`Σ over devices … min(…, Σ B)`) does not cover the game term;
- `guard_g` uses E, which needs `cost(take)`, and §9.1 gives no cost constant for a game answer.

**Fix.** Keep one `credit` over the day's axis total, and give P the game block explicitly:

```
Bg(a, k) = Σ planned game-block minutes on a on day k (in the plan record, §9.2)
P(a, k)  = credit( Σ B over a's segments and lines + Bg(a, k) )
C(a, k)  = credit( min( [fed ? Σ_dev guard(W*) : 0] + Σ_dev guard_g(game clock),  Σ B + Bg ) )
           + credit of unplanned time (unchanged)
B, W*, E of a game-hosted segment: non-game pieces only, for "fed" and the idle guard
cost(game answer) = 15 s (the Ear answer constant), or the game's per-answer constant
```

- Add "the planned game-block minutes per axis" to §9.2's plan-record list.
- Add "game block" to §3.1's Line row, or name it in §9.1 as a P/C-only line.
- Extend DA-GAME-1: P = C on the hosted axis on every game day for the follower, also when the segment is ≥ 2f.

### 2. MAJOR (DA): "the lowest tier above the area level that is not yet ready" is a content-less tier for Melody L6, Improvisation L3 and the first Theory / Improvisation tier, so the coverage rule never fires there

**Where:** DA §3.6 "Coverage first", Appendix D A3 item 5, the §0 v16.1 row 2, DA-COV-EAR-1.

**Problem.** The working tier is defined over tiers, but PM §3.4 groups any tier with |E(t)| = 0 into the next content-bearing tier above it. "The area's next round is for the next tier or group above hi."

**What happens on a content-less tier.**
- **It is never ready.** PM §3.2 needs Σ n_e ≥ 20 over E(t), and E(t) is empty.
- **So it stays "the lowest not-yet-ready tier above the level" for ever.**
- **The rule never fires.** It needs "the working tier has an eligible exercise below coverage", and that tier has no eligible exercise.

**The real cases, from PM §3.4's count table:**

| Area | Content-less tier | Who is stuck | Tier that needs coverage |
|---|---|---|---|
| Melody | T7 | a Melody Level 6 learner | T8 (the L7…8 group) |
| Improvisation | T4 | a Level 3 learner | T5 |
| Theory | T0 | a learner with no Theory level yet | T1 (Theory starts at Level 1) |
| Improvisation | T0 | a learner with no Improvisation level yet | T1 |

In each case a path-driven learner whose path skips one exercise of the next real tier is never ready. That is the stall A-DA-COV exists to prevent (PM §3.2).

**A second gap.** The definition does not say what "above the area level" means for a null level, or for a placed area.

**Fix.** Define the working tier through PM §3.4's grouping:

> "the area's working tier: the tier or group PM would round next, that is, the lowest content-bearing tier (|E| ≥ 1) above the area level (null: above −1; a placed area: at or above its placed tier, PM §3.3), together with the content-less tiers grouped into it; its exercises are that group's E (all at its top tier, PM §3.4)".

- Use this wording in §3.6, A3 item 5 and §0.
- Relay it to PM §3.2 condition 1 and §13 A-DA-COV.
- Add a DA-COV-EAR-1 case: a Melody Level 6 learner whose path skips one T8 exercise gets coverage picks on T8.

### 3. MAJOR (BADGES): `lickClosedAt` is written in a per-item function and re-evaluated at a merge that never sees the other device's drill items

**Where:** BADGES §1.1, the `lickClosedAt` bullet and "Stamped on merge too"; the B10 lick cases.

**Problem.**
- **The write hook cannot see the other keys.**
  - `applyTake` is pure and per item: `applyTake(state: ItemState, metrics, bpm, at, …)` at ladder.ts:119 returns one item's `LadderResult`.
  - It has no access to the lick's other key items, so it cannot call `lickStatus(l, inst, items)` or write to sibling items.
  - The item set exists only in the caller, `recordDrillNow` (progress.ts:1047, after `staleWrite` :1051, under `drillLock`).
- **The merge hook never sees the other device's items.**
  - The cross-item re-evaluation is "evaluated after `mergeSynced`".
  - `mergeSynced` handles result rows. In code its rebuild keeps the local `drillItems` (sync.ts:69 `drillItems: local.drillItems`), and TV §4.2 step 4 merges them only "as today".
  - Remote drill items arrive on a separate path: `drillSyncNow` (App.tsx:366–375) calls `store.mergeDrillItems` (progress.ts:1176), and from there `mergeDrillItemsNow` → `mergeItems` (progress.ts:1179–1181, drillMerge.ts:122).
  - So when two offline devices together close a lick (keys 1–2 on device A, key 3 on device B), the "after mergeSynced" check runs on local items only.
  - Neither device sets `lickClosedAt` until a later lick take, which also dates it to that later take. Until then D08 does not count the lick. B10's case "when its 3 keys were played on two devices, the merged date is the qualifying take's" fails as written.

**Fix.**
- **Write.** Set `lickClosedAt` in `recordDrillNow` (progress.ts:1047), after `staleWrite`. When the item id maps to a (lick, instrument) through `lickItemId` (licks.ts:519) and `lickStatus(l, inst, p.drillItems ∪ {state})` first returns `closed`, stamp the take's date on every existing item of that (lick, instrument). `applyTake` keeps the per-item fields only (`closedAt`, `overAt`, `climbAt`, `firstClean`, `channels[ch].at`).
- **Merge.** Run the cross-item re-evaluation after `mergeItems` inside `mergeDrillItemsNow` (progress.ts:1181), for each (lick, instrument) touched by `r.changed`, and in `staleWrite`'s merge (progress.ts:954). Do not hang it on `mergeSynced`. Add the newly stamped items to `changed`, so the push (drillSync.ts:111–112) converges.
- **Test.** B10: the two-device lick case goes through `mergeDrillItems`, not `runSync`.

### 4. minor (DA): rule 8's lead sentence keeps the old threshold

**Where:** DA §4.2 rule 8.

**Problem.** The rule opens with "a `game` block hosts its axis's segment when ≥ 3". The same rule then requires a segment of ≥ 5 (Ear) or ≥ 6 (Voice), so that the game gets ≥ 3.

**Fix.** Write "…a `game` block hosts part of its axis's segment when the game part gets ≥ 3 (segment ≥ 5 Ear, ≥ 6 Voice)". Note that DA-SHAPE-2's sweep and §4.3's game-host counts were measured under the old threshold and are to be re-run.

### 5. minor (DA): Voice Range game blocks, and what counts toward the non-game 3 minutes

**Where:** DA §4.2 rules 1 and 8.

**Problem.**
- `runcatcher` hosts Range. Range's segment also carries the carved vocal warm-up: `vocalWarm(T)`, with Range floor max(3, vocalWarm + 1).
- Rule 8 does not say whether the warm-up's Range items count toward the "≥ 3 min non-game part". Its Range items count toward `minTakes` (§11.1), so they plausibly do.
- If they do not count, a Voice 30 Range segment needs warm-up + 3 + 3 ≥ 8 minutes.

**Fix.** State that the vocal warm-up's Range minutes count toward Range's non-game part, and therefore toward the ≥ 6 total.

### 6. minor (DA): the `pathLeaveOut` site list misses a few sites

**Where:** DA §8 "Leave out", DA-LEAVE-1.

**Problem.** Grep of src/ for `pathLeaveOut`, `leaveOut` and `LeaveOut` confirms every site the spec names. It also finds:
- **TodayExtras.tsx:32 and :40.** `WaitingAsk`'s `onLeaveOut` prop and its `data-wait="out"` button. App.tsx:4000 is only the handler.
- **Onboarding.tsx:104 and :110.** These write `intake.leaveOut: []` and `pathLeaveOut: []`.
- **Intake.tsx:312 and engine/intake.ts:36.** `Intake.leaveOut`, stored in `settings.intake`.
- **courses.ts:230.** `courseInput`'s voice / jazz / instrument filter of `leaveOut`. It becomes dead once path.ts:932 drops the area test.
- **workout2.ts:83.** `SuggestInput.leaveOut`, which stays for App.tsx:2984's `INTAKE_AREAS` course scoping, as the spec says.

**Fix.**
- Add TodayExtras.tsx:32 and :40 and Onboarding.tsx:110 to "writers removed".
- Add courses.ts:230 to "readers changed": drop the filter, keep `noSing: c === 'voice' ? false : …`.
- Drop `Intake.leaveOut` (intake.ts:36, Intake.tsx:312, Onboarding.tsx:104).
- Optionally rename `SuggestInput.leaveOut` to `outOfCourse`, so the kept course-scoping field is not read as a learner leave-out.

The `noSing` migration itself is sound:
- path.ts:933 is today's only reading of `voice` as "no singing";
- the Voice course ignores both (courses.ts:230–231).

The migration does widen one effect, and that is intended: `noSing` also hides the vocal-warm-up shortcut (App.tsx:5070, :5152) and mic games (`gameForArea`, path.ts:1904). M9's "no singing" mode means exactly that.

### 7. minor (DA): DA-COV-EAR-1 still has no numbers or harness

**Where:** DA-COV-EAR-1.

**Problem.** "N from the harness; ≈ 4–6" and "M from the harness" name no harness file, so the fixture's pass bound is still open.

**Fix.** Either name the script (for example `da17\cov17.mjs`) and its output, or fix the bounds in the test: N ≤ 6 Ear sessions of that area, M ≤ N + 6. The pick rule gives 5 counted cold trials per exercise per session (PM §3.2 line 618), so n_e ≥ 6 on 2 days takes ≥ 2 sessions.

### 8. minor (DA): the "PM v12.1" wording does not exist yet

**Where:** DA §3.6 "worded as PM v12.1", §0 v16.1 row 2.

**Problem.** PM in the repo is v12. Its §3.2 condition 1 and §13 A-DA-COV still say "highest not-yet-ready tier".

**Fix.** Write "PM v12 §3.2 condition 1 (relay: the working-tier wording, finding 2's definition)". Add the relay to Appendix D's PM paragraph, so the open relay is tracked.

### 9. minor (both): pins

**Where:** both headers.

**Problem.**
- DA cites TV v32.1 and BADGES v13.4 as "working tree"; both are committed in `6e67afa6`.
- BADGES cites TV v32.1 and DA v16.1 as "working tree"; both are committed in `6e67afa6`.
- SOCIAL in the working tree is v2.3, uncommitted. Its changes concern duets, `runFrom` and profile grants, with nothing for DA or BADGES.

**Fix.** Pin `6e67afa6`, and re-pin SOCIAL when v2.3 is committed.

### 10. minor (BADGES): B0 backfill date and `lickStatus` can disagree

**Where:** BADGES §1.1, "Backfill at B0".

**Problem.**
- The backfill takes "≥ 3 key items with `closedAt` spanning ≥ 2 sessions ≥ 3 days apart".
- Per-key `closedAt` needs `PASS_TAKES` + `PASS_DAYS` 2 at target (ladder.ts:52), which is stricter per key than PM's "a clean take at target".
- So the backfilled date is on or after the true close date. That is conservative, but the spec does not say so.
- It can also stamp a lick whose current `lickStatus` is not `closed` (after a `targetBpm` rise). That is right for set-once, but it is not stated either.

**Fix.** Add one sentence: "the backfill date may be later than the true close (conservative); a lick stamped by the backfill stays counted even if `lickStatus` later reads below `closed`, as `closedAt` does".

## Step 2: new parts checked and correct (no finding)

**DA**
- **Non-game sizing arithmetic.**
  - Ear: 6 × 15 s + 15 s brief = 105 s → **2 min**.
  - Voice: 3 × 45 s + 15 s = 150 s → **3 min** (3 × 42 s content constant also gives 3).
  - A follower's non-game part is planner-ended, so it is fed by the budget route. An early ender has room for `minTakes` by count.
  - Game answers never enter E (§9.1, §11.1), and the Ear-course `minTakes` row says "non-game answers".
- **"Fed" judged on non-game pieces** is consistent across §4.2 rule 8, §9.1, §9.3a and §11.1, and the weekly count follows "fed".
- **The working-tier rule for content-bearing tiers** is correct:
  - it picks L + 1, not T8;
  - the 5 picks are strengthen answers per under-covered area segment, and path steps keep item 4;
  - other tiers are never picked;
  - DA-COV-EAR-1's with / without pair and the L + 3 case are assertable (N and M aside, minor 7).
- **Leave-out readers.** path.ts:932, :933, :1133 (`areaWeights`) and :1314 (P15) via Path.tsx:170. Also App.tsx:2975 (`validateTemplate`, workout2.ts:218), App.tsx:2984, :2989 and :3376, and Path.tsx:214. All are confirmed in code.
- **Leave-out writers.** SettingsScreen.tsx:211–214, Intake.tsx:328 / :498–501 and App.tsx:4000. All are confirmed.
- **Round-1 minors 4, 5 and 7** are applied as described.

**BADGES**
- **§1.1 / §1.2 / D08** now read one rule: PM §5.1 `closed`, set-once, dated by `lickClosedAt`. `lickLadder` stays for D02, and `lickItemId` for F12.
- **`lickItemId`** (licks.ts:519) and `LickInstrument` (`piano | guitar | bass | voice`, licks.ts:19) support "every item of that (lick, instrument)".
- **`lickStars`** (licks.ts:601–610) counts keys by `itemPass(...).target`, the same predicate as `closed(st)`, so the closedAt-based backfill is a sound lower bound in time.
- **`mergeItem`** (drillMerge.ts:70) is the right place for the per-item earliest-date merge of `lickClosedAt`.
- **§5.9** matches SOCIAL v2.2: §2.1 effort class, the `toneturn_set_pins` filter and the `social-pins` fixture. The `effort?: true` def flag stays a B3 sourcing marker (P and S02), not the visibility rule, so there is no conflict. Every first is an `F01`–`F21` id, and per-instrument pins (`F04:keys`) match `(:|$)`.
- **No conflict with LT v2.6 or PL v3.7.** Test takes write none of the set-once fields (B12).
