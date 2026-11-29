# Review: SPEC-SCALE-SWITCHING v2, round 2 (2026-11-29)

**Reviewer.** An independent, spec-only review. I worked read-only against `redesign-v2` at `59253b7c` (one doc commit after `061d9acc`; no code changed in between).

**Method.**
- I read the spec v2 in full, together with round 1 and its §12 change log.
- I checked each claim named in the brief against the code.
- I extended round 1's probe into a new scratchpad script (`sw2/r2.test.ts`, outside the repo). It runs the v2 `next` rule with the look-ahead turn and a stay line built under the same rule from the same state. The sweep covers 12 keys × 7 start degrees × 2 directions, every v1 partner and cycle, SW5 op 0–2, SW6, guitar and bass windows, the cycle seams and the partner spelling by letter. A second probe ran `classifyOption` on h16 and rh-chains. `sw2/rot.mjs` simulates the block-K rotation.

## Verdict: **NOT CLEAN**

Round 1 is largely answered. S3, S7, S9 and S10 are resolved. S1, S4, S5, S6 and S8 are resolved for the piano SW rungs: the simulation found a tell note in every one of about 16,000 piano switches. Seven issues remain or are new:
- Two break a central claim: N1 (the CH and BCH "+S" rungs have no tell at all) and N2 (the new rotation formula starves blocks).
- N3 (`vary` is frozen through the rubato stages, and its trace is lost) undoes part of S4.
- The other four are local.

---

## Status of round 1

| Item | Status | Note |
|---|---|---|
| S1 tell note | **Resolved for piano SW** | 0 switches without a tell in every piano form (table below). Fails on the chord rungs (N1) and the bass guarantee is unsound (N4) |
| S2 block K | **Partly** | "Available blocks" and "mastered" are defined, but `dayNo % avail.length` breaks when `avail` changes (N2) |
| S3 position | Resolved | Self-check, MIDI advice only, GP2 op 2 dropped |
| S4 `vary` plumbing | **Partly** | Default, cache key, comfortKey and plan cache are fine. Stage takes do not advance the draw, and the trace version is clobbered (N3) |
| S5 spelling | **Partly** | Letter spelling is right. The "exactly one seam" and "at most one in a pair" claims are false (N5) |
| S6 continuation cases | Resolved | SW2 N is overstated (minor 13) |
| S7 nearest bounds | Resolved | |
| S8 RC1 | Resolved | It also admits pentatonic 3rds (minor 12) |
| S9 diagnosis dispatch | Resolved | Small hand-off gap (minor 8) |
| S10 stages | Resolved | K visits have no quarters stage (minor 9) |
| S11 next vs nearest | Resolved by coordinator decision | See minor 18 |
| Minor 1–19 | Folded | Note 1 has gone stale again (minor 1). Note 15 is half-done (N7) |

**Simulation (v2 rule, tell = first note where the new line and the same-rule stay line differ).**

| Form | Switches | No tell | First 2 notes differ |
|---|---|---|---|
| SW1 5th up / 5th down | 1176 / 1176 | 0 / 0 | 8.2 % / 57.1 % |
| SW4 pairs: step, m3, tritone | 1176 each | 0 | 81.6 %, 88.8 %, 100 % |
| SW3 2-bar, 4ths / 5ths | 1848 each | 0 | 37.7 % / 33.8 % |
| SW4 1-bar, 4ths / 5ths | 1848 each | 0 | 33.8 % / 35.7 % |
| SW6 4 octaves, 16ths, base `pitchIn(key, 43)` | 1848 | 0 | 37.0 % |
| SW5 op 0 / 1 / 2 | 840 / 1176 / 840 | 0 | 42.9 / 57.1 / 48.6 % |
| GSW1 guitar window (6 strings × 5 frets) | 1176 | 0 | 35.5 % |
| BSW1 bass window (4 × 5) | 1176 | 0, but **266 look-ahead turns with < 7 notes either way** | 35.1 % |
| CH4 op 0, chord scales from `MENUS` | — | **every switch** (identical pitch sets) | — |

---

## Substantive issues

### N1. The chord-rung "+S" switches have no tell note: Dorian, Mixolydian and Ionian of one ii–V–I are one pitch set (§2.1 CH4, §2.2 GCH5, §2.3 BCH2, §3.3, §3.4)

