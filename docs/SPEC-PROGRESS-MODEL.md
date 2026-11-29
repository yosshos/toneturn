# Progress model: one skill scale, effort apart, the Path as a level ladder (v2, 2026-11-29)

**Status.** v2. It answers review round 1 (docs/REVIEW-PROGRESS-MODEL-round1.md: NOT CLEAN; 11 blockers R1–R11 and 14 minor notes). The changelog is §0.3. Spec only: no code was changed and nothing was committed.

**v2 also adds three things:**
- **The Ear-credit leaks** (docs/ANALYSIS-EAR-COURSE-OVERLAP.md, "EO", §1.3 and §5), now in §3A as bug fixes.
- **Model A for the Ear overlap**, approved by the owner on 2026-11-29 (EO §6, all four recommendations): §3A, with a course-change checklist.
- **The badge system stays** (owner): §6.12, with a placeholder for the coming ANALYSIS-BADGES.md.

**Verified against HEAD `9285313b`.**
- Since v1's `232b3270`, 23 `src` files changed (0.150.2 sync, scale switching, Encore). No line cited below sits in a changed hunk without being re-read.
- The round-1 M1 drift is corrected.
- Every `file:line` is given with its symbol.
- Inventory rows come from the scripted scans in Appendix S, re-run on this HEAD, not from reading by eye.

**Visual reference (owner-approved).** `docs/prototypes/progress-model.html` (untracked), 8 slides:

| Slide | Content |
|---|---|
| 1 | Board: three questions, one scale each |
| 2 | Progress, piano: the course-level hero, area rows, the Effort card |
| 3 | The Path as a level ladder with "Here:" markers |
| 4 | Skill map: Levels 0–8 as rings, rim = Level 8, dashed course ring |
| 5 | End of a take |
| 6 | The level-up moment |
| 7 | The same student as a friend or teacher sees them |
| 8 | Board: what leaves |

**Inputs.**
- SPEC-HOLISTIC-2 v20 (H2) §1.
- SPEC-SKILL-MAP v7 (SM).
- SPEC-DAILY-ALLOCATION v6 (DA).
- SPEC-TEACHER-VIEW v7 (TV).
- SPEC-EAR-INTELLIGENCE v2 (EI).
- docs/RESEARCH-TOP-TIERS.md v13 (RT).
- docs/ANALYSIS-PATH-ROLE.md, model A+.
- docs/ANALYSIS-EAR-COURSE-OVERLAP.md (EO), model A.
- docs/research/AUDIT-6-LEVELS-EAR-JAZZ-VOICE.md (A6).
- docs/AUDIT-FRESH-ITEMS.md R1–R5.
- The live-DB census in review round 1 §R9.

---

## 0. Decisions

### 0.1 Owner decisions (2026-11-29, binding)

| # | Decision | Where |
|---|---|---|
| P1 | **Skill has one scale: Level 0–8 per skill-map area.** Level 0 is "First steps" / "צעדים ראשונים"; then "Level 1–8" / "רמה 1–8". Each level carries a small grade hint per instrument (RT §1.2). There are no "Grade" / "כיתה" names. A level rises by the H8 rule and never falls. Current form appears only on detail views, small | §1, §2 |
| P2 | **Course level** = the highest level that a strict majority of the counted areas have reached. 7 of 8 at Level ≥ 2 gives Level 2; Level 3 needs 5 of 8 | §2.3 |
| P3 | **Ear has Levels 0–8** by content and a promotion round | §3 |
| P4 | **Elo is internal only**, never shown. The Ear pollution is fixed (`EAR_COURSE_SKILLS`) | §2.6, §3A |
| P5 | **Effort = XP, streak, league and Momentum.** League seeding no longer reads rating; Momentum "promotions" means level-ups; the XP "Level N" is retired, so "רמה" means skill only | §4 |
| P6 | **The Path is a level ladder:** sections are Levels 0–8, a "you are here" marker per area, ✓ = introduced, technique nodes show item status, stars 4–5 retired, the seal no longer needs 5★, model A+ | §5 |
| P7 | **Retired:** pp–ff as a level, the band words, Bronze–Diamond ranks and their +100 XP, "Your ear's degree", the XP Level N. Rank badges are replaced, **the badge system stays**. "almost" as an item status becomes "near" / "קרוב". pp–ff stays only in Touch drills | §7, §8 |
| P8 | **A level-up moment** in practice feedback | §6.11 |
| P9 | **SM D10 is binding on every screen**, with one `axisLabel()` | §2.7 |
| P10 | (2026-11-29) **Badges stay and will be enriched:** persistence, firsts such as hands together and contrary motion, tempo rises, new skills. A separate catalogue analysis is under way | §6.12 |
| P11 | (2026-11-29, EO §6, model A) **First Ear open:** "Level N ready" plus a check of about 2 minutes. Passing gives that level and every level below it. A level is never copied across courses | §3A.4 |
| P12 | Playing back by ear on an instrument counts as Ear evidence, **for fresh material only** | §3A.2 row 2 |
| P13 | Playing harmony from chord symbols counts toward **Theory**, not Ear Harmony | §3A.2 row 5 |
| P14 | Move the 7 geography steps (`fret-chords` 6–7, `fret-scales` 5, `string-notes` 1–4) to Guitar / Bass. `key-notes` 1–3 stays shared in Ear | §3A.5 |

### 0.2 Decisions this spec makes (UI and measurement; memory: ui-judgment)

| # | Decision | Why |
|---|---|---|
| D1 | **"Level" / "רמה" names only the skill level. A position in material is a "Stage" / "שלב":** drill-family levels ("Stage 3 of 12" / "שלב 3 מתוך 12"), vocal levels, game tiers ("Stage 1–6"), Encore challenge levels, the TrueFalse fact picker, teacher-assignable steps. Rounds inside one run of a game (Rush, Flight) are "Round N" / "סבב N" | R1: one word, one meaning. The he side already says "שלב" for these in PracticeKeys.tsx:406, VoiceLevelTest.tsx:44, PeakHunter.tsx:95 and TranscribeCoach.tsx:35 |
| D2 | **The "First steps" units and families are renamed "Getting started" / "יוצאים לדרך"** (e.g. "Getting started at the piano" / "יוצאים לדרך בפסנתר"). Their milestone word becomes "under way" / "בדרך" | R1 collision with Level 0 |
| D3 | Level 0 shows no grade hint. Bars are drawn at most 92 % wide below the top | v1, unchanged |
| D4 | **Award tiers and the monthly challenge tiers are shown as I · II · III · IV.** Badge titles carry no metal or "Master" word | R4 |
| D5 | **A Level 0 area level-up gives no moment and no XP:** one quiet line in SessionEnd only. Moments and +100 XP start at Level 1 | M9 |
| D6 | Hebrew copy is in the plural, as everywhere in the app: "עליתם לרמה 3" | M10 |

### 0.3 Changelog v1 → v2 (review round 1)

| Item | Fix | Where |
|---|---|---|
| R1 content "Level" labels | D1 and D2. §8.7 lists every site from the scripted scan (Appendix S.1): ~60 content-position labels → Stage; ~25 skill-level copies → `LEVEL_WORDS`; ~20 other meanings (volume, privacy, loudness, quality, strictness) → their own words; "First steps" unit names → Getting started. G7 is a new AST guard over every string literal. The G3 render rule now covers any "Level / רמה + number" text | §0.2, §8.7, §9.7 |
| R2 Elo displays | §8.8 adds `Snapshot.level` and the "Level, by area" card, PracticeDiary `ratingLine`, the Encore `DiffBadge`, the Tools hints, the strings, the lesson copy and Recap's `RatingCard`. G1-d is now **sentinel-based**: render with unique sentinel Elo values and fail if any appears. A-TV-1 records that TV already drops `profile.level` | §8.8, §9.1, §13 |
| R3 pp–ff leftovers | Daily bands → "Stages 1–2 · 3–4 · 5–6"; game badges `tier-mf/f/ff`; `TIER_TONE` (badges.ts:1087); gameBadges.ts:74, :110; socialRound.ts:92, :104–110 `LEVEL_ORDER`; the old `level` feed rows (cleanup in §10.2 step 6). G4 is rewritten: tiers.css is games CSS, so **no `.dyn` selector survives**; `data-touch` and `data-notation` are added in phase 5 | §8.9, §9.4 |
| R4 grade, metal, Mastered | All the cited titles, with renames. G2-b is scoped by AST to the retired maps, so "Start" ("מתחילים"), "Advanced" as a title and "steady" ("יציב") no longer trip it | §8.10, §9.2 |
| R5 Hebrew / old area names | Every progress-screen site is converted. Navigation, practice-kind, channel and measure labels are classified as **not area names** (§2.7.1). G6 checks ternaries and he render text; ProgressOverTime, PracticeDiary and Insights join the render set | §2.7.1, §8.6, §9.6 |
| R6 stars and the status ladder | `stepLadder` becomes evidence-based: closed = 3★ **and** secured (spaced, accurate cold answers, no speed) or the area level ≥ the step's tier. Literal returns of 4 / 5 are removed. A-EI-2 strikes EI's 5-star scale; P6 supersedes it and keeps its "no speed" substance, so no new owner OK is needed | §5.1, §13 |
| R7 level-ups across the epoch | A per-axis `shownHW`; a level-up = `shownHW` rising; `stageAPoint` frozen at the epoch; A-SM-7 aligns the Stage A provisional mark; a new test | §2.2, §2.8, §10.1 |
| R8 payloads | One `AreaRec` for `course_levels.a` and TV `axes`: `{l, i, p?, v?, u?}`. The size check is recomputed; the privacy row is corrected; the friend card's effort line follows `canSeeActivity`; A-TV-1 re-keys TV `area[]` by axis | §2.10, §6.13, §10.2–10.3 |
| R9 server | `toneturn_report_rating`, `rating_at`, `toneturn_daily_peers` (filtered by the Ear course level), `toneturn_room_state`; the census baseline | §10.2 |
| R10 guard accuracy | Every G1 rule is import- or declaration-scoped through the oxc AST (`rolldown/parseAst`, as scripts/i18n-extract.mjs does). The listed false positives and negatives become fixture cases. A T-number render rule is added. Phase 5 is sized (`DynName` in 95 files) and has round-trip tests | §9, §11 |
| R11 shrinking N | `courseHW` rises only in an update where some area's `shownHW` rose | §2.3 |
| M1 citation drift | Corrected | throughout |
| M2 thresholds | Readiness and the round both use q ≥ 0.65. Harness targets include the round pass rate at q 0.6–0.75 | §3.2, §3.3 |
| M3 H2 test variant | Named an Ear variant, with amendment A-H2-7 | §3.2, §13 |
| M4 Ear breadth | Single-topic tiers are grouped, or listed as content gaps. Improvisation starts at Level 1. The Sight-reading rows no longer duplicate an id. The grouping rule is stated | §3.4 |
| M5 Ear evidence sources | The `*-ear` families reach readiness through §3A row 2. Lessons and workout blocks count; games and the level test do not | §3.2 |
| M6 EI rules | Reliability gate and wide-range rounds, in A-EI-3 | §3.3, §13 |
| M7 round details | The highest ready tier is offered; the round id is defined; `ready` is derived, not a high-water | §3.3 |
| M8 First steps fallback | Display only: writes no `courseHW` and fires no moment | §2.3 |
| M9 Level 0 and double counts | D5. One level-up counts once in Momentum. Badges for skipped levels are awarded | §2.8, §4.3 |
| M10 register | D6 | §6.11 |
| M11 prototype gaps | Past sections and "7 of 8 areas" are defined | §5, §6.13 |
| M12 translation | Phase 0 adds an extract-and-translate step | §11 |
| M13 Stage A detail | The expanded row shows facts, with no current-form line, until Stage B (except Time and Improvisation) | §6.2 |
| M14 header | Updated | header |

---

## 1. Definitions

