# Review: SPEC-PROGRESS-MODEL v2, round 2

**Reviewer.** Independent. I read the spec cold, then checked it against the code on HEAD `91a44226` (branch `redesign-v2`). No `src/` or `supabase/` file has changed since the spec's `9285313b`. I also checked:
- the prototype;
- ANALYSIS-EAR-COURSE-OVERLAP (EO) and ANALYSIS-BADGES;
- SM v7, H2 v20, DA v6 and TV v7 (working tree);
- ANALYSIS-PATH-ROLE A+ and AUDIT-FRESH-ITEMS;
- the live DB, with read-only catalog and aggregate queries only.

**Spot-check.**
- Every `file:line` in the spec was resolved by script: 416 ranges, 211 of them in §8.
- The §8.6–§8.10 rows all match their symbol except four drifted or wrong cites (m1).
- I ran my own string-literal scan over `src/**` for level, grade, metal, Master, rank, band, Elo, pp–ff and "almost" words. I subtracted every line the spec (v2, plus the v1 tables it keeps) cites, and classified what was left by hand.

**Verdict: NOT CLEAN.** There are 11 blockers.
- **The model is sound.** The majority rule, `shownHW`, the R7 and R11 fixes, `AreaRec` and the payload sizes all check out.
- **The owner's top concern still fails.**
  - Content-position "level" text survives on progress screens and in about 90 lesson and UI strings.
  - The rewritten G7 and G3 cannot see these strings: lowercase English, Hebrew with a ב / ל / מ prefix, and "N of M levels".
- **Three new Ear rules are statistically or logically broken:** the round, grouping and the legacy levels.
- **The P14 step move points at the wrong courses.**
- **The phase order delivers Ear screens before Ear levels exist.**

---

## Blockers

### R1. Content "level" text and other retired words are still missed, and G7 / G3 cannot catch them

**On progress and practice screens (not in §6.17 or §8.7):**
- **SkillMap.tsx:83–93**, a progress screen in the render set: "no levels in this course yet", "levels closed", "`${begun} of ${total} levels in progress`", "`${total} levels · not started yet`". These are content positions; the he side already says שלבים.
- **Improvisation pages:**
  - ImprovLevelPage.tsx:57: "Improvise · level N" (file never cited);
  - ImprovStudio.tsx:59 "Improvisation levels", :477 "The level's page", :716 "The level's band".
- **Practice hubs and Highway:** PracticeKeys.tsx:433 "The level's page"; Highway.tsx:172 "Practice: the level opens on the whole song".
- **Vocal stages:** voiceCourseText.ts:10–11 ("{done} of {n} levels", "Runs & riffs: 8 levels"), :38, :41 "Level passed.", :42. These are vocal stages; D1 renames them.
- **Screen keys and the voice test:**
  - VoicingSprint.tsx:31 and WhichBrother.tsx:219 "they do not clear a level". Only BhInTime's he is listed.
  - VoiceLevelTest.tsx:26–27 ("its first level", `'level {n}'`; :27 was in round 1 R1 and dropped in v2).
- **Games:**
  - Rush.tsx:79 "Start at level" / "להתחיל ברמה" (in round 1 R1, dropped in v2);
  - GameBoard.tsx:25 "עוד אין ניקוד ברמה הזאת";
  - Games.tsx:48 "ברמה הזאת אין פדים".
- **Strings:**
  - strings.ts:395 / :1329 `tfHint` "Choose topics and a level";
  - strings.ts:611 en `placementLines` "let's go up a level" / "Skipping a level". Only the he side, :1545, is listed.
- **Other copy:**
  - repertoire.ts:454 'Technique level';
  - topicsWritten.ts:359 "Rhythm level R{r}" / "מקצבים ברמה R";
  - SettingsScreen.tsx:754 "Mixer: levels, EQ and effects";
  - Plans.tsx:18 "every topic and level";
  - path.ts:1124 "✓ from your level test" (a LEVEL_WORDS phrase, not moved);
  - badges.ts:860, :873, :934 ("Every bass level…", "pass k of its n levels").

