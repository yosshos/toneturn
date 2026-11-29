# Review: SPEC-SCALE-SWITCHING v1, round 1 (2026-11-29)

**Reviewer.** An independent, spec-only review. I worked read-only against `redesign-v2` at `061d9acc` (0.149.1).

**Method.**
- I read the spec in full.
- I checked every claim the brief named against the code.
- I ran a scratchpad simulation that applies the spec's `next` rule (§3.1) through the real generator helpers (`scaleIntervals`, `rhBase` from generate.ts and `spellScale` from keyTheory.ts). It covers 12 keys × 7 start degrees × 2 directions × both partner sides, for major and harmonic minor, with 2-bar and 1-bar segments. The script is outside the repo (scratchpad `sw/cont.test.ts`). Its numbers are quoted below.

## Verdict: **NOT CLEAN**

There are 11 substantive issues.
- Four of them break a central claim: S1 (the switch measure cannot see most switches), S2 (block K's frequency and fall-through), S3 (the mic "register window" measures nothing) and S4 (`vary` plumbing and caches).
- The rest are undefined cases or rules the spec states wrongly.

Most fixes are local. The ladder design, the D13 family split, the shadow-first diagnosis and keeping the SW rungs out of the generic matcher are all sound.

---

## Substantive issues

### S1. The 2-note switch window misses most switches, so `stayed` and `switch-stayed` almost never fire (§5.2, §7, §9)

**The problem.** In a 5th pair only one pitch class changes. The first 2 notes after the bar line usually belong to both scales, so a player who **stayed** in the old key plays them "right". The simulation compared, at every switch, the 2 written notes with the line the old scale would continue:

| Form | Switches simulated | Staying differs within the first 2 notes | Staying differs anywhere in the segment |
|---|---|---|---|
| SW1 major, 5th pairs, 2-bar segments | 1008 | **36.9 %** | 100 % |
| SW3/SW4 cycle of 4ths, 1-bar segments | 504 | **35.7 %** | **85.7 %** |
| SW1 harmonic minor, 5th pairs | 1008 | 81.0 % | 100 % |
| SW4 pair a step apart | 1008 | 71.4 % | 100 % |
| SW4 pair a tritone apart | 504 | 100 % | 100 % |

**What follows.**
- At about 63 % of 5th-pair switches, a player who stayed scores `acc` "right". So `acc` mostly measures whether the player kept going, not whether they switched.
- The `stayed` class (row 3: "at least one is in A \ B") cannot be met at those switches. `switch-stayed` needs ≥ 75 % of switches to be `stayed` / `late`, and a take that stays all the way reaches only about 37 %. **The case never fires on SW1–SW3**, so the `diag-switch` row "a stay-in-A take gives `switch-stayed`" would fail.
- The `late` class has the same problem: when `next(p,d,A) = next(p,d,B)`, a "late" first note is simply right.
- In 1-bar cycle segments, **14 % of segments never contain a changed degree**. There, staying cannot be observed at all.

**Fix.**
1. Mark each switch at its **tell note**: the first note of the new segment where B's line and the stay-in-A line differ. `ExpNote.sw` goes on that note and the one after it.
2. Keep the bar-line note separately, for hesitation only.
3. Classify `stayed` / `late` / `early` at the tell note.
4. The generator must guarantee one tell note per segment. Reject a `vary` draw that has none, or lengthen the segment.
5. Base the `switch-stayed` threshold on tell notes.
6. Add the table above as a test: every segment has a tell note, and a synthetic stay take gives ≥ 75 % `stayed`.

SW5 already reads "the changed degree only". Generalise that rule.

### S2. Block K: neither "falls through when mastered" nor "C/D/E keep their frequency" holds (§6.1, D7, Q1)

**Mastery does not cause a fall-through.**
- The rotation takes `p.chosenR.find((x) => x.rung.block === blk && !x.rung.mode && !used.has(x.lvl.id))` (stages.ts:475–476).
- `keyLadderPicks` never drops passed rungs. It ranks them by `rungNeed` (s = 2 when closed) and still picks one per block (keyIndex.ts:846–880, `per` defaults to 1).
- So a K rung that has passed its target is served again: there is no fall-through on mastery. C, D and E behave the same way today.

**The gated case breaks the frequency claim.**
- The loop moves to `ROTATION[(start + k) % 4]`, which is the block due tomorrow.
- With K gated, the 4-day cycle reads C, D, E, C. One block gets 2 days in 4 and the others 1 in 4, never "1 in 3". This applies to every early user, because K stays gated until the neighbours' A-2.

**Fix.**
1. Rotate over the **available** blocks: filter `ROTATION` to the blocks that have an open, ready rung (for K, not every rung at `s === 2`), then take `dayNo % available.length`.
2. Define "mastered" explicitly: every K rung in today's key has s = 2.
3. Test that with K gated over 12 days, C, D and E each get 4 days.
4. State that SPEC-DAILY-ALLOCATION may replace the modulo rotation with its own need model (SPEC-HOLISTIC-2 §5, "fewer planners"). K should enter it as an ordinary candidate block, not as a hard-coded slot.

### S3. On the mic, the guitar/bass "register window" measures nothing beyond pitch, and MIDI position grading contradicts current policy (§5.6, D8, §2.2/2.3 "D+P")

**The window adds nothing on written lines.** GSW, GP and BP lines are written, so every expected pitch is fixed. A note outside the window is already a wrong pitch, and a right pitch is inside the window by construction. On these rungs `out-of-window` only relabels a wrong note.

**Octave errors are folded away.** `normalizeGuitarTake` folds every octave error onto the written pitch (guitarAnalyze.ts:217–226: "trackers jump an octave"). Register is therefore *not* observable on the mic.
- GP2 op 2 ("an octave-shifted variant, so the register shows the position") rests on exactly what the folding erases.
- The test row "mic `out-of-window` fires above the window" can only pass for non-octave errors, and those are already wrong notes.

**The "D+P" tag overclaims.** On the mic it reads "position measured", while §5.6 itself says the UI must never claim that.

**MIDI per-string.**
- Today's policy is "Notes that sounded on another string than the tab wrote … advice, never a grade" (`offStringCount`, midiGuitar.ts:114).
- The spec makes position < 0.9 cap the take at "almost". That is a policy change it does not name. It also gives one item id and one tempo ladder two pass standards, depending on the input.
- `'auto'` channel mode infers the string base from the take itself (`channelBase`, midiGuitar.ts:42), which is fragile for grading.
- Bass over MIDI is not covered.

**Fix.**
- Mic: grade D (+S) only, and keep "position" as the self-check.
- Drop GP2 op 2's premise. Keep `out-of-window` only where pitch is free (the R rungs), and only for non-octave intervals.
- MIDI per-string: show the position share as advice, as `offStringCount` does today. If the owner wants it graded, make it a separately named measure or item, and ask the owner.

### S4. `vary` is unplumbed, and two caches and the comfort tempo break or are mis-cited (§4.2)

1. **No store.** `takeLog` does not exist. The per-take record is `TakeTrace` (tendency.ts:129, v1–v5). Recording `vary` needs a field and a trace version bump. The `NoteLog` `e[]` already keeps the written pitches, which helps re-grading. "The cell's last 3 takes" needs a stored history the spec does not place: coach state, `ItemState` (synced?) or traces.
2. **Diagnosis cache.** `diagnose/notes.ts:322–335` caches `gen()` by `itemIdOf(s) + tempo`. That key is blind to `vary`, so a sibling or re-grade built through it returns **another take's line**. The switch matcher must build without that cache, or the key must include `vary`.
3. **Plan cache.** plan.ts:109–121 caches by `JSON.stringify(spec)` with no size bound. With `vary` that is 168–336 entries per form. Bound it, or leave `vary` out of planner specs.
4. **Unspecified entry points.** The spec covers only "the coach draws". It does not say which `vary` is used by the path step's gate page and Play, the level test, the Train list run, hands-free, challenges, or the demo / Listen / Show me. The model must play the take's own line.
5. **Unspecified default.** There is no default when `vary` is absent. `tonality.ts` `classifyOption` calls `generate()` without one (tonality.ts:136), and so do the all-levels tests. The default must be deterministic.
6. **comfortKey.** It is `family:kind:hands` (stages.ts:109), not per item. `sw-pair` op 0 (5th) and op 1–3 (step, m3, tritone) share one comfort tempo, and so do `sw-cycle` op 0–1 and op 2–3. "One item = one tempo ladder (`comfortKey`)" is wrong. Use separate kinds, or extend `comfortKey` with the option.
7. **Fingering evidence.** It pools per cell by signature `fs` and crossing sites `xs` (tendency.ts:155–165). Different start degrees under one id mix different fingerings. Exclude switch kinds from that pool, or key it by `vary`.

**Is the tempo ladder still meaningful?** Mostly yes: the lines are equivalent in material. They are not equivalent in difficulty, though: where the turns and changed degrees fall, and the fingering from degree 7 versus the tonic, both vary. A clean take on an easy draw can push the ladder. Require the target to be passed on ≥ 2 distinct `vary` draws, or stratify the draws.

**Is "14–28 lines per item" true?** It holds for SW0, SW1 and SW3: the simulation found 28 distinct lines for SW1 in C and 14 for the cycle. It is undefined for SW2 (see S6a) and for the CH rungs, where "the chart's starting chord form" is not counted.

### S5. Spelling is undefined at the enharmonic seam (§4.3)

Naming the partner by `keyName` breaks in exactly the cases the simulation flagged:
- G♭ anchor, 5th down: partner "B" [B C♯ D♯ E F♯ G♯ A♯] against [G♭ A♭ B♭ C♭ D♭ E♭ F]. All 7 names change for 1 pitch.
- B anchor, 5th up: partner "G♭". Same problem.
- The SW3 cycle `C F B♭ E♭ A♭ D♭ G♭ B E A D G` has the same 7-name seam at G♭ → B, and the seam moves with the start key.

"The anchor's signature; the changed degree gets an accidental" cannot be written if the partner is spelled as B major inside a G♭ signature.

**Fix.**
- Spell the partner from the anchor's tonic **by letter**, so G♭ → C♭ and B → F♯. Helpers exist: `spellDeg` (keyMoves.ts:39), `spellUp` (heroTrio.ts:46) and `spellScale`.
- For SW3/SW4, state one seam rule. For example: flats up to G♭, then one written respelling to F♯ with a cue, and say where it falls for each start key.
- Test: one letter per degree, and at most one respelling seam per take.

### S6. The continuation rule has undefined and wrong cases (§3.1, §4.3)

**a. SW2 (up / down).** "The line turns at the end of an up-segment" assumes it is still climbing. If the 8 notes reach `hi`, the line turns *inside* the up-bar. The bar-end "turn" then sends a "down" bar upward. The simulation shows this for C, degree 0, starting high: "up in C" descends C6 → C5, with 1–2 edge turns inside segments. A `vary` direction of −1 is also undefined for SW2: does the first segment become B's down-bar, while "start = degree n of the anchor"?
- Fix: give each segment a fixed direction, constrain the start so 8 notes fit, and define what dir −1 means for SW2.

**b. Length.** The number of segments in SW1/SW2 (the take length) is undefined. That leaves the number of switches undefined, and with it `acc`'s granularity: with 3 switches, one miss is 0.67, below "almost".

**c. Melodic minor.** Its pitch-class set depends on direction (`scaleIntervals(type, down)`, generate.ts:78), so `next` is undefined for it. Exclude it explicitly.

**d. Range at SW6.** "4 octaves" counted from `rhBase` overflows the keyboard: `rhBase(6)` = 66, plus 48 = 114, above 108. Use `genScale`'s 3–4-octave base `pitchIn(key, 43)` (generate.ts:571).

**e. LH register.** Played alone over 2 octaves, `genScale` puts the LH **two** octaves below the RH base (`tL = base - 24`, generate.ts:614), not one.

**f. Partner gate.** `vary` draws both partner sides, but the gate names one "neighbour key". Gate on both neighbours, or draw only from the sides whose gate is open.

**g. `nearest` and the range.** `nearest` has no range clause. Require `q ∈ [lo, hi]`.

### S7. The arpeggio "nearest" bound is wrong, and BCH3 does not reuse what the spec says (§3.2, §9)

**The bound.** With `p` excluded, the entry is ≤ 3 semitones for maj7, m7, 7, m7♭5 and dim7, and ≤ 4 for triads and for 7♯5, maj7♯5 and mMaj7 (simulation). The common tone is the usual case. Dm7 → G7 from D: D is in G7, so the entry is B or F, a tie at 3. The spec's "≤ 2 (7ths), ≤ 3 (triads)" is false, and the `switchLines.test.ts` row would fail. It also clashes with rule 2 / `connect` (≤ 2, improvRules.ts:492).

**BCH3.** "Reuses `b-chord` `nearest` (bass.ts:1070)", but that code *includes* the common tone: `near(prev)` with no `avoid` (bass.ts:1080). It is a different rule.

**Fix.** Pick one rule.
- Either allow the common tone (hold it, then move) and keep ≤ 2,
- or keep "exclude p" and state ≤ 3 (7ths) and ≤ 4 (triads), aligned with CH9's ≤ 3.
Then say whether BCH3 changes.

### S8. CH7 "no new rule code" fails on any chart with a 3-semitone scale step (§2.1 CH7, §5.7)

`steps` accepts only `d === 1 || d === 2` (improvRules.ts:515–517). The augmented 2nd of harmonic minor or Phrygian dominant (the V of a minor ii–V–i) is marked a violation, which contradicts §3.1's "a gap of 3 semitones … allowed".

**Fix.** Make `steps` scale-aware ("adjacent degree of the bar's scale"), or limit CH7 in v1 to major ii–V–I charts.

### S9. Diagnosis: the rhythm matcher and the dispatch order are undefined (§7)

**The rhythm matcher runs on every site.** It runs after the note matcher (diagnose/index.ts:147–158: "the rhythm matcher (timed takes with a beat), on every site"). Switch drills are timed, so `subdivision-*`, `beat-offset` and so on would run on them.

**Precedence is not stated.** The spec does not give:
- the order between the new switch matcher and the rhythm matcher;
- whether a switch-matcher timeout blocks the rhythm fire, as the notes timeout does (:147);
- whether `noteMatcherScope` (notes.ts:264) is the right guard for the new slot.

**SW0's likeliest error has no case.** Starting on the root instead of degree *n* has no line (the generic `direction` / `key` matchers are out of scope).

**Fix.**
- Put the switch matcher in the notes slot, before rhythm, with the same timeout rule and a test.
- Add a `switch-start` G case, or declare it out of scope.

(This also depends on S1.)

**What holds.**
- Switch kinds are outside `noteMatcherScope`, which covers only family `scales` kind `scale`, plus arpeggios and k-sharm.
- `switch-stayed` / `switch-restart` as G is consistent with D3. Staying is easier, so D3-2 fails.

### S10. The quarters and free-time stages are not wired as described (§4.3, §5.5, D6)

- **Beats are not stretched.** `subDrill` (stages.ts:241–250) and `quartersDrill` (rubato.ts:66–75) stretch the **notes** only. `Drill.switches` (`beat`, `bar`) and `Drill.windows` (`beat`) are not scaled, so at the quarters stage the cue lane and the windows land at half their positions. "The switch flags ride on the notes" is true only for `ExpNote.sw`. Both functions must scale the new fields, and `switchMeasure.test.ts` should check them.
- **Free time has its own grader.** Free-time takes are graded by `analyzeFree` (rubato.ts, about :108), not `analyzeTake`. §5.1 only names `analyzeTake`. The `acc` gate in free time must be wired into `analyzeFree`, whose order-based alignment does support it.
- **No quarters stage for swing.** `hasQuarters` excludes swing (rubato.ts:41), so the swung CH rungs get no quarters stage. Free-rule rungs (CH6–CH10) are not rubato items at all. "Every rung starts rubato, then quarters" (D6) holds only for the SW and GSW/BSW rungs.
- **What holds:** the `hasRubato` claim. `!!drill.form` makes it a time drill (rubato.ts:33–37). The same line also treats `drill.click !== 'all'` (a thinned click) as a time drill, so the K visit must not set `drill.click`.

### S11. "next" versus "nearest" is the owner's product choice, but the spec decides it alone (§0 D3, §11 "Decided here")

The owner's request, quoted in RESEARCH-EXERCISE-GAPS-PIANO line 5, reads "continuing to the **nearest** note of the new scale". The spec makes **next** the technique default and lists that under "decided here (pedagogy, no owner question)".

The rules differ in a way the owner will hear. Under `next` a shared note is never repeated and the line never steps back. Under `nearest` the line may reverse.

**Fix.** Add Q8 with the recommendation. I agree with `next` for SW, for the reasons in §3: it is deterministic, it keeps the direction and it separates technique from the chord rungs. But this is the owner's call.

---

## Minor notes

1. **Citations.**
   - SPEC-SKILL-MAP is v6, not v5 (line 9). SPEC-DIAGNOSTIC is v12.3, not v12.2.
   - "rule 4 (§5.3)" in §3.1 means §5.7 rule 4.
   - "`subDrill` stretches every onset" is right for the key session, but the rubato quarters stage uses `quartersDrill`.
   - The `scales-19/21/22/24` prerequisites exist (topLadder.ts:88–91).
2. **Theory, Q3.** Harmonic minors a 5th apart change **3** notes, not "2–3": A vs E is D, F, G♯; A vs D is the same count.
3. **Theory, SW5.** In op 1, Dorian → harmonic minor changes 2 notes (6 → ♭6, ♭7 → 7). That is fine, but "the changed degree" is then plural. Writing C Phrygian in a C-major signature needs 4 accidentals a bar; consider the mode's own signature. Reuse `spellMode` / `modeCustom` (modeScales.ts:109, :150), which already spell one letter per degree.
4. **Existing neighbour.** `k-modes` `mode-par` (modeScales.ts:198, `familyRun`) is the restart form of SW5 (all modes on one root, each restarting). Name it as SW5's predecessor.
5. **Harris.**
   - HS1's 12-dominant cycle at 2 bars extends the verified "rules applied through a chain of dominants" on the rhythm-changes bridge (BARRY-HARRIS-METHOD line 1084). Flag the 12-key cycle and the continuity across the bar as our extension, as GSW3 does.
   - The existing `h16` op 0 (`H16_ROOTS[0] = [4,3,2,1]`, chromatic, generate.ts:3884–3887) is titled "the family of dominants", but BARRY-HARRIS-THEORY §2 defines the family as dominants a minor 3rd apart. This predates the spec. Send the owner the question, and build HS2 from §2's roots (minor 3rds), not `H16_ROOTS[0]`.
   - `opOf(s, 1)` clamps the h16 option (generate.ts:3942), and h16 is fixed at 1 bar a chord (`b0 = i * 4`). HS1 op 2 (2 bars) needs generator work, so P4 "S" is optimistic.
6. **Pentatonic over the blues** (Q4). The split is a convention, so flagging the disagreement is right. Major pentatonic of I over I and minor over IV / V is musically sound (C minor pentatonic gives F7 its ♭7 and G7 its ♯9 / ♭13).
7. **Verdict rule.** `acc = 1` is implied by a clean base verdict (all notes right), so the clean row is redundant.
8. **Hesitation threshold.** The base threshold is `1.5 × √tolK` (analyze.ts:603), not a flat 1.5×.
9. **Double counting.** The evenness glitch rule (`rel > 1.15` at thumb crossings, analyze.ts:605) can fire on the same switch note as `switch-wait`. Exclude one of them.
10. **Hesitation measurement.**
    - With 3–11 switches a take, the mean of `max(0, r − 1)` is noisy and biased upward. At 16ths, or on mic onsets (guitar/bass `detectOnsets`), timing jitter alone approaches 0.05–0.1.
    - Add a millisecond floor and calibrate per input (⚙, as the spec says).
    - Missed slots are recoverable: wrong pitches sit in `TakeMetrics.extras` with beats (analyze.ts:545, :1246). Say that the classifier reads `perNote` plus `extras`, because `perNote.played` is null for a wrong pitch (exact-pitch matching, analyze.ts:222–235).
11. **Block K details.**
    - K's content includes SW4 step / m3 / tritone pairs, which are not "neighbours a 5th up and down".
    - topLadder's `sec()` derives the block from the area (`BLOCK_OF.scales = 'A'`, topLadder.ts:65–69), so K rows need an explicit `block: 'K'`.
    - Rows in the `scales` area also change that area's tier coverage and the key matrix cells (keyIndex.ts:469, keyMatrix). Say so.
12. **Tonality.** `rowAdmitsSpec` → `classifyOption` must classify every `k-switch` option (topTiers.test.ts:154 requires 0 unresolved). SW5 op 1 contains harmonic minor and may classify as minor, dropping it from major rows. Add tonality.ts to §6.6.
13. **Registries.**
    - `ladderAreas` TABLE: the `pos-*` kinds belong to the `g-switch` / `b-switch` rows only, and `'*-changes'` is not a valid key; list the three.
    - The glyphs also need drawings in `GLYPHS` (`GlyphKind = keyof typeof GLYPHS`, Glyph.tsx:2035), not only `FAMILY_GLYPH` entries.
14. **Guitar section.** On guitar, `g-scales` sits in **Improvisation** (courseSections.ts, guitar improv row) and Technique holds fretting, picking and legato. Decide whether `g-switch` follows the piano (Technique) or the guitar's own section logic.
15. **Level test.**
    - Rows carry **cumulative** placements (levelTest.ts:69–80), so the new rows need the full maps, not "places `k-switch`" alone.
    - Check `levelTestByDifficulty` ordering.
    - State which `vary` the test uses.
16. **Bass numbering.** The rungs skip BSW2, so `b-switch-3` would be BSW3 only if level 3 exists. Number the levels, not the rungs.
17. **Tiers.** `owner:SW-T` needs an owner-signed entry in docs/AUDIT-CONTENT-TIERS.md, which does not exist yet. SM-MAP-4 will block phase 2b until it does. Note the dependency in §10.
18. **Daily allocation.** Keep K's share at `SHARE.rot` and avoid new day rules. Then SPEC-DAILY-ALLOCATION can absorb K as one candidate (see S2).
19. **Tests to add.**
    - Rotation frequency with K gated and with K mastered.
    - Spelling seams (S5).
    - `vary` in the diagnosis cache key (S4).
    - `switches` / `windows` scaled at the quarters stage (S10).
    - A tell note in every segment (S1).
    - Tonality classification.
    - Guitar mic octave folding against the window (S3).

---

## The 7 open questions

| # | My view |
|---|---|
| Q1 | **A 4th block: yes**, but only with S2's fix (rotate over the available blocks). Without it, the fall-through doubles one block and the claimed C/D/E frequency is false. Keep the mechanism easy for SPEC-DAILY-ALLOCATION to absorb. |
| Q2 | **Yes at 2 bars, T7, Track B.** The R2 title "Running the Four Related Dominant 7th Scales into Each-Other" is verified. Build it on the minor-3rd family (BARRY-HARRIS-THEORY §2), not on `H16_ROOTS[0]`, which is chromatic. Ask the owner about h16 op 0's "family" title at the same time. |
| Q3 | **Leave minor out of v1: agree.** Correct the note count to 3. When minor comes, harmonic minors a 5th apart fit T4. |
| Q4 | **Agree.** Major over I, minor over IV and V, with the brief naming the other habit. The written op 0 teaches one convention, which is fine. |
| Q5 | **Accept the tiers as SW-T**, but record the dependency: SM-MAP-4 blocks until AUDIT-CONTENT-TIERS lists SW-T with the owner's sign-off date. |
| Q6 | **Agree.** Build them flagged as transferred. This is pedagogy transfer, not theory, so the only-verified-theory rule is not touched. |
| Q7 | **New families: agree** (D13, and the path needs its own units and glyphs). Settle the guitar section placement (minor 14) and the `ladderAreas` rows (minor 13). |
| Q8 (new) | **Next versus nearest** for the SW rungs (S11). I recommend `next`, but the owner asked for "nearest". |