| Concept | Question it answers | Scale | Source | Where it shows | Never means |
|---|---|---|---|---|---|
| **Area level** | How good am I at this area? | First steps, Level 1–8 (voice to 7). It never falls | Instruments: `shownHW` over `axisRanks()` (SM §4.4; Stage A warm, Stage B H8 cold + guard). Ear: passed promotion rounds (§3) | Progress, SkillMap, Path markers, Today, the level-up moment, Friends, teacher, the level test ("Placed") | Effort, Elo, a catalogue percentage, current form |
| **Course level** | Where does the course stand? | the same, with a course high-water | The area levels by the majority rule (§2.3) | Progress hero, Profile, Friends, teacher, the feed | A separate rating; the best area; an average |
| **Placed** | Where do I start? | "Placed: Level N" | `placedTier` (H2 §1.3) | A hollow marker; level-test results | A level reached |
| **Current form** | How am I playing lately? | "Current form: Level N", with a range | H2 §1.7 posterior (Stage B); Time and Improvisation forms (SM §4.6, §5.1); Ear: EI §4.4 range | Detail views only | The level |
| **Grade hint** | What is that in exam terms? | "≈ ABRSM 5", "≈ RSL 4" | §2.4 | Small, beside a level | A grade or exam result |
| **Stage** | Where am I in this material? | "Stage 3 of 12"; games "Stage 1–6"; Encore phrase stages | Catalogue order; game tiers; Encore | Practice hubs, games, Encore, assignments | A skill level |
| **Item status** | Where is this exercise? | new · learning · **near** · closed (+ 12 keys · in my language · in the fingers) | `itemStatus` (itemStatus.ts:16), `statusLadder.ts`; non-technique steps §5.1 | Path nodes, matrix, item page | A level; a take verdict |
| **Take verdict** | How did this take go? | clean · almost · not yet | the analysers (e.g. diagnose/gate.ts:42) | End of a take (slide 5) | An item status |
| **Path ✓** | Was this concept introduced? | ✓ | A lesson result, ✓ by evidence, test-out, the §3A carry-over | Path concept nodes | Mastery |
| **XP / streak / league / Momentum** | Am I putting in the work? | points, days, league chord tones with your place, the weekly ring | §4 | The Effort card and line | Skill |
| **Repertoire** | What do I know and keep up? | "6 tunes · hardest ≈ ABRSM 4" | SM §7 (the card's hint only) | Progress, Profile | A level |
| **Touch dynamics** | How loud is this note? | pp…ff | drills/touch.ts | Touch drills only | Skill |
| **Elo** (internal) | How hard should the next item be? | ≈ 600–1600 | rating.ts | **Nowhere** | Anything on a screen |

### 1.1 One word, one meaning

| Word | en / he | Only meaning | Retired meanings (now other words) |
|---|---|---|---|
| Level | Level / רמה | the skill level | content positions → Stage / שלב; the XP level; "Overall level" (Elo); game tiers; the drum level; "Privacy level" → Privacy / פרטיות; loudness → Loudness / עוצמה; the mixer level → Volume / עוצמה; the quality tier → Quality setting / הגדרת איכות; "רמת דרישה" → קפדנות |
| Stage | Stage / שלב | a position in material | — |
| Round | Round / סבב | progress inside one game run | Rush / Flight "Level up!" |
| Place | Place / מקום | a position in a league or board | "Rank", "Rank {n}" |
| Degree | degree / דרגה | the scale degree only | ranks; "הדרגה ב<course>"; the Encore "Grade" / "דרגה"; the setlist tiers → set / סט |
| near | near / קרוב | the item status | — |
| almost | Almost / כמעט | the take verdict | the item status |
| Master, Mastered | — | not used | ranks, badge titles, path "Mastered" → sealed / closed |
| Grade, metal names | only a board name inside a hint | — | T_TIER_NAME, riff and study titles, Encore, Pieces, award and challenge tiers |

---

## 2. Data model and algorithms

### 2.1 Modules

| Module | New / changed | Holds |
|---|---|---|
| `src/engine/axes.ts` | new (SM phase 1) | the v7 axes, `AXIS_ALIAS`, `LEVEL_HOME`, **`axisLabel()`** |
| `src/engine/axisRank.ts` | new (SM 2b) | `axisRanks()` |
| `src/engine/progressModel.ts` | new | `areaLevels()`, `courseLevelOf()`, `levelUps()`, `AreaRec` (§2.10), the hint tables, `courseTop()` |
| `src/engine/levelLabel.ts` | new | `levelLabel()`, `levelHint()`, `placedLabel()`, `formLabel()`, `stageLabel()`, **`LEVEL_WORDS`**: the only copies of every Level / רמה and Stage / שלב text |
| `src/engine/earLevel.ts` | new | `EAR_TIER`, `earReadiness()`, `promotionRound()`, `earAreaLevels()` |
| `src/engine/earCredit.ts` | new | the §3A carry-over table, `earTagsOf(drill, channel, novel)`, the `knows` records |
| `src/engine/concepts.ts` | new | `CONCEPTS`: one concept id per shared concept (§3A.6) |
| `src/ui/LevelMark.tsx`, `src/ui/LevelUp.tsx`, `src/ui/AxisName.tsx` | new | the numeral disc, the moment, the area-name renderer |

The new function is `courseLevelOf()`. The old name `courseLevel` is retired, so G1 can forbid it without hitting the new symbol (R10).

### 2.2 Area level

```ts
export interface AreaLevel {
  course: CourseId; area: string;   // v7 axis id
  level: number | null;             // the shown level = shownHW; null = none yet
  top: number;                      // courseTop(): 8, voice 7
  status: AxisStatus | 'ear-ready' | 'ear-round';
  placed: number | null;
  provisional: boolean;             // §2.9
  bar: { next: number; have: number; need: number; into: number; missing: string[] } | null;
  counted: boolean;                 // §2.3
  basis: 'warm' | 'cold' | 'ear-round' | 'legacy';
  lastUp: string | null;            // the local day of the last level-up (AreaRec.u)
}
```

**Instrument areas.**
- **Stage A (before the SM Stage B epoch):** `shown = max(shownHW, axisRanks().rank)`.
- **Stage B:** `shown = max(shownHW, stageAPointFrozen, axisRanks().rank)`.
- `shownHW` is stored per axis in `ax:<course>:store` (merge: max) and never falls (P1).
- `stageAPointFrozen` is the Stage A rank **frozen at the epoch** (R7). After the epoch, warm passes no longer move the display.
- **Technique** = the 2nd-best sub-area (SM §4.3).
- **The bar** is SM §4.5's: `into` ≤ 0.95, drawn ≤ 92 %, never backward (`barHW`). It may be full only at `top`.

**Ear areas:** §3.

**No level:** the status lines of SM §8.3 ("Not started yet · plays in: …"). An area without a level never shows "0" or "Level 0".

### 2.3 Course level (the majority rule)

**Counted areas.** The v7 axes, minus:
- Repertoire;
- `not-measured` areas (Touch over the mic; voice without a mic);
- `opens-later` (Chord-melody);
- a gated Improvisation.

`N` = the count, and `lv(a)` = the shown level, or −1 when there is none.

**Rule.** The computed level is the largest `L` in 0…top with `#{a : lv(a) ≥ L} > N / 2`:
- 8 → 5, 6 → 4, 4 → 3, 2 → 2;
- 9 → 5, 7 → 4, 5 → 3.

**The high-water (R11).** `courseHW` is stored in `ax:<course>:store` (merge: max). It rises to the computed level **only in an update in which some area's `shownHW` rose**.
- The shown course level is `courseHW`.
- If `N` shrinks without new evidence (a style toggle hides Improvisation, a mic device makes Touch `not-measured`), a higher computed value waits. It is applied at the next area level-up, if it still holds then.
- If `N` grows, `courseHW` keeps the course level from falling.

**Fallback (M8).** Some practice in the course but no majority at L ≥ 0 shows **"First steps"** as display only. It writes no `courseHW` and fires no moment. With no practice: "Your course level appears after your first exercises" / "רמת הקורס תופיע אחרי התרגילים הראשונים".

**Bar to the next course level.** `need = ⌊N/2⌋ + 1` and `have = #{lv ≥ L + 1}`. Copy: "To Level 3: 3 of the 5 areas needed are there" / "לרמה 3: ‏3 מתוך 5 התחומים הדרושים כבר שם". Drawn ≤ 92 %.

**"N of M areas" (slide 7, M11):** the number of counted areas at or above the course level, out of `N` ("7 of 8 areas" / "‏7 מתוך 8 תחומים").

**Examples:**

| Area levels | N | Need | Course |
|---|---|---|---|
| 3 3 3 2 2 2 2 1 | 8 | 5 | 2 |
| 3 3 3 3 3 2 2 1 | 8 | 5 | 3 |
| 4 4 0 0 – – | 6 | 4 | 0 |
| 5 5 5 4 4 3 3 3 2 | 9 | 5 | 4 |
| Guitar with improv gated: 3 3 3 3 2 2 2 (N 8 → 7, no new evidence) | 7 | 4 | stays 2; becomes 3 at the next area level-up |

**Voice** is capped at Level 7 (`courseTopTier`, tiers.ts:33).

### 2.4 The grade hint

RT §1.2 step 2 maps the tiers to grades: L1 ≈ 1, L2 ≈ 2–3, L3 ≈ 4, L4 ≈ 5, L5 ≈ 6, L6 ≈ 7, L7 ≈ 8, L8 = diploma or beyond. Level 0 shows no hint (D3).

| Course | Board | L1 … L7 | L8 |
|---|---|---|---|
| Piano, guitar | ABRSM (Guitar 2019 for guitar) | ≈ ABRSM 1, 2–3, 4, 5, 6, 7, 8 | ≈ ABRSM Diploma |
| Bass | RSL Bass 2018 | ≈ RSL 1 … 8 | ≈ RSL 8+ |
| Drums | RSL | ≈ RSL 1 … 8 | ≈ RSL 8+ |
| Voice | RSL Vocals | ≈ RSL 1 … 8 (L7 is the top) | — |
| Ear | ABRSM aural tests | ≈ ABRSM 1 … 8 aural | ≈ ABRSM 8+ aural |

- **Ear** (EI owner decision 2): the hint claims content only. "Covers the aural content of ABRSM 5; not an exam result" / "מכסה את תוכן השמיעה של ABRSM 5; לא תוצאת מבחן".
- **Every hint** carries the tooltip "A rough guide, not a grade or exam result" / "הערכה גסה, לא ציון ולא תוצאת מבחן".
- **Reused elsewhere** (§8.10): the same `levelHint` text replaces the grade words in content.
  - Encore difficulty: `gradeOf` (encore/difficulty.ts:478) → T by RT §1.2 → the hint.
  - Pieces: "by grade" (Pieces.tsx:58) → the hint.
  - Bass and upright studies: "(≈ RSL 1–3)".

### 2.5 `levelLabel()` and `LEVEL_WORDS`

```ts
// src/engine/levelLabel.ts — the ONLY file holding the words Level / רמה / Stage / שלב (G7, §9.7)
export const LEVEL_WORDS = {
  level: { en: 'Level {n}', he: 'רמה {n}' }, first: { en: 'First steps', he: 'צעדים ראשונים' },
  placed: { en: 'Placed: Level {n}', he: 'שיבוץ: רמה {n}' }, form: { en: 'Current form: Level {n}', he: 'הכושר הנוכחי: רמה {n}' },
  courseLevel: { en: 'course level', he: 'רמת הקורס' }, yourLevel: { en: 'your level', he: 'הרמה שלכם' },
  atYourLevel: { en: 'at your level', he: 'ברמה שלכם' }, findLevel: { en: 'Find my level', he: 'בדיקת רמה' },
  levelTest: { en: 'Level test', he: 'מבחן רמה' }, levelsOnly: { en: 'Levels only', he: 'רמות בלבד' },
  levelsActivity: { en: 'Levels and activity', he: 'רמות ופעילות' },
  stage: { en: 'Stage {n}', he: 'שלב {n}' }, stageOf: { en: 'Stage {n} of {m}', he: 'שלב {n} מתוך {m}' },
  stages: { en: 'Stages {a}–{b}', he: 'שלבים {a}–{b}' }, round: { en: 'Round {n}', he: 'סבב {n}' },
  stageUp: { en: 'Stage up!', he: 'עליתם שלב!' }, nextStage: { en: 'one stage up — rated', he: 'שלב אחד מעל — נמדד' },
  /* … every other Level / Stage phrase of §6 and §8.7, each once */
} as const;
export function levelLabel(level: number, lang: UiLocale, o?: { course?: CourseId; hint?: boolean }): { name: string; short: string; hint?: string; aria: string };
export function stageLabel(n: number, lang: UiLocale, of?: number): string;
export function levelHint(course: CourseId, level: number): string | null;
```

- Rendered level text sits in an element with `data-level` (a skill level) or `data-stage` (a stage) produced by `LevelMark` or `LevelName`. G3 checks this (§9.3).
- **Translation (M12):** phase 0 runs `node scripts/i18n-extract.mjs` and fills the 8 catalogues for every new text. "Level {0}" keeps its existing entries ("Stufe {0}"…), now with the skill meaning; "Stage {0}" is new.

### 2.6 Elo stays internal

- `courseRating` (courseSocial.ts:124) → **`courseElo`** (rating.ts). It is used for the game openings (gameTiers.ts:1151, :1365) and Ear adaptivity. It is never imported in `src/ui/`.
- `courseElo('ear')` reads only `EAR_COURSE_SKILLS` (21 skills; H2 §1.14 + sight, expression, improv; amendment A-H2-4).
- **§3A removes the other pollution path** (drill `secondTag` shares).
- **Leave the UI:** `overallRating`, `overallHistory`, `earIndex`, `earIndexHistory`, `peakOf`, `ratingChange`, `bandsReached`, `peaks.overall`, `Snapshot.level` (§8.8).
- `band()` → `eloBand()`, used internally (adaptive.ts:315, recommend.ts:28).
- **Internal Elo readers that stay** (no display): `runLevelFor`, `modesLevelFor`, `recommendFor`, `puzzleBand`, `weakestSkill`, `recalibration`, `tierInfo` / `socialInfo`. **Their UI copy shows no Elo and no "Level":** Tools.tsx:95 shows "Starts at Stage {n}" (`stageLabel`); Tools.tsx:111 shows a "Suggested" chip.
- `reportRating` stops (App.tsx:539, cloud/social.ts:182). The server returns null for rating (§10.2).

### 2.7 Area names: `axisLabel()` (SM D10, binding)

- `axisLabel(course, axis, loc)` (axes.ts) is the one source. `<AxisName>` is the one renderer: `<bdi dir="ltr" lang="en" translate="no" data-axis="<course>:<axis>">`.
- ja / ko / zh show a local first line with the English second line (SM §1).
- `translate="no"` is required: the catalogue keys "Time", "Technique" and others are shared with other texts (de.json "Time" → "Zeit").
- **The axis table has no Hebrew name field.**
- **Names:** the v7 names (SM §2). Old names leave (§8.6).

#### 2.7.1 What is an area name (R5)

An **area name** is a label that names a v7 axis as an area of skill progress. That covers:
- a progress row, chip, radar axis, chart series or filter on a progress screen;
- a Path marker, a level-up kicker, a feed line;
- a teacher column, a level-test header;
- the workout focus chip;
- a Practice-hub group that is defined by the axis map.

These are **not area names**. They stay translated, but must not use a Hebrew v7 name as their exact text on a progress screen (G6 checks the marker):

| Kind | Examples | Rule |
|---|---|---|
| Navigation | the "Technique" hub (Sidebar.tsx:37, CommandPalette.tsx:22, Arcade.tsx:631–843 tiles), "Repertoire" screen title (Repertoire.tsx:208), continuePlace.ts:42–45 | translated; carries `data-nav` |
| Practice kind (minutes by activity) | PracticeDiary.tsx:87–94, practiceLog.ts:12–14, Workout.tsx:146 block kinds | translated; carries `data-kind` |
| Channel (how a take was played) | "By ear / From the page / From memory" (ProgressOverTime.tsx:327, assignChannel.ts:45, channelPlan.ts:179) | translated, but the en text becomes "Heard fresh" / "Read fresh" / "From memory" ("שמיעה חדשה" / "קריאה חדשה" / "מהזיכרון"), so a channel never reads like the By ear / Sight-reading axes; carries `data-channel` |
| Take measure | "Time", "Pitch", "Rhythm" as score parts (KitRead.tsx:27, VoicingSprint.tsx:35, SingInterval.tsx:29, TranscribeCoach.tsx:36) | translated; carries `data-measure` |
| Topic filter / lesson group | Drills.tsx:986–998 `TOPIC_NAME`, Learned.tsx `areaNames` (strings.ts:651, :1585) | translated; carries `data-topic` |
| Course name, glossary, skill names | courses.ts, glossary.ts, `skillNames` | unchanged |

**Area-name sites that convert to `AxisName`** (§8.6):
- ProgressOverTime.tsx:331–332, :432–440, :508;
- Stats.tsx:283–292 (the area kinds of `KIND_NAME`), :446–466, :479–488;
- levelTest.ts:33–34 (strand headers, SM §8.4);
- Workout.tsx:180 `focusName` (DA segments);
- Drills.tsx's Practice-hub group header when it groups by axis.

### 2.8 Level-ups

```ts
export interface LevelUp { id: string; course: CourseId; area: string | '*course'; from: number | null; to: number; at: string; basis: AreaLevel['basis']; rests: { exerciseId: string; key?: number; bpm?: number; keys?: number }[] }
```

- **A level-up is a rise of an area's `shownHW`** (or a passed Ear round, which raises it), or a rise of `courseHW`.
  - After the epoch, a Stage B rank rising **below** the shown level is not a level-up (R7).
- **Not level-ups:** a change of `placedTier`; a Stage B confirmation of a provisional level; the silent first derivation (§10.1).
- `id` = `<course>:<area>:<to>`, stored in `ax:<course>:log:level` (union by id).
- **Rewards (§4.3, D5):**
  - Moment and +100 XP for an area level-up to Level ≥ 1 only.
  - Level 0 is a SessionEnd line only.
  - A course level-up adds a line to the area's moment. It earns no XP and counts **zero** in Momentum (only area level-ups count, M9).
- **Jumps** (e.g. a placed learner passing at Level 3 straight away): one moment for the top level reached. The badge for every level passed through is awarded (M9).

### 2.9 Provisional

- `provisional` is true while `basis` is `warm` (Stage A), shown only as a small "provisional" / "זמני" in the expanded row (SM §4.7; A-SM-7 aligns §10.1).
- After the epoch it is true while the Stage B rank < `stageAPointFrozen`.
- For Ear it is true while `basis` is `legacy` (§10.1).
- Chips and the hero never show the mark.

### 2.10 `AreaRec`: one record for friends and teachers (R8)

```ts
// Shared by course_levels.a (friends) and TV axes (teachers).
export interface AreaRec { l?: number; i?: number; p?: number; v?: 1; u?: string }
//  l: shown level 0..8 (absent = none)    i: bar into, 2 dp, 0..0.95 (absent when no bar)
//  p: placedTier while above l            v: 1 = provisional           u: last level-up local day 'YYYY-MM-DD'
// course_levels v2: { [course]: { l?: number, u?: string, a: { [axis]: AreaRec } } }
```

- **Keys:** v7 axis ids. TV keys `axes` by `<course>:<axis>` (A-TV-1).
- **Size:** a full record such as `"comping":{"l":8,"i":0.95,"p":8,"v":1,"u":"2026-11-29"}` is about 64 bytes.
  - 9 piano areas plus the course fields are about 620 bytes.
  - All 6 courses are at most about 3.4 KB of text.
  - The check becomes `pg_column_size(course_levels) <= 4096` (jsonb usually stores less).

---

## 3. Ear levels

### 3.1 Model

- **Content tier per Ear topic level:** the audited `EAR_TIER` table (SM §4.1 `TierEntry`).
  - Its basis is `syllabus:`, `anchor:` or `owner:`.
  - A catalogue-rating value may only be a `proposal`.
  - The referential CI gate is Ear-MAP-1.
- **Area:** the topic's skill → its SM §2.6 axis.
- **Level:** the highest tier with a passed promotion round. It never falls.
- **Placement:** the Ear level test sets `placedTier`, seeded by §3A.4.

### 3.2 Readiness (accumulated data; EI owner decision 4)

**Trials that count:**
- the cold first 5 trials of a skill / contrast after ≥ 8 h (H2 §1.4) from Ear lessons, path topic steps and the workout's Ear blocks;
- shared concept steps (§3A row 1);
- fresh instrument and voice evidence through §3A rows 2–4 and 6, at the weights given there.

The `*-ear` families (`k-ear`, `g-ear`, `b-ear`, `d-ear`, `*-phrase`) count through row 2 (M5).

**Trials that do not count:** games (H2 §1.2, EI §6: fluency only), the level test (placement only), `-known` or played takes, and takes after a demo.

**Area `a` is ready at tier `t` when:**
1. **Breadth:** trials on ≥ min(3, available) topics at `t`, and ≥ 2 always. Grouping as in §3.4.
2. **Guess floor:** q = (s − 1/k)/(1 − 1/k), floored at 0. Two-choice contrasts count at weight 0.25; aided trials at 0.5.
3. **The Ear variant of H2 §1.6's test** (A-H2-7). A recency-discounted posterior (half-life 10, the day-clustering design effect) with **P(q ≥ 0.65) ≥ 0.9**, over **≥ 20 trials on ≥ 3 days** (M2, M3).

**Harness targets (phase E, EI E3).** Ship only if all hold:
- false readiness < 10 % at a true q of 0.5;
- median time to readiness ≤ 21 days at 3 days a week for q 0.75;
- **round pass rate ≥ 70 % for learners at a true q of 0.70–0.75, and ≤ 15 % at q 0.55.**

### 3.3 The promotion round (EI §4.5; the Ear checkpoint, A+ §6.5)

| Part | Rule |
|---|---|
| Offered | At the next Ear session after an area becomes ready, never mid-block. **The highest ready tier is offered** (M7) |
| Items | 10, all at `t`, from ≥ 3 topics (or all there are), interleaved, ≥ 2 answer modes where available. Fresh generated items only (AUDIT-FRESH-ITEMS R3). One hearing plus one replay, no hints |
| Pass | Mean guess-corrected q ≥ **0.65** (4-choice: raw ≥ 7.4, so 8 / 10). Gives level `t` and every level below it |
| Fail | No change, never "failed". The row reads "Level 3 ready · a short check is next" until a new round. That needs ≥ 1 later day and ≥ 10 more cold trials at `t` |
| Skip | Offered again at the next Ear session; never a miss |
| Ids | `ear:<area>:<t>:<localDay>`, at most one per area, tier and day; stored in `ax:ear:log:round` (union) |
| `ready` | **Derived** each session from the trial log. It is not stored as a high-water; a display cache keeps the latest value (merge by timestamp) |
| Wide range (A-EI-3) | After a break of ≥ 60 days, or when the EI §4.4 range spans more than one level, a refresh round at the current level is offered. Passing confirms; failing never lowers the level |
| Reliability (A-EI-3) | EI §4.6's reliability study runs in phase E. Until a test-retest r ≥ 0.8 is measured, **the Ear grade hint is hidden**. The level itself shows, because it rests on passed rounds, not on an estimate |
| Copy | "A short check: 10 questions, about 2 minutes, no hints." / "בדיקה קצרה: 10 שאלות, בערך 2 דקות, בלי רמזים." · fail: "Not this time. Keep practising and the check comes back." / "לא הפעם. ממשיכים לתרגל, והבדיקה תחזור." |

### 3.4 Ear content per tier

- **[S]** marks syllabus rows from A6 §1.2 (ABRSM aural 2024, RCM 2024, ABRSM Jazz). **[A]** marks app anchors, entered in `EAR_TIER` with `anchor:` / `owner:` basis.
- Mapping: G1 → T1, G2–3 → T2, G4 → T3, G5 → T4, G6 → T5, G7 → T6, G8 → T7, beyond → T8.

**Grouping (M4).** A tier with fewer than 2 available topics is grouped with the next non-empty tier above it (H2 §1.7 step 2). A round over a group lo…hi draws from the whole group. Passing it gives **level lo**. The next round starts at the tier above lo, with fresh items, until the group's top is reached. A group that has no tier above it is `material-top` and listed as a content gap.

**Melody** (degrees, intervals, pitch, dictation, sequences, transpose, expression)

| L | Content | Topics | Basis |
|---|---|---|---|
| 0 | High and low; same or different; the home note | `basics-*`, `key-notes`, `octave` | [A] |
| 1 | Spot a change in a short phrase and say where | `basics-samediff`, `sight-read` 2 (re-placed at the audit) | [S] ABRSM G1 C |
| 2 | Recall a short phrase; 3rds, 4th, 5th, octave, up **and down** | `intervals-all` 1 (+ descending items, a content fix), `staff-dictation` 1 | [S] G2–3 B, RCM L1–3 |
| 3 | A melody from memory, 4–5 notes; all 12 ascending | `staff-dictation` 2, `figure-out` 1–2, `intervals-all` 2 | [S] G4 A |
| 4 | Longer recall; harmonic intervals | `staff-dictation` 3–4, `intervals-all` 3 | [S] G5 A |
| 5 | The upper part of a two-part phrase | `two-part` 1–2, `two-voice` 1 | [S] G6 A |
| 6 | The lower part; compound intervals | `two-part` 3–6, `intervals-all` 4, `compound-intervals` 1–2 | [S] G7 A, RCM L10 |
| 7 | The lowest of three parts | **gap** (A6 MISSING); `material-top` at 6 until built | [S] G8 A |
| 8 | Jazz and guide-tone lines; a chorus transcribed | `jazz-dictation`, `guide-line`, `jazz-phrase`, `interval-cells` | [A] owner basis |

**Harmony** (chords, cadences, modes)

| L | Content | Topics | Basis |
|---|---|---|---|
| 0 | Major or minor | `triads` 1, `lesson:major-minor` | [A] |
| 1 | Major and minor triads, broken and solid | `chord-read` 1 + `triads` 1's solid items (split at the audit) | [S] RCM L1 |
| 2 | + diminished and augmented; tonality | `triads` 2, `scale-types` 1 | [S] G3 D |
| 3 | Root, 3rd or 5th; I, IV and V as sounds | `ct-degree` 1, `function-ear` 1 | [S] RCM L3 |
| 4 | The dominant 7th; I–IV–I, I–V–I | `seventh-chords` 1, `function-ear` 2–3, `grid-dictation` 1 | [S] RCM L5 |
| 5 | Perfect or imperfect; dim7; I–IV–V, i–iv–i | `cadence-types` 1–2, `where-home`, `seventh-chords` 2, `harmonic-dictation` 1 | [S] G6 C |
| 6 | Interrupted; modulation to V, IV or the relative | `cadence-types` 3, `modulation` 1–3 | [S] G7 |
| 7 | Plagal; cadence chords with inversions; modulations from minor | `cadence-types` 4–5, `harmonic-dictation` 3, `chorale-rn` 3–4, `modulation` 4–5 | [S] G8 |
| 8 | Cadential 6/4, 9ths, 4–5 chord progressions; jazz harmony | `harmonic-dictation` 4–6, `grid-dictation` 3–8, `upper-rootless`, `extensions`, `jazz-changes` | [S] RCM L9–10; [A] |

Modes by ear (`scale-types` 2–5): `owner:` basis, proposed at T4–T6.

**Rhythm** (rhythm-dictation, timing, tempo, meter, rhythm)

| L | Content | Topics | Basis |
|---|---|---|---|
| 0 | Keep the beat | `basics-beat` 1 | [S] Initial A |
| 1 | Pulse with the strong beat; spot a rhythm change | `basics-beat` 2, `rhythm-memory` 1 | [S] G1 A |
| 2 | 2, 3 or 4 time; which beat changed | `meter-feel` 1–2, `rhythm-errors` 1 | [S] G2–3 A |
| 3 | Simple rhythm dictation; name the time | `rhythm-build`, `time-signatures` 2 (the performed clap-back is a gap) | [S] G4 |
| 4 | 3/4 and 6/8; tempo changes | `meter-feel` 3, `tempo` 1–2 | [S] RCM L4 |
| 5–7 | Syncopation; mixed, odd and two-voice rhythm | `time-signatures` 3, `rhythm-memory` 2+ | [A] owner basis |
| 8 | Polyrhythm to 7:4; swing; micro-timing | the polyrhythm and swing topics | [A] owner basis |

**Sight-reading** (notes, sight, rhythm-reading)

| L | Content | Basis |
|---|---|---|
| 0 | The treble clef | [A] (the `note-reading` order of gameTiers.ts:143–148 is the anchor; each level id gets one tier at the audit) |
| 1 | The bass clef | [A] |
| 2 | The grand staff; rhythm reading in simple time | [A] `rhythm-read` |
| 3 | Ledger lines in any clef | [A] |
| 4–5 | Sight-singing 5–6 notes (the `sight` topic, with the sung sight items through §3A row 3): **one group**, single-topic until a second topic exists (gap) | [S] G4–5 B |
| 6 | The alto clef | [A], syllabus check at the audit |
| 7 | The tenor clef | [A], syllabus check at the audit |
| 8 | Transposing instruments | [A] `transposition` 2–3 |

**Theory** (theory, form). **This includes the Theory credit from §3A row 5.**

| L | Content | Basis |
|---|---|---|
| 0–2 | Key signatures up to 2, then 4; major scales; note values | [A] `key-signatures` 1–2, `note-values` |
| 3 | Up to 6; the relative minor; triads named | [A] `key-signatures` 3, `circle-fifths` 1–2 |
| 4 | Intervals named; binary, ternary, 12-bar | [S] G6 D for `voice-count` 4, `form` 1–2 |
| 5 | Modes and chord-scales; Roman numerals | [A] |
| 6–7 | Functions, secondary dominants, modulation means, song forms | [A] |
| 8 | Jazz theory: substitutions; the Harris terms (owner-verified only) | [A] owner basis |

**Improvisation (Ear).** It starts at Level 1; there is no Level 0 (M4).

| L | Content | Basis |
|---|---|---|
| 1–4 | Call and response with chosen answers: `call-response` 1–3 only, so **one group** until a second topic exists (gap) | [A] |
| 5 | Improvise a 4-bar answer | [S] ABRSM Jazz G5 aural |
| 6–8 | Answers over changes | [A] owner basis, aligned to SM §4.6 block tiers |

**Needs an owner theory check: none.** [A] rows are content placements in the owner's existing order, checked at the audit (AUDIT-CONTENT-TIERS).

**Content gaps:**
- Melody L7;
- Rhythm L3 clap-back;
- descending intervals at L2;
- a second topic for Sight-reading 4–5 and for Improvisation 1–4.

### 3.5 Ear statuses

| State | en | he |
|---|---|---|
| ready | Level 3 ready · a short check is next | רמה 3 מוכנה · בדיקה קצרה בהמשך |
| seeded (§3A.4) | From your piano: Level 3 ready · a 2-minute check | מהפסנתר: רמה 3 מוכנה · בדיקה של 2 דקות |
| lapsed | Level 2 · last practised 5 weeks ago | רמה 2 · תרגול אחרון לפני 5 שבועות |
| range (detail) | Current form: Level 2–3 | הכושר הנוכחי: רמה 2–3 |

---

## 3A. Ear evidence from other courses (model A; owner 2026-11-29) and the two leak fixes

### 3A.1 The two leaks (bugs, fixed whatever else changes)

| # | Leak (EO §1.3) | Code | Fix |
|---|---|---|---|
| L1 | **Unfiltered by-ear tags.** The w 0.5 tags of `k-phrase` / `g-phrase` / `b-phrase` (events.ts:46), `d-ear` (:68) and `quality2/3` (:101) pass `subEvidence`'s filter `t.w >= 0.5` (path.ts:986). They can ✓ up to **172 Ear steps** with **no novelty filter** | `subEvidence` (path.ts:980ff.) | `RatingEvent` gains **`ch?: Channel`**, written at creation (`drillEvents`, events.ts:237). `subEvidence` counts a non-primary tag only when `ch` is `ear-fresh` (Melody, Harmony, Rhythm subs) or `page-sight` (reading subs) **and** the take is novel (AUDIT-FRESH-ITEMS R1–R5). Played, `-known` and demo-heard takes add no sub-evidence |
| L2 | **Technique and harmony shares into Ear Elo.** About 45 played harmony and time families write 0.2–0.4 into chords, cadences, theory, improv, form, meter, timing and rhythm-reading (`secondTag`, events.ts:39–101) | `secondTag` | `secondTag` is replaced by **`earTagsOf(drill, ch, novel)`** (earCredit.ts). It writes an Ear-course skill **only** for §3A.2 rows 2–4 and 6, on fresh takes, at the row's weight. Every other family's second tag goes to an instrument sub-skill (`instrument/<skill>`, H2 §1.14) and never to `EAR_COURSE_SKILLS`. Row 5 writes a `knows` record instead (§3A.3) |

### 3A.2 The carry-over table (EO §5, normative)

**Instrument evidence never gives an Ear level by itself.** Only `page-sight` and `ear-fresh` takes of novel items count. These never count: `-known` takes, played takes, transposed repeats, takes after a demo, and derivable material.

| # | Instrument evidence | Ear area | Credit | Never |
|---|---|---|---|---|
| 1 | A shared concept step (§3A.6) | its own area | ✓; its answers are Ear trials | — |
| 2 | By-ear playing, fresh (`k-ear`, `g-ear`, `b-ear`, `d-ear`, `*-phrase`) | Melody, Harmony, Rhythm by sub tag | Readiness at full weight; ✓ at the same tier. At ≥ 20 trials on ≥ 3 days, a seeded round | repeats in a new key; after a demo; Harmony credit from a melody line |
| 3 | Sung, fresh (voice) | Melody (intervals, degrees); Sight-reading 4–5 (sight-singing) | Full weight; sight-singing counts directly | vocal technique |
| 4 | Sight-reading on the instrument, fresh | Sight-reading tiers 0–3 only | Readiness at 0.5; ✓ up to the tier played | tiers 4–5; `-known` reading; written scales |
| 5 | Playing from a symbol (chord charts, harmony families) | **Theory only** | ✓ on the matching concept, plus a Theory seeded round at the highest such tier. No readiness evidence | any Melody, Harmony or Rhythm credit; any Elo share |
| 6 | Time measured on the instrument | Rhythm tapping topics only | ✓ up to the instrument's Time level tier; timing readiness at 0.5 | dictation, meter or swing by ear |
| 7 | Technique | none | none | everything |
| 8 | Instrument level | none directly | Sets where the seeded round starts (≤ the instrument area level + 1) | a level copied across |

**Concretely**, `earTagsOf` per family. The full table is generated in phase E and checked by G8:
- `k-ear` / `g-ear` / `b-ear` / `d-ear` / `*-phrase`: row 2.
- `v-*` sung families: row 3, through the vocal events.
- `k-read` / `g-reading` / `b-read` / `d-read` / `d-notation` / `d-indep (staff)`: row 4 (`rhythm-reading`, `notes`) at 0.5, `page-sight` only.
- Time families (`k-rhythm`, `k-odd`, `g-meter`, `b-time`, `b-pocket`, `b-swing`, `d-time`, …): row 6 (`timing` on tapping subs) at 0.5. Their `meter` tags are removed.
- Harmony / voicing / Harris / walking / form families: row 5 (`knows`).
- Improvisation families: none for Ear (`improv` stays an instrument sub-skill).
- Every other family: row 7.

### 3A.3 `knows` records (row 5)

`knows:<conceptId>` = `{tier, at, src}`, written when a harmony or chart drill passes its level (SM §4.3 Stage A pass) on a concept that §3A.6 maps to a Theory concept. It is stored in `ax:ear:store` (merge: union).

It gives ✓ on the Theory concept step and a seeded Theory round at the highest `knows` tier. It never adds Elo or readiness.

### 3A.4 First Ear open, seeded rounds and the seeded level test (P11)

- **When** an instrumentalist opens Ear, for the first time or whenever new carry-over exists, each Ear area with carry-over (rows 2–6) is checked. Credit is offered when either holds:
  - the area meets §3.2 readiness at a tier `t` from the carry-over plus its own trials;
  - or, for rows 2–3, it holds ≥ 20 trials on ≥ 3 days at `t`.

  The area then shows "From your piano: Level `t` ready · a 2-minute check" (§3.5) with one tap to the §3.3 round. `t` is capped at the instrument's related area level + 1 (row 8).
- **Passing** gives level `t` and every level below it. Failing changes nothing. **A level is never copied.**
- **Theory** uses the `knows` records (row 5) to offer a Theory round the same way.
- **The Ear level test** (placement) starts each area at the seeded `t` (`placementPriors` gets the carry-over). The ≈ 11 shared ✓ show at once.
- **Copy:**
  - intro card "Your piano playing already counts here. Check it in 2 minutes and start higher." / "הנגינה בפסנתר כבר נחשבת כאן. בודקים בשתי דקות ומתחילים גבוה יותר.";
  - per area "<AxisName> · Level 3 ready";
  - buttons "Check now" / "לבדוק עכשיו", "Later" / "אחר כך".

### 3A.5 The 7 geography steps move (P14)

| Steps | From | To |
|---|---|---|
| `fret-chords` 6–7 (chord shapes on the neck) | Ear | Guitar |
| `fret-scales` 5 (scales on the neck) | Ear | Guitar and Bass (one shared id) |
| `string-notes` 1–4 (notes on the fingerboard) | Ear | Guitar and Bass (one shared id) |
| `key-notes` 1–3 | stays in Ear, shared with the keyboard courses | — |

**Mechanics.** Course membership (`inCourse`, courses.ts, and the path catalogue filter) drops these topic levels from Ear and adds them to the Guitar / Bass paths. Their `EAR_TIER` entries are removed and they get `contentTierOf` entries instead (SM §4.1). Their skill maps to `instrument/geography`, not to `EAR_COURSE_SKILLS`.

**Migration for learners with ✓ on them:**
- The step ids are unchanged, so `facts.steps` keep the ✓, and it shows in the new course at once.
- Ear units are rebuilt without them. A sealed Ear unit stays sealed (its badge stays).
- Their past rating events are refolded with the new skill mapping, so they leave the Ear areas' Elo.
- No notices (no users yet).

### 3A.6 One concept id for the true duplicates

- `CONCEPTS` (concepts.ts) maps one `conceptId` to its member step ids in every course.
- **Seeded from EO §2(a):**
  - `note-values` ↔ `drum-values`;
  - `time-signatures` ↔ `d-count` 1 and 3;
  - `note-reading` ↔ `key-read`;
  - the Ear sight-singing steps ↔ the voice `v-sight` topics;
  - the audiation steps (`audiation` in topicsHarmony2 ↔ the voice audiation step);
  - plus the 11 ids already shared.
- **The audit completes the list** (about 20, from EO's scratch dump `ov/`). Each entry has a reviewer and date (Ear-MAP-3, §9.8).
- **Behaviour:** ✓ on any member is ✓ on all of them (introduced). Answers count once as Ear trials at the concept's `EAR_TIER`. The step stays in each course where it teaches.

### 3A.7 Course-change checklist (memory: course-change-checklist), for Ear, Guitar and Bass

| Item | Change |
|---|---|
| Course openers | Ear's opener lists the carry-over ("your instrument already counts"). The Guitar / Bass openers list the neck-geography steps |
| Unit openers | The Ear units that held the 7 steps are rebuilt, and their openers re-derived. The new Guitar / Bass units with them get openers |
| Skill map / radar | The Ear radar on v7 axes (§6.5). Guitar / Bass: the geography steps feed Technique (SM §3.2) |
| Level test (course and per area) | The Ear test with the seeded start (§3A.4); the moved steps removed from the Ear strands; the Guitar / Bass strands gain them where SM §8.4 places them |
| Path | The steps are placed in their new course's level sections (§5) |
| Guard tests | G8 (§9.8) |

---

## 4. Effort

### 4.1 XP "Level N" leaves

- `level.ts` (`levelCost` :4, `LevelInfo` :6, `levelOf` :16) is deleted.
- `LevelRing` and `PlayerStrip`'s level line (Arcade.tsx:132–170) go. The strip shows "This week 240 XP · 12-day streak" / "השבוע 240 XP · רצף 12 ימים".
- Recap's `LevelBar` (Recap.tsx:416, called at :254) → `XpLine` "+35 XP · this week 240".
- The keys `levelN` / `levelUp` / `levelXp` (strings.ts:20–22, :955–957) go.

### 4.2 League

- `firstTier` (league.ts:53) is deleted.
- `toneturn_league()` places a player with no history at tier 1.
- The daily-board filter is §10.2 step 5.

### 4.3 Momentum

- `promotions` = area level-ups of Level ≥ 1 (one per `LevelUp` id; course level-ups count 0, M9). It is written from `levelUps()`, replacing App.tsx:1799–1804.
- `levelUpBonus(course, area, level, week)` replaces `promotionBonus` (momentum.ts:162): +100 XP once per area and level (`BONUS_XP.promotion` 100, `WEEKLY_LIMIT` 2).
- `WeekGains.rating` (momentum.ts:22, :27, :30; written at storage/progress.ts:214) is removed.

### 4.4 Where effort shows

One Effort card, "Effort · this week" with "Does not change your level" (slide 2). The friend / teacher line follows slide 7, **and only when `canSeeActivity`** (stats.ts:886) allows it (§6.13).

---

## 5. The Path as a level ladder (A+)

| Rule | Detail |
|---|---|
| Sections | Levels 0…top, replacing the band sections (`Section` path.ts:114, `sectionOf` :286, `sections` :271–272, :1752–1758). Header: "Level 3 · ≈ ABRSM 4" via `levelLabel` |
| Placement of steps | By content tier: `contentTierOf` (technique), `EAR_TIER` (Ear), the level a concept introduces (others) |
| Units | Inside one section |
| "Here:" markers | One per counted area, at its level's section (slide 3); hollow at the placed section. Names via `AxisName` |
| Past sections (M11) | A section below the lowest counted area's level shows "done" / "הושלם", folded, with "N units" (slide 3) |
| Sections above | Above the highest marker + 1 they fold into "Levels 5 to 8 · open on the way" / "רמות 5 עד 8 · נפתחות בדרך". No locks |
| Concept nodes | ✓ = introduced: "introduced" / "הוצג", or "concept" / "מושג" before |
| Technique nodes | Derived from the level's items (`unitStatus`): new · learning · near · closed; never served |
| Seal | Every concept ✓, every technique node closed, every other step closed (§5.1), and the checkpoint passed (Ear: the promotion round). The badge and +50 XP stay. "Unit sealed" / "היחידה נחתמה" |
| `rankHold` | Deleted |

### 5.1 Stars and the status of non-technique steps (R6)

- `masteryStars` (path.ts:1940–1965) returns **0–3 plus `secured: boolean`**. Its literal `MASTER_STARS` and `4` returns go.
- `secured`:
  - **Topic steps:** the existing spaced-accuracy rule (≥ 2 sessions ≥ 3 days apart, recent accuracy ≥ 0.85, path.ts:1956–1958), **without** the `fast` term (EI owner decision 1: speed is never required).
  - **Vocal ladder steps:** the next vocal level is reached (path.ts:1948–1951).
- `stepLadder(opened, stars, secured, areaAtTier)` (statusLadder.ts:149) gives:
  - **new** when not opened;
  - **learning** when opened with stars < 3;
  - **near** at 3★;
  - **closed** at 3★ **and** either `secured` or the step's area level ≥ the step's tier.

  So Ear "closed" counts keep moving (snapshot status, ProgressOverTime, the TV "items closed", stretch.ts).
- `levelStars` (plan.ts:180–193) caps at 3. Its `5` / `4` returns go, and `LEVEL_MAX_STARS` (plan.ts:219) becomes 3.
- **Stale comments rewritten:** App.tsx (the `unitMastery` block near :1848), badges.ts:1120, path.ts:139, :1204, stats.ts:61.

---

## 6. Screens (slide per screen; areas via `AxisName`, levels via `levelLabel`)

### 6.1 Overview (Stats.tsx `OverviewV2` :368): slide 2

- **Hero:**
  - `LevelMark` 64;
  - "Piano · course level" / "פסנתר · רמת הקורס";
  - the name and hint;
  - the bar and the §2.3 line.
- **Areas card:** §6.2, on every course, voice and Ear included.
- **Effort card** (§4.4).
- **Removed:**
  - the pp–ff chips and "N points to mf" (Stats.tsx:381–401);
  - the Ear Elo card (`OverviewView` :500–526);
  - `EarChordCard` and `DomainTiles` (App.tsx:4358–4359).

### 6.2 Progress by area (AreaProgress.tsx): slide 2

- **Rows:** `AxisName` + definition; the hint; the level pill; the bar; "Next: <exercise>"; "2 of 3 exercises" / "2 מתוך 3 תרגילים". Never "0 of N": "Next: Level 3 · 3 exercises" / "הבא: רמה 3 · 3 תרגילים".
- **Status lines:**

| State | en | he |
|---|---|---|
| placed | Placed: Level 3 · confirmed as you play | שיבוץ: רמה 3 · מתאשר תוך כדי נגינה |
| provisional (expanded only) | Provisional | זמני |
| top of material | Top of the current material (Level 5) | הגעתם לראש החומר הקיים (רמה 5) |
| opens later | Starts at Level 5 · opens after <AxisName> Level 4 | מתחיל ברמה 5 · נפתח אחרי <AxisName> רמה 4 |
| band ready | Level 5 ready · one take with the band confirms it | רמה 5 מוכנה · נגינה אחת עם הלהקה מאשרת |
| band not needed | No band take is needed at this level yet | ברמה הזאת עדיין לא צריך נגינה עם להקה |
| cold checks (B) | More cold checks at this level | עוד בדיקות קרות ברמה הזאת |
| new exercise | A new exercise was added at this level | נוסף תרגיל חדש ברמה הזאת |
| current form (expanded, Stage B; Time and Improvisation in Stage A too) | Current form: Level 2 | הכושר הנוכחי: רמה 2 |
| top | Level 8 · the top of the scale | רמה 8 · ראש הסולם |

- **Stage A expanded row (M13):** the facts ("4 exercises · 2 passed · 1 near the target · ♩96"), "What fed this area" and "Plays in". No current-form line, except Time and Improvisation.
- **Empty card copy** (AreaProgress.tsx:89): "After your first exercise, each area shows its level and the way to the next one here." / "אחרי התרגיל הראשון יופיעו כאן הרמה והדרך לרמה הבאה בכל תחום."

### 6.3 Over time (ProgressOverTime.tsx)

- The status ladder reads learning → near → closed (:212, :219, :306, :370–377).
- **"Levels over time"** per area, as step lines from `ax:<course>:log:level`, **including Ear**. It replaces the Elo card "Level, by area" (:396–411, fed by `Snapshot.level`), and the teacher's read-only view shows the same.
- The "By ear and reading" card (:432–440) becomes "<AxisName By ear> and <AxisName Sight-reading>".
- The area series (:331–332) and the Improvisation card title (:508) use `AxisName`.
- Channel labels follow §2.7.1.
- `TrendDetail` leaves the UI (Stats.tsx:563, SkillMap.tsx:206).

### 6.4 CourseLevels and Profile (CourseLevels.tsx; Profile.tsx:425): slide 7

- Chip: `LevelMark` 22 + "Piano · Level 2" / "פסנתר · רמה 2", or "First steps".
- aria (CourseLevels.tsx:28): "Your level in each course" / "הרמה בכל קורס".

### 6.5 Skill map (SkillMap.tsx `CourseSectionsMap` :440 and the Ear map): slide 4

- Rings 1…top; rim = top.
- Value = (level + min(into, 0.9)) / top, below the rim until the top level (the Ear radar is capped; R1 v1).
- The dashed course ring and its key: "Course level 2 · Rim = Level 8".
- v7 axes for every course, Ear included.
- Hollow points: placed, band-ready, provisional.
- **Removed:**
  - `EarChordCard` (:415–432);
  - the band words and Elo in rows (:191, :352);
  - `TrendDetail` (:206).

### 6.6 Path (Path.tsx): slide 3

- §5. **Copy:**
  - "Level 3 · ≈ ABRSM 4" / "רמה 3 · ≈ ABRSM 4";
  - "First steps" / "צעדים ראשונים";
  - "Here: …" / "כאן: …";
  - "Levels 5 to 8 · open on the way";
  - "done" / "הושלם";
  - "3 left" / "נשארו 3";
  - tags: new · learning · near · closed · introduced · concept.
- **Replaced:**
  - `tx.section` (:50, :95);
  - `SECTIONS` (:130);
  - later sections (:706–712);
  - "later: one level deeper" (:52, :97) → "The same ten themes come back, one stage deeper." / "אותם עשרה נושאים חוזרים, שלב אחד עמוק יותר.";
  - "Mastered", "נשלטו", "היחידה נשלטת", "promo: Rank up" (:75–76, :118–120, :796) → "Sealed", "נחתמו {m}/{n}", "היחידה נחתמה"; `promo` deleted.

### 6.7 Today

- One line when an area is ≤ 1 exercise from its next level: "<AxisName> · 1 exercise to Level 3" / "<AxisName> · תרגיל אחד לרמה 3".
- League "Place 4" (TodayCards.tsx:166, `sx.place`).

### 6.8 Recap and lesson end

- `XpLine` replaces `LevelBar`. `RatingCard` (Recap.tsx:10, :269; Lesson.tsx:233; Rating.tsx) is deleted.
- In its place: the moment (§6.11), or "Harmony · 2 of 3 topics toward Level 3" / "<AxisName> · ‏2 מתוך 3 נושאים לקראת רמה 3", or nothing.
- `practiceNoRating` (strings.ts:451, :1385) → "Practice — not counted toward your level" / "תרגול — לא נספר לרמה".

### 6.9 SessionEnd

- Milestone `levelUp` (rank 95, big) shows "<AxisName> · Level 3". The Level 0 line: "<AxisName> · First steps reached" / "<AxisName> · הגעתם לצעדים ראשונים" (D5).
- Momentum: "2 level-ups this week" / "‏2 עליות רמה השבוע".

### 6.10 End of a take: slide 5

- Header chip "<AxisName> · Level 3".
- The verdicts stay clean · almost · not yet.
- A level-up during a run is queued to the block or session end.

### 6.11 The level-up moment (LevelUp.tsx): slide 6

| Part | Rule |
|---|---|
| Trigger | `LevelUp` of Level ≥ 1 (§2.8). Shown at the end of a block or session, after a lesson, or after a save outside a session; never during a take, a count-in or a coach run (`useCoachQuiet`) |
| Several | The highest first; "Also: <AxisName> · Level 3" / "וגם: <AxisName> · רמה 3"; a course line "Piano course level is now Level 3" / "רמת קורס הפסנתר עכשיו רמה 3" |
| Medal | `LevelMark` 168: paper sheets, numeral, ring closing. ≤ 1.2 s; reduced motion → static. No confetti, no emoji |
| Text | Kicker "<AxisName> · Piano" / "<AxisName> · פסנתר". Title "You reached Level 3" / **"עליתם לרמה 3"** (D6). Line "About the standard of ABRSM 4. Here is what it took:" / "בערך בגובה ABRSM 4. ככה זה נראה בנגינה:" (Ear: "Covers the aural content of ABRSM 4" / "מכסה את תוכן השמיעה של ABRSM 4") |
| Facts | Three from `rests` |
| Next | "Next: Level 4 · <exercise>" / "הבא: רמה 4 · <…>" |
| Action | "Continue" / "המשך" |
| XP / Momentum | Written with the `LevelUp`, not when the moment is seen |
| Overlay | Uses the same overlay host as `BadgeUnlock` (kept, §6.12). The rank variant inside `BadgeUnlock` (:24–25, :160–190) goes |

### 6.12 Badges: the system stays (P10)

**What stays:**
- the badge shelf (Badges.tsx, Stats.tsx `AwardsView`, `TrophyCase`);
- the unlock overlay (`BadgeUnlock`, for badges);
- the share cards;
- the badge engine (badges.ts, gameBadges.ts, achievements.ts);
- every badge family not listed below.

**Nothing in this spec removes the shelf or the overlay.**

**What leaves** (rank-based only):
- `areaBadges` (badges.ts:195);
- `SKILL_LEVELS` (:217–224, :287ff);
- `grand-tour`, `renaissance`, `hall-of-fame` (:1146–1148);
- `rankedAreas` (:1084);
- the achievements `area-level` / `overall` (achievements.ts:74, :102, :104);
- the shelf's "Area ranks" section (Badges.tsx:34, :40, :55–90).

**Renamed:**
- Game badges: `tier-first`, `tier-mf/f/ff` and `tierc:<c>:<t>` (badges.ts:1087–1100) → "First stage cleared", "Stage 4 / 5 / 6 in any game", "<Course> games · Stage 5 / 6". gameBadges.ts:110 "clear mf" → "clear Stage 4".
- Metal-free titles (D4):

| From | To |
|---|---|
| "Gold Star" | "North Star" |
| "Master Seal" | "Wax Seal" |
| "Golden Key" | "Skeleton Key" (badges.ts:313–322) |
| "Golden Ear", "Golden Throat", "Golden Fader", "Studio Golden Ears" | "Clear Ear", "Open Throat", "Steady Fader", "Studio Ears" (badges.ts:184, :187, :190, :281) |
| "Harmony Master", "Voice-Leading Master", "Master of Keys" | "Harmony Builder", "Voice-Leading Guide", "All-Keys Traveller" (:596, :624, :657) |
| "Grade 8 Quick Study" | "Quick Study, Top Set" (:671) |
| "Bass Riffs Through Grade 3 / 5" | "Bass Riffs, Sets 1–3 / 1–5" (:821) |
| "Unit Mastered", "Five / Twenty Units Mastered" | "Unit Sealed", "Five / Twenty Units Sealed" / "יחידה נחתמה" (:1122–1124) |
| `sub: 'Mastered' / 'נכבש!'` | "Secured" / "מבוסס" (:37) |
| "Golden Trio" | "Top Trio" (:1169) |

  Each he title is renamed in the same commit. The badge analysis may refine every title.
- `BadgeTone` = `tone1` … `tone5`, `top`, replacing `RankTier` (ranks.ts:35) in `levelTone` (badges.ts:701), `TIER_TONE` (badges.ts:1087) and gameBadges.ts:74.
- Award tiers (Stats.tsx:161, :220–232) and the monthly challenge tiers (Badges.tsx:44–48) show **I · II · III · IV** (D4).

**Placeholder: per-Level badges and the enriched catalogue.** **To be specified in docs/ANALYSIS-BADGES.md and the badge spec that follows it.** That covers persistence, firsts (hands together, contrary motion…), tempo rises, new skills, and per-Level badges (`level:<course>:<area>:<n>`, `courselevel:<course>:<n>`). This spec fixes only the constraints:
1. A badge never names a retired scale or word (G2).
2. A level badge reads `levelLabel` and `AxisName`.
3. Level badges are awarded for every level passed through, including jumps (§2.8).
4. The rank badges above are removed in the same phase their replacements land (phase 5), so the shelf never shrinks without the new families.

### 6.13 Community, Friends, Compare: slide 7

| Element | Rule |
|---|---|
| Friend card | `LevelMark` 48 + "Piano · course level" + name + hint + "7 of 8 areas" (§2.3); an area grid (`AxisName`, level, bar from `AreaRec.i`); "Moved up this week: <AxisName> to Level 3" from `AreaRec.u` within the week; Cheer / Challenge |
| Effort line | Only when `canSeeActivity(share)`; with the default `'levels'`, the line is not shown (R8) |
| Course friends | Sorted by `.l`; header "Level in Piano" / "הרמה בפסנתר" (Friends.tsx:352); note "Friends' course levels appear once they update the app." / "רמות הקורס של החברים יופיעו אחרי שהם יעדכנו את האפליקציה." (:357) |
| Sort | XP only; the "Rating" sort and `RatingBadge` go (Friends.tsx:68–69, :203–241) |
| Compare | Course and area levels from `.a`. `mySummary` (Compare.tsx:76–84), `CX.overall` (:41), `CX.byLevel` (:67, :327) → "Level" via `LEVEL_WORDS` on course levels, `CX.noFriends` (:68, :235) → "No friends yet." only, `RankCrest` (:358) |
| Online, Tournament | `RatingBadge` (Online.tsx:229, :297; Tournament.tsx:190) removed |
| Feed | `rank` rows retired. `level` = `{course, area?, level:number}`, rendered "moved up to Level 3 in Piano" / "עלו לרמה 3 בפסנתר". **Rows whose `level` is not a number render nothing** (R3). `LEVEL_ORDER` (socialRound.ts:92) and the pp–ff diff in `milestonePosts` (:104–110) become numeric |
| Encore phrase posts | "grade 7" / "דרגה 7" (socialRound.ts:165–169; posted by encore/EncoreRun.tsx:164) → the hint "≈ ABRSM 7" |
| Empty feed | "No news yet. Levels, badges, standards and streaks you and your friends reach show up here." (Community.tsx:163) |
| Settings share | SettingsScreen.tsx:1493 "(levels, badges, streaks)" / "(רמות, תגים, רצפים)"; :149 names via `LEVEL_WORDS` |
| Challenge | Community.tsx:449 "…the same game at the same stage." |
| Monthly challenge | Moves to `engine/challenges.ts`, keyed by axes, I · II · III tiers |

### 6.14 Teacher view (TV v7): slide 7

TV reads the course level from `course_levels` v2 `.l` and per-area `AreaRec` from `axes` (A-TV-1), using `levelLabel` and `AxisName`. Classes.tsx:258, :274 (rating column) go. TeacherLoop.tsx:46–57 assign labels: "Stage" / "שלב", "topic stage" / "שלב בנושא", "technique stage" / "שלב בטכניקה". Classes.tsx:500 "רמת דרישה" → "קפדנות".

### 6.15 Onboarding and placement

| Text | en | he |
|---|---|---|
| after placement | You start at Level 3 in <AxisName>. Your level is confirmed as you play. | אתם מתחילים ברמה 3 ב־<AxisName>. הרמה מתאשרת תוך כדי נגינה. |
| beginner | You start at First steps. | אתם מתחילים בצעדים ראשונים. |

"Find my level", "Level test" and "at your level" come from `LEVEL_WORDS`. The coach's "Found your level: <title>" (coach.ts:510, :516) and "That's your level now." (coachPhrases.ts:45) name a content start, so they become "Found your starting point: <title>" / "מצאנו נקודת התחלה: <title>" and "That's your starting point now." / "מכאן ממשיכים.".

### 6.16 Level test results

SM §8.4 headers via `AxisName`, "<AxisName> · Placed: Level 3". levelTest.ts:33–34 strand names: "Accompaniment", "Sight-reading".

### 6.17 Games, Groove-off, Encore, practice hubs (D1)

- **Drill families:**
  - Drills.tsx:211 / :225 `level` and :1126 → "Stage 3 / 12" / "שלב 3 / 12";
  - Drills.tsx:1432 "level tempo" and ladder.ts:172 "Level tempo reached" → "target tempo" / "טמפו היעד";
  - PracticeKeys.tsx:406 en → "Stage {n} of {m}".
- **Vocal levels:** `vocalLevel`, `vocalLevelPassed`, `vocalLocked` (strings.ts:845, :861, :1779, :1782, :1795) → "Stage {n}", "Stage passed!" / "עברתם את השלב!", "צריך לעבור את השלב הקודם"; Tools.tsx:92; Stats.tsx:191–192 "Pass {v} vocal stages"; strings.ts:1731.
- **Games:**
  - the `level` labels in gamesText.ts:5–6, CaseShell.tsx:73, CompCaller.tsx:78, GameBoard.tsx:21, KitRead.tsx:40, ReharmSpot.tsx:59, :90, RunCatcher.tsx:51, SingInterval.tsx:42, TranscribeRace.tsx:48, :77, VoicingSprint.tsx:45, TierChips.tsx:14–17, ImprovRules.tsx:14–15, LickTrainer.tsx:74, TranscribeCoach.tsx:28 → "Stage";
  - MelodyPuzzle.tsx:61, :91 → "Start stage", "Stage reached";
  - Highway.tsx:185 → "Rhythm stage";
  - GrooveOff.tsx:29 → "Your drum stage" / "השלב שלכם בתופים";
  - GrooveTrainer.tsx:22–23 → "Stage test" / "מבחן שלב";
  - Rush.tsx:95, :102 → "Round", "Round reached"; Rush :106 and Flight.tsx:190, :192 → "Round up!" / "עליתם סבב!";
  - PeakHunter.tsx:61 → "Stage";
  - quests.ts:70–71 → "stage";
  - badges.ts:1090 "First Level" → "First stage cleared";
  - drumGames.ts:411 → "rise with each stage";
  - the 24 `dyn` sites (v1 §8.2) → `stageLabel`;
  - App.tsx:5499–5504 toast "Stage 3 cleared — Stage 4 opens" / "עברתם את שלב 3 — נפתח שלב 4".
- **Daily bands** (gameTiers.ts:1359 `BAND_NAMES`, Tournament.tsx:128–131): "Stages 1–2 · 3–4 · 5–6" / "שלבים 1–2 · 3–4 · 5–6", aria "Stages" / "שלבים". The server key `band` stays ('soft' / 'mid' / 'loud').
- **Encore:**
  - Challenge.tsx:450, :715 (`data-level` → `data-stage`), :805, :863, :1133 → "Stage";
  - LickShare.tsx:53 and studio/shareCard.tsx:81 → "Stage";
  - the phrase stages (phrase.ts:574);
  - `DiffBadge` (bits.tsx:85–89) → the hint only ("≈ ABRSM 7"), no number;
  - Encore.tsx:1005, :1147, :1489 callers;
  - the sort "Rank" / "דרגה" (:1463) → "Progress" / "התקדמות";
  - Challenge.tsx:764 "Ranked by" → "Ordered by".
- **TrueFalse fact picker:** `tfLevelLabel` (strings.ts:417, :1351) → "Stage".
- **Arcade hubs:** :763 "By type, topic and stage"; :823, :831 "stage by stage"; partner/Depth.tsx:236 "Stages per instrument".
- **Workout:** Workout.tsx:64 "The family's stages at your level".
- **Lesson prose** (content/mini):
  - voice.ts:77, :163, :253, :428 "Level two / three / five / top levels" → "Stage two …";
  - path.ts:1095, progGames.ts:108, reharmColor.ts:473, rhythm.ts:725, soloRules.ts:115, :141 "level" → "stage";
  - jazz.ts:1265 "7 levels" → "7 stages";
  - harris2.ts:310 "The guitar levels" → "The guitar stages";
  - badges.ts:810, :842, :909, :941, :1000 "reach level N of M" / "Every Bass Level" / "sight-singing level 5" → "stage".

### 6.18 Insights

- The Ear Index card (Insights.tsx:35, :43, :68–70, :103–110) and the number on the entry (App.tsx:4328) go.
- An "Ear areas" card (`AxisName` + level) is added for Ear.
- PracticeDiary's skill plateau line `ratingLine` (PracticeDiary.tsx:103, :348) → "Flat for 3 weeks · <skill>" with no number.

---

## 7. Internal keys that stay

| Thing | Internal key (unchanged) | Display |
|---|---|---|
| Touch drills | `Dyn` (touch.ts) | pp…ff, inside `data-touch` |
| Drum notation dynamics | `dn-dyn` (DrumViews.tsx:426) | pp…ff, inside `data-notation` |
| Game tiers | 'pp'…'ff' in saves, `toneturn_game_*` boards, `compete.ts`; the type is renamed `GameStageKey` (95 files, mechanical) | "Stage 1–6" |
| Daily bands | 'soft' / 'mid' / 'loud' (server `band`) | "Stages 1–2 …" |
| Encore phrase | `PHRASE_STAGES` 0–6 | §6.17 |
| Groove-off | `stage` 1–6 | §6.17 |
| Take verdict | 'almost' | "Almost" |
| Item status | 'almost' → **'near'**; snapshots read `almost` through an alias and write `near` (snapshot.ts:97, :380; progressSeries.ts:160, :210) | "near" |

---

## 8. Retirement inventory

**How it was built.** Rows come from the Appendix S scans on HEAD 9285313b. Each scan's raw hits were classified by hand. **Phase 0 lands the guards in report mode, which prints the live list on every run** (§9), so the build works from the guard's output, not from this table alone.

**Size:** v1's 135 rows (≈ 260 symbols), plus v2's ≈ 190 new rows (§8.6–§8.10), ≈ 325 rows in all.

### 8.1–8.5

v1's tables stand, with these corrections:
- **§8.1:**
  - `TIER_TONE` is badges.ts:1087, not gameBadges.ts (gameBadges.ts:74 is `TIERS`);
  - `stepLadder` (statusLadder.ts:149) is rewritten (§5.1);
  - `masteryStars` literal returns (path.ts:1950–1959);
  - `levelStars` (plan.ts:187–188);
  - `courseLevel` → `courseLevelOf` (new).
- **§8.2:**
  - Recap.tsx:10, :269 `RatingCard`;
  - BadgeUnlock keeps its badge part; only :24–25 and :160–190 (rank) go;
  - the M1 line fixes (`RADAR_FAMILIES` Stats.tsx:479, `ap-rank` AreaProgress.tsx:41, `RankShield` BadgeUnlock.tsx:185, GameBoard `dyn` :99, `CX.byLevel` :67 / :327, `CX.noFriends` :68 / :235, `reportRating` App.tsx:539, Insights "Ear Index" :35 / :43, TodayCards place :166, `tierOfRating` tiers.ts:47).
- **§8.4:** `--tier-*` also lives in features.css.
- **§8.5:** corrected in §10.2.

### 8.6 Area names (R5; P9)

| Site | Old | Action |
|---|---|---|
| courseSections.ts:26–57 | every name (Dynamics / דינמיקה, Reading / קריאה ×4, Rhythm & groove, Time & groove on drums, Styles & meters, Reading & ear, all the Hebrew names) | → axes.ts (no he names) |
| snapshot.ts:85–93 `EAR_AREAS` | Ear, Memory, Reading, Expression (+ Hebrew) | → axes.ts Ear axes |
| Stats.tsx:283–292 `KIND_NAME` area kinds | Technique, Improvisation, Repertoire, Ear and theory (+ Hebrew) | → `AxisName` (Games / Other stay kinds) |
| Stats.tsx:446–466 `courseAxes` | שמיעה / Ear, זיכרון / Memory, קריאה / Reading, ביטוי / Expression, נשימה / Breath, צבע / Shape, שירים / Songs, ג׳אז / Jazz, … | delete |
| Stats.tsx:479–488 `RADAR_FAMILIES` | short names | delete |
| ProgressOverTime.tsx:331–332 | `he ? 'טכניקה' : 'Technique'`, 'אלתור' | → `AxisName` |
| ProgressOverTime.tsx:432–440 | "By ear and reading" / "שמיעה וקריאה", 'משמיעה', 'קריאה' / "Reading" | → `AxisName` (By ear, Sight-reading) |
| ProgressOverTime.tsx:508 | 'אלתור' / 'Improvisation' card title | → `AxisName` |
| ProgressOverTime.tsx:327 | channel names | → §2.7.1 channel words |
| Arcade.tsx:366 | 'טכניקה' in rank tiles | deleted with `DomainTiles` |
| ranks.ts:52–61 `AREA_NAME` | — | delete |
| levelTest.ts:33–34 | Comping / ליווי, Reading / קריאה | → "Accompaniment", Sight-reading header (SM §8.4) |
| Workout.tsx:180 `focusName` | Elo domains (טכניקה, שמיעה, קצב, קריאה, קול) | → axis focus via `AxisName` (DA segments) |
| Drills.tsx:995 | `ear: { en: 'Ear', he: 'שמיעה' }` (topic filter) | stays a topic filter (`data-topic`), relabelled "Ear exercises" / "תרגילי שמיעה", so it never reads as an axis name |
| measureText.ts:183 `touchHead` | Touch / מגע | → `AxisName` Touch |
| practiceMethod.ts:160–179 | Technique, Rhythm, Harmony (method sheet sections) | classified as practice kinds (`data-kind`) |
| PracticeDiary.tsx:87–94, practiceLog.ts:12–14, continuePlace.ts:42–45, Sidebar.tsx:37–40, CommandPalette.tsx:22–25, Arcade.tsx tiles | — | classified as navigation / kind (§2.7.1) |

### 8.7 "Level" / "רמה" in content and copy (R1)

The full scan list is Appendix S.1, 218 literal hits. Classified:

**a) Content position → Stage / Round (D1).** Every site in §6.17.

**b) Skill-level copy → `LEVEL_WORDS`.** These are allowed, but moved into levelLabel.ts:
- "Find my level" / "מציאת הרמה" / "בדיקת רמה": strings.ts:546–547, :590, :879–880, :1082, :1407, :1480–1481, :1489–1490, :1507, :1524, :1813; studioText.ts:21; Onboarding.tsx:34, :73; pathNames.ts:238; game/content.ts:238; App.tsx:3897; CommandPalette.tsx:42; CourseStart.tsx:42, :437, :604, :623, :628; Drills.tsx:236, :2567; DrumViews.tsx:673; Path.tsx:107; VoiceLevelTest.tsx:34; Stats.tsx:145; voiceCourseText.ts:61.
- "Level test" / "מבחן רמה": recordingsText.ts:23, :107; path.ts:1121.
- "at your level" / "ברמה שלכם": openers.ts:510, :515–516; strings.ts:186, :391; ExtraCharts.tsx:167; PracticeKeys.tsx:145, :211, :333; Workout.tsx:64.
- Sharing: SettingsScreen.tsx:149 "Levels only / Levels and activity"; Compare.tsx:54–55.

