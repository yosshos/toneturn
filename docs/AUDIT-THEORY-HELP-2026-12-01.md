# Audit: theory help from instrument drills (2026-12-01)

Owner request: a learner in an instrument drill who has forgotten the theory can open, from the exercise screen, a short lesson and a longer reading on the topic (example: the first tritone-substitution ii–V–I). Read-only audit of `redesign-v2` (HEAD 89c50bb4). Numbers come from a throw-away script run against the live catalogues (`catalog()`, `guitarCatalog()`, `bassFamilies()`, `allDrumFamilies()`, `VOICE_FAMILIES`, `MINI_LESSONS`, `UNIT_LESSON`). The script was not committed.

## 1. What exists

| Piece | Where | What it does |
|---|---|---|
| Mini-lesson model | `src/content/miniTypes.ts` | `steps` (a 60–90 s spoken core with shown and played examples) plus `more` (an "In depth" continuation). **390 verified lessons, and all 390 have `more`.** So the short lesson and the extended reading already exist in one object. There are no separate long articles. |
| Player | `src/ui/MiniLesson.tsx` `MiniLessonPlayer` | A full-screen player with a glossary chip row (`termsIn`, 3 terms a step) and `startDeep` to open straight on `more`. It resumes from a slot. |
| Refresher | `src/content/refresher.ts` (`refresherFor(q)`, `miniForSkill`), `App.tsx:1397 openRefresher`, `RefresherContext` | Opens the lesson over the exercise, then the exercise resumes (`then`). **Only question-based exercises use it** (Lesson.tsx). |
| Gate (first time) | `App.tsx:1376 gate(unit)`, `ladderLessonKey` (`minilessons.ts`) | The first time a Path step opens, its unit lesson plays (`tech:<level>` first, else `tech:<family>`). Skipped if `learned` / `miniSeen` is set or `settings.miniLessons` is off. **It plays automatically, once.** |
| Family quick lesson | `Drills.tsx:1316 FamilyLesson`, `FAMILY_LESSON` (`mini/guitar.ts:357`) | A "Quick lesson: …" button on a technique family page. It exists for only 18 family ids: guitar 4 (`g-ear`, `g-jazz`, `g-harris`, `g-prog`), plus key changes, cadence charts and tunes on keys, guitar and bass, `k-harm` and `g-cmel`. `VoiceLeadLessons` adds the k-vl / g-vl stages. |
| Lessons list ("Study") | Practice → Study → **Lessons** (`Arcade.tsx:771`, `Learned.tsx`) | All 390 lessons sorted by 8 areas, with an "In depth" button on each row and a Glossary tab. **No search, no instrument filter, no link to the current drill.** |
| Glossary | `src/content/glossary.ts` | 144 terms (label, 1–2 sentence explanation, example, sound). It includes `tritone` and `tritone-sub`. Shown as chips inside the player and as a list under Lessons. |
| Command palette | `CommandPalette.tsx` (Ctrl/⌘ K, desktop only) | Indexes screens, practice topics, songs and settings. "Lessons" is one nav entry. **Lesson titles and glossary terms are not indexed.** |
| Area sheet "Learn" | `Arcade.tsx DomainTiles onLearn` → `miniForSkill` | Progress area sheet. It renders only for courses **without** `COURSE_SECTIONS`, so Ear, theory and voice have it and keys, guitar, bass and drums do not. |
| Unit opener replay | `Path.tsx:657` "About this unit" | Replays the animated unit opener, not the mini-lesson. |

### Exercise screens and their theory links

