# Piano exercise gaps: a systematic audit (2026-11-29)

Read-only audit of `redesign-v2` at `f3c61db7` (0.149.0). The only file this audit adds is this one.

**The question (owner).** The owner keeps finding standard exercises the app lacks. The latest example: switching scales mid-run, such as every 2 bars around the cycle, or up in one key and down in another, continuing to the nearest note of the new scale. He wants the full list at once.

**Method.**
1. **Inventory.** A throwaway vitest script, run and then deleted, printed `catalog()` for every piano family. That covers 54 families and about 740 levels. I also read:
   - `stages.ts`, the key session (A-1…A-8 scale, B-1…B-6 harmonised, rotating blocks C/D/E);
   - `harmLadder.ts`, `keyIndex.ts`, `ladderAreas.ts`;
   - `rotation.ts` and `improvRules.ts`, the RBI engine and its 70+ rule cards;
   - the generators of `hl-outline`, `h16-chains`, `digital`, `km-line`, `mode-par` and `genDoubleNotes`.
2. **Comparison.** Each exercise was checked against the canonical sources listed under Sources below.

**Source tags.**
- **[V]**: verified in an earlier repo research pass. The doc that verified it is named, and the URL comes from that doc.
- **[PK]**: known published content not yet fetched (after the verification pass, see §5).

**Verification pass (same day, §5).** A second pass fetched sources for the [PK] rows:
- **Now [V]:** the RCM 2022 technique charts, Hanon's structure, Levine's chapter list, the Bergonzi series and the topics of Vols. 2 and 5, Galper's forward-motion concepts, Dohnányi's sections, and a published "up in one scale, down in the next" drill.
- **Still [PK] or unverified:** marked in place.

By the "only verified theory" rule, a row still marked [PK] needs one fetch before it is built.

**Tiers.** T0–T8 as in RESEARCH-TOP-TIERS §2.1: T*n* ≈ ABRSM/RCM grade *n*, and T8 = diploma entry.

**Axes.** The new piano skill map (AUDIT-SKILL-MAP §3): Technique, Touch, Time, Harmony & voicings (Harm), Comping, Solo piano, Improvisation (Impro), By ear, Reading.

**Measurability.**
- **D**: deterministic notes, graded note by note, as now.
- **D+T**: deterministic, plus a timing metric that is new.
- **R**: free playing, graded by rule checks (`improvRules` / `freeCompCheck` style).

---

## 0. What the app already covers (so it isn't proposed again)

The catalogue is deep. The rows below are **not** gaps. They exist in at least one real form.

| Area | Exists (family-level) |
|---|---|
| Scales | Major, 3 minors, chromatic, all 7 modes, the 7 modes of melodic minor and of harmonic minor, whole-tone, both diminished scales, pentatonic, blues, bebop dominant, the 4 Harris 6th-dim scales. Each comes HS, HT, contrary, a 3rd/6th/10th apart, formula, 1–4 octaves, 16ths. Plus rhythm variants (`scales-11`), parallel and derived mode runs (`k-modes-9/10`), octaves (`advanced-1/3/9/10`), and double 3rds/6ths in one hand (`advanced-4`) |
| Arpeggios | Triads with inversions, dom7 and dim7 from every note, maj7/m7/ø7, 4 octaves, contrary, broken/blocked chords, alternate-note four-note chords (`arpeggios-17`) |
| Fingers | Five-finger, Hanon 1–20 and 39–43, held notes (Pischna/Dohnányi style), trills, repeated notes, thumb under, ornaments, rotation, Czerny-style velocity, leaps, hand crossing |
| Touch | Legato/staccato/portato, crescendo/diminuendo shapes, accents, top-voice voicing, balance, una corda (MEASUREMENT-AUDIT G13), pedal (legato, syncopated, half) |
| Time | Subdivisions, 3:2 / 4:3 / 5:4 / 7:4, hemiola, odd meters, displacement, metric modulation, the click on 2 & 4 with gaps |
| Harmony | Shells, rootless A/B, drop 2/3/2&4, four-way close, So What and quartal, Kenny Barron, upper structures, the whole 6th-dim system (48 `k-sharm` levels), reharm (24), voice leading, chromatic mediants, colours of the diminished, cadence charts (28) |
| Lines | Harris rules, ABCs, pivots, chromatic scales, scale outlines, 3-to-♭9, triplet rules; bebop lines over forms; triad pairs (16); guide tones; digital 1-2-3-5; Coltrane matrix; enclosure licks through the scale (`k-keylick`) |
| Comping / solo | Comp rhythms, bossa/samba, montuno/cha-cha/mambo/bolero, gospel, soul-jazz, organ, stride, boogie, walking LH, solo textures (20), endings and intros |
| Improv | RBI rotation (Track A chord-scale, Track B Harris), 70+ rule cards including `scale-steps`, `smooth-changes`, `eighth-river`, `off-the-beat`, `bebop-entry`, `motif-dev`, `double-time` |

