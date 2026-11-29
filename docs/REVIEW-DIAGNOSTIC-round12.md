# Review round 12: SPEC-DIAGNOSTIC-FEEDBACK v12 (the exact-match fast path, §5.5)

Reviewed against `redesign-v2` HEAD f3c61db7, with v12 uncommitted in the working tree. The scope is what v12 adds: V16, §5.5, the R6 exception, the §9 note, the `diag-fast-path` row, the 1b′ phase row and the change log, plus how they interact with the rest of v11.1.

**Verdict: NOT CLEAN.** There are 4 substantive issues and 10 minor notes.

**Method.** I read the code and also ran a throwaway probe (vitest, in the scratchpad, not committed). It used the real `generate`, `candidates`, `subDrill`, `align` and `analyzeTake` over the phase-1 families:
- scales (major and harmonic minor), `arp-triad`, and k-sharm `hl-3b`, `hl-3t`, `hl-ta`, `hl-tb`, `hl-7a`, `hl-7b`;
- hands R, L and RL; 1–4 octaves; and the RL motions.

That gave 898 (intended, sibling) pairs. For each pair I tested four kinds of take: a perfect take of the sibling, perfect-prefix takes, octave-shifted takes, and HT takes with a sloppy LH.

---

## Substantive issues

### S1. Register is not hand: `hands-other` (and register-ambiguous `hands-missing`) is not deterministic, yet it voids and credits

**The claim.** §5.5 "Why" says that a clean re-grade against a known drill "says what was played, and that is deterministic". That holds for **notes**, but not for **which hand played them**:
- The L-hand sibling is the R-hand content transposed one or two octaves down (`generate.ts:576`, `:623`, `:773`).
- `analyzeTake` matches exact pitch only (`analyze.ts:224-226`).

**What the probe found.**
- **Every single-hand scale and arpeggio item, played cleanly one or two octaves off, re-grades clean against the other-hand sibling.** That is 57 of 57 (item × shift) combinations. Each one is case `hands-other`, which has base class `void` with no condition (`notes.ts:403`). On the fast path that means:
  - the line "You played the left hand. This one is the right." (`lines.ts:140`), which is false when the right hand played in the wrong register;
  - a minimal void, so the register error is never recorded as a miss;
  - a **`sideLog` credit to the L item for a take played by the right hand.**
- **`hl-3t` RL o1 played with both hands an octave low** re-grades clean against the **L-only** sibling at D = 0.00, and the intended take is `not`. `oneVoiceOnly` is false, so the class is G, but the line shown live is "The left hand is missing… / You left out the right hand" while both hands played.
- **On the mic,** YIN octave errors make the same confusion possible without any register mistake by the learner.

**Why this matters.** This is easier-sibling farming of a new kind: credit lands on a **harder** item (usually the weak hand) for playing done by the strong hand. R7 allows 3 voids per intended item per day, and the same L item can also be credited from the RL item. H9's warm half needs 3 counted clean takes on 2 or more days. So two days of right-hand "L" takes fill the L item's warm half as soon as H2's evaluator starts reading `sideLog`. The matcher path has the same blind spot, but it is calibrated by labels. The fast path exists precisely to skip that calibration.

**Fix.**
1. In §5.5, list `hands-other` as **never a fast-path void and never credited**. Make it graded + line, or leave it on the matcher path, ideally with a register-neutral line ("That was an octave lower: the left hand's part").
2. More generally, give no fast-path credit (and no void) when the sibling's notes equal an octave transposition of a part of the intended drill. This covers `hands-other`, and the `hands-missing` / `hands-extra` takes whose verdict only register decides.
3. Add test rows:
   - an R scale played an octave low gives no void and no credit;
   - `hl-3t` RL with both hands an octave low gives no "hand missing" line.

### S2. "Clean" is not exclusive for chord-set siblings, so the D ≤ 0.15 prefilter carries correctness, not just cost

**The code.** In `analyzeTake`'s chord-set mode, every played note inside a chord's window becomes a member. Only notes whose pitch class is **not allowed** count as wrong (`analyze.ts:196-201`). The k-sharm block forms (`hl-tb`, `hl-7b`) are chord-set drills (`generate.ts:938-948`), so the other hand's notes, which use the same pitch classes, are absorbed silently.

**What the probe found** (all on MIDI):

