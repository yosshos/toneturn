// The tune page's view (SPEC-STANDARDS-LIBRARY v1.8 §13.2, §14.13, §14.15; mockup docs/mock-jazz-tune-card.html, approved
// 2026-12-17): the Role cards (the key tiles with the keys that count now, the used keys, the per-key rows), the key
// choice (the suggested counting key, the line for a key that will not count) and the below-your-level block. Pure; the
// page never computes keys itself: every highlight, suggestion and line reads `tuneFreshKeys` (fresh.ts), the one function
// the rank's count reads too (test S-R14). Any TunesTrack; the Role names and texts are the screen's.

import type { StandardEntry } from '../../content/standards/schema';
import { GRID_ORDER, type KeyMarkKind } from '../practice/keyGridView';
import { keyId, type KeyRef } from '../practice/keySets';
import type { KeysLeft } from '../practice/keyState';
import { targetTempo } from '../standardsLib/targetTempo';
import { hasPdMelody, tuneStates } from './rank';
import { cleanKeysAt, defaultKeyTarget, keyRefOf, openKeys, requiredRolesAt, suggestKey, takeKeyId, tuneFreshKeys, usedKeys, withSoloImprov, type RoleKeyTarget, type TuneCount } from './fresh';
import { takeCardLevel, tuneIdOf, type RoleTake } from './roles';
import type { TuneStore, TuneTake } from './takeStore';
import { roleOpensAt, type RoleId, type TunesTrack } from './tunesTrack';

export interface TileView {
  key: KeyRef;
  /** Open in this Role at W (solid); else dashed. */
  open: boolean;
  /** The tune counts in this key now (freshKeys): highlighted. */
  count: boolean;
  /** How many counted tunes use this key (0 = no number shown). */
  used: number;
  mark: KeyMarkKind;
}

export interface KeyRow {
  key: KeyRef;
  /** The variant played (the best take in that key). */
  variant: string;
  /** A realisation take's RH. */
  rh?: 'melody' | 'improv';
  /** A realisation take's Solo sub-area (its LH pattern's). */
  sub?: string;
  /** Filled by a take of another Role (the Solo-improv take): that Role's id. */
  fromRole?: RoleId;
  level: number | null;
  bpm: number;
  /** The levels the tune counted for in this key (the count's key), shown on a required Role's row. */
  counted: number[];
  /** Played outside this Role's open set at W. */
  free: boolean;
}

export interface RoleView {
  role: RoleId;
  required: boolean;
  /** Not required: the level at which it becomes required (a minor tune: the first level whose list holds a minor key;
   *  a Role not open yet: its first level). */
  joinsAt: number | null;
  /** The card's level (null: none yet, no number shown) and top clean tempo. */
  level: number | null;
  topBpm: number | null;
  /** The level shown (W) and its target tempo. */
  W: number;
  target: number;
  tiles: TileView[];
  rows: KeyRow[];
  /** The next key: 'start' before any take in this Role; 'next' when this Role is not yet clean in the suggested key. */
  next: { kind: 'start' | 'next'; key: KeyRef; bpm: number } | null;
  /** This card sets the tune level (the lowest required card, more than one required). */
  low: boolean;
}

export type PickLine =
  | { kind: 'counts'; key: KeyRef; suggested: boolean }
  | { kind: 'used'; key: KeyRef; usedBy: string[]; fresh: KeyRef[]; switchTo: KeyRef | null }
  | { kind: 'closed'; key: KeyRef; fresh: KeyRef[]; switchTo: KeyRef | null }
  | { kind: 'counted'; key: KeyRef; level: number }
  | { kind: 'none' };

export interface Demand {
  kind: 'tempo' | 'key' | 'pattern';
  met: boolean;
  /** tempo: the target; key: a key that is started (Roles clean there); pattern: the suggested Solo sub-area. */
  bpm?: number;
  /** tempo: the tune's own range ends at the target (the ladder is clamped). */
  clamped?: boolean;
  /** tempo / key: the Roles already there and their tempo. */
  there?: { role: RoleId; bpm: number }[];
  key?: KeyRef;
  /** tempo: the fastest clean take so far in a required Role (absent: none yet). */
  best?: number;
}

