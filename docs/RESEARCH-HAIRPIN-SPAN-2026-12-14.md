# Research: how long a requested crescendo / diminuendo should be (2026-12-14)

Question: when the app asks a learner to play a crescendo or diminuendo (a hairpin, or the words cresc./dim.) on a scale, arpeggio, short drill or piece passage, what are the sensible minimum and maximum spans per level band? The owner's bounds: half a bar is too short, 16 bars is too long.

Tags: **[V]** verified in this session against the named source. **[V2]** verified only through a secondary source (named). **[I]** my inference. Corpus figures come from our own public-domain library (`src/content/library/*.musicxml`, 356 files, 113 with hairpins), measured by a throwaway script. Nothing was downloaded into the repo.

---

## 1. Recommendation

The rule has three parts. **A span must meet every minimum and stay within every maximum.** Bars alone are not enough, because one bar at a fast tempo can last under a second and four slow bars can last 16 s.

| Band | Minimum span (all must hold) | Maximum span: hairpin | Maximum span: words (cresc. / dim.) | Scales | Arpeggios / broken chords |
|---|---|---|---|---|---|
| **L0–1** | 1 bar, ≥ 5 notes, ≥ 2 s | 2 bars, ≤ 8 s | not used | Five-finger pattern or 1 octave, one way: cresc. up, dim. down (5–8 notes) | Only as broken chords over ≥ 2 octaves (≥ 7 notes); otherwise skip |
| **L2–4** | 1 bar, ≥ 6 notes, ≥ 2 s | 3 bars, ≤ 10 s | 4 bars, ≤ 12 s | 2 octaves, one way (15 notes): p cresc. to f ascending, dim. descending | 2 octaves one way (7 notes), or up and down as one swell |
| **L5–6** | 1 bar, ≥ 6 notes, ≥ 2 s | 4 bars, ≤ 12 s | 6 bars, ≤ 16 s | 2–4 octaves one way (15–29 notes); also one cresc. across the whole up-and-down | 2–4 octaves one way (7–13 notes) |
| **L7–8** | 1 bar, ≥ 6 notes, ≥ 2 s | 4 bars, ≤ 12 s | Drills: 8 bars, ≤ 24 s. Piece passages: up to 12 bars, and only where the score itself has the long cresc. | 4 octaves one way (29 notes), or one long cresc. over the whole 4-octave run up and down (57 notes) | 4 octaves one way (13 notes) |

