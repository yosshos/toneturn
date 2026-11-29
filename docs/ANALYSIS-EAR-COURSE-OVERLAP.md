# Analysis: does Ear & theory overlap the instrument and voice courses? (2026-11-29)

This was written by an analysis agent and saved by the main session. The scratch catalogue dump and scripts are in the session scratchpad under `ov/`.

**Owner's questions.**
1. Does Ear & theory partly overlap the piano, guitar, bass, drums and voice courses?
2. If it does, should the overlapping content leave Ear and live in the instrument courses?
3. Does Ear & theory still deserve its own course?
4. The owner's leaning: an instrumentalist who opens Ear should already have a level there and credit for what they know.

## Short answer

- **Overlap.**
  - 547 of Ear's 827 steps (66 %) teach a concept that an instrument course also uses.
  - 964 of the 2,297 instrument and voice steps (42 %) touch an Ear concept.
  - Almost all of this is **the same concept with a different skill**: Ear recognises it by ear, names it or reads it; the instrument courses play it.
  - True duplication is small:
    - 11 Ear steps are already shared by id.
    - About 20 Ear steps (about 80 instrument steps, 3.6 %) are still taught twice.
    - 7 Ear steps are instrument-only content in the wrong course: guitar chord shapes 6–7, scales on the neck 5, notes on the fingerboard 1–4.
- **Keep Ear as its own course.** Do not strip it. Exam boards and Berklee keep theory and aural as their own track, and the Ear-only learner needs the whole course.
- **Credit today flows, but unsystematically.** It comes through shared ids, about 4 bridges, 21 instrument question steps tagged with Ear skills, and rating shares. Nothing reaches the new Ear **levels**, so a pianist opens Ear with no level and no offer to skip ahead.
- **Recommendation: model A.**
  - One concept bank, with one id per concept across courses.
  - Credit by kind of evidence.
  - Instrument evidence never gives an Ear level by itself; a level always needs a passed Ear promotion round, offered at once ("From your piano: Harmony, Level 3 ready. A short check?").

## 1. Inventory: Ear's concept groups (827 steps; 283 are jazz-pack steps)

| # | Ear group | Steps (jazz) | Instrument parallels | Shared? |
|---|---|---|---|---|
| P1 | Pitch basics (high/low, fine pitch, in tune, octave) | 15 (0) | `b-ear` 1, `b-ext`, `v-pitch` | Parallel; `b-ext` writes a 0.3 share into pitch Elo |
| P2 | Degrees and home | 14 (0) | `k-ear` 1–2, `g-ear` 1 and 7, `b-ear` 2, voice sing-degrees and sing-home | degrees-135 and notes-degrees are the same ids in Voice; the `g-ear` tonic tag can ✓ find-tonic |
| P3 | Intervals | 13 (0) | `k-ear` 3, fret-intervals, bass-intervals, sing-intervals | Parallel; the `k-ear` 0.5 tag reaches 10 Ear steps |
| P4 | Chords and voicings | 66 (31) | key-shapes, key-jazz, voicings, `k-vl`, fret-chords, `g-chords`, `b-chord`… | chord-intro and major-minor are shared with Voice; sevenths with K/G/B |
| P5 | Progressions and cadences | 144 (76) | cadences, `*-cadlib`, `*-keys`, `*-harm`, `*-tune`, `k-reharm`; by-ear root finders | chord-numbers is shared; by-ear 0.5 tags reach 37 Ear steps; played families write 0.3 into cadences Elo |
| P6 | Scales and modes | 42 (20) | scales, `k-modes`, `*-tpair`, fret-scales, bass-scales, `v-scale` | scales-mm and mode-colours are shared |
| P7 | Barry Harris by ear | 67 (67) | harris, `k-sixdim`, `k-harrisline`, `g-harris`, `b-barry`, `v-barry` | Parallel; played families write 0.2–0.3 into `chords/barry` Elo |
| T1 | Theory on paper | 87 (16) | drum-values, `d-count`, `k-vl`/`g-vl`, `k-theory`/`g-theory` | drum-values duplicates note-values; `d-count` 1 and 3 overlap time signatures |
| R1 | Reading | 31 (0) | `k-read`, key-read, `g-reading`, `b-read`, `d-read`, drum-read, `v-sight`, sight-modulate, sight-tap | Parallel; drum-read and sight-* are question topics with Ear skills |
| D1 | Dictation and transcription | 52 (18) | `*-phrase`, play-back, `k-ear`/`g-ear`/`b-ear` dictation levels, transcribe | Parallel; 0.5 tags reach 38 Ear steps |
| Y1 | Rhythm and time | 103 (10) | every course's Time axis, `d-ear`, `g-ear` 3, `b-ear` 5 and 21–22 | Parallel; Time families write 0.2–0.3 into timing and meter Elo |
| M1 | Memory, form and style | 96 (42) | `d-form`, `b-jform`, `*-gig`, repertoire, voice audiation | Audiation is the same id at a different level |
| C1 | Expression, transposition and improvising theory | 55 (3) | control, `k-ear` 8, `*-impro`, `v-dyn`, `v-scat` | Parallel |
| I1 | Instrument maps inside Ear | 10 (0) | key-notes, fret-chords, fret-scales | key-notes 1–3 is intentionally shared; **7 steps belong in Guitar/Bass** |
| S1 | Sound and production | 32 (0) | none | Ear-only |

