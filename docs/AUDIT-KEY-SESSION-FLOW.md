# Audit: key session flow (owner report, 2026-11-29, E major)

The owner is an experienced pianist. He played a key session in E major at placement tier about 5–6, with jazz as his main style, and reported five problems. Each one below has its cause in the code, the fix, and its guard test (`tests/keySessionFlow.test.ts`).

## How it was reproduced

- **Setup.** The real ladder and coach (`keySessionLadder`, `coachStart` / `coachTake` / `coachAfter`) in E major (root 4), piano, `focus: { main: 'jazz' }`. Tiers 5 and 6, three days each (the rotation changes daily). Every take is clean with tight timing, 30 minutes.
- **Harness.** The harness of `tests/keySession2.sim.test.ts`.
- **What the logs show.** Each log is the first 25–40 takes of tier 5, day 0. Each line is: take, stage, hands, octaves, note value, ♩, notes per second.

## Before

```
# 1 scale A-3 probe RL oct1 eighths ♩84  2.80   "Both hands. Two octaves."
# 2 scale A-4       RL oct2 eighths ♩88  2.93
# 3 scale A-5       RL oct1 contrary ♩92 3.07
# 4 scale A-5       RL oct2 contrary ♩96 3.20   "Now the speed."
# 5 scale A-6       RL oct2 eighths ♩100 3.33   "Triplet feel: three notes per beat."
# 6 scale A-6       RL oct2 triplets ♩69 3.45
  … eighths / triplets alternating …
#16 scale A-6       RL oct2 triplets ♩104 5.20  "Target reached. Three octaves."
#17 scale A-7       RL oct3 eighths ♩160 5.33   (range added AND faster than the speed stage's top)
#18 scale A-7       RL oct4 eighths ♩168 5.60
#19 scale A-8       RL oct4 16ths  ♩88  5.87 → #25 ♩112 7.47
#26 k-sharm-3 B-3 probe R oct2 eighths ♩84 2.80
#27 k-sharm-3 B-4   L  oct2 eighths ♩88  2.93   (no hands-together stage)
#28 k-sharm-3 B-5   R  oct1 double 3rds ♩184 quarters
#30 k-sharm-3 B-6   R  oct2 eighths ♩92  3.07   "Triplet feel"
#31 k-sharm-3 B-6   R  oct2 TRIPLETS ♩63 3.15   ← pairs of thirds over a triplet pulse
  … alternating to #41 …
#66 k-sharm-11 B-6  R  oct2 TRIPLETS ♩63        ← 4-note broken 7ths over triplets
#75 closing scale A-6 RL oct2 eighths ♩208 6.93 ← "a short review at the target", at the metronome's top
```

## After

```
# 1 scale A-3 probe RL oct1 eighths ♩84  2.80   "Both hands. Two octaves. One octave is steady, so two now."
# 2 scale A-4       RL oct2 eighths ♩88  2.93
# 3 scale A-5       RL oct1 contrary ♩92 3.07
# 4 scale A-5       RL oct2 contrary ♩96 3.20   "Two octaves. One octave is steady, so two now."
# 5 scale A-6       RL oct2 eighths ♩100 3.33 … #16 triplets ♩104 5.20 "Target reached."
#     (a scale has no inner grouping: its eighths / triplets alternation stays)
#17 scale A-7       RL oct3 eighths ♩160 5.33   "Two octaves are steady, so three now."
#18 scale A-7       RL oct4 eighths ♩168 5.60   "Three octaves are steady, so four now."
#19 scale A-8       RL oct4 16ths  ♩88  5.87   (its own comfort kind now)
#20 k-sharm-3 B-3 probe R oct2 eighths ♩84 2.80
#21 k-sharm-3 B-4   L  oct2 eighths ♩88  2.93
#22 k-sharm-3 B-HT  RL oct2 eighths ♩92  3.07   ← NEW: both hands together
#23 k-sharm-3 B-5   R  oct1 double 3rds ♩72 quarters (its own climb; was ♩184)
#25 k-sharm-3 B-6   R  oct2 eighths ♩92 → ♩108  (eighths only: no triplets on pairs)
#60 k-sharm-11 B-6  R  oct2 eighths ♩92 → ♩96   (no triplets on 4-note groups)
#63 k-cadlib-27 run  ii–V–I with triads, root position (free time, then ♩60 → ♩92)
#71 closing scale A-6 RL oct2 eighths ♩152 5.07 ← a tempo played today (was ♩208)
```

