# Research: how others divide musical skill, and whether the skill map holds up (2026-11-29)

**Question.** Does the taxonomy in AUDIT-SKILL-MAP.md §3 match how music is taught, practised and assessed? The piano version has 8 axes plus Repertoire: Technique, Touch, Time, Harmony & voicings, Comping, Solo piano, Improvisation, By ear, Reading.

**Short answer.** Yes, with five changes (§6). The proposal's core matches every exam board and app checked: technique, repertoire, reading and ear. Its jazz axes follow the jazz sources: voicings, comping and lines are kept apart. Time as its own axis has strong support outside the exam boards. Three changes are needed to fit the sources and the app's own spec:
- Theory needs a visible home.
- "With the band" should be a condition on takes, not an axis.
- Improvisation must be reconciled with SPEC-HOLISTIC-2 §1.10.

**Method.** Web research (sources in §8), plus the repo's SPEC-HOLISTIC-2 §1.10 and `rating.ts` DOMAINS. Quotes are under 15 words. **[U]** marks a claim I could not verify from a primary source.

---

## 1. Source × skill areas, mapped onto the proposed axes

Columns are the proposed piano axes. A cell names what the source calls the area. "—" means the source has no such area. "(in perf.)" means it is judged inside the piece performance, not as its own component.

| Source | Technique | Touch | Time | Harmony & voicings | Comping | Solo piano | Improv | By ear | Reading | Repertoire | Not on the map |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **RCM** Certificate (piano) | Technical requirements + etudes | (in perf.) | (in perf.) | — | — | — | — | Ear tests | Sight reading | Repertoire | **Theory co-requisite exam from Level 5** |
| **ABRSM** Practical grades | Scales & arpeggios (21/150 on the string scheme; piano weights may differ **[U]**) | (in perf.) | (in perf.) | — | — | — | — | Aural (18) | Sight-reading (21) | 3 pieces (30 each) | — |
| **ABRSM** Performance Grades | — | "Performance as a whole" mark | (in perf.) | — | — | — | — | — | — | 4 pieces | Overall performance |
| **ABRSM Jazz** piano (Gr 1–5 practical; Gr 6–8 now Performance Grades) | Jazz scales, arpeggios, broken chords | (in perf.) | Tunes with backing track / rhythm section | — | — | List C solo tunes | Every tune includes improvisation | Quick study: reproduce by ear + improvise | Quick study: at sight (alternative) | Tunes from blues / standards / contemporary lists | **Playing with a band (backing)** |
| **LCM Jazz** piano | Technical work | — | — | — | — | — | Creative response test | Aural tests | — (none in grades) | Performance (3 pieces) | **Musical awareness** (discussion) |
| **RSL Rockschool** (keys / bass / drums) | Technical exercises (drums: rudiments, sticking, fills) | — | (in perf.) | — | — | — | Improvisation & interpretation (alternative to sight reading) | Ear tests (drums: fill playback, groove recall) | Sight reading (Debut–5), quick study piece (6–8) | 3 performance pieces | **General musicianship questions** (5) |
| **Trinity** Rock & Pop | Technical Focus song | — | — | — | — | — | Session skills: Improvising (choice) | Session skills: Playback (choice) | — | Songs 1–2 (own composition allowed) | Session skills in a style |
| **Berklee** core | Performance core (principal instrument) | — | — | Harmony | — | — | — | Ear training | — | — | **Ensemble**, arranging, technology |
| **Open Studio** (own help centre) | Technique | — | **Rhythm** | Voicings | (courses: comping) | (course: Elements of Solo Piano) | Improvisation | Ear training | — | (tune-based courses) | — |
| **Levine**, *Jazz Piano Book* | Ch. 11 Practicing scales | — | — | Ch. 3–8, 12–16, 19 voicings | **Ch. 21 Comping (own chapter)** | **Ch. 17 Stride and Bud Powell voicings** | Ch. 9–10, 15, 18 scales for playing | — | — | — | Ch. 20 Salsa and Latin jazz (style) |
| **Coker** schedule (Aebersold handbook) | Scales and patterns | — | "Special disciplines": time-feel, fast tempos | — | — | — | Pattern application, improvisation exercise | Transcribed solo | — | Slow melody, learn a tune | **Play-along rhythm section** |
| **Aebersold** handbook | Scales, chords | — | Rhythm (an "ingredient") | Harmony | — | — | Imagination; memorised changes give "courage" | Listening, transcribing | — | Songs to memorise | **Memory; a rhythm section** |
| **Barry Harris** (repo: BARRY-HARRIS-THEORY.md) | Scale exercises (thirds, triads, arpeggios) | — | — | 6th-diminished chords and their movement | — | — | Line rules (half steps, related dominants) | — | — | — | — |
| **JALC** Essentially Ellington (band rubric) | Basic musicianship / technique | Dynamics, tone (inside basic musicianship) | **Rhythm section category**: groove, pulse, swing | — | Rhythm section reacting to soloists | — | Soloing / improvisation | — | — | — | **Soulfulness, interpretation** |
| **Dalcroze** | — | — | **Eurhythmics (rhythm through the body)** | — | — | — | Improvisation | Solfège | — | — | — |
| **Gordon** MLT | — | — | Rhythm patterns (taught apart from tonal) | Tonal patterns | — | — | Creativity / improvisation (inference) | Aural/oral (first level) | Symbolic association | — | Theoretical understanding |
| **NCAS** (US) | Perform | Perform: interpret | — | — | — | — | **Create** | Respond | Perform | Perform: select | Connect |
| **Melodics** | — | — | Every note scored early / perfect / late | — | — | — | — | — | — | Lessons | Stages (15 per instrument) |
| **Yousician** | Guitar melody/lead theme; piano Classical and Pop themes | — | Rhythm exercises | Chords themes | Chord/rhythm (guitar) | — | — | — | (notation modes) | Songs | **Knowledge theme (theory)** |
| **Simply Piano** | Soloist path ("polishing your technique") | — | — | Chords path | Chords path: accompanying songs | — | — | — | — | Songs | Two paths only |
| **flowkey / Skoove** | Courses | — | — | Chords course | — | — | Improvisation course | — | Music reading course | Songs by genre | Theory (Skoove) |
| **Pianote** Method (10 levels) | Technique | — | — | Chords | — | — | Level 10: improvisation | Theory & ear-training strand | Levels 5–7: sight-reading | Level 10: repertoire | **Level 9: composition and songwriting** |
| **Fender Play** | Skills courses | — | — | Chords | — | — | — | — | — | Songs, riffs | Genre paths |
| **Drumeo** Method (10 levels) | Rudiments, Moeller, foot technique | — | — | — | — | — | Odd time and improvisation | Theory & ear (L2) | Reading (L2) | — | Grooves, independence, styles |
| **EarMaster** | — | — | Rhythm dictation, reading, clap-back | Chords, inversions, progressions, cadences | — | — | — | Intervals, melodic dictation, sing-back | Sight-singing, rhythm reading | — | Jazz workshops |
| **Duolingo Music** | — | — | Rhythm | — | — | — | — | — | Note names and positions | Familiar songs | — |
| **ABRSM Singing** | Scales & arpeggios | — | — | — | — | — | — | Aural | Sight-singing | Songs; **unaccompanied traditional song** | — |
| **Yousician voice** | Breathing, resonance | Tone | Rhythm | Harmony | — | — | — | Ear training | Solfège | Songs | Performance |

