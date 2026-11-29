# Review: SPEC-PROGRESS-MODEL v1, round 1

**Reviewer.** Independent, spec-only. I read the spec cold, then checked it against the code on HEAD `d60dafa0` (branch `redesign-v2`). There are no `src/` or `supabase/` changes since the spec's `232b3270`. I also checked the prototype (`docs/prototypes/progress-model.html`), the related specs, and the live DB (read-only catalog and aggregate queries only).

**Spot-check.**
- About 130 cited `file:line` + symbol pairs were checked with a script.
- About 118 match exactly, and about 12 have drifted by a few lines (listed in M1).
- Two citations are wrong: the TIER_TONE file, and the rating RPC name (R9).
- The inventory is accurate where it looks. **Its problem is what it does not look at** (R1–R5).

**Verdict: NOT CLEAN.** There are 11 blockers. The top five are leftovers the inventory missed, which the owner's "no leftovers" rule forbids, and the guards as written would not catch most of them.

---

## Blockers

### R1. "Level" / "רמה" still names content levels everywhere, and neither the inventory nor the guards cover it

**Problem.** P5 and §1.1 say that "Level" / "רמה" means the skill level only. Retired meanings include "game levels" and "Groove-off level". Yet the most visible "Level N" in the app is the content position, and none of the uses below are in §8 or §6.17.

**Drill families**
- Drills.tsx:1126 `{tx.level} <span>{n}</span> / {f.levels.length}` gives "Level 3 / 12", with `level: 'Level'` / `'רמה'` defined at :211 / :225.
- PracticeKeys.tsx:406 shows "Level x of y" in en, while the he text already uses "שלב".
- ladder.ts:172 "Level tempo reached".
- Drills.tsx:1432 "level tempo" / "טמפו הרמה".

**Vocal levels**
- `vocalLevel: "Level {n}"` / `"רמה {n}"` (strings.ts:845, :1779), used at Tools.tsx:92.
- Stats.tsx:191–192 "Pass {v} vocal levels".

**Encore and share cards**
- Challenge levels: Challenge.tsx:450, :715 (`data-level={ph.level}`, which G3 would then mis-assert), :805, :863, :1133.
- LickShare.tsx:53 and studio/shareCard.tsx:81 `Level ${o.level}`.

**Games.** These label keys sit beside the `dyn` sites that §8.2 does rename:
- CaseShell.tsx:73, CompCaller.tsx:78, GameBoard.tsx:21, KitRead.tsx:40, ReharmSpot.tsx:59/:90, RunCatcher.tsx:51, SingInterval.tsx:42, TierChips.tsx:14–17 ("your level", "one level up"), TranscribeRace.tsx:48/:77 and VoicingSprint.tsx:45: `level: 'Level'` / `'רמה'`.
- Rush.tsx:79, :95, :102.
- MelodyPuzzle.tsx:61, :91.
- Highway.tsx:185 "Rhythm level".
- GrooveOff.tsx:29 "Your drum level" / "רמת התופים שלכם".
- PeakHunter.tsx:61.
- VoiceLevelTest.tsx:27 `'level {n}'`.

**Other**
- TeacherLoop.tsx:46–57 "רמה בנושא", "רמה בטכניקה", `level: 'Level'`.
- Path.tsx:97 "רמה אחת עמוק יותר".
- Arcade.tsx:763, :823, :831.

**Word collisions the spec creates**
- "First steps" / "צעדים ראשונים" becomes Level 0. It is already the name of six course units and families: openers.ts:155, :193, :245, :294, :343, :394; bassFirst.ts:136; badges.ts:439–441, :833, :900, :926, :956. So the Level 0 Path section would contain a unit called "First steps". G3's "no duplicates" rule would also fail on all of these.
- Repertoire "hardest Level 4" (§1, from SM §7 `card`) uses "Level" for a content tier, not a reached level.

**Guards miss this.**
- G3's static rule only requires an import of `levelLabel`. A file can import it and still render `{tx.level} {n}`.
- G3's render check only inspects `[data-level]` elements.
- G2-d catches `"Level {n}"` values (the `vocalLevel` strings) but plans no rename, so phase 7 would break.

