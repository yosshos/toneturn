# SPEC-DESIGN-PASS: one design pass over the whole app (2026-12-08)
Doc status: canonical — approved by the owner, all 12 defaults plus the radar amendment; build pending (2026-12-08)

Earlier status: draft for the owner. Nothing is built yet. Supersedes nothing; it applies SPEC-REDESIGN, the approved IA preview (2026-12-07, `studio-chrome.css`) and the Paper icon language to the screens that still miss them.

Inputs:
- the owner's points of 2026-12-08 (library portraits, Me, Progress, Practice tools, library levels);
- a screenshot audit of every main screen at 390 px and 1280 px, in en and he (§3);
- SPEC-REDESIGN, SPEC-PROGRESS-MODEL, SPEC-SKILL-MAP, SPEC-BADGES, the zoom-out decisions and the code (`Stats.tsx`, `ProgressOverTime.tsx`, `OverTimeCharts.tsx`, `PlaceCharts.tsx`, `SinceLesson.tsx`, `SessionEnd.tsx`, `SkillMap.tsx`, `MeScreen.tsx`, `Profile.tsx`, `SettingsScreen.tsx`, `Diagnostics.tsx`, `courseRows.ts`, `ClassicalLibrary.tsx`);
- the owner's WIP in the main checkout (§5.9).

Mockups (static HTML in the app's tokens, 390 px and wide, en and he): `design-preview/pass/index.html` (a back/next viewer), `progress.html`, `me.html`, `library.html`.

Screenshots: `design-preview/pass/shots/<lang>-<phone|wide>-<screen>.png`, 108 files, taken against a seeded keys player (35 days of history, snapshots and ledger, three courses). They live in the worktree and are not committed. The Hebrew session end did not capture (its End button has another name), so §6.6 cites the English one.

---

## 0. Principles

Every screen must pass all of these. Each one becomes a sweep test over all screens (see [[principle-sweep-tests]]), not a fix on one screen.

1. **One design language.** The app chrome follows `studio-chrome.css`:
   - one purple accent;
   - flat cards, 1 px line, radius 16;
   - quiet group labels;
   - name plus one hint line per row;
   - at most one primary button per screen.

   Exercises keep their own language, with big buttons, but they use the same component scale (§4).
2. **One number per fact.** A fact such as "minutes this week", "level" or "streak" is computed in one place and shown with one wording everywhere. Today's build shows four different "this week" minute totals (§2, issue 1).
3. **No discouraging zeros.** Never show "0/30", "Closed 0", "0/5", "−5 closed", "1 min" after a 18-minute session, or "Not started yet" on every row after weeks of practice. Before the first unit the element is hidden or says what comes next. A loss is never shown as a number; a row with no gain shows the effort ("practised 42 min").
4. **Fits the frame.** An exercise fits one phone screen. No text touches or spills out of a button, chip or card border. No horizontal scroll at 320 px. Tabs and segmented controls never clip.
5. **Readable.** Text contrast at least 4.5:1, chart lines and marks at least 3:1. No lemon or yellow on white, and no pale yellow behind icons. No green, no gradients, no glow (SPEC-REDESIGN). That also covers charts: the chart palette is in §4.8.
6. **Words.** Few words. Skill-area names stay English in every language, inside `<bdi>`. Composer names, piece titles and everything else are translated. Note names, catalogue numbers and numbers are LTR-isolated. No emoji, and no flags drawn with emoji.
7. **Hebrew is first-class.** Every layout mirrors, but charts, staff, keys and fretboard stay LTR islands. Every mockup and screenshot set exists in he.
8. **Content lives where its question lives.** Today answers "what do I do now", Practice "what can I practise", Progress "how am I doing", Community "who with", Me "who am I", Settings "how does the app behave". A card that answers another question moves (§1).

---

## 1. Information architecture

### 1.1 The rule

Each place answers one question. The audit found Progress › Overview carrying the answers of four other places: today's quests, the league, the streak, a style promo, the repertoire goal, a dismissible week summary and Momentum. That is the main reason it feels messy.

### 1.2 Where things live

| Place | Question | Holds | Moves out |
|---|---|---|---|
| **Today** | What do I do now? | today's workout card (one primary); a teacher's assignment; "continue" (one row); the lesson gate | the "freeze saved" toast becomes a one-line notice with a small close icon (§4.5) |
| **Practice** | What can I practise? | Play · Train · Study groups (unchanged); a **Styles** row under Play (the "A taste of …" card becomes this row); the course's tools strip (§6.3) plus "All tools" | nothing else |
| **Progress** | How am I doing? | four tabs: **Overview · Skills · Time · Badges** (§5) | quests (retired, Q3); league and streak tiles go to Community and the top bar; the style card goes to Practice; the weekly-summary card is folded into "This week" |
| **Community** | Who with? | friends; the league card (from Progress); classes; duet streaks | the back arrow on the tab root |
| **Me** | Who am I? | profile header; sign-in; Find my level; Settings; Report a problem | Badges (already a Progress tab); Voice check (becomes Settings › Instruments & devices) |
| **Settings** | How does the app behave? | seven categories (§7.2), including **Instruments & devices**, which absorbs Voice check, and **Privacy & data** | the profile card (it lives in Me; Settings › Profile & account edits the account only); the "Quick tune" instrument switch (a leftover: keys/guitar/voice only, while the course already says the instrument) |

### 1.3 Me versus Settings: my opinion

The owner offered two options. Option A makes Voice check a sectioned setup page reached from Me. Option B keeps all setup in Settings and leaves Me with the level test and bug reports.

**My recommendation is B, with one refinement:** Me also keeps the profile header and the Settings row.

- Setup is a set of devices: the microphone, a MIDI keyboard, the sound output and its latency, speech answers, and per-instrument calibration. The learner opens it when something does not work, or once at the start. That is settings behaviour, not identity.
- One home for each device ends the split we have now: MIDI in Settings › Instrument & input, latency in Voice check, guitar calibration in Voice check, and recordings in Settings › Privacy.
- The app already sends the learner to the right check at the right moment: a mic failure, a first instrument course, a MIDI device appearing. Those moments deep-link to `#/settings/devices#mic`, so Me does not need a permanent "Voice check" row.
- Me becomes short and calm: who you are, your levels, and three rows. This is the pattern of Duolingo, chess.com and Apple Music.

Rename "Voice check" to **Instruments & devices** (he: **כלים וציוד**). "Voice check" undersells it, since it checks the microphone, MIDI and latency.

### 1.4 Navigation chrome (unchanged, recorded)

- Phone: top bar (course chip · streak · menu) and bottom nav (Today · Practice · Progress · Community · Me).
- Wide: the side menu. Its "Badges" entry under Shared goes; badges are a Progress tab. "Check yourself" points to Find my level and Instruments & devices.
- A tab root never shows a back arrow. Community does today.

---

## 2. Top issues, ranked by impact

Impact = how many screens or sessions it touches × how much it hurts trust or flow.

| # | Issue | Where (screenshot) | Fix |
|---|---|---|---|
| 1 | **Four different "this week" totals on one visit:** "4 h 43 min this week" (level card), "462" (Minutes this week tile and week summary), "45 min this week" (diary row), and the session end's "45 of 150 min". The week strip says "This week: first session today" beside them. | `en-phone-progress-overview`, `en-phone-session-end` | One `weekMinutes()` source (ledger + synced results, the learner's own week). §5.2, §6.6 |
| 2 | **The level view did not land.** After 35 days of practice, Overview says "Your course level appears after your first exercises", "Progress by area" is a placeholder, and Skills lists "Not started yet" eighteen times (a grid and then the same list again). | `en-phone-progress-overview`, `en-phone-progress-skills` | A level hero with a ladder, an area list with a bar to the next level, and "Level N ready". When levels have no data yet, show the effort-based "you are here" state, not a placeholder. §5.3 (the data side is in Q12) |
| 3 | **Progress is a dumping ground with clipped tabs:** five tabs ("Badg…" clipped at 390), then quests, league, streak, Momentum, repertoire goal, style promo and a week summary below the stats. | `en-phone-progress-overview` | Four tabs; the cards move to their places (§1.2). |
| 4 | **The charts read as amateur:** only two date labels; y axis 0 and max only; no gridlines; text scaled ×2.7 on wide ("92", "25 Nov" in 27 px); a line for daily minutes; green series; two legends in one card; "Path" in Planned/Actual; "Other" 60 %. | `en-phone-progress-time`, `en-wide-progress-overview` | The chart kit (§4.8), which absorbs the owner's WIP, plus the minutes taxonomy (§5.6). |
| 5 | **Discouraging zeros and negative numbers still show:** Daily goal 0/30, Closed 0, 0/5 repertoire goal, Quests 0/2, Foundations 0/3 · 0/11 · 0/21, "−17 closed" in Since the last lesson, and a "1 min" headline on an 18-minute session end. | Progress overview/time, repertoire, session end | Principle 3 as a sweep test. Since the last lesson becomes "What changed" with gains only (§5.7). |
| 6 | **The library is unusable on a phone:** 13,700 px tall; five rows of filter chips; rows overflow the right edge; "Exercise No. 1, 10, 13 …" sorts as text; no folding; no portraits. | `en-phone-library`, `en-phone-library-top` | §8: filter bar (Level · Composer · Filters), folding level sections, numeric sort, portraits. |
| 7 | **Voice check is a developer dump** (origin, secure context, "Kokoro off", 20 grand-sample buffer lines, a JSON log), and setup is split three ways. The profile card appears twice (Me and Settings › account). | `en-phone-voicecheck`, `en-phone-me`, `en-phone-settings` | §7: Me + Settings › Instruments & devices, with technical rows folded. |
| 8 | **Component sprawl:** 84 different `*-card` classes; 15 button class combinations (`btn primary mega`, `btn small ghost`, `btn ghost small` …); 68 `mega` buttons; the close X is a 44 px bordered box; Settings categories use five coloured circles, one of them lemon behind a dark icon. | everywhere | One component set (§4) and a crawl. |
| 9 | **Wide layouts waste the width.** Progress, Me and the library are a single 830 px column at 1280 px. The Over-time charts stretch their text. | `en-wide-*` | Two-column grids on Progress and Me, a filter side column in the library (§5, §7, §8). |
| 10 | **Leftovers of older looks:** the old Toni and a "Your first session is done" box on the session end (after 26 days); a pale-yellow calendar heat map; a mint highlight over the piece coach staff, whose first bar is clipped at the left edge; teal blob badge art instead of Paper art; the green "new" tag; the Drills hub's full-width primary "Find my playing level" (a second home for the level test); level-test sections named differently from the areas ("Hands", "Reading" versus Technique, Sight-reading). | `en-phone-session-end`, `en-phone-piece-coach`, `en-phone-progress-badges`, `en-phone-drills`, `en-phone-level-test` | §6 per screen. |

