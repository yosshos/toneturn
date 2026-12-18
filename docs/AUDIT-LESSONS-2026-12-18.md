# Audit: lesson coverage, 2026-12-18

Read-only audit for the owner's lessons pass (memory note `lessons-pass-todo`). Facts only; no app code was touched. Branch base: `redesign-v2` at 8fbe49797. Numbers come from a scratch test that loaded the real registries (`stepCatalogue()`, `families(instrument)`, `STEP_SUB`, `areaOf`, `UNIT_LESSON`, `MINI_LESSONS`), not from a guess. The scratch test is not committed.

Vocabulary used below. **Level** = one catalogue exercise level (one technique level id such as `k-comp-17`, one ear/theory topic level, one vocal level). **Topic** in the owner's sense (Charleston, a new voicing) is a level or a run of levels, because the catalogue has no separate "topic" object for technique. **Own lesson** = the level has its own `tech:<level id>` key or a concept lesson (`DRILL_CONCEPT`). **Family fallback** = no own lesson; the level opens its family's lesson (or the first lesson key found by `ladderLessonKey`). **None** = no lesson at all.

## 0. Headline

| | Count |
|---|---|
| Mini-lessons shown (after the verified filter) | 405 (all have an In-depth `more`, all have at least one played example) |
| Technique levels in the catalogue (piano 1023, guitar 392, bass 450, drums 229) | 2094 |
|   with an own / concept lesson | 621 |
|   with only a family-fallback lesson | 1397 |
|   with no lesson at all | 76 |
| Ear / theory topics (levels) | 204 (863); 858 levels have a lesson, 5 do not (`sight-modulate`) |
| Vocal path levels | 191; 30 have no lesson key |
| Game path steps | 205; 40 have a lesson link, 165 do not (147 of them are `repertoire` pieces) |
| Hand-made lesson steps | 39; all have a lesson |

The first level of every technique family and vocal family has a lesson (pinned by `tests/lessonWiring.test.ts:11-14, 27-28`). The gaps are inside families: later levels that introduce a new idea but open the family's lesson or nothing.

## 1. How lessons are stored, keyed and opened today

**Stored.** A lesson is a `MiniLesson` (`src/content/miniTypes.ts:45`): `id`, `area`, `title`, `takeaway`, `steps` (the short core, 100-240 English words by `tests/minilessons.test.ts:26-28`, `SHORT` allow-list at `:8-10` may go down to 40) and `more` (In depth, 5-12 steps, 150-420 words, `:50-54`). 67 files under `src/content/mini/*.ts` each export `LESSONS`; `src/content/minilessons.ts:39` merges them into `MINI_LESSONS` and drops any lesson hidden by `lessonVerified` (`src/engine/verifiedContent.ts:334`). The whole set loads lazily in its own chunk through `src/content/miniStore.ts` (header comment `:1-9`; `loadMini` `:23`); before it arrives every lookup answers "no lesson".

**Keyed.** One flat map `UNIT_LESSON: Record<string,string>` (`src/content/units.ts:59`, 1124 keys) turns a *unit key* into a lesson id. Key shapes and counts: `tech:<family>` or `tech:<level id>` (819), `topic:<topic>` (203) and one level key `topic:reharm-spot:5`, `vocal:<ref>` (41), `game:<id>` (13), `perform:<tab>` (5), and hand-made lesson ids (`'sevenths'`, `'cadences'`, ...). Sources are merged in a fixed order: `pathWiring.ts` first (`units.ts:61`, it only fills gaps), each area file next, `theoryConcepts.ts` `UNITS` last so a level never falls back to an off-topic family lesson (`theoryConcepts.ts:7`, `:141`). Level to concept: `DRILL_CONCEPT` / `TOPIC_LEVEL_CONCEPT` in the same file. Lookup helpers: `lessonForUnit` (`minilessons.ts:86`), `ladderLessonKey` (`minilessons.ts:92`: level key, else family key; vocal: `vocal:<ref>`, family, then `vocalUnit`).

**Opened before the first exercise (four different behaviours).**
- Topic (ear/theory) steps: `App.tsx:2834` `gate('topic:<topic>', ...)` plays the topic's lesson once (until `learned` / `miniSeen` is set) before the exercise. The gate itself is `App.tsx:1977-2003`: it is skipped when automated, when `miniLessons` is off, or when the lesson was seen. Level-specific lessons (`topic:<t>:<level>`) are not used by the gate (it passes `topic:<topic>`); they only reach the refresher.
- Vocal steps: `App.tsx:2808` plays `ladderLessonKey('vocal', ...)` through the same gate. Games and Perform tabs use it too (`App.tsx:5628`, `6062`, `6297`, `Perform.tsx:108`, `Vocal.tsx:629`).
- Technique (Drills) steps: **not played.** `App.tsx:2793-2796` says the lesson "is OFFERED on the drill's brief as a highlighted About link the first time; it no longer plays by itself" and calls `gate(null, ...)`. So a technique level's first exercise is not preceded by its lesson; it is preceded by a link.
- Workout concept steps: `openConcept` (`App.tsx:4968-4999`, `LessonGate`, pinned by `tests/lessonGate.test.ts`): new concept shows the lesson first with "Skip, I know this".

**Reachable from the exercise itself.**
- Drill takes (`DrillTake.tsx:1457-1458`, `RubatoTake.tsx:229`, Drills result `Drills.tsx:2532`, lick trainer via `theoryForLick`): `useTheoryHelp(theoryForDrill(drill))` (`TheoryHelp.tsx:73`, `:334`) gives an "About: <concept>" link on the brief card (`DrillTake.tsx:1984`) and a bulb icon in the control row (`:2168-2199`), highlighted "New idea" until the lesson is seen (`TheoryHelp.tsx:305-316`). It opens a sheet with the glossary line, Short lesson and In depth. Target resolution: `DRILL_CONCEPT[level]`, else `ladderLessonKey('tech', ...)`, else the family key (`TheoryHelp.tsx:62-70`, `:73-86`). When no key resolves, `theoryForDrill` returns null and **the exercise shows no link and no icon**: this is the 76 "none" levels.
- Question exercises (ear, theory): "Recap" button in the control bar (`Lesson.tsx:862-873`) from `refresherFor(q)` (`src/content/refresher.ts:40`). It tries the level key, the topic key, the hand-made lesson key, then falls back to *the first lesson of the same sub-skill or skill* (`refresher.ts:22-35`, `:48-62`). A topic with no lesson can therefore show a different topic's lesson. The brief page before the exercise also has "Quick refresher" (`Lesson.tsx:1839-1842`).
- Path step sheet: `StepLessonRow` (`TheoryHelp.tsx:162`, used `Path.tsx:953`) shows "Lesson" and "In depth" for every step type via `theoryForPathStep` (`TheoryHelp.tsx:106`).
- **No link from inside the exercise**: the Vocal screen (`Vocal.tsx` has only the pre-gate, line 442/629), the Perform tabs, `DrumGame.tsx`, piece / repertoire pages (`App.tsx` `openRep`), and the arcade games. They rely on the gate before the first take, and the gate plays once.

## 2. Coverage tables

Columns: **Levels** total; **Own** = own or concept lesson; **Fam** = family fallback only; **None**; **First level** = lesson that opens the family's first level (own = the level's own key); **Link** = whether the exercise shows the About link (yes for every level with a lesson, no for None; see section 1). "Gate" for technique = offered, never auto-played. Piano rows are split by sub-area (`STEP_SUB`); guitar, bass and drums have no sub-areas, so rows are family within area (`areaOf`).


### Course: keys


**Area `technique`**

| Sub-area | Family | Levels | Own | Fam | None | First level (lesson) | Lessons used | Top tier |
|---|---|---|---|---|---|---|---|---|
| fingers | k-first | 4 | 1 | 0 | 3 | first-piano (own) | 1 | 0 |
| fingers | fingers | 16 | 0 | 16 | 0 | fam-fingers | 1 | 8 |
| fingers | advanced | 7 | 0 | 7 | 0 | fam-advanced | 1 | 8 |
| fingers | k-indep | 5 | 1 | 0 | 4 | hand-independence (own) | 1 | 3 |
| fingers | k-keyx | 4 | 0 | 4 | 0 | fam-advanced | 1 | 5 |
| scales | k-first | 2 | 2 | 0 | 0 | first-thumb (own) | 2 | 0 |
| scales | scales | 40 | 23 | 17 | 0 | key-scales | 6 | 7 |
| scales | fingers | 2 | 0 | 2 | 0 | fam-fingers | 1 | 4 |
| scales | k-sharm | 6 | 6 | 0 | 0 | scale-harm (own) | 2 | 3 |
| scales | k-modes | 11 | 3 | 8 | 0 | mode-colours | 2 | 8 |
| scales | k-mmhm | 26 | 26 | 0 | 0 | mm-modes (own) | 4 | 8 |
| scales | k-switch | 7 | 0 | 7 | 0 | scale-switch | 1 | 6 |
| reading | k-first | 2 | 1 | 0 | 1 | first-clefs (own) | 1 | 1 |
| pieces | k-first | 1 | 0 | 0 | 1 | NONE | 0 | 1 |
| build | k-first | 1 | 1 | 0 | 0 | first-chord-symbols (own) | 1 | 1 |
| comping | k-first | 1 | 0 | 0 | 1 | NONE | 0 | 2 |
| arpeggios | arpeggios | 23 | 2 | 21 | 0 | key-shapes | 2 | 8 |
| hands | advanced | 4 | 0 | 4 | 0 | fam-advanced | 1 | 8 |
| hands | k-indep | 7 | 0 | 0 | 7 | NONE | 0 | 8 |
| hands | k-keyx | 4 | 0 | 4 | 0 | fam-advanced | 1 | 7 |
| balance | k-indep | 2 | 0 | 0 | 2 | NONE | 0 | 3 |

**Area `harmony`**