How to apply it:
- **Minimum.** If one bar is shorter than 2 s or holds fewer than the minimum notes, extend the span to 2 bars, then to 3. Never drop below 1 bar (the owner's half-bar floor). [I]
- **Maximum.** Use whichever cap, bars or seconds, comes first. 16 bars is never requested. The 12-bar piece case at L7–8 exists only when the composer wrote that span. [I]
- **Scales and arpeggios.** One direction of the run is the natural unit: cresc. ascending, dim. descending. At every exam tempo checked, that direction lasts about **3–6 s**, which sits inside the window above. [V] + [I], see §2.1.
- **Endpoints.** Always print the start and the target dynamic (p < f, f > p), as MTB does. A bare hairpin cannot be graded for size. [V] MTB; the grading use is [I].

---

## 2. Evidence

### 2.1 Exam boards

- **[V] MTB Exams, Piano Grade 7, Scales (September 2021 syllabus).** Scales are four octaves, hands together. The rule reads: "All scales except the chromatic should be played starting p with a crescendo to f ascending, diminuendo to p descending."
  - This is the only board found that states the convention in writing.
  - It sets the unit as one direction of a 4-octave scale, which is 29 notes.
  - Source: https://uae.mtbexams.com/wp-content/uploads/2021/09/MTB-Piano-Grade-7-Scales-2021.pdf (p. 2)
- **[V2] ABRSM 2021 scales do not ask for dynamics.** The Pianodao review of the 2021 ABRSM scales says students are at no point asked to play scales with different dynamics.
  - Source: Andrew Eales, "ABRSM Piano Scales 2021", Pianodao, https://pianodao.com/2020/07/12/abrsm-piano-scales-2021/
- **[V] LCM/LCME Piano, recorded-exam technical requirements (revised Feb 2024).** Scales and arpeggios each carry a fixed dynamic: "To be played forte", or p / f per scale. There is no cresc./dim. in scales.
  - Arpeggios are 4 octaves at Grade 6 ("4 octaves (unless otherwise specified)").
  - Source: https://lcme.uwl.ac.uk/media/2idn5yiw/technical-work-piano-rev-july2024.pdf
- **[V2] Trinity.** I could not find a cresc./dim. rule for Trinity scales.
  - Trinity's technical-work page names a crescendo inside a Grade 1 *exercise* ("Pas de Deux"), not in scales. It also notes legato/staccato scales from Grade 4.
  - The scale book (Piano Scales & Arpeggios from 2015) was not accessible.
  - Source: https://resources.trinitycollege.com/piano/piano-technical-work
  - The "Trinity dynamic-control scales" named in the brief: **not confirmed**.
- **[V2] RCM 2022 scale spans and tempi** (Joy Morin's chart of the RCM 2022 Piano Syllabus, https://colorinmypiano.com/wp-content/files/RCM_2022_Technical_Requirements_Charts_Prep-10.pdf). RCM sets no dynamics for scales in this chart.

  | RCM level | Scale requirement | One direction lasts [I] |
  |---|---|---|
  | Prep B | 1 octave, eighths, ♩=60 | ≈ 3.5 s (7 steps) |
  | 1 | 2 octaves, eighths, ♩=69 | ≈ 6.1 s (14 steps) |
  | 4 | 2 octaves HT, eighths, ♩=92 | ≈ 4.6 s |
  | 5 | 2 octaves HT, eighths, ♩=104 | ≈ 4.0 s |
  | 6 | 2 octaves, sixteenths, ♩=60 | ≈ 3.5 s |
  | 7 | 2 octaves, sixteenths, ♩=76 | ≈ 2.8 s |
  | 8 | 4 octaves, sixteenths, ♩=88 | ≈ 4.8 s (28 steps) |
  | 9 | 4 octaves, sixteenths, ♩=104 | ≈ 4.0 s |
  | 10 | 4 octaves, sixteenths, ♩=120 | ≈ 3.5 s |

  - **[I] Conclusion:** the "cresc. up, dim. down" unit is about 3–6 s at every level. The span grows in notes (8 → 15 → 29), not in seconds. This is why the table gives scales in notes and octaves and caps them in seconds.
- **[I] Level mapping.** I map RCM levels and ABRSM grades onto our Level 0–8 one to one (Level ≈ Grade, per the memory note `progress-model-decisions`). This is approximate.

### 2.2 Method books and pedagogy

- **[V] Faber Piano Adventures Level 2A** lists "crescendo and diminuendo" among the level's new concepts. They are introduced as phrase shaping: "small crescendos and diminuendos" over a short phrase. The teacher cue is to raise the arm slowly for a crescendo.
  - Level 2A is late elementary, roughly our L0–1.
  - Source: Hal Leonard, Faber Piano Adventures Level 2A catalogue spread, https://www.halleonard.com/bin/level2AWheel.pdf (Lesson/Technique p. 13–18 excerpts)
  - **[I] Consequence:** the first span is one short phrase (1–2 bars). This supports the L0–1 row.
- **[V] Faber Level 3A**, Lesson Book Unit 1, p. 8, "The Ultimate Scale Warm-up": C, G and F major hands together, repeated octave by octave. Students "shape" each scale with a crescendo and diminuendo.
  - So a swell over each one-way run arrives at roughly our L1–2.
  - Source: https://pianoadventures.com/piano-books/basic-piano-adventures/level-3a/q-and-a/ (Q4)
- **[V2] Alfred.** Music for Little Mozarts lists crescendo/diminuendo in Level 4 concepts. This is pre-reading for young children, so it is not a span rule.
  - Source: Alfred piano-methods brochure, https://images.alfred.com/cms-assets/catalogs/PianoMethodsBrochure.pdf
- **[V2] Long crescendi are hard on the piano.** Henle Blog, "Listeners are also only human" (31 Mar 2014), https://blog.henle.de/en/2014/03/31/listeners-are-also-only-human/
  - It discusses Beethoven's long crescendi, e.g. Op. 7/iv bb. 62–64, read as a large crescendo over about four bars.
  - It quotes Brendel: crescendi on a single held note can be conveyed "only by suggestion".
  - It reports Casella (Ricordi ed., 1919/20) advising performers to ignore an unplayable cresc. in Op. 81a.
  - **[I] Consequence:** a requested crescendo must sit on a stream of new attacks, never on held notes. This favours a minimum *note count* over a minimum duration alone.
- **Not verified this session** (no accessible text): Neuhaus, *The Art of Piano Playing*; Sándor, *On Piano Playing*; Bernstein, *With Your Own Two Hands*; Gieseking–Leimer, *Piano Technique*; Bastien. I make no claims from them. See §4.

### 2.3 Notation practice

- **[V2] Gould, *Behind Bars* (Faber, 2011), p. 106 (as reported):**
  - Text is better for a long crescendo, because a long hairpin runs nearly parallel to the staff and is hard to read.
  - Hairpins are for short changes.
  - According to the report, Gould sets no bar threshold.
  - Source: MuseScore forum thread, https://musescore.org/comment/610121
- **[V2] Practitioner convention in the same and a related thread:** hairpins for about 1–3 bars, and a "cresc. - - -" line when the change crosses two or more systems. This is user opinion, not a published rule.
  - Sources: https://musescore.org/comment/610121 and https://musescore.org/node/74171
- **Read, *Music Notation*:** not verified this session.

### 2.4 Corpus: hairpins in our own public-domain library

Method: every `<wedge>` start/stop pair in each part. The span is measured in quarters, then converted to bars by the time signature. Notes are counted as distinct onsets in that part within the span. Seconds use the record's target tempo or the file's tempo, where one exists. Levels come from the library metadata, and those levels are themselves partly "from memory, unverified".

| Band | Hairpins | Bars: p10 / median / p90 / max | Notes: p10 / median / p90 | Seconds: median / p90 / max |
|---|---|---|---|---|
| L0–1 (16 files, mostly Czerny) | 29 | 0.6 / **1.0** / 2.0 / 3.0 | 6 / **10** / 22 | 1.9 / 5.5 / 8.0 |
| L2–4 (41 files, Burgmüller, Czerny, Kuhlau, Schumann) | 239 | 0.17 / **0.5** / 1.7 / 5.9 | 2 / **4** / 12 | 0.65 / 1.8 / 9.7 |
| L5–6 (22 files, Joplin, Chopin, Schumann) | 187 | 0.25 / **0.5** / 1.0 / 4.0 | 2 / **4** / 8 | 0.9 / 2.0 / 8.6 |
| L7–8 (33 files, Chopin, Mozart, Schubert) | 851 | 0.13 / **0.4** / 1.0 / 5.7 | 2 / **5** / 13 | 0.8 / 2.3 / 10.2 |

- **[V] No hairpin** in the library is longer than about 6 bars or 10 s. The longest are Kuhlau Op. 20/1 iii (5.9 bars), Schubert D 935/2 (5.7 bars, 10.2 s) and Grieg Op. 54/3 (5 bars).
- **[V] Above L1, the median hairpin is under one bar** (2–5 notes, under 1 s). These are expressive inflections: phrase swells and messa di voce. They are not a *requested, gradable* crescendo.
  - **[I]** So the corpus median is the wrong floor for an exercise. The owner's "half a bar is too short" fits the purpose. Use the corpus p90 (1–2 bars, 8–22 notes, 2–5 s) as the typical *requested* length, and the corpus max (≈ 4–6 bars) as the hairpin ceiling.
- **[V] Only 20 "cresc."/"dim." word marks** survive in the library MusicXML, and almost none has a measurable end. The LilyPond → MusicXML conversion seems to drop most text dynamics and dashes.
  - So the length of "cresc. poco a poco" over many bars at advanced levels **could not be measured** here.
- **[V2] Huron, D. (1991), "The ramp archetype: a study of musical dynamics in 14 piano composers", *Psychology of Music* 19, 33–45.** In scores, crescendos are more frequent than diminuendos and occupy more notated time.
  - Reported via Dean, Olsen & Bailes, "Is there a 'rise-fall temporal archetype' of intensity in the music of Joseph Haydn?", *Music Performance Research* 6 (2013), 39–67, https://researchers.mq.edu.au/en/publications/is-there-a-rise-fall-temporal-archetype-of-intensity-in-the-music/
  - In *performed* audio, those authors found rises usually **shorter and steeper** than falls (119 Haydn movements, plus a Beethoven sample).
  - **[I] Consequence:** allow a diminuendo as long as, or longer than, a crescendo. Do not demand a slow, very long crescendo below L5.

### 2.5 Perception and performance research

- **[V] Susini, McAdams & Smith (2002), "Global and continuous loudness estimation of time-varying levels", *Acta Acustica united with Acustica* 88, 536–548.**
  - Stimuli: 1 kHz tones ramping 60 → 80 dB over 2, 5, 10 and 20 s.
  - Continuous judgments track the contour with a lag of about 1 s.
  - Global judgments depend on the rate or duration of change and are dominated by the *end* level (a recency effect).
  - Source: https://www.mcgill.ca/mpcl/files/mpcl/susini_2002_actaacustica.pdf
  - **[I] Consequences:**
    - A gradient shorter than about 2 s is heard as a step or accent, not a trend. Hence the 2 s floor.
    - A learner's self-check is end-biased: "did I arrive at f?" dominates. So the grader should check the slope shape, not only the endpoints.
    - 20 s ramps were still tracked, so the 24 s L7–8 cap is perceptually safe.
- **[V2] Reinhardt-Rutland (Ulster).** Asymmetric perception of rising and falling intensity was pronounced for 0.8 s stimuli and gone by 2.5 s. This was reported in search summaries; the page returned 403.
  - **[I]** This supports the ~2 s floor.
- **[V2] Crescendo is easier to detect than diminuendo.**
  - Nakamura, T. (1987), "The communication of dynamics between musicians and listeners through musical performance", *Perception & Psychophysics* 41, 525–533; and Senju & Ohgushi (1987).
  - Both cited in Ceaser, Thompson & Russo (2009), *Canadian Acoustics* 37(1), p. 29: https://jcaa.caa-aca.ca/index.php/jcaa/article/download/2113/1860/2250
  - **[I] Consequence:** for diminuendi, use the same minimums but grade with a slightly more lenient detection threshold. That is a grader setting, not a pass-rule change; pass rules stay frozen.
- **[V2] Increasing loudness is over-estimated relative to decreasing loudness** (Olsen, Stevens & Tardieu 2007; Neuhoff 1998), with method-dependent conflicts (Canévet). From search summaries of the loudness-ramp literature (e.g. Kolarik et al. 2026, https://ueaeprints.uea.ac.uk/104257/).
- **Keyboard velocity control.** I found no study giving a time limit for an even, graded crescendo on the piano. The closest are MIDI studies of scale *timing* evenness (Jabusch et al.) and dynamic control in scales in thirds (Lee, USF).
  - **[I] Grader statistics.** Fit a slope to per-note velocities with per-note scatter σ. The standard error of the fitted total change is about σ·√(12(n−1)/(n(n+1))): 1.34σ at n = 4, 1.08σ at n = 8, 0.81σ at n = 16.
  - A p→f change (roughly 30–40 velocity units) is detectable even from 5–6 notes.
  - So the note minimum (5–6) is set by musical sense and the corpus, not by statistics. Very long spans add little precision.

---

## 3. How long spans are notated, and when the app should switch

- **[V2]** Gould: hairpins for short changes, words for long ones; no number given. Practitioners: hairpin for 1–3 bars, "cresc. - - -" across system breaks.
- **[V]** Our corpus never has a hairpin longer than about 6 bars, and its 90th percentile is 1–2 bars.
- **[I] App rule:**
  1. **Up to 3 bars, on one system:** a hairpin with both end dynamics (p ⟶ f).
  2. **4–6 bars, or any span that crosses a system break** on the 390 px layout: "cresc." / "dim." with a dashed extender to the target dynamic. Never break a hairpin over a line.
  3. **More than 6 bars (L7–8 only):** "cresc. poco a poco" with dashes, ending on the target mark.
  4. **Scales and arpeggios of any length:** one hairpin per direction. A run is drawn as one line in the drill renderer, so the hairpin stays readable.
- **[I]** This needs one shared rule in the shared notation renderer, not one rule per module (one engine per concern).
- **[I] Hebrew UI:** the marks stay in Italian (cresc., dim., poco a poco) as in printed scores. The brief page may gloss them, with each Italian word in its own `<bdi>`.

---

## 4. Open doubts

1. **Trinity and ABRSM scale books were not read.** The "Trinity dynamic-control scales" in the brief are unconfirmed. MTB Grade 7 is the only written "p cresc. to f ascending" rule found. MTB Grades 5 and 8 showed no such line in the excerpts.
2. **Pedagogy classics were not checked**: Neuhaus, Sándor, Bernstein, Gieseking–Leimer, Read, Bastien. No accessible text this session. If the owner wants them cited, someone must read them in a library copy.
3. **Gould's p. 106 is second-hand** (a forum quote). The page and wording need checking in the book.
4. **The corpus has a gap for long "cresc. poco a poco" spans.** Our MusicXML conversion drops most text dynamics and dashes, so long word-crescendi at advanced levels are unmeasured. A check against scans (e.g. Beethoven sonatas, Chopin) would settle the L7–8 word ceiling. 12 bars is a judgment call.
5. **Library levels** are partly "from memory, unverified". Band boundaries in §2.4 are approximate. Burgmüller and Czerny dominate L0–4.
6. **The seconds thresholds (2 s floor, 8–24 s caps) are inferred** from pure-tone loudness research, not from piano music. No piano-specific study of the longest evenly graded crescendo was found.
7. **Arpeggios at L0–1.** A one-octave arpeggio has only 4 notes, below the note floor. Either skip the swell or use broken chords over 2 octaves. This is a product choice for the owner.
8. **The 1-bar floor in fast compound or short metres** (2/4 at ♩=132 lasts about 0.9 s) forces 2–3 bars. Check that this does not clash with "an exercise fits one screen" in the drill layouts.
