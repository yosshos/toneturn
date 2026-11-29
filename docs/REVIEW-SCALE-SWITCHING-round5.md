# Review: SPEC-SCALE-SWITCHING v5, round 5 (2026-11-29)

**Reviewer.** An independent, spec-only review. I worked read-only against the working tree of `redesign-v2` (head `798fddaf`, uncommitted `src` edits). Every citation I checked still sits at the stated line.

**Method.**
- I read v5 in full, with round 4 and the §12 v5 entry.
- I re-ran the v5 probes `sw5/spell5.mjs`, `hs3line5c.mjs` and `rot5.mjs`. They give the figures §2.1 and §6.1 quote: 0 roots over 6 accidentals; 0 spans without an approach and 0 notes out of scale; 0 flips, 0 empty visit 2s and 0 unstable rebuilds.
- I wrote my own probes in the scratchpad folder `sw6/`, outside the repo:
  - `spell6.mjs`: the m6 roots by `MINOR_NAMES` and the notes of each 8-note scale, in 12 tonics.
  - `appr6.mjs`: the span ending under the two literal readings of the §2.1 text, over 3 ranges.
  - `rot6.mjs`: rule (1) evaluated on `chosenR` the way `keyLadderPicks` builds it, with `justPassed` modelled.
  - `paths6.mjs`: a copy of `nextStep` / `recordTake` on the 15-row `LINES`.
- I read the code behind the new claims:
  - `keyLadderPicks` and `justPassed` (keyIndex.ts:752, :860);
  - `openKeyRungs` tier filter (:589);
  - `applyTake` (ladder.ts:108–136) and the Drills.tsx stage, rubato-only and level-test paths;
  - `classifyOption` (tonality.ts:130–175);
  - the `LINES` rows and `Rung` (levelTest.ts:14–21, :63, :214–232);
  - the search (levelTest.ts:685–745);
  - topLadder.ts:180–200;
  - RESEARCH-TOP-TIERS line 473.

## Verdict: **NOT CLEAN**

U1, U2, U5 and U6 are resolved in substance, and U3 is resolved as decided. Two issues remain:
- **V1.** A narrow residue of U4. The sticky-day rule is defined on `chosenR`, which drops a rung passed today, so the K flip survives whenever K has a single rung in the key.
- **V2.** A tier and placement conflict that earlier rounds missed. `harris-16`, `-17`, `-18` and `-21`…`-24` are T8 in RESEARCH-TOP-TIERS and topLadder. HS1–HS3 sit at T6–T7 above them in the level numbering. So the new `harris: 29` placements credit T8 levels from T7 rows, which reverses the tier-aware 20 / 22 values the level test has today.

Both are local. V1 needs one sentence. V2 needs one decision, probably the coordinator's or the owner's (options below). The minor notes are all fixable in the text or in the build.

---

## Status of round 4

| Item | Status | Note |
|---|---|---|
| U1 spelling | **Resolved** for roots | `spell6.mjs`: 0 roots with a double accidental, at most 6, in all 12 tonics for HS3 and the twin. **But** the notes of G♯m6's scale, spelled by the spec's letter rule, contain F𝄪 (minor 1) |
| U2 in-scale approach | **Resolved** in substance | `appr6.mjs`, reading B (the rule `hs3line5c.mjs` implements): 0 failures and 0 notes out of scale in all ranges; leaps ≤ 5 semitones. The text admits a second reading with leaps up to an octave (minor 2). Musical judgment below |
| U3 HS3 tier | **Resolved as decided** (T7, the H-5 reason dropped) | It surfaces V2 |
| U4 rotation | **Mostly resolved** (V1) | The write condition is one rule and correct; merges resolve by rule (2); `rotLast` storage, absent value and write site are stated |
| U5 `vyN` sites | **Resolved** | Exactly two sites. The stage branch at Drills.tsx:2253 is after the rubato-only `return done(…)` (:2240). Every other take reaches `applyTake` once (Drills.tsx:2095, :3150, :3215; LickTrainer.tsx:194; EncoreRun.tsx:114), and no other code does `takes += 1` on an `ItemState`. One wiring detail: minor 5 |
| U6 `vary` tables | **Resolved** | Tables, order, SW2's default (degree 3) and the root-start skip are all defined. Gaps for GSW2 and for the CH kinds: minor 3–4 |
| Minor 1–17 | **All folded** | Checked one by one. The `harris-25` / `harris-18` prerequisites, the stale lists, the tonality order, the guards, the named `LINES` rows, emphasis, the cap, `hes` < 2, the `chg` denominator, the `menuFor` entry, "Again", `open` outside the key session, `rotLast`, the component order, the 8-note citation, the trace note and the header |

