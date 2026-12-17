// SPEC-PRACTICE-BY-SUBAREA v2 §10 B3a: key-session rungs for the piano sub-areas the session could not build:
// - Solo piano (SOLO v0.6 §10.1: Bass, LH harmony, Chord melody; each owed by the key round): the LH-alone and LH + RH
//   steps the style rungs do not reach;
// - the native Touch / Time steps (§3.7: key-free; one a session). Pure data.
//
// These rungs sit outside the RESEARCH-TOP-TIERS area ladders (topLadder.ts): most of their families are not in the §1.5
// area table (ladderAreas.ts). So, like the approach licks (block C), keyIndex.ts ladderRungsOf adds them to the key
// ladder; they never feed contentTier's rung
// step, the technique area ranks or the speed-credit rungs. Each rung's `min` is its level's content tier as built
// (contentTier), so the sub-area gate (practice/subGate.ts rungLevelOf) reads the level the By topic tree shows. Every
// level here runs in all 12 keys. They are key-session rungs only (`keyOnly`): the key matrix (daily workout, key grid)
// keeps its cells.
//
// - Technique · arpeggios each hand L0–L2 (arpeggios-1, B10's -22 / -23; §10.2, 2026-12-13: with the round's quota and
//   short visits a Level 1 round of 9 key-based sub-areas closes in its window, tests/keySessionSubArea.test.ts).
//
// Blocks: 'B' the arpeggios (BLOCK_OF in topLadder.ts), 'E' the solo-piano textures and left-hand patterns (they connect chords in the key), 'D'
// Touch / Time (focusSheet's 'control' role). The session groups the key-free rungs as one candidate per area (subGate.ts
// rungSubOf, TOUCH_GROUP / TIME_GROUP): at most one Touch and one Time a session, never one per sub-area (§3.7).

/** [level id, home level (its content tier), block]. Teaching order inside each block = the order written here. */
type SubRung = readonly [id: string, min: number, block: 'B' | 'D' | 'E'];

export const PIANO_SUB_RUNGS: readonly SubRung[] = [
  // Technique · arpeggios L0–L2, each hand: major triads 1–2 octaves (L0), minor triads 1 octave and the left-hand broken
  // chords (L1, B10), minor triads 2 octaves (L2, B10) — the area ladder's arpeggios start at hands together (L3)
  ['arpeggios-1', 0, 'B'],
  ['arpeggios-22', 1, 'B'],
  ['arpeggios-23', 2, 'B'],
  // Solo piano (SOLO v0.6 §10.1: the rungs file by their own sub-area, STEP_SUB): Bass L0–L1 (k-lh-1, -19; -2 is mixed, home LH harmony), L6 walking 10ths
  // and L8 (k-cadlib-13; L7 is a known-empty home cell, V4); LH harmony L1 (Alberti, the two-note shell) and L7–L8 (stride
  // tenths, broken tenths, stride in all keys, stride-style comping)
  ['k-lh-1', 0, 'E'],
  ['accomp-1', 1, 'E'],
  ['k-lh-2', 1, 'E'],
  ['k-lh-19', 1, 'E'],
  ['k-lh-3', 1, 'E'],
  ['accomp-11', 7, 'E'],
  ['accomp-12', 8, 'E'],
  ['accomp-17', 8, 'E'],
  ['k-lh-17', 8, 'E'],
  ['k-lh-10', 6, 'E'],
  ['k-cadlib-13', 8, 'E'],
  // the LH + RH steps, L2–L8: melody over bass (Bass) → shells → stride (LH harmony) → triads and four-note blocks under it
  // (Chord melody, from L5)
  ['k-tex-1', 2, 'E'],
  ['k-tex-2', 3, 'E'],
  ['k-tex-3', 4, 'E'],
  ['k-tex-4', 4, 'E'],
  ['k-harm-13', 5, 'E'],
  ['k-tex-5', 5, 'E'],
  ['k-harm-2', 6, 'E'],
  ['k-tex-6', 6, 'E'],
  ['k-harm-3', 7, 'E'],
  ['k-harm-4', 7, 'E'],
  ['k-tex-7', 7, 'E'],
  ['k-harm-5', 8, 'E'],
  ['k-tex-10', 8, 'E'],
  ['k-tex-13', 8, 'E'],
  // Touch · dynamics / balance / articulation / pedal and Time · pulse / subdivision: the native steps, by level
  ['control-17', 0, 'D'],
  ['control-19', 0, 'D'],
  ['control-20', 1, 'D'],
  ['control-3', 2, 'D'],
  ['control-5', 2, 'D'],
  ['control-10', 2, 'D'],
  ['control-28', 1, 'D'],
  ['control-29', 2, 'D'],
  ['control-30', 3, 'D'],
  ['k-pedal-4', 5, 'D'],
  ['k-pedal-5', 5, 'D'],
  ['k-pedal-6', 6, 'D'],
  ['k-pedal-7', 6, 'D'],
  ['k-pedal-1', 2, 'D'],
  ['k-vocab-1', 2, 'D'],
  ['k-rhythm-1', 2, 'D'],
  ['control-6', 3, 'D'],
  ['control-8', 3, 'D'],
  ['control-14', 3, 'D'],
  ['control-7', 4, 'D'],
  ['control-15', 4, 'D'],
  ['control-18', 4, 'D'],
  ['k-pedal-2', 4, 'D'],
  ['k-rhythm-2', 4, 'D'],
  ['k-rhythm-5', 4, 'D'],
  ['control-1', 5, 'D'],
  // SPEC-LEVELS-BY-COMBINATION R2: portato's grade is L5
  ['control-2', 5, 'D'],
  ['control-4', 5, 'D'],
  ['control-16', 5, 'D'],
  ['control-9', 6, 'D'],
  ['control-13', 6, 'D'],
  ['k-rhythm-3', 6, 'D'],
  ['advanced-12', 7, 'D'],
  ['control-21', 7, 'D'],
  ['k-pedal-3', 7, 'D'],
  ['advanced-13', 8, 'D'],
  ['k-vocab-10', 8, 'D'],
];
