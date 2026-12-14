# SPEC — The variation layer: one set of practice variants over any material (v1, 2026-12-11)

Doc status: draft — v1, one variation layer (axes, validity per material, what each variant feeds, coldness, supply, copy) that unifies the feel layer (SPEC-SPIRAL-PRACTICE §16), the Touch lenses (SPEC-SKILL-MAP §5.2), the hand-split axis and the lick variation; spec-check round 1 applied; spec only, no product code (2026-12-11)

**Why (owner, 2026-12-11).** The same span, drill or lick can be played louder or softer, with a crescendo, displaced
against the beat, staccato or legato, swung, with another hand split. Each is a real practice variant. Today these live
in four places that do not know about each other: the feel layer (SPEC-SPIRAL-PRACTICE §16, F1–F15, partly built), the
Touch lens chips (`withLens`, `passLog.lens`), the hand-split idea (memory `hand-split-axis`), and the lick variation on
B rungs (memory `variation-layer-licks-dynamics`). This spec makes them **one layer** with one rule for validity, credit
and coldness, so no variant is counted twice and none is lost.

**One owner per concept.** This spec owns the **variant** concept: the axis catalogue, validity, what a variant credits,
and its coldness and supply. It does not own:
- *when* a visit gets which feel: SPEC-SPIRAL-PRACTICE §16.3–§16.4 (scheduling and per-feel-group ladders), amended to read
  its axis list from here (§9);
- how a Time or Touch cell is ranked: SPEC-SKILL-MAP §5.1–§5.2 and SPEC-AREA-MEASURE §3.6–§3.7 (the L2 cells);
- everyday form from variant takes: SPEC-AMBIENT-EVIDENCE §5 (a variant take that writes a cell is L2 and never form, O3);
- minimum supply per tier: SPEC-CONTENT-GAPS v2 §6.1 (this spec gives the counting rule for variants, §6).

**Reads with:** SPEC-AMBIENT-EVIDENCE v2 (AE), SPEC-CONTENT-GAPS v2 (CG), SPEC-SKILLS-FIX v2 (SF; rounds),
SPEC-SPIRAL-PRACTICE §16, SPEC-SKILL-MAP v7 §5 (SM), SPEC-AREA-MEASURE v1.3 (AM), SPEC-DIAGNOSTIC-FEEDBACK.

---

## 0. Summary

1. A **variant** = base material (a drill item, a lick, a piece span) + **one** axis value. One axis at a time in v1.
2. **Axes:** dynamics level, dynamics shape, accents, articulation, displacement, swing, hand split, lick insert (§2).
3. A variant is **practice, never a performance**: never on a Repertoire run, a piece's counted run, a first read, a
   level test, an acquisition take, a coordination stage, or a base item's cold check (§3).
4. A variant credits **only the area of the demand it adds** (dynamics, accents, articulation → Touch; displacement,
   swing → Time; drums dynamics → Rudiments). It never credits the base item's own area, never a Technique pass (§4).
5. **Identity:** material = notes + rhythm + written marks. The variant's axis value is not identity for the base (the
   Q12 pass-union rule: a dynamics variant of C major scale is still C major scale for Technique). For the credited area
   the variant has its own id `var:<axis>:<value>:<baseFamily>:<baseLevel>` (§5).
6. **Coldness:** a variant is cold only for its credited area, and only if that variant id had no take in the last 2 h
   (`COLD_GAP_MS`). Playing it makes the base material warm for the base's area in that session, as any take does (§5).
7. **Supply:** a variant unit = (axis value, base family, tier). It counts only toward its credited area's supply, at
   most one third of that area's minimum per tier (§6).
8. **Copy:** one brief line naming the variant; on a miss, one diagnostic line with measured vs target (§7).

---

## 1. What exists today (code and specs)

