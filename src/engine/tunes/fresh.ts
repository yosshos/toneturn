// Key freshness (SPEC-STANDARDS-LIBRARY v1.8 §14.14, §14.15): one key per tune, a fresh one. A general rule of every
// TunesTrack (any course, any track); no instrument, course or Role literal here (tests S-R7, S-R11 (i)). Pure.
//
//   • The key of a count = tonic + mode (G major and G minor are two keys): `keyId` ('7' / '7m').
//   • U = the keys of every count the learner holds in this TunesTrack (all levels; one entry per count).
//   • O(T, L) = the intersection, over the Roles required for the tune at L (open at L, and for a minor tune a Role whose
//     key list at L holds a minor key, Q6), of each Role's key list at L for the tune's mode (`tuneKeyTarget`).
//   • freshKeys(O, U): the keys of O not in U; else the least-used tier of O, widened by the next tier while it holds
//     fewer than 3 keys (owner Q7: widen), until O is used up. The unused set is taken as it is.
//   • A count is made when every Role required at L is clean in K at L's target, and K is fresh at that moment. Counts are
//     stored `{ tuneId, level, key, at }` and never lost (memory never-lose-progress): only new counts read freshness.
//   • ONE function for the page and the rank: the tune page's highlight, its suggested key, its key line and the rank's
//     count all read `freshKeys` (§14.15, test S-R14).

import type { StandardEntry } from '../../content/standards/schema';
import { keyId, type KeyRef } from '../practice/keySets';
import type { KeysLeft } from '../practice/keyState';
import { keySuggestRank } from '../practice/keyRound';
import { tuneKeyTarget } from '../standardsLib/keys';
import { isPianoSub } from '../subAreas';
import { takeCardLevel, takeDir, tuneIdOf, type RoleTake } from './roles';
import { roleOpensAt, type RoleId, type TunesTrack } from './tunesTrack';

/** §14.14.1 one count: the tune counted at `level` in `key` (a keyId) at `at` (ms). */
export interface TuneCount {
  tuneId: string;
  level: number;
  key: string;
  at: number;
}

/** A Role's key list at a level for the tune's mode. Injected for a course without key sets (tests use a fake). */
export type RoleKeyTarget = (record: StandardEntry, keySub: string, level: number) => KeyRef[];
/** The default: a piano sub-area reads its key table through `tuneKeyTarget` (never a copied table); a course with no key
 *  sets yet (§3.1: bass, guitar) has the home key only. */
export const defaultKeyTarget: RoleKeyTarget = (record, keySub, level) => (isPianoSub(keySub) ? tuneKeyTarget(record, keySub, level) : [{ pc: record.home.key, minor: record.home.minor }]);

/** The KeyRef of a keyId ('7' → G major, '9m' → A minor). */
export const keyRefOf = (id: string): KeyRef => ({ pc: parseInt(id, 10), minor: id.endsWith('m') });
/** The keyId a take was played in (the tune keeps its mode when transposed). */
export const takeKeyId = (t: Pick<RoleTake, 'key'>, record: StandardEntry): string | null => (t.key === null ? null : keyId({ pc: t.key, minor: record.home.minor }));

/** §13.3 + Q6 the Roles required for the tune at L: open at L, with a key of the tune's mode at L. */
export function requiredRolesAt(tt: TunesTrack, record: StandardEntry, level: number, keyTarget: RoleKeyTarget = defaultKeyTarget): RoleId[] {
  return tt.roles.filter((r) => roleOpensAt(tt, r) <= level && keyTarget(record, r.keySub, level).length > 0).map((r) => r.id);
}

/** §14.14.1 O(T, L): the intersection of the required Roles' key lists at L (the first Role's order); [] with none. */
export function openKeys(tt: TunesTrack, record: StandardEntry, level: number, roles: readonly RoleId[] = requiredRolesAt(tt, record, level), keyTarget: RoleKeyTarget = defaultKeyTarget): KeyRef[] {
  const lists = roles.map((id) => keyTarget(record, tt.roles.find((r) => r.id === id)!.keySub, level));
  if (!lists.length) return [];
  return lists[0].filter((k) => lists.every((l) => l.some((x) => keyId(x) === keyId(k))));
}

/** §14.14.1 U: how many counts use each key (one entry per count). */
export function usedKeys(counts: readonly Pick<TuneCount, 'key'>[]): Map<string, number> {
  const u = new Map<string, number>();
  for (const c of counts) u.set(c.key, (u.get(c.key) ?? 0) + 1);
  return u;
}

/** §14.14.1 freshKeys: unused keys of O; else the least-used tier, widened tier by tier to >= 3 keys (Q7). */
export function freshKeys(open: readonly KeyRef[], used: ReadonlyMap<string, number>): KeyRef[] {
  const n = (k: KeyRef) => used.get(keyId(k)) ?? 0;
  const unused = open.filter((k) => n(k) === 0);
  if (unused.length) return unused;
  const tiers = [...new Set(open.map(n))].sort((a, b) => a - b);
  const out: KeyRef[] = [];
  for (const c of tiers) {
    if (out.length >= 3) break;
    out.push(...open.filter((k) => n(k) === c));
  }
  return out;
}

/** v1.8 §13.5 / §14.14.3 a realisation take with a clean improvised RH also fills the track's improvisation Role in its
 *  key: the same take id, its level min(the rule's stage, the Improv area level when played), the take's tempo. Only the
 *  improvisation side (never the melody); a head-only take or a take whose improvised chorus is not clean fills nothing. */
