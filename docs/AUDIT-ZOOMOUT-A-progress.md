# Zoom-out audit A: progress and measurement surfaces (2026-11-30)

**Scope.** These src/ui files, read against the revision specs: Home, Stats (every tab), Charts, ExtraCharts, OverTimeCharts, ProgressOverTime, SkillMap, AreaProgress, CourseLevels, LevelStats, Insights, ErrorMap, Recap, SessionEnd, SinceLesson, PracticeDiary, PracticeLog, Learned, Rating, PlacementMeter, PlaceCharts, PlaceSpark, Streak, Profile, RoadMap, Path, StageStrip, TodayCards, TodayExtras and todayTech. Also the engine code they read: rating.ts, stats.ts, snapshot.ts, progressSeries.ts, sinceLesson.ts, placeSpark.ts, plateau.ts, sessionReward.ts and quests.ts.

**The revision specs.** PM = SPEC-PROGRESS-MODEL v10.1, B = SPEC-BADGES v13.2, TV = SPEC-TEACHER-VIEW v31.1, DA = SPEC-DAILY-ALLOCATION v15, LT = SPEC-LEVEL-TEST v2.1, PL = SPEC-PLACEMENT v3.2, SM = SPEC-SKILL-MAP, DF = SPEC-DIAGNOSTIC-FEEDBACK.

**Method.** I verified every claim against HEAD on redesign-v2 and give file:line for each. I edited no code or specs.

---

## 1. Verdict

The revision covers the **headline** progress screens well. Overview hero, Progress by area, SkillMap, Path sections, CourseLevels, Recap's RatingCard, Insights' Ear Index and the pp–ff, rank and metal words are all named line by line in PM §6 and §8, with guards behind them.

It does **not** cover the second ring of surfaces that still speak the old language:
- the Activity tab: totals, Insights-by-area, History, the overall Elo trend;
- Personal records and the Month in review;
- Home's "measure one area" sheet;
- the Today weekly summary, PlaceSpark, SinceLesson and the projection;
- the PracticeDiary counters, SessionEnd's milestone and graph choice, and the Streak celebration.

The biggest uncovered leftover is a **third area taxonomy**: the seven Elo `DOMAINS` with `t.domainNames` ("Pitch & harmony", "Rhythm & time", "Memory & structure", …). It is still shown on 12 screens beside the v7 axes. No new spec names it, and no guard would catch it.

There is also a **measurement layer** that no spec governs at all:
- best-ever and best-day records (warm-peak bias);
- a tempo index that falls when items close;
- volume headlines that stand in for progress;
- several reachable zeros.

