# Review: SPEC-DIAGNOSTIC-FEEDBACK v2, round 2 (2026-11-29)

An independent review of the spec only, checked against `redesign-v2` at 0808ad3d. It also reads SPEC-HOLISTIC-2 v18 on disk, the v19 draft and the Phase 0 build in their agent worktrees, and the harness in `src/engine/measure/sim/`.

## Verdict: NOT CLEAN

v2 fixes most of round 1:
- S4, S5, S7 and S8 are fixed.
- S1, S2, S3, S6 and S9 are fixed in substance, but each leaves a gap a builder would have to guess at.
- Minor notes 1–14 are all fixed.

Seven issues block CLEAN:
- **N1: the owner's own case does not fire as specified.**
- N3: the void skip class is not consistent with HOLISTIC-2.
- N5: R6 credit has three ways to leak into measurement.
- N2, N4, N6 and N7 are below.

---

## Round 1 check

| # | Status |
|---|---|
| S1 | Fixed: the void column, D3 and `diag-no-easy-void`. **But D3 is not applied to four rows (N6).** |
| S2 | Fixed: the sink table and the planner branches. **But four sinks cannot be built as written (N4).** |
| S3 | Fixed: the `void` class is defined. **But it is "the same rule as unplayed" in name only (N3).** |
| S4 | Fixed: 10 % is decided. The v19 draft (H19) sets the gate to 10 %. |
| S5 | Fixed: the YIN stream, the mic HT cases in shadow only, and voicing ✗ match `DrillTake.tsx:1094–1121` and `analyze.ts:478`. |
| S6 | Fixed: the gates scale with `e`, and the priors are used for ranking only. **But the 16-slot cap and the de-duplication of candidates break (N1, N2).** |
| S7 | Fixed: the generators, the scripted set, the labels, the rule-of-three math (3/600 = 0.5 %; 4.74/950 ≈ 0.5 %) and the staged go-live. One clarification is in minor note 9. |
| S8 | Fixed: no auto count-in, and the compact line on return visits. The Phase 0 build (`briefStateOf` → `'compact'`) matches. |
| S9 | Fixed: R6 keeps the side-take restriction. **But N5.** |
| Minor 1–14 | All fixed. Every en line is ≤ 12 words, and `read-clef` now has two parts. |

The root cause (§1) is confirmed again: F1 at `stages.ts:300–301`, F3 at `generate.ts:689,807`, F7 at `stages.ts:409`. One small slip: `itemSwitch` is at `keyCoach.ts:657–668`, not 663–674. The Phase 0 build's `specSwitch` matches B1 / B3 / B4 / B6: it reads `perBeat` from the spec, says the default value ("parallel", "straight") when an axis changes back, and appends to `enterAnnounce`.

---

## Substantive issues

### N1. The owner's own case is blocked by G5 (the candidates are not de-duplicated)
In A-5 → A-6, the previous item (priority 1) is the 2-octave contrary item. That is the same generated drill as the motion sibling (priority 2). The two candidates have the same D, but they are two different cases:
- G8 gives the previous item a −0.05 prior, so it wins by 0.05;
- G5 needs a margin of at least max(0.08, 0.25·e).

So G5 fails, and **no diagnosis fires.** `diag-owner-case` also expects the `motion` case, while the priority-1 slot would label the take `previous-item`. The same thing happens in A-2 → A-3 (L, which is also a hands sibling) and in every key-rotation session (the previous key, which is also a key sibling).

**Fix:**
- De-duplicate the candidates by generated item id before G5.
- When the previous item differs from the intended item on exactly one axis, it takes that axis's case and line, plus the −0.05 prior. `previous-item` is used only for a delta on two or more axes.
- G5 compares only distinct drills.
- Add an A-2 → A-3 and a key-rotation row to `diag-owner-case`.

### N2. The cap of 16 is full before priorities 7–9
For a hands-together scale, the slots fill like this:

| Priority | Candidates | Slots |
|---|---|---|
| 1 | previous item | 1 |
| 2 | motion and apart siblings | 4 |
| 3 | hands | 2 |
| 4 | octaves | 3 |
| 5 | kind | about 4 |
| 6 | key | 2 |