**c) Other meanings, renamed:**

| Site | From | To |
|---|---|---|
| measureText.ts:45, :47, :49–51, :125–126, :210, :213–214 | loudness "levels" | "Loudness" / "עוצמה" ("Loudness held: …", "the loudness asks") |
| Mixer.tsx:13 | vol 'Level', hint "level, EQ" | "Volume" / "עוצמה" |
| SoundQuality.tsx:229, :285 | "רמת איכות", "לכל רמה" | "Quality setting" / "הגדרת איכות", "לכל הגדרה" |
| SettingsScreen.tsx:1455 | "Privacy level" / "רמת פרטיות" | "Privacy" / "פרטיות" |
| Classes.tsx:500 | "רמת דרישה" | "קפדנות" |
| bassNiche.ts:77–78 | "רמת ג׳אז / פרוג מקצועית" | "סטנדרט ג׳אז / פרוג" |
| generate.ts:6313 | "רמת עוצמה אחת" | "עוצמה אחת" |
| gameBadges.ts:31 | "Two Levels" | "Two Dynamics" |
| sound.ts:155 | "Level itself" | "Loudness itself" |
| skills.ts:108 | "which level of the beat" | "which layer of the beat" |
| symmetry.ts:94 | "one level up" / "רמה אחת למעלה" | "one layer up" / "שכבה אחת למעלה" |
| App.tsx:4564 | "Your {domain} level moved a lot" (Elo recalibration) | "Your answers in <AxisName> moved a lot" / "התשובות שלכם ב־<AxisName> השתנו מאוד" |
| strings.ts:1545 | "בואו נעלה רמה" | "בואו נקשה קצת" |
| strings.ts:1753 | "הרמה שלכם מסומנת בכוכב" | "המומלץ מסומן בכוכב" |
| strings.ts:773–774 | "players at your level" (Elo) | "players near you" / "שחקנים לידכם" |
| game/content.ts:251 | "everyone at your level this week. Gold on the first try." | "everyone on your puzzle this week. Solved on the first try." |
| BhInTime.tsx:74, :96 | "לא מעבירים רמה" | "לא מעבירים שלב" |
| Tools.tsx:104 | "the path already counts that level" | "…that stage" |