export function withSoloImprov(tt: Pick<TunesTrack, 'roles' | 'improvRole'>, takes: readonly RoleTake[]): RoleTake[] {
  const real = new Set(tt.roles.filter((r) => r.credit === 'realisation').map((r) => r.id));
  const out: RoleTake[] = [...takes];
  if (!tt.improvRole) return out;
  const derived = new Set(takes.filter((t) => t.fromRole && t.id).map((t) => t.id));
  for (const t of takes) {
    // one take id, one derived take: reading the takes again adds nothing (S-R12)
    if (!real.has(t.role) || !t.improv || t.fromRole || (t.id && derived.has(t.id))) continue;
    const d = takeDir(t, true);
    if (d !== 'improv' && d !== 'both') continue;
    out.push({ tuneId: t.tuneId, role: tt.improvRole, at: t.at, bpm: t.bpm, key: t.key, clean: true, level: t.improv.level, areaLevel: t.improv.areaLevel, ...(t.id ? { id: t.id } : {}), fromRole: t.role });
  }
  return out;
}

/** The keys (keyIds) in which a Role is clean at >= L at L's target (§13.2 item 3: a take below target covers no key). */
export function cleanKeysAt(role: RoleId, takes: readonly RoleTake[], record: StandardEntry, level: number): Set<string> {
  const out = new Set<string>();
  for (const t of takes) {
    if (t.role !== role) continue;
    const lv = takeCardLevel(t, record);
    const k = takeKeyId(t, record);
    if (lv !== null && lv >= level && k !== null) out.add(k);
  }
  return out;
}

/** §14.14.1 the key in which the tune would count at L from its takes, among `fresh` (null: none). */
export function countOf(tt: TunesTrack, record: StandardEntry, level: number, takes: readonly RoleTake[], fresh: readonly KeyRef[], keyTarget: RoleKeyTarget = defaultKeyTarget): string | null {
  if (record.home.homeUnsettled) return null;
  const roles = requiredRolesAt(tt, record, level, keyTarget);
  if (!roles.length) return null;
  const all = withSoloImprov(tt, takes);
  const sets = roles.map((r) => cleanKeysAt(r, all, record, level));
  return fresh.map(keyId).find((k) => sets.every((s) => s.has(k))) ?? null;
}

/** The tune's fresh keys at L for a learner holding `counts` (none when the tune already counts at >= L). */
export function tuneFreshKeys(tt: TunesTrack, record: StandardEntry, level: number, counts: readonly TuneCount[], keyTarget: RoleKeyTarget = defaultKeyTarget): KeyRef[] {
  if (counts.some((c) => c.tuneId === record.id && c.level >= level)) return [];
  return freshKeys(openKeys(tt, record, level, requiredRolesAt(tt, record, level, keyTarget), keyTarget), usedKeys(counts));
}

/**
 * §14.14.1 the new counts after the takes so far: for each tune, the highest level L (from its best card down) with no
 * count at >= L yet, where every required Role is clean in a key fresh at that moment. Called after every take, so the
 * stored counts are the moment's; the stored ones are never changed or dropped (never lose).
 */
export function newCounts(tt: TunesTrack, takes: readonly RoleTake[], counts: readonly TuneCount[], byId: (id: string) => StandardEntry | undefined, keyTarget: RoleKeyTarget = defaultKeyTarget): TuneCount[] {
  const out: TuneCount[] = [];
  const byTune = new Map<string, RoleTake[]>();
  for (const t of takes) {
    const id = tuneIdOf(t.tuneId, byId);
    byTune.set(id, [...(byTune.get(id) ?? []), t]);
  }
  const order = [...byTune.entries()].sort((a, b) => Math.max(...a[1].map((t) => t.at)) - Math.max(...b[1].map((t) => t.at)));
  for (const [tuneId, ts] of order) {
    const rec = byId(tuneId);
    if (!rec) continue;
    const top = Math.max(-1, ...ts.map((t) => takeCardLevel(t, rec) ?? -1), ...withSoloImprov(tt, ts).map((t) => takeCardLevel(t, rec) ?? -1));
    for (let L = top; L >= 0; L--) {
      const held = [...counts, ...out];
      if (held.some((c) => c.tuneId === tuneId && c.level >= L)) break;
      const fresh = tuneFreshKeys(tt, rec, L, held, keyTarget);
      const k = countOf(tt, rec, L, ts, fresh, keyTarget);
      if (k !== null) {
        out.push({ tuneId, level: L, key: k, at: Math.max(...ts.map((t) => t.at)) });
        break;
      }
    }
  }
  return out;
}

/**
 * §14.15 the suggested counting key: inside `fresh`, the shared rotation's rank (`keySuggestRank`: the weakest key first,
 * when the learner's key lines are given), then a key where more of the tune's required Roles are already clean (so one
 * key completes first). Null when nothing counts now.
 */
export function suggestKey(fresh: readonly KeyRef[], cleanRoles: (k: KeyRef) => number, lefts?: readonly KeysLeft[]): KeyRef | null {
  if (!fresh.length) return null;
  const weak = lefts ? keySuggestRank(lefts) : () => 0;
  return fresh.map((k, i) => ({ k, i })).sort((a, b) => weak(a.k) - weak(b.k) || cleanRoles(b.k) - cleanRoles(a.k) || a.i - b.i)[0].k;
}
