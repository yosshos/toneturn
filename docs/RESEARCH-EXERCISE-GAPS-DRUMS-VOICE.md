# Exercise gaps: drums and voice (research, 2026-11-29)

The question: which standard exercises does the app lack on drums and voice? The method: (1) inventory every drum and voice family on this branch; (2) compare it against the canonical sources the brief named; (3) list full gaps, partial gaps and a top 10 per instrument.

**Rules this doc follows.**
- Only material a source shows is listed as a gap. Anything the sources did not settle is marked **[?]**.
- Quotes stay under 15 words, and the rest is paraphrase.
- Copyrighted method books (Stick Control 1935, Syncopation 1958, Chapin 1948) are named only as the *kind* of exercise. The app keeps generating its own material, as `d-stick` and `d-synco` already do. Under US law a 1935 work is still protected until 2030 (95 years), so no pages are copied.
- **Tier** uses the app's T0–T8 scale (voice capped at T7, RESEARCH-TOP-TIERS Q11/Q12). **Axis** is the skill-map axis (SPEC-SKILL-MAP §2.4–2.5):
  - Drums: technique, grooves/styles, coordination, fills & form, reading, ear (split out of reading per AUDIT-SKILL-MAP).
  - Voice: pitch, time, range & agility, harmony, reading, improv.
- **Measurable** means one of: MIDI kit (timing, velocity, limb, choke and CC4 as `drumAnalyze` already does), mic pitch (YIN, the vocal graders), mic onset/level (mic loudness or onsets only), or neither.

---

## 1. Inventory (what exists, from the code)

### 1.1 Drums: 29 families

The 21 core families are in `src/engine/drills/drums.ts`, `drumMore.ts`, `drumTheory.ts`, `drumProg.ts`, `drumSong.ts`, `drumEar.ts`, `drumFirst.ts`, `drumLatin2.ts`, `drumCross.ts` and `drumGroove.ts`. The 8 top families are in `drumTop.ts`.

| Family | Levels (summary) |
|---|---|
| d-first (8) | grip, rebound, singles, counting 1 e & a, rock beat, 8th paradiddle, snare reading 2/4 3/4 6/8, buzz roll |
| d-strokes (8) | even quarters/8ths, p/mf/f on cue, accent–tap, moving accent, accented triplets, cresc/decresc, ghosts vs accents |
| d-rolls (10) | singles 8ths/16ths, doubles 8ths/16ths, single-stroke four and seven, open 5/7/9 rolls, triplet↔16th switch, speed ladder, ~2-minute endurance, doubles 16ths→32nds |
| d-diddles (10) | paradiddle (+ accents, inverted, reverse), double paradiddle, paradiddle-diddle, flam, flam accent, flam tap, drag, single drag tap, Swiss army triplet, flam paradiddle, single ratamacue, paradiddle on the kit |
| d-pas (12) | buzz roll, triple-stroke roll, triple paradiddle, 10/11, 13/15 and 17-stroke rolls, pataflafla, flamacue + inverted flam tap, flam paradiddle-diddle + single flammed mill, double ratamacue, triple ratamacue, Lesson 25 + single dragadiddle + double drag tap |
| d-stick (6) | every 4-note sticking in 8ths and in 16ths, 8-note stickings, 6-note triplet stickings, moving accent, around the kit (generated permutations) |
| d-time (9) | click ladder, subdivision ladder, click on 2&4, gap clicks, click on "&" only, ♩50, pocket behind/on/ahead, click on 1 only |
| d-rock (9) | rock beat, kick variations, hat/ride/open hat, 16th hat (one and two hands), half-time/double-time/four on the floor, pop 16th kick, groove + fill every 4th bar, punk endurance |
| d-funk (10) | ghosts, ghosts + 8th hat, syncopated kick, 16th funk, open-hat barks, ghost-note shuffle, boom-bap, go-go/second line, brass-band bass drum, boogaloo (hidden until verified) |
| d-shuffle (8) | triplet hat, shuffle, 12/8 slow blues, double shuffle, swing-ratio dial, reggae one-drop, steppers/rockers, half-time shuffle |
| d-jazz (12) | ride, hat foot 2&4, feathering, snare comping, snare + kick comping, jazz waltz, up-tempo 2-feel, trading 4s, brushes ballad (taps scored), comping over a form, set-ups and ensemble hits, broken time / 2→4 / trading 8s |
| d-chapin (6) | ride + foot with a snare ladder, a kick ladder, pairs, two lines, fill-ins, four-way |
| d-synco (6) | one syncopated line as: rock kick, band hits, 16th funk kick, jazz comping, long/short split, accents in a ghost stream |
| d-linear (5) | groups of 3/4, ghosts, open-hat barks, 32nd fills, displaced |
| d-indep (8) | hands + feet, read the kick in 8ths/16ths, read the snare, ostinato + reading limb, 3-way jazz, 4-way Brazilian feet, clave over groove |
| d-feet (8) | hat foot 2&4, hat-foot groove, kick 8ths, kick doubles, foot splash (CC4), double pedal, double-bass 16ths endurance, triplets/gallops |
| d-fills (9) | 1-beat, 2-beat, 1-bar, triplet fills, fills from "&" of 3, flam/accent fills into an anticipated crash (choke), read the fill length, own fill, develop–solo–return (RSL I&I) |
| d-latin (10) | bossa, samba, son/rumba clave, cascara, cha-cha bell, 6/8 bembé, baião, mambo, songo, Mozambique (8–10 flagged `needsTeacherCheck`) |
| d-mideast (9) | malfuf/maqsum, baladi/sa'idi, ka, Mizrahi pop, wahda/ayyub, chiftetelli, 9/8 karsilama/aqsaq, 7/8 + 10/8, switch on cue |
| d-prog (11) | odd rock grooves, 9/8 to 13/8, groupings over the bar, polymeter, limb polyrhythm, metric modulation, linear, displaced, 5-/6-tuplets and six-stroke fills, prog song, 5:4 / 7:4 / 5:3 / hemiola |
| d-oddtempo (5) | 5/4, 7/8, 7/4 + 9/8, 11/8 + 13/8, changing meters at tempo |
| d-trade (5) | 4s on the blues, 8s on AABA, up-tempo 4s, blues solo chorus, AABA solo chorus with set-ups |
| d-brush (4) | ballad in 2, medium swing, comping accents, up-tempo (taps scored, sweep shown only) |
| d-count (5), d-notation (5), d-read (11), d-form (5), d-song (8), d-ear (8) | meters, notation, snare → kit reading to an 8-bar exam unseen; form (blues, AABA, endings); song road maps, dynamics arc, own chart; echo, dictation, spot the change, style by ear |

