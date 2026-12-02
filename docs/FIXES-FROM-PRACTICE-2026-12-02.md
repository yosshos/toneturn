# Fixes from the owner's practice on 0.154.0 (2026-12-01 evening)

These come from the owner's spoken notes during practice.

- **Work starts:** the next work session, when the owner gives the go. These fixes come FIRST, before merging the waiting branches (`pm-e0`, `social-s1`, `levtest`, `badges`) and before load speed phase 2 and the UI audit.
- **Investigation:** three read-only investigations were started and then stopped to save tokens. Redo them at the start, reading data and code; their prompts are in the session transcript. Use the owner's synced data, never printing ids.
- **Method:** owner rule, an app-wide principle and not a patch: root-cause each item, fix it, add a guard test, and check in the browser.

## Piece coach (classical library)
1. **Tempo ladder is a fixed grid.** The tempo seemed to rise only after ~4 reps, by ~3 bpm, whatever the accuracy.
   - Wanted: accuracy-adaptive steps. Rise on every clean take, bigger steps after high-accuracy takes, hold or step back after weak ones, and no fixed rep count (owner rule "never the same take twice at one tempo; rise every clean take").
   - Keep the chunk logic: 4 bars, the next 4 bars, the join, then all together. The owner likes it.
   - Show the data: reconstruct his takes (accuracy and tempo) from what is stored. The piece state may be device-local, so say so.
2. **Feedback lines are unclear** (e.g. "melody above, 0 measures of 4"). Wanted: one clear line naming what he played vs what was intended (diagnostic-feedback rule), with "Why?" only on wrong.
3. **Toni is silent in the piece coach.** Wanted: Toni gives the brief, the stage changes and short encouragement, consistent with the key session.
4. **No auto-scroll to the start.** When the coach restarts a chunk or the piece, the score must scroll to the start position, and must follow the playhead during the take.

## Daily workout
5. **Teacher homework block (F major).**
   - It opened by default; after finishing it there was no continuation to the rest of the workout.
   - Pressing the daily workout again reopened the same assignment from the start at the starting tempo, as if the submission wasn't seen. Only on the 3rd press did the updated plan show.
   - Fix the continuation and the submission refresh.
6. **Homework display on Home.** Finished assignments ("done") take a large part of the Home screen and would pile up for a student who gets homework continuously.
   - Wanted: only open assignments on Home; finished ones collapse (e.g. a "Done (n)" drop-down or a "Submitted" list).
   - Research how homework and learning apps handle this (Google Classroom "To do / Done", Duolingo, Tonara, Practice Space, Khan Academy) and design it in the Paper style.
7. **The time allocator and the progression decision are not synced.** On the held-notes drill: twice "block ended, we'll come back to it", then the same exercise again. Once, after a success, it said "now let's raise the tempo" and immediately switched to another exercise.
   - Wanted: one decision owner. A block ends only at a natural point, never right after announcing a tempo raise, and an exercise isn't re-served right after "we'll come back".
8. **The tritone-sub ii–V–I in C (bossa feel) appeared again,** unrelated to anything he worked on.
   - The offer gate (PM §15) should block it everywhere. Find the exact selector or path that bypasses it (a style/groove/comping/time block, a taste waiver, E4 due-closed review, placement evidence, an unregistered selector).
   - Fix it at the principle level, and extend tests/offerGateEverywhere.test.ts so it would have caught this.
9. **Toni is inconsistent,** mostly at session start: an exercise often starts with no speech.
   - Find the trigger and gating (audio unlock, first block, TalkToggle/useNarration) and make the brief always spoken at every task-kind change.

## Drills
10. **Thirds are not uniform. Owner correction 2026-12-02: the mistake was likely his own; the exercise was probably consistent with the other thirds drills.** Low priority: only a quick audit to confirm every thirds generator ends the same way, and add a guard test if one is missing.
    - Until now the top note of scales in thirds was the ROOT in the top octave; in A♭ (key session / daily workout) the top was the THIRD.
    - Audit every thirds generator (k-sharm, g-harm, scales-in-thirds, keyCoach stages, key session thirds rung) and make one canonical rule everywhere, with a guard test.
