# Learning to improvise, step by step (piano): research and spec, 2026-12-22

Doc status: draft for the owner. Research and spec only: no app code changed, nothing built, no test or simulation run (he was practising on the laptop). Code read on `redesign-v2` at `017ab4a10`.

## תקציר בעברית

- **הזיכרון שלך נכון, חלקית.** נעשה מחקר (13 ו־14 בדצמבר), ונכתב סולם של שלבים וגם רשימת כללים לפי רמה. מה שלא נקבע: באיזה סדר לומדים את הכללים בתוך כל רמה, איך הקצב נבנה, ומתי נכנסת יד שמאל.
- **מה קורה היום:** מתחיל פוגש קודם צורה שלמה (דרון, שתי תיבות מנגנים ושתיים נחים), בלי מטלה ברורה ועם יד שמאל כתובה. הכללים הקלים נפתחים רק מרמה <bdi>1</bdi>, ורק אחרי שהשלב כבר נוגן נקי.
- **מה אומרים המקורות:** צליל אחד, אחריו שניים, אחריו שלושה. חצאים ורבעים לפני שמיניות. צלילי אקורד לפני סולם מלא. דבר חדש אחד בכל פעם.
- **ההצעה:** <bdi>7</bdi> או <bdi>8</bdi> צעדים בכל אחת מהרמות <bdi>0</bdi> עד <bdi>3</bdi>. מתחילים ביד ימין לבד: צליל אחד בזמן חופשי, אחר כך אותו צליל עם מטרונום. יד שמאל נכנסת בסוף רמה <bdi>0</bdi>, וגם אז רק מחזיקה צליל ארוך.
- **מי שכבר יודע** מדלג: שני צעדים נקיים בניסיון הראשון מקפיצים אותו לסוף הרמה.
- **מה לא משתנה:** כללי המעבר מרמה לרמה וההתקדמות ששמורה לך.
- **ממך:** <bdi>5</bdi> שאלות בסוף המסמך, לכל אחת יש המלצה.

## 0. Summary

1. His memory was right about the research and half right about the spec. Stages, rule levels and an in-level order of stages are specified. An order for the easy rules, a rhythm progression and a right-hand-first start are not (§1).
2. The published orders agree on four things: few notes before many, simple note values before short ones, chord tones before full scales, one restriction at a time (§2).
3. They do **not** agree on the left hand. RSL and ABRSM let a beginner improvise with one hand; Trinity and Siskind use both from the start. "Right hand first" is a choice with support, not a consensus.
4. The path is a table of ordered steps in front of the existing stages: 7 at L0, 7 at L1, 8 at L2, 7 at L3, then coarser (§3). Each step adds one new thing.
5. Level passes stay on the plain stages under the frozen rules. Steps decide only what is offered next.
6. Five changes need his approval (§4.3). Estimated build: 32 to 45 agent-hours (§6.3).

**Marks.** **[V]** = I read the page or PDF for this document, or a named repo doc did. **[V-r]** = read through the page-reading tool, so the wording reached me second-hand. **[A]** = an owner decision. **[I]** = my own inference or choice. **[U]** = not verified, and never the basis of a step.

## 1. Specified, built, met, missing

### 1.1 The comparison

| Topic | Specified | In the code | What a learner meets | Gap |
|---|---|---|---|---|
| Ladder of forms, L0 to L8 | `SPEC-PRACTICE-BY-SUBAREA.md` §5.3 | `stageLadder.ts` `STAGES`, 63 stages | All of them | None. This part is solid |
| Order inside a level | `piano-depth/D-comping-solo-improv.md` D4.3: given stages in order, then quick study, then unseen; §1.2: the next step waits for one clean take | Not found. The test D4.10 names for it (`linesInLevel.sim.test.ts`) does not exist | A long list, most of it above the level (`audit-piano/QUEUE.md`, "entrance overloads a beginner") | Specified; I found no build of it |
| The easy rules | `SPEC-VARIATION-STEPS.md` §9; D4.3 constraint table | `variationAxes.ts` `CONSTRAINTS`, each with a `from` level | See the next row | Every row opens at L1 or later, so L0 has none |
| When the rules appear | `SPEC-IMPROV-FOLD.md` §3.2: rotating, least practised first | `variation.ts` `varyEligible` needs `acquired`; below L3 the first visit is always plain | The plain stage first, the easier version only later | The simplification comes **after** the thing it should prepare |
| A teaching order for the rules | D4.3 calls a later row "a harder ask, not a gate" | None | A rotating draw | **Never specified** |
| Rhythm progression | Named as a TODO (`REVIEW-IMPROV-LADDER` B11g; D4.8 says it "is not specified") | `quarters`, `eighths`, `triplets` exist, flagged `challenge`, so the rotation never draws them | Nothing | **Never specified** |
| Left hand | "Both hands at every stage" (PBS §5.3, W7); root only when nothing is learned (`SPEC-LH-COMP-AXIS.md` Q1) | `lhRung.ts` `lhRungFor` returns V0, the root | Written left-hand notes in the very first exercise | Specified, and part of what confused him |
| Left hand and the verdict | A weak left hand never fails the right (LH-COMP Q2) | `analyze.ts` `rhOnlyVerdict` | He read the task as both hands | The rule is right; the task is unclear |
| Free time | `rubato-then-tempo` [A], with an exception for band drills | `rubato.ts` `hasRubato`: false with drums, and false when the drill has no written notes | – | A right-hand-only drone would lose its free stage by accident |
| Tempo | Bands per stage, no ceiling | `src/engine/tempo/`, one engine | As specified | Not tied to rules or steps |