The full logs come from the scratch harness (a copy of `run()` in `tests/keySession2.sim.test.ts` with root 4 and the jazz focus). The trace file `docs/key-session-trace.txt` was not rewritten.

## 1. Thirds, hands apart only

**Cause.** In `stages.ts` `pianoHarm`, the stages of every harmonised rung (3rds, triads, 7ths) are:

- B-1 and B-2: each hand, one octave.
- B-3 and B-4: each hand, two octaves.
- B-5: double notes or blocks, each hand.
- B-6: the speed, each hand.

None of them puts both hands together. The scale does: A-3 comes after A-1 and A-2.

**Fix.** New stage **B-HT**: the broken form in both hands together, two octaves apart, after B-4 and before B-5.

- It opens after B-4 (`after: 'B-4'`).
- It starts at 0.9 × the tempo reached on B-4 (`from`).
- The generator gains `bothHandsOf`. For the k-sharm line steps (`line | 3b | ta | 7a | c4`), `hands: 'RL'` now means hands together in parallel: the left hand plays the same notes an octave lower for each octave of range, and the hands are graded together.
- No catalogue level used RL on these steps, so no existing item changes.

The speed stage stays one hand at a time. Hands-together speed is a later refinement and can be added the same way.

**Test.** "3rds, triads and 7ths have B-HT…": the stage order, and the left hand plays the right hand's line note for note, two octaves down.

## 2. The scale went very fast

There were three causes, in `stages.ts` and `keyCoach.ts`:

1. **Contamination from the 16ths form.** `comfortKey` was `family:kind:hands`. The A-8 form (four octaves in 16ths) had the same comfort kind as A-6 (two octaves in eighths). As a result, A-8's best (7.47 nps):
   - raised A-6's stretched target to the metronome's top;
   - raised the closing review to ♩208 eighths;
   - became the "last clean" tempo that the next key starts from (× 0.9, which is 6.2 nps for the first take of E major).
2. **The closing review.** It played at `stretchTarget`, which is 10 % above the best ever. That is not a review.

**Fixes.**

1. `comfortKey` adds `:pb4` for the 16ths form, so it becomes its own comfort kind (`comfortOfId` reads it back from item ids). A new key now starts at 0.9 × the last clean take of the two-octave eighths form in any key, as the owner's rule of 2026-11-26 asks (above yesterday's comfort, never held at the tier benchmark: `tests/keySession2.sim.test.ts` pins it). A cap at the tier benchmark for a new key was tried and dropped: it broke that rule.
2. The closing review plays at a tempo already played on A-6 (today's last clean take, otherwise the item's best), capped at the target.

**Rubato-then-tempo, step size and band.** These are unchanged and correct:

- A kind never played clean starts in free time. A known pattern in a new key does not; it is not new material.
- Steps follow `stepCap` (20 % below 2 nps, falling with speed), graded by take quality.
- The tier-5 probe is at 0.6 × the benchmark (2.8 nps), inside the band.

**Side fix (same cause family).** The stage-to-stage flow, which carries notes per second from stage to stage, no longer carries the broken form's speed into double notes and blocks (B-5). That had put double thirds at ♩184–200 quarters.

**Test.** "E major (a new key) starts from the eighths form (0.9 × 5.33 nps), not from the sixteenths (0.9 × 7.47)" (tiers 5, 6), and the two forms have different comfort kinds.

## 3. One octave to two octaves, quickly

**Cause.** This is intended:

- A-3 is both hands, one octave. A-4 is two octaves.
- A coordination or range stage passes on one clean take at the comfort tempo (owner, 2026-11-26: "two at the same tempo was the same exercise twice").
- The probe at A-3 passes A-1 to A-3, so a clean probe goes straight to two octaves.
- The criterion is met.