| Take | Intended verdict | Re-grades clean against |
|---|---|---|
| `hl-tb` / `hl-7b` RL o2, LH 90 ms or 160 ms late | `not` | the **R-only** sibling (D 0.49) |
| `hl-tb` RL o2, LH drops 3 notes | `not` | the R-only sibling (D 0.22) |
| `hl-7b` RL o2, LH drops 3 notes | `almost` (so no fast path) | the R-only sibling (D 0.18) |
| `hl-tb` / `hl-7b` RL, a perfect R-only take | (failed) | **both** R (D 0.00) and L (D 0.46) |

**What follows.**
- The take is "exactly one clean" only because the prefilter hides the L sibling.
- The sloppy-LH takes are kept off the fast path only by D > 0.15. With a few more dropped LH notes they get under 0.15 and fire "The left hand is missing" live. That is G, because `oneVoiceOnly` is false, but it is an uncalibrated line.
- So F3's own wording is wrong: it is not just "Cost", and "a clean take has a near-zero D" is false (clean at D 0.46). The value is marked ⚙, so it could be raised.

**Fix.**
1. Recast F3 as a **correctness gate**: pinned, never raised, and uniqueness defined over the prefiltered set on purpose.
2. Add an exactness condition for the fast path: **every played onset inside the sibling's window is matched to one expected note**. That means no chord-set absorption, no extras, and the count of played notes in the window equals the sibling's distinct expected notes, allowing for unison twins.
3. Add test rows:
   - `hl-tb` RL o2 with the LH late, or with LH notes dropped, gets no fast path;
   - an R-only take on `hl-tb` RL fires only through the exactness rule.

### S3. The fast path does not sound `toCell`, and the H2 step 1 condition covers only the intended cell

**The gap.** The §5.5 sink table (spec l.475) writes the sounding mark for the **intended** cell only. But on this path the sibling was certainly played. This is exactly the certainty that R3 (l.293-297), §5.3 "sounding" (1) and §5.4(d) wait for before sounding `toCell` ("a case at the void stage's criteria… sounds `toCell`"; "a pending due check of `toCell`, sounded first by **any** gate-passing diagnosis… is a `void` skip").

**Effects today.** `fgDay.sounded` feeds `interimCold` (`Drills.tsx:1978`). A fingering take of the sibling's cell later that day is traced as **cold** although the cell is warm.

**Effects after H2 step 1.** The sibling's due check, taken later the same day, counts as a **cold** check on a warm cell. That is the warm-peak bias that the holistic audit flagged. The `sideLog` credit for the same take sits beside it.

**The condition text (l.453)** names only "a cell with a pending due check" for the void. It should also cover `toCell`'s pending check, under §5.4(d) and amendment items 2–3.

**Fix.**
1. For both void and G fast-path cases: `markSounded(toCell)` now, and `store.markSound(toCell)` (`lastSoundAt`, max) from 1b′.
2. Extend the H2 condition to `toCell`.
3. Extend the fallback too: if H2 step 1 lands without items 1–7 and **either** cell has a pending due check, the take is graded + line with no credit.
4. Add a test row.

### S4. F4 makes §5.5's G-class examples and test row (f) unreachable

**The conflict.** F4 excludes the pre-cap rules. Same-tonic mode and scale-type siblings exist **only** as pre-cap pitch-class siblings (`pcSiblings`, `notes.ts`; `candidates()` generates other keys only, `notes.ts:509-516`). That excludes every example §5.5 gives:
- `scale-type` and `mode` are pitch-class rule siblings;
- `direction` is up-only, which is not a drill;
- swing is a rhythm-matcher case with no sibling drill.

So row (f), "natural for harmonic minor is graded + line", cannot fire as F4 is written. The G-class cases that can actually be reached are:
- broken played for block (`hl-ta` for `hl-tb`);
- a transposition to a key that is neither the previous nor the rotation key;
- `hands-missing` or `octaves-fewer` when their V\* condition fails;
- a void case with small `e` (G9).

**Fix.** Pick one:
- **(a)** Admit the pitch-class siblings' generated specs as fast-path candidates. They are real drills, they always end G (base `graded`, plus G9), and uniqueness still applies.
- **(b)** Keep F4 and replace the examples and row (f) with broken-for-block and a non-previous-key transposition.

Option (b) is the smaller change.

---

## Minor notes

1. **F7 wording.** "Single-hand cases" should read `detectable(case, 'mic', ht).ok && !shadowOnly` (`cases.ts:96-97`):
   - `previous-item` is mic `partial`, so it is shadow-only on the mic;
   - `hands-missing`, `hands-extra` and `broken-block` are mic `no`;
   - with S1, `hands-other` is excluded too.