| Sub-area | Family | Levels | Own | Fam | None | First level (lesson) | Lessons used | Top tier |
|---|---|---|---|---|---|---|---|---|
| connect | cadences | 16 | 4 | 12 | 0 | chord-numbers | 4 | 7 |
| connect | harris | 1 | 1 | 0 | 0 | bh-keys (own) | 1 | 6 |
| connect | k-sixdim | 8 | 3 | 5 | 0 | key-sixdim | 3 | 8 |
| connect | voicings | 7 | 4 | 3 | 0 | vl-triads | 5 | 8 |
| connect | k-reharm | 11 | 11 | 0 | 0 | minor-ii-v (own) | 7 | 8 |
| connect | k-vl | 8 | 8 | 0 | 0 | vl-triads (own) | 5 | 6 |
| connect | k-keys | 12 | 1 | 11 | 0 | key-moves | 2 | 8 |
| connect | k-sharm | 12 | 12 | 0 | 0 | bh-borrow (own) | 4 | 8 |
| connect | k-mediant | 8 | 0 | 8 | 0 | chromatic-mediants | 1 | 8 |
| connect | k-cadlib | 38 | 18 | 20 | 0 | cadence-charts | 7 | 8 |
| build | harris | 2 | 2 | 0 | 0 | bh-block (own) | 1 | 5 |
| build | k-sixdim | 6 | 2 | 4 | 0 | key-sixdim | 2 | 8 |
| build | voicings | 8 | 7 | 1 | 0 | sevenths (own) | 6 | 8 |
| build | k-reharm | 5 | 4 | 0 | 1 | altered-dominant (own) | 4 | 8 |
| build | k-theory | 2 | 2 | 0 | 0 | upper-rootless (own) | 2 | 8 |
| build | k-sharm | 52 | 40 | 0 | 12 | scale-harm (own) | 9 | 8 |
| build | k-dimcol | 7 | 0 | 7 | 0 | bh-brothers | 1 | 8 |
| comping | k-reharm | 1 | 1 | 0 | 0 | approach-slip (own) | 1 | 8 |
| comping | k-sharm | 1 | 0 | 0 | 1 | NONE | 0 | 8 |
| lines | k-theory | 4 | 0 | 4 | 0 | k-theory | 1 | 8 |
| lines | k-sharm | 3 | 2 | 0 | 1 | bh-brothers (own) | 2 | 8 |
| vocabulary | k-theory | 3 | 3 | 0 | 0 | digital-patterns (own) | 1 | 6 |
| scales | k-sharm | 2 | 2 | 0 | 0 | scale-harm (own) | 1 | 3 |
| bass | k-cadlib | 2 | 2 | 0 | 0 | walk-approach (own) | 1 | 8 |
| lhharmony | k-cadlib | 2 | 2 | 0 | 0 | style-nola (own) | 1 | 8 |

**Area `touch`**

| Sub-area | Family | Levels | Own | Fam | None | First level (lesson) | Lessons used | Top tier |
|---|---|---|---|---|---|---|---|---|
| articulation | control | 5 | 0 | 5 | 0 | fam-control | 1 | 6 |
| articulation | advanced | 2 | 0 | 2 | 0 | fam-advanced | 1 | 8 |
| dynamics | control | 10 | 0 | 10 | 0 | fam-control | 1 | 7 |
| balance | control | 6 | 0 | 6 | 0 | fam-control | 1 | 4 |
| pedal | control | 1 | 0 | 1 | 0 | fam-control | 1 | 2 |
| pedal | k-pedal | 7 | 0 | 7 | 0 | fam-k-pedal | 1 | 7 |

**Area `reading`**

| Sub-area | Family | Levels | Own | Fam | None | First level (lesson) | Lessons used | Top tier |
|---|---|---|---|---|---|---|---|---|
| reading | control | 2 | 1 | 1 | 0 | keys-sight-reading (own) | 2 | 2 |
| reading | k-read | 15 | 2 | 0 | 13 | keys-sight-reading (own) | 2 | 8 |

**Area `improv`**

| Sub-area | Family | Levels | Own | Fam | None | First level (lesson) | Lessons used | Top tier |
|---|---|---|---|---|---|---|---|---|
| scales | harris | 3 | 1 | 2 | 0 | bh-scale | 2 | 6 |
| scales | jazz | 2 | 0 | 2 | 0 | guide-tones | 1 | 5 |
| lines | harris | 23 | 8 | 15 | 0 | bh-scale | 3 | 8 |
| lines | jazz | 3 | 0 | 3 | 0 | guide-tones | 1 | 6 |
| lines | k-bebop | 1 | 0 | 1 | 0 | vocab-lines | 1 | 8 |
| lines | k-vocab | 8 | 6 | 2 | 0 | vocab-approach | 3 | 8 |
| lines | k-solo | 10 | 1 | 9 | 0 | solo-rules | 2 | 8 |
| lines | k-ctx | 8 | 5 | 3 | 0 | ctx-brothers (own) | 4 | 8 |
| lines | k-harrisline | 22 | 22 | 0 | 0 | bh-line-devices (own) | 3 | 9 |
| lines | k-hlfast | 4 | 0 | 4 | 0 | bh-line-devices | 1 | 8 |
| lines | k-tpair | 14 | 0 | 14 | 0 | tpair-deep | 1 | 8 |
| lines | k-impro | 7 | 7 | 0 | 0 | sp-phrasing (own) | 1 | 3 |
| lines | k-istage | 56 | 0 | 56 | 0 | sp-phrasing | 1 | 9 |
| vocabulary | jazz | 3 | 1 | 2 | 0 | guide-tones | 2 | 9 |
| vocabulary | k-bebop | 8 | 2 | 6 | 0 | vocab-lines | 3 | 9 |
| vocabulary | k-solo | 1 | 0 | 1 | 0 | solo-rules | 1 | 8 |
| vocabulary | k-istage | 7 | 0 | 7 | 0 | sp-phrasing | 1 | 8 |
| build | jazz | 1 | 1 | 0 | 0 | upper-rootless (own) | 1 | 7 |
| lhharmony | k-bebop | 2 | 0 | 2 | 0 | vocab-lines | 1 | 8 |
| lhharmony | k-solo | 2 | 2 | 0 | 0 | solo-duo (own) | 1 | 8 |
| lhharmony | k-ctx | 1 | 0 | 1 | 0 | ctx-brothers | 1 | 7 |
| lhharmony | k-harrisline | 1 | 1 | 0 | 0 | bh-upbeats (own) | 1 | 5 |
| pulse | k-vocab | 2 | 2 | 0 | 0 | vocab-time (own) | 1 | 8 |
| connect | k-ctx | 3 | 3 | 0 | 0 | ctx-backdoor (own) | 2 | 8 |
| connect | k-tpair | 2 | 0 | 2 | 0 | tpair-deep | 1 | 8 |
| comping | k-ctx | 1 | 1 | 0 | 0 | ctx-ballad (own) | 1 | 8 |
| comping | k-harrisline | 2 | 2 | 0 | 0 | bh-upbeats (own) | 1 | 6 |
| comping | k-tpair | 1 | 0 | 1 | 0 | tpair-deep | 1 | 8 |
| chordmelody | k-tpair | 1 | 0 | 1 | 0 | tpair-deep | 1 | 8 |

**Area `comping`**

| Sub-area | Family | Levels | Own | Fam | None | First level (lesson) | Lessons used | Top tier |
|---|---|---|---|---|---|---|---|---|
| lhharmony | voicings | 3 | 2 | 1 | 0 | comping (own) | 2 | 7 |
| lhharmony | k-comp | 8 | 8 | 0 | 0 | sp-comping (own) | 2 | 8 |
| lhharmony | k-montuno | 5 | 0 | 5 | 0 | style-montuno | 1 | 7 |
| lhharmony | k-souljazz | 5 | 1 | 4 | 0 | comping (own) | 2 | 6 |
| comping | k-reharm | 1 | 0 | 0 | 1 | NONE | 0 | 6 |
| comping | k-organ | 11 | 0 | 11 | 0 | organ-comping | 1 | 8 |
| comping | k-comp | 3 | 1 | 2 | 0 | sp-comping (own) | 1 | 7 |
| comping | k-brazil | 12 | 0 | 12 | 0 | style-bossa-comp | 1 | 7 |
| comping | k-montuno | 20 | 1 | 19 | 0 | style-montuno | 2 | 8 |
| comping | k-gospel | 13 | 0 | 13 | 0 | style-gospel | 1 | 7 |
| bass | k-brazil | 3 | 0 | 3 | 0 | style-bossa-comp | 1 | 5 |
| bass | k-montuno | 1 | 1 | 0 | 0 | style-bolero (own) | 1 | 2 |
| bass | k-souljazz | 2 | 0 | 2 | 0 | style-souljazz | 1 | 6 |
| scales | k-gospel | 1 | 0 | 1 | 0 | style-gospel | 1 | 6 |

**Area `solo`**

| Sub-area | Family | Levels | Own | Fam | None | First level (lesson) | Lessons used | Top tier |
|---|---|---|---|---|---|---|---|---|
| reharm | k-reharm | 5 | 5 | 0 | 0 | tritone-sub (own) | 4 | 9 |
| reharm | k-theory | 1 | 0 | 1 | 0 | k-theory | 1 | 7 |
| reharm | k-tune | 4 | 2 | 2 | 0 | tritone-sub (own) | 3 | 8 |
| reharm | k-ctone | 7 | 7 | 0 | 0 | ct-one-note (own) | 2 | 8 |
| reharm | k-rbr | 51 | 0 | 51 | 0 | reharm-by-rule | 1 | 9 |
| comping | k-reharm | 1 | 0 | 0 | 1 | NONE | 0 | 8 |
| comping | accomp | 1 | 0 | 1 | 0 | piano-lh-styles | 1 | 4 |
| chordmelody | jazz | 1 | 1 | 0 | 0 | locked-hands (own) | 1 | 7 |
| chordmelody | k-harm | 11 | 8 | 3 | 0 | locked-hands (own) | 5 | 8 |
| chordmelody | k-tex | 29 | 27 | 2 | 0 | sp-mango (own) | 3 | 8 |
| lhharmony | accomp | 15 | 8 | 7 | 0 | piano-lh-styles | 2 | 8 |
| lhharmony | k-harm | 1 | 0 | 1 | 0 | harmonize-melody | 1 | 6 |
| lhharmony | k-lh | 9 | 9 | 0 | 0 | sp-registers (own) | 2 | 8 |
| lhharmony | k-tex | 13 | 13 | 0 | 0 | sp-mango (own) | 2 | 8 |
| lhharmony | k-nola | 6 | 0 | 6 | 0 | style-nola | 1 | 7 |
| bass | accomp | 4 | 2 | 2 | 0 | walk-approach (own) | 2 | 5 |
| bass | k-lh | 3 | 3 | 0 | 0 | sp-registers (own) | 2 | 6 |
| bass | k-tex | 4 | 4 | 0 | 0 | sp-mango (own) | 1 | 2 |
| bass | k-nola | 3 | 0 | 3 | 0 | style-nola | 1 | 5 |

