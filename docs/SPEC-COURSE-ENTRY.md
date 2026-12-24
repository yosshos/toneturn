# SPEC-COURSE-ENTRY v0.2 (2026-12-18): one course-entry flow (first entry, add a course, a course's tracks and settings), fully registry-driven

Doc status: canonical — approved: 2026-12-18 owner; v0.2, D1–D9 with the defaults, D5 reversed (goal and answer modes per course), calibration in the instrument check; build after the mockup is approved (2026-12-18)

Builds on: SPEC-COURSE-REGISTRY.he v8 (**CR**, the course registry), SPEC-TRACKS v0.7 (**TR**), SPEC-MULTI-TRACK v0.4 (**MT**, §2.9 the picker), SPEC-WORKOUT-SUBAREA v0.2 (**WS**, §2.1 one engine, §9 item 2: a course without a track table is one track), SPEC-LEVEL-TEST-ADAPTIVE v0.4 (**LTA**, the scope sheet), SPEC-COURSE-START (**CS**), SPEC-STYLE-FOCUS (**SF**). Code read at `redesign-v2` 245f4bfc4 and the unmerged track-row branch `worktree-agent-a00c3e29bbfb17ba8` at dc7bb487d (marked **[B]**).

## תקציר בעברית

**מה מבקשים:** כניסה ראשונה לאפליקציה, הוספת קורס, ושינוי המסלולים בתוך קורס. שלושתם עוברים באותה זרימה אחת.

**הזרימה:**
1. בוחרים קורס.
2. בוחרים את המסלולים שלו. בפסנתר: קלאסי, ג׳אז, ואפשר להוסיף פופ ורוק. בגיטרה ובשירה: שורה אחת מתוך ג׳אז, קלאסי, פופ ורוק.
3. עונים "איפה אתם?".
4. בודקים שהכלי נשמע.
5. בוחרים: בדיקת רמה או התחלה מאפס.

כל צעד נשמר מיד. חזרה אחורה או טעינה מחדש ממשיכות מאותו מקום. קורס נוסף רק אחרי "המשך" במסך המסלולים. "חזרה" לפני זה לא משנה כלום.

**בתוך כל קורס** יש מקום אחד להגדרות הקורס. הכותרת היא "מסלולים" ומתחתיה האפשרויות, בלי שאלה. בהגדרות הכלליות לא נשאר שום פריט של קורס מסוים:
- בלוק המסלולים נמחק מההגדרות הכלליות.
- "הכנה לבגרות" עוברת להגדרות של קורס השמיעה.
- "חבילות נוספות" עוברות לשורה "בנוסף" בקורס השמיעה. "ג׳אז ובארי האריס" ו"מיקוד ג׳אז" נעשים פריט אחד: ג׳אז. בקורסי הכלים, מסלול הג׳אז הוא זה שאומר את זה.
- דירוג "משמיעה ומתווים", מאמן האצבעות ו"לבנות מחדש את היחידה הבאה" עוברים להגדרות הקורס.
- **עדכון 18.12:** גם "מטרה", "הצעד החדש" ו"דרכי מענה" עוברות להגדרות הקורס. לכל קורס רשימת מטרות משלו, והמטרה משפיעה על סדר המסלול של הקורס הזה בלבד. כל קורס מציג רק את דרכי המענה שיש לו תוכן בשבילן: בפסנתר אין "בלי שירה", כי בפסנתר לא עונים בשירה.
- בהגדרות הכלליות נשאר רק מה שמשותף לכל האפליקציה: חשבון, פרטיות, שפה ותצוגה, צליל, כלים וציוד, זמן האימון, עזרים בתרגילים (הרשימה המלאה והסיבות בסעיף 6).
- **כלל אחד ברישום:** כל הגדרה מצהירה אם היא של האפליקציה או של קורס. מסך הגדרות הקורס מציג את הגדרות הקורס ששורת הקורס ברישום מתירה. נתונים בלבד, בלי קוד לכל קורס.

**כיול תזמון בבדיקת הכלי (עדכון 18.12):** כשמנגנים את הצליל הראשון כדי לבדוק שהכלי נשמע, כיול התזמון רץ מיד שם, במקלדת MIDI או במיקרופון. זה אותו מנוע כיול שכבר קיים. שורה אחת אומרת איפה מריצים אותו שוב: הגדרות › כלים וציוד › (שם הכלי) › כיול תזמון. יש מצבים לכיול, לסיום ולכישלון (שוב או דילוג).

**מנוע אחד:** קורס חדש או מסלול חדש הם נתונים בלבד:
- שורה ברישום;
- התוכן שלו (אילו תרגילים שייכים למסלול, טקסטים של פתיחת הקורס).

אין שינוי בקוד, במסכים או בבדיקות. מסלול בלי תוכן לא מוצג. בדיקה אוטומטית מוסיפה קורס מדומה ומסלול מדומה ומוודאת שהכול עובד. כל עובדה נשמרת פעם אחת. לכן נמחקות הרשימות הכפולות שבקוד היום: שמות המסלולים, ברירת המחדל "ג׳אז", סדר התצוגה וחלוקת הזמן לפי קלאסי וג׳אז.

**ההמלצה שלי:** בכניסה הראשונה בוחרים קורס אחד בלבד. קורסים נוספים מוסיפים מתוך האפליקציה, באותה זרימה. הסיבות:
- מגיעים למוזיקה מהר יותר.
- יש פחות בחירות לפני ההצלחה הראשונה.
- גם היום רק הקורס הראשון באמת מתחיל.

**ברירת המחדל למסלול:** אין בחירה שקטה. המסלול מסומן מראש מתוך הרישום (היום: ג׳אז), והוא תמיד מוצג למשתמש.

השאלות הפתוחות, כל אחת עם ברירת מחדל, נמצאות בסעיף 9.

---

## 0. The rule in one paragraph

One flow model (`courseEntry`) drives three entries: the first entry, adding a course, and changing a course's tracks. Every screen in it renders from the registry: the course list, the track options, the extras, the course's own settings and the course-start texts. Nothing in the flow, the screens or the tests names a course id or a track id. Every step writes its answer at once, so Back and reload resume where the learner was. Global Settings holds nothing that belongs to one course. Each course has one **Course settings** place, opened from inside the course. Adding a course or a track is data only: its registry row plus its content data, with no logic change (§3). A sweep test proves this by adding a fake course and a fake track.

## 1. Current state (file:line evidence)

### 1.1 The three entries today

| Entry | Where | What it does | Problem |
|---|---|---|---|
| First entry | `src/ui/Onboarding.tsx` steps `welcome → taste → courses` (`:86`) | multi-select course list (`visibleCourses()`), then `finish` (`:131`) stores `courses`, `activeCourse = picked[0]`, and `courseStart` **only for the first** course | Several courses are picked, but only the first one starts. The others show their welcome card later, on their first visit (`App.tsx:836`). The step and the picks are `useState` only (`:127-128`), so a reload goes back to the start (breaks [[never-lose-progress]]). |
| Course start (tracks, "Where are you?") | `CourseStart.tsx` `CourseWelcome` `:86`, `SelfRatings` `:154` [B] | The track picker shows only inside `SelfRatings` (`:173` [B]). That screen opens only for `RATED_COURSES` (`channelPlan.ts:33`: keys, guitar, bass, drums) **and** only when the report is not "new" (`CourseStart.tsx:117` [B]). | A beginner on piano never picks a track and silently gets jazz. The **voice** course has rows ([B] `registry/index.ts:120`) but is not a rated course, so it **never** shows the picker at course start. The picked record lives in `useState` until Continue (`:160` [B]), so a reload loses it. |
| Add a course | `CourseSwitcher.tsx` `CourseSheet` `:34`, "New course" `:69` → `App.tsx` `pickCourse` `:826` | The course is added and made active **on tap**. The welcome card opens only if the course was never started (`:836`). | No Back that undoes the add. Not the same flow as the first entry: it skips the course step and the track step of `CourseWelcome`'s caller. |
| Change tracks | `SettingsScreen.tsx` `MyPath` | redesign-v2 `:222-235`: a global "Tracks" block lists **every** course with tracks, each under the question "What do you want to play on the …?". [B] `:224-228`: only the active course's picker, still inside global Settings → Learning → My path. The skill map's "Change" link goes to `#/settings/learning` (`SkillMap.tsx:306` [B]). | Tracks are a course fact shown in global Settings. The question wording is still there (`TrackPicker.tsx:59` [B]). |
| Level test entry | `App.tsx` `findLevel` `:3862` → `LevelTestScopeSheet` (`LevelTestSummary.tsx:345`), whole course preselected | reached from `FirstWin` (`CourseStart.tsx:448`) and `CourseStartHero` (`:618`, only for report "well") | Fine. The entry flow reuses it unchanged. |
| Full questionnaire | `Intake.tsx`, `intakeDraft.ts` steps (`:8`) incl. `plays` (`Intake.tsx:430`), `goal`, `leave` (packs, `:480`) | Settings → "Retake the questionnaire" | It asks again what the course and track already say (instrument, goal, jazz pack). |

