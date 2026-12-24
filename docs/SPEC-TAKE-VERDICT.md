# SPEC-TAKE-VERDICT v1.2: one rule for what a take is worth

Doc status: canonical — how errors are counted, when a take is clean and how clean it was, one rule for every module (2026-12-23)

Owner decisions of 2026-12-23. It replaces the note limits of every module (analyze.ts VERDICT_PROFILES) and the flat step of pieces. Facts: docs/research/CHECK-AGAINST-CODE-2026-12-23.md section 4.

**The principle (owner):** a take is judged the same way everywhere. No rule belongs to one exercise or one module. An exception exists only with a written reason, in the table of section 5, and nowhere else.

## 1. Counting errors
Every take with written notes, in every module:

| What happened | Errors |
|---|---|
| Another key instead of the written note | 1, never 2 |
| A written note left out | 1 |
| A key added | 1 |
| The right note at the wrong moment | 1 |
| A wrong key corrected at once | 1 in all |
| A very soft brush of a neighbour key beside a right note | 0, a remark only |
| A whole chord at the wrong moment | 1, not one per note (below) |
| Starting again in free time | 1, whatever its length (below) |

- **Pairing.** Right notes are matched first. Then each written note still open takes the nearest free played key of its own hand's side, inside its time window (half the gap to its neighbours): that pair is one replaced note. What is left over is left out or added.
- **Chords** are counted note by note: one wrong key in a chord is one error, not a lost chord.
- **A whole chord at the wrong moment** is one error (owner 2026-12-23), only when every note of it is right and they moved together: their onsets within CLUSTER_MS (80 ms, the voicing engine's own window for one struck chord, voicing/timeline.ts). A chord tone that is wrong or missing, or a chord whose notes did not move together, counts each note. The error carries the other notes in `with`.
- **Starting again** (free time: the player goes back, repeats notes already played, then carries on) is one error, whatever its length (owner 2026-12-23). It is recognised only by a repeated run of the written notes: at least RESTART_MIN (3) keys in a row, nothing else struck between them, each the next written note of one hand's line. Fewer, or keys that do not follow the written notes, are extra keys and count each. Kind `restart`, words "started again".
- **Accuracy** = 1 - errors / written notes.

## 2. Passing a take
- **Clean:** accuracy of 95 % or more, and every other measure of the exercise inside its limit. **Almost:** 90 % or more, others within 1.5 times their limit. Otherwise not yet.
- 95 % allows 0 errors under 20 notes, 1 from 20, 2 from 40, 3 from 60, 11 in 232.
- **One error in an exercise of fewer than 20 written notes is always "almost"** (owner 2026-12-23): never "not" and never clean, in every module (timed, free time, by ear). Two errors follow the percentage. Other faults (a stop, a measure past 1.5 times its limit) still count as they do: they can make it "not". Reading at sight keeps its own bar (§5). Done in verdict/bar.ts: the graders hand over their count (`errors`), the bar lifts the share to the almost line.
- **The key notes** (owner 2026-12-23, SPEC-FOCUS-NOTES): the notes the exercise exists for are clean at the same 95 % of their own. A miss there keeps the take from clean, never from "almost".
- No other lock: nothing else in the grader may fail a take because of a note error the 95 % allows.
- The line names each error by its kind and place ("C instead of D, bar 3"), and how many are allowed.

### 2.1 Room in time at Levels 0 to 3 (owner 2026-12-24)

By the exercise's level, never the player's, and only where it loosens. A take is graded on the limits of every level first; only when it is not clean there is it graded with the room, and the better verdict stands. From Level 4 nothing changes. Wrong and missing notes get no room.

| Level | Spread of the notes | Evenness | Hands together | Notes of one chord |
|---|---|---|---|---|
| 0-1 | 12 % of the gap | 15 % | 60 ms | 60 ms |
| 2-3 | 9 % of the gap | 11 % | 45 ms | 45 ms |

The gap is the one between two notes, or between two beats where the notes are further apart than the clicks. The table is `verdict/levelLimits.ts`. Pieces, the voice, drums and a bass line keep their own limits.

## 3. How clean: the size of the next step
Passing is yes or no; the step up follows the quality q, 0.15 to 1, from one function (step.ts takeQuality), in every module that climbs a tempo, pieces included.

1. **The notes come first.** q of the notes falls evenly from 1 at 100 % to 0.15 at 95 %. It is also a ceiling: the other measures never lift a take above it. 100 % right and 95 % right both pass; the second climbs by the smallest step.
2. **Then the playing:** the spread in time, the hands together, the evenness of the fingers, the note lengths against what is asked, and the evenness of touch.
3. **Touch:** each note's loudness against the smooth line of its neighbours in its hand and voice. An arc, a crescendo, a melody over its accompaniment, an accent that is marked or returns at the same place are intention. A single note that drops out or sticks out is not. It changes the step only, never the verdict; MIDI only.
4. The worst measure leads (WORST_W); the step itself also depends on the starting speed, as decided.

A measure an exercise can not take (microphone, no written articulation) is left out, never guessed.

## 3b. What the staff shows
A written note holding a `replaced` error is a wrong note on the staff in every take, timed or free (owner 2026-12-23): the written head marked "Wrong note", the key played drawn as its ghost, never "Not played" and never a second head as an extra note. The marks and the legend are read from the take's own errors (perNote[].err / errors.list), so the strip, the staff and the legend say the same. "Not played" is only a note nothing stood in for.

## 4. What an exercise supplies
Data only: its notes, which measures it asks for, their limits by speed band, its unit. Never its own pass share, its own way of counting or its own verdict code.

## 5. The only exceptions
| Exception | Rule | Reason |
|---|---|---|
| Reading at sight | clean from 85 % | the notes are seen for the first time and going on matters more; owner |
| Exercises whose unit is a decision (harmonize a melody, own chords) | the same 95 %, of the decisions | nobody wrote the notes; with 4 to 8 decisions that means all of them |
| Improvisation and free comping | the share of the rule that was kept | no written notes to divide by |
| Barry Harris lines, by-ear phrases, voice leading | none: they move to 95 % | their own shares had no recorded reason |

Not in this round, same engine later: voice, drums, guitar, bass, games, My song.

## 6. Done means
1. One table of faults x every module x lengths 12, 20, 57, 114 and 232, one chord case, one long piece: the same take gets the same verdict everywhere.
2. A guard test: no pass share, error count or verdict outside this engine, and no exception missing from section 5.
3. Quality: for one take, 100 / 98 / 95 % of the notes give three different steps, and even against uneven give two, in drills, licks, key session, daily workout and pieces.
4. No pass, level or learned piece is lost. Pieces become stricter in one point (added keys count); what is learned stays learned.
5. Played in real time: a scale, a chord exercise, a piece and a by-ear item, each with one replaced, one left out and one added note.