### 1.2 Was his memory right?

**Yes about the research, partly about the spec.**
- The research existed: the 2026-12-13 review, the final audit of the same day, the exercise-gap study of 2026-11-29.
- The spec has levels, stages, rules with opening levels, tempo bands and an order of stages.
- It does not have what he described tonight: free time, then quarters and eighths, then triplets, then 3rds and 7ths, in a set order.
- The 2026-12-13 review said openly that the contents of Crook, Ligon and Bergonzi were unverified.

### 1.3 Why stage 0a felt like a jump

It asks for five things at once: a free choice of notes, a free choice of rhythm, a two-bar rest pattern, a pulse, and a written left hand. Tonight's log adds that nothing on screen told him to improvise with the right hand (`QUEUE.md`, "exercise screen unclear"). The missing click is already fixed in code, unreleased.

## 2. The new research

### 2.1 What each source orders

| Source | Order found | Mark |
|---|---|---|
| **Berklee Online, Basic Improvisation** ([page](https://online.berklee.edu/courses/basic-improvisation)) | L1 pentatonic, basic blues, "Playing the Tonic"; L2 call and response, "Playing Two Notes", "Playing Three Notes"; L3 "Playing in Time", anticipations; L4 minor pentatonic, rhythmic motifs; L5 blue note; L6 register, density; L7 chord tones; L8 chord scales; L9 to L11 chromatic approaches | [V-r] |
| **Berklee, chord tones first** ([article](https://www.berklee.edu/news/chord-tone-vs-chord-scale-soloing)) | "should begin with chord-tone soloing"; one chord at a time, then groups of two or three; above 90 % chord tones, move on | [V-r] |
| **Berklee Online, Jazz Piano** ([page](https://online.berklee.edu/courses/jazz-piano)) | Comping before improvising (lesson 3); chord-tone soloing as single notes, two notes, triads (lesson 9); approach notes after (lesson 10) | [V-r] |
| **Trinity Piano from 2023** ([PDF](https://trinitycollege.com/resource?id=9079), pp. 82 to 87) | Motivic rhythm: Initial minims and crotchets; G1 quavers; G2 dotted notes; G3 ties; G4 syncopation; G5 semiquavers; G8 triplets, duplets. Intervals: minor 3rd, major 3rd, 4th, 5th, 6ths. Chords: I V; then IV; then ii. "responses must use both hands" | [V] |
| **ABRSM Jazz Piano 1 to 5** ([PDF](https://www.abrsm.org/sites/default/files/2023-12/jazz-piano-syllabus-grades-1-5.pdf), pp. 40 to 44) | Quick study with "one hand only for pianists" at G1 to G3, both hands from G4 with "a very simple bass line". Range 4th, 5th, 6th, octave, 10th. At G1 echo within a 3rd, answer a call within a 4th. "Guideline pitches" are given | [V] |
| **RSL Piano 2016** ([PDF](https://cloud.rslawards.com/file/download/rsl-piano-syllabus-guide-2016.pdf)) | Debut ♩60 in C; G1 ♩70; G2 and G3 ♩60 to 95. 4 to 6 bars (G3: 4 to 8). "single note melodies with either left or right hand"; chords allowed, not marked | [V], 2016 edition; the 2025 one could not be opened |
| **Siskind, Intro to Jazz** ([syllabus](https://tonebase.co/piano/courses/jeremy-siskind-intro-to-jazz-pt)); Jazz Piano Fundamentals 1 (`SISKIND-SOLO-PIANO.md`) | Swing and comping, then drone improvisation with the left hand holding "a static open 5th", then ii–V–I, then blues, then colour | [V-r]; [V] in repo |
| **Aebersold, Jazz Handbook** ([PDF](https://www.jazzbooks.com/mm5/download/FQBK-handbook.pdf), p. 9) | Root; first 2 notes; first 3; first 5; triad; 7th chord; 9th; whole scale. Scale and chord drills, not improvising itself | [V] |
| **Aebersold, Volume 1** ([page](https://www.jazzbooks.com/jazz/product/V01DS)) | Minor chords for 8 bars, then 4; cadences; blues; dominant cycle; ii–V in all keys | [V-r] |
| **Gordon, Improvisation in the Music Classroom** ([publisher](https://giamusic.com/resource/improvisation-in-the-music-classroom-book-g6180)) | "Beginning with rhythm", then tonalities, melodic patterns, harmonic patterns, harmonic improvisation; voice before instrument | [V-r], publisher text |
| **Andersen 2010** ([PDF](https://pasquin.uv.es/public/journals/35/pdfs/andersen10.pdf), pp. 2 to 13) | Blues I–IV–V for beginning jazz guitarists: play the comping; guide tones only (3rds and 7ths); improvise **rhythm only** on them; anticipate by an eighth; then arpeggios; scales last | [V] |
| **Kratus 1991**, through Biasutti 2015 ([paper](https://www.frontiersin.org/articles/10.3389/fpsyg.2015.00614/full)) | Exploration, process, product, fluid, structural, stylistic, personal. Constraints belong at the product level; fluency means technique "becomes automatic" | [V-r], secondary; original not read |
| **Pressing**, through the same paper | Low-level processes become automatic and free attention | [V-r], secondary; no teaching order found |
| **Biasutti 2017** ([paper](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2017.00911/full)) | Define a context, then "improvise within determined limits" | [V-r] |
| **Glaser, Berklee** ([article](https://www.berklee.edu/berklee-today/summer-2011/five-levels-of-improvisation)) | Constant quarters, constant eighths, then rhythmic variation (folk, on a melody) | [V-r] |
| **Piano With Jonny** ([lesson](https://pianowithjonny.com/piano-lessons/a-beginner-guide-to-jazz-piano-improvisation/)) | Left hand first; right-hand lines in quarters, then eighths and triplets, in one hand position | [V-r], a web teacher |
| **Tim Richards** ([lesson](https://www.musicgurus.com/courses/beginning-jazz-piano-part-2/lessons/how-to-play-two-feel-bass-line-shells-jazz-piano)) | "The left hand really needs to be on autopilot" so the right can improvise | [V-r] |
| **Contrast Method**, Univ. of Arkansas course handout ([PDF](https://bpb-us-e1.wpmucdn.com/wordpressua.uark.edu/dist/8/179/files/2016/11/4.2-TopicsParameters-copy.pdf)) | One topic at a time (range, speed, density, phrase length), one or two parameters first, then more | [V] |

### 2.2 What the sources settle

1. **Notes: 1, 2, 3, 5, chord tones, full scale.** Berklee and Aebersold.
2. **Note values: halves and quarters, then eighths, then dotted, ties, syncopation.** Trinity. This matches his instinct.
3. **Triplets are disputed.** Trinity lists them only at Grade 8, in its motivic test. Siskind teaches the triplet as the basis of swing before any improvising. I place them at L2, on the first swing blues [I].
4. **Chord tones before chord scales.** Two Berklee pages and Andersen.
5. **3rds and 7ths suit beginners on a blues, with rhythm as the only free choice.** Andersen. This is his own "3rds and 7ths" idea, in print.
6. **One limit at a time.** Biasutti, the Contrast Method.
7. **Tempo.** RSL does set improvisation tempos. This corrects `SPEC-PRACTICE-BY-SUBAREA.md` §5.1, which says no board does. ♩60 at L0 and ♩70 at L1 match RSL's Debut and Grade 1.
8. **The left hand is disputed**, as in §0 item 3. Richards's "autopilot" explains why it should enter as something that needs no thought.
9. **Free time first is weakly supported.** Kratus's first level is unstructured exploration, but no source prescribes one free-time note. It stands on the owner's own rule (`rubato-then-tempo`) and is marked [A].

### 2.3 Not verified: used for nothing

| Item | State |
|---|---|
| Crook, *How to Improvise*, *Ready, Aim, Improvise!* | No table of contents or exercise text found. A listing describes a one-thing-at-a-time approach; the order was not seen |
| Azzara and Grunow, seven skills | The page is gone (404). A search extract gives: melody and bass by ear, rhythm on the bass line, voice leading, chord tones on the beats, free rhythm, passing tones. It fits this path but is not used as support |
| Ligon; Galper's practice order | Titles and chapter summaries only |
| Barry Harris, first steps for a beginner | No beginner order found. Harris stays where the owner verified him, from L5 |
| Orff, Kodály | The Orff association page and the Kodály sequence would not open. Search extracts only (imitation, exploration, improvisation) |
| *Jazz Piano Fundamentals* unit texts | Contents list only, beyond the repo's notes |
| Dissertations (Kansas, SFU, Alabama, Colorado) and a 2025 study of classical pianists | Could not be opened. **No evidence on how fast a classical pianist moves**; §5 is my estimate |

## 3. The path

### 3.1 Rules of every step

1. **One new thing.** Notes, rhythm, form, feel or hands: one changes, the rest was already cleared. This is `SPEC-VARIATION-LOAD.md` §4.3, applied to steps.
2. **One rule in force.** A step take is judged on its own rule, staying in the scale (85 %), and time. The stage's other cards wait for their own step. At L0 to L2 the load table already allows "the rule only".
3. **Hands.** Right hand alone over the band, unless the step says otherwise.
4. **Tempo.** A step starts at the low end of its band. When something new arrives, tempo goes back to the start. It climbs only on material already cleared, through the one tempo engine.
5. **Clear.** One clean take at the start tempo opens the next step. A clear is not a level pass.
6. **Keys.** The first key is C (or the session key). A cleared step then moves to the level's other keys; a new key counts as the new thing.
7. **Skip.** Two steps in a row clean on the first take jump to the level's last step. Clean there clears the level's steps.
8. **Never locked.** Later steps and levels are folded, not closed. Opening one directly is allowed.

"Pattern" below means two bars on, two bars off. "Target" is the plain stage's existing target tempo, needed for the level pass and not for a clear.

### 3.2 Level 0: say something with very little

| Step | Task | Notes | Rhythm | Form | Hands | ♩ start → target | Rule and pass | New | Source |
|---|---|---|---|---|---|---|---|---|---|
| **0.1** | One note, your own time | 1, the tonic | free, long and short | held drone, no click | R | none | One pitch in ≥ 90 % of ≥ 8 notes, two clearly different lengths **(guess)** | the act itself | Berklee "Playing the Tonic"; free time [A] |
| **0.2** | The same note with the click | 1 | halves, quarters | drone, pattern | R | 60 → 72 | One note; both values used; pattern kept (≥ 85 % of bars) | pulse | Trinity Initial; RSL Debut ♩60 |
| **0.3** | Two notes | tonic + the step above | same | same | R | 60 → 72 | At most two notes | 2nd note | Berklee L2 |
| **0.4** | Three notes | 1 2 3 of the key | same | same | R | 60 → 72 | At most three notes | 3rd note | Berklee L2; ABRSM G1 echo (a 3rd) |
| **0.5** | Answer a phrase | the same three | same | four 2-bar calls (0b) | R | 60 → 80 | 3 of 4 answers, in time, not an echo | listening | ABRSM G1; Berklee L2 |
| **0.6** | The chord changes | the same three | same | I–V–V–I (0c) | R | 60 → 80 | A chord tone at each change (≥ 80 %) | 2nd chord | Trinity Initial |
| **0.7** | The left hand joins | the same three | same | back to the drone | L holds an open 5th, R plays | 60 → 72 | As 0.4; left hand measured apart | left hand | Siskind; Trinity both hands |
| **Check** | Unseen I–V (0u) | free | free | 4 bars | R, L optional | 60 → 72 | As today | – | Trinity Initial |

Step 0.6 works because C, D and E already contain a chord tone of both C (C, E) and G (D).

### 3.3 Level 1: eighths, five notes, chord tones

| Step | Task | Notes | Rhythm | Form | Hands | ♩ | Rule and pass | New | Source |
|---|---|---|---|---|---|---|---|---|---|
| **1.1** | One note, now with eighths | 1 | quarters + eighths | one-chord vamp (1a) | R | 70 → 96 | One note; both values used | eighths | Trinity G1; RSL G1 ♩70 |
| **1.2** | Five notes in one hand position | first 5 of the scale | same | 1a, straight | R | 70 → 96 | Within a fifth | 5 notes | Aebersold "first five"; ABRSM G1 five-note scale |
| **1.3** | The same, swung | same | swung eighths | 1a, swing | R | 70 → 96 | Within a fifth; swing kept | swing | ABRSM "straight 8s or swing" |
| **1.4** | Two bars given, two yours | range a 4th | straight again | quick study (1b) | R | 70 → 90 | Given bars right, no pause, ends on a chord tone | carrying on | ABRSM G1 |
| **1.5** | Call and response over I–V | five notes | same | 1c | R | 70 → 96 | 3 of 4 answers | calls over changes | ABRSM G1 |
| **1.6** | Chord tones only | 1 3 5 of each chord | same | I–V, 8 bars (1d) | R | 70 → 96 | ≥ 85 % chord tones | chord-tone pool | Berklee, chord tones first |
| **1.7** | Left hand: one root a chord | as 1.6 | L whole notes | 1d | both | 70 → 96 | As 1.6; left hand measured apart | moving left hand | Trinity both hands; the LH ladder as built (V0) |
| **Check** | Unseen I–V ×2 (1u) | free | free | 8 bars | R, L optional | 70 → 90 | As today | – | Trinity G1 |

### 3.4 Level 2: the blues, 3rds and 7ths

| Step | Task | Notes | Rhythm | Form | Hands | ♩ | Rule and pass | New | Source |
|---|---|---|---|---|---|---|---|---|---|
| **2.1** | One note a phrase, through 12 bars | 1, may change between phrases | quarters + swung eighths | basic blues (2a) | R | 80 → 112 | One note a phrase | 12-bar form | Aebersold p. 33 (feel the roots first on a blues) |
| **2.2** | Add triplets | same | + triplets | 2a | R | 80 → 112 | One note a phrase; each value used | triplets | Siskind's swing triplet; placement [I] |
| **2.3** | Blues scale | minor pentatonic, then the blue note | same | 2a | R | 80 → 112 | Blues scale of the key | new scale | Berklee L4 and L5; ABRSM G2 (repo) |
| **2.4** | Land on the 3rd | 3rd on beat 1, then free | quarters + eighths | I–IV–V (2b) | R | 80 → 112 | The 3rd on beat 1 in ≥ 80 % of changes | a target | Andersen; Trinity G2 chords |
| **2.5** | 3rds and 7ths only | 3 and 7 | halves + quarters, then freer | 2a | R | 80 → 112 | ≥ 85 % 3rds or 7ths | the 7th | Andersen pp. 3 to 8 |
| **2.6** | Left hand under the blues | as 2.5 | L whole notes | 2a | both | 80 → 112 | As 2.5; left hand measured apart | left hand on a blues | Andersen (comping and line belong together) |
| **2.7** | Ask and answer yourself | blues scale | your rhythm, repeated | 2a, plain stage | R, L optional | 80 → 112 | As stage 2a today | your own call | Berklee L4 rhythmic motifs |
| **2.8** | Develop a motif | the motif's notes | + dotted | 2c | R, L optional | 80 → 100 | As stage 2c today | development | Trinity G2 |
| **Check** | Quick study, unseen I–IV–V (2q, 2u) | range a 5th; free | free | 2 + 2; 8 bars | R; L optional | 80 → 100 | As today | – | ABRSM G2; Trinity G2 |

### 3.5 Level 3: connect the chords

| Step | Task | Notes | Rhythm | Form | Hands | ♩ | Rule and pass | New | Source |
|---|---|---|---|---|---|---|---|---|---|
| **3.1** | Two choruses that differ | blues scale + 3rds | mixed | blues ×2 (3a) | R, L optional | 90 → 126 | As stage 3a today | length | stage as built |
| **3.2** | Arpeggios through four chords | chord tones | eighths | I–vi–ii–V (3b) | R | 90 → 120 | ≥ 90 % chord tones | ii and vi | Berklee (arpeggios, then chord groups); Trinity G3 (ii) |
| **3.3** | Guide-tone line on ii–V–I | 3 and 7, nearest one | halves, quarters | first ii–V–I (3d) | R | 90 → 120 | ≥ 85 % 3rds or 7ths | ii–V–I | Andersen; Siskind (ii–V–I after drone) |
| **3.4** | A free line that lands | any; 3 or 7 at each change | eighths | 3d, plain stage | R, L optional | 90 → 120 | As stage 3d today | filling the gaps | Berklee L7 then L8 |
| **3.5** | The full scale | all 7 of the mode | mixed | 16-bar vamp (3c) | R, L optional | 90 → 120 | As stage 3c today | the whole mode | Berklee L8; ABRSM G3 Lydian (repo) |
| **3.6** | Shells under the line | as 3.4 | L shells | 3d | both | 90 → 120 | As 3.4; left hand measured apart | two-note left hand | the LH ladder as built (V3) |
| **3.7** | Start off beat 1 | chord tones | start on beat 2 | 3b, plain stage | R, L optional | 90 → 120 | As stage 3b today | phrase start | stage as built [I] |
| **Check** | Quick study, unseen (3q, 3u) | range a 6th; free | free | 4 + 4; 8 bars | R; L optional | 90 → 110 | As today | – | ABRSM G3; Trinity G3 |

In 3.3 the lines are F–F–E and C–B–B over Dm7, G7, Cmaj7: a half step at most.

### 3.6 Levels 4 to 8: coarser

The stages exist and stay. What is set here is their order and the one new thing each brings. From L4 one extra rule may join a cleared step, from L6 two (inside the existing cap).

| L | Order of steps | New, one at a time | Left hand | ♩ band | Source |
|---|---|---|---|---|---|
| **4** | 4c → 4a → 4b → 4d → 4e → check 4q, 4u | approach notes on ii–V–I; ii–V inside the blues; harmonic minor on V; three feels; a modal tune | the learner's own rung; 4q written bass line | 100 → 144 | Berklee L9; ABRSM and Trinity G4 |
| **5** | 5e → 5a → 5b → 5c → 5d → check 5q, 5u | Harris intro; enclosures in minor; two chords a bar; Latin and a lick; 3/4 | own rung; 5q written bass line | 110 → 160 (5e 100 → 144) | ABRSM and Trinity G5; Harris [A] |
| **6** | 6d → 6a → 6b → 6e → 6f → 6g → check 6u | one-bar motif; a standard; bebop blues; comp and solo; ballad; whole AABA | own rung | 100 → 180, ballad 56 → 72 | Trinity G6; ABRSM Performance G6 (repo) |
| **7** | 7b → 7c → 7a → 7d → 7e → 7f → check 7u | key changes; ♭9; full rhythm changes; Harris in context; superimposition; comp and solo | own rung | 120 → 200 | Trinity G7; Harris [A]; order [I] |
| **8** | 8e → 8b → 8c → 8a → 8d → 8f → check 8u | tritone subs; modal; double time; bebop at tempo; 5/4; distant keys | own rung; 8b in 4ths | 120 → 220, ballad 56 → 72 | Trinity G8; order [I] |

Measures and passes at L4 to L8 are the stages' own, as today. The vocabulary stages (v2 to v8) stay their own strand, starting after step 2.3.

### 3.7 From level to level

**What the app requires does not change:** the plain stages at target tempo, in the level's keys, in separate sessions, then the round. The table says what should be true of the player, so the last steps of a level prepare the first of the next.

| Move | The player can | Next level's first new thing |
|---|---|---|
| 0 → 1 | Keep a pulse, rest on purpose, answer, hear one chord change | Eighths, back on one note |
| 1 → 2 | Mix quarters and eighths, straight and swung; hit chord tones on I–V; hold a root | 12 bars, back on one note |
| 2 → 3 | Keep the blues form; aim at 3rds and 7ths; bring an idea back | Two choruses with known notes |
| 3 → 4 | Cross a ii–V–I on guide tones; use a whole mode; vary a second chorus | Approach notes on that same ii–V–I |
| 4 → 5 | Play three feels; approach a target; use minor V | Harris's line on a known ii–V–I |
| 5 → 6 | Two chords a bar; enclosures; a learned lick | A one-bar motif over a longer form |
| 6 → 7 | A whole standard at tempo | Key changes |
| 7 → 8 | All 12 keys; altered dominants | Tritone subs on a known blues |

**How rules, variation and tempo rise together.** They take turns:
1. A new step comes in at the start tempo with no extra rule.
2. Once clear, its tempo climbs.
3. Once a stage is acquired (the existing `varyAcquired`), it may be varied: another key, or one extra rule where the level allows it.
4. About one take in three returns to an earlier step in a new key **(guess)**, so nothing is dropped.
5. A miss lowers tempo first, then removes the extra rule (`SPEC-VARIATION-STEPS.md` §2). Two sessions without a clear return the learner to the previous step in a new key **(guess)**. Never a dead end.

### 3.8 Classical-track learners

For a learner whose only track is Classical, Improvisation · lines does not count: it belongs to the jazz track (`subAreas.ts`, `lines: { kind: 'O', track: 'jazz' }`), and the improvisation minutes go to repertoire (`trackRecord.ts` `improvModeOf`). Nothing here changes that. If such a learner opens Improvisation anyway, the same steps run. Trinity shows that improvising has a place in a classical exam, but no owner decision asks for it.

## 4. Mapping to what exists

### 4.1 Step by step

| Step | Served by | Kind of change |
|---|---|---|
| 0.1 | stage 0a's drone | **new**: a free-time take with no written notes, and its small measure |
| 0.2 | 0a + `one-note` | order; **new** value-mix measure (§4.2) |
| 0.3 | 0a + `two-notes` | order; the rule opens at L1 today |
| 0.4 | 0a + `pool-three` | order; same |
| 0.5, 0.6 | 0b, 0c, each + `pool-three` | order; 0.6 keeps the stage's own chord-tone card |
| 0.7 | 0a + `pool-three`, both hands | order; **new**: the left hand holds the open 5th (today V0 is a single root) |
| 1.1 | 1a + `one-note` | order; value-mix measure |
| 1.2, 1.3 | 1a + `fifth`, straight then swing | order; the feel is fixed instead of rotating |
| 1.4, 1.5 | 1b; 1c + `fifth` | order |
| 1.6, 1.7 | 1d + `pool-ct` | order |
| 2.1, 2.2 | 2a + `one-note` | order; value-mix measure |
| 2.3 | 2a + `blues-scale` | order |
| 2.4 | 2b + `target-3` | order |
| 2.5, 2.6 | 2a + `pool-37` | order |
| 2.7, 2.8 | 2a, 2c plain | order |
| 3.2 | 3b + `arpeggio` | order |
| 3.3 | 3d + `pool-37` | order |
| 3.1, 3.4 to 3.7 | 3a, 3d, 3c, 3d, 3b plain | order |
| Checks, L4 to L8 | existing stages | order only |

Of the 29 steps at L0 to L3, one needs a new kind of take (0.1), one a new left-hand voicing (0.7), and four the value-mix measure (0.2, 1.1, 2.1, 2.2). The other 23 are existing stages and rules in a set order.

### 4.2 Traps found in the code

The builder must handle each of these. Otherwise a correct player can fail.

1. **`one-note` needs three different gaps** between notes. With only halves and quarters that is hard to meet. A step at L0 needs two.
2. **`eighths` means an unbroken line of eighths, and `quarters` means nothing off the beat.** Neither says "mix the two". A new measure is needed: the allowed note values, each used at least twice.
3. **Swing and triplets share a position.** A swung off-beat lands where the third triplet note lands. Count a triplet only when the beat also has its middle note.
4. **Novelty would fail one-note takes.** All one-note lines have the same shape, so they would read as "the same as before". I found no code that sets the reference lines (`refs`), so the check looks inactive today. If it is wired, exempt the limited-note steps.
5. **Stage 2a's own cards** (call and response, a chord tone at each change) can fail steps 2.1 to 2.6. This is why a step runs on its own rule only.
6. **`hasRubato` is false with no written notes**, so a right-hand-only drone has no free stage unless one is added.
7. **Do not append steps to `STAGES`.** A level holds 4 to 7 stages (a pinned test), and every append shifts the path rating of the others.
8. **One item, two steps.** 0.4 and 0.7 share an item id, because the left hand's rung is not part of it. The step must be recorded under its own id.

### 4.3 Data, and what needs his approval

**Data.** One table, `IMPROV_STEPS`: step id, stage, rule, note values, hands, feel. Ids are append-only. Stage ids, item ids and stored takes are untouched. A clean plain stage counts as clearing every step that leads to it, and a placed level clears all steps at or below it, so no existing learner is sent back.

| # | Change | Why it needs approval |
|---|---|---|
| P1 | Right hand alone until step 0.7; one-hand steps show no left-hand notes | Changes `SPEC-LH-COMP-AXIS` Q1, approved 2026-12-21 |
| P2 | The next step opens after one clean take | A new gate on what is offered. Not a level pass |
| P3 | In a step, the rule decides whether the take is clean | Constraints are trial-only today. The plain stage's verdict is unchanged |
| P4 | A free-time first take on the drone | An exception to "no free time with a band" (2026-11-19) |
| P5 | Rotating extra rules draw only from cleared steps at L0 to L3 | Changes the 2026-12-13 variety selector |

**Not proposed:** any change to pass takes, sessions, tempo targets, the round or the 85 % share.

**Amendments if approved:** `SPEC-LH-COMP-AXIS` §3.1; `piano-depth/D` D4.3; `SPEC-IMPROV-FOLD` §2.1 and §3.2; `SPEC-PRACTICE-BY-SUBAREA` §5.1 (the RSL tempos) and §5.3; `SPEC-VARIATION-STEPS` §8; `SPECS-INDEX`.

## 5. Four learners

Times are my estimates from take length (8 bars at ♩60 last 32 seconds, plus count-in and reading). No data stands behind them.

| Learner | First session | After that |
|---|---|---|
| **Complete beginner** | 0.1 to 0.3 or 0.4 in 10 to 15 minutes. One sentence, one note, no left hand | L0 steps in 2 to 4 sessions, then the plain stages to target |
| **Classical, L5, never improvised** (jazz track added) | 0.1 and 0.2 clean at once; jump to 0.7, then L1. About 3 minutes at L0 | Same jump at L1 (1.1, 1.2, then 1.7). Because the jump would skip swing, 1.3 is still asked once. Expect a real stop there or at 2.1 (blues form) [I] |
| **Returning player** | Starts one step before the last clear, at the tempo engine's return share (0.9) | Clean takes move them on at once; after 3 months the existing forgetting rules apply |
| **Strong improviser** | The improvisation level test places them; every step at or below that level is cleared | Meets only the order at the current level. May open any stage directly |

The classical pianist's reading or technique level is **not** used to skip steps. The left hand can be: if it is placed in Solo piano, the learner's own rung applies from step 1.7.

## 6. Risks, questions, cost

### 6.1 Risks

- **Too many small steps.** The skip is the answer. If most learners jump, merge 0.3 with 0.4.
- **Counting instead of music.** A player can meet "one note, two values" mechanically. The result line should invite another idea, not only report the rule.
- **Two orders at once.** If the steps ship while the rotation still draws freely at L0 to L3, the confusion returns. P5 ships with P2 or not at all.
- **Microphone.** Hands cannot be told apart, so 0.7, 1.7, 2.6 and 3.6 show the left hand as "not measured".
- **The screen.** The order does not help if the brief stays unclear. This depends on his choice between mockups A and B, already waiting.

### 6.2 Questions for the owner

| # | Question | Recommended |
|---|---|---|
| 1 | Right hand alone until the end of L0, then a held left hand? | Yes. It changes yesterday's left-hand default, only for these steps |
| 2 | Does one clean take open the next step, with a jump after two first-try cleans? | Yes |
| 3 | Eighths at the start of L1 and triplets at L2, or both earlier, as you sketched? | L1 and L2. Trinity puts eighths at Grade 1, and a fast learner gets there in one session |
| 4 | Is free time one step only (one note over a held drone), and everything after it with a click? | Yes. The sources give little support for more |
| 5 | Should the step's rule decide if the take is clean, and the rotating rules wait for cleared steps? | Yes, in steps only. Level passes stay as they are |

### 6.3 Agent-hours

| Part | Hours |
|---|---|
| Step table, selection, skip, own records, existing learners | 9 to 12 |
| Right hand only, open-5th drone, left-hand entry | 4 to 5 |
| Value-mix measure, free-time take, step verdict | 8 to 11 |
| Screens: one next step, later ones folded, the one-sentence task (mockup first) | 7 to 10 |
| Simulations, engine sweep set, tests, Hebrew and English screenshots | 4 to 7 |
| **Total** | **32 to 45** |

A smaller first release is L0 and L1 only: about 20 to 28 hours.

## 7. spec-check

**Step 0, resolution gate.** `churn.py 7`: 11 of 1059 commits re-opened an earlier rule; no constant was re-tuned twice; the script's verdict is "diminishing returns likely".
- *Learner-facing delta:* not measured. The only evidence is one learner who failed the first exercise twice.
- *Cost:* 32 to 45 hours; about 6 to 8 test files (estimate).
- *Safety net:* yes. A wrongly cleared step is caught by the plain-stage pass and the round.
- *Reading:* this adds a missing teaching order from published sources. It does not tune a frozen threshold.

| # | Answer |
|---|---|
| 1 Evidence | Unit: one take. Clean = the step's rule at its card's share, ≥ 85 % in scale, time as today |
| 2 Pass rule | Level pass unchanged. A step clear is one take and moves no level |
| 3 Memory | A memorised step take opens practice only. Plain stages keep their existing rules |
| 4 Level | Through the existing engine. Steps add no scorer |
| 5 Ready, round | Unchanged |
| 6 Challenge | Tempo keeps climbing on cleared material; any stage can be opened |
| 7 Courses | Piano only. The stage ladder exists only there; guitar, bass, voice and ear keep the Studio; drums do not apply |
| 8 Modules | By topic: the next step. Key session closer and daily block: the same next step, in the session's key. Vocabulary: after 2.3. Level test: places above steps, never asks one. Rounds: plain stages only. Tune Improvise role, Encore, piece coach, My song, games: unchanged |
| 9 Input | MIDI: all. Microphone: left hand "not measured". None: steps cannot be judged, so Play-along |
| 10 Beginner | One step, one sentence, no list, no zeros |
| 11 Returner | §5 |
| 12 Strong player | §5 |
| 13 Teacher | Should see the current step's name beside the level. Not designed here: **open** |
| 14 Offline, device change | Step records must sync like item records; a take cut short resumes at the same step |
| 15 Gaming | Repeating step 0.2 earns no level. Whether its XP can be farmed: **verify at build** |
| 16 Held back | One clean take opens; two sessions without a clear change the task; nothing is locked. Traps: §4.2 |
| 17 Constants | Guesses: 0.1's shares, one take in three, two sessions, the times in §5. Calibrate on his two accounts, in shadow |
| 18, 19 Display | No display built. Mockup first, then one Hebrew and one English screenshot at 390 and 1280 px; long step names tested |
| 20 Two layers | The free rotation at L0 to L3 is replaced (P5). The `k-impro` drone rows overlap step 0.7: fold or list them at build |
| 21 Amendments | §4.3 |
| 22 Owner principles | Checked: `rubato-then-tempo` (exception P4), `only-verified-theory`, `heart-of-the-app`, `lh-comp-axis` (P1), `improv-constraint-variety` (P5), `pass-rule-freeze`, `never-bare-not-yet`, `sessions-not-days` |

**Section 2, simulation: not run** (no tests tonight). By arithmetic only: a player who is clean on 30 % of takes clears a step within five takes 83 % of the time. That is acceptable for opening practice and would not be for a level. The builder must simulate all four profiles against the real functions.

**Section 3, red team: not run.** I made one adversarial pass of my own; §4.2 is its main result. A fresh reader should attack P2, P3 and P5 before a build.

**Still open:** item 13, item 15's XP check, and the two sections above. This is ready for his decisions, not yet for a builder.
