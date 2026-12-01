# Exercise gaps: ear training, theory and improvisation (research, 2026-11-29)

**Why.** The owner keeps finding standard exercises the app lacks. The latest is switching scales per chord in improvisation. This document lists every standard exercise from the canonical sources that the app lacks, or has only in part.

**Method.**
1. **Inventory of the code (branch redesign-v2, 0.149.0):**
   - all 195 `TOPIC_GEN` topics in `src/engine/topics*.ts`, with their levels;
   - the 99 improvisation challenges and the rule menus in `src/engine/improvRules.ts`;
   - the scale rotation (`rotation.ts`, `ScaleRotation.tsx`) and the Harris track (`harrisTrack.ts`);
   - the line and vocabulary engines: `bebopVocab`, `harrisLines` / `harrisLineDrills`, `enclosure`, `guideTone`, `call5432`, `embellish`, `soloChorus`, `licks` / `lickImprov`, `improvPhrasing` (motifs, vary, trade), `phraseEar`, `transcribe`, `bhInTime`, `triadPairs`, `modeScales`, `harmLadder`, `tuneLadder`.
2. **Comparison against the sources,** in two groups:
   - sources fetched this session: the Aebersold *Jazz Handbook* PDF, Rob Ewing's flow studies, the Konitz secondary sources, the EarMaster pages and the Functional Ear Trainer pages;
   - sources fetched in earlier repo research, with their URLs, which I re-used:
     - docs/research/AUDIT-5-EAR-THEORY.md (ABRSM, RCM, Berklee, Karpinski, Kostka–Payne, AP);
     - docs/research/AUDIT-5-JAZZ-HARMONY-IMPROV.md (Levine, Ligon, Bergonzi, Galper, Aebersold);
     - docs/research/CHORD-SCALE-ROTATION.md (Crook, Ligon, Bergonzi, Rawlins on Levine);
     - docs/RESEARCH-SKILL-TAXONOMY.md.
3. **Rechecking older gaps.** Every gap the earlier audits found was checked again in the code today. Items built since then, such as the three-voice texture, Describe the piece, inside/out by ear and the scale rotation, are not listed again.

**Tags.**
- **[V]** = verified against the source URL given (this session, or an earlier repo fetch whose URL is cited).
- **[?]** = uncertain or not page-checked; see §7.

**App rules respected.**
- Degree numbers or fixed do, never movable do. Berklee, Kodály and AP movable-do items are deliberately left out (§5).
- Harris material only from docs/BARRY-HARRIS-THEORY.md.
- No Harris label on chord-scale (mode) material.
- Copyright judged under US law: no copyrighted recorded solos.

**Tier** = the app's rating bands (EXERCISE_TAXONOMY §4.1):

| Band | Rating |
|---|---|
| Starter | 600–900 |
| Beginner | 900–1150 |
| Intermediate | 1150–1400 |
| Advanced | 1400–1650 |
| Expert | 1650–1900 |
| Master | 1900+ |

**Measurable:**
- **answer** = one right answer, or note for note;
- **rule** = a rule-check of a free performance;
- **neither** = no automatic check.

---

## 0. What exists (summary of the inventory)

The app is already very broad. The gaps below are narrow, so it is worth stating what is covered.

**Ear, all 195 topics.**
- **Pitch:** fine pitch, in tune, octave.
- **Degrees:** find the tonic, minor and chromatic degrees.
- **Functional hearing:** a wrong degree answer replays both notes resolving stepwise to the tonic (`replayPair.stepwiseToTonic`). This is the Benbassat-style resolution.
- **Intervals:** melodic, harmonic, compound, descending, cells and tensions.
- **Chords:** triads, sevenths, extensions, voicing types, rootless and upper structures, chord member.
- **Cadences and progressions:** four cadence types, progressions, where is home, next chord, which chord changed, grid dictation (partial credit), harmonic dictation, jazz dictation, chorale RN, function by ear.
- **Colour harmony:** modulation (how and where), key centres, borrowed / modal mixture, chromatic harmony (N, +6, cadential 6/4), reharm spotting, mediants, pedal, approach chords, planing, negative harmony.
- **Barry Harris:** about 20 `bh-*` topics.
- **Modes and scales:** modes by ear, mm-modes, maqam, Messiaen, twelve-tone, set classes.
- **Rhythm:** meter feel, odd meter, prog meter, polyrhythm, swing ratio, displacement, syncopation, rhythm echo and memory, rhythm errors, click games, metric modulation and hemiola tapping, Euclid rhythms.
- **Form and texture:** form, song form, jazz form, blues by ear, intros and endings, two voices, three voices, describe the piece, style / period.
- **Dictation:** staff melody (10 levels), rhythm build, two-part, bass, figure it out, one hearing, transcribe the jazz phrase.
- **Theory on paper:** keys, intervals, chords, RN, circle of fifths, transposition, chord-scale, clefs, scale spelling, figured bass, chromatic theory, species counterpoint, ornaments, terms, time signatures, voice-leading rules, Nashville.
- **Production ear:** EQ, filter, frequency, reverb and delay, pan, width, compression.

