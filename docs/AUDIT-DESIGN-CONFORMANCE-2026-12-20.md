# Design conformance audit, 2026-12-20

Read-only, static analysis (grep and scripts over `src/` and `tests/`, branch redesign-v2, HEAD 7ed409b8f). No screenshots were taken. Counts are from scripts; "legacy" means a class or style that the kit does not own. Owner rule: one design language from one modular source; change a token once, the whole app changes.

## 0. Verdict

The app does not have one design source. It has **five stacked layers of CSS plus a small kit**, and "new design" is mostly a CSS overlay that restyles old class names from outside. Any screen the overlay does not name falls back to the old look. That is why the ear questions and the improvisation studio surprised the owner, and it will keep happening for every screen not yet found.

Headline numbers:

| Measure | Count |
|---|---|
| Stylesheets / CSS lines | 101 files / 38,055 lines (the single-bundle order is in `src/screen-styles.ts` and `src/main.tsx`) |
| Distinct custom properties; defined in 3+ files | 183; 33 |
| `:root:root` / `:root:root:root` selectors (specificity wars) | 1,911 / 163 |
| `!important` | 88 |
| Hex colours in CSS, total / on non-token lines | 1,806 / 795 (token definitions excluded) |
| `border-radius: Npx` literals; uses of `var(--radius…)` | 1,213; 15 |
| `font-size: Npx` literals; uses of the `--st-*` type tokens | 574; 12 (plus 75 distinct rem sizes) |
| Padding / margin / gap px literals (no spacing tokens exist) | 3,657 |
| Hex string literals in `src/ui` + `src/partner` TSX | 367 (238 in art, brand and dev files; about 129 elsewhere) |
| Inline `style={{` in UI TSX | 370 (50 carry colour or size props) |
| Raw `<button` in UI TSX | 1,894 |
| Kit `<Button>` / `<IconButton>` / `<Chip>` / `<Segmented>` / `<Close>` | 57 / 6 / 12 / 8 / 3 |
| Legacy `className="btn…"` | 1,201 (take-btn 363, icon-btn 263, chip about 180, pill 23, ctl-btn 6) |
| UI files that import the kit at all | 38 of 388 |
| Kit `<Card>` / `<Row(s)>` / `<Sheet>` | 38 / 50 / 42 (Sheet in 16 files; 52 files still hand-roll a `role="dialog"`) |
| Retired classes still present (set-card, tc-card, pt-card, ov-card…) | 151 uses in 59 files (`tests/fixtures/retiredClassCeilings.json`) |

Concrete proof of the structure: the ear-question answer button `.answer` (`Lesson.tsx` line 828, plain `<button className="answer tone-…">`) is styled in **14 stylesheets** (styles, v2, mature, path, arcade, features, feedback, feedback-colours, studio, studio-games, studio-elements, desktop, tournament, euclid). Changing it once means editing 14 files. `Lesson.tsx` uses 153 classes that exist in CSS, spread across up to 7 sheets each, and only 5 kit buttons (the Continue, Repeat, Skip and Hint row).

## 1. Source of truth today

Tokens (all CSS custom properties; the layers load in this order and each re-defines the last):
1. `src/styles.css` `:root`, the original arcade tokens (`--bg`, `--ink`, `--mint`, `--gold`, `--radius`…).
2. `src/v2.css` `:root`, the Paper palette (`--paper`, `--purple`, `--lilac`, `--lemon`, `--sky`, `--pink`, `--teal`, `--tangerine`).
3. `src/themes.css`, the `[data-theme]` sets (calm, studio, light, oled, contrast, gem themes). `src/ui/themes.ts` has a TS copy (16 hex).
4. `src/studio.css`, `:root:root` tokens (`--st-*`: title, card-title, body, caption, tonal, ink-line, cta-edge, press) plus the overlay rules. `tests/studioCss.test.ts` enforces the `:root:root` prefix.
5. `src/studio-chrome.css` (`--c2-acc`, `--c2-soft`, `--c2-line`, `--c2-card`, `--c2-ink-dim`), `studio-screens.css`, `studio-rest.css`, `studio-games.css`, `studio-elements.css`. Also `feedback-colours.css` (`--fb-*`) and `src/engine/areaColors.ts`, `league.ts`, `quests.ts` (colours in TS), `src/ui/kit/charts/palette.ts` (38 hex), `src/ui/paper/kit.ts` (14 hex).

