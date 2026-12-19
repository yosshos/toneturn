# PROPOSAL: a second classical-only piano area (2026-12-19)

Doc status: proposal, research only, no code. For the owner's choice (4 questions, §6). Follows SPEC-ETUDES §4.3 / Q2.

Markers: [V] verified this session from the board's own text (URL given). [V-repo] verified in an earlier repo doc. [M] from memory, unchecked.

## 1. Recommendation

**Top: "Style" (סגנון ופרשנות): period conventions and interpretation.** Runner-up: **Keyboard harmony & continuo** (§5).

What the question really is. Every classical practical exam is the same five parts: pieces, technical work, sight-reading, aural, and (Trinity) supporting tests. The app has an area for each (Repertoire, Études, Technique, Reading, By ear). The one thing the boards mark that is not an area is **style and interpretation**. It is marked inside the piece mark, so it is easy to miss.

Honest limit: no board gives style a mark of its own. This area is an app construct on top of measures the app already has (§3). It exists to mirror what the examiners score, not a board section.

With it, classical has 10 areas and jazz has 10 (full symmetry, SPEC-ETUDES §4.3).

## 2. What the boards require (cited)

| Board | What it marks about style | Source |
|---|---|---|
| **Trinity** piano, from 2023 [V] | Each piece: 7 fluency, 7 technical facility, **8 "Communication & interpretation"**, defined as conveying "a sense of stylistic understanding". That is 8 of 22 piece marks (36 %); pieces are 66 of 100. "Candidates are encouraged to use appropriate ornamentation, particularly at Grades 6-8." Group A pieces include "elements of counterpoint". Memory: no extra marks | https://trinitycollege.com/resource?id=9079 |
| **ABRSM** piano 2025–26 [V] | Marking: pitch, time, tone, shape and performance. Candidates "encouraged to interpret the score in a musical and stylistic way". Ornament realisations "do not need to be strictly observed". Pedalling: "use and control of pedalling, and its effect on tone and shape", printed pedal marks may be adapted. Memory: "No extra marks". Aural G6–7, test D: questions on "style and period" | https://caswells-strings.co.uk/wp-content/uploads/2025/07/ABRSM-Piano-syllabus-2025-2026.pdf (a copy of the ABRSM specification) |
| **RCM** piano 2022 [V] | Lists are by period: A Baroque, B Classical, C Romantic, D post-Romantic and later (L8–9); L10 A is Bach. Memory: 6 marks to L8; a mark off per piece played with the music at L9–10. Musicianship: lead-sheet accompaniment is an option from about L5. Keyboard Harmony is a separate theory track [V, sample paper] | https://teacherportal.rcmusic.com/getattachment/57f3734d-97e5-4777-b67e-4b1111ee31a3/piano-syllabus-2022-edition.pdf |
| **AMEB** | Not verified; the pages refused automated access (SPEC-ETUDES §1) | [U] |

Ruled out, because the app already has it:
- **Pedalling:** the Touch sub-area Pedal, from L4, graded on CC64 (`drills/pedal.ts`). ABRSM's criterion is the overall effect, not a mechanism.
- **Memory:** the Repertoire sub-area `memory` (optional L1–L7, required L8). No board but RCM gives marks.
- **Expression / dynamics:** Touch (dynamics, balance, articulation) and SPEC-PIECE-TOUCH.
- **Ornaments in pieces:** Repertoire "two marks" (owner 2026-12-13), lenient by design. This agrees with both boards above.
- **Polyphony / voice independence:** Trinity names it only inside a piece group, with no mark. The app has Hands, Balance, Études "Chords & hands" and the Bach library. Not a separate area.

## 3. What is new, and how it is measured

Repertoire already requires two periods from L4 (SPEC-REPERTOIRE-READING §2.6), and Touch owns the primitives. What no area does is **play the same music in two period styles, apply a stated convention, or recognise a style**. Three sub-areas:

| Sub-area (first level) | Item | Graded from | MIDI | Mic |
|---|---|---|---|---|
| **Period touch** (L2) | One real phrase, two assigned characters: detached vs legato (L2), terraced vs shaped dynamics (L3), dry vs changed pedal (L4), singing line over Alberti (L5), steady left hand with free right (L6), three periods (L7), an unseen phrase (L8) | **contrast between the two takes** on existing measures: note-length ratio, velocity slope, CC64 count and changes (`touch.ts`, `pedal.ts`, `expr.ts`, velocity map), left-hand vs right-hand timing deviation | all of it | timing and length only. Velocity and pedal are blind on mic (`micBlind`), so credit only, as Pedal is today |
| **Conventions** (L3) | An ornament realised as the stated convention (trill, mordent, appoggiatura, turn), dance feel (minuet, gavotte, sarabande, waltz) | note sequence and onsets against a **set** of accepted realisations | yes | pitch and onsets (monophonic trills ≥ 6 notes per second already detected) |
| **Style by ear and eye** (L4) | Name the period, dance or ornament from a heard or written phrase (ABRSM test D [V]) | an answer, no instrument | not needed | not needed |