**Improvisation.**
- **Rule-based improv:** 99 challenges in 8 groups (first steps, notes, lines, rhythm, shape, vocab, masters, styles) from 26 note rules, 11 interval rules, 25 rhythm rules and 18 shape rules. A compliance score and a bar map come with an improv-coach debrief.
- **Scale rotation, Track A:** menus per function, half-bar subs, colour coverage, five tiers.
- **The Harris way, Track B:**
  - H-1…H-5: starting degree, ii as V, thought chords over V7, ø conversion, 3 to ♭9, and How High the Moon with rotating rules;
  - Harris scale outlines of tunes (`hl-outline`: blues, rhythm changes, Cherokee, Donna Lee…) and the phrases inside them;
  - 5-4-3-2 Call, Barry Harris in Time.
- **Vocabulary:**
  - guide-tone runner, enclosure target;
  - bebop vocabulary (approaches, enclosures, digital patterns, triplet rules);
  - pivot arpeggio, triad pairs, pentatonic superimposition, side-slip.
- **Melody and solo work:** embellish a head (approach / enclose / pivot / free), write-and-play a solo chorus.
- **Licks:** a library in 12 keys up a tempo ladder; "use it" detection in improvisation; Encore.
- **Phrases:** phrase play-back ladder (8 rungs), transcription coach, Transcribe Race.
- **Interaction:** call & response topic, motif detection, vary, trade (the app answers your four bars), trading 4s in drums, bass and keys.
- **Charts:** style band backing, modal vamps and So What, 12 keys everywhere.

---

## 1. The owner's case: switching scales per chord

### 1.1 What the app has and what it lacks

| Piece | Status |
|---|---|
| Scale per chord, **free** improvisation, graded by set, avoid and colour notes, with the scale rotating per chorus, 4 bars or chord (Track A) | **Exists** (`rotation.ts`, SPEC-RBI-ROTATION) |
| A **prescribed** line, one scale per bar up from the root, on set tunes | **Exists, Harris only** (`hl-outline`). It is never driven by Track A's chord-scales (Dorian, Lydian dominant, altered…) and never by the rotation's choice of the day. |
| Starting from the 3rd, 5th or 7th | **Harris only** (H1) |
| A prescribed ladder per chord over a tune's changes (first notes → arpeggios → scale → scale-and-chord shapes → thirds) | **Missing** |
| A **voice-led** connection: continuous 8ths, keep going into the next scale from the nearest note, never restart on the root | **Missing.** The "continuous eighths" rhythm rule and the "connect" note rule check pieces of it, but no item asks for it as the task. |
| Bridging the prescribed and the free | **Missing** |

The gap is the **ladder in front of** the rotation. The rotation assumes a player can already move through the scales per chord in time. No item teaches that skill step by step, and none tests it note for note.

### 1.2 The canonical source for the ladder

Aebersold's *Jazz Handbook* has a section headed "Practice procedures for memorizing scales and chords to any song". It is a 12-step list applied to every chord of a tune, in order [V]:
1. root;
2. the first 2 notes;
3. the first 3 notes;
4. the first 5 notes;
5. the triad;
6. the 7th chord;
7. the 9th chord;
8. the whole scale up and down;
9. the 6th chord;
10. up the scale to the 9th, then back down the chord tones;
11. up the 9th chord, then back down the scale;
12. the scale in broken thirds.

