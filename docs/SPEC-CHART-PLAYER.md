# SPEC — The chart player: a running chord chart as a layout of the one notation engine (v1, 2026-12-14)
Doc status: draft — v1 for owner review: a chord chart is a `Piece` with `layout:'chart'` built by `pieceFromChart`, sharing the one cursor, clock, parser, key table, loop, hard-bar coach, tempo engine and session frame; the seven duplicate layers of the audit and their migration; one `HarmonicVariant` ladder of a tune's changes for improvisation and comping (V0 base to V8 Coltrane, each step sourced), wrapping `insertSubs` and the ear spot-the-sub vocabulary, with head reharm left to SPEC-REHARM behind a display seam; grading of a chart take (verdict frozen, new measures in shadow); the key sets wired to standards; mockup `docs/mock-chart-player.html`; tests and sims; docs only, 4 owner questions (2026-12-14)

**Brief.** Owner decision 2026-12-14: the running chord chart is a **variant of the one notation engine**, not a separate engine. It shares the cursor and current-bar highlight, the chunking / hard-bar / spot-fix coach, the tempo engine and the session frame.

**Owner correction (same day).** Reharmonisation is a separate topic with its own rules: building chords under fixed melody notes, even under one held note. It gets its own spec (SPEC-REHARM, being researched). This spec's ladder covers only **richer versions of a tune's changes** (extensions, substitutions, passing chords) for improvisation and comping. `reharm.ts` is not folded in. The chart display keeps a seam that shows a reharmonised chart produced by SPEC-REHARM (§2.7).

**Inputs.** `docs/AUDIT-CHART-PLAYER-STANDARDS-2026-12-14.md` parts A and C (the facts below are from it unless a file is named). Memory: `staff-playhead`, `piece-spot-fix`, `standards-chords-only`, `jazz-standards-levels`, `tempo-is-density`, `miss-drop-by-severity`, `rubato-then-tempo`, `unified-engines`, `no-two-layers`, `pass-rule-freeze`, `never-bare-not-yet`, `exercise-fits-one-screen`, `symbol-legend`, `lead-rotation-rule`. Specs: SPEC-VARIATION-LOAD v1.1 (§18 matrix, `docs/piano-depth/matrix.json`), SPEC-LEVELS-BY-COMBINATION v1.1, SPEC-RBI-ROTATION, `docs/HARMONY-REHARM.md`, `docs/BARRY-HARRIS-THEORY.md`, SPEC-PRACTICE-BY-SUBAREA §4 (`practice/keySets.ts`). SPEC-TEMPO-ARC is being written in parallel. This spec names the inputs it will hand to it (§1.7) and does not define the arc.

Marks: **[I]** = my inference or design choice, no outside source. **[C]** = common practice in mainstream jazz texts (Levine, *The Jazz Theory Book*, 1995; Aebersold; Nettles & Graf), as tagged in `docs/research/CHORD-SCALE-ROTATION.md`; the page was not checked this session. **guess** = a number with no source, carrying a calibration plan.

---

## 0. What changes, in one table

| Concern | Today (audit A1–A2) | After this spec |
|---|---|---|
| Data | `ParsedChart` (charts.ts), `leadsheet.ts` cells, `chartCells(drill)`; a piece is a separate `Piece` | One `Piece`. A chart is `Piece` with `layout:'chart'` and `chords[]`, built by `pieceFromChart` (§1.1) |
| Renderer | `ChordChart`, `ScaleRotation.LeadSheet`, `StaffChord/ChordRow` | `ScoreView layout='chart'` maps to `ChordChart` (the one leaf). `LeadSheet` is deleted. `StaffChord` reads `Piece.chords` (§1.2) |
| Cursor | Drill `beat`, own `now` in each screen | `cursorSource` from `engine/playhead.ts` (`cursorBeatAt`, `frameLead`) for every layout (§1.3) |
| Clock | 4 `setInterval` in `Charts.tsx`, rAF in `ScaleRotation`, `setInterval` in `CompCaller`, own t0 in `ImprovStudio`, drill take clock | One: the drill take clock (`piano.playTimeline` + `countInAt`). `chartBacking` becomes a band-events provider (§1.4) |
| Loop | `sliceDrill` / `loopBpm` / `LOOP_PASSES` vs `sliceChart` + Charts loop state | One: `chunkDrill` → `sliceDrill`. `sliceChart` remains only as `sliceDrill`'s text helper (§1.5) |
| Hard bars | piece `Trouble` (across days) vs drill `missBars` (one take) | One: `troubleOf` / `troubleBars` on the chart `Piece`. `missBars` feeds `recordRep` (§1.6) |
| Tempo | `tempoRule` for drills; a bare BPM stepper on Charts and ScaleRotation | One: `PlanState.target`, `tempoStep`, `tempoRule` (miss drop by severity), challenge, and the arc from SPEC-TEMPO-ARC (§1.7) |
| Frame | drill frame for chart drills; none for ChartPlayer | One: the piece frame (`piece/stages.ts` `FlowState`) extended with a chart stage list (§1.8) |
| Keys | `STANDARD_HOME`, `references.ts appKey`, `chartHome` | One: `StandardRecord.home` read through `stdKey.ts`. Required keys from `keySet()` (§4) |
| Changes variants | `rotation.ts insertSubs` (T1–T5), `reharmSpot.ts LEVEL_SUBS`, no extensions rung, ChartPlayer shows no variant | One `HarmonicVariant` ladder V0–V8 (`engine/harmony/variant.ts`), shown on every chart with a label and legend (§2). `reharm.ts` → SPEC-REHARM |

---

## 1. The model: `Piece` with `layout:'chart'`

### 1.1 Data and `pieceFromChart`

`src/engine/piece/score.ts`, additive fields (old saved pieces load unchanged):

```ts
interface PieceChord { bar: number; at: number; sym: string; dur: number }   // at, dur in beats within/over the bar
interface Piece {
  // … existing
  layout?: 'staff' | 'chart';            // default 'staff'
  chords?: PieceChord[];                  // the chart's changes, after the variant and the key are applied
  chart?: {
    src: string;                          // 'std:autumn' | 'folk:<id>' | 'drill:<id>'
    home: KeyRef;                         // the source key (from StandardRecord / the folk record)
    key: KeyRef;                          // the key of this take
    style: ChartStyle; meter: number;
    part: 'comp' | 'bass' | 'lines' | 'free' | 'listen';
    variant: VariantTag;                  // §2.6
  };
}
interface PieceBar { /* … existing */ form?: string }   // 'A' | 'B' | …; a letter change sets boundary: true
```

