# SPEC — The tempo arc: one difficulty function over tempo, built on note density and complexity (v1.1, 2026-12-15)

Doc status: draft — v1.1 fixes red-team round 2 (N1: `snapNear` keeps ♩36, so sim S5 is τ 1.67 s; N2: one combination-start rule, never below min(trough, expected), in §5.5, §9 and Q4) and adds §5.7's one source with the merged `levelReq.ts` (F(L) = `COMBO_NPS`, the duplicate arpeggio factor removed, `slowGrade` read by τ); v1, the owner's request of 2026-12-14 (tempo difficulty is note density × complexity, not BPM; one U-shaped arc: too slow is hard, a comfortable middle, too fast is hard): an audit of every tempo rule in the engine (unit, complexity inputs, one scale or ad hoc); the effective event rate and the timed gap; the arc D(b) with a slow and a fast branch, per-learner and per-material calibration; every tempo rule re-expressed through it; migration with the fast side unchanged by construction and every pass-affecting change in shadow; prototype sims; spec-check red-team round 1 applied (9 blockers fixed: share steps, the Phase 1 identity, κ double count, per-instrument anchors, trough clamp, combination start, no rise after a miss, swing numbers, slow grid on marks and the R4 pool check); docs only, 4 owner questions (2026-12-15)

Docs only. This spec changes no app code.

