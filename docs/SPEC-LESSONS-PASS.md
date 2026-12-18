# SPEC — Lessons pass: a clear lesson before every new topic, reachable from every exercise (v0.1, 2026-12-18)

Doc status: canonical — approved: 2026-12-18 owner; v0.1, all 5 owner questions approved with the defaults (short lesson before the first technique take with Skip; above-placed topics offered, never gated; no {name}; written scale/chord/rhythm/voicing may illustrate theory, tunes/phrases/licks only generated or PD; piece intro once before the first take); a lesson before every new topic, one link from every exercise, `teaches` per level, tone rewrite, coverage sweep (2026-12-18)

**Facts from:** `docs/AUDIT-LESSONS-2026-12-18.md` (cited as AL §n). **Reads with:** SPEC-CONTENT-REGISTRY v1 (CR-REG; §2.2 descriptor, chunk C10 lessons), `docs/LESSON-DEPTH-BRIEF.md` (lesson format), SPEC-LEVEL-TEST-ADAPTIVE (placement), memory notes `lessons-pass-todo`, `mature-clean-ui`, `compact-questions-feedback`, `path-names-and-brief`, `only-verified-theory`, `unified-engines`, `content-registry`, `principle-sweep-tests`.
**Code pin:** `redesign-v2` at `8fbe49797`. **Wins where it differs:** this spec, for how a lesson is keyed and opened. The `MiniLesson` format (core + In depth) is unchanged.

---

## 0. Summary

Today 76 technique levels have no lesson, 1397 open only a generic family lesson, 35 Ear/vocal levels have none, 165 game steps have none, and four exercise surfaces have no link to a lesson at all (AL §0, §1). Lessons are found through a flat 1124-key `UNIT_LESSON` map, a family fallback, and a refresher that can show a different topic's lesson as "Recap" (AL §1, §4). Four screens open lessons four different ways.

This spec makes one rule, one key model, one gate and one link:
1. Every level declares what it **teaches** (concept ids). A concept that is new to the learner gets its lesson before the first take.
2. One concept table maps concept → lesson. `UNIT_LESSON`, `DRILL_CONCEPT`, `TOPIC_LEVEL_CONCEPT`, the family fallback, `VOCAL_FAMILY_UNIT` and the refresher's cross-topic fallback are deleted.
3. One `LessonLink` component opens the lesson from inside every exercise surface.
4. About 85 new lessons, built lowest level first; the 27 generic `fam-*` lessons are replaced, not kept beside the new ones.
5. All lessons are rewritten to a plain adult tone. Every new lesson cites a source class.
6. `tests/lessonCoverageSweep.test.ts` (C1–C8) pins it, with ratchets that only go down.

## 1. The rule

- **R1 Lesson first.** The first time a learner meets a level whose `teaches` holds a concept they have not seen, the brief page shows that concept's short lesson (the core) before the first take, with "Skip, I know this" / "דילוג, אני מכיר את זה" (today's `LessonGate` strings). This is today's `LessonGate` (`App.tsx:4968-4999`, `tests/lessonGate.test.ts`), now used for **every** kind: technique, Ear/theory topic, vocal, game, Perform, workout. Technique stops being "offered only" (`App.tsx:2793-2796`); see Q1.
- **R2 Seen once.** A concept counts as seen when its lesson was played to the end or skipped (`learned` / `miniSeen`, unchanged). A seen concept never gates again. Opening a lesson gives no XP, minutes or evidence (unchanged, `TheoryHelp.tsx:7`).
- **R3 Already known.** A concept is *known*, offered through the link and never gated, when every level that teaches it lies below the learner's placed level (level test, Q2), or when `LessonGate` already finds it "Known from your playing" (today's evidence rule, unchanged).
- **R4 Reachable from inside.** Every exercise surface that can start a take shows `LessonLink` when its item has a concept with a lesson. Surfaces: `DrillTake`, `RubatoTake`, `Lesson` (questions), `Vocal`, `Perform` tabs, `DrumGame`, the arcade games, the piece page (§3.2), the Drills result, the lick trainer, the path step sheet.
- **R5 One component.** `LessonLink` is today's `useTheoryHelp` button and `TheorySheet` (`TheoryHelp.tsx:73`, `:257`), lifted into `src/ui/LessonLink.tsx`: the bulb icon in the existing control row, "New idea" highlight until seen, sheet with glossary line, Short lesson, In depth. The Ear "Recap" button (`Lesson.tsx:862-873`) and the brief's "Quick refresher" (`Lesson.tsx:1839-1842`) become this component. No per-module copies; C5 fails on a second implementation. No new design: the look is the current About sheet. It sits in the existing control row, so no exercise gains a row (exercise fits one screen).
- **R6 Mid-take.** Opening the sheet during a take stops the take without grading it (no miss, no tempo drop) and returns to the same take state when closed (never lose progress). On hands-free instrument runs the link is tap-only and never opens by itself.
- **R7 Several new concepts.** If a level teaches two new concepts, the gate plays the first; the second is listed on the brief as a link. A level should rarely teach more than one new concept (curriculum flow rule); C4 lists levels with three or more.