| Piece | Where | State |
|---|---|---|
| Feel layer F1–F15 (swing, accents, articulation, dynamics, groove, rate-changing feels) | SPEC-SPIRAL-PRACTICE §16; keyCoach | specified; partly built; the owner never received a dynamics take in a week (memory, 2026-12-06) |
| Touch lenses | keyIndex `withLens` chips; `passLog[].lens` (types.ts:1243); credit.ts `entryCounts` keeps lens entries out of rank passes | built as manual chips; lens cells (SM §5.2) not built |
| Thinned click | `passLog[].click`; SM §5.1 time cells | the click is built; time cells not built |
| Displacement | `gm-displace` (guitar Time), `b-time` level 12 (bass), basics.ts "Move the rhythm" (Ear) | as own exercises only, never as a variant |
| Hand split | memory `hand-split-axis` (2026-12-08) | not built |
| Lick insert on B rungs | memory `variation-layer-licks-dynamics` | not built |

---

## 2. The axes

| Axis | Values (v1) | Credited area | Measured by | Inputs |
|---|---|---|---|---|
| **Dynamics level** | p, mf, f (whole take at one level) | Touch (piano); Rudiments (drums, owner Q3) | `bandHit` on the device `velMap` (analyze.ts:848) | MIDI keys; MIDI kit |
| **Dynamics shape** | crescendo, diminuendo, hairpin < >, subito p / f at a bar line | Touch; Rudiments | crescendo slope / r² (analyze.ts:853–879); subito (touch.ts:863) | MIDI |
| **Accents** | every 2nd / 3rd / 4th note; on the beat; on the off-beat | Touch; Rudiments | `accentGap` (analyze.ts:880; drumAnalyze.ts:242) | MIDI |
| **Articulation** | staccato, legato, two-note slurs | Touch | `kot` / `kdr` (analyze.ts:889–918) | MIDI (mic: practice only, §3) |
| **Displacement** | the same notes started one 8th later; one beat later; one 16th later | Time (piano, guitar); Time & groove (bass); Grooves (drums) | onset timing against the shifted grid (`timingLimits`, AE §5.2) | MIDI and mic |
| **Swing** | swung 8ths at the line target (SPIRAL §16.9 `swingBand`) | Time; Time & groove | the swing factor (touch.ts:590 / 1135; bassAnalyze.ts:1174) | MIDI and mic |
| **Hand split** | 1+3, 2+2, 3+1 for a 4-note voicing | **none** (practice only) | not measurable: every split sounds the same notes, and MIDI carries no hand identity | — |
| **Lick insert** | an approach lick on the first degree of a shape (licks 1–3) | **none** (Improvisation coverage, as today) | the base grader plus the lick's notes | MIDI and mic |

Rate-changing feels (12/8 triplets, double time, odd meters: SPIRAL §16.4) are **not variants**: they change the notes'
rhythm, so they are their own item ids (`<item>~feel`) with their own acquisition, as SPIRAL already says.

**Why hand split credits nothing.** The owner's aim (hand and finger independence) is right, but the evidence is not
there: a 2+2 and a 1+3 split of a drop 2 voicing play identical MIDI notes, and the analyser splits hands by pitch. A
credit would be a guess. It stays a rotated practice variant with a one-line brief, as the memory file asks.

---

## 3. Validity: which axis on which material

