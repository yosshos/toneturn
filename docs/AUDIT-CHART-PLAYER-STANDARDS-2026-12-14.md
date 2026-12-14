# Audit: the running chord chart, and the standards library (2026-12-14)

Read-only, from `redesign-v2` after 0.208.0. Builds on `docs/AUDIT-JAZZ-REPERTOIRE-2026-12-13.md` (not repeated). Marks: (g) = from general knowledge, not checked against a source this session.

## A. The running chord-chart display

### A1. One chart view, three clocks
There is **one chart renderer**: `src/ui/ChordChart.tsx` (four bars a row, current-bar lemon strip `.now`, in-bar progress underline, loop hatching `loop`, `sel`, per-bar tabs after a take, `onBar` buttons, optional `page` mode). It is **not** a variant of `ScoreView`: ScoreView (`src/ui/ScoreView.tsx`) has no chord symbols at all, and `ChordChart` has no `Playhead`/`glidePos`. Chord symbols over a real staff use a third path (`StaffChord` + `ChordRow` in `NoteViews.tsx`, sharing only `ChordSymbol`).

| Screen | Renderer | Cursor + bar highlight | Spot-fix of hard bars | Tempo engine | Piece-coach frame |
|---|---|---|---|---|---|
| Chart-only drills (standards chart drills, gig drills, TuneLadder steps, comping, rule cards, ear cards) `Drills.tsx` -> `DrillTake.tsx` `ChartView` / `EarCard` | `ChordChart` | Yes, from the shared drill take clock (`beat`) | Partial: loop of bars (`slice.ts` `sliceDrill`, `loopBpm` -10 %, `LOOP_PASSES`), `missBars` names the missed bars. No cross-day trouble memory. | Yes: `tempoRule` (miss drop, `retryStep`), ladder, challenge | No. Drill session frame (`sessionFrame/drills`), coach run (`coachRun`) |
| TuneLadder | Launcher only (list of steps) -> `generate()` -> Drill[] into the drill engine | via the drills row | as above | as above | No |
| ReharmStudio / ReharmSpot | `ChordChart` as a static preview with `onBar` (pick a bar, pick a device), play = Drill[] via `onRun` | Preview has no running cursor; the drill run has | as above | as above | No |
| Charts screen `ChartPlayer` (`Charts.tsx`, the "Band": backing track in a style, key, tempo; improv take, comp take, head) | `ChordChart` | Yes, from its **own** `setInterval` clock (`Charts.tsx` ~385, 423, 550) | Manual only: tap a bar range = loop (`sliceChart`), no detection, no memory | **None**: free BPM stepper, no ladder, no miss drop, no challenge; only a final score via `onImprov` | No |
| Improv studio / `ScaleRotation` | **Own** `LeadSheet` component in `ScaleRotation.tsx` (own cells grid, own `sheetPage`, `now`, chorus, rotating scale per chord) | Yes, own `requestAnimationFrame` clock (~351-366) | No | Own `bpm` state by tier; grade via `rotationSheet` | No |
| CompCaller (comping by ear/page) | Own screen, own beat via `piano.playTimeline`, count-in from the shared `countInAt` | Own `beat` state | No | Own item `bpm` | No |
| ImprovStudio (trading, vocab) | Uses ChartPlayer chart + own t0 take clock | Own | No | Own | No |
| SoloChorus | Static builder of cells (no running display) | none | none | none | none |
| Mixer / band demo (`Mixer.tsx`) | no chart display, `chartBacking` demo only | none | none | none | none |
| Standards in Repertoire (`Repertoire.tsx`) | Launcher to ChartPlayer / chart drills | n/a | n/a | n/a | n/a |

Piece coach (`piece/coach.ts`, `piece/stages.ts`, `piece/toDrill.ts`) works on a `Piece` (`PieceBar[]`, `PieceNote[]`); a chunk becomes a Drill through `chunkDrill`. That is the only path with trouble bars (`troubleOf`, `troubleBars`), segments (`segment`, `barDifficulty`), stages (rubato -> ladder -> joins), memory across days, and the per-bar mastery map (`barMastery`).

