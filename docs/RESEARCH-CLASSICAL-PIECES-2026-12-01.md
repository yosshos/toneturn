# RESEARCH: classical pieces, learned from start to finish (2026-12-01)

Owner's idea: add libraries of classical pieces and études, and use our measurement to teach a whole piece. The tempo
rises slowly, the bars the app finds hard repeat until clean, and then the piece moves on. This report covers what exists,
what competitors do, the evidence on how to learn a piece, the rights to the music, a starter library, how it fits the
app, and my recommendation.
**Marks:** [V] = verified this session (source given) · [M] = from memory or secondary sources, check before relying on it · [code] = read in the repo.

---

## 1. What the app has today

| Part | State | Where |
|---|---|---|
| Piece coach engine | **Built, and more complete than the owner remembers.** It does chunks (4 bars, 2 when dense) plus spot chunks for the hardest bars, and a start tempo of 55 % (40 % for spots). A rep is clean at ≥ 95 % notes with timing in tolerance. Step-ups are +5 / +3 / +2 %, and after 2 fails it loops **the bar with the error** at −10 %. It also covers seams and joins, interleaving weighted to the weakest chunk, bursts at target tempo, a warm-up on a new day, **trouble bars tracked across sessions**, backward chaining as a switch, 2 clean full runs on different days to finish, then maintenance at 1/3/7/14/30/60/90 days | `src/engine/piece/coach.ts` (529 lines) [code] |
| Score input | MusicXML / MXL / MIDI upload, with repeats expanded. PDF and OMR are not built | `piece/score.ts`, `ui/Pieces.tsx` [code] |
| Practice screen | Score strip with cursor, live marks, touch lines (dynamics, hairpins, staccato, slurs, pedal), and a **manual** "Wait mode (no tempo)" checkbox | `ui/Pieces.tsx:374`, `WaitMode.tsx` [code] |
| Classical library | **9 excerpts**, one per grade (G1 Ode to Joy / Petzold Minuet → G8 Bach C-minor Prelude), each 6–19 bars. Our own engraving, checked against Mutopia files marked "Public Domain". They also run as the `k-classic` ladder on the keys path | `content/classicalPD.ts`, `drills/keysClassic.ts` [code] |
| Measurement (MIDI) | Notes, timing, velocity calibration, the touch engine G1–G15 (dynamic shape per hand, accents, articulation per hand, **melody over accompaniment**, trills, sf/fp, una corda, pedal per change), and ornaments realised and graded softly | ZOOMOUT-B §measurement [code] |
| Measurement (mic, piano) | Guided by the score (chroma per chord, YIN for single notes). Relative dynamics and legato vs staccato, with explicit "no claim" limits | `pianoMic.ts`, `micTouch.ts` [code] |
| Teacher | The assignment kind `'piece'` exists | `src/cloud/teacher.ts:8` [code] |
| Progress model | Pieces sit in **Repertoire beside rank, never rank**. A piece counts as learned at the "cold memory step" and is kept up by piece FSRS | SPEC-SKILL-MAP §7, SPEC-HOLISTIC-2 §4.3 [code] |
| Guitar / bass pieces | **0**. Only "Giuliani-style" patterns and Tárrega slurs, as drills | ZOOMOUT-A §1 [code] |
| Études | Only "style" drills: Czerny-style velocity, Pischna/Dohnányi held notes, hand crossing, double thirds. **No real études** | `drills/generate.ts:1430, 2920, 3031` [code] |

**Gap vs the owner's description.** The engine already does "raise tempo slowly, repeat the bars I struggle with until
clean, then move on". What is missing is everything around it:

1. **Content.** 9 short excerpts is not a library, and nothing can be learned "start to finish".
2. **A staged flow.** Wait mode is a checkbox, not a gated first stage, which breaks the rubato-first rule. Hands
   separate exists only in the spec (§2.5 "offer hands separately") and is not built. There is no music-layer gate, no
   performance run, and no memory stage, although the skill map's `learned` needs that "cold memory step" for pieces.
