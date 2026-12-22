# Exercise glyph library (owner-approved 2026-12-22, v1.0)

The ONE source of exercise glyphs for every course. Spec: docs/SPEC-EXERCISE-GLYPHS.md.

- `svg/`: the 44 active glyphs. `registry.json`: id, slot, names (en, he), courses (`all`, or the courses a glyph belongs to).
- `archive-v4/`: earlier drawings kept for other courses (not active; never import them directly).
- Logic: a HAND = which hand plays; a KEYBOARD = how two hands relate; numbers and noteheads as musicians write them.
- One ink (`currentColor`), 24x24 grid, 56 px on a wide take screen (never under 48), never mirrored in Hebrew.
- A new course ADDS glyphs here (its own ids for its own hands and moves) and reuses the shared ones: same id, same meaning, same drawing.
- Meaning first, then beauty: a musician must connect the drawing to the term.
