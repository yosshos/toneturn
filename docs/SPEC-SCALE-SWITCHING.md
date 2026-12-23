# Scale and position switching: one measured ladder per instrument (v6.1, 2026-11-29)
Doc status: canonical — its pin "DA v2" (Inputs) is stale: read it against SPEC-DAILY-ALLOCATION v15 (2026-11-30)

**Status.** Owner approved the build on 2026-11-29 as build item #1. v2 answered review round 1 (S1–S11, 19 minor notes). v3 answers round 2 (docs/REVIEW-SCALE-SWITCHING-round2.md: N1–N7, 19 minor notes) and the coordinator's decisions on it. Round 2's probes (`sw2/`) were re-run or extended to check the fixes (§12). **v3.1** applied the owner's answer to Q2 (HS2 in both orders; new rung HS3 on the family of minor 6ths). **v4** answered round 3 (R1–R8, 17 minor notes); its figures came from the reviewer's `sw3/` probes, which v4 did not itself re-run. **v5** answers round 4 (docs/REVIEW-SCALE-SWITCHING-round4.md: U1–U6, 17 minor notes) and the coordinator's decisions on it. For v5 the round-4 probes were re-run where the rules changed: new versions in the scratchpad `sw5/` (`spell5.mjs`, `hs3line5c.mjs`, `rot5.mjs`) model the v5 spelling, approach and rotation rules. **Round 6 (docs/REVIEW-SCALE-SWITCHING-round6.md) came back CLEAN; v6.1 folds its minor notes M1–M8 without another round.** **v6** answers round 5 (docs/REVIEW-SCALE-SWITCHING-round5.md: V1–V2, 10 minor notes) and the coordinator's decisions on it; the round-5 probes were re-run under the v6 rules as `sw7/rot7.mjs` (V1, with `justPassed` modelled) and `sw7/spell7.mjs` (every scale note) (§12). The build waits for an independent review round that comes back clean (memory: spec-review-until-clean). File:line references were checked against the **working tree** of `redesign-v2` (head `798fddaf`, with uncommitted local edits in `src`; the `src` citations still sit at the stated lines) on 2026-11-29.

**Inputs.**
- docs/RESEARCH-EXERCISE-GAPS-PIANO.md §1a, §3: ladder S0–S9.
- docs/RESEARCH-EXERCISE-GAPS-GUITAR-BASS.md: G1–G7, B1–B4, §4.
- docs/RESEARCH-EXERCISE-GAPS-EAR-IMPROV.md §1: L1–L12, the 7 rules.
- SPEC-SKILL-MAP **v7** (axes; D5: guitar and bass scales under Technique; D13 multi-axis).
- SPEC-HOLISTIC-2 **v20** §1.
- SPEC-DIAGNOSTIC-FEEDBACK **v12.4**.
- SPEC-DAILY-ALLOCATION **v2** (owns the time split; its §7 already places block K inside Technique).
- docs/BARRY-HARRIS-THEORY.md §2.

**Scope.** Piano, guitar and bass. Technique first (written, deterministic, graded note by note), then a hand-off to rule-checked improvisation, the RBI rotation (Track A) and the Harris track (Track B). Voice and drums are out of scope.

---

## 0. Summary and decisions