## 2. The lesson key model

### 2.1 `teaches` and the concept table
- **Concept.** One row per idea in `CONCEPT_LESSON` (`src/content/theoryConcepts.ts`, 45 rows today, each with an optional glossary `term`). It becomes the only map: `concept id → { lesson id, step?, deep?, term? }`. New concepts are added there (Charleston, sus chords, power chords, compound metre …).
- **Level field.** Every level gets `teaches: ConceptId[]`: technique `LevelDef` (`generate.ts:6875`), Ear topic levels, vocal levels, game defs, hand-made lesson steps. **Carry-forward:** an empty `teaches` inherits the previous level's concepts in the same family, so harder levels of the same idea need no entry. Level 1 of every family and topic must declare. A level whose concept is new for its family names it; that is what decides a new lesson.
- **Lesson field.** `MiniLesson` gains `covers: ConceptId[]` (what it teaches) and `source` (§5). A concept has exactly one primary lesson; a lesson may cover a few closely related concepts.
- **Resolution (one function).** `lessonFor(item) = CONCEPT_LESSON[firstUnseen(item.teaches) ?? item.teaches[0]]`. Used by the gate, `LessonLink`, the path step sheet, the refresher and search. Nothing else resolves lessons.
- **Deleted, no second layer:** `UNIT_LESSON` (`units.ts:59`), `DRILL_CONCEPT` / `TOPIC_LEVEL_CONCEPT`, the family branch of `ladderLessonKey` (`minilessons.ts:92`), `VOCAL_FAMILY_UNIT` (`pathWiring.ts`), `vocalUnit` lesson lookup, `refresherFor`'s sub-skill and skill fallback (`refresher.ts:22-35`, `:48-62`). The topic gate passes the level's concepts, not `topic:<topic>`, so a level lesson such as `reharm-spot:5` → `jazz-deceptive` finally plays (AL §4).
- **Refresher cut.** A question with no concept lesson shows no "Recap" button. A wrong-topic lesson is worse than none; C6 turns the gap into a failing entry.

### 2.2 Fit with the content registry
`teaches` is a descriptor field. In CR-REG §2.2 it replaces `ContentText.lessonKey`: the descriptor states *what the item teaches*, and the lesson follows from the concept table. That keeps "adding content = one place": a new family declares `teaches` on its levels; a new concept adds one `CONCEPT_LESSON` row plus its `MiniLesson` file. CR-REG chunk C10 (lessons) is built as part of this pass. Until the registry's other chunks land, `teaches` lives on today's level definitions and the registry reads it without a rename. `cr-complete` adds: every `teaches` id exists in `CONCEPT_LESSON`, and every concept's lesson exists in `MINI_LESSONS`.

