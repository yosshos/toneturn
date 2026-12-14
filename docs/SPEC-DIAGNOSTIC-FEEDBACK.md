# Diagnostic feedback: say what was played, point to what was asked (v12.5, 2026-12-14)
Doc status: canonical — owns diagnostic feedback (what was played vs what was asked) (2026-11-30)

**Status.** **v12.4 (2026-11-29).** It adds the owner's exact-match fast path (§5.5, Phase 1b′). Review round 15 was **CLEAN** (docs/REVIEW-DIAGNOSTIC-round15.md), and its 6 minor notes are folded in. **HEAD: `redesign-v2` 061d9acc.** §5.5 and every v12.x row cite that HEAD. Older file:line citations elsewhere date from the reviews that checked them (§1 is pre-Phase 0, the rest f8ea1770). They name their symbol, and `src/ui/Drills.tsx` has since moved by about 150–280 lines with Phase 1a, so a builder locates them by name. The body through v11.1 was CLEAN in review round 11. No code is written.

## 0. Summary and decisions

**The report (owner, 2026-11-29).** In three A-major key sessions the owner played contrary motion where the task was two octaves in parallel. He played precisely and heard "Not yet" every time.

**The scope (owner).** Whenever a learner does something other than the intended task, the app recognises what they did and points to the intended task in one short line. This holds in every course and every activity kind.

**The spec defines:**
- one shared architecture: candidate matchers per activity kind, per-case gates, one he/en line catalogue, telemetry, a void sink and a side-take credit;
- a per-case table: class, MIDI/mic detectability and priority;
- a brief-clarity fix;
- calibration, guard tests and a phased build.

**Decisions (binding):**

| # | Decision | Where |
|---|---|---|
| V1 | **A confident misunderstanding is void for the intended item** (owner). Neither a pass nor a failure: no pass evidence, no miss, no tempo drop or staircase step, no "almost" count, no rank-guard miss. Handled like a technical failure, with the line in place of "Not yet". Below the gate: graded normally. | §5 |
| V2 | **A void still sounds the exercise.** It spends the cell's pending due check, which becomes a `how: 'void'` skip read like an unplayed check, under the **10 %** gate (owner), with the 14-day rule of §5.4 (counted per diagnosed take). | §5.4 |
| V3 | **Two classes (owner):** **void** for genuine misunderstandings only; everything else is **graded + line** (he "נבדק + הסבר"). | §2 |
| V4 | **Q1: credit the identified item** (owner), under the side-take rule R6, which keeps credit in a separate `sideLog`. | R6 |
| V5 | **Q3: void cap.** 3 voids per item per local day; every diagnosed take after the 3rd that day is graded normally. | R7 |
| V6 | **Q4: Show me.** A/B on MIDI for motion, hands, apart, rhythm and voicing; the intended version only on the mic. Never where hearing or seeing is measured; every void and every Show me sets the "looked" mark, so the next take is never fresh (§6.1). | §6.1 |
| V7 | **Q5: level test.** The line for 2 s. A void re-offers the step once, outside the take budget, not as an "almost". No model is played. | R9 |
| V8 | **Q6:** sung octave and sung interval are graded + line. | §4 |
| V9 | **Q7:** two shadow sessions minimum, plus the labelled counts and the scripted set. | §9 |
| V10 | **Q8:** ear concept lines fire on the 2nd occurrence in a session. | §3.4 |
| V11 | **Q9:** "parallel" is always named for hands-together scales and arpeggios; other axes come from a runtime axis diff (the Phase 0 `specSwitch`). | §7 |
| V12 | **Briefs: today's behaviour is kept (owner, 2026-11-24 and 2026-11-26).** In a flowing coach run, an **open brief auto-starts after `briefAutoMs`** (`DrillTake.tsx:859`, `briefAuto`), and a **compact return auto-counts-in** (`:857`, `autoGo`). Outside a flowing run, an open brief waits for Ready (or a MIDI note). **The only change: the brief page reopened after a void never auto-starts.** It carries a new per-brief flag, `BriefProp.noAuto`, which `briefAuto` honours (`&& !brief.noAuto`); `briefAuto` otherwise reads only the `briefAutoMs` prop. Return visits get no page; a variant change on return gets the compact line and the spoken axis phrase (the glyph from Phase 1b). | §7 |
| V13 | **Phase 1c (void and credit live) waits for SPEC-HOLISTIC-2 step 1 in the app** and for a HOLISTIC-2 version with the §5.4 amendment and its harness rows. | §11 |
| V14 | **Owner, decided 2026-11-29:** (1) swing played straight, and the drum groove row, are graded + line; (2) lines go live before voids, with a precision criterion; (3) chroma capture comes later, only if the data show mic practice is common. Hebrew "shell" = "שלד" (the app's term). | §12 |
| V15 | **Voids earn no XP (coordinator, rounds 8 and 9).** **The void handler itself** writes no result row, no XP and no take counts. It records only local marks: sounding, looked, the void counter and cap, and a `sideLog` entry on a clean re-grade of the identified item. **Time-based accounting is unchanged by diagnosis** (option a): the practice clock (`storage/practice.ts` → `markPracticeDay`, Momentum), the workout live-block credit (`flushLive`) and the Pieces wall clock keep counting the time spent in voided takes, because that is real practice (the time-first session; the no-discouraging-zeros rule). So they may mark a practice day. | §5.3 |
| V16 | **The exact-match fast path (owner, 2026-11-29).** When a failed take re-grades **clean and exact** against exactly one catalogue sibling, nothing needs inferring: grading the notes against a known drill is deterministic. **Register is not hand**, so octave-transposition siblings are excluded. So the line is shown at once, with no shadow phase, labels or Line-stage criteria. For a void-class case, the intended take is not recorded as a failure (a minimal void), and the sibling gets its `sideLog` credit. The matcher path for imperfect takes is unchanged. | §5.5 |

## 1. Root cause (code audit)

**This table records the state before Phase 0.** Phase 0 (0.147.0) has since landed: A-6 is now `stages.ts:302` and its brief says "in parallel"; `itemSwitch` (`keyCoach.ts:657`) delegates to `specSwitch`; `nextStage` / `enterAnnounce` are at `keyCoach.ts:764`; the arpeggio title is no longer at `generate.ts:807`. The cited lines below are as they were.

| # | Where | Finding |
|---|---|---|
| F1 | `stages.ts:300-301` | **The main cause.** A-6 opens its brief (the stage code is in `taskKindOf`), but its text ("The speed: both hands, two octaves.") and its speech (`['speed']`) never say the motion is parallel again after A-5's contrary motion. |
| F2 | `keyCoach.ts:657-668` `itemSwitch` | Announces motion only *into* contrary, and there is no `parallel` phrase. It is not on the owner's path: stage changes go through `enterAnnounce` (called from `nextStage`, `keyCoach.ts:755-765`) with the stage's static `say`, so the fix needs code there. |
| F3 | `generate.ts:689`, `:807` | The title names the motion only when it is not parallel. |
| F4 | `src/engine/drills/taskBrief.ts:63` | Motion, octaves, scale type, `perBeat`, swing and variant are missing from the task kind (a problem within a stage or level). |
| F5 | `TaskBrief.tsx` | No motion, octaves or interval on the "how" line; no visual cue. |
| F6 | `stages.ts:299` | The A-3 brief "one octave apart" is ambiguous. |
| F7 | `useBriefGate` | The closing visit (`~closing`, `stages.ts:409`) reopens the brief, but with A-6's text. Revisits of the same stage and list runs are never briefed again. |

## 2. Principles and definitions

**D0.** After a failed take, round or answer, if the app can tell with high confidence that the learner did a different known task, it says so in one line: what they did, then what this task is.

**D1.** The line names the axis that differs. The previous item gets its own line only when it differs on two or more axes.

**D2.** Diagnosis never changes a take's metrics.

| Class | Grading | The line | Example |
|---|---|---|---|
| **Void** (V) | Neither pass nor failure for the intended item (V1, §5). The cell's pending due check becomes a `void` skip. | Replaces "Not yet". | Contrary played for parallel: "You played contrary motion. This one is parallel." |
| **Graded + line** (G) (he "נבדק + הסבר") | **Graded normally.** It counts toward the score, passes, the ladder and rank like any failed take. | Replaces the generic "Not yet". | A swing item played straight is a normal failed take plus "You played straight. This one swings." |

**D3. The void test.** A case is void only when both hold:
1. a learner who has the skill but misread the task would produce this take;
2. the played variant is at least as hard as the intended one, or the missing material was absent from the first note to the end.

Everything else is graded + line, including measured errors and easier fallbacks.

**D4. Measured channels never void (N2, round 5 S2).**
- **Every case is G** in these settings, so there is no void and no re-offer of material already seen or heard:
  - reading families (`READ_FAMILIES`);
  - any take whose recorded channel would be `page-sight` or `ear-fresh`;
  - the level test's **reading and ear sections** (the ear rungs, e.g. `levelTest.ts:255,392,529,638`);
  - the **channel checks** (`Drills.tsx:3005`, fixed `ear-fresh` / `page-sight`).
- **Ear and memory takes (round 6 S1, round 7 minor 3).** A take is an ear or memory take when **any** of these holds:
  - its call site records it under `ear-fresh`, `ear-known` or **`unaided`**. That includes:
    - a by-ear `LickRun` take (`LickTrainer.tsx:187`);
    - any coach presentation with `byEar` (`takeChannel` → `ear-known`, `src/engine/channelPlan.ts:133-137`), in any family;
    - a take from memory, with the notation faded to a name or nothing (`takeChannel` → `'unaided'`, `src/engine/channelPlan.ts:137`; heads, licks, piece chunks with `why: 'memory'`). There a `section` / `previous-item` / `key` void would excuse a memory error, so D3-1 fails.
  - it is in an ear family. These are the real `EAR_FAMILIES` (`channel.ts:12`: k-ear, k-phrase, g-ear, g-phrase, b-ear, b-phrase) **plus `d-ear`, named explicitly**. `d-ear` is not in that set, so a spec-only check would miss it. Its drills carry `show: 'none'` + `listen` (`drumEar.ts:88`), so `defaultChannel(drill)` already returns an ear channel (`channel.ts:25`); naming it keeps a family-level check right;
  - it is a drill heard first with the notation hidden (`show: 'none'` with `listen` / `phrase`).
- **On an ear or memory take, every case is G except `hands-*` and `octaves-*`, and those only when the brief names them (round 7 minor 4).** They stay voidable because the brief's "how" line names the hands and the octaves (B7), so they are read, not heard or remembered: playing one hand when the brief said both is a misread. On an ear or memory take whose brief does not name them (for example a hidden-notation melody whose lower part is only heard), `hands-*` and `octaves-*` are G too. That covers pitch, rhythm (`subdivision-*`, `swing`, `beat-offset`, `rhythm-variant`), harmony (`progression`, `cadence-key`, `inversion`, `voicing`, `comp-pattern`), `section`, `drum-voice`, `groove` and `previous-item`. `lick-key` is G too, except the transpose-by-ear source-key case. Playing what one heard is the ear skill, so D3-1 fails for all of them. Examples:
  - `d-ear` 1–2 echo rhythms (`drums.ts:1091-1092`); `b-ear` 5 and 21 rhythm and metric modulation (`bass.ts:2787`, `:2806`);
  - `b-ear` 12 / 14 / 16 / 22 cadences, sections and rhythm changes (`bass.ts:2796-2808`);
  - `d-ear` 4 and 7 groove and style by ear (`drums.ts:1094`, `:1097`).
- **The channel D4 reads** is the one the call site records: `channelOf` in drill runs, the level-test strand's `defaultChannel(d, stt)` (`Drills.tsx:2942`), and the checks' fixed channel.
- Reading only one staff at sight is a reading limit (D3-1 fails), not a misread task.

## 3. Architecture

### 3.1 Module and interface

The new pure module is `src/engine/diagnose/`: `index.ts`, `gate.ts`, `cases.ts`, `lines.ts`, the matchers (`notes.ts`, `rhythm.ts`, `harmony.ts`, `reading.ts`, `guitar.ts`, `drums.ts`, `voice.ts`, `answers.ts`), `void.ts` and `credit.ts`.

```ts
type CaseId = 'motion' | 'hands-missing' | 'hands-extra' | 'hands-other' | 'octaves-fewer' | 'octaves-more' | 'apart'
  | 'key' | 'relative' | 'mode' | 'scale-type' | 'kind' | 'direction' | 'broken-block' | 'articulation' | 'rhythm-variant'
  | 'subdivision-slower' | 'subdivision-faster' | 'swing' | 'beat-offset' | 'previous-item' | 'inversion' | 'voicing'
  | 'cadence-key' | 'progression' | 'comp-pattern' | 'lick-key' | 'line-scale' | 'read-octave' | 'read-clef'
  | 'read-accidental' | 'section' | 'string' | 'position' | 'shape' | 'bass-role' | 'sung-octave' | 'sung-interval'
  | 'sung-start' | 'ear-concept' | 'drum-voice' | 'groove';
type DiagClass = 'void' | 'graded';   // "graded + line"
interface Diagnosis {
  case: CaseId; cls: DiagClass; intended: string; to: string; toCell?: string;
  conf: number; dI: number; dC: number; e: number;
  line: { en: string; he: string; say?: string[] }; show?: 'replay' | 'ab' | 'diagram';
}
```

**Inputs.**
- The note and rhythm matchers take **`takeDrill`**: `subDrill(drill, ksPlay.per)` or `quartersDrill(drill)` (`Drills.tsx:2034`).
- **The beat's tempo is `clickBpm` (round 10 S1).** The key session's call site overwrites the take's bpm before `done()` sees it: `done(ksPlay ? { ...m, bpm } : m, p)` (`Drills.tsx:2332`). Inside `done()`, `m.bpm` is then the item's tempo in its **own** units (`keyCoach.ts:631`), not the click tempo. So `done()` defines **`clickBpm = ksPlay ? ksPlay.bpm : m.bpm`**, the tempo of `takeDrill`'s beat (`playBpm`, `Drills.tsx:2035`; the code already relates the two as `kq = playBpm / bpm`, `:1919`).
  - Every matcher's beat uses `clickBpm`: rhythm, subdivision and beat offset especially, and the alignment's onset clustering.
  - So does R6's re-grade and its unit conversion.
  - "Slower" (R6 b) stays in the intended item's units: the `bpm` that `done()` already passes to `applyTake`'s `slower` (`:1914`).
- `sung-interval` takes the raw `hz` frames.
- Guitar on the mic takes the guitar onset analysis of the frames.
- **Plumbing (round 10 minor 1).** Three call sites do not carry the inputs today:
  - **The level test's** `ProbeTake … onDone={(m) => done(m)}` (`Drills.tsx:3045`) drops the played notes, although `ProbeTake` has them (`:3062`). The onDone passes `played`, and the strand's `done(m, played)` takes it.
  - **Pieces'** `onDone={(m) => onTake(m)}` (`Pieces.tsx:386`, handled at `:292`) drops them too. It passes `played` the same way.
  - **The raw `hz` frames** (for `sung-interval` and guitar on the mic) live inside `DrillTake`, not in `TakeMetrics`. `DrillTake`'s `onDone` gains an optional third argument, `frames`.
  - **The stage takes** drop the notes too: the free and quarters stages call `stageDone(m, st)` without them (`Drills.tsx:2330`, `:2331`, `:2520`, `:2521`), although `RubatoTake`'s `onDone` already passes `played` (`RubatoTake.tsx:37`, `:91`). The `rubatoOnly` route calls `done({ ...m, bpm }, [])` (`:2054`). They pass `p` into `stageDone(m, st, p)` and on into the `rubatoOnly` `done()`. Until then, stage takes are undiagnosed (including the key session's free stage, `keyCoach.ts:627`).
  - **Until each plumbing step lands, the matchers that need it are unavailable at that site, and no diagnosis fires there:**
    - the note-sequence matcher in the level test and in Pieces;
    - `sung-interval` and the guitar-on-mic matcher wherever `frames` are not passed.

**Call sites:**
- `Drills.tsx` `done()` and `stageDone()`;
- the level test's `done()`;
- `LickRun` (`LickTrainer.tsx:188-194`), `EncoreRun` (`encore/EncoreRun.tsx:107-118`) and `Pieces.tsx:292`;
- the lesson answer path;
- the ends of instrument-game rounds (graded + line).