### Instrument and voice steps that touch an Ear concept

| Course (steps) | By ear | Sung | Reading | Geography | Harmony/theory played | Shared lesson | No Ear concept |
|---|---|---|---|---|---|---|---|
| Keys (841) | 35 | – | 22 | 25 | 347 | 4 | 408 (49 %) |
| Guitar (460) | 34 | – | 8 | 18 | 152 | 4 | 244 (53 %) |
| Bass (515) | 45 | – | 25 | 15 | 113 | 3 | 314 (61 %) |
| Drums (252) | 12 | – | 24 | – | 5 | – | 211 (84 %) |
| Voice (229) | 11 | 26 | 23 | – | 9 | 4 | 156 (68 %) |

### How credit flows today

- **Shared step ids (11).** Lesson completions are global.
- **Bridges.** About 4 Ear prerequisites are scheduled inside K/G/B.
- **Question topics.** 21 instrument-course question steps carry Ear skills.
- **By-ear family tags at w 0.5** (`k-ear`, `g-ear`, `b-ear`, `d-ear`, `*-phrase`). These pass `subEvidence`'s filter (path.ts:984), so they can ✓ up to **172 Ear steps (21 %)** with **no novelty filter**. **(bug)**
- **About 45 played harmony and time families** write 0.2–0.4 shares into Ear Elo (drills/events.ts `secondTag`). That moves Ear adaptivity and the frontier. The `EAR_COURSE_SKILLS` fix in SPEC-PROGRESS-MODEL §2.6 does not remove these. **(bug)**
- **Ear levels** (SPEC-PROGRESS-MODEL §3): no instrument evidence reaches them.
- **The pianist's first Ear open:** up to 11 ✓, a frontier raised invisibly, no level, and no skip-ahead offer.

## 2. Classification

| Type | Ear side | Instrument side |
|---|---|---|
| (a) True duplication | 11 already shared by id. About 20 still apart: note-values ↔ drum-values; time-signatures ↔ `d-count` 1 and 3; note-reading ↔ key-read; sight-singing ↔ the voice sight topics; audiation | About 80 steps (3.6 %) at most |
| (b) Same concept, different skill | About 516 steps (62 %) | Harmony and theory played 626, reading 102, sung 26. **By-ear playing (137) is (b+)**: it is the same hearing skill with a different response |
| (c) Instrument-only | 7 Ear steps in the wrong course | Technique and style 1,333 |
| Ear-only | About 130 steps (16 %): sound and production, most of theory on paper, expression words | – |

## 3. Research (FETCHED = read; SNIPPET = summary only, verify before citing outward)

- **ABRSM.** Aural is inside the practical exam: 18 of 150 marks. Theory is a separate qualification. Grades 6–8 need Grade 5 Theory first. FETCHED from the 2025–26 piano syllabus PDF on a retailer mirror, because abrsm.org refuses fetches.
- **RCM.** Ear tests (10 %) and sight reading (10 %) are inside every practical exam. Theory is a co-requisite from Level 5. FETCHED from the RCM Guide to Examinations and the 2022 Piano Syllabus.
- **Trinity.** Supporting tests are worth 20 of 100; there is no theory prerequisite. FETCHED.
- **Berklee.** Ear Training 1–4 is a separate core, with placement by the ESPA (students can start at ET 2–4). FETCHED. The cut-off scores are SNIPPET.
- **Open Studio.** Ear training is its own course beside the instrument courses. FETCHED, with some course names SNIPPET.
- **Yousician.** Theory is embedded in the path, plus a separate theory app. SNIPPET.
- **Simply.** No separate theory product was found. FETCHED help index; the absence is unverified.
- **Duolingo.** Adaptive placement with partial credit, plus per-unit test-outs. Duolingo Music needs a skills test to skip ahead. FETCHED.
- **Transfer research.** Formally trained classical players needed more trials than vernacular musicians to play back by ear (Woody & Lehmann 2010, JRME 58(2)). Playing by ear links to improvising and sight-reading (McPherson et al. 1997). SNIPPET.
- **What the sources agree on:**
  - Theory and aural are their own track.
  - Prior knowledge is credited **by a short test, never by inference** from another course.