| Material | Dynamics level / shape | Accents | Articulation | Displacement | Swing | Hand split | Lick insert |
|---|---|---|---|---|---|---|---|
| Single-line drills (scales, arpeggios, five-finger, sequences) | ✓ | ✓ | ✓ | ✓ (8th, beat; 16th from T4) | ✓ ♩ 90–260 | — | ✓ B rungs after the plain shape passed |
| Chord and voicing drills (Harmony, Comping) | ✓ | ✓ (top voice) | ✓ | ✓ comping rhythms only, never the chord changes | ✓ comping rhythms | ✓ ≥ 4 notes, T3+, each hand's reach ≤ its span limit | — |
| Licks | ✓ | ✓ | ✓ | ✓ beat only | ✓ | — | — |
| Drum grooves, rudiments, fills | ✓ (Rudiments credit) | ✓ (Rudiments) | — | ✓ (Grooves credit) | ✓ (Grooves) | — | — |
| Bass lines and riffs | — (no Touch area) | — | — (practice only) | ✓ | ✓ | — | — |
| Piece spans (a span practised in the piece coach's span loop) | ✓ only where the score has **no** mark of that kind on the span | as dynamics | as dynamics | **never** | **never** | — | — |
| Time-family items (`k-rhythm`, `g-meter`, `b-time`, `d-*` time items) | ✓ | ✓ | ✓ | **never** (their rhythm is the content) | never | — | — |
| Reading excerpts, by-ear phrases, items claimed by a round of the **base's** area, level-test items, Repertoire runs | **never** | never | never | never | never | never | never |

**Rules behind the table:**
1. **Never alter a performance.** A Repertoire run, a piece's counted full or section run, a first read, a transfer-record
   run and a performance round play the score as written. A variant on a piece span lives only in the span loop, writes
   no transfer record and no piece run (it is a practice take of those bars).
2. **Displacement only where it is musically sound:** material whose notes run on a regular subdivision (single-line
   runs, ostinati, grooves, comping rhythms, licks) and in 4/4 or 2/4. Never on written rhythm that *is* the content
   (pieces, heads, reading, by ear, Time items), never across a meter change, never in 3/4 in v1.
3. **A score mark wins.** On a piece span, a dynamics or articulation variant is offered only where the span has no
   written mark of that kind; a marked span is already Touch material as written (CG §7.1 Touch).
4. **Never in:** acquisition (the item's first `ACQ_SKIP` = 3 takes), coordination stages, `!` sessions, cold checks,
   rounds of the base's own area, the level test (SPIRAL §16.1, memory `variation-layer-licks-dynamics`).
5. **Input:** a Touch or Rudiments variant credits only on MIDI. On the microphone it is offered as practice with the
   line "Not measured with the microphone" and credits nothing (AE §9: L3).
6. **Tempo:** a rate-keeping variant (every axis above) shares the base's feel-group ladder (SPIRAL §16.4). Its first
   take is at min(0.85 × the group's session tempo, the re-entry tempo).

---

## 4. What a variant feeds (and what it never feeds)

| Variant take | Feeds | Never feeds |
|---|---|---|
| Dynamics, accents, articulation (piano, MIDI) | a **Touch lens cell** (SM §5.2, L2) at the variant's Touch tier (§5.2 below) | the base item's pass, its tempo ladder, Technique, transfer records, Touch form (AE O3: an L2 write is never form) |
| Dynamics, accents (drums, MIDI kit) | a **Rudiments** cell at the variant tier (owner Q3, AE §6.5) | the groove's pass, Grooves |
| Displacement, swing | a **Time** cell (SM §5.1 time cells; bass Time & groove; drums Grooves) | the base pass, Technique |
| Hand split, lick insert | nothing measured beyond the base take's own verdict, which goes nowhere (the take is not straight, SPIRAL §16.5) | — |
| Any variant on the microphone where the axis is MIDI-only | nothing | — |

**Straight takes stay the only pass takes of the base item** (SPIRAL §16.5, frozen pass rule). A variant take counts
toward the base's displayed best for the feel group only, never toward its pass.

**Cells.** The variant layer is the main writer of SM's lens and time cells. Those cells are specified in SM §5.1–§5.2
and are not built (AE §12). This spec gives them their input. Building the cells is chunk V3 (§8). Until V3, variant
takes are practice only and their measurements reach AE form only when they write no L2 entry.

**A variant can be a round item** of its credited area (cold-takes round) once its cell is passed at ≥ t:
exerciseId = the variant id, key = the base key, tier = the variant tier. It joins `composeColdRound`'s candidates like
any passed exercise (SF §1.3 step 3). Never more than **one** variant item per round (§6 cap, and so a Touch round is
never three dynamics shapes on one scale).

---

## 5. Identity, tier and coldness

### 5.1 Identity
- **For the base's area:** the base item id, unchanged. Notes + rhythm + written marks are identity; the variant's
  dynamics, accents, articulation, swing and hand split are not (the pass-union rule, Q12). Displacement changes onsets
  against the beat but not the notes, so it is not identity for the base either.
- **For the credited area:** `var:<axis>:<value>:<baseFamily>:<baseLevel>`. Keys of one base level share one variant id
  (the keys rule reads the take's key as for drills). Different levels of one family are different variant ids.

### 5.2 Variant tier (the credited area's tier)
```
variantTier(axis, value, base) = min(8, axisTier(axis, value) + densityBonus(base))
densityBonus = 0 if rateTier(base.targetNps, inst) < axisTier + 2;  1 if < axisTier + 4;  else 2   [J]
```
`base.targetNps` is the base **level's** target notes a second (`itemTargetBpm` × notes per beat), never the played
tempo, so a variant id has one fixed tier (`rateTier`, passageFigures.ts:420). Shape-only bases (chords) use their
level's content tier in place of `rateTier`.
`axisTier` [J], anchored on the existing families' tiers and AM §3.7's Touch table:

| Axis value | axisTier | Anchor |
|---|---|---|
| p / f level, accents every 2nd note | 0 | Trinity Initial f / p (CG §1.1 Touch T0) |
| crescendo / diminuendo, accents every 3rd–4th, staccato / legato | 1 | Trinity G1 |
| hairpin < >, two-note slurs, displacement by a beat | 2 | `control` T2 levels; `gm-displace` tier |
| subito at a bar line, off-beat accents, swing | 3 | `control` T3; sparse-click T3 (swing on 2 and 4) |
| displacement by an 8th | 3 | bass `b-time` level 12 tier |
| displacement by a 16th | 5 | `k-rhythm` 16th pushes |

The density bonus says: a hairpin on a fast run is harder than on a five-finger figure. It is capped at +2 so slow easy
material can never claim a high tier, and fast material cannot lift a trivial demand far (AE §5.2 uses the same idea:
the density floor `tol ≥ lo(b)`). Calibrated in V3 on the calibration accounts (§8).

### 5.3 Coldness
- A variant take is **cold for its credited area** when that variant id had no take in the last `COLD_GAP_MS` (2 h, from
  the merged take times, sessions-not-days).
- It is **never cold for the base's area**: it is a take of the base material, so the base item is no longer cold this
  session (SF §1.3 step 3 drops it from a cold-takes round). This is the honest cost of the layer, and it is why the
  scheduler (SPIRAL §16.3) never puts a variant on an item the round planner has claimed (`claimed`).
- A round of the credited area may serve the variant only if it is cold by this rule.

---

## 6. Supply (counted toward SPEC-CONTENT-GAPS v2 §1 minimums)

**The unit:** one (axis value, base family, variant tier). Twelve scales with a crescendo are **one** unit, not twelve.
Different keys add nothing (the credited areas are no-key areas).

**The cap:** variants count at most **⌊min/3⌋** of an area's minimum per tier: 4 of the 12 levels a no-key area needs.
Above that, the area must have its own exercises, pieces or spans. Reason: a Touch tier made of dynamics on scales alone
would be scales again; the area's own repertoire of demands (pedal, voicing, balance) has to exist.

**What it adds (capacity at the cap, computed from the axis table and the base families' tiers; CG v2 §6.4 counts only what is used toward the minimum):**

| Area | T0 | T1 | T2 | T3 | T4 | T5 | T6 | T7 | T8 |
|---|---|---|---|---|---|---|---|---|---|
| piano Touch (cap 4) | 2 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 |
| piano Time (displacement, swing; cap 4) | 0 | 0 | 1 | 3 | 4 | 4 | 4 | 4 | 4 |
| guitar Time (cap 4) | 0 | 0 | 1 | 3 | 4 | 4 | 4 | 4 | 4 |
| bass Time & groove (cap 4) | 0 | 0 | 1 | 3 | 4 | 4 | 4 | 4 | 4 |
| drums Rudiments (dynamics, accents; cap 4) | 2 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 |
| drums Grooves (displacement, swing; cap 4) | 0 | 0 | 1 | 3 | 4 | 4 | 4 | 4 | 4 |

T0 Touch has only 2 values at axisTier 0 (p / f, every-2nd accent); T0–T1 have no valid displacement. Above T3 every
cell meets the cap, because each axis value meets enough base families. The cap, not the catalogue, is the limit.

**Not counted:** hand split and lick insert (they credit nothing); variants on the microphone for Touch.

---

## 7. What the learner reads (brief + one-line diagnosis)

Every variant opens with the brief line (`brief-before-task`), and every non-pass names measured vs target with the
graphic on the notes (memory `never-bare-not-yet`: one shared diagnosis function, SPEC-DIAGNOSTIC-FEEDBACK).

| Axis | Brief (en / he) | Diagnosis on a miss (en / he) | Graphic |
|---|---|---|---|
| Dynamics level | "Same scale · softly (p)" / "אותו סולם · בשקט (p)" | "Too loud: average 78, aim under 55. Strike softer." / "חזק מדי: ממוצע 78, היעד מתחת ל־55. נגן רך יותר." | velocity bar per note, target band shaded |
| Dynamics shape | "Same scale · getting louder to the top" / "אותו סולם · מתחזק עד למעלה" | "Louder by 4, aim 15 or more. Start softer." / "התחזק ב־4, היעד 15 לפחות. התחל חלש יותר." | velocity line with the target slope |
| Accents | "Same scale · accent every 3rd note" / "אותו סולם · הדגשה כל צליל שלישי" | "Accents 5 louder, aim 12. Lift the others less." / "ההדגשות חזקות ב־5, היעד 12. נגן את השאר רך יותר." | accented heads marked, gap shown |
| Articulation | "Same arpeggio · staccato" / "אותו ארפג'ו · סטקטו" | "Notes held 80 % of their length, aim under 60 %. Release sooner." / "הצלילים נמשכו 80% מאורכם, היעד מתחת ל־60%. שחרר מוקדם יותר." | note-length bars |
| Displacement | "Same notes · start one 8th later" / "אותם צלילים · התחל שמינית אחר כך" | "You started on the beat; this one starts on the 'and'." / "התחלת על הפעמה; כאן מתחילים על ה'וְ'." | the grid with the shifted onsets |
| Swing | "Same line · swing the 8ths" / "אותו קו · שמיניות בסווינג" | "8ths almost even (0.52), aim 0.60. Lean on the first of each pair." / "השמיניות כמעט שוות (0.52), היעד 0.60. האריכו את הראשונה בכל זוג." | swing ratio meter |
| Hand split | "Same voicing · left hand 1 note, right hand 3" / "אותו קול · יד שמאל צליל אחד, ימין שלושה" | (no verdict: practice only) | — |
| Lick insert | "Same arpeggio · lick 2 on the first note" / "אותו ארפג'ו · ליק 2 על הצליל הראשון" | the base grader's line | — |

The displacement line is diagnostic-feedback's variant matcher: a take confidently matched to the *unshifted* version
says so. It is recorded as a take of the base (owner Q1 of the diagnostic spec), and the variant's take is void.

All strings go through the locale catalogues (`i18n-status`); textFit at 320 px with the longest brief.

---

## 8. Build chunks

| Chunk | Content | Acceptance | Est. |
|---|---|---|---|
| **V1 axis catalogue (pure)** | `src/engine/variation/axes.ts`: the §2 table, `valid(axis, value, material)` (§3), `variantId`, `variantTier` (§5.2) | `var-validity` (table-driven: every ✗ cell of §3 refused, including pieces × displacement, Repertoire × all); `var-never-performance` (no variant reachable from a Repertoire run, a first read, a round of the base area, a level test) | 3 |
| **V2 scheduler on the catalogue** | SPIRAL §16 reads its feel list from `axes.ts`; the coach picks variants by itself (least-used first, the memory rule); dynamics and lick takes appear unprompted | `var-sweep` (principle sweep: ≥ 1 dynamics take and ≥ 1 lick take per 30-minute key session, every module that runs the layer); `var-not-claimed` (never on a `claimed` round item) | 4 |
| **V3 cells from variants** | the SM §5.1–§5.2 lens and time cells, written from variant takes (the cell data AE §12 asks for: `sd`, `cv`, `tol`, `driftOk` on the entry); `axisTier` / density bonus calibrated on the calibration accounts | `var-credit-own-area` (a dynamics variant writes a Touch cell and no Technique pass; displacement a Time cell); `var-cold` (a variant played 1 h ago is not cold for Touch; the base item is not cold for Technique after any variant take); `var-mic` (Touch variant on mic credits nothing) | 6 |
| **V4 variant round items + supply** | variant candidates in `composeColdRound` (≤ 1 per round); `supplyOf(course, area, t)` counts variant units with the ⌊min/3⌋ cap (CG v2 §6.2–§6.3) | `var-round-one` (never 2 variant items in a round); CG's `cg-supply-units` | 3 |
| **V5 copy** | §7 briefs and diagnosis lines through the one diagnosis function | `never-bare-not-yet` sweep covers every variant axis; he + en screenshots at 390 and 320 px | 2 |

≈ 18 agent-hours. Order: V1 → V2 → V3 → V4 → V5. V2 does not wait for V3 (variants are useful practice before they
credit).

---

## 9. Amendments to other specs

| Spec | Section | Change |
|---|---|---|
| SPEC-SPIRAL-PRACTICE | §16.2 | the feel list comes from SPEC-VARIATIONS §2 (rate-keeping feels) plus SPIRAL's own rate-changing feels; §16.3–§16.4 unchanged |
| SPEC-SKILL-MAP v7 | §5.1, §5.2 | time and lens cells are written from variant takes (this spec §4); unit and cap from §6 |
| SPEC-AMBIENT-EVIDENCE v2 | §5.1 O3, §12 | a variant take that writes a cell is L2 and never form; cross-reference |
| SPEC-CONTENT-GAPS v2 | §6.2 | variant supply counts by §6 (unit, cap); V4 is a dependency of CG chunks A2, A3, C1, C6, D1 |
| SPEC-SKILLS-FIX v2 | §1.3 step 3 | `composeColdRound` takes ≤ 1 variant candidate (V4) |

---

## 10. Spec-check (round 1)

| # | Item | Answer |
|---|---|---|
| 1 | Evidence unit | a variant take judged on its axis (§2); credits a cell, L2 |
| 2 | Pass rule | unchanged: straight takes only for the base; cells by SM's own rule |
| 3 | Memory vs skill | dynamics and timing are not memorisable; one variant item per round; coldness per variant id |
| 4 | One engine | variants enter rank only through SM cells and `composeColdRound`; no new path |
| 5 | Double counting | the base's area never credited; one credited area per axis (§2) |
| 6 | Courses | piano, guitar, bass, drums; voice: none in v1 (voice Expression has its own levels; revisit with the voice round) |
| 7 | Inputs | Touch and Rudiments credits MIDI only; Time variants on both |
| 8 | Beginner | T0: p / f and every-2nd accents only; never during acquisition |
| 9 | Display | brief + diagnosis lines (§7) |
| 10 | Gaming | slow easy base capped by the density bonus; supply cap ⌊min/3⌋ |

**Adversarial learners (paper; the sims are V3 / V4 acceptance):**
- *Dynamics farmer* (plays only crescendo scales): Touch supply at a tier is capped at 4 of 12 from variants, and a
  round holds at most 1 variant item, so ≥ 2 Touch round items are Touch's own exercises or spans.
- *Displacement on pieces*: refused by `valid()` (§3 rule 2).
- *Base-warming*: a variant on a round item is impossible (`claimed`), and a variant take makes the base warm, never
  cold (§5.3).

**Red team (fresh-context review, round 1, 2026-12-11; with CG v2 and AE v2). Findings on this spec, all applied:**
- major: the variant tier depended on an unnamed `tierOfNps` at an unstated tempo → fixed per id from the base level's
  target nps through `rateTier` (§5.2);
- minor: the §3 table said variants are never round items, §4 said they can be → the row now reads "rounds of the
  base's area";
- minor: wrong cross-references to CG sections and a test name → corrected.

Earlier self-review findings (draft), also applied:
1. Hand split credited Technique without a measurement → credits nothing (§2).
2. Variant tier could exceed the base by any amount → density bonus capped at +2 (§5.2).
3. Variants on piece spans could rewrite a performance → span loop only, never a run, never a transfer record (§3 rule 1).
4. Two variant items could make a round → ≤ 1 (§4, V4).
5. The scheduler could put a variant on a round item → `claimed` exclusion (§5.3, V2).
6. Supply unit per key inflated no-key areas twelvefold → unit is per base family, keys add nothing (§6).
