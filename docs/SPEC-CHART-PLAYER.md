# SPEC — The chart player: a running chord chart as a layout of the one notation engine (v1.1, 2026-12-15)
Doc status: draft — v1.1 for owner review: a chord chart is a `Piece` with `layout:'chart'` and `source:'chart'` built by `pieceFromChart`, sharing the one cursor, clock, parser, key table, loop, hard-bar coach (chart faults in `RepLog.be` / `cf`), tempo engine and session frame; the seven duplicate layers and their migration; one `HarmonicVariant` ladder of a tune's changes for improvisation and comping (V0–V8, each step sourced; today's RBI tiers frozen with a parity test; device chord math called from `reharm.ts` as a library), with reharm owned by SPEC-REHARM v2 and shown through a display seam; grading with the `timed` verdict frozen and new measures in shadow (mic comping earns no credit); keys from the shared rotation with no home key (SPEC-STANDARDS-LIBRARY §3.0); mockup `docs/mock-chart-player.html`; tests and sims; red-team rounds 1–2 applied; docs only, 4 owner questions (2026-12-15)

**Brief.** Owner decision 2026-12-14: the running chord chart is a **variant of the one notation engine**, not a separate engine. It shares:
- the cursor and current-bar highlight;
- the chunking, hard-bar and spot-fix coach;
- the tempo engine;
- the session frame.

On a chart, a hard bar is a fast chord change, an unusual chord, a missed voicing or a timing slip.

**Owner decisions that bound this spec.**
1. **Reharm is a separate topic** (owner 2026-12-14): building chords under fixed melody notes, even under one held note.
   - SPEC-REHARM v2 owns `reharm.ts`, the rule-based reharm, and the fold of `reharmSpot.ts` into `reharm.ts` (its G-R2).
   - This spec's ladder covers only **richer versions of a tune's changes** (extensions, substitutions, passing chords) for improvisation and comping.
   - The chart player keeps one seam: it shows a chart that a reharm take produced, and plays it under the piece-coach frame (§2.7).
2. **Standards have no home key in practice** (SPEC-STANDARDS-LIBRARY v1.2 §3.0). The key of a take comes from the one shared key rotation (§4).

**Inputs.** `docs/AUDIT-CHART-PLAYER-STANDARDS-2026-12-14.md` parts A and C. The code facts below were checked against `src` on 2026-12-14/15.

Memory:
- `staff-playhead`, `piece-spot-fix`, `standards-chords-only`, `jazz-standards-levels`;
- `tempo-is-density`, `miss-drop-by-severity`, `rubato-then-tempo`;
- `unified-engines`, `no-two-layers`, `pass-rule-freeze`, `never-bare-not-yet`;
- `exercise-fits-one-screen`, `symbol-legend`, `lead-rotation-rule`, `spiral-one-engine-two-axes`.

Specs:
- SPEC-REHARM v2 (§11.3 the chart-player seam, G-R2, G-R16);
- SPEC-STANDARDS-LIBRARY v1.2 (`StandardRecord`, §3.0 keys, item ids);
- SPEC-VARIATION-LOAD v1.1 (§18, `docs/piano-depth/matrix.json`);
- SPEC-LEVELS-BY-COMBINATION v1.1;
- SPEC-PRACTICE-BY-SUBAREA v2.1 §4 (`practice/keySets.ts`, `practice/keyState.ts`);
- SPEC-RBI-ROTATION;
- `docs/HARMONY-REHARM.md`, `docs/BARRY-HARRIS-THEORY.md`.

SPEC-TEMPO-ARC is pending. This spec names the inputs it hands to it (§1.7) and does not define the arc.

Marks:
- **[I]** = my inference or design choice, with no outside source;
- **[C]** = common practice in mainstream jazz texts (Levine, *The Jazz Theory Book*, 1995; Aebersold; Nettles & Graf), as tagged in `docs/research/CHORD-SCALE-ROTATION.md`; the page was not checked this session;
- **guess** = a number with no source, which carries a calibration plan.

---

## 0. What changes, in one table

| Concern | Today (audit A1–A2) | After this spec |
|---|---|---|
| Data | `ParsedChart` (charts.ts), `leadsheet.ts` cells, `chartCells(drill, m)`; pieces separate | One `Piece`, `source:'chart'`, `layout:'chart'`, `chords[]`, built by `pieceFromChart` (§1.1) |
| Renderer | `ChordChart`, `ScaleRotation.LeadSheet`, `StaffChord/ChordRow` | `ScoreView layout='chart'` → `ChordChart` (the one leaf); `LeadSheet` deleted; `StaffChord` reads `Piece.chords` (§1.2) |
| Cursor | drill `beat`; own `now` per screen | `cursorSource` from `engine/playhead.ts` (`cursorBeatAt`, `frameLead`) (§1.3) |
| Clock | 4 `setInterval` in `Charts.tsx`, rAF in `ScaleRotation`, `setInterval` in `CompCaller`, own t0 in `ImprovStudio`, the drill take clock | One: the drill take clock (`piano.playTimeline` + `countInAt`) through a new hook `useTakeClock`; `chartBacking` becomes a band-events provider (§1.4) |
| Loop | `sliceDrill` vs `sliceChart` + Charts loop state | One: `chunkDrill` → `sliceDrill` (§1.5) |
| Hard bars | piece `Trouble` (across days) vs drill `missBars` (one take) | One: `troubleOf` / `troubleBars` on the chart `Piece`, chart faults written into `RepLog.be` and the new `RepLog.cf` (§1.6) |
| Tempo | `tempoRule` for drills; a bare BPM stepper on Charts and ScaleRotation | One: `PlanState.target`, `tempoStep`, `tempoRule`, ladder, challenge; arc inputs for SPEC-TEMPO-ARC (§1.7) |
| Frame | drill frame for chart drills; none for ChartPlayer | the piece frame (`piece/stages.ts` `FlowState`) with a chart stage list (§1.8) |
| Keys | `STANDARD_HOME`, `references.ts appKey`, `chartHome`; home key preferred | One key table from `StandardRecord` (SPEC-STANDARDS-LIBRARY); the take key from the shared rotation; no home preference (§4) |
| Richer changes | `rotation.ts insertSubs` (T1–T5); no extensions rung; ChartPlayer shows no variant | One `HarmonicVariant` ladder V0–V8 (`engine/harmony/variant.ts`) that calls `reharm.ts` builders as a library; shown on every chart with a label and legend (§2) |
| Reharm | `reharm.ts` + ReharmStudio | owned by SPEC-REHARM v2; the chart player only displays and plays its output (§2.7) |

---

## 1. The model: `Piece` with `layout:'chart'`

### 1.1 Data and `pieceFromChart`

`src/engine/piece/score.ts` gets additive fields; old saved pieces load unchanged.