Components:
- `src/ui/kit/index.tsx` (235 lines): Button (xl, lg, md, sm; primary, tonal, ghost), IconButton, Close, Card, Rows, Row, RowIcon, GroupLabel, Chip, Segmented, Sheet, Bar, Pill, Stats, Dot, Num. Styles in `src/kit.css` (`k-*`). Charts in `src/ui/kit/charts/` (Columns, Line, Frame, RangePicker, axis, format, palette).
- Others that act as shared parts: `TakeButton.tsx`, `GameCover.tsx` (`useGameFrame`, CoverHero, HudSegs), `session/SessionFrame.tsx` and the three debriefs, `ScoreView.tsx` (the one staff), `Instrument.tsx` (Piano, Neck), `KeysDiagram.tsx`, `SungStaff.tsx`, `FeedbackMark.tsx`, `TaskBrief.tsx`, `icons.tsx` and `Glyph.tsx` (Paper icons).
- Spec and guards: `docs/SPEC-DESIGN-PASS.md` §4 (kit), `SPEC-REDESIGN.md`, `ui-redesign.md`. Tests: `kitComponents`, `retiredClasses` (+ fixture), `studioCss`, `paperChrome`, `oneStaffRenderer`, `oneDebrief`, `feedbackColours`.

What is missing as a source: there are tokens for colour, but **no token scales for radius (12 values used, 15 var uses), type (574 px literals), spacing (3,657 px literals), shadow, or motion**. A token change therefore cannot reach most of the app even where tokens exist. `studio-games.css` restyles every game from the outside through `data-gframe` set by `useGameFrame` (it mutates `main.dataset`), not through a game component.

## 2. Census per module

Columns: raw `<button>`; kit components used (Button, IconButton, Chip, Segmented, Close only); `.btn` class uses; retired cards; hex literals in TSX; inline styles. "Kit share" = kit buttons / (kit + raw buttons).

| Module | Files | LOC | Raw btn | Kit btn | `.btn` | icon-btn | Retired | TSX hex | Inline | Kit share |
|---|---|---|---|---|---|---|---|---|---|---|
| Games (54 files) | 54 | 17,600 | 316 | 0 | 235 | 20 | 11 | 16 | 47 | 0% |
| Drills / take screens | 18 | 12,436 | 165 | 0 | 101 | 13 | 1 | 0 | 15 | 0% |
| Progress / skill map / badges | 24 | 9,439 | 100 | 8 | 55 | 16 | 36 | 39 | 42 | 7% |
| Piece coach / pieces | 12 | 6,528 | 45 | 33 | 25 | 8 | 3 | 19 | 20 | 42% |
| Community / league / classes | 13 | 5,403 | 124 | 5 | 85 | 14 | 44 | 2 | 15 | 4% |
| Lessons and ear questions | 15 | 4,704 | 103 | 5 | 74 | 14 | 4 | 2 | 11 | 5% |
| Settings / devices | 16 | 4,203 | 77 | 2 | 48 | 6 | 8 | 4 | 8 | 3% |
| Encore | 4 | 3,174 | 108 | 0 | 69 | 21 | 1 | 0 | 8 | 0% |
| Onboarding / course entry | 7 | 3,396 | 84 | 0 | 47 | 6 | 1 | 0 | 7 | 0% |
| Recordings / My song | 5 | 3,389 | 107 | 1 | 85 | 49 | 4 | 0 | 3 | 1% |
| Tools (tuner, metronome, drone, chord tools) | 9 | 2,281 | 76 | 0 | 22 | 10 | 6 | 1 | 4 | 0% |
| Workout runner and debriefs | 11 | 2,690 | 54 | 2 | 24 | 4 | 0 | 0 | 13 | 4% |
| Today | 12 | 1,911 | 66 | 4 | 38 | 10 | 9 | 0 | 8 | 6% |
| Improvisation studio | 7 | 1,498 | 38 | 0 | 26 | 10 | 2 | 0 | 0 | 0% |
| Repertoire | 4 | 1,602 | 35 | 8 | 13 | 6 | 0 | 0 | 1 | 19% |
| Level test | 6 | 1,424 | 28 | 8 | 21 | 2 | 0 | 7 | 3 | 22% |
| Me / profile / share | 4 | 832 | 20 | 4 | 9 | 2 | 1 | 17 | 8 | 17% |
| Celebrations | 1 | 223 | 1 | 0 | 1 | 0 | 1 | 0 | 0 | 0% |
| Not mapped (Vocal, Perform, DrumViews, VocabLicks, TeachPhrase, VoiceTimed, App, HarrisWay, Plans…) | 150 | n/a | 342 | n/a | n/a | n/a | n/a | n/a | n/a | n/a |

Nobody is above 42%; the best modules (piece coach, repertoire, level test) are the ones the design pass touched by hand. Drills, games, encore, onboarding and tools are at 0%. Module sheets with the most hard-coded colour:

