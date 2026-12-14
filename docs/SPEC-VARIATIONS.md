# SPEC — The variation layer: orthogonal expression and time axes over any material (v2.1, 2026-12-14)

Doc status: draft — v2.1 adds the piano-depth amendments (last section); v2, the expression axes split into orthogonal dimensions (loudness level and shape, accent pattern, articulation level and shape, balance, pedal) plus the time axes (swing ratio, click density, beat placement by reference), each with a MIDI measure, a mic statement, an opening tier and a source; one opening-by-level table anchored on the ABRSM, Trinity and RCM syllabi; the skill-map impact (no new sub-area); a bounded combination rule through the one selector; the chips go; migration of the lens ids; spec-check round 1 applied; docs only, 4 owner questions open (2026-12-14)

Docs only. This spec changes no app code. It replaces v1 (2026-12-11) in full. v1's material validity, identity, coldness and supply rules are carried here (§7–§9), updated for the new axes.

**Why (owner, 2026-12-14).** Shown the chip row "as written · crescendo · accents · f · p · staccato", the owner said the row is wrong. Expression is made of **orthogonal axes**:
- loudness: a level (p…f) and its gradient over a line (crescendo, diminuendo);
- note length (articulation): a level (legato…staccato) and its gradient (poco a poco staccato or legato);
- time, in the same engine: swing feel (with tempo), click density, and placement on the beat.

**Combinations** of these axes, gradients included, belong in the variation engine, not in chips. Later the same day he added:
- **accent patterns** are a central axis family;
- there are more expression axes, and he invited research into ones he did not name (memory `orthogonal-expression-axes`).

**Legend.**
- [V-web] checked on the web this session (2026-12-14); "abstract" means only the abstract or a publisher page was read.
- [V-repo] verified earlier in a repo doc or measured by existing code (named).
- [A] an owner decision (memory or spec).
- [I] an app choice with no published source.
- [U] unverified: never a basis, never offered (§2.9 lists what is held).
- **guess** marks a number with a calibration plan (§13, item 17).

**Reads with:**
- SPEC-VARIATION-STEPS v1 (VS): the step-down, the one counter, time feel (§10). This spec does not repeat them.
- SPEC-SPIRAL-PRACTICE §16 (scheduling).
- SPEC-SKILL-MAP v7 §5 (SM; lens and time cells).
- SPEC-AMBIENT-EVIDENCE v2 (AE).
- SPEC-CONTENT-GAPS v2 (CG).
- SPEC-DIAGNOSTIC-FEEDBACK.

---

## 0. Summary

1. **Ten axes, each a dimension with discrete values.** Two of them are gradients (`loud-shape`, `artic-shape`), each the gradient of a level axis. No axis lumps two dimensions (§2).

   | Family | Axes | Credited area |
   |---|---|---|
   | Loudness | `loud` level, `loud-shape` | Touch |
   | Emphasis | `accent` pattern, `balance` | Touch |
   | Length | `artic` level, `artic-shape` | Touch |
   | Pedal | `pedal` | Touch |
   | Time | `swing`, `click`, `place` (VS §10) | Time |

2. **A variation is a combination** of 1 to N axis values. N is 1 below tier 4, 2 at tiers 4–5 and 3 from tier 6, as today (canon-approval §5). A fixed conflict matrix decides which values may share a take (§3).
3. **One selector.** `pickVariation` orders the candidates least-used and weakest first, by **each axis's own measured share** (not the whole take's clean share, as today). It stacks through one fit routine shared with the improvisation constraints (§4).
4. **Each axis is graded and credited on its own**: its own factor in the take, its own area (Touch or Time). A miss on one axis never voids another's verdict (§5).
5. **The chips go.** The take shows a one-line label ("Staccato · crescendo") and the marks on the staff (dots, hairpins, accents, dynamics), with the existing "Marks" legend.
   - "As written" stops being a choice. It is what every take plays when no variation is drawn, and the only mode on pieces.
   - Feedback is one line per axis that missed, naming measured vs target (§6).
6. **Migration:** the `Lens` type and `withLens`, both chip rows, the `toneturn.lens` key, and the `dynamics` / `touch` / `feel` axis ids are deleted. Stored `:lens-*` / `:feel-swing` item ids are renamed once. The click-thinning ladder in coach.ts becomes the `click` axis (§10).
7. **Openings by level** are one table (§2.10), anchored on the ABRSM 2025–26, Trinity 2023 and RCM 2022 syllabi where they speak. Trinity's "a dynamic and an articulation per scale from G4" confirms the existing two-axes-at-L4 step, so the stacking rule is unchanged.
8. **Skill map (§5.3):** every expression axis fits an existing Touch sub-area (`dynamics`, `articulation`, `balance`, `pedal`), and the time axes fit Time (`subdivision`, `pulse`). No new sub-area, no change to promotion. One guard: variant supply never makes an empty sub-area cell required.
9. **Held [U] (§2.9):**
   - unverified: ghost notes, subito p / fp, rubato, agogic accent;
   - unverified *and* hard to measure apart: tenuto, half pedal.

   Each comes in when a source is fetched or a measure exists.

**Resolution gate (spec-check step 0).** `churn.py 7` (run 2026-12-14) says DIMINISHING RETURNS on the re-opened rules (RECORD_MIN, RECORD_SHARE). This spec touches neither, nor any pass rule. A variation take never passes its base (frozen, memory `pass-rule-freeze`).
- **Learner-facing delta:** about 1 varied take in 3 visits (unchanged share) now asks for a *combination*. A learner at T4+ meets each expression axis about once per 30-minute session instead of one lumped "dynamics" lens.
- **Cost:** ≈ 22 agent-hours and ≈ 12 test files (§12).
- **Safety net:** the base's straight takes and the frozen pass rule. A wrong axis tier changes only which practice take comes, never a level.

---

## 1. The code today (redesign-v2 at c8fd3b36f)

| What | Where | Problem for v2 |
|---|---|---|
| Axis table | variationAxes.ts:50–53 | `dynamics` lumps cresc, accents, p and f; `touch` holds staccato only; `feel` has one value (swing) |
| Lenses | keyIndex.ts:322–370 `Lens`, `LENSES`, `LENS_NAME`, `LENS_SHORT`, `withLens` | a flat list of six values over two dimensions; `withLens` refuses a cross-accent outright (keyIndex.ts:361) |
| Chip rows | Drills.tsx:3649–3656 (coach, `cLens`, line 2157); PracticeKeys.tsx:346–352 (`lens`, line 249); both read/write `toneturn.lens` | the row the owner rejected; a chip take keeps the plain item id (`keepId`, Drills.tsx:2227, 2694), so a chip lens is a second path beside the variation items |
| Selector | variation.ts:226–281 `pickVariation`; stacking variation.ts:270–279 | only `feel` / `reg` stack on a lens; a staccato + crescendo take cannot exist |
| Use and weakness | variationAxes.ts:405–468 `axisUse`, `axisWeak` | id string matching on `:lens-`; `axisWeak` gives every axis of a stacked item the **whole take's** clean share |
| Coach phrases | variation.ts:308–312 `varyPhrase`; coachPhrases.ts:115–121 | one phrase per lens |
| Click thinning | coach.ts:237–243 `THIN_EVERY`, `thinLv`; coach.ts:1145, 1318–1328 | a separate ladder outside the variation engine (memory `sparse-click-proposal`, built 0.145.7) |
| Credit | credit.ts:63, 86, 108 (`lens` on an entry; lens entries kept out of rank passes; `lens-cell` to Touch) | keeps working; `lens` becomes the combination mark |
| MIDI measures | touch.ts: `shapeOf`:224, `zonesOf`:283, `hairpinsOf`:347, `levelOf`:379, `lengthsOf`:482, `articulationOf`:531, `measureSwing`:599, `pedalOf`:642, `chordsOf`:672, `accentsOf`:735, `subitoOf`:872, `melodyOf`:1002 | most measures exist, but they are driven by `goal.dynamics` (one value) and note marks |
| Mic measures | micTouch.ts:1–40 (`MIC_TOUCH`) | relative loudness (≥ 5 dB step), shape (≥ 6 dB, R² ≥ 0.6), legato vs detached only for notes ≥ 250 ms apart below C6; no absolute level, no accents at speed, no balance, no pedal, no portato |
| Staff marks | perfMarks.ts:45 `PERF_ORDER`; DrillTake.tsx:841–880 (one shared renderer and its "Marks" legend) | draws `dynMark`, `hair`, `stac`, `accent`, `ten`, `slur`, `sub` from note fields; a variation that writes those fields gets its marks and legend for free |
| Goal types | types.ts:230 `Dyn`; types.ts:231 `Articulation` (`legato`, `staccato`, `portato`); types.ts:237 `DynamicsGoal` (a single value: `cresc`, `terraced`, `accent3`, `voicing` …) | one `goal.dynamics` cannot hold a level and a shape and an accent pattern at once |

---

## 2. The axes