```ts
interface PieceChord {                    // at, dur in beats within / over the bar
  bar: number; at: number; dur: number; sym: string;
  fn?: Fn; sub?: HarmonySpan['sub'];      // the HarmonySpan metadata of rotation.ts, kept so the RBI menus,
  area?: KeyCentre;                       //   assignScales and rotationSheet read spans, never re-derive them from text
  dev?: string;                           // the ladder device or reharm rule that wrote this chord (absent on base chords)
}
interface Piece {
  // … existing
  source: 'musicxml' | 'midi' | 'chart';  // 'chart' is new; fifths = the key signature of the take key
  layout?: 'staff' | 'chart';             // default 'staff'
  chords?: PieceChord[];                  // the changes after the variant and the key are applied
  chart?: {
    src: string;                          // 'std:autumn' | 'folk:<id>' | 'drill:<id>' | 'reharm:<take id>'
    orig: Home;                           // stdKey.ts Home {key, minor?}: the record's original key, a catalogue fact used only to transpose
    key: Home;                            // the take key, from the shared rotation (§4)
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
  key: Home; variant: VariantInput; part: Piece['chart']['part'];
  style?: ChartStyle; meter?: number; bpm: number; expected?: PieceNote[];
}): Piece
```

Steps, in order:
1. `parseChart(text, meter)`, the **one** parser (charts.ts). For a standard the text is `chartText(record)` (SPEC-STANDARDS-LIBRARY).
2. `harmonyOf` → `HarmonySpan[]`, then the variant: `applyVariant` for a ladder step (§2), or the supplied chart text for a reharm input (§2.7).
3. Transpose by `key − orig`, spelled by key (`stdKey.ts` `moved`, `rootIn`, `sharpKey`).
4. Emit `bars` with `boundary` at form-letter changes (`segment()` already prefers boundaries as chunk edges) and `chords` with their span metadata.
5. `notes`: the expected part when the drill defines one: `chartDrills` comping voicings and rhythm, a bass line, a lick line. They are empty for `part:'free'`, and grading then reads the stage rules (§3.2).
6. `npb` for the tempo floor (`planSeed`, `barFloors`, `floorOf`) = the expected part's attacks per beat. For `free` it is the stage's line density: eighth lines = 2 (**guess**). It is never undefined; test T1 covers an empty-notes chart.

`ChartSource` is the one input type for:
- standards (`StandardRecord`);
- PD folk tunes with chords;
- generated drill charts (`chartDrills`, `gigDrills`, `TuneLadder` steps);
- the RBI and Harris stage forms (`stageGen`).

