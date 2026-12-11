# SPEC-SESSION-FRAME: one entry/exit frame for every take-based practice session (v2)
Doc status: canonical — draft 2 (owner polish round + decisions D1–D4, build chunks 1–4): one shared session frame with two modes (ENTRY before a session, EXIT = the debrief) plus its selection tiles (By key, By topic) for the piece coach, the drills key session / By topic, the workout's drill blocks, licks / Encore and timed voice; readiness-per-session chart, unit map with four states, session axis, what's-left block; mockup docs/mockups/session-frame.html (2026-12-11)

Draft 2, 2026-12-11, product design (draft 1 approved by the owner the same day; draft 2 = his polish round). Spec and mockup only: no app code changes here. Every file:function reference was read on `redesign-v2` at cad00f042.
Mockup: `docs/mockups/session-frame.html` (slideshow, ← → keys, full screen). Screenshots: `docs/ui-shots-1211f/` (`slide-NN.png` per slide, `frame-N-M.png` per phone).

## 0. The problem (owner, 2026-12-11)

After a Minuet session that went well (a passed challenge set a new tempo), and after an A-major key session, the owner said:

1. **The chart shows a plateau.** The only chart is accuracy, take by take (`TakeLine`, `src/ui/PieceSummary.tsx`). In that period he both added bars and raised the tempo, and that chart cannot show either.
2. **The Before / Now squares** (`BarsBeforeAfter`, same file) separate states only by a faint hue gradient (`.pc-heat span`, `src/path.css:2192`). Bars not yet learned look the same as bars barely started.
3. **No time axis.** Nothing says how many sessions there have been, or over what period.
4. **No whole picture.** There is no past process and no future: the target tempo, the whole piece, what is left.
5. **Too much text** on the drills end screen (`coach-end`, `src/ui/Drills.tsx:3262`), and its graph shows a plateau without saying so.
6. **Entry and exit don't match.** The key page (`KeyPage`, `src/ui/PracticeKeys.tsx:287`) opens with a graph (`KeyClosedLine`, `src/ui/PlaceCharts.tsx:123`) that looks nothing like the end screen. The piece coach has no entry page at all.

**The scope decision (owner, 2026-12-11).** Build ONE frame with two modes, used by every module that climbs a tempo toward a target:
- **ENTRY** sits before the session.
- **EXIT** is the debrief.

Both modes use the same chart, the same unit map, the same session axis and the same "what's left" block, in the same positions. EXIT visibly continues ENTRY: the same layout, with today's point added to the same chart.

## 1. Survey: every entry and exit screen today

