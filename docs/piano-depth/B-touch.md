# SPEC-PIANO-DEPTH · Group B — Touch: dynamics, articulation, balance (v0, 2026-12-14)

Doc status: approved draft — v0, the owner approved all defaults of §B8 on 2026-12-14; group B of SPEC-PIANO-DEPTH: the three Touch sub-areas on the 10-point template; in-level ladders for every level (closes the audit's gaps: the unordered L2 values, balance at 6 of 8 levels, `artic-shape` after L5); the sourced hairpin span table; the full pairwise compatibility tables (Touch × Touch, Touch × every other piano axis and sub-area) with load notes; pass rules untouched (new numbers are logged only); docs only, 3 owner questions open (2026-12-14)

Docs only. This file changes no app code, and it edits no other spec: the amendments it wants are listed in §B9.

**Pedal** is the fourth Touch sub-area. It is specified in `SPEC-PEDAL.md` v1 and is **not** repeated here. This file refers to it in the compatibility tables only (§B5), using SPEC-PEDAL §6.3 as written.

**Legend** (as SPEC-PEDAL):
- [V-LBC] a syllabus cell read on the web on 2026-12-14 and tabled in LBC §1, with its page (ABRSM *Piano Practical Grades 2025 & 2026*; Trinity *Piano syllabus from 2023*, online edition Feb 2026; RCM *Piano Syllabus 2022*). Code: `A3-S` = ABRSM Grade 3 sight-reading, `T4-T` = Trinity Grade 4 technical work, `R0-T` = RCM Prep technical tests.
- [V-web] read on the web on 2026-12-14 in a named doc (VAR, RHS = RESEARCH-HAIRPIN-SPAN, RCA = RESEARCH-CONCURRENT-AXES), "secondary" as there.
- [V-repo] code or repo data, with file:line; **[V-scan]** counted this session by a throwaway script over `src/content/library/*.musicxml` (marks per piece; the piece levels come from library metadata, which is partly "from memory, unverified", RHS §4 doubt 5).
- [A] owner decision. [I] app judgement, no published source. [U] unverified: never a basis, never offered.
- **guess** marks a number with a calibration plan (LBC §6A.1, C1–C2; shadow review 2027-01-08).

**Reads with:** SPEC-PIANO-DEPTH (the template), SPEC-VARIATIONS v2 (VAR), SPEC-VARIATION-LOAD v1 (VL), SPEC-VARIATION-STEPS v1 (VS), SPEC-LEVELS-BY-COMBINATION v1 + §13a (LBC), SPEC-PEDAL v1, SPEC-AREA-MEASURE v1.3 (AM), CALIBRATION-PIANO-GRADES (CAL), AUDIT-AXIS-DEPTH-2026-12-14 (AUD), memory `orthogonal-expression-axes`.

---

## תקציר בעברית

- שלושה תתי־תחומים של Touch: דינמיקה (עוצמה, צורת עוצמה, הטעמות), ארטיקולציה (אורך צליל ושינוי הדרגתי שלו), ואיזון (יד מול יד, מנגינה מול ליווי, הצליל העליון).
- לכל רמה יש עכשיו סולם צעדים מסודר בתוך הרמה. ערכים חדשים נכנסים לפי הסדר, אחד בכל פעם.
- איזון מקבל תוכן בכל רמה: תבנית חמש אצבעות מעל בס מוחזק, ואחר כך קטעים מיצירות בנחלת הכלל (מנואטים, בורגמילר, כוראלים של באך, מנדלסון, שופן, שוברט). אין מנגינות שהלחנו.
- שינוי הדרגתי בארטיקולציה ממשיך אחרי רמה 5: בשתי ידיים, הלוך וחזור, ובכיוונים הפוכים בין הידיים.
- טבלת התאמה מלאה: כל ציר של Touch מול כל ציר ותת־תחום אחר בפסנתר.
- כללי המעבר לא משתנים. ספים חדשים רק נרשמים.
- 3 שאלות לבעלים, עם ברירת מחדל.

---

## 0. Summary

1. **Scope.** Touch · `dynamics` (axes `loud`, `loud-shape`, `accent`), Touch · `articulation` (`artic`, `artic-shape`), Touch · `balance` (`balance`). Pedal → SPEC-PEDAL.
2. **Level tables (template point 2)** keep LBC §4.1–§4.3 rows and make each one concrete: scope, k, fast and slow, every row sourced or [I].
3. **In-level ladders (point 3), the audit's main gap.** One rule for all three sub-areas (§B0.2): a sub-area's values at a level are split into **tracks** (one per axis); inside a track the values are **ordered**, and only the **first unmastered** value of a track may be the take's one new value (VL §4.3). Tracks interleave by the existing score (VAR §4). This orders the seven L2 accent values, the four L2 shapes and every other level.
4. **Balance gets a ladder at every level** (L1–L8 and beyond): hands apart in weight → over a held bass → over a moving bass → top of a chord → soprano over alto in one hand (Bach chorales) → melody and accompaniment in one hand (Mendelssohn, Liszt) → shaped melody over a soft inner pulse (Chopin Op. 28/15) → a different level per hand inside a shape, and three layers beyond L8. Material: the app's existing scale figures over held or broken basses (no invented tunes), then public-domain library sections.
5. **`artic-shape` after L5:** hands together (L6), the two-way length swell (L7), contrary shapes between the hands (L8), double notes beyond L8.
6. **The hairpin span table** (RHS §1, sourced) is the material rule for every `loud-shape` value at every level (§B1.1a). It is a validity rule of the selector, not a pass rule.
7. **Compatibility (§B5):** Touch × Touch (6 × 6), then each Touch axis against Pedal, every Time axis, Technique, Harmony, Comping, Solo, Improvisation, Reading, Pieces and By ear. Each cell is ✓, ✗ (why) or △ from level N, with the load note.
8. **Nothing frozen moves.** Item pass, RECORD_MIN / RECORD_SHARE, the per-axis met rules of LBC §6A.1, `need` constants in touch.ts. Three code-vs-doc mismatches are stated (§B0.3) with the code as the rule.
9. **Content gaps closed by this spec (point 8):** `dynamics@8`, `articulation@2`, `articulation@3`, `balance@1, 2, 5, 6, 7, 8`, plus the `artic-shape` L6–L8 rows. About 9 new content steps and 4 library-section sets (§B1.8, §B2.8, §B3.8).

### B0.1 The code today (redesign-v2 at aff0c3693, read this session)

| What | Where | Note |
|---|---|---|
| Steps per sub-area | `STEP_SUB` subAreas.ts:118 | `control` → dynamics 3, 4, 5, 13, 14, 15, 16, 19, 20, 21; articulation 1, 2, 9, 17, 18; balance 6, 7, 8; pedal 10. `k-indep` → balance 7, 12 (subAreas.ts:133); `advanced` 12, 13 → articulation |
| Content tiers | contentTier.ts:130–141, 202 | `control` Appendix B `1:r0 2:r1 3-5:r2 6:r3 7:r4 8:R3 9:r6 10:r2 13-14:r3 15:r4 16:r5`; overrides control-17 → 0, -18 → 4, -19 → 0, -20 → 1, -21 → 7, -1 → 5, -4 → 5, -13 → 6; advanced-12 → 7, -13 → 8 |
| Steps (titles) | generate.ts:7349–7440 | 1 legato vs staccato; 2 portato; 3 one dynamic level (mf, p, f, pp, ff); 4 cresc up / dim down; 5 accents every 3rd / 4th; 6 voicing: top note louder; 7 melody over Alberti; 8 one hand louder; 9 legato, staccato, portato HT; 13 dim up / cresc down; 14 contrary: louder out; 15 chromatic with dynamics (cresc, terraced); 16 soft at speed (p, pp in 16ths); 17 staccato / legato five-finger; 18 staccato harmonic minor each hand; 19 five-finger f then p; 20 one octave mf / p, cresc / dim; 21 four octaves HT cresc / dim |
| `k-indep` | indepDrills.ts:230–292 | level 6 / 11 legato one hand, staccato the other (`ind-touch`, credited to `hands`); 7 / 12 one hand loud, the other soft (`ind-dyn`, credited to `balance`) |
| Measures | touch.ts | `levelOf` :379 (E4 band share); `shapeOf` :224 (slope, R², range ≥ ½ span, `need = 0.5 × span` :175); written hairpins `hair` :340–376 (last quarter vs first quarter ≥ max(6, 0.08 × span), runs ≥ 4 notes); `zonesOf` :283; `accentsOf` :735 (need max(8, 0.1 × span)); `subitoOf` :872 (need max(10, 0.15 × span)); `articulationOf` :531 (stac r ≤ 0.6 on ≥ 80 %, slur overlap ≥ −10 ms); `chordsOf` :672 (voicing: top above the others' mean by max(8, 0.1 × span)); `melodyOf` :1002 (per bar, melody median − accompaniment median ≥ max(6, 0.08 × span), on ≥ 75 % of the bars, ≥ 2 bars) |
| Empty cells | subAreaLevels.ts KNOWN_EMPTY | `dynamics@8`; `balance@1, 2, 5, 6, 7, 8`; `articulation@2, 3` |

### B0.2 The in-level ladder rule (one rule for all of Touch; template point 3)

SPEC-PEDAL §5.1's three layers hold for every Touch sub-area: (1) content steps in a fixed order, (2) per item untimed → the tempo ladder → target, (3) from L4 the combination R3 reads. Touch adds a fourth layer, because most Touch demands are **variation values**, not content steps:

- **Tracks.** Each axis of the sub-area is one track: dynamics has three (`loud`, `loud-shape`, `accent`), articulation two (`artic`, `artic-shape`), balance one. Content steps (the `control`, `k-indep`, `advanced` steps and the new ones below) sit in the track of the axis they train.
- **Order inside a track.** The values and steps that open at a level are listed in a fixed order (the ladders below, §B1.3, §B2.3, §B3.3). The order follows the step dimensions of each sub-area (value contrast, scope, hands, gradient, pattern, tempo) [I].
- **The gate.** A value may be the take's **one new value** (VL §4.3) only when every value before it in its track, at this level and below, has **≥ 1 clean take at its start tempo** [I]. This mirrors SPEC-PEDAL §5.4 and the content order of `control` and `k-rhythm`. A mastered value is never gated again.
- **Interleaving.** Which track gets the new value is still decided by the existing score (`axisScore`: use ÷ most used + success, VAR §4 item 3), so the session keeps its variety (memory `lead-rotation-rule`) while each track climbs in order.
- **A strong learner** (memory `heart-of-the-app`): a value clean on its first timed take at target is done after its second session (VL §5.4's exit); a level test or placement still skips whole levels (VS §2.7). The gate needs one clean take, not a climb.
- **Recalibration.** The orders below are priors. The shadow log (LBC §6A.1, C2) records each value's first-take success per learner. At the 2027-01-08 review, a value whose first-take success is lower than the next value's by ≥ 0.15 on the calibration accounts is proposed for a swap. The swap is an owner decision (Q3); the log changes nothing by itself.

### B0.3 Three mismatches found (the code is the rule; the doc number is logged only)

| # | Doc says | Code does | This spec |
|---|---|---|---|
| M1 | AM §3.7: accents ≥ 15 percentile points over neighbours (L2–3); top voice ≥ 8 (L4–5) / ≥ 12 (L6–8) percentile points | `accentsOf` need max(8, 0.1 × span); `chordsOf` max(8, 0.1 × span); `melodyOf` max(6, 0.08 × span), velocity units on the calibrated span | code kept; AM's numbers logged beside each take (`ax.m`) for the review; AM §3.7 corrected (§B9) |
| M2 | VAR §2.2: a crescendo is met at range ≥ ½ span with R² ≥ 0.6 | the written-hairpin check (`hair`, touch.ts:367) needs only max(6, 0.08 × span) from first to last quarter, no R² | both kept: `shapeOf` grades an **asked** shape (a variation value or a `control` step); `hair` grades a **written** hairpin in reading and pieces (RHS §2.4: written hairpins are short inflections, median < 1 bar). One function with the two parameter sets is the build (§B9, no number moves) |
| M3 | VAR §2.10: `portato` opens L5 | `control-2` "Portato" sits at Appendix B `r1` (tier 1) | under LBC R2 (grade × tempo), its grade reads L5; the re-tier pass (LBC §8 M3) moves it to L5. Listed so the build does not miss it |

---

## B1. Touch · dynamics (axes `loud`, `loud-shape`, `accent`)

### B1.1 Range

- **First:** L0 (subAreas.ts `first` 0): one set level, `p` or `f`, and `beat-1` accents.
- **Last gated:** L8: `pp` and `ff` in one passage; a shape with a different level per hand (k = 2).
- **Beyond L8** (LBC §13a, SPEC-BEYOND-L8 records): the whole 4-octave up-and-down as one crescendo (57 notes; MTB Grade 7 rule, RHS §2.1 [V-web]); a written "cresc. poco a poco" up to 12 bars on piece passages where the composer wrote it (RHS §1); k = 3 combinations once the load allows (VL §4.4).
- **Input:** MIDI with a velocity calibration only. On the mic every dynamics value is "Not measured with the microphone" (micTouch.ts header; VAR §2.1–2.3) and the sub-area is `not-measured` (AM §2.8).

### B1.1a The hairpin span table (every `loud-shape` value, every level)

Owner addition (memory `orthogonal-expression-axes`): half a bar is too short and 16 bars too long. The table is RHS §1, sourced there; it is restated here as the one material rule for asked shapes. **A span must meet every minimum and stay within every maximum.** [V-web RHS; the seconds bounds are [I] from Susini, McAdams & Smith 2002, RHS §2.5]

| Level band | Minimum (all must hold) | Max: hairpin | Max: words (cresc. / dim.) | Scales | Arpeggios / broken chords |
|---|---|---|---|---|---|
| **L0–1** | 1 bar, ≥ 6 notes, ≥ 2 s | 2 bars, ≤ 8 s | not used | five-finger or 1 octave, one way: cresc. up, dim. down (5–8 notes; five-finger only with ≥ 6 notes, i.e. up-and-down as one swell is refused below L2) | only broken chords over ≥ 2 octaves (≥ 7 notes); a 1-octave arpeggio (4 notes) is refused |
| **L2–4** | 1 bar, ≥ 6 notes, ≥ 2 s | 3 bars, ≤ 10 s | 4 bars, ≤ 12 s | 2 octaves one way (15 notes): p cresc. to f up, dim. down | 2 octaves one way (7 notes), or up and down as one swell |
| **L5–6** | 1 bar, ≥ 6 notes, ≥ 2 s | 4 bars, ≤ 12 s | 6 bars, ≤ 16 s | 2–4 octaves one way (15–29 notes); also one cresc. across the whole up-and-down | 2–4 octaves one way (7–13 notes) |
| **L7–8** | 1 bar, ≥ 6 notes, ≥ 2 s | 4 bars, ≤ 12 s | drills 8 bars, ≤ 24 s; piece passages up to 12 bars, only where the score has it | 4 octaves one way (29 notes), or one cresc. over the whole 4-octave up-and-down (57 notes, beyond L8 as a record) | 4 octaves one way (13 notes) |

**How it is applied** (RHS §1, §3):
- **Too short:** a 1-bar span under 2 s or under 6 notes extends to 2 bars, then 3. Never below 1 bar. A 2/4 bar at ♩132 (≈ 0.9 s) therefore takes 3 bars, and the material must still fit one screen (memory `exercise-fits-one-screen`); if it does not, the value is refused on that base.
- **Too long:** whichever cap comes first, bars or seconds. 16 bars is never asked.
- **Notation:** ≤ 3 bars on one system → a hairpin with both end dynamics (p ⟶ f). 4–6 bars or a system break at 390 px → "cresc." / "dim." with a dashed extender to the target mark. > 6 bars (L7–8 only) → "cresc. poco a poco". Scales and arpeggios: one hairpin per direction. Italian marks stay Italian in Hebrew, each word in its own `<bdi>`.
- **Diminuendo:** the same caps. Its detection is harder (Nakamura 1987, RHS §2.5 [V-web secondary]), so the per-take log records the dim's measured range beside the target for a possible lenient band at the review; no threshold moves now.
- **The minimum of VAR §2.2 (≥ 6 notes and ≥ 2 beats per direction)** is kept and is inside this table. The L0–1 note floor is 6 (VAR), stricter than RHS's 5.
- **Reconciles LBC §4.1 L2** ("over a ≥ 4-bar line"): at L2–4 a hairpin is at most 3 bars, words at most 4 bars. The L2 "whole line" is therefore **3–4 bars**, drawn as words at 4 (amendment §B9).

### B1.2 Level table L0–L8 and beyond

Columns as LBC §4: (a) the axis's own grade (new at the level, cumulative), (b) k_req, (c) the fast target in notes per second on single-line material (F(L), LBC §2.3; ×r(L) on textured material) and the slow floor (none: no source names a slow dynamics demand; a slow + Touch take is allowed as practice, VL §9.5).

| L | (a) new grade | (b) | (c) fast / slow | Sources |
|---|---|---|---|---|
| 0 | one level held, `p` or `f`, five-finger or 1 octave, each hand; accent `beat-1` | 0 | 1.8 / — | A0-S f, p (p.17) [V-LBC]; T0-T mf (p.97) [V-LBC]; R·S "metric accentuation" from Prep A (p.7) [V-LBC] |
| 1 | `mp`, `mf`; cresc / dim over 1–2 bars (≥ 6 notes, span table L0–1); accents `beats-13`, `every-4`, `every-2` | 0 | 2.0 / — | A1-S mf, mp, hairpins, accents (p.17) [V-LBC]; T1-T mf (p.100) [V-LBC]; Faber 2A cresc./dim. as short phrase shaping (RHS §2.2) [V-web] |
| 2 | `pp`; `terraced`; cresc / dim / `hairpin` over a 3–4 bar line, one hand (span table L2–4); accents `group-first`, `turn-top` / `turn-bottom`, `slur-first`, `beats-24`, `beat-4` | 0 | 2.2 / — | A2-S pp (p.17) [V-LBC]; T2-T "f or p" (p.103) [V-LBC]; Faber 3A scale shaping (RHS §2.2) [V-web]; the L2 line shapes and accents [I] (VAR §2.10) |
| 3 | a set level held **hands together**, 2 octaves; short hairpins (1–2 bars) hands together; accent `offbeats` | 0 | 2.67 / — | T3-T f or p HT ♩90 (p.106) [V-LBC]; T3-S mp (p.80) [V-LBC]; A2-S HT with hairpins from A1-S (cumulative) [V-LBC]; offbeats [I] |
| 4 | `arch` per phrase; accent `sfz`; cross-accents `every-3` against 2 / 4, `every-4` against 3 | 1 | 3.33 / — | T4-T a dynamic **and** a touch per scale (p.109) [V-LBC]; T4-S hairpins, accents (p.80) [V-LBC]; arch: KTH phrase arch, Todd 1992 (VAR §2.2) [V-web]; cross-accents and sfz levels [I] |
| 5 | `ff` | 1 | 3.67 / — | A5-S ff (p.17) [V-LBC]; T5-T ♩110 (p.112) [V-LBC] |
| 6 | three levels on request (`f` / `mf` / `p`, adjacent bands apart); accents `332`, `every-5` against 4 | 1 | 4.0 / — | T6-T "f or mf or p" ♩120 (p.115) [V-LBC]; grouping dissonance: Krebs 1999 (VAR §2.3) [V-web abstract]; the level [I] |
| 7 | hairpin p–f–p over a whole scale **hands together**, 4 octaves; a whole-line cresc hands together (words, up to 8 bars, span table L7–8) | 1 | 4.33 / — | T7-T cresc./dim. p–f–p ♩130 (p.118) [V-LBC]; MTB G7 "p cresc. to f ascending, dim. to p descending" (RHS §2.1) [V-web]; [A] whole-line HT cresc at L7 (memory `orthogonal-expression-axes`) |
| 8 | `pp` and `ff` in one passage; a shape with a different level per hand | 2 | 4.67 / — | T8-S ff and pp, different dynamics in each hand (p.81) [V-LBC]; T8-T ♩140 (p.121) [V-LBC] |
| 8+ | the 4-octave up-and-down as one crescendo (57 notes); written long cresc. in piece passages (≤ 12 bars); k = 3 | 2 → 3 | beyond records: axes count, then tempo ÷ plain tempo | RHS §1; LBC §13a [A]; RCA ceiling 3–4 |

### B1.3 The ladder inside each level

**Dimensions** a dynamics step moves (easier → harder) [I]:

| Dim | Easier → harder | Why harder |
|---|---|---|
| V value | far apart (p vs f) → adjacent (mp, mf) → extremes (pp, ff) | a narrower band, or a key that may not speak (pp) and a tone that may harden (ff) |
| S scope | five-finger → 1 octave → 2 octaves → 4 octaves; one hand → hands together | more notes to keep in the band; thumb-unders break the arm weight |
| G gradient | none → one way up (cresc) → one way down (dim) → two way (hairpin, < >) → per phrase (arch) → several zones (terraced 3 levels) | continuous control; dim is harder to hear (RHS §2.5) |
| P accent pattern | on the metre's strong beats → on the figure's own starts → on its turning notes → on weak beats → against the grouping (cross) | the accent agrees less with what the hand and the metre already stress (Krebs 1999 for the cross case; the order is [I]) |
| N density | 8ths → 16ths ("soft at speed", `control-16`) | less time per note to place weight |
| T tempo | untimed → start → F(L) | as every item |
| A axes | alone → + k_req(L) | the combination (R3) |

**The ladder.** Steps marked ✓ exist; ids marked "new" are proposals. Track letters: **L** = `loud`, **S** = `loud-shape`, **C** = `accent`. Inside each track the order is fixed (§B0.2); tracks interleave.

| L | Track | Step (in order) | Material | Id (tier) |
|---|---|---|---|---|
| 0 | L | D0.1 `f`, five-finger, each hand | five-finger figure | `control-19` ✓ (0) |
| 0 | L | D0.2 `p`, five-finger, each hand | same | `control-19` ✓ (0) |
| 0 | L | D0.3 `f`, then `p`, one octave, each hand | 1-octave scale | variation value on `scales` L0 bases |
| 0 | C | D0.4 `beat-1` on a five-finger figure (4/4, then 3/4) | five-finger, scales | variation value |
| 1 | L | D1.1 `mf`, one octave, each hand | 1 octave | `control-20` ✓ (1) |
| 1 | L | D1.2 `mp`, one octave | 1 octave | variation value |
| 1 | S | D1.3 cresc one way up, 1–2 bars (≥ 6 notes, ≥ 2 s) | 1-octave scale up; broken chords over 2 octaves | `control-20` ✓ (1) |
| 1 | S | D1.4 dim one way down, same span | same, down | `control-20` ✓ (1) |
| 1 | C | D1.5 `beats-13` | scales in 8ths | variation value |
| 1 | C | D1.6 `every-4` (16ths; on 8ths it equals `beats-13` and is deduped) | scales in 16ths | variation value |
| 1 | C | D1.7 `every-2` (every other note) | scales, five-finger | variation value |
| 2 | L | D2.1 `pp`, five-finger then 1 octave | as L0 | `control-3` ✓ (2, `even-pp`) |
| 2 | S | D2.2 `terraced`: a bar at f, its repeat at p (two zones) | 2 one-octave runs; chromatic | `control-15` ✓ (4 today; the terraced option reads L2 under LBC R2) |
| 2 | S | D2.3 cresc one way, 2 octaves, one hand (15 notes) | 2-octave scale up | `control-4` ✓ (5 today; R2 reads L2 for the one-hand option, LBC §3 R2 example) |
| 2 | S | D2.4 dim one way, 2 octaves, one hand | down | variation value |
| 2 | S | D2.5 `hairpin` < > over the up-and-down, one hand (≥ 12 notes, the turn at the top) | 2-octave scale; 2-octave arpeggio "one swell" | variation value |
| 2 | S | D2.6 cresc / dim over a 3–4 bar line (words at 4 bars) | five-finger sequences, broken chords | variation value |
| 2 | C | D2.7 `group-first` (first note of each figure group) | figures in 3s and 4s | `control-5` ✓ (2: accent3 on perBeat 3, accent4 on perBeat 4 are `group-first`) |
| 2 | C | D2.8 `turn-top` / `turn-bottom` (≥ 3 figures) | sequences, arpeggios | variation value |
| 2 | C | D2.9 `slur-first` (written or transform slur pairs) | slurred figures | variation value |
| 2 | C | D2.10 `beats-24` (the backbeat) | scales in 8ths, 4/4 | variation value |
| 2 | C | D2.11 `beat-4` (one weak beat a bar) | scales in 8ths, 4/4 | variation value |
| 3 | L | D3.1 `f`, then `p`, held hands together, 2 octaves | 2-octave HT scale | variation value (T3-T) |
| 3 | L | D3.2 `mp` held hands together | same | variation value |
| 3 | S | D3.3 cresc / dim 1–2 bars, hands together | HT scales, contrary motion | `control-14` ✓ (3: contrary, louder out) |
| 3 | S | D3.4 dim up / cresc down (against the contour) | 2-octave scale one hand | `control-13` (6 today; the one-hand option reads L3 under R2) |
| 3 | C | D3.5 `offbeats` (the "and"s) | 8th scales | variation value |
| 4 | S | D4.1 `arch` per phrase (≥ 6 notes a phrase, ≥ ¾ of phrases) | phrase-structured material: PD sections (§B1.6) and sequences in 2-bar units | variation value |
| 4 | C | D4.2 `sfz`, one per phrase on its last downbeat | scales, sequences | variation value |
| 4 | C | D4.3 `every-3` against groups of 2 / 4 (cross) | scales in 8ths and 16ths | variation value |
| 4 | C | D4.4 `every-4` against groups of 3 (cross) | figures in 3s, arpeggios in triplets | variation value |
| 4 | A | D4.5 any D4 value or earlier + 1 mastered axis (T4-T: a dynamic **and** a touch, e.g. `f` + `staccato`; or a Time axis) at F(4) | | combination (R3) |
| 5 | L | D5.1 `ff`, one hand, then hands together | 2 octaves | `control-3` ✓ (`even-ff`, re-tiered to L5 by R2: ff's grade is L5) |
| 5 | L | D5.2 `p` / `pp` in 16ths, hands together ("soft at speed") | 16th scales, chromatic | `control-16` ✓ (5) |
| 5 | A | D5.3 + 1 axis at ×0.92 | | combination |
| 6 | S | D6.1 three levels on request: f / mf / p terraced (3 zones) | 3 one-octave runs; 4-octave scale in 3 zones | `control-15` terraced option, 3 zones (new option) |
| 6 | C | D6.2 `332` against 4 | 8th scales | variation value |
| 6 | C | D6.3 `every-5` against 4 | 16th scales | variation value |
| 6 | A | D6.4 + 1 axis at ×0.83 | | combination |
| 7 | S | D7.1 hairpin p–f–p over 2 octaves hands together | HT scale | variation value |
| 7 | S | D7.2 the same over 4 octaves hands together (29 notes a way) | 4-octave HT scale | `control-21` ✓ (7) |
| 7 | S | D7.3 whole-line cresc hands together, words, 6–8 bars (≤ 24 s) | broken chords, sequences HT | variation value |
| 7 | A | D7.4 + 1 axis at ×0.81 (T7-T: the shape **with** legato or staccato) | | combination |
| 8 | L | D8.1 `ff` up, `pp` down on one 4-octave scale, hands together (terraced extremes) | 4-octave HT scale | **`control-24` new (8)** |
| 8 | S | D8.2 a cresc in one hand while the other holds `p` (a shape with a hand balance) | HT scales; PD sections (§B1.6) | **`control-25` new (8)** + library sections |
| 8 | A | D8.3 D8.1 / D8.2 + 2 axes from 2 slots at ×0.80 | | combination |
| 8+ | S | 4-octave up-and-down as one cresc (57 notes); written long cresc. on piece passages | | beyond records |

**Why this order (the parts with reasons):**
- p after f, pp after p: soft is the harder control at the key (the app already has a "soft at speed" step, `control-16`; ABRSM opens pp a grade after p, A2-S) [V-LBC + I].
- cresc before dim before hairpin: dim is harder to detect (RHS §2.5 [V-web secondary]); a hairpin needs both halves and twice the notes (VAR §2.2).
- `terraced` before the continuous shapes at L2: its zones are held levels, a skill already met at L0–1; only the switch is new [I].
- Accents: metric (beat-1, 1&3) → figure-aligned (group-first, turns, slur starts) → weak beats (2&4, 4) → off-beats (L3) → cross (L4, L6). The more the accent disagrees with the metre or the grouping, the later it comes; the cross case is Krebs's grouping dissonance [V-web abstract]; the rest of the order is [I] and is recalibrated by §B0.2.

### B1.4 Combination

- **Within the sub-area:** `loud` + `loud-shape` are one start level + shape (one axis, VAR §3.2); `accent` combines with both (the shape fit skips accented notes, VAR §2.2).
- **With other axes:** §B5 (the full tables).
- **Load (VL §3):** per-axis prior by the gap g = W(dynamics) − open(value): 0.29 / 0.20 / 0.13 / 0.08; interaction prior c_int 0.16; all **guesses**, learned per learner (VL §6). Expected strong couplings [I], watched in the sims: `loud-shape` × `pedal` (SPEC-PEDAL §6.4), cross-accents × `swing` (two rhythmic layers, VAR §3.3 from L5), `pp` × `staccatissimo` (the key may not speak, VAR §3.3 below T6).
- **Improvisation constraints that use it** (VS §9.7, unchanged): `dyn-p`, `dyn-f` (L2), `dyn-cresc` per phrase (L3), `dyn-accent-off` (L4). They credit Improvisation · lines, not Touch · dynamics (VL §2 table). The velocity plumbing for stage takes is VS's build B4.

### B1.5 Measurement and feedback

**Measures** (MIDI, the learner's calibrated span; no absolute velocity is a target; LBC §6A.1, unchanged):

| Value | Function | Met when (frozen) | Logged only (new) |
|---|---|---|---|
| `p` … `ff` | `levelOf` touch.ts:379 | the E4 band share, no creep | AM §3.7 percentile distances (M1) |
| `cresc`, `dim`, `hairpin` | `shapeOf` :224 | slope sign, R² ≥ 0.6, range ≥ ½ span, start band (VAR §2.2) | the span in bars, notes and seconds against §B1.1a; dim's range for a lenient band |
| `terraced` | `zonesOf` :283 | each zone in its band, a step between zones | the step size between zones |
| `arch` | new `archOf` (VAR §2.2) | both halves per phrase, ≥ ¾ of the phrases | per-phrase peak position vs the highest pitch |
| `accent` patterns | `accentsOf` :735 | median accented − nearest plain ≥ max(8, 0.1 × span) per hand; ≥ 3 accented and ≥ 3 plain | unasked accents (`extra`) per bar; AM's 15 points (M1) |
| `sfz` | `subitoOf` :872 | need max(10, 0.15 × span) | — |
| L8 per-hand shape (D8.2) | `shapeOf` per hand + `levelOf` on the held hand | both | the hands' gap at the shape's end |

**Feedback lines** (one per missed value, worst first, ≤ 2 shown, the rest under "Why?" / "למה?"; measured vs target **and the next step**; memory `never-bare-not-yet`, `practice-feedback-short`). Numbers are velocity units on the learner's own scale; bars in `<bdi>`.

| Value | en | he |
|---|---|---|
| level | "Too loud for p: average 78, aim under 55. Next: let the arm rest, play from the key." | "חזק מדי ל־<bdi>p</bdi>: ממוצע 78, היעד מתחת ל־55. הבא: ידיים רפויות, לנגן מהקליד." |
| creep | "Started at p, crept up to 70 by bar 3. Next: same level to the end." | "התחלתם ב־<bdi>p</bdi> וטיפסתם ל־70 עד תיבה 3. הבא: אותה עוצמה עד הסוף." |
| cresc | "Crescendo rose by 6, aim 15 or more. Next: start softer, so there is room to grow." | "הקרשנדו עלה ב־6, היעד 15 לפחות. הבא: להתחיל חלש יותר, כדי שיהיה לאן לגדול." |
| uneven shape | "Crescendo uneven: louder in bar 2, softer in bar 3. Next: a little louder on every note." | "קרשנדו לא אחיד: חזק יותר בתיבה 2, חלש יותר בתיבה 3. הבא: קצת יותר חזק בכל צליל." |
| dim | "Diminuendo fell by 5, aim 15. Next: keep the last notes soft, not just the end." | "הדימינואנדו ירד ב־5, היעד 15. הבא: לרכך לאורך כל הדרך, לא רק בסוף." |
| hairpin | "Peak at the 4th note, aim the top note. Next: keep growing until the turn." | "השיא בצליל הרביעי, היעד בצליל העליון. הבא: להמשיך לגדול עד נקודת המפנה." |
| terraced | "The echo was only 4 softer, aim 12. Next: drop to p at once on the repeat." | "ההד היה חלש רק ב־4, היעד 12. הבא: לרדת ל־<bdi>p</bdi> מיד בחזרה." |
| accent | "Accents 4 louder than their neighbours, aim 12. Next: drop the arm on the accent only." | "ההטעמות חזקות ב־4 משכנותיהן, היעד 12. הבא: להפיל את היד רק על ההטעמה." |
| extra accents | "6 accents where none was asked (bars 2–3). Next: keep the other notes level." | "6 הטעמות שלא התבקשו (תיבות <bdi>2–3</bdi>). הבא: שאר הצלילים באותה עוצמה." |
| sfz | "sfz only 7 above the phrase, aim 18. Next: one sudden, strong note." | "ה־<bdi>sfz</bdi> חזק רק ב־7 מהמשפט, היעד 18. הבא: צליל אחד פתאומי וחזק." |
| per-hand (L8) | "Left hand rose with the right (to 74), aim it stays under 50. Next: grow in the right hand only." | "יד שמאל עלתה יחד עם ימין (ל־74), היעד מתחת ל־50. הבא: לגדול רק ביד ימין." |
| met (new value) | "Crescendo clean: rose 18 (aim 15). Counts for Touch · Dynamics." | "קרשנדו נקי: עלה ב־18 (יעד 15). נספר עבור <bdi>Touch · Dynamics</bdi>." |
| redirect | "You played a diminuendo; this one grows louder." | "ניגנתם דימינואנדו; כאן מתחזקים." |

- No zero after real practice (memory `no-discouraging-zeros`): "No accents heard yet; aim 12 louder." / "עוד לא נשמעו הטעמות; היעד חזק ב־12."
- Mic: "Not measured with the microphone" / "לא נמדד במיקרופון", once per take, never a miss.

### B1.6 Pieces

**Classical repertoire that trains dynamics, per level** (our library; marks counted this session [V-scan]: w = hairpin wedges, ac = accents, sf = sf / sfz, dyn = dynamic marks; levels from library metadata, partly unverified):

| L | Pieces (marks) | What they train |
|---|---|---|
| 0–1 | Czerny Op. 599 Nos. 37, 38, 43 (w 1–3, dyn 3–6); Czerny Op. 821 Nos. 3, 5, 6 (w 1–3, sf 1–2) | first written hairpins and set levels |
| 2 | Burgmüller Op. 100 No. 4 *La Petite Réunion* (w 10, sf 4, dyn 13), No. 5 *Innocence* (w 9); Czerny Op. 840 Nos. 1–5 (dyn 11–25, ac up to 12) | levels, short hairpins, accents |
| 3 | Czerny Op. 840 No. 6 (w 15, sf 7, dyn 30), No. 7 (w 17); Burgmüller No. 10 *Tendre fleur* (w 8), No. 16 *Douce plainte* (w 7); Kuhlau Op. 20/1 iii (ac 15, w 8; its 5.9-bar hairpin is the corpus maximum, RHS §2.4) | hairpins, accents |
| 4 | Burgmüller No. 12 *L'Adieu* (w 17, ac 16, sf 6), No. 15 *Ballade* (w 13, ac 11, sf 10), No. 14 *La Styrienne* (w 12, ac 11); Schumann Op. 15/5 (w 13) | arch, sfz, accents with shapes |
| 5 | Beethoven Op. 49/1 i–ii (dyn 35, sf 8–13); Schumann Op. 15/6 (ac 221); Joplin *Solace* (w 9, ac 26) | ff, sf, dense accents |
| 6 | Chopin Waltz Op. 69/2 (w 39, ac 52); Joplin *The Entertainer* (w 26, dyn 31); Schubert D 780/3 (ac 68) | three levels, accents in texture |
| 7 | Debussy *Arabesque* No. 1 (w 41); Chopin Op. 28/15 (w 32); Joplin *Search-Light Rag* (w 20) | long shapes, HT |
| 8 | Chopin Op. 10/12 (w 139, ac 217); Mozart K. 457 ii (w 83, dyn 88); Schubert D 899/3 (w 62, sf 14) | pp / ff, per-hand shapes |

**Jazz (public domain):** the ragtime shelf (Joplin, Turpin: accents on the syncopations, ac 17–112 per piece [V-scan]) and the jazz-roots scans (Johnson *Carolina Shout*, Confrey *Dizzy Fingers*, `scanJazzRoots.ts`; levels as the library has them). PD heads (`heads.ts`, served only when `verify` is clear) carry chord charts for comping dynamics.

**Piece variants** (LBC §6.2, learned pieces only, never a Repertoire run):
- **V-cresc4** "a crescendo every 4 bars, back to the start level each time": the 4-bar segment is checked against the span table at the learner's level; at L0–1 the segment shrinks to 2 bars (hairpin cap), at L5+ it may be 4 bars as a hairpin. A segment holding fewer than 6 notes in a hand is refused (LBC §6.2).
- **V-echo** (`terraced`), **V-acc** (`beat-1` / `beats-13`), plus two new rows this spec wants (§B9): **V-arch** (`arch` per phrase, L4, phrase-structured pieces: minuets, sonatina themes) and **V-sfz** (one sfz per phrase, L4). The owner's example "the Minuet with a cresc every 4 bars" is V-cresc4 on BWV Anh. 114 / 116.
- **Score marks win** inside the coach (VAR §7 rule 2): a variant overrides the written dynamics only as a declared exercise on a learned piece (LBC §6.1 rule 4).

**The piece coach** grades written dynamics in Repertoire runs from L4 (REP §7; `hair` for written hairpins, M2); below L4 they are drawn, not graded. It never pulls a learned piece back for a dynamics miss (memory `piece-learned-one-run`).

### B1.7 Where it is served

| Place | Rule |
|---|---|
| By topic · Touch · Dynamics | the focus share (VL §7): content steps in ladder order, variation values on comfortable bases (μ = 0); ≤ 1 base in 3 a learned piece section (LBC §6.5) |
| By key | dynamics values on the key's own material (scales, arpeggios, chords, licks); never piece variants (LBC §6.5) |
| Daily workout | inside its Touch share, same rule |
| Path | the `control` unit steps as they sit in the units today (no path change) |
| Level test, placement | plain steps only; no combinations (VS §2.7) |
| Rounds (R6) | mastered combination items with `comboTier` ≥ t |
| Piece page | the variant offer (LBC §6.4) |
| Improvisation | VS §9.7 constraints only (credit Improvisation · lines) |

### B1.8 Content gaps and how to fill them

| Cell / gap | Fill | Basis |
|---|---|---|
| `dynamics@8` (KNOWN_EMPTY) | **`control-24`** "ff up, pp down: 4 octaves hands together" (generated scale, all 12 keys, the tempo ladder up to F(8) = 4.67 nps, i.e. T8-T's ♩140 in 8ths); **`control-25`** "a crescendo in one hand, the other stays p" (HT scales, each hand leading) | T8-S "ff and pp; different dynamics in each hand" [V-LBC]; generated scales are technical material, not composed music |
| The L2 order (audit gap 4) | §B1.3 tracks; no new content | §B0.2 |
| `control-15` terraced 3 zones | a new option of the existing step | T6-T "f or mf or p" |
| Re-tiers by LBC R2 | control-3 `even-ff` → 5; control-4 one-hand → 2; control-13 one-hand → 3; control-15 terraced → 2 | LBC §3 R2 (grade × tempo); listed for the M3 pass |
| PD piece sections for `arch`, per-hand shapes | the library check of §B3.8a also counts phrase-marked sections; a cell with < 3 sections stays served by its generated steps | SPEC-PEDAL §5.4 pattern |

### B1.9 Sources

ABRSM 2025–26 (p.17 sight-reading; p.14 scales); Trinity 2023 (p.80–81 sight-reading; p.97–122 technical work); RCM 2022 (p.7 metric accentuation) — all [V-LBC]. MTB Grade 7 scales (RHS §2.1) [V-web]. Faber Piano Adventures 2A, 3A (RHS §2.2) [V-web]. Susini, McAdams & Smith 2002 (RHS §2.5) [V-web]. Nakamura 1987 (RHS §2.5) [V-web secondary]. Huron 1991 via Dean, Olsen & Bailes 2013 (RHS §2.4) [V-web secondary]. KTH phrase arch; Todd 1992 (VAR §2.2) [V-web]. Krebs 1999 (VAR §2.3) [V-web abstract]. Library marks [V-scan]. Everything else [I].

### B1.10 Tests and sims

| # | File | Proves |
|---|---|---|
| B-D1 | `tests/touchLadder.test.ts` | each track's order is data (`expr.ts` gains `order`); the gate (§B0.2) refuses value n + 1 as the new value before n has one clean take; mastered values are never gated; tracks interleave by `axisScore` |
| B-D2 | `tests/hairpinSpan.test.ts` | §B1.1a: every asked shape meets the minimums (1 bar, 6 notes, 2 s) and the caps; 2/4 at ♩132 extends to 3 bars; a 1-octave arpeggio at L0–1 is refused; 16 bars never; notation switches at 4 bars / a system break |
| B-D3 | `tests/dynamicsCells.test.ts` | `dynamics@8` leaves KNOWN_EMPTY when control-24 / -25 land; tiers read from contentTier (no hard-coded levels) |
| B-D4 | `tests/touchLadder.sim.test.ts` | a learner weak in dim (p 0.3) and strong in cresc (p 0.9) over 20 sessions: the hairpin never becomes new before dim has a clean take; accents keep climbing meanwhile (track independence) |
| B-D5 | same sim | the strong learner (clean on first takes): every L2 value done in ≤ 2 sessions each, no forced climb |
| B-D6 | `tests/touchLines.test.ts` | every miss line names measured, target and a next step, en and he; no "0" after real practice; no list inside one `<bdi>` |

---

## B2. Touch · articulation (axes `artic`, `artic-shape`)

### B2.1 Range

- **First:** L0: legato vs staccato on a five-finger figure.
- **Last gated:** L8: staccato double 6ths one hand; contrary length shapes between the hands; tenuto read on the page (drawn, not measured: VAR §2.9).
- **Beyond L8:** staccatissimo at speed hands together; length shapes on double notes; `artic-shape` + `loud-shape` + a third axis (k = 3).
- **Input:** MIDI. The mic hears legato vs detached only, on notes ≥ 250 ms apart and below C6 (`MIC_TOUCH`); portato, staccatissimo, `split` and `artic-shape` are not measured there (VAR §2.4–2.5).
- **The pedal:** any pedal-down value hides note-off, so `artic` and `artic-shape` never share a take with it; `dry` (no pedal) is the one pedal value that pairs with them (SPEC-PEDAL §6.3).

### B2.2 Level table L0–L8 and beyond

| L | (a) new grade | (b) | (c) fast / slow | Sources |
|---|---|---|---|---|
| 0 | legato vs staccato, five-finger, each hand | 0 | 1.8 / — | R0-T legato and staccato pentascales (p.9) [V-LBC]; A0-S legato and staccato (p.17) [V-LBC] |
| 1 | legato and staccato on 1 octave, each hand; written slurs read | 0 | 2.0 / — | A1-S slurs [V-LBC]; T1-T 1 octave (p.100) [V-LBC] |
| 2 | **two-note slurs** (joined, the second note released); **ties** held their full value; held notes against moving notes | 0 | 2.2 / — | A1-S slurs, A2-S ties (p.17) [V-LBC]; the release at a slur's end is [I] (logged only, §B2.5) |
| 3 | slurs and staccato **mixed in one line**, each hand; then hands together in the same touch | 0 | 2.67 / — | T3-S slurs (p.80) [V-LBC]; A2-S HT [V-LBC] |
| 4 | `staccato` on scales and arpeggios, one hand; `split` (one hand legato, the other staccato) | 1 | 3.33 / — | T4-T legato or staccato (p.109) [V-LBC]; A5-T first staccato item HS (p.36) [V-LBC]; `split` [I] (VAR §2.10) |
| 5 | `portato`; `to-stac` / `to-legato` one hand, one way (≥ 9 notes, 2 octaves) | 1 | 3.67 / — | portato ≈ ¾ value (Dolmetsch, VAR §2.4) [V-web snippet]; the shape exercise [A] (VAR §2.5) |
| 6 | staccato scales **hands together**, 4 octaves; `staccatissimo`; `artic-shape` **hands together** | 1 | 4.0 / — | A6-T legato or staccato at the examiner's choice HT (p.39) [V-LBC]; T6-T (p.115) [V-LBC]; staccatissimo and HT shapes [I] |
| 7 | staccato double 3rds, one hand; `artic-shape` **two-way** (legato → staccato up, back to legato down) over 4 octaves | 1 | A7-T 𝅗𝅥54 on 3rds; 4.33 on scales / — | A7-T legato and staccato 3rds HS (p.42) [V-LBC]; the two-way shape [I] |
| 8 | staccato double 6ths, one hand; **contrary shapes** (one hand `to-stac` while the other goes `to-legato`); tenuto read | 2 | A8-T 𝅗𝅥54 on 6ths; 4.67 on scales / — | A8-T staccato 6ths (p.45) [V-LBC]; T8-S tenuto (p.81) [V-LBC]; contrary shapes [I] |
| 8+ | staccatissimo HT at F(8); shapes on double 3rds; k = 3 | 2 → 3 | beyond records | LBC §13a [A] |

### B2.3 The ladder inside each level

**Dimensions** [I]:

| Dim | Easier → harder | Why harder |
|---|---|---|
| V value | legato vs staccato (far apart) → portato (the middle band, 0.6–0.9) → staccatissimo (r ≤ 0.35) | a narrower band; very short needs a fast release |
| S scope | five-finger → 1 octave → 2 octaves → 4 octaves → double notes | thumb-unders break the touch |
| H hands | one hand → hands together, same touch → hands together, different touch (`split`) → contrary shapes | two different motions at once |
| G gradient | none → one way (to-stac) → reverse (to-legato) → two way → contrary hands | continuous control of release time |
| N tempo | slow → F(L) | at speed a staccato's absolute gap is small; r ≤ 0.6 needs a release within 60 % of a shorter interval |

**The ladder** (track **A** = `artic`, **G** = `artic-shape`):

| L | Track | Step (in order) | Material | Id (tier) |
|---|---|---|---|---|
| 0 | A | A0.1 legato, five-finger, right hand then left | five-finger | `control-17` ✓ (0) |
| 0 | A | A0.2 staccato, five-finger, each hand | same | `control-17` ✓ (0) |
| 0 | A | A0.3 the same in minor | same | `control-17` ✓ (0) |
| 1 | A | A1.1 legato, 1 octave, each hand | 1-octave scales | variation value (`legato` only where the base is detached, VAR §2.10) / plain scale |
| 1 | A | A1.2 staccato, 1 octave, each hand | same | variation value |
| 2 | A | A2.1 two-note slurs on a five-finger figure (pairs joined, released between pairs), each hand | five-finger | **`control-22` new (2)** |
| 2 | A | A2.2 the same on 1 octave, then with ties held across the bar | 1-octave scales in pairs | `control-22` option |
| 2 | A | A2.3 held notes against moving notes (one finger holds a whole note, the others move) | five-finger with a held note | `k-indep-1` ✓ (credited to `fingers` today: shared step, §B2.8) |
| 3 | A | A3.1 two slurred + two staccato per group, one octave, each hand | 1–2 octave scales | **`control-23` new (3)** |
| 3 | A | A3.2 the same pattern hands together, both hands alike | HT 2 octaves | `control-23` option |
| 3 | A | A3.3 slur three, staccato one (the group of 4), each hand | 16th groups | `control-23` option |
| 4 | A | A4.1 staccato scales one hand, 2 octaves | scales | `control-18` ✓ (4) |
| 4 | A | A4.2 staccato arpeggios one hand | arpeggios | variation value |
| 4 | A | A4.3 `split`: right legato, left staccato; then the reverse | HT scales, broken chords | `k-indep-6` / `-11` ✓ (hands) + `split` value |
| 4 | A | A4.4 + 1 mastered axis (T4-T: f or p **and** legato or staccato) | | combination (R3) |
| 5 | A | A5.1 portato, one hand (dots under a slur) | scales, five-finger | `control-2` ✓ (re-tier → 5, M3) |
| 5 | G | A5.2 `to-stac`, one hand, 2 octaves up (≥ 9 notes) | 2-octave scale | variation value |
| 5 | G | A5.3 `to-legato`, one hand, 2 octaves | same | variation value |
| 5 | A | A5.4 + 1 axis at ×0.92 | | combination |
| 6 | A | A6.1 staccato hands together, 4 octaves | HT scales | `control-9` ✓ (6), `control-1` ✓ (5) |
| 6 | A | A6.2 staccato in contrary motion HT | HT contrary | `control-9` option ✓ |
| 6 | A | A6.3 `staccatissimo`, one hand, then HT | scales | variation value |
| 6 | G | A6.4 `to-stac` / `to-legato` hands together, 2 then 4 octaves | HT scales | variation value |
| 6 | A | A6.5 + 1 axis at ×0.83 | | combination |
| 7 | A | A7.1 legato then staccato double 3rds, one hand | 3rds | `advanced-12` ✓ (7) |
| 7 | G | A7.2 two-way length shape: legato → staccato going up, staccato → legato coming down, 4 octaves HT (≥ 9 notes per direction per hand) | HT 4-octave scale | **`control-26` new (7)** (also a variation value, `artic-shape` `swell`) |
| 7 | G | A7.3 `artic-shape` + `loud-shape` (two gradients, ≥ 16 notes each, VAR §3.2) | HT scales | combination (counts as k = 1 for articulation) |
| 7 | A | A7.4 + 1 axis at ×0.81 | | combination |
| 8 | A | A8.1 staccato double 6ths, one hand | 6ths | `advanced-13` ✓ (8) |
| 8 | G | A8.2 contrary shapes: right `to-stac` while left `to-legato`, then swapped | HT scales | **`control-27` new (8)** |
| 8 | A | A8.3 + 2 axes from 2 slots at ×0.80 | | combination |
| 8+ | | staccatissimo HT at F(8); `to-stac` on double 3rds | | beyond records |

**Why this order:** far bands before the middle (portato) and the extreme (staccatissimo); one hand before hands together before different hands; one-way shapes before two-way before contrary. The boards confirm the scope steps (staccato pentascales R0 → staccato scales T4 / A5 → HT A6 → 3rds A7 → 6ths A8 [V-LBC]); the value and shape steps are [I].

### B2.4 Combination

- **Within the sub-area:** `artic` and `artic-shape` share one slot (the shape fixes both ends, VAR §2.5); `split` is an `artic` value.
- **Two gradients** (`artic-shape` + `loud-shape`) only from T6 and only with ≥ 16 notes per gradient direction (VAR §3.2); this spec places the first such step at L7 (A7.3) because L6 introduces HT shapes [I].
- **Load:** VL §3.2 priors; expected couplings [I]: `split` × `balance` (the same hand-assignment: VAR says ✓ as a classic texture; the sim watches γ), `staccatissimo` × `pp` (✗ below T6), `artic-shape` × `loud-shape` (two continuous controls).
- **Improvisation:** VS has no articulation constraint. This spec proposes none in v1 (§B5.3 explains).

### B2.5 Measurement and feedback

| Value | Function | Met when (frozen) | Logged only (new) |
|---|---|---|---|
| `legato` | slur check, touch.ts:557 | off ≥ next on − 10 ms on ≥ 80 % of pairs | the overlap in ms (too much overlap = smudge) |
| `staccato` | `articulationOf` :531 | r ≤ 0.6 on ≥ 80 % | the r distribution |
| `portato` / `staccatissimo` | r | 0.6 < r ≤ 0.9 / r ≤ 0.35 on ≥ 80 % (**guesses**, VAR §2.4) | — |
| two-note slurs (A2) | the slur check inside the pair + the stac check on notes marked staccato | as legato / staccato | the release between pairs: r of the pair's second note (a gap ≥ 0 ms counts as released; **guess**, logged only, not in the verdict) |
| ties (A2.2) | `lengthsOf` :482 | the existing held-length check | the share of the tied value held |
| `split` | `articulationOf` per hand | each hand its own value | — |
| `to-stac` / `to-legato` | new `lengthShapeOf` (VAR §2.5) | slope sign, first third median r ≥ 0.9, last third ≤ 0.6, R² ≥ 0.5 (**guess**) | the r per third |
| two-way (`swell`, A7.2) | `lengthShapeOf` on each direction | both directions met | the turn's position |
| contrary (A8.2) | `lengthShapeOf` per hand | both hands met | — |

Notes under CC64 ≥ 64 are not judged (as today). A take whose base has no measurable note pairs (all notes under the pedal) is practice only (VAR §4 item 1).

**Feedback lines:**

| Value | en | he |
|---|---|---|
| staccato | "Staccato: notes held 78% of the gap, aim 60% or less. Next: bounce off the key." | "סטקטו: הצלילים נמשכו 78% מהמרווח, היעד 60% או פחות. הבא: לקפוץ מהקליד." |
| legato | "Gaps between notes in bars 2–3 (40 ms). Next: hold each key until the next sounds." | "רווחים בין הצלילים בתיבות <bdi>2–3</bdi> (40 מ״ש). הבא: להחזיק כל קליד עד שהבא נשמע." |
| portato | "Portato too short: 55%, aim 60–90%. Next: lean, then lift gently." | "פורטטו קצר מדי: 55%, היעד <bdi>60–90%</bdi>. הבא: להישען ואז להרים בעדינות." |
| staccatissimo | "Staccatissimo held 50%, aim 35% or less. Next: a quicker release from the finger." | "סטקטיסימו נמשך 50%, היעד 35% או פחות. הבא: שחרור מהיר יותר מהאצבע." |
| slur pairs | "Pairs joined, but the 2nd note held into the next pair. Next: lift after each pair." | "הזוגות מחוברים, אבל הצליל השני נמשך לזוג הבא. הבא: להרים אחרי כל זוג." (log only: shown as a hint, never a miss) |
| tie | "Tied note released early (half its value). Next: count the tie through." | "הצליל הקשור שוחרר מוקדם (חצי מערכו). הבא: לספור את הקשת עד הסוף." |
| split | "Left hand legato too, aim staccato. Next: right hand joins, left hand bounces." | "גם יד שמאל לגאטו, היעד סטקטו. הבא: ימין מחברת, שמאל קופצת." |
| to-stac | "Getting shorter: the last notes held 85%, aim 60% or less. Next: shorten a little on each note." | "מתקצר: הצלילים האחרונים נמשכו 85%, היעד 60% או פחות. הבא: לקצר קצת בכל צליל." |
| to-legato | "Getting longer: the first notes already held 90%. Next: start short, join only at the end." | "מתארך: הצלילים הראשונים כבר נמשכו 90%. הבא: להתחיל קצר ולחבר רק בסוף." |
| contrary | "Right hand shortened, left hand shortened too; aim the left gets longer. Next: hands apart once, then together." | "יד ימין התקצרה, וגם שמאל; היעד ששמאל תתארך. הבא: פעם בידיים נפרדות, ואז יחד." |
| met (new value) | "Staccato clean: 52% (aim 60% or less). Counts for Touch · Articulation." | "סטקטו נקי: 52% (יעד 60% או פחות). נספר עבור <bdi>Touch · Articulation</bdi>." |
| redirect | "You played legato; this one is staccato." | "ניגנתם לגאטו; כאן סטקטו." |

### B2.6 Pieces

| L | Pieces (marks [V-scan]: st = staccato) | What they train |
|---|---|---|
| 0 | Czerny Op. 599 Nos. 13, 15, 16, 17, 18 (st 23–70) | staccato vs legato, five-finger range |
| 1 | Handel *Menuet* and *Menuet I* (Aylesford Pieces, st 87–144); Czerny Op. 599 Nos. 21, 22, 29 (st 84–153; No. 29 ten 17) | staccato quarters; tenuto seen early (drawn only) |
| 2 | Handel *Impertinence* (st 114); Czerny Op. 821 Nos. 14, 19 (st 91–102); Czerny Op. 840 No. 1 (st 77) | staccato in both hands, slurs |
| 3 | Czerny Op. 840 Nos. 8, 9 (st 141–176); Burgmüller No. 8 *La Gracieuse* (st 120), No. 11 *La Bergeronnette* (st 105) | slurs and staccato mixed |
| 4 | Burgmüller No. 9 *La Chasse* (st 270), No. 15 *Ballade* (st 354); Beethoven Sonatina in F Anh. 5/2 i (st 40) | staccato at speed, `split`-like textures |
| 5 | Beethoven Op. 49/1 ii (st 370); Bach English Suite 1, Bourrée I (st 46) | staccato HT, detached Baroque 8ths |
| 6 | Schumann Op. 15/3 (st 176); Scarlatti K. 11 (st 94); Liszt Consolation 1 (st 115) | HT staccato, portato-like textures |
| 7 | Grieg Op. 54/3 *March of the Dwarfs* (st 869); Mozart Gigue K. 574 (st 382); Beethoven Op. 79 i (st 130) | staccato at speed, both hands |
| 8 | Beethoven Op. 13 i and iii (st 431–677); Mozart K. 331 iii *Alla Turca* (st 531); Mozart K. 457 i, iii | articulation under dynamics and pedal |

**Jazz:** no PD jazz piano score in the library carries engraved staccato in quantity (ragtime: st 0 in every Joplin / Turpin file scanned [V-scan]). Jazz articulation (short comping stabs, swung 8ths "long-short") is trained through Comping and Time, not through repertoire here [I].

**Piece variants:** V-stac and V-leg (LBC §6.2; staccato never on tied notes or notes longer than a beat; legato never on repeated same-pitch notes). New rows this spec wants (§B9): **V-split** (`split`, L4: "melody legato, accompaniment detached", Classical sonatina textures; never with V-ped) and **V-to-stac** is **not** offered on pieces: no source treats a length gradient as a piece exercise, and the composer's articulation is part of the piece [I].

**Piece coach:** written staccato and slurs graded in Repertoire runs from L4 (REP §7); tenuto drawn only.

### B2.7 Where it is served

As §B1.7, with the sub-area Touch · Articulation. Reading passages carry staccato and slurs as mark kinds (LBC R5, from L4 on MIDI).

### B2.8 Content gaps and how to fill them

| Cell / gap | Fill | Basis |
|---|---|---|
| `articulation@2` | **`control-22`** two-note slurs and ties (five-finger, 1 octave, each hand, 12 keys) | A1-S slurs, A2-S ties [V-LBC]; generated technical figures |
| `articulation@3` | **`control-23`** slur-and-staccato groups (2 + 2, 3 + 1), each hand then HT | T3-S slurs [V-LBC] |
| `artic-shape` after L5 (audit) | A6.4 HT shapes (value scope); **`control-26`** two-way shape (L7); **`control-27`** contrary shapes (L8) | [A] the shape exercise (VAR §2.5); levels [I] |
| A2.3 held notes | `k-indep-1` is a `fingers` step today. One step, one sub-area (red team rule): it stays in `fingers`; A2.3 is served from it in Articulation's By topic list only as shared material, credited to `fingers` | STEP_SUB unchanged |
| M3 | `control-2` portato → L5 | LBC R2 |

### B2.9 Sources

ABRSM 2025–26 p.17, 36, 39, 42, 45; Trinity 2023 p.80–81, 100, 109, 115; RCM 2022 p.9 [V-LBC]. Dolmetsch, "Music Theory Online" lesson 21 (VAR §2.4) [V-web snippet]. Library marks [V-scan]. Shapes and the in-level order [A] / [I].

### B2.10 Tests and sims

| # | File | Proves |
|---|---|---|
| B-A1 | `tests/touchLadder.test.ts` (shared) | the A and G tracks' order; `artic-shape` values L6–L8 open only on their scope (HT, two-way, contrary) |
| B-A2 | `tests/lengthShape.test.ts` | `lengthShapeOf` on synthetic note-offs: to-stac, to-legato, two-way, contrary per hand; refuses < 9 notes a direction |
| B-A3 | `tests/articCells.test.ts` | `articulation@2, 3` leave KNOWN_EMPTY when control-22 / -23 land; control-2 at L5 |
| B-A4 | `tests/slurPairs.test.ts` | the A2 pair release is logged and never changes the verdict (frozen rule) |
| B-A5 | sim in `touchLadder.sim.test.ts` | a pedal-holding learner: no articulation verdict under CC64; the take is practice only, never a miss |

---

## B3. Touch · balance (axis `balance`)

### B3.1 Range

- **First gated:** L1 (subAreas.ts `first` 1): the right hand louder than a quieter left hand, hands together. L0 is credit only.
- **Last gated:** L8: a different level per hand inside a shape (T8-S).
- **Beyond L8:** three layers at three levels (melody, inner accompaniment, bass); a melody in an inner voice (the thumb) over and under accompaniment.
- **Input:** MIDI only (VAR §2.6: not measured on the mic).
- **The three kinds of balance** the owner named: **hands** (one hand louder: `rh-over`, `lh-over`), **melody vs accompaniment** (`rh-over` on melody textures; `melodyOf`), **voicing top note** (`top`; `chordsOf` voicing). At L5–L8 the melody and its accompaniment move into one hand.

### B3.2 Level table L0–L8 and beyond

(c) is ×r(L) on the material's own target (textured material, LBC §2.3).

| L | (a) new grade | Values | (b) | (c) | Sources |
|---|---|---|---|---|---|
| 0 | credit only | — | — | — | subAreas.ts `first` 1 |
| 1 | right hand louder than a **held** left hand (one note or a 5th a bar), hands together | `rh-over` | 0 | ×1 / — | Trinity exercise group 1 "tone, balance and voicing" from Initial (LBC §4.3: p.79; VAR §2.10 cites the groups at p.27–30) [V-LBC]; Goebl 2001 melody lead (VAR §2.6) [V-web abstract] |
| 2 | right hand louder over a **moving** left hand (broken 5ths, quarter notes); two-voice minuets | `rh-over` | 0 | ×1 / — | A2-S hands together (p.17) [V-LBC]; the texture step [I] |
| 3 | **left hand louder** (melody in the bass); **top of a block chord** louder (2–3 notes) | `lh-over`, `top` | 0 | ×1 / — | Trinity G3 exercise, LH melody (VAR §2.10) [V-LBC]; A3-S 2-note chords (p.17) [V-LBC]; `top` [I] |
| 4 | melody over an **Alberti** or broken-chord bass | `rh-over` | 1 | ×1 / — | CAL §3.6 [V-repo]; `control-7` ✓ |
| 5 | **soprano over alto in one hand** (chorale texture: soprano + alto in the right hand, tenor + bass in the left); top of a 4-note chord | `top` | 1 | ×0.92 / — | [I]; material Bach chorales (PD) |
| 6 | **melody and accompaniment in one hand** (the 5th finger sings, the thumb accompanies) | `top` (one-hand texture) | 1 | ×0.83 / — | LBC §4.3 L6 / CAL §3.6 [I] |
| 7 | L6 with a `loud-shape` on the melody while the accompaniment stays under it (a repeated inner note held soft) | `top` / `rh-over` + shape | 1 | ×0.81 / — | LBC §4.3 L7 [I] |
| 8 | a different level per hand inside a shape | `rh-over` / `lh-over` + shape | 2 | ×0.80 / — | T8-S "different dynamics in each hand" (p.81) [V-LBC] |
| 8+ | three layers at three levels; an inner-voice melody | new value `layers` (beyond, practice + records) | 2 → 3 | beyond | [I] |

### B3.3 The ladder inside each level

**Dimensions** [I]:

| Dim | Easier → harder | Why harder |
|---|---|---|
| X texture | held bass → moving bass → broken chords / Alberti → block chords (top) → two voices in one hand → melody + accompaniment in one hand → three layers | the soft part moves more and sits closer to the melody's hand |
| W which part leads | right over left → left over right → top of a chord → an inner voice | the leading part is less often the hand's strong side |
| C contrast | a fixed gap (one level apart: f over p) → a smaller gap (mf over p) → the gap held under a shape | a smaller margin over the same span |
| D density | accompaniment in long notes → quarters → 8ths → 16ths / triplets | more soft notes to keep down |
| T tempo | untimed → start → target ×r(L) | as every item |
| A axes | alone → + k_req(L) | the combination |

**Material rule** (as SPEC-PEDAL §5.3, memories `no-claude-composed-music`, `us-copyright-law`): generated steps use **only the app's existing technical figures** as the louder line (five-finger figures, scales, the `control-7` Alberti pattern, the existing voicing chords) over generated held or broken basses of the same harmony. **No generated tune.** Every step whose louder line is a real melody is a **public-domain library section**.

**The ladder** (one track, `balance`):

| L | Step (in order) | X | Material | Id (tier) |
|---|---|---|---|---|
| 1 | B1.1 right-hand five-finger figure over a left-hand whole note (tonic), f over p | held | generated: `control-19` figure + held bass | **`control-28` new (1)** |
| 1 | B1.2 the same over a held 5th, then a half-note bass | held | same | `control-28` option |
| 1 | B1.3 one hand louder, the other softer, both on the same scale (hands together) | parallel | HT 1-octave scale | `k-indep-7` ✓ (re-tier → 1 by R2: its grade is L1) |
| 1 | B1.4 a two-voice PD section, right hand melody over left-hand long notes | held / slow | Minuet in G Anh. 116, Minuet in F Anh. 113 (bars 1–8), Behr *In May* | library sections |
| 2 | B2.1 five-finger figure over a broken-5th left hand in quarters | moving | generated | `control-28` option (2) |
| 2 | B2.2 melody over a moving left hand in two-voice PD sections | moving | Minuet in G Anh. 114 / 116; Burgmüller No. 5 *Innocence*; Czerny Op. 840 Nos. 1–3 (L2) | library sections |
| 2 | B2.3 the same with the left hand in 8ths | moving, 8ths | Czerny Op. 821 sections (L1–2) | library sections |
| 3 | B3.1 left hand louder: the five-finger figure in the left hand under a held right-hand 5th | held, LH leads | generated | `control-28` LH option (3) |
| 3 | B3.2 `lh-over` in a PD section with the tune in the bass | moving, LH leads | library sections whose melody is in the left staff (§B3.8a check) | library sections |
| 3 | B3.3 top of a 2-note chord louder, right hand, then left | block | voicing chords | `control-6` ✓ (3) |
| 3 | B3.4 top of a 3-note chord over a progression, both hands | block | `control-6` option, cadences | `control-6` ✓ / variation `top` on `cadences` |
| 4 | B4.1 melody over an Alberti bass | Alberti | generated `melody-alberti` (the line is a scale figure) | `control-7` ✓ (4) |
| 4 | B4.2 melody over Alberti / broken chords in PD sonatina themes | Alberti | Beethoven Sonatina in F Anh. 5/2 i; Beethoven Op. 49/2 ii; Kuhlau Op. 20/1 ii | library sections |
| 4 | B4.3 + 1 mastered axis (`loud`, `artic split`, a Time axis) | | | combination (R3) |
| 5 | B5.1 soprano over the other three voices, block (all four parts at once) | chorale, block | Bach chorales (L4–5 in the library: Nos. 3, 15, 20, 21, 74, 96, 179, 216) | library sections (`top`) |
| 5 | B5.2 soprano over alto **in one hand** (right hand holds soprano + alto) | chorale, 2 in a hand | same chorales | library sections |
| 5 | B5.3 melody over repeated left-hand chords | block acc. | Chopin Op. 28/4 (L5); Schumann Op. 15/1 | library sections |
| 5 | B5.4 + 1 axis at ×0.92 | | | combination |
| 6 | B6.1 top of a right-hand chord over its inner notes, 3-note chords in one hand | one hand | voicing chords, right hand alone | `control-6` option (6, the one-hand 3-note form) |
| 6 | B6.2 melody and accompaniment in the same hand | one hand | Mendelssohn Op. 19/6 and Op. 30/6 (Venetian Gondola Songs); Liszt Consolation No. 1 | library sections |
| 6 | B6.3 + 1 axis at ×0.83 | | | combination |
| 7 | B7.1 a melody that grows (cresc / arch) while a repeated inner note stays soft | one hand + inner pulse | Chopin Op. 28/15 (the repeated A♭); Mendelssohn Op. 19/1 | library sections |
| 7 | B7.2 the same in a longer line | one hand | Liszt Consolation No. 4; Debussy *Arabesque* No. 1 (melody sections) | library sections |
| 7 | B7.3 + 1 axis at ×0.81 | | | combination |
| 8 | B8.1 different dynamics in each hand: one hand cresc, the other holds p | HT | `control-25` (shared with dynamics D8.2, credited to dynamics); for balance: PD sections | library sections |
| 8 | B8.2 melody over a same-hand triplet accompaniment, shaped | one hand, triplets | Schubert Impromptu D 899/3; Tchaikovsky *January* (Op. 37a/1); Beethoven Op. 13 ii | library sections |
| 8 | B8.3 + 2 axes from 2 slots at ×0.80 | | | combination |
| 8+ | three layers (bass, inner, melody) at three levels; an inner melody | | Chopin Op. 66 middle section; Op. 10/9 | beyond records |

**Why this order:** the accompaniment moves more as the level rises, then moves into the melody's own hand; the leading part moves from the right hand to the left hand to the top of a chord to an inner voice. The board anchors are L1 (Trinity "tone, balance and voicing" from Initial), L3 (Trinity G3 left-hand melody) and L8 (T8-S per-hand dynamics) [V-LBC]; the rest is [I] grounded in what each texture asks of the hand.

### B3.4 Combination

- **Slot:** `balance` shares the **emphasis** slot with `accent` (VAR §3.1), so the two never share a take.
- **Notable pairs:** `balance` × `loud-shape` from T5 (the shape per hand, the balance held: VAR §3.3), the L7–L8 rows; `balance` × `artic split` ✓ (legato melody over detached accompaniment, VAR §3.3); `balance` × `pedal` ✓ (the pedal texture, SPEC-PEDAL §6.3); `balance` × `loud` ✗ (`levelOf` pools both hands, VAR §3.3); `balance` × `hand-split` ✗ (both re-assign the hands).
- **Load:** VL §3.2 priors. Expected coupling [I]: balance × `loud-shape` (the shaped hand drags the other up; the L8 row is exactly that skill).
- **As a partner for other sub-areas (R3):** `balance rh-over` is the named R3 partner of Solo · melody with chords and Solo · left hand; `balance top` of Harmony · connect (LBC §4.9).

### B3.5 Measurement and feedback

| Value | Function | Met when (frozen, code) | Logged only (new) |
|---|---|---|---|
| `rh-over` / `lh-over` on melody textures | `melodyOf` touch.ts:1002 | per bar, melody median − accompaniment median ≥ max(6, 0.08 × span) on ≥ 75 % of the bars, ≥ 2 bars | AM §3.7 top voice ≥ 8 / 12 percentile points (M1); per bar gap |
| `rh-over` / `lh-over` on parallel hands (B1.3) | the hands' median velocities (the `hands-dyn` factor, `ind-dyn` grading) | gap ≥ the same need | — |
| `top` (block chords, chorales, one-hand voicing) | `chordsOf` :672 voicing | top above the mean of the other notes by max(8, 0.1 × span) per chord, on the existing share | the gap to the **loudest** inner note (a stricter view, logged) |
| L7 shaped melody + soft inner note | `shapeOf` on the melody + `melodyOf` on the rest | both | the inner note's creep |
| L8 per hand | `shapeOf` per hand + `levelOf` per hand | both | the hands' gap at the end |
| `layers` (8+) | new `layersOf` (three medians, two gaps) | beyond records only, no gate | — |

**Melody identification on PD sections** [I]: the melody is voice 1 of the upper staff (B5.2: soprano = voice 1, alto = voice 2) as imported; a section is valid only when the import keeps those voices (§B3.8a check). Never a melody guess by pitch.

**Feedback lines:**

| Case | en | he |
|---|---|---|
| melody under | "Melody under the accompaniment in bars 3–4 (gap 2, aim 8). Next: lighter left hand, weight in the right." | "המנגינה נבלעה בליווי בתיבות <bdi>3–4</bdi> (פער 2, היעד 8). הבא: יד שמאל קלה, המשקל בימין." |
| left lead | "Left hand only 3 above the right, aim 8. Next: let the bass sing, keep the right hand light." | "יד שמאל חזקה רק ב־3 מימין, היעד 8. הבא: לתת לבס לשיר, יד ימין קלה." |
| top | "Top note louder in 4 of 10 chords, aim 8. Next: lean toward the 5th finger." | "הצליל העליון חזק יותר ב־4 מתוך 10 אקורדים, היעד 8. הבא: להישען לכיוון האצבע החמישית." |
| one hand | "Inner notes as loud as the melody (gap 1, aim 8). Next: thumb lighter, 5th finger deeper." | "הצלילים הפנימיים חזקים כמו המנגינה (פער 1, היעד 8). הבא: אגודל קל יותר, אצבע חמישית עמוקה." |
| inner creep (L7) | "The repeated note grew with the melody (to 68). Next: keep it soft while the melody grows." | "הצליל החוזר גדל עם המנגינה (ל־68). הבא: לשמור אותו רך בזמן שהמנגינה גדלה." |
| per hand (L8) | as §B1.5 per-hand | |
| met (new value) | "Melody on top in 9 of 10 bars (aim 8). Counts for Touch · Balance." | "המנגינה מעל ב־9 מתוך 10 תיבות (יעד 8). נספר עבור <bdi>Touch · Balance</bdi>." |

No zero: "The melody is not above yet; aim 8 louder than the accompaniment." / "המנגינה עוד לא מעל; היעד חזק ב־8 מהליווי."

### B3.6 Pieces

The ladder above names the sections. Summary per level (all PD, in the library; levels from metadata, partly unverified):

| L | Classical | Jazz (PD) |
|---|---|---|
| 1 | Minuet in G Anh. 116, Minuet in F Anh. 113; Behr *In May* | — |
| 2 | Minuet in G Anh. 114; Burgmüller *Innocence*; Czerny Op. 840 Nos. 1–3 | — |
| 3 | Tchaikovsky Op. 39/16 *Old French Song*; Burgmüller *Tendre fleur*, *Douce plainte*; Kuhlau Op. 20/1 ii | — |
| 4 | Beethoven Sonatina Anh. 5/2 i; Beethoven Op. 49/2 ii; Schumann Op. 15/5 | — |
| 5 | Bach chorales (L4–5 set); Chopin Op. 28/4; Schumann Op. 15/1 | Joplin *Solace* (melody over a habanera left hand) |
| 6 | Mendelssohn Op. 19/6, Op. 30/6; Liszt Consolation 1; Chopin Op. 69/2 | Joplin *The Entertainer*, *A Breeze from Alabama* (melody over stride) |
| 7 | Chopin Op. 28/15; Mendelssohn Op. 19/1; Liszt Consolation 4; Debussy *Arabesque* 1 | Joplin *Bethena*, *Sun Flower Slow Drag* |
| 8 | Schubert D 899/3; Tchaikovsky *January*; Beethoven Op. 13 ii; Chopin Op. 10/9 | Johnson *Carolina Shout* (level as in the library) |

**Comping and lead sheets (jazz):** the top note of a voicing over a PD head's chord chart is `top` on Comping / Harmony · connect material; the melody over chords is Solo · melody with chords with `rh-over`.

**Piece variants:** V-bal (LBC §6.2: `rh-over` / `lh-over`; `top` on chorales). The piece coach grades melody over accompaniment on Repertoire runs where the piece model already measures it (MEASUREMENT-AUDIT §8.3 [V-repo]); it never sends a learned piece back for it.

### B3.7 Where it is served

As §B1.7, sub-area Touch · Balance. Balance is not a By key topic for generated steps outside the key's own chords and scales (the `control-28` figure is in the key; library sections only in By topic and on the piece page, never By key: LBC §6.5).

### B3.8 Content gaps and how to fill them

| Cell | Fill | Count |
|---|---|---|
| `balance@1` | `control-28` held-bass options; `k-indep-7` re-tier to L1; Minuet / Behr sections | 1 new step + re-tier + ≥ 3 sections |
| `balance@2` | `control-28` moving-bass option; Minuet / Burgmüller / Czerny sections | option + sections |
| `balance@5` | chorale sections (block, then soprano + alto in one hand); Chopin Op. 28/4 | sections |
| `balance@6` | `control-6` one-hand 3-note option; Mendelssohn / Liszt sections | option + sections |
| `balance@7` | Chopin Op. 28/15, Mendelssohn Op. 19/1, Liszt Consolation 4 | sections |
| `balance@8` | Schubert D 899/3, Tchaikovsky *January*, Op. 13 ii; `control-25` shared | sections |

#### B3.8a Library check before the build (a prerequisite, not a guess)

The build's first task counts, per level, the PD sections whose import keeps **voice 1 / voice 2 in the upper staff** (B5.2) or a **left-staff melody** (B3.2), with ≥ 4 bars of a stable texture. A cell with fewer than 3 valid sections stays KNOWN_EMPTY-waived for its section steps, and its generated steps carry it (SPEC-PEDAL §5.4 pattern). The spec promises no section the library cannot supply. Chorales are not used for pedal (SPEC-PEDAL §5.3), but they are the core balance material at L5.

### B3.9 Sources

Trinity 2023 exercise groups (p.79 per LBC; p.27–30 per VAR: the page conflict is listed in §B9) and T8-S p.81 [V-LBC]; ABRSM p.17 [V-LBC]; Goebl 2001, JASA 110(1) [V-web abstract, VAR]; MEASUREMENT-AUDIT §8.3 [V-repo]; library [V-scan]; texture order [I].

### B3.10 Tests and sims

| # | File | Proves |
|---|---|---|
| B-B1 | `tests/balanceCells.test.ts` | `balance@1, 2, 5, 6, 7, 8` leave KNOWN_EMPTY only when the step or ≥ 3 valid sections exist (the §B3.8a count read from data, not asserted) |
| B-B2 | `tests/balanceMeasure.test.ts` | synthetic velocities: melody +10 over acc. passes `melodyOf`; everything loud (melody 90, acc. 88) fails; a one-hand texture splits by voice, never by pitch |
| B-B3 | `tests/balanceSections.test.ts` | a section without kept voices is refused; no generated step carries a non-figure melody (scan of generator ids) |
| B-B4 | sim `touchLadder.sim.test.ts` | an adversarial learner who plays the accompaniment silent (velocity 1–5): `melodyOf` passes (it is a real gap) but the notes check flags unplayed or inaudible notes as the existing `played` rule says; logged as a case for the review [I] |
| B-B5 | same sim | the ladder order: B5.2 never new before B5.1 has a clean take |

---

## B4. Touch · pedal → SPEC-PEDAL v1

Range, levels L0–L8 + beyond, the in-level ladder (P2.1–P8.2), the values (`legato`, `harmonic`, `half`, `dry`), conflicts, grading lines, variants and tests are in `SPEC-PEDAL.md` §2–§10. This file uses its §6.3 conflicts in §B5 and adds nothing to it.

---

## B5. Compatibility tables (the owner's emphasis)

**Cell legend:** ✓ combines (from the later of the two values' openings) · ✗ (why) never · △ Ln only from level n (of the item / credited sub-area, per VAR §3.2 and VL §2) · — not applicable. Load notes use VL §3.2: a pair with one new value costs **0.29 + 0.08 + 0.16 = 0.53** on priors (ρ̂ 0.59), a pair of mastered values **0.32** (ρ̂ 0.73); a triple with one new **0.77** (ρ̂ 0.46). "watch" = a coupling the sims check for a learned γ above the prior [I]. No pair has a measured cost yet (VL §6: costs are learned from takes; the Trinity ÷ ABRSM ratios are **not** an interaction cost, LBC §1).

### B5.1 Touch × Touch (incl. pedal, from SPEC-PEDAL §6.3)

| | loud | loud-shape | accent | artic | artic-shape | balance | pedal (down values) | pedal `dry` |
|---|---|---|---|---|---|---|---|---|
| **loud** | — | one axis (start level + shape) | ✓ | ✓ (T4-T pair) | ✓ | ✗ `levelOf` pools both hands; a level fails one hand's band | ✓ | ✓ |
| **loud-shape** | | — | ✓ (fit skips accents); △ L4 with cross-accents | ✓ (T7-T pair) | △ L7 (two gradients, ≥ 16 notes each; VAR allows T6, this spec's first step is L7) · watch | △ L5 (shape per hand, balance held) · watch | ✓ · watch (SPEC-PEDAL §6.4) | ✓ |
| **accent** | | | — | ✓ | ✓ | ✗ one emphasis slot | ✓; ✗ with `half` (a half change under an accent clouds it) | ✓ |
| **artic** | | | | — | ✗ one length slot | ✓ (`split` + `rh-over` a classic texture) · watch | ✗ the pedal hides note-off | ✓ (natural: `dry` makes length measurable) |
| **artic-shape** | | | | | — | ✓ △ L6 | ✗ same | ✓ △ L6 |
| **balance** | | | | | | — | ✓ (the pedal texture) | ✓ |

Value-level rules inside allowed pairs (VAR §3.3, kept): cresc never from f / ff, dim never from p / pp; hairpin starts p or mp; terraced starts f or mf; `staccatissimo` + `pp` refused below T6.

### B5.2 Touch × Time

| Touch axis ↓ / Time → | pulse: `click` thinned | `place` (ahead / behind) | `slow` | subdivision: `swing` | subdivision: rhythm material (`k-rhythm`, dotted, syncopation) | odd meters |
|---|---|---|---|---|---|---|
| **loud** | ✓ | ✓ | ✓ (VL §9.5) | ✓ | ✓ (time-family items: loudness ✓, VAR §7) | ✓ (Touch is the only partner class, LBC §4.7) |
| **loud-shape** | ✓; the span table holds in seconds at slow tempi | ✓ | ✓; at ♩40 a 1-bar span = 6 s, cap ≤ 2 bars at L0–4 (seconds cap) | ✓ | ✓ | ✓ (span counted in the meter's bars) |
| **accent** | ✓ | ✗ accents move onsets early; the placement mean is biased [I] | ✓ | ✓ `offbeats`, `beats-24` (the natural pair); cross-accents △ L5 (two rhythmic layers) · watch | ✗ beat-position values (the rhythm is the content, VAR §7); `group-first` ✓ | △ L6 `group-first` only (beat-position accents need a stable beat grid; groupings are the meter's own) [I] |
| **artic** | ✓ | ✓ | ✓ (sustain gaps measured, VL §9.4) | ✓ (swung staccato 8ths); r on swung pairs is read per note | ✓ | ✓ |
| **artic-shape** | ✓ | ✓ | ✓ | △ L6 (VAR §3.3) | ✗ irregular note values make r's trend a rhythm artefact [I] | ✗ same [I] |
| **balance** | ✓ | ✗ (as accent) | ✓ | ✓ (melody over a swung left hand) | ✓ | △ L6 [I] |

Time-feel rule (RCA, VL §4.3): a Touch value may be the new value beside a mastered Time value, never two new values at once.

### B5.3 Touch × Technique, Harmony, Comping, Solo, Improvisation

"On X" means the Touch axis is a variation on X's material (the R3 combination of LBC §3, crediting both).

| Touch axis ↓ / → | scales | arpeggios | fingers (five-finger, Hanon) | hands (`k-indep`) | build | connect (progressions) | comping | solo: left hand | solo: melody with chords | improv: lines | improv: vocabulary (licks) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **loud** | ✓ L0 | ✓ L0 | ✓ L0 | ✓, except on `ind-dyn` (its own per-hand levels: the score wins) | ✗ as an R3 partner (build is recall; LBC §4.9); practice ✓ | ✓ | ✓ | ✓ | ✓ | via VS `dyn-p` / `dyn-f` △ L2 (credits Improvisation) | ✓ (VAR §7) |
| **loud-shape** | ✓ L1 (one way), span table | ✓ L1 broken chords ≥ 2 oct; 1-oct arpeggio ✗ (4 notes) | ✓ L1 (≥ 6 notes) | ✓ | ✗ as above | ✓ L2 (≥ 6 chord onsets a direction) | △ L4 (a chorus-long shape; words) [I] | ✓ L2 · R3 partner (LBC §4.9) | ✓ L2 | VS `dyn-cresc` △ L3 | ✓ (≥ 6 notes) |
| **accent** | ✓ L0 | ✓ L1; cross-accents on triplet arpeggios △ L4 | ✓ L0 (Hanon groups: `group-first`) | ✗ on `ind-poly` (two rhythms per hand: accents would be a third layer) [I]; ✓ elsewhere | ✗ | `turn-top` / `turn-bottom` only (VAR §7) | ✗ beat-position accents (the comping rhythm is the content); ✓ none other | △ L2 metric values on the left-hand pattern (stride 1 & 3) [I] | ✗ beat-position values (the melody's rhythm is content) | VS `dyn-accent-off` △ L4 | ✓ |
| **artic** | ✓ L0 legato / L4 staccato one hand / L6 HT | ✓ L4 staccato | ✓ L0 | ✗ on `ind-touch` (it is already `split`); ✓ elsewhere; ✗ `split` × `hand-split` | ✗ | ✓ staccato chords; ✗ with a pedal value | ✓ short vs long stabs [I] | ✓ (detached stride chords) unless the pedal is on | ✓ `split` △ L4 (melody legato, chords detached) | ✗ v1 (no VS constraint; would need its own stage measure) [I] | ✓ |
| **artic-shape** | △ L5 one hand, L6 HT | △ L5 (≥ 9 notes a way: 3 octaves of arpeggio) | ✗ five-finger too short (< 9 a way); Hanon ✓ △ L5 | ✗ [I] | ✗ | ✗ chord streams have no single length line [I] | ✗ [I] | ✗ [I] | ✗ [I] | ✗ | ✗ licks too short [I] |
| **balance** | ✓ L1 HT (`rh-over` / `lh-over`) | ✓ L3 HT | ✓ L1 HT | ✓ (`ind-dyn` is balance's own step); ✗ with `hand-split` | ✗ double count (LBC §4.9); `top` practice ✓ L3 | ✓ `top` L3 · R3 partner | ✓ `top` L3 (the voicing's top note) | ✓ `rh-over` · R3 partner | ✓ `rh-over` L2 · R3 partner | ✗ (VS leaves voicing out) | — (single line) |

### B5.4 Touch × Reading, Pieces, By ear

| Touch axis | Reading (sight-reading) | Pieces: Repertoire runs | Pieces: variants on a learned piece | By ear |
|---|---|---|---|---|
| **loud** | ✗ as an axis (VAR §7: reading is never varied); the written levels are graded from L4 on MIDI (LBC R5, mark kinds k_SR) | ✗ never varied; written marks graded from L4 (REP §7) | ✓ (V-cresc4 start level, V-echo) | ✗ (would grade Touch inside By ear, LBC §4.10) |
| **loud-shape** | as loud (written hairpins: `hair`, M2) | as loud | ✓ V-cresc4 (span table), V-echo, V-arch (new, L4) | ✗ |
| **accent** | as loud (written accents) | as loud | ✓ V-acc; V-sfz (new, L4) | ✗ |
| **artic** | as loud (written staccato and slurs; tenuto drawn only) | as loud | ✓ V-stac, V-leg; V-split (new, L4); ✗ with V-ped | ✗ |
| **artic-shape** | ✗ | ✗ | ✗ (no source for a length gradient on a piece; the composer's articulation is the piece) [I] | ✗ |
| **balance** | ✗ as an axis; not a mark kind (no notation) | the piece model's melody measure where it exists | ✓ V-bal | ✗ |

### B5.5 Counts against the caps

Every ✓ above is still subject to K (VL §4.1, by the weakest area), the budget B = 0.80 with μ (VL §4.2), the one-new rule (VL §4.3) and the material rules (VAR §7, §B1.1a). Examples:
- Technique L6 + Touch · dynamics L1 on a scale at 75 % of target: K(1) = 1, so one Touch value from L0–L1, alone (VL §4.5).
- Touch L7 learner, mastered `staccato` + new `hairpin` HT on a 4-octave scale at target: 0.53 ≤ 0.80 ✓ (the T7-T pair).
- L8: `ff`/`pp` terraced (new) + mastered `staccato` + mastered `click 24`: 0.77 ✓, k = 2 from two other slots (LBC §2.2).

---

## B6. What this spec does not change

Item pass, RECORD_MIN, RECORD_SHARE, the 3-records ladder, the per-axis met rules of LBC §6A.1, every `need` constant in touch.ts, VAR §2.10 openings (the ladders order values inside a level; none moves to another level), `SUB_AREAS.first`, the frozen piece-learned rule, levels never fall. New numbers (AM's percentile distances, the slur-pair release, the span-in-seconds log, the dim range, the gap to the loudest inner note) are **logged only** for the 2027-01-08 review (memory `pass-rule-freeze`).

**Learner-facing delta of what is built:** every Touch level L0–L8 has ordered steps; a MIDI learner meets one new Touch value at a time in a known order; balance has content at every gating level (generated steps at L1–L3, L6; PD sections L1–L8 where the §B3.8a check finds ≥ 3); `artic-shape` continues to L8. **Cost** ≈ 22 agent-hours (§B7). **Safety net:** levels never fall; waived empty cells are not required; the promotion round.

## B7. Build chunks (agent-hours, padded)

| # | Chunk | Hours |
|---|---|---|
| 1 | `expr.ts` order field + the gate in the selector (§B0.2) + B-D1 | 4 |
| 2 | span table as the one material rule for `loud-shape` (incl. the notation switch in the shared renderer) + B-D2 | 4 |
| 3 | new steps control-22, -23, -24, -25, -26, -27, -28 (+ options of control-6, -15) in all 12 keys + tiers + cells tests | 6 |
| 4 | `lengthShapeOf` two-way / contrary per hand + B-A2 | 2 |
| 5 | library check §B3.8a + section sets for balance / arch + B-B1, B-B3 | 4 |
| 6 | lines (en / he) for every value + B-D6; sims | 2 |

## B8. Owner questions (each with a default) — answered 2026-12-14: the owner approved every default

1. **Is the in-level order a hard gate or a preference?** Default: a hard gate for the **new** value only (one clean take at the start tempo opens the next in its track); mastered values are free, and tracks interleave by score.
   - עברית: האם הסדר בתוך הרמה מחייב? ברירת מחדל: כן, רק לערך החדש.
2. **Balance material:** generated steps use only the app's existing technical figures as the louder line, and every real melody is a public-domain library section (no generated tune). Default: yes, as in SPEC-PEDAL.
   - עברית: איזון רק עם תבניות טכניות ויצירות בנחלת הכלל, בלי מנגינות שהלחנו? ברירת מחדל: כן.
3. **Reordering from data:** at the 2027-01-08 review, swap two neighbouring values in a ladder when the earlier one's first-take success is ≥ 0.15 below the later one's on the calibration accounts. Default: proposed at the review, applied only on your OK.
   - עברית: לשנות את סדר הצעדים לפי הנתונים בסקירה של <bdi>2027-01-08</bdi>? ברירת מחדל: רק באישורך.

## B9. Amendments wanted in other specs (not applied here)

| Spec | Amendment |
|---|---|
| SPECS-INDEX | add `piano-depth/B-touch.md` under SPEC-PIANO-DEPTH group B |
| SPEC-PIANO-DEPTH | mark group B drafted |
| VAR §2.2 / §7 | the span table (§B1.1a) as the material rule of every `loud-shape` value; the notation switch (hairpin ≤ 3 bars, words beyond) in the one renderer |
| VAR §2.5, §2.10 | `artic-shape` gains scopes and values: HT (L6), two-way `swell` (L7), contrary hands (L8) |
| VAR §2.6, §2.10 | `balance` scopes: held bass L1, moving bass L2, chorale soprano L5, one-hand melody L6, shaped melody over a soft inner note L7; `layers` beyond L8 |
| VAR §4, VL §4.3 | the in-level gate (§B0.2): the new value of a track is its first unmastered value |
| LBC §4.1 | L2 "over a ≥ 4-bar line" → "over a 3–4 bar line (words at 4)"; L3 short HT hairpins; L8 content ids |
| LBC §4.2 | L2 two-note slurs and ties; L3 slur + staccato groups; L6–L8 `artic-shape` scopes |
| LBC §4.3 | the texture rows of §B3.2 (L2 moving bass, L5 chorale one-hand, L7 shaped melody over a soft inner note) |
| LBC §6.2 | variants V-arch, V-sfz, V-split (and V-to-stac explicitly not offered) |
| LBC §8 M3 | re-tiers: control-2 → 5; control-3 `even-ff` → 5; control-4 one-hand → 2; control-13 one-hand → 3; control-15 terraced → 2; k-indep-7 → 1 |
| AM §3.7 | state the code's velocity needs (M1) as the rule; the percentile numbers become logged review targets |
| MEASUREMENT / touch.ts doc | M2: `shapeOf` and `hair` as one function with two named parameter sets (asked shape / written inflection), no value change |
| subAreaLevels.ts KNOWN_EMPTY notes | each Touch cell points to its fill step in this file |
| VAR §2.10 / LBC §4.3 | resolve the Trinity exercise-group page (p.79 vs p.27–30) against the syllabus PDF |