Outside the path, the games' groove library (`grooves.ts`, `nameGroove.ts`) also holds motown, disco, trap, R&B, house, drum & bass, dembow, afrobeat, train beat, Texas shuffle, Purdie shuffle and 5/4 swing. These are not measured path levels (see §3).

### 1.2 Voice: 28 families

The families are in `src/engine/voiceFamilies.ts`, `vocal.ts`, `voiceTop.ts` and `voiceAudit7.ts`.

| Family | Content (summary) |
|---|---|
| v-first | hold with drone, lip trill/straw hold, glide onto a note, match a note, rhythm sung back, echo 5 notes, 4-bar song |
| v-songs | echo a phrase → whole songs with the band, verse/chorus dynamics, unaccompanied from memory (ABRSM-style), minor, my song, performance take |
| v-breath | 10–12 s hold steady to the end, phrase on one breath, breath plan (breathe only at marks), 12–16 s ballad phrase, 20 s fading |
| v-pitch | hold, straight tone, staccato repeated note, melody, fine-tune into drone ±10 ¢, back to the tonic, unaccompanied 8 bars, minor song with no drift, quarter tones |
| v-range | range probe, glides (4th, 5th, octave), siren across the break, 5 notes through the break p/mf/f, the edge (half step above top, soft goal), octave + fifth legato |
| v-time | on the click, 2&4, rests/pickups, anticipations, swing 8ths, on top vs laid back, back-phrasing, inner clock, 16ths, triplets, 3:2, hemiola, 5/4, 7/8, group starts |
| v-ear | sing it back, leaps, intervals from a note, named chord tone, audiation (bar not played), tensions on demand, 7ths/octave, 9ths |
| v-dyn | cresc/decresc/swell, messa di voce, terraced p/mf/f, accents, phrase arc |
| v-scale | major/pentatonic → modes, blues, harmonic/melodic minor, Locrian, Lydian dominant, whole tone, altered, diminished, mixed up/down scales, arpeggios |
| v-sight | generated 6–8-note lines (minor from L4, leaps to a 5th), with the band, bass clef, jazz lead sheet, chromatic |
| v-vib | delayed, steady, on/off, rate, width, late narrow (jazz), only at phrase ends, opening, straight tone in harmony, even across range |
| v-agility | runs (5-note, 9-note, pentatonic, blues), turns, melisma 60→120 %, bebop lines at 160 |
| v-harmony | interval over a held note, chord-tone over a dyad/triad, a line a 3rd above / a 6th or 3rd below, backing "oo" pad, guide-tone line, middle of three |
| v-inflect | grace, mordents, turn, trill, scoops/falls, blue-note bend, ghost note |
| v-standards | blues head, PD heads, interpreted head, laid-back chorus, ballad, bossa, rhythm changes 160–180, colla voce, AABA chorus, blues call & response |
| v-scat | call & response, motif development, embellish head, approach/enclose, guide tones, landing on chord tones, chromatic approach, bebop accents, tensions, bossa + minor blues, trading 2s/4s |
| v-barry | 6th-diminished scale, diminished moves, chromatic scale with skips, Harris lines (some marked "verify") |
| v-arp2, v-leaps, v-runs, v-quick, v-part, v-style, v-scat2, v-top (Stage C) | dim/aug/half-dim arpeggios; 6ths–10ths, tritones; 16th pentatonic, chromatic runs, blues melisma; quick study (read → vary → improvise); top/lower/middle part from a score; pop/R&B, soul, theatre; scat at 180–220 incl. trading 4s; edge held, top-floor goal |
| v-jazz1, v-impro, v-pop (AUDIT-7) | scat calls, blues head, guide tones on a blues; answers on I–IV–V, pentatonics; mix through the break, strong not pushed, riffs, pop/theatre phrasing |

