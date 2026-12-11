# SPEC — Content registry: one descriptor for every piece of content, one registry, derived views (v1, 2026-12-11)

Doc status: canonical — v1, build spec for the owner requirement of 2026-12-11 (modular, parametric content: a new item arrives with all its parameters and enters the engine with no other edits); builds on SPEC-SKILLS-FIX K1/K2 and SPEC-COURSE-REGISTRY R1/R3; not built, not committed (2026-12-11)

**Reads with:** SPEC-SKILLS-FIX v2 (SF; §2 the one area map, chunks K1/K2), SPEC-COURSE-REGISTRY v8 (CR; course and instrument registry, the R3 ratchet `tests/courseWiring.test.ts`), SPEC-PROGRESS-MODEL v12.18 (PM; levels, XP, the offer gate §15), SPEC-SKILL-MAP v7 (SM; `contentTierOf` §4.1, one area per family §3.0), SPEC-DAILY-ALLOCATION (DA; shares §3.3), SPEC-BADGES v13.9, SPEC-LEVEL-TEST v2.12 (LT), SPEC-PRACTICE-LOOP v1.3 (PL; `materialAlias`, `matKey` §5), SPEC-AREA-MEASURE v1.3 (AM; round kinds §4), SPEC-I18N.
**Code pin:** `redesign-v2` at `cad00f042`. Line numbers are from that commit. Re-pin at build time.
**Wins where it differs:** none yet. This spec adds a layer *under* the specs above. It changes where parameters are declared, not what they mean. Each rule keeps its owner spec (§9).

---

## 0. Summary

