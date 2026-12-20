// The tunes take store (SPEC-STANDARDS-LIBRARY v1.8 §13.2, §13.5, §14.14): every Role take of a tune, saved once, read by
// the Role cards, the tune chip, the counts and the rank. One store per TunesTrack (any course, any track), synced with
// the settings (`tunes`, merged by union: never-lose-progress). Pure.
//
//   • A take: id, tune, Role, key (= the tune's home + the interval it was played at, `countedKey`; never the first chord),
//     variant (Comp: the voicing / comp type; Improvise: the rule; Solo: the LH pattern and its Solo sub-area, and melody
//     or improvised RH), the level asked, the learner's level in the Role's area when played, bpm, clean.
//   • One realisation take with a clean improvised RH also fills the improvisation Role in its key: ONE take id, each area
//     credited once from its own component (fresh.ts withSoloImprov; the area credit is credit.ts roleTakeCredit).
//   • Counts are computed after each take (fresh.ts newCounts) and stored beside the takes; a stored count never changes.

import type { StandardEntry } from '../../content/standards/schema';
import { countedKey } from '../standardsLib/homeCheck';
import { newCounts, type RoleKeyTarget, defaultKeyTarget, type TuneCount } from './fresh';
import type { RealisationContent, RoleTake, TuneChorus } from './roles';
import type { RoleId, TunesTrack } from './tunesTrack';

/** What the take played (§13.2 per-key rows). `sub` = a realisation take's home Solo sub-area. */
export interface TakeVariant {
  /** A short id of the variant (a voicing type, a comp rhythm, an improvisation rule, an LH pattern). */
  id: string;
  /** The realisation take's home Solo sub-area (null for an area Role). */
  sub?: string;
  /** A realisation take's RH: the melody, or an improvisation. */
  rh?: 'melody' | 'improv';
}

export interface TuneTake extends RoleTake {
  id: string;
  /** Semitones from the tune's home (the key is home + interval, `countedKey`). */
  interval: number;
  variant: TakeVariant;
}

export interface TuneStore {
  takes: TuneTake[];
  counts: TuneCount[];
  /** SPEC-WORKOUT-PICKER §5.2: the tune chosen as the daily workout's Repertoire item (merged by newest `at`). */
  current?: TuneCurrent | null;
}
/** The Repertoire tune in progress and its Role (set by the picker; null = cleared by a change). */
export interface TuneCurrent {
  tuneId: string;
  role: RoleId;
  at: number;
}
export const emptyTuneStore = (): TuneStore => ({ takes: [], counts: [] });

/** The store's key in the settings map (one store per TunesTrack). */
export const tuneStoreKey = (tt: Pick<TunesTrack, 'course' | 'track'>): string => `${tt.course}:${tt.track}`;

export interface TakeInput {
  tuneId: string;
  role: RoleId;
  interval: number;
  variant: TakeVariant;
  /** The level asked. */
  level: number;
  /** The learner's level in the Role's area when played (null: none yet). */
  areaLevel: number | null;
  bpm: number;
  clean: boolean;
  at: number;
  choruses?: TuneChorus[];
  memory?: boolean;
  content?: RealisationContent;
  improv?: { level: number; areaLevel: number | null };
}

/** A take id: stable per tune, Role and time (one take, one id, wherever it is read). */
export const takeIdOf = (i: Pick<TakeInput, 'tuneId' | 'role' | 'at'>): string => `${i.tuneId}:${i.role}:${i.at.toString(36)}`;

/** §14.14 the take record: its key from the home and the interval (`countedKey`), never from the first chord. */
export function makeTake(record: StandardEntry, i: TakeInput): TuneTake {
  return {
    id: takeIdOf(i),
    tuneId: i.tuneId,
    role: i.role,
    at: i.at,
    bpm: i.bpm,
    key: countedKey(record.home, i.interval),
    interval: ((i.interval % 12) + 12) % 12,
    clean: i.clean,
    level: i.level,
    areaLevel: i.areaLevel,
    variant: i.variant,
    ...(i.choruses ? { choruses: i.choruses } : {}),
    ...(i.memory ? { memory: true } : {}),
    ...(i.content ? { content: i.content } : {}),
    ...(i.improv ? { improv: i.improv } : {}),
  };
}

/** Save one take and the counts it makes (a take id already saved is not saved twice). */
export function addTake(tt: TunesTrack, store: TuneStore, take: TuneTake, byId: (id: string) => StandardEntry | undefined, keyTarget: RoleKeyTarget = defaultKeyTarget): TuneStore {
  if (store.takes.some((t) => t.id === take.id)) return store;
  const takes = [...store.takes, take];
  return { takes, counts: [...store.counts, ...newCounts(tt, takes, store.counts, byId, keyTarget)], ...(store.current !== undefined ? { current: store.current } : {}) };
}

/** §5.2: the store with a Repertoire tune chosen (or cleared, `null`) at `at`. */
export const withCurrentTune = (store: TuneStore | undefined, tuneId: string | null, role: RoleId, at: number): TuneStore => ({ ...(store ?? emptyTuneStore()), current: tuneId ? { tuneId, role, at } : { tuneId: '', role, at } });

/**
 * §5.2 the Repertoire tune in progress: the chosen one until it counts (a count of it after the choice) — else the most
 * recently played tune not yet counted (the same rule as `currentLibraryPiece`: playing a tune directly fills the block).
 * A choice cleared by a change (empty id) and newer than every take reads as none.
 */
export function currentTuneOf(store: TuneStore | undefined): { tuneId: string; role: RoleId } | null {
  if (!store) return null;
  const counted = (id: string, since: number) => store.counts.some((c) => c.tuneId === id && c.at >= since);
  const cur = store.current;
  if (cur?.tuneId && !counted(cur.tuneId, cur.at)) return { tuneId: cur.tuneId, role: cur.role };
  const last = [...store.takes].reverse().find((t) => !store.counts.some((c) => c.tuneId === t.tuneId));
  if (!last || (cur && cur.at >= last.at)) return null;
  return { tuneId: last.tuneId, role: last.role };
}

/** Two devices' stores joined: every take once (by id), every count once (by tune and level, the earliest kept). */
export function mergeTuneStores(a: TuneStore | undefined, b: TuneStore | undefined): TuneStore {
  const takes = new Map<string, TuneTake>();
  for (const t of [...(a?.takes ?? []), ...(b?.takes ?? [])]) if (!takes.has(t.id)) takes.set(t.id, t);
  const counts = new Map<string, TuneCount>();
  for (const c of [...(a?.counts ?? []), ...(b?.counts ?? [])]) {
    const k = `${c.tuneId}@${c.level}`;
    const had = counts.get(k);
    if (!had || c.at < had.at) counts.set(k, c);
  }
  // §5.2: the newest choice wins (two devices never lose a choice)
  const cur = [a?.current, b?.current].filter((x): x is TuneCurrent => !!x).sort((x, y) => y.at - x.at)[0];
  return { takes: [...takes.values()].sort((x, y) => x.at - y.at), counts: [...counts.values()].sort((x, y) => x.at - y.at), ...(cur ? { current: cur } : {}) };
}

/** The settings map joined store by store. */
export function mergeTuneMaps(a: Readonly<Record<string, TuneStore>> | undefined, b: Readonly<Record<string, TuneStore>> | undefined): Record<string, TuneStore> | undefined {
  if (!a && !b) return undefined;
  const out: Record<string, TuneStore> = {};
  for (const k of new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])) out[k] = mergeTuneStores(a?.[k], b?.[k]);
  return out;
}