Rules that keep it clean:
- **Contrast, never "period correctness".** Both boards say ornaments and pedalling are not strictly judged [V]. So pieces stay lenient, and a convention is graded only where the item states it.
- **One home per item.** A Style item counts in Style. Touch keeps its generic drills. No old layer beside the new one: the primitives are shared code, not a copy.
- `probe: false` in the level test, like Études.

Blocker: style recognition needs real recordings. The taxonomy marks it "P3, needs recordings" (`EXERCISE_TAXONOMY.md` §468). A synthesised playback shows only the written style, not a performed one.

## 4. Levels 0–8 sketch and content

| L | Period touch | Conventions | By ear / eye |
|---|---|---|---|
| 0–1 | not required | not required | not required |
| 2 | legato vs detached | — | — |
| 3 | terraced vs shaped | main-note trill, mordent | — |
| 4 | pedal-free vs changed | appoggiatura, dance feel (3 dances) | Baroque vs Romantic |
| 5 | Alberti under a singing line | turn, grace notes by period | + Classical |
| 6 | steady LH, free RH | Romantic rubato conventions | + dances, ornaments |
| 7 | three periods, one phrase | full set | + 20th century |
| 8 | unseen phrase, assigned period | unseen | unseen excerpts |

**Counted only when it can be fair**, as for Études: every level has at least 3 items per required sub-area.

**Content, public domain only (US law), no Claude-composed music.** Items are excerpts of real pieces already in the library: Anna Magdalena Notebook, Bach inventions and WTC, chorales, Clementi and Kuhlau sonatinas, Mozart K. numbers, Schumann *Album for the Young*, Chopin waltzes and nocturnes, Grieg *Lyric Pieces*, Tchaikovsky *Album for Children*. The content agent checks each ornament convention against sources (C. P. E. Bach, Neumann) before it ships, per "verified theory only". Recordings: US pre-1923 sound recordings are public domain [M, to verify before use].

## 5. Runner-up: Keyboard harmony & continuo

- **For:** the only candidate that is deterministic. From MIDI, chord tones against a figured bass and voice-leading rules (parallel fifths and octaves, 7ths resolving) are exact. It is the classical mirror of Comping: a supporting role.
- **Board evidence is thin:** RCM Keyboard Harmony is a theory-side track and its musicianship option is lead-sheet accompaniment [V]. LCME Keyboard Harmony Test [V-repo, SPEC-HARMONIZE]. Conservatoires ask for figured bass mostly at harpsichord, fortepiano or graduate level (Indiana keyboard proficiency, https://music.indiana.edu/degrees-programs/advising/keyboard-proficiency.html; Liszt Academy harmony dictation, https://lfze.hu/classical-instruments/ba-and-non-degree-classical-piano-requirements-116727). No ABRSM or Trinity piano practical tests it.
- **Overlap:** the classical Harmonize ladder (Solo, `reharm`) already covers functional and chorale harmony, so it fits better as a sub-area there than as an area.
- **Mic:** chords are poorly detected, so mostly credit-only.
- **Content:** Corelli, Handel, Purcell and Bach figured basses from IMSLP; each needs a PD check.

## 6. Owner questions

1. **Which area?** Default: **Style** now; Keyboard harmony later as a Solo sub-area.
2. **Where do period-contrast items live?** Default: count only in Style; Touch keeps its generic drills. Alternative: no new area, add the items to Touch and Repertoire (no symmetry).
3. **Style by ear without recordings?** Default: written and synthesised items first (labelled as written style); real recordings only after a PD audit.
4. **Strictness?** Default: contrast bands and stated conventions only; pieces keep the lenient ornament and pedal rules, so the pass rules stay frozen.

## Owner decision 2026-12-19
- No second classical-only area: symmetry is not a reason to add an area. Style and interpretation are learned under Repertoire (two periods from L4, ornaments rule). Classical stays at 9 areas. A Style sub-area inside Repertoire may be proposed later; not before the beta.