The tempo also keeps rising across the octave change (the flow: one mark above the last clean take, owner 2026-11-26). Starting a range stage lower (k × the tempo reached, the spec's `from`) was tried. It was dropped because `tests/keySession2.sim.test.ts` ("every clean take raises the next one") pins the owner's rule. `from` still only raises.

**Fix.** The coach says why whenever the same exercise gets more octaves: "One octave is steady, so two now." / "Three octaves are steady, so four now." (Hebrew too, `rangeWhy` in `keyCoach.ts`).

The line is **shown, not spoken**. Spoken coach phrases are pre-recorded (`coachPhraseList`, guarded by `tests/voiceFiles.test.ts`), and a new recorded phrase needs `npm run voice:render` first.

**Test.** "one octave → two (same exercise) gives a reason…".

**Open for the owner.** Should a range stage start a little lower (A-7 at 0.75 × A-6) even though the tempo then drops for one take?

## 4. Grouping dissonance (cross-rhythm)

**Cause.** `keyCoach.ts` `canTrip` alternated eighths and triplet eighths on every speed stage of an item written in eighths. It checked only "2 notes a beat, not swung", with no look at how the figure is grouped.

**Fix.**

- New module `src/engine/drills/crossRhythm.ts`:
  - `figureCell` gives the figure's group length: the harmonised ladder's step, the arpeggio kinds, the `groups3` / `groups4` variants, else inferred from the notes (the period of the signed step / skip / leap pattern).
  - `crossesBeat(cell, per)` is true when neither divides the other.
  - `isCrossRhythm` also counts an accent-every-4 lens.
- `canTrip` refuses a grouping conflict, and any line that already holds triplets, below **T7**.
- From T7 the triplet take of a grouped figure is the named **cross-rhythm** variant. `crossTrip` marks it, and the first time on a rung it shows its own brief (`CROSS_RHYTHM_BRIEF`).

**Threshold: T7.** It matches where the ladder's own named polyrhythm rungs open (topLadder: advanced-6 3:2 / 4:3 and k-keyx-8 at T7, advanced-11 at T8). That is the RCM Level 9–10 / diploma band, where cross-rhythm is taught as a skill of its own. Below it, no default variant creates one.

### Audit list (whole app)

#### Fixed: generic variants that created unintended cross-rhythms

| Where | Figure × subdivision | Opened at | Fix |
|---|---|---|---|
| `keyCoach.canTrip` (speed stage) | k-sharm hl-3b, pairs in triplets | T0 | gated < T7, named variant from T7 |
| same | hl-7a, 4-groups in triplets | T1 | same |
| same | hl-c4, 1-2-3-5 cells in triplets | T3 | same |
| same | hl-9a, 5-groups in triplets | T5 | same |
| same | 4-note arpeggios / broken chords (arpeggios family) | T3–T4 | same |
| same | k-harrisline mixed triplet lines (subDrill would scale the written triplets) | T5–T8 | any line already holding triplets: never |
| `keyIndex.withLens('accent4')` | accent every 4th over 3-note figures (triad arpeggios, triplet lines, groups3 scales), also after the triplet conversion | every tier (user lens) | the lens leaves such items as written; `isCrossRhythm` counts accent4 |
| `keysRhythm` `kr-sub` (k-rhythm-1 "Hands in time") | the 3-note cycle 1-3-5-8-3-5 in 8ths and 16ths | early (level test 0) | 8ths / 16ths use a 4-note figure (1-3-5-8); triplets keep the 3-note cycle |

#### Left alone: named polyrhythms (B, fine)

These are named polyrhythm exercises, each at its own advanced tier or rating, so they stay:

- advanced-6 and k-keyx-8 (T7); advanced-11 (T8).
- k-indep-5 / k-indep-8 (T6).
- k-rhythm-2 to k-rhythm-7: poly, hemiola, odd meters, displacement, cross, modulation.
- k-tpair-8 variant 9 (3 over 4).
- g-meter and b-poly.
- Drum cross-rhythms.

#### Left alone: native notation with a grouping conflict (C)

These are written that way in the syllabi and are not a variant:

- Triad arpeggios in 8ths (standard RCM notation).
- hl-9a cells.
- k-tpair triad cells in 8ths.
- Harris chromatic runs.

#### Minor, not changed

`playOf` / `quartersDrill` stretch triplet-written 3-groups into quarters. The groups still line up with the beat; they cross only the bar. This is noted for the owner.

`fingerLadder`'s `pers: [2, 3]` grid exists only in a simulation (`measure/sim/fingeringG3.ts`). It is not wired into the app; when it is, it should take `canTrip`.

**Tests.**

- "figure groups…"
- "no key-session stage below T7 serves a grouping conflict in triplets (12 keys, major and minor)": tiers 0–6, every stage item.
- "from T7 broken 3rds may go into triplets, only as the named cross-rhythm variant". The scale keeps its triplets at every tier.
- "the accent-every-4 lens… kr-sub…".

## 5. ii–V–I by ear: not the plain form first

**Cause.**

- In the key session, harmony progressions come from the rotation's block E (one rung a day, `keyLadderPicks` ranking by need, then teaching order).
- At T4 and above, the only ii–V–I rungs open are the cadence library's jazz voicings (`topLadder.ts`):
  - k-cadlib-1/2/3: shells and guide tones, 7th chords.
  - k-cadlib-6: rootless A / B (T4).
  - k-cadlib-23/24/26: quartal and Barron (T6).
- The plain cadences close early: `cadences-1` (I–IV–V–I) `until: 1`, and `cadences-2` (I–IV–I6/4–V7–I, a slash chord and a V7) `until: 3`.
- No rung had a prerequisite, so the first progression a T4–T6 player met could be ii7–V7–Imaj7 in a specific voicing. The rootless A / B forms look like inversions ("tell first from second inversion"), the V suddenly has a 7th, and on a never-played rung it is heard first (the coach's demo, or the channel mix's ear presentation for a pattern known in 3 keys).
- From the code, the most likely rung is k-cadlib-6, with k-cadlib-1 also possible. The owner's item history is not available, so which one was picked that day cannot be pinned down exactly.

**Fix: a harmony flow for the key session (piano).**

| Step | Rung | Content |
|---|---|---|
| 1 | k-cadlib-27 (T2) | ii–V–I with triads, root position: LH root, RH the triad (`root` voicing, chart `set:iivi-triads`; minor rows ii°–V–i) |
| 2 | k-cadlib-28 (T3) | ii7–V7–Imaj7 in root position (`set:iivi-sevenths`; minor iiø7–V7–im6) |
| 3 | k-cadlib-29 (T3) | both in inversions, voice-led (`inv` voicing: the inversion nearest the last chord) |
| 4 | every other k-cadlib rung | slash chords and specific voicings: shells, guide tones, rootless A / B, drop 2/3, quartal, Barron … |

- The new levels are appended, so existing level ids are unchanged.
- The classical I–IV–I6/4–V7–I (`cadences-2`) waits for I–IV–V–I or step 1.
- `keyIndex.cadPrereqOf` names each step's prerequisite. `keyLadderPicks` holds a cadence rung back (never locks it) until that prerequisite is met (`cadPrereqMet`).

**When placement counts.** A step counts as passed (`cadPrereqMet`) only on measured evidence:

- every item of the step before is **closed** (3 clean takes at ≥ 95 % of target on 2 days, `itemStatus`) **in this key**;
- or it is closed in **two other keys** (`CAD_TRANSFER_KEYS`).

The tier or the level test alone never skips a step. So a player placed above the plain form still meets it once, unless their own takes show they know it. Once it is shown, the coach climbs past it in a few takes.

**Result.** A fresh key at any tier from T2 to T8 serves no cadence rung other than k-cadlib-27 (or I–IV–V–I at T0–T1).

**Tests.**

- "fresh, any key, T2–T8: the only cadence rung the session can serve is ii–V–I in root-position triads". This checks the picks and the ladders over three days.
- "the flow: triads → 7ths → inversions → voicings…". It checks the prerequisite chain, the cases where placement counts (this key, two other keys, not one key), and that no rung past the next step is picked.

**Not changed.** Guitar (g-cadlib from T5) and bass (b-cadlib from T4) have their own first cadence rungs: shells and roots. The bass is already plain. The guitar's entry (ii7–V7–Imaj7 shells) could get the same triad step; that is an owner question.

## Open for the owner

- **Range stages.** Should A-7 / B-3 start lower when the range grows (see #3)?
- **Spoken lines.** The new coach lines ("One octave is steady, so two now.", the cross-rhythm brief) are shown but not spoken until they are recorded (`npm run voice:render`).
- **Hands-together speed.** Should the speed stage of the harmonised rungs (B-6) also have a hands-together item?
- **Guitar cadences.** Should the guitar cadence entry get a plain triad ii–V–I step too?