**Coverage verdict.** Both courses are already broad. Most gaps below are *specific standard forms* that are missing, not whole areas.

---

## 2. Drums: gap table

Sources checked: [S1] to [S16]. RSL and Trinity are taken from the syllabus URLs already in docs/research (re-fetching them was refused or redirected this session; marked "repo source").

| # | Exercise | One-line description | Source | Tier | Axis | Measurable | Impact |
|---|---|---|---|---|---|---|---|
| D1 | **Flam drag** (PAS #30) | flam + drag in one figure, alternating | [S1] | T5 | technique | MIDI kit (flam/drag rule exists) | Med |
| D2 | **Drag paradiddle #1** (PAS #36) | accent, then a drag into a paradiddle | [S1] | T5 | technique | MIDI kit | Med |
| D3 | **Drag paradiddle #2** (PAS #37) | as #1 with two drags | [S1] | T6 | technique | MIDI kit | Med |
| D4 | **Six-stroke roll as a rudiment** (PAS #8) | the R ll rr L roll in its own level, not only as a d-prog 9 fill | [S1] | T4 | technique | MIDI kit / pad | Med |
| D5 | **Open–closed–open rudiment practice** | every rudiment slow → fast → slow, the PAS standard instruction | [S1] (the sheet's header line) | T3–T6 | technique | MIDI kit (IOI curve) | High |
| D6 | **Short-roll sticking combinations** | sticking permutations where some notes become doubles/short rolls (Stick Control's "short roll" sections, as a form) | [S2] | T5–T6 | technique | MIDI kit / pad | Med |
| D7 | **Flam-beat sticking combinations** | sticking permutations with flams on chosen notes ("flam beats", "flam triplets") | [S2] | T6 | technique | MIDI kit | Med |
| D8 | **Reed with rolls** | a syncopation line where long notes become 5-, 7- or 9-stroke rolls | [S3] (blog-level source [?]) | T5 | technique / reading | MIDI kit | Med |
| D9 | **Reed: swing triplet fill-in** | the line on the ride or snare with the triplet gaps filled by the other hand (the Dawson/Reed "triplets" form) | [S3] | T6 | coordination | MIDI kit | High |
| D10 | **Reed: Latin / samba-feet interpretation** | the line read over a Latin foot ostinato | [S3] [?] (common, but no primary source read) | T6 | coordination | MIDI kit | Low |
| D11 | **Partido alto groove** | the 2-bar Brazilian timeline as a kit groove | [S4] [S5] | T5 | grooves/styles | MIDI kit | Med |
| D12 | **Maracatu on the kit** | Pernambuco carnival rhythm adapted to kit | [S5] | T6 | grooves/styles | MIDI kit | Low |
| D13 | **Frevo on the kit** | fast 2/4 Pernambuco style | [S5] | T6 | grooves/styles | MIDI kit | Low |
| D14 | **Samba-reggae / ijexá** | Bahian grooves | [S5] | T5 | grooves/styles | MIDI kit | Low |
| D15 | **Afro-Cuban 6/8 variants (Abakuá/nañigo, Columbia)** | 6/8 styles beyond bembé, told apart by their accompaniment | [S6] (style names only; kit patterns not verified [?]) | T6 | grooves/styles | MIDI kit | Low |
| D16 | **Guaguancó on the kit** | rumba guaguancó adaptation | [S6] (track title only [?]) | T6 | grooves/styles | MIDI kit | Low |
| D17 | **Brushes: jazz waltz** | brush pattern in 3/4 | [S7] (a waltz lesson listed; pattern not read [?]) | T5 | grooves/styles | partly (taps MIDI; sweep neither) | Med |
| D18 | **Brushes: Latin / bossa and backbeat** | brushes on non-swing grooves | [S7] (Hutchinson course scope) | T5 | grooves/styles | partly | Low |
| D19 | **Brushes: staccato sweep** | short, articulated sweep strokes | [S7] (Cameron's *Brushworks* chapter list) | T6 | technique | neither on an e-kit (sweep) | Low |
| D20 | **Melodic soloing on the form** | a solo that states and develops a motif across AABA, outlining the tune | [S8] | T7 | fills & form | MIDI kit (form landings; motif = improvised zone) | High |
| D21 | **Trading over odd meters / Latin vamp solo** | trading 4s in 3/4 or 5/4, or soloing over a clave vamp | [S8] (trading is standard; odd-meter/clave versions [?]) | T7 | fills & form | MIDI kit | Med |
| D22 | **5/4 jazz swing (on the path)** | a measured 5/4 swing level; today it exists only in the name-the-groove game | game `nameGroove` `swing54`; [S9] | T6 | grooves/styles | MIDI kit | Med |
| D23 | **Modern styles as measured levels** | trap, drum & bass, house, afrobeat, dembow, train beat, motown, disco: these exist only as game grooves | in-app library; RSL/Trinity cover rock/pop/urban styles [S10] [S11] | T3–T6 | grooves/styles | MIDI kit | Med |
| D24 | **Cross-stick and rim-shot technique** | snare techniques RSL lists at Grade 5 (with Texas shuffle and 4-way coordination) | [S12] (AMEB spotlight) | T4 | technique | MIDI kit (rim zones, kit-dependent [?]) | Med |
| D25 | **Kit dynamic balance** | hat / ride softer than the backbeat, kick even: a per-limb velocity ratio (today `balance` is L/R hand only) | RSL marking "coordination and balance of the kit" [S12] | T3 | grooves/styles | MIDI kit (velocity per voice) | High |
| D26 | **Groove recall / fill playback as exam tests** | covered by d-ear; listed for the record | [S10] repo source | — | ear | MIDI kit | covered |
| D27 | **Rudiments orchestrated around the kit** | Swiss triplets, flam accents and paradiddle-diddles moved across toms as fills | RSL technical groups (rudiments → fills) [S10] repo source [?] | T5 | fills & form | MIDI kit | Med |

**Checked and NOT gaps** (already in the app): all other 36 PAS rudiments; 4-, 6- and 8-note sticking permutations; Reed rock/funk/jazz/hits/long-short/accent interpretations; Chapin snare, kick, pairs, two lines, fill-ins and four-way; the main Afro-Cuban and Brazilian set (bossa, samba, clave, cascara, cha-cha, bembé, baião, mambo, songo, Mozambique); odd meters from 5/4 to 13/8, metric modulation, polymeter; trading 4s and 8s, solo choruses; ghost notes, accents, cresc/decresc; snare → kit reading to an exam unseen; RSL I&I (develop–solo–return).

---

## 3. Drums: partial gaps

| Area | What exists | What is missing |
|---|---|---|
| PAS 40 | 37 of 40 as levels | #30 flam drag, #36/#37 drag paradiddles; the six-stroke roll only as a d-prog 9 fill and a game pattern |
| PAS practice standard | fixed tempi with ladders | open–closed–open (accelerate–decelerate) rendition [S1] |
| Stick Control forms | single-beat permutations (4/6/8-note) | short-roll and flam-beat combinations [S2] |
| Reed interpretations | 6 forms | rolls on long notes; swing triplet fill-in; orchestration around toms [S3] |
| Chapin | 6 ladders over the swing ride | the same ladders in 3/4 (waltz) [?] (no table of contents verified [S13]); hi-hat foot variants beyond 2&4 / every beat |
| Brushes | 4 swing levels + d-jazz 9, taps only | waltz, Latin/backbeat, staccato sweep; the sweep itself is unmeasurable on an e-kit (self/teacher rating, as RESEARCH-TOP-TIERS §6.3 already says) |
| Brazilian | bossa, samba, baião | partido alto, maracatu, frevo, samba-reggae, ijexá [S5]; STYLE-BRAZIL.md already sourced partido alto |
| Afro-Cuban | 10 styles | the other 6/8 styles, guaguancó, bolero on the kit (bolero exists as a band style, not a drum level) |
| Styles | rock, funk, shuffle, reggae, jazz, Latin, Mizrahi, prog | modern pop/urban/electronic grooves exist only in games (§1.1) |
| Soloing | trading, blues/AABA choruses, develop–solo–return | motif/melody-led soloing [S8]; odd-meter or Latin trading |
| Dynamics | strokes, accents, ghosts, swell, song arc | balance between kit voices inside a groove |

---

## 4. Drums: top 10

1. **D25 Kit dynamic balance.** RSL marks it at every grade, it is cheap to add (`drumAnalyze` already has per-voice velocities), and it is the most audible amateur fault.
2. **D5 Open–closed–open rudiments.** This is PAS's own instruction for all 40, so it is the canonical rudiment test. It is a new goal on existing levels, not new content.
3. **D9 Reed swing triplet fill-in.** It is the core jazz-comping independence form and the bridge between d-synco and d-chapin. The jazz focus makes it high value.
4. **D20 Melodic soloing on the form.** The jazz lean needs it. Today the solos are measured only by landings and "enough hits", so a motif-and-form solo adds musical depth.
5. **D1–D3 Flam drag, drag paradiddles #1 and #2.** These complete the PAS 40, a claim the owner can make in marketing. The flam/drag rule already exists.
6. **D4 Six-stroke roll as a rudiment.** It is the PAS #8 gap, it is widely used (gospel and fusion fills), and it needs a rudiment level before the d-prog 9 fill.
7. **D23 Modern styles as measured levels.** The grooves already exist in the game library. Promoting trap, drum & bass, afrobeat and motown widens the pop on-ramp the positioning wants.
8. **D11 Partido alto.** It is the most-taught Brazilian kit groove missing, and its timeline is already sourced in STYLE-BRAZIL.md.
9. **D6/D7 Short-roll and flam-beat sticking combinations.** These are the other half of the Stick Control forms, generated from permutations as d-stick already does.
10. **D22 5/4 jazz swing on the path.** It already exists in a game, and odd-meter jazz is part of the jazz/prog positioning.

---

## 5. Voice: gap table

Sources: [S14] to [S24].

| # | Exercise | One-line description | Source | Tier | Axis | Measurable | Impact |
|---|---|---|---|---|---|---|---|
| V1 | **Harmony by ear to a new line (RSL "Harmony Vocals")** | the app sings a line (roots / chord tones); you harmonise a diatonic 3rd or 4th above, by ear, same rhythm | [S14] RSL Vocals guide (G4+ ear test) | T3–T5 | harmony | mic pitch | High |
| V2 | **Rounds / canons** | sing a melody while the app sings it offset by a bar (2, then 3 voices) | common choral practice [?] (Berkowitz lists duets [S15]; no source read names canons) | T2–T4 | harmony | mic pitch | Med |
| V3 | **Two-part sight-singing (duets)** | read one line of a duet while the app plays the other | [S15] (Berkowitz chapter "Duets") | T4–T6 | reading | mic pitch | Med |
| V4 | **Sing-and-play / sing over an independent part** | sing a line against a different played line (not the melody) | [S15] ("Sing and Play") | T5 | harmony / reading | mic pitch | Low |
| V5 | **Longer, wider sight-singing lines** | 8–16-bar lines with 6th/7th leaps, compound meter and modulation; today 6–8 notes, leaps up to a 5th | ABRSM and Trinity sight-singing tests [S16] [S17]; levels from those syllabuses [?] | T5–T7 | reading | mic pitch | High |
| V6 | **Rhythm reading for singers** | read a rhythm on one pitch or spoken syllables with the click | Berkowitz "Rhythm" chapter [S15]; RSL rhythmic recall [S14] | T1–T4 | reading / time | mic onset/level | Med |
| V7 | **Vocal bass line (walking)** | sing a walking bass line over changes | [S18] (Stoloff chapter "vocal bass lines") | T5–T6 | improv / harmony | mic pitch | High |
| V8 | **Vocal drum articulations / grooves** | rhythmic syllable grooves (vocal percussion) | [S18] | T3–T5 | time | mic onset/level | Low |
| V9 | **Spoken (unpitched) scat call and response** | rhythm-only scat phrases echoed before pitch is added | [S19] (Stoloff, Berklee article) | T1–T2 | improv / time | mic onset/level | Med |
| V10 | **Sing-along riff patterns in Latin and hip-hop feels** | scat over chord patterns in non-swing styles | [S18] (audio scope) | T4–T6 | improv | mic pitch | Low |
| V11 | **Vocalese** | words set to a recorded instrumental solo | [S20] (definition) | T6–T7 | improv / time | mic pitch | Low (copyright: PD or own solos only, see us-copyright-law) |
| V12 | **Estill onset/offset forms (glottal, smooth, aspirate)** | the same note started three ways | [S21] (onset figure, three onset types) | T2 | range / technique | neither reliably [?] (the onset slope may be measurable; unverified) | Low |
| V13 | **Estill voice-quality studies (speech, falsetto, sob, twang, opera, belting)** | the same phrase in each quality | [S21] | T4–T6 | range | neither (timbre); pitch only | Low |
| V14 | **CVT mode work (neutral, curbing, overdrive, edge)** | phrases in each mode | [S22] | T4–T6 | range | neither (no verified mode classifier) | Low |
| V15 | **SOVT beyond the hold** | lip trill / straw on slides and 5-note scales (today: one held note, 2102) | [S23] (research on straw and lip trill) | T0–T2 | range | mic pitch (trills are pitched) | Med |
| V16 | **Bridging scales on "nay"/"mum"** | 5-note scales up through the passaggio on a bright vowel | [S24] (teacher blogs; SLS-specific claims unverified [?]) | T2–T4 | range | mic pitch | Med |
| V17 | **Staccato arpeggios** | 1-3-5-8-5-3-1 detached (today staccato is on a repeated note only) | common warm-up [?]; RSL arpeggio group [S14] | T2–T3 | range / pitch | mic pitch + onset | Med |
| V18 | **Interval sequences as RSL sets them** | 1→M7, 1→m7, 1→8→1 and 1→M3, 1→m3→1 to a click | [S14] (G8 Group C) | T5–T6 | pitch | mic pitch | covered in content (v-ear, v-leaps); not as a timed sequence → Low |
| V19 | **Unaccompanied folk song / Vaccai option** | Trinity technical-work options | [S17] | T3–T5 | pitch | mic pitch | covered (1305) / Vaccai = PD exercises [?] → Low |
| V20 | **Trinity "musical knowledge" / improvisation on a stylistic stimulus** | improvise on a given style stimulus | [S17] | T4–T6 | improv | mic pitch | partly covered (v-impro, v-quick) → Low |
| V21 | **Scat over a modal vamp** | scat over a long Dorian/Mixolydian vamp | [?] (standard practice; no source read) | T5 | improv | mic pitch | Med |
| V22 | **Pitch matching across timbres / octaves** | match a note given by a low male voice, noise-rich tone, or a guitar | [?] (no canonical source read) | T0–T1 | pitch | mic pitch | Low |

**Checked and NOT gaps:** scales and modes incl. chromatic; dim7 arpeggios (RSL G8 Group B); backing vocals in three parts (RSL Group D ≈ v-part, 1703); stylistic study + quick study (v-style, v-quick: read 4 bars → vary → improvise, matching RSL QSP); melodic recall (v-ear sing it back, v-first echo); breath holds and plans; messa di voce; sirens; range without extremes; vibrato control; swing/back-phrasing/laid-back; trading 4s; unaccompanied song from memory; degree-number sight-singing direction (no movable do anywhere in the code; `solf` has 0 hits).

---

## 6. Voice: partial gaps

| Area | What exists | What is missing |
|---|---|---|
| Harmony | interval over held notes; a written line a 3rd above / 6th or 3rd below; pads; guide tones; 3-part middle | **harmonising by ear on a new line with lyrics** (RSL), rounds/canons, duets from the page |
| Sight-singing | 6–8-note diatonic lines, leaps up to a 5th, minor, chromatic, bass clef, band, lead sheet | longer lines, 6th/7th leaps, compound meter, modulation; rhythm-only reading |
| Scat | pitched call & response through tensions at 220 | the spoken-rhythm stage before pitch (Stoloff), vocal bass lines, non-swing scat patterns, modal vamps |
| Technique warm-ups | hold with drone, one SOVT hold, glides, siren, staccato on one note | SOVT on slides/scales, staccato arpeggios, bridging 5-note scales; the onset types (measurement unverified) |
| Voice qualities | mix through the break, "strong not pushed", pop/theatre phrasing | named quality studies (Estill/CVT) are not measurable by pitch; keep them out until a timbre measure exists |
| Time | rich (v-time 14 levels) | sung rhythm reading from notation; the vocal-percussion grooves |

---

## 7. Voice: top 10

1. **V1 Harmony by ear (RSL Harmony Vocals).** It is an exam test from G4, measured by mic pitch, and it reuses the harmony-line grader with an unseen line.
2. **V5 Longer, wider sight-singing.** The sight generator stops at 8 notes and a 5th, which is far below the G6–8 tests. It is the clearest level ceiling on the reading axis.
3. **V7 Walking bass line, sung.** It is a Stoloff chapter that teaches chord roots and form, it is pitch-measurable, and it fits the jazz/Harris direction.
4. **V2 Rounds / canons.** This is the first independent part-singing step (between the held-note harmony and the written 3rd above) and it is pitch-measurable. Its source is not verified [?].
5. **V3 Duets from the page.** Berkowitz gives duets a whole chapter, and they bridge v-sight and v-part.
6. **V9 Spoken scat call and response.** Stoloff starts scat on unpitched rhythm. This lowers the scat entry and serves the time-first rule ("Singing: timing first"). It is measured by mic onsets.
7. **V6 Rhythm reading for singers.** It is a Berkowitz chapter and an RSL rhythmic-recall cousin. The measure is onset timing, which already exists for drums on the mic.
8. **V15 SOVT on slides and scales.** It is research-backed (straw and lip trill showed equal benefit in a small 2025 trial [S23]) and safe for beginners. It extends 2102.
9. **V17 Staccato arpeggios.** This standard warm-up combines onset control with pitch, without the measurement uncertainty of Estill onsets.
10. **V16 Bridging 5-note scales through the passaggio.** It complements the siren (801) and 802 with a scale form. SLS-specific claims are unverified, so present it only as a generic exercise.

Not recommended without a new measure: V12–V14 (Estill/CVT qualities and modes), since a pitch tracker cannot grade them, and the owner's rule is "only measured practice counts".

---

## 8. Uncertain items (owner / teacher checks)

- **[?] Chapin in 3/4:** no table of contents was verified, only the title "Coordinated Independence as Applied to Jazz and Be-Bop" [S13].
- **[?] Reed interpretations:** the sources are practice blogs plus a reference to a 1999 Drum Magazine article on Dawson's 40+ interpretations [S3]. The forms are widely taught, but no primary source was read.
- **[?] Afro-Cuban 6/8 variants, guaguancó, maracatu, frevo, samba-reggae:** the style names are verified. **No kit pattern was verified**, so they need the owner's teacher, as d-latin 8–10 already do.
- **[?] Rounds/canons, scat on a modal vamp, staccato arpeggios, timbre matching:** standard practice, but no canonical source was read this session.
- **[?] ABRSM drum kit (2024):** a syllabus exists (pieces books from 2024 [S9]), but its technical/aural components were not found. Worth a follow-up read: it is the newest board.
- **[?] Cross-stick/rim-shot measurement:** depends on the kit's rim zones and note map.
- **[?] SLS:** only teacher blogs were found. SLS-certified claims are not verified.

---

## 9. Sources

- [S1] PAS International Drum Rudiments sheet (40 rudiments; "open (slow) to close (fast) to open (slow)"): https://pas.org/wp-content/uploads/2024/04/pas-rudiments.pdf · https://pas.org/rudiments/
- [S2] Stick Control contents (single beat combinations, triplets, short roll combinations, flam beats, flam triplets, short roll progressions): https://content.alfred.com/catpages/00-32749.pdf · https://www.alfred.com/stick-control/p/00-32749/
- [S3] Reed interpretations (triplet fill-in, rolls on long notes, comping; Dawson): https://cruiseshipdrummer.com/reed-interpretations/ · https://cruiseshipdrummer.com/?p=2265 · https://pdxdrummer.blogspot.com/search/label/Ted%20Reed
- [S4] Partido alto grooves: https://cruiseshipdrummer.com/2025/04/16/partido-alto-grooves/ ; see also docs/research/STYLE-BRAZIL.md §2.2
- [S5] Brazilian kit styles (samba, partido alto, bossa, baião, maracatu, frevo; samba-reggae, ijexá): https://content.alfred.com/catpages/01-ADV13016.pdf · https://hudsonmusic.com/product/the-brazilian-groove-book · https://www.halleonard.com/product/6620170/maracatu-for-drumset-and-percussion
- [S6] Afro-Cuban 6/8 styles (Abakuá, Columbia, bembé); Uribe: https://www.clark.edu/about/arts-events/music/jazz_festival/documents/latinpercussionclinicfernandez2020.pdf · https://koramusic.app/release/ed-uribe/afro-cuban-percussion-drum-set-includes-the-rhythm-section-parts-for-bass-piano-guitar-horns-strings
- [S7] Brushes (Cameron *Brushworks* chapters; Berklee 32 patterns; Hutchinson course): https://www.prestoclassical.co.uk/sheet-music/products/7207642--clayton-cameron-brushworks · https://www.halleonard.com/product/50449459/mastering-the-art-of-brushes-2nd-edition · https://www.openstudiojazz.com/courses/jazz-brushes-for-beginners/
- [S8] Melodic soloing / trading (Roach): https://haredrums.blogspot.com/2011/09/max-roach-melodic-architecture-and.html · https://hudsonmusic.com/wp-content/uploads/trading-sample.pdf
- [S9] ABRSM Drum Kit from 2024: https://boosey.com/shop/prod/ABRSM-Drum-Kit-Exam-Pieces-Grade-8-from-2024/2607837
- [S10] RSL Drums syllabus (repo source, not re-fetched): https://cloud.rslawards.com/file/download/RockschoolDrums2012SyllabusNEW.pdf
- [S11] Trinity Rock & Pop Drums (repo source): https://trinityrock.trinitycollege.co.uk/instruments/drums/grade5
- [S12] AMEB spotlight on Rockschool Drums (Grade 5: cross stick, rim shot, Texas shuffle, four-way; kit balance): https://www.utas.edu.au/australian-music-examinations-board/ameb-news-and-events/ameb/spotlights/spotlight-on-rockschool-drums-syllabus
- [S13] Chapin, *Advanced Techniques for the Modern Drummer* (1948): https://hudsonmusic.com/wp-content/uploads/alfredadvancedtechniques-sample.pdf
- [S14] RSL Vocals Syllabus Guide 2020 (technical groups A–E; G8 chromatic scale, dim7 arpeggio, interval sequences, 3-part backing vocals, stylistic study; ear tests: melodic recall, rhythmic recall, harmony vocals; QSP = 4 bars + variation + free improvisation): https://www.newschool.ie/wp-content/uploads/2020/11/RSL_Vocals_Syllabus_Guide_05May2020.pdf · https://www.rslawards.com/products/vocals-grade-8/
- [S15] Berkowitz, *A New Approach to Sight Singing* (chapters: Melodies, Rhythm, Duets, Sing and Play): https://journals.ou.edu/jmtp/article/download/481/1018/1012
- [S16] ABRSM Singing (unaccompanied traditional song; sight-singing; aural): https://www.newschool.ie/wp-content/uploads/2018/08/Your-Guide-to-ABRSM-Music-Exams.pdf
- [S17] Trinity Singing at a glance (technical work: exercises / Vaccai / unaccompanied folk song; supporting tests: sight reading, aural, improvisation, musical knowledge): https://www.trinitycollege.com/qualifications/music/grade-exams/singing/exams-at-a-glance
- [S18] Stoloff, *Scat!* contents (rhythmic and melodic considerations, vocal bass lines, vocal drum articulations, sing-along patterns): https://singers.com/shop/Scat-Vocal-Improvisation-Techniques/ · https://www.halleonard.com/product/14028921/scat-vocal-improvisation-techniques
- [S19] Stoloff, "Scatting Without Fear" (Berklee): https://berklee.edu/node/2280366
- [S20] Vocalese: https://en.wikipedia.org/wiki/Vocalese
- [S21] Estill Voice Training (13 figures, 6 qualities, siren): https://en.wikipedia.org/wiki/Estill_Voice_Training
- [S22] CVT vocal modes: https://cvtresearch.com/vocal-modes/general/
- [S23] SOVT research (straw vs lip trill; intraoral pressure order): https://voicefoundation.org/view/2025-abstracts/entry/3014/ · https://pmc.ncbi.nlm.nih.gov/articles/PMC4970513
- [S24] Bridging exercises (teacher blogs, unverified for SLS): https://beemusicstudios.com/tag/speech-level-singing
