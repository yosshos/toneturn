# Review round 13: SPEC-DIAGNOSTIC-FEEDBACK v12.1 (the exact-match fast path, §5.5 F1–F10)

I reviewed v12.1 (uncommitted in the working tree) against `redesign-v2` HEAD f3c61db7. The scope is §5.5 and how it touches the rest of the spec: R3, R6, R9, §5.3, §6.1, §9, the `diag-fast-path` row (a)–(s), the 1b′ row and the change log.

**Verdict: NOT CLEAN.** There are 3 substantive issues and 11 minor notes. All four of round 12's substantive issues are resolved as they were stated. S1 and S2 below are new ways to fire falsely that F8, as worded, does not cover. S3 is a side effect of the sink table's answer to round 12's minor note 6.

**Method.** I ran a throwaway vitest probe (in the scratchpad, not committed). It used the real `generate`, `candidates`, `subDrill`, `align` and `analyzeTake`, and implemented F1–F6 and F8 as written:
- F3 as `D ≤ 0.15`;
- F4 from `perNote` (exact pitch, and each played onset inside `[−1, beats + 1]` beats used once);
- F5 as no onset after the last expected onset + ½ beat;
- F6 as `e ≥ 0.05` with no pre-cap candidates;
- F8 as "the sibling's (beat, pitch) set equals one hand's part, or both hands' parts, of the intended drill shifted by ±12 or ±24".

The probe covered these families:
- scales: major and harmonic minor;
- `arp-triad`;
- the k-sharm forms `hl-3b`, `hl-3t`, `hl-ta`, `hl-tb`, `hl-7a`, `hl-7b`;
- keys A, C, F♯ and B♭; hands R, L and RL; 1–3 octaves; parallel, contrary and tenth.

That gives 2408 (intended, sibling) pairs. For each pair I tested five kinds of take:
1. a perfect take of the sibling;
2. the sibling shifted ±12 or ±24;
3. the first 60 % and 80 % of the sibling;
4. one hand of an RL sibling only;
5. the intended item with the whole take, or one hand, shifted ±12 or ±24.

I also ran a separate set of previous-item takes.

---

## Round 12: resolved

| Round 12 | v12.1 | Status |
|---|---|---|
| S1: register is not hand | F8 (l.449–453), rows (l), (e) | **Resolved as stated.** In the probe, all 128 `hands-other` pairs and 168 of the 200 `hands-missing` pairs stop at F8. No whole-take octave shift (a keyboard shift, or a mic octave error) fires. The remaining gaps are S1 and S2 below. |
| S2: chord-set siblings are not exclusive | F3 pinned (l.437–439) and F4 exactness (l.440–442), rows (k), (m) | Resolved. |
| S3: `toCell` sounding | Behaviour 4 (l.480), the fallback (l.486–487), row (r) | Resolved. Contradictions elsewhere are in minor notes 1–2. |
| S4: unreachable G examples | F6a (l.445), the G list (l.468–474), row (f) | Resolved. Broken played for block fires G (144 pairs), and so does a non-previous key. |
| Minor notes 1–10 | F7, F2 `opts`, F6b, F5, F10, the sink table, rows (k)–(s), the per-sibling cap, the challenge note, V16's place | All addressed. Note 6 led to S3 below. |

---

## Substantive issues

### S1. A previous item that changes hand is register-decided too, and F8 does not catch it

F8 (l.449) excludes a sibling only when **its notes** equal an octave transposition of a part of the **intended** drill. The previous item is the candidate pushed first (`notes.ts:473-480`). When it differs from the intended item in hands **and** another axis (octaves, key or kind), it is no transposition of the intended item, so F8 lets it through. MIDI still cannot tell which hand played it.

**Probe:** 20 of 20 such rows fire the fast path, as `previous-item`, class **void**. The line is "You played the last exercise (left hand)." The sibling is credited. Examples, over keys A, C, D and G:
- intended `scales:scale:9:R:o2`, previous `…:L:o1`;
- intended `…:R:o1`, previous `…:L:o2`;
- intended `…:L:o2`, previous `…:R:o1`;
- intended `…:R:o2`, previous `scales:scale:4:L:o2` (another key);
- intended `…:R:o2`, previous `arpeggios:arp-triad:9:L:o2`.

This is round 12's S1 again: an L item credited for a take the right hand may have played, plus a void and a hand-naming line. It can be reached easily. In a key session or list run the previous item is often the other hand's version of the same key (`diagPrev` ← `playedFull`, `Drills.tsx:2150`).

**Fix.** Widen F8 from content to hand. **No fast path when the sibling is a single-hand drill and `'hands' ∈ axisDiff(intended, sibling)`, unless the intended item is RL and F8's transposition test fails.** That covers `hands-other` and every previous item that changes R↔L or RL→one hand. The R-only `hands-missing` siblings that F8 already allows (contrary, `hl-tb` / `hl-7b`) keep firing.

