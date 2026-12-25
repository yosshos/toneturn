# SPEC-TRACKS v0.7 (2026-12-16): piano tracks, classical and jazz, a level per track over one shared core

Doc status: canonical — v0.7 (owner 2026-12-16, SPEC-SOLO-PIANO v0.6 §10): the §2 table's Solo rows become four V sub-areas by the LH's role (Bass, LH harmony, Harmonize a given melody moved from Harmony, Chord melody); Harmony keeps building and connecting; v0.6: owner 2026-12-15 answered §9 Q1–Q3 (all defaults approved) and approved the classical-only check (jazz path levels hidden, §9 item 4); v0.5 states the Solo row as two V sub-areas and the who-chose-the-notes line (SPEC-SOLO-PIANO v0.4); owner approved 2026-12-15: the v0.1 recommendations, with equal tracks, a level per track and no pop track; v0.4: pop and rock an optional choice, never required; Harmony · reharm becomes V (SPEC-HARMONIZE); §9 answered (2026-12-15)

Facts: docs/AUDIT-COMPING-SOLO-STYLE-2026-12-15.md (AUD). Superseded in part: SPEC-STYLE-FOCUS (SF), which covered styles as weights only.

## 0. The problem today (AUD §4)

1. **Style only weights; it never decides what is required.** There is one exception: Comping is required from L2, or from L5 for classical (`subAreas.ts:87`).
2. **Jazz is "core" for everyone.** A classical-only learner is gated on jazz left-hand patterns (from L0), jazz textures (from L2) and improvisation lines (from L0).
3. **Two weighting systems disagree:** 60/30/10 by style, and 70/30 by style group.
4. **Gates and shares contradict each other for classical:** Improv gets 0 % of the minutes but gates from L0; Comping gets 2 % but gates from L5.
5. **Classical left-hand material is thin.** There is only Alberti.

## 1. The model (owner 2026-12-15)

- **A track (מסלול) per course.** Piano has two: **Classical** and **Jazz**. A learner chooses one or both. Both, when chosen, are **equal**: there is no main track and no unequal split.
- **Pop and rock (owner 2026-12-25, replacing 2026-12-15):** no material is optional. Pop and rock are jazz material only: their steps are tagged jazz, and the piano has no "Also" row (registry `extras: []`). A stored pop extra is dropped by the record's normalisation; nothing earned is lost. (Was: an optional "Songs & grooves" choice that added material and never blocked a level.)
- **Inside Jazz:**
  - standard jazz;
  - **Latin jazz is required**, from the level in §9 Q1 (bossa, samba, Afro-Cuban montuno);
  - **elective styles** (soul, gospel, New Orleans, blues…) can be added inside the track as weights. They are never a track and never required. This replaces SF's "main + up to 2".
- **Inside Classical:** **period variety** (Baroque, Classical, Romantic, 20th century) is required in Repertoire, in the manner of the ABRSM A/B/C lists. Its exact rule is §9 Q2.
- **Access stays open (owner: no locks).** The track decides what is required and offered by default, not what is allowed. Out-of-track play earns XP and badges but never blocks a level.
- **One engine for every course.** Each course declares its tracks and a scope table, in the course and instrument registry (canon wave 2). Each course's table is approved before that course is built.

## 2. Scope kinds and the piano table

- **S, shared:** the same skill and the same material in both tracks. It has one level, which counts for both tracks.
- **V, shared skill with material by track:** the skill is the same, but the items differ. It has **a level per track**.
- **O, one track only:** it counts only in its track.