**Fix.**
1. Pick the content-position words, for example "Exercise 3 of 12" / "תרגיל 3 מתוך 12" for drill families and vocal levels, and "Stage" for every game label and start picker. This is a UI decision, so the spec can make it.
2. Rename the "First steps" units, for example to "Getting started at the piano".
3. Repertoire: "hardest: ≈ ABRSM 4", or the card tier without the word "Level".
4. Add an §8.7 inventory with the rows above.
5. Add a render rule to G3: any text node matching `/\b(Level|רמה)\s*\d/`, or a "Level" / "רמה" label next to a number, must sit inside a `[data-level]` produced by `levelLabel`. Add Drills, PracticeKeys, Tools, Encore, Challenge and a game result card to the render set.

### R2. Elo and rating displays the inventory missed (G1-d only catches imports from rating.ts)

**Displays not in §8**
- **Ear "Level, by area" chart.** ProgressOverTime.tsx:396–411 is titled "Level, by area" / "הרמה בכל תחום" with the subtitle "From the rating in each area", and shows Elo percentages.
  - It is fed by `Snapshot.level` (snapshot.ts:39–40, :131, :299), `earLevels(ratings)` (earSnapshot.ts:31), snapshotInputs.ts:32 and `levelSeries` (progressSeries.ts:260).
  - The teacher's read-only ProgressOverTime shows the same card.
  - TV v6 still syncs this value: day row `profile.level (Ear ratings)` (SPEC-TEACHER-VIEW §4.3 table).
- **Practice diary.** PracticeDiary.tsx:103 / :348 `ratingLine: 'Level {now} · best {best}'` renders the Elo `now` / `best` of plateau.ts:111, :118 as a "Level".
- **Encore difficulty chip.** `DiffBadge` (encore/bits.tsx:85–89) shows "Grade 7 · 1330", which is a grade name plus a raw difficulty number.
  - Callers: Encore.tsx:1005, :1147, :1489 (`gradeOf`).
  - The phrase feed line also says "grade 7" / "דרגה 7" (socialRound.ts:165–169), and EncoreRun.tsx:164 and community.ts:177 post that grade.
- **Tools tab.** Tools.tsx:95 `runsWorkshopHint 'Level {n}'` comes from `runLevelFor(ratings.agility.r)`. Tools.tsx:111 recommends via `modesLevelFor(ratings.modes.r)`.
- **Strings not in §8.3**
  - `rating` 'Rating' / 'דירוג' (strings.ts:164, :1098);
  - `practiceNoRating` (:451, :1385);
  - `trendsHint` (:1533);
  - `timedAuto` / `timedOn` "הדירוג" (:1076–1077);
  - `absoluteHint` "לא נכלל בדירוג הכללי" (:1686);
  - `domainsHint` "Your rank in each area" (:30).
- **Lesson copy.** content/mini/mySong.ts:101 ("feeds your dictation rating") and content/mini/voice.ts:348 ("melodic-memory rating… pitch rating").
- **Recap.** Recap.tsx:10 and :269 still import and render `RatingCard`. The Recap row in §8.2 lists only `LevelBar`.

**Fix.**
1. Add these items to §8.
2. Delete `Snapshot.level` and the "Level, by area" card, or put the Ear area levels from §3 there.
3. Add an A-TV amendment that strikes `profile.level`.
4. Encore: keep a difficulty band without a grade or a number. Owner input may be needed, because Encore difficulty is a product feature.
5. Extend G1-d. A render rule should check that no text node in the render set matches a 3–4 digit number outside `♩` / XP / time contexts, and the rule should also cover `.r` reads of `Ratings` in `src/ui/**`.

### R3. pp–ff renders missed, and G4's allow-list is factually wrong