**d) Allowed prose, other meaning** (Appendix S.1 allow-list, with reasons):
- "wrist level" (firstSteps.ts:79);
- "הרמה" = lifting (familyBass.ts:294, firstStepsMore.ts:242, mini/path.ts:1163, soloPiano.ts:199, pedal.ts:58);
- "הרמה פופית" (keyMoves.ts:205, keyMoveDrills.ts:76);
- "הרמת הפזמון" (voiceCourseText.ts:149);
- 'הרמה בצעד' (badges.ts:658);
- comments.

**e) "First steps" collision (D2):**
- openers.ts:155, :193, :245, :294, :343, :394, :599 ("First steps for the ear" → "Getting started by ear" / "יוצאים לדרך בשמיעה");
- badges.ts:439–441, :833, :900, :926, :956 (milestones → "under way" / "בדרך");
- improvRules.ts:165;
- voiceFamilies.ts:565;
- bassFirst.ts:136, drumFirst.ts:143, guitarFirst.ts:246, keysFirst.ts:398.

  After this, "First steps" / "צעדים ראשונים" exists only in `LEVEL_WORDS`. AreaProgress.tsx:21 "Getting started" / "בתחילת הדרך" is deleted with `rankName`.

**f) Repertoire:** SM §7's "hardest T4" → "hardest ≈ ABRSM 4" (`levelHint` of the card's tier).