Every axis has:
- discrete **values**;
- a **gradient** where one is musically defined;
- the **MIDI measure** (the existing function, or the one new function to add);
- what the **microphone** can measure;
- an **opening tier** (the item's tier; Level = Grade, memory `piano-skills-audit-2026-12-11`);
- a **source**.

All velocity thresholds use the learner's calibrated span (`velSpan`, touch.ts:89; `dynBand`, touch.ts:95), so there is no second velocity scale.

**Definitions** used below:
- **r**, the length ratio of a note: (note-off − note-on) ÷ (the next same-hand onset − note-on). It is read only with CC64 up.
- **span**: the calibrated velocity span.
- **seg**: a gradient segment, i.e. the notes over which one gradient runs.

### 2.1 Loudness level (`loud`)

| Value | Opens | MIDI measure | Mic |
|---|---|---|---|
| `p`, `f` (`mp`, `mf` L1) | L0 | `levelOf` (touch.ts:379, E4): the share of notes inside `dynBand(level)`, no creep louder through the take; kept at the existing E4 threshold | not measured: no absolute level on a phone (micTouch.ts header) |
| `pp` / `ff` | L2 / L5 | same | not measured |

- With a non-steady `loud-shape`, `loud` is the **start level** of the shape. The value set is then limited to the levels the shape can leave from: a crescendo never starts at `f` or `ff`, and a diminuendo never starts at `p` or `pp` (§3).
- **Source:** dynamics as levels is standard notation [V-repo MEASUREMENT-AUDIT §2]. Trinity gives each scale a set dynamic and touch (f or p from G2, the 2023 syllabus) [V-web]; ABRSM sight-reading has f / p at Initial, mf / mp at G1, pp at G2, ff at G5 [V-web]. Openings: §2.10.

### 2.2 Loudness shape (`loud-shape`, the loudness gradient)

| Value | What | Opens | MIDI measure | Mic |
|---|---|---|---|---|
| `steady` | no change (the default; not a variation) | — | `levelOf` creep check | — |
| `cresc` | louder through the line | L1 over 1–2 bars; L2 over a line | `shapeOf` halves (touch.ts:224, `half`:167): slope, R², range ≥ ½ span | ≥ 6 dB, R² ≥ 0.6 |
| `dim` | softer through the line | L1 / L2, as `cresc` | same, `dir` −1 | same |
| `hairpin` | < > out to the turning note and back (today's `cresc` lens) | L2 one hand; L7 a scale hands together | `shapeOf` both halves, peak at the turn | same |
| `terraced` | echo: one phrase or bar at the start level, its repeat a step softer, then back | L2 | `zonesOf` (touch.ts:283, E3b): each zone in its band, a step between zones and none inside them | relative step ≥ 5 dB between zones |
| `arch` | each phrase grows to its high point and falls away (per phrase, not per line) | L4 | **new** `archOf`: per phrase of ≥ 6 notes, the two `half` fits around the phrase's highest pitch; kept when ≥ ¾ of the phrases pass | per phrase ≥ 6 dB: only at ≤ 4 notes a second (guess) |

- **Minimum length (owner's example: "a legato gradient over 2 notes, no"):** a gradient segment holds **≥ 6 notes and ≥ 2 beats** per direction [I, guess]. `shapeOf` already skips a hand with fewer than 4 onsets (touch.ts:234). A hairpin therefore needs ≥ 12 notes, and an arch needs phrases of ≥ 6 notes. Material that is too short refuses the value (§7).
- **The start level is graded.** `shapeOf` checks only the slope today. v2 adds a start-band check: the median velocity of the segment's first 3 notes inside `dynBand(start level)` (guess: 3 notes). "Crescendo from p" is kept only when both the slope and the start band are met.
- **Accented notes are left out of the shape fit** when an `accent` axis shares the take. Otherwise the accents add scatter, R² falls and an honest crescendo fails. This is one change to `onsetsOf` (touch.ts:130): a skip set.
- **Sources:**
  - crescendo, diminuendo and hairpins: standard notation [V-repo MEASUREMENT-AUDIT E1–E3];
  - the phrase arch: KTH performance rules, "Phrase Arch" (louder and faster toward the phrase middle, softer at its end) [V-web, speech.kth.se/music/performance/Texts/phrasing.htm], and Todd 1992, "The dynamics of dynamics", JASA 91(6) [V-web abstract];
  - terraced dynamics are offered as a practice shape (echo) with **no style claim** in the copy, because the Baroque-style claim is only partly sourced [V-web partial] → the copy never says "Baroque style".

### 2.3 Accent pattern (`accent`, per-note emphasis; a family of patterns)

An accent is a note louder than its unaccented neighbours. It is not the take's overall level, so it is a separate axis from `loud` and combines with it.

**MIDI measure:** `accentsOf` (touch.ts:735).
- The accented notes' median velocity must beat the nearest unaccented neighbours by **need = max(8, 0.1 × span)**.
- Unasked accents (`extra`) are counted.
- It runs per hand and needs ≥ 3 accented and ≥ 3 plain notes.

**Today** `accentsOf` grades only `goal.dynamics` `accent3` / `accent4` or the `groups3`, `groups4` and `accent-shift` variants (touch.ts:736). In v2 it grades any note marked `accent` by the pattern transform.

| Pattern value | Which notes | Opens | Note |
|---|---|---|---|
| `every-2` | every 2nd note from the first | L1 | ABRSM sight-reading: accents at G1 |
| `every-4` | every 4th note (with the beat in 16ths, or beats 1 and 3 in 8ths) | L1 | today's `accent4` lens |
| `beat-1` | the notes on beat 1 | L0 | metric position |
| `beats-13` | beats 1 and 3 | L1 | |
| `beats-24` | beats 2 and 4 | L2 | the backbeat |
| `beat-4` | beat 4 | L2 | owner example |
| `group-first` | the first note of each figure group (`figureCell`, keyIndex) | L2 | owner list |
| `slur-first` | the first note of each slur (written, or the `artic` transform's slur pairs) | L2 | owner list; needs slurs |
| `turn-top` / `turn-bottom` | the turning notes: the highest (lowest) note of each figure | L2 | owner list; needs ≥ 3 figures |
| `offbeats` | the off-beat 8ths ("and"s) | L3 | owner list |
| `every-3` | every 3rd note when the figure or the meter groups in 2s or 4s: a cross-accent | L7 [I] (amended 2026-12-14) | owner example |
| `332`, `every-5` | mixed groupings against a group of 4 (3+3+2, every 5th) | L6 | |
| `sfz` | one strong accent (sforzando) per phrase, on the phrase's last downbeat; need doubled | L4 | the `sub: 'sf'` mark, `subitoOf` (touch.ts:872) |

- **Cross-accents are now a deliberate value, not a refusal.** `withLens` refuses `accent4` on 3-grouped figures (keyIndex.ts:361). In v2 that combination is the value `every-4` *against* a group of 3. It is a cross-accent with the label "accent every 4th (against the group)", and it opens at L7 like `every-3` (amended 2026-12-14, see the amendment note).
- **An accent never lands on a note the figure already stresses by itself** (the first note of a 4-note group in `every-4` on a 4-group). On such material the value is plain `group-first`, not a cross-accent (dedupe).
- **Mic:** not measured. The previous note's ring hides a +3 dB step at speed (micTouch.ts header). The take runs as practice with "Not measured with the microphone".
- **Sources:**
  - an accent as emphasis: standard notation [V-repo touch.ts accents G-audit];
  - grouping against the meter (3+3+2, hemiola) as "grouping dissonance": Krebs 1999, *Fantasy Pieces*, OUP [V-web abstract];
  - accenting every 3rd note as a *scale practice* device is the owner's decision [A]. No published technique book was fetched this session, so the copy states the exercise only;
  - sforzando = a sudden strong accent [V-web Merriam-Webster].

### 2.4 Articulation level (`artic`, note length)

| Value | Target r (MIDI) | Opens | Mic |
|---|---|---|---|
| `legato` | each note held into the next: off ≥ next on − 10 ms (the slur check, touch.ts:557) | L0 | legato vs detached: notes ≥ 250 ms apart, below C6 |
| `portato` | 0.6 < r ≤ 0.9 (guess) | L5 | not measured (micTouch: portato not heard) |
| `staccato` | r ≤ 0.6, on ≥ 80 % of the notes (touch.ts:551–563, existing) | L0 five-finger; L4 scales one hand; L6 scales hands together | detached only, same limits |
| `staccatissimo` | r ≤ 0.35 (guess) | L6 | not measured |
| `split` | per hand: one hand `legato`, the other `staccato` (both orders) | L4 | not measured (one sound, no hands) |

- **Measure:** `articulationOf` (touch.ts:531) generalised from the note marks `stac` / `slur` to the `artic` value. Each band is a share of notes ≥ 0.8, the existing threshold. Notes under CC64 are not judged (as `lengthsOf`), which is why `pedal` conflicts with `artic` (§3).
- **`split`** (the owner's two-hand contrast) is an `artic` value, not a separate axis. It fills the same length slot: one length per hand.
- **Sources:**
  - Trinity tests scales and arpeggios staccato and legato from Grade 4 [V-web Trinity "Piano technical work" page]. ABRSM asks for staccato scales hands separately at G5 and at the examiner's choice from G6; RCM asks for staccato pentascales at Prep A. The openings in §2.10 follow these (L0 five-finger, L4 scales one hand, L6 hands together);
  - staccato ≈ half the value, staccatissimo ≈ a quarter, portato ≈ three-quarters [V-web Dolmetsch, "Music Theory Online" lesson 21, snippet]. Sources disagree (from ½ down to about 1/10), so the bands are **guesses** set from the existing 0.6.

### 2.5 Articulation shape (`artic-shape`, the length gradient)

| Value | What | Opens | MIDI measure | Mic |
|---|---|---|---|---|
| `steady` | default | — | — | — |
| `to-stac` | poco a poco staccato: legato at the start, staccato by the end | L5 | **new** `lengthShapeOf`: least-squares fit of r on note index (`fit`, touch.ts:61); kept when the slope has the asked sign, the first third's median r ≥ 0.9, the last third's ≤ 0.6, and R² ≥ 0.5 (guess) | not measured |
| `to-legato` | poco a poco legato: the reverse | L5 | same, reversed | not measured |

- **Minimum length:** ≥ 9 notes (three thirds of ≥ 3) and ≥ 2 beats. A gradient over a few notes is refused, as the owner said.
- With `artic-shape` set, `artic` is not a separate value. The shape fixes both ends, so the two share one slot (§3).
- **Source:** "poco a poco" means "little by little" (standard Italian term). The exercise itself is the owner's decision [A].

### 2.6 Balance (`balance`, new; owner invitation)

| Value | What | Opens | MIDI measure | Mic |
|---|---|---|---|---|
| `top` | in chords and voicings, the top note louder than the rest | L3 | `chordsOf` top-voiced share (touch.ts:672, B4 / G7) | not measured |
| `rh-over` | the right hand louder than the left (melody over accompaniment) | L1 | `melodyOf` (touch.ts:1002) per bar, or the hands' median velocities ≥ need apart (the `hands-dyn` factor) | not measured |
| `lh-over` | the left hand louder (a bass melody) | L3 | same, reversed | not measured |

- **Source:** in piano performance the melody is played louder than the accompanying notes (the "velocity artifact" of melody lead). Goebl 2001, "Melody lead in piano performance: expressive device or artifact?", JASA 110(1) [V-web abstract]. Melody over accompaniment is already measured on pieces [V-repo MEASUREMENT-AUDIT §8.3].
- **Valid only** on material with ≥ 2 simultaneous voices (`top`) or with both hands (`rh-over`, `lh-over`).

### 2.7 Pedal (`pedal`, new; owner invitation)

| Value | What | Opens | MIDI measure | Mic |
|---|---|---|---|---|
| `none` | default for drills; not a variation | — | — | — |
| `legato` | change the damper pedal at each harmony change, after the new chord sounds | L4 | `pedalOf` / `analyzePedal` (touch.ts:642): per change, kept per change | not measured (the release is not heard under the pedal) |

- **Valid only** on material whose harmony changes (`harmonyChanges`, touch.ts:626): broken chords, cadences, comping. Never on a scale: a held pedal over a scale blurs it.
- **Only offered when the device settings record a pedal.** A new per-device flag `pedal: true` is set the first time CC64 arrives from that device (memory `device-settings`: per connected device, on the device). A learner without a pedal never sees it.
- **Source:**
  - CC64 is the sustain (damper) pedal, with 0–63 off and 64–127 on [V-web Hass, *Introduction to Computer Music*, ch. 3, cmtext.com];
  - CC67 is the soft pedal [V-web, makers' MIDI manuals, snippet];
  - the change-after-the-chord technique is measured by existing code [V-repo `analyzePedal`]. Its teaching wording ("syncopated pedal") was not fetched this session, so the copy says only "change the pedal with each chord".

### 2.8 Time axes

| Axis | Values | Opens | MIDI | Mic | Source |
|---|---|---|---|---|---|
| `swing` | `straight` (default), `light`, `triplet`, `heavy` | `triplet` L1; `light` L3; `heavy` L5 | `measureSwing` (touch.ts:599) median ratio and spread, against the value's band | yes (onsets) | the ratio falls toward even as the tempo rises: on the ride cymbal up to about 3.5:1 at slow tempi, near 1:1 at fast ones; soloists swing less. Friberg & Sundström 2002, *Music Perception* 19(3) [V-web abstract + KTH page] |
| `click` | `all` (default), `13`, `24`, `one`, `gap` (`ThinClick`, coach.ts:232; jazz order `24` before `13`, coach.ts:234) | the existing order, earned: `THIN_EVERY` = 3 clean takes open the next | the drift between clicks (`tempoDrift`, touch.ts:576) and onset error, as today | yes | [A] owner option A, 2026-11-27 |
| `place` | `ahead`, `behind`, `centre`, against the baseline take | as VS §10.1 (L4 in improvisation and in Drills) | **VS §10.3, not repeated here** | no (VS: MIDI only) | VS §10.3 |

**Swing bands.** The value sets the ratio as the long note's share of the beat. `swingBand` (touch.ts:589) stays the tempo rule:
- `light`: target 0.60 (0.55–0.65);
- `triplet`: target 0.67 (0.62–0.72), offered up to ♩160;
- `heavy`: target 0.72 (0.67–0.77), offered up to ♩120 only.

They use `swingBand(bpm, ratio)`'s existing ratio form (target ± 0.05, touch.ts:590), with targets 0.60, 0.67 and 0.72; the tempo-only form (capped at 2/3) stays the default for `straight` material asked to swing by the score. These targets are **guesses** inside the cited range, calibrated in shadow. **Valid only** on material whose line has on-beat 8th + off-beat 8th pairs in one hand on ≥ 3 beats (`measureSwing` returns null below that, touch.ts:599–625): never on 16th lines, triplet grids or `perBeat` 3 figures. Swing is never offered under ♩90 or above ♩260 (v1). `heavy` follows the drummer figures, so it is only offered where the source shows such ratios (slow tempi).

**Click as an axis.** Only on `thinnable` material (coach.ts:241: constant 4/4, no meter changes, no tempo map, no groups, not untimed); never on odd meters. Today the earned level `c.thin` is one `{id, lv, run}` for the whole coach run (coach.ts:1318–1328); v2 keeps it **per item** (`ItemState.ax.click.lv`), seeded from the run's level on migration. The `click` axis value of a take is the item's earned thinning level, or one below it. It is never above the earned level, so the coach.ts ladder rule (`THIN_EVERY`, a miss steps back one) becomes the axis's own progression. The selector may pick a lower click level as part of a combination, but never a higher one.
- The teacher's "!" keeps `all`.
- Calibration takes keep `all`.
- `place` requires `click` = the baseline's click (§3).

### 2.9 Considered and held (not offered in v2)

| Candidate (owner list or literature) | Why held | What brings it in |
|---|---|---|
| Ghost notes (jazz lines) | [U]: only a glossary snippet and a lesson page were found, no book source this session | a fetched jazz-pedagogy source; the measure exists for drums (`ghost` band, types.ts:805) |
| Subito p, fp | [U]: no source fetched for subito p | a fetched dictionary entry; the measure exists (`subitoOf`, `fp`) |
| Rubato vs strict | no measurable target (a good rubato is a matter of taste), and only partly sourced (Hudson 1994, *Stolen Time* [V-web abstract]: Romantic melody rubato over a steady accompaniment) | never a drill axis; pieces keep their own timing tolerance |
| Tenuto | full value is not separable from `legato` by length on MIDI at speed (both r ≈ 1), and "slight stress" would be a loudness claim | a measure that separates them; the mark is still drawn on scores (`ten`, types.ts:357) |
| Half pedal | [U] whether the owner's device sends continuous CC64; MIDI allows it [V-web Hass] | a device check (values between 1 and 126 seen) |
| Agogic accent (emphasis by lengthening) | [U] no source fetched | a source |
| Una corda (CC67) | sourced, measured (`unaCordaOf`, touch.ts:905), but it is a colour switch, not a practice demand on a drill | stays a score mark only |

### 2.10 Opening by level (the one table)

This is the only table of openings. Every "Opens" cell above repeats it, and `expr.ts` holds it as data, pinned by `exprOpen.test.ts` (X1).
- **"L"** is the item's level (Level = Grade); in this spec "tier" (T) and level (L) of an *item* are the same number (`VaryCtx.tier`). The *cell* tier of §8.3 is a different quantity (the credited area's tier) and never decides an opening.
- **A value opens at the level shown on the base material named.** Below that level it is never a candidate.

**Syllabus sources, all fetched this session [V-web]:**
- **ABRSM:** *Piano Practical Grades 2025 & 2026* (a retailer-hosted copy of ABRSM's PDF): scales p.14–44, sight-reading parameters p.15.
- **Trinity:** *Piano Syllabus, graded exams from 2023* (trinitycollege.com, resource 9079): scale requirements p.97–117, sight-reading p.81, exercise groups p.27–30.
- **RCM:** *Piano Syllabus 2022 Edition* (teacherportal.rcmusic.com): technical tests p.9–120.
- **Not checked:** RCM's separate *Technical Requirements for Piano* book.

| Axis | Value (and its scope) | Opens | Anchor |
|---|---|---|---|
| `loud` | `p`, `f` | L0 | ABRSM sight-reading: f / p at Initial; Trinity scales: f or p from G2 |
| `loud` | `mp`, `mf` (as a start level) | L1 | ABRSM sight-reading: mf / mp at G1; Trinity scales mf at Initial–G1 |
| `loud` | `pp` | L2 | ABRSM sight-reading: pp at G2 |
| `loud` | `ff` | L5 | ABRSM sight-reading: ff at G5 |
| `loud-shape` | `cresc` / `dim` over 1–2 bars (≥ 6 notes, §2.2) | L1 | ABRSM sight-reading: hairpins at G1 |
| `loud-shape` | `cresc` / `dim` / `hairpin` over a whole line (≥ 4 bars), one hand, at the variation tempo | L2 | [I] the existing `control` shape steps teach it early (MEASUREMENT-AUDIT E1); **guess** |
| `loud-shape` | `hairpin` over a whole scale, hands together | L7 | Trinity scales: "crescendo / diminuendo (p – f – p)" at G7–8 |
| `loud-shape` | `terraced` (echo by phrase) | L2 | [I] **guess**; Trinity scales already ask for a set level per scale from G2 |
| `loud-shape` | `arch` per phrase | L4 | [I] **guess**; source of the shape: KTH phrase arch, Todd 1992 |
| `accent` | `beat-1` | L0 | RCM: "metric accentuation" in the rhythm tests from Prep A |
| `accent` | `every-2`, `every-4`, `beats-13` | L1 | ABRSM sight-reading: accents at G1 |
| `accent` | `beats-24`, `beat-4`, `group-first`, `slur-first`, `turn-top` / `turn-bottom` | L2 | [I] **guess** |
| `accent` | `offbeats` | L3 | [I] **guess** |
| `accent` | `every-3` against a grouping of 2 or 4, and `every-4` against a group of 3 (cross-accents) | ~~L4~~ **L7** (amended 2026-12-14) | [I] **unverified**; the earlier audit (AUDIT-KEY-SESSION-FLOW #4: no cross-rhythm below T7) stands until a verified source says otherwise |
| `accent` | `sfz` | L4 | [I] **guess** |
| `accent` | `332`, `every-5` against 4 | L6 | [I] **guess**; grouping dissonance as a concept: Krebs 1999 |
| `artic` | `legato` | L0 (the default touch: a variation value only where the material's own default is detached, e.g. a staccato-written figure, and as an end of `artic-shape` / `split`) | all three boards: scales legato unless stated |
| `artic` | `staccato` on five-finger figures (pentascales) | L0 | RCM: legato and staccato pentascales at Prep A |
| `artic` | `staccato` on scales and arpeggios, one hand | L4 | Trinity: legato or staccato from G4; ABRSM: staccato hands separately at G5 |
| `artic` | `staccato` on scales, hands together | L6 | ABRSM: legato or staccato at the examiner's choice from G6 |
| `artic` | `portato` | L5 | [I] **guess**; no board asks for it in technical work |
| `artic` | `staccatissimo` | L6 | [I] **guess**; no board asks for it |
| `artic` | `split` (one hand legato, the other staccato) | L4 | [I] **guess**; Trinity's G1 exercise has articulation contrasts, but not hands split |
| `artic-shape` | `to-stac`, `to-legato` | L5 | [I] **guess**; no board asks for it |
| `balance` | `rh-over` | L1 | Trinity: "tone, balance and voicing" exercises from Initial; the `balance` sub-area opens L1 |
| `balance` | `lh-over` | L3 | Trinity G3 exercise: the melody in the left hand over a quieter right hand |
| `balance` | `top` (chords) | L3 | [I] **guess** |
| `pedal` | `legato` | L4 | the `pedal` sub-area opens L4 (subAreas.ts); Trinity sight-reading: simple pedalling at G5; ABRSM sight-reading: right pedal from G6 |
| `swing` | `triplet` | L1 | **guess**; ABRSM Jazz Piano: swung and straight quavers from G1 [V-web snippet only: a retailer page, to be confirmed on ABRSM's own page] |
| `swing` | `light` | L3 | [I] **guess** |
| `swing` | `heavy` (slow tempi only) | L5 | [I] **guess**; ratio range from Friberg & Sundström 2002 |
| `click` | `13`, `24`, `one`, `gap` | earned (§2.8), at any level, only where `thinnable` (coach.ts:241: steady 4/4, no tempo map, no groups) | [A] owner option A |
| `place` | `ahead`, `behind`, `centre` | L4 | VS §10.1 |

**Axes per take, by level** (the existing rule, kept):

| Level | Axes in one take | Anchor |
|---|---|---|
| L0–L3 | 1 | Trinity scales G2–3 ask for one varied thing (f or p), with legato fixed |
| L4–L5 | 2, at most one a gradient | Trinity scales from G4 ask for a dynamic **and** an articulation per scale (two axes) |
| L6–L8 | 3, at most two gradients (≥ 16 notes each) | Trinity G7–8 ask for a gradient with an articulation (two axes); a third is [I] **guess**, kept from canon-approval §5 [A] |

The syllabi confirm the step at L4 and give no reason to move L6. **No change is proposed.**

---

## 3. Combination rule

### 3.1 Slots

Each take holds at most **one value per axis**. The ten axes fall into **six slots**, and each slot also holds at most one value:

| Slot | Axes |
|---|---|
| loudness | `loud` and `loud-shape`, which combine as one start level + shape |
| emphasis | `accent` or `balance` |
| length | `artic` or `artic-shape` |
| pedal | `pedal` |
| time | `swing`, `click`, `place` (see the matrix) |

A plain (straight) take has no slot filled.

### 3.2 How many axes (by tier, the existing rule)

| Item tier | Axes in one take | Extra limits |
|---|---|---|
| T0–T3 | 1 | — |
| T4–T5 | 2 | at most **one gradient** (a non-steady `loud-shape` or any `artic-shape`) |
| T6–T8 | 3 | two gradients only on material with ≥ 16 notes per gradient direction; never three |

The tier is the item's tier (`VaryCtx.tier`) and the counts are unchanged [A canon-approval §5].
- A `loud` start level that comes with a shape counts as **one** axis together with the shape: "crescendo from p" is one demand.
- A `loud` level on its own is one axis.

### 3.3 Pair matrix

✓ combines, ✗ conflicts, ≥Tn only from that tier (beyond §3.2).

| | loud-shape | accent | balance | artic | artic-shape | pedal | swing | click | place |
|---|---|---|---|---|---|---|---|---|---|
| **loud** (level) | start level (one axis) | ✓ | ✗ (`levelOf` pools both hands, touch.ts:379; a level with a balance would fail one hand's band) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| **loud-shape** | — | ✓ (shape fit skips accents) | ✓ ≥T5 (the shape per hand, the balance held) | ✓ | ≥T6 (two gradients) | ✓ | ✓ | ✓ | ✓ |
| **accent** | | — | ✗ (one emphasis slot; an accent in a chord drill would fight the top voice) | ✓ | ✓ | ✓ | ✓ | ✓ | ✗ (accents move onsets early; the placement mean would be biased [I]) |
| **balance** | | | — | ✓ | ✓ | ✓ | ✓ | ✓ | ✗ (same reason) |
| **artic** | | | | — | ✗ (one length slot) | ✗ (the pedal holds the sound and hides note-off; owner's example "staccato vs pedal-held legato") | ✓ | ✓ | ✓ |
| **artic-shape** | | | | | — | ✗ (same) | ✓ ≥T6 | ✓ | ✓ |
| **pedal** | | | | | | — | ✗ (no pedal on swung lines in v2 [I]) | ✓ | ✗ |
| **swing** | | | | | | | — | ✓ (`24` is the natural pair) | ✓ (VS §10.3: only on-beat notes are read) |
| **click** | | | | | | | | — | ✗ unless `click` = the baseline's click (VS §10.2) |

**Value-level conflicts** (inside an allowed pair):

| Value or pair | Rule |
|---|---|
| `cresc` from `f`/`ff`; `dim` from `p`/`pp` | refused (no room to move) |
| `hairpin` | starts at `p` or `mp` (guess) |
| `terraced` | start level `f` or `mf`; the echo is the softer zone |
| `artic` `split` + `balance` `rh-over` | ✓, a classic texture (legato melody over a detached accompaniment) [I] |
| `artic` `staccatissimo` + `loud` `pp` | refused below T6: the key may not speak at that velocity on some instruments (guess) |
| `swing` + `accent` `offbeats` | ✓ |
| `swing` + `accent` `every-3`, `332`, `every-5` | ✓ only from L5 (two rhythmic layers) |

**The other axes in the same take** (`licks`, `register`, `rhythm`, `colour`, `hand-split`, the improvisation constraints). They count toward the §3.2 cap, and they follow one rule:
- they may share a take with the **loudness** and **length** slots;
- they never share one with a **beat-position** value: the `accent` patterns tied to beats (`beat-1`, `beats-13`, `beats-24`, `beat-4`, `offbeats`, the cross-accents) or `place`. A dotted rhythm or an inserted lick moves the notes those values name;
- `hand-split` never shares a take with `balance` or with `artic` `split` (all three re-assign the hands);
- a lick never takes `swing` when the lick level already carries its own feel.

`fits` holds these as data next to the expression matrix, and `exprFits.test.ts` pins them.

**Material conflicts** (§7) come first: a value the material refuses is never a candidate.

### 3.4 Musical soundness (the owner's examples)

- **Staccato + crescendo: yes.** They are in different slots, and both measures read different data (r vs velocity).
- **A legato gradient over 2 notes: no.** The §2.5 minimum length refuses it.
- **Staccato + pedal: no** (§3.3).
- **Accent every 3rd + crescendo: yes** at T4+. The crescendo is fitted without the accented notes (§2.2).
- **Hairpin + poco a poco staccato:** only T6+ and only on ≥ 16 notes a direction.

---

## 4. The one selector

`pickVariation` (variation.ts:226) stays the only selector for Drills, By key, By topic, the daily workout and the family coach. `pickConstraints` (variation.ts:197) stays the selector for improvisation stage takes. v2 changes four things:

1. **Candidates per axis value.** `axesFor(d, bpm, input)` returns every value valid for the material (§7), the tier (§2), the device (a pedal recorded in the device settings) and **measurable on this input for this drill at this tempo** (`measurable(axis, drill, bpm, input)`: on the mic, legato / staccato only when the notes are ≥ 250 ms apart and below C6, micTouch.ts `MIC_TOUCH`). A value that cannot be measured here is not a candidate. A take that ends with no axis measured (a dropped mic, a pedal held through) is practice only: not clean, no `ax`, and it is not counted in `axisUse`. This replaces `lensesFor` plus the feel / register / rhythm list.
2. **One stacking routine.** The Drills branch stacks like `pickConstraints`:
   - take the main value by score;
   - add values by score while `fits(a, b)` holds (the §3.3 matrix and the §3.2 caps, as data next to `conFits`);
   - never repeat this item's last combination or the session's last one (`comboKey`).

   Both branches call one `stack(ordered, room, fits, avoid)` function. Today the Drills branch hard-codes stacking only `feel` / `reg` (variation.ts:270–279), and that code is deleted.
3. **Score per axis, from its own measure.** `axisWeak` reads the per-axis result of each take (§5.1: `ItemState.ax[axis] = [ok, n]`, written beside `con`), not the item's channel clean share. Today, on a stacked item, `axisWeak` gives the take's single clean share to every axis on it (variationAxes.ts:447–464). In v2 a missed crescendo on a staccato + crescendo take marks `loud-shape` weak and leaves `artic` alone. The `axisScore` formula (use ÷ the most-used candidate + success) is unchanged.
4. **Gates unchanged:**
   - eligibility (`varyEligible`);
   - the first visit straight;
   - `VARY_GAP` = 4 plain takes between variation takes;
   - two varied visits in three;
   - the session meets the lick and expression at least once (memory `variation-layer-licks-dynamics`; `had.lens` becomes `had.expr`).

**The first session chance.** Expression is met at least once per session: the first chance goes to the lowest-scored expression axis. The principle sweep (`var-sweep`, v1) now asks for ≥ 1 expression take and ≥ 1 lick take per 30-minute session. Over 5 sessions it also asks for ≥ 3 different expression axes, so one axis cannot hog the layer.

**Step-down** (VS §2.3, not repeated): after the trigger, the take drops **one axis**, the one with the lowest measured share. v2 makes VS's measure source (a) exact for the expression axes, because each axis now has its own `ok / total` (§5.1). The VS tie order holds: the axis added last goes first.

**Lick and other non-expression axes** (`licks`, `register`, `rhythm`, `colour`, `hand-split`, the constraints) are unchanged. They are candidates in the same ordered list and fill no expression slot. The §3.2 count includes them: a lick take at T4 may carry one expression axis, never two.

---

## 5. Grading and credit

### 5.1 One verdict per axis

The variation transform writes the note fields the graders and the staff already read:

| Axis | Note fields written |
|---|---|
| `loud`, `loud-shape` | `dynMark` on the first note of each zone; `hair` over the shaped notes |
| `accent` | `accent` |
| `artic` | `stac`, or `slur` ids for legato |
| `pedal` | `pedalMarks` |

The take's `goal.dynamics` / `goal.articulation` single values are replaced by `goal.expr: ExprCombo`, an ordered list of `{axis, value}`.

`analyzeTouch` (touch.ts:1059) runs the measure of **each axis in the combination** and returns an explicit `AxisVerdict {axis, ok, n, measured, line}` per axis, beside the factor list. The factors alone cannot carry it: a met measure pushes no factor, `levelOf`'s lines have severity 0 (touch.ts:396–399) and `analyzeTouch` drops severity-0 lines, and the accent and articulation severities are capped below 1 unless the drill's goal or marks ask for them (touch.ts:736, 775, ~1124). For an axis in `goal.expr` those caps do not apply (its miss is a real miss of the variation item). The take stores `ax[axis] = [ok, n]` per axis on the variation item:
- `ok` is 1 when the axis met its target on this take;
- `n` is 1 when the axis was measurable.

The take is **clean** for its own variation item only when every measured axis is met and the notes and time are clean, as today.

An axis that cannot be measured on this input (mic, §2) writes no `ax` entry. The take shows "Not measured with the microphone" for it, and it is never counted as a miss.

### 5.2 Credit (each axis its own area)

| Axis | Area credited (MIDI) | Never credits |
|---|---|---|
| `loud`, `loud-shape`, `accent`, `balance`, `artic`, `artic-shape`, `pedal` | Touch lens cell (SM §5.2, L2); drums: Rudiments for `loud`, `loud-shape`, `accent` | the base item's pass, its tempo ladder, Technique, transfer records, Touch form (AE O3) |
| `swing`, `click`, `place` | Time cell (SM §5.1); bass Time & groove; drums Grooves | the same |

- **A combination writes one cell entry per axis that met its target.** It writes **nothing** for an axis that missed. It never writes a cell for an axis it did not ask for: a staccato take with a lucky crescendo credits only `artic`.
- **Both areas from one take** (e.g. `artic` + `swing`) is allowed. Each is a separate demand, measured separately.
- The base's straight takes stay the only pass takes of the base (frozen).
- **credit.ts changes (it does not hold today):** `lens-cell` fires on any non-mic take with a `lens` tag, with no clean check, to Touch only (credit.ts:108); the time cell fires on any timed take. v2 adds `ax: AxisVerdict[]` to the take record, and `creditOf` writes one entry per **met** axis, routed by the axis's sub-area → area (§5.3): Touch, Time, drums Rudiments or Grooves. An axis that missed or was not measured writes nothing. The plain item's own time-cell rule is untouched.
- credit.ts still keeps these entries out of rank passes (credit.ts:86). The entry's `lens` field carries the combination mark.

### 5.3 Skill map impact (sub-areas)

Areas come from `AREA_MAP` (areaMap.ts:78–121) and piano sub-areas from `SUB_AREAS` (subAreas.ts:70–100). There is no second table: each axis row in `expr.ts` names its sub-area id, and the area is that sub-area's `area`.

**Piano (keys).** Touch sub-areas today:
- `dynamics` opens L0;
- `balance` opens L1;
- `articulation` opens L0;
- `pedal` opens L4.

| Axis / value | Sub-area | Why it fits |
|---|---|---|
| `loud`, `loud-shape` (cresc, dim, hairpin, terraced, arch) | Touch / `dynamics` | velocity level and its change; the `control` dynamics steps (control 3–5, 13–16, 19–21) already hold cresc, dim-cresc and terraced |
| `accent` (every pattern, incl. `sfz`) | Touch / `dynamics` | per-note velocity; today's `accent3` / `accent4` control step sits in `dynamics` (generate.ts:7390) |
| `artic`, `artic-shape`, `split` | Touch / `articulation` | note length (r); control 1, 2, 9, 17, 18 and advanced 12–13 |
| `balance` (`rh-over`, `lh-over`, `top`) | Touch / `balance` | control 6–8 (melody over Alberti, one hand louder), k-indep 7 and 12 |
| `pedal` | Touch / `pedal` | control 10 (direct and legato pedal), k-pedal 1–3 |
| `swing` | Time / `subdivision` | the 8th-note division (opens L2; a `triplet` take at L1 is practice with a cell entry, below the gate) |
| `click`, `place` | Time / `pulse` | steady pulse with less click, and placement against the pulse |

**Is a new sub-area needed ("accents", "phrasing")? Recommendation: no.**
1. Accents and phrase shapes are measured on the same evidence as `dynamics`: velocity against the calibrated span. One sub-area per evidence type keeps one cell scale.
2. Every piano sub-area with a `first` level gates promotion (`gates: first !== null`, subAreas.ts:66; `gatingSubs`). A new gating sub-area would add a requirement to every promotion from its level up. That is a promotion-rule change, which is frozen (memory `pass-rule-freeze`).
3. A non-gating sub-area (like `sing`) would show a level the learner cannot use, a second display layer.

If the owner wants "accents" or "phrasing" visible, the honest way is a named **row inside** `dynamics` in the By topic list (a display group), not a sub-area. This is owner question Q4.

**Effect on promotion (stated, not changed):**
- A variation take never counts toward a rank pass. Lens-tagged entries are kept out (credit.ts:86; axisRank.ts:31, "full click only").
- A thinner `click` is also kept out, as today (the thinned-click tag).
- Variation takes write SM lens and time **cells** (L2, X5) and count toward supply, capped at ⌊min/3⌋ (§9). They never move a sub-area level by themselves.
- **One interaction to guard:** SPEC-PRACTICE-BY-SUBAREA Q15 does not require an empty sub-area × level cell until content exists (`KNOWN_EMPTY`, subAreaLevels.ts). Variant supply **must not** count as "content exists" for that check. A variant cannot pass a rank, so a cell made non-empty only by variants would block promotion with nothing able to pass it. `exprCredit.test.ts` pins this (X5).

**Per course:**

| Course | Axes that apply | Where they credit (areaMap.ts) |
|---|---|---|
| Keys | all | Touch (`dynamics`, `articulation`, `balance`, `pedal`), Time (`subdivision`, `pulse`) as above |
| Guitar | `swing`, `click`; `artic` legato / staccato as practice on the mic | Time; guitar has no Touch area and no sub-areas, so articulation credits nothing |
| Bass | `swing`, `click`, `place` | Time & groove (bass `time`); `b-ghost` stays its own family |
| Drums | `loud`, `loud-shape`, `accent` (MIDI kit) | Rudiments (drums `technique`, named Rudiments) |
| Drums | `swing`, `click`, `place` | Grooves |
| Voice | none in v2 | Expression & control already has its own levels (`v-dyn`, `v-artic`, mic); a voice axis would join through VS §2.3's rule when built |

---

## 6. What the learner sees

### 6.1 The chips go

Both chip rows are deleted:
- Drills.tsx:3649–3656, the coach row;
- PracticeKeys.tsx:346–352, the key list row.

No chip, no `toneturn.lens` key, no "As written" button.

### 6.2 The take

- **One-line label** in the take header's subtitle slot, built by `varyName`:
  - en: "Staccato · crescendo"; he: "סטקטו · קרשנדו";
  - the middle dot joins the values; Hebrew keeps "p" and "f" inside `<bdi>`;
  - the label is never a list inside one isolate: each English term gets its own `<bdi>` (CLAUDE.md).
- **Marks on the staff.** They come from the note fields (§5.1) through the one renderer (DrillTake.tsx:841):
  - dots for staccato;
  - hairpins for shapes;
  - `>` for accents;
  - p / f for levels;
  - slurs for legato;
  - the pedal line.

  The existing "Marks" legend lists exactly the kinds shown (memory `symbol-legend`).
- **Two marks are new to the renderer:**
  - a wedge `▾` for staccatissimo (SMuFL `articStaccatissimoAbove`);
  - "poco a poco stacc." / "poco a poco legato" as a text mark over the gradient's span. `PERF_ORDER` gets `stacc-mo` and `poco`.

  Portato draws as dots under a slur (existing `stac` + `slur`). Balance draws no mark: the label carries it ("top note louder"), and the legend gets a text row.
- **"As written"** means the score's own marks. It is the only mode of pieces, Repertoire runs, first reads and level tests (§7). On a drill it is simply a take with no variation, and the label slot stays empty.
- **The brief line** before a variation take (memory `brief-before-task`) names the combination in one line: "Same scale · staccato, getting louder" / "אותו סולם · סטקטו, מתחזק".

### 6.3 One-line feedback per axis

The line comes from the one diagnosis function (memory `never-bare-not-yet`, SPEC-DIAGNOSTIC-FEEDBACK), one line per axis that **missed**, worst first. At most two lines on a 390 px screen, and the rest sit under "Why?".

| Axis | Miss line (en / he; numbers measured / target) |
|---|---|
| `loud` | "Too loud for p: average 78, aim under 55." / "חזק מדי ל־<bdi>p</bdi>: ממוצע 78, היעד מתחת ל־55." |
| `loud-shape` | "Crescendo: rose by 6, aim 15 or more." / "קרשנדו: עלה ב־6, היעד 15 לפחות." |
| `accent` | "Accents 4 louder than their neighbours, aim 12." / "ההטעמות חזקות ב־4 משכנותיהן, היעד 12." |
| `artic` | "Staccato: notes held 78% of the gap, aim 60% or less." / "סטקטו: הצלילים נמשכו 78% מהמרווח, היעד 60% או פחות." |
| `artic-shape` | "Getting shorter: the last notes held 85%, aim 60% or less." / "מתקצר: הצלילים האחרונים נמשכו 85%, היעד 60% או פחות." |
| `balance` | "Top note louder in 4 of 10 chords, aim 8." / "הצליל העליון חזק יותר ב־4 מתוך 10 אקורדים, היעד 8." |
| `pedal` | "Pedal changed late at 3 of 8 chords." / "הפדל הוחלף באיחור ב־3 מתוך 8 אקורדים." |
| `swing` | "8ths almost even (0.55), aim 0.64–0.70." / "השמיניות כמעט שוות (0.55), היעד <bdi>0.64–0.70</bdi>." |
| `click` | as today (the drift line) |
| `place` | VS §10.3 |

- **When every axis is met:** one line, "Staccato and crescendo both clean." / "הסטקטו והקרשנדו נקיים."
- No zero is shown after real practice (memory `no-discouraging-zeros`). A measured 0 accents becomes "No accents heard yet; aim 12 louder."
- The graphic on the notes is the existing per-note touch view (DrillTake.tsx:1184): a velocity bar with the target band, or note-length bars.

### 6.4 A learner override in free practice: recommended, behind one button

**Recommendation:** yes, but only in **free practice**: the Drills list when it is played by hand, and the key list in PracticeKeys. Never in a coach session (key session, By topic, daily workout), never on pieces.
- One small button "Expression" / "הבעה" opens a sheet.
- The sheet has **one row per axis** (orthogonal, as the owner describes it), each a segmented control.
- "Auto" is the default of every row, and the sheet closes on its own.
- Conflicting values grey out, with the reason in one line ("Pedal hides staccato").
- The tier cap (§3.2) applies, so a T2 learner sets one row.

**Why:** a learner preparing a piece wants to practise "staccato in the left hand" on purpose. A teacher may assign it too (the teacher's "!" stays the way to turn the layer off).

**Rejected alternative:** no override at all. That is simpler, but it blocks deliberate practice of a known weakness.

The override's takes are the same variation items as the coach's (same ids, same credit), so there is no second path. This is owner question Q1.

---

## 7. Validity per material (carried from v1 §3, updated)

| Material | Loudness | Accent | Balance | Articulation | Pedal | Swing | Click | Place |
|---|---|---|---|---|---|---|---|---|
| Single-line drills (scales, arpeggios, five-finger, sequences) | ✓ | ✓ (cross-accents on regular figures only) | `rh-over` / `lh-over` hands together | ✓ | ✗ | ✓ ♩90–260 | ✓ | ✓ |
| Chord and voicing drills | ✓ | `turn-top` / `turn-bottom` only | ✓ | ✓ | ✓ (harmony changes) | comping rhythms only | ✓ | ✓ |
| Licks | ✓ | ✓ | — | ✓ | ✗ | ✓ | ✓ | ✓ |
| Drum grooves, rudiments | ✓ (Rudiments) | ✓ (Rudiments) | — | — | — | ✓ | ✓ | ✓ |
| Bass lines | — (no Touch area) | — | — | — | — | ✓ | ✓ | ✓ |
| Guitar (mic) | practice only | practice only | — | `legato` / `staccato` practice only | — | ✓ | ✓ | — |
| Piece spans (span loop only) | only where the span has **no** mark of that kind | as loudness | as loudness | as loudness | only where unmarked and harmony changes | never | ✓ | never |
| Time-family items (`k-rhythm`, `b-time`, `d-*` time) | ✓ | never (their rhythm is the content) | — | ✓ | — | never | ✓ | never |
| Repertoire runs, counted piece runs, first reads, level tests, reading, by-ear, a round of the base's area, acquisition (first 3 takes), coordination stages, cold checks, `!` sessions | never | never | never | never | never | never | never | never |

**Rules behind the table** (v1 §3 rules 1–6 hold):
1. Never alter a performance.
2. A score mark wins.
3. Credit Touch only on MIDI; mic takes are practice with "Not measured with the microphone".
4. A rate-keeping variation shares the base's feel-group ladder.
5. Its first take is at min(0.85 × the group tempo, the re-entry tempo) (`varyNps`, unchanged).

New in v2:
- **the minimum lengths** of §2.2 and §2.5;
- the "≥ 3 accented and ≥ 3 plain notes per hand" validity check for an accent pattern (carried from `accentsOf`, touch.ts:747, now checked before the pick);
- **swing** only on 8th-pair material (§2.8);
- **click** only on `thinnable` material (§2.8).

---

## 8. Identity and coldness (carried from v1 §5, updated)

### 8.1 Ids

- **The variation item id:** the plain id + one `:x-<axis>-<value>` suffix per axis, sorted, using only `[a-z0-9-]` (the parsers split on `:` and match `[a-z0-9-]+`, variationAxes.ts:405–425), e.g. `scale-C:x-artic-stac:x-lshape-cresc-p`.
  - The same combination in any order is the same item (sorted suffixes; `comboKey` for the session marks).
  - A start level that comes with a shape is the shape value's last part (`lshape-cresc-p`).
  - Axis short ids in suffixes: `loud`, `lshape`, `acc`, `bal`, `artic`, `ashape`, `ped`, `swing`, `click`.
- **The credited cell id** (v1 §5.1), one per axis: `var:<axis>:<value>:<baseFamily>:<baseLevel>`.
- **The base's identity is unchanged.** Notes, rhythm and written marks are identity; variation values are not (the Q12 pass-union rule).

### 8.2 Coldness

- A variation item is **cold for an axis's cell** when that cell id had no take in the last 2 h (`COLD_GAP_MS`).
- It is **never cold for the base**: any take warms the base, and the scheduler never varies a `claimed` round item.

### 8.3 Tier of a cell

`variantTier(axis, value, base) = min(8, axisTier + densityBonus(base))`, as v1 §5.2:
- `axisTier` is the "Opens" column of §2;
- the density bonus is 0 to +2 from the base level's target nps (`rateTier`, passageFigures.ts:420);
- calibrated on the calibration accounts (§13.17).

---

## 9. Supply (carried from v1 §6)

- **The unit:** one (axis value, base family, variant tier). Keys add nothing.
- **A combination is not a new unit:** each axis value is counted once, on its own, so combinations cannot inflate supply.
- **The cap:** ⌊min/3⌋ of an area's per-tier minimum.

The added values raise the uncapped catalogue but not the capped capacity. v1 §6's table holds for every tier from T3 up. T0 Touch gains `every-2` + `p` + `f` (3 of a cap of 4, up from 2).

---

## 10. Migration (no two layers)

| Site | Change |
|---|---|
| keyIndex.ts:317–370 | delete `Lens`, `LENSES`, `LENS_NAME`, `LENS_SHORT`, `withLens`; the transform becomes `withExpr(d, combo)` in a new `src/engine/drills/expr.ts` (one file: the value tables of §2, `fits`, `withExpr`, the minimum-length checks) |
| variationAxes.ts:18–30, 50–53 | `AxisId`: delete `dynamics`, `touch`, `feel`; add `loud`, `loud-shape`, `accent`, `balance`, `artic`, `artic-shape`, `pedal`, `swing`, `click` (`place` arrives with VS B-chunks); the `pedal` *progression* row (line 79, "pedal under the progression", a pedal point) is renamed `pedal-point` so the ids do not clash |
| variationAxes.ts:92–96 | `AxisVar`: `{kind:'feel'}` → `{kind:'expr'; axis; value}`; `axisOfVar`, `axisVarMark`, `axisVarSuffix`, `axisVarName`, `axisVarLong` follow |
| variationAxes.ts:302, 364 | `feelOk` / the swing transform move into `expr.ts` (`swing` values) |
| variationAxes.ts:405–468 | `axisUse` / `axisWeak`: parse `:x-` ids; `axisWeak` reads `ItemState.ax` (§4.3); the `:lens-` and `:feel-` branches are deleted after the id migration |
| variation.ts:5–8, 85–95, 98, 118–122, 244–279, 285–296, 308–312, 321, 335 | `Variation` loses `kind:'lens'`; `lensesFor` deleted; `VaryCtx.lenses` → `axes`; `had.lens` → `had.expr`; stacking through the shared `stack` (§4.2); `varyPhrase` → one phrase built from the label ("Now: staccato, getting louder.") |
| coachPhrases.ts:115–121 | `varyCresc`, `varyAccent`, `varyP`, `varyF`, `varyStacc`, `varyFeel` → one `varyExpr` with the label |
| coach.ts:237–243, 1145, 1318–1328 | `thin` state becomes the `click` axis's earned level (§2.8): kept in `ItemState.ax.click.lv`, read by `axesFor`; `withThin` stays as the `click` transform inside `expr.ts`; the separate thinning branch at 1145 is deleted (the click joins the combination like any axis) |
| coach.ts:329, 441; keyCoach.ts:1943; tempoRule.ts:53; warmUp.ts:64–74 | comments and the `:lens-` / `:feel-` id test in warmUp → `:x-` |
| Drills.tsx:295, 2156–2158, 2227, 2694, 3649–3656 | delete `cLens`, the chip row and the `withLens(…, keepId)` path; add the free-practice "Expression" button + sheet (§6.4) |
| PracticeKeys.tsx:21, 248–264, 346–352 | same |
| types.ts:230–237, 387–388, 695–696 | `goal.expr: ExprCombo` replaces `goal.dynamics` / `goal.articulation` **for variation takes only**; written drills (control, terraced levels, pieces) keep their marks and are graded as written. One reader: `analyzeTouch` reads `goal.expr` when present, else the written marks |
| touch.ts:130, 531, 735, 1059 | `onsetsOf` skip set (§2.2); `articulationOf` from the `artic` value; `accentsOf` grades any `accent` note; new `archOf`, `lengthShapeOf`; factors carry `axis` |
| credit.ts:63, 75, 86, 108 | the take record gains `ax`; `lens-cell` becomes one entry per met axis, routed by area (Touch, Time, Rudiments, Grooves); the time cell of a variation take reads `ax` |
| perfMarks.ts:45; DrillTake.tsx | `stacc-mo`, `poco` marks and legend rows |
| storage | a one-time rename of stored item ids, run at load like the other `*Migrate` files (badgeMigrate.ts pattern): `:lens-cresc` → `:x-lshape-hairpin-p`; `:lens-accent4` → `:x-acc-every-4`; `:lens-even-p` → `:x-loud-p`; `:lens-even-f` → `:x-loud-f`; `:lens-staccato` → `:x-artic-stac`; `:feel-swing` → `:x-swing-triplet`; stacked suffixes are re-sorted; `passLog[].lens` values map the same way; the saved coach memory (`VaryMemory`: `hist` marks `lens:*` / `feel:swing`, `had.lens` → `had.expr`, coach.ts:441) is mapped, and a saved `pending` variation of the old kind is dropped (the next visit draws again); `c.thin` seeds `ax.click.lv` of the run's items; takes made through the chip path (`withLens(…, keepId)`, Drills.tsx:2227, 2694) were stored on the plain item with a `lens` tag and stay there untouched (credit.ts:86 already keeps them out of rank passes); the localStorage key `toneturn.lens` is removed. The progression row `pedal` was never built, so no stored id carries it and the rename to `pedal-point` needs no data migration |

**The grep for the leftover guard** (`no-two-layers`, a test): no `withLens`, `LENSES`, `:lens-`, `:feel-swing`, `toneturn.lens` or `data-lens` left in `src/` after the migration chunk, except inside the migration file itself.

---

## 11. Coverage

**Courses:**
- **piano:** all axes;
- **guitar:** time axes, plus articulation practice on the mic;
- **bass:** time axes;
- **drums:** loudness and accents → Rudiments; time → Grooves;
- **voice:** none in v2 (voice Expression has its own levels, memory `voice-2-decisions`);
- **ear:** n/a (no played material).

| Module | Expression axes | Time axes |
|---|---|---|
| Key session (By key), By topic, daily workout, family coach | ✓ through `pickVariation` | ✓ |
| Drills list, Licks, Encore (free practice) | the override sheet (§6.4); the coach's draw where the list runs the coach | ✓ |
| Improvisation stage | `dynamics` constraints of VS §9.7 are renamed onto `loud` / `accent` values (one table), measured by the same functions | `place` (VS §10) |
| Piece coach | span loop only, unmarked spans only (§7) | `click` only |
| Level test, rounds, Repertoire, My song, games | never | never |

**Inputs:**
- **MIDI:** all axes.
- **Mic:**
  - measured: `loud-shape`, `terraced` (relative), `artic` legato / staccato (slow notes), and the time axes except `place`;
  - not measured: the rest, which say "Not measured with the microphone" and are never counted as a miss;
  - a mic learner's selector gets only the measurable axes, so the layer never fills a session with takes it cannot grade.
- **None** (no input): the layer is off.

---

## 12. Build chunks

| Chunk | Content | Acceptance (test files) | Est. |
|---|---|---|---|
| **X1 the value tables (pure)** | `expr.ts`: §2 values, opening tiers, minimum lengths, `fits` (§3), `withExpr` writing note fields | `exprFits.test.ts` (table-driven: every ✗ of §3.3 refused, every ✓ allowed, the §3.2 caps per tier, the value conflicts); `exprMinLength.test.ts` (a gradient on 2, 5, 8 notes refused; 12 allowed) | 4 |
| **X2 graders per axis** | `analyzeTouch` per-axis factors with `axis`; `archOf`, `lengthShapeOf`; the shape fit skips accents; `ItemState.ax` | `exprGrade.test.ts` (synthetic takes: a clean staccato + flat take → `artic` ok, `loud-shape` miss; accents on a crescendo do not break the fit; portato and staccatissimo bands); `micExpr.test.ts` (mic: `accent` unmeasured, writes no `ax`) | 5 |
| **X3 the selector** | `axesFor` per value; shared `stack`; `axisWeak` from `ax`; `had.expr`; the click axis from `thin` | `varyCombo.test.ts` (T3 → 1 axis, T4 → ≤ 2 with ≤ 1 gradient, T6 → ≤ 3; never a ✗ pair; least-used and weakest first; the per-axis weakness moves only the missed axis); `var-sweep` (≥ 1 expression + ≥ 1 lick per 30-min session; ≥ 3 expression axes over 5 sessions); VS step-down test reads `ax` | 5 |
| **X4 migration + UI** | id rename; delete lenses and chips; label, marks, legend rows; the "Expression" sheet; one-line feedback through the diagnosis function | `exprMigrate.test.ts` (every old id maps; stacked ids merge; idempotent); `noLensLeftovers.test.ts` (the §10 grep); screenshots he + en at 390 and 1280 (and 320 for the sheet), with the longest label ("Poco a poco staccato · accent every 3rd (against the beat)") | 5 |
| **X5 credit** | one cell entry per met axis (needs v1's V3 cells, SM §5.1–§5.2) | `exprCredit.test.ts` (an `artic` + `swing` take writes one Touch and one Time entry; a lucky unasked crescendo writes nothing) | 3 |

≈ 22 agent-hours. Order: X1 → X2 → X3 → X4. X5 waits for the cells (v1 V3). X1–X4 are useful practice before X5 credits anything.

---

## 13. Spec-check (round 1)

| # | Item | Answer |
|---|---|---|
| 1 | Evidence unit | one axis verdict per take (`ax[axis]`), thresholds in §2 per value |
| 2 | Pass rule | unchanged: the base passes on straight takes only; cells by SM's rule, sessions ≥ 2 h apart |
| 3 | Memory vs skill | loudness, length and timing are not memorisable; one variant item per round (v1 §4); coldness per cell id |
| 4 | One engine | `pickVariation` + the shared `stack`; credit through SM cells only; one grader (`analyzeTouch`) |
| 5 | Ready → round → level | v1 §4 unchanged (a passed cell can be a round item, ≤ 1 per round) |
| 6 | Challenge keeps rising | the combination count grows with tier (1 → 2 → 3), and the values open by tier |
| 7 | Courses | §11 |
| 8 | Modules | §11 table |
| 9 | Inputs | §11 and §4.1: measurability is decided per drill, tempo and input before the pick; an unmeasured take counts for nothing |
| 10 | Beginner day 1 | no variation in acquisition; first variations at L0 are `p`, `f`, `beat-1` accents and staccato on five-finger figures only (§2.10); no zero shown |
| 11 | Returner | `axisUse` is lifetime, so a returner's least-used axis comes first; nothing restarts |
| 12 | Strong player placed high | starts at its tier's caps (2–3 axes) at once; no forced climb through single axes |
| 13 | Teacher | "!" turns the layer off (unchanged); the teacher may assign an override combination in free practice (§6.4) |
| 14 | Offline / reload | the pending variation is in `VaryMemory.pending` (JSON, saved with the run), unchanged |
| 15 | Gaming | a lucky unasked axis credits nothing (§5.2); an axis unmeasurable on mic credits nothing; combinations do not add supply units (§9) |
| 16 | Wrongly held back | a variation never blocks the base; a missed axis lowers only that axis's weakness; the minimum-length rule refuses gradients that would be unfair to measure |
| 17 | Constants | every **guess** (the [I] openings of §2.10, portato / staccatissimo bands, lengths, arch, swing bands) is calibrated in shadow: 4 weeks of `ax` data on the two calibration accounts, then the share of axis misses per value; a value missed in > 60 % of takes at its tier moves up one tier (with an owner OK) |
| 18 | Screenshots | mockup `docs/mock-variation-axes.html` (he + en, 390 + 1280); build screenshots in X4 |
| 19 | One screen | the label is one line; feedback ≤ 2 lines + "Why?"; the sheet is one screen at 390 |
| 20 | No two layers | §10 |
| 21 | Amendments | §15 |
| 22 | Owner principles | `orthogonal-expression-axes`, `variation-layer-licks-dynamics`, `sparse-click-proposal`, `hand-split-axis` (unchanged axis), `step-down-after-misses`, `only-verified-theory` (§2.9), `diagnostic-feedback` (§6.3), `symbol-legend`, `no-discouraging-zeros`, `pass-rule-freeze`, `unified-engines` |

**Adversarial simulation (skill step 2): n/a.** No rule here moves a level or a tempo: variation takes never pass a base, never enter a rank pass (credit.ts:86), and keep the existing `varyNps` first tempo.

**Adversarial learners (paper; X3's sims run the real selector):**
- *Expression farmer* (plays one easy axis well): the least-used ordering moves on, and the 5-session sweep asks for ≥ 3 axes. Supply is capped (§9).
- *Mic learner:* never offered an axis the mic cannot grade as the only demand, and never blocked by one.
- *Strong learner at T6:* three axes from the first variation take; values above the item's tier never appear.
- *Lucky sloppy p = 0.5 on a two-axis take:* the take is clean only when both axes are met. The base pass is untouched, so no level moves. The gates of §2 are SM's for the cells.

**Red team (fresh context, round 1, 2026-12-14).** The findings are listed in §16 and applied.

---

## 14. Owner questions (defaults applied until answered)

1. **A learner override in free practice?** An "Expression" sheet, one row per axis, default Auto, only in free practice (§6.4). **Default: yes.**
2. **A crescendo over a whole line opens at L2** (one hand, at the variation tempo, as the existing `control` steps teach it), while Trinity asks for it on scales hands together only at G7. Or hold every whole-line gradient until L7? **Default: L2 one hand, L7 hands together** (§2.10).
3. **Click thinning joins the engine** as the `click` axis. The earned ladder stays its ceiling, and the selector may combine a thinner click with other axes (§2.8). Or keep the thinning as its own ladder? **Default: join** (one engine, memory `unified-engines`).
4. **No new sub-area for accents or phrasing** (§5.3): they stay in Touch / `dynamics` (a new gating sub-area would change promotion, which is frozen). If you want them visible, they become a named group inside Dynamics in By topic. **Default: inside Dynamics, no group.**

---

## 15. Amendments to other specs

| Spec | Section | Change |
|---|---|---|
| SPEC-VARIATION-STEPS v1 | §2.3 (a) | the expression axes' measured share is `ItemState.ax[axis]` (this spec §5.1); `dynamics` / `touch` rows → the §2 axes |
| SPEC-VARIATION-STEPS v1 | §9.7 | the improvisation `dyn-*` constraints read the `loud` / `accent` value tables of `expr.ts` (one table) |
| SPEC-SPIRAL-PRACTICE | §16.2 | the feel list = this spec's §2 axes |
| SPEC-SKILL-MAP v7 | §5.1–§5.2 | one cell entry per met axis (§5.2) |
| SPEC-AMBIENT-EVIDENCE v2 | §5.1 O3 | unchanged (a variant cell write is L2, never form) |
| SPEC-CONTENT-GAPS v2 | §6.2 | supply unit per axis value (§9) |
| SPEC-PRACTICE-BY-SUBAREA v2 | Q15 / `KNOWN_EMPTY` | variant supply never counts as "content exists" for an empty sub-area × level cell (§5.3) |

---

## 16. Red-team findings (round 1, 2026-12-14)

One fresh-context reviewer, given only the spec, the checklist and the code paths. 3 blockers and 6 majors were found, and all are applied:
1. **blocker:** the existing measures cannot yield a per-axis ok / n (severity-0 lines dropped, caps below 1) → an explicit `AxisVerdict` per axis, with no caps for `goal.expr` axes (§5.1).
2. **blocker:** the start level of a shape had no grader, and `loud` + `balance` would fail on pooled hands → a start-band check in `shapeOf` (§2.2); `loud` × `balance` ✗ (§3.3).
3. **blocker:** credit.ts writes a lens cell for any tagged take, Touch only, with no clean check → `ax` on the take record; one entry per met axis, routed by area (§5.2, §10).
4. **major:** the non-expression axes had no conflict rows → the rule in §3.3.
5. **major:** the click values did not match the code (`bar` / `2bars` do not exist; `c.thin` is per run; `thinnable` only) → `ThinClick` values, per item, `thinnable` only (§2.8, §2.10).
6. **major:** openings stated twice and differently; `top` named on two axes; "five gradients"; tier vs level; legato as a variation; a 1-bar hairpin below the minimum → reconciled; `turn-top` / `turn-bottom`; tier = level for items; legato only where the default is detached (§0, §2.3, §2.10).
7. **major:** mic measurability depends on tempo and register; unmeasured takes counted → `measurable(axis, drill, bpm, input)` before the pick; an unmeasured take counts for nothing (§4.1).
8. **major:** swing validity, and `heavy` outside `swingBand` → 8th-pair material only, ≥ 3 beats; bands through `swingBand`'s ratio form (§2.8).
9. **major:** migration missed `VaryMemory`, `pending`, `had.lens`, the chip takes and the id characters → listed (§10), and the ids use `[a-z0-9-]` only (§8.1).
10. **minor:** sourcing. The syllabus page anchors come from fetched PDFs, one of them (ABRSM) a retailer-hosted copy. The ABRSM Jazz G1 swing anchor is a retailer snippet only, so `swing` `triplet` at L1 stays a **guess** until ABRSM's own page is fetched. The pedal-presence state is now named (a device flag, §2.7).

Round 2 not run (the time box); no blocker remains open by the reviewer's list.
---

## Amendments from the piano-depth sections (v2.1, 2026-12-14)

Applied from the amendment lists of SPEC-PIANO-DEPTH v1's six sections. Where a pair rule here differs from the one matrix, SPEC-VARIATION-LOAD §18 (data `docs/piano-depth/matrix.json`) wins: it is the spec of record for every pair.

**§3.3 (the pair matrix): rows added and changed.**
- From A §11.2:
  - `hand-split` × `pedal` ✗ (the bass hand defines the change) and × `place` ✗;
  - on hands items (`k-indep`, `k-keyx`): `accent` ✗ on canon and polyrhythm, `swing` only on 8th ostinato items, `place` ✗ (two rhythms give no single placement mean);
  - on trills (fingers): `accent`, `artic` and `swing` ✗.
- From T §13: `slow` × `pedal` ✓; `place` × hands ✗; `slow` × the improvisation constraints and × `licks` ✗ in v1.
- From SPEC-PEDAL §13:
  - `half` × `accent` ✗;
  - `harmonic` × click `one` / `gap` ✗ below L7;
  - `dry` × `artic` ✓ (the natural pair);
  - pedal × `licks` and × the improvisation constraints ✗ in v1.
- From D §9:
  - comping: a beat-tied `accent` ✗; `artic` from L4; `balance top` from L3; `swing` only with 8th pairs on ≥ 3 beats;
  - `lefthand`: `pedal` ✗ on stride, boogie and walking;
  - `melodychords` × `accent` ✗.
- Matrix reconciliation (VL §18.5):
  - `loud-shape` × `artic-shape` opens at **L7**, not T6 (B's first step; the stricter value);
  - `artic-shape` × `balance` opens at **L6**, not ✓.

**§2.2 / §7 (B §B9).** The hairpin span table (B §B1.1a) is the material rule of every `loud-shape` value. The one renderer draws a hairpin up to 3 bars and words beyond that.

**§2.5 / §2.10 (B §B9).** `artic-shape` gains scopes: hands together L6, the two-way `swell` L7, contrary hands L8.

**§2.6 / §2.10 (B §B9).** `balance` scopes, with `layers` beyond L8:
- a held bass L1;
- a moving bass L2;
- the chorale soprano L5;
- a one-hand melody L6;
- a shaped melody over a soft inner note L7.

**§2.7 / §2.10 (SPEC-PEDAL §6.1).** The pedal values:
- `legato` L4;
- `dry` L4, graded only when the pedal is live this session;
- `harmonic` L6;
- `half` L7, continuous pedal only;
- `direct` is content only;
- `flutter` is held beyond L8.

Half pedal leaves §2.9's held list (it is measured per device, SPEC-PEDAL §3.5). Una corda stays a mark only.

**§2.8 (T §13).** Click values `bar2` and `bar4`. Swing ✗ on triplet and tuplet grids (restated). **The swing floor is ♩60** (owner, LBC Q4, 2026-12-14). T's amendment to ♩60 (from LBC §6.3, [I]) is held by the matrix's stricter value until the owner answers SPEC-PIANO-DEPTH Q21.

**§4 (B §B9; VL §4.3).** The in-level gate: the new value of a track is its first unmastered value.

**Open check (B §B9).** Resolve the Trinity exercise-group page (p.79 vs p.27–30) against the syllabus PDF before §2.10's Trinity rows are built.

## Amendment 2026-12-14 (owner decision)

- **Cross-accents and cross-rhythms open at L7, not L4** (§2.3, §2.10). The L4 opening was an inference [I] with no verified source; the earlier audit (AUDIT-KEY-SESSION-FLOW #4: no cross-rhythm below T7) stands until a verified source says otherwise. One constant in the build: `expr.ts CROSS_ACCENT_FROM`.