### 3.2 The note-sequence matcher

**Pre-cap rules** (computed from the intended drill; no slot):
- **Up only:** the intended drill truncated at its top. Fires when the take covers ≥ 90 % of the ascent and ends there.
- **The pitch-class rule:** `scale-type`, `mode`, `read-accidental`, `line-scale`. The differing degrees come from the generated sibling's spelling and are read positionally on the intended alignment. It fires when every occurrence (≥ 2) of a differing degree carries the sibling's pitch class and the other degrees match (D ≤ 0.15).

**Aligned candidates: only siblings the family's generator supports.**
- **Motion (S7):** `contrary` for every hands-together family whose generator accepts it: `genScale`, every scale type including chromatic (`generate.ts:560-563`), and `genArp` (`:768-775`; HT contrary arpeggio levels at `:5905-5907`).
- **Apart:** `third` / `sixth` / `tenth` only where `genScale` keeps them: 7-note scales, plus chromatic 3rd / 6th.
- **Hands:** the other two hand settings.
- **Octaves:** the family's level range.
- **Kind:**
  - for a scale: the same key's arpeggio and the broken `hl-3b` / `hl-ta` / `hl-7a` (≤ 4);
  - for a block item (`hl-3t` / `hl-tb` / `hl-7b`): its broken counterpart;
  - for an arpeggio: the scale.
- **Relative major/minor:** another tonic, so it needs alignment.
- **Rhythm variants:** where the family has variant levels.

**De-duplication by content (minor note 4).** Each generated drill gets a hash of its sorted `(beat, midi, hand)` list. `itemIdOf` keeps `motion` on one-hand specs that `genScale` ignores, so the id is not enough. Duplicate content takes one slot. The case it keeps:
- a **one-axis delta from the intended item** wins;
- the previous item takes that case and line (with the G8 prior);
- `previous-item` is used only for a delta of two or more axes.

**Cap 24, filled in priority order:**
1. previous item
2. motion and apart
3. hands
4. octaves
5. kind
6. key (top 2 by pitch-class histogram, plus the previous rotation key)
7. relative
8. rhythm variants

For an HT 2-octave major scale this is ≤ 1 + 4 + 2 + 3 + 4 + 3 + 1 + 2 = 20. For an HT arpeggio it is ≤ 1 + 1 + 2 + 3 + 1 + 3 + 1 = 12.

**Alignment.**
- Onset clusters of ≤ 60 ms, aligned globally (Needleman–Wunsch).
- Cluster cost = 1 − weighted Jaccard, where WJ = matched weight / (|A| + |B| − matched weight); an exact pitch scores 1 and the same pitch class 0.7.
- A gap costs 1; a trailing gap 0.6.
- `D = cost / max(|E|, |P|)`.
- `e = D(I, c)` is computed from the two generated drills, never assumed.

**Hands (MIDI).** A 2-voice Viterbi split (pitch jump plus a crossing penalty; in a two-note cluster the top note is R). `hands-missing` needs the missing part absent throughout (≤ 1 stray note).

**Piano mic.** The YIN note stream (`DrillTake.tsx:1094-1121`) is aligned against the candidate clusters (any pitch 1, pitch class 0.7), on timed takes only.
- Single-hand cases are enabled.
- HT contrary and apart run in shadow only.
- Parallel octaves are ✗.
- Voicing and inversion are ✗ (`analyze.ts:478`).
- **Heard share:** frames with a pitch (`hz > 0`) between the first and last expected onsets. It must be ≥ 60 %.

### 3.3 The other matchers

| Matcher | Method |
|---|---|
| `rhythm.ts` | **Timed takes with a beat only (round 11 minor 3):** never the free stage, `rubatoOnly` items or `drill.untimed` (`UntimedTake`, `DrillTake.tsx:893`), where `clickBpm` is only a nominal start tempo. **Notes per beat:** median IOI ÷ beat (the beat at **`clickBpm`**, §3.1) fits 2 / 3 / 4 within 8 % on ≥ 75 % of intervals. While a click sounds, 2× or ½× counts as a subdivision case. **Swing:** `swingRatio` (`bassAnalyze.ts:228`), ⚙ 1.4 swung / 1.15 straight. **Beat offset:** constant ±1 or ±½ beat on ≥ 80 % of notes. |
| `harmony.ts` (MIDI) | Classifies the `voicingsOfTake` voicings; root motion against `cadenceLibrary.ts`. |
| `reading.ts` | Diatonic-step offset histogram per hand (±7 octave, ±12 clef); the key signature via the pitch-class rule; `octaveShift` stays the device case. |
| `guitar.ts` | Per-string MIDI for string and shape; position from the fret region ("~" without per-string channels). |
| `drums.ts` | `analyzeDrumTake` voices; groove-bank candidates of the same feel. |
| `voice.ts` | `octaveOffset` (`src/engine/feedback.ts:41`), as `vocal.ts` uses it; the raw-`hz` interval fit within 40 ¢ on ≥ 2 attempts; a transposed start. |
| `answers.ts` | Concept rules: inversion pairs, quality swaps, maj7 ↔ dom7, direction, P8 ↔ unison, relative ↔ parallel, mode neighbours. Constant degree offsets in the sequence answers that `src/engine/coach.ts:320` `SEQUENCE_KINDS` excludes from pairs. |

### 3.4 Gates

`c*` is the best distinct drill after the priors. All thresholds are ⚙.

| Gate | Rule |
|---|---|
| G1 | The verdict is `not`. |
| G2 | `D(c*) ≤ min(0.20, 0.35·e)`. |
| G3 | `D(I) ≥ 0.7·e` and `D(I) − D(c*) ≥ 0.5·e`. |
| G4 | Coverage ≥ 60 %. |
| G5 | Margin to the best distinct drill of another case ≥ max(0.08, 0.25·e). The priors act only here. |
| G6 | ≥ 8 notes, or ≥ 4 chords or bars. |
| G7 | The case is detectable on this input; mic heard share ≥ 60 %. |
| G8 | Priors: previous item −0.05, another key +0.05, another type or mode +0.03. |
| G9 | A void case needs `e ≥ 0.25`. |

The other matchers use their §3.3 fits plus G1, G6, G7, with the untested axis right (pitch D ≤ 0.15). Ear concepts fire on the 2nd occurrence.

**Worked cases.** `diag-owner-case` computes every number below from the generators. It never asserts these figures.

- **A-5 → A-6** (A major, 2 octaves, HT, parallel intended; contrary played).
  - Parallel puts the LH at `base − 12`. Contrary puts both hands on `base` with the LH at `−k` (`generate.ts:589-605`), so the RH note is the same in every cluster.
  - The LH pitch classes coincide where 2k ≡ 0 (mod 7): at k = 0 (the first and last clusters, where the hands meet in unison), k = 7 (up and down) and k = 14.
  - Between the two generated drills, each of those 5 clusters costs 0.26. So e = (24·0.667 + 5·0.26)/29 = 17.31/29 ≈ **0.597** (the test computes it).
  - A precise take plays the unison as one note (cost 0.5 against the parallel cluster), giving D(c\*) ≈ 0.05 and D(I) ≈ 0.62.
  - G2 0.05 ≤ min(0.20, 0.209) ✓. G3 0.62 ≥ 0.418 ✓ and 0.57 ≥ 0.299 ✓. G5: RH alone gives (27·0.5 + 2·0)/29 = 0.466, so the margin is 0.466 − (0.05 − 0.05) = 0.47 ≥ max(0.08, 0.149) ✓.
  - Result: `motion`, void. (A-5's spec and A-6's motion sibling have the same content hash.)
- **A-2 → A-3** (LH alone played for HT, 1 octave).
  - D(I) ≈ 0.5, so e ≈ 0.5, and D(c\*) ≈ 0.03.
  - The runner-up is RH alone, D ≈ **0.46** (LH and RH notes share pitch classes an octave apart: WJ = 0.7/1.3, cost 0.46).
  - Margin = 0.46 − (0.03 − 0.05) = 0.48 ≥ 0.125 ✓.
  - Result: `hands-missing`, void.
- **Key rotation** (previous key D major played for A major). The alignment finds the cheap shifted path: A major's 4th degree onward equals D major from D, so 6 of 7 degrees match exactly once the sequence is offset by 3 clusters. The cost is ~6 end gaps, middle re-sync gaps at the turn, and the G/G♯ clusters: **e ≈ 0.45** (computed, not assumed). A precise take passes G2 (0.05 ≤ 0.16), G3 (0.45 ≥ 0.32; 0.40 ≥ 0.23) and G5. Result: `key`, void (previous rotation key).

### 3.5 Budget

≤ 24 alignments of ≤ 120 × 120 cells (≤ 0.35 M operations): ≤ 15 ms on a mid-range phone. The mic path is ≤ 15 ms. Hard cap 50 ms (`wvN.gate = 'timeout'`).

## 4. Case table

**Class:** V void; V\* void under the stated condition, otherwise G; G graded + line. **Detectability:** ✓ / ~ (partial or shadow) / ✗.

| Course / activity | Case | Class | MIDI | mic | Pri | Phase |
|---|---|---|---|---|---|---|
| Piano technique | motion: contrary ↔ parallel (scales of every type, arpeggios) | V | ✓ | ~ (HT shadow) | P1 | 1 |
| | hands-extra (HT for one hand) | V | ✓ | ✗ | P1 | 1 |
| | hands-other (LH played for RH, or the reverse) | V | ✓ | ✓ (register) | P1 | 1 |
| | hands-missing | V\*: the missing part absent throughout, or the played variant is the previous item; a dropout is G | ✓ | ✗ | P1 | 1 |
| | octaves-more | V | ✓ | ✓ / ~ | P1 | 1 |
| | octaves-fewer | V\*: the complete fewer-octave item, or the previous item; a stop is G | ✓ | ✓ / ~ | P1 | 1 |
| | apart: 3rd / 6th / 10th ↔ octave | V | ✓ | ~ | P1 | 1 |
| | key (S5) | V\*: only the previous item's key or the previous rotation key; any other transposition is G | ✓ | ✓ / ~ | P1 | 1 |
| | relative major/minor | V\* as key (only when it is the previous item), else G | ✓ | ✓ / ~ | P2 | 1 |
| | kind: scale ↔ arpeggio ↔ broken chords | V | ✓ | ✓ / ~ | P1 | 1 |
| | previous item (two or more axes) | V | ✓ | ~ | P1 | 1 |
| | mode, scale type | G (pitch-class rule) | ✓ | ✓ one hand | P1 | 1 |
| | direction (up only) | G | ✓ | ✓ | P2 | 1 |
| | block played for broken | V | ✓ | ✗ | P2 | 1 |
| | broken played for block | G | ✓ | ✗ | P2 | 1 |
| | articulation | G | ✓ | ~ (one hand) | P3 | 4 |
| | rhythm variant | G | ✓ | ~ | P2 | 2 |
| Rhythm and time | subdivision faster (including 2×) | V | ✓ | ✓ | P1 | 2 |
| | subdivision slower (including ½×) | G | ✓ | ✓ | P1 | 2 |
| | swing ↔ straight (V14) | G | ✓ | ✓ | P1 | 2 |
| | beat offset | G | ✓ | ✓ | P1 | 2 |
| Keys harmony | inversion, voicing type | G | ✓ | ✗ | P2 | 4 |
| | cadence key | V\* as key | ✓ | ✗ | P2 | 4 |
| | another progression | V | ✓ | ✗ | P2 | 4 |
| | comping pattern | G | ✓ | ✓ | P3 | 4 |
| Licks and lines | lick key | V\*: the source key (heard or shown) in a transpose-by-ear drill, or the previous rotation key; otherwise G | ✓ | ✓ | P2 | 4 |
| | wrong scale over the chord | G | ✓ | ✓ | P3 | 4 |
| Reading | octave, clef, key-signature misread | G | ✓ | ✓ mono | P2 | 4 |
| Pieces | another section or chunk | V | ✓ | ~ | P2 | 4 |
| | one hand's part only | V\* as hands-missing | ✓ | ✗ | P2 | 4 |
| Guitar | string / position / shape | V\*: an equally hard alternative (another movable shape, the same fret span, no open strings); open strings or a lower position is G | ✓ string, shape; position ✓ / ~ | ✗; ~ position | P2 | 5 |
| | key, scale, subdivision | as piano / rhythm | ✓ | ✓ | P1 | 1–2 |
| Bass | roots for walking; two-feel ↔ four | G | ✓ | ✓ | P2 | 5 |
| Voice | sung octave, interval, start | G | n/a | ✓ | P1–P2 | 3 |
| Ear and theory | concept confusions | G | n/a | n/a | P1 | 3 |
| Drums | drum voice | V\*: ride ↔ hat; a hand hi-hat (42) for the pedal (44) is G | ✓ | ~ | P2 | 5 |
| | groove | V\*: within the same feel; straight ↔ swung is G (V14) | ✓ | ~ | P3 | 5 |
| | sticking on one pad | out | ✗ | ✗ | — | — |
| Games | instrument and answer games | G | ✓ | ~ | P3 | 3–5 |

## 5. Grading

### 5.1 Rules

**R1. Void (V1).** No pass evidence, no miss, no tempo or staircase change, no "almost", no rank-guard entry. The line replaces "Not yet". The sink is §5.3.

**R2. Low confidence.** Graded normally; `wvN` is logged.

**R3. Sounding.**
- A void sounds the intended cell and exercise.
- **A gate pass also sounds `toCell` and c\*'s exercise**, but only from Phase 1c and only for a case that has reached the void stage (below). Before that, `toCell` goes to the trace only, **except on the exact-match fast path (§5.5), which sounds `toCell` from Phase 1b′**.
- If a due check of either cell is **still pending** (offered and not yet taken), it becomes a `void` skip (§5.4), one per cell.
- **Phases (minor note 2).**
  - **Phase 1b:** a matcher-path gate pass marks **only the intended cell** (the fast path, §5.5, also sounds `toCell` from 1b′, through `store.markSound`): a graded + line take already writes it through `recordDrill` (`last`), so `store.markSound` is not needed in 1b. `toCell` goes to the trace (`wv.to`) only, because at the line stage up to 10 % of fires may be false, and `fgDay.sounded` already feeds `interimCold` (`fingering/cold.ts:22`, `Drills.tsx:1891`). Nothing can be spent in 1b: due checks do not exist before H2 step 1.
  - **From Phase 1c:** a case at the void stage's criteria (§9: false-fire bound ≤ 0.5 %, precision ≥ 90 %), whether void or graded + line, sounds `toCell` through a new `store.markSound(itemIds, at)`. It sets `lastSoundAt` (max) on existing item states of `toCell`, updates `local.current`, and sets `fgDay.sounded`; it never writes `lookedAt`. That sounding spends `toCell`'s pending due check. A case still at the line stage writes `toCell` to the trace only.

**R4. Graded + line.** Graded like any failed take.

**R5. Neutrality.** `analyzeTake` output is unchanged by diagnosis. **A void earns no XP and writes no result** (V15, §5.3).