| Screen | Theory link today |
|---|---|
| Ear / theory question exercises (`Lesson.tsx`), including workout lesson blocks | **Yes.** `ExerciseBrief` has a refresher button (`refresherFor(q)`). The in-run bottom bar has "Refresh" (`Lesson.tsx:799`), which pauses, opens the lesson and resumes. |
| Drill run: brief card + take (`Drills.tsx` run view, `TaskBrief.tsx BriefCard`, `DrillTake.tsx`, coach runs) | **None.** The brief says what to do (hands, tempo, meter), never why. |
| Technique family page (`Drills.tsx:801`) | Only for the 18 `FAMILY_LESSON` families and the voice-leading stages. `familyDirect` skips the family page altogether for families without one. |
| Key session / key matrix (`PracticeKeys.tsx`, `keyCoach.ts`) | None. |
| Lick trainer (`LickTrainer.tsx`), Licks hub | None, except that Transcribe gates `game:transcribe` the first time. |
| Daily workout drill blocks (`Workout.tsx` → drill run) | None. Lesson blocks inherit Lesson.tsx's refresher. |
| Vocal levels (`Vocal.tsx:571`) | First-time gate (`vocalUnit`) only. No in-run link. |
| Path step (instrument) | First-time auto gate only. Once the lesson has been seen, **no replay from the step**. |

## 2. Coverage map (instrument drills)

"Family lesson" means a `tech:<family>` key exists. "Own lesson" means a level has its **own** `tech:<level>` key. Every other level falls back to the family lesson, and because `gate` fires once per lesson id, the fallback plays only at the first level met. A fallback is often the wrong concept. For example, `voicings-10` (tritone sub) resolves to `vl-triads`.

| Instrument | Families | Families with a lesson | Levels | Levels with their own lesson | Family-page "Quick lesson" button |
|---|---|---|---|---|---|
| Piano | 54 | 48 (+6 via a level key) | 748 | **178 (24 %)** | 4 |
| Guitar (`g-*`) | 45 | 41 | 397 | **74 (19 %)** | 8 |
| Bass | 46 | 46 | 432 | **50 (12 %)** | 3 (shared ids) |
| Drums | 29 | 28 | 230 | **19 (8 %)** | 0 |
| Voice | 28 | 28 (vocal units; 13 top families have one lesson for 3–5 levels) | 196 refs | — | n/a |

Every family reaches some lesson, and every lesson has `more`. **The gaps are (a) reach from the drill (0 drill screens link to theory) and (b) concept-specific lessons for theory-heavy levels.**

### Gap table: theory-heavy levels with no concept lesson (by priority: early, then heavy)