### 2.3 Migration (W0, zero behaviour change first)
1. Generate `teaches` mechanically from today's keys: an own `tech:<level>` key or `DRILL_CONCEPT` entry → that concept (a concept row is created for each lesson used this way); a family fallback → the family's concept, by carry-forward. Snapshot test: every level resolves the same lesson as before.
2. Delete the old maps in the same commit; `lessonWiring.test.ts` moves into the sweep.
3. Then the waves of §3 change `teaches` and add lessons.

## 3. Gaps, in build order (lowest tier first)

Counts are estimates from AL §3; the exact list comes out of W0 plus a human read of each level title (AL §3d is a text heuristic, 422 hits). "Re-key" means an existing lesson already teaches the concept; the level only needs `teaches`. One lesson per concept serves every course (triplets, syncopation and compound metre are shared by piano, bass and drums).

| Wave | Tiers | Levels with no lesson (AL §3a–c) | Concepts met before they are taught (AL §3d) | Generic `fam-*` splits (AL §4) | New lessons (est.) |
|---|---|---|---|---|---|
| W1 | 0–1 | bass `b-first-2..6` (i–m plucking, roots on E/A, root–5th riff); drums `d-first-2..4` (rebound, counting 1 e & a); guitar `g-first-2..5` (holding the pick, first notes, chord changes); piano `k-first-2/5/6` (five-finger positions, hands together), `k-indep-7` (one hand louder), `k-first-8` (re-key bass clef), `k-indep-9/14` (re-key harmonic minor, hand independence), `k-sharm-71` (re-key `sp-shells`); vocal `v-first` 2102–2107 | modes on bass `g-bass-2` (re-key), triplets `b-time-2` (re-key, taught later today), blues scale, transposition `k-ear-17` | `fam-fingers`, `fam-g-fretting`, `fam-g-picking` and other tier-0/1 families | ≈ 20 |
| W2 | 2 | `g-riff-2..4` (power chords), `k-indep-3/10` (two voices in one hand), `k-read-3/4` (position shifts, melody over held notes), `k-rhythm-8` (dotted crotchet, tie), `k-first-11` (pop accompaniment), **`k-sharm-66` Charleston with shells** (the owner's example; `voicings-11` re-keys to it), `k-sharm-73` (sus chords), `k-sharm-74` (shell plus 9th/13th) | barre chords, chromatic approach notes, compound metre, dictation, half/double time, tenor clef, syncopation (taught at tier 7 today), voice leading on bass (re-key `vl-triads`) | `fam-control`, `fam-k-pedal`, and tier-2 families | ≈ 22 |
| W3 | 3–5 | `g-riff-5` (re-key pedal point), `k-indep-2/4/5/6/11` (held notes, ostinato, 3 against 2, legato against staccato), `k-read-5..8` (moving bass, key signatures re-key, minor keys, chords under the melody), `k-rhythm-9..11` (16th cells, 3/8, 6/8 with an anacrusis, dotted 8th), `k-sharm-67/75` (6/9 grips), `k-sharm-69` (re-key locked hands), `k-reharm-3` (ballad voicings), `k-sharm-76` (re-key altered dominant), `k-sharm-77` (♯11 chords) | CAGED, drop 2, rootless (re-key), arco | tier 3–5 families | ≈ 20 |
| W4 | 6–8 | `k-reharm-5/7` (modal comping over a pedal, solo-piano walking 10ths), `k-indep-8/13` (re-key), `k-read-9..15` (double notes, quick study, chorale texture, ornaments, changing metres, lead sheet with hits), `k-rhythm-12..15` (rit. and a tempo, tuplets), `k-sharm-35/41/68` (drop 2&4, shells on the 6th-diminished scales, filled octaves), `k-sharm-29/30` and `g-harm-11..13` (re-key Harris lessons, verified items only) | mordent, the sixth on the fifth (Harris: gated until verified), quintuplets and sextuplets | the long runs: `k-istage` 63 levels on one lesson, `k-rbr` 51, `k-montuno` 24 … (AL §3e) get concepts per stage | ≈ 18 |
| W5 | all | Ear `sight-modulate` 1–5 (singing through a key change); vocal levels 2+ of 13 families (mostly re-key); 16 arcade games (re-key to their concept: guide tones, Harris brothers, enclosures …) | — | — | ≈ 5 |

Total ≈ 85 new lessons; 27 `fam-*` lessons retired once their families are split (their good steps move into the concept lessons). Each wave ends with C1–C8 counts lower and a screenshot set (§4.3).

### 3.2 Repertoire: a piece intro, not a topic lesson
The 147 `repertoire` path steps, `k-first-9` ("A first piece") and the `k-classic` family teach a piece, not a concept. They get a **piece intro** on the piece page, shown once before the first take and reachable from the page afterwards through the same `LessonLink`:
- composer, dates and why it is public domain (from the piece descriptor and `rightsCheck`);
- key, metre, form and sections (from `pieceFacts`);
- the one or two technical points to watch (from `techSpans`), each linked to its concept lesson; unseen concepts are links, never gates;
- an example: the piece's own opening bars, played by the app.
The intro is generated from the descriptor; a human line is optional and must be factual. No intro text is invented. C2 counts a piece step as covered when its descriptor resolves an intro.

## 4. Tone rewrite (all 405 existing lessons, then every new one)

### 4.1 Rules
- No greeting: no "Hey {name}!", "Hi {name}!", "Hello", "היי {name}". The `{name}` placeholder leaves lessons (Q3).
- No exclamation marks in lesson text. No "magic", "secret", "trick", "hunt", "Your turn!", game-show or pep words.
- Plain and adult: one idea per step, short sentences, the fact first, then the example. No "today", no daily-plan framing.
- Short: core within the brief's contract (100–240 English words; the `SHORT` allow-list stays). Explanations beyond that go to In depth.
- Exact: every example note matches the sentence (brief §Voice). Hebrew: plural אתם, the musicians' terms of the brief, רמה for level and דרגה for scale degree, English names and tempos in their own `<bdi>`, no list inside one isolate.
- A lesson names what the exercise will measure, in one line, so the take is not a surprise.

### 4.2 Before / after
1. `bflat-two-homes`, step 1 (`src/content/mini/path.ts:41`)
   - Before: "Hey {name}! Here is a secret of ear training: a note on its own has no job. The key around it gives it one. Meet our note — B-flat." / "היי {name}! הנה סוד קטן של פיתוח שמיעה: …"
   - After: "A note on its own has no job. The key around it gives it one. Listen to B-flat in two keys." / "לצליל לבד אין תפקיד. הסולם שסביבו נותן לו תפקיד. הקשיבו לסי במול בשני סולמות."
2. `bh-scale`, step 5 (`src/content/mini/jazz.ts:455`)
   - Before: "Here is the magic: give every scale note its chord, and they alternate — 6 chord, diminished, 6 chord. Rest, tension, rest." / "וזה הקסם: …"
   - After: "Give every scale note its chord and the chords alternate: 6 chord, diminished, 6 chord. Rest, tension, rest." / "נותנים לכל צליל בסולם את האקורד שלו, והאקורדים מתחלפים: אקורד 6, מוקטן, אקורד 6. מנוחה, מתח, מנוחה."

### 4.3 Process
A script lists every violation (C8); the `content` agent rewrites per file, English and Hebrew together; theory facts are not changed in a tone edit (a fact fix is a separate, cited edit). Screenshots per wave: one Hebrew and one English, 390 px and 1280 px, of a gate, a sheet opened from inside a take, and a piece intro; reviewed critically before the wave is done.

## 5. Verified theory and examples

- **Source class, required on every new lesson** (`source: { class, ref }`), and added to old lessons as they are rewritten:
  - `T` standard theory text (harmony, counterpoint, rhythm and notation as in common conservatory textbooks or graded syllabi);
  - `J` standard jazz pedagogy text (chord-scale, voicings, comping, as in the common jazz theory and jazz piano texts);
  - `M` a named method (Barry Harris, Echols …): allowed only for claims marked verified in `docs/BARRY-HARRIS-THEORY.md` or `docs/THEORY-QUESTIONS.md`; anything else stays hidden by `verifiedContent.ts` and goes on the owner's question list;
  - `I` instrument technique (standard method-book practice for the instrument);
  - `A` the app itself (what the exercise measures, how the take works).
  `ref` names the work or section. A lesson with no class does not ship (C8).
- **Examples.** Musical examples are (a) the level's own generated material, rendered by a shared helper `exampleFrom(levelId)` from the level's generator, or (b) public-domain music under US law from the library (`rightsCheck`). Plain theory illustrations (a scale, a chord, an interval, a single rhythm cell, a voicing) may be written as notes; they are not compositions (Q4). A melodic phrase, tune or lick written by Claude is not allowed. Existing lessons with such phrases are switched to (a) or (b) during the tone pass.
- **Facts about people and pieces** (AL §4 lists 12 names) are kept only with a cited `ref`; uncited ones are cut in the tone pass.

## 6. Sweep test: `tests/lessonCoverageSweep.test.ts`

Walks the real registries (`families(instrument)` for all four instruments, `stepCatalogue()`, `CONCEPT_LESSON`, `MINI_LESSONS` after `loadMini`), never a hand-made list. Each check has an exact allow-list at the top of the file: an entry that starts passing must be removed (the test fails until it is), and a new failure fails. Each list has a `MAX_` constant equal to today's baseline; the rule in the file header is that a `MAX_` may only be lowered. Run in `TZ=UTC` and local time.

| # | Check | Baseline (AL §5) | Target |
|---|---|---|---|
| C1 | Every technique level resolves a lesson through `lessonFor` | 76 | 0 after W4 |
| C2 | Every Ear/theory level, vocal level, game step and lesson step resolves a lesson; every piece step resolves a piece intro | 35 + 165 | 0 after W5 |
| C3 | First level of every family and topic declares `teaches`; every concept id exists; every concept's lesson exists; `UNIT_LESSON`, `DRILL_CONCEPT`, `ladderLessonKey` family branch and `VOCAL_FAMILY_UNIT` are gone (static import check) | 0 dangling; old maps present | 0, maps gone at W0 |
| C4 | A level whose title names a known concept term (the glossary `match` patterns plus the AL §3d term list) has that concept in its effective `teaches`; a level with 3+ new concepts is listed | 422 (heuristic); replaced by the W0 count | 0 after W4 |
| C5 | Every exercise surface of R4 renders `LessonLink` when its item has a lesson (render test per surface); no other component opens `TheorySheet` or a mini-lesson player | 4 surfaces without a link | 0 after the link chunk |
| C6 | Refresher honesty: `lessonFor` of every question topic level returns a lesson whose `covers` holds that level's concept; no fallback path exists | 1 (`sight-modulate`) | 0 |
| C7 | Gate rule (render test): first meeting of an unseen concept shows the lesson before the count-in for every kind; seen or placed-above concepts do not gate; Skip marks seen; a sheet opened mid-take leaves no graded take | pins R1–R3, R6 | stays green |
| C8 | Lesson text: no greeting, no "!", no banned words, `{name}` absent, core word contract, `source.class` present, every example renders | greetings 238, "!" 252, banned words 13, no source 405 | 0 each after the tone pass |

## 7. Measures

Question: does a learner who opens the lesson do better on the first take?
- **Logged per first meeting** (existing data, no new table): concept, whether the lesson was seen before the first take (`miniSeen` / `learned` timestamp vs the first take's time), seen fully or skipped, placed-above (R3), and the first take's verdict score (0..1, the one verdict), plus first-session clean rate and takes to the first clean take.
- **Compare** within a learner: concepts met with the lesson against concepts skipped, at matched tier (±1), same instrument. Report mean first-take score, clean rate and takes-to-clean with counts. Skipping is a choice, so this is association, not proof; say so in the report.
- **Signals per lesson:** skip rate on the gate; opens from inside a take after a miss (a lesson that is reopened after misses did not land); first-take score of learners who saw it. A lesson in the worst decile on two signals goes on the rewrite list.
- **When:** shadow only. No pass rule, tempo or level reads these numbers (pass rules are frozen). Before the beta the data is the owner's accounts, so the first report is descriptive; the comparison report comes with the 2027-01-08 shadow review if n ≥ 30 first meetings per arm, else later.

## 8. Spec-check: holes and answers

| Hole | Answer |
|---|---|
| Advanced learner gated through 40 lessons they know | R3: placed-above concepts are offered, not gated; Skip is one tap and marks seen. |
| Hands-free instrument runs (no clicks between takes) | The gate comes before the first count-in only; between takes nothing opens. |
| Level test and promotion rounds | No gate inside a test or round; `LessonLink` is hidden during a probe (opening it would void the probe). After the test, placed concepts follow R3. |
| Never lose progress | R6: the sheet returns to the same take; Back from a gate returns to the brief; reload resumes at the gate if the concept is unseen. |
| Exercise fits one screen | `LessonLink` is one icon in the existing control row; checked by the existing 320×720 fit test. |
| Offline / lazy chunk not loaded | The concept id is in the index; the link shows and the sheet waits for `loadMini` (cached by the service worker). The gate never blocks on the network: if the chunk fails, it skips and stays unseen. |
| Teacher and own phrases | `teaches` optional; C1 exempts own and teacher items. A teacher may attach a concept. |
| Other locales | Lessons exist in EN and HE; other locales follow SPEC-I18N fallback. The tone rules apply to every catalog. |
| A lesson that covers two concepts | Allowed; the gate opens it at the concept's `step` (existing `step` / `deep` fields). |
| Retired lessons and stored `learned` ids | Lesson ids never change; a retired `fam-*` id stays readable so old `learned` flags count for the concepts it covered (mapping table in W0). |
| Two layers left | C3 fails while any old map or fallback exists; C5 fails on a second sheet or player. |
| Workout concept steps | Already use `LessonGate`; they now go through `lessonFor` like every other kind. |
| Games that are not skill checks | Same gate and link; no XP or evidence from the lesson, unchanged. |
| Wrong theory in a new lesson | Source class required (C8); method claims need a verified entry; the `content` agent's report lists every claim it was unsure of. |

## 9. Owner decisions

1. **Technique, first meeting:** play the short lesson before the first take, like Ear and the workout, instead of only highlighting the link? *My default: yes, with "Skip, I know this".*
2. **Placed above a concept by the level test:** offer the lesson, never gate it? *My default: yes.*
3. **The learner's name in lessons:** remove `{name}` from all lessons? *My default: yes, remove everywhere.*
4. **Examples:** a scale, a chord, a rhythm cell or a voicing written as notes counts as a theory illustration; tunes, phrases and licks must be generated exercise material or public domain? *My default: yes.*
5. **Pieces:** a generated piece intro (composer, form, what to watch, links to concept lessons) once before the first take? *My default: yes, generated from the piece data, no invented text.*

## 10. Chunks and done

W0 key model and migration (snapshot test green, old maps deleted) → link chunk (`LessonLink` on all R4 surfaces, C5) → gate unification (C7) → W1–W5 lessons, one wave at a time, lowest tier first → tone pass across all lessons (can run beside W1–W5, file by file) → piece intro. Every chunk: `npx tsc -b`, the related tests in UTC and local time, C1–C8 lists shorter or equal, screenshots per §4.3. Done when C1–C8 are at target, CI is green, and the owner has seen one gate, one in-exercise sheet and one piece intro on his own piano setup in both languages.

## Owner decision 2026-12-18

All 5 questions approved with the recommended defaults.