**What the code does.**
- CH2 / CH4 take each chord's scale from `menuFor` (rotation.ts:305). The default entries are `ii: dorian`, `V-maj: mixolydian` and `I: ionian` (rotation.ts:221, :223, :239).
- For Dm7–G7–Cmaj7 these are D Dorian, G Mixolydian and C Ionian. The probe gives `0,2,4,5,7,9,11` for all three.

**Effect.**
- The new line and the stay line are identical at every change of CH4 op 0 and op 1.
- In op 2 (ii–Vs down in whole steps) every ii → V change is the same kind of non-switch.
- BCH2's I–vi–ii–V stage lies inside one key. Only the key changes in its "ii–V–I in 12 keys" step, and only its Dorian ↔ Mixolydian step on one root, move a pitch class.
- §3.3's guarantee ("the lines must differ inside it") assumes S_B ≠ S_A. The generator is told to "assert a tell in every segment … a draw that fails is a generator bug", so CH4 op 0 cannot be generated as specified. `acc`, `stayed`, `late` and `switch-stayed` are meaningless on these rungs.

**Fix.**
- Mark a switch (`Drill.switches`, the tell) only where the pitch-class set changes.
- On the chord rungs, measure the change by what *does* change:
  - the continuation at the bar note (`repeat`, `restart`, `turn`);
  - for CH4, a chord tone on the new chord's downbeat as the target. CH8's rule 6 already exists for this.
- Tag CH4 op 0–1, GCH5 and BCH2 step 2 "D + continuation" rather than "D+S".
- Recount the "≥ 5 switches" rule (§4.3) on the switches that remain, or drop it for CH rungs.
- Add a `switchTell.test.ts` row: "a segment whose set equals the previous one carries no switch".

### N2. `avail[dayNo % avail.length]` breaks when K's availability changes from day to day (§6.1 "Rotation", Q1, §9 keySessionLink)

**Why it changes.** K's availability depends on today's key:
- the gate reads the key's neighbours (`linkPrereqOf`);
- mastery is defined "in a key";
- `p.chosenR` is computed per root (stages.ts:453).

So `avail` has length 3 on some days and 4 on others, and the index jumps between the two moduli.

**Simulation (sw2/rot.mjs, 28 days).**
- K open on alternate days: `CDECCEEDCCEE…`. K gets **0** days, and D gets 5 against C's 12.
- K open in 6 of 12 rotating keys: C and E go up to 8 days unserved.

The spec's tests ("gated 12 days → 4 each", "open → 1 in 4") pass only while `avail` is constant, so they would not catch this.

**Fix.** Rotate with state, not with the modulo.
- Option 1: take the block least recently served (the last visit per block, from `rungWeekVisits` or the trace).
- Option 2: keep a rotation pointer that advances only over available blocks.

Add a test with availability alternating by day. This rotation is interim (DAILY-ALLOCATION v2 §7 retires it), but P2 ships it.

### N3. `vary` is frozen through the rubato stages, and its trace is lost on diagnosed and stage takes (§4.2, §5.5)

**a. The draw does not move.**
- `drawVary(itemId, takes, …)` reads `ItemState.takes`.
- Stage takes go through `withStageTake` (rubato.ts:62–66), which never increments `takes`. Only the timed update does (`s.takes += 1`, ladder.ts:136).
- A fresh item therefore plays **one line** for both clean free takes (`RUBATO_CLEAN` 2), the quarters take and the first timed take.
- This contradicts "no two consecutive takes repeat", and the free stage is exactly where a line could be learned by rote.

**b. The trace version is clobbered.**
- `withDiagTrace` returns `{ ...t, v: 5, … }` (storage/takeTraces.ts:82).
- Every diagnosed v6 trace is relabelled v5 while it carries `vy`. Any reader that gates `vy` on `v >= 6` misses it.

**c. Diagnosis-only records have no `vy`.**
- Stage takes, the level test, Licks and Encore keep a `DiagTrace` only (takeTraces.ts:88–98; Drills.tsx:2242 "stage takes keep no take trace").
- `DiagTrace` has no `vy`. "Level test: … logged" and "the label review regenerates from it" have nowhere to read the draw from.

**Fix.**
- Seed the draw from a counter that stage takes also advance, for example `takes + (rubato.free ?? 0) + (rubato.quarters ?? 0)`, or store a `vyN` on `ItemState`.
- Set `v: Math.max(t.v, 5)` in `withDiagTrace`.
- Add `vy?` to `DiagTrace`.
- Test: two successive free-stage takes draw different lines, and a diagnosed v6 trace stays v6.
- Existing readers are safe: `evidenceEligible` checks only `t.v < 4` (fingering/evidence.ts:43).

