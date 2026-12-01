# Exercise gaps: guitar and bass (research, 2026-11-29)

**Scope.** Every guitar family (`g-*`, 44) and bass family (`b-*` and `g-bass`, 50) in `guitarCatalog()` (guitar.ts:2537), checked against exam syllabi, method books and widely taught lesson material. The trigger was the owner's example: switching scales, or switching position, in the middle of a run.

**How the inventory was made.** A throwaway vitest script dumped `guitarCatalog()` (families, levels, `grade`, kinds and options). It was deleted afterwards. Generator code was read where a title was ambiguous (`chord-scale` guitarCore2.ts:676, `caged-connect` :169, `travis` guitar.ts:1677, `modal` bassNiche.ts:800). Hidden content comes from verifiedContent.ts.

**Headline.** The catalogue is very broad: every topic in the brief has at least one level, except slide/open tunings, gypsy-jazz rhythm and the Rabbath upright system. The real gaps sit in one place: **switching**. The app teaches each scale, mode, box and position on its own, but almost never asks the player to **change** scale or position on the fly while the line keeps going. On guitar the one exception, `g-impro-5`, is scripted, uses 3 keys and does not hold a position. The bass has no exception.

**Tiers.** These follow RESEARCH-TOP-TIERS §4.2–4.3. On guitar the tier comes from the `grade` field (roughly G3→T2, G4→T3, G5→T4, G6→T5, G7→T6, G8→T7, G9+→T8). On bass it comes from the RSL grade (G4→T3, G5→T4, G6→T5, G7→T6, G8→T7, beyond→T8).

**Axes.** These follow SPEC-SKILL-MAP §2.2–2.3. Guitar has 8 axes: Technique, Time, Harmony & voicings, Comping, Chord-melody, Improvisation, By ear, Sight-reading. Touch is not a guitar or bass axis; it stays inside Technique (RESEARCH-SKILL-TAXONOMY). Bass has 6 axes: Technique, Time & groove, Lines & harmony, Improvisation, By ear, Sight-reading.

**Measure.** "Mic" means the existing guitar and bass audio path: pitch, onset, evenness, bends, slides and harmonics (GUITAR_TECHNIQUE_RESEARCH §4). Pick direction and **which position** a note was fretted in cannot be heard. The same pitch can sit in several positions, so position drills need a register window or a self-check.

**Source markers.** [V] means verified this round from the page or the search result's text. [R] means verified earlier in in-repo research (docs/research/GUITAR_TECHNIQUE_RESEARCH.md, BASS_CURRICULUM.md) and not re-fetched. [M] means the method is widely taught but this round found only secondary or forum sources. [?] means uncertain.

---

## 1. Guitar: missing exercises