That is about 16 already. So these never become candidates:
- `mode` / `scale-type` (P1, Phase 1, through the pitch-class rule, which needs the candidate's spelling);
- `direction` (up only, P2, Phase 1);
- `rhythm-variant`.

For one-hand items the list is shorter, but up only still drops out.

**Fix:**
- Compute up only (the intended item cut at its top) and the pitch-class rule directly from the intended drill, without an alignment slot.
- Generate only the siblings that exist for the family. Motion and apart apply only to hands together; the octave range comes from the family's levels.
- `diag-hit` asserts that every Phase 1 case can be reached on an HT 2-octave scale.

### N3. The `void` skip class does not match HOLISTIC-2 (and lacks a build basis)
**(a) "The same rule as unplayed" is not true.**
- HOLISTIC l.332 counts an unplayed check above the gate as a miss **in the guard record only**. It never enters the V1 share and never resets a pair: §1.6 counts only *sounded* skips there.
- §5.4 puts the void skip into the guard record **and** the V1 share, and lets it reset the pair.

Either can be defended, but the spec must choose, state why, and have the harness model it.

**(b) Can the check be taken again the same day? The spec contradicts itself.**
- §5.4 FSRS: "offered again in a later session (≥ 1 h) or on a later day".
- HOLISTIC §1.6: after a skipped check, "no later take that day counts as the day's check".

If a cold take one hour after a void counts, a learner gets a second draw within the day (void now, check later), and the day logs both a skip and a check.

**Recommendation:** the void spends the day's due check for every kind. FSRS offers the review again on a later day.

**(c) Readiness is not covered.** §1.7a counts skipped due checks as misses in a cell's last ≤ 3 probe-band takes. §5.4 does not say what a void skip does there (the sim pushes `probeLog` misses for skips).

**(d) The identified item's cell is not marked when no credit is given.** R3 marks only the intended cell. When R6 does not credit, the identified item gets no `lastSound` / `lastSoundEx`. That covers the level test, a mic case, an advisory case, and an item with no `ItemState`. But the learner did play it, so a due check of that item within the hour would count as cold. That is the laundering hole v18 #3 closed.

**Fix:** whenever the gate passes (void or advisory), mark c\*'s cell and exercise as sounded.

**(e) Siblings in the same cell.** `cellKeyOfId` takes the hands field out (`fingering/cell.ts:15`). So the `hands-missing` / `hands-extra` siblings share the intended item's cell, and R3 and R6 (d) name the same due check. **Fix:** log one skip.

**(f) The dependency is real code, not only the spec.** H2 step 1 is not built in the app. Today there is no skip log, no due-check offering, no `ev.cold` (`RatingEvent`, `rating.ts:42`, has no `cold`) and no `lastSound`; only the interim `interimCold` exists. The v19 draft in progress adds H19 (10 %) but no `void` class.

**Fix:**
- Phase 1c depends on HOLISTIC-2 v19+ adding the class and its harness rows.
- It also depends on H2 step 1 being built in the app.
- Alternatively, state the interim: before H2 step 1, a void writes only `fgDay.sounded` and the trace.

### N4. Four sinks in the void table cannot be built as written
**(a) There is no "base time XP".**
- XP is paid per take, through `onTake` → `App.take()`. It is `drillXp` (1 for "not") × the band factor × `dailyRepeatFactor`, with `bumpTake` counting the item's takes today.
- `noteTake` feeds `drillSession`. `techResult` returns null when the session has 0 takes, which happens in a session where every take was voided.

Skipping `onTake` drops all of this. **Fix:** define an `onVoid(st, xp)` route:
- XP = 1 × the daily repeat factor, band factor 1;
- the take counts in `takeCounts` and `drillSession.takes`;
- no `afterTake` bonuses.

**(b) `markSoundingTake` "sets `lastTakeAt`, read by `cellLastTake`".** There is no such field.
- `cellLastTake` reads `ItemState.last` and skips items with `takes === 0` (`fingering/cold.ts:11`). So a void on a never-played item marks nothing.
- Writing `last` would also move the planner's recency (`daysSince(last)` in `ladder.ts`).

**Fix:**
- Add a separate `lastSoundAt` field (until H2's `lastSound` exists) that `cellLastTake` reads.
- Persist it through `onItem`, not `onTake`.

**(c) Rubato and quarters takes do not reach `done()`.** They go through `stageDone` (`Drills.tsx:2044`). §3.2 runs the MIDI matcher on free time too, but no sink is defined there. The rubato-then-tempo rule makes these takes common for new items. **Fix:** add a void branch to `stageDone` that holds the stage and makes no `withStageTake`, or keep stage takes out of v1.

**(d) Missing call sites:**
- `LickRun` (`LickTrainer.tsx:194`) and `EncoreRun.tsx:107` have their own `applyTake` / `lickEvents` paths, and `lick-key` voids (Phase 4).
- `Pieces.tsx:292` `onTake` has its own chunk ladder.

Give each its own sink row.

### N5. R6 credit: three leaks into measurement
**(a) The side rating event.** It is written "with `ev.cold = false, side: true`", but `RatingEvent` has neither field. Elo, the map, the path and the level would take in a stream selected on success, because the gate recognises a sibling only when it was played near-clean. **Fix:** credit writes `ItemState` only, with no rating event. Otherwise list every reader that must skip `side`.

**(b) The tempo unit.** Key-session takes are played at `ksPlay.bpm` in the run-time note value (`subDrill(drill, ksPlay.per)`, `kq = playBpm / bpm`, `Drills.tsx:1914`). "`analyzeTake(siblingDrill, playedBpm, played)` … ≥ 95 % of the sibling's target" compares ♩116 quarters with ♩58 eighths, so it credits at double the tempo. **Fix:**
- re-grade `subDrill(sibling, per)`;
- convert the tempo to the sibling item's unit (`wholeBpm(bpm / kq, target)`) before the 95 % test and the `passLog` / `cleanBpm` writes.

**(c) Bonuses and closing items today.**
- If `applySideTake` persists through `take()`, then `afterTake` pays +5 (record), +20 (cell closed) and +50 (key filled).
- Until H2's cold half is built, the warm half alone **is** "closed" (`itemStatus` → `itemPass`). So credit closes items in today's code.

**Fix:** persist through `onItem`, with no bonuses. State plainly that before H2 step 1, credited `passLog` entries can close an item, or keep R6 off until the cold half exists.

### N6. D3 is not applied to four §4 rows
| Row | Problem | Fix |
|---|---|---|
| Drums: groove **V** | Shuffle → rock beat is swing ↔ straight in a drum groove, which §13.1 calls advisory because the feel is what is measured. | V only between grooves of the same feel; a straight groove played for a swung one is A. |
| Drums: drum voice **V** | Hand hi-hat (42) for the pedal (44) is an easier subset: the foot part is missing. | Ride ↔ hat V; hand for foot A. |
| Guitar: position / string **V when the brief names it** | Open or lower position for position 5 is usually the easier fallback, which is the skill. | V only for an equally hard position or shape (another movable shape, the same fret span); open strings or a lower position for a higher one is A. |
| Licks: lick key **V** | In transpose-by-ear drills (phase 8, `hearFrom`), choosing the target key is the skill. | V only when the lick was played in the source key, the one heard or shown. Any other transposition is A. |

### N7. The level-test void (R9) does not do what it says in `levelTest.ts`
- `nextStep` offers the step again only when `s.last === 'almost'` (`levelTest.ts:727`). A recorded `'void'` would bisect instead.
- An "almost" after a void hits `retried` and **sets the edge**, so the step is placed one level lower. That means a void costs the learner their almost retry. This may or may not be intended.
- R9 does not say whether a void uses a take of `strandTakes`.

**Fix:**
- Specify the `recordTake` / `nextStep` change.
- An "almost" after a void is a first "almost" (no edge), within the budget.
- The void uses a take of the budget.
- Add each case to `diag-level-retry`.

---

## Minor notes
1. **R7:** "the next diagnosed take … is graded normally" should say *every* diagnosed take after the third that day. `diag-cap-day` should test the 4th and the 5th.
2. **Tempo and subdivision overlap.** With a click, `tempo-double` cannot be told apart from 16ths-for-8ths, and `tempo-half` from a slower subdivision. Define which wins (subdivision while a click sounds), or merge the cases.
3. **The mic "heard share ≥ 60 %"** has no metric in the code. Define it, for example as the voiced share of frames over the take span.
4. **Inputs to the matchers:**
   - the rhythm and note matchers take `takeDrill` (the run-time `subDrill`), not the item spec;
   - `sung-interval` needs the raw `hz` frames, because `sungMidi` snaps a note to the written pitch within the tolerance;
   - guitar on the mic uses the guitar onset analysis of `frames`, not the YIN `notes`.
5. **Articulation on the mic** is ~, not ✗: `micTouch` measures legato and staccato for one hand (`analyze.ts:474`).
6. **The glyph on the BriefLine.** The Phase 0 table includes B8, which shows the glyph, but `VariantGlyph` comes in 1b. The Phase 0 build ships the compact line without a glyph. Make the table say so.
7. **The `ksAfter` void branch** should also hold `ks.probe` / `probeRH`, `sep`, `free` / `freeMiss`, `c.takes` and `c.clean`.
8. **Hebrew copy:**
   - "אוקטבה נמוך" → "אוקטבה נמוכה מדי";
   - "ניגנתם שווה" → "ניגנתם בערכים שווים";
   - "מעטפת" for shell: ask the owner which word his students use.

   Spoken Hebrew: no Hebrew clips exist (the owner dropped Hebrew TTS on 2026-11-21). State that the Hebrew line is shown and the en parts are spoken, as the coach does today. The es / fr / it / pt catalogues fall back until they are translated.
9. **Calibration counting:**
   - n = failed takes on which the case was a candidate; takes with no fire need no label.
   - Also report precision on the Line stage (the share of "Yes" among labelled fires, for example ≥ 90 %). Real misreads are rare, so 0.5 % of failed takes can still be a large share of the lines shown.
   - 18/20 is an entry criterion. Its 95 % lower bound is about 0.68.
10. **Hands-free on the mic:** `reopen(kind)` needs a tap after a mic void, because only MIDI notes count as Ready. That is acceptable, but say it.
11. **Numbering:** there is no §7. The sections jump from §6 to §8, and the text still points to "§6.2 / §7" in places.

## §13 recommendations
1. **Swing ↔ straight: advisory.** Agree. Apply the same rule to the drum groove row (N6).
2. **Lines before voids, at 150 labelled takes:** agree. Add the precision criterion (minor note 9). A wrong line costs trust even though it costs no measurement.
3. **Chroma capture for the piano mic: later.** Agree. Start it only when the data show that mic HT practice is common, and keep the mic HT cases in shadow until then.