| Stylesheet | Hex (non-token) | Owner |
|---|---|---|
| `path.css` | 103 (`.score` 36, `.staff` 16, `.sung` 11, keys 6, neck 5) | lessons, ear, path, shared staff |
| `styles.css` | 86 | base arcade layer |
| `v2.css` | 68 | base Paper layer |
| `features.css` | 56 (`sw` swatches 12, `.keyboard` 6) | Today, streak, misc |
| `studio-elements.css` | 55 (`.keyboard` 18, `.neck` 9, `.keys` 8) | the "new" layer itself |
| `arcade.css` | 55 (`.orb`, `.answer`, `.mission`, `.road`) | games hub |
| `opener.css` | 32 | course and unit openers |
| `feedback.css` | 30 | answer feedback |
| `guitar.css` | 27 | chord and neck |
| `rotation.css` | 23 | improv studio keys and rotation neck |
| `teacher.css` | 22 | teacher view and **improv studio** (`.is-key`, `.is-keys`) |
| `singline.css` | 21 | sing-the-line game |
| `progress-levels.css` | 21 | progress |
| `games.css` 18, `newgames.css` 10, `keysdiagram.css` 12, `badges.css` 12, `vocal.css` 10, `licks.css` 10 | | games, drills |

Some of these hex values are legitimate (notation ink, white and black key faces, brand art, Paper glyphs). They still must come from named tokens (`--score-ink`, `--key-white`, `--key-black`, `--brand-*`), so a theme or dark-mode change reaches them.

### Per-module findings, ranked by owner exposure

**Piano course, daily workout and Today.** `Workout.tsx`: 40 raw buttons, 15 `.btn`, uses kit import but no kit Button. `TodayCards`, `Home`: 66 raw buttons, 9 retired cards. These are on the studio overlay (`studio-screens.css`, 59 classes of Workout) rather than on kit components. Styled by selector, not by component.

**Drills and the take screen** (`Drills.tsx` 76 raw buttons, `DrillTake.tsx` 62 classes across `drills.css`, `feedback.css`, `path.css`, `studio-rest`, `studio-games`). The take control is `TakeButton` (a shared component, but it wears the legacy `.btn.primary.take-btn` classes, 363 uses; not a kit variant). Own staff wrapper `NoteViews.NoteStaff` (the allowed exception recorded in `oneStaffRenderer`). Own `Fretboard` in `DrillCreator.tsx` line 861, `RotationNeck`, `NeckLine` in `Encore.tsx` line 1529.

**Lessons and ear questions** (`Lesson.tsx` 1,957 lines, `MiniLesson`, `HearDrill`, `HearPlay`, `EarVocab`). Answers are raw `<button className="answer tone-…">` (`.answer` defined in 14 sheets). Controls are a mix: Continue, Repeat, Skip and Hint use kit `Button` with the extra `ctl-btn` class (still styled in `path.css` and `studio.css`); the start, resume, record, hint and exit controls are `btn primary take-btn`, `btn ghost`, `btn record`, `icon-btn`, `replay-chip` (own chip). 120 `.lesson` rules in `path.css` alone. `.score` and `.staff` colours are hard-coded in `path.css` (52 hex).

**Improvisation studio** (`ImprovStudio.tsx` 793 lines, `ImprovCheck`, `ImprovRules`, `ImprovLevelPage`). Zero kit components. Own piano keys: `<button className="is-key w|b">` styled with hex in `teacher.css` (`#e9edf5` and others) and `rotation.css`. Own mode switch (`role="tab"` buttons with `className="on"`), own `chip` radios, own `icon-btn`, own `is-how` toggle. CSS comes from `teacher.css`, `rotation.css`, `v2.css`, `styles.css`, `themes.css`: the pre-redesign layers. Being folded; do not rebuild, delete it when the fold lands.

**Games.** See §3. 0 of 54 files use a kit component. They share the frame (`GameCover`, 39 files use `GameDebrief`) and `TakeButton`, but the buttons, chips and answer tiles inside are legacy classes, and `studio-games.css` (1,763 lines, 48 radius literals) restyles them by selector.

**Encore** (`Encore.tsx` 52 raw buttons, 33 `.btn`; `Challenge.tsx` 43; `Gifts`, `EncoreToday`). 0% kit, an own `NeckLine`, `tc-card` retired class still used.

**Piece coach and repertoire.** Closest to the kit (42%, 19%), but `Pieces.tsx` has 23 raw buttons, 42 path.css classes and 41 `classical.css` classes (`classical.css` 46 hex, `repertoire.css` 48 hex of which most are var fallbacks). `ScoreView.tsx` itself holds 18 hex and 7 inline styles (notation ink: needs named tokens).

**Progress, skill map, badges** (24 files). Redesigned by the design pass, but still 36 retired-class uses (`Insights` 10, `Charts` 5), 39 TSX hex (`ProgressOverTime` 14, `Stats` 7, `PlacementMeter` 7), `progress-levels.css` 21 hex.

