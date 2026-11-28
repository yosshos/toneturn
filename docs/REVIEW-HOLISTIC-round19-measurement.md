# Round 19: measurement / adaptivity review of SPEC-HOLISTIC-2 v17

**Verdict: NOT CLEAN**

## What I checked

**Rule by rule, the harness matches §1.** That covers:
- the V1 item pass and the 60-day expiry (itemPass.ts);
- rank steps 1–6 and the entry ceiling (rank.ts);
- W1 with the floor at 1 (rank.ts:225), computed exactly as §1.7 step 6 states;
- warm-first skips always misses, and unplayed due checks gated by the skip share (simulate.ts:543–563, 1046–1060);
- passed-cell looks and the guard probe at exhausted tiers;
- shelving after 12 visits, with resume keeping the tracker;
- evidence readiness, the capped content edge and the struggle step-down (simulate.ts:565–627, 858–885);
- N1 over all cells (placement.ts);
- the shared supply;
- `rankAfterMergeDowngrade`.

**The new primary metric** (`pRecord`, simulate.ts:1150–1162; metrics.ts:555ff) measures what §9.1 says: the recency-weighted cold p at the probe band of the cells behind the guard record at lo … t, at the final rise. Each cell is read at its own p, with its cell effect and its item practice.

**I reproduced several report rows exactly with the report seeds.** Scratch scripts are in the session scratchpad (`r19/`).
- Section 1: 5.0 / 5.0 % without item gain; 9.0 / 5.0 % with it.
- Section 1x (300 learners): 3.0 % (secondary 20.7 %) and 6.3 % (secondary 40.3 %).
- Section 1g: 10.7 / 21.9 / 43.5 % (2000 streams, against the report's 4000).

**Rank isolation.** No path lets self-reported, warm or memorised material raise rank directly:
- The fingering foundations (`src/engine/fingering/`) write only shadow state, traces and evidence stores. `TAKE_KIND.fingering` = no history, no staircase, no passes (tendency.ts:38).
- Slip self-reports go only to `addLabel` (the shadow state) and the trace (Drills.tsx:1657–1667).
- A fingering take or a slip mark makes the cell warm (cold.ts). That is conservative.

**Round 17 and round 18 issues** are closed, except where an item below reopens part of round 18 #2 (day picker) and #6 (underspecified).

**`tests/measureSim.test.ts`:** I started the run, but it had not finished when I wrote this, so I can't confirm it is green.

The step-1 rules are close to buildable. **Item 4 is a spec–harness contradiction that hides a target the spec scores. Items 1–3 are measurement errors a builder would ship.**

## Substantive issues

**1. The primary target holds only at the two learner abilities it is scored at. Between them it fails, and that is the W1 repeated-test route (question 3).**
- **Where it was scored:** §9.1 scores stationary honesty at p 0.5 and 0.75 at T2. At those abilities the next tier sits far from the bar at the probe band.
- **What I ran:** a grid of learner abilities, 100 learners per point, seed +7, no item gain. The primary metric came out at:

  | p at T2 | primary |
  |---|---|
  | 0.55 | 5 % |
  | 0.6 | 8 % |
  | 0.65 | 21 % |
  | 0.7 | 5 % |
  | 0.8 | 8 % |
  | 0.85 | 8 % |

- **Confirmed on new seeds** (seed +300, 200 learners): p 0.6 10.5 %, p 0.65 15.5 %, p 0.68 13.0 %.
- **Why p 0.65 fails:** at p 0.65 the next tier is at a fresh-cell probe-band p of about 0.47, so the record's cells sit just under the bar.
- **The guard is the cause:** it is re-tested every session against a high-water rank. W1 at p 0.45 / 0.5 passes at some point within 96 checks in 22 % / 43 % of streams. So for any learner whose next tier sits in roughly 0.42–0.5, "≤ 10 % per learner" is false. The claim "every §9.1 target the harness scores holds" (spec line 19) is true only for the chosen abilities.
- **The errors are small in size:** among the false ranks, the median rested p is 0.48; at p 0.6–0.68 only 1.5–3.5 % of learners rest below 0.45.
- **Fix, pick one:**
  - (a) Restate the target and score it at the worst ability over a grid, with a tolerance, e.g. "rested p < 0.5 for ≤ 10 % at every ability", or "rested p < 0.45 for ≤ 10 %, and < 0.5 for ≤ 20 %". Put the worst-ability numbers to the owner (the owner decided P 0.9 without this curve).
  - (b) Adopt the existing `persist` sequential correction: the guard must also hold without its newest entries. With `persist` 12 at p 0.65 (200 learners): 8.0 %, none below 0.45. Its cost in days per tier and stalls still needs measuring.
- **Not a fix:** Kish-weighted cluster sizes (minor note) lower it only to 14 %.

**2. A day picker who stays under the 20 % gate gains (reopens round 18 #2).**
The harness tests leaving on all bad days (about 50 % skip share, caught by the gate) and on a random 20 %. It does not test the optimal strategy: leaving, or not opening the area, on the worst ~18 % of days. I modelled both in a patched copy (100 learners, seed +5):

| learner | primary at p 0.5 / 0.75 / 0.85 | rank |
|---|---|---|
| honest | 6 / 3 / 11 % | — |
| senseSkip18: plays one item on the worst 18 % of days, then leaves; about 136 unplayed checks, all under the gate | 12 / 10 / 29 % | median unchanged |
| absent18: does not practise the area on those days; nothing is ever "offered" | 13 / 12 / 27 % | p90 T4 against T3 at p 0.75 |

This is legal optional stopping by day, and it doubles or triples the false-rank share.

**Fix:**
- Count unplayed due checks as misses whatever the share, or lower the gate to about 10 %.
- For absent days: state the limitation that cold p is conditional on the days the learner chooses to practise. Add both learners to §9.1's day-picker rows.
- Specify when the gate is evaluated: per entry at the time of the skip, and sticky. In the harness (simulate.ts:546) the current share switches **every** past unplayed miss on or off at once, so 30 honest days erase a backlog of misses.

**3. The cold rule is per cell, so the same exercise in another key warms the check (question 4).**
- **The gap:** §1.4 times coldness from `lastSound` of the cell (exercise × key), and "cold check first" applies per cell. A planner that plays a passed sibling's FSRS review (E in C), then a working cell's counting check (E in F), feeds the guard and V1 a check that is warm in practice. Guitar shapes are movable, so a key change can be the same fingering one fret away.
- **The harness can't see it:** it gives warmth only to the cell itself.
- **Modelled** with warmth applied to the sibling within 1 h (patched copy, 100 learners):

  | | p 0.85, no gain | p 0.5 / 0.75, with item gain |
  |---|---|---|
  | honest learner | 11 % | 7 / 4 % |
  | half transfer | 20 % | — |
  | full transfer | 33 % | 15 / 15 % |

**Fix:**
- A counting cold check, a look and a guard probe need ≥ 1 h since any sounding take of the **exercise**, in any key.
- Or every planner plays all due cold checks of an exercise before any other take of that exercise in the session.
- Add a sibling-warmth test.

**4. The real catalogue scores harmony as a tempo area, against the spec. As a fixed-tempo area it misses the H17 targets (question 2).**
- **The change:** realCatalogue.ts:50 sets `tempo: true` for every area. Commit 38740a3b changed this; before, harmony was fixed-tempo.
- **The spec says otherwise:** harmony and voicing are fixed-tempo (§1.2 table, §1.6, §1.7a "fixed-tempo areas (harmony, voicing, …)"), and RESEARCH-TOP-TIERS says harmony is "never" tempo-gated.
- **The effect:** piano/harmony was the area that failed the fixed-tempo lag in v16. The rebuilt report no longer scores that target.
- **My run, harmony as fixed-tempo** (report set-up, 60 learners):

  | area | slope from its first tier | lag (target ± 0.5) | plateaued learners: offered p (target ≥ 0.35); hopeless days (target ≤ 35 %) |
  |---|---|---|---|
  | piano/harmony | 0.79 | **0.68** | 0.29 / 0.35; **65 / 39 %** |
  | guitar/harmony | 0.73 | **0.60** | 0.22 / 0.33; **86 / 43 %** |

  For guitar/harmony from T0 the slope is 0.39.

**Fix:**
- Score each real area under its spec classification, with harmony as fixed-tempo.
- Or amend the spec to say harmony is a tempo area, and say what the probe band is for its rungs.
- Then report the numbers honestly. The "every target holds" claim in §9.1 and §17.4 depends on this.

**5. A merge downgrade conflicts with H15.**
- **The conflict:** §1.4 (line 137) removes a downgraded check from the record ("it was never a cold take"). But by §1.6's own definition, a cell sounded (on another device) before its due cold check is a warm-first skip, which is always a miss (H15).
- **Why it matters:** as written, sync timing becomes optional stopping. A learner can play the check offline on device B, and sync device A's earlier warm take only when the check went badly.

**Fix:** a check downgraded at merge enters the record and the V1 share as a warm-first skip (a miss). H16's 24 h rank re-derivation stays as decided.

## Underspecified for a step-1 builder
- **"Offered" for unplayed due checks:** is it the day's planned session list, the items shown, or the areas opened? Without a definition, issue 2's absent case and the skip share can't be built consistently.
- **The skip-share gate:** per entry at skip time, or re-evaluated over all history (issue 2)?
- **Looks at a tier with no fresh cell left:** the harness counts looks logged **before** the tier ran out of fresh cells (simulate.ts:551, retroactive). State whether that is intended.
- **H16 with two rises inside 24 h:** "the rank held before that rise" is ambiguous. Use the rank before the earliest rise in the window.
- **The §1.7a opening rule:** "the content edge of the instrument's other areas" needs an aggregator (max? median?). The rule opens an area at a gap of 1 tier, but scoring starts at a gap of 0. At a gap of 1 the slope still passes (0.76–0.82) but the lag is about 1 tier. Align the two.

## Minor notes
- **W1's cluster sizes** divide the weighted count by the count of all distinct days and cells, including clusters with almost no weight. The floor then hides m_d < 1. The consistent weighted form is Kish's: m = Σ W_cluster² / Σ w. I measured it at the same days per tier (26 / 50 against 26 / 49), no keyless stall, and slightly lower repeated-test inflation (ever passed at p 0.5: 38 % against 43 %). Optional.
- **The 9.0 % → 3.0 % framing:** the two samples differ by about 2 SE. Report the pooled figure (400 learners: 4.5 % at p 0.5) instead of calling 9.0 % "a high draw".
- **Stale comments:** simulate.ts:20 ("< 0.3 over 14 days") and the H10Opts doc at simulate.ts:182–185 ("holds until that tier shows readiness") don't match the code (0.25, 21 days, recoverP 0.5).
- **What rank claims:** the primary metric credits cell luck (rested 9 % against cell-averaged 20 % at p 0.5 with gain), which is consistent with H18. The UI must not phrase rank as mastery of the exercise in every key, only in the keys it rests on.
- **Real catalogue keys:** every real rung gets 12 keys. Exercises with fewer keys in the real ladders are not represented. The 1- and 2-key synthetic catalogues cover this.