The guards are lexical (words, identifiers, a sentinel on raw Elo values). So they would miss:
- every percentage and best-ever measure;
- Elo **differences** (the Month review's "▲ +43");
- path-step "שלב" without a following number;
- the domain names held in strings.ts;
- everything on screens outside the §9.3 render set.

Before building, the owner's two-layer fear is justified for this slice. About a third of the surfaces would ship in the new language and the rest in the old.

---

## 2. Coverage table

The legend:
- **Coverage** says whether the new specs fully specify the replacement: full, partial or none.
- Leftovers are given in four dimensions: D = data, Ds = design, P = pedagogy, M = measurement.

| Screen / component | Governing spec after the revision | Leftovers today (D / Ds / P / M) | Coverage |
|---|---|---|---|
| **Stats Overview** (`OverviewV2`, Stats.tsx:369–438) | PM §6.1, §8.2 | **D:** pp–ff chips `DYN` (:381–387), "points to next" (:389), `courseLevel` Elo (:373), "הדרגה" (:378). **M:** the hero bar is Elo `into` (:392). The Areas card shows for instruments only (:404) | full |
| **Stats Overview: overall card** (`OverviewView`, :500–531) | PM §8.2 (:500–526 delete) | **D:** Overall Elo, band, "best ever", percentile vs league and friends (:514–525). **M:** percentile of an Elo | full |
| **Stats Overview: Personal records** (`RecordsCard`, :741–772, rendered at :528 and :669) | **none** (SPEC-STATS S20 still governs; B §4 defines a *different* records strip on the Badges tab) | **M:** "Best accuracy day" (:751, a single-day peak over mixed difficulty), "Fastest perfect lesson" (:752), "Longest run of right answers" (:750, which B §4 explicitly drops as device-local), "Fastest clean tempo" = max `cleanBpm` ever, with no ≥ 95 %-of-target rule (:746). **Two records surfaces would coexist** | none |
| **Stats Activity tab** (`ActivityView`, :548–570) | **none** (SPEC-STATS §3; PM deletes `TrendDetail` via Trends.tsx:179–300 but never names this call site) | **D:** the overall Elo trend chart `TrendDetail skill="overall"` (:562). **M:** the totals tiles XP, answers, accuracy % and median speed (`TotalsTiles` :352–366). Accuracy is pooled over every content tier, so it falls when the learner moves up | partial |
| **Stats Activity: Insights** (`InsightsView`, :800–886) | **none** (SPEC-STATS §1 and S8, S15) | **D:** "By area" uses the Elo `DOMAINS` and `t.domainNames` (:880–883); "Strongest / weakest" uses `t.skillNames` (:840). **M:** accuracy by area, time of day, weekday and input over mixed difficulty. "Sessions that went best" = accuracy × speed (:842–850, warm-peak). **P:** "You're 12 points more accurate in the morning" teaches nothing about level | none |
| **Stats Activity: History** (`HistoryView`, :890–960) | **none** | **D:** the area filter and row area use `DOMAINS` and `domainNames` (:900–906, :933). Per-session "+XP" and "first try / total" is fine as effort | none |
| **Stats Activity: calendar** (`ActivityCalendar`, :676) | none (SPEC-STATS S19) | Effort only, so acceptable. TV §4.2 owns the minutes | partial |
| **Stats StatsView** (:572–675) | PM §8.2 (delete) | Elo per domain and skill, bands, peaks and percentiles | full |
| **Month in review** (`MonthReviewIcon` / `MonthReviewSheet` / `shareMonth`, Stats.tsx:1154–1329; engine/stats.ts:844–858) | **none** (SPEC-STATS S16) | **D:** "Best gains" = **Elo deltas per skill** "▲ +43" on the sheet (:1288–1296) and the share image (:1171); "Most practised" = Elo domain (:1170, :1285). **M:** month accuracy % pooled over tiers (:1168). **P:** it celebrates rating points, which PM says show "nowhere" (PM §1) | none |
| **Awards tab** (`AwardsView`, `TrophyCase`, `TIER_HEX`, `TierBadge`, Stats.tsx:220, :962–1124) | B (B table at SPEC-BADGES:1068 "go") | Metals bronze → diamond (:220, :1076), `SX.tiers` (:162), cat "Levels" (:160) | full |
| **AreaProgress** (AreaProgress.tsx) | PM §6.2, §8.2 | **D:** `T_TIER_NAME` "Grade N" (:22), "הדרגה" (:89). **M:** "new bests this week" (:34, warm peaks); "♩best" = max `cleanBpm` ever (:73–77), and PM's facts line "♩96" never says *which* tempo. **P:** "Not started yet: X, Y" (:93) | partial (the ♩ source and the bests are unspecified) |
| **ProgressOverTime** (ProgressOverTime.tsx) | PM §6.3, §8.2, §8.6; SM-MIG-1 | **D:** "Level, by area / From the rating" (:397); `almost` (:212, :219); Hebrew area names (:331–332, :432–440, :508). **Words:** tile "Moved up" = he **"עלו שלב"** (:304) and "Exercises at each **step**" / "בכל **שלב**" (:372) use Step / Stage for item-status rungs, against PM §1.1. **M:** the "Of target tempo" tile and the weekly deltas read the snapshot tempo index (progressSeries.ts:142–150). That is the *median share of target over played, not-closed items* (snapshot.ts:19), so it **drops whenever items close** and a new item enters low. "▼ vs last week" tiles (:364) | partial |
| **ProjectionCard** (ExtraCharts.tsx:135–226, in Over time :528) | none (TV covers the kit for teachers) | **P / M:** "How long until the keys are closed", "at your pace: about 3 months", hours left (:160–175). A volume-to-completion forecast in a screen that PM says is about levels | none |
| **SinceLesson** (SinceLesson.tsx; engine/sinceLesson.ts) | TV V9 (the lesson day); PM none | **M:** "0 minutes · 0 practice days" is reachable (SinceLesson.tsx:28); "No change" (sinceLesson.ts:54); the tempo index in % (:51), with the same fall-on-close artefact; areas are snapshot section keys. **No level row**: the one screen a teacher reads after a lesson shows no "moved up to Level 3" | partial |
| **OverTimeCharts** (chart kit) | TV (kit), PM none | Neutral components. `WeeklyRing` and `PracticeCalendar` show volume | full (as a kit) |
| **SkillMap** (SkillMap.tsx) | PM §6.5, §8.2; SM §8.1 | **D:** Elo bands and ratings (:191, :351–352), `EarChordCard` (:415–432), `TrendDetail` (:206), `sectionRanks` (:24); the **Ear list grouped by Elo `DOMAINS` with `domainNames` and Elo-% bars** (:168–181; PM never names this block, though G1-d would flag the `domainValue` import); the "measure this area" button per Elo domain (:214). **My styles** (:60–99): "done" = `techStars ≥ TECH_DONE_STARS` and a **% bar that reaches 100 %** (:96). **P:** "Recommended next" = the lowest Elo skill (`weakestSkill`, :129–130) and "For your level: <lesson>" from Elo (`recommendFor`, :202, :366). That competes with DA's `lag` | partial |
| **CourseLevels / Profile** (CourseLevels.tsx; Profile.tsx:425) | PM §6.4, §8.2 | pp–ff chip (CourseLevels.tsx:11–20), "הדרגה" aria (:28) | full |
| **Path** (Path.tsx) | PM §5, §6.6, §8.2 | **D:** band sections (:50, :95, :130), "Mastered / Rank up" (:73–76, :118–120), later sections (:706–712). **Section header "{p}% known" bar** (:51, :96, :556–561): a catalogue percentage that PM §6.6 neither keeps nor retires. **Words:** path steps called **"שלבים"** in he: `known` (:90), `updatedChecked` (:109), `histSub` (:116), `backToStep` "חזרה לשלב שלי" (:94). PM §1.1 says Step / צעד. **M:** lesson-node stars from the **best ever** lesson score ÷ `TOTALS` (Path.tsx:138; Home.tsx:92–97). `DOMAIN_HUE` from the Elo domains (:33) | partial |
| **Home / Today: level sheet** (Home.tsx:184–226) | **none** (PL §9 defines Ear per-axis tests but not this entry) | **D:** "Or measure one area:" lists the **Elo `DOMAINS`** by `domainNames` (:206–218), e.g. "Creative & applied", "Instrument & sound". The test then places **v7 Ear axes** (PL §9.1). The labels and the result disagree | none |
| **TodayCards** (TodayCards.tsx) | PM §6.7 (two lines) | **D:** the league "Place" (:166, covered). **Effort:** a **daily XP goal** bar "12/30 XP" (:152–160; `DAILY_GOAL_XP` Home.tsx:66), next to DA's minute pace and TV's weekly session target. That makes two effort goals. **M:** the repertoire goal bar `now/target` (:79) can be full. PM §6.7's "<AxisName> · 1 exercise to Level 3" has **no host card** | partial |
| **WeeklySummaryCard** (PlaceCharts.tsx:177–226; progressSeries.ts:282–318) | **none** | **M:** it headlines the **largest absolute change**, which can be a drop: "minutes this week, **down** from 40", "**0** closed this week, against 3", "62 % of target tempo, from 70 %" (progressSeries.ts:313–316). With no change: "This week: **0 minutes on 0 practice days**." (:310). It shows no area level at all | none |
| **TodayExtras** (`WaitingAsk`, TodayExtras.tsx:31–52; App.tsx:3996) | none (SPEC-WORKOUT §9.4) | **D:** `area: DomainId`, named by `t.domainNames[waitArea]` (App.tsx:3998). An Elo domain "keeps waiting", in a path whose sections PM now builds from v7 axes | none |
| **todayTech** (todayTech.ts) | DA (internal) | `playerTier` (:45) is allowed internally (G1-k). No display leftover | full |
| **Recap** (Recap.tsx) | PM §4, §6.8, §8.2 | `RatingCard` (:269), `LevelBar` XP level (:254, :416–431), `LevelStatsLine` puzzle `band` (:332; PM §8.5 renames the key). Lesson stars and fluency score (:207–216) are unchanged and unspecified (they are session feedback, which is acceptable) | full |
| **LevelStats** (LevelStats.tsx) | PM §8.3 (`peersDaily`, `peersPuzzle`), §8.5 | "{g}% gold" (`peersPuzzle`) → "solved first try" | full |
| **Rating** (Rating.tsx) | PM §8.2 (whole file deleted) | Elo, band, peak | full |
| **SessionEnd** (SessionEnd.tsx; sessionReward.ts) | PM §6.9, §6.11 | **M:** the big milestone slot is all volume: "Your fullest week: 214 min", "fullest month", "longest session", "average session" (sessionReward.ts:21, :106–110, :233–239). PM adds `levelUp` but never ranks it against these. The improvement graph = the **running best** of an item's last 10 takes (:139–158), which cannot fall by construction (warm peak) | partial |
| **Streak** (Streak.tsx) | **none** of the new specs (DA / TV own the streak rules, not this UI) | **Ds:** a 36-piece **confetti** burst on milestones (:110, :180–186), against PM U10 and memory mature-clean-ui. The gems shop and frames are game-shop chrome (`frame-gold` is allowed by PM §7) | none |
| **PracticeDiary** (PracticeDiary.tsx) | PM §6.18 (`ratingLine` only), §2.7.1 (tabs → `kindLabel`) | **D:** `ratingLine` "Level {now} · best {best}" = Elo (:102, covered). **Zeros:** "{n} takes · **0 clean**" (:67, :428), "This week: **0** of 3 days" (:58, :310), "Today: **0 min** measured" (:60, :315). **M:** the skill-scope plateau still runs on Elo (plateau.ts:3–4); the "Slipping" card compares to "best before" (:100–101), a warm-peak reference | partial |
| **Insights screen** (Insights.tsx) | PM §6.18 | Ear Index card and history (:35, :68–70, :103–110), `refreshProfile(earIndexHistory)` (:70), "Technique / טכניקה" header (:44 → `navLabel`) | full |
| **PlaceSpark** (PlaceSpark.tsx; placeSpark.ts) | **none** (SPEC-PROGRESS-CHARTS §7) | **M:** "**0 closed · +0** this month" is reachable (placeSpark.ts:48); Repertoire and Improvise sparks = **minutes** (volume as the place's progress, :50–51), while PM §1 gives Repertoire "6 tunes · hardest ≈ ABRSM 4" | none |
| **Learned** (Learned.tsx) | PM §2.7.1 (`areaNames` → `topicLabel`) | A lessons-completed bar that can be full (:54); a checklist, not a level | partial |
| **PracticeLog** (PracticeLog.tsx) | TV §8 (`isLog`), B | Effort only (XP per logged day) | full |
| **PlacementMeter** (PlacementMeter.tsx) | PL (says "needs no change", PL:261) | Rung "3/8" (:55–57) sits next to the new "Level N" scale with no word; `placementLines` (PM §6.17 DF) | partial |
| **StageStrip** (StageStrip.tsx) | PM §6.17 / G7 (:32 aria → `count`) | The `done.length` "{n} stages" chip (:36) | full |
| **Charts, RoadMap, ErrorMap** | not progress surfaces (lead sheets, form strip, per-take bars) | Charts.tsx:170–171 "Improvise — levels" is in S.1 | n/a |

---

## 3. Gaps, ranked by severity

**G-A1 (blocker). A third area taxonomy: the Elo `DOMAINS` and `t.domainNames`.** The seven Elo domains (strings.ts:602, :1536) still name areas on these sites:
- Home's level sheet (Home.tsx:206–218);
- SkillMap's Ear list and measure buttons (SkillMap.tsx:168–181, :214);
- Stats Insights (:880–883), History (:900–906, :933) and Month review (:1170, :1285);
- Workout (Workout.tsx:203, :414, :749, :941), Intake (Intake.tsx:501) and Settings (SettingsScreen.tsx:214);
- the Today `WaitingAsk` (App.tsx:3998).

The data under them is keyed by `DomainId` as well (`statsDays.byArea`, path priorities, `MonthReview.topArea`). PM never mentions `DOMAINS` or `domainNames`. Its §2.7.1 area-name sites, §8.6 table and G2-i list (whose Hebrew names do not include "גובה והרמוניה", "קצב וזמן", "זיכרון ומבנה", "קריאה ותיאוריה", "יצירה ויישום", "כלי וסאונד") all miss it. Only Compare and Arcade, which are deleted for other reasons, lose their `domainNames`. **This is exactly the two-layer outcome.**

**G-A2 (blocker). Elo still on screen through routes the guards do not watch.**
- The Month in review "Best gains" shows Elo deltas (engine/stats.ts:845–858; Stats.tsx:1171, :1292). G1-d's sentinel checks Elo *values*, not differences. `monthReview` is not in §8.1's stats.ts rows (:203, :356, :663–680, :870). The sheet is not in the §9.3 render set.
- Activity's overall trend (Stats.tsx:562) is implied only by deleting Trends.tsx, and the Activity tab is not in the render set either.
- The PracticeDiary skill plateau runs on Elo (plateau.ts:3–4). PM changes its text only.

**G-A3 (major). Two records surfaces.** Stats Overview's `RecordsCard` (SPEC-STATS S20) keeps "Best accuracy day", "Fastest perfect lesson", "Longest run" and an unrestricted fastest tempo. SPEC-BADGES §4 builds a different Records strip on the Badges tab: it drops the device-local runs and limits tempo to ≥ 95 % of target. No spec retires `RecordsCard`.

**G-A4 (major). The measurement layer has no owner.** No new spec defines what these numbers mean or forbids their biases:
- the tempo index that falls when items close (snapshot.ts:19; progressSeries.ts:142–150; used by Over time tiles, WeeklySummary and SinceLesson);
- the pooled accuracy % over tiers (TotalsTiles, Insights, Month review);
- best-ever and best-day records (RecordsCard, AreaProgress `bestOf` and `weekBests`, SessionEnd `runningBest`, PracticeDiary "best before");
- volume headlines standing in for progress (SessionEnd milestones, PlaceSpark minutes, WeeklySummary minutes, ProjectionCard hours).

PM's measures stop at the level itself; PM §1 lists "current form" but no chart semantics.

**G-A5 (major). Discouraging zeros outside the audited set.** These zeros are reachable:
- PracticeDiary "0 clean" (:428), "0 of 3 days" (:310) and "Today: 0 min" (:315);
- SinceLesson "0 minutes · 0 practice days" (:28);
- PlaceSpark "0 closed · +0" (placeSpark.ts:48);
- WeeklySummary "0 minutes on 0 practice days" and "0 closed … against 3" (progressSeries.ts:310, :315).

PM U8 checks only render-set screens; PracticeDiary is in the set, but these lines are not in its §6.18 item.

**G-A6 (major). Today has no specified level surface.** PM §6.7 gives a line ("<AxisName> · 1 exercise to Level 3") but no host. Today's cards show XP, league place, quests, pitch memory, the repertoire goal and a weekly summary that can headline a drop (progressSeries.ts:313–316). SPEC-TODAY §2 still governs the layout.

**G-A7 (major). Word-sense leftovers the guards miss.**
- Path steps "שלבים" / "לשלב שלי" (Path.tsx:90, :94, :109, :116).
- Over time "עלו שלב" (ProgressOverTime.tsx:304) and "Exercises at each step / בכל שלב" (:372) for item-status rungs.

G7's Stage and Step patterns need a number *after* the noun, and G9.5's list does not include these lines.

**G-A8 (minor). Catalogue percentages and full bars not in PM's lists.**
- Path's "{p}% known" section bar (Path.tsx:556–561);
- SkillMap "My styles" done bar, which reaches 100 % (:96);
- Learned's lessons bar (:54);
- TodayCards' repertoire goal (:79).

U1 and U3 would flag the Path and SkillMap ones in the screenshot audit, but no guard or §6 row does.

**G-A9 (minor). Pedagogy split on the SkillMap.** "Recommended next" and "For your level" come from the lowest Elo skill (SkillMap.tsx:129–130, :202), while DA's planner chooses by level `lag`. The app would have two "what next" engines.

**G-A10 (minor). Placement entry versus placement result.** The Home sheet and the SkillMap "measure" buttons start a *domain* test (`onPlacement(d.id)`), but PL §9 places and re-tests *Ear axes*. Neither PL nor PM re-specifies the entry.

**G-A11 (minor). Design leftovers.** Streak confetti (Streak.tsx:110, :180–186) and the gems shop sit outside any revision spec. PM U10 forbids confetti only on audited screens.

**G-A12 (minor). Two effort goals.** The daily XP goal (TodayCards.tsx:152–160) and DA's minutes pace and weekly target (TV §4.2) are not reconciled. PM §4's "Effort card" lists no contents.

### Old specs that still govern and contradict

| Old spec | Sections that must be retired or amended | Why |
|---|---|---|
| **SPEC-STATS** | §1 (whole table), §2 ("best in frame / best ever", level change ▲▼), §3 (Map · Stats · Insights · History · Awards), §4 (`bySkillR`, `peaks`), §5 (metal tiers, "Levels" by Developing / Solid / Advanced / 1600), §6 (tier colours), S1, S4, S8, S10, S13, S14, S15, S16, S18, S20, S21, §9 (ranks per area, Bronze → Diamond, Master) | Not referenced by any new spec, but every item contradicts PM §1 (Elo nowhere) or B (no metals). Only S2, S3, S5, S6, S9, S11, S12, S17, S19 and S22 survive |
| **SPEC-PROGRESS-CHARTS** | §1 (snapshot `tempo` and `level` semantics), §2 (the player's charts list), §5 (the weekly feedback sentence rules), §7 (PlaceSpark, "closed / minutes" as the place's measure) | TV cites it for the teacher kit only. PM §6.3 changes a few series but leaves the chart semantics and the weekly summary under this draft |
| **SPEC-TODAY** | §2 (the order of what Today shows), §3 row "Practise by area tiles (rank + bar)" (SPEC-TODAY:34) | It still assigns "rank + bar" tiles; PM §6.7 doesn't replace §2 |
| **SPEC-COURSE-START** | :156 "First session" badge, **bronze** | Superseded by B, but not marked |
| **SPEC-PATH** | P13 sections by Elo band (SPEC-PATH:237), D5 "banners with % known" (:255), "Mastered ★" (:139, :175), D2 area ranking by Elo domain (:252) | PM A-PR amends SPEC-PATH-ROLE only. SPEC-PATH's band sections and % banners are the source of Path.tsx:556–561 |
| **SPEC-PATH-ROLE** | §2, §8 (5★ mastered, gold ring, "Unit 4 · mastered 5/9", silver refresh), :24 "never full below Master" | Covered by PM A-PR in substance; the text itself should be marked amended |
| **SPEC-PRACTICE-SESSION** | :234 row "Level: rating, rank, course dynamics"; :292 Progress reward "rating gained, a rank promotion"; :304 "+100 rank promotion" | PM §4 removes these in code (`WeekGains.rating`, `promotionBonus`), but the spec still lists them |
| **SPEC-SOCIAL** | its rank and level rows | Outside this slice; flagged by the same scan (8 hits) |

### What PM §8 and the guards would miss

PM's inventory and guards would **not** catch:

1. **`DOMAINS` / `domainNames` on the 12 sites of G-A1.** G2-i lists other Hebrew names and scans render-set files only; the names live in strings.ts. G6 checks v7 names. G1 bans no `DOMAINS` import.
2. **The Month review Elo deltas** (G1-d's sentinel tests values; `monthReview` is not banned; the sheet is not rendered by any guard).
3. **Activity tab and History**: not in the §9.3 render set, so neither G3 nor the U-audit sees them.
4. **RecordsCard's best-ever and best-day rows**: no rule covers them.
5. **The tempo-index artefact and pooled accuracy %**: no measurement guard; G5 covers only the level model.
6. **The zeros of G-A5**: U8 is a screenshot audit on the render set, not a guard. PlaceSpark and the weekly summary run with seeded data in no audit cell.
7. **"שלבים" / "לשלב" for path steps, "עלו שלב" and "בכל שלב"**: G7 and G9.5 need a number after the noun.
8. **Path "{p}% known" and the SkillMap styles bar**: G1-g caps stars, not percentages. U1 ("no catalogue percentage") would catch them only in screenshots.
9. **Streak confetti**: U10 applies to audited screens; the Streak sheet and celebration are not in the matrix.
10. **SkillMap `weakestSkill` / `recommendFor` (Elo-driven pedagogy)**: G1-d bans `domainValue` and `skillsValue` but not `weakestSkill`, `recommendFor` or `evidence`.

What the guards **would** catch: the pp–ff chips (G4), `DYN` (G1-b), `sectionRanks` and `T_TIER_NAME` (G1-f), the `overallRating` / `earIndex` / `domainValue` imports (G1-d), "rating", "Ear Index" and "Overall level" (G2-g), metals (G2-a), "Mastered" (G2-a2), the band sections (G2-b), and "הדרגה" in render-set files (G2-e).

---

## 4. Recommended fixes (and the spec each belongs in)

1. **Retire `DOMAINS` as a display taxonomy** (G-A1). This belongs in **PM**: add a §8.6 row and a §2.7.1 row. Each of the 12 sites becomes one of:
   - an `AxisName` (Ear axes: Home's sheet, SkillMap's list, History's filter, Month review's "most practised");
   - a `topicLabel` (lesson filters);
   - deleted (Insights "By area").

   Add a **G1-n** rule: no `src/ui/**` read of `t.domainNames` or import of `DOMAINS`, except the intake priority mapper if it is kept internal. Add the six combined Hebrew names to G2-i. **SM** gives the `DomainId → axis` map for `statsDays.byArea`, path priorities and `WaitingAsk`; **DA** owns the "keeps waiting" ask once areas are axes.
2. **Month in review** (G-A2). In **PM §6** add a row: "Best gains" → "Moved up: <AxisName> to Level N" from `AreaRec.u` (as the §6.18 Insights card does), or nothing. "Most practised" → `kindLabel` minutes. Ban the `monthReview().gains` field in G1-d and put `MonthReviewSheet` in the §9.3 render set.
3. **The Activity tab** (G-A2, G-A4). In **PM §6**, add a §6.19 "Activity":
   - delete the overall trend (Stats.tsx:562);
   - keep the totals as effort only (time, days, XP);
   - drop pooled accuracy and median speed, or label them per Stage;
   - delete Insights "By area" and keep time-of-day and weekday as minutes, not accuracy;
   - give History filters that use `kindLabel`.

   Add the Activity tab to §9.3.
4. **One records surface** (G-A3). In **SPEC-BADGES §4**, state that `RecordsCard` (Stats.tsx:741–772) is deleted and that the Badges-tab strip is the only records surface; Overview links to it.
5. **A measurement annex** (G-A4). This belongs in **PM**, as a new §1.2 "Chart measures", or in an amended **SPEC-PROGRESS-CHARTS** that PM cites. It should define:
   - the tempo index as a per-item **current-form** ratio over a fixed item set (or drop it);
   - accuracy only per Stage or per level, never pooled;
   - no best-ever record outside B §4;
   - SessionEnd's graph as current form (median of the last 3 takes), not `runningBest`;
   - volume never as the headline of a skill card.

   Add a **G5** property test: closing an item never lowers a shown progress index.
6. **Zeros** (G-A5). In **PM §6.18 / §6.3** add copy rules for PracticeDiary :310, :315, :428, SinceLesson :28, placeSpark :48 and WeeklySummary :310, :315. Omit a zero part, or show "N takes" without "0 clean". Make **U8 a guard**: a render fixture of a practised-but-nothing-closed week fails on `/\b0\s+(clean|closed|min|minutes|of)\b/` and the he twins.
7. **A Today level line** (G-A6). In **PM §6.7**, name the host: the line goes on `WeeklySummaryCard`, which becomes "the week in levels". It reads first a level-up, then "<AxisName> · N exercises to Level n+1", then effort. It never headlines a drop. **Retire SPEC-TODAY §2 and §3:34**.
8. **Word senses** (G-A7). In **PM §6.6 / S.3**, add Path.tsx:90, :94, :109, :116 → צעד / צעדים. In **PM §6.3**, add ProgressOverTime.tsx:304 → "עלו בסולם" / "Moved up the ladder" and :372 → "at each status" / "בכל מצב". Extend G9.5's list with these lines.
9. **Catalogue percentages** (G-A8). In **PM §6.6**, the section header replaces the "{p}% known" bar with "Level 3 · ≈ ABRSM 4" and "3 units left". In **PM §6.5**, "My styles" shows Stage words with no bar, or a bar of ≤ 92 %. Add a render guard: no `role=progressbar` with `aria-valuenow=100` outside effort bars (XP, quests).
10. **SkillMap pedagogy** (G-A9). In **DA** (and A-DA in PM), "Recommended next" on SkillMap reads DA's `lag` choice; delete `weakestSkill` and `recommendFor` from the UI and add them to G1-d.
11. **Placement entry** (G-A10). In **SPEC-PLACEMENT §9.4**, the "measure one area" entry lists Ear **axes** (`AxisName`) and starts the per-axis test.
12. **Streak** (G-A11). In **PM §12**, add the Streak sheet and celebration to the audit matrix and remove the confetti (Streak.tsx:180–186) in favour of the paper motion.
13. **Effort goals** (G-A12). In **PM §4** (or DA), say whether the daily XP goal stays next to the minute pace.
14. **Mark the old specs.** Add a status line at the top of SPEC-STATS, SPEC-PROGRESS-CHARTS, SPEC-TODAY, SPEC-PATH (P13, D5), SPEC-PATH-ROLE §8 and SPEC-PRACTICE-SESSION (:234, :292, :304): "amended / superseded by SPEC-PROGRESS-MODEL §x". Also list them in PM §13 as **A-STATS, A-PC, A-TODAY, A-PATH, A-PS**.

---

## 5. Product questions for the owner

1. **Keep a time-of-day / weekday "When you practise best" card?** Today it compares accuracy, which mixes difficulty and says nothing about level.
   *Recommendation:* keep it as **minutes** only ("You practise most on Tuesday evenings"), or drop it. Never show accuracy.
2. **The daily XP goal next to the minute pace.** Should Today keep "12 / 30 XP", or show only the minutes pace and the weekly target that DA and TV define?
   *Recommendation:* one effort goal, in minutes. XP stays in the league card.
3. **Personal records: which survive?**
   *Recommendation:* only SPEC-BADGES §4's strip (longest streak, best week, fastest clean at ≥ 95 % of target, kit, game stage). Delete "best accuracy day", "fastest perfect lesson" and "longest run".
4. **Month in review: what does it celebrate?**
   *Recommendation:* levels moved up this month, minutes and days, and badges. No rating gains and no accuracy.
5. **The tempo index ("62 % of target").** Keep it as a chart?
   *Recommendation:* replace it with "exercises at target tempo" (a count that only rises), and keep the per-item ♩ trend on the item page. The current index drops each time an item closes.
6. **The projection ("about 3 months until every key is closed").** Keep it?
   *Recommendation:* keep it only on the technique key page as an estimate, and remove it from Progress. Forecasting completion of a catalogue invites the "full bar" reading that the progress model retires.
7. **The Path section bar ("64 % known").**
   *Recommendation:* replace it with "Level 3 · ≈ ABRSM 4 · 3 units left". No percentage.
8. **SessionEnd's big moment when there is no level-up.** Today it can be "Your fullest week: 214 min".
   *Recommendation:* the order is level-up, then an item closed or a key filled, then the weekly goal, then volume records (as a small chip, never big).