| Concept | Levels (examples) | Mapped today | Existing material to point at | Need |
|---|---|---|---|---|
| Tritone substitution | `voicings-10`, `k-reharm-4`, `g-jazz-11`, cadlib "substitutes" rows (`k-cadlib-3/4/8/12/15/18/21`) | `vl-triads` / `cadence-charts` / `g-jazz-comp` | One step each in `cadence-charts`, `jazz-ear`, `prog-games`, `bh-brothers`, `key-moves`; glossary `tritone-sub` | **Write a dedicated lesson**, or deep-link to a step |
| Minor ii–V–i | `voicings-4`, `k-reharm-2`, `k-reharm-15`, `k-sharm-32` | `upper-rootless` / none | Partial (`scales-mm`, `modal-mix`) | **Write** |
| Altered dominant / altered scale | `k-reharm-1`, `k-mmhm-6`, `b-chord-13`, `jazz-5` | none / `chord-scale` / `guide-tones` | `extensions`, `chord-scale` (general) | **Write** |
| Melodic-minor modes (lydian dominant, locrian ♮2 …) | `k-mmhm-1…14, 17, 19, 25`, `g-scales-19`, `b-scale-14` | `chord-scale` (one lesson for 26 levels) | `jazz-2` "Melodic minor and swing" | **Write** one lesson with a deep section per mode |
| Harmonic-minor modes (phrygian dominant …) | `k-mmhm-15…18, 20, 26`, `g-scales-20`, `b-scale-15` | `chord-scale` | `scales-mm` (the harmonic minor only) | **Write** |
| Whole-tone and diminished scales | `k-mmhm-21…24`, `g-scales-21`, `b-scale-9/13` | `chord-scale` / `bass-scales` | `messiaen-modes`, `bh-four-dim` | Map (existing) |
| Rootless A/B voicings | `voicings-13`, `k-cadlib-6/8/9` | `vl-triads` / `cadence-charts` | `upper-rootless` | Map |
| Drop 2 / drop 3 | `voicings-9/15`, `k-cadlib-10…16`, `k-sharm-15…18`, `g-harm-7…9` | `vl-triads` / `cadence-charts` / none | `vl-drop` | Map |
| Quartal / So What | `voicings-7/8`, `k-cadlib-23/24` | `vl-triads` / `cadence-charts` | `planing`, `guitar-tp` | Map |
| Comping rhythms (Charleston, anticipations, Red Garland) | `voicings-11/14`, `g-jazz-1/8`, `d-jazz-4/5` | `vl-triads` / `g-jazz-comp` / `drum-swing-ride` | `comping`, `sp-comping` | Map |
| Upper-structure triads | `jazz-4`, `voicings-16`, `k-reharm-8` | `guide-tones` / `vl-triads` | `upper-rootless`, `modern-colours` | Map |
| Coltrane changes | `voicings-12`, `jazz-9` | `vl-triads` / `guide-tones` | `ctx-coltrane`, `jazz-chains` | Map |
| Backdoor, chains | `k-reharm-4/6` | none | `ctx-backdoor`, `jazz-chains` | Map |
| Locked hands / four-way close | `jazz-8`, `k-cadlib-17/18/22` | `guide-tones` / `cadence-charts` | none (`bh-block` is the Harris block chord, not Shearing) | **Write** |
| Kenny Barron voicing | `k-cadlib-25/26` | `cadence-charts` | none | **Write** (needs a verified source) |
| Neapolitan and augmented 6th | `cadences-5` | `chord-numbers` | none | **Write** |
| Plagal, deceptive, Picardy | `cadences-6/7` | `chord-numbers` | `cadences`, `modal-mix`; `jazz-deceptive` (the only lesson not wired to any step) | Map |
| Diatonic harmonisation (3rds, triads, 7ths on every degree) | `k-sharm-3…18, 43…48`, `g-harm-2…9, 14…16` | none (only `-1` → `scale-harm`) | `scale-harm`, `sevenths`, `chord-numbers` | Map |
| Barry Harris: minor-6th / dominant diminished scales, eight expressions, important minor | `k-sharm-2, 20, 27…32, 34, 38…42`; `harris-8…18, 26…29` (all fall back to `bh-scale`) | none / `bh-scale` | `bh-four-dim`, `bh-brothers`, `bh-six-over`, `bh-borrow`, `bh-m6-bass` | Map where the lesson exists. New text **only** for claims in `docs/BARRY-HARRIS-THEORY.md` (it covers important minor, brothers, borrowing, elevator, 7♭5, drop 2) |
| Guide tones over forms | `jazz-6/7`, `g-impro-4`, `g-jazz-5/9` | `guide-tones` / `progressions` / `g-jazz-comp` | `guide-tones`, `vl-guide` | Map |
| Stride tenths / walking left hand | `k-cadlib-7/11/13/19`, `accomp-11…18` | `cadence-charts` / `piano-lh-styles` | `style-nola`, `walk-approach`, `sp-*` | Map |
| Bebop scales | `scales-34`, `k-modes-3/4`, `g-scales-21` | `key-scales` / `mode-colours` | `vocab-lines` | Map (check that it covers the scale itself) |

Technique-only families (`k-indep`, `k-read`, `k-first`, and most bass, guitar and drum technique families) also have level gaps, but they are not theory topics and are lower priority.

**Totals:** 22 concepts. 14 can be mapped to an existing lesson. **8 need new lessons**: tritone sub, minor ii–V–i, altered dominant, melodic-minor modes, harmonic-minor modes, locked hands / four-way close, Kenny Barron voicing, Neapolitan / augmented 6th. Kenny Barron and Neapolitan need source checks.