**Missed renders**
- **Daily challenge.** The bands are `BAND_NAMES` "soft · pp–p", "mid · mp–mf", "loud · f–ff" (gameTiers.ts:1359), rendered at Tournament.tsx:131. They are also keys on the server (`toneturn_daily_*` `band`, 20261128).
- **Game badges.**
  - badges.ts:1087–1092 `tier-mf/f/ff`: "Plays mf" / "מנגנים mf", "Clear mf in any game". §8.1 cites only :1096.
  - `TIER_TONE` is at badges.ts:1087, not gameBadges.ts:74. Line 74 is `TIERS`, which is also pp–ff.
  - gameBadges.ts:110 desc reads "clear mf" / "לעבור את mf".
- **Feed detection.** socialRound.ts:92 `LEVEL_ORDER` and `milestonePosts` (:104–110) post `level` rows keyed on pp–ff.
  - The live DB has 4 `level` activity rows with payloads `mf` / `mp` (ear, keys).
  - §6.13 handles only old `rank` rows. These would render as "moved up to Level mf" under the v2 text.

**G4 allow-list errors**
- tiers.css is the game-tiers stylesheet: its header reads "Game level tiers (GAMES_TIERS_PLAN)", and it is imported by TierChips, GameBoard and App. It is not Touch CSS.
- The Touch drills use no `.dyn` class anywhere.
- `[data-touch]` and `[data-notation]` do not exist.
- So G4's CSS rule would keep exactly the game styling it is meant to remove, and its render exemption has nothing to attach to.

**Fix.**
1. Inventory the items above.
2. Rename the daily bands, for example "Stages 1–2 · 3–4 · 5–6".
3. Delete or hide the old `level` rows: render nothing when `level` is not a number, plus a cleanup in step 4 of §10.2.
4. Correct G4: no `.dyn` selector anywhere except an explicit notation class.
5. Add `data-touch` / `data-notation` to the Touch and DrumViews renderers as part of phase 5.

### R4. Grade, band, metal and "Mastered" names left in content, and false positives in G2-b

**Missed**
- **"Grade N" / "כיתה N" titles**
  - bassRiffFeel.ts:72, :148–152;
  - guitarFirst.ts:226, :274–278;
  - badges.ts:821 ("Bass Riffs Through Grade 3" / "עד כיתה 3");
  - bass.ts:2893–2895, :3141–3143, :3162 ("Grades 1–3", he "שלבים 1–3": the Stage word for a grade);
  - upright.ts:25.

  G2-c's `/^Grades? \d/` misses "(Grades 1–3)". No rename is planned, so G2 fails in phase 7.
- **Monthly challenge tiers.** Badges.tsx:44–48 names them Bronze / Silver / Gold (used at :123). The challenges are moved (§6.13), so their tier names survive. Also Badges.tsx:34 and :40 "Area ranks" / "Unranked" / "ללא דירוג".
- **"Mastered" badges.** badges.ts:1120–1124 "Unit Mastered" / "יחידה נשלטת", "Five / Twenty Units Mastered". §1.1 and U2 retire "Mastered".
- **Sub-skill honours.** badges.ts:313–321 "Gold Star", "Master Seal", "Golden Key". G2-a misses them because they are not whole strings.
- **"דרגה" outside scale degrees** (§1.1)
  - SettingsScreen.tsx:1493 "(levels, ranks, streaks)" / "(רמות, דרגות, רצפים)";
  - AreaProgress.tsx:89 "הדרגה והדרך לדרגה הבאה";
  - CourseLevels.tsx:28 aria "הדרגה בכל קורס";
  - Friends.tsx:352 "הדרגה ב…" and :357 "הדרגות של החברים";
  - Encore.tsx:1463 sort "Rank" / "דרגה";
  - badges.ts:885 and content/mini/bassNiche2.ts:23–62 (standards "tiers" = "דרגה");
  - SM's own Sight-reading definition "בדרגות העליונות".

