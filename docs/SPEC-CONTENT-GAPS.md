# SPEC — Content gaps: real content at every tier T0–T8 in every skill area (v2, 2026-12-11)

Doc status: draft — v2: re-planned against the owner's per-tier minimums (8 levels × 12 keys / 50 distinct fresh items / 12 levels) with supply counted across every source (drills, piece spans, charts, licks, generators, variants); new §7 "Pieces as evidence for every area" (every course and area, detectors that exist and to build, measured library supply); new §8 piece spans and passages as round items (planner, runner, record, `validComposition`); waves and chunks rewritten; places the 86 unplaced Ear topic levels; sets the per-area offer ceiling (H11); spec-check round 1 applied, 5 owner questions; supersedes SPEC-SKILLS-FIX §5 once accepted; spec only, nothing built (2026-12-11)

**Reads with:** SPEC-SKILLS-FIX v2 (SF; §5 is replaced by this doc, K13 is chunk A2 here; round mechanics §1.3–§1.6), SPEC-VARIATIONS v1 (VAR; the variant supply rule, §6 there), SPEC-AMBIENT-EVIDENCE v2 (AE; everyday form from piece takes, echo games as By ear fresh items), SPEC-REPERTOIRE-READING (REP; transfer records, reading windows), SPEC-CONTENT-REGISTRY v1 (CREG, on `redesign-v2`; every new level enters through its descriptor, §2.2–§2.3), SPEC-PROGRESS-MODEL v12.18 (PM; the Level 0–8 scale §2.4, Ear tiers §3.1–§3.4, the offer gate §15), SPEC-SKILL-MAP v7 (SM; the G→T rule), SPEC-AREA-MEASURE v1.3 (AM; round kinds, By ear §3.4), AUDIT-SKILLS-MEASUREMENT §1.0 / §4 (`.claude/docs-src`).
**Code pin:** `skills-fix` merged into this branch at `7753e9b30`. Line numbers are from that commit. Supply numbers (§6, §7) were measured on 2026-12-11 by running the code (`figuresOfLibrary`, `loadLibraryPiece`, `generate()` over 1000 seeds); scratch scripts, not committed.

---

## 0. Summary

### 0.1 What changed from v1

v1 asked for "≥ 3 exercises per tier" and wrote 373 drill levels. The owner set real minimums on 2026-12-11 and asked
that supply be counted across every source, with **pieces as a major source** and drills written only for what is left.

| Kind of area | Minimum per tier (owner, approved) | Unit counted (§6.2) |
|---|---|---|
| Key-based (Technique, Harmony, Comping, Solo piano, Chord-melody, Improvisation, Lines & harmony; voice Pitch, Range, Harmony, Improvisation by default, §9 Q1) | 8 levels, each in 12 keys | **96 cold items**: a 12-key drill level = 12; a piece span or passage = 1 (it has one key); a chart-derived level = 12 |
| Fresh-items (Sight-reading, By ear) | a generator giving ≥ 50 distinct items | distinct key-free fingerprints over 1000 seeds, plus never-seen library passages |
| No-key (Time, Touch, drums areas, voice Time and Expression) | 12 levels | levels; a span = 1; a variant unit = 1, at most 4 (VAR §6) |
| Repertoire (performance) | not in the owner's table | pieces per tier: ≥ 8 by default (§9 Q3) |
| Ear & theory (quiz) | not in the owner's table | treated as fresh-items: ≥ 50 distinct questions per tier, and 2 ≤ \|E\| ≤ 6 topic levels (`earTierContent`) |

### 0.2 The new totals