A shorter 8-item list in the same handbook is to be played over the song's changes "before you try to improvise" [V]. The handbook adds two points:
- vary the rhythms so the exercises sound improvised [V];
- the "Tips for learning a new tune" end with improvising over the harmony, stressing the 3rds and 7ths [V].

Source: <https://www.jazzbooks.com/mm5/download/FQBK-handbook.pdf>

**The voice-led step.** Rob Ewing's "flow studies" are teaching notes for a Jazzschool (Berkeley) improvisation class [V]:
- continuous 8th-note lines that change direction freely;
- started from chord tones 1, 3, 5 and 7;
- chord tones held on the strong beats;
- played "into the change" toward a target in the next chord;
- corrected with added half steps or enclosures when they drift.

He cites Harris's broad idea of the half step. Source: <https://robewing.substack.com/p/flow-studies-for-jazz-improvisation>.

This is a secondary teaching source. I found **no printed primary source** that prescribes "continue to the nearest note of the next scale" in exactly that wording [?]. It is a common studio drill, so the app should present it under no author's name.

### 1.3 The proposed ladder: "Scales through the changes" (instrument Improvisation)

Every rung runs on any chart and in the key of the day. The chord-scale per chord comes from the rotation's choice, so rotation and ladder share one source of truth. Every rung goes rubato → tempo ladder, with the count-in, click and now-cue.

| Rung | Task (per chord, in time) | Source | Tier (rating) | Check |
|---|---|---|---|---|
| L1 | The root of each chord on its downbeat | AEB step 1 | Beginner 1000 | answer (pitch class at the onset) |
| L2 | The first 3, then 5, scale notes from the root, up | AEB 2–4 | Beginner 1080 | answer |
| L3 | Triad, then 7th, then 9th arpeggio up and down; 6th on 6 chords | AEB 5–7, 9 | Intermediate 1180 | answer |
| L4 | The whole chord-scale up and down from the root, one per chord span (Track A outline; the Harris outline stays as is) | AEB 8; Harris outline for Track B | Intermediate 1260 | answer |
| L5 | Up the scale to the 9th and down the chord; the reverse | AEB 10–11 | Intermediate 1320 | answer |
| L6 | Broken thirds through each chord-scale | AEB 12 | Advanced 1420 | answer |
| L7 | **Start-degree rotation (Track A):** each chord's scale starts on its 3rd, then the 5th, then the 7th; the app names the start degree per chorus | Ewing (from 1-3-5-7) [V]; Harris H1 is the Track B twin | Advanced 1460 | rule |
| L8 | **Voice-led scales:** continuous 8ths through the form, no restarts; at each change step to the nearest note of the new scale, same direction; turn only at the register limits or the position edge (guitar / bass) | Ewing [V]; wording [?] | Advanced 1520 | rule |
| L9 | **Voice-led with targets:** as L8, but beat 1 of each chord span is a chord tone; one added half step or enclosure may fix the line (Harris allowance) | Ewing; Harris half-step rules [V BARRY-HARRIS-THEORY] | Advanced 1600 | rule |
| L10 | **Voice-led arpeggios:** the 7th chords in 8ths, each new chord entered on the chord tone nearest the last note | common practice [?] | Expert 1680 | rule |
| L11 | **Free rhythm, same note rule:** rests, quarters and triplets allowed; in-set and chord tones on 1 and 3 | AEB "vary the rhythms" [V] | Expert 1700 | rule (the existing in-set + strong-beat metrics) |
| L12 | **Hand-off to the scale rotation, Track A T1→T5:** the scale now changes per chorus → 4 bars → chord, graded on colour coverage | SPEC-RBI-ROTATION | as specified | rule (exists) |

**The rule-check for L7–L10.** Notes are classified per 8th slot (latency-corrected; window as in `bhInTime`), each against the scale active at its onset. An 8th of anticipation before a change belongs to either chord, whichever reading is better (as in rotation §5.5).