**What the table shows.**
1. **There is a universal core:**
   - Technique: every board and most apps.
   - Repertoire: every board.
   - Reading: RCM, ABRSM, RSL, apps.
   - Ear: every board except Trinity, where Playback stands in.

   The proposal has all four.
2. **The jazz axes come only from jazz sources**: Harmony & voicings, Comping and Improvisation. Levine gives Comping its own chapter, apart from the voicing chapters. Harris splits harmony from lines. Open Studio splits voicings, improvisation and rhythm. So the proposed split is the jazz-pedagogy split.
3. **Boards put improvisation and by-ear playing side by side.** Trinity offers "Improvising or Playback". ABRSM jazz quick study asks for "reproduce by ear … and improvise a response". RSL offers improvisation as the alternative to sight reading. This supports keeping By ear and Improvisation as separate, performed axes.

---

## 2. What the proposal has that others lack, and whether that is justified

| Proposed axis | Who else has it as its own area | Verdict |
|---|---|---|
| **Time** | Open Studio (Rhythm is one of 5 core skills), Dalcroze (eurhythmics is one of 3 branches), Gordon (rhythm taught apart from tonal), JALC (rhythm section category), Melodics (timing on every note). The boards fold it into piece marks. | **Justified, and among the strongest axes.** Boards fold it in because an examiner hears it inside the piece. The app measures every onset, so it can report time apart, as Melodics does. It must have its own source (timing statistics), never "× best axis". |
| **Touch** | Nobody, as an area. ABRSM's "performance as a whole" and JALC's basic musicianship include dynamics and tone. | **Justified on piano only, with a caveat.** MIDI velocity makes it measurable, which an examiner's ear does not need. Over the mic it is not measurable, so with mic input it must show "unmeasured", not low. On guitar and bass it stays inside Technique (agreed). |
| **Solo piano** | Levine ch. 17 (stride and Bud Powell voicings); Open Studio course "Elements of Solo Piano"; ABRSM jazz List C solo tunes | **Justified for jazz piano.** It is a recognised performance mode (melody + LH, stride). For the pop on-ramp, its early tiers (LH patterns under a melody) are what Simply Piano calls the Chords path, so keep its tiers starting at T0. |
| **Comping as its own axis** | Levine ch. 21; Open Studio live classes; Simply Piano Chords path ("accompanying songs"); Yousician guitar chord/rhythm; JALC (the rhythm section adjusts to soloists) | **Justified.** Every jazz source and two pop apps separate accompanying from melody. |
| **Separate Harmony & voicings and Comping** | Levine (voicing chapters vs comping chapter); Open Studio (Voicings vs comping courses) | **Justified.** The test that separates them is rhythm and placement. |
| **Repertoire outside rank** | Boards *grade* repertoire. Melodics and Duolingo treat songs as content, not skill. | **Justified for this app.** Boards grade *performance quality* of prepared pieces. The app cannot judge that, and memorised items say little about transfer (SPEC-HOLISTIC-2 §1.10). A visible count plus hardest card keeps the value boards place on it. |

