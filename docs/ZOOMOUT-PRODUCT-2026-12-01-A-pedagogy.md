# Zoom-out A: learning content and pedagogy (2026-12-01)

**Owner question.** "Before we declare the product finished and only needing tests for tweaking: are we there, or is there more work?"

**Scope.** This is a read-only audit of `redesign-v2` at HEAD `89c50bb4`, from the angle of what each course teaches. It is based on:
- the code catalogues and the counts below;
- the four gap studies of 2026-11-29 (RESEARCH-EXERCISE-GAPS-PIANO, -GUITAR-BASS, -DRUMS-VOICE, -EAR-IMPROV);
- RESEARCH-TOP-TIERS, SPEC-PROGRESS-MODEL v12.18 §3.4, SPEC-HOLISTIC-2 §8–§13 and §18, AUDIT-HOLISTIC-pedagogy-R3, SPEC-SCALE-SWITCHING and AUDIT-THEORY-HELP-2026-12-01.

Each gap was re-checked in the code today. Items built since 11-29 are marked. No new theory claim is made here: every canon reference carries the [V] or [PK] tag of the doc it comes from, and items still unverified are marked as such.

**Short answer.** **No, not finished.** The exercise catalogue is broad, deeper than any one syllabus on technique and jazz harmony. What is unfinished is three things around it:
1. **Real music.** There are almost no songs, pieces or heads to play.
2. **Measured content at some levels.** Some Ear levels and areas have too little round-eligible content for the Level 0–8 model to work honestly.
3. **Approved builds not yet placed.** The owner's own build item #1, scale switching, has its generator written, but no learner can reach it.

None of this is tweaking. It is content work, and three of the items block a launch-ready claim.

---

## 1. What exists today (counted in code)

| Item | Count | Source |
|---|---|---|
| Piano drill families / levels | 54 / ≈ 740 | RESEARCH-EXERCISE-GAPS-PIANO §0 |
| Guitar / bass families | 44 / 50 | RESEARCH-EXERCISE-GAPS-GUITAR-BASS |
| Drums / voice families | 29 / 28 | RESEARCH-EXERCISE-GAPS-DRUMS-VOICE §1 |
| Ear and theory topics (`TOPIC_GEN`) | 197 | `src/engine/topics*.ts` |
| Improvisation challenges (RBI) | 99, plus Track A rotation and Track B Harris | `improvRules.ts`, `rotation.ts`, `harrisTrack.ts` |
| Mini-lessons (each with "In depth") | 390 | AUDIT-THEORY-HELP §1 |
| Standards (own chord charts, by title) | 45 | `src/engine/standards.ts` |
| **Heads with a served melody** | **7**: 5 app-written originals, plus 2 19th-century PD songs (Foster, Root). 4 PD jazz heads (Indiana, Love Me or Leave Me, Mean to Me, My Blue Heaven) are charts only, awaiting owner verification | `src/content/heads.ts` |
| **Classical piano pieces** | **9 excerpts, one per grade** (Ode to Joy → Bach Prelude in C minor) | `src/content/classicalPD.ts` |
| PD songbook / voice songs | 49 / 25 | `songbook.ts`, `voiceSongs.ts` |
| **Named pop songs (chords only)** | **0** | grep, `src/engine` |
| Guitar / bass PD studies or pieces | 0 (only "Giuliani-style" right-hand patterns and Tárrega slurs as drills) | `guitar.ts:1642, :1724` |
| T0–T8 instrument ladders | piano, guitar, bass (0.146.0); voice capped at T7 by owner decision; drums T7–T8 set | RESEARCH-TOP-TIERS §4, §6 |

---

## 2. Verdict per course

