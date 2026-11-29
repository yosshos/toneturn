# Badges: 70 measured definitions, one shelf, one quiet moment (v1, 2026-11-29)

**Status.** v1. Spec only: no code was changed and nothing was committed. Every `file:line` was read on HEAD `e3124be2` (branch `redesign-v2`), with its symbol named beside it.

**Basis.**
- docs/ANALYSIS-BADGES.md ("AB"): the audit, the research, the catalogue of 70 definitions in 12 families, the shelf and the unlock moment. **The owner approved all four of its recommendations on 2026-11-29:**
  1. Replace the roughly 1,500 generated badges with the 70 definitions, and keep the curated specials for guitar, bass and voice.
  2. Badges pay no XP.
  3. Firsts stay hidden until earned. Other milestones appear under "Next up" only once started.
  4. Persistence counts mainly steady weeks and hours played. Streak badges stay at 7 · 30 · 100 · 365 days, plus a hidden "Back at it".
- docs/SPEC-PROGRESS-MODEL.md v2 ("PM", commit 91a44226):
  - §6.12 is this spec's placeholder;
  - §6.11 is the level-up moment;
  - §2.5 `levelLabel()` / `LEVEL_WORDS`, §2.7 `axisLabel()` / `<AxisName>`, §2.8 `LevelUp`;
  - D1: a position in material is a "Stage";
  - §8 retirement, §9 G-rules.
- **Owner principles (memory):**
  - mature, serious design with no emoji (mature-clean-ui);
  - the "Paper" icon language (icon-language-paper);
  - readable contrast (readable-contrast);
  - no discouraging zeros (no-discouraging-zeros);
  - no bar shown full below the top (promotion-not-full-bars);
  - only measured practice counts;
  - the novelty rule (docs/AUDIT-FRESH-ITEMS.md R1–R5);
  - everything connects (everything-connects);
  - no change notices or toasts, because there are no users yet (no-active-users).

**Visual reference.** `docs/prototypes/progress-model.html` (owner-approved). It has no badge slide, so this spec borrows from two slides:
- slide 6, the level-up moment (`.lu` styles, `slideLevelUp` at :571), for the unlock card;
- slide 2, the area rows and bars, for "Next up".

Tokens come from `src/studio.css` (`--card`, `--st-tonal`, `--st-tonal-ink`, `--ink-dim`, `--radius`, `--shadow-s`, `--st-card-title`, `--st-body`, `--st-caption`) and `src/v2.css` (`--lemon`, `--purple`, `--teal`, `--tangerine`, `--lilac`, `--sky`).

**Sections.**
- §0 Decisions
- §1 The catalogue as data
- §2 The engine
- §3 Retirement inventory and guards
- §4 Records strip
- §5 The shelf
- §6 The unlock moment
- §7 Pacing and the harness
- §8 Fix list
- §9 Build phases
- §10 Amendments to SPEC-PROGRESS-MODEL
- §11 Owner questions

---

## 0. Decisions

### 0.1 Owner decisions (2026-11-29, binding)

| # | Decision | Where |
|---|---|---|
| O1 | Replace the generated badges with the 70 definitions; keep the curated guitar, bass and voice specials | §1, §3 |
| O2 | Badges pay no XP. XP stays with practice, the level-up (+100) and the seal (+50) | §2.1 |
| O3 | Firsts are hidden until earned. A milestone shows under "Next up" only once started. Levels are previewed in the area rows, not on the shelf | §1, §5.3 |
| O4 | Persistence counts steady weeks and hours played first; streak badges at 7 · 30 · 100 · 365; a hidden "Back at it" | §1.3 (P) |

### 0.2 Decisions this spec makes (UI and measurement; memory: ui-judgment)

| # | Decision | Why |
|---|---|---|
| D1 | **One log, keyed per tier.** `progress.badges` stays `Record<string, string>`, now keyed `<def>[:<instance>]#<tier>`. Sync stays a union with the earliest date (`mergeBadgeLog`, badges.ts:1272, unchanged). A tier upgrade is a new key | Idempotent and sync-safe without a new merge |
| D2 | **Badges arrive through a release queue.** A badge is *earned* on the evidence date (`at`). It *arrives* on the shelf, and is announced, at most 6 per ISO week, Levels first, with a one-badge reserve in weeks 1–6 for a quiet week. The fact line always shows the true date | It makes AB's hard pacing rules (≤ 6 a week; no empty early week) true by construction for every learner, not only for the harness's typical ones (§7) |
| D3 | **Retired ids are dropped, not kept as a hidden legacy list.** Ids with a successor are mapped, keeping their date (§2.7) | No users. A legacy list would be dead synced data that every guard has to allow-list. Re-evaluation re-derives everything measurable |
| D4 | **"Fine pitch" stays, and its counter is written** in `applyResult` from the fine-pitch topic items (§1.3 E05, §8 F3) | The data is already on the result (`questionTag`), so the counter costs one pure function |
| D5 | **The improvised-chorus pass bar is 0.9**, the `improvLadder` "closed" bar (statusLadder.ts:140). The walking-line families are `b-walk` and `b-up-walk` (plus `g-bass` kind `walking` on guitar). **The My song source marker is the existing lessonId `my-song-<course>`**, plus a new `share` on its `lessons` entry (§1.3 R04) | Resolves AB's open items from the code |
| D6 | **"First steps" in an area is not a badge.** It stays PM D5's quiet SessionEnd line. L01 is one badge per course, "Every area open" | Nine area badges in week 1 broke the ≤ 6 rule in the harness |
| D7 | **Per-game stages (G02) live on game pages only.** They are not on the shelf, get no moment, don't post to the feed and don't count for pacing | AB: "per-game stages, shown only on game pages"; 96 per-game badges would swamp the shelf |
| D8 | **Level-test takes never earn a badge.** The level test already writes ordinary drill takes, including `page-sight` / `ear-fresh` channels (Drills.tsx:3358–3359, :3423–3424). They get a new `ItemState.test` tally, which badge readers subtract | Owner rule: placement and the level test never count |
| D9 | **Badge names come in two kinds.** Plain names: at most 3 words and 22 characters per language. **Composed names** (L02, L03, L04): built only from `<AxisName>`, `levelLabel()` and `LEVEL_WORDS`, and exempt from the length check | G3 / G6 / G7 compliance (PM §9) |
| D10 | **No metals, no "Master".** A tier is shown only as I · II · III · IV pips, never by colour alone | PM D4 |

---

## 1. The catalogue as data

### 1.1 Shape (`src/engine/badgeCatalog.ts`, new)

```ts
export type BadgeFamily = 'F' | 'L' | 'P' | 'T' | 'D' | 'C' | 'B' | 'R' | 'E' | 'V' | 'G' | 'S' | 'K';
export interface BadgeDef {
  id: string;                         // 'F04', 'P02', 'K05' … unique (guard B4)
  slug: string;                       // 'hands-together': share-card file names and docs; the log key uses `id`
  family: BadgeFamily;
  courses: CourseId[] | 'all';        // where it is shown; 'all' = the general group
  hidden: boolean;                    // true for every F
  tiers: number[] | null;             // thresholds for I–IV (ascending, or descending with lowerBetter); null = single
  lowerBetter?: boolean;
  instances?: (c: BadgeCtx) => string[];   // L02 '<course>:<area>:<n>', F01 '<course>' …
  value: (c: BadgeCtx, inst?: string) => { v: number; at?: string; fact: FactArgs } | null;   // null = no evidence yet
  remains?: (c: BadgeCtx, tier: number, inst?: string) => Remains | null;  // "Next up" wording (§5.3)
  name: { en: string; he: string } | 'composed';
  fact: { en: string; he: string };   // one line, placeholders {item} {key} {bpm} {n} {course} {area} {date} {tier}
  feed: 'never' | 'tiers3+';          // §6.6
  reads: MeasuredField[];             // the stored fields it reads (guard B3)
  source: SourceLink;                 // where the tile links (§5.6)
}
```

- **`BadgeCtx`** is built once per evaluation (§2.3). It holds the derived, exclusion-filtered views: clean items, closed items, channel tallies minus test takes, practice days, area levels, and so on.
- **`value` is pure.** It returns the measured number and, where the data has one, the evidence date.
- **Names.** Every name is short and mature, with no metal and no "Master". Hebrew uses the plural register (PM D6) where a verb appears.
- **"The item"** below means a drill item, `ItemState` (drills/types.ts:1167), in `progress.drillItems` (progress.ts:138), seen through the exclusions of §2.4.
- **"clean(st)"** is the item's non-test clean count: Σ `st.channels[*].clean` (types.ts:1195) − `st.test?.clean`. For items older than the tallies, it is `st.cleanBpm > 0` (types.ts:1173) without a test flag.
- **"closed(st)"** is `itemPass(st, 0, st.targetBpm).target` (ladder.ts:52) for an item with `targetBpm` (types.ts:1188): 3 clean takes at ≥ 95 % of the target on ≥ 2 days. Items without a stored target are never counted.
- **"Practice days"** are `practiceDays(p)` (progress.ts:1587), minus days whose only rows are placement or level-test rows (§2.4).

**Fact template examples:**
- "{item} · {key} · ♩{bpm} · {date}" renders as "Scales, contrary motion · C major · ♩72 · 3 Dec".
- Numbers sit in `<bdi dir="ltr">`.
- `{date}` is `fmtDay` in the shown locale.

### 1.2 Verification notes (AB triggers checked against the code)