---

## 3. Screen audit (all screens)

Each line gives the screen, its screenshot set (`<lang>-<size>-<name>.png`, in en/he at phone/wide), and what is wrong, in order of impact. Screens with their own section are only listed here.

| Screen | Shots | Findings |
|---|---|---|
| Today | `today`, `ear-today` | Calm, matches the preview. A boxed X on the freeze notice. "Edit ▸⏐" has an odd icon. "Today covers all 6 skills + What's next ▾" is two ideas on one line; keep only "Covers all 6 skills". |
| Practice | `practice`, `ear-practice` | Good structure. Tools show all 7–8 for every course (§6.3). Teal "new" tag (use the accent outline). |
| Drills | `drills` | 4,200 px long. A big primary "Find my playing level" above the list duplicates Me; make it a quiet row at the end. "Stage 1 / 37" is fine. The "This week: reading 65 % · by ear 25 %" block at the bottom belongs on Progress › Skills. |
| Running exercise | `exercise` | Fits the screen. But it has four secondary styles in one view: tonal pill (Undo), underlined link (Clear), underlined pill (Play mine), disabled tonal (Done), plus round chips (Repeat, Skip, Refresh). "Refresh" is unclear (it is a new question). Use one ghost-pill style, and call it "New question" (he: "שאלה אחרת"). |
| Session end | `session-end` | §6.6. |
| Daily workout editor | `workout` | Sectioned well. Uses the old `set-card` heads. Migrate to `Card`. |
| Progress (5 tabs) | `progress-*`, `ear-progress` | §5. |
| Skill map | `progress-skills` | Radar labels clipped ("Harmony & voici"). Empty radar after weeks of practice. The same areas listed twice. A full-width primary "Find my level" in the middle. "My styles … not started yet". §5.4. |
| Badges | `progress-badges` | Badge art is a teal blob with a calendar, not the Paper language. Tier dots without a legend. "Recent" lists the same family twice. Keep the layout, redraw the art (it is already in the design-elements reminder). |
| Activity | `progress-activity` | Merges into Time (§5.5). |
| Practice diary | `diary` | The owner's WIP fixes its columns (§5.9). The diary stays a sub-page of Time. |
| Library, repertoire | `library`, `repertoire` | §8. Jazz repertoire: the title truncates to "Repert…"; zeros "0/5", "0/3 · 0/11 · 0/21"; a search box inside a bordered box. |
| Piece coach | `piece-coach` | The title wraps to three lines at 30 px; use a 2-line clamp at 20 px with the composer line under it. The bar map is eight unequal tonal boxes; use a single row of bar segments. A mint highlight (green rule) behind the active bars; use lilac at 18 %. The brace and first clef are clipped at the left edge. |
| Me | `me` | §7.1. |
| Settings | `settings` | §7.2. |
| Voice check | `voicecheck` | §7.3. |
| Community | `community` | In a build without cloud it shows two plain lines and a back arrow on a tab root. Needs an empty state (icon, one line, one action: "Sign in to add friends") and no back arrow. |
| Games | `games` | Covers are in the newer look. Fine at 390; at 1280 the grid is 3 columns with large gaps. Use 4. |
| Level test | `level-test` | Clean. Section names must be the skill-area names (Technique, Touch, Harmony & voicings, Comping, Sight-reading, By ear, Time, Improvisation), in English inside `<bdi>`, because the test feeds those areas. "Skip the test" as an underlined link next to a primary is fine. |
| Tuner, metronome | `tuner`, `metronome` | Checked; in the newer look. |

---

## 4. Shared components (one set)

They are built once in `src/ui/kit/` with one stylesheet `src/kit.css`, loaded after `studio-chrome.css`. Every chrome screen uses them, and the crawl test fails on any of the retired classes listed at the end of this section.

### 4.1 Button scale (one family, four sizes)