**Area `byear`**

| Sub-area | Family | Levels | Own | Fam | None | First level (lesson) | Lessons used | Top tier |
|---|---|---|---|---|---|---|---|---|
| melodic | k-ear | 5 | 1 | 4 | 0 | degrees-135 | 2 | 6 |
| melodic | k-phrase | 8 | 3 | 5 | 0 | phrase-by-ear (own) | 3 | 8 |
| harmonic | k-ear | 10 | 8 | 2 | 0 | degrees-135 | 3 | 8 |
| transpose | k-ear | 8 | 0 | 8 | 0 | degrees-135 | 1 | 8 |

**Area `time`**

| Sub-area | Family | Levels | Own | Fam | None | First level (lesson) | Lessons used | Top tier |
|---|---|---|---|---|---|---|---|---|
| subdivision | k-rhythm | 14 | 6 | 0 | 8 | click-subdivide (own) | 6 | 9 |
| oddmeter | k-rhythm | 1 | 1 | 0 | 0 | odd-groupings (own) | 1 | 6 |
| oddmeter | k-odd | 7 | 0 | 7 | 0 | style-odd-jazz | 1 | 8 |
| pulse | k-rhythm | 10 | 10 | 0 | 0 | basics-beat (own) | 3 | 8 |

**Area `repertoire`**

| Sub-area | Family | Levels | Own | Fam | None | First level (lesson) | Lessons used | Top tier |
|---|---|---|---|---|---|---|---|---|
| pieces | k-harm | 1 | 0 | 1 | 0 | harmonize-melody | 1 | 6 |
| pieces | k-classic | 9 | 0 | 9 | 0 | fam-k-classic | 1 | 7 |
| comping | k-tune | 5 | 2 | 3 | 0 | reharm-tune | 3 | 7 |
| comping | k-pop | 5 | 0 | 5 | 0 | first-chord-symbols | 1 | 4 |
| comping | k-gig | 3 | 0 | 3 | 0 | gig-endings | 1 | 7 |
| lhharmony | k-tune | 1 | 0 | 1 | 0 | reharm-tune | 1 | 8 |
| lines | k-tune | 5 | 3 | 2 | 0 | vocab-approach (own) | 4 | 8 |
| vocabulary | k-keylick | 20 | 1 | 19 | 0 | vocab-approach | 2 | 8 |
| bass | k-pop | 2 | 0 | 2 | 0 | first-chord-symbols | 1 | 5 |
| bass | k-gig | 1 | 1 | 0 | 0 | gig-ballad (own) | 1 | 6 |
| connect | k-gig | 8 | 3 | 5 | 0 | gig-endings (own) | 2 | 8 |

### Course: guitar


**Area `technique`**

| Sub-area | Family | Levels | Own | Fam | None | First level (lesson) | Lessons used | Top tier |
|---|---|---|---|---|---|---|---|---|
| - | g-first | 8 | 4 | 0 | 4 | first-guitar (own) | 4 | 1 |
| - | g-fretting | 6 | 0 | 6 | 0 | fam-g-fretting | 1 | 5 |
| - | g-picking | 13 | 0 | 13 | 0 | fam-g-picking | 1 | 7 |
| - | g-legato | 10 | 0 | 10 | 0 | fam-g-legato | 1 | 7 |
| - | g-scales | 21 | 9 | 12 | 0 | g-pent-boxes | 6 | 7 |
| - | g-arps | 7 | 0 | 7 | 0 | triad-types | 1 | 7 |
| - | g-lead | 11 | 0 | 11 | 0 | fam-g-lead | 1 | 6 |
| - | g-fingerstyle | 6 | 0 | 6 | 0 | fam-g-fingerstyle | 1 | 6 |
| - | g-flamenco | 5 | 0 | 5 | 0 | fam-g-flamenco | 1 | 5 |
| - | g-harm | 3 | 3 | 0 | 0 | scale-harm (own) | 1 | 4 |
| - | g-speed | 5 | 0 | 5 | 0 | guitar-top | 1 | 8 |

**Area `time`**

| Sub-area | Family | Levels | Own | Fam | None | First level (lesson) | Lessons used | Top tier |
|---|---|---|---|---|---|---|---|---|
| - | g-riff | 5 | 1 | 0 | 4 | first-riff (own) | 1 | 3 |
| - | g-prog | 8 | 0 | 8 | 0 | g-prog-meter | 1 | 7 |
| - | g-meter | 6 | 3 | 3 | 0 | odd-groupings | 4 | 4 |

**Area `harmony`**

| Sub-area | Family | Levels | Own | Fam | None | First level (lesson) | Lessons used | Top tier |
|---|---|---|---|---|---|---|---|---|
| - | g-chords | 7 | 1 | 6 | 0 | fret-chords | 2 | 3 |
| - | g-jazz | 13 | 7 | 6 | 0 | g-jazz-comp | 5 | 7 |
| - | g-theory | 7 | 0 | 7 | 0 | guitar-tp | 1 | 7 |
| - | g-harris | 13 | 5 | 8 | 0 | g-harris-neck | 4 | 8 |
| - | g-harm | 14 | 11 | 0 | 3 | scale-harm (own) | 3 | 7 |
| - | g-ctone | 6 | 0 | 6 | 0 | ct-one-note | 1 | 7 |
| - | g-color | 16 | 16 | 0 | 0 | modal-mix (own) | 6 | 7 |
| - | g-vl | 3 | 3 | 0 | 0 | vl-triads (own) | 2 | 6 |
| - | g-keys | 12 | 1 | 11 | 0 | key-moves | 2 | 6 |
| - | g-cadlib | 13 | 8 | 5 | 0 | cadence-charts | 4 | 8 |

**Area `comping`**

| Sub-area | Family | Levels | Own | Fam | None | First level (lesson) | Lessons used | Top tier |
|---|---|---|---|---|---|---|---|---|
| - | g-rhythm | 11 | 0 | 11 | 0 | first-strum | 1 | 4 |
| - | g-jblues | 4 | 1 | 3 | 0 | guitar-jazz-start | 2 | 2 |
| - | g-brazil | 11 | 0 | 11 | 0 | style-bossa-comp | 1 | 4 |
| - | g-guajeo | 9 | 0 | 9 | 0 | style-montuno | 1 | 4 |
| - | g-soul | 6 | 1 | 5 | 0 | comping (own) | 2 | 4 |

**Area `improv`**

| Sub-area | Family | Levels | Own | Fam | None | First level (lesson) | Lessons used | Top tier |
|---|---|---|---|---|---|---|---|---|
| - | g-harrisline | 8 | 8 | 0 | 0 | bh-chromatic (own) | 4 | 8 |
| - | g-tpair | 7 | 0 | 7 | 0 | tpair-strings | 1 | 8 |
| - | g-impro | 7 | 1 | 6 | 0 | progressions | 2 | 7 |
| - | g-bebop | 12 | 9 | 3 | 0 | vocab-time (own) | 6 | 6 |
| - | g-ctx | 11 | 8 | 3 | 0 | ctx-brothers (own) | 6 | 7 |
| - | g-solo | 10 | 2 | 8 | 0 | solo-rules | 3 | 7 |
| - | g-fusion | 5 | 0 | 5 | 0 | guitar-top | 1 | 8 |
| - | g-hlfast | 4 | 0 | 4 | 0 | bh-line-devices | 1 | 8 |

**Area `reading`**

| Sub-area | Family | Levels | Own | Fam | None | First level (lesson) | Lessons used | Top tier |
|---|---|---|---|---|---|---|---|---|
| - | g-reading | 8 | 0 | 8 | 0 | g-staff-read | 1 | 5 |

**Area `byear`**

| Sub-area | Family | Levels | Own | Fam | None | First level (lesson) | Lessons used | Top tier |
|---|---|---|---|---|---|---|---|---|
| - | g-ear | 13 | 4 | 9 | 0 | g-ear-echo | 3 | 7 |
| - | g-phrase | 8 | 3 | 5 | 0 | phrase-by-ear (own) | 3 | 7 |

**Area `chordmelody`**

| Sub-area | Family | Levels | Own | Fam | None | First level (lesson) | Lessons used | Top tier |
|---|---|---|---|---|---|---|---|---|
| - | g-cmel | 9 | 0 | 9 | 0 | chord-melody | 1 | 7 |
| - | g-cmarr | 5 | 0 | 5 | 0 | guitar-arranging | 1 | 7 |
| - | g-solojazz | 4 | 0 | 4 | 0 | guitar-arranging | 1 | 8 |

**Area `repertoire`**

| Sub-area | Family | Levels | Own | Fam | None | First level (lesson) | Lessons used | Top tier |
|---|---|---|---|---|---|---|---|---|
| - | g-tune | 13 | 6 | 7 | 0 | reharm-tune | 7 | 8 |
| - | g-gig | 9 | 4 | 5 | 0 | gig-endings (own) | 3 | 8 |

### Course: bass


**Area `technique`**

| Sub-area | Family | Levels | Own | Fam | None | First level (lesson) | Lessons used | Top tier |
|---|---|---|---|---|---|---|---|---|
| - | g-bass | 6 | 0 | 6 | 0 | fam-g-bass | 1 | 2 |
| - | b-first | 8 | 3 | 0 | 5 | first-bass (own) | 3 | 1 |
| - | b-pluck | 12 | 0 | 12 | 0 | fam-b-pluck | 1 | 7 |
| - | b-fret | 8 | 0 | 8 | 0 | fam-b-fret | 1 | 6 |
| - | b-scale | 15 | 8 | 7 | 0 | bass-scales | 6 | 8 |
| - | b-length | 7 | 0 | 7 | 0 | fam-b-length | 1 | 4 |
| - | b-legato | 7 | 0 | 7 | 0 | fam-b-legato | 1 | 6 |
| - | b-ext | 9 | 0 | 9 | 0 | bass-ext | 1 | 8 |
| - | b-pick | 10 | 0 | 10 | 0 | fam-b-pick | 1 | 8 |
| - | b-slap | 8 | 0 | 8 | 0 | fam-b-slap | 1 | 8 |
| - | b-up-pos | 6 | 0 | 6 | 0 | fam-b-up-pos | 1 | 2 |
| - | b-up-arco | 9 | 0 | 9 | 0 | fam-b-up-arco | 1 | 5 |
| - | b-up-scales | 10 | 0 | 10 | 0 | fam-b-up-scales | 1 | 6 |
| - | b-up-pizz | 4 | 0 | 4 | 0 | fam-b-up-pizz | 1 | 2 |

