# Progress model: one skill scale, effort apart, the Path as a level ladder (v1, 2026-11-29)

**Status.** v1, for an independent spec-only review round (memory: independent-review-before-release, spec-review-until-clean). Write-only: no code was changed.

**Verified against** HEAD `232b3270` (branch `redesign-v2`, 0.150.1). Every `file:line` below was re-read on that HEAD. Line numbers drift, so the symbol is always given as well.

**Visual reference (owner-approved 2026-11-29).** `docs/prototypes/progress-model.html` (untracked), an 8-slide viewer. Every screen section in §6 names the slide it follows:

| Slide | Content |
|---|---|
| 1 | Board: three questions, one scale each (Level / Effort / Path), and feedback after every take |
| 2 | Progress screen, piano course: course level hero, per-area rows, the Effort card |
| 3 | Path as a ladder of levels, with "Here:" markers per area |
| 4 | Skill map: rings = Levels 0–8, the rim = Level 8, a dashed course-level ring |
| 5 | End of a take: three verdicts, one diagnostic line, the tempo ladder |
| 6 | The level-up moment |
| 7 | The same student as a friend or teacher sees them |
| 8 | Board: what leaves |

**Inputs.**
- The 2026-11-29 progress audit: 8 overlapping "how good am I" scales.
- The owner decisions in §0.
- SPEC-HOLISTIC-2 v20 (H2): §1.1, §1.3, §1.7, §1.10, §1.13–§1.15.
- SPEC-SKILL-MAP v7 (SM): §1, §2, §3.8, §4.1–§4.8, §8.
- SPEC-DAILY-ALLOCATION v5 (DA): §3.2.
- docs/ANALYSIS-PATH-ROLE.md: model A+ (approved).
- SPEC-EAR-INTELLIGENCE.he.md v2 (EI): §4 and the owner decisions in §9.
- docs/RESEARCH-TOP-TIERS.md v13 (RT): §1.2 grade → T, §2, §4, §6.
- docs/research/AUDIT-6-LEVELS-EAR-JAZZ-VOICE.md (A6): the syllabus rows behind the Ear tiers.
- SPEC-TEACHER-VIEW v6 (TV, working tree): it already depends on this spec for `course_levels` and `axes`.

---

## 0. Owner decisions (2026-11-29, binding)

| # | Decision | Where |
|---|---|---|
| P1 | **Skill has one scale: Level 0–8 per skill-map area** (the T tiers). Level 0 is "First steps" / "צעדים ראשונים"; then "Level 1" … "Level 8" / "רמה 1" … "רמה 8". A small grade-equivalent hint per instrument, following RT §1.2 (§2.4). No "Grade" / "כיתה" names. A level rises by the H8 rule and **never falls**. Current form appears only on detail screens, small | §1, §2 |
| P2 | **Course level** = the highest level that a **strict majority** of the course's counted areas have reached. Example: 7 of 8 areas at Level ≥ 2 gives Level 2; Level 3 needs 5 of 8. It is not a separate rating. Friends and teachers see it | §2.3 |
| P3 | **Ear gets Level 0–8 too**, by content and a promotion round | §3 |
| P4 | **Elo stays internal** (item difficulty, ear adaptivity, game openings) and is never shown as a level. The Ear rating pollution is fixed with `EAR_COURSE_SKILLS` | §2.6 |
| P5 | **Effort = XP, streak, league and Momentum only.** League seeding no longer reads rating. Momentum "promotions" means real level-ups. The XP "Level N" is retired, so "רמה" means skill only | §4 |
| P6 | **The Path is a level ladder.** Its sections are Levels 0–8, replacing Beginner…Advanced. Each concept sits in the level it belongs to. A "you are here" marker per area. ✓ = introduced. Technique nodes show item status. Stars 4–5 are retired, and the unit seal no longer needs 5★. This follows A+ (approved): `rankHold` is removed, ✓ comes from evidence, technique nodes are derived | §5 |
| P7 | **Retired displays:** pp–ff as the course level; the band words in all three places; Bronze–Diamond ranks and their +100 XP; "Your ear's degree"; the XP "Level N". The badge shelf keeps its other badges, and per-Level badges replace the rank badges. The item status "almost" becomes "near" / "קרוב". pp–ff stays only in Touch drills. Games, Encore and Groove-off get their own words | §7, §8 |
| P8 | **A level-up moment** in practice feedback | §6.11 |
| P9 | (coordinator, 2026-11-29) **SM D10 is binding on every screen that shows an area name.** Every area name goes through one `axisLabel()`. v7 names everywhere | §2.7, §9.6 |

---

## 1. Definitions

One question, one scale. Nothing on a screen answers two of these questions, and no scale is converted into another.

| Concept | Question it answers | Scale | Source data | Where it shows | Never means |
|---|---|---|---|---|---|
| **Area level** | How good am I at *this* area? | First steps, Level 1–8 (voice: to 7); a high-water mark that never falls | Instruments: `axisRanks().rank` (SM §4.4): Stage A sticky warm passes, Stage B H8 cold passes plus the guard (H2 §1.7). Ear: passed promotion rounds (§3) | Progress, SkillMap, Path markers, Today, level-up, Friends, teacher, level test (as "placed") | Effort, a rating, a percentage of the catalogue, current form |
| **Course level** | Where does the course as a whole stand? | First steps, Level 1–8 (voice: to 7); course high-water | The area levels, by the majority rule (§2.3) | Progress hero, Profile, Friends, teacher, Community feed | A separate rating; the best area; an average |
| **Placed** | Where do I start? | "Placed: Level N" | Level test or self-report → `placedTier` (H2 §1.3) | A hollow marker on the area row and the radar; level-test results | A level reached |
| **Current form** | How am I playing *lately*? | "Current form: Level N", with a range | The H2 §1.7 posterior; Time every-take and Improvisation block forms (SM §4.6, §5.1); Ear: EI §4.4 range | Detail screens only (the expanded area row, the item page), in small text | The level; it never moves the level |
| **Grade hint** | What is that in exam terms? | "≈ ABRSM 5", "≈ RSL 4" (§2.4) | Board table per course (RT §1.2) | Beside a level, small; the level-up line | A grade, an exam result, a certificate |
| **Item status** | Where is this one exercise? | new · learning · **near** · closed (+ 12 keys · in my language · in the fingers) | `itemStatus` (itemStatus.ts:16), `statusLadder.ts` | Path technique nodes, matrix, item page, Practice | A level; a take verdict |
| **Take verdict** | How did this take go? | clean · almost · not yet | the analysers' `verdict` (e.g. diagnose/gate.ts:42) | End of a take (slide 5) | An item status |
| **Path ✓** | Has this concept been introduced? | ✓ or not | A lesson result, ✓ by evidence, test-out (A+ §6) | Path concept nodes | Mastery; a level |
| **XP** | Am I putting in the work? | points | `xp` results, bonuses | Effort card, Recap, league | Skill; there is no "XP level" |
| **Streak** | Am I showing up? | days | streak.ts | Effort card, Today | Skill |
| **League** | How does my week compare? | chord tones Root, 3, 5, ♭7, 9, ♯11, 13 (league.ts:23–31), place in a group | weekly XP, server `toneturn_league()` | Leagues, Effort card | Skill; it is never seeded from a rating (§4.2) |
| **Momentum** | Is my practice paying off this week? | ring to the week's goal | `WeekGains` (momentum.ts:16–25) | SessionEnd, Effort card | A level; "promotions" counts real level-ups only (§4.3) |
| **Repertoire** | What do I know and keep up? | "N tunes, hardest Level 4" | SM §7 | Progress, Profile | A level |
| **Game stage** | How far am I in this game? | "Stage 1" … "Stage 6" | `gameTiers.ts` (internal keys unchanged, §7.3) | Game screens, game boards, duels | A level |
| **Encore phrase stage** | How far is this phrase? | Sketch · Home key · 3 keys · 6 keys · 12 keys · In your vocabulary | `encore/phrase.ts` (§7.4) | Encore | A level |
| **Touch dynamics** | How loud is this note meant to be? | pp p mp mf f ff | `drills/touch.ts` | Touch drills only | Anything about skill |
| **Elo** (internal) | How hard should the next item be? | rating ≈ 600–1600 | `rating.ts` | **Nowhere** | Anything on a screen |

### 1.1 One word, one meaning

| Word | en | he | Only meaning | Retired meanings |
|---|---|---|---|---|
| Level | Level | רמה | the skill level 0–8 | XP "Level N", "Overall level" (an Elo number), game levels, Groove-off "level", Rush/Flight "Level up!" |
| Stage | Stage | שלב | game, Groove-off, duel and Encore progress | — |
| Place | Place | מקום | position in a league or a board | "Rank", "#r" rank text |
| Degree | degree | דרגה | the **scale degree** (music) only | Bronze–Master "דרגה", "הדרגה ב<course>" (Stats.tsx:381–383), "Your ear's degree", SM's "בדרגה הזאת" (tier) |
| near | near | קרוב | item status between learning and closed | — |
| almost | Almost | כמעט | the take verdict | item status "Almost" (itemStatus.ts:33) |
| Master | — | — | not used as a level or badge word | rank "Master", skill badge "Master", "Mastered" path state, "Hall of Fame: Master in any area" |
| Grade | only inside a board name in the hint | — | — | T_TIER_NAME "Grade 1"…"Diploma" (tiers.ts:17–27) as level names |

---

## 2. Data model and algorithms

### 2.1 Modules

| Module | New / changed | Holds |
|---|---|---|
| `src/engine/axes.ts` | new (SM phase 1) | the v7 axes per course, `AXIS_ALIAS`, `LEVEL_HOME`, **`axisLabel()`** (§2.7) |
| `src/engine/axisRank.ts` | new (SM phase 2b) | `axisRanks()` (SM §4.4) |
| `src/engine/progressModel.ts` | **new (this spec)** | `areaLevels()`, `courseLevel()`, `levelUps()`, `LevelState`, the hint tables, `courseTop()` |
| `src/engine/levelLabel.ts` | **new (this spec)** | `levelLabel()`, `levelHint()`: **the only source of level wording** (§2.5) |
| `src/engine/earLevel.ts` | **new (this spec)** | `EAR_TIER` and its audit gate, `earReadiness()`, `promotionRound()`, `earAreaLevels()` (§3) |
| `src/ui/LevelMark.tsx` | new | the Paper numeral disc of slides 2, 6 and 7 (`levelMark()` in the prototype) |
| `src/ui/LevelUp.tsx` | new | the level-up moment (§6.11), replacing the rank part of `BadgeUnlock.tsx` |
| `src/ui/AxisName.tsx` | new | the one React renderer of an area name (§2.7) |

### 2.2 Area level

```ts
// src/engine/progressModel.ts
export interface AreaLevel {
  course: CourseId;
  area: string;                // SM v7 axis id ('technique', 'touch', … ; Ear 'melody' …)
  level: number | null;        // 0..top, the high-water; null = no level yet
  top: number;                 // courseTop(course): 8, voice 7
  status: AxisStatus | 'ear-ready' | 'ear-round';   // SM §4.4 statuses, plus the Ear states (§3.5)
  placed: number | null;       // placedTier, shown hollow while level < placed
  provisional: boolean;        // §2.8: a migrated level not yet confirmed by Stage B / a round
  bar: { next: number; have: number; need: number; into: number; missing: string[] } | null;  // to level + 1
  counted: boolean;            // counts toward the course level (§2.3)
  basis: 'warm' | 'cold' | 'ear-round' | 'legacy';
}
export function areaLevels(inp: AreaLevelInput): AreaLevel[];
```

**Instrument areas** (piano, guitar, bass, drums, voice) read SM §4.4:
- `level = axisRanks(inp).rank`, capped at `courseTop(course)`. Stage A ranks from the sticky warm pass records (SM §4.3); Stage B ranks by H8 with the tier guard, read from the cold records (H2 §1.7, SM §4.7).
- The high-water is `rankHW` in the `ax:<course>:store` row (SM §4.8). **It never falls** (P1, H2 §1.1).
- **Technique** is the 2nd-best sub-area, as SM §4.3 and H2 §1.10 define.
- `bar` is SM §4.5's bar to next. `into` ≤ 0.95. It is drawn at most **92 %** wide (slide 2: `barW` clamps to 4–92 %), and it never moves backward (`barHW`).
- At `top` the bar may be full (`barMayBeFull`, tiers.ts:35). This is the only full bar (memory: promotion-not-full-bars).

**Ear areas** read §3.

**Areas with no level** (`level = null`) show their status line (SM §8.3): "Not started yet · plays in: …", "Started · first exercise in progress", or "Not measured …". They never show "0" or "Level 0" (memory: no-discouraging-zeros). Level 0, "First steps", is a level earned like any other: by passes at T0.

### 2.3 Course level (the majority rule)

**Counted areas.** The course's v7 axes (SM §2.1–§2.6), minus:
- Repertoire (no rank, SM §7);
- an axis whose status is `not-measured` for this learner (Touch over the mic; voice areas without a mic);
- `opens-later` (Chord-melody before it opens, SM §4.5);
- a gated Improvisation (SM §2.6 gate: hidden without an improvising style or a scored take).

Let `N` = the number of counted areas, and `lv(a)` = the area level, or −1 when it is null.

**Rule.** The course level is the largest `L` in 0…top such that `#{a : lv(a) ≥ L} > N / 2`, a **strict** majority.
- **Even counts:** a strict majority of 8 is 5, of 6 is 4, of 4 is 3, of 2 is 2.
- **Odd counts:** of 9 it is 5, of 7 it is 4, of 5 it is 3.
- Ties cannot occur: a strict majority is a count, not a middle value.

**No majority at any L ≥ 0.** If at least one counted area has a level, or the course has any measured take, the course shows **First steps**. Otherwise it is not measured yet: "Your course level appears after your first exercises" / "רמת הקורס תופיע אחרי התרגילים הראשונים". The value is never "none" after real practice.