### A2. Duplicate layers
1. **Three bar-grid renderers**: `ChordChart`, `ScaleRotation.LeadSheet`, `StaffChord/ChordRow` over the staff. Same job (bars, chord, now-bar, page of 8, loop), three codes, three sets of CSS.
2. **Three playback clocks for a chart**: drill take (`playTimeline` via `Drills`), `Charts.tsx` `setInterval` + `chartBacking`, `ScaleRotation` rAF + `chartBacking`, plus CompCaller and ImprovStudio own t0. The staff-playhead rule ("one glide, placed against the SVG box") is applied only to the staff.
3. **Two tempo systems**: `tempoRule` / ladder / challenge for drills; a bare BPM stepper (`Charts.tsx`, `ScaleRotation`) elsewhere.
4. **Two loop implementations**: `slice.ts` (`sliceDrill`, loopBpm, passes) vs `charts.ts sliceChart` + `Charts.tsx` loop state.
5. **Two "hard bar" ideas**: piece coach `Trouble` (cross-day) vs drills `missBars` (one take).
6. **Chart text -> bars parsed three ways**: `charts.ts parseChart`, `leadsheet.ts`, `chartCells.ts chartCells(drill)`.
7. **Three key tables**: `stdKey.STANDARD_HOME`, `references.ts` `appKey`/`RecKey`, `chartHome`.

### A3. Proposal: a chart is a layout of the one notation engine

Principle: the *unit of practice* is a list of bars with a timeline and per-bar results. A piece is bars + notes; a chart is bars + chords (+ the comping/melody/solo the learner plays). Make the chart a `Piece` with a `layout: 'chart'`, then everything below the renderer is already shared.

Exact seams:
1. **Data**: `piece/score.ts` `Piece` gets `chords?: { bar: number; at: number; sym: string }[]` and `PieceBar.form?: 'A'|'B'...` (rehearsal letter -> `boundary: true`, which `segment()` already prefers as chunk edge). `charts.ts parseChart` -> new `pieceFromChart(parsed, meter, style, bpm)` in `engine/piece/` (pure). `PieceNote`s: the comping/bass/melody the drill expects (from `chartDrills`/`standardRef`), or none for a free-choice chart (grading then stays by `improvReportBy`; the coach only needs bars + per-bar result).
2. **Renderer**: `ScoreView` gets `layout?: 'staff' | 'chart'`; for `'chart'` it renders `ChordChart` with the props mapped one-to-one: `cursorBeat -> beat`, `rangeFrom/rangeTo -> loop`, `activeBar -> sel`, `onBar -> onBar`, `marks`(bars) -> `cells[i].tab`, `page` by width. `ChordChart` stays as the leaf; `ScaleRotation.LeadSheet` becomes a cell decorator (scale under the chord = `cells[i].note`, already supported) and is deleted. The staff variant (chords over a real staff) uses `Piece.chords` through `StaffChord`.
3. **Cursor**: one cursor input, `cursorSource` (already a ScoreView prop) fed by `engine/playhead.ts` (`cursorBeatAt`, `frameLead`; `DrillTake` already imports them). `ChordChart` keeps its in-bar underline; no `%` of container (it is cell-based, so the staff-playhead bug class does not apply).
4. **Clock**: `Charts.tsx` ChartPlayer, `ScaleRotation`, `CompCaller`, `ImprovStudio` stop owning timers; they call the drill take clock (`piano.playTimeline` with `countInAt`) and accept `cursorBeat` back. `chartBacking` becomes a band `events` provider (`bandTimeline.drillBandHits` already does this for drills).
5. **Chunking and hard bars**: `coach.segment(piece, target)` and `troubleOf/troubleBars` run unchanged on the chart `Piece` (they read `barDifficulty` from notes; add a chart branch: difficulty = chord changes per bar + chord-quality jump distance + tempo/density). Spot loop: `chunkDrill` -> `sliceDrill` (already slices `drill.chart`). Per-bar results of a chart take feed `RepLog`/`recordRep`, so trouble memory carries across days and across keys (the item key = tune id + key).
6. **Tempo**: replace the BPM stepper by `PlanState.target`/`tempoStep`/`tempoRule`; `miss-drop-by-severity` applies as is.
7. **Frame**: one entry `PieceTab`/`pieceStage` style session frame for a tune: stages (probe -> rubato -> ladder -> joins -> runs) with per-level definition of "learned" from `jazz-standards-levels.md` (keys K_I(L), harmony, RBI, LH, feel). `sessionFrame/drills` already has `drillFrame`; the piece frame (`piece/stages.ts` `FlowState`) is the one to extend, not a third.
8. **Tests**: (a) a replay: chart take with misses in bars 5-6 -> coach goes to the spot, offers untimed first; (b) principle sweep: every screen that shows a chart passes through `ScoreView layout='chart'` (grep guard against a new `setInterval` in chart UIs); (c) parity: `ChordChart` cells equal `chartCells` for the same drill.

