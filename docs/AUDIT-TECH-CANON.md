# Audit: daily piano technique canon vs the app's Drills (2026-12-18)

Read-only audit. Scope: which daily technical exercises pianists commonly practise (classical and jazz) the piano Drills
and the étude library lack. No code changed, no tests run.

**Levels.** "L" = the app's Level 0–8. Owner rule 2026-12-11: Level N ≈ ABRSM Grade N. RCM levels are given as RCM Ln.
For app items, the tier is the level's content tier (`PIANO_SPEED_TIER`, src/engine/drills/gradeSpeeds.ts; `TIER_OVERRIDE`,
src/engine/contentTier.ts).

**Status codes.**
- HAVE: the item exists, and the app family and level are given.
- PART: partly there; the row says what is missing.
- MISS: not in the app.

**Earlier audit.** The key-centred canon audit (.claude/docs-src/canon-gap.md, 2026-12-07) covered exam scales, cadences,
voicings and lines. This audit reuses its sources S1 (ABRSM) and S2 (RCM) where they agree, and adds the classical
collections, daily routines and the étude library.

**US public domain.** As of 1 Jan 2026, works published in 1930 or earlier are public domain in the US
(https://web.law.duke.edu/cspd/publicdomainday/2026/). Every collection below was published by 1930, except Liszt Book III.

## Sources

- **[ABRSM]** ABRSM Piano Syllabus 2021 & 2022, scale requirements pp. 15–16 and grade pages.
  - https://www.abrsm.org/sites/default/files/2023-09/piano-2021-2022-syllabus-rev-sep-2020-final.pdf
  - canon-gap S1 (2025–26 spec) agrees on the items used here. Whether later ABRSM syllabi kept them unchanged: unverified.
- **[RCM]** RCM Piano Syllabus 2022, Technical Requirements.
  - Official: https://teacherportal.rcmusic.com/getattachment/57f3734d-97e5-4777-b67e-4b1111ee31a3/piano-syllabus-2022-edition.pdf (read in canon-gap S2).
  - Per-level chart: https://colorinmypiano.com/wp-content/files/RCM_2022_Technical_Requirements_Charts_Prep-10.pdf
- **[TRIN]** Trinity technical work: scales, arpeggios and exercises.
  - https://trinitycollege.com/qualifications/music/grade-exams/piano/resources/piano-technical-work/introduction-technical-work
  - Per-grade details: unverified.
- **[IMSLP]** Work pages, linked per row.
- **[WIKI-BB]** https://en.wikipedia.org/wiki/Bebop_scale
- **[WIKI-H]** https://en.wikipedia.org/wiki/The_Virtuoso_Pianist_in_60_Exercises

## 1. Classical exam technique

| Exercise | Trains | Level | App status | Source |
|---|---|---|---|---|
| Major/minor scales, HS → HT, 1→4 oct | evenness, thumb passing | L0–8 (ABRSM Init–G8; RCM 1–10) | HAVE: scales-1/2/3/5/6/10/15–18, minor rows (AUDIT-SCALES §2, no missing cells) | ABRSM, RCM |
| Contrary-motion scales | coordination, mirror fingering | L0–8 | HAVE: scales-4, -13, -16, -18 | ABRSM |
| Chromatic, similar and contrary from the unison | fingering 1-3, evenness | L2–6 | HAVE: scales-7 (T2) | ABRSM G2–6 |
| Chromatic contrary from a major 3rd apart (G5) and from a minor 3rd apart (G7) | offset mirror coordination | L5, L7 | **PART**: scales-7 starts contrary only from the unison. scales-14 has m3 / M6 apart in similar motion only | ABRSM G5, G7 |
| Chromatic a major 6th apart | coordination | L8 | HAVE: scales-14 | ABRSM G8 |
| Scales a 3rd, 6th or 10th apart | coordination | L7–8 (RCM 10) | HAVE: scales-8, -13, -35, -39 | ABRSM G7–8, RCM 10 |
| Formula pattern | similar + contrary in one run | L5–8 (RCM 2/7–10) | HAVE: scales-9, -36, -40 | RCM |
| Staccato scales (legato or staccato on request) | wrist/finger staccato | L5–8 | HAVE: control-1, -9, -18 | ABRSM G5–8 |
| Legato double 3rds, one hand | double-note legato, finger substitution | L7–8 | HAVE: advanced-4, -9, -12 (T7) | ABRSM G7–8 |
| Staccato 3rds and 6ths, one hand | double-note staccato | L7–8 | HAVE: advanced-12, -13 (T8) | ABRSM G7–8 |
| Scales in octaves, solid staccato or broken; chromatic in octaves | octave technique | L8+ (RCM 9–10) | HAVE: advanced-1, -3, -10; k-keyx broken octaves | RCM 9–10 |
| Whole-tone scale | fingering of an even scale | L8 | HAVE: k-mmhm-21 | ABRSM G8 |
| Tonic arpeggios: root position, 1st inversion only (G7), 2nd inversion only (G8), 4 oct HT | arpeggio crossing | L1–8 | HAVE: arpeggios-1/3/12/18/19/22/23 | ABRSM, RCM |
| Dominant 7th and diminished 7th arpeggios | arpeggio crossing on 4-note chords | L5–8 | HAVE: arpeggios-4/5/10/11/15/16 | ABRSM G5–8, RCM 6–10 |
| Tonic triads broken and blocked, through the inversions | chord shapes, inversions | L0–5 (RCM Prep–5) | HAVE: arpeggios-8/13/14 | RCM |
| **V7 and leading-tone °7: solid and broken chords, root position and inversions** | 4-note chord shapes | L5–8 (RCM 5–10) | **PART**: only the alternate-note broken pattern (arpeggios-17). Solid and broken V7/°7 through the inversions not found (canon-gap A22 already flagged this; still open) | RCM 5–10 |
| Four-note chord progressions ending I–IV–V–I / I–V–I | cadence shapes | L5–7 (RCM) | HAVE: cadences-1…16 (all keys) | RCM 5, 7 |
| Pentascales legato/staccato | first five-finger control | L0 (RCM Prep A–B) | HAVE: fingers-1, k-first, control-17 | RCM Prep |

## 2. Classical daily-technique collections

US PD = the US public-domain basis. Pre-1930 publication means public domain in the US.

| Collection | Trains | Level | First publication | US PD | App status |
|---|---|---|---|---|---|
| Hanon, *Le pianiste virtuose*, 60 exercises | **Part I (1–20):** five-finger strength and independence. **Part II (21–43):** more figures, then scales and arpeggios. **Part III (44–60):** repeated notes, double notes, 3rds, octaves, trills, tremolo | L2–8 | 1873, Boulogne, C.L. Hanon (IMSLP: https://imslp.org/wiki/The_Virtuoso_Pianist_(Hanon,_Charles-Louis); [WIKI-H]) | PD (1873) | **Part I** HAVE: fingers-2/6/15–18, all keys; scores No. 1–20 in the library (L2–3). **Part II 39–43** HAVE: fingers-7. **Part II 21–38**: MISS (unverified which figures). **Part III**: PART. Repeated notes (fingers-5, -12), 3rds (advanced-4) and octaves (advanced-1) exist as app drills; tremolo is MISS; Part III has no scores. Exercise-by-number topics: unverified |
| A. Schmitt, Op. 16 | five-finger preparatory exercises + études | L1–4 | 1820, probably Simrock, Bonn (https://imslp.org/wiki/Etudes,_Op.16_(Schmitt,_Aloys)) | PD | HAVE by type: fingers-1/3, k-indep. No Schmitt scores |
| Pischna, 60 progressive exercises (Wolff ed.) | held-note independence, figures through the keys | L4–7 | 1887, Leipzig, Eulenburg; Schirmer 1904 (https://imslp.org/wiki/T%C3%A4gliche_Studien_(Pi%C5%A1na,_Josef)) | PD | HAVE by type: fingers-10, k-indep-1…14 |
| Beringer, *Daily Technical Studies* | general daily technique, 12 parts | L4–8 | 1889, Leipzig, Rieter-Biedermann (https://imslp.org/wiki/Tägliche_Technische_Studien_(Beringer,_Oscar)) | PD | Topic list unverified; not mapped |
| Tausig, *Daily Studies* (Ehrlich ed.) | held notes, double notes, stretches, virtuoso figures | L7–8+ | 1873, Berlin, Bahn; Schirmer 1880 (https://imslp.org/wiki/Daily_Studies_(Tausig,_Carl)) | PD | PART: held notes and double notes exist; stretches and chromatic double notes are MISS |
| Brahms, 51 Exercises WoO 6 | double notes, polyrhythm, thumb-under on 3rds/6ths, transposition | L8+ | Dec 1893, Berlin, Simrock (https://imslp.org/wiki/51_Exercises,_WoO_6_(Brahms,_Johannes)) | PD (Philipp's 1928 regrouping also PD) | PART: polyrhythm (advanced-2/6/7/11) and double 3rds/6ths (advanced-4/8/12/13) exist. Brahms's own figures are not in the app |
| Liszt, *Technische Studien* | independence, scales, 3rds, 6ths, octaves, trills, °7 chords | L8+ | Books I–II about 1886, Schuberth (https://imslp.org/wiki/Technische_Studien_(Liszt,_Franz)) | Books I–II PD. **Book III first published 1983 (Budapest): probably protected in the US. Do not use** | PART by type (as Tausig) |
| Philipp, *Exercises for Independence of the Fingers* | held-note independence | L3–7 | Schirmer, Part I 1898, Part II 1917 (https://library.louisville.edu/music/isidore-philipp/exercises) | PD for these two. Philipp died 1958, so check each later title | HAVE by type: k-indep (Philipp style, own patterns) |
| Dohnányi, *Essential Finger Exercises* | held notes, double notes, stretches, octaves | L6–8+ | 1929, Budapest, Rózsavölgyi (https://imslp.org/wiki/Essential_Finger_Exercises_(Dohnányi,_Ernő)) | PD (1929). Modern EMB editions may add protected editorial matter | PART: held notes (fingers-10). Stretches MISS |
| Cortot, *Rational Principles* | 5 chapters: evenness/independence, thumb passing, double notes and polyphony, extension, wrist/chords | L5–8+ | 1928, Paris, Salabert; English ed. Ditson 1928 (https://imslp.org/wiki/Rational_Principles_of_Piano_Technique_(Cortot,_Alfred)) | PD (1928). A 1930 notice exists (https://finna.fi/Record/tuni.993270696905973/Versions?lng=sv), also PD. Later revisions uncertain | PART: no finger-substitution legato, no extension, no chromatic double notes. The 5-chapter outline is from memory: unverified |
| Czerny Op. 299, *School of Velocity* | velocity figuration | L5–7 | Nos. 1–30 1833 Paris/Vienna; Nos. 31–40 1838 Vienna, Diabelli (https://imslp.org/wiki/The_School_of_Velocity,_Op.299_(Czerny,_Carl)) | PD | PART: library has Nos. 1–3 only (L6); fingers-13 is "Czerny-style" |

## 3. Common non-book routines

| Routine | Trains | Level | App status | Note |
|---|---|---|---|---|
| Five-finger patterns in all keys | evenness, key geography | L0–2 | HAVE: fingers-1, k-first, k-indep-14 | – |
| Broken chords / Alberti | LH figuration | L1–4 | HAVE: accomp-1, -10; control-7; arpeggios-8/14 | – |
| Octaves (scales, broken, leaps) | wrist, hand frame | L6–8 | HAVE: advanced-1/3/10, k-keyx | Legato octaves (4-5 on black keys) MISS |
| Trills, measured trills, ornaments | finger speed, ornament shapes | L2–6 | HAVE: fingers-4, -9, -11 | – |
| Repeated notes (changing fingers), repeated chords | finger change, rotation | L2–7 | HAVE: fingers-5, -12, -14 | – |
| Held-note independence | independence | L1–6 | HAVE: fingers-3, -10; k-indep | – |
| **Tremolo (broken octaves/6ths alternating fast)** | rotation | L6–8 | **MISS** on piano (tremolo exists only in guitar and drums) | fingers-12 "rotation" is the nearest |
| **Finger substitution / silent finger change** | legato without pedal, polyphony | L4–7 | **MISS** | MIDI-gradable through the hold length (`goal.holds`) |
| **Stretches / extensions (wide hand positions)** | hand frame, reach | L5–8 | **MISS** | Generic exercise; careful tempo and size limits for small hands |
| **Chromatic double 3rds (major and minor)** | double-note virtuosity | L8+ | **MISS** | – |
| Scales in 3rds/6ths/10ths apart | coordination | L7–8 | HAVE | – |
| Contrary motion, chromatic | coordination | L2–7 | HAVE / PART (§1 offset rows) | – |
| Staccato/legato/dynamics/accents on scales | touch control | L2–7 | HAVE: control-1…21, scales-11 | – |
| Cadences in all keys | harmony under the hand | L1–6 | HAVE: cadences-3, all keys | – |
| Hand crossing, leaps | spatial accuracy | L5–8 | HAVE: advanced-5, -8; k-keyx | – |
| Polyrhythm 3:2, 4:3 | independence | L6–8 | HAVE: advanced-2/6/7/11; k-indep | – |
| Alternating-hand octaves (interlocking) | Liszt-type speed | L8+ | MISS | Low priority |

## 4. Jazz daily practice (generic pattern ideas only)

| Exercise | Trains | Level | App status | Source |
|---|---|---|---|---|
| Harris 6th-diminished scale (major and minor), up and down | chord tones on the beat, block chords | L4–6 | HAVE: harris-1, -25, scales-30/31, k-sixdim | [WIKI-BB] |
| Harris dominant-7 and 7♭5-diminished scales | same, on dominants | L6–7 | HAVE: harris-26, scales-38/39/40 | repo docs/BARRY-HARRIS-THEORY.md |
| Harris half-step rules (descending lines) | line-building | L5–8 | HAVE: harris-14…24, k-harrisline, k-hlfast | secondary only: https://studylib.es/doc/9332252/barry-harris-half-step-rules-for-dominant-chords (unverified against Harris's own words) |
| Bebop dominant / major / dorian / melodic minor scales | chord tones on the beats | L5–6 | HAVE: scales-34, k-modes-3/7/8, harris-1, -25 | [WIKI-BB] |
| **Bebop harmonic minor (♭7 added)** | same, in minor | L6 | **MISS** | [WIKI-BB] |
| Digital patterns 1-2-3-5 (and 5-3-2-1) through the cycle | fast changes | L3–6 | HAVE: jazz-2, k-sharm-45/46, jazz-9 | https://en.wikipedia.org/wiki/Four_note_group |
| Enclosures / chromatic approach | targeting | L3–6 | HAVE: harris-6, k-keylick-1…20, k-vocab | https://pianogroove.com/?p=1237 |
| 7th-chord arpeggios round the cycle (maj7, m7, 7, ø7), from each chord tone | chord outlines | L4–7 | HAVE: arpeggios-7, -10, -12; harris-4, -11, -27 | No dedicated source found (unverified) |
| Guide-tone lines | 3rds and 7ths | L3–5 | HAVE: jazz-1, -7; accomp-19/20 | https://hyurtseven81.github.io/bass/cheat-sheet/ |
| ii–V–I in 12 keys: shells, rootless A/B | LH voicings | L3–7 | HAVE: voicings-3, -13, -18 | https://www.thejazzpianosite.com/jazz-piano-lessons/jazz-chord-voicings/rootless-voicings/ |
| **Pentatonic patterns in the key (4-note groups, superimposition)** | line colour | L5–7 | **PART**: scales-28/29/37 and k-theory/k-ctx superimposition exist. No in-key pattern drill (canon-gap E6b, still open) | canon-gap S12 |
| Triad pairs / hexatonics | intervallic lines | L7–8 | HAVE: k-tpair (incl. intervallic cells) | Bergonzi vol. 7 title only: https://necmusic.edu/faculty/jerry-bergonzi |
| Banacos-style drills | ear (sung/named chord tones), not finger | – | Out of Drills scope (Ear course); not checked | https://www.allaboutjazz.com/bassist-jeff-berlin-pays-tribute-to-charlie-banacos-jeff-berlin-by-jeff-berlin (one drill documented; others unverified) |
| Ligon "outlines" | line connection over ii–V | L6–8 | Not mapped: the outlines' content is unverified (in copyright, Hal Leonard 1996). Nearest: harris-4 "3 to 9", k-harrisline | https://www.jwpepper.com/Connecting-Chords-with-Linear-Harmony/5481239.item |

## 5. Étude library by level (piano, `type: 'etude'`, src/content/library/*.ts)

| Level | Études | Content |
|---|---|---|
| L0 | 15 | Czerny Op. 599 |
| L1 | 30 | Czerny Op. 599, Op. 821 |
| L2 | 35 | Burgmüller, Czerny, Hanon 1–10 |
| L3 | 22 | Burgmüller, Czerny 840, Hanon 11–20 |
| **L4** | **14** | Burgmüller, Czerny 849 (2), Joplin School of Ragtime |
| **L5** | **1** | Heller Op. 47 No. 15 |
| **L6** | **3** | Czerny Op. 299 Nos. 1–3 |
| **L7** | **1** | Scriabin Op. 2 No. 1 |
| L8 | 6 | Chopin Op. 10/25 |

This is the biggest level gap in the whole technique picture. L5–L7 hold 5 études in all, against 22–35 per level at L1–L3.

## 6. Top 10 additions (level gaps first, then breadth)

1. **Études for L5–L7 from PD collections** (content pipeline; existing piece engine).
   - Czerny Op. 299 Nos. 4–40 (1833/1838, PD; IMSLP above).
   - Candidates still to verify on IMSLP or Mutopia before download: Czerny Op. 740, Cramer–Bülow studies, Heller Op. 45/46, Clementi *Gradus*, Moszkowski Op. 72 (all pre-1930 by their usual dates; unverified this session).
   - Fills L5–7.
2. **V7 and °7 solid and broken chords through the inversions** (RCM L5–10).
   - Fits the existing `arpeggios` family: the `blocked` / `broken` kinds with a chord option.
   - Fills L5–7.
3. **Chromatic contrary motion from a major 3rd apart (ABRSM G5) and a minor 3rd apart (G7).**
   - A start-offset option on scales-7 / scales-14 (existing scale engine).
   - Fills L5 and L7.
4. **Tremolo: broken octaves and 6ths, rotation** (Hanon Part III type).
   - A new `fingers` kind; the rotation grader from fingers-12.
   - Fills L6–8.
5. **Finger-substitution legato**: silent finger change on held notes, legato double notes without pedal (Cortot/Brahms type; own patterns).
   - `fingers` or `advanced`; graded by hold length (`goal.holds`, already in analyze.ts).
   - Fills L4–7.
6. **Hanon Part II 21–38 and Part III 44–60 as library scores.**
   - PD 1873; content pipeline from an IMSLP or Mutopia source.
   - Gives the app's Part II/III drills a canonical score.
   - L4–8.
7. **Stretches / extensions**: wide five-finger positions, held-note extensions (Tausig/Dohnányi/Cortot type; own patterns).
   - New kind in `fingers`.
   - L5–8.
8. **Pentatonic patterns in the key**: 4-note groups and 1-2-3-5 on the pentatonic, superimposed on ii–V.
   - Fits the `jazz` / `k-ctx` engines.
   - L5–7.
9. **Bebop harmonic minor scale.**
   - One scale option in the scale engine (`scales-34` jscale options).
   - L6.
10. **Chromatic double 3rds (major and minor 3rds), one hand.**
    - Extends `advanced` (double-note engine of advanced-4/12).
    - L8+ (beyond-L8 marker if it lands above Grade 8).

Below the cut: legato octaves on black keys (4-5), alternating-hand octaves, Beringer topics (unverified).

**What already holds.** All ABRSM/RCM scale, arpeggio, contrary-motion, 3rds/6ths/10ths-apart, octave and dynamic
requirements are present. So are Hanon 1–20 and 39–43, held-note independence (Philipp/Pischna type), and the jazz core:
Harris scales and rules, bebop scales, digital patterns, enclosures, guide tones, rootless and shell ii–V–I in 12 keys,
and triad pairs.

**Unverified in this audit.**
- Hanon exercise numbers by topic.
- Beringer contents.
- Cortot chapter outline.
- Ligon outline content.
- Banacos drills beyond the chord-naming one.
- Per-grade Trinity details.
- The candidate étude sources in item 1, except Op. 299.
