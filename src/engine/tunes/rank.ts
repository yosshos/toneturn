// The tunes Repertoire rank (SPEC-STANDARDS-LIBRARY v1.6 §14): one general engine over a `TunesTrack` (any course, any
// track with a tunes repertoire). It adds no pass rule, threshold or XP rule: the rank is the existing tier test of
// axisRank.ts (`axisRankStageA`) with the `character` condition (§14.5) and two condition values beside it, `directions`
// (§14.4, `dirsOk`) and `memory` (§14.6). Pure. No instrument, course or Role literal (test S-R7): the Roles, the
// direction Role and the memory level come from the TunesTrack.
//
//   • Exercise = a tune: the verified records (§4.5) at their content level (§1.4), with their list class and feel family
//     (§14.5) and whether a verified PD melody exists (the melody slot's source).
//   • Pass = the tune chip (§13.6): one `rep:<sub>:<tuneId>` record per tune (a view record counts as its parent), at the
//     chip, with its direction slots and from-memory level; `src: 'std'` so the Repertoire row counts it in its own track.
//   • Level L = 3 distinct tunes with chip >= L (`min(3, available)`, the keys rule unchanged), from L2 two classes, from
//     L4 two feel families, both directions among them in the direction Role, from the memory level one from memory.
//   • The rank itself is progressView.ts `tunesRank` (the one caller of axisRankStageA, rr-one-engine).
//   • The pass rule is frozen (§14.7): an item's score for the sub-area average is its best clean tempo as a share of the
//     target of §13.4 (`tuneItemScore`, passByAverage.ts `itemScore`).

import type { StandardEntry, StandardRecord } from '../../content/standards/schema';
import type { AxisCondition, AxisExercise, AxisPass, TierChecks } from '../axisRank';
import { isUsPublicDomain } from '../copyright';
import { itemScore } from '../passByAverage';
import { REP_PREFIX } from '../piece/repState';
import { featuresOf } from '../standardsLib/level';
import { targetTempo } from '../standardsLib/targetTempo';
import { roleCard, tuneChip, tuneDirs, tuneIdOf, type RoleCard, type RoleTake } from './roles';
import { openRoles, roleOpensAt, type TunesTrack } from './tunesTrack';

const FEEL_C = new Set(['bossa', 'latin', 'calypso', 'ballad', 'modal']);
/** §14.5 [P] the feel families (the `period` of the character condition). */
const FAMILY: Readonly<Record<string, string>> = { swing: 'swing', bebop: 'swing', waltz: 'waltz', bossa: 'latin', latin: 'latin', calypso: 'latin', ballad: 'ballad', modal: 'modal', funk: 'straight', rock: 'straight', pop: 'straight' };

/** §14.5 the list class (C = Latin, ballad or modal, decided first; A = a blues form; B = a song form) and the feel family. */
export function tuneTagsOf(e: StandardRecord): { cls: 'A' | 'B' | 'C'; period: string } {
  const modal = FEEL_C.has(e.feel) || featuresOf(e).kind === 'modal';
  const cls = modal ? 'C' : e.form.name === 'blues' ? 'A' : 'B';
  return { cls, period: FAMILY[e.feel] ?? e.feel };
}

/** §14.8 the tune has a verified US public-domain melody on `now` (the melody slot's source; the Solo Role serves it). */
export const hasPdMelody = (e: StandardEntry, now: Date = new Date()): boolean => 'melody' in e && !!e.melody && isUsPublicDomain(e.melody.verification.firstPublished, now);

/** The record / exercise id of a tune in a tunes sub-area. */
export const tunePassId = (tt: Pick<TunesTrack, 'sub'>, tuneId: string): string => `${REP_PREFIX}${tt.sub}:${tuneId}`;

/** §14.3 the exercises: the offered records (verified, not a view, not retired) at their content level. */
export function tunesExercises(tt: Pick<TunesTrack, 'sub'>, records: readonly StandardRecord[], now: Date = new Date()): AxisExercise[] {
  return records
    .filter((e) => e.status === 'verified' && !e.viewOf && !e.retired)
    .map((e) => ({ id: tunePassId(tt, e.id), tier: e.level, available: true, keys: 12, ...tuneTagsOf(e), ...(hasPdMelody(e, now) ? { melody: true } : {}) }));
}