2. **F2's "opts exactly as graded" are not available at `done()`.** `DrillTake` grades with `pedal`, `softPedal` and RMS `frames` (`DrillTake.tsx:1306`). `onDone` passes only the `{t, hz}` frames (`:967`, `DiagLabel.tsx:8`), and no pedal events. Add the plumbing to "Needed in 1b′". Without it the re-grade is conservative (a sibling with a pedal goal fails), but the spec text overstates what it has.
3. **Inherit the matcher's `e < 0.05` skip** (`notes.ts:695`). Without it, a previous item that differs only by rhythm variant can re-grade clean. G9 keeps it G, but the line comes from `prevLabel`'s fallback ("the scale"), which is nonsense.
4. **Trailing notes.** `analyzeTake` ignores played notes after `(beats + 1)` beats (`analyze.ts:159`), so "clean" does not assert that the take ended. The matcher's up-only rule has `P.length ≤ clusters + 1` (`notes.ts:707`). Suggest: no onsets after the sibling's window. The probe found no time-prefix siblings in the phase-1 families (0 of 898), so only noodling after the end is affected.
5. **Level test scope.** F6 scopes 1b′ to `Drills.tsx` `done()`, but row (h) and the "level test is graded + line in 1b′" bullet need the fast path at the level-test strand's own `done` (`Drills.tsx:3071`, `ProbeTake :3182`). Say whether 1b′ runs there.
6. **Sink table omissions.**
   - It omits `lastPlayed.current` (the Encore "Keep this phrase" notes), `playedSpec` / `playedFull`, `setSel`, and whether `fgRecord` still sends the fast trace on calibration accounts.
   - `playedSpec` / `playedFull` matter because after a void they name the intended item as "played", though the sibling was played.
   - `fgDay` has no `looked` field or void counter today (`fgDay.ts:5-22`). Both are new fields; list them.
7. **Missing test rows**, beyond S1–S3:
   - after "Slower": void yes, credit no;
   - a sibling with no `ItemState`: void, no credit;
   - a key-session challenge or probe take: held by the void branch, no `ceil` written;
   - a pending due check (once H2 exists).

   Row (a) should also state that the contrary sibling has an `ItemState`.
8. **Credit fan-in.** One sibling can be credited from several intended items (for example the L item from the R item and from the RL item); R7 caps per intended item only. H9's 2-day rule limits the effect. State it, or cap side credits per sibling per day.
9. **Challenges.** On key-session challenge takes, a void writes no `ceil` (because `applyTake` is skipped), so the ceiling is deferred up to 3 times a day. State this in "Why a minimal void is safe" as intended.
10. **Cosmetic.** V16 sits between V14 and V15 in the decision table.

---

## Verified as stated

- **Order in `done()`.** The diagnosis runs before every sink (`Drills.tsx:1957-1958`). The `timed` flag excludes `drill.untimed`, `rubatoOnly` and the free stage. Quarters-stage and `rubatoOnly` takes go to `stageDone` (`:2164`, `:2459-2460`), never to `done()`. The key session's `done({ ...m, bpm })` (`:2461`) and `clickBpmOf` (`diagnose/index.ts:114`) agree, so F2 and row (j) hold.
- **Skipping `applyTake` / `onTake` / `count` / `setBpm`** removes every write to XP, the ladder, the planner, path stars, the key matrix (`cleanBpm`, `passLog`), `takeCounts` and the band tip. A void cannot pass or close an item.
- **`sideLog` can be written now.** The field does not exist yet: there are no hits for `sideLog`, `lastSoundAt` or `recordVoid` in `src`, so `itemPass` / `itemStatus` cannot read it. `mergeItem` copies unknown fields from the base only (`drillMerge.ts:74`), so the union is required, as the spec says. 60 entries is about 3–4 KB, well under the 32 KB per-state guard (`20261212000000_toneturn_drill_items_guard.sql:23`).
- **The H2 step 1 condition** is correct for the intended cell. The gap is `toCell` (S3).
- **The probe**, apart from the cases above:
  - every scale and arpeggio motion, octave, key and kind sibling of a perfect take re-grades clean and unique;
  - the intended verdict is `not` in every case except the chord-set block forms;
  - no partial take re-grades clean against a shorter sibling;
  - octave-shifted takes match only an other-hand sibling (S1).