| Size | Height | Font | Radius | Use |
|---|---|---|---|---|
| `xl` | 56 | 18/500 | 16 | inside exercises only: answer keys, Start in the brief |
| `lg` | 48 | 16/500 | 14 | the one primary of a chrome screen (Today's Start, Save in a sheet) |
| `md` | 40 | 15/500 | 12 | secondary actions in cards |
| `sm` | 32 | 14/500 | 10 | inline actions in rows (Edit profile, Promotion round) |

There are three variants: `primary` (accent fill, white text), `tonal` (`--st-tonal` fill, accent text) and `ghost` (no fill, accent text, used for "Not now" or "Skip"). There is no underlined-link variant inside buttons. Text links are only for in-paragraph links.

Touch targets are at least 44 px; an `sm` button gets an invisible hit area. The label never wraps, and it gets `min-width: max-content`. If it cannot fit, the layout stacks the buttons; the label is never cut.

### 4.2 Card

`Card` is 16 radius, 1 px `--line`, `--card` fill, padding 14, and no shadow. It has an optional head: title 16/500, an optional caption 13 dim beside or under it, and an optional trailing icon button (table view, more). Inside it, `Rows` gives dividers at 1 px with rows of at least 52 px. It replaces `set-card`, `pt-card`, `tc-card`, `ov-card`, `diag-card`, `ps-tile` and `pgt-tile` in the chrome.

### 4.3 Chips

A chip is 32 high, a pill with 1 px `--line-strong`, 14 px text. When on, it takes the tonal fill and accent text, with no border. Chips are for filters only, and a chip row never holds more than one line of more than 5 chips. When there are more choices, use a `Select` chip ("Level: all ▾") that opens a sheet with radio rows.

### 4.4 Segmented control

`Segmented` is 34 high (30 for `sm`), with 3 px padding on the tonal track and the active segment on the card colour with a hairline shadow. At most six segments. Labels are one word each, so they fit at 320 px. This fixes the clipped "Badg…" tabs and the clipped date-range buttons.

### 4.5 Icon button and close

`IconButton` is 36 × 36 with no border or fill. Its hover/focus state is the tonal fill, the icon is 18 in `--ink-soft`, and the hit area is 44. `Close` is an `IconButton` with an X at 16. It sits in the head row, aligned with the title baseline. It replaces the 44 px bordered X boxes on the week summary, the style card, notices and sheets.

`IconButton boxed` (1 px line, card fill) is for the top bar only.

### 4.6 Sheet

A sheet has a 22 radius top, a grab handle and a title 18/500. Its content scrolls, and its actions are sticky at the bottom with one primary at full width. On wide it is a centred dialog of 480 px.

### 4.7 Status and progress

- `Bar`: 6 px tall, accent on `--bg-2`, rounded. It never shows a percentage on its own (see "promotion, not full bars").
- `Pill`: 12 px text, tonal, for "Level 2", a stage name or "Your level".
- `Stat3`: three figures in a row, split by hairlines (label 12 dim, value 20/500, delta 12 accent). It replaces 2-column tile grids with odd counts (the week-summary hole). With two figures, use `Stat2`. With one, put it inline in the card head.
- `Dot` status: 8 px, accent = OK, line colour = not set up. Never red or green alone; there is always a word beside it.

### 4.8 Chart kit

It is built from the owner's WIP (`src/ui/chartAxis.ts`: `niceTicks`, `useWidth`; the reworked `SmallLine` and `DayColumns`). All of it lives in `src/ui/kit/charts/`.

**`ChartFrame`.** It wraps every chart:
- `Card` head: title, a caption saying what one mark is ("Each column: a week"), and a table-view `IconButton` (the existing `Table` toggle, now an icon);
- the plot as an LTR island (`dir="ltr"`) at the box's real width (`useWidth`), so 11 px text stays 11 px on any screen;
- one legend under the plot when there is more than one series;
- a note line (12 px dim) for a target or median.

**Axes.**
- y: `niceTicks` (1 / 2 / 2.5 / 5 × 10ⁿ, 4 ticks under 160 px of height, 5 above), with a faint 1 px gridline on each tick and the scale ending on the top tick. Labels are 11 px, weight 600, tabular, right-aligned in a 30–36 px gutter.
- x for days: a date label about every 70 px, the first and last always, each with a 4 px tick mark. The first is start-anchored and the last end-anchored, so neither is clipped (the WIP rule plus the anchoring fix).
- x for weeks: the Monday date ("10 Nov"); for 1y and All, the month ("Nov").
- Dates go through `intlTag(lang)`, so Hebrew reads "9 בנוב׳".

**Marks.**

| Data | Mark |
|---|---|
| minutes per day (discrete days) | **columns** |
| a continuous measure over time (tempo %, ratios, levels) | lines |
| parts of a whole over weeks | stacked columns |
| plan against actual | bullet bars (actual bar plus a plan tick) |
| key × week | heat cells |

A day with nothing gets a 2 px stub, never a missing gap. Columns are at most 22 px wide (34 for weeks) with a 3 px radius on top. Lines are 2 px with a 3.5 px end dot. The target is a dashed line, `--ink-soft` 1 px, 4/4.

**Palette (no green, no lemon, ≥ 3:1 on white).** One colour per *kind of practice*, taken from the SPEC-REDESIGN domain hues and darkened for marks:

| Kind | Colour |
|---|---|
| Drills | `#6D28D9` (purple) |
| Pieces & tunes | `#D63F84` (pink) |
| Improvising | `#C2560E` (tangerine ink) |
| Ear & theory | `#1F7FC4` (sky ink) |
| Lessons | `#A78BFA` (lilac) |
| Games | `#0B8F80` (teal ink, the voice domain hue) |
| Logged away | `#CFC6E0` |
| Other | `#8A8F98` |

Areas on area charts reuse the same hues in the skill-map order. `areaColors.ts` drops `#1BAF7A` and `#008300`. Every chart is checked with `scripts/contrast.mjs` in light and dark.

**Tooltips** (existing crosshair) read "Mon 1 Dec · 46 min". A11y: `role="img"`, an aria-label summary, and the table view.

**Empty states.** Fewer than 2 days: one line, "The chart fills in after a few days of practice." Never an empty axis.

### 4.9 Date-range picker

`RangePicker` is a `Segmented sm`. Below it are the range label and, when there is a lesson day, a tonal `sm` button.

| | Week | Month | Quarter | Year | All | Range |
|---|---|---|---|---|---|---|
| en | Week | Month | Quarter | Year | All | Range |
| he | שבוע | חודש | רבעון | שנה | הכול | טווח |

- "Range" opens a sheet with From and To date fields (native `<input type="date">`, LTR) and presets: "Since my lesson day", "Last 14 days", "This month".
- The range label reads "9 Nov – 8 Dec" (he: "9 בנוב׳ – 8 בדצמ׳").
- The chosen range persists per device (`toneturn.progressRange`).
- Ranges that tenure does not reach are disabled, not hidden. This replaces `framesFor`, which hid them and changed the control's width.
- "Lesson day" (the old Since-the-last-lesson date) is a preset. A teacher's class page sets it from the lesson date.

### 4.10 Paper icons in chrome

Row and tile icons are Paper glyphs at 20–24 px in a 36–44 px soft square (`--st-tonal`), one hue: the accent. The coloured circles in Settings go. Exercise-type glyphs keep their domain hues.

**Retired in the chrome** (crawl test): `btn mega` outside `main.lesson` and game screens, `set-card`, `pt-card`, `tc-card`, `ov-card`, `ps-tile`, `pgt-tile`, `diag-card`, `ss-ic` coloured circles, the `chip` used as a button outside filters, and the boxed close.

---

## 5. Progress

Mockup: `design-preview/pass/progress.html` (Overview and Time, en/he at 390; Overview at 1280).

### 5.1 Problem

Screenshots: `en-phone-progress-overview`, `en-phone-progress-time`, `en-wide-progress-overview`, `he-phone-progress-time`.

- Issues 1–5 and 9 of §2.
- The "Minutes a day" line on the week summary (`PlaceCharts.WeeklySummaryCard`) has only two date labels and a y axis of 0 and the max.
- The frame chips (7 days / 30 days) clip.
- "Where the minutes go" has two charts with two legends and two taxonomies (by area, then Path/Drills/Improvising/Other).
- "Since the last lesson": the header "Closed What changed" collides; "0 → 0" wraps; "tempo 117 % → 26 %" reads as a collapse (the tempo index falls as easy items close and harder ones start); rows show "−17 closed".
- The week summary has 3 tiles in a 2-column grid.

### 5.2 One source of week numbers

`weekMinutes(day)` = the practice ledger's measured time plus synced results from other devices, over the learner's own week (zoom-out decision). It is used by the This-week card, the session end, the diary row, the Me course line and the top-bar streak sheet. The level card stops showing "4 h 43 min this week". A test seeds a ledger and asserts that the same figure appears on all five surfaces.

### 5.3 Tabs

**Overview · Skills · Time · Badges** (he: **סקירה · מיומנויות · זמן · תגים**).

- Activity merges into Time: both are effort over a range.
- Over-time's skill charts move into Skills: tempo, ladder, keys, ear and reading, language, improvisation.
- The split follows SPEC-PROGRESS-MODEL: skill = levels, effort = time.
- Old `?tab=` values map to the new tabs (`time` → Time, `activity` → Time, `skills` → Skills).

### 5.4 Overview (phone, top to bottom)

1. **Level** (`Card`):
   - "Level" label, the course level as a big 34 px figure, "in most areas · Piano", and the hint "≈ ABRSM 3";
   - a ladder of nine segments L0–L8: done in lilac, current in accent, ahead in `--bg-2`, with labels 0–8 under it (LTR island);
   - when an area is ready, a divider and the row "Level 3 ready in <bdi>Technique</bdi>" with an `sm` primary "Promotion round". This is the screen's one primary.
   - Before any measured level: the ladder shows L0 current, and the line reads "Your level shows after 3 passed exercises in an area" (he: "הרמה תופיע אחרי 3 תרגילים שעברו בתחום"). No placeholder card.
2. **Areas** (`Card` with rows): one row per skill-map area, in skill-map order.
   - Each row: the English name in `<bdi>`, a `Pill` "Level 2" at the end, a `Bar` to the next level, and a hint line "2 of 3 exercises to Level 3" (he: "2 מתוך 3 תרגילים לרמה 3").
   - A tap opens the area page (the skill map's detail).
   - An area with nothing yet shows "Not started" once, in dim text, with no bar.
3. **What's next**: three rows from the path order (`WhatsNext`, unchanged), then "Then: unit 2" as a dim line.
4. **This week** (`Card`, head with a table icon):
   - `Stat3`: Minutes "312" with "+32 vs last week"; Days "5" with "of 5 planned"; Streak "9 bars";
   - seven day columns with ticks, gridlines and a dashed goal line;
   - the note "Dashed line: your daily goal, 30 min";
   - on Monday the card also says "Last week: 4 h 12 min, +32" in its head. That replaces the dismissible "The week in summary" card.
   - The figures follow principle 3: before the first minute, the card is one line, "Your next practice shows here".
5. A quiet row list at the end: Practice diary, Insights, Log practice away from the app, My recordings, Learn the theory (unchanged registry).

**Removed from Overview:**
- Your week strip (it lives on Today) and the Daily goal tile (folded into This week);
- the League tile (moves to Community) and the Streak tile (in Stat3);
- Momentum (moves to Time, under the minutes chart, as one line: "Momentum 13 · steadier than last month");
- the repertoire goal (moves to Repertoire);
- Today's quests (Q3) and the style card (Practice).

**Wide (1280):** two columns.
- Left (1.15 fr): Level, Areas.
- Right: This week, What's next, the rows.
- Tabs at most 520 px wide.

### 5.5 Time

1. `RangePicker` (§4.9) with the range label, and a "Lesson day" tonal button when a lesson day is set.
2. **Minutes a day** (`ChartFrame`):
   - `Stat3`: Minutes, Days, Per practice day;
   - columns (in-app accent; logged-away stacked on top in `#CFC6E0`) with a dashed goal line;
   - legend: In the app · Logged away from the app · Goal;
   - for Year and All, the columns become weeks.
   - This replaces the week summary's line and the diary's per-frame columns: the same component, from the WIP `DayColumns`.
3. **Where the minutes go** (`ChartFrame`, caption "Each column: a week"):
   - weekly stacked columns by kind of practice (§5.6), with one legend;
   - under a quiet label, "Plan vs actual, this range": bullet rows for the planned kinds only (Drills, Pieces & tunes, Improvising, Ear & theory, Lessons), each with a percentage;
   - the note "Bar: actual. Black tick: the daily plan. Games and away time are not planned."
   - The plan comes from SPEC-DAILY-ALLOCATION's split, mapped to the kinds. There is no "Path" and no "Other" bar.
4. **What changed** (`Card`, caption "Since <range start>" or "Since your lesson day, 1 Dec"): §5.7.
5. **Calendar** (from Activity): the practice-days heat map in accent tints, not yellow.
6. **History** (from Activity), folded: kept sessions, tap for the recap.
7. Momentum line; link rows: Practice diary, Share the week.

### 5.6 Kinds of practice (one taxonomy, every minutes chart)

| Ledger kind | Shown as (en / he) |
|---|---|
| `technique`, `vocal` | Drills / תרגילים |
| `piece`, `song`, `chart` | Pieces & tunes / יצירות ושירים |
| `improv` | Improvising / אלתור |
| `ear` | Ear & theory / שמיעה ותיאוריה |
| `lesson` | Lessons / שיעורים |
| `game` | Games / משחקים |
| `offapp` | Logged away / נרשם מחוץ לאפליקציה |
| `tool`, `test` | not counted as practice (existing rule) |

Snapshot `minutes` keys (`technique`, `improv`, `repertoire`, `ear`, `games`) map onto the same rows. "Other" appears only for a residue under 5 %. The guard test asserts that no minutes chart has a "Path" label and that "Other" stays under 5 % on the seeded fixture.

### 5.7 What changed (replaces Since the last lesson)

A list, not a table. One row per area that changed in the range:
- the English area name in `<bdi>`;
- at the end, in accent, the main gain: "+4 closed", "Level 1 → 2", or "practised" when only effort is visible;
- a hint line naming what moved, in words:
  - "7 exercises at target tempo, was 3": the zoom-out decision replaces the tempo index with a count at target tempo, which fixes "117 % → 26 %";
  - "Shell voicings in 5 keys, was 2";
  - "42 min, 6 new pieces read".

An area with no gain and no minutes is left out. A drop is never shown. Above the list, one line: "462 minutes · 7 practice days" (only when there are minutes). The teacher's class page uses the same component, with the student's name in the head.

### 5.8 Skills

1. A segmented "Map / Charts" toggle at the top.
2. **Map:**
   - the radar, labels inside the frame (wrapped onto two lines and never clipped), with the English names;
   - then one area list (the Overview rows, with a definition line each);
   - the duplicate two-column grid goes;
   - "Find my level" becomes a quiet row at the end;
   - "My styles" stays, without "not started yet" (a style with nothing done shows its stage count only).
3. **Charts:** the old Over-time skill charts, each in a `ChartFrame` with the §4.8 axes:
   - Where each area stands (status bars);
   - Items move up the ladder;
   - Closeness to target tempo (up to 4 areas, chosen with filter chips);
   - By ear and reading (two small multiples plus the mix bullet);
   - The keys filling up;
   - Language;
   - Improvisation.

   They share the Time tab's range (one stored range).

### 5.9 The owner's WIP, and how the redesign absorbs it

The main checkout has uncommitted work. The redesign keeps all of it and builds on it; nothing is thrown away.

| WIP | What it does | Where it goes |
|---|---|---|
| `src/ui/chartAxis.ts` (new, untracked) | `niceTicks()` round ticks; `useWidth()` real-width SVG | moves to `src/ui/kit/charts/axis.ts` unchanged; every chart uses it |
| `ProgressOverTime.tsx` › `SmallLine` | real width, height 120–200 from width, y ticks with gridlines, date labels about every 70 px | becomes `kit/charts/Line.tsx`, plus start/end anchoring of the first and last date label |
| `PracticeDiary.tsx` › `DayColumns`, the `w8` frame | per-day columns that follow the chosen frame, three layers (deliberate, rest of app, logged), minute ticks | becomes `kit/charts/Columns.tsx`, used by Time › Minutes a day, This week and the diary. The diary's frames become the shared `RangePicker`, and "8 weeks" becomes Quarter. |
| `progress-time.css`, `practice.css` (tick and grid styles) | 11 px tabular ticks, faint grid at 0.5 opacity | moves into `src/kit.css` as `.kc-tick` and `.kc-grid` |

Merge order: the build's first step commits the WIP as is, with the owner's OK, on a branch (or `git apply --3way` per the next-session note), then moves the files. It does not re-implement them.

### 5.10 Copy (Progress)

| Key | en | he |
|---|---|---|
| tabs | Overview · Skills · Time · Badges | סקירה · מיומנויות · זמן · תגים |
| level line | in most areas · Piano | ברוב התחומים · פסנתר |
| ready | Level 3 ready in Technique | מוכנים לרמה 3 ב־Technique |
| promotion | Promotion round | סבב עלייה |
| area hint | 2 of 3 exercises to Level 3 | 2 מתוך 3 תרגילים לרמה 3 |
| this week | This week | השבוע |
| stats | Minutes · Days · Streak | דקות · ימים · רצף |
| delta | +32 vs last week | ‎+32 מול שבוע שעבר |
| goal note | Dashed line: your daily goal, 30 min | קו מקווקו: היעד היומי, 30 דק׳ |
| empty week | Your next practice shows here | האימון הבא יופיע כאן |
| minutes chart | Minutes a day | דקות ביום |
| where | Where the minutes go · Each column: a week | לאן הולכות הדקות · כל עמודה: שבוע |
| plan | Plan vs actual, this range | תכנון מול בפועל, בטווח הזה |
| changed | What changed · Since your lesson day, 1 Dec | מה השתנה · מאז יום השיעור, 1 בדצמ׳ |
| lesson preset | Lesson day | יום שיעור |

---

## 6. Other screens

### 6.1 Today

Keep it as shipped in 0.195.2. Two fixes:
- the freeze notice becomes a one-line `Card` with a `Close` icon and no box;
- "Edit" uses the pencil Paper glyph.

Quests are not added back (Q3). En/he copy is unchanged.

### 6.2 Practice tab

Unchanged groups. The "A taste of …" card becomes a row under Play: **Styles** · "Try Soul & funk, about 5 min" (he: **סגנונות** · "לנסות סול ופאנק, כ־5 דק׳"). The style card no longer shows on Progress or the session end.

### 6.3 Practice tools per course

`COURSE_NAV[course].tools` becomes the course's **strip** (at most 4). "All tools" is always the last tile and opens the full tool list (every tool of every course, grouped Pitch · Time · Listen).

| Course | Strip |
|---|---|
| Ear | Drone, Metronome, Slow down, All tools |
| Voice | Tuner, Drone, Metronome, All tools |
| Piano | Metronome, Chord builder, Slow down, All tools |
| Guitar | Tuner, Metronome, Chord finder, All tools |
| Bass | Tuner, Metronome, Groove, All tools |
| Drums | Metronome, Groove, Slow down, All tools |

This follows the owner's rule: drone and pitch tools in voice and ear; the tuner in guitar, bass and voice, never piano or drums; the metronome everywhere. The side menu's Tools and the menu sheet read the same list plus "All tools" (one registry, `navRegistry.ts`). Mixer and the rest stay reachable from All tools.

| Key | en | he |
|---|---|---|
| tile | All tools | כל הכלים |
| groups | Pitch · Time · Listen | גובה · זמן · האזנה |

### 6.4 Drills hub

- "Find my playing level" changes from a full-width primary to a row at the end.
- The ear/reading mix block moves to Progress › Skills › Charts.
- "Show all (10)" stays.

### 6.5 Running exercise

One secondary style (tonal pill, `md`) for Undo, Play mine, Repeat and Skip. Clear is an `IconButton` (eraser). Done is the primary. "Refresh" becomes "New question" (he: "שאלה אחרת"). It still fits the screen at 390 × 844 and 320 × 640.

### 6.6 Session end

Screenshot: `en-phone-session-end`.
- The headline is this session's measured minutes (one source, §5.2), so not "1 min" after 18.
- The old Toni goes.
- "Your first session is done" shows only on the first session ever.
- The rings become `Stat3` (This week · Momentum · Days).
- The five-week calendar moves to accent tints.
- "How was it?" sits above the sticky actions; the sticky bar has a 12 px spacer and never covers content.
- The style card goes.

### 6.7 Piece coach

- Title: a 2-line clamp at 20 px, with the composer, catalogue and level in a 13 px line, and the composer portrait (§8.4) at 32 px beside it.
- The bar map becomes one row of segments.
- The active-bar highlight is lilac 18 %.
- The score container gets a 12 px inline-start padding, so the brace is never clipped.

### 6.8 Community

No back arrow. When there is no cloud or the learner is signed out, show an empty state: Paper "friends" glyph, "Practise with friends" (he: "מתאמנים עם חברים"), the hint "Sign in to add friends and join the league" (he: "התחברו כדי להוסיף חברים ולהצטרף לליגה"), and a `lg` primary "Sign in" (he: "התחברות"). The league card moves here from Progress.

### 6.9 Level test

Section names = the skill-area names (English, `<bdi>`). Otherwise unchanged.

### 6.10 Badges

Keep the layout. The art is redrawn in Paper (design-elements reminder). Tier dots get a one-line legend ("Dots: tier I–IV"). "Recent" groups repeats ("Streak · 7 and 30 days").

---

## 7. Me and Settings

Mockup: `design-preview/pass/me.html` (Me en/he, the Edit-profile sheet, the Settings hub en/he, Instruments & devices en/he, and wide).

### 7.1 Me

**Problem** (`en-phone-me`, `he-phone-me`):
- course chips with "–" for no level;
- three big tonal buttons (Change nickname · Flag · Picture) that wrap to two lines;
- the country code "IL" overlapping the avatar;
- Badges and Voice check rows that belong elsewhere;
- the profile card repeated in Settings.

**Design (phone):**
1. Title "Me".
2. **Profile card**:
   - avatar 64 px (photo or instrument icon) with a small pencil badge;
   - nickname 18/500;
   - a line with a small SVG flag and the country name ("Israel");
   - an `sm` tonal "Edit profile" at the end of the row;
   - under a hairline, a `Stat3` of courses: "Piano · Level 2", "Ear · Level 1", "Guitar · First steps". With more than 3 courses, it scrolls horizontally; never a "–".
3. A sign-in row, when signed out: "Sign in to save" · "Keep your progress on every device".
4. Group **You**: Find my level · "A short test per course"; Settings · "Account, devices, sound, privacy".
5. Group **Help**: Report a problem · "Something not working? Tell us".

**Edit profile** is a sheet:
- the avatar at 72 px with Photo and Icon buttons (photo opens the existing round crop);
- the Nickname field;
- the Country field (a searchable list, SVG flags);
- the note "Your photo is seen by friends only. Change it in Settings › Privacy";
- Save.

**Wide:** Me on the left (340 px), and the selected Settings category opens beside it (two panes).

| Key | en | he |
|---|---|---|
| title | Me | אני |
| edit | Edit profile | עריכת פרופיל |
| course stat | Piano · Level 2 / First steps | פסנתר · רמה 2 / צעדים ראשונים |
| sign in | Sign in to save · Keep your progress on every device | התחברות לשמירה · ההתקדמות נשמרת בכל מכשיר |
| find | Find my level · A short test per course | מציאת הרמה שלי · בדיקה קצרה לכל קורס |
| settings | Settings · Account, devices, sound, privacy | הגדרות · חשבון, ציוד, צליל, פרטיות |
| report | Report a problem · Something not working? Tell us | דיווח על בעיה · משהו לא עובד? ספרו לנו |
| photo note | Your photo is seen by friends only. Change it in Settings › Privacy. | התמונה גלויה לחברים בלבד. שינוי בהגדרות › פרטיות. |

### 7.2 Settings hub

**Problem** (`en-phone-settings`):
- coloured circles (purple, teal, lemon, pink, sky), with lemon behind a dark icon;
- "Quick tune" with a keys/guitar/voice switch (no bass or drums; the course already decides the instrument);
- "Me & language" mixes identity and language;
- the depth link floats as a purple text link.

**Design:** search, then seven category rows (Paper glyph in a soft square, name, current values as the hint line):

| # | en | he | Holds |
|---|---|---|---|
| 1 | Profile & account | פרופיל וחשבון | sign-in, account safety, plans & prices, admin (for admins) |
| 2 | Practice | אימון | daily goal and days, session length, count-in, cursor, rubato-then-tempo, by-ear/notes rates, my path |
| 3 | Instruments & devices | כלים וציוד | §7.3 |
| 4 | Sound | צליל | instrument sounds, the band, drone sound, volume, mixer |
| 5 | Display & language | תצוגה ושפה | screen language, input and output language, note names, theme, motion, text size |
| 6 | Privacy & data | פרטיות ונתונים | who sees what, photo visibility, recordings kept, practice capture, class notifications, export or delete data |
| 7 | About | אודות | version, what's new, What's inside (depth and maps), image credits (§8.4), edition credits |

Quick tune goes away. Volume lives in Sound, and the mic answer mode in Practice.

### 7.3 Instruments & devices (was Voice check)

**Problem** (`en-phone-voicecheck`): seven numbered developer sections (Environment facts, 20 sample-buffer lines, JSON log, guitar calibration log, data recordings), no statuses, and one primary per section.

**Design:**
1. Group **Check**. One `Card` per device, each with a Paper glyph, name, status dot plus a word, a `sm` tonal action, and a folded "Technical details" (`<details>`, closed by default, LTR `dl`):

   | Device | Status | Action | Technical details |
   |---|---|---|---|
   | Microphone | "Ready · hearing sound" | Test, 8 s | permission, secure context, embedded, peak, pitch |
   | MIDI keyboard | "Connected: Roland FP-30" / "Not connected" | How to connect | access, inputs |
   | Sound output & latency | "Measured: 38 ms" | Measure | output device, sample rate, decoded memory, tier, buffers (the sample list folds into "Loaded sounds (20)") |
   | Speech answers | "Available" | Test ("say five") | API, on-device, the language select |
   | Narrator | "English voice ready" | Play a line | — |

2. Group **My instruments**: one row per course instrument, e.g. Piano (sound, keyboard size), Guitar (tuning, strum calibration), Voice (range). It opens that instrument's settings (moved from "Instrument & input").
3. A folded card **For support: log, report, data recordings**: the check log, Copy report, the guitar calibration log (on/off, export, clear) and data recordings. All of it is kept on the device.

The phone shows only statuses and actions. Nothing technical is visible until it is opened.

| Key | en | he |
|---|---|---|
| title | Instruments & devices | כלים וציוד |
| groups | Check · My instruments | בדיקה · כלי הנגינה שלי |
| tech | Technical details | פרטים טכניים |
| mic | Microphone · Ready · hearing sound · Test, 8 s | מיקרופון · מוכן · נשמע צליל · בדיקה, 8 שנ׳ |
| midi | MIDI keyboard · Not connected · How to connect | מקלדת MIDI · לא מחוברת · איך מחברים |
| latency | Sound output & latency · Measured: 38 ms · Measure | פלט צליל והשהיה · נמדד: 38 מ״ש · מדידה |
| speech | Speech answers · Available · Test | זיהוי דיבור · זמין · בדיקה |
| support | For support: log, report, data recordings | לתמיכה: יומן, דוח והקלטות נתונים |

---

## 8. Library and repertoire

> **Replaced 2026-12-24 (owner approved layout A for both tabs).** The list screens are one frame, `src/ui/RepFrame.tsx`, for Classical and Jazz: the level and what is in progress in one strip, one row that chooses My pieces or a level, the list in two halves. It opens at the level the player works toward (`src/engine/library/openLevel.ts`); this replaces the 2026-12-19 rule. The folding level sections (`foldRule.ts`, `FoldGroup.tsx`), the side column, the composer strip and the essential dot below no longer exist. An essential piece says so in a word. Études too short to count for a level are one row that opens. A filter looks over every level; a level chosen with it on narrows it. The data rules, the portraits (8.3) and the bundling plan (8.4) still hold.

Mockup: `design-preview/pass/library.html` (en/he at 390, the Level sheet, wide).

### 8.1 Problem

Screenshots: `en-phone-library`, `en-phone-library-top`, `he-phone-library`, `en-phone-repertoire-top`.
- The page is 13,700 px tall with no folding.
- Five rows of chips (Type, Level, Composer, Period, Technique) take the first screen.
- An explanatory paragraph sits above the search.
- Row cards are wider than the screen (they overflow the right edge).
- Titles sort as text ("No. 1, 10, 13 … 3, 4").
- There are no composer images.
- On the jazz tab, the title truncates and there are zero counts.

### 8.2 Design (phone)

1. Head: back, "Repertoire", and the Jazz / Classical `Segmented` (order by style focus, unchanged).
2. Search: one field, no inner box.
3. **Filter bar** (one line):
   - `Level: all ▾` opens a sheet: radio rows "All levels · 182", "Level 0 · First steps · 15", "Level 1 · ≈ ABRSM 1 · 22" … The learner's level is marked "Your level".
   - `Composer ▾` opens a sheet: a portrait grid plus search.
   - `Filters ▾` opens a sheet: Type (Pieces · Études · Essential), Period, Technique, as chip groups.

   The active filters show as chips with an X under the bar; "Clear all" appears when there are 2 or more.
4. **Composer strip:** portraits at 52 px with the name under them, horizontal scroll, the most-used composers at this level first. A tap is the same as choosing the composer in the filter.
5. **Continue:** the pieces under way (existing `ContinueList`), one row each with a stage pill.
6. **Level sections**, each a `Card` that folds:
   - head: "Level 2 · Your level", the hint "≈ ABRSM 2–3 · 18 pieces · 2 learning", and a chevron;
   - tap to open or close;
   - default: the learner's level open, every other group closed. Owner 2026-12-19: one fold rule for every list of pieces by level (the classical and guitar libraries, Études, Repertoire's tiers): `engine/library/foldRule.ts`, `ui/FoldGroup.tsx`. What the learner opens by hand lasts the browser session only (never the device), and moving up a level opens the new level's group alone;
   - an open section shows the first 8 rows, then "Show all 18";
   - when a Level filter is set, only that section shows, open.
7. **Piece row:**
   - portrait 40 px;
   - title 15/500 with a 2-line clamp, and an essential dot before it;
   - "Composer · catalogue" in 12 px with one-line ellipsis, both in `<bdi>`;
   - a stage pill at the end ("Tempo ladder", "Learned", "Reading");
   - techniques move into the piece page (they cluttered the line).
8. The explanatory paragraph moves behind an (i) `IconButton` in the head. The essential legend goes into the Filters sheet.

**Sort:** level, then essential, then composer, then **natural order of the title and catalogue** (`localeCompare(…, { numeric: true })`). That fixes "No. 1, 10, 13".

**Overflow fix:** rows `min-width: 0`, the title clamp, and the catalogue ellipsis. A sweep asserts no horizontal scroll at 320 px.

**Wide:** a 260 px filter column (search and the composer portrait grid only; owner 2026-12-19: no Level radio list on wide, the folding level sections on the right are the levels, one fold rule), and on the right the sections with rows in two columns. The phone keeps its "Level: all" chip and sheet. The jazz tab at wide (owner 2026-12-19): the "Pick a piece" pane shows only with the first pick; before that the list takes the width.

The jazz tab gets the same level sections (its tiers Foundations · Blues & progressions · Standards · Advanced fold the same way), with no "0/n" counts before the first tune: "3 tunes" instead of "0/3".

| Key | en | he |
|---|---|---|
| search | Search a piece or composer | חיפוש יצירה או מלחין |
| filters | Level: all · Composer · Filters | רמה: הכול · מלחין · מסננים |
| your level | Your level | הרמה שלך |
| section hint | ≈ ABRSM 2–3 · 18 pieces · 2 learning | ≈ ABRSM 2–3 · 18 יצירות · 2 בלמידה |
| show all | Show all 18 | הצגת כל ה־18 |
| continue | Continue | ממשיכים |
| level 0 | First steps | צעדים ראשונים |
| sheet note | Pick one level or all. Your level is marked. | לבחור רמה אחת, או את כולן. הרמה שלך מסומנת. |

### 8.3 Composer portraits: the files

The rule: public-domain **artworks** only. That means paintings, drawings, lithographs, or photographs made before 1930 whose author died more than 70 years ago, on Wikimedia Commons, tagged PD-Art / PD-old-100 / PD-old-70 / PD-old-auto-expired / PD-US-expired. Never CC BY, CC BY-SA, GFDL, or a modern photo of a statue or bust.

How the files were checked:
- Each file was checked on 2026-12-08 through the Commons API (LicenseShortName, artist, date, PD category). The rendered file pages were not opened.
- The download script re-checks the licence at download time and refuses any file whose licence is not on the allow-list.
- Source pattern: `https://commons.wikimedia.org/wiki/File:<file>`.

The library has 30 composer keys, from the content files, with piece counts:

| Composer (pieces) | Commons file | Artwork | Licence on Commons | Use |
|---|---|---|---|---|
| Czerny (70) | `Czerny_2_part.jpg` | Josef Kriehuber, lithograph, 1833 | PD-Art (PD-old-100-expired) | yes |
| Bach (25) | `Johann_Sebastian_Bach.jpg` | E. G. Haussmann, 1748 | PD-Art (PD-old-100-expired) | yes |
| Burgmüller (19) | `Friedrich_Burgmüller.jpg` | Fr. Meyer, c. 1840 | PD-Art (PD-old-100) | yes |
| Giuliani (14) | `Mauro_Giuliani.jpeg` | engraving via NYPL Digital Gallery 1169097; artist and date not stated | PD-old | glyph until the NYPL record is checked (Q8) |
| Chopin (13) | `Frederic_Chopin_photo.jpeg` | L.-A. Bisson, daguerreotype, 1849 | PD-old-100-expired | yes |
| Carcassi (11) | `Matteo_Carcassi_(1792-1853).jpg` | artist and date not given | PD-old | glyph until provenance is found (Q8) |
| Mozart (7) | `The_Mozart_Family_-_Wolfgang_Amadeus_Mozart_headshot.jpg` | J. N. della Croce, c. 1780 (crop of the family portrait) | PD-Art (PD-old-auto-expired) | yes |
| Mertz (7) | `J._K._Mertz.jpg` | anonymous, before 1856 | PD-Art (PD-anon-70-EU) | yes (US basis: published before 1930) |
| Horetzky (7) | none found | — | — | glyph |
| Beethoven (7) | `Joseph_Karl_Stieler's_Beethoven_mit_dem_Manuskript_der_Missa_solemnis.jpg` | J. K. Stieler, 1820 | PD-Art (PD-old-100-expired) | yes |
| Schumann (6) | `Robert_Schumann_1839.jpg` | Josef Kriehuber, lithograph, 1839 | PD-Art (PD-old-100-expired) | yes |
| Carulli (5) | `Ferdinando_Carulli.jpg` | after A.-L. Girodet, 1820 | PD-Art (PD-old-100) | yes |
| Tchaikovsky (4) | `Tchaikovsky_by_Reutlinger_(cropped).jpg` | Émile Reutlinger, photograph, 1888 | PD-old-70-expired, CC-PD-Mark | yes |
| Petzold (4) | none (no authentic portrait) | — | — | glyph |
| Clementi (4) | `Muzio_Clementi.jpeg` | Thomas Hardy, 1794 | PD-Art (PD-old-auto-expired) | yes |
| Sor (3) | `Fernando_Sor.jpg` | G. Engelmann after J. Bordes, lithograph, c. 1825 | PD-scan (PD-old-100) | yes |
| Liszt (3) | `Franz_Liszt_by_Herman_Biow-_1843.png` | Hermann Biow, daguerreotype, 1843 | PD-old | yes |
| Coste (3) | `Napoleon_Coste.jpg` | anonymous photograph, c. 1870 | PD-old | yes (pre-1930) |
| Mendelssohn (2) | `Felix_Mendelssohn_Bartholdy_by_Eduard_Magnus_(1833).jpg` | Eduard Magnus, 1846 | PD-Art (PD-old-auto-expired) | yes |
| Kuhlau (2) | `Friedrich_Kuhlau.gif` | Christian Horneman, 1828 | PD-Art (PD-old-auto-expired) | yes (small GIF; check sharpness at 96 px) |
| Kníže (2) | none found | — | — | glyph |
| Joplin (2) | `Scott_Joplin_in_1912.jpg` | unknown photographer, 1912 | PD-US-expired | yes |
| Debussy (2) | `Claude_Debussy_by_Atelier_Nadar.jpg` | Atelier Nadar, 1890–1910 (restoration marked PD) | PD-old-80-expired, CC-PD-Mark | yes |
| Brahms (2) | `JohannesBrahms_(cropped).jpg` | C. Brasch, photograph, 1889 | PD-old, PD-US-expired | yes |
| Scriabin (1) | `Scriabin_1909_Cropped.jpg` | Charles-Louis Klary, photograph, 1909 | PD-US-expired | yes |
| Schubert (1) | `Franz_Schubert_by_Wilhelm_August_Rieder_1875.jpg` | W. A. Rieder, 1875 (after his 1825 watercolour) | PD-Art (PD-old-100-expired) | yes |
| Sanz (1) | rejected: `Gaspar_Sanz.jpg` is CC BY 4.0. Only the 1674 title page exists (`Instrucción_de_música_sobre_la_guitarra_española.jpg`, PD-old-100-expired) | — | — | glyph (a title page is not a face; Q7) |
| Milán (1) | no portrait; frontispiece `Frontispiece_Libro_de_música_de_vihuela_de_mano_intitulado_El_maestro_by_Luis_Milan.jpg` (1536, PD-Art PD-old-100-expired) | — | — | glyph (Q7) |
| Anonymous (5), Traditional (1) | — | — | — | glyph |

**Result:** 21 portraits, and 9 keys with the Paper glyph. Those 9 keys cover 46 of about 234 pieces (two of them, Giuliani and Carcassi, may move to portraits after Q8).

**The glyph.** It is a Paper-style tilted notehead with a quill, in the accent on the soft square, the same size as a portrait. It is not initials: the owner asked for portraits instead of initials, and a uniform glyph reads as "no portrait" rather than as a broken image.

### 8.4 Bundling plan

1. `scripts/portraits/portraits.json`: one record per composer key, with `file`, `artist`, `year`, `licence`, `sourceUrl`, and `crop` (a square face box as fractions of the image, set by hand once).
2. `scripts/portraits/build.py` (Python, run with `-I`, downloads into a fresh `.claude/downloads/portraits/` folder):
   - calls the Commons API for the file's `extmetadata`;
   - **refuses** unless `LicenseShortName` is in the allow-list (`Public domain`, `PD-old*`, `PD-Art*`, `PD-US-expired`, `CC-PD-Mark`) and nothing CC BY or CC BY-SA is present;
   - fetches the 640 px thumbnail;
   - crops the face box and writes `public/composers/<key>.webp` at 96 px (list rows, 2× for 48 px) and `<key>@2x.webp` at 192 px (the strip, the coach), as WebP q78 with no metadata;
   - expects about 4–9 KB per file, so about 300 KB for the whole set; it is precached with the app shell.
   - The owner pre-approved downloads of legal PD material ([[piece-downloads-standing-ok]]).
3. `src/content/composerPortraits.ts` (generated): `{ key: { src, src2x, artist, year, licence, sourceUrl } }`. A composer missing from the map renders the glyph.
4. `<ComposerPortrait k size>`:
   - an `<img>` with `alt=""` (decorative; the name is beside it);
   - `loading="lazy"`, a round crop and a 1 px `--line` ring;
   - the glyph on error;
   - the same tone in dark mode (a portrait is not tinted).
5. Settings › About › **Image credits**: the list of artist, year, Commons file and "Public domain". PD needs no credit, but it is good practice and records the provenance.
6. A guard test in vitest, run on its own: every entry has a licence in the allow-list and a `commons.wikimedia.org` source, and every library `composerKey` either has a portrait or is on the glyph list.

---

## 9. Owner questions (plain language, each with my default)

1. **Setup: Settings or Me?** I'd move the "Voice check" page into Settings, as "Instruments & devices", and keep Me short: profile, find my level, settings, report. *Default: yes, Settings.*
2. **The new name for Voice check.** "Instruments & devices" / "כלים וציוד". *Default: that name.*
3. **Today's quests.** They duplicate the daily workout goal and add two more small counters. Retire them? *Default: retire.*
4. **The "A taste of …" style card.** Move it to a "Styles" row in Practice, and off Progress and the session end? *Default: yes.*
5. **League and streak tiles on Progress.** The league goes to Community; the streak stays in the top bar and in This week. *Default: yes.*
6. **Progress tabs.** Four tabs (Overview · Skills · Time · Badges) instead of five; Activity joins Time, and the skill charts join Skills. *Default: yes.*
7. **Composers without a real portrait** (Petzold, Horetzky, Kníže, Sanz, Milán, Anonymous, Traditional). Show the same Paper note-glyph rather than a title page or woodcut. *Default: glyph.*
8. **Giuliani and Carcassi.** Their Commons portraits are marked public domain but name no artist or date. Use the glyph until I confirm the source? *Default: glyph for now.*
9. **Library levels.** Open only your own level, with the others folded? *Decided: yes. 2026-12-19: nothing is remembered per device; a hand-opened group lasts the browser session.*
10. **Minutes a day as columns, not a line.** *Default: columns.*
11. **Piano tools.** The tuner and drone leave the piano strip but stay in "All tools". *Default: yes.*
12. **Level shows "after your first exercises" after weeks of practice.** The level view needs drill results the snapshots don't carry. Should the build also make Overview fall back to "Level 0, practising" with the effort line, so it never reads as empty? *Default: yes, and a separate engine check that real practice feeds the levels.*

---

## 10. Build order (agent-hours)

Estimates are in agent-hours, already shortened by the 4–7× overestimate seen before ([[definition-of-done]]). Each step ships through the release skill with a green CI.

| # | Step | Contents | Hours |
|---|---|---|---|
| 1 | Absorb the WIP | commit the owner's chart WIP (with OK), and move it into `kit/charts` | 0.5 |
| 2 | Component kit | Button scale, Card/Rows, Chip/Select chip, Segmented, IconButton/Close, Sheet tidy, Bar/Pill/Stat3/Dot, Paper row icons; `kit.css`; a crawl test for retired classes (it reports first, then fails) | 3 |
| 3 | Chart kit | ChartFrame, axes, Columns, Line, Stacks, Bullets, Heat, RangePicker, palette; contrast check | 2.5 |
| 4 | Progress | tabs (4); Overview (level hero, areas, This week, one week source); Time (range, minutes, where, plan vs actual, What changed, calendar, history); Skills (map/charts); the kinds taxonomy; tests for one number per fact and no zeros | 5 |
| 5 | Me + Settings + devices | Me; the Edit-profile sheet; 7 categories; Instruments & devices with technical folds; deep links from mic and MIDI moments | 3 |
| 6 | Library | portraits pipeline (script, map, component, credits, guard), filter bar and sheets, folding levels, natural sort, overflow, wide layout, jazz tiers | 3.5 |
| 7 | Tools per course | the strip registry, All tools page | 0.5 |
| 8 | Screen leftovers | session end, Today notice, exercise secondaries, Drills hub, piece coach title and highlight, Community empty state, level-test names, badge legend | 2.5 |
| 9 | Wide layouts | Progress and Me two columns, library side column, games 4-up | 1.5 |
| 10 | Crawl | screenshots of every screen at 390 and 1280, en and he; contrast and yellow sweeps (light and dark); overflow at 320; principle sweep tests; one review round | 2 |
| | **Total** | | **≈ 24** |

**Order rationale.** Steps 2–3 first, so every later screen uses the kit, with no second look. Progress (4) is the owner's main pain. Steps 5–6 are the other two mocked screens. Leftovers and the crawl close the pass with no remnants ([[redesign-no-leftovers]], [[no-two-layers]]).

**Runs in parallel.** Step 6's portrait script can run beside step 4. At most two heavy agents run at once.


## Amendment 2026-12-08 (owner review): the radar stays, no duplicated list

- The 2-D skill radar is kept: it is the signature view of the skill map. Skills tab = full radar (labels, dashed course-level ring, tap an area to open it) above the area rows with bars and sub-area progress.
- Overview does NOT repeat the area list: it shows a compact radar card (120 px radar + strongest area + next to work on + "All areas") that opens Skills. Wide Overview shows the labelled radar in the left column.
- Mockup updated (design-preview/pass/progress.html).