| # | Exercise (one line) | Source | Tier | Axis | Measure | Impact |
|---|---|---|---|---|---|---|
| G1 | **Scale switch at the chord change, position held.** Continuous 8ths through ii–V–I, then a standard. On each new chord, move to that chord's scale by the nearest note, with no gap. Stay in one position (later: a named position). All 12 keys. | Continuous-8ths scale study through changes, jazzguitar.be https://www.jazzguitar.be/courses/lessons/basic-scale-study/ [V: search text; page 403]; 2-5-1 connected scale exercise https://pianowithjonny.com/piano-lessons/the-ultimate-2-5-1-jazz-scale-exercise/ [V]; Joe Pass-style one-position chords, scales and arpeggios https://www.guitarworld.com/lessons/jazz-guitar-corner-learn-fretboard-joe-pass [V]; chord scales on "Autumn Leaves" https://acousticguitar.com/weekly-workout-chord-scales/ [V] | T5 (ii–V–I) → T6 (standard) | Improvisation | Mic: pitch-class per chord window, onset continuity. Position: register window | **High** |
| G2 | **Parallel-mode switch on one root, in one position.** Lydian → Ionian → Mixolydian (one note changes each time), then the minor modes. Switch every bar, without stopping. 12 keys. | Guitar World, all 7 modes the easy way https://www.guitarworld.com/lessons/guitar-modes-learn-all-7-major-modes-the-easy-way [V]; Premier Guitar, the modes https://www.premierguitar.com/lessons/the-modes-part-1 [V] | T5 (Dorian/Mixo grade) → T6 | Technique (vocabulary rung); Improvisation when free | Mic | **High** |
| G3 | **Major / minor pentatonic switch over a 12-bar blues.** Major pentatonic over I, minor over IV and V, in the same area of the neck. Scripted first, then free with the rule checked. | Premier Guitar https://www.premierguitar.com/lessons/blue-horizons-how-to-mix-major-and-minor-pentatonics [V]; Guitar World https://www.guitarworld.com/lessons/learn-to-supercharge-your-blues-solos-by-seamlessly-switching-between-major-and-minor-pentatonic-scales [V]; TrueFire https://blog.truefire.com/guitar-lessons/major-and-minor-pentatonic-blues/ [V]. Note: sources disagree on which chord gets which scale (GW reverses it), so teach the common split and say so | T3 | Improvisation | Mic | **High** |
| G4 | **Position on cue.** The same scale, continuous. The app names the next position (CAGED shape or Bruno-style fingering) every 1–2 bars, and the player shifts without breaking time. | Scale exercises through position changes https://www.guitarcommand.com/?p=5353 [V]; Bruno's one-position fingerings (Mel Bay *Six Essential Fingerings*) https://www.melbay.com/Products/20001/six-essential-fingerings-for-the-jazz-guitarist.aspx [V: product page; details via forum, M]; LCM classical G6–8: one-octave scales in four positions [R] | T4 | Technique | Mic for notes and timing. Position needs a register window per cue, else a self-check | **High** |
| G5 | **One lick through all five positions.** A pentatonic lick moved box by box (same notes or the same contour), then a major-scale lick. | Guitar World (Wallimann) https://www.guitarworld.com/lessons/these-five-licks-will-help-you-memorize-all-pentatonic-positions [V]; Andy Guitar https://andyguitar.co.uk/videos/move-through-all-five-pentatonic-positions-with-this-one-lick [V]; MusicRadar https://musicradar.com/news/unlock-your-guitar-fretboard-by-learning-to-play-the-same-lick-in-different-positions [V] | T3 (pentatonic) / T4 (major) | Technique | Mic (an octave-shifted variant makes position partly audible; else self-check) | Med–High |
| G6 | **Pentatonic across three octaves with slides** (a diagonal pentatonic, not one box). | MusicRadar, solo position shifts https://www.musicradar.com/how-to/master-guitar-solo-position-shifts-in-20-minutes [V] | T5 | Technique | Mic (slides are measurable) | Med |
| G7 | **Arpeggio across positions:** one 7th arpeggio over about 12 frets, with shifts and slides (the diagonal arpeggio). | Same MusicRadar lesson (Fmaj7 over 12 frets) [V] | T6 | Technique | Mic | Med |
| G8 | **Travis with a melody on top.** The thumb keeps the alternating bass while the fingers play a tune. Today `travis` is a fixed accompaniment pattern with no melody. | Chet Atkins fingerpicking https://www.guitarworld.com/acoustic-nation/how-to-fingerpick-like-chet-atkins [R]; Tommy Emmanuel guide https://guitarworld.com/magazine/tommy-emmanuels-guide [R] | T5 | Technique (fingerstyle) | Mic: bass onsets plus the top note; polyphony is partial | Med–High |
| G9 | **Block-chord soloing (Wes's third stage).** A chord solo on 4-string sets with the melody on top, and dim7 for dom7. Also the single notes → octaves → chords solo arc. | Premier Guitar, Playing With Blocks https://www.premierguitar.com/articles/Playing_With_Blocks [V]; PG, West Coast Blues https://www.premierguitar.com/masterpiece-wes-montgomerys-west-coast-blues [V] | T7 | Chord-melody (or Improvisation) | Mic: chord accuracy plus the top note (existing chord path) | Med |
| G10 | **Harmonised scales in 10ths and octaves, fingerstyle (p + i/m).** 3rds and 6ths exist as double stops, 10ths do not. | LCM classical guitar technical requirements https://lcme.uwl.ac.uk/media/2hadb20m/technical-requirements-and-discussion-questions-classical-guitar.pdf [R] | T2–T3 (LCM G3) | Technique | Mic (dyads) | Low |
| G11 | **Gypsy-jazz *la pompe*:** a bass–chord downstroke pulse, 2 and 4 accented, short chords, the up-grace before 1 and 3. | Premier Guitar primer https://www.premierguitar.com/rhythm-rules-gypsy-jazz-primer [V]; PG, Django's secrets https://www.premierguitar.com/lessons/djangos-gypsy-jazz-secrets [V] | T4 | Comping | Mic (onsets, accents, durations) | Low–Med. **Owner question:** manouche is not a style in `MAIN_STYLES` |
| G12 | **Slide guitar and open tunings** (open G / D, DADGAD). | Musicians Institute lists slide as a guitar elective https://www.mi.edu/guitar/ [R]; open-tuning pedagogy [M] | T4 | Technique | Mic (glide plus pitch accuracy); tuning detection exists (`g-first-1`) | Low. **Owner question** (product scope) |

**Uncertain, kept out of the table:** bluegrass crosspicking (only [M] from Andy Wood); guitar artificial/harp harmonics (no source fetched); reading in positions III/IV/VI/VIII/X (Leavitt's exact position order [?]).

## 2. Bass: missing exercises

| # | Exercise (one line) | Source | Tier | Axis | Measure | Impact |
|---|---|---|---|---|---|---|
| B1 | **Mode switch at the chord change.** Keep a fixed groove rhythm and change only the colour notes: Dm7 Dorian ↔ G7 Mixolydian, then I–vi–ii–V, then a ii–V–I in 12 keys. Scripted first, then free with the rule checked. | TalkingBass modes for bass https://www.talkingbass.net/modes-for-bass/ [V]; Berklee PULSE, Dorian groove improvisation https://pulse.berklee.edu/content/public/pub_unit_assets/lessons/lesson10_dorian/Improvisation_Dorian_Lesson.pdf [V]; No Treble, Dorian ii–V vamps https://www.notreble.com/?p=110686 [V] | T5 | Lines & harmony (Improvisation when free) | Mic | **High** |
| B2 | **Parallel-mode switch on one root**, as G2, in one position. | Same pedagogy as G2 (sources are guitar-side: Guitar World, Premier Guitar) [V, transferred: flag] | T5–T6 | Technique | Mic | Med |
| B3 | **Same riff or line in two positions:** open vs closed, low strings vs upper strings, then the position on cue (as G4). The bass has scales in two positions (`b-scale-4`) but no relocated riff or line. | RSL G6 asks Dorian / Mixolydian in two positions (RSL Bass Syllabus 2018) https://rockschool.ameb.edu.au/wp-content/uploads/2024/02/RSL_Bass_Syllabus_Guide_2018_20Feb2023.pdf [R]; relocating riffs [M] | T4 | Technique | Mic (position via register window, else self-check) | Med |
| B4 | **Major / minor pentatonic switch in fills over a blues** (bass version of G3). | G3's sources (guitar-side) [V, transferred: flag] | T3 | Improvisation | Mic | Med |
| B5 | **Open-hammer-pluck slap triplets:** thumb on an open string, fretting-hand hammer, finger pluck. | Guitar World, Wooten sums up his slap technique https://www.guitarworld.com/features/victor-wooten-sums-up-his-slap-technique [V]; Wooten *Super Bass Solo Technique* (product) https://www.guitarcenter.com/Alfred/Victor-Wooten-Super-Bass-Solo-Technique-DVD.gc [V: product page] | T7 | Technique | Mic (onsets, triplet evenness) | Low–Med |
| B6 | **Rabbath pivot / crab fingering (upright).** Reach notes by pivoting the hand on the thumb instead of shifting. | The Strad, Rabbath on left-hand pivots https://www.thestrad.com/playing/left-hand-pivots-and-the-crab-fingering-system-with-bassist-francois-rabbath/3152.article [V: summary; article paywalled]; Discover Double Bass interview https://discoverdoublebass.com/interview/francois-rabbath [V] | T6 | Technique (upright only) | Mic: intonation and the gap only; the pivot itself is a self-check | Low |

Topics checked and **present** (no gap): Friedland's walking order (`b-walk-1`…`-8`); two-feel vs four-feel switching (`b-walk-12`, `b-jform-2`, `b-feel`); tumbao (`b-latin-1`–`3`); raking (`b-pluck-7`); muting and note length (`b-length`); ghost notes and 16th funk (`b-ghost`); slap, double thumbing and triplet slap (`b-slap`); harmonics, artificial harmonics, fretless (`b-ext`); bass clef, tenor and treble clef (`b-read-1`, `b-up-read-4/5`); Simandl positions and thumb position (`b-up-pos`); Nashville and charts (`b-read`). Ron Carter's *Building Jazz Bass Lines* (non-harmonic tones, varied rhythm, fast tempos, per the Hal Leonard listing https://www.halleonard.com/product/841240/ron-carter-building-jazz-bass-lines [V]) maps onto `b-walk`, `b-swing-6/7` and `b-counter`.

## 3. Partial gaps (content exists but falls short)

| Level(s) | What is there | What is missing | Source | Impact |
|---|---|---|---|---|
| `g-impro-5` chord-scale lines | A scripted line that changes scale per chord, first 8 bars of 4 standards, keys 0 / 5 / 7 | No position lock, no ii–V–I in 12 keys, no free version under a "nearest note on the change" rule, no bass twin. G1 / B1 grow from here | G1 sources | **High** |
| `g-scales-8` connecting CAGED | Major only, 3 shapes, one fixed path | Minor and pentatonic connection; pentatonic boxes are taught (`g-scales-2`) but never linked | G4–G6 sources | Med |
| `g-scales-6` one-string scales | One-string scale | Ladder groups (3 notes per step), string-pair study (Goodrick's unitar → pairs) | Guitar World, one-string scales https://guitarworld.com/lessons/jazz-guitar-corner-using-one-string-scales-break-out-box-patterns [V]; Goodrick [R forum] | Low–Med |
| `g-lead-7` B.B. King box | A box that mixes major and minor pentatonic | No switch tied to the chord (G3) | G3 sources | Med |
| `g-scales-14/15`, `b-scale-4/8` modes | Each mode in position, one at a time | Parallel switching (G2 / B2) | G2 sources | **High** |
| `b-impro-11` modal vamps | 8 bars on **one** chord per item (bassNiche.ts:800) | A vamp that alternates two modes (B1) | B1 sources | **High** |
| `b-fret-4`, `b-posread-5` shifts | Shifts on one string; shifts at the bar line while reading | Position on cue while playing from memory; a riff relocated (B3) | B3 | Med |
| `b-latin-4`–`-7`, `brazil:0` | Code for cha-cha, songo, Mozambique, Afro 6/8, partido alto | **Hidden**: claim `bass-latin-cells` is unverified (verifiedContent.ts:217) | needs a verified bass-line source (STYLE-AFROCUBAN F6) | Med |
| `g-fingerstyle-4` Travis | Alternating-bass pattern | A melody on top (G8) | G8 | Med–High |
| `g-lead-6`, `g-harm-3` double stops | 3rds and 6ths with the pick | 10ths and octaves fingerstyle (G10) | LCM [R] | Low |
| `g-reading-1`…`-5` | Positions I, II, V, VII, IX, XII | The other positions [?: whether Leavitt covers every one] | Leavitt [R] | Low |

## 4. Scale switching and position switching: how it is taught

**Scale switching.** Four standard forms, from easiest to hardest:
1. **Parallel modes on one root.** Change one note at a time (Lydian → Ionian → Mixolydian …), first as scales, then while soloing over one chord ([V] Guitar World modes lesson; Premier Guitar).
2. **Major / minor pentatonic over the blues.** The scale follows the chord (I versus IV and V). Lessons stress anticipating the change with the phrase, and some players keep minor throughout ([V] PG, GW, TrueFire, Dummies).
3. **Chord-scale per chord in one position.** A scale for every chord of a tune, kept in one area of the neck ([V] Acoustic Guitar "Autumn Leaves" workout; GW Joe Pass one-position).
4. **Continuous 8ths through the changes.** The line never stops, and each chord change lands on that chord's scale ([V] jazzguitar.be scale study; pianowithjonny connected 2-5-1 scales). A Berklee caution: lines in nothing but 8ths sound mechanical ([V] Berklee Today, chord-tone vs chord-scale soloing https://www.berklee.edu/berklee-today/summer-2000/Chord-Tone). So use it as a drill, then vary the rhythm.

Bass versions use the same steps with the groove kept fixed and only the colour notes changing ([V] TalkingBass, Berklee PULSE). Bruno is the counterpoint: he teaches one-position fingerings, not "a mode per chord" ([V] forum summaries of *Six Essential Fingerings*, M). The app's "chord tone on every change" goal (`chordTonesOnBeats`) already fits both views.

**Position switching.** Five standard forms:
1. one-string ladders (Goodrick's unitar);
2. 3-notes-per-string runs connecting positions (`g-scales-9` exists);
3. the same notes in every shape (guitarcommand);
4. one lick moved through all five boxes (Wallimann, Andy Guitar);
5. diagonal runs with slides across 12 frets (MusicRadar).

Classical teaching uses a guide finger to shift ([V] thisisclassicalguitar https://thisisclassicalguitar.com/lesson-shifts-string-squeak-guitar). The app has forms 2 and 5 (scales only) and a partial 1. Forms 3–4 and **shifting on cue** are missing.

**Measurement note.** The mic hears pitch, not fret. Two cheap fixes:
- (a) set each cue's register window so that only the asked position can reach the notes (e.g. the octave above);
- (b) a self-check line, as `selfChecks()` already does for fingering.

The switch itself is fully measurable: the pitch class must belong to the new scale from the first note after the change, with no timing gap (`changeGapMs` exists).

## 5. Top 10 per instrument

**Guitar**
1. **G1 scale switch at the change, position held.** The owner's own example; it turns 20 scale levels into improvising. It builds on `g-impro-5`.
2. **G2 parallel modes on one root.** The cheapest switching drill; it reuses the existing mode tables.
3. **G4 position on cue.** The owner's second example; CAGED and 3nps are taught but never cued.
4. **G3 major/minor pentatonic over the blues.** The rock/blues on-ramp version of switching, at T3, early in the path.
5. **G5 one lick in five positions.** Links the boxes the learner already knows.
6. **G8 Travis with a melody.** The point of Travis picking; the current pattern stops short of it.
7. **`g-impro-5` widened.** 12 keys, ii–V–I first, a free version under rule checks.
8. **G9 block-chord soloing.** The jazz-guitar top tier (fits the sophisticated-jazz positioning), T7.
9. **G6 / G7 diagonal pentatonic and arpeggios.** Long-neck fluency for solos.
10. **Linking the pentatonic boxes** (partial `g-scales-8`). Small to build, high daily use.

**Bass**
1. **B1 mode switch at the change.** The owner's example; nothing on bass switches today.
2. **`b-impro-11` alternating vamps.** The smallest change that gives B1 a first step.
3. **B3 same line in two positions, then position on cue.** The owner's second example on bass.
4. **B2 parallel modes on one root.** Reuses `b-scale` tables.
5. **B4 major/minor pentatonic fills over the blues.** An early (T3) entry to switching.
6. **Verify and unhide `b-latin-4`–`-7`.** The code exists; it needs a verified line source (owner / STYLE-AFROCUBAN F6).
7. **Bass twin of `g-impro-5`:** chord-scale lines over standards.
8. **B5 open-hammer-pluck.** The one slap staple missing from `b-slap`.
9. **B6 Rabbath pivot.** For upright players only; low reach.
10. *(No 10th of real weight. Everything else in the brief is covered; see §2 "present".)*

## 6. Notes and open questions

- The transferred sources (B2, B4) are guitar lessons. The pedagogy is the same, but no bass-specific page was fetched.
- G11 (manouche) and G12 (slide / open tunings) are product-scope questions for the owner, not curriculum holes in the jazz core.
- Web access hit a usage limit partway through. Rows marked [R] rely on sources verified in earlier in-repo research and were not re-fetched this round.
- After any build: run the course-change checklist (openers, skill map, level test) and add `FAMILY_GLYPH` / `TOPIC_GLYPH` entries.