---

## 3. What others have that the proposal lacks

| Candidate | Who has it | In the app today? | Recommendation |
|---|---|---|---|
| **Theory / knowledge** | RCM theory co-requisite from Level 5; Berklee Harmony; RSL general musicianship questions; LCM musical awareness; Yousician Knowledge theme; Gordon theoretical understanding | Ear course `reading` domain holds notes + theory + sight + dictation together (`rating.ts:34`) | **Give theory its own Ear & theory axis.** Do not add it to the instrument maps: Harmony & voicings is applied theory there. Today theory is invisible inside "Reading". |
| **Ensemble / play-along** | Berklee ensemble; JALC rhythm section; ABRSM jazz backing tracks / rhythm section; Coker and Aebersold (a rhythm section to practise with); Trinity session skills | Band takes exist (style blocks, comping) | **Make it a condition, not an axis.** Tag takes as "with band" and let Time and Comping require some band takes per tier. An axis would duplicate Time and Comping, and no board marks ensemble apart in a solo exam. |
| **Memory** | Aebersold (memory is "a key process"); boards do not assess it | Spec has `repertoire-memory`; Ear has a Memory domain | **Keep memory inside Repertoire (instruments) and inside Melody (Ear dictation span).** No board treats memory as a skill area. Drop "Memory" as an Ear radar axis and fold sequences/form into Melody and Theory. |
| **Creativity / composition** | NCAS Create; Pianote level 9; Trinity (own composition as a song); LCM creative response | Composition is coverage-only (§1.10) | **Keep it as coverage.** Improvisation is the measurable form of creating. Composition cannot be graded by MIDI. |
| **Musicianship / expression** | ABRSM "performance as a whole"; JALC soulfulness, interpretation | Touch (partly) | **No axis.** It cannot be measured by machine. Touch covers the measurable part (dynamics, balance, articulation). |
| **Style / feel** | Trinity (styles in session skills); Levine ch. 20 (Latin); Fender genre paths; JALC style inside soloing | Style focus (main + 2 styles) | **No axis; style is a lens over the axes.** Swing and straight feel live in Time (swing ratio is a timing statistic). Style families stay in Comping and Grooves. |
| **Transcription** | Coker schedule (15 of 75 min); Aebersold; JazzAdvice; Galper ("all practicing is ear training") | By ear (phrase play-back) | **Put it in By ear's upper tiers:** longer phrases → a solo chorus → a written-out transcription. It is the same skill at a larger scale. Learned solos go to Repertoire. |
| **Quick study** (short prep, then play) | RSL Gr 6–8; ABRSM jazz | Reading | Treat it as a Reading tier type (prep time, then play), not a new axis. |

---

## 4. Naming

