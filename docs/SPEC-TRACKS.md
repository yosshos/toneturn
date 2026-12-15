# SPEC-TRACKS v0.1 (2026-12-15): what a chosen style changes in a course

Doc status: draft — for the owner's review; nothing is built and nothing is decided until the owner answers §9 (2026-12-15)

Facts: docs/AUDIT-COMPING-SOLO-STYLE-2026-12-15.md (AUD). Today's model: SPEC-STYLE-FOCUS (SF). Owner statements so far (2026-12-15), recorded as statements, not decisions:
- a classical-only learner never needs jazz repertoire, and a jazz-only learner never needs classical repertoire;
- the style choice changes more than Repertoire. Left-hand roles in Solo piano differ between classical and jazz. A learner with both styles gets both; a learner with one style gets only that style's.
- whether this is a "preferred style" or a "track in a course", and whether it is one engine for every course, is to be specced (this document).

## 0. The problem today (AUD §4)

1. **Style only weights; it never decides what is required.**
   - SF's 60/30/10 changes how often style-tagged content comes up.
   - Exactly one gate depends on style: Comping is required from L2, or from L5 in a classical focus (`subAreas.ts:87`).
2. **Jazz is "core" for everyone.**
   - Untagged families count as core, and `pathStyleRank` also treats `jazz` as core.
   - So a classical-only learner is served, and gated on, jazz left-hand patterns (`lefthand` from L0), jazz textures (`melodychords` from L2) and improvisation lines (from L0).
3. **Two weighting systems that disagree:**
   - 60/30/10 by style, for content inside a block;
   - 70/30 by style group, for area minutes.
4. **Gates and shares contradict each other for classical:**
   - Improv gets 0 % of a classical learner's minutes, yet gates from L0.
   - Comping gets 2 % of the minutes, yet gates from L5.
5. **Classical material is thin where the style should matter.** The classical left-hand roles are Alberti in two steps and one Touch step; there is no waltz bass, broken chords or march bass.

## 1. Term and model (recommendation)

- **Name: "track" (מסלול).** It is a per-course choice of one main style plus up to 2 more, the same multi-select as SF today. It does two jobs:
  1. **Scope:** which sub-areas, and which material inside them, count toward the learner's level.
  2. **Weight:** how practice time is split among them. This replaces both of today's systems with one.
- **Access stays open (SF §2, owner "no locks").** Every style's content can be played by everyone. The track decides what is **required and offered by default**, not what is allowed. Material outside the track that the learner plays still earns XP and badges, but it never blocks a level.
- **One engine for every course.** Each course declares its styles and a scope table (§2). The table lives in the course and instrument registry (canon wave 2), so guitar, bass, voice and drums use the same code with their own tables.

## 2. The scope table: every sub-area gets a style scope

Three kinds of sub-area:
- **S, shared:** the same skill and the same material for every track.
- **V, shared skill, material by style:** the skill is the same, but the items come from the chosen styles. Example: the left hand's role under a melody, which is Alberti for classical and shells for jazz.
- **O, style-only:** the sub-area exists only in the tracks that have it.

Proposed piano table. The material cells are proposals; jazz and pop content exists today, while classical gaps are marked.

| Area · sub-area | Kind | Classical | Jazz | Pop |
|---|---|---|---|---|
| Technique · scales, arpeggios, fingers, hands | S | all | all | all |
| Touch · dynamics, balance, articulation | S skill, V material in pieces | classical pieces | standards (swing articulation, ghost notes) | songs |
| Touch · pedal | S | | | |
| Time · pulse | S | | | |
| Time · subdivision | V | straight, dotted, triplets | swing 8ths, syncopation | straight 16ths, syncopation |
| Time · odd meters | S (L6+) | | | |
| Harmony · building | S | triads, 7ths | + extensions (L3+) | triads, add9, sus |
| Harmony · connecting | V | cadences, voice leading, secondary dominants | ii–V–I, guide tones | I–V–vi–IV families |
| Harmony · reharm | O | — | yes | open |
| Comping (bass + voicings, two-hand voicings) | O | — | yes | yes |
| Solo · left-hand role under a melody or line | V | Alberti, waltz, broken chords, march bass (**gap**) | shells, rootless, stride | root–5, broken patterns |
| Improvisation | O | — (open: partimento and cadenzas exist historically; not proposed) | yes | yes (blues, pop) |
| By ear · melodic, transposition | S | | | |
| By ear · harmonic | V | functional progressions | ii–V, blues | pop progressions |
| Sight-reading | S; V from L4 | score reading | + lead sheets | + chord charts |
| Repertoire · pieces / tunes | V | pieces | standards (STANDARDS §12) | songs |
| Repertoire · from memory | S | | | |