export interface TuneState {
  tuneId: string;
  cards: RoleCard[];
  /** §13.6 the tune's level (null: none yet). */
  chip: number | null;
  dirs: { melody?: number; improv?: number };
  memoryAt?: number;
}

/**
 * Each tune's cards, chip and direction slots from the Role takes. `level` = the learner's level in the track (the Roles
 * open at it are required); `shown` = the chips already shown (stored high-waters, by tune id), so a chip never drops.
 */
export function tuneStates(tt: TunesTrack, takes: readonly RoleTake[], ctx: { byId: (id: string) => StandardEntry | undefined; level: number | null; shown?: Readonly<Record<string, number>>; now?: Date }): TuneState[] {
  const open = openRoles(tt, ctx.level);
  const byTune = new Map<string, RoleTake[]>();
  for (const t of takes) {
    const id = tuneIdOf(t.tuneId, ctx.byId);
    byTune.set(id, [...(byTune.get(id) ?? []), t]);
  }
  const out: TuneState[] = [];
  for (const [tuneId, ts] of byTune) {
    const rec = ctx.byId(tuneId);
    if (!rec) continue;
    const cards = tt.roles.map((r) => roleCard(r.id, ts, rec));
    const chip = tuneChip(cards, open, ctx.shown?.[tuneId] ?? null);
    out.push({ tuneId, cards, chip, ...tuneDirs(tt, ts, rec, hasPdMelody(rec, ctx.now)) });
  }
  return out;
}

/** §14.2 the pass records: one per tune with a chip, at the chip, keyed by the parent id. The key is the take's that set
 *  the most recent card. */
export function tunesPasses(tt: Pick<TunesTrack, 'sub'>, states: readonly TuneState[], byId: (id: string) => StandardEntry | undefined): AxisPass[] {
  const out: AxisPass[] = [];
  for (const s of states) {
    if (s.chip === null) continue;
    const rec = byId(s.tuneId);
    const last = s.cards.filter((c) => c.at !== null).sort((a, b) => b.at! - a.at!)[0];
    const at = Math.max(...s.cards.map((c) => c.at ?? 0));
    out.push({
      exerciseId: tunePassId(tt, s.tuneId),
      tier: s.chip,
      key: last?.key ?? null,
      at,
      src: 'std',
      ...(rec && 'feel' in rec ? tuneTagsOf(rec) : {}),
      ...(Object.keys(s.dirs).length ? { dirs: s.dirs } : {}),
      ...(s.memoryAt !== undefined ? { memoryAt: s.memoryAt } : {}),
    });
  }
  return out;
}

export interface TunesRankInput {
  exercises: AxisExercise[];
  passes: AxisPass[];
  rankHW: number | null;
  placedTier: number | null;
  courseTop: number;
  /** §14.4 the improv slot's source at t (an improvisation rule open at t); absent = open at every level. */
  improvSource?: (t: number) => boolean;
}

/** §14.3–§14.6 the tier checks of the tunes sub-area's rank (the one tier test runs in progressView.ts `tunesRank`, the
 *  one caller of axisRankStageA): the direction Role open from its area's first level, the improv slot's source, the
 *  memory level. */
export function tunesTierChecks(tt: TunesTrack, improvSource?: (t: number) => boolean): TierChecks {
  const dirFrom = roleOpensAt(tt, tt.roles.find((r) => r.id === tt.directionRole) ?? { area: '' });
  return { dirRoleOpen: (t) => t >= dirFrom, ...(improvSource ? { improvSource } : {}), memoryFrom: tt.memoryFrom };
}
/** §14.3–§14.6 the conditions of the tunes sub-area's rank beside breadth and keys. */
export const TUNES_CONDITIONS: readonly AxisCondition[] = ['character', 'directions', 'memory'];

/** §14.7 a tune's item score at a level for the frozen average rule: its best clean tempo as a share of that level's target. */
export const tuneItemScore = (record: StandardEntry, level: number, bestBpm: number): number => itemScore(bestBpm, targetTempo(record, level));