**Area `time`**

| Sub-area | Family | Levels | Own | Fam | None | First level (lesson) | Lessons used | Top tier |
|---|---|---|---|---|---|---|---|---|
| - | b-time | 13 | 2 | 11 | 0 | first-rhythms | 3 | 8 |
| - | b-pocket | 8 | 1 | 7 | 0 | fam-b-pocket | 2 | 4 |
| - | b-styles | 17 | 0 | 17 | 0 | fam-b-styles | 1 | 8 |
| - | b-ghost | 6 | 0 | 6 | 0 | fam-b-ghost | 1 | 5 |
| - | b-swing | 7 | 0 | 7 | 0 | bass-swing | 1 | 8 |
| - | b-latin | 5 | 0 | 5 | 0 | bass-tumbao | 1 | 8 |
| - | b-soul | 6 | 0 | 6 | 0 | style-souljazz | 1 | 7 |
| - | b-nola | 5 | 0 | 5 | 0 | style-nola | 1 | 5 |
| - | b-odd | 8 | 0 | 8 | 0 | bass-odd | 1 | 8 |
| - | b-prog | 8 | 0 | 8 | 0 | bass-unison | 1 | 8 |
| - | b-poly | 7 | 0 | 7 | 0 | bass-poly | 1 | 8 |
| - | b-riff | 5 | 0 | 5 | 0 | first-riff | 1 | 4 |
| - | b-feel | 5 | 0 | 5 | 0 | fam-b-feel | 1 | 8 |

**Area `lines`**

| Sub-area | Family | Levels | Own | Fam | None | First level (lesson) | Lessons used | Top tier |
|---|---|---|---|---|---|---|---|---|
| - | b-chord | 18 | 6 | 12 | 0 | chord-members | 4 | 7 |
| - | b-walk | 23 | 1 | 22 | 0 | walk-approach | 2 | 8 |
| - | b-barry | 8 | 2 | 6 | 0 | bass-barry | 2 | 7 |
| - | b-jform | 7 | 0 | 7 | 0 | bass-form | 1 | 8 |
| - | b-std | 5 | 0 | 5 | 0 | bass-standards | 1 | 8 |
| - | b-keys | 12 | 1 | 11 | 0 | key-moves | 2 | 8 |
| - | b-cadlib | 6 | 2 | 4 | 0 | cadence-charts | 2 | 7 |
| - | b-counter | 10 | 10 | 0 | 0 | ct-one-note (own) | 5 | 8 |
| - | b-up-walk | 9 | 0 | 9 | 0 | walk-approach | 1 | 5 |

**Area `byear`**

| Sub-area | Family | Levels | Own | Fam | None | First level (lesson) | Lessons used | Top tier |
|---|---|---|---|---|---|---|---|---|
| - | b-ear | 24 | 4 | 20 | 0 | basics-pitch | 4 | 8 |
| - | b-phrase | 8 | 3 | 5 | 0 | phrase-by-ear (own) | 3 | 8 |

**Area `reading`**

| Sub-area | Family | Levels | Own | Fam | None | First level (lesson) | Lessons used | Top tier |
|---|---|---|---|---|---|---|---|---|
| - | b-read | 13 | 0 | 13 | 0 | b-staff-read | 1 | 8 |
| - | b-posread | 6 | 0 | 6 | 0 | b-staff-read | 1 | 6 |
| - | b-up-read | 6 | 0 | 6 | 0 | b-staff-read | 1 | 2 |

**Area `improv`**

| Sub-area | Family | Levels | Own | Fam | None | First level (lesson) | Lessons used | Top tier |
|---|---|---|---|---|---|---|---|---|
| - | b-impro | 18 | 4 | 14 | 0 | fam-b-impro | 5 | 8 |
| - | b-bebop | 7 | 4 | 3 | 0 | vocab-enclose (own) | 4 | 8 |
| - | b-ctx | 7 | 5 | 2 | 0 | ctx-brothers (own) | 4 | 8 |
| - | b-solo | 8 | 2 | 6 | 0 | solo-rules | 3 | 8 |
| - | b-harrisline | 8 | 8 | 0 | 0 | bh-chromatic (own) | 4 | 7 |
| - | b-hlfast | 3 | 0 | 3 | 0 | bh-line-devices | 1 | 8 |
| - | b-tpair | 5 | 0 | 5 | 0 | tpair-strings | 1 | 8 |

**Area `repertoire`**

| Sub-area | Family | Levels | Own | Fam | None | First level (lesson) | Lessons used | Top tier |
|---|---|---|---|---|---|---|---|---|
| - | b-tune | 11 | 4 | 7 | 0 | reharm-tune | 5 | 8 |
| - | b-gig | 9 | 4 | 5 | 0 | gig-ballad (own) | 3 | 8 |

### Course: drums


**Area `technique`**

| Sub-area | Family | Levels | Own | Fam | None | First level (lesson) | Lessons used | Top tier |
|---|---|---|---|---|---|---|---|---|
| - | d-first | 6 | 3 | 0 | 3 | first-sticks (own) | 3 | 2 |
| - | d-strokes | 8 | 1 | 7 | 0 | drum-strokes | 2 | 5 |
| - | d-rolls | 10 | 0 | 10 | 0 | drum-rolls | 1 | 7 |
| - | d-diddles | 10 | 2 | 8 | 0 | drum-paradiddle | 2 | 6 |
| - | d-pas | 15 | 1 | 14 | 0 | drum-buzz (own) | 2 | 8 |
| - | d-stick | 5 | 0 | 5 | 0 | drum-rudiments-top | 1 | 8 |
| - | d-brush | 4 | 0 | 4 | 0 | drum-form-top | 1 | 8 |

**Area `grooves`**

| Sub-area | Family | Levels | Own | Fam | None | First level (lesson) | Lessons used | Top tier |
|---|---|---|---|---|---|---|---|---|
| - | d-first | 1 | 1 | 0 | 0 | first-rock (own) | 1 | 0 |
| - | d-time | 9 | 1 | 8 | 0 | first-sticks | 2 | 5 |
| - | d-rock | 9 | 0 | 9 | 0 | first-rock | 1 | 5 |
| - | d-funk | 9 | 1 | 8 | 0 | drum-accents | 2 | 7 |
| - | d-shuffle | 8 | 3 | 5 | 0 | drum-shuffle | 3 | 7 |
| - | d-mideast | 9 | 0 | 9 | 0 | drum-mideast | 1 | 8 |
| - | d-jazz | 12 | 2 | 10 | 0 | drum-swing-ride | 2 | 8 |
| - | d-latin | 7 | 1 | 6 | 0 | drum-brazil | 2 | 7 |
| - | d-prog | 11 | 1 | 10 | 0 | drum-prog | 2 | 8 |
| - | d-count | 5 | 0 | 5 | 0 | drum-count | 1 | 5 |
| - | d-synco | 6 | 0 | 6 | 0 | drum-grooves-top | 1 | 8 |
| - | d-linear | 5 | 0 | 5 | 0 | drum-grooves-top | 1 | 8 |
| - | d-oddtempo | 5 | 0 | 5 | 0 | drum-form-top | 1 | 8 |

**Area `reading`**

| Sub-area | Family | Levels | Own | Fam | None | First level (lesson) | Lessons used | Top tier |
|---|---|---|---|---|---|---|---|---|
| - | d-first | 1 | 1 | 0 | 0 | drum-meters (own) | 1 | 1 |
| - | d-read | 11 | 0 | 11 | 0 | drum-values | 1 | 8 |
| - | d-notation | 5 | 0 | 5 | 0 | drum-notation | 1 | 3 |

**Area `form`**

| Sub-area | Family | Levels | Own | Fam | None | First level (lesson) | Lessons used | Top tier |
|---|---|---|---|---|---|---|---|---|
| - | d-fills | 9 | 0 | 9 | 0 | drum-fills | 1 | 6 |
| - | d-song | 8 | 0 | 8 | 0 | drum-song | 1 | 8 |
| - | d-form | 5 | 0 | 5 | 0 | drum-form | 1 | 4 |
| - | d-trade | 5 | 0 | 5 | 0 | drum-form-top | 1 | 8 |

**Area `coord`**

| Sub-area | Family | Levels | Own | Fam | None | First level (lesson) | Lessons used | Top tier |
|---|---|---|---|---|---|---|---|---|
| - | d-indep | 8 | 1 | 7 | 0 | drum-indep | 2 | 6 |
| - | d-feet | 8 | 2 | 6 | 0 | drum-feet | 1 | 7 |
| - | d-stick | 1 | 0 | 1 | 0 | drum-rudiments-top | 1 | 8 |
| - | d-chapin | 6 | 0 | 6 | 0 | drum-grooves-top | 1 | 8 |

**Area `byear`**

| Sub-area | Family | Levels | Own | Fam | None | First level (lesson) | Lessons used | Top tier |
|---|---|---|---|---|---|---|---|---|
| - | d-ear | 8 | 0 | 8 | 0 | drum-echo | 1 | 5 |

### Course: ear (ear and theory topics)

Source: `stepCatalogue()` topic steps (`src/engine/path.ts:359`), area from `earAreaOfSkill(skill)` (`src/engine/earAreas.ts:11-26`; the 27 topics with area `-` are instrument or voice topics (`domain: instrument/voice`) that live in the instrument and voice paths). The ear course has seven areas and no sub-areas. The lesson is `UNIT_LESSON['topic:<topic>']`, played by the gate before level 1 (`App.tsx:2834`) and reachable from every question by "Recap" (`Lesson.tsx:862`). Own-level = a level key `topic:<t>:<level>` (only `reharm-spot:5`).


**Area `expression`** (12 topics)

| Topic | Levels | Lesson (topic key) | Gate before first exercise | Recap link |
|---|---|---|---|---|
| mood | 4 | expression | yes | yes |
| dynamics | 3 | expression | yes | yes |
| articulation | 3 | expression | yes | yes |
| nashville | 3 | transformations | yes | yes |
| transpose | 4 | transpose | yes | yes |
| melodic-transform | 4 | transformations | yes | yes |
| displacement | 4 | rhythm-shift | yes | yes |
| rhythm-transform | 4 | transformations | yes | yes |
| transposition | 3 | transposition | yes | yes |
| transpose-adv | 3 | transpose | yes | yes |
| displacement-3 | 3 | rhythm-shift | yes | yes |
| twelve-tone | 4 | twelve-tone | yes | yes |

**Area `pitch`** (9 topics)