### N4. The look-ahead guarantee does not hold on bass windows (§3.1 pseudo-code and "Range, guitar / bass", §3.3 "Guarantee")

**The numbers.**
- A 4-string × 5-fret position spans 19 semitones and holds 12 notes of a major scale (probe).
- From the middle there are about 6 notes either way, fewer than |S| = 7. In BSW1, **266 of 1176** switches find fewer than 7 notes in both directions.

**What the spec leaves open.**
- The pseudo-code flips `d` and proceeds. The "first leg holds |S| notes" premise is then false, and `edge` is set although no edge was reached.
- In the probe, a tell still appeared in every segment. It came from the edge turn later in the 2-bar segment, so the measure survives, but the stated proof does not.
- "Every window holds ≥ 8 notes" is far too weak to support it.

**Fix.**
- When both sides are short, go toward the longer run.
- Define `edge` as "a turn at the switch", whatever the cause.
- Replace the proof with the generator's own assertion: build the stay line and require a difference.
- Test the bass and guitar windows across all frets.
- If a 1-bar bass cycle step is ever added, recheck it. BSW2 at 1 bar showed no short cases in the probe, but that is luck of the cycle, not a rule.

### N5. The seam rules are false for one start key per cycle direction, and for every fallback pair (§3.6, §9 switchGen)

**Cycles.**
- `MAJOR_NAMES` (generate.ts:94) has its only flat/sharp junction at G♭ | B.
- A 12-key cycle has 11 switches and does not return to its start.
- By 4ths from **B** (B E A D G C F B♭ E♭ A♭ D♭ G♭) and by 5ths from **G♭**, the probe finds **0 seams**. "Exactly one seam … whatever the start key" and its test would fail.

**Pairs.**
- The letter rule overflows for m3 from D♭ (F♭) and G♭ (B♭♭), and for the augmented 4th from D, E, A and B (G♯, A♯, D♯, E♯).
- The fallback makes "the switch a seam". A pair take alternates A B A B through 7 switches, so it has **7 seams**, not "at most one".

**Fix.**
- Cycles: say "at most one seam; none when the cycle starts on B by 4ths or on G♭ by 5ths".
- Pairs: avoid the fallback, so no pair ever has a seam:
  - tritone: spell it as a **diminished 5th** (letter + 4) when the augmented 4th overflows: D → A♭, E → B♭, A → E♭, B → F;
  - minor 3rd: D♭ → E (an augmented 2nd, letter + 1) and G♭ → A.

  Each of these keeps one letter per degree.

### N6. F1 misses a title, a second mislabelled chain, and a tonality side effect (§0 D9, §10 F1)

- **h16 op 0's title** is built in `harrisChromatic` at generate.ts:3961–3964, not at :3884–3887 (that is the data). The same wording sits in the comments at generate.ts:3883, :3927 and :6351.
- **k-reharm-6 op 1** (`rh-chains`, generate.ts:4945–4947; level generate.ts:6437, "Chains: ii–Vs by whole steps, the family of dominants") is the same chromatic chain, E7 E♭7 D7 D♭7 → C, titled "The family of dominants". It carries the same pre-existing error and F1 does not list it.
- **Tonality.**
  - The probe shows h16 op 0 and op 1 classify `major` via the "→ C6" tonic chord (tonality.ts:156–159), so retitling h16 is safe.
  - `rh-chains` op 1 classifies `neutral` **through the lexicon match "family of dominants"** (tonality.ts:44, :163). Retitling it changes or loses its class unless a `TONALITY_DECIDED['rh-chains:1']` entry is added.
- HS2's id (`harris-28`) and HS1's (`harris-27`) are free: the harris levels end at 26 (generate.ts), and no `harris-27/28` exists in src or docs.

**Fix.** List all five sites. Add rh-chains op 1 to F1 (retitle it "Dominants a half step apart: …"). Add the TONALITY_DECIDED entry and re-run topTiers.test.ts:154.

### N7. Level-test placement needs the new family on every later row of the strand, not only the new row (§6.5)

**How placement works.** It is taken from the highest passed row's map (`put(strand.rungs[s.lo].places, 0)`, levelTest.ts:752).