**Level test, settings, onboarding, tools, community, me.** Settings and Me use the kit rows (`SettingsScreen`, `MeScreen`), but settings sub-screens do not. Community, classes, friends hold the most retired cards (44, `Classes` 8, `Friends` 5, `Compete` 3). Onboarding, `CourseStart`, `Intake`: 84 raw buttons, 0 kit. Tools: `Tuner`, `Metronome` (`metronome.css` 35 hex), `Drone`, `ChordBuilder`, `ChordFinder` (own sheets, 0% kit). `Profile.tsx` has 8 hex and 8 inline styles.

**Celebrations and debriefs.** The best case: one frame (`SessionFrame`, `GameDebrief`, `WorkoutDebrief`, `LessonDebrief`, `oneDebrief.test` with an allow-list that must end empty). Still no kit components inside them (4%).

**Modals and sheets.** 16 files use the kit `Sheet` (42 uses); 41 uses of a hand-rolled `sheet-backdrop` plus 52 files with their own `role="dialog"`.

## 3. Games: construction and a modular engine

Registry: `GAMES2` in `src/ui/Arcade.tsx` (about 60 ids) plus the older `GameKind` set in `memoryGame.ts` (melody, rhythm, duel…), truefalse, online, ghost, daily, puzzle, board. Titles in `engine/gameBoard.ts GAME_TITLES`; steps in `engine/path.ts GAME_STEPS`; tiers in `gameTiers.ts`; route kinds in `practiceTime.ts GAME_ROUTES`; lazy screens in `ui/lazyScreens.ts`. App.tsx has about 91 route branches. Each game is its own `.tsx` (17,600 lines for 54 files), and about 24 game sheets (`arcade`, `games`, `games2`, `games3`, `newgames`, `advgames`, `beginnergames`, `instgames`, `voicegames`, `drumGames`, `rush`, `riffecho`, `polylock`, `peak`, `euclid`, `tonnetz`, `bhtime`, `grid`, `singline`, `singlane`, `vocal`, `tournament`, `reharm`, `transcribe`) plus the `studio-games.css` overlay.

Shared parts, per game file (from imports, 54 game files checked):

| Shared part | Used by | Own copies |
|---|---|---|
| Frame (`GameCover`: `useGameFrame`, `G2Head`, `HudSegs`, `CoverHero`) | about 36 | about 14 skip it (StrumChanges, ChangeRace, WalkChanges, Call5432, Elevator, EnclosureTarget, RootCatcher, ReboundBall, WhichBrother, BorderControl, StaffRunner, HearPlay, SingAlong, Perform, Duets, Arcade) |
| `GameDebrief` (session frame) | 39 | the 14 above; `Perform`, `SingAlong`, `GrooveTrainer`, `HearPlay` end their own way |
| `TakeButton` / `take-btn` | about 38 | several use plain `btn` |
| Count-in / click (`engine/drills/timeline.ts`) | 15 import it (DarkSide, EuclidGame, GuideToneRunner, HarmonyHold, RunCatcher, CompCaller, BhInTime, Perform, WalkChanges…) | others schedule through `setTimeout` (84 UI files use `setTimeout`) |
| Staff (`ScoreView`, `NotesView`, `KitStaff`, `StaffRunner`, `SungStaff`, `RhythmScore`, `VoiceLeadScore`, `NoteViews`) | Games, Rush, TranscribeRace, SingAlong, Perform, StaffRunner | `NoteViews.NoteStaff` is the one allowed exception (`oneStaffRenderer.test`); eight staff-shaped components exist; `Arcade`, `Glyph`, `Rush`, `DrumViews` draw clefs or staves too |
| Keyboard / neck (`Instrument.tsx` Piano, Neck; `KeysDiagram`) | most | own: ImprovStudio `is-key`, `DrillCreator.Fretboard`, `RotationNeck`, `Encore.NeckLine`, `MirrorGame`, `BhInTime`, `Perform`, `HarrisWay`, `ScaleRotation`, `lickShared` (each with black-key logic), Rush fretboard |
| Sung line / pitch trace (`engine/sungLine.ts`, `SungStaff`, `sungStaffView.ts`) | Vocal, VoiceTimed, SingAlong, ScoreView | `SingLane.tsx` (962-line `singlane.css`), `SingLine.tsx` (1,211 lines, 5 own `<svg>`, `singline.css` 35 hex, 43 px font sizes), `SingBack`, `SingInterval`, `HoldTheNote` |
| Chord name (`chordLabel` in `engine/drills/chartCells.ts`) | shared core | five thin wrappers named `chordSymbol` (`bhInTime`, `chordFinder`, `voiceLead`, `perform`, and `symbolOf` in `voicing/lines.ts`); fine as wrappers, but each has its own quality table (`KIND_SYM`, `QUAL`, `SYM`) |
| Feedback / legend (`FeedbackMark`, `MissText`, `MarksClear`, `DiagramLegend`) | `FeedbackMark` in 3 files; 4 files use the `.feedback` class | most games build their own feedback line and legend |
| Kit (`Button`, `Chip`, `Card`…) | **0 of 54** | all |