| Topic | Levels | Lesson (topic key) | Gate before first exercise | Recap link |
|---|---|---|---|---|
| basics-highlow | 3 | basics-pitch | yes | yes |
| octave | 3 | home-and-scales | yes | yes |
| intervals-all | 4 | intervals-all | yes | yes |
| intervals-down | 5 | intervals-down | yes | yes |
| find-tonic | 3 | home-and-scales | yes | yes |
| degrees-ext | 4 | degrees-ext | yes | yes |
| compound-intervals | 3 | beyond-octave | yes | yes |
| fine-pitch | 3 | fine-pitch | yes | yes |
| in-tune | 5 | fine-pitch | yes | yes |

**Area `memory`** (22 topics)

| Topic | Levels | Lesson (topic key) | Gate before first exercise | Recap link |
|---|---|---|---|---|
| basics-contour | 3 | basics-shape | yes | yes |
| basics-samediff | 3 | basics-pitch | yes | yes |
| blues-ear | 3 | blues-ear | yes | yes |
| melody-change | 4 | melody-change | yes | yes |
| voice-count | 4 | texture | yes | yes |
| guide-tones | 3 | guide-tones | yes | yes |
| rhythm-memory | 5 | rhythm-memory | yes | yes |
| audiation | 5 | audiation | yes | yes |
| song-form | 6 | song-sections | yes | yes |
| guide-line | 3 | guide-tones | yes | yes |
| style | 4 | style-periods | yes | yes |
| chord-memory | 3 | chord-memory | yes | yes |
| form | 5 | form | yes | yes |
| bh-line-ear | 5 | bh-chromatic | yes | yes |
| bh-pivot | 4 | bh-pivot | yes | yes |
| form-ear | 3 | form-ear | yes | yes |
| two-voice | 3 | two-voice | yes | yes |
| intro-ending | 3 | gig-endings | yes | yes |
| bh-lines | 3 | bh-lines | yes | yes |
| jazz-form | 4 | jazz-form | yes | yes |
| features | 4 | ear-top | yes | yes |
| three-voice | 6 | ear-top | yes | yes |

**Area `rhythm`** (26 topics)

| Topic | Levels | Lesson (topic key) | Gate before first exercise | Recap link |
|---|---|---|---|---|
| rhythm-echo | 7 | rhythm-echo | yes | yes |
| drum-values | 3 | drum-values | yes | yes |
| basics-beat | 3 | basics-beat | yes | yes |
| meter-feel | 4 | meter | yes | yes |
| swing-ratio | 4 | swing-ratio | yes | yes |
| comping | 3 | comping | yes | yes |
| click-subdivide | 5 | click-subdivide | yes | yes |
| comp-rhythm-ear | 2 | sp-comping | yes | yes |
| downbeat | 4 | meter | yes | yes |
| tempo | 6 | tempo | yes | yes |
| click-backbeat | 4 | click-backbeat | yes | yes |
| drum-read | 5 | drum-read | yes | yes |
| drum-style | 4 | drum-styles-ear | yes | yes |
| rhythm-errors | 3 | rhythm-errors | yes | yes |
| tempo-memory | 4 | tempo-memory | yes | yes |
| gap-click | 4 | gap-click | yes | yes |
| tempo-react | 3 | tempo-react | yes | yes |
| poly-tap | 7 | poly-tap | yes | yes |
| hemiola-tap | 4 | hemiola-tap | yes | yes |
| syncopation | 4 | rhythm-shift | yes | yes |
| eastern-rhythm | 5 | eastern-rhythm | yes | yes |
| euclid-rhythms | 4 | euclid-rhythms | yes | yes |
| odd-meter | 5 | odd-meter | yes | yes |
| prog-meter | 5 | prog-meter | yes | yes |
| metric-tap | 4 | metric-tap | yes | yes |
| polyrhythm | 4 | polyrhythm | yes | yes |

**Area `reading`** (35 topics)

| Topic | Levels | Lesson (topic key) | Gate before first exercise | Recap link |
|---|---|---|---|---|
| note-values | 3 | note-values | yes | yes |
| note-reading | 6 | note-reading | yes | yes |
| key-signatures | 3 | key-signatures | yes | yes |
| sight-read | 11 | sight-read | yes | yes |
| interval-number | 3 | interval-numbers | yes | yes |
| scale-spelling | 5 | write-scale | yes | yes |
| chord-spelling | 4 | chord-spelling | yes | yes |
| time-signatures | 5 | terms | yes | yes |
| musical-terms | 3 | terms | yes | yes |
| figure-out | 4 | figure-out | yes | yes |
| function-ear | 3 | function-ear | yes | yes |
| staff-dictation | 10 | write-melody | yes | yes |
| theory-facts | 3 | game-truefalse | yes | yes |
| interval-spelling | 3 | interval-spelling | yes | yes |
| rhythm-build | 8 | build-rhythm | yes | yes |
| circle-fifths | 3 | circle-fifths | yes | yes |
| bass-dictation | 4 | write-bass | yes | yes |
| ornaments | 4 | ornaments-paper | yes | yes |
| voice-leading | 3 | four-parts | yes | yes |
| figured-bass | 4 | four-parts | yes | yes |
| sight-tap | 3 | sight-tap | yes | yes |
| two-part | 6 | two-voices | yes | yes |
| bh-family | 4 | bh-family | yes | yes |
| chord-scale | 3 | chord-scale | yes | yes |
| chromatic-theory | 4 | colour-on-paper | yes | yes |
| counterpoint | 5 | counterpoint | yes | yes |
| roman-numerals | 4 | roman-numerals | yes | yes |
| jazz-phrase | 7 | jazz-phrase | yes | yes |
| bh-six-over | 3 | bh-six-over | yes | yes |
| sight-modulate | 5 | NONE | no | fallback by sub-skill (refresher.ts:48) |
| octave-division | 4 | octave-division | yes | yes |
| negative-harmony | 5 | negative-harmony | yes | yes |
| neo-riemann | 4 | neo-riemann | yes | yes |
| interval-vector | 3 | interval-vector | yes | yes |
| one-hearing | 4 | ear-top | yes | yes |

**Area `-`** (27 topics)

| Topic | Levels | Lesson (topic key) | Gate before first exercise | Recap link |
|---|---|---|---|---|
| key-notes | 5 | key-notes | yes | yes |
| bass-notes | 4 | bass-notes | yes | yes |
| fret-notes | 5 | fret-notes | yes | yes |
| key-read | 7 | key-read | yes | yes |
| pan-ear | 3 | sound-pan | yes | yes |
| space-ear | 6 | sound-space | yes | yes |
| string-notes | 4 | string-notes | yes | yes |
| eq-ear | 7 | sound-eq | yes | yes |
| fret-chords | 7 | fret-chords | yes | yes |
| key-scales | 5 | key-scales | yes | yes |
| key-shapes | 5 | key-shapes | yes | yes |
| play-back | 7 | play-back | yes | yes |
| bass-intervals | 5 | bass-intervals | yes | yes |
| dyn-ear | 6 | sound-dyn | yes | yes |
| filter-ear | 3 | sound-filter | yes | yes |
| fret-intervals | 4 | fret-intervals | yes | yes |
| bass-scales | 3 | bass-scales | yes | yes |
| bass-shapes | 3 | bass-shapes | yes | yes |
| fret-scales | 5 | fret-scales | yes | yes |
| sing-intervals | 6 | sing-intervals | yes | yes |
| tone-hz | 3 | sound-hz | yes | yes |
| width-ear | 4 | sound-pan | yes | yes |
| song-play | 5 | songs | yes | yes |
| song-sing | 5 | songs | yes | yes |
| key-jazz | 5 | key-jazz | yes | yes |
| key-sixdim | 5 | key-sixdim | yes | yes |
| song-strum | 3 | song-chords | yes | yes |

**Area `harmony`** (71 topics)

| Topic | Levels | Lesson (topic key) | Gate before first exercise | Recap link |
|---|---|---|---|---|
| chord-read | 7 | chord-read | yes | yes |
| lh-tex-ear | 1 | sp-shells | yes | yes |
| chord-member | 3 | chord-members | yes | yes |
| triads | 5 | triad-types | yes | yes |
| odd-chord | 3 | major-minor | yes | yes |
| ct-degree | 6 | ct-one-note | yes | yes |
| scale-types | 5 | home-and-scales | yes | yes |
| voicing-type | 5 | voicing-type | yes | yes |
| where-home | 4 | where-home | yes | yes |
| cadence-types | 5 | harmony-more | yes | yes |
| grid-dictation | 8 | hearing-progressions | yes | yes |
| modal-mix | 5 | modal-mix | yes | yes |
| bh-convert | 3 | bh-convert | yes | yes |
| harmonize | 3 | harmony-more | yes | yes |
| modulation | 5 | harmony-more | yes | yes |
| pedal-ear | 3 | pedal-point | yes | yes |
| seventh-chords | 5 | seventh-types | yes | yes |
| bh-tone | 4 | bh-scale | yes | yes |
| chromatic-harmony | 6 | chromatic-chords | yes | yes |
| solo-tex-ear | 3 | sp-mango | yes | yes |
| vl-ear | 4 | vl-ear | yes | yes |
| next-chord | 3 | next-chord | yes | yes |
| bh-block | 4 | bh-block | yes | yes |
| bh-scale | 3 | bh-scale | yes | yes |
| chromatic-added | 4 | chromatic-added | yes | yes |
| harmonic-rhythm | 3 | harmonic-rhythm | yes | yes |
| mediants | 5 | chromatic-mediants | yes | yes |
| bh-pivot-arp | 5 | bh-pivot-arp | yes | yes |
| bh-three-dim | 4 | bh-three-dim | yes | yes |
| chart-analysis | 3 | chart-analysis | yes | yes |
| harmonic-dictation | 6 | harmony-more | yes | yes |
| jazz-changes | 5 | jazz-changes | yes | yes |
| modes-ear | 5 | modes-ear | yes | yes |
| modulation-means | 5 | key-moves | yes | yes |
| reharm-swap | 3 | reharm-swap | yes | yes |
| melody-fit | 5 | reharm-tune | yes | yes |
| bh-dim-roles | 4 | bh-dim-roles | yes | yes |
| progressions | 3 | progressions | yes | yes |
| bh-keys | 4 | bh-keys | yes | yes |
| func-color | 3 | pull-or-paint | yes | yes |
| modal-cadence | 3 | modal-cadence | yes | yes |
| chorale-rn | 5 | chorale-rn | yes | yes |
| extensions | 8 | extensions | yes | yes |
| voicings | 5 | voicings | yes | yes |
| bh-borrow | 3 | bh-borrow | yes | yes |
| reharm-spot | 5 | reharm-spot | yes | yes |
| turnarounds | 3 | turnarounds | yes | yes |
| approach-chord | 3 | approach-slip | yes | yes |
| bh-convert-2 | 3 | bh-convert-2 | yes | yes |
| bh-m6-bass | 3 | bh-m6-bass | yes | yes |
| nct-ear | 3 | harmony-more | yes | yes |
| key-centres | 3 | key-centres | yes | yes |
| pent-super | 4 | pent-super | yes | yes |
| harmonic-sequence | 3 | harmonic-sequence | yes | yes |
| jazz-chains | 3 | jazz-chains | yes | yes |
| polychords | 5 | polychords | yes | yes |
| bh-brothers | 4 | bh-brothers | yes | yes |
| borrowed-ext | 3 | borrowed-ext | yes | yes |
| bh-moves | 3 | bh-convert | yes | yes |
| triad-pairs | 9 | triad-pairs | yes | yes |
| bh-tesseract | 3 | bh-convert | yes | yes |
| reharm-own | 5 | reharm-own | yes | yes |
| counter-line | 3 | bass-counter-line | yes | yes |
| maqam | 6 | maqam | yes | yes |
| modern-color | 3 | modern-colours | yes | yes |
| planing | 4 | planing | yes | yes |
| set-classes | 3 | set-classes | yes | yes |
| bh-sixfive | 4 | bh-six-over | yes | yes |
| jazz-dictation | 6 | jazz-dictation | yes | yes |
| messiaen-modes | 4 | messiaen-modes | yes | yes |
| upper-rootless | 4 | upper-rootless | yes | yes |