| Module | Entry today | Exit today | Under this spec |
|---|---|---|---|
| Piece coach | None. The piece opens straight into the practice screen (`Pieces.tsx`): stage strip plus a thin `pc-prog` strip. A session older than 30 min is shown once as a "stale" summary (`showStale`, `Pieces.tsx:1080`). | `PieceSummary` (`src/ui/PieceSummary.tsx`), built from `pieceSummary` / `summaryWords` (`src/engine/piece/summary.ts`): two tiles, Before/Now heat rows, word lines, `TakeLine` accuracy, weak list, next line. | ENTRY + EXIT. The stale summary becomes EXIT with `stale` (Carry on). |
| Drills key session (By key) | `KeyPage` (rows per exercise, level bars, `KeyClosedLine` = share of items closed over daily snapshots), then the coach intro `coach-intro` (`Drills.tsx` ≈3315: "Starting where you are", announce line, Start). That is two screens. | `coach-end` (`Drills.tsx:3262`): title, coach line, tendency line, `DrillSummaryBlock` (`src/ui/DrillSummary.tsx`, from `engine/drills/sessionEnd.ts`), `CoachDebrief`, XP. | ENTRY replaces the coach intro. KeyPage stays the browse page, and its `KeyClosedLine` is replaced by the same `ProgressChart`. EXIT replaces `coach-end`. |
| Drills By topic | The same coach intro, reached from a family / level grid. | The same `coach-end`. | ENTRY + EXIT (topic adapter). |
| Daily workout | `WorkoutRunScreen` (`src/ui/Workout.tsx:1205`): a block intro per block. | `SessionEnd` (`src/ui/SessionEnd.tsx`, from `engine/sessionReward.ts`): Toni, minutes, week ring, Momentum, one graph. A drill block also shows `coach-end` inside the run. | No frame for the whole workout: it has no single target. Each drill block's ENTRY/EXIT is the drill adapter's. `SessionEnd` keeps its time/week role and gains one compact row per material that moved; tapping a row opens that material's EXIT (§5.4). |
| Licks | `LickRun` (`src/ui/LickTrainer.tsx:157`) starts on the lick; the hub is `licksHub.ts`. | None: `onEnd(takes, clean, reviews)` returns to the hub. | ENTRY + EXIT (lick adapter: units = the lick × 12 keys). |
| Encore | `EncoreRun` (`src/ui/encore/EncoreRun.tsx`) with tempo rungs. | None (the rungs only). | ENTRY + EXIT (Encore adapter: units = the phrase's rungs × keys). |
| Voice, timed | `VoiceTimed` 'ready' phase (`src/ui/VoiceTimed.tsx:96`). | `VoiceTimed` 'summary' phase (score, passed, one more). | ENTRY + EXIT (voice adapter: units = the sung items of the set). Build after pieces and drills. |
| Out of scope | Path lesson `Recap` (`src/ui/Recap.tsx`), games (`GameResult`, `GameCele`), Ear rounds (`EarRound`), level tests, `LevelUpMoment`. | | These have no tempo target and no unit ladder. They keep their own screens. |

## 2. The primary chart: readiness per session

### 2.1 What it shows
**Readiness** is the share of the material at its target tempo. It runs from 0 to 100 %:

> readiness = Σ over units *u* of min(best clean tempo(*u*) ÷ target(*u*), 1) ÷ number of units

For a piece, the units are the **written** bars. For drills, the units are the items in scope, each with its own level target.

The line rises when any one of three things happens:
- a unit is added: a new bar goes from 0 to its first clean tempo;
- the tempo goes up on any unit;
- a unit reaches its target.

Accuracy feeds it only through "clean". That is honest: a cleaner take that is still not clean does not raise readiness. Such a take shows in the lead line and in the Accuracy tab instead.

For pieces this is exactly `planProgress` (`coach.ts:695`): the mean written-bar `barMastery`, capped at 0.99 until `plan.done`. The chart reuses that rule, and with it promotion-not-full-bars: 100 % appears only when the piece is learned.

### 2.2 Why this form (alternatives weighed)

| Option | Shows bars added | Shows tempo | One axis | Fits 320 | Verdict |
|---|---|---|---|---|---|
| **Readiness line per session + dashed 100 % target** | yes | yes | yes | yes | **Chosen.** One number the owner can follow from session to session, honest by construction, the same for every module. |
| Bars × sessions heatmap (rows = sessions) | yes | as colour only | — | 32 × 5 fits; 120 × 20 does not | Rejected. It repeats the unit map and reads as a barcode (the owner rejected that on 12-09). |
| Small multiples: bars learned, plus tempo | yes | yes | two charts | 2 × 60 px is too small | Rejected. Twice the reading, and tempo per bar has no single value. |
| Bars learned + tempo on one plot | yes | yes | **dual axis** | — | Rejected by rule (dataviz: never dual axes). |
| Accuracy per take (today) | no | no | yes | yes | Kept as the **second tab**. It plateaus by nature and is never the first view. |

The composition of the number (which bars, how fast) is shown by the **unit map** right under the chart. Chart and map together answer both "is it rising?" and "why?".

### 2.3 Honesty rules
- **Best-ever per unit, so the line never falls.** This matches the rank rule: a rank never falls. A worse session is not hidden: its units get the "slower today" ring on the map (§4.2), and the lead names it.
- **A stall is drawn flat.** The value line says "held" / "נשמר". It never says "+0" or "0 %" after real practice (no-discouraging-zeros). The lead names what the session did change: untimed clean passes, fewer wrong notes, more clean takes, or the closest take. These come from the existing `pieceSummary` / `drillSummary` fields.
- **No projection in v1.** The learning-rate estimator (`learning-rate-plan.md`, RESEARCH-LEARNING-RATE) is not built. So no "sessions to target" is shown, and no projected line. The future is the dashed 100 % line, the "Left" counts and the Next line. When the estimator lands, see D2.
- **The y-axis is fixed at 0–100 %.** It never zooms to exaggerate a small rise. The dashed 100 % line *is* the target, so the distance still to go is always visible.

## 3. The data model (module-neutral)

New pure module: `src/engine/sessionFrame/` (one engine, every module).

```ts
export type UnitState = 'none' | 'learning' | 'clean' | 'target';
export interface FrameUnit {
  id: string;                 // piece: written bar index; drills: itemId
  row?: string;               // grid modules: the row key (exercise, lick, phrase)
  col?: string;               // grid modules: the column key (hands, key, rung)
  best: number;               // best clean timed tempo on record (♩; 0 = none)
  target: number;             // ♩ (piece: plan.target; drills: itemTargetBpm)
  state: UnitState;           // §4.1
  today?: 'up' | 'new' | 'down' | 'focus';  // EXIT: moved this session; ENTRY: 'focus' = today's plan
}
export interface FrameSession { i: number; at: string; ready: number; minutes: number }
export interface FrameToday {   // EXIT only
  newUnits: number;           // units none/learning → clean
  tempo: { label: string; from: number; to: number } | null;  // biggest best-tempo rise on one span
  reached: number;            // units → target
  chal: { bpm: number } | null;  // a clean challenge take this session (a missed one is never named)
  effort: { minutes: number; takes: number; clean: number; closest: number | null };
  fallback: string | null;    // the stall line (§2.3) when nothing above moved
  slower: { label: string; bpm: number; best: number } | null;
}
export interface Frame {
  module: 'piece' | 'key' | 'topic' | 'lick' | 'encore' | 'voice';
  title: { en: string; he: string };
  scope: { en: string; he: string };      // the chart title: "Whole piece at ♩112", "A major at level target"
  target: number | null;                  // one tempo when all units share it (pieces), else null ("level target")
  layout: { kind: 'bars'; per: number } | { kind: 'grid'; rows: string[]; cols: string[] };
  units: FrameUnit[];
  sessions: FrameSession[];               // past sessions, oldest first (EXIT includes today)
  left: { toLearn: number; belowTarget: number } | null;  // null when done
  plan: { en: string; he: string; brief: { en: string; he: string } } | null;  // ENTRY
  today: FrameToday | null;               // EXIT
  next: { en: string; he: string } | null;
  done: boolean;
  spark: SparkPoint[] | null;             // the Accuracy tab (sessionSummary.ts sparkOf)
}
export const readiness = (units: readonly FrameUnit[], done: boolean): number;      // §2.1, cap 0.99 until done
export function unitState(best: number, target: number, opened: boolean): UnitState; // §4.1
export function frameHeadline(t: FrameToday, lang: Lang): string[];                  // §6: at most 3 segments
export function sessionTicks(n: number): { i: number; date: boolean }[];             // §4.3
```

### 3.1 Adapter: pieces (`src/engine/sessionFrame/piece.ts`)

| Field | Source |
|---|---|
| units | One per **written** bar: `writtenMap(plan, bars)` (`coach.ts:675`), where `w[b] === b`. `best` = `barMastery(plan, bars)[b] × plan.target`. |
| state | `target` when `reachedAt(best, plan.target)` (`itemStatus.ts`, the one record model) or `plan.done`. `clean` when best > 0. `learning` when the bar lies in an opened unit (`plan.bps.units[0 .. bps.opened − 1]`, mirrored when `bps.rev`) with best = 0. Otherwise `none`. |
| sessions | **Replayed from `plan.log`** (capped at 2000 entries, `coach.ts:614`), split with `sessionsOf` (`src/engine/measureSession.ts:24`, the 2 h rule). Per session *k*, each written bar takes the max `tempo` of the log entries up to the end of *k* with `clean && tempo > 0` that cover it. The span is `from..to`, else the chunk's span; copies map with `writtenBar(plan.bps, b)`. A missed `chal` entry is no evidence. `ready` = mean `tempoShare(max, plan.target)`, with the 0.99 cap until `plan.done`. |
| sessions.minutes | `StoredPiece.sessions[]` (`SessionStat`, `summary.ts`): match on `sid` (= `s-<startedAt ms>`) inside the session window. Fallback: `activeMinutes` of the session's takes. |
| sessions.at | The first take's time. Date labels only (sessions-not-days). |
| today (EXIT) | From `pieceSummary(...)` (`summary.ts`). `newUnits` = `newBars.length`. `tempo` = the `tempo` field (passage a → b). `reached` = bars whose state turned `target`. `chal` = a log entry in this session with `chal && clean`. `effort` = minutes, takes, clean, closest. `fallback` = the first of `cleanPre` ("bars 21–24 clean, untimed"), a weak-bar wrong-note drop (§6), or `did`. |
| today markers | `up` / `new` from `SessionStart.mastery` (start) vs `barMastery(end)`. `learning` → `new` needs the opened count at start: **add `SessionStart.opened?: number`** (additive; absent = derived from bars with takes before the session). `down` per §4.2. |
| plan (ENTRY) | `nextTimeLine(...)` (`Pieces.tsx:265`) as data rather than words: `flowTask(plan, flow, piece)` → bars + tempo, or untimed. The brief line comes from `taskBrief.ts` for the first task kind. |
| left | `toLearn` = units in `none` or `learning`; `belowTarget` = units in `clean`. |
| next | `nextTimeLine` (EXIT). When `plan.done`: `maintOf(plan).due` ("Next review"). |
| spark | `pieceSummary().spark`. |

**Retarget.** When a teacher changes `plan.target` (`retarget`, `coach.ts:293`), every past session is recomputed against the new target. One scale, and the chart never mixes targets.

**Log check.** The replayed last point must equal `planProgress(end)` within 0.5 %. If it does not (a legacy plan adopted with estimates), the last point uses `planProgress` and a dev warning is logged. Test A6.

### 3.2 Adapter: drills key session and By topic (`src/engine/sessionFrame/drills.ts`)

| Field | Source |
|---|---|
| units | Key session: the drills `keySession(idx, root, group, items)` (`src/engine/drills/keyIndex.ts:263`) serves at the learner's tier. By topic: the family's items at the level, in the 12 keys. `best` = `bestBpmOf(ItemState)`. `target` = `itemTargetBpm(drill)` (`plan.ts:304`), else `ItemState.targetBpm`. |
| state | `unitState(best, target, takes > 0)`: `target` when `reachedAt`, `clean` when best > 0, `learning` when takes > 0, else `none`. |
| layout | Key: `grid`, rows = exercise families in the key-page order (`ROLE_ORDER`), cols = hands (R / L / Both) or the note value where hands don't vary. Topic: `grid`, rows = levels or hands, cols = the 12 keys in `keysInOrder`. |
| sessions | The union of the in-scope items' `ItemState.history` (skip `kind: 'warm' / 'lead'`) and `passLog`, split with `sessionsOf`. Per session: per item, the max bpm so far → `ready`. Minutes: activity sessions (`activityStore`, `lessonId` of the drill run) overlapping the window. |
| today | `drillSummary(takes)` (`engine/drills/sessionEnd.ts:49`). `tempo` = `rose[0]`. `newUnits` = `fresh.length`. `reached` = `passed.length`. `chal`: **add `DrillSumTake.chal?: 'pass' \| 'miss'`**, set where the coach grades a challenge take (`challenge.ts` / `chalDrill.ts`). |
| plan | `announce(cTake, lang)` from the coach intro, cut to "items · up to ♩N". The brief is the warm-up / stage line. |
| next | `drillSummary().work[0]`, or the coach's next visit. |
| spark | `drillSummary().spark`. |

**Why the key page's chart changes.** `KeyClosedLine` plots the share of *closed* items per daily snapshot. "Closed" is binary (3 clean at 95 % on 2 sessions), so a week of real tempo gains draws a flat line. That is the plateau the owner saw. Readiness moves with every clean tempo gain.

### 3.3 Licks, Encore, voice (after the first two chunks)
- **Licks.** Units = the lick in each key: an item per key (`lickKeyDrill`, `lickGroup`, `lickRungs.ts`). Grid: one row per lick, 12 key columns. Target = the lick's level tempo.
- **Encore.** Units = the phrase's tempo rungs × keys (`EncoreRun` rungs and `reachedAt`). Target = the top rung.
- **Voice, timed.** Units = the set's sung items. Best = the highest tempo of a passing take (60 ¢ pass, `singing-timing-first`). Target = the item's tempo.

## 4. Visual specification

### 4.1 The unit map: four states by fill **and** pattern

| State | Look | Meaning |
|---|---|---|
| Not yet | Empty cell, a 1 px `--line-strong` hairline | Not opened. |
| Learning | 135° hatch in accent (stripe 1.6 px, period 4.2 px) | Opened or played; no clean timed take yet. |
| Clean | Accent outline 1.4 px; a bottom-anchored fill of height 15 % + 70 % × share, in `--sf-clean` (`#9a7be2` light, `#7a63ad` dark) | Clean, below target. The height shows how far along, and it never reads "full". |
| At target | Solid accent with a check mark (white on light, ink on dark; drawn only on cells ≥ 16 px tall) | Reached the target (`reachedAt`). |

**Markers, under the cell, 5 px:**
- EXIT: a filled ink dot = moved today (new or tempo up); a hollow ring = slower today (§4.2).
- ENTRY: an ink outline around the cell = today's plan.

**Size and colour:**
- Colour is never the only cue (fill height, hatch, check). Every mark is ≥ 3:1 against the card:
  - light: target `#6d28d9` 7.1:1 on `#ffffff`; clean `#9a7be2` 3.33:1;
  - dark: target `#c4a8ff` on `#1f1533`; clean `#7a63ad` 3.47:1.
  Two new tokens in `frame.css`: `--sf-clean` (the two values above). No other new colours.
- Validator run (dataviz `validate_palette.js`, 2026-12-11): light `#6d28d9,#9a7be2`: all checks pass (CVD ΔE 15.4 protan, normal 18.9, contrast ≥ 3:1). Dark `#c4a8ff,#7a63ad` on `#1f1533`: CVD ΔE 23.1, normal 23.4, contrast ≥ 3:1 pass; the run's overall FAIL is the categorical lightness-band rule, which does not apply to a two-step ordinal pair. Clean ↔ target also differ by fill height and the target check.
- Bars layout: rows of 16 (pieces ≤ 64 bars) or 20 (> 64), in groups of 4, with the row's first bar number in a left gutter.
- Minimum cell width 10 px. Beyond 160 bars, one cell = 2 written bars (the weaker state). Cell height: 26 px at 390, 16 px at 320; > 64 bars: 16 px at 390, 12 px at 320.
- Grid layout: a row-label column (minmax 0, 1.5fr) and equal columns; cell height 18 px at 390, 13 px at 320, row gap 8 / 4 px.
- Legend: always (≥ 2 states). One line at 390, wrapping to two at 320. Words in §7.

**Direction in Hebrew (decided, owner polish 2026-12-11):**
- The **bars map is LTR in both languages**, like a score: bar 1 at the left, row numbers (1, 17, …) in a left gutter. It is a picture of the score, not text.
- The **legend reads RTL** in Hebrew (it is text, in the page direction): "עוד לא · בלמידה · נקי · ב־♩112 · התקדם", from the right. Each swatch sits before its word in reading order.
- The **grid map** (exercises × hands) follows the page: in Hebrew the row labels are on the right, the columns read ימין · שמאל · יחד from the right. It is a table, not a score.
- The chart and its axis stay LTR (time runs left to right in both languages, like the map).

### 4.2 "Slower today" (the regression case)
A unit gets `down` when all of these hold:
- it was played timed this session;
- its best clean tempo this session is < 0.9 × its record;
- it had no clean take at ≥ 0.95 × record.

The line and the cell state do not change (best-ever). The lead adds one segment, "bars 9–12 slower today", only when no gain segment fills the line. `down` never shows on a cold first take that recovered later in the session.

### 4.3 The session axis
- The x-axis is the session number 1…n, equally spaced, with **one axis caption** in the y-gutter on the tick row: "Session" / "סשן". No "S1" shorthand in either language. The last number is bold.
- ENTRY adds a dashed empty circle at n+1, labelled "today", with a dotted level line from the last point to it. EXIT draws today's point there (r = 5, ring in the card colour). This is the visual link between the two modes.
- Every number is labelled up to 8 sessions. Beyond that, every ⌈n/6⌉-th plus the last.
- Dates are sparse: only under the first session and the last ("today" / "היום" when the last is today). English: "Dec 7"; Hebrew: "7.12" (day.month, digits only, so it reads the same in RTL). Sessions are the unit; dates are labels only.
- More than 30 sessions: the last 30 are drawn and the numbers continue (31…60). The footer gives the totals.
- Footer: "{n} sessions · {m} min" (total time with this material, all sessions), with the Progress | Accuracy tabs on the same row.
- y ticks: 50 % and 100 % labelled; the 0 % line drawn, unlabelled (the caption "Session" sits there). The 100 % line is the dashed target. Chart height: 140 px at 390, 86 px at 320; y-gutter 44 px. Line 2 px, dots r = 4 (≥ 8 px). Text is in `--ink-dim` / `--ink`, never in the accent.
- Hover / tap on a dot shows a tooltip "Session 3 · Dec 9 · 29 % · 25 min". The chart has an `aria-label` that summarises the series.

### 4.4 Layout: same positions in both modes
From the top:
1. Header: back (44 px hit area), title, subtitle "Session 5" in both modes.
2. **Lead** (tonal card). **The same slot and the same three-line type style in both modes**, so EXIT visibly answers ENTRY:
   - kicker (12 px, accent): ENTRY "Today's plan" / "התוכנית להיום"; EXIT "Today's result" / "מה השתנה היום";
   - main line (17 px, 600): ENTRY the plan; EXIT the headline (§6);
   - small line (12.5 px, ink-dim): ENTRY the brief line; EXIT today's effort "26 min · 19 takes · 12 clean".
   - ENTRY's lead *is* the brief gate (`brief-before-task`): nothing plays until Start or a MIDI note after 2.5 s.
3. **Chart card**: scope title and value ("43 %" plus a "+12" delta in ink, or "held"), then the plot, then the footer with the tabs.
4. **Unit map card**: legend and map.
5. **Today's goals** (≥ 390 × 700 only; dropped at 320, where the lead carries the plan): the session's 1–2 goals, one row each, in both modes. ENTRY: an empty ring + the goal ("Bars 17–20 clean", "Bars 1–16 at ♩84"). EXIT: the same rows, the ring filled with a check when met, half-filled when partly met, plus the reached value at the end ("♩88"). This fills the band between the map and the action bar with the plan's detail, and it is the most direct ENTRY → EXIT answer. Source: the plan's chunk targets (piece: the chunks the coach picks for the session; drills: `keySession` focus items). Never more than 2 rows.
6. **Left**: "Left 12 bars to learn · 20 bars below ♩112". Replaced by nothing when done.
7. **Next** line (EXIT only).
8. Action bar, pinned (buttons ≥ 44 px tall):
   - ENTRY: refresher (book icon) + **Start** (primary).
   - EXIT: optional "Practise bar 14" (ghost; the first `practiseBars`) + **Done** (primary). For a stale summary, Done reads "Carry on".

The weak-spot list and the XP line from today's summary are dropped from the face. Their facts appear as the practise button, the Next line and the map markers.
- XP stays on `SessionEnd` / the badge layer.
- The day-streak line moves to the EXIT small line when it applies ("Day 5 on the Minuet"), replacing the clean count.
- Touch sizes: back 36 px drawn + 44 px hit area; the Progress | Accuracy tabs 44 px hit height; action buttons 44 px min.

**Fit check:** in every mockup frame, 390 × 800 and 320 × 640, en and he, nothing passes the action bar (checked by the screenshot script, §9 A1).

## 5. Components

```
src/ui/session/SessionFrame.tsx   <SessionFrame mode="entry"|"exit" frame={Frame} lang onStart onDone onPractise onRefresher stale/>
src/ui/session/ProgressChart.tsx  readiness line + target + today slot/point + ticks (replaces KeyClosedLine on KeyPage)
src/ui/session/UnitMap.tsx        bars | grid layouts, four states, markers, legend
src/ui/session/Lead.tsx           plan or headline, segments kept whole (white-space: nowrap per " · " segment)
src/ui/session/frame.css          the .sf-* classes (tokens from studio.css; no new colours)
```

1. **Pieces.** `PieceSummary` is replaced by `SessionFrame mode="exit"`. `BarsBeforeAfter` and the tiles are removed. `TakeLine` stays, as the Accuracy tab.
2. **Piece ENTRY.** Opening a piece with a stored plan shows `SessionFrame mode="entry"` before the practice screen. A brand-new piece shows the first-session ENTRY (§8). Start goes into the practice screen, and its first take counts the brief as given.
3. **Drills.** The coach intro is replaced by ENTRY and `coach-end` by EXIT. `CoachDebrief` and the tendency line go behind a "Details" link on EXIT (they are coach diagnostics, not the summary).
4. **Workout.** `SessionEnd` adds one row per material that moved ("A major · +6 %", "Minuet · +4 bars"). Tapping a row opens that material's EXIT as a sheet. A drill block's in-run `coach-end` becomes the EXIT of that block.

## 5A. The third surface: selection tiles (By key, By topic)

Owner 2026-12-11: a tile, its ENTRY and its EXIT must read as one family. The tile is a **mini frame**. It shows the same readiness number, with the same accent and the same state words.

### 5A.1 Today (survey)
- **By key:** `KeyGrid` (`src/ui/PracticeKeys.tsx:195`), one `key-card` per key. Each card shows:
  - the name;
  - `keyLine(measure(...))` (`keyIndex.ts:236`: "3 passed · 24 min");
  - a best-tempo line;
  - five `kc-dots`, one per role (scales, arpeggios, cadences, patterns, control), each in one of five classes (strong / some / almost / played / tried).

  A hint under the grid explains the dots. Minutes lead the card, and the dots are unreadable without the hint. The `KeysProjection` chart below the grid estimates completion.
- **By topic:** `famCard` (`src/ui/Drills.tsx:1394`), one `c2-fam` card per family. It shows the name, "Level 3 / 7 · keys 5/12", and a thin bar of *levels done* (capped at 92 %). Behind it: `useHubCards` (hubCards.ts) with `cd.lv`, `cd.cur`, `cd.cells` and `cd.done`.

### 5A.2 The tile
| Part | Content | Source |
|---|---|---|
| Name | Key (LTR isolate) or topic title. Muted when new. | `nameOf(root, group)` / `f.title` |
| Readiness | A thin bar (5 px, hairline track, accent fill) plus the % in ink. **The same number as the ENTRY chart's last point** for that scope. | Key: the drills adapter's `readiness` over `keySession` items at the tier (§3.2). Topic: the topic adapter at the current level, in 12 keys. |
| One state (at most) | **New**: muted name, empty bar, "New". **In progress**: no word; the bar and % say it. **At target**: the check alone in the % slot (no "100%" next to it, which crowded the key name in Hebrew at 320) plus "Target". **Review due**: refresh icon plus "Review", with "{n} sessions ago" when n ≥ 4. **Promotion round waiting**: the AreaRings dot (SPEC-SKILLS-FIX §7: ink, 7 px, top inline-end, 2 px card ring) plus "Promotion" / "סבב קידום". | `itemStatus` / `reachedAt`. Review = any in-scope item with `measureDue` (`warmUp.ts:95`) or a retention refresh due. Round = `row.round.countsNow` for the area that holds the scope. |
| Next | The coach's suggested tile: accent outline 1.5 px plus a "Next" tag (tonal). Exactly one per view. | Key: `TodayKeys` / the week key / the spiral planner's next key. Topic: the daily plan's next family. |
| Recency | **Not on the tile** (it truncated at 320 in the mockup, and Review already says "come back"). It shows on the scope's ENTRY subtitle when n ≥ 4: "Key session · Level 3 · last: 7 sessions ago". In sessions, never days. | `sessionsOf` over the course's takes since the scope's last take. |
| Minutes | **Dropped from the tile.** Minutes stay on Progress and on the frame footer. | — |

**Removed:** the per-role dots, the dots hint, the best-tempo line and the levels-done bar. The completion estimate (`KeysProjection`) stays below the grid, unchanged.

**Grid:**
- 4 columns at ≥ 390, 3 at 320. At 320, each of the 12 key tiles is ≈ 93 px wide; state words are ≤ 7 characters, or wrap in the tile.
- By topic is a list: one row per family, the name and "Level N · state" on the start side, and on the end side (30 %) the % and bar. A long name ("Broken chords and inversions", "שליטה, מגע ודינמיקה") wraps to two lines, never ellipsis; the row grows.
- A legend line under the tiles names the three marks (bar, round dot, review icon).

**Strings:**

| en | he |
|---|---|
| By key / By topic | לפי סולם / לפי נושא |
| New | חדש |
| Target | ביעד |
| Review | חזרה |
| Promotion | סבב קידום |
| Next | הבא |
| last: {n} sessions ago (ENTRY subtitle) | לאחרונה: לפני {n} סשנים |
| Level {n} | רמה {n} |
| readiness to target · promotion round waiting · review due | מוכנות ליעד · סבב קידום מחכה · חזרה מתוזמנת |

**Mockup:** slides 15–22 (the 12-key grid, the topic list, tile → ENTRY → EXIT for A major and for Arpeggios).

**Tests:**
- **A11:** the tile % equals the ENTRY value for the same scope at the same moment.
- **A12:** the 12 key tiles at 320 × 640, en and he, light and dark, have no text overflow and fit above the fold together with the tabs; the round dot stays round (7 × 7 px) and the Next outline is not clipped. The By topic list with the longest family name in each locale has no overflow.
- **A13:** exactly one tile carries Next. A round dot shows only when `countsNow`. No tile shows minutes or "0".

## 6. The headline (EXIT lead)

At most three segments joined by " · ", in this order. Each segment is kept whole on a line:
1. `newUnits` → "+4 bars" / "+4 תיבות" (drills: "+2 items" / "+2 תרגילים").
2. `tempo` → "♩72 → ♩88" (with its label when the scope has several spans: "Arpeggio ♩84 → ♩92"). Hebrew: "♩72 ← ♩88", each tempo an LTR isolate (`ltrRuns`).
3. `chal` → "challenge passed" / "האתגר עבר". If segment 3 is not used: `reached` → "+3 at target" / "+3 ביעד" (drills Hebrew: "+3 תרגילים ביעד"; English stays "+3 at target" to fit 320).

When none of these moved, the fallback is used, still never a zero:
- "Bars 21–24 clean, untimed" (`cleanPre`);
- "bar 14: 1 wrong note (was 5)" / "תיבה 14: צליל שגוי אחד (היו 5)" (the weak bar's wrong notes, last vs first take);
- "closest 93 %";
- "First read of bars 1–4".

When done: "Piece learned · all of it clean at ♩112".

## 7. Strings (en / he)

| Key | en | he |
|---|---|---|
| lead.k (ENTRY / EXIT) | Today's plan / Today's result | התוכנית להיום / מה השתנה היום |
| goals.k | Today's goals | היעדים להיום |
| axis | Session | סשן |
| effort (EXIT small line) | {m} min · {t} takes · {c} clean | {m} דק׳ · {t} טייקים · {c} נקיים |
| tab.progress / tab.accuracy | Progress / Accuracy | התקדמות / דיוק |
| scope.piece | Whole piece at ♩{t} | כל היצירה ב־♩{t} |
| scope.key | {Key} at level target | {Key} ביעד הרמה |
| scope.topic | {Family} at level target | {Family} ביעד הרמה |
| held | held | נשמר |
| foot | {n} sessions · {m} min (1: 1 session) | {n} סשנים · {m} דק׳ (1: סשן אחד) |
| axis.today | today | היום |
| empty | Your line starts today | הקו שלך מתחיל היום |
| legend | Not yet · Learning · Clean · At ♩{t} (grid: Target) · moved / today | עוד לא · בלמידה · נקי · ב־♩{t} (גריד: ביעד) · התקדם / היום |
| left | Left · {a} bars to learn · {b} bars below ♩{t} (grid: {b} items below target · {c} not started) | נשארו · {a} תיבות ללמוד · {b} תיבות מתחת ל־♩{t} (גריד: {b} תרגילים מתחת ליעד · {c} שלא התחילו) |
| next | **Next:** bars 21–24, untimed / ♩56 | **הבא:** תיבות 21–24, בלי טמפו / ♩56 |
| review | **Next review:** the whole piece, from {date} | **חזרה הבאה:** כל היצירה, מ־{date} |
| plan.piece | Bars 17–20 new · then 1–16 to ♩84 | תיבות 17–20 חדשות · אחר כך 1–16 עד ♩84 |
| plan.key | Arpeggio, cadence: both hands · to ♩92 | ארפג׳יו וקדנצה בשתי ידיים · עד ♩92 |
| plan.topic | New keys D♭, F♯ · A hands together to ♩92 | סולמות D♭ ו־F♯ חדשים · A בשתי ידיים עד ♩92 |
| goal rows | Bars 17–20 clean · Bars 1–16 at ♩84 · Arpeggio, hands together | תיבות 17–20 נקיות · תיבות 1–16 ב־♩84 · ארפג׳יו בשתי ידיים |
| plan.first | First read: bars 1–4 | קריאה ראשונה: תיבות 1–4 |
| brief.piece | Untimed first, then with the click. | קודם בלי טמפו, אחר כך עם קליק. |
| brief.first | Untimed. Stopping is fine. | בלי טמפו. אפשר לעצור. |
| start / done / carry | Start / Done / Carry on | מתחילים / סיום / להמשיך |
| practise | Practise bar {b} / Practise {item} | לתרגל את תיבה {b} / לתרגל {item} |
| sub (both modes) | Session {n} | סשן {n} |

Rules for the strings:
- No exclamation marks, no emoji.
- Every Hebrew count names its noun (תיבות, תרגילים, סולמות, טייקים); no bare "חדש: 17–20". Spelling: ארפג׳יו (with yod), "בשתי ידיים" for hands together, "האתגר עבר" (definite).
- Hebrew tempos, ranges, percentages and "+N" are LTR isolates, rendered as `<bdi dir="ltr">`.
- The chart, the session axis and the map are `dir="ltr"` with `direction: ltr` on the SVG text.

## 8. Edge cases

| Case | Behaviour (mockup slide) |
|---|---|
| First session, ENTRY | No history: an empty plot with the 0 % and 100 % lines, today's slot at session 1, "Your line starts today". No value number. Left: "{bars} to learn · ♩{t} the target" (slide 11–12). |
| First session, EXIT | One dot at session 1 (e.g. 6 %). No line, no delta. Lead: "First 4 bars clean · ♩52". |
| A piece learned in one session | One dot at 100 %, the learned layout. |
| Stall (readiness unchanged) | Flat segment, "held", the fallback lead, the worked units dotted (slide 10). |
| Regression | Line held; `down` rings; lead segment "bars 9–12 slower today" only when there is no gain segment (§4.2). |
| Piece fully learned | 100 % (the only time), all cells checked, no Left block, "Next review" (slide 14). |
| Long piece, 100+ bars | Rows of 20, gutter numbers, cells ≥ 10 px at 320; > 160 bars: 2 bars a cell (slide 13). |
| Many sessions (> 8 / > 30) | Sparse ticks / last 30 drawn (§4.3). |
| Microphone-only session | No note claims: the effort shows takes and clean, never "closest" (as `smallLine`). |
| Stale summary on opening | EXIT with Carry on; today = that session's date label instead of "today". |
| Retargeted piece | The whole history is recomputed at the new target (§3.1). |
| Trimmed log (2000 entries) | The earliest sessions drop off. Session numbers start from the count of `SessionStat`s before the log's first entry, so the numbers stay true. |
| Untimed-only session | The units stay `learning`; dotted as moved; fallback lead "clean, untimed". |
| A missed challenge | Never named, no marker (it costs nothing, owner 12-10). |
| Teacher-assigned span | `scope` = the span ("Bars 1–16 at ♩100"), units = the span's bars only. |

## 9. Acceptance tests

- **A1 fit sweep** (e2e, extends `textFit.spec.ts`). ENTRY and EXIT for a seeded Minuet (S5), the A-major key session, the 120-bar piece and the learned piece. Run at 390 × 800 and 320 × 640, en/he, light/dark. Pass: no element past the action bar, no text overflow, 0 textFit findings.
- **A2 readiness = planProgress.** For every piece in the no-stall sweep (`tests/pieceNoStall.test.ts` learners × real pieces), the replayed last point equals `planProgress(end)` within 0.5 %. The series never decreases.
- **A3 rises on each axis.** Three synthetic sessions, each changing one thing: new bars only, tempo only, reached-target only. Each must raise readiness by > 0.
- **A4 no zeros.** For every adapter, after a session with ≥ 1 take, the face contains no "0 %", "+0", "0 clean" or "0 min". The headline is non-empty, the fallback order is honoured (§6), and the sweep covers every activity kind (principle-sweep-tests).
- **A5 states distinct.** For each state pair, the cell rendering differs in pattern or fill area, not only colour. Snapshot the computed styles: `none` (no fill), `learning` (gradient stripes), `clean` (outline + partial height ≤ 85 %), `target` (full fill + tick ≥ 16 px).
- **A6 replay check.** A legacy adopted plan logs a warning and uses `planProgress` for the last point.
- **A7 ENTRY ↔ EXIT link.** The chart, map and Left block have identical bounding boxes ±2 px between ENTRY and EXIT of the same session. EXIT's point i = n lands on ENTRY's slot x.
- **A8 owner log replay.** The owner's Minuet log (DB, 12-07 → 12-11) produces a rising series with the 12-11 challenge named in the headline. His A-major key log produces a series that rises where `KeyClosedLine` stayed flat. Screenshots in he + en are reviewed region by region (critical-screenshot-review).
- **A9 sessions, not days.** Two sessions on one day (≥ 2 h apart) are two points. A late-night run past midnight is one point.
- **A10 brief gate.** No count-in before Start or a MIDI note after 2.5 s on ENTRY. The first task's brief is not shown a second time.

## 10. Build chunks (agent-ready)

Four chunks, one agent each, in order (one owner of the frame engine at a time, process 2026-12-07). Each chunk deletes the screens it replaces in the same commit (no-two-layers): nothing old stays behind a flag. Hard stop per chunk 3 h. Each ends with `npx tsc -b`, the related tests only (max-three-heavy-jobs), he + en screenshots reviewed region by region, and one review. The mockup `docs/mockups/session-frame.html` is the visual reference: reuse its numbers (sizes, gaps, tokens), not its code.

### Chunk 1: engine + piece adapter (≈ 2.5 h, no UI)
- **New `src/engine/sessionFrame/model.ts`:** the types of §3 (`FrameUnit`, `FrameSession`, `FrameToday`, `Frame`, `FrameGoal { text, state: 'todo'|'part'|'met', value? }`), and the pure functions `readiness(units, done)`, `unitState(best, target, opened)`, `fillShare(share)` (15 + 70 × share), `sessionTicks(n)` (§4.3), `frameHeadline(today, lang)` (§6 order and fallbacks; never a zero), `effortLine(today, lang)`.
- **New `src/engine/sessionFrame/piece.ts`:** `pieceFrame(plan: PlanState, bps: BpsState, stats: SessionStat[], starts: SessionStart[], mode, now): Frame`. Replays `plan.log` per session (`sessionsOf`, `COLD_GAP_H`) with `writtenMap` / `barMastery`; last point = `planProgress(plan)` (A6 fallback for legacy logs); goals from the session's chosen chunks (`Chunk.from/to`, `RepLog.chal`); `left` = counts of none/learning and clean-below-target written bars.
- **Edit `src/engine/piece/summary.ts`:** add `SessionStart.opened?: number[]` (bars opened at session start), filled where `SessionStart` is written (`Pieces.tsx` `summarise`).
- **Edit `src/content/classicalPD.ts` / `mutopia.ts`:** `minuet-g-anh114` gets `tempo: 112` explicitly (D4).
- **Tests (new `tests/sessionFrame.test.ts`, `tests/sessionFramePiece.test.ts`):** A2 (readiness = `planProgress` over the `pieceNoStall` learners × pieces), A3, A4 for pieces, A6, A9, D1 helper `isNewSession(lastTakeAt, now)` (≥ 2 h).

### Chunk 2: UI + piece ENTRY / EXIT (≈ 3 h)
- **New `src/ui/session/`:** `SessionFrame.tsx` (`<SessionFrame mode frame lang onStart onDone onPractise onRefresher stale/>`), `ProgressChart.tsx` (§2, §4.3: session numbers + "Session" caption, today slot / point, `aria-label`), `UnitMap.tsx` (`bars` and `grid` layouts, §4.1 incl. the Hebrew direction rules, legend in page direction), `Lead.tsx` (kicker / main / small; segments `white-space: nowrap`; Hebrew isolates via `ltrRuns`), `Goals.tsx`, `frame.css` (`.sf-*`, tokens from `studio.css` plus `--sf-clean`).
- **Edit `src/ui/Pieces.tsx`:** the EXIT replaces `<PieceSummary …>` (≈ line 1691) and the stale-summary path (`showStale`); ENTRY shows on opening a piece **only at a new session** (D1); within a session, Back → open goes straight to practice. Start counts the brief as given (A10).
- **Delete:** `PieceSummary`, `BarsBeforeAfter`, `Tile` from `src/ui/PieceSummary.tsx` (keep `TakeLine`, moved to `src/ui/session/AccuracyTab.tsx`); the `.pc-sum*` rules in `src/path.css` (≈ 2191–2254); the `pc-prog` strip on the piece card if it duplicates the readiness bar.
- **Tests:** rewrite `tests/pieceSummary.test.ts` and `tests/summaryText.test.ts` against `frameHeadline` / `pieceFrame`; rewrite `e2e/pieceSummary.spec.ts` as `e2e/sessionFrame.spec.ts` (A1 fit at 390 × 800 and 320 × 640, en/he, light/dark; A5; A7 boxes ±2 px); add the frame to `e2e/textFit.spec.ts` (0 findings at 320) and to `tests/paperChrome.test.ts` / `e2e/paperChrome.spec.ts` (no app-chrome mega buttons).

### Chunk 3: drills adapter (key session + By topic) + tiles (≈ 3 h)
- **New `src/engine/sessionFrame/drills.ts`:** `keyFrame(idx, items, root, group, tier, mode, now)` and `topicFrame(fam, items, level, mode, now)` over `keySession` (`keyIndex.ts:263`), `itemTargetBpm` (`plan.ts:304`), `bestBpmOf` / `reachedAt` (`itemStatus.ts`), per-session replay of `ItemState.history` / `passLog`; `tileOf(scope) → { readiness, state, next }` using the same `readiness` (A11).
- **Edit `src/engine/drills/sessionEnd.ts`:** `DrillSumTake.chal?: boolean` (for the "challenge passed" segment).
- **Edit `src/ui/Drills.tsx`:** ENTRY replaces the `coach-intro` section (≈ 3315); EXIT replaces the `coach-end` section (≈ 3262); `CoachDebrief` moves behind a "Details" link on EXIT. The `famCard` (≈ 1395) becomes the By topic row (§5A).
- **Edit `src/ui/PracticeKeys.tsx`:** `KeyGrid` cards become the key tile (§5A); `KeyPage` swaps `KeyClosedLine` for `ProgressChart` and **keeps its exercise rows under the chart** (D3).
- **Delete:** `DrillSummaryBlock` (`src/ui/DrillSummary.tsx`) where the frame replaces it; `KeyClosedLine` (`PlaceCharts.tsx:123`) if no other caller; the `kc-dots` and their hint; the levels-done bar in `famCard`; the minutes line on key cards.
- **Tests:** rewrite `tests/drillSessionEnd.test.ts` for the drills adapter (A3, A4 drills); new `tests/sessionFrameTiles.test.ts` (A11, A13); e2e A12 (12 key tiles at 320, he + en, dark + light; the long topic name) in `e2e/sessionFrame.spec.ts`; A8 owner-log replay (Minuet + A major) as a fixture test.

### Chunk 4: workout, licks / Encore, voice (≈ 2.5 h)
- **Edit `src/ui/SessionEnd.tsx`:** one row per material that moved ("A major · +6 %", "Minuet · +4 bars"); a row opens that material's EXIT as a sheet.
- **Edit `src/ui/Workout.tsx` (≈ 1205):** a drill block's in-run `coach-end` is the EXIT of that block (the chunk-3 component; no second end screen).
- **New `src/engine/sessionFrame/lick.ts`, `encore.ts`, `voice.ts`** (§3.3): licks over `LickTrainer` takes (units = the lick in the keys practised); Encore over `src/ui/encore/` items; voice over `VoiceTimed` items. **Edit** `LickTrainer.tsx`, `src/ui/encore/*`, `VoiceTimed.tsx` (the `'summary'` phase ≈ 219–234 is replaced by EXIT; ENTRY at a new session).
- **Tests:** A4 sweep over every activity kind (principle-sweep-tests: piece, key, topic, workout block, lick, Encore, voice: no zeros, headline non-empty); A1 fit for the lick and voice EXIT.

### Screenshot list (every chunk adds its rows; `docs/ui-shots-<date>/`)
| Frame | Sizes × locale × theme |
|---|---|
| Minuet ENTRY + EXIT (session 5) | 390 en light, 390 he dark, 320 he light, 320 en dark |
| Minuet stall, first session ENTRY + EXIT, piece learned, 120-bar piece | 390 he + en, 320 he |
| A major key ENTRY + EXIT | 390 en light, 390 he dark, 320 he light, 320 en dark |
| By key grid (12 tiles) | 390 en light, 320 he dark, 320 en dark |
| By topic list (long name) | 390 he light, 320 en dark |
| Arpeggios topic ENTRY + EXIT | 390 he dark, 320 he light, 320 en dark |
| Workout SessionEnd rows + sheet; lick EXIT; voice EXIT | 390 he + en, 320 he |

## 11. Owner decisions (2026-12-11, DECIDED)

- **D1. ENTRY only at a new session** (≥ 2 h since the last take, `COLD_GAP_H`). Within a session, Back → open returns straight to practice.
- **D2. Sessions-to-target** shows only after ≥ 3 sessions on the material **and** only once the shared learning-rate estimator exists, as a range ("about 6–9 sessions"), never a straight-line extrapolation. Until then: none (§2.3).
- **D3. The key page keeps its exercise rows** under the new chart (it is the browse page); the ENTRY frame is the session's own page.
- **D4. The Minuet target is ♩112 explicitly:** `minuet-g-anh114` gets `tempo: 112` (chunk 1), so the full piece and the excerpt agree.
- **Polish round (draft 2):** clean fill ≥ 3:1 in both themes; every Hebrew count names its noun; numeric session axis with one caption; the goals block fills the ENTRY band at 390; map LTR / legend RTL / grid in page direction; ENTRY and EXIT share the lead slot and type style; tiles rechecked at 320 he dark, long topic names wrap.
