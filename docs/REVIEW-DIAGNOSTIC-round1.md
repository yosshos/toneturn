# Review: SPEC-DIAGNOSTIC-FEEDBACK v1, round 1 (2026-11-29)

Independent, spec-only review against the code on `redesign-v2` (0.146.6) and SPEC-HOLISTIC-2 v18.

## Verdict: NOT CLEAN

The direction is right, and the owner's case is diagnosed correctly in the main. Nine substantive issues stop a builder from implementing it without measurement or pedagogical errors. S9 covers the owner's reversed Q1 (crediting the other item): it is unsafe as worded, and a safe rule is given. The other eight:
- the void rule has no per-case scope, so skill errors and "easier subset" takes would be voided;
- the void path misses most of the sinks in `done()`;
- the void cold check has no defined place in the H15 skip classes;
- the gate level contradicts the owner's 10 % decision;
- the piano-mic matcher rests on a false premise;
- the gate cannot fire several catalogued cases;
- the targets cannot be verified by the shadow phase as written;
- B8 reverses an owner decision.

---

## Substantive issues

### S1. No per-case void scope: skill errors and easier-subset takes get voided
§3.1 has a `voids` flag, but only ear concepts are marked `false`. Every performed case therefore voids. Many catalogued cases are the very error the exercise measures, not a misunderstanding:
- **Reading** (`read-octave`, `read-clef`, `read-accidental`). Misreading is the reading skill. Reading takes are cold by design and feed the reading pass test (HOLISTIC-2 §1.6, false-pass target < 10 %). Voiding misreads would inflate reading passes.
- **Voice `sung-interval`.** Singing M3 for m3 is the failure an interval item tests. A learner who cannot hear the difference would never fail.
- **`scale-type` / mode at one or two degrees** (natural for harmonic minor). The raised 7th is the point of the exercise.
- **`line-scale`, `inversion` and `voicing` in harmony drills,** when the drill's goal is that voicing.
- **Easier subsets of the task:**
  - `hands-missing`, when the LH drops out because HT is too hard at this tempo;
  - `direction` (up only);
  - `octaves`, when fewer were played;
  - `tempo-ratio` (half time);
  - `subdivision`, when slower;
  - `bass-role` (roots only).

  These are the normal ways a learner gets through a tempo that is too hard. Voiding them:
  - blocks the key session's `FLOOR_MISSES` / `ALMOSTS_BACK` step-downs (`keyCoach.ts:29,33,824,1012,1104`), so the learner stays stuck at the tempo;
  - lets a struggling learner escape every miss on warm takes. Up only is the worst case: stop at the top after a clean ascent and the take is void.

**Fix:** add a `void` column to the §6.2 / §7 tables. The test for each case: *would a learner who has the skill, but misread the task, produce this, and is the played variant at least as hard as the intended one?*
- Void: motion, apart, kind, key / transposition of a whole drill, section (pieces), string / position / shape (when the brief names it), drum-voice, groove, and `hands-extra`.
- Void `hands-missing` and `octaves` only when the missing material is absent **from the first note to the end of the take**, or when the played variant equals the previous item in the session. A hand that started and dropped out is a miss.
- Advisory only (the line is shown, the take is graded normally): reading, `sung-interval`, `sung-octave`, `scale-type` / mode, `line-scale`, `direction`, `tempo-ratio`, slower `subdivision`, `bass-role` and `beat-offset`.
- Add a guard test, `diag-no-easy-void`: an LH dropout after ≥ 2 LH notes, an up-only stop, a half-time take and a slower subdivision are never void.