**Proposed game engine (one config plus content, rules only).** Build it as `src/ui/game/` with a registry entry like:

```
GameSpec {
  id, course, area, titles, glyph, howTo,           // metadata (replaces GAMES2 + GAME_TITLES + GAME_STEPS + GAME_ROUTES + lazyScreens rows)
  tier: GameTierSpec,                               // levels, tempo, swing (exists: gameTiers.ts)
  input: 'tap' | 'piano' | 'neck' | 'pads' | 'voice' | 'midi' | 'choice',   // picks the shared input surface
  stage: { kind: 'staff'|'chart'|'neck'|'keys'|'sungLine'|'lanes'|'text', render(item) },   // picks the shared renderer
  timing?: { countIn, click, pattern },             // handed to engine/drills/timeline.ts
  next(state): Item, grade(item, answer): Verdict,  // the only game-specific code (rules)
  feedback: Verdict -> FeedbackLine,                // one shared feedback and legend
  debrief: adapter to session/GameDebrief
}
```

Shared parts it composes (all in kit or `src/ui/game/`): `GameFrame` (header, HUD segments, cover, setup sheet, take control, over screen: now `GameCover` plus `GameSetup`, turned from DOM-dataset restyling into a real component that renders kit Button, Chip, Card), `InputSurface` (Piano, Neck, Pads, ChoiceGrid, Mic; one choice-tile component replaces `.answer`), `Stage` renderers (ScoreView, KeysDiagram, chord chart, SungLine, lanes), `useRound` (item loop, count-in, click, take, via `timeline.ts`), `Verdict` to `FeedbackMark` plus legend, `GameDebrief`. Deleting `studio-games.css` (1,763 lines) is the payoff; a new game is a spec file plus a content table, with no CSS. Pilot on the 14 games that skip the frame today (they are small: 35 to 460 lines), then the 36 framed ones, then the heavy bespoke ones (Highway 1,109 lines, SingLine 1,211, Flight 735, Games 809: `Games.tsx` hosts the old memory games).

## 4. The guard: `tests/designConformance.test.ts`

One ratchet test with a ceilings fixture (`tests/fixtures/designCeilings.json`), built the same way as `courseWiring` (per-file equality with the ceiling, one-way against `origin/main`, `DESIGN_CEILINGS_WRITE=1` only lowers, `RAISES` list must stay empty, a stale ceiling is an error off CI). It reuses `retiredClasses` (fold that test into it and delete the old file and fixture).

Patterns, counted per file:
1. **Colour**: hex literals in `src/**/*.css` outside token-definition lines (`--x: #…`), also `rgb(`, `hsl(`, named colours. Allowed files are token files only: a new file `src/tokens.css` (and the existing five token blocks, shrinking to one). In TSX: hex string literals in `src/ui`, `src/partner` outside an allow-list of art and brand files (`brand/`, `paper/`, `studio/`, `dev/`, `themes.ts`, `kit/charts/palette.ts`, `Glyph.tsx`, `Toni*`, `TrioArt`, `BadgeDisc`, `LevelMark`, `ShareCards`).
2. **Scales**: `border-radius: Npx`, `font-size: Npx`, `padding|margin|gap: Npx` outside `var(--…)` (counted; the ceiling falls as each stage lands; once the scales exist, `calc` and `%` stay allowed).
3. **Legacy classes in TSX**: `\bbtn\b`, `take-btn`, `icon-btn`, `ctl-btn`, `chip`, `pill`, `answer`, `set-card|pt-card|tc-card|ov-card|ps-tile|pgt-tile|diag-card|ss-ic`, `sheet-backdrop`.
4. **Non-kit controls**: raw `<button`, `<select`, `<input type="checkbox|radio|range"` outside `src/ui/kit/**` (everything else must go through kit Button, IconButton, Chip, Segmented, Toggle, Field).
5. **Inline style** with colour, size, radius or font props (`style={{ … color|background|border|fontSize|borderRadius …}}`); dynamic geometry (width, left, transform, custom properties) stays allowed.
6. **New stylesheets**: any new `src/**/*.css` file fails unless named in the fixture; new `:root:root` or `!important` rules count per file (ceiling falls).
7. **Own renderers**: `new Renderer(`/VexFlow (already guarded), `<svg` with `clef|staff|stave|fret|key` in the id or class outside `ScoreView`, `Instrument`, `KeysDiagram`, `SungStaff`; counted per file with the same ratchet.
8. **Positive rule** (strict from day one): every screen listed in a `MIGRATED` array has zero in all counts, and `MIGRATED` is the exit list the migration stages append to.