**Checked and confirmed.**
- **Tonality of every `h24-m6chain` option.** `classifyOption` returns at tonality.ts:142 on `d.tonic?.minor || sp.minor`, and at :152 on `sp.scale`, before `TONALITY_DECIDED` (:154). Take specs without `scale` or `minor`, and `tonic.minor` only on op 1 and 3. Then:
  - op 1 and 3 classify `minor` (:142);
  - op 0, 2, 4 and 5 reach their `major` entries (:154);
  - `LEX` (:156 onward) is never reached, so a title with "m6-dim" is harmless (minor 7).
  - Side effect, intended: `drillMinorOf` (ladder.ts:76) and `keyFacet` (keyFacet.ts:218) make op 1 and 3 minor-facet items.
- **The level-test search on 15 `LINES` rows** (`paths6.mjs`). `strandTakes(15)` = 5, every row 0–14 is offered on some path, and every `lo` from −1 to 14 is a possible result, so tests/levelTestPaths.test.ts stays satisfiable. The clean climb runs 1 → 7 → 11 (HS2) → 13 (`k-harrisline-25`) → 14. So `k-harrisline-25` is reached only after HS2 is clean, and its `harris: 29` adds no credit beyond HS3 that the HS2 row did not already give. The credit problem is in the HS rows themselves (V2).
- **Monotonicity.** The `harris` values along `LINES` become 2, 8, 8, 8, 10, 12, 14, 15, 15, 15, 29, 29, 29, 29: non-decreasing. `k-changes` from row 5 on is non-decreasing too.
- **The write condition.** It covers the second key and the merge with no flag. Abandoned sessions write nothing. A block served to a second key is not stamped, so it may be served again the next day. That is harmless.
- **The approach rule, musically** (BARRY-HARRIS-THEORY §4, §5, §8, §10):
  - Under the implemented reading, the approach is a D♭° tone or a chord tone. A D♭° tone resolving by half step into the next m6's chord tone is the dim-to-chord motion of §4 and §10 ("Harris's moves are all half steps", line 180). That is more idiomatic than h16's out-of-scale approach.
  - Chord tones stay on the beats (§5: "chord tones on the beats … with the dim's tones between them").
  - A skip of up to a 4th into the approach on the "and" of 4 is ordinary bebop practice. Nothing in the doc forbids it. §8 governs where extra notes fall, and every note here is already a scale tone, so no extra note is added.
  - Under reading B, about 40–48 % of HS3 spans approach the target from the far side: the line passes the target and comes back a half step. That is an approach from above, idiomatic and not a contradiction.
  - **No contradiction with the doc.** The only doc caveat in play, §5's "first a chording tool", is cited and answered by the `harris-18` / `harris-25` precedent.

---

## Substantive issues

### V1. Rule (1) tests `chosenR`, which drops a rung passed today, so K still flips when it has one rung in the key (SPEC:492, :494, :497)

**What the spec says.**
- Rule (1) keeps a block stamped today "while it has **any** candidate rung in this key (mastered rungs and rungs passed today included)".
- But "candidate rung" is defined in `avail` as the stages.ts:476 test on `p.chosenR`.

**What `chosenR` contains.**
- `keyLadderPicks` ranks `fresh = all.filter((b) => !justPassed(b.lvl, items, day))` and falls back to `all` only when nothing at all is fresh (keyIndex.ts:860–861).
- `justPassed` is true once every item of the rung is at its target and the last take was today (:752). One K climb that reaches the rung's target makes it true.

**When K has one rung, it drops out.**
- At T2 the only K rung is SW0. `openKeyRungs` filters rungs by `t >= r.min` (:589).
- At T3, SW1 and SW2 appear only when a partner side is open (`linkPrereqOf`).
- If that single rung is passed during the K take, the rebuild's `chosenR` has no K rung, rule (1) fails, rule (3) serves another block, and the round-4 U4 symptom returns.

