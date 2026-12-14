# Research: reharmonization as its own topic (2026-12-14)

The owner's request (2026-12-14): reharmonization is a topic of its own, with its own rules. It is a harmonic-orientation exercise: build chords under the notes of a melody, and the result is not necessarily musical. It can be done on one note, with the top note held and the chord under it changing. It has not been developed enough. Where does it sit on the skill map, and in what practice order? This file is the research. The spec is `docs/SPEC-REHARM.md`.

**Tags.** [V] = seen on the page or in the file named, in this session (2026-12-14). [I] = inferred, from a search snippet or a secondary source, or my own reasoning. Repo facts name the file.

---

## 1. Two activities under one name

| | Given | The learner chooses | Classical name | Jazz name |
|---|---|---|---|---|
| **Harmonize** | a melody (or one note) | the chords under it | melody harmonization, "harmonize at sight", chorale harmonization | — (harmonizing a lead line) |
| **Reharmonize** | a melody **and** its changes | substitutes for some of the changes | — (re-harmonizing a chorale melody differently) | reharmonization, chord substitution |

Both are the same skill at the core: for each melody note, which chords can carry it, and in which role (root, 3rd, 5th, 7th, tension)? [I] The app's canonical reference already states the validity rule: "the melody note is a chord tone or an available tension of the new chord (never an avoid note)". (`docs/HARMONY-REHARM.md` §1) [V]

**Orientation, not composition.** The owner's framing, that the result is not necessarily musical, matches how the drill appears in teaching. The one-note form lists every chord in which a note is acceptable, as a map and not as a piece. (thejazzpianosite.com, "How to Reharmonize a Song", https://www.thejazzpianosite.com/?p=396) [V] So a grader should check validity, not taste. Voice leading is feedback, not the pass. [I]

## 2. Sources

### 2.1 Jazz
| Claim | Tag | Source |
|---|---|---|
| Levine, *The Jazz Piano Book* (Sher, 1989) has **no** reharmonization chapter. The closest is "Chapter Six: Tritone Substitution" (p. 37). Ch. 19 Block Chords and Ch. 14 Upper Structures are voicing chapters. | [V] | Sher sample PDF https://www.ejazzlines.com/wp-files/2/shjpb.pdf |
| Levine, *The Jazz Theory Book* (Sher, 1995), **Part III "Reharmonization"** (p. 257): Ch. 13 Basic Reharmonization (p. 259), Ch. 14 Advanced Reharmonization (p. 303), Ch. 15 Coltrane Changes (p. 351), Ch. 16 Three Reharmonizations (p. 371: "Spring Is Here" by Coltrane and Kenny Barron, "Body and Soul" by Coltrane). | [V] | https://www.ejazzlines.com/mc_files/2/shjtb.pdf |
| The subsection topics of Ch. 13–14 (tritone subs, ii–V-izing, chromatic approach chords, pedal points). | [I] | not seen; the MTO review only says "myriad suggestions for chord substitution", https://mtosmt.org/issues/mto.00.6.1/mto.00.6.1.rawlins.html |
| Felts, *Reharmonization Techniques* (Berklee Press, 2002) covers "simple substitution, diatonic approach, adding dominant and subdominant chords", harmonic displacement and modal interchange, on tunes such as Misty and Stella by Starlight. | [V] | publisher blurb, https://www.guitarcenter.com/Berklee-Press/Reharmonization-Techniques-Book.gc |
| Felts, chapter list: Ch. 1 Simple Substitution, Ch. 2 Diatonic Approach … Ch. 13 Modal Reharmonization, Ch. 15 Constant Structure Patterns, Ch. 16 Combining Modal Patterns, Hybrid Chord Voicings and Constant Structures (16 chapters). | [I] | search snippets only; full table of contents not seen |
| Berklee Online "Reharmonization Techniques" (Rochinski), prerequisite Music Theory 201. Lessons: tonic / subdominant / dominant substitution, diatonic, dominant, chromatic and parallel approach chords, bass-line reharm, line cliché, blues reharm, modal reharm. | [V] | https://online.berklee.edu/courses/reharmonization-techniques |

**What this gives the ladder.** The sources agree on the device order: substitution in the key (diatonic), then adding dominants and ii chords, then tritone subs and approach chords, then modal interchange, then constant structure and hybrid chords. Felts' blurb and chapter order [V/I], the Berklee lesson order [V] and Levine's basic → advanced → Coltrane split [V] all run this way. [I: the agreement is my reading]