**Lesson prose (content positions; §6.17 lists only about 15 sites).** About 65 more English strings and their he twins:
- **voiceCourse.ts:** 50, 77, 149, 174, 190, 219, 267;
- **drumsCore.ts:** 317, 319, 395, 423, 448;
- **cadenceCharts.ts:** 40, 44;
- **theoryEar.ts:** 485, 744, 1072;
- **theoryPlay.ts:** 262;
- **instrumentCore.ts:** 221, 289;
- **guitar.ts:** 27;
- **licks.ts:** 60;
- **familyKeysGuitar.ts:** 286;
- **familyBass.ts:** 43, 52, 74, 91, 157, 164, 205, 223, 289;
- **firstStepsMore.ts:** 169, 177, 284;
- **firstSteps.ts:** 82;
- **jazz.ts:** 649, 783, 831, 1298;
- **content/mini/path.ts:** 1178;
- **reharmColor.ts:** 96, 582;
- **bassNiche2.ts:** 75;
- **instrument.ts:** 738;
- **voice.ts:** 948. The TrueFalse difficulty "a level: easy, medium or hard" is a difficulty, not a skill level.

Skill-sense sites that must move to `LEVEL_WORDS` or the allow-list: firstStepsMore.ts:173, voice.ts:677 ("slightly below your level"), strings.ts:1325, :1707–1708.

**Other retired words still missed:**
- **A band word in copy:** `aidsHint`, strings.ts:425 "while a skill is below Solid" and :1359 'מתחת לרמת "יציבים"'. It names a retired band word and an Elo threshold.
- **Puzzle medals:** `puzzleGold` "Gold this week" / "זהב השבוע" (strings.ts:154, :1088), Stats.tsx:207 "זהב בחידה", and `gemsHint` "a gold puzzle" (:442, :1376). §8.8 renames only `puzzleSilver`, so silver becomes "Solved on the second try" while gold stays "Gold".
- **Master in badges:** badges.ts:333 SUB_HONOURS desc `Master "${s.en}": …` and badges.ts:583 "Diminished Mastery".
- **Grade:** stageC.ts:24 "Above grade 8: …". G2-c's `/\bGrades?\b/` is case-sensitive, so lowercase "grade" escapes. The same holds for socialRound.ts:165's en `grade ${g}`, which is listed but would not be caught if it regressed.