1. **In-set:** each slot's pitch is in the active scale. At L9, an off-beat half step that resolves by step is allowed.
2. **No restart (L8+):** the first note after a change is within 2 semitones of the last note before it (3 semitones at L10, where the next chord tone may be a 3rd away). A jump back to the root is the error to name ("restarted on the root at bar 5").
3. **Steps only (L8–L9):** consecutive notes ≤ 2 semitones apart, except a direction turn at a register or position limit. At L10, consecutive chord tones are allowed.
4. **Direction:** the direction holds across a change unless a register limit is reached. A turn exactly at the change counts as a fault at L8 only, because the drill teaches continuing through the change.
5. **Continuity:** an onset in every 8th slot (the existing "continuous eighths" check).
6. **Strong beat (L9+):** beat 1 of each span is a chord tone. The diagnostic names the bar and the note played.
7. **Start degree (L7):** the first note of each span is the named degree.

Pass = rules 1–5 (and 6–7 where active) on ≥ 90% of changes over two choruses. Every clean take raises the tempo, so it is never the same take twice at one tempo.

**Measurable:** L1–L6 answer (note for note, any octave in range); L7–L11 rule.
**Impact:** High; this is the owner's case.
**Axis:** instrument Improvisation, and Ear & theory Improvisation for the voice course (sung at L1–L5).

---

## 2. Missing exercises: improvisation

| # | Exercise: one line | Source | Tier | Axis | Measurable | Impact |
|---|---|---|---|---|---|---|
| I1 | **Aebersold's ladder per chord** (§1.3 L1–L6): prescribed first notes / arpeggios / scale / scale-chord shapes / thirds over a tune's changes | <https://www.jazzbooks.com/mm5/download/FQBK-handbook.pdf> [V] | Beg–Adv 1000–1420 | instr. Improv | answer | High |
| I2 | **Voice-led scales and arpeggios through the changes** (§1.3 L8–L10): continuous 8ths, nearest note at each change, chord tone on 1 | <https://robewing.substack.com/p/flow-studies-for-jazz-improvisation> [V], wording [?] | Adv–Exp 1520–1680 | instr. Improv | rule | High |
| I3 | **Start-degree and direction rotation for Track A** (L7): each chord's scale from its 3, 5 or 7 | same as I2 [V]; Harris H1 twin exists | Adv 1460 | instr. Improv | rule | Med |
| I4 | **Konitz's melody-to-improvisation ladder:** the head straight → rhythmic variation → added notes (passing, appoggiatura, trill) → paraphrase → new melody on the form. Each level moves further from the tune. | Secondary accounts of the 1985 DownBeat interview: <https://davidvaldez.blogspot.com/2005/07/lee-konitz-10-level-system.html>, <https://open.maricopa.edu/exploringjazzimprovisationbook1/chapter/solar-melodic-embellishment-approach/> [V secondary]; the primary interview was not seen [?] | Int–Exp 1250–1750 | instr. Improv | rule. Low levels: the head's skeleton notes kept on their beats (the `embellish` grader). Upper levels: `improvPhrasing.vary` (related but changed). | High |
| I5 | **Forward motion (Galper):** build the line backwards from a target on the next downbeat; upbeat-to-downbeat pickups; half-time feel | <https://halgalper.com/articles/understandingforwardmotion/>, <https://www.ejazzlines.com/forward-motion-book-hal-galper> [V repo, AUDIT-5 #85 "SHALLOW"; `k-fm` never built] | Adv 1450–1650 | instr. Improv | rule (the target pitch class on the beat, the pickup started on an off-beat of the bar before) | Med-High |
| I6 | **Melodic sequences through the changes:** a 3–5-note motif carried to each chord (diatonic, by ii–V, by key) | Crook, *How to Improvise*, motive development: <https://halcrook.com/publications> [V scope]; Kostka–Payne sequences (AUDIT-5 KP) [V repo] | Int–Adv 1350–1550 | instr. Improv | rule (`improvPhrasing` motif detection already classes "sequence") | Med |
| I7 | **Rhythm-cell lines:** one rhythmic cell (e.g. 3 8ths + rest) displaced through the bar while the notes follow the changes | Bergonzi *Inside Improvisation* vol. 4, *Melodic Rhythms* (series scope, AUDIT-5 BRG) [V scope]; cell content [?]. AUDIT-5 `k-rcell` never built | Adv 1450 | instr. Improv | rule (onset pattern = cell at its shift) | Med |
| I8 | **Sing then play (audiation-led improvisation):** sing a two-bar phrase over the changes (mic), then play the same phrase on the instrument; graded sung vs played | AEB handbook: sing the melody, mentally sing exercises [V]; Aebersold method sings first (CHORD-SCALE-ROTATION §3.1) [V repo] | Int 1300 | instr. Improv (+ Ear Melody) | answer (transcribe comparer, sung → played) | Med |
| I9 | **Play the changes from memory:** roots, then guide tones of a tune with the chart hidden (Coker's "learn a tune"; Aebersold's "memorize… gives courage") | AEB handbook (Coker schedule, item 7; memorizing tips) [V] | Int 1250 | instr. Improv / Repertoire | answer | Med-Low (`compByEar` hides the chart for comping only) |
| I10 | **Half-time feel over the form:** phrase in half-time over a medium-up tune, then back | Galper (GAL topics, AUDIT-5) [V scope] | Adv 1500 | instr. Improv | rule (a phrase-density / onset-grid metric already in `improvPhrasing`) | Low |