- **The problem.** A drill family id is wired by hand into 8–20 files. Adding one family touched 29 source files (k-switch, `0df6a4b80`). Adding one content type touched 32 (heads, `5e60163ea`). Single items are cheap (1–4 files) only because their parameters are *implied*: their tier, area, glyph, level-test place and badges live in tables elsewhere, keyed by family.
- **The fix.** One `ContentItem` descriptor carries every parameter. A family or a type is a **generator descriptor** that fills its items' fields by rule. One registry indexes them. Every engine question ("which area?", "which tier?", "which glyph?", "in the level test?") becomes a **view** of the registry.
- **Built on what exists.** SF K1's `areaMap.ts` stays the owner of *areas* (names, shares, floors). This spec moves the *family → area edge* into the family descriptor, and `AREA_MAP[c][i].families` becomes a derived view. CR's `COURSE_DEFS` stays the owner of courses and instruments. `contentTier.ts`, `library/schema.ts` (`admit`, `metaErrors`, `rightsCheck`) and `TOPIC_GEN` are already registry-shaped; they are folded in, not rewritten.
- **Rules.** Ids never change. Stored progress keeps working with no data migration. Generated drills register as generators, never as thousands of rows. User and teacher content enters at run time through the same descriptor.
- **The guard.** `tests/contentRegistry.test.ts`: every item has a complete descriptor; no per-id wiring outside the registry (a ceiling that only shrinks, as CR's R3); a golden fixture adds one fake item of each type in a test and checks it in every view with zero other edits.
- **Cost.** Today: a new family ≈ 20–29 files, a new type ≈ 30. Target: **one file per family or item**, plus its generator code when the musical material is new.
- **Build.** 12 chunks of 2–3 agent-hours (≈ 30 h), after SF K2. One content type per chunk. Each chunk deletes the old tables its readers left.

---

## 1. Current state (survey at `cad00f042`)

### 1.1 What "content" is today: 17 types in 25 catalogues

| # | Type | Declared at | Carries | Implied elsewhere (where) | Main readers |
|---|---|---|---|---|---|
| 1 | **Drill family** (keys, guitar, bass, drums; 178 ids) | id in the `FamilyId` union, `drills/types.ts:5`; body in `FamilyDef` `drills/generate.ts:6633` (`catalog()` :6650) and `GuitarFamilyDef` `drills/guitar.ts:55` (`guitarCatalog()` :2550); extra builders `guitarCore2.ts:893`, `guitarTech.ts:294`, `guitarTop.ts:139`, `drumTop.ts:42`, `bass.ts`, `drums.ts` | id, title, style (old emphasis), `styleId`, levels; guitar: instruments, genres, `retired`, `upright`, `addOn` | **area** `axes.ts:33` + `courseSections.ts` + `daHome.ts` (SF K1 merges into `areaMap.ts`); **glyph** `ui/stepGlyphs.ts:7`; **12-key rule** `drills/keys12.ts:24`; **facet role** `drills/keyFacet.ts:37`; **path order** `path.ts:822` `KEYS_LATER`, `:838` `GUITAR_RANK`; **offer edges** `offer/graph.ts:157` `EXPLICIT_FAMILIES`; **comfort per option** `practice/materialAlias.ts:15`; **own presentation** `channelPlan.ts:47`, reading/ear family `:249–251`; **opener row** `content/openers.ts:132`; **level-test places** `drills/levelTest.ts:72–360`; **ladder area by kind** `drills/ladderAreas.ts:21`; **étude tag map** `library/schema.ts:97` `TAG_FAMILY`; **badge facts** `badgeCatalog.ts` (20 family literals); **style** `styles.ts:43`; **course owner** `registry/index.ts` `familyIds` / prefixes | `drills/plan.ts` (`families`, `familyById`), 113 importers of `generate.ts` |
| 2 | **Drill level** (every level of the 178 families, `fam-N`) | `LevelDef` `generate.ts:6592` (id, level, title, specs, keys, `nps`, `tempo`, `style`, `stage`); `GuitarLevelDef` adds genres, `sub`, `grade` | id, number, title, item templates, keys, tempo range | **tier** `contentTier.ts:58` `TIER_OVERRIDE`, `:134` `APPENDIX_B` (family range strings such as `'k-ear': '1-2:r0 3:r1 …'` :178), rung homes `topLadder.ts`; **area move** `axes.ts:106` `LEVEL_HOME`; **fixed / 12 keys** `keys12.ts:48–80`; **low-B / 6-string** `plan.ts` `LOW_B_LEVELS`; **verified gate** `verifiedContent.ts`; **mini-lesson** `content/minilessons.ts:92` `ladderLessonKey` | `contentTierOf` (`contentTier.ts:433`), `progressView`, coach, level test, path |
| 3 | **Drill item** (generated, per key × spec) | `itemIdOf(spec)` `generate.ts:403` (`family:kind:key:hands:…`) | the spec | its level via an index (`techniqueAreas.ts:31`, `testPlacement.ts:34`); comfort twin `materialAlias.ts:20` (generated) | storage `ItemState`, every coach |
| 4 | **Ear topic level** (`topic:<id>:<n>`) | `TOPIC_GEN[id] = {…}` in 64 files (`topicKit.ts:26`, `TopicDef` :10) | title, skill, level names, `gen`, `forPlays`, `gameOnly` | **tier and area** `content/earTier.ts:193` `EAR_TIER`; **glyph** `stepGlyphs.ts:91` `TOPIC_GLYPH`; **name** `pathNames.ts`; **group** `topicGroups.ts`; **marks** `ui/stepMarks.ts`; **unit** `content/units.ts`; **pack** `path.ts` `PACK_TOPICS`; **verified** `verifiedContent.ts` | `path.ts:358` `stepCatalogue`, `contentTier.ts`, `earPlacedTier`, `earWriters`, `progressView`, palette search |
| 5 | **Lesson (question)** (`lesson:<id>`) | `lesson.ts` `makeLesson`, `BASICS_ORDER`, `LESSON_ORDER`; `theoryLessons.ts`, `tasteLessons.ts` (`LessonDef` builders) | questions | **area** `LESSON_AREA` (path.ts); pack `PACK_LESSONS` | path, App |
| 6 | **Mini-lesson / brief** | `content/mini/*.ts` (61 files) → `MINI_LESSONS` `minilessons.ts:39`, lazy via `miniStore.ts` (own chunk, ≈ 2.8 MB) | id, old `AreaId`, title, takeaway, steps | which item it opens: `ladderLessonKey` (:92), `UNIT_LESSON` `units.ts:59`, `CONCEPT_LESSON` / `DRILL_CONCEPT` `theoryConcepts.ts:25,135` | lesson gate in App, Path |
| 7 | **Course / unit opener** | `content/openers.ts:132` `COURSE_OPENERS` (rows `ref: { family }`) | name, desc, `say` | — | Opener, CourseStart, Path, speech |
| 8 | **Vocal level** (`vocal:<ref>`) | `voiceFamilies.ts` `VOICE_FAMILIES` | refs | tier `voiceTier.ts` `VOICE_TIER`; area `voiceAxisOf` + `LEVEL_HOME` `vocal:` rows | contentTier, voice coach |
| 9 | **Lick** (`lick:<id>:<inst>:<key>`) | `engine/licks.ts:190` `LICKS` (`Lick` :49) | id, ctx, level, name, chords, notes, style, swing, meter, `tempos`, `src` | **area** = improv coverage (SF rule 2); **XP** `lickXp` `licks.ts:679`; **badge** `badgeLicks.ts`; **offer tier** pending (`offer/registry.ts`, `LICK_TIER`); **keys** `LICK_KEYS` :592 | 61 importer files (Encore, LickTrainer, key index, badges, soloChorus…) |
| 10 | **Encore phrase / pattern** (user) | `encore/library.ts:18` `LibraryItem`; `Lick.own`, `source`, `shared`; `CustomDrill` `drills/types.ts:1335` | notes, rank, created | XP `encore/difficulty.ts:531`; ids `lick:enc-…` (`registry/owner.ts:59`); `inToday` / `inWorkout` / `inPath` flags on `CustomDrill` | Encore screens, key matrix |
| 11 | **Library piece / étude** (keys, guitar) | `content/classicalLibrary.ts:51` `LIBRARY_META` (`seed(...)`), `guitarLibrary.ts:15`, `library/mutopia.ts`, `chorales.ts`, `imslpOmr.ts`; schema `library/schema.ts` `LibraryMeta`; notes `.musicxml` or `classicalPD.ts:117` `PD_PIECES` | **the most complete descriptor today:** level, `levelSource`, published, composerDied, source URL, edition, licence, technique tags, essential, qa, timing, period, style, tempo, family; admitted by `admit()` :273 with `metaErrors` :242 and `rightsCheck` :228 | `pieceFacts.ts`, `techSpans.ts`, `readWindows.ts`, `pieceLabels.ts`, `scanChecked.ts`, `composerPortraits.ts`, `FULL_PIECE_EXCERPT` (classicalLibrary :84), `piece/libraryTarget.ts`; area `repertoireArea.ts` | Pieces, ClassicalLibrary, EtudesCard, RepShelf, TeacherRep, pieceSync, repReadSim |
| 12 | **Songbook song** | `content/songbook.ts:17` `SongDef` | id, title, credit, meter, key, melody, chords, phrases, level, style, feel, own | voice use `voiceFamilies.ts`; openings `engine/songs.ts:17` | 16 importers, palette search |
| 13 | **Voice song** | `voiceSongs.ts:14` `VoiceSong` (+ `voiceTopSongs.ts`, `voiceAudit7Songs.ts`) | tier own/pd, level, style, bpm, chart | — | 10 importers |
| 14 | **Jazz head** | `content/heads.ts:25` `Head` | form, sections, home key, bpm, feel, chords, licence, verify | — | 17 importers (head drills, tune ladder, reharm) |
| 15 | **Real tune / chart** | `content/realMusic.ts:55` `RealTune` | group, rights, tab, chartChecked | `rightsTier` :85 | 6 importers |
| 16 | **Repertoire item** (`rep:<course>:<id>`) | `engine/repertoire.ts:55` `RepItem`, `REPERTOIRE` :328 | tier 1–4, teaches, legal, ref, ways | piece key grammar `repLibrary.ts:27–43` (`rep std chart tpl score rec tune`); area / share DA §4.5 | 49 importers |
| 17 | **Own / teacher content** | own score `piece/importFile.ts`, `pieceMerge.ts:14` (`own:<id>` / `lib:<id>`); My song `mySong.ts`; teacher `piece/teacherScore.ts`, `teacherMarks.ts`; phrase studio = type 10 | payload only | tier from `pieceDifficulty.ts`; area and XP per screen (`mySong.ts:534` `takeXp`) | My song, TeacherLoop, TeachPhrase |

Other per-type tables that answer parameter questions: XP rules (`drills/events.ts:247` `drillXp`, `licks.ts:679`, `encore/difficulty.ts:531`, `mySong.ts:534`, `gameTiers.ts:1277`, `scoring.ts:191`); round kinds (`promotion.ts:27` `RoundKind`); search (`ui/CommandPalette.tsx:53` indexes topics, songbook, lessons, terms; **not** pieces, licks, drills).

### 1.2 How much hand wiring

- **128 source files** hold at least one prefixed family-id literal (`'k-…' 'g-…' 'b-…' 'd-…' 'v-…'`), on ≈ 3,000 lines (grep, 2026-12-11). Most are generator files that declare their own family; the rest are tables keyed by id. C0 measures the exact split.
- Sample counts (files outside tests): `k-ear` 20, `g-rhythm` 20, `b-tune` 19, `k-switch` 15, `k-classic` 13, `d-trade` 8.
- A topic id: `basics-contour` 7 files, `sight-modulate` 8.

### 1.3 Today's cost to add content (measured from commits)

| Add | Files touched today | Measured from |
|---|---|---|
| one lick | **1** (`licks.ts`) — but its tier for offers is still pending | `maj-enclose` |
| one library piece | **2–6** (`classicalLibrary.ts` row, the `.musicxml`, `scanChecked`/`scanJazzRoots`, `pieceFacts`, `techSpans`, `readWindows`, `composerPortraits`, `libraryTarget`) | `47905bd60` (Carolina Shout: 6) |
| twenty études | 21 (20 files + 1 table) | `044d87564` (Hanon) |
| one drill level in an existing family | **2–6** (`generate.ts`; `contentTier.ts` row or it falls to `derived`; `keys12`; `levelTest` rungs; `ladderAreas` for a new kind; `LEVEL_HOME` if it lives in another area) | by inspection |
| one Ear topic level | **4–7** (generator; `EAR_TIER`; `pathNames`; `topicGroups`; `stepMarks`; `units`; `verifiedContent`) | by inspection |
| **one new drill family** | **20–29** | `0df6a4b80` (k-switch placed: 29 src + 4 tests) |
| **one new content type** | **≈ 32** | `5e60163ea` (heads), `64f61c459` (stage C: 32) |

The cost is not in the item. It is in the family and type tables, and in parameters that silently fall back (`derived` tier, piano catch-all course, no glyph) when a table row is missing.

### 1.4 What already exists to build on

| Piece | What it gives | How this spec uses it |
|---|---|---|
| SF K1 `areaMap.ts` (`AREA_MAP`, `LEVEL_HOME`, `areaOf`, `primaryArea`) | one family → area table | keeps `AreaDef` (areas); the `families` lists and `LEVEL_HOME` become views of descriptors (C1, C2) |
| CR `registry/index.ts` (`COURSE_DEFS`, `INSTRUMENT_DEFS`), `registry/owner.ts`, R3 `tests/courseWiring.test.ts` + `courseWiringCeilings.json` | courses, instruments, family ownership, ratchets | `courses` and `instruments` fields are typed by CR ids; the wiring guard reuses R3's ratchet shape |
| `contentTier.ts` | one tier lookup, with source and basis | becomes the `tier` view; its tables move into descriptors |
| `library/schema.ts` (`admit`, `metaErrors`, `rightsCheck`) | per-item validation incl. US public domain | becomes the piece extension's validator, unchanged |
| `TOPIC_GEN` | a generator registry for Ear | becomes the Ear generator descriptor list |
| `offer/registry.ts` | registry of selectors | unchanged; offer view reads `offer` fields |
| `materialAlias.ts`, `passUnion.ts` | material identity, pass union | `material` field; the generated alias block stays generated |
| `promotion.ts:27` `RoundKind` | 5 round kinds | `measure.round` is typed by it |

---

## 2. Design

### 2.1 The unit: the exercise

The registry indexes **exercises**: the thing a level, a pass and a rank row are about. That is a drill level (`scales-3`), an Ear topic level (`topic:intervals:4`), a vocal level, a lick, a piece, a song, a lesson. This is the same unit `contentTierOf` and the stored rank ids already use. Drill *items* (one key of one spec) are payload, generated on demand. They are never registered.

### 2.2 The core descriptor

New folder `src/engine/content/`. Types only in `descriptor.ts`.

```ts
export type ContentType =
  | 'drill-level' | 'ear-level' | 'vocal-level' | 'lesson' | 'mini-lesson' | 'opener'
  | 'lick' | 'phrase' | 'custom-drill'
  | 'piece' | 'etude' | 'song' | 'voice-song' | 'head' | 'tune' | 'rep-item'
  | 'own-score' | 'my-song' | 'teacher-item';

export interface ContentItem {
  id: string;                      // the stored id, never changed (rank ids, pass records, path step ids)
  type: ContentType;
  family: string;                  // drill family / Ear topic / lick context / library shelf / 'own'
  courses: CourseId[];             // CR ids; [0] = home course
  instruments?: InstrumentId[];    // CR ids; absent = the course's main mode
  style?: StyleId;                 // absent = the course core (SPEC-STYLE-FOCUS)
  areas: AreaLink[];               // exactly one with rank: true (SF rule 10: primaryArea)
  tier: TierEntry;                 // 0–8 (voice 0–7), with its basis
  skills: string[];                // SkillId (lesson.ts) or technique tags (library/schema.ts); may be []
  measure: Measure;
  tempo: TempoProfile | null;      // null = untimed content (a quiz, a lesson)
  xp: XpRule;
  glyph: GlyphKind;                // every step its own glyph (memory path-step-symbols)
  levelTest: LevelTestLink;
  badges: BadgeFamily[];           // the badge families its facts feed ([] allowed, stated)
  text: ContentText;
  source: Source;
  material: MaterialId;
  offer: OfferLink;
  verified: boolean;               // false = hidden by the verified-content gate
  retired?: true;                  // kept only so stored ids resolve; never offered
}

export interface AreaLink { course: CourseId; area: string; rank: boolean; weight?: number } // weight = minutes share, default 1
export interface TierEntry { t: number; range?: [number, number]; basis: 'spec' | 'rung' | 'table' | 'measured' | 'derived'; ref: string }
export interface Measure {
  round: RoundKind;                // 'cold-takes' | 'fresh-items' | 'unseen-blocks' | 'performance' | 'ear-sprt'
  grade: 'notes' | 'time' | 'sung' | 'drum' | 'choice' | 'none';
  pass: 'cross-key' | 'piece' | 'quiz' | 'sung' | 'none';   // the pass rule family (frozen rules, memory pass-rule-freeze)
  input: 'midi' | 'mic' | 'tap' | 'any';
}
export interface TempoProfile { start: number; target: number; unit: 'bpm' | 'nps'; ladder: 'rubato-then-tempo' | 'fixed' | 'piece'; click?: 'all' | '24' | '13' | 'one' }
export type XpRule = 'take' | 'lick' | 'question' | 'encore' | 'game' | 'mysong' | 'none';   // names today's functions, no new numbers
export type LevelTestLink = { strand: StrandId; probe: boolean } | { course: 'ear'; section: EarArea } | 'none';
export interface ContentText { title: T2; brief?: T2; lessonKey?: string; openerRow?: true }
export type Source =
  | { kind: 'own' }                                     // written for the app
  | { kind: 'pd'; published: number; basis: string; composerDied: number; url: string; edition: string } // US public domain
  | { kind: 'licence'; licence: 'CC0' | 'CC-BY'; attribution: string; url: string }
  | { kind: 'chords-only' }                             // chord changes, no melody (REP legal 'chords')
  | { kind: 'user'; device: true }                      // uploaded or made by the learner
  | { kind: 'teacher'; classId: string; by: string };
export type MaterialId = { kind: 'self' } | { kind: 'alias'; of: string } | { kind: 'generated' }; // generated = COMFORT_ALIAS block
export interface OfferLink { edges: 'order' | 'explicit'; after?: string[] }
```

**Required vs. defaulted.** Every field is required on the *resolved* descriptor. A source may leave a field out only where its generator descriptor has a rule for it (§2.3). The registry stores, per field, whether the value was **stated** or **ruled** (`origin: Record<keyof ContentItem, 'stated' | 'ruled'>`). A ruled `tier` keeps `basis: 'derived'`, as `contentTier.ts` does today.

**Text.** `T2 = { en, he }` inline, as all content does today. `scripts/i18n-extract.mjs` already reads every `en` property, so descriptor text enters the locale catalogues with no new key scheme (§2.8).

### 2.3 Generator descriptors (families and types)

A **generator descriptor** fills the fields its items share and expands to items. One per drill family, per Ear topic, per vocal programme, and one per item type (licks, pieces, songs …).

```ts
export interface Generator<P = unknown> {
  id: string;                         // family / topic / type id; never changed
  type: ContentType;
  defaults: Partial<ContentItem>;     // the family's area, glyph, style, measure, xp, badges, levelTest, offer …
  rules?: Partial<{ [K in keyof ContentItem]: (item: Partial<ContentItem>, payload: P) => ContentItem[K] }>;
  items(): Iterable<{ stated: Partial<ContentItem>; payload: () => P }>;   // cheap: ids and stated fields only
  behaviour?: DrillBehaviour;         // drill families only (§2.4)
  idGrammar?: RegExp;                 // stored ids this generator owns (lick:…, own:…, rep:…), for parse()
}
```

**Cascade:** item stated → item rule → generator defaults. A level that lives in another area (today a `LEVEL_HOME` row, SF rule 7) states `areas` on the level. The 3rds rule (SF rule 7) is an `areas` rule on `k-sharm` / `g-harm`.

**No thousands of rows.** A drill family lists its levels (it does today). It never lists items. `generate.ts`'s builders stay; they gain the fields of §2.4 and return a `Generator`.

### 2.4 Per-type extensions (payload)

The payload is loaded on demand (`payload()`), never by the index.

| Type | Extension (the payload) | Kept from |
|---|---|---|
| drill-level | `LevelDef` (specs, keys, nps/tempo, stage) | `generate.ts`, `guitar.ts` |
| drill family behaviour | `DrillBehaviour { keys: 'twelve' \| 'fixed' \| 'level'; continues?: string[]; facet?: FacetRole; presentation: 'own' \| 'notation'; channelRole?: 'reading' \| 'ear'; comfort: 'per-kind' \| 'per-option'; pathOrder: number; addOn?: GuitarAddOn; genres?: GuitarStyle[]; lowB?: string[] }` | keys12, keyFacet, channelPlan, materialAlias, path `KEYS_LATER` / `GUITAR_RANK`, guitar.ts |
| ear-level | `TopicDef.gen`, level names, `forPlays`, `gameOnly`, pack | `topicKit.ts` |
| vocal-level | the vocal programme row | `voiceFamilies.ts` |
| lick / phrase | `Lick` (chords, notes, marks, swing, meter, homeKey) | `licks.ts`, `encore/library.ts` |
| custom-drill | `CustomDrill` | `drills/types.ts:1335` |
| piece / etude | `LibraryMeta` (+ `NoteSource`, techSpans, readWindows, facts) | `library/schema.ts`, `content/library/*` |
| song / voice-song / head / tune | `SongDef`, `VoiceSong`, `Head`, `RealTune` | content/* |
| rep-item | `RepItem` (ways, leads, ref) | `repertoire.ts` |
| lesson / mini-lesson / opener | `LessonDef` builder, `MiniLesson`, opener row | lesson.ts, content/mini, openers.ts |
| own-score / my-song / teacher-item | the stored record (score, analysis, marks) | piece/*, mySong.ts |

### 2.5 The registry and its views

`src/engine/content/registry.ts`:

```ts
export interface Registry {
  item(id: string): ContentItem | undefined;        // by exact id; else parse(id) through idGrammar (rep:, lick:, own:, drill item → level)
  ofType(t: ContentType): readonly ContentItem[];
  ofCourse(c: CourseId): readonly ContentItem[];
  ofFamily(f: string): readonly ContentItem[];
  generator(id: string): Generator | undefined;
  levelOfItem(storedItemId: string): ContentItem | undefined;   // drill item id → its level (replaces the two indexes, §1.1 row 3)
}
export function buildRegistry(sources: readonly Generator[], runtime?: readonly ContentItem[]): Registry;
export const registry: () => Registry;              // the app's instance, built once, lazily
export function withRegistry<T>(r: Registry, f: () => T): T;   // tests only: views read registry() inside f
```

**Views** (each in `src/engine/content/views/`, pure, reading `registry()` only):

| View | Replaces | Readers today |
|---|---|---|
| `areaView`: `areaOf`, `primaryArea`, `courseFamilies`, `AREA_MAP[c][i].families` | SF K1 `areaMap.ts` family lists and `LEVEL_HOME` (areas themselves stay in areaMap) | rank, DA, drills hub, snapshot, week strip, channels |
| `tierView`: `contentTierOf` | `contentTier.ts` tables (`TIER_OVERRIDE`, `APPENDIX_B`, `EAR_TIER`, `VOICE_TIER` → stated `tier`) | progressView, coach, level test, path |
| `pathView`: step catalogue, order, glyph, pack, lesson gate | `stepCatalogue` inputs, `KEYS_LATER`, `GUITAR_RANK`, `FAMILY_GLYPH`, `TOPIC_GLYPH`, `ladderLessonKey`, `UNIT_LESSON` | Path, App |
| `skillMapView` | `axisOfFamily`, `courseSections`, `drillAreas` | Skill map, Stats |
| `allocationView`: area → candidate exercises | DA BASE inputs (shares stay in areaMap) | `dailyAllocation.ts`, `dailyPlan.ts` |
| `levelTestView`: strands, rungs, places | `levelTest.ts` rung tables (§2.6) | Level test, testPlacement |
| `xpView`: `xpOf(item, take)` | dispatch over `drillXp`, `lickXp`, `takeXp`… (the functions stay; the choice moves) | events, Encore, My song |
| `badgeView`: items per badge family | family literals in `badgeCatalog.ts` | badge engine |
| `offerView`: explicit edges, order, tier ceiling | `EXPLICIT_FAMILIES`, `LICK_TIER` pending row | offer gate |
| `searchView` | `CommandPalette.buildIndex` lists | palette: now pieces, licks, families too |
| `openerView` | `COURSE_OPENERS` rows | Opener, CourseStart |
| `behaviourView` | keys12, keyFacet, channelPlan sets, `OPTION_COMFORT_FAMILIES` | coaches, channels |

### 2.6 The level test

Today each rung names hand-tuned `places` per family (`levelTest.ts:14`, `:72–360`). These are product decisions, not wiring. Rule:
- A family's descriptor says `levelTest: { strand, probe }`. `probe: true` = its levels may be rungs.
- **Places are derived by tier** by default: a clean rung at tier t places every family on the strand at its first level with tier > t. This is the LT v2 basis (`rungTier = contentTierOf`).
- Today's hand `places` stay as **stated overrides** on the rung (`Rung.places` unchanged) until the owner rules (§8 Q3). The golden (C0) pins today's placements; C6 may change none of them.

### 2.7 Runtime content (user, teacher, phrase studio, My song)

- Run-time items are built by **describers**, one per runtime type: `describeOwnScore(stored)`, `describePhrase(lick)`, `describeCustomDrill(cd)`, `describeMySong(rec)`, `describeTeacherItem(payload)`. A describer is a generator whose `items()` reads storage.
- Fields come from rules, never from screens: tier = `pieceDifficulty` / the phrase difficulty (`encore/difficulty.ts`) with `basis: 'measured'`; area = Repertoire (scores, songs) or improv coverage (phrases), per SF; XP rule = today's (`encore`, `mysong`, `take`); glyph = the type glyph; `levelTest: 'none'`; `source: user | teacher`.
- They join the app's registry at boot and on change (`registry().addRuntime(items)` rebuilds the indexes for the touched type only).
- **Teacher items** arrive by sync with their descriptor fields in the payload (`v: 1` schema). On receive: validate (`validateItem`, §3.1). An invalid item is kept in storage, shown to the learner as "Needs an update from your teacher", and never offered. Nothing throws.
- **Scores keep today's rule** (SPEC-REPERTOIRE-READING §2.6, `repertoireArea.ts:77–83, 183`): an own score is a Repertoire exercise at its credited estimate, discounted by `DELTA` 0.5 (`repState.ts:80`) until a teacher sets its tier; a teacher's tier is `verified`. The describer copies this: `tier.basis` = `'measured'` (upload) or `'spec'` (teacher tier). No new rule.
- **Phrases, custom drills and My song recordings** count today for minutes, XP, streak and badges, never the level (licks are improv coverage, SF rule 2). Whether that stays is §8 Q1.

### 2.8 Ids, storage, i18n, load cost

- **Ids never change.** The registry stores the id the data already uses. Old grammars stay: `fam-N`, `topic:t:n`, `vocal:r`, `lesson:x`, `lick:id:inst:key`, `lick:enc-…`, `rep:c:id`, `std: chart: tpl: score: rec: tune:`, `lib:` / `own:`. `parse()` maps a stored id to its item. A retired item keeps its row (`retired: true`).
- **No data migration.** No stored record is rewritten. SF §2.4's legacy area ids stay SF's job.
- **i18n.** Text stays `{ en, he }` in the descriptor. Other locales translate English on the way to the screen (SPEC-I18N §1). Run-time titles (user, teacher) render with `translate="no"`. A descriptor title must not be built from a template at run time from parts that are not in the source (the extractor turns template literals into patterns; a generated title like `` `${T.title.en} · ${level}` `` stays a pattern, as today).
- **Load cost.** The index holds only ids and resolved fields: no specs, notes or scores. Built lazily on first `registry()` call. Heavy payloads stay lazy: `catalog()` (≈ 1 s build) only when a drill payload is asked; mini-lessons stay in their chunk (`miniStore.ts`), the lesson key is in the index, the lesson body is not. Budget: index build ≤ 150 ms on the test laptop, measured in C0 and asserted in `cr-perf` (a soft budget, not a hard gate on slower CI).

---

## 3. The conformance test

New `tests/contentRegistry.test.ts`, run in every chunk's related tests.

### 3.1 Completeness

| Id | Asserts |
|---|---|
| `cr-complete` | `validateItem(i)` is `[]` for every item of `registry()`. It checks every field of §2.2: one `rank: true` area per course; area ids exist in `AREA_MAP` (SF); tier in 0–8 (voice 0–7) and inside its range; glyph exists in the glyph set; `measure.round` is a `RoundKind`; a timed `measure.grade` has a `tempo`; a `pd` source passes `rightsCheck` (US: published + 96 years, today `RIGHTS_US_YEARS`); `courses` ⊆ `COURSE_IDS`; a `lessonKey` exists in `MINI_LESSONS` (after `loadMini`) |
| `cr-ids-unique` | no id appears twice across all types; every `idGrammar` matches only its own type's ids (probe set: every stored-id fixture of the registry golden, CR §8.2) |
| `cr-ids-stable` | the id list ⊇ the id list of the golden baseline (`tests/fixtures/contentIds.json`). An id may leave only with `retired: true` |
| `cr-ruled-report` | prints the count of `ruled` fields per field and per type (no fail; the "derived" list the owner sees, §8 Q2) |
| `cr-verified` | `verified: false` items appear in no view except `item()` |

### 3.2 Wiring guard (a ratchet that shrinks to zero)

`cr-no-wiring`: scan `src/` (tests excluded) for string literals equal to any registered **family or topic id** (prefixed ids, plus the 10 unprefixed piano ids when in a `family`-named context). Allowed only in:
1. `src/engine/content/**` (the registry and its views);
2. the generator file that **declares** that family (named in its descriptor: `declaredIn`);
3. `tests/fixtures/contentWiringCeilings.json`: per file, a ceiling count measured in C0. A file's count may only fall. A chunk that moves a table **lowers** the ceiling in the same commit. The test fails if a count rises, or if a ceiling is above the real count (it must be lowered, as CR R3 does).

The end state is an empty ceilings file (C11). Same shape as `tests/courseWiring.test.ts` (CR R3), so one helper (`tests/guards/ast.ts`) serves both.

`cr-no-tables`: no `Record<FamilyId, …>` / `Partial<Record<FamilyId, …>>` declaration outside the allow-list (AST check). Probe *results* keyed by family (`placeBass`, `levelTest` `places`) are allowed (they are data, not declarations); they are listed by name.

### 3.3 The golden fixture: one fake item of each type, zero other edits

`tests/contentGolden.test.ts` builds `buildRegistry([...SOURCES, ...FAKES])` and runs every view inside `withRegistry`. `FAKES` (in `tests/fixtures/contentFakes.ts`) holds one of each:

| Fake | Asserts it appears … |
|---|---|
| a drill family `k-zzfake` (3 levels, tiers 2/3/4, area keys `technique`, glyph `scales`, strand `hands`, probe true) | in the keys hub, the Skill map area, the DA candidate list at tier 2, the path at its order, the level test strand with tier-derived places, `contentTierOf('k-zzfake-2') = 3`, palette search, the opener rows, badge family `T` |
| a drill level `scales-999` added to `scales` | `contentTierOf`, path, DA, keys12 rule of its family |
| an Ear topic `zzfake-topic` (2 levels) | Ear path, `EAR_TIER` view, its Ear area, Ear level test section, search |
| a lick `zzfake-lick` | lick list, improv coverage minutes (never rank), XP rule `lick`, badge `L`, offer tier ceiling |
| a piece `zzfake-piece` (PD, 1890, level 3) | library shelf, Repertoire area at tier 3, `rightsCheck` ok, search; a copy dated 1931 is **refused** by `cr-complete` |
| a song, a head, a tune, a rep item, a lesson, a mini-lesson | their screens' lists, search, lesson gate |
| a runtime own score, a phrase, a custom drill, a teacher item | the same views after `addRuntime`; a teacher payload with no `courses` is quarantined, not thrown; a teacher score with no tier gets the estimate − δ |

Each assertion reads a view function, not a screen. "Zero other edits" holds by construction: the fake lives only in the fixture. The test fails if any view misses a fake.

---

## 4. Migration (staged, one content type per chunk)

All chunks start after SF **K2** merges (the one area map). Each chunk: brief with a 3 h hard stop (`agent-timebox`); `npx tsc -b` before every commit; related tests only; one full suite in C11 (`max-two-heavy-agents`). Each chunk **deletes** the old table once its readers move (no two layers), and lowers the guard ceilings.

| Chunk | Content | Work | Deletes | Depends | Est. | Done when |
|---|---|---|---|---|---|---|
| **C0** | skeleton + baselines | `content/descriptor.ts`, `registry.ts` (empty sources), `validateItem`; record **before any change** the view golden (every exercise id → area, tier, glyph, path order, level-test places, XP rule, badge families, offer edges) to `tests/fixtures/contentGolden/*.json`, the id list, the wiring ceilings; `cr-perf` budget | — | K2 | 2.5 h | baselines committed; tests green on an empty registry |
| **C1** | drill families: identity, area, glyph, style, course | `Generator` per family from `catalog()` / `guitarCatalog()` defaults; `areaView` replaces areaMap `families` lists; `pathView` glyphs | `FAMILY_GLYPH` (stepGlyphs:7), areaMap `families` arrays, `courseSections` leftovers | C0 | 3 h | `cr-complete` for families; area golden unchanged |
| **C2** | drill families: behaviour | `DrillBehaviour` fields; `behaviourView` | `TWELVE_KEY_FAMILIES`, `FIXED_KEY_LEVELS`, `CONTINUES_LEVELS` (keys12), `FAMILY_FACETS` (keyFacet:37), `OWN_PRESENTATION`, `READING_FAMILY`, `EAR_FAMILY` (channelPlan), `OPTION_COMFORT_FAMILIES`, `EXPLICIT_FAMILIES`, `KEYS_LATER`, `GUITAR_RANK` | C1 | 3 h | behaviour golden unchanged |
| **C3** | drill levels: tier and area moves | stated `tier` on levels from `TIER_OVERRIDE` / `APPENDIX_B` (generated once by a script, then hand-owned); `LEVEL_HOME` rows → level `areas`; `tierView` | `TIER_OVERRIDE`, `APPENDIX_B`, `LEVEL_HOME` (as tables) | C2 | 3 h | `contentTierOf` golden equal for every level id and option |
| **C4** | Ear topics and vocal levels | `TOPIC_GEN` entries become generators (`defineTopic({...})` keeps the call sites); `EAR_TIER`, `TOPIC_GLYPH`, `pathNames`, `topicGroups`, `stepMarks`, `units` rows move into the topic; `VOICE_TIER` into vocal levels | those tables | C3 | 3 h | Ear path, Ear tiers, voice tiers golden equal |
| **C5** | pieces and études | `LibraryMeta` → piece descriptor (fields map 1:1; `admit` stays the validator); `pieceFacts`, `techSpans`, `readWindows` keyed by the item; `TAG_FAMILY` / `ETUDE_FAMILIES` read through the family descriptor | `FULL_PIECE_EXCERPT` as a separate table (→ field), `repertoireArea` table | C1 | 2.5 h | library golden equal; `cr-complete` refuses a post-1930 fake |
| **C6** | level test | `levelTestView`; strands from `levelTest` links; stated `places` kept as overrides | strand family lists (the rung `places` stay as data until Q3) | C3 | 2.5 h | placement golden equal for the 3 fixed learners (CR §8.2 part 4) |
| **C7** | licks and phrases | lick type generator; `LICK_TIER` (the pending offer row) becomes the stated tier; `badgeLicks` reads `badgeView` | pending row in `offer/registry.ts` | C3 | 2 h | lick views golden; offer gate test green |
| **C8** | runtime content | describers (§2.7); `addRuntime`; teacher payload `v: 1` + quarantine | per-screen XP / area choices for runtime items | C5, C7 | 3 h | runtime fakes green in the golden |
| **C9** | songs, voice songs, heads, tunes, rep items | type generators; `rep:` / piece key grammar as `idGrammar` | — (payload tables stay as payload) | C5 | 2.5 h | rep and song golden equal |
| **C10** | lessons, mini-lessons, openers | lesson keys in descriptors; `openerView` | `UNIT_LESSON`, `DRILL_CONCEPT`, `ladderLessonKey` table part, opener `ref` rows (the opener text moves to the family's `text`) | C4 | 3 h | `lessonWiring.test.ts` green; course-change checklist run |
| **C11** | views switch-over and close | `xpView`, `badgeView`, `searchView`; ceilings file empty; `cr-no-tables` allow-list = probe results only; full suite once; `critical-screenshot-review` for the palette (he + en) | the rest | all | 3 h | `definition-of-done` |

**Order rationale.** Families first: they cost the most today (20–29 files) and the owner's next waves add families (SF §5 waves). Levels and Ear next: they carry the tier that rank and offers read. Pieces before runtime content, because runtime scores reuse the piece descriptor. Lessons last: lowest risk, lazy chunk.

**Lanes (max 3 in parallel):** A: C1 → C2 → C3 → C6. B: C4 → C10 (after C3). C: C5 → C7 (after C3) → C8 → C9. Then C11. Critical path ≈ C0 → C1 → C2 → C3 → C7 → C8 → C11 ≈ 19.5 h.

**Golden discipline.** Every chunk compares the view golden byte for byte. A diff is a bug, except where a chunk is *meant* to fix a fallback (an item that got the piano catch-all course or a `derived` tier because a table row was missing). Those diffs are listed in the chunk's handoff and shown to the owner.

---

## 5. How to add content (after C11)

The target is **one file per item or family**. Run `npx vitest run tests/contentRegistry.test.ts tests/contentGolden.test.ts` after any of these.

**A piece (or étude).**
1. Put the score in `src/content/library/<id>.musicxml`.
2. Add one `seed('<id>', {...})` row to the shelf file (`classicalLibrary.ts`, `guitarLibrary.ts` or a shelf module). Required: `level` with `levelSource`, `published` + `publishedBasis`, `composerDied`, `sourceUrl`, `sourceEdition`, `licence`, `technique`, `period`, `style`, `tempo` or `tempoMark`.
3. Done. Area (Repertoire), tier (= level), glyph, XP, badge `R`, search and the library shelf come from the piece generator. `cr-complete` refuses it if it is not US public domain.

**A lick.** Add one `L(...)` row to `licks.ts` (or its style file): id, context, level, name, chords, notes; optional swing, meter, style. Area (improv coverage), tier (= level, mapped by the lick rule), XP, badge `L`, keys and offers come from the lick generator.

**A lesson (mini-lesson or brief).** Add one `MiniLesson` to a `content/mini/*.ts` file. Set `lessonKey` on the family, topic or item it opens (one field in that item's file).

**A drill level in an existing family.** Add one `L(...)` / `LT(...)` row to the family's builder. State `tier` (with its basis) and `tempo`. If the level belongs to another area, state `areas`. Nothing else.

**A new drill family.** One file, `src/engine/drills/families/<id>.ts`:
```ts
export default defineFamily({
  id: 'k-newfam', course: 'keys', area: 'technique', glyph: 'scales', style: undefined,
  measure: { round: 'cold-takes', grade: 'notes', pass: 'cross-key', input: 'midi' },
  xp: 'take', badges: ['T', 'D'], levelTest: { strand: 'hands', probe: true },
  behaviour: { keys: 'twelve', presentation: 'notation', comfort: 'per-kind', pathOrder: 3 },
  text: { title: { en: '…', he: '…' }, lessonKey: 'k-newfam-1', openerRow: true },
  source: { kind: 'own' }, offer: { edges: 'order' },
  levels: [ /* rows with tier and tempo */ ],
});
```
Plus its generator code (`gen…` for new kinds) if the material is new. The family id must be added to the `FamilyId` union **only** because TypeScript needs it; C1 makes `FamilyId` derived from the family modules (`typeof FAMILIES[number]['id']`) so that edit goes away. A new kind that needs a new mini-lesson adds that lesson file too. The course-change checklist still runs (memory course-change-checklist): opener, unit openers, skill map, screenshots.

**An Ear item (topic level or topic).** A new level: add its name to the topic's `levels` and handle it in `gen`; state its `tier` in the same `defineTopic({...})`. A new topic: one file with `defineTopic({ id, title, skill, area, tier per level, glyph, levels, gen })`.

**A teacher or user item.** Nothing in code. The describer builds the descriptor at run time.

---

## 6. Cost after the build

| Add | Today | After |
|---|---|---|
| one piece | 2–6 files | **1 row + its score file** |
| one lick | 1 file (tier pending) | **1 row**, complete |
| one drill level | 2–6 | **1 row** |
| one Ear topic level | 4–7 | **1 file** (the topic) |
| one drill family | 20–29 | **1 file** (+ generator code if new material, + its mini-lesson) |
| one content type | ≈ 32 | **1 generator file + 1 payload type + its screen** (views need no edit) |

---

## 7. Red team (self-pass; holes closed in the text)

| Case | What could go wrong | Fix in this spec |
|---|---|---|
| **Missing fields** | A family ships with no tier: today it falls to `derived` silently; no glyph = default icon; no course = piano catch-all | Every field is required on the resolved item (`cr-complete`). A ruled field is marked and counted (`cr-ruled-report`). Only `tier` may be *ruled* by default rule; `areas`, `measure`, `source`, `courses`, `glyph` must be stated on the item or its generator (§2.2). Q2 asks whether a ruled tier may ship. |
| **Missing fields at run time** | A teacher payload without tier crashes a view | Runtime items are validated on receive; invalid = quarantined, shown once, never offered (§2.7). Golden asserts it. |
| **An item in two areas** | Double rank count; the plan and the rank disagree | One `rank: true` area per course (`cr-complete`); other areas take minutes only (`weight`). Same as SF rule 10 and `am2-alias-once`. An item in two **courses** (a jazz head in Ear and Keys) has one rank area per course; each course's level counts it once. |
| **Identical material in two items** | Two tempo memories, two passes | `material` keeps PL §5: the generated `COMFORT_ALIAS` block stays generated; `passUnion` stays the read-time union. The registry only exposes `material`; it does not merge storage. |
| **A teacher item** | A teacher's score has no level; or a teacher phrase is assigned with no tier at all | A teacher score follows REP-READING (teacher tier = verified; none = estimate − δ). A teacher phrase or drill gets its tier from the difficulty estimator (`basis: 'measured'`) and stays coverage until Q1 says otherwise. A payload missing a required field is quarantined (§2.7). |
| **A teacher item for a course the learner does not take** | It lands in a view with no course | `courses` is required; an item whose course the learner has not started is listed under the assignment only, never in another course's views. |
| **Offline user** | Registry needs the server; teacher items missing offline | The index is built from bundled code + device storage. Runtime describers read local storage. Teacher items already synced stay; new ones wait for sync. The lazy chunks (catalogue, mini-lessons) are cached by the service worker today. Nothing in the registry fetches. |
| **Course switch** | Views cache by course; a stale area list after the switch | Views are pure functions of `registry()` and the course argument; no per-course cache outside the registry's `ofCourse` index, which is course-keyed. `addRuntime` rebuilds only its type. |
| **Mode switch** (upright, organ; CR) | An item for bass shows on upright | `instruments` is typed by CR `InstrumentId`; the mode filter is CR's (`modes`), read by the views. No new rule here. |
| **i18n text** | New keys scheme breaks the extractor; run-time user titles get translated | No new key scheme: inline `{en, he}` (§2.8). User and teacher titles render with `translate="no"`. A fake item's English title must appear in `i18n/source.json` after `i18n-extract` (C11 check). Hebrew is required on every stated `T2` (`cr-complete`); other locales fall back to English as today. |
| **Ids collide across types** | `lick:` id parsed as a drill item | `cr-ids-unique` + per-type `idGrammar`, probed with CR's golden id set. |
| **Retired content** | Removing a family breaks stored progress | Items are never removed; `retired: true` keeps `parse()` working (`cr-ids-stable`). |
| **Load time** | The registry forces the 1 s catalogue and the 2.8 MB lesson chunk at boot | The index holds no payload; built lazily; `cr-perf` budget (§2.8). |
| **Test fakes leak into the app** | A fake family in production | Fakes live only in `tests/fixtures`; the app instance is built from `SOURCES` only; `withRegistry` is exported from a test-only module (`content/testing.ts`, excluded from the bundle by a guard test). |
| **Unverified theory** | A new family enters offers before the owner verifies it | `verified` field; `verified: false` is in no view (`cr-verified`), matching `verifiedContent.ts` and memory only-verified-theory. |
| **Level test changes by accident** | Tier-derived places replace hand places silently | Hand places stay as stated overrides until Q3; C6 golden pins them. |
| **Two layers** | Old tables left next to views | Each chunk deletes its tables; `cr-no-wiring` ceilings must reach zero in C11; `cr-no-tables` AST check. |

---

## 8. Questions for the owner (product choices only)

Own and teacher **scores** are not asked here: SPEC-REPERTOIRE-READING already decided them (they count at the measured estimate, discounted until a teacher sets the level).

**Q1. Do your own phrases and drills count toward the level?**
This covers phrase-studio phrases, own drills from the drill creator, and the same things when a teacher assigns them. Today they count for minutes, XP, streak and badges, but not the level, the same as licks.
- (a) Keep as today.
- (b) Count toward the level of their area, at the difficulty the app measures, discounted like an uploaded score.
**Recommendation: (a).** You choose these yourself, and nobody has checked how hard they are. Letting them raise the level would let the level reflect what you picked, not what you can play. Scores are different: they are whole pieces, and the measured estimate works on them.

**Q2. Can new content ship to learners with a guessed level?**
A guessed level is one the app works out from tempo or path difficulty when no syllabus states it. Some levels already ship this way today (marked "derived" in `contentTier.ts`). C0 counts them exactly.
- (a) Yes, marked as guessed, with a list you review each week.
- (b) No: a new item needs a stated level from a syllabus or from you.
**Recommendation: (a)** for drill levels and Ear levels; **(b)** for pieces, which already need a stated level. Blocking every guess would stall the content waves. The weekly list keeps the guesses visible.

**Q3. Level test: where does a new family start you?**
- (a) Automatically, from its levels' tier: a clean step at tier t starts you after every tier-t level of each family in that section.
- (b) You or I hand-set the start for each family, as today.
**Recommendation: (a)** for new families, and keep today's hand-set starts as they are. New families then join the test with no extra work, and today's test results do not change.

**Q4. Teacher-made phrases and drills: who picks the area?**
A teacher's score has its area already (Repertoire). A teacher phrase or drill could train technique, comping or lines.
- (a) The app picks it from the material (a line = improv; a voicing pattern = comping; a scale pattern = technique).
- (b) The teacher picks it from a short list when assigning, with the app's guess filled in.
**Recommendation: (b).** The teacher knows what the exercise is for. Filling in the app's guess keeps it to one tap.

**Q5. Should search find everything?**
Today the search finds screens, Ear topics, songbook songs, lessons and terms. It does not find pieces, licks or drill families.
- (a) Find everything in the registry.
- (b) Keep it as today.
**Recommendation: (a).** It comes almost free from the registry, and finding a piece by name is the most common search.

---

## 9. Amendments to other specs (applied when built)

- **SPEC-SKILLS-FIX §2:** `AREA_MAP[c][i].families` and `LEVEL_HOME` become views of the content registry after C1/C3; `areaMap.ts` keeps `AreaDef` without `families`. `am2-every-family` reads the registry.
- **SPEC-SKILL-MAP §4.1:** `contentTierOf` keeps its API and lookup meaning; its tables move into stated `tier` fields (C3, C4).
- **SPEC-COURSE-REGISTRY:** `familyIds` / `familyPrefixes` stay CR's; a family descriptor's `courses[0]` must equal `familyOwner(id)` (test `cr-owner-agree`).
- **SPEC-LEVEL-TEST §3:** strands read `levelTestView`; places as §2.6 and Q3.
- **SPEC-BADGES:** family literals in definitions read `badgeView`.
- **SPEC-PRACTICE-LOOP §5:** unchanged; `material` exposes `matKey` / alias only.
- **SPEC-PROGRESS-MODEL §15:** `LICK_TIER` (pending) is the lick's stated tier (C7).
- **docs/SPECS-INDEX.md:** a row for this spec (added with this file).