### 1.2 Every hard-coded course or track list or name check that blocks "data only"

The entry flow, the picker and the course settings must read only the registry. The table lists each literal that stands in the way, and what replaces it (§4).

| # | File:line | Literal | Replaced by |
|---|---|---|---|
| L1 | `styles.ts:184` [B] | `type TrackId = 'classical' \| 'jazz' \| 'pop'` | `TrackId` derived from `TRACK_DEFS` ids (as `CourseId` is derived from `COURSE_IDS`) |
| L2 | `styles.ts:186` [B] | `DEFAULT_TRACK = 'jazz'` | the course row's `defaultTracks` (§4.2) |
| L3 | `styleFocus.ts:115` [B] | `TRACK_IDS = ['classical','jazz','pop']` | `TRACK_IDS` derived from `TRACK_DEFS` |
| L4 | `styleFocus.ts:132-133` [B] | `JAZZ_SIDE` (5 styles), `ELECTIVE_OF_STYLE` | each track row's `styles` and `electives` |
| L5 | `styleFocus.ts:173` [B] `rowOfStyle` | classical / jazz-side / else pop | the first track whose `styles` include the style |
| L6 | `styleFocus.ts:212-230` [B] `trackShares`, `tagWeight` | return fields named `classical`, `jazz` | equal share per chosen track, keyed by track id |
| L7 | `styleFocus.ts:276-278` [B] `improvModeOf`, `inJazz` | `'classical'` → repertoire; `includes('jazz')` | track row `improv: 'improv' \| 'repertoire'`. `inJazz` is read through the track's `styles`. |
| L8 | `styles.ts:199` [B] `trackOfTag` | returns `'classical' \| 'jazz'` | the tag's track = the tag's prefix, checked against `TRACK_DEFS` |
| L9 | `TrackPicker.tsx:34` [B] | `SHOW_ORDER = ['classical','jazz','pop']` | `TRACK_DEFS` order (one display order, stored once) |
| L10 | `TrackPicker.tsx:42, 59` [B] | sung check through `modes[0].instrument`, question text per course | the heading "Tracks" (no question) |
| L11 | `TrackPicker.tsx:17-26` [B] | "starts from your shared core" | the add / remove lines stay (MT §2.9). They name no track id. |
| L12 | `registry/index.ts:120,154,170` [B] | `rows: ['jazz','classical','pop']` in three course rows | `tracks: [...]` with `pick: 'one'` (§4.2; rows and tracks become one field) |
| L13 | `styles.ts:192-197` [B] | `hasTracks` / `hasRows` / `courseRowIds`, two concepts | one `courseTrackDefs(c)` + `pick` |
| L14 | `CourseStart.tsx:35, 41` | `LISTENING = c === 'ear'`, `c === 'voice'` verbs | the course row's `entry.verb` (play / sing / know) |
| L15 | `CourseStart.tsx:89` + `channelPlan.ts:33` | `RATED_COURSES` (4 literals) gate the ratings **and** the track picker | the track step no longer depends on it. Ratings read the row's `entry.selfRatings`. |
| L16 | `CourseStart.tsx:243-268` | `SETUP_TX: Record<'keys'\|'guitar'\|'bass'\|'voice'>`, `course === 'drums'` | the instrument row's `setup` texts (`INSTRUMENT_DEFS`, CR §4.1) |
| L17 | `courseStart.ts:263, 273, 316, 391, 489` | `PROMISE`, `LADDER`, `PERSONAL_GOALS`, `TASTES`, `JAZZ_WELL` as `Record<CourseId,…>` | content tables, reached through the course row's `entry` key (§4.3) **and the learner's track** (amended 2026-12-19, AUDIT-FIRSTRUN B1: a classical-only pianist read "Comp a jazz blues" and played a 12-bar blues as the first take because the tables were keyed by course only). Keyed by (course, track): `TRACK_ENTRY[course][track]` holds promise, ladder, personal goals, tastes and day-3 moments; a learner of one track reads that track's row, a learner of two reads the course default (registry `defaultTracks`). A track of a course with a track set and no row is a test failure with a named gap (`entryGaps()`), never a fallback to another track's text, Ear or piano. The classical-track text is drafted, owner to approve. |
| L18 | `courses.ts:45-52` | `COURSE_DISPLAY` (name, short, color, glyph, goal, plays, note) | moves into the registry row (CR already plans it). `goal` is removed (§6). |
| L19 | `Onboarding.tsx:111, 119` | `inst === 'guitar' \|\| 'bass' \|\| 'keys' \|\| 'strings'`, `c === 'keys' \|\| …` | the course's instrument from `modes[0].instrument` |
| L20 | `App.tsx:830` `pickCourse` | `c === 'keys' ? 'piano' : c === 'guitar' \|\| …` | the same: `modes[0].instrument` |
| L21 | `App.tsx:3463` `openLevelTest` | `c === 'voice'` | the course row's `levelTest.runner` (`'drills' \| 'vocal' \| 'ear'`) |
| L22 | `Intake.tsx:322-325, 430` | `plays` list and instrument picking | the `plays` step leaves the questionnaire (§6, D7) |
| L23 | `SettingsScreen.tsx:218-221` | "Exam prep (in the Ear & theory course)" | Ear's course settings (§6) |
| L24 | `SettingsScreen.tsx:587` | `c === 'keys' \|\| c === 'drums'` for the finger coach | the course rows' `settings: ['fingerCoach']` |
| L25 | `path.ts:94-95, 155-179` | `Pack`, `PACKS`, `Goal`, `GOALS`, `GOAL_PACKS` | Ear's extras (`TRACK_DEFS` rows of kind `extra`, §4.2). The goal is derived (§6). |
| L26 | `SettingsScreen.tsx:187`, `Intake.tsx:314-317` | `goal === 'exam'` → `switchCourse('ear')`; `goal === 'jazz'` → Ear jazz focus | removed with the goal (§6) |
| L27 | `SettingsScreen.tsx:173-268` `MyPath` (v0.2) | one global Goal select (all 8 goals), one global Path-mode seg, one global pair of answer-mode chips | the course row's `goals`, `answers`, and the setting scopes (§3.5) |
| L28 | `courses.ts:236, 252` (v0.2) | `courseGoal`: `courseOf(c).goal` constant; `courseInput`: `noSing: c === 'voice' ? false : …` | the learner's course value (`courseSet[c]`), the row's `goals[0]` as the default, the row's `answers` |
| L29 | `CourseStart.tsx:243-325` `SETUP_TX`, `PlayCheck` (v0.2) | the check ends at the first note; no timing calibration; the take's gate asks later, in the first timed take | the instrument row's `setup.cal` text and the shared gate card (§5, instrument check) |

**v0.2 finding (code read 2026-12-18).** The global Goal select does not change any course's path order today. `pathInputFrom` (`Path.tsx:162`) reads `s.goal`, but `courseInput` (`courses.ts:249`) overwrites it with `courseGoal(c)`, which is the course's constant (`courses.ts:46-52`), or `exam` / `jazz` in Ear. The select reaches the path only through `defaultPacks(track, plays, goal)` (`jazzFold.ts:41`, `Path.tsx:174`), that is, the jazz, production and maqam packs. So the global select shows a choice that does nothing to area weights. Moving it into each course makes it do what it says.

**Out of scope here.** About 80 `Record<CourseId, …>` tables across `src/` are owned by CR and ratcheted by `tests/courseWiring.test.ts`. This spec does not move them. It owns the entry flow, the picker and course settings, and it adds its own sweep (§8 T1). A new course still needs its content: the taste lesson, the ladder, the drills. "Data only" means the flow needs no code. The content is data the row points to.

## 2. The flow

### 2.1 One pending entry, then per-course stamps

Two stored things carry the whole flow.

1. **`Settings.courseEntry`** (new): one pending entry, before a course is committed.

   ```
   { kind: 'first' | 'add', course: CourseId | null, tracks: CourseTracks | null, at: ISO }
   ```

   - E1 writes `course`. E2 writes `tracks`. Nothing else changes yet.
   - Settings exist on the device before any account (Onboarding writes them today), so the record is stored and synced like every Settings field.
   - An entry older than 7 days is dropped (§7 item 17).
2. **`Settings.courseStart[c]`** (today) after commit, plus one new stamp, `startChoice`.

**Commit:** Continue on E2 (or on E3 when E2 is skipped). In one write it:
- adds `c` to `courses` (first entry: `courses = [c]`);
- sets `activeCourse = c`;
- writes `courseTracks[c] = courseEntry.tracks` (or the row's defaults);
- sets the course's instrument (today's `pickCourse` side effect, `App.tsx:830`, read from the row);
- writes `courseStart[c] = { fromOnboarding? }`;
- clears `courseEntry`.

Before commit nothing outside `courseEntry` has changed. This replaces the separate `tracksAt` stamp: a committed course is past E2 by definition, so "tracks done" is stored once.

```
pending:   course (E1) → tracks (E2)                      [Settings.courseEntry]
committed: where (E3) → ratings → setup → start (E4) → taste | test → win → done   [Settings.courseStart[c]]
```