**G2-b false positives (whole-string match)**
- "מתחילים" is the "Start" button: openers.ts:523, :543, :1024; strings.ts:1304; App.tsx:4380; Drills.tsx:2593; MelodyPuzzle.tsx:65; RoadMap.tsx:56.
- "Advanced" is a legitimate title:
  - SettingsScreen.tsx:1479 (settings group);
  - generate.ts:6409 (piano family);
  - repertoire.ts:29 (`REP_TIERS`);
  - courseStart.ts:282, :288, :294 (track choices).
- "יציב" means "steady": Trends.tsx:22, topicsStageC.ts:247.

**Fix.**
1. Inventory the items above with renames:
   - grade-styled titles → "RSL-1-style riffs" or plain content names;
   - challenge tiers → I · II · III;
   - unit seal → "Unit sealed";
   - setlist tiers → "set".
2. Scope G2-b to the AST contexts of the retired maps: `bands`, `section`, `SKILL_LEVELS`, and `sectionOf` consumers. Then rename or allow-list the content titles explicitly.

### R5. Hebrew and old area names on progress screens missed, and G2-i / G6 miss ternaries

**Missed renders**
- ProgressOverTime.tsx:331–332 `name: he ? 'טכניקה' : 'Technique'`, 'אלתור'.
- ProgressOverTime.tsx:432–440, the "By ear and reading" card: 'משמיעה' and 'קריאה', with the **old** English name "Reading".
- ProgressOverTime.tsx:508, the Improvisation card title 'אלתור'.
- PracticeDiary.tsx:87–94 (area kinds).
- continuePlace.ts:42–45 (placement copy that §6.15 rewrites).
- Drills.tsx:995 `ear: { en: 'Ear', he: 'שמיעה' }`.
- Arcade.tsx:366.

**Guard gaps**
- G2-i inspects only `{en, he}` literals under `name` / `label` keys, so `he ? '…' : '…'` ternaries pass.
- G6 render only checks text inside `[data-axis]`, so an un-annotated Hebrew name passes.
- ProgressOverTime, PracticeDiary and Insights are not in the G3 / G6 render sets, although §6.3 and §6.18 change them.

**Unclassified labels.** Some of these are navigation labels, such as the "Technique" hub (Sidebar.tsx:37, CommandPalette.tsx:22) and the "By ear / From the page / From memory" channel names (ProgressOverTime.tsx:327). The spec must say whether those are area names (then English) or not. G2-i would flag 'משמיעה' either way.

**Fix.**
1. Inventory the items above.
2. Classify the navigation and channel labels.
3. G2-i: add the `cond ? he : en` pattern.
4. G6 render: no text node equal to a Hebrew area name in he.
5. Add ProgressOverTime (instrument, Ear and readOnly), PracticeDiary and Insights to the render sets.

### R6. Retiring stars 4–5 breaks the status ladder of every non-technique step, and EI is not amended

**Status ladder**
- `stepLadder` (statusLadder.ts:146–151) maps `masteryStars ≥ 5` → closed and ≥ 3 → almost.
- §5 caps topic stars at 3, so every Ear, theory and lesson step stays at "near" forever.
- That freezes the "closed" counts on the Ear course: snapshot status, ProgressOverTime "Where each area stands", the TV "N items closed" line, and stretch.ts:111.

**Literals G1-g misses.** `masteryStars` returns literal `4` (path.ts:1959), and `levelStars` returns `5` / `4` (plan.ts:187–188). G1-g matches only the names `MASTER_STARS` / `TECH_MASTER_STARS` and `LEVEL_MAX_STARS = 5`.

**Stale comments.** App.tsx:1848, badges.ts:1120, path.ts:139 and :1204, and stats.ts:61 still describe the 5★ seal.

**EI conflict.** SPEC-EAR-INTELLIGENCE owner decision 1 ("the fifth star doesn't require speed") and §4.8 (stars by achieved difficulty) presuppose five Ear stars. A-EI does not strike them.

**Fix.**
1. Define the non-technique step status from evidence, for example: learning → near at 3★ → closed when the step's tier has a passed promotion round, or its cold accuracy passes.
2. Add `stepLadder` to §8.1.
3. Extend G1-g to `stars >= 4|5` comparisons and literal returns in path.ts and plan.ts.
4. Add A-EI-2, which strikes decision 1 and §4.8's 5-star scale. Say whether this needs an owner OK, because it reverses a recorded owner decision.

