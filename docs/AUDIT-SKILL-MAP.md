# Skill map audit (2026-11-29)

**Scope.** This audit covers Progress → Skills (`src/ui/SkillMap.tsx`) and the "Progress by area" card (`src/ui/AreaProgress.tsx`) on every course. Both read the same data: the course sections (`src/engine/courseSections.ts:24-58`) and their ranks (`src/engine/sectionRank.ts`, 0.147.0). I compared them with SPEC-HOLISTIC-2 §1.1, §1.7 and §1.10, with RESEARCH-TOP-TIERS, with the ladder areas (`src/engine/drills/ladderAreas.ts`) and with the daily flows: the key session (`keyIndex.ts keyLadder` + `keyCoach.ts`), the workout (`workout2.ts`), the coach and the path.

**Method.** I read the code, then ran a throw-away script (vitest from the scratchpad; nothing was added to the repo) over the real catalogue. It did three things:
- tiered every drill (all levels × default keys);
- mapped every key-session rung and matrix cell to its section;
- ran `sectionRanks` on four made-up profiles.

There is no seed of the owner's own profile (`tests/progressData.test.ts` holds only small fixtures), so profile **A** is built to look like it. A is a piano key-session player (jazz focus) who plays every rung of content tier T0–T3 in C, E♭, D, G and B♭: T0–T1 rungs clean at their target, T2 rungs at 90 % of it, T3 rungs at 70 %. No user data was queried.

**How a skill moves today (one rule for every axis).** `sectionRanks` does four things:
- An axis's rank is `playerTier`: the highest **T tier** at which items are clean at ≥ 97 % of their target in ≥ 2 keys (`drills/tiers.ts:79`).
- An item's T tier is `itemTier`, which is just **notes per second at its target tempo** (`tiers.ts:63`, `tierBounds.ts:26`).
- The radar value is (tier + 1 + bar) / 9.
- Time, Rhythm & groove (guitar) and Time & groove (bass) also average in `timingScore`. By ear and Reading switch to the clean share of fresh ear / sight takes once there are 12 of them (`courseSections.ts:68`, `:86`).

The rule was written for scales. Most of the findings below come from using it on everything else.

---

## 1. The axes, course by course

"Max T" is the highest tier any drill of the axis can carry. "T0 %" is the share of the axis's drills that are tier 0 by tempo.

### Piano / keys