| AB item | Finding on HEAD | Result |
|---|---|---|
| `RL` in the itemIds | `itemIdOf` (generate.ts:395) builds `family:kind:key:hands[:scale][:m][:motion]…`, so `hands` is the 4th segment, e.g. `scales:scale:0:RL:o2`, `k-first:five:0:RL:pb1`. `ItemState.hands` (types.ts:1171) holds the same value | **Correct.** F04 reads `st.hands === 'RL'`, not the string, for piano families |
| `:contrary` in the itemIds | `if (s.motion && s.motion !== 'parallel') p.push(s.motion)` (generate.ts:399), e.g. `scales:scale:0:RL:contrary:o2` (scales level 4, generate.ts:6120), also arpeggios and six-dim scales | **Correct.** F05 = piano family, `hands === 'RL'`, a segment equal to `contrary` |
| Drum itemIds | Drum ids are `d-<fam>:<level>:<kind>:<n>`, e.g. `d-rock:1:rock:0` | **The current parser is wrong for drums:** `cleanItemsOf` (badges.ts:747) reads segment 3 as the key. The new parser uses `ItemState.family` / `.key` / `.hands` and parses `kind` per id shape (§8 F11) |
| statusLadder rungs readable | `levelLadder(level, items, order)` (statusLadder.ts:114) gives `lit` with `keys12` / `fingers` and `keys` (the level's key count); `lickLadder(l, inst, items, inMyLanguage)` (:119); `pieceLadder(status, memorised)` (:132). `inMyLanguage(uses, id)` (vocab.ts:75) reads `settings.lickBook.uses` | **Readable and pure.** They need the catalogue's `LevelDef`s (`catalog()`, `guitarCatalog()`) and `settings.drillSettings.keyOrder`, which is why `evaluateBadges` takes `settings` |
| Improvised chorus pass bar | `settings.improvBest[level]` (progress.ts:483), 0..1. `improvLadder` makes it closed at ≥ 0.9 (statusLadder.ts:140) | **Bar = 0.9** (D5) |
| Walking-line family id | `b-walk` (23 levels: L1 two-feel, L2 quarter-note roots and 5ths, L3 arpeggio walk…) and the upright's `b-up-walk`; guitar `g-bass` kind `walking` (badges.ts:769) | F16 = a clean item of `b-walk` / `b-up-walk` whose kind is not `two-feel`, or `g-bass:walking` |
| My song marker | Results carry `lessonId: my-song-<course>` (App.tsx:4926); the voice uses level 1308 (`MY_SONG_LEVELS`, voiceFamilies.ts:397). `lessons[id].best` holds the max first-try *count* (progress.ts:892), not a share | **The marker exists.** Add `lessons[id].share` = max(firstTry/total) in `applyResult` (§9 B0) |
| Fine pitch counter | `counts.pitchCents` is read (achievements.ts:107) but never written (no `bumpCount(…'pitchCents'…)` anywhere) | **Written in B0:** see E05 |
| Steady note | `counts.steadySec` is never written; `steady-8` works only through the `vocal.takes` fallback (achievements.ts:113). `vocal.takes` is a local, 400-take history (progress.ts:1324) | **Written in B0** in `recordVocal` (progress.ts:1315) |
| Level-test takes | They are recorded like any take, with channels (Drills.tsx:3358, :3423) | `ItemState.test` (D8, §2.4) |
| Item tempo history | `history` is capped at 200 entries (ladder.ts:166), so the first clean ♩ is lost on long-lived items | New `ItemState.firstClean?: { bpm, at }`, written once by `applyTake` (ladder.ts:119) |

### 1.3 The 70 definitions

**How to read the tables.**
- **H**: hidden until earned.
- **Courses**: `all` = the general group, shown in every course; otherwise the listed courses.
- Every row's trigger runs over the §2.4-filtered context.

#### F · Firsts (21, all hidden, single, `feed: 'never'`)

| id | en / he | Courses | Trigger (pure, stored fields) | Fact template (en) |
|---|---|---|---|---|
| F01 | First Session / אימון ראשון | instance per course | `firstWinCourses(settings.courseStart)` includes c (courseStart.ts:565), **or** the first non-placement, non-XP-only, non-log `LessonResult` with `course === c` (progress.ts:62, :79), **or** a finished `SessionRecord` with `course === c` (practiceSession.ts:17) | "{course} · {date}" |
| F02 | Clean Take / ביצוע נקי | keys, guitar, bass, drums | some item of the course's families has clean(st) ≥ 1 | "{item} · ♩{bpm} · {date}" |
| F03 | First Closed / נסגר ראשון | all courses (instance per course) | instruments: some closed(st). Voice: `vocal.passed` non-empty (progress.ts:179). Ear: a path step at "closed" by PM §5.1 `stepLadder` | "{item} · {date}" |
| F04 | Hands Together / ידיים יחד | keys | some piano-family item with `hands === 'RL'` (types.ts:1171) and clean(st) ≥ 1 | "{item} · {key} · ♩{bpm} · {date}" |
| F05 | Contrary Motion / תנועה נגדית | keys | as F04, and `itemId.split(':')` contains `'contrary'` (generate.ts:399) | "{item} · {key} · ♩{bpm} · {date}" |
| F06 | First Sight / מבט ראשון | keys, guitar, bass, drums, voice | instruments: Σ(`channels['page-sight'].clean` − `test.sight`) ≥ 1 (types.ts:1195; channel.ts:17 `READ_FAMILIES`). Voice: a passed `v-sight` level (voiceFamilies.ts:549) | "{item} · {date}" |
| F07 | First by Ear / לראשונה בשמיעה | keys, guitar, bass, drums | Σ(`channels['ear-fresh'].clean` − `test.fresh`) ≥ 1 (channel.ts:12 `EAR_FAMILIES`, `defaultChannel` :24) | "{item} · {date}" |
| F08 | From Memory / מהזיכרון | keys, guitar, bass, drums | some item with `channels.unaided.clean` ≥ 1 (statusLadder.ts:86 `memoryPassed`) | "{item} · {date}" |
| F09 | All Twelve Keys / בכל 12 הסולמות | keys, guitar, bass | some technique level whose `levelLadder` (statusLadder.ts:114) lights `keys12` with `keys === 12` | "{level} · {date}" |
| F10 | First Chorus / כורוס ראשון | keys, guitar, bass, voice | instruments: some `settings.improvBest[l]` ≥ 0.9 (progress.ts:483; D5). Voice: a passed `v-scat` level (voiceFamilies.ts:556) | "{level} · {date}" |
| F11 | First Transcription / תמלול ראשון | keys, guitar, bass, ear | some clean `tx:L<n>` item (the `txLevel` pattern, badges.ts:719) | "Phrase level {n} · {date}" |
| F12 | First Lick / ליק ראשון | keys, guitar, bass, voice | some clean `lick:` item (`lickKeysClean`, badges.ts:705) | "{lick} · {key} · {date}" |
| F13 | First Standard / סטנדרט ראשון | all courses (instance) | `repertoireOf(p)[c].standards` ≥ 1 (rankBadges.ts:16; `repStatus` learned = best ≥ 0.8, repertoire.ts:361) | "{tune} · {date}" |
| F14 | First Barre / ברה ראשון | guitar | some clean `g-chords` item of kind `barre-check` | "{chord} · {date}" |
| F15 | Bend in Tune / בנד מדויק | guitar | some clean `g-lead` item of kind `bend` / `prebend` (badges.ts:785) | "{item} · {date}" |
| F16 | Walking Line / קו מהלך | bass, guitar | some clean item of `b-walk` / `b-up-walk` with kind ≠ `two-feel`, or `g-bass` kind `walking` (D5) | "{item} · ♩{bpm} · {date}" |
| F17 | First Groove / גרוב ראשון | drums | some clean item of `d-rock`, `d-funk`, `d-shuffle`, `d-jazz`, `d-latin`, `d-mideast`, `d-song`, or `d-first` kind `rock` (drum id `d-<fam>:<level>:<kind>:<n>`) | "{item} · ♩{bpm} · {date}" |
| F18 | Phrase in Tune / משפט מדויק | voice | a passed level of `v-pitch` or `v-songs` (voiceFamilies.ts:537, :539) in `vocal.passed` | "{level} · {date}" |
| F19 | First Dictation / הכתבה ראשונה | ear, voice | one session (event-id prefix) with ≥ 4 `ratingEvents` of skill `dictation` (rating.ts:42), none with `set`, ≥ 80 % correct | "{n} of {m} right · {date}" |
| F20 | Three Days Running / שלושה ימים ברצף | all | `longestStreak(practiceDays)` (stats.ts:697) ≥ 3 | "{date}" |
| F21 | Back at It / חוזרים לשגרה | all | a practice day d0 whose previous practice day is ≥ 8 days earlier (a gap of ≥ 7 empty days), with a second practice day in [d0 + 1, d0 + 6]. Never on the first ever day | "After {n} days away · {date}" |

#### L · Levels (6). Composed names; not hidden; never in "Next up" (O3); +100 XP stays with the level-up event (PM §2.8)

| id | Name (composed) | Courses | Trigger | Tiers | Fact |
|---|---|---|---|---|---|
| L01 | Every Area Open / כל התחומים נפתחו (plain) | instance per course | every counted area (PM §2.3) of c has `AreaLevel.level !== null` (PM §2.2) | single | "{n} areas · {date}" |
| L02 | `<AxisName> · levelLabel(n)` | instance `<course>:<area>:<n>`, n = 1…top | `LevelUp` id `<course>:<area>:<n>` in `ax:<course>:log:level` (PM §2.8). **Jumps award every level passed through** (PM §2.8 M9). A `placedTier` change is never a LevelUp | the level is the instance | "{facts from LevelUp.rests[0]} · {date}" |
| L03 | `<Course> · levelLabel(n)` with `LEVEL_WORDS.courseLevel` | instance `<course>:<n>` | `courseHW` rose to n (PM §2.3, R11) | instance | "{k} of {N} areas · {date}" |
| L04 | `LEVEL_WORDS.allAreas` + `levelLabel(1)`: "Every area · Level 1" / "כל התחומים · רמה 1" | instance per course | every counted area has level ≥ 1 | single | "{course} · {date}" |
| L05 | Area Peak / פסגת תחום (plain) | instance `<course>:<area>` | `AreaLevel.level === AreaLevel.top` (8; voice 7) | single | "<AxisName> · {date}" |
| L06 | Two Courses / שני קורסים (plain) | all | course level (`courseHW`) ≥ 1 in 2 / 3 / 4 courses | I 2 · II 3 · III 4 | "{courses} · {date}" |

#### P · Persistence (5, tiered, forgiving)

| id | en / he | Trigger | Tiers | Fact |
|---|---|---|---|---|
| P01 | Streak / רצף | `streakState(practiceDays, settings.purchases, today).best` (streak.ts:92; purchases progress.ts:323). Freezes and rest days already forgive | 7 · 30 · 100 · 365 days | "{n} days · {date}" |
| P02 | Steady Weeks / שבועות יציבים | ISO weeks (`weekStart`, practiceTime.ts:309) with ≥ 3 practice days. Not necessarily consecutive | **3** · 12 · 26 · 52 (tier I lowered from AB's 4 by the harness, §7) | "{n} weeks with 3+ days · {date}" |
| P03 | Hours Played / שעות נגינה | Σ `statsDays[d].am` / 60. **New field** `am`: measured active minutes of the day = `measuredMsOn(ledger, d)` (practiceTime.ts:296; it excludes off-app and tool time), mirrored into `statsDays` on each save, merge max per day (stats.ts:441) | 5 · 25 · 100 · 500 h | "{n} hours · {date}" |
| P04 | Full Sessions / אימונים מלאים | `sessions` (progress.ts:150) with `finished` and `activeMs` ≥ 0.8 × `plannedMin` × 60 000 (practiceSession.ts:24–28) | **20** · **60** · 150 · 365 | "{n} sessions · {date}" |
| P05 | Monthly Challenges / אתגרי החודש | months with challenge tier ≥ 1: `completedChallenges(statsDays)` (ranks.ts:401, moving to `engine/challenges.ts` per PM §6.13) | 1 · **4** · **8** · 12 | "{n} months · {date}" |

#### T · Tempo (5)

| id | en / he | Courses | Trigger | Tiers | Fact |
|---|---|---|---|---|---|
| T01 | At Target Tempo / בטמפו היעד | keys, guitar, bass, drums | number of closed items | **25 · 100 · 250 · 500** | "{n} exercises · {date}" |
| T02 | Tempo Climb / טיפוס בטמפו | keys, guitar, bass, drums | max over items of `cleanBpm / firstClean.bpm` (the new `firstClean`, §1.2), items whose `firstClean` was not a test take | ×1.5 · ×2 · ×2.5 | "{item} · ♩{from} → ♩{bpm} · {date}" |
| T03 | Beyond the Target / מעבר ליעד | keys, guitar, bass | closed items with `cleanBpm` ≥ 1.25 × `targetBpm` | 1 · 10 · 50 · 150 | "{item} · ♩{bpm} (target ♩{t}) · {date}" |
| T04 | Chord Changes / החלפות אקורדים | guitar | `changesPerMin` (badges.ts:771: one-minute changes, ♩ × per-beat) | 30 · 45 · 60 a minute | "{n} changes a minute · {date}" |
| T05 | Rudiment Speed / מהירות רודימנטים | drums | `counts.rushBpm` (stats.ts:80; written progress.ts:1206) | ♩100 · 120 · 140 · 160 | "♩{bpm} · {date}" |

The noisy tempo-record count (`counts.tempoRecords`, progress.ts:1058) leaves the badges. NewBestTempo stays as take feedback.

#### D · Depth (8)

| id | en / he | Courses | Trigger | Tiers | Fact |
|---|---|---|---|---|---|
| D01 | Around the Keys / סביב הסולמות | keys, guitar, bass | levels whose `levelLadder` lights `keys12` with `keys === 12` | 3 · 10 · 30 · 60 | "{n} exercises in 12 keys · {date}" |
| D02 | In the Fingers / באצבעות | keys, guitar, bass, drums | units with the `fingers` rung lit: technique levels (`levelLadder`), licks (`lickLadder`), pieces (`pieceLadder`) | 1 · 5 · 20 · 50 | "{unit} · from memory · {date}" |
| D03 | In My Language / בשפה שלי | keys, guitar, bass | licks with `inMyLanguage(settings.lickBook.uses, id)` (vocab.ts:75: ≥ 3 sessions, ≥ 2 keys) | 1 · 5 · 15 · 40 | "{lick} · {date}" |
| D04 | Your Phrase / המשפט שלכם | keys, guitar, bass | own Encore phrases (`lickBook.own`, `enc-` prefix) with `phraseRank` ≥ 5, "Yours", every key (encore/phrase.ts:592) | 1 · 3 · 10 · 25 | "{phrase} · all keys · {date}" |
| D05 | Even Hands / ידיים אחידות | keys | `counts.evenCv` (min; stats.ts:78), counted from B0 only on clean `RL` takes at ≥ 95 % of the target (§8 F10) | ≤ 4 % · ≤ 3 % · ≤ 2 % (lowerBetter) | "{n} % apart · {item} · {date}" |
| D06 | Neck Positions / מצבים על הצוואר | guitar | I: the 5 minor-pentatonic boxes clean in one key (badges.ts:791). II: the 5 CAGED positions in one key (:794). III: both in 3 keys. IV: both in 6 keys | I–IV | "{scale} · {key} · {date}" |
| D07 | Barre, Six Keys / ברה בשישה סולמות | guitar | the `g-barre` rule (badges.ts:799): the 4 barre shapes clean in 6 keys | single | "{keys} · {date}" |
| D08 | Lick Vocabulary / אוצר ליקים | keys, guitar, bass, voice | distinct licks whose `lickLadder` base is `closed` in ≥ 1 key | 5 · 15 · 40 · 100 | "{n} licks · {date}" |

#### C · Concepts and path (3)

| id | en / he | Courses | Trigger | Tiers | Fact |
|---|---|---|---|---|---|
| C01 | Concepts Learned / מושגים במסלול | all courses (instance) | concept steps with Path ✓: keys of `settings.pathFacts.steps` ∪ `pathFacts.tests` (path.ts:130–136) whose step is a concept (not technique). **`placementUnlocks` never count** (progress.ts:113) | **20 · 60 · 120 · 250** | "{n} concepts · {date}" |
| C02 | Units Sealed / יחידות חתומות | all courses (instance) | `settings.pathFacts.sealed` (path.ts:141) under the PM §5 seal rule | **3 · 10** · 25 · 50 | "Unit {u} · {date}" |
| C03 | Topics Secured / נושאים מבוססים | ear, voice | Ear topic-levels whose step is "closed" (3★ and secured: spaced, accurate cold answers, no speed; PM §5.1). Replaces the 120 `sub:*` badges | 5 · 20 · 60 · 150 | "{topic} · {date}" |

#### B · Breadth (1)

| id | en / he | Courses | Trigger | Tiers | Fact |
|---|---|---|---|---|---|
| B01 | Full Week / שבוע מלא | instance per course | ISO weeks in which every counted area of c (PM §2.3) got ≥ 1 measured take or answer. The area comes from SM's axis map (`axes.ts`); evidence days come from `passLog` / `history` (items), `ratingEvents.at` (non-`set`), `vocal.takes` and the Ear cold trials. Known-channel takes don't count for the By ear / Sight-reading areas (novelty rule) | 1 · **8 · 26 · 52** | "Week of {date} · {N} areas" |

#### R · Repertoire (4). Family header "Pieces & songs" / "יצירות ושירים" (not the axis name, G2-i / G6)

| id | en / he | Courses | Trigger | Tiers | Fact |
|---|---|---|---|---|---|
| R01 | Standards / סטנדרטים | all (instance) | `repertoireOf(p)[c].standards` (rankBadges.ts:16; `repCounts` repertoire.ts:394) | 3 · 5 · 10 · 20 | "{tune} · {n} standards · {date}" |
| R02 | Advanced Piece / יצירה מתקדמת | all (instance) | `repertoireOf(p)[c].advanced` ≥ 1 (a tier-4 item learned) | single | "{piece} · {date}" |
| R03 | By Heart / בעל פה | keys, guitar, bass, drums, voice | pieces whose `pieceLadder(status, memorised)` lights `fingers` (statusLadder.ts:132; `repLibrary.pieceStatus`) | 1 · 3 · 10 | "{piece} · {date}" |
| R04 | My Song / השיר שלי | all (instance) | `lessons['my-song-<c>'].share` ≥ 0.85 (new, §1.2), **or** for voice `vocal.passed` includes 1308 (voiceFamilies.ts:397) | single | "{song} · {date}" |

#### E · Ear, reading and theory (6). Header "Hearing & reading" / "שמיעה וקריאה בתווים"

| id | en / he | Courses | Trigger (novelty rule: only fresh / sight evidence) | Tiers | Fact |
|---|---|---|---|---|---|
| E01 | Fresh Ears / אוזן רעננה | keys, guitar, bass, drums, voice, ear | Σ(`ear-fresh` clean − `test.fresh`) + Ear cold correct answers (PM §3.2; never `set`, never `ear-known`) | **25 · 100 · 300 · 800** | "{n} fresh · {date}" |
| E02 | Read at Sight / קוראים ממבט ראשון | keys, guitar, bass, drums, voice, ear | Σ(`page-sight` clean − `test.sight`) + passed `v-sight` levels. **`page-known` never counts** | **25 · 100 · 300 · 800** | "{n} at sight · {date}" |
| E03 | Transcription / תמלול | keys, guitar, bass, ear | max `n` of clean `tx:L<n>` (badges.ts:719) | L2 · L4 · L6 · L8 | "Phrase level {n} · {date}" |
| E04 | Pitch Memory / זיכרון גובה | ear, voice | `counts.pitchMemoryDays` (progress.ts:1208) | 7 · 30 · 100 days | "{n} days · {date}" |
| E05 | Fine Pitch / גובה עדין | ear, voice | `counts.pitchCents` (min), **written in B0**: in `applyResult` (progress.ts:866), for results whose `items[].tag` matches `^choice:fine-pitch:(\d):` (`questionTag`, lesson.ts:1991). A level with ≥ 8 items and ≥ 80 % first-try right sets cents = [50, 25, 10][level − 1] (topicsEar.ts:22), merged min. Placement results skipped | ≤ 50¢ · ≤ 25¢ · ≤ 10¢ (lowerBetter) | "{n}¢ · {date}" |
| E06 | Weekly Puzzle / החידה השבועית | all | `progress.puzzles` entries with any medal (progress.ts:107) | **4 · 12 · 26 · 52** | "{n} puzzles · {date}" |

#### V · Voice (4)

| id | en / he | Trigger | Tiers | Fact |
|---|---|---|---|---|
| V01 | Singer's Path / דרך הזמר | the four curated milestones' `refs` all in `vocal.passed` (badges.ts:939–944): I Song singer [1303], II Musician singer [703, 1104, 405], III Jazz singer [1405, 1503], IV Jazz artist [1407, 1504, 307] | I–IV | "{milestone}: {what} · {date}", milestone names "Song singer · Musician singer · Jazz singer · Jazz artist" / "זמר שירים · זמר מוזיקאי · זמר ג׳אז · אמן ג׳אז" |
| V02 | Steady Note / צליל יציב | `counts.steadySec` ≥ 8, **written in B0** in `recordVocal` (progress.ts:1315): max `m.duration` over takes with `m.stability` ≤ 12 (the `steady-8` fallback rule, achievements.ts:113) | single | "{n} s steady · {date}" |
| V03 | Octave in Tune / אוקטבה מדויקת | `vocal.best['v8-3']` ≥ 0.8 (achievements.ts:112) | single | "{date}" |
| V04 | Range Mapped / מנעד ממופה | `Object.keys(vocal.rangeMap).length` ≥ 5 (achievements.ts:115) | single | "{low}–{high} · {date}" |

#### G · Games (2)

| id | en / he | Courses | Trigger | Tiers | Fact |
|---|---|---|---|---|---|
| G01 | Course Games / משחקי הקורס | instance per course | `tiersCleared(gameTiers, COURSE_GAMES[c], k)` ≥ 3 (the badges.ts:1096 pattern; a tier is cleared on 2 of its last 3 runs, gameTiers.ts) | I Stage 3 · II Stage 5 · III Stage 6 in 3 games | "{games} · {date}" |
| G02 | (no name: `stageLabel(n)` on the game page) | per game | `gameClearedIndex(gameTiers, game)` (gameBadges.ts:81) ≥ 2 / 4 / 5 | Stage 3 · 5 · 6 | **Game page only:** not on the shelf, no moment, no feed, not in pacing (D7) |

Game scores become records (§4).

#### S · Social and teacher (5). Header "Together" / "ביחד"

| id | en / he | Trigger | Tiers | Fact |
|---|---|---|---|---|
| S01 | Friends / חברים | max(`counts.friends`, friends list length), the `AchievementExtra.friends` source (achievements.ts:133) | 1 · 5 · 10 · 25 | "{n} friends · {date}" |
| S02 | League / ליגה | `settings.bestLeague` (progress.ts:333) ≥ 4 / 5 / 6 / 7 (league.ts:27–30: ♭7, 9, ♯11, 13) | ♭7 · 9 · ♯11 · 13 | "{symbol} league · {date}" |
| S03 | Assignments Done / משימות שהושלמו | `settings.assignDone`, a **new mirror**: assignment id → local day, written when `classesFromRaw` (classes.ts:92) returns a member assignment with `done` (classes.ts:136) whose required channel was met (`meetsChannel`, assignChannel.ts:25) | 1 · 10 · 30 · 100 | "{lesson} · {class} · {date}" |
| S04 | Between Lessons / בין השיעורים | gaps between consecutive class lesson days, `settings.classLessons` (a **new mirror** of the TV lesson objects' days), in which ≥ 3 items became closed (the 3rd counted `passLog` date in the gap) | 1 · 5 · 15 · 40 | "{n} closed before {date}" |
| S05 | Shared and Learned / שיתוף שנלמד | `progress.granted` keys matching `^ded:.+:from$`: the sharer's bonus after a friend closed a shared phrase (progress.ts:91–93, engine/encore/gifts.ts) | 1 · 5 · 15 | "{friend} · {phrase} · {date}" |

S03 and S04 stay off the shelf (no empty family) until their mirrors land (B7).

#### K · Kept curated specials (outside the 70; ids unchanged so existing log entries carry over)

| id (kept) | en / he (renamed) | Trigger (unchanged rule, §2.4 exclusions added) |
|---|---|---|
| `tech:g-vibrato` | Vibrato Range / טווח ויברטו | badges.ts:788 |
| `tech:g-jukebox` | Every Strum Pattern / כל תבניות הפריטה | badges.ts:807 |
| `tech:g-bassist` | Every Bass Shape / כל צורות הבס | badges.ts:810 |
| `tech:g-bass:exam-<board>` ×5 | "{Board} Covered" / "{Board} מכוסה" (Trinity, RSL, Bagrut, Berklee, ABRSM). The fact says "Every bass stage that covers {board} closed — not an exam result" | badges.ts:853–862 |
| `tech:g-bass:summit-jazz`, `…-prog` | Jazz Summit / פסגת הג׳אז; Prog Summit / פסגת הפרוג | badges.ts:864–876 |
| `tech:g-bass:setlist` | Set List / רשימת שירים | badges.ts:878–887 |

- **Family:** K items show under D (depth), in their course.
- **Voice's curated milestones are V01.**
- **"Exam ready"** becomes "Covered", because a badge claims content, never an exam result (PM §2.4).

**Total:** 70 definitions + 6 kept (12 instances).

---

## 2. The engine

### 2.1 API (`src/engine/badgeEngine.ts`, new; pure)

```ts
export interface EarnedBadge { key: string /* 'F04', 'P02#3', 'L02:keys:technique:3' */; def: BadgeDef; inst?: string; tier: number; at: string; fact: FactArgs }
export interface NextUp { def: BadgeDef; inst?: string; tier: number; remains: Remains; into: number /* 0..0.92 */ }
export interface BadgeEval { earned: EarnedBadge[]; next: NextUp[]; records: BadgeRecords }
export function evaluateBadges(progress: Progress, settings: Settings, now: Date): BadgeEval;
export function badgeLogAfter(log: BadgeLog | undefined, ev: BadgeEval): { log: BadgeLog; newly: EarnedBadge[] };   // add missing keys, earliest date
export function releaseArrivals(log: BadgeLog, shown: BadgeLog | undefined, now: Date, o?: { firstWeekDays?: number }): { shown: BadgeLog; arrivals: string[] };
```

- **Earned.** Every `(def, inst, tier)` whose threshold the measured value meets.
  - `at` is the evidence date where the value exposes one: the take's `passLog` / `history` date, the day of the streak, the LevelUp `at`, the result's `completedAt`. Otherwise it is `now`.
  - **Tier upgrades:** reaching tier 3 also yields tiers 1 and 2 if they are missing. Each tier is a key, `#1` … `#4`. A jump awards every tier passed through, each with the same `at`.
- **No XP (O2).** The engine writes no XP, Momentum or league points. `badgeLogAfter` touches only `progress.badges`.
- **Idempotent.** `badgeLogAfter(badgeLogAfter(L, ev).log, ev).log` equals `badgeLogAfter(L, ev).log`. Keys are never removed.
- **Sync-safe.** `mergeBadgeLog` (badges.ts:1272) unions with the earliest date, unchanged. A new `progress.badgeShown: BadgeLog` (arrival dates) merges the same way. The merge also **drops keys that aren't in the catalogue**, so an old device can't re-upload retired ids (§2.7).

### 2.2 The log and arrivals

- **`progress.badges`**: key → ISO date earned.
- **`progress.badgeShown`**: key → ISO date it arrived on the shelf. The shelf shows only arrived keys. The fact line uses the earned date.
- **`releaseArrivals`** (D2) picks the waiting keys (earned, not shown), in this order:
  1. priority L > F > D/T > C/R/E/B/V/K > P > S/G;
  2. **aging**: every 2 weeks of waiting lifts a key one step;
  3. then the earned date.

  It releases up to the week's remaining budget: 6 per ISO week, or the number of practice days in the learner's first week (at most 6). In weeks 1–6 (counted from the first practice day), if a release would empty the queue while releasing ≥ 2, the lowest-priority non-Level key stays in reserve for the next week that would otherwise get none.
- **The first derivation is silent** (§2.7): everything earned then arrives at once, with `shown = at` and no moment.

### 2.3 The context (`badgeCtx(progress, settings, now)`)

Built once per evaluation and memoised on the progress object (as `derived` is today, badges.ts:132). It holds:

| Field | From |
|---|---|
| `items` | `drillItems` with the test tallies subtracted (§2.4) and a parsed `kind` per family shape (§8 F11) |
| `closed`, `clean` | §1.1 |
| `days` | practice days (§2.4) |
| `weeks` | `weekStart` (practiceTime.ts:309) buckets |
| `levels` | `areaLevels()` / `courseLevelOf()` / the `LevelUp` log (PM §2.1–§2.8) |
| `ladders` | per technique level, lick and piece, from `catalog()`, `guitarCatalog()`, `LICKS`, repLibrary, with `settings.drillSettings.keyOrder` |
| `rep` | `repertoireOf(p)` (rankBadges.ts:16) |
| `path` | `settings.pathFacts` |
| `ear` | PM §3: cold trials, secured topics |
| `vocal`, `counts`, `games`, `social`, `streak` | the stored fields cited per row |

The context reads no Elo at all (PM §2.6).

### 2.4 Exclusions (applied in the context, so no definition can forget them)

| Excluded | How |
|---|---|
| Placement | `ratingEvents` with `set` (rating.ts:50); history rows with lessonId `placement`; `placementUnlocks`; `placedTier` changes (not LevelUps, PM §2.8) |
| Level test | a new `ItemState.test?: { n; clean; sight; fresh; at }`, written by `applyTake` when `TakeOpts.test` is true (ladder.ts:21; set at Drills.tsx:3358 and :3423). Readers subtract it. An item whose every clean take is a test take is not clean, and its `firstClean` is ignored. Ear: PM §3A.4's seeded rounds are LevelUps (they count); the level test's Ear answers carry `set` or a test flag (PM §3A.4) |
| XP-only rows | `isXpOnly(lessonId)` (xpOnly.ts): bonuses, unit-mastered rows, gifts |
| Off-app logs | `isLog(lessonId)` (practiceLog.ts:24) rows; ledger buckets with `q === 'offapp'` or kind `tool` (practiceTime.ts:296) |
| Demo and Listen-first | They are not takes: Show me / Listen first sound the item without a take (`lastSoundAt`, types.ts:1212). The next take is never fresh (`lookedAt`, :1214, `defaultChannel` channel.ts:24). Guard B6 asserts a demo play adds no take and no channel tally |
| Known material for ear and reading | E01, E02, F06, F07 and B01's By ear / Sight-reading areas read only `ear-fresh` / `page-sight` (AUDIT-FRESH-ITEMS R1–R5; PM §3A) |
| Own drills | family `custom` (as `techniqueOf`, rankBadges.ts:31) |
| Hidden or unverified content | items of families or levels not on show (`levelShown`, badges.ts:985) never appear in Next up |

### 2.5 Next up

At most 3 rows, in the active course plus general. Rows are non-hidden definitions whose next tier is **started**: value > 0, and above the previous tier where there is one.
- Firsts never appear.
- Levels never appear (they are previewed in the area rows, O3).
- G02 never appears.

`remains` gives the wording: "2 more keys" / "עוד 2 סולמות", "3 more steady weeks" / "עוד 3 שבועות יציבים", "♩8 to go" / "עוד ♩8". It is never a ratio. `into` = progress to the next tier, **clamped to 0.92** (promotion-not-full-bars). Rows are sorted by `into`, then by family priority.

### 2.6 Where it runs (never blocking a take)

- **Today:** the badge refresh is the effect at App.tsx:1788–1817. It runs after every save (`progress.drillItems` change) and opens the overlay whenever the route isn't `lesson` (App.tsx:4985–4992). **That is mid-drill-session (bug §8 F5).**
- **New:**
  - The effect calls `evaluateBadges` inside `requestIdleCallback` (fallback `setTimeout(…, 0)`), after `store.saveProgress` has resolved. It is never in `take()` (App.tsx:2199), so a take's save and feedback never wait.
  - It writes `badges` and `badgeShown` with one `patchProgress`.
  - Arrivals are queued for the unlock moment (§6). The moment appears only at a block or session end, after a lesson, or on a non-practice route.
  - **Cost budget:** ≤ 15 ms on a mid phone for 3,000 items. The ladders are memoised by `drillItems` identity.

### 2.7 Migration (local; no users, no notices)

1. **Map, then drop.** Old `progress.badges` keys with a successor become the new key with the old date:

   | Old | New |
   |---|---|
   | `special:first:<c>` | `F01:<c>` |
   | `tech:clean-10` | `F02` |
   | `special:hat-trick` | `F20` |
   | `tech:lick-first` | `F12` |
   | `tech:tx-first` | `F11` |
   | `tech:g-bend-tune` | `F15` |
   | `tech:g-barre` | `D07` |
   | `tech:g-five-boxes` | `D06#1` |
   | `tech:g-caged` | `D06#2` |
   | `tech:g-changes-30` / `-60` | `T04#1` / `T04#3` |
   | `tech:even-3` / `even-2` | `D05#2` / `D05#3` |
   | `tech:lick-10` | `D08#1` |
   | `special:rep:<c>:first-standard` | `F13:<c>` |
   | `special:rep:<c>:five-standards` | `R01:<c>#2` |
   | `special:rep:<c>:advanced` | `R02:<c>` |
   | `special:unit-mastered` | dropped (PM §5 changes the seal rule; C02 re-derives) |
   | `tech:voice:milestone:<m>` | `V01#<1–4>` |
   | `season:first` / `three` / `year` | `P05#1` / dropped / `P05#4` |
   | streak specials | `P01` re-derived |
   | the kept K ids | unchanged |

   Every other old key is dropped. Old `progress.awards` (progress.ts:126) is dropped after mapping `streak` → P01 and `friends` → S01 tiers by value (re-derived).
2. **The first derivation is silent** (as PM §10.1 step 5): no moment, no SessionEnd line, no feed post, no toast. `badgeShown = badges` for everything earned at that moment.
3. **Sync** filters to catalogue keys (§2.1). `awards` and `trophies` (Settings, progress.ts:436) stop syncing.
4. **The why for dropping (D3):** no users exist. The owner's two calibration accounts re-derive every measurable badge from data, with evidence dates. A hidden legacy list would add a synced field that nothing reads, plus an allow-list in every guard.

---

## 3. Retirement inventory and guards

**Every row below goes in B4**, in the same release as the shelf (§9), so the shelf never shrinks (PM §6.12 constraint 4).

### 3.1 Generated families (badges.ts)

| Family | Count (HEAD, by script) | file:line |
|---|---|---|
| Area titles `area:<a>:<tier>` | 48 | `AREA_TITLES` :182–192, `TIER_ICON` :193, `areaBadges` :195–214 (PM §6.12 already) |
| Skill levels `skill:<k>:<lv>` | 108 | `SKILL_LEVELS` :219–224, `SKILL_TITLES` :254–282, `skillBadges` :286–309 (PM already) |
| Sub-skills `sub:<id>` | 120 | `SUB_MASTERY` :313, `SUB_HONOURS` :314–323, `subBadges` :324–340 → C03 |
| Family levels `tech:<f>:<lv>` | 946 | `PIANO_BADGE_FAMILIES` :349, `GUITAR_BADGE_FAMILIES` :350, `BADGE_FAMILIES` :351, `FAMILY_ICON` :468, `FAMILY_TITLES` :572–699, `familyLevelCount` :700, `levelTone` :701, generator :989–1004 → L02 |
| Around the Clock `tech-keys:<f>` | 95 | `KEYS_FAMILIES` :353, :1005–1014 → F09 / D01 |
| Bass milestones `tech:g-bass:<f>:<lv>` | 149 (incl. 8 kept K) | `FIRST_NAMES` :817–823, `bassBadges` :826–846 (milestones go, exams / summits / set list kept as K) |
| Drum milestones `tech:drums:<f>:<lv>` | 78 | `drumBadges` :894–915 |
| Voice milestones `tech:voice:<f>:<k>` | 78 (incl. 4 milestones → V01) | `voiceBadges` :920–938 (families go; `MILESTONES` :939–946 → V01) |
| Pianist's ear `tech:k-ear:<n>` | 3 | `KEYS_EAR_ITEMS` :953, `keysEarBadges` :954–970 (`keysEarClean` :972 stays if E01 needs it, else goes) |
| Evenness, clean count, tempo records | 8 | :1015–1065 → D05, F02 |
| Guitar specials | 9 (3 kept K, 6 → F14 / F15 / D06 / D07 / T04) | `guitarSpecials` :773–812 |
| Licks / transcription | 5 | `lickBadges` :716–728 → F11 / F12 / D08 / E03 (`lickKeysClean` :705 reused) |
| Game tiers | 1 + 3 + 12 | `TIER_TONE` :1087, `COURSE_TIER_NAME` :1088, `tierBadges` :1089–1100 → G01 |
| Per-game `special:game:<g>:<t>` | 96 | gameBadges.ts: `GAME_BADGE_GAMES` :28–72 (titles), `TIERS` :74–78, `gameBadgeSeeds` :99–123, `gameBadgeCourse` :126–131. `gameClearedIndex` :81 stays (G02) |
| Repertoire, first session, units | 18 + 6 + 3 | `repBadges` :1103–1108, `firstBadges` :1111–1115, `unitMasteryBadges` :1121–1125 |
| Specials (volume and clock) | 16 | `specialBadges` :1127–1149: `dawn-chorus` :1141, `midnight-jazz` :1142, `weekend-warrior` :1143, `marathon` :1144, `bullseye-day` :1145, `swiss-army-ears` :1140, `seven-seas` :1139, `weekly-ritual` / `iron-routine` :1137–1138, streaks :1133–1136, `grand-tour` / `renaissance` / `hall-of-fame` :1146–1148; `derived` dawn / night / weekend :172–174 |
| Seasons | 7 | `ss` :1153, `seasonBadges` :1162–1170 → P05 |
| Catalogue plumbing | — | `BadgeCat` / `BADGE_CATS` / `BADGE_CAT_NAME` :32–41, `BadgeInput` :44–85, `Badge.tone` :103, `AREA_COURSE` :1176, `badgeCourse` :1191–1223, `BADGES` :1227, `badgeCounts` :1232, `badgeStates` / `earnedBadges` / `badgeProgress` / `earnBadges` :1245–1271. **Kept:** `mergeBadgeLog` :1272, `BadgeLog` :1243 |
| rankBadges.ts | — | `refreshRanksBadges` :67 (PM G1-a), `badgeInputOf` :43. `techniqueOf` :26 stays (Arcade), `repertoireOf` :16 stays |

**Total generated:** 1,784 badges on HEAD (`area 48, skill 108, sub 120, technique 1,346, special 155, season 7`), computed by script from `BADGES` / `badgeCounts()`.

### 3.2 Awards (achievements.ts), every rule

All 39 `RULES` rows (:90–140) leave. Successors:

| Rule (line) | Successor |
|---|---|
| `first-lesson` :92 | F01 |
| `ten-lessons` :93 | — (volume) |
| `days` :94 | P02 |
| `streak` :95 | P01 |
| `all-lessons` :96 | — |
| `units` :98 | C02 |
| `steps-test` :99 | — (counted in C01) |
| `checkpoints` :100 | — |
| `area-level` :102, `all-areas` :103, `overall` :104 | L02 / L04 (PM already) |
| `perfect-lesson` :106 | — |
| `fine-pitch` :107 | E05 |
| `mode-ear` :108 | — (Ear levels) |
| `vocal-ladder` :110, `mode-singer` :111 | — (voice L02) |
| `octave-leap` :112 | V03 |
| `steady-8` :113 | V02 |
| `even-vibrato` :114 | — |
| `range-map` :115 | V04 |
| `first-tuneup` :117, `tuneup-5c` :118 | — (a tool, not practice) |
| `fretboard-all` :119, `eq-third` :120 | — (counters never written) |
| `flight-100` :121 | — |
| `echo-10` :123, `beat-10` :124, `highway-fc` :125, `name-tune-900` :126, `tf-40` :127 | records (§4) |
| `puzzle-gold` :128 | E06 |
| `league-ninth` :130, `league-13` :131 | S02 |
| `duels-won` :132 | — (never written) |
| `friends` :133 | S01 |
| `pitch-memory` :135, `pitch-memory-10c` :136 | E04 |
| `learned-10` :138, `learned-all` :139 | — (listening, not measured practice) |

**Also leaving from achievements.ts:**
- `AwardCategory` :14–15
- `TierName` :16
- `LEVEL_BANDS` :74 (PM G1-c)
- `tierNames` / `tierName` :144–148
- `earnAwards` :196
- `firstAwardsLine` :213
- `firstLaunchAwards` :218
- `mergeAwards` :225

**Emoji literals in RULES** (mature-clean-ui; noEmojiIcons.test.ts should have caught these): every `icon:` value in :92–139 (🎵 📚 🔥 ⚡ 🗺️ 🧩 ✅ 🏁 📈 🧭 🎯 ⭐ 🎚️ 👂 🎤 🎼 🦘 🧘 〰️ 📏 🎸 🎛️ ✈️ 🔗 🥁 🛣️ 🎶 🥇 👑 ⚔️ 🤝 🧠 🎓, ✓✗). The file goes, and they go with it.

### 3.3 UI pieces

| Site | What leaves |
|---|---|
| BadgeUnlock.tsx:22–30 `TX` | "New badge!" / "תג חדש!", "Nice!" / "יופי!", "Rank up!", "+{n} more" |
| BadgeUnlock.tsx:33–37 `PARTICLES` | the 14-particle burst |
| BadgeUnlock.tsx:65–67 | the `UNLOCK_MS` auto-advance |
| BadgeUnlock.tsx:82–84 | the celebrating Toni |
| BadgeUnlock.tsx:150, :154 | the `i/N` counter; the metal note (`TIER_NAME[b.tone]`) |
| BadgeUnlock.tsx:124–159 `BadgeUnlock` | replaced by `BadgeCard` (§6) |
| BadgeUnlock.tsx:160–198 | `RankUpUnlock` / `nextGoal` (PM already). **The overlay host stays** (PM §6.11) as `ui/UnlockHost.tsx` |
| Badges.tsx:32–52 `BX` | incl. `tierNames` Bronze / Silver / Gold :44–48 and "Area ranks" / "Unranked" :34, :40 |
| Badges.tsx:57–107 | `RankCrest`, `AreaRanks` (PM) |
| Badges.tsx:111–135 `ChallengeCard` | moves to challenges (PM §6.13) with I · II · III tiers and no `value / next` counter (:131) |
| Badges.tsx:154–174 `shareBadge` | the metal line :168 |
| Badges.tsx:176–214 `BadgeTile` | the `v / goal` counter :199, metal tone :191, full-width bar :194 |
| Badges.tsx:222–313 `BadgesView` | "got / total" :249, category counts :274, group counts :298 |
| Badges.tsx:315–320 `groupName` | — |
| Stats.tsx:150–161 award strings | incl. metal `tiers` :161 |
| Stats.tsx:176–218 `AWARD_TEXT`, `awardName`, `awardHint` | — |
| Stats.tsx:220–230 `TIER_GLYPH`, `TierBadge` | — |
| Stats.tsx:329–334 | the awards tab content → `<BadgeShelf>`. The tab id stays `awards` and is relabelled "Badges" / "תגים" (Stats.tsx:91) |
| Stats.tsx:962–996 `AwardCard` | — |
| Stats.tsx:998–1042 `AwardsView` | the "got / total" at :1012 |
| Stats.tsx:1044–1069 `TrophyCase` | — |
| Stats.tsx:1076 `TIER_HEX` | — |
| Stats.tsx:1124 `shareAward` | — |
| Stats.tsx:1250, :1303–1309 | month review "Awards" → "Badges this month" from `badgeShown` (names only) |
| Extras.tsx:155–… `AchievementsScreen` | the `achievementsCount` "{n} of {m}" (strings.ts:795, :1729); App.tsx:5404 route `achievements` |
| App.tsx:1652–1677 | the awards effect, `firstLaunchAwards`, `setAwardToast` award toast |
| App.tsx:1788–1817 | ranks + badges effect → §2.6; the first-run toast "N badges from before…" :1810 |
| App.tsx:1813–1814 | `setUnlock` / `feedPost` with badges → §6 |
| App.tsx:4320 | `onPin` trophies |
| App.tsx:4360, :4364 | `ChallengeCard`, `BadgesView` props |
| App.tsx:4985–4992 | the unlock render → `UnlockHost` with §6 timing |
| BadgeArt.tsx:29–47 `METALS` | — |
| BadgeArt.tsx:1882–1901 `subPip` / `techLevel` | — |
| BadgeArt.tsx:1927–1935 metal `FRAMES` per `BadgeCat` | — |
| BadgeArt.tsx:1995 `PAPER_TIER` | — |
| BadgeArt.tsx:2163 `tierGlow` | — |
| BadgeArt.tsx: `GLYPHS` keys for retired ids | replaced by `BadgeDisc` (§5.7). The family and course glyphs worth keeping move into the Paper kit |
| paper/Gallery.tsx:5, :275; studio/ElementsGallery.tsx:5, :33 | dev galleries: read `BADGE_DEFS` |
| socialRound.ts:75–78 `BIG_TONES` / `feedWorthyBadge` | replaced by `def.feed` (§6.6) |
| socialRound.ts:88 | `MilestoneEvents.badges` → `EarnedBadge` keys |
| socialRound.ts:136–139 | `activityText` 'badge' via the catalogue |
| sync.ts:59 | `mergeAwards` |
| sync.ts:61 | `mergeBadgeLog` (kept) + the catalogue filter + `badgeShown` |
| Settings | `awardsInit`, `trophies` (progress.ts:436) |
| Progress | `awards` (progress.ts:126); counters only awards read: `fretboardAll`, `eqThird`, `duelsWon`, `tempoRecords` (stats.ts:55–80; their writers progress.ts:1058) |

**Tests.** 50 test files import a retired module. Find them with:

```
grep -rlE "engine/(badges|achievements|gameBadges|rankBadges)'|ui/(Badges|BadgeUnlock|BadgeArt)'" tests
```

The list includes badges.test.ts, badgeArt.test.ts, extras.test.ts, stats.test.ts, socialRound.test.ts and 45 content tests that assert a `FAMILY_TITLES` / `KEYS_FAMILIES` entry for each new family.
- **The content assertions are deleted.** Under the new catalogue a new family needs no badge table.
- **badges.test.ts and badgeArt.test.ts are rewritten** for the new modules.
- **The course-change checklist item "badges"** (memory: course-change-checklist) becomes: "check F16 / F17 / F06's family lists when adding a family".

### 3.4 Alignment with SPEC-PROGRESS-MODEL §8 (no duplication, no contradiction)

| PM item | This spec |
|---|---|
| §6.12 "What leaves (rank-based)" | Included in §3.1–§3.3. PM's rows stand and are executed here |
| §6.12 "Renamed" (game badges, the metal-free titles table, `BadgeTone`, award and challenge tiers I–IV) | **Superseded:** those badges are deleted, not renamed. The only renames that survive are the K specials (§1.3) and the challenge's I · II · III (PM §6.13). `BadgeTone` isn't needed: tiers are pips |
| §6.12 placeholder constraints 1–4 | Met: no retired word (B1 + G2); level badges via `levelLabel` + `AxisName` (D9); every level passed through (L02); same-phase landing (B3 + B4 ship together) |
| §8.1 `TIER_TONE` badges.ts:1087 | deleted (§3.1) |
| §8.7 b–e badges.ts lines (:439–441, :810, :833, :842, :900, :909, :926, :941, :956, :1000, :1090) | deleted with their families; no rename work left |
| §8.9 badges.ts:1087–1100, gameBadges.ts:74, :110 | deleted |
| §8.10 badges.ts:37, :184–190, :281, :313–322, :596, :624, :657, :671, :821, :1122–1124, :1169; badges.ts:885 | deleted; the set-list "דרגות" goes with the K rename |
| §11 phase 5 "the badge renames and tones (with the ANALYSIS-BADGES families …)" | replaced by this spec's B3 + B4, which PM phase 5 waits for |
| G2-a metals, G2-a2 master | apply unchanged; B1 adds badge-specific fixtures, not new word lists |

### 3.5 Guards (`tests/badgesGuard.test.ts`, the PM §9 style, through `tests/guards/ast.ts`)

| Rule | Check | Fixtures (negatives must pass) |
|---|---|---|
| B1 no metal words | For every `BadgeDef` name, fact, remains and K rename, both languages and the 8 catalogues: no G2-a / G2-a2 word (imported from the G2 lists, never copied). **Static:** no `tone` / `METALS` / `TIER_NAME` import in `badge*.ts` / `Badge*.tsx` | "Jazz Summit" passes; "Gold Star" fails |
| B2 no "x / y" on the shelf | **Render** (he, en; 320 and 390) of `BadgeShelf`, `BadgeCard`, the records strip, the share-card text: no text node matches `/\d+\s*\/\s*\d+/`, `/\d+\s*(of|מתוך)\s*\d+/`, and no bar `width` > 92 % except a tier IV badge's own pips | "♩72" passes; "4 / 645" fails |
| B3 measured trigger | Every def has a non-empty `reads` ⊆ `MEASURED_FIELDS` (an exported allow-list: `drillItems`, `vocal`, `ratingEvents` (non-set), `lessons`, `history` (filtered), `statsDays.am`, `sessions`, `counts.{rushBpm, evenCv, pitchCents, steadySec, pitchMemoryDays, friends}`, `gameTiers`, `puzzles`, `granted`, `pathFacts`, `courseStart`, `improvBest`, `lickBook`, `bestLeague`, `assignDone`, `classLessons`, the LevelUp log). **Banned:** `statsHours`, `counts.{tempoRecords, drillClean, lessons, perfect}`, `xp`, ratings. And for every def, `value(emptyCtx)` is null or zero | a fake def reading `statsHours` fails |
| B4 unique ids | `BADGE_DEFS` ids unique; every generated key unique across instances and tiers; K ids unique and not colliding | — |
| B5 name length | plain names: ≤ 3 words and ≤ 22 characters in en, he and each catalogue (translated names ≤ 26 characters); composed names use only `AxisName` / `levelLabel` / `LEVEL_WORDS` (AST: no string literal in a composed name) | "Shared and Learned" passes |
| B6 never from placement or the test | Fixture learners: (a) placement only (`set` events, `placedTier` 5, placement history row); (b) one level test with clean sight and fresh takes; (c) a Show me + Listen first, then nothing. `evaluateBadges(...).earned` is empty for (a) and (c); for (b) it holds only F01 (the session) and nothing reading `drillItems` | — |
| B7 hidden firsts | No `hidden` def appears in `next`, in "Next up" render, or in any locked tile; the shelf never renders an unearned F | — |
| B8 no XP | `badgeLogAfter` / `releaseArrivals` never change `xp`, `granted`, `paidBonuses` or `weekGains` | — |
| B9 no emoji | No emoji code point in `badgeCatalog.ts`, `badgeEngine.ts` or `Badge*.tsx` (the noEmojiIcons.test.ts rule, extended) | — |
| B10 idempotent and sync | `badgeLogAfter` twice equals once. `merge(a, b) === merge(b, a)`; earliest date wins; retired keys are filtered | — |

**Modes.** Report mode from B0; fail mode from B4.

---

## 4. Records strip

**Where.**
- Progress → Badges, below "Earned".
- A two-record line on Profile (the longest streak and one instrument record).

Records are personal bests, not badges: no moment, no pip, no feed.

| Record | en / he label | Value | From |
|---|---|---|---|
| Longest streak | Longest streak / הרצף הארוך ביותר | "{n} days" / "{n} ימים" | `streakState(...).best` (streak.ts:92) |
| Best week | Best week / השבוע הטוב ביותר | "{h} h {m} min · week of {date}" | max of `sessionTotals.bestWeek.ms` (practiceSession.ts:38) and the best ISO week of Σ `statsDays.am` |
| Fastest clean | Fastest clean / הנקי המהיר ביותר | "{family}: ♩{bpm}", ≤ 3 rows, the course's 3 most-played families (by takes) | max non-test `cleanBpm` over items at ≥ 95 % of their target |
| Drum records | Kit records / שיאים במערכת | "{level}: ♩{bpm}" ≤ 2; "Rudiment Rush: ♩{bpm}" | `levelRecord` (drumRecords.ts:19); `counts.rushBpm` |
| Right-answer run | Longest run of right answers / רצף התשובות הנכונות הארוך ביותר | "{n} in a row" | `records.run.n` (stats.ts:86) |
| Game best | Furthest game stage / השלב הרחוק במשחק | "{game}: `stageLabel(n)`" | max `gameClearedIndex` (gameBadges.ts:81) |
| Memory chains | Longest echo chain / שרשרת ההד הארוכה | "{n} notes" / "{n} beats" | `progress.games.melody` / `.rhythm` (progress.ts:101) |

**Rules.**
- A row shows only when its value exists and is ≥ 1 (no-discouraging-zeros). With no rows the strip is absent.
- Numbers sit in `<bdi dir="ltr">`; a date shows as a caption.
- Records count only measured play: test takes are excluded; for drums, `cleanBpm` means non-test.

---

## 5. The shelf (Progress → Badges, `ui/BadgeShelf.tsx`)

**Layout.** One column, 16 px gutters, cards on `--card` with `--radius` and `--shadow-s`. Card titles use `--st-card-title`. Filter by course with the existing segmented control: "This course · {course}" / "All courses" (Badges.tsx:236–244 pattern, `data-badges-all`). Order, top to bottom:

### 5.1 Recent

**Header.** "Recent" / "לאחרונה".

The last 3 arrivals (by `badgeShown` date). Each is a 72 px `BadgeDisc`, then the name, then the fact line, e.g. "C major · hands together · ♩72 · 3 Dec" / "דו מז׳ור · ידיים יחד · ♩72 · 3 בדצמ׳". A key that arrived after its earned date shows the earned date. Tapping opens the source (§5.6).

### 5.2 Next up

**Header.** "Next up" / "הבאים בתור".

At most 3 rows (§2.5). Each row:
- the 40 px disc in its outline state;
- the name;
- `remains`, e.g. "2 more keys" / "עוד 2 סולמות";
- a bar on `--st-tonal`, filled with `--st-tonal-ink`, ≤ 92 % wide.

No numbers like "3/5" appear (B2). The card is absent when there is no row.

### 5.3 Earned by family

**One card per family** with an earned badge, in priority order:

| Family | en / he header |
|---|---|
| L | `LEVEL_WORDS.levelsFamily`: Levels / רמות (G7) |
| F | Firsts / ראשונים |
| D | Depth / עומק |
| T | Tempo / טמפו |
| C | Path / מסלול |
| R | Pieces & songs / יצירות ושירים |
| E | Hearing & reading / שמיעה וקריאה בתווים |
| B | Breadth / רוחב |
| V | Voice / קול |
| P | Persistence / התמדה |
| S | Together / ביחד |
| G | Games / משחקים |

**Headers** show a count only: "8 badges" / "8 תגים" (`<bdi>`). One badge: "1 badge" / "תג אחד". Never "of N".

**Tiles.** A 64 px disc, the name, and the tier pips: filled for earned tiers, one outline pip for the next tier when the def has one, nothing beyond. The tile renders pips only. The tier is named for screen readers in the disc's `aria-label`: "II of IV" / "II מתוך IV". B2 checks rendered text nodes, not `aria-label`. The word "דרגה" is never used (G2-e).

**The Levels card** groups by area. Each area shows only its highest level: `<AxisName> · <LevelName n>`, with the earlier levels in the item's detail sheet. Course levels come first.

### 5.4 Records

The strip of §4.

### 5.5 Empty state

With no arrivals in the selected course:
- "Your first badges come with your first exercises." / "התגים הראשונים מגיעים עם התרגילים הראשונים."
- one small button, "Start practising" / "להתחיל לתרגל", that opens Today.

No count, no locked tiles, no hint at hidden firsts.

### 5.6 Links to sources (`def.source`)

| Family | Opens |
|---|---|
| F, T, D (items) | the item page (drills route with the item id; the item's key) |
| L | the area row in Progress (PM §6.2) |
| C | the path node / unit |
| R | the repertoire item or My song |
| E | E01 / E02: the channel view in Over time; E03: the transcription coach; E04 / E05: the Ear area |
| V | the vocal level |
| G01 | the course games list |
| S | Friends / the class |
| P | Progress → Over time |
| K | the family hub |

The detail sheet (tap and hold, or the tile's "More" button) shows the name, all earned tiers with their dates, and the fact line. It shows nothing about locked tiers except the next one's `remains`.

### 5.7 The disc (`ui/BadgeDisc.tsx`, Paper language)

- **Shape.** Three stacked tonal sheets (paper kit `src/ui/paper/kit.ts`), with no outlines (icon-language-paper).
- **Glyph.** One per family (12) plus the course glyph as a small corner tab.
- **Tier** is shown by pips under the disc, never by colour alone.
- **Colours.** Families take the v2 palette as their sheet hue: F lemon, L purple, P teal, T tangerine, D lilac, C sky, R pink, E sky, B teal, V teal, G lilac, S pink. Each sheet stack is light-on-dark in dark theme and dark-on-light in light theme. **No yellow-on-white and no pale-yellow behind a glyph** (readable-contrast): F's lemon sheet carries an ink glyph (`--ink-c` #1e1033), never white.
- **States.** Earned = full colour. Next up = outline state (`--line-strong` sheet, `--ink-dim` glyph).
- `scripts/contrast.mjs` and `scripts/yellow.mjs` must pass on the shelf and the card.

### 5.8 Sharing

- A "Share" chip sits on an earned tile's detail sheet.
- The card is 1080 × 1080 through `shareCanvas` (Stats.tsx:1079 `shareCanvas` stays). It shows the disc rendered to canvas, the name (700 64px), the fact line (40px, `#ddd3f5`), the earned date and the course, the tier as a roman numeral, and the "ToneTurn" wordmark.
- There is no metal, no "Badge unlocked!", no emoji.
- The file name is `toneturn-badge-<slug>.png`.
- Firsts are shareable by the learner. Sharing is the learner's act, not a feed post.

---

## 6. The unlock moment

### 6.1 Queue and timing

- Arrivals (§2.2) wait in `unlockQueue`.
- **Shown:** at the end of a block or a session, after a lesson's result screen, or on a non-practice route after a save.
- **Never shown:** during a take, a count-in, a coach run (`useCoachQuiet`), or while a practice run is active on drills / licks / vocal / game routes (fix §8 F5).

### 6.2 One per session

- At most one card per practice session (`SessionRecord.id`). Outside a session, at most one per local day.
- **If a Level-up moment is due** (PM §6.11), it leads. The badge becomes one line inside it: "Also: Hands together" / "וגם: ידיים יחד". If it is a Level badge, the line is the area's level (as PM §6.11 already lists).
- **Otherwise one `BadgeCard`** shows, choosing the highest by priority L > F > D/T > C/R/E/B/V/K > P > S. G02 never gets a card.
- **The rest** go to SessionEnd as one line: "+2 badges on the shelf" / "‏2 תגים חדשים על המדף", linking to Progress → Badges. Outside a session, the rest only get the shelf's "new" dot. **No toast** (no-active-users).

### 6.3 The card (`ui/BadgeCard.tsx` in `UnlockHost`)

Following prototype slide 6 (`.lu`):

| Part | Rule |
|---|---|
| Background | `#1a0d30`, full-screen, `dir` per locale |
| Disc | `BadgeDisc` 120 px, centred. The sheets stack in one after another (≤ 0.8 s in all) with the paper-motion "event" easing (`playIcon`, paper/motion.ts) |
| Kicker | "Badge · Piano" / "תג · פסנתר", 12 px, letter-spaced, `#c9bbef`. General badges: "Badge" / "תג" |
| Title | the name, 700 28 px, white. Composed L names render `AxisName` + `LevelName` |
| Fact | one line, 14 px, `#ddd3f5`, ≤ 2 lines at 320 px |
| Tier | pips for tiered badges (I–IV), with the numeral in `<bdi>` for screen readers |
| Action | one "Continue" / "המשך" button, 52 px, `--lemon` with `#1e1033` ink (the slide-6 CTA) |
| Never | particles, auto-advance, a celebrating Toni, confetti, emoji, metal words, "New badge!", "Nice!" |

**Reduced motion** (`html[data-motion='reduced']` or `prefers-reduced-motion`): static disc, 120 ms fade.

**Accessibility:**
- `role="dialog"`, `aria-modal`, `aria-labelledby` = the title;
- one `aria-live="polite"` sentence: "{kicker}. {name}. {fact}";
- focus goes to Continue; Esc closes; focus returns.

**Fit.** The card fits 320 × 720 (PM U11).

### 6.4 Combination with the level-up moment

- They share the same host and the same session budget. A Level-up and a badge in one session give one moment.
- A Level badge never gets its own `BadgeCard`: the LevelUp moment *is* its moment.
- A level jump (PM §2.8) awards every level badge and still shows one moment.

### 6.5 After the card

The badge's tile on the shelf carries a "new" dot until the shelf is opened.

### 6.6 The feed and privacy

**Posted** (as `kind: 'badge'`, `payload: { id: key }`):
- P01–P05 at tiers III–IV, and only when the learner's sharing is `'activity'` (PM §6.13 `canSeeActivity`), under `effectivePrivacy(settings.privacy, birthYear).feed` (App.tsx:1712);
- K summits (`tech:g-bass:summit-*`) under the same condition.

**Not posted as badges:**
- Levels and course levels already post as the PM `level` feed rows (PM §6.13).
- The first standard already posts as a `standard` row (socialRound.ts:111–114).

  So badges add no duplicate rows for them. `def.feed` is `'never'` for L and F13.

**Firsts are private:** `feed: 'never'`. Nothing else is posted.

**Rendering.** `activityText` (socialRound.ts:136) renders "earned a badge: {name} {tier}" / "קיבלו תג: {name} {tier}". A row whose key isn't in the catalogue renders nothing.

---

## 7. Pacing

### 7.1 Targets

Arrivals are counted per ISO week. **Level badges are reported separately:** their cadence is set by the measurement model (PM §2), not tunable here, and they get their own moment.

| Period | AB target | Accepted band (non-Level arrivals) |
|---|---|---|
| Week 1 | about 1 per practice day | 0.6–1.5 per practice day |
| Weeks 2–4 | about 2 a week | 1.5–4 a week |
| Months 2–3 | about 1 a week | 0.75–2.5 a week |
| Months 4–12 | 2–3 a month | 1.5–4 a month |
| Year 2 on | 1–2 a month | 0.5–2 a month |

**Hard rules (all arrivals, Levels included):**
- **H1:** no week in weeks 1–6 without an arrival, for anyone practising ≥ 3 days that week.
- **H2:** ≤ 6 arrivals a week.
- **H3:** a first waits ≤ 2 weeks in the queue.
- **H4:** any arrival waits ≤ 6 weeks.
- **H5:** ≤ 1 card per session.

### 7.2 `tests/badgePacing.test.ts` (B2)

**Learners.** `tests/fixtures/badgeLearners.ts` builds real `Progress` + `Settings` per **course** (keys, guitar, bass, drums, voice, ear) × **persona**:

| Persona | Pattern |
|---|---|
| casual | 3 days, 15 min |
| regular | 5 days, 30 min |
| dedicated | 6–7 days, 60 min |
| returner | 4 days, 25 min, with a 3-week gap at weeks 6–8 |
| daily | 7 days, 20 min |

It runs × 4 seeds; each seed takes about half of the optional branches (improvisation, transcription, licks, repertoire, games, puzzles, social, Encore).

**Writers.** The generator writes takes through the real `applyTake` (ladder.ts:119), results through `applyResult` (progress.ts:866), sessions through `withSessionRecord`, and Ear trials and LevelUps through the PM modules. A day's work is drawn from that course's catalogue in path order.

**Run.**
1. `evaluateBadges` runs at the end of each simulated practice day.
2. `badgeLogAfter` and `releaseArrivals` run as in the app.
3. The test asserts H1–H5 and the §7.1 bands on medians per persona and course.

**The owner's two calibration accounts** (memory: calibration-accounts) are checked by a local script, `scripts/badge-pacing-real.ts`. It runs on exported progress JSON outside the repo and prints the same table. Ids and data never enter the repo or CI.

### 7.3 First run (a model, from the scratchpad)

**The model.** `C:\Users\user\AppData\Local\Temp\claude\c436aed9916024df\7d95a6bd-c8e4-46b3-b5db-c36d5288cc2e\scratchpad\badges\pacing.mjs` (run with `node pacing.mjs`). It is a first version written before the engine exists:
- learners accrue course hours;
- area hours follow unequal shares, and Level L costs 1.6 · L^1.75 area-hours;
- every definition is a threshold over modelled hours or counts, with the tiers above;
- the release queue of §2.2 is included.

It is an upper-bound model: every engaged learner meets every trigger on schedule.

**Thresholds the run changed** (already in §1.3):
- P02 tier I 4 → 3;
- T01 10 → 25;
- C01 10 → 20;
- C02 1 → 3;
- P04 10 → 20;
- E06 1 → 4;
- E01 and E02 10 → 25;
- B01 4 → 8;
- T02 tiers ×1.25 / ×1.5 / ×2 → ×1.5 / ×2 / ×2.5;
- T03 starts later;
- L01 is single (D6);
- G02 is off the shelf (D7).

**Result** (medians over 6 courses × 4 seeds; non-Level arrivals unless marked):

| Persona | Week 1 per practice day | Weeks 2–4 a week | Months 2–3 a week | Months 4–12 a month | Year 2 a month | Level badges, year 1 | Max a week | Max queue | First waits ≤ (wk) | Any waits ≤ (wk) |
|---|---|---|---|---|---|---|---|---|---|---|
| casual | 0.67 | 2.0 | 1.1 | 2.2 | 0.9 | 12 | 5 | 1 | 2 | 3 |
| regular | 1.0 | 3.0 | 2.0 | 2.7 | 1.0 | 29 | 6 | 2 | 1 | 5 |
| dedicated | 1.0 | 3.7 | **3.0** | 2.8 | 1.3 | 53 | 6 | 13 | 1 | 6 |
| returner | 1.0 | 2.7 | 1.0 | 3.1 | 1.3 | 21 | 6 | 1 | 1 | 3 |
| daily | 0.86 | 3.0 | 2.1 | 2.7 | 1.1 | 27 | 6 | 2 | 0 | 6 |

All arrivals, all runs: week 1 1.0 per practice day; weeks 2–4 3.0 a week; months 2–3 2.7 a week; months 4–12 4.7 a month; year 2 2.3 a month.

**Hard rules H1–H4: no failures** in 120 runs.

**Soft:**
- Every band is met except **dedicated, months 2–3: 3.0 a week against ≤ 2.5**. This is the 6-hour-a-week learner earning many tier I badges at once; the queue absorbs it within H2–H4.
- B2 re-checks it on real fixtures. If it still misses there, the fix is to raise D01 / D08 / E01 / E02 tier I, not to widen the band.

**Without the queue (first run):** week-1 bursts of up to 17 badges for dedicated learners, and 4 empty early weeks for casual learners. That is why D2 exists.

---

## 8. Fix list (current bugs; for any piece that survives, and for the writers the new catalogue needs)

| # | Bug (HEAD) | Fix |
|---|---|---|
| F1 | "Contrary Motion" is `tech:scales:5` (badges.ts:573, the 5th title of `FAMILY_TITLES.scales`); scales level 5 is harmonic minor and contrary motion is level 4 (generate.ts:6120). Titles are indexed by array position, not by level | Retired. F05 reads the itemId. Any surviving per-level table is keyed by the catalogue's `level`, never by index |
| F2 | **26 of 98 badge families have a title list that doesn't match their level count**, and 201 levels on show have no badge (script on HEAD e3124be2; AB counted 29 / 198 on an earlier HEAD). Examples: scales 7 titles / 36 levels; harris 7 / 29; k-sharm 7 / 48; k-cadlib 7 / 29; k-lh 18 / 17; g-hlfast 5 / 4. Full list: scales, arpeggios, fingers, control, advanced, harris, jazz, voicings, accomp, k-sixdim, k-bebop, k-reharm, k-vl, k-keys, k-vocab, k-phrase, k-solo, k-tune, k-ctx, k-harrisline, k-lh, k-gig, k-cadlib, k-keylick, k-keyx, g-hlfast | Retired (L02 replaces family titles) |
| F3 | `counts.pitchCents` is never written; `fine-pitch` never fires (achievements.ts:107) | B0 writer in `applyResult` (E05) |
| F4 | `steadySec` is never written; `fretboardAll`, `eqThird` and `duelsWon` are never written (stats.ts:68–75); their awards never fire | `steadySec`: B0 writer (V02). The other three: dropped with their awards |
| F5 | The unlock overlay opens between takes in a drill session: it is gated only on `route !== 'lesson'` and `!coachQuiet` (App.tsx:4985–4987), while the effect runs on every `drillItems` change (App.tsx:1817) | §6.1 timing |
| F6 | Toasts: "N badges from before…" (App.tsx:1810), "N awards from before…" (`firstAwardsLine` achievements.ts:213; App.tsx:1665), the award toast (App.tsx:1673) | Removed; silent first derivation (§2.7) |
| F7 | Discouraging zeros: "got / total" Badges.tsx:249, :274, :298; `v / goal` :199; challenge `value / next` :131; AreaRanks `x/y answers` :84; AwardsView :1012; AchievementsScreen "{n} of {m}" (Extras.tsx:166, strings.ts:795, :1729) | Removed (B2 guards) |
| F8 | Metal words on tiles, share, unlock and challenge: Badges.tsx:44–48, :168, :191; BadgeUnlock.tsx:154; Stats.tsx:161 | Removed (B1) |
| F9 | `tempoRecords` counts every rise of the ladder's goal (progress.ts:1058) | Retired from badges; NewBestTempo stays |
| F10 | `evenCv` takes any clean `RL` take, at any tempo (progress.ts:1059), so a slow take reads as "even" | B0: count only takes at ≥ 95 % of `targetBpm`; `m` gets `bpm` |
| F11 | `cleanItemsOf` (badges.ts:743–756) reads itemId positions, which is wrong for drum ids `d-<fam>:<level>:<kind>:<n>` | The new parser uses `ItemState.family` / `.key` / `.hands`, and `kind` by family shape |
| F12 | Level-test takes count as sight / fresh / clean (Drills.tsx:3358, :3423) | `ItemState.test` (D8). **Cross-spec:** the same takes feed PM §3A's Ear evidence (`ear-fresh`); A-PM-3 (§10) asks §3A to read the test flag too |
| F13 | `feedWorthyBadge` (socialRound.ts:78) posts every `special` badge, including firsts | `def.feed` (§6.6) |
| F14 | Emoji icons in `RULES` (achievements.ts:92–139) | Retired |
| F15 | Hebrew-only weekend default `[5, 6]` for `weekend-warrior` (App.tsx:1795) | Retired |

---

## 9. Build phases

`npx tsc -b` before every commit (memory: typecheck-before-commit). The independent spec-only review runs until clean before B3 (memory: independent-review-before-release, spec-review-until-clean). Phase 0 of PM (`LEVEL_WORDS`, `AxisName`, the guard helper) comes first.

| Phase | Content | Tests |
|---|---|---|
| **B0** writers + guards (report) | `ItemState.test` + `TakeOpts.test` (ladder.ts:21, :119; Drills.tsx:3358, :3423); `ItemState.firstClean`; `statsDays.am` mirror from `measuredMsOn`; `lessons[id].share` and `counts.pitchCents` in `applyResult` (progress.ts:866); `counts.steadySec` in `recordVocal` (progress.ts:1315); `evenCv` rule (F10); guards B1–B10 in report mode with fixtures; extract and translate the new strings into the 8 catalogues (`node scripts/i18n-extract.mjs`, PM M12) | unit tests per writer (round-trip, merge max / min); test-take subtraction; a fine-pitch result fixture sets 25¢ |
| **B1** engine | `badgeCatalog.ts` (70 + K), `badgeEngine.ts` (`badgeCtx`, `evaluateBadges`, `badgeLogAfter`, `releaseArrivals`), `badgeRecords.ts`; §2.4 exclusions | per def: a positive and a negative fixture, incl. placement / test / demo / page-known negatives; jumps award every tier and level; B10; perf ≤ 15 ms on 3,000 items |
| **B2** pacing | `tests/fixtures/badgeLearners.ts`, `tests/badgePacing.test.ts` (§7.2); `scripts/badge-pacing-real.ts` (local only) | H1–H5 fail mode; bands as warnings until B4, then fail |
| **B3** UI | `BadgeShelf`, `BadgeDisc`, records strip, `BadgeCard` in `UnlockHost`, SessionEnd line, share card, App wiring (§2.6, §6.1–6.2); the LevelUp "Also" line once PM phase 3 lands | render he / en × 320 / 390 / 1280 × light / dark; B2 / B7 render; contrast.mjs + yellow.mjs; 320 × 720 fit |
| **B4** retirement (same release as B3) | §3.1–§3.3 deletions, migration §2.7, sync filter, test updates (50 files), guards → fail mode | migration fixture (old log → new keys, dates kept); sync of a stale device's old keys filtered; G2 / G7 / B1–B10 green |
| **B5** Levels | L01–L06 on PM phase 1 (LevelUp log) and phase 3 (moment) | jump fixture: placed L3 passing to L5 → L02 :4 :5 (not 1–3, placed), one moment |
| **B6** feed | `def.feed`, `activityText`, privacy (with PM phase 6) | feed fixtures: P03 III posts only with `'activity'`; F never; L not duplicated |
| **B7** teacher | `settings.assignDone`, `settings.classLessons` mirrors; S03 / S04 on the shelf | class fixtures |
| **UI audit** | 2 independent agents, PM §12 matrix for the shelf, card, records and share; U2, U3, U8, U9, U10, U13 apply | pass as PM §12 |

**Everything connects** (memory: everything-connects):

| Connection | How badges meet it |
|---|---|
| Path | C01 / C02 tiles link to path nodes |
| Map | L02 = the area levels |
| XP | none, by O2; the level-up and seal keep theirs |
| Leagues | S02 |
| Level test | excluded from earning; its results list no badges |
| Workout | sessions feed P04; arrivals show at session end |

---

## 10. Amendments to SPEC-PROGRESS-MODEL (to apply there; not edited here)

- **A-PM-1 (§6.12).** "What stays: the badge engine (badges.ts, gameBadges.ts, achievements.ts)" becomes: the badge *system* stays (shelf, `UnlockHost`, share), implemented by SPEC-BADGES. The files are replaced. The "Renamed" block is superseded by SPEC-BADGES §3.4.
- **A-PM-2 (§11 phase 5).** The badge part of phase 5 is SPEC-BADGES B3 + B4. Phase 5 must not land before them.
- **A-PM-3 (§3A).** Level-test takes carry `ItemState.test` (SPEC-BADGES D8). `earTagsOf` / Ear readiness ignore them as fresh evidence, except PM §3A.4's own seeded rounds.
- **A-PM-4 (§2.5).** `LEVEL_WORDS` gains `levelsFamily` ("Levels" / "רמות") and `allAreas` ("Every area" / "כל התחומים") for the badge shelf and L04.
- **A-PM-5 (§9.3).** The render set's "the badge shelf" now means `BadgeShelf`, `BadgeCard` and the records strip.

---

## 11. Owner questions

**None.** The four product questions were decided on 2026-11-29 (O1–O4). Everything else here is a UI or measurement detail decided under memory ui-judgment (D1–D10), or a threshold set by the pacing harness (§7).