### S2. The void path is incomplete in every planner
R1 lists the item pass, FSRS, the staircase, the key-session counters and the rank guard. Today's `Drills.tsx` `done()` (1866–1960) writes many more sinks on every take:
- `recordTakeAnalysis` (the player profile timeline, SPEC-AI long-term error patterns);
- `takeTrace` into `cTraces` (the P1 tendency pool) and `recordFingerEvidence` (the fingering evidence store). A contrary take would be pooled as the parallel item's tendencies and fingering;
- `applyTake` (ladder, FSRS, `cleanBpm`);
- `notePresented`;
- `drillEvents`, which emits a rating event with `correct: false` (`events.ts:237`) into the skill ratings and Elo, which feed the map, path and level;
- `drillXp`, `setBest` / `cBests`, `count.current`;
- the hands-free list-run `hfMiss` ladder (a miss counter, then a 10 % slow-down, then skip);
- `coachNext` → `coachAfter`.

The level test's own `done()` (2931) calls `applyTake` + `drillEvents`, and `levelTest.recordTake` takes only a `Verdict`. The piece coach and the instrument games have no stated path.

The existing drum void (`DrillTake.tsx:1265`) returns **before** `done()`, so nothing is recorded at all, not even the sounding mark R3 needs. "DrillTake already has a void path" is therefore the wrong model to copy.

**Fix:** specify one function, `voidTake(m, played)`, with an explicit table of every sink: **skipped** / **written** / **written with a void flag**.
- **Written:**
  - the sounding marks: `fgDay.sounded`, `cellLastTake` / `lastSound` and `lastSoundEx` when built;
  - the trace with `wv`, excluded from the tendency pool and the fingering evidence;
  - base time XP;
  - session minutes.
- **Skipped:** `applyTake`, the rating event, `notePresented`, best and count, `hfMiss`, and `recordTakeAnalysis`, apart from `wv`.
- **Per planner:**
  - `ksAfter`: a `void` verdict branch that holds `c.step`, `c.spec`, tempo, `almost`, `floor` and `chal`, counts `visitTakes` toward the time budget, and returns the diagnostic line;
  - `coach.ts` (drills), the list run, the workout and the piece coach: hold the item;
  - `levelTest`: see Q5;
  - games: advisory only in v1.
- Also add a `reopen(kind)` call to `useBriefGate`. `needsBrief(prev === next)` is false today, so "the next take reopens the brief" cannot happen without one.
- `diag-void-grading` must assert every row of the table.

### S3. The void cold check has no place in the H15 skip classes
HOLISTIC-2 has two skip kinds:
- **warm-first:** sounded before or without the cold take. It is **always a miss** (H15, §1.6 l.182).
- **unplayed:** a miss only when the 30-day skip share is above the gate at the skip (§1.7 step 6).

A void take sounds the cell without a counting cold take, so by §1.6's literal definition it is a **warm-first skip, always a miss**. That contradicts the owner's "neither pass nor failure". R3's wording ("a skipped check under the skip-share gate") does not pick a class. It is also silent on:
- the pending-pair reset;
- the FSRS state (the card stays due);
- the other due cold takes listed in HOLISTIC-2 l.332: confirmation looks, FSRS review probes, guard probes and pass probes.

**Fix:**
- Add a third class, `how: 'void'`. It counts in the skip-share numerator and denominator. It is a miss in the guard record and the V1 share only when the share, including this skip, is above the gate at that moment (judged once, sticky, as for unplayed checks).
- It resets a pending pair only when it counts as a miss.
- The FSRS card stays due.
- It applies to every due cold take kind in l.332.
- A void take is a counting take of nothing: no `ev.cold` entry.

This is a §1 rule change. By HOLISTIC-2 §9.1 ("a change to a §1 rule changes the harness and its tests in the same commit"), amend HOLISTIC-2 §1.4, §1.6 and §1.7 step 6 and the sim's skip log. Model an honest-confusion learner, for example one void per 15 due checks for the first month, so the cost to honest learners at the gate is measured. The owner's own case (3 voided sessions in a few days) can push an honest learner past 10 % in a low-volume area.

### S4. The gate level contradicts the owner's decision
The owner decided **10 %** on 2026-11-29. The spec still treats it as open (R3, "the builder applies the gate level the owner decides"; Q2). **SPEC-HOLISTIC-2 still says 20 % throughout:**
- H15 (l.43);
- §1.6 (l.182);
- §1.7 step 6 (l.224, "the gate: 20 %");
- the skip log (l.332);
- §9.1 (l.821, 828);
- the §17.4 question.