| Item | v1 | v2 |
|---|---|---|
| New levels to write | 373 | **1 063** (A 135 · B 383 · C 462 · D 83): 919 to reach the minimums in key-based, no-key and Ear areas (§6.4) + 144 generator, reading and Repertoire levels kept from v1 (§6.5, §6.6) |
| Of the required supply (level-equivalents), from existing drills | — | 1 114 |
| … from piece spans and passages (library) | — | 164 (piano 142, guitar 22): an **upper bound** until P0 measures detector precision and P2 / P3 exist; below 0.9 precision the span count is discounted and A2, A3, C1 grow by the difference (re-counted by `supplyOf`) |
| … from charts (songbook's 40 PD songs, real tunes, heads) | — | 60 |
| … from variants (VAR, capped; counted = used toward the minimum, not the capacity) | — | 81 (needs VAR V3–V4) |
| … from licks | — | 0 (the lick book ranks nowhere; lick families are already drills) |
| Fresh-items generators to add or salt | — | 21 area × tier cells (§6.5) |
| Ear topic levels placed (§2) | 86 | 86 (unchanged) |
| Owner questions | 8 (answered) | 5 new (§9) |

The rise is honest: the owner's minimum is 4 to 32 times v1's "≥ 3". Most of it is voice (356 remainder) and drums (206), which
have no piece library and no Touch variants to lean on. Piano, which has 360 library pieces, needs 97 new drill
levels beyond the Ear work, mostly Time and Solo piano at T0–T2, where pieces carry few spans.

**Owner rules applied:** every area meets its minimum at every tier T0–T8; no "uncounted until content exists"; no "by
design" hole (guitar Chord-melody T0–T4 is filled, §1.4); voice gets a T8 (§1.3); pieces first, drills for the rest.
Wave order follows the owner's course order of 2026-12-11: **A = piano + Ear, B = voice, C = guitar + drums, D =
bass.** Tables below use the same order.

**The tier scale (PM §2.4, SM G→T rule, `tiers.ts:44`):** T0 ≈ before grade 1 (ABRSM / Trinity Initial, RSL Debut) · T1 ≈ G1 · T2 ≈ G2–3 · T3 ≈ G4 · T4 ≈ G5 · T5 ≈ G6 · T6 ≈ G7 · T7 ≈ G8 · T8 ≈ beyond grade 8 (diploma level; for jazz: professional vocabulary at tempo, all 12 keys).

**Content rules (memory files, binding on every row):**
- `only-verified-theory`: rows cite a syllabus fact, a named method, or a repo canon doc. Harris material only as already verified in the repo (`harris-answers-2026-11-23`, `canon-piano-decisions`). Anything else goes to §5.
- `no-claude-composed-music`: no new melody or piece is written. New material is either (a) generated from a canonical pattern by an existing generator (scales, voicings, comping rhythms, rudiment combinations, reading generators, call-and-response from scale-degree rules), (b) a public-domain melody already in `content/songbook.ts` (never its `own: true` tunes), or (c) a PD score already in the repo library (`content/library/`, `content/library/guitarMutopia.ts`), each with its US PD basis (`us-copyright-law`). Sung practice melodies (owner 2026-11-27) stay the one allowed app-written exception.
- `all-12-keys`: every key-based family runs in 12 keys. Exceptions are only the open-string beginner levels (fixed keys, as `g-first`, `b-first` today) and PD pieces (their own key).
- `voice-leading-default`: every new progression level uses minimal motion (inversions at T1+).
- `curriculum-flow-rule`: each new level extends a family that already owns that tier band, so the path does not hop topics; every tier gets ≥ 3 success items.
- New content enters through the CREG descriptor (`ContentItem` with `areas`, `tier { basis: 'syllabus:' | 'anchor:' | 'owner' }`, `source`, `measure`). If CREG is not built when a chunk starts, the chunk adds the level to the family catalogue as today and records the descriptor fields in the level's comment so the C-migration picks them up unchanged.

---

## 1. The gap tables

**v2: these are the named first rows of the remainder.** The binding count per area × tier is §6.4 (minimum − supply
from every other source). The rows below are written first; a chunk then fills to the §6.4 count with the ports named
in §6.4's "Fill from" column. v1 rows that other sources now supply are **dropped**:

| Dropped v1 rows | N | Supplied by |
|---|---:|---|
| piano Touch T5–T8 (`control` touch spans as levels) | 11 | library touch spans counted directly (§7.1 Touch, §8): no level needed |
| piano Comping T0–T1 (`k-pop`) | 6 | chart-derived levels from the songbook (§7.1 Comping, chunk P4) |
| piano Time T3, T5, T7, T8 | 7 | rhythm spans (P3, tiered from T3) + Time variants (VAR) |
| piano Sight-reading (all A4 rows) | 11 | the seeded `k-read` generator (≥ 1000 distinct per tier) + reading windows |
| piano By ear T4, T5 | 2 | `k-ear` / `k-phrase` already ≥ 50 distinct |
| guitar Comping T0–T1, T5–T6 | 12 | chart-derived levels (songbook, pop charts, jazz heads) |

Dropped rows: 49. Kept v1 rows: 324, of which 180 fall inside §6.4's remainder (key-based, no-key and Ear areas) and 144 are fresh-items or Repertoire rows (counted in §6.5 and §6.6). The §6.4 fill adds 739 beyond the kept rows: 180 + 739 = 919 remainder levels, plus the 144 = **1 063 new levels**.

Columns: **Tier** · **Now** (exercises today) · **Add** (family + parameters) · **N** (new levels) · **Source** · **Ch** (chunk, §4). "Port of X" = the same generator spec kind, moved to another instrument or tier with new parameters (tempo band, key set, voicing, meter, density). Families named in `code` exist today.

### 1.1 Piano & keys (wave A)

| Area | Tier | Now | Add | N | Source | Ch |
|---|---|---|---|---|---|---|
| Touch | T0 | 1 | `control`: f / p on a five-finger figure, one hand; loud–soft echo between the hands | 2 | Trinity Piano Initial (f, p, legato / staccato in the set pieces) | A3 |
| Touch | T1 | 1 | `control`: crescendo up / diminuendo down a five-finger figure; melody f over a single-note LH p | 2 | Trinity Piano G1 | A3 |
| Touch | T5 | 2 | `k-pedal`: change the pedal with the harmony on a waltz LH (span of Chopin Op. 69/2, repo library) | 1 | PD score in repo; ABRSM G6 pedal use | A3 |
| Touch | T6 | 1 | `control`: chorale top voice sung out, inner voices p (unseen Bach chorales in repo); melody and accompaniment in one hand (Mendelssohn Op. 19/6, Op. 30/6 spans) | 2 | PD scores in repo (`bach-chorale-*`, `mendelssohn-*`) | A3 |
| Touch | T7 | 0 | `control` levels 17–20 as touch spans (`library/techSpans.ts`): Chopin Prelude Op. 28/4 (pp repeated LH chords under the melody), Liszt Consolation 3 (cantabile + pedal), Schubert D899/3 (melody over triplets in one hand), Brahms Op. 118/2 (inner voices). Measured: top-voice velocity margin, pedal changes | 4 | PD scores in repo; owner Q5 (SF) "Touch to Level 8 with PD études" | A3 |
| Touch | T8 | 0 | `control` 21–24, same span kind: Chopin Op. 25/1 (top voice inside arpeggios), Op. 25/2 (pp at speed), Debussy Clair de lune (1905: layered pp, pedal), Debussy Arabesque 1 (1891) | 4 | PD in US (pre-1929 publication), files in repo | A3 |
| Time | T0 | 0 | `k-rhythm` kr-pulse: quarters on one key with the click (♩60–80); quarters + halves after a count-in; play 1 and 3, rest 2 and 4 | 3 | SF §5.3 K13; `timing-cue-always` | A2 |
| Time | T1 | 0 | `k-rhythm`: 8ths over the click; 1-bar call, answer in time on beat 1; click drops out 1 bar of 4 | 3 | SF K13; `sparse-click-proposal` | A2 |
| Time | T2 | 2 | `k-rhythm`: switch straight 8ths ↔ triplets each bar | 1 | port of `kr-sub` | A2 |
| Time | T3 | 1 | `k-rhythm`: click on 2 and 4 only, swing 8ths on a scale; 3/4 with the click on 1 | 2 | `sparse-click-proposal` (owner 2026-11-27: 2&4 / 1&3 / 1-only) | A2 |
| Time | T5 | 2 | `k-rhythm`: click on 1 only, ♩120+ | 1 | same | A2 |
| Time | T7 | 1 | `k-rhythm`: click every 2 bars, swing 8ths ♩200+; `k-odd`: 9/8 (2+2+2+3) shells, click on group starts only | 2 | same; port of `od-shell` | A2 |
| Time | T8 | 1 | `k-rhythm`: click on 1 every 4 bars ♩260–300; metric modulation ♩ = ♩. (port of `b-poly`) | 2 | port of `b-poly` (bass T8) | A2 |
| Harmony | T1 | 2 | `cadences`: I–IV–V–I with inversions, hands together, 12 keys | 1 | RCM Piano Technique L2 (cadences); `voice-leading-default` | A5 |
| Comping | T0 | 0 | `k-pop`: whole-note root-position triads I–IV–V–I with the band; half-note I–vi–IV–V; LH root + RH triad in whole notes | 3 | SF K13; Trinity Rock & Pop Keys Initial (chord charts) | A2 |
| Comping | T1 | 0 | `k-pop`: quarter-note block chords on I–IV–V; the waltz (root, chord, chord); I–IV⁶₄–V⁶ voice-led | 3 | Trinity Rock & Pop Keys G1; `voice-leading-default` | A2 |
| Solo piano | T0 | 1 | `k-lh`: LH root on beat 1 under a five-finger PD melody; LH open 5th drone under the melody (songbook: Ode, Mary, Twinkle) | 2 | PD songbook; Hal Leonard Student Piano Library 1 texture | A5 |
| Improvisation | T0 | 1 | `k-impro`: drone improv on degrees 1–3; copy a 2-note call, change one note | 2 | Trinity Rock & Pop session skills (improvising, from Initial); `k-impro` canon | A5 |
| Improvisation | T1 | 1 | `k-impro`: black-key pentatonic over a drone; 2-bar question / answer on C pentatonic | 2 | same | A5 |
| By ear | T0 | 2 | `k-ear`: same / higher / lower, then play it | 1 | ABRSM aural Initial–G1 (echo) | A4 |
| By ear | T1 | 1 | `k-ear`: echo a 3-note motif in another key; find the tonic of a PD tune, play its first phrase | 2 | ABRSM aural G1; songbook | A4 |
| By ear | T3 | 1 | `k-ear`: a 4-bar PD folk melody; bass line of I–IV–V–I with inversions | 2 | ABRSM aural G4; songbook | A4 |
| By ear | T4, T5 | 2, 2 | `k-phrase`: 2-bar phrase with a chromatic approach (T4); `k-ear` two parts, minor (T5) | 2 | ABRSM aural G5–6; port of `ph-appr` | A4 |
| By ear | T7 | 2 | `k-phrase`: 4-bar bebop phrase with enclosures | 1 | Levine, *The Jazz Theory Book* (enclosures); port of `b-phrase` T7 | A4 |
| Sight-reading | T0 | 1 | `k-read`: middle-C position, quarters / halves, one hand; hands alternate in C position | 2 | ABRSM published sight-reading parameters (Initial) | A4 |
| Sight-reading | T1 | 2 | `k-read`: G position | 1 | ABRSM G1 parameters | A4 |
| Sight-reading | T3 | 2 | `k-read`: both hands in 3/4 and 6/8 | 1 | ABRSM G4 parameters | A4 |
| Sight-reading | T4 | 1 | `k-read`: minor keys, accidentals, 16ths; lead sheet (LH roots + RH melody) | 2 | ABRSM G5 parameters; SF W2a | A4 |
| Sight-reading | T5 | 1 | `k-read`: keys to 4 ♯/♭, syncopation; lead sheet with shells | 2 | ABRSM G6 parameters | A4 |
| Sight-reading | T6 | 2 | `k-read`: unseen 4-voice chorale on two staves (repo chorales) | 1 | ABRSM G7; PD scores | A4 |
| Sight-reading | T7 | 1 | `k-read`: 2-voice contrapuntal reading; lead sheet with rootless voicings | 2 | ABRSM G8 parameters; Levine *The Jazz Piano Book* (rootless A/B) | A4 |
| Repertoire | T0 | 1 | `k-classic`: Türk Handstücke 1–3 (1789), Beyer Op. 101 Nos. 38–40 (two levels) | 2 | PD scores in repo library | A5 |
| Repertoire | T1 | 1 | `k-classic`: Gurlitt Op. 117 Nos. 1–2 | 2 | PD scores in repo library | A5 |

Piano: **65 levels.**

### 1.2 Ear & theory (wave A)

The 86 placements of §2 also fill cells (Rhythm T7, Theory T0 one, Theory T5, Sight-reading T5). New topic levels below cover the rest. All new items are quick answers (≥ 3 choices) unless marked; every `(area, tier)` keeps 2 ≤ |E| ≤ 6 (`tests/earTierContent.test.ts`).

| Area | Tier | Now | Add (topic: new level) | N | Source | Ch |
|---|---|---|---|---|---|---|
| Theory | T0 | 0 (+1 by §2) | `note-values`: longer or shorter — whole, half, quarter; `interval-number`: step, skip or same | 2 | RCM Theory Preparatory (note values, steps and skips) | A7 |
| Sight-reading | T0, T1, T3 | 2 each | `sight-read` params (clef × length × motion): 3 notes by step, treble (T0); 5 notes, bass clef, steps + skips (T1); ledger lines in both clefs, 6 notes (T3) | 3 | existing `sight-read` anchors; ABRSM theory G1–G4 (ledger lines) | A7 |
| Sight-reading | T6, T7, T8 | 2 each | `sight-read`: alto clef melody in minor (T6); tenor clef with accidentals (T7); `transposition`: F and E♭ instruments, concert pitch of a 2-bar line (T8) | 3 | ABRSM theory G5–G8 (alto / tenor clef, transposing instruments) | A7 |
| Harmony | T0, T1 | 2 each | `odd-chord`: odd one out of 4, major vs minor in close register (T0); broken and inverted, 4 choices (T1) | 2 | existing anchors (ABRSM G1, RCM L1) | A7 |
| Improvisation | T0 | 0 | `call-answer`: which answer copies the call (3 choices); which answer keeps the call's rhythm; which one-note answer lands home | 3 | Trinity Rock & Pop session skills (improvising from Initial); PM §3.4 anchor | A7 |
| Improvisation | T4 | 0 | `call-answer`: which 2-bar answer fits I–IV–V (decoys: a wrong note, a wrong rhythm); the answer that moves the call's motif; the 4-bar answer that lands on the 3rd | 3 | [S] ABRSM Jazz aural call-and-response G1–G5 (PM §3.4) | A7 |
| Improvisation | T5 | 0 | `call-answer`: 4-bar answer over ii–V–I landing on a chord tone; answer in minor; answer that resolves a held tension | 3 | [S] ABRSM Jazz G5 4-bar answer (PM line 1004) | A7 |
| Improvisation | T6 | 0 | `call-answer`: blues answer on guide tones; answer with the blue note on IV; displaced-rhythm answer | 3 | [A] Levine *Jazz Theory Book* (guide tones) | A7 |
| Improvisation | T7 | 0 | `call-answer`: answer over the rhythm-changes bridge (secondary dominants); enclosure into the target; minor ii–V answer | 3 | [A] Levine (enclosures); owner Q5 asked to decide 7–8 after T6 (§5 Q3) | A7 |
| Improvisation | T8 | 0 | `call-answer`: answer over a modulating ii–V chain; the answer that uses ♭9 / ♭13 on V (`dominant-tensions-2026-12-08`); the call's motif in a new key | 3 | [A] owner tension rule 2026-12-08; Levine | A7 |

Ear: **28 new levels** + 86 placements.

### 1.3 Singing (wave B)

**Voice T8 ("·").** In SKILLS-REFERENCE, `·` means "above the course top". `courseTopTier('voice') = 7` (`src/engine/drills/tiers.ts:33`), because the vocal syllabi the tiers come from (RSL Vocals, ABRSM Singing) end at grade 8 = T7. So voice T8 is not missing content. It is a capped scale. To meet the owner's T0–T8 rule, chunk B0 raises the voice top to 8 (T8 = beyond grade 8: diploma-level classical singing, professional jazz-vocal vocabulary at tempo in 12 keys). Code points: `tiers.ts:33` (`courseTopTier`), `registry/index.ts:83` (`topTier: 7`), `registry/index.ts:56` (comment), `contentTier.ts:417` and `voiceTier.ts` (`voiceTierOf`, "cap T7"), `badgeCatalog.ts:436` / `:439` (top-level badges `voice ? 7 : 8`), `barMayBeFull` (`tiers.ts:35`), `courseDyn`, the skills reference's `top`, the sim catalogue, the voice level-test strand and the PM §2.4 hint row ("voice tops at T7"). The raise is mechanical. Existing T7 content stays at T7.

| Area | Tier | Now | Add | N | Source | Ch |
|---|---|---|---|---|---|---|
| Pitch | T4 | 1 | `v-pitch`: 4-bar sung practice melody in minor with a 6th leap; `v-scale`: harmonic minor up and down | 2 | ABRSM Singing G5 (minor, leaps); sung-melody rule | B4 |
| Pitch | T8 | · | `v-barry` lines at the next tempo band, 12 keys (verified lines only); `v-arp2` altered arpeggios, 12 keys at tempo; `v-leaps` 9ths / 10ths, 12 keys | 3 | repo canon (Harris as verified); parametric tempo band | B4 |
| Time | T1 | 2 | `v-time`: sung quarters on "da" with the click, rests on 2 and 4 | 1 | Trinity Singing G1; `singing-timing-first` | B4 |
| Time | T3, T4, T5 | 1, 1, 2 | `v-time`: click on 2 and 4, swung 8ths on one pitch; pick-up entry on the "&" of 4 (T3); 3/4 and 6/8 patterns; syncopation across the bar (T4); click on 1 only (T5) | 5 | sparse-click ladder (as piano); RSL Vocals G4–6 | B4 |
| Time | T8 | · | `v-time`: click every 2 bars ♩240; 5/4 and 7/4 sung lines; sung metric modulation | 3 | port of `b-odd` / `b-poly` | B4 |
| Range & agility | T0 | 0 | `v-range`: siren on "ng" over a 5th in the middle; 3-note step patterns in speaking range; hum / lip-trill a 5-note scale | 3 | Trinity Singing Initial; `vowel-detection` (hum, lip trill approved) | B1 |
| Range & agility | T1 | 0 | `v-range`: 5-note scale on "oo", two keys; slide 1–8–1; 1-3-5-3-1 | 3 | Trinity / RSL G1 | B1 |
| Range & agility | T2, T4, T6 | 2, 1, 2 | `v-range`: 9-note scale (T2); 1-3-5-8-10 arpeggio; 5th leaps across the break (T4); `v-agility`: 9-note 16th runs ♩100 (T6) | 4 | ABRSM Singing G3–G7 | B1 |
| Range & agility | T8 | · | `v-runs` 12-key melismatic runs at tempo; `v-agility` bebop line ♩220; 1-3-5-7-9-11-13 arpeggio | 3 | parametric tempo + keys; all within the learner's measured comfortable range (never extremes) | B1 |
| Expression | T0 | 1 | `v-dyn`: f / p on one note; `v-breath`: hold 4 beats on "ah" | 2 | Trinity Singing Initial | B1 |
| Expression | T1 | 0 | `v-dyn`: crescendo over 4 beats; staccato vs legato on a 5-note scale; `v-breath`: 2-bar phrases at breath marks | 3 | Trinity Singing G1 | B1 |
| Expression | T3, T7 | 2, 2 | `v-dyn`: messa di voce p<f>p (T3); `v-vib`: delayed vibrato onset on long notes (T7) | 2 | ABRSM Singing G4 / G8 | B1 |
| Expression | T8 | · | subito dynamics inside runs; straight tone → vibrato on cue, 12 keys; `v-inflect`: falls, scoops, ghosted notes at tempo | 3 | parametric; repo `v-inflect` canon | B1 |
| Harmony | T0 | 0 | `v-harmony`: hold a drone note under a melody; sing the root under I–IV–V; sing the lower note of a played interval | 3 | Trinity Singing Initial (pitch against accompaniment) | B3 |
| Harmony | T1 | 0 | `v-harmony`: PD rounds from the songbook, 2 parts (`jacques`, `row`); parallel 3rds below a 5-note phrase | 3 | PD songbook | B3 |
| Harmony | T3, T4 | 2, 2 | `v-part`: the alto (T3), then the tenor / bass (T4) of an unseen Bach chorale against 3 sounding parts | 2 | PD chorales in repo | B3 |
| Harmony | T8 | · | `v-part`: one part of a close-harmony drop-2 voicing at tempo; hold your part on altered dominants; a 4-part chorale part in minor at sight | 3 | Levine (drop 2); §5 Q5 | B3 |
| Sight-reading | T0, T1 | 0, 0 | `v-sight` via the vocal excerpt generator (SF K8): 3 notes by step in C / F / G, quarters; 5 notes, steps + 1-3-5, halves and quarters; plus one rhythm-only line each tier | 6 | ABRSM Singing sight-singing (from G1); Kodály step / skip order | B2 |
| Sight-reading | T2–T6 | 1, 1, 1, 1, 2 | `v-sight`: generator params per grade (range, key, leaps, rhythm, length), 2 levels at T2–T5, 1 at T6 | 9 | ABRSM Singing sight-singing parameters G2–G7 | B2 |
| Sight-reading | T8 | · | `v-sight`: chromatic lines; compound meter with syncopation; lead-sheet line with chord symbols | 3 | ABRSM diploma quick study; `v-quick` port | B2 |
| Improvisation | T0 | 0 | `v-jazz1`: answer a 1-bar call with 1 and 5 over a drone; copy-then-change one note; rhythm answer on one pitch | 3 | Trinity Rock & Pop vocals session skills (improvising) | B3 |
| Improvisation | T1, T3 | 1, 1 | `v-jazz1`: 3-note blues-scale answer; pentatonic 2-bar answer (T1); `v-impro`: 4-bar answer over I–vi–IV–V; scat rhythms on one chord tone (T3) | 4 | same; grader modes `guide` / `landing` | B3 |
| Improvisation | T4 | 0 | `v-scat`: guide-tone scat on a 12-bar blues; chord-tone landing on beat 1 of ii–V–I; 2-bar trades over a blues | 3 | grader modes (`scatChart`, voiceGrade.ts:542) | B3 |
| Improvisation | T6 | 1 | `v-scat`: enclosure into chord tones; scat over minor ii–V | 2 | Levine (enclosures); `approach` mode | B3 |
| Improvisation | T8 | · | `v-scat2`: rhythm changes ♩220; tensions 9 / 13 on dominants (`tensions` mode); trading 4s, motif kept | 3 | repo canon; parametric tempo | B3 |
| Repertoire | T0 | 0 | `v-songs`: Hot Cross Buns, Mary Had a Little Lamb, Twinkle (5-note range) | 3 | PD songbook | B4 |
| Repertoire | T1, T2, T3 | 2, 2, 2 | `v-songs`: Ode to Joy (T1); Amazing Grace (T2); Swing Low (T3) | 3 | PD songbook | B4 |
| Repertoire | T8 | · | `v-standards`: three US-PD standards with chord changes (published ≤ 1929, list to the owner first, e.g. St. Louis Blues 1914, After You've Gone 1918) at tempo with scat chorus | 3 | `us-copyright-law`; `classical-library` file-list rule | B4 |

Singing: **90 levels.**

### 1.4 Guitar (wave C)

**Chord-melody T0–T4 (was "by design", SM §4.5).** T0–T1 *can* be done. The first texture of the 19th-century guitar methods is exactly melody over open-string basses. That is Carulli Op. 241 and the Horetzky airs in the library at level 0, and the same in Carcassi's Op. 59 method. It is chord-melody's ancestor: one hand plays melody and harmony together. It cannot be done in 12 keys at T0–T1 (open strings fix the keys), so those levels use fixed keys, as `g-first` does. T2–T4 move to movable shapes. The BY_DESIGN row in `tests/skillsReference.test.ts:60` is deleted in chunk C3. §5 Q1 asks the owner to confirm the T0–T1 texture.

| Area | Tier | Now | Add | N | Source | Ch |
|---|---|---|---|---|---|---|
| Time | T0 | 0 | `g-meter`: quarters and halves on one open chord with the click; count-in, stop on 1; down-up 8ths on a muted chord | 3 | RSL Guitar Debut; `timing-cue-always` | C1 |
| Time | T1, T5, T6 | 2, 2, 2 | `g-meter`: click on 2 and 4 (T1 as 4-to-the-bar strum); click on 1 only (T5); `g-prog` 7/8 riff, click on group starts (T6) | 3 | sparse-click ladder; port of `od-shell` | C1 |
| Time | T7 | 1 | `g-prog`: 9/8 and 11/8 at tempo; displacement by a 16th | 2 | port of `gm-displace` | C1 |
| Time | T8 | 0 | ports of bass T8 `b-odd` / `b-poly` / `b-prog`: 13/8 and 15/8 riffs; 4 over 7 polymeter; metric modulation at tempo | 3 | parametric port | C1 |
| Harmony | T0 | 1 | `g-chords`: Em–Am and D–A in half notes; A, D, E open shapes, every string checked | 2 | Hal Leonard Guitar Method 1; RSL Debut chord list | C1 |
| Harmony | T1 | 1 | `g-chords`: G–C–D in quarter strums; Am–Dm–Em | 2 | RSL Guitar G1 | C1 |
| Comping | T0 | 1 | `g-rhythm`: whole-note strums on I–IV–V with the band; half notes, change on 1 | 2 | RSL Debut / Trinity Rock & Pop Initial | C2 |
| Comping | T1 | 1 | `g-jblues`: four-to-the-bar on a 12-bar in A (open); `g-rhythm`: down-up 8ths on I–vi–IV–V | 2 | RSL G1 | C2 |
| Comping | T5 | 0 | Freddie Green 3-note shells four to the bar on standard changes (chords-only); drop-2 Charleston on ii–V–I, 12 keys; `g-brazil` partido-alto at the next tempo band; `g-guajeo` anticipations ♩200 | 4 | Levine *Jazz Theory Book* (drop 2); SF W3a; chord changes not copyrightable (owner 2026-11-27) | C2 |
| Comping | T6 | 0 | drop 2 / drop 3 voice-led through a standard (port of `tn-drop2` as comping); quartal "So What" voicings on modal vamps; `k-comp` vocabulary ported (lead-ins, 2-bar patterns); `g-soul` funk at tempo | 4 | Levine (quartal, drop 2 / drop 3); port of `k-comp` | C2 |
| Comping | T7 | 0 | comp with tritone subs and backdoor (port of `tn-rh1` / `tn-rh2`); upper-structure triads on dominants; density levels behind a soloist; bossa in 12 keys at tempo | 4 | Levine (upper structures); port of `k-tune` roles | C2 |
| Comping | T8 | 0 | comping at ♩260+; Coltrane changes (port of `tn-rh3`); comping in 5/4 and 7/4; chord-melody fills inside the comp | 4 | parametric; port of `k-organ` / `k-tune` T8 roles | C2 |
| Chord-melody | T0 | 0 | `g-cmel` roles moved down: PD melody on strings 1–2 + open bass on beat 1 (Ode, Mary, Twinkle; C / G / Am) | 3 | Carulli / Carcassi method texture; PD songbook; §5 Q1 | C3 |
| Chord-melody | T1 | 0 | melody with an open bass twice a bar; melody on top of an open chord, struck on 1; a level-1 library piece's two-voice span | 3 | same; `guitarMutopia` level-1 pieces | C3 |
| Chord-melody | T2 | 0 | melody on string 1 with top-3-string triads on 1 and 3 (12 keys); melody + root on 1 and 3 in position; Carcassi-style 3rds below the melody | 3 | Carcassi Op. 59 (PD); port of `cm-bass` | C3 |
| Chord-melody | T3 | 0 | `cm-bass` on PD I–IV–V songs, 12 keys; melody + guide tone below on downbeats; 6ths harmonisation of a PD melody | 3 | port of `cm-bass` / `cm-guide` | C3 |
| Chord-melody | T4 | 0 | triads on top 3 strings on 1 and 3 under a PD waltz / hymn; I–IV–V–vi chord-melody of a PD song; melody + shell on downbeats, 12 keys | 3 | port of `cm-drop2` at triad density | C3 |
| Chord-melody | T5, T6, T8 | 2, 2, 2 | `g-cmel`: shells under the melody in 12 keys (T5); `g-cmarr` drop 3 under the melody (T6); `g-solojazz` at tempo (T8) | 3 | Levine (drop 3); parametric | C3 |
| Improvisation | T0 | 0 | `g-impro`: E and G answers on string 1 over an Em drone; copy-then-change; rhythm answer on one note (fixed key) | 3 | Trinity Rock & Pop session skills; port of `im-drone` | C1 |
| Improvisation | T1 | 0 | `g-impro`: minor-pentatonic box 1, 2-bar answers over a blues (12 keys); root on beat 1 of each chord of a 12-bar; pentatonic call and response | 3 | RSL G1 improvisation; port of `targets-root` | C1 |
| By ear | T0 | 0 | `g-ear`: higher or lower on open strings, play the higher; echo one note on string 1; same or different, then play | 3 | ABRSM aural Initial; port of `b-ear-1` | C4 |
| By ear | T1, T3 | 1, 1 | echo 3 notes on one string; echo a strum rhythm (T1); a 4-bar PD folk melody; I–IV–V–vi bass by ear (T3) | 4 | ABRSM aural G1 / G4; songbook | C4 |
| By ear | T6 | 2 | `g-phrase`: 4-bar phrase with approach notes | 1 | port of `ph-appr` | C4 |
| By ear | T8 | 0 | `g-phrase` (port of `b-phrase` T8): 8-bar bebop phrase with enclosures; changes of a standard by ear (chords-only); two-voice phrase | 3 | Levine; port | C4 |
| Sight-reading | T0 | 0 | `g-reading`: E-F-G on string 1 in quarters / halves; strings 1–2; TAB + staff together | 3 | Hal Leonard Guitar Method 1 order | C4 |
| Sight-reading | T1, T3, T4, T5 | 1, 2, 1, 1 | `g-reading`: position I with rests (T1, 2); position V 16ths (T3); two positions with accidentals (T4, 2); position IX + ledger lines, syncopation (T5, 2) | 7 | RSL / Trinity G1–G6 reading; position generator params | C4 |
| Sight-reading | T6–T8 | 0 | `g-reading`: positions II–XII with shifts; rhythm-chart hits + written line; unseen spans of PD studies (Sor Op. 31 / 35, Giuliani Op. 1, Carcassi Op. 60, Coste) — 3 per tier | 9 | SF W2b; PD scores (Mutopia list approved 2026-12-03) | C4 |
| Repertoire | T0–T5 | 0 | new family `g-classic` (mirror of `k-classic`): 3 pieces per tier from `GUITAR_META` levels 0–5 (8 / 7 / 10 / 11 / 12 / 6 available), essentials first | 18 | PD library records with US basis (`guitarMutopia.ts`) | C5 |

Guitar: **107 levels.**

### 1.5 Drums (wave C)

| Area | Tier | Now | Add | N | Source | Ch |
|---|---|---|---|---|---|---|
| Rudiments | T6 | 2 | `d-pas`: flam paradiddle-diddle and single dragadiddle at the next tempo band | 1 | PAS 40 rudiments | C6 |
| Coordination | T0 | 0 | `d-indep`: kick + hand unison in quarters; hand–foot alternation; hi-hat foot on 2 and 4 alone | 3 | RSL Drums Debut; Hal Leonard Drumset Method 1 | C6 |
| Coordination | T1, T4, T5 | 1, 2, 1 | `d-indep`: kick on 1 and 3 under 8th hats, snare reads (T1, 2); `d-feet`: hi-hat foot 8ths under a groove (T4); `d-indep` four-way samba feet with snare reading (T5, 2) | 5 | RSL G1–G6; port of `ostinato` | C6 |
| Grooves | T1 | 2 | `d-rock`: 8th-hat rock beat with kick variations | 1 | RSL G1 | C6 |
| Fills & form | T0 | 0 | `d-fills`: the stop (crash + kick on 1 after a bar of time); quarter-note snare fill on 4; count 4-bar phrases, crash on bar 1 | 3 | RSL Debut; Hal Leonard Drumset Method 1 | C6 |
| Fills & form | T1 | 0 | `d-fills`: 1-beat 8th fill on the snare; 2-beat 8th fill snare → toms; fill every 4th bar | 3 | RSL G1 | C6 |
| Fills & form | T7 | 2 | `d-trade`: trading 4s on a 32-bar form | 1 | port of `d-trade` T8 at a lower tempo | C6 |
| By ear | T0 | 0 | `d-ear`: echo quarters / halves on snare; loud or soft echo; same or different, then play | 3 | ABRSM aural Initial (clap-back) | C7 |
| By ear | T1–T5 | 2, 2, 2, 1, 1 | `d-ear`: echo with rests (T1); echo kick + snare (T2); echo a shuffle (T3); echo a funk groove with ghosts; echo a fill + landing (T4, 2); echo a Latin pattern (T5, 2) | 7 | ABRSM aural G1–G6; ports of `d-funk` / `d-latin` banks | C7 |
| By ear | T6, T7, T8 | 0 | `d-ear` from the top groove banks: odd-meter groove echo; linear funk echo; jazz comping (snare / kick) echo (T6); 2-bar `d-chapin` pattern echo; brush pattern echo; trade-4 phrase echo (T7); 7/8 linear echo; displaced groove echo; 4-bar solo phrase echo at tempo (T8) | 9 | SF W2c; ports of `d-prog`, `d-linear`, `d-chapin`, `d-brush` | C7 |
| Sight-reading | T0 | 0 | `d-notation`: quarters / halves / whole notes and rests on the snare; count-and-play; read a 1-bar rock beat | 3 | RSL Debut; Hal Leonard Drumset Method 1 | C7 |
| Sight-reading | T3–T8 | 2, 2, 1, 2, 1, 1 | `d-read` generator params (triplets, accents, flams, kit 16ths, odd meters) + unseen pre-1929 snare studies (Bruce & Emmett 1862, Strube 1869) at T5–T8 | 9 | SF W2b; PD studies | C7 |

Drums: **48 levels.**

### 1.6 Bass (wave D)

| Area | Tier | Now | Add | N | Source | Ch |
|---|---|---|---|---|---|---|
| Improvisation | T0 | 0 | `b-impro`: drone improv on root, 5th and octave (E / A strings); copy-then-change; rhythm answer on the root | 3 | Trinity Rock & Pop Bass session skills; port of `im-drone` | D1 |
| Improvisation | T1 | 0 | `b-impro`: minor-pentatonic 2-note answers; root-5-6 blues riff varied each chorus (12 keys); a fill on beat 4 that lands on the root | 3 | RSL Bass G1; port of `fill-root` | D1 |
| Improvisation | T2 | 2 | `b-impro`: fills landing on the 5th | 1 | port of `fill-third` | D1 |
| By ear | T0, T1, T3 | 1, 2, 2 | `b-ear`: echo one note on the E string; same or different (T0, 2); echo a 3-note riff (T1); PD folk bass line by ear (T3) | 4 | ABRSM aural Initial–G4; songbook | D1 |
| Sight-reading | T0, T1, T3, T4, T5, T7 | 2, 2, 2, 2, 2, 1 | `b-read` generator params: open strings in quarters (T0); first position with rests (T1); positions II–V (T3); chord-chart walking from symbols (T4); bass clef 16ths with accidentals (T5); upright: thumb position reading; unseen chart with hits (T7, 2) | 7 | RSL Bass G1–G8 reading; Simandl *New Method* (1881, PD) positions | D1 |
| Repertoire | T0–T4 | 0 | `b-tune` roles moved down onto PD songbook tunes (chords only from the songbook): roots in whole notes (T0); roots in halves, root–5th (T1); two-feel (T2); root–5–octave with approach (T3); four-to-the-bar on a PD blues / rag (T4). 3 songs a tier | 15 | PD songbook; St. Louis Blues (1914, US PD) | D2 |
| Repertoire | T5 | 1 | `b-gig`: two-feel ballad on a PD standard's changes; walking intro on a PD standard | 2 | `us-copyright-law` | D2 |

Bass: **35 levels.** Bass Repertoire stays not counted (`isCounted`, "no piece source") until the owner decides; the levels exist either way (§5 Q7).

---

## 2. Ear: the 86 unplaced topic levels (EAR_TIER)

**Tiering logic (same as the placed rows, `src/content/earTier.ts`):** a syllabus grade sets the tier (ABRSM G→T as §0; RCM L1→T1, L3→T3, L4–L5→T4, L6–L7→T5, L8→T6, L9–10→T8). Where no syllabus speaks, an `anchor:` places the level next to its nearest placed sibling. Within a topic, tiers never fall from one level to the next (curriculum-flow). **inRound** follows `quickAnswer` (≥ 3 choices, one note placed, ≤ 2 bars tapped; written = false; two-choice = false). **Cap:** a tier keeps |E| ≤ 6. A level marked "cap" is placed with `inRound: false`: it counts as content and practice, and the round samples the other 6. The builder re-checks the cap with `earTierContent.test.ts` and flips the lowest row of an over-full tier to false. The table header "Derived" is today's interim `contentTier` value, for reference.

**Area note:** `time-signatures:4/5` and `rhythm-errors:3` were counted in two areas (3 of the 89). Each level gets exactly one area (m17).

| Level | Content | Derived | → Area · Tier | inRound | Reason |
|---|---|---|---|---|---|
| `staff-dictation:5` | minor, one chromatic note | 7 | Melody T5 | no (written) | RCM L6–7 melodic dictation in minor |
| `staff-dictation:6` | bass clef | 7 | Melody T5 | no | RCM L7 |
| `staff-dictation:7` | 6/8 with a pick-up | 8 | Melody T6 | no | RCM L8 |
| `staff-dictation:8` | minor, raised 6 and 7 | 8 | Melody T6 | no | RCM L8 |
| `staff-dictation:9` | 8 bars modulating to V | 8 | Melody T7 | no | RCM L9; ABRSM G8 level |
| `staff-dictation:10` | chromatic, no key | 8 | Melody T8 | no | RCM L10 |
| `compound-intervals:3` | all to the 12th, together | 8 | Melody T7 | yes | after `:1–2` (T6, ABRSM G7) |
| `jazz-phrase:5` | which enclosure? | 8 | Melody T8 | cap | owner jazz-phrase row (T8); Levine |
| `triads:3` | + sus2, sus4 | 4 | Harmony T4 | yes | anchor: sus chords after the dominant 7th (RCM L5) |
| `triads:4` | inversions of any triad | 5 | Harmony T5 | yes | RCM L6 (triad inversions) |
| `triads:5` | close or open | 5 | Harmony T5 | no (two-choice) | follows `:4` |
| `chord-read:2` | + dim and aug on the staff | 2 | Harmony T2 | yes | as `triads:2` (ABRSM G3) |
| `chord-read:3` | seventh chords | 3 | Harmony T4 | yes | as `seventh-chords:1` (RCM L5) |
| `chord-read:4` | inversions as slash chords | 4 | Harmony T5 | yes | RCM L6 |
| `chord-read:5` | guitar shapes (pictures) | 5 | Harmony T5 | cap | open to all as pictures; follows `:4` |
| `chord-read:6` | extensions 9, 11, 13, add9, sus | 6 | Harmony T7 | yes | anchor: before the T8 jazz rows |
| `chord-read:7` | everything | 8 | Harmony T8 | cap | top of the topic |
| `scale-types:2` | major / minor pentatonic or blues | 5 | Harmony T3 | yes | Trinity Rock & Pop G3–4 (pentatonic, blues) |
| `scale-types:3` | + harmonic minor | 6 | Harmony T4 | yes | ABRSM G5 (harmonic minor) |
| `scale-types:4` | melodic minor, whole tone, diminished | 7 | Harmony T6 | yes | ABRSM G7 scales; Levine (symmetric scales) |
| `scale-types:5` | bebop major or dominant | 8 | Harmony T7 | no (two-choice) | Levine (bebop scales) |
| `ct-degree:2` | the note is the 3rd: which chord? | 4 | Harmony T4 | yes | after `:1` (RCM L3) |
| `ct-degree:3` | under a 7th chord: which degree? | 6 | Harmony T5 | yes | 7th chords at T4 first |
| `ct-degree:4` | tensions: which degree? | 7 | Harmony T7 | yes | extensions at T7 |
| `ct-degree:5` | four chords, one note: which chain? | 8 | Harmony T8 | cap | jazz harmony anchor |
| `ct-degree:6` | which chord clashes? | 8 | Harmony T8 | cap | jazz harmony anchor |
| `seventh-chords:3` | m(maj7), maj7♯5, 7sus4 | 6 | Harmony T6 | yes | after dim7 (T5); RCM L8 |
| `seventh-chords:4` | inversions of a dominant 7th | 6 | Harmony T6 | yes | RCM L8 (V7 inversions) |
| `seventh-chords:5` | inversions of any 7th | 7 | Harmony T7 | yes | ABRSM G8 (chords with inversions) |
| `grid-dictation:2` | four chords with 7ths | 5 | Harmony T5 | no (written) | between `:1` (T4) and `:3` (T8) |
| `harmonic-dictation:2` | with ii and vi | 7 | Harmony T6 | yes | between `:1` (T5) and `:3` (T7) |
| `chorale-rn:1` | I, IV, V in a chorale | 6 | Harmony T6 | yes | before `:3–4` (T7, ABRSM G8) |
| `chorale-rn:2` | with ii and vi | 7 | Harmony T6 | yes | same |
| `chorale-rn:5` | in a minor key | 8 | Harmony T8 | cap | RCM L9–10 |
| `extensions:3` | major colours | 8 | Harmony T8 | cap | topic placed at T8 (`:1–2`); monotone (§5 Q8) |
| `extensions:4` | sus4, 7sus4, add9, alt | 8 | Harmony T8 | cap | same |
| `extensions:5` | minor colours | 8 | Harmony T8 | cap | same |
| `extensions:6` | dominants by name | 8 | Harmony T8 | cap | same |
| `extensions:7` | near neighbours | 8 | Harmony T8 | cap | same |
| `extensions:8` | in a ii–V–I: which V? | 8 | Harmony T8 | cap | same |
| `jazz-changes:1` | major or minor ii–V | 5 | Harmony T5 | no (two-choice) | the first jazz cadence, ii–V vs iiø–V (`voice-leading-default`) |
| `jazz-changes:4` | modal interchange: which borrowed chord? | 8 | Harmony T8 | cap | jazz harmony anchor |
| `jazz-changes:5` | Coltrane changes, chains, cycles | 8 | Harmony T8 | cap | same |
| `upper-rootless:2` | rootless ii–V–I: A or B? | 8 | Harmony T8 | no (two-choice) | Levine (A / B voicings) |
| `upper-rootless:3` | upper structure II or ♭VI? | 8 | Harmony T8 | no (two-choice) | Levine (upper structures) |
| `upper-rootless:4` | upper structure on the V | 8 | Harmony T8 | cap | same |
| `downbeat:3` | with a pick-up | 5 | Rhythm T3 | yes | after `:2` (T3, ABRSM G4) |
| `downbeat:4` | in 3/4 and 6/8 | 6 | Rhythm T4 | yes | RCM L4 (3/4 and 6/8, as `meter-feel:3`) |
| `rhythm-errors:3` | subtle: dotted or even, a little early | 6 | Rhythm T6 | yes | anchor: fine timing after the T5 syncopation rows |
| `meter-feel:4` | hemiola: does the beat stretch? | 5 | Rhythm T6 | no (two-choice) | ABRSM G7 (hemiola in context) |
| `rhythm-build:4` | rhythm level R4 | 6 | Rhythm T4 | no (written) | after `:1–3` (T3) |
| `rhythm-build:5` | R5 | 8 | Rhythm T5 | no | one R-level per tier |
| `rhythm-build:6` | R6 | 8 | Rhythm T6 | no | same |
| `rhythm-build:7` | R7 | 8 | Rhythm T7 | no | same; fills Rhythm T7 |
| `rhythm-build:8` | swing and quarter triplets | 8 | Rhythm T8 | no | same |
| `tempo-react:2` | faster, slower or a new meter? | 5 | Rhythm T5 | yes | after `:1` (T4, RCM L4) |
| `tempo-react:3` | small tempo change: which bar? | 6 | Rhythm T6 | cap | finer change |
| `tempo:3` | which tempo (60–150) | 5 | Rhythm T5 | yes | after `:1–2` (T4) |
| `tempo:4` | faster or slower (5 %) | 7 | Rhythm T6 | no (two-choice) | finer step |
| `tempo:5` | which tempo (12 BPM apart) | 7 | Rhythm T7 | yes | finer step; fills T7 |
| `tempo:6` | which tempo (6 BPM apart) | 8 | Rhythm T8 | cap | finest step |
| `syncopation:2` | over 8th notes | 6 | Rhythm T5 | yes | with `:1` (T5, owner row) |
| `syncopation:3` | 16th pushes | 7 | Rhythm T7 | yes | fills T7 |
| `syncopation:4` | anticipations across the bar line | 8 | Rhythm T7 | yes | fills T7 |
| `odd-meter:2` | how is the 7/8 grouped? | 8 | Rhythm T7 | yes | after `:1` (T6) |
| `odd-meter:3` | 5, 7, 9 or 11? | 8 | Rhythm T7 | yes | same |
| `odd-meter:4` | 3/4, 4/4, 5/4 or 7/4 | 8 | Rhythm T7 | yes | same |
| `odd-meter:5` | mixed meter: which two bars? | 8 | Rhythm T8 | cap | top of the topic |
| `transposition:1` | move a note by an interval | 5 | Sight-reading T5 | yes | before `:2–3` (T8); fills T5 |
| `time-signatures:4` | beaming and rest grouping | 6 | Theory T2 | yes | ABRSM theory G1–G2 (grouping); with `:1` (T2) |
| `time-signatures:5` | where do the bar lines go? | 7 | Theory T4 | cap | ABRSM theory G5 (irregular time signatures) |
| `chord-spelling:2` | dim, aug, dominant 7th | 3 | Theory T3 | yes | after `:1` (T3) |
| `chord-spelling:3` | seventh chords | 5 | Theory T5 | yes | fills T5 |
| `chord-spelling:4` | ninths and alterations | 8 | Theory T8 | yes | jazz theory anchor |
| `circle-fifths:3` | neighbours on the circle | 5 | Theory T4 | cap | after `:1–2` (T3) |
| `form:3` | which phrase is new? | 6 | Theory T5 | yes | after `:1–2` (T4) |
| `form:4` | ternary, rondo, song form, verse–chorus | 7 | Theory T5 | yes | ABRSM G6 D (form) continues |
| `form:5` | repeated, varied or moved? | 8 | Theory T6 | yes | anchor: motivic analysis |
| `voice-count:1` | one, two or three notes | 2 | Theory T0 | yes | anchor: first texture question; fills Theory T0 |
| `voice-count:2` | two, three or four notes | 3 | Theory T2 | yes | between `:1` and `:4` (T4) |
| `voice-count:3` | how many moving lines? | 5 | Theory T5 | cap | after `:4`; ABRSM G6 D (texture) |
| `roman-numerals:4` | name the cadence in the score | 8 | Theory T6 | yes | ABRSM theory G5–G6 (cadences); after `:3` (T6) |
| `chromatic-theory:1` | the cadential 6/4 | 6 | Theory T6 | yes | ABRSM theory G6 |
| `chromatic-theory:2` | spell the Neapolitan | 7 | Theory T7 | cap | §5 Q2 (G6 or G8?) |
| `chromatic-theory:3` | Italian, French or German 6th | 8 | Theory T7 | cap | §5 Q2 |
| `chord-scale:1` | the modes of the major scale | 5 | Theory T6 | yes | before `:2–3` (T8); Levine (modes) |

Result, area by area: Melody +8, Harmony +38, Rhythm +22, Sight-reading +1, Theory +17 (86). Rhythm T7 goes 0 → 7, Theory T0 goes 0 → 1 (+2 new levels, §1.2), Theory T5 2 → 6, Sight-reading T5 2 → 3. **`voice-count:4` sits at T4 above `:3` at T5.** This is the existing row (ABRSM G6 D at T4). It breaks monotony, so chunk A6 moves `voice-count:4` to T5 with the same basis note (texture questions belong with form at T5).

---

## 3. The per-area offer ceiling (H11)

**Rule (owner decision):** content is offered up to **one tier above the learner's level in that area**. The level is the area's `areaCeiling` input (level, shown / rank high-water, the ready tier, placement − 1), so a ready tier opens the next before its round. The ceiling is not the instrument's single matrix tier. `challenge-rises-without-rank` still holds: `ready` and the high-waters lift the ceiling before the formal level does.

| # | Code point (at `7753e9b30`) | Today | Change |
|---|---|---|---|
| 1 | `src/engine/offer/gate.ts:94` `areaCeiling` | exists, per area | keep; it becomes the only ceiling. Update the header comment (`:3–5`, "interim one tier per instrument") |
| 2 | `src/ui/dailyPlan.ts:179` (`daLearner`) | `areas[id] = { …, ceiling: opts.tier }` (one tier for every area) | `ceiling: offerAreaOf(row, hw).ceiling` from the area's `courseAreas` row (`:165`) and its stored high-waters |
| 3 | `src/ui/dailyPlan.ts:189–190` (`tierOf` / `areaOf`) | hub levels return tier 0, area `''` (no ceiling, round 15) | hub levels return their content tier (`contentTier(levelId)`) and their `areaOf`, so Time / Touch / sight doses obey the area ceiling |
| 4 | `src/ui/dailyPlan.ts:326` (`matrixTierOf` for the matrix cells) | a cell's tier = the instrument tier | a cell's tier = `min(matrixTierOf, areaCeiling(cell area))`. The instrument tier stays as the upper bound of the matrix shape only |
| 5 | `src/ui/dailyPlan.ts:477–484` (voice learner) | `ceiling = view.level.level ?? prior` for every area | per row: `areaCeiling({ level: r.level, ready: r.round?.tier, placed: r.placed })`, with `prior` only as the placed input for rows with no level |
| 6 | the drums and Ear sources of SF K11 (`drumSource`, `earSource`) | not built | build them on `offerAreaOf` from the start (Ear: the working tier §3.2 + 1) |
| 7 | `src/engine/dailyAllocation.ts` area tiers (`daAreaTiers`, `dailyPlan.ts:150`) | per area already | no change; it feeds #2 |
| 8 | tests: `tests/offerGate*.test.ts`, `offer-gate-property` (PM §15.6), `daGolden` | assert the interim instrument ceiling | assert the per-area ceiling: a learner with Technique L5 and Time L1 gets Time content ≤ T2. Re-record `daGolden` (`DA_GOLDEN_WRITE=1`) |

Chunk A1 does this. It lands before the content chunks, so new low-tier content is never hidden behind a strong area, and a weak area never gets a strong area's content.

---

## 4. Waves and build chunks

Each chunk is one agent session of about 2–3 h with a hard stop. Every content chunk runs the `course-change-checklist` (course opener, unit openers, skill map, glyphs `FAMILY_GLYPH` / `TOPIC_GLYPH`, strings in the locale catalogues, path order) and bumps `SHIPPED_WAVES` in `tests/sim/reach/waves.ts` for its pairs.

**Order inside every wave (v2): pieces first, then drills.** The piece and chart chunks (P0–P6) and the generator chunk
(G1) land before a wave's drill chunks, and each drill chunk starts by re-running `supplyOf` (P0) for its areas: it
writes only what is still below the minimum then. The N below is the remainder measured on 2026-12-11 (§6.4); it can
only shrink.

**Acceptance for every content chunk:**
- (a) `tests/skillsReference.test.ts` regenerated (`GEN_SKILLS_REF=1`): no `—` and no cell below its minimum in the chunk's areas. Chunk A0 replaces the thin rule (`skillsReference.test.ts:269`, `counts[t] === 1`) with the per-kind minimum read from `supplyOf` (§6.3); the HTML legend at `:382` / `:431` follows, and the summary gains a "supply / minimum" column.
- (b) `tests/daGolden.test.ts` re-recorded (`DA_GOLDEN_WRITE=1`), with the diff reviewed: only the chunk's areas move.
- (c) `tests/curriculumFlow.test.ts` and `tests/curriculum.test.ts` green: no topic hopping, ≥ 3 success items per stage.
- (d) `tests/keys12.test.ts` and `tests/keys12All.test.ts` cover every new key-based level in 12 keys (fixed-key beginner levels listed in its exceptions with a reason).
- (e) `tests/verifiedContent.test.ts` green: every new level carries a source. PD items carry their US basis (the `audit7.test.ts` rule).
- (f) `cg-minimum` (P0) green for the chunk's areas: `supplyOf(course, area, t) ≥ minimum` at every tier, every other cell still tagged with its wave.
- (g) the chunk's related tests only (`max-two-heavy-agents`); the full suite runs at the wave end. TZ=UTC, `--maxWorkers=1`.

**Estimates.** Parametric levels (a generator with new parameters, a port) ≈ 1 agent-hour per 10 levels plus 1 h of
checklist per chunk; my estimates have run 4–7× long (`definition-of-done`), so read the hours as an order of magnitude.

| Chunk | Wave | Content | N | Depends on | Est. | Extra acceptance |
|---|---|---|---:|---|---|---|
| **A0** | A | infra: the per-kind minimum replaces the thin rule; BY_DESIGN row deleted when C3 lands; wave tags A–D in `waves.ts` | 0 | SF K3 | 2 h | reference regenerated; every below-minimum cell tagged |
| **A1** | A | H11 per-area ceiling (§3) | 0 | SF K11 for #6 | 2.5 h | gate property test with the two-area fixture; `daGolden` |
| **P0** | A | `src/engine/content/supply.ts` `supplyOf(course, area, t)` over every source and unit (§6.2–§6.3); span precision audit (§7.0) | 0 | A0 | 3 h | `cg-minimum`; `cg-supply-units` (a span = 1 item, a chart level = 12, variants capped at ⌊min/3⌋); `cg-span-precision` (40 hand-checked spans per instrument, precision ≥ 0.9 or the span count is discounted by the measured precision) |
| **P1** | A | piece spans and passages as round items (§8) | 0 | P0, SF K6–K7 | 5 h | `sp-*` tests of §8.6 |
| **P2** | A | piano Touch mark spans (dynamics, hairpins, accents, articulation, pedal, top line, balance; §7.1 Touch) | 0 | P0 | 4 h | `markSpans` table generated like `techSpans`; tier by AM §3.7; MIDI only |
| **P3** | A | rhythm spans (syncopation, ties across the beat, tuplets, pickups, cross-rhythm, hand rhythms; §7.1 Time, §7.1 Technique · independence) | 0 | P0 | 4 h | `rhythmSpans` table; tier by the Time families' anchors |
| **P4** | A | chart-derived levels: songbook, real tunes and heads → Comping (keys, guitar), Lines & harmony (bass), Improvisation blocks, voice Pitch phrases (§7) | 0 | P0 | 4 h | every chart level runs in 12 keys; chord vocabulary sets its tier (§7.1 Comping) |
| **P5** | A | harmony extraction from chordal windows (chorales, cadences) → symbol-only Harmony items, **shadow** until owner Q5 (§7.1 Harmony) | 0 | P0 | 5 h | `cg-harmony-agree` ≥ 0.95 on the owner-checked sample |
| **P6** | A | piece passages as fresh items: reading windows in `readingRoundDrills` for every instrument with a library; piece by-ear (hear a span before seeing it) | 0 | P1 | 4 h | `sp-fresh-once` (a passage spent once is never fresh again, in either role) |
| **G1** | A | generator work for fresh-items cells below 50 (§6.5): salt the guitar, bass and drums reading rounds; new by-ear generators | 0 | P0 | 4 h | `cg-fresh-50` on every fresh cell of its wave |
| **A2** | A | piano Time T0–T2 (absorbs SF K13) | 33 | A1, P3, VAR V4 | 4.5 h | `da-time-touch-l0`, `reach-time-touch`, wave-A `reach-l1` |
| **A3** | A | piano Touch T0 | 9 | A1, P2, VAR V4 | 2 h | touch goal measured on MIDI |
| **A4** | A | piano By ear rows (T0, T1, T3, T7) | 6 | A1, G1 | 1.5 h | `cg-fresh-50` |
| **A5a** | A | piano Solo piano | 26 | A1 | 3.5 h | — |
| **A5b** | A | piano Improvisation T0–T4, Repertoire T0–T1 | 24 | A1 | 3.5 h | `k-classic` performance round |
| **A5c** | A | piano Harmony T0–T1 (`cadences`, `odd-chord` voicings; P5's chorale items come on top if Q5 = yes) | 9 | A1 | 2 h | `voice-leading-default` |
| **A6** | A | Ear: the 86 placements (§2) + `voice-count:4` move | 0 | — | 2.5 h | `earTierContent` (2 ≤ \|E\| ≤ 6), `pmEarTierFixture` |
| **A7** | A | Ear new levels: Theory T0, Sight-reading, Harmony T0–T1, Improvisation T0 + T4–T8 | 28 | A6 | 3 h | new items are quick answers; `cg-fresh-50` on Ear question variety |
| **B0** | B | voice top → T8 (§1.3 code points) | 0 | A0 | 2.5 h | badges, bar, level test, sim at top 8 |
| **B1** | B | voice Range & agility | 51 | B0 | 6 h | range levels stay inside `voiceRange` |
| **B2** | B | voice Sight-reading rows + seed T5 | 18 | B0, SF K8 | 2.5 h | voice `reach-read` un-tagged; `cg-fresh-50` |
| **B3** | B | voice Harmony | 51 | B0 | 6 h | grader modes per level |
| **B4** | B | voice Improvisation | 53 | B0 | 6 h | grader modes per level |
| **B5** | B | voice Pitch (songbook phrases first, P4) + Repertoire | 36 | B0, P4 | 4.5 h | PD list approved before B5 starts |
| **B6** | B | voice Time | 87 | B0 | 9.5 h | `singing-timing-first` grading |
| **B7** | B | voice Expression & control | 87 | B0 | 9.5 h | `vowel-detection` items only after its spec |
| **C1** | C | guitar Time, Technique T0–T1 / T8, Harmony T0–T2 / T8 | 76 | A1, P3, VAR V4 | 8.5 h | — |
| **C2** | C | guitar Comping T7–T8 | 16 | A1, P4 | 2.5 h | — |
| **C3** | C | guitar Chord-melody T0–T8 | 58 | A1 | 7 h | BY_DESIGN row deleted; counted from T0 |
| **C4** | C | guitar Improvisation T0–T4; By ear and Sight-reading rows | 57 | A1, G1 | 6.5 h | `cg-fresh-50` |
| **C5** | C | guitar Repertoire (`g-classic`) | 18 | A1 | 2 h | performance round on mic |
| **C6** | C | drums Rudiments, Grooves T0–T1 | 40 | A1, SF K11, VAR V4 | 5 h | Rudiments variants (VAR) counted ≤ 4 |
| **C7** | C | drums Coordination | 85 | A1 | 9.5 h | — |
| **C8** | C | drums Fills & form | 81 | A1 | 9 h | — |
| **C9** | C | drums By ear + Sight-reading rows | 31 | C6, G1 | 4 h | drum sight dose from T0; `cg-fresh-50` |
| **D1** | D | bass Improvisation, Technique, Lines & harmony T3, Time & groove T0–T1, T3 | 55 | A1, VAR V4 | 6.5 h | — |
| **D2** | D | bass By ear + Sight-reading rows | 11 | A1, G1 | 2 h | `cg-fresh-50` |
| **D3** | D | bass Repertoire | 17 | A1 | 2 h | — |

Levels per wave: **A 135** (piano 107, Ear 28; + 86 Ear placements) · **B 383** · **C 462** (guitar 225, drums 237) · **D 83** · **total 1 063.**
Source split of the required supply per wave (level-equivalents used toward the minimum; §6.4): A drills 320 · spans 142 · charts 16 · variants 3 · licks 0 · new 97 (+ Ear 28) · B drills 139 · charts 9 · new 356 · C drills 408 · spans 22 · charts 30 · variants 61 · new 383 · D drills 247 · charts 5 · variants 17 · new 55. Generators: 21 fresh cells (§6.5).
Agent time ≈ 39 chunks, ≈ 172 h (≈ 37 h piece and infra chunks, ≈ 135 h content), plus SPEC-VARIATIONS V1–V5 (≈ 18 h; V4 is a dependency of every chunk that counts variants). Lanes: A0 → A1 → P0, then P1–P6 and G1 in up to 3 parallel lanes, then the A drill chunks. B, C and D start after P0 and can overlap A when a lane is free (`max-two-heavy-agents`: 3 jobs).

---

## 5. Theory questions: answered by the owner

**Owner 2026-12-11: all 8 defaults below are approved.** Build with them.

Only where no verified source settles it. The default applies if there is no answer.

1. **Guitar Chord-melody T0–T1.** Should melody over open-string basses (the Carulli / Carcassi first texture) count as Chord-melody T0–T1, in fixed open-string keys? *Default: yes. T2 onward uses movable shapes in 12 keys.*
2. **Neapolitan and augmented sixths (Ear Theory).** ABRSM theory introduces them in the upper grades, but I could not confirm the grade from a source in the repo. Which tier should they get: T5 (G6) or T7 (G8)? *Default: T7, placed `inRound: false` (cap) until confirmed.*
3. **Ear Improvisation T7–T8.** No syllabus has call-and-response above ABRSM Jazz G5. Do you accept Levine-based answers (enclosures, rhythm-changes bridge, modulating ii–Vs, ♭9 / ♭13 per your 2026-12-08 rule) as T7–T8? *Default: yes, basis `anchor:`.*
4. **Quartal "So What" voicings in guitar Comping.** Which tier? *Default: T6, after drop 2 / drop 3 at T5.*
5. **Voice Harmony T8 material.** Should T8 use close-harmony drop-2 parts and minor chorale parts, or also inner voices of Barry Harris 6th-diminished blocks (needs your verification, `only-verified-theory`)? *Default: drop 2 and chorale only.*
6. **Sparse-click ladder for Time (piano, voice, guitar).** No syllabus grades click sparsity. Is this ladder right: 2&4 at T3, 1-only at T5, every 2 bars at T7, every 4 bars at T8? *Default: yes.*
7. **Bass Repertoire T0–T4.** Roots, two-feel and walking through PD songbook tunes: do they count as Repertoire (performance round, then the area becomes counted), or as Lines & harmony practice? *Default: Repertoire, and the area becomes counted once T0–T8 all have content.*
8. **Ear `extensions:3–8` and the jazz-harmony topics.** Should they keep tier order inside the topic (all at T8, most outside the round), or be re-tiered by difficulty (major / minor colours at T6, sus / alt at T7)? Re-tiering means the topic's levels 1–2 sit above levels 3–5. *Default: keep the order at T8.*

---

## 6. Minimums and supply accounting (v2)

### 6.1 The minimums (owner, approved 2026-12-11)

| Kind of area | Minimum per tier | Areas (course order) |
|---|---|---|
| Key-based | 8 levels, each in 12 keys | piano Technique, Harmony & voicings, Comping, Solo piano, Improvisation · voice Pitch, Range & agility, Harmony, Improvisation (§9 Q1) · guitar Technique, Harmony & voicings, Comping, Chord-melody, Improvisation · bass Technique, Lines & harmony, Improvisation |
| Fresh-items | a generator giving ≥ 50 distinct items | Sight-reading and By ear on every instrument; voice Sight-reading; Ear areas (as quiz questions) |
| No-key | 12 levels | piano Time, Touch · voice Time, Expression & control · guitar Time · drums Rudiments, Coordination, Grooves, Fills & form · bass Time & groove |
| Repertoire | ≥ 8 pieces (§9 Q3) | piano, guitar from the library; voice, bass from the songbook and charts; not counted where `isCounted` says "no piece source" |

Supply is counted across **all** sources: drills, piece spans and passages, charts, licks, generators, variants.

### 6.2 The units

| Source | Unit in a key-based area (minimum 96) | Unit in a no-key area (minimum 12) | Unit in a fresh-items area (minimum 50) |
|---|---|---|---|
| Drill level | 12 (its 12 keys; a fixed-key beginner level = its key count) | 1 | its distinct generated items over 1000 seeds (key-free fingerprint, AM §3.4) |
| Piece span (a detected passage of a family at a tier, §7) | **1** (one key) | 1 | — |
| Never-seen library passage (reading window, piece by-ear span) | — | — | 1 per piece (a piece spent in one role is spent, §8.5) |
| Chart-derived level (a tune's changes as a level, P4) | 12 (charts transpose) in cold-takes areas (Comping, Lines & harmony, Harmony); **not** in Improvisation, whose round from Level 2 is unseen blocks: there a chart adds fresh blocks (held-out keys), counted in §6.5 | — | — |
| Lick | 0: the lick book (39 licks, levels 1–5, no T-tier) ranks nowhere (coverage); lick-type families (`k-vocab`, `k-bebop`, `k-harrisline`, `k-keylick`, `g-bebop`, `g-harrisline`, `b-bebop`, `b-harrisline`) are drill levels and already counted as drills | 0 | — |
| Variant (VAR §6) | not counted (variants credit no-key areas only) | 1 per (axis value, base family, tier), at most ⌊min/3⌋ = 4 | — |
| Echo-game phrase (AE §6.6) | — | — | counted once the game's generator is tiered (AE9); 0 today |

**Why a span is one item, not one level.** A span exists in one key. The minimum's "8 levels × 12 keys" asks for 96
distinct cold items with ≥ 2 keys in every round. Twelve spans in twelve keys of one family and tier carry as much as one
12-key drill level. Counting a span as a level would let one Clementi sonatina stand for a whole 12-key exercise.

**A span's tier** is max(the detector's demand tier, the piece's library level): a p / f passage in a Level 5 piece is
not a Touch T0 item, and a Level 1 syncopation is a Time T3 item (the anchor), never T1. §6.4 counts spans this way.

**Counting a piece once per role.** A span counts in exactly one area (its detected family's area, `rankAreaOf`), and
distinct pieces are counted, not spans: two Alberti spans of one sonatina at one tier are one item.

### 6.3 `supplyOf` (P0)

```ts
// src/engine/content/supply.ts (new, pure)
export type SupplyKind = 'key' | 'nokey' | 'fresh' | 'repertoire' | 'ear';
export function areaKind(course: CourseId, area: string): SupplyKind;            // §6.1
export function minimumOf(kind: SupplyKind): number;                              // 96 | 12 | 50 | 8 | 50
export function supplyOf(course: CourseId, area: string, t: number): {
  total: number; drills: number; spans: number; charts: number; variants: number; generated: number; passages: number;
};
```
`supplyOf` reads the catalogue (`instrumentExercises`), `figuresOfLibrary` and P2 / P3's tables, P4's chart levels,
VAR's axis catalogue (capped), and the generators (a cached distinct count per level, regenerated by a test like
`readWindows.test.ts` with `SUPPLY_WRITE=1`). It is the single count behind `cg-minimum`, the skills reference's
"supply / minimum" column and every drill chunk's opening re-count.

### 6.4 The re-plan: key-based and no-key areas

Columns: drills today (levels per tier T0…T8) · other sources counted (spans, charts, variants) · **new levels** (the
remainder, rounded up to whole levels) · fill from (the v1 rows of §1 first, then these ports).

| Course · area | Kind | Drills today | Other sources | New levels T0…T8 | Σ | Fill from |
|---|---|---|---|---|---:|---|
| piano · Technique | key | `14 8 23 22 20 12 16 11 46` | spans from 49–237 pieces per tier | `0 0 0 0 0 0 0 0 0` | 0 | — |
| piano · Touch | no-key | `1 1 5 4 3 2 1 0 0` | mark spans (P2) from L1 up (none at T0); variants ≤ 4 | `9 0 0 0 0 0 0 0 0` | 9 | §1.1 Touch T0 rows + `control` f / p ports |
| piano · Time | no-key | `0 0 2 1 4 2 3 1 1` | rhythm spans (P3) from T3 only (anchors); variants ≤ 4 from T2 | `12 12 9 0 0 0 0 0 0` | 33 | §1.1 Time T0–T2 rows; `k-rhythm` kr-pulse ports (quarters, halves, rests, answer on beat 1, click drop-outs) |
| piano · Harmony & voicings | key | `5 2 12 15 16 28 48 39 68` | chordal windows (P5): **not counted** until Q5 | `3 6 0 0 0 0 0 0 0` | 9 | `cadences`, `odd-chord` voicings (A5c) |
| piano · Comping | key | `0 0 12 12 12 9 11 9 10` | chart levels: songbook 47 (T0–T1), pop 20 (T1–T2), jazz 11 (T4–T6) | `0 0 0 0 0 0 0 0 0` | 0 | — |
| piano · Solo piano | key | `1 3 10 6 7 3 5 5 17` | Alberti / accompaniment spans from 1–6 pieces | `7 5 0 2 1 5 3 3 0` | 26 | `k-lh` textures under songbook melodies (root, 5th, waltz, broken chord; stride and shells from T5) |
| piano · Improvisation | key | `1 1 9 6 4 18 22 19 54` | — (charts add fresh blocks, not cold items) | `7 7 0 2 4 0 0 0 0` | 20 | `k-impro` ports (drone, pentatonic, call-answer, motif) |
| voice · Pitch | key | `4 3 9 3 1 4 5 11 ·` | songbook phrases 13 / 14 / 13 (40 PD songs, T0–T2, P4) | `0 0 0 5 7 4 3 0 8` | 27 | `v-pitch` sung practice melodies, `v-scale`, `v-leaps` |
| voice · Time | no-key | `3 2 3 1 1 2 3 6 ·` | — | `9 10 9 11 11 10 9 6 12` | 87 | `v-time` on the sparse-click ladder (as piano), meters, syncopation |
| voice · Range & agility | key | `0 0 2 3 1 5 2 14 ·` | — | `8 8 6 5 7 3 6 0 8` | 51 | `v-range`, `v-agility`, `v-runs` parameters |
| voice · Expression & control | no-key | `1 0 4 2 3 4 5 2 ·` | — | `11 12 8 10 9 8 7 10 12` | 87 | `v-dyn`, `v-breath`, `v-vib`, `v-inflect` |
| voice · Harmony | key | `0 0 4 2 2 3 4 6 ·` | — | `8 8 4 6 6 5 4 2 8` | 51 | `v-harmony` drones and rounds; `v-part` on the 13 repo chorales |
| voice · Improvisation | key | `0 1 5 1 0 3 1 11 ·` | — | `8 7 3 7 8 5 7 0 8` | 53 | `v-jazz1`, `v-impro`, `v-scat` grader modes |
| guitar · Technique | key | `6 7 17 10 15 12 10 13 5` | spans from 1–13 pieces | `2 1 0 0 0 0 0 0 2` | 5 | `g-scales` open position (T0–T1); at tempo (T8) |
| guitar · Time | no-key | `0 2 6 3 3 2 2 1 0` | rhythm spans from T3 (19 pieces); variants ≤ 4 from T2 | `12 10 5 0 1 5 6 7 5` | 51 | §1.4 Time rows; `g-meter`, `g-prog` ports |
| guitar · Harmony & voicings | key | `1 1 5 8 13 21 27 23 5` | — | `7 7 3 0 0 0 0 0 3` | 20 | `g-chords` open shapes (T0–T2); extended shapes (T8) |
| guitar · Comping | key | `1 1 17 13 8 0 0 0 0` | chart levels (songbook, pop, jazz T4–T6) | `0 0 0 0 0 0 0 8 8` | 16 | §1.4 Comping T7–T8 rows + `tn-rh` ports |
| guitar · Chord-melody | key | `0 0 0 0 0 2 2 11 2` | top-line spans from 1–11 pieces | `8 8 8 8 8 6 6 0 6` | 58 | §1.4 Chord-melody rows; `cm-bass`, `cm-guide`, `cm-drop2` on songbook tunes |
| guitar · Improvisation | key | `0 0 3 3 7 14 16 8 12` | — | `8 8 5 5 1 0 0 0 0` | 27 | §1.4 rows; `g-impro` ports |
| drums · Rudiments | no-key | `5 4 8 7 5 4 2 10 13` | dynamics / accent variants ≤ 4 | `5 4 0 1 3 4 6 0 0` | 23 | `d-pas` PAS 40 at tempo bands |
| drums · Coordination | no-key | `0 1 5 3 2 1 3 4 4` | — | `12 11 7 9 10 11 9 8 8` | 85 | `d-indep`, `d-feet`, `ostinato` ports (RSL Debut–G8; Hal Leonard Drumset Method) |
| drums · Grooves | no-key | `5 2 17 11 9 8 8 12 24` | displacement / swing variants ≤ 4 from T2 | `7 10 0 0 0 0 0 0 0` | 17 | `d-rock` basics (RSL Debut–G1) |
| drums · Fills & form | no-key | `0 0 6 3 5 3 3 2 5` | — | `12 12 6 9 7 9 9 10 7` | 81 | `d-fills`, `d-trade` ports |
| bass · Technique | key | `23 14 22 9 12 9 11 7 12` | — | `0 0 0 0 0 0 0 1 0` | 1 | `b-scale` at the T7 tempo band |
| bass · Time & groove | no-key | `4 4 17 7 9 8 8 9 34` | variants ≤ 4 from T2 | `8 8 0 2 0 0 0 0 0` | 18 | `b-time` ports (roots on the click, rests, sparse click) |
| bass · Lines & harmony | key | `8 5 8 6 6 11 15 15 23` | chart levels (songbook roots, two-feel) | `0 0 0 2 0 0 0 0 0` | 2 | `b-tune` roles |
| bass · Improvisation | key | `0 0 2 3 3 6 12 9 21` | — | `8 8 6 5 5 2 0 0 0` | 34 | §1.6 rows; `b-impro` ports |

**Totals (new levels):** piano 97 · voice 356 · guitar 177 · drums 206 · bass 55 = **891**, plus the 28 Ear topic
levels (§1.2) = **919**. Span and chart tiers are the detectors' (approximated here by the library level), so every
drill chunk re-counts with `supplyOf` first, and N can only shrink.

**Read before trusting the span numbers** (measurement caveats, all checked in P0):
- every piano span comes from the detector (no record has hand-checked spans), and its precision is unverified: 949
  "advanced" spans at T4 is suspiciously many. P0 hand-checks 40 per instrument and discounts the count by the measured
  precision when it is below 0.9;
- piano scores at library L3+ carry no slur or staccato marks, which is the files, not the music. Articulation spans are
  therefore not counted, and dynamics, accents and pedal may be undercounts (P2 re-checks the parser on 5 files);
- `LIBRARY_ALL` holds excerpts beside their full pieces; P0 counts a full piece and its excerpt once.

### 6.5 Fresh-items cells (≥ 50 distinct)

Measured: distinct items per tier, max(fixed items, 1000 seeds), key-free fingerprints. **Bold** = below 50.

| Course · area | T0 | T1 | T2 | T3 | T4 | T5 | T6 | T7 | T8 | Fix (chunk) |
|---|---|---|---|---|---|---|---|---|---|---|
| piano · Sight-reading | ≥ 1000 | ≥ 1000 | ≥ 1000 | ≥ 1000 | ≥ 1000 | ≥ 1000 | ≥ 1000 | 989 | ≥ 1000 | met; plus reading windows 0 / 0 / 12 / 22 / 192 / 224 / 196 / 0 / 222 (P6) |
| piano · By ear | **36** | **36** | 63 | **9** | 60 | 60 | 65 | **22** | 148 | §1.1 rows T0, T1, T3, T7 (A4) + piece by-ear spans (P6) |
| voice · Sight-reading | **0** | **0** | 647 | 932 | 999 | **4** (not seeded) | ≥ 1000 | ≥ 1000 | · (B0 adds T8) | §1.3 rows (B2); seed T5 |
| guitar · Sight-reading | **0** | ≥ 1000 seeded, 1 fixed | 60 | 60 | ≥ 1000 seeded | ≥ 1000 seeded | **0** generated (+ 50 reading windows, P6) | **0** | **0** (+ 7 windows) | salt the round (G1); §1.4 rows T0, T6–T8 (C4); reading windows T3–T6 (P6) |
| guitar · By ear | **0** | **2** | 143 | **2** | 108 | 76 | **33** | 139 | **0** | §1.4 rows (C4); salting (G1) |
| drums · Sight-reading | **0** | **13** | ≥ 1000 | ≥ 1000 | ≥ 1000 | ≥ 1000 | ≥ 1000 | 304 | 801 | salt the round (G1); §1.5 T0 rows (C9); a T1 generator |
| drums · By ear | **0** | **6** | **6** | **7** | **6** | **4** | **0** | **0** | **0** | one `d-ear` generator over the groove and fill banks (G1) + §1.5 rows (C9) |
| bass · Sight-reading | ≥ 1000 seeded | ≥ 1000 seeded | 110 | ≥ 1000 seeded | **32** | **40** | 52 | **12** | 83 | salt the round (G1); `b-read` params T4, T5, T7 (D2) |
| bass · By ear | **23** | **11** | **26** | **37** | 72 | 58 | 68 | **45** | 149 | §1.6 rows (D2); salting (G1) |
| Ear areas | topic generators | | | | | | | | | `cg-fresh-50` per (area, tier) on question fingerprints; a small-bank topic is flagged, never silently counted |

"≥ 1000 seeded": the live round draws only the fixed pool today (only `k-read` is salted in `readingRoundDrills`, and
`byEarRoundDrills` salts kinds whose seed barely varies the item). G1's salting is the whole fix there.

Improvisation from Level 2 is an unseen-blocks round (SF §3.4): its fresh supply is charts × held-out keys; with 31
real tunes, 11 heads and the level charts it is ≥ 50 at T2–T8 (counted by `supplyOf` as fresh blocks).

### 6.6 Repertoire

Piano library pieces per level L0–L8: 30 · 47 · 54 · 43 · 26 · 28 · 39 · 39 · 54 (360; ≥ 8 at every tier). Guitar:
8 · 7 · 10 · 11 · 12 · 6 · 5 · 1 · 4 (64): T5–T8 below 8, filled by the approved Mutopia list in C5. Voice and bass:
the songbook (40 PD songs; its 7 `own: true` songs never count) and the PD standards list (§1.3, §1.6). Drums: no Repertoire area.

---

## 7. Pieces as evidence for every area

**Owner (2026-12-11):** piece-derived evidence must be broad, deep and thorough; it is a major supply source, and drills
fill only what is left. This section goes area by area, in course order, and answers for each: what a piece (or a span
of one) can measure, how it is detected from the score, and its **role**:
- **round item**: an announced cold take that can be served in the area's promotion round (§8), and counts as supply (§6);
- **fresh item**: a first contact in a fresh-items area (Sight-reading, By ear), served in its round (§8.5);
- **form only**: an everyday statistic (SPEC-AMBIENT-EVIDENCE L1), never rank;
- **question material**: Ear course quiz content (Ear's own SPRT round, unchanged);
- **nothing**, with the reason.

### 7.0 What the score gives, and what is built

**The score model** (`src/engine/piece/score.ts`): `Piece { bars (sig, boundary, w = written bar), notes, tempo, fifths,
ornaments, pedal, oneStaff }`; `PieceNote { midi, start, dur, bar, hand, voice 1 | 2, staccato, accent, arpeggiate, dyn,
hair, slur, graces, sub }`. Chord symbols are **not** in library scores; they live in the charts (`leadsheet.ts` reads
MusicXML `<harmony>`, iReal and text; `realMusic.ts` 31 tunes (11 PD + 20 pop chord charts), `songbook.ts` 47 of which
40 PD (7 are `own: true`, app-written, never counted), `heads.ts` 11, all with charts).

**Detectors that exist:**

| Code | What it gives | Used for today |
|---|---|---|
| `piece/passageFigures.ts` `passageFigures` (16 FIGURE_TAGS) → `content/library/techSpans.ts` (generated) → `library/techSpans.ts` `figuresOfLibrary` | technique figures with family, hand, bars, tier, local key, nps | transfer records (`library/transfer.ts`, 0.5 weight), Technique / Touch / Solo piano |
| `piece/pieceDifficulty.ts` `windowFeatures`, `windowsOf` | per-window features (shape, read, poly, voice, hands) and a difficulty | piece level estimate |
| `content/library/readWindows.ts` (generated by `readWindows.test.ts`) via `measure/readingTier.ts` | per piece, one window per reading tier | Sight-reading pool (first reads) |
| `piece/toDrill.ts` `chunkDrill(p, id, from, to, bpm, {hand})` | a span as a `Drill` judged by `analyzeTake` (dynamics via `dynMarkOf`, pedal) | the piece coach's span practice |
| `piece/rubato.ts`, `judge.ts` | rubato vs grid timing (`LibraryMeta` timing mode) | the piece verdict |
| `engine/cadences.ts` (Roman-numeral reader), `chordBuilder`, `realTunes.ts` (comping specs from charts) | charts in 12 keys | chart drills, band, comping families |

**Measured on the library (2026-12-11; pieces with at least one 4-bar window of the feature, per library level L0–L8;
piano 360 pieces, guitar 64):**

| Feature | Piano L0 … L8 | Guitar L0 … L8 |
|---|---|---|
| dynamics contrast (≥ 2 marks, a hairpin or sf / fp) | 0 · 19 · 20 · 15 · 10 · 10 · 16 · 10 · 27 | 1 · 1 · 1 · 4 · 2 · 2 · 3 · 0 · 0 |
| accents | 0 · 7 · 12 · 7 · 7 · 7 · 12 · 9 · 17 | 3 · 3 · 2 · 4 · 4 · 2 · 0 · 0 · 0 |
| staccato and slurs in one window | 6 · 20 · 5 · 0 … 0 (files from L3 carry no marks) | 0 |
| pedal marks | 0 · 0 · 1 · 0 · 2 · 5 · 7 · 4 · 10 | — |
| top line over chords in one hand | 5 · 31 · 35 · 28 · 24 · 19 · 27 · 33 · 49 | 8 · 4 · 4 · 5 · 11 · 3 · 2 · 1 · 3 |
| two voices in one hand | 3 · 10 · 20 · 21 · 16 · 20 · 25 · 36 · 51 | not measurable (parts, not hands) |
| held note against moving notes, same hand | 3 · 4 · 11 · 10 · 5 · 8 · 13 · 26 · 31 | 0 · 0 · 1 · 0 · 2 · 0 · 0 · 1 · 0 |
| different rhythms per hand | 19 · 37 · 42 · 29 · 19 · 22 · 39 · 39 · 51 | 8 · 7 · 10 · 11 · 12 · 6 · 5 · 1 · 4 (parts) |
| cross-rhythm (3 against 2) | 0 · 0 · 0 · 1 · 1 · 2 · 0 · 2 · 8 | 0 · 0 · 0 · 1 · 0 … |
| syncopation / ties across the beat | 0 · 11 · 7 · 17 · 18 · 15 · 29 · 36 · 42 | 6 · 3 · 4 · 6 · 3 · 1 · 0 · 0 · 3 |
| tuplets | 1 · 7 · 8 · 4 · 4 · 3 · 3 · 9 · 20 | 0 · 1 · 1 · 2 · 4 · 1 · 0 · 0 · 0 |
| meter change | 0 … 0 · 1 · 3 (L7–L8) | 0 |
| pick-up bar | 0 · 4 · 8 · 12 · 11 · 11 · 12 · 9 · 18 | 5 · 2 · 4 · 6 · 4 · 0 · 1 · 0 · 2 |
| chordal texture (≥ 3 pitch classes on ≥ 75 % of beats) | 9 · 14 · 18 · 14 · 18 · 15 · 19 · 25 · 32 | 3 · 0 · 0 · 0 · 2 · 0 · 1 · 1 · 1 |

Named sets: 13 Bach chorales, 15 Bach inventions, 0 sinfonias, 20 Joplin rags (*School of Ragtime* exercises + rags).

**Precision first (P0).** No library record has hand-checked spans. P0 hand-checks 40 random spans per instrument
(owner's two calibration accounts' pieces first) and every new detector (P2, P3, P5, P6) ships with the same 40-span
audit. A detector below 0.9 precision counts its spans × precision in `supplyOf`, and cannot serve round items until
fixed. This is the `only-verified-theory` rule applied to detection.

### 7.1 Piano & keys

| Area | What a piece or span measures | Detection (exists → build) | Role | Supply per tier (pieces) |
|---|---|---|---|---|
| **Technique** (sub-areas scales, arpeggios, independence) | scales, arpeggios, broken chords, repeated notes, trills, five-finger, octaves, double notes, leaps, hand crossing | exists: `passageFigures` → `techSpans` | **round item** (§8); transfer record (exists); form (AE) | 49 · 119 · 176 · 224 · 237 · 197 · 150 · 149 · 154 |
| ↳ **finger independence** (inside Technique · independence) | a held note against moving notes in one hand; two voices in one hand (inventions, fugues, chorales); inner-voice motion; trills and ornaments; 3–4–5 work | exists: `polyphony-hand`, `trills`, `ornaments` tags. **Build (P3):** a `held-notes` detector (the tag is in `TAG_FAMILY` → `fingers` but not in `FIGURE_TAGS`); inner-voice motion = `voice: 2` notes moving under a held `voice: 1`. **Not detectable:** 3–4–5 work, because library scores carry no fingering except `qa: 'fingered'` records | **round item** | held-against-moving 3 · 4 · 11 · 10 · 5 · 8 · 13 · 26 · 31; two voices in one hand 3 · 10 · 20 · 21 · 16 · 20 · 25 · 36 · 51 |
| ↳ **hand independence** (inside Technique · independence) | different rhythms per hand; cross-rhythms 2:3, 3:4; contrary motion; one hand legato, the other staccato | exists: `independence`, `cross-rhythm` tags (→ `k-indep`, Technique; P3 does **not** re-count cross-rhythm as a Time span: one area per tag). **Build (P3):** contrary-motion windows (the two hands' interval directions opposite on ≥ 75 % of steps); per-hand articulation contrast (only where the score has the marks; L3+ files lack them) | **round item** | different rhythms 19 · 37 · 42 · 29 · 19 · 22 · 39 · 39 · 51; cross-rhythm only from L3, 1–8 |
| **Touch** | dynamic marks, hairpins, accents, sf / fp, pedal marks, articulation, voicing the top line, melody over accompaniment (balance), dynamics differing per hand | exists: the marks on `PieceNote` and `Piece.pedal`; `toDrill` grades dynamics and pedal; `voicing` tag → `control`. **Build (P2):** `markSpans` (a span per marked passage, tiered by AM §3.7's Touch table: p / f T0, hairpin T2, subito T3, pedal changes with harmony T4–T5, top voice in one hand T6+), generated like `techSpans` | **round item** on MIDI (§8); form on MIDI (AE §6.2); never on the microphone (L3) | top line 5 · 31 · 35 · 28 · 24 · 19 · 27 · 33 · 49; dynamics 0 · 19 · 20 · 15 · 10 · 10 · 16 · 10 · 27; pedal from L4 |
| **Time** | syncopation, ties across the beat, tuplets, meter changes, rests and pick-ups, strict vs rubato | exists: `PieceBar.sig`, durations, `rubato.ts` (timing mode). **Build (P3):** `rhythmSpans` (syncopation, tuplet, pick-up, meter-change spans; tier = max(anchor, library level), anchors: syncopation T3, tuplets T4, 16th pushes T5, meter change T7). **Build:** an announced `click` option on `chunkDrill` for round spans (today every piece take clicks to its end, owner 2026-12-09) | **round item** for non-rubato pieces only, played with the tier's click (the sparse-click ladder); form (AE §6.1); rubato pieces: nothing for Time (no grid to judge) | syncopation 0 · 11 · 7 · 17 · 18 · 15 · 29 · 36 · 42; tuplets 1 · 7 · 8 · 4 · 4 · 3 · 3 · 9 · 20 |
| **Harmony & voicings** | chord types, inversions, cadences and progressions in the score (chorales, classical cadences); jazz charts | **Re-examined (v1 / AE G15 kept "voicings inside pieces" out).** The reason holds for the *played* take: Harmony & voicings measures building a voicing from a symbol in any key (SM), and a score hands the player the voicing, so playing it tests reading and Technique. The fix is to use what the score *contains*, the harmony, without the notes. **Build (P5):** chordify the chordal windows (pitch-class set per beat, passing tones dropped by duration and metric weight), name each chord by template (triad / 7th, bass = inversion), keep only phrases where every beat names one chord, write the phrase as Roman numerals through `cadences.ts`' reader | **round item as a symbol-only chart** ("Bach, chorale 20, bars 1–4: I – IV⁶ – V – I, voice-led"), played in 12 keys from the Roman numerals; the played piece itself: nothing for Harmony (reason above). Shadow until the owner checks a 30-phrase sample (§9 Q5) | chordal windows 9 · 14 · 18 · 14 · 18 · 15 · 19 · 25 · 32 pieces; 13 chorales |
| **Comping** | comping a tune's changes | exists: charts (`realMusic` 31, `songbook` 47, `heads` 11) and `realTunes` comping specs. **Build (P4):** chart-derived levels: one level per (tune, comping rhythm), tier from the chord vocabulary (triads I–IV–V T0–T1, diatonic 7ths T2–T3, ii–V–I with extensions T4–T6) | **round item** (12 keys) | songbook 40 PD (T0–T1), pop 20 (T1–T2), PD jazz 11 + heads 11 (T4–T6) |
| **Solo piano** | Alberti, stride, melody over accompaniment in one or two hands | exists: `alberti` tag → `accomp`. **Build (P3):** a `stride` tag (LH bass on beats 1 and 3, chord on 2 and 4), for the Joplin rags | **round item** | Alberti 2 · 1 · 1 · 6 · 6 · 1 · 1 · 5 · 4; stride: Joplin 20 (L5–L8) |
| **Improvisation** | improvising on a tune's changes | exists: charts; SF §3.4 unseen blocks | **fresh block** in the unseen-blocks round (from Level 2; a never-played tune's changes in a held-out key); written pieces: nothing (no choice is made) | jazz charts 22 (T4–T6), as fresh blocks |
| **By ear** | playing a span back after hearing it, before seeing the score | **Build (P6):** single-line melody spans (the top line of melody-with-accompaniment windows, 1–4 bars), rendered by the app's own sampler from the score; tier by the By-ear material table (AM §3.4: length, range, intervals, rhythm), the same `phraseTier` as AE §6.6 | **fresh item** (first contact; hearings within AM §3.4's limit; a piece heard is spent for Sight-reading of those bars too) | ≈ pieces per level: 30 · 47 · 54 · 43 · 26 · 28 · 39 · 39 · 54 (upper bound; P6 counts the melody spans) |
| **Sight-reading** | an unseen passage | exists: `READ_WINDOWS` + `readingTier`; piece first reads in the pool. **Build (P6):** windows into `readingRoundDrills` | **fresh item** | windows 0 · 0 · 12 · 22 · 192 · 224 · 196 · 0 · 222 |
| **Repertoire** | the piece | unchanged (REP; the piece coach's performance round) | as is | 360 pieces |

**Taxonomy: where finger and hand independence live.** They are not areas. Both sit in piano Technique's
`independence` sub-area (`TECH_SUBS.keys`, `FAM_SUB`: `fingers`, `advanced`, `k-indep` → independence), so a round's
`needSubs` already asks for them. **Recommendation (decided, not an owner question):** show them as two **lens rows**
under Technique on the skill map ("finger independence", "hand independence"), each listing its evidence (the tags
above), with no level of their own. A separate axis would rank the same takes twice (AE O1, one owner per signal).
Splitting the sub-area in two would change `needSubs` and every Technique round's composition for no new evidence.

### 7.2 Ear & theory (question material, never a new rank path)

| Area | From pieces | Detection (exists → build) | Role |
|---|---|---|---|
| Melody | dictation of a PD melody span; "which phrase is new" | P6's melody spans; `PieceBar.boundary` | question material for `staff-dictation`, `form` |
| Harmony | cadence type in a chorale (perfect, plagal, imperfect, interrupted); chord quality and inversion in a chordal window | P5's named chords and cadences (same owner-checked sample) | question material for `cadences`, `triads`, `seventh-chords`, `chorale-rn` |
| Rhythm | rhythm dictation of a bar; meter; pick-up; syncopation | `PieceBar.sig`; P3's rhythm spans | question material for `rhythm-build`, `meter-feel`, `downbeat`, `syncopation` |
| Sight-reading | which bar matches what you hear; sing the passage | `READ_WINDOWS` | question material |
| Theory | form (repeats `w`, boundaries), key (`localKey`), time signature | exists | question material for `form`, `time-signatures`, key topics |
| Improvisation | — | — | **nothing**: no verified source of jazz answers in the PD library; stays generated |

Every Ear question from a piece is PD audio rendered by the app and counts toward the Ear area's ≥ 50 distinct per tier
(§6.5), inside the 2 ≤ |E| ≤ 6 topic rule.

### 7.3 Singing

| Area | From pieces / songs | Detection | Role |
|---|---|---|---|
| Pitch | sung phrases of songbook melodies (40 PD) in the singer's range | exists: `voiceSongs.ts`, songbook melodies. **Build (P4):** phrase split at the songbook's bar groups; tier by range and largest leap | **round item** (transposed across the range) | 13 · 14 · 13 tunes at T0–T2 |
| Time | songbook phrases with pick-ups and syncopation, sung to the click | P3's rhythm spans run on songbook melodies | round item after B6 lands; not counted in §6.4 (count unknown until P3) | — |
| Range & agility | — | — | **nothing**: a song's range is what the range levels test; it adds no new demand |
| Expression & control | — | songbook has no dynamics marks | **nothing** |
| Harmony | a chorale part (alto, tenor, bass) against the three sounding; PD rounds | exists: 13 chorales (soprano + alto / tenor + bass staves) | **round item** (`v-part`, §1.3 rows) | 13 chorales (T3–T4, T8 minor) |
| Sight-reading | an unseen songbook melody | exists: `vocalReadExcerpts` (SF K8) | **fresh item** (spent once) | 40 |
| Improvisation | scat over a song's or standard's changes | charts; SF §3.4 blocks for voice (when built) | round item as a block | charts |
| Repertoire | the songs | unchanged | as is | 40 + standards list |

### 7.4 Guitar

| Area | From pieces (64 Mutopia records; parts are melody and bass, not hands) | Detection | Role | Supply |
|---|---|---|---|---|
| Technique | scale and arpeggio spans | exists: `GUITAR` map in `techSpans.ts` (scales, arpeggios, broken chords) | round item | 4 · 1 · 6 · 3 · 5 · 8 · 6 · 9 · 13 |
| Time | syncopation, pick-ups | P3 | round item (non-rubato) | 6 · 3 · 4 · 6 · 3 · 1 · 0 · 0 · 3 |
| Harmony & voicings | chord shapes of a song | P4 charts | counted under Comping (strumming the changes); the shapes themselves stay drills | — |
| Comping | charts | P4 | round item | as piano |
| Chord-melody | melody over open-string basses (Carulli, Carcassi, Horetzky: owner Q1 of v1, approved) | **Build (P3):** map the top-line-over-bass texture to `g-cmel` (today only scales and arpeggios map) | round item | 8 · 4 · 4 · 5 · 11 · 3 · 2 · 1 · 3 |
| Improvisation | charts | SF §3.4 | round item as a block | charts |
| By ear | the melody part, heard first | P6 | fresh item | ≤ 8 · 7 · 10 · 11 · 12 · 6 · 5 · 1 · 4 |
| Sight-reading | unseen windows | exists: `READ_WINDOWS` (guitar 2 · 1 · 18 · 32 · 60 · 50 · 0 · 7 at T1–T8) | fresh item | as listed |
| Repertoire | the pieces | unchanged | as is | 64 |
| Touch | — | no Touch area on guitar | nothing | — |

Finger and hand independence on guitar (slurs, p-i-m-a patterns) are not in the files: Mutopia guitar scores carry no
slur or fingering marks at any level (measured: 0). Nothing until a fingered edition exists.

### 7.5 Drums

No drum library and no PD drum charts in the repo. **Pieces add nothing** to drum areas today, and §6.4 counts none.
The only score-like sources: the PD snare studies named in v1 (Bruce & Emmett 1862, Strube 1869) for Sight-reading
T5–T8 (§1.5), and the real tunes' **song forms** (`realTunes` drum song form) for Fills & form: playing a fill into
each section of a tune's form. That is a chart-derived level (P4), at most one per distinct form (12-bar, AABA 32,
verse–chorus: ≈ 5), so it is listed as supply but not counted until P4 measures it.

### 7.6 Bass

No bass library. Charts (songbook roots and two-feel, pop charts, jazz heads) give Lines & harmony and Improvisation
chart levels (P4; counted in §6.4). By ear: the songbook melody's bass line, heard (P6). Sight-reading: the generator
suffices once salted (G1).

---

## 8. Piece spans and passages as round items

### 8.1 What qualifies (owner, 2026-12-11)

A span the piece coach detects (`techSpans`, P2, P3: family + tier) may be a **cold item** in a promotion round when:
1. the piece is new to the learner (no take in its piece log, never opened), **or** no take covered the span's bars in
   the last 2 h (`COLD_GAP_MS`, from the merged take times: sessions, not days), and none this session. **For a
   cold-takes round only the second branch applies** (red team): a never-opened piece's passages are reserved for the
   fresh roles (Sight-reading, By ear), whatever their supply, so a Technique round is never a first read at tempo.
   And a span the learner already plays clean at ≥ `PASS_SHARE × bpm(t)` in the piece coach in any of the last 3
   sessions is excluded (it is practised material, not a fresh transfer test);
2. it is played at the **tier's target tempo**: rate figures at `bpm(t) = pieceBpm × rungTargetNps(t, inst, factor) / fig.nps`
   with `factor = ARPEGGIO_FACTOR` for arpeggio figures (the `transfer.ts` rule run backwards); a rate figure with
   `nps ≤ 0` (a hand-checked span with no detected span under it) is never a candidate; shape figures at the piece's
   target tempo with `fig.tier ≥ t` there;
3. its area is the round's area (`rankAreaOf(course, fig.family)`), its tier **t ≤ tier ≤ t + 1** (a far harder unpassed
   item must not hold a learner back), its length 1–4 bars and ≥ 8 notes;
4. its detector passed P0's precision audit (§7.0).

A passage from a never-seen piece is a **Sight-reading fresh item** (and, heard first, a By ear fresh item, P6).

**The cost, stated.** The span is the round's one non-passed item, so its clean rate is below a passed drill's. A
round with a span is a slightly harder round, never an easier one. P1's `sp-pass-rate` sim (real `composeColdRound` +
SF's round harness, p_span = p_drill − 0.15) reports the pass-rate change for genuine (p = 0.85) and borderline
(p = 0.6) learners; if the genuine learner's pass rate falls by > 0.05, spans serve only as a spare (never a first
choice) until the owner decides.

### 8.2 The planner (`roundPlan.ts`, `areaRound.ts`)

```ts
// roundPlan.ts
export type RoundItem = … | { kind: 'span'; exerciseId: string; libId: string | null; pieceKey: string;
  from: number; to: number; hand: 'R' | 'L' | 'RL'; family: FamilyId; tier: number; key: number; bpm: number; fresh: boolean };
export function spanCands(course: CourseId, area: string, t: number, ctx: RoundCtx & { pieces: PieceIndex }): SpanCand[];
```
- `spanCands` reads `figuresOfLibrary` (library pieces) and the learner's own imported scores' figures, filters by §8.1,
  and the offer ceiling (`areaCeiling`, §3: a new piece is offered at ≤ the area ceiling).
- `exerciseId = span:<family>:<pieceKey>:<from>-<to>:<hand>` (the family in the id, so `techSubOf` places it); `key =
  fig.key` (the keys rule reads it like a drill key);
  `last` = the newest take covering the bars (null = never).
- **Preference:** only spans of pieces the learner already opened serve cold-takes rounds (§8.1 rule 1); never-seen
  pieces serve the fresh roles only. A never-seen passage is spent in one role only (§8.5).
- `composeColdRound(cands, t, opts)` gains `spans: SpanCand[]` and composes with **at most one non-passed item** per
  round: a span, or the early offer's unpassed exercise (AE §7.3), never both. The other two stay passed exercises.
  Spares keep the rule (a span is never a spare for a span).
- `byEarRoundDrills` and `readingRoundDrills` gain the P6 passages as candidates after the generated items they draw
  today (generated first: they are not finite).

### 8.3 The runner (`roundRun.ts`)

- `roundItemId` (roundRun.ts:88) gains a `span` case returning the exerciseId (today an unknown kind falls to
  `'ear-sprt'`). The countable check (§1.4 step 4) for a span reads the `piece:` itemId that `chunkDrill` writes (the
  take's `cold` entry with `rid`), not a drill item. The warm-up tempo for a span never played at `bpm(t)`:
  `warmUnder(reached, bpm(t))` with `reached` = the best clean tempo of those bars in the piece log, or 0.7 × `bpm(t)`
  when none.
- Item kind `'span'`: the brief line names the source ("Clementi, Sonatina Op. 36/1 · bars 5–8 · right hand" / "קלמנטי,
  סונטינה אופ׳ 36/1 · תיבות 5–8 · יד ימין"), then the round protocol unchanged (SF §1.4): one light own warm-up at
  `warmUnder` (≤ 80 %), then the counted take at `bpm(t)` with count-in and the tier's click (`timing-cue-always`).
- **On the piece staff:** the module renders the span with the piece's own engraving (`PieceStaff`, bars `from…to`
  only, one screen: `exercise-fits-one-screen`); the other hand's notes are hidden when `hand` is one hand; the
  playhead glides by real onsets (`staff-playhead`). The take is judged by `chunkDrill(p, pieceKey, from, to, bpm,
  { hand })` → `analyzeTake`, the same path as the piece coach's span practice.
- A **fresh** span (Sight-reading / By ear role) has no warm-up and no demo (AM §3.4 forfeits), as every fresh item.

### 8.4 The record

`RoundTake` (promotion.ts:35) gains `bpm?: number` and `target?: number` (`bpm(t)`) for span takes, and `src?: 'span'`,
`piece?: string` (libId or a 4-hex hash of the own score), `bars?: [number, number]`, `hand?`. `items[]` holds the span's exerciseId. Writes:
- the round record only for rank. The span take does **not** write a transfer record: **P1 code change**, `PassageTake`
  gains `rid` and `transfer.ts` skips takes carrying it (`sp-no-double`). The piece log stores it with `src: 'round'`
  and the tempo ratio; the piece coach's ladder, spot-fix exit and plan **ignore** `src: 'round'` entries (a round's
  `bpm(t)` can sit far above the piece's own tempo), and `practiceNoStall` gains a case with round spans in the log
  (memory `piece-coach-no-stall`). It is never a full or section run, never a first read unless the role is
  Sight-reading. So one take is counted once (AE O3);
- for a fresh role: the fresh attempt (`t0 / c0 / b0`) as any reading or by-ear first contact.

### 8.5 Validity (`validComposition`) and roles

`validComposition(takes, t, o)` keeps every rule and adds:
- an exercise is "passed" for the composition when `o.passed.get(id) ≥ t`, **or** it is the round's one non-passed item:
  `src: 'span'` with `tier ≥ t`, or (AE §7.3, only when Q1 turns it on) the early unpassed exercise. Two non-passed
  items make the composition invalid;
- the span's `bpm` on the record is ≥ `PASS_SHARE × bpm(t)` (the drill rule);
- Technique `needSubs`: the span counts for `techSubOf` of its family (the `xfer:` rule, techniqueAreas.ts:93);
- keyed areas: the span's key counts toward ≥ 2 keys.

**Roles of one passage, spent once:** a passage of a never-seen piece is served in exactly one role per first contact:
Sight-reading fresh (no warm-up), By ear fresh (heard, no score), or a cold-takes round item (warm-up first). After
that contact its bars are seen (`readingPool`'s `before` rule) and never fresh again in any role.

### 8.6 Acceptance tests (P1, P6)

| Id | Asserts |
|---|---|
| `sp-cold` | a span played 1 h ago is not a candidate; 2 h 1 min later it is; a never-opened piece's span is a candidate |
| `sp-tempo` | the counted take's bpm = `bpm(t)`; a take below `PASS_SHARE × bpm(t)` makes the record malformed (no try) |
| `sp-one-unpassed` | 500 composed rounds: never 2 non-passed items; a span + the early flag → invalid |
| `sp-no-double` | a round span take writes no `xfer:` record and no piece full run; one take = one record |
| `sp-fresh-once` | a never-seen passage spent as a round item is never a Sight-reading or By ear fresh item afterwards, and vice versa |
| `sp-precision-gate` | a detector below 0.9 audited precision serves no round items |
| `sp-rf-compose-same` | SF's `rf-compose-same` with spans in the pool: the served round, played clean, gives exactly one passing try |
| `sp-pass-rate` | §8.1 cost sim; reports the genuine and borderline pass-rate change |
| `sp-tier-band` | a T7 span is never a candidate for a T5 round |
| `sp-coach-ignores` | a round span in the piece log changes no piece-coach plan, ladder or spot-fix state |
| `sp-one-screen` | he + en screenshots at 390 and 320 px of a span item (longest title), the span on one screen |

---

## 9. Owner questions (v2; each with a default)

1. **Voice areas in 12 keys?** Singers transpose exercises to their range rather than drilling 12 keys. Should voice
   Pitch, Range & agility, Harmony and Improvisation count as key-based (8 levels, each sung from every start pitch in
   the range), with Time and Expression as no-key (12 levels)? *Default: yes.* If all six count as no-key areas, voice
   needs ≈ 500 new levels, not 356.
2. **A piece span = 1 of the 96 items (1/12 of a level).** A span has one key, so twelve spans of one family and tier
   in twelve keys are worth one 12-key drill level. *Default: yes.* The alternative (a span = a level) would count 199
   level-equivalents as ≈ 2 400 and fill most key-based tiers with spans in one key each.
3. **Repertoire minimum.** The owner's table has no row for Repertoire. *Default: ≥ 8 pieces per tier* (piano meets it
   from the library; guitar T5–T8 get the Mutopia list; voice and bass the songbook and the PD standards list).
4. **Sing Back.** Voice has no By ear area, so a Sing Back phrase cannot count toward a By ear rank (AE §6.6). *Default:
   it stays everyday form for voice Pitch (display), and no voice By ear area is added now.*
5. **Harmony from chorales.** Chords and cadences named by a detector are theory claims (`only-verified-theory`).
   *Default: P5 builds in shadow; you check a 30-phrase sample (chords and Roman numerals side by side with the score);
   at ≥ 95 % agreement the symbol-only chorale items count. Until then piano Harmony T0–T1 gets 9 drill levels instead.*

## 10. Completeness gate (spec-check, v2)

### 10.0 Resolution gate

`churn.py 7` (2026-12-11): "diminishing returns likely" on the re-opened pass-rule constants. This spec changes **no**
rule constant: it adds supply and lets spans and passages into rounds through the existing composition and pass rules.
Learner-facing delta: rounds served where today "Level N ready" waits for content (SF §1.3 step 3, `rf-supply`), so
a real learner is no longer held back at thin tiers. Safety net: the round itself (2 clean, none `not`) and the frozen
pass rule. Cost ≈ 172 agent-hours (§4) + SPEC-VARIATIONS ≈ 18.

### 10.1 Checklist

| # | Item | Answer |
|---|---|---|
| 1 | Evidence unit | a span take judged by `analyzeTake` through `chunkDrill`, clean by the drill rule at `bpm(t)`; fresh passages by AM §3.4 / reading rules |
| 2 | Pass rule | unchanged (frozen); coldness in sessions (`COLD_GAP_MS`) |
| 3 | Memory vs skill | a span is cold only after 2 h without its bars; one non-passed item per round; a never-seen passage is spent once (§8.5) |
| 4 | One engine | spans enter only through `composeColdRound` / `validComposition` and the round record; no transfer record from a round take |
| 5 | Ready → round → level | unchanged; spans only widen the candidate pool, so a round can be served sooner |
| 6 | Challenge rises | supply at every tier removes "waiting, unservable" (SF §1.12) |
| 7 | Courses | §7.1–§7.6, every course; drums and bass honestly get little from pieces |
| 8 | Modules | spans appear in rounds wherever rounds run (SF §1.5): workout, By key, By topic, path, licks, Encore; never inside the piece coach's own run (SF §1.5 rule 5) |
| 9 | Inputs | Touch spans MIDI only; Time and Technique spans on both (mic: single-line spans only, AM §2.8) |
| 10 | Beginner | T0 supply exists in every area (§6.4 fills); no empty tier |
| 11 | Returner | a returner's opened pieces are cold again after 2 h; nothing stale is served at a lapsed ceiling (H11) |
| 12 | Strong placed player | spans at T6–T8 from 150+ pieces per tier on piano |
| 13 | Teacher view | rounds show their items' sources (span title, bars) |
| 14 | Offline / device switch | the record carries `piece`, `bars`; coldness from merged take times |
| 15 | Gaming | practising a span into memory then serving it: excluded within 2 h; and only one span per round |
| 16 | Wrongly held back | a hard unseen-piece span in a Technique round: never-seen pieces go first to Sight-reading; a span gets the round's light warm-up; at most one per round |
| 17 | Constants | new numbers: the minimums (owner), 1–4 bars, ≥ 8 notes [J], precision 0.9 [J], 2 × 50 reserve [J] |
| 18–19a | Display | `sp-one-screen` (§8.6) |
| 20 | No two layers | the thin rule (`counts[t] === 1`) is deleted in A0; v1's "≥ 3" wording is gone from this doc |
| 21 | Amendments | §11 |
| 22 | Owner principles | only-verified-theory (P0 / P5 audits), no-claude-composed-music (no new melodies: spans are PD scores), all-12-keys, us-copyright-law, sessions-not-days, curriculum-flow-rule, exercise-fits-one-screen, unified-engines, no-two-layers |

### 10.2 Adversarial learners (paper; the real-function sims are P1's `sp-*` tests and SF's `rf-*` harness)

| Learner | What happens |
|---|---|
| Memoriser (drills one sonatina span daily) | a span played clean at the round tempo in the coach in the last 3 sessions is excluded (§8.1 rule 1); otherwise it is never cold within 2 h, and transfer and round never both credit a take |
| Lucky-sloppy p = 0.3 | the round pass rule is unchanged (≥ 2 clean of 3, none `not`): P(pass) ≈ 0.22 (SF's harness) ≤ 0.4 ✓ |
| Genuine p = 0.85 | more candidates, rounds served earlier; a span round is slightly harder: measured by `sp-pass-rate` (§8.1), spans demoted to spares if the drop exceeds 0.05 |
| Returner after 3 months | the ceiling (H11) keeps new pieces within reach; old pieces cold |
| Reading-weak technician | never-opened pieces never serve a cold-takes round (§8.1 rule 1); opened pieces serve Technique after a light warm-up |

### 10.3 Red team

Round 1 (fresh context: this spec, SPEC-VARIATIONS, AE v2 and the code paths; 2026-12-11): 1 blocker, 17 majors, 7
minors across the three specs. All applied; the ones in this spec:

| # | Sev | Finding | Fix |
|---|---|---|---|
| 1 | blocker | spans counted at their library level, not their demand tier (Time T0–T2, Touch T0 over-counted) | span tier = max(anchor, level) (§6.2); §6.4 re-run: piano Time 13 → 33, Touch 4 → 9, guitar Time 38 → 51 |
| 2 | major | "after P0's precision check" claimed before P0 exists | upper bound; discount rule (§0.2) |
| 3 | major | a memorised span fills the one unpassed slot | spans clean at the round tempo in the last 3 sessions excluded (§8.1) |
| 4 | major | pass-rate claim unsupported | `sp-pass-rate` sim; spare-only fallback (§8.1) |
| 5 | major | `RoundTake` has no `bpm` | `bpm`, `target` added (§8.4) |
| 6 | major | `techSubOf` cannot place a span | family in the id (§8.2) |
| 7 | major | runner: `roundItemId`, countable check, warm-up tempo unspecified | specified (§8.3) |
| 8 | major | `nps = 0` → infinite tempo; arpeggio factor dropped | excluded; factor applied (§8.1) |
| 9 | major | no upper tier bound on spans | t ≤ tier ≤ t + 1 (§8.1) |
| 10 | major | Sight-reading reserve never protected piano | never-opened pieces never in cold-takes rounds (§8.1) |
| 11 | major | piano Harmony T0–T1 counted shadow P5 items | not counted until Q5; A5c adds 9 levels |
| 12 | major | songbook has 40 PD songs, not 47 | 40 everywhere; `own: true` never counted |
| 13 | major | round spans would disturb the piece coach | `src: 'round'` ignored by the coach; no-stall case (§8.4) |
| 14 | major | VAR V3–V4 not a dependency; hours missing | VAR V4 in A2, A3, C1, C6, D1; hours added (§4) |
| 18 | major | Improvisation counted as reusable 12-key charts, but its round is unseen blocks | charts count as fresh blocks, not cold items (§6.2, §6.5); Improvisation remainders re-run |
| 20 | minor | cross-rhythm in Technique and Time | one area per tag (§7.1) |
| 22 | minor | `chunkDrill` has no sparse click | announced `click` option (§7.1 Time) |
| 23 | minor | number mismatches | fixed (§7.1, §6.5, §0.2) |
| 25 | minor | transfer skip described as existing | stated as a P1 code change (§8.4) |

Round 2 was not needed for this spec: 0 blockers remain.

## 11. Amendments (v2 additions)

| Spec | Section | Change |
|---|---|---|
| SPEC-SKILLS-FIX v2 | §1.3 step 3, §1.4, §1.6 | span candidates, the `'span'` runner item, record fields, one non-passed item (§8) |
| SPEC-SKILLS-FIX v2 | §5 | replaced by this doc |
| SPEC-AMBIENT-EVIDENCE v2 | §6.8 G15 | the reason is restated (§7.1 Harmony); the played piece stays out of Harmony, symbol-only items come in |
| SPEC-REPERTOIRE-READING | §2.9, §3.1 | `transfer.ts` skips round takes (`rid`); reading windows join the reading round (P6) |
| SPEC-SKILL-MAP v7 | Technique | two lens rows: finger independence, hand independence (§7.1) |
| SPEC-VARIATIONS v1 | §6 | the variant unit and cap used in §6.2 |
| tests/skillsReference.test.ts | generator | per-kind minimum and the "supply / minimum" column (A0, P0) |