`src/engine/piece/fromChart.ts` (new, pure, no UI imports):

```ts
pieceFromChart(src: ChartSource, o: {
  key: KeyRef; variant: VariantInput; part: Piece['chart']['part'];
  style?: ChartStyle; meter?: number; bpm: number; expected?: PieceNote[];
}): Piece
```

Steps, in order:
1. `parseChart(src.text, meter)`, the **one** parser (charts.ts).
2. Apply the variant (§2): `applyVariant` for a ladder step, or the supplied chart text for a SPEC-REHARM input.
3. Transpose by `key − home` with spelling by key (`stdKey.ts` `moved`, `rootIn`, `sharpKey`).
4. Emit `bars` with `boundary` at form-letter changes (`segment()` already prefers boundaries as chunk edges) and `chords`.
5. `notes`: the expected part when the drill defines one (`chartDrills` comping voicings and rhythm, a bass line, a lick line). Empty for `part:'free'`; grading then reads rules (§3.2).

`ChartSource` is the one input type for standards (`StandardRecord`, audit B5.1), PD folk tunes with chords, generated drill charts (`chartDrills`, `gigDrills`, `TuneLadder` steps), and the Harris/RBI stage forms (`stageGen`). A melody on a standard is refused by a guard test (memory `standards-chords-only`). Folk tunes may carry a melody; it is shown as a staff layout, never in the chart cells.

### 1.2 One renderer

`ScoreView` gets `layout?: 'staff' | 'chart'`. For `'chart'` it renders `ChordChart` with the props mapped one to one:

| ScoreView prop | ChordChart prop |
|---|---|
| `cursorBeat` | `beat` (the `.now` strip and `.cc-progress` underline) |
| `rangeFrom` / `rangeTo` | `loop` (the hatched bars) |
| `activeBar` | `sel` |
| `onBar` | `onBar` |
| `marks` per bar | `cells[i].tab` (`ok` / `bad` / `changed`) |
| width | `page` (8 bars at 390 px, 16 at 1280 px) |