| Area · sub-area | Kind | Classical | Jazz |
|---|---|---|---|
| Technique · scales, arpeggios, fingers, hands | S | | |
| Touch · dynamics, balance, articulation | S (the measures); its piece evidence follows the track's repertoire | classical pieces | standards (swing articulation, ghost notes) |
| Touch · pedal | S | | |
| Time · pulse, odd meters | S | | |
| Time · subdivision | V | straight, dotted, triplets | swing 8ths, syncopation, Latin feels |
| Harmony · building | S to L2, V from L3 | triads, 7ths | + extensions |
| Harmony · connecting | V | cadences, voice leading, secondary dominants | ii–V–I, guide tones |
| Comping | O | — | yes (bass + voicings, two-hand voicings) |
| Solo · Bass (`bass`; LH alone first, then under an RH melody or line) | V | held notes, stepwise and ground bass, Baroque running bass, broken octaves, murky bass (SOLO §10.4) | roots and 5ths, two-note bass, boogie, walking, tenths (the lower note leads the line), Latin bass |
| Solo · LH harmony (`lhharmony`; LH alone first, then under an RH melody or line; mixed patterns such as stride, waltz, oom-pah credit Bass too, by component) | V | block, broken, Alberti, arpeggiated, nocturne, chorale LH | shells, rootless, LH comp rhythms, Latin figures in the LH |
| Solo · Harmonize a given melody (`reharm`, moved from Harmony, owner 2026-12-16) | V | functional harmonization of a melody (chorale style) | reharmonization; ladders in SPEC-HARMONIZE |
| Solo · Chord melody (`chordmelody`, from L5) | V | a singing line voiced inside chords, `melacc` | block-chord melody, locked hands, shared hands |
| Improvisation | O | — | yes |
| By ear · melodic | V | melodies by ear (k-ear) | call-and-response jazz phrases (k-phrase: chord tones, approaches, enclosures, bebop, ii–V, altered), 2026-12-19 |
| By ear · transposition | S | | |
| By ear · harmonic | V | functional progressions | ii–V, blues |
| Sight-reading | S; V from L4 | score reading | + lead sheets |
| Repertoire · pieces / tunes | V | pieces (period variety) | standards (STANDARDS §12; Latin tunes) |
| Repertoire · from memory | S | | |

Written pieces credit Repertoire only (SOLO §1.4); a realisation take credits the Solo sub-area of its LH role (SOLO §10.2).

**The shared core = the S sub-areas only** (owner 2026-12-15). This supersedes SF's "jazz core as the backbone for everyone". ii–V–I and guide tones are now jazz material of Harmony · connecting. A classical learner learns functional cadences instead: the same skill on other material.

## 3. A level per track

- **Track level t** (classical or jazz) uses the existing promotion rules, unchanged and frozen. Its gating sub-areas are:
  - the S sub-areas;
  - that track's V cells;
  - that track's O sub-areas.

  A sub-area passes by the same rule everywhere: all items, or a mean ≥ 90 with no item < 80.
- **The S level caps both tracks.** A learner cannot be Jazz 6 with scales at 3. The UI names the cap ("held by: Scales").
- **Display:**
  - a one-track learner sees one level, as today;
  - a two-track learner sees both, for example "Piano: Classical 5 · Jazz 3", and every area screen shows the V and O rows per track.
- **Offers and the path:** each track's material is offered at that track's level (the offer gate reads the track level for V and O items, and the S level for S items).
- **Time split:**
  - S minutes are shared;
  - V and O minutes are split equally between two tracks;
  - inside Jazz, electives take a share of jazz-styled content (§9 Q3 sets it);
  - one weighting system replaces both of today's.
- **The ABRSM hint** ("level ≈ grade") is read per track, matching the separate ABRSM Classical and Jazz piano grade sets.

## 4. Adding, removing or switching a track

- **Nothing earned is lost** (memory `never-lose-progress`). Passed items stay passed, and a track level shown never drops.
- **Adding a track** starts its level from what the S core and any already-passed items of that track's V and O give it. A placement test can be offered for it.
- **Removing a track** hides its level from the main screen. Its records are kept and the level returns if the track is re-added.

## 5. What reads the track

| Place | Change |
|---|---|
| Promotion (`gatingSubs`, `firstLevelOf`) | per track. `firstClassical` is removed: Comping is O-jazz |
| Offer gate (`canOffer`), path, By key and By topic | track level for V and O items |
| Daily workout and DA | the §3 split, one system |
| Level test | per track; the S part is tested once |
| Badges and leagues | XP is track-neutral |
| Teacher | may suggest tracks; the student approves |
| Style taster (SF §9) | tastes jazz electives inside Jazz, and the other track for one-track learners |

## 6. Data