| Stage | Done when (derived by `stageOf`, never stored as a name) | Skipped when |
|---|---|---|
| `course` | `courseEntry.course` set | add entry: set by the tap |
| `tracks` | the course is committed | the row offers ≤ 1 track and no extras (drums today) |
| `where` | `report` set (written **on tap**, not after the ratings) | — |
| `ratings` | **`ratingsAt`** set, or `entry.selfRatings` off, or report `new` | as said |
| `setup` | `setupAt` set or `setupNeeded` false (today) | no input (Ear) |
| `start` | **`startChoice`** set | report `new` → `zero` |
| `taste` | `tasteDoneAt` (today) | `startChoice = 'test'` |
| `test` | `levelTested(c)` (`courseStart.ts:213`) **or** `winSeenAt` | `startChoice = 'zero'` |
| `win` → `done` | `winSeenAt` (today). After a test, the test's own summary is the win and sets `winSeenAt`. | — |

More rules:
- A test left with no open sitting and no result clears `startChoice`, so the learner is back on E4 and nothing is lost.
- `legacy` still means `done`. `fromOnboarding` keeps its meaning.
- Ratings are written per tap to `channelSelf[c]` (today they are written only on Continue, `CourseStart.tsx:88-90`, `useState`).
- `stageOf` stays the one function that says where a course stands. It moves to `courseEntry.ts`.

### 2.2 First entry

`welcome → taste` (Onboarding) → **E1 Course** → **E2 Tracks** → commit → E3 Where are you → ratings → setup → **E4 How to start** → taste lesson or level test → win.

- The welcome / taste step goes into the local draft `toneturn.entry.draft.v1`. It is local because nothing is chosen yet. Same pattern as `intakeDraft.ts:10`.
- E1 starts `courseEntry = { kind: 'first' }`.
- First entry allows **one** course (D1).

### 2.3 Add a course (from inside the app)

The course sheet → "New course" → courses not yet mine → tap → `courseEntry = { kind: 'add', course }` → **E2** (same component). Commit as in §2.1.

The tap no longer adds the course. Today it does (`App.tsx:826-837`).

### 2.4 Change tracks inside a course

**Course settings** (E5) → section "Tracks". It uses the same `TrackPicker` (MT §2.9 chips, main track, add / remove lines).

- Each change writes `courseTracks[c]` at once (the course is committed, so there is no pending state). No Save button.
- Adding a track follows TR §4 / MT §3.3. Its line offers the scope sheet (LTA) for that track's sub-areas.

**Ways in:**
- a "Course settings" link under each of my courses in the course sheet;
- the skill map's "Change" link (`SkillMap.tsx:306` [B], today `#/settings/learning`);
- `#/course/<id>/settings`.

### 2.5 Back and reload, every step

| Where | Back | Reload |
|---|---|---|
| welcome / taste | previous step | the local draft's step |
| E1 (first) | taste | E1, pick from `courseEntry.course` |
| E1 → another course | `courseEntry.course` is replaced. Nothing was committed, so no second course exists. | — |
| E2 (first) | E1 (`courseEntry` kept; E1 shows the pick) | E2 with `courseEntry.tracks` |
| E2 (add) | clear `courseEntry`, back to the screen the sheet was opened from. `activeCourse` was never changed. | E2 for the pending course |
| E3 (committed) | E2 in **edit** mode (writes `courseTracks[c]`; the course stays added, and removing a course is not part of this flow) | E3 with the tapped report |
| ratings | E3 | ratings with the taps so far |
| setup | ratings or E3 | setup |
| E4 | setup or E3 | E4 |
| test | the test's own pause (LTA v0.4: resumable after any sub-area) | the sitting |
| Course settings | where it was opened from | Course settings |

**Sync and conflicts:**
- Stamps only move forward. `mergeCloudSettings` (`progress.ts:721`, today it joins only `retestOfferAt`) joins `courseStart[c]` field by field, and a set stamp wins over an unset one.
- `courseEntry` goes by the later `at`. A committed course's entry on another device is dropped when that course is already in `courses`.

## 3. Registry shape

**What "data only" means.** The owner's requirement is "a registry row, zero code change in the flow, screens or tests". Here it means:
- adding a course or a track is **data**: its registry row, plus the content data the row needs;
- **no** `.ts` / `.tsx` logic changes and **no** test edits.

The content data is:
- for a track: the content tags that say which steps teach it (`TRACK_OF_FAMILY` / `TRACK_OF_LEVEL` / `TRACK_OF_STYLE`, TR §6);
- for a course: its course-start texts (`PROMISE`, `LADDER`, `TASTES`, `PERSONAL_GOALS`) and its drills or lessons (CR §6.1).

A track with no tagged content is **not offered**. This is derived, not stored: E2 and E5 list a track only when at least one step, piece or standard carries its tag. So a half-added track never gives an empty path. The rest of the app's per-course tables (about 80 `Record<CourseId, …>`) stay with CR and `tests/courseWiring.test.ts`.

### 3.1 The track rows (new, `registry/index.ts`, stored once)

```ts
export const TRACK_DEFS = {
  classical: { improv: 'repertoire', styles: ['classical'], subTags: [] },
  jazz:      { improv: 'improv', styles: ['jazz', 'brazil', 'afrocuban', 'soul', 'neworleans'], subTags: ['latin', 'soul', 'gospel', 'nola', 'blues'], electives: ['soul', 'gospel', 'nola', 'blues'] },
  pop:       { improv: 'improv', styles: ['pop', 'prog'], subTags: [] },
  maqam:     { name: T('Maqam & Middle-Eastern rhythm', 'מקאמים ומקצבים מזרחיים'), styles: [], subTags: [] },
  absolute:  { name: T('Absolute pitch', 'שמיעה מוחלטת'), … }, production: { … }, 'post-tonal': { … },
} as const;
export const TRACK_IDS = Object.keys(TRACK_DEFS);                 // display order = key order (replaces SHOW_ORDER)
```

- **Names are stored once.** A row whose id is a style id takes its name from `STYLE_TEXT` (`styles.ts:60`), so it has no `name`. A row that is not a style carries `name`. `trackName` reads that one place.
- **Tags:** `TrackTag = 'shared' | TrackId | \`${TrackId}:${subTag}\``, built from the rows. `trackOfTag` = the part before `:` (so `jazz:latin` → `jazz`). This replaces the literal union `styles.ts:179-180` and the branch `:199`.
- `styles` replaces `JAZZ_SIDE` and `rowOfStyle`.
- `improv` (required on a row any course lists under `tracks`) replaces `improvModeOf`'s literal.
- `electives` replaces `JAZZ_ELECTIVES` as a track fact.
- **One row, a role per course.** A row is a track or an extra only through a course row (§3.2). `pop` is an extra on piano and a track on guitar. `jazz` is a track on piano and an extra on Ear. `normTracks(r, course)` keeps only ids the course lists in that role, so `maqam` can never be a piano track.

### 3.2 The course row (amends `CourseEntry`, `registry/index.ts:49`)