3. **Classical-specific grading.** There is no rubato tolerance: timing is judged strictly against a fixed tempo.
4. **Visibility.** "My pieces" is buried, and the coach is not presented as the product.
5. **Guitar.** Nothing exists.

---

## 2. Competitors

| App | Classical repertoire | How it teaches a piece | Adaptive tempo / bar remediation? | Source |
|---|---|---|---|---|
| **Piano Marvel** | Big library: 25–29k songs (figures differ by page), method + technique, the **SASR** sight-reading test with score + progress chart | **Practice mode** waits for you. **Play mode** scores note + rhythm accuracy for the whole performance. You can **slice** measures into sections and track % per section. Upload of MusicXML + PDF. Scoring needs MIDI; acoustic users get self-assessment | Manual slicing + manual tempo. **No accuracy-gated tempo, no auto bar loop** found [V for features, M for "no"] | [new-features](https://pianomarvel.com/new-features), [uploads](https://pianomarvel.com/feature/uploads), [SASR](https://pianomarvel.com/feature/sasr), [play mode](https://pianomarvel.com/feature/play-mode) |
| **Flowkey** | Classical across levels; a "Classic" plan | Wait mode (mic/MIDI), loop, slow motion. User reports say detection is unreliable on advanced songs | Manual [V] | [flowkey](https://flowkey.com/), [App Store](https://apps.apple.com/app/id1020357408) |
| **Simply Piano** | "Classical favorites" inside a pop-led course | Step-based songs, mic detection | No evidence of gating [M] | [American Songwriter](https://americansongwriter.com/best-piano-learning-apps/) |
| **Skoove** | Classical direction after the Beginner course | Listen → learn → play, instant feedback (vendor claim) | Not documented [M] | [MusicRadar](https://www.musicradar.com/how-to/the-art-of-synth-soloing-how-to-play-like-pink-floyds-richard-wright), [Skoove blog](https://www.skoove.com/blog/skoove-vs-simply-piano) |
| **Playground Sessions** | Some classical; pop-led | A slow mode. Users have asked for a no-tempo practice mode "like PianoMarvel" | Manual BPM [V for the request; current state unknown] | [UserVoice](https://playgroundsessions.uservoice.com/forums/941134-windows-beta-app/suggestions/45464335-enhancement-request-to-introduce-a-practice-mode-l) |
| **Tomplay** | Large classical catalogue for many instruments: solo, chamber, concerto | Recorded backing tracks, tempo change without distortion, drag-to-loop, fingerings shown | **No grading of the player** in the sources found [V features] | [Pianist mag](https://www.pianistmagazine.com/blogs/reviews/4-reasons-why-the-tomplay-app-is-a-great-learning-resource-for-all-types-of-pianists/), [App Store](https://apps.apple.com/app/id1054809074) |
| **Yousician** | Some classical guitar/piano songs | Practice vs Play mode, loop sliders, **Auto-adjust speed** (raises or lowers tempo by how you play; piano range 25–125 % in 5 % steps) | **Yes, a song-level auto tempo.** No bar-level remediation or joining found | [support](https://support.yousician.com/hc/en-us/articles/204796991-Practice-and-Play-modes-in-piano), [blog](https://yousician.com/blog/whats-new-in-yousician-update-4-14) |
| **Melodics** | No classical | **Auto BPM**: +10 BPM "if you're nailing it" on a looped section, with no threshold published | Yes, on short fixed lessons | [support](https://support.melodics.com/en/articles/6777027-practice-mode) |
| **Soundslice** | Any upload | **Speed training**: the loop rises e.g. 50 → 100 % by 5 % every 2 cycles, **not gated by accuracy** | Time-based, not accuracy-based | [help](https://www.soundslice.com/help/en/player/basic/286/speed-training/) |
| **SmartMusic / MusicFirst** | Large school ensemble + solo catalogue | Assessment with note marks, assignments | Not checked this session [M] | — |
| **Tonara** | Practice tracking, assignments | Minutes and assignments, not note grading | Not checked this session; current status unknown [M] | — |
| **Classical guitar apps** | Studio.com courses ("Sledge", "Master Classical Guitar", real-time feedback claimed), Guitadore (reading), *The Sor Studies* (121 Sor studies with synced notation, no listening) | Mostly video + notation | **None found with mic-graded Sor/Carcassi repertoire** [V search, M for absence] | [Sor Studies](https://www.pgmusic.com/sorstudies.features.htm), [Guitadore](https://apps.apple.com/app/id1614073873) |

**Where the white space is** (my reading of the sources; the "nobody" claim rests on a negative search) [M]:
- Nobody found does all of these at bar level on a whole classical piece:
  - automatic chunks from the score;
  - an accuracy-gated ladder per chunk;
  - auto loop of the error bar;
  - joins and interleaving;
  - spaced retention;
  - a graded musical layer (dynamics / pedal / voicing).
- Yousician and Melodics gate tempo by accuracy, but only per song or loop.
- Piano Marvel has the library and the assessment, but slicing and tempo are manual.

---

## 3. Pedagogy: how a piece is learned (evidence)

| Principle | Evidence | Strength |
|---|---|---|
| Fix errors at once, at a tempo that allows correct playing; repeat until correct several times in a row. Practice time and number of reps did **not** predict next-day quality | Duke, Simmons & Cash 2009, *JRME* 56(4):310–321, doi 10.1177/0022429408328851. 17 advanced pianists, a 3-bar passage. Correlational and small | [V] moderate |
| Deliberate practice: goal-directed, feedback, effortful, on weaknesses | Ericsson, Krampe & Tesch-Römer 1993, *Psych. Review* 100(3):363–406. Later meta-analyses (Macnamara et al. 2014) found smaller effects than claimed | [M] strong concept, debated size |
| Chunking at musical boundaries; performance cues (structural, expressive, basic) as retrieval points for memory | Chaffin, Imreh & Crawford 2002, *Practicing Perfection* (Erlbaum); Chaffin & Logan 2006 | [M] strong (case studies) |
| Interleaved/random practice of sections beats blocked practice for retention | Carter & Grahn 2016 (*Front. Psychol.*, clarinettists); Stambaugh 2011 (*JRME*); motor-learning base Shea & Morgan 1979 | [M] moderate; music samples small |
| Slow practice plus short bursts at target tempo | Gebrian 2024 (OUP); Kageyama (bulletproofmusician). Practitioner sources | [M] weak to moderate |
| Sleep and spacing consolidate motor skill | Simmons & Duke 2006 (*JRME*), Walker et al. 2002 | [M] moderate |
| Hands separate → together | Teaching tradition. Bimanual coupling research suggests a hands-together stage must come early, not after full HS mastery | [M] weak direct evidence |
| Backward chaining (learn the end first) | Common teaching method. Little direct music evidence | [M] weak |
| Mastery criterion (3 clean in a row; 5 for hard passages); a little over-learning | Klickstein (*The Musician's Way*). Practitioner source | [M] |
| Mental practice helps when combined with physical practice | Bernardi et al. 2013 (*Front. Hum. Neurosci.*) | [M] moderate |

### Proposed flow: "Learn a piece, start to finish" (every stage is measured and gated)

| # | Stage | What happens | Gate (default; the teacher can override) | Built? |
|---|---|---|---|---|
| 0 | **Meet the piece** | Listen to the app rendering. A form/harmony map (sections, cadences, key areas) shows the chunks. Target tempo comes from the marking or the level | none | partial (no map) |
| 1 | **Read-through probe** | One untimed wait-mode pass per chunk (or the first page). Actual errors re-rank bar difficulty and set the start tempo | data only | engine yes; flow no |
| 2 | **Hands separate (only where needed)** | Offered on chunks whose HT probe < 80 % or whose bar difficulty is high | each hand: 2 clean wait-mode passes (≥ 95 %, no stop) | **no** |
| 3 | **Rubato, hands together** (owner rule) | Wait mode on the chunk | 2 clean untimed passes → opens the ladder | toggle only |
| 4 | **Tempo ladder per chunk** | 55 % → steps 5/3/2 %; error-bar loop; interleave; bursts | 3 clean in a row per step; chunk at 70 % opens the next | **yes** |
| 5 | **Joins and sections** | Seam drills; section = chunks joined at the lower tempo; backward chaining switch | seam clean ×2; section clean ×2 at ≥ 80 % | **yes** |
| 6 | **Music layer** (from 80 % tempo) | Written dynamics, articulation, pedal, **voicing** (melody over accompaniment), ornaments. One focus per chunk, chosen by the worst touch line | 2 consecutive reps with every touch line passed | engine yes; gate no |
| 7 | **Performance runs** | Full piece, no stops, recorded, at 90–100 %. Bar heat-map after each run | 2 clean full runs on different days (exists) + a recorded "then vs now" | runs yes; recording no |
| 8 | **Memory** (optional; required for "learned" per the skill map) | Score hidden. Start from **random cue points** (section starts and Chaffin cues), then a full run | cold (≥ 8 h): 3 random starts clean + 1 full run from memory | **no** |
| 9 | **Maintenance** | FSRS review, weak bars first, then a full run | as built | **yes** |

**"Clean" for classical needs one change.** Each piece gets a timing style:
- `strict`: Baroque and Classical études, Czerny. Today's rule.
- `flexible`: Romantic, Satie, Debussy. Timing is judged against a **smooth local tempo curve** (score-following with a tempo map): ritardandos at cadences and agogic stretches are accepted, while jitter and hesitations before hard bars are flagged. This reuses the existing "rush-down / top-hesitation" diagnostics.

---

## 4. Content and rights

**Rule we use** (stricter than US law alone, as `classicalPD.ts` and MUSIC_SOURCES_LEGAL already do), for a worldwide app:
- **US:** the work was published in 1930 or earlier (as of 1 Jan 2026) [V, Duke CSPD via MUSIC_SOURCES_LEGAL].
- **and life + 70:** the composer died in 1955 or earlier.
- **and** the note data is PD, CC0, or **our own engraving**.

**Composition vs edition.**
- The work can be PD while a modern edition is still protected. Editorial fingering, phrasing, dynamics, realised
  ornaments and critical apparatus can carry their own copyright, and Germany protects scientific/urtext editions for
  25 years (IMSLP policy cites this [V]).
- So we enter **notes from pre-1930 PD editions or from the autograph**, add **our own** fingering and marks, and never
  copy a modern urtext's editorial layer. [lawyer check on fingering: M]

| Source | Licence | Commercial use | Verdict |
|---|---|---|---|
| **Our own engraving** from PD scans (IMSLP pre-1930 editions) | ours | yes | **Primary pipeline** (already used) |
| **Mutopia**, files marked "Public Domain" | PD dedication | yes, anything | **Use** (read, or import + verify) [V](https://www.mutopiaproject.org/legal.html) |
| Mutopia, CC BY | credit | yes | OK, with credit stored per piece |
| Mutopia, **CC BY-SA** | credit + **share-alike** | yes, but derived note data must stay CC BY-SA | **Avoid.** Our converted data would be an adaptation; the obligation reaches the piece data (probably not the app code [M]) |
| **OpenScore** (Lieder 1,350+ songs, String Quartets 100 sets) | **CC0**, credit requested | yes | **Use** for voice/accompaniment later. Little solo piano [V](https://github.com/OpenScore/Lieder) |
| **IMSLP** scans | PD per Canadian law, "no guarantee" | check per item: the US rule + life + 70 | scans as the **source to engrave from** |
| IMSLP user typesets | CC licences per file, mostly BY-SA [V](https://imslp.org/wiki/IMSLP:Licensing_Policy_and_Guidelines) | BY-SA → share-alike | avoid unless PD/CC0 |
| **KernScores / MuseData** | MuseData licence forbids commercial derivative editions and embedding in teaching materials [V](https://code.soundsoftware.ac.uk/hg/kernscores-utf8/file/tip/classical/bach/brandenburg/LICENSE) | **no** | **Do not use** |
| MuseScore.com community scores | per-upload licence, often "all rights reserved"; provenance unknown | no (except explicit CC0) | **Do not ship.** User uploads stay private to that user |

**Recommended pipeline:**
1. Choose the work and check the dates for both rules.
2. Take a pre-1930 PD edition scan (IMSLP), or a Mutopia PD / OpenScore CC0 file.
3. Enter or convert it into our text or MusicXML.
4. Do a **bar-by-bar check against the scan**, as `classicalPD.ts` does today.
5. Add our own fingering and marks.
6. Store `source`, `licence` and `checked` per piece (fields exist).

**Cost per piece:** about 1–3 h for a 1-page piece and 4–8 h for 3–5 pages, including verification [M estimate]. Importing a
Mutopia PD file plus verification roughly halves this.

**Traps:**

| Composer | Status |
|---|---|
| Bartók *For Children* (1908–09) | OK |
| Bartók *Mikrokosmos* | **Not PD in the US**: published 1940 |
| Prokofiev Op.65 (1935) | not PD in the US |
| Kabalevsky | not PD |
| Gretchaninov (d. 1956) | life + 70 runs to 1 Jan 2027 |
| **Villa-Lobos** (d. 1959) | **not PD** under life + 70 until 2030. The US status of Choros No.1 rests on an unverified 1920 printing [V](https://imslp.org/wiki/Ch%C3%B4ros_No.1%2C_W161_(Villa-Lobos%2C_Heitor)). Études (1953) and Préludes (1954, Eschig) are protected. **Exclude** |
| Barrios (d. 1944) | life + 70 OK. US depends on publication date, and much was published after his death → per-piece check [M] |
| Segovia's Sor *20 Studies* selection and fingering | an edition (1945) → engrave from Sor's own Op. 6/29/31/35/60 |

---

## 5. Starter library

Level = the app's Level 0–8. The grade mapping is approximate, from common ABRSM/RCM syllabus placement [M], and needs
checking per piece.

### Piano (all clear both the US rule and life + 70)

| Level | Pieces (★ = MVP pick) | Trains |
|---|---|---|
| 0–1 | ★ Türk *Handstücke* (selection); ★ Petzold Minuet in G **(full)** + Minuet in g; Anna Magdalena: Musette in D (BWV Anh.126), March in D (Anh.122); Bartók *For Children* I nos. 1–5 | five-finger position, 2-voice reading, legato/staccato |
| 2 | ★ Burgmüller Op.100: Arabesque, ★ La Candeur **(full)**, Pastorale; ★ Schumann Op.68: Melody, Soldier's March; Gurlitt Op.117 selection; ★ Bach Little Prelude BWV 939 | hand independence, voicing (melody over chords), dotted rhythm, pedal start |
| 3 | ★ Clementi Op.36 No.1 **(all movements)**; ★ Tchaikovsky Op.39: Old French Song, Morning Prayer; Schumann Op.68: The Happy Farmer, Wild Rider; Bach BWV 999 | Alberti bass, scales in context, singing tone, legato pedal |
| 4 | ★ Burgmüller Ballade; Kuhlau Op.55 No.1; ★ Grieg Arietta Op.12/1; Bach Invention 1 / 8 **(full)**; Tchaikovsky Sweet Dream | contrapuntal independence, rubato (Grieg), staccato speed |
| 5 | ★ Satie Gymnopédie No.1; Chopin Preludes Op.28 Nos. 4, 7, 20; Mozart K.545 I; ★ Heller Op.47 selection; Bach Invention 13 **(full)** | sustained voicing, pedal per harmony, flexible tempo |
| 6 | Für Elise **(full)**; Chopin Waltz in a (B.150), Op.69/2; Mendelssohn *Songs without Words* Op.19/2, Op.30/6; Debussy The Little Shepherd; Bach Sinfonias | rubato with a steady left hand, 3-voice texture, tone balance |
| 7 | Chopin Nocturne Op.9/2, Waltz Op.64/1; Debussy *Arabesque* No.1, Golliwogg's Cakewalk, *Clair de lune*; Bach WTC I Preludes (C, c already started); Mozart K.331 I | half-pedal, cross rhythms, speed with control |
| 8 | Bach WTC P&F; Beethoven sonatas (Pathétique II, Op.49, then full); Chopin Op.10/3, Fantaisie-Impromptu; Debussy *Préludes* Book I (1910); Schubert Impromptus Op.90; Rachmaninoff Prelude in c♯ (1892); Ravel *Pavane* (1900) | concert repertoire |

**Études track (real études, missing today):**

| Level | Études |
|---|---|
| 1–3 | Czerny Op.599 / Op.139 |
| 3–5 | Burgmüller Op.100 → Op.109, Duvernoy Op.176, Heller Op.45/46/47 |
| 5–7 | Czerny Op.849 → Op.299 |
| 7–8 | Cramer, Czerny Op.740, Chopin Op.10/25 |

Technical works to add: Brahms *51 Exercises* (pub. 1893), Schmitt Op.16, and Pischna (both PD). Each étude is linked to
the technique family it trains (e.g. Czerny Op.849/1 → `k-scale` runs), so the study shows up as a transfer of that technique.

### Classical guitar (mic only; texture limits grading, see §6)

| Level | Pieces | Trains |
|---|---|---|
| 1 | Sor Op.60 Nos. 1–6; Carulli Op.241 easy pieces; Aguado *Método* lessons | free stroke, reading in 1st position, 2-voice bass + melody |
| 2–3 | Giuliani *120 right-hand studies* (Op.1) selection; Carcassi Op.59 pieces; Sor Op.31 / Op.35 easy nos. (e.g. Op.35/22) | PIMA arpeggios, rest stroke, slurs |
| 4 | Carcassi Op.60 Nos. 1, 2, 3, 7; Tárrega *Lágrima*, *Adelita*; Giuliani Op.50 | shifts, campanella, half barre |
| 5–6 | Sor Op.6 / Op.29 selected; Coste Op.38; Carcassi Op.60 later nos.; Tárrega *Estudio brillante* (after Alard) | barre stamina, tremolo prep, voicing |
| 7–8 | Tárrega *Recuerdos de la Alhambra* (tremolo), *Capricho árabe*; Sor Variations Op.9; Bach lute works in **our own** transcription; Mertz | tremolo, concert repertoire |

Villa-Lobos is excluded. Barrios needs a per-piece check.

---

## 6. Fit with the app

| Topic | Fit |
|---|---|
| **Piano, MIDI** | Ready. Notes, timing, velocity vs written dynamics, articulation, pedal per change, melody-over-accompaniment and ornaments map 1:1 onto stages 4–7 |
| **New measurement** | (a) **Flexible-tempo grading** (tempo-curve alignment; strict vs flexible flag per piece): **M** (b) **Voicing balance per voice** (top voice vs inner voices inside one hand, e.g. Bach, Chopin): extends G-"melody over accompaniment", **S–M** (c) **Phrase shaping** (velocity contour per slur): **S** (d) **Voice independence** (articulation per voice in counterpoint): **S** (e) Fingering: **cannot be measured on MIDI**; keep it as a printed hint (see the fingering research) |
| **Piano, mic / iPhone** | Safari has no Web MIDI [M, long-standing], so iPhone piano grading runs through `pianoMic`: chords by pitch class only, and fast runs merge. Classical texture makes this harder. Be honest: on the mic, grade levels 0–4 plus slow tempos, and label the rest "MIDI recommended" |
| **Guitar, mic** | Polyphonic plucked texture (bass + melody + arpeggio) is beyond the reliable note-level grading we have. Start with **monophonic and 2-voice studies** (Sor Op.60, Carcassi melodies, Giuliani arpeggios judged by onsets + chroma). Leave Tárrega/Sor concert pieces to a "loose" mode (onsets + chord template) with an explicit "no claim" on single notes. Needs the real-take corpus first (ZOOMOUT-B gap 2) |
| **Progress model** | A piece is **Repertoire, never rank** (SKILL-MAP D3). It counts as `learned` at the stage 8 memory step and stays `kept` through FSRS (as specified). Two honest bridges to level: (1) **études** are items of the technique family they train, so a clean étude at tempo counts as a transfer form of that family; (2) **sight-reading on unseen PD pieces** (an SASR-like test drawn from the engraved corpus) is the "at sight" transfer form for the reading area. That gives a second use for every piece we engrave |
| **Daily workout** | The piece-review block exists (3 min). Add a "current piece" block of 8–12 min to the DA daily session, inside the minutes goal, chosen by need (stage 4 chunks first). Games never tick Path, as decided |
| **Style focus / offer gate** | Check whether "classical" is a style option. It should be one, so classical pieces are offered without a lock (no locks, as decided) |
| **Teacher** | `'piece'` assignment exists. Add: the teacher sets the stage gates, the timing style and focus bars, and sees the bar heat-map + tempo per chunk (SPEC-PIECE §4, unbuilt) |

### Size and phases

| Phase | Scope | Size |
|---|---|---|
| **P0 (beta slice)** | (1) a staged flow strip over the existing coach: stages 1, 2, 3, 6 and 7 with gates; (2) expand the 9 excerpts to full pieces where short, and add ~10 full pieces at levels 0–5 (★ list); (3) a library screen by level with "what it trains"; (4) the strict/flexible flag, with only `strict` graded for now | **M** (≈ 1–1.5 weeks of build + ≈ 25–40 h of engraving and verification [M]) |
| P1 | Memory stage with cue points; flexible-tempo grading; voicing per voice; recording "then vs now"; teacher heat-map | M–L |
| P2 | ~60–100 piano pieces at levels 0–8 + the étude track; PD sight-reading test | L (mostly content time) |
| P3 | Classical guitar: mono studies, then loose mode | L (needs the mic corpus) |
| Later | PDF bar boxes / OMR; accompaniment that follows the player | L |

---

## 7. My opinion

- **Is it a knockout?** It is a **real differentiator on how to practise, not on how much music we have**. Piano Marvel
  (25k+ songs), Tomplay and Flowkey will always have bigger libraries. What none of them shows in the sources found is
  bar-level remediation + an accuracy-gated tempo per chunk + joins + spaced retention + a graded musical layer. **We
  already built that engine (0.48–0.49).** It is hidden, fed with 9 excerpts, and missing the first and last stages. So the
  gain-to-cost ratio is unusually good: most of the cost is content, not engineering.
- **Fit with positioning.** It fits "sophisticated music" better than pop does: Bach counterpoint and Chopin voicing are
  the classical side of the same jazz/theory lean. The same coach serves jazz heads and transcribed solos, so it is one
  product, not two.
- **Risks:**
  1. **Data entry cost and accuracy.** Every note must be verified, and that is owner-visible quality. Mitigation: Mutopia PD / OpenScore CC0 imports plus our check script, and no BY-SA.
  2. **MIDI-only grading on piano**, and iPhone has no Web MIDI. Mitigation: honest mic limits by level, with "MIDI recommended" for levels 5+.
  3. **Guitar mic polyphony.** Do not promise classical guitar at beta.
  4. **Scope creep before beta.** The 2026-12-01 priority is the 0.150.4 fixes + the DA daily session. This must not displace it.
  5. **Rights edge cases** (editions, US publication dates, BY-SA). Mitigation: the two-rule check + per-piece licence fields.
- **Recommendation:**
  1. **Yes, as a staged plan, piano first.**
  2. Spec it as SPEC-PIECE v2 (the staged flow in §3 of this report, strict/flexible timing, the library model). Run independent spec reviews until a round comes back clean, as decided.
  3. Build **P0 right after the DA daily session is solid**, so the beta has ~20 full classical pieces + études at levels 0–5.
  4. Hold guitar until the mic corpus exists.
  5. Market it as "**the practice coach that finds your hard bars**", not as "a big classical library".

**Owner questions:**
1. Should memory (stage 8) be required for "learned", or optional, with "learned (with score)" as a lower state?
2. Which pieces does the owner most want in the first 10?
3. Should "classical" become a style-focus option?
4. Should the beta show études as a separate track or only inside the piece library?

Sources not linked inline: Duke CSPD Public Domain Day 2026 (cited in docs/research/MUSIC_SOURCES_LEGAL.md);
[OpenScore String Quartets](https://github.com/openscore); [Duke et al. 2009 summary (UT CML)](https://cml.music.utexas.edu/research/skill-learning-and-procedural-memory).