**Fix:**
- State 10 % as decided in R3 and drop Q2.
- Open a HOLISTIC-2 v19 note: change the gate to 10 %, close the §17.4 question, and rerun the harness at 10 % on the v18 seeds. v18 reported the 10 % gate's cost "to honest early stoppers only"; that number must be restated as current.

### S5. The piano-mic matcher rests on a false premise
§3.2 says `pianoMic.ts` is score-informed and the matcher "re-runs `scoreInformedNotes` per candidate on the frames". In the code:
- `scoreInformedNotes` runs **only for chord drills** (`DrillTake.tsx:1076` `pianoChords`, notes with `chordId`).
- Scales, arpeggios and other technique items on the mic use a **monophonic YIN note stream** (`DrillTake.tsx:1094–1121`). The frames keep `hz` / `rms` only and **no chroma**. HT scales give one dominant pitch per moment, with octave errors.
- `scoreInformedNotes` is also **time-anchored** (`groupsOf(drill, bpm)`, `attackNear` ±160 ms). It cannot do the "order, not time" comparison, and cannot handle free-time (rubato) takes or a candidate of another length.
- `ringCheck` reports an `extra` class and pushes one wrong note (pianoMic.ts:69), so "a wrong variant reads as missing" is also inaccurate.

The §7 mic ✓ marks for contrary, octaves and apart on piano technique are therefore unsupported. Harmony voicing / inversion on the mic should be ✗, not ~: `micUnmeasurable` blocks `vl` / `ct` / `pairVoicing` drills on the mic (`analyze.ts:478`).

**Fix:**
- Phase 1a on the piano mic: run the order-based alignment on the YIN note stream against each candidate's clusters (a played note matches a cluster when it equals any pitch of it, or its pitch class scores 0.7).
- Enable only single-hand items and HT cases with distinct per-moment pitch sets, and only in timed takes.
- Or capture chroma for HT technique items first, which is a separate, measured change.
- Mark HT contrary / apart on the mic as "~ (shadow only)" until the shadow data show the targets.

### S6. One gate cannot fire several catalogued cases
G3 needs D(I) ≥ 0.35. Some cases change too few clusters to reach that:
- **natural vs harmonic minor** differ at one degree: about 2 of 15 clusters per octave pass, D(I) ≈ 0.13;
- **major vs natural minor** differ at three degrees: D ≈ 0.3–0.4;
- `read-accidental` and `line-scale` are similar.

The catalogue promises lines (`scale-type`: "natural minor (G)… harmonic (G♯)") that can never pass the gate, and `diag-hit` (≥ 85 % on every delta) will fail by construction. Under S1 these cases should be advisory anyway.

The gate is also ambiguous about G8: if the −0.05 prior is applied before G2 / G3, the prior itself creates fires.

**Fix:**
- Give G2 / G3 per-case thresholds, scaled by the expected distance D(I, c) between the intended item and the clean candidate. For example, fire when D(c*) ≤ 0.35 · D(I, c*) and D(I) ≥ 0.7 · D(I, c*).
- Drop from `diag-hit` any delta whose D(I, c) < 0.25, or move it to an advisory pitch-class rule.
- G8 priors rank candidates (G5) only; they never move G2 / G3.
- §3.2 lists more than 16 candidates (previous item, 4 motions, 2 hands, 3 octaves, about 4 kinds, variants, 6 type / relative / parallel keys, modes, 2 keys, up only), so give the cap a fixed priority order.

### S7. The targets cannot be verified as written
- **The synthetic model.** `diag-sloppy` uses iid substitutions, drops and jitter. Real sloppy takes are **systematic** and look like siblings:
  - the LH lags or drops out;
  - a consistently wrong accidental;
  - one hand an octave off;
  - stopping at the top;
  - an early 16th-to-triplet slide at tempo.
