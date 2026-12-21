# SPEC-PRESENTATION-MODES v0.1 (2026-12-18): presentation as an engine axis apart from content — staff, chord symbol + voicing name, keyboard diagram, by ear; per-sub-area `modes`, rotation through `rankAxes`, credit, isolation diagnostics, one renderer per mode, the ear flow, the diagram's timeline, level-test probes

Doc status: draft — v0.1 for the owner (principle approved 2026-12-18, owner-answers-2026-12-16 last lines); spec-check run with one red-team round (§17, 7 blockers folded); 9 open questions (§15); no app code; build step 1 is the mockup `docs/mock-presentation-modes.html` (2026-12-18)

Docs only. Code references verified on commit `efc8fb5f5` (redesign-v2). Inputs: SPEC-HARMONY-ORDER v0.2 (§7 Comping vs Harmony, §8 Measure, §9 Variation), SPEC-LEVEL-TEST-ADAPTIVE v0.4 (§2.2 order, §3.5 anchors, §3.6 passive), `docs/research/VARIATION-AUDIT.md` (main checkout; not in this branch), SPEC-EAR-AND-READING (the channels), `src/engine/variation/rank.ts`, `src/engine/drills/variationAxes.ts`, `src/engine/levelReq.ts` (`variantCells`, `axisVariantHome`), `src/engine/presentation.ts`, `src/engine/channelPlan.ts`, `src/engine/drills/channel.ts`, `src/engine/drills/notesShown.ts`, `src/engine/drills/symbolsView.ts`, `src/engine/credit.ts`, `src/ui/DrillTake.tsx` (`DrillStaff`, `ChartView`, `EarCard`), `src/ui/ScoreView.tsx`, `src/ui/ChordChart.tsx`, `src/ui/Instrument.tsx` (`DiagramView`, `KeysPad`, `Neck`, `ChordBox`), `src/ui/bits.tsx` (`Keyboard`), `src/ui/HearPlay.tsx` / `TakeShell.tsx`.

## תקציר בעברית

- **העיקרון (אושר 2026-12-18):** אופן ההצגה הוא ציר של המנוע, נפרד מהתוכן. ארבעה אופנים: חמשה; סימן אקורד + שם הפריסה; תרשים מקלדת (ניטרלי: בלי קריאה ובלי שמיעה); בשמיעה (שומעים, ואז מנגנים).
- **לכל תת־תחום רשימת אופנים בנתונים (`modes`):** רפרטואר וקריאה מהדף רק חמשה; ליווי רק סימני אקורד בקצב; הרמוניה כל הארבעה; טכניקה חמשה / תרשים / שם; אלתור כמו היום.
- **הבחירה:** כל טייק בוחר אופן דרך `rankAxes` (המנוע האחד), עם משקל לאופן החלש. אין מודול שקובע אופן בקוד.
- **קרדיט:** התוכן נזקף לתת־התחום שלו בכל אופן מותר. טייק מחמשה בראייה ראשונה הוא גם ראיה לקריאה; טייק בשמיעה הוא גם ראיה ל"בשמיעה"; תרשים ניטרלי.
- **אבחון:** החטאה מהחמשה וטייק נקי מהתרשים באותו פריט ← המשוב אומר שהקריאה היא הסיבה.
- **תרשים מקלדת (בקשתך):** קודם הדגמה — הסימנים זזים על המקלדת בזמן שהרצף נשמע; ואז הסימנים מתקדמים עם הקליק: האקורד הנוכחי מלא, הבא מעומעם, וסמן "עכשיו" על הפעמה. ההמלצה: מקלדת + רצועת צעדים (אפשרות B), אחד משותף לכל המודולים. בקווים מהירים (יותר מ־4 צלילים לשנייה) אין תרשים: האופן הניטרלי עובר לסימן + שם.
- **מבחן רמה:** קריאה ובשמיעה נבדקים מוקדם; שאר התחומים נבדקים באופן ניטרלי: תרשים, ובהרמוניה מרמה 2 סימן + שם עם תרשים כגיבוי.
- **שאלות פתוחות:** 9, לכל אחת ברירת מחדל (§15). שתיים חשובות: Q8 — הגדרת "מקלדת מתחת לחמשה" הופכת לאופן התרשים; Q9 — טייקים מחמשה ובשמיעה מזינים את רמת הקריאה / השמיעה רק בטייק הראשון של פריט בסולם (משנה רמות, לכן צריך את אישורך). שלב בנייה 1: מוקאפ.

## 0. Decisions

| # | Decision | Source | Section |
|---|---|---|---|
| D1 | A take has two independent parts: its **content** (item, key, tempo, content variation) and its **presentation mode**. Content credits its home sub-area whatever the mode; the mode adds channel evidence. | owner 2026-12-18 | §1, §5 |
| D2 | Four modes: `staff`, `symbol` (chord symbol + voicing name; for Technique the scale / pattern name), `diagram` (keyboard; guitar / bass: fretboard or chord box), `ear`. The existing `memory` (nothing shown, `unaided`) stays a fifth value of the same axis, not a new owner mode (no two layers, §1.2). | owner; presentation.ts | §1 |
| D3 | Which modes a sub-area allows is **registry data** (`SubAreaDef.modes`), narrowed per step only by data (`StepDef.modes`). No module and no generator names a mode. | owner 2026-12-18 | §2 |
| D4 | The mode of every take is chosen by `rankAxes` over the allowed, open modes, weighted to the learner's weak mode, with caps. The weekly channel mix (`presentation.ts` `nextChannel` / `weeklyMix`) is deleted into it. | owner; VARIATION-AUDIT P1 | §3 |
| D5 | One renderer per mode, shared by every module: `DrillStaff` / `ScoreView` (staff), `ChordChart` + one label function (symbol), `KeysDiagram` on `KeysPad` (diagram, new, replaces two keyboard components), `EarCard` on the drill take (ear). | owner 2026-12-18 | §6, §7 |
| D6 | Harmony = the voicing from **any** presentation (SPEC-HARMONY-ORDER §8.1 amended). | owner 2026-12-18 | §11 |

## 1. The model

### 1.1 Mode vs content