### 8.8 Elo displays (R2)

| Site | Action |
|---|---|
| `Snapshot.level` (snapshot.ts:39–40, :131, :299), `earLevels` (earSnapshot.ts:31), snapshotInputs.ts:32, `levelSeries` (progressSeries.ts:260) | → `Snapshot.earLevel: Record<axis, number>` from §3 levels (0–8) |
| ProgressOverTime.tsx:396–411 "Level, by area" / "From the rating in each area" | → "Levels over time" (§6.3) |
| PracticeDiary.tsx:103, :348 `ratingLine` (plateau.ts:111, :118 Elo) | → §6.18 |
| encore/bits.tsx:85–89 `DiffBadge` "Grade 7 · 1330"; Encore.tsx:1005, :1147, :1489; socialRound.ts:165–169; encore/EncoreRun.tsx:164 | → the hint, no number |
| Tools.tsx:95, :111 | → §2.6 |
| strings.ts:164, :1098 `rating`; :451, :1385 `practiceNoRating`; :1533 `trendsHint`; :1076–1077 `timedAuto` / `timedOn` "הדירוג" → "הניקוד"; :1079 → "המהירות משנה את הניקוד"; :1686 `absoluteHint` → "לא נכלל ברמה"; :30 `domainsHint` (deleted); :936 `signInForBoard` → "your place today"; :1310 `finalStandings` he → "הטבלה הסופית"; :155 `puzzleSilver` → "Solved on the second try" | as given |
| content/mini/mySong.ts:101 "דירוג ההכתבה" → "תרגול ההכתבה"; voice.ts:348 "בדירוג הזיכרון המלודי" → "במדידה של הזיכרון המלודי" | rewrite |
| Recap.tsx:10, :269 `RatingCard` | delete |
| ShareCards.tsx:65 "No ranking against others" | "No comparison with others" / "בלי השוואה לאחרים" |
| studioText.ts:42 `place: 'Rank {n}'` | "Place {n}" |