---

## 1. Missing exercises

Impact: **H** = a standard exercise most teachers assign at that tier and that the owner would notice. **M** = common. **L** = niche or style-only.

### 1a. Scale switching and "running the changes" (the owner's family; detail in §3)

| # | Exercise | One line | Source | Tier | Axis | Meas. | Impact |
|---|---|---|---|---|---|---|---|
| G1 | **Scale from any degree** | The key's scale started and turned on every degree, with the key's own fingering; the entry skill for every switch | Harris "Any Scale Degree as the Tonic" (R2 title) [V CHORD-SCALE-ROTATION §4.2]; Harris ABCs [V BHM]. Classical "start on any degree" practice [PK] | T2–T3 | Technique | D | **H** |
| G2 | **Two-key switch on the bar** | Continuous 8ths, C major for 2 bars then G major for 2, continuing to the next note of the new scale in the same direction | Practice in Aebersold-style key drills [?]; see §3.1 | T3 | Technique | D+T | **H** |
| G3 | **Around the cycle, every 2 bars, then every bar** | Continuous line through all 12 major keys by 4ths or 5ths, without restarting at the root | As G2; the cycle-of-4ths order is in the app's own `ALL12` [?] | T3–T4 | Technique | D+T | **H** |
| G4 | **Up in one key, down in another** | Ascend in key A and turn at the top into key B's descent (C up / F down, then by step, by m3, by tritone) | **[V]** over chords: up in the current chord's scale, down "on the scale of the next chord", each pass starting a step higher (Piano With Jonny, <https://pianowithjonny.com/piano-lessons/the-ultimate-2-5-1-jazz-scale-exercise/>). The key-pair form (no chords) is the owner's extension | T3–T5 | Technique | D | **H** |
| G5 | **Parallel quality switch** | One root, the scale changes: C major → C mixolydian → C dorian → C harmonic minor every 2 bars, continuous | Aebersold scale menus per chord [V AEB]; `mode-par` exists but runs each mode separately from the root | T4–T5 | Technique | D | M |
| G6 | **Chord-scales through ii–V chains** | Continuous 8ths, one scale per chord, nearest-note continuation: ii–V–I, ii–Vs down whole steps, the cycle of ii–Vs | Aebersold Vol. 3 / 16 (ii–V–I, cycles) [V AEB]; Levine Ch. 3 chord/scale [V LEV-R] | T4–T5 | Impro | D | **H** |
| G7 | **Harris dominant scales round the full cycle** | `h16` extended: 12 dominants, 2 bars each then 1, the half-step rules, chord tones on beats, a half step into each chord | R1/R2 dominant rules [V]; `h16` op 1 exists with only 4 dominants | T6 | Impro | D | **H** |
| G8 | **Running the four related dominants into each other** | G7 → B♭7 → D♭7 → E7 lines, 2 bars each (not 1) | R2 title "Running the Four Related Dominant 7th Scales into Each-Other" [V]. Owner left H7 out at 1 bar a chord on 2026-11-23; this asks again at 2 bars | T7 | Impro | D | M (owner Q) |
| G9 | **Arpeggios through changes, nearest chord tone** | 7th-chord arpeggios bar by bar, each one starting on the chord tone nearest the last note | Hal Crook "chord-tone solos" [V HC]; the bass course has `nearest` (`bass.ts:1070`); piano `form-arp` restarts | T4 | Impro | D | **H** |

### 1b. Classical technique

| # | Exercise | One line | Source | Tier | Axis | Meas. | Impact |
|---|---|---|---|---|---|---|---|
| C1 | **Hand-over-hand arpeggios** | Triad broken across both hands up 3–4 octaves, LH crossing over | **Unverified.** It is **not** in the RCM 2022 technique (Prep A–L10 checked, §5); it is a method-book staple [PK] | T0–T2 | Technique | D | M (was H) |
| C2 | **Hanon 21–38** | The rest of Part II, "further exercises" toward virtuoso technique | **[V]** Hanon Part II = Nos. 21–43 (<https://en.wikipedia.org/wiki/The_Virtuoso_Pianist_in_60_Exercises>); PD editions on IMSLP (<https://imslp.org/wiki/The_Virtuoso_Pianist_(Hanon,_Charles-Louis)>) | T3–T5 | Technique | D | M |
| C3 | **Hanon 44–60** | Part III: repeated notes, repeated double notes, tremolos, scales in 3rds and octaves | **[V]** same Wikipedia page. Trills are not named for Part III there | T6–T8 | Technique | D | M |
| C4 | **Tremolo** | Broken octave and chord tremolo, measured (16ths, 6 and 8 per beat) | **[V]** Hanon Part III tremolos; Dohnányi No. 17a broken-chord tremolo (<https://classicalmusicpaolo.substack.com/p/essential-finger-exercises-by-ernst>); AUDIT-7 "no tremolo" [V] | T6–T7 | Technique | D | M |
| C5 | **Extension / stretch patterns** | Five-finger patterns spread to 6ths and octaves | **Unverified.** Cortot's 5 chapters are confirmed as finger evenness and independence, passing the thumb, double notes and polyphony (<https://imslp.org/wiki/Rational_Principles_of_Piano_Technique_(Cortot,_Alfred)>, retailer copy); "extension" was not found in the listings | T5–T7 | Technique | D | L |
| C6 | **Chromatic double minor 3rds** | Chromatic scale in double minor 3rds, one hand | **Unverified**: not in RCM 2022; ABRSM 2021 not confirmed | T8 | Technique | D | L |
| C7 | **Double 3rds hands together** | Legato 3rds both hands, 2 octaves | **Unverified.** ABRSM 2021 G8 has E♭ major in double thirds (<https://pianodao.com/2020/07/12/abrsm-piano-scales-2021/>) [V], which `advanced-4` already covers in one hand; hands together not confirmed | T8 | Technique | D | L |
| C8 | **Sostenuto pedal** | Hold a bass with CC66 while the hands play on, unpedalled | **Unverified** (no pedalling in RCM technique, §5) [PK]; the MIDI CC66 is measurable | T6 | Touch | D | L |
| C9 | **Transposition at sight** | Read 4–8 bars and play them a step or a 3rd away | Accompanist and diploma tradition [PK]; `k-ear-8` transposes by ear only | T6–T8 | Reading | D | M |
| C10 | **Glissando** | White-key gliss, RH up / LH down, landing on a target note in time | Standard repertoire device [PK]; measurable as a fast monotone run plus its landing | T5 | Touch | D+T | L |

### 1c. Jazz piano

| # | Exercise | One line | Source | Tier | Axis | Meas. | Impact |
|---|---|---|---|---|---|---|---|
| J1 | **Digital-pattern permutations** | All 24 orders of 1-2-3-5 (and 1-3-5-7), on maj, m7, dom, ø, alt | Bergonzi *Melodic Structures* scope [V BG]; the permutation detail is [PK] | T4–T5 | Impro | D | **H** |
| J2 | **Digital patterns round the cycle and ii–V chains** | 1-2-3-5 on each chord, 2 beats then 1 beat a chord, 12 keys, nearest inversion | Bergonzi [V BG scope]; Aebersold cycles [V AEB] | T5–T6 | Impro | D | **H** |
| J3 | **Pentatonic patterns through changes** | Pentatonic 4-note cells (1-2-3-5 of the pentatonic) moved per chord | **[V]** Bergonzi Vol. 2 contents include "Creating Pentatonic Lines", "Rhythmic Variations" and "Chords and Pentatonics" (retailer TOC, e.g. <https://long-mcquade.com/251426/Print-Music/Piano/Alfred-Publishing/Inside-Improvisation-Series-Vol-2-Pentatonics-Bergonzi-Book-CD.htm>); the exact cell exercises are [PK]. `tp-pent` / `cx-pent` superimpose but have no cell patterns | T5–T6 | Impro | D | M |
| J4 | **Ligon's three outlines** | The three guide-tone skeletons through ii–V–I, then with chromatic approach and passing tones | Ligon, *Connecting Chords with Linear Harmony*: "three basic outlines" [V BL scope]; the outline details are [PK] | T4–T5 | Impro | D | M |
| J5 | **Forward-motion lines** | Lines aimed at strong-beat arrivals: beat 1 as the resolution, not the start; "and of 2" pulls to 3; pickups added to arpeggios | **[V]** Galper (<https://halgalper.com/articles/understandingforwardmotion/>): chord tones synchronized with the strong beats; the ear "hearing ahead". The `bebop-entry` / `skip-one` rule cards cover the free side | T5 | Impro | D / R | M |
| J6 | **Jazz waltz comping and lines** | 3/4 comping (the dotted-half/quarter figures, the 2-bar hemiola) and 3/4 swing lines with the band | Levine has a "Comping" chapter (Ch. 21, [V] TOC below), but 3/4 content in it is **not confirmed** [PK]. The bass course has a jazz waltz (`bass.ts:2925`), piano has none | T4–T5 | Comping | D / R | **H** |
| J7 | **Pentatonic / fourths voicings** | LH open 5ths plus RH 4ths from the pentatonic; pentatonic chords planed | **[V]** Levine *The Jazz Piano Book* has "Fourth Chords" (Ch. 13) and "Pentatonic Scales" (Ch. 15) (sample TOC, <https://www.jazzbooks.com/mm5/samples/D-JP.pdf>). Whether Ch. 15 includes pentatonic *voicings* is [PK] | T6 | Harm | D | M |
| J8 | **Slash / hybrid chords** | Triad over a foreign bass (B♭/C, D/C, E♭/F) as a colour, not as a UST on a dominant | Levine has "Upper Structures" (Ch. 14) and "Sus and Phrygian Chords" (Ch. 4) [V TOC]; no chapter is titled slash chords, so the slash-chord detail is [PK]. `tp-ust` and `rh-sus` cover parts | T6 | Harm | D | M |
| J9 | **Intervallic lines** | Lines from a fixed set of 3–5 intervals, up or down, played over changes | **[V]** Bergonzi Vol. 5: each page works on three to five intervals; the melodies are composed apart from harmony but fit changes (Schott listing, <https://www.schott-music.com/en/thesaurus-of-intervallic-melodies-noq54883.html>, via search) | T7 | Impro | D | L |
| J10 | **Rhythmic permutation of a line** | One 2-bar line displaced by an 8th, a quarter and 3 8ths; shortened and lengthened | Bergonzi Vol. 4 *Melodic Rhythms*: creative rhythms in a melodic context (retailer blurb via search; the page itself returned 429) [partly V]; Crook "rhythmic displacement" [V HC]; `kr-displace` does this for figures, not jazz lines | T5–T6 | Time | D | M |
| J11 | **Ballad double-time lines** | Written 16th-note lines over a slow ballad form | Common practice [PK]; the rule card `double-time` covers the free side | T6 | Impro | D | L |
| J12 | **Quick study: improvise on an unseen chart** | A new 8–16-bar chart shown for 30 s, then comp and solo by rules | ABRSM jazz "quick study" [V AUDIT-7 via chimesmusic]; `k-read-14` reads a lead sheet but doesn't improvise | T5–T7 | Reading / Impro | R | M |
| J13 | **Minor pentatonic as its own scale item** | The minor pentatonic in minor keys, HS/HT | ABRSM jazz and RSL scale lists [V AUDIT-6/7]; today only the major form, which is the same notes from another root | T1–T2 | Technique | D | M |
| J14 | **Funk / neo-soul keys comping** | 16th clav-style comping; Rhodes 9th and 11th voicings | RSL Keys [V AUDIT-6 link]; pop on-ramp, style-only | T3–T5 | Comping | D | L |
| J15 | **Ragtime LH** | The oom-pah of classic rag, from PD Joplin | Style `neworleans`; PD works [PK] | T5 | Solo piano | D | L |

**Total missing: 34** (9 in 1a, 10 in 1b, 15 in 1c).

---

## 2. Partial gaps (exists, but limited)

| # | Exercise | What exists | What's missing | Tier | Impact |
|---|---|---|---|---|---|
| P1 | Harris scale outline (`hl-outline`) | One scale a bar, **restarting from the root** each bar, on 8 tunes | A nearest-note continuous form (Harris names the outline "to know where you are"; the continuous version is G6/G7) | T6 | **H** |
| P2 | Dominants round the cycle (`h16` op 1) | 4 dominants, 1 bar each, descending only | All 12, 2 bars then 1, ascending entries, minor-key cycle | T6 | **H** |
| P3 | Digital patterns (`jazz-2`, `jazz-9`) | 1-2-3-5 and 5-3-2-1 over one ii–V–I; Coltrane in 6 keys | Permutations, chord types, cycles (J1/J2) | T4 | **H** |
| P4 | 6-dim lines key to key (`km-line`) | 5 target keys | All 11 targets | T6 | M |
| P5 | Rhythm variants | `scales-11`: major scales only | Dotted, groups-of-3 and accent-shift on minor, modes, arpeggios, contrary motion | T3–T5 | M |
| P6 | Articulation variants | `control-1/9`: major scale | Staccato/legato on arpeggios, minor, double notes, and the cycle drill | T3–T6 | M |
| P7 | Double notes (`advanced-4/8/9`) | 3rds and 6ths in one hand, major and harmonic minor | Hands together, melodic minor, staccato, chromatic (C6, C7) | T7–T8 | L |
| P8 | Formula pattern | Major, harmonic minor | Melodic minor, modes | T6 | L |
| P9 | Hanon | 1–20, 39–43 | 21–38, 44–60 (C2, C3) | T3–T8 | M |
| P10 | Ornaments | `fingers-9`, `k-read-12` | A ladder (trill speed, turns in context, Baroque ornament reading) | T4–T6 | M |
| P11 | Pedalling | `control-10`, `k-pedal` 1–3 | Una corda as a drill, sostenuto (C8), flutter pedal | T4–T7 | L |
| P12 | Reading T7–T8 | `k-read` to quick study | Logged out of scope in TOP-TIERS §6.4; transposition at sight (C9) | T7–T8 | M |
| P13 | 7th arpeggios | dom7 and dim7 from every chord tone | maj7, m7 and ø7 inversions (catalogue labels suggest root position only; **check the generator**) | T4–T5 | M |
| P14 | Bebop scales | Dominant bebop; major bebop = 6th-dim | Dorian (minor) bebop as a scale item | T5 | L |
| P15 | Polyrhythm `advanced-2` | Key of C only | More keys (`advanced-7` covers 11 keys; fine for T7, thin at T5) | T5 | L |
| P16 | Hidden levels | `k-comp` 3–5, `k-lh` 11–16, `k-harrisline` 1/5/17/22–24/26/27/29/31/32 | Behind `verifiedContent` flags; they need owner verification, not building | — | M |
| P18 | Arpeggio inversions hands together, 4 octaves | Inversions each hand (`arpeggios-2`); dom7 / dim7 from every chord tone; root position HT to 4 octaves | RCM L9–10 asks for tonic, dom7 and dim7 arpeggios **with inversions, HT, 4 octaves**, and at L10 from any inversion [V RCM 2022 charts]. **Check the generator** for HT inversion items before building | T7–T8 | M |
| P17 | Free scale switching (RBI) | Rule cards `scale-steps` + `smooth-changes` + `eighth-river`; the RBI rotation | No deterministic, speed-graded rung leading into them (§3) | T3–T5 | **H** |

**Total partial: 18** (P18 was added in the verification pass).

---

## 3. Scale switching: the exercise ladder

### 3.1 What is verified and what isn't

| Claim | Status |
|---|---|
| Harris taught scales from any degree, and running the four related dominant scales into each other | [V] R2 titles (CHORD-SCALE-ROTATION §4.2) |
| Harris scale outlines (one scale a bar) are for knowing where you are, not the solo itself | [V] BHM A7 |
| Aebersold: a scale per chord, practised over ii–V–I and cycle play-alongs in all keys | [V] AEB |
| Crook: "advancing via restriction", one topic at a time | [V] HC |
| "Up in this chord's scale, down in the next chord's scale", restarting each pass a step higher | **[V]** Piano With Jonny, "The ultimate 2-5-1 jazz scale exercise" (<https://pianowithjonny.com/piano-lessons/the-ultimate-2-5-1-jazz-scale-exercise/>). This is the published form of G4 / S2, over chords |
| Harris: run the V's 7th scale over ii and V, "7 up and down" or "7 down and up", a measure per chord | **[V]** T. Cleary, citing Harris (<https://blog.uvm.edu/tgcleary/?p=599>). Continuity across the bar line is **not stated** |
| Major scale round the cycle of 4ths (C, F, B♭ …) in one position | **[V]** TalkingBass (<https://www.talkingbass.net/?p=16199>), on bass. Each key restarts from the root, and bars per key are not given |
| The exact drill "switch every 2 bars around the cycle, continue to the nearest note" | **Still no printed source** after a second search (method books, Harris notes, Ligon, Bergonzi, Galper, teacher sites). It stays **common teacher practice**, assembled from the verified pieces above. The ladder below is my design |

### 3.2 The continuation rule (exact)

At a switch, the line keeps its **direction**. The first note in the new scale is the **next pitch of the new scale strictly beyond the last note**: above it when ascending, below when descending. If the last note is also in the new scale, the line does not repeat it. At the range edge (2 octaves, or 4 at S8) the line turns. The generator therefore needs only the new pitch set, the direction and the range.

**Variant ("nearest", G4 and the Harris form).** The new scale enters on the pitch **nearest** to the last note, a ≤ 2-semitone move, even against the direction. Ties go in the direction of travel.

### 3.3 Ladder

Every rung starts **rubato, then climbs a tempo ladder** (memory: rubato-then-tempo). Each rung keeps the count-in, the click and the visual now-cue (memory: timing-cue-always). The next scale shows as a chip 2 bars ahead at S1–S3 and 1 bar ahead from S4 (CHORD-SCALE-ROTATION §5.2). The staff and chart fit one screen.

| Rung | What | Keys / pairs | Hands, range, value | Tier | Axis |
|---|---|---|---|---|---|
| S0 | Scale from any degree (G1): start on degree *n*, 1 octave up and back | Key-session key | RH, then LH | T2 | Technique |
| S1 | Two keys a 5th apart (1 note changes), switch every 2 bars | The key ↔ the key a 5th above / below | RH, 2 octaves, quarters → 8ths | T3 | Technique |
| S2 | Up in one key, down in the other (G4), 5th pairs | Same pairs | RH, then LH | T3 | Technique |
| S3 | Around the cycle of 4ths, then of 5ths, every 2 bars (24 bars) | All 12 | RH, LH, 8ths | T3–T4 | Technique |
| S4 | Every bar round the cycle; G4 with step / m3 / tritone pairs (2–5 notes change) | All 12 | HT parallel | T4 | Technique |
| S5 | Parallel quality switch (G5): major → mixolydian → dorian → harmonic minor on one root | The key-session root | HT | T4–T5 | Technique |
| S6 | Chord-scales through ii–V–I, then ii–Vs down whole steps (G6) | Chain from the key | RH 8ths, swing | T5 | Impro |
| S7 | Arpeggios through changes, nearest chord tone (G9) | ii–V–I, turnaround, blues | RH, LH | T4–T5 | Impro |
| S8 | Speed: S3/S4 HT, 4 octaves, 16ths | All 12 | HT | T6–T8 | Technique |
| S9 (Harris track) | `h16` round the full cycle (G7), then the related dominants at 2 bars (G8, owner Q) | All 12 | RH 8ths | T6–T7 | Impro |

### 3.4 Measurement

| Metric | How | New? |
|---|---|---|
| Note correctness | Deterministic notes, as every scale item | No |
| **Switch accuracy** | Share of switches whose first 2 notes after the bar line are right. A miss is named (memory: diagnostic-feedback): "kept F♮ in G major", "restarted at the root" | Yes, a small analyzer over `ExpNote` with a `switch` flag |
| **Switch hesitation** | Mean onset delay of the first note after each switch, against the take's median 8th gap. It passes at ≤ 15 % of the gap. This is the measurement that shows "knows it" versus "thinks at the bar line" | Yes; reuses the timing analysis |
| Speed | notes/s on S1–S5 and S8, like scales; content tier on S6/S7/S9 (line rungs, TOP-TIERS §1.4) | No |
| Never the same take twice | Each take changes the entry degree, the direction or the pair (memory: key-session-must-develop) | Generator option |

### 3.5 Placement

- **Key session.**
  - S0–S2 and S4's pair form become one rung of the **rotating block**: a new block **K "link"**, joining C/D/E in `ROTATION`. It pairs today's key with its neighbours a 5th up and down.
  - It opens when the neighbour key's A-2 (left hand, 1 octave) has passed, so a switch never brings in a scale the player has never played.
  - Visit share: the rotation's 0.20.
- **Outside the key session.**
  - S3, S4's cycle form and S8 span all 12 keys, so they live in Train → Technique as a **"cycle" rung**. They also suit the closing visit of a week whose key sessions covered the cycle.
  - S6, S7 and S9 belong to Improvisation, beside `k-harrisline` / `harris`.
- **Areas.**
  - `ladderAreas`: S0–S5 and S8 go to `scales`; S6, S7 and S9 go to line-jazz (TOP-TIERS §1.5).
  - Run the course-change checklist: openers, skill map, level test, guard tests.

### 3.6 Hand-off to rule-based improvisation

| Step | Exercise | Grader |
|---|---|---|
| 1 | S6, deterministic: one written line through the changes | Notes |
| 2 | **"The river through the changes"**: the RBI rule cards `scale-steps` + `smooth-changes` + `eighth-river` together over the same chart. The player chooses the notes, steps only, in the bar's scale, continuous 8ths, ≤ 2 semitones at each change | Rule checks (in-set rate, step at change, no gaps) |
| 3 | RBI Track A T1–T2: the rotation picks the scale (Ionian ↔ pentatonic on I …), announced 2 bars ahead | `rotation.ts` metrics (in-set, chord tones on strong beats, colour coverage) |
| 4 | Track B: H1 starting-degree rotation, the Harris counterpart of S0, then H2–H5 | Thought-chord tones on beats |

Step 2 needs no new rule code: the three rules exist. It needs one RBI preset and its place after S6.

---

## 4. Top 10 to build first

| Rank | Build | Why |
|---|---|---|
| 1 | **S1–S4 scale switching (G2–G4)** | The owner's ask. Fully deterministic, it reuses the scale generator plus one continuation rule, and fills the jump from the one-key session to free RBI |
| 2 | **Scale from any degree (G1 / S0)** | The prerequisite for every switch and for Harris's "any degree as tonic" [V]. Cheap |
| 3 | **Continuous chord-scales and Harris dominants through changes (G6, G7; P1, P2)** | "Running the changes" in both tracks. Extends `h16` and `hl-outline`, which already exist |
| 4 | **Arpeggios through changes, nearest chord tone (G9 / S7)** | Crook's chord-tone solos [V]; the bass already has it. The bridge to guide-tone landing |
| 5 | **Digital patterns: permutations, chord types, cycles (J1, J2, P3)** | A Bergonzi core [V scope]; today a single ii–V–I |
| 6 | **RBI "river through the changes" preset (P17, §3.6 step 2)** | Zero new grading code; it closes the loop from drill to improvisation |
| 7 | **Jazz waltz comping and lines (J6)** | A whole common meter missing on piano while the bass has it. Standards in 3/4 are core repertoire |
| 8 | **Rhythm and articulation variants on all scale and arpeggio types (P5, P6)** | Generator flags already exist (`variant`, `articulation`); widening them is cheap and fixes a visible shallowness |
| 9 | **Hanon 21–60 plus tremolo (C2–C4)** | PD, deterministic, a standard daily diet; Part III and the tremolo are now [V]; closes AUDIT-7's "no tremolo" |
| 10 | **Minor pentatonic as its own scale item (J13)** | On the ABRSM jazz and RSL scale lists [V AUDIT-6/7], a T1–T2 on-ramp item, and cheap (an existing scale from another root, in minor keys). It replaces hand-over-hand arpeggios, which the verification pass did **not** find in RCM 2022 (§5) |

**Change from the first draft:** C1 (hand-over-hand arpeggios) left the top 10 because it is unverified; J13 took its place. The ranks of 1–9 are unchanged. Verification strengthened #1 (a published "up in one scale, down in the next" drill), #9 (Hanon Part III and the tremolo) and J5 (Galper).

**Next after the top 10:** J5 (forward motion, now [V]), J4 (Ligon outlines), J10 (rhythmic permutation of a line), J12 (quick study with improvisation), P18 (arpeggio inversions HT 4 octaves, RCM L9–10 [V]), P13 (7th-arpeggio inversions), C9 (transposition at sight), C1 (hand-over-hand, once a source is found).

**Owner questions.**
1. G8: the related dominants run at 2 bars a chord? It was left out on 2026-11-23 at 1 bar.
2. The new key-session block K: a fourth rotating block, or a replacement for one day of C/D/E?

---

## 5. Verification pass (2026-11-29, second session)

| Source | Result | What it confirms |
|---|---|---|
| RCM 2022 technique, Prep A–L10 (ColorInMyPiano charts, proofread against the syllabus: <https://colorinmypiano.com/wp-content/files/RCM_2022_Technical_Requirements_Charts_Prep-10.pdf>) | **[V]** | Pentascales, triad sequences, formula pattern, chromatic, four-note chords with cadences, dom7 / dim7 with inversions, arpeggios to 4 octaves HT with inversions (L9–10), staccato octaves and chromatic octaves (L9–10), a 3rd / 6th apart (L10). The app covers all of these except possibly P18. **No hand-over-hand, no double 3rds and no tremolo in RCM technique** |
| Hanon, *The Virtuoso Pianist* (<https://en.wikipedia.org/wiki/The_Virtuoso_Pianist_in_60_Exercises>, IMSLP) | **[V]** | Parts I 1–20, II 21–43, III 44–60; Part III repeated notes, repeated double notes, tremolos, 3rds and octaves |
| Levine, *The Jazz Piano Book* (sample TOC, <https://www.jazzbooks.com/mm5/samples/D-JP.pdf>) | **[V]** | 23 chapters, including Left-Hand Voicings, Practicing Scales, So What Chords, Fourth Chords, Upper Structures, Pentatonic Scales, Stride and Bud Powell Voicings, Four-Note Scales, Block Chords, Salsa and Latin Jazz, Comping. The app has a family for nearly every one; J7 is the open one |
| Bergonzi series (NEC faculty page, <https://necmusic.edu/faculty/jerry-bergonzi>) | **[V]** | Seven volumes: Melodic Structures, Pentatonics, Jazz Line, Melodic Rhythms, Thesaurus of Intervallic Melodies, Developing a Jazz Language, Hexatonics |
| Bergonzi Vol. 2 / Vol. 5 / Vol. 4 | **[V] / [V] / partly** | Vol. 2 chapter titles (retailer TOC); Vol. 5 = 3–5 intervals a page (Schott); Vol. 4 only a one-line blurb. Vol. 1's digital-pattern permutation detail is still [PK] |
| Galper (<https://halgalper.com/articles/understandingforwardmotion/>) | **[V]** | Beat 1 as resolution; chord tones on strong beats; hearing ahead; pickups on arpeggios |
| Dohnányi, *Essential Finger Exercises* (<https://classicalmusicpaolo.substack.com/p/essential-finger-exercises-by-ernst>; library catalogue via search) | **[V] secondary** | 40 exercises in 3 groups; held notes (Nos. 9, 11), repeated chords and broken-chord tremolo (17, 17a), chords, octaves, double notes. The app's held notes cite this correctly |
| Cortot, *Rational Principles* (IMSLP, retailer copy) | **partly** | 5 chapters: evenness and independence of the fingers, passing the thumb, double notes, polyphony. "Extension" was not confirmed, so C5 is unverified |
| ABRSM 2021 G8 (PianoDao) | **[V]** | E♭ major in double 3rds; Grades 6–8 "rationalised", with reduced demand |
| The switch drill | See §3.1 | A published "up in one, down in the next" drill exists; the every-2-bars nearest-note form has none |

Still [PK]: the RCM *syllabus* link in the repo (the charts replace it), LCM jazz contents, the DeGreg / Haerle contents, and the 3/4 content in Levine's comping chapter.

---

## Sources

[V] = verified (in the named repo doc, or in §5). [PK] = not yet fetched; fetch before building.

- ABRSM piano 2021 scales: <https://pianodao.com/2020/07/12/abrsm-piano-scales-2021/> [V AUDIT-6]
- ABRSM jazz piano: <https://www.chimesmusic.com/latest/abrsm-jazz-piano-all-grades/> [V AUDIT-7]
- RCM piano syllabus (link in repo): <https://www.rcmusic.com/learning/piano-syllabus,-2015-edition-prerequisites-and-cor>; RCM 2022 speeds [V TOP-TIERS]; technique contents [PK]
- RSL keys: <https://cloud.rslawards.com/file/download/rockschoolpianosyllabus.pdf> [V AUDIT-6]
- LCM jazz piano: <https://lcme.uwl.ac.uk/our-exams/jazz/jazz-piano/> [PK]
- Harris R1/R2 (Rees workshop TOCs): <https://jazzworkshops.com/the-barry-harris-workshop-video/>, <https://jazzworkshops.com/the-barry-harris-workshop-video-part-2/> [V CHORD-SCALE-ROTATION]
- Open Studio *World of Soloing*: <https://www.openstudiojazz.com/courses/barry-harris-world-of-soloing/>; *Scales of Chords*: <https://www.openstudiojazz.com/scales-of-chords> [V]
- Aebersold *Scale Syllabus*: <https://www.jazzbooks.com/mm5/download/FREE-scale-syllabus.pdf> [V]
- Levine (via Rawlins review, Ch. 3): <https://mtosmt.org/issues/mto.00.6.1/mto.00.6.1.rawlins.html> [V]; *The Jazz Piano Book* chapters: <https://www.shermusic.com/0961470151.php> [PK, the fetch returned 429]
- Bergonzi *Melodic Structures*: <https://www.alfred.com/inside-improvisation-series-vol-1-melodic-structures/p/01-ADV20054/> [V scope]; Vols. 2, 4, 5 [PK]
- Ligon: <https://www.groove3.com/books/Connecting-Chords-with-Linear-Harmony> [V scope]
- Hal Crook: <https://halcrook.com/publications> [V]
- Galper, *Forward Motion*: <https://halgalper.com/articles/understandingforwardmotion/> [V §5]
- Hanon, *The Virtuoso Pianist* (PD): <https://imslp.org/wiki/The_Virtuoso_Pianist_(Hanon,_Charles-Louis)>, <https://en.wikipedia.org/wiki/The_Virtuoso_Pianist_in_60_Exercises> [V §5]
- RCM 2022 technique charts: <https://colorinmypiano.com/wp-content/files/RCM_2022_Technical_Requirements_Charts_Prep-10.pdf> [V §5]
- Levine, *The Jazz Piano Book* sample TOC: <https://www.jazzbooks.com/mm5/samples/D-JP.pdf> [V §5]
- Bergonzi series: <https://necmusic.edu/faculty/jerry-bergonzi>; Vol. 5: <https://www.schott-music.com/en/thesaurus-of-intervallic-melodies-noq54883.html> [V §5]
- Switch-drill relatives: <https://pianowithjonny.com/piano-lessons/the-ultimate-2-5-1-jazz-scale-exercise/>, <https://blog.uvm.edu/tgcleary/?p=599>, <https://www.talkingbass.net/?p=16199> [V §5]
- Cortot: <https://imslp.org/wiki/Rational_Principles_of_Piano_Technique_(Cortot,_Alfred)> [partly V §5]; Dohnányi: <https://classicalmusicpaolo.substack.com/p/essential-finger-exercises-by-ernst> [V secondary §5]; Czerny Opp. 299 / 740 [PK]
- DeGreg, *Jazz Keyboard Harmony*, and Haerle, *Jazz Improvisation for Keyboard Players* (Aebersold catalogue, <https://www.jazzbooks.com>) [PK]: contents not checked, so no row rests on them alone

App evidence: the temporary `catalog()` dump (scratchpad, deleted from `tests/`), plus `harrisLineDrills.ts:196`, `generate.ts:2440`, `:3883–3966`, `:2890`, `bass.ts:1070`, `stages.ts:408–500`, `improvRules.ts:195–236`, `rotation.ts`.
