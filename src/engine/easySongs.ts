// The easy song of the daily workout at Level 0 (owner 2026-12-24: a beginner's workout holds a song he knows, on both tracks;
// until then a jazz-only learner met no song before Level 1, and a classical one an empty picker). Chosen from the songbook's
// public-domain tunes of the two easiest grades, in the keys of the learner's level (practice/keySets.ts), the melody in one hand
// first. One song at a time: the next one comes when its melody has passed. Pure.

import { CHILDREN_SONG_IDS, SONGBOOK, songNotes, songRange, type SongDef } from '../content/songbook';
import type { Drill, ItemState } from './drills/types';
import { itemTargetBpm } from './drills/plan';
import { songDrill, type SongPart } from './drills/songDrills';
import { keySet } from './practice/keySets';
import { itemPassIn } from './practice/passUnion';
import type { TrackId } from './styles';

export interface EasySong {
  id: string;
  part: SongPart;
}
/** The songbook grades (1 easy … 5 hard) that are Level 0 to 1 material. */
export const EASY_GRADE = 2;
const STYLES: Partial<Record<TrackId, readonly SongDef['style'][]>> = { classical: ['classical', 'folk'], jazz: ['spiritual', 'jazz', 'blues', 'folk'] };

/** The easy songs of a learner's tracks, in the order they are served: a tune a grown-up knows before a nursery one (owner
 *  2026-11-21), his track's styles, the easier grade, the narrower range, the shorter tune. */
export function easySongs(tracks: readonly TrackId[], level: number): SongDef[] {
  const keys = keySet('scales', level);
  const like = tracks.flatMap((t) => STYLES[t] ?? []);
  const rank = (s: SongDef): number[] => {
    const [lo, hi] = songRange(s);
    return [CHILDREN_SONG_IDS.includes(s.id) ? 1 : 0, like.includes(s.style) ? 0 : 1, s.level, hi - lo, songNotes(s).length];
  };
  return SONGBOOK.filter((s) => !s.own && !s.pattern && s.level <= EASY_GRADE && !s.minor && keys.includes(s.key)).sort((a, b) => {
    const [x, y] = [rank(a), rank(b)];
    const i = x.findIndex((v, k) => v !== y[k]);
    return i < 0 ? 0 : x[i] - y[i];
  });
}
const passed = (d: Drill, items: Record<string, ItemState>): boolean => itemPassIn(items, d.itemId, d.startBpm, itemTargetBpm(d)).target;
/** Today's easy song: the first whose melody has not passed yet (all passed: the one with both hands next). Null: none here. */
export function easySongNow(tracks: readonly TrackId[], level: number, items: Record<string, ItemState>): EasySong | null {
  const xs = easySongs(tracks, level);
  for (const part of ['melody', 'both'] as const) for (const s of xs) if (!passed(songDrill(s, part), items)) return { id: s.id, part };
  return xs.length ? { id: xs[0].id, part: 'both' } : null;
}
/** What the block plays: the song, then (time left) the next easy ones, one hand each. */
export function easySongRun(song: EasySong, tracks: readonly TrackId[], level: number): Drill[] {
  const s = SONGBOOK.find((x) => x.id === song.id);
  if (!s) return [];
  return [songDrill(s, song.part), ...easySongs(tracks, level).filter((x) => x.id !== s.id).slice(0, 2).map((x) => songDrill(x, 'melody'))];
}
export const easySongTitle = (song: Pick<EasySong, 'id'>): { en: string; he: string } | null => SONGBOOK.find((s) => s.id === song.id)?.title ?? null;