| Concept | English names musicians use | Hebrew | Hebrew status |
|---|---|---|---|
| Technique | technique, technical work | טכניקה | Standard |
| Touch | touch, dynamics, tone | מגע / דינמיקה | Common usage **[U]** (no source found). "מגע" is the pianists' word; "דינמיקה" is narrower |
| Time | time, time-feel, rhythm, groove | זמן / קצב | "קצב" appears in the Ministry of Education guide and in Rimon course names ("פיתוח שמיעה ריתמי"). "זמן" for time-feel is jazz slang **[U]** |
| Harmony & voicings | voicings, harmony | הרמוניה; for voicings: "פריסות" or "וויסינג" | "הרמוניה" is standard. The Hebrew for voicing is **[U]**: no written source found. Keep "הרמוניה וקולות" or test with musicians |
| Comping | comping, accompaniment, rhythm guitar | ליווי | "ליווי" is verified in the MoE jazz guide ("soloist over accompaniment"). "קומפינג" is the transliteration players say, but I found no written Hebrew source **[U]** |
| Rhythm section | rhythm section | חטיבת קצב | Verified (MoE jazz guide) |
| Walking bass | walking bass | בס מהלך | Verified (MoE jazz guide) |
| Solo piano | solo piano | פסנתר סולו | **[U]** |
| Chord-melody | chord-melody, chord solo | צ'ורד-מלודי | **[U]**: no Hebrew source found. Safer: "מלודיה ואקורדים" plus the English term |
| Improvisation | improvisation, soloing | אלתור | Verified (MoE guide, Rimon) |
| By ear | by ear, playback, transcription | משמיעה; ear training = פיתוח שמיעה | "פיתוח שמיעה" is verified (Rimon, MoE). "משמיעה" (play by ear) is natural Hebrew **[U]** |
| Reading | sight-reading, reading, quick study | קריאה / קריאה מהדף | "קריאה ממבט ראשון" was not verified; "קריאת ראייה" appears only on a machine-translated site **[U]**. Keep "קריאה" |
| Repertoire | repertoire, tunes, standards | רפרטואר, סטנדרטים | Verified (MoE guide) |
| Ensemble | ensemble, band | הרכב | Verified (MoE guide) |

**Naming changes.**
- "Comping" in English is right for jazz but opaque on the pop on-ramp. Show **"Comping / accompaniment"** in English, with "ליווי" in Hebrew.
- Rename guitar "Rhythm & groove" to **Comping** (its content is comping), and put Time beside it.

---

## 5. Measurement kinds

- **Speed tier** = notes per second at the target tempo (`itemTier`).
- **Content tier** = the item's T from its material at a fixed tempo, ranked by the §1.7 test.
- **Accuracy** = clean share of fresh takes.
- **Timing stats** = onset error, spread (`ewma.cv`), swing ratio, drift.

An axis shows one rank (a tier). Accuracy and timing are the *pass rule* inside a tier, never a second unit on the same row (fixes F6).

---

## 6. Recommended taxonomy

### Piano / keys: 9 axes + Repertoire

| Axis (en / he) | One line | Rank by | Pass rule inside a tier |
|---|---|---|---|
| Technique / טכניקה | Scales, arpeggios, independence, octaves at speed | **Speed tier**; rank = 2nd-best of its sub-areas (§1.10) | Accuracy + timing |
| Touch / מגע | Dynamics, balance, articulation, voicing the top, pedal | Content tier | Velocity / articulation goals; **MIDI only**, mic shows unmeasured |
| Time / זמן | Pulse, subdivision, swing feel, meters, polyrhythm, steadiness with and without click | Content tier (k-rhythm, k-odd, sparse-click levels) | **Timing stats** at the tier's tolerance; course takes feed current form |
| Harmony & voicings / הרמוניה וקולות | Building and connecting chords, from triads to rootless, drop 2, 6th-diminished, reharm | Content tier, fixed tempo | Chord accuracy |
| Comping / ליווי | Voicings in rhythm behind a melody or soloist, style figures, free comping | Content tier | Chord accuracy + **placement** stats; ≥ 1 band take per tier |
| Solo piano / פסנתר סולו | Both hands alone: LH patterns, melody + LH, stride, textures | Content tier | Accuracy + both hands' timing |
| Improvisation / אלתור | Lines over changes from rules and vocabulary, on unseen changes | Content tier of **transfer** items (unseen changes, generated lines) | Rule checks (chord tones on beats, line rules) |
| By ear / משמיעה | Hear and play back, from short phrases to transcribed choruses | Content tier (phrase length and difficulty) | Accuracy of fresh takes, **this course only** |
| Reading / קריאה | At sight and quick study | Content tier (reading grade) | Accuracy of fresh takes, this course only |
| Repertoire / רפרטואר (beside rank) | Tunes, pieces, pop, licks, learned solos kept up | Count + hardest card | Cold memory step + FSRS |