## 3. Two or three tracks

- **S sub-areas:** counted once.
- **O sub-areas:** in scope if any chosen track has them.
- **V sub-areas:** the owner's statement is "both styles give both". Two options for counting:
  - **(a) Union.** The level's items are the union of both styles' items. The pass rule (all items, or a mean ≥ 90 with none < 80) runs over the union. This is the most honest, but a two-style learner does about twice the work in V sub-areas.
  - **(b) Union with the count split.** Each chosen style must be represented: its first items at that level are required. The number of items needed per level stays the same as for one style, and is split by the track weights (main 60, second 40). Work is not doubled.

  **Recommendation: (b).** Two styles mean breadth, not double load. With (a), the level of a two-style learner would lag for no musical reason.
- **Weights:** a single split, main / also / rest = 60 / 30 / 10 (SF), applied to both minutes and content. The 70/30 group blend is removed.

## 4. The shared core

SF (2026-11-22) made the jazz core (ii–V–I, guide tones, voicings) the backbone for everyone. This conflicts with "one style gets only its own". The proposed meaning of the core is **S sub-areas only**. ii–V–I and guide tones move to Harmony · connecting, jazz material. A classical learner gets functional cadences instead, which is the same skill (connecting chords with minimal motion) on other material. **Owner question Q2.**

## 5. Adding, removing or switching a track

- **Nothing earned is lost** (memory `never-lose-progress`). Passed items stay passed, and levels already shown never drop.
- **Adding a track** applies from the next level up. The new style's items at levels already passed are offered as catch-up, but never required.
- **Removing a track:** its O sub-areas leave the level requirement. Their records are kept and shown as "outside your track".
- **Switching the main track** changes the weights at once. The scope changes as in adding and removing.

## 6. What reads the track

| Place | Change |
|---|---|
| Promotion: gating sub-areas (`gatingSubs`, `firstLevelOf`) | in scope only. `firstClassical` is replaced by the table |
| Offer gate (`canOffer`) and the path | the default offer comes from the track; out-of-track material stays reachable from Drills |
| Daily workout and DA | one weight system (§3) |
| Level test | only in-scope sub-areas and material |
| Badges and leagues | XP is track-neutral; badges count any material |
| Teacher | may suggest a track; the student approves (SF §3) |
| Style taster (SF §9) | unchanged; it is how a learner discovers a second track |

## 7. Other courses (same engine, their own tables; outline only)

- **Guitar:** classical (fingerstyle, reading), jazz (comping, chord-melody), rock/pop (riffs, rhythm). Comping is O for jazz and pop. Chord-melody is V.
- **Bass:** jazz (walking), pop/rock/funk (grooves), Latin (tumbao). Lines are V.
- **Voice:** classical, jazz and pop singing. Technique is S; style, phrasing and repertoire are V.
- **Drums:** styles are grooves. Grooves are V; rudiments are S.

Each course's table is written and approved before that course is built.

## 8. Consequences for the open specs

- **SPEC-SOLO-PIANO:** the left-hand role is V (classical and jazz ladders); Comping is O. The AUD §7 moves follow the table.
- **STANDARDS §12:** standards are the jazz V material of Repertoire. A two-style learner counts under §3.
- **The audit's fixes** (tag jazz families, end jazz-as-core, one weight system, fill classical left-hand roles) become tasks under this spec.

## 9. Owner questions (each with a default)

1. **Name and model:** "track" (מסלול) that decides scope and weight, with access staying open. *Default: yes.*
2. **The shared core:** only S sub-areas are shared; ii–V–I is jazz material of a shared skill. *Default: yes.*
3. **Counting with two tracks:** (b), union with the count split 60/40. *Default: (b).*
4. **Improvisation for classical-only learners:** out of scope. *Default: out.*
5. **Pop as a track:** pop as its own track, with Comping and Improv in scope and pop material. *Default: yes; the pop table is proposed in §2.*
6. **One engine for every course, with each course's table approved before it is built.** *Default: yes.*