Risk: free-improv takes have no expected notes, so "hard bar" for them is measured from rule/coverage results (`rotationSheet` grade, rule tabs), not note accuracy; spec that before building. Order: (1) data + `pieceFromChart`, (2) one clock, (3) tempo/coach, (4) delete `LeadSheet`/ChartPlayer timer.

## B. The standards library

### B1. What is in the app (`src/engine/standards.ts`)
**45 entries**, chord changes only (no melodies; owner 2026-11-27). They are about **21 distinct real tunes** plus generic forms. Home keys: `stdKey.STANDARD_HOME`. Level = private 1-5 scale (not Level 0-8). Drills: `grep` of each id across `src` (full table below). Provenance of changes: **none recorded in the file**; `realMusic.ts` has `chartChecked:false`; `docs/research/STANDARDS_LEGAL.md` says "the app's own analysis" and lists "check against registration" as not done. Tests (`tests/chartDrills`, `keys12`, `formClass`...) check structure, parsing and key spread, not the chords against sources.

| id | Tune / form | Part | Home key | Style | Lv | Used by |
|---|---|---|---|---|---|---|
| blues-f | Jazz blues in F | full 12 | F | swing | 1 | bass, guitarJazz, stageLadder, repertoire, charts, chart analysis, adv games |
| blues-bb | Jazz blues Bb | full | Bb | swing | 1 | bass, repertoire, chart analysis |
| blues-basic | Basic 12-bar G | full | G | rock | 1 | bass, guitarJazz, repertoire |
| minor-blues | Minor blues C | full | Cm | swing | 2 | bass, guitar, stageLadder, rotation, generate |
| bird-blues | Blues for Alice changes | full | F | swing | 4 | bass, guitar, stageLadder, cadences |
| blues-waltz | Blues waltz F | full | F | waltz | 2 | bass, stageLadder |
| rhythm-full / -a / -bridge | I Got Rhythm changes | AABA / A / B | Bb | swing | 4 / 3 / 3 | bass, guitar, stageLadder, standardRef, generate |
| autumn | Autumn Leaves | 32 | Gm | swing | 2 | bass, guitar, stageLadder, adv games |
| fly | Fly Me to the Moon | A (8) | C (Am) | swing | 2 | bass, guitar |
| a-train | Take the A Train | AABA 32 | C | swing | 2 | bass, guitar, adv games |
| satin | Satin Doll | AABA 32 | C | swing | 3 | bass, guitar |
| attya | All the Things You Are | 36 | Ab | swing | 3 | bass, Harris lines, stageLadder |
| tune-up | Tune Up | 16 | D | swing | 3 | bass, guitar, stageLadder, 3 games |
| never-another | There Will Never Be Another You | first 16 | Eb | swing | 3 | bass |
| miss-jones | Have You Met Miss Jones | bridge 8 | F | swing | 4 | bass |
| stella | Stella by Starlight | 32 | Bb | swing | 5 | bass, guitar |
| misty | Misty | A (8) | Eb | ballad | 3 | bass, stageLadder |
| valentine | My Funny Valentine | A (8) | Cm | ballad | 3 | bass, stageLadder |
| blue-bossa | Blue Bossa | 16 | Cm | bossa | 3 | bass, guitar, stageLadder, standardRef |
| ipanema | Girl from Ipanema | AABA 32 | F | bossa | 3 | bass (not in Repertoire list) |
| song-father | Song for My Father | A (8) | Fm | bossa | 2 | bass, standardRef |
| so-what | So What / Impressions | AABA 32 | Dm | swing | 2 | bass, guitar, stageLadder |
| cantaloupe | Cantaloupe Island | 16 | Fm | pop | 2 | bass |
| maiden | Maiden Voyage | AABA 32 | D | pop | 3 | bass, stageLadder |
| chameleon | Chameleon vamp | 4 | Bbm | rock | 1 | references only |
| solar | Solar | 12 | Cm | swing | 4 | bass |
| ladybird | Lady Bird | 16 | C | swing | 4 | bass, keyMoves |
| giant / giant-slow | Giant Steps | 16 | B | swing | 5 / 4 | Harris lines, guitar, stageLadder |
| study/form entries (14): dorian-vamp, modal-a, ballad-ii-v, ballad-cliche, ballad-backcycle, turnarounds-f, backdoor-g, sec-dominants-c, two-five-keys, minor-two-five-keys, fast-aaba-cycle, bebop-form, coltrane-subs, minor-bossa | own forms, not titled tunes | | | | 1-5 | bass, stageLadder, stdKey |