Add a row (l′): intended R 2 octaves, previous L 1 octave, a perfect L-1-octave take: no fast path, no void, no credit.

### S2. One hand an octave off on a tenths (or sixths) item is "thirds" (or "sixths"); F8 tests only a shifted part alone

F8's wording is "the sibling's notes equal an octave transposition of a part of the intended drill: either hand's part, or both hands". That reads as the sibling being **the shifted part alone**. A different register slip produces a real sibling: **the intended item with one hand shifted and the other left as written.**

**The generator.** Tenths = `oR = 2` over `tL = base − 12`. Thirds = both hands from `pitchIn(key, 44)`, with R two degrees up. Sixths = `oL = 2` (`generate.ts:588-599`). An octave down on the R hand of a tenths item gives exactly the thirds item, in every key where `pitchIn(key, 44) = base − 12`.

**Probe:** 15 rows fire `apart`, class **void**:
- tenths o1, o2 and o3 in A, C, F♯ and B♭, with the R hand −12 (or the L hand +12) → **thirds**;
- F♯ o2 and o3 with the R hand −24 → **sixths**.

Each fires the line "You played in thirds. This one is tenths.", a minimal void, and a `sideLog` credit to the thirds item.

**Why it matters.** The repo's own synthetic-slip model already treats "one hand an octave off" as a sloppy take **of the intended item** (`tests/diagGen.ts:40`, `:80`, slip `hand-octave`). So the fast path would turn a modelled slip into a void plus a credit, with no calibration. That is the kind of case F8 exists to exclude ("register alone decides").

**Fix.** Extend F8's test with a third form. No fast path when the sibling's (beat, pitch) set equals the intended item's set with **one hand's part shifted by ±12 or ±24 and the other unchanged**. Hand labels are ignored, as in `analyzeTake`. Add a row: tenths with the R hand −12 gives no fast path; the take stays on the matcher path, where `apart` is shadow-calibrated.

### S3. Setting `playedFull` to the sibling makes the next item's "previous item" a sibling that was never presented: false lines, and G turned into V

The sink table (l.500) sets `playedSpec` / `playedFull` to the **sibling's** spec. `playedFull` is what the next item's diagnosis takes as its previous item (`Drills.tsx:1959`, `:2150` `diagPrev`). Two consequences:
1. **False line.** On the next item, a take matching that sibling becomes `previous-item` with the line "You played the last exercise (…)" (§6.2 l.583). The last *exercise* was the intended item; the sibling was only what the learner played.
2. **G becomes V.** `key`, `relative`, `hands-missing` and `octaves-fewer` are V\* on "the previous item" (§4 l.246–251, `notes.ts:730-737`). Take a learner who plays E major on an A item. That is a non-previous key, so G (graded, a miss), and it records `playedFull = E`. On the next A item they play E again, and it now matches "the previous item's key", so it is a void with no miss. A learner who keeps making the same G-class error gets voids from the second item on. That contradicts §4's "any other transposition is G", and the matcher's G8 prior was never calibrated on that meaning of "previous".