**The gap.**
- v2 says "each [new row] copies the full cumulative placement map of the row before it and adds its own family".
- Every **existing** later row must then carry the new family too: `k-indep-5`, `fingers-6`, `k-classic-6` … after `scales-5`, and likewise in LINES, G_LEAD and B_HANDS.
- Otherwise a player who passes a later row is placed at `k-switch` 1.

**Fix.** Say so, and add a levelTestCoverage assertion that placement is monotone along each strand.

---

## Minor notes

1. **Citations are stale.** On disk:
   - SPEC-DIAGNOSTIC-FEEDBACK is v12.4, not v12.3;
   - SPEC-DAILY-ALLOCATION is **v2**, not v1. Its §7 already reads "K (SCALE-SWITCHING SW rungs) inside Technique … its interim day-rotation is retired here", which matches D7;
   - SPEC-HOLISTIC-2 is v20, not v19.
2. **§3.3 table.** The "first 2 notes" numbers are round 1's v1 figures, not "v2 rule". Under v2: 5th up 8.2 %, 5th down 57.1 %, step 81.6 %, m3 88.8 %, tritone 100 %, cycles 34–38 %.
3. **`late` is almost never observable in 1-bar segments.** The B-only degree usually occurs once in 8 notes, so "B's later changed degree is right" cannot hold, and every late take is classed `stayed`. Both count for `switch-stayed`, but the coach line will say "stayed" for a late switch. Say so, or require 2-bar segments for `late`.
4. **Pass rule.** It is `PASS_TAKES` 3 on `PASS_DAYS` 2 (ladder.ts:31–46), not "≥ 2 clean counting takes". Distinct lines are very likely but not strict: takes k and k + N give the same line.
5. **Cross-device draws.** `mergeItem` takes `max(takes)` (storage/drillMerge.ts:76), so after offline use on two devices one draw repeats. This is harmless; state it.
6. **Fingering exclusion is mis-described.**
   - `ownFingering` only changes the per-note log's expected fingering (tendency.ts:500). Without `ownFingers`, it logs an empty expected fingering for every note.
   - The real exclusions are elsewhere: no `fs` is passed, and `xs` is absent because `k-switch` is not in `CLASSED_FAMILIES` (tendency.ts:220). `evidenceEligible` needs `fs` (evidence.ts:48).
   - Say "no `fs`; family outside `CLASSED_FAMILIES`" instead of relying on `ownFingering`.
7. **Cache key.** `'|' + (s.vary ?? '')` keeps "absent" and `0` apart, although they are the same line. Use `s.vary ?? 0`.
8. **Switch matcher outputs.**
   - It must hand `aI` / `dI` to `matchRhythm` (diagnose/index.ts:149), as `matchNotes` does.
   - The mic policy (`micShadow`) for guitar and bass switch cases is not stated.
9. **K visits are `run` rungs.**
   - They have `sub: false`, so the key session plays them at their own note values: free, then tempo, with **no quarters stage**. The "key-session quarters" row of §5.5 does not occur for K.
   - K rungs, mastered ones included, also enter the "other rungs" loop on long sessions (stages.ts:486–491; `keyLadderPicks` keeps s = 2 rungs). State that this is intended.
10. **Weekly coverage.** With K open, C, D and E fall from 2.33 to 1.75 rotation days a week, below `WEEK_VISITS` 2 (keyIndex.ts:710). The urgent-rung logic works only inside a block. Note it, or let DAILY-ALLOCATION absorb it.
11. **Hesitation.** The median over right switches hides a minority of long waits: a wait at 3 of 7 switches gives a median of 0 and no `switch-wait`. The base `1.5 × √tolK` rule catches real stops. A medium wait at under half the switches is never named. Consider the upper quartile, or "share of switches over the floor ≥ 50 %".
12. **RC1 wording.**
    - It also admits minor 3rds in the pentatonic chord-scales the rotation offers from tier 1 (`MENUS` I / ii / IV, rotation.ts:221–223). Say so.
    - Define "adjacent" as "no pitch of the bar's scale strictly between the two notes".
    - Inside the 8th of anticipation (§3.4), accept either chord's scale.