**Probe.** `rot6.mjs`, 400 days: K flips on 36 of 182 K days with all keys at T2 and a 15 % chance per take of reaching the target; 27 of 243 at T2/T3; 17 of 273 at T3. `rot5.mjs` reports 0 only because it models K's candidates independently of `justPassed`.

**Fix (one sentence).** State one of these:
- Rule (1) tests the stamped block against the session's `all` rungs (before the `justPassed` filter and `per`). If its only rung was passed today, visit 2 keeps that rung as the visit already played. §1c still applies to every unstamped pick.
- Or `keyLadderPicks` exempts the stamped block's rung from `justPassed`.

Add a `keySessionLink` test: T2, K with SW0 only, SW0 reaches its target during the visit-2 take, the rebuild keeps K and SW0 as visit 2.

### V2. HS tiers sit below the T8 `harris` levels they follow, and `harris: 29` credits those T8 levels from T7 rows (SPEC:92–94, :545)

**The established tiers.**
- RESEARCH-TOP-TIERS line 473, from the owner-approved top-tiers plan, puts `harris-16` (the h16 chains), `-17`, `-18` and `-21`…`-24` (the pivot, continued) at **T8**, and `harris-15`, `-19`, `-20` at T7.
- topLadder.ts:196 and :200 carry the same values.

**The level test today is tier-aware.**
- `k-harrisline-25` (T7) places `harris: 20`: through the last T7 harris level, below the T8 pivots 21–24.
- `k-hlfast-1` (T8) places `harris: 22`.

**What v5 does.**
- HS1 is T6, HS2 and HS3 are T7.
- HS1's planner prerequisite is `harris-16` (T8), and the twin's is `harris-18` (T8). So a prerequisite sits one or two tiers above the rung that needs it. HS1 op 3 is one bar a chord with the half-step rules through 12 dominants, a superset of harris-16's task, yet two tiers lower.
- The HS2 and HS3 rows (T7) place `harris: 29`, and v5 lifts `k-harrisline-25` (T7) and `k-hlfast-1` to 29 for monotonicity. Placement credits every level below the start level (`testStart`, levelTest.ts:757–760).
- So a T7 pass now skips the T8 levels `harris-21`…`-24`, as well as `-16`…`-18`, which `harris: 20` already credited. That changes existing behaviour, and §6.5 does not state it.

**Root cause.** The `harris` level numbers are not in tier order (16–18 T8, 19–20 T7, 21–24 T8, 25–26 ≈ T6, then 27–29 at T6–T7), and a level-test value is a single number.

**Fix: choose one and state it.**
- **(a) HS1–HS3 at T8, beside `harris-16`.** Their HS rows go after `k-hlfast-1`, so the strand reads T7, T8, T8, T8. `k-harrisline-25` keeps `harris: 20` and `k-hlfast-1` keeps 22, which stays monotone and changes no existing row. HS3 stays "beside HS2", which honours U3's reasoning; only the shared tier moves. Speed inside the tier is a sub-band (SPEC-SKILL-MAP).
- **(b) Keep T6–T7 and renumber the `harris` family** (no users: memory no-active-users), so HS1–HS3 come before the T8 levels. The HS rows then place a value below 21, and `k-harrisline-25` stays at 20. This costs every `harris-2x` id and its references.
- **(c) Keep everything, and record in §6.5** that a T7 HS pass credits the T8 pivot levels 21–24, as a deliberate owner or coordinator decision (`owner:SW-T`).

I recommend (a). It also removes the prerequisite inversion. Whichever is chosen, re-state the §9 "level-test rows keep placement monotone" test against the chosen order.

---

## Minor notes

1. **G♯m6's scale spelling (SPEC:97).** "One letter per degree from that root name" cannot hold for an 8-note scale: the ♭6 and 6 share a letter, as in the doc's C D E♭ F G A♭ A B (BARRY-HARRIS-THEORY:92). Extended that way, G♯m6 reads G♯ A♯ B C♯ D♯ E E♯ **F𝄪**.
   - `spell6.mjs` finds this in HS3 in C, E♭, F♯ and A, and in every twin: 17 scale notes, in C, the headline key.
   - Fix: write the scale as 1 2 ♭3 4 5 ♭6 6 7, with the 7th (the dim a half step under the root) spelled by the root's own letter minus one unless that needs a double accidental. In that case use its plain name (G for G♯m6).
   - Extend the §9 row from "roots" to "every written note: ≤ 1 accidental of one kind, no double accidental".