`cells` are built from `Piece.chords` by one function, `chartCells(piece)` (today's `chartCells(drill)` is rewritten to read `drill.piece`). Scale names under the chord (RBI) are `cells[i].note`, which ChordChart already supports. That is the whole of `ScaleRotation.LeadSheet`, so `LeadSheet` is deleted. The staff layout with chords above it uses `Piece.chords` through `StaffChord`; it does not parse its own copy.

### 1.3 One cursor

Every layout takes `cursorSource` (already a ScoreView prop) fed by `engine/playhead.ts` `cursorBeatAt(drill, bpm, ms)` with `frameLead()`. The chart cursor moves by **real onsets**: the bar strip changes at the bar's first beat of the timeline, and the in-bar underline advances by beat within the bar's real length (a 2-beat bar in a 4/4 chart fills in 2 beats). It is cell-based, so the staff-playhead "% of container" bug cannot occur. The staff layout keeps `glidePos` / `nowX` against the SVG box (memory `staff-playhead`).

### 1.4 One clock

`Charts.tsx` ChartPlayer, `ScaleRotation`, `CompCaller` and `ImprovStudio` stop owning timers. They call the drill take clock (`piano.playTimeline` with `countInAt`) and get `cursorBeat` back from the one hook `useTakeClock` (`src/ui/useTakeClock.ts`, lifted out of `DrillTake.tsx`; [I] name). `chartBacking` becomes a band-events provider in the shape of `bandTimeline.drillBandHits`, so the backing track, the click and the cursor share t0. The count-in, click and visual now-cue rule (memory `timing-cue-always`) is met in one place.

### 1.5 One loop

A loop is a `Chunk` of the plan. `chunkDrill` → `sliceDrill` (drills/slice.ts) slices the drill, its chart and its band events. `loopBpm`, `LOOP_PASSES` and `LOOP_MAX` are unchanged. `charts.ts sliceChart` stays as the text-level helper that `sliceDrill` calls; no screen calls it. A manual "tap bars to loop" on the chart page creates a `spot` chunk through the coach (`CoachEvent`), so it is logged and remembered like a detected spot.

### 1.6 One hard-bar coach

`coach.segment(piece, target)`, `troubleOf`, `troubleBars` and `recordRep` run unchanged on the chart `Piece`. Two additions:

1. **A priori difficulty**, a chart branch in `barDifficulty(p, target)` when `p.layout === 'chart'`. It is used only to order chunks and to choose the first spot, never to pass a take:
   - `d_change` = chord changes in the bar at the target tempo, in changes per second;
   - `d_jump` = the root motion is not a 4th/5th, half step or the same root (1), else 0, plus 1 for a chord quality not met in the previous 8 bars;
   - `d_dense` = expected attacks per second of the part (comp rhythm hits, bass notes, line notes).

   `barDifficulty = d_dense + 0.5·d_change + 0.5·d_jump` (**guess** weights; calibrated on the owner's chart logs from the two calibration accounts and the pieceSim, §6.3).
2. **Measured trouble** (the definition of a hard bar on a chart). A bar is trouble when, in 2 takes or in 2 sessions (the same rule as piece-spot-fix rule 1), it had any of:
   - **a missed or wrong voicing**: a required guide tone (3rd or 7th) missing, or a wrong pitch class, on the bar's change (`gradeComp` mark `chord` or `miss`, or `gradeVoicings` fail);
   - **a timing slip on the change**: the first attack of the chord is outside the comp window (`COMP_WIN`) of the expected placement;
   - **a fast change missed**: a bar with 2 or more changes where any change got no attack;
   - **an unusual chord missed**: a bar with `d_jump ≥ 1` that has either fault above;
   - **for `part:'free'`** (owner Q2): the bar's rule check failed. That is `rotationSheet`'s chord tone on a strong beat, the stage's rule tab `✕`, or the RBI coverage of the bar's scale under the stage minimum.

   `missBars(m, barOf)` already lists a take's failing bars for drills. Its output goes into `RepLog` via `recordRep`, so trouble memory carries across sessions and across keys. The item key is `std:<id>~<keyId>` (§4.3). Trouble found in one key opens that bar first in the next key too (**[I]**: harmonic trouble is mostly key-independent). Its weight halves in a new key (**guess**).

The coach then behaves exactly as piece-spot-fix says: go to the spot on the first full-run miss there, never drop the whole tune's tempo; offer an untimed pass when accuracy on the spot is low (a free-time chart pass: the backing holds each chord until the learner plays it, `waitTake`); loop the spot plus one bar before; exit at the tune tempo with 2–3 clean takes in a row; join backwards; and switch section when the spot stalls.

### 1.7 One tempo engine

The BPM stepper on Charts and ScaleRotation is removed. Tempo comes from `PlanState.target`, `tempoStep`, `tempoRule` (`missGrade` by severity, `afterMiss`, `MASTERED_SHARE`), the ladder and the challenge. The chart supplies the two inputs that SPEC-TEMPO-ARC's density arc needs (memory `tempo-is-density`):
- **density** = expected attacks per second of the part at the take tempo (`d_dense`), plus chord changes per second (`d_change`);
- **complexity** = the material cost of the variant step (§2.5) and the number of active axes (SPEC-VARIATION-LOAD).

Until SPEC-TEMPO-ARC lands, `tempoRule` runs with `nps = d_dense`, which is how drills run today. A **Jam** mode keeps free tempo with no coach and no credit (owner Q4).

### 1.8 One session frame

A tune is a piece in the piece frame (`piece/stages.ts` `FlowState`): probe → rubato (free-time chart pass) → ladder → spots → joins → runs. "Learned" for a chart at a level is the per-level definition of `jazz-standards-levels`. This spec contributes two parts of it: the key set (§4) and the variant step (§2.4). The other parts (RBI rule level, left-hand rhythm, feel) are SPEC-LEVELS-BY-COMBINATION axes. Chart drills that are not a whole tune (gig drills, comping cards, rule cards, ear cards) stay in the drill frame (`sessionFrame/drills`). They still use the same renderer, clock, loop and trouble log through the `Piece` they are built from.

### 1.9 The seven duplicate layers: delete and migrate

| # | Layer (audit A2) | Kept | Deleted | Migration |
|---|---|---|---|---|
| 1 | Three bar-grid renderers | `ChordChart` (leaf) via `ScoreView layout='chart'`; `StaffChord` reading `Piece.chords` | `ScaleRotation.LeadSheet`, its cells grid, `sheetPage`, its CSS; `ChordRow`'s own bar split | Scale labels become `cells[i].note`; chorus count becomes a header line. Parity test: ChordChart cells equal the old LeadSheet cells for every RBI stage (§6.1 T3) |
| 2 | Three or more playback clocks | drill take clock + `useTakeClock` | the 4 `setInterval` in `Charts.tsx` (lines ~385, 423, 440, 550), rAF in `ScaleRotation.tsx` (~364), `setInterval` in `CompCaller.tsx` (~151), `ImprovStudio` t0 | Each screen passes a `Drill` built from the `Piece`. Guard test: no `setInterval` / `requestAnimationFrame` in chart UIs except `useTakeClock` (T2) |
| 3 | Two tempo systems | `tempoRule` / `tempoStep` / ladder / challenge | BPM stepper state in `Charts.tsx`, tier `bpm` state in `ScaleRotation` | The last stepper value becomes the plan's first `target` once (one-time read of the saved setting), then is dropped |
| 4 | Two loop implementations | `sliceDrill` (+ `sliceChart` as its helper) | Charts loop state, `ScaleRotation` loop | A manual loop becomes a coach `spot` chunk |
| 5 | Two hard-bar ideas | `Trouble` / `troubleOf` | drill-only use of `missBars` as the end of the story | `missBars` output feeds `recordRep`. Old drill logs are not back-filled (no users, memory `no-active-users`) |
| 6 | Chart text parsed three ways | `charts.ts parseChart` | parsing in `leadsheet.ts`; the bar split in `chartCells.ts` | `leadsheet.ts` keeps only display helpers, if any. `chartCells(piece)` reads `Piece.chords` |
| 7 | Three key tables | `StandardRecord.home` read through `stdKey.ts` (`standardHome`, `refHome`) | `references.ts appKey` / `RecKey` as a separate table; `chartHome` guessing for standards | `references.ts` stores the recording key as a `KeyRef` beside the record; `chartHome` stays only for user-typed charts with no record |

The rotation and ear generator overlap is an eighth duplicate (audit C). Its migration is in §2.8.

---

## 2. One `HarmonicVariant` ladder of a tune's changes

### 2.1 Scope

The ladder makes **richer versions of a tune's changes** for improvisation (solo chorus, lines, vocabulary) and comping, on standards and on PD folk tunes (memory `standards-chords-only`: standards serve improv, comping, RBI rotation and chord reharm in all 12 keys; folk tunes add melody skills). It replaces:
- `rotation.ts insertSubs` (T1–T5, `subCap`), which becomes an internal of the ladder module;
- the device vocabulary of `reharmSpot.ts` (`SubKind`, `SUB_NAMES`, `LEVEL_SUBS`), which becomes a view over the ladder's devices (§2.8).

It does **not** replace `reharm.ts` (`Device`, `applyPlan`, `autoPlan`, `checkMelody`, `RH_SETS`, ReharmStudio). Building chords under fixed melody notes is owned by the coming **SPEC-REHARM**. The ladder and SPEC-REHARM meet only at the display seam (§2.7).

### 2.2 The steps

Each step adds devices to the steps below it. A device is applied only where it passes the existing fit rules of SPEC-RBI-ROTATION §2: it leads to the next chord, guide tones move by step, the bass moves chromatically or by fifths, and a held melody note fits (folk tunes). Density is capped by `subCap`: at most one device every 2–4 bars at low steps (REVIEW-IMPROV-LADDER §4). The base bars are unchanged outside the altered spans.

| Step | Name (en / he) | Devices | Source |
|---|---|---|---|
| **V0** | Base / בסיס | The verified skeleton: only the changes both sources agree on (audit C, B5.2) | audit B5; owner 12-14 |
| **V1** | Extensions / הרחבות | Triads written as 7th chords; 7th chords as 9 / 11 / 13 by function (maj 9 / 6⁹ on I, m9 / m11 on ii, 9 / 13 on V, with ♭9 ♭13 into minor). No new root | [C] Levine ch. 2–3 via LEV-R; memory `dominant-tensions-2026-12-08` (sec. dom → minor ♭9 ♭13, → major 9 13) |
| **V2** | Diatonic subs and secondary dominants / תחליפים דיאטוניים ודומיננטות משניות | iii or vi for I, ii for IV; VI7 (V/ii), II7 (V/V), III7 (V/vi), I7 (V/IV) where the target follows | SPEC-RBI-ROTATION §2 tier 1–2; `reharmSpot` L1–L2; HARMONY-REHARM (theory sections) |
| **V3** | ii–V insertion / שתילת ii–V | A related ii before a dominant (half-bar split), a temporary ii–V into a non-tonic target, sus before V, iii before VI7, ii–V chains | owner 12-13 (`jazz-standards-levels`: "half-bar ii–V insertion"); SPEC-RBI-ROTATION §2 tier 2–3; `reharmSpot` L2, L4 |
| **V4** | Tritone subs / תחליפי טריטון | ♭II7 for V7, tritone subs of the secondary dominants, the related ii of the sub (A♭m7 D♭7), tritone subs in the turnaround | SPEC-RBI-ROTATION §2 tier 3–4; `reharmSpot` L3 |
| **V5** | Passing chords / אקורדי מעבר | Passing ♯I° / ♯IV°, common-tone diminished (C6–C°7–C6), chromatic approach dominants, line cliché (inner chromatic line over one chord), planing | SPEC-RBI-ROTATION §2 tier 2 (passing dim); HARMONY-REHARM §1 (common-tone dim = Harris auxiliary dim); `reharmSpot` L4 (planing, chromatic dominants); memory `standards-chords-only` (line cliché) |
| **V6** | Modal interchange / שאילה מודלית | minor iv (iv6 / iv7), ♭VI7, ♭VII7 (backdoor ii–V), iiø7 in major | SPEC-RBI-ROTATION §2 tier 2–4; `reharmSpot` L2–L3; HARMONY-REHARM (borrowed family) |
| **V7** | Harris 6th-diminished / שש־מוקטן של האריס | A V7 played as one of its 8 chords (the 4 dominants and the 4 minor 6ths), each with its 6th-diminished scale; a moving diminished between 6th chords | `docs/BARRY-HARRIS-THEORY.md` §2–3 (Rees, Smithsonian oral history); `canon-piano-decisions`; owner 2026-11-23 (Fm6, Bm6 rare but valid) |
| **V8** | Coltrane cycle / מחזור קולטריין | Major-thirds cycle over a ii–V–I | SPEC-RBI-ROTATION §2 tier 5; `reharmSpot` L4 |

Two order rules:
- **Track rule.** V7 is the Harris track. On a Harris stage (`subsAllowed` `harris:true`) the only steps are V0, V1 and V7, because Harris rejected mode overlays (SPEC-RBI-ROTATION, Smithsonian p. 26). Off the Harris track V7 is open to comping only, never to the chord-scale solo menus. **[I]**: this keeps the two tracks apart, as SPEC-RBI-ROTATION §6 already does.
- **Group rule.** `NO_SUBS_GROUPS` (the Coltrane standards) take only V0–V1.

**The difference from today's RBI tiers.** Today T2 holds minor iv and passing diminished. The ladder moves them to V6 and V5 (the owner's order puts passing chords and modal interchange after tritone subs). A Level 5 improviser therefore gets V2–V3 devices, not minor iv. This changes which chords appear, not any pass rule. Step 0 of spec-check (`churn.py`) is n/a for that reason. The parity sim (§6.3 S4) shows the new chord counts per level next to today's.

### 2.3 Folk tunes

The ladder applies to the changes of a PD folk tune exactly as to a standard. A folk tune also has a melody, so every device must pass the held-note fit (the melody note on the device's beat must be a chord tone or an available tension of the device; the `subFits` rule). A device that fails is skipped there, and nothing is forced. The melody of a folk tune is never changed by the ladder. Chords built under a **fixed melody note** as an exercise belong to SPEC-REHARM.

### 2.4 Which steps are open (the gate)

Each requirement is gated by the level of its own area (owner 12-13). Owner Q3 asks whether a single "tune richness" level should replace this.

| Level of the credited sub-area | Improvisation (solo chorus, lines, vocabulary) | Comping | Ear (spot the sub) |
|---|---|---|---|
| L0–L2 | V0 | V0 | — |
| L3 | V0 | V0–V1 | — |
| L4 | V0–V1 | V0–V1 | from Ear spot L1: V2 diatonic subs |
| L5 | V0–V3 | V0–V2 | L2: V2–V3, backdoor |
| L6 | V0–V4 | V0–V3 | L3: V4, V6 |
| L7 | V0–V6 | V0–V5 | L4: V3 chains, V5, V8 |
| L8 | V0–V6, V8 | V0–V7 | — |

- **Improvisation** keeps today's gate: no device before Level 5 (`subsAllowed`). L5–L8 follow `rotTierOf(level) = level − 3` (T2→V3, T3→V4, T4→V6, T5→V8). V1 at L4 is new **[I]**: extensions change the menu's top tension, not a chord.
- **Comping** gates are **[I] guess**, one step behind improvisation, because a comping step changes what the hands must voice. They are calibrated against the comping voicing ladder (`chartDrills` `VOICINGS` and the comping L-levels of `piano-depth/D-comping-solo-improv.md`); the sim is §6.3 S4.
- **Ear** keeps the four ear levels of `reharmSpot` as quiz groups over ladder devices (§2.8).

**The step of one take.** The variation engine picks it. The newest open step leads 1 take in 3 (**guess**, `VARIANT_NEW_SHARE = 1/3`); the other takes rotate the lower open steps (memory `lead-rotation-rule`). Within a step, the devices and their places come from a seed (tune id + session id + take number), so two takes in a row never show the same chart (memory `key-session-must-develop`). A hard-bar loop (§1.6) keeps the take's variant until the spot is cleared, so the learner fixes the same chords they missed.

### 2.5 The ladder in the load model

The variant step is the **material's own cost** in SPEC-VARIATION-LOAD (owner Q1), not a 16th axis in `matrix.json`:

`materialCost(step, chart) = Σ_bars (changes per bar after the variant) × w(step)`, with `w = 1.0, 1.0, 1.1, 1.2, 1.3, 1.4, 1.4, 1.5, 1.8` for V0…V8 (**guess**; replaced by the learned tempo-ratio signal of SPEC-VARIATION-LOAD §6 once 20 takes per step exist).

The effects of this choice:
- the combination count cap (one new axis per take) is untouched;
- a richer step lowers the start tempo through the same tempo-ratio rule as any heavier material;
- `matrix.json` needs no new column. The compatibility of the variant with each axis is "any", except `constraints` (an improv rule cell): a V5+ variant with a 2-chord-per-bar rule pushes density, so the load budget decides.

### 2.6 Display of the chosen variant

`VariantTag = { source: 'ladder' | 'reharm'; step: 'V0'…'V8' | string; label: Bi; changed: number[] }`.

Every chart view (`ScoreView layout='chart'`, the staff layout with chords, ear cards, the chart page) shows:
- **a header label**: "Changes: + ii–V" / "אקורדים: + ii–V" (the base shows "Changes: base"). The step name is the one from §2.2;
- **altered bars**: the existing purple corner tab `cc-tab.changed` on every bar in `changed`;
- **a legend** under the chart (memory `symbol-legend`), one line per mark in use: lemon strip = now; hatching = loop; purple corner = chord changed from the base; teal ✓ = bar clean; pink ✕ = bar missed (after a take);
- **a "Show base" toggle** that swaps the cells to V0 for a look (not during a timed take; **[I]**).

ChartPlayer today never shows a variant (audit C). After this spec it shows the take's variant like every other view.

### 2.7 The seam to SPEC-REHARM

`pieceFromChart` accepts `variant: VariantInput = { kind: 'ladder'; step } | { kind: 'reharm'; text: string; changed: number[]; label: Bi }`. A reharm input is chart text that SPEC-REHARM has already produced. The chart player:
- does not check it (SPEC-REHARM owns its rules, `checkMelody` or its successor);
- parses, transposes, renders and grades it like any chart, with `source:'reharm'` and the label SPEC-REHARM gives;
- shows the same purple corner on `changed` bars, with the legend line "Purple corner: chord from your reharm" / "פינה סגולה: אקורד מההרמוניזציה שלכם".

The ladder is never applied on top of a reharm input (**[I]**, so the two rule sets do not compound). ReharmStudio's preview chart already renders through `ChordChart`. It moves to `ScoreView layout='chart'` with this input, and nothing else in `reharm.ts` changes here.

### 2.8 Migration of the generators

| Today | After |
|---|---|
| `rotation.ts insertSubs`, `subCap` | moved into `src/engine/harmony/variant.ts` as `applyVariant(spans, step, key, meter, ctx)`; `rotation.ts` imports it; the tier argument is replaced by the step |
| `stageGen.ts rotTierOf`, `subsAllowed`, `NO_SUBS_GROUPS` | kept as the improvisation gate inputs; `openSteps(area, level, ctx)` in `variant.ts` reads them |
| `reharmSpot.ts SubKind`, `SUB_NAMES` | replaced by `VariantDevice` ids and names in `variant.ts` (one vocabulary); `LEVEL_SUBS` becomes `EAR_GROUPS: VariantDevice[][]` (same four groups, same pools) |
| `reharmSpot.ts BASES` (synthetic bases) | kept for the ear quiz; may also draw a 4-bar span from an open standard **[I]** |
| no extensions rung | V1 in `variant.ts`; comping voicings read the written extension |
| `reharm.ts`, `RH_SETS`, ReharmStudio logic | unchanged here; owned by SPEC-REHARM; display through §2.7 |

---

## 3. Grading a chart take

### 3.1 What is measured per take

| Measure | Function (existing unless marked) | Unit | Used for |
|---|---|---|---|
| Chord tones and voicing | `gradeComp` marks `ok` / `chord` / `miss` per attack and `barMarks`; `gradeVoicings` for voice-leading parts; `analyzeFreeCompTake` for free comping | guide tones (3rd, 7th) present; wrong pcs; the step's required tension (V1+: the written extension when the comping level requires it) | verdict (as today) + trouble |
| Timing to the changes | `gradeComp` `offsets` against the rhythm's placement (`RHYTHMS`, anticipations allowed by the pattern) | ms and % of beat per change | verdict (as today) + trouble |
| Comping rhythm | the rhythm id of the take (`whole`, `charleston`, `reverse`, `garland`, `anticip`, `four`) | hits at the pattern's places / pattern hits | **shadow only (new)** |
| Lines / improv | `improvReportBy`, `rotationSheet`, the stage's rule tabs | strong-beat chord tones, rule hits | verdict (as today) + trouble for `free` |
| Per-bar chord-tone share, change-timing spread, rhythm match | new, `chartShadow(take)` in `engine/piece/chartShadow.ts` | per bar | **shadow only (new)** |

### 3.2 The verdict is frozen

The take's verdict is the existing one for its part: `repVerdict` / `missGrade` on `TakeMetrics` (comp, bass and lines have expected notes) or the RBI stage grade (`free`). No threshold changes (memory `pass-rule-freeze`). The new measures in §3.1 are written to the shadow log only and are reviewed with the 2027-01-08 shadow review (memory `shadow-review-2027-01-08`). Per-bar difficulty (§1.6) orders the coaching only; it never passes or fails a take.

### 3.3 Feedback

One line, by severity (SPEC-DIAGNOSTIC-FEEDBACK; memories `never-bare-not-yet`, `practice-feedback-short`). It names the bar, the measured value against the target, and the next step:

- en: "Bar 14 · G7♭9: the 7th (F) was missing. Next: bars 13–14 without the click."
- he: "תיבה 14 · <bdi dir="ltr">G7♭9</bdi>: חסר הספטים (<bdi>F</bdi>). הבא: תיבות <bdi dir="ltr">13–14</bdi> בלי קליק."
- en: "Bar 6 at ♩96: the change came 190 ms late (aim within 125 ms). Next: loop bars 5–6."
- he: "תיבה 6 ב־<bdi dir="ltr">♩96</bdi>: האקורד נכנס באיחור של <bdi dir="ltr">190 ms</bdi> (יעד: עד <bdi dir="ltr">125 ms</bdi>). הבא: לופ על תיבות <bdi dir="ltr">5–6</bdi>."

The 125 ms target is `COMP_WIN` (0.2 beat) converted at the take tempo. The line computes it from the constant; it is never hard-coded. A clean take says what held ("All 32 bars on the changes · ♩112"), never a zero (memory `no-discouraging-zeros`). A "Why?" expander can explain the device of a changed bar ("D♭7 = tritone sub of G7"; memory `compact-questions-feedback`).

### 3.4 Inputs

- **MIDI**: everything is measured.
- **Mic, piano**: chord pitch sets are unreliable, so voicing is **"not measured"** (shown as such, never guessed). Timing to the changes is measured from onsets when the mic path gives them.
- **Mic, voice** (sung lines on a chart): `improvReportBy` as today; voicing n/a.
- **Guitar**: voicing through `guitarAnalyze` / `guitarMic` where defined, else "not measured".
- **None** (listen mode): no grade.

---

## 4. Transposition: the keys open at the learner's level

### 4.1 The rule

A standard (and a folk tune's changes) is practised in **every key from day one** (keySets header: practice is open in all 12). The **required** keys for credit come from `keySet(sub, level, form)` in `practice/keySets.ts`:

| The take credits | Table | Example: Autumn Leaves (home G minor), comping, Level 4 |
|---|---|---|
| Comping, vocabulary, lines (improvisation) | `K_I(L)` | `K_I(4).min` = D, A, E, G, B minor → 5 keys, G minor included |
| Left hand, melody with chords (folk), building, connecting | `K_H(L)` | `K_H(L)` by mode |
| Ear (spot the sub) | n/a: ear items are key-free in credit | — |

- The **form** (major or minor) is the tune's home mode (`StandardRecord.home.minor`). A tune that modulates is keyed by its home.
- **Key offset** = `key.pc − home.pc`, spelled by key (`stdKey.ts`). Sharp-key spellings follow `sharpKey`. A double accidental in any of the 12 keys fails the guard test (T6).
- **Range check per key**: a voicing or walking line that leaves the instrument's range in a key is moved by an octave by the existing voicing code. The bass E1 floor and the guitar fret range are checked per key by test T6.
- **Fixed-key tunes** (Autumn Leaves Gm, Blue Bossa Cm, Giant Steps B) are still required in every key of the set (audit B4.5). The home key is always offered first.
- **Partial forms** (Misty A only, Never Another first 16): credit counts for the part only, shown as "A section"; the tune is not "learned" until its full form exists in the record (audit B4.6; **[I]**).

### 4.2 Learned per key, shown per key

"Learned" for the tune at a level = learned (one clean whole run at target, memory `piece-learned-one-run`) in every required key, at the level's variant step. Extra keys beyond the set are shown and kept ("extra keys count", owner 12-13), never required. The chart header shows the key of the take and the progress: "Key: B♭ · 3 of 5 keys" / "סולם: <bdi>B♭</bdi> · 3 מתוך 5 סולמות". The count only rises from the first learned key, so a beginner never sees "0 of N" (`no-discouraging-zeros`); until then the header reads "Key: C · first key".

### 4.3 Wiring (code sites)

| Site | Change |
|---|---|
| `StandardRecord` (audit B5.1, new `content/standards/records.ts`) | `home: KeyRef`, `form`, `parts`, `level`; the one key table |
| `stdKey.ts` | `standardHome(id)` reads the record; `STANDARD_HOME` is deleted after migration |
| `practice/keySets.ts` | no change to the tables; a new helper `tuneKeys(rec, sub, level)` returns `KeyRef[]` in the home mode, home key first |
| Item ids | `std:<id>~<keyId>` (`keyId` from keySets). The old `std~<offset>` progress is migrated by `offset + home.pc` (pure, one-time, in `repState` load) |
| Repertoire / chart page | shows the required set, the learned keys, and the next key the coach picks (the weakest required key first, like the key spiral) |

---

## 5. Screens

Mockup: `docs/mock-chart-player.html`. It shows Hebrew and English at 390 px (chart take; after a take) and at 1280 px (take with the side panel), built from the app tokens (`studio.css`, `feedback.css` `cc-*`) in the visual language of `mock-piece-variants.html` and `mock-variation-axes.html`. It shows the cursor, the current-bar highlight, a hard-bar loop, the variant label with its legend, and the key. Every exercise screen fits one screen with no scroll.

**Differences from today's screens**, listed per CLAUDE.md:
1. ChartPlayer's BPM stepper and style picker row are gone from the take screen. Tempo is the coach's, shown in the header ("♩112 · tune tempo"). Style and Jam are on the tune page (owner Q4).
2. A new header line: key and key progress, and the variant label.
3. A legend row under the chart. ChartPlayer shows none today.
4. The loop is the coach's spot chunk, with a one-line spot card ("Bars 13–14 · fast change · 2 of 3 clean at ♩112"), instead of a free bar-range selection.
5. The ScaleRotation lead sheet is drawn by the same chart (scale names under the chord), not by its own grid.
6. The after-take card is the one-line feedback of §3.3 with "Again" and "Next" (no score number).

---

## 6. Tests and sims

### 6.1 Tests (new files under `tests/`)

| ID | File | Asserts |
|---|---|---|
| T1 | `chartPiece.test.ts` | `pieceFromChart` for every standard × V0: bar count = the record's form; `chords` equal `parseChart`; boundaries at form letters; a melody on a standard throws |
| T2 | `chartOneClock.test.ts` (guard) | no `setInterval` / `requestAnimationFrame` in `Charts.tsx`, `ScaleRotation.tsx`, `CompCaller.tsx`, `ImprovStudio.tsx`; every file that renders `ChordChart` does so via `ScoreView` (grep) |
| T3 | `chartCellsParity.test.ts` | ChordChart cells from `chartCells(piece)` equal today's `chartCells(drill)` and LeadSheet cells for every chart drill and RBI stage (before the delete) |
| T4 | `harmonicVariant.test.ts` | every standard and folk tune × every open step × 12 keys parses; bar count equals the base; bars outside `changed` equal the base; steps are monotone (each step's chord count ≥ the step below); the Harris rule (V2–V6, V8 never on a Harris stage); `NO_SUBS_GROUPS` stay V0–V1; folk melody fit (no device on a clashing held note) |
| T5 | `variantVocab.test.ts` | `EAR_GROUPS` pools equal today's `LEVEL_SUBS` pools by device; no second device list outside `variant.ts` and `reharm.ts` (grep) |
| T6 | `tuneKeys.test.ts` | `tuneKeys` returns `keySet` in the home mode, home first; every standard in 12 keys spells with no double accidentals; bass and guitar ranges hold; old `std~offset` ids migrate to `std:<id>~<keyId>` |
| T7 | `chartTrouble.test.ts` | replay: a chart take with misses in bars 5–6 twice → the coach goes to the spot (5–6 plus bar 4), offers the untimed pass first, does not drop the tune tempo, exits only after 2–3 clean at the tune tempo (constants from coach.ts, never hard-coded) |
| T8 | `chartFeedback.test.ts` | every line names a bar, a measured value, a target and a next step (en + he); no zero on a clean take; `<bdi>` around chord names, ranges and tempos, none around a list |
| e2e | `e2e/playhead.spec.ts` (extend) | the chart strip changes on each bar's real first beat at 390 and 1280 px; the staff playhead test still passes |

Run rule: only these files, in UTC and local time (CLAUDE.md). The full suite runs in CI.

### 6.2 What is not tested here

The verdict functions (`repVerdict`, `missGrade`, `gradeComp`) are unchanged, and their existing tests cover them.

### 6.3 Sims (`src/engine/measure/sim/pieceSim.ts` with a chart piece)

- **S1 adversarial on the chart spot loop**, through the real coach. Lucky-sloppy p = 0.3 / 0.5 / 0.7 per bar. Gates (spec-check §2): p = 0.3 leaves a spot at the tune tempo in at most about 40 % of runs; p = 0.5 in at least about 75 %.
- **S2 memoriser.** The same tune, same key and same step on every take. Because the step rotates, devices are seeded and keys rotate, the learner meets a new chart at least 2 takes in 3. Freshness decay (`repState`, SPEC-AREA-MEASURE §1.2) means repeated identical takes earn no faster credit than fresh ones.
- **S3 returner** after 2 weeks and after 3 months. Trouble memory opens the old spots, and the tempo starts from the `retentionOf` refresh (unchanged).
- **S4 ladder parity.** Per improvisation level L5–L8, the device counts per chorus under today's tiers and under the ladder. Expected: L5 loses minor iv and passing dim and gains ii–V insertion. Reported to the owner as a table, not gated.
- **S5 strong player** placed at Comping L7. The first take is at V0–V5 in K_I(7) (all 12 keys), with no forced slow-down beyond the tempo-ratio start.
- **Calibration:** the `barDifficulty` weights and `materialCost` weights are fitted on the two calibration accounts' chart logs once 20 takes per step exist (memory `calibration-accounts`).

### 6.4 Build order (one engine owner at a time)

1. Data, `pieceFromChart`, `chartCells(piece)`, T1, T3.
2. One clock and `useTakeClock`; migrate Charts, then ScaleRotation, CompCaller, ImprovStudio; T2 and e2e.
3. Coach, tempo and frame on the chart `Piece`; T7.
4. `variant.ts` (wrap `insertSubs`, ear vocabulary), display tag and legend; T4, T5.
5. Keys and records wiring; T6.
6. Delete `LeadSheet`, the timers, the stepper, `STANDARD_HOME`. Then a no-two-layers grep.

---

## 7. Spec-check answers (checklist §1)

1. **Evidence unit**: a take of a chart chunk (or the whole form). Clean = the frozen verdict of its part (§3.2). Numbers per level are unchanged from the part's existing verdict.
2. **Pass rule**: unchanged. "Learned" = one clean whole run at target in each required key (`piece-learned-one-run`); spot exit = 2–3 clean in a row (piece-spot-fix). Trouble memory uses the coach's existing rule (2 different days); cold runs use sessions ≥ 2 h apart (`COLD_GAP_H`). Both are unchanged.
3. **Memory vs skill**: yes, a tune can be memorised. Mitigation: variant rotation, keys, freshness decay (S2).
4. **Take → tier → level**: through `creditOf` / `axisRankStageA` / `promote()` and SPEC-LEVELS-BY-COMBINATION's load-weighted credit. No new scorer.
5. **Ready / round / level**: unchanged (SPEC-PROGRESS-MODEL). Retry and refresh come from `repState` (`REFRESH_DAYS`, `retentionOf`).
6. **Challenge keeps rising**: the variant step and keys rise with the sub-area level; the challenge ladder is unchanged.
7. **Courses**:
   - piano: all of this spec;
   - guitar: comping and lines on the chart, voicing via guitar analysis;
   - bass: walking or root lines (chord tone on beat 1, timing to the change), no voicing;
   - voice: sung lines (`improvReportBy`), no voicing;
   - drums: the chart is form and hits only; the ladder is n/a (no chords), hard bars = form and fill hits;
   - ear: spot the sub on the ladder vocabulary.
8. **Modules**:
   - key session, By topic and daily workout: the chart drills through the same `Piece`;
   - licks: a lick is placed on chart bars (`cc-lick`, unchanged);
   - piece coach: yes, the chart is a piece;
   - level test and rounds: a round may sample a chart in a required key (keySets `roundKeyCount`);
   - My song: n/a (an audio stem, no chart);
   - games: unchanged (adv games read chart text through `parseChart`).
9. **Inputs**: §3.4. "Not measured" is shown and never guessed.
10. **Beginner day 1**: Comping L0 shows a 12-bar blues or a 4-bar vamp in C (K_I(0) = C) at V0. The header reads "Key: C · first key"; nothing reads 0.
11. **Returner**: S3.
12. **Strong player**: S5.
13. **Teacher view**: the same chart with per-bar marks and the variant label; the class queue is unchanged.
14. **Offline, reload, device switch**: the plan state is the piece coach's `PlanState` (saved as today). A reload mid-loop resumes on the same chunk and variant seed (`never-lose-progress`).
15. **Gaming**:
    - a slow tempo cannot pass the target;
    - comping one held chord per bar fails timing on multi-change bars;
    - a tiny session gets no credit until a whole run at target;
    - warm-up takes are not credited (`takeRole`).
16. **Wrongly held back**:
    - a mic pianist (voicing "not measured", timing still credited);
    - a partial-form tune (credited as its part);
    - an L5 improviser whose new devices are harder (the tempo-ratio start lowers the tempo, and no pass rule changes).
17. **Constants**: `barDifficulty` weights, `materialCost` weights, `VARIANT_NEW_SHARE`, the comping gate, the trouble weight in a new key: all **guess**, calibrated by S1–S5 and the calibration accounts. Every other number is an existing constant.
18–19a. **Display**: the mockup covers Hebrew and English at 390 and 1280 px with the longest real data (Stella by Starlight, 32 bars, `A♭7♯11`, "3 of 5 keys"). The build gets real screenshots (CLAUDE.md) at 390, 320 and 1280.
20. **No two layers**: §1.9 and §2.8 list what is deleted; T2 and T5 are grep guards.
21. **Amendments**: §8.
22. **Owner principles checked**: one engine per concern, mockup first, `<bdi>` rules, no emoji, legend, text fits, one screen, verified theory only (each step sourced), no Claude-composed music (the ladder only alters chords of sourced charts), frozen pass rules, `tempo-is-density`, `lead-rotation-rule`, `standards-chords-only`, `jazz-standards-levels` (gate per own area), `course-priority-order` (piano first).

**Step 0 (resolution gate)**: n/a. No rule, threshold or sim target changes; new measures are shadow only. The RBI device re-ordering (§2.2) changes content order, not a rule. S4 reports its effect.

---

## 8. Amendments to other specs

| Spec | Amendment |
|---|---|
| SPEC-RBI-ROTATION §2 | the tier table becomes a view of ladder steps V2–V6, V8 (§2.2); minor iv and passing dim move to V6 and V5 |
| SPEC-VARIATION-LOAD | the variant step is the material's own cost (§2.5); no new axis in `matrix.json` |
| SPEC-LEVELS-BY-COMBINATION | a chart take credits like any take; the chart's variant step is a level component of "learned" for standards (via `jazz-standards-levels`) |
| SPEC-PRACTICE-BY-SUBAREA §4 | `tuneKeys` wires K_I / K_H to standards and folk changes |
| HARMONY-REHARM.md | the theory sections stay canonical; the head-reharm code path moves to SPEC-REHARM (when written) |
| SPEC-TEMPO-ARC (pending) | receives density and complexity inputs from §1.7 |
| SPEC-REHARM (pending) | owns `reharm.ts`; produces `VariantInput {kind:'reharm'}` for display (§2.7) |

---

## 9. Owner questions

**Q1. The richer chord versions: material or axis?**
Should a richer version of the changes count as the tune's own difficulty (it lowers the start tempo) or as a separate variation axis that uses up one of the take's axis slots?
Default: **the tune's own difficulty** (no new axis).
he: גרסה עשירה של האקורדים נחשבת קושי של השיר עצמו, לא ציר נוסף. ברירת מחדל: קושי השיר.

**Q2. A hard bar in free improvisation.**
When there are no expected notes, a bar is "hard" when its rule check failed (a chord tone on a strong beat, the stage rule) in 2 takes or in 2 sessions.
Default: **yes, as written** (§1.6).
he: תיבה קשה באלתור חופשי = תיבה שבדיקת הכלל נכשלה בה פעמיים. ברירת מחדל: כן.

**Q3. Who opens the richer versions?**
Each area's own level (improvisation for solos, comping for comping, ear for the quiz), or one combined "tune richness" level?
Default: **each area's own level** (your 12-13 rule).
he: כל תחום פותח את הגרסאות לפי הרמה שלו (אלתור, ליווי, שמיעה). ברירת מחדל: לפי תחום.

**Q4. Keep a free "Jam" mode?**
The take has no BPM stepper any more; the coach sets the tempo. Keep a Jam mode on the tune page: your tempo, the band plays, no coach and no credit.
Default: **yes, keep Jam** (no credit).
he: להשאיר מצב ג׳אם חופשי: טמפו שלכם, בלי מאמן ובלי קרדיט. ברירת מחדל: כן.

---

## 10. Known limits and open items (not owner questions)

1. **Trouble counts days, not sessions.** `troubleBars` needs 2 different calendar days, while memory `sessions-not-days` says measurement counts sessions. This spec does not change it: it is a coach rule shared with every piece, and Step 0 says freeze. It is listed for the 2027-01-08 shadow review.
2. **Mic comping earns no credit** (§3.4) until a reliable pitch-set detector exists (memory `mic-follower-pivot`).
3. **No chart is verified yet** (audit B1). V0 is "the verified skeleton" only once `StandardRecord.status = 'verified'`. Until then V0 is the stored chart, and level gates treat it as the audit's B5.3 rule says.
4. **SPEC-TEMPO-ARC** may replace `d_dense` as the tempo input. §1.7 names the inputs only.
5. **`devices.ts` refactor order** depends on which of this spec and SPEC-REHARM builds first (§2.1).

Red team round 1 (2026-12-14, fresh context): 4 blockers and 8 majors applied:
- device ownership and the shared device module;
- the `insertSubs` wrap, with the tiers frozen;
- the verdict profile kept `timed`;
- trouble written into `be` / `cf`;
- free takes as RBI stages;
- gate `min()` and the Harris row;
- empty and home-less key sets, and partial forms;
- the id mapping without renames;
- per-key plans and `RepLog.step`;
- chart `Piece` fields, floors and stages;
- `HarmonySpan` metadata kept, and no melody claim;
- mic credit.

The 3 minors (ear column, test wording, API names) were also applied.