**Area `improv`** (2 topics)

| Topic | Levels | Lesson (topic key) | Gate before first exercise | Recap link |
|---|---|---|---|---|
| call-response | 4 | call-response | yes | yes |
| call-answer | 6 | call-response | yes | yes |

### Course: voice (vocal path levels)

Source: `stepCatalogue()` vocal steps; family from `step.ladder.family`, area from `areaOf('voice', family, ref)`. Lesson from `ladderLessonKey('vocal', ...)`: `vocal:<ref>`, then `VOCAL_FAMILY_UNIT[family]` (`src/content/mini/pathWiring.ts`), then `vocalUnit(ref)`. The gate plays it before the Vocal screen opens (`App.tsx:2808`); the Vocal screen has no link inside the exercise.

| Area | Family | Levels | With lesson | None | Lessons used |
|---|---|---|---|---|---|
| pitch | v-first | 7 | 2 | 5 | first-voice, voice-first-more |
| time | v-time | 20 | 20 | 0 | vocal-melody, voice-time |
| expression | v-breath | 6 | 6 | 0 | voice-breath |
| pitch | v-scale | 9 | 9 | 0 | vocal-scales |
| repertoire | v-songs | 9 | 9 | 0 | voice-band |
| improv | v-jazz1 | 4 | 2 | 2 | voice-guide-tones, voice-jazz-start |
| improv | v-impro | 4 | 1 | 3 | voice-impro |
| harmony | v-harmony | 13 | 13 | 0 | vocal-harmony |
| pitch | v-pitch | 7 | 7 | 0 | vocal-hold, vocal-melody, voice-drift, voice-reading |
| reading | v-sight | 9 | 9 | 0 | vocal-sight, voice-reading |
| pitch | v-ear | 8 | 8 | 0 | vocal-melody, voice-ear |
| range | v-range | 6 | 6 | 0 | vocal-melody, vocal-range, voice-breath |
| expression | v-dyn | 5 | 5 | 0 | vocal-range, voice-dynamics |
| expression | v-vib | 8 | 8 | 0 | vocal-vibrato, voice-dynamics |
| expression | v-inflect | 6 | 6 | 0 | vocal-ornaments, voice-dynamics |
| pitch | v-barry | 9 | 9 | 0 | vocal-barry |
| range | v-agility | 11 | 11 | 0 | voice-agility, voice-time |
| repertoire | v-pop | 5 | 1 | 4 | voice-pop |
| repertoire | v-standards | 10 | 10 | 0 | voice-standards, voice-trading |
| improv | v-scat | 11 | 11 | 0 | voice-scat, voice-trading |
| repertoire | v-style | 3 | 1 | 2 | voice-read-top |
| pitch | v-arp2 | 3 | 1 | 2 | voice-top |
| reading | v-quick | 3 | 1 | 2 | voice-read-top |
| harmony | v-part | 3 | 1 | 2 | voice-read-top |
| pitch | v-leaps | 3 | 1 | 2 | voice-top |
| range | v-top | 3 | 1 | 2 | voice-top |
| range | v-runs | 3 | 1 | 2 | voice-top |
| improv | v-scat2 | 3 | 1 | 2 | voice-read-top |

### Course-independent: game steps and hand-made lesson steps

Game steps (205) resolve a lesson through `UNIT_LESSON['game:<id>']`, which has 13 keys (`mirror`, `whichpair`, `tonnetz`, `euclid`, `echo`, `beat`, `truefalse`, `licks`, `transcribe`, `chordfinder`, `chordbuilder`, `mysong`, `mysong-ear`) plus 5 `perform:` tabs. Path game steps by id (count): repertoire 147, transcribe 23, licks 14, polylock 2, riffecho 2, rush-scale 1, rush-voicing 1, guidetone 1, rush-standard 1, whichbrother 1, bhtime 1, bordercontrol 1, compcaller 1, crossword 1, reharm 1, enclosure 1, holdnote 1, darkside 1, thirdjump 1, euclid 1, whichpair 1, mirror 1. The bonus arcade games (18 steps over 16 games: polylock, riffecho, rush-scale, rush-voicing, rush-standard, guidetone, whichbrother, bhtime, bordercontrol, compcaller, crossword, reharm, enclosure, holdnote, darkside, thirdjump) have no lesson key; 147 `repertoire` steps open a piece page with no lesson key. The 39 hand-made lesson steps (`kind: lesson`) all have a lesson.


## 3. Topics with no lesson, ranked by how early a learner meets them

"Tier" is `contentTier(level id)` (`src/engine/contentTier.ts`; 0 = first steps, 8 = top). Rank = tier ascending, then index in the family. The exercise of each level in 3a shows no About link and no icon.

### 3a. Levels with no lesson at all (76)

| Tier | Instrument | Level | Sub-area | Title (EN) |
|---|---|---|---|---|
| 0 | bass | b-first-2 | - | Tuning check: every open string in tune |
| 0 | bass | b-first-3 | - | Plucking alternation: i and m |
| 0 | bass | b-first-4 | - | Open strings in time |
| 0 | bass | b-first-5 | - | Root notes on the E and A strings |
| 0 | drums | d-first-2 | - | Rebound: full strokes |
| 0 | drums | d-first-3 | - | Single strokes in quarters and 8ths |
| 0 | drums | d-first-4 | - | Counting 1 e & a |
| 0 | guitar | g-first-2 | - | Holding the guitar and the pick |
| 0 | guitar | g-first-3 | - | Open strings in time |
| 0 | guitar | g-first-4 | - | First notes on strings 1–3 |
| 0 | guitar | g-first-5 | - | First chord changes: Em–Am, then G–D |
| 0 | piano | k-first-2 | fingers | C position, hands together |
| 0 | piano | k-first-5 | fingers | Five-finger positions: C, G and F |
| 0 | piano | k-first-6 | fingers | Hands separately, then together |
| 1 | bass | b-first-6 | - | A first riff: root and 5th |
| 1 | piano | k-indep-7 | balance | One hand loud, the other soft |
| 1 | piano | k-first-8 | reading | Reading the bass clef |
| 1 | piano | k-first-9 | pieces | A first piece, both hands |
| 1 | piano | k-indep-9 | fingers | Harmonic minor: held notes, two fingers held |
| 1 | piano | k-indep-14 | hands | Hands at Level 1: contrary motion, one hand holds, the hands take turns |
| 1 | piano | k-sharm-71 | build | Two-note shells in the left hand: root + 3rd, root + 7th |
| 2 | guitar | g-riff-2 | - | Grade 2 riffs: palm-muted power chords |
| 2 | guitar | g-riff-3 | - | Grade 3 riffs: 3-note power chords and 16ths |
| 2 | guitar | g-riff-4 | - | Grade 4 riffs: slurs and string skips |
| 2 | piano | k-indep-3 | fingers | Two voices in one hand |
| 2 | piano | k-read-3 | reading | Position shifts |
| 2 | piano | k-read-4 | reading | Both hands: melody over held notes |
| 2 | piano | k-rhythm-8 | subdivision | Rhythm cells: dotted crotchet + quaver, a tie over the bar line |
| 2 | piano | k-indep-10 | fingers | Harmonic minor: two voices in one hand |
| 2 | piano | k-first-11 | comping | Pop accompaniment: LH root, RH triad |
| 2 | piano | k-sharm-66 | build | Shells 1-3-7 and 1-7-3 in the left hand, then in the Charleston |
| 2 | piano | k-sharm-73 | build | Sus chords: 7sus4 shells, the 4th falling to the 3rd |
| 2 | piano | k-sharm-74 | build | Shells plus one: the 9th and the 13th through ii–V–I |
| 3 | guitar | g-riff-5 | - | Grade 5 riffs: a 16th pedal point |
| 3 | piano | k-indep-2 | fingers | Held notes: hold a chord while the weak fingers move |
| 3 | piano | k-read-5 | reading | Both hands: melody over a moving bass |
| 3 | piano | k-indep-6 | hands | Legato in one hand, staccato in the other |
| 3 | piano | k-read-6 | reading | Keys with sharps and flats, accidentals |
| 3 | piano | k-rhythm-9 | subdivision | Rhythm cells: 16th cells, and 3/8 |
| 3 | piano | k-indep-11 | hands | Harmonic minor: legato in one hand, staccato in the other |
| 3 | piano | k-indep-12 | balance | Harmonic minor: one hand loud, the other soft |
| 3 | piano | k-sharm-75 | build | 6/9 chords, major and minor: the 1-3-6-9 and 3-6-9-5 grips |
| 4 | piano | k-indep-4 | hands | Left-hand ostinato under a right-hand melody |
| 4 | piano | k-read-7 | reading | Minor keys, both hands |
| 4 | piano | k-rhythm-10 | subdivision | 6/8 with an anacrusis |
| 4 | piano | k-sharm-69 | build | Locked hands on the 6th-diminished scale |
| 5 | piano | k-reharm-3 | build | Ballad voicings |
| 5 | piano | k-indep-5 | hands | Different rhythms per hand: 3 against 2, 4 against 3 |
| 5 | piano | k-read-8 | reading | Left-hand chords under the melody |
| 5 | piano | k-rhythm-11 | subdivision | Syncopation, and the dotted 8th with a 16th |
| 5 | piano | k-sharm-67 | build | 6/9 and 4ths voicings: I–IV–ii–V–I, then quartal on the dorian |
| 5 | piano | k-sharm-76 | build | The altered dominant into major: V7♭9, V7♯9, V7alt in rootless A / B ii–V–I |
| 5 | piano | k-sharm-77 | build | ♯11: maj7♯11 (Lydian) and 7♯11 (Lydian dominant) |
| 6 | piano | k-reharm-5 | comping | Modal comping over a pedal |
| 6 | piano | k-indep-8 | hands | All at once: a touch per hand, a held note over triplets |
| 6 | piano | k-read-9 | reading | Right-hand double notes over a bass |
| 6 | piano | k-read-10 | reading | Quick study: 3/4 and 6/8, a 30-second look |
| 6 | piano | k-rhythm-12 | subdivision | Triplets and 8ths in turn, one hand |
| 6 | piano | k-rhythm-13 | subdivision | 9/8 as 3+3+3 |
| 6 | piano | k-sharm-35 | build | Drop 2&4 on the four key scales |
| 6 | piano | k-sharm-68 | build | Filled octaves over a rootless left hand: ii–V–I |
| 7 | guitar | g-harm-11 | - | Borrowing: two voices, the chord above, another diminished, a passing scale tone |
| 7 | guitar | g-harm-12 | - | Borrowing while walking the scale, over ii–V–I and a standard's turnaround |
| 7 | guitar | g-harm-13 | - | Borrowing on other string sets: drop 2 on 5-4-3-2 and 6-5-4-3, drop 3 on 6-4-3-2 |
| 7 | piano | k-read-11 | reading | Four voices: a chorale texture |
| 7 | piano | k-rhythm-14 | subdivision | 16ths kept even through the rit. and the a tempo |
| 7 | piano | k-sharm-41 | build | The shells on the 6th-diminished scales: upper (drop 3) and lower (drop 2) witho |
| 8 | piano | k-reharm-7 | comping | Solo piano: walking bass, 10ths, two-feel |
| 8 | piano | k-read-12 | reading | Written-out ornaments: mordents, turns, a trill |
| 8 | piano | k-indep-13 | hands | A right-hand line over a left-hand walking bass |
| 8 | piano | k-read-13 | reading | Changing metres: 4/4, 3/4 and 2/4 |
| 8 | piano | k-read-14 | reading | A lead sheet with band hits |
| 8 | piano | k-rhythm-15 | subdivision | Duplets, triplets in 2/4, 12/8 and 2/2 |
| 8 | piano | k-read-15 | reading | Quick study: any key, a 30-second look |
| 8 | piano | k-sharm-29 | lines | Mixing the expressions per bar; the important minor as one sound over ii–V |
| 8 | piano | k-sharm-30 | comping | Comping a turnaround and a jazz blues with the substitutions |

