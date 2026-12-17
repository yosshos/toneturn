# SPEC — The standards library: one verified chord-only record per tune, an 80-record canon, keys by level, a verification pipeline, three Roles per tune, every Role in every open key, the jazz Repertoire rank, key freshness (v1.8, 2026-12-17)

Doc status: draft — v1.10 (owner 2026-12-18): **the external grade is guarded** (§1.4): it may lift a tune more than 2 levels above max(harmony, melody) only when two or more of the three counted lists have the tune, else it is capped at max(harmony, melody) + 2 (Misty, Star Dust, Confirmation and My Funny Valentine come down); v1.9 (owner 2026-12-17): **a tune's level is the highest of three axes** (§1.4): the harmony level `tuneLevelOf`, the melody level of its linked PD melody on the piece scale (D = 700 + 90 L) measured at a moderate reference tempo (the target tempo of the tune's harmony level, `referenceBpm`, one definition in `level.ts`; chords-only tunes have harmony only), and an external grade, the lowest grade at which a counted ABRSM or LCM jazz list has the tune, where that is higher (`externalGrades.ts`; grade N = level N); `levelBasis` is `rule` / `melody` / `external` / `owner` with a `levelNote`; sim S6 compares the level with the max-of-axes score it is built from; stored levels brought to the current rule, easy PD melody tunes from the Creole Jazz Band book, melody D read against the signature the melody itself carries (`signatureOf`), Oh, Lady Be Good! added after the S6 re-test (0.82); v1.8 (owner 2026-12-17): **key freshness**, a general `TunesTrack` rule (§14.14) that closes §13.2 item 3: no tune is ever required in more than one key; a tune counts toward Repertoire · standards at level L in one key K, when every Role open at L is clean in K at L's target tempo (§13.6), and only when K is fresh: unused by the tunes already counted, else the least-used, widened to ≥ 3 keys; counted tunes keep their count; other keys raise the Role cards and badges only; one Solo-piano take with an improvised right hand also fills the Improvise Role in its key (one take id, each area credited once from its own component, the improvisation side of §14.4 only, §13.5); the card grid marks the keys that count now and the keys used by counted tunes; **2 tunes per level** (owner decided 2026-12-17; a `TunesTrack` parameter `tunesPerLevel` n = 2, the dependent rules written in n): one Solo melody tune and one Solo improvisation tune, ≥ 1 of the 2 at its own level ≥ L, the 2 of different classes from L2 and different feels from L4, all 3 classes over any 2 consecutive levels, one Solo sub-area per tune; content target per level 2–3 PD-melody + 2–3 chords-only tunes; the load: 5 takes a level with the melody slot open (§14.14.4); **key choice on the tune page** (§14.15): the keys that count highlighted, used keys marked, a suggested counting key pre-selected, a non-counting key allowed with one line and a one-tap switch, one function `freshKeys` for the page and the rank; Q7; tests S-R11–S-R14, sim S7, R10, R12, R14 rewritten; mockup v1.8; v1.7 (owner 2026-12-17): every Role is played in the keys open at the level for its Role (Comp and Improvise `K_I`, Solo piano `K_H`; a minor tune's Role is not required at a level whose list holds no minor key, §13.3, Q6); how many of those keys a Role level needs was left open (§13.2 item 3; closed in v1.8 by key freshness); each Role card shows its keys as the Drills screen's key tiles plus a per-key list (variant, level, top tempo), §3.5 now points to it; §13.5's stale reharm line replaced by SOLO v0.6 (Harmonize a given melody is a Solo sub-area; a reharmonised Solo-role take credits it like any Solo-role take); §14.3 at least 2 of a level's 3 tunes have their own level ≥ L (a simpler tune may fill the melody slot at L's full demands); §14.12 the Solo-role takes of a level's tunes cover ≥ 2 open Solo sub-areas, the LH pattern suggested from the weakest open one; §14.13 a tune below the learner's level: what the page says, Play at Level L (default) or Practise at Level T, what each take counts for (tests S-R8–S-R10, R10–R14); mockup `docs/mock-jazz-tune-card.html`; v1.6 (SPEC-SOLO-PIANO v0.6 §10, owner 2026-12-16): §13.5 and §14.4 note that a Solo-piano Role take credits the Solo sub-areas its LH pattern and RH content touch (Bass, LH harmony, Chord melody, Harmonize), by component; v1.5, owner decisions 2026-12-15 (§14): the Repertoire · `standards` sub-area (jazz track, O scope) as a general tunes-repertoire engine; level L = 3 tunes with chip ≥ L; both directions in the Solo piano Role only (≥ 1 PD-melody take, ≥ 1 improvised take; the Improvise Role fills neither); variety by the existing character condition (classes from L2, feels from L4); from memory at L8; pass rule unchanged; PD melodies allowed for verified US-PD records (≤ 1930, ≤ 1931 from 2027-01-01) with a per-tune verification line, T5 → T5′; a within-level difficulty order on the piece scale; the gap list; v1.4, owner decisions 2026-12-15 (pass-rule change by owner decision): a jazz tune has three Roles (Comp, Improvise, Solo piano, §13), each with its own card (highest clean level in the role, capped by the area level, and the top clean tempo), a target tempo per feel and level with a per-tune override, the tune chip = the lowest level among the open roles, which is what counts for Repertoire · standards; §12 item 2 replaced by §13 and Q5 answered (a comping chorus alone never marks a tune); v1.3, owner definitions 2026-12-15 (SPEC-SOLO-PIANO v0.4): §12 item 2 reads "the melody over the player's own left hand" (a Solo realisation), the lead-sheet take credits Solo and Repertoire, a written arrangement is Repertoire only, Q5 open; v1.2, owner 2026-12-15: §12 jazz repertoire as a Repertoire sub-area by style; v1.1, owner answered 2026-12-14: Q1–Q3 accepted; Q4 and §3 replaced by the owner's key rule (§3.0); v1 for owner review (red-team round 1 applied, §11): the `StandardRecord` schema (chords only), the canon from 7 cited lists (80 records: 54 missing, 6 partial, 20 present), keys by level, the verification pipeline modelled on the classical library, the build order, tests and sims; 4 owner questions open (2026-12-14)

**Reads with:** `AUDIT-CHART-PLAYER-STANDARDS-2026-12-14.md` parts B and C (the facts this spec builds on); `RESEARCH-BLUES-FORMS-2026-12-14.md` (blues variants); SPEC-CONTENT-REGISTRY v1 (the `tune` content type, the `verified` gate); SPEC-PRACTICE-BY-SUBAREA v2.1 (By key §3, key sets §4); SPEC-PROGRESS-MODEL v12.18 (§15, the one offer gate); SPEC-CHART-PLAYER (being written in parallel: it owns the one `HarmonicVariant` ladder, and this spec only references it).

**Owner decisions this spec obeys:** [[standards-chords-only]] (2026-12-14: chord charts only, one uniform schema; **amended 2026-12-15, §14.8**: a verified US-PD record may link its period-sheet melody); [[jazz-standards-levels]] (standards persist across levels; "learned" per level; transposing a standard is required, shown as "X of Y keys"; extra keys count); [[all-12-keys]]; [[classical-library]] (the same investment and rigour); [[us-copyright-law]] (2026-11-27: chord progressions are not copyrightable; protected melodies are never served); [[only-verified-theory]]; [[pass-rule-freeze]]; [[no-two-layers]]; [[content-registry]]; [[lead-rotation-rule]]; [[no-discouraging-zeros]]; [[course-priority-order]] (piano first).

---

## 0. Summary

- **One record per tune** (`StandardRecord`, §1). It holds the title, composers, year, form, original key, feel, tempo range, level, the base skeleton and the drills the tune feeds. **It has no melody field**, except the PD link of §14.8 (v1.5): a verified US-PD tune may link its period-sheet melody; T5′ guards it.
- **Only the base skeleton is verified.** It holds the changes that two independent sources agree on, and both sources are recorded. Richer versions (substitutions, reharmonisation, extensions) come from the one `HarmonicVariant` ladder in SPEC-CHART-PLAYER. They are not stored here.
- **The canon has 80 records** (§2), built mechanically from 7 cited lists:
  - 69 tunes appear in at least 3 of the 7 lists;
  - 7 more tunes are already in the app;
  - 4 are blues forms.

  Against the app's 45 entries, 20 are present, 6 are partial and 54 are missing.
- **Keys** (§3): a tune is learned first in its original key. It then moves to the keys open at the learner's level in the sub-area being practised (`K_I` or `K_H` in `src/engine/practice/keySets.ts`). The order is nearest key first. Keys beyond the set count as extra. By key and the daily workout draw standards through the one offer gate. **v1.7 (owner 2026-12-17):** each Role card shows the keys open at the level for its Role and what was played in each (§13.2 item 3). **v1.8 (owner 2026-12-17): key freshness (§14.14).** No tune is ever required in more than one key. A tune counts for the rank at L in one key, all its open Roles clean there, and only in a key fresh for the learner (not yet used by a counted tune, else the least used); other keys are free practice.
- **Pipeline** (§4): chart text through the one parser (`parseChart`), two-family source verification, a guard test per record, and a content audit.
- **Build order** (§5): schema and migration, then the 6 partial charts, then a re-check of the present charts, then the missing tunes level by level.
- **Changes nothing frozen.** There is no new pass rule, threshold or XP rule. A take on a standard is credited by the existing item ids and pass rules. Those ids are piano `chart~std:<id>~<voicing>~<rhythm>~comp`, bass `b-std:<id><sk>:<k>` / `b-walk:std:<id><sk>`, and Repertoire `rep:` with `std`; the key lives on the `AxisPass` record (`practice/keyState.ts`). Standards never add required keys for promotion (§3.1).

---

## 1. The `StandardRecord` schema

### 1.1 Fields

New file `src/content/standards/schema.ts` (types only). The records live in `src/content/standards/*.ts`, one file per level band. The record is the payload of the content registry's `tune` type (SPEC-CONTENT-REGISTRY §2.4).

```ts
export interface StandardRecord {
  id: string;                       // stable; the existing 45 ids are kept ('autumn', 'blues-f' …)
  kind: 'tune' | 'form';            // 'form' = a generic form (basic blues, jazz blues …), no single title
  title: Bi;                        // en + he; the English title goes in <bdi> on screen
  aliases?: string[];               // other titles on the same changes ('Impressions' on so-what); listening links only
  composers: string[];              // as credited on the first publication (Latin)
  year: number;                     // first publication or copyright year
  yearBasis: string;                // what `year` rests on ("jazzstandards.com page", "Library of Congress Catalog of Copyright Entries")
  form: FormSpec;                   // §1.2
  meter: 3 | 4;                     // beats per bar given to parseChart; style 'waltz' ⇔ meter 3 (chartBacking forces 3 for waltz; T3). 6/8 and 6/4 are not supported in v1 (§5 B6a)
  home: { key: number; minor: boolean; homeBasis: HomeBasis; centres?: HomeCentre[]; homeNote?: string; homeUnsettled?: true }; // the home key by the home rule below (never the first chord); replaces stdKey.STANDARD_HOME
  feel: 'swing' | 'ballad' | 'bossa' | 'latin' | 'waltz' | 'modal' | 'funk' | 'calypso' | 'bebop' | 'rock' | 'pop'; // the label shown
  style: ChartStyle;                // what the engine plays (charts.ts: swing|pop|rock|bossa|ballad|waltz); `isStraightStd`, backing and rotation read it
  bpm: number;                      // the default practice tempo, inside `tempo`
  tempo: { lo: number; hi: number; basis: string }; // a usual performance range (bpm), from the cited recordings
  level: number;                    // 0–8, the BASE skeleton's harmonic and form difficulty (§1.4); beyond L8 is reached through the variant ladder, never by a base
  levelBasis: 'rule' | 'melody' | 'external' | 'owner'; // §1.4 (v1.9): which axis sets `level` = max(harmony, melody, external); 'owner' = an owner decision; `levelNote` explains melody / external / owner
  levelNote?: string;
  sections: Section[];              // the base skeleton, §1.3
  busyBars?: number[];              // bars with > 2 chords that both sources print (T5)
  viewOf?: string;                  // a view record (rhythm-a, rhythm-bridge, giant-slow): same base as the parent, own `order` slice or `bpm`; no sources of its own
  order: string[];                  // the form as section labels, e.g. ['A1', 'A2', 'B', 'A2']
  variants?: SourceVariant[];       // §1.3: core chords on which the sources disagree; data only, never served as base
  sources: SourceRef[];             // ≥ 2, from 2 families, when status = 'verified' (§4.2)
  status: 'verified' | 'one-source' | 'conflict' | 'legacy';  // only 'verified' is offered once migration ends (§4.5)
  verifiedBy?: string;              // the agent run or person that compared the sources
  verifiedOn?: string;              // ISO date
  feeds: DrillLink[];               // §1.5
  listen: string;                   // references.ts id (recordings and the "Practise in X" key); every tune has one
}

export interface FormSpec {
  name: 'AABA' | "AABA'" | 'AABC' | 'ABAC' | "ABAB'" | 'ABA' | 'AAB' | 'AB' | 'ABCD' | 'through' | 'blues' | 'rhythm' | 'other';
  bars: number;                     // the sum of the sections in `order`
  blues?: BluesVariant;             // when name = 'blues': the row in RESEARCH-BLUES-FORMS
  note?: string;                    // 'A of 14 bars' (Alone Together), 'last A extended to 12' …
}
export type BluesVariant = 'basic' | 'quick' | 'jazz' | 'jazz-slow' | 'minor' | 'bird' | 'other';

export interface Section { label: string; text: string } // `text` = chart text in the one parser's grammar, written in `home`
export interface SourceVariant { bars: [number, number]; base: string; alt: string; sources: string[] } // e.g. Autumn Leaves bars 27–28
export interface SourceRef { family: SourceFamily; cite: string; url?: string; checked: string /* ISO date */; agrees: 'all' | 'base' }
export type SourceFamily = 'period-sheet' | 'composer-sheet' | 'fake-book' | 'recording-analysis' | 'community-chart';
export interface DrillLink { area: string; use: string }  // { area: 'comping', use: 'chartDrills' } …
```

**No melody, except a verified PD link (v1.5, §14.8).** The interface has no `notes`, `head`, `lyrics` or `pitches` field, and `melody` only as the PD link of §14.8. The guard (§6.1 T5) does three things:
- it fails if any record object carries one of those keys at any depth (recursive), and if `schema.ts` declares any of them;
- it fails if any bar of the base holds more than `MAX_CHORDS_PER_BAR` (2) chord events, except the bars listed in `busyBars` with both sources. `parseChord` accepts a bare letter as a major triad, so `C D E G` would otherwise smuggle a melody in as "chords";
- it fails if a run of 4 or more consecutive chord events are all plain triads a step apart. This is the test the owner asked for on 2026-12-14. Melody skills live on the PD folk tunes ([[standards-chords-only]]); they are outside this spec.

**Home rule (owner 2026-12-17; one rule for every tune):** `home` is the key of the form's final resolution (the last chord of the published form, or the tonic its closing dominant resolves into); when the form loops and ends on a dominant, the key of bar 1's resolution target; never the key of the first chord. `homeBasis` records how it was read and from which source. A tune with no single tonic (or whose home differs from its final chord) carries `centres` and a `homeNote`; one whose sources leave the home open carries `homeUnsettled` and is not counted for key freshness (§14.14). `scripts/standards-check.ts` fails any record that breaks this; key counting is `home` + the take's interval (`countedKey`).

### 1.2 Form names

