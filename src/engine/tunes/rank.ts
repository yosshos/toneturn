// The tunes Repertoire rank (SPEC-STANDARDS-LIBRARY v1.6 §14): one general engine over a `TunesTrack` (any course, any
// track with a tunes repertoire). It adds no pass rule, threshold or XP rule: the rank is the existing tier test of
// axisRank.ts (`axisRankStageA`) with the `character` condition (§14.5) and two condition values beside it, `directions`
// (§14.4, `dirsOk`) and `memory` (§14.6). Pure. No instrument, course or Role literal (test S-R7): the Roles, the
// direction Role and the memory level come from the TunesTrack.
//
//   • Exercise = a tune: the verified records (§4.5) at their content level (§1.4), with their list class and feel family
//     (§14.5) and whether a verified PD melody exists (the melody slot's source).
//   • Pass = the tune's count (v1.8 §13.6, §14.14): one `rep:<sub>:<tuneId>` record per counted tune (a view record counts
//     as its parent), at its highest count, with the count's key, its direction slots, Solo sub-areas and from-memory
//     level; `src: 'std'` so the Repertoire row counts it in its own track.
//   • Level L = n = `tunesPerLevel` distinct tunes counted at >= L (`min(n, available)`; no key demand beyond the one fresh
//     key of each count), >= ceil(n/2) of them at their own level >= L, from L2 two classes, from L3 all 3 classes over L
//     and L - 1, from L4 two feel families, both directions in the direction Role, >= min(2, n) Solo sub-areas, from the
//     memory level one from memory.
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
import { roleCard, takeCardLevel, tuneChip, tuneDirs, tuneIdOf, type RoleCard, type RoleTake } from './roles';
import { homeSoloSub } from './credit';
import { keyRefOf, requiredRolesAt, withSoloImprov, type TuneCount } from './fresh';
import { isPianoSub, SUB_AREA } from '../subAreas';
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
    .map((e) => ({ id: tunePassId(tt, e.id), tier: e.level, available: true, keys: 0, ...tuneTagsOf(e), ...(hasPdMelody(e, now) ? { melody: true } : {}) }));
}

export interface TuneState {
  tuneId: string;
  cards: RoleCard[];
  /** §13.6 the tune's level (null: none yet). */
  chip: number | null;
  dirs: { melody?: number; improv?: number };
  memoryAt?: number;
  /** v1.8 §14.14 the tune's counts (level + key), never lost. */
  counts: TuneCount[];
  /** v1.8 §14.12 the home Solo sub-areas of its clean realisation takes, each at its highest card level. */
  solos: Record<string, number>;
}

/**
 * Each tune's cards, chip, direction slots, counts and Solo sub-areas from the Role takes (a realisation take with a clean
 * improvised RH also fills the improvisation Role, one take id: withSoloImprov). `level` = the learner's level in the track
 * (the Roles required at it hold the chip, §13.3 with Q6); `shown` = the chips already shown (stored high-waters, by tune
 * id), so a chip never drops; `counts` = the stored counts (§14.14).
 */
export function tuneStates(tt: TunesTrack, takes: readonly RoleTake[], ctx: { byId: (id: string) => StandardEntry | undefined; level: number | null; shown?: Readonly<Record<string, number>>; now?: Date; counts?: readonly TuneCount[] }): TuneState[] {
  const byTune = new Map<string, RoleTake[]>();
  for (const t of takes) {
    const id = tuneIdOf(t.tuneId, ctx.byId);
    byTune.set(id, [...(byTune.get(id) ?? []), t]);
  }
  const real = new Set(tt.roles.filter((r) => r.credit === 'realisation').map((r) => r.id));
  const out: TuneState[] = [];
  for (const [tuneId, ts] of byTune) {
    const rec = ctx.byId(tuneId);
    if (!rec) continue;
    const all = withSoloImprov(tt, ts);
    const cards = tt.roles.map((r) => roleCard(r.id, all, rec));
    const req = requiredRolesAt(tt, rec, ctx.level ?? 0);
    const chip = tuneChip(cards, req.length ? req : openRoles(tt, ctx.level), ctx.shown?.[tuneId] ?? null);
    const solos: Record<string, number> = {};
    for (const t of ts) {
      if (!real.has(t.role) || !t.clean) continue;
      const lv = takeCardLevel(t, rec);
      const sub = homeSoloSub(t.content);
      if (lv !== null && sub) solos[sub] = Math.max(solos[sub] ?? -1, lv);
    }
    out.push({ tuneId, cards, chip, ...tuneDirs(tt, ts, rec, hasPdMelody(rec, ctx.now)), counts: (ctx.counts ?? []).filter((c) => c.tuneId === tuneId), solos });
  }
  return out;
}

/** The numeric key of a pass record (a count's key: the pitch class, + 12 for a minor key). */
export const countKeyNum = (key: string): number => keyRefOf(key).pc + (keyRefOf(key).minor ? 12 : 0);

/** §14.2 / v1.8 §13.6 the pass records: one per COUNTED tune, at its highest count (the count, not the chip, is what the
 *  rank reads; count ≤ chip), keyed by the parent id, with the count's key. */
export function tunesPasses(tt: Pick<TunesTrack, 'sub'>, states: readonly TuneState[], byId: (id: string) => StandardEntry | undefined): AxisPass[] {
  const out: AxisPass[] = [];
  for (const s of states) {
    if (!s.counts.length) continue;
    const top = s.counts.reduce((a, b) => (b.level > a.level ? b : a));
    const rec = byId(s.tuneId);
    out.push({
      exerciseId: tunePassId(tt, s.tuneId),
      tier: top.level,
      key: countKeyNum(top.key),
      at: top.at,
      src: 'std',
      ...(rec && 'feel' in rec ? tuneTagsOf(rec) : {}),
      ...(Object.keys(s.dirs).length ? { dirs: s.dirs } : {}),
      ...(s.memoryAt !== undefined ? { memoryAt: s.memoryAt } : {}),
      ...(Object.keys(s.solos).length ? { solos: s.solos } : {}),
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
 *  one caller of axisRankStageA): n (`tunesPerLevel`, v1.8), the direction Role open from its area's first level, the improv
 *  slot's source, the memory level, and the Solo sub-areas open at t (§14.12, from the config's list). */
export function tunesTierChecks(tt: TunesTrack, improvSource?: (t: number) => boolean, subFirst: (sub: string) => number | null = soloFirst): TierChecks {
  const dirFrom = roleOpensAt(tt, tt.roles.find((r) => r.id === tt.directionRole) ?? { area: '' });
  return { dirRoleOpen: (t) => t >= dirFrom, ...(improvSource ? { improvSource } : {}), memoryFrom: tt.memoryFrom, need: tt.tunesPerLevel, soloSubsOpen: (t) => tt.soloSubs.filter((s) => (subFirst(s) ?? 99) <= t).length };
}
const soloFirst = (sub: string): number | null => (isPianoSub(sub) ? SUB_AREA[sub].first : 0);
/** §14.3–§14.6, v1.8 §14.3 / §14.5 / §14.12 the conditions of the tunes sub-area's rank beside breadth. */
export const TUNES_CONDITIONS: readonly AxisCondition[] = ['character', 'directions', 'memory', 'own', 'span', 'solos'];

/** §14.7 a tune's item score at a level for the frozen average rule: its best clean tempo as a share of that level's target. */
export const tuneItemScore = (record: StandardEntry, level: number, bestBpm: number): number => itemScore(bestBpm, targetTempo(record, level));