| # | Decision | Where |
|---|---|---|
| D1 | One ladder per instrument. **Switching** rungs (SW, GSW, GP, BSW, BP) are Technique. **Through-the-changes** rungs (CH) and the Harris rungs (HS) are Improvisation. | §2 |
| D2 | Six new families, one primary axis each (SPEC-SKILL-MAP D13): `k-switch`, `g-switch`, `b-switch` (Technique) and `k-changes`, `g-changes`, `b-changes` (Improvisation). HS1–HS3 extend `harris`. | §2, §6.6 |
| D3 | **next** is the rule for every scale rung: keep the direction and take the next note of the new scale beyond the last one. This is the owner's "nearest note of the new scale" read in the direction of travel (RESEARCH-EXERCISE-GAPS-PIANO line 5; coordinator decision S11). **nearest** is used only on the **chord-tone** rungs (CH5, CH9, BCH3). | §3 |
| D4 | A **switch** is a change of pitch-class set, and only those are marked. On every chord rung the set is the **chord-scale** set the rotation assigns to the span (its per-bar pick from the `menuFor` menu, rotation.ts:305 / `assignScales` :369; on the written CH rungs at tier 1 that is the menu's first, min-0 entry), whatever notes the line plays (arpeggio rungs included). Each switch has two marked notes. The **bar note** (the first note at the change: after the bar line, or mid-bar on chord spans shorter than a bar) carries the continuation errors and the hesitation. The **tell note** (the first note where the new-scale line and the stay line differ) carries the scale errors. On the SW / GSW / BSW rungs the generator guarantees a tell in every segment. A chord change that keeps the set (Dorian → Mixolydian → Ionian of one ii–V–I) is a **change**, not a switch: it is measured by continuation and a chord tone on the new chord's downbeat. | §3.3, §3.4, §5 |
| D5 | `vary` (start degree, direction, partner side) is a new `DrillSpec` field, outside the item id. It is drawn from a per-item permutation indexed by a new counter, `ItemState.vyN`, which every sounding take **of a kind with a draw table** advances, free and quarters stage takes included. It is logged in the take trace (v6) and in the diagnosis record, and carried through every entry point and cache. | §4.2 |
| D6 | On the mic, guitar and bass **position is never measured**. A self-check is shown instead. Per-string MIDI guitar shows position as advice only, as today (`offStringCount`, midiGuitar.ts:114). | §5.6 |
| D7 | Block K "link" joins the rotation only while it has an open rung. The interim rotation serves the **least recently served** available block (no modulo), so no block starves when K's availability changes from key to key (simulated, §6.1). Under SPEC-DAILY-ALLOCATION v2 §7, K is a candidate visit inside the Technique segment, not a day rule. | §6.1 |
| D8 | Diagnosis: a switch matcher in the notes slot, before rhythm, with the notes slot's timeout rule. Three graded-plus-line cases: `switch-stayed`, `switch-restart`, `switch-root-start`. | §7 |
| D9 | HS2 is built on the family of dominants **a minor 3rd apart** (BARRY-HARRIS-THEORY §2), in both orders (owner, 2026-11-29). **HS3** runs the family of **minor 6ths** (§3) the same way: the owner rates it as important as the dominant family, for its altered, crunchier sound. HS1's 12-dominant cycle, and its important-minor twin, are flagged as our own extension. Fix item F1 corrects a pre-existing error at seven sites: `h16` option 0 and `rh-chains` option 1 are chromatic chains titled "the family of dominants". | §2.1, §10 |

---

## 1. Sources and what is verified

**[V]** = verified (URL in the research doc named). **[CP]** = common teacher practice, presented under no author's name. **[EXT]** = our own extension of a verified source.

| Claim | Status | Used in |
|---|---|---|
| Harris taught "Any Scale Degree as the Tonic" (R2 title) | [V] CHORD-SCALE-ROTATION §4.2 | SW0 |
| Up in this chord's scale, down in the next chord's | [V] Piano With Jonny | SW2 (the key-pair form is the owner's extension) |
| The major scale round the cycle of 4ths in one position, each key restarting | [V] TalkingBass | GSW3, BSW2. Continuing across keys is [EXT] |
| Aebersold's 12 steps per chord; vary the rhythms | [V] *Jazz Handbook* | CH1–CH3, CH10 |
| Flow studies: continuous 8ths into the change | [V, secondary] Ewing | CH4, CH6–CH8 |
| The family of dominants = four dominants a minor 3rd apart (G7, B♭7, D♭7, E7); all resolve to the same tonic | [V] BARRY-HARRIS-THEORY §2 | HS2 |
| The family of minor 6ths: Dm6, Fm6, A♭m6 (the app names it G♯m6, §2.1), Bm6, a minor-3rd cycle; each the rootless 9th of a family dominant (Dm6 = G9, Fm6 = B♭9, A♭m6 = D♭9, Bm6 = E9); each with its minor 6th-diminished scale, all sharing D♭° (= G°) as the passing diminished; Harris's "important minor" (Dm6 over G7) and "tritone's minor" (A♭m6) | [V] BARRY-HARRIS-THEORY §3–§4 (lines 32–80), from BARRY-HARRIS-METHOD | HS3, HS1 op 4–5 |
| "Running the Four Related Dominant 7th Scales into Each-Other" (R2 title) | [V] CHORD-SCALE-ROTATION §4.2 | HS2 |
| Half-step rules applied through a chain of dominants (the I Got Rhythm bridge) | [V title] BARRY-HARRIS-METHOD F2.1 (EP 50) | HS1. The 12-key cycle and the continuity across the bar are [EXT] |
| Harris outlines (one scale a bar) are for orientation | [V] BARRY-HARRIS-METHOD A7 | `hl-outline` unchanged |
| Switch every 2 bars round the cycle, continuing in the same direction | [CP] | SW1, SW3, SW4 |
| Parallel modes on one root | [V] Guitar World, Premier Guitar (bass transferred, flagged) | SW5, GSW4, BSW3 |
| Major / minor pentatonic over a blues (the split varies by source) | [V] PG, GW, TrueFire (bass transferred, flagged) | GCH1, BCH1 |
| Position on cue; one lick through five positions; diagonal runs | [V] guitarcommand, Wallimann, Andy Guitar, MusicRadar | GP1–GP4, BP1–BP2 |

No Harris label goes on chord-scale material. No author's name goes on a [CP] drill.

---

## 2. The unified ladders

**Columns.**
- *Tier*: the T scale (one value per entry).
- *Meas.*: **D** = deterministic notes; **+S** = the switch measures at pitch-set switches (§5); **+C** = the change measures at chord changes that keep the set (continuation at the bar note, a chord tone on the downbeat; §5.2); **SC** = a position self-check, never graded; **R** = rule checks.
- *Prereq.*: planner only, never a lock.
- *Level*: the family's level number. Levels are numbered in order; rung ids are labels.

All SW / CH rungs run in all 12 keys. Melodic minor is excluded from v1: its pitch set depends on direction (`scaleIntervals(type, down)`, generate.ts:78).

### 2.1 Piano

| Rung | Level / kind / option | What | Hands, span, value | Tier | Prereq. | Meas. |
|---|---|---|---|---|---|---|
| SW0 | `k-switch-1` / `sw-degree` | The key's scale from degree *n*, one octave up and back (16 notes, 2 bars) | R, L; 8ths | T2 | A-1 / A-2 in the key | D |
| SW1 | `k-switch-2` / `sw-pair` op 0 | Two keys a 5th apart, switching every 2 bars: 8 segments, 16 bars, 7 switches | R, L; 2-octave range; 8ths | T3 | SW0; the partner side's A-2 (§6.1) | D+S |
| SW2 | `k-switch-3` / `sw-updown` op 0 | Up 1 bar in one key, down 1 bar in the other, 5th pairs: 8 segments, 8 bars, 7 switches | R, L | T3 | SW1 | D+S |
| SW3 | `k-switch-4` / `sw-cycle` op 0 (4ths), op 1 (5ths) | All 12 keys, 2 bars each: 24 bars, 11 switches | R, L; 8ths | T4 | SW1 in ≥ 2 keys; A-1 (R) / A-2 (L) clean in every key | D+S |
| SW4 | `k-switch-5` / `sw-cycle` op 2–3 (1 bar each: 12 bars, 11 switches); `sw-pair` op 1–3 (a step, a minor 3rd, a tritone **above** the anchor, upward only; 8 segments of 2 bars) | Every bar round the cycle; more distant pairs (2–5 notes change) | HT parallel | T4 | SW3 (R and L) | D+S |
| SW5 | `k-switch-6` / `sw-par` op 0–2 | One root, the scale type changes every 2 bars. op 0: Lydian → Ionian → Mixolydian (1 note each inside a run; the wrap Mixolydian → Lydian changes 2: B♭ → B, F → F♯). op 1: Ionian → Mixolydian → Dorian → harmonic minor (the last step changes 2 notes). op 2: Dorian → Aeolian → Phrygian. Each sequence runs twice: 5–7 switches. The wraps of op 1 (harmonic minor → Ionian: E♭, A♭ → E, A) and op 2 (Phrygian → Dorian: D♭, A♭ → D, A) also change 2 notes | HT; 2 octaves | T5 | Every scale the option uses, played on that root: `scales-19/21/22/24` (Dorian, Mixolydian, Lydian, Phrygian; topLadder.ts:88–91), plus harmonic minor (`scales-13`, minor row) for op 1 and the Aeolian (`scales-17`, Aeolian view) for op 2. The restart form is `k-modes` `mode-par` (modeScales.ts:198) | D+S |
| SW6 | `k-switch-7` / `sw-cycle`, `sw-pair` at `perBeat: 4` | Speed: SW3 / SW4 HT, 4 octaves, 16ths. nps rungs T6–T8 | HT; 4 octaves | T6–T8 | SW4 at its target | D+S |
| CH1 | `k-changes-1` / `ch-tones` | Per chord: the root on its downbeat, the first 3 and 5 scale notes, the 7th-chord arpeggio up and down (L1–L3) | R; swing 8ths | T2 | — | D |
| CH2 | `k-changes-2` / `ch-outline` | Each chord's scale up and down from the root, one per span. Restarts allowed: the Track A outline (L4). The scale per chord comes from `menuFor` (rotation.ts:305) | R | T3 | CH1 | D |
| CH3 | `k-changes-3` / `ch-shapes` | Up to the 9th and down the chord, and the reverse; broken 3rds through each chord-scale (L5–L6) | R | T4 | CH2 | D |
| CH4 | `k-changes-4` / `ch-river` op 0–2 | One written line through the changes in continuous 8ths (L8 written). At each chord the bar note is the new chord's **next chord tone** in the direction of travel (§3.4), then scale steps. op 0: ii–V–I. op 1: Jonny's form (up this chord's scale, down the next's). op 2: ii–Vs down in whole steps | R, then L | T4 (op 0–1), T5 (op 2) | CH2; SW1 | D+C (op 0–1); D+C, +S at op 2's key changes |
| CH5 | `k-changes-5` / `ch-arps` | 7th-chord arpeggios bar by bar, each chord entered on its chord tone **nearest** the last note (L10 written) | R, L | T4 | CH1 | D+C |
| CH6 | `k-changes-6` / `ch-start` | Track A start-degree rotation: each chord's scale from its 3rd, then the 5th, then the 7th (L7) | free line | T5 | CH4 | R |
| CH7 | `k-changes-7` / `ch-steps` (the `scale-steps` card on the CH4 chart) | The river through the changes: the player chooses the notes; steps only, in the bar's scale, continuous 8ths | free | T5 | CH4 | R. Needs rule change RC1 (§5.7) |
| CH8 | `k-changes-8` / `ch-target` | As CH7, plus a chord tone on beat 1 of each span; one added half step may fix the line (L9) | free | T6 | CH7 | R |
| CH9 | `k-changes-9` / `ch-arpfree` | Free voice-led 7th-chord arpeggios; each new chord entered ≤ 3 semitones from the last note (L10) | free | T6 | CH5, CH7 | R |
| CH10 | `k-changes-10` / `ch-free` | Free rhythm, the same note rule (L11) | free | T7 | CH8 | R |
| CH11 | hand-off | The RBI rotation, Track A T1 → T5 (L12) | free | as SPEC-RBI-ROTATION | CH7 | R (exists) |
| HS1 | `harris-27` / `h16-chains` op 2 (2 bars), op 3 (1 bar); `h24-m6chain` op 4 (2 bars), op 5 (1 bar) | Dominants round the full cycle of 4ths, 12 chords from I7 to V7, then I6. In C: C7 F7 B♭7 E♭7 A♭7 D♭7 G♭7 B7 E7 A7 D7 G7 → C6. The half-step rules into each chord, chord tones on the beats. **The m6 twin** (op 4–5): each dominant played as its important minor, the m6 on its 5th (§3: Gm6 for C7 … Dm6 for G7), each on its minor 6th-dim scale, → C6. In C the twin reads Gm6 Cm6 Fm6 B♭m6 E♭m6 G♯m6 C♯m6 F♯m6 Bm6 Em6 Am6 Dm6 → C6 (roots by `MINOR_NAMES`, §2.1 HS3 notes). **[EXT]** for both | R; swing 8ths | **T8** | `harris-16` in ≥ 2 keys; the twin also `harris-18` (the important minor: lines through each chord's 6th-dim scale, generate.ts:6355) in ≥ 2 keys | D |
| HS2 | `harris-28` / `h16-chains` op 4 (descending, first), op 5 (ascending) | The family of dominants into each other, a minor 3rd apart (BARRY-HARRIS-THEORY §2), 2 bars each. op 4: **E7 D♭7 B♭7 G7 → C6** (ends V → I). op 5: **G7 B♭7 D♭7 E7 → C6** (ends on the ♭9 relative). Both orders by owner decision (2026-11-29). Never inside one bar (§9, owner 2026-11-23) | R | **T8** | HS1 | D |
| HS3 | `harris-29` / `h24-m6chain` op 0–3 | The family of minor 6ths into each other, a minor 3rd apart (BARRY-HARRIS-THEORY §3), 2 bars each, each chord on its **minor 6th-diminished scale** (the m6 plus the diminished a half step below its root; `six-dim-m`, generate.ts:74), with **D♭° (= G°)** as the shared passing diminished (§4). op 0: **Bm6 G♯m6 Fm6 Dm6 → C6** (descending, first; ends on Dm6 = rootless G9 → C). op 1: the same → **Cm6**. op 2: **Dm6 Fm6 G♯m6 Bm6 → C6** (ascending). op 3: ascending → **Cm6**. Chord tones on the beats; each chord entered from an **in-scale** approach (the span ending, below). Never inside one bar | R; swing 8ths | **T8**, beside HS2 | HS2; `harris-25` (the minor 6th-diminished scale, `h1-linear` op 1, generate.ts:6366) in ≥ 2 keys | D |

**HS3 and HS1-twin notes.**
- **Spelling (owner, via coordinator, 2026-11-29).** Every m6 root, and the Cm6 resolution, is named by `keyName(root, true)` (`MINOR_NAMES`, generate.ts:95: C C♯ D E♭ E F F♯ G G♯ A B♭ B), the minor-key name, which is the right name for a minor chord's root. In C the chain reads **Bm6 G♯m6 Fm6 Dm6**: the owner's own G♯m6. BARRY-HARRIS-THEORY §3 writes A♭m6 for the same chord; the sound and the scale are identical, only the name differs. This is the spelling h17 already uses for m6 (`km`, generate.ts:3938). Roots: ≤ 6 accidentals, no double accidental, in all 12 tonics (`sw5/spell5.mjs`).
- **The scale's notes.** An 8-note scale cannot have one letter per degree: the minor 6th-dim scale is written **1 2 ♭3 4 5 ♭6 6 7** from the root's letter, the ♭6 and 6 sharing a letter, as the doc writes Cm6-dim C D E♭ F G A♭ A B (BARRY-HARRIS-THEORY §5, line 92). Each note gets the letter of its degree with **at most one accidental**; a note that would need a double accidental takes its plain name instead. In all HS3 and twin chords of all 12 tonics this happens exactly once: the 7th of **G♯m6**, which would be F𝄪, is written **G** (G♯m6-dim = G♯ A♯ B C♯ D♯ E E♯ G). That G is the G of the shared passing diminished, which the doc itself names **G° (= D♭°)** (§4), so the written note matches the doc's own name for it. Probe `sw7/spell7.mjs`: 0 scale notes with a double accidental in 12 tonics, HS3 and the twin (`sw6/spell6.mjs` found 17 F𝄪 under the v5 wording).
- **Written spelling in the build.** Every HS note carries `ExpNote.spell` (types.ts:265): the default speller cannot write E♯, B♯ or C♭. Coach lines that name a note use the same spelling. Known difference, accepted: `harris-25`, the HS3 prerequisite scale, writes G♯m6-dim under a B major signature and so shows **F** where HS3 writes **E♯**. The sound is the same; aligning `harris-25` is a separate small change, not part of this build.
- **Key signature.** HS rungs have **no key signature**; every alteration is written (as SW4 pairs and the cycles, §3.6). op 1 / op 3 carry `tonic.minor` for the class only, so the staff never shows C minor's three flats over a G♯m6 line, and the twin's 12 minor roots need no signature changes.
- **Tier: T8 for HS1, HS2 and HS3 (coordinator decision V2, option a).** They sit beside `harris-16`, `-17`, `-18` and `-21`…`-24`, which RESEARCH-TOP-TIERS (line 473, the owner-approved top-tiers plan) and topLadder.ts (:196, :200) put at T8: HS1 is a superset of `harris-16`'s task (12 dominants instead of 4), HS2 and HS3 run the families after it, so a lower tier would put each rung below its own prerequisite. HS3 stays at **the same tier as HS2**, as the owner asked that the m6 family be equal to the dominant family (U3); only the shared tier moved. Speed inside T8 is a sub-band (SPEC-SKILL-MAP). (v5 had HS1 at T6 and HS2 / HS3 at T7, which placed T7 rows above T8 levels in the level test, round 5 V2.)
- **The span ending (in-scale approach, coordinator decision U2), exactly as the probe implements it.** Each chord's span is 16 8ths on its scale; note 1 is a chord tone and the line steps through the scale in the current direction `d`, so the **odd-numbered** notes 1, 3, … 15 (the beats) are chord tones. **The line's start:** HS rungs have no draw table, so the first note is fixed: the first chord's **lowest root inside the range** (≥ 55), going **up**, on every option (the probe started on a chord tone at the range edge; the root is the fixed choice). At a range edge the line turns. The **range** of HS lines is MIDI 55–86 (G3–D6) on piano (guitar / bass: the window's range of the scale). Notes 1–15 are written this way; note 15 (beat 4) is `q`. **The 16th note (the approach `a`) and the target `t`:** search the next chord's tones `t = q + d·k`, k = 1 … 6, inside the range; for each, the candidates `a = t − 1` and `a = t + 1` that lie in the **current** scale, differ from `q` and lie beyond `q` in direction `d`; the approach `a` must also lie **inside the range**; take the candidate nearest `q`; a tie goes to the smaller `k`, then to `a = t − 1`. If none exists in direction `d`, search the same way with `−d` (the line turns). The next span starts on `t`, and its direction is `sign(t − a)`. Such an approach **always exists**: the family's chord tones are exactly the complement of D♭°, and every pitch class outside D♭° is a half step from a D♭° tone (round 4, `hs3.mjs`); the HS1 twin's chords (each with its own passing diminished) and both resolutions pass the same check. Re-run (`sw5/hs3line5c.mjs`, 12 keys × 2 directions × 4 start tones): 0 spans without an approach and 0 notes outside their chord's scale for op 0–3 and the twin; in HS3 the approach is a D♭° tone or a chord tone in every span; it is reached from `q` by a step in 57–92 % of HS3 spans (op 0–3) and 32 % of twin spans, otherwise by a skip of at most a 4th (5 semitones) inside the scale. About 40–48 % of HS3 approaches come from the far side of the target (the line passes it and returns a half step: an approach from above or below, idiomatic, round 5). h16's chromatic approach (generate.ts:3954–3955) is **not** reused.
- **8-note scales as single lines.** BARRY-HARRIS-THEORY §5 calls the 6-dim scales "first a chording tool" and keeps the 7-note scale with the rules as the single-line default (lines 100–101). HS3 and the twin follow the app's own verified precedent of single lines on these scales: `harris-18` and `harris-25` (generate.ts:6355, :6366).
- **The V7-bass caveats do not apply.** The doc's warnings are about an m6 used as a **thought chord over a held V7 bass**: Bm6 over a G bass clashes (F♯ = maj7), and Fm6 and Bm6 over V7 are "rare but valid" (§4). HS3 is not a substitution over a held G. It is a scale-switching chain in which each m6 is the chord of its own 2 bars, resolving to C. No bass holds G under Bm6, so none of those caveats block it. Any backing for HS3 plays the m6 chords themselves (or their family dominants as written), never a pedal G.
- **Out of scope.** Voicings and voice-leading of the m6 chords: HS3 is a line rung. The existing Harris m6 content covers them: `h10-minor6dim` (m6 / diminished block chords, generate.ts:2054, level :6330), the borrowing and 6th-diminished harmony in `k-sharm` (the Harris options) and `k-dimcol`.

**Sweep for Harris rungs that name only dominants.**
- HS1: given its m6 twin (op 4–5 above, the important minors round the cycle).
- HS2 / HS3: the dominant family and the m6 family, both in both orders.
- Track B H1–H5 already uses the m6s as thought chords over V7: H2 plays the important minor (Dm6 over G7, harrisTrack.ts:8), and H-5 adds Fm6 / Bm6 at low weight (BARRY-HARRIS-THEORY §4, line 76), so it needs no change.
- The CH rungs are Track A (chord-scales), never Harris, so none applies there.

Then Track B, unchanged: H1 (harrisTrack.ts:83) to H5.

### 2.2 Guitar

`g-switch` sits under **Technique**, consistent with SPEC-SKILL-MAP v7 D5 (guitar scales under Technique). courseSections.ts:39 still lists `g-scales` under Improvisation; SKILL-MAP's phase moves it.

| Rung | Level / kind | What | Tier | Prereq. | Meas. |
|---|---|---|---|---|---|
| GSW0 | `g-switch-1` / `sw-degree` | The scale from degree *n* in one CAGED window | T2 | `g-scales-4` | D |
| GSW1 | `g-switch-2` / `sw-pair` | Two keys a 5th apart, position held: both keys' notes inside the anchor's window (`windowScale` guitar.ts:163 on `cagedWindow` :895); 8 segments of 2 bars | T3 | GSW0 | D+S, SC |
| GSW2 | `g-switch-3` / `sw-updown` | Up in one key, down in the other, in position | T3 | GSW1 | D+S, SC |
| GSW3 | `g-switch-4` / `sw-cycle` | The cycle of 4ths in one position, 2 bars each, then 1 bar [EXT of TalkingBass] | T4 | GSW1 | D+S, SC |
| GSW4 | `g-switch-5` / `sw-par` | Parallel modes on one root in one position | T5 | `g-scales-14/15` | D+S, SC |
| GP1 | `g-switch-6` / `pos-cue` | Position on cue: one scale, continuous; the next CAGED shape named every 2 bars, then every bar; up the neck while the line climbs (§3.5) | T4 | `g-scales-8` | D, SC |
| GP2 | `g-switch-7` / `pos-lick` op 0–1 | One lick through all five positions: pentatonic (op 0), major (op 1) | T3 (op 0), T4 (op 1) | `g-scales-2` | D, SC |
| GP3 | `g-switch-8` / `pos-diag` | Diagonal pentatonic over 3 octaves with slides | T5 | GP2 | D (slides measured), SC |
| GP4 | `g-switch-9` / `pos-diagarp` | One 7th arpeggio over about 12 frets with shifts and slides | T6 | GP3 | D, SC |
| GSW5 | `g-switch-10` / fast | GSW1 / GSW3 on the guitar speed scale (stages.ts:73), nps rungs T6–T8 | T6–T8 | GSW3 | D+S |
| GCH1 | `g-changes-1` / `ch-penta` | Major pentatonic over I, minor over IV and V, same area of the neck. Written (op 0), then free (op 1). The brief says players also split it the other way | T3 | `g-scales-2` | D, then R |
| GCH2–GCH4 | `g-changes-2..4` | CH1–CH3 in one position | T2–T4 | as piano | D |
| GCH5 | `g-changes-5` / `ch-river` | CH4 in one position: ii–V–I in 12 keys (op 0, T5), a standard (op 1, T6). Grows from `g-impro-5` (guitarCore2.ts:676, :954) | T5 / T6 | GCH3; GSW1 | D+C (+S where the standard changes key), SC |
| GCH6 | `g-changes-6` / `ch-arps` | CH5 in position | T5 | GCH2 | D+C |
| GCH7+ | `g-changes-7..` | CH6–CH10 on the guitar's RBI rotation | T5–T7 | as piano | R |

### 2.3 Bass

| Rung | Level / kind | What | Tier (RSL) | Prereq. | Meas. |
|---|---|---|---|---|---|
| BSW0 | `b-switch-1` / `sw-degree` | The scale from degree *n* in one position | T2 | `b-scale-2` | D |
| BSW1 | `b-switch-2` / `sw-pair` | Two keys a 5th apart in one position (4 strings × 5 frets) | T3 | BSW0 | D+S, SC |
| BSW2 | `b-switch-3` / `sw-cycle` | The cycle of 4ths in one position, **2 bars each only**: a 1-bar step does not meet the tell lemma in a 4 × 5 window (§3.3) [EXT of TalkingBass] | T4 | BSW1 | D+S, SC |
| BSW3 | `b-switch-4` / `sw-par` | Parallel modes on one root (transferred source, flagged) | T5 | `b-scale-4/8` | D+S |
| BP1 | `b-switch-5` / `pos-two` | The same line in two positions | T4 | `b-scale-4` | D, SC |
| BP2 | `b-switch-6` / `pos-cue` | Position on cue (Simandl positions) | T4 | BP1 | D, SC |
| BSW4 | `b-switch-7` / fast | Speed at the RSL steps T5, T8 (stages.ts:77) | T5, T8 | BSW2 | D+S |
| BCH1 | `b-changes-1` / `ch-penta` | Pentatonic switch in fills over a blues (transferred, flagged) | T3 | — | D, then R |
| BCH2 | `b-changes-2` / `ch-vamp` | Mode switch at the chord change, the groove fixed. op 0: Dorian ↔ Mixolydian **on one root** (a real switch: D+S). op 1: I–vi–ii–V (one key: D+C). op 2: ii–V–I in 12 keys (D+C, +S at each key change). Step 1 is `b-impro-11` alternating two modes (bassNiche.ts:800, :1217) | T5 | BSW1 | per option, then R |
| BCH3 | `b-changes-3` / `ch-arps` | Arpeggios, nearest chord tone, **the common tone excluded** (§3.2). A new kind, not `b-chord` `nearest`, which keeps the common tone (bass.ts:1070, :1080) and stays as the prerequisite | T4 | `b-chord` nearest | D+C |
| BCH4+ | `b-changes-4..` | CH6–CH10 on the bass's RBI rotation | T5–T7 | as piano | R |

**Tier basis.** Every entry goes into `TIER_OVERRIDE` / `AUDITED_TIERS` (SPEC-SKILL-MAP §4.1):
- `anchor:` progression anchors for the chart rungs;
- `syllabus:` for guitar and RSL grades;
- `owner:SW-T` for the rest.

SW-T needs an owner-signed entry in docs/AUDIT-CONTENT-TIERS.md, which SPEC-SKILL-MAP phase 2a creates. SM-MAP-4 blocks phase 2b until it exists (§10).

---

## 3. The continuation rules

### 3.1 next (every scale rung)

State at a switch: the last pitch `p`, the direction `d` (+1 / −1), the range `[lo, hi]`, the new pitch-class set `S`, and the segment length `n` in notes.

```
inRange(S) = { x : lo ≤ x ≤ hi, x mod 12 ∈ S }
run(p, d, S, k)   = the k pitches of inRange(S) strictly beyond p in direction d, in order (fewer if the edge comes first)
next(p, d, S, n):
  a = |run(p, d, S, |S|)|;  b = |run(p, −d, S, |S|)|
  if a < |S|:                                     // look-ahead: the first leg must hold a whole scale (§3.3)
    if b ≥ |S| or b > a:  d = −d                  // turn; when both sides are short, go toward the longer run
  q = first of run(p, d, S, 1)
  edge = (d changed at the switch)                // a turn at the switch, whatever the cause
  return (q, d, edge)
inside a segment: step to the next pitch of inRange(S) in direction d; at the edge, turn (the edge note once)
```

| Case | Rule |
|---|---|
| A note shared by both scales at the switch | Never repeated: the search starts strictly beyond `p`. |
| The edge inside a segment | The line turns, playing the edge note once, as `genScale` does (generate.ts:553). |
| Look-ahead turn | When fewer than `|S|` notes of `S` are left before the edge, the line turns **at the switch**. When both sides are short (small bass windows), it goes toward the longer run. `switch.edge = true` means "the line turned at the switch", whatever the cause. This is the one case where a turn at the bar line is right; rule 4 of §5.7 and the `turn` class (§5.2) exempt it. |
| A 3-semitone step (harmonic minor's ♭6–7, pentatonics) | Allowed as a step of the scale. |
| Range, piano RH | 2 octaves from `rhBase(anchor)`. |
| Range, piano LH alone | Two octaves lower, as `genScale` (`tL = base − 24`, generate.ts:623). |
| Range, piano HT | Parallel: the LH sits an octave below the RH (`tL = base − 12`). |
| Range, SW6 | `base = pitchIn(key, 43)` with 48 semitones, as `genScale`'s 4-octave base (generate.ts:569). The top stays ≤ 102 and the LH ≥ 31, inside the 88 keys. |
| Range, guitar / bass | The window's lowest and highest note of the **active** scale. `W` = the number of notes of the active scale in the window; the tell lemma (§3.3) sets which segment lengths a window allows. |
| Start | Degree *n* of the anchor (from `vary`): the lowest such pitch ≥ `lo` going up, the highest ≤ `hi` going down. SW2: see its row. |
| SW2 (up / down) | Each segment has a **fixed** direction: 8 notes up, then 8 down, then up again. A down-segment starts on the new key's next pitch below the up-segment's top; an up-segment starts on the next pitch above. The start degree is constrained so that every segment fits without an edge turn: the first note lies between 2 scale steps above `lo` and 9 below `hi`. With `lo` = the tonic (`rhBase`), only degrees 3–6 qualify, so the start pitch is that degree's pitch in the octave above `lo`, not "the lowest ≥ `lo`". The per-pair drift is at most 1 scale step, so the window holds through 8 segments. `vary` dir −1 means the first segment goes **down in the anchor**, from the mirrored window (degrees 3–6 counted down from `hi`), then up in the partner. N = 4 degrees × 2 directions × 2 partners = **16** in every key. |
| SW5 | `S` is the next scale type on the same root. |

**Why `next`.** The owner asked for "continuing to the nearest note of the new scale" (RESEARCH-EXERCISE-GAPS-PIANO line 5). In a running scale line, the nearest note of the new scale **in the direction of travel** is `next`. It keeps the line moving one way, never repeats a shared note, and is deterministic (coordinator decision S11).

### 3.2 nearest (chord-tone rungs only: CH5, CH9, BCH3)

| Rule | Detail |
|---|---|
| Entry | The chord tone nearest to `p`, **`p` excluded** (so the line moves on every note), with `q ∈ [lo, hi]`. If the nearest tone lies outside the range, take the nearest one inside. A tie goes in the direction of travel. |
| Bound | ≤ 3 semitones for maj7, m7, 7, m7♭5 and dim7 (their largest gap is 4, and the common tone is skipped); ≤ 4 for triads, 7♯5, maj7♯5 and mMaj7. Example: Dm7 → G7 from D. D is in G7, so the entry is B or F, a tie at 3, taken in the direction of travel. |
| After the entry | The direction is that of the entry move (`d = sign(q − p)`), so the line never steps back over `p`. Inside a chord: the next chord tone strictly beyond, in the direction of travel. |
| Rule-check consistency | CH9's rule 2 allows ≤ 3 (7th chords). The ≤ 2 of `connect` applies only to the scale rungs. |

### 3.3 The tell note (the switch is observable)

A **switch** exists only where the pitch-class set changes (`S_B ≠ S_A`). At each switch the generator builds two continuations from the same state:
- the **new line** in `S_B`;
- the **stay line** in `S_A` (the old scale, with the same rule, range and look-ahead).

The **tell note** is the first note of the segment where they differ.

**The tell lemma (SW / GSW / BSW rungs).** Let `W` = the notes of `S_B` in the range, `n` = the segment length in notes, and `k = |S_B|`.
1. **If `W ≥ 2k`**, one side of `p` always holds ≥ `k` notes. The look-ahead then gives a first leg of ≥ `k` consecutive scale notes. That leg contains the pitch class B has and A lacks, so the lines differ in it, and a tell is certain for any `n ≥ k`.
2. **If `k + 1 ≤ W < 2k`** (a 4-string × 5-fret bass position spans 19 semitones, so `W` = 11 or 12 notes of a major scale, by position and key; probe `sw3/bass.mjs`): both sides of `p` may be short. The first leg goes toward the longer run and holds at most `k − 1` notes (else case 1 applies to it). The line then turns at the edge and runs back over `W − 1 ≥ k` consecutive notes. So a tell is certain when **`n ≥ (k − 1) + k = 2k − 1`**: 13 for a 7-note scale. 2-bar segments (16 notes) meet it; 1-bar segments (8) are **not guaranteed** (the sweep found no failure at 1 bar either, but the lemma is sufficient, not necessary, so v4 keeps the refusal).
3. **Otherwise** the form is not allowed.

The generator also asserts a tell directly for every segment: it builds the stay line and requires a difference. A failure is a generator bug, never skipped.

| Instrument | Range | Allowed segment lengths |
|---|---|---|
| Piano | 2-octave range, `W` = 15 ≥ 14 | all |
| Guitar | CAGED windows, `W` ≥ 14 in every key (probe) | all |
| Bass | one position, `W` = 11–12 | 2-bar only (BSW1, BSW2) |

A test sweeps every guitar and bass window across all frets and keys.

**Chord rungs (CH, GCH, BCH): no tell guarantee.** `kind` is computed from the **chord-scale** sets (`menuFor`, rotation.ts:305), never from the notes the line plays. So Dm7 → G7 on CH5 (chord tones D F A C → G B D F) is a change, not a switch: D Dorian and G Mixolydian are one set. The default chord-scales of one ii–V–I (D Dorian, G Mixolydian, C Ionian from `MENUS`, rotation.ts:221, :223, :239) are one pitch set.
- **The stay line on a chord rung** (at a real switch, e.g. CH4 op 2's key move) enters on the new chord's next chord tone, as the written line does, but continues in the **old** chord-scale.
- A chord change with the same set is a **change** (`Drill.switches[].kind = 'change'`), measured by the change measures (§5.2).
- A real set change inside a chord rung (op 2's key moves, BCH2 op 0, an altered V at higher tiers) is a switch. Its tell is recorded where one exists, and only switches with a tell count in `acc`.

| Form (round-2 probe, v2 rule, unless marked; tell = first difference from the same-rule stay line) | Switches | No tell | Differ within the first 2 notes |
|---|---|---|---|
| SW1 5th up / 5th down | 1176 / 1176 | 0 / 0 | 8.2 % / 57.1 % |
| SW4 pairs: step, m3, tritone | 1176 each | 0 | 81.6 %, 88.8 %, 100 % |
| SW3 2-bar, 4ths / 5ths | 1848 each | 0 | 37.7 % / 33.8 % |
| SW4 1-bar, 4ths / 5ths | 1848 each | 0 | 33.8 % / 35.7 % |
| SW6 4 octaves, 16ths | 1848 | 0 | 37.0 % |
| SW5 op 0 / 1 / 2 | 840 / 1176 / 840 | 0 | 42.9 / 57.1 / 48.6 % |
| GSW1 guitar window | 1176 | 0 | 35.5 % |
| BSW1 bass, every 4 × 5 position at frets 0–12 (v3 rule with the longer-run turn; round-3 probe `sw3/bass.mjs`) | 30,576 | 0 (6,656 with both sides short: case 2); every tell by the 12th note (bound 13) | — |
| CH4 op 0 (MENUS chord-scales) | — | every change is one pitch set, so there are no switches, only changes | — |

The bar note alone would miss about two thirds of the 5th-pair switches; the tell note sees all of them.

For SW5 the tell is the first changed degree. op 1's Dorian → harmonic minor changes two degrees; the tell is the first of them.

### 3.4 Chord rungs

- A chord span is the segment.
- **CH4's change rule.** It follows Ewing's "into the change" and Galper's chord tone on the strong beat ([V], piano research §5).
  - At each chord change the bar note is the new chord's **next chord tone** strictly beyond `p`, in the direction of travel. It is one or two scale steps away: a step or a 3rd, because a 7th chord sits on every other degree.
  - The line then goes on by scale steps in the chord's scale.
  - So the written line lands a chord tone on every downbeat, and that is what the change measure checks.
- CH4 op 1 (Jonny) uses the same change rule with a fixed direction per chord, as SW2.
- CH5 and BCH3 use **nearest** (§3.2).
- Anticipation: the written line never anticipates. The R rungs allow a note within an 8th before a change to belong to either chord (CHORD-SCALE-ROTATION §5.5).

### 3.5 Position switches (GP1, BP2)

- The next window is named in the direction of travel. At the top or bottom shape the line turns.
- The entry is **next** inside the new window. If the new window holds no pitch beyond `p`, the entry is the window's note nearest `p` in the direction of travel (adjacent shapes overlap by 2–3 frets).

### 3.6 Spelling (S5)

| Form | Rule |
|---|---|
| Anchor | `keyName(anchor)` (generate.ts, `MAJOR_NAMES`) |
| Partner (SW1, SW2, SW4 pairs) | SW1 / SW2 pairs take a 5th **up or down** (the link neighbours). SW4 pairs (op 1–3) are **upward only**: a step, a minor 3rd or a tritone above the anchor (the tritone is symmetric anyway; a down side would overflow the letter rule, e.g. a step below G♭ = F♭ major, 8 flats). Spelled from the anchor **by letter**, degrees via `spellDeg` (keyMoves.ts:39). 5th up = letter + 4; 5th down = letter + 3; a step = letter + 1. **Minor 3rd**: letter + 2, except D♭ → E and G♭ → A (an augmented 2nd, letter + 1). **Tritone**: an augmented 4th (letter + 3), except D → A♭, E → B♭, A → E♭, B → F (a diminished 5th, letter + 4). Examples: G♭ → C♭ (5th down), B → F♯ (5th up). Every partner of every anchor then has ≤ 7 accidentals and no double accidental in its name (probe `sw2/seam.mjs`). So **no pair take has a seam**, and no fallback exists. |
| Notes inside a segment | One letter per degree in that segment's key. `ExpNote.spell` (types.ts:265) is set wherever it differs from the default. |
| Cycles (SW3, SW4, GSW3, BSW2) | Every key takes its `keyName` (`MAJOR_NAMES`, generate.ts:94), whose only flat/sharp junction is G♭ \| B. A 12-key cycle has 11 switches and does not return to its start. Seams per start (probe `sw2/seam.mjs`): **by 4ths, 1 seam (G♭ → B) for every start except B, which has 0**; **by 5ths, 1 seam (B → G♭) for every start except G♭, which has 0**. At the seam the new segment's chip carries the enharmonic for one bar: "B (= C♭)" by 4ths, "G♭ (= F♯)" by 5ths. |
| Key signature | SW0–SW2: the anchor's signature, the partner's changed degree with an accidental (courtesy accidentals on each return). SW4 pairs, the cycles and SW5: no signature, every alteration written (a G♭ ↔ A pair would otherwise put an accidental on every note of A). SW5 spells by `spellMode` (modeScales.ts:109), one letter per degree. Changing the signature mid-staff is not supported by the staff today. |

---

## 4. Generation

### 4.1 Module

`src/engine/drills/switchLines.ts` (pure):

```ts
switchLine(segs: { pcs: number[]; spell: Record<number, string>; notes: number; dir?: 1 | -1 }[],
           start: { pitch: number; dir: 1 | -1 }, range: (seg: number) => [number, number],
           rule: 'next' | 'nearest'): { pitch: number; seg: number; bar?: true; tell?: true; edge?: true }[]
stayLine(...)   // the same with segment s's pcs replaced by s−1's from the switch on (for the tell and the sibling)
```

- `genSwitch(spec)` (generate.ts) builds the segments from the kind, key, `option` and `vary`, and fills `Buf` as `genScale` does.
- Guitar and bass: `windowScale` / `cagedWindow` and the bass positions give the range and the placement.
- Fingering: each segment's scale row (`fingRowFor`, `autoFingering`); help only.

### 4.2 `vary` (S4)

| Item | Rule |
|---|---|
| Field | `DrillSpec.vary?: number`, **not** in `itemIdOf` (generate.ts:393), like `tempo` and `target`. It is an **index into the kind's ordered draw table** (below); entries are tuples, never a packed degree code. |
| Draw tables | `sw-degree`, `sw-cycle`, `sw-par`, `sw-pair` op 1–3: degree 1–7 × direction (up, down) = 14. `sw-pair` op 0: degree 1–7 × direction × side (5th up, 5th down) = 28. `sw-updown` on piano: degree 3–6 × direction × side = 16. **`sw-updown` on guitar / bass (GSW2)**: the window's `lo` is not the tonic, so the table is built per window and key: the generator finds the legal starts **by simulation**, for any tuning: a start (scale-note index from `lo`, with a direction and a side) is legal when the whole SW2 line fits both the anchor's **and** the partner's window range with no edge turn. The legal indices are contiguous. N = the number of legal (index, direction, side) entries, counted per side and direction (about (W − 11) × 4 in standard tuning: 12 at W = 14, 20 at W = 16; W = 14–17 in every tuning, so §3.3's W ≥ 14 holds; the W = 14 case occurs in DADGAD and open G). Ordered by index from `lo`. **Chord rungs with a table** (a written line whose start can vary): `ch-river` (CH4, GCH5) and `ch-arps` (CH5, GCH6, BCH3): the first chord's start tone (root, 3rd, 5th, 7th) × direction = 8; `ch-vamp` op 0 (BCH2's one-root Dorian ↔ Mixolydian switch): degree 1–7 × direction = 14. **No table:** `ch-tones`, `ch-outline`, `ch-shapes` and `ch-penta` (they start on the root by definition), `ch-vamp` op 1–2, the free R rungs (CH6–CH10, no written line), GP / BP and HS rungs. Entry order: degree (or index, or start tone), then direction (up first), then side (up first). |
| Default | `vary` absent = 0 = the table's **first entry**: degree 1, up (5th up for `sw-pair` op 0); **SW2: degree 3, up, 5th up** (its first legal start). Used by the catalogue, the planner, `classifyOption` (tonality.ts:136), the all-levels tests and every display of an item outside a take. |
| The draw | `drawVary(spec, vyN, open)` (it takes the **spec**, not the item id: GSW2's table depends on the window, and the spec carries kind, option, key, position and tuning): element `vyN mod N` of a permutation of the item's N draws, seeded by `itemId`. `open` drops the partner sides whose gate is closed (§6.1). |
| The counter | New `ItemState.vyN?: number` (absent = 0). It advances by exactly 1 per sounding take, in **exactly two places**, and only for kinds that have a draw table (`hasDrawTable(spec)`, a new pure helper beside `drawVary`, which reads the kind **and the option**: `sw-pair` has a table on every option, `ch-vamp` only on op 0). `applyTake(state, metrics, bpm, at, settings, opts)` (ladder.ts:108) does not see the kind, so its callers pass **`opts.vary = hasDrawTable(drill.spec)`**; the stage branch uses the same helper: (1) inside `applyTake`, beside `takes += 1` (ladder.ts:136), which every timed, rubato-only (`done` → `applyTake`, Drills.tsx:2022 / :2095), level-test (:3150), challenge, probe, Licks and Encore take reaches; (2) the stage branch right after `oneFree ? before : withStageTake(…)` (Drills.tsx:2253), for free and quarters stage takes, which never reach `applyTake` (the rubato-only path returns before it at :2240). v4's four sites overlapped (rubato-only and level-test takes advanced by 2, which with an even N visits only half the table). Two successive free takes therefore play different lines; no two consecutive takes repeat, and a line returns only after N takes. Merge: `max` per device, like `takes` (storage/drillMerge.ts:76). After offline play on two devices one draw may repeat once, which is harmless. Likewise when a partner side opens, N changes and `vyN mod N` re-indexes, so one line may repeat once. |
| Entry points (all use the take's own drill) | Key session, Train list run, path step, hands-free and challenge takes: `drawVary` at take start. The gate page and the brief show that drill. Demo / Listen / Show me play the **same** drill (the model plays the take's line). Level test: `drawVary(itemId, vyN, all sides)` (every partner side counts as open there), logged. **The take's drill is frozen**, with its `vary`, from the take's start until the next take starts: the result screen, "Why?", replay and the diagnosis ask show the line just played, never one re-derived from the advanced `vyN`. **"Again"** starts a new take: the new line appears when the result screen is left, on the brief / gate before Ready and the count-in (memory: brief-before-task), so a line never changes under the count-in. **`open` outside the key session** (Train, the path step, hands-free, challenges): the same `linkPrereqOf` gate as block K; if neither side is open there, both sides count as open (the player chose the item). |
| Trace | `TakeTrace` v6 (tendency.ts:129 lists v1–v5) adds `vy?: number`. `withDiagTrace` (storage/takeTraces.ts:80–83) writes `v: 5` over the trace today; v4 changes that to `v: Math.max(t.v, 5) as TakeTrace['v']` (the cast keeps the union), so a diagnosed v6 trace stays v6. `takeTrace` writes `v: 6` when `vy` is present, else 4 as today. From v6 on, `v` no longer tells whether a trace was diagnosed (v5 meant "a v4 trace with a diagnosis"); only `wv` / `wvN` do. No reader depends on it (the only `v` reader is `t.v < 4`, evidence.ts:43); tendency.ts's `v` comment (:130–132) is updated to say so. `DiagTrace` (takeTraces.ts:88–98) is the only record of **diagnosed** stage takes, the level test, Licks and Encore (it is written only when a diagnosis fires, Drills.tsx:2245); it gains `vy?: number` and `v: 5 \| 6` (6 when `vy` is present). Re-grading, the fast path and the label review regenerate from `vy`. Existing readers are safe: `evidenceEligible` checks only `t.v < 4` (fingering/evidence.ts:43). |
| Diagnosis cache | `gen()` (diagnose/notes.ts:324) keys on `itemIdOf(s) + tempo`. v4 keys it on `itemIdOf(s) + '|' + (s.tempo ?? '') + '|' + (s.vary ?? 0) + '|' + (s.sib ?? '')`: "absent" and 0 share an entry (the same line), and the siblings get their own. New field `DrillSpec.sib?: 'stayA' \| 'stayB' \| 'restart'`, outside `itemIdOf` like `vary`. The root-start sibling needs no field: it is a `vary` with degree 1 and the same direction. |
| Planner cache | plan.ts:109 caches by `JSON.stringify(spec)`. Planner specs never carry `vary` (the default applies), so the cache does not grow. |
| Tempo ladder | `comfortKey` (stages.ts:109) gains the option for the switch families **and for `h16-chains` and `h24-m6chain`**, with one fixed component order: `${family}:${kind}:${hands}${pb4 ? ':pb4' : ''}:op${option ?? 0}` (so `harris-16`'s specs without an option read `op0`, never `opundefined`). Its twin `comfortOfId` (stages.ts:111–114) builds the same string from an item id for these families: `p[0]:p[1]:p[3]`, then `:pb4` if present, then `:op<n>` read from the `op<n>` token `itemIdOf` writes (generate.ts:404; absent = `op0`). Without it `ofComfort` (:115) would never match and every key would start at `FRESH_NPS`. Test: `comfortKey(d) === comfortOfId(d.itemId)` for every generated item of these families (round-4 probe `sw4/comfort.test.ts`: 18 real ids round-trip in this order). A 5th pair and a tritone pair climb separately, and so do the 2-bar and the 1-bar cycle; HS1 and HS2 no longer share `harris:h16-chains:R` with `harris-16`, and each HS3 order and resolution climbs on its own. `harris-16`'s two options now climb separately too: a change of existing behaviour, intended (no users yet). |
| Pass | The real rule is `PASS_TAKES` 3 takes at ≥ `PASS_SHARE` 0.95 of the target, on `PASS_DAYS` 2 days (ladder.ts:31–46). The permutation makes those 3 takes 3 different lines, unless N or more takes were played in between (N ≥ 14). In practice the pass rests on 3 distinct lines. Draws differ a little in difficulty (where the turns and changed degrees fall; the fingering from degree 7); the permutation interleaves them. |
| Fingering evidence | Excluded by construction. The call site passes no `fs` for switch kinds, and the switch families are outside `CLASSED_FAMILIES` (tendency.ts:220), so no `xs` is built. `evidenceEligible` requires both (fingering/evidence.ts:48). Different start degrees under one id mean different fingerings, so pooling them would mislead. `ownFingering` is **not** used: it only blanks the per-note log's expected fingering (tendency.ts:500). Timing evidence is kept. |

| Rung | Distinct lines per item (N) | × 12 keys |
|---|---|---|
| SW0 | 7 × 2 = 14 | 168 |
| SW1 | 7 × 2 × 2 = 28 (review simulation: 28 in C) | 336 |
| SW4 pairs (op 1–3, upward only) | 7 × 2 = 14 per interval | 168 |
| SW2 | 4 start degrees (3–6) × 2 directions × 2 partners = 16 | 192 |
| SW3 / SW4 cycle | 7 × 2 = 14 per order | 168 |
| SW5 | 7 × 2 = 14 per sequence | 168 |
| GSW2 (`sw-updown` on guitar / bass) | the legal (index, direction, side) entries of the window (≈ (W − 11) × 4: 12–24) | per window |
| `ch-river` / `ch-arps` (CH4, CH5, GCH5, GCH6, BCH3) | the first chord's start tone (root, 3rd, 5th, 7th: 4) × direction (2) = 8 | 96 |
| `ch-vamp` op 0 (BCH2's one-root switch) | 7 × 2 = 14 | 168 |

### 4.3 Note values and lengths

| Rung | Segment | Segments, switches | Value |
|---|---|---|---|
| SW0 | — | 1 (2 bars) | 8ths |
| SW1, SW4 pairs | 2 bars | 8, 7 | 8ths |
| SW2 | 1 bar | 8, 7 | 8ths |
| SW3 / SW4 cycle | 2 / 1 bar | 12, 11 | 8ths |
| SW5 | 2 bars | 6 or 8, 5 or 7 | 8ths |
| SW6 | as SW3 / SW4 | 12, 11 | 16ths |
| CH | a chord span | the chart's changes | swing 8ths |

Every SW / GSW / BSW rung **with a partner or a cycle** has ≥ 5 switches (SW0 / GSW0 / BSW0 and the GP / BP rungs have none), so one miss leaves `acc` ≥ 0.8 and "almost" is still possible. The CH rungs have no such floor: their changes are measured by the change rate (§5.2), and `acc` counts only their real switches.

**Never on a switch drill:**
- `drill.form` or a road map;
- `drill.click` (a thinned click makes `hasRubato` false, rubato.ts:33–37; the coach's own thinning applies only after the rubato stages, as today);
- triplet alternation (K visits are `run` rungs, `sub: false`, so `canTrip` is false, keyCoach.ts:696).

### 4.4 Data added

| Field | Type | Purpose |
|---|---|---|
| `ExpNote.sw` | `{ j: number; role: 'bar' \| 'tell' \| 'tell2' }` | The bar note, the tell note and the note after the tell, for switch or change `j` (a change has only `bar`) |
| `Drill.switches` | `{ j; kind: 'switch' \| 'change'; beat; bar; tellBeat?; from: { pcs; name: T2 }; to: { pcs; name: T2; tonic; chordTones? }; dir; rule; edge?: true; seam?: true }[]` | Measures, the cue lane, diagnosis. `kind: 'change'` = a chord change that keeps the set (no tell) |
| `Drill.windows` (guitar, bass) | `{ beat; frets: [number, number]; name: T2 }[]` | The tab placement and the neck shading. **Not a measure** |
| `genSwitch(spec)` with `spec.sib` | sibling generator | The matcher's siblings (§7): `stayA` (the whole line in the anchor's scale, from the start), `stayB` (the whole line in the partner's scale, from the start), `restart` (each segment restarts on its tonic); root-start = the draw-table entry with degree 1 and the take's own direction and side |

---

## 5. Measurement

### 5.1 The normal grade

| Stage | Grader |
|---|---|
| Timed (quarters stage and the tempo ladder) | `analyzeTake` (analyze.ts:522), as today. The switch measures add factors to the same verdict rule (:1163). |
| Free time | `analyzeFree` (rubato.ts:107): notes in order, timing not judged. The switch accuracy is read from its order alignment (§5.5). |

Wrong pitches are not in `perNote.played`: pitch matching is exact (analyze.ts:222–235), so `played` is null. The classifier therefore reads `perNote` plus `TakeMetrics.extras` (the unmatched played notes, with their beats; analyze.ts:545, :1246) within ½ slot of the written beat. In free time it reads the played onsets the alignment skipped between the tell's matched neighbours.

### 5.2 Switch accuracy

A switch is **right** when its tell note and the note after it are matched and right. `acc = right / switches`.

| Error | Read at | Test (`p` = the last note before the switch; A old, B new) | Coach line (en / he) |
|---|---|---|---|
| `repeat` | bar note | the played note equals `p` | "Bar 5: B twice. Go on to C." / "תיבה 5: ⁨B⁩ פעמיים. ממשיכים ל־⁨C⁩." |
| `restart` | bar note | B's tonic, more than 2 semitones from `p` | "Bar 5: you restarted on the root. Go on from the last note." / "תיבה 5: התחלתם מחדש מהשורש. ממשיכים מהצליל האחרון." |
| `turn` | bar note | on the opposite side of `p` from the **new segment's written direction**, and not an `edge` switch | Free-direction forms: "Bar 5: you turned back. Keep going up." / "תיבה 5: הסתובבתם. ממשיכים למעלה." Fixed-direction forms (SW2, CH4 op 1, where the written line turns at every change): "Bar 5: turn down into G here." / "תיבה 5: כאן מסתובבים למטה אל ⁨G⁩." |
| `late` | tell note | the tell played as the stay line's pitch; B's later changed degree in the segment is right | "Bar 5: you switched late." / "תיבה 5: החלפתם מאוחר." |
| `stayed` | tell note | the tell and every later changed degree in the segment follow the stay line | "Bar 5: you stayed in C (F). G major has F♯." / "תיבה 5: נשארתם ב־⁨C⁩ (⁨F⁩). ב־⁨G⁩ מז׳ור יש ⁨F♯⁩." |
| `early` | the previous segment's last A-only note, within its last 2 notes | B's pitch played there | "Bar 5: you switched early." / "תיבה 5: החלפתם מוקדם." |
| `other` | — | anything else | the normal "why" line |

**`late` needs room.** It is told apart from `stayed` only when the segment holds the changed degree twice, as in 2-bar segments. In 1-bar segments the changed degree usually occurs once, so a late switch is classed `stayed` and the coach line says "stayed". Both count alike for `switch-stayed`.

**Chord changes** on the chord rungs are read at the bar note. `no-ct` applies at **every** chord change, switch or change (a real switch also lands its bar note on a chord tone). **Changes that keep the set** (`kind: 'change'`) are read at the bar note only.
- Classes: `repeat`, `restart` and `turn` as above, plus **`no-ct`**: the bar note is not a chord tone of the new chord. "Bar 3: land on a G7 chord tone (B)." / "תיבה 3: נוחתים על צליל של ⁨G7⁩ (⁨B⁩)."
- `chg = right / counted`, where **counted = every chord change of the take, real switches included** (each has a bar note checked for `no-ct` and the continuation classes). A real switch is therefore counted in both `acc` (at its tell) and `chg` (at its bar note); `misses` names each miss once, at its first-failing note. Factor `change-miss` uses the thresholds of `switch-miss`.
- On a form with no switches, `acc = 1` (0 / 0 is defined as 1); such forms are judged by `chg`.
- There is no `stayed`: nothing changes to stay in.

SW5 names the changed degree, or the first of two: "Bar 3: F♯ is Lydian. C major has F." / "תיבה 3: ⁨F♯⁩ זה לידי. ב־⁨C⁩ מז׳ור יש ⁨F⁩."

### 5.3 Switch hesitation

- `delay_j = max(0, ioiRatio(bar note) − 1) × the hand's median IOI` (ms). `ioiRatio` is the played IOI ÷ the written IOI relative to the hand's median (analyze.ts:600–602).
- A delay counts only above a floor: 30 ms on MIDI, 60 ms on the mic (onset jitter). ⚙
- `hes` = the **2nd-largest** value, over right switches and changes, of `delay ÷ median IOI`; a delay below the floor counts as 0. So a wait at 2 or more switches is caught whatever the count (2 of 7, or 2 of 12 on a cycle), while one stray onset is not. v3's 80th percentile (nearest rank) was the 2nd-largest only for 5–9 switches and the 3rd for 10–14, so it missed waits at 2 of 11–12.
- **Fewer than 2 counted values** (a short chart, or most switches wrong): `hes` = the single value if there is one, else 0. One long wait on a 1-switch form is then still named; a take with no right switch has no `switch-wait` (its misses already fail it).
- Hands together: the larger of the two hands per switch.
- **No double counting.** The thumb-crossing evenness glitch (`rel > 1.15`, analyze.ts:605) skips bar notes of switch drills; `switch-wait` owns them. The base hesitation count (`rel > 1.5 × √tolK`, :603) still applies: a real stop is a hesitation in any drill.

| hes | Factor |
|---|---|
| ≤ 0.15 | none |
| 0.15–0.30 | `switch-wait`, sev 1.4 (at best "almost") |
| > 0.30 | `switch-wait`, sev 2 |

The thresholds and floors are calibrated per input on the two calibration accounts before the factor goes live (shadow first).

### 5.4 Pass and the coach line

> Since 2026-12-23 the notes of a switch are counted once, on the one bar (SPEC-TAKE-VERDICT.md §2, no second lock): `acc` and `chg` name the miss and lead the line, they no longer pass or fail a take. `switch-wait` stays a measure of its own.

| Verdict | Requires |
|---|---|
| clean | the base verdict clean (all notes right, which implies `acc` = 1 and `chg` = 1) and no `switch-wait` |
| almost | base ≥ almost, `acc` ≥ 0.75, `chg` ≥ 0.75 (where the form has changes), `hes` ≤ 0.30 |
| not | anything else |

- Factor `switch-miss`: sev 2 when `acc` < 0.75, sev 1.4 below 1.
- New record `TakeMetrics.switch = { ok, total, chg?: { ok, total }, hes, misses: { j, bar, why, played?, want? }[] }`; change misses (`no-ct`, and the continuation classes at changes) are in `misses`.

**The coach line is one line, in this order:**
1. a take-level diagnosis (§7);
2. the first named miss, a switch miss or a change miss;
3. the wait: "A short wait at each switch. Read the next scale a bar early." / "המתנה קצרה בכל החלפה. קוראים את הסולם הבא תיבה מראש.";
4. the normal why.

"Why?" (wrong answers only) lists the misses by bar.

### 5.5 Rubato, quarters, tempo (S10)

| Rung | Stages |
|---|---|
| SW, GSW, BSW, GP, BP (straight, written), outside the key session | Free (`analyzeFree`, `RUBATO_CLEAN` 2) → quarters (`quartersDrill`, ♩60) → tempo ladder |
| The same rungs as block-K visits in the key session | Free → tempo ladder, with **no quarters stage**, by design. K visits are `run` rungs (`sub: false`), played at their own note value. The climb starts at `FRESH_NPS` 1.0 nps (stages.ts:81), with ♩ never below `MIN_BPM` 40 (keyCoach.ts:36): 8ths at ♩40 = 1.33 nps. That is 33 % faster than the quarters stage (quarters at ♩60 = 1.0 nps), so a K visit does start a little faster. It is still acceptable without a quarters stage: the free stage comes first and teaches the switch untimed, the gate requires both keys' scales already played (§6.1), and the climb from 1.33 nps rises in small graded steps (`gradedUp`) |
| CH1–CH5, GCH, BCH written rungs (swung) | Free → tempo ladder from the level's start tempo. **No quarters stage**: `hasQuarters` excludes swing (rubato.ts:41). Kept: the start tempo is already slow (the level's range) |
| CH6–CH10 and the free R rungs | No rubato. Free-choice drills skip it through `freeAbove` and their call sites; the comment at rubato.ts:32 names it, and `hasRubato` itself checks `freeAbove`. They start on the tempo ladder at the level's start tempo |

| Stage | Switch measures | Counts toward stars / level |
|---|---|---|
| Free | `acc` gates "clean"; pauses at the bar line are shown as information ("you paused at 3 of 7 switches") | no |
| Quarters | `acc` and `hes` gate | no |
| Tempo | both | yes, full click only |

**Stretching.** `subDrill` (stages.ts:241, key session) and `quartersDrill` (rubato.ts:67, the rubato stage) stretch the notes by `k`. Both also scale `Drill.switches[].beat` / `tellBeat` and `Drill.windows[].beat` by `k`, and recompute `bar` from the meter. `ExpNote.sw` rides on the notes.

**Targets.**
- SW0–SW5: `benchNps(tier, inst)` (stages.ts:90) ⚙.
- Speed rungs: `rungTargetNps` (stages.ts:97).
- CH rungs: the level's range.

The climb is keyCoach's. The count-in, the click and the visual now-cue are always on.

### 5.6 Position (guitar, bass): honest about the input (S3)

| Input | Position | Grading |
|---|---|---|
| Mic | **Not measured.** The tracker hears pitch, not string, and folds octave errors onto the written pitch (`normalizeGuitarTake`, guitarAnalyze.ts:217–226), so not even register is observable. | D (+S) only. A self-check line after the take: "Stayed in the cued position" / "נשארתי במצב שסומן", beside the others in `selfChecks` (guitarAnalyze.ts:484). Never graded, never counted. |
| Per-string MIDI guitar (midiGuitar.ts:1–5) | String and fret are known. | **Advice only**, as `offStringCount` (midiGuitar.ts:114) does today: "3 notes outside position V" / "3 צלילים מחוץ למצב V". One item has one pass standard, whatever the input. `'auto'` channel mode (`channelBase`, :42) needs no extra rules, since nothing is graded. |
| Bass over MIDI | Not covered (no per-string bass input) | as the mic |

The brief reads "Position is yours to check." / "את המצב בודקים בעצמכם." The `SC` tag in §2 means exactly this. GP2 has no octave-shifted option.

### 5.7 Rule checks (CH6–CH10)

| Rule | Status | Change |
|---|---|---|
| 1 in-set, the bar's scale | exists: `scaleAt` reads the per-bar scale (improvRules.ts:394) | — |
| 2 no restart: the first note after a change ≤ 2 semitones from the last (≤ 3 at CH9) | partly: `connect` (:492) | a `restart` label when the jump lands on the root |
| 3 steps only | `steps` (:515–517) accepts only 1 or 2 semitones | **RC1:** `steps` also accepts a 3-semitone move when (a) the bar's scale has ≥ 7 notes and (b) no pitch of that scale lies strictly between the two notes, i.e. they are adjacent degrees. This admits the augmented 2nd of harmonic minor and of Phrygian dominant (the V of a minor ii–V–i), and nothing else: a pentatonic's minor 3rd is never a step under RC1. Inside the 8th of anticipation before a change (§3.4), either chord's scale may be used. CH7 draws its chart scales only from 7-note menu entries, so the tier-1 pentatonic entries of `MENUS` (rotation.ts:221–223), the 8-note bebop entries and `MENUS.dim` (whole-half only) are not served there; for a ii–V–I chart every chord keeps a 7-note entry, so nothing is lost. The pentatonic cards keep their own rules. |
| 4 direction holds across a change, except a range edge or a look-ahead turn | new note rule `keep-dir` | improvRules.ts |
| 5 continuous 8ths | exists: `eighths` | — |
| 6 a chord tone on beat 1 of each span | exists: `chordTonesOnBeats` / target cards | — |
| 7 the named start degree | new note rule `start-deg` | improvRules.ts |

A pass = rules 1–5 (and 6–7 where active) on ≥ 90 % of changes over two choruses.

---

## 6. Placement

### 6.1 Key session: block K "link" (S2)

| Item | Rule |
|---|---|
| Content | Today's key linked to its neighbours. First the keys a 5th up and down: SW0 (T2), SW1 and SW2 (T3). Then more distant partners: SW4 pairs (a step, a minor 3rd, a tritone; T4). Rows in topLadder.ts in the `scales` area with an explicit `block: 'K'`: `sec()` would otherwise derive `'A'` from the area (`BLOCK_OF`, topLadder.ts:67). |
| Side effects | The rows add exercises to the `scales` area's tier coverage and key-matrix cells (keyIndex.ts:469). That is intended; the SPEC-SKILL-MAP harness re-run covers it. |
| Types | `'K'` added to the block unions (keyIndex.ts:292, topLadder.ts:18) and to `ROTATION` (stages.ts:412). |
| Gate | `linkPrereqOf`, beside `cadPrereqOf` (keyIndex.ts:659; used at :828). A partner side is **open** when that neighbour's LH one-octave scale item carries stage `A-2` or a clean take (HT rungs: `A-3`). A K rung is ready when at least one side is open; `drawVary` draws only open sides. |
| Open rung | A ready K rung whose `rungNeed` is not `s = 2` (keyIndex.ts:484: 2 = at its target). **K is mastered in a key** when every K rung there has `s = 2`. |
| Rotation | **Least recently served among the available blocks, fixed for the day.** The rules are listed below the table. |
| Proof (probes `sw2/lrs.mjs`, 84 days; `sw3/lrs2.mjs`, 5,000 random patterns of 200 days) | See the table after this one. **C, D and E are never more than 4 days apart in any case**, and K is served whenever it is open and oldest (round 3: the largest gap over 5,000 patterns is 4). Lemma: an always-available block is at most `\|avail\|` ≤ 4 days from its last visit, because each day serves the oldest. |
| Share | `SHARE.rot` 0.20, unchanged. No day rules. |
| Weekly coverage | With K open every day, C, D and E fall from 2.33 to 1.75 rotation days a week, below `WEEK_VISITS` 2 (keyIndex.ts:710), whose urgent-rung logic works only inside a block. Accepted for the interim: block C's licks also run from flexible minutes, and D/E rungs reach the "other rungs" visits on long sessions. SPEC-DAILY-ALLOCATION v2 §7 replaces the rotation with need inside the Technique, Harmony and Repertoire segments, which removes the shortfall. |
| Long sessions | K rungs, mastered ones included, can also appear in the "other rungs" loop (stages.ts:486–491; `keyLadderPicks` keeps `s = 2` rungs). This is intended: a mastered link rung is a short review there. |
| Under SPEC-DAILY-ALLOCATION v2 | Its §7, and its decision S11, already read: a rotation slot is a candidate visit inside its axis segment (D, K → Technique; E → Harmony; C → Repertoire). Block K is then picked by Technique need like D; its minutes are part of the Technique dose, never a fixed slot. `rotLast` and the interim rotation are retired then. |
| Minor rows | Not in v1 (Q3). |
| Visit | A `run` rung (`runLevel`, stages.ts:424): one climb, no triplets, after the scale and harmonised visits. The scale's cold check comes first (SPEC-HOLISTIC-2 §1.4). |

**Rotation rules.**
- `avail` = the blocks of `ROTATION` (K included) that have an **unused candidate rung** in this key: the same test as today's loop, `p.chosenR.find((x) => x.rung.block === blk && !x.rung.mode && !used.has(x.lvl.id))` (stages.ts:476), plus for K the open-rung rule above. A block with nothing (block C on guitar and bass, which have no `k-keylick` rows; any block with nothing open at a low tier) is never picked, so visit 2 is never empty.
- `rotLast` (`{ C?, D?, E?, K? }`, day numbers per course) is passed in `KeyLadderOpts` (keyIndex.ts:795), so `keySessionLadder` stays pure.
- **Today's block:** (1) a block with `rotLast[b] === today` stays today's block while it has **any** rung in this key in the session's **`all`** list: the rung list `keyLadderPicks` ranks **before** its `justPassed` filter and its `per` cut (keyIndex.ts:836–861). Mastered rungs and rungs passed today are included, and the open-rung test does not apply here. If `chosenR` holds **no rung of the stamped block** (its rungs were all passed today, at visit 2 or elsewhere, e.g. SW0 in Train and SW1 at visit 2), visit 2 is the block's rung played at visit 2 today, else its first rung in `all` (a short review at its target), so a K take that masters K's last open rung keeps K and that rung as visit 2 on every rebuild. When the block still has a fresh rung in `chosenR`, visit 2 shows that rung, as for C/D/E today. **`keyLadderPicks` therefore also returns `all`** (beside `warm` and `chosenR`) to `keySessionLadder`, which today receives only those two; (2) if two blocks carry today (after a two-device merge), the first of them in `ROTATION` order that has any rung in `all`; (3) otherwise the block in `avail` (an unused **open** candidate rung in `chosenR`, as above) with the oldest `rotLast[b]`, ties in `ROTATION` order. `keyLadderPicks`' own `justPassed` filter (keyIndex.ts:752, :860) still applies to every unstamped pick.
- **Write rule, one condition:** at the start of the visit-2 take, write `rotLast[b] = today` **only if no block carries today's stamp**. Never at build time. This one condition covers the second key of a day (a block already carries today, so nothing is written) and the merge case, with no branch flag. The ladder is rebuilt many times a day (App.tsx:3509, Drills.tsx:559, :853, PracticeKeys.tsx:367, every resume), and every rebuild finds the same block through (1).
- **Storage:** a new field **`Progress.keyRotLast?: Partial<Record<CourseId, { C?: number; D?: number; E?: number; K?: number }>>`** in src/storage/progress.ts (`interface Progress`, :87), beside `drills` (:455) and `drillItems` (:137). **It is device-local in v1.** `drillItems` syncs as one server row per item (cloud/drillSync.ts), a path that carries only `ItemState` records, so `keyRotLast` cannot travel with it. `syncProgress` (cloud.ts:147) returns `rebuildProgress(results, local)` (src/storage/sync.ts:34–80), which rebuilds `Progress` from the lesson results and keeps only the local fields it names, so v6.1 adds **`keyRotLast: local.keyRotLast`** to that list, next to `gameTiers: local.gameTiers` (sync.ts:68). Without it every sync would erase the stamp and bring back V1's symptom. Test (tests/syncKeepsKeyRotLast.test.ts): a `Progress` with `keyRotLast` survives `rebuildProgress`. Two devices may then serve different blocks on the same day: harmless; rule (2) only matters if a cross-device sync of `keyRotLast` is added later. An absent block means "never served" and sorts as the oldest. Patch-only saves, merge by `max` per block. The write happens where the visit-2 take starts in the UI (the key-session take handler in Drills.tsx that calls `ksTake`, keyCoach.ts:677); `ksTake` itself stays pure.
- **Probe, V1** (`sw7/rot7.mjs`, after `sw6/rot6.mjs`, 400 days, K rungs by tier: T2 SW0 only, T3 SW0 + SW1 / SW2 when a side is open, `justPassed` modelled, 15 % or 50 % chance per K take of reaching the target): **0 flips** under the v6 rule in all six cases; the v5 rule (rule (1) on `chosenR`) would have flipped 296 times over the same runs.
- **Probe** (`sw5/rot5.mjs`, 400 days, 1–2 keys a day, 3 rebuilds per key, 10 % of sessions abandoned before visit 2, K mastering its last rung in 15 % of K takes, 10 % two-device merges): 0 changes of block across rebuilds, 0 empty visit 2s (guitar without C included), **0 K flips after mastery** (round 4 found 12–29 with v4's rule), and every merge that stamps two blocks resolves by rule (2). Gaps between visits of a block grow only with abandoned and gated days.
- **A second key the same day:** if today's stamped block has no candidate rung in that key, step (3) picks among the others; the write rule then writes nothing (a block already carries today), so the first key's block stays today's. The block served to the second key carries no stamp, so it may be served again the next day: at most one extra visit for that block, never a starvation of another (each day still serves the oldest).
- Merge: `max` per block.
- It replaces the modulo and the fall-through loop (stages.ts:473–482). A modulo over a list whose length changes by key starves blocks (round-2 probe `sw2/rot.mjs`). `keyLadderPicks` gives K `per` 1 (keyIndex.ts:846).

**The rotation probe** (`sw2/lrs.mjs`, 84 days; days per block):

| K availability | C | D | E | K | Longest gap, C/D/E |
|---|---|---|---|---|---|
| never open | 28 | 28 | 28 | 0 | 3 |
| always open | 21 | 21 | 21 | 21 | 4 |
| alternate days | 22 | 21 | 21 | 20 | 4 |
| 6 of 12 rotating keys | 23 | 22 | 22 | 17 | 4 |
| 1 day in 7 | 25 | 24 | 24 | 11 | 4 |
| random, 31 of 84 days | 23 | 23 | 22 | 16 | 4 |

### 6.2 Train → Technique

The switch families appear as families in Train → Technique (SPEC-PRACTICE-IA-3). The 12-key items live only here: SW3, SW4 cycle, SW5, SW6, GSW3–5, BSW2–4. The list run uses the same stages, `drawVary` and climb (coach.ts follows keyCoach).

### 6.3 Improvisation

- `k-changes`, `g-changes` and `b-changes` sit in the Improvisation section (courseSections.ts:31 piano; :39 guitar; bass likewise). The `*-switch` families sit in the Technique rows (:26, :36, :44). HS1–HS3 sit in `harris`.
- CH7 serves the `scale-steps` card on the CH4 chart with the rotation's per-bar scales, plus RC1.
- CH11 opens Track A T1.
- In the key session, CH1–CH5 can serve block F below T5 (SPEC-SKILL-MAP §6.3).

### 6.4 Path

| Course | Unit (en / he) | Steps | Opens after |
|---|---|---|---|
| Piano | "Switching scales" / "מעבר בין סולמות" | SW0–SW4 | the major scales in 12 keys at A-2 |
| Piano | "Through the changes" / "דרך המהלך" | CH1–CH5, CH7, the RBI hand-off | the first ii–V–I unit |
| Guitar | "Keys in one position" / "סולמות במצב אחד"; "Positions on cue" / "מצבים לפי סימן" | GSW0–GSW3; GP1–GP4 | the CAGED unit |
| Guitar | "Through the changes" | GCH1, GCH2–GCH6 | the blues unit |
| Bass | "Keys in one position"; "Two positions" / "שני מצבים" | BSW0–BSW2; BP1–BP2 | the `b-scale` unit |
| Bass | "Modes at the change" / "מודוסים בהחלפה" | BCH1–BCH3 | the walking unit |

- Mini-lesson: `src/content/mini/scaleSwitch.ts`, registered in units.ts.
- Gate page and brief (memory: path-names-and-brief, brief-before-task). The step uses `drawVary`.
- Steps go through `buildPath` (path.ts:1186).

### 6.5 Level test

| Strand | New row (each copies the **full cumulative** placement map of the row before it and adds its own family) | Position |
|---|---|---|
| Piano `hands` (`HANDS`, levelTest.ts:69) | `k-switch-2`, key 7 → `k-switch: 3` | after `scales-5` (:75) |
| Piano `lines` (`LINES`, :214) | `r('k-changes-4', 2, { …the cumulative map of `k-bebop-1`…, 'k-changes': 5 }, 0)`: key 2 (D), spec index 0 (= op 0), using `r(level, key, places, spec?)` (levelTest.ts:63) | after `k-bebop-1` (levelTest.ts:220), the first bebop ii–V–I line row |
| Piano `lines` (`LINES`, :214) | `r('harris-28', 0, { …the cumulative map of `k-hlfast-1`…, harris: 29 }, 0)` (key 0, spec index 0 = op 4, descending); then `r('harris-29', 0, { …the same…, harris: 29 }, 0)` (spec index 0 = op 0) | **after `k-hlfast-1`** (:232), the strand's last row, so the strand reads T7 (`k-harrisline-25`), T8 (`k-hlfast-1`), T8, T8. **No existing `harris` value changes:** `k-harrisline-25` keeps `harris: 20` and `k-hlfast-1` keeps `harris: 22` (the rows after `k-bebop-1` do gain `k-changes`, §6.5 bullet above), which is already monotone (2, 8, … 15, 20, 22, then 29, 29). `harris-29` is the top harris level, so both new rows place `harris: 29`: `testStart` caps a start above the top (levelTest.ts:757–760), and a player who passes HS2 or HS3 starts at HS3. Passing a T8 HS row credits the levels below 29, T8 levels included, from a T8 row: tier-consistent. `strandTakes` stays 5 (a strand of more than 9 rows, levelTest.ts:705) |
| Guitar `lead` (`G_LEAD`, :319) | `g-switch-2` → `g-switch: 3`; `g-changes-1` → `g-changes: 2` | by difficulty |
| Bass `hands` (`B_HANDS`, :400) | `b-switch-2` → `b-switch: 3` | by difficulty |

- **Every later row of the same strand also carries the new family**, at the new row's value or higher. Placement comes from the highest passed row's map (`put(strand.rungs[s.lo].places, 0)`, levelTest.ts:752). Without this, a player who passes a later row would be placed at `k-switch` 1. Later rows include `k-indep-5`, `fingers-6` and `k-classic-6` after `scales-5`, and likewise in `LINES`, `G_LEAD` and `B_HANDS`.
- New assertion in tests/levelTestCoverage.test.ts, **scoped to the new families** (`k-switch`, `k-changes`, `g-switch`, `g-changes`, `b-switch`, and `harris` from the HS rows on) on the four strands they join (`HANDS`, `LINES`, `G_LEAD`, `B_HANDS`): their placement is non-decreasing along the strand. A strand-wide assertion fails on today's data (391 drops, round-3 probe `sw3/mono.test.ts`); those are audit item A1 (§10).
- Each row is played once with `drawVary`; a missed switch counts as a miss (memory: level-test-rules).
- **Guards:** tests/levelTestPaths.test.ts (every step reachable, every tier a possible result) is the one the new rows must pass; tests/levelTestByDifficulty.test.ts (`testedLevelIds`, every guitar / bass rung proves its own level) must stay green.
- **Emphasis:** `LINES` is offered whenever emphasis ≠ classical (levelTest.ts:247). With classical emphasis the test does not place `k-changes` or the HS rows; that is intended, since those rungs are jazz-language content.

### 6.6 Course change checklist and registries

| Item | Change |
|---|---|
| Course openers (openers.ts:132) | An advanced-goals line for keys, guitar and bass: "Switch scales mid-line, in time, in all 12 keys" / "לעבור בין סולמות באמצע קו, בזמן, בכל 12 הסולמות" |
| Unit openers (`UNIT_THEMES` openers.ts:596, `unitThemeOf` :933) | Own copy for the 6 units |
| Skill map (SPEC-SKILL-MAP v7 §3.1–3.3) | `*-switch` under Technique, `*-changes` under Improvisation; secondary measure: Time |
| ladderAreas TABLE (ladderAreas.ts:21), three rows each | `'k-switch': m('scales', W('sw-degree sw-pair sw-updown sw-cycle sw-par'))`; `'g-switch'` and `'b-switch'`: the same plus `W('pos-cue pos-lick pos-diag pos-diagarp')` (guitar) / `W('pos-two pos-cue')` (bass); `harris` row (ladderAreas.ts:38): add `h24-m6chain` to its `line-jazz` list; `'k-changes'`, `'g-changes'`, `'b-changes'`: `m('line-jazz', W('ch-tones ch-outline ch-shapes ch-river ch-arps ch-start ch-steps ch-target ch-arpfree ch-free'))`, plus `ch-penta` (guitar, bass) and `ch-vamp` (bass) |
| Tonality (tonality.ts) | `TONALITY_DECIDED` (:80) entries for every new option: all `sw-*` options `major` (anchor-key material), except `sw-par` op 2 (Dorian / Aeolian / Phrygian) `minor`; `sw-par` op 1 `major` (it opens on Ionian; the harmonic-minor segment is a colour). HS1 and HS2 (`h16-chains` op 2–5) classify `major` through their "→ C6" tonic chord (tonality.ts:156–159; probe `sw2/ton.test.ts`), and `TONALITY_DECIDED['h16-chains:2']` to `':5'` are added as a guard. **`h24-m6chain` (HS3, the HS1 twin):** `classifyOption` returns from `d.tonic?.minor \|\| sp.minor` (tonality.ts:142) and from `SCALE_NAME[sp.scale]` (:152; `'six-dim-m'` → minor) **before** it reads `TONALITY_DECIDED` (:154). So the `h24-m6chain` specs carry **neither `scale` nor `minor`**, and the generator sets `tonic: { key, minor: true }` only for op 1 and op 3 (→ Cm6). The entries op 0, 2, 4, 5 `major` (→ C6) and op 1, 3 `minor` are then reached; a test asserts each option's class. (The lexicon `LEX` (tonality.ts:45) also matches "m6-dim" and "minor 6th-dim", but that is irrelevant: the decided entries return at :154 before `LEX` is reached (:156 on), so the title never decides the class. Side effect, intended: `drillMinorOf` (ladder.ts:76) and `keyFacet` (keyFacet.ts:218) make op 1 / op 3 minor-facet items.) F1 adds `rh-chains:1` (§10). tests/topTiers.test.ts:154 (0 unresolved) covers the K rows |
| Family registries (as `k-tpair`) | types.ts:5 (FamilyId, which includes guitar ids) and :157 (BassFamilyId); courses.ts:141; courseSections.ts Technique rows :26 (piano), :36 (guitar), :44 (bass) for `*-switch`, and Improvisation rows :31, :39 for `*-changes`; keyFacet.ts:71; keys12.ts:26; badges.ts:349 / :374 / :489 / :592; events.ts:189 if needed |
| Glyphs | Drawings in `GLYPHS` (Glyph.tsx:15; `GlyphKind` :2035) **and** `FAMILY_GLYPH` entries (stepGlyphs.ts:7) for the six families: `switch`, `switchneck`, `switchbass`, `changes`, `changesneck`, `changesbass`. Paper language: layered tonal sheets, no outlines. There is no `poscue` glyph: `FAMILY_GLYPH` maps families, and stepGlyphs.ts has no per-kind map (its maps are FAMILY, TOPIC, GAME_STEP, BONUS_STEP and LESSON). The GP / BP levels use their family's glyph |
| Guards | tests/coursePlacement.test.ts, levelTestCoverage.test.ts, unitOpenersAdvanced.test.ts, plus §9 |

---

## 7. Diagnostic feedback (S9)

| Point | Rule |
|---|---|
| Dispatch | `diagnose()` (diagnose/index.ts): for a switch kind, the **switch matcher takes the notes slot** in place of `matchNotes`. `noteMatcherScope` (notes.ts:264) stays false for these kinds, so `key`, `relative`, `previous-item` and `scale-type` never run. Like `matchNotes`, the switch matcher returns the intended alignment `aI` and its distance `dI`, which `matchRhythm` reads (index.ts:149). |
| Timeout | The notes slot's rule applies unchanged: a switch-matcher timeout returns `wvN` with gate `timeout`, and the rhythm matcher never fires on that take (index.ts:147). |
| Rhythm after | The rhythm matcher then runs as on every site (index.ts:149–158), so `subdivision-*` can still fire, for example 16ths for 8ths. |
| Siblings | `genSwitch` with `sib: 'stayA'`, `'stayB'`, `'restart'`, and the root-start `vary`, all with the take's own `vary` (from `vy`), through the `gen()` cache keyed on `vary` and `sib` (§4.2). Aligned with `align()` (notes.ts:121) and gated by `GATE`. The test checks that the siblings and the intended line all differ. |
| `switch-stayed` (G) | Only on forms with real switches. Fires when the take fits a stay sibling (D ≤ 0.15) better than the intended line: **`stayA`** (stayed in the anchor throughout; ≥ 75 % of tells `stayed` / `late`) or **`stayB`** (played the partner's scale throughout, from the start). The line names the key stayed in: "You stayed in C. This one moves to G every 2 bars." / "נשארתם ב־⁨C⁩. כאן עוברים ל־⁨G⁩ כל 2 תיבות." Cycles: "… This one goes round the keys." / "… כאן עוברים בין הסולמות." A take that switches once and then stays fits neither sibling: it is graded with its per-switch misses named (§5.2). D3-2 fails (staying is easier), so it is never void. |
| `switch-restart` (G) | ≥ 50 % of bar notes are `restart`, and the take fits the restart sibling. "You restarted each scale on its root. Here the line goes on." / "התחלתם כל סולם מהשורש. כאן הקו ממשיך." |
| `switch-root-start` (G, SW0 / GSW0 / BSW0) | The take fits the root-start sibling (the draw-table entry with degree 1, same direction) while the take's own entry has degree *n* ≠ 1. **Not evaluated when the take's own degree is 1** (the sibling would be the intended line). "You started on the root. This one starts on the 3rd (E)." / "התחלתם מהשורש. כאן מתחילים מהשלישית (⁨E⁩)." |
| `CaseId` | `'switch-stayed' \| 'switch-restart' \| 'switch-root-start'` (diagnose/cases.ts); catalogue rows and a `switch.ts` matcher row in SPEC-DIAGNOSTIC §3.3 / §6.2. |
| Phases | Shadow first (Phase 1a: `m.diag`, `wv`, the calibration-account label review of 0.149.1); live with SPEC-DIAGNOSTIC Phase 1b. |
| Per-switch misses | Measured errors, named in the coach line (§5.2), not diagnoses. |
| Mic policy | Piano mic: as SPEC-DIAGNOSTIC (one hand detectable; HT is `micShadow`). Guitar / bass mic: the three switch cases are `micShadow` (shadow only, whatever the phase) until the calibration accounts' labels confirm them. There is no position case: position is not measured (§5.6). |

---

## 8. UI

### 8.1 Brief texts

| Rung | en | he |
|---|---|---|
| SW0 | "C major from its 3rd: E up to E and back." | "C מז׳ור מהדרגה השלישית: מ־⁨E⁩ עד ⁨E⁩ וחזרה." |
| SW1 | "C and G major, switching every 2 bars. Keep going: the next note of the new scale, same direction." | "C ו־G מז׳ור, מחליפים כל 2 תיבות. ממשיכים: הצליל הבא של הסולם החדש, באותו כיוון." |
| SW2 | "Up in C major, down in G major. Turn at the top into the new scale." | "למעלה ב־C מז׳ור, למטה ב־G מז׳ור. בפסגה מסתובבים אל הסולם החדש." |
| SW3 | "All 12 major scales round the cycle of 4ths, 2 bars each. Never restart on the root." | "כל 12 הסולמות המז׳וריים במעגל הקוורטות, 2 תיבות לכל אחד. בלי להתחיל מחדש מהשורש." |
| SW4 | "A new key every bar." | "סולם חדש בכל תיבה." |
| SW5 | "One root, the scale changes: C Lydian, C major, C Mixolydian." | "שורש אחד, הסולם מתחלף: C לידי, C מז׳ור, C מיקסולידי." |
| CH4 | "Dm7, G7, Cmaj7: each chord's scale in unbroken 8ths. Land each chord on its next chord tone, same direction." | "Dm7, G7, Cmaj7: הסולם של כל אקורד בשמיניות רצופות. נוחתים בכל אקורד על צליל האקורד הבא, באותו כיוון." |
| CH5 | "Each chord's arpeggio. Enter on its chord tone nearest the last note." | "הארפג׳יו של כל אקורד. נכנסים בצליל האקורד הקרוב ביותר לצליל האחרון." |
| GSW1 | "C and G major in position V. Position is yours to check." | "C ו־G מז׳ור במצב V. את המצב בודקים בעצמכם." |
| GP1 | "One scale, the position changes on cue. Shift without a gap." | "סולם אחד, המצב מתחלף לפי הסימן. עוברים בלי הפסקה." |

Titles follow SPEC-DIAGNOSTIC rule B1 (hands together, the motion is named). Hebrew note names sit in bidi isolates.

### 8.2 The switch point

| Element | Form |
|---|---|
| Bar line at a switch | Accent tone, slightly heavier; never a double bar |
| Scale lane | Paper chips above the staff, one per segment. The next chip lifts 2 bars ahead at SW1–SW3, 1 bar ahead from SW4 (CHORD-SCALE-ROTATION §5.2). At the cycle seam the chip carries the enharmonic for one bar |
| Now-cue | `.staff-now` and the PulseNotes chips |
| Accidentals | As §3.6 |
| Guitar / bass | A position chip ("pos V" / "מצב V") and the window shaded on the neck diagram (`Drill.windows`, display only) |
| Emoji | none |

### 8.3 One phone screen

- At most two staff lines of 4 bars; the scale lane is folded into the chart row.
- Long items (SW3, the quarters stage) are `paged`, with the pager following the playhead.
- No vertical scroll during a take; checked at 320 / 390 px, he / en, light / dark.
- Small clean icon buttons.

---

## 9. Tests

| Test | Checks |
|---|---|
| `switchLines.test.ts` | **next**: strictly beyond; a shared note never repeated; edge turns; the look-ahead turn sets `edge`; a 3-semitone step; SW2 segments monotonic for every allowed start; dir −1. **nearest**: `p` excluded; ≤ 3 (7th chords), ≤ 4 (triads, 7♯5, maj7♯5, mMaj7); the range clause; a tie in the direction of travel |
| `switchTell.test.ts` | Every segment of every SW / GSW / BSW kind × 12 keys × every `vary` has a tell note, and the §3.3 table is reproduced. Every guitar and bass window, across all frets and keys, meets the tell lemma for the segment lengths it allows; a bass 1-bar cycle is refused. **A segment whose set equals the previous one carries no switch** (CH4 op 0 has only changes). A synthetic stay take gives ≥ 75 % `stayed` |
| `switchGen.test.ts` | Notes in range: SW6 top ≤ 102, LH ≥ 31; LH alone at `base − 24`. Each segment in its scale, ≥ 5 switches. Spelling: one letter per degree; partner spelled by letter (G♭ → C♭, B → F♯; m3 D♭ → E, G♭ → A; tritone D → A♭, E → B♭, A → E♭, B → F); every partner ≤ 7 accidentals; **no seam in any pair take**; cycles: 1 seam per start, except B by 4ths and G♭ by 5ths (0). `vary` outside `itemIdOf`; N as §4.2; default `vary` deterministic; no `form`, no `click`; `hasRubato` true |
| `vary` | Two successive free-stage takes draw different lines (`vyN` advances on stage takes, `oneFree` free takes and rubato-only takes included); after a free take the result screen shows the played line (frozen drill); `comfortKey(d) === comfortOfId(d.itemId)` for every item of the switch families, `h16-chains` and `h24-m6chain`; the siblings `stayA`, `stayB`, `restart` and root-start differ from each other and from the intended line through `gen()` (root-start excluded when the take's own degree is 1); every take kind advances `vyN` by exactly 1 (`opts.vary` from all five `applyTake` callers), and items without a draw table never get `vyN`; GSW2's table is legal in every CAGED window (N = (W − 11) × 4); the default `vary` is a legal line for every kind (SW2: degree 3); `vyN` merges by `max`; a diagnosed v6 trace stays v6 (`withDiagTrace`); a `DiagTrace` of a stage take carries `vy`; `gen()` returns the take's own line for `vary` 0 and absent alike |
| `switchMeasure.test.ts` | Perfect take: `acc` 1, clean. A wait at 2 of 7 switches fires `switch-wait` (2nd-largest delay); one stray onset does not. CH4 op 0: `no-ct` when the downbeat misses the chord tone; never `stayed`; one `no-ct` in 4 changes gives "almost" (`acc` = 1 on 0 switches, `chg` = 0.75). CH4 op 2: `no-ct` also at a real switch. A wait at 2 of 12 switches on a cycle fires `switch-wait`. SW2 played without turning gets the fixed-direction `turn` line. stayed / late / early (tell), restart / turn / repeat (bar note) named; wrong pitches read from `extras`. 25 % wait → `switch-wait` almost; 40 % → not; jitter under the floor → none; no evenness glitch on the same note. Free time: `acc` via `analyzeFree`, pauses shown only. `subDrill` and `quartersDrill` scale `switches` and `windows` |
| `diag-switch` | Correct take: nothing. Stay-in-A and stay-in-B: `switch-stayed`, never `key` / `previous-item` / `scale-type`. Restart: `switch-restart`. SW0 from the root: `switch-root-start`. A timeout blocks the rhythm fire. The `gen()` cache returns the take's own `vary` line. Rows in tests/diagNoEasyVoid.test.ts |
| `keySessionLink.test.ts` | **V1:** at T2 with K holding SW0 only, SW0 reaches its target during the visit-2 take; a rebuild keeps K, with SW0, as visit 2. **M2:** K with two rungs, SW0 passed earlier today in Train and SW1 passed at visit 2: the rebuild keeps K, with SW1, as visit 2. A guitar and a bass session never get an empty visit 2 (no C rungs); rebuilding the ladder 3 times in a day gives the same block; two keys in one day (K open in the first, closed in the second) keep the first key's block and write nothing for the second; a merge that leaves two blocks at today picks the first in `ROTATION` order. `'K'` in `ROTATION`. The `sw2/lrs.mjs` cases become tests (K never, always, alternate days, by key 6 of 12, 1 in 7, random): C / D / E never more than 4 days apart, K served when open and oldest, counts as §6.1. K mastered (all `s = 2`) behaves as K never. `rotLast` merges by `max`. Partner sides are drawn only when open. tests/keySession2.sim.test.ts: 3 days in new keys with K |
| Tonality / areas / tiers | Every new option classified (topTiers.test.ts:154); ladderAreas covers every kind; K rows carry `block: 'K'`; a `contentTierOf` entry for every level and option (SM-MAP-3 / -4); FAMILY_GLYPH and GLYPHS entries |
| Rules | RC1: `steps` accepts the augmented 2nd only between adjacent degrees of a ≥ 7-note bar scale, never a pentatonic minor 3rd; `keep-dir` and `start-deg` |
| Guitar / bass | Windows hold ≥ 8 notes of each scale; GSW notes inside the window's frets; mic takes carry no position factor (octave folding cannot fake one); per-string MIDI shows advice and leaves the verdict alone |
| Fingering | Switch-kind traces carry no `fs` and no `xs`; `evidenceEligible` is false for them |
| Level test | The new families' placement is non-decreasing along `HANDS`, `LINES`, `G_LEAD`, `B_HANDS` (N7, R2); not strand-wide (audit A1) |
| Harris HS1–HS3 | h16 with 2 bars a chord (op 2, 4, 5) and 1 bar (op 3); `h24-m6chain` op 0–5: **every note** in its chord's minor 6th-dim scale (the approach 8th included), chord tones on the beats, the approach and the next span's direction as the §2.1 span-ending rule says (range 55–86), D♭° (= G°) the only passing diminished in op 0–3, the resolution chord as the option says; m6 roots by `MINOR_NAMES` (G♯m6 in C); **every written note** (roots and scale notes) with at most one accidental of one kind and no double accidental, in all 12 tonics, HS3 and the twin (G♯m6's 7th written G); no key signature; descending is op 0 / op 4; comfort keys distinct per option; each option's tonality class as §6.6 says (specs without `scale` / `minor`); tier T8 for HS1–HS3; the two LINES rows after `k-hlfast-1`, with `harris` non-decreasing and no existing row changed |
| F1 | The generated titles of `h16-chains` op 0 and `rh-chains` op 1, and the levels `harris-16` and `k-reharm-6`, do not contain "family of dominants"; `rh-chains:1` classifies `neutral` via `TONALITY_DECIDED`; topTiers.test.ts:154 still finds 0 unresolved |
| Screens | 320 / 390 px, he / en, light / dark: SW1, SW3 paged, GP1 |

---

## 10. Build plan and fix items

| Phase | Content | Size |
|---|---|---|
| F1 (pre-existing error, independent) | Two chromatic chains (E7 E♭7 D7 D♭7 → C) are called "the family of dominants". BARRY-HARRIS-THEORY §2 defines the family as dominants **a minor 3rd apart**. The content is unchanged; every site is corrected (listed in §10.1). | XS |
| P0 | `switchLines.ts` (next, look-ahead turn, nearest, tell, stay), `vary` + `drawVary` + default, `ExpNote.sw`, `Drill.switches`, spelling (§3.6), `genSwitch` SW0–SW4 | M |
| P1 | `TakeMetrics.switch`, the factors, the classes with `extras`, the change measure, the floors and the 2nd-largest-delay statistic; the `analyzeFree` path; `subDrill` / `quartersDrill` scaling; the evenness exclusion; `ItemState.vyN`; TakeTrace v6 `vy`, `withDiagTrace` with `max`, `DiagTrace.vy`; the `gen()` cache key; the `comfortKey` / `comfortOfId` option (switch families, `h16-chains`, `h24-m6chain`), fixed order `:pb4` then `:op<n>`; the fingering exclusion | M |
| P2 | Piano placement: `k-switch` registries, levels, tonality, Train, block K (least-recently-served rotation with `rotLast`, `linkPrereqOf`), topLadder / ladderAreas rows, path unit, mini-lesson, openers, level-test rows (the new family on every later row), glyph drawings | M |
| P3 | Diagnosis: `diagnose/switch.ts`, the three cases in shadow, dispatch and timeout, the label review | S |
| P4 | SW5, SW6; HS1, HS2 and HS3. `h16` needs a bars-per-chord parameter (today `b0 = i * 4`) and lifts the option clamp (`opOf(s, 1)`, generate.ts:3942). `h24-m6chain` reuses the chain's bars-per-chord loop with m6 chord tones and the `six-dim-m` scale per chord, the **in-scale span ending** (§2.1 HS3 notes; not h16's chromatic approach), `MINOR_NAMES` spelling and the resolution option. Size **M** | M |
| P5 | `k-changes` CH1–CH5 (scale per chord from `menuFor`), CH7 + RC1; then CH6, CH8–CH10 with `keep-dir` and `start-deg`; the RBI hand-off | M + M |
| P6 | Guitar: `g-switch`, `g-changes`, windows for tab and display, GP1–GP4, the self-check line, MIDI advice line | L |
| P7 | Bass: `b-switch`, `b-changes`, BP1–BP2, BCH2 from `b-impro-11`, BCH3 as a new kind | M |

### 10.1 F1 sites

| # | Site | Today | Change |
|---|---|---|---|
| 1 | generate.ts:3883, comment on `H16_ROOTS` | "the family of dominants (half steps down)" | "dominants a half step apart" |
| 2 | generate.ts:3927, comment | "h16: the family of dominants as lines" | "h16: chromatic dominants as lines" |
| 3 | generate.ts:3963, h16 op 0 title | "the family of dominants as lines: …" | "Dominants a half step apart as lines: … → C6, a half step into each chord" / "דומיננטות בהפרש חצי טון כקווים: … → C6, חצי טון לכל אקורד". The "→ C6" stays, so the class stays `major` (tonality.ts:156–159) |
| 4 | generate.ts:6351, comment | "the family of dominants as lines" | "chromatic dominants as lines" |
| 5 | generate.ts:6353, level `harris-16` | "The family of dominants as lines: …" | "Dominants as lines: a half step into each chord" / "דומיננטות כקווים: חצי טון לכל אקורד" |
| 6 | generate.ts:4947, `rh-chains` op 1 title | "The family of dominants: E7 E♭7 D7 D♭7 → C, then on to F" | "Dominants a half step apart: …" / "דומיננטות בהפרש חצי טון: …" |
| 7 | generate.ts:6437, level `k-reharm-6` | "Chains: ii–Vs by whole steps, the family of dominants" | "Chains: ii–Vs by whole steps, dominants by half steps" / "שרשראות: ii–V בטונים, דומיננטות בחצאי טונים" |

- **Tonality.** `rh-chains` op 1 classifies `neutral` today only through the lexicon match "family of dominants" (tonality.ts:44, :163; probe `sw2/ton.test.ts`). F1 therefore adds `TONALITY_DECIDED['rh-chains:1'] = ['neutral', 'a chromatic dominant chain, no single tonic']` and re-runs topTiers.test.ts:154.
- **Unchanged.** The correct uses elsewhere refer to the minor-3rd family: commonTone.ts:7, :243; whichBrother.ts:1; gameTiers.ts:713; reharmColor.ts:214; coach.ts:254; depthMaps.ts:34; Arcade.tsx:664; WhichBrother.tsx:1.

### 10.2 Audit item A1 (pre-existing, later)

Placement monotonicity across today's level-test strands: 391 drops (round-3 probe `sw3/mono.test.ts`), in piano `comp` (74 per emphasis) and `chords` (8), guitar `jazz` (34), `rhythm` (12) and `chords` (8), bass `walk` (16), `chords` (6) and `B_HANDS` (`b-first` 4 at row 0, then 1), and drums. Check per drop whether `mergePlaces` across strands covers it (placement reads only the highest passed row, levelTest.ts:752). Not part of this build; the switch build adds only its scoped assertion (§6.5).

**Dependencies.**
- The tier entries with `owner:SW-T` basis need docs/AUDIT-CONTENT-TIERS.md (SPEC-SKILL-MAP phase 2a) with the owner's sign-off. SM-MAP-4 blocks SKILL-MAP phase 2b until then; the content can ship before, with the entries pending.
- Block K under SPEC-DAILY-ALLOCATION: P2 ships the interim rotation; DAILY-ALLOCATION phase "key session" absorbs K as a Technique candidate.
- `npx tsc -b` before every commit; the course-change guards in every phase; an independent spec-only review before P0 and before P6.

---

## 11. Open questions (with recommendations)

| # | Question | Recommendation |
|---|---|---|
| Q1 | Block K as a 4th rotating block, or replacing a day of C/D/E? | **A 4th block, served least recently first among the available blocks** (§6.1): C/D/E keep 1 in 3 while K is gated or mastered, 1 in 4 while it is open, and are never more than 4 days apart. Under DAILY-ALLOCATION v2, K becomes a Technique candidate, so the question then disappears |
| Q2 | HS2's order | **Answered by the owner, 2026-11-29:** both orders, as two options, descending first. He added HS3, the family of minor 6ths, in both orders with C6 or Cm6 as the resolution (§2.1) |
| Q3 | Minor rows in block K | Leave them out of v1. Later: harmonic minors a 5th apart, which change **3** notes (A vs E: D, F, G♯), at T4 |
| Q4 | Pentatonic split over the blues | Major over I, minor over IV and V; the brief names the other habit. Musically sound: C minor pentatonic gives F7 its ♭7 and G7 its ♯9 / ♭13 |
| Q5 | Tier values as owner decision SW-T | Accept them; record them in AUDIT-CONTENT-TIERS when it exists (§10) |
| Q6 | Bass B2 / B4 on transferred guitar sources | Build them, flagged as transferred (pedagogy transfer, not theory) |
| Q7 | Six new families | Yes (D13; own units and glyphs) |

**FYI for the owner before P0 (no answer needed).**
- You asked for "continuing to the nearest note of the new scale".
- The spec reads that as the nearest note **in the direction the line is moving** (`next`). A shared note is never repeated, and the line never steps back at the bar line.
- Pure "nearest", which may step back, is used only where chord tones are the target (CH5, CH9, BCH3).

**Settled by coordinator decisions on rounds 1 and 2.**
- `next` for every scale rung, `nearest` for chord-tone rungs (S11).
- Tell notes (S1).
- The rotation over available blocks plus the DAILY-ALLOCATION segment (S2).
- No position measurement on the mic, and MIDI as advice (S3).
- HS2 on the minor-3rd family and fix item F1.
- Round 2:
  - switches only at set changes; chord rungs by continuation and a downbeat chord tone (N1);
  - the least-recently-served rotation (N2);
  - the `vyN` counter, `withDiagTrace` keeping v6, `DiagTrace.vy` (N3);
  - the bass lemma (N4);
  - spelling without fallback (N5);
  - F1 complete (N6);
  - level-test monotonicity (N7).

---

## 12. Change log

**v6.1 (2026-11-29), round 6 CLEAN; its minor notes folded without another round.**
- **M1:** `keyRotLast` is device-local in v1; `keyRotLast: local.keyRotLast` added to `rebuildProgress`'s kept fields (sync.ts:34–80, beside `gameTiers` :68), with a test; the "same path as `drillItems`" claim corrected; the write moved to the UI take start.
- **M2:** rule (1): if `chosenR` holds no rung of the stamped block, visit 2 is the block's rung played today, else its first rung in `all`; `keyLadderPicks` also returns `all`; a two-rung test.
- **M3:** the span ending's tie-break (smaller `k`, then `t − 1`), the approach inside the range, the HS line's start (the first chord's lowest root in range, going up), odd-numbered notes on the beats.
- **M4:** GSW2's legal starts found by simulation against both keys' windows, in any tuning.
- **M5:** `hasDrawTable` reads the option; `drawVary` takes the spec.
- **M6:** the §4.2 N table (GSW2, `ch-river` / `ch-arps`, `ch-vamp` op 0) and D5's wording.
- **M7:** `ExpNote.spell` on every HS note; the `harris-25` F vs E♯ difference recorded as accepted.
- **M8:** "no existing `harris` value changes".

**v6 (2026-11-29), answering review round 5.**
- **V1:** rule (1) tests the stamped block against `all` (before `justPassed` and `per`); visit 2 keeps the rung just played; a T2 test with K holding SW0 only; `sw7/rot7.mjs` with `justPassed` modelled: 0 flips (the v5 rule: 296) (§6.1, §9).
- **V2 (option a):** HS1, HS2 and HS3 at **T8**, beside `harris-16/-17/-18/-21…-24` (topLadder.ts:196 / :200, RESEARCH-TOP-TIERS:473); HS3 stays at HS2's tier (owner: the m6 family equal to the dominant family); their LINES rows go after `k-hlfast-1`; `k-harrisline-25` keeps 20 and `k-hlfast-1` keeps 22; no existing row changes; prerequisites unchanged and now at or below the rung's tier (§2.1, §6.5).
- **Minor 1–10:** the m6-dim scale written 1 2 ♭3 4 5 ♭6 6 7 with ≤ 1 accidental per note, G♯m6's 7th as G (the G of G°), the §9 test over every written note (`sw7/spell7.mjs`: 0 doubles); the exact span-ending rule (range 55–86, search k = 1…6, the next span's direction `sign(t − a)`); GSW2's per-window table (N = (W − 11) × 4); which chord kinds have tables; `opts.vary` for `applyTake`; the LINES rows written as `r(level, key, places, spec)`; the lexicon remark (decided entries return first); no key signature on HS rungs; the second key's unstamped block (harmless); `Progress.keyRotLast` in src/storage/progress.ts.

**v5 (2026-11-29), answering review round 4.**
- **U1:** m6 roots (and the Cm6 resolution) by `keyName(root, true)` (`MINOR_NAMES`) in HS3 and the HS1 twin: Bm6 G♯m6 Fm6 Dm6 in C (the owner's G♯m6); ≤ 6 accidentals in all 12 tonics (`sw5/spell5.mjs`); the §9 row asserts it.
- **U2:** the in-scale span ending: the last 8th is a note of the current scale a half step from the target next-chord tone; it always exists; §9 stays strict (every note in its scale); `sw5/hs3line5c.mjs`: 0 failures; h16's chromatic approach not reused.
- **U3:** HS3 at T7 beside HS2; the H-5 justification dropped.
- **U4:** a block stamped today stays available while it has any candidate rung; one write condition ("only if no block carries today"); `rotLast` storage and write site; `sw5/rot5.mjs`: 0 flips after mastery.
- **U5:** `vyN` advanced in exactly two places (`applyTake`; the stage branch at Drills.tsx:2253), only for kinds with a draw table.
- **U6:** `vary` = an index into a per-kind ordered draw table; defaults are first legal entries (SW2 degree 3); `switch-root-start` skipped when the take's own degree is 1.
- **Minor 1–17:**
  - prerequisites: `harris-25` (the scale) for HS3, `harris-18` for the twin;
  - "HS1–HS3" in D2 and §6.3; the P1 comfort-key list;
  - `h24-m6chain` specs without `scale` / `minor`, `tonic.minor` only on op 1 / 3, tested; the lexicon remark corrected;
  - level-test guard levelTestPaths.test.ts; the LINES rows named (after `k-bebop-1`; the HS rows before `k-harrisline-25`); classical emphasis stated; the `harris` cap (`harris: 29`, `testStart`);
  - `hes` with fewer than 2 values; the `chg` denominator (every chord change, real switches included);
  - the CH chord-scale set is the rotation's per-bar pick (D4); "Again" draws its new line on the brief, before the count-in; `open` outside the key session;
  - `rotLast` storage, absent value and write site; the `:pb4` / `:op<n>` order;
  - 8-note scales as single lines cited to `harris-18` / `harris-25`; the trace-version note; the header states the working tree and which probes were re-run.

**v4 (2026-11-29), answering review round 3.**
- **R1:** `avail` = blocks with an unused candidate rung (no empty visit 2 on guitar / bass); `rotLast` passed in `KeyLadderOpts`; today's block sticky for the day; `rotLast` written once, when the visit-2 take starts; two keys in one day and a two-block merge defined (§6.1).
- **R2:** the monotone-placement assertion scoped to the new families on their four strands; the 391 existing drops logged as audit item A1 (§6.5, §10.2).
- **R3:** `comfortOfId` extended with the option (`op0` when absent), `option ?? 0` in `comfortKey`, a round-trip test (§4.2).
- **R4:** `DrillSpec.sib` (outside `itemIdOf`) in the `gen()` key; siblings `stayA`, `stayB`, `restart`; root-start as a `vary` (§4.2, §4.4, §7).
- **R5:** `acc = 1` with no switches; `chg ≥ 0.75` in "almost"; `chg` in `TakeMetrics.switch`; change misses in the coach line (§5.2, §5.4).
- **R6:** switch vs change decided by the chord-scale set on every chord rung; `no-ct` at every chord change (D4, §3.3, §5.2).
- **R7:** the stale level-test draw fixed (`vyN`, all sides open); the take's drill frozen for the result screen; `vyN` advanced at the take-completion sites, `oneFree` and rubato-only included (§4.2).
- **R8:** SW4 pairs upward only, N = 14 (§2.1, §3.6, §4.2).
- **Minor 1–17:** the bass bound n ≥ 2k − 1 with W = 11–12; the BSW1 row with v3-rule figures; hesitation = the 2nd-largest delay (catches 2 of 12); the K speed rationale corrected (33 % faster, still acceptable); `turn` relative to the written direction, with a fixed-direction line; "≥ 5 switches" only for rungs with a partner or cycle; the SW5 wraps change 2 notes; trace `v: 6` from `takeTrace`, the cast, "diagnosed" stage takes; N re-indexing when a side opens; stay siblings defined (stay-in-B = the partner's scale throughout); the chord-rung stay line; "the first note at the change"; no signature for SW4 pairs; CH N explained; CH7 and the 8-note entries; citations (`quartersDrill` rubato.ts:67, F1's unchanged list, a concrete F1 test); `harris-16`'s options climbing separately stated as intended.

**v3.1 (2026-11-29), post-v3 owner decision (round 3 reviews v3; these changes are not in its scope).**
- **Q2 answered:** HS2 offers both orders, descending (E7 D♭7 B♭7 G7 → C6, op 4) first, ascending (op 5) second.
- **New HS3** (`harris-29`, kind `h24-m6chain` op 0–3): the family of minor 6ths, Bm6 A♭m6 Fm6 Dm6 (and ascending), 2 bars each, on minor 6th-dim scales with D♭° (= G°) shared, resolving to C6 or Cm6. Verified in BARRY-HARRIS-THEORY §3–§4 (lines 32–80); the coordinator's "§3a" is the doc's §4 ("Eight ways to express one dominant"). T8, one step above HS2, because the doc reserves the full m6 family for the Harris way's top tier. The V7-bass caveats are explained as not applying to a chain resolving to C. A♭m6 spelling kept, with the reason. Voicings out of scope, pointing to `h10-minor6dim`, `k-sharm` and `k-dimcol`.
- **HS3 wired everywhere HS2 is:** generator (P4), tier, prerequisites, comfort key, tonality entries, the `harris` ladderAreas row, level-test rows (LINES, monotone), tests, and the checklist via §6.6.
- **Sweep:** HS1 gains its important-minor twin (`h24-m6chain` op 4–5, [EXT]); Track B and the CH rungs need no change.

**v3 (2026-11-29), answering review round 2.**
- **N1:** a switch only at a pitch-set change. Chord changes that keep the set are `kind: 'change'`, measured by continuation and a chord tone on the downbeat (`no-ct`). CH4's written line enters each chord on its next chord tone; new "+C" tag; the tell guarantee is limited to the SW rungs (D4, §2, §3.3, §3.4, §5.2).
- **N2:** least-recently-served rotation with `rotLast`, simulated in `sw2/lrs.mjs`: no starvation, and C/D/E at most 4 days apart under every availability pattern (§6.1).
- **N3:** `ItemState.vyN`, advanced by every sounding take including stage takes; `withDiagTrace` keeps v6; `DiagTrace.vy` (§4.2).
- **N4:** when both sides are short the line goes toward the longer run; `edge` = a turn at the switch; the tell lemma with its two cases; bass cycles 2-bar only; a window sweep test (§3.1, §3.3).
- **N5:** m3 as an augmented 2nd and the tritone as a diminished 5th where needed, so no pair ever has a seam; the seam count per cycle start, checked in `sw2/seam.mjs` (§3.6).
- **N6:** F1 lists all seven sites, adds `rh-chains` op 1 and `TONALITY_DECIDED['rh-chains:1']` (§10.1).
- **N7:** the new family on every later level-test row; the monotone-placement assertion (§6.5).
- **Minor 1–19:**
  - versions: SKILL-MAP v7, DIAGNOSTIC v12.4, DAILY-ALLOCATION v2, HOLISTIC-2 v20;
  - the §3.3 table with the v2-rule numbers;
  - `late` in 1-bar segments;
  - the real pass rule (3 takes on 2 days); cross-device `max`;
  - the fingering exclusion via `fs` / `CLASSED_FAMILIES`;
  - the cache key `vary ?? 0`;
  - the `aI` / `dI` hand-off and the mic policy;
  - K visits without a quarters stage, with the reason; K in the long-session loop; weekly coverage under the interim rotation;
  - the 80th-percentile hesitation;
  - RC1 restricted to ≥ 7-note scales and "no pitch strictly between";
  - SW2 N = 16 and its start pitch;
  - SW5 prerequisites for harmonic minor and the Aeolian;
  - HS1 / HS2 comfort keys and HS1's final chord;
  - no `poscue` glyph (no per-kind map);
  - the Technique section rows cited;
  - the next-versus-nearest FYI;
  - HS tonality.
- **Q2:** the HS2 order E7 D♭7 B♭7 G7 → C6, as a one-line owner question.
- **Correction:** improvisation rungs skip rubato through `freeAbove` and their call sites, not through a check of their own in `hasRubato` (rubato.ts:32 is only a comment).

**v2 (2026-11-29), answering review round 1.**
- **S1:** tell note plus bar note, the look-ahead turn guaranteeing a tell, classes and `switch-stayed` read at the tell (§3.3, §5.2, §7).
- **S2:** rotation over available blocks; "mastered" defined; K as a Technique candidate under DAILY-ALLOCATION (§6.1).
- **S3:** register window dropped; position is a self-check; MIDI advice only; GP2 op 2 removed (§5.6).
- **S4:** `vary` default, `drawVary` over `ItemState.takes`, TakeTrace v6 `vy`, the `gen()` cache key, the plan cache, `comfortKey` option, fingering exclusion, entry points, the pass on distinct lines (§4.2).
- **S5:** partner spelled by letter; one seam per cycle (§3.6).
- **S6:** SW2 fixed directions and start constraint; lengths and switch counts; melodic minor excluded; SW6 range from generate.ts:569; LH from :623; partner gate on both sides; the range clause for nearest (§3, §4.3, §6.1).
- **S7:** arpeggio bounds ≤ 3 / ≤ 4, common tone excluded; BCH3 a new kind (§3.2, §2.3).
- **S8:** RC1 for `steps` (§5.7).
- **S9:** dispatch, timeout, rhythm after; `switch-root-start` (§7).
- **S10:** stretching of `switches` / `windows`; `analyzeFree`; no quarters stage for swung CH rungs; free R rungs not rubato; no `drill.click` (§4.3, §5.5).
- **S11:** `next` stated as the owner's nearest-in-direction reading (D3, §3.1).
- **Harris:** HS2 on the minor-3rd family; HS1 flagged [EXT]; F1 label fix; P4 resized (§2.1, §10).
- **Minor notes 1–19:**
  - versions SKILL-MAP v7, DIAGNOSTIC v12.3, DAILY-ALLOCATION v1;
  - the §5.7 rule reference; `quartersDrill` named;
  - 3 notes for harmonic minors; SW5's plural changed degrees and `spellMode`;
  - `mode-par` as SW5's predecessor; pentatonic sound;
  - the redundant clean row removed; `1.5 × √tolK`; the evenness exclusion; the median, the ms floor and `extras`;
  - the K content name, explicit `block: 'K'` and its matrix effect;
  - tonality entries; per-family ladderAreas rows and GLYPHS drawings;
  - guitar Technique per D5; cumulative level-test maps and `vary`; bass levels renumbered;
  - the AUDIT-CONTENT-TIERS dependency; no day rules; the tests added.

---

## App evidence (checked 2026-11-29 in the working tree of `redesign-v2`, head 798fddaf)

| Reference | What |
|---|---|
| generate.ts:78, :393, :553, :569, :623 | `scaleIntervals` (melodic down), `itemIdOf`, `genScale`, the 3–4-octave base, the LH-alone register |
| generate.ts:3884–3887, :3942, :6353 | `H16_ROOTS` (op 0 chromatic), `opOf(s, 1)`, the `harris-16` title |
| tendency.ts:129, :164, :220, :227, :500 | `TakeTrace` v1–v5, `fs`, `CLASSED_FAMILIES`, `takeTrace`, `ownFingering` (per-note log only) |
| storage/takeTraces.ts:80–83, :88–98; storage/drillMerge.ts:76; fingering/evidence.ts:43, :48 | `withDiagTrace` (writes `v: 5`), `DiagTrace`, `takes` merged by `max`, `evidenceEligible` |
| ladder.ts:31–46, :136; rubato.ts:58–62 | `PASS_TAKES` 3 / `PASS_DAYS` 2 / `PASS_SHARE` 0.95; `takes += 1` on timed takes only; `withStageTake` |
| generate.ts:94, :3883, :3927, :3963, :4947, :6351, :6437 | `MAJOR_NAMES`; the F1 sites |
| tonality.ts:44, :156–159, :163 | the lexicon ("family of dominants" → neutral), the tonic-chord class |
| levelTest.ts:752; keyIndex.ts:710; stages.ts:81, :486–491; keyCoach.ts:36 | placement from the highest passed row; `WEEK_VISITS`; `FRESH_NPS`; the other-rungs loop; `MIN_BPM` |
| rotation.ts:221, :223, :239 | the default I / ii / V-maj menus (one pitch set over a ii–V–I) |
| diagnose/notes.ts:121, :264, :324; diagnose/index.ts:147–158 | `align`, `noteMatcherScope`, `gen()` cache key; the notes timeout and the rhythm slot |
| plan.ts:109 | planner `genCache` by `JSON.stringify(spec)` |
| tonality.ts:80, :136, :154; tests/topTiers.test.ts:154 | `TONALITY_DECIDED`, `classifyOption` generating with no `vary`; 0 unresolved |
| midiGuitar.ts:1–5, :42, :114 | per-string MIDI, `channelBase`, `offStringCount` (advice, never a grade) |
| guitarAnalyze.ts:217–226, :484 | octave folding, `selfChecks` |
| rubato.ts:32–41, :67, :107 | `hasRubato` (form / click / improv), `hasQuarters` (no swing), `quartersDrill`, `analyzeFree` |
| analyze.ts:222–235, :522, :545, :600–605, :1163, :1246 | exact matching, `analyzeTake`, `extras`, IOI ratio, hesitation and glitch rules, verdict, `extras` out |
| stages.ts:73, :77, :90, :97, :109, :241, :412, :424, :473–480 | speed tables, `benchNps`, `rungTargetNps`, `comfortKey`, `subDrill`, `ROTATION`, `runLevel`, the rotation loop |
| keyIndex.ts:292, :469, :484, :659, :828, :846 | block union, area rows, `rungNeed`, `cadPrereqOf`, the prerequisite check, `per` |
| topLadder.ts:18, :67, :88–91 | block type, `BLOCK_OF`, the mode rows |
| improvRules.ts:394, :492, :515–517 | `scaleAt`, `connect`, `steps` |
| keyMoves.ts:39; modeScales.ts:109, :198 | `spellDeg`; `spellMode`; `mode-par` |
| bass.ts:1070, :1080; bassNiche.ts:800, :1217; guitarCore2.ts:676, :954 | `nearest` (keeps the common tone), `modal`, `b-impro-11`, `g-impro-5` |
| guitar.ts:163, :895 | `windowScale`, `cagedWindow` |
| levelTest.ts:69, :75, :214, :319, :400 | strands |
| courseSections.ts:31, :39; openers.ts:132, :596, :933; stepGlyphs.ts:7; Glyph.tsx:15, :2035; path.ts:1186 | sections, openers, glyphs, `buildPath` |
| BARRY-HARRIS-THEORY.md §2, §9; BARRY-HARRIS-METHOD.md F2.1 | the family (minor 3rds); no family movement in one bar; the dominant-chain rules |
| SPEC-DAILY-ALLOCATION.md §3, §7 | segments; the key session's visit budgets become segment minutes |