### 8.9 pp–ff leftovers (R3)

| Site | Action |
|---|---|
| gameTiers.ts:1359 `BAND_NAMES`; Tournament.tsx:128–131 | §6.17 |
| badges.ts:1087–1100 `TIER_TONE`, `tier-first`, `tier-mf/f/ff`, `tierc:*` | §6.12 |
| gameBadges.ts:74 `TIERS` tones; :110 desc | §6.12 |
| socialRound.ts:92 `LEVEL_ORDER`, :104–110 | §6.13 |
| live `level` feed rows with pp–ff payloads (4) and `rank` rows (2) | §10.2 step 6 |
| tiers.css (games, not Touch), studio-games.css:300, :473 `.dyn` | → `.stage` |
| Comments documenting game tiers as "pp … ff" (borderControl.ts:4–7, compCaller.ts:8–9, runCatcher.ts:6–8, reharmSpot.ts:5, gameTiers.ts:1–3) | rewritten to "Stage 1–6" |

### 8.10 Grade, metal, Mastered, rank and degree words (R4)

| Site | From | To |
|---|---|---|
| bassRiffFeel.ts:72, :148–152; guitarFirst.ts:226, :274–278 | "Grade N riff(s)" / "ריף לכיתה N" | "Riffs, set N: …" / "ריפים, סט N: …" |
| bass.ts:2893–2895, :3141–3143, :3162; upright.ts:25 | "(Grades 1–3)", "Grades 1–3 style" / "שלבים 1–3" | "(≈ RSL 1–3)", "(≈ ABRSM 1–3)" for upright |
| Pieces.tsx:58 | "by grade", 'Grade' | "by difficulty", the hint |
| Badges.tsx:34, :40, :44–48 | "Area ranks", "Unranked" / "ללא דירוג", Bronze / Silver / Gold challenge tiers | delete; I · II · III |
| badges.ts:37, :184–190, :281, :313–322, :596, :624, :657, :671, :821, :1122–1124, :1169 | metal / Master / Grade / Mastered titles | §6.12 |
| pathMastery.ts:157, :162, :187–188 | "Mastered: …", "נשלט", "…נשלטת" | "Closed in every key at the target tempo." / "נסגר בכל הסולמות בטמפו היעד"; "Sealed" / "נחתמה" |
| Path.tsx:75–76, :118–120, :796; App.tsx:1863 | Mastered / נשלט / Rank up | §6.6; "Unit {name} sealed" / "יחידה {name} נחתמה" |
| TeacherLoop.tsx:701 | "Mastered this month" / "נשלט החודש" | "Closed this month" / "נסגר החודש" |
| elementsText.ts:11 `toMaster` | "The way to Master" | delete |
| strings.ts:823, :1757 | "Master: jazz modes up and down" (content title) | "Jazz modes, up and down" / "מודוסים של ג׳אז, למעלה ולמטה" |
| strings.ts:1477 | "מאסטרו" (pro greeting) | "מקצוענים" |
| Encore.tsx:1463 | "Rank" / "דרגה" | "Progress" / "התקדמות" |
| AreaProgress.tsx:89; CourseLevels.tsx:28; Friends.tsx:352, :357; Stats.tsx:381, :397 | "הדרגה…" | §6.2, §6.4, §6.13 |
| badges.ts:885; content/mini/bassNiche2.ts:16–62 | standards "tiers" = "דרגה / דרגות" | "סט / סטים" ("חמישה סטים של שירים") |
| SettingsScreen.tsx:1493 | "(רמות, דרגות, רצפים)" | §6.13 |
| SM's own def (SM §2.1 Sight-reading he) | "בדרגות העליונות" | "בשלבים העליונים" (amendment A-SM-2) |