| Field | Type | Meaning | Replaces |
|---|---|---|---|
| `tracks` | `readonly TrackId[]` | the track choices, display order | `tracks` + `rows` → one field |
| `pick` | `'many' \| 'one'` | many = 1..N with a main track (piano). One = exactly one (guitar, bass, voice). | `hasTracks` vs `hasRows` |
| `extras` | `readonly TrackId[]` | optional add-ons: off by default, weights only, never a level of their own (piano `['pop']`; Ear `['jazz','maqam','absolute','production','post-tonal']`, D4) | MT §2.9 pop switch; `PACKS` |
| `defaultTracks` | `readonly TrackId[]` | preselected on E2, and `normTracks`' fallback | `DEFAULT_TRACK`, first `rows` entry |
| `settings` | `readonly SettingId[]` | the course-scope settings this course offers, ids from `SETTING_DEFS` (§3.5): `examPrep`, `goal`, `pathMode`, `answers`, `channelSelf`, `fingerCoach`. Tracks, extras, Find my level and Rebuild are on every course and need no id. | literals L23, L24, L27, `SettingsScreen.tsx:284-302` |
| `goals` | `readonly Goal[]` | the goals this course offers, first = the default (today's `COURSE_DISPLAY.goal`, so the default changes nothing). Goal is shown only when there are 2 or more. | the global select (L27), `courseGoal`'s constant (L28) |
| `answers` | `readonly ('sing' \| 'mic')[]` | the answer modes the learner may leave out in this course: only modes the course has content for | the global chips (L27), `courseInput`'s voice branch (L28) |
| `entry` | `{ verb: 'play' \| 'sing' \| 'know'; selfRatings: boolean; levelTest: 'drills' \| 'vocal' \| 'ear' }` | course-start wording, the 1–5 ratings, the level-test runner | L14, L15, L21 |
| display | `name`, `short`, `color`, `glyph`, `note` | moved from `COURSE_DISPLAY` (CR plans the same). `goal` becomes `goals[0]` (v0.2); `quickIntake` (`Onboarding.tsx:120`) reads `goals[0]`. | L18 |

The rows' values (v0.2, data):

| Course | `goals` (first = default) | `answers` | `settings` | Why |
|---|---|---|---|---|
| Ear | `general`, `read` | `sing`, `mic` | `examPrep`, `goal`, `pathMode`, `answers` | Ear has sung and microphone games and the sung warm-up (`path.ts:2067`, `App.tsx:7021`). Exam prep and the jazz extra keep setting the goal, as `courseGoal` does today. |
| Piano | `general`, `read` | `mic` | `goal`, `pathMode`, `answers`, `channelSelf`, `fingerCoach` | No sung content: `inCourse` (`courses.ts:224-228`) keeps only `forPlays` steps on an instrument course, so "No singing" did nothing there. "No microphone" leaves takes and games to MIDI. |
| Guitar, bass | `guitar`, `read` | — | `goal`, `pathMode`, `channelSelf` | The microphone is their input; leaving it out would leave no measured step. |
| Voice | `sing`, `read` | — | `goal`, `pathMode` | Singing and the microphone are the course itself (`courses.ts:252` forces `noSing: false` today). |
| Drums | `general` | `mic` | `pathMode`, `answers`, `channelSelf`, `fingerCoach` | One goal, so no Goal row. "No microphone" = the e-kit by MIDI only. |

The goals `jazz`, `exam`, `maqam`, `producer` and `guitar` on Ear are not offered as goals: Ear's jazz, maqam and production extras and its exam-prep switch already say them (D4). A stored global goal migrates once (§3.4).

- E2 is skipped when `tracks.length ≤ 1 && extras.length === 0` (derived).
- A course with `tracks: []` has the **empty record** `{ tracks: [], extras: [], electives: [] }`. The engine reads it as the one implicit track (WS §2.1). This replaces `normTracks(null)` → jazz (`styleFocus.ts:139, 167` [B]), which today makes a drums learner's record read "jazz".

### 3.3 Instrument rows

`INSTRUMENT_DEFS` gains `setup: { title, hint, sim, fft?, minHz?, cal? } | 'kit' | null`. This replaces `SETUP_TX` and the drums branch (L16), and the setup text is stored with the instrument. v0.2: `cal` is the microphone calibration's action for this instrument ("pluck one string", "play one key", "clap"), used in the timing card's how line (§5).

### 3.4 The stored learner facts (once each)

| Fact | Stored | Derived from it |
|---|---|---|
| my courses, active course | `courses`, `activeCourse` (today) | — |
| a pending entry | `courseEntry` (§2.1) | stages `course`, `tracks` |
| a course's tracks, main, extras, electives | `courseTracks[c] = { tracks, extras, electives }`; `CourseTracksMap` keyed by `CourseId` (today keyed by `StyleFocusMap`, [B] `styleFocus.ts:127`) | shares, lead, `inJazz`, improv mode, the path engine's `packs` input (§4 item 6) |
| where a course's entry stands | `courseStart[c]` stamps | the stage |
| exam prep | `examPrep` (today) | Ear nav rows (`courseRows.ts:85`) |
| climbed into jazz | `jazzOpen` (today, kept: a measured fact) | `jazzStartWhy` 'climbed' |
| a course's goal, path mode and left-out answer modes (v0.2) | `courseSet[c] = { goal?, pathMode?, noSing?, noMic? }`; unset = the row's default | `courseGoal(c)` → `GOAL_WEIGHTS`, `GOAL_BOOST` (`path.ts:1220, 1347`) for that course only; `eligible` and `gameForArea` (`path.ts:980, 2067`); the level-test route (`App.tsx:3525`); the day context (`App.tsx:4738`) |

**Deleted as stored facts, each migrated once on the owner's accounts:**
- `pathPacks` → Ear's `courseTracks.ear.extras`;
- `jazzFocus` → piano, guitar, bass, voice: jazz becomes the main track; Ear: the jazz extra;
- `styleFocus` is already superseded by `courseTracks` (MT §4.2);
- `Intake.packs`, `Intake.plays` (D7);
- v0.2: `goal`, `pathMode`, `noSing`, `noMic` as global fields. Migration, once: `goal` `exam` → Ear exam prep; `jazz` → Ear's jazz extra; `maqam` / `producer` → Ear's extra of that name; `sing` → voice's goal; any other value → the goal of every course of mine whose `goals` list it. `pathMode` → copied to each course of mine. `noSing` / `noMic` → copied to each course of mine whose `answers` list the mode.

### 3.5 Setting scopes (v0.2, owner 2026-12-18)

One registry of settings, `SETTING_DEFS` (`src/registry/settings.ts`, new), stored once:

```ts
export const SETTING_DEFS = {
  examPrep:    { scope: 'course' },
  goal:        { scope: 'course', shownWhen: (row) => row.goals.length > 1 },
  pathMode:    { scope: 'course' },
  answers:     { scope: 'course', shownWhen: (row) => row.answers.length > 0 },
  channelSelf: { scope: 'course' },
  fingerCoach: { scope: 'course' },
  language: { scope: 'app' }, notes: { scope: 'app' }, narrator: { scope: 'app' }, display: { scope: 'app' },
  account: { scope: 'app' }, privacy: { scope: 'app' }, shareStats: { scope: 'app' },
  sound: { scope: 'app' }, countIn: { scope: 'app' }, devices: { scope: 'app' }, latency: { scope: 'app' },
  practiceTime: { scope: 'app' }, pace: { scope: 'app' }, miniLessons: { scope: 'app' }, aids: { scope: 'app' }, timedScoring: { scope: 'app' },
  intake: { scope: 'app' },
} as const;   // key order = the order the cards render in
```

The rules:
1. Every setting card in `SettingsScreen` and in Course settings has one id here. A card without an id fails T8.
2. Global Settings renders only `scope: 'app'` cards.
3. Course settings renders Tracks and Also (from the row), then every `scope: 'course'` id that the course row's `settings` lists and whose `shownWhen` holds, in `SETTING_DEFS` order, then Find my level and Rebuild the next unit.
4. A course-scope value is stored per course (`courseSet[c]`, `courseTracks[c]`, `channelSelf[c]`, Ear's `examPrep`) and read through one function, `courseSetting(s, c, id)`, which falls back to the row's default.
5. A new course or a new course setting is data: a row's `settings` entry, or a `SETTING_DEFS` entry plus its card. No `if (course === …)` anywhere (T2 covers the two screens).

## 4. Engine changes (for the builder; no code here)

1. **`courseEntry.ts`** (new, pure): `entrySteps(reg, course)`, `stageOf(...)`, `commitEntry(settings, reg)`. Every screen renders from it, and the registry is a parameter (the test seam, §8).
2. **`styleFocus.ts`:**
   - `normTracks(r, course)`: the course's ids per role; the row's defaults; the empty record for a course with no tracks.
   - `trackShares` → `Record<TrackId, number>`, equal per chosen track. Extras add weight only (`ELECTIVE_SHARE` stays the elective rule).
   - `tagWeight`, `improvModeOf`, `inJazz` and `rowOfStyle` read `TRACK_DEFS`.
   - `TRACK_IDS`, `JAZZ_SIDE` and `ELECTIVE_OF_STYLE` are deleted.
3. **`styles.ts`:**
   - `hasTracks`, `hasRows`, `courseRowIds` and `TRACK_COURSES` become `courseTrackDefs(c)` plus `pick`.
   - `DEFAULT_TRACK` is deleted.
   - `TrackTag` and `trackOfTag` are built from the rows (§3.1).
4. **`TrackPicker`:** no `SHOW_ORDER`, no question. The heading is "Tracks" / "מסלולים". An "Also" row lists the extras. Only tracks with content are listed (§3).
5. **Instrument and level-test runner:** `commitEntry` and `Onboarding` take the instrument from the row (L19, L20). `openLevelTest` dispatches on `entry.levelTest` (L21).
6. **Packs input:** `PathInput.packs` (`path.ts:983-985`, `Path.tsx:173`) = Ear's extras ∪ (`jazz` when the course's record includes the jazz track).

   `jazzStartWhy` (`jazzFold.ts:50-60`) changes as follows:
   - 'focus' = jazz is the course's main track (or Ear's jazz extra);
   - 'background' = `defaultPacks(track, plays, goal)` includes jazz. This is the questionnaire formula, unchanged; the stored chips no longer feed it.
   - 'climbed' and 'instrument' are unchanged.

   `backgroundPacks` keeps its formula minus `pathPacks`. `courseGames` / `JAZZ_GAMES` read the same `packs`.
7. **`coursesFromProfile`** (`courses.ts:258-345`) stops writing `jazzFocus`. It writes the jazz main track or extra instead.
8. **Per-course settings (v0.2):**
   - `courseGoal(c, …)` = exam prep → `exam`; Ear's jazz extra → `jazz` (both today's rules); else `courseSet[c].goal` when the row's `goals` list it; else `goals[0]`.
   - `courseInput` takes `noSing` / `noMic` from `courseSet[c]`, only for modes in the row's `answers`; a mode the row does not list is "not left out" for `mic` and "left out" for `sing` on an instrument course (today's effect: no sung steps there), and never left out on voice.
   - `pathMode` is read per course (`courseSetting(s, c, 'pathMode')`) by the daily workout's New block.
   - `defaultPacks(track, plays, goal)` gets the course's goal. The background jazz start (`jazzStartWhy` 'background') keeps its formula with that input.