## 3. Shared concept ids

- `SPEC-PROGRESS-MODEL.md §3A.6` defines `CONCEPTS: conceptId → member step ids`, seeded with about 6 pairs plus "the 11 ids already shared", to reach about 20. Examples: `note-values` ↔ `drum-values`, `time-signatures` ↔ `d-count`. `knows:<conceptId>` (§3A) is written at harmony and chart Stage A passes. **It is not in code yet**: no `CONCEPTS` table exists under `src/`.
- What a drill can key on **today**: `UNIT_LESSON` (`tech:<level>` / `tech:<family>` → lesson id), `TOPIC_TAGS` / `questionTags` (sub-skill → lesson, used by `refresherFor`), and `FAMILY_LESSON`.
- Recommendation: add a small `DRILL_CONCEPT: levelId | itemKind → conceptId` map, and `CONCEPT_LESSON: conceptId → { lesson, step?, term? }`. Seed `CONCEPT_LESSON` from the same concept ids as §3A.6, so that Ear, Theory and instruments share them. A `step` index allows deep links into an existing lesson (for example the tritone-sub step of `cadence-charts`) until a dedicated lesson exists.

## 4. Proposed design

- **Where the entry point sits.**
  - **Brief card:** a small text link, "About: Tritone substitution", under the two brief lines. It opens a compact sheet with the glossary line (1–2 sentences + a sound) and two actions: **Short lesson** (`steps`) and **In depth** (`startDeep`).
  - **In the run:** one small icon button in the take's control row (the same `learn` glyph as Lesson.tsx's "Refresh"). Tapping it pauses the take (no count-in running). Closing returns to the brief, waiting for Ready (V12: never auto-starts).
  - **Elsewhere:** the same sheet on the family page, the key-session level row, the lick page and the workout drill block.