---

## 9. Leftover guard (CI)

**Engine.** All AST rules parse with **`rolldown/parseAst`** (oxc), the parser scripts/i18n-extract.mjs already uses. One helper, `tests/guards/ast.ts`, exposes:
- `importsOf(file)`: resolved specifier → imported names;
- `exportsOf(file)`;
- `stringsOf(file)`: StringLiteral, TemplateElement and JSXText, each with its parent context (object key, the ternary branch and its test, the JSX attribute name).

Render rules server-render with react-dom/server, as tests/auditLeftovers.test.ts does.

**Scope.** `src/**/*.{ts,tsx,css}` and `public/i18n/*.json`. Excluded:
- `src/engine/measure/sim/**`;
- `src/version.ts`;
- comments (the AST has none);
- `tests/**`, `docs/**`;
- the extractor's SKIP set (dev galleries, e.g. ElementsGallery).

**Fixture files.** `tests/guards/fixtures/*.tsx` hold each listed false positive and false negative. **Each rule must pass its negatives and fail its positives** (R10).

**Modes.** Report mode from phase 0; per-rule fail mode as each phase removes its subject; all rules fail by phase 7.

### 9.1 G1: retired identifiers (`tests/progressModelRetired.test.ts`), import- and declaration-scoped

| Rule | Check | Fixture negatives (must pass) |
|---|---|---|
| G1-a | No module exports, and no file imports, any of `RankTier`, `RANK_TIERS`, `RankArea`, `divisionFor`, `rankLabel`, `updateRanks`, `mergeRanks`, `refreshRanksBadges`, `RankShield`, `RankCrest`, `RankChange`, `rankHold`, `areaBoard`, `atYourLevel`; ranks.ts holds only the moved challenge code, or is gone | — |
| G1-b | No export or import of `DYN`, `DYN_NAMES`, `DynName`, `courseDyn`, `courseLevel`, `courseLevels` from courseSocial.ts or progressModel.ts | `courseLevelOf()` (new); `DYN` in vocal.ts:1392 (a local, not from these modules) |
| G1-c | No `src/ui/**` import of `band` / `eloBand` / `Band` from rating.ts; no export of `sectionOf`, `SKILL_LEVELS`, `LEVEL_BANDS`, `bands` (strings) | DrillTake.tsx:355 local `band(i)`; BeginnerShell.tsx:219 `cfg.band(`; band copy (ImprovStudio.tsx:713, Tournament.tsx:128, DrillTake.tsx:1351); stretch.ts `Band` (renamed `TakeBand`) |
| G1-d Elo | (1) No `src/ui/**` import of `overallRating`, `earIndex`, `earIndexHistory`, `overallHistory`, `ratingChange`, `peakOf`, `courseElo`, `domainValue`, `skillsValue`. (2) **Sentinel render:** the render set (§9.3) is rendered with a fixture whose every Elo rating is a unique sentinel (1337, 1213, 987, 1471, 1009, …) and whose `Snapshot` / plateau values derive from them. **No sentinel, nor sentinel ± 0.5 rounding, appears in any HTML.** This catches displays that never import from rating.ts (R2) | ♩ values, XP and years in the fixture are chosen not to collide |
| G1-e | No file imports from `engine/level`, and the file does not exist | the 15 local `levelOf` helpers |
| G1-f | No export or import of `T_TIER_NAME`, `tTierLabel`, `tierOfRating`, `sectionRanks`, `SectionRank`, `rankName` | — |
| G1-g stars | No export of `MASTER_STARS`, `TECH_MASTER_STARS`; `LEVEL_MAX_STARS` === 3; **AST:** in path.ts, plan.ts, statusLadder.ts and pathMastery.ts there is no numeric literal 4 or 5 in a `return` of a star function, or in a comparison with an identifier matching /stars?/i | — |
| G1-h | The `ItemStatus`, `Rung` and `LadderStep` union types contain no `'almost'` (a type-level check through a .d.ts test); `STATUS_WORD.almost` absent | verdict literals |
| G1-i | No export of `firstTier`, `chordTierForRating`, `CHORD_STEPS`, `EarChordCard` | App.tsx:1533's local `firstTier` |
| G1-j | Migrations dated ≥ 20261220: no `p.rating` / `pr.rating` / `rating_at` select; no `'pp','p','mp','mf','f','ff'` whitelist in a course-levels function | earlier migrations |
| G1-k | The display files (§9.3 render set) import none of `playerTier`, `matrixTierOf`, `priorTier`, `itemTier`, `tierOfNps` | Drills.tsx's tolerance use (not a display file) |
| G1-l T-numbers | **Render:** no text node matches `/\bT[0-8]\b/` in the render set | — |

### 9.2 G2: retired words (`tests/progressModelStrings.test.ts`), string-AST and catalogue

Checked with `stringsOf()` on every src string, both ternary branches and every `{en, he}` side, plus `public/i18n/*.json` keys and values.

| Rule | Forbidden | Scoped by |
|---|---|---|
| G2-a metals | Bronze, Silver, Gold(en), Platinum, Diamond, ארד, כסף (as a tier), זהב, פלטינה, יהלום, as words | allow-list: "Horace Silver" (references.ts:93), content prose naming real things (a closed list in `tests/guards/allow.ts`, each entry with a reason) |
| G2-a2 master | Master, Mastered, Masters, מאסטר, מאסטרו, נשלט / נשלטת / נשלטו, נכבש | "Mastering" (audio mastering, sound.ts:153); `'masters'` as an id |
| G2-b band words | the strings Beginner / Developing / Solid / Advanced / מתחילים / מתפתחים / יציבים / מתקדמים **when they are values of a retired map**: object keys `beginner\|developing\|solid\|advanced` in one object literal, or under `bands` / `section` / `SKILL_LEVELS` | not flagged: the "Start" button "מתחילים" (openers.ts:523, :543, :1024; strings.ts:1304; App.tsx:4380; Drills.tsx:2593; MelodyPuzzle.tsx:65; RoadMap.tsx:56); "Advanced" titles (SettingsScreen.tsx:1479, generate.ts:6409, repertoire.ts:29, courseStart.ts:282–294); "יציב" = steady (Trends.tsx:22, topicsStageC.ts:247) |
| G2-c grade | `/\bGrades?\b/` and `/כית(ה\|ות)\s*\d/`, `דיפלומה`, `Diploma` | `levelHint` tables in levelLabel.ts; `c.grade.*` code identifiers (not strings); "Grade at least one thing" (custom.ts:550, the verb) |
| G2-d XP level | the old `levelN` / `levelUp` / `levelXp` keys | — |
| G2-e degree | "Your ear's degree", "הדרגה של האוזן", "הדרגה ב", "{0} points to {1}", "נקודות ל־"; **any `דרגה` / `דרגות` / `הדרגה` in `src/ui/**`, strings.ts, *Text.ts or badges.ts outside the scale-degree allow-list** (the glossary terms, `whichDegree`, `recReview`, `degrees`, drone strings, Flight.tsx:204–206, MelodyPuzzle.tsx:63, Diagnostics.tsx:168, Drills.tsx:232) | content/ and topics files are music prose, allowed |
| G2-f rank | Rank, Ranked, Unranked, "Rank up", "New rank", "Top rank", "answers to rank", "rank today", דירוג (any form), "ללא דירוג" | `rank` as an identifier or a CSS class (not strings) |
| G2-g rating words | Rating, "Overall level", "רמה כללית", "Ear Index", "מדד האוזן" | — |
| G2-h almost | "Almost" / "כמעט" outside the 6 verdict keys (allow-list) | TakeReview.tsx:33, Drills.tsx:3183, :3196 verdicts |
| G2-i area names | (1) **In he:** a string equal to a Hebrew v7 or retired area name (טכניקה, מגע, זמן, הרמוניה, ליווי, אלתור, משמיעה, קריאה, קריאה מהדף, רפרטואר, זמן וגרוב, קווים והרמוניה, רודימנטים, תיאום, גרובים, מעברים וצורה, גובה, מנגינה, קצב, תיאוריה, דינמיקה, ריתם וגרוב, זיכרון, ביטוי, שמיעה, נשימה, צבע, שירים, ג׳אז, סגנונות ומשקלים, קריאה ואוזן, תיאוריה כתובה) **in a progress-screen file** (§9.3 render-set files) in **any** AST context, ternary branches included. (2) **Catalogues:** in de / es / fr / it / pt.json, the axis-only keys ("Sight-reading", "By ear", "Time & groove", "Chord-melody", "Comping", "Grooves", "Lines & harmony", "Range & agility", "Fills & form", "Harmony & voicings", "Solo piano", "Rudiments", "Coordination") are absent or map to themselves; no catalogue value equals a Hebrew area name | navigation, kind, channel, measure and topic labels carrying `data-nav` / `data-kind` / `data-channel` / `data-measure` / `data-topic` in their file (§2.7.1), checked by the attribute on the same JSX element |
| G2-j staleness | after an in-memory `i18n-extract`, no catalogue key matches G2-a…g | — |

### 9.3 G3: one level-label source (`tests/levelLabelSource.test.ts`)

**Render set** (he and en, fixture learner, instrument and Ear):
- Overview, AreaProgressCard, SkillMap (instrument and Ear), ProgressOverTime (instrument, Ear, read-only);
- CourseLevelsRow, CourseFriends, the friend card, Compare;
- Path, Today cards, Recap, SessionEnd, LevelUp, the badge shelf, Insights, PracticeDiary;
- the Drills hub family card, PracticeKeys, Tools;
- Encore (library, Challenge), a game result card, TierChips, GameBoard, GrooveOff, Tournament;
- the level-test results, the teacher student page (TV fixtures).

**Rules:**
1. Any text node matching `/\b(Levels?|Stages?)\s*\d/`, `/(רמה|שלב)\s*\d/`, "First steps" or "צעדים ראשונים" must sit inside a `[data-level]` or `[data-stage]` element produced by `LevelName` / `LevelMark` / `StageName`. Its text equals `levelLabel` / `stageLabel` for the attribute's value.
2. **Static (G7, §9.7):** the words live only in levelLabel.ts.

### 9.4 G4: no pp–ff outside Touch and notation (`tests/noDynOutsideTouch.test.ts`)