Plus a **token-flip check**, a cheap runtime guard: a Playwright test (one run, not the full suite) that sets `--radius`, `--purple`, `--st-body`, `--space-*` to extreme values on `:root`, loads about 10 routes (ear question, improv, a game, drills, workout, piece, repertoire, progress, settings, one sheet) and fails when a route's computed styles of buttons and cards do not change. That catches screens off the system without a human. It must run in CI only.

Baseline ceilings to start from (today): CSS hex 795, radius px 1,213, font px 574, spacing px 3,657, TSX hex (non-art) 129, raw buttons 1,894, `.btn` 1,201, take-btn 363, icon-btn 263, chip 182, pill 23, retired 151, inline colour styles 50.

## 5. Migration plan

Prerequisite (Stage 0, 6 to 8 agent-hours): build the missing source, with no screen change. (a) `src/tokens.css`: one token file with colour (merge styles/v2/themes/studio/chrome blocks, keep per-theme values), `--radius-sm|md|lg|pill`, `--fs-*` type scale, `--space-1..8`, `--shadow-*`, `--score-*`, `--key-*`, `--brand-*`. (b) Add the missing kit pieces: `Toggle`, `Field`/`Input`, `Tile` (the choice answer tile that replaces `.answer`), `Tabs` (Segmented already), `Banner`/`Notice`, `Toast`, `Take` (TakeButton as a kit variant `k-take`), `Sheet` variants, `Legend`, `Feedback`. (c) Add the designConformance test with today's ceilings. Without this stage every later stage repeats the old pattern (a restyle by selector).

Each later stage: replace controls with kit, move the screen's CSS into kit or component classes on tokens, delete the screen's old rules from the base sheets in the same change (grep proof in the report), add the files to `MIGRATED`, lower the ceilings, and take 1 Hebrew and 1 English screenshot at 390 px (1280 where wide). Sizes are agent-hours of builder time including screenshots and review.

| # | Stage | Files (main) | Deleted | Size |
|---|---|---|---|---|
| 0 | Tokens, missing kit pieces, guard | `src/tokens.css`, `kit/index.tsx`, `kit.css`, `tests/designConformance.test.ts` | the retired-class test (folded in) | 6 to 8 h |
| 1 | **Daily workout and Today** (piano first) | `Workout.tsx`, `TodayCards`, `Home`, `TodayExtras`, `WeekStrip`, `WeekPlans`, `session/*`, `studio-screens.css` workout and today parts, `todayplan.css`, `todaypm.css` | `.btn`, retired cards, `c2-today` rules in `studio-chrome.css` | 8 to 10 h |
| 2 | **Drills and take screen**, `TakeButton` to kit `k-take`, `feedback*.css` to one feedback component | `Drills`, `DrillTake`, `DrillSummary`, `RubatoTake`, `ExprTake`, `ChartTake`, `TakeShell`, `TakeReview`, `OwnTempo`, `OwnFingering`, `drills.css`, `feedback.css`, `feedback2.css`, `feedback-colours.css` | `take-btn` styles (363 uses), 3 feedback sheets to 1 | 14 to 18 h (the biggest, 12,436 LOC) |
| 3 | **Lessons and ear questions** (`Tile` replaces `.answer`; the lesson controls to kit; the `.score`, `.staff`, `.keys`, `.neck` colours to `--score-*` and `--key-*`) | `Lesson`, `MiniLesson`, `HearDrill`, `HearPlay`, `EarVocab`, `LessonGate`, `Learned`, `path.css` lesson part (120 rules), `desktop.css` answer rules, 13 other sheets' `.answer` rules | `.answer` in 14 sheets, `ctl-btn`, `replay-chip` | 12 to 16 h |
| 4 | Improvisation studio (note only: being folded) | `ImprovStudio`, `ImprovCheck`, `ImprovRules`, `ImprovLevelPage`, `DrumImprov`, `teacher.css` `.is-*`, `rotation.css` | the old studio when the fold lands; **do not migrate it**: build the folded screen on the kit and the shared Piano, and delete `.is-key`, `.is-keys`, `rs-keys` | 0 (inside the fold); 2 h to verify the fold uses kit and tokens |
| 5 | Piece coach and repertoire (already 42% and 19%: finish) | `Pieces`, `PieceTab`, `PieceDone`, `PieceListen`, `PieceVariants`, `Repertoire`, `Rep*`, `ScoreView` colours, `classical.css`, `repertoire.css`, `pieceVariants.css` | `classical.css` hex, `repertoire.css` fallbacks | 8 to 10 h |
| 6 | **Games engine, then games** (see §3): 6a engine and `GameFrame`, `InputSurface`, `Verdict` (10 to 12 h); 6b the 14 frameless games (6 h); 6c the 36 framed games (14 to 18 h); 6d the bespoke ones (Highway, SingLine, SingLane, Flight, Games.tsx, Online, Tournament: 10 to 14 h) | `src/ui/game/*`, 54 game files, about 24 game sheets | `studio-games.css` (1,763 lines), the per-game sheets, `GameCover` dataset hack, 5 `chordSymbol` tables | 40 to 50 h in total |
| 7 | Encore, Recordings, My song | `encore/*`, `Recordings`, `RecPlaylists`, `MySong`, `recordings*.css`, `encore.css`, `mysong.css` | `tc-card`, `rec-*` legacy rules | 10 to 12 h |
| 8 | Progress, skill map, badges, level test | `Progress*`, `SkillMap`, `Stats`, `Charts`, `Insights`, `Path`, `Badge*`, `LevelTest*`, `progress-*.css`, `badges.css`, `path.css` path part | 36 retired-class uses, `ProgressOverTime` hex | 8 to 10 h |
| 9 | Settings, onboarding, course entry, tools, community, me, sheets | `SettingsScreen`, sub-screens, `Onboarding`, `CourseEntry`, `CourseStart`, `Intake`, `Opener`, `Tuner`, `Metronome`, `Drone`, `Chord*`, `Community`, `Classes`, `Friends`, `Profile`, `opener.css` (32 hex), `metronome.css`, `community.css`, `profile.css` | 44 retired cards in community, hand-rolled sheets (41) | 16 to 20 h |
| 10 | Collapse the layers: remove `styles.css`, `v2.css`, `themes.css` duplicates, `mature.css`, `desktop*.css`, the `:root:root` hacks, `!important`; `studio*.css` rules folded into kit and components | all remaining base sheets | the five-layer cascade; `studioCss.test` replaced by the token tests | 12 to 16 h |