**Why the guards miss all of this.**
- **G7 English** is `/\bLevels?\b/` (case-sensitive) plus `levels? + (digit | { | of | up | deeper)`. "these levels", "each level", "the top level", "levels closed" and "levels in progress" all pass.
- **G7 Hebrew** `(^|[^א-ת])ה?רמ(ה|ות|ת|תכם)` needs a non-letter before the stem. Every prefixed form passes: ברמה, לרמה, מרמה, שברמה. My scan finds 40 such strings, 24 of them uncited. "ברמה שלכם" (`atYourLevel`) and "עליתם לרמה 3" (the moment's own title) are among them.
- **G3** only checks `/(Levels?|Stages?)\s*\d/` text, the word **before** the number. "3 of 12 levels in progress" passes.

**Fix.**
1. Add every site above to §8.7 / §8.10, with Stage, Round or LEVEL_WORDS targets. Rename `puzzleGold`, `aidsHint` and the badge descriptions.
2. G7:
   - English: `/\blevels?\b/i`, with the allow-list (wrist, elbow, head level, level-matched, mic level, "level" = loudness in sound.ts).
   - Hebrew: `/(?<![א-ת])[ובכלמש]?ה?רמ(ה|ות|ת|תכם|תך)(?![א-ת])/`, and the same prefix class on the שלב rule.
3. G3: add the "number + of / מתוך + number + levels / שלבים / רמות" pattern, and fail on any text node holding a level word outside `[data-level]` / `[data-stage]`.
4. G2-c: make it case-insensitive, with the `custom.ts:550` verb allowed.

### R2. The phase order ships Ear screens and Ear-dependent features before Ear levels exist

Ear levels, `EAR_TIER`, the round and the carry-over all land in phase E, after phases 2–6. But earlier phases already depend on them:
- **Phase 2** deletes the Ear Elo card, `Snapshot.level`, the Ear Index and the band words. It ships the "Areas card on every course, … Ear included" (§6.1) and "Levels over time … including Ear" (§6.3). Ear has no level source yet.
- **Phase 4** places path steps "by content tier: … `EAR_TIER` (Ear)" (§5), and the Ear seal needs "the promotion round". Neither exists before phase E.
- **Phase 6** (`course_levels.ear`, the daily-peers Ear filter, friends and teacher Ear chips) has nothing to send for Ear.

No interim Ear state is specified, so between phases 2 and E an Ear learner's progress screens, path sections and seal are undefined.

**Fix.** Choose one:
- move phase E (at least `EAR_TIER`, readiness and the round) before phase 2;
- or specify the interim: Ear path sections by the existing topic order; Ear areas show the §2.2 "no level" status lines; the Ear seal keeps today's checkpoint; `course_levels.ear` is omitted.

Then add a phase-2 test that the Ear course renders with no level source.

### R3. The 3-star cap leaves pathMastery's live machinery undefined, including the 12-key strengthen queue

§5.1 rewrites `masteryStars`, `stepLadder` and `levelStars`. v1 §8.1 says "delete" the fade decoration and "rewrite on the new seal" for `nearMastery` / `masteryLine`. Neither version defines what replaces the remaining `MASTER_STARS` readers:
- **The strengthen queue.**
  - `strengthenDrills` (pathMastery.ts:216–228) skips a technique step only when `mstars >= MASTER_STARS`, that is all keys at target (levelStars 5).
  - `strengthenStep` (:231–240) does the same for topic steps.
  - With `LEVEL_MAX_STARS = 3`, the workout's strengthen block would stop at three keys. That breaks the all-12-keys rule (memory: all-12-keys) and the DA strengthen segment.
- **Fade and state.** `decorateMastery` uses fade (the silver refresh, :79) and `state: 'mastered'` (:80). path.ts:1210 has `ms >= 5 ? 'mastered'`, which G1-g misses because the identifier is `ms`, not `/stars?/`.
- **Mastery counts.** `unitMastery`, `nearMastery`, `leadsTo` and `masteryLine` all count `mstars >= MASTER_STARS`.
- **The speed need.** `missingFor` still has the `need: 'speed'` branch "the same accuracy, a little faster" (:170). It contradicts §5.1 (no `fast` term, EI decision 1) and is not in the inventory.

**Fix.**
1. Define strengthen eligibility by item status: a technique step leaves the queue only when every key is closed (`keys12`); a topic step when `closed` (§5.1).
2. Either retire fade and refresh explicitly (and say what replaces the spaced refresh), or redefine it on `closed`.
3. Map `state: 'mastered'` to `closed` and delete the `speed` need.
4. Extend G1-g to any comparison with a literal 4 or 5 in path.ts and pathMastery.ts.
5. Bring the v1 pathMastery rows into the v2 document (see R11).

### R4. The 10-item promotion round cannot meet its own harness targets, and unlimited retries make the level a matter of persistence

§3.3 passes a 4-choice round at 8 / 10. The binomial pass rate for a learner of true guess-corrected q, with p(correct) = q·0.75 + 0.25, is:

| q | 0.50 | 0.55 | 0.60 | 0.65 | 0.70 | 0.75 |
|---|---|---|---|---|---|---|
| P(pass) | 0.21 | **0.29** | 0.38 | 0.49 | **0.60** | 0.72 |

So the §3.2 targets are infeasible: "≥ 70 % at q 0.70–0.75" gets 60 % at 0.70, and "≤ 15 % at q 0.55" gets 29 %. Two-choice items are worse, with 0.54 at q 0.70.

Worse, a fail "needs ≥ 1 later day and ≥ 10 more cold trials". It does not require readiness to hold again, and the level never falls. So a q = 0.5 learner passes within three rounds about 51 % of the time, and almost surely eventually. P11's check then promotes on attempts, not ability.

**Fix.**
- Lengthen or sequence the round: about 16–20 items, or an SPRT-style stop rule.
- After a fail, require §3.2 readiness to hold again.
- Make the harness targets cumulative: false promotion within 90 days at q 0.5 < 10 %, including retries.
- Recompute the 4-choice and 2-choice pass marks from the chosen length.

### R5. Ear grouping awards levels for repeated content, and contradicts "all items at t"

§3.4 grouping says that passing a group lo…hi gives **lo**, and the next round "starts at the tier above lo, with fresh items, until the group's top". The round "draws from the whole group", while §3.3 says "Items: 10, all at `t`".

So a group whose tiers share the same topics yields one level per passed round of the same material:
- Improvisation 1–4 has `call-response` 1–3 only: three topic levels for four tiers, so at least one tier has no item at all.
- Rhythm 5–7 has the same two topics.
- Sight-reading 4–5 has `sight` alone.
- Theory 0–2 and 6–7 also group.

That gives Level 4 in Ear Improvisation for four passes of call-and-response. It breaks P3 ("Levels 0–8 by content") and differs from H2 §1.7's grouping, which ranks the group's tier only with a pass at tier t itself and never steps through empty tiers.

**Fix.**
- A round at tier t draws only from topics placed at t (≥ 2 topics, or the grouped topics only when t itself has content).
- A tier with no content of its own is never awarded separately.
- A group's single round gives its highest content-bearing tier, then the area is `material-top` until new content is placed.
- Update Ear-MAP-2 and the §3.4 tables to match.

### R6. Legacy migration grants Ear levels with no round, and a failed confirmation cannot remove them

§10.1 step 3: "The highest ready tier per area becomes `basis: 'legacy'`, provisional; the next round confirms it."

This contradicts:
- §3.1 ("Level: the highest tier with a passed promotion round");
- P11 and EO §5 ("a level always needs a passed Ear promotion round");
- U14 and G8-g ("No Ear level exists before the round").

Readiness was tuned to allow up to 10 % false readiness at q 0.5 (§3.2), and legacy events have no channel, so the §3A novelty rules cannot be applied to them. The spec does not say what a failed confirmation does. Because levels never fall, an unconfirmed legacy level becomes permanent.

The calibration accounts (memory: calibration-accounts) are the users this hits.

**Fix.**
- Legacy readiness sets the area to "Level N ready · a short check is next" (§3.5), never a level.
- Drop `basis: 'legacy'` from the Ear level, §2.9's Ear provisional rule, and `AreaRec.v` for Ear.

### R7. P14's step move sends the 7 steps to the wrong courses; the code contradicts EO's description

topicsInstrument.ts shows the following:

| Steps | What the code shows | What §3A.5 says |
|---|---|---|
| `fret-chords` 6–7 | Bass lines ("Bass: root, fifth, octave", "Bass: arpeggio shapes", :376–377). The comment at :366–367 says these levels "sit on no path: the bass course has them as 'bass-shapes'", so no guitar chord diagrams reach the bass path | Move to **Guitar** |
| `fret-scales` 5 | "Bass: walking approach notes", "'bass-shapes' level 3 in the bass course" (:489) | Move to Guitar and Bass |
| `string-notes` 1–4 | **Bowed strings**: `BOWED = ['violin','viola','cello']`, `forPlays: ['strings']`, "first position" (:265–283) | Move to Guitar and Bass |

All three reach Ear only through a bug: `inCourse` (courses.ts:190–206) treats an empty `levelPlays` entry, or a `forPlays` value that `INSTR` does not map (`'strings'`), as "no instrument", so the step lands in Ear.

As written, §3A.5 and G8-d would:
- put bass lines on the guitar path;
- duplicate `bass-shapes` 1–3 in Bass;
- put violin and cello fingerboard questions on the guitar and bass paths.

P14 is an owner decision taken on EO's description ("guitar chord shapes 6–7, notes on the fingerboard"), so this needs an owner question.

**Recommended.**
- `fret-chords` 6–7 and `fret-scales` 5 leave Ear and sit on no path. Link them as `CONCEPTS` members of `bass-shapes` 1–3.
- `string-notes` 1–4 leave Ear. Either they sit on no path (there is no strings course), or Ear keeps them only for players with `plays: strings`. Owner to choose.
- Fix `inCourse` so an empty or unmapped `forPlays` is never Ear by accident.
- Rewrite G8-d to match.

### R8. The Ear-credit routing contradicts H2 §1.14 and the spec's own G8-h

**The conflict:**
- §3A.2 rows 3, 4 and 6 write Ear course skills from families that are **not** `*-ear`:
  - `k-read`, `g-reading`, `b-read`, `d-read` and `d-notation` write `rhythm-reading` / `notes` at 0.5;
  - the time families (`k-rhythm`, `b-time`, `d-time`, …) write `timing` at 0.5;
  - row 2 includes `*-phrase`, which is not an `*-ear` family.
- G8-a requires those writes.
- **G8-h** says: "A non-`*-ear` drill take changes no Ear course skill, no Ear Index and no Ear frontier (H2 §1.14)". That is H2 §1.14's guard verbatim (SPEC-HOLISTIC-2:497–499), and H2 also says "Other drill and lick events never write Ear course skills".

So G8-a and G8-h cannot both pass.

A-H2-4 claims the change "tightens §1.14's `*-ear` whitelist". It tightens the `*-ear` families (fresh and novel only) but **widens** the routes (rows 3, 4, 6, `*-phrase`).

**Fix.**
- Rewrite A-H2-4 to strike H2 §1.14's "never write" sentence and its first guard test, replacing them with the §3A.2 table.
- Rewrite G8-h as: "a take of a row-5 or row-7 family, or any `-known` / played take, changes no Ear course skill; a fresh, novel row-2, 3, 4 or 6 take changes only its row's skills at its weight".

### R9. The leak fix (phase E0) is not buildable as specified: novelty has no home and its prerequisite is unscheduled

**What the fix needs.** §3A.1 counts sub-evidence only when "`ch` is `ear-fresh` … **and** the take is novel (AUDIT-FRESH-ITEMS R1–R5)". `subEvidence` runs later, over stored events. Yet `RatingEvent` gains only `ch`.

**What the code has.**
- `drillEvents(drill, m, at, sessionId, index)` (events.ts:234) has no channel or novelty input.
- `Channel` (channel.ts:8) has no `'played'`.
- `defaultChannel` gives `ear-fresh` on the first take of an **item id** (channel.ts:24–33). A transposed repeat is a new item id, so it is `ear-fresh` today. That is exactly what AUDIT-FRESH-ITEMS rows A.1 and B.1 #10 flag.

**What is missing from the plan.** AUDIT-FRESH-ITEMS B.4 is not in any phase of this spec:
- the `played` channel;
- the shape-key `channelSeen` set;
- the seed high-water.

So G8-b ("a non-novel `ear-fresh` event builds no sub-evidence") and G8-c (`played`) are untestable, and the EO "never: repeats in a new key" rule is not enforced.

**Fix.**
1. Add AUDIT-FRESH-ITEMS B.4 to phase E0, or name it as a hard prerequisite with its own phase.
2. Define `ch` so that `ear-fresh` / `page-sight` are written **only** for novel takes (R3 a–d). Otherwise store `nv: 1` on the event.
3. Pass the channel into `drillEvents` from the three call sites (Drills.tsx:2261, :3359, :3424).

### R10. Guard false positives on legitimate text, beyond the round-1 fixtures

The brief asked specifically about these:
- **G2-e (דרגה) allow-list is incomplete.** These scale-degree strings are in its scope (strings.ts, badges.ts) but not on the list:
  - strings.ts:1093 `skillNames.degrees` "דרגות בסולם", :1108–1109 (skill hints), :1275 `previewText` "הוא דרגה חמש", :1451 `areaHints`, :1663 `barryLevelNames` "לפי דרגה", :1811 `topicNames` "דרגות ותווים", :1847 `midiHint`;
  - badges.ts:226 "דרגות בסולם", :255 "בלש הדרגות", :638.

  Fix: allow `דרג…` when the same string carries a digit, "בסולם", or sits under a `degrees` / `topicNames` / `skillNames` key. Forbid it only in progress-screen files and under rank keys.
- **G2-h ("Almost" / "כמעט") over every src string** hits about 147 prose strings, 90 of them Hebrew. "כמעט" is the everyday adverb ("almost always", "almost straight": drumsMore.ts:30, :35; harmony2.ts:317 …). Fix: scope G2-h to item-status contexts: `STATUS_WORD`, ladder rungs, chips in the render set.
- **G2-a (metals)** hits:
  - the puzzle medal (R1);
  - `frameNames.gold` "Gold" / "זהב" (strings.ts:656, :1590), a profile frame colour;
  - ProgPuzzle.tsx:22–23 "Gold: in the progression, another place", a Wordle-style colour;
  - "יהלומים", the gems currency (strings.ts:1370, :1376).

  Decide each one: rename, or allow-list with a reason.
- **G2-i (1) static, in render-set files.** "Checked by the attribute on the same JSX element" cannot apply to labels held in object literals. These would fail with no way to pass:
  - Drills.tsx:225 (hub `title: 'טכניקה'`), :991, :995, :997 (topic filter), :1393 (`GRADE_HE` measure names), :3428 ("קריאה מהדף", a channel);
  - PracticeDiary.tsx:44 (`tabs.time` "זמן", the minutes tab) and :87–94;
  - PracticeKeys.tsx:52 (`comping: 'ליווי'`);
  - Insights.tsx:44;
  - Stats.tsx:160 (award categories).

  Fix: classify through typed wrappers (`navLabel()`, `kindLabel()`, `topicLabel()`, `measureLabel()`) whose import the static rule recognises. Or keep G2-i to catalogues and rely on G6's render rule for screens. Also add PracticeDiary's tabs to §2.7.1.
- **G4 render.** drums.ts:951's Touch-family level title "Three dynamics on cue (p, mf, f)" renders in the Drills hub family card (render set) outside `[data-touch]`. Exempt Touch-family level titles, or put `data-touch` on them.
- **G1-f.** gameTiers.ts:31 exports its **own** `tierOfRating` (Elo → game tier). The internal game openings use it at :1159, :1312 and :1366, and §2.6 keeps those openings. G1-f's "no export or import of `tierOfRating`" would forbid it. Scope G1-f to drills/tiers.ts, or rename the game one (`eloToStage`).

### R11. The inventory the build relies on is not in the document

- §8.1–§8.5 say "v1's tables stand, with these corrections". But v1 is the same file, overwritten in `91a44226`. Those 135 rows (≈ 260 symbols) now exist only in git (`d60dafa0`).
- Appendix S's scans, raw hit lists and "initial allow-list" live in "the session scratchpad", which is not durable.
- §8.7 says "the full scan list is Appendix S.1, 218 literal hits", but those hits are not in the repo.

A builder in phase 5, or a guard author writing `tests/guards/allow.ts`, cannot see the inventory the spec says is authoritative.

**Fix.**
1. Re-inline the v1 §8.1–§8.5 tables with the v2 corrections applied.
2. Commit the scan script and its classified output, for example under `docs/research/progress-model-scan/`. Or make the phase-0 deliverable explicitly "the report-mode guard output, committed as the baseline list".

---

## Minor notes

**m1. Citation drift or errors.**

| Cited | Actual |
|---|---|
| generate.ts:6313 "רמת עוצמה אחת" | :6510 (en "One dynamic level" at :6509, also unlisted) |
| Drills.tsx:2567 "Find my level" | :2593 |
| path.ts:1121 "Level test" | Not there; path.ts:1124 "✓ from your level test" |
| ladder.ts:172 "Level tempo reached" | :185 |

Rush.tsx:79 and VoiceLevelTest.tsx:27, from round 1's R1, were dropped (R1 above).

**m2. §10.2 step 7, "the tournament list function".** No such function reads rating. The live readers of `rating` are `toneturn_daily_peers`, `toneturn_friends`, `toneturn_league`, `toneturn_my_classes`, `toneturn_report_rating` and `toneturn_room_state`. Name them and drop the phrase.

**m3. Size check.** The size limit is a table CHECK constraint, `toneturn_profiles_course_levels_shape` (`jsonb_typeof = 'object' AND pg_column_size <= 512`), not part of `toneturn_clean_course_levels`.
- Step 2 must `alter table … drop/add constraint`.
- The live cleaner also still lists `jazz` and `exam` and lacks `drums`; v2's list fixes that, so say so.
- Live census: 3 / 1 / 2 / 2 / 2 / 4 (profiles / with `course_levels` / with rating / league rows / `rank` rows / `level` rows), and 4 `level` rows non-integer. It matches §10.2.

**m4. Step 3's regex.** `course_levels::text ~ '"(pp|p|mp|mf|f|ff)"'` also matches the v2 `AreaRec` key `"p"`. Use a jsonb predicate (`exists (select 1 from jsonb_each(course_levels) e where jsonb_typeof(e.value) = 'string')`).

**m5. Step 5's daily-peers filter.**
- Tournament.tsx:55 derives the daily band from the **active course's** Elo (`socialInfo(…, activeCourse)`), so "the daily challenge is an Ear game" does not hold for the band.
- The live `toneturn_daily_peers` filters by rating only, not band.
- The simplest consistent peer key is the existing `band` column (same band, same day). Consider it instead of the Ear level ±1.

**m6. Seeded-round cap.** "The instrument's related area level + 1" (row 8, §3A.4, G8-g) needs a mapping table, and a rule for a related area with no level:

| Ear area | Related instrument area |
|---|---|
| Melody, Harmony, Rhythm (by ear) | `byear` |
| Sight-reading | `reading` |
| Rhythm (row 6) | `time` |
| Theory | `harmony` / `lines` |
| Voice row 3 | `pitch` / `reading` |

**m7. R11 residual.** Any area level-up, even an unrelated Level 0 rise, releases a computed level that rose only because N shrank. Evaluate the release at max(N at the last course level-up, N now), or require the new level to hold under both N values.

**m8. `stageAPointFrozen`.** Its storage key and multi-device merge (two devices crossing the epoch at different times) are unspecified. Also, §2.9's post-epoch provisional rule ("Stage B rank < `stageAPointFrozen`") should compare against the shown level at the epoch, since `shownHW` ≥ the frozen point.

**m9. `secured`.** It reuses path.ts:1957–1961, where `accurate = !ev || ev.n < 5 || ev.ewma >= 0.85`. With fewer than 5 events it is vacuously true, and it is not cold. §0.3's "accurate cold answers" overstates it. Either state the real rule or require n ≥ 5 cold.

**m10. The Ear grade hint before the reliability gate.** A-EI-3 hides the Ear grade hint until r ≥ 0.8. But §6.11's Ear moment line ("Covers the aural content of ABRSM 4") and the §6.6 path header ("Level 3 · ≈ ABRSM 4") show it. Say both drop the Ear hint until the gate passes.

**m11. Ear seal = promotion round (A+ §6.5).** An Ear unit can hold topics from several areas. Say which area's round(s) seal it, and whether a unit at a level the area already passed seals at once.

**m12. TV v7 (working tree).**
- It still keys `area[<course>:<section>]`, uses `axes.level` / `into` and `barHW[area:tier]`, cites "PM §10.2 step 4" (now step 3), and lists area units as "closed / almost" (TV:540). A-TV-1 should also carry the `almost` → `near` alias for the snapshot payload.
- TV's public-profile line (XP, streak) is not gated by `canSeeActivity`, but PM §4.4 says the teacher line is. One of the two must change.

**m13. A-DA.** `lag(a)` with null = −1 pulls unstarted, opens-later and gated areas to full lag (DA:144 used lag 0 for unmapped areas). Restrict it to the §2.3 counted set, and keep lag 0 until an area's first measured take.

**m14. ANALYSIS-BADGES conflicts to resolve in the badge spec (name them in §6.12):**
- its L family makes "an area's First steps" the "new skill" **moment**, but D5 says no moment at Level 0;
- "placed levels never award" these badges, while §2.8 says the "badge for every level passed through" is awarded on jumps;
- its games badges are "Stage 3 · 5 · 6", while §6.12 maps mf / f / ff to "Stage 4 / 5 / 6".

**m15. Components.** `LevelName` and `StageName` are used in §2.5 and G3 but are missing from §2.1's module list.

**m16. G7's Hebrew stage rule** flags game-step labels topicsProgGames.ts:211–214 ("שלב 1: צליל הבית" …) and stageC.ts:24 ("מעבר לשלב 8"). Allow-list them, or route them through `stageLabel`.

**m17. §3.4 duplicate ids.** `basics-samediff` sits in Melody L0 (`basics-*`) and L1, and `triads` 1 is split across Harmony L0 and L1. `EAR_TIER` is per topic level, so split the topic level or pick one tier.

**m18. Seeded copy.** "From your piano: …" needs per-source wording: "From your singing" for row 3, "From your guitar", and so on.

**m19. A course level-up to Level 0.** When an area's Level 0 rise lifts the course to Level 0, D5 gives that rise no moment, so the §2.8 "course line" has nothing to attach to. Say it is silent, or a SessionEnd line.

---

## Round 1 status

| Item | Status |
|---|---|
| R1 content "Level" | **Partly.** D1 / D2 and the §6.17 lists are right, but the coverage is incomplete and G7 / G3 have false negatives (R1) |
| R2 Elo displays | Fixed (sentinel G1-d; §8.8 complete for what I found) |
| R3 pp–ff | Fixed. G4 has one false positive (R10) |
| R4 grade / metal / Mastered | **Partly** (R1 "other retired words", R10) |
| R5 Hebrew area names | Model fixed. The G2-i static rule has a class of false positives (R10) |
| R6 stars / ladder | **Partly.** `stepLadder` is fixed; the pathMastery readers are not (R3) |
| R7 epoch level-ups | Fixed (m8) |
| R8 payloads | Fixed; TV still to amend (m12) |
| R9 server | Mostly fixed (m2–m5) |
| R10 guard accuracy | G1 fixed (except G1-f, R10); G2 / G7 have new false positives and negatives |
| R11 shrinking N | Fixed (m7) |
| M1 | Corrected; new drift (m1) |
| M2 | One threshold, but the round is infeasible (R4) |
| M3, M6–M8, M10–M14 | Fixed |
| M4 | The grouping rule is stated but flawed (R5) |
| M5 | Fixed, but conflicts with H2 §1.14 (R8) |
| M9 | Fixed (m19) |

**Checked and found sound:**
- the §2.3 rule and all five examples (computed by hand);
- `AreaRec` and its size (≈ 55–64 bytes per area);
- the axis-id regex against the SM v7 ids (all lowercase letters);
- `courseLevelOf` versus G1-b;
- the privacy row against stats.ts:881–885;
- `EAR_COURSE_SKILLS` = 21 against SM §2.6;
- the census;
- `stepLadder`, `masteryStars` and `levelStars` cites;
- the moment and D6 register.