export interface BelowView {
  own: number;
  /** Learned before (chip >= 1... any chip): the level it was learned at. */
  learnedAt: number | null;
  demands: Demand[];
  /** The rule line: how many of a level's n tunes may be below it, and whether it can fill the melody slot. */
  maxBelow: number;
  n: number;
  melodySlot: boolean;
}

export interface TunePageView {
  W: number;
  you: number | null;
  chip: number | null;
  melody: boolean;
  required: RoleId[];
  roles: RoleView[];
  open: KeyRef[];
  fresh: KeyRef[];
  /** The tune's count at >= W, if any. */
  countedAt: TuneCount | null;
  /** Every count of the tune. */
  counts: TuneCount[];
  suggested: KeyRef | null;
  /** The key the take will be played in (the learner's pick, else the suggestion, else the first open key, else a free take's:
   *  freePlayKey). */
  sel: KeyRef;
  pick: PickLine;
  /** The tiles of the key choice (the tune's open set at W). */
  pickTiles: TileView[];
  /** The Role the take is for (the learner's pick, else the first required Role not clean in the selected key). */
  takeRole: RoleId;
  /** Required Roles still missing in the selected (or suggested) key. */
  leftIn: RoleId[];
  below: BelowView | null;
  /** The Solo sub-area suggested (the weakest open one), for the realisation Role's card. */
  suggestSub: string | null;
}

export interface TunePageInput {
  tt: TunesTrack;
  record: StandardEntry;
  store: TuneStore;
  /** The learner's level in the track (null: none yet). */
  you: number | null;
  /** §14.13 "Practise at Level T" (a tune below the learner's level); absent: play at the learner's level. */
  practiseAt?: number | null;
  /** The key the learner picked (absent: the suggestion). */
  pick?: KeyRef | null;
  /** The Role the learner picked for the take. */
  role?: RoleId | null;
  /** The learner's key lines (the shared rotation's weakest-first). */
  lefts?: readonly KeysLeft[];
  /** The learner's Solo sub-area levels (the weakest open one is suggested, §14.12). */
  soloLevel?: (sub: string) => number | null;
  soloFirst?: (sub: string) => number | null;
  /** Tune names for the "already used by" line. */
  nameOf?: (tuneId: string) => string;
  byId: (id: string) => StandardEntry | undefined;
  now?: Date;
  keyTarget?: RoleKeyTarget;
}

const same = (a: KeyRef, b: KeyRef) => keyId(a) === keyId(b);

/**
 * The key of a free take: no key of the tune's mode is open at W (a minor tune before the level that opens minor keys, standardsLib/
 * keys.ts: played free, never required). The first key the next level opens for the tune; its home key only where no level opens one.
 * Never null: a learner at Level 0 (or with no level yet) chose Impressions and "Choose and start" had no key to start in (2026-12-23).
 */
export function freePlayKey(tt: TunesTrack, rec: StandardEntry, W: number, kt: RoleKeyTarget = defaultKeyTarget): KeyRef {
  for (let L = W + 1; L <= 8; L++) {
    const k = openKeys(tt, rec, L, requiredRolesAt(tt, rec, L, kt), kt)[0];
    if (k) return k;
  }
  return { pc: rec.home.key, minor: rec.home.minor };
}