11. **Scale over a left-hand ostinato.**
    - The LH pattern changed (root–5–root → root–5–10 → back to root–5–root) without any brief or cue, and he was graded wrong for keeping the previous pattern. Toni said nothing.
    - Fix: brief plus a visual cue on every pattern change; never change the pattern mid-run silently; grade against the pattern shown.
12. **Held-notes drill doesn't fit the screen** ("hold 1 and 3, fingers 2, 4, 5 move"). There is a horizontal scroll that doesn't auto-follow, so part of each line was hidden.
    - Likely from the 0.154.0 wide-staff layout (src/engine/staffLayout.ts, DrillTake.tsx).
    - Audit all drill families at phone and desktop sizes; fit bars to width (an exercise fits one screen); if a line must scroll, follow the playhead. Add a guard test.

13. **Octave-off detection (owner, 2026-12-02 morning).** On A♭ he once played an octave below what was written (or similar) and got no "play it an octave higher" message.
    - We agreed earlier that this feedback exists: diagnostic feedback that names what the learner actually did vs what was intended, including an octave shift or another way of playing that would pass as a different exercise.
    - Verify it is implemented (search the diagnose engine: src/engine/diagnose/, the octave/transpose checks, the diagnostic-feedback spec), find why it didn't fire on that take (which drill, which input path, mic or MIDI), and make it work across all drills.
    - Add a guard test: a take played exactly an octave lower or higher gets the octave line, not just "wrong".

## Second practice, 2026-12-02 midday (owner notes; check his data first, he wants a data-based verdict)
14. **Started piece missing from the top of the library.** The piece he practised yesterday shows as just another row, not at the top as "in progress" with progress (bars learned, % of the piece, current stage). Add a "Continue" section first, with a progress bar per started piece.
15. **Piece coach is too strict and grinds.**
    - He kept repeating the same bars after clearly playing them well several times. It flagged e.g. "19 ms behind", then after he fixed that it asked for 3 more passes of the same bars. Fatigue then caused new mistakes.
    - Wanted:
      - take fatigue into account;
      - raise the tempo sooner and tolerate small errors (timing tolerance in ms relative to tempo and stage);
      - vary the work: add a bar, move to another chunk for a while, return later (interleaving).
    - Research first, and answer with sources:
      - how many repetitions per chunk vs moving on;
      - which error size matters at which stage (notes first, then timing, then the music layer);
      - mastery criteria used by good teachers and studies (Duke 2009, deliberate practice, interleaved vs blocked practice, fatigue);
      - competitors' rules.
    - Then redesign the ladder gates together with item 1. Pull his takes from the data to show where it was too strict.
16. **Ear singing is graded on intonation.** Singing a major triad from a given E♭, he sang the right notes but was failed for being slightly sharp or flat.
    - Owner view: in the Ear course the goal is hearing the right notes; slight intonation should not fail (it was never a semitone off).
    - My view (agree): in Ear, grade the nearest semitone (the right pitch class, stable), and show intonation as information, not failure. Strict intonation belongs to the Voice course. Check the actual cents in his data and the threshold the Ear sung items use (memory: sung items pass at 60 cents, lenient below 1300).
17. **Ear lessons repeated themselves** in the daily workout. Check which and why (DA coverage, no-repeat rule).
18. **Two voices in one hand (upper voice held in half notes).**
    - After the untimed demo and his take, it re-read the whole brief and replayed the demo needlessly (brief only on a task-kind change; the owner rule says repeats flow).
    - At 50 BPM it failed him repeatedly with "time wavered". He asks whether the check was too strict: answer from his data (onset deviations per take vs the threshold). Note that at slow tempos a fixed relative tolerance may be too tight; judge fairly.

## Also remember (from earlier)
- **Decide:** the rank-up moment and its +100 XP go away with the old ranks (the `badges` branch); level-ups in the new model also pay 100 XP.
- **Owner items:** Supabase Pro, SMTP provider, Anthropic spend cap, legal draft details, YouTube links (artifact https://claude.ai/artifact/LWFpS6UeufjuMu2UKHvZWN), real-player recordings.