- **AABA, AABA', AABC, ABAC, ABAB', ABA, AAB, AB, ABCD** are the usual lead-sheet section letters. Bar counts are free: Alone Together has an A of 14 bars, and My Funny Valentine has a final A of 12. `note` records each irregularity.
- **blues** forms name their variant from `RESEARCH-BLUES-FORMS-2026-12-14.md`:
  - row 1 is `basic`; row 2 is `quick`;
  - row 3 is `jazz`; row 3b is `jazz-slow`;
  - row 4 is `minor`; row 5 is `bird`.

  A blues head on the plain changes of one variant (Blue Monk, Billie's Bounce, Mr. P.C.) is its own record. Its sections must equal that variant's skeleton in its key, or differ only in bars the sources agree on. The test checks this (§6.1 T8).
- **rhythm** is I Got Rhythm's AABA: 32 bars, with the bridge as a cycle of dominants from III7.

### 1.3 The base skeleton

The base is **plain**. It holds the changes both sources agree on, written once per section and then ordered:
- passing chords, turnaround choices and extensions that only one source has stay out of the base;
- where two sources disagree on a **core** chord (one that changes the function in the bar), the base takes the one the period or composer sheet gives (else the majority of 3), and the other goes to `variants[]`.

The existing Autumn Leaves chart is the model case. Its bars 27–28 read `Gm7 Gb7 | Fm7 E7`, a chromatic chain of the kind the variant ladder generates. The re-check (§5 B3) decides whether the base reads that or the plainer `Gm7 C7 | Fm7 Bb7` (audit B5 item 2 names this spot), and moves the other reading to `variants[]`.

Extensions in the base go no further than the 7th chord the sources print (`m7`, `7`, `maj7`, `m7b5`, `dim7`, `6`). Altered tensions (`7b9`, `7#5`) stay only where both sources print them. Everything richer is the variant ladder's job (audit C, consequence 1).

### 1.4 Level: the base skeleton's difficulty

`level` is the tune's **content tier**. It is the lowest level, in the sub-area practised (comping, lines, left hand), at which the one offer gate (PM §15 `canOffer`) offers the tune. It is not a promotion rule, and the level ladder for how a tune must be played at each level stays in [[jazz-standards-levels]]. It is computed from the base by `tuneLevelOf(record)` in `src/engine/standardsLib/level.ts`. It reuses `rotation.ts` `keyAreas` (one key centre per chord, null where there is no cadence) and `classifyForm` (blues / minor-blues / modal / functional / other). **New code** groups the centres into runs, counts them, and measures each move's distance (half step, tritone, closely related = one accidental apart or relative). A chart whose centres are all null falls to the modal rows (L1) or, if functional, to L2. A blues counts as row 2 only when it is plain (variant rows 1, 3, 3b, 4, no extra substitutions); Footprints' altered bars send it through the key-centre rows. The first row that matches gives the level:

| Level | Rule on the base skeleton | Examples |
|---|---|---|
| 8 | a key cycle by major thirds as the core (Coltrane changes) | Giant Steps |
| 7 | ≥ 4 key centres, at least one a half step or tritone away, **and** usual tempo ≥ 200 bpm or a minor home with ≥ 5 accidentals | Cherokee, 'Round Midnight |
| 6 | ≥ 4 key centres with a remote (half-step or tritone) move, any tempo | Body and Soul, Joy Spring |
| 5 | ≥ 3 key centres including one not closely related to home, or minor ii–V chains through ≥ 2 keys | All the Things You Are, Stella, Yesterdays |
| 4 | 2–3 key centres with a modulating bridge (rhythm changes included), or a minor-home AABA with ii–Vs into the relative major | I Got Rhythm, Green Dolphin, Solar |
| 3 | one key centre with secondary dominants or ii–V chains, 32-bar song form; 3/4 blues | Satin Doll, All of Me, Sweet Georgia Brown |
| 2 | one key or a relative pair with diatonic ii–V–I; jazz or minor blues; a modal tune of ≤ 4 chords with a moving bass | Autumn Leaves, Summertime, Blue Monk |
| 1 | ≤ 4 chords with ≥ 2 bars per chord on average (modal vamps) | So What, Cantaloupe Island |
| 0 | the basic 12-bar blues (three chords) | basic blues |

- **v1.9: the level is the highest of three axes (owner 2026-12-17).** The table above gives the *harmony* level. The tune's `level` is `max(harmony, melody, external)` (`libraryLevelOf`, `level.ts`). *Melody:* for a tune with a linked PD melody, `levelOfD(melodyD)` on the piece scale (D = 700 + 90 L, as `estimateLevel`), rounded and clamped to 0–8, with the melody measured at `referenceBpm` = the target tempo of the tune's harmony level (§13.4), not at the fast target of the level the melody itself may lift the tune to, because tempo is its own axis; a chords-only tune has no melody axis. *External:* a syllabus lists a tune at a grade for that grade's performance demands, and the same tune often stands at several grades (Autumn Leaves LCM 2 and 8; Fly Me to the Moon ABRSM 3 and 7), so the external level is the **lowest** grade at which any counted syllabus lists it, the grade where the tune is first expected (`src/content/standards/externalGrades.ts`; counted: ABRSM Jazz Piano grades 1–5 and the Jazz Performance Grades 6–8 from 2026, LCM jazz piano grades 1–8; never the LCM step grades, classical or popular syllabi, a rhythm-section vamp exercise or an own tune on the changes); it is adopted only when higher than the harmony and melody levels, so the external axis can only raise a level. A record carries `levelBasis` (`rule` when the harmony row decides or ties, `melody` when the melody level is strictly above the harmony level, `external` when the grade is strictly above both, `owner` for a recorded owner decision) and a `levelNote` for the last three; test T7 recomputes the level and the basis for every record. The stage-ladder check below reads the *harmony* level (a stage is an improvisation over the changes; a melody or an exam grade lifts the tune, not its changes). **Sim S6** is no longer harmonic-only: it compares the level with the max-of-axes score it is built from, `max(D_harm, D_mel, 700 + 90 × grade)` with both D at the reference tempo, by Spearman over the orderable records, with the same floor of 0.7 (today 0.84); the within-level order of §14.9 is unchanged.
- **v1.10: the external guard (owner 2026-12-18).** A grade is one syllabus's judgement of a performance, so one list alone does not lift a tune far above what its changes and its melody ask. The external level of a tune is its grade (the lowest grade at which a counted list has it, per list the lowest grade, `ExternalGrade.lists`), but never more than 2 above `max(harmony, melody)` unless two or more of the three counted lists (ABRSM Jazz Piano 1–5, ABRSM Jazz Performance 6–8, LCM Jazz Piano) have the tune; a tune on one list is capped at `max(harmony, melody) + 2` (`guardedExternalGrade`, `level.ts`; the same guarded grade enters the S6 score). The cap only lowers what v1.9 would give: the harmony and melody axes are unchanged, the basis stays `external` while the capped grade is still above both, and the `levelNote` says that the grade was capped. Levels that changed: Misty 8 to 6, Star Dust 7 to 6, Confirmation 8 to 7, My Funny Valentine 5 to 4; S6 0.81. Test T7.
- **Status of the table: [I], a guess**, built from the stage-ladder rungs (`src/engine/improv/stageLadder.ts`). Calibration:
  1. the sim in §6.2 S2 checks that the levels rise with a feature score;
  2. the per-level counts in §2.3 must leave every level from L1 to L8 with at least 2 tunes;
  3. the owner's calibration accounts' first months on standards (no tuning before real data, [[pass-rule-freeze]]).
- **The stage-ladder check:** a tune's level must not exceed the level of any improvisation stage that names it. Tune Up is L4 and is used at stage 6a; ATTYA is L5 and is used at 7b; Giant Steps is L8 and is used at stage 8. All hold today; test T7.
- **Beyond Level 8** is never a base level. A tune is played beyond L8 through the variant ladder (T5 Coltrane subs, density) and tempo records (SPEC-BEYOND-L8).

### 1.5 The drills a tune feeds (`feeds`)

The list is derived by grep at migration, and the test keeps it true. Every consumer reads the record through one accessor, `standardById(id)`. The consumers today (audit B1 "Used by"):
- piano: chart drills (`chartDrills`, `realChartDrills`), the improvisation stage ladder, scale rotation, Harris lines, solo piano / left hand, key moves, chart analysis, the advanced games;
- bass: the bass levels (`bass.ts`, `bassBand`, `bassNiche*`);
- guitar: `guitarJazz`, `guitarTop`;
- Repertoire (`repertoire.ts` `rep:` items, the `std` grammar).

A new record feeds the generic consumers (chart drills, comping, lines, bass walking, guitar comping) with no other edit. That is the content-registry rule ([[content-registry]]); test T9.

---

## 2. The canon

### 2.1 The lists (sources actually read on 2026-12-14)

| Code | List | Kind | Read |
|---|---|---|---|
| JS | jazzstandards.com, ranks 1–100 (appearances on issued jazz CDs), https://www.jazzstandards.com/compositions/index.htm | popularity (recordings) | yes, 1–100 |
| JF | JazzFuel, "50 essential jazz standards", https://jazzfuel.com/essential-jazz-standards/ | teaching | yes |
| WP | William Paterson University, Jazz Studies repertoire list, https://wpunj.edu/cohss/departments/music/assets/wp_jazz_rep_list_master.pdf | college required list | yes (freshman bold lost in extraction) |
| UV | University of Vermont, Required Tunes List (rev. 2009), https://www.uvm.edu/d10-files/documents/2024-08/Required_Jazz_Tunes.pdf | college required list | yes |
| AE | Aebersold Play-A-Long Vols. 34, 54, 70 contents (retailer listings: https://www.long-mcquade.com/27823/ , /27842/ , /28417/) | teaching (play-along) | yes; Vols. 1–3 not reachable; Vol. 24 is key exercises, not tunes |
| SR | standardrepertoire.com "Top 25" (2,038 calls at London sessions since 2019), https://standardrepertoire.com/pages/the-top-25-jazz-standards.html | popularity (sessions) | yes |
| IV | Ethan Iverson, "Core Repertoire pt. 2: Standards" with Tom Lord counts (2022), https://iverson.substack.com/p/tt-457-core-repertoire-pt-2-standards | popularity (recordings) | top 30 by count used |

**iReal Pro:** no official popularity list exists. The forum playlists are user-made (one was opened and found to be mostly pop), so none is used. The Tom Lord page named in the audit (umsl.edu) returns 404; IV carries the same database's counts. The Berklee required list was not reachable; WP and UV are the college lists. The tally script lives only in the session scratchpad; the counts are reproduced in the table below, so the table is the record.

**Independence.** JS and IV both count recordings, so they are partly dependent. The canon rule below needs **≥ 3 lists, at least one of them a teaching or college list** (JF, WP, UV, AE). Every tune in §2.2 meets this.

### 2.2 The canon table

Lists = how many of the 7 name the tune. App = the app's status against its 45 entries:
- **P** present (the full form);
- **½** partial;
- **M** missing.

Year, composers, form and original key are catalogue facts **[memory]**. Every one is confirmed or corrected in its record at verification (§4.2 step 2), as `CLASSICAL-CATALOGUE` did with [checked]/[memory]. Years marked (js) are from the jazzstandards.com pages cited in the audit (B3).

**Forms (4)**

| # | Record | Form | Home | Feel | Lv | App |
|---|---|---|---|---|---|---|
| F1 | Basic 12-bar blues (`blues-basic`) | blues basic | G | swing/rock | 0 | P |
| F2 | Jazz blues (`blues-f`; `blues-bb` becomes a retired alias id) | blues jazz | F | swing | 2 | P |
| F3 | Minor blues (`minor-blues`) | blues minor | Cm | swing | 2 | P |
| F4 | Blues waltz (`blues-waltz`; AE 70 "3/4 Blues") | blues other, 3/4 (quick change, no bar-4 ii–V, no ♯iv dim: verification sets row 3 or 3b) | F | waltz | 3 | P |

**Tunes in ≥ 3 lists (69), by list count then JS rank**

| # | Tune | Composer(s) | Year | Form | Home | Feel | Lists | Lv | App |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Autumn Leaves | Kosma | 1945 | AABC 32 | Gm | swing | 7 | 2 | P |
| 2 | On Green Dolphin Street | Kaper | 1947 (js) | ABAC 32 | Eb | latin/swing | 7 | 4 | M |
| 3 | Summertime | Gershwin | 1935 (js) | AB 16 | Am | swing | 6 | 2 | M |
| 4 | Body and Soul | Green | 1930 (js) | AABA 32 | Db | ballad | 5 | 6 | M |
| 5 | All the Things You Are | Kern | 1939 | AABA' 36 | Ab | swing | 5 | 5 | P |
| 6 | What Is This Thing Called Love? | Porter | 1929 (js) | AABA 32 | C (minor ii–Vs; audit B3 says Em: to verify) | swing | 5 | 4 | M |
| 7 | Stella by Starlight | Young | 1944 | ABCD 32 | Bb | swing | 5 | 5 | P |
| 8 | How High the Moon | Lewis | 1940 (js) | ABAC 32 | G | swing | 5 | 4 | M |
| 9 | Take the "A" Train | Strayhorn | 1939 (written; publication year to verify) | AABA 32 | C | swing | 5 | 3 | P |
| 10 | Night and Day | Porter | 1932 | 48, irregular (to verify) | Eb | swing/latin | 5 | 4 | M |
| 11 | Cherokee | Noble | 1938 | AABA 64 | Bb | fast swing | 5 | 7 | M |
| 12 | There Will Never Be Another You | Warren | 1942 | ABAC 32 | Eb | swing | 5 | 3 | ½ (first 16) |
| 13 | Satin Doll | Ellington, Strayhorn | 1953 | AABA 32 | C | swing | 5 | 3 | P |
| 14 | There Is No Greater Love | Jones | 1936 | AABA 32 | Bb | swing | 5 | 3 | M |
| 15 | On the Sunny Side of the Street | McHugh | 1930 | AABA 32 | C | swing | 5 | 3 | M |
| 16 | Misty | Garner | 1954 | AABA 32 | Eb | ballad | 5 | 3 | ½ (A only) |
| 17 | It Could Happen to You | Van Heusen | 1944 | ABAC 32 | Eb | swing | 5 | 4 | M |
| 18 | All of Me | Simons, Marks | 1931 | ABAC 32 | C | swing | 5 | 3 | M |
| 19 | Just Friends | Klenner | 1931 | ABAC 32 | G | swing | 5 | 3 | M |
| 20 | 'Round Midnight | Monk | 1944 | AABA 32 | Ebm | ballad | 4 | 7 | M |
| 21 | My Funny Valentine | Rodgers | 1937 | AABA' 36 | Cm | ballad | 4 | 4 | ½ (A only) |
| 22 | Lover Man | Davis, Ramirez, Sherman | 1941 | AABA 32 | Dm | ballad | 4 | 5 | M |
| 23 | Sweet Georgia Brown | Bernie, Pinkard | 1925 | ABAC 32 | F | swing | 4 | 3 | M |
| 24 | In a Sentimental Mood | Ellington | 1935 | AABA 32 | Dm | ballad | 4 | 4 | M |
| 25 | A Night in Tunisia | Gillespie | 1942 | AABA 32 | Dm | latin/swing | 4 | 4 | M |
| 26 | You Don't Know What Love Is | de Paul | 1941 | AABA 32 | Fm | ballad | 4 | 5 | M |
| 27 | I Got Rhythm (rhythm changes) | Gershwin | 1930 | rhythm 32 | Bb | swing | 4 | 4 | P |
| 28 | Blue Bossa | Dorham | 1963 | 16 | Cm | bossa | 4 | 3 | P |
| 29 | The Girl from Ipanema | Jobim | 1962 | AABA 40 | F | bossa | 4 | 4 | P |
| 30 | All Blues | Davis | 1959 | blues other, 6/8 (needs B6a meter) | G | modal waltz | 4 | 2 | M |
| 31 | Softly, as in a Morning Sunrise | Romberg | 1928 | AABA 32 | Cm | swing | 4 | 4 | M |
| 32 | Solar | Davis (credited) | 1954 | 12 | Cm | swing | 4 | 4 | P |
| 33 | Recorda-Me | Henderson | 1963 | AB (to verify) | Am | bossa | 4 | 4 | M |
| 34 | Four | Vinson (credited to Davis) | 1954 | ABAC 32 | Eb | swing | 4 | 4 | M |
| 35 | I Can't Get Started | Duke | 1936 | AABA 32 | C | ballad | 3 | 4 | M |
| 36 | Yesterdays | Kern | 1933 (js) | through 16+ (to verify) | Dm | ballad/swing | 3 | 5 | M |
| 37 | Star Dust | Carmichael | 1929 | ABAC 32 | C | ballad | 3 | 4 | M |
| 38 | What's New? | Haggart | 1939 (js) | AABA 32 | C | ballad | 3 | 4 | M |
| 39 | Caravan | Tizol, Ellington | 1936 (js) | AABA 64 | Fm | latin/swing | 3 | 3 | M |
| 40 | Oh, Lady Be Good! | Gershwin | 1924 | AABA 32 | G | swing | 3 | 3 | M |
| 41 | Embraceable You | Gershwin | 1930 | ABAC 32 | G | ballad | 3 | 4 | M |
| 42 | I'll Remember April | de Paul | 1941 | ABA 48 (to verify) | G | swing | 3 | 4 | M |
| 43 | Love for Sale | Porter | 1930 | AABA 64 | Bbm | latin/swing | 3 | 4 | M |
| 44 | Laura | Raksin | 1945 | ABAC 32 | C | ballad | 3 | 5 | M |
| 45 | Don't Blame Me | McHugh | 1932 | AABA 32 | C | ballad | 3 | 4 | M |
| 46 | Stompin' at the Savoy | Sampson, Goodman, Webb | 1934 | AABA 32 | Db | swing | 3 | 3 | M |
| 47 | But Not for Me | Gershwin | 1930 | ABAC 32 | Eb | swing | 3 | 3 | M |
| 48 | Love Is Here to Stay | Gershwin | 1938 | ABAC 32 | F | swing | 3 | 3 | M |
| 49 | Over the Rainbow | Arlen | 1939 | AABA 32 | Eb | ballad | 3 | 3 | M |
| 50 | Out of Nowhere | Green | 1931 | ABAC 32 | G | swing | 3 | 4 | M |
| 51 | It Don't Mean a Thing | Ellington | 1931 | AABA 32 | Gm | swing | 3 | 3 | M |
| 52 | Star Eyes | de Paul | 1942 | ABAC 32 | Eb | latin/swing | 3 | 4 | M |
| 53 | A Foggy Day | Gershwin | 1937 | ABAC 32 | F | swing | 3 | 3 | M |
| 54 | Alone Together | Schwartz | 1932 | AABA, A of 14 (to verify) | Dm | swing | 3 | 5 | M |
| 55 | My Romance | Rodgers | 1935 | ABAC 32 | C | swing | 3 | 3 | M |
| 56 | You Stepped Out of a Dream | Brown | 1940 | ABAC 32 | C | swing | 3 | 5 | M |
| 57 | My One and Only Love | Wood | 1952 | AABA 32 | C | ballad | 3 | 4 | M |
| 58 | So What (alias Impressions, Coltrane 1963, listening link only) | Davis | 1959 | AABA 32 | Dm | modal | 3 | 1 | P |
| 59 | St. Thomas | Rollins | 1956 | 16 | C | calypso | 3 | 2 | M |
| 60 | Wave | Jobim | 1967 | AABA 32 | D | bossa | 3 | 5 | M |
| 61 | Have You Met Miss Jones? | Rodgers | 1937 | AABA 32 | F | swing | 3 | 5 | ½ (bridge) |
| 62 | Someday My Prince Will Come | Churchill | 1937 | ABAC 32, 3/4 | Bb | jazz waltz | 3 | 3 | M |
| 63 | Joy Spring | Brown | 1954 | AABA 32 | F | swing | 3 | 6 | M |
| 64 | Lady Bird | Dameron | 1939 (to verify) | 16 | C | swing | 3 | 4 | P |
| 65 | Well You Needn't | Monk | 1944 | AABA 32 | F | swing | 3 | 4 | M |
| 66 | Billie's Bounce | Parker | 1945 | blues jazz | F | bebop | 3 | 2 | M |
| 67 | Blue Monk | Monk | 1954 | blues (variant to verify) | Bb | swing | 3 | 2 | M |
| 68 | Footprints | Shorter | 1966 | minor blues in 6/4 (altered bars 9–10; needs B6a meter) | Cm | modal | 3 | 4 | M |
| 69 | Mr. P.C. | Coltrane | 1959 | blues minor | Cm | fast swing | 3 | 2 | M |

**Kept from the app, below the threshold (7):** these are all named by stage rungs or drills, all in 1–2 lists, and all teaching staples.

| # | Tune | Composer | Year | Form | Home | Feel | Lists | Lv | App |
|---|---|---|---|---|---|---|---|---|---|
| 70 | Giant Steps | Coltrane | 1959 | 16 | B | swing | 2 (JF, WP) | 8 | P |
| 71 | Maiden Voyage | Hancock | 1965 | AABA 32 | D sus | modal | 2 (AE, WP) | 2 | P |
| 72 | Song for My Father | Silver | 1964 | AAB 24 | Fm | bossa | 2 (AE, WP) | 2 | ½ (A only) |
| 73 | Blues for Alice (Bird blues) | Parker | 1951 | blues bird | F | bebop | 2 (UV, WP) | 5 | P |
| 74 | Tune Up | Vinson (credited to Davis) | 1953 | 16 | D | swing | 1 (WP) | 4 | P |
| 75 | Cantaloupe Island | Hancock | 1964 | 16 | Fm | funk | 1 (AE) | 1 | P |
| 76 | Fly Me to the Moon | Howard | 1954 | ABAB' 32 | Am | swing | 1 (JF) | 2 | ½ (A only) |

### 2.3 Totals and the per-level spread

- **The canon has 80 records:** 4 forms, 69 tunes from the lists, and 7 kept from the app.
- **Present:** 20, made of 16 tunes and 4 forms.
- **Partial:** 6. Never Another, Misty, Valentine and Miss Jones come from the lists; Song for My Father and Fly Me are app-kept.
- **Missing:** 54, all from the lists.

| Level | Records (P / ½ / M) | Count |
|---|---|---|
| L0 | basic blues | 1 |
| L1 | So What, Cantaloupe | 2 |
| L2 | jazz blues, minor blues, Autumn, Maiden; ½ Song for My Father, Fly Me; M Summertime, All Blues, St. Thomas, Blue Monk, Mr. P.C., Billie's Bounce | 12 |
| L3 | blues waltz, A Train, Satin, Blue Bossa; ½ Never Another, Misty; M No Greater Love, Sunny Side, All of Me, Just Friends, Sweet Georgia Brown, Caravan, Lady Be Good, Stompin', But Not for Me, Love Is Here to Stay, Over the Rainbow, It Don't Mean a Thing, A Foggy Day, My Romance, Someday My Prince | 21 |
| L4 | I Got Rhythm, Ipanema, Solar, Lady Bird, Tune Up; ½ Valentine; M Green Dolphin, What Is This Thing, How High the Moon, Night and Day, It Could Happen, Sentimental Mood, Night in Tunisia, Softly, Recorda-Me, Four, Can't Get Started, Star Dust, What's New, Embraceable, April, Love for Sale, Don't Blame Me, Out of Nowhere, Star Eyes, One and Only Love, Well You Needn't, Footprints | 28 |
| L5 | ATTYA, Stella, Blues for Alice; ½ Miss Jones; M Lover Man, You Don't Know What Love Is, Yesterdays, Laura, Alone Together, You Stepped Out, Wave | 11 |
| L6 | M Body and Soul, Joy Spring | 2 |
| L7 | M Cherokee, 'Round Midnight | 2 |
| L8 | Giant Steps | 1 |

**Gap, by design:**
- L0 has one record. That is right, because the L0 standard is the blues; the folk-tune line carries the L0 melody-with-chords work.
- L6–L8 are thin (5 records). Above L5 the demand grows mainly on the tunes already open (keys, variant ladder, tempo), as [[jazz-standards-levels]] requires.
- The second wave (§5 B9) adds the 2-list tunes first where they raise L6–L8 (Confirmation, Donna Lee, Groovin' High are in 2 lists), then the WP-only top-level tunes (Moment's Notice, Lush Life, Inner Urge, Nefertiti, Countdown). They go through the same pipeline.

### 2.4 Top 15 missing, by list count then JS rank

1. On Green Dolphin Street (7)
2. Summertime (6)
3. Body and Soul (5, JS #1)
4. What Is This Thing Called Love? (5)
5. How High the Moon (5)
6. Night and Day (5)
7. Cherokee (5)
8. There Is No Greater Love (5)
9. On the Sunny Side of the Street (5)
10. It Could Happen to You (5)
11. All of Me (5)
12. Just Friends (5)
13. 'Round Midnight (4, JS #4)
14. Lover Man (4)
15. Sweet Georgia Brown (4)

The build order (§5) is by level, not by this list.

### 2.5 What happens to the app's 45 entries

- **Become records (27 ids → 26 records):**
  - the 20 present ids (16 tunes with `rhythm-full` as I Got Rhythm and `bird-blues` as Blues for Alice, plus the 4 forms);
  - the 6 partial ids;
  - `blues-bb` folds into `blues-f`, kept as an alias id so stored progress resolves (`retired`).
- **Become views of a record, not records:**
  - `rhythm-a` and `rhythm-bridge` become `order` slices of I Got Rhythm;
  - `giant-slow` becomes a tempo of Giant Steps.

  They stay records under their own ids with `viewOf` set, because the ids are inside stored item ids (`chart~std:rhythm-a~…`, stage rungs) and never change (SPEC-CONTENT-REGISTRY §2.8). 27 + 3 + 15 = 45.
- **Stay study forms, outside the canon (15):**
  - `chameleon`, `minor-bossa`, `dorian-vamp`, `modal-a`;
  - `ballad-ii-v`, `ballad-cliche`, `ballad-backcycle`;
  - `turnarounds-f`, `backdoor-g`, `sec-dominants-c`;
  - `two-five-keys`, `minor-two-five-keys`;
  - `fast-aaba-cycle`, `bebop-form`, `coltrane-subs`.

  They are the app's own exercise progressions, not titled tunes, and are not verified against sources. Their payload type is `study-form`, a sibling of `tune` in the same registry. It has the same parse and key tests, a `level` (today's 1–5 mapped by the B1 table, then T7), and no `sources`. The only rule: a study form is never shown with a tune title. Chameleon is a 4-bar vamp of a titled tune. It stays a study form labelled "funk vamp", with the tune named only as a listening link.

### 2.6 Rights

- **Chord progressions are not copyrightable**, and the owner ruled all standards usable as chord charts (2026-11-27). Titles and composer names identify a work and are not protected expression.
- **No melody, no lyrics, ever** (T5). This holds even for the US-PD tunes. Body and Soul (1930), Star Dust and What Is This Thing Called Love? (1929), Sweet Georgia Brown (1925), Lady Be Good (1924) and Softly (1928) are PD as compositions under US law, and **from v1.5 (owner 2026-12-15) they may link their period-sheet melody** under §14.8 (verified US PD, a per-tune verification line, two families agreeing (the freedjazz sheet and the period sheet), never composed); chords only otherwise.
- **Risk 1: copying a fake book's arrangement.** A commercial fake book's specific reharmonisation, voicing or layout is the editor's selection. The base takes only the changes **two families agree on** (§1.3), which keeps it to the common skeleton (facts). We never copy a single book's choices wholesale, and we never store its passing chords as base.
- **Risk 2: unlicensed sources.** The original bootleg Real Book (1970s) is an infringing publication. It is **never a source**. The iRb corpus (iReal Pro charts) stays research only (`STANDARDS_LEGAL.md` row), and community charts never verify alone (§4.2).
- **Risk 3: credit disputes.** Four, Tune Up and Solar are credited to Davis but disputed (Vinson; Chuck Wayne for Solar). The record gives the credit as printed on the first publication, with a `yearBasis` note. Credits are text, not a legal risk.
- **Listening links** go to search pages (`references.ts`, `spotifySearch`), never to a stored recording.

---

## 3.0 Owner rule (2026-12-14): no home key in practice

**This rule supersedes everything in §3.1–§3.2 below that gives the original key a special role.**

- The original key has no special status. It is a catalogue fact: it is shown on the record, and it is the default display key before any practice.
- A standard is played in ANY key open at the learner's level in the sub-area being practised. Transposition and command of all keys are a core principle of the app.
- The key is chosen by the ONE shared key-rotation engine that the drills use:
  - spiral by key, with the lead rotation;
  - weak-key emphasis capped at about 60%;
  - the key as a variation axis (memory `spiral-one-engine-two-axes`, `all-12-keys`).
- **No "home first" gate.** §3.2 step 1 is deleted, and "required keys = {home} ∪ K_s(L)" becomes "required keys = K_s(L)".
- **Q4 (owner):** a minor tune is offered only once the level opens minor keys for that sub-area. Until then it can be played free in any key, as an extra: never required, and never forced into its original key.
- **Tests:**
  - no code path prefers the original key;
  - the tune's key sequence comes from the shared rotation;
  - a minor tune at K_I L0–L3 is not served as required.

## 3. Keys: original first, then the keys open at the level

### 3.1 Which keys are required

A tune is practised in a sub-area *s* (comping, lines, left hand, harmony / reharm, bass walking, guitar comping). The sub-area table follows `keyTableOf` (`keySets.ts`):
- comping and improvisation read `K_I(L)`;
- harmony and solo piano (left hand) read `K_H(L)`;
- bass and guitar have **no key sets yet** (`keyTableOf` takes piano sub-areas only; PBS §4 is piano-first). Until a course gets key sets, the target there is {home} and every other key is an extra, shown as `3 keys` with no "of Y".

The required set for the tune at the learner's level *L* in *s*:

- **Required keys = {home} ∪ K_s(L)** of the tune's mode. That is the `maj` list for a major-home tune and the `min` list for a minor-home one.
- **When the mode's list is empty**, as for a minor tune at `K_I` L0–L3 or `K_H` L0, the target is the home key alone (Q4). The tables stay frozen; this spec does not touch them.
- **The tune's key target is not a promotion set.** `tuneKeyTarget(record, sub, L)` (in `standardsLib/keys.ts`) reads `keySet(sub, L, form)` from `keySets.ts`, never copies the tables, and is used only for selection and the "X of Y keys" line. Promotion keeps `keyState.requiredKeys(sub, L)`, the one function that decides required keys. **Standards are not added to `contentAt(sub, L)`**, so they never add a required key and never change `keyCoverage` or `keyGatedReady`'s required set. A standard pass in key K still covers K like any pass of the sub-area at tier ≥ L (keyState's existing rule). That is today's behaviour, and it is unchanged.
- **"Learned in a key"** is one pass of the tune's existing drill item in that key: the `AxisPass` whose exercise is the tune's item (`chart~std:<id>~…` on piano, `b-std:<id>…` on bass) and whose `key` is K. The per-tune view filters the same pass records; it is not a new store. The pass rule and the clean thresholds are unchanged and frozen.
- **Extra keys** (passes outside the required set) count toward the display and toward the badge families that already count extra keys. They do not count toward promotion beyond what the area's pass rule already gives.

### 3.2 The order

`tuneKeyOrder(record, s, L)` in `src/engine/standardsLib/keys.ts`:
1. **Home** always comes first. A tune is never offered in another key until it has one pass at home in that sub-area.
2. Then the required keys **nearest home first**. Nearness is the number of steps on the circle of fifths between key signatures; at equal distance the flat side comes first (the jazz-band keys).
3. Within the same distance, a key the learner is **weak in** (`keyMastery`) comes first. Weak-key emphasis stays capped at about 60% ([[all-12-keys]]).
4. After the required set, any key not yet passed, in the same order, is offered as an extra.

**Spelling.** Every key uses `stdKey.sharpKey` / `noteNameIn`: Giant Steps at home in B is written with sharps, and Autumn Leaves in Em is written with sharps.

**Range per key.**
- Bass walking lines use the E1 floor (an octave shift rule already in `bass.ts`).
- Guitar comping voicings must fit the fret range.
- Test T6 runs each record in all 12 keys for both.

### 3.3 By key

By key visits one key *K* across the key-based sub-areas (SPEC-PRACTICE-BY-SUBAREA §3). A standard is a **candidate** in the comping, lines and left-hand slots of a By key session when all of these hold:
- `canOffer` holds: the tune's `level` is ≤ the learner's level in that sub-area, and the record's `status` is `verified` (or `legacy` until B3 ends, §4.5);
- the tune already has a home-key pass in that sub-area (rule 3.2.1);
- *K* is in the tune's required set or the learner has passed every required key (then *K* is an extra);
- the tune fits *K*'s mode. A minor tune serves a minor *K*, and a major tune serves a major *K*. Where By key's round holds only major keys at a level, minor tunes reach their other keys through By topic and the workout, never through By key.

There is **at most one standard per By key session**. It fills the slot as one candidate; it does not add a slot. Among eligible tunes the selector (`select.ts`) prefers, in order:
1. a tune whose required key *K* is not yet passed;
2. the tune least recently played;
3. the lead rotation ([[lead-rotation-rule]]): a standard never leads two sessions in a row.

A tune that is not yet learned at home enters through **By topic or Repertoire**, never through By key, because By key cannot change the key.

### 3.4 The daily workout

The workout hosts the comping or improvisation block (SPEC-DAILY-ALLOCATION). That block may carry **one standard** chosen through the one offer gate:
- **the tune:** the same eligibility as §3.3 without a fixed key;
- **the key:** the next key in `tuneKeyOrder` that is not yet passed;
- **the tempo:** the existing tempo memory (`achievement.ts`, a notch under the last clean tempo).

Nothing new is scored. The take is the same item a By key or By topic take would be, so it counts the same everywhere (PBS §3.2).

### 3.5 Display: the keys on each Role card (v1.7, v1.8)

The per-tune keys display is the **key grid and per-key list on each Role card** (§13.2 item 3). It is the one source of truth; nothing else on the tune page counts keys.
- **Withdrawn (v1.7):** the single tune-wide line `Autumn Leaves · 3 of 5 keys at your level`. A jazz tune has a key set per Role (Comp and Improvise read `K_I`, Solo piano reads `K_H`), so one tune-wide count would mix two tables and hide which Role is short.
- **No count line** (v1.8: there is no key count to show; a tune counts in one key, §14.14). The grid marks the keys that would **count now** and the keys **used by counted tunes** (§13.2). Every key name is its own `<bdi>`; no zero is ever shown ([[no-discouraging-zeros]]): a Role with no take shows `Start in G minor` / `מתחילים בסול מינור` (the first key the shared rotation offers, §3.0).
- **Mockup:** `docs/mock-jazz-tune-card.html` (v1.8, Hebrew and English, 390 and 1280 px). It supersedes frame 6 of `docs/mock-multi-track.html` for the tune page. Built in chunk B4 with the screenshots of §7.

---

## 4. The pipeline

This is modelled on the classical library (audit B5): catalogue, rights, conversion, check script, comparison, record, guard tests, level.

### 4.1 Authoring format

- **One parser.** A record's `sections[].text` is chart text in the grammar of `parseChart` (`src/engine/charts.ts`): `|` between bars, two or more chords split a bar evenly, `/` or `%` extends a chord, and the meter is passed from `record.meter`.
- **No new parser and no section syntax** inside the text. Sections are separate strings, and `order` repeats them.
- **One join.** `chartText(record)` joins the sections in `order` with ` | `, the same join as `j()` in `standards.ts` today. Every consumer calls `chartText`; nothing re-joins sections itself.
- **Chord symbols** are only those `parseChord` accepts. A symbol it rejects is a test failure (T2), not a display error.

### 4.2 Verification steps (per record)

1. **Draft.** Write the base from the first source, in the home key, as sections.
2. **Catalogue facts.** Check year, composers, form and home key against the jazzstandards.com tune page (or the Library of Congress copyright entry where one is readable), and write `yearBasis`.
3. **Second source.** Compare bar by bar with a source of a **different family**. The families:

   | Family | Examples | Counts toward `verified`? |
   |---|---|---|
   | period-sheet | a PD first-edition sheet (IMSLP, the Library of Congress), for ≤ 1929 US publications | yes |
   | composer-sheet | the composer's or publisher's lead sheet where public | yes |
   | fake-book | a legal published fake book (Sher New Real Book, Hal Leonard Real Book 6th ed.) or Aebersold booklet; consulted for facts, never copied | yes |
   | recording-analysis | a harmonic analysis of a named recording (jazzstandards.com "Musical analysis", Weimar Jazz Database chord tracks, a theory text such as Levine) | yes |
   | community-chart | iReal Pro forum charts, learnjazzstandards.com charts | only as the third source; never one of the two |

4. **Resolve.**
   - Where the two agree, the bar goes in the base.
   - Where they disagree on a **passing** chord, the plainer reading goes in the base, and the other is not stored (the variant ladder makes it).
   - Where they disagree on a **core** chord, the record is marked `conflict` and a third source decides; the loser goes to `variants[]`.
5. **Record.** Set `sources[]` (family, citation, URL, date checked, `agrees`), `status: 'verified'`, `verifiedBy` (the agent run id or the owner) and `verifiedOn`.
6. **Level.** Run `npm run standards-check` (§4.4). If `tuneLevelOf` differs from the table in §2.2 by more than 1, the record keeps the rule's value or the owner sets it (`levelBasis: 'owner'`).

A **pre-1930 period sheet** gives the composer's harmony, which often differs from jazz practice: Body and Soul as printed is not the jazz chart. It is used for **form and core function**. The base must still agree with a jazz-practice source (fake-book or recording-analysis), and the period reading of a disputed bar goes to `variants[]`.

### 4.3 Who verifies

A `content` agent runs steps 1–6 with web sources it can actually read: jazzstandards.com analysis pages, the Weimar Jazz Database, IMSLP and LoC period sheets, and the publishers' preview pages where legal. Any fake books the owner owns are an optional source he can add.
- **Two readers.** Each record is drafted by one agent run and compared by a second fresh run that sees only the sources and the draft. This is the "two readers" rule the classical OMR pipeline uses.
- **The log.** The number of bars changed at comparison is logged in the record (`levelNote` or a `checkLog` line).

### 4.4 The check script

`scripts/standards-check.ts` (`npm run standards-check`), the counterpart of `library-check`, prints for each record:
- parse errors;
- the bar count against `form.bars`;
- the sections against `order`;
- the source families;
- `tuneLevelOf` against `level`;
- for blues heads, the variant match;
- each of 12 keys: spelling (no double accidentals) and the bass/guitar range.

It changes nothing.

### 4.5 Status gate and migration

- **The content gate.** `verified: record.status === 'verified'` feeds the content registry's verified gate. Only verified records are offered.
- **Migration.** The 45 existing entries are live today, unverified (`STANDARDS_LEGAL.md`: "the app's own analysis"). They enter as `status: 'legacy'` and stay offered (Q2) under a **ratchet**: `LEGACY_IDS` in the test lists them, may only shrink, and a new record can never be `legacy`. B3 (§5) empties the list.
- **The audit.** The content audit (§4.6) reports the list's length.

### 4.6 Content audit (`docs/STANDARDS-AUDIT.md`, generated)

`npm run standards-check -- --audit` writes the audit file, and a test checks it is current:
- the canon rows against the records (present / partial / missing);
- counts per level and per feel;
- the records per source family;
- `legacy` and `conflict` counts;
- the 2-list second-wave candidates.

The audit runs at every content chunk.

---

## 5. Build order

Each chunk has its own commit, its tests, and `npx tsc -b`. Piano is first ([[course-priority-order]]); bass and guitar ride the same records with no extra work.

| Chunk | Work | Done when | Size (guess) |
|---|---|---|---|
| **B1** | schema (`src/content/standards/`), helpers (`src/engine/standardsLib/`: `standardById`, `chartText`, `tuneLevelOf`, `tuneKeyOrder`, `tuneKeyTarget`); migrate the 45 entries; `standards.ts` is deleted, not kept as a barrel; `STANDARD_HOME`, references `appKey` and `StandardChanges.level` (1–5) are derived from the record and the old fields deleted (§8); `study-form` type | every consumer reads the record; T1–T11 green; old maps gone (grep) | 3 h |
| **B2** | **the 6 partial charts become full forms, verified**: Misty, My Funny Valentine, Have You Met Miss Jones, There Will Never Be Another You, Song for My Father, Fly Me to the Moon | the 6 records `verified` with 2 sources; drills that used the part now use an `order` slice view, ids kept | 2 h |
| **B3** | re-check the 16 present tunes and 4 forms (Autumn bars 27–28, Stella, ATTYA bridge, Blue Bossa bars 12–13, Lady Bird turnaround …) | `LEGACY_IDS` empty | 3 h |
| **B4** | keys: the required set, the order, By key and the workout candidates, the per-Role keys strip of §13.2 (mockup `docs/mock-jazz-tune-card.html`, v1.7) | T12–T14, S1, S3 green; screenshots reviewed | 3 h |
| **B5** | missing L2 (5, without All Blues) + L3 (15) | 20 records verified | 4 h |
| **B6a** | compound meters 6/8 and 6/4 in `parseChart` callers, `chartBacking` and rotation (one change on the shared path, `rotationMeter` / `improvEvidence` included), then All Blues and Footprints | both verified; backing plays the written meter | 2 h |
| **B6** | missing L4 (21, without Footprints) | 21 verified | 4 h |
| **B7** | missing L5–L7 (11) | 11 verified | 3 h |
| **B8** | the content audit and the per-level spread check | audit current; ≥ 2 records at every level L1–L8 | 1 h |
| **B9** | second wave: 2-list tunes, top levels first | open-ended (a growing library) | — |

After B8 the library holds 80 verified records.

---

## 6. Tests and sims

### 6.1 Tests (`tests/standardsLibrary.test.ts`, `tests/standardsKeys.test.ts`)

Each test reads the module's constants; no value is hardcoded.

- **T1. Ids.** Every id in the old `STANDARD_CHANGES` (45) resolves through `standardById`. Every `std:<id>` inside the real grammars in `src` (`chart~std:<id>~`, `b-std:`, `b-walk:std:`, `std:` refs in `generate.ts` rows, `standardRef.ts`, stage-ladder `form.ids`, `subSpecData`) is found by a source scan and resolves. Stored progress keeps working.
- **T2. Parse.** `parseChart(chartText(r), r.meter).errors` is empty for every record.
- **T3. The form adds up.**
  - The sections in `order` sum to `form.bars`, which equals `parsed.bars`.
  - Every label in `order` exists, and every section is used.
  - `style === 'waltz'` ⇔ `meter === 3`.
- **T4. Sources.**
  - A `verified` record has ≥ 2 `sources` from 2 different families, neither of them `community-chart`.
  - Every source has `checked` and `cite`.
  - A `conflict` record is never offered.
- **T5. No melody** (v1.5: replaced by **T5′**, §14.8). `notes`, `head`, `lyrics`, `pitches` stay banned at any depth; `melody` only as the verified PD link.
- **T6. All 12 keys.** For every record, each of the 12 transpositions:
  - parses;
  - spells with no double accidentals by `stdKey`;
  - generates a bass walking line ≥ E1;
  - places guitar shell voicings within the course's fret range.
- **T7. The level fits.**
  - `|tuneLevelOf(r) − r.level| ≤ 1`, unless `levelBasis = 'owner'`.
  - A record's `level` ≤ the level of every stage-ladder rung naming it. This holds for tunes, views (a view reads its parent's level: `giant-slow` = 8 at rung 8f) and study forms (`ballad-backcycle`, `modal-a`, `fast-aaba-cycle`, `coltrane-subs` carry their own level).
  - No base has level > 8.
- **T8. Blues heads.** A record with `form.blues` set equals its variant's skeleton (from the shared blues-form table) outside the bars listed in its `variants`.
- **T9. Feeds.**
  - `feeds` equals the consumer list found by a source scan of `src` (the same scan as T1, at test time over the files, like `specsIndex.test.ts` reads docs). The hardcoded id rows in `generate.ts` are consumers, not a second layer: they reference a record by id.
  - A golden fake record added to a test registry feeds every generic consumer with zero other edits ([[content-registry]], CR §3.3).
- **T10. Legacy ratchet.** `LEGACY_IDS` only shrinks, and no new record is `legacy`.
- **T11. Canon table.** Every canon row in `src/content/standards/canon.ts` is a record or is marked `missing`; the audit file is current.
- **T12. Key target.**
  - `tuneKeyTarget(r, s, L)` = {home} ∪ the mode list of `keySet(s, L, form)`; an empty list gives {home}; bass and guitar give {home}.
  - Adding every record leaves `keyState.requiredKeys(sub, L)` unchanged for every piano sub-area and level (snapshot before/after).
- **T13. Order.** Home is first; nearer keys come first; the weak-key share is ≤ the cap.
- **T14. By key gate.** A tune with no home pass is never a By key candidate; at most one standard per session; a tune above the learner's level in the sub-area is never offered.

### 6.2 Sims (`scripts/sim/standards-*.ts`, real functions, no copies)

- **S1. Offer spread.**
  - For learners at L0–L8 in comping and lines, count the tunes offerable per level after B8.
  - Gate: ≥ 2 at every level from L1, and every level's set includes the previous level's (standards persist).
- **S2. Level monotonicity.**
  - Compute a feature score: key-centre count, chord-change rate, non-diatonic share, minor-home flag and tempo.
  - Gate: the Spearman correlation with `level` is ≥ 0.7. **Guess** threshold, flagged.
- **S3. Key coverage.**
  - A simulated learner at L4 who passes every offered take.
  - Gate: over 12 key rounds of By key plus 12 workouts, every learned tune's required set is reached, with no key served twice before the set is covered.
  - The same run at p = 0.5 must still reach ≥ 75% of the required set.
- **S4. Adversarial: memoriser.**
  - The learner replays one tune in its home key.
  - Gate: key coverage stays 1 of Y; freshness decay (SPEC-AREA-MEASURE §1.2) keeps its credit at that of any much-replayed item; no faster promotion than a learner spreading over tunes.
  - This needs no new rule: it checks the existing one on standards.
- **S5. Adversarial: lucky-sloppy** (p = 0.3 / 0.5 / 0.7).
  - Same as S3.
  - Gates: p = 0.3 covers ≤ 40% of required keys within the S3 budget; p = 0.5 ≥ 75%. These run the existing pass rule unchanged, and a miss means a bug in the wiring, not a reason to tune.

### 6.3 Step 0 (resolution gate)

This spec changes no rule, threshold or sim target:
- the pass rules and key tables stay frozen;
- the content level is an offer tier, and it is a new datum, not a change.

The three numbers, for the one new datum (`level`):
- **Learner-facing delta:** a tune offered one level early or late. That is about 0 days of promotion time, because standards add no required key and no pass rule.
- **Cost:** 0 agent-hours of tuning, and 0 test files touched outside the two new ones.
- **Safety net:** yes. The offer gate, the per-take result and the area's promotion round catch a wrongly tiered tune.

So no tuning is built; `tuneLevelOf` is fixed as written until real data (§1.4). `churn.py` was not run, because no rule changes; the numbers above stand in for it.

---

## 7. Checklist (spec-check §1)

1. **Evidence unit:** n/a, no new measure. A take on a standard is the existing drill item (`chart~std:<id>~…`, `b-std:…`) with its key on the `AxisPass`, credited by `creditOf`.
2. **Pass rule:** n/a, unchanged and frozen.
3. **Memory vs skill:** a repeated standard is memorable. Freshness decay applies as for every item (S4).
4. **Tier mapping:** `record.level` is the offer tier. Rank is still computed by the one engine.
5. **Ready / round:** unchanged. A promotion round may sample a standard in a required key through the offer gate.
6. **Challenge keeps rising:** at a fixed rank, the required keys grow with L, the variant ladder adds steps, and tempo memory climbs.
7. **Courses:**
   - piano: yes;
   - bass: yes, walking lines, the E1 floor in T6;
   - guitar: yes, comping, the fret range in T6;
   - drums: form only, for trading and comping on the same record's `order` (later, not in B1–B8);
   - voice: n/a, chords only, no sung line;
   - ear: n/a for v1, `progEar` keeps synthetic bases.

   The module × area table:

   | Module | Comping | Lines / improv | Left hand / solo | Harmony / reharm | Repertoire |
   |---|---|---|---|---|---|
   | By key | candidate (§3.3) | candidate | candidate | via the variant ladder (CHART-PLAYER) | outside |
   | By topic | yes | yes | yes | yes | — |
   | Daily workout | one standard (§3.4) | one standard | — | — | — |
   | Key session | as By key | as By key | as By key | — | — |
   | Level test / rounds | sample in a required key | stage-ladder rungs | yes | — | key coverage line |
   | Licks / Encore / piece coach / My song | n/a, no standard content | n/a | n/a | n/a | n/a |
   | Games (advanced) | ids kept (autumn, a-train) | — | — | — | — |

8. **Modules:** see the table above.
9. **Inputs:** MIDI is graded as today. With the microphone, chord comping is graded as the drill already grades it by microphone. Where a drill cannot grade by microphone, it shows "not measured" (existing behaviour).
10. **Day 1:** an L0 learner sees the basic blues in G with `Start in G` (no zero, §3.5).
11. **Returner:**
    - after 2 weeks, keys already passed keep counting, and the tempo memory starts a notch under the last clean tempo;
    - after 3 months, a passed key whose review is due reads "fading" (`keyState` req-fading, the existing FSRS rule), and the selector prefers it like a weak key.

    Nothing resets.
12. **Strong player placed high:** every tune at or below the level is open. Home-first still applies per tune, so one clean take at home unlocks the other keys at once.
13. **Teacher view:** the teacher sees the same "X of Y keys" line on the student's Repertoire (no new screen).
14. **Offline / reload:** records are static content, and progress lives on existing item ids.
15. **Gaming:** replaying one key gives no key coverage (S4). Tiny sessions are covered by the existing session rule.
16. **Wrongly held back:**
    - a minor tune at K_I L0–L3 requires only home (Q4);
    - a mic learner gets "not measured", not a lower level;
    - a missing level band (L6–L8) does not hold anyone back, because tunes below the level stay open.
17. **Constants:**
    - the `tuneLevelOf` rows: **guess**, S2 plus the calibration accounts;
    - the S2 threshold 0.7: **guess**;
    - the canon threshold of ≥ 3 lists: owner Q3;
    - the 60% weak-key cap: existing.
18–19a. **Display:** one changed line (§3.5) on an existing card. It needs a mockup frame approved first, then Hebrew and English screenshots at 390 px and 1280 px, plus 320 px because the line is long, with long real data: `On the Sunny Side of the Street · 10 of 12 keys at your level · +2 extra` (a `+0` is never shown). Check for wrap without mid-word breaks and for RTL order. No other screen changes in this spec.
20. **No two layers:** see §8.
21. **Amendments:** see §9.
22. **Owner principles checked:**
    - [[standards-chords-only]], [[jazz-standards-levels]], [[all-12-keys]], [[us-copyright-law]], [[only-verified-theory]];
    - [[no-claude-composed-music]] (bases come from sources, never composed);
    - [[pass-rule-freeze]], [[content-registry]], [[no-discouraging-zeros]], [[lead-rotation-rule]], [[enharmonic-same-note]] (spelling only, not grading);
    - [[heart-of-the-app]] (every level is served; L6+ depth comes through keys, variants and tempo).

---

## 8. No two layers: what gets deleted in B1

- `stdKey.STANDARD_HOME`: becomes `record.home`. `standardHome(id)` reads the record.
- `StandardChanges.level` (the private 1–5 scale): becomes `record.level` 0–8. Every reader of the old 1–5 value (grep `\.level` on standards) is moved.
- `references.ts` `StandardRef.appKey`: derived from `record.home`. The recordings stay.
- `standards.ts` `STANDARD_CHANGES`: removed. `src/content/standards/*` replaces it, and `STANDARD_GROUPS` becomes a view by `feel`.
- `stdKey.chartHome(text)` stays only for non-record charts (`lv:` / `tpl:` via `REF_HOME`, uploads). A standard id never reaches it, and T1 checks this.
- The duplicate blues skeletons named in RESEARCH-BLUES-FORMS "App audit" are not in scope. Each drill keeps its own label fix; only the canon blues forms become records.

## 9. Amendments to other specs (applied when built)

- **SPEC-CONTENT-REGISTRY §2.4:** the `tune` payload is `StandardRecord`, and `study-form` is a new type beside it. `RealTune` keeps only the PD/pop song rows.
- **SPEC-PRACTICE-BY-SUBAREA §3.3:** standards are candidates in the comping, lines and left-hand slots under §3.3 of this spec.
- **SPEC-DAILY-ALLOCATION:** the comping or improvisation block may carry one standard (§3.4).
- **SPEC-CHART-PLAYER (in parallel):** its `HarmonicVariant` ladder reads `chartText(record)` as the base step and records nothing back into the record.
- **SPECS-INDEX:** a new draft row (this spec).
- **SPEC-TRACKS §2 (v1.5, not edited here):** a `standards` row, O scope, jazz track (§14.2).
- **SPEC-SOLO-PIANO §1.4 (v1.5, not edited here):** a Solo-piano take on a standard records its RH direction (`melody` / `improv` / `both`, §14.4).
- **SPEC-SOLO-PIANO §10 (v1.8, not edited here):** a Solo-piano take on a standard with an improvised RH also writes one Improv item take from its RH line (by L's improvisation rule), one take id, never a Solo record from the RH line (§13.5).
- **SPEC-EVIDENCE-RULE §1 item 4 (v1.8, not edited here):** a standard's count for Repertoire is §13.6's (one fresh key, every open Role clean), not a single chorus.
- **SPEC-EVIDENCE-RULE §1 item 4 (v1.4, not edited here):** "a standard's chorus" reads as a Role take (§13.5); Repertoire · standards reads the tune chip (§13.6), not a lead-sheet take.

---

## 10. Owner questions (each with a default)

**Q1. What counts as "verified"?** Two sources from two different families (period sheet, composer sheet, legal fake book, recording analysis). A community chart (iReal forum, websites) never counts as one of the two. **Default: yes, as written in §4.2.**
עברית: מאומת = שני מקורות משתי משפחות שונות; צ׳ארט קהילתי לא נחשב. ברירת מחדל: כן.

**Q2. Do the 45 current charts stay on while they are re-checked?** They stay offered as `legacy` until chunk B3 empties the list, and a test makes sure the list only shrinks. The alternative is to hide them now, which empties the standards drills for about two chunks. **Default: they stay on.**
עברית: 45 הצ׳ארטים הקיימים נשארים פעילים עד שייבדקו (רשימה שרק מתקצרת). ברירת מחדל: נשארים.

**Q3. Canon size.** At least 3 of the 7 lists gives 80 records. The tunes in 2 lists (about 50 more) become the second wave after B8, as a growing library. **Default: 80 now, the second wave after.**
עברית: הקאנון = מופיע ב־3 רשימות לפחות (80); מופיעים ב־2 – גל שני. ברירת מחדל: כן.

**Q4 (ANSWERED 2026-12-14, owner: no special original key; see §3.0). A minor tune at a level whose key set has no minor keys** (comping and improvisation L0–L3). The home key alone is required, and other keys count as extra. The alternative maps the major keys to their relative minors, which would change the frozen key tables' meaning. **Default: home only.**
עברית: שיר במינור ברמות 0–3 בליווי/אלתור: נדרש רק הסולם המקורי. ברירת מחדל: כן.

**Q6 (v1.7). A minor tune in a Role whose key list has no minor key yet** (Comp and Improvise L0–L3, Solo piano L0). The Role is not required for that tune at that level, as if not open (§13.3); the chip comes from the other Roles, and the Role joins (without lowering the chip) when `K_I` L4 opens minor keys. The alternative counts that level on one clean take in any key. **Default: not required.**
עברית: שיר במינור בתפקיד שאין בו עדיין סולמות מינור (ליווי ואלתור ברמות 0–3): התפקיד לא נדרש לשיר הזה ברמה הזאת, והשבב לא יורד כשהוא נפתח. ברירת מחדל: כן.

**Q7 (v1.8). Only one or two keys unused** (§14.14.1 step 1). As written, the unused keys alone count, even when only one is left (the owner's "unused first"), and the widening to ≥ 3 applies to the least-used tier only. The alternative widens the unused set too, which keeps a choice of 3 but lets a used key count while an unused one is open. **Default: as written.**
עברית: כשנשארו רק סולם אחד או שניים שלא שימשו: רק הם נספרים (גם אם נשאר אחד). ההרחבה ל־3 רק כשאין סולם שלא שימש. ברירת מחדל: כן.

**Q5 (ANSWERED 2026-12-15, owner: see §13). A chords-only record's "learned" take.** A comping chorus alone never marks a tune. It is a Comp Role take: it raises the tune's Comp card and credits Comping. The tune's level is the chip (§13.6), the lowest of the open Roles. A tune whose melody is still under copyright is not shut out: its Solo Role uses RH improvisation over the LH pattern instead of the melody (§13.1).
עברית: נענה: כורוס של ליווי לבד לא מסמן שיר. הוא מעלה רק את כרטיס <bdi>Comp</bdi>. הרמה של השיר היא השבב (§13.6).

---

## 11. Red team (spec-check §3)

**Round 1** was a fresh-context investigator run with the spec, the checklist and the code paths. It returned 7 blockers and 8 minor findings, all applied:
1. **Item ids.** The real grammars are now named: `chart~std:`, `b-std:`, `rep:`, and the key on `AxisPass`. There was no `std~` grammar.
2. **Required keys.** A second required-key function was removed. `keyState.requiredKeys` stays the only one; standards stay out of `contentAt`, and test T12 snapshots this.
3. **Style and meter.** A `style: ChartStyle` field and `bpm` were added. The meter is 3 or 4 only, with waltz ⇔ 3. 6/8 and 6/4 now have their own chunk (B6a).
4. **Forms.** The `form.name` union was extended. F4 was relabelled `other` until it is verified.
5. **No-melody test.** T5 now also checks chord density and runs of plain triads a step apart, and searches keys recursively.
6. **Deletion list.** §8 was corrected: there is no `chartChecked` or references level, `chartHome` is scoped, and `standards.ts` is deleted.
7. **Bass and guitar keys.** Their key-set mapping does not exist, so the target there is {home} plus extras.

Minor findings also applied:
- the facts in rows 6, 9, 58 and 66;
- the 27 → 26 arithmetic;
- T7 now covers views and study forms;
- the new-code note in §1.4;
- the `K_H` L0 case in Q4;
- returner cases, 320 px, and the step-0 numbers.

**Round 2** is not run, to stay within the brief's time box. The owner reads this as a v1 draft; a builder brief should start with one short round-2 pass over §1, §3 and §6.

---

## 12. Build log

**B1 (2026-12-14), built.** `src/content/standards/` (schema, records by level band, `studyForms.ts`, `canon.ts` with the 80 rows, generated `feeds.ts`), `src/engine/standardsLib/` (`standardById`, `chartText`, `tuneLevelOf`, `tuneKeyTarget`, `tuneKeyOrder`), `scripts/standards-check.ts`, `tests/standardsLibrary.test.ts`. `standards.ts` and `STANDARD_HOME` are deleted; `references.ts` derives `appKey` from the record. All 45 ids are kept, in the old order. 30 records are `legacy` (27 tunes and forms, `blues-bb` among them as a retired view of `blues-f` with its own B-flat text, and 3 views); 15 are study forms.
Differences from the spec text, all small:
- Two fields added to the record: `group` (the picker group the old library had; `STANDARD_GROUPS` stays the view) and `part` (which part of the form the chart holds). `year` is optional (a generic form has none). `home` may carry a `mode` label (dorian, sus).
- `tempo` holds the legacy default (`lo = hi = bpm`) with a basis saying so; the real range is set at verification. `yearBasis` says "from memory, not yet checked".
- `listen` is null for the generic forms and study forms that have no reference recording.
- Keys follow section 3.0: `tuneKeyTarget` is the level's open key set of the tune's mode; a minor tune is not required where that set is empty. No key is preferred as home. Test T12's "bass and guitar give {home}" is dropped (no home rule).
- Not in B1: T6 bass range and guitar fret range (the parse and spelling half is in), T8's variant skeleton table (it checks the variant is named and the form is 12 bars), the audit file (B8), T13 and T14 (B4).
- The library list line shows stars as the 0-8 level kept inside 1-5. A few library entries therefore show a different star count or sit in another tier tab (for example Ipanema, Tune Up and All the Things You Are move up a tier). This is a display change that needs the usual screenshots before release.
- `tests/offerSubSpecs.test.ts` fails on the unchanged base commit too (stale generated `subSpecData.ts`); the regenerated output is identical with and without B1, so B1 leaves it alone.

**B2 (2026-12-14), none completed, after a full probe of every tune.** The six partial charts stay `legacy`; each record's `checkLog` holds what was read. The source families now include `published-analysis` (a book, academic or editorial harmonic analysis) beside `recording-analysis` (the Weimar Jazz Database transcriptions of named recordings).
- **There Will Never Be Another You** is the closest. Two Weimar recordings (Chet Baker 1954, David Liebman 1996) give all 32 bars and agree with each other and with the jazzstandards.com analysis on bars 1-16, except bar 10 (Db7 against Fm7b5 Bb7, recorded in `variants`; the sources are on the record). In bars 25-32 they agree on bars 25, 27, 31, 32 and disagree on 26 and 28-30; jazzstandards.com sides with Liebman on bars 29-30 only. Bar 28 is a core conflict, and the third source tried (a Joe Pass transcription page) answered 403. Left legacy rather than guessed.
- **My Funny Valentine:** the Weimar solos (Getz, J.J. Johnson) are one 1957 recording and use their own bridge; jazzstandards.com's bridge is in E-flat with other chords. The A section agrees, nothing after it.
- **Have You Met Miss Jones?:** the bridge centres (B-flat, G-flat, D, then F) agree across pianogroove, Wikipedia and jazzstandards.com's "by major thirds", but no source gives either section bar by bar.
- **Misty, Fly Me to the Moon, Song for My Father:** only fragments in text (Wikipedia gives Song for My Father's four ostinato chords and form); full charts are images, paywalled, 403 or 404, or community sources. No recording analysis found.
Nothing was downloaded. One PDF fetch (a thesis) saved a binary into the tool-results folder and was not opened. Pages that answered 403 (jazzguitar.be, Medium) were not retried. An owner's own fake book remains the open option for a second family.

**B3 (2026-12-15), 1 of 28 promoted.** `so-what` (with the Impressions alias) is `verified`: Wikipedia and a Journal of Music Theory plan of the 1959 recording agree on 16 + 8 + 8 bars of D, E-flat, D dorian; the one-chord-per-mode base stays (the Em7(11) to Dm7(11) detail is logged). The other 27 legacy records stay legacy, each with a `checkLog` of what was tried. Blockers: jazzstandards.com pages carry no chords (external links or disabled), Wikipedia has chords only for ATTYA (uncited) and rhythm changes, IMSLP's 1930 I Got Rhythm score sits behind a human-verification page (not bypassed), and no Weimar chord track was reachable. Nothing was downloaded. The owner's own fake book is still the open option for a second family.

**B4 (2026-12-15), period sheets read, 0 promoted.** Five 1930 PD US sheets were saved by the owner from IMSLP (not committed): I Got Rhythm (1012534, Warner Bros. / T.B. Harms), Body and Soul (1015279, Harms, from Three's a Crowd), Embraceable You (1009896, New World Music), But Not for Me (873259) and On the Sunny Side of the Street (1015268, Shapiro, Bernstein). Sweet Georgia Brown (718454) shows an IMSLP disclaimer and waits for the owner. The Petrucci Gershwin Song Book file is not used (IMSLP lists that book as 1941, non-PD US).
- **I Got Rhythm:** read in full (printed chord symbols); the reading and the conflict are in the `rhythm-full` `checkLog`. Stays legacy: bars 5-8 of the A differ from the jazz reading on core chords.
- **Body and Soul:** the sheet's refrain is in C (the jazz key is D-flat), with ukulele symbols. A: Dm | Dm G7 | C G+ | C Ebdim | Dm | G7 E7 | Am Dm G7 | C Am C Am. The second family (jazzstandards.com analysis) lists A chords without bars (ii, V over a pedal, I, IV over a bass note, I, circle of fifths, a half-step-up bridge in D, tritone substitution at the end) and so cannot be compared bar by bar. No record yet.
- **Embraceable You:** refrain in G, ukulele symbols. First 8 bars read: G | C#dim | D7 C | Ddim D7 | Am | F7 D7 | G (G with C) | G. jazzstandards.com agrees on the opening I, vii dim7 of V, V7 and says the ii before V7 is not in Gershwin's original; it gives no bars for the rest. Bars 9-32 not committed to a reading. No record yet.
- **But Not for Me and On the Sunny Side of the Street:** the sheets print ukulele diagrams without letter names at a resolution where the fingerings cannot be read safely, and the piano part was not analysed. jazzstandards.com gives prose by section only (Sunny Side B: I, III7, IV, iv-less V7, III7/inversion, vi, circle of fifths; But Not for Me: I vi ii7 V7 I, II7 V I, a B of IV iv I vi then ii7 for three bars and V7). No record yet.
- Blocker for promotion everywhere: the only second-family text sources carry prose, not bars. A bar-level second family (a fake book of the owner's, or a Weimar chord track) is still the open item. Nothing was added to the canon; T11 is unchanged.

**§13 + B10 engine (2026-12-16), built, no screens.** `src/engine/tunes/` (`tunesTrack.ts` the `TunesTrack` from the course registry's new `tunes` field; `roles.ts` Role takes, the card, the chip, the direction; `credit.ts` what one take writes; `rank.ts` exercises, chip passes, tags, tier checks), `standardsLib/targetTempo.ts` (the one §13.4 ladder; `targetBpm` now reads it), `axisRank.ts` conditions `directions` (`dirsOk`, `waived` on the bar) and `memory`, `progressView.ts` `tunesRank` (through `subAreaCore`, the one caller of the rank engine), `subAreas.ts` row `standards` (O-jazz, first 0, 9 known-empty cells), `tests/standardsRoles.test.ts` (R1–R9, S-R1–S-R7). T5′ and B11 were already in.
Differences from the spec text:
- A card counts a take at min(asked, area level when played), and only at that level's target tempo; with no area level yet the card shows no level (R8 read strictly).
- A pass carries `dirs` (the highest level a clean direction-Role take fills each slot) and `memoryAt`, not one `dir`, so §14.4's "union over the takes at level ≥ L" holds per level.
- Solo-Role records use SOLO v0.6 §10.2 `solo:<sub>:<tuneId>:<tier>` (sub = bass, lhharmony, chordmelody, reharm), shadow until 2027-01-08; the v0.4 lead-sheet source that also credited Repertoire is removed from `soloEvidence.ts`.
- The pass key is the key of the most recent card take (one record per tune).
- Not wired yet: a store for Role takes, the session frame that grades choruses, the Repertoire row reading the standards rank, the `memory` sub-area reading a standards take, the multi-track screens.

## 12. Jazz repertoire in the area map (owner 2026-12-15)

Owner decisions, 2026-12-15:

1. **One Repertoire area, a sub-area per style.** Standards are a sub-area of Repertoire beside the classical pieces. A learner whose chosen styles are classical only is never asked for jazz repertoire; a jazz-only learner is never asked for classical repertoire. What else the style choice changes (for example left-hand roles in Solo piano, which differ between classical and jazz) is NOT decided: the owner asked for it to be specced first, in SPEC-TRACKS (see 4); correction 2026-12-15.
2. **What learned means for a standard: replaced by §13 (owner 2026-12-15, v1.4).** A jazz tune is played in three Roles (Comp, Improvise, Solo piano); each Role take credits its own area plus the tune card, and the tune's level is its chip (§13.6), which is what counts for Repertoire · standards. The v1.3 text ("learned" = the melody over the player's own LH; "fully learned" = + an improvised chorus, + a reharmonised chorus from L4; the lead-sheet take as the one take that credits Repertoire and Solo) is withdrawn.
   - **What a take credits:** see §13.5. No take credits two areas' levels; Repertoire · standards reads the chip only.
   - **A written arrangement is Repertoire only.** A PD written jazz arrangement (a rag, a PD stride or song score) is a piece in the Repertoire pieces sub-area (the jazz / ragtime column); it marks no standard learned and writes no Solo record.
3. **Repertoire level for a learner with both styles.** The Repertoire level is set by the sub-area(s) of the chosen styles only. How the main and second styles combine waits for the tracks spec (4); until then the main style sets the level and the other style shows its own bar, with no effect on the level.
4. **Open, for a separate spec (SPEC-TRACKS):** whether "style" is a *preferred musical style* or a *track inside a course*, and whether track choice becomes one general engine for every course. That spec also decides, per future style, whether it changes Repertoire only or also adds sub-areas.

Build: after B1–B3 of this spec and the PD early-jazz tier; the sub-area uses the piece coach's level path (Opus Coach) unchanged.

---

## 13. Roles: Comp, Improvise, Solo piano (owner 2026-12-15, v1.4)

Owner decisions, 2026-12-15 [A]. The pass-rule change here is an owner decision (memory `pass-rule-freeze`). This section replaces §12 item 2 and answers Q5. Display layout is not set here (SPEC-MULTI-TRACK owns it); this section sets only what a Role card and the tune chip contain.

עברית (קצר):
- לכל שיר ג׳אז שלושה תפקידים: <bdi>Comp</bdi> (שתי ידיים, בלי מנגינה), <bdi>Improvise</bdi> (יד ימין מאלתרת, יד שמאל שורשים), <bdi>Solo piano</bdi> (תבנית ביד שמאל, ומעליה המנגינה אם היא ברשות הציבור, אחרת אלתור).
- בכל כרטיס: הרמה הגבוהה ביותר שבה השיר נוגן נקי בתפקיד הזה, עד הרמה בתחום, והטמפו הנקי הגבוה ביותר.
- הרמה של השיר = הנמוכה מבין התפקידים הפתוחים, כל אחד בטמפו היעד. היא נספרת לרפרטואר.
- (v1.7, 17.12) כל תפקיד מנוגן בסולמות הפתוחים ברמה בתחום שלו (<bdi>Comp</bdi> ו־<bdi>Improvise</bdi>: טבלת האלתור; <bdi>Solo piano</bdi>: טבלת ההרמוניה). בכל כרטיס: אריחי הסולמות כמו במסך התרגילים, ומתחת כל סולם שנוגן עם הגרסה והטמפו.
- (v1.8, 17.12) **סולם טרי.** אף שיר לא נדרש ביותר מסולם אחד. שיר נספר לרמה L בסולם אחד, כשכל התפקידים הפתוחים ב־L נוגנו בו נקי בטמפו היעד של L. הסולם חייב להיות טרי: סולם שעוד לא שימש שיר שנספר; אם אין כזה, הסולמות שהכי פחות שימשו, ואם הם פחות מ־3, מוסיפים את הסולמות ששימשו פעם אחת יותר, וכן הלאה (תמיד יש בחירה). שיר שנספר לא מאבד את הספירה. סולמות אחרים: תרגול חופשי, מעלים את כרטיסי התפקידים ואת התגים, לא את הרמה ברפרטואר.
- (v1.8) ביצוע אחד של <bdi>Solo piano</bdi> שבו יד ימין מאלתרת ממלא גם את תפקיד <bdi>Improvise</bdi> באותו סולם: אותו ביצוע, כל תחום נזקף פעם אחת מהחלק שלו. בכרטיס: "נוגן נקי · ב־<bdi>Solo piano</bdi>".
- (v1.8) בכרטיס: אריחים מודגשים = הסולמות שנספרים עכשיו לרמה; מספר קטן על אריח = כמה שירים שנספרו כבר משתמשים בו.
- שיר במינור: תפקיד שאין בו עדיין סולמות מינור ברמה (ליווי ואלתור ברמות 0–3) לא נדרש לשיר הזה, כמו תפקיד שעוד לא נפתח.

### 13.1 The three Roles

| Role | What the hands do | Credits (each take, its own area only) |
|---|---|---|
| **Comp** | two hands, no melody: an LH bass line + RH voicings, or two-hand voicings (SOLO §0 definition 1) | a Comping item at the take's level + the tune's Comp card |
| **Improvise** | the RH improvises over the form; the LH plays roots (SOLO §0 definition 3) | an Improv item (the take's rule) + the Improvise card. The LH roots write no Solo record: an improvisation over a richer LH pattern is the Solo Role |
| **Solo piano** | an LH pattern (voicings, time or a bass line) + the RH melody **if the melody is public domain**, else RH improvisation | a Solo piano record `solo:<tuneId>:<tier>` (SOLO §5.4) + the Solo card; see §13.5 for the vocabulary and Time credit |

- **The melody notes never enter the record.** A `StandardRecord` stays chords only; a PD melody comes from the PD heads content (`src/content/heads.ts`), linked by the record's `melody.headId` with its verification line (§14.8, v1.5).
- **Melody or improvisation is chosen by rights, not by the learner's level:** a PD melody is played; a protected melody is never served, so the RH improvises (memory `us-copyright-law`).

### 13.2 The Role card

Each Role of a tune has one card. It shows two numbers:

1. **Level:** the highest level at which the learner played this tune clean in that Role, at that level's target tempo (§13.4).
   - **The take's level is the level of what it asked:**
     - Comp: the comping voicing type, density and rhythm (the Comping ladder, PD-D §D1);
     - Improvise: the improvisation rule (the stage's level, PD-D §D4);
     - Solo piano: the LH pattern (SOLO §4.2, jazz column).
   - **Capped by the learner's level in that area** (Comping, Improv or Solo, on the Jazz track). The cap applies when the take is played: a take at level L needs the area open at L. The card shows the level of the take played and rises only from a new take at a higher level, never from an area level rising on its own (a card says what was played on this tune).
   - **Clean** = one clean run of the whole form at target by the Role's grader (as a piece is learned in one run, memory `piece-learned-one-run`). The area item's own credit follows SPEC-EVIDENCE-RULE unchanged (clean in 2 separate sessions).
2. **Top clean tempo:** the fastest clean take in that Role, at any level.
3. **Keys (owner 2026-12-17 [A], v1.7; closed in v1.8): every Role in the keys open at its level; a card level needs no set of keys.**
   - **The Role's table:** Comp → `K_I(L)` (Comping), Improvise → `K_I(L)` (Improv · `lines`), Solo piano → `K_H(L)` (every Solo sub-area, `keyTableOf`). Read through `tuneKeyTarget(record, sub, L)` (`standardsLib/keys.ts`), never a copied table.
   - **The tune's mode picks the list:** major → `maj`, minor → `min`. A minor tune whose Role list holds no minor key at L is not required in that Role at L (§13.3, §3.0 Q4, Q6).
   - **A Role is clean in key K at L** when one clean take of the tune in that Role, at a level ≥ L and at ≥ L's target tempo, was played in K (keyState's existing rule: a pass at tier ≥ L covers its key). A clean take below target covers no key; it raises only the top clean tempo (R5). A Solo-piano take with an improvised RH also makes the Improvise Role clean in its key (§13.5, v1.8).
   - **The key threshold (CLOSED, owner 2026-12-17 [A], v1.8): none per Role.** A card level L needs no set of keys: it follows items 1–2 (one clean take at L's demands, in any key). Keys matter in one place only, the tune's **count** for the rank: **one key per tune, and a fresh one** (§13.6, §14.14). No tune is ever required in more than one key. The v1.7 proposal "every required key" (3 tunes × 3 Roles × all open keys) is withdrawn.
   - **Free keys:** a clean take in any key that does not count now (outside the open set, or open but not fresh) raises the Role card and the badge families that already count keys, never the rank (§3.1, §14.14). Outside the open set it shows as a check on a dashed tile.
   - **Not a promotion set:** the display never adds a key to `keyState.requiredKeys` (§3.1 unchanged).

**The keys on the card** (every card of a Role required for the tune):
- **The level it shows (W) = the level being played:** by default the learner's level in the Role's area (the cap of item 1); a card already at the cap shows that level. A minor tune's Role shows the lowest level ≤ the cap at which it is required (§13.3). On a tune below the learner's level, "Practise at Level T" sets W = T (§14.13).
- **The key grid is the Drills screen's** (`KeyTiles` in `src/ui/ByKey.tsx`, `drills.css` `.bk-tile` / `.bk-mk`, one component, no copy; v1.8): 12 tiles in `GRID_ORDER`:
  - the Role's open keys at W solid, the others dashed;
  - **Counts for Level W** (the tile highlighted: the accent outline of `.bk-tile.cur` on the soft accent fill, one new tile state `count` in `KeyTiles`): the keys in which the tune would count now (§14.14 `freshKeys`). The set is the tune's, so it is the same on every Role card; a key open in this Role but not in another required Role is solid, never highlighted;
  - **Used by counted tunes:** a small number in the tile's corner = how many counted tunes already use that key (§14.14 U, this track, all levels). Never `0`: an unused key has no number;
  - the marks: a **dot** = this Role is clean in that key at W; a **ring** = a highlighted key this Role has not played clean yet at W; a **check** on a dashed tile = played clean outside the open set (free).
  The heading reads `Level 4 keys` with W's target tempo (`♩140`, its own isolate). No count line.
- **Per-key results** under the grid (`Played clean`): one row per key played in this Role: the key (`<bdi>`), the variant played (Comp: the voicing / comp type; Improvise: the rule; Solo piano: the LH pattern and its Solo sub-area, then `melody` or `improvised RH`), the level it was played at, and its top clean tempo. It may fold to a tap on the phone.
  - **v1.8, the Solo-improv row:** a key filled in Improvise by a Solo-piano take shows on the Improvise card as `Played clean · in Solo piano` (`נוגן נקי · ב־Solo piano`, the Role name its own isolate) with the rule and tempo; the Solo card's row for that key says `improvised RH`. The legend names it: `in Solo piano: one Solo piano take with an improvised right hand`.
  - **v1.8, the counted key:** the row of the key in which the tune counted shows `Counted for Level 3` (one per counted level).
- **Next-step line:** the next key and W's target tempo: `Next: D major at ♩140` / `הבא: רה מז׳ור ב־♩140`; before any take `Start in D major`, never a zero. v1.8: the next key is a key that counts now, chosen by the shared rotation inside `freshKeys` (preferring a key where the other Roles are already clean, so one key completes first).
- **A Role not required for the tune** (not open, or a minor tune before its list has minor keys) shows the Role name and the reason in one line (`Minor keys open in this Role at Level 4`), plus the keys played free if any. No number, no grid, never `0`.
- **Legend** under the cards, **one** for the page (v1.8: the key marks are not repeated per card or per section): the tile states (counts now, used, dashed) and marks (dot, ring, check) beside the existing marks (chip, outline, Level, ♩, `in Solo piano`) (memory `symbol-legend`).

- **The Solo card's suggested LH pattern** (§14.12): one line `Suggested: stride (LH harmony)` / `מוצע: סטרייד (<bdi>LH harmony</bdi>)`; the learner may change it.

- No discouraging zero: a Role with no clean take shows no number, only the Role name and what it asks next (memory `no-discouraging-zeros`, `never-bare-not-yet`).
- The card's marks carry a legend (memory `symbol-legend`).

### 13.3 Which Roles are required

- **Required Roles = the Roles open at the learner's level** on the Jazz track: Comp when Comping is open, Improvise when Improv is open, Solo piano when the Solo jazz level is open (SOLO §2).
- A Role that is not yet open is not required and is never shown as missing. A beginner without Solo open is not blocked; the learner adds the Solo Role later on the same tune.
- **A minor tune (v1.7, §3.0 Q4, Q6 [P]):** a Role whose key list holds no minor key at the learner's level (Comp and Improvise at L0–L3 on `K_I`; Solo piano at L0 on `K_H`) is **not required for that minor tune** at that level, as if not yet open: it does not hold the chip, and its card shows no number. When the list opens minor keys (`K_I` L4), the Role becomes required and the rule below applies.
- **When a Role opens [P]:** the chip never drops (memory `never-lose-progress`). The newly opened Role holds the chip where it is until that Role reaches it; then the chip rises with the lowest Role as usual. Formula: chip = max(chip already shown, the lowest Role level among the open Roles).

### 13.4 Target tempo

- **Each take counts at a level only at the tune's target tempo for that level** (a clean take below target raises the top clean tempo, not the card's level).
- **Target = a ladder by the tune's feel × level**, with a per-tune override (§13.4.2).
- **Ballads do not speed up.** A ballad's target at every level is steadiness at the ballad tempo; what grows by level is the voicing (fuller voicings, as the Role's ladder asks).
- Below target the existing tempo ladder (rubato first, then tempo; memory `rubato-then-tempo`, `tempo-step-inputs`) builds up to it. Nothing new in the tempo engine.

**13.4.1 The proposed ladder (quarter-note bpm)**

Every number below is a proposal [P]: no source giving per-level tempos for jazz tunes was opened for this version. The numbers are round on purpose (no invented precision). They are replaced row by row when sourced from (a) the tempo marks printed on Aebersold play-along tracks for the same tune, and (b) the tune's own `tempo` field (§1.1), which is read from the cited canonical recordings.

| Level | Medium swing | Up-tempo | Bossa / Latin | Ballad |
|---|---|---|---|---|
| L0–L1 | 80 [P] | as medium swing [P] | 80 [P] | the ballad tempo [P] |
| L2 | 100 [P] | as medium swing [P] | 100 [P] | the ballad tempo |
| L3 | 120 [P] | 140 [P] | 110 [P] | the ballad tempo |
| L4 | 140 [P] | 170 [P] | 120 [P] | the ballad tempo |
| L5 | 160 [P] | 200 [P] | 130 [P] | the ballad tempo |
| L6 | 180 [P] | 230 [P] | the record's `tempo.lo` [P] | the ballad tempo |
| L7 | 200 [P] | 260 [P] | the record's `tempo.lo` | the ballad tempo |
| L8 | the record's `tempo.lo` | the record's `tempo.lo` | the record's `tempo.lo` | the ballad tempo |

- **The ballad tempo** = the record's `bpm` when its feel is `ballad` (inside `tempo`, §1.1), never raised by level.
- **No target above the record's `tempo.hi`.** A row value above it is clamped to it [P].
- **Feel class from the record [P]:** `ballad` → Ballad; `bossa`, `latin`, `calypso` → Bossa / Latin; `bebop`, or any feel whose `tempo.lo` ≥ 200 → Up-tempo; every other feel (`swing`, `waltz`, `modal`, `funk`, `rock`, `pop`) → Medium swing.

**13.4.2 The per-tune override**

- An optional record field `targetTempo?: { byLevel: Partial<Record<Level, number>>; basis: string }` replaces the ladder for the levels it names. `basis` cites why (a recording, a method book, a harmonic-rhythm reason).
- **Example: Giant Steps.** Two key centres a bar at the record's tempo make the Medium / Up-tempo ladder wrong at the lower levels; its override sets lower targets there and the record's tempo at L8. The numbers are entered at verification (§4.2), each with its basis [P].
- A test checks that every override names a basis and stays inside `tempo.lo`…`tempo.hi` at L8.

### 13.5 What one Role take credits (no double count)

| Role take | Area credit | Also | Never |
|---|---|---|---|
| Comp (two hands) | Comping item at the take's level | the Comp card | Solo |
| Improvise (RH, LH roots) | Improv item (the rule) | the Improvise card | Solo, Comping |
| Solo piano, LH voicings or comp rhythm | Solo piano record at the LH pattern's level | the shared voicing / comp-rhythm vocabulary (the voicing types and comp rhythms the take used, the vocabulary Comping and Solo both draw on, SOLO §0 definition 2); the Solo card | **the Comping level**: it rises only from two-hand takes |
| Solo piano, LH bass line under the RH | Solo piano record at the LH pattern's level | Time (the bass line's time); the Solo card | the Comping level |
| Solo piano with an improvised RH (v1.8) | the Solo records of its LH (above) **and** an Improv item from the RH line, by L's improvisation rule | the Solo card **and** the Improvise card in that key (one take) | a second credit of either area from the same component |

- **v1.6 (SOLO v0.6 §10):** Solo piano now has four sub-areas by the LH's role. A Solo-piano Role take credits **the sub-areas its LH pattern and RH content touch**: the LH pattern's home (Bass for a bass line or tenths, LH harmony for voicings or a comp rhythm), plus Bass by an also-record when the pattern is mixed (stride: bass and chords, each by its own component grade; a failed component credits nothing); Chord melody when the RH voices the melody inside the chords; Harmonize when the take reharmonises the tune by a rule. The Solo card and the chip are unchanged; independence I1–I4 runs on the take (shadow).
- **v1.8 (owner 2026-12-17 [A]): one Solo-piano take with an RH improvisation also fills the Improvise Role** for its key. The take keeps **one take id**. Its components are graded apart: the **RH line** of each improvised chorus by L's improvisation rule (the Improvise grader, `src/engine/improv/stageLadder.ts`, a stage ≤ L open to the learner's Improv level) gives the Improvise card its level, at min(the rule's stage, the Improv area level when played) and the take's tempo; the **LH** gives the Solo sub-areas (the v1.6 note). Each area is credited **once, from its own component**: Improv from the RH line, Solo from the LH (and Chord melody / Harmonize as before), never Improv twice nor Solo from the RH line. The areas and the cards read takes by take id, so the one take is one Improv item take and one Solo take, whether it is read through the Solo card, the Improvise card or the area (test S-R12); a separate Improvise-Role take in the same key is another take, and the card keeps the better of the two. It counts for the **improvisation side** of §14.4 only (its `dir` is `improv`, or `both` with clean heads), never the melody side; filling Improvise adds no slot. On the cards: the Improvise row reads `Played clean · in Solo piano`; the Solo row says `melody` or `improvised RH` (§13.2).
- **Repertoire · standards is credited by the tune's count only (§13.6, §14.14),** never by one take.
- **v1.7 (SOLO v0.6 §10.1):** reharmonisation is the Solo-piano sub-area **Harmonize a given melody** (`reharm`, moved whole from Harmony, id kept). A reharmonised Solo-role take credits it like any Solo-role take (the sub-areas its LH pattern and RH content touch, the v1.6 note above), and its card level and keys follow §13.2. It is not a fourth Role.

### 13.6 The tune chip

- **Chip = the tune's level = the lowest card level among the open Roles, each at target tempo** (with the §13.3 rule when a Role opens).
- It is **not** called "complete". It is the tune's level.
- **What counts for the Repertoire rank on the Jazz track (v1.8):** the tune's **count**, not the chip alone. **A tune counts in key K at level L** when every Role open at L (§13.3) is clean in K at L's target tempo (§13.2 item 3), and K was in `freshKeys(L)` when that happened (§14.14). It is then a Repertoire · standards item at L (§12 item 1, SPEC-TRACKS), and at every lower level (the tier rule). A count needs every card ≥ L, so the counted level ≤ the chip; the chip is still the tune's level shown, the count is what the rank reads. Counts are stored with their key and level and never lost.
- **It replaces** the v1.3 rule that a lead-sheet take credits Repertoire · standards, and the Q5 default: a comping chorus alone never marks a tune.
- **Keys (v1.8):** a card level needs no set of keys (§13.2 item 3, closed); the chip follows the card levels. The one key of a count is chosen by §14.14.

### 13.7 Tests (added to §6.1 at build)

- **R1** a Comp take writes a Comping item and the Comp card, never a `solo:` record.
- **R2** a Solo take with an LH voicing pattern writes a `solo:<tuneId>:<tier>` record and vocabulary credit, and never raises the Comping level.
- **R3** a Solo take with an LH bass line writes Solo + Time.
- **R4** an Improvise take writes an Improv item only.
- **R5** a clean take below the level's target tempo raises the top clean tempo but not the card level.
- **R6** chip = the lowest card among the open Roles; a not-yet-open Role is not required; the chip never drops when a Role opens.
- **R7** a ballad's target is the same at every level.
- **R8** a Role card never shows a level above the learner's area level.
- **R9** a protected melody is never served in the Solo Role; the RH improvises.
- **R10** (v1.8) a card level needs no key set: one clean take at L's demands in any key sets the card to L; a take below target covers no key; the tune counts at L in K only when every open Role is clean in K at L (two Roles clean in G and the third in D: no count until one key has all three).
- **R11** Comp and Improvise read `K_I`, Solo piano `K_H`, through `keyTableOf` (no copied table).
- **R12** (v1.8) a clean take outside the open set shows as a check on a dashed tile; a clean take in an open key that does not count now raises the card (and the chip) but never makes a count.
- **R13** a minor tune's Comp and Improvise at L0–L3 are not required and do not hold the chip; at L4 they become required and the chip does not drop.
- **R14** the card's keys use the Drills `KeyTiles` (no second key-tile component; `count` is one tile state in it); the highlighted keys equal `freshKeys` on every card; the used number is never `0`; every key and the per-key rows are their own isolates, no isolate holds a separator; one legend per page; before any take the line is `Start …`, never a zero; a Role not required shows no number.

---

## 14. The jazz Repertoire rank: `standards` (owner 2026-12-15, v1.5)

Owner decisions, 2026-12-15 [A]. This section specifies the Repertoire · `standards` sub-area named in §12 item 1 and fed by the tune chip (§13.6). It adds no pass rule, threshold or XP rule. The rank is the existing tier test of `axisRank.ts`; the one addition is a condition value (`directions`, §14.4) beside the existing `character` condition, with the same shape and the same waiver.

עברית (קצר):
- תת-תחום חדש ברפרטואר: סטנדרטים, רק במסלול הג׳אז. מי שבחר רק קלאסי לא נדרש לו.
- רמה L ברפרטואר הג׳אז = 3 שירים, שהרמה של כל אחד מהם (השבב) היא לפחות L.
- בין השלושה, בתפקיד <bdi>Solo piano</bdi> בלבד: לפחות שיר אחד שבו יד ימין ניגנה את המנגינה (רק מנגינה ברשות הציבור), ולפחות שיר אחד שבו יד ימין אלתרה. אף פעם לא שלושה מאותו סוג. תפקיד <bdi>Improvise</bdi> לא נספר כאן.
- מגוון: מרמה 2 לפחות שני סוגים (בלוז, שיר בצורת <bdi>AABA</bdi> או <bdi>ABAC</bdi>, לטיני או בלדה או מודאלי). מרמה 4 לפחות שני סגנונות נגינה.
- ברמה 8: מהזיכרון, כמו בקלאסי.
- (v1.7, 17.12) לפחות 2 מתוך 3 השירים ברמה L הם שירים שהרמה שלהם עצמם היא לפחות L. השלישי יכול להיות שיר פשוט יותר שנוגן בכל הדרישות של L (טמפו, כל הסולמות, תבנית יד שמאל של L), והוא יכול למלא את מקום המנגינה.
- (v1.7) שיר מתחת לרמה שלך (רמה 3, ואתה ברמה 5): ברירת המחדל "לנגן ברמה 5" (טמפו, סולמות ותבנית של רמה 5), ואז הוא יכול להיות אחד משלושת השירים של רמה 5. קישור קטן "לתרגל ברמה 3": קל יותר, ונספר רק עד רמה 3.
- (v1.7) אין תת־תחום סולו קבוע לשיר. בשלושת השירים של רמה L, הביצועים בתפקיד <bdi>Solo piano</bdi> מכסים לפחות 2 תתי־תחומים של סולו שפתוחים ב־L. האפליקציה מציעה תבנית ליד שמאל מהתת־תחום החלש ביותר, ואפשר להחליף.
- (v1.8, 17.12) כל שיר נספר בסולם אחד בלבד, טרי (§14.14). עומס לרמה: 2 שירים × סולם אחד × התפקידים הפתוחים, 5 ביצועים נקיים לרמה כשיש מקום למנגינה (4 בלי; ברמות 0–1: 2), לעומת 3 יצירות בקלאסי.
- (v1.8, החלטת בעלים 17.12) **2 שירים לרמה** (במקום 3): אחד עם מנגינה ב־<bdi>Solo piano</bdi>, אחד עם אלתור; לפחות אחד מהשניים ברמה שלו עצמו ≥ L; מרמה 2 משני סוגים שונים, מרמה 4 גם בסגנון נגינה שונה, ובכל שתי רמות רצופות כל 3 הסוגים; תת־תחום סולו אחד לכל שיר. 5 ביצועים נקיים לרמה כשיש מקום למנגינה. יעד תוכן: 2–3 שירים עם מנגינה ו־2–3 של אקורדים בלבד בכל רמה, לבחירה.
- (v1.8) **בחירת סולם בדף השיר** (§14.15): הסולמות שנספרים עכשיו מודגשים, סולמות בשימוש מסומנים, ומוצע מראש סולם שנספר. אפשר לבחור סולם שלא נספר: שורה אחת אומרת שהביצוע לא ייספר, אילו סולמות כן, וכפתור מעבר בנגיעה אחת. פונקציה אחת מחשבת את הסולמות גם לדף וגם לרמה.
- כלל המעבר לא משתנה.

### 14.1 Sources (curricula read for the shape, not for numbers)

| Source | What it asks | Used for |
|---|---|---|
| **ABRSM Jazz Piano, Grades 1–5** [M] (syllabus not re-opened this session) | 3 tunes from a published list, each played as the head **plus an improvisation** on its changes, with the candidate's own LH | the count 3 (§14.3); both directions in one exam (§14.4) |
| **ABRSM Jazz Performance Grades, from 2026** [M] (announced; the syllabus text was not opened this session) | 4 tunes from **lists A, B and C** (contrasting styles and forms) | the variety condition (§14.5) |
| **LCM Jazz Piano** [M] | 3 pieces, contrasting, with improvised sections | the count 3 |
| **Manhattan School of Music / Rutgers jazz piano juries** [M] | a set of standards each semester, head and improvised choruses, a ballad and a blues among them, a tune from memory at the top years | both directions, blues + ballad variety, memory at the top (§14.6) |

Every row is [M] (from memory, not opened this session). Before build, each row is opened and replaced by [V] with the URL and the quoted rule; if a row disagrees with this section, the owner is asked before the build, not after.

### 14.2 The sub-area, as a general engine

- **Sub-area `standards`**, area `repertoire`, beside `pieces` and `memory`; `first: 0`; `SUB_SCOPE.standards = { kind: 'O', track: 'jazz' }` (SPEC-TRACKS §2). A learner whose tracks are Classical only never sees or needs it (`subInTrack`); a jazz-only learner never needs `pieces`' classical column. Today no such sub-area exists (`src/engine/subAreas.ts:104-106` holds only `pieces` and `memory`); B10 adds it.
- **Exercise = a tune.** `AxisExercise { id: tuneId, tier: record.level (§1.4), cls, period }` from §14.5. **Pass = the tune chip.** `AxisPass { exerciseId: tuneId, tier: chip (§13.6), cls, period, dir }` (`dir` from §14.4). The chip already carries the target tempo and the Role cards; nothing else is read.
- **One rule shape for every instrument and track with a tunes repertoire.** The engine takes a `TunesTrack` config, data only:
  ```ts
  interface TunesTrack {
    course: CourseId; track: TrackId;           // piano/jazz now; guitar, bass, voice jazz tracks later
    sub: SubAreaId;                              // the Repertoire sub-area it feeds ('standards')
    roles: RoleId[];                             // the instrument's Roles (piano: comp, improvise, solo)
    directionRole: RoleId;                       // the ONE Role whose takes are classified melody / improv (piano: 'solo'; never the Improvise Role)
    memoryFrom: number;                          // 8
    tunesPerLevel: number;                       // n, v1.8: 2 on the piano Jazz track (owner 2026-12-17, §14.3)
  }
  ```
  Guitar's direction Role is its chord-melody / single-line head-and-solo Role; bass plays the head or solos; voice sings the head or scats. Each instrument spec names its Roles and its `directionRole`; the count (§14.3), directions (§14.4), variety (§14.5), memory (§14.6) and the pass rule (§14.7) are the same code. No piano name appears in the rank code (test S-R7).

### 14.3 Level L needs n tunes, each counted at ≥ L

- **v1.8 (owner decided 2026-12-17 [A]): n = `tunesPerLevel` = 2** on the piano Jazz track, a `TunesTrack` parameter (other tracks set their own). The 2 tunes: one whose Solo-piano take is melody-based and one improvisation-based (§14.4); ≥ 1 of the 2 at its own level ≥ L (⌈n/2⌉); from L2 of different classes, from L4 also of different feel families, and over any 2 consecutive levels all 3 classes (§14.5); one Solo sub-area per tune, so 2 a level (§14.12); key freshness unchanged (§14.14). Every rule below is written in n: `need = min(n, available)`, own level ≥ ⌈n/2⌉, both directions when n ≥ 2, Solo sub-areas ≥ min(2, n). The tier test of `axisRank.ts` takes `need` from the tunes config; the classical pieces keep their 3. **Content target (owner):** 2–3 PD-melody tunes and 2–3 chords-only tunes per level, so the learner has a choice (§14.10). Where the text below says 3 tunes, read n = 2.

- The existing tier test (`src/engine/axisRank.ts:145-146`): `need = min(n, available)` (v1.8; was `min(3, …)`), counted over passes with `tier ≥ lo` (`:150`, `above`), with `needKeys = min(2, …)` and the keys rule of §3 unchanged. A tune counts at L when it holds a count ≥ L (v1.8, §13.6, §14.14; the count ≤ the chip); a tune learned at L5 counts at L3 too (`above`).
- **Available** = the verified records (§4.5) whose `level` lies in the tier's range; where fewer than 3 exist, `min(3, available)` asks fewer, and with none the sub-area holds no cell at L (the empty-cell rule, SPEC-TRACKS Q15). That is the gap of §14.9: the rule is right, the library is short.
- **At least 2 of the 3 at their own level (owner 2026-12-17 [A], v1.7):** of the 3 tunes that make level L, at least 2 have their own difficulty level ≥ L (the record's `level`, `tuneLevelOf`, §1.4). The third may be a simpler tune (`level` < L) played to L's full demands: chip ≥ L, so L's target tempo, one fresh key in which every required Role is clean (§14.14, v1.8), and the Solo LH pattern of L. That simpler tune may fill the melody slot of §14.4 (most PD melodies sit at L3–L4, §14.10). `needOwn = min(⌈n/2⌉, available records with level ≥ L)` (v1.8: 2 of 3, or 1 of 2), so a level short of records asks fewer, shown, never silent (the waiver pattern of §14.4).
- **Distinct tunes.** Two records of one tune (a view record, `viewOf`, §2.5) are one tune: the pass carries the parent id.

### 14.4 Both directions: melody and improvisation

**Rule (owner, clarified 2026-12-15):** the rule concerns **only the Solo piano Role**. Among the 3 tunes that count for level L, **at least 1** tune's Solo-piano take is **RH-melody-based** (a PD melody, §14.8), and **at least 1** tune's Solo-piano take is **RH-improvisation-based** (by the improvisation rules open at L). Never 3 melody-only, never 3 improv-only. (v1.8: among the n tunes; the condition applies when n ≥ 2. With n = 2, one tune takes each slot.)

- **The Improvise Role never fills either slot.** Every jazz tune already requires the Improvise Role (RH improvisation over LH roots, §13.1) when Improv is open, so it says nothing about this choice.
- **Why Solo piano only (owner):** it is the hardest Role, and the only one in which melody or improvisation is a choice.
- In the general engine this Role is the track's `directionRole` (§14.2); on the piano it is always `solo`.

**How a take is classified.** By what the take asked and what was graded clean, never by audio guessing:
- The session frame builds the Solo-piano take as a list of choruses, each with its grader: a **head chorus** (graded against the PD melody of `src/content/heads.ts`, the note rule of SPEC-EVIDENCE-RULE, ≥ 95 % notes) or a **solo chorus** (graded by one improvisation rule, `src/engine/improv/stageLadder.ts`, whose stage level is ≤ L and open to the learner's Improv level).
- **head-only** (every chorus a clean head chorus) → `dir: 'melody'`;
- **improvised chorus(es) only**, by an open rule → `dir: 'improv'`;
- **head–solo–head**, all clean → `dir: 'both'`: it may fill either slot, but **one tune fills one slot only**.
- A take with a solo chorus that is not clean counts as `melody` if its head choruses were clean and the take met the Role card's rule for melody; never the reverse inference.
- The pass's `dir` is the union over the clean direction-Role takes at level ≥ L of that tune (a tune played head-only at L3 and soloed at L4 is `both` from L3 up, by its takes at each level).

- Only Solo-piano takes set `dir`; an Improvise-Role take never does (test S-R2).
- **v1.6:** the direction rule is unchanged; which Solo sub-areas a Solo-piano take credits is §13.5's v1.6 note (the sub-areas its LH pattern and RH content touch).

**The check (`dirsOk`, beside `classesOk`):** a choice of the counted tunes exists that gives one tune to the melody slot and a different tune to the improv slot. With 3 tunes and 2 slots this is a two-line search; no matching library.

**Waivers (the `character` pattern, `axisRank.ts:163-168`):**
- **Melody slot waived** at a level where **no available record has a verified PD melody** (`melodySource(t)` false). Today that is every level except L3, L4 and L6 (§14.9). Filling those levels with PD-melody tunes is a content task, not a rule change.
- **Improv slot waived** only where no improvisation rule is open at L (none today: Improv · lines opens at L0).
- **The direction Role not open** (§13.3): no direction-Role take exists, so the condition is waived until it opens. On the piano that never happens on the Jazz track (Solo · `lefthand` opens at L0); other instruments may have it.
- A waiver is shown, never silent: the bar's `missing` list names `'melody'` or `'improv'`, with the next step (memory `never-bare-not-yet`).

### 14.5 Variety (ABRSM lists A/B/C)

Mapped onto the existing character condition (`axisRank.ts:122-133`, `CHARACTER_FROM = 2`, `PERIODS_FROM = 4`), with the record giving the two tags:

- **`cls` (the list):**
  - **C** = Latin, ballad or modal: `feel ∈ {bossa, latin, calypso, ballad, modal}` or `classifyForm` = modal;
  - else **A** = blues form (`form` a blues variant, §1.2);
  - else **B** = song-form standard (AABA, ABAC, ABAB′, rhythm).
  C is decided first, so a ballad in AABA is C and a bossa blues is C.
- **`period` (the feel family) [P]:** swing (`swing`, `bebop`); waltz; Latin (`bossa`, `latin`, `calypso`); ballad; modal; straight-8 (`funk`, `rock`, `pop`).
- **From L2:** the n tunes (v1.8; n ≥ 2) cover at least 2 classes (`classesOk`); **from L4:** at least 2 different feel families (`periodsOk`). Both waived where the available records cannot meet them, as today.
- **v1.8, n = 2 (owner 2026-12-17):** the 2 tunes of L differ in class from L2 and in feel family from L4; and **over any 2 consecutive levels all 3 classes**: from L3, the classes of the tunes counted at L and at L − 1 (the tunes that made each level) together hold A, B and C (`classSpanOk`, beside `classesOk`, reading the previous level's counted tunes). Waived, and shown, where the available records of the two levels cannot cover a class.
- **Known side effect, accepted [P]:** `classesOk` also counts a tune outside the dominant `period` as class C. For standards that reads "a tune in a feel the other two do not share counts as the contrasting list", which is the ABRSM intent; no special case.

### 14.6 From memory at L8

As in classical: the `memory` sub-area (`subAreas.ts:106`, required at L8, optional credit L1–L7) reads a standard's take too. A take counts from memory when it runs with the chart and the melody hidden (the piece coach's run mode, unchanged). At L8 at least one of the 3 standards has a clean direction-Role take from memory [P: one, as the classical L8 rule asks of pieces]. `memory` is S scope, so one memory record covers both tracks; a both-tracks learner needs it once.

### 14.7 The pass rule (frozen, unchanged)

- A sub-area passes a level by all its items, **or** mean ≥ 90 with no item < 80 (`src/engine/passByAverage.ts:14-16`); an item's score = its best clean tempo as a share of its target (`itemScore`), and the target is §13.4's.
- A take is clean at ≥ 95 % notes (SPEC-EVIDENCE-RULE), on each chorus by its grader (§14.4).
- Nothing in §14 changes either number ([[pass-rule-freeze]]).

### 14.8 PD melodies (owner 2026-12-15): the chords-only rule amended

**New rule.** A `StandardRecord` stays chords only, **except** that a record may link a melody when the tune is **verified US public domain**: first published in the US **≤ 1930** (≤ 1931 from 2027-01-01; the year moves with the 95-year term each 1 January). Chords-only otherwise, as before.

- **Where the melody lives:** in `src/content/heads.ts` as a PD head, linked from the record by an optional field `melody?: { headId: string; verification: PdVerification }`. The record holds the link and the verification line, never the notes.
- **The verification line (one per tune):**
  ```ts
  interface PdVerification {
    firstPublished: number;    // the year of first US publication
    notice: string;            // the copyright notice as printed on the period sheet, or 'none'
    renewal?: string;          // renewal entry when known (matters only for 1929–1963 works; not needed ≤ 1930)
    periodSheet: string;       // the source of the notes: the period sheet (IMSLP / Library of Congress / a university collection), URL
    leadSheetAgrees: string;   // the second family: the freedjazz.org typeset lead sheet (owner 2026-12-15, q101) agrees on every bar, or the bars that differ
    checked: string;           // ISO date
  }
  ```
- **Never composed.** The melody is transcribed from the period sheet; the freedjazz.org lead sheet must agree (two families agree: the freedjazz sheet and the period sheet; the owner's private fake book is not a source); a bar where they disagree takes the period sheet's reading and is listed. A Claude-composed or reconstructed melody is never accepted ([[no-claude-composed-music]]).
- **Amendment (owner 2026-12-17): one trusted source is enough.** The two-family rule above is replaced. Two sources are trusted for a PD melody: freedjazz.org's own typeset lead sheets (`.mscz`, read from the file) and the Creole Jazz Band fake book (archive.org `creole_jazz`, tunes written before 1923), besides a period sheet (IMSLP / Library of Congress / archive.org). A tune found in either is taken (still US first publication within `pdCutoff`, still no note altered or composed). Where both sources hold the tune they are compared, and the differences are listed in `leadSheetAgrees`; where only one holds it, `leadSheetAgrees` says no second source was compared. `PdVerification` gains `sources: string[]` (at least one) naming which trusted source(s) the notes come from. T4 asks a record that links a PD melody for one source (any other record keeps two families); T5' and `melodyProblems` require `sources`.
- **A later arrangement is not the source.** A post-1930 edition of a PD tune (a fake book's layout, a later verse or ending) is never copied; only the notes the period sheet prints.

**The conflict, resolved.** Three places say a standard never carries a melody; they now read as the rule above:

| Place | Today | Becomes |
|---|---|---|
| `src/content/heads.ts:66-71` | `CHART_BASIS` "a standard never carries a melody"; the PD jazz-age standards carry changes only | "a standard carries a melody only when it is verified US PD (§14.8), from the period sheet, the freedjazz sheet agreeing; chords only otherwise". The four Tier 1A jazz-age charts get their melody only through the verification line, one at a time |
| this spec §1.1 ("No melody, ever"), §2.6 ("no PD exception"), §13.1 ("the melody never enters the record") | absolute | amended in place to point here (v1.5) |
| `tests/standardsLibrary.test.ts` T5 (`KEYS` = `melody`, `notes`, `head`, `lyrics`, `pitches`; schema declares none) | bans a `melody` key | **T5′:** `notes`, `head`, `lyrics`, `pitches` stay banned at any depth; `melody` is allowed only as `{ headId, verification }`, only when `verification.firstPublished ≤ pdCutoff(today)` (1930 now, 1931 from 2027-01-01), the `headId` resolves to a PD head, and every verification field is non-empty; `schema.ts` may declare `melody?` of that type only. The chord-density and triad-run checks stay as they are (they guard the chord text, not the link) |

**Status 2026-12-16 (content pass, owner q101).** The second family is freedjazz.org's own typeset lead sheet (`.mscz`/PDF, public domain, 52 tunes); the first is the period sheet (archive.org / IMSLP / LoC). The check was run on 2 tunes: What Is This Thing Called Love? (32 refrain bars agree; one tie missing in freedjazz) and I Got Rhythm (bars 1-30 agree; the period sheet prints a 34-bar form with a 2-bar tag, freedjazz a 32-bar form with a 4-bar tag: the form is an owner decision). Neither is linked: only `rhythm-full` has a record. IMSLP files sit behind a bot check and are not fetched; freedjazz has no sheet for St. Louis Blues, Indiana, Whispering or Love for Sale. Details per tune: `melodyCheck` in `pdCandidates.ts`.

**Code and test changes (B11, build later):**
1. `schema.ts`: add `melody?: { headId; verification: PdVerification }` and `PdVerification`.
2. `src/engine/copyright.ts` or the existing PD helper: one `pdCutoff(date)` (US: year − 96 as of 1 January; 2026 → 1930), read by T5′ and by the Solo Role's melody choice (§13.1: melody served only if `melody` is set).
3. `heads.ts`: replace `CHART_BASIS` and `PD_SRC` text; a PD standard's head gets `licence: { kind: 'pd', pd: { … } }` with the verification line; the chart-only PD heads stay chart-only until verified.
4. `tests/standardsLibrary.test.ts`: T5 → T5′ as above, plus a negative case (a 1931 record with `melody` fails before 2027-01-01, with a fixed clock).
5. `tests/heads*.test.ts` (whichever asserts that no standard carries a melody): same change.
6. Memory `standards-chords-only` amended by the owner's 2026-12-15 decision (already in `owner-answers-2026-12-15`).

### 14.9 Difficulty order inside a level

Owner (2026-12-15): standards are ordered by rising difficulty inside a level, as pieces are, through the **same** difficulty engine (`src/engine/piece/pieceDifficulty.ts`, the 700 + 90·L scale), not a new one. Online graded lists calibrate only. Keys are not an input (they come from the rotation); minor only gates.

Two scores per tune, on the piece scale:
- **Melodic `D_mel`** (PD tunes only): `pieceD(windowsOf(pieceFromHead(head), target))` at u = 1, the target of §13.4 at the tune's level. Its existing components already read range, leaps (`leap`), runs, repeated notes and reading load. No new term.
- **Harmonic `D_harm`** [P]: the same window frame (4 bars, hop 2, the 80th percentile), with one tempo-free component `harm` over the base skeleton:
  - `h = 0.25·r + 0.20·n + 0.20·k + 0.15·m + 0.10·q + 0.10·f` [P], each term in 0…1:
    - `r` harmonic rhythm: chord changes per bar ÷ 2 (capped at 1);
    - `n` non-diatonic share: chords outside the window's key centre (`keyAreas`);
    - `k` key-centre moves in the window ÷ 2, a remote move (half step, tritone) counting double;
    - `m` ii–V density: ii–V pairs per 4 bars ÷ 2;
    - `q` chord-type density: distinct chord qualities in the window ÷ 4;
    - `f` form length: log2(form bars ÷ 12) ÷ 3 (a whole-tune term, the same in every window);
  - plus the tempo term of SPEC-TEMPO-ARC `D(b)` at the target tempo, with `n̄` = chord events per beat (the arc's density input).
  - `D_harm = 700 + 90·(8·h) + T(b)` [P]: `h` maps linearly onto L0–L8 until calibrated.
- **Order key [P]:** `D_tune = max(D_mel, D_harm)` for a PD tune, `D_harm` otherwise; ties by form length, then id. The level stays `tuneLevelOf` (§1.4); `D_tune` orders inside it and is checked against it (sim S6: Spearman of `D_harm` against `level` over the canon ≥ 0.7 [P], the residues listed, never auto-relabelled).
- **Calibration [P]:** the weights are fitted only against graded lists (ABRSM jazz tune lists, a graded fake book's index) as labels, with a hold-out, after the canon reaches 3 tunes per level; until then the order is used for offer order only (By topic, By key, §3.3), never for a pass.

### 14.10 Gaps: the content task list

Present verified records per level today (§2.3 P column): L0 1, L1 2, L2 4, L3 4, L4 5, L5 3, L6 0, L7 0, L8 1. Each level needs ≥ 3, with ≥ 1 PD-melody tune where one exists. **v1.8 target (owner 2026-12-17):** 2–3 PD-melody tunes and 2–3 chords-only tunes per level, for choice (the rank asks 2).

| Level | Have | Need | Candidates (level by `tuneLevelOf` at intake; years to verify) |
|---|---|---|---|
| L0 | basic blues | +2 | plain three-chord 12-bar blues heads: PD candidates W. C. Handy's early blues (e.g. Joe Turner Blues, 1915 [U]) if a plain 12-bar strain exists; else chords-only basic-blues tunes [U]. PD melody: possible only through a PD blues |
| L1 | So What, Cantaloupe | +1 | Impressions (1963, same form as So What: an `aliases` record today, so a distinct record is needed), Little Sunflower (1967) [U]. **No PD melody possible** (modal jazz is post-1958): melody slot waived |
| L6 | none | +3 | Body and Soul (**PD**, 1930 [M]; §4 blocker: a bar-level second family), Joy Spring (1954), + 1 from the second wave (Confirmation, Donna Lee, Groovin' High) by `tuneLevelOf` |
| L7 | none | +3 | Cherokee (1938), 'Round Midnight (1944), + 1 (Moment's Notice, Inner Urge) [U level]. No PD melody in the canon at L7: waived unless a PD tune computes to L7 |
| L8 | Giant Steps | +2 | Countdown (1959) and 26-2 (1960) [U]: Coltrane changes as the core. No PD melody: waived |

**PD tunes to verify and add (published ≤ 1930; levels from §2.3):**
- L3: Sweet Georgia Brown (1925 [M]), Oh, Lady Be Good! (1924 [M]), On the Sunny Side of the Street (1930 [M]), But Not for Me (1930 [M]).
- L4: I Got Rhythm (1930 [M]; record present, melody to add), What Is This Thing Called Love? (1929 [M]), Softly, as in a Morning Sunrise (1928 [M]), Star Dust (**1929 [V]**: published as a piano piece by Mills, January 1929, after the 1927 recording; Wikipedia "Stardust (1927 song)", jazzstandards.com), Embraceable You (1930 [M]), Love for Sale (1930 [M]).
- L6: Body and Soul (1930 [M]).
- **From 2027-01-01 (1931):** All of Me (**1931 [V]**: listed among the 1931 songs entering US PD in 2027, ukutabs.com and artistrack.com Public Domain Day 2027 lists), Just Friends (1931 [M]), Out of Nowhere (1931 [M]).
- [M] = from memory, not opened this session; [V] = checked 2026-12-16 at the cited page; [U] = unverified candidate. Every year is re-checked at intake against the Catalog of Copyright Entries and the period sheet's notice (the `PdVerification` line); a tune whose first publication is later than claimed is dropped to chords only.
- **Still no PD melody at L0, L1, L2, L5, L7, L8.** L2 and L5 are the realistic ones: the owner's PD early-jazz tier (≈ 15 pre-1923 tunes, memory `owner-answers-2026-12-15`, St. Louis Blues, Tiger Rag, Indiana, Whispering …) is levelled by `tuneLevelOf` at intake and fills whichever of these levels it lands in.

### 14.12 Solo sub-areas across a level's tunes (owner 2026-12-17 [A], v1.7)

- **No fixed Solo sub-area per tune.** A tune is not tied to one Solo sub-area; each Solo-role take files by its LH pattern and RH content (§13.5, SOLO v0.6 §10.2 item 6).
- **Coverage:** across the 3 tunes that make level L, their clean Solo-role takes at ≥ L cover **at least min(2, n) different Solo sub-areas open at L** (v1.8, n = 2: one Solo sub-area per tune, the two different) (Bass, LH harmony, Harmonize a given melody; Chord melody from L5). A take counts for its **home** sub-area only [P] (the LH pattern's home; Chord melody when the melody is voiced inside the chords; Harmonize when the take reharmonises by a rule); an also-record (a stride take's Bass credit) does not count here, so one stride take never covers two by itself.
- **Waiver:** where fewer than 2 Solo sub-areas are open at L (L0: Bass only), or the Solo Role is not open, the condition is waived, shown on the bar (`missing: 'solo-sub'`, with the next step), never silent.
- **The suggestion:** in the Solo Role the app suggests the LH pattern from the learner's **weakest open Solo sub-area** through the shared rotation engine (the same weak-area emphasis and lead rotation as the drills, memory `spiral-one-engine-two-axes`, `lead-rotation-rule`); the pattern is one of that sub-area's items at the learner's level. The learner may change it; the card shows one line `Suggested: stride (LH harmony)`.
- **Code:** a `solosOk` check beside `classesOk` and `dirsOk` in the same rank code, reading the sub-area of each counted take; the `TunesTrack` config names the instrument's Solo sub-areas (no piano name in the rank code, S-R7).

### 14.13 A tune below your level (owner 2026-12-17 [A], v1.7)

The general rule for any course with a `TunesTrack` (§14.2): a tune whose own level T (the record's `level`) is below the learner's level L on the track.

- **Two ways to play it, chosen on the tune page:**
  - **Play at Level L** (the primary button, the default every time the page opens; the choice is not stored): every Role take asks L's demands: L's target tempo (§13.4), one key that counts for L, every open Role clean in it (§14.14, v1.8), and the Role's content at L (the Comp voicing of L, the Improv rule of L, a Solo LH pattern of L, §14.12's suggestion). A clean take raises the card up to L (lower levels covered by the tier rule). With chip ≥ L the tune can be one of L's 3 tunes as the **one** tune below the level (§14.3: at least 2 of the 3 have their own level ≥ L), and its Solo-role melody take may fill the melody slot (§14.4) when the tune has a linked PD melody.
  - **Practise at Level T** (a small secondary link: easier): takes ask T's demands. The cards rise to T at most, the tune counts for Repertoire levels ≤ T only, and the area items are credited at T as any take (below the learner's level they raise no area level, the existing rule).
- **What the page says (above the Role cards):**
  - **Learned before** (chip ≥ 1): `You learned this tune at Level 3.` / `למדתם את השיר ברמה 3.` (no summary counts; the cards show each Role's level and keys). Then `To count at your Level 5:` and the demands list.
  - **Never played:** `This tune is below your level (Level 3). It can be one of your Level 5 tunes if you play it to Level 5 demands:` and the demands list. Then the rule line: `Up to 1 of a level's 2 tunes may be below it (v1.8, n = 2); it can fill the melody slot` for a tune with a linked PD melody, `Up to 1 of a level's 2 tunes may be below it (v1.8, n = 2)` for a chords-only tune.
  - **The demands list** (three rows): target tempo (`♩160`), one key that counts for Level L, every Role clean in it (v1.8: `One key that counts for Level 5`, sub-line `Highlighted on the cards`, or `Started in D major: Comp and Solo piano are there`; the keys are on the cards, never listed here), and the Solo LH pattern of L (`Suggested: rootless voicings (LH harmony)`). Each row is **met** (a check) when every required Role meets it, else **left** (an open ring) with what is already there (`Comp is there: ♩164`) or the first step (`Start in E♭ major`), never a zero. A legend names both marks.
- **The Role cards** are the same cards (§13.2), at W = L by default; their levels show what was learned (Level 3 each).
- **Not shown** when T ≥ L: the page is the ordinary tune page.
- **Code:** one `belowLevel(record, track, L)` view in the tunes engine (no piano name), read by the page; the rank code of §14.3 stays the only place that counts the tune.

### 14.14 Key freshness: one key per tune, a fresh one (owner 2026-12-17 [A], v1.8)

A general rule of every `TunesTrack` (§14.2), any course and track; no piano name in its code (S-R7, S-R11). It replaces every multi-key demand on a tune and closes §13.2 item 3.

עברית (קצר):
- אף שיר לא נדרש ביותר מסולם אחד. שיר נספר לרמה L בסולם אחד שבו כל התפקידים הפתוחים ב־L נוגנו נקי בטמפו היעד של L.
- הסולם צריך להיות טרי: קודם סולמות שעוד לא שימשו שום שיר שנספר (בכל הרמות עד עכשיו); אם אין, הסולמות ששימשו הכי מעט; אם הם פחות מ־3, מוסיפים את הבאים בתור, עד 3 לפחות.
- שיר שנספר שומר על הספירה. סולמות אחרים מותרים לתרגול: הם מעלים את כרטיסי התפקידים ואת התגים, לא את הרמה ברפרטואר.

**14.14.1 The rule**

- **The key of a count.** Key = tonic + mode: G major and G minor are two keys.
- **U** = the multiset of the keys of every count the learner holds in this `TunesTrack` (all levels so far; one entry per count, §13.6: a tune counted at L3 in F and again at L5 in D adds F and D).
- **The tune's open set `O(T, L)`** = the intersection, over the Roles required for that tune at L (§13.3, with Q6 for a minor tune), of each Role's key list at L for the tune's mode, read through `tuneKeyTarget(record, sub, L)` (never a copied table). On the piano `K_I(L) ⊆ K_H(L)` at every level, so the set is `K_I(L)` when Comp or Improvise is required and `K_H(L)` when only Solo piano is (a minor tune at L1–L3). An empty set: the tune does not count at L (§13.3 Q6).
- **`freshKeys(T, L)`**, the keys in which a new count of T at L may be made:
  1. the keys of `O(T, L)` not in U (unused), if there is at least one;
  2. else the keys of `O(T, L)` with the lowest count in U; while that set holds fewer than 3 keys, the keys with the next count are added, until it holds ≥ 3 or `O(T, L)` is used up.
  The unused set of step 1 is taken as it is (Q7).
- **A count** is made when the take that completes "every Role open at L clean in K at L's target" is played, and K is in `freshKeys(T, L)` at that moment. The count is stored `{ level: L, key: K, at }` on the tune's pass record (`rep:<sub>:<tuneId>`, its `key` field = the key of the highest count) and K joins U.
- **Never lose** (memory `never-lose-progress`): a count, once made, stays, whatever U becomes later. The rule applies only to new counts. A tune that counted before v1.8 keeps its count; its pass key enters U.
- **Free keys.** Any other key may be practised freely: its clean takes raise the Role cards (and so the chip, §13.2) and the badge families that count keys, never the rank. The card says so through the grid (no highlight on that tile); no warning text.
- **Unchanged:** the rank per level (§14.3–§14.7, §14.12): n tunes (`tunesPerLevel` = 2, owner 2026-12-17), ≥ ⌈n/2⌉ = 1 at its own level ≥ L, ≥ min(2, n) Solo sub-areas across them, both directions in the Solo role, variety, from memory at L8. Those conditions read the tune's Role takes as before; only the count needs the one fresh key. Minor tunes before minor keys open: §13.3 Q6 unchanged.
- **Code:** `src/engine/tunes/fresh.ts`: `usedKeys(counts)`, `openKeys(tt, record, L, requiredRoles)`, `freshKeys(open, used)`, `countOf(tune, L, takes, fresh)`; read by `tuneStates` / `tunesPasses` (rank.ts) and by the card grid. The rank code stays the only place that counts.

**14.14.2 Worked example (a learner who plays major tunes only)**

| Level | Open set `K_I` | U before | Keys that count | Note |
|---|---|---|---|---|
| L0 | C | none | C | one open key: all three tunes count in C |
| L1 | C, F, G | C ×3 | F, G (unused) | after F and G: lowest count F, G (2 keys), widened by C to 3 keys |
| L4 | C, G, F, D, A | C ×4, F ×2, G ×2 [example] | D, A (unused) | then, both used once: D, A, + F and G (count 2) |
| L5 | + B♭, E♭ | + D, A | B♭, E♭ (unused) | |

**14.14.3 The Solo-improv take** (§13.5 v1.8): one Solo-piano take with an improvised RH, clean in K at L, makes both the Solo and the Improvise Roles clean in K at L (each at its own component's level). With a clean Comp take in K, the tune counts.

**14.14.4 The load per level, against classical**

Minimum clean whole-form takes per level (every take passes; a take is one chorus, head–solo–head three). Roles open on the piano's Jazz track: Improvise and Solo piano from L0, Comp from L2 (`roleOpensAt`).

| Level | v1.8, n = 2 (owner 2026-12-17) | n = 3 (for comparison) | v1.7 proposal (n = 3, every open key, every Role, major tunes) | Classical pieces |
|---|---|---|---|---|
| L0–L1 | 2 (one Solo-improv take per tune fills Solo and Improvise; melody slot waived) | 3 | 12 (L0), 18 (L1) | 3 |
| L2 | 4 (Comp + Solo-improv per tune; melody slot waived) | 6 | 27 | 3 |
| L3, L4, L6 (melody slot open) | **5**: tune A Comp + Solo melody + Improvise, tune B Comp + Solo-improv (4 if A's Solo take is head–solo–head) | 6–7 | 33, 51, 96 | 3 |
| L5, L7, L8 (melody slot waived) | 4 (L8: one from memory) | 6 | 72, 108, 108 | 3 |
| **L0–L8 total** | **35** (32 with head–solo–head) | **48–51** | **525** | **27** |

**Counted tunes against the 24 keys** (12 major + 12 minor; one count per tune per level, so n × 9 counts over L0–L8): n = 3 gives 27 counts, n = 2 gives 18. The open sets are small at first (`K_I` L0: C only; L1–L3: 3 major keys, no minor), so both values repeat keys early, and freshness spreads the counts once more keys open (L4 on). Bounds only: with n = 2 (decided) at most 18 counts < 24 keys, so at least 6 keys never hold a count (with n = 3, 27). Freshness puts the 18 on as many different keys as the open sets allow. The actual spread depends on the tunes' modes; sim S7 measures it. Keys without a count stay free practice on the cards.

- v1.7 column = 3 tunes × (Comp `|K_I|` + Improvise `|K_I|` + Solo `|K_H|`) at L, the major lists; minor tunes would be similar from L4.
- A jazz take is short (one 32-bar chorus ≈ 1 min at ♩120; head–solo–head ≈ 3 min); a classical piece is one clean run, but each piece is longer and slower to learn. So with n = 2 a jazz level asks about 1.3 to 1.7 times the clean runs of a classical level (4–5 against 3), each run shorter: about the same load [P, an estimate, no data yet].
- A minor tune at L1–L3 needs the Solo role only (Q6), so a level with minor tunes asks fewer takes.
- Totals: n = 2: 2 + 2 + 4 + 5 + 5 + 4 + 5 + 4 + 4 = 35; n = 3: 3 + 3 + 6 × 7 = 48 to 51; v1.7: 12 + 18 + 27 + 33 + 51 + 72 + 96 + 108 + 108 = 525 (L0–L1 without Comp).
- **Sim S7 [P]** (`scripts/sim/standards-fresh.ts`, real functions): a learner who passes every take, at n = 2 and 3, mixed major and minor tunes from the canon: counts per key by L8, the keys never counted, and that `freshKeys` is never empty for a tune with a non-empty open set.

### 14.15 Key choice on the tune page (owner 2026-12-17 [A], v1.8)

Before a take the learner chooses the key. The page shows it with the same tiles as the cards (`KeyTiles`, §13.2), for the tune as a whole at the level being played (W):

- **The tiles:** the tune's open set `O(T, W)` solid, the others dashed; the keys in `freshKeys(T, W)` highlighted, `Counts for Level 5`; keys used by counted tunes carry the small number (how many). Other open keys are plain.
- **Pre-selected:** a suggested counting key, chosen inside `freshKeys` by the shared rotation, the weakest key first (keyMastery, the cap of [[all-12-keys]]); among equals, a key where the tune's other Roles are already clean, so one key completes first (§13.2 next-step line). The selected tile carries the selection outline; the line under the grid reads `B♭ major counts for Level 5.` / `סי♭ מז׳ור נספר לרמה 5.`.
- **Any key may be picked.** A key outside `freshKeys` is allowed; the line then says why it will not count, names what does, and offers the switch:
  - EN: `D major is already used by What Is This Thing Called Love?: this take won't count toward Level 5. Keys that count: B♭, E♭.` + the button `Switch to B♭ major`;
  - HE: `רה מז׳ור כבר בשימוש של What Is This Thing Called Love?: הביצוע הזה לא ייספר לרמה 5. סולמות שנספרים: B♭, E♭.` + `לעבור לסי♭ מז׳ור`;
  - each key and the tune name are their own isolates; the commas are outside every isolate; with two or more tunes on the key, the first is named and `and 2 more` follows;
  - a key outside the open set: `F♯ major is not open at Level 5: this take won't count toward Level 5. Keys that count: …`;
  - the tune already counted at W: no highlight; the line reads `This tune counts for Level 5 in E♭ major. Other keys are practice.`
- The take's Role and tempo come from the page as before (the Role's button, W's target).
- **One function:** the highlight, the suggestion, the line and the rank's count all read `freshKeys(T, W)` (§14.14.1, `src/engine/tunes/fresh.ts`); the page never computes keys itself (S-R14).
- **Mockup:** `docs/mock-jazz-tune-card.html` frames 6 and 7 (All the Things You Are, a Level-5 learner; the suggested key, then a used key with the switch).

### 14.11 Build (B10–B12, after B1–B3) and tests

- **B10** the sub-area: `subAreas.ts` row, `SUB_SCOPE` O-jazz, the `TunesTrack` config for piano, the `directions` condition and `dirsOk`, `cls` / `period` from the record.
- **B11** PD melodies: §14.8 items 1–6.
- **B12** difficulty order: `D_harm`, the order key, sim S6.
- **Tests (added to §6.1):**
  - **S-R1** level L counts 3 distinct tunes with chip ≥ L; a view record counts as its parent.
  - **S-R2** 3 melody-only tunes fail at a level with a PD-melody source; 3 improv-only tunes fail; a head–solo–head tune fills one slot only (2 `both` + 1 `melody` passes; 3 `both` passes; 2 `melody` + 0 `improv` fails); an Improvise-Role take never sets `dir`, so 3 tunes with Improvise cards and melody-only Solo takes fail.
  - **S-R3** the melody slot is waived, and shown as waived, at a level whose available records hold no PD melody.
  - **S-R4** from L2, 3 tunes of one class fail where the available records allow 2; from L4, one feel family fails likewise.
  - **S-R5** a classical-only learner's rank never reads `standards`.
  - **S-R6** L8 needs a from-memory take; `passByAverage` numbers unchanged (imports, no copies).
  - **S-R7** the rank code names no piano Role: a fake `TunesTrack` (bass, roles head/solo) passes S-R1–S-R4.
  - **S-R8** (v1.7) 3 tunes with chip ≥ L of which only 1 has `level` ≥ L fail where 2 such records are available; 2 with `level` ≥ L + 1 simpler tune at chip ≥ L pass, and the simpler tune may fill the melody slot; with only 1 record at ≥ L available, 1 suffices and the waiver is shown.
  - **S-R9** (v1.7) 3 tunes whose Solo-role takes all home in one Solo sub-area fail at a level with ≥ 2 open; a stride take's Bass also-record does not make a second; waived at L0; the suggested LH pattern comes from the weakest open Solo sub-area through the shared rotation and the learner's change is kept.
  - **S-R10** (v1.7) a Level-5 learner on a Level-3 tune: the page defaults to Play at Level 5; clean Level-5 takes raise the cards to 5, and all three Roles clean in one key that counts for Level 5 make the count and the tune counts as L5's one below-level tune; a Practise-at-Level-3 take never raises a card above 3 and the tune never counts at 4 or 5 from it; the rule line names the melody slot only when the tune has a linked PD melody; no demand row shows a zero.
  - **S-R11** (v1.8) key freshness, `fresh.ts`, real functions: (a) **unused first:** U = {C, F, G}, a major tune at L4 (open C G F D A): `freshKeys` = {D, A}; every Role clean in G at L4 makes no count, in D it counts; (b) **lowest tier:** U = every open key once plus C → {G, F, D, A}; (c) **widen to ≥ 3:** U = C 1, G 1, F 2, D 2, A 3 → {C, G, F, D}; a 1- or 2-key open set gives the whole set; the unused set is not widened (Q7); (d) **never lose:** a count made in D stays when D later leaves `freshKeys` and when U grows; a pre-v1.8 pass keeps its count and its key enters U; (e) **practice keys don't count:** clean takes in an open key outside `freshKeys` raise the cards and the chip, write no count and no rank pass; (f) G and G minor are two keys; another `TunesTrack`'s counts are not in U; (g) `O(T, L)` = the intersection of the required Roles' lists through `tuneKeyTarget` (a minor tune at L3: `K_H` only; at L0: empty, no count); (h) the counting key needs all open Roles clean in that one key (two Roles in G, one in D: no count); (i) a fake bass `TunesTrack` passes (a)–(h) (no piano name).
  - **S-R12** (v1.8) a Solo-piano take with a clean improvised chorus in K at L fills the Improvise card in K at min(the rule's stage, Improv level) and the Solo card from the LH; the Improv area gets exactly one take record with that take id and Solo records come from the LH only; re-reading the same take id through the Solo card, the Improvise card and the area adds nothing; its `dir` is `improv` (or `both` with clean heads), never fills the melody slot alone; a head-only Solo take and a take whose improvised chorus is not clean fill no Improvise; with a clean Comp take in K the tune counts at L in K from 2 takes; the cards' rows read `in Solo piano` and `improvised RH`.
  - **S-R13** (v1.8) `tunesPerLevel` n = 2: two tunes pass L3 (one melody, one improv, two classes, one at own level ≥ L, two Solo sub-areas, one each); one tune fails; two of one class fail from L2; two of one feel family fail from L4; L3 with classes {A, B} after L2 with {A, B} fails `classSpanOk`, after {B, C} passes; waived and shown where the records cannot cover a class; the S-R1–S-R10 cases run at n = 2 (read as n); the classical pieces' need stays 3; no literal 3 or 2 in the rank code (read from the config).
  - **S-R14** (v1.8) key choice (§14.15): the page's highlighted keys, its suggested key and the rank's accepted keys come from the one `freshKeys` call (a test renders the picker and compares with `freshKeys`, then plays a take in each highlighted key and in one used key: the rank counts exactly the highlighted ones); a used key may be picked and shows the line with the tune that uses it and the keys that count, each key its own isolate, separators outside; the switch puts the suggested counting key; the suggestion is a counting key, the weakest first through the shared rotation.
  - **T5′** as §14.8.