### 2.1 Partial gaps: improvisation

| # | What exists | What is missing | Source | Impact |
|---|---|---|---|---|
| P-I1 | The `side-slip-in` rule, guitar `fu` outside over a vamp, `triad-pairs` 9 (inside or a half step out, by ear) | Outside playing as a **ladder** on all instruments: side-slip → superimposed key → tension-release placement. AUDIT-5 top-priority #1 (`k-out`) was never built. | Levine *JTB* "playing outside"; Ligon "colouring outside the lines" (AUDIT-5 LTB, LIG) [V repo] | Med-High |
| P-I2 | The `wide`, `quartal` and `thirds-line` interval rules | Fixed **intervallic structures** applied per chord (e.g. 2nd + 4th cells) | Bergonzi vol. 5 *Thesaurus of Intervallic Melodies* (scope) [V repo]; content [?] | Low-Med |
| P-I3 | The transcription coach on own / PD phrases | A **whole learned solo** (Coker's 15 minutes a day). Possible only with PD or owner-licensed recordings (us-copyright-law; pre-1978 sound recordings). | AEB / Coker schedule item 5 [V] | Med (legal limit) |
| P-I4 | Ligon's linear outlines exist under Harris names (3 → ♭9, 7 down to 3: `k-harrisline-20/21`, `hl-3b9`) | Ligon's **three basic outlines** named and drilled as a set, plus his approach-tone chapters on top. Note: Ligon names may not appear on Harris items. | <https://www.groove3.com/books/Connecting-Chords-with-Linear-Harmony> [V scope]; outline details [?] | Low |
| P-I5 | The Coker schedule's parts all exist separately (slow melody = heads; patterns = vocab; application = rules; transcription; special disciplines; learn a tune) | A **75-minute-style session template** that runs them in Coker's order with a weekly turnover of material | AEB handbook, Coker schedule (7 items, 75 min) [V] | Low (the practice session already plans by need) |

Already covered, so not gaps:
- guide-tone lines, target notes, enclosures, chromatic approach;
- the bebop scale, digital patterns (Bergonzi vol. 1 type), triad pairs (vol. 7), pentatonics (vol. 2);
- motif development, repeat and vary, rhythmic displacement, space, phrase length and density (Crook);
- call and response, trading 4s;
- delayed resolution, through the bar line, double time;
- modal vamps, blues scale over everything, licks in 12 keys, embellishing a head.

---

## 3. Missing exercises: ear training

| # | Exercise: one line | Source | Tier | Axis | Measurable | Impact |
|---|---|---|---|---|---|---|
| E1 | **Walking-bass dictation, note by note:** write the 4-to-the-bar line of a ii–V–I, a blues, rhythm changes A | AUDIT-5 J8 (jazz ET; Berklee Online ET2 <https://online.berklee.edu/courses/ear-training-2>) [V repo]; AEB tip: listen carefully to the bass line [V] | Adv 1450–1700 | Ear Harmony (+ Melody) | answer (partial credit per note) | High (jazz core; feeds the bass course) |
| E2 | **Harmonic sequences:** descending 5ths, descending 5–6 (Pachelbel), ascending 5–6, descending 3rds; by ear and on paper; the jazz cousin is the cycle of ii–Vs | Kostka–Payne contents <https://highered.mheducation.com/sites/0078025141/information_center_view0/table_of_contents.html>; AP unit 6 <https://apcentral.collegeboard.org/courses/ap-music-theory> [V repo, AUDIT-5 H12] | Int–Adv 1350–1600 | Ear Harmony / Theory | answer | Med-High |
| E3 | **Harmonic rhythm:** how often the chord changes, and on which beats | AP units 4/8 (AUDIT-5 H13) [V repo] | Int 1250 | Ear Harmony | answer | Med |
| E4 | **Two-voice rhythmic dictation:** write two rhythm lines heard together | Karpinski <https://wwnorton.co.uk/books/9780393614251-manual-for-ear-training-and-sight-singing-6bffa374-5844-4964-b0f8-61b5c82239ac/features> (two-voice rhythm) [V repo] | Adv 1450 | Ear Rhythm | answer | Low-Med |
| E5 | **Interval comparison:** which of two intervals is larger | EarMaster (documented activity: interval A vs B, name the larger) [V search result: <https://earmaster.com/products/ear-training-sight-singing/earmaster-software.html>, <https://www.earmaster.com/download/EarMaster%206%20User%20Guide.pdf>] [?] page wording | Beg 950 | Ear Melody | answer | Low |
| E6 | **Timbre / instrument identification** with the app's own samples (grand, upright, EP, Wurlitzer, organ, vibes, marimba, harp, harpsichord) | AP unit 2; ABRSM 8D (AUDIT-5 O1) [V repo] | Beg–Int 900–1200 | Ear Melody (or Theory) | answer | Low-Med |
| E7 | **Enharmonic modulation:** Ger⁶ ↔ V⁷, the °7 reinterpreted (a classical twin of the existing common-dim pivot) | Kostka–Payne (AUDIT-5 H7) [V repo] | Exp 1750 | Ear Harmony | answer | Low |
| E8 | **Tuning systems:** just vs equal, beats, the comma | college acoustics (AUDIT-5 O6) [V repo] | Exp 1700 | Ear Melody | answer | Low |

### 3.1 Partial gaps: ear training

| # | What exists | What is missing | Source | Impact |
|---|---|---|---|---|
| P-E1 | `nct-ear` 1–3: passing, neighbour, suspension, appoggiatura | Escape tone, anticipation, retardation; suspension figures 4–3, 7–6, 9–8, 2–3 | KP, AP unit 6 (AUDIT-5 H8) [V repo] | Med |
| P-E2 | Cadential 6/4 | Passing, pedal and arpeggiated 6/4 | KP, AP (H10) [V repo] | Low |
| P-E3 | `form` 2 letter patterns | Period (parallel / contrasting) and sentence, by ear | AP unit 4, KP (A3) [V repo] | Med |
| P-E4 | v-sight: 5 levels × **3 fixed seeds** (`vocal.ts:1205`); still the case today | Generated sight-singing melodies (major → minor → chromatic → modulating), with dotted, compound and syncopated rhythms while singing (`sight-tap` stops at 8ths) | ABRSM G4–5, Karpinski, Ottman (AUDIT-5 S1, S5; APP-WRONG W3) [V repo] | High (also breaks the no-memorisable-items rule) |
| P-E5 | v-harmony sings a part by ear | Two-part **sight-singing from notation** (sing the lower part while the app plays the upper) | ABRSM 8B <https://www.e-musicmaestro.com/auraltests/guides/abrsm-grade-8-guide> [V repo] | Med |
| P-E6 | Lowest of three voices; bass dictation; soprano + bass + RN (one level) | **Inner-voice** (alto / tenor) dictation; AP-style outer voices + RN over 7–9 chords in minor | AP FRQ 3–4; Teoria "four voice dictation" (<https://www.teoria.com/en/exercises/>) [V] | Med |
| P-E7 | `bass-dictation`, `figure-out` 2 (choice) | Pop / funk bass-riff transcription over a drum + chords loop | AUDIT-5 Pp5 [V repo] | Low-Med |
| P-E8 | Errors in pitch and rhythm against the score | Errors in the **harmony or bass** against a written progression | ABRSM G4–5, Karpinski (D8) [V repo] | Low-Med |
| P-E9 | Functional degree hearing with resolution on a wrong answer | Benbassat-style resolution after **every** answer, as an option, and a cadence-frequency setting (the Functional Ear Trainer lets the user set the cadence and how often it plays). Whether the method plays the resolution on every answer: [?] (not stated on the pages read) | <https://apps.apple.com/uz/app/id1088761926>, <https://www.miles.be/software/functional-ear-trainer-v2/> [V] | Low |

---

## 4. Missing exercises: theory

| # | Exercise: one line | Source | Tier | Axis | Measurable | Impact |
|---|---|---|---|---|---|---|
| T1 | **Melody writing / completion:** finish a 4-bar answer phrase to a given question, ending on a cadence; motive kept, sequence used | ABRSM theory G6; AP unit 6 motives (AUDIT-5 A12) [V repo] | Adv 1500 | Ear Theory | rule (cadence degree, range, leaps resolved, the motive's rhythm kept) | Med |
| T2 | **Instruments, ranges, families, score order, open score** | ABRSM theory G5; RCM (AUDIT-5 A16) [V repo] | Int 1200 | Ear Theory | answer | Low-Med |
| T3 | **Large classical forms:** sonata, theme & variations, minuet & trio, fugue (subject / answer / countersubject) | RCM theory syllabus <https://admin.rcmusic.com/sites/default/files/files/RCM-Theory-Syllabus-2016-Highlights.pdf> (AUDIT-5 A5) [V repo] | Exp 1750 | Ear Theory | answer | Low (the app leans jazz) |
| T4 | **Note grouping and beaming rules** on paper | ABRSM theory G1–5 [?]: not page-checked this session | Beg 1000 | Ear Theory | answer | Low |

### 4.1 Partial gaps: theory

| # | What exists | What is missing | Source | Impact |
|---|---|---|---|---|
| P-T1 | `figured-bass` 1–4, `voice-leading` 1–3 | Write 4 parts over 4–8 chords from RN or figures, each rule graded (parallels, doubling, spacing, resolution) | AP FRQ 5–6, ABRSM G6 (A6, A7) [V repo] | Med |
| P-T2 | `harmonize` 1–3 (one bar) | Harmonise a 4–8-bar soprano with cadence planning | AP FRQ 7 (A11) [V repo] | Med |
| P-T3 | `counterpoint` 1–5 (choose the correct line) | Write a counterpoint against a cantus (place), graded per species rule | JAMD, RCM 10 (A8) [V repo] | Low-Med |
| P-T4 | `chorale-rn` (one marked chord), `roman-numerals` | RN analysis of a whole written excerpt, beat by beat | AP, Bagrut (A9) [V repo] | Med |
| P-T5 | Levine-chapter coverage is near complete. Present: chord-scales, melodic minor, dim, whole tone, slash chords, sus, upper structures, pentatonics, blues, rhythm changes, reharm, Coltrane, montuno. | The **Phrygian chord (sus♭9)** by ear: `modern-color` covers sus and maj7♯5 only (2 code mentions of sus♭9) | Levine *JPB* "sus and Phrygian chords" (AUDIT-5 LJP) [V repo] | Low |

---

## 5. Deliberately left out

- **Movable-do solfège and Curwen hand signs** (Berklee, Kodály, AP sight-singing): the app rule allows degree numbers or fixed do only.
- **Rhythm syllables and conducting patterns** (Kodály, Dalcroze): low priority. A phone cannot see a conducting arm.
- **Rotating modes "the Harris way":** Harris rejected mode thinking (Smithsonian oral history, quoted in CHORD-SCALE-ROTATION §4.1). Track B stays thought chords and rules.
- **Learning copyrighted recorded solos:** US-law memo.

---

## 6. Top 10, with reasons

1. **I1 + I2 as one family, "Scales through the changes" (§1.3).**
   - Reason: it is the owner's case. Aebersold's handbook prescribes it as the step before improvising over any tune [V].
   - It fills the hole between scales on one root (technique) and the free rotation, which assumes the skill.
   - Every rung is checkable: L1–L6 note for note, L7–L11 by rule.
2. **I4 Konitz melody-to-improvisation ladder.**
   - Reason: the app has heads, embellishment and free improv, but no graded path from the melody to a new melody.
   - The ladder is widely taught (Konitz levels, the "melodic embellishment approach" texts) and reuses the `embellish` and `vary` graders.
3. **P-E4 generated sight-singing.**
   - Reason: 15 fixed melodies break the app's own no-memorisable-items rule.
   - Sight-singing is in every board syllabus.
4. **E1 walking-bass dictation.**
   - Reason: a core jazz ear skill. Today it is only a choice question.
   - It feeds the bass course and the "figure it out" path.
5. **I5 Forward motion.**
   - Reason: a distinct, well-known line-building method, flagged SHALLOW in AUDIT-5 and never built.
   - Rule-checkable as "target on the beat, pickup from the off-beat".
6. **P-I1 Outside-playing ladder.**
   - Reason: AUDIT-5's top build item. Today it is pieces only.
   - It sits at the top of the jazz track the app is positioned on.
7. **E2 harmonic sequences.**
   - Reason: standard in every harmony text.
   - The jazz cycle-of-ii–Vs exists, but no item hears or names the sequence types.
8. **I6 melodic sequences through the changes.**
   - Reason: Crook's motive development applied to changes.
   - The detector already exists in `improvPhrasing`, so this is cheap to build.
9. **E3 harmonic rhythm.**
   - Reason: a basic analytic skill, missing entirely (0 hits).
   - It is needed before jazz form and comping-by-ear judgements.
10. **I3 Track A start-degree rotation (L7).**
    - Reason: Harris has it (H1); the chord-scale track does not.
    - It is the simplest way to break the root-up habit that L8 then removes.

Next after these:
- P-E1 the NCT types;
- P-E3 period / sentence;
- I8 sing then play;
- I7 rhythm cells;
- T1 melody writing.

---

## 7. Uncertain points

- **The "nearest note" wording (L8).** I found no primary printed source; Ewing's flow studies are the closest [V secondary]. Present it unattributed.
- **Konitz.** Only secondary accounts were read. They agree on 10 levels from the song itself to free invention, with trills, passing tones and appoggiaturas as tools. The 1985 DownBeat interview itself was not seen. The exact content of each of the 10 levels should be checked before levels are named after him.
- **Bergonzi vols. 4–5, Ligon's three outlines, Crook's "advancing via restriction."** Only scope and titles were verified (publisher and catalogue pages); the exercise details were not.
- **EarMaster's interval comparison.** Documented in search results quoting EarMaster's own pages; the page wording was not opened.
- **Benbassat's method.** The pages read confirm tones learned in a key, with a configurable cadence and frequency. They do not state that every answer is followed by a resolution to the tonic.
- **ABRSM theory beaming (T4).** The syllabus page was not fetched this session.
- **Berklee ET 1–4 topics.** Taken from AUDIT-5 (fetched 2026-11-15), not re-fetched.

## 8. Sources fetched this session

- Aebersold, *Jazz Handbook*. Two five-item "ingredients" lists: scales, chords, melody, rhythm, harmony; and the soloist's ingredients (desire, listening, a practice method, a rhythm section, self-esteem / discipline). Also Coker's 75-minute schedule (7 items), the 12-step memorizing procedure and the 8 pre-improvisation exercises: <https://www.jazzbooks.com/mm5/download/FQBK-handbook.pdf>
- Rob Ewing, flow studies: <https://robewing.substack.com/p/flow-studies-for-jazz-improvisation>
- Konitz 10 levels (secondary):
  - <https://davidvaldez.blogspot.com/2005/07/lee-konitz-10-level-system.html>
  - <https://pocketchops.blogspot.com/2020/11/10-steps-to-pure-inspiration.html>
  - <https://open.maricopa.edu/exploringjazzimprovisationbook1/chapter/solar-melodic-embellishment-approach/>
- EarMaster:
  - <https://www.earmaster.com/>
  - <https://earmaster.com/products/ear-training-sight-singing/earmaster-software.html>
  - <https://www.earmaster.com/download/EarMaster%206%20User%20Guide.pdf>
- Teoria exercises: <https://www.teoria.com/en/exercises/>
- Functional Ear Trainer:
  - <https://www.miles.be/software/functional-ear-trainer-v2/>
  - <https://apps.apple.com/uz/app/id1088761926>
- Not reachable: <https://www.jazzguitar.be/courses/lessons/basic-scale-study/> (403).

All other URLs are cited from the earlier repo research named in the Method section, where they were fetched.