### R7. The level-up definition contradicts the never-falls amendment through the Stage B epoch

**The conflict**
- §2.8 defines a level-up as "a rise of `rankHW`".
- §10.1.2 / A-SM-5 show `max(Stage B rank, Stage A point)` permanently.
- SM §4.7 resets the rank at the epoch.
- So after the epoch, a Stage B `rankHW` rising from 2 to 3 under a shown Level 4 logs a `LevelUp`. That gives +100 XP, Momentum, a feed post and a badge, plus a moment saying "You reached Level 3" to someone already shown Level 4.

**Unclear rules**
- "The Stage A point" is not defined as frozen at the epoch. If it keeps moving, warm passes drive the display forever, and the Stage B guard never matters on screen.
- SM §4.7 shows Stage A (`basis: 'warm'`) with a small "provisional" mark. §10.1.1 says `provisional` is false in Stage A. A-SM does not amend SM §4.7.

**Fix.**
1. A level-up is a rise of the **shown** area level's high-water. Store a `shownHW` per axis in `ax:<course>:store` (merge max).
2. `stageAPoint` is frozen at the epoch.
3. Add A-SM-7, which strikes the Stage A "provisional" mark, or keep it and align §10.1.1.
4. Add a G5 / phase-B test: no `LevelUp` while the Stage B rank is ≤ the shown level.

### R8. The friend and teacher payloads cannot render the specced screens, and the TV shapes disagree

**Friend card.** `course_levels` v2 is `{l, a: {axis: n}}` (§10.2 step 2). It has no bar fraction, no level-up date and no provisional flag. Yet the §6.13 friend card (slide 7) draws a per-area **bar** and "Moved up this week: Technique to Level 3".

**Teacher payload**
- §6.14 defines the `axes` payload as `{l, b: [have, need], p?, prov?}`.
- TV v6 uses `axes.level` 0–8 with `into` ≤ 0.95 (TV bounds table) and `barHW[area:tier]` on the server (TV §4.3 day row).
- TV keys areas by `area[<course>:<section>]`, while this spec keys them by v7 axis.

**Privacy text.** `shareStats` is `'levels' | 'activity' | 'nothing'` (stats.ts:882), and `'activity'` also shares levels (`canSeeLevels`). §10.3 says `'none'`, and says `'activity'` shares only effort. With the default `'levels'`, the friend card's effort line (slide 7) is hidden, and §6.13 does not say so.

**Fix.**
1. Define one area record, for example `{l, i (into, 2 dp), p?, v? (provisional), u? (last level-up day)}`, for both `course_levels.a` and TV `axes`. Recompute the size bound for it.
2. Add A-TV-1: TV re-keys `area[]` by axis, adopts the record, and drops `profile.level` (R2).
3. Correct the §10.3 privacy row.
4. State that the effort line on the friend card follows `canSeeActivity`.

### R9. Errors in the server plan, checked against the live catalog

**Wrong names and missing columns**
- The rating RPC is **`toneturn_report_rating`** (20261115:12; cloud/social.ts:185; live). There is no `toneturn_set_rating`, so §8.5 and phase 7 would drop nothing.
- `toneturn_profiles` also has **`rating_at`** (live), which is missing from the drop list.

**Daily "near your level"**
- The function is `toneturn_daily_peers` (20261118:213).
- `toneturn_daily_results` has **no course column** (live: user_id, day, version, points, correct, squares, answers, times, created_at, band). So "the same course level ±1 in the board's course" (§4.2, §10.2 step 6) is undefined.
- The board is also split by the pp–ff bands of 20261128 (R3).

**Live functions that read rating:** `toneturn_daily_peers`, `toneturn_friends`, `toneturn_league`, `toneturn_my_classes`, `toneturn_report_rating` and `toneturn_room_state`. Step 7 should name `toneturn_room_state` and the tournament list function explicitly.