/** The page's view. */
export function tunePage(i: TunePageInput): TunePageView {
  const { tt, record: rec, store } = i;
  const kt = i.keyTarget ?? defaultKeyTarget;
  const you = i.you;
  const W = Math.max(0, i.practiseAt ?? you ?? 0);
  const minor = rec.home.minor;
  const mine = store.takes.filter((t) => tuneIdOf(t.tuneId, i.byId) === rec.id);
  const all = withSoloImprov(tt, mine);
  const st = tuneStates(tt, mine, { byId: i.byId, level: W, counts: store.counts, ...(i.now ? { now: i.now } : {}) })[0];
  const counts = store.counts.filter((c) => c.tuneId === rec.id);
  const countedAt = counts.filter((c) => c.level >= W).sort((a, b) => b.level - a.level)[0] ?? null;
  const required = requiredRolesAt(tt, rec, W, kt);
  const open = openKeys(tt, rec, W, required, kt);
  const fresh = tuneFreshKeys(tt, rec, W, store.counts, kt);
  const used = usedKeys(store.counts);
  const usedOf = (k: KeyRef) => used.get(keyId(k)) ?? 0;
  const cleanIn = new Map(tt.roles.map((r) => [r.id, cleanKeysAt(r.id, all, rec, W)]));
  const nClean = (k: KeyRef) => required.filter((r) => cleanIn.get(r)!.has(keyId(k))).length;
  const suggested = suggestKey(fresh, nClean, i.lefts);
  const sel = i.pick ?? suggested ?? (countedAt ? keyRefOf(countedAt.key) : (open[0] ?? freePlayKey(tt, rec, W, kt)));
  const chip = st?.chip ?? null;
  const melody = hasPdMelody(rec, i.now);
  const target = targetTempo(rec, W);
  const freshIds = new Set(fresh.map(keyId));

  // the Role cards
  const lows = required.map((r) => st?.cards.find((c) => c.role === r)?.level ?? null);
  const lowLevel = lows.some((x) => x === null) ? null : Math.min(...(lows as number[]));
  const roles: RoleView[] = tt.roles.map((def) => {
    const r = def.id;
    const req = required.includes(r);
    const card = st?.cards.find((c) => c.role === r);
    const own = kt(rec, def.keySub, W);
    const ownIds = new Set(own.map(keyId));
    const takesR = all.filter((t) => t.role === r);
    const cleanW = cleanIn.get(r)!;
    // every key this Role was played clean in, at any level: the best take per key (the highest level, then the fastest)
    const best = new Map<string, RoleTake & Partial<TuneTake>>();
    for (const t of takesR) {
      if (!t.clean) continue;
      const k = takeKeyId(t, rec);
      if (k === null) continue;
      const had = best.get(k);
      const lv = takeCardLevel(t, rec) ?? -1;
      if (!had || lv > (takeCardLevel(had, rec) ?? -1) || (lv === (takeCardLevel(had, rec) ?? -1) && t.bpm > had.bpm)) best.set(k, t);
    }
    const topIn = (k: string) => Math.max(...takesR.filter((t) => t.clean && takeKeyId(t, rec) === k).map((t) => t.bpm));
    const rows: KeyRow[] = [...best.entries()]
      .map(([k, t]) => {
        const src = t.fromRole ? mine.find((x) => x.id === t.id) : (t as TuneTake);
        return {
          key: keyRefOf(k),
          variant: src?.variant?.id ?? '',
          ...(src?.variant?.rh ? { rh: src.variant.rh } : {}),
          ...(src?.variant?.sub ? { sub: src.variant.sub } : {}),
          ...(t.fromRole ? { fromRole: t.fromRole } : {}),
          level: takeCardLevel(t, rec),
          bpm: topIn(k),
          counted: req ? counts.filter((c) => c.key === k).map((c) => c.level) : [],
          free: !ownIds.has(k),
        };
      })
      .sort((a, b) => GRID_ORDER.indexOf(a.key.pc) - GRID_ORDER.indexOf(b.key.pc));
    const tiles: TileView[] = GRID_ORDER.map((pc) => {
      const key = { pc, minor };
      const k = keyId(key);
      const isOpen = req && ownIds.has(k);
      const count = req && freshIds.has(k);
      const playedFree = best.has(k) && !ownIds.has(k);
      const mark: KeyMarkKind = isOpen && cleanW.has(k) ? 'dot' : count ? 'ring' : !isOpen && playedFree ? 'check' : 'none';
      return { key, open: isOpen, count, used: usedOf(key), mark };
    });
    // the next step: before any take in this Role, "Start in K"; else the suggested key while this Role is not clean there
    const anyTake = takesR.length > 0;
    const next = !req || !suggested ? null : !anyTake ? { kind: 'start' as const, key: suggested, bpm: target } : cleanW.has(keyId(suggested)) ? null : { kind: 'next' as const, key: suggested, bpm: target };
    let joinsAt: number | null = null;
    if (!req) for (let L = W + 1; L <= 8 && joinsAt === null; L++) if (roleOpensAt(tt, def) <= L && kt(rec, def.keySub, L).length) joinsAt = L;
    return {
      role: r,
      required: req,
      joinsAt,
      level: card?.level ?? null,
      topBpm: card?.topBpm ?? null,
      W,
      target,
      tiles,
      rows,
      next,
      low: req && required.length > 1 && lowLevel !== null && card?.level === lowLevel && chip === lowLevel,
    };
  });

  // the key choice (§14.15)
  const openIds = new Set(open.map(keyId));
  const pickTiles: TileView[] = GRID_ORDER.map((pc) => {
    const key = { pc, minor };
    return { key, open: openIds.has(keyId(key)), count: freshIds.has(keyId(key)), used: usedOf(key), mark: 'none' as const };
  });
  let pick: PickLine = { kind: 'none' };
  if (countedAt) pick = { kind: 'counted', key: keyRefOf(countedAt.key), level: W };
  else if (sel && freshIds.has(keyId(sel))) pick = { kind: 'counts', key: sel, suggested: !!suggested && same(sel, suggested) };
  else if (sel && openIds.has(keyId(sel))) pick = { kind: 'used', key: sel, usedBy: store.counts.filter((c) => c.key === keyId(sel) && c.tuneId !== rec.id).map((c) => c.tuneId), fresh, switchTo: suggested };
  else if (sel) pick = { kind: 'closed', key: sel, fresh, switchTo: suggested };

  // the Role of the take: the learner's pick, else the first required Role not clean in the selected key
  const inKey = sel ?? suggested;
  const leftIn = inKey ? required.filter((r) => !cleanIn.get(r)!.has(keyId(inKey))) : [...required];
  const takeRole = i.role ?? leftIn[0] ?? required[0] ?? tt.roles[0].id;

  // §14.12 the suggested Solo sub-area: the weakest open one (config order among equals)
  const subOpen = tt.soloSubs.filter((s) => (i.soloFirst?.(s) ?? 0) <= W);
  const suggestSub = subOpen.length ? subOpen.reduce((a, b) => ((i.soloLevel?.(b) ?? -1) < (i.soloLevel?.(a) ?? -1) ? b : a)) : null;

  // §14.13 a tune below the learner's level
  let below: BelowView | null = null;
  const T = rec.level;
  if (you !== null && T < you) {
    const L = you;
    const tgt = targetTempo(rec, L);
    const reqL = requiredRolesAt(tt, rec, L, kt);
    const tops = reqL.map((r) => ({ role: r, bpm: Math.max(0, ...all.filter((t) => t.role === r && t.clean).map((t) => t.bpm)) }));
    const tempoThere = tops.filter((x) => x.bpm >= tgt);
    const ladder = 'tempo' in rec ? targetTempo({ ...rec, tempo: { ...rec.tempo, hi: 999 } } as StandardEntry, L) : tgt;
    const counted = counts.some((c) => c.level >= L);
    const freshL = tuneFreshKeys(tt, rec, L, store.counts, kt);
    const cleanL = new Map(reqL.map((r) => [r, cleanKeysAt(r, all, rec, L)]));
    const started = freshL.map((k) => ({ k, rs: reqL.filter((r) => cleanL.get(r)!.has(keyId(k))) })).filter((x) => x.rs.length).sort((a, b) => b.rs.length - a.rs.length)[0];
    const real = tt.roles.find((r) => r.credit === 'realisation');
    const realCard = real ? st?.cards.find((c) => c.role === real.id)?.level ?? null : null;
    const n = tt.tunesPerLevel;
    below = {
      own: T,
      learnedAt: chip,
      n,
      maxBelow: n - Math.ceil(n / 2),
      melodySlot: melody,
      demands: [
        { kind: 'tempo', met: reqL.length > 0 && tempoThere.length === reqL.length, bpm: tgt, clamped: ladder > tgt, there: tempoThere, ...(tops.some((x) => x.bpm > 0) ? { best: Math.max(...tops.map((x) => x.bpm)) } : {}) },
        { kind: 'key', met: counted, ...(started ? { key: started.k, there: started.rs.map((r) => ({ role: r, bpm: 0 })) } : {}) },
        ...(real && reqL.includes(real.id) ? [{ kind: 'pattern' as const, met: realCard !== null && realCard >= L }] : []),
      ],
    };
  }

  return { W, you, chip, melody, required, roles, open, fresh, countedAt, counts, suggested, sel, pick, pickTiles, takeRole, leftIn, below, suggestSub };
}