**Build status (2026-12-15, owner-approved Q1–Q4, shadow first).** Phase 0 (`drills/tempoArc.ts`), Phase 1 (`stepCap` a thin call into `arcShareAt`, byte-identical; `levelReq.ts` reads `tierBounds` `ARPEGGIO_FACTOR`) and Phase 2 (the shadow) are built. Phase 3 (Q4) and the Q2 / Q3 rules run in shadow only, inside the Phase 2 log. The log is `d.arc` on every drill row of `toneturn_take_details` (the background detail upload, `cloud/calibUpload.ts`); the 2027-01-08 review reads it there. Fields: `npb`, `nb` (n̄), `k` / `ks` (κ and its source), `g`, `nu0`, `h`, `hs`, `D`, `Df`, `Ds`, `br`, `tau`, `bs` (trough, clamped), `next` {`today`, `arc`, `share` [today, arc]}, `mU` (the 120 % margin in units), `warm` [today, arc], `slow` {`today`, `arc`} (Q2), `swing` {`v`, `today`, `arc`, `inT`, `inA`} (Q3), `start` {`today`, `arc`, `exp`, `bs`} (Q4, the combination's first take; 0 = untimed). Phases 4–5 wait for the shadow numbers.

## תקציר בעברית

- **מה הבעלים ביקש.** קושי של מהירות הוא צפיפות תווים כפול מורכבות, לא ♩. ♩60 בשמיניות, שש-עשריות וקישוטים עם ידיים עצמאיות קשה. ♩60 ברבעים עם ידיים פשוטות קל. ובנוסף: עקומה אחת. איטי מדי קשה כי הוא איטי, באמצע נוח, מהיר מדי קשה.
- **מה מצאנו.** הצעד למעלה, הירידה אחרי טעות והאתגר כבר יושבים על סקאלה אחת של תווים לשנייה (`stepCap`). אבל רק הצפיפות נכנסת, בלי מורכבות. הרצפה האיטית, רצפת הסווינג, נקודת הפתיחה של צירוף וסולם המהירויות של היצירה הם כללים נפרדים ב-♩ או באחוזים. הרצפה האיטית עיוורת לחומר: טייק "איטי" ב-♩60 בשש-עשריות הוא רבע שנייה בין תווים, כלומר בכלל לא איטי.
- **ההצעה.** פונקציה אחת D(b): ענף מהיר לפי קצב האירועים האפקטיבי (צפיפות × מורכבות, יחסית לתקרה של הלומד), ועוד ענף איטי לפי הזמן שצריך להחזיק בין אירועים (יחסית לגבול האיטי של הלומד). כל הכללים עוברים דרכה. הצעד בסולם = צעד קושי שווה, לא אחוז קבוע.
- **מה לא משתנה.** כללי המעבר קפואים. כל שינוי שמשפיע על עבר/לא עבר רץ קודם בצל, עם מספרים. מזהי רמות ופריטים לא משתנים. בצד המהיר, כשהמורכבות 1 והלומד ממוצע, הנוסחה נותנת בדיוק את הצעדים של היום.

## 0. Summary

- **Owner, 2026-12-14** (memories `tempo-is-density`, `tempo-step-inputs`): tempo difficulty = note density × material complexity. A bare ♩ means nothing. He also wants ONE arc: slow is hard because it is slow, there is a comfortable trough, fast is hard because it is fast.
- **The audit (§1)** found one continuous scale already: `stepCap(nps)` feeds the up-step, the miss drop and the challenge size. Its only material input is notes per beat (`notesPerBeat`, the busier hand's median gap). Hands, chords, leaps, ornaments and reading enter only through the piece model's λ (challenge only) and the arpeggio/octave factors (level targets only). The slow floor, the swing floor, the combination start, the piece ladder's shares and the safety floors are separate rules in ♩ or in % of a target. Two slow bounds (1.7 s per beat for pacing, a 2.0 s median gap for piece credit) share no rule.
- **The arc (§3), in one line:**
  **D(b) = (κ·n̄·b/60 ÷ (ν₀·h))^α ÷ (α·s₀) + (g·60/b ÷ (τ₀·hₛ))^γ ÷ (γ·s₀)**, with α = 1.16, s₀ = 0.2, ν₀ = 2 nps (today's `stepCap` constants), γ = 3, τ₀ = 0.95 s. Here κ is the complexity factor, n̄ the density in notes per beat, g the timed gap in beats, and h, hₛ the learner's fast and slow headroom.
- **One unit:** one unit of D = one full climb step. Every rule becomes "move k units along the arc". The ladder's steps are equal-difficulty steps by construction.
- **Migration (§6):** Phase 1 is a refactor with byte-identical goldens. It applies only the fast term, with κ = h = 1, today's `notesPerBeat` and ν₀ = 2 on every instrument. Under those settings, the arc's step share and miss drop are today's `stepCap` and `missShare` exactly.
  - Every other change runs in shadow first, and the fast-side pacing changes go live only on Q1: the slow term in the step, κ, h, unit-based starts and warm-ups.
  - Pass rules stay frozen.
  - No existing level, item or record id changes.

## 1. Audit: every place the engine judges or steps tempo

Paths are under `src/engine/`. "Pass" means the rule sets or feeds a pass/fail threshold (frozen). "Pacing" means it only chooses the next tempo.

| # | Rule (file, name) | Numbers | Unit | Material complexity read | One scale or ad hoc | Pass or pacing |
|---|---|---|---|---|---|---|
| A1 | Tempo ladder / clean climb: `drills/tempoRule.ts` `stepCap`, `upNps`, `tempoStep`; `drills/keyCoach.ts` `gradedUp` | `stepCap = clamp(0.2·(2/nps)^1.16, 0.035, 0.2)`; brakes `NEAR_EDGE` 0.1, `NEAR_DAMP` 0.5, `TODAY_CLIMB` 1.25, `TODAY_DAMP` 0.6, `CATCH_UP` 0.85; snapped to `MAELZEL` | nps, snapped to ♩ | density only (`npsOf = bpm/60 · notesPerBeat`, `drills/analyze.ts`) | **the one continuous scale** (fast side only) | pacing |
| A2 | Challenge step: `challenge.ts` `chalMaterial`, `chalSize` | `dM = ln(1 + 1.6·stepCap(ν_eff) + 0.04)`, `ν_eff = nps·7/CHAL_NPS_REF·(1 + η·λ/8)`; `CHAL_NPS_REF` piano 7, guitar 5.5, bass 4.5; `CHAL_CAP` 1.2 | ln ratio | density + instrument + piece λ (tempo-free D from `piece/pieceDifficulty.ts`) | the A1 scale, with its own ad hoc complexity term | pacing |
| A3 | Miss drop (memory `miss-drop-by-severity`): `tempoRule.ts` `missShare`, `afterMiss`, `dropNps`, `missBpm` | `min(0.05, stepCap/2)`; grades hold / one / two / reset; `MIN_BPM` 30 | share of tempo | density only | the A1 scale | pacing (the verdict behind it is pass-side) |
| A4 | Slow floor: `drills/load.ts` `SLOW_FLOOR`, `slowFloor`, `slowNext`, `SLOW_GRID`, `SLOW_MAX_IBI`; RST table | L3 ♩60, L4–5 ♩50, L6 ♩40, L7–8 ♩40 (ballad ♩36); beat ≤ 1.7 s | ♩ (beat interval) | **none** (a ballad flag only) | **separate rule** | slow record (LBC R4 makes it a Time pass condition; not built yet, SPEC-TIME-DEPTH §1) |
| A5 | Drop floor: `tempoRule.ts` `musicalFloor`, `FLOOR_NPS` 2, `FLOOR_MAX_SHARE` 0.8, `passageNoteValue` | `min(0.8·target, 2 nps in ♩)` | nps | density (common note value) | a separate constant, above the arc's population trough (§3.4) | pacing |
| A6 | Combination start: `drills/load.ts` `comboStart`, `COMBO_START` 0.8; `drills/expr.ts` `OWNER_DEFAULTS.startBand` [0.35, 0.75] | `s₀ = clamp(0.8·ρ·base, 0.35·base, 0.75·base)`, `ρ = e^(−L)` | share of the base ♩ | the axis load L (ln units); `materialLoad` is computed but not used here | ratio on the base; the 35–75 % band is ad hoc | pacing |
| A7 | Swing floor: `drills/expr.ts` `SWING_FLOOR_BPM` 60, `SWING_BPM` | light ♩60–260, triplet ♩60–160, heavy ♩60–120 | ♩ | none | **separate fixed bands** (their short-note gaps are 92, 124 and 140 ms at the tops: no common rule) | eligibility |
| A8 | Level fast targets (LBC §2.3): `drills/tierBounds.ts` `PIANO_GRADE_NPS`, `ARPEGGIO_FACTOR` 0.78, `OCTAVE_FACTOR` 0.63; `drills/stages.ts` `benchNps`, `targetNps`; `drills/targetTempo.ts` `DEFAULT_TARGET_FACTOR` 1.25 | F(L) table in nps; textured material `target(m)·F(L)/BENCH(m)` | nps | density + two class factors (arpeggio, octave) | continuous in nps | **pass** |
| A9 | Piece-coach rungs: `piece/bps.ts` `BPS_TUNED` (`entry` 0.55, `eOpen` ln 0.62, `uFloor` ln 0.4, `ORN_START` 0.75, `ORN_STEADY` 0.9); `piece/drillLink.ts` `LINK_START` 0.8; `piece/stages.ts` `FREE_START` 0.87, `FREE_NEAR_TARGET` 0.9 | shares of the piece target, in ln u | % of target | the u-ladder: none; steps and drops reuse A1/A3; the piece model D(u) has features but the ladder does not read them | **two layers** | pacing, except `FREE_*` and the passing bar (pass) |
| A10 | Piece credit floors: `piece/pieceDifficulty.ts` `FLOORS`, `GAP_MAX_S` 2.0, `FLOOR_CAP` 0.75 | no credit below a share of target or a 2.0 s median gap | % of target, s | yes (5 components) | credit, not difficulty; its slow limit (2.0 s) differs from A4's (1.7 s) | pass-side (credit) |
| A11 | nps / tempo bands: `drills/analyze.ts` `tempoBand` (borders 2.7, 3.5, 4.5, 5.5, 6.5, 8 nps), `thresholds` (sd 30/25/20 ms) | timing tolerance by nps band, **in fixed ms** | nps → ms | density only | one scale, but the tolerance does not grow with the gap (this is *why* slow is hard for the grader, §3.3) | **pass** |
| A12 | Reading: `measure/readingTier.ts` `creditedReadingTier`, `measure/readingRef.ts` `READING_NPS_REF` | `tier − log₂(ref/nps)` | nps (log) | onsets per beat over staves | its own nps scale | pass-side (credit) |
| A13 | Cold-margin pass: `drills/ladder.ts` `MARGIN_SHARE` 1.2 | clean at ≥ 120 % of target | ♩ ratio | none | flat % | **pass, frozen** |
| A14 | Session start / warm-up / variation: `stages.ts` `COMFORT` 0.9, `FRESH_NPS` 1.0, `PROBE_NPS` 1.5, `MAX_JUMP` 1.1; `tempoRule.ts` `WARM_SHARE` 0.8, `VARY_SHARE` 0.85; `drills/reached.ts` decay | shares and nps | % and nps | density only | flat % on the A1 scale | pacing |
| A15 | Fingering ladder: `fingering/fingerLadder.ts` `effectiveNps`, `snapNps` | ±1 Maelzel mark | nps | pause beats | own | pacing |

**Per-learner inputs today:** `mastery/learnerRate.ts` `stepMul` 1–1.15 (up only); challenge `chalMem.beta`; `drills/load.ts` `learnLoad` (ρ, γ with `SHRINK_N0` 3); `comboCeil`; `reachedOf` (best clean, decayed); `stages.ts` `comfortNps`, `bestCleanNps`.

**Which rules use BPM blindly (the owner's suspicion, confirmed in part):**
1. **The slow floor (A4).** It is in ♩ and reads no note value. A Level-3 slow take "at ♩60" on a 16th-note scale has 0.25 s between notes, which is not slow at all. On half notes the gap is 2.0 s, beyond Repp's 1.8 s limit. The same ♩ is three different tasks.
2. **The swing bounds (A7):** fixed ♩ bands per kind.
3. **The combination start (A6):** a flat 0.8 and a 35–75 % band. The prototype (§7, sim 5) shows it can put a quarter-note combination at ♩36 (1.67 s per note, `snapNear` keeps whole ♩ under ♩40), deep on the slow side, with no slow axis chosen.
4. **The piece ladder's shares (A9)**, the warm-up/variation shares (A14) and the cold margin (A13): flat % of a ♩.
5. **Complexity is missing even where density is present.** A1 and A3 read notes per beat only. Hands, chords, leaps, ornaments and reading enter the challenge (λ) and two level-target classes, and nowhere else.
6. **Two slow bounds with no shared rule:**
   - a beat interval of 1.7 s (A4, a pacing bound);
   - an onset-gap credit floor of 2.0 s (A10, a credit rule).

   They measure different things. Unifying them would change credit, so §2.3 only logs the difference in shadow.

**Other `stepCap` consumers** (the red team, round 1):
- `drills/stages.ts:315` `upLimit`;
- `challenge.ts:418` and `:702`;
- the cap in `drills/keyCoach.ts` `gradedUp`.

Phase 1 routes all of them through the same identity call.

## 2. The base variable: effective event rate and timed gap

All quantities are tempo-free properties of the material M, except b (♩, beats per minute).

### 2.1 Density n̄(M): notes per beat of the densest sustained span

- Cut M into one-bar windows (hop half a bar). In each window, count the onsets per beat of the busier hand. A chord in one hand counts as one onset. Written ornament notes count at their realised positions.
- **n̄ = the 80th percentile over windows.** This is the same percentile as the piece model (`pieceDifficulty.ts` `p80`), so a single ornament or a lone fast bar does not set the rate.
- **For a uniform drill, n̄ equals today's `notesPerBeat`** (1 / the busier hand's median gap).
  - On mixed-rhythm drills the two differ. So Phases 1–4 keep `notesPerBeat`, and n̄ enters only in Phase 5.
  - Phase 2 logs every drill whose n̄ ≠ `notesPerBeat` (sim M1).
- **Raw rate:** ν = n̄ · b / 60 (notes per second).

### 2.2 Complexity κ(M): one multiplicative factor, log-additive

ln κ = Σᵢ wᵢ · xᵢ. Each xᵢ is a tempo-free feature in 0…1 (most already exist in `windowFeatures`). It is taken over the same windows as n̄, at the window that sets n̄.

| i | Feature xᵢ | Weight wᵢ (v1) | Source |
|---|---|---|---|
| leap | mean over same-hand intervals of min(1, max(0, \|interval\| − 2) / 12) | 1.49, fitted so a root-position arpeggio (x = 0.167) gets κ = 1/0.78 | **sourced anchor:** `ARPEGGIO_FACTOR` 0.78, which is ABRSM's arpeggio ÷ scale speed; the curve between anchors is [I] |
| chord | mean (notes per hand onset − 1), capped at 1 | 0.23 | **sourced anchor:** `OCTAVE_FACTOR` 0.63 (ABRSM octaves ÷ scales) gives ln(1/0.63) = 0.46 for chord + stretch together; the even split is [I] |
| stretch | share of onsets with a hand span ≥ 10 semitones (`FreeFeatures.stretch`) | 0.23 | as above |
| hands | rhythmic independence (`FreeFeatures.diverge`: the share of onsets where the hands do not move together) | 0.30 | [I] **guess**. Anchor for zero: ABRSM sets the same speed hands together as hands separately, in similar and contrary motion, so parallel or contrary motion with the same rhythm adds 0 [sourced]. |
| orn | ornament notes ÷ all notes in the window | 0.10 (the notes already count in n̄; this is execution precision only) | [I] **guess** |
| read | 1 on first contact or in reading mode, 0 once learned (SPEC-REPERTOIRE-READING freshness) | ln(the item's nps **at its target tempo** ÷ `READING_NPS_REF`[tier]). It is evaluated once per item, so κ stays tempo-free. | sourced through the reading table (ABRSM sight-reading speeds, SPEC-REPERTOIRE-READING §3.3) |

- **Tagged classes keep today's factors exactly.** When `materialOf` (`drills/expr.ts`) tags material as arpeggio or octave, κ is that instrument's factor from `drills/tierBounds.ts`, not the features:
  - piano: arpeggio 0.78, octave 0.63;
  - guitar: arpeggio 0.8, octave 1;
  - bass: arpeggio 1, octave 1.

  That covers sweeps and b-chord tags too. The features (leap, chord, stretch) apply only to untagged material, and their weights are fitted per instrument (§4.2). So no tagged level target moves.
- **Instrument:** ν₀ per instrument = 2 · `CHAL_NPS_REF`[inst] / 7, which gives piano 2.0, guitar 1.57 and bass 1.29 nps. These are the existing constants. Drums use the piano's value until the e-kit calibration [I]. Voice is in §5.
- **Effective event rate:** ν_e = κ · ν. Its inverse, the **effective IOI**, is τ_e = 1/ν_e.

### 2.3 The timed gap g(M): what the slow side is about

- **Slow is hard because of the time the player must hold with no event to lean on** [E: Repp 2005, Weber growth of timing variability with the interval; prediction fails above about 1.8 s].
- **Events** are the onsets of both hands **and** the audible clicks, merged into one stream.
- **g = the 80th percentile, over windows, of each window's median gap between consecutive events, in beats.** This is the sparse side, mirroring n̄.
  - **Rests count:** a rest is time that must be held.
  - **Fermatas and free-time bars are left out:** they are untimed.
  - **A piece with tempo changes** gets n̄, g and D per section, at that section's written tempo. Each rule reads the section it serves.
  - **Pieces with both runs and long holds:** D is taken per window, and the piece's D(b) is the p80 over windows, as `pieceD` does. A run window and a held-chord window are not merged into one fictional window.
  - **Clamp:** every rule that reads the trough b* clamps it to ≤ 0.8 × the target (`FLOOR_MAX_SHARE`), so a trough never lands above a piece's target.
- **The timed gap at tempo b** is τ = g · 60 / b seconds.
- **Domain bound:** the beat (click or felt) interval stays ≤ `SLOW_MAX_IBI` 1.7 s [E Repp, kept from VL §9.3]. Beyond it, takes are reactions, not predictions, and the arc is undefined there.
- **`GAP_MAX_S` 2.0 (A10) is not changed.** It is a credit floor on the median onset gap. Phase 2 logs where it and the arc's τ disagree, as input for SPEC-REPERTOIRE-READING; any change there is a credit change and the owner's call.

**Example.** Take ♩60 quarter notes with every beat clicked. g = 1 and τ = 1.0 s. The same scale in 16ths gives g = 0.25 and τ = 0.25 s.

## 3. The arc

### 3.1 The function

With y = ln b:

- **D(b) = D_f(b) + D_s(b)**
- **D_f = (ν_e / (ν₀·h))^α / (α·s₀)**, the fast branch: rising, convex in y.
- **D_s = (τ / (τ₀·hₛ))^γ / (γ·s₀)**, the slow branch: falling, convex in y.

| Parameter | Value | Reason |
|---|---|---|
| s₀ | 0.2 | the largest step, today's `stepCap` top (owner 2026-11-27: "clean at 60 - up 20 %") |
| ν₀ | 2 nps (× instrument, §2.2) | today's `stepCap` pivot |
| α | 1.16 | today's `stepCap` exponent |
| γ | 3 | **[I] guess, calibration range 2–3.** It follows from two chosen anchors (the τ₀ row): γ = ln(0.10/0.035) / ln(1.7/1.2) = 3.0. That is circular in the sense that both anchors are judgement. The evidence gives the floor of the range: variability is roughly proportional to the interval up to about 2 s (Repp 2005, RST), which with the grader's fixed-ms tolerance (A11) means γ = 2. It rises faster beyond 2 s. At γ = 2 (τ₀ = 0.849 s), ♩60 quarters (D 5.40) come out harder than ♩60 8ths (D 5.18); at γ = 3 the order flips (3.86 vs 4.55). The data decides (§4.2). |
| τ₀ | 0.952 s | [I] the anchors: the slow step is 10 % at the 1.2 s gap, where RST's table first shows subdivision (L4–5), and 3.5 % (`stepCap`'s floor, the ladder's finest step) at the 1.7 s domain edge |
| h, hₛ | 1 by default | the learner's headroom (§4.1) |

**One unit of D = one full climb step.** The step at b is the tempo **share** 1/|D′(y)|, with b′ = b·(1 + share), as `stepCap` is today. It is clamped to 0.035–0.2. Moving 1 unit is one perfect-take step at that point. The unit is a step count, so differences in D are meaningful, and ratios of D are not used anywhere.

### 3.2 Proof that it is a U

- D_f = A·e^(α·y) with A > 0, and D_s = B·e^(−γ·y) with B > 0. Both are strictly convex in y, so D is strictly convex.
- D′(y) = α·D_f − γ·D_s is strictly increasing, with exactly one zero, at y*.
- So D falls strictly for b < b* (the slow branch) and rises strictly for b > b* (the fast branch). The arc is monotonic on each branch for every material and every h, hₛ > 0. Sim S2 (§7) checks this numerically.

### 3.3 Why the slow branch is real, not just a feeling

- The grader's timing tolerance is a fixed sd in ms per nps band (A11: 30 ms below 3.5 nps, bands T1–T2).
- **Slow records are the exception:** VL §9.4 judges them with an onset window relative to the beat. For them, proportional (Weber) growth costs nothing, and the slow branch rests only on the faster-than-proportional rise and the reaction regime near 1.8 s. That is why hₛ and γ are calibrated on slow-record takes separately (§4.2).
- A human's timing spread grows with the gap: about 3–5 % of the interval (Weber, Repp 2005).
- At τ = 1.0 s that is 30–50 ms, already at the tolerance. At 1.5 s it is 45–75 ms.
- So, at a fixed tolerance, a slow take is harder to pass clean, measurably. The arc's slow branch is the same physics the grader already applies. Nothing about the grader changes here: A11 is frozen.

### 3.4 The trough

- D′ = 0 gives the comfortable tempo b*.
- **Population default (κ = h = hₛ = 1):** the trough sits at an effective event gap of about 0.8 s. That is quarters at ♩75, 8ths at ♩38. It is inside London's felt-beat range (0.2–1.5 s) and slower than his preferred 0.5–0.7 s, because ν₀ = 2 nps is a near-beginner's rate.
- **A stronger learner** (h = 1.28) moves the trough up: quarters ♩81, 8ths ♩40.
- The trough is "least tempo difficulty". It is **not** a target. Targets come from the level (F(L)) or the piece.
- **`musicalFloor`** (A5: drops never go below 2 nps, capped at 0.8 × target) sits *above* the population trough (about 1.3 nps): for 8ths, ♩60 vs ♩38.
  - It is kept as it is. A drop already never reaches the slow branch on dense material.
  - On 16ths the trough (♩19) lies below `MIN_BPM` 30 and `MAELZEL`'s ♩40, so it can never bind there.
  - Phase 2 logs, for each drop, whether it ended on the slow branch (only possible on sparse material).

### 3.5 The same ♩60, different material (the owner's example)

From the prototype (§7, sim S1), with h = hₛ = 1:

| Material at ♩60 | n̄ | κ | ν_e (nps) | τ (s) | D_f | D_s | **D** | Where |
|---|---|---|---|---|---|---|---|---|
| quarters, simple hands | 1 | 1.00 | 1.00 | 1.00 | 1.93 | 1.93 | **3.86** | slow branch, 0.37 above its trough (♩75) |
| 8ths scale | 2 | 1.00 | 2.00 | 0.50 | 4.31 | 0.24 | **4.55** | fast branch, just past the trough (♩38) |
| 16th arpeggio | 4 | 1.28 | 5.13 | 0.25 | 12.85 | 0.03 | **12.88** | fast branch |
| 16ths + ornaments, independent hands (x_hands 0.8, x_orn 0.5) | 4.5 | 1.34 | 6.01 | 0.25 | 15.46 | 0.03 | **15.49** | fast branch, about 11 steps up |

- At ♩60, the 16th piece is **11.6 steps harder** than the quarter piece.
- The quarter piece at ♩60 sits on the *slow* side of its own comfort.
- The last row's g stays 0.25: the ornament notes are shorter, but the median gap is still the 16th.
- These numbers use γ = 3. At γ = 2 the gap is still 10 steps.

## 4. Calibration

### 4.1 Per learner (the learning-rate plan, memory `learning-rate-plan`)

- **h (fast headroom), per learner × instrument × material class.**
  - The classes are: single line, arpeggio/leaps, double notes/octaves, chords/voicings, two-hand independent, piece.
  - h = C_meas ÷ C_pop. C_meas is the learner's best clean ν_e in that class (`reachedOf`, with its idle decay). C_pop is the class's population ceiling at the learner's working level: F(L+1) × the class's κ.
  - **Shrinkage:** ln h = n·ln(C_meas/C_pop) / (n + n₀), with n₀ = 3 sessions (`SHRINK_N0`, the same as `learnLoad`).
  - **At L8**, F(L+1) is `PIANO_DIPLOMA_NPS` 7.0 (and the guitar and bass top rows).
  - **For a class with no population F** (chords, independent hands, pieces, drums), h = 1 until such a reference exists. The learner's data is logged but not used.
  - **Bounds:** h stays within 0.67–1.28. The numbers are borrowed from `PACE_MIN` / `PACE_MAX`, which bound a pace multiplier, not a ceiling ratio, so they are [I] **guess** here. h may rise at most +0.05 a week and falls at once (the learning-rate plan's asymmetry).
  - **Stacking:** h × `stepMul` × quality stays under `upNps`'s existing 0.22 cap.
- **hₛ (slow headroom):** the same rule, on the learner's longest clean timed gap τ in slow takes. hₛ = τ_meas ÷ τ_S(L), where τ_S(L) is the level's slow gap (§5.4). Same shrinkage and bounds. Until slow records exist (they are not built, TIME-DEPTH §1), hₛ = 1.
- **The learning rate itself** keeps acting as today, through `stepMul` (0.85–1.15 by the plan; 1–1.15 built). It multiplies the unit, so a step is `stepMul` units. It never changes D, so it never changes a pass.
- **The effect of h:** a learner whose measured ceiling is above the population's for their level gets larger steps at the same ν_e. At 6 nps plain the step is 7.4 % at h = 1.28, 5.6 % at h = 1 and 3.5 % at h = 0.67. This is the owner's "never hold back an advanced player" (memory `heart-of-the-app`) made continuous.

### 4.2 Per material

- **κ weights (§2.2):** fit on the calibration accounts' reached tempi.
  - Every learner has one underlying speed. So for each learner, ln(C_meas,class) − ln κ(class) should be the same across classes.
  - Minimise its across-class variance over the owner's two accounts (memory `calibration-accounts`), keeping the tagged-class factors (§2.2) fixed as constraints.
  - Report the fit before any weight moves off its v1 value.
  - **Identifiability.** κ is fitted first, from between-class *ratios* only, and then frozen. h is estimated after, against the frozen κ. The two calibration accounts are one person, so the κ fit carries that person's profile until beta data arrives. This is flagged in the report.
- **ν₀ per instrument:** from `CHAL_NPS_REF` (§2.2). Drums and voice: see §5.
- **γ, τ₀:** re-fit from the first 4 weeks of slow-record takes. Target: the observed clean share per slow grid step should be flat (equal difficulty ⇒ equal success). Until then, use the v1 anchors.
- **Piece model consistency:** the piece model's tempo-dependent term T_P(u) (runs, rep, orn, leap rates) is the piece-specific shape of D_f. For pieces, κ is taken from the same `windowFeatures`, so there is one feature extractor. T_P stays the credit model (pass-side, frozen). D is the pacing model.

## 5. Uses: every tempo rule through the one function

Notation: "move k units" means the tempo b′ with D(b′) = D(b) ± k along the arc, on the branch named. Then snap to `MAELZEL` (or the slow grid), at least one mark.

### 5.1 Ladder / clean climb (A1)

- **Up-step share** = clamp(1 / D′(y), 0.035, 0.2) when D′ > 0. On the slow branch (D′ ≤ 0), the share is 0.2: climbing toward the trough makes the take easier, so the largest step applies.
- **Brakes:** quality (`stepQuality`), `stepMul` and the existing brakes (`NEAR_EDGE`, `TODAY_*`, `CATCH_UP`) multiply the unit, as today.
- **Equal difficulty:** each clean step is ΔD ≈ 1 by construction. Sim S3: ΔD = 1.00–1.03, except the first step on 8ths (0.91), where the 20 % cap binds near the trough.
- **The ladder's steps are no longer equal BPM %:**
  - 8ths ♩60 → 72 → 84.5 → 96: +20 %, +17.4 %, +13.9 %. Today: 20 %, 16.2 %, 13.4 %. The difference is the slow term in D′.
  - 16ths + ornaments ♩60 → 63.4 → 66.7: +5.6 %, +5.3 %. Today: 7.8 %, 7.3 %. Today's steps there are larger only because they read raw density, not κ.
- **Identity (Phase 1):** with κ = h = 1, ν₀ = 2, today's `notesPerBeat` and D′ taken from D_f alone, the share = `stepCap(ν)` exactly. Sim S3 shows the fast-only column equal to `stepCap` on plain material.
- **Phase 5:** the slow term in D′, κ, h and ν₀(inst). All of them change fast-side pacing, so they are shadow first, with Q1.

### 5.2 Challenge (A2)

- **Size** = 1.6 units + the evidence term, unchanged in form: `dM = ln(1 + 1.6·step(y) + 0.04)`, where step(y) = 1/D′(y).
- **The ad hoc complexity term** `ν·7/CHAL_NPS_REF·(1 + η·λ/8)` is replaced by κ and ν₀(inst). Same inputs, one definition.
- `CHAL_CAP` 1.2 stays (pass-side bound).
- **Direction:** the down-challenge (VL §9.1) is "move 1 unit outward on the slow branch".

### 5.3 Miss drop (A3)

- **On the fast branch** the drop is ½ unit down, capped at `MISS_MAX` 5 % (owner 2026-12-06).
  - With κ = h = 1 this is `missShare` exactly.
  - Sim S6: 5.0 % vs 5.0 % (8ths ♩100). On the 16th-ornament piece at ♩80 (6 nps raw), it is 2.0 % vs today's 2.8 %, because κ = 1.34 shrinks it (Phase 5).
- **On a slow take, a miss holds the interval** (VL §9.3). No tempo ever rises after a miss (the `tempoRule.ts` invariant; gridLadder I4). VL §9.2's "one grid step faster" is the step-down at its trigger, not a per-miss rule. It stays as VL defines it.
- **Grades:** the severity grades (hold / one / two / reset) count units. They are unchanged.
- **Floor:** `musicalFloor` and `MIN_BPM` are kept (§3.4). The arc adds nothing to the floor in v1.

### 5.4 Slow floor and slow-steady records (A4): a point on the slow branch

- **The level's slow demand becomes a timed gap**, not a ♩. τ_S(L) is the RST/VL §9.3 table read as seconds between events:

  | L | 3 | 4–5 | 6 | 7–8 |
  |---|---|---|---|---|
  | τ_S(L) | 1.0 s | 1.2 s | 1.5 s | 1.5 s; ballad 1.67 s |
  | D_s at hₛ = 1 | 1.93 | 3.33 | 6.51 | 6.51 / 8.94 |

- **For material M**, the slow floor tempo is b_S = 60·g / τ_S(L), subject to the beat bound (≤ 1.7 s per beat).
  - **Quarters (g = 1):** b_S = ♩60, ♩50, ♩40 and ♩36, the same as today.
  - **8ths (g = 0.5):** b_S would be ♩30 at L3, a 2 s beat, which is invalid. So 8th material cannot show L3 slow control within the beat bound. The engine serves slow takes on material with g ≥ 1, or thins it to one note a beat. VL §9.3's material scope is amended to this.
    - Material with g ≥ 1: quarters; halves with every beat clicked (the clicks make g = 1); chords on the beat; ballad comping.
    - Halves with a click on 1 only have g = 2, so τ = 120/b. They reach a level's τ_S at ♩120 (L3), ♩100 (L4–5) or ♩80 (L6). That is valid: the beat is short, and the hold is long.
  - **Today, by contrast:** an "L3 slow take at ♩60" on 8ths has D_s = 0.24 (τ = 0.5 s). It is not a slow take at all (sim S4).
- **No deadlock in R4** (LBC §3 R4 needs content tier ≥ t − 2).
  - At every tier, g ≥ 1 material exists as chord progressions and comping (one chord per beat or slower), plus `thinnable` material thinned to one note a beat.
  - Phase 4 goes live only if, for every Time level from L3 up, the slow pool at the needed tier is non-empty. The check is an enumerated test over the catalogue.
  - Where a pool is empty, R4's slow condition shows "not offered yet". It never shows a fail, and the gap is logged as a content gap to fill first.
- **Slow-steady records** are the points (τ_S(L), M) on the slow branch.
  - **The slow grid** = `MAELZEL` marks plus ♩36. Going down, the next mark is the highest one at least 0.9 units harder. The level floors (♩60, 50, 40, 36) are always included.
    - Quarters, sim S8: ♩72 → 60 → 50 → 44 → 40 → 36, with ΔD 0.36, 1.04, 1.34, 1.48 and 2.28. The last step is ballad only; there is no mark between ♩40 and ♩36.
    - Today's grid is ♩72, 66, 60, 56, 50, 46, 40, 36, with ΔD 0.10, 0.25, 0.30, 0.74, 0.80, 2.02 and 2.28: tiny steps near the trough, large ones at the edge.
  - **Record ids** stay `slowId(id, bpm)` = `:x-slow-<♩>`, on `MAELZEL` values (♩36 included, as today). Slow records are not built yet (SPEC-TIME-DEPTH §1), so no stored id changes. The record also stores τ and g.
- **Sparse clicks** (TIME-DEPTH, `24`, `one`, `gap`) enter through g: fewer clicks means fewer events, a longer timed gap and a higher D_s. TIME-DEPTH's "never more than 3 s between clicks" stays as the click rule.

### 5.5 Combination start (A6)

- **Expected clean rate** of combination S: ν_exp = base clean ν_e ÷ e^(L_S), with L_S the VL load in ln units (VL §3).
- **Start (Phase 5, Q1):** the arc point **N_start = 1.1 units** below ν_exp on the fast branch [I; 1.1 units = today's 0.8 at the 2 nps pivot].
  - That is 0.8 of the expected tempo at 2 nps, but about 0.94 at 6 nps.
  - **Uncertainty:** while ρ̂ has fewer than n₀ observations, start 1.1 + 0.5 units below [I].
  - This is a fast-side pacing change, so it is shadow first.
- **The one start rule against the slow side (Phase 3, Q4):** for a combination without the `slow` axis, **the timed start is never below min(b*, the expected tempo)**, with b* clamped per §2.3. This is the rule §9 and Q4 state.
  - **Expected tempo ≥ b*:** a start below b* is raised to b*. The start never lies on the slow branch.
  - **Expected tempo < b*:** the combination itself lives on the slow side, so no start can avoid it. The first take is untimed (VL first contact). The timed start is the expected tempo snapped **up** to the next mark, never lower, so the start adds no slow-side difficulty beyond what the combination's own expected tempo already carries.
  - **Behaviour change, named:** today `comboStart` returns untimed only on first contact with all-pulse-free axes (`freeOk`). This rule also makes the first take untimed when the expected tempo < b*. It is pacing only, and it lives in Phase 3 under Q4.
  - **Sim S5:** base clean ♩80, ρ̂ 0.56, so the expected tempo is ♩44.8 (< b* ♩75). Today: 0.8 × 44.8 = ♩35.8, inside the 35–75 % band (≥ ♩28). `snapNear(35.8)` = ♩36 (`drills/load.ts:111`: under ♩40 it keeps the whole ♩), so τ 1.67 s, D_s 8.94. Arc: an untimed first take, then the expected tempo snapped **up** to the next mark, ♩46 (τ 1.30 s, D_s 4.3).
- **The owner's 35–75 % band** (`OWNER_DEFAULTS.startBand`) stays as an outer guard.

### 5.6 Swing floor (A7)

- **Swing is one more κ term on the fast branch.** The swung short note has the gap (1 − r)·beat, and ν_e reads it.
- **Bounds:**
  - Upper: the tempo where the short-note gap reaches 0.12 s, i.e. b = 500·(1 − r) [I **guess**; Repp's synchronisation floor for musicians is about 0.1 s]:

    | Swing | r | Arc top | Today |
    |---|---|---|---|
    | light | 0.6 | ♩200 | ♩260 |
    | triplet | 0.67 | ♩165 | ♩160 |
    | heavy | 0.72 | ♩140 | ♩120 |

  - Lower: the slow branch's L-dependent τ_S, not a fixed ♩60.
- This is eligibility only (pacing), but it changes what is offered: light narrows, triplet and heavy widen. It runs in shadow for 4 weeks first (Q3).

### 5.7 Level fast targets (A8, LBC §2.3)

- **`tempoLevel(take)`** = the highest L with ν_e(take) ≥ F(L), where ν_e = κ·ν.
  - For tagged classes, κ is today's per-instrument factor (§2.2). For example, a piano arpeggio passes at ν ≥ 0.78·F(L), which is today's rule exactly.
  - For other classes (two-hand independent, chords, ornamented lines), κ comes from the features. Today these have no factor, or use the ratio `target(m)·F(L)/BENCH(m)`.
- **Pass-affecting:** the new classes run in shadow, logging how many takes' tempoLevel would differ (§6).
- F(L) is unchanged.
- **One source, with the levels-by-combination build** (`src/engine/levelReq.ts`, merged 2026-12-14):
  - **F(L) is `COMBO_NPS`** (`drills/stages.ts:99`), the slower of ABRSM `BENCH_NPS` and Trinity per level: L3 2.7 nps, L4 3.3 nps. The arc owns no target table. `fastNeed` / `tempoLevel` in `levelReq.ts` stay the one tier function, and the arc's only input to them is the take's rate (ν, later ν_e). C_pop in §4.1 reads `COMBO_NPS` too.
  - **No contradiction at L3–4:** both use the same density, `npsOf` = ♩/60 × `notesPerBeat`, which is the arc's ν in Phases 1–4. On single-line plain material κ = 1, so ν_e = ν and the arc's L3 target 2.7 nps = `levelReq`'s, for example 8ths at ♩81 or 16ths at ♩41, on the metronome ♩84 / ♩42. Both read the same `COMBO_NPS` value, so they cannot drift apart. Textured material keeps `levelReq`'s `target(m)·F(L)/BENCH(m)` until Phase 5 shadow numbers support κ.
  - **Duplicate constant:** `levelReq.ts:70` defines its own `ARPEGGIO_FACTOR = 0.78` (piano only), beside `drills/tierBounds.ts:67` `ARPEGGIO_FACTOR` (piano 0.78, guitar 0.8, bass 1.0). Phase 1 deletes the `levelReq` copy and imports the per-instrument one, which is the source for the tagged κ. The value is the same for piano, so no piano tier moves; guitar and bass then use their own factor, as `tierBounds` already does for their targets.
  - **`slowGrade` (`levelReq.ts`)** grades a slow take by ♩ alone (♩60 → L3, ♩50 → L5, ♩40 → L8): the same material-blind hole as A4. Phase 4 changes it to read τ against τ_S(L) (§5.4), together with `slowAt`. That is pass-side (R4), so it is shadow first (Q2). The id and level tables stay.

### 5.8 Piece-coach rungs (A9)

- The u-ladder's rungs become equal-D steps between the entry and the target, with the piece's κ (from `windowFeatures`).
- **Entry:** the point N_entry units below the target, where N_entry = D_f(target) − D_f(0.55·target) at κ = h = 1. That keeps today's 0.55 for a plain piece, while dense or ornamented pieces start relatively closer to their target in % (the same difficulty distance).
- **Never below the trough** (clamped to ≤ 0.8 × target, §2.3). The credit floors (`GAP_MAX_S`, `FLOORS`) are unchanged.
- **Frozen:** the owner did not approve changing the climb rate (memory `piece-coach-no-stall`, 2026-12-10), so the rungs run in shadow only. `FREE_START`, `FREE_NEAR_TARGET` and the passing bar are pass-side and stay.
- The no-stall sweep (`tests/pieceNoStall.test.ts`) must pass on the shadow ladder before it may go live.

### 5.9 nps bands, reading, margin, warm-up (A11–A14)

- **`tempoBand` / `thresholds`:** unchanged (pass, frozen). §3.3 explains why fixed-ms tolerance is part of the slow branch. If the grader ever moves to gap-proportional tolerance, γ must be re-derived first.
- **Reading:** `creditedReadingTier` is unchanged. Its `READING_NPS_REF` feeds κ's read term (§2.2), so the two stay one scale.
- **Cold margin 120 % (A13):** unchanged (frozen). The shadow log records its D equivalent (the margin in units) per take, for the pass-rule review data (memory `pass-rule-freeze`).
- **Warm-up 0.8, variation 0.85, COMFORT 0.9 (A14):** re-expressed as 1.1, 0.8 and 0.5 units below on the fast branch [I; equal to today's shares at 2 nps].
  - At 6 nps the warm-up becomes about 6 % under the working tempo, not 20 %. That is a real fast-side pacing change, so it is Phase 5 (shadow, Q1).
  - Fingering and warm-up research may argue for a wider warm-up at speed (memory `fingering-breaks-at-tempo`). The shadow log records both values.

## 6. Migration

**Step-0 resolution gate (spec-check):**
- `churn.py 7` found no tempo constant re-tuned in the last 7 days. Only `RECORD_MIN` and `RECORD_SHARE` moved, and this spec touches neither.
- **Learner-facing delta:**
  - Fast side: in the prototype, about +2 takes to the edge on complex material, with the same miss share (sim S9). That is small, sim-only evidence, and spaced review already catches mistakes there. **So the fast-side κ and h steps do not go live without real-user data: shadow only.**
  - Slow side: the material-blind slow floor gives slow credit for takes that are not slow (sim S4). This is a correctness hole, not a tuning question. It is pass-side (LBC R4), so it is shadow first, but it is built before slow records go live, which costs no migration, because they are not built yet.
- **Cost:** about 6–8 agent-hours. Files: `tempoRule.ts`, `load.ts`, `challenge.ts`, `expr.ts`, `bps.ts`, a new `drills/tempoArc.ts`, and about 6 test files (`tempoRule`, `load`, `challenge`, `pieceNoStall`, `stepDownSweep`, a new `tempoArc`).
- **Safety net:** spaced review and promotion rounds for pass-side effects; the no-stall sweep for pacing.

| Phase | What | Behaviour change | Gate |
|---|---|---|---|
| 0 | `drills/tempoArc.ts`: `densityOf(M)`, `kappaOf(M)`, `gapOf(M)`, `arcD(b, M, learner)`, `arcStep`, `arcMove(b, k, branch)`. **The one owner of tempo difficulty.** | none | unit tests on the §7 cases |
| 1 | `stepCap`, `missShare` and `expectedStep` become thin calls into `arcStep`, as do the other consumers (`upLimit`, `challenge.ts:418` and `:702`, the `gradedUp` cap). Settings: κ = h = 1, ν₀ = 2 on every instrument, today's `notesPerBeat`, D′ from D_f only. | **none**: byte-identical shares | goldens (`daGolden`, key-session sims) unchanged; a property test asserts `arcStep` = the old `stepCap` formula over 0.1–20 nps |
| 2 | Shadow log on every tempo decision: today's tempo, the arc's tempo, D, branch, κ, h, n̄ vs `notesPerBeat` | none | 4 weeks of owner data, shown with the 2027-01-08 review (memory `shadow-review-2027-01-08`) |
| 3 | Combination start: never further down the slow branch (§5.5, Q4) | pacing only, and only for starts that today land below the trough | the no-stall sweep and `stepDownSweep` green |
| 4 | Slow records built on the arc (§5.4): gap-based floor, the slow grid on marks, the material scope, the R4 pool check | the slow record's material scope; R4 counts only takes with τ ≥ τ_S(L). The slow record is not built today, so nothing existing changes. | shadow 4 weeks: the share of slow takes that would not count; the pool test; owner yes (Q2) |
| 5 | The fast side and eligibility: κ, h, ν₀(inst) and the slow term in the steps; the challenge's κ; unit-based combination start and warm-up/variation; swing bounds; new-class `tempoLevel` | pacing, eligibility and pass (`tempoLevel` for untagged classes only) | shadow numbers: takes-to-edge, miss share, `tempoLevel` diffs, offered swing range; owner yes (Q1, Q3) |

**Kept, never touched:**
- every pass rule (`PASS_TAKES`, `PASS_DAYS`, `PASS_SHARE`, `MARGIN_SHARE`, `thresholds`, `FREE_*`);
- F(L) and the tagged-class factors;
- `MAELZEL`, `MIN_BPM`, `SLOW_MAX_IBI`, `musicalFloor`, `GAP_MAX_S`;
- all level, item and record ids. `slowId` keeps ♩ on `MAELZEL` values.

**Deleted after Phase 5 (no two layers):**
- the challenge's own `ν·7/REF·(1+ηλ/8)`;
- `SLOW_GRID` (Phase 4: the grid is chosen on `MAELZEL` + ♩36 by the arc);
- `SWING_BPM` (replaced by the gap bound, after Q3).

`ARPEGGIO_FACTOR` and `OCTAVE_FACTOR` stay as the source of the tagged κ. A test asserts κ reads them.

A grep guard (`tests/tempoArc.test.ts`) fails on any new tempo constant in `src/engine` that does not go through `tempoArc.ts`.

## 7. Simulations (prototype)

The prototype is a scratch script that uses the formulas above and the real `stepCap` constants. The build reruns each one against the real functions in `tests/tempoArc.test.ts`.

| Sim | Question | Result |
|---|---|---|
| S1 | The same ♩60 on a quarter piece vs a 16th + ornament piece | D 3.86 vs 15.49 (§3.5). The quarter piece is on its slow branch; the 16th piece is about 11.6 steps up the fast branch. **Pass.** |
| S2 | Monotonic on each branch: 4 materials × h ∈ {0.67, 1, 1.28}, 400 tempo points | strictly falling below b*, strictly rising above, in all 12 cases. **Pass** (and proved, §3.2). |
| S3 | Ladder steps equal in difficulty (shares, b′ = b·(1 + share)) | ΔD = 1.00–1.03 per step, except the capped first step on 8ths (0.91). The fast-only column equals `stepCap` on plain material: the Phase 1 identity. Maelzel snapping adds ±0.3 units. **Pass.** |
| S4 | Today's slow floor across material | L3 ♩60: quarters τ 1.0 s, D_s 1.93; 8ths τ 0.5 s, D_s 0.24 (no slow demand); halves with a click on 1 only τ 2.0 s, D_s 15.4 (beyond the 1.8 s limit). Halves with every beat clicked are τ 1.0 s, the same as quarters. **The hole the arc closes.** |
| S5 | Today's combination start on quarters (base clean ♩80, ρ̂ 0.56) | expected ♩44.8; today 0.8 × 44.8 = ♩35.8 (inside the band, ≥ ♩28), `snapNear` → ♩36: τ 1.67 s, D_s 8.94. Arc: an untimed first take, then ♩46 (the expected ♩44.8 snapped up; D_s 4.3), never lower than the expected tempo. |
| S6 | Miss drop vs today | identical on plain material (5.0 % / 5.0 %, 8ths ♩100); 2.0 % vs 2.8 % on the 16th-ornament piece at ♩80 (6 nps raw, κ 1.34, Phase 5). |
| S8 | Slow grid by equal D on `MAELZEL` marks + ♩36, floors kept (quarters) | ♩72 → 60 → 50 → 44 → 40 → 36; ΔD 0.36, 1.04, 1.34, 1.48, 2.28 (ballad). Today's grid: ΔD from 0.10 to 2.28. |
| S9 | Climbing learner, true ceiling 6 nps effective, logistic success, 200 seeds | 8ths: 16.4 takes / 0.2 misses, both rules. 16th arpeggio: today 7.2 / 0.2, arc 9.3 / 0.3. 16th-ornament: today 5.3 / 0.2, arc 7.3 / 0.3. **Small delta (§6 gate): shadow only.** |
| S10 | Strong / weak learner (8ths) | weak (h 0.67, C 4) 13.3 takes; neutral 16.4; strong (h 1.28, C 9) 22.4 takes, against 27.5 takes with h fixed at 1 (today). A strong learner reaches the edge in 19 % fewer takes. |

**Adversarial learners** (spec-check §2):

| Learner | Attack | Arc outcome |
|---|---|---|
| **Slow farmer** | plays the L3 slow take on a 16th scale at ♩60 | τ = 0.25 s < τ_S(3) = 1.0 s: not a slow take; it never writes a slow record. Today: counts. |
| **Memoriser** | repeats a reading item until memorised | κ's read term goes from 1 to 0 once learned, so the same ♩ is a *lower* ν_e and no extra credit. The fast side's credit stays with the frozen freshness rules (AREA-MEASURE §1.2). |
| **Lucky-sloppy, p = 0.3 / 0.5 / 0.7** | random clean takes | The arc changes no pass rule, so the pass-rule gates are today's (`measureSim`, unchanged). On pacing: a lucky clean near the edge earns a small step (D′ is large there), and a miss drops ½ unit, so the tempo hovers. That is the same as today on plain material. **n/a for pass gates.** |
| **Returner** (2 weeks, 3 months) | comes back cold | h decays through `reachedOf` (14-day grace, then 1 % a week, floor 0.9), so smaller steps and a slightly lower trough; the warm-up sits 1.1 units below. No reset. |
| **Strong player placed high** | high level, little history | C_pop at a high L is high; h = 1 until n₀ sessions, then up to 1.28 (+0.05 a week). Never held back below today's steps: h < 1 only from the learner's own data. |
| **Density gamer** | picks dense material at a low ♩ for a "fast" tempoLevel | ν_e is the real speed (16ths at ♩60 *is* 4 nps), so the credit is honest. The F(L) table already counts nps. |
| **Complexity gamer** (My song upload) | uploads a score with fake ornaments | κ reads the score; ornaments not played are graded as missing notes by the one verdict, so a fake ornament costs accuracy. |

## 8. Checklist (spec-check §1)

1. **Evidence unit.** D (units = full steps). Clean is unchanged (the one verdict, `analyze.ts`). Per-level numbers are in §5.4 (slow) and §5.7 (fast).
2. **Pass rule.** Unchanged and frozen. Sessions ≥ 2 h apart (`COLD_GAP_H`); no calendar days.
3. **Memory vs skill.** κ's read term drops on learned material (§7 memoriser). Freshness decay is unchanged.
4. **Tier mapping.** `tempoLevel` through κ (§5.7), into the same `comboTier` / `promote()`. There is no second scorer.
5. **Ready → round → level.** Unchanged. Decay: h follows `reachedOf`.
6. **Challenge keeps rising while rank lags.** Yes: steps follow D and h, not the rank (memory `challenge-rises-without-rank`).
7. **Courses.**
   - Keys, guitar and bass: yes (ν₀ per instrument).
   - Drums: yes. ν₀ comes from the piano until e-kit calibration [I]; κ hands = limb independence.
   - Voice: the slow branch yes (sung holds, SPEC-SUNG-TIME). The fast branch uses notes per second of the sung line with the piano's ν₀ [I], shadow only.
   - Ear: n/a. No performed tempo. Playback tempo is not graded.
8. **Modules:**

   | Module | Fast steps | Slow | Combination start | Targets |
   |---|---|---|---|---|
   | key session, By topic | yes | yes (slow axis) | yes | yes |
   | daily workout blocks | yes | when it hosts the slow axis | yes | yes |
   | licks | yes | no (no slow axis on licks, VL §9.3) | yes | yes |
   | Encore phrases | yes (difficulty v2 keeps its own credit) | no | n/a | n/a |
   | piece coach | shadow (§5.8) | n/a | n/a | the piece target |
   | level test | n/a (fixed tempi per step, LT rules) | reads the slow gap in Phase 4 | n/a | yes |
   | rounds | as their items | as their items | — | yes |
   | My song | yes | n/a | n/a | its own target |
   | games | n/a (no tempo ladder) | — | — | — |

9. **Inputs.** ν_e, κ and τ are properties of the material, so they are the same for MIDI and mic. The input matters only for grading, which is unchanged: the mic's onset floor `IOI_FLOOR_MS` is 25 ms. Where the mic cannot detect onsets, the take is untimed and shows "not measured". None: n/a.
10. **Beginner, day 1.** No visible change. The first tempos come from `FRESH_NPS` / untimed (memory `rubato-then-tempo`). No new screen text.
11. **Returner.** §7.
12. **Strong player.** §7.
13. **Teacher view.** No change. h may later show as "pace" (learning-rate plan Q1, still open).
14. **Offline / reload / device.** κ, n̄ and g are pure functions of the material. h derives from records that already sync. Nothing new to lose.
15. **Gaming.** §7.
16. **Wrongly held back.** h < 1 needs the learner's own evidence over n₀ sessions. Slow takes need suitable material: if an area has no g ≥ 1 material, the slow condition shows "not offered yet", never a fail (§5.4; a content gap to log).
17. **Constants.** Every one is sourced or tagged [I] / **guess** in §2.2, §3.1 and §5. Calibration plan: §4.2.
18. **Screenshots.** n/a. There is no display change in this spec. If the shadow numbers become a screen later, that spec owns the screenshots.
19. **Fits one screen.** n/a, no UI.
19a. **Long, real-like data.** n/a, no UI.
20. **No two layers.** The deletion list is in §6, and a grep guard enforces it.
21. **Amendments:** §9.
22. **Owner principles checked:**
    - `tempo-is-density` and `tempo-step-inputs`: base speed, complexity and the learner are all inputs;
    - `miss-drop-by-severity`: the grades are kept;
    - `pass-rule-freeze`, `pass-rule-cross-key`: untouched;
    - `piece-coach-no-stall`: shadow, sweep-gated;
    - `rubato-then-tempo`: untimed first, unchanged;
    - `learning-rate-plan`: h follows its bounds and asymmetry;
    - `fingering-breaks-at-tempo`: tolerance by band is kept; the shadow log records the tempo where fingering slips as a D value;
    - `unified-engines`: one function;
    - `heart-of-the-app`: h > 1;
    - `sessions-not-days`;
    - `owner-practice-throttle`: no heavy jobs.

## 9. Amendments (after owner approval, per phase)

- **SPEC-LEVELS-BY-COMBINATION §2.3:**
  - the slow floor S(L) is read as a timed gap τ_S(L) on material with g ≥ 1 (Phase 4);
  - `tempoLevel` reads ν_e = κ·ν, with the arpeggio and octave factors as κ anchors (Phase 5, shadow first).
- **SPEC-VARIATION-LOAD:**
  - §9.2–§9.3: the slow grid by equal D on `MAELZEL` marks, with the floors kept; a miss on a slow take still holds;
  - the material scope is g ≥ 1 or thinned;
  - §5.1: the combination start in units (Phase 5); the timed start is never below min(b*, the expected tempo) (Phase 3);
  - the VL load L stays in ln units: it is ln κ's combination term.
- **SPEC-TIME-DEPTH §2.1:** the slow-record rows cite τ_S(L); the ♩ shown is b_S for the material on screen.
- **SPEC-CLIMB-SYNC §9:** `tempoStep`, the miss drop and the floor go through `arcStep` (Phase 1 identical; κ, h and the slow term in Phase 5, shadow first; `musicalFloor` kept).
- **SPEC-REPERTOIRE-READING §2.2:** `GAP_MAX_S` unchanged, its disagreements with τ logged; the piece-coach ladder in units (shadow, §5.8).

## 10. Owner questions (defaults applied in this draft)

1. **The fast side.** Keep today's climb, drop, challenge, warm-up and combination-start steps until 4 weeks of shadow data show the density × complexity steps help. The prototype shows only about 2 takes of difference. **Default: yes, shadow only.**
   ‏הצד המהיר: נשארים עם הצעדים של היום עד שארבעה שבועות של נתוני צל יראו שצעדים לפי צפיפות × מורכבות עוזרים. ברירת מחדל: כן.
2. **The slow record is judged by the seconds between notes, not by ♩.** A Level-3 slow take must hold about 1 s between events. A "♩60" take on 8ths or 16ths no longer counts as slow. Slow takes are served on quarter-note or chord-on-the-beat material. **Default: yes, built with the slow record, 4 weeks in shadow first.**
   ‏טייק איטי נמדד בשניות בין תווים, לא ב-♩: ♩60 בשמיניות כבר לא נחשב איטי. ברירת מחדל: כן, קודם בצל.
3. **Swing bounds by the gap of the short note** (0.12 s). The light-swing top drops from ♩260 to ♩200; triplet rises from ♩160 to ♩165 and heavy from ♩120 to ♩140. **Default: yes, after 4 weeks of shadow.**
   ‏גבולות הסווינג לפי אורך התו הקצר: סווינג קל עד ♩200 (היום 260), טריולה עד ♩165, כבד עד ♩140. ברירת מחדל: כן, אחרי צל.
4. **Combination start.** Without the slow axis, a combination never starts below the comfortable middle (the trough b*, clamped to ≤ 0.8 × target), or below its own expected tempo when that is lower. When the expected tempo is itself slow, the first take is untimed. The owner's 35–75 % band stays as an outer guard. **Default: yes (pacing only).**
   ‏פתיחת צירוף לא יורדת מתחת לאמצע הנוח, או מתחת למהירות הצפויה של הצירוף אם היא נמוכה יותר; אז הטייק הראשון בלי מטרונום. ברירת מחדל: כן.
