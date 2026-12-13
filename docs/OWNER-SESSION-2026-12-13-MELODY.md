# Owner session 2026-12-13: Minuet in G and Melody in F (0.203.0)

The takes were read read-only from toneturn_take_details and toneturn_piece_state. The fixtures carry no personal ids:
- tests/fixtures/minuetSession-2026-12-13-pm.json
- tests/fixtures/kohlerSession-2026-12-13.json

| # | What he saw | Cause | On HEAD 35aff7111? | Fix | Test |
|---|---|---|---|---|---|
| 1 | After bars 9–12 clean at ♩140, a whole run at ♩110 with no reason | F6 warm-up (80 % of last session's clean ♩137 run). Its reason was hidden: the zoomOut line replaced it. | bug | zoomOut carries `warmTo`. The line says "Warm-up after the break: the whole piece at ♩110, then back to ♩137." | pieceReplayMinuetPm1213 #1 |
| 2 | Stepper: + 138 → 144. No ♩140. Can't type. | Stops were metronome marks only. | bug | `ownGrid` adds the target plus fine stops (1 ♩ under ♩100, else 2 ♩) inside the last typical clean step (base tempo + density). Tap the number to type a tempo. | ownTempoStepper, e2e/coachSync1213 |
| 3 | His own clean ♩138 run, then asked ♩138 again | A clean own take was not the span's reached tempo. | bug | `ownAt`: the next ask is one step up from it, capped at the target (♩140). One line acknowledges it. | pieceReplayMinuetPm1213 #3, pieceReplayMelody1213 |
| 4 | End screen said ♩137; he played ♩138 | The goal value was the estimate (barMastery × target). | bug | The value is the tempo played clean over the goal's bars this session. Bars not played keep the estimate. | pieceReplayMinuetPm1213 #4 |
| 5 | "Practise these bars" opened bars 11–12 at ♩84 | The chosen visit was asked from the estimate, which a stale bar pulled down. | bug | Chosen bars are asked one miss-step under their own recorded clean tempo. | pieceReplayMinuetPm1213 #5 |
| 6 | Melody in F: new bars timed without an untimed pass | preStageOf skipped "locked" chunks. A clean join set best, so the untimed stages were skipped forever. | bug | New material goes untimed first. `newFirst` line. | pieceReplayMelody1213 |
| 7 | Announced bars ≠ played bars | newChunk was announced while the next take was elsewhere. | bug | Announced only when the next take is that unit. | pieceReplayMelody1213 sweep |
| + | Own ♩120 run, then ♩138 asked | The marks carried over to the new ask. | fixed on HEAD (anchoredSteps) | regression test | pieceReplayMelody1213 |
| + | Challenge ♩144 (target ♩120) passed: "that's your level now", then "now ♩120" | The challenge line claimed the level above the target. | bug | Above the target the line says it is a bonus and the level is the target; next ask = target. "That's your level now" is never said beside a lower ask. | pieceReplayMelody1213 |
| + | Count-in cut / bar 1 "not played" at session start and after Resume | Stale output timestamp after a silence, and a Bluetooth output waking on the count-in. Inferred: take_details stores no onsets. | bug | `heardAtOf` drops stale timestamps. `wakeOutput` wakes the output before the count-in. Both in the one DrillTake path. | takeStartCountIn |

Not covered: no screenshot of the warm-up line on the take screen. Reaching it needs a played take; the line's text is covered by tests in he and en.