| Course | State | Why, in one line |
|---|---|---|
| **Piano** | **Solid with gaps** | Technique, the Harris 6th-dim system, voicings, reharm, comping and RBI go beyond RCM/ABRSM technique and Levine's chapter list ([V] PIANO §5). What is missing: the switching ladder (built, not placed), a few jazz staples, reading at T7–T8, and repertoire (9 excerpts) |
| **Guitar** | **Solid with gaps** | Every brief topic has levels except slide/open tunings and manouche ([V] G-B headline). Missing: switching and position on cue (unbuilt, SW P6), Travis with a melody, block-chord soloing, any piece repertoire; reading stops near G7 |
| **Bass** | **Solid with gaps (thinner)** | Walking (Friedland order), grooves, slap and upright are covered. Missing: any scale or mode switching (SW P7 unbuilt); Latin lines are hidden behind `bass-latin-cells`, which is unverified; reading tops out near G7 |
| **Voice** | **Solid with gaps** | Broad from v-first to scat at 220 (T7 cap is an owner decision). The ceilings are content: sight-singing stops at 8 notes and a 6th; no harmonising by ear to a new line; no sung bass line; lyrics in English only, while voice is planned in 7 languages |
| **Drums** | **Solid with gaps** | 37 of the PAS 40, Reed and Chapin forms, Latin, odd meters, trading. Missing: PAS #30, #36 and #37, kit-voice balance, open–closed–open, modern styles as measured levels (today they exist only in games), and melodic soloing on the form |
| **Ear / Theory** | **Solid in breadth, thin per level** | 197 topics cover ABRSM/RCM/AP aural and theory topics plus jazz ear. But PM §3.4 counts tiers with fewer than 2 round-eligible exercises, so several levels cannot be honestly promoted (§3, gap 1). Written theory is mostly choice-only. Improvisation L1–L3 is empty |

---

## 3. Top gaps, ranked by learner impact

**Effort.** S ≤ 2 days; M = about a week; L = several weeks or an owner or legal dependency.

**Blocks.** Does it block a launch-ready claim? Each "yes" is my judgement, with the reason given.

