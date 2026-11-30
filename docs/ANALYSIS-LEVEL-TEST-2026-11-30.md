# How yesterday's specs affect the level test (2026-11-30, HEAD redesign-v2)

This analysis reads the specs and the code only. No code was changed.

## Short answer
- **The search barely changed.** No spec changes the sections, the steps or the rule for each take.
- **What it writes changed almost completely.** That covers the test's output, how its takes are booked and what reads its result, and almost none of it is built yet.
- **Start point.**
  - Instruments and voice start at the bottom of each section: the 2nd step, or the 1st when a section has fewer than 4 steps. They use no prior: `startState` accepts one, but no caller passes it.
  - Ear starts at or below the learner's measured rating, or at 950 the first time.
- **Adaptivity.**
  - Instruments and voice are adaptive within a section. A clean take climbs at least 2 steps, a miss bisects, and "almost" gets one retry. Nothing carries over between sections.
  - Ear is a real multistage adaptive test, deliberately biased low (low + 0.4 × range).
- **Influence.**
  - Today it is large on instruments. It puts "✓ by test" on path steps, sets the coach start and the technique tier, and writes XP and ladder state on every take.
  - Under the new specs it only decides where practice starts: the `placedTier`, the current unit and lag 0.

## Behaviour today (instruments)
- **Code.** The engine is `src/engine/drills/levelTest.ts` (`strandsFor`, `startState`, `nextStep`, `testStart`). The screen is `src/ui/Drills.tsx` `SectionLevelTest`, around lines 3231–3430.
- **Length.** At most 4 takes per section (5 if a section has 10 or more steps), plus 2 short checks. A piano test is about 25–35 takes, roughly 8 minutes.
- **Result.** It overwrites `drillStart` per family, so a re-test can drop a family back to step 1. After that, `levelTested` stops the test from ever being offered again.
- **Rows.** It writes ladders, rating events and XP on every take. The result row is `tech-<ts>`, tagged with the *active* course.
- **Voice.** Voice takes record nothing.

## Gaps that no spec covers
| Id | Gap |
|---|---|
| G1 | How per-family `drillStart` becomes a per-area `placedTier` (Level 0–8). |
| G2 | Ear: the test searches rating steps, but `placedTier` is a content tier, and there is no conversion between them. |
| G3 | PM §5.1's step statuses have no place for "✓ from your playing test". |
| G4 | No re-test policy, even though D18's 30-day window assumes re-tests. |
| G5 | SPEC-LEVEL-TEST rule 5 and SPEC-PLACEMENT §5–6 contradict PM, A-PM-3 and D18. |

## Recommendations (owner decisions pending; see the questions)
1. **Start from what the app knows.** Pass the known level as a prior and start each section one step below it. A first test with no data keeps today's start. This follows the adaptive-test literature:
   - Linacre's adaptive-test algorithm starts about 0.5 logits easier than the estimate (about 62 % success); see rasch.org RMT 6:4.
   - Duolingo's placement test starts easy.
   - Over-placement takes weeks to correct (N1L), while under-placement corrects itself in days.
2. **Instrument `placedTier`.** For each section, take the content tier of the hardest step played clean; an "almost" counts one tier lower. An area's level is the median over its sections, rounded down. Inferred families never raise it. Snap the result to a tier that has content. Nothing proven means Level 0.
3. **Ear `placedTier`.** Use the highest Ear tier whose anchor rating is at or below the area's rating that the test set.
4. **Re-tests.**
   - A lower result lowers only the placed level.
   - Keep the higher `drillStart` per family unless the learner confirms the lower one.
   - Rank and ✓ are never lowered.
   - Offer a re-test when practice runs 2 or more tiers away from the placed level, at most once per 30 days.
5. **Path.** A step proven by the test shows "Placed" (hollow). It is skippable but not closed until practice confirms it.
6. **Takes.**
   - Instrument and voice takes alike write only test-flagged data (A-PM-3 step 1): no ladder fields and no per-take XP.
   - XP is a single 20 XP `test-xp` row (D18).
   - The test row is `test-<course>-<c|a>-<ts>`, with the course taken from the instrument.
7. **Amend the old docs.** SPEC-LEVEL-TEST and SPEC-PLACEMENT must match PM, A-PM-3 and D18.