**It never falls.** The course stores `courseHW` in `ax:<course>:store` (merge: max). The shown value is max(`courseHW`, the rule's value). This matters when `N` grows: Chord-melody opens, a mic is connected, or Improvisation is shown. Then the majority threshold rises, and without the high-water the course level could drop.

**Bar to the next course level.** `need = ⌊N / 2⌋ + 1`, and `have = #{a : lv(a) ≥ L + 1}`. Copy: "To Level 3: 3 of the 5 areas needed are there" / "לרמה 3: ‏3 מתוך 5 התחומים הדרושים כבר שם". The bar is have / need ≤ 0.92 drawn, never full below top. This tightens slide 2's "3 of 5 areas already there", which could read as 3 of the course's 5 areas.

**Examples** (slide 2, slide 7; piano areas shown in the prototype: 8):

| Area levels | N | Need | Course level |
|---|---|---|---|
| 3 3 3 2 2 2 2 1 | 8 | 5 | **2**: ≥ 2 holds 7 > 4; ≥ 3 holds 3, not > 4 |
| 3 3 3 3 3 2 2 1 | 8 | 5 | **3** |
| 4 4 0 0 null null | 6 | 4 | **0** (First steps): ≥ 0 holds 4 > 3; ≥ 1 holds 2 |
| 5 5 5 4 4 3 3 3 2 (piano with Solo piano: 9 axes) | 9 | 5 | **4**: ≥ 4 holds 5 > 4.5 |

The prototype shows 8 piano areas for illustration. SM v7 piano has 9 counted axes once Solo piano is played, and `N` is always the learner's own count.

**Voice is capped at T7** (RT Q11, `courseTopTier`, tiers.ts:33): `top = 7` for every voice area and for the voice course level. The voice ladder, radar and bar end at Level 7, and its bar may be full only there. Voice never shows "Level 8".

### 2.4 The grade-equivalent hint

The hint uses RT §1.2 step 2, the same table for every board: Level 1 ≈ grade 1, Level 2 ≈ 2–3, Level 3 ≈ 4, Level 4 ≈ 5, Level 5 ≈ 6, Level 6 ≈ 7, Level 7 ≈ 8, Level 8 = diploma or beyond. Level 0 (First steps) shows **no hint**. The prototype's `ABRSM_OF[0] = 'Debut'` is dropped: Debut is an RSL / Trinity name, and the first steps need no exam anchor.

| Course | Board (RT §0, §1.2) | L1 | L2 | L3 | L4 | L5 | L6 | L7 | L8 |
|---|---|---|---|---|---|---|---|---|---|
| Piano | ABRSM | ≈ ABRSM 1 | ≈ ABRSM 2–3 | ≈ ABRSM 4 | ≈ ABRSM 5 | ≈ ABRSM 6 | ≈ ABRSM 7 | ≈ ABRSM 8 | ≈ ABRSM Diploma |
| Guitar | ABRSM (Guitar 2019) | same | same | same | same | same | same | same | ≈ ABRSM Diploma |
| Bass | RSL Bass 2018 | ≈ RSL 1 | ≈ RSL 2–3 | ≈ RSL 4 | ≈ RSL 5 | ≈ RSL 6 | ≈ RSL 7 | ≈ RSL 8 | ≈ RSL 8+ |
| Drums | RSL (RT §6.3) | ≈ RSL 1 | … | | | | | ≈ RSL 8 | ≈ RSL 8+ |
| Voice | RSL Vocals | ≈ RSL 1 | … | | | | | ≈ RSL 8 (top) | — |
| Ear | ABRSM aural tests | ≈ ABRSM 1 aural | … | | | | | ≈ ABRSM 8 aural | ≈ ABRSM 8+ aural |

- Bass, drums and Ear have no diploma tier on their board, so L8 reads "8+" (RT §2.3 marks the bass T8 as beyond RSL).
- **Ear wording (EI owner decision 2):** until the linking study, an Ear hint claims content, not a grade. The detail line reads "Covers the aural content of ABRSM 5; not an exam result" / "מכסה את תוכן השמיעה של ABRSM 5; לא תוצאת מבחן".
- **All hints** carry the tooltip and info-sheet line "A rough guide, not a grade or exam result" / "הערכה גסה, לא ציון ולא תוצאת מבחן".
- The hint string is LTR inside `<bdi dir="ltr">` in every locale, as in the prototype's `N()`.

### 2.5 `levelLabel()`: the one source of level wording

```ts
// src/engine/levelLabel.ts
export function levelLabel(level: number, lang: UiLocale, o?: { course?: CourseId; hint?: boolean; short?: boolean }):
  { name: string; short: string; hint?: string; aria: string };
//   0 → { name: 'First steps' | 'צעדים ראשונים', short: 'First steps', … }
//   n → { name: 'Level n' | 'רמה n', short: 'L n' (en) | 'רמה n' (he), hint: '≈ ABRSM 5' when o.course and o.hint }
export function levelHint(course: CourseId, level: number): string | null;   // §2.4
export function placedLabel(level: number, lang: UiLocale): string;           // "Placed: Level 3" / "שיבוץ: רמה 3"
export function formLabel(level: number | null, lang: UiLocale): string;      // "Current form: Level 2" / "הכושר הנוכחי: רמה 2"
export const LEVEL_WORDS = { /* the en / he strings below, the only copies */ } as const;
```

- Every screen that shows a level, a placed level, a current form or a hint imports from this module (guard G3, §9.3).
- Translated locales get the text through the screen-side translator: "Level {0}" is already in the catalogues (de.json: "Stufe {0}"), and its meaning becomes the skill level.
- `T_TIER_NAME` and `tTierLabel` (tiers.ts:17, :54) are deleted (§8).

### 2.6 Elo stays internal; `EAR_COURSE_SKILLS`

- `courseRating` (courseSocial.ts:124) becomes **`courseElo(course, ratings)`** in `rating.ts`. It is exported only for the game openings (`gameTiers.ts:1151`, `:1365`) and the Ear adaptivity. Guard G1 forbids importing it from `src/ui/`.
- **The pollution fix (H2 §1.14):** `courseElo('ear')` reads only `EAR_COURSE_SKILLS`, never `overallRating`. `EAR_COURSE_SKILLS` = the union of the SM §2.6 Ear axes' skills:
  - degrees, intervals, pitch, dictation, sequences, transpose, expression;
  - chords, cadences, modes;
  - rhythm-dictation, timing, tempo, meter, rhythm;
  - notes, sight, rhythm-reading;
  - theory, form;
  - improv.

  That is 21 skills. It **excludes** absolute, instrument, timbre, singing, technique and agility.
  - It is H2 §1.14's list (`EAR_SKILLS` rating.ts:369 + theory, notes, rhythm-reading, transpose) plus sight, expression and improv, which SM §2.6 maps to Ear axes. Amendment A-H2-4.
- `overallRating` (rating.ts:301), `overallHistory`, `earIndex`, `earIndexHistory` (rating.ts:375, :394), `peakOf`, `ratingChange` / `bandsReached` (rating.ts:342–364) and the `peaks.overall` store lose every UI reader (§8.1).
  - `overallRating` may stay as an internal helper only while a non-UI reader needs it. Today that is `stats.ts:203`, `:356` and `achievements.ts:104`, all retired here, so it is deleted.
- `band()` (rating.ts:233) is renamed **`eloBand()`**. It keeps its two internal readers (adaptive.ts:315 puzzle band, recommend.ts:28) and is never imported by `src/ui/`. `t.bands` (strings.ts:163, :1097) is deleted.
- The instrument Elo (H2 §1.13) keeps feeding item difficulty only. The item page shows **no** Elo number: its "practice form" is a tempo trend in ♩ (amendment A-H2-3).
- **The server profile `rating`:** `reportRating` (App.tsx:530–540, cloud/social.ts:182) stops. The columns are kept until the cleanup migration, and every function returns null for them (§5.4 of the migration, §2.9).

### 2.7 Area names: `axisLabel()` (SM D10, binding on every screen)

```ts
// src/engine/axes.ts — the one source of area names
export function axisLabel(course: CourseId, axis: string, loc: UiLocale): { main: string; sub?: string; def: string; isolate: boolean; id: string };
// src/ui/AxisName.tsx — the one renderer
export function AxisName({ course, axis, lang, withDef }: …): JSX.Element;
//  → <bdi dir="ltr" lang="en" translate="no" data-axis="<course>:<axis>">Sight-reading</bdi>
//    ja / ko / zh: <span data-axis=…><span>{local}</span><small><bdi lang="en" translate="no">Sight-reading</bdi></small></span>
```

| Rule | Behaviour |
|---|---|
| en, he, es, pt-BR, fr, de, it | The English v7 name, inside `<bdi dir="ltr" lang="en" translate="no">` |
| ja, ko, zh | The local name with the English name as a small second line, all or none per locale (SM §1, SM-LBL-2) |
| `translate="no"` | Required. The screen-side translator skips it (jsx-runtime.ts:19). Without it the catalogues would translate "Time", "Pitch", "Harmony" and "Technique", because those keys are shared with other texts (de.json maps "Technique" → "Technik", "Time" → "Zeit") |
| Definitions (`def`) | Translated; Latin runs inside `<bdi>` (SM §1) |
| No Hebrew names | The axis table holds **no `he` name field**: only `name` (English), `localName` (ja / ko / zh) and `def`. A Hebrew area name cannot be rendered because it does not exist |
| Where | Every area name on every screen: Progress (Stats, AreaProgress, ProgressOverTime chart legends, CourseLevels), SkillMap (radar labels, rows), Path "Here:" markers, Today cards, Recap and SessionEnd, the level-up moment, Friends / Compare, Profile, the teacher view, the level-test headers, the monthly challenge, Community feed lines, `aria-label`s |
| Replaces | `areaLabel` (Stats.tsx:285), `COURSE_SECTIONS[c][i].name` (courseSections.ts:24–58), `EAR_AREAS[i].name` (snapshot.ts:85–93), `courseAxes` labels (Stats.tsx:441–480), `RADAR_FAMILIES` (Stats.tsx:483–488), `AREA_NAME` (ranks.ts:52) |

**v7 names in use** (SM §2): Technique, Touch, Time, Harmony & voicings, Comping, Solo piano, Improvisation, By ear, Sight-reading, Repertoire (piano); Technique, Time, Harmony & voicings, Comping, Chord-melody, Improvisation, By ear, Sight-reading (guitar); Technique, Time & groove, Lines & harmony, Improvisation, By ear, Sight-reading (bass); Rudiments, Coordination, Grooves, Fills & form, By ear, Sight-reading (drums); Pitch, Time, Range & agility, Harmony, Sight-reading, Improvisation (voice); Melody, Harmony, Rhythm, Sight-reading, Theory, Improvisation (Ear).

**Old names leave** (inventory §8.6): "Dynamics" / "דינמיקה" (keys `tone`), "Reading" / "קריאה" (every course), "Rhythm & groove" / "ריתם וגרוב" (guitar), "Styles & meters", "Reading & ear" (drums), "Time & groove" on drums, the Ear radar's "Ear" / "שמיעה", "Memory" / "זיכרון", "Expression" / "ביטוי", "Reading" / "קריאה", the voice radar's "Breath", "Shape", "Songs", "Jazz", every Hebrew section name in `COURSE_SECTIONS`, and the `RADAR_FAMILIES` short names.

### 2.8 Level-up events

```ts
export interface LevelUp { id: string; course: CourseId; area: string | '*course'; from: number | null; to: number; at: string; basis: AreaLevel['basis']; rests: { exerciseId: string; key?: number; bpm?: number; keys?: number }[] }
export function levelUps(before: LevelState, after: LevelState, now: string): LevelUp[];
```

- A level-up is a rise of `rankHW` (instrument area), a passed promotion round (Ear area), or a rise of `courseHW` (`area: '*course'`).
- **Not level-ups:**
  - a change of `placedTier`;
  - Stage B confirming a provisional level;
  - the migration's first derivation, which is silent (§10.1).
- `rests` lists up to 3 passes the new level rests on (H2 §1.1: "T4: 3 exercises, in C, F and B♭"). They feed the moment's three facts (slide 6).
- Stored in `ax:<course>:log:level` (union by `id`, the SM §4.8 merge). `id` = `<course>:<area>:<to>`, so a level-up is counted once per area and level, on every device.

### 2.9 Synced storage summary

| Row (SM §4.8 carrier) | New fields | Merge |
|---|---|---|
| `ax:<course>:store` | `courseHW`, `migratedAt`, `provisional` (per area) | `courseHW`: max; `provisional`: true only while no device has confirmed it (AND) |
| `ax:<course>:log:level` | `LevelUp[]` | union by `id` |
| `ax:ear:store` | `earHW` per Ear area, `ready` per Ear area | max |
| `ax:ear:log:round` | promotion-round records `{id, area, tier, at, items, score, passed}` | union by `id` |

No server table changes for these rows (SM §4.8: the drill-item table stores any JSON up to 32 KB). The server changes are only `course_levels` and the league / board functions (§10.2).

---

## 3. Ear levels: content tiers and the promotion round

### 3.1 Model

- **Content tier.** Every Ear topic level (path step) gets a content tier from a new audited table, `EAR_TIER: Record<'<topic>:<level>', TierEntry>`. It uses SM §4.1's `TierEntry`, with `basis` ∈ {`syllabus:<ref>`, `anchor:<id>`, `owner:<decisionId>`} and a reviewer and date. It is gated by the same referential CI test as SM-MAP-4 (Ear-MAP-1, §9.7).
  - The catalogue rating may be stored only as `proposal` (grade = ⌊(r − 700) / 90⌋ → T, RT §1.2 step 3). It is never the basis.
  - **Ratings never re-tier.**
- **Area.** A topic's skill maps to its SM §2.6 axis.
- **Level.** The highest tier `t` with a **passed promotion round** in that area. It never falls (P1). It is shown as First steps / Level N with the Ear hint (§2.4).
- **Placement.** The Ear level test sets `placedTier` per Ear area (entry only), shown hollow as "Placed: Level N".

### 3.2 Readiness (from the accumulated data, EI owner decision 4)

Area `a` is **ready** at tier `t` when all of these hold:
1. **Cold evidence only:** the first 5 trials of a skill / contrast after ≥ 8 h (H2 §1.4 Ear rule; EI's own cold definition governs where it differs).
2. **Breadth:** cold trials on ≥ min(3, available) distinct topics at tier `t`, and ≥ 2 always. Thin tiers group as in H2 §1.7 step 2.
3. **Guess floor (EI §4.2):** each trial's score is corrected to q = (s − 1/k) / (1 − 1/k), floored at 0, where k = the number of choices. Open answers (placing notes, dictation) use k = ∞, so q = the aligned score. Two-choice contrasts count at weight 0.25 (EI §4.2: "moves the level very little").
4. **The test:** the reading-and-transfer pass test of H2 §1.6 over the recency-discounted guess-corrected trials at tier `t` (half-life 10, the day-clustering design effect), with **P(q ≥ 0.6) ≥ 0.9**, at least 20 trials on at least 3 days.
5. **Aids:** a trial taken with an aid (a replay beyond the first, a hint, a scaffold such as a cadence before every question, EI §5.1) counts at weight 0.5.

**Harness before ship.** These numbers are starting values. Phase E (§11) runs them in the EI E3 harness, and they ship only if both targets hold:
- false readiness < 10 % at a true q of 0.45;
- median time to readiness ≤ 21 days at 3 days a week for a learner at q 0.75.

### 3.3 The promotion round (EI §4.5; A+ §6.5: the Ear checkpoint and the round are one mechanism)

| Part | Rule |
|---|---|
| When | Offered at the start of the next Ear session after an area becomes ready. It replaces the unit checkpoint when the area's next level coincides with a unit end (A+). It never interrupts a running block |
| Length | 10 items, about 2–3 minutes, all at tier `t` |
| Mix | ≥ 3 topics of the area at `t` (fewer only if fewer exist), interleaved; ≥ 2 answer modes where the topics have them |
| Freshness | Generated items only (no fixed seeds the learner has met); a fixed item counts only on first exposure (AUDIT-FRESH-ITEMS R3) |
| No aids | One hearing plus one replay; no hints; context as the topic's top scaffold step (EI §5.1) |
| Pass | Mean guess-corrected score ≥ 0.7. For 4-choice items that is a raw ≥ 7.75 / 10, so 8 / 10 |
| Pass → | Area level = `t` (also when lower tiers had no round: a passed round at `t` implies the levels below). A level-up (§2.8) |
| Fail → | No level change, never "failed". The row reads "Level 3 ready · a short check is next" until passed. A new round needs ≥ 1 later day and ≥ 10 more cold trials at `t` |
| Skipped | Stays offered at the next Ear session. Never a miss |
| Copy | Intro: "A short check: 10 questions, about 2 minutes, no hints." / "בדיקה קצרה: 10 שאלות, בערך 2 דקות, בלי רמזים." Pass → the level-up moment. Fail: "Not this time. Keep practising and the check comes back." / "לא הפעם. ממשיכים לתרגל, והבדיקה תחזור." |

### 3.4 Ear content per tier

Rows marked **[S]** come from the syllabus rows in A6 §1.2 (fetched ABRSM aural 2024, RCM 2024, ABRSM Jazz). Rows marked **[A]** are app anchors from the existing catalogue order. They enter `EAR_TIER` with `anchor:` or `owner:` basis at the audit. Topic ids are in the code (checked with grep on HEAD; `song-form` and `interval-cells` are registered only through the Rush game import, A6 X1).

**Mapping used:** ABRSM / RCM grade → T by RT §1.2 step 2 (G1 → T1, G2–3 → T2, G4 → T3, G5 → T4, G6 → T5, G7 → T6, G8 → T7, beyond → T8).

**Melody** (degrees, intervals, pitch, dictation, sequences, transpose, expression)

| Level | Content | Topics (examples) | Basis |
|---|---|---|---|
| 0 | High and low, same or different, the home note | `basics-*`, `key-notes`, `octave` | [A] the taste "High, low and home" (courseStart TASTES.ear.new) |
| 1 | Spot a change in a short phrase and say where | `basics-samediff`, `sight-read` 2 (moved down at the audit: A6 flags a +500 gap) | [S] ABRSM G1 C |
| 2 | Recall a short phrase; 3rds, 4th, 5th, octave, ascending **and descending** | `intervals-all` 1 (+ descending items, the A6 APP-WRONG fix), `staff-dictation` 1 | [S] ABRSM G2–3 B, RCM L1–3 |
| 3 | A melody from memory (4–5 notes); all 12 ascending intervals | `staff-dictation` 2, `figure-out` 1–2, `intervals-all` 2 | [S] ABRSM G4 A |
| 4 | A longer melody from memory; harmonic intervals | `staff-dictation` 3–4, `intervals-all` 3 | [S] ABRSM G5 A, RCM L5–7 |
| 5 | The upper part of a two-part phrase | `two-part` 1–2, `two-voice` 1 | [S] ABRSM G6 A |
| 6 | The lower part of a two-part phrase; descending intervals at speed; compound intervals | `two-part` 3–6, `intervals-all` 4, `compound-intervals` 1–2 | [S] ABRSM G7 A, RCM L10 |
| 7 | The lowest part of a three-part phrase | **content gap** (A6: MISSING). Until built, Level 7 Melody uses grouping (H2 §1.7 step 2) and the row says "Top of the current material (Level 6)" | [S] ABRSM G8 A |
| 8 | Jazz lines and guide-tone lines by ear; a chorus transcribed | `jazz-dictation`, `guide-line`, `jazz-phrase`, `interval-cells` | [A] owner basis (RT §6.1: the top bands need ≥ 3 skills) |

**Harmony** (chords, cadences, modes)

| Level | Content | Topics | Basis |
|---|---|---|---|
| 0 | Major or minor | `triads` 1, `lesson:major-minor` | [A] |
| 1 | Major and minor triads, broken and solid | `chord-read` 1, `triads` 1 | [S] RCM L1 |
| 2 | + diminished and augmented; tonality of a phrase | `triads` 2, `scale-types` 1 | [S] ABRSM G3 D (tonality), RCM L2–3 |
| 3 | Root, 3rd or 5th of a triad; I, IV and V as sounds | `ct-degree` 1 (re-homed from the jazz pack, A6), `function-ear` 1 | [S] RCM L3; [A] |
| 4 | The dominant 7th; I–IV–I and I–V–I | `seventh-chords` 1, `function-ear` 2–3, `grid-dictation` 1 | [S] RCM L5 |
| 5 | Perfect or imperfect cadence; the diminished 7th; I–IV–V, minor i–iv–i | `cadence-types` 1–2, `where-home`, `seventh-chords` 2, `harmonic-dictation` 1 | [S] ABRSM G6 C, RCM L6–7 |
| 6 | Interrupted cadences; modulation to the dominant, subdominant or relative | `cadence-types` 3, `modulation` 1–3 | [S] ABRSM G7 |
| 7 | Plagal in a continuing phrase; naming the cadence chords and inversions; modulations from major and from minor | `cadence-types` 4–5, `harmonic-dictation` 3, `chorale-rn` 3–4, `modulation` 4–5, `modulation-means` | [S] ABRSM G8 |
| 8 | 4- and 5-chord progressions with a cadential 6/4, 1st-inversion 7ths, 9ths; jazz harmony: rootless and upper structures, tritone subs, ii–V chains | `harmonic-dictation` 4–6, `grid-dictation` 3–8, `chromatic-harmony`, `upper-rootless`, `extensions`, `jazz-changes` | [S] RCM L9–L10; [A] owner basis for the jazz rows |

Modes by ear (`scale-types` 2–5, `modes`) have no aural-syllabus line. They enter at the audit with `owner:` basis, proposed at T4–T6.

**Rhythm** (rhythm-dictation, timing, tempo, meter, rhythm memory)

| Level | Content | Topics | Basis |
|---|---|---|---|
| 0 | Keep the beat | `basics-beat` 1, `lesson:basics-beat` | [S] ABRSM Initial A |
| 1 | The pulse with the strong beat; spot a rhythm change | `basics-beat` 2, `rhythm-memory` 1 | [S] ABRSM G1 A |
| 2 | 2, 3 or 4 time; which beat changed | `meter-feel` 1–2, `rhythm-errors` 1 | [S] ABRSM G2–3 A |
| 3 | A rhythm heard and tapped back, and its time named; simple dictation | `rhythm-build`, `time-signatures` 2 (the clap-back is a content gap: A6 MISSING performed) | [S] ABRSM G4 |
| 4 | 3/4 and 6/8 clap-back; tempo changes | `meter-feel` 3, `tempo` 1–2 | [S] RCM L4; [A] |
| 5–7 | Syncopation, mixed and odd meters, two-voice rhythm | `time-signatures` 3, `rhythm-memory` 2+ | [A] owner basis (no aural-syllabus line beyond G6; RT §6.4 logs rhythm T7–8 as backlog) |
| 8 | Polyrhythm (to 7:4), swing feel, micro-timing | the polyrhythm and swing topics | [A] owner basis |

**Sight-reading** (notes, sight, rhythm-reading), using the existing `note-reading` and `key-signatures` ladders (gameTiers.ts:143–160 already order them):

| Level | Content | Basis |
|---|---|---|
| 0–1 | The treble clef; then the bass clef | [A] `note-reading` 1–2 |
| 2 | The grand staff; rhythm reading in simple time | [A] `note-reading` 2, `rhythm-read` |
| 3 | Ledger lines in any clef | [A] `note-reading` 6, 4 |
| 4–5 | Sight-singing 5–6 notes (the `sight` skill) | [S] ABRSM G4–5 B |
| 6 | The alto clef | [A], syllabus check at the audit (ABRSM theory) |
| 7 | The tenor clef | [A], syllabus check at the audit |
| 8 | Transposing instruments | [A] `transposition` 2–3 |

**Theory** (theory, form)

| Level | Content | Basis |
|---|---|---|
| 0–2 | Key signatures up to 2, then 4 sharps or flats; major scales; note values | [A] `key-signatures` 1–2 |
| 3 | Up to 6, major and minor; the relative minor; triads named | [A] `key-signatures` 3, `circle-fifths` 1–2 |
| 4 | Intervals named; texture and structure (binary, ternary, 12-bar) | [S] ABRSM G6 D (texture, structure) for `voice-count` 4, `form` 1–2 |
| 5 | Modes and chord-scales; Roman numerals | [A] `circle-fifths` 3, `chord-scale` 1 |
| 6–7 | Functions, secondary dominants, modulation means, song forms (AABA, rhythm changes) | [A] `theory-facts`, `modulation-means`, `song-form` |
| 8 | Jazz theory: substitutions, the Harris system's terms (owner-verified only, BARRY-HARRIS-THEORY) | [A] owner basis |

The ABRSM theory-grade placements of the alto and tenor clef are public. They are checked at the audit, not put to the owner.

**Improvisation (Ear)**

| Level | Content | Basis |
|---|---|---|
| 1–4 | Call and response, chosen answers | [A] `call-response` 1–3 |
| 5 | Improvise a 4-bar answer | [S] ABRSM Jazz G5 aural (A6 §2.2) |
| 6–8 | Answers over changes (blues, ii–V, rhythm changes) | [A] owner basis, aligned with the SM §4.6 block tiers |

**Needs owner theory check: none.** Every row is either sourced [S] or an app anchor [A] that the audit gate checks. The only owner-basis rows are content placements (the jazz tops, Rhythm 5–8, modes), and those follow the owner's existing order (owner basis in docs/AUDIT-CONTENT-TIERS.md, SM §4.1).

**Content gaps this exposes:**
- Melody T7 (three-part dictation);
- the Rhythm T3 performed clap-back;
- descending intervals at T2.

They go to the Ear content list (EI E4) and are shown as `material-top` until they exist (SM §4.5).

### 3.5 Ear statuses on screen

| State | en | he |
|---|---|---|
| ready | Level 3 ready · a short check is next | רמה 3 מוכנה · בדיקה קצרה בהמשך |
| round offered | A short check for Level 3 · 10 questions | בדיקה קצרה לרמה 3 · 10 שאלות |
| lapsed (no answers in 30 days) | Level 2 · last practised 5 weeks ago | רמה 2 · תרגול אחרון לפני 5 שבועות |
| range (detail only, EI §4.4) | Current form: Level 2–3 | הכושר הנוכחי: רמה 2–3 |

---

## 4. Effort: XP, streak, league, Momentum

### 4.1 XP "Level N" leaves

- `level.ts` (`levelCost`, `LevelInfo`, `levelOf`, lines 4–25) is deleted.
- `LevelRing` and `PlayerStrip`'s level line (Arcade.tsx:132–170) are deleted. `PlayerStrip` keeps the greeting and gains one effort line: "This week 240 XP · 12-day streak" / "השבוע 240 XP · רצף 12 ימים".
- Recap's `LevelBar` (Recap.tsx:416–431, called at :254) becomes `XpLine`: "+35 XP · this week 240" / "‎+35 XP · השבוע 240".
- The string keys `levelN`, `levelUp`, `levelXp` (strings.ts:20–22, :955–957) are deleted. New keys live under `lvl.*` in levelLabel.ts.

### 4.2 League seeding no longer reads rating

- Client: `firstTier` (league.ts:53) is deleted.
- Server: `toneturn_league()` (20261121000000_toneturn_league_placement.sql:7–58, and the older bodies in 20261118 :50 and 20261120 :48) places a player with no league history at tier 1 (Root). Line 38's `select p.rating` goes. Everything else stays (the skipped-week rule, top leagues drop one).
- **The daily board's "near your level" window** (20261118000000_toneturn_leagues_duels.sql:215–219, ±100 rating) is replaced by "the same course level ±1 in the board's course", read from `course_levels` (§10.2). With no course level on either side, the player is not filtered.

### 4.3 Momentum

- `WeekGains.promotions` (momentum.ts:24) counts **level-ups** (§2.8), area and course: `levelUps()` written to the week through `withWeekGains(q, day, { promotions: n })`. This replaces App.tsx:1799–1804, which counts Bronze-division changes.
- `promotionBonus(course, rank, week)` (momentum.ts:162) becomes `levelUpBonus(course, area, level, week)`, keyed `${course}:${area}:L${level}`: **+100 XP once per area and level, area level-ups only** (`BONUS_XP.promotion` 100, `WEEKLY_LIMIT.promotion` 2 kept). A course level-up adds no XP; it only adds a line to the moment.
- `WeekGains.rating` (momentum.ts:22, weight 0.1 at :30; written at storage/progress.ts:214) is **removed**. An Elo gain is not effort, and H2 §1.5 already restricts it. The trailing average is recomputed without it (the same weights for every learner).
- `statusUps` stays. It counts item status rises, now with "near" in place of "almost".

### 4.4 Where effort shows

One Effort card (slide 2), headed "Effort · this week", with the side note "Does not change your level" / "לא משפיע על הרמה". It holds the Momentum ring, XP, streak, and the league with your place. The friend and teacher line follows slide 7: "5 days · 62 min · 1,240 XP · ♭7 league · 12-day streak".

---

## 5. The Path as a level ladder (A+)

| Rule | Detail |
|---|---|
| Sections | One section per level, 0…top (voice 0–7), replacing Beginner / Developing / Solid / Advanced (`Section` path.ts:114, `sectionOf` path.ts:286, `view.sections` path.ts:1752–1756). The header reads "Level 3 · ≈ ABRSM 4" via `levelLabel()`; Level 0 reads "First steps" with no hint |
| Placement of steps | A step's section is its **content tier**: technique nodes `contentTierOf` (SM §4.1); Ear topics and lessons `EAR_TIER` (§3.4); other instrument concepts the tier of the level they introduce. Inside a section the existing difficulty order stays |
| Units | Units are built inside a section. A unit never spans two levels |
| "Here:" markers | Every counted area of the course gets a marker at its level's section (slide 3: "Here: Technique · Harmony · Time" on Level 3). An area with no level gets none. A placed area shows a hollow marker at the placed section. Names via `AxisName` |
| Sections above | Sections above the highest marker + 1 fold into one row, "Levels 5 to 8 · open on the way" / "רמות 5 עד 8 · נפתחות בדרך" (slide 3). There are no locks: tapping opens the list |
| Concept nodes | ✓ = introduced (a lesson result, ✓ by evidence, test-out). Labels: "introduced" / "הוצג", or "concept" / "מושג" before (slide 3) |
| Technique nodes | Derived, never served. They show the item status of the level's items (`unitStatus`): new · learning · near · closed, with the ring fill of slide 3 (0, 0.45, 0.8, 1) |
| Stars | Ear topic steps keep **0–3** stars for the first try (accuracy). Stars 4–5 leave: `MASTER_STARS` (path.ts:1928) and its uses at path.ts:1950–1959, `TECH_MASTER_STARS` (ladderFacts.ts:124), `LEVEL_MAX_STARS` 5 (plan.ts:219) and the 4/5 branches of `levelStars` (plan.ts:187–188). The Drills hub's own level stars (`LEVEL_DONE_STARS` 3) stay as a Practice-hub detail, shown as item statuses |
| Unit seal | Sealed when every concept step is ✓, every technique node is **closed**, and the checkpoint is passed (Ear: the promotion round, §3.3). This replaces `unitMastery` (pathMastery.ts:115–122). `UNIT_MASTERY_XP` +50 stays, as effort |
| Mastery and fade | The "mastered" state and the silver fade (pathMastery.ts:22, :63–82) leave. Maintenance is the item's "refresh" (H2 §1.11) on the item page and the matrix |
| `rankHold` | Deleted (pathMastery.ts:310–319; App.tsx:1795's argument). A checkpoint never holds a level |
| Frozen units | Rebuilt from evidence (A+ §6.4). That build belongs to SPEC-PATH-ROLE's A+ update; this spec only places the units into level sections |

---

## 6. Screens

Each screen lists its slide, what changes, and the en / he copy. Area names always go through `AxisName` (§2.7). Level words always come from `levelLabel()` (§2.5).

### 6.1 Progress → Overview (Stats.tsx `OverviewV2`, :368–420): slide 2

| Element | Today | New |
|---|---|---|
| Hero | "Your level in Piano" with pp…ff chips and "N points to mf" (Stats.tsx:381–401) | `LevelMark` (64 px) + "Piano · course level" / "פסנתר · רמת הקורס" + `levelLabel` name + hint + bar + the "To Level 3: 3 of the 5 areas needed are there" line (§2.3). Not measured yet: "Your course level appears after your first exercises" / "רמת הקורס תופיע אחרי התרגילים הראשונים" |
| Areas card | `AreaProgressCard` (§6.2) | §6.2, now on every course (voice and Ear too) |
| Effort card | the week's minutes card | Slide 2's Effort card (§4.4). The minutes-per-day chart moves under "Over time" |
| Ear overall card | `ps-overall` with the Elo number, band word, best ever and percentiles (Stats.tsx:500–526) | deleted |
| Ear tiles | `EarChordCard`, `DomainTiles` (App.tsx:4358–4359) | deleted; Ear uses §6.2 like every course |

### 6.2 Progress by area (AreaProgress.tsx): slide 2

Rows:
- `AxisName` and the definition (SM D12);
- the hint (small);
- the level pill (`levelLabel`);
- the bar;
- "Next: <the next exercise>" and "2 of 3 exercises" / "2 מתוך 3 תרגילים".

Never "0 of N": with nothing passed toward the next level, the row reads "Next: Level 3 · 3 exercises" / "הבא: רמה 3 · 3 תרגילים".

| State | en | he |
|---|---|---|
| placed | Placed: Level 3 · confirmed as you play | שיבוץ: רמה 3 · מתאשר תוך כדי נגינה |
| provisional (§10.1) | Level 3 · provisional | רמה 3 · זמני |
| top of material | Top of the current material (Level 5) | הגעתם לראש החומר הקיים (רמה 5) |
| opens later | Starts at Level 5 · opens after Harmony & voicings Level 4 | מתחיל ברמה 5 · נפתח אחרי Harmony & voicings רמה 4 |
| band ready | Level 5 ready · one take with the band confirms it | רמה 5 מוכנה · נגינה אחת עם הלהקה מאשרת |
| band not needed | No band take is needed at this level yet | ברמה הזאת עדיין לא צריך נגינה עם להקה |
| more cold checks (B) | More cold checks at this level | עוד בדיקות קרות ברמה הזאת |
| new exercise | A new exercise was added at this level | נוסף תרגיל חדש ברמה הזאת |
| current form (expanded only) | Current form: Level 2 | הכושר הנוכחי: רמה 2 |
| at top | Level 8 · the top of the scale | רמה 8 · ראש הסולם |

The facts line ("4 exercises · 2 passed · 1 near the target · ♩96") keeps today's facts, with "near the target" / "קרוב ליעד" for the near status.

### 6.3 Over time (ProgressOverTime.tsx)

- The status-ladder chart reads learning → near → closed (ProgressOverTime.tsx:212, :219, :306, :370–377).
- **New: "Levels over time"**, one step line per area from `ax:<course>:log:level`. Steps only rise. Legends use `AxisName`.
- The rating trend (`TrendDetail`, Trends.tsx:179–300) leaves the UI: its uses in `ActivityView` (Stats.tsx:563) and SkillMap (SkillMap.tsx:206) are removed.

### 6.4 CourseLevels and Profile (CourseLevels.tsx, Profile.tsx:425): slide 7

- `CourseLevelChip` shows `LevelMark` (22 px) + "Piano · Level 2" / "פסנתר · רמה 2", or "First steps".
- The `cl-dyn` mark leaves.
- With no level yet: "Not measured yet" / "עוד לא נמדד" (the current aria text, now visible as a small dim word).

### 6.5 Skill map (SkillMap.tsx `CourseSectionsMap` :440, the Ear `SkillMap`): slide 4

| Element | Rule |
|---|---|
| Rings | Levels 1…top as polygons. The rim is the top ring (Level 8; voice Level 7). Ring numbers at 2, 4, 6, 8 |
| Value | (level + min(into, 0.9)) / top, capped below the rim until the top level (prototype `val`: ≤ 7.9 / 8). This fixes the Ear radar that could reach 1.0 (Stats.tsx:446, no cap) |
| Course ring | The course level as a dashed ring, in the accent of `readable-contrast` (light #b4530a, dark #ffd43b on the dark card), with the key "Course level 2" / "רמת הקורס 2" and "Rim = Level 8" / "השפה = רמה 8" |
| Axes | SM v7 axes for every course, Ear included: Melody, Harmony, Rhythm, Sight-reading, Theory (+ Improvisation). This replaces `courseAxes` (Stats.tsx:441–480) and `EAR_AREAS` (snapshot.ts:85) |
| Hollow points | placed, band-ready, provisional (SM §8.1) |
| List under the radar | `AxisName` + level pill per row (slide 4); expand as SM §8.1 |
| Removed | `EarChordCard` (SkillMap.tsx:415–432); band words and Elo numbers in rows (SkillMap.tsx:191, :352); `TrendDetail` (SkillMap.tsx:206) |

### 6.6 Path (Path.tsx): slide 3

§5. Copy:

| Text | en | he |
|---|---|---|
| section header | Level 3 · ≈ ABRSM 4 | רמה 3 · ≈ ABRSM 4 |
| first section | First steps | צעדים ראשונים |
| marker | Here: <AxisName> · <AxisName> | כאן: <AxisName> · <AxisName> |
| folded | Levels 5 to 8 · open on the way | רמות 5 עד 8 · נפתחות בדרך |
| unit left | 3 left | נשארו 3 |
| node tags | new · learning · near · closed · introduced · concept | חדש · בלמידה · קרוב · נסגר · הוצג · מושג |

Removed: `tx.section` (Path.tsx:50, :95), `SECTIONS` (:130), the later-sections block with "% known" (:706–712), and "Mastered." / "נשלט." (pathMastery.ts:162).

### 6.7 Today (TodayCards.tsx, TodayExtras.tsx, the course card)

- One line on the course card, only when an area is ≤ 1 exercise from its next level: "<AxisName> · 1 exercise to Level 3" / "<AxisName> · תרגיל אחד לרמה 3".
- The league card keeps "Place 4" (TodayCards.tsx:143–166), with the word "Place".
- Nothing on Today shows an Elo number, a band word or a T-number.

### 6.8 Recap (Recap.tsx) and Lesson end (Lesson.tsx:233, Rating.tsx:100–125)

- The XP `LevelBar` becomes `XpLine` (§4.1).
- The Ear lesson's rating card (`RatingCard` with `rating-badge`, `bandsReached`, `peakBefore`) is deleted.
- In its place: on a level-up, the moment (§6.11); otherwise one line for the area the lesson fed, "Harmony · 2 of 3 topics toward Level 3" / "Harmony · ‏2 מתוך 3 נושאים לקראת רמה 3", or nothing when nothing moved.

### 6.9 SessionEnd (SessionEnd.tsx)

- `Milestone` gains `kind: 'levelUp'` (rank 95, big). It shows `LevelMark` 40 px + "<AxisName> · Level 3".
- The full moment (§6.11) opens first. SessionEnd then shows the milestone as its summary.
- The Momentum tile keeps its ring. Its "promotions" line reads "2 level-ups this week" / "‏2 עליות רמה השבוע".

### 6.10 End of a take (drill run): slide 5

- No level changes here, except the header chip: "<AxisName> · Level 3" (slide 5: "Technique · Level 3").
- Verdicts stay clean · almost · not yet, with one diagnostic line (memory: diagnostic-feedback).
- A level-up during a run is queued and never shown mid-run (memory: hands-free-practice). It appears at the end of the block or the session.

### 6.11 The level-up moment (new LevelUp.tsx): slide 6

| Part | Rule |
|---|---|
| Trigger | One or more `LevelUp` (§2.8) since the last moment, for the active user. Shown at the end of a block or session, after a lesson, or after a save outside a session. Never during a take, a count-in or a coach run (`useCoachQuiet`, App.tsx:1791) |
| Several | The highest new level first; the others as one line, "Also: Time · Level 3" / "וגם: Time · רמה 3". A course level-up adds the line "Piano course level is now Level 3" / "רמת קורס הפסנתר עכשיו רמה 3" |
| Medal | `LevelMark` 168 px: the paper sheets stack in, then the numeral (lemon on tangerine edge, the logo colours), then a ring closes. ≤ 1.2 s, ease-out; `prefers-reduced-motion`: static, no ring animation. No confetti, no emoji, no sound beyond the existing soft success cue |
| Text | Kicker: "<AxisName> · Piano" / "<AxisName> · פסנתר". Title: "You reached Level 3" / "עלית לרמה 3". Line: "About the standard of ABRSM 4. Here is what it took:" / "בערך בגובה ABRSM 4. ככה זה נראה בנגינה:" (Level 0: "Your first level: First steps" / "הרמה הראשונה: צעדים ראשונים", no hint; Ear: "Covers the aural content of ABRSM 4" / "מכסה את תוכן השמיעה של ABRSM 4") |
| Facts | Three checked rows from `rests`: exercise name, then ♩ or keys (slide 6: "Scales, 2 octaves, right hand · ♩ 92") |
| Next | "Next: Level 4 · <the next exercise>" / "הבא: רמה 4 · <…>" |
| Action | One "Continue" / "המשך". No share button here (sharing stays on the badge shelf) |
| XP / Momentum | +100 XP per area level-up (§4.3) and Momentum `promotions` +1, written when the `LevelUp` is logged, not when the moment is seen |
| Feed | A `level` Community feed post (§6.13) |
| Replaces | The rank part of `BadgeUnlock.tsx` (:9, :160–190: `RankShield`, "Next: … · N ranks to Master") |

### 6.12 Badge shelf (Badges.tsx, badges.ts, Stats.tsx `AwardsView`)

- **Rank badges leave:**
  - `areaBadges` (badges.ts:195–214: 8 areas × 6 metals);
  - `SKILL_LEVELS` (badges.ts:218–224, 287ff: 27 skills × 4 band names);
  - `grand-tour`, `renaissance`, `hall-of-fame` (badges.ts:1146–1148);
  - `rankedAreas` (:1084);
  - the achievements `area-level` and `overall` (achievements.ts:102, :104, `LEVEL_BANDS` :74).
- **Per-Level badges replace them:**
  - `level:<course>:<area>:<n>`, "<AxisName> · Level n", for n = 1…top;
  - `courselevel:<course>:<n>`, "Piano · course Level n";
  - `allareas:<course>`, "Every area of the course at Level 1", which replaces `grand-tour`;
  - `top:<course>:<area>`, "<AxisName> · Level 8" (voice 7), which replaces `hall-of-fame`.
  - The art is the `LevelMark` numeral on the badge disc.
- **Game badges** (`tierc:<course>:<t>`, badges.ts:1096): "<Course> games · Stage 3" / "משחקי <קורס> · שלב 3".
- **Medal tones:** the `RankTier` palette (`bronze` … `master`, ranks.ts:35) used for badge colours (`levelTone` badges.ts:701, `TIER_TONE`, gameBadges.ts:74) becomes a neutral `BadgeTone` = `tone1` … `tone5`, `top`. It keeps the colours but drops the metal names. CSS `.tier-bronze` … `.tier-master` (badges.css, stats.css) become `.tone-1` … `.tone-top`.
- **Award tiers** (`TierName` bronze / silver / gold / diamond, Stats.tsx:161, :220–232) are shown as I · II · III · IV, so no metal word stays on any screen.

### 6.13 Community, Friends, Compare (Friends.tsx, Compare.tsx, Community.tsx, socialRound.ts): slide 7

| Element | Rule |
|---|---|
| Friend card | `LevelMark` 48 + "Piano · course level" + `levelLabel` + hint + "7 of 8 areas" / "‏7 מתוך 8 תחומים". An area grid: `AxisName`, level number, bar. One effort line (§4.4). "Moved up this week: <AxisName> to Level 3" / "השבוע עלתה: <AxisName> לרמה 3". Cheer / Challenge actions (slide 7) |
| Course friends | `CourseFriends` (Friends.tsx:343–380) lists `levelLabel` names sorted by course level; `fr-level` shows the number in a `LevelMark` 22 |
| Sort | The "Rating" sort (Friends.tsx:68–69, :203–228) and `RatingBadge` (:241) are removed. XP only |
| Compare | `mySummary` (Compare.tsx:76–84), the Elo area radar, `RankCrest` and `divisionFor` (:358) become course and area levels from `course_levels` v2 (§10.2). "Players at your level" (`atYourLevel`, ranks.ts:344) leaves |
| Online, Tournament | `RatingBadge` (Online.tsx:229, :297; Tournament.tsx:190) is removed. A room shows the course level chip instead |
| Feed | `activityText` (socialRound.ts:132ff): `rank` is retired, so old rows render nothing (no users, memory: no-active-users). `level` becomes "moved up to Level 3 in Piano" / "עלה לרמה 3 בפסנתר", and `{area}` adds "· <AxisName>" |
| Empty feed | "No news yet. Levels, standards and streaks you and your friends reach show up here." / "עוד אין חדשות. רמות, סטנדרטים ורצפים שאתם והחברים מגיעים אליהם יופיעו כאן." (Community.tsx:163 drops "ranks") |
| Daily board | "Near you" means the same course level ±1 (§4.2) |
| Monthly challenge | `challengeFor` / `challengeProgress` (ranks.ts:353–409) move to `engine/challenges.ts`, re-keyed to the course's v7 axes and named via `AxisName`. They stay effort (minutes) |

### 6.14 The teacher view (TV v6): slide 7

- TV's level column and chips read this spec's values: the course level from `course_levels` v2; per-area levels (with `barHW`) in `axes` (TV §4.3, §4.4).
- The labels are `levelLabel` and the names `AxisName`. TV already retires the Ear rating column (TV V1). Classes.tsx:258, :274 (`t.overallRating`, `s.rating`) are removed.
- The `axes` payload shape from this spec: `{ [area]: { l: number | null, b: [have, need] | null, p?: number, prov?: 1 } }`.

### 6.15 Onboarding and placement (CourseStart.tsx, Intake.tsx, PlacementMeter.tsx, continuePlace.ts)

| Text | en | he |
|---|---|---|
| self-report "well" | A short taste, then a level test (unchanged) | טעימה קצרה, ואז בדיקת רמה |
| after placement | You start at Level 3 in <AxisName>. Your level is confirmed as you play. | אתם מתחילים ברמה 3 ב־<AxisName>. הרמה מתאשרת תוך כדי נגינה. |
| beginner | You start at First steps. | אתם מתחילים בצעדים ראשונים. |

Placement never shows as a reached level: it is hollow everywhere ("Placed: Level 3").

### 6.16 Level test results (Drills.tsx `TechLevelTest` :3171, `SectionLevelTest` :3205; VoiceLevelTest.tsx; the Ear placement)

- Strand headers follow SM §8.4 (the dominant axis via `AxisName`, else the strand title).
- Results list "<AxisName> · Placed: Level 3" per axis.
- No T-number, no "Grade", no pp–ff.

### 6.17 Games, Groove-off, Encore

- **Games** (TierChips.tsx :43–135, GameBoard.tsx:95–125, App.tsx:5499–5504 tier toast, every game's `<i className="dyn">{tier}</i>`, CaseShell, CompCaller, DrumGame, RunCatcher, ReharmSpot, TranscribeRace, KitRead, SingInterval, VoicingSprint, Community ChallengeSheet :461, Compete :163): "Stage 3" / "שלב 3" via `stageLabel(tierIndex(t) + 1)`. The toast: "Stage 3 cleared — Stage 4 opens" / "עברתם את שלב 3 — נפתח שלב 4".
- Rush "Level up!" / "עלית רמה!" (Rush.tsx:106) and Flight "Level up!" (Flight.tsx:192) become "Stage up!" / "עליתם שלב!".
- **Groove-off** (GrooveOff.tsx:156, :198, :229, :278; grooveOff.ts:28–58): "Stage 3 · 9 grooves done" / "שלב 3 · ‏9 גרובים".
- **Encore** (encore/phrase.ts:572–590, encore/bits.tsx:68): the phrase stages "Sketch · Home key · Home key at tempo · 3 keys · 6 keys · 12 keys · In your vocabulary" / "טיוטה · מפתח הבית · מפתח הבית בטמפו · 3 מפתחות · 6 מפתחות · 12 מפתחות · באוצר המילים". The badge shows the key count, not a dynamic.

### 6.18 Insights (Insights.tsx:68–70; App.tsx:4328)

- The Ear Index card and the Ear Index number on the Insights entry leave. The entry keeps its icon, and its subline drops "Ear Index".
- Insights gains a small "Ear areas" card (`AxisName` + level), only for Ear.

---

## 7. Internal keys that stay, and their display words

| Thing | Internal key (unchanged: saves, server boards) | Display |
|---|---|---|
| 7.1 Touch drills | `Dyn` pp…ff (drills/touch.ts:85–100) | pp…ff (the only place) |
| 7.2 Drum notation dynamics | `dn-dyn` (DrumViews.tsx:426) | pp…ff as score markings (music notation, not a level) |
| 7.3 Game tiers | `DynName` values 'pp'…'ff' in saves and `toneturn_game_*` boards. **The type moves** out of courseSocial.ts into gameTiers.ts as `GameStageKey`, and `DYN_NAMES` becomes `STAGE_KEYS` | "Stage 1–6" |
| 7.4 Encore phrase | `RANKS` (phrase.ts:574) → `PHRASE_STAGES`, numeric 0–6 | §6.17 |
| 7.5 Groove-off | `DrumLevel.tier` → `stage: 1..6` | §6.17 |
| 7.6 Take verdict | 'almost' | "Almost" / "כמעט" |
| 7.7 Item status | 'almost' → **'near'** in `ItemStatus`, `RUNG_ORDER`, `LADDER_STEPS`. Synced snapshots (`Snapshot.status[a].almost`, snapshot.ts:97, :380; progressSeries.ts:160, :210) are read through an alias `almost → near` and written as `near` | "near" / "קרוב" |

---

## 8. Retirement inventory

Everything below is deleted or renamed. **Size: 135 table rows, naming about 260 distinct symbols.** They cover identifiers, constants, components, string keys, CSS classes, server objects and catalogue keys. A further 24 game render sites and about 30 retired catalogue keys are listed in grouped rows. "→" = renamed or replaced, not deleted.

### 8.1 Engine

| File:line | Symbol | Action |
|---|---|---|
| courseSocial.ts:95–107 | `DYN`, `DynName`, `DYN_NAMES` | delete (games get `GameStageKey`, §7.3) |
| courseSocial.ts:109–118 | `CourseLevel` | → `progressModel.CourseLevel` (new shape) |
| courseSocial.ts:121 | `COURSE_SUB` | move into rating.ts beside `COURSE_SUBS`, internal |
| courseSocial.ts:124 | `courseRating` | → `courseElo` (rating.ts), internal (§2.6) |
| courseSocial.ts:146 | `courseLevel` | delete (→ `progressModel.courseLevel`) |
| courseSocial.ts:156 | `courseLevels` | → `progressModel.courseLevelsPayload` (v2, §10.2) |
| courseSocial.ts:178–200 | `friendsInCourse`'s DynName ranking | → numeric levels |
| drills/tiers.ts:17–27 | `T_TIER_NAME` | delete |
| drills/tiers.ts:37–41 | `courseDyn` (dead) | delete |
| drills/tiers.ts:43–51 | `tierOfRating` (dead) | delete |
| drills/tiers.ts:54–57 | `tTierLabel` | delete |
| drills/tiers.ts:33, :35 | `courseTopTier`, `barMayBeFull` | → `progressModel.courseTop`, `barMayBeFull` |
| drills/tiers.ts:79 | `playerTier` | **stays internal** (tolerance, coach) until H2 §1.3 `paceTier`; never read by display (G1) |
| sectionRank.ts (whole, 1–104) | `SectionRank`, `sectionRanks`, `weekBestsOf`, re-export `T_TIER_NAME` | delete (→ `areaLevels`); `weekBestsOf` moves to progressModel as a facts helper |
| rating.ts:232–239 | `Band`, `band` | → `eloBand`, internal |
| rating.ts:289–319 | `Overall`, `overallRating`, `OVERALL_WEIGHT` (:261), `OVERALL_PROVISIONAL` (:287) | delete |
| rating.ts:321–338 | `overallHistory` | delete |
| rating.ts:340 | `peakOf` | delete |
| rating.ts:342–364 | `RatingChange`, `ratingChange`, `bandsReached` | delete |
| rating.ts:375–410 | `earIndex`, `earIndexHistory` | delete |
| rating.ts:369 | `EAR_SKILLS` | → `EAR_COURSE_SKILLS` (§2.6) |
| ranks.ts:33–80 | `RankArea`, `RANK_AREAS`, `RankTier`, `RANK_TIERS`, `DIVISIONS`, `MASTER_DIV`, `DIV_BASE`, `DIV_STEP`, `MASTER_AT`, `HOLD_DAYS`, `TIER_NAME`, `AREA_NAME`, `AREA_ICON`, `divFloor`, `divisionFor`, `tierOfDiv`, `romanOfDiv`, `tierStart`, `rankLabel` | delete |
| ranks.ts:81–260 | `EVIDENCE`, `evidenceCap`, `AreaEvidence`, `areaEvidence`, `areaTarget`, `TechniqueInput`, `techniqueLevel`, `techniqueTarget`, `RankProgress`, `areaProgress`, `techniqueProgress`, `RankState`, `Ranks`, `RankChange`, `stepRank`, `updateRanks` | delete |
| ranks.ts:261–352 | `mergeRanks`, `shareableRanks`, `BoardPlayer`, `BoardRow`, `Board`, `areaBoard`, `atYourLevel` | delete |
| ranks.ts:353–409 | `CHALLENGE_ORDER`, `CHALLENGE_TIERS`, `challengeFor`, `challengeProgress`, `completedChallenges` | **move** to `engine/challenges.ts` (effort), re-keyed to axes |
| rankBadges.ts (whole) | `repertoireOf`, `techniqueOf`, `badgeInputOf`, `refreshRanksBadges` | `refreshRanksBadges` → `refreshBadges` (badges only); `techniqueOf` deleted; the others move to badges.ts |
| level.ts (whole) | `levelCost`, `LevelInfo`, `levelOf` | delete |
| league.ts:53 | `firstTier` | delete |
| league.ts:55–57 | `CHORD_STEPS`, `chordTierForRating` | delete |
| momentum.ts:22, :27, :30 | `WeekGains.rating`, its NO_GAINS / GAIN_WEIGHT entries | delete |
| momentum.ts:161–162 | `promotionBonus` | → `levelUpBonus` |
| storage/progress.ts:214 | `withWeekGains(…, { rating: gain })` | delete |
| storage/sync.ts:30, :60 | `mergeRanks`, `ranks:` keep-list entry | delete (and `Progress.ranks`) |
| path.ts:114 | `Section` | → `number` (level) |
| path.ts:286 | `sectionOf` | delete (→ the step's content tier) |
| path.ts:271–272, :1752–1758 | `PathView.sections` by band | → `levels: Record<number, {known, total}>` |
| path.ts:1928–1959 | `MASTER_STARS` and the 4–5-star branches | delete (topic stars ≤ 3) |
| pathMastery.ts:1–7 | the header rule "sealed when every step is at 5★" | rewrite (§5) |
| pathMastery.ts:22, :63–92 | `FADE_BELOW`, the mastered / fade decoration | delete |
| pathMastery.ts:115–122 | `unitMastery` 5★ rule | rewrite (§5) |
| pathMastery.ts:162 | "Mastered." / "נשלט." | delete |
| pathMastery.ts:172–200 | `nearMastery`, `masteryLine` (5★ based) | rewrite on the new seal |
| pathMastery.ts:310–319 | `rankHold` | delete |
| plan.ts:186–188 | `levelStars` 4 / 5 branches | delete (max 3) |
| plan.ts:219 | `LEVEL_MAX_STARS` = 5 | → 3 |
| ladderFacts.ts:124 | `TECH_MASTER_STARS` | delete |
| drills/itemStatus.ts:13–14, :19, :30–35 | `'almost'` in `ItemStatus`, `STATUS_ORDER`, `STATUS_WORD.almost` "Almost / כמעט" | → `'near'`, "near / קרוב" |
| statusLadder.ts:24–31, :44, :141, :150 | `'almost'` rungs and word | → `'near'` |
| snapshot.ts:85–93 | `EAR_AREAS` | delete (→ axes.ts) |
| snapshot.ts:97, :380 | `'almost'` status | → `'near'` (+ read alias) |
| progressSeries.ts:156–210 | `almost` counts, `LADDER_STEPS` | → `near` |
| stretch.ts:111 | `x.status === 'almost'` | → `'near'` |
| courseSections.ts:13–58 | `CourseSection.name` (en / he), `COURSE_SECTIONS` | delete (→ axes.ts; families move to the axis map) |
| badges.ts:7, :29, :52, :195–214 | the area-rank badge family, `BadgeInput.ranks` | delete |
| badges.ts:217–224, :287ff | `SkillLevel`, `SKILL_LEVELS` and their 108 badges | delete |
| badges.ts:701, :998 | `levelTone` by `RankTier` | → `BadgeTone` |
| badges.ts:1084, :1146–1148 | `rankedAreas`, `grand-tour`, `renaissance`, `hall-of-fame` | delete (→ §6.12) |
| badges.ts:1096 | `tierc:` "games at mf" | → "Stage N" |
| gameBadges.ts:11, :74 | `RankTier` tones | → `BadgeTone` |
| achievements.ts:74, :102, :104 | `LEVEL_BANDS`, `area-level`, `overall` | delete |
| stats.ts:203, :356, :663–680, :870 | `overallRating` readers, `percentile`, `AreaLevels`, `compareAreas`, `areaLevels` (Elo) | delete |
| socialRound.ts:5, :141–144 | `rank` feed kind | delete |
| gameTiers.ts:1–3 (comment), :12, :17–22 | the `DynName` import from courseSocial, "the same bands as the course level" | → `GameStageKey`, `STAGE_KEYS`; comment fixed |
| encore/phrase.ts:574–583 | `RANKS`, `RANK_NAME` (pp…mf) | → `PHRASE_STAGES` |
| grooveOff.ts:17, :27–58 | `DynName` drum level | → `stage` |
| analysis/profile.ts:109 | Ear Index by day | delete |

### 8.2 UI

| File:line | Symbol | Action |
|---|---|---|
| Stats.tsx:8, :374–401 | `courseLevel`, `DYN` chips, "N points to mf", `ov-dyn` section | → §6.1 |
| Stats.tsx:18, :500–526 | `band`, `overallRating`, `ps-overall` card, percentiles, best ever | delete |
| Stats.tsx:572–675 | `StatsView` (no importer) | delete |
| Stats.tsx:240–243 | `areaLevel` (Elo) | delete |
| Stats.tsx:283–292 | `KIND_NAME` area names, `areaLabel` | → `AxisName` (kinds that are not areas, e.g. Games, keep a kind label) |
| Stats.tsx:441–488 | `courseAxes`, `RADAR_FAMILIES`, `sectionAxes` | delete (→ axes.ts + `areaLevels`) |
| Stats.tsx:97–99, :161, :187 | `SX.overall` "Overall level / רמה כללית", `SX.bestEver`, `SX.better`, `SX.tiers` metal names, `AWARD_TEXT.overall` | delete / → I–IV |
| Stats.tsx:220–232 | `TIER_GLYPH` metal keys, `tier-${n}` | → tones |
| AreaProgress.tsx:6, :19–23, :36, :41 | `T_TIER_NAME`, `rankName`, `ap-rank` | → `levelLabel` |
| SkillMap.tsx:9–10, :24–25 | `chordTierForRating`, `overallRating`, `sectionRanks`, `rankName` | delete |
| SkillMap.tsx:191, :206, :352 | band word + Elo in rows, `TrendDetail` | delete |
| SkillMap.tsx:415–432 | `EarChordCard` | delete |
| SkillMap.tsx:505 | `rankName` row text | → `levelLabel` |
| CourseLevels.tsx:4, :11–31 | `DynName`, `courseLevel`, `cl-dyn` | → §6.4 |
| Friends.tsx:5, :16, :68–69, :200–241, :343–380 | `RatingBadge`, `courseLevel`, `DynName`, rating sort, `t.overallRating`, `fr-level` pp text | → §6.13 |
| Friends.tsx:389–394 | demo rows with `rating` and `course_levels: {guitar:'f'}` | → v2 demo values |
| Compare.tsx:9, :15–16, :76–84, :214, :313–360 | `overallRating`, `RankCrest`, `divisionFor`, `mySummary` (Elo), `CX.byLevel` (Elo), `CX.noFriends` "players at your level" | → §6.13 |
| Rating.tsx (whole) | `RatingBadge`, name chip rating, `RatingCard`, `rating-badge`, `overall-band` | delete |
| Online.tsx:8, :229, :297 | `RatingBadge` | delete |
| Tournament.tsx:7, :190 | `RatingBadge` | delete |
| Classes.tsx:258, :274 | rating column | delete (TV V1) |
| Trends.tsx:9, :179–300 | `TrendDetail` rating trends, band words | delete from the UI (TrendPoint kept if internal) |
| Lesson.tsx:48, :233 | `ratingChange`, `peakOf`, `overallHistory` | delete (→ §6.8) |
| Insights.tsx:14, :68–70 | Ear Index | delete |
| App.tsx:7, :1179–1223, :1713–1719 | `courseLevels` → profile | → v2 payload |
| App.tsx:53, :4328 | `earIndex` number | delete |
| App.tsx:104, :4358–4359 | `EarChordCard`, `DomainTiles` | delete |
| App.tsx:144, :150, :1789–1816 | `refreshRanksBadges`, `RankChange`, the promotion bonus and the unlock with `rank` | → `refreshBadges` + `levelUps` (§4.3, §6.11) |
| App.tsx:244, :1795 | `rankHold` | delete |
| App.tsx:267, :530–540 | `overallRating`, `reportRating` | delete |
| App.tsx:403–408, :5499–5504 | tier toast with `dyn` | → stage words |
| Arcade.tsx:19, :132–170 | `levelOf`, `LevelRing`, level line of `PlayerStrip` | → §4.1 |
| Arcade.tsx:34–35, :280–440 | `areaProgress`, `divFloor`, `divisionFor`, `MASTER_DIV`, `rankLabel`, `techniqueProgress`, `techniqueOf`, `DomainTiles` with ranks, `dt-rank-name` | delete |
| Recap.tsx:254, :416–431 | `LevelBar` (XP), `recap-level`, `rl-badge` | → `XpLine` |
| Badges.tsx:6–18, :55–90 | ranks imports, `RankCrest`, the area-ranks section | delete (→ per-Level badges) |
| BadgeUnlock.tsx:9–14, :160–190 | rank celebration | delete (→ LevelUp.tsx) |
| BadgeArt.tsx:22 | `RankArea`, `RankTier` types | → `BadgeTone` |
| studio/StudioArt.tsx:101 | `RankShield` | delete |
| Path.tsx:50, :95, :130, :706–712 | `tx.section` band words, `SECTIONS`, later sections with % known | → §6.6 |
| Path.tsx:434–447, :778 | `mstars` 5 / mastered node look | → item status |
| Profile.tsx:425 | `CourseLevelsRow` with ratings | → `areaLevels` input |
| TierChips.tsx:43–135, GameBoard.tsx:95–125, CaseShell.tsx:225, :269, CompCaller.tsx:379, :466, DrumGame.tsx:184, :215, RunCatcher.tsx:272, :333, ReharmSpot.tsx:278, TranscribeRace.tsx:350, KitRead.tsx:243, SingInterval.tsx:300, VoicingSprint.tsx:276, Community.tsx:461, Compete.tsx:163, GrooveOff.tsx:156, :198, :229, :278 | `<i className="dyn">{tier}</i>` | → `stageLabel()` (24 render sites) |
| encore/bits.tsx:68 | `enc-dyn` mark | → key-count badge |
| Rush.tsx:106, Flight.tsx:192, :223 | "Level up!" / "עלית רמה!" | → "Stage up!" / "עליתם שלב!" |
| ProgressOverTime.tsx:212, :219, :306, :370–377 | `almost` | → `near` |
| PracticeKeys.tsx:250 | `rm.almost ? 'almost'` (status class) | → `near` |
| Drills.tsx:176, :493 | `playerTier` import for `setGradeTier` | stays (tolerance, internal) |

### 8.3 String keys (src/i18n/strings.ts)

`levelN`, `levelUp`, `levelXp` (:20–22, :955–957); `bands` (:163, :1097); `overallRating` (:392, :1326); `earChord`, `earChordHint` (:624–625, :1558–1559); `domainUnmeasured` uses in rank tiles (Arcade.tsx:412, :433, the key stays if used elsewhere); `evUnmeasured` / `evProvisional` uses in rating rows (SkillMap.tsx:191) only; `subStrong` / `subWork` rows tied to Elo sub-skills (SkillMap.tsx:405–406), re-checked in phase 6. `yourRank` (:933, :1867) stays: it is a board place, and its en text becomes "You: place {r} · top {p}%".

### 8.4 CSS classes

| Class | Files |
|---|---|
| `ov-chips`, `ov-chip`, `ov-next` (the pp–ff chips) | v2.css, progress-overview.css, studio-rest.css, studio.css |
| `cl-dyn`, `cl-dyn.none` | v2.css:1630–1631, studio-rest.css:673 |
| `fr-level` (pp text) | v2.css, studio-rest.css (restyled for the numeral) |
| `fr-sort` | profile.css |
| `rating-badge`, `band-*`, `overall-band` | features.css, stats.css, studio-rest.css |
| `ps-band`, `ps-overall` | stats.css |
| `ear-chord` | features.css, drills.css |
| `level-ring`, `lr-bg`, `lr-fg`, `ps-line` (XP level), `recap-level`, `rl-badge` | arcade.css, studio.css, studio-rest.css |
| `rank-crest`, `dt-rank*` | arcade.css, badges.css, stats.css, studio-rest.css |
| `rank-shield` | studio-elements.css |
| `tier-bronze`, `tier-silver`, `tier-gold`, `tier-platinum`, `tier-diamond`, `tier-master`, `--tier-*` | badges.css, stats.css |
| `tone-gold` | arcade.css, mature.css, styles.css |
| `enc-dyn` | encore.css:38, :191 |
| `.dyn` used for game stages (the class stays for Touch only: tiers.css:3, :89; studio-games.css:300, :473 rewritten for `.stage`) | tiers.css, studio-games.css |
| `later-sections` | path.css |
| `ap-rank` | progress-overview.css (→ `ap-level`) |
| `in-entry-num` (Ear Index) | progress-overview.css |

### 8.5 Server

| Object | Action |
|---|---|
| `toneturn_clean_course_levels` (20261127:22–29) whitelist pp…ff | replace (v2 shape) |
| `toneturn_profiles.course_levels` pp…ff values | wiped to `{}`; the size check 512 → 2048 bytes |
| `toneturn_league()` rating seed (20261121:38–39) | replace (tier 1) |
| daily board ±100 rating window (20261118:215–219) | replace (course level ±1) |
| `rating`, `rating_provisional`, `rating_peak` in `toneturn_friends`, rooms (20261115:94–95, 20261117:60–61), `toneturn_my_classes` (20261219:110, :183–184, :345), the tournament list | return null |
| `toneturn_profiles.rating*` columns, `toneturn_set_rating` RPC (20261115:18) | drop in the cleanup migration (phase 7) |

### 8.6 Area names and catalogue entries

- **Code names leaving:**
  - `COURSE_SECTIONS` names (courseSections.ts:26–57): Dynamics / דינמיקה, Reading / קריאה (×4), Rhythm & groove / ריתם וגרוב, Time & groove on drums, Styles & meters, Reading & ear, and every Hebrew name;
  - `EAR_AREAS` names (snapshot.ts:86–92): Ear / שמיעה, Memory / זיכרון, Reading / קריאה, Expression / ביטוי;
  - `courseAxes` Ear and voice labels (Stats.tsx:446–476): שמיעה / Ear, זיכרון / Memory, קריאה / Reading, ביטוי / Expression, נשימה / Breath, צבע / Shape, שירים / Songs, ג׳אז / Jazz;
  - `RADAR_FAMILIES` (Stats.tsx:483–488);
  - `AREA_NAME` (ranks.ts:52–61).
- **Catalogue keys** (public/i18n/*.json) for retired labels are deleted:
  - "Bronze", "Silver", "Gold", "Platinum", "Diamond", "Master";
  - "Beginner", "Developing", "Solid" (kept where another live text uses the same key: the i18n-extract run decides, §9.2);
  - "Grade 1", "Grades 2–3", "Grade 4" … "Grade 8", "Diploma";
  - "Rating", "Rank", "Rank up", "Rank up!", "Rank {n}", "New rank!", "Top rank";
  - "Your ear's degree", "{0} points to {1}", "{0}/{1} answers to rank";
  - "Overall level", "Getting started";
  - "Dynamics" and "Reading" as axis-only keys.
  - The axis-only English keys ("Sight-reading", "By ear", "Time & groove", "Chord-melody", "Comping", "Grooves", "Lines & harmony", "Range & agility", "Fills & form") are removed from es / pt / fr / de / it. They render with `translate="no"` (§2.7). ja / ko / zh keep a local name only through `localName` in axes.ts, not through the catalogue.
- **version.ts history** (e.g. "A rank in every area, from Bronze to Master…") is release history. It is not rendered as current UI after the what's-new icon change and is exempt from the scans (G2 allow-list). Its catalogue entries are dropped with the extract run.

---

## 9. Leftover guard (CI)

Six new test files. Each fails with the offending file:line and the rule's id. All run in `npm test`, and `npx tsc -b` runs before every commit (memory: typecheck-before-commit).

**Scan scope.** All scans read `src/**/*.{ts,tsx,css}` and `public/i18n/*.json`, and exclude:
- `src/engine/measure/sim/**` (the harness keeps its own names);
- `src/version.ts` (history);
- `tests/**`, `docs/**`, `design-preview/**`;
- the files the i18n extractor skips (dev galleries).

### 9.1 G1: forbidden identifiers (`tests/progressModelRetired.test.ts`)

| Rule | Pattern (regex, word-bounded) | Allowed in |
|---|---|---|
| G1-a ranks | `\b(RankTier|RANK_TIERS|RankArea|RANK_AREAS|divisionFor|divFloor|tierOfDiv|romanOfDiv|rankLabel|MASTER_DIV|updateRanks|mergeRanks|refreshRanksBadges|RankShield|RankCrest|RankChange|rankHold|areaBoard|atYourLevel|shareableRanks)\b` | — |
| G1-b dynamics level | `\b(DYN|DYN_NAMES|DynName|courseDyn|courseLevels?\(|CourseLevelChip.*DynName)\b` | `src/engine/drills/touch.ts` (`Dyn`), gameTiers.ts only as `STAGE_KEYS` (the old names fail) |
| G1-c band words | `\b(band\(|Band\b(?!Ms|Reason)|sectionOf|SKILL_LEVELS|LEVEL_BANDS|t\.bands|bandsReached)` in `src/ui/**`; `eloBand` imported from `src/ui/**` | `eloBand` in adaptive.ts, recommend.ts; stretch.ts's own `Band` type (renamed `TakeBand` in phase 1 to keep the scan simple) |
| G1-d Elo on screen | `src/ui/**` importing any of `overallRating|earIndex|earIndexHistory|overallHistory|ratingChange|peakOf|courseElo|eloBand|domainValue|skillsValue` from rating.ts | — |
| G1-e XP level | `\b(levelOf|levelCost|LevelInfo|LevelRing)\b` importing from `engine/level` (the file must not exist) | — |
| G1-f tier names | `\b(T_TIER_NAME|tTierLabel|tierOfRating|sectionRanks|SectionRank|rankName)\b` | — |
| G1-g stars | `\b(MASTER_STARS|TECH_MASTER_STARS)\b`; `LEVEL_MAX_STARS\s*=\s*5` | — |
| G1-h item status | `ItemStatus` union or `RUNG_ORDER` / `LADDER_STEPS` containing `'almost'`; `STATUS_WORD.almost` | `'almost'` as a verdict literal (diagnose/*, drills analysers, Drills.tsx verdict) |
| G1-i league seed | `\bfirstTier\b` in league.ts; `chordTierForRating`, `CHORD_STEPS`, `EarChordCard` | — |
| G1-j server | in `supabase/migrations/2026122*` and later: `p.rating` inside `toneturn_league`; `'pp', 'p', 'mp', 'mf', 'f', 'ff'` in a course-levels function | earlier migrations (history) |
| G1-k internal tiers on screens | display files (`src/ui/{Stats,AreaProgress,SkillMap,CourseLevels,Friends,Compare,Profile,Path,TodayCards,Recap,SessionEnd,LevelUp,Badges,ClassCharts,Classes,TeacherProgress}.tsx`) importing `playerTier`, `matrixTierOf`, `priorTier`, `itemTier`, `tierOfNps` | — |

### 9.2 G2: forbidden strings (`tests/progressModelStrings.test.ts`)

Checks:
- the en and he values in strings.ts and every `*Text.ts` in src/i18n;
- every `{ en, he }` literal in src (the i18n-extract AST walk, scripts/i18n-extract.mjs, reused as a library);
- the keys and values of `public/i18n/*.json`.

| Rule | Forbidden value (exact, case-sensitive, whole string or as a level word) |
|---|---|
| G2-a metals | Bronze, Silver, Gold, Platinum, Diamond, Master (as a whole string or followed by a numeral / roman), ארד, כסף, זהב, פלטינה, יהלום, מאסטר |
| G2-b band words | the whole strings Beginner, Developing, Solid, Advanced, מתחילים, מתפתחים, יציבים, מתקדמים, מתפתח, יציב, מתקדם (substrings in sentences are allowed: "Advanced runs" is a content title) |
| G2-c grade names | /^Grades? \d/, Diploma (outside `levelHint` tables), /כיתות? \d/, דיפלומה |
| G2-d XP level | the en / he values of the deleted `levelN` / `levelUp` / `levelXp` keys appearing in any key other than `lvl.*` |
| G2-e degree | "Your ear's degree", "הדרגה של האוזן שלכם", "הדרגה ב", "Your level in", "{0} points to {1}", "נקודות ל־" |
| G2-f rank copy | Rank, Rank up, Rank up!, New rank!, Top rank, "answers to rank", "דרגה הבאה" |
| G2-g rating | "Rating", "דירוג" as a label; "Overall level", "רמה כללית"; "Ear Index", "מדד האוזן" |
| G2-h almost as status | "Almost" / "כמעט" outside the verdict strings (an allow-list of 6 verdict keys) |
| G2-i axis names (P9) | **he side of any area name:** strings.ts / *Text.ts / inline he literals equal to a retired or v7 area name in Hebrew (דינמיקה, קריאה, טכניקה, זמן, הרמוניה, ליווי, אלתור, משמיעה, ריתם וגרוב, זמן וגרוב, קווים והרמוניה, תיאום, סגנונות ומשקלים, מעברים וצורה, קריאה ואוזן, שמיעה, זיכרון, ביטוי, נשימה, צבע, שירים) **when used as a name field** (`name: {…, he: …}`, a radar label, a row title). The scan checks the AST context (object key `name` / `label`, or an argument of a radar / row component), so prose ("תרגול טכניקה יומי") is not flagged. **Catalogues:** in de / es / fr / it / pt.json, an axis-only English key (§8.6) must be absent or map to itself; in any catalogue, a value equal to a Hebrew area name fails |
| G2-j catalogue staleness | every key of `public/i18n/*.json` that matches G2-a…h must not exist after `node scripts/i18n-extract.mjs` (the test runs the extractor in memory and diffs) |

### 9.3 G3: one level-label source (`tests/levelLabelSource.test.ts`)

- **Static.** Any `src/ui/**` file whose source contains a level rendering fails unless it imports `levelLabel`, `placedLabel`, `formLabel` or `LevelMark` from `engine/levelLabel` / `ui/LevelMark`. "Level rendering" means any of these:
  - `/\bLevel \$\{/`, `/רמה \$\{/`;
  - `'Level '`, `'רמה '`;
  - `data-level=`, `data-course-level=`;
  - `/First steps|צעדים ראשונים/`.
- **No duplicates.** The strings "First steps", "צעדים ראשונים", "Level {n}" and "רמה {n}" appear as literals **only** in `src/engine/levelLabel.ts`.
- **Render.** Server-render (react-dom/server) these with a fixture learner, in he and en:
  - Overview, AreaProgressCard, SkillMap (instrument and Ear);
  - CourseLevelsRow, CourseFriends, the friend card;
  - Path, Recap, SessionEnd, LevelUp, the badge shelf.

  Then assert every `[data-level]` element's text equals `levelLabel(n, lang).name` (or `.short`) for its `data-level` value.

### 9.4 G4: no pp–ff mark outside Touch (`tests/noDynOutsideTouch.test.ts`)

- **Static.**
  - `className="dyn"`, `class="dyn` and `'dyn '` in tsx are allowed only in the Touch drill renderers (an allow-list: the touch goal view in Drills.tsx, DrillCreator.tsx's dynamics field) and `DrumViews.tsx` (`dn-dyn`, notation).
  - `.dyn` selectors in CSS are allowed only in tiers.css (Touch).
  - Literal `'mf'`, `'ff'`, `'mp'` passed as display text (a JSX child or `aria-label`) fail outside that allow-list.
- **Render.** The G3 render set, plus a game board, TierChips, a game result card, GrooveOff, the Encore phrase card and a Community challenge sheet. No text node matches `/^(pp|p|mp|mf|f|ff)$/`, and no element carries class `dyn`, except under `[data-touch]` or `[data-notation]`.

### 9.5 G5: course-level rule and no fall (`tests/progressModel.test.ts`)

- The §2.3 examples. The even counts 2, 4, 6, 8: L needs ⌊N/2⌋ + 1.
- "First steps" when there is no majority but there is practice; "not measured" with no practice.
- `courseHW`: N grows from 8 to 9 and the shown level never drops.
- Voice: cap 7, bar full only at 7.
- The radar value ≤ 7.9 / 8 below the top.
- No `into` drawn above 0.92 below the top.

### 9.6 G6: area names through `axisLabel()` (`tests/axisLabelSource.test.ts`, P9)

- **Static.** In `src/ui/**`, reading `.name[lang]` / `.name.he` / `.name.en` from any axis-like table (`COURSE_SECTIONS`, `EAR_AREAS`, `AREA_NAME`, `RADAR_FAMILIES`, `courseAxes`) fails; those tables no longer exist (G1). The only importer of the axis table's `name` field is `ui/AxisName.tsx`.
- **Render.** Render the G3 set plus Today, the level test results, the Path markers, Compare and the teacher student page (TV fixtures), for the locales he, en, de and ja. Every occurrence of a v7 axis English name must sit inside an element with `data-axis` and `translate="no"`, and:
  - **he / en / de:** every `[data-axis]` text equals the English v7 name;
  - **ja:** a local first line plus the English second line;
  - no `[data-axis]` text contains a Hebrew character in any locale.
- **Locale.** With the de catalogue loaded, rendering "Time", "Harmony & voicings" and "Sight-reading" through `AxisName` returns the English text (the translator is skipped).

### 9.7 Content gates

- **Ear-MAP-1** (with SM-MAP-3/4): every Ear topic level resolves in `EAR_TIER` with a passing basis. A `proposal` is never the basis. This CI test blocks phase E.
- **Ear-MAP-2:** every non-empty Ear tier per area holds ≥ 2 available topics. A tier that falls short is reported as `material-top`, as in the §3.4 gaps.

---

## 10. Migration

### 10.1 Existing players (local; no users yet, so no notices, memory: no-active-users)

1. **Instrument areas.**
   - SM M1–M4 derive the Stage A sticky passes and `rankHW` from today's `passLog` (SM §3.8). The area level appears at once.
   - Where the old display showed a higher mark than the new level (a pp–ff course mark, a section T tier from `playerTier`), nothing is carried over: those were other scales, so there is nothing to compare and no drop to show.
   - `provisional` is false in Stage A (the warm basis is the Stage A rule).
2. **The Stage B epoch** (SM M5, A.8). **Amended here:** the displayed level is max(Stage B rank, the Stage A point), **permanently**. It is marked "provisional" until Stage B rank reaches the point.
   - A correction (N1L or the tempo-area rule, the posterior slump) lowers `placedTier` (entry) only, never the shown number.
   - This is P1 ("never falls") applied to SM M5d, which let a correction lower the display (amendment A-SM-5).
3. **Ear areas.**
   - Legacy rating events have no `cold` flag. The proxy for a cold trial is the first trial of each skill / contrast per local day.
   - With that proxy, `earReadiness()` runs over the history. The highest ready tier per area becomes a **provisional level** (`basis: 'legacy'`), shown "Level 2 · provisional".
   - The next promotion round at that tier confirms it and clears the mark. A failed round leaves the level and the mark.
   - An area not ready anywhere starts with no level. A placement from the old Ear level test becomes `placedTier`.
4. **Course level.** Computed from the migrated area levels. `courseHW` is seeded from it.
5. **Silence.** The first derivation writes no `LevelUp` (no moment, no XP, no Momentum, no feed). `migratedAt` marks it.
6. **Stored leftovers.** `Progress.ranks`, `peaks.overall`, `Settings.bestLeague` reads for the ear chord, `paidBonuses` with `promotion:<area>:<div>` keys, and snapshot `almost` counts (read alias, §7.7). These are dropped on load, except the alias.

### 10.2 Server: `course_levels` v2 (dry-run plan; memory: owner-blanket-ok, still dry-run migrations)

**New migration:** `supabase/migrations/20261220000000_toneturn_progress_model.sql` (after 20261219).

| Step | SQL intent |
|---|---|
| 1. Read-only census | `select count(*), jsonb_object_keys(course_levels) …` from `toneturn_profiles` where `course_levels <> '{}'`; the count of pp…ff values per course; the count of league rows whose first week was seeded from rating (`toneturn_leagues` rows with no earlier week and tier > 1) |
| 2. Clean function v2 | `toneturn_clean_course_levels(p)` accepts `{ <course>: { "l": 0..8, "a": { <axis>: 0..8 } } }`. Course keys: ear, voice, keys, guitar, bass, drums. Voice values ≤ 7. Axis keys: `^[a-z]{2,16}$`, ≤ 12 per course. Anything else is dropped |
| 3. Size | the `toneturn_profiles_course_levels_shape` check 512 → 2048 bytes |
| 4. Wipe old marks | `update toneturn_profiles set course_levels = '{}' where course_levels::text ~ '"(pp|p|mp|mf|f|ff)"'`. The clients re-push v2 on the next open (App.tsx:1179–1223 path) |
| 5. League seed | `create or replace function toneturn_league()`: the new-player branch sets `t := 1` and no longer reads `p.rating` |
| 6. Daily board | the near-level filter: `abs(((p.course_levels -> c ->> 'l')::int) - my_l) <= 1`, or no filter when either side is null |
| 7. Rating reads | `toneturn_friends()`, the room / tournament lists and `toneturn_my_classes` (as TV replaces it) return `null::int` for `rating`, `rating_provisional` |
| 8. Later (phase 7, separate migration) | drop `toneturn_profiles.rating`, `rating_provisional`, `rating_peak` and `toneturn_set_rating` once no function selects them |

**Dry run.**
1. Run steps 1–7 inside `begin; … rollback;` against the project (memory: supabase-project-org).
2. Check:
   - the census numbers;
   - that `toneturn_clean_course_levels('{"keys":{"l":2,"a":{"technique":3}}}')` round-trips;
   - that `'{"keys":"mf"}'` becomes `{}`;
   - that `toneturn_league()` for a fresh test user returns tier 1.
3. Apply the migration only after that.

**Clients.**
- The teacher view (TV §4.3) passes `course_levels` through, and its meaning is now v2. TV phase 0–1's chip reads `.l`, and phase 2 reads `axes`.
- Friends read `.l` and `.a`.
- An older client (none exist) would send pp…ff. Step 2 drops it.

### 10.3 Friends, teacher, leagues: checklist

| Reader | Check |
|---|---|
| Friends list (`toneturn_friends().course_levels`) | v2 parsed; `CourseFriends` sorts by `.l`; a friend without v2 shows "Course levels appear once {name} updates the app" (the existing copy, Friends.tsx:357) |
| Compare | area levels from `.a`; no Elo |
| Teacher (TV v6) | the `course_levels` chip and the `axes` per-area chips; `barHW` from the same rows; no rating column |
| Leagues | tier 1 for new players; existing rows untouched; no client reads rating |
| Daily board | the course-level window |
| Community feed | `level` payload v2 (`{course, area?, level:number}`); `rank` rows render nothing |
| Privacy | `course_levels` follows `shareStats` ('levels' shares `.l` and `.a`; 'activity' only effort; 'none' nothing), as today |

---

## 11. Build phases

`npx tsc -b` before every commit, the tests of the phase green, the course-change checklist after content changes (memory: course-change-checklist), and spec-only review rounds before phase B and E (memory: independent-review-before-release).

| Phase | Content | Depends on | Tests |
|---|---|---|---|
| **0** | `levelLabel.ts`, `LevelMark.tsx`, `axes.ts` `axisLabel()` + `AxisName.tsx` (SM phase 1's label part); the guard files G1–G6 land **in report mode** (they list, do not fail) | SM phase 1 | G6 locale cases; levelLabel unit tests |
| **1** | `progressModel.ts` over `axisRanks()` Stage A; `courseLevel` majority rule + `courseHW`; `levelUps()` + `ax:` rows; voice cap | SM phase 2b | G5; SM-RANK-3; merge tests (union / max) for the new rows; SM-PASS-2 extended with `courseHW` and `log:level` |
| **2** | Screens: Overview hero + Effort card, AreaProgress, SkillMap rings, CourseLevels, Profile, Over time levels chart; delete sectionRank.ts, the rating cards, `EarChordCard`, Insights Ear Index, XP level | 1 | G3, G4 render; SM-ZERO-1; snapshot rows `near`; a 320 × 720 screenshot test of Overview (no vertical scroll inside the hero) |
| **3** | Effort: Momentum `promotions` = level-ups, `levelUpBonus`, `rating` gain removed; League seed client side; the level-up moment; SessionEnd milestone; Recap XpLine; feed `level` v2 | 1 | moment trigger tests (queued during a run, one per session, several collapsed, migration silent); XP +100 once per area and level across two devices; Momentum counts |
| **4** | Path ladder: sections by content tier, "Here:" markers, item-status nodes, 3-star cap, the new seal, `rankHold` removed | 1, SM 2a (`contentTierOf`) | path tests: every step in exactly one level section; markers per counted area; seal needs closed nodes + checkpoint; no `mstars` > 3 |
| **5** | Badges per Level, `BadgeTone`, award tiers I–IV; game / Groove-off / Encore stage words; `almost` → `near` | 2 | G1-h, G2-a, G2-h, G4 render on games; badge ids unique; badge art per level renders |
| **6** | Server migration (§10.2) after the dry run; Friends / Compare / Online / Tournament / Classes; daily board | 1, owner-applied migration | v2 payload round-trip; demo rows; TV fixtures read `.l` |
| **E** | Ear levels: `EAR_TIER` + audit (Ear-MAP-1/2), readiness, promotion round, Ear radar on v7 axes, legacy provisional levels; `EAR_COURSE_SKILLS` | EI E1–E3, H2 §1.14 | Ear-MAP-1/2; round pass / fail / skip; readiness harness (§3.2 targets); H2 §1.14 guard tests (a non-`*-ear` drill take changes no Ear course skill); the Ear radar ≤ the top ring |
| **B** | SM Stage B (cold) with the amended M5d (§10.1.2) | SM phase 7, H2 §1 | SM-GUARD-1; SM-ZERO-2; "never falls" across the epoch |
| **7** | Guards switch to **fail** mode; drop the rating columns; delete `measure/sim` re-exports of retired names if any; the UI audit (§12) | all | G1–G6 failing mode; the §12 audit pass |

Phases 2–5 and E can run in parallel worktrees after 1. Each phase ends with its guards for the things it removed switched to fail mode, so nothing returns behind it.

---

## 12. UI audit (after build)

**Who.** Two independent agents per round. They read this spec and the prototype only, never the build notes, and screenshot the running app (`scripts/shots.mjs`, `scripts/ui-sweep.mjs`).

**Matrix.** Every screen below × he and en × 320, 390 and 1280 px × light and dark = 12 shots per screen, plus de and ja at 390 light for the area-name checks.

**Screens.**
- **Progress:** Overview (piano, guitar, bass, drums, voice, Ear), Over time, Skills (SkillMap per course), Awards / badge shelf.
- **Community:** the Friends list, course friends, the friend card, Compare, the feed, Online rooms, Tournament, the daily board.
- **Path:** an instrument course and Ear, at First steps, at Level 3 (several markers), and at the voice top (Level 7).
- **Every screen that shows a level:**
  - Today, Recap, SessionEnd, the level-up moment (frame at t = 0, 0.6 s, end; reduced motion);
  - the take end (slide 5 header chip), the Profile, the teacher student page and class roster (TV fixtures);
  - the level test results, onboarding after placement, Insights;
  - a game board, TierChips, GrooveOff, Encore.

**Checklist per screen.**

| # | Check |
|---|---|
| U1 | **One scale:** the only skill marks are First steps / Level N (+ hint). No Elo number, no T-number, no percentage of a catalogue posing as skill |
| U2 | **No retired word or mark:** pp–ff (except Touch drills and notation), Beginner / Developing / Solid / Advanced, Bronze…Master, metal names, "Grade" / "כיתה", "Your ear's degree", "Rating" / "דירוג", "Rank", XP "Level N", "Almost" as an item status, "Mastered" |
| U3 | **No full bar below the top level** (8; voice 7); bars never drawn above 92 % below it |
| U4 | **Label meanings:** "Level" / "רמה" = skill only; "Stage" / "שלב" = games; "Place" / "מקום" = league; "near" / "קרוב" = item status; "Almost" / "כמעט" = take verdict only; current form only on detail views, small |
| U5 | **Area names (P9):** English v7 names in he / en / de, inside `<bdi>`, no Hebrew area name anywhere; ja shows local + English; Touch not Dynamics, Sight-reading not Reading, Comping / Time not Rhythm & groove, Ear axes Melody / Harmony / Rhythm / Sight-reading / Theory |
| U6 | **Course level** matches the majority rule for the fixture (the auditor recomputes it from the shown area levels) |
| U7 | **Effort apart:** XP, streak, league and Momentum only in the Effort card / line, which says it does not change the level |
| U8 | **No discouraging zeros:** no "0 of N", "0 %", "Level 0" (it reads "First steps") after practice |
| U9 | **Contrast:** `node scripts/contrast.mjs` and `node scripts/yellow.mjs` pass on every shot; no yellow / white pairs; the lemon numeral only on the dark disc (memory: readable-contrast) |
| U10 | **Mature design language:** no emoji, no confetti, Paper icons, the moment ≤ 1.2 s (memory: mature-clean-ui) |
| U11 | **Fits:** the take screen and the level-up moment fit one phone screen at 320 × 720 (memory: exercise-fits-one-screen) |
| U12 | **Matches its slide** (§6's slide per screen) in structure and copy |

**Pass criterion.**
- A round passes when both agents report **zero** U1–U5 findings and zero U3 / U8 / U9 findings on every screen × width × theme, and ≤ 3 minor U10–U12 notes in total, each fixed or ticketed.
- Any U1–U5 finding fails the round. The fix gets a guard case (§9) before the next round.
- Rounds repeat until one passes (memory: spec-review-until-clean, redesign-no-leftovers).

---

## 13. Interactions and amendment blocks

This spec supersedes the rank-display parts below. The other specs are **not edited here**: each block states the amendment their owners apply.

**A-SM: SPEC-SKILL-MAP v7**
- **A-SM-1 (§2.6, D-R2-S6, D-R3-S4).** Ear axes are ranked: Level 0–8 by content tier and the promotion round (this spec §3). The Elo band words "Beginner / Developing / Solid / Advanced" and the "current form, not a grade" caption are retired. The Ear radar shows levels with the §6.5 rings. Ear "current form" is the EI range on the detail view only.
- **A-SM-2 (§8.1, §8.3, §4.5).** Every "T3 · Grade 4" or "T5" in row text becomes `levelLabel()` wording, e.g. "Level 3 · ≈ ABRSM 4", "Next: Level 3 · 3 exercises", "placed: Level 3", "Level 5 ready …", "Top of the current material (Level 5)", "Starts at Level 5 · opens after Harmony & voicings Level 4", "Current form: Level 2". The bar is drawn at most 92 %.
- **A-SM-3 (§1).** `axisLabelFor` is exposed as the single `axisLabel()`, rendered only by `AxisName` with `translate="no"`. The axis table has no Hebrew name field. D10 covers every screen listed in this spec §2.7.
- **A-SM-4 (§4.4).** `AxisRank` gains nothing. `progressModel.areaLevels()` wraps it and adds `courseHW`, the level-up log and the Ear areas. `status: 'form-only'` for Ear is retired.
- **A-SM-5 (§3.8 M5d).** A correction never lowers the shown level. Shown = max(Stage B rank, Stage A point), "provisional" until confirmed (this spec §10.1.2).
- **A-SM-6 (§9).** SM-EAR-1…4 are replaced by Ear-MAP-1/2 and the §3 tests. SM-EAR-4's "Elo band" clause is struck.

**A-H2: SPEC-HOLISTIC-2 v20**
- **A-H2-1 (§1.10).** The course DYN table (T0–1 pp … T7–8 ff) and "Friend level = the course DYN" are retired. The course level is the majority rule (this spec §2.3). The friend level is the course level. "Technique rank = the 2nd-best sub-area" stays, for the Technique area.
- **A-H2-2 (§1.10 "Top tiers", §1.3, §1.6).** The T-scale names (`T_TIER_NAME`, "T7 (Grade 8)", "T8 (Diploma)") are retired. The UI says "Level N" with the §2.4 hint. "placed: T5" reads "Placed: Level 5". Internally the T numbers stay.
- **A-H2-3 (§1.13).** The item page's "practice form" is a tempo trend in ♩. No Elo value is shown anywhere.
- **A-H2-4 (§1.14).** `EAR_COURSE_SKILLS` is the SM §2.6 union (21 skills: + sight, expression, improv). `courseRating('ear')` is renamed `courseElo('ear')` and is internal.
- **A-H2-5 (§1.5).** "the course level, badges, friend levels read rank" now reads `areaLevels` / `courseLevel`. Momentum `rating` is removed rather than made cold.
- **A-H2-6 (§1.15).** Migration is this spec §10.1 (a migration, not a wipe), consistent with SM A.8.

**A-DA: SPEC-DAILY-ALLOCATION v5**
- **A-DA-1 (§3.2 Lag).** `lag(a)` reads `areaLevels()` levels (null = −1), not `sectionRanks` (sectionRank.ts:67 is deleted). The interim mapping table is struck. Voice and Ear now have levels, so their lag is no longer 0.
- **A-DA-2.** "rank" in DA means the area level of this spec, wherever DA reads it for planning. DA never displays it.

**A-TV: SPEC-TEACHER-VIEW v6.** Already a dependent. This spec defines `course_levels` v2 (§10.2) and the `axes` payload shape (§6.14). TV's "until SPEC-PROGRESS-MODEL ships the field, the chip is hidden" is satisfied by phase 6.

**A-PR: SPEC-PATH-ROLE / A+.** The A+ build (frozen-unit rebuild, the concept line in DA, ✓ by evidence) is SPEC-PATH-ROLE's. This spec places the units into level sections and removes `rankHold`, stars 4–5 and the 5★ seal.

**A-EI: SPEC-EAR-INTELLIGENCE v2.** §4.5's promotion round is specified here (§3.3). E3's harness tunes §3.2's numbers. Owner decision 2 governs the Ear hint wording (§2.4).

---

## 14. Owner questions

None. Every point in this spec is either an owner decision (§0) or a UI or measurement detail that this spec decides (memory: ui-judgment). The choices most worth a look are these:
- Bars are drawn at most 92 % wide, and Level 0 shows no grade hint.
- Award tiers show as I–IV instead of metal names.
- Momentum drops its rating term.
- A course level-up earns no XP of its own.
- Through the Stage B epoch, a level stays at its Stage A value as "provisional" and never moves down (§10.1.2).
