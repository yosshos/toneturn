# Review: SPEC-FINGERING v18, round 18 (independent, 2026-11-28)

**Verdict: NOT CLEAN.**

R17-1 and all 8 of round 17's minor notes are fixed. The final full pass found two substantive issues. Both are local and need no new research:
- **R18-1.** The hold does not reach the key session's sibling scale stages, A-7 and A-8. They play the same fingering in the same key, and the spec itself opens A-7 on `passedAt` for held cells. So A-8 climbs uncapped, in sixteenths, to the same nps as A-6's target. That is exactly the slip-rehearsal above the edge that R2 exists to prevent.
- **R18-2.** v18 makes `noCap` universal for `fingerAfter`'s takes, and that removes the only bound on the closing's step rule. When "played today" marks are skipped, a closing take can land more than 10 % (nps) above the day's highest clean take, and above tempi missed today. KS2 rule 3 says "never". A one-clause fix restores the bound.

**What I checked:**
- **The spec v18:** §0, §1, §5.3–§5.5, §7, §9.1–§9.2.5, §9.8, §17 F6, §18 (G1–G4, G12, G16, G17, G24), §19 and the v18 log.
- **Round 17.**
- **KS2:** rules 3 and 6, the fresh trace, U3 and U6.
- **H2 v16:** §1.4.
- **Code:**
  - `keyCoach.ts`:
    - `pulseBpm` / `setPulse` 266–290;
    - `enter` 327–358 (`known` only feeds `setPulse`'s `noCap`);
    - `openVisit`'s closing branch 440–458 (the target review at 456 is `known: true`);
    - `canTrip` 634;
    - the clean branch and flip 1060–1097;
    - `STEP_TAKES` 1098;
    - `closingDue` 1180;
    - the exits 1188–1195.
  - `stages.ts`:
    - `comfortKey` 90 (`family:kind:hands`, so octaves and per-beat do not change it);
    - A-6 / A-7 / A-8 at 285–289 (A-8: four octaves in sixteenths, `target: speedNps(tier)`, `after: 'A-7'`);
    - `markAbove` 166, `upLimit` 175, `stepCap`.
  - `ladder.ts`: `wholeBpm` 61, and `passLog` 156, which admits any clean non-`nc` take at ≥ 0.95 × target.
  - `Drills.tsx`: `done()` 1748–1810, unchanged against §9.8's list.
  - `quests.ts`: `tech3` 63.

## Round 17: status

| R17 | Status in v18 |
|---|---|
| R17-1 attempts clamped by the 10 % rule | **Fixed.** §9.2.3, §9.8 item 9, the KS2 entry and G24 all say `known: true` / `noCap`. In code, `known` only reaches `setPulse(…, noCap)` (`enter` 358), so the exemption has no other side effect. Re-derived: target ♩120 after ♩108, eighths → 120, then 116; sixteenths → 120; `preTop` capped at ♩96 → 120 every session. Correct. |
| Minor 1 next day | Fixed (§9.2.3). This is consistent with "a second session gets its own window": with k = 0 the window simply yields no attempt. |
| Minor 2 G3 unit | Fixed: the candidate's own note value, with the ♩94 example. |
| Minor 3 k = 0 | Fixed in §9.2.3 and G3. |
| Minor 4 G24 ♩110 | Fixed, per planner. |
| Minor 5 recovery wording | Fixed in §5.5, §9.2.2 and the KS2 entry. |
| Minor 6 §17 | Fixed. The three code fixes are present as described (`upLimit` / `pulseBpm` / `markAbove`, the `passLog` band, `wholeBpm`). |
| Minor 7 `markAbove` reason | Fixed. |
| Minor 8 line refs | Verified: 266, 327, 456, 634, 1069, 1098, 1180, 1188. |

## Answers to the brief

- **G1, G16:** satisfiable on every path. The attempts' early-open excess is reported, not bounded, as before. No report or E reaches a qualifying tempo.
- **G3:** satisfiable now that attempts are `noCap`. But it simulates a held cell whose A-8 (R18-1) is uncapped, which is not the intended design.
- **G4, G12:** satisfiable. G4 needs one exception clause once R18-2's bound is added (see the fix).
- **G24:** satisfiable. Its new cases are correct.
- **Jumps from the universal `noCap`:**
  - **The attempts.** They jump from the cap to the band, about 13–14 % nps at the Q8 (a) boundary (2 marks plus 5 %), and more for `preTop` cells.
    - This is inherent in the owner's Q8 (a) choice.
    - For `preTop` cells the band was played clean before, so the code's own rationale ("a review at a tempo already played is not a jump", `keyCoach.ts` 357) covers it.
    - For the other two Q8 (a) cases (the cap within 2 marks, or the threshold estimate in the band) it does not cover it. The KS2 entry should say this bends KS2 rule 3 as a consequence of Q8 (a) (minor 2).
  - **P0.** It follows G and C takes at T_C ≥ T_S, so it is no nps jump over what was just played.
  - **The straight ladder, the variants and the recovery.** Bounded by one mark, or downward.
  - **The closing climb.** Unbounded (R18-2).
- **Fingering-take leak:** none. `done()` matches §9.8's list step by step, `recordTakeAnalysis` → `refreshProfile` included, and nothing new has landed in it.
- **Legitimate loss:** none found. The attempts now land in the band and enter `passLog`.
- **Consistency:**
  - **H2 v16, SP and IS:** consistent.
  - **KS2:** consistent except for rule 3 (R18-2 and minor 2).
  - **H2 §1.4's cell:** family + level id + key. It makes A-6, A-7 and A-8 different cells, which R18-1 must bridge.
- **Buildable without guessing:** yes, except the scope of R2 over sibling stages (R18-1).

---

## Substantive issues

### R18-1. The hold skips the sibling stages that play the same fingering (A-7, A-8)

**Evidence.**
- **The cap's scope:** §9.2.1 caps "every plain straight take **of the cell**", and names "A-6, B-6". The cell is family + level id + key (§1.1, H2 §1.4), and every key-session stage is its own level. So A-7 (3–4 octaves) and A-8 (4 octaves in sixteenths) are other cells, never held.
- **They are the same motor pattern:**
  - They are the same scale, key and hands, with the same crossing groups at the same pitch classes.
  - `comfortKey` (`stages.ts` 90) already treats them as one exercise kind, because octaves do not change it (KS2 U6).
  - A-8's target is `speedNps(tier)`, the same nps as A-6's.
- **The spec opens them for held cells.** §9.2.2 and G17 add "A-7 opens on `passedAt`". A clean attempt at target also marks A-6 passed (§9.8 record-only marks), and A-8 opens after A-7.
- **When it happens:**
  - The case is a relapse on a passed cell (a failed recheck goes back to `retraining` with a hold, §11.4), or a pass while held.
  - Visit 0 then plays A-6's two warm-up takes (capped), then **A-8's uncapped climb** on every session that has no fingering visit. §7.1 makes every third visit of the cell straight, and sessions under 10 minutes get none.
  - The climb rises past E toward the target nps in the fingering that slips above E. RF2 §8.2 and O5 forbid exactly this.
  - This is the owner's own profile: tier ≥ 5 passed scales, and "fingering less steady at high tempo".
- **A-7, the smaller case:** A-7 starts at 0.75 × `lastGood` (`enter` 366–367). After a clean attempt that is 0.75 × target, which is above the cap for a `preTop` cell with a low E.

**Fix (§9.2.1, §9.2.2, G17, G12):**
- **The scope rule:** while a cell is held, the cap (in nps) also applies to every plain straight take of its **sibling stages**. These are the same rung, key and `comfortKey`, which in v1 means A-7 and A-8 of the scale rung, and in the old coach the scale levels of the same key and mode with another octave count.
- **Treatment:** A-8's climb is "held at cap" exactly like A-6 (no limit, "held", no repeat). A-7's start is min(0.75 × `lastGood`, cap).
- **What stays per cell:** fingering visits, evidence, E and touch points stay on the held cell. Only the cap is shared.
- **G17:** a held A-6 whose A-8 is open never plays an A-8 take above the cap.
- **G12:** the same decision in the old coach's sibling levels.

### R18-2. The closing's step rule has no upper bound under `noCap`

**Evidence.**
- **The rule:** §9.2.2 picks the lowest mark ≥ 2 ♩ above `prev`, not played today, ≤ the cap. v18 confirms this is set with `noCap`, so nothing limits how far above `prev` that mark is when the marks between are "played", including missed takes and exempt cold checks.
- **Worked case.** Non-`preTop` held cell, cap ♩132, eighths:
  - The cold check misses at the staircase ♩120 (exempt, but in `fgDay.played`).
  - Visit 0 plays 104, 108 and 112 clean, misses 116, then the recovery at 100 is clean.
  - The closing gets `prev` = 112. 116 and 120 are played, so the start is **♩126**.
  - That is 12.5 % above the day's highest clean take: `upLimit(112)` ≈ 122.9, since `stepCap(3.73)` ≈ 0.097. It is 26 % above the last take of the kind (100), and above two tempi missed today.
  - The feature-off closing enters at `lastGood` = 100 under the step limit and climbs from 108.
- **The same happens at later takes** whenever an earlier session that day played the next marks.
- **What this breaks:** KS2 rule 3 ("a jump in nps of more than 10 % between two takes is never allowed"), and the KS2 #8 spirit of not climbing past a failure without passing it.

**Fix (§9.2.2 step rule, KS2 entry, G4, G12):**
- **The bound:** the candidate must also be ≤ `upLimit(prev)` in the take's note value, which is never under one mark, so normal climbs are unchanged. `noCap` then only stops `lastBy`, often a recovery or an older take, from clamping it.
- **If no mark qualifies:** at the start, A-6 is skipped (as now). At a later take, the climb ends on its last clean take (end-on-success), then the window, A-7 or the end.
- **G4:** add "or the step rule finds no mark within `upLimit(prev)`" to the "followed by one a mark faster" clause.
- **G12:** add the case above (the start skips A-6, never ♩126).

---

## Minor notes

1. **The key-session attempt grid** says "Maelzel marks in eighths or triplets". That holds only for `canTrip` items (`notesPerBeat` 2). A sixteenths item (A-8, and G24's sixteenths case) uses its own value only. Say "in the speed path's note values (eighths or triplets under `canTrip`, else the item's own)".
2. **KS2 entry:** name the rule bent. Suggested wording: "the attempts may exceed KS2 rule 3's 10 % between two takes. This follows from Q8 (a); for `preTop` cells the band was played clean before." The `known: true` precedent (`keyCoach.ts` 357) covers only tempi already reached.
3. **`setPulse` resets `ks.almost = 0`** on every call. If `fingerAfter` re-sets the pulse for its "almost" hold, the code counter is cleared, which is harmless since `fg` tracks "almost" itself. Say that `fg`'s own counter governs the "second almost = miss" rule.
4. **The §1 header still says** v14 "is written against two code fixes in flight". That is history, but a builder skimming it may take it as current. Prefix it with "(then)", or drop it.