### 2.2 One note, many chords
| Claim | Tag | Source |
|---|---|---|
| A jazz teaching source takes one note (C) and finds "all the chords where that note is an acceptable harmony". It sorts the note's roles into guide tones, root / 5th, available tensions and avoid notes. | [V] | thejazzpianosite.com, https://www.thejazzpianosite.com/?p=396 |
| The classical form: each soprano note can be the root, 3rd or 5th of three triads. | [I] | Iowa State open text, ch. 11.1, https://iastate.pressbooks.pub/comprehensivemusicianship/?p=413 (snippet) |
| The app's table holds F as 1, ♭3, 3, 5, 6/13, ♭7, maj7, 9, ♭9, 11, ♭13, ♯9, ♯11, with spelled chords and the E♯ spelling rule. | [V] | repo `docs/HARMONY-REHARM.md` §2 |
| The Larry Goldings / Open Studio framing of the drill. | [I] | marked **(verify)** in HARMONY-REHARM §7; no handout seen |
| Levine, Ligon, Terefenko (*Jazz Theory*, Routledge; a "Reharmonization Techniques" chapter in the 2nd ed.), Coker, Berklee Harmony 3/4 as sources of this exact drill. | [I] | not confirmed in this session |

The drill is widely taught, but this session confirmed only one online source plus the classical root/3rd/5th form. The spec cites only those. [V]

