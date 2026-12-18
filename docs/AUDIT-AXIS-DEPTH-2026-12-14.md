# Audit — How deeply is each variation axis and sub-area specified? (2026-12-14)

Companion to `SPEC-PEDAL.md` v1 (Part B of the owner's 2026-12-14 request). Docs only. Read-only survey of the docs and code at redesign-v2 `aff0c3693`.

**Owner rule this audits against:** a skill dimension is fully specified when it has (1) a measurement, (2) thresholds, (3) a per-level table L0–L8, (4) **in-level difficulty steps** (owner addition 2026-12-14: the ladder a learner climbs inside one level, not only a level table), (5) grading / feedback lines that name measured vs target, and (6) sources.

**Depth scale.**
- **full:** all six present (guesses allowed when they have a calibration plan).
- **partial:** a level table and a measure exist, but at least one of in-level steps, feedback lines, sources, or content for the gating cells is missing.
- **mention:** named in a table or a single paragraph; no measure-level detail.

**In-level steps:** Y = an ordered ladder inside each level (drill steps at one tier, nps rungs, stage ladders, a click/slow ladder); partial = steps exist at some levels, or only across levels; N = none.

**Doc short names:** VAR = SPEC-VARIATIONS v2; VS = SPEC-VARIATION-STEPS v1; VL = SPEC-VARIATION-LOAD v1; LBC = SPEC-LEVELS-BY-COMBINATION v1; CAL = CALIBRATION-PIANO-GRADES; AM = SPEC-AREA-MEASURE v1.3; ABE = AUDIT-BY-EAR; SRL = SPEC-SIGHT-READING-LADDER; RTT = RESEARCH-TOP-TIERS; AVL = AUDIT-VOICE-LADDER-2026-12; BC / DC = docs/research BASS_ / DRUMS_CURRICULUM; DIAG = SPEC-DIAGNOSTIC-FEEDBACK. KNOWN_EMPTY = subAreaLevels.ts:46–77.

---

## 1. Variation axes

| Axis | Where specified | Depth | In-level steps | What is missing |
|---|---|---|---|---|
| `loud` | VAR §2.1, §2.10; LBC §4.1, §6A.1; AM §3.7 | full | partial (values climb across levels, not inside one) | the E4 share number restated in one place |
| `loud-shape` | VAR §2.2; LBC §4.1 | partial | partial (several shapes all open at L2, unordered) | an order inside L2; the L2 line and L4 arch are [I] |
| `accent` | VAR §2.3; LBC §4.1 | partial | partial (7 patterns at L2, unordered) | an order inside L2; L2–L6 unsourced |
| `artic` | VAR §2.4; LBC §4.2 | full | partial (scope steps: five-finger → one hand → hands together) | portato / staccatissimo bands are guesses; `articulation@2–3` empty |
| `artic-shape` | VAR §2.5 | mention | N | anything after its L5 opening; no source; no ladder |
| `balance` | VAR §2.6; LBC §4.3 | partial | N | content at 6 of 8 gating levels (KNOWN_EMPTY @1, 2, 5, 6, 7, 8); thresholds [I] |
| `pedal` | VAR §2.7; LBC §4.4 | partial → **full in SPEC-PEDAL v1** | N → **Y (SPEC-PEDAL §5)** | content for @5, 6, 8 (SPEC-PEDAL P4) |
| `swing` | VAR §2.8; LBC §4.6 | partial | partial | targets uncalibrated; ladder only across levels |
| `click` | VAR §2.8; LBC §4.5 | partial | Y (`THIN_EVERY` = 3 clean takes opens the next) | drift limit not restated; little drill content to thin (pulse empties) |
| `place` | VS §10 | partial | partial | nothing beyond its L4 opening |
| `slow` | VL §9; LBC §2.3, §4.5 | full | Y (Maelzel grid ♩72→40, one step per clean take) | no board tests it (RST basis) |
| VS `register` | VS §9.1 | partial | partial | source [U]; own feedback line |
| VS `note-pool` | VS §9.2 | partial | partial | own feedback line |
| VS `target` | VS §9.3 | mention | N | single constraint at L2; no ladder; no own line |
| VS `rhythm` | VS §9.4 | mention | N | single constraint at L1; [A] + Crook [U] |
| VS `space` | VS §9.5 | partial | partial | own line |
| VS `sequence` | VS §9.6 | mention | N | single constraint at L4 |
| VS `dynamics` (improv) | VS §9.7 | partial | partial | velocity plumbing not built; owner [A] only |
| VS `time-feel` | VS §10 | partial | partial | improvisation-only |

## 2. Piano sub-areas (`subAreas.ts` SUB_AREAS)

| Sub-area (first L) | Where specified | Depth | In-level steps | KNOWN_EMPTY | What is missing |
|---|---|---|---|---|---|
| scales (0) | CAL §3.1; LBC §4.8; AM §3.2 | full | Y (nps rungs `#r<t>`) | — | a measured-vs-target feedback line (DIAG has redirects only) |
| arpeggios (0) | CAL §3.2; LBC §4.8 | full | Y | — | feedback line |
| fingers (0) | CAL §3.3 | partial | Y | — | sourced order inside a level |
| hands (1) | CAL §3.4 | partial | partial | @1 | any source ("no board grades"); L1 content |
| dynamics (0) | LBC §4.1; CAL §3.5 | full | partial (`control-3…5` at L2, 13–14 at L3) | @8 | L8 step; ordered ladder in L2 |
| balance (1) | LBC §4.3; CAL §3.6 | partial | N | @1, 2, 5, 6, 7, 8 | content and a ladder at 6 of 8 levels |
| articulation (0) | LBC §4.2; CAL §3.7 | full | partial | @2, 3 | L2–L3 steps |
| pedal (4) | **SPEC-PEDAL v1**; LBC §4.4; CAL §3.8 | full (spec) | Y (spec) | @5, 6, 8 | the P4 content build |
| pulse (0) | LBC §4.5; CAL §3.9; VL §9 | partial | partial (click and slow ladders, no drill steps) | @0, 1, 3, 4, 5, 6, 7 | drill steps at 7 of 9 levels; feedback line for drift |
| subdivision (2) | LBC §4.6; CAL §3.10 | partial | partial (`k-rhythm` options) | @3, 5, 7, 8 | 4 of 7 gating levels empty; in-level order |
| oddmeter (6) | LBC §4.7; CAL §3.11 | partial | Y (`k-odd` at L6–7) | — | feedback line |
| build (0) | CAL §3.12; LBC §4.9 | partial | Y | — | jazz rows unanchored |
| connect (0) | CAL §3.13 | partial | Y | @1 | L1 step |
| comping (2; classical 5) | CAL §3.14; AM §3.8 | partial | Y | — | L2–L4 anchors; feedback line |
| lefthand (0) | CAL §3.15 | partial | Y | — | sources; feedback line |
| melodychords (2) | CAL §3.16 | partial | partial | — | feedback line |
| vocabulary (2) | PBS §5.4; CAL §3.17 | full | Y (stages) | — | — |
| lines (0) | PBS §5.2–5.3; AM §3.5 | full | Y (stages a–e) | — | — |
| melodic (0) | ABE §4.4; AM §3.4 | full | Y (stages) | @3 | L3 row |
| harmonic (3) | ABE §4.4 | partial | Y | @3, 4 | L3–L4 content |
| transpose (1) | ABE §4.4 | partial | Y | — | any source |
| sing (never gates): withdrawn for instruments (SPEC-SING-YOUR-LINE O1) | ABE §7 | partial | unconfirmed | — | — |
| reading (0) | SRL §4–§7; AM §3.11 | full | Y (stages) | — | measured-vs-target line |
| pieces (0) | CAL §3.22; LBC §4.10 | partial | N (catalogue level only) | @8 | an in-level ladder of pieces per level; L8 drill set |
| memory (8) | CAL §3.23 | mention | N | @8 | everything but the gate |

## 3. Other courses (`areaMap.ts`)

| Course · area | Where specified | Depth | In-level steps | What is missing |
|---|---|---|---|---|
| ear · melody, harmony, rhythm, reading, theory | earTier.ts; PM §3.4; AM §3.10 | full / partial | partial (2–6 exercises per tier, unordered) | an ordered ladder inside a tier; measured-vs-target lines |
| ear · improv (gated) | areaMap `gated` | mention | unconfirmed | per-level table |
| voice · pitch | AM §3.9; AVL §1; RTT §6.2 | partial | partial (15 levels hold one item, AVL F1.4) | ordered asks; diagnostic lines (AVL §4) |
| voice · time | AM §3.9; memory `sung-time-spec` | partial | N | nothing below T3; lines |
| voice · range | AVL §1 | partial | partial | thresholds |
| voice · expression | LBC §5.4 | mention | N | a mic measure with thresholds; ladder; lines |
| voice · harmony | AVL §1 | partial | N | T4; harmony by ear |
| voice · reading | AVL §1 | partial | N | longer sight-singing |
| voice · improv (gated) | AVL §1 | mention | N | T4, T6 |
| voice · repertoire | LBC §5.4 uncounted [A] | — (by decision) | — | — |
| guitar · technique | RTT §4.2; LBC §5.1 | full | Y (nps rungs) | feedback lines |
| guitar · time | LBC §5.1 | partial | partial | L6–L8 asks |
| guitar · harmony | RTT §4.2 | partial | Y | — |
| guitar · comping | LBC §5.1 | partial | partial | per-level asks |
| guitar · chord-melody | LBC §5.1 opens-later | mention | N | everything (not open yet) |
| guitar · improv | LBC §5.1 | partial | partial | own stage ladder |
| guitar · by ear | GUITAR_DEEPENING §3 | partial | partial | thresholds |
| guitar · reading | g-reading G1–G6 | partial | partial | G7–G8 |
| guitar · repertoire | LBC §5.1 | mention | N | per-level spec |
| bass · technique, time, lines | BC F1–F12; RTT §4.3 | full | Y | feedback lines |
| bass · improv, by ear, reading | BC F13, F15; LBC §5.2 | partial | partial | stage ladder; lines |
| bass · repertoire | LBC §5.2 uncounted [A] | — (by decision) | — | — |
| drums · rudiments, grooves | DC §4.2; RTT §6.3 | full | Y | feedback lines |
| drums · coordination | DC §4.2 | partial | Y | per-family thresholds unconfirmed; lines |
| drums · fills & form, by ear, reading | DC §4.2 | partial | partial | top levels (T6–T8) |

**Pattern.** Measures and level tables are now broad (LBC covers every row). The two systematic holes are **(4) in-level steps** on Touch, Time and voice, and **(5) measured-vs-target feedback lines** on the material-owned areas (scales, chords, comping, voice), where DIAG gives only redirect lines.

---

## 4. Top gaps and the recommended next spec (priority: piano, ear, voice, guitar, bass, drums)

| # | Gap | Why first | Recommended next spec |
|---|---|---|---|
| 1 | **Piano Time · pulse**: 7 of 9 levels empty; click and slow ladders have no drill steps to run on | it gates from L0; the owner's own practice uses timed drills daily | **SPEC-PULSE**: pulse drill steps L0–L8 with in-level ladders (click density × length × slow floor × drift), feedback lines for drift and rushing |
| 2 | **Piano Touch · balance**: 6 of 8 levels empty, no ladder, thresholds [I] | gates from L1; balance is the melody-over-accompaniment skill every piece needs | **SPEC-BALANCE**: same shape as SPEC-PEDAL (sources, `melodyOf`/`chordsOf` thresholds per level, in-level ladder: hands → within a hand → inner voice) |
| 3 | **Piano Time · subdivision**: 4 of 7 gating levels empty; in-level order missing | gates from L2 | **SPEC-SUBDIVISION**: fill @3, 5, 7, 8 from ABRSM / Trinity sight-reading rhythm rows; ordered steps |
| 4 | **In-level order for Touch dynamics, accent and articulation** (many values open at L2 with no order) | the owner asked for in-level steps everywhere; cheap to fix | **one amendment to LBC §4.1–§4.2**: an ordered ladder per level (as SPEC-PEDAL §5) |
| 5 | **Piano Repertoire · pieces**: no in-level ladder; `pieces@8` empty | the owner practises pieces daily; a level holds pieces of very different weight | **SPEC-PIECE-LADDER**: order pieces inside a level by measured features (length, texture, tempo, marks), the L8 set |
| 6 | **Ear**: 2–6 exercises per tier, unordered; feedback lines thin | course order: ear second | **amend SPEC-EAR-AND-READING**: an ordered ladder per tier, measured-vs-target lines |
| 7 | **Voice · expression and time** (no measure / nothing below T3) | voice third; mic-only measures need a validation plan | **SPEC-VOICE-EXPRESSION** (formant/level measure, AGC gate, thresholds) and the sung-time T0–T2 rows |
| 8 | **Guitar · time / comping / repertoire** per-level asks | guitar fourth | **amend LBC §5.1** with per-level rows and ladders |
| 9 | **Bass · improv / reading** stage ladders | bass fifth | **amend BASS_CURRICULUM** with stage ladders |
| 10 | **Drums · fills & form, by ear, reading** top levels; lines | drums sixth | **amend DRUMS_CURRICULUM** T6–T8 rows |

Not a gap by decision: voice and bass repertoire (uncounted, [A]); `memory` (a run mode of pieces at L8 by design, but it still lacks a feedback line).
---

## Amendments from the piano-depth sections (2026-12-14)

Applied from SPEC-PIANO-DEPTH v1's sections (A, B, D, E, SPEC-TIME-DEPTH, SPEC-PEDAL).

- **§2 (A §11.8).** Scales, arpeggios, fingers, hands, build and connect move to **full** depth: feedback lines and sources are added. The jazz rows stay [I] by design.
- **§2 (E §12).** Melodic, harmonic, transpose, sing, reading, pieces and memory move to **full**, with in-level steps Y.
  - KNOWN_EMPTY melodic@3 and harmonic@3/4 are filled by E-a.
  - Transposition is now sourced (E §4.2).
  - pieces@8 is resolved by E Q3.
- **§2 (B, T, SPEC-PEDAL, D).** Dynamics, articulation, balance, pedal, pulse, subdivision, odd meters, comping, left hand, melody with chords, lines and vocabulary each have their depth section. The 25 piano sub-areas are now all specified (SPEC-PIANO-DEPTH v1 §2).