- **Content** = what the hands must produce: the item (step × key), its notes, its tempo target, its content variation (`:split-`, `:col-`, `:reg-` …, the existing id suffixes). Unchanged by this spec.
- **Mode** = how the content reaches the learner before and during the take. It is **not** an item-id suffix: a diagram take of `k-sharm-72` in E♭ is a take of the same item. Reason: the content is identical, so the frozen pass rule (`PASS_TAKES`, `PASS_DAYS`, `PASS_SHARE`) counts it as is; no new items, no migration of ids, no `variantCells` growth.
- The mode is recorded per take: `TakeRecord.mode` (new, optional; absent = `staff`, today's default) and tallied per item in the existing `ItemState.channels` (§1.2).

### 1.2 One axis with the existing channels (no two layers)

Today three overlapping layers decide what a take shows:
1. `Drill.show: 'staff' | 'chart' | 'none' | 'tab'` set by the generator (`drills/types.ts:622`), branched in `Drills.tsx` `DrillScore`;
2. the channel plan (`channelPlan.ts` `runPresentation`, `presentation.ts` `presentation` / fades `full | rhythm | name | none`, the weekly mix 70/20/10 page / ear / memory);
3. the symbols view (`symbolsView.ts` `isFromSymbols`, `notesShown.ts` Show notes, LH notes → Harmony).

They become one axis:

| Mode | Replaces | Channel recorded (`drills/channel.ts`) |
|---|---|---|
| `staff` | `show:'staff'`, `show:'tab'` (guitar / bass reading), fades `full` and `rhythm` | `page-sight` on the first sight, else `page-known` (unchanged rule, `defaultChannel`) |
| `symbol` | `show:'chart'`, fade `name`, the "concept" channel of SPEC-EAR-AND-READING §1 | `symbol` (**new channel value**; today `name` is wrongly recorded as `unaided`) |
| `diagram` | `DiagramView` uses inside Lesson / Rush only | `diagram` (**new channel value**) |
| `ear` | `show:'none'` + `listen` / `phrase`, the mix's ear draw | `ear-fresh` / `ear-known` (unchanged rule) |
| `memory` | fade `none`, the mix's memory draw | `unaided` |

- `Drill.show` stays only as the **renderer switch** fed by the chosen mode (one field, set by `pickMode`, never by a generator). Generators that set `show` today (`'none'` in the ear families, `'chart'` in from-symbols steps) instead declare `StepDef.modes` (data, §2.2).
- Show notes in a symbol take (`NotesSwitch`) = the learner switched to `staff` for that take: the take is recorded as `staff` (what he read). The owner rule of 2026-12-18 (a Comping / Solo take with LH notes shown counts for the Harmony prerequisite, `notesToHarmony`) becomes one row of the bridge table (§5.2), not a separate rule.
- The fades `full → rhythm` stay inside `staff` (a display gate, owner 2026-12-14; `aboveClosedTempo`). `name` is `symbol`. `none` is `memory`.

## 2. Which modes each sub-area allows (registry, data-driven)

### 2.1 The field

```
SubAreaDef.modes: { allow: Mode[]; home: Mode; rotate: boolean; bridge?: { mode: Mode; to: 'prereq' } }
StepDef.modes?: Mode[]   // a narrowing of the sub-area's allow list, never a widening
```
- `allow`: the modes a take of this sub-area may use and still credit it (§5).
- `home`: the mode the sub-area is about when it is not neutral (Comping: symbol), the default for a new item when the learner has no mode evidence, and the level test's mode when it is not a neutral-probe unit (§9).
- `rotate`: false = the mode is fixed per step (no rotation).
- `bridge`: a mode a take may use that credits another sub-area (§5.2).
- Every course's units carry the field (piano's `SUB_AREAS`, the Ear course's areas, the other courses' areas until their tables land, as in LEVEL-TEST-ADAPTIVE §2.1). The engine never names a sub-area.

### 2.2 Piano data (registry values)

