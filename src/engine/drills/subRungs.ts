// SPEC-PRACTICE-BY-SUBAREA v2 §10 B3a: key-session rungs for the piano sub-areas the session could not build:
// - Solo piano (SOLO v0.6 §10.1: Bass, LH harmony, Chord melody; each owed by the key round): the LH-alone and LH + RH
//   steps the style rungs do not reach;
// - the native Touch / Time steps (§3.7: key-free; one a session). Pure data.
//
// These rungs sit outside the RESEARCH-TOP-TIERS area ladders (topLadder.ts): most of their families are not in the §1.5
// area table (ladderAreas.ts). So, like the approach licks (block C), keyIndex.ts ladderRungsOf adds them to the key
// ladder; they never feed contentTier's rung
// step, the technique area ranks or the speed-credit rungs. The table writes no level: a rung opens at its level's content
// tier (keyIndex.ts derives `min` from contentTier, owner 2026-12-18: never a second table), so the sub-area gate
// (practice/subGate.ts rungLevelOf) reads the level the By topic tree shows. Every
// level here runs in all 12 keys. They are key-session rungs only (`keyOnly`): the key matrix (daily workout, key grid)
// keeps its cells.
//
// - Technique · arpeggios each hand L0–L2 (arpeggios-1, B10's -22 / -23; §10.2, 2026-12-13: with the round's quota and
//   short visits a Level 1 round of 9 key-based sub-areas closes in its window, tests/keySessionSubArea.test.ts).
//
// Blocks: 'B' the arpeggios (BLOCK_OF in topLadder.ts), 'E' the solo-piano textures and left-hand patterns (they connect chords in the key), 'D'
// Touch / Time (focusSheet's 'control' role). The session groups the key-free rungs as one candidate per area (subGate.ts
// rungSubOf, TOUCH_GROUP / TIME_GROUP): at most one Touch and one Time a session, never one per sub-area (§3.7).

/** [level id, block]: the level is its content tier (derived where the ladder is built). Teaching order inside each block =
 *  the order written here. */
type SubRung = readonly [id: string, block: 'B' | 'D' | 'E'];

export const PIANO_SUB_RUNGS: readonly SubRung[] = [
  // Technique · arpeggios L0–L2, each hand: major triads 1–2 octaves (L0), minor triads 1 octave and the left-hand broken
  // chords (L1, B10), minor triads 2 octaves (L2, B10) — the area ladder's arpeggios start at hands together (L3)
  ['arpeggios-1', 'B'],
  ['arpeggios-22', 'B'],
  ['arpeggios-23', 'B'],
  // Solo piano (SOLO v0.6 §10.1: the rungs file by their own sub-area, STEP_SUB): Bass L0–L1 (k-lh-1, -19; -2 is mixed, home LH harmony), L6 walking 10ths
  // and L8 (k-cadlib-13; L7 is a known-empty home cell, V4); LH harmony L1 (Alberti, the two-note shell) and L7–L8 (stride
  // tenths, broken tenths, stride in all keys, stride-style comping)
  ['k-lh-1', 'E'],
  ['accomp-1', 'E'],
  ['k-lh-2', 'E'],
  ['k-lh-19', 'E'],
  ['k-lh-3', 'E'],
  ['accomp-11', 'E'],
  ['accomp-12', 'E'],
  ['accomp-17', 'E'],
  ['k-lh-17', 'E'],
  ['k-lh-10', 'E'],
  ['k-cadlib-13', 'E'],
  // the LH + RH steps, L2–L8: melody over bass (Bass) → shells → stride (LH harmony) → triads and four-note blocks under it
  // (Chord melody, from L5)
  ['k-tex-1', 'E'],
  ['k-tex-2', 'E'],
  ['k-tex-3', 'E'],
  ['k-tex-4', 'E'],
  ['k-harm-13', 'E'],
  ['k-tex-5', 'E'],
  ['k-harm-2', 'E'],
  ['k-tex-6', 'E'],
  ['k-harm-3', 'E'],
  ['k-harm-4', 'E'],
  ['k-tex-7', 'E'],
  ['k-harm-5', 'E'],
  ['k-tex-10', 'E'],
  ['k-tex-13', 'E'],
  // Touch · dynamics / balance / articulation / pedal and Time · pulse / subdivision: the native steps, by level
  ['control-17', 'D'],
  ['control-31', 'D'],
  ['control-32', 'D'],
  ['control-22', 'D'],
  ['control-33', 'D'],
  ['control-23', 'D'],
  ['control-34', 'D'],
  ['control-19', 'D'],
  ['control-20', 'D'],
  ['control-3', 'D'],
  ['control-5', 'D'],
  ['control-10', 'D'],
  ['control-28', 'D'],
  ['control-29', 'D'],
  ['control-30', 'D'],
  ['k-pedal-4', 'D'],
  ['k-pedal-5', 'D'],
  ['k-pedal-6', 'D'],
  ['k-pedal-7', 'D'],
  ['k-pedal-1', 'D'],
  ['k-vocab-1', 'D'],
  ['k-rhythm-1', 'D'],
  ['control-6', 'D'],
  ['control-8', 'D'],
  ['control-14', 'D'],
  ['control-7', 'D'],
  ['control-15', 'D'],
  ['control-18', 'D'],
  ['k-pedal-2', 'D'],
  ['k-rhythm-2', 'D'],
  ['k-rhythm-5', 'D'],
  ['control-1', 'D'],
  // SPEC-LEVELS-BY-COMBINATION R2: portato's grade is L5
  ['control-2', 'D'],
  ['control-4', 'D'],
  ['control-16', 'D'],
  ['control-35', 'D'],
  ['control-36', 'D'],
  ['control-9', 'D'],
  ['control-13', 'D'],
  ['control-37', 'D'],
  ['control-38', 'D'],
  ['k-rhythm-3', 'D'],
  ['advanced-12', 'D'],
  ['control-21', 'D'],
  ['control-39', 'D'],
  ['control-40', 'D'],
  ['k-pedal-3', 'D'],
  ['advanced-13', 'D'],
  ['control-24', 'D'],
  ['control-42', 'D'],
  ['control-25', 'D'],
  ['control-41', 'D'],
  ['k-vocab-10', 'D'],
];