| Axis (id) | en / he | Plain definition | Data source | Separate? | Daily flows that feed it (how often) | Realistic state (profile A) |
|---|---|---|---|---|---|---|
| technique | Technique / טכניקה | Scales, arpeggios, modes, fingers, hand independence; also the approach licks | `courseSections.ts:26`, 10 families (171 levels, 10,113 drills); max T8 | Yes | Key session rows A/B/C/D every session (73 of 201 major rungs); workout technique block = the same matrix | Grade 5 (T4), bar 0 %, radar 56 %. Lifted by `k-keylick` licks of content T0 that tier as T4 by tempo |
| tone | Dynamics / דינמיקה | Touch, dynamics, balance, pedal, phrasing; **plus classical pieces** | `:27`: control, k-pedal, k-classic (28 levels); 27 % T0 | No: the rank is tempo, not touch | One `control` rung (content T3) in the key session; nothing else daily | "Getting started" (T−1), 8 %, after 10 items |
| time | Time / זמן | Steady time, subdivision, meters, polyrhythm | `:28`: k-rhythm, k-odd (14 levels) + `timingScore` over all keys items | **No**: unplayed it shows timing × the best other axis (`sectionRank.ts:93-103`) | Never served by the key session; only through style block H | "Measured in every take" 38 % (= 0.57 × harmony's 0.67), with nothing in the section played |
| harmony | Harmony / הרמוניה | Chords, voicings, voice leading, cadences, harmonised scales, reharmonisation, Barry Harris 6th-diminished | `:29`, 13 families (200 levels, 11,844 drills); **83 % T0, max T5** | Partly: rank = speed of the few broken-chord items | Key session rows S/E (73 rungs) every session; the R block's "hear and continue" also lands here | Grade 6 (T5), 67 %, the highest axis. Comes from fast arpeggiated `k-sharm` items of content T0–T1 |
| comping | Comping / ליווי | Code text: "playing a song: accompaniment, textures, with a band". Holds LH bass patterns, stride, solo textures, tunes, gig charts, pop, Latin, gospel, organ, true comping | `:30`, 13 families (159 levels); **71 % T0** | Partly | Only style block H (2 levels per style near the tier; for a jazz focus, `k-comp`) | Not started |
| improv | Improvisation / אלתור | Harris lines, bebop vocabulary, triad pairs, solos by rules, habits | `:31`, 10 families (134 levels) | Yes | Key session rows F/G **from T5 only** (T4 in the matrix). The workout's improvisation block writes `settings.improvBest` (`App.tsx:4962`), **not** this axis | Not started, after weeks of key sessions |
| byear | By ear / משמיעה | Hear it and play it | `:32`: k-ear, k-phrase; value = fresh-ear clean share after 12 takes (`courseSections.ts:86`) | Yes, but in two units (see F6) | Key session block R, one rung a session, by need | Grade 4 (T3) from `k-phrase` content T0; 44 % |
| reading | Reading / קריאה | Playing at sight | `:33`: k-read; value = sight clean share | Yes | **None** in the workout or key session. The opt-in "sight dose" strip in the Drills hub, one item a day | Not started |

### Guitar

| Axis | en / he | Definition | Source | Separate? | Daily flows | Notes |
|---|---|---|---|---|---|---|
| technique | Technique / טכניקה | Fretting, picking, legato, speed | `:36`, 8 families | Yes | 27 of 141 key-session rungs | Scales and arpeggios are **not** here (unlike piano) |
| harmony | Harmony / הרמוניה | Chords, voicings, chord-melody, Harris harmony, **jazz comping (`g-jazz` comp kinds)** | `:37`, 13 families; 61 % T0 | Partly | 59 key-session rungs | Holds chord-melody (solo guitar) and comping |
| rhythm | Rhythm & groove / ריתם וגרוב | Comping, riffs, meters, steady time, tunes, gigs, prog, Latin, soul | `:38`, 10 families + `timingScore` | Partly | 3 key-session rungs (block E) | Comping is split between this axis and Harmony |
| improv | Improvisation / אלתור | **Scales, arpeggios,** lines, solos | `:39`, 10 families | Yes | 51 rungs (scales count here) | Scale practice moves Improvisation, not Technique |
| byear / reading | By ear, Reading | As on piano | `:40-41`; reading max T4 | Yes | R block / sight strip | Fed by piano takes too (F7) |

### Bass

| Axis | en / he | Definition | Source | Separate? | Daily flows | Notes |
|---|---|---|---|---|---|---|
| technique | Technique / טכניקה | Plucking, fretting, length, slap, upright | `:44`, 12 families | Yes | 16 of 109 rungs | 35 % of drills are T8 by tempo |
| groove | Time & groove / זמן וגרוב | Pocket, feels, styles, meters | `:45`, 14 families + `timingScore` | Partly | Matrix only (style cells) | 57 % on the radar with **nothing played** (timing × best) |
| lines | Lines & harmony / קווים והרמוניה | Chord tones, scales, walking, form, tunes | `:46`, 12 families | Yes | 77 rungs, the bulk | Scales sit here, not under Technique |
| improv | Improvisation / אלתור | Fills, lines, solos | `:47`, 7 families; **83 % T8** | Degenerate (F2) | 15 rungs from T4 | First Harris-line level → **Diploma, full bar** |
| byear / reading | By ear, Reading | As on piano | `:48-49` | Yes | R block / sight strip | |

### Drums

| Axis | en / he | Definition | Source | Notes |
|---|---|---|---|---|
| technique | Technique / טכניקה | Strokes, rolls, rudiments, brushes | `:52` | Tiered on the **piano** notes/s table (`drillInst` has no drums case, `tierBounds.ts:58`); RESEARCH-TOP-TIERS §6.3 tiers drums by rudiment family |
| groove | Time & groove / זמן וגרוב | Steady time and grooves | `:53` | No `timing` flag, unlike the other three instruments |
| coord | Coordination / תיאום | Four limbs | `:54` | Clear and distinct |
| styles | Styles & meters / סגנונות ומשקלים | Latin, Middle-Eastern, prog, odd meters | `:55` | Overlaps Groove: the spec has a single "grooves/styles" area (§1.10) |
| form | Fills & form / מעברים וצורה | Fills, landings, solos over a form | `:56` | 77 % of drills are T4 |
| reading | Reading & ear / קריאה ואוזן | Notation, syncopation, **ear** | `:57` | The value comes from sight takes only; `d-ear` counts only through levels |

### Ear & theory, and Voice

Neither course has sections. Both use `EarSkillMap`: Elo ratings per skill (`rating.ts:29`), shown as a radar plus area rows.
- **The radar always draws all 7 domains** (`SkillMap.tsx:235`: `n = DOMAINS.length`). So Ear shows Voice, Creative and Instrument & sound, and Voice shows six axes it does not teach.
- The owner's 2026-11-19 fix ("the ear radar showed Voice") lives in `courseAxes` (`Stats.tsx:439`). Nothing calls `courseAxes`, so it is dead code, and so is `sectionAxes`, which only `courseAxes` calls.
- The Voice list shows singing / technique / agility. Voice takes also rate improv (scat), sight-singing and timing (`voiceFamilies.ts:721-757`), and the spec's voice areas are pitch, time, range/agility and harmony (§1.10).

---

## 2. Findings

### F1. The rank measures speed, not the skill (every axis except technique)
`itemTier` = notes per second at the target. This works for scales (ABRSM / RCM grade them by speed). It means nothing for voicings, comping, reading or ear. SPEC-HOLISTIC-2 §1.7 and §1.10 rank by **content tier**, with fixed-tempo areas for harmony, voicing, reading and rhythm, ≥ 2–3 distinct exercises and the tier guard. That rule exists only in the harness (`src/engine/measure/sim/rank.ts`) and is not wired to the map. What the simulations show:

| Profile | Result | Why it is wrong |
|---|---|---|
| B: every level of cadences, voicings, k-cadlib, k-sixdim and k-reharm mastered, 12 keys (5,772 items) | Harmony **Grades 2–3** (T2), bar **0 %**, radar 33 % | The top of jazz harmony reads as an early-intermediate grade, and the bar can never move |
| A: owner shape, content ≤ T3 | Harmony **Grade 6** (T5) | Fast broken-chord scale harmonisation (content T0–T1) beats real voicing work |
| C: k-comp, k-brazil, k-souljazz and k-montuno all mastered | Comping **Grade 4** (T3), bar 0 % | It hits a ceiling |
| D: bass, first 3 levels of b-walk and b-harrisline | Improvisation **Diploma**, full bar; Lines Grade 4 | Bass bands jump to T8 at ♩110 eighths (`tierBounds.ts:19`). RESEARCH-TOP-TIERS §2.3 says bass tiers come from content |

Per-axis ceilings by tempo: piano Harmony T5, By ear T5, Reading T5; guitar Reading T4. Bass can only reach T0/2/3/5/8, so the names "Grade 1", "Grade 5", "Grade 7" and "Grade 8" never appear on bass.

### F2. Degenerate or unreachable axes

| Axis | Problem |
|---|---|
| keys Harmony, Comping | Mostly T0. Voicing-only practice leaves the bar at 0 for good (B, C) |
| bass Improvisation (83 % T8), bass Groove (44 % T8), bass Technique (35 % T8) | Reach Diploma in the first weeks |
| keys Time, guitar Rhythm & groove, bass Time & groove | All three average the same `timingScore`. When unplayed they show timing × the best other axis, a copy of another axis. Piano Time is "started" only by k-rhythm / k-odd, which no daily flow serves |
| keys Dynamics | Ranked by tempo, though its content is touch. Also holds the classical **pieces** (k-classic), which are repertoire |
| By ear, Reading | Two units on one axis (F6) |
| Ear / Voice radar | Shows domains the course does not have (§1, Ear & theory and Voice) |

### F3. Overlaps (the same kind of item feeds two axes)
Every family sits in exactly one section (checked: no orphans, no duplicates). The overlaps are by content, plus two shared measures:

| What | Where it lands | Size |
|---|---|---|
| The timing of every take | Time (keys), Rhythm & groove (guitar), Time & groove (bass), and through them the technique practice behind it | All items |
| Comping material | keys Harmony: voicings-11 "Comping rhythms: Charleston…", -15, -17 "LH comps, RH improvises", k-cadlib `~charleston~comp`, k-reharm-5 "Modal comping". keys Improvisation: k-ctx `cx-*-comp`, k-bebop `bb-compsolo`. guitar Harmony: `g-jazz` comp kinds and `g-ctx` comping | 4 levels + the k-cadlib Charleston / four-beat charts + the k-ctx / g-ctx comp items, all outside Comping |
| Harmony content inside Improvisation | Harris `h3`–`h13` chord kinds, `k-tpair` close/spread/block/comp (ladderAreas marks them harmony) | 360 drills (keys), 108 (guitar) |
| Line and scale content inside Harmony / Technique | keys Harmony 228 line-jazz + 156 scales drills; Technique 312 line-jazz + 48 harmony | — |
| Melody and solo inside Comping | k-tune "Embellish…", "Solo over the reharm"; k-tex and k-gig solo-piano arrangements | k-tune 11–15, all of k-tex (18) and k-gig (12) |
| Ear rung inside Harmony | key-session R block "hear and continue" (`k-sharm`) counts for Harmony, not By ear | 1 rung / session |
| Memorised material in rank | k-keylick (Technique), k-pop, k-tune, k-gig (Comping) feed rank. Spec §1.10: licks, tunes and k-pop are **coverage only**, never rank | — |
| Sections and ladder areas disagree | e.g. `control` is area *scales* but section *Dynamics*; `fingers` is area *independence* but section *Technique*; spec areas (§1.10: scales, arpeggios, independence, harmony/voicing, line-jazz, reading, rhythm) ≠ map sections | Two taxonomies in parallel |

### F4. Axes daily practice never or barely feeds (piano, jazz focus)

| Axis | Key session / matrix | Workout | Verdict |
|---|---|---|---|
| Reading | none | none (only "Reading" preset / sight strip, opt-in) | **Never** |
| Time | none (style H only) | none | **Never** (its value is borrowed from other axes) |
| Improvisation | rows F/G from T5 (matrix T4) | improv block → `improvBest`, not the axis | **Never below T4–T5**, even for an improviser |
| Comping | style block H: 2 `k-comp` levels near the tier | none | Rarely |
| Dynamics | 1 `control` rung (T3) | none | Rarely |
| By ear | 1 rung / session (block R) | none | Lightly |
| Technique, Harmony | every session | technique block | Yes |

Guitar puts its scale rungs on Improvisation, so Technique gets only 27 of 141 rungs. Bass Groove gets no key-session rungs at all.

### F5. Unclear names. Comping is the main example
- **What comping means in jazz pedagogy.** To *comp* is to accompany with chord voicings placed in rhythm. A comper plays behind a soloist (the pianist or guitarist in a band), or, on piano, puts left-hand voicings under the right-hand melody or solo. It is harmony × rhythm × listening, with no melody. Levine's *Jazz Piano Book* treats voicings and comping as separate chapters, and the repo's own Siskind source names "free comping" as its own skill.
- **What the app's axis holds:** whatever "playing a song" means. That is LH bass patterns (Alberti, stride, boogie, walking LH), solo-piano textures (melody + LH), tunes (roots → reharm → embellish → solo), gig charts, pop, and style comping (bossa, montuno, gospel, organ, soul-jazz). True comping is a minority: `k-comp` (4 levels), the style families, `k-souljazz`. Most textbook comping material sits in **Harmony**.
- **What it measures:** the same thing as every axis, the tempo of written notes, on items that are 71 % T0. The free-comping grader (`freeCompAnalyze.ts`: density, variety, anticipations, chord-tone hits) is the one real comping measure. It affects only that item's pass, not the axis.
- **History:** SPEC-COURSE-SECTIONS named this section "ליווי וזמן" (accompaniment & time). Time moved out on 2026-11-21, and the remainder kept the English name "Comping". The Hebrew **ליווי** ("accompaniment") still fits the content better than the English does.
- **Other unclear names:**
  - "Dynamics" (id `tone`) holds touch, pedal and pieces.
  - Guitar "Rhythm & groove" holds tunes and gigs.
  - Guitar "Improvisation" holds plain scales.
  - Drums "Reading & ear" is measured from reading only.
  - Bass "Lines & harmony" holds scales.

### F6. Two units on one axis (By ear, Reading)
- The row shows a T-tier name and its bar.
- Past 12 channel takes, the radar point is the **clean share of fresh takes** (accuracy, 0–1).
- So 80 % on By ear can sit next to "First steps".

### F7. Cross-course leak
`channelCounts` and `channelProfile` sum fresh-ear and sight takes over **all** items, with no course filter (`channel.ts:42`, `:56`). A pianist's sight-reading therefore moves Guitar, Bass and Drums Reading, and piano phrases-by-ear move guitar By ear. `timingScore` is filtered to the course; the channels are not.

---

## 3. Proposed taxonomy

**Rules for every axis.**
- Each axis has one measurement source.
- Ranks use the **content tier** (SPEC-HOLISTIC-2 §1.7, `measure/sim/rank.ts`). Notes per second ranks only the speed-graded axes (Technique). Every other axis plays at a fixed tempo and passes on correctness and placement.
- Memorised material (licks, tunes, pieces) goes to **Repertoire**, the axis beside rank that the spec already defines (§1.10), never into rank.

**Pedagogical basis (verified).**
- RCM / ABRSM split the exam into repertoire, technical work, sight-reading and aural.
- The ABRSM jazz syllabus adds improvisation and quick study.
- Jazz method books split voicings, comping and lines.
- Barry Harris separates the 6th-diminished *harmony* (chords and their movement) from his *line* rules (scale rules, arpeggio and chromatic devices); see docs/BARRY-HARRIS-THEORY.md.

### Piano (8 axes + Repertoire)

| New axis (en / he) | One-line definition | Measurement source | Old → new |
|---|---|---|---|
| Technique / טכניקה | Scales, arpeggios, fingers, hand independence, octaves at speed | `itemTier` (notes/s), as now | technique minus k-keylick |
| Touch / מגע | Dynamics, articulation, balance, voicing the top, pedal | Control takes passing their velocity / articulation goal (`facetControl` goals); content tier | tone minus k-classic |
| Time / זמן | Steady pulse, subdivision, meters, polyrhythm, swing | Its own: timing-pass share at the tier's tolerance (`tierTiming`) over all course takes, plus k-rhythm / k-odd by content tier. Never × another axis | time |
| Harmony & voicings / הרמוניה וקולות | Building and connecting chords: shells, rootless, drop 2/3, 6th-diminished, voice leading, cadences, reharmonisation | Chord correctness (`harmonyGrade`); content tier, fixed tempo | harmony minus comping-rhythm levels |
| Comping / קומפינג (ליווי בקצב) | Voicings in rhythm behind a melody or soloist: Charleston, anticipations, bossa / montuno / gospel figures, free comping, comping with the band | Hit placement against the comp rhythm + chord correctness; `freeCompCheck` on free levels; content tier | k-comp, k-brazil, k-montuno, k-gospel, k-souljazz, k-organ, voicings-11/15/17, k-cadlib comp kinds, k-ctx / bebop comp items |
| Solo piano / פסנתר סולו | Both hands alone: LH bass patterns and stride, melody + LH, textures | Content tier; both hands' timing | accomp, k-lh, k-tex, k-nola, k-reharm-7 |
| Improvisation / אלתור | Lines and vocabulary over changes: Harris lines, bebop, triad pairs, solos by rules | Content tier of line items **+ improvisation-block scores** (`improvBest`) | improv (harmony kinds moved to Harmony); k-keylick as coverage |
| By ear / משמיעה | Hear it and play it, fresh material | Fresh-ear clean share **of this course**, one unit | byear |
| Reading / קריאה | Playing at sight | Sight clean share **of this course**, one unit | reading |
| Repertoire (beside rank) / רפרטואר | Tunes and pieces learned and kept | Count + hardest card (spec §1.10) | k-tune, k-gig, k-pop, k-classic |

### Guitar
The piano axes, with these instrument changes:
- **Technique** gains g-scales and g-arps.
- **Harmony & voicings** keeps chords, voice leading and Harris harmony.
- **Comping** = g-rhythm, g-brazil, g-guajeo, g-soul, g-jblues comp, and the `g-jazz` / `g-ctx` comp kinds.
- **Chord-melody** (solo guitar) = g-cmel, g-cmarr, g-solojazz. It replaces Solo piano.
- **Time & feel** = g-meter + timing; riffs (g-riff, g-prog) go to Time & feel or Repertoire.
- **Improvisation** = lines only.
- g-tune and g-gig go to Repertoire.
- Touch stays with Technique (g-lead), as the guitar syllabi do.

### Bass
Keep the six axes; they are already close to how bassists are taught (RSL: technical exercises, grooves, walking, reading). Three changes:
- Use content tiers (RSL grades of the material, RESEARCH-TOP-TIERS §2.3). This removes the Diploma inflation.
- Move b-scale to **Technique**, so Lines = chord tones, walking and form.
- Give **Time & groove** its own pocket measure. The timing and microtiming data already exist in `bassAnalyze`, but whether it is fit for the axis is **unverified**.

### Drums
Four axes, following spec §1.10 (rudiments, coordination, grooves/styles, reading), plus two:
- Merge Groove and Styles & meters into **Grooves & styles**.
- Keep **Fills & form**.
- Split **By ear** (d-ear) out of Reading.
- Tier rudiments by rudiment family (RESEARCH-TOP-TIERS §6.3), not the piano notes/s table.

### Ear & Voice
- Draw only the course's own areas on the radar. For Ear: pitch & harmony, time, memory, reading, plus improvisation with the jazz pack, as the dead `courseAxes` intended.
- Voice: pitch, time, range & agility, harmony (spec §1.10).

### New measurement needed

| Need | Exists? |
|---|---|
| Content-tier rank with distinct exercises and the guard | Yes, in the harness (`measure/sim/rank.ts`); not wired to the app |
| Content tier per item for non-ladder families (comping, solo piano, reading, ear) | Partly: rung `min`, `styleRungTier`, the guitar `grade` field. Missing for families outside the key ladder |
| Comping placement score as an axis input | Partly (onset timing per take, `freeCompCheck`); needs to be aggregated |
| Touch pass share | The take metrics exist; needs to be aggregated |
| Time as its own measure | `ewma.cv` exists; replace the "× best" fallback |
| Improvisation-block scores into the axis | `improvBest` exists; needs to be linked |
| Channel counts filtered by course | A one-line filter by family |

---

## 4. Decisions for the owner

| # | Decision | Recommendation |
|---|---|---|
| 1 | Rank every non-technique axis by **content tier** (the spec's §1.7 rule, already in the harness) instead of notes per second | **Yes.** It fixes F1/F2 (Harmony stuck at T2, bass at Diploma) and is what SPEC-HOLISTIC-2 already decided |
| 2 | Split piano "Comping" into **Comping** (voicings in rhythm) and **Solo piano**; move comping-rhythm levels out of Harmony | **Yes.** It matches jazz pedagogy and the Hebrew label. Guitar: Comping + Chord-melody |
| 3 | Move tunes, gig charts, pop lead sheets, classical pieces and licks out of rank, into **Repertoire** | **Yes.** Spec §1.10 already says memorised material never feeds rank |
| 4 | Make **Time** its own measure (timing-pass share at the tier), never "timing × best axis" | **Yes.** Show it as "measured in every take" with its own number |
| 5 | Put guitar scales/arpeggios and bass scales under **Technique** | **Yes.** It matches piano and the syllabi |
| 6 | Feed **Improvisation** from the improvisation block's scores, and serve line rungs before T5 | **Yes.** Today a daily improviser shows "Not started" |
| 7 | Add **Reading** (the sight dose) and **By ear** to the workout as a fixed 2–3-minute slot | **Yes, lightly.** Otherwise these two axes stay empty for daily users |
| 8 | Filter the channel takes by course; Ear / Voice radars show only their own areas | **Yes.** These are bugs (F7, §1 Ear & Voice); no product choice is involved |
| 9 | Rename "Dynamics" to **Touch** (מגע) | **Yes** |