9. **Timing calibration in the instrument check (v0.2):** `PlayCheck` mounts the shared `LatencyGateCard` (`LatencyCalibrate.tsx:236`, built on `useLatencyRun`, `:77`) after the first note, on the route that heard it (`via`: `midi` or `mic`). A save goes through `saveRouteCalibration` (`latencyGate.ts:87`); a skip through `skipRouteCalibration` (`:125`). Both are the take gate's own paths, so the first timed take finds the route done and does not ask again. No second calibration code.

TR's content tags stay content data. A new track adds its tags there.

## 5. Screens and mockup descriptions

**A mockup of each screen below must be approved before it is built** ([[build-from-approved-mockup]]). The descriptions use only the app's existing chrome: the onboarding frame `ob-head` (Back, progress dots), `ob-course` rows, `intake-chips` chips, `seg`, the `sheet` and `field-hint`. No new component is invented. No emoji. Every set of marks gets a legend. Every exercise and step fits one screen at 390 × 844 and 320 × 720.

**E1 Course (first entry).**
- Header: Back, and dots. The dot count is derived from `entrySteps`, so it is the same for every course.
- Title: "What would you like to learn?" / "מה בא לך ללמוד?" (today's text).
- One `ob-course` row per registry course (glyph, name, the note line when the row has one), radio behaviour: one on.
- Under the list, one `field-hint`: "You can add more courses later." / "אפשר להוסיף קורסים בהמשך."
- Continue is disabled until a course is picked.
- *Differences from today:* single select instead of multi; the hint line is new.

**E2 Tracks.**
- Header as above.
- The course line (glyph + course name, as `cs-course` today).
- Heading "Tracks" / "מסלולים". No question.
- Chips from `tracks`, in `TRACK_DEFS` order, with `defaultTracks` preselected.
- `pick: 'one'`: radio chips. `pick: 'many'`: toggles, at least one on, and with 2+ on the "Main track" `seg` plus its helper line (MT §2.9 text).
- If `extras` is non-empty: a subheading "Also" / "בנוסף", then the extra chips as toggles, all off by default, with one `field-hint`: "Optional. Adds material; no separate level." / "לא חובה. מוסיף חומר, בלי רמה נפרדת."
- Continue.
- In Hebrew, a track name that has no Hebrew form yet goes in its own `<bdi>`. The chip row is never inside one isolate.
- *Differences from today's SelfRatings picker:* own screen; heading in place of the question; shown to every report including "new"; shown for voice.

**E3 Where are you?** Today's `CourseWelcome` (promise, ladder, three choices) is unchanged, except that the tap is stored at once (§2.1). The 1–5 ratings follow on their own screen when `entry.selfRatings` is on and the report is not "new". Each tap is stored. The track picker leaves that screen.

**Instrument check with the timing calibration (v0.2, owner 2026-12-18).** Today's check (`CourseSetup`, `PlayCheck`) is kept up to the first note. Then:
- **Heard:** Toni and the heard line sit in one row ("That was C. Here is its chord."). The answer chord plays. The hint line above leaves the screen.
- **Ready:** when the chord ends, the take's timing card opens under the heard line, on the route that heard the note:
  - title "One-time timing check for this keyboard" / "… for this microphone";
  - the why line (today's: "16 clicks, about 12 seconds…");
  - the how line. MIDI: "Press any key to start the clicks, then a key on every click." (hands-free, as the take gate). Microphone: "Tap Start, then …", with the action from the instrument row's `setup.cal` (guitar and bass: "pluck one string"; piano by microphone: "play one key"; voice: "clap");
  - "Start (16 clicks)", and the link "Skip: timing may be off".
- **Calibrating:** the how line, "Play along… the first 4 clicks are a warm-up", the pad counting the clicks (7), and "7 / 16". Back stops the clicks and saves nothing.
- **Done:** one line, "Timing set for this keyboard." (or microphone), and "The app removes this delay from every timed take." Then Continue.
- **Not steady / too few hits / an impossible delay:** today's reason line (`unsteady`, `none`, `implausible`), "Try again" (on MIDI also any key, after the 1.5 s guard), and Skip. Any number of tries.
- **Long delay** (over 120 ms, `LONG_DELAY_MS`): the done state adds today's wireless line.
- **Already calibrated route** (a second course on the same keyboard): no card. The heard line is followed by "Timing is already set for this keyboard." and Continue.
- **No input** (the microphone blocked or missing and no MIDI): no card; today's error line and "Skip for now".
- **Idle 20 s:** the card shows itself again with today's waiting line (`GATE_IDLE_MS`).
- **Run it again later:** one line under the card in Ready, Not steady and Done, naming the real menu path: "To run it again later: Settings › Instruments & devices › ‹row› › Timing calibration". The row is the one `My instruments` lists for this input (`SettingsScreen.tsx:390-405`): the course's row for a MIDI route (Piano, Drums), "Microphone & timing" for a microphone route, "Voice" for a singer. It is built from the same data, never a literal.
- Ear (no input; the sound check) has no calibration. Drums already calibrates inside `KitSetup` quick (`DrumViews.tsx:830-835`); it switches to the same card, so there is one look.
- The dot count is unchanged: the calibration is part of the check step.

**E4 How to start** (new; replaces the level-test choice of `FirstWin` for the first session only).
- Course line.
- Title: "How shall we begin?" / "איך נתחיל?" (the existing `TX.startQ` string, `Onboarding.tsx:47`).
- Two `ob-choice` rows:
  - "Find my level" / "בדיקת רמה", sub-line "3–6 minutes; the path moves to where you are" (today's `CourseStart.tsx:448` text). It opens the LTA scope sheet with the whole course preselected (`findLevel`, `App.tsx:3862`).
  - "Start from the beginning" / "להתחיל מההתחלה", sub-line "The first lesson, right now." (`TX.basics`, `basicsHint`). It opens the taste lesson.
- Report "well" lists the level test first; "bit" lists from-the-beginning first; "new" skips E4.

**E5 Course settings** (new; a `sheet` like the course sheet, or a centred dialog on a computer).
- Title: the course name.
- Sections, rendered by §3.5's rule, each shown only when the row lists it:
  - "Tracks" (the E2 picker, with no Continue) and "Also" (the extras);
  - Ear: the "Exam prep" switch;
  - "Goal" (v0.2): a select with the row's `goals`, and "Sets which skills come first on this course's path." In Ear, while exam prep or the jazz extra sets the goal, the select is greyed and says so ("Set by the Jazz add-on while it is on.");
  - "New steps" (v0.2): Guide me / I choose, with today's line;
  - "Ways of answering" (v0.2): today's chips, only those in the row's `answers`, with one line on what they do in this course;
  - the rated courses: "By ear and from notes" (moved from global Settings);
  - piano and drums: the fingering coach card;
  - at the end, two small buttons: "Find my level" (the scope sheet) and "Rebuild the next unit".
- No question wording anywhere.
- Reached from the course sheet (a small "Course settings" / "הגדרות הקורס" link under each of my courses), the skill-map "Change" link, and `#/course/<id>/settings`.

**Course sheet (changed).** It keeps its rows. Each row of mine gets the small Course-settings link (text button, `k-sm k-ghost`, [[minimal-app-buttons]]). Tapping a new course opens E2 (§2.3) in place of adding it at once.

**Global Settings → Practice (v0.2: the "My path" card is gone).**
- What stays: "Take the intro questions again", the Practice card (daily practice, days a week, the daily workout), the pace card, and the exercise helps (mini lessons, aids, timed scoring), all as today.
- One pointer line: "Goal, tracks, new steps and ways of answering are set inside each course: the course button, then Course settings."
- "Share my stats with friends" moves, unchanged, to the top of Privacy & data.
- What leaves (§6): Goal, New steps, the ways of answering, exam prep, the tracks block, the packs, the channel-self card, the finger coach and Rebuild.
- The group's sub-line drops "Goals": "Daily goal, lessons, help". D6's card rename is moot (the card is gone); D6 still holds for "New steps".

Screenshots for the build: E1, E2 (piano many with 2 on; guitar one; a course with extras), E3, the instrument check in its five calibration states (ready by MIDI, calibrating, done, not steady, ready by microphone), E4, E5 (piano, Ear), course sheet with the link, and Settings → Practice. Each in Hebrew and English at 390 px and 320 px, plus 1280 px for E5 and the course sheet. Use the longest real names (Ear & theory, "Pop & rock", four electives) so truncation would show.

## 6. Deletions and moves (no two layers)

| Old | Where | Fate |
|---|---|---|
| Global tracks block (every course, a question each) | `SettingsScreen.tsx:222-235` (redesign-v2); [B] `:224-228` | **deleted**; Course settings → Tracks |
| The question titles | `TrackPicker.tsx:59` [B] | **deleted**; heading "Tracks" |
| Track picker inside `SelfRatings` | `CourseStart.tsx:159-173` [B] | **moved** to E2 |
| `RATED_COURSES` gating the ratings and the picker | `CourseStart.tsx:89` | `entry.selfRatings`. `RATED_COURSES`' other readers (`channelPlan.ts:34` `courseOfInstrument`, `SettingsScreen.tsx:302`) are engine or the card below, and stay until CR R1. |
| Multi-select course step, only the first started | `Onboarding.tsx:128-131` | single select (D1) |
| Add-on-tap | `App.tsx:826-837` | pending entry (§2.1) |
| "Exam prep" toggle | `SettingsScreen.tsx:218-221` | **moved** to Ear's Course settings. The Ear Path / Practice header switch (`Path.tsx:708`, `Arcade.tsx:430`) stays: one stored fact, two ways in. |
| "Extra packs" chips | `SettingsScreen.tsx:252-261`, `Intake.tsx:480-495` | **moved** to Ear's "Also" row. "Jazz & Barry Harris" becomes Ear's **Jazz** extra, the same fact as Ear's jazz focus (D4). It is no longer a chip in global Settings. |
| `JazzFocusSwitch` (unused), `Settings.jazzFocus`, `jazzFocusOn`'s fallback | `CourseSwitcher.tsx:86-96`, `jazzFold.ts:43-46`, `courses.ts:303-345` | **deleted** after the one-time migration (§3.4) |
| "By ear and from notes" self-rating card | `SettingsScreen.tsx:284-302` (`data-channel-self={course}`) | **moved** to Course settings of the rated courses (`channelSelf` card) |
| Finger coach card | `SettingsScreen.tsx:587` | **moved** to piano's and drums' Course settings |
| "Rebuild my path" | `SettingsScreen.tsx:272-283` | **moved** to Course settings (it rebuilds the active course's units) |
| Goal side effects (`exam` → switch to Ear + exam prep; `jazz` → Ear jazz focus) | `SettingsScreen.tsx:187`, `Intake.tsx:314-317` | **deleted**. Exam prep and Ear's jazz extra are set in Ear. |
| The global Goal select (v0.2) | `SettingsScreen.tsx:180-197` | **moved** to Course settings → Goal, per course, the row's list (§3.2). D5 reversed (owner 2026-12-18). |
| The global Path-mode seg (v0.2) | `SettingsScreen.tsx:199-219` | **moved** to Course settings → New steps, per course |
| The global "Ways of answering" chips (v0.2) | `SettingsScreen.tsx:240-249` | **moved** to Course settings, only the modes the row lists |
| "Share my stats with friends" (v0.2) | `SettingsScreen.tsx:262-273` | **moved** unchanged to Privacy & data (it is about the person's data) |
| The `MyPath` card itself (v0.2) | `SettingsScreen.tsx:173-276` | **deleted**: nothing app-wide is left in it |
| Questionnaire steps `plays`, `leave` (packs and modes), `goal` | `intakeDraft.ts:8`, `Intake.tsx:425-508` | **deleted** (D7; v0.2 adds `goal` and the modes, now per course and set inside it) |
| `DEFAULT_TRACK`, `TRACK_IDS` (styleFocus), `JAZZ_SIDE`, `SHOW_ORDER`, `hasRows`, `rows`, the `TrackTag` literal union | §1.2 | **deleted** (§4) |

**Readers of what is deleted or moved** (each must be rewired in the same change, or the build fails its grep gate):

| Setting | Readers today | After |
|---|---|---|
| `pathPacks` | `jazzFold.ts:12, 39`; `Path.tsx:173, 221`; `App.tsx:1263, 4230`; `SettingsScreen.tsx`; `Intake.tsx:318`; `Onboarding.tsx:110`; `progress.ts:504` | `packs` = Ear extras ∪ jazz track (§4 item 6); memo deps read `courseTracks` |
| `jazzFocus` | `jazzFold.ts:43-46`, `courseContext.ts`, `navRegistry.ts:31`, `Sidebar.tsx:76`, `App.tsx:1259`, `courses.ts:303-345`, `Intake.tsx:317` | `jazzOn` / `jazzFocus` in the course context are derived from the course record |
| `goal` (v0.2) | `Path.tsx:162, 174`; `jazzFold.ts:41`; `App.tsx:1266, 4233` (memo deps); `SettingsScreen.tsx`; `Intake.tsx` | `courseGoal(c)` from `courseSet[c]` (§4 item 8); deps read `courseSet` |
| `noSing`, `noMic` (v0.2) | `Path.tsx:168-169`; `courses.ts:252`; `App.tsx:3525, 4233, 4738, 7021, 7134`; `Intake.tsx:304-320`; `progress.ts:506-507, 811` | `courseSetting(s, c, …)` for the active course |
| `pathMode` (v0.2) | `SettingsScreen.tsx`, the daily workout's New block | `courseSetting(s, c, 'pathMode')` |

**What stays global (v0.2), each with its reason.** The test: one value serves every course, so a per-course copy would be the same fact stored twice.

| Global item (Settings group) | Why it is app-wide |
|---|---|
| Profile & account: nickname, sign-in, account safety, plans | It is the person, not a course. |
| Privacy & data: who sees what, recordings, practice capture, share my stats | One privacy policy per person; friends see the person. |
| Display & language: screen language, spoken-answer language, narration language, note names, narrator and its speed, appearance | The person reads and hears every course the same way. |
| Sound: volume, feedback sounds, count-in, piano and band sounds, drone sound, sound quality, mixer | The device's output; the same sound in every course ([[device-settings]]). |
| Instruments & devices: device check, MIDI keyboard, microphone and tolerance, voice or buttons, **timing calibration**, tuning, left hand, guitar sound, hand span, headphones, tuner | Hardware and the hand: one keyboard or microphone serves every course that uses it; calibration is per route, not per course ([[device-settings]]). |
| Practice: daily practice minutes, practice days a week, the daily workout (new / classic) | The person's time. The streak, the daily goal and the week are shared across courses. The workout switch picks the engine version for every course. |
| Pace (reset) | The learning rate is measured on the person (learning-rate plan). |
| Exercise helps: mini lessons, aids while answering, timed scoring | The shared engines read them the same way in every course ([[unified-engines]]). |
| Take the intro questions again | After D7 it asks only person facts: note names, ranking, minutes, voice range, motivation. |
| About | The app. |

**Grep gates** for the build (0 hits in `src/`, the one migration in `progress.ts` excepted):
- the `'classical' | 'jazz' | 'pop'` type;
- `DEFAULT_TRACK`, `SHOW_ORDER`, `hasRows(`;
- `pathPacks`, `jazzFocus`;
- v0.2: `s.goal`, `s.noSing`, `s.noMic`, `s.pathMode` outside `courseSetting` and the one migration; `data-my-path`, `data-path-mode`;
- `data-tracks-setting`, `data-exam-prep-setting` and `data-channel-self` in `SettingsScreen`;
- `What do you want to`, `מה תרצו ל`.

## 7. Spec-check (`.claude/skills/spec-check`)

**Step 0, the resolution gate.** No rule, threshold or sim target changes:
- the pass rules are untouched ([[pass-rule-freeze]]);
- the goal weights stay (D5);
- the jazz start reasons keep their formulas (§4 item 6).

v0.2: the goal moves per course with each row's `goals[0]` = today's `courseOf(c).goal`, so a new learner's path order is unchanged (delta 0). The global select never reached area weights (§1.2 finding); its only effect, the packs, moves to Ear's extras. Path mode and the answer modes are copied to each course, so nothing changes until the learner changes one course. On an instrument course "No singing" had no content to remove.

Only the inputs move. The stored chips no longer feed 'background'. That changes the result only for an account whose stored chips differ from its questionnaire defaults: the owner's accounts, migrated to keep the same 'focus' result ([[no-active-users]]). The three numbers:
- learner-facing delta: 0 for new learners;
- cost: about 1 build stage and ~8 test files (§8);
- safety net: the level test re-places a misplaced start.

**Checklist:**
1–6 (measurement): n/a. Nothing here moves a level, tempo, XP or badge. Adding a track uses TR §4 and MT §3.3 unchanged. The level test is LTA unchanged.
7. **Courses:**
   - keys: many tracks + the pop extra.
   - guitar, bass, voice: one-of tracks.
   - drums: no choice, so E2 is skipped.
   - Ear: the "Also" row only (D4).
   All read the same row fields.
8. **Modules:**

   | Module | What changes |
   |---|---|
   | course start | §2 |
   | level test | entry only (E4 → scope sheet); runner from the row |
   | daily workout and its blocks | reads `tracksOf`; the change is the empty record for courses with no tracks (drums no longer read "jazz") |
   | key session, by topic, rounds | same as above |
   | Path | `packs` from Ear extras + jazz track |
   | games | `courseGames` jazz games from the same `packs` |
   | licks, Encore, piece coach, My song | no change (they read `tracksOf` / styles, same values) |
   | teacher | sees the student's tracks (MT §2.8) |
9. **Inputs:**
   - MIDI, mic and kit: setup per instrument row.
   - No input (Ear, or setup skipped): E4 still offers both choices. The level test shows "not measured" where it cannot judge (LTA).
   - A sung learner: voice row, `entry.levelTest: 'vocal'`.
10. **Beginner, day 1:**
    - E1 → E2 (default preselected, one tap) → E3 "New to this" → setup → taste.
    - Music within 4 taps after the course. No counts on E1–E4, so no zeros.
11. **Returner** (2 weeks, 3 months): the entry is done, so nothing reopens. A pending add older than 7 days is dropped, and the course sheet shows the course as not added.
12. **Strong player:** "I play well" → ratings → setup → E4 with the test first → scope sheet → placed → the test summary is the win.
13. **Teacher view:** a course assigned by a teacher opens a pending `add` entry on the student's first open. The student picks on E2, and the teacher's roster shows the tracks (MT §2.8). Whether the teacher may preselect is D8.
14. **Reload, offline, device switch:** §2.5. Every step is stored on tap. The merge is forward-only per stamp. Offline writes queue as all Settings writes do.
15. **Gaming:** toggling tracks gives no XP and no badge, and levels are kept (TR §4). Re-running a finished entry does nothing.
16. **Wrongly held back:**
    - a beginner who wants classical used to get jazz silently; E2 is now always shown;
    - voice now sees its tracks;
    - a track with no content is hidden, not empty;
    - exam prep stays reachable from the course sheet when Ear is not active.
17. **Constants:** the 7-day expiry of the draft and the pending entry matches `intakeDraft.ts:16`. It has no learning effect, so there is nothing to calibrate. No other numbers.
18–19a. **Display:** §5's screenshot list (Hebrew and English, 390 / 320 / 1280, longest names: "Maqam & Middle-Eastern rhythm", "Start from the beginning"). Chips wrap by whole words; no `overflow-wrap: anywhere`.
20. **No two layers:** §6 with its readers table and grep gates.
21. **Amendments:** §10. SPECS-INDEX row added.
22. **Owner principles:**
    - [[never-lose-progress]] §2.5;
    - [[no-two-layers]] §6;
    - [[unified-engines]] / [[content-registry]] §3;
    - [[build-from-approved-mockup]] §5;
    - [[text-fits-buttons]], [[exercise-fits-one-screen]];
    - [[minimal-app-buttons]];
    - [[compact-questions-feedback]] (a heading, no question);
    - [[style-focus]] (extras add weight, never lock);
    - [[positioning-sophisticated]] (D2);
    - [[course-change-checklist]] (a new course row still runs it for its opener and content);
    - the Hebrew rules (רמה; `<bdi>` per English name; no isolate holds the chip list).

**Adversarial simulation:** n/a (no level or tempo rule).

## 8. Test plan

Agents run only these files, in `TZ=UTC` and in local time.

- **T1 `tests/courseEntrySweep.test.ts` — data only.** Build a registry copy with:
  - a fake course `kazoo` (voice instrument reused, `tracks: ['jazz','fakeTrack']`, `pick: 'one'`, `entry` filled, course-start content rows from a fixture);
  - a fake track `fakeTrack` (`name`, `improv: 'improv'`, `styles: []`, `subTags: []`), added to piano's `tracks`, with one fixture step tagged `fakeTrack`.

  Through `courseEntry` and `renderToStaticMarkup` of E1, E2, E4 and E5 (screens take the registry from one provider; the real one is the default), assert:
  - `kazoo` is on E1;
  - E2 shows both tracks in `TRACK_DEFS` order with the default on;
  - `entrySteps(kazoo)` is right, and `commitEntry` writes exactly §2.1's fields;
  - E5 shows "Tracks" with no question;
  - for a piano learner with `fakeTrack`, the tagged step gets weight (`tagWeight`) and `trackShares` gives equal shares;
  - with the tag fixture removed, `fakeTrack` is not offered.

  It passes **without editing any file except this test and its fixture**.
- **T2 no-literals ratchet** (the style of `courseWiring.test.ts`): in `Onboarding.tsx`, `CourseStart.tsx`, `TrackPicker.tsx`, `CourseSettings.tsx`, `courseEntry.ts` and `CourseSwitcher.tsx`, course-id and track-id string literals = 0. The §6 grep gates = 0.
- **T3 resume:**
  - every stage of §2.1 from stored Settings;
  - Back from E2 (add) leaves `courses`, `activeCourse` and `courseTracks` byte-equal to before;
  - E1 → E2 → Back → another course → commit gives exactly one course;
  - a test left with no sitting returns to E4.
- **T4 migration:** `pathPacks` → Ear extras; `jazzFocus` per course → jazz main track or Ear jazz extra, with `jazzStartWhy` unchanged for the owner's settings snapshot; a `rows` record → the same `tracks`; existing course starts read their old stage.
- **T5 merge:** two Settings copies with different stamps merge forward-only. `courseEntry` goes by `at`.
- **T6 no course item in global Settings:** render `SettingsScreen` and expect no track picker, exam prep, pack chip, channel-self card or finger coach.
- **T8 setting scopes (v0.2), `tests/settingScopes.test.ts`:**
  - every `scope: 'course'` id in `SETTING_DEFS` is absent from a rendered `SettingsScreen` (by its `data-setting` id), and every `scope: 'app'` id is absent from every Course settings render;
  - for each course row, Course settings renders exactly the row's `settings` that pass `shownWhen`, in `SETTING_DEFS` order; piano shows no "No singing"; drums shows no Goal;
  - the fake course of T1 with `settings: ['goal']`, `goals: ['general','read']` shows a Goal with those two options, with no code change;
  - `courseGoal`: default = `goals[0]`; a stored course goal wins on that course only; exam prep and Ear's jazz extra still win in Ear;
  - migration: a global `goal`, `pathMode`, `noSing`, `noMic` land per §3.4, and the owner's settings snapshot gives the same path order per course as before (except where the global select had no effect).
- **T9 calibration in the instrument check (v0.2), `tests/courseSetupLatency.test.tsx`:** with a fake latency env (`setLatencyEnv`):
  - the first note by MIDI opens the gate card for `midi`; by microphone for `mic`; an already calibrated route opens no card;
  - a steady fake run saves through `saveRouteCalibration` and shows Done with the again-later line; `liveRouteStatus` then reads `calibrated`, so the take's gate does not open;
  - unsteady / none / implausible show their line and Try again; Skip records `skipped` and moves on;
  - the again-later line names the `My instruments` row for the route and the "Timing calibration" card title (no literal path).
- **T7 e2e (one spec):**
  - piano → E2 Classical → reload → still E2 with Classical → E3 → E4 → Find my level opens the scope sheet;
  - add guitar → Back → still piano, guitar not added.
- **Fit:** the e2e fit check gains E1, E2, E4, E5 and the instrument check in Ready and Calibrating at 320 × 720.
- **Existing tests to update:** `tracks.test.ts`, `styleFocus.test.ts`, `multiTrack.test.ts`, `courseStart.test.ts`, `intake.test.ts`, `levelTestTracks.test.ts`, `trackTags.test.ts`, `jazzFold.test.ts`; v0.2: `courses.test.ts` (`courseInput`, `courseGoal`), the `noSing` path tests (`beginnerGames`, `drumGames`), `latencyGate.test.ts`.

## 9. Open questions (each with a recommended default)

**D1. One course or several at the first entry? Default: one.**

Reasons:
- *Pedagogy:* each course has its own placement, tracks and daily workout ([[practice-session-rewards]]: the session lives inside the course). Asking tracks and level for three courses before any music triples the screens before the first win. [[course-priority-order]] also favours depth in one course first.
- *Onboarding practice:*
  - Duolingo starts one language and adds more from inside;
  - Simply Piano and Yousician start one instrument;
  - `Onboarding.tsx:1-4` cites the same research: a first win in about 20 s, then few questions.
  - Choice-overload work (Iyengar & Lepper 2000) found fewer options raised follow-through. A later meta-analysis (Scheibehenne et al. 2010) found the effect varies a lot. So simplicity, not overload alone, is the argument.
- *Simplicity:* today several picks already start only the first course (§1.1), so one pick says the truth.

Cost: a piano-and-Ear learner adds Ear from the course sheet. Mitigation: after the first win, Home shows a one-time "Add another course" card that opens the course sheet. The card needs its own mockup.

**D2. Default track when none is chosen? Default: the row's `defaultTracks`, today `jazz` for piano, guitar, bass and voice, always shown preselected on E2.** Amended 2026-12-24 (owner): only for a player who plays; for "New to this" no track is preselected, so "Where are you?" (E3) is asked before Tracks (E2), his daily goal is asked (never 30 minutes silently), and his first lesson shows the keyboard with the note names.
- The app is jazz-first ([[positioning-sophisticated]]).
- E2 is now shown to everyone, so this is a preselection, never a silent choice.
- The silent fallback for courses without tracks is gone (the empty record, §3.2).
- Alternative: nothing preselected and Continue disabled until a pick. That costs one tap.

**D3. Piano pop & rock: an extra (weights only) or a third track with its own level? Default: an extra.** TR §1 has no pop track, and the pop material above L2 waits for the owner's re-check (`POP_REVIEW`, [B] `styles.ts:322`). On guitar, bass and voice, pop stays a full one-of track.

**D4. Ear's packs and Ear's jazz focus become Ear's "Also" row (Jazz, Maqam & Middle-Eastern rhythm, Absolute pitch, Production ear, Post-tonal)? Default: yes.** "Jazz & Barry Harris" and "Jazz focus" become one fact, Ear's Jazz extra. In the instrument courses, the jazz track says it.

**D5. The Goal setting. ~~Default: keep it for now, in global Settings ("My learning"), without its course side effects.~~ Reversed by the owner on 2026-12-18: Goal moves into each course (§3.2, §3.5).**
- It is not only a label. `GOAL_WEIGHTS` and `GOAL_BOOST` (`path.ts:169, 180`) weight the path's areas, and `defaultPacks` reads it.
- Deleting or deriving it is a rule change for path order. It needs its own Step 0 numbers and a separate change.
- Most of its values now repeat the course: `sing` ≈ voice, `guitar` ≈ guitar/bass, `exam` ≈ exam prep, `jazz` ≈ the jazz track. Proposed next step: derive it from the course record and drop the select.

**D6. Hebrew word clash: tracks = "מסלולים", but the Settings card "המסלול שלי" (My path) and the path-mode label "מסלול" use the same word. Default: keep "מסלולים" for tracks only; rename the card "הלמידה שלי" / "My learning" and the path-mode label "הצעד החדש" / "New steps".** Two string pairs; the owner may prefer other words.

**D7. Remove the questionnaire steps that duplicate the entry (plays, extra packs)? Default: yes.** "Retake the questionnaire" then asks only what no course says: note names, ranking, minutes, voice range, motivation, and the goal while D5 keeps it.

**D8. May a teacher preselect a student's tracks? Default: no.** The student picks on E2, and the teacher sees the result.

**D9. Offer the level test on day 1 to "I know a bit"? Default: yes, second in the list.** CS said "no level test before any music". Here the two-note taste and the instrument check come first, and the test is never forced.

**D10 (v0.2). Path mode ("New steps": Guide me / I choose) is a course setting, not an app one? Default: yes.** It decides whether that course's daily workout brings a new step, and a learner can be new in one course and advanced in another. The stored global value is copied to each course, so nothing changes until the learner changes one course.

**D11 (v0.2). Where the timing calibration may stop the first-entry flow. Default: never.** Skip is always on the card, any number of tries is allowed, and Skip leads to today's lenient "timing may be off" state. The take's gate asks again before the first timed take only if the route is still uncalibrated and not skipped.

## 10. Amendments to other specs (after approval)

- **SPEC-MULTI-TRACK v0.4 §2.9:**
  - the picker's title becomes "Tracks" (no question);
  - "course settings" is E5;
  - the pop switch is the `extras` row.
- **SPEC-TRACKS v0.7 §6:** the record gains `extras`. `DEFAULT_TRACK` is replaced by the row's `defaultTracks`. `TrackTag` is built from the rows.
- **SPEC-WORKOUT-SUBAREA v0.2 §2.2:** `tracks` + `presets` → `tracks` + `pick` + `extras`. The empty record is the one-track course.
- **SPEC-COURSE-REGISTRY.he v8 §4.1:** `CourseEntry` gains `pick`, `extras`, `defaultTracks`, `settings`, `entry` and the display fields. `INSTRUMENT_DEFS` gains `setup`. `TRACK_DEFS` is new.
- **SPEC-COURSE-START:** the entry stages (§2.1). "No level test before any music" becomes "after the taste and the instrument check" (D9). v0.2: the instrument check includes the timing calibration (§5).
- **SPEC-PATH-ROLE / spec AF (goal, path mode, leave-out modes):** v0.2: all three are per course (§3.5); the goal list per course is the row's `goals`.
- **ZOOMOUT-B (route calibration):** v0.2: the first calibration of a route usually happens in the instrument check; the take's gate stays for routes met later (a new keyboard, Bluetooth).
- **SPEC-JAZZ-FOLD, SPEC-STYLE-FOCUS:** the jazz pack and jazz focus become the jazz track or Ear's jazz extra (D4). The jazz start reasons are §4 item 6.
- **SPECS-INDEX:** a row for this spec.

## 11. Red-team findings folded in (spec-check round 1, fresh-context reviewer)

| # | Finding | Fold |
|---|---|---|
| B1 | Deleting the goal changes path weighting (`GOAL_WEIGHTS`, `GOAL_BOOST`, `defaultPacks`) | D5: the goal is kept; only its course side effects go. Step 0 written in §7. |
| B2 | "Registry row only" was overclaimed: content tags and course-start content are needed, `TrackTag` was a literal union, `jazz:latin` | §3 defines "data only" as row + content data with no logic. `TrackTag` and `trackOfTag` are built from the rows (prefix rule). A track with no content is not offered. T1 covers the engine math. |
| B3 | E1 Back could leave two courses; the derived stage disagreed with Back | One pending entry (`courseEntry`). The commit happens on E2 Continue, so nothing is written before it. T3. |
| B4 | The add flow left an orphan `courseTracks[c]`; E3 Back undefined; the `drills.instrument` side effect | E2 writes only the pending entry. `commitEntry` sets the instrument. E3 Back = E2 in edit mode. T3 checks byte-equal Settings. |
| F1 | `tracksAt` and the existence of `courseTracks[c]` were the same fact twice | `tracksAt` dropped: commit = tracks done |
| F2 | Track names in `TRACK_DEFS` and `STYLE_TEXT` | names only for non-style rows (§3.1) |
| F3 | Role confusion (extras as tracks, `improv: null`, map keys, `packs` input) | role per course row, `normTracks` per role, `CourseTracksMap` keyed by `CourseId`, §4 item 6 |
| F4 | `jazzFocus` has many readers | readers table (§6), migration per course (T4) |
| F5 | Other `RATED_COURSES` readers; the channel-self card in global Settings | the card moves to Course settings; engine readers stay until CR R1 |
| F6 | E3 report and ratings in `useState` | stored per tap (`report`, `channelSelf`, `ratingsAt`) |
| F7 | `startChoice` → test had no end stage | the `test` stage, the test summary as the win, abandon → E4 |
| F8 | Sync merge unspecified | forward-only stamps, `courseEntry` by `at` (§2.5, T5) |
| F9 | Checklist gaps (Step 0, teacher, inputs, item 17) | §7 rewritten |
| M1–M5 | `track` vs `courseTracks` naming; `quickIntake` goal; redundant `from`; path-mode clash; [B] citations | `goal` stays in the row; `from` dropped; D6 covers both labels; the [B] lines need re-checking after that branch merges |

A second red-team round on this version is optional (the skill allows 2). After that, the next step is the owner's answers to D1–D9, then mockups.

## Owner decision 2026-12-18
- D1–D9 approved as recommended: one course at the first entry (add more later through the same flow); the default track comes from the registry, always shown preselected, never silent; piano pop & rock is an add-on; Ear packs + jazz focus become the Ear "Also" row; Goal stays in global Settings for now; "מסלולים" only for tracks ("המסלול שלי" → "הלמידה שלי"); the intake drops its duplicate steps; no teacher preselect; the level test is offered on day 1 as the second choice.

## Owner decision 2026-12-18 (mockup review, v0.2)
- The mockup is fine overall. Kept as shown: the track order Classical · Jazz · Pop & rock with Jazz preselected, and "Rebuild the next unit" / "לבנות מחדש את היחידה הבאה".
- **D5 reversed:** Goal and the answer modes ("No singing", "No microphone") belong to the course, not the app. They move into each course's Course settings. Goal's effect on path order is per course. A course offers only the answer modes it has content for (piano has no "answer by singing").
- Global Settings keeps only truly app-wide items, each listed with its reason (§6, "What stays global").
- Each setting declares its scope (app or course); Course settings renders the course-scope settings its registry row allows. Data only, no per-course code (§3.5).
- The timing calibration runs inside the instrument check, right after the first note, for MIDI and for the microphone, with the existing calibration engine, a line naming where to run it again, and states for calibrating, done and failure (§5).
- Agent calls in v0.2 for the owner to confirm: Path mode is per course too (D10); Share my stats moves to Privacy & data; Ear's goals are only "A bit of everything" and "Read & write music" (jazz, exam, maqam and production are said by Ear's extras and exam prep).

## Owner decision 2026-12-18 (mockup v0.2)
- The v0.2 mockup (`docs/mock-course-entry.html`) is approved, including D10 (New steps per course). Build may start.

## Owner decision 2026-12-18 (goal)

Owner decision 2026-12-18: goal deleted (legacy), no focus control; per-course weighting comes from tracks + the lagging-area rule.
