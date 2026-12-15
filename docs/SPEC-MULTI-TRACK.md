# SPEC-MULTI-TRACK v0.4 (2026-12-16): a course with 1, 2 or 3 chosen tracks, in every surface

Doc status: draft — v0.4 redesigns "What's next" (§2.3) after the owner found the column version confusing (2026-12-16): one card per track built for the one question "what is required of me next?": a single highlighted Do next row with Start, then only the areas that reach the next level (now → needed, what is left), a positive "Already at Level N" line, a shared area tagged in each card where it blocks (no shared band), one plain sentence on a held track; v0.3 records the owner decisions of 2026-12-16 on the mockup: skill map = option A (table, a column per track), tabs dropped; an area outside a track is an empty cell in the normal style (no dashed "only in" mark, no "empty" legend item); no switch to view one track anywhere on the skill map or progress; one radar per track with only its own areas as axes, side by side at 1280, stacked at 390; the path is a "What's next" section in the Progress overview with a column per track; the held-by example fixed; v0.2 records the owner answers of 2026-12-15 (Q1 main and secondary tracks in pick order, display order and first lead only; Q2 open until the mockup; Q3, Q4, Q6, Q7 approved; Q5 in principle; Q8 no "keep both?" prompt, rebalance instead); v0.1 for owner review: the code inventory of every surface that reads a course, area or sub-area level or a track; the N-track design per surface; the learning organisation (workout, level test, placement, path, spiral, debrief, badges, teacher); the engine and data consequences, the build order and the new T4 scope of SPEC-TRACKS; 8 owner questions (2026-12-15)