**R6. Credit to the identified item (V4).** Phase 1c, after HOLISTIC-2 step 1, **except for the exact-match fast path, which writes the `sideLog` entry from Phase 1b′ (§5.5)**. Applies to a void whose `to` item has an `ItemState`.
- **(a) Re-grade.** `per` is the run-time note value: `ksPlay.per` in the key session, otherwise `notesPerBeat(takeDrill)` of the intended item. Let **`playedBpm = clickBpm`** (§3.1): `ksPlay.bpm` in the key session, otherwise `m.bpm` of a timed take. That is the run-time click tempo; `analyzeTake` returns the bpm it was given (`analyze.ts:1219`), but the key-session call site overwrites `m.bpm` (`Drills.tsx:2332`). It is never taken from `done()`'s overwritten `m.bpm`. Free-stage takes are not credited at all (R6 i). Let **`notes`** be the take's `PlayedNote[]`. The take is re-graded as `analyzeTake(subDrill(sibling, per), playedBpm, notes)` (`analyze.ts:522`). The tempo is then converted to the **sibling's own units**: `wholeBpm(playedBpm · per / notesPerBeat(sibling), target)` (`ladder.ts:61`, `analyze.ts` `notesPerBeat`). One formula covers both paths.
- **(b) A separate `sideLog`, clean entries only (N3).**
  - An entry `{ at, bpm, v: 'clean' }` is appended to the new field `ItemState.sideLog` **only when the re-grade's verdict is `clean`**, with the tempo in the sibling's units, and never on a take played after "Slower": the take's tempo below 0.99 × the **intended** item's `goalBpm`, compared in the intended item's units (the tempo the take was offered at), as `applyTake`'s `slower`. An `almost` or `not` re-grade writes nothing; it is kept in the trace only (`wv.credited`).
  - Nothing else on the sibling is written, besides the R3 sounding. Credit **never writes `cleanBpm` or `passLog`**.
  - `sideLog` is merged as a union in `mergeItem` (`storage/drillMerge.ts:70`, `unionLog`) and capped at `PASS_CAP` (60, `drillMerge.ts:10`).
  - **No anchors or clocks.** Side entries never set or move `firstTargetAt`, `firstTargetDay` or `established` (HOLISTIC-2 v18 l.179), or any planner clock: FSRS due dates, `lastQual`, the ladder's recency and `goalBpm`, or due-check offers. The cold-half clock starts only on a normal take.
- **(c) Readers: one measurement reader, plus listed display readers.**
  - **The measurement reader** is the H2 warm-half evaluator (3 counted clean takes at ≥ 95 % of target on ≥ 2 days, H9). It reads `sideLog` only **inside the normal-take write path** (`applyTake` → `store.recordDrill`), counts side entries toward the warm half there, and is the only place that stamps **`passedAt`**, on a normal take. `itemPass` / `itemStatus` (computed on read) never read `sideLog`. So a credit write cannot close an item, and an item closes only on a later normal take that also meets the cold half.
  - **Display-only readers (the full list):**
    - the item's result and detail line "also played (side): ♩n" in `Drills.tsx`;
    - the calibration trace export (`storage/takeTraces.ts`).
    - Neither feeds any status, best, rank or planner.
- **(d) Readers that cannot see credit**, because credit never writes these fields. The table is illustrative, not complete (others include `App.tsx:2139,5027`, `encore/assign.ts:358`, `encore/community.ts:320`, `stepChannel.ts:26`); none can see credit for the same reason:

  | Field | Readers |
  |---|---|
  | `cleanBpm` | `tiers.ts:83` `playerTier`; `keyCoach.ts:352,367,471`; `src/engine/drills/coach.ts:358`; `keyMatrix.ts:95,101,141`; `keyMastery.ts:112`; `rankBadges.ts:35`; `sessionNeed.ts:42`; `snapshot.ts:148,232`; `itemStatus` ('almost'); `afterTake` record bonus |
  | `passLog` | `ladder.ts:41` `itemPass`; `keyMatrix.ts:158`; `plateau.ts:45`; `snapshot.ts:325`; `profile.ts:119`; the encore and lick bests; `Drills.tsx:2050` `liveOn` |

  `diag-credit-side` asserts that both fields are byte-identical after a credit, and that `sideLog` is named only in the `ItemState` type (`types.ts`), the writer (`credit.ts`), the warm-half evaluator, `mergeItem` and the two display readers in (c). It checks this with an allow-list grep. `portable` / `stable` serialise generically and need no entry.
- **(e) Display.** The display readers in (c) show side entries as "also played (side)". That is never shown as the item's best.
- **(f) No rating event, no planner state.** No `onTake`, no events, no FSRS, ladder misses, `history` or coach state.
- **(g) The sibling's pending due check** becomes a `void` skip (R3, one per cell).
- **(h) No XP.** The credit is a `sideLog` entry only; it earns no XP for either item, since a void earns none (V15).
- **(i) Never credited:**
  - in the level test, checkpoints, capstones, probes, challenges, guard or pass probes, or the closing review;
  - to an item with no `ItemState`;
  - for graded + line cases;
  - on the mic beyond the detectable cases;
  - **from any free or quarters stage take (`Drills.tsx` `stageDone`, `:2051`; `EncoreRun` `settle(…, 'free' | 'quarters')`, `encore/EncoreRun.tsx:100-114`, `:257-258`), a `rubatoOnly` item (`Drills.tsx:1956`, routed at `:2054`), or any untimed take (`drill.untimed`)** (round 5 S3, round 9 minor 3).
- **(j) Harness.** The sibling-credit learner (§5.4).

**R7. Cap (V5).** Per item per local day (`fgDay`). `fgDay` is per device, so two devices can each allow 3; this is accepted (the 14-day rule of §5.4 is cross-device through the skip log). After the 3rd void comes Listen first (where allowed, §6.1). Every later diagnosed take of that item that day is graded normally, with its line.

**R8.** The key session's "never the same take twice at one tempo" rule exempts a void retake.

**R9. The level test (V7).**
- `StrandState` gets `voided: number[]`, and `last: Verdict | 'void' | null`. A level test saved before the build resumes with `voided ?? []` (never lose progress).
- **The reading and ear sections never void (D4):** every case there is G, so there is no re-offer.
- **The re-offer's brief (minor note 2).** `step()` sets `auto = (s.at === st.at)` (`Drills.tsx:2933`), which would count in straight after the line. On a void re-offer the strand instead calls `reopen(kind)` with `noAuto`: the brief opens and waits for Ready (or a MIDI note), because a second void is a recorded miss.
- `recordTake(s, 'void')`:
  - when `s.at` is not yet in `voided`: returns `{ ...s, voided: [...s.voided, s.at], last: 'void' }`, with `takes`, `retried` and the edge unchanged;
  - otherwise: a defensive alias that returns `{ ...s, takes: s.takes + 1, hi: Math.min(s.hi, s.at), last: 'not' }`. It is never reached on the normal path (below).
