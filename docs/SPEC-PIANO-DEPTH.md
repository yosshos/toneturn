# SPEC: Piano sub-area depth (v0, 2026-12-14)

Doc status: draft — v0, the frame and template; sections per area group in docs/piano-depth/ (2026-12-14)

The owner asked on 2026-12-14 that EVERY piano sub-area be specified as deeply as Touch, Time and Pedal:
- the level range;
- each level's difficulty steps inside the level;
- the combination with other axes;
- the link to classical and jazz pieces, the piece coach, improvisation and the variation engine (one unified engine).

The sections are written per area group in `docs/piano-depth/`.

## The template (every sub-area, same order)
1. **Range:** the first level that requires it, the last level, and beyond Level 8.
2. **Level table, L0 to L8 and beyond:** the axis's own grade (skills and content, sourced); the concurrent axes k (SPEC-LEVELS-BY-COMBINATION §2.2); the fast target and slow floor.
3. **The ladder inside each level:** ordered difficulty steps. Each step names what changes (scope, hands, tempo, density, an extra axis) and what opens the next step.
4. **Combination:** which variation axes combine with it, the conflicts, the load cost (SPEC-VARIATION-LOAD), and the improvisation constraints that use it.
5. **Measurement:** the measures and thresholds. Pass rules are frozen; new windows are logged only. One feedback line per miss, naming the measured value, the target and the next step.
6. **Pieces:** the classical (and jazz) repertoire that trains it, per level; piece variants that credit it; what the piece coach does with it.
7. **Where it is served:** By topic, By key (never piece variants), daily workout, Path, level test, rounds.
8. **Content gaps:** KNOWN_EMPTY cells, and how to fill them (verified theory only, public domain only, never composed music).
9. **Sources:** every row tagged [V] (source plus page) or [I].
10. **Tests and sims.**

## Sections
| Group | Sub-areas | File |
|---|---|---|
| A | Technique: scales, arpeggios, fingers, hands. Harmony & voicings: build, connect | `piano-depth/A-technique-harmony.md` |
| B | Touch: dynamics (with loud-shape, accent), articulation (with artic-shape), balance. Pedal → SPEC-PEDAL | `piano-depth/B-touch.md` |
| C | Time: pulse, subdivision, odd meters (with swing, click, place, slow) | `SPEC-TIME-DEPTH.md` |
| D | Comping; Solo piano: left-hand patterns, melody with chords; Improvisation: lines, vocabulary | `piano-depth/D-comping-solo-improv.md` |
| E | By ear: melodic, harmonic, transposition, sing; Sight-reading; Repertoire: pieces, memory | `piano-depth/E-ear-reading-repertoire.md` |