- **CSS:** no `.dyn` selector in any stylesheet; `dn-dyn` (notation) is allowed (R3: tiers.css is games CSS).
- **Static:** no JSX child, `aria-label` or `title` holding a string or template matching `/^(pp|p|mp|mf|f|ff)$/` or `/\b(pp|mp|mf|ff)\b/`, except in Touch drill renderers (the touch-goal view in Drills.tsx, DrillCreator.tsx's dynamics field) and DrumViews.tsx.
- **Render:** in the render set, no text node `/^(pp|p|mp|mf|f|ff)$/` and no `/\b(pp|mp|mf|ff)\b/` outside `[data-touch]` / `[data-notation]`. Those attributes are **added in phase 5** to the Touch renderers and DrumViews (they do not exist yet).

### 9.5 G5: model rules (`tests/progressModel.test.ts`)

- The §2.3 examples, including guitar N 8 → 7 (no rise without evidence).
- `courseHW` never drops; the fallback writes nothing.
- Voice cap 7; the radar value below the rim; bars ≤ 92 %.
- **R7:** after the epoch, a Stage B rank rising from 2 to 3 under a shown Level 4 writes no `LevelUp`, gives no XP and no Momentum, and fires no moment.
- **D5:** a Level 0 area level-up gives no moment and no XP.
- **M9:** one area level-up that lifts the course counts 1 in Momentum.

### 9.6 G6: area names (`tests/axisLabelSource.test.ts`)

- **Static:** only ui/AxisName.tsx imports the axis table's `name` field. No `.name[lang]`, `.name.he` or `.name.en` read on `COURSE_SECTIONS`, `EAR_AREAS`, `AREA_NAME` or `RADAR_FAMILIES`; those tables are gone (G1).
- **Render (he, en, de, ja), render set:**
  - every v7 English axis name sits in `[data-axis][translate="no"]`;
  - in he, **no text node equals a Hebrew area name** (the G2-i list) outside elements with `data-nav` / `data-kind` / `data-channel` / `data-measure` / `data-topic`;
  - in de, "Time", "Harmony & voicings" and "Sight-reading" render in English through `AxisName`;
  - in ja, a local first line plus English.

### 9.7 G7: "Level" / "Stage" words only in levelLabel.ts (`tests/levelWords.test.ts`)

`stringsOf()` over all of src, both languages. A string matching any of the following fails unless the file is `src/engine/levelLabel.ts`, or the string is on the Appendix S.1 allow-list (each entry: file, exact string, reason):
- `/\bLevels?\b/`;
- `/\blevels?\s+(\d|\{|of\b|by level|up\b|deeper\b)/`;
- `/\b(your|my|the same|one) level\b/i`;
- `/\blevel tempo\b/`;
- `/(^|[^א-ת])ה?רמ(ה|ות|ת|תכם)(?=[^א-ת]|$)/`;
- `/(^|[^א-ת])שלב(ים)?\s*\d/`.

**Fixture positives:** every R1 site. **Negatives:** the allow-list.

### 9.8 G8: Ear credit and the moved steps (`tests/earCredit.test.ts`)

| Rule | Check |
|---|---|
| G8-a | For every family in `catalog()` + `guitarCatalog()` and one drill per level: `earTagsOf(drill, 'page-known', false)` writes **no** skill in `EAR_COURSE_SKILLS`. For `'ear-fresh'` / `'page-sight'` novel takes, only the §3A.2 rows 2–4 and 6 families write one, at the row's weight. **No technique family (row 7) and no harmony family (row 5) ever writes an Ear skill** |
| G8-b | `subEvidence` over events with `ch` = `ear-known`, `page-known`, `unaided`, or a non-novel `ear-fresh` builds no non-primary sub-evidence. A novel `ear-fresh` event does |
| G8-c | A `played` / derivable take (AUDIT-FRESH-ITEMS R1) adds no readiness trial and no ✓ |
| G8-d | `stepCatalogue()` for Ear contains none of `fret-chords:6`, `fret-chords:7`, `fret-scales:5`, `string-notes:1…4`. The Guitar catalogue contains all of them; Bass contains `fret-scales:5` and `string-notes:1…4`; `key-notes:1…3` is in Ear |
| G8-e | A learner with ✓ on a moved step keeps it in the new course; the Ear units are rebuilt without it; a sealed unit stays sealed |
| G8-f | `CONCEPTS`: ✓ on one member ✓s all of them; their answers count once as Ear trials (Ear-MAP-3: every entry has a reviewer and a date) |
| G8-g | First Ear open: a pianist with ≥ 20 fresh `k-ear` trials on ≥ 3 days at T3 is offered a Level 3 round (capped at the piano area level + 1). No Ear level exists before the round. Passing gives levels 0–3 |
| G8-h | A non-`*-ear` drill take changes no Ear course skill, no Ear Index and no Ear frontier (H2 §1.14); a `k-ear` fresh take does |

### 9.9 Content gates

Ear-MAP-1 (`EAR_TIER` basis), Ear-MAP-2 (≥ 2 topics per tier, or grouped and listed), Ear-MAP-3 (`CONCEPTS` entries).

---

## 10. Migration

### 10.1 Local (no users, so no notices)

1. **Instruments.**
   - Stage A records from `passLog` (SM M1–M4).
   - `shownHW` is seeded with the Stage A rank.
   - `provisional` = true for the warm basis (expanded row only; A-SM-7).
2. **The Stage B epoch.**
   - `stageAPointFrozen` = the Stage A rank at the epoch.
   - Shown = max(`shownHW`, Stage B rank).
   - The provisional mark stays until Stage B ≥ the frozen point.
   - A correction lowers `placedTier` only.
   - A Stage B rise below the shown level is not a level-up (§2.8).
3. **Ear.**
   - Legacy events lack a `cold` flag and a channel; the first trial per skill / contrast per local day stands in for a cold trial.
   - **Legacy drill events are refolded without their non-row-2–4/6 Ear tags** (§3A.1), and the moved steps' events without Ear skills.
   - The highest ready tier per area becomes `basis: 'legacy'`, provisional; the next round confirms it.
   - The old Ear placement becomes `placedTier`.
4. **Course:** computed. `courseHW` is seeded from the migrated levels (the first derivation counts as evidence).
5. **Silence:** no `LevelUp`, XP, Momentum or feed post at the first derivation.
6. **Dropped:** `Progress.ranks`, `peaks.overall`, `promotion:<area>:<div>` paid-bonus keys, `Snapshot.level`. The snapshot `almost` alias stays.

### 10.2 Server (dry-run first)

New migration `supabase/migrations/20261220000000_toneturn_progress_model.sql`.

**Baseline census (review round 1, live, read-only):**
- 3 profiles; 1 with `course_levels` (ear mf, guitar pp, voice mp); 2 with a rating;
- 2 league rows, none above tier 1;
- 2 `rank` and 4 `level` activity rows;
- the size check is `pg_column_size(course_levels) <= 512`.

Step 1 re-runs it and must match before step 2.

| Step | SQL intent |
|---|---|
| 1 | Census (as above) |
| 2 | `toneturn_clean_course_levels(p)` v2: `{course: {l?: 0..8, u?: date, a: {axis: AreaRec}}}`. Courses: ear, voice, keys, guitar, bass, drums. Voice ≤ 7. Axis keys `^[a-z]{2,16}$`, ≤ 12. `i` in 0..0.95, `p` 0..8, `v` 1, `u` an ISO date; anything else dropped. The size check becomes `<= 4096` |
| 3 | `update toneturn_profiles set course_levels = '{}' where course_levels::text ~ '"(pp\|p\|mp\|mf\|f\|ff)"'` (expected: 1 row) |
| 4 | `toneturn_league()`: the new-player branch is `t := 1`; it no longer reads `p.rating` |
| 5 | `toneturn_daily_peers` (20261118:213): the ±100 rating window becomes **the Ear course level ±1**, `abs(coalesce((p.course_levels->'ear'->>'l')::int, -9) - my_l) <= 1`, applied only when both sides have an Ear level, else no filter (the daily challenge is an Ear game; `toneturn_daily_results` has no course column). The `band` column is kept as the stage-band key |
| 6 | Delete `toneturn_activity` rows of kind `rank`, and rows of kind `level` whose `payload->>'level'` is not an integer (expected: 2 + 4) |
| 7 | `toneturn_friends()`, `toneturn_room_state`, the tournament list function and `toneturn_my_classes` (as TV replaces it) return `null::int` for `rating` and `rating_provisional` |
| 8 | (phase 7, separate migration) drop `toneturn_profiles.rating`, `rating_provisional`, `rating_peak`, `rating_at` and the RPC `toneturn_report_rating` (20261115:12; cloud/social.ts:185) once no function reads them |

**Dry run.**
1. Steps 1–7 inside `begin; … rollback;`.
2. Check that the census matches and that a v2 round-trip works:
   - `'{"keys":{"l":2,"a":{"technique":{"l":3,"i":0.42}}}}'` keeps its shape;
   - `'{"keys":"mf"}'` → `{}`;
   - a fresh test user gets league tier 1;
   - the 6 activity rows are counted;
   - `toneturn_daily_peers` returns rows for users without an Ear level.
3. Then apply.

### 10.3 Readers

| Reader | Check |
|---|---|
| Friends | v2 `.l` and `.a`; old rows → the update note |
| Compare | `.a` |
| Teacher (TV v7) | `.l` (phases 0–1); `axes` = `AreaRec` keyed `<course>:<axis>` (phase 2); `barHW` max on `i` |
| Leagues | tier 1 for new players |
| Daily board | the Ear level window |
| Feed | numeric `level` only |
| Privacy (stats.ts:882–886) | `'levels'` (default): `course_levels` visible, activity hidden. `'activity'`: both. `'nothing'`: neither |

---

## 11. Build phases

`npx tsc -b` before every commit. Spec-only review rounds before phases B and E.

| Phase | Content | Size | Tests |
|---|---|---|---|
| 0 | levelLabel.ts (`LEVEL_WORDS`), `LevelMark`, axes.ts `axisLabel` + `AxisName`; guards G1–G8 in **report** mode with their fixtures; **extract + translate** the new strings into the 8 catalogues (M12) | M | guard fixtures; levelLabel unit tests |
| 1 | progressModel (`shownHW`, majority + `courseHW` evidence rule, `levelUps`, `AreaRec`) over SM Stage A | M | G5 |
| 2 | Progress screens, SkillMap, Over time (Ear levels), CourseLevels, Profile; delete sectionRank, the rating cards, EarChord, Ear Index, the XP level, `Snapshot.level` | L | G1-d sentinel, G1-l, G3, G6 on these; 320 × 720 shot |
| 3 | Momentum, the league seed, the moment, SessionEnd, Recap, the feed | M | moment tests, XP once across devices |
| 4 | Path ladder, `stepLadder`, the 3-star cap, the seal | M | G1-g, path tests |
| 5 | **Stage words (D1, §6.17, §8.7):** about 60 sites; `GameStageKey` rename in **95 files** (mechanical type rename, no value change); `data-touch` / `data-notation`; `.dyn` → `.stage`; the badge renames and tones (**with the ANALYSIS-BADGES families, so the shelf never shrinks**); `almost` → `near`; "Getting started" (D2); grade titles (§8.10) | **L (~95 + 60 files)** | G2, G4, G7 fail mode; **round-trips:** an old game save with tier 'mf' loads and plays; `submitGameBest` / `gameBoard` (compete.ts) keep 'pp'…'ff' keys; the daily `band` round-trips |
| 6 | Server migration (dry run, then apply); Friends, Compare, Online, Tournament, Classes | M | v2 round-trip; demo rows |
| E | Ear levels (§3) **and §3A**: `EAR_TIER` audit, readiness, round, the leak fixes (`ch` on events, `earTagsOf`, `subEvidence`), `knows`, first Ear open, the seeded level test, the moved steps, `CONCEPTS`, the §3A.7 checklist | L | Ear-MAP-1/2/3, G8, the §3.2 harness targets |
| B | SM Stage B with A-SM-5 / A-SM-7 | M | R7 test (G5) |
| 7 | All guards in fail mode; drop the rating columns and RPC; the UI audit (§12) | S | all |

**The leak fixes (§3A.1) are bug fixes.** They may ship ahead of phase E as phase E0: `ch` on events, `earTagsOf`, `subEvidence`, G8-a/b/c/h.

---

## 12. UI audit (after build)

- **Who:** two independent agents per round. They read this spec and the prototype only.
- **Matrix:** the §9.3 render-set screens, plus Ear first open and the seeded round, × he and en × 320, 390 and 1280 × light and dark. Plus de and ja at 390 light, for area names.

| # | Check |
|---|---|
| U1 | One scale: First steps / Level N (+ hint). No Elo number, T-number or catalogue percentage |
| U2 | No retired word or mark (G2 list), no pp–ff outside Touch / notation, no "Grade", no metal names, no "Mastered" |
| U3 | No full bar below the top; bars ≤ 92 % |
| U4 | Word meanings: Level = skill; Stage = material; Round = inside a run; Place = league; near = item status; Almost = verdict; current form only on detail |
| U5 | Area names: English v7 names in `<bdi>` (he / en / de), ja local + English, no Hebrew area name; nav / kind / channel / measure labels as classified (§2.7.1) |
| U6 | The course level matches the majority rule from the shown areas; "N of M areas" is correct |
| U7 | Effort apart; the friend effort line only with `'activity'` sharing |
| U8 | No discouraging zeros; Level 0 reads "First steps" |
| U9 | `scripts/contrast.mjs` and `scripts/yellow.mjs` pass |
| U10 | Mature design: no emoji or confetti; the moment ≤ 1.2 s |
| U11 | The take screen and the moment fit 320 × 720 |
| U12 | Matches its slide |
| U13 | The badge shelf and the unlock overlay are present and populated (P10) |
| U14 | Ear first open offers "Level N ready" only with carry-over evidence, and never shows a level before a round |

**Pass:**
- Both agents report zero U1–U5, U13 and U14 findings, and zero U3, U8 and U9 findings, on every cell.
- At most 3 minor U10–U12 notes in total.
- Any U1–U5 finding gets a guard fixture before the next round.

---

## 13. Amendment blocks (the other specs are not edited here)

**A-SM (SPEC-SKILL-MAP v7)**
- **A-SM-1 (§2.6; R2-S6, R3-S4):** Ear axes are ranked by §3. The Elo band words and the "current form, not a grade" caption are retired.
- **A-SM-2 (§4.5, §8.1, §8.3, §2.1):** row text uses `levelLabel` wording ("Level 3 · ≈ ABRSM 4", "placed: Level 3"…). Bars are drawn ≤ 92 %. The Sight-reading he definition reads "בשלבים העליונים".
- **A-SM-3 (§1):** one `axisLabel()`, rendered only by `AxisName` with `translate="no"`; no he name field; D10 on every screen in §2.7.
- **A-SM-4 (§4.4):** `areaLevels()` wraps `axisRanks()`; Ear `form-only` is retired.
- **A-SM-5 (§3.8 M5d):** the shown level is max(`shownHW`, `stageAPointFrozen`, Stage B); a correction lowers only `placedTier`.
- **A-SM-6 (§9):** SM-EAR-1…4 are replaced by Ear-MAP-1/2/3, G8 and the §3 tests.
- **A-SM-7 (§4.7):** the Stage A "provisional" mark stays in the expanded row only; `stageAPoint` is frozen at the epoch; level-ups follow `shownHW`.

**A-H2 (SPEC-HOLISTIC-2 v20)**
- **A-H2-1 (§1.10):** course DYN and "friend level = DYN" are retired → the majority rule.
- **A-H2-2:** T-scale names are retired from the UI ("Level N" + hint); "placed: T5" → "Placed: Level 5".
- **A-H2-3 (§1.13):** no Elo on the item page.
- **A-H2-4 (§1.14):** `EAR_COURSE_SKILLS` = the SM §2.6 union (21). `courseElo` is internal. **Also:** drill second tags reach Ear skills only through §3A.2 rows 2–4 and 6 (fresh, novel), which tightens §1.14's `*-ear` whitelist with the channel and novelty conditions.
- **A-H2-5 (§1.5):** readers use `areaLevels` / `courseLevelOf`; the Momentum rating term is removed.
- **A-H2-6 (§1.15):** migration per §10.1.
- **A-H2-7 (§1.6):** the Ear variant of the reading-and-transfer pass test: guess-corrected q, P(q ≥ 0.65) ≥ 0.9, ≥ 20 trials on ≥ 3 days (§3.2).

**A-DA (SPEC-DAILY-ALLOCATION v6):** `lag(a)` reads `areaLevels()` (null = −1), replacing `sectionRanks`; voice and Ear get lag. "rank" in DA means the area level. The workout focus chips use `AxisName`.

**A-TV (SPEC-TEACHER-VIEW v7):** **A-TV-1:**
- `axes` = `AreaRec` (§2.10), keyed `<course>:<axis>`, replacing `area[<course>:<section>]` for levels;
- `axes.level` → `l`, `into` → `i`;
- `barHW` = the max of `i` per (area, level);
- TV's removal of the snapshot `level` (TV minor 7) stands and matches §8.8;
- "Moved up" reads `AreaRec.u`;
- TeacherLoop's assign labels use Stage.

**A-PR (SPEC-PATH-ROLE / A+):** this spec removes `rankHold`, stars 4–5 and the 5★ seal, and places units in level sections. The A+ build (concept line, frozen-unit rebuild) stays with A+.

**A-EI (SPEC-EAR-INTELLIGENCE v2)**
- **A-EI-1:** §4.5's round is §3.3; E3 tunes §3.2.
- **A-EI-2:** owner decision 1 ("the fifth star doesn't require speed") and §4.8 (stars by achieved difficulty) assumed five stars. **P6 (2026-11-29, later, owner) retires stars 4–5.** The substance is kept: speed is never required (`secured` has no `fast` term, §5.1), and achieved difficulty is now the Level. This is applied under P6; no new owner OK is needed.
- **A-EI-3:** §4.6's reliability gate hides the Ear grade hint until test-retest r ≥ 0.8; §4.5's "round when the range is too wide" is the §3.3 refresh round.
- **A-EI-4:** §6's shared skill graph and "the coach asks an ear question" stay. Instrument evidence reaches Ear only through §3A.

**A-EO (ANALYSIS-EAR-COURSE-OVERLAP):** owner-approved model A is specified in §3A. Its §5 table is normative here.

---

## 14. Owner questions

None. P10–P14 were decided on 2026-11-29. Everything else is a UI or measurement detail decided here (§0.2).

---

## Appendix S. Scans behind the inventory (re-run on HEAD 9285313b)

The scripts live in the session scratchpad (`scan.py`; outputs `lv3.txt`, `gr.txt`, `heax.txt`). Phase 0 turns each one into its guard (G7, G2, G2-i / G6), so the lists below are re-derived on every CI run.

| Scan | Pattern (string literals, comments excluded) | Raw hits | Classified in |
|---|---|---|---|
| S.1 Level words | Level/level noun forms, רמה / רמות / רמת | 218 in 85 files | §8.7 a–f, §6.17 |
| S.2 Grade, metal, Master, rank, degree | Grade(s), כיתה N, metals, Master*, נשלט, rank, דירוג, דרגה, Diploma | 544 (most are scale-degree "דרגה" in content, allowed) | §8.10, §8.8, G2-e allow-list |
| S.3 Hebrew area-name literals | the G2-i list | 190 | §2.7.1, §8.6 |
| S.4 pp–ff renders | `className="dyn"`, pp–ff literals, `.dyn` CSS | 33 render sites + 4 CSS | v1 §8.2, §8.9 |
| S.5 Elo reads in ui | `ratingsOf(`, `.r` on Ratings, `foldFromMemo` | ~40 | §2.6 internal list, §8.8 |

**The S.1 allow-list (initial):**
- firstSteps.ts:79 "wrist level";
- the Hebrew "lifting" forms (familyBass.ts:294, firstStepsMore.ts:242, mini/path.ts:1163, soloPiano.ts:199, pedal.ts:58, keyMoves.ts:205, keyMoveDrills.ts:76, voiceCourseText.ts:149, badges.ts:658);
- heads.ts:236 (a book title in a comment string).

Every addition needs a reason and a reviewer.