- **First encounter.** The first take of a level whose concept the learner has not seen (no `learned` / `miniSeen` for its lesson) shows the link highlighted, with "New idea" on the brief. **It is offered, not forced: never auto-played, and the count-in still waits only for Ready.** This replaces the instrument Path's auto gate with the same offer, which matches the owner's "gate page, no auto-play" rule.
- **Phone, one screen.** The link and the icon add no row. The sheet and player are an overlay over a paused take, so the exercise itself never scrolls. The player already fits one screen, and `more` pages through steps.
- **Short vs extended.** Short = the lesson's `steps` (60–90 s). Extended = `more` (what it is, how it sounds, how to play it, a common mistake, where it appears in real music, a recap). While a concept has no dedicated lesson, the sheet shows the glossary term + a deep link to the step of the lesson that covers it.
- **How a view counts.** A theory view is **not practice and not evidence**: no XP, no minutes, no take, no tick, no `knows`, no Path ✓, no streak, and the item's timing and novelty are untouched. It is the same rule as `LEVEL_WORDS.notCounted` and §15's "lessons by their own replay". It writes only `miniSeen` / `learned` (Lessons N/390) and a `theoryOpened` diagnostic event. The take after a refresher is graded normally. Add one guard test: opening the sheet during a run changes no progress field.
- **Discoverability (the coordinator's addendum is in §5):** search inside Lessons, an "For this instrument" filter, and palette indexing of lesson titles and glossary terms.
- **Content to write** (verified theory only; no emoji in copy; Barry Harris text only from `docs/BARRY-HARRIS-THEORY.md`; bilingual en/he like every mini):
  1. Tritone substitution (steps + more)
  2. The minor ii–V–i
  3. The altered dominant and the altered scale
  4. Melodic-minor modes (one lesson, a deep section per mode)
  5. Harmonic-minor modes
  6. Locked hands / four-way close
  7. Neapolitan and augmented-6th chords (source check)
  8. Kenny Barron voicing (source check; leave out until verified)
  9. A `DRILL_CONCEPT` map for every theory-heavy level in the table above (14 concepts mapped to existing lessons), so that no level falls back to an off-topic lesson
  10. About 10 glossary terms for the sheet's one-liner where missing: altered, lydian dominant, four-way close, drop 2, rootless, quartal, Charleston, backdoor, minor ii–V, upper structure (check against the 144 already there)

## 5. Where a learner reaches lessons today (coordinator addendum: Path is now a level ladder)

| Entry point | What it opens | Taps from the Practice tab | Taps from inside a drill |
|---|---|---|---|
| Practice → Study → Lessons (`Learned.tsx`) | All 390 lessons by area, "In depth", Glossary tab | 1 (Lessons) + 1 (area chip) + scroll + 1 (row) = **3 + scroll**. The jazz and harmony areas hold well over 100 rows, with no search | Leave the run (1), back to the hub (1–2), Practice tab (1), then 3 + scroll = **about 6–7 + scroll**. The run must be resumed afterwards |
| Glossary (a tab inside Lessons) | 144 terms | 2 + scroll | about 5–6 + scroll |
| Command palette (Ctrl/⌘ K, desktop only) | Only the "Lessons" screen. Lesson titles and terms are not indexed | 2 + the Lessons steps | Not on phones |
| Exercise brief / in-run "Refresh" (Lesson.tsx) | The lesson behind the current question | — | **1**, but only in ear / theory question exercises. **0 instrument drill screens** |
| Technique family page "Quick lesson" | `FAMILY_LESSON` lesson | Technique (1), family (1), Quick lesson (1) = 3 | Back to the family page (1) + 1 = 2. **Only 18 family ids.** Families with `familyDirect` skip this page |
| Path step (instrument) | First-time auto gate of `tech:<level>` / `tech:<family>` | Path tab, then the step | — . **After it has been seen once, the Path cannot replay it**; "About this unit" replays the opener, not the lesson |
| Path step (Ear / theory topic) | Brief page refresher | Path → step → brief link | 1 (in-run Refresh) |
| Progress area sheet "Learn" (`DomainTiles`) | `miniForSkill` | Progress → area → Learn = 3 | Not on instrument courses: hidden where `COURSE_SECTIONS` exists (keys, guitar, bass, drums) |
| Today | Nothing lesson-specific (workout lesson blocks inherit the refresher) | — | — |

**What got harder after the Path change:**
- With the level ladder, a lesson is met only as the first-time gate of the first step that maps to it. Fallback keys mean most levels never get a concept-specific gate (piano: 570 of 748 levels have no own key).
- On an instrument course, once a lesson is seen, the only way back is the Lessons list (390 rows, no search, no instrument filter).
- One lesson, `jazz-deceptive`, is wired to no step and is reachable only from the list.
- The Progress area sheet's "Learn" is hidden on all four instrument courses.
- Hidden-by-verification lessons are correctly absent everywhere.
- No lesson is broken or orphaned in data: all 390 resolve, and 389 are wired to some unit key.

**Recommendation (in priority order):**
1. Add the drill entry point from §4 (brief link + in-run icon + sheet). This is the owner's ask, and it closes the 6–7-tap path.
2. Add a "Lesson" link on every Path step sheet (instrument and topic) that replays its mapped lesson, plus an "In depth" link. Keep the first-time gate, but make it an offer on the step's brief instead of an auto-play.
3. Lessons screen: add a search field (titles, takeaways, glossary labels) and a default "For your instrument" filter built from `UNIT_LESSON`'s `tech:` keys of the active course.
4. Command palette: index lesson titles and glossary terms (`kind: 'lesson' | 'term'`, opening the player or the term card).
5. Show the area sheet's "Learn" on instrument courses too (map areas → lessons through `CONCEPT_LESSON`).
6. Wire `jazz-deceptive` to the jazz deceptive-resolution levels (`cadences-6/7` or the k-ctx level that teaches it).