Total about 135 to 175 agent-hours, roughly 60% of it games and drills. The owner-visible order is stages 0, 1, 2, 3 (about 40 hours) because they are the daily path; 5, 6 and 8 follow. Stage 10 only starts after stages 1 to 9 empty the ceilings, otherwise deleting a base rule breaks an unmigrated screen. Stages 1 to 3 and 6 each touch an engine owner's shared files (`TakeButton`, `GameCover`, feedback), so they should not run in parallel with each other (one engine owner at a time, see memory process rule).

Risks: (1) the specificity layers make a partial migration look wrong until the old rules are deleted; always delete in the same change. (2) `TakeButton` and `GameCover` are shared by drills, pieces, licks, Encore and the games; changing them hits every module at once, so do them in stage 2 with a full screenshot sweep. (3) Hebrew RTL: `path.css` and `desktop.css` hold RTL-specific rules next to the legacy classes; check each migrated screen in Hebrew first. (4) The pass rules and engine behaviour are untouched by design; the engine sweep set is not needed unless a stage changes engine files (stage 6a might: run it then).

## 6. What I could not verify

- No screenshots, so how the ear questions and the improv studio look today (versus the approved mockup) was inferred from class and sheet origin, not seen. The class-level evidence (own keys with hex in `teacher.css`, `.answer` in 14 sheets, no kit components in either) matches the owner's report.
- The "not mapped" 150 files include Vocal, Perform, DrumViews, VocabLicks, TeachPhrase, VoiceTimed and the voice course; they were counted in the totals but not in a module row. Voice and drums screens need a census of their own in stage 9.
- Hex counts exclude values inside `var(--x, #fff)` fallbacks (about 1,000 in CSS), which are harmless to the guard but hide a missing token; the guard should count them with a lower weight in stage 10.
- Agent-hour sizes are estimates from line counts and the earlier design pass; stage 6 has the widest uncertainty.

## 7. Stage 0 done (2026-12-20)

Nothing on screen changed: 4 screens (Today, a drill take, a lesson question, a game cover) in Hebrew at 390 px and English at 1280 px are pixel-identical before and after, and all 218 custom properties that existed before compute the same value in the light, dark and high-contrast themes (62 new ones added).

### Tokens: `src/tokens.css`

Imported once in `src/main.tsx`, right before `studio.css` (where the studio tokens sat, so the cascade is unchanged). Selectors keep `:root:root` weight.