**Census, for the dry-run baseline**
- 3 profiles; 1 with `course_levels` (ear mf, guitar pp, voice mp); 2 with a rating.
- 2 league rows, 0 above tier 1.
- 2 `rank` and 4 `level` activity rows.
- The current size check is `pg_column_size(course_levels) <= 512`.

**Fix.**
1. Correct the names and add `rating_at`.
2. Pick the daily course (presumably Ear) or drop the filter.
3. Add the activity-row cleanup from R3.

### R10. Guard false negatives and false positives, beyond those noted in R1–R6

**False positives**
- **G1-b** `courseLevels?\(` would flag the **new** `progressModel.courseLevel()` (§2.1 names the same symbol).
- **G1-b** `\bDYN\b` hits vocal.ts:1392 (a legitimate vocal-dynamics helper).
- **G1-c** `band\(` hits DrillTake.tsx:355 (a local `band(i)`) and BeginnerShell.tsx:219 (`cfg.band(`).
- **G1-c** `Band\b` hits backing-band copy: ImprovStudio.tsx:713, Tournament.tsx:128, DrillTake.tsx:1351.
- **G1-e**, if read as a bare-identifier regex, hits 15 local `levelOf` helpers (coach.ts, stages.ts, touch.ts, CaseShell, KitRead and others). It must be scoped to imports from `engine/level`.

**False negatives**
- **G1-b** `courseLevels?\(\b` fails on `courseLevel()` with no argument (no word boundary after `(`).
- **G1-c** the lookahead `\b(?!Ms|Reason)` is a no-op, because after `\b` the next character is a non-word character.
- **G1-k** covers 16 display files, but T-numbers and tiers are also composed elsewhere (Drills, PracticeKeys, Today extras). There is no render rule for `/\bT[0-8]\b/` text, although U1 forbids T-numbers.

**Scale of the rename.** G1-b's `DynName` rule spans **95 files** (games, cloud/compete.ts, storage/progress.ts, path.ts:69). §7.3 treats this as one row, and phase 5 has no estimate or test for it (for example, that game saves and the `toneturn_game_*` boards still round-trip the 'pp'…'ff' keys).

**Fix.** Rewrite the patterns as AST or import-scoped checks, add the T-number render rule, and size phase 5.

### R11. A shrinking count of areas can raise the course level without new evidence, and `courseHW` then locks it

**Problem.** §2.3 handles a growing N. A shrinking N lowers the strict-majority threshold. Ways N can shrink:
- choosing a style without improvisation, which hides Improvisation (SM §2.6 gate);
- a Touch area that becomes not-measured on a mic device;
- Chord-melody still opens-later.

For example, guitar at N = 8 needs 5 areas. Gating Improvisation gives N = 7, which needs 4. Because `courseHW` takes the max and syncs, a style toggle or a device switch becomes a permanent level-up, with XP and a feed post. That breaks "only measured playing moves it" (slide 1).

**Fix.** Rule that `courseHW` only rises when some area's `shownHW` rose in the same update. Alternatively, compute N over the union of counted areas seen since the last course level-up.

---

## Minor notes

**M1. Citation drift (symbol right, line off).**

| Symbol | Cited | Actual |
|---|---|---|
| `tierOfRating` | tiers.ts:43 | :47 |
| `RADAR_FAMILIES` | Stats.tsx:483 | :479 |
| `ap-rank` | AreaProgress.tsx:36 | :41 |
| `RankShield` | BadgeUnlock.tsx:160 | :185 |
| GameBoard `dyn` | :95 | :99 |
| `CX.byLevel` | Compare.tsx:214 | :67 / :327 |
| `CX.noFriends` | Compare.tsx:313 | :68 / :235 |
| `reportRating` | App.tsx:530 | :539 |
| Flight "Level up!" | :223 | none there |
| Insights "Ear Index" | Insights.tsx:68 | :35 / :43 |
| TodayCards place | :143–166 | :24–27 |

