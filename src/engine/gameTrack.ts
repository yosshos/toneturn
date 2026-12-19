// A game's track (owner 2026-12-19, AUDIT-FIRSTRUN B2): which games are another track's content. The game registry has one
// list of jazz content (courses.ts JAZZ_GAMES: voicing types, reharm, standards, the brothers, comping, guide tones,
// enclosures, 5-4-3-2, triad pairs, Harris in time, the elevator); every other game is shared (a classical track has no
// game of its own yet; a game for it is one tag here). A learner's own tracks (tracks.ts) decide the games list, the hub
// counts, the workout's game and the games board: one rule, no screen asks per game.
import { JAZZ_GAMES } from './courses';
import type { TrackId } from './styles';

/** Games that are the jazz track's content but are not pack-gated (courses.ts JAZZ_GAMES gates a game by the jazz PACK; these two
 *  open from the path's own floors): the voicing sprint (jazz voicings) and Echols's elevator. They carry the jazz TRACK tag only. */
const JAZZ_TRACK_ONLY = ['voicingsprint', 'elevator'];

/** The track a game belongs to: null = shared (every track). */
export const gameTrackOf = (game: string): TrackId | null => (JAZZ_GAMES.includes(game) || JAZZ_TRACK_ONLY.includes(game) ? 'jazz' : null);
/** Is the game offered to a learner with these tracks? No tracks recorded = every game. */
export const gameInTracks = (game: string, tracks: readonly TrackId[] | undefined): boolean => {
  if (!tracks?.length) return true;
  const t = gameTrackOf(game);
  return t === null || tracks.includes(t);
};
/** The games of a list in the learner's tracks. */
export const gamesInTracks = (games: readonly string[], tracks: readonly TrackId[] | undefined): string[] => games.filter((g) => gameInTracks(g, tracks));