- **The shadow phase is too small.** Two sessions on two accounts give perhaps 50–150 failed takes. Showing ≤ 0.5 % false fires at 95 % confidence needs about 600 negatives with 0 fires (rule of three). The owner rarely plays a wrong variant on purpose, so the shadow phase gives almost no positives for the 85 % target.
- **No labelling step.** Nothing turns a shadow fire into ground truth.

**Fix:**
- Add systematic error generators to `diag-sloppy`, one per sibling-like slip above.
- Add a **scripted calibration set**: the owner deliberately plays each P1 variant (≥ 10 takes per case, MIDI and mic).
- Add a one-tap label on each shadow fire and near-miss for the calibration accounts, reusing the `fgAsk` pattern.
- Run shadow until ≥ 600 labelled failed MIDI takes with ≤ 0 false voids, or state the target as an upper confidence bound.
- Give real-take targets as "the false-void bound at 95 %" and "detection on the scripted set".

### S8. B8 reverses an owner decision and adds an auto-start
B8's compact card with an "auto count-in in 3 s" breaks two owner decisions:
- **the brief-before-task rule (2026-11-24):** "never auto-start a new kind of task after a reading pause";
- **its 2026-11-27 amendment (spiral D5):** "return visits in a rotation get no brief page; the coach line names the exercise".

The count-in waits for Ready (or a MIDI note).

**Fix:**
- Ask the owner. Recommended answer: a return gets no page; the coach line names the changed axis (B3, generalised), and the compact `BriefLine` shows the glyph.
- If a card is wanted, it waits for Ready or a note as today.
- B6 must use the spec's `perBeat`, not the key session's run-time `ksPlay.per`. Otherwise every subdivision switch during a climb reopens the brief.

---

## Root-cause check (§1)

| # | Verdict |
|---|---|
| F1 | **Confirmed** (`stages.ts:301–302`). This is the main cause: the brief **did** open at A-6, because `taskKindOf` contains the stage code, but its text says nothing about motion. |
| F2 | Confirmed (`keyCoach.ts:663–674`, no `parallel` in `PHRASES`), but **not on the owner's path**. `itemSwitch` runs only between specs of one stage and on limit rotations. A-5 → A-6 is a stage change, announced by `enterAnnounce` with the stage's static `say: ['speed']`. B4's conditional `['speed', 'parallel']` therefore needs code in `enterAnnounce` / `nextStage`, since `say` is static data. Name that place. |
| F3 | Confirmed (`generate.ts:689`, arpeggio `:807`). |
| F4 | Correct as stated (within one stage or level). It does not apply between stages. |
| F5 | Confirmed. |
| F6 | Confirmed. |
| F7 | **Wrong for the closing visit.** Its level id carries `~closing` (`stages.ts:409`), so it is a new kind, and the brief opens, again with A-6's text. F7 holds for revisits of the same stage (`nextVisit`) and for list runs. |

**B1 as a static rule is not testable for session neighbours,** because session order is dynamic. **Fix:** implement B1 as a runtime `axisDiff(prevPlayedSpec, nextSpec)` used by `itemSwitch` (renamed), the stage entry line and the brief's "how" line. Unit-test the function, and keep `brief-explicit` for static stages and levels.

## Measurement integrity (beyond S3 / S4)
- **Rank guard:** the guard reads only counting cold checks, so warm voids cannot affect rank. With S3 fixed, a voided check is capped by the 10 % gate. That is sound.
- **Current form:** it does not read skips (HOLISTIC-2 l.332). A void look therefore vanishes, like an unplayed look today, but costs the learner nothing. This is acceptable because current form is not rank. State it.
- **Repeated voids:** cap them per item per **local day**, not per session (Q3), so restarting a session does not reset the counter.
- **Level test:** a void plus a re-take gives a warm second look. This is minor, because placement sets entry only and N1 corrects it, but cap it (Q5).