2. **The span-ending text has two readings (SPEC:99).** "The next-chord tone nearest the beat-4 note … whose half-step neighbour lies in the current scale on that side":
   - Read as "approached from the near side" (reading A in `appr6.mjs`), it gives leaps of 6–12 semitones into the approach in 10–25 % of spans (an octave in op 0 and the twin).
   - The quoted "skip of at most a 4th" holds only for the rule `hs3line5c.mjs` implements: the nearest in-scale approach beyond the beat-4 note in the direction of travel, ≠ that note, on either side of its target, with targets searched within 6 semitones, then a turn.
   - State that rule exactly, and add: the next span's direction is `sign(target − approach)`, and the HS line range (the probe uses MIDI 55–86).
   - Optional: prefer a near-side approach when it lies within a 3rd. The number of far-side approaches (about 40–48 %) then falls, and the leaps stay ≤ a 4th.
3. **GSW2's draw table (SPEC:190, :298).** "Degree 3–6" is derived from piano's `lo` = tonic. In a CAGED window `lo` is not the tonic. The legal starts are indices 2 … W − 10 from `lo` (3 starts at W = 14, 5 at W = 16), and their degrees depend on the window. Define `sw-updown`'s table per window, or keep GSW2 to the starts that fit, and give its N.
4. **Which CH kinds have a table (SPEC:298, :318).** "CH rungs: start tone × direction" cannot apply to CH1 / CH2 (fixed at the root by definition) or to the free R rungs (CH6–CH10, no written line). Name the kinds: `ch-shapes`?, `ch-river` and `ch-arps`, with their GCH / BCH twins. Say whether BCH2 op 0 (a real switch) has a table.
5. **`applyTake` does not see the kind (SPEC:301).** Its signature is `(state, metrics, bpm, at, settings, opts)` (ladder.ts:108). "Only for kinds that have a draw table" needs an `opts.vary` flag (or the spec) from the five callers.
6. **`LINES` row arguments (SPEC:544–545).** `r(level, key, places, spec?)` (levelTest.ts:63): the second argument is the **key** and the option is chosen by `spec`, a spec index. "`harris-28` op 4" means `spec` 0 if the level's specs are [op 4, op 5]. Give each new row its key and spec index, as the `HANDS` row does ("key 7").
7. **Lexicon remark (SPEC:563).** `LEX` also matches "m6-dim" and "minor 6th-dim" (tonality.ts:45). This is harmless, since the decided entries return first at :154, but the stated reason ("titles avoid 'minor 6ths'") is not the operative one. Say that the decided entries make the title irrelevant.
8. **HS key signature.** op 1 and 3 carry `tonic.minor`, and the twin crosses 12 minor roots. State "no signature, every alteration written", as for SW4 pairs and the cycles (§3.6), so op 1 does not show C minor's three flats over a G♯m6 line.
9. **The second key's block is not stamped (SPEC:498).** It may be served again the next day: 1 extra visit, harmless. One sentence would stop a reader from reading it as starvation.
10. **`rotLast` home (SPEC:496).** Name the actual record and file of "the synced practice-settings blob beside the key-session progress". Device-local versus synced matters (memory: device-settings).

---

## Verified as stated (no action)

- `MINOR_NAMES` (generate.ts:95), `km` (:3938), `six-dim-m` (:74), `harris-18` (:6355), `harris-25` (:6366).
- `ksTake` (keyCoach.ts:677).
- `LINES` rows `k-bebop-1` (levelTest.ts:220), `k-harrisline-25` `harris: 20` (:231), `k-hlfast-1` `harris: 22` (:232); emphasis (:247); the `testStart` cap (:757–760).
- `classifyOption` order (tonality.ts:136, :142, :152, :154).
- `comfortKey` / `comfortOfId` (stages.ts:109–114) as described.
- `ROTATION` (:412) and the loop (:473–482).
- `withStageTake` / `oneFree` (Drills.tsx:2253), the rubato-only `done` (:2240 → :2022 → :2095).
- The level-test `applyTake` (:3150).
- `takes += 1` (ladder.ts:136) is the only `ItemState.takes` increment.

## Open questions

| # | My view |
|---|---|
| Q1–Q7 | Agree as written |
| New | V2's choice of (a), (b) or (c) is the one point that may need the owner, since `owner:SW-T` signs the HS tiers |