| Sub-area(s) | allow | home | rotate | Notes |
|---|---|---|---|---|
| Technique: `scales`, `arpeggios`, `fingers`, `hands` | staff, diagram, symbol (name), memory | staff | yes | owner: "staff / diagram / name". Diagram only where the line is diagrammable (§7.5). |
| Touch, Time (all) | — | — | — | No own mode: passive measures inside other takes (LEVEL-TEST-ADAPTIVE §3.6). A dedicated take (dynamic contrast, odd meter) shows `staff`, the only mode that writes the marks. `allow: [staff]`, `rotate: false`. |
| Harmony: `build`, `connect` | staff, symbol, diagram, ear | staff | yes | owner: "any". `ear` opens late (§3.2). |
| `comping` | symbol | symbol | no | owner: "symbols in rhythm". `bridge: staff → prereq` (the 12-18 Show-notes rule). The bridge **steps** (HARMONY-ORDER §8.2: each new pattern first read from the staff inside Comping) declare `StepDef.modes: [staff]` and credit themselves (red team #4): `StepDef.modes` may widen to the sub-area's bridge mode for a step marked `bridgeStep: true`, never otherwise. |
| Solo: `bass`, `lhharmony`, `chordmelody` | staff, symbol | per step | no | The LH-FOUNDATIONS ladder already fixes the mode per step (LH alone from the staff, then from symbols); `StepDef.modes` carries it. `bridge: staff → prereq` on from-symbols steps (the 12-18 rule). |
| Solo: `reharm` | staff | staff | no | The melody is read; the chords are the answer. |
| Improv: `vocabulary`, `lines` | as today: per step (`staff` for written licks, `symbol` for lines over changes, `ear` for licks learned by ear) | per step | no | owner: "Improv as today". The improvisation constraints stay the only Improv rotation (`pickVariation share:'improv'`). |
| By ear: `melodic`, `harmonic`, `transpose` | ear | ear | no | The mode is the sub-area. `transpose`: ear source, played in another key. |
| `sing` | ear | ear | no | Credit only (unchanged). |
| `reading` | staff | staff | no | owner. |
| Repertoire: `pieces`, `standards`, `memory` | staff (`memory` for the From-memory run mode) | staff | no | owner. Standards from a lead sheet: `staff` (melody) with chord symbols above (the chart layout); still one mode. |

Other courses (data at build, same field): guitar / bass `staff` includes tab (a reading mode), `diagram` = fretboard (`Neck`) for lines and `ChordBox` for chords; drums `staff` (kit staff) and `ear`, no diagram; voice `staff` and `ear`, no diagram; the Ear course units `ear` only.

## 3. Choosing the mode of a take

### 3.1 The axis in the variation registry

- `VARIATION_AXES` gets one row: `A('presentation', 'presentation', 'Presentation (staff, chord name, keyboard, by ear)', 'אופן ההצגה (חמשה, שם אקורד, מקלדת, בשמיעה)', true)`, new `AxisClass` `'presentation'`. It is the only axis of its class and it **never stacks**: it is chosen separately from the content axis, by its own call.
- **Values:** the take's candidates are `step.modes ?? sub.modes.allow`, filtered by `modeOpen` (§3.2) and by `diagrammable` (§7.5). The home mode (and the only mode of a single-mode step) is never filtered out (red team #3): a step always has a mode.
- **Not a row of `VARIATION_AXES`** (red team #12): adding it there would put it in `BUILT_AXES` and the content-axis consumers. It is a sibling registry entry `PRESENTATION_AXIS` in the same file, with its own type, ranked by the same `rankAxes`.
- **Evidence** for `rankAxes` (`RankEvidence`): `use[m]` = the learner's takes in mode `m` **in this sub-area** over the last `MODE_WINDOW` = 60 takes of the sub-area (**guess**; a window, so an old habit does not dominate); `weak[m]` = the clean share of those takes. `ItemState.channels` is cumulative with no order (`channel.ts:38-44`), so the window needs a new bounded ring per item, `ItemState.modeLog: {m, ok, at}[]` (last `MODE_LOG` = 8, **guess**); the sub-area window is the newest 60 entries over its items. One new function `modeEvidence(items, sub)` in `variationAxes.ts` beside `axisUse` / `axisWeak` (no id suffix to parse).
- **Call:** `pickMode(cands, ev, ctx)` = `drawBest(rankAxes(cands, ev, { axisOf: m => m, markOf: m => m, avoid: [], open: modeOpen, first: ctx.isolation, then: … }), h)`. Default blend (use + share): the weakest and least-used mode leads (the owner's "weighted to weak modes"). The unknown-success prior of `rank.ts` applies unchanged: an untried mode starts at the learner's mean share.
- **Rules around the pick** (all in `pickMode`, nowhere else):
  1. **A content variation keeps the strongest mode.** A take that carries a content variation (any id suffix, an expression, a constraint) uses the learner's strongest open mode of that sub-area. One new demand per take, so a miss is attributable (SPEC-VARIATION-LOAD's count cap counts the mode as an axis only when it is not the strongest).
  2. **A new item starts in the strongest open mode** (the old `presentation()` "new → strong channel" rule). For Harmony the strongest is usually `staff` for a reader and `diagram` for a non-reader; the owner's model "written voicings, exact on the staff" stays the home and the default when nothing is measured.
  3. **Caps:** the weak mode is offered at most `MODE_WEAK_MAX` = 0.5 of a sub-area's takes in a session (**guess**; the old mix moved the weak channel to ~35 %), and the home mode at least 1 in `MODE_HOME_EVERY` = 4 takes of the sub-area (**guess**), so content progress never stalls on a weak channel.
  4. **Tempo climb:** a take above the item's closed tempo (`aboveClosedTempo`) or a tempo-build stage uses the strongest mode (as the fade gate today).
  5. **Isolation take** (§4.2) leads when armed (`first`).
  6. **Forced** (a path step's `STEP_CHANNEL`, an assignment's channel, a level-test probe): wins over the pick. Today `STEP_CHANNEL` is empty by owner decision; the mechanism stays.
- **Display:** the mode is shown by the renderer itself plus one quiet word in the take header ("From the keyboard" / "מהמקלדת"), no chip, no setting. A learner who taps Show notes switches the take to `staff`: the take's mode is `staff` if the notes were visible at **any** moment, count-in included (today's `seenAny`, `notesShown.ts:31`). `showNotesDefault` (`symbolsView.ts:116`, a second default beside the pick) moves into `pickMode` as rule 2's case for a from-symbols step whose Harmony step is not clean.
- **The keyboard guide setting** (red team #6): `pianoView: 'keys' | 'both'` (`drillSettings.ts:29`, `Drills.tsx:460-463`) and `FingerKeys` (`OwnFingering.tsx:88`) light keys during staff takes today: a lit-key guide under every take, chosen by the learner. It is a second diagram layer and it corrupts the staff record (a "staff" take read from lit keys). Default (Q8): the lit-key guide **is** diagram mode; the setting goes; a staff take shows the fingering on the staff and no lit keys; `FingerKeys`' fingering marks move into `KeysDiagram`.

### 3.2 When a mode is open (`modeOpen`)

| Mode | Open when | Why |
|---|---|---|
| `staff` | always (where allowed) | today's default |
| `diagram` | always where allowed and `diagrammable` (§7.5) | neutral |
| `symbol` | the item's chord quality / voicing type / scale name is **taught** and the learner has a clean take of its teaching step (`HARMONY_TEACHES` tag, SPEC-HARMONY-ORDER §2; for Technique the scale's first step) in any mode | a name not yet taught cannot be read; the teaching step itself is learned from staff or diagram |
| `ear` | (a) the **step** is passed in at least one key in another mode **and** (b) the learner's level in the matching by-ear sub-area (`harmonic` for chords, `melodic` for lines) ≥ `EAR_MODE_FROM` = its first level (`harmonic` L3, `melodic` L0) | you can only play back by ear what you can already play; below that the take measures the content, not the ear. The level reads come from the one level reader. |
| `memory` | as today (`memoryPassed`, closed item) | unchanged |

`modeOpen` applies only to the non-home modes of a `rotate: true` sub-area. A single-mode unit (By ear `[ear]`, Comping `[symbol]`, Reading `[staff]`) is always in its mode.

**Memory: one owner** (red team #11). The presentation axis owns "nothing shown" (`memory` = fade `none`). The held `'memory'`-class content rows of `VARIATION_AXES` (`hidden-notes`, `start-degree`, `silent-bar`, `vanishing-click`) are *partial* memory of a shown item; when one is built it becomes a value of this axis (partial staff), not a content suffix. Until then they stay held: no second layer is live.

## 4. Diagnostics: isolating the cause (diagnostic-feedback rule)

### 4.1 The comparison

For each item (step × key), keep the last outcome per mode inside `ISO_WINDOW` = the current session or the last 2 sessions (sessions, never days: `COLD_GAP_H`). After a take, `modeCause(item)`:

| This take | Clean in another mode (same item, in the window) | The one-line cause (missWhy's line, `diagnose/missWhy.ts`) |
|---|---|---|
| `staff` miss | `diagram` or `symbol` clean | "The notes are right from the keyboard — the page is what slowed you. Reading." / "התווים נכונים מהמקלדת — הקריאה היא שהאטה. קריאה." |
| `symbol` miss | `diagram` or `staff` clean | "You play it when you see the notes; from the name it is not there yet." → names the voicing (Harmony knowledge, not reading) |
| `ear` miss | any other mode clean | "You know the voicing; hearing it is the step." → by ear |
| `diagram` miss | `staff` clean | "The keyboard picture is new; the page works for you." (display unfamiliarity: no area is blamed; the diagram's weight in `modeEvidence` is halved for that learner's first `DIAGRAM_NOVICE` = 5 takes, **guess**) |
| miss in every mode tried | — | the ordinary missWhy line (the content is the cause) |

- The cause line replaces nothing: it is appended to the existing one-line verdict as its "Why?" expander (compact-questions-feedback). Never a bare not-yet (owner 12-11): it names measured vs target as today.
- It feeds the debrief engine (unified-debrief) as one finding per session, the most frequent cause.

### 4.2 The isolation take

- After a **miss** (not almost) in `staff` on an item with **no** clean take in a neutral mode in the window, the item's next visit (after at least one other item: interleaved, so it is not an immediate second try) is armed as an isolation take in `diagram` (or `symbol` where diagram is not diagrammable / not allowed), **without** a demonstration. One per item per session (`ISO_MAX` = 1). It is a normal take: graded, credited, counted.
- **Bias guard** (red team #13): a neutral clean after a staff miss is weaker evidence than one before it (a second attempt). The line names Reading as "likely" on one pair and plainly after `ISO_PAIRS` = 2 pairs in the window (**guess**), or at once when the neutral clean came **before** the staff miss.
- Only where the sub-area allows a neutral mode (Technique, Harmony). Reading, Repertoire, Comping never arm one (their mode is the content).

## 5. Credit

### 5.1 The rule (one credit path: `creditOf`)

1. **Content** credits its home sub-area (`STEP_SUB`, the variation axis home `axisVariantHome`) when the take's mode is in `step.modes ?? sub.modes.allow` (the step's list, red team #8). A take in a bridge mode (§5.2) gives its own step **no** content credit; it credits the bridge target only. Same verdict, same frozen pass rule, same XP per take type (one XP table, owner 12-18). Mode never changes the clean threshold.
2. **Reading evidence** (red team #1: as the code stands, `defaultChannel` gives `page-sight` only to the reading families and salted specs, and a first-contact take's `fresh-attempt` *replaces* the content `drill-pass`, `credit.ts:110-113`, so "content + Reading" cannot come from the role). Rule: a new **secondary** credit `reading-cell` (like `time-cell`: no exercise, not a content credit) on a `staff` take that is the learner's **first take of that item in that key** with no demo, no Listen, no Show me, no earlier take in another mode (the looked mark). Its tier = `readingTierOfDrill` (the existing reading tier of the material). A known item gives Reading nothing (SPEC-EAR-AND-READING §1), so memory cannot farm it. Because it moves the Reading level, it is an owner question (Q9); until approved, staff takes feed Reading only as mode evidence and diagnostics.
3. **By-ear evidence** (red team #2): ear mode opens after the **step** is passed in some key (§3.2), so the item (step × key) of an ear take may be unplayed. Fresh = the learner's first take of that item (step × key) in any mode, not shown this session: recorded `ear-fresh`, and it gives a secondary `byear-cell` (the by-ear twin of `reading-cell`; the content credit stays the content's). Every other ear take is `ear-known`: practice and mode evidence, no by-ear level evidence. Same owner question (Q9).
4. **Diagram** is neutral: content credit only.
5. **Symbol:** content credit only. (Knowing a voicing from its name is Harmony content; it has no area of its own.)
6. A level test take (`role: 'test'`) writes no credit (unchanged); its mode is recorded for §9.

### 5.2 The bridge table (data)

| Sub-area | Bridge mode | Credits | Source |
|---|---|---|---|
| `comping` | `staff` (Show notes, or the bridge step) | the step's Harmony prerequisite (`harmonyItemOf`) | owner 2026-12-18 (a) |
| Solo from-symbols steps | `staff` (LH notes shown) | the Harmony prerequisite | owner 2026-12-18 (a) |

`notesToHarmony` / `harmonyItemOf` stay as the implementation of the bridge (they already compute it); `notesToHarmony` reads `take.mode === 'staff'` instead of its own `seenAny` flag. One rule, one place.

## 6. Rendering: one shared renderer per mode

| Mode | Renderer (one) | Used by every module through | Today's duplicates to delete / merge |
|---|---|---|---|
| `staff` | `DrillStaff` (`DrillTake.tsx`) for drill items; `ScoreView` for pieces and lead sheets; `VoiceLeadScore` for voice-led cycles (`goal.vl`, e.g. `k-vl-5`). All draw on `NoteStaff`. | `DrillScore` (Drills.tsx), TakeShell games that show notes | — (entry points for content kinds, one note engine) |
| `symbol` | `ChordChart` / `ChordSymbol` (`ChordChart.tsx`) + **one** label function `chordLabel(sym, voicing?, ext)` in `chartCells.ts` (the voicing name from `classifyVoicing`'s type, the Extensions switch `extName`, the Hebrew short form "סול 7" on the take, the full name only on choice buttons: owner 12-18 (7)) | the same `DrillScore` branch | four private `chordName` functions (`songbook.ts:139`, `drills/bass.ts:252`, `chordTrack.ts:54`, `instGames.ts`) → `chordLabel`; `SymbolsScore` (Drills.tsx ~505) and `ChartView` merge into one symbol view |
| `diagram` | `KeysDiagram` (new, `src/ui/KeysDiagram.tsx`) built on `KeysPad` (`Instrument.tsx`); guitar / bass through `DiagramView` (`Neck`, `ChordBox`) with the same step strip (§7) | the same `DrillScore` branch; `DiagramView kind:'keys'` renders through `KeysDiagram` | `bits.tsx` `Keyboard` and `Instrument.tsx` `KeysPad` are two keyboards today: `Keyboard` (live strip with `aid`) folds into `KeysPad` (add `live`); one keyboard component remains |
| `ear` | `EarCard` (`DrillTake.tsx`) inside the ordinary `DrillTake` | the same `DrillScore` branch | the ear-only take path for drill items is the drill take (TakeShell games keep their shell; their grading is already the shared one) |

- `DrillScore` decides **which mode** only from the take's mode (set by `pickMode`); inside a mode it may still branch on content kind (drums kit staff, `VoiceLeadScore`, improv rule charts, the trade model, sung items, `guitarView`) — those are renderer details, not modes (red team #10).
- **Inventory** (build step 2): `show: 'none' | 'chart' | 'tab' | 'staff'` literals appear ≈ 122 times in 35 files (generators, `MySong.tsx`, `TranscribeCoach.tsx`, `rudimentRush.ts`, `drumGames.ts` …). Each becomes `StepDef.modes` data or a renderer detail; PM2 lists the survivors with a reason.
- Legends: each renderer carries its own legend component (`ScoreLegend`, `ChartLegend`, a new `DiagramLegend`), shown by the existing legend rule (every set of marks has a legend).

## 7. The keyboard diagram: a timeline on a static instrument (owner point 2026-12-18)

The staff and the chord chart carry time from left to right. A keyboard does not: it is a place, not a time line. Showing one chord is easy; showing a **sequence** (a line, an arpeggio, a progression in rhythm) is the design problem.

### 7.1 Patterns in existing tools (patterns only; no product's look is copied)

| Pattern | How it shows time | Strength | Weakness |
|---|---|---|---|
| **Falling-notes roll** (bars fall toward the keys, length = duration) | vertical time axis above the keyboard | exact rhythm and duration, reads well for lines | needs height (fights "one screen" at 390 px under a header); dense chords become a wall; trains watching, not knowing; a second notation |
| **Lit-key guide** (the keys to press light, the light waits or moves on) | the light changes in time | simplest; no reading | shows only *now*: no preparation for the next chord, so voice leading is invisible |
| **Current + next marks** (current keys solid, next ghosted) | two states on one keyboard | prepares the hand; voice leading visible (common tones solid in both) | rhythm only through the cue; a fast line flickers |
| **Step strip** (a row of small cells, one per chord / group, under the keyboard; the current cell highlighted) | a horizontal sequence like a chart | shows the whole progression and where you are; same reading direction as the chart | cells are small; needs a cell format |
| **Numbered key order** (numbers on the keys: 1, 2, 3 …) | the order on the keys | good for a broken chord / arpeggio inside one hand position | breaks for runs longer than one position; no rhythm |

### 7.2 The owner's flow (evaluated: adopted)

1. **Demonstration first:** the sequence sounds once at the take tempo while the marks move through it on the keyboard (each chord's keys lit on its onset, released on its end). This is the diagram's counterpart of the staff's playhead (staff-playhead rule: driven by the real onsets).
2. **Count-in** (timing-cue rule: count-in + click + visual now-cue).
3. **The take:** the marks advance with the click: the **current** chord / note group solid, the **next** ghosted (outline), and a **now-cue** pulse on the beat. Common tones of current and next show as solid with an outline (they stay). The learner's own keys show live (correct = the current mark fills, wrong = a small red dot: the existing `KeysPad` tones).
4. **Hands-free:** the next take starts by itself (hands-free practice rule); a demonstration plays only on the item's first diagram take in a session or after a miss.

Evaluation: the flow keeps the take untouched (same grader, same tempo, same count-in); the demonstration is a Listen, so the next take is never `ear-fresh`/sight (the looked mark, `defaultChannel`), which is right — a diagram take is neutral, not a fresh-channel take.

### 7.3 Three layouts compared (all on `KeysDiagram`)

- **A. Keyboard + falling roll strip** (a short roll, 2 beats of look-ahead, above the keys).
- **B. Keyboard with current + next marks + a step strip** (cells below the keys, one per chord or per note group, the current one highlighted; the owner's flow).
- **C. Keyboard with numbered order** (the whole group's keys numbered 1…n; current number pulses).

| Material | A roll | B current/next + strip | C numbered |
|---|---|---|---|
| Single chord (block) | fine, but the roll adds nothing | **best**: one solid set, strip of one cell hidden | fine |
| Broken chord / arpeggio (one position) | good (order + rhythm) | good: the group's keys ghosted, the current key solid, cell = the group | **best for order**, no rhythm |
| Scale run (crosses positions) | good up to ~4 notes/s | acceptable: current note solid, next 2 ghosted; strip cell = one beat | breaks (numbers past one position, thumb crossings unclear) |
| ii–V–I in rhythm | readable, tall | **best**: strip = the chart's bars; voice leading visible (common tones) | n/a |
| 2-hand voicing | crowded (two hands' bars mix) | **best**: LH marks one tone, RH another (the hand colours of the staff), one solid set | crowded |
| One screen at 390 px | roll + 2-octave keyboard + header ≈ over the fold in landscape-less portrait; fails "an exercise fits one screen" for 4-octave material | keyboard (2 octaves, ~110 px) + strip (~44 px) fits with the take header and feedback | fits |
| New notation to learn | yes (a second notation) | no: marks + the chart's cell order | small |

**Recommendation: B**, with C's numbers as an option *inside* B for a broken-chord group (a cell of an arpeggio shows its keys numbered). One component, `KeysDiagram`, with props `{ steps: DiagramStep[]; at: number; next: boolean; numbers?: boolean; hands: boolean; range: [lo, hi]; live }`, where `DiagramStep = { notes: {m, hand}[]; beats: number; label?: string }` is derived from the drill's notes by one pure function `diagramSteps(drill)` (onset groups; a chord = one step; a line = one step per beat). Option A is not built (a second notation, and it fails one screen).

- **Range:** the keyboard shows the item's span rounded out to whole octaves, at most 3 octaves at 390 px (keys ≥ 10 px wide); an item spanning more is not diagrammable (§7.5).
- **Strip:** 4–5 cells visible at 390 px (≈ 72 px each; 8 at 1280), the current one centred; the cell shows the short chord label (from `chordLabel`, e.g. "C♯m7♭5") only if the symbol mode is open for the learner, else the step number; the voicing name ("rootless B") goes once in the take header, never in a cell (text fits its button).
- **Untimed (rubato) stage** (red team #14): the marks advance when the current chord / note is played correctly (wait mode), no click, no now-cue; the `DIAG_MAX_NPS` rule does not apply to untimed takes. No list inside a `<bdi>`; each label its own isolate (Hebrew rules).
- **Legend (`DiagramLegend`):** solid = play now; outline = next; solid + outline = keep (common tone); left-hand tone / right-hand tone; red dot = a wrong key; pulse = the beat. Hebrew and English, as every legend.

### 7.4 Guitar and bass

The same step strip and current/next rule on `DiagramView` (`Neck` for lines and voicings across the neck, `ChordBox` for a chord grip with the next box ghosted beside it). Data only; no second sequence logic (`diagramSteps` is instrument-free, the instrument view maps pitch to place).

### 7.5 When diagram mode is NOT offered (`diagrammable`)

Diagram is offered only where it is easier to read than the staff; otherwise the neutral mode falls back to `symbol` (chord symbol + voicing name, or the scale name).

| Not diagrammable | Rule (data constants, **guess**, calibrated by the mockup review and the calibration accounts) |
|---|---|
| Fast lines | more than `DIAG_MAX_NPS` = 4 note groups per second at the take tempo |
| Wide span | more than 3 octaves (`DIAG_MAX_OCT`) |
| Long through-composed material | more than `DIAG_MAX_STEPS` = 32 steps without repetition (pieces, reading passages: they are staff-only anyway) |
| Rhythm content | an item whose subject is rhythm (Time dedicated takes, comp rhythms): the cue cannot show syncopation clearly |
| Mic input with no pitch display | never: the diagram is a display; input does not matter |

A diagram take above `DIAG_MAX_NPS` because of a tempo climb switches to the strongest other mode (rule 4 of §3.1 covers it).

## 8. The ear mode flow

1. **Prompt:** the item's notes are played at the take tempo through the same audio path as Listen (`piano.play` / `playTimeline`), in the key the engine drew (§5.1 item 3). For a progression, the whole progression; for a voicing, the chord block then arpeggiated once bottom-up (so each voice is audible), then the block again. **guess**, mockup-reviewed with the owner.
2. **Hear again:** up to `EAR_REPLAYS` = 2 more plays before the count-in (**guess**); a replay after the take starts voids the take as practice (as Listen today).
3. **First note given?** No for Harmony (the voicing is the answer); for Technique and lines, the starting note is named (melodic by-ear rule, AUDIT-BY-EAR).
4. **Count-in** and click (timing-cue rule), **the take** on the ordinary drill take path (`DrillTake`, `EarCard` on screen: the strip shows only the step count and the now-cue, no notes).
5. **Grading:** the same grader as every take of the item (`verdictOf`, the frozen thresholds): exact notes for a written voicing. Octave equivalence is **not** added (the voicing is the content). Rubato items stay untimed.
6. **After the take:** the notes are revealed on the staff (the same reveal as `EarCard` today), the cause line of §4 when it applies.

## 9. Level-test use

- **Reading and the by-ear units** are tested early: they are the two channels that decide the neutral mode of everything else. Order (amends LEVEL-TEST-ADAPTIVE §2.2 ties only; hard edges still win): after the first Technique unit (the warm-in), `reading`, then `melodic` / `harmonic` (when in reach), then the rest in the existing order.
- **Neutral probe mode (decided):**
  - Units whose `home` is the mode itself (`reading` staff, the by-ear units ear, `comping` symbol, Solo from-symbols steps symbol, Repertoire not tested) probe in their home mode.
  - **Technique, Harmony, Solo LH-alone:** probe in `diagram` where diagrammable; else `symbol`.
  - **Harmony from L2 up** (where voicing names are taught, the `HARMONY_TEACHES` quality and voicing tags): probe in `symbol` (chord symbol + voicing name); **a symbol miss is re-probed once in `diagram`** at the same difficulty: clean there → the probe counts as **clean** for the bracket (D6: practice passes Harmony from any mode, so the test must not place lower; red team #7), and the result carries the note "plays it from the keyboard; from the name it is still new", which also arms symbol takes first in practice.
  - Why not "symbol for those who know names, else diagram" by self-report: the self-report is unmeasured; the taught-tag rule plus one diagram re-probe measures it in one extra take at most per unit.
- **Reading as a cause:** a learner with a low Reading result is not probed in `staff` in units that have a neutral mode (the test would measure reading twice). Units whose only mode is staff (`reharm`) keep staff (it is their home).
- The test takes record their mode; the "unconfirmed steps" rule (LEVEL-TEST-ADAPTIVE §6.6) is unchanged: confirmation takes use `pickMode` like any take.
- **Time estimate impact:** + at most 1 take per Harmony unit (the re-probe) ≈ + 2 takes, ≈ + 1 min on the piano estimate (§5.3 of LEVEL-TEST-ADAPTIVE); the diagram demonstration plays once per unit (≈ + 5 s per unit).

## 10. Measure (the spec-check measurement items)

1. **Evidence unit:** unchanged: a take of an item (step × key); the mode is an attribute. Clean = the frozen per-level thresholds, identical in every mode.
2. **Pass rule:** unchanged and frozen (`PASS_TAKES`, `PASS_DAYS` counted as sessions, `PASS_SHARE`, cross-key retention, H8). What changes: takes in any **allowed** mode count (owner 2026-12-18, D6). No per-mode quota in the pass (Q2).
3. **Memory vs skill:** a repeated item in `staff` is `page-known` (no Reading credit); in `ear` it is `ear-known` (no by-ear level evidence); the content credit's freshness is unchanged (SPEC-AREA-MEASURE §1.2).
4. **Tier and level:** `creditOf`, `axisRankStageA`, `promote()` only. Mode adds no scorer; `modeEvidence` feeds selection and diagnostics only.
5. **Ready → round → level:** unchanged. A promotion round's takes use the learner's strongest open mode (rule 1's logic: a round measures content); **Q4** asks whether a round must contain one non-strongest-mode take.
6. **Challenge rises:** the weak mode is the extra challenge for a learner whose content level is stuck in display (challenge-rises-without-rank).

## 11. Changes to SPEC-HARMONY-ORDER (amendment)

- **D6 / §8.1:** "Harmony is measured as written voicing progressions from the staff" → "Harmony is measured as voicing progressions **from any presentation** (staff, chord symbol + voicing name, keyboard diagram, by ear; SPEC-PRESENTATION-MODES). The written voicing is the content: exact notes in every mode." The rhythm ladder, struck-together window, change on time and pass are unchanged.
- **§9 Variation:** the table gains the row `presentation | staff, symbol, diagram, ear (open per §3.2) | new axis, chosen apart from the content axes`.
- **§7:** Comping's bridge (staff with a passed voicing, then symbols) is the `bridge` row of §5.2.
- No step moves; no id changes.

## 12. Sweep tests (for the build; none in this commit)

| Id | Test | File |
|---|---|---|
| PM1 | Every take of every module is given its mode by `pickMode` (instrumented runs of key session, by topic, workout blocks, licks, piece coach, level test, rounds, games that show notes): no take reaches `DrillScore` with a mode `pickMode` did not return | `tests/presentationModes.test.ts` (new) |
| PM2 | No module hard-codes a mode: grep guard — no `show:` literal outside `pickMode`/the renderer switch; no generator writes `show`; no `isFromSymbols` branch in UI decides a renderer | same |
| PM3 | Every unit of every course has a `modes` row; `home ∈ allow`; `StepDef.modes ⊆ allow`; Reading and Repertoire `allow = [staff]` (+memory); Comping `[symbol]` | same |
| PM4 | Credit: a clean take of a Harmony item in each allowed mode writes one content credit on its home sub-area; `page-sight` staff adds Reading `fresh-attempt`; `ear-fresh` adds by-ear; `diagram`/`symbol` add nothing else; a Comping staff take credits the Harmony prerequisite only | same, through the real `creditOf` |
| PM5 | Rotation: over 200 simulated takes the weakest open mode gets the most takes, the weak share ≤ `MODE_WEAK_MAX`, home ≥ 1 in `MODE_HOME_EVERY`, no mode above its open rule (ear before the item is passed → never) | same, through the real `rankAxes` |
| PM6 | Isolation: staff miss → next take of the item is diagram (or symbol); cause line names Reading only when another mode was clean in the window | same |
| PM7 | `diagrammable`: every catalogue item above `DIAG_MAX_NPS` / `DIAG_MAX_OCT` never gets `diagram`; `diagramSteps` of every Harmony and Technique generator fits ≤ 3 octaves or is excluded | same |
| PM8 | No two layers: `nextChannel`, `weeklyMix`, `targetMix`, `mixForWeek`, the stored mix and `Keyboard` (bits.tsx) are gone; the four private `chordName`s are gone | same (grep guard) |
| PM9 | Tests reference the constants (`MODE_WINDOW`, `MODE_WEAK_MAX`, `MODE_HOME_EVERY`, `DIAG_MAX_NPS`, `EAR_REPLAYS`, `ISO_MAX`), never their values | review rule |

Agents run only these files, in UTC and local time.

## 13. Migration

- **Ids:** none change (the mode is not an id part). Stored takes have no `mode`: read as `staff`, except items whose stored channel is `ear-*` (read as `ear`) or `unaided` (read as `memory`). No data migration; a read-time default.
- **Channels:** two values added (`symbol`, `diagram`). Old `unaided` takes that were really fade `name` cannot be told apart: they stay `memory` (history only, no level depends on `unaided` except `memoryPassed`, which is conservative).
- **The weekly mix** (`StoredMix` in settings) is dropped on read; the profile (`profileOf`) stays, as the strong-channel prior for a learner with no mode evidence.
- **`Drill.show` in generators:** replaced by `StepDef.modes` data in the same commit (no dual path).
- **The owner** (the only user, memory no-active-users): his Harmony takes so far are all staff; nothing he has passed changes; diagram and symbol takes start appearing in Harmony and Technique.

## 14. Build steps

1. **Mockup** `docs/mock-presentation-modes.html` (Hebrew and English, 390 px and 1280 px, long real-like data): one Harmony item (ii–V–I in E♭, rootless A, half notes) in the four modes; the diagram layout B with its demonstration state, the take state (current solid, next ghosted, common tones, now-cue), a 2-hand voicing, an arpeggio with numbers, and the "not diagrammable" fallback; the ear card; the cause line after a staff miss; the legends; the take-header word. Every difference from today's screens listed. Owner approval before step 2.
2. Registry `modes` + `StepDef.modes` data; `modeOpen`, `diagrammable`, `modeEvidence`, `pickMode` (pure, with PM3, PM5, PM7).
3. Channels `symbol` / `diagram`; `TakeRecord.mode`; `creditOf` and the bridge (PM4); delete the weekly mix (PM8).
4. Renderers: `chordLabel`, the merged symbol view, `KeysDiagram` + `diagramSteps` + `DiagramLegend`, `Keyboard` → `KeysPad`; `DrillScore` switch on mode only (PM1, PM2).
5. Ear flow (§8) on `DrillTake`; isolation and cause lines (PM6).
6. Level test probe modes (§9) inside the LEVEL-TEST-ADAPTIVE build (one engine).
7. Screenshots (Hebrew + English, 390 + 1280) reviewed critically; the definition of done.

## 15. Open questions (recommended defaults)

| # | Question | Default |
|---|---|---|
| Q1 | Memory (nothing shown) as a fifth value of the same axis? | Yes: it already exists (fade `none`); keeping it outside would be a second layer. |
| Q2 | Must a Harmony pass include a take in a mode other than the learner's strongest? | No: pass rules are frozen; rotation already spreads the modes (rule 3). Revisit with data. |
| Q3 | Level-test neutral mode: diagram below Harmony L2, symbol + voicing name from L2 with one diagram re-probe on a symbol miss (§9)? | Yes. |
| Q4 | A promotion round: one take in a non-strongest mode? | No (frozen); the round uses `pickMode` with the content-variation rule (strongest mode). |
| Q5 | Diagram layout B (current + next marks + step strip, the owner's demonstration-then-advance flow), C's numbers inside arpeggio cells, no falling roll? | Yes (§7.3). |
| Q6 | `DIAG_MAX_NPS` = 4 note groups per second as the diagram's ceiling (above it the neutral mode is the name)? | Yes, **guess**, set at the mockup review. |
| Q7 | Ear mode in Harmony: chord played block, arpeggiated, block; up to 2 replays; no octave leniency? | Yes, **guess**; check on the owner's first week of ear takes. |
| Q8 | The "keys / both" keyboard-guide setting and `FingerKeys` lit keys under staff takes: fold into diagram mode and remove the setting? | Yes (one keyboard layer; a staff take is then really read). |
| Q9 | Staff and ear takes of non-reading items feed the Reading and By-ear **levels** through new secondary cells (`reading-cell`, `byear-cell`) on the first take of an item in a key? This moves levels, so it needs your OK. | Yes, at the material's reading tier / the by-ear tier, first take per item and key only. Until then: mode evidence and diagnostics only. |

## 16. spec-check checklist (`.claude/skills/spec-check`)

**Step 0 (resolution gate):** `churn.py 7` → "diminishing returns" on the re-opened pass rules. This spec changes no pass rule, threshold or sim target: the pass counts the same takes at the same thresholds; selection and display only. Learner delta: Harmony and Technique sessions get ≈ 1 in 3 takes in a non-staff mode; no extra takes to pass (a non-reader passes Harmony sooner, because the reading load leaves the content measure — that is the intent, D6). Cost: 2 build agents, ≈ 6–8 h, ≈ 6 test files (PM1–PM8 in one new file, credit, channel, levelTest, variationRank, drills renderer tests). Safety net: spaced review and the promotion round.

| # | Item | Answer |
|---|---|---|
| 1 | Evidence unit / clean | §10.1: unchanged per level; identical in every mode. |
| 2 | Pass rule | §10.2: frozen; sessions, not days. |
| 3 | Memory vs skill | §5.1, §10.3: Reading only at first sight; by-ear only `ear-fresh` with an engine-drawn key; content freshness unchanged. |
| 4 | One engine | `creditOf` / `promote()`; `rankAxes` for selection; no second scorer (§3.1). |
| 5 | Ready → round → level | unchanged; Q4. |
| 6 | Challenge rises | §10.6. |
| 7 | Courses | piano (full); guitar / bass (fretboard / chord box diagram, tab = staff); drums (staff, ear; no diagram); voice (staff, ear); Ear course (ear only). Data per course, §2.2. |
| 8 | Modules | table below. |
| 9 | Inputs | MIDI and mic: the mode is display; grading unchanged. A mic learner's ear takes are graded like his other takes. Touch on mic stays "not measured". |
| 10 | Beginner day 1 | No mode evidence → the strongest prior from the course-start self-rating (`profileOf`), staff for a reader, diagram for a non-reader; nothing empty, no zeros. Ear and symbol closed (not yet taught / passed). |
| 11 | Returner 2 weeks / 3 months | Mode evidence is a window of takes, not days: unchanged on return; the warm-up (SPEC-WARMUP) runs in the strongest mode (rule 4). |
| 12 | Strong player placed high | Placed steps are unconfirmed (LEVEL-TEST-ADAPTIVE §6.6): `symbol` opens for a placed level's taught names (a placement counts as the teaching step passed); `ear` needs the item passed or placed. |
| 13 | Teacher view | The class view shows per-student mode shares per sub-area (one line, "staff 60 % · keyboard 30 % · ear 10 %") and the most frequent cause line; a teacher assignment may force a mode (`force`). |
| 14 | Offline / reload / device | The chosen mode is part of the take state that is already resumed (never-lose-progress); `pickMode` is deterministic for (item, session, take index). |
| 15 | Gaming | Farming Reading with known staff items: blocked (`page-known`). Farming by ear: `ear-known` gives nothing; key drawn. Avoiding the weak mode: the learner cannot choose; Show notes is recorded as staff. Diagram as an easy pass: allowed by owner rule D6 (the content is the same notes at the same tempo). |
| 16 | Wrongly held back | A weak channel cannot block content: home ≥ 1 in 4, weak ≤ 0.5, content variation and tempo climb in the strongest mode; diagram novelty discounted (§4.1). |
| 17 | Constants | `MODE_LOG` 8, `ISO_PAIRS` 2, `MODE_WINDOW` 60, `MODE_WEAK_MAX` 0.5, `MODE_HOME_EVERY` 4, `ISO_MAX` 1, `DIAGRAM_NOVICE` 5, `DIAG_MAX_NPS` 4, `DIAG_MAX_OCT` 3, `DIAG_MAX_STEPS` 32, `EAR_REPLAYS` 2: all **guess**; calibration: the two calibration accounts' mode shares and clean shares after 2 weeks, then the resolution gate. `EAR_MODE_FROM` = the by-ear sub-areas' registry first levels (owner-set). |
| 18–19a | Display | Build step 1 mockup + step 7 screenshots (Hebrew + English, 390 / 1280 / 320 for the strip), long labels ("C♯m7♭5 · rootless B"), no mid-word breaks; the exercise fits one screen (§7.3). |
| 20 | No two layers | Deleted: weekly mix (`nextChannel`, `weeklyMix`, `targetMix`, `mixForWeek`, `mixReason`, StoredMix), generator `show` literals, `bits.tsx Keyboard`, four `chordName`s, `SymbolsScore`/`ChartView` split, `notesToHarmony`'s own flag (PM8). |
| 21 | Amendments | §18. |
| 22 | Owner principles | one engine per concern; build from the mockup; fits one screen; timing cue always (§7.2); staff playhead by real onsets (the demonstration); legend for every mark set; text fits buttons; Hebrew short chord names (12-18 (7)); diagnostic feedback (§4); never a bare not-yet; Harmony LH-notes rule (§5.2); pass rule frozen; hands-free. |

**Module × area** (mode rotation: R = rotated by `pickMode`; F = fixed by data; — = the module does not serve the area):

| Module | Technique | Harmony | Comping | Solo | Improv | By ear | Reading | Repertoire |
|---|---|---|---|---|---|---|---|---|
| Key session | R | R | F symbol | F per step | F | F ear | F staff | — (out, owner 12-18) |
| By topic | R | R | F | F | F | F | F | — |
| Daily workout blocks | R | R | F | F | F | F | F | F staff |
| Licks | — | — | — | — | F | — | — | — |
| Piece coach / Encore / My song | — | — | — | — | — | — | — | F staff |
| Level test | §9 | §9 | home | home | home | home | home | not tested |
| Promotion rounds | strongest | strongest | F | F | F | F | F | — |
| Games (take path) | R where the game shows notes | R | F | — | — | F | — | — |

## 17. Red team (round 1, fresh context) and self-review

Self-review (S) and the fresh-context red team (R, round 1: 7 blockers, 8 minor; all folded into the sections above). Round 2 not needed for the owner draft: no blocker is left open; the remaining risk is the build inventory (#10).

| # | Finding | Fix |
|---|---|---|
| S1 | A mode as an id suffix (like `:split-`) would make diagram takes separate items that never pass the base. | Mode is a take attribute (§1.1). |
| S2 | The weekly channel mix and the fades already decide what is shown: a second layer. | Folded into the one axis (§1.2), deleted (PM8). |
| S3 | Staff takes of known Harmony items would farm Reading. | Reading only on `page-sight` (§5.1). |
| S4 | Ear takes of an item just played from the staff are memory. | Fresh only when not shown this session and key drawn (§5.1). |
| S5 | A learner weak at ear could be served ear forever and stall. | Caps and the "ear opens after the item is passed" rule (§3.1–3.2). |
| S6 | A diagram miss blamed on the content when the display is new. | Diagram novice discount and its own cause line (§4.1). |

| R1 | Reading credit from staff takes cannot fire (`defaultChannel`), and a first-contact role replaces the content credit (`credit.ts:110-113`). | Secondary `reading-cell` on the first take per item × key; owner Q9 (§5.1). |
| R2 | Ear opens after the item is passed, so no ear take could be fresh. | Ear opens by the step passed in one key; fresh = the item's first take (§3.2, §5.1). |
| R3 | `modeOpen` left single-mode units with no mode. | Home never filtered (§3.1, §3.2). |
| R4 | Comping's staff bridge steps could never pass. | `bridgeStep` widening (§2.2). |
| R5 | `channels` tallies have no order: no window. | `ItemState.modeLog` ring (§3.1). |
| R6 | `pianoView` / `FingerKeys` light keys under staff takes: a third keyboard, a learner-chosen guide. | Folded into diagram; Q8 (§3.1). |
| R7 | A symbol miss counted "almost" in the test placed below practice's rule. | Diagram clean = clean; note only (§9). |
| R8 | Solo LH-notes takes double-credited. | Step list; bridge takes credit only the bridge target (§5.1). |
| R9 | Notes shown mid-take; `showNotesDefault` a second default. | `seenAny` → staff; default into `pickMode` (§3.1). |
| R10 | `DrillScore` branches on more than the mode; 122 `show:` literals. | Mode vs renderer detail; inventory (§6). |
| R11 | Memory had two owners. | One owner (§3.2). |
| R12 | A `VARIATION_AXES` row would enter `BUILT_AXES`. | Sibling `PRESENTATION_AXIS` (§3.1). |
| R13 | Isolation take biased (second try, after a demo). | Interleaved, no demo, "likely" until 2 pairs (§4.2). |
| R14 | Rubato stage in diagram undefined. | Wait-mode advance (§7.3). |
| R15 | Rounds rule contradiction; reharm untestable for low readers; 8 cells too narrow. | Strongest mode in rounds; reharm keeps staff; 4–5 cells (§10, §9, §7.3). |

## 18. Amendments to other specs

- **SPEC-HARMONY-ORDER v0.2:** D6, §8.1, §9, §7 as in §11.
- **SPEC-LEVEL-TEST-ADAPTIVE v0.4:** §2.2 ties (Reading and by ear early), §3.5 anchors probe in the unit's probe mode (§9), §5.3 + ≈ 1 min.
- **SPEC-EAR-AND-READING:** §1 channels gain `symbol` (its "concept" row) and `diagram`; the weekly mix (§8) superseded by `pickMode`.
- **SPEC-LH-FOUNDATIONS v0.2:** the M3 bridge and the Show-notes rule are the bridge row (§5.2); the per-step ladder modes become `StepDef.modes`.
- **SPEC-VARIATION-LOAD:** the presentation axis counts toward the count cap only when not the strongest mode (§3.1 rule 1).
- **SPECS-INDEX:** this row (draft).

## Owner decisions 2026-12-18

1. Q8 approved: the keyboard-under-staff setting becomes diagram mode and the setting is removed.
2. Q9 approved: staff and ear takes feed Reading and By-ear evidence on the first take of an item in a key only.
3. Q1-Q7 approved per defaults.
4. The keyboard diagram is NOT a trained mode. The weak-mode lean in rankAxes applies only to staff (reading) and by ear; chord symbol + voicing name rotates normally; the diagram never enters the rotation as a weakness to train, even when a learner is weak at it. The diagram is a support mode only: offered when both reading and by-ear are weak for that sub-area (and as the neutral level-test mode where the spec says so).
5. The diagram fades out at higher levels: from a level threshold per sub-area (recommended Level 4; Level 3 for Technique) it is no longer offered in practice; the level test's neutral mode above that threshold is chord symbol + voicing name (or staff for Technique). Sweep test: no diagram take is chosen as a weak-mode pick, and none at or above the threshold.


## Owner decisions 2026-12-17 (evening): fresh-only channel evidence, mode by strongest channel (practice and test)

Supersedes Q9 and the parts of §5.1, §9 and §10.3 that conflict.

1. **Reading and By-ear levels come only from unseen, unnamed material.**
   - Reading: a new piece, or a passage generated on the spot, at first sight.
   - By-ear: generated melodies, progressions, chords and rhythms to identify or play back.
   - A structured exercise with a name or instruction (e.g. "C major scale", "rootless A") never moves the Reading or By-ear level in any mode, even on its first take in a key. Theory knowledge can stand in for reading or hearing there.
   - `reading-cell` and `byear-cell` are dropped.
2. **Structured exercises in staff or ear mode** are practice in that mode. They feed `modeEvidence` (rotation and the weak-mode lean) and nothing else.
3. **Diagnostics:** "reading is the likely cause" uses the measured Reading level, not staff/neutral pairs of structured takes.
4. **Mode choice is the same rule in practice and in the level test:**
   - The Reading and By-ear levels are measured first (the test opens with them when unknown; skipped when known).
   - Each unit is then presented in the learner's strongest fitting channel:
     - staff when the Reading level ≥ the unit's level;
     - else ear when By-ear is clearly stronger and the item is short enough to take in by ear;
     - else the neutral mode (diagram where it applies, else symbol).
   - This replaces "neutral probe for everyone" in §9.
   - The weak-mode lean still rotates practice toward the weaker channel.


## Owner decisions 2026-12-17 (late): diagram default only to Level 1; level-gap weight in the variation engine

1. **Keyboard diagram.**
   - Levels 0–1 (Technique the same): the default practice display for a learner who cannot read yet.
   - From Level 2 it is never a rotated practice mode; it is only support on request ("show me on the keyboard").
   - A weak reader gets staff takes in practice often enough to improve.
   - Level test: the diagram stays a neutral probe mode up to Level 3, so a weak reader is not placed low in Harmony for reading alone. The result notes that Reading is behind.
   - Source: ABRSM (from Grade 1) and RCM (from Level 1) examine sight reading at every grade, cumulatively. Reading is expected from the start.
   - Supersedes decision 5 of 2026-12-18 (fade at Level 4 / Technique 3).
2. **Level-gap weight (variation engine, `rankAxes`, every area and sub-area, not only Reading).**
   - New term: the gap between an area's or sub-area's level and the learner's weighted level in the other areas.
   - The weight grows with the gap.
   - Capped at about one third of a session.
   - Target profile: even. Exams test every component at the same grade.
   - Applies in practice, the daily workout and by-key / by-topic runs.

## Owner decision 2026-12-21 (the bare name)

- A presentation without the notation (the name of an item with no chart, memory) is only for an item already played clean from the notation (`takeMode.ts` `playedFromNotation`); a first meeting is the staff. Every such view has Show notes, and a peek makes the take a staff take. The level test follows the same rule (SPEC-LEVEL-TEST-ADAPTIVE v0.5 A-LTA-2..4).

## Owner decision 2026-12-18 (morning)

- The mockup `docs/mock-presentation-modes.html` is approved. Build step 2 (renderers) may start.
- Symbol-miss re-probe (owner 2026-12-18, replaces the §9 diagram re-probe): at every level, a Harmony symbol miss in the level test gets one re-probe take on the staff (the voicing written out). Exception: the learner's Reading level is 2 or more levels below the item's level; then the re-probe is in the diagram up to Level 3, and there is none from Level 4. The miss stays a miss either way; the re-probe only names the cause (name vs playing) for the diagnostics and the variation engine. Not built yet.