Why these have none: the family has no `tech:<family>` key and only the first level has a `tech:<level>` key (`k-first-1` has `first-piano`, and likewise for `g-first`, `b-first`, `d-first`, `g-riff`, `k-indep`, `k-read`, `k-rhythm` 8-15, `k-reharm` 3/5/7, `g-harm` 11-13 and a few `k-sharm` levels). Highest-impact cases: the owner's own example, **Charleston with shells** (`k-sharm-66`, tier 2: "Shells 1-3-7 and 1-7-3 in the left hand, then in the Charleston") has no lesson; the Charleston itself is taught only later in `comping` (opens `voicings-11`, tier 3). Syncopation and the dotted 8th with a 16th (`k-rhythm-11`, tier 5), 6/8 and 3/8 cells (`k-rhythm-9/10`), sus chords (`k-sharm-73`), 6/9 grips (`k-sharm-75`), the altered dominant into major (`k-sharm-76`), 3-against-2 hands (`k-indep-5`), bass clef reading (`k-first-8`, tier 1), position shifts (`k-read-3`), power-chord riffs (`g-riff-2..5`).

### 3b. Ear topic with no lesson (1 topic, 5 levels)
`sight-modulate` ("Sing a line that changes key", levels 1-5; `tests/lessonWiring.test.ts:15` already lists it).

### 3c. Vocal levels with no lesson key (30)
Level 2+ of families whose level 1 has a lesson: `v-first` 2102, 2103, 2105-2107; `v-jazz1` 2302, 2303; `v-impro` 2312-2314; `v-pop` 2322-2325; `v-style` 2252, 2253; `v-arp2` 2202, 2203; `v-leaps` 2212, 2213; `v-part` 2242, 2243; `v-runs` 2222, 2223; `v-quick` 2232, 2233; `v-top` 2272, 2273; `v-scat2` 2262, 2263. The step sheet shows no lesson row for them; the earliest met are the `v-first` levels (first steps).

### 3d. Levels that open a lesson that never mentions their term (heuristic)
Method: 130 curated concept terms (Charleston, anticipation, triplet, ghost note, drop 2, rootless, quartal, modes, tritone ...) matched against the level title; the level opens a lesson (family fallback or own) whose core and In-depth text does not contain the term. This is a text match, so it over- and under-counts; it needs a human read. **422 distinct levels** match. The earliest first-meetings where the opened lesson does not contain the term:

| Tier | Term | First level that names it | Lesson it opens | Taught (tier) | Levels naming it / without |
|---|---|---|---|---|---|
| 0 | dorian | bass g-bass-2: Major, natural minor, Dorian, Mixolydian, minor pentato | fam-g-bass | 3 | 21 / 7 |
| 0 | lydian | bass g-bass-2: Major, natural minor, Dorian, Mixolydian, minor pentato | fam-g-bass | 4 | 27 / 8 |
| 0 | mixolydian | bass g-bass-2: Major, natural minor, Dorian, Mixolydian, minor pentato | fam-g-bass | 4 | 8 / 2 |
| 0 | triplet | bass b-time-2: 8ths and 8th triplets | first-rhythms | 2 | 30 / 20 |
| 1 | blues scale | guitar g-scales-3: Blues scale and major pentatonic | g-pent-boxes | never | 3 / 3 |
| 1 | ghost | bass g-bass-3: Grooves: root–5th–octave, ghost notes, rock 8ths, Motow | fam-g-bass | 2 | 17 / 6 |
| 1 | guide tone | piano k-tex-28: Bass in 2, RH: one guide tone a chord | sp-mango | 2 | 46 / 26 |
| 1 | harmonic minor | piano k-indep-9: Harmonic minor: held notes, two fingers held | NONE | 2 | 28 / 22 |
| 1 | palm.mut | guitar g-rhythm-2: D, DU, UDU, palm-muted 8ths and picked arpeggios | first-strum | 3 | 6 / 3 |
| 1 | transpos | piano k-ear-17: Transpose three notes into a nearby key | degrees-135 | never | 8 / 8 |
| 2 | barre chord | guitar g-chords-5: Barre chords (E and A shapes, major and minor) | fret-chords | never | 1 / 1 |
| 2 | chromatic approach | piano k-vocab-2: Chromatic approach notes | vocab-approach | never | 4 / 4 |
| 2 | compound | drums d-count-1: Simple and compound meters | drum-count | never | 1 / 1 |
| 2 | dictation | drums d-ear-3: Snare dictation: play it, write it | drum-echo | never | 2 / 2 |
| 2 | double.time | drums d-rock-6: Half-time, double-time, four on the floor | first-rock | never | 2 / 2 |
| 2 | half.time | drums d-rock-6: Half-time, double-time, four on the floor | first-rock | 3 | 4 / 2 |
| 2 | melodic minor | piano k-sharm-2: Note by note: harmonic and melodic minor, the four Harr | bh-four-dim | 2 | 23 / 11 |
| 2 | ostinato | piano k-keyx-5: The scale over a left-hand ostinato | fam-advanced | 3 | 5 / 3 |
| 2 | pedal point | guitar g-picking-2: String crossing: outside, inside and pedal point | fam-g-picking | 6 | 5 / 4 |
| 2 | power chord | guitar g-riff-2: Grade 2 riffs: palm-muted power chords | NONE | never | 5 / 5 |
| 2 | slap | bass g-bass-5: Octaves and slap (disco / funk) | fam-g-bass | 4 | 8 / 2 |
| 2 | sus4 | piano k-sharm-73: Sus chords: 7sus4 shells, the 4th falling to the 3rd | NONE | never | 1 / 1 |
| 2 | syncopat | drums d-read-2: Snare: dotted quarters, syncopation | drum-values | 7 | 7 / 6 |
| 2 | tenor clef | bass b-up-read-4: Tenor clef: the upper register | b-staff-read | never | 1 / 1 |
| 2 | thumb position | bass b-up-read-5: Treble clef: thumb position | b-staff-read | 2 | 3 / 2 |
| 2 | voice.leading | bass b-chord-9: Nearest chord tone (voice leading) | chord-members | never | 4 / 4 |
| 3 | CAGED | guitar g-arps-2: Triads in the 5 CAGED shapes | triad-types | 3 | 5 / 4 |
| 3 | drop 2 | guitar g-soul-3: Drop 2 behind the organ | style-souljazz | 4 | 58 / 19 |
| 3 | rootless | piano k-brazil-3: The bossa-clave comp 3-2, rootless voicings | style-bossa-comp | 4 | 26 / 12 |
| 4 | phrygian | guitar g-prog-6: Modes in riffs: Lydian, Phrygian, Hijaz, harmonic and H | g-prog-meter | 5 | 10 / 3 |
| 5 | arco | bass b-up-walk-9: Arco head-style line | walk-approach | never | 1 / 1 |
| 5 | drop 3 | piano harris-9: 6th-diminished block chords, drop 2 / drop 3 | bh-block | 6 | 20 / 9 |
| 5 | mordent | piano fingers-9: Ornaments: mordents, turn, grace notes, trill with a tu | fam-fingers | never | 2 / 2 |
| 5 | quartal | piano voicings-7: Quartal "So What" | planing | 6 | 10 / 9 |
| 5 | rhythm changes | piano accomp-8: Walking bass through changes: ii–V–I and rhythm changes | walk-approach | 6 | 23 / 18 |
| 5 | whole.tone | piano jazz-5: Chord scales: dorian, lydian dominant, altered, whole-t | guide-tones | 7 | 4 / 2 |
| 7 | rubato | guitar g-gig-4: Ballad “Evening Lamp” in drop 2, and a rubato intro | gig-ballad | 7 | 4 / 2 |
| 7 | sixth | piano k-sharm-36: The sixth on the fifth: the major 6 on the 5th over the | bh-six-over | never | 4 / 4 |
| 8 | quintuplet | drums d-prog-9: Quintuplets, sextuplets, six-stroke rolls | drum-prog | never | 1 / 1 |
| 8 | sextuplet | drums d-prog-9: Quintuplets, sextuplets, six-stroke rolls | drum-prog | never | 1 / 1 |
| 8 | tuplet | drums d-prog-9: Quintuplets, sextuplets, six-stroke rolls | drum-prog | never | 1 / 1 |