**Fix.** Keep `playedFull` (the diagnosis's previous item) as the **intended** item: the exercise that was presented. If wanted, set only `playedSpec` (the Rule B1 brief axis diff, `briefPrev`) to the sibling, since the brief should contrast with what was actually played. State this in the sink table, and add a row: after a fast-path G take in a non-previous key, the same key on the next item is still G.

---

## Minor notes

1. **R3 and `diag-sounding` contradict §5.5's `toCell` sounding in 1b′.**
   - R3's Phase 1b bullet (l.296) says a gate pass marks only the intended cell, with `toCell` in the trace only. R3 says `store.markSound` comes "from Phase 1c" (l.297).
   - `diag-sounding` (l.737) asserts "In 1b … `toCell` is in the trace only".
   - Add "except the fast path (§5.5), which sounds `toCell` from 1b′" in both places.
2. **The looked mark on a level-test G take.** l.482 sets the looked mark on a level-test fast-path take, which is graded + line. §6.1 (l.554) says "a graded + line take without Show me never sets it". It is harmless, because the take writes `takes` through `applyTake` anyway, but say which rule wins, or drop it from l.482.
3. **Credit for the G class.** Behaviour 3 (l.479) and "Credit now" (l.520–525) do not limit credit to the void class. R6 (l.303, "applies to a void") and R6(i) (l.331, "never for graded + line") do. Write "void class only" in §5.5.
4. **Single-hand siblings get ids that are not in the catalogue.** `candidates()` builds hand siblings as `{ ...I, hands }` (`notes.ts:493`), and `itemIdOf` keeps `motion` (`generate.ts:397`).
   - So the R-only sibling of a contrary item is `scales:scale:9:R:contrary:o1`. The probe found the fast path firing to `…:R:contrary:o1`, `…:L:tenth:o1` and `hl-tb:…:R:o1`. No real item has the first two ids, so they never have an `ItemState`, and R6 silently drops their credit.
   - Either canonicalise the credit target (drop `motion` for one hand), or state that these cases get a line and void only, and give row (p) such an example.
4b. **Identical-content items.** `hl-3t` RL and R generate the same notes (`harmLadder.ts:466-480` adds no LH for `3t`), so content de-duplication (`notes.ts:456`) keeps whichever is pushed first. Credit can then land on the other of two catalogue items. Say how a shared content hash picks its credit target: the one with an `ItemState`, or none.
5. **F4's data source.** "Needed in 1b′" (l.532) puts F3–F5 on `matchNotes`' cluster alignment, which has 60 ms clusters and no window. F4 can only be checked from the re-grade itself:
   - `TakeMetrics.perNote[].played` must be exact pitch, with each played object used once except unison twins;
   - the played notes inside `analyzeTake`'s window `[−1, beats + 1]` beats must all be used.

   Name that source. That is how the probe implemented it, and it works.
6. **F5's "window" is undefined.** Is it the last expected onset, `beats`, or `analyzeTake`'s `beats + 1`? With `beats + 1` + ½ beat, the tail is 1.5 beats. Define it as the last expected onset + ½ beat at `clickBpm`, in `subDrill(sibling, per)` beats. Also say whether onsets before −1 beat (count-in noodling, which `analyzeTake` ignores) block the fast path.
7. **The piano mic's chord path is score-informed.** For drills with `chordId` (`hl-tb` / `hl-7b`), `DrillTake` builds the played notes with `scoreInformedNotes(intended drill, …)` (`DrillTake.tsx:1077`, `:1299-1301`; `pianoMic.ts:43-86`).
   - Pitches are emitted at the **intended** octave and onsets at its attack times, and a single note falls back to the intended pitch on a chroma match.
   - So the "notes" are conditioned on the intended item, and V16's "nothing is inferred" does not hold. F7 still lets `octaves-*` through on single-hand block items.
   - I found no firing case, but the premise fails. Exclude score-informed mic takes from the fast path in F7.
8. **`octaveShift` precedence.** `analyzeTake` already says "your keyboard may be shifted" (`m.octaveShift`, `analyze.ts:1190-1208`, and `OctaveFix` in the level test). Whole-take shifts never pass F8 (probe: 0 fires), but state that the fast path is skipped when `m.octaveShift` is defined, so the two messages can never compete.
9. **`kind` siblings that also drop a hand.** For an RL scale, the k-sharm kind siblings are R-only (`notes.ts:501`). The probe fires `kind`, class void, with the line "broken thirds … the scale", which does not mention the missing LH. This comes from the matcher, but on the fast path it is live without calibration. Accept it and say so, or require `axes === 1` for fast-path voids, with two-axis cases going graded + line.
10. **Test rows.** Add rows for S1 (l′), S2 and S3, plus:
    - a contrary R-only fast path whose credit target has no state (note 4);
    - the `octaveShift` skip (note 8);
    - a score-informed mic take gets no fast path (note 7).

    Row (e) should also name an `octaves-fewer` mic take that **does** qualify.
11. **Cosmetic.** The status line still says "Citations are re-anchored to … f8ea1770", while §5.5 cites f3c61db7. Unify them.

---

## Verified as stated

- **Prefixes and time.** No partial take (60 % or 80 % of any sibling) fires, and no whole-take octave shift fires (keyboard shift, or a consistent mic octave error), across all 2408 pairs. The F5 tail is not needed for any phase-1 pair the probe found. It stays as a guard against noodling.
- **The exactness rule.** Under F4 as implemented above, the `hl-tb` / `hl-7b` R-only siblings fire only with exact pitches, so chord-set absorption is ruled out. In pitch mode `analyzeTake` already counts extras inside the window as wrong (`analyze.ts:282-288`, `accClean` needs `wrong === 0`, `:1157`), so F4 adds only the chord-set and unison-twin cases.
- **The minimal void is still safe** under the conditions stated (no due-check machinery before H2 step 1; R7; the per-sibling cap; the fallback). S1–S3 limit *when* it fires; they do not break the void itself.
- **F2's tempo units.** `subDrill` re-times by the sibling's own `notesPerBeat` (`stages.ts:241-252`), and `clickBpmOf` (`diagnose/index.ts:114`) is the click tempo. This is consistent with R6(a).
- **F10's sites.** The level-test strand's `done` (`Drills.tsx:3071-3082`) already runs `levelDiag`, and `ProbeTake` passes the played notes (`:3182`). It does not pass frames or pedal events, so on the mic F2 runs without the `opts` there, which falls under F2's own skip.