Docs only. No app code, no mockup (mockups follow the owner's review of this text). Builds on SPEC-TRACKS v0.5 (**TR**: S shared core, V per-track cells, O track-only areas, a level per track, §3 display, §4 add/remove, §5 what reads the track), SPEC-SOLO-PIANO v0.4 (**SOLO**) §1. Related: SPEC-SKILL-MAP (**SM**), SPEC-LEVEL-TEST (**LT**), SPEC-DAILY-ALLOCATION (**DA**), SPEC-PRACTICE-BY-SUBAREA (**PBS**), SPEC-LEVELS-BY-COMBINATION (**LBC**), SPEC-STANDARDS-LIBRARY (**STD**), SPEC-BADGES, SPEC-SOCIAL, SPEC-DIAGNOSTIC-FEEDBACK (**DF**), SPEC-PROGRESS-MODEL (**PM**). Code read at `redesign-v2` a521dd166.

**Owner decisions 2026-12-16 (v0.3, on `docs/mock-multi-track.html`):** (1) the skill map is option A, decided (§2.1); (2) an area outside a track shows an empty cell in that track's column, in the normal style; an empty cell is not a mark and has no legend item (§2.0 rule 6, §2.1); (3) no switch to view one track anywhere on the skill map or progress: one radar per track, each with only that track's own areas as axes, side by side at 1280 and stacked at 390 (§2.1); (4) no Path screen: "What's next" in the Progress overview, one card per track (§2.3; v0.4 replaced the columns); (5) the held-by example is "Classical ready for 6, held at 5 by Technique · scales" (§2.0 rule 4, §2.1).

**Owner answers 2026-12-15 (v0.2):** Q1 main + secondary tracks in pick order (§2.0 rule 1, §2.9); Q2 open: the owner decides between table and tabs after the mockup (§2.1 keeps both); Q3 lead track rotating: approved (§3.1); Q4 ladder per track: approved, inside the progress screen (§2.3); Q5 long level test split: yes in principle, the length rule is set when the level test is built (§3.2); Q6 friends, league and class see all tracks: approved (§2.7, §2.8); Q7 level-up badge once per track: approved (§3.7); Q8 no "keep both tracks?" prompt: the engine rebalances and never asks (§3.1). §6 lists the answers.

**Decided before this spec (not asked again):** tracks are equal in level rules and in time (V and O minutes equal over the week), a level per track (TR §1, §3). **Owner 2026-12-15 (Q1):** the learner has a **main track and secondary track(s)**, in the order picked; "main" changes **only** the display order and which track opens the lead rotation, never a level rule, a pass rule or the minutes (§2.0 rule 1); TR Q1 Latin required in Jazz from L3; TR Q2 classical period variety 2 periods from L3, 3 from L5; TR Q3 electives ≤ 20 % of jazz-styled content; a classical-only learner's path hides the jazz levels; XP is track-neutral (TR §5); the teacher may suggest tracks and the student approves (TR §5); the interim display (the higher track) is replaced by this spec.

## תקציר בעברית

- **מסלול ראשי ומשניים (החלטת הבעלים 2026-12-15):** לפי סדר הבחירה. הראשי רק מוצג ראשון ופותח את סבב ההובלה; הזמן, כללי הרמה וההתקדמות שווים לכל המסלולים.
- **כל מסך שמראה רמה מקבל את אותה תשובה ממנוע אחד:** רמת הליבה המשותפת, ורמה לכל מסלול. במסלול אחד אין שינוי במראה. בשניים או שלושה: "פסנתר: קלאסי 5 · ג׳אז 3", בלי ממוצע ובלי "הגבוה מביניהם".
- **מפת הכישורים (הוחלט 2026-12-16, אפשרות A):** טבלה, תחום בכל שורה ומסלול בכל עמודה. תחומים משותפים (טכניקה, מגע) מופיעים פעם אחת לרוחב כל העמודות. תחום של מסלול אחד (ליווי, אלתור) מופיע רק בעמודה שלו; בעמודות האחרות התא ריק, בסגנון הרגיל ובלי סימן. שלוש עמודות נכנסות ב־390 פיקסלים. אין מתג למסלול אחד: רדאר לכל מסלול, רק עם התחומים שלו, זה לצד זה במחשב ואחד מתחת לשני בטלפון.
- **"מוחזק על ידי":** כשהליבה המשותפת עוצרת מסלול, המסך אומר מה עוצר ומה חסר ("קלאסי מוכן לרמה 6, ומוחזק ב־5 על ידי Technique · סולמות").
- **האימון היומי:** הליבה המשותפת בכל אימון. בכל אימון מסלול אחר מוביל, ומאזן שבועי שומר על חלוקה שווה. מסלול שהוזנח מוביל באימון הבא. אף פעם לא שואלים "להשאיר את שני המסלולים?" ואף פעם לא מסירים לבד.
- **מבחן הרמה:** החלקים המשותפים פעם אחת, אחר כך כל מסלול. אם המבחן ארוך מדי, המסלול השני נשמר להמשך (אושר עקרונית; כלל האורך ייקבע כשנבנה המבחן).
- **מסלול חדש:** מקבל את הליבה המשותפת ואת מה שכבר עבר, ומבחן קצר רק לחלקים שלו. הסרת מסלול מסתירה אותו ושומרת הכול.
- **מה הלאה (v0.4):** אין מסך דרך. בסקירת ההתקדמות חלק "מה הלאה", בנוי לשאלה אחת: מה נדרש ממני עכשיו? כרטיס לכל מסלול (אחד מתחת לשני בטלפון, זה לצד זה במחשב), הראשי ראשון. בכל כרטיס: "ג׳אז · הבא: רמה 4"; שורה מודגשת אחת "הצעד הבא" עם כפתור; אחר כך רק התחומים שמביאים לרמה הבאה (עכשיו → נדרש, ומה נשאר); ושורה חיובית "כבר ברמה 4: …". תחום משותף מופיע בכל כרטיס שבו הוא עוצר, עם תווית "משותף · נספר בשניהם"; אין פס משותף. מסלול מוחזק נפתח במשפט אחד. (המילה "מסלול" שמורה ל־track.)
- **תגים, ליגות, רצף:** נקודות ניסיון ורצף לא תלויים במסלול. תג עליית רמה ניתן פעם לכל מסלול (לכל מסלול רמה משלו).
- **8 השאלות נענו ב־2026-12-15 (§6);** שאלה 2 (מפת הכישורים) נסגרה ב־2026-12-16: טבלה.

## 0. The rule in one paragraph

Every place that shows or reads a level asks **one engine function** (`trackLevels`, §4.1) and gets the same shape for every course: the shared-core (S) level, then one entry per chosen track (level, uncapped level, what holds it, its area rows). A course without tracks (Ear today) is the same shape with one implicit track and no S line, so no surface has a one-track branch and a two-track branch: a list of 1, 2 or 3 entries is drawn the same way. Each surface reads one of three things, by what it is about:

| The surface is about | It reads | Example |
|---|---|---|
| **the person** (my level, my profile, a friend, a student) | every track, in track order (§2.0) | progress hero, Me, league row, teacher card |
| **an item** (a drill step, a piece, a tune, a key) | that item's track (`itemTrack`), or the S level for an S item | offer gate, By key gate, Classical library "your level", a tune's chip |
| **an area or sub-area** | the area's row per track; S rows once | skill map, area screen, By topic |

Never an average of tracks (it describes no real ability: Classical 6 · Jazz 2 averaged to 4 hides both). Never the higher one, except as the back-compat field for old app versions (§4.3).

## 1. Inventory from the code (what each surface does today with tracks)

The course record today is `tracksOf(settings, course)` (`src/engine/styleFocus.ts:150`), read from the style focus until a picker writes `Settings.courseTracks` (`styleFocus.ts:123`; nothing in `src/ui` writes it yet). `shownTracks` (`src/engine/tracks.ts:23`) feeds the progress stores in `src/ui/App.tsx:571-572` as `{ track: first, tracks: all }`. Only `keys` has tracks (`src/engine/styles.ts:187`). **Name clash:** `Settings.track` already exists and means the intake path ('explorer', 'hobby', …: `src/storage/progress.ts:656`, read at `src/ui/Home.tsx:106`, `src/ui/Path.tsx:161`); the course record must never be called `track` in settings.

### 1.1 Engines and data paths

| # | Engine / data path | Today with two tracks | Cite |
|---|---|---|---|
| E1 | Area rows (`courseAreas`) | The **interim higher-of rule**: each area row shown is the higher of the tracks' rows; per-track rows are kept in a side map (`trackRowsOf`). | `src/engine/progressView.ts:1222-1235`, `:1219` |
| E2 | Course level (`courseView`) | The higher of the tracks' majorities. | `progressView.ts:1297-1301` |
| E3 | Stored course high-water (`axisWrite`) | Stores the higher track's high-water in one `courseHW`; applies the S cap. One `LevelUp` per course rise, no track field. | `src/engine/axisWrite.ts:105-112`; `src/engine/progressModel.ts:263-272` |
| E4 | Per-track levels (`trackLevels`) | Built (T2): S level, each track's level, `heldBy`. **Nothing in `src/ui` calls it.** The second track has no stored high-water (derived from records only). The S level = the lowest counted row among S-only areas (Technique, Touch). | `src/engine/trackLevels.ts:25-109` |
| E5 | Out-of-track rows | A one-track learner's O area of the other track is marked `outOfTrack` and not counted. | `progressView.ts:532`, `:622`; `progressModel.ts:120` |
| E6 | Which item counts where | `itemTrackTag`, `itemInTrack`, `itemTrack` (S always; O own track; V own tags + `shared`). | `src/engine/tracks.ts:56-100` |
| E7 | Offer gate | V/O item at its own track's area, S at the highest of the learner's tracks. | `src/engine/offer/gate.ts:54-59` |
| E8 | Practice-by-sub-area gates | First track's own rows (not the higher-of), plus `byTrack` V gates for the second track. | `src/ui/courseProgress.ts:110-140`; `src/engine/practice/subGate.ts:25-54` |
| E9 | By key / key index | Window and gate per track (`subWindow`, `gateOf` with `itemTrack`). | `src/engine/drills/keyIndex.ts:707`, `:723`; `src/engine/drills/stages.ts:727` |
| E10 | Daily allocation (DA) | Each area's share = the mean of its tracks' columns (T3). No notion of which track a segment's material comes from; the plan's improv slot is "repertoire" when the focus main is classical. | `src/engine/dailyAllocation.ts:175-192`; `src/ui/dailyPlan.ts:373`, `:428-431`, `:578-580` |
| E11 | Style weights | Track split; "the first track leads" on ties. | `styleFocus.ts:244-245`, `:351-354` |
| E12 | Level test sections | **Ignores tracks**: both callers ask `strandsFor(inst, 'both')`, which gives jazz chords, jazz comping and Lines to everyone (a classical-only learner gets jazz sections). | `src/ui/Drills.tsx:4517`; `src/ui/levelTestWrite.ts:191`; `src/engine/drills/levelTest.ts:283-297`, `:713` |
| E13 | Badges | Level badges read `LevelUp` by course and area (no track). | `src/engine/badgeCatalog.ts:583-633` |
| E14 | Social payload `course_levels` v2 | `{ l, u, a }` per course from the shown (higher-of) view. | `src/ui/App.tsx:1623`; `src/engine/progressModel.ts:393-401`; `src/cloud/social.ts:289` |
| E15 | Path input | Jazz units by `jazzFocusOn` (focus main = jazz), not by tracks. | `src/ui/Path.tsx:202`; `src/engine/jazzFold.ts:45` |
| E16 | Old dyn-name course level | Rating-based `courseLevel` / `courseLevels`, no UI caller found: a leftover to check (no two layers). | `src/engine/courseSocial.ts:155-170` |

### 1.2 Screens

| # | Surface | Today with two tracks | Cite |
|---|---|---|---|
| S1 | Home / Today | No level shown on Today; the workout card follows E10. | `src/ui/Home.tsx:98-110` |
| S2 | Course start / opener | Style chips (`SelfRatings` with `StyleFocus`) are the only track choice. | `src/ui/CourseStart.tsx:153-156` |
| S3 | Path / units | One path; jazz by E15. | `Path.tsx:202`, `:623` |
| S4 | Skill map + radar | Rows and level from E1/E2 (higher-of); `MyStyles` block by style, not track. | `src/ui/SkillMap.tsx:90`, `:272`, `:354`, `:451`, `:537` |
| S5 | Progress hero, radar card, week line | One course level (E2) + ABRSM hint for it. | `src/ui/ProgressOverview.tsx:42-69`, `:103-110`; `src/ui/AreaProgress.tsx:29-37`, `:330-351`, `:394` |
| S6 | Area screen rows | One row per area (E1). | `AreaProgress.tsx:215-281` |
| S7 | By key | Reads the first track only (`progressStores().track`). | `src/ui/ByKey.tsx:50`, `:308-311` |
| S8 | By topic | "Ahead" marks read the first track. | `src/ui/TopicTree.tsx:235` |
| S9 | Key page / matrix | Gates E8. | `src/ui/PracticeKeys.tsx:255-259` |
| S10 | Exercise level bar | One course view (E1). | `src/ui/LevelBarContexts.tsx:31`, `:57`, `:87` |
| S11 | Debrief + level-up moment | `LevelUp` records, no track. | `src/ui/session/WorkoutDebrief.tsx:170`; `src/ui/LevelUp.tsx:52`, `:113` |
| S12 | Level test summary / retest | Area rows, no track. | `src/ui/LevelTestSummary.tsx:79`, `:200` |
| S13 | Profile / Me chips | One number per course (`courseLevelsOf`). | `src/ui/Profile.tsx:425`; `src/ui/MeScreen.tsx:114-125`; `src/ui/CourseLevels.tsx:14-41`; `src/ui/courseProgress.ts:81` |
| S14 | Friends / league row | `myLevel` = one number per course. | `src/ui/Friends.tsx:224`, `:399` |
| S15 | Teacher card | Chips from `course_levels` (E14). | `src/ui/TeacherView.tsx:256`, `:312`; `src/engine/teacherView.ts:207` |
| S16 | Classical library "your level" | The course number (higher-of), not the classical track. | `src/ui/ClassicalLibrary.tsx:142` |
| S17 | Settings | Style chips per course; no track picker. | `src/ui/SettingsScreen.tsx:220-228` |
| S18 | Style taster | Tastes styles from the focus. | `src/ui/StyleTaster.tsx:120-135` |
| S19 | Streak, what's new, class notifications | No level or track. | `src/ui/Streak.tsx`, `src/ui/Changelog.tsx`, `src/ui/ClassBell.tsx` |
| S20 | Compare (week vs week) | One course level. | `src/ui/Compare.tsx:120-133` |
| S21 | Onboarding / intake | Sets `Settings.track` (the intake path, not a course track). | `src/ui/Onboarding.tsx:105-110`; `src/ui/Intake.tsx:157` |

**What this means:** the engine half (E4–E11) exists; the screen half reads one merged number everywhere. A two-track learner today sees, e.g., "Piano Level 5" with the Classical rows of Repertoire and the Jazz rows of Comping mixed in one list, and a level test with jazz sections even if only Classical is chosen.

## 2. Per surface: the N-track design

### 2.0 Shared presentation rules (every surface)

1. **Track order: main track first, then the secondary track(s), in the order the learner picked them** (owner Q1, 2026-12-15). The main track is the learner's own mark; it sets **only** (a) the display order on every surface (columns, chips, lines, debrief, friends, teacher) and (b) which track opens the lead rotation (§3.1). It never changes a level rule, a pass rule, the S cap, the minutes ledger or progress. The learner changes it in the course settings "Tracks" row (§2.9). The **track that leads today's session** (§3.1) is marked separately, where it matters (Today, the workout). A friend's or student's tracks are shown in that person's own order.
2. **The level of a track** is written "Classical · Level 5" in full, "Classical 5" in short form. **A course with tracks** is "Piano: Classical 5 · Jazz 3". One track: "Piano: Level 5", exactly as today.
3. **Hebrew and isolates:** track names are translated (קלאסי, ג׳אז), like style names today; area names stay English, each in its own `<bdi>`. Each "track + level" pair is its own unit; the separator `·` sits **outside** any isolate, so no isolate holds a list. A track name never shares an isolate with an area name.
4. **The S cap ("held by").** When a track's uncapped level is above its shown level, the surface says what holds it, in DF's form, never a bare "not yet": "Classical is ready for Level 6, held at 5 by Technique · scales (shared): 3 keys left." (The S level caps every track alike, so it can hold only a track whose own areas are above it: here S = 5 holds Classical, ready for 6, while Jazz 3 is below the cap.) The measured value and the target come from the held sub-area's own next-level line (PM `nextLevelLine`).
5. **No level yet in a track** is never "0" or "—": it uses today's words for a row without a level ("Starting", "first level in progress", `AreaProgress.tsx:207`), with the count to the first level.
6. **A legend for every set of marks.** The marks this spec adds: *shared* (an S row spanning all tracks: "Counts in every track"; in "What's next" a tag "Shared · counts for both", §2.3), *held* (the cap mark: "Held by the shared core"), *leads today* (the session's lead track). Each screen that shows any of them shows its legend under the table. An area outside a track is an **empty cell** in that track's column, in the normal style: it is not a mark and has no legend item (owner 2026-12-16).
7. **Width.** Up to 3 tracks: columns (§2.1). From 4 tracks (none planned): the layout is set when such a course is specified; never a switch that hides a track (owner 2026-12-16). The 390 px budget: 16 px margins → 358 px; area-name column 104 px (the longest English area name, "Sight-reading", fits at 14 px); 3 track columns × 84 px. A cell holds the level number and at most one mark; words go below the table, never in a cell.

### 2.1 Skill map (S4) and progress (S5, S6)

**Decided (owner 2026-12-16): option A, one table, an area per row, a track per column** (`docs/mock-multi-track.html`). Option B (tabs) is dropped.

```
Piano                       Classical      Jazz
                            Level 5 (held) Level 3
Technique   ───────── 5 · shared ─────────
Touch       ───────── 6 · shared ─────────
Time                        6              4
Harmony & voicings          6              3
Comping                                    3
Solo piano                  6              3
Improvisation                              2
By ear                      5              3
Sight-reading               6              3
Repertoire                  6              3
Classical is ready for Level 6, held at 5 by Technique · scales (shared): 3 keys left.
Legend: shared = counts in every track · (held) = held by the shared core
```

- An **S-only area** (every sub-area S: Technique, Touch, `trackLevels.ts:25`) is one merged cell across the columns. A **mixed area** (Time, By ear, Sight-reading, Repertoire, Harmony, Solo) has a cell per track: its level differs by track through its V sub-areas. An **O area** has a cell in its own track only; the other columns are empty cells in the normal style (blank, not a dash, a zero or a dashed mark); an empty cell is not a mark and gets no legend item.
- Tapping a cell opens the **area screen** (S6) in the same table language: S sub-areas once at the top, merged across the columns, then the V and O sub-areas with a column per track. No switch.
- **Radars (owner 2026-12-16):** one radar per track, never a switch and never overlaid. Each radar's axes are only that track's own areas (S and its V and O areas); an area outside the track is not an axis there, so there is no zero spike. Same style for each; each titled with its track name and level (the track name in its own `<bdi>` in Hebrew). Side by side at 1280 (under the table), stacked at 390 (below the table). One line under them names the shared areas: "Technique and Touch are shared: the same in each radar."
- **A one-track learner's other-track areas** (E5) sit in a closed section under the table, "Areas outside your track", with any level earned there (access stays open; they never count). Nothing changes for them otherwise.
- **Track header link:** the track header row (the column titles) carries a small "Change" link (HE "שינוי") that opens the course settings "Tracks" row (§2.9). App-chrome size (memory `minimal-app-buttons`), not a button.
- **The hero card (S5):** "Piano: Classical 5 · Jazz 3" with one ABRSM hint per track (TR §3: classical grades for Classical; ABRSM Jazz piano grades exist only up to Grade 5, so above Level 5 the Jazz hint is left out rather than invented); the week line names rises per track ("Jazz · Harmony rose to Level 3").
- **`MyStyles`** (`SkillMap.tsx:537`) becomes the electives block inside the Jazz column's area screen (electives live inside Jazz, TR §1), not a separate style list.

**Option B (tabs): dropped** (owner 2026-12-16): a tab hides a track, and no surface of the skill map or progress may switch to one track.

### 2.2 Home / Today (S1) and the course opener (S2)

- **Today:** no level line (as today). The workout card names the lead track in one short line: "Today: Jazz leads · shared core 10 min". One track: no line.
- **Course opener** (animated): the course title, then one line per chosen track with its level, in track order. First visit: the track picker (§2.9) is the opener's last page.

### 2.3 What's next (S3): one card per track in the Progress overview (v0.4, owner 2026-12-16)

**There is no Path screen** (IA 2026-12-07). The route `'path'` redirects to the Progress overview and its **"What's next"** section (HE **"מה הלאה"**; never "מסלול", which means track).

**v0.4 redesign.** The v0.3 columns (a shared band across the columns, 2–3 steps per track from different areas, "For Level N" boxes at the foot) left the owner, reading as a player, more confused. The section now answers one question: **"what is required of me next?"**

- **One card per track**, main track first (§2.0 rule 1). At 390 the cards are stacked; at 1280 they sit side by side. A one-track learner sees one card.
- **Title:** "Jazz · next: Level 4" / "ג׳אז · הבא: רמה 4", with "now Level 3" at its end. Track names are translated; area names stay English, each in its own `<bdi>`; a list of area names is never one isolate (§2.0 rule 3).
- **Held sentence** (a held track only, first line of its card): one plain sentence in DF form, e.g. "Classical is ready for Level 6 once scales reach 6: 3 keys left." / "קלאסי מוכן לרמה 6 כשהסולמות יגיעו ל־6: נשארו 3 סולמות."
- **Do next:** ONE highlighted row, the single most useful action for this track now: area · what exactly, then what is left, measured vs target ("Comping · bossa voicings — 3 keys left (9 of 12 clean)"), with a **Start** button (HE "להתחיל"). The engine picks it: on a held track the shared item that holds it; otherwise the needed area with the least left (`nextLevelLine` of its sub-area), ties broken by the lead rotation (§3.1).
- **What the next level needs:** a short checklist headed "For Level 4: 3 more areas at 4" ("לרמה 4: עוד 3 תחומים ברמה 4"). Because the course level is the majority rule (PM §2.3), it lists only the areas that get the player there, closest first, one row each: area name, the sub-skill and what is left in plain words ("2 tunes", "3 keys"), and **now → needed** ("3 → 4"). When other areas one step away would do as well, one line names them: "Or, in place of one of them: Solo piano, By ear, Sight-reading". When every listed area is required (e.g. Rock 4 → 5 needs Technique for the cap and the 4 areas at 4), the head says "these 5 areas at 5". An area below the next level that is not needed is not listed (Classical piano: By ear 5 under Level 6). On a held track whose only missing area is the Do next, the checklist is left out: the held sentence and Do next already say it.
- **Already there:** one positive line, "Already at Level 4: Technique, Touch, Time". Left out when no area is there yet (no zeros).
- **Shared areas:** an S area appears **in each card where it blocks**, tagged **"Shared · counts for both"** ("משותף · נספר בשניהם"; with 3 tracks "counts for all" / "נספר בכולם"); done once, it counts in every track (one record, PM "one engine"). No shared band. The tag is the only mark of the section; when it is shown, the legend under the cards explains it: "one area for every track: one practice counts in each". With no tag on screen there is no legend.
- "Where it sits" from an item page lands on this section (no track to select: every track is shown).
- A classical-only learner's card already hides jazz levels (decided).
- One interleaved list (alternating track steps) is rejected: levels are per track. The interleaving lives in the daily workout (§3.1).
- Mockup: `docs/mock-multi-track.html` slide 5 (Piano Classical 5 · Jazz 3; Guitar fixture Classical 3 · Jazz 2 · Rock 4).

### 2.4 By topic, By key, the key page (S7–S9)

- **By topic:** the sub-area list keeps its order (PBS §6.1). An S sub-area is one row. A V sub-area is one row with a level per track ("Connecting chords · Classical 5 · Jazz 3"), and opening it asks nothing: it opens the track that leads today, with the switch. An O sub-area shows its track's name. "Ahead" marks (`TopicTree.tsx:235`) read each row's own track (today: the first track).
- **By key:** a key's V items come from the session's lead track (§3.1), S items are shared, so a key session never mixes two tracks' V items in one take. The key ring's "keys left" for a V row is per track; "done for Level N" counts per track. Fix: `ByKey.tsx:310` reads `progressStores().track` (the first track); it must read the lead track.

### 2.5 Exercise level bar (S10)

The bar names the level the item counts toward: an S item shows the shared level; a V or O item shows its track ("Jazz · Harmony · Level 3"). Read through `itemTrack` (E6). The bar never shows the other track.

### 2.6 Debrief and level-up (S11)

- **Lines per track, S first:** "Shared: Scales 2 keys clean." then "Classical: …" then "Jazz: …", in track order, each one line (memory `practice-feedback-short`). A track not practised this session gets no line (no zeros).
- **Level-ups name the track** when the rise is a track's: "Jazz · Level 4", "Jazz · Harmony · Level 3"; an S rise names no track ("Scales · Level 4 · counts in every track"). A shared rise that releases a held track shows both moments in one card ("Scales reached Level 4, so Jazz reached Level 4").
- Unified debrief engine (memory `unified-debrief`): the track is one more field on its lines, not a new debrief.

### 2.7 Profile, Me, friends, league, compare, Classical library (S13, S14, S16, S20)

- **Chips (Me, Profile, course switcher):** two lines inside the chip when the course has more than one track ("Piano" / "Classical 5 · Jazz 3"); text must fit (memory `text-fits-buttons`); 3 tracks wrap to a third line, never shrink below the minimum size.
- **Friends and the league row:** a friend's chosen tracks and their levels, short form, in that friend's track order (owner Q6: approved).
- **Compare:** one column per track.
- **Classical library "your level"** (`ClassicalLibrary.tsx:142`) reads the Classical track (an item surface, §0); the standards library reads Jazz. A learner without that track sees the library at the S level plus any earned items, with no "your level" line.

### 2.8 Teacher (S15)

The student card shows all the student's tracks, "Piano: Classical 5 · Jazz 3" in the student's track order (owner Q6: approved), and per-track area chips; the teacher may suggest adding or removing a track; the student approves (TR §5). A student's removed track is not shown (its records are kept, §3.5). Homework assigned from a V item carries its track.

### 2.9 Track choice: onboarding, course start and settings (S2, S17, S21)

- **One picker** (course start and course settings): "What do you want to play on the piano?" with the course's tracks as toggles (1 to N, at least one), then the optional "Songs & grooves (pop & rock)" switch (TR §1), then Jazz electives (inside Jazz only). It writes `Settings.courseTracks` (never `Settings.track`, the intake path) as an **ordered list: the first entry is the main track**, the rest are secondary in pick order. Style chips stay only for courses without a track table.
- **Course settings "Tracks" row** (designer decision, owner Q1): one row that opens the picker above plus a "Main track" choice among the chosen tracks (shown only with 2+ tracks). Reachable from course settings and from the "Change" link on the skill-map track header (§2.1). Under the main-track choice, one line:
  - EN: "Main track: shown first and leads first. Time stays equal; levels and progress don't change."
  - HE: "המסלול הראשי: מוצג ראשון ומוביל ראשון. הזמן נשאר שווה, והרמות וההתקדמות לא משתנות."
  - The line is helper text, not a button: it wraps (two lines at 390 px in both languages), never truncates. Where an English track name appears inside Hebrew text (a track with no Hebrew name yet), it sits in its own `<bdi>`; no isolate holds the list of tracks.
  - Changing the main track takes effect from the next session (the current session's lead is not changed mid-session) and changes nothing stored except the order.
- **Adding** shows one line on what happens: "Jazz starts from your shared core (Level 4) and what you have already passed in it. A short check can place you higher." **Removing** shows: "Classical is hidden. Everything you earned stays and comes back if you add it again."
- **The style taster** (S18) tastes the other track for a one-track learner and the electives inside Jazz (TR §5).

### 2.10 Streak, what's new, notifications (S19)

Streak: track-neutral, no change. What's new: one small entry (memory `whats-new-small-icon`) "Each track now shows its own level". Notifications that name a level (class, level-up) name the track by §2.0 rule 2.

## 3. Learning organisation

### 3.1 Daily workout composition (DA)

- **S minutes** in every session, as today (DA's shares for S sub-areas; doses for Time and Touch unchanged).
- **V and O minutes** follow a **lead track** per session (owner Q3: approved). *Option A (chosen):* the lead track takes about 70 % of the session's V and O minutes and the other track(s) the rest; the lead rotates each session (round-robin over 2 or 3 tracks, extending memory `lead-rotation-rule`). The rotation **opens with the main track** (first session after the tracks are chosen, and after a change of main) and then follows track order; this is the main track's only effect on the workout. *Option B:* every session splits V and O minutes equally. *Why A:* a classical piece or a standard needs a block of time to reach a clean run; equal halves of a 20-minute session leave about 5 minutes for each track's repertoire, and two style switches per session cost warm-up. The weekly split stays equal through the ledger (next point).
- **The balance ledger per track** (DA's ledger gets a track key): minutes of V and O per track over the last 7 sessions. The track furthest below its equal share leads the next session, overriding the rotation.
- **A neglected track** (the learner skips its segments or ends sessions early when it leads; owner Q8, 2026-12-15): **never ask, never auto-remove.** No "keep both tracks?" prompt (it invites dropping a goal). Instead:
  - the engine keeps rebalancing: the ledger above makes the neglected track lead the next session, again and again until its share recovers;
  - **swap today's lead in one tap:** the workout card's lead line ("Today: Jazz leads") carries a small "Swap" action that makes the next track in order lead this session, with no question and no warning; the ledger records the minutes actually played, so the swapped-out track leads again soon;
  - the **weekly summary** shows each track's minutes as information only (§3.6), phrased positively with the next goal in that track ("Next in Classical: …", the track's `nextLevelLine`), never a zero, a "0 min", a "missed" or a guilt line;
  - removal happens only by the learner, in the course settings "Tracks" row (§2.9, §3.5).
- **Electives** take ≤ 20 % of jazz-styled minutes inside Jazz (decided). **Latin** from L3 and **period variety** are requirements of the level gates (decided), and the plan picks them through the existing gap logic; this spec adds nothing there.
- **N = 3:** the same rule; the lead takes 60 % and the other two 20 % each.

### 3.2 Level test (LT)

- **Order:** S sections once (hands, touch, pulse and meter, melodic ear, reading below L4), then each track's V and O sections, in track order (main first). A section that is V is run once per track with that track's material (chords: classical cadences, then ii–V–I).
- **Length cap** (owner Q5: yes in principle; **the final length rule is set when the level test is built**, 25 minutes is the working value): the test plan estimates its length before it starts. If the S part plus all tracks would exceed the cap, the test runs S plus the first track, and the next track waits as a "Continue the test: Jazz" card that resumes where it stopped (memory `never-lose-progress`).
- **Fix now (E12):** `strandsFor(inst, 'both')` gives jazz sections to a classical-only learner. The sections must come from the tracks (S strands + each chosen track's strands), with the Comping-classical section filed as Solo (LT v2.13 note).
- **Result screen** (S12): the §2.1 table, filled with the test's placements; the "lower my start" control per area row stays, per track.

### 3.3 Placement when adding a track

The new track's level starts from the S core and the items of its V and O sub-areas already passed (TR §4), with no stored high-water. The app offers a **track-only check**: the new track's V and O sections, never the S sections again (they are known). The check is skippable; skipping starts the track at what the records give.

### 3.4 Spiral, By key and By topic with two tracks

- **By key** (spiral, one key rotating through exercises): a key session uses the lead track's V items plus S items (§2.4). The 12-key coverage of a V sub-area is counted per track; S keys count once.
- **By topic:** a topic session stays in one sub-area; for a V sub-area it uses the lead track unless the learner switches.
- **The variation layer** (licks, feels) enters only from the lead track's material.

### 3.5 Removing or pausing a track

Hidden from every person surface (§0). Records, badges and the stored track high-water are kept; re-adding restores the level shown before (TR §4). DA drops its minutes; the level test drops its sections; items of that track stay playable (access stays open) and earn XP, never a level.

### 3.6 Goals

The weekly goal stays one goal in minutes, track-neutral. The week summary shows minutes per track as a split bar with a legend, as information only (no per-track goal; a per-track goal would penalise the lead rotation's short weeks). Under it, one positive line per track with that track's next goal ("Next in Classical: …"); a track with no minutes this week gets only its next-goal line, never a zero or a guilt line (§3.1, memory `no-discouraging-zeros`).

### 3.7 Badges, leagues, XP

- **XP and leagues:** track-neutral (decided). One weekly league per course (memory `leagues-per-course`).
- **Level badges** (E13): `LevelUp` gets a `track` field. **Owner Q7 (approved): a level-up badge per track**, since each track has its own level: "Piano · Jazz · Level 5" and "Piano · Classical · Level 5" are two badges, each naming its track. An area level badge follows the row it is about: an S area once (one row, counts in every track), a mixed or O area once per track row. The catalogue keeps its definitions; the badge instance is keyed by track (absent track = S or a course without tracks), so a one-track learner sees no change.

## 4. Data and engine consequences

### 4.1 The one engine API

`trackLevels(course, src, tracks)` (`trackLevels.ts:88`) becomes the only source of a course level for screens. Changes:
1. **A stored high-water per track** (`courseHW(course, track)`), so the second track's shown level never drops either (today it is derived from records only, `trackLevels.ts:97`).
2. **Courses without tracks** return one entry and `shared.level = null` (already so, `trackLevels.ts:89-92`); screens draw it with the same component.
3. **The interim higher-of rule is removed** from `courseAreas` (`progressView.ts:1222-1235`), `courseView` (`:1297-1301`) and `axisWrite` (`:105-108`). `courseView` keeps serving one track (or a course without tracks).
4. **`LevelUp.track`** (optional; absent = S or a course without tracks).
5. **Per-course scope tables:** `SUB_SCOPE` is typed on `PianoSubId` (`subAreas.ts:235`); it becomes a table per course in the course registry (TR §1 "one engine for every course"), so guitar, bass, voice and drums add tracks by data only.
6. **The S level** stays as built (the lowest counted S-only area). The tracks' own gates already require their S sub-areas, so the cap only matters for the S-only areas. Recorded here; not an owner question.

### 4.2 Migration (owner's accounts only, no users)

The stored `courseHW` (today the higher track's) goes to the track whose own majority produced it (the arg-max at the last write); the other track seeds from its records. Nothing shown drops. `Settings.courseTracks` is written once from `tracksOf` (the focus mapping) so the record stops depending on the style focus.

### 4.3 The social payload

`course_levels` v3 per course: `{ l, u, a, s?, t?: { [track]: { l, u, a } } }`. `s` = the S level, `t` = per track. `l` stays the higher track's level **for old app versions only** (it is what v2 readers show); new readers use `t`. The server function accepts the new keys with no schema change (jsonb).

### 4.4 Build order (tasks)

1. **MT1 engine:** ordered `Settings.courseTracks` (first = main; order only), per-track high-water, `LevelUp.track`, remove the higher-of rule (§4.1 items 1, 3, 4); migration (§4.2). Tests: a track's shown level never drops; S rise releases a held track; one-track learner unchanged (goldens).
2. **MT2 picker:** `Settings.courseTracks` writer; course start, the settings "Tracks" row with the main-track choice and its line, add/remove lines, the skill-map "Change" link (§2.9). Style chips leave the piano.
3. **MT3 shared UI parts:** `TrackLevelsLine` (the pairs, isolates per pair, short and full form), `TrackTable` (≤ 3 columns, S merged, O single, legend), the held-by line. Mockups first (owner), then build.
4. **MT4 person surfaces:** hero, chips (Me, Profile, switcher), compare, friends, teacher, `course_levels` v3.
5. **MT5 area surfaces:** skill map table (option A), one radar per track (no switch), area screen with a column per track, By topic rows, exercise level bar.
6. **MT6 item surfaces:** By key lead track, Classical library and standards "your level", "What's next" with one card per track in the Progress overview (§2.3).
7. **MT7 workout:** lead track opening with the main, ledger per track, one-tap lead swap, weekly per-track minutes with next goals; no neglect prompt (§3.1, §3.6).
8. **MT8 level test:** sections from tracks (fixes E12), length rule (set at build) and resume, track-only placement check.
9. **MT9 debrief, level-up, badges per track** (§2.6, §3.7); what's new entry.
10. **MT10 sweeps:** a principle test that no screen reads `courseView(...).level` or `courseLevelsOf` for a course with tracks (all go through `trackLevels`); E16 leftover checked and removed if dead. Screenshots per CLAUDE.md (Hebrew and English, 390 and 1280) for 1, 2 and 3 tracks (3 with a test fixture course).

### 4.5 What changes in SPEC-TRACKS

- **T4** now means this spec's MT1–MT10 (was: "the UI for two levels, the held-by cap and the area rows per track").
- **§3 Display** points here; "a two-track learner sees both" stays, and the order is main track first, then secondary tracks in pick order (§2.0 rule 1); "main" is display order and first lead only.
- **§4** gains the track-only placement check (§3.3) and "pause = remove".
- **§5** gains rows: "What's next" (a card per track), debrief and level-up (track named), the social payload (v3), the exercise level bar, the Classical and standards libraries.
- **§6** adds the per-track high-water and `LevelUp.track`; notes the `Settings.track` name clash.

## 5. Generalising to other courses

The same engine and the same components: a course declares its tracks and its scope table (TR §7). Guitar (classical, jazz, maybe rock) or drums (jazz, groove) get the table, the picker, the lead rotation and the per-track test with no new screen code. Ear has no tracks and is drawn as one implicit track. A future course with 4+ tracks gets its layout when it is specified, never a switch that hides a track (§2.0 rule 7).

## 6. Owner answers (2026-12-15)

1. **Track order:** a main track and secondary track(s), in the order picked. "Main" changes only the display order and which track opens the lead rotation; tracks stay equal in level rules and time. Changed in the course settings "Tracks" row, also from the skill-map "Change" link (§2.0 rule 1, §2.9).
2. **Skill map with two tracks:** the table (A), decided 2026-12-16; tabs dropped; one radar per track, no switch (§2.1).
3. **Daily workout:** a rotating lead track, equal over the week: approved (§3.1).
4. **Path:** no Path screen; 2026-12-16: a "What's next" section in the Progress overview, no switch; v0.4: one card per track with one Do next, the areas the next level needs and a shared tag (§2.3).
5. **Level test length:** a long test splits the next track into a later sitting: yes in principle; the length rule is set when the level test is built (§3.2).
6. **What friends, the league and a class see:** all tracks with levels: approved (§2.7, §2.8).
7. **Level-up badge:** one per track, each track has its own level: approved (§3.7).
8. **A track you skip:** never ask "keep both tracks?", never auto-remove; the engine rebalances, the learner can swap today's lead in one tap, the weekly summary shows minutes per track positively with each track's next goal; removal only in settings (§3.1, §3.6).
