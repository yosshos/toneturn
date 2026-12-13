# The owner's G♭ key session, 2026-12-13: what it shows

Drills · By key, G♭ major. Session 16:31–16:42 local (07:31–07:42 UTC), 18 drill takes, all MIDI (laptop → ES920; app
audio over Bluetooth into the ES920). Live version 0.203.0, which has no per-hand awareness.
Data: `toneturn_take_details` (server copy, read-only). Voided takes are not uploaded, so they are not in it.
Device calibration is stored on the device only and is never synced (device-settings rule), so it is inferred here
from the takes.

## תקציר

- יד שמאל קיבלה מעט מדי: 6 טייקים ליד ימין לבד, 2 ליד שמאל לבד ו־10 בשתי ידיים. שלב המהירות B-6 ("שתי אוקטבות,
  כל יד") טיפס ביד ימין עד סוף האימון (♩84, 96, 100, 100) ולא חזר ליד שמאל.
- תוקן: שלב שמחולק לפי ידיים מתחיל ביד שחייבים לה (זו שניגנה פחות). אחרי מעבר או גבול ממשיכים באותו ביקור ביד
  השנייה, היד שעוברים אליה מתחילה מהקצב שלה, והשורה אומרת "יד שמאל".
- התזמון: בכל טייק הממוצע היה 100–140 ms לפני הקליק, בפיזור נמוך (9–21 ms) ובלי מגמה. ההיסט הזה קבוע כבר מהתו הראשון,
  וזו חתימה של השהיית צליל ולא של מהירות יתר.
- מאז 12 בדצמבר הכיול השמור גדול בכ־130 ms מדי. ב־5–10 בדצמבר הטייקים היו מאוחרים בכ־150 ms (Bluetooth בלי כיול),
  ב־11 בדצמבר בערך 0, וב־12–13 בדצמבר בערך ‎−127 ms, גם בתרגילים וגם ביצירות.
- תוקן: היסט קבוע מוסר לפני הציון ולא מבטל טייק. מופיעה שורה אחת: "התזמון יציב אבל 140 ms לפני הקליק — כנראה השהיית
  צליל; מתאים". אחרי שני טייקים נקיים עם אותו היסט, הכיול של המכשיר מתעדכן פעם אחת. מהירות יתר אמיתית (מגמה) עדיין
  נקראת בשמה.

## 1. Hands

| Hand | Takes | Items |
|---|---|---|
| RL | 10 | scale contrary 1 oct ×1, contrary 2 oct ×4, parallel 2 oct ×4; harmonised thirds hands together ×1 |
| R | 6 | `k-sharm:hl-3b` R ×5 (♩72, then the B-6 climb at ♩84, 96, 100, 100); `hl-3t` R 1 oct ×1 |
| L | 2 | `hl-3b` L ×1 (♩76), `hl-3t` L 1 oct ×1 (♩84) |

The ladder's B-6 stage ("two octaves, each hand") had specs R then L, and the coach climbed spec 0 until it reached
the target or hit the limit. A session that ends during the climb never reaches the left hand. Every return started
on the right hand again. This is the stall the owner felt: the right hand climbed while the left hand waited.

## 2. Timing offset

- Every stored take had a mean onset of −100 to −140 ms (mostly −122 to −140) and an SD of 9–21 ms. The per-note residuals
  show no trend from the first quarter to the last. The piece takes in the same hour (Behr, Minuet) had the same offset
  (−128 to −139) and were clean.
- Daily mean of MIDI takes: Dec 5–10 about +113 to +184 ms (late: Bluetooth before calibration); Dec 11 about −6;
  Dec 12–13 about −127. The route calibration made on Dec 11–12 subtracts about 130 ms more than the link now
  delays. The Bluetooth delay changes between connections, so a one-off calibration drifts.
- No stored take has a "click" line. The "Ahead of the click 140 ms" voids the owner saw were not uploaded. On the
  stored takes that were not clean, the visible marks and the spot line said that every note came early (about 1x0 ms),
  which came from the same constant offset.
- Non-clean takes, other than the offset: one far note (62 ms, 371 ms, 43 ms), one missing note, and SD 21 ms at ♩100
  (B-6 R). These are real, and the fix keeps them.

## 3. The two fixes (on this branch)

1. **Hands** (`keyCoach.ts`: `handSplitSpeed`, `handFirst`, `splitNext`): a hand-split speed stage enters and resumes on the
   owed hand (fewer takes on its item; on a tie, the ladder's order while the stage is new, then the left). After a pass
   or a limit, the other hand follows in the same visit. A switched hand starts from its own tempo, not the other hand's.
   The line names the hand. Simulated rounds at Levels 1–5: left-hand measuring takes ≥ right-hand ones. Before the
   fix it was, e.g., 10 vs 63.
2. **Steady offset** (`latency.ts` `steadyOffset` / `adaptStep`, `analyze.ts` wrapper, `latencyGate.ts`
   `adaptRouteCalibration`, `OutputLagLine.tsx` `steadyLine`). A take whose offset is constant (median ≥ 40 ms, SD ≤ 30,
   present from the start, no trend, under half a beat) is graded again with the offset removed. The pass rule is
   unchanged, and the take is not voided. One line says so. After two takes in a row with the same offset (±25 ms, SD ≤ 25,
   no wrong, missing or hesitating notes), the route latency for the connected device moves by that amount, once,
   capped at 250 ms. The adjustment is shown once. It is one engine for drills, licks, guitar and the piece coach
   (all of them grade through `analyzeTake` and take their timing through `DrillTake`).

## 4. Per-hand chain (redesign-v2), end to end

| Link | Status |
|---|---|
| 1. Each take records its hand (R / L / RL) | already worked (`ItemState.hands`, pass `hand`; tested end to end now) |
| 2. Readiness needs both hands where the level asks each hand | already worked (`keyNeedsHands` / `keyHandsLeft`) |
| 3. keyGaps names the missing hand | already worked ("Left-hand scales", target `hand: 'L'`) |
| 4. The round owes the missing hand and serves it | **broken, fixed**: the hand-split speed stage never served L in a short session |
| 5. The coach line names the hand | partly: switching said "Left hand." Fixed: entering or resuming a split stage names the hand |
| 6. The level bar shows the half cell for one hand left | already worked (cell `mark: 'left', hand`) |

The end-to-end test `tests/keySessionHands.test.ts` ("per-hand chain") simulates four key sessions in C at Levels 1–3
with the real ladder, coach, applyTake and courseView. It checks that every record carries its hand and that the round
served separate left-hand takes. Where a sub-area asks each hand in C, it checks that the round's records cover both
hands. It then checks that the same round without the left hand is not ready, that keyGaps names the left hand, and
that the bar cell is half (`left`, `hand: 'L'`).

## 5. Proposals (not built)

1. **Each-hand sub-areas the key session never serves.** In C at Levels 1–4, arpeggios, reading and vocabulary need each
   hand (`keyNeedsHands` LR), but the key session plays them hands together or not at all. Their cells stay "left LR"
   after six simulated sessions. The key round's due list works by sub-area, not by hand. Proposal: when a sub-area's
   key is left for one hand, the round adds that hand's item for it (the same owed-hand rule, one level down).
2. **B-6 items rarely pass in one round.** The B-6 targets are far above where each hand enters. Even balanced, a
   hand passes only after several sessions. Worth checking against the level speeds (CALIBRATION-PIANO-GRADES).
3. **The piece coach shows no steady-offset line.** `Pieces.tsx` was out of scope (another agent is working on it). The
   calibration still adapts from piece takes, and the line should be added there.
4. **Live marks during a take** still show "early" until the calibration adapts, which takes two takes. Proposal: keep
   the last steady offset per route for the session and shift the live marks by it.
5. **Recalibrate prompt.** When a route's adapted latency moves by 100 ms or more from its calibrated value, offer a
   short re-calibration once. The Bluetooth delay changes between connections.
