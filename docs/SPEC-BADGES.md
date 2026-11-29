# Badges: 70 measured definitions, one shelf, one quiet moment (v2, 2026-11-29)

**Status.** v2. It answers review round 1 (docs/REVIEW-BADGES-round1.md: NOT CLEAN, blockers R1–R4, majors R5–R8, minor notes 1–15). The changelog is §0.3. Spec only: no code was changed and nothing was committed.

**Verified against HEAD `fdef9de5`** (branch `redesign-v2`).
- `git diff --stat e3124be2 fdef9de5 -- src supabase` is empty, so every v1 citation the review confirmed stands.
- New citations were read on this HEAD and are given with their symbol.
- Cross-spec basis: **SPEC-PROGRESS-MODEL v3 (`e1253a59`, "PM")**, not v2.

**Basis.**
- **docs/ANALYSIS-BADGES.md ("AB").** The owner approved all four recommendations on 2026-11-29:
  1. replace the generated badges with the 70 definitions, keeping the curated guitar / bass / voice specials;
  2. no badge XP;
  3. firsts hidden, milestones in "Next up" only once started;
  4. persistence by steady weeks and hours; streak badges 7 · 30 · 100 · 365 days; a hidden "Back at it".
- **PM v3**, used for:
  - D5 (a Level 0 rise gives no moment and no XP, but "SPEC-BADGES may show its 'first skill' badge card");
  - §2.5 `levelLabel()` / `LEVEL_WORDS`, §2.7 `axisLabel()` / `<AxisName>`, §2.8 `LevelUp` (ids `<course>:<area>:<to>`);
  - §3A.1 phase E0 (freshness, `RatingEvent.ch`);
  - §6.11 the moment (a shared host, "one card per session");
  - §6.12 (defers to this spec);
  - §9 G-rules.
- **Owner principles (memory):**
  - mature, serious design with no emoji;
  - the Paper icon language;
  - readable contrast;
  - no discouraging zeros;
  - no bar shown full below the top;
  - only measured practice counts;
  - the novelty rule (AUDIT-FRESH-ITEMS R1–R5, built by PM E0);
  - everything connects;
  - no change notices or toasts (no users yet).

**Visual reference.** docs/prototypes/progress-model.html:
- slide 6 (`.lu`, `slideLevelUp` :571) for the card;
- slide 2 for "Next up" rows.

**Tokens.**
- src/studio.css: `--card`, `--st-tonal`, `--st-tonal-ink`, `--ink-dim`, `--radius`, `--shadow-s`, `--st-card-title`, `--st-body`, `--st-caption`;
- src/v2.css: `--lemon`, `--purple`, `--teal`, `--tangerine`, `--lilac`, `--sky`, `--pink`.

**Sections.**
- §0 Decisions
- §1 Catalogue
- §2 Engine
- §3 Retirement and guards
- §4 Records
- §5 Shelf
- §6 Unlock moment
- §7 Pacing
- §8 Fix list
- §9 Build phases
- §10 Amendments to PM v3
- §11 Owner questions

---

## 0. Decisions

### 0.1 Owner decisions (2026-11-29, binding)