Notes: 6 of the 21 tunes are partial (Fly Me, Misty, Valentine, Song for My Father = A only; Never Another = half; Miss Jones = bridge). Two tunes in the "swing" list are really not swing (Satin Doll is fine; Cantaloupe is funk/pop). Ipanema/Cantaloupe/Chameleon are missing from `repertoire.ts`.
Heads (melody + chords, 11) and real PD tunes are in the 12-13 audit: 5 own originals conflict with `no-claude-composed-music`; 4 `verify` melodies unchecked.

### B2. Canonical lists compared
- jazzstandards.com ranking (top 100, by appearances on issued jazz CDs): https://www.jazzstandards.com/compositions/index.htm
- JazzFuel "50 essential standards": https://jazzfuel.com/essential-jazz-standards/
- Tom Lord discography count of recordings (Caravan 1,532 first): https://umsl.edu/~owsleydc/tune_rank.htm
- Aebersold Vol. 54 "Maiden Voyage" (14 easy tunes: Summertime, Shuffle Time Bb, Impressions, Maiden Voyage, Watermelon Man, Doxy, Autumn Leaves, Solar Flair, Song for My Father, Cantaloupe Island, Satin Doll, Tootsie/F Blues, Footprints, III-VI7-II-V7): https://www.schott-music.com/en/aebersold-54-maiden-voyage-no314029.html . I could not open the contents of Vols. 1-3 or 24 this session (open item, check the publisher pages).

Coverage: of the jazzstandards.com **top 50** the app has only 6 (All the Things You Are 2, My Funny Valentine 6 (A only), Stella 10, Autumn Leaves 11, A Train 23, There Will Never Be Another You 43 (half), Satin Doll 45 and Misty 56 are in the top 60; Indiana 41 is a `verify` head). Of JazzFuel's 50: 12 present (blues, I Got Rhythm, Autumn Leaves, ATTYA, Giant Steps, So What, A Train, Blue Bossa, Ipanema, Satin Doll, Valentine, Never Another, Miss Jones, Misty, Fly Me, Solar = 16 counting forms). Of Aebersold 54: 7 of 14 (Maiden Voyage, Autumn Leaves, Song for My Father, Cantaloupe, Satin Doll, Solar-family, Impressions via So What).