| # | Gap | Courses | Evidence today | Effort | Blocks launch? | Planned where |
|---|---|---|---|---|---|---|
| 1 | **Ear levels without measurable content.** Tiers with fewer than 2 round-eligible exercises: Melody L2, L4, L5 (L7 has none); Harmony L0, L1; Rhythm L0, L3; Theory L2, L6; Sight-reading has 1 topic per tier; **Improvisation L1–L3 has 0** (`call-response` is two-choice) | Ear | PM §3.4 table (lines 915–922). PM's own note: a quick-format variant of a dictation topic closes a gap with no rule change | M | **Yes.** The Level 0–8 promise is the product's spine. A learner at those levels is "placed-only" or stuck | PM Ear-MAP-2 reports it as a warning only; **no build item owns it** |
| 2 | **Scale switching is not placeable.** SW0–SW6 and HS1–HS3 exist in `genSwitch` (P0, P1, P4 done), but no catalogue lists `k-switch` and no Path or session serves it. CH "through the changes" (P5), guitar (P6) and bass (P7) are unbuilt | Piano, guitar, bass | `generate.ts:5556`. `k-switch` appears only in `stages.ts:112` | P2 S–M; P5 M+M; P6 L; P7 M | **Yes for P2** (owner build item #1; the code is written but invisible). P5–P7: no | SPEC-SCALE-SWITCHING §10 |
| 3 | **Real music to play.** 7 served heads, 9 classical excerpts, 0 pop charts, 0 guitar or bass pieces. The real-music build (1A head list, region pool, embed registry, learn-a-tune, capstones, charted library past 120 standards) is **unbuilt** | All | §1 counts; HOLISTIC-2 §18 step 5; R3 §2.1 (1B denied outside the US) | L (legal checks and owner verification time) | **Yes, a minimum slice.** "Duolingo × Open Studio" with pop as the on-ramp needs songs on day one: the 4 waiting PD heads verified, about 10 more 1A heads, and the embed registry | HOLISTIC-2 §8, §18 step 5 |
| 4 | **Pop chord library** (chords only, plus an official embed; bridge concept named; riff guard) and `k-pop` grown to about 15 levels, guitar capo/DADGAD version included | Piano, guitar, bass, voice | 0 named songs; `k-pop` is small | M–L (curating plus a human verifier per chart) | **Soft yes.** It is the on-ramp the positioning promises | HOLISTIC-2 §11.1 |
| 5 | **Improvising from the melody**: a Konitz-style ladder from head → rhythmic variation → added notes → new melody. Only secondary sources were read, so the levels **must not carry Konitz's name until verified** | Piano, guitar, bass, voice | 0 hits; the `embellish` and `vary` graders exist | M | No | EAR-IMPROV I4 (top 2) |
| 6 | **Sight-reading ceilings.** Voice lines ≤ 8 notes, leaps ≤ 6th (generated now, so the memorising issue is closed; `vocal.ts:1099`). Piano, guitar and bass reading have no T7–T8; no transposition at sight; no duets or two-part singing | Voice, piano, guitar, bass | TOP-TIERS §6.4 ("out of scope, logged"); DRUMS-VOICE V3, V5 | M | No (but the "≈ ABRSM 8" hint is not met on reading) | Logged to HOLISTIC-2 §17.5 |
| 7 | **Jazz staples still missing on piano:** digital-pattern permutations and cycles (J1–J2), jazz waltz comping and lines (J6; the bass has it), minor pentatonic as its own item (J13), forward-motion lines (J5, [V] Galper) | Piano (J5 on all) | 0 hits for each | S–M each | No | PIANO top 10 #5, #7, #10 |
| 8 | **Ear jazz core:** walking-bass dictation note by note (E1), harmonic sequences (E2), harmonic rhythm (E3), the remaining NCT types, period and sentence | Ear (feeds bass) | 0 hits for each | M | No | EAR-IMPROV top 10 #4, #7, #9 |
| 9 | **Drums: completing the canon.** PAS #30 flam drag and #36/#37 drag paradiddles; kit-voice balance (RSL marks it at every grade, [R]); open–closed–open; modern styles promoted from the game library to measured levels | Drums | 0 hits (`kitBalance`, flam drag, drag paradiddle) | S–M | No ("all 40 PAS rudiments" is a marketing line once done) | DRUMS-VOICE top 10 #1–#7 |
| 10 | **Voice:** harmonising by ear to a new line (RSL test, [R]); sung walking bass ([V] Stoloff chapter); SOVT on slides and scales; rounds and duets; PD lyrics per voice language | Voice | none built | M | No (lyrics block voice in non-English markets only) | DRUMS-VOICE V1, V7, V15, V2–V3; HOLISTIC-2 §11.2 |
| 11 | **Written theory and composition are choice-only.** `harmonize` and `counterpoint` choose an answer. No 4-part writing graded per rule, no melody completion, no contrafact head (write over the changes), no 12-bar head, no trio road map | Ear / Theory, all | `topicsAD.ts:179`; HOLISTIC-2 §11.4 unbuilt | M–L | No | EAR-IMPROV T1, P-T1–P-T4; HOLISTIC-2 §11.4 |
| 12 | **Theory help inside drill runs.** 390 lessons exist, but drill, key-session, lick and vocal runs have no in-run link | All instruments | AUDIT-THEORY-HELP §1 | S–M | Soft (owner request today) | AUDIT-THEORY-HELP |
| 13 | **Guitar and bass top-tier musical forms:** Travis with a melody (G8), Wes-style block chords (G9), one lick through 5 positions (GP2), bass mode-switch vamps (B1) | Guitar, bass | `g-fingerstyle-4` has no melody; `b-impro-11` stays on one chord | M | No | G-B top 10; SW P6 and P7 |
| 14 | **Listening lab and whole-solo transcription.** Limited to own or PD recordings (US law: pre-1978 sound recordings, §303(b); release date counts) | Ear, all | transcription coach covers phrases only | M–L (legal) | No | HOLISTIC-2 §10 |
| 15 | **How to practise, taught explicitly.** Siskind's four-slot session, the lick flow and tune memorising exist (`practiceMethod.ts`). The 6-card micro-course and just-in-time strategy choice do not | All | `practiceMethod.ts:1–15`; §11.3 unbuilt | S | No | HOLISTIC-2 §11.3 |
| 16 | **Ear beginner on-ramp and capstones.** Units 1–2 have no fitting game (memory: beginner-game-gap); Ear units have no capstone material (R3 F3) | Ear | known open | S–M | No | R3 §3 F3 |

**Smaller items, not ranked:**
- Hanon 21–60 and tremolo (PD, deterministic, M).
- Partido alto on the kit.
- Bass Latin verification (owner).
- Manouche, slide and open tunings (owner scope question, G-B §6).
- Ligon outlines and an outside-playing ladder (EAR-IMPROV P-I1, P-I4).
- Expression and physical-approach briefs (HOLISTIC-2 §14–§15).

---

## 4. Against the canon (where the app stands)

| Canon | Coverage | Main hole |
|---|---|---|
| ABRSM/RCM technique (scales, arpeggios, double notes) | Full through RCM L10 ([V] PIANO §5); P18, HT arpeggio inversions over 4 octaves, still to be checked in the generator | — |
| ABRSM/RCM pieces | 9 excerpts, about 1 per grade, against tens per grade in a syllabus | Repertoire (gap 3); the piece coach with uploaded scores is the workaround |
| ABRSM/RCM sight-reading and aural | Aural broad; reading to the G8 quick study on piano only | Reading T7–T8 for guitar, bass and voice (gap 6) |
| Levine *Jazz Piano Book* chapters ([V] TOC) | A family for nearly every chapter | Pentatonic/fourths voicings (J7, still [PK]), jazz waltz (J6) |
| Aebersold / Coker method ([V] handbook) | Parts exist separately | The scale-per-chord ladder through the changes (gap 2 P5) |
| Barry Harris (BARRY-HARRIS-THEORY) | Deep: 6th-dim system, rules, the HS family rungs | Hidden `k-harrisline` levels waiting for owner verification (PIANO P16) |
| Bergonzi series ([V] titles) | Vol. 1 type, 2, 7 partly | Permutations (J1), intervallic (J9), rhythmic cells (I7) |
| Guitar: CAGED, 3nps, Leavitt reading, Berklee-type comping | Covered as separate shapes | Linking the shapes and positions on cue (gap 2 P6) |
| Bass: Friedland walking, RSL grooves, Simandl | Covered | Switching (P7), Latin lines hidden |
| PAS 40 ([V] sheet) | 37 / 40 | #30, #36, #37 (gap 9) |
| Voice: RSL vocals, Berkowitz, Stoloff | Broad | Harmony by ear, duets, sung bass, longer sight lines (gap 10) |
| EarMaster / functional ear apps | Broad, plus jazz ear beyond them | Per-level measurability (gap 1) |
| Composition / arranging (Berklee-type, ABRSM theory G6 melody writing) | Not present as graded writing | Gap 11 |

---

## 5. Recommended order (if the goal is "launch-ready")

1. **Gap 1:** quick-format, at-least-3-choice variants of existing Ear topics for every tier with fewer than 2 round-eligible exercises, plus a ≥ 3-choice `call-response` for Improvisation L1–L3. Then make Ear-MAP-2 **fail** the build on a content gap instead of warning.
2. **Gap 2 P2:** place `k-switch` (Train, block K, Path unit, course-change checklist).
3. **Gap 3, minimum slice:** owner verifies the 4 waiting PD heads; about 10 more 1A heads (R3 §2.1 list); the embed registry; learn-a-tune on those heads.
4. **Gap 4:** a starter pop chord library of about 20 charts, with `k-pop` and the guitar version.
5. Then gaps 5–16 in the order of the existing top-10 lists. Every ladder change goes through the curriculum-flow audit. The last whole-app flow audit dates from 2026-11-19, before T0–T8 and the offer gate, so it needs re-running.

## 6. Owner questions

1. Is a **minimum real-music slice** (gap 3: about 15 region-safe heads plus embeds) a launch condition? **Recommended: yes.**
2. Is the **pop chord library** (gap 4) part of launch, or the first update after it? **Recommended: a 20-chart starter at launch.**
3. Should Ear-MAP-2 **fail the build** on a level with no measurable content? **Recommended: yes, after gap 1 is filled.**
4. Should SW P5–P7 (through the changes, guitar, bass) go before or after the real-music slice? **Recommended: after. P2 goes first.**
