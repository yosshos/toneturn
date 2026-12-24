// The time limits of the first levels (owner 2026-12-24): a beginner's exercise was held to a professional's ear at a slow tempo (30 ms at
// ♩49, 2 % of the beat). Levels 0 to 3 get room, by the EXERCISE's level, never the player's; from Level 4 nothing changes. The room is
// only ever added: a take is graded on the limits of every level first, and on these only when it was not clean there (analyze.ts
// analyzeTake), so no take and no stored pass can fall by them. THE table; no other file holds a number of it. Pure.

export interface LevelLimits {
  /** The spread of the notes around the take's own time, as a share of the gap between two notes (or two beats, when the notes are further
   *  apart than the clicks). */
  spread: number;
  /** Evenness: the variation of the gaps, in step with it (tierBounds.ts tierTiming has the same pairs). */
  cv: number;
  /** The hands apart (ms). */
  hands: number;
  /** The notes of one chord apart (ms). */
  chord: number;
}
const TABLE: readonly { to: number; limits: LevelLimits }[] = [
  { to: 1, limits: { spread: 0.12, cv: 0.15, hands: 60, chord: 60 } },
  { to: 3, limits: { spread: 0.09, cv: 0.11, hands: 45, chord: 45 } },
];
/** The room of an exercise's level; null from Level 4 on, and where the exercise has no level (a piece, a drill of one's own). */
export const levelLimits = (level: number | null | undefined): LevelLimits | null => (level === null || level === undefined || level < 0 ? null : (TABLE.find((x) => level <= x.to)?.limits ?? null));
/** The spread limit (ms) at this gap. */
export const spreadRoom = (l: LevelLimits, noteGapMs: number, beatMs: number): number => l.spread * Math.min(noteGapMs, beatMs);
/** The spread limit a take was graded on: its level's room where that is what it was graded on, else the limit of every level. */
export const sdLimOf = (m: { sdLim?: number; sdRoom?: number }): number | undefined => m.sdRoom ?? m.sdLim;