### 2.3 Barry Harris (verified only; memory `only-verified-theory`)
| Claim | Tag | Source |
|---|---|---|
| *The Barry Harris Workshop Video Part 2* (Howard Rees' Jazz Workshops) lists "The C Major 6th Diminished Scale 'Up & Down'", the same "With 2 Notes" and "With 3 Notes", "Taking a Chord Up a Major 6th Diminished Scale", "6th Diminished Chord Movement", and "Movement Exercises Thinking '6th – 6th – 6th' Instead of 'II – V – I'". | [V] (titles) | https://jazzworkshops.com/the-barry-harris-workshop-video-part-2/ |
| *Barry Harris Harmonic Method for Guitar* contains "Borrowing Through Sixth Diminished Scales" and "The Organic Diminished Chord". | [V] (titles) | https://jazzworkshops.com/?p=3770 |
| Harmonizing each scale note in turn with alternating 6th and diminished chords (C6, D°7, C6/E, F°7 …). | [I] | secondary lesson sites only |

**Consequence.** No Harris reharmonization method goes into a reharm step until a primary text is seen. The app already has 6th-dim **voicings** (`k-sixdim`, `harris`; Build and Connect) and a 6-dim **block style** under a melody (`k-harm`, the plugged-in style). Those stay where they are. The reharm sub-area cites only the video titles. [V]

### 2.4 Classical harmonization
| Claim | Tag | Source |
|---|---|---|
| *371 Harmonized Chorales and 69 Chorale Melodies with Figured Bass*, ed. Riemenschneider, G. Schirmer 1941. | [V] | https://imslp.org/wiki/371_Harmonized_Chorales_and_69_Chorale_Melodies_(Bach,_Johann_Sebastian) |
| Kostka & Payne, *Tonal Harmony*, 6th ed. (2009): "Harmonizing a Simple Melody" sits in Ch. 7 "Harmonic Progression", the first-year diatonic chapter. | [V] | https://highered.mheducation.com/sites/0073401358/information_center_view0/table_of_contents.html |
| The rule of the octave (partimento) gives each bass degree a standard chord, with different harmonizations going up and coming down. | [I] | Wikipedia / Open Music Theory, not Gjerdingen directly |
| The app has 12 Bach chorales (R 1, 2, 3, 15, 20, 21, 28, 32, 74, 96, 179, 216) as keyboard voice-leading pieces. The notes come from DCML; the edition is unverified and qa is 'unchecked'. | [V] | repo `src/content/library/chorales.ts` header |
| The app's rule of the octave is `cadences-16` (Connect L6). | [V] | repo `docs/piano-depth/A-technique-harmony.md` §7.2 |

### 2.5 Exams and proficiency tests: how it is assessed, and at what level
| Claim | Tag | Source |
|---|---|---|
| **LCME Piano (2026), Keyboard Harmony Test**, an **alternative** to sight reading at Grades 1–8 (10 marks in the sample booklet). | [V] | https://lcme.uwl.ac.uk/media/gplj3uwq/lcme-piano-2026-keyboard-harmony-tests-sample-tests.pdf |
| G1: I and V given, in C / G; right-hand triads with the root in the bass under the examiner's 4-bar melody. | [V] | same |
| G3: I, IV, V in C, D, G, A, F; 8 bars. | [V] | same |
| G4–5: the candidate plays an unseen melody in the right hand, with left-hand chords over the examiner's bass. | [V] | same |
| G6–7: minor keys, inversions, figuration; the examiner plays the melody. | [V] | same |
| G8: "only the opening tonic chord is given"; diatonic I–ii–IV–V / i–iv–V–VI chosen by the candidate; "modulations may be added". | [V] | same |
| The booklet gives 10 marks; an overview page says 8. | [I] | conflict noted |
| **AP Music Theory 2025 free response:** Q5 realize a figured bass in four voices; Q6 four voices from Roman numerals; **Q7 "Complete the bass line for the melody below"** with Roman numerals and a final PAC (soprano and bass only). AP is first-year college theory. | [V] | https://apcentral.collegeboard.org/media/pdf/ap25-frq-music-theory.pdf |
| **US university keyboard proficiency (SJSU):** "Harmonize a simple melody at sight using I, IV, and V chords in the left hand." | [V] | https://sjsu.edu/music/current-students/piano-proficiency-exam.php |
| Other schools: Austin College (same wording); Southeastern (I, IV, V + ii / iii / vi / V/V); Minot State (must include a secondary dominant). | [I] | snippets |
| ABRSM Theory Grade 6: "indicate suitable chords" for a diatonic melody of about 8 bars; Grade 7 adds figures to a bass. | [I] | secondary (mymusictheory; an old syllabus copy) |
| Berklee: Reharmonization Techniques sits after Harmony 3–4 (HR-211/212 → HR-325). | [I] | snippets |
| Berklee Online's reharm course needs Music Theory 201. | [V] | §2.1 |

**Assessment methods across them** [I, from the rows above]:
1. **Chosen chords under a given melody**, judged on: a chord tone (or a valid tension, in jazz) on each strong melody note; a correct cadence at phrase ends; a sensible bass (AP Q7); and, from G6 or AP, inversions / figures.
2. **At sight** (LCME G4–8, proficiency): untimed preparation, then a steady performance. Fluency counts as well as correctness.
3. **The learner's own choice is free.** Any valid harmonization passes. LCME G8 names only the allowed chords, not one answer. [V]
4. **Jazz reharm is a portfolio / arranging task** in courses (Berklee, Levine Ch. 16). This session found no graded exam of it. [I]

### 2.6 The ear side
| Claim | Tag | Source |
|---|---|---|
| Berklee "Harmonic Ear Training 1/2" trains hearing progressions; its course description does not mention substitutions. | [I] | https://college.berklee.edu/node/2270601 |
| No course or book was found that trains hearing tritone subs as such. | [I] | search, 2026-12-14 |
| The app has an ear ladder for spotting a substitution: `reharm-spot`, 4 levels. L1 iii / vi for I, ii / IV; L2 secondary dominant, backdoor, related ii; L3 tritone and borrowed iv / ♭VI / ♭VII; L4 ii–V chains, planing, Coltrane, chromatic dominants (2-bar span). | [V] | repo `src/engine/reharmSpot.ts` `LEVEL_SUBS` |
| Other app ear items: `ct-degree` (the held note's degree), `func-color` (pull or paint), and the games Hold the Note, Third Jump and Dark Side. | [V] | repo `src/engine/topicsReharmColor.ts`, HARMONY-REHARM §7 |

**One finding.** `reharmSpot.ts` builds its substitutions with its own functions (`applySub`, the 2-bar span). The playable devices in `reharm.ts` (`deviceBars`) are a second engine for overlapping devices (tritone, backdoor, borrowed). The ear ladder also has diatonic subs, the secondary dominant and the related ii, which `reharm.ts` lacks. This breaks "one shared engine per concern" (CLAUDE.md). [V: both files read]

## 3. The difficulty steps inside a level (answer 1)

The literature gives three independent axes of difficulty. The app's ladders already use them. [I, synthesis]

**A. Scope (how much melody):**
one note → the note in an **asked** function ("make C the 3rd") → the note in a **free** function (N different chords) → a **two-note cell** (both notes must fit, or the chord changes between them) → a **4-bar phrase** → a **whole tune** (8–32 bars).
- One note is the jazz drill (§2.2).
- The phrase and whole-tune steps are the exam task (LCME 4 → 8 bars, §2.5).
- The two-note cell is the bridge: with a stepwise melody, a passing note may be a non-chord tone on a weak beat. That is the rule of `checkMelody`: notes on beats 1 and 3, notes of a beat or longer, and notes where a chord starts. [V repo `reharm.ts`]

**B. Vocabulary (which chords may be used), in the order of §2.1:**
1. diatonic triads: I–V → I–IV–V → + ii, vi (LCME G1 → G3 → G8);
2. diatonic 7ths and the note as 7th; diatonic substitution (iii / vi for I; ii for IV);
3. secondary dominants and related ii (Felts "adding dominant and subdominant chords"; Minot State; `reharm-spot` L2);
4. tritone subs, the added ii–V, passing diminished, backdoor (Levine Ch. 6 / Part III; `k-reharm-4`, `k-tune-7`);
5. the note as tension (9, ♯11, 13, ♭9 …) (§2.2; `k-ctone-4`);
6. modal interchange (Felts; Berklee; `k-tune-10`);
7. chromatic: approach chords, constant structure / planing under the melody, chromatic mediants (Felts Ch. 15 [I]; `k-reharm-18`, `k-mediant`);
8. Coltrane substitutes and hybrid / upper-structure chords (Levine Ch. 15 [V]; Felts Ch. 16 [I]);
9. Harris 6th-diminished: **held** until a primary text is verified (§2.3).

**C. Freedom and time:**
the chords given and voiced (Melody with chords) → the device given, place given → the device given, place chosen → free → at sight → in tempo. Untimed first, then the tempo ladder (owner rule, memory `rubato-then-tempo`).

## 4. Where it is taught, and at what level (answer 2)

| Where | What | App level (Level = Grade, owner 12-11) |
|---|---|---|
| LCME Keyboard Harmony | I–V (G1) → I–IV–V, 8 bars (G3) → unseen melody + LH chords (G4–5) → minor, inversions (G6–7) → free diatonic + modulation (G8) | L1 → L8 [V] |
| University keyboard proficiency | I–IV–V at sight (SJSU [V]); + secondary dominant (Minot [I]) | ≈ L3–L5 [I] |
| AP Music Theory / first-year college | the bass line + Roman numerals for a melody (Q7) | ≈ L5–L6 [I] |
| ABRSM theory | chords for a melody, Grade 6 [I] | L6 [I] |
| Jazz: Berklee reharm course, Levine Part III | devices on standards, after the core harmony courses | beyond the core: ≈ L6–L8+ [I] |

**Reading.** The classical "choose chords under a melody" starts at **Level 1**, and it is **optional** at LCME (an alternative to sight reading) [V]. Jazz reharmonization starts **after** the voicing and ii–V work, at about L6, and runs past L8 [I]. Two lanes, one skill.

## 5. How it is assessed (answer 3)

See §2.5. For the app, four checks, each measurable from MIDI [I]:
1. **Contains:** the melody note sounds in the chord (on top, from the voiced steps on).
2. **Role:** the note's role in the played chord is the asked one (root, 3rd, 5th, 7th, 9th, ♯11, 13, ♭9 …), or is any non-avoid role on free steps. This reuses `roleOf` (reharm.ts) and the chord-reading of `ctFreeAnalyze.ts`. [V repo]
3. **Quality:** the played notes form the asked or declared chord quality. For device steps, the chord is a valid result of the device in that bar (`deviceBars`).
4. **Cadence and bass (classical lane):** phrase ends close on V–I, IV–I or a half cadence, and the bass forms a line (AP Q7). [V AP]

Voice leading (average motion per voice) is feedback only. The exception is `k-ctone-7`, whose existing step-motion check is part of its pass and is frozen. [V repo HARMONY-REHARM §2]

## 6. What the app has today (repo survey)

| Item | What it is | Today's sub-area (STEP_SUB) and level (A §7) |
|---|---|---|
| `k-ctone-1…7` | one note: six triads, seven 7ths, drop 2 on top, tensions, a phrase in tempo, the counter-line, 8 free chords | 1–4, 7 → Build (L2, L4, L6, L7, L8); 5, 6 → Connect (L8) |
| `k-reharm-1…10` | voicing / progression drills: altered dominants, minor ii–V, ballad, **4 = reharmonizing (tritone, backdoor, passing dim, ii–V)**, modal, chains, solo, pedal, borrowed colours, planing | Build / Connect / Comping / Left hand |
| `k-reharm-11…24` | colour devices as progressions; **18 = planing under a given melody**; **23 = each device under one held note**; **24 = each device in a ii–V–I, melody on top** | Connect (18 → Melody with chords) |
| `k-tune-7…10` | a head reharmonized (tritone + ii–V; backdoor / dim / cliché; Coltrane; borrowed) and comped, melody over | Connect L8 |
| `k-tune` own (`tn-own~<plan>`) | ReharmStudio: the player picks a device per bar; conflicts with the melody shown | (k-tune) |
| `k-harm-1…12` | "Harmonise a melody": in fact it voices the **given** chords under a head (shells, four-way close, drop 2, drop 3, styles). The learner does not choose the chords. | Melody with chords |
| ear `reharm-spot` 1–4, `ct-degree`, `func-color`, games | hearing the substitution | Ear course |

**Findings** [V repo]:
- **No piano step asks the learner to choose the chords for a melody** (the LCME / AP / proficiency task). The exceptions are `k-ctone-7` (one note) and ReharmStudio, which chooses from a device menu and is not graded as a skill.
- `k-harm` and `k-tune` run on `HEADS`. The served heads are app-written (`corner-bench`, `long-way-round`, …). Under the owner's 2026-12-14 rule (memory `standards-chords-only`), melody skills move to PD folk tunes. The songbook holds **40 non-`own` PD tunes**; 7 are `own` and must not be used.
- Reharm steps are spread across Build, Connect, Melody with chords and Comping, so no level shows "how well do I reharmonize".
- There are two substitution engines (`reharm.ts`, `reharmSpot.ts`); see §2.6.

## 7. Placement (answer to step 2)

**Options weighed:**

| Option | For | Against |
|---|---|---|
| (a) **sub-area of Harmony & voicings** | It is a harmony skill (chord tones, roles, devices). Build and Connect are its prerequisites. The owner places it in Harmony. | Adding it as a gate would change promotion. |
| (b) part of Solo piano | the final product is often a solo-piano arrangement | Reharm is the **choice** of chords; the texture is a separate skill (owner 2026-12-14: Solo piano is a variation axis on a reharm take, not its home). Melody with chords already gates from L2 and would grow a second meaning. |
| (c) its own area | visibility | A 10th piano area means a new skill-map axis, a new balance-ledger slot (DA) and a new level-test section. That is heavy for content that is still thin, and the owner did not ask for it. |

**Recommendation: (a), with the coordinator's and the owner's split, and one disagreement.**
1. **"Note in a function" stays in Build** as the lower Build steps. It is Build in reverse. A §7 already places `k-ctone-1` at B2.1 (L2), `k-ctone-2` at B4.6 (L4), `k-ctone-3` at B6.6 (L6) and `k-ctone-4` at B7.1 (L7). Nothing moves there. [V repo]
2. **A new Harmony sub-area `reharm`** ("Harmonizing & reharm") holds phrases and melodies: two-note cells and up, devices under a melody, whole tunes, the player's own reharm. It is **non-gating (credit only) in v1**, like `sing`.
   - The existing reharm steps (`k-ctone-5/6/7`, `k-reharm-4/18/23/24`, `k-tune-7…10`) are **linked, not moved**: they keep crediting Build / Connect / Melody with chords.
   - Moving them would take the hardest L6–L8 items out of gating sub-areas and lower those bars (red team, 2026-12-14).
   - Reharm's own level comes from new items only (SPEC-REHARM §0).
   - Evidence: LCME makes keyboard harmony an **alternative** to sight reading [V], and no jazz exam grades reharm as such [I].
   - Benefit: the frozen pass and promotion rules stay untouched. Shown levels never fall.
3. **Solo piano is a variation axis** on a reharm take: the reharmonized result played with the melody on top over an LH pattern or a solo-piano voicing. It credits Solo piano · melody with chords through the matrix. This needs an owner check against Q22 (a variant credits Touch or Time only); see the spec, Q3.
4. **Where I disagree with "opens at advanced levels":** the **classical lane** (choose I–V, I–IV–V … under a PD melody) is a Level 1–3 skill by every graded source (LCME G1/G3, SJSU) [V]. If the sub-area opened at L4–5, the most-examined form of the skill would have no home. Because the sub-area is non-gating, an early classical lane costs no promotion. **The jazz lane opens at L5** (phrases with secondary dominants / related ii) and L6 (devices under a note), as the coordinator proposed.

**Practice order** [I]: Build at level L (the chord types) → Connect at L → **Reharm at L** (the chords of Build L, under a melody) → Comping on the reharmonized changes → Improvisation over them (Lines; beyond). Melody with chords at L−1 comes before the phrase / tune reharm steps at L (you voice given chords under a melody before you choose them).

## 8. Open
- Felts' full table of contents, Levine's Ch. 13–14 subsections, Terefenko's chapter: not seen.
- The Goldings handout (HARMONY-REHARM (verify)).
- A primary Harris text for scale-note harmonization.
- The official ABRSM syllabus (Grade 6 melody harmonization).
- The Bach chorale edition check (chorales.ts header).