Reading the table: `triplet` is met at bass tier 0 (`b-time-2`, family lesson `first-rhythms`) and first taught at tier 2; `lydian`/`dorian`/`mixolydian` appear in one guitar-bass tier-0 title (`g-bass-2`); `syncopation` is met at drums tier 2 (`d-read-2`) and taught at tier 7; `blues scale`, `transposition` (`k-ear-17`), `tenor clef` (`b-up-read-4`), `compound meter` (`d-count-1`), `chromatic approach` (`k-vocab-2`), `voice leading` (`b-chord-9`), `power chord` (`g-riff-2`), `double-time`, `arco`, `mordent`, `sixth chords` (`k-sharm-36`), `tuplets` are never named by any lesson they open.

### 3e. Long runs on one fallback lesson
Families where one lesson stands for many levels (levels on fallback / lessons used): `k-istage` 63/1 (`sp-phrasing`), `k-rbr` 51/1 (`reharm-by-rule`), `k-montuno` 24/3, `control` 23/2, `b-walk` 22/2, `arpeggios` 21/2, `k-cadlib` 20/9, `b-ear` 20/4, `k-keylick` 19/2, `fingers` 18/1, `k-tpair` 18/1, `b-styles` 17/1, `harris` 17/6, `scales` 17/6, `k-brazil` 15/1, `k-gospel` 14/1, `d-pas` 14/2, `g-picking` 13/1, `b-read` 13/1.


## 4. Existing lessons: quality findings

Method: all 405 lessons were scanned by script (English core and In-depth text, Hebrew core), then read in samples (`first-piano`, `note-values`, `comping`, `sp-comping`, `style-bossa-comp`, `six-dim`, `voicing-type`, `bflat-two-homes`, `fine-pitch`). The sample read found no wrong note or spelling; the scan is a style check, not a theory proof.

- **Contract is met everywhere**: 405 lessons, all with `more` and at least one `play` example; median core 118 English words (min 55). 30 lessons have a core under 100 words, which the `SHORT` allow-list permits (`tests/minilessons.test.ts:8-10`): shortest `six-dim` 55 words, `sevenths` 57, `blues-ear` 57, `voicing-type` 57, `drum-rolls` 62, `chord-intro` 63, `jazz-welcome` 63, `jazz-chains` 63, `chart-analysis` 63. `sevenths` (57 words, 5 steps) is the lesson of 6 unit keys; `chord-numbers` (80 words) of 5.
- **Greeting and game-show tone** (the brief `docs/LESSON-DEPTH-BRIEF.md` allows "Hey {name}!" once and bans childish cheers): 238 of 405 lessons open with "Hey {name}!", "Hi {name}!" or "Hello"; 252 contain "!"; 7 have three or more (`major-minor`, `inversions`, `runs`, `bh-six-over`, `fine-pitch`, `interval-spelling`, `chord-spelling`). No "Great job"-type cheers were found. Quotes: `bflat-two-homes` "Here is a secret of ear training"; `bh-convert` "Time for a Barry Harris magic trick"; `bh-scale` "Here is the magic"; `fine-pitch` "Today we hunt for much smaller gaps". The words "secret" / "magic" / "game" / "friendly" appear in 13 lessons (`bflat-two-homes`, `sing-degrees`, `note-sequences`, `game-beat`, `bh-scale`, `bh-convert`, `perform-improv`, `maqam`, `game-echo`, `game-truefalse`, `gap-click`, `metric-tap`, `fam-b-ghost`).
- **Family lessons are generic, not topic lessons.** The 27 `fam-*` lessons (`fam-fingers`, `fam-control`, `fam-k-pedal`, `fam-g-picking`, `fam-b-slap`, ...) are 100-130 words, each stands for 5-24 levels, and each opens "Hi {name}! This family trains ..." (e.g. `fam-g-legato`). They describe the family, not the level's idea (a pedal-point or syncopated-pedal level opens `fam-k-pedal`).
- **Time words**: `intervals` "Today you meet three big ones" and `fine-pitch` "Today we hunt ..." read as a daily plan; lesson text elsewhere names screens only a little (`sing-home-five`, `vocal-vibrato`, `basics-voice`: "on screen"; `first-guitar` / `first-bass`: "Open the tuner in Tools", which matches the Tools tab; `my-song`, `gig-tune`: "result screen"). No lesson names a retired screen (`Practice -> Lessons`, Jazz course, Technique tab, Path: 0 hits); `key-scales` mentions "Exam" and `chord-spelling` "Ninth" as music words, not app names.
- **Hebrew level word**: 31 lessons use דרגה; every sampled use (22 read in context) means a scale degree, so the rule (רמה for level) holds in lessons.
- **Named sources**: person names in lessons: Barry Harris 20 lessons, Coltrane 8, Bach 7, Miles Davis 5, Beethoven 4, Parker 3, Freddie Green 2, Red Garland 2, Bill Evans 2, Siskind 2, Kenny Barron 2, Monk 1. None of these facts was re-verified in this audit.
- **Unverified theory**: the registry `UNVERIFIED_CLAIMS` (`src/engine/verifiedContent.ts:38`) hides content; of lessons, only `sp-stride` is currently hidden (`:178-190`, unswitched claims); `bh-chromatic` is switched on (`SWITCHED_ON`, `:233-246`). Anything shown in the other 405 lessons passes the registry, but the registry lists only claims someone flagged, so it does not prove the rest.
- **Wiring faults found while auditing**: `refresher.ts:48-62` can show a different topic's lesson as "Recap" (sub-skill fallback); the brief's "Quick refresher" and the topic gate use `topic:<topic>` only, so a level-specific lesson (`reharm-spot:5`, `jazz-deceptive`) never plays before the exercise.

## 5. Proposed sweep test: `tests/lessonCoverageSweep.test.ts`

Pattern: like `tests/lessonWiring.test.ts` (exact-list pins: a list entry that gets a lesson must leave the list) and `tests/stepLessonTopic.test.ts`, run over the real registries, no hand-made catalogue.

| # | Check | Registry it walks | Failures today |
|---|---|---|---|
| C1 | Every technique level resolves a lesson: `theoryForLevel(level.id, family).lesson` non-null, for `families('piano' / 'guitar' / 'bass' / 'drums')` | `families`, `theoryForLevel` | **76** levels (piano 57, guitar 11, bass 5, drums 3) |
| C2 | Every ear/theory topic level, every vocal level and every hand-made lesson step has a lesson: `theoryForPathStep(step).lesson` non-null | `stepCatalogue()` | **35** (5 topic levels of `sight-modulate`, 30 vocal levels) |
| C3 | The first level of every family and topic has its own or its family's lesson, and a lesson that is shown is in `MINI_LESSONS` (no dangling `UNIT_LESSON` value) | already `lessonWiring.test.ts:11-24`; add the dangling-value check | 1 topic (already pinned); 0 dangling today (all 1124 values resolve) |
| C4 | A level that introduces a new idea declares it: add `teaches: string[]` (terms) to the level or a `LEVEL_TEACHES` table, and require the opened lesson text to contain each term, or the level to have its own lesson key | `families`, `MINI_LESSONS` | **422** by the heuristic of 3d (no `teaches` data exists yet, so today this is an estimate; the real count is whatever the owner's pass declares) |
| C5 | Exercise surface check: every exercise screen that can start a take exposes a lesson link when its level has a lesson. Static form: the screens that use `useTheoryHelp` / `refresherFor` / `StepLessonRow` must include `DrillTake`, `RubatoTake`, `Lesson`, `Path`, and the test fails when `Vocal.tsx`, `Perform.tsx`, `DrumGame.tsx`, the piece pages or a game route has a lesson key but no link inside the exercise | grep of `src/ui/*.tsx` plus `UNIT_LESSON` keys | 4 surfaces without a link (Vocal, Perform, DrumGame, piece/repertoire) and 165 game steps with no lesson key |
| C6 | Refresher honesty: for every question topic, `refresherFor(q)` returns the topic's own lesson, never a sub-skill fallback, unless the topic is on an allow-list | `TOPIC_GEN`, `refresherFor` | 1 topic (`sight-modulate`; not run in this audit, it follows from `refresher.ts:48-62` having no topic key to use) |
| C7 | Gate rule: a first-time topic / vocal / game opens its lesson before the first take; a technique level offers it (About link `data-theory-fresh`). Pin the current behaviour so the pass does not silently change it | `App.tsx` gate (read via a render test) | 0 (pins today's behaviour) |
| C8 | Lesson quality guard: max one greeting per lesson, no "!" beyond one, no `secret`/`magic` words, core words within contract | `MINI_LESSONS` | 7 lessons with 3+ "!"; 13 with `secret`/`magic`/`game` words; 252 with "!" |

Allow-list handling: each failing id goes in an explicit list at the top of the test (as `FAMILIES_WITHOUT_LESSON` does), so the count goes down as the pass writes lessons and the test fails if a new level is added without a lesson.

Files used: `src/content/minilessons.ts`, `src/content/units.ts`, `src/content/theoryConcepts.ts`, `src/content/refresher.ts`, `src/content/miniTypes.ts`, `src/ui/TheoryHelp.tsx`, `src/ui/App.tsx`, `src/ui/DrillTake.tsx`, `src/ui/Lesson.tsx`, `src/engine/subAreas.ts`, `src/engine/areaMap.ts`, `src/engine/earAreas.ts`, `src/engine/verifiedContent.ts`, `tests/lessonWiring.test.ts`, `tests/minilessons.test.ts`.