### Guitar: 8 axes + Repertoire
Technique (+ scales, arpeggios, picking, legato; also touch) · **Time** (its own axis, as on piano) · Harmony & voicings · **Comping** (replaces "Rhythm & groove") · Chord-melody / צ'ורד-מלודי · Improvisation (lines only) · By ear · Reading · Repertoire. The rank and pass rules are the same as piano; there is no Touch axis.

### Bass: 6 axes + Repertoire

| Axis | One line | Rank by | Pass rule |
|---|---|---|---|
| Technique | Plucking, fretting, scales, shifting, slap | Speed tier on the **bass** table | Accuracy + timing |
| Time & groove / זמן וגרוב | Pocket, feels, styles, meters | Content tier | **Timing stats** (microtiming against the kit; fitness of `bassAnalyze` data unverified) |
| Lines & harmony / קווים והרמוניה | Chord tones, walking (בס מהלך), form | Content tier, fixed tempo | Note accuracy on beats |
| Improvisation | Fills, solos, lines over changes | Content tier (transfer items) | Rule checks |
| By ear | Play back bass lines and phrases | Content tier | Accuracy, this course |
| Reading | At sight | Content tier | Accuracy, this course |

### Drums: 6 axes + Repertoire

| Axis | One line | Rank by | Pass rule |
|---|---|---|---|
| Rudiments / רודימנטים | Strokes, rolls, rudiment families, brushes | **Rudiment-family content tier** + speed within a family (RESEARCH-TOP-TIERS §6.3) | Accuracy + evenness |
| Coordination / תיאום | Four-limb independence | Content tier | Accuracy + timing |
| Grooves & styles / גרובים וסגנונות | Grooves, feels, styles, meters; time is folded in (§1.10) | Content tier | **Timing stats** |
| Fills & form / מעברים וצורה | Fills, set-ups, kicks, soloing over a form | Content tier | Placement against the form |
| By ear / משמיעה | Groove recall, fill playback (as RSL's ear tests) | Content tier | Accuracy, this course |
| Reading / קריאה | Rhythms and charts at sight | Content tier | Accuracy, this course |

Drums is the one instrument without a separate Time axis. That matches the spec and RSL, but it is a choice: see Q3.

### Voice: 6 axes + Repertoire

| Axis | One line | Rank by | Pass rule |
|---|---|---|---|
| Pitch / גובה | Intonation on melodies and intervals | Content tier | Cents (60¢ pass, `singing-timing-first`) |
| Time / זמן | Placement and pulse in sung items | Content tier | Loose timing grade |
| Range & agility / מנעד וגמישות | Comfortable tessitura, runs, leaps (never extremes) | Content tier | Pitch accuracy at the range or speed |
| Harmony / הרמוניה | Holding a part against others | Content tier | Pitch accuracy against the part |
| Reading / קריאה | Sight-singing (ABRSM, EarMaster) | Content tier | Accuracy, this course |
| Improvisation / אלתור (with jazz focus) | Scat over changes | Content tier | Rule checks |

Breath, resonance, tone and diction stay hint-only and coverage only (§1.10). Yousician teaches them, but the mic cannot grade them reliably.

### Ear & theory: 5 axes (+ Improvisation with jazz focus)

| Axis | One line | Rank by | Pass rule |
|---|---|---|---|
| Melody / מלודיה | Degrees, intervals, melodic dictation and memory span | Elo / content | Accuracy (+ speed, `sound-and-voice-direction`) |
| Harmony / הרמוניה | Chord quality, inversions, cadences, progressions, modes | Elo / content | Accuracy |
| Rhythm & time / קצב | Rhythm dictation, reading, tapping, meter | Elo / content | Accuracy + timing stats |
| Reading / קריאה | Notes, sight-singing, dictation to notation | Elo / content | Accuracy |
| Theory / תאוריה | Spelling, keys, functions, form | Elo / content | Accuracy |

This follows EarMaster's topics, Berklee's ear-training / harmony split and RCM's separate theory exam. It removes "Memory" (sequences go to Melody, form to Theory) and "Expression" (transpose goes to Melody).

---

## 7. Open questions for the owner

| # | Question | Recommendation |
|---|---|---|
| Q1 | SPEC-HOLISTIC-2 §1.10 makes free improvisation, trading 4s and the improvisation story ladder **coverage only**. Audit decision 6 feeds the improvisation block's `improvBest` into the Improvisation axis. Which wins? | **Rank only from transfer items** (unseen changes, rule-checked lines), as §1.10 says. Show `improvBest` as Improvisation's **current form**, so a daily improviser never reads "Not started", without letting free play raise rank. |
| Q2 | The map's sections and the spec's areas (§1.10: scales, arpeggios, independence, harmony/voicing, line-jazz, reading, rhythm/time) are two taxonomies (F3). Merge them? | **Yes.** Make the map axes the single taxonomy. Scales, arpeggios and independence become **sub-areas of Technique** (rank = 2nd-best, as now). Line-jazz = Improvisation; rhythm/time = Time. Add Touch, Comping, Solo piano and By ear to the spec's area list. |
| Q3 | Give drums a separate Time axis, as on the other instruments, or keep time folded into Grooves (spec, RSL)? | **Keep it folded in.** For drummers the groove *is* the time, and every drum source teaches it that way. Show the timing stats as Grooves' pass rule. |
| Q4 | Touch over the mic | **Show "MIDI only"** (unmeasured over the mic), never a low value. |
| Q5 | A theory axis in Ear & theory (split from Reading)? | **Yes.** RCM, Berklee, RSL and Yousician all show theory separately, and today it is invisible. |
| Q6 | "With band" as a required take condition for Comping and Time tiers? | **Yes, lightly:** ≥ 1 band take per tier from T2. Boards and jazz teachers treat playing with a rhythm section as essential (ABRSM jazz backing, Coker, JALC). |
| Q7 | Transcription inside By ear's top tiers? | **Yes.** Phrase → chorus → transcription. Learned solos also count to Repertoire. |
| Q8 | Voice: add Reading (sight-singing) and Improvisation (scat) to the spec's 4 voice areas? | **Yes.** Voice takes already rate both (`voiceFamilies.ts`), ABRSM singing assesses sight-singing, and scat is the voice's form of jazz improvisation. |
| Q9 | English label for Comping | **"Comping / accompaniment"** on first view; "ליווי" in Hebrew. Have a Hebrew-speaking jazz teacher confirm "קומפינג", "פסנתר סולו" and "צ'ורד-מלודי". I could not verify them in writing. |

---

## 8. Sources

**Exam boards**
- RCM exam components and theory co-requisite: [RCM practical exams syllabus 2023](https://teacherportal.rcmusic.com/getattachment/f400ad6f-ca83-427e-bbd6-29da0e298fef/practicalexaminationssyllabus_2023.pdf), [RCM prerequisites and corequisites](https://www.rcmusic.com/learning/piano-syllabus,-2015-edition-prerequisites-and-cor), [Da Capo mark guide (secondary)](https://dacapomusic.ca/rcm-piano-exam-mark-guide/).
- ABRSM marks (string scheme 30/30/30/21/21/18 = 150; piano weights not confirmed): [ABRSM viola syllabus](https://caswells-strings.co.uk/wp-content/uploads/2025/07/ABRSM-Viola-syllabus-from-2024.pdf), [Your Guide to ABRSM Music Exams](https://www.newschool.ie/wp-content/uploads/2018/08/Your-Guide-to-ABRSM-Music-Exams.pdf).
- ABRSM jazz: [Chimes: ABRSM Jazz Piano](https://www.chimesmusic.com/latest/abrsm-jazz-piano-all-grades/), [PianoDao 2026: Jazz Piano grades 6–8 as Performance Grades](https://pianodao.com/2026/01/30/abrsm-jazz-piano-solos/). The official jazz mark split is **[U]**: abrsm.org refused automated fetches.
- LCM: [LCM Jazz Piano](https://lcme.uwl.ac.uk/our-exams/jazz/jazz-piano/).
- RSL: [RSL drums syllabus 2012](https://cloud.rslawards.com/file/download/RockschoolDrums2012SyllabusNEW.pdf), [RSL keys syllabus guide](https://rockschool.ameb.edu.au/wp-content/uploads/2024/02/RSL_Keys_Syllabus_Guide_2019_13Mar2023.pdf), [RSL Drums Technical Handbook](https://www.rslawards.com/products/drums-technical-handbook/). Mark weights conflict between sources **[U]**.
- Trinity: [Trinity Rock & Pop grades](https://trinitycollege.com/qualifications/music/rock-and-pop/grades).

**Jazz education**
- Berklee: [Core music curriculum](https://www.berklee.edu/core), [Proficiency assessment](https://www.berklee.edu/orientation/proficiency-assessment-and-exams).
- Aebersold handbook: [Jazz Handbook (free PDF)](https://www.jazzbooks.com/mm5/download/FQBK-handbook.pdf). It contains Coker's 75-minute schedule and the "ingredients" list. **No "four pillars" framing was found**; that attribution is not supported.
- Open Studio: [New platform help article](https://openstudio.helpscoutdocs.com/article/877-new-platform-changes) (five core skills are company wording), [GPS course list](https://www.openstudiojazz.com/gps/).
- Levine: [Jazz Piano Book contents sample](https://www.jazzbooks.com/mm5/samples/D-JP.pdf).
- Barry Harris: repo docs/BARRY-HARRIS-THEORY.md; [Galliano's notes on the method](https://irfu.cea.fr/Pisp/frederic.galliano/Zique/barry_harris.html).
- Galper: [Forward Motion preface](https://www.halgalper.com/?p=2551). No explicit practice taxonomy was found **[U]**.
- JALC: [Essentially Ellington scoring rubric](https://jazz.org/wp-content/uploads/2023/10/Schedule-B-Scoring-Rubric.pdf), [Competition guidelines 2025–26](https://jazz.org/wp-content/uploads/2025/09/Competition-Festival-Guidelines-2025-26.pdf).
- Practice routines: [JazzAdvice, 6 practice essentials](https://www.jazzadvice.com/lessons/6-practice-essentials-for-every-improviser/), [JEN structured woodshedding](https://jazzednet.org/resources/a-structured-approach-to-woodshedding-improvisation/).

**Pedagogy frameworks**
- [NAfME / NCAS music standards](https://nafme.org/publications-resources/standards.)
- [Gordon Music Learning Theory](https://en.wikipedia.org/wiki/Gordon_music_learning_theory)
- [Dalcroze eurhythmics](https://en.wikipedia.com/wiki/Eurhythmics). Kodály was not researched.

**Apps**
- Melodics: [Lesson scoring](https://support.melodics.com/en/articles/15092017-lesson-scoring), [Progress](https://support.melodics.com/en/articles/15091765-understanding-your-progress-in-melodics).
- Yousician: [Guitar syllabus](https://support.yousician.com/hc/en-us/articles/206930639-How-the-guitar-syllabus-works), [Piano syllabus](https://support.yousician.com/hc/en-us/articles/204697992-How-the-piano-syllabus-works), [Yousician voice](https://www.yousician.com/voice).
- Simply Piano: [Soloist and Chords paths](https://piano-help.hellosimply.com/en/articles/2791299-soloist-and-chords-choosing-a-course-path).
- flowkey: [MusicRadar review](https://www.musicradar.com/reviews/flowkey-review). Skoove: [skoove.com](https://skoove.com).
- Pianote: [MusicRadar review](https://www.musicradar.com/reviews/pianote-review).
- Fender Play: [Curriculum structure](https://lausd-instructor.fender.com/hc/en-us/articles/360043858892).
- Drumeo: [Drumeo Method](https://drumeo.com/method).
- EarMaster: [Wikipedia](https://en.wikipedia.org/wiki/EarMaster).
- Duolingo Music: [TechRadar](https://techradar.com/computing/software/duolingos-new-music-platform-will-teach-you-the-basics-of-playing-tunes).
- Not researched: SingSharp (only secondary sources found), Tenuto / musictheory.net, Skoove's course list.

**Hebrew**
- [Ministry of Education, jazz teacher guide (2025)](https://meyda.education.gov.il/files/Pop/0files/Music/high-school/jazz-teacherguide.pdf): אלתור, ליווי, חטיבת קצב, בס מהלך, רפרטואר, סטנדרט, הרכב, פיתוח שמיעה.
- [Rimon course listing (study.co.il)](https://www.study.co.il/מגמת-ביצוע-גאז-כללי-רימון/): פיתוח שמיעה, פיתוח שמיעה ריתמי, אלתור.