- **The course record** holds `tracks: ('classical' | 'jazz')[]` (one or two). It also holds the jazz electives. These replace `styleFocus.main/also` on piano.
- **Every family, step and library item** carries a track tag:
  - `classical`, `jazz` or `jazz:latin`;
  - `shared`, for S material;
  - an elective tag, such as `jazz:soul`.

  Untagged is an error, caught by a test. AUD §4 found untagged jazz families treated as core; tagging them is task T1.
- **Levels:** stored per track for V and O sub-areas, and once for S sub-areas.
- **Migration (no users; the owner's accounts only):** the owner's current focus maps to tracks. Earned items keep their records. The S/V/O split is computed from the tags.

## 7. Other courses (same engine, their own tables, approved before each build)

These are only an outline of likely tracks:
- **Guitar:** classical, jazz, and possibly rock.
- **Bass:** jazz, and possibly groove (funk, Latin).
- **Voice:** classical and jazz/contemporary.
- **Drums:** jazz and groove.

## 8. Tasks (order)

- **T1:** tag every family, step and library item. End jazz-as-core.
- **T2:** the S/V/O table in code (piano), and a level per track in promotion and the offer gate.
- **T3:** one weighting system.
- **T4:** the UI for two levels, the "held by" cap, and the area rows per track. The mockup goes to the owner first.
- **T5:** content gaps.
  - The classical left-hand ladder: waltz bass, broken chords, march bass.
  - Latin rungs where they are missing.
  - The pop-comping families re-checked (§1).
  - **After the owner's answer of 2026-12-25** (which shared steps are jazz: shells, tenths, 6th chords, 9 / 13, swung time, odd metres as comping, the gospel scales, a line over a walking bass). What a classical-only player has left where it is thin:
    - Building chords, Level 1: `k-first-10` only (it ranks in Harmony since 2026-12-25, areaMap `LEVEL_HOME`; a pass from before still counts in Technique). **Classical Building chords Level 1 needs a real step:** the classical Solo spec plans new content there. Level 2: `voicings-2`, `k-sharm-43`, `-44`, `-73`. Level 3: `k-sharm-9` only (`voicings-18` is jazz; a pass from before the change still counts, styles.ts `MOVED_TAGS`).
    - Odd meters, Level 6: `k-rhythm-4` only. Levels 7 and 8: none; the area skips the sub-area there (progressView.ts `subMinChecks`).
    - The maj7, m7 and m7♭5 arpeggios are jazz (owner 2026-12-25, after a second research: ABRSM, RCM and Trinity ask only for the dominant and diminished 7th): `arpeggios-7` is jazz, and a classical-only player has `arpeggios-12` without them. The dominant and diminished 7th stay shared. A step that loses forms for a player shows the title of what is left (styles.ts `TRIMMED_TITLES`, read only in tracks.ts `formsInTracks`): no title names a form the player is not given.
    - Next, approved by the owner and not built yet: whole-tone (`k-mmhm-21`) is shared at Level 8, as ABRSM Grade 8 asks it.
    - No material is optional (owner 2026-12-25): every step is shared, jazz or classical.
    - Open question for the owner: the church modes. They stay tagged as they are today until he decides.
    - Sus as a plain triad: the 4th over the root and 5th, falling to the 3rd, in every key. `k-sharm-73` has it only as a 7sus4 shell; it stays shared as it is until the plain form is written.
- **T6:** resume SPEC-SOLO-PIANO on this model. The left-hand role is V, Comping is O-jazz, and the AUD §7 moves follow the table.

## 9. Owner questions (answered 2026-12-15)

1. **From which level is Latin required in Jazz?** *Default: L3.* Bossa and samba come first, montuno later.
   - **Owner 2026-12-15: approved.** Latin is required in Jazz from L3.
2. **Period variety in Classical Repertoire:** how many periods per level? *Default: from L3, each level's pieces span at least 2 periods; from L5, at least 3.*
   - **Owner 2026-12-15: approved.** 2 periods from L3, 3 from L5.
3. **Electives' share inside Jazz:** *Default: up to 20 % of jazz-styled content.*
   - **Owner 2026-12-15: approved.** Electives ≤ 20 % of jazz-styled content.
4. **The classical-only check.** A learner whose only track is Classical never sees jazz path levels: the Jazz track's levels, path units and level lines are hidden, not shown as locked or at zero. Their records are kept (§4) and return if Jazz is added.
   - **Owner 2026-12-15: approved.**