Also, `--tier-*` also lives in features.css.

**M2. Readiness and the round use different thresholds.** Readiness is P(q ≥ 0.6) ≥ 0.9; a round needs a mean q ≥ 0.7 (raw 8/10). A learner at q ≈ 0.65 becomes "ready" and then fails rounds repeatedly. Add the round pass rate at q 0.6–0.7 to the §3.2 harness targets.

**M3. §3.2 changes H2 §1.6's test without an amendment.** It calls the test "H2 §1.6", but uses P ≥ 0.9 and ≥ 20 trials, where H2 uses P ≥ 0.95 and ≥ 8 attempts on ≥ 3 days.

**M4. Ear tier breadth problems.**
- Several Ear tiers hold one topic: Improvisation 1–4 (`call-response` only); Sight-reading 4–5 (`sight`).
- These contradict "≥ 2 always" and will fail Ear-MAP-2.
- Improvisation has no Level 0 row.
- `note-reading 2` sits in both the 0–1 and the 2 rows.
- Say how grouping assigns a level when a group spans tiers 1–4.

**M5. Gaps in the Ear evidence rules.**
- The H2 §1.14 whitelisted `*-ear` instrument families (k-ear, g-ear, b-ear, d-ear) have no route into `EAR_TIER` readiness.
- It is unstated whether games, lessons and the workout count as Ear readiness trials.

**M6. EI rules dropped without an amendment.** EI §4.6's reliability gate (≥ 0.8 before showing an absolute level) and EI §4.5's "round when the range is too wide" are dropped silently. Add them to A-EI.

**M7. Promotion-round details.**
- When an area is ready at several tiers, which tier is offered: the lowest above the level, or the highest?
- The `ax:ear:log:round` id is undefined.
- `ready` merges by max and never clears.

**M8. The "First steps" fallback.** The fallback (no majority, but some practice) shows course Level 0 before any area has a level. Say whether it writes `courseHW` and fires the "Your first level" moment.

**M9. Level 0 level-ups.** A beginner gets up to 9 area Level 0 level-ups, each a moment and +100 XP (capped at 2 a week). Decide whether Level 0 earns XP or a moment. Also:
- one area level-up that lifts the course counts twice in Momentum `promotions`;
- say whether badges are awarded for levels skipped in a jump.

**M10. Hebrew register.** The moment's "עלית לרמה 3" is masculine singular, while §6.15 and §6.17 use the plural ("אתם", "עליתם"). Pick one.

**M11. Prototype gaps.**
- Slide 3 marks past sections "done" / "הושלם"; §5 does not specify past sections.
- Slide 7's "7 of 8 areas" needs a definition: areas at or above the course level.

**M12. New strings need a translation pass.** The new keys have no catalogue entries: "Stage {0}", "near", "Place", "Effort · this week", "Does not change your level" and the level-up copy. Phase 0 should add an extract-and-translate step (memory: i18n-status).

**M13. Item page wording.** "Current form" for instrument areas exists only from Stage B. Stage A detail rows show none, except Time and Improvisation. Say so in §6.2 so the expanded row is not empty.

**M14. Header.** The spec says it was verified on `232b3270`. HEAD is `d60dafa0`, which adds docs only, so the citations are still valid.

---

## Summary for the author

The model itself is sound, and it matches the owner's decisions and the prototype:
- the majority rule and its examples;
- the voice cap;
- the 92 % bar;
- the radar cap;
- `axisLabel` with `translate="no"`, checked against de.json mapping "Time" → "Zeit";
- the Momentum changes.

The round fails on leftovers. Several whole families are outside both the inventory and the guards:
- content "Level" labels (R1);
- Elo displays that do not import from rating.ts (R2);
- the daily pp–ff bands, game badges and old feed rows (R3);
- grade and metal names in content (R4);
- Hebrew area names in ternaries (R5).

There are also three model bugs (R6, R7, R11) and payload and server mismatches (R8, R9). Fix those, convert the guards to AST or render checks that would have caught R1–R5, and send v2 for round 2.