| Group | Tokens | Values |
|---|---|---|
| Radius | `--radius-xs` `-sm` `-md` `-lg` `-xl` `-2xl` `-3xl` `-sheet` `-pill` | 3, 8, 10, 12, 14, 16, 20, 22, 999 px |
| Type size | `--fs-2xs` `-xs` `-caption` `-sm` `-md` `-base` `-lg` `-xl` `-2xl` `-title` `-3xl` | rem on the 18 px root, rendered 12.4, 13.5, 14.4, 14.6, 15.8, 16.9, 18, 20.3, 22.5, 29.7, 38.3 px (relabelled 2026-12-21: the first labels assumed a 16 px root; no size changed) |
| Type weight | `--fw-regular` `-medium` `-semibold` `-title` `-bold` | 400, 500, 600, 650, 700 |
| Line height | `--lh-none` `-tight` `-snug` `-normal` `-relaxed` | 1, 1.2, 1.3, 1.35, 1.45 |
| Space | `--space-0` … `--space-11` | 0, 2, 4, 6, 8, 10, 12, 14, 16, 20, 24, 28 px |
| Shadow | `--shadow-card`, `--shadow-raised`, `--shadow-press` (per theme; none in contrast); `--shadow-none`, `--shadow-thumb`, `--shadow-knob`, `--shadow-pop` | the studio values |
| Motion | `--dur-instant` `-fast` `-base` `-slow` `-slower`; `--ease-standard` `-out` `-in-out` `-spring` | 80, 120, 150, 260, 420 ms |
| Colour, per theme | `--bg` `--bg-2` `--card` `--card-2` `--ink` `--ink-soft` `--ink-dim` `--outline` `--line` `--line-strong` `--accent` `--accent-ink` (dark) `--tonal` `--tonal-ink` `--surface-2` `--ink-line` `--cta-edge` `--staff-line` `--knob` `--switch-on` | moved from `studio.css`, unchanged |
| Colour, chrome | `--c2-acc` `--c2-acc-ink` `--c2-soft` `--c2-new` | moved from `studio-chrome.css` |
| Colour, feedback | `--fb-right|wrong|almost` with `-on` `-text` `-soft` (`--fb-wrong-edge`), and `--ok` `--good` `--fb-ok` `--bad` `--wrong` `--wrong-edge` `--near` `--danger` `--danger-on` | moved from `feedback-colours.css` |
| Aliases (never a second value) | `--radius` → `--radius-3xl`; `--st-title|card-title|body|caption` → `--fs-*`; `--st-tonal|tonal-ink|surface-2|ink-line|cta-edge|press` → the new names; `--shadow` → `--shadow-card`, `--shadow-s` → `--shadow-raised` | |

Still outside it until Stage 10: the v2 palette (`--purple`, `--lemon`, `--teal` … and v2's contrast fallbacks, snapshotted by `tests/partner.test.ts`), the arcade base in `styles.css` and the dormant `themes.css` sets. The dead `--radius` copies there were deleted.

### Kit: `src/ui/kit/exercise.tsx` (exported from `src/ui/kit`)

Styles in `src/kit.css` (`k-*`), tokens only (a test checks this part of the sheet for literals). Gallery: `#/dev/kit?lang=he|en&theme=light|dark`.

| Piece | API |
|---|---|
| `Toggle` | `{ checked, onChange(on), label, hint?, disabled?, className?, data-* }`: a 44 × 26 `role="switch"` checkbox beside its label |
| `Field` | `{ label, hint?, error?, options?: { id, label, disabled? }[], className?, …input/select props }`: a text input, or a select when `options` is given; the hint or error below, linked by `aria-describedby` |
| `AnswerTile` | `{ state?: 'idle' | 'right' | 'wrong' | 'dim', sub?, kbd?: number, children, …button props }`: the verdict fill plus its mark (never colour alone) |
| `AnswerGrid` | `{ cols?: 2 | 3 | 4, label?, children }` |
| `TakeButton` | `{ state: TakeBtnState, lang, size?: 'lg' | 'sm', label?, icon?, block?, …button props }`: the same states and words as `src/ui/TakeButton.tsx` (reuses `takeBtnLabel`) |
| `Legend` | `{ items: { mark, label, id? }[], lang, title?, className?, data-* }`: title "Marks / סימנים" by default; `Swatch({ color: 'var(--…)' })` for a plain colour mark |
| `FeedbackLine` | `{ tone: 'right' | 'wrong' | 'almost', children, why?, lang, className?, data-* }`: one line, the mark, and a "Why? / למה?" button that opens the `why` slot |

### Guard: `tests/designConformance.test.ts`

Ceilings in `tests/fixtures/designCeilings.json`, seeded from today's counts (totals: colour 2,083 · radius px 1,263 · font px 729 · spacing px 4,841 · legacy classes 1,665 · raw controls 2,152 · inline colour styles 37 · stylesheets 104 · own renderers 32). Each file's count must equal its ceiling; a new file starts at zero; `DESIGN_CEILINGS_WRITE=1` only lowers; one-way against `origin/main` (CI: main before the push) with `RAISES` / `NEW_RATCHETS` / `PATTERN_CHANGES` lists. `MIGRATED` (zero in every ratchet) starts with `src/ui/kit/exercise.tsx` and `src/ui/dev/KitGallery.tsx`. Shared renderers (exempt from "own renderers"): `ScoreView`, `NoteViews` (the allowed NoteStaff exception), `Instrument`, `KeysDiagram`, `SungStaff`, `vexflowLoad`. `tests/retiredClasses.test.ts` and its fixture are folded in and deleted.