## Minor notes
1. Copy, the tied "apart" line: "The hands aren't an octave apart here. This one is parallel." reads as an instruction that the hands must *not* be an octave apart. Use "Your hands weren't an octave apart. This one is in octaves." / "הידיים לא היו באוקטבה. כאן — באוקטבות."
2. Two en lines break the ≤ 12-word rule that `diag-lines` enforces:
   - "You played the hands an octave apart. This one is a 3rd apart." (13 words);
   - "You played the full chord. This one is a shell: 1, 3, 7." (13 words).

   `read-clef` has only one part.
3. Hebrew `key` / `mode` lines: "ניגנתם ב־⁨G⁩ מז׳ור" reads more naturally than "ניגנתם ⁨G⁩ מז׳ור".
4. 7th swap: "listen to the top note" is wrong for inverted chords. Use "listen to the 7th".
5. R6 says `wv.played`; Q1 and the schema say `wv.to`. Pick one.
6. `TakeTrace` is null for drums and sung takes (`Drills.tsx:1887`). Say where `wv` goes for voice and drums: the `drumTrace` v4, and a voice log.
7. `perform:<family>` collides with the existing `perform:<tab>` namespace (`content/units.ts:3`). Use `play:<family>`.
8. The `SEQUENCE_KINDS` reference is `src/engine/coach.ts:320` (the lesson coach), not `drills/coach.ts`.
9. "Show me" A/B on the mic has no reliable reconstruction of the take. Use the intended version only on the mic.
10. Guitar `position` on MIDI without per-string channels (`g.strings` false) is "~", not ✓.
11. `swingRatio` exists in `bassAnalyze.ts:228`, but the 1.4 / 1.15 thresholds are not in the code. Mark them ⚙.
12. The "previous item, any delta" candidate can differ on two axes, which conflicts with D1's one-axis line. Add a line for it: "You played the previous exercise (contrary motion)."
13. A void retake at the same tempo must be exempt from the key-session rule that the same take is never played twice at one tempo (0.139.0), or that rule's harness check will flag it.
14. B5 makes titles longer. Check node names and the 320 px title clamp (0.146.6).

## S9. Q1 as the owner decided it: crediting the other item

**The owner's decision (2026-11-29):** a take the matcher confidently identifies as another variant is recorded for that other item (the sibling), as a normal take under the sibling's own rules: cold or warm, passes, staircase. The intended item's take stays void.

**As worded, it is not measurement-safe.** Three reasons:

1. **Selection on success.** The gate (G2: D(c*) ≤ 0.20, G4 coverage) identifies a sibling take only when it is near-clean. A poor attempt at the sibling is never recognised; it is graded as a miss of the intended item. Every take that reaches the sibling has therefore been filtered toward success. Under "normal rules", those takes would enter:
   - the sibling's counting cold checks and V1 clean share;
   - the tier-guard record;
   - FSRS and the staircase.

   In each of these, misses matter, so the records are biased upward. HOLISTIC-2 calls this optional stopping (§1.6 l.182, l.332, the merge rules l.141), and it is what the v15–v18 guard work closed. This cannot be fixed inside the matcher: bad sibling attempts cannot be identified.
2. **A self-chosen day.** A sibling check the planner did not offer is one the learner chose to play. A learner who feels good plays the sibling "by mistake" during the intended item's slot. On bad days, they do not. Day-picking is what the skip gate exists to stop.
3. **Collision with the sibling's own due check.** If the plan offered the sibling's cold check today, the credited take sounds the sibling's cell first. Under §1.6, the later due check then becomes a **warm-first skip**, which is always a miss (H15). An honest confusion is punished twice. If instead the credited take itself counts as the check, point 1 applies.

**Farming an easier sibling.** Playing RH alone or one octave during a hard HT rung would put clean takes on an item that is usually already passed. That earns:
- no rank (that tier is passed);
- XP and Momentum, unless they are capped;
- warm-half passes on easy cells the planner did not schedule.

Under S1, easier subsets void only when the missing material is absent from the first note, which narrows this but does not remove it.

**The rule the spec should state (R6, replacing "no credit"):**