- **A second void of a step takes one path only (round 10 minor 2).** It is not a void. The strand hands the take to its normal `done()` path as a `not` verdict: `applyTake` + `onTake` (`Drills.tsx:2942-2943`, with the take's normal XP), then `step('not')`, which itself calls `recordTake(st, 'not')` (`:2930`). `recordTake(s, 'void')` is called **only for a first void**, so the take is never counted twice. The item state sees the miss.
- `nextStep`: `if (s.last === 'void') return s.at;` before the budget check.
- The void does not change `retried`: an "almost" after a void is handled exactly as if the void had not happened.
- **What a level-test (first) void writes (minor note 2):** the R3 sounding marks of the intended cell and the looked mark (`store.markLooked` / `fgDay.looked`). The level test does not call `onVoid` / `recordVoid`, so here **`store.markSound` also writes the intended item** (its `lastSoundAt`, and `fgDay.sounded` for its cell), the job `recordVoid` does on the other paths (round 9 minor 5). No XP and no result, as for every void (V15). The strand does not call `onVoid`. No `applyTake`, no rating event, no credit. The strand records `defaultChannel(d, stt)` without `looked`, but every reading, ear and channel-check case is G anyway (D4). **No model is played** (§6.1).

### 5.2 Measurement effects

- **The guard** reads counting cold checks only. A void skip is a miss there only under §5.4.
- **Current form** ignores skips (HOLISTIC-2 l.332), so a void look vanishes. Accepted: current form is not rank.

### 5.3 The void sink

| Path / sink | On a void take |
|---|---|
| **`Drills.tsx` `done()`** (l.1870–1958) | |
| `refineCal` | written |
| `recordTakeAnalysis` | skipped |
| `takeTrace` | written with `wv`, `void: true`; not pushed to `cTraces` |
| `recordFingerEvidence` | skipped |
| `fgPlan` / `fgAsk` | replaced by the diagnosis label (§9); `fgRecord` sends the trace |
| `drumTrace` | written with `wv` |
| voice | a `DiagTrace` `{v: 5, id, fam, at, src, wv}` |
| **sounding** | (1) `markSounded(cell)` (`fgDay.sounded`) for the intended cell and `toCell`. (2) **`ItemState.lastSoundAt`**: `recordVoid` writes it on the **intended** item (if it has a state). `store.markSound` writes `toCell` (from Phase 1c, for cases at the void stage, R3): c\*'s item if it has a state, otherwise any existing `ItemState` of c\*'s cell. A cell with no item state has no due check, and `fgDay.sounded` covers the interim cold rule. **No `takes: 0` states are created.** (3) `cellLastTake` (`fingering/cold.ts:11`) reads `max(last, lastSoundAt)`. Its `!st.takes` filter (`:14`) still applies to `last`, but is dropped for `lastSoundAt`, so a stage-only or zero-take state that carries a sounding is not ignored. (4) `mergeItem` takes the **max** of `lastSoundAt` (minor note 7). (5) `local.current[id]` is updated too, so the next take's `stateOf` keeps it. `last` and `takes` are untouched. |
| pending due check | a `void` skip (§5.4), after H2 step 1 |
| `applyTake`, `notePresented`, `newBestOf` / `setBest` / `cBests`, `setPrior` / `lastTake` | skipped |
| `count.current.takes` / `.clean` | skipped; `count.current.voids++` |
| **`onTake` → `App.take()` → `store.recordDrill`** | **Replaced by `onVoid` → `store.recordVoid` (coordinator decision, round 8: voids earn no XP).** |
| | **No XP and no result from the void handler.** The void handler writes **no history row** (`LessonResult`), **no XP** and **no take counts**: no `bumpTake` / `takeCounts` entry (the daily repeat count exists only to scale XP), no `drillSessionXp`, no `noteTake`, no `afterTake`, and no per-take ledger booking (`book` / `bookResult`). It also adds no `stats.days`, `xpByDay`, streak bump or `bandMs` of its own. A local `drillSession.voids` counter is kept for the trace only and never reaches a result. **Time-based accounting is unchanged (V15, option a):** the practice clock (`storage/practice.ts`, `markPracticeDay`, Momentum time), the workout live-block credit (`flushLive`) and the Pieces wall clock count the time on screen whatever the takes' verdicts, voided ones included. They may make the day a practice day. |
| | **Voids-only sessions.** `techResult` (`App.tsx:2253-2260`) is unchanged: it records only when `takes > 0` (`if (!t0) return null`, `:2259`), so a voids-only session writes no technique row, which is what the code already does for a total of 0. Nothing else writes a session for it either: the repertoire branch also needs `t0 > 0` (`App.tsx:2575`); Pieces writes its `log:piece` row only from `onMinutes` with real minutes; Licks and Encore record only through `onTake`, which a void never calls. Whether such a day is a practice day is decided by the time-based accounting above, not by the void. |
| | **`store.recordVoid(itemId, soundAt)`**, a new method beside `recordDrill` (`progress.ts:1030`). One `drillLock` write: **only if the intended item already has an `ItemState`**, its `lastSoundAt` (max) and `lookedAt` (§6.1); otherwise nothing in `Progress`. The `fgDay` marks (`sounded`, `looked`, the R7 void count) are written beside it on the device. It never creates a state, never writes `takes`, `activeMs`, `last`, rating events, gains, badge counts or snapshots, and never calls `recordCompletion` / `putProgress`. `markDrillDirty([itemId])` when a state was written. A clean re-grade's `sideLog` entry (R6) is written through `onItem` on the **sibling** item; it carries `{ at, bpm, v }` and needs no take id. |
| `setRes` | written with `m.diag` |
| **`coachNext` → `coachAfter`** (S3) | **Before the `ks` dispatch** (`src/engine/drills/coach.ts:420`), a void returns `{ state: c0', line, end: false }`. Here `c0'` is `c0` **unchanged** except `ks.visitTakes + 1` in the key session. The generic coach changes nothing (elapsed time runs by itself). This holds every key-session counter: `bad`, `stepTakes`, `stepped`, `easy`, `ks.clean`, `good` / `back`, `lastBy`, `dayStart`, `flow`, `warmLeft`, `comfort` / `rungMin`, `limited`, `probe` / `probeRH`, `sep`, `free` / `freeMiss`, `almost`, `floor`, `chal`, `c.takes` and `c.clean`. It also holds the generic coach's `takes`, `clean`, `sinceReview` and `thin`. **No `ceiling`**, so `withCeiling` never rests an item over a void. The R7 counter lives in `fgDay`, not the coach state. R8 applies. **End (round 4 minor 10, round 5 minor 9):** at `timeUp` the generic coach returns `{ state: c0', line: summary(fam, c0', diagLine), end: true }`, wrapped like the normal path (`src/engine/drills/coach.ts:459`), so the session summary still shows; otherwise `end: false`. **The demo (minor note 6):** since `c0` is returned unchanged, `demo` stays true on a step's first take (`src/engine/drills/coach.ts:283`, `:345`), so **the generic coach's retake after a void replays the demo**. That is intended: the demo is a heard model, and under D4 no void case remains on an ear or reading take where that would matter. **The key session replays its demo too (round 11 minor 5):** `ksAfter` is what clears `demo` (`keyCoach.ts:737`), and `ksTake` plays it when `c.demo && c.spec === 0` (`:626`). With `c0'` unchanged, a void on a key session's first take replays the demo, for the same reason. **Coach XP (round 11 minor 4):** the void calls `coachNext(m, 0)`, so `cXp` (`Drills.tsx:1961`), shown as "+N XP" in the coach summary (`:2165-2166`) and saved with the run (`:1604`), never shows XP that was not awarded. In the key session, when the time budget is spent, the void falls through to its own end handling (`ksSummary`) without counting the take. **The retake's kind (minor note 8):** `probe` / `warmLeft` stay held for the coach's own tempo choice, but the retake right after a void is a warm take of a just-sounded cell. `CoachTake.afterVoid` makes `done()` record its trace kind as `'normal'` (never `'probe'`, `'retention'` or `'review'`, `tendency.ts:27`). Its cold flag is already false through `fgDay.sounded`. |
| `hfMiss` | not incremented; the line is spoken; retake at the same bpm |
| `setBpm(lad.next.bpm)` | not moved |
| **`stageDone()`** (l.2051) | no `withStageTake`, no `recordTakeAnalysis`, no `count.current.takes++`; `onVoid`; the `coachAfter` void path; `hfMiss` unchanged |
| **`LickRun`** (`LickTrainer.tsx:188-194`) | no `applyTake`, no `lickEvents`; `onVoid`. **No brief gate** (minor note 7): the line is shown, and the next take waits for a tap or a MIDI note (its `autoStart` is false for the take after a void). The same applies to `EncoreRun` and `Pieces`. |
| **`EncoreRun`** (`EncoreRun.tsx:107-118`) | no `applyTake`, **no `phraseTake`, no `onBook`**, no events; `onVoid` |
| **The looked mark** (N2) | set on every void (§6.1) |
| **`Pieces.tsx:292`** | no `recordRep`, no `recordTakeAnalysis`; the line; `onVoid` |
| **The level test** | R9 |
| **`useBriefGate`** | `reopen(kind)` sets gate state `{ forceOpen: kind, noAuto: kind }`. `prop(b)` returns `'open'` for that kind, **overriding `briefStateOf`** (`src/engine/drills/taskBrief.ts:112-115`, since Phase 0). That function returns `'none'` when `prev === next`, which is exactly the case for the retake after a void (same kind as the last), and `'compact'` for a kind in `seen`. `forceOpen` overrides both. It also sets `noAuto: true`. `onReady` (the take starting) clears both, so the flag never sticks to later briefs of the kind. `DrillTake`'s `briefAuto` (`:859`) adds `&& !brief?.noAuto`, so this page alone waits for Ready or a MIDI note (`useAnyNote`, `BRIEF_ARM_MS`, `:884`) even in a flowing coach run (V12). On the mic, a tap is needed. Every other brief keeps today's auto behaviour. |
| **Credit** | `credit.ts` → `store.setDrillItem` with `sideLog` only (R6) |

The drum void (`DrillTake.tsx:1265`) is not a model: it records no sounding mark.

### 5.4 The `void` skip class, and the HOLISTIC-2 amendment

**How it is read: as an unplayed due check** (HOLISTIC-2 l.332, §1.7 step 6), with one tightening (S5):
- **(a) Where it counts.** In the 30-day skip share. It is a miss **in the guard record only**, and only when the share including it is above 10 % at the skip (sticky). It never enters the V1 clean share and never resets a pending pair.
- **(b) No same-day re-offer.** It spends the cell's due check for the day, for every kind. FSRS re-offers on a later day.
- **(c) Readiness (S4a).** It makes **no entry** in a cell's last ≤ 3 probe-band takes (§1.7a), exactly like an unplayed check: the harnesses push `probeLog` misses only for ungated warm-first skips (v18 `simulate.ts:865,1274`).
- **(d) `toCell` (S4b).** A pending due check of `toCell`, sounded first by **any** gate-passing diagnosis (void or graded + line, credited or not, in the level test, on the mic, or for an item without a state), is a `void` skip read the same way. It is not a warm-first skip. One skip per cell.
- **(e) One skip per cell** (`cellKeyOfId`, `fingering/cell.ts:15`, takes out hands).
- **(f) Kinds.** All five due-check kinds of l.332. No `ev.cold`, since no rating event is written.
- **(g) The 14-day rule (S5), counted per diagnosed take (minor note 1).** **Per area, the first diagnosed take in any rolling 14 days that creates void skips has all of its skips read as unplayed (above): the intended cell's and `toCell`'s, in that order. Every void skip created by a later diagnosed take in that area within the window is read as a warm-first skip: always a miss (H15).** So one take never uses up the allowance against itself.

**Why the 14-day rule.** A void cannot be a cheap disguised warm-first skip, and honest confusion still costs nothing:
- The brief fix (§7), the line and the reopened brief tell the learner exactly what was misread. A second misread of a cold check in the same area within two weeks is unlikely to be honest.
- A void-picker who plays a voidable sibling before the check on the worst 9 % or 18 % of days (about 1.4–2.9 such days per 14 at 4 days a week) gets at most one gated skip per window. The rest are misses, as H15 intends.
- The honest learner keeps the free first misread per window.
- **Fallback:** if the harness shows the void-picker above H19's picker bound even so, every void skip is read as warm-first, so a void then protects only the ladder and tempo, never the cold check. That fallback is the measurement agent's call on the numbers.

**The amendment for SPEC-HOLISTIC-2.** The v19 draft has H19 = 10 %, but no `void` class. The measurement agent applies these:
1. **l.332:** `how: 'warm-first' | 'unplayed' | 'void'`. "A void skip (SPEC-DIAGNOSTIC-FEEDBACK §5.4) is read as an unplayed check, except that the skips created by a second or later diagnosed take in the same area within 14 days are read as warm-first."
2. **l.182 §1.6:** "a cell sounded first by a gate-passing diagnosis (a void take, a side-take credit, or the identified item of any diagnosis) is not a warm-first skip; its pending due check is a void skip; no later take that day counts."
3. **§1.4:** "void, side-credit and identified-item soundings are sounding takes (`lastSound`, `lastSoundEx`), never cold takes".
4. **§1.7 step 6:** "the gate covers unplayed and void skips (those of the first diagnosed take per 14 days per area); later ones are warm-first".
5. **§1.7a:** "void and unplayed skips make no readiness entry" (stated explicitly).
6. **§1.6 V1:** "`sideLog` entries (clean re-grades only) count only toward the warm half, evaluated in the normal-take write path; `passedAt` is stamped only on a normal take; side entries never set `firstTargetAt` / `firstTargetDay` / `established` or any planner clock".
7. **The harness** (`src/engine/measure/sim/`):
   - the `void` class and the 14-day rule in the skip log;
   - an **honest-confusion learner** (1 void per 15 due checks in month 1, then 1 per 60; plus a scripted row for the owner's case);
   - a **sibling-credit learner**;
   - a **void-picker learner** (on the worst 9 % / 18 % of days it plays a voidable sibling before the due check, then practises warm).

   **Targets:** the primary honesty target at the sweep's worst point and H19's day-picker bounds hold with the void-picker and with credit on. The honest-confusion learner's days per tier are reported.

**The build dependency (V13).** The app has no skip log, due-check offering, `ev.cold` (`rating.ts:42`) or `lastSound` today; only `interimCold`. Phase 1c waits for H2 step 1 and for a HOLISTIC-2 version carrying items 1–7.

### 5.5 The exact-match fast path (owner, 2026-11-29; Phase 1b′)

**Why.** The calibration pipeline (shadow, labels, Line-stage criteria, §9) exists because the matcher *infers* intent from an imperfect take. When the take's **notes** match a catalogue sibling exactly and the real grader passes them, nothing about the notes is inferred: grading against a known drill is deterministic.

**What stays uncertain.** MIDI and the mic cannot tell which hand played (round 12 S1), and the register can be wrong. So the fast path excludes every case that only register decides (F8).

**Definition.** A take is a fast-path take only if F1–F10 all hold:
- **(F1) It fails** the intended drill: verdict `not` (G1).
- **(F2) Exactly one sibling re-grades clean.** `analyzeTake(subDrill(sibling, per), clickBpm, notes, cal, opts)` gives `clean` for exactly one drill in the F3-filtered, de-duplicated candidate set (§3.2: content hash, family-existing siblings, cap 24). `clickBpm` and `per` follow R6(a) (`clickBpmOf`, `src/engine/diagnose/index.ts:114`), and "Slower" is judged in the intended item's units.
  - **`opts` (minor 2).** `DrillTake` grades with `pedal`, `softPedal` and RMS `frames` (`DrillTake.tsx:974-983`, `:1306`), but `onDone` passes only `{t, hz}` frames. 1b′ plumbs `pedal`, `softPedal` and the RMS frames into `done()` beside the notes.
  - **Until then,** the re-grade runs without them, and any sibling whose goal needs them is skipped: pedal drills, soft pedal, and mic touch / dynamics goals.
- **(F3) A correctness gate, pinned, never raised (round 12 S2).** Only candidates with alignment distance `D(c) ≤ 0.15` are re-graded, and uniqueness in F2 is defined over this set on purpose.
  - It is not a cost knob. A clean re-grade can occur at D 0.46: chord-set siblings absorb the other hand's notes.
  - A test pins the value (`diag-fast-path` row k).
- **(F4) Exactness (round 12 S2), computed from the re-grade itself (round 13 minor 5).** In the re-grade's `TakeMetrics.perNote`, every matched `played` note is the exact pitch, and each played note object is used once (unison twins aside). Every played note inside `analyzeTake`'s window `[−1, beats + 1]` beats is used. In other words, every played onset in the window matches **exactly one** expected note of the sibling:
  - no chord-set absorption (the `hl-tb` / `hl-7b` block forms take any allowed-pitch-class note into a chord, `analyze.ts:196-201`), and no extras;
  - the count of played notes in the window equals the sibling's distinct expected notes, allowing for unison twins (the contrary start).
- **(F5) The take ends (round 13 minor 6).** There are no played onsets later than the sibling's **last expected onset + ½ beat**, measured at `clickBpm` in `subDrill(sibling, per)` beats. Onsets before −1 beat (count-in noodling, which `analyzeTake` ignores) do not block the fast path. `analyzeTake` ignores notes after `beats + 1` (`analyze.ts:159`), so "clean" alone does not mean the take ended.
- **(F6) Real siblings only.**
  - **(a)** The pre-cap rules are not drills, so they are never fast-path candidates (round 12 S4): up only, and the pitch-class siblings (same-tonic `mode` / `scale-type`, `pcSiblings`).
  - **(b)** The matcher's indistinguishable skip `e < 0.05` (`notes.ts:695`) applies too (minor 3). A sibling whose notes in order are indistinguishable from the intended item (a rhythm variant, or a spec field the generator ignores) can re-grade clean without telling anything apart, and its line would fall back to a meaningless label (`prevLabel`).
  - **(c)** Two or more clean siblings: no fast path; the take falls back to the matcher path.
- **(F7) Mic (minor 1).** Only cases with `detectable(case, 'mic', ht).ok && !shadowOnly` (`cases.ts:96-97`), with the heard share ≥ 60 %. That excludes HT contrary / apart (shadow-only), `hands-missing`, `hands-extra`, `broken-block` and parallel octaves. **Score-informed mic takes are excluded entirely (round 13 minor 7).** For chord drills (`chordId`, e.g. `hl-tb` / `hl-7b`), the mic notes come from `scoreInformedNotes(intended drill, …)` (`DrillTake.tsx:1077`, `:1299-1301`; `pianoMic.ts:43-86`), at the intended octave and attack times. So those notes are conditioned on the intended item, and nothing about them is deterministic.
- **(F8) Register is not hand (round 12 S1).** **No fast path** (no void, no credit, no live line) when the sibling's notes equal an **octave transposition of a part of the intended drill**: either hand's part, or both hands, shifted by ±12 or ±24 semitones. That covers:
  - **`hands-other`** (the L sibling is the R content one or two octaves down, `generate.ts:576`, `:623`, `:773`), so a right hand played an octave low cannot void or credit the left-hand item;
  - **`hands-missing` / `hands-extra` takes that register alone decides** (e.g. `hl-3t` RL with both hands an octave low matches the L-only sibling).

  - **(round 13 S2) the intended item with one hand's part shifted by ±12 / ±24 and the other unchanged.** The test uses **the one register comparison** of this section (round 15 minor 2): (beat, pitch) **multisets**, hand labels ignored as `analyzeTake` does, in the re-grade's units (`subDrill(x, per)` for every drill compared). F8, F8′'s exception, the previous-item register test and the identical-content check all use it. This covers tenths ↔ thirds (R −12, or L +12) and F♯ sixths (R −24) (`generate.ts:588-599`). It matches the repo's own `hand-octave` slip model (`tests/diagGen.ts:40`, `:80`), which treats one hand an octave off as a sloppy take of the **intended** item.
- **(F8′) A hand change on a single-hand sibling (round 13 S1).** **No fast path when the sibling is a single-hand drill and `'hands' ∈ axisDiff(intended, sibling)`.** The one exception: the intended item is RL and the F8 transposition tests fail. That exception keeps the R-only `hands-missing` siblings of an RL item on the fast path. Their V\* condition ("absent throughout") is decided by `oneVoiceOnly`, as on the matcher path (`notes.ts:246-250`, `:730`):
  - **contrary:** `oneVoiceOnly` holds, so the case is **void**;
  - **`hl-tb` / `hl-7b`:** the 2-voice split puts about half the block notes in the L voice, so the condition fails and the case is **graded + line** (round 14 minor 1). That is the safe, consistent choice: exactness (F4) proves which drill the notes match, not which hands played.

  F8′ itself covers `hands-other` and every previous item that changes R ↔ L. An **RL → one-hand** previous item that differs on another axis passes F8′'s exception; **F8″** stops it (round 14 minor 3). MIDI cannot tell which hand played those.
- **(F8″) One axis for a void (round 13 minor 9; scope fixed in round 14 minor 2).** F8″ applies to **voids only**: a sibling that differs from the intended item on two or more axes (`axisDiff` length ≥ 2) is never a fast-path void.
  - **A void-class two-axis case takes no fast path** and stays on the matcher path. That covers:
    - a kind sibling that also drops a hand (the RL scale's k-sharm siblings are R-only, `notes.ts:501`, so the line "broken thirds… the scale" would not mention the missing hand);
    - every void-class `previous-item`, which by definition differs on ≥ 2 axes. So **`previous-item` never takes the fast path as a void**.
  - **When D4 or G9 makes a two-axis case G** (a `previous-item` or an R-only kind sibling on a measured channel, an ear / memory take, or with `e < 0.25`), it is **graded + line**: no void, no credit, and a line that describes notes played exactly. That is allowed (round 15 minor 3).
  - **A G-class two-axis case is graded + line.** The one that occurs is **`relative`**, which is always key + mode (`notes.ts:347-349`, `:519-522`). It is **acceptable**:
    - the notes are exactly the relative scale, so the line ("You played F♯ minor. This one is A major.") is true;
    - the take is graded normally, with no void and no credit.
  - **Block for broken with an added LH (round 14 minor 5).** For intended `hl-ta` RL (content R-only), the kind sibling `hl-tb` RL carries LH roots: one axis by `axisDiff`, two in content. It voids with the "block chords" line, which does not name the added hand. This is accepted as cosmetic: the exact `hl-tb` RL notes were played, so the intent is certain.
- **(F8‴) Keyboard shift (round 13 minor 8).** No fast path when the intended take's `m.octaveShift` is defined (`analyze.ts:1190-1208`, `OctaveFix`). The "keyboard may be shifted" message wins.

- **(F8⁗) Hand lines under a previous-item register shift (round 14 S1; moved into the definition in round 15 minor 1).** **No fast path** when the case is `hands-*` and the previous item P passes the register test of the credit list: P is single-hand with hands different from the sibling's, and the sibling equals `subDrill(P, per)` shifted ±12 / ±24 under the one register comparison. P's register shift could explain which hand is "missing".

  These takes stay on the matcher path, with its shadow, labels and Line-stage rules.
- **(F9) D4 holds unchanged.** In D4's settings the case is G: line only, graded, no void, no credit. The settings are reading families, measured channels, the level test's reading and ear sections, the channel checks, and ear / memory takes (except `hands-*` / `octaves-*` named by the brief).
- **(F10) Timed takes, and the sites.**
  - Never the free or quarters stage, a `rubatoOnly` item or an untimed drill (the R6(i) set). Those takes go to `stageDone` and never reach `done()`.
  - 1b′ covers the note-matcher scope (`noteMatcherScope`, the Phase 1 piano-technique cases) at two sites:
    - `Drills.tsx` `done()` (drill runs, coach, key session, list runs, workout);
    - **the level-test strand's `done`** (`Drills.tsx:3144`, `ProbeTake` `:3255`), where it is graded + line only (below).
  - Licks, Encore and Pieces join when their cases do (Phases 4–5).

**The case and its class** come from `cases.ts` / `axisDiff(intended, sibling)` as on the matcher path. The previous item takes its one-axis case (a two-axis previous item never takes the fast path as a void, F8″). The class follows §4, then D4 (`d4Class`), then G9 (`e ≥ 0.25` for a void).
- **Void class** (V, or V\* with its condition met) → a **minimal void** (below). Examples:
  - contrary for parallel;
  - a clean complete one-octave scale for `octaves-fewer`;
  - a scale for an arpeggio;
  - the previous rotation key.
- **G class (round 12 S4)** → **graded + line**: the line is shown, and the take is graded normally. The reachable examples:
  - broken played for block (`hl-ta` for `hl-tb`);
  - a transposition to a key that is neither the previous nor the rotation key;
  - `hands-missing` / `octaves-fewer` when their V\* condition fails;
  - a void-class case with `e < 0.25` (G9).

  `mode` / `scale-type` / `direction` / swing are not fast-path cases (F6a; swing has no sibling drill).

**Behaviour, live at once.** No shadow, no labels, no Line-stage entry criteria. The matcher path for imperfect takes is unchanged.
1. **The line**, plus Show me / Listen first under §6.1's rules, and the brief reopened with `noAuto`, as in Phase 1b.
2. **A minimal void** before HOLISTIC-2 step 1, for void-class cases outside the level test.
3. **The sibling's `sideLog` credit**: **void class only** (R6, R6 i: never for graded + line), and subject to F8–F8‴ and the credit-target rule below.
4. **Sounding (round 12 S3),** in both the void and the G case: `markSounded(toCell)` (`fgDay.sounded`), and `store.markSound(toCell)` (`lastSoundAt`, max, on an existing state of c\*'s cell), beside the intended cell's marks. The sibling was certainly played, so the fingering interim cold rule (`interimCold`, `Drills.tsx:2048`) no longer traces a later take of that cell as cold.

**The level test.** A fast-path take there is **graded + line**: the line for 2 s, and the take graded normally through the strand's `done`, with no credit (R6 i). It still sounds `toCell`. **It does not set the looked mark** (round 13 minor 2): §6.1's rule wins, so a graded + line take without Show me never sets it, and Show me is not offered in the level test anyway. R9's void re-offer lands with 1c.

**Why a minimal void is safe before H2 step 1:**
- **The skip gate and cold checks.** There is no due-check offering, skip log, `ev.cold` or `lastSound` in the app yet; only `interimCold`, which flags fingering traces. So no cold check can be dodged.
- **The condition on H2 step 1 (round 12 S3).** H2 step 1 must ship with §5.4's amendment items 1–7, covering **both** the intended cell's and **`toCell`'s** pending due checks (§5.4(d), items 2–3).
  - **The fallback:** if H2 step 1 lands without them and **either** cell has a pending due check, the fast-path take is **graded + line, with no credit and no `toCell` sounding**, until 1c.
- **Passes cannot be inflated.** A void writes no pass evidence: no `applyTake`, `passLog` or `cleanBpm`. It only avoids a miss.
- **Farming an easier sibling** (a clean RH-only or one-octave take) avoids ladder misses only, bounded by **R7: 3 voids per intended item per local day**. F8 removes the register-only cases.
- **Credit fan-in (minor 8).** One sibling can be credited from several intended items (the L item from both the R and the RL item). So `sideLog` credits are also capped at **3 per sibling item per local day**. H9's 2-day rule limits the effect further.
- **Challenges (minor 9).** On a key-session challenge take, a void skips `applyTake`, so no challenge ceiling (`ceil`) is written. The ceiling is deferred, up to R7's 3 times a day. That is intended: the take was not an attempt at the intended item.
- **Time accounting** stays option (a) (V15). The void handler writes no time.
- **Coach state:** the §5.3 `coachAfter` void branch (`c0` unchanged except `ks.visitTakes`; no `ceiling`; `summary` at `timeUp`; `coachNext(m, 0)`; the demo replays; R8; the retake traced as `'normal'`).

**Sinks for a fast-path void** (`Drills.tsx` `done()`, HEAD 061d9acc; the diagnosis already runs first at `:2027-2028`):

| Sink | Fast-path void |
|---|---|
| `lastPlayed.current` (Encore "Keep this phrase" notes) | written (the notes really played) |
| `playedSpec` / `playedFull` (round 13 S3) | **`playedFull` stays the intended (presented) item**: it is the next diagnosis's previous item (`Drills.tsx:2029`, `:2220` `diagPrev`), and a sibling that was never presented must not become "the last exercise" or turn a later G case (e.g. a repeated non-previous key) into V\*. **`playedSpec`** (the Rule B1 brief contrast, `briefPrev`) **is set to the sibling's spec** (round 14 minor 6), so the next brief contrasts with what was actually played. `playedSpec` is typed `SiblingSpec` (`taskBrief.ts:46`, `Drills.tsx:1976`): a `Pick` of `DrillSpec` (`hands`, plus `motion`, `octaves`, `perBeat`, `swing`, `variant`, `kind`), so the mapping is a field pick from the sibling's generated `DrillSpec`. |
| `refineCal` | written (input calibration) |
| `recordTakeAnalysis` | **skipped** |
| `takeTrace` | written with `wv` and **`wv.fast: true`**; not pooled: `poolable` (`src/ui/diagPolicy.ts`) returns false for `wv.fast && wv.cls === 'void'` even while `DIAG_VOID_LIVE` is off |
| `fgRecord` (calibration accounts) | sends the fast trace (useful for audit); no label question is asked |
| `recordFingerEvidence`, `fgPlan` / `fgAsk` | **skipped** |
| `diagAsk` (label) | **not asked** |
| sounding | `markSounded` for the intended cell and `toCell`; `lastSoundAt` on the intended item (`recordVoid`) and on `toCell` (`markSound`) |
| looked mark | set: `ItemState.lookedAt`, the per-run `lookedIds`, and **`fgDay.looked`, a new field** |
| `applyTake`, `notePresented`, `newBestOf` / `setBest` / `cBests`, `setPrior` / `lastTake` | **skipped** |
| `setSel` | cleared, as after any take |
| `count.current.takes` / `.clean` | **skipped** (`count.current.voids++`) |
| `onTake` (rating event, XP, `takeCounts`, band tip) | **skipped**: no XP, no take counts (V15) |
| `setRes` | written with `m.diag` |
| `coachNext` | `coachNext(m, 0)` → the `coachAfter` void branch |
| `hfMiss` | not incremented; the line spoken; a retake at the same bpm |
| `setBpm(lad.next.bpm)` | not moved |
| R7 counter | **`fgDay.voids[itemId]`, a new field**, +1; past 3 that day the take is graded + line |
| credit | the sibling's `sideLog` entry, if R6, the credit-target rules and the per-sibling cap allow. It is written through `credit.ts` → `onItem` → `store.setDrillItem` (as §5.3), on the sibling's item only. **`fgDay.sideCredits[itemId]`, a new field**, counts it. |

**Credit now.** R6's measurement reader (the H2 warm-half evaluator, inside the normal-take path) does not exist yet. `itemPass` / `itemStatus` never read `sideLog`, and its other readers are display-only (R6 c). So the fast path writes `sideLog` from 1b′, under R6:
- a clean re-grade, in the sibling's units, never after "Slower";
- no `cleanBpm` or `passLog`, no anchors or planner clocks, no XP;
- never in the level test, checkpoints, probes, challenges or the closing review, and never to an item without an `ItemState`;
- on the mic only for F7 cases, never for F8–F8‴ cases;
- at most 3 per sibling per local day;
- **void class only**;
- **never when the previous item explains the notes by register (round 14 S1).**
  - **The test:** the previous item P is a single-hand drill whose hands differ from the sibling's, and the sibling's (beat, pitch) multiset equals `subDrill(P, per)`'s shifted by ±12 or ±24. That is the same register comparison as F8: multisets, hand labels ignored, in the re-grade's units.
  - **The case:** the left hand repeating P an octave up is indistinguishable from the right hand playing the sibling.
  - **What it changes:** the line and the minimal void stay, because the V\* conditions (previous key, a complete fewer-octave run, a kind sibling) hold on the notes alone. Only the credit is dropped.
  - **Hand cases:** where the line would name a hand (`hands-*`), the case takes no fast path at all. See **F8⁗** in the definition.

**The credit target (round 13 minor 4).**
- **Single-hand siblings get ids that are not in the catalogue.** `candidates()` builds hand siblings as `{ ...I, hands }` (`notes.ts:493`), and `itemIdOf` keeps `motion` (`generate.ts:397`). So, for example, `scales:scale:9:R:contrary:o1` or `…:L:tenth:o1` match no catalogue item. Such a target has no `ItemState`, so it gets **no credit**, explicitly: the take gets the line and the void only. Ids are never canonicalised to guess a target. **The same applies to k-sharm kind siblings of a scale (round 15 minor 6):** they always carry `octaves` (`notes.ts:501`), so their ids (`…:R:o2:op0`) never match the catalogue's octave-less `hl-*` ids, and they are **never credited**. That is intended and consistent, not a bug to fix.
- **Identical content, two catalogue items (round 14 minor 4).**
  - **Detection:** generate the credit target's other hand settings (R, L, RL) and compare them with the same register comparison as F8: (beat, pitch) **multisets**, hand labels ignored, in `subDrill(·, per)` units.
  - If any other setting has an equal multiset **and has an `ItemState`**, the target is **ambiguous**: no credit, line and void only.
  - **Line forms:** `genHarmPiano` adds an LH only to chord events (`harmLadder.ts:474-482`), so every line form (`hl-3b`, `hl-3t`, `hl-ta`, `hl-7a`) has **RL ≡ R**.
  - **In practice:** catalogue `hl-*` templates are `hands: 'R'` (`harmLadder.ts:739`), so the RL twin rarely has a state and the rule seldom suppresses credit. Content de-duplication (`notes.ts:456`) keeps whichever candidate was pushed first, which is why the target is checked separately.

**Needed in 1b′:**
- `ItemState.sideLog`, plus the `mergeItem` union capped at 60 (`drillMerge.ts:74` copies unknown fields from the base copy only);
- `lastSoundAt` / `lookedAt` max-merges;
- the new `fgDay` fields `looked`, `voids` and `sideCredits` (`fgDay.ts:5-22` has none of them);
- `pedal` / `softPedal` / RMS-frames plumbing into `done()` (or the F2 skip);
- `matchNotes` exposing each candidate's `D(c)` (for F3); F4 and F5 come from the re-grade's `perNote` and the played onsets;
- the new counter field `count.current.voids`, and the new trace field `wv.fast`;
- the credit write path `credit.ts` → `onItem` → `store.setDrillItem` (sibling item only), with the previous-item register test and the identical-content check;
- **a mic probe in the build phase (round 14 minor 9).** The round 12–14 probes covered MIDI only. Before the mic fast path goes live, the build runs the same probe on YIN-stream takes for the F7 cases. F8′ already removes `hands-other`, so a single-hand mic take never needs to know the hand.

**What blocks building it now.** Nothing in HOLISTIC-2. It needs:
- Phase 1a (merged);
- Phase 1b's display pieces, built with it;
- the `coachAfter` void branch and `store.recordVoid(itemId, soundAt)` from §5.3;
- `store.markSound`;
- the items above;
- the `poolable` change.

## 6. Feedback

### 6.1 Form

- One line in two parts; en ≤ 12 words; no emoji; Latin runs isolated in Hebrew.
- **Spoken:** the Hebrew line is shown and the en parts are spoken from fixed parts in `coachPhraseList` (there are no Hebrew clips). Values that are not recorded are shown only, with a generic spoken part. The es / fr / it / pt catalogues fall back to en.
- **"Show me" / "הראו לי" and "Listen first":**
  - **Not offered** where hearing or seeing the model would spoil a measured channel: when `noHear` holds (`Drills.tsx:2042`: faded notation, or a `page-sight` take), in the level test (`hear={false}`, `DrillTake.tsx:784`) and on cold-read items. There the line is the only feedback, and R7's Listen first becomes "the line + the reopened brief".
  - **Elsewhere**, Show me replays the intended version with the playhead and the differing notes highlighted (A/B on MIDI, the intended version only on the mic).
- **The "looked" mark (N2).** Today a failed take moves the channel to `-known` because it writes `takes`; a void writes none, so it needs its own mark.
  - **Set by:** every void, and every Show me or Listen first.
  - **Kept in:**
    - `ItemState.lookedAt` (written by `recordVoid`, and by Show me / Listen through `store.markLooked(id, at)`, when a state exists; merged by max in `mergeItem`). `store.markSound` never writes it, and a graded + line take without Show me never sets it;
    - a per-run `lookedIds` set in `Drills.tsx`;
    - `fgDay.looked[itemId]`, for a first take with no state.
  - **Read by:**
    - `defaultChannel(drill, st, looked?)` (`channel.ts:22`): `first = (!st || !st.takes) && !looked && !st?.lookedAt`;
    - `takeChannel` (`channelPlan.ts:134`), which passes `looked` through;
    - `channelOf` (`Drills.tsx:1755`), which passes `looked = lookedIds.has(id) || fgDay.looked[id] || !!st0.lookedAt` on both of its branches. The `pres` branch passes `st: st0.takes ? st0 : undefined`, which would drop a persisted `lookedAt` on a zero-take state, so `lookedAt` is folded into `looked` there.
  - **Effect:** the next take is never recorded as `page-sight` or `ear-fresh`. D4 already keeps voids off fresh takes; the mark also covers Show me after a graded take and every non-fresh path.
- **Hands-free:** the line is spoken, then `reopen(kind)` (V12). A MIDI note counts as Ready; on the mic a tap is needed. `LickRun`, `EncoreRun` and `Pieces` have no `useBriefGate`: they show the line only, and the next take after a void waits for a tap or a MIDI note.

### 6.2 Catalogue

**Piano technique**

| Case | en | he |
|---|---|---|
| motion (contrary for parallel) | You played contrary motion. This one is parallel. | ניגנתם בתנועה נגדית. כאן — במקביל. |
| motion (parallel for contrary) | You played in parallel. This one is contrary motion. | ניגנתם במקביל. כאן — בתנועה נגדית. |
| hands-missing | The left hand is missing. This one is both hands. | חסרה יד שמאל. כאן — שתי ידיים. |
| hands-extra | You played both hands. This one is right hand alone. | ניגנתם בשתי ידיים. כאן — יד ימין לבד. |
| hands-other | You played the left hand. This one is the right. | ניגנתם ביד שמאל. כאן — יד ימין. |
| octaves | You played one octave. This one is two. | ניגנתם אוקטבה אחת. כאן — שתיים. |
| apart | You played in octaves. This one is a 3rd apart. | ניגנתם באוקטבות. כאן — בהפרש טרצה. |
| apart (tie) | Your hands weren't in octaves. This one is in octaves. | הידיים לא היו באוקטבה. כאן — באוקטבות. |
| key | You played G major. This one is A major. | ניגנתם ב־⁨G⁩ מז׳ור. כאן — ⁨A⁩ מז׳ור. |
| relative | You played F♯ minor. This one is A major. | ניגנתם ב־⁨F♯⁩ מינור. כאן — ⁨A⁩ מז׳ור. |
| mode | You played A minor. This one is A major. | ניגנתם ב־⁨A⁩ מינור. כאן — ⁨A⁩ מז׳ור. |
| scale type | You played G. Harmonic minor has G♯. | ניגנתם ⁨G⁩. במינור הרמוני יש ⁨G♯⁩. |
| kind | You played the arpeggio. This one is the scale. | ניגנתם ארפג׳ו. כאן — הסולם. |
| previous item | You played the last exercise (contrary motion). | ניגנתם את התרגיל הקודם (תנועה נגדית). |
| direction | You went up only. This one comes back down. | עליתם בלבד. כאן — עולים ויורדים. |
| broken-block | You played the thirds broken. This one is together. | ניגנתם טרצות שבורות. כאן — יחד. |
| articulation | You played legato. This one is staccato. | ניגנתם לגאטו. כאן — סטקטו. |
| rhythm variant | You played it even. This one is dotted. | ניגנתם בערכים שווים. כאן — מנוקד. |

**Rhythm and time**

| Case | en | he |
|---|---|---|
| subdivision | You played triplets. This one is eighths. | ניגנתם טריולות. כאן — שמיניות. |
| subdivision (2×) | You played sixteenths. This one is eighths. | ניגנתם שש־עשריות. כאן — שמיניות. |
| swing (swung for straight) | You swung the eighths. This one is straight. | ניגנתם בסווינג. כאן — שמיניות ישרות. |
| swing (straight for swung) | You played straight. This one swings. | ניגנתם ישר. כאן — בסווינג. |
| beat offset | You started a beat late. The first note is on 1. | התחלתם פעמה מאוחר. הצליל הראשון על 1. |
| beat offset (½ beat) | You played on the off-beats. This one is on the beat. | ניגנתם בין הפעמות. כאן — על הפעמה. |

**Harmony, lines, reading, pieces**

| Case | en | he |
|---|---|---|
| inversion | You played root position. This one is first inversion. | ניגנתם במצב יסודי. כאן — היפוך ראשון. |
| voicing | You played close position. This one is drop 2. | ניגנתם בפריסה צפופה. כאן — דרופ 2. |
| voicing (shell) | You played the full chord. This one is a shell. | ניגנתם אקורד מלא. כאן — שלד. |
| cadence key | You played it in F. This one is in B♭. | ניגנתם ב־⁨F⁩. כאן — ב־⁨B♭⁩. |
| progression | You played IV–V–I. This one is ii–V–I. | ניגנתם ⁨IV–V–I⁩. כאן — ⁨ii–V–I⁩. |
| comping pattern | You played on the beat. This one anticipates. | ניגנתם על הפעמה. כאן — מקדימים. |
| lick key | You played it in the heard key. Play it in A♭. | ניגנתם בסולם ששמעתם. כאן — ב־⁨A♭⁩. |
| line scale | You played F♯ over D–7. This one uses F. | ניגנתם ⁨F♯⁩ מעל ⁨D–7⁩. כאן — ⁨F⁩. |
| read octave | You read it an octave low. Count the ledger lines. | קראתם אוקטבה נמוכה מדי. ספרו את קווי העזר. |
| read clef | You read it as treble clef. This one is bass clef. | קראתם במפתח סול. כאן — מפתח פה. |
| read accidental | You played F. The key has F♯. | ניגנתם ⁨F⁩. בסולם יש ⁨F♯⁩. |
| section | You played bars 9–12. This chunk is bars 5–8. | ניגנתם תיבות 9–12. כאן — תיבות 5–8. |

**Guitar, bass, voice**

| Case | en | he |
|---|---|---|
| string | Right notes, other string. This one is on B. | הצלילים נכונים, מיתר אחר. כאן — מיתר ⁨B⁩. |
| position | You played in position 2. This one is position 5. | ניגנתם במצב 2. כאן — מצב 5. |
| shape | You played the E shape. This one is the A shape. | ניגנתם בצורת ⁨E⁩. כאן — צורת ⁨A⁩. |
| bass role | You played roots only. This one walks. | ניגנתם רק שורשים. כאן — הליכה. |
| sung octave | You sang an octave low. Here the octave counts. | שרתם אוקטבה נמוכה מדי. כאן האוקטבה חשובה. |
| sung interval | You sang a major 3rd. This one is a minor 3rd. | שרתם טרצה גדולה. כאן — טרצה קטנה. |
| sung start | Right tune, other start. This one starts on D. | המנגינה נכונה, מצליל אחר. כאן מתחילים ב־⁨D⁩. |

**Ear and theory**

| Case | en | he |
|---|---|---|
| inversion pair | You hear 6ths as 3rds: they're inversions. | אתם שומעים סקסטות כטרצות: הן היפוכים. |
| quality swap | Major and minor swap: listen to the 3rd. | מז׳ור ומינור מתחלפים: הקשיבו לטרצה. |
| 7th swap | Maj7 and dom7 swap: listen to the 7th. | ⁨maj7⁩ ו־⁨7⁩ מתחלפים: הקשיבו לספטימה. |
| direction | Right interval, other direction. | המרווח נכון, הכיוון הפוך. |
| transposed sequence | Right shape, from another degree. The first is 3. | הצורה נכונה, מדרגה אחרת. הראשון הוא 3. |

**Drums**

| Case | en | he |
|---|---|---|
| drum voice | You played the ride. This one is on the hi-hat. | ניגנתם על הרייד. כאן — על ההיי־האט. |
| drum voice (foot) | You played the hi-hat by hand. This one is the pedal. | ניגנתם היי־האט ביד. כאן — בפדל. |
| groove | You played a rock beat. This one is a funk beat. | ניגנתם ביט רוק. כאן — ביט פאנק. |

Degree numbers follow the learner's setting (degree numbers, or fixed do / letters; never movable do).

## 7. Brief clarity (Phase 0)

### 7.1 Rule B1 (runtime): the axis diff

The spec's **axis diff** is the Phase 0 build's **`specSwitch`** (keyCoach) together with the `prev` argument of `taskBriefOf`. The guard test `axis-diff` tests those real functions.

**The axes, in order:** hands, motion, octaves, apart, kind, scale type / mode, `perBeat` (from the spec, never `ksPlay.per`), swing, variant, articulation, position / string set, voicing / inversion, clef.

**The axis diff feeds three places:** the stage or item entry line (`enterAnnounce`), the brief's "how" line, and the glyph.

**Rules:** a changed axis is named even at its default value ("parallel", "straight", "up and down", "root position"). Hands-together scales and arpeggios always name the motion.

### 7.2 Changes

| Fix | Change |
|---|---|
| B2 | `coachPhrases.ts`: add `parallel`, `straight`, `upDown`, `rootPos` and the §6.2 parts. |
| B3 | Replace `itemSwitch` with `specSwitch`, between specs and at stage entry. |
| B4 | `enterAnnounce` / `nextStage` append the switch phrases to the static `say`, so A-5 → A-6 says "The speed. Parallel motion." The A-6 / A-7 / A-8 briefs name "parallel"; A-3 becomes "Both hands, one octave, the hands an octave apart." |
| B5 | HT scale and arpeggio titles always name the motion. Check the 320 px two-line title clamp (`auditScales`). |
| B6 | `taskKindOf`: add motion, octaves, scale type, spec `perBeat`, swing and variant. |
| B7 | The "how" line per instrument: piano hands · motion · octaves (· apart); guitar position or string set; drums the feel. |
| B8 | **Per V12, today's auto behaviour is kept:** in a flowing run, an open brief auto-starts after `briefAutoMs` and a compact return auto-counts-in. Return visits get the compact line plus the spoken phrase. **Phase 0 does not touch auto-start.** It adds the axis phrases (`specSwitch`), the new `taskKindOf` axes, the brief texts, and the compact return line without the glyph. **Phase 1b adds** `BriefProp.noAuto` (only for the brief reopened after a void) and `VariantGlyph`. |

**Note for the Phase 0 build (landed in 0.147.0):** its comments cite "SPEC-DIAGNOSTIC-FEEDBACK §8 / §8.1" (v2 numbering) at `coachPhrases.ts:17`, `src/engine/drills/taskBrief.ts:147` and `Drills.tsx:1829`. They should be **§7 / §7.1**. Any Phase 0 text that claims "a full brief never auto-starts" must be dropped: the owner's 2026-11-26 auto-start of open briefs in a flowing run stands.

**The same rule in other courses:** guitar, bass, drums, voice, reading, harmony and ear, as listed for B7 and B1.

### 7.3 The variant glyph (Phase 1b)

`VariantGlyph`, Paper style:
- RH and LH strips: parallel, contrary, apart, one hand;
- humps for octaves; an arrow for up only;
- a beamed 2 / 3 / 4 group or a swing pair; voicing and string-set chips.

The changed axis is drawn in the accent colour. It sits on the BriefCard and at 16 px on the BriefLine. At 320 × 720 the card grows by ≤ 28 px.

## 8. Telemetry

`TakeTrace` v5, `drumTrace` v5 and `DiagTrace`:

```ts
wv?:  { c: CaseId; cls: DiagClass; to: string; dI: number; dC: number; e: number; conf: number;
        credited?: { verdict: Verdict; bpm: number }; shown: boolean; src: 'midi' | 'mic'; label?: 'right' | 'wrong' };
wvN?: { c: CaseId; to: string; dI: number; dC: number; e: number; gate: string; label?: 'right' | 'wrong' };
```

- Void traces stay out of the tendency pool and the fingering evidence. Mic keys traces keep `nc`.
- (Phase 1a build note) `DiagTrace` records stay on the device; they reach the calibration counts (§9) only through the trace export, not the calibration upload.
- Repeated wrong variants add `play:<family>` entries to the confusion map (`perform:` is taken, `content/units.ts:3`). They feed Insights and an A/B pair drill.

## 9. Calibration and going live

1. **Generators:** random plus systematic sibling-like slips:
   - an LH lag or dropout;
   - a constant wrong accidental;
   - one hand an octave off;
   - a stop at the top;
   - a late hand;
   - a slide from 16ths to triplets;
   - a missed turn.
2. **The scripted set:** ≥ 20 takes per P1 variant (MIDI, plus the mic where enabled) and deliberate struggle takes.
3. **Labels:** a one-tap label on each shadow fire and near-miss on the calibration accounts (the `fgAsk` pattern), stored in `wv.label` / `wvN.label`. (Phase 1a build note: labels on `DiagTrace` records reach the counts only via the trace export.)
4. **Counting:**
   - n = labelled failed takes on which the case was a candidate. Non-fires count in n without a label.
   - 0 false voids gives a 95 % upper bound of 3/n, so ≤ 0.5 % needs n ≥ 600. One false void needs n ≈ 950.
   - **Precision** = the share of "Yes" among labelled fires.
   - 18 / 20 on the scripted set is an entry criterion (95 % lower bound ≈ 0.68).

| Stage | Entry | Shows |
|---|---|---|
| Shadow | ≥ 2 sessions | nothing (labels only) |
| Line | scripted 18 / 20; ≥ 150 labelled candidate takes with 0 false fires; precision ≥ 90 % over ≥ 20 labelled fires | the line; every case graded normally |
| Void + credit | false-void bound ≤ 0.5 % (n ≥ 600, MIDI); precision ≥ 90 %; H2 step 1 in the app; HOLISTIC-2 with §5.4 items 1–7 | void (R1), credit (R6) |

**The exact-match fast path (§5.5) is outside these stages.** A take that re-grades clean against exactly one sibling is live at once, with no shadow, labels or entry criteria. The stages apply to the matcher path only.

## 10. Guard tests

| Test | Checks |
|---|---|
| `diag-sloppy` | Random + systematic slips, every technique kind × 3 keys × hands: diagnosis ≤ 0.5 %, void ≤ 0.1 %. |
| `diag-hit` | Every delta with `e ≥ 0.25`: right case ≥ 85 %, wrong 0 %. Every Phase 1 case reachable on an HT 2-octave scale **and an HT arpeggio** (motion included, S7). |
| `diag-owner-case` | Computes e, D and the margins of the three §3.4 rows from the generators, and asserts the gates and the case. It does not assert the spec's figures. |
| `diag-dedup` | Equal content hashes take one slot (including one-hand specs carrying `motion`); the one-axis delta keeps the case; `previous-item` only for ≥ 2 axes. |
| `diag-no-easy-void` | Never void: **a correctly subdivided quarter-note key-session take with `ks.per ≠ notesPerBeat(drill)` that failed for evenness, run through `done()`, is never `subdivision-*` (the beat is `clickBpm`)**; an LH dropout after ≥ 2 notes; an up-only stop; a stop partway through; a slower subdivision; a hand hi-hat for the pedal; a straight groove for a swung one; an open or lower guitar position; a lick in a non-source key; **a transposition that is neither the previous key nor the rotation key** (C major for F♯ major); a relative key that is not the previous item; **a previous-key playback in `k-ear` (coach, `ear-known`)**. **Ear-take rows (round 6 S1):** 2× subdivision in `d-ear` 1 and `b-ear` 21; ride ↔ hat in `d-ear` 4; another progression in `b-ear` 12; a previous-rotation-key lick on an `ear-known` `LickRun` take; a previous-key take under a coach `byEar` presentation in a non-ear family. Every case except `hands-*` / `octaves-*` on an ear take, and `d-ear` treated as an ear family. Graded normally: reading misreads, sung intervals, natural-for-harmonic minor, swing ↔ straight. |
| `diag-void-sinks` | Every §5.3 row. **The void handler writes no history row, no XP and no take counts**: `p.history`, `p.xp`, `takeCounts`, `drillSessionXp` and the per-take ledger items are byte-identical before and after the void handler runs, in drills, repertoire, Pieces, Licks and Encore. A voids-only session writes no technique row (and no repertoire, piece or lick result). Time-based accounting (practice clock, `flushLive`, Pieces minutes) is not touched by the void handler, and is not asserted unchanged. `recordVoid` writes only the intended item's `lastSoundAt` / `lookedAt` on an existing state (never `activeMs`, `takes`, `last` or a new state), plus the `fgDay` marks. `keyMatrix` seconds per take are unchanged by voids. The coach's `cXp` is unchanged by a void (`coachNext(m, 0)`). `EncoreRun` skips `phraseTake` / `onBook`. |
| `diag-coach-void` | `coachAfter` on a void returns `c0` unchanged except `ks.visitTakes`, in the key session (every counter listed in §5.3, no `ceiling`) **and** in the generic coach (`takes`, `clean`, `sinceReview`, `thin` unchanged; `end === timeUp`). The retake after a void is traced as kind `'normal'`. A void on a step's or a key session's first take leaves `demo` true, so the retake replays the demo (generic coach and `ksTake`). |
| `diag-sounding` | In 1b a matcher-path gate pass marks only the intended cell; `toCell` is in the trace only. A fast-path take (§5.5) sounds `toCell` from 1b′ (`markSounded` and `store.markSound`). From 1c, a case at the void stage sounds `toCell` through `store.markSound` (`lastSoundAt` max on existing states, `fgDay.sounded`, never `lookedAt`); a case at the line stage does not. No `takes: 0` state is created. `cellLastTake` reads `lastSoundAt` even on a zero-take state; `mergeItem` keeps the max; `local.current` keeps it. |
| `diag-void-skip` | For each of the 5 kinds: `void`; a guard miss only over 10 % (sticky); never in V1 or a pair reset; no same-day count; **no readiness entry**; one per cell; `toCell`'s pending check is a void skip for void, graded + line, uncredited, level-test and mic diagnoses. |
| `diag-void-14d` | The skips of the first diagnosed take per area in 14 days (the intended cell **and** `toCell`) all read as unplayed; the skips of a later diagnosed take read as warm-first misses. |
| `diag-cap-day` | The 4th and 5th diagnosed takes per item per day are graded normally, across a session restart. |
| `diag-level-retry` | Void re-offer outside the budget; a second void sets `last: 'not'` and `takes + 1`; no model; a first void writes the sounding marks (`markSound`, intended item) and the looked mark, and no XP; a second void runs `applyTake` + `onTake` with normal XP; the reading and ear sections and the channel checks never void; a void re-offer opens the brief with `noAuto` (no count-in until Ready); the void leaves `retried` unchanged; a saved test without `voided` resumes. |
| `diag-show-channel` | No Show me or Listen when `noHear`, in the level test, or on cold reads. **After a void with no Show me**, the retake's channel is `-known` (the looked mark, persisted or per-run or `fgDay`). After Show me, likewise. A reading family's or a fresh-channel take never voids (D4). `defaultChannel` / `takeChannel` / `channelOf` honour `looked` on both `channelOf` branches. |
| `diag-credit-side` | Credit writes a `sideLog` entry only on a clean re-grade, never after "Slower" (plus the R3 sounding). `cleanBpm`, `passLog`, `firstTargetAt` / `firstTargetDay` / `established` and every planner clock are byte-identical. `sideLog` is read by one measurement reader (the normal-take warm-half evaluator) and the two listed display readers only (allow-list grep). `mergeItem` unions it, capped at 60. |
| `diag-credit-close` | A credit write never changes `itemStatus`; `passedAt` is stamped only in the normal-take path. |
| `diag-credit-units` | ♩116 quarters credited to an eighths item → 58; a sibling with another notes-per-beat converts through `notesPerBeat(sibling)`. **Through `done()` (round 10 S1):** a key-session take with `ks.per ≠ notesPerBeat(drill)` (e.g. quarters on an eighths item, where `done()` sees `m.bpm = 58`) re-grades at `clickBpm = 116` and credits ♩58 in the sibling's units, never 29. With 16ths on an eighths item, it never credits double. |
| `diag-credit-due`, `diag-credit-never`, `diag-credit-xp` | as in v3, with the sibling's pending check → one void skip per cell; no XP to either item. `diag-credit-never` adds voids in the free stage, the quarters stage, a `rubatoOnly` item and an untimed take (no credit). The credited tempo is re-graded at `clickBpm` and converted to the sibling's units, never taken from `done()`'s overwritten `m.bpm`; "Slower" is judged against the intended `goalBpm`. |
| `diag-reopen` | `reopen(kind)` opens a seen kind; `noAuto` is cleared on `onReady`; the next brief of the same kind auto-starts as today in a flowing run. |
| `diag-coach-timeup` | A generic-coach void at `timeUp` returns the `summary(…)` line with `end: true`. |
| `diag-fast-path` | **(a)** A clean 2-octave contrary on an A-major HT parallel item (the contrary sibling has an `ItemState`), through `done()`, fires: the line; no `applyTake`, `onTake`, XP or take count; the coach state held except `visitTakes`; `wv.fast`, not pooled; one `sideLog` entry on the sibling (clean, sibling units, `clickBpm`); `toCell` sounded. **(b)** A sloppy contrary gets no fast path (matcher path; graded). **(c)** Clean against two siblings: no fast path. This needs an **injected candidate set**: a stubbed `candidates` returning two clean drills, e.g. a one-hand take on `hl-tb` RL with the R sibling (D 0) and the L sibling (D 0.46, absorption). Real generators never give two clean siblings within the pinned F3 (round 15 minor 5). **(d)** D4: reading family, measured channel, level-test reading / ear section, ear / memory take give graded + line, no void, no credit. **(e)** Mic: a clean case passing `detectable(...).ok && !shadowOnly` qualifies at heard share ≥ 60 %; a clean HT contrary or `previous-item` on the mic does not. **(f)** G class: `hl-ta` played for `hl-tb`, and a scale in a key that is neither the previous nor the rotation key, are graded + line with `toCell` sounded; a natural-minor take on a harmonic item gets no fast path (pitch-class, F6a). **(g)** The 4th fast-path void of an item on a local day is graded + line (R7); the 4th credit to one sibling in a day writes no `sideLog`. **(h)** Level-test strand: graded + line, no credit, `toCell` sounded. **(i)** Free / quarters stage, `rubatoOnly`, untimed: no fast path. **(j)** `ks.per ≠ notesPerBeat`: the re-grade uses `clickBpm`. **(k)** F3 is pinned at 0.15. Its companion uses the same injected pair: with F3 lifted to ≥ 0.47 the take becomes F2-multi, which shows what the pin protects. **(l) Register (S1):** an R scale played an octave or two low gives no fast path, void or credit to the L item; `hl-3t` RL with both hands an octave low gives no "hand missing" fast-path line. **(m) Exactness (S2):** `hl-tb` / `hl-7b` RL o2 with the LH late (90 / 160 ms) or with LH notes dropped gives no fast path. A perfect R-only take on `hl-tb` RL is unique only via F4 (R matches exactly; L does not), and it is **graded + line** (`oneVoiceOnly` fails on block chords): no void, no credit. A perfect R-only contrary take is void. **(n)** Trailing notes after the sibling's window plus ½ beat: no fast path. **(o)** After "Slower": void yes, credit no. **(p)** A sibling without an `ItemState`: void, no credit. **(q)** A key-session challenge or probe take: held by the void branch, no `ceil` written, **no `sideLog` entry**. **(r)** With H2 step 1: a pending due check on the intended cell or `toCell` becomes a `void` skip (§5.4); without §5.4 items 1–7, it is graded + line, no credit and no `toCell` sounding. **(s)** A sibling with a pedal goal before the `opts` plumbing: skipped (F2). **(l′) (S1)** Intended R 2 octaves, previous item L 1 octave, a perfect L-1-octave take: no fast path, no void, no credit; likewise intended R → previous L in another key or kind. **(t) (S2)** A tenths item played with the R hand −12 (or L +12) gives no fast path (it equals thirds); F♯ sixths via R −24, the same. **(u) (S3)** After a fast-path G take in a non-previous key, the same key on the next item is still G (`playedFull` = the intended item); `playedSpec` equals the sibling's `SiblingSpec` fields. **(v)** A contrary item played R-only cleanly: the line and void, but **no credit** (the target `…:R:contrary:o1` has no catalogue item); `hl-3t` RL / R identical content **with an `ItemState` planted on the twin**: line and void, no credit (ambiguous). **The converse:** twin without a state → credit (round 15 minor 4). **(w)** `m.octaveShift` defined: no fast path. **(x)** A score-informed mic take (`hl-tb` on the mic): no fast path. Row (e) adds a clean single-hand `octaves-fewer` mic take at heard share ≥ 60 %, which **does** qualify. **(y)** A kind sibling that also drops a hand (an RL scale played as R-only broken thirds): no fast path **as a void** (void class, two axes). In a D4 setting it is graded + line. **(z)** A level-test fast-path take sets no looked mark. **(aa)** A G-class fast path writes no `sideLog`. **(bb) (round 14 S1):**
  - intended `scale:9:R:o1`, previous `scale:2:L:o1`, a perfect D-major take an octave up (R register): line and void, **no `sideLog`**;
  - likewise intended `scale:9:R:o2`, previous `scale:9:L:o1`, a perfect one-octave take an octave up (`octaves-fewer`): line and void, no credit;
  - intended `scales:scale:9:RL:third:o1`, previous `…:R:third:o1`, the take at P −12: no fast path (`hands-*` under the previous-item register test).

  **(cc)** A clean relative-key take is graded + line (two axes, G). A two-axis previous item or an R-only kind sibling of an RL scale takes no fast path as a void; if D4 or G9 makes it G, it is graded + line. **(dd)** F6b: a sibling with `e < 0.05` (a rhythm variant of the intended item) takes no fast path. **(ee)** A clean R-only broken-thirds take on an RL scale credits nothing (the k-sharm id carries `octaves`). |
| `diag-low-conf`, `diag-neutral`, `diag-never-pass`, `diag-perf` (24 candidates < 15 ms), `diag-lines`, `diag-mic-limits` | as named |
| `axis-diff` (on `specSwitch` and `taskBriefOf` `prev`), `brief-explicit`, `brief-fit`, `ear-concepts` | as in §7 |
| harness (measurement agent) | §5.4 item 7, including the void-picker learner |

## 11. Build order and sizes

Run `npx tsc -b` before every commit. Each phase gets spec-only review rounds until clean.

| Phase | Content | Size |
|---|---|---|
| 0 (0.147.0) | B2–B8, `specSwitch`, Phase 0 tests, the phrases (built: section citations to be fixed to §7) | S–M |
| 1a | `diagnose/` core, pre-cap rules, content de-duplication, gates, YIN mic path, trace v5, labels; **shadow** | L: ~1100 + 600 |
| 1b′ (fast path, §5.5) | The exact-match fast path: F1–F10 (clean and exact re-grade over the pinned `D ≤ 0.15` set, uniqueness, the end-of-take rule, real siblings only, the `e < 0.05` skip, mic `ok && !shadowOnly`, **no register-only cases**, D4, timed-only) at `Drills.tsx` `done()` and the level-test strand (graded + line there). The line live at once. The minimal void (sink table) for void-class cases outside the level test. `toCell` sounding in both classes. The `coachAfter` void branch, `store.recordVoid` and `store.markSound`. The `fgDay` fields `looked` / `voids` / `sideCredits` (R7, the per-sibling credit cap). `sideLog` with the `mergeItem` union and max. The `poolable` fast rule. The `opts` plumbing (or the skip). **Depends on:** Phase 1a (merged) and Phase 1b's display pieces (built together). **Not on** HOLISTIC-2, except that H2 step 1 must ship with §5.4 items 1–7 for both the intended cell and `toCell`, else the fallback applies. | M: ~550 + 450 |
| 1b | **Line stage** (graded only); `VariantGlyph`; Show me with the channel rule and `markLooked`; `reopen(kind)` / `noAuto`; the intended-cell sounding only (`toCell` in the trace) | M: ~500 + 300 |
| — | **Dependency (V13):** H2 step 1 in the app; HOLISTIC-2 with §5.4 items 1–7 | separate |
| 1c | `voidTake` sinks for every path, `onVoid` / `recordVoid` (local marks only, no row, no XP), `store.markSound` for `toCell`, the `coachAfter` void, R6 `sideLog`, R7–R9, the 14-day rule; go live per case | M–L: ~750 + 600 |
| 2 | Rhythm and time matcher | M: ~400 + 250 |
| 3 | Ear / theory, `play:` entries, voice and `DiagTrace` | M: ~450 + 250 |
| 4 | Harmony, licks and lines, reading, pieces | L: ~800 + 400 |
| 5 | Guitar, bass, drums, games | M: ~600 + 300 |
| 6 (optional) | Chroma for HT technique on the piano mic | M, measured separately |

## 12. Owner questions

**Decided (owner, 2026-11-29):**
1. **Swing ↔ straight is graded + line**, and the drum groove row follows (void only within the same feel).
2. **Lines go live before voids**, at the §9 Line stage (≥ 150 labelled candidate takes, 0 false fires, precision ≥ 90 %).
3. **Chroma capture for the piano mic comes later**, only if the data show mic HT practice is common. The mic HT cases stay in shadow until then.
4. **Hebrew "shell" = "שלד"**, the app's existing term (`oddJazz.ts` 'od-shell').

No owner questions remain open.

## Appendix A. Independent fix: existing XP-only row leaks (momentum-bonus, challenge-learned)

**Status: built.** Shipped in 0.147.2. Migration `20261219000000_toneturn_xp_only_rows` was applied live on 2026-11-29. The text below is kept as the record of what was specified.

**This appendix is buildable separately and is not a dependency of any phase above.** Voids write no rows (V15). The leaks below exist today, because of the Momentum bonus row (`BONUS_RESULT_ID = 'momentum-bonus'`, `progress.ts:41`, `:1064-1075`) and the sharer bonus row (`SHARER_RESULT_ID = 'challenge-learned'`, `encore/sharerBonus.ts:11`). The practice-day treatment of these rows is unchanged: the server streak counts them as today, and the local day rules skip them as today (`progress.ts:1512`, `:1529`).

**A.1 Server migration** (dry-run first, under the owner's blanket DB OK). Here `XPO = ('momentum-bonus', 'challenge-learned')`.

- `toneturn_week_measure` (latest: `20261130120000_toneturn_social_round.sql:38-46`): `and r.lesson_id not in XPO`, so XP-only rows add no minutes (`floor(sum(total)/3)`) or clean (`sum(first_try)`) to the friend quest or the class board (`toneturn_class_board`, latest `20261216000000_toneturn_teacher_1a.sql:406,413-414`, which calls it).
- `toneturn_digest(p_token)` (latest: `20261125000000_toneturn_teacher_loop.sql:178-211`): `'sessions'` (l.190) gains `and x.lesson_id not in XPO`. `'xp'`, `'days'` and `'streak'` keep every row.
- `toneturn_my_classes()` (latest: `20261216000000_toneturn_teacher_1a.sql:322-…`): `'lessons_done'` (l.346-347) adds XPO to its `not in` list.
- `toneturn_friends()` (latest: `20261127000000_toneturn_course_levels.sql:69-118`): the lesson count (l.97-98) adds XPO to its `not in` list. It is `returns table (…)`, which `create or replace` accepts only with an identical signature and column list. So the migration copies the whole block: `drop function if exists public.toneturn_friends();` (l.69), then `create function` with the exact `returns table (user_id uuid, … course_levels jsonb)` header and body (l.70-116), then the `revoke execute … from public, anon;` / `grant execute … to authenticated;` lines (l.117-118). The dry-run diff must show the header and privileges unchanged.
- **Unchanged, on purpose:** `toneturn_streak` and `toneturn_practised_on` (latest `20261116000000_toneturn_streak2.sql:41,62`), the class board's `days` (l.415-416) and the digest's `days`. They keep counting XP-only rows, as today.

The migration has no table change. It is dry-run on a branch (the function bodies diffed against the latest definitions), then applied. The dry-run diff must show **all four functions' ACLs unchanged** (`create or replace` keeps them; `toneturn_friends` restates its own):
- `toneturn_week_measure`: `postgres` and `service_role` only (`20261130120000_toneturn_social_round.sql:47`);
- `toneturn_friends` and `toneturn_my_classes`: `authenticated`;
- `toneturn_digest`: PUBLIC and `anon` (intended, token access), unless the optional hardening A.4 below is applied in the same migration. Then its expected ACL is `{anon, authenticated}` (plus the owner and `service_role`), and the dry-run asserts that set instead.

**A.2 Local registries and readers.**
- **One registry.** Three copies of the XP-only set exist today: `xpOnly` (`progress.ts:43`, both ids), `XP_ONLY_RESULTS` (`stats.ts:371`, only `'momentum-bonus'`) and `XP_ONLY` (`resultMinutes.ts:13`, both ids, added by the Progress-data merge). They become **one exported set**, `XP_ONLY_IDS = new Set(['momentum-bonus', 'challenge-learned'])`, used by all three.
- **`bookResult`: already built.** `progress.ts:1350` skips it for XP-only ids since the Progress-data merge. Nothing is left to do here.
- **Voided time and the ledger.** A void never calls `bookDrillTake`, so its playing time stays pending. It lands in the next normal take's lap and in the `run` accumulator (`practice.ts:236-238`, `takeRun`). Under V15 option (a) that is intended: voided time is real practice. `diag-void-sinks` does not "fix" it.
- **One helper, `lastRealResult(history)`**, returns the last row whose id is not XP-only. It is used by:
  - the last-result readers: `noteRepSession` (`App.tsx:2350`), `notePathResult` (`:2857`, `:2876`) and `noteWorkoutResult` (`:3677`);
  - the `after` markers: `pendingStep.after = lastSession()` (`:1874`, read at `:1947`, `:2031`, `:2042`), `activeAssign.after` (`:1502`) and `repOpen.after` (`:2325-2342`, `:2369`).
- **Stats history.** `historyRows` (`engine/stats.ts:768-780`, `ui/Stats.tsx:890`) and the `bestSessions` / `trickyPairs` input (`Stats.tsx:813-818`) skip XP-only ids, so a bonus row never shows as a "0/1" session.
- **Course start.**
  - `sessionsSince` (`courseStart.ts:195-201`, `App.tsx:3792`) skips XP-only ids.
  - `courseFactsOf.lessonsDone` (`App.tsx:358`) skips the `p.lessons` entries of XP-only ids, so a bonus never marks a course started (`courseStart.ts:166`).
- **Effects keyed on `progress.history.length`:** the recalibration effect (`App.tsx:1683-1702`), `feedPost` (`:1712-1714`) and `migrateCourseStart` (`App.tsx:2801-2806`). They key on the count of non-XP-only rows instead.
- **Other readers:**
  - `journalDays` (`src/engine/journal.ts:64-67`, the Practice Diary at `PracticeDiary.tsx:539`) pushes every history row as a diary session. It skips XP-only ids;
  - `minutesToday` (`App.tsx:439-442`) skips XP-only ids;
  - so do `historyLessons` and `first-lesson`'s `history.length` (`achievements.ts:85`, `:90`);
  - the Today aside's week strip (`Asides.tsx:56`) builds practised days from every history row. A `challenge-learned` row can land on a day without practice, so it skips XP-only ids, matching `practiceDays` (`progress.ts:1529`);
  - the taste / real-lesson last-row reader after a lesson (`App.tsx:4282`) uses `lastRealResult`.
- **Reviewed, harmless:** `Compare.tsx:219`'s `history.length` fallback and the workout memo keyed on `history.length` (`App.tsx:2972`).

**A.4 Optional: `toneturn_digest` hardening (low priority; with A.1 or separately).** The function is not a vulnerability (round 10 review). It returns only the data of the student whose 144-bit token is presented, and the token travels in the URL fragment. The hardening:
1. `revoke all on function public.toneturn_digest(text) from public;` then `grant execute … to anon, authenticated;`. Nothing changes functionally; this matches every other function in the file. If it is applied inside A.1, A.1's ACL assertion for the digest becomes `{anon, authenticated}`.
2. Store `sha256(token)` in `toneturn_digest_links` and compare hashes, so a DB or backup read yields no working parent links. Existing links are re-hashed in the migration; there are 0 today.
3. A guard at the top of the function: `if p_token is null or length(p_token) < 20 then return null`.
4. Optionally, an expiry or last-used stamp on links. A student can already revoke a link.

**A.4 build details (round 11 minor 7):**
- **(a) The hash call** under `search_path = ''`: `encode(pg_catalog.sha256(convert_to(p_token, 'UTF8')), 'hex')` (64 chars). Alternatively `extensions.digest(p_token, 'sha256')`, hex-encoded. The existing `check (char_length(token) between 20 and 64)` (`20261125000000_toneturn_teacher_loop.sql:49`) admits 64-char hex, so keep hex.
- **(b) `toneturn_digest_link_create`** (`teacher_loop.sql:160-169`) inserts the hash and still returns the plaintext token. Nothing else reads the token back: `ParentLinkCard` shows the link only from the create call (`TeacherLoop.tsx:619-623`), so hashing breaks no UI. Consider renaming the column to `token_hash`.
- **(c) Ordering with A.1.** If A.4 lands in a separate migration, whichever comes second copies the other's `toneturn_digest` body. Otherwise it silently reverts the `sessions` XPO filter or the hash compare.
- **(d) The ACL after item 1** is `{postgres, anon, authenticated, service_role}`, which matches A.1's alternative assertion.
- **(e) Item 3's guard** agrees with the client's `{20,64}` regex (`App.tsx:452`). There are 0 links (confirmed live), so the re-hash is a no-op.

**A.3 Tests.**
- The migration dry-run: XPO rows change no session, lesson, minutes or clean count; the ACLs are unchanged.
- With a bonus row last:
  - a path step, an assignment and a workout block are credited from the real row;
  - a step opened and left without a result credits nothing;
  - Stats lists no bonus session;
  - course start is not triggered.

## Change log

**v12.4 (2026-11-29):** round 15 CLEAN; its 6 minor notes are folded in:
- the `hands-*` exclusion moved into the definition as F8⁗;
- one register comparison (multisets, hand labels ignored, `subDrill(·, per)` units) for F8, the register test and identical content;
- "previous-item never takes the fast path as a void", and G cases are graded + line (rows y, cc);
- row (v) plants the twin's state, and its converse credits;
- rows (c) and (k) use an injected candidate pair;
- an F6b sentence and row (dd); k-sharm kind siblings are never credited, row (ee).

**v12.3 (2026-11-29):** round 14 (NOT CLEAN, credit only) resolved.
- S1: no credit when a single-hand previous item with other hands, shifted ±12 / ±24, equals the sibling. The line and void stay; for `hands-*` cases there is no fast path. Row (bb).
- Minor notes:
  - R-only `hl-tb` / `hl-7b` on RL stays with `oneVoiceOnly`, so graded + line (the safe choice); row (m) amended;
  - F8″ is void-only, `relative` is graded + line (accepted), and the dead `previous-item` text is removed;
  - the F8′ wording is corrected;
  - an identical-content detection procedure, with line-form RL ≡ R;
  - the block-for-broken added-LH line is accepted as cosmetic;
  - `playedSpec` is definite, with its `SiblingSpec` mapping;
  - "Needed in 1b′" adds `count.current.voids`, `wv.fast` and the credit write path;
  - row (q) has no `sideLog`;
  - a mic probe before the mic path goes live;
  - row (cc).

**v12.2 (2026-11-29):** round 13 (NOT CLEAN) resolved.
- S1, F8′: no fast path for a single-hand sibling whose hands differ from the intended item's (except RL intended with the transposition tests failing).
- S2: F8 adds "the intended item with one hand shifted ±12 / ±24" (tenths ↔ thirds, F♯ sixths).
- S3: `playedFull` stays the presented item; only `playedSpec` may take the sibling.
- Minor notes:
  - R3 and `diag-sounding` agree with the 1b′ `toCell` sounding;
  - a level-test G take sets no looked mark;
  - credit is void class only;
  - non-catalogue one-hand ids and identical-content targets get no credit;
  - F4 is read from `perNote`, and F5's window is defined;
  - score-informed mic takes are excluded;
  - `octaveShift` skips the fast path;
  - one-axis only (F8″), so no fast path for a kind sibling that drops a hand, or for a two-axis previous item;
  - rows (l′), (t)–(aa);
  - one HEAD (061d9acc).

**v12.1 (2026-11-29):** round 12 (NOT CLEAN) resolved.
- S1, F8: register is not hand. No fast path for `hands-other` or any sibling that is an octave transposition of a part of the intended drill.
- S2: F3 is a pinned correctness gate, and F4 adds the exactness rule (no chord-set absorption, no extras).
- S3: `toCell` is sounded in both classes; the H2 condition and its fallback cover `toCell`.
- S4: G-class examples are now reachable cases (broken-for-block, a non-previous key); pitch-class siblings are out.
- Minor notes:
  - F7 is `ok && !shadowOnly`;
  - the F2 `opts` plumbing (or the skip);
  - the `e < 0.05` skip;
  - the end-of-take rule;
  - the level-test strand site;
  - the full sink table, with new `fgDay` fields;
  - test rows (k)–(s);
  - a per-sibling credit cap of 3 per day;
  - the challenge ceiling deferred, as intended;
  - V16 moved after V15.

**v12 (2026-11-29):** the owner's exact-match fast path (V16, §5.5, Phase 1b′).
- A failed take that re-grades clean (`analyzeTake` on `subDrill(sibling, per)` at `clickBpm`, with the take's own `cal` / `opts`) against exactly one de-duplicated sibling is live at once, with no shadow, labels or Line-stage criteria.
- D4, the timed-only rule and the mic-live cases apply. Two or more clean siblings fall back to the matcher.
- Void-class cases get a minimal void before H2 step 1. It is safe because no due-check machinery exists yet; it is bounded by R7; and it needs the `coachAfter` void branch. The sink table is given.
- G-class cases are graded + line. The level test is graded + line until 1c.
- The sibling's `sideLog` credit is written from 1b′ (no measurement reader until H2).
- H2 step 1 must ship with §5.4 items 1–7, or fast voids drop to graded + line on cells with a pending due check.
- New test `diag-fast-path`.

**v11.1 (2026-11-29):** round 11 CLEAN; its 7 minor notes are folded in:
- the credit tempo is `clickBpm` (R6 a, `diag-credit-due`), with the stale "never `playBpm`" wording removed;
- stage takes and `rubatoOnly` are plumbed with the notes, and undiagnosed until then;
- rhythm matchers run on timed takes only;
- a void calls `coachNext(m, 0)`, and `cXp` is unchanged;
- the key-session demo replays after a void, with a `diag-coach-void` row;
- `src/engine/drills/taskBrief.ts` paths and `App.tsx:2801-2806`;
- A.4 build details (hash call, link-create, ordering with A.1, ACL, guard).

**v11 (2026-11-29):**
- S1: `done()` defines `clickBpm = ksPlay ? ksPlay.bpm : m.bpm`, because the key-session call site overwrites `m.bpm` (`Drills.tsx:2332`). Every matcher's beat and R6's re-grade and conversion use it; "Slower" stays in the intended item's units. New rows through `done()` with `ks.per ≠ notesPerBeat`: a correct quarter-note take is never a 2× subdivision, and credit is not halved or doubled.
- Minor notes 1–7:
  - played notes are plumbed in the level test (`ProbeTake`) and in Pieces, and `frames` through `DrillTake`'s `onDone`; until then those matchers are unavailable at those sites; `octaveOff` → `octaveOffset`;
  - R9 takes a single path: a second void goes to the normal `done()` as `not`, and `recordTake(s, 'void')` is called only for a first void;
  - the `useBriefGate` row is updated to `briefStateOf`; `forceOpen` overrides both `prev === next` and `seen`;
  - §1 is marked as the pre-Phase 0 state, with the current locations, and the Phase 0 comments citing §8 are listed;
  - citations are re-anchored to f8ea1770;
  - Appendix A: `bookResult` is marked already built; voided time lands in the next take's lap and run (intended); `journalDays` is added; one exported `XP_ONLY_IDS` replaces three sets (incl. `resultMinutes.ts:13`);
  - optional `toneturn_digest` hardening (A.4) is added, with the matching ACL assertion.

**v10 (2026-11-29):**
- S1 (coordinator, option a): time-based accounting stays as it is. The practice clock / `markPracticeDay` / Momentum, the workout `flushLive` credit and the Pieces wall clock count voided time and may mark a practice day. V15, §5.3 and `diag-void-sinks` now claim only that the void handler writes no result row, no XP and no take counts. The "a voids-only day is not a practice day" claim and its test assertion are dropped.
- Minor notes 1–7:
  - `recordVoid(itemId, soundAt)` writes the intended item and `markSound` writes `toCell`; the unused `spec` param is dropped;
  - a level test's second void is graded as an ordinary failed take (`applyTake` + `onTake`, normal XP);
  - R6(i) also excludes `EncoreRun`'s free and quarters stages;
  - `Drills.tsx` citations are moved to HEAD e10abf47, and `src/engine/drills/coach.ts` is spelled out in full;
  - in the level test `markSound` also writes the intended item;
  - Appendix A adds `Asides.tsx:56` and `App.tsx:4280`, and lists `Compare.tsx:219` and `App.tsx:2972` as reviewed;
  - Appendix A's dry-run checks the ACLs of all four functions.

**v9 (2026-11-29):**
- Coordinator decision (round 8): **voids earn no XP** (V15). A void writes no result row, no XP, no `takeCounts`, no ledger minutes, no `stats.days`, and does not mark a practice day. It keeps only the local marks: sounding, looked, the void counter and cap, and the sibling's `sideLog`.
- Removed: `VOID_RESULT_ID` / `void-xp`, the XP-only registration for voids, the per-void row, and the server assertions in `diag-void-sinks`. The test now asserts that a void writes no history row and no XP.
- A voids-only session writes no technique row (as the code already does for a total of 0), and nothing else writes a session for it. A day with only voids is not a practice day: a rare edge, bounded by the R7 cap, and accepted.
- Moved to Appendix A (independent, buildable separately, not a dependency of any phase): the migration for the existing momentum and sharer leaks, plus the reader fixes for those rows (last-result readers, `after` markers, Stats history, course start, the `history.length` effects, `minutesToday`, the achievements, `bookResult`).
- Round 8's minor note 1 (a wall-clock take id) is dropped: no take id is needed. The `sideLog` entry carries its own `at`.

**v8 (2026-11-29):**
- Round 7 S1–S3 are resolved by redesign. The pending counter and flush are removed: `recordVoid` writes the void's own XP-only row through `applyResult`, in one `drillLock` write. The row has the void's timestamp and a deterministic id (`void-<itemId>-<take start>`). So rebuilds, dates, the fresh start, lock nesting and duplicates are correct by construction; one paragraph in §5.3 justifies the choice. The last-result readers (`notePathResult`, `noteRepSession`, `noteWorkoutResult`) skip XP-only ids, which also fixes Momentum's existing exposure.
- Minor notes 1–6:
  - `toneturn_friends` is re-created with drop + create, its exact `returns table` header, and its revoke / grant lines;
  - `minutesToday` and the achievement fallbacks skip XP-only ids; the `p.lessons` entry, `bumpStreak` and history slots are accepted (Momentum precedent);
  - `unaided` (memory) takes follow the ear rule;
  - `hands-*` / `octaves-*` stay voidable on ear and memory takes only when the brief names them, with the reason given;
  - citations fixed: `channel.ts:12`, `drumEar.ts:88` / `channel.ts:25`, `src/engine/channelPlan.ts`;
  - minor note 6 (the open-ended exit list) is moot: there is no flush and no exit list.

**v7 (2026-11-29):**
- S1: D4's ear rule now applies to any take recorded on an ear channel (including by-ear `LickRun` and coach `byEar` presentations), any ear family (the real `EAR_FAMILIES` plus `d-ear`, named explicitly) or a hidden-notation drill. On such a take every case is G except hands and octave count. New test rows.
- S2 (coordinator decision): a voids-only day is a practice day.
  - XP-only rows stay in the streak, `practised_on` and days counts. They are excluded only from session, lesson, minutes and clean counts and from first-try shares.
  - A new local `xpOnlyNotDay` keeps the void-xp day after a rebuild.
  - The migration covers `toneturn_week_measure`, `toneturn_digest.sessions`, `toneturn_my_classes.lessons_done` and the `toneturn_friends` lesson count, each from its latest definition. It also fixes the existing momentum and sharer leaks.
- S3: `Progress.pendingVoidXp` plus one `store.flushVoidXp`, called from `techResult`, the repertoire branch, Pieces, the Licks / Encore ends, every voidable exit and app start. Session-start resets never zero it. The row gets a unique `sessionId`.
- Minor notes 1–7:
  - the stale "first almost" test text is removed;
  - a level-test void writes the sounding and looked marks, and no XP;
  - `bookResult` is skipped for XP-only ids;
  - `playedBpm` / `notes` renamed;
  - A-5 → A-6 e ≈ 0.597, with k = 0 included;
  - the generic coach retake after a void replays the demo (intended);
  - Licks, Encore and Pieces show the line only, and their next take waits for a tap or a note.

**v6 (2026-11-29):**
- S1: void XP goes on a separate XP-only result, `VOID_RESULT_ID` (`'void-xp'`, total = ceil(xp/20)), on the Momentum precedent.
  - A voids-only session writes no technique row.
  - `xpOnly` / `XP_ONLY_RESULTS` are registered (`challenge-learned` is added to `XP_ONLY_RESULTS` too).
  - A dry-run migration keeps XP-only rows out of `toneturn_week_measure` and the class board's days.
  - The void count stays local.
- S2: D4 extended.
  - Pitch-content cases in ear families are G whatever the channel.
  - Every case is G in the level test's ear section and in the channel checks.
  - D4 reads the channel the call site records.
- S3: no credit from free or quarters stage takes, `rubatoOnly` items or untimed takes; the credited tempo is the played `m.bpm`, never `playBpm`.
- Minor notes 1–11:
  - `reopen` forces open past `seen`, and `noAuto` lives in the gate state, cleared on `onReady`;
  - the level-test re-offer reopens the brief with `noAuto`;
  - `lookedAt` is folded into `looked` on `channelOf`'s `pres` branch;
  - 1b marks only the intended cell, and `toCell` goes to the trace until the void stage;
  - `cellLastTake` reads `lastSoundAt` on zero-take states;
  - the allow-list includes `types.ts`, and the readers table is marked illustrative;
  - "Slower" is judged against the intended item's `goalBpm`;
  - "the void does not change `retried`";
  - a generic-coach void at time-up shows the summary;
  - `markSound` never writes `lookedAt` (Show me uses `markLooked`);
  - the per-device cap is accepted.

**v5 (2026-11-29):**
- N1: V12 / B8 keep today's auto behaviour (an open brief auto-starts after `briefAutoMs` in a flowing run, and a compact return auto-counts-in). Only the brief reopened after a void waits for Ready (`BriefProp.noAuto`). The false "Phase 0 is consistent" claim is removed, and Phase 0's actual scope is described.
- N2: the "looked" mark (`lookedAt` / per-run / `fgDay`), set by every void and Show me, read by `defaultChannel` / `takeChannel` / `channelOf`. D4: reading families, fresh-channel takes and the level test's reading section are always G. The `onHeard` citation is dropped.
- N3: `sideLog` entries only on a clean re-grade (never after "Slower"), capped at 60; no anchors or planner clocks; one measurement reader plus listed display readers; the test is updated.
- Minor notes 1–10:
  - the 14-day allowance counts per diagnosed take;
  - `store.markSound` in 1b, and `toCell` spending only at the void stage;
  - `recordVoid` without a state, with `skill` / `key` from the spec;
  - no `activeMs` from voids (keyMatrix seconds per take);
  - `techResult` excludes voids from `total`;
  - `BandReason` gets `'void'`;
  - `voided ?? []`;
  - the retake after a void is traced as kind `'normal'`;
  - `per` is defined for both paths;
  - the generic coach returns `end: timeUp`.

**v4 (2026-11-29):**
- S1: credit goes to a separate `ItemState.sideLog`. It never writes `cleanBpm` or `passLog`; one reader, inside the normal-take path; `passedAt` stamped only there; the readers of both fields listed and shown not to see credit.
- S2: `onVoid` → `store.recordVoid` (XP, `xpByDay`, days, `takeCounts`, `lastSoundAt`, `activeMs`, ledger `edge`/`c: 0`); band `work`; consistent with `techResult` `xpCounted`.
- S3: `coachAfter` void before the `ks` dispatch; state unchanged except `visitTakes`; full counter list; no `ceiling`; the generic coach covered.
- S4: void skips make no readiness entry; `toCell`'s pending check is a void skip for every gate pass; amendment items 2 and 5.
- S5: `key` voids only for the previous or rotation key; the void-picker learner; the 14-day rule with its justification and fallback.
- S6: no Show me or Listen under `noHear`, in the level test or on cold reads; elsewhere Show me marks the item heard/shown.
- S7: motion siblings for every HT family whose generator accepts contrary (`genScale` all types, `genArp`); an HT arpeggio row.
- Minor notes 1–12:
  - the A-2 → A-3 runner-up 0.46 and the key-rotation e (≈ 0.45) derived, with the test computing them;
  - the kind list per item type;
  - the `relative` case;
  - de-duplication by content hash;
  - credit units via `notesPerBeat(sibling)`;
  - `StrandState.last` adds `'void'` and the second void sets `'not'`;
  - `lastSoundAt`: max in `mergeItem`, written to `local.current`, no `takes: 0` states;
  - Phase 0 `specSwitch` named as the axis diff, and its §7 citations;
  - the V12 auto-start rules;
  - `EncoreRun` skips `phraseTake` / `onBook`;
  - R3 "pending" wording;
  - `hands-other`.
- V12 clarification entered.

**v3, v2, v1 (2026-11-29):** rounds 2 and 1, owner decisions, first draft.
---

## Amendments from the piano-depth sections (v12.5, 2026-12-14)

Applied from the amendment lists of SPEC-PIANO-DEPTH v1's six sections. Where a pair rule here differs from the one matrix, SPEC-VARIATION-LOAD §18 (data `docs/piano-depth/matrix.json`) wins: it is the spec of record for every pair.

- **Technique and Harmony (A §11.9).** Beside the redirects, each miss gets one line that names the measured value, the target and the next step. The lines are in A §2.4, §3.4, §4.4, §5.4 and §7.5: scales, arpeggios, fingers, hands, build and connect. At most 2 lines show, worst first. The pass rules do not change.