## 4. Models

| | A. Ear standalone, one concept bank (recommended) | B. Strip theory into the instruments | C. Merge Ear into the instruments | D. As today |
|---|---|---|---|---|
| Change | One id per concept; link about 20 duplicates; move the 7 steps; carry-over rule (§5); seeded promotion rounds | Theory and harmony recognition move to K/G/B/D/V | The instrument courses gain Ear areas; an ear-only view | None |
| Pedagogy | Matches the boards and Berklee | Theory taught 5 times; breaks the flow rule | Ear sequencing split 5 ways | ✓ from derivable material |
| Ear-only users | Whole course kept | Lose most of the course | A fragile stitched view | Unchanged |
| Course level | Ear majority is 3 of 5; seeded rounds get there fast | Meaningless | Instrument majorities rise | Unchanged |
| Cost | Medium | High | Highest | Zero, but both bugs stay |

## 5. Carry-over rule

There are three strengths of credit:
- **✓ introduced**: the concept counts as met.
- **Readiness evidence**: cold trials toward the area's readiness.
- **Seeded round**: the area is offered its promotion round at once.

**Instrument evidence never gives an Ear level by itself.** The novelty rule (AUDIT-FRESH-ITEMS R1–R5) applies throughout. Only `page-sight` and `ear-fresh` takes count. These never count: `-known` takes, played takes, transposed repeats, takes after a demo, and derivable material.

| # | Instrument evidence | Ear area | Credit | Never |
|---|---|---|---|---|
| 1 | Shared concept step | Its own area | ✓; its answers are Ear trials | – |
| 2 | By-ear playing, fresh | Melody, Harmony and Rhythm, by sub tag | Readiness at full weight, plus ✓ at the same tier. At ≥ 20 trials on ≥ 3 days, a seeded round | Repeats in a new key; after a demo; Harmony credit from a melody line |
| 3 | Sung, fresh | Melody from intervals and degrees; Sight-reading tiers 4–5 from sight-singing | Full weight; sight-singing counts directly | Vocal technique |
| 4 | Sight-reading on the instrument, fresh | Sight-reading tiers 0–3 only | Readiness at weight 0.5, plus ✓ up to the tier played | Tiers 4–5; `-known` reading; written scales |
| 5 | Playing from a symbol | Theory only | ✓ on the matching concept, plus a Theory seeded round at the highest such tier; no readiness evidence | Any Melody, Harmony or Rhythm credit; any Elo share |
| 6 | Time measured on the instrument | Rhythm tapping topics only | ✓ up to the instrument's Time-level tier; timing readiness at 0.5 | Dictation, meter or swing by ear |
| 7 | Technique | none | none | Everything |
| 8 | Instrument level | none directly | Sets where the seeded round starts (≤ instrument level + 1) | A level copied across |

**Code consequences (sketch).**
- `secondTag` writes Ear skills only for rows 2–4 and 6, and only on fresh takes. Row 5 becomes a "knows" record that feeds Theory ✓.
- `subEvidence` honours the channel.
- Ear Elo stops moving on technique takes.
- The first Ear open seeds placement from `placementPriors`.

## 6. Recommendation

1. **Model A.** Keep Ear & theory as its own course.
2. **Share instead of move.**
   - Link the about 20 remaining duplicates to the Ear concept id.
   - Move the 7 instrument-specific Ear steps to Guitar and Bass.
   - Keep key-notes 1–3 shared.
3. **Adopt the §5 carry-over rule.** Credit comes by a short test, never by inference.
4. **Fix both leaks now, whatever model is chosen.**
   - The unfiltered 0.5 by-ear tags.
   - The 0.2–0.4 technique shares into Ear Elo.
5. **Run the course-change checklist.** Course and unit openers, the skill map, the Ear level test with a seeded start, and guard tests: no technique family writes an Ear skill, and no `-known` take builds Ear sub-evidence.

## 7. Owner questions (each with the recommended answer)

1. **First Ear open for an instrumentalist.** Recommended: show "Level N ready" per area, plus a 2-minute check. Passing the check gives the level and every level below it. The level is never copied across.
2. **Does playing back by ear on an instrument count as Ear practice?** Recommended: yes, for new material only.
3. **Does playing harmony from chord symbols count toward Ear Harmony?** Recommended: no. It counts toward Theory.
4. **Should the 7 instrument-specific steps move out of Ear?** Recommended: yes, to Guitar and Bass. The keyboard map stays in Ear.