> **R6. Credit to the identified item.** When a take is void under R1 and its case is a voiding case (S1), the take is re-graded with `analyzeTake(siblingDrill, playedBpm, played)`, the real grader at the bpm actually played (not the matcher distance), and recorded for the sibling as a **side take**:
> - (a) **It counts:**
>   - toward the sibling's warm half of the item pass, if the grader's verdict is clean at ≥ 95 % of the sibling's target;
>   - toward the sibling's `cleanBpm` and the display of its best;
>   - toward its sounding marks (`lastSound`, `lastSoundEx`, `fgDay.sounded`).
> - (b) **It never counts as cold.** It is never a counting cold check, a confirmation look, an FSRS review, a guard-record entry, a pass probe or a staircase step, whatever its timing. It writes `ev.cold = false` and `side: true`. It does not move the sibling's FSRS card or ladder misses.
> - (c) **If the sibling had a due cold check offered today** that this take sounds first, that check is logged `how: 'void'`. It is gated by the 10 % skip share, like the intended item's void check (S3), and is not a warm-first skip.
> - (d) **XP:** the base time XP of the session only. No clean, stretch or Momentum bonus for either item.
> - (e) **Never credited:**
>   - in the level test, a checkpoint or capstone, a probe, a challenge, a guard or pass probe, or the closing review;
>   - to an item that has no `ItemState` / cell yet (that would open a cell outside the planner's new-cell rules: log only);
>   - for an advisory (non-voiding) case;
>   - on the mic, beyond the mic-detectable cases; such takes keep the `nc` rule and are never pooled.
> - (f) **No planner state of the sibling moves.** The key session's or coach's state for the sibling (stage, `ALMOSTS_BACK`, `FLOOR_MISSES`, `chal`) stays where it was. The trace records `wv.to` plus the sibling's verdict.
> - (g) **The harness** gets a sibling-credit learner (plays an easier or harder sibling on good days). The primary honesty target and the day-picker rows must still hold with credit on.

**What this keeps.** It keeps what the owner wants: the learner's real playing of the other item is not thrown away, and it shows in that item's progress and best. It does so without letting a self-selected, gate-filtered take into cold evidence, rank or the staircase. If the owner insists on full "normal take" status, (b) is the part that must stay. It cannot be relaxed without reopening optional stopping in the guard.

**Guard tests to add:**
- `diag-credit-side`: a credited take sets the sibling's sounding marks and warm half, and nothing cold;
- `diag-credit-due`: a sibling's due check sounded by a credited take is logged `void` and is not a warm-first skip;
- `diag-credit-never`: no credit in the level test, probes or challenges, to a cell-less item, or on advisory cases;
- `diag-credit-xp`: base XP only.

## Owner questions: as decided, with notes
The owner accepted Q2–Q9 as the spec recommends, and reversed Q1 (S9). Notes for the builder:
1. **Q1, credit:** state R6 as in S9. The owner's wording needs the side-take restriction (b) to be measurement-safe.
2. **Q2, gate at 10 %:** decided. HOLISTIC-2 must be updated and its harness rerun at 10 % (S4), with the `void` skip class (S3).
3. **Q3, cap of 3 voids per session, then Listen first, then the 4th take graded:** count it per item per **local day**, not per session. Otherwise a session restart resets the cap.
4. **Q4, A/B Show me:** on the mic, use the intended version only (minor note 9).
5. **Q5, the level test (2 s line, one re-take of a void step):** implement it as the existing "almost" retry in `levelTest.recordTake`. The void take writes nothing (no `applyTake`, no rating event, no credit, per S9 (e)). A second void of the step is graded as a miss.
6. **Q6, voice octave advisory:** `sung-interval` must be advisory too (S1).
7. **Q7, shadow for 2 sessions:** treat 2 sessions as the minimum. Going live also needs the labelled counts and the scripted set (S7), or the targets stay unverified.
8. **Q8, the 2nd occurrence:** no note.
9. **Q9, "parallel" always for HT scales and arpeggios:** implement the other axes through a runtime `axisDiff` (root-cause section).
10. **New question for the owner:** B8 against the D5 amendment (S8). Recommendation: no page on return; a spoken axis line plus the glyph on the `BriefLine`.