13. **SW2's distinct lines.** With `lo` = the tonic (`rhBase`) and the start window "2 steps above `lo` … 9 below `hi`", only degrees 3–6 can start. N = 4 × 2 × 2 = 16 in every key, not "16–28". "The lowest such pitch ≥ `lo`" contradicts the constraint for degrees 1, 2 and 7.
14. **SW5 prerequisites.** `scales-19/21/22/24` (Dorian, Mixolydian, Lydian, Phrygian) do not cover op 1's harmonic minor or op 2's Aeolian.
15. **HS1 / HS2.**
    - They share `comfortKey` `harris:h16-chains:R` with harris-16 (stages.ts:109). Extend the option rule to `h16-chains`.
    - HS1's final chord is unspecified (the 12-dominant cycle has to land somewhere).
    - HS2's order G7 B♭7 D♭7 E7 → C6 ends on the ♭9 relative. The descending order E7 D♭7 B♭7 G7 → C6 ends on V → I. This is a small owner-facing choice; both fit §2.
16. **Glyphs.** `poscue` is a kind, not a family. `FAMILY_GLYPH` (stepGlyphs.ts:7) maps families. Name the map that `poscue` goes in.
17. **Sections.** Cite the Technique rows: piano courseSections.ts:26, guitar :36, bass :44. Only the Improvisation rows are cited.
18. **next vs nearest.** v2 settles it by coordinator decision and drops round 1's Q8. The owner's words were "nearest". Keep a one-line FYI in §11 so the owner sees the reading before P0, even if no answer is needed.
19. **Tonality for HS.** The HS options (h16 op 2–4) are not in §6.6. h16 classifies through its "→ C6" title (probe), so HS1 needs a tonic chord in its title or a `TONALITY_DECIDED` entry.

---

## Verified as stated (no action)

- **Ranges.** `rhBase` (generate.ts:104). LH alone at `base − 24` (:623). SW6 `pitchIn(key, 43)` + 48 ≤ 102, LH ≥ 31.
- **Rubato and stages.**
  - `hasRubato` excludes `form` and a thinned click (rubato.ts:33–37). `hasQuarters` excludes swing (:41). `quartersDrill` (:66) and `subDrill` (stages.ts:241) stretch notes only.
  - Correction: improvisation is excluded through `freeAbove` and the callers, not by `hasRubato` itself. The comment at :32 is the only mention.
- **Measurement inputs.** `extras` with beats (analyze.ts:545, :1246). `ioiRatio` per note (:602, :854). Glitch rule `rel > 1.15` (:605).
- **Triplets.** `canTrip` needs `s.sub` (keyCoach.ts:696), so K run rungs never alternate triplets.
- **Diagnosis.**
  - `noteMatcherScope` (diagnose/notes.ts:264) excludes the switch kinds.
  - The notes timeout blocks rhythm (diagnose/index.ts:147).
  - The `gen()` key is `itemIdOf + tempo` (notes.ts:324).
  - `withDiagTrace` aside (N3), v4/v5 readers are unaffected by a v6 field.
- **Block K wiring.** `ROTATION` = C, D, E (stages.ts:412); the fall-through loop is stages.ts:473–480. `per` defaults to 1 (keyIndex.ts:846). `cadPrereqOf` is used at :828 (`ready`).
- **Harris.** HS2's roots match BARRY-HARRIS-THEORY §2 (G7, B♭7, D♭7, E7) and §9 (never inside one bar). `H16_ROOTS[0]` is chromatic. `opOf(s, 1)` clamps at generate.ts:3942.
- **Guitar / bass.** Position is honest: mic octave folding (guitarAnalyze.ts:217–226) and `offStringCount` advice (midiGuitar.ts:114).
- **Registries.** The `ladderAreas` row shape (`m`, `W`; ladderAreas.ts:21) and every cited registry line exist.

---

## Open questions

| # | My view |
|---|---|
| Q1 | **A 4th block: yes, but not with the modulo formula** (N2). Use least-recently-served. Under DAILY-ALLOCATION v2 §7 the question disappears, as the spec says. |
| Q2 | **Yes: 2 bars, Track B, T7, on the minor-3rd family.** Ask the owner one line on the order (minor 15). |
| Q3 | **Leave minor out of v1.** The 3-note count is right. |
| Q4 | **Agree:** major over I, minor over IV and V, with the other habit named. |
| Q5 | **Accept SW-T**, with the AUDIT-CONTENT-TIERS dependency as written. |
| Q6 | **Agree:** transferred and flagged. |
| Q7 | **Six families: agree.** Before P2: fix the glyph map for `poscue` (minor 16) and the level-test monotonicity (N7). |