### B3. Central standards missing (form; first published; year from jazzstandards.com unless (g))
Highest priority, all in both top-50 lists or all teaching lists:
- Body and Soul, 32 AABA-extended, 1930 (jazzstandards #1; PD in US as of 2026)
- Summertime, 16+16 minor, 1935 (#3; Aebersold 54)
- 'Round Midnight, 32 (A A B A) in Ebm, 1944 (#4)
- What Is This Thing Called Love, 32 AABA (Em), 1929/1930 (#8)
- Yesterdays, 32 minor, 1933 (#9)
- Willow Weep for Me, 32 AABA, 1932 (#13); What's New 1939 (#14); Honeysuckle Rose 1929 (#15)
- Caravan 1936 (#17); In a Sentimental Mood 1935 (#19); How High the Moon 1940 (#21); On Green Dolphin Street 1947 (#25)
- The Way You Look Tonight 1936; I'll Remember April 1941; Love for Sale 1930; Night and Day 1932; Cherokee 1938; A Night in Tunisia 1942; Georgia on My Mind 1930; Stompin' at the Savoy 1934; Come Rain or Come Shine 1946; On the Sunny Side of the Street 1930; It Could Happen to You 1944; All of Me 1931; Just Friends 1931; Out of Nowhere 1931; Perdido 1942; Tenderly 1946; Lover Man 1942; I Can't Get Started 1935; Star Dust 1929; Embraceable You 1930; The Man I Love 1924
- Jazz-era repertoire from the teaching lists: All Blues 1959 (g), Footprints 1966 (g), Watermelon Man 1962 (g), Impressions 1963 (g, we use So What), St. Thomas 1956 (g), Afro Blue 1959 (g), Wave 1967 (g), Days of Wine and Roses 1962 (g), Someday My Prince Will Come 1937 (g), Softly as in a Morning Sunrise 1928 (g), Joy Spring 1954 (g), Four 1954 (g), How Insensitive 1963 (g), Doxy 1954 (g), Blue Monk 1954 (g), Straight No Chaser 1951 (g), Confirmation 1946 (g), Oleo 1954 (g), Au Privave 1951 (g), Beautiful Love 1931 (g), Just One of Those Things 1935, My Romance 1935, Alone Together 1932, Autumn in New York 1934 (g), There Is No Greater Love 1936, But Not for Me 1930, Fly Me (full form, 1954 (g), now only an A).
Missing **shapes** these would also add: standard 32-bar AABA with ii-V chains; ABAC "Autumn in New York"; modulating bridges (Body and Soul, Green Dolphin); minor ii-V-i heads (Summertime, Yesterdays, Round Midnight); rhythm-change heads (Oleo, Moose the Mooche); blues heads (Straight No Chaser, Blue Monk, Au Privave, All Blues in 6/4).
Rights: chord changes need no licence (progressions are not copyrightable); titles identify only. Melody only for <= 1930 US-PD with a checked period source (e.g. Body and Soul 1930, Honeysuckle Rose 1929, Star Dust 1929, Sweet Georgia Brown 1925, The Man I Love 1924, St Louis Blues 1914). The rest: chords + listening link (`references.ts`), as the owner decided 12-13.

### B4. Transposition at a level, today and what each tune needs
- Today: every standard drill takes a key **offset** from the lead-sheet key (`stdKey.ts`, `transposeChart` in `charts.ts`, spelling by key); all 12 keys are open from day one in drills (`keys12`). `references.ts` carries the recording's key and a "Practise in X" button on Charts. K(L) lives in `practice/keySets.ts` (K_I(L) for comping/improv, K_H(L) for harmony); **it is not wired to standards**: Repertoire has no key set, a standard's "learned" is one key, and there is no "this tune in X of Y keys" display (owner decision 12-13: required).
- Needed per tune: (1) `home` key, mode, form, parts, **range** (the melody-less chart has none, so voicings and walking lines must be checked in each key: bass E1 floor, guitar voicing frets), (2) enharmonic spelling table (sharp keys for Giant Steps in B vs the 12-key set), (3) key-dependent item ids (progress is keyed `std~key offset`), (4) required-key set = K_I(L) (comping, lines) / K_H(L) (reharm), with "extra keys count" credit, (5) tunes with fixed-key associations (Autumn Leaves Gm, Blue Bossa Cm, Giant Steps B) still practised in all required keys, (6) half-forms (Misty A only) must declare whether the bridge exists before key credit counts.

### B5. How the classical library was built (the rigour to match)
Pipeline: candidate catalogue (`docs/CLASSICAL-CATALOGUE-2026-12-01.md`, each row marked [checked]/[memory]) -> rights rule (published <= 1930 AND composer d. <= 1955; sources only Mutopia PD/CC BY, OpenScore CC0; never BY-SA) -> `scripts/mutopia/*` (download, LilyPond to MusicXML, `check.py`) -> `npm run library-check` (`scripts/library-check.ts`, `engine/library/importScore.ts`, `schema.ts rightsCheck`, `validate.ts checkPiece`) prints rights, schema and transcription flags bar by bar -> every warning compared against the printed edition -> record in `content/classicalLibrary.ts` with `level`, `published`, `publishedBasis` (the edition cited), technique tags, fingering -> guard tests (`tests/classicalLibrary.test.ts`: every record has a valid rights record; `libraryCollections`, `classicalMutopia`) -> level = ABRSM hint then refined by the coach's measurement. Owner owns the file-list approval (now standing OK for PD).
Matching rigour for standards (proposal):
1. A `StandardRecord` schema (like `LibraryMeta`): `id, title, composer, published(year + basis), form, parts, home key, level 0-8 (+ per-area gates), style, source[] (>= 2 independent), verifiedBy, verifiedOn, status: 'verified'|'one-source'|'own'`. Move the 45 entries into it; migrate `STANDARD_HOME`, references and level from the three places.
2. Source rule: a chart is `verified` only when cross-checked against >= 2 of: a period/first-edition sheet where PD, the composer's own lead sheet where accessible, the Aebersold/Real Book style fake-book variants (compared, not copied: choices such as ii-V insertions are recorded as "variant"), and 1-2 canonical recordings' harmonic analyses (Weimar Jazz Database for solos' chord changes, jazz-standards corpora like iRb as research only, not shipped: see `STANDARDS_LEGAL.md` row on iRb). Where sources disagree, the chart stores the main version plus `variants[]` (e.g. Autumn Leaves bar 15-16 ending, Stella bar 15, ATTYA bridge, Blue Bossa bar 12-13).
3. Guard tests: every id has a record; `verified` count; every `verify`-state chart is blocked from level gates; parse/range/bar-count vs form; every standard in all 12 keys parses and spells without double accidentals; level monotone with difficulty features (distinct key centres, chord-change rate).
4. Level ladder on Level 0-8 using form difficulty (blues -> ii-V-I -> AABA -> rhythm -> minor/modulation -> Coltrane) + the `stageLadder` rungs, as asked in the 12-13 audit Q4.
5. Batch order: close the missing top 25 (B3 first block) as full forms; complete the 6 partial entries; then jazz-era 20.

## Risks
- Fixing chart display touches Drills, Charts, ScaleRotation, CompCaller, ImprovStudio: engine owner one at a time; the staff-playhead e2e (`e2e/playhead.spec.ts`) must keep passing.
- No chart of ours is verified; adding 40+ unverified charts doubles the problem. Add the record schema and verification state before the volume.
- Pass rules stay frozen; per-bar chart difficulty (A3.5) is a new measure for coaching order only, not a pass rule.

## Open
1. Aebersold Vol. 1, 2, 3, 24 contents and the "first 50" teaching list from a second source (only JazzFuel read).
2. Which two sources the owner accepts as "verified" for a chart.
3. Free-improv bars: what counts as a hard bar.

## C. Owner point: one verified base skeleton, richer versions generated (checked 2026-12-14)

**Verdict: the premise holds in direction but not today. There is no single "harmonic-variant ladder". There are three separate generators plus one gap, and `reharmStillOpen` does not exist (zero hits in `src/` and `docs/`; the name should be treated as not built).**

| Generator | Where | Spec of record | Ordered steps | Applies to |
|---|---|---|---|---|
| 1. Improv substitutions by tier | `engine/rotation.ts insertSubs` (tiers T1-T5, `subCap` density), gated by `engine/improv/stageGen.ts subsAllowed` (solo chorus, Improvisation Level 5+, `rotTierOf(level)`) | `docs/SPEC-RBI-ROTATION.md` §2 (S1-S12), density in `docs/REVIEW-IMPROV-LADDER-2026-12-13.md` §4, gate from `AUDIT-IMPROV-FINAL-2026-12-13` items 1-3 | T1 VI7 for vi; T2 sus before V, iii before VI7, minor iv, passing #I dim; T3 tritone sub, backdoor ii-V, temporary ii-V; T4 related ii, bVI7-V, tritone of secondary dominants; T5 Coltrane cycle | **Every given form incl. all `STANDARD_CHANGES`**, except Harris stages, heads (melody chorus), and `NO_SUBS_GROUPS` (Coltrane standards). Not folk heads (they are heads). |
| 2. Head reharm devices | `engine/reharm.ts` (`applyPlan`, `autoPlan`, `Device`, melody check `checkMelody`), presets `RH_SETS` in `engine/drills/headDrills.ts`, UI `ReharmStudio.tsx` | `docs/HARMONY-REHARM.md` (canonical, "content that disagrees is wrong"), `AUDIT-DEPTH-3` C3 | tn-rh1 tritone + extra ii-V; rh2 backdoor, passing dim, cliche; rh3 Coltrane; rh4 borrowed (minor plagal, iv, iiø7, bVI, bVII); rhmel/rhsolo = rh1+rh2 sets | **Only the served heads** (`SERVED`: the 5 originals and the 2 Foster/Root folk songs, so folk reharm is covered). **Not the 45 standards**, though `applyPlan(text, plan, home, melody=[])` is pure on any chart text and would take them. |
| 3. Ear "spot the sub" | `engine/reharmSpot.ts` (`LEVEL_SUBS`, `reharmCase`, 4 levels) | `HARMONY-REHARM.md` §4 | L1 iii/vi for I, ii for IV; L2 secdom, backdoor, related ii; L3 tritone, borrowed iv/bVI/bVII; L4 ii-V chain, planing, Coltrane, chromatic dominants | Synthetic bases (`BASES`), no standard. |
| gap | Extensions / densification ("more extensions, passing changes") | none as a ladder | extensions live in voicing choice (`chartDrills VOICINGS`, comping L-levels), not in the chart text | - |

Three overlapping device lists (rotation tiers, `Device`, `SubKind`) name the same substitutions (tritone, backdoor, related ii, Coltrane, borrowed) with three taxonomies: a duplicate layer to unify under `no-two-layers`.

**Display of the chosen variant.** ReharmStudio shows the new chords on `ChordChart` with a purple "changed" corner tab (`r.changed`). Drill takes on a reharmed head show the reharmed text (`chartFor`). `ScaleRotation.LeadSheet` shows the inserted subs (its cells carry the `sub` span and `subRootName` spelling). The **ChartPlayer (Charts.tsx) never shows a variant** (it only plays the stored text). A tier/level label ("T3 subs open") is not shown on the chart anywhere.

**Consequence for the plan.**
- Verification scope: a standard needs one verified base skeleton (form, bars, core changes, home key, 2 sources). Richer versions come from `insertSubs` (improv) and `applyPlan` (reharm) and are guarded by their own tests (`subFits`, `checkMelody`), not by source-checking. The base must therefore be plain: only the changes both sources agree on; optional passing chords stay out of the base and become `variants[]` metadata only where sources conflict on a core chord.
- Needed work to make the owner's model true: (1) one `HarmonicVariant` ladder in one module that wraps `insertSubs` and `applyPlan` and names a step id per level ("base", "+T1 subs", "+rh1" ...) with the per-area gate from `jazz-standards-levels` (Harmony level for reharm, Improvisation level for RBI subs); (2) allow `applyPlan` on chord-only standards (melody check skipped when no melody); (3) `Piece.variant` / `chartCells` carry the step id so every chart view shows a "base / +subs / reharm L" tag and highlights altered bars with the existing purple corner tab; (4) ChartPlayer, ScaleRotation LeadSheet and the drill chart read the variant from the same function (this folds into A3, seam 1: `pieceFromChart(parsed, ..., variantStep)`); (5) a test: every standard x every ladder step yields a parseable chart in all 12 keys, bar count equal to the base, and the base bars unchanged outside the altered spans.
- Open for the owner: whether the ladder steps should follow the two existing gates (Harmony vs Improvisation) separately or one combined "tune richness" level; and the missing extension/densify rung.