A melody on a standard is refused (memory `standards-chords-only`; the guard test is SPEC-STANDARDS-LIBRARY's). A folk tune's melody is shown only in the staff layout, never in the chart cells.

`Drill` gets one new optional field, `piece?: Piece`, set by `chunkDrill` for chart drills. These files are new:
- `fromChart.ts`, `chartShadow.ts`;
- `engine/harmony/variant.ts`;
- `ui/useTakeClock.ts`.

### 1.2 One renderer

`ScoreView` gets `layout?: 'staff' | 'chart'`. For `'chart'` it renders `ChordChart`, with the props mapped one to one:

| ScoreView prop | ChordChart prop |
|---|---|
| `cursorBeat` | `beat` (the `.now` strip and the `.cc-progress` underline) |
| `rangeFrom` / `rangeTo` | `loop` (hatched bars) |
| `activeBar` | `sel` |
| `onBar` | `onBar` |
| `marks` per bar | `cells[i].tab` (`ok` / `bad` / `changed`) |
| width | `page` (8 bars at 390 px, 16 at 1280 px) |

`cells` come from one function, `chartCells(piece, m?)`. Today's `chartCells(drill, m)` gets the new first argument; `m`, the take's metrics, still sets the per-bar tabs. Scale names under a chord (RBI) are `cells[i].note`, which ChordChart already supports. That is the whole of `ScaleRotation.LeadSheet`, so `LeadSheet` is deleted. The staff layout with chords uses `Piece.chords` through `StaffChord` and parses no copy of its own.

### 1.3 One cursor

Every layout takes `cursorSource` (already a ScoreView prop), fed by `cursorBeatAt(drill, bpm, ms)` with `frameLead()`.

The chart cursor moves by **real onsets**. The bar strip changes on the bar's first beat in the timeline. The in-bar underline advances by beat within the bar's real length: a 2-beat bar in 4/4 fills in 2 beats. It is cell-based, so the staff-playhead "% of container" bug cannot occur. The staff layout keeps `glidePos` / `nowX` against the SVG box (memory `staff-playhead`).

### 1.4 One clock

`Charts.tsx` ChartPlayer, `ScaleRotation`, `CompCaller` and `ImprovStudio` stop owning timers. Each calls the drill take clock (`piano.playTimeline` with `countInAt`) through a new hook, `useTakeClock` (lifted out of `DrillTake.tsx`; **[I]** name), and gets `cursorBeat` back.

`chartBacking` becomes a band-events provider in the shape of `bandTimeline.drillBandHits`, so the backing, the click and the cursor share t0. The rule "count-in + click + visual now-cue" (memory `timing-cue-always`) is then met in one place.

### 1.5 One loop

A loop is a `Chunk` of the plan: `chunkDrill` → `sliceDrill` slices the drill, its chart and its band events. `loopBpm`, `LOOP_PASSES` and `LOOP_MAX` are unchanged. `charts.ts sliceChart` stays only as the text helper that `sliceDrill` calls; no screen calls it. Tapping bars to loop creates a `spot` chunk through the coach (`CoachEvent`), so it is logged and remembered.

### 1.6 One hard-bar coach

`coach.segment`, `troubleOf`, `troubleBars` and `recordRep` run unchanged on the chart `Piece`.

**A priori difficulty.** `barDifficulty(p, target)` gets a chart branch when `p.layout === 'chart'`. It orders chunks and picks the first spot. It never passes or fails a take.
- `d_dense` = the part's expected attacks per second at the target (comp rhythm hits, bass notes, line notes);
- `d_change` = chord changes in the bar per second;
- `d_jump` = 1 when the root motion is not a 4th or 5th, a half step or the same root, plus 1 for a chord quality not met in the previous 8 bars;
- `barDifficulty = d_dense + 0.5·d_change + 0.5·d_jump` (**guess** weights; calibrated in §6.3).

It is on the same per-second scale as the staff branch, so `segment()`'s `d − med > 1` gate is unchanged. Comping rates vary less than melody density, so a priori spots are rare on a chart. Measured trouble drives the coach.

**Measured trouble: the definition of a hard bar on a chart.** The chart analyser writes each fault into the `RepLog` fields that `troubleOf` already reads. Each fault adds 1 to `be[bar]`, and the worst bar sets `bar`. A new optional field, `RepLog.cf?: Record<number, ChartFault[]>`, stores the kind of fault for feedback and the shadow log. `troubleOf` does not read it.

| Fault (`ChartFault`) | Counted when | Source |
|---|---|---|
| `voicing` | a required guide tone (3rd or 7th) is missing, or a wrong pitch class sounds on the bar's change | `gradeComp` marks `chord` / `miss`; `gradeVoicings`; `missBars` (reads `perNote.ok`) |
| `late` / `early` | the change's first attack is outside `COMP_WIN` (0.2 beat) of the rhythm's placement | `gradeComp` `offsets` |
| `missed-change` | in a bar with 2 or more changes, a change got no attack | `gradeComp` marks |
| `rule` (`part:'free'`, owner Q2) | the bar's stage rule failed: a chord tone on a strong beat, the rule tab `✕`, or the RBI coverage below the stage minimum | `rotationSheet`, the stage's rule tabs |

An "unusual chord" is not a separate fault. A bar with `d_jump ≥ 1` that has any fault above simply ranks higher in the `troubleBars` sort through its `be` count.

The trouble rule is the coach's, unchanged (Step 0, §7):
- `troubleBars` lists a bar with `be ≥ 2` in a failed take on **2 different days**, not yet clean 3 times since (coach.ts);
- §10.1 lists the days-versus-sessions question for the shadow review.

**Credit path (one store).** A chart take on a standard is the tune's existing drill item, as today:
- piano: `chart~std:<id>~<voicing>~<rhythm>~comp`, with the voicing, rhythm and mode of the take;
- bass: `b-std:` / `b-walk:std:`.

The take is credited by `creditOf` and writes exactly one `AxisPass`, carrying the take key (SPEC-STANDARDS-LIBRARY §3, `practice/keyState.ts`). The coach's `PlanState.log` (`recordRep`, with the new `RepLog.key`, `step` and `cf`) is the coach's memory only. It never credits, so no take is counted twice.

**Across keys.** A tune has **one** plan for all keys. The bars are the same in every key, so trouble found in E minor opens bars 7–8 first in the next key too. The key is a variation axis chosen by the shared rotation (§4), never a separate plan.

The coach then behaves as `piece-spot-fix` says:
1. On the first full-run miss at a spot, go to the spot; never drop the whole tune's tempo.
2. When accuracy on the spot is low, offer an untimed pass first: a free-time chart pass, where the backing holds each chord until the learner plays it (`waitTake`).
3. Loop the spot plus one bar before.
4. Exit at the tune tempo with 2–3 clean takes in a row.
5. Join backwards.
6. Switch section when the spot stalls.

### 1.7 One tempo engine

The BPM stepper on Charts and ScaleRotation goes. Tempo comes from:
- `PlanState.target`, `tempoStep`;
- `tempoRule` (`missGrade` by severity, `afterMiss`, `MASTERED_SHARE`);
- the ladder and the challenge.

The take key and the variant step are axes and material in SPEC-VARIATION-LOAD. Their tempo records are that spec's combination records; this spec adds no new tempo store.

The chart hands SPEC-TEMPO-ARC two inputs (memory `tempo-is-density`):
- **density** = `d_dense` + `d_change`;
- **complexity** = the variant's material cost (§2.5) and the active axes.

Until SPEC-TEMPO-ARC lands, `tempoRule` runs with `nps = d_dense`, as drills run today. **Jam** mode keeps a free tempo, with no coach and no credit (owner Q4).

### 1.8 One session frame

A tune is a piece in the piece frame (`piece/stages.ts` `FlowState`). For `layout:'chart'` the stage list is: probe → rubato (free-time chart pass) → ladder → spots → joins → runs → variation axes. The staff stages `hands`, `music` and `memory` are skipped; "from memory" is the optional future head spec.

**Two separate things, kept apart:**
- **Credit and key progress** are `AxisPass` records of the drill item (above, and §4.2). Pass rules are unchanged.
- **"Learned" (coach state)** is the piece coach's existing rule (`piece-learned-one-run`): one clean whole run at target. For a chart it is taken at the level's **newest open step** (`jazz-standards-levels`). It drives only the celebration, "what next" and maintenance review. It never credits and never gates. Every clean whole run also writes its `AxisPass` like any take.

`RepLog` gets `step?` and the variant seed.

The other parts (RBI rule level, left-hand rhythm, feel) are SPEC-LEVELS-BY-COMBINATION axes.

Chart drills that are not a whole tune (gig drills, comping cards, rule cards, ear cards) stay in the drill frame (`sessionFrame/drills`). They still use the same renderer, clock, loop and fault log.

### 1.9 The seven duplicate layers: delete and migrate

| # | Layer (audit A2) | Kept | Deleted | Migration |
|---|---|---|---|---|
| 1 | Three bar-grid renderers | `ChordChart` via `ScoreView layout='chart'`; `StaffChord` reading `Piece.chords` | `ScaleRotation.LeadSheet` (grid, `sheetPage`, CSS); `ChordRow`'s own bar split | Scale labels become `cells[i].note`, and the chorus count becomes a header line. LeadSheet's cell builder is extracted first and compared (T3); a frozen fixture stays as the guard |
| 2 | Three or more clocks | drill take clock + `useTakeClock` | `Charts.tsx` `setInterval` (~385, 423, 440, 550); `ScaleRotation.tsx` rAF (~364); `CompCaller.tsx` `setInterval` (~151); `ImprovStudio` t0 | Each screen passes a `Drill` built from the `Piece`; guard T2 |
| 3 | Two tempo systems | `tempoRule` / `tempoStep` / ladder / challenge | the BPM stepper in `Charts.tsx`; the tier `bpm` state in `ScaleRotation` | The last saved stepper value seeds the plan's first `target` once |
| 4 | Two loops | `sliceDrill` (`sliceChart` as its helper) | Charts and ScaleRotation loop state | A manual loop becomes a coach `spot` chunk |
| 5 | Two hard-bar ideas | `Trouble` / `troubleOf` | `missBars` as the end of the story | Chart faults are written into `be` / `cf` before `recordRep` (§1.6). No back-fill (memory `no-active-users`) |
| 6 | Three chart parses | `charts.ts parseChart` | parsing in `leadsheet.ts`; the bar split in `chartCells.ts` | `chartCells(piece, m)` reads `Piece.chords` |
| 7 | Three key tables | `StandardRecord.home` (SPEC-STANDARDS-LIBRARY §1.1) as the one source of the original key; `REF_HOME` stays only for non-tune refs (`lv:`, `tpl:`) | `STANDARD_HOME` and `references.ts appKey` / `RecKey` for standards (SPEC-STANDARDS-LIBRARY §8, B1); `chartHome` guessing for standards | The callers of `standardHome` / `STANDARD_HOME` (`chartDrills.ts` ~718, `guitarCore2.ts` ~710, `guitarJazz.ts` ~60, `repertoireDrills.ts` ~50, 68, `stdKey.refHome`) read the record. `chartHome` stays for user-typed charts with no record. One key type: `Home`, bridged to `keySets.KeyRef` by `toKeyRef(h) = {pc: h.key, minor: !!h.minor}` |

The substitution engines are an eighth overlap (audit C). §2.8 resolves it with SPEC-REHARM G-R2.

---

## 2. One `HarmonicVariant` ladder of a tune's changes

### 2.1 Scope and ownership

The ladder makes **richer versions of a tune's changes** for improvisation (solo chorus, lines, vocabulary) and comping. It serves standards and the changes of PD folk tunes (memory `standards-chords-only`).

- **This spec owns** `engine/harmony/variant.ts`, which holds:
  - the step list;
  - the gate (§2.4);
  - the choice of step per take;
  - the density cap;
  - the V1 extensions (comping only; the improvisation stage charts are never rewritten) and the V7 Harris step, neither of which is reharm;
  - the wrap of `insertSubs`.
- **SPEC-REHARM v2 owns** `reharm.ts`: the device chord math (`deviceBars`, `applicable`, `DEVICES`), `applyPlan`, `autoPlan`, `checkMelody`, the rule-based reharm, ReharmStudio, and the fold of `reharmSpot.ts` (G-R2). `variant.ts` calls `reharm.ts` **as a library** (SPEC-REHARM §11.3). It never copies a device builder.
- **Credit** (SPEC-REHARM §11.3): anything played in the chart player credits Comping or Lines, never Reharm.

### 2.2 The steps

Each step adds devices to the steps below it. A device enters only where it passes the fit rules of SPEC-RBI-ROTATION §2 (`subFits`):
- it leads to the next chord;
- the guide tones move by step;
- the bass moves chromatically or by fifths.

`subFits` checks no melody (its comment says the charts carry none), and this spec adds none (§2.3). Density is capped by `subCap`. The base bars are unchanged outside the altered spans.

| Step | Name (en / he) | Devices | Chord math | Source |
|---|---|---|---|---|
| **V0** | Base / בסיס | the verified skeleton (`chartText(record)`) | — | SPEC-STANDARDS-LIBRARY §0 |
| **V1** | Extensions / הרחבות | triads → 7th chords; 7ths → 9 / 11 / 13 by function (maj 9 or 6⁹ on I, m9 / m11 on ii, 9 / 13 on V, ♭9 ♭13 into minor). No new root and no change of `Quality` class, so the RBI menus and grades are unchanged | `variant.ts` | [C] Levine ch. 2–3 via LEV-R; memory `dominant-tensions-2026-12-08` |
| **V2** | Diatonic subs and secondary dominants / תחליפים דיאטוניים ודומיננטות משניות | iii or vi for I, ii for IV; VI7, II7, III7, I7 where the target follows | `rotation.ts` (tiers) / `reharm.ts` | SPEC-RBI-ROTATION §2 T1–2; HARMONY-REHARM |
| **V3** | ii–V insertion / שתילת ii–V | related ii before a dominant (half-bar split), temporary ii–V, sus before V, iii before VI7, ii–V chains | `reharm.ts` `iiV` / `rotation.ts` | owner 12-13 (`jazz-standards-levels`: half-bar ii–V insertion); SPEC-RBI-ROTATION §2 T2–3 |
| **V4** | Tritone subs / תחליפי טריטון | ♭II7 for V7, tritone subs of the secondary dominants, related ii of the sub, turnaround tritones | `reharm.ts` `tritone` | SPEC-RBI-ROTATION §2 T3–4 |
| **V5** | Passing chords / אקורדי מעבר | passing ♯I° / ♯IV°, common-tone diminished, line cliché, chromatic approach dominants, planing | `reharm.ts` `pdim`, `cliche` | SPEC-RBI-ROTATION §2 T2; HARMONY-REHARM §1 |
| **V6** | Modal interchange / שאילה מודלית | minor iv, ♭VI7, ♭VII7 (backdoor), iiø7 in major | `reharm.ts` `minorIV`, `bVI`, `bVII`, `backdoor`, `iiHalfDim` | SPEC-RBI-ROTATION §2 T2–4; HARMONY-REHARM |
| **V7** | Harris 6th-diminished / שש־מוקטן של האריס | V7 as one of its 8 chords (4 dominants, 4 minor 6ths), each with its 6th-diminished scale; a moving diminished between 6th chords | `variant.ts` | `docs/BARRY-HARRIS-THEORY.md` §2–3; `canon-piano-decisions`; owner 2026-11-23 (Fm6, Bm6 rare but valid) |
| **V8** | Coltrane cycle / מחזור קולטריין | major-thirds cycle over ii–V–I | `reharm.ts` `coltrane` / `rotation.ts` T5 | SPEC-RBI-ROTATION §2 T5 |

Two order rules:
- **Track rule.** On a Harris stage (`subsAllowed` with `harris: true`) no chord-scale device ever enters. V7 material appears only on a stage whose own content is the 6th-diminished family (stageLadder). Off that track, V7 is open to comping only. **[I]**: this keeps the two tracks apart, as SPEC-RBI-ROTATION §6 does.
- **Group rule.** `NO_SUBS_GROUPS` (the Coltrane standards) take only V0–V1.

**Improvisation tiers stay frozen.** The step order governs *new* content: comping, the chart label and folk-tune changes. For the solo chorus, today's RBI tiers stay exactly as they are:
- T2 keeps minor iv and passing dim;
- `subCap` keeps 1 device per 4 bars up to T3, 3 at T4 and 2 at T5.

Each tier is written as a device set (§2.4), so a Level 5 improviser meets exactly today's chords. Why: spec-check Step 0 (`churn.py 7`, 2026-12-14) returned "diminishing returns likely". Re-ordering the tiers would be an intuition-only change that shifts the RBI goldens, stage tests and sims. So it is not made, and sim S4 is gated at zero change.

**How `insertSubs` is wrapped.** `applyVariant(spans, devices, density, key, meter)` takes a device set and a density class (`'T1'`…`'T5'` or `'step'`).
- For improvisation it is called with `tierDevices(t)` and `'T'+t`, and reproduces `insertSubs(h, t, …)` exactly. Test T4b compares the two on every stage form.
- `insertSubs` stays as a one-line shim until its callers have moved: `stageGen.ts` ~473, `rotationSheet.ts`, `rotation.ts`. Then it is deleted.
- `assignScales` keeps reading the tier, unchanged.
- ScaleRotation's manual tier picker becomes the coach's level.

### 2.3 Folk tunes

The ladder applies to a PD folk tune's changes only in takes where the melody is **not** sounded, that is comping or a solo chorus on its changes. In any take that sounds the melody, the ladder is off and the written chords stand, as today (`subsAllowed` part `head`). Fitting chords under the melody's notes is SPEC-REHARM's.

### 2.4 Which steps are open (the gate)

The level used is `min(stage level, learner level)` in the sub-area the take credits:
- improvisation via `stagePlayLevel(st)`, as today;
- comping via the comping level.

So an L8 learner who opens an L5 stage gets the L5 set, and the stage does not change.

| Level | Improvisation solo chorus: today's tier as devices (frozen) | Comping (new) |
|---|---|---|
| L0–L2 | none | V0 |
| L3 | none | V0–V1 |
| L4 | none | V0–V1 |
| L5 | T2: VI7, sus before V, iii before VI7, minor iv, passing dim | V0–V2 |
| L6 | T3: + tritone sub, backdoor ii–V, temporary ii–V | V0–V3 |
| L7 | T4: + related ii of the sub, ♭VI7, turnaround and minor-key subs | V0–V5 |
| L8 | T5: + Coltrane cycle | V0–V6 |
| Harris stage | V7 material only, on a 6th-diminished stage | V7 from L8 |

- **Improvisation** is exactly `subsAllowed` with `rotTierOf(level) = level − 3`.
- **Comping** is **[I] guess**: one step behind the chord-scale content, because a comping step changes what the hands must voice. It is calibrated against `chartDrills` `VOICINGS` and `piano-depth/D-comping-solo-improv.md`, with sim S4.
- **Ear** (spot the sub) is not gated here. Its quiz pools belong to SPEC-REHARM after the G-R2 fold.

**The step of one take** (comping, and the label for improvisation) is picked by the variation engine.
- The newest open step leads 1 take in 3 (**guess**, `VARIANT_NEW_SHARE = 1/3`). The other takes rotate the lower open steps (memory `lead-rotation-rule`).
- Devices and places come from a seed (tune id + session id + take number), so two takes in a row never show the same chart (`key-session-must-develop`).
- A hard-bar loop keeps the take's variant until the spot clears.
- `RepLog.step` and the seed let a reload resume on the same chart.

### 2.5 The ladder in the load model

The variant step is the **material's own cost** in SPEC-VARIATION-LOAD (owner Q1). It is not a 16th axis in `matrix.json`.

`materialCost = Σ_bars (changes per bar after the variant) × w(step)`, with `w = 1.0, 1.0, 1.1, 1.2, 1.3, 1.4, 1.4, 1.5, 1.8` for V0…V8 (**guess**). The weights are replaced by SPEC-VARIATION-LOAD's learned tempo-ratio signal once 20 takes per step exist.

What this choice means:
- the axis count cap is untouched;
- a richer step lowers the start tempo through the ordinary tempo-ratio rule;
- the `matrix.json` columns are unchanged.

### 2.6 Display of the chosen variant

`VariantTag = { source: 'ladder' | 'reharm'; step?: 'V0'…'V8'; label: Bi; changed: number[] }`

Every chart view shows:
- **a header label** with the families present in the take, highest step first, at most two, then "+1". For example "Changes: tritone subs, ii–V" / "אקורדים: תחליפי טריטון, ii–V"; the base shows "Changes: base". Each chord name gets its own `<bdi>`, and the label as a whole is not isolated;
- **altered bars**, marked with the existing purple corner tab `cc-tab.changed`;
- **a legend** under the chart (memory `symbol-legend`), one line per mark in use:
  - yellow strip = now;
  - hatching = loop;
  - purple corner = chord changed from the base;
  - teal ✓ = bar clean;
  - pink ✕ = bar missed;
- **"Show base chords"**: a switch that shows V0 for a look, outside a timed take (**[I]**).

### 2.7 The seam to SPEC-REHARM

`pieceFromChart` accepts `variant: VariantInput`, which is one of:
- `{ kind: 'ladder'; step }`;
- `{ kind: 'reharm'; text: string; changed: number[]; label: Bi; take: string }`.

A reharm input is the chart text of one reharm take that SPEC-REHARM produced.

The chart player:
- does not check it (SPEC-REHARM owns its rules);
- parses, transposes, renders and grades it like any chart, with `source: 'reharm'`. The label is "my reharm" / "ההרמון שלי" (SPEC-REHARM §11.3). The legend line reads "Purple corner: a chord from your reharm" / "פינה סגולה: אקורד מההרמון שלכם";
- plays it under the **piece-coach frame**: rubato spot-fix → tempo ladder → variation axes (§1.6–§1.8), and credits Comping or Lines, never Reharm.

The ladder never stacks on a reharm input (**[I]**). The reharm take is a display of one take, never a stored answer or an item (SPEC-REHARM §11.3). ReharmStudio's preview chart already uses `ChordChart`, so it moves to `ScoreView layout='chart'` with this input; nothing else in `reharm.ts` changes here.

### 2.8 Migration of the generators

| Today | After |
|---|---|
| `rotation.ts insertSubs`, `subCap` | `applyVariant` in `variant.ts`; the `insertSubs` shim is kept until its 3 callers move, then deleted (§2.2) |
| device builders duplicated between `rotation.ts` and `reharm.ts` | `variant.ts` calls `reharm.ts`'s builders. A `rotation.ts` builder is replaced by its `reharm.ts` call only where T4b shows identical output; any difference is reported, never silently changed |
| `reharmSpot.ts` `subBar` / `subSpan`, `SubKind`, `LEVEL_SUBS` | folded into `reharm.ts` by SPEC-REHARM G-R2 (not here) |
| no extensions rung | V1 in `variant.ts`; comping voicings read the written extension |
| `reharm.ts`, `RH_SETS`, ReharmStudio | unchanged here; SPEC-REHARM v2; display through §2.7 |

---

## 3. Grading a chart take

### 3.1 What is measured per take

| Measure | Function (existing unless marked new) | Unit | Use |
|---|---|---|---|
| Guide tones and wrong pitch classes | `gradeComp` marks and `barMarks`; `gradeVoicings`; `analyzeFreeCompTake` | per change | verdict (as today) + `voicing` fault |
| Timing to the changes | `gradeComp` `offsets` against the rhythm's placement (`RHYTHMS`, anticipations allowed by the pattern) | ms and fraction of a beat | verdict (as today) + `late` / `early` fault |
| Lines / improvisation | `improvReportBy`, `rotationSheet`, the stage rule tabs | strong-beat chord tones, rule hits | verdict (as today) + `rule` fault |
| The step's written tension in the voicing (V1+) | new, `chartShadow` | yes / no per change | **shadow only** |
| Comping rhythm match | new, `chartShadow` | hits at the pattern's places / pattern hits | **shadow only** |
| Per-bar chord-tone share, change-timing spread | new, `chartShadow` | per bar | **shadow only** |

### 3.2 The verdict is frozen

The verdict of a chart take is the one chart drills use today, the **`timed` profile** (`missGrade` on `TakeMetrics`). For `part:'free'` it is the RBI stage grade.

> Since 2026-12-23 (SPEC-TAKE-VERDICT.md §5): a chart's comping take is an exercise whose unit is a decision, so it has the same 95 %, of its hits. The rest of this paragraph is history.

The piece profile (`VERDICT_PROFILES.piece`, clean = 0.95) is never applied to a chart. The chart analyser computes the verdict, and `recordRep` stores it as given: `RepResult.verdict` is a new optional field, read before `repVerdict`. Without this, routing a chart through the piece coach would loosen "clean" from 1.0 to 0.95, a silent pass-rule change. Test T7 guards it.

**Free improvisation on a chart.** A `free` take on any chart runs as the RBI stage of the learner's improvisation level on that tune's changes (`stageGen` builds stages on standards already), so it always has rules, a verdict and rule tabs. ChartPlayer's current improv score (`takeUses` → `onImprov`) becomes a shadow measure. Jam mode earns no credit, which is a change from today (§5).

New measures are shadow only. They are reviewed at the 2027-01-08 shadow review (memory `shadow-review-2027-01-08`).

### 3.3 Feedback

Feedback is one line, ordered by severity (SPEC-DIAGNOSTIC-FEEDBACK; memories `never-bare-not-yet`, `practice-feedback-short`). It names the bar, the measured value against the target, and the next step.

- en: "Bar 8 · E7♭9: the 3rd (G♯) was missing. Next: bars 7–8 without the click."
- he: "תיבה 8 · <bdi dir="ltr">E7♭9</bdi>: חסרה הטרצה (<bdi dir="ltr">G♯</bdi>). הבא: תיבות <bdi dir="ltr">7–8</bdi> בלי קליק."
- en: "Bar 6 at ♩96: the change came 190 ms late (aim within 125 ms). Next: loop bars 5–6."
- he: "תיבה 6 ב־<bdi dir="ltr">♩96</bdi>: האקורד נכנס באיחור של <bdi dir="ltr">190 ms</bdi> (יעד: עד <bdi dir="ltr">125 ms</bdi>). הבא: לופ על תיבות <bdi dir="ltr">5–6</bdi>."

The 125 ms target is `COMP_WIN` (0.2 beat) at ♩96, computed from the constant and never hard-coded. A clean take names what held, for example "All 32 bars on the changes · ♩112", never a zero. A "Why?" expander explains a changed bar, for example "D♭7 = tritone sub of G7" (memory `compact-questions-feedback`).

### 3.4 Inputs

| Input | Measured | Credit |
|---|---|---|
| MIDI | everything | yes |
| Mic, piano, comping | voicing **"not measured"** (shown, never guessed); timing shown as feedback | **as today**, unchanged (pass rules frozen); the farming risk is known limit §10.2 |
| Mic, piano, lines | as today (single notes) | yes |
| Mic, voice (sung lines on a chart) | `improvReportBy`; voicing n/a | yes |
| Guitar | voicing through guitar analysis where it is defined, else "not measured" | as measured |
| None (listen) | — | none |

---

## 4. Keys: the shared rotation, no home key

### 4.1 The rule (SPEC-STANDARDS-LIBRARY §3.0, owner 2026-12-14)

- **The original key has no special status.** It is a catalogue fact (`StandardRecord.home`), shown on the record. It is the default display key before any practice, and the source key for transposition (`Piece.chart.orig`).
- **Any key open at the level.** A standard (or a folk tune's changes) is played in any key open at the learner's level in the sub-area being practised. The key of each take is chosen by the **one shared key-rotation engine** that the drills use:
  - spiral by key, with the lead rotation;
  - weak-key emphasis capped at about 60 %;
  - the key as a variation axis (`spiral-one-engine-two-axes`, `all-12-keys`).

  The chart player adds no key logic of its own. No code path prefers the original key (that test is SPEC-STANDARDS-LIBRARY's).
- **The key set of the credited sub-area:** comping, vocabulary and lines read `K_I(L)`; left hand, building and connecting read `K_H(L)` (`keySets.keyTableOf`, `requiredKeys`). The mode is the tune's mode.
- **A minor tune** is offered only once the level opens minor keys for that sub-area (`K_I(0–3).min` is empty). Until then it can be played free, in any key, as an extra: never required, and never forced into its original key.
- **Spelling and range.** Transposition is by `key − orig`, spelled by key (`stdKey.ts`); test T6 fails on any double accidental. A voicing or walking line that leaves the instrument's range in a key moves an octave by the existing voicing code. T6 checks the bass E1 floor and the guitar frets in every key.
- **Partial forms** follow SPEC-STANDARDS-LIBRARY B2: view records with an `order` slice and the ids kept. The chart header names the section played ("A section").

### 4.2 Progress per key, and its display

- **Learned in a key** = one pass of the tune's existing drill item in that key: the `AxisPass` whose exercise is the tune's item (`chart~std:<id>~…` on piano, `b-std:<id>…` on bass) and whose `key` is K (SPEC-STANDARDS-LIBRARY §3, `practice/keyState.ts`). This key count is a display of `AxisPass` records. It is not the coach's "learned" state (§1.8), and it adds no pass rule.
- **No new ids and no new store.** Standards add no required keys for promotion.
- **The header shows** the take key and the per-tune view: "Key: E minor · 3 of 8 keys" / "סולם: <bdi>E</bdi> מינור · 3 מתוך 8 סולמות". It counts only after the first learned key. Before that it reads "Key: C". Never "0 of N" (`no-discouraging-zeros`).
- **Extra keys** outside the set are shown (dashed chip) and never required.

### 4.3 Code sites

| Site | Change |
|---|---|
| `StandardRecord` (SPEC-STANDARDS-LIBRARY §1.1) | the one source of `home`; `STANDARD_HOME` retired by that spec's B1 |
| `stdKey.ts` | `toKeyRef(h)` added; `standardHome` reads the record |
| `practice/keySets.ts`, `practice/keyState.ts` | no change; the per-tune view filters `AxisPass` records |
| the shared key rotation | the chart player calls it for the take key; no chart-only key picker |
| `Charts.tsx` | the "Practise in X" button (`references.ts`) becomes a free extra take in that key |

---

## 5. Screens

The mockup is `docs/mock-chart-player.html`, built from the app tokens (`studio.css`, `feedback.css` `cc-*`) in the style of `mock-piece-variants.html` and `mock-variation-axes.html`. It shows:
- **Hebrew and English** at 390 px (take; after a take) and at 1280 px (take with a side panel);
- **the chart elements**: the cursor, the bar highlight, a hard-bar loop, the variant label with its legend, and the key with key progress.

Every screen fits without scrolling: content ends at 830 of 844 px, and at 776 of 800 px. This was measured with Playwright and nothing overflows.

**Differences from today's ChartPlayer:**
1. The BPM stepper and the style row are gone from the take. The coach's tempo is in the header; style and Jam are on the tune page.
2. New header lines: the key with key progress, and the changes label.
3. A legend under the chart (ChartPlayer has none today).
4. The loop is the coach's spot, with a one-line spot card, not a free bar-range selection.
5. The ScaleRotation lead sheet is drawn by the same chart, with scale names under the chords.
6. The after-take card is the one-line feedback with Again / Next, not a score.
7. A bar number at the bottom-right of each cell, which helps the feedback line name the bar.
8. ChartPlayer improvisation takes in Jam earn no credit. Credited improvisation runs as the learner's RBI stage (§3.2).
9. At 1280 px, a side panel with the key chips and the "Show base chords" switch.

---

## 6. Tests and sims

### 6.1 Tests (new files under `tests/`)

| ID | File | Asserts |
|---|---|---|
| T1 | `chartPiece.test.ts` | `pieceFromChart` for every standard at V0: `source:'chart'`; bar count = the record's form; `chords` equal `parseChart` and carry `HarmonySpan` metadata; boundaries at form letters; an empty-notes chart gives a defined `npb` and tempo floor |
| T2 | `chartOneClock.test.ts` (guard) | no `setInterval` / `requestAnimationFrame` in `Charts.tsx`, `ScaleRotation.tsx`, `CompCaller.tsx`, `ImprovStudio.tsx`; every `ChordChart` render goes through `ScoreView` (source scan) |
| T3 | `chartCellsParity.test.ts` | `chartCells(piece, m)` equals today's `chartCells(drill, m)` for every chart drill; the extracted LeadSheet cell builder matches on every RBI stage; after the delete a frozen fixture stays |
| T4 | `harmonicVariant.test.ts` | every standard and folk-tune chart × every open step × 12 keys parses; bar count = base; bars outside `changed` = base; chord count ≥ base; V1 changes no root or `Quality` class and never touches an improvisation stage chart; Harris stages get no chord-scale device; `NO_SUBS_GROUPS` stay V0–V1; no device in a take that sounds a melody; the gate uses `min(stage, learner)` |
| T4b | `variantTierParity.test.ts` | `applyVariant(spans, tierDevices(t), 'T'+t, …)` equals `insertSubs(spans, t, …)` on every stage form, t = 0…5 |
| T5 | `variantLibrary.test.ts` | `variant.ts` defines no device builder that `reharm.ts` exports (source scan); a reharm input is never stacked with a ladder step |
| T6 | `chartKeys.test.ts` | the take key comes from the shared rotation (a spy), never from `orig`; a minor tune at K_I L0–L3 is never required; all standards spell in 12 keys with no double accidentals; bass and guitar ranges hold |
| T7 | `chartTrouble.test.ts` | replay: faults in bars 5–6 on two days write `be` and `cf`, and `troubleBars` returns 5–6. The coach goes to 4–6, offers the untimed pass first, keeps the tune tempo, and exits after 2–3 clean at the tune tempo. The stored verdict is the `timed` one, not the piece profile's. Constants are read from coach.ts and tempoRule.ts |
| T8 | `chartFeedback.test.ts` | every line names a bar, a measured value, a target and a next step (en + he); no zero on a clean take; `<bdi>` around chord names, ranges and tempos, never around a list; a mic comping take shows voicing "not measured" and its credit is unchanged from today |
| e2e | `e2e/playhead.spec.ts` (extended) | the chart strip changes on each bar's real first beat at 390 and 1280 px; the staff playhead check still passes |

Agents run only these files, in UTC and in local time. The full suite runs in CI.

### 6.2 Not tested here

`repVerdict`, `missGrade` and `gradeComp` are unchanged and keep their own tests.

### 6.3 Sims (`engine/measure/sim/pieceSim.ts` with a chart piece)

- **S1, lucky-sloppy** (p = 0.3 / 0.5 / 0.7 per bar), through the real coach. Gates: p = 0.3 leaves a spot at the tune tempo in at most about 40 % of runs; p = 0.5 in at least about 75 %.
- **S2, memoriser** (same tune, same take). The step, the seed and the shared key rotation give a new chart at least 2 takes in 3. Freshness decay (`repState`) gives repeats no faster credit.
- **S3, returner** after 2 weeks and after 3 months. Trouble memory opens the old spots, and the tempo starts from the `retentionOf` refresh.
- **S4, parity and the comping gate.** Improvisation device counts per chorus at L5–L8 under `insertSubs` and `applyVariant` must be identical (gated). Comping device counts per level go to the owner as a table.
- **S5, strong player** placed at Comping L7. The first take is V0–V5 in a key from K_I(7), with no forced slow-down beyond the tempo-ratio start.
- **Calibration.** The `barDifficulty` and `materialCost` weights are fitted on the two calibration accounts' chart logs once 20 takes per step exist.

### 6.4 Build order (one engine owner at a time)

0. Wait for SPEC-STANDARDS-LIBRARY B1 (records, `STANDARD_HOME` retired).
1. Data, `pieceFromChart`, `chartCells(piece, m)`, LeadSheet cells extracted; T1, T3.
2. `useTakeClock`; migrate Charts, ScaleRotation, CompCaller and ImprovStudio; T2, e2e.
3. Coach, tempo and frame on the chart `Piece`; `RepLog.cf` / `step`, `RepResult.verdict`; T7, T8.
4. `variant.ts` (`applyVariant`, the `insertSubs` shim, `reharm.ts` as a library), the display tag and legend, the reharm seam; T4, T4b, T5.
5. Keys through the shared rotation; T6.
6. Delete `LeadSheet`, the timers, the stepper and the `insertSubs` shim; then a no-two-layers source scan.

---

## 7. Spec-check answers (checklist §1)

1. **Evidence unit.** A take of a chart chunk or of the whole form. Clean = the frozen `timed` verdict (§3.2).
2. **Pass rule.** Unchanged:
   - credit = the item's `AxisPass` through `creditOf`, as today;
   - "learned" = coach state only (§1.8), never credit;
   - spot exit = 2–3 clean in a row;
   - trouble uses the coach's 2-day rule (§10.1);
   - cold runs use sessions ≥ 2 h apart (`COLD_GAP_H`).
3. **Memory vs skill.** A tune can be memorised. The variant rotation, the key rotation and freshness decay counter it (S2).
4. **Take → level.** One `AxisPass` per take of the existing item, through `creditOf` / `axisRankStageA` / `promote()` (SPEC-LEVELS-BY-COMBINATION's load-weighted credit). The coach log never credits. No new scorer.
5. **Ready / round / level.** Unchanged (SPEC-PROGRESS-MODEL); refresh from `repState`.
6. **Challenge keeps rising.** The variant step and the keys rise with the sub-area level.
7. **Courses:**
   - piano: all of this spec;
   - guitar: comping and lines;
   - bass: lines (chord tone on beat 1, timing to the change);
   - voice: sung lines;
   - drums: form and hits only, so the ladder is n/a and hard bars are form or fill hits;
   - ear: n/a here (its quiz moves to SPEC-REHARM).
8. **Modules:**
   - key session, By topic and the daily workout: chart drills through the same `Piece`;
   - licks: `cc-lick`, unchanged;
   - piece coach: yes;
   - level test and rounds: a round may sample a chart (`roundKeyCount`);
   - My song: n/a (audio);
   - games: read chart text through `parseChart`, unchanged.
9. **Inputs.** §3.4: "not measured" is shown, never guessed.
10. **Beginner on day 1.** Comping L0 gets a blues or a vamp in C (K_I(0) = C) at V0. The header reads "Key: C"; nothing reads 0.
11. **Returner.** S3.
12. **Strong player.** S5.
13. **Teacher view.** The same chart with per-bar marks and the variant label.
14. **Offline, reload, switching device.** The plan state is the piece coach's (saved as today). `RepLog.step` and the seed resume the same chart and chunk (`never-lose-progress`).
15. **Gaming:**
    - slow takes cannot pass the target;
    - one held chord fails multi-change bars;
    - tiny sessions get no credit until a whole run;
    - warm-ups are not credited (`takeRole`);
    - mic comping: credited as today; the risk is in §10.2.
16. **Wrongly held back:**
    - a mic pianist on comping: nothing changes from today (§10.2);
    - an L5 improviser (tiers frozen, so no change);
    - minor tunes below L4 (free extras, never required).
17. **Constants.** These are **guess**, calibrated by S1–S5 and the calibration accounts: the `barDifficulty` weights, the `materialCost` weights, `VARIANT_NEW_SHARE`, the comping gate and the free-line `npb`. Every other number is an existing constant.
18–19a. **Display.** The mockup is in Hebrew and English at 390 and 1280 px, with real long data (the 16-bar form, `Bø7 E7♭9` in one bar, "3 of 8 keys"). The build gets real screenshots at 390, 320 and 1280.
20. **No two layers.** §1.9 and §2.8; guards T2 and T5.
21. **Amendments.** §8.
22. **Owner principles.** Checked:
    - one engine per concern; mockup first; `<bdi>` rules; no emoji; legend; text fits; one screen;
    - verified theory with each step sourced; no Claude-composed music (the ladder only alters chords of sourced charts);
    - frozen pass rules; `tempo-is-density`; `lead-rotation-rule`; `standards-chords-only`;
    - `jazz-standards-levels` (gate per own area); `course-priority-order`;
    - SPEC-STANDARDS-LIBRARY §3.0 (no home key); SPEC-REHARM §11.3 (seam, credit).

**Step 0 (resolution gate).** Run 2026-12-14: "diminishing returns likely". So nothing re-opened is changed:
- the RBI tiers (frozen, S4 gated at zero change);
- the verdict profile (`timed`);
- `troubleBars` (2 days).

New measures are shadow only.

---

## 8. Amendments to other specs

| Spec | Amendment |
|---|---|
| SPEC-RBI-ROTATION §2 | tiers unchanged; each written as a device set; `insertSubs` → `applyVariant` with a parity test |
| SPEC-VARIATION-LOAD | the variant step is the material's own cost (§2.5); no new axis |
| SPEC-LEVELS-BY-COMBINATION | a chart take credits like any take (one `AxisPass` of the existing item); the coach's "learned" for a standard is taken at the level's newest open step and is display only |
| SPEC-REHARM v2 §11.3, G-R16 | the chart layout `'chart'` comes from this spec; the reharm seam is `VariantInput {kind:'reharm'}` (§2.7); `variant.ts` calls `reharm.ts` builders as a library |
| SPEC-STANDARDS-LIBRARY | §3.0 is followed as written; `chartText(record)` is V0 |
| SPEC-TEMPO-ARC (pending) | receives density and complexity from §1.7 |

---

## 9. Owner questions

**Q1. Richer chords: the tune's difficulty, or a separate axis?**
A richer version of the changes counts as the tune's own difficulty, which lowers the start tempo. It does not use up one of the take's axis slots.
Default: **the tune's own difficulty**.
he: גרסה עשירה של האקורדים נחשבת קושי של השיר עצמו, לא ציר נוסף. ברירת מחדל: קושי השיר.

**Q2. Hard bars in free improvisation.**
With no expected notes, a bar is "hard" when its rule check failed (a chord tone on a strong beat, the stage rule) in failed takes on 2 days.
Default: **yes**.
he: תיבה קשה באלתור חופשי = תיבה שבדיקת הכלל נכשלה בה ביומיים. ברירת מחדל: כן.

**Q3. Who opens the richer versions?**
Each area opens them by its own level (improvisation for solos, comping for comping), rather than one combined "tune richness" level.
Default: **each area's own level** (your 12-13 rule).
he: כל תחום פותח את הגרסאות לפי הרמה שלו (אלתור, ליווי). ברירת מחדל: לפי תחום.

**Q4. Keep a free Jam mode?**
The take has no BPM stepper; the coach sets the tempo. On the tune page, Jam lets you play at your own tempo with the band, with no coach and no credit.
Default: **keep Jam, no credit**.
he: להשאיר מצב ג׳אם חופשי: טמפו שלכם, בלי מאמן ובלי קרדיט. ברירת מחדל: כן.

---

## 10. Known limits and changes log

**Known limits (not owner questions):**
1. **Trouble counts days, not sessions.** `troubleBars` needs 2 calendar days, while memory `sessions-not-days` asks for sessions. It is a coach rule shared by every piece, and Step 0 says freeze it. Listed for the 2027-01-08 shadow review.
2. **Mic comping.** Voicing cannot be measured by mic, so a take that hits any note on each change may pass on timing. This spec keeps today's credit, because changing it would be a pass-rule change. Two candidate fixes go to the shadow review:
   - "no comping credit from mic";
   - registering Comping-by-mic as not measurable in SPEC-REHARM's input-aware predicate (G-R19).

   See also memory `mic-follower-pivot`.
3. **Only `verified` records are offered** once SPEC-STANDARDS-LIBRARY's migration ends. Until then V0 is the stored chart.
4. **SPEC-TEMPO-ARC** may replace `d_dense` as the tempo input.

**v1.1 (2026-12-15):**
- **Round-1 fixes now in the body.** v1 listed them only in this log; the editing script had not written the file:
  - `source:'chart'`, `npb`, `HarmonySpan` metadata;
  - `be` / `cf`, and the honest 2-day rule;
  - `min(stage, learner)` and the Harris row;
  - `applyVariant` with T4b and the frozen tiers;
  - the `timed` profile via `RepResult.verdict`;
  - free takes run as RBI stages.
- **Owner decisions applied:**
  - reharm is out of the ladder; `reharm.ts`, `reharmSpot` and the ear pools are SPEC-REHARM v2's; the ladder calls `reharm.ts` as a library; `devices.ts` is dropped; the seam plays a reharm take under the piece-coach frame and credits Comping or Lines, never Reharm;
  - no home key (SPEC-STANDARDS-LIBRARY §3.0): keys come from the shared rotation; progress per key is `AxisPass` with no new ids; the per-key `PlanState` idea is dropped (one plan per tune; bars are key-independent).

**Red team:**
- Round 1 (2026-12-14) found 4 blockers, 8 majors and 3 minors. All are applied in v1.1.
- Round 2 (2026-12-15) checked v1.1 against SPEC-REHARM v2 and SPEC-STANDARDS-LIBRARY v1.1 and found 4 blockers. All are applied:
  - credit is one `AxisPass` of the existing item, and the plan log is memory only;
  - "learned" is coach state, kept apart from credit;
  - no V1 on improvisation stage charts;
  - mic comping credit is unchanged (no silent pass-rule change), and the risk is listed in §10.2.