| # | Decision | Where |
|---|---|---|
| O1 | 70 definitions replace the generated badges; the curated guitar, bass and voice specials stay | §1, §3 |
| O2 | Badges pay no XP | §2.1 |
| O3 | Firsts hidden until earned; a milestone appears in "Next up" once started; Levels are previewed in the area rows | §1, §5 |
| O4 | Persistence: steady weeks and hours first; streak 7 · 30 · 100 · 365; a hidden "Back at it" | §1.3 P, F21 |
| O5 | **"New skills" badges** (owner's request, AB §0; AB §4 L family row 1, "an area's First steps (the 'new skill' moment)") | §1.3 L01 |

### 0.2 Decisions this spec makes (UI and measurement; memory: ui-judgment)

| # | Decision | Why |
|---|---|---|
| D1 | **One log, keyed per tier.** `progress.badges: Record<string, string>` keys look like `<def>[:<instance>]#<tier>` (singles carry no `#`), mapped to the ISO date earned. **The sync merge stays a pure union with the earliest date** (`mergeBadgeLog`, badges.ts:1272, unchanged). Keys outside the catalogue are kept but ignored at read. Retired keys are cleaned once, at migration | Idempotent. A client with an older catalogue never strips a newer definition's keys (R7) |
| D2 | **Earned = shown.** A badge is on the shelf the moment it is earned, with its true date. **Only the moment is paced:** at most one card per session; the rest go to the SessionEnd line and a "new" dot | Badges are information (AB §3). Withholding them is dishonest and engagement-contingent (R2) |
| D3 | **Retired ids are dropped. An old key maps to a new one only where the old rule implies the new rule** (§2.7) | No users. The mappings are honest (R6) |
| D4 | **The fine-pitch and steady-note counters are written** (B0) | The data is on the result / the vocal take |
| D5 | Resolved from the code: the chorus bar 0.9 (statusLadder.ts:140); walking lines `b-walk` / `b-up-walk` / `g-bass:walking`; the My song marker `my-song-<course>` + a new `lessons[id].share` | v1 §1.2, confirmed by the review |
| D6 | **A "First steps" badge per area** (L01), on the area's Level 0 `LevelUp`. Hidden; no level-up moment, no XP (PM D5); it gets a badge card when it is the session's chosen card | Restores O5 (R1) |
| D7 | Per-game stages (G02) live on game pages only: not on the shelf, no card, no feed, not in pacing | AB §4 G |
| D8 | **Test takes are flagged per take** and reach no ladder field, no visible event reader, no practice day and no measured time. Built in PM phase E0 (A-PM-3) | R3. It is a bug today, beyond badges |
| D9 | Plain names: ≤ 3 words and ≤ 22 characters. Composed names (L01–L04) use only `<AxisName>`, `levelLabel()` and `LEVEL_WORDS` | PM G3 / G6 / G7 |
| D10 | No metals, no "Master". A tier is shown as I · II · III · IV pips, never by colour alone | PM D4 |
| D11 | **The pacing unit is an event.** All badges earned in one evaluation from one `LevelUp` (a jump), or several tiers of one definition at once, count as 1. **AB's bands are applied to non-Level events.** Level events (L01–L03) are reported beside them, not inside them (§7.1) | Levels are 1:1 with measured progress (PM §2). Each level and each First steps is an owner-requested badge. The learner-visible cadence is held by D2's one card per session |
| D12 | **S02 League is accepted as an effort badge**, like the P family. B3 allows its XP-derived source by name | R8 |
| D13 | **Tiers are reachable by construction.** Supply-bound tiers are set per course from the catalogue's real supply, at ≤ 0.6 × supply; B11 checks it | R4 |

### 0.3 Changelog v1 → v2 (review round 1)

| Item | Fix | Where |
|---|---|---|
| R1 new skill | L01 "First steps" per area restored; v1's "Every Area Open" removed; the card follows PM v3 D5 / §6.12 | §0.1 O5, D6, §1.3 L01, §6 |
| R2 release queue | Removed (queue, reserve, `badgeShown`, `releaseArrivals`). Earned = shown with the true date. Pacing is on the card. Recent, Next up and the pips read one log. Two devices: a card only for keys earned on this device in this session | D2, §2.1–§2.2, §5, §6 |
| R3 test takes | A per-take flag `TakeOpts.test` / `RatingEvent.test`. Ladder state is untouched, only `ItemState.test` is written; events, days, ledger and XP skip it. Moved into PM phase E0 (A-PM-3, buildable, file:line). B6(b) fixed: no F01 from a test | D8, §2.4, §10, §3.5 B6 / B12 |
| R4 pacing evidence | New model on real supply (fresh / sight shapes per course), Levels and First steps included, a placed persona, the spec's course lists. Reported as assumptions only. Per-course tiers from supply; B11 reachability guard; AB bands kept and applied to non-Level events with the rationale (D11) | §1.3, §7 |
| R5 voice sight | Voice removed from F06 / E02 until vocal takes carry a fresh flag | §1.3 |
| R6 migration | Map only where the old rule implies the new. `even-*` and `lick-10` dropped. A new counter `counts.evenCvTarget` replaces the stale `evenCv` min | §2.7, D5 row |
| R7 sync | Pure union; filter at read; one-time cleanup. `statsDays.am` merge is explicit (max per day, the loss documented) | D1, §1.3 P03, §2.1 |
| R8 guards | B2 applies to template text only (names in `data-name`), and L03 / F19 facts are reworded. B3 is enforced through a ctx-only API and a static import check; S02 is accepted by name (D12). B11 and B12 added | §3.5 |
| m1 F12 | via `lickItemId` (licks.ts:519), so line licks count | §1.3 |
| m2 F04 | piano families = `catalog()` ids (generate.ts), not hands alone (drum items are `RL`) | §1.3 |
| m3 F17 | the drum kind is `<level>:<name>`; d-prog in, d-song out | §1.3 |
| m4 T02 | the record must be ≥ 14 days after the first clean take, so it no longer repeats F03 | §1.3 |
| m5 C01 | steps at near / closed (PM §5.1); `pathFacts.tests` excluded | §1.3 |
| m6 E02 / E04 | E02 not offered on Ear; E04 becomes a precision badge (cents) with a day floor | §1.3 |
| m7 P03 | test and placement time leave the ledger's measured kinds (A-PM-3 step 5) | §10 |
| m8 cleanView | stated: it suppresses cards and the SessionEnd line, not the shelf | §6.2 |
| m9 release budget | moot (no queue) | — |
| m10 inventory | Menu.tsx:96, CommandPalette.tsx:33, practiceTime.ts:45, paper/art-core.ts:238, Compare.tsx:11, paper/art-badge.ts added | §3.3 |
| m11 K count | 11 instances | §1.3 K |
| m12 contrast | lemon, teal and sky sheets carry ink glyphs | §5.7 |
| m13 card title | 30 px, as slide 6 | §6.3 |
| m14 id format | A-PM-6 replaces PM's placeholder ids | §10 |
| m15 BadgeTone | A-PM-1 checked against PM v3 §6.12 point 4 | §10 |

---

## 1. The catalogue as data

### 1.1 Shape (`src/engine/badgeCatalog.ts`, new)

```ts
export type BadgeFamily = 'F' | 'L' | 'P' | 'T' | 'D' | 'C' | 'B' | 'R' | 'E' | 'V' | 'G' | 'S' | 'K';
export interface BadgeDef {
  id: string;                         // 'F04', 'P02', 'K05' … unique (B4); the log key's first segment
  slug: string;                       // 'hands-together': share-file names and docs only
  family: BadgeFamily;
  courses: CourseId[] | 'all';
  hidden: boolean;                    // every F and L01
  tiers: number[] | Partial<Record<CourseId, number[]>> | null;   // per-course tiers where supply differs; null = single
  lowerBetter?: boolean;
  instances?: (c: BadgeCtx) => string[];
  value: (c: BadgeCtx, inst?: string) => { v: number; at?: string; fact: FactArgs } | null;
  supply?: (cat: CatalogueView, course: CourseId) => number | 'unbounded';   // B11
  remains?: (c: BadgeCtx, tier: number, inst?: string) => Remains | null;
  name: { en: string; he: string } | 'composed';
  fact: { en: string; he: string };   // template; dynamic names are FactArgs rendered in data-name (B2)
  feed: 'never' | 'tiers3+';
  effort?: true;                      // P family and S02 only (D12, B3)
  source: SourceLink;
}
```

- **`BadgeCtx` is the only input to `value`** (B3). It is built from `Progress`, `Settings` and the catalogues by `badgeCtx()` (§2.3), and exposes only the filtered views of §2.4. It has no field holding `Progress`, `Settings` or a storage type.
- **clean(st)**: the item has a clean practice take, i.e. `st.cleanBpm > 0` (types.ts:1173). From B0 test takes never touch `cleanBpm` (D8), so no subtraction is needed.
- **closed(st)**: `itemPass(st, 0, st.targetBpm).target` (ladder.ts:52) for an item with `targetBpm` (types.ts:1188).
- **Fresh / sight counts** read `st.channels['ear-fresh' | 'page-sight'].clean` (types.ts:1195), which **PM E0 makes novel-only** (shape key unseen, seed above the high-water, no demo; transposed repeats are known; PM §3A.1).
- **Practice days**: `practiceDays(p)` (progress.ts:1587), which after A-PM-3 never gets a day from a test take or a placement row.

**Fact templates.**
- Placeholders: `{item}` `{key}` `{bpm}` `{n}` `{course}` `{area}` `{date}` `{level}` `{lick}` `{tune}` `{piece}` `{unit}` `{topic}` `{friend}` `{phrase}`.
- Dynamic names (`{item}`, `{level}`, `{tune}`, `{piece}`, `{lick}`, `{phrase}`, `{unit}`, `{topic}`) render inside `<span data-name>`, and numbers inside `<bdi dir="ltr">`.

### 1.2 Verification notes (v1's, confirmed by the review, plus round-1 additions)

| Item | Finding on HEAD | Result |
|---|---|---|
| `RL`, `:contrary` | `itemIdOf` (generate.ts:395, motion :399); `scales:scale:0:RL:contrary:o2` (level 4, generate.ts:6120) | correct |
| drum ids | `${family}:${kind}:${option}` with `kind = ${level}:${name}` (drums.ts:114, :939), e.g. `d-rock:1:rock:0`; every drum item is `hands: 'RL'` (drums.ts:933) | the parser keeps `kind` as two segments; F04 never reads drums |
| piano families | `catalog()` (generate.ts) is the piano catalogue; `guitarCatalog()` (drills/guitar.ts) holds `g-` / `b-` / `d-` | F04 / F05 use `PIANO_FAMILIES = new Set(catalog().map((f) => f.id))` |
| licks | `lickItemId` (licks.ts:519): line licks (`src`) reuse the source drill's item id on piano; others are `lick:<id>:<inst>:<key>`. `LICKS` (licks.ts:187) has 39 entries | F12 / D08 go through `lickItemId` / `lickLadder` (statusLadder.ts:119) |
| ladders | `levelLadder` (statusLadder.ts:114), `lickLadder` (:119), `pieceLadder` (:132), `inMyLanguage` (vocab.ts:75) | readable, pure |
| fixed-seed voice sight | `SIGHT(1, 11, 72, 1050)` … (vocal.ts:1205–1211): fixed melodies | voice leaves F06 / E02 (R5) |
| level-test takes | full `applyTake` + `drillEvents` + XP (Drills.tsx:3358–3359, :3423–3424; ladder.ts:119; events.ts:233–238); no `set`, no test flag | A-PM-3 |
| history cap | `history` ≤ 200 entries (ladder.ts:166) | new `ItemState.firstClean` |
| `pitchCents`, `steadySec` | never written | B0 writers |

**Supply on HEAD** (scratchpad `badges/supply.ts`, `supply2.ts`, run with rolldown):

| Course | Fresh-ear shapes (`patternIdOf` over `D4_EAR_FAMILIES`) | Sight shapes (`READ_FAMILIES`) | 12-key technique levels | Standards / all pieces (`REPERTOIRE`) |
|---|---|---|---|---|
| keys | 51 (612 items) | 59 (708 items) + 1 seeded dose per practice day (channelPlan.ts `sightDrill`) | 733 | 22 / 36 |
| guitar | 54 (648) | 17 (193) | 367 | 14 / 23 |
| bass | 59 (686) | 42 (482) | 414 | 16 / 24 |
| drums | 29 | 42 | 0 | 8 / 13 |
| voice | — | — (R5) | — | 7 / 14 |
| ear | — | — | — | 7 / 12 |

`LICKS` = 39 per instrument (piano, guitar, bass, voice; `LickInstrument`, licks.ts:19), plus own licks. `TX_LEVELS` = 12 (transcribe.ts:34). `IMPROV_LEVELS` = 14 (charts.ts:377).

### 1.3 The 70 definitions

#### F · Firsts (21; hidden; single; `feed: 'never'`)

| id | en / he | Courses | Trigger | Fact (en) |
|---|---|---|---|---|
| F01 | First Session / אימון ראשון | instance per course | `firstWinCourses(settings.courseStart)` includes c (courseStart.ts:565), or the first `LessonResult` with `course === c` (progress.ts:62, :79) that is not placement, XP-only or a log, or a finished `SessionRecord` of c (practiceSession.ts:17). **Never from a level test alone** | "{course} · {date}" |
| F02 | Clean Take / ביצוע נקי | keys, guitar, bass, drums | some item of the course with clean(st) | "{item} · ♩{bpm} · {date}" |
| F03 | First Closed / נסגר ראשון | all (instance) | instruments: some closed(st); voice: `vocal.passed` non-empty (progress.ts:179); Ear: a step at closed (PM §5.1) | "{item} · {date}" |
| F04 | Hands Together / ידיים יחד | keys | an item with `PIANO_FAMILIES.has(st.family)`, `st.hands === 'RL'` (types.ts:1171) and clean(st) | "{item} · {key} · ♩{bpm} · {date}" |
| F05 | Contrary Motion / תנועה נגדית | keys | as F04, and `st.itemId.split(':')` includes `'contrary'` | "{item} · {key} · ♩{bpm} · {date}" |
| F06 | First Sight / מבט ראשון | keys, guitar, bass, drums | Σ `channels['page-sight'].clean` ≥ 1 | "{item} · {date}" |
| F07 | First by Ear / לראשונה בשמיעה | keys, guitar, bass, drums | Σ `channels['ear-fresh'].clean` ≥ 1 (`D4_EAR_FAMILIES`, channel.ts:15) | "{item} · {date}" |
| F08 | From Memory / מהזיכרון | keys, guitar, bass, drums | some `channels.unaided.clean` ≥ 1 (statusLadder.ts:86) | "{item} · {date}" |
| F09 | All Twelve Keys / בכל 12 הסולמות | keys, guitar, bass | a `levelLadder` lighting `keys12` with `keys === 12` | "{level} · {date}" |
| F10 | First Chorus / כורוס ראשון | keys, guitar, bass, voice | `settings.improvBest[l]` ≥ 0.9 (progress.ts:483); voice: a passed `v-scat` level (voiceFamilies.ts:556) | "{level} · {date}" |
| F11 | First Transcription / תמלול ראשון | keys, guitar, bass, ear | a clean `tx:L<n>` item (badges.ts:719 pattern) | "{level} · {date}" |
| F12 | First Lick / ליק ראשון | keys, guitar, bass, voice | some `LICKS` l and key k with clean(`items[lickItemId(l, inst, k)]`) (licks.ts:519) | "{lick} · {key} · {date}" |
| F13 | First Standard / סטנדרט ראשון | all (instance) | `repertoireOf(p)[c].standards` ≥ 1 (rankBadges.ts:16; repertoire.ts:361) | "{tune} · {date}" |
| F14 | First Barre / ברה ראשון | guitar | a clean `g-chords` item of kind `barre-check` | "{item} · {date}" |
| F15 | Bend in Tune / בנד מדויק | guitar | a clean `g-lead` item of kind `bend` / `prebend` (badges.ts:785) | "{item} · {date}" |
| F16 | Walking Line / קו מהלך | bass, guitar | a clean `b-walk` / `b-up-walk` item whose kind ≠ `two-feel`, or `g-bass` kind `walking` | "{item} · ♩{bpm} · {date}" |
| F17 | First Groove / גרוב ראשון | drums | a clean item of `d-rock`, `d-funk`, `d-shuffle`, `d-jazz`, `d-latin`, `d-mideast`, `d-prog`, or `d-first` with kind `5:rock`. `d-song` (form) is out | "{item} · ♩{bpm} · {date}" |
| F18 | Phrase in Tune / משפט מדויק | voice | a passed `v-pitch` / `v-songs` level (voiceFamilies.ts:537, :539) | "{level} · {date}" |
| F19 | First Dictation / הכתבה ראשונה | ear, voice | one session (event-id prefix) with ≥ 4 non-`set`, non-`test` events of skill `dictation`, ≥ 80 % correct | "{n} right · {date}" |
| F20 | Three Days Running / שלושה ימים ברצף | all | `longestStreak(practiceDays)` (stats.ts:697) ≥ 3 | "{date}" |
| F21 | Back at It / חוזרים לשגרה | all | a practice day d0 whose previous practice day is ≥ 8 days earlier, with another practice day in [d0 + 1, d0 + 6]; never the first-ever day | "After {n} days away · {date}" |

#### L · Levels (6; composed names except L05 / L06; never in "Next up"; +100 XP stays with the level-up event, PM §2.8)

| id | Name | Courses | Trigger | Tiers | Fact |
|---|---|---|---|---|---|
| L01 | **First steps:** `<AxisName> · LEVEL_WORDS.first` ("Technique · First steps" / "Technique · צעדים ראשונים"). Hidden | instance `<course>:<area>` | `LevelUp` id `<course>:<area>:0` in `ax:<course>:log:level` (PM §2.8). Also when a measured jump passes through Level 0. **Never from placement** (a `placedTier` change is not a LevelUp) | single | "{item} · {date}" (from `rests[0]`) |
| L02 | `<AxisName> · levelLabel(n)` | instance `<course>:<area>:<n>`, n = 1 … top | `LevelUp` `<course>:<area>:<n>`; a measured jump awards every level passed through | instance | "{item} · ♩{bpm} · {date}" (from `rests[0]`) |
| L03 | `<Course> · levelLabel(n)` | instance `<course>:<n>` | `courseHW` rose to n (PM §2.3) | instance | "{k} areas there · {date}" / "‏{k} תחומים ברמה · {date}" |
| L04 | `LEVEL_WORDS.allAreas` · `levelLabel(1)` | instance per course | every counted area (PM §2.3) has level ≥ 1 | single | "{course} · {date}" |
| L05 | Area Peak / פסגת תחום | instance `<course>:<area>` | `AreaLevel.level === top` (8; voice 7) | single | "<AxisName> · {date}" |
| L06 | Two Courses / שני קורסים | all | `courseHW` ≥ 1 in 2 / 3 / 4 courses | I 2 · II 3 · III 4 | "{course}, {course} · {date}" |

#### P · Persistence (5; tiered; `effort: true`)

| id | en / he | Trigger | Tiers | Fact |
|---|---|---|---|---|
| P01 | Streak / רצף | `streakState(practiceDays, settings.purchases, today).best` (streak.ts:92; progress.ts:323) | 7 · 30 · 100 · 365 days | "{n} days · {date}" |
| P02 | Steady Weeks / שבועות יציבים | ISO weeks (`weekStart`, practiceTime.ts:309) with ≥ 3 practice days | 3 · 12 · 26 · 52 (AB's tier I 4 → 3: harness, §7.3) | "{n} weeks · {date}" |
| P03 | Hours Played / שעות נגינה | Σ `statsDays[d].am` / 60. New field `am`: minutes of `measuredMsOn(ledger, d)` (practiceTime.ts:296), mirrored on each save. **Merge: `am: Math.max(x.am ?? 0, y.am ?? 0)`**, added explicitly to `mergeStatsDays` (stats.ts:441–466; the day object is otherwise picked by item count, :449). **Documented loss:** one day played on two devices counts the larger device only. The tiers are coarse, so this is accepted | 5 · 25 · 100 · 500 h | "{n} hours · {date}" |
| P04 | Full Sessions / אימונים מלאים | `sessions` (progress.ts:150) with `finished` and `activeMs` ≥ 0.8 × `plannedMin` × 60 000 (practiceSession.ts:17–31) | 30 · 90 · 200 · 365 | "{n} sessions · {date}" |
| P05 | Monthly Challenges / אתגרי החודש | months with a challenge tier ≥ 1 (`completedChallenges`, ranks.ts:401 → `engine/challenges.ts`, PM §6.13) | 1 · 4 · 8 · 12 | "{n} months · {date}" |

#### T · Tempo (5)

| id | en / he | Courses | Trigger | Tiers | Fact |
|---|---|---|---|---|---|
| T01 | At Target Tempo / בטמפו היעד | keys, guitar, bass, drums | closed items | 25 · 100 · 250 · 500 | "{n} exercises · {date}" |
| T02 | Tempo Climb / טיפוס בטמפו | keys, guitar, bass, drums | max over items of `cleanBpm / firstClean.bpm`, counting only items whose record day is **≥ 14 days after** `firstClean.at` (new `ItemState.firstClean`, B0) | ×1.5 · ×2 · ×2.5 | "{item} · ♩{from} → ♩{bpm} · {date}" |
| T03 | Beyond the Target / מעבר ליעד | keys, guitar, bass | closed items with `cleanBpm` ≥ 1.25 × `targetBpm` | 1 · 10 · 50 · 150 | "{item} · ♩{bpm} · {date}" |
| T04 | Chord Changes / החלפות אקורדים | guitar | `changesPerMin` (badges.ts:771) | 30 · 45 · 60 a minute | "{n} a minute · {date}" |
| T05 | Rudiment Speed / מהירות רודימנטים | drums | `counts.rushBpm` (stats.ts:80; progress.ts:1206) | ♩100 · 120 · 140 (Rush rounds step up without a cap, rudimentRush.ts:170) | "♩{bpm} · {date}" |

#### D · Depth (8)

| id | en / he | Courses | Trigger | Tiers | Fact |
|---|---|---|---|---|---|
| D01 | Around the Keys / סביב הסולמות | keys, guitar, bass | levels lighting `keys12` with `keys === 12` (supply 733 / 367 / 414) | 3 · 10 · 30 · 60 | "{n} exercises in 12 keys · {date}" |
| D02 | In the Fingers / באצבעות | keys, guitar, bass, drums | units with the `fingers` rung: `levelLadder`, `lickLadder`, `pieceLadder` | 1 · 5 · 20 · 50 | "{item} · from memory · {date}" |
| D03 | In My Language / בשפה שלי | keys, guitar, bass | licks with `inMyLanguage(settings.lickBook.uses, id)` (vocab.ts:75) | 1 · 5 · 12 · 20 (≤ 0.6 × 39) | "{lick} · {date}" |
| D04 | Your Phrase / המשפט שלכם | keys, guitar, bass | own `enc-` phrases with `phraseRank` ≥ 5 (encore/phrase.ts:592); supply = own phrases (unbounded) | 1 · 3 · 10 · 25 | "{phrase} · all keys · {date}" |
| D05 | Even Hands / ידיים אחידות | keys | **new `counts.evenCvTarget`** (min-merged, in `LOWER_BETTER`, stats.ts:82). Written only from clean piano `RL` practice takes at ≥ 95 % of `targetBpm` (progress.ts:1059 rule replaced; `m` gains `bpm`). `evenCv` is no longer read | ≤ 4 % · ≤ 3 % · ≤ 2 % (lowerBetter) | "{n} % apart · {item} · {date}" |
| D06 | Neck Positions / מצבים על הצוואר | guitar | value = the highest k such that: k ≥ 1, the 5 minor-pentatonic boxes clean in one key (badges.ts:791); k ≥ 2, also the 5 CAGED positions in one key (:794); k ≥ 3, both in 3 keys; k = 4, both in 6 keys | I–IV | "{key} · {date}" |
| D07 | Barre, Six Keys / ברה בשישה סולמות | guitar | the `g-barre` rule (badges.ts:799) | single | "{n} keys · {date}" |
| D08 | Lick Vocabulary / אוצר ליקים | keys, guitar, bass, voice | distinct `LICKS` with `lickLadder` base `closed` in ≥ 1 key | 5 · 12 · 20 (≤ 0.6 × 39) | "{n} licks · {date}" |

#### C · Path (3)

| id | en / he | Courses | Trigger | Tiers | Fact |
|---|---|---|---|---|---|
| C01 | Concepts Learned / מושגים במסלול | all (instance) | concept steps whose PM §5.1 status is `near` or `closed`. **`pathFacts.tests` (path.ts:136, jump-ahead "✓ by test") and `placementUnlocks` (progress.ts:113) never count** | 20 · 60 · 120 · 250 | "{n} concepts · {date}" |
| C02 | Units Sealed / יחידות חתומות | all (instance) | `settings.pathFacts.sealed` (path.ts:141) under PM §5.3 | 3 · 10 · 25 · 50 | "{unit} · {date}" |
| C03 | Topics Secured / נושאים מבוססים | ear, voice | Ear topic-levels at closed (3★ and secured, PM §5.1) | 5 · 20 · 60 · 150 | "{topic} · {date}" |

#### B · Breadth (1)

| id | en / he | Courses | Trigger | Tiers | Fact |
|---|---|---|---|---|---|
| B01 | Full Week / שבוע מלא | instance per course | ISO weeks in which every counted area of c got ≥ 1 measured practice take or answer. Area from SM `axes.ts`; days from `passLog` / `history` (items), `ratingEvents.at` (no `set`, no `test`), `vocal.takes`, Ear cold trials. Known channels don't count for the By ear / Sight-reading areas | 1 · 8 · 26 · 52 | "Week of {date}" |

#### R · Pieces & songs (4; header "Pieces & songs" / "יצירות ושירים")

| id | en / he | Courses | Trigger | Tiers (per course, ≤ 0.6 × supply) | Fact |
|---|---|---|---|---|---|
| R01 | Standards / סטנדרטים | all (instance) | `repertoireOf(p)[c].standards` (repertoire.ts:394) | keys 3 · 6 · 12; guitar 3 · 5 · 8; bass 3 · 6 · 9; drums, voice, ear 2 · 4 | "{tune} · {date}" |
| R02 | Advanced Piece / יצירה מתקדמת | all (instance) | `repertoireOf(p)[c].advanced` ≥ 1 | single | "{piece} · {date}" |
| R03 | By Heart / בעל פה | keys, guitar, bass, drums, voice | pieces with `pieceLadder` `fingers` (statusLadder.ts:132) | keys, guitar, bass 1 · 3 · 10; drums 1 · 3 · 6; voice 1 · 3 · 8 | "{piece} · {date}" |
| R04 | My Song / השיר שלי | all (instance) | `lessons['my-song-<c>'].share` ≥ 0.85 (new; `applyResult`, progress.ts:866), or voice: `vocal.passed` includes 1308 (voiceFamilies.ts:397) | single | "{tune} · {date}" |

#### E · Hearing & reading (6; header "Hearing & reading" / "שמיעה וקריאה בתווים")

| id | en / he | Courses | Trigger (novelty rule) | Tiers (per course) | Fact |
|---|---|---|---|---|---|
| E01 | Fresh Ears / אוזן רעננה | keys, guitar, bass, drums, ear | instruments: Σ `ear-fresh` clean (novel-only under PM E0). **Ear course:** correct cold trials (PM §3.2: the first 5 trials of a skill / contrast after ≥ 8 h), non-`set`, non-`test` | keys 5 · 15 · 30; guitar 5 · 15 · 30; bass 5 · 15 · 35; drums 5 · 10 · 17; **ear 100 · 500 · 1,500 · 4,000** (about 18 correct cold trials per 30 minutes) | "{n} fresh · {date}" |
| E02 | Read at Sight / קוראים ממבט ראשון | keys, guitar, bass, drums | Σ `page-sight` clean. **Not voice** (R5), **not Ear** (no Ear-course source) | keys 25 · 100 · 250 (59 shapes + 1 dose a practice day); guitar 3 · 6 · 10; bass 5 · 12 · 25; drums 5 · 12 · 25 | "{n} at sight · {date}" |
| E03 | Transcription / תמלול | keys, guitar, bass, ear | max n of clean `tx:L<n>` (12 levels) | L2 · L4 · L6 · L8 | "{level} · {date}" |
| E04 | Pitch Memory / זיכרון גובה | ear, voice | `counts.pitchMemoryCents` (min; progress.ts:1209), once `counts.pitchMemoryDays` ≥ 5 (progress.ts:1208) | ≤ 30¢ · ≤ 20¢ · ≤ 10¢ (lowerBetter) | "{n}¢ from memory · {date}" |
| E05 | Fine Pitch / גובה עדין | ear, voice | `counts.pitchCents` (min), **written in B0** in `applyResult` (progress.ts:866): for items whose tag matches `^choice:fine-pitch:(\d):` (`questionTag`, lesson.ts:1991), a level with ≥ 8 items at ≥ 80 % first-try sets cents = [50, 25, 10][level − 1] (topicsEar.ts:22). Placement rows skipped | ≤ 50¢ · ≤ 25¢ · ≤ 10¢ | "{n}¢ · {date}" |
| E06 | Weekly Puzzle / החידה השבועית | all | `progress.puzzles` entries with a medal (progress.ts:107) | 4 · 12 · 26 · 52 | "{n} puzzles · {date}" |

#### V · Voice (4)

| id | en / he | Trigger | Tiers | Fact |
|---|---|---|---|---|
| V01 | Singer's Path / דרך הזמר | milestone refs all in `vocal.passed` (badges.ts:939–944): I [1303], II [703, 1104, 405], III [1405, 1503], IV [1407, 1504, 307] | I–IV | "{level} · {date}" (milestone names: Song singer · Musician singer · Jazz singer · Jazz artist / זמר שירים · זמר מוזיקאי · זמר ג׳אז · אמן ג׳אז) |
| V02 | Steady Note / צליל יציב | `counts.steadySec` ≥ 8, written in B0 in `recordVocal` (progress.ts:1315): max `m.duration` with `m.stability` ≤ 12 | single | "{n} s · {date}" |
| V03 | Octave in Tune / אוקטבה מדויקת | `vocal.best['v8-3']` ≥ 0.8 | single | "{date}" |
| V04 | Range Mapped / מנעד ממופה | `Object.keys(vocal.rangeMap).length` ≥ 5 | single | "{date}" |

#### G · Games (2)

| id | en / he | Courses | Trigger | Tiers | Fact |
|---|---|---|---|---|---|
| G01 | Course Games / משחקי הקורס | instance per course | `tiersCleared(gameTiers, COURSE_GAMES[c], k)` ≥ 3 (courseRows.ts:24) | Stage 3 · 5 · 6 in 3 games (B11: each course lists ≥ 3 verified games) | "{n} games · {date}" |
| G02 | (none; `stageLabel(n)`) | per game | `gameClearedIndex` (gameBadges.ts:81) ≥ 2 / 4 / 5 | Stage 3 · 5 · 6 | game page only (D7) |

#### S · Together (5)

| id | en / he | Trigger | Tiers | Fact |
|---|---|---|---|---|
| S01 | Friends / חברים | max(`counts.friends`, the friends-list length) (achievements.ts:133 source) | 1 · 5 · 10 · 25 | "{n} friends · {date}" |
| S02 | League / ליגה | `settings.bestLeague` (progress.ts:333) ≥ 4 / 5 / 6 / 7 (league.ts:27–30). **Effort badge (D12)** | ♭7 · 9 · ♯11 · 13 | "{n} · {date}" |
| S03 | Assignments Done / משימות שהושלמו | new mirror `settings.assignDone` (id → day), written when `classesFromRaw` (classes.ts:92) returns a member assignment with `done` (classes.ts:136) and its channel met (`meetsChannel`, assignChannel.ts:25) | 1 · 10 · 30 · 100 | "{item} · {date}" |
| S04 | Between Lessons / בין השיעורים | new mirror `settings.classLessons` (lesson days); gaps in which ≥ 3 items became closed (the 3rd counted `passLog` day) | 1 · 5 · 15 · 40 | "{n} closed before {date}" |
| S05 | Shared and Learned / שיתוף שנלמד | `progress.granted` keys `^ded:.+:from$` (progress.ts:91–93; engine/encore/gifts.ts). The key's presence is read, never its XP | 1 · 5 · 15 | "{friend} · {phrase} · {date}" |

S03 and S04 are off the shelf until their mirrors land (B7).

#### K · Kept curated specials (outside the 70; ids unchanged; 6 definitions, **11 instances**)

| id | en / he | Trigger |
|---|---|---|
| `tech:g-vibrato` | Vibrato Range / טווח ויברטו | badges.ts:788 |
| `tech:g-jukebox` | Every Strum Pattern / כל תבניות הפריטה | badges.ts:807 |
| `tech:g-bassist` | Every Bass Shape / כל צורות הבס | badges.ts:810 |
| `tech:g-bass:exam-<board>` ×5 | "{board} Covered" / "{board} מכוסה". Fact: "Every bass stage for {board} closed — not an exam result" | badges.ts:853–862 |
| `tech:g-bass:summit-jazz`, `-prog` | Jazz Summit / פסגת הג׳אז; Prog Summit / פסגת הפרוג | badges.ts:864–876 |
| `tech:g-bass:setlist` | Set List / רשימת שירים | badges.ts:878–887 |

Triggers keep their rules over `familyLevel` (ladder.ts:359); after D8 those rules read only practice takes. They show under D. Voice's curated milestones are V01.

---

## 2. The engine

### 2.1 API (`src/engine/badgeEngine.ts`, new; pure)

```ts
export interface EarnedBadge { key: string; def: BadgeDef; inst?: string; tier: number; at: string; fact: FactArgs }
export interface NextUp { def: BadgeDef; inst?: string; tier: number; remains: Remains; into: number /* ≤ 0.92 */ }
export interface BadgeEval { earned: EarnedBadge[]; next: NextUp[]; records: BadgeRecords }
export function badgeCtx(p: Progress, s: Settings, now: Date): BadgeCtx;        // the only place Progress / Settings are read
export function evaluateBadges(progress: Progress, settings: Settings, now: Date): BadgeEval;   // = evaluate(badgeCtx(...))
export function badgeLogAfter(log: BadgeLog | undefined, ev: BadgeEval): { log: BadgeLog; newly: EarnedBadge[] };
export const readLog = (log: BadgeLog | undefined): Record<string, string>;     // catalogue keys only (filter at read)
```

- **Earned.** Every (def, instance, tier) whose threshold the value meets. `at` is the evidence date where the value exposes one (`passLog` / `history` day, LevelUp `at`, `completedAt`, the streak day); otherwise now.
- **Tier upgrades.** Every tier passed through gets its own key, with the same `at`. Together they are one pacing event (D11).
- **No XP.** The engine writes only `progress.badges`, so it never touches `xp`, `granted`, `paidBonuses` or `weekGains` (B8).
- **Idempotent and sync-safe.** `badgeLogAfter` only adds missing keys, keeping the earliest date. `mergeBadgeLog` (badges.ts:1272) is a pure union with the earliest date. Unknown keys survive the merge and are ignored by `readLog` (D1).

### 2.2 Earned = shown; pacing the moment (D2)

- **The shelf, Recent, Next up, the pips and the records all read `readLog(progress.badges)` plus `evaluateBadges`.** They are one source, so they never disagree. Recent orders by earned date.
- **Card candidates**, kept in device-local `sessionStorage` `toneturn.badgeCards`, are the keys `newly` added by this device's own evaluation during the current practice session (or local day, outside a session).
  - Keys that arrive by sync are never carded; they get only the "new" dot.
  - So two devices never both card the same badge, and a badge's card never lands weeks after the practice it names.
- **The "new" dot** reads a device-local `localStorage` `toneturn.badgeSeen` (key → true), set when the shelf is opened. It is not synced.

### 2.3 Context (`badgeCtx`)

Built once per evaluation and memoised on the progress object's identity. It holds:
- items (practice-only after D8; `kind` parsed per family shape, §1.2);
- closed and clean;
- practice days and ISO weeks;
- area and course levels and the `LevelUp` log (PM §2.1–§2.8);
- ladders from `catalog()`, `guitarCatalog()`, `LICKS`, repLibrary and `settings.drillSettings.keyOrder`;
- `repertoireOf(p)`;
- `pathFacts` steps at near or closed;
- the Ear cold trials and secured topics (PM §3);
- vocal, counts, games, social and streak views.

It reads no Elo (PM §2.6). The `CatalogueView` given to `supply()` holds the drill catalogues, `LICKS`, `REPERTOIRE`, `COURSE_GAMES`, `TX_LEVELS` and `VOICE_FAMILIES`.

### 2.4 Exclusions

| Excluded | How |
|---|---|
| Placement | `ratingEvents` with `set` (rating.ts:50); history lessonId `placement`; `placementUnlocks`; `placedTier` changes (PM §2.8) |
| Level test | **Per-take flag (A-PM-3):** test takes write only `ItemState.test` and never ladder fields, `channels`, practice days or measured time. Their events carry `RatingEvent.test: true` and every visible reader skips them. The test's Ear answers carry `test` too. *(v1's claim that they already carry `set` or a flag was wrong: on HEAD they carry neither)* |
| Jump-ahead tests | `pathFacts.tests` (path.ts:136) never count toward C01 |
| XP-only rows, logs | `isXpOnly` (xpOnly.ts:10); `isLog` (practiceLog.ts:24); ledger `offapp` / `tool` / `test` kinds (practiceTime.ts:296–303, :35) |
| Demo and Listen first | not takes (`lastSoundAt`, types.ts:1212); the next take is never fresh (`lookedAt` :1214; PM E0 demo rule) |
| Known material | E01, E02, F06 and F07 read novel-only channels (PM E0); voice sight is out (R5) |
| Own drills, hidden content | family `custom`; levels not on show (`levelShown`, badges.ts:985) |

### 2.5 Next up

At most 3 rows, from the active course plus general.
- **Which rows:** non-hidden definitions whose next tier is started (value > 0 and above the previous tier). Never F, L01–L04 or G02.
- **Wording:** "2 more keys" / "עוד 2 סולמות", "3 more steady weeks" / "עוד 3 שבועות יציבים".
- **Bar:** `into` is clamped to 0.92.
- **Order:** by `into`, then family priority.

Because tiers are reachable by construction (B11), a "Next up" row always has a reachable target.

### 2.6 Where it runs

- **When:** in the App effect that replaces App.tsx:1788–1817, after `store.saveProgress` resolves.
- **How:** inside `requestIdleCallback`, falling back to `setTimeout(…, 0)`. It never runs inside `take()` (App.tsx:2199), so a take's feedback never waits.
- **Writes:** one `patchProgress` of `badges`.
- **Budget:** ≤ 15 ms for 3,000 items (ladders memoised on `drillItems` identity).

### 2.7 Migration (local; no users, no notices)

**1. Map only where the old rule implies the new rule (R6).** The old date is kept:

| Old | New | Why it implies |
|---|---|---|
| `special:first:<c>` | `F01:<c>` | a measured first session |
| `tech:clean-10` | `F02` | ≥ 1 clean take |
| `special:hat-trick` | `F20` | 3 consecutive days |
| `tech:lick-first` | `F12` | a clean `lick:` take |
| `tech:tx-first` | `F11` | the same rule |
| `tech:g-bend-tune` | `F15` | the same rule |
| `tech:g-barre` | `D07` | the same rule |
| `tech:g-five-boxes` | `D06#1` | the same condition |
| `tech:g-changes-30` / `-60` | `T04#1` / `T04#1 … #3` | the same rule |
| `special:rep:<c>:first-standard` | `F13:<c>` | the same rule |
| `special:rep:<c>:five-standards` | `R01:<c>` tiers whose threshold ≤ 5 | five standards learned |
| `special:rep:<c>:advanced` | `R02:<c>` | the same rule |
| `tech:voice:milestone:<m>` | `V01#<1–4>` | the same refs |
| `season:first` / `season:year` | `P05#1` / `P05#1 … #4` | 1 / 12 months completed |
| `special:fortnight` / `half-century` / `two-hundred` | `P01#1` / `#1–#2` / `#1–#3` | a consecutive run ≥ 14 / 50 / 200 days ≥ the `streakState.best` thresholds |
| the 11 K ids | unchanged | the same rules |

**Dropped and re-derived from data:**
- `tech:even-3` / `even-2` (the any-tempo rule, F10);
- `tech:lick-10` (clean takes ≠ closed);
- `tech:g-caged` (D06 tier II needs tier I's condition too);
- `special:unit-mastered*` (the seal rule changed, PM §5.3);
- every other key.

**2. Counters.**
- `counts.evenCv` is dropped from progress, and `evenCvTarget` starts empty.
- `progress.awards` (progress.ts:126) is dropped.

**3. One-time cleanup.** `progress.badges` keeps only catalogue keys. A later union with a stale device may re-add retired keys; `readLog` ignores them (D1).

**4. The first derivation is silent** (as PM §10.1): no card, no SessionEnd line, no feed, no toast. `toneturn.badgeSeen` is set for every key earned then.

---

## 3. Retirement inventory and guards

All rows go in B4, in the same release as the shelf (B3), so the shelf never shrinks (PM §6.12 point 1).

### 3.1 Generated families (badges.ts; 1,784 badges on HEAD from `badgeCounts()`)

| Family | Count | file:line |
|---|---|---|
| Area titles | 48 | `AREA_TITLES` :182–192, `TIER_ICON` :193, `areaBadges` :195–214 |
| Skill levels | 108 | `SKILL_LEVELS` :219–224, `SKILL_TITLES` :254–282, `skillBadges` :286–309 |
| Sub-skills | 120 | `SUB_MASTERY` :313, `SUB_HONOURS` :314–323, `subBadges` :324–340 → C03 |
| Family levels | 946 | `PIANO_BADGE_FAMILIES` :349, `GUITAR_BADGE_FAMILIES` :350, `BADGE_FAMILIES` :351, `FAMILY_ICON` :468, `FAMILY_TITLES` :572–699, `familyLevelCount` :700, `levelTone` :701, generator :989–1004 → L02 |
| Around the Clock | 95 | `KEYS_FAMILIES` :353, :1005–1014 → F09 / D01 |
| Bass milestones | 141 (+ 8 K kept) | `FIRST_NAMES` :817–823, `bassBadges` :826–846 |
| Drum milestones | 78 | `drumBadges` :894–915 |
| Voice families | 74 (+ 4 → V01) | `voiceBadges` :920–938; `MILESTONES` :939–946 → V01 |
| Pianist's ear | 3 | `KEYS_EAR_ITEMS` :953, `keysEarBadges` :954–970 |
| Evenness, clean, tempo records | 8 | :1015–1065 |
| Guitar specials | 9 (3 K, 6 → F14 / F15 / D06 / D07 / T04) | `guitarSpecials` :773–812 |
| Licks / transcription | 5 | `lickBadges` :716–728 |
| Game tiers | 16 | `TIER_TONE` :1087, `COURSE_TIER_NAME` :1088, `tierBadges` :1089–1100 → G01 |
| Per-game | 96 | gameBadges.ts `GAME_BADGE_GAMES` :28–72, `TIERS` :74–78, `gameBadgeSeeds` :99–123, `gameBadgeCourse` :126–131 (`gameClearedIndex` :81 stays) |
| Repertoire, first session, units | 27 | `repBadges` :1103–1108, `firstBadges` :1111–1115, `unitMasteryBadges` :1121–1125 |
| Specials | 16 | `specialBadges` :1127–1149; `derived` dawn / night / weekend :172–174 |
| Seasons | 7 | `ss` :1153, `seasonBadges` :1162–1170 → P05 |
| Plumbing | — | `BadgeCat` / `BADGE_CATS` / `BADGE_CAT_NAME` :32–41, `BadgeInput` :44–85, `Badge.tone` :103, `AREA_COURSE` :1176, `badgeCourse` :1191–1223, `BADGES` :1227, `BADGE_BY_ID` :1231, `badgeCounts` :1232, `badgeStates` / `earnedBadges` / `badgeProgress` / `earnBadges` :1245–1271. **Kept:** `BadgeLog` :1243, `mergeBadgeLog` :1272 |
| rankBadges.ts | — | `badgeInputOf` :43, `refreshRanksBadges` :67 (`techniqueOf` :26 and `repertoireOf` :16 stay) |

### 3.2 Awards (achievements.ts)

All 39 `RULES` (:90–140) go, together with their emoji icons (:92–139).

**Successors:**

| Old rule | Successor |
|---|---|
| `first-lesson` | F01 |
| `days` | P02 |
| `streak` | P01 |
| `units` | C02 |
| `fine-pitch` | E05 |
| `octave-leap` | V03 |
| `steady-8` | V02 |
| `range-map` | V04 |
| `puzzle-gold` | E06 |
| `league-*` | S02 |
| `friends` | S01 |
| `pitch-memory*` | E04 |
| the game rules | records (§4) |

**No successor:** `ten-lessons`, `all-lessons`, `steps-test`, `checkpoints`, `area-level`, `all-areas`, `overall`, `perfect-lesson`, `mode-ear`, `vocal-ladder`, `mode-singer`, `even-vibrato`, `first-tuneup`, `tuneup-5c`, `fretboard-all`, `eq-third`, `flight-100`, `duels-won`, `learned-*`.

**Also going:**
- `AwardCategory` :14–15
- `TierName` :16
- `LEVEL_BANDS` :74
- `tierNames` / `tierName` :144–148
- `earnAwards` :196
- `firstAwardsLine` :213
- `firstLaunchAwards` :218
- `mergeAwards` :225
- the `ProgressStats` type :50 (its importers move to `Progress`)

### 3.3 UI and other sites

| Site | Goes / changes |
|---|---|
| BadgeUnlock.tsx:22–30 `TX`, :33–37 `PARTICLES`, :65–67 auto-advance, :82–84 Toni, :150 counter, :154 metal note, :124–159 `BadgeUnlock`, :160–198 rank variant | replaced by `BadgeCard` in `ui/UnlockHost.tsx` (the PM §6.11 host) |
| Badges.tsx:32–52 `BX` (metals :44–48; "Area ranks" / "Unranked" :34, :40), :57–107 `RankCrest` / `AreaRanks`, :111–135 `ChallengeCard` (to challenges, tiers I · II · III, no :131 counter), :154–174 `shareBadge` (:168), :176–214 `BadgeTile` (:191, :194, :199), :222–313 `BadgesView` (:249, :274, :298), :315–320 | go |
| Stats.tsx:150–161, :176–218 `AWARD_TEXT` / `awardName` / `awardHint`, :220–230 `TierBadge`, :962–996 `AwardCard`, :998–1042 `AwardsView` (:1012), :1044–1069 `TrophyCase`, :1076 `TIER_HEX`, :1124 `shareAward` | go |
| Stats.tsx:329–334, :91 tab | → `<BadgeShelf>`; the tab is labelled "Badges" / "תגים" |
| Stats.tsx:1250, :1303–1309 | month review → "Badges this month" from `readLog` |
| Extras.tsx:155–… `AchievementsScreen`; strings.ts:795, :1729 `achievementsCount` | go |
| **Menu.tsx:96** `['achievements', 'medal', t.achievementsTitle]`; **CommandPalette.tsx:33** `{ id: 'achievements', … }`; **practiceTime.ts:45** route list `'achievements'`; App.tsx:5404 route | go; Menu / CommandPalette point to Progress → Badges |
| **paper/art-core.ts:238** `case 'achievements'` | goes with the route |
| **Compare.tsx:11** `import type { ProgressStats } from '../engine/achievements'` | → `Progress` |
| **paper/art-badge.ts** (the badge-only drawings and the glyph-key map, imported by BadgeArt.tsx:18) | retired; `BadgeDisc` uses the paper kit directly (§5.7). Drawings worth keeping (`count`, laurel) move into `paper/kit.ts` |
| App.tsx:1652–1677 award effect and toast; :1788–1817 badge effect, :1810 first-run toast; :1813–1814 `setUnlock` / `feedPost`; :4320 trophies `onPin`; :4360, :4364; :4985–4992 unlock render | → §2.6, §6 |
| BadgeArt.tsx:29–47 `METALS`, :1882–1901, :1927–1935 `FRAMES`, :1995 `PAPER_TIER`, :2163 `tierGlow`, retired `GLYPHS` keys | go (`BadgeDisc` replaces) |
| paper/Gallery.tsx:5, :275; studio/ElementsGallery.tsx:5, :33 | read `BADGE_DEFS` |
| socialRound.ts:75–78 `BIG_TONES` / `feedWorthyBadge`; :88; :136–139 | → `def.feed`, `readLog` |
| sync.ts:59 `mergeAwards` | goes; :61 `mergeBadgeLog` stays |
| Settings `awardsInit`, `trophies` (progress.ts:436); Progress `awards` (:126); counters `fretboardAll`, `eqThird`, `duelsWon`, `tempoRecords`, `evenCv` (stats.ts:55–82) and the `tempoRecords` / `evenCv` writers (progress.ts:1058–1059) | go |

**Tests.** 50 files import a retired module:

```
grep -rlE "engine/(badges|achievements|gameBadges|rankBadges)'|ui/(Badges|BadgeUnlock|BadgeArt)'" tests
```

- The per-family `FAMILY_TITLES` / `KEYS_FAMILIES` assertions are deleted.
- badges.test.ts and badgeArt.test.ts are rewritten.
- The course-change checklist item becomes: "check the F06 / F07 / F16 / F17 family lists and the per-course supply tiers (B11) when adding a family".

### 3.4 Alignment with PM v3

| PM v3 | This spec |
|---|---|
| §6.12 point 1 (remove the rank badges in the same phase) | B3 + B4 ship together |
| §6.12 point 2 (vocabulary; game Stage 3 · 5 · 6) | met: G01 / G02 |
| §6.12 point 3 ("Level 0 'new skill' … appears as a badge card") | L01 + §6.2 |
| §6.12 point 4 (renames of the generated titles; `BadgeTone` tone1…top) | moot: those families retire, and tiers are pips, so no tone is needed (A-PM-1) |
| D5 | L01 earns no XP, no level-up moment |
| §2.8 jumps | L01 / L02 award every level passed through; placement never awards |
| §3A.1 E0 | gains the test-take flag (A-PM-3) |
| §8 / §9 G1, G2, G3, G6, G7 | apply unchanged; B1 reuses G2's lists |

### 3.5 Guards (`tests/badgesGuard.test.ts`; `tests/guards/ast.ts`)

| Rule | Check |
|---|---|
| **B1** no metals | no G2-a / G2-a2 word in any def name, fact template, remains, K name or the 8 catalogues; no import of `METALS` / `TIER_NAME` / tone types in `badge*.ts` / `Badge*.tsx` |
| **B2** no "x / y" | Render (he, en; 320 / 390) of `BadgeShelf`, `BadgeCard`, the records strip and the share text, **with every `[data-name]` subtree removed**: no text matches `/\d+\s*\/\s*\d+/` or `/\d+\s*(of\|מתוך)\s*\d+/`; no bar wider than 92 %. **Static:** the same patterns on every fact and remains template. Fixtures: "Snare reading in 2/4, 3/4 and 6/8" inside `data-name` passes; "4 / 645" fails |
| **B3** measured, enforced | (1) **Static:** badgeCatalog.ts imports no module under `src/storage/` and no `Progress` / `Settings` type; `BadgeCtx` declares no field of type `Progress`, `Settings` or `unknown` / `any`. (2) **Runtime:** every def run on a ctx Proxy reports the fields it touched, which must lie in `MEASURED_VIEWS`. `xp`, ratings, `statsHours` and `counts.{tempoRecords, drillClean, lessons, perfect, evenCv}` are not views. **Allowed only on `effort: true` defs:** `bestLeague` (S02), and the streak, hours and session views (P). S05 reads `granted` keys' presence through a `sharedLearned` view, never values. (3) `value(emptyCtx)` is null or 0 for every def |
| **B4** unique | def ids, generated keys, K ids |
| **B5** names | plain ≤ 3 words and ≤ 22 characters (≤ 26 in the translated catalogues); composed names contain no string literal |
| **B6** never from placement or a test | fixtures: (a) placement only; (b) one level test with clean, sight and fresh takes; (c) a Show me / Listen first and nothing else. `earned` is **empty for all three** (no F01 from a test) |
| **B7** hidden | no hidden def in `next`, "Next up" or any locked tile |
| **B8** no XP | the engine writes no `xp`, `granted`, `paidBonuses` or `weekGains` |
| **B9** no emoji | no emoji code point in the badge modules |
| **B10** idempotent, union | `badgeLogAfter` twice = once; `merge(a, b) = merge(b, a)`; earliest date wins; **unknown keys survive the merge** and `readLog` drops them |
| **B11** every tier reachable | for every def with `supply` and each course it is offered on: every tier ≤ 0.6 × supply (or supply `'unbounded'`). Also: G01 has ≥ 3 verified games per offered course; V01 refs are verified levels; D01 / F09 only on courses with 12-key levels |
| **B12** test takes stay out | `applyTake(…, { test: true })` leaves `cleanBpm`, `goalBpm`, `streak`, `fails`, `ewma`, `takes`, `history`, `passLog`, `channels`, `rubato`, `firstClean` and `vyN` unchanged and writes `test`. `drillEvents(…, { test: true })` events carry `test: true`. `practiceDays`, `withRatingGain` and `statsAfterEvents` ignore them. `recordDrillNow` writes no `stats.days`, XP or counts for them. The ledger books kind `test`, which `measuredMsOn` excludes |

Report mode from B0; fail mode from B4.

---

## 4. Records strip

**Where:** Progress → Badges below "Earned", plus a two-record line on Profile. Records are not badges: no card, no pip, no feed.

| Record | en / he | From |
|---|---|---|
| Longest streak | Longest streak / הרצף הארוך ביותר: "{n} days" / "{n} ימים" | `streakState(...).best` |
| Best week | Best week / השבוע הטוב ביותר: "{h} h {m} min" | max(`sessionTotals.bestWeek.ms` (practiceSession.ts:38), the best ISO week of Σ `statsDays.am`) |
| Fastest clean | Fastest clean / הנקי המהיר ביותר: "{item}: ♩{bpm}", ≤ 3 | the 3 most-played families: max `cleanBpm` over items at ≥ 95 % of target (practice-only after D8) |
| Kit records | Kit records / שיאים במערכת | `levelRecord` (drumRecords.ts:19) ≤ 2; "Rudiment Rush: ♩{bpm}" (`counts.rushBpm`) |
| Right-answer run | Longest run of right answers / רצף התשובות הנכונות הארוך ביותר: "{n} in a row" | `records.run.n` (stats.ts:86) |
| Game | Furthest game stage / השלב הרחוק במשחק: "{item}: `stageLabel(n)`" | max `gameClearedIndex` |
| Echo chains | Longest echo chain / שרשרת ההד הארוכה: "{n} notes" | `progress.games` (progress.ts:101) |

A row shows only when its value exists and is ≥ 1. With no rows there is no strip.

---

## 5. The shelf (Progress → Badges, `ui/BadgeShelf.tsx`)

**Layout.** One column; cards on `--card` with `--radius` and `--shadow-s`; card titles `--st-card-title`. A course filter ("This course · {course}" / "All courses") uses the Badges.tsx:236–244 pattern.

### 5.1 Recent

"Recent" / "לאחרונה". The last 3 keys by **earned date** (true and consistent; D2). Each shows a 72 px disc, the name and the fact line, e.g. "C major · hands together · ♩72 · 3 Dec".

### 5.2 Next up

"Next up" / "הבאים בתור". At most 3 rows (§2.5).
- **Each row:** a 40 px outline disc, the name, `remains`, and a bar (`--st-tonal` track, `--st-tonal-ink` fill, ≤ 92 %).
- **Absent** when there is no row.
- **Consistent:** it reads the same log as the pips.

### 5.3 Earned by family

One card per family with an earned badge, ordered L, F, D, T, C, R, E, B, V, P, S, G:

| Family | Header en / he |
|---|---|
| L | `LEVEL_WORDS.levelsFamily` (Levels / רמות) |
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

- **Headers show a count only:** "8 badges" / "8 תגים"; "1 badge" / "תג אחד".
- **Tiles:** a 64 px disc, the name, pips (filled = earned, one outline = the next tier when it exists). The tier lives only in the disc's `aria-label` ("II of IV" / "II מתוך IV"), never in rendered text, and "דרגה" is never used (G2-e).
- **The Levels card groups by area:** First steps and then the highest level (`<AxisName> · <LevelName n>`); course levels first; the earlier levels are in the detail sheet.

### 5.4 Records

§4.

### 5.5 Empty state

"Your first badges come with your first exercises." / "התגים הראשונים מגיעים עם התרגילים הראשונים."

One small button: "Start practising" / "להתחיל לתרגל" → Today.

### 5.6 Links to sources

| Badge | Opens |
|---|---|
| F, T, D | the item page |
| L | the area row (PM §6.2) |
| C | the path node |
| R | repertoire / My song |
| E01 / E02 | Over time (channels) |
| E03 | the transcription coach |
| E04 / E05 | the Ear area |
| V | the vocal level |
| G01 | the course games |
| S | Friends / the class |
| P | Over time |
| K | the family hub |

The detail sheet shows the earned tiers with their dates, and the next tier's `remains` only.

### 5.7 The disc (`ui/BadgeDisc.tsx`)

- **Construction:** three stacked tonal sheets from `paper/kit.ts`, no outlines. One glyph per family plus a corner course tab.
- **Tier:** pips under the disc, never colour alone.
- **Sheet hues:**

  | Family | Hue |
  |---|---|
  | F | lemon |
  | L | purple |
  | P | teal |
  | T | tangerine |
  | D | lilac |
  | C | sky |
  | R | pink |
  | E | sky |
  | B | teal |
  | V | teal |
  | G | lilac |
  | S | pink |

- **Contrast:** the lemon (#ffd43b), teal (#12c9b4) and sky (#3ab8ff) sheets carry **ink glyphs** (`--ink-c` #1e1033), never white. There is no yellow-on-white and no pale yellow behind a glyph. `scripts/contrast.mjs` and `scripts/yellow.mjs` must pass.
- **Next up rows** use the outline state (`--line-strong` sheet, `--ink-dim` glyph).

### 5.8 Sharing

- **The card:** 1080 × 1080 through `shareCanvas` (Stats.tsx:1079, kept). It shows the disc, the name (700 64 px), the fact (40 px `#ddd3f5`), the date and course, the tier numeral, and the wordmark.
- **Never:** a metal, "unlocked!" or emoji.
- **File name:** `toneturn-badge-<slug>.png`.
- **Firsts are shareable by the learner.**

---

## 6. The unlock moment

### 6.1 Timing

**Shown:** at a block or session end, after a lesson's result, or on a non-practice route after a save.

**Never shown:**
- during a take, a count-in or a coach run (`useCoachQuiet`);
- while a practice run is active on drills, licks, vocal or game routes (fix F5).

### 6.2 One card per session

| Case | What shows |
|---|---|
| Budget | At most one card per practice session (`SessionRecord.id`); outside a session, at most one per local day |
| A level-up moment is due (PM §6.11) | It leads. The session's badges become one line: "Also: Hands together" / "וגם: ידיים יחד". Level badges are already its content |
| Otherwise | One `BadgeCard` for the highest candidate (§2.2), by priority L01 > F > D/T > C/R/E/B/V/K > P > S. G02 never gets a card. **An L01 card** reads "Technique · First steps" with the line "Also: Time · First steps" when several areas started in the session |
| The rest | The SessionEnd line "+2 badges on the shelf" / "‏2 תגים חדשים על המדף", plus the "new" dot. No toast |
| `settings.cleanView` (App.tsx:1806) | Suppresses the card and the SessionEnd badge line. The shelf still updates |

### 6.3 The card (`BadgeCard` in `UnlockHost`)

Slide 6 (`.lu`, progress-model.html:218–230):

| Part | Value |
|---|---|
| Background | `#1a0d30` |
| Disc | `BadgeDisc` 120 px; the sheets stack in, ≤ 0.8 s (paper/motion.ts `playIcon`) |
| Kicker | "Badge · Piano" / "תג · פסנתר" (12 px, letter-spaced, `#c9bbef`) |
| Title | **700 30 px**, white |
| Fact | 14 px, `#ddd3f5`, ≤ 2 lines at 320 px |
| Tier | pips |
| Button | one "Continue" / "המשך": 52 px, `--lemon` with `#1e1033` ink |

**Never:** particles, auto-advance, Toni celebrating, confetti, emoji, metal words, "New badge!", "Nice!".

**Reduced motion:** a static disc and a 120 ms fade.

**Accessibility:** `role="dialog"`, `aria-modal`, `aria-labelledby`; `aria-live="polite"` with "{kicker}. {name}. {fact}"; focus on Continue; Esc closes; focus returns.

**Fit:** 320 × 720.

### 6.4 Combination with the level-up

The host and the budget are shared. A jump gives one moment and all its level badges.

### 6.5 The feed and privacy

**Posted** (as `badge`): P01–P05 at tiers III–IV and the K summits. Both only with sharing `'activity'` (PM §6.13 `canSeeActivity`) and under `effectivePrivacy(...).feed` (App.tsx:1712).

**Not posted:**
- Levels and the first standard (they already have `level` / `standard` rows, PM §6.13, socialRound.ts:111–114);
- firsts (private).

`activityText` (socialRound.ts:136): "earned a badge: {name}" / "קיבלו תג: {name}". Unknown keys render nothing.

---

## 7. Pacing

### 7.1 Targets (unit: an event, D11)

| Period | AB target (non-Level events) | Level events (L01–L03), reported |
|---|---|---|
| Week 1 | about 1 per practice day | First steps as areas start |
| Weeks 2–4 | about 2 a week | — |
| Months 2–3 | about 1 a week | Level 1s |
| Months 4–12 | 2–3 a month | — |
| Year 2 on | 1–2 a month | — |

**Targets the harness checks** (met by tuning thresholds, not by runtime rules; R2):

| # | Target |
|---|---|
| T1 | ≤ 1 card per session; cards a week ≤ practice days (hard, by construction) |
| T2 | non-Level medians within ±50 % of AB's targets per persona, for casual, regular and daily |
| T3 | ≤ 6 non-Level events in any week |
| T4 | no week in weeks 1–6 without an event (any family) for learners practising ≥ 3 days, in ≥ 90 % of runs |
| T5 | every tier reachable (B11) |

The old H3 / H4 (queue waits) are retired with the queue.

**Why Levels are apart (D11):**
- Every Level badge and every First steps badge is an owner-requested badge that maps 1:1 to a measured `LevelUp` (PM §2.8). Its cadence belongs to the measurement model, not to badge tuning.
- Counting them inside AB's bands would force cutting owner-requested badges.
- What the learner experiences is still capped by T1.

### 7.2 The harness (`tests/badgePacing.test.ts`, B2): the only evidence

**Learners.** `tests/fixtures/badgeLearners.ts` builds real `Progress` + `Settings` per course (keys, guitar, bass, drums, voice, ear) × persona:

| Persona | Pattern |
|---|---|
| casual | 3 days, 15 min |
| regular | 5 days, 30 min |
| dedicated | 6–7 days, 60 min |
| returner | 4 days, 25 min, with a 3-week gap |
| daily | 7 days, 20 min |
| placed | regular, placed at Level 3; levels awarded only from measured jumps |

Each runs with 4 seeds, and each seed takes about half of the optional branches.

**Writers:**
- takes go through `applyTake` (ladder.ts:119), on items drawn from the real catalogue in path order, with PM E0 channels (so fresh and sight follow the real shape supply);
- results go through `applyResult` (progress.ts:866);
- sessions go through `withSessionRecord` (progress.ts:1420);
- Ear trials and LevelUps go through the PM modules.

**Run:** `evaluateBadges` after each practice day, then `badgeLogAfter`; the card choice is simulated per session. It asserts T1–T5.

The owner's two calibration accounts are checked by a local script, `scripts/badge-pacing-real.ts`, on exported JSON outside the repo. Ids never enter the repo.

### 7.3 Assumptions model (not evidence)

**The model.** `C:\Users\user\AppData\Local\Temp\claude\c436aed9916024df\7d95a6bd-c8e4-46b3-b5db-c36d5288cc2e\scratchpad\badges\pacing2.mjs` (run with `node pacing2.mjs --unreached`). v2 of the model:
- has no queue;
- counts events;
- includes First steps, Levels and a placed persona;
- uses the spec's course lists;
- bounds fresh and sight by the supply in §1.2, with assumed rates (0.4 new ear shapes and 0.3 sight shapes an hour, plus the piano daily dose; 24 cold trials an hour for Ear);
- models areas opening one every 2 practice days;
- uses Level costs of 1.6 · L^1.75 area-hours.

Its numbers only show that the thresholds are plausible.

**Medians, 6 courses × 4 seeds:**

| Persona | Non-Level: week 1 per practice day | Weeks 2–4 a week | Months 2–3 a week | Months 4–12 a month | Year 2 a month | Max a week | Level events, year 1 | All events, week 1 per practice day | All, months 2–3 a week |
|---|---|---|---|---|---|---|---|---|---|
| casual | 1.0 | 1.0 | 0.9 | 2.2 | 0.8 | 4 | 20 | 2.0 | 1.1 |
| regular | 1.0 | 2.3 | 1.8 | 3.2 | 0.9 | 6 | 37 | 1.8 | 2.7 |
| dedicated | 1.67 | 3.3 | 2.4 | 2.9 | 1.0 | **10** | 61 | 2.5 | 4.0 |
| returner | 1.0 | 2.0 | 0.8 | 3.2 | 1.3 | 5 | 29 | 1.75 | 1.3 |
| daily | 0.86 | 2.3 | 1.8 | 3.3 | 1.0 | 6 | 35 | 1.57 | 2.8 |
| placed | 1.0 | 2.7 | 1.7 | 3.2 | 0.9 | 6 | 23 | 2.4 | 1.7 |

**Against T1–T5:**

| Target | Result |
|---|---|
| T1 | holds by construction (≤ 1 card a practice day; max cards a week = practice days) |
| T2 | casual, regular and daily are within ±50 % except **regular and daily months 2–3 (1.8 against about 1)** and **casual weeks 2–4 (1.0 against about 2)** |
| T3 | met except **dedicated (10 in week 1)** |
| T4 | casual empty in 3 of 24 runs (87 %, against ≥ 90 %); placed empty in 16 of 24 (their early weeks are measured jumps, then a lull; allowed by R2: "let it stay empty") |
| T5 | B11 holds by construction of the §1.3 tiers |

**Long-horizon tiers** that no modelled persona reaches within 2 years (reachable by supply, slow by design): T01 IV, D01 IV, D02 IV, D04 IV, E06 IV, C03 IV on voice, S01 III–IV.

**Tuning left to B2 on real writers:**
- months 2–3: raise G01 / R04 / D02 tier I if the real data matches;
- dedicated week 1: raise F08 / T02;
- casual weeks 2–4: lower P02 / P03 tier I.

The model alone is too crude to set these.

---

## 8. Fix list (current bugs)

| # | Bug (HEAD) | Fix |
|---|---|---|
| F1 | "Contrary Motion" = `tech:scales:5` (badges.ts:573), while scales level 4 is contrary (generate.ts:6120): titles are indexed by position | retired; F05 reads the itemId |
| F2 | 26 of 98 families' title lists don't match their level counts; 201 shown levels have no badge. Examples: scales 7 / 36, harris 7 / 29, k-sharm 7 / 48, k-cadlib 7 / 29, k-lh 18 / 17, g-hlfast 5 / 4. Full list: scales, arpeggios, fingers, control, advanced, harris, jazz, voicings, accomp, k-sixdim, k-bebop, k-reharm, k-vl, k-keys, k-vocab, k-phrase, k-solo, k-tune, k-ctx, k-harrisline, k-lh, k-gig, k-cadlib, k-keylick, k-keyx, g-hlfast | retired (L02) |
| F3 | `pitchCents` is never written (achievements.ts:107) | B0 (E05) |
| F4 | `steadySec`, `fretboardAll`, `eqThird` and `duelsWon` are never written (stats.ts:68–75) | `steadySec`: B0 (V02); the rest dropped |
| F5 | the overlay opens between drill takes (App.tsx:4985–4987, effect :1817) | §6.1 |
| F6 | toasts (App.tsx:1810, :1665, :1673; achievements.ts:213) | removed |
| F7 | zeros and counters: Badges.tsx:84, :131, :199, :249, :274, :298; Stats.tsx:1012; Extras.tsx:166; strings.ts:795, :1729 | removed (B2) |
| F8 | metal words: Badges.tsx:44–48, :168, :191; BadgeUnlock.tsx:154; Stats.tsx:161 | removed (B1) |
| F9 | `tempoRecords` counts every rise of the ladder's goal (progress.ts:1058) | retired |
| F10 | `evenCv` takes any tempo (progress.ts:1059) and is a persistent min | `evenCvTarget` (D05); `evenCv` dropped |
| F11 | `cleanItemsOf` (badges.ts:743–756) misparses drum ids | parse by `ItemState` fields; drum `kind` = `<level>:<name>` |
| F12 | **level-test takes write ladder state, events, days, XP and time as practice** (Drills.tsx:3358–3359, :3423–3424) and use up the item's fresh chance (channel.ts:25) | A-PM-3 (PM E0) |
| F13 | `feedWorthyBadge` posts firsts (socialRound.ts:78) | `def.feed` |
| F14 | emoji in `RULES` (achievements.ts:92–139) | retired |
| F15 | the Hebrew-only weekend default (App.tsx:1795) | retired |
| F16 | voice sight levels are fixed melodies (vocal.ts:1205–1211) but would count as sight-reading | voice is out of F06 / E02 (R5) |

---

## 9. Build phases

- `npx tsc -b` before every commit.
- Spec-only review rounds until clean before B3.
- **Order:** PM phase 0 (`LEVEL_WORDS`, `AxisName`, the guard helper) → **PM E0 with A-PM-3** → B0 …

| Phase | Content | Tests |
|---|---|---|
| **(PM E0)** | freshness + **the test-take flag** (A-PM-3) | **B12**; PM G8-a, b, c, h |
| **B0** | writers: `firstClean`, `statsDays.am` + its merge line, `lessons[id].share`, `pitchCents` (`applyResult`), `steadySec` (`recordVocal`), `evenCvTarget` (+ `m.bpm`); the `assignDone` / `classLessons` mirrors stubbed; guards B1–B12 in report mode; extract and translate the strings (8 catalogues) | writer round-trips; merges (`am` max, `evenCvTarget` min); a fine-pitch fixture gives 25¢ |
| **B1** | `badgeCatalog.ts` (70 + K) with `supply()`, `badgeEngine.ts` (`badgeCtx`, `evaluateBadges`, `badgeLogAfter`, `readLog`), `badgeRecords.ts` | positive / negative per def (placement, test, demo, known-channel negatives); jumps; tiers passed through; B3 Proxy; B10; B11; ≤ 15 ms |
| **B2** | `badgeLearners.ts`, `badgePacing.test.ts`, `scripts/badge-pacing-real.ts` | T1–T5 (T1, T5 fail mode; T2–T4 report until B4, then fail) |
| **B3** | `BadgeShelf`, `BadgeDisc`, records, `BadgeCard` in `UnlockHost`, SessionEnd line, share, App wiring (§2.6, §6); the LevelUp "Also" line with PM phase 3 | he / en × 320 / 390 / 1280 × light / dark; B2 and B7 renders; contrast.mjs + yellow.mjs; 320 × 720 |
| **B4** (with B3) | §3 deletions; migration §2.7; tests updated; guards → fail | migration fixture (implied maps only; `even-*` / `lick-10` re-derived); a stale device's union keeps unknown keys and `readLog` ignores them |
| **B5** | L01–L06 on PM phase 1 (LevelUp log) + phase 3 | a placed L3 learner's measured jump to L4 awards L01 and L02 1–4 (passed through) in one event, with no award at placement |
| **B6** | the feed with PM phase 6 | P III posts only with `'activity'`; F never; L not duplicated |
| **B7** | teacher mirrors; S03 / S04 on the shelf | class fixtures |
| **UI audit** | PM §12 matrix for the shelf, card, records and share | as PM §12 |

**Everything connects:**

| Connection | How |
|---|---|
| Path | C01 / C02 link to path nodes |
| Map | L01–L03 = the area levels |
| XP | none (O2) |
| Leagues | S02 |
| Level test | excluded from earning and from practice data (A-PM-3) |
| Workout | P04; cards at session end |

---

## 10. Amendments to SPEC-PROGRESS-MODEL v3 (to apply there; not edited here)

- **A-PM-1 (§6.12, checked against v3).**
  - Point 4's rename table and the `BadgeTone` (tone1…top) row are moot: the generated families retire, and SPEC-BADGES shows tiers as pips with no tone.
  - "The badge system stays" is implemented by SPEC-BADGES (`BadgeShelf`, `UnlockHost`, share). The files badges.ts, gameBadges.ts and achievements.ts are replaced.
- **A-PM-2 (§11 phase 5).** The badge part of phase 5 is SPEC-BADGES B3 + B4; phase 5 merges with them.
- **A-PM-3 (§3A.1 and phase E0: the test-take flag; a bug fix, shipped with E0).** E0 already touches `drillEvents` at the two level-test call sites and rewrites `defaultChannel`, so it is the right home.
  1. **`TakeOpts.test?: true`** (ladder.ts:21). `applyTake` (ladder.ts:119) with `test` returns the state with every ladder field unchanged (`cleanBpm`, `goalBpm`, `streak`, `fails`, `ewma`, `takes`, `history`, `passLog`, `channels`, `rubato`, `firstClean`, `vyN`), and writes `ItemState.test = { n, clean, sight, fresh, bestBpm, at }` (merge: max per field, latest `at`). It also records the shape key in E0's **`channelSeen`**, so the item's next practice take is never fresh: the test used up its novelty honestly, and `takes` staying 0 cannot fake a first take.
  2. **Drills.tsx:3358 and :3423** pass `test: true` to `applyTake`. Drills.tsx:3359 and :3424 call `drillEvents(d, m, at, session, n, ch, { test: true })` (events.ts:233, the signature E0 already extends with `ch`). That adds **`RatingEvent.test?: true`** (rating.ts:42).
  3. **Readers that skip `test` events:**
     - `earTagsOf`, `subEvidence`, Ear readiness and the cold trials (§3.2, §3A);
     - `practiceDays` (progress.ts:1587, its `g:` event branch);
     - streak;
     - `withRatingGain` / `weekGains` (progress.ts:205, Momentum);
     - `statsAfterEvents` (statsDays items / byArea);
     - snapshots;
     - SPEC-BADGES B01.

     The internal Elo fold may keep them for adaptivity (§2.6), since that is never visible. The level test's Ear answers (lesson results from the Ear level test) carry `test: true` on their events in the same way.
  4. **`recordDrillNow`** (progress.ts:1045–1068) with a test state writes no `stats.days` entry, no XP (the level test passes `xp = 0` instead of `drillXp(m)`, Drills.tsx:3359, :3424), no counts, no `withDrillGains` and no `takeCounts`. Placement outputs (`placedTier`, start goals) come from the level test's result path, not from takes.
  5. **Time.** `KINDS` (practiceTime.ts:35) gains `'test'`. The level-test screen sets the clock kind `test`; `bookResult` (storage/practice.ts:251) books `lessonId === 'placement'` as kind `test`. `measuredMsOn` (practiceTime.ts:300) excludes `test`, as it does `tool`.
  6. **Tests:** SPEC-BADGES B12, plus G8: a level-test `ear-fresh` check writes no Ear skill.

  This replaces v1's A-PM-3 (an aggregate subtraction, which E0 cannot use per take).
- **A-PM-4 (§2.5).** `LEVEL_WORDS` gains `levelsFamily` ("Levels" / "רמות") and `allAreas` ("Every area" / "כל התחומים"); `first` ("First steps") already exists.
- **A-PM-5 (§9.3).** "The badge shelf" in the render set = `BadgeShelf`, `BadgeCard` and the records strip.
- **A-PM-6 (§6.12 ids).** Badge ids are SPEC-BADGES's: `L01:<course>:<area>` (First steps), `L02:<course>:<area>:<n>`, `L03:<course>:<n>`. They replace the placeholder `level:<course>:<area>:<n>` / `courselevel:<course>:<n>`.
- **A-PM-7 (D5 / §6.12 point 3).** "First skill" badge = SPEC-BADGES L01 "First steps", hidden. It gets a badge card only when it is the session's chosen card (§6.2); otherwise the PM §6.9 SessionEnd line carries it.

---

## 11. Owner questions

**None.**
- **R1:** the owner asked for "new skills" (AB §0) and approved AB's L family, which had it, so L01 is restored without a question.
- **The rest:** UI and measurement details (D1–D13), thresholds from supply (B11) and the harness (§7).
