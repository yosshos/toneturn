// The level test's `ax:` rows (docs/SPEC-LEVEL-TEST.md v2.12 §5.2, §6.1, §6.3; SM §4.8 A-LT-SM-1). Pure: builders,
// merges and readers; storage/axisRows.ts dispatches the row merge here.
//
//   • `ax:<inst>:starts:4:<k>` — per family a legacy `base` and the test OUTCOMES (`max` / `set` ops), folded in time
//     order by `startsOf`; k = fnv1a32(family) mod 4. Readers union every `ax:*:starts:*` row (any modulus).
//   • `ax:all:ticked:8:<k>` — every ✓ once shown, keyed by `tickKey` (unit-scoped ids course-qualified), with the local
//     day number (yyyymmdd) it was first written; union, earliest day per key.
//   • `ax:all:marks:8:<k>` — the day a step was first placed ("Placed {date}"); same shape and merge.
// Rows over 24 KB are never dropped: `rowTooBig` lets the sync refuse the push with a logged error (§6.3).

import type { FamilyId } from '../engine/drills/types';

// ------------------------------------------------------------------ the shard hash (§6.3; fixture lt-shard-hash-vector)

/** FNV-1a 32-bit over the UTF-16 code units (offset basis 2166136261, prime 16777619, unsigned). */
export function fnv1a32(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export const STARTS_MOD = 4;
export const DAYS_MOD = 8;
/** A row over this size is refused by the sync, never dropped (§6.3). */
export const AX_ROW_MAX_BYTES = 24 * 1024;
export const rowTooBig = (row: unknown): boolean => JSON.stringify(row).length > AX_ROW_MAX_BYTES;

// ------------------------------------------------------------------ start outcomes (§5.2)

export type Starts = Partial<Record<FamilyId, number>>;
/** In memory; `set` = an accepted lower start. */
export interface StartOp {
  next: number;
  mode: 'max' | 'set';
  /** Unix seconds in base 36, left-padded to 6 characters (string order = time order). */
  at: string;
}
/** Stored compactly: [next, mode (0 max, 1 set), at36]. */
export type StoredOp = [number, 0 | 1, string];
export type StartsRow = Partial<Record<string, { base?: number; ops: StoredOp[] }>>;

export const startsRowId = (inst: string, family: string, mod = STARTS_MOD): string => `ax:${inst}:starts:${mod}:${fnv1a32(family) % mod}`;
export const isStartsRowId = (id: string): boolean => /^ax:[a-z]+:starts:\d+:\d+$/.test(id);
/** ISO → at36 (Unix seconds, base 36, at least 6 characters). */
export const at36 = (iso: string): string => Math.floor(Date.parse(iso) / 1000).toString(36).padStart(6, '0');

const opOf = (o: StoredOp): StartOp => ({ next: o[0], mode: o[1] === 1 ? 'set' : 'max', at: o[2] });
const storedOf = (o: StartOp): StoredOp => [o.next, o.mode === 'set' ? 1 : 0, o.at];
const opKey = (o: StoredOp): string => `${o[2]}|${o[1]}|${o[0]}`;
const cmpAt = (a: string, b: string): number => (a.length !== b.length ? a.length - b.length : a < b ? -1 : a > b ? 1 : 0);
const cmpOp = (a: StartOp, b: StartOp): number => cmpAt(a.at, b.at) || (a.mode === b.mode ? a.next - b.next : a.mode === 'max' ? -1 : 1);

/**
 * §5.2 compaction (deterministic, safe): (1) ops older than the newest `set` are dropped (it overrides them); (2) a `max`
 * op is dropped when a later `max` op has a `next` ≥ its own. Any fold of what remains gives the same value.
 */
export function compactOps(ops: readonly StoredOp[]): StoredOp[] {
  const all = ops.map(opOf).sort(cmpOp);
  let lastSet = -1;
  all.forEach((o, i) => o.mode === 'set' && (lastSet = i));
  const kept = lastSet >= 0 ? all.slice(lastSet) : all;
  const out = kept.filter((o, i) => o.mode === 'set' || !kept.slice(i + 1).some((p) => p.mode === 'max' && cmpAt(p.at, o.at) > 0 && p.next >= o.next));
  return out.map(storedOf);
}

/** Order-free, idempotent: base = max; ops = union by (at, mode, next), then compacted. */
export function mergeStartsRow(a: StartsRow, b: StartsRow): StartsRow {
  const out: StartsRow = { ...a };
  for (const [f, e] of Object.entries(b)) {
    if (!e) continue;
    const cur = out[f];
    if (!cur) {
      out[f] = { ...(e.base !== undefined ? { base: e.base } : {}), ops: compactOps(e.ops) };
      continue;
    }
    const seen = new Map<string, StoredOp>();
    for (const o of [...cur.ops, ...e.ops]) seen.set(opKey(o), o);
    const base = cur.base === undefined ? e.base : e.base === undefined ? cur.base : Math.max(cur.base, e.base);
    out[f] = { ...(base !== undefined ? { base } : {}), ops: compactOps([...seen.values()]) };
  }
  return out;
}

/** One family's value: base (or the legacy start, or 1), then every op in time order. */
function foldFamily(e: { base?: number; ops: StoredOp[] }, legacy?: number): number {
  let v = Math.max(e.base ?? 1, legacy ?? 1);
  for (const op of e.ops.map(opOf).sort(cmpOp)) v = op.mode === 'set' ? op.next : Math.max(v, op.next);
  return v;
}

/** The fold of one family's entry (exported for the voice v2 rows, which fold without the legacy base: SPEC-VOICE-2 §6.2). */
export const foldStartsEntry = (e: { base?: number; ops: StoredOp[] }, legacy?: number): number => foldFamily(e, legacy);
/** The newest op time of an entry (at36), or null when it has none. */
export const newestOpAt = (e: { ops: StoredOp[] } | undefined): string | null => (e?.ops ?? []).map((o) => o[2]).reduce<string | null>((m, x) => (m === null || cmpAt(x, m) > 0 ? x : m), null);

/**
 * SPEC-VOICE-2 §6.2: the versioned voice starts rows `ax:voice2:starts:<mod>:<k>` (`startsRowId('voice2', family)`), in the
 * new family order. `isStartsRowId` deliberately never matches them, so an old build's `unionStartsRows` skips them.
 */
export const VOICE2_INST = 'voice2';
export const isVoice2StartsRowId = (id: string): boolean => /^ax:voice2:starts:\d+:\d+$/.test(id);
/** The union of every `ax:voice2:starts:*` row. */
export function unionVoice2StartsRows(rows: Record<string, { kind: string }> | undefined): StartsRow {
  let out: StartsRow = {};
  for (const [id, r] of Object.entries(rows ?? {})) if (isVoice2StartsRowId(id) && r.kind === 'starts') out = mergeStartsRow(out, (r as unknown as { fams: StartsRow }).fams);
  return out;
}

/** The union of every `ax:*:starts:*` row (every modulus). */
export function unionStartsRows(rows: Record<string, { kind: string }> | undefined): StartsRow {
  let out: StartsRow = {};
  for (const [id, r] of Object.entries(rows ?? {})) if (isStartsRowId(id) && r.kind === 'starts') out = mergeStartsRow(out, (r as unknown as { fams: StartsRow }).fams);
  return out;
}

/**
 * §5.2 `drillStartOf`: the value read everywhere. `legacy` is `settings.drillStart` (§12 step 1: the migration's base,
 * merged by max; until the `ax:` rows sync, the settings blob also carries the folded value as its mirror).
 */
export function startsOf(rows: Record<string, { kind: string }> | undefined, legacy?: Starts): Starts {
  const row = unionStartsRows(rows);
  const out: Starts = {};
  for (const [f, v] of Object.entries(legacy ?? {})) if (typeof v === 'number') out[f as FamilyId] = v;
  for (const [f, e] of Object.entries(row)) if (e) out[f as FamilyId] = foldFamily(e, legacy?.[f as FamilyId]);
  return out;
}
/** "No start yet" = an empty result. */
export const hasStarts = (rows: Record<string, { kind: string }> | undefined, legacy?: Starts): boolean => Object.keys(startsOf(rows, legacy)).length > 0;

/**
 * §5.2 `startOps`: the test's outcomes. measured: per raw family, the areas of its measured section steps (runs without
 * `skipped`); lowerAreas: the learner's "Use the test's" choices; cur = startsOf on this device. A family is lowered only
 * when every area it was measured in says so, and only when really lower; a measured family otherwise writes `max`; an
 * unmeasured family writes `max` only for an inferred raise.
 */
export function startOps(cur: Starts, next: Starts, measured: ReadonlyMap<string, ReadonlySet<string>>, lowerAreas: ReadonlySet<string>, at: string): Partial<Record<FamilyId, StartOp>> {
  const ops: Partial<Record<FamilyId, StartOp>> = {};
  const t = at36(at);
  for (const [f, v] of Object.entries(next) as [FamilyId, number][]) {
    if (typeof v !== 'number') continue;
    const areas = [...(measured.get(f) ?? [])];
    const lower = areas.length > 0 && areas.every((a) => lowerAreas.has(a));
    if (lower && v < (cur[f] ?? 1)) ops[f] = { next: v, mode: 'set', at: t };
    else if (measured.has(f) || v > (cur[f] ?? 1)) ops[f] = { next: v, mode: 'max', at: t };
  }
  return ops;
}

/** The rows that carry these ops (and, once, the legacy bases: §12 step 1). `instOf` names a family's instrument;
 *  `extra` adds more ops per family (SPEC-VOICE-2 §6.2: the v2 seed `set`, merged with the test's own op). */
export function startsRows(ops: Partial<Record<FamilyId, StartOp>>, instOf: (f: FamilyId) => string, legacyBase: Starts = {}, extra: Partial<Record<FamilyId, StartOp[]>> = {}): Record<string, { kind: 'starts'; fams: StartsRow }> {
  const out: Record<string, { kind: 'starts'; fams: StartsRow }> = {};
  const put = (f: FamilyId, e: { base?: number; ops: StoredOp[] }) => {
    const id = startsRowId(instOf(f), f);
    const cur = out[id]?.fams ?? {};
    out[id] = { kind: 'starts', fams: mergeStartsRow(cur, { [f]: e }) };
  };
  for (const [f, b] of Object.entries(legacyBase) as [FamilyId, number][]) if (typeof b === 'number' && b > 1) put(f, { base: b, ops: [] });
  for (const [f, xs] of Object.entries(extra) as [FamilyId, StartOp[]][]) if (xs?.length) put(f, { ops: xs.map(storedOf) });
  for (const [f, o] of Object.entries(ops) as [FamilyId, StartOp][]) if (o) put(f, { ops: [storedOf(o)] });
  return out;
}

// ------------------------------------------------------------------ ticked and marks rows (§6.1, §6.3)

/** `placedlv`: per-level placed records (§6.1, `Rung.own`): a level a test step proved exactly, as `tech:<level>`. */
/** `voiceopen`: SPEC-VOICE-2 §4.3.1 grandfathering — the voice levels open under the old unlock rule (`vocal:<ref>`). */
export type DaysKind = 'ticked' | 'marks' | 'placedlv' | 'voiceopen';
export type DaysRow = Record<string, number>;
export const daysRowId = (kind: DaysKind, key: string, mod = DAYS_MOD): string => `ax:all:${kind}:${mod}:${fnv1a32(key) % mod}`;
const isDaysRowId = (kind: DaysKind, id: string): boolean => new RegExp(`^ax:all:${kind}:\\d+:\\d+$`).test(id);

/** Union, earliest day per key. */
export function mergeDaysRow(a: DaysRow, b: DaysRow): DaysRow {
  const out: DaysRow = { ...a };
  for (const [k, d] of Object.entries(b)) if (typeof d === 'number' && (out[k] === undefined || d < out[k])) out[k] = d;
  return out;
}

/** Every key of every `ax:all:<kind>:*` row (any modulus), with its earliest day. */
export function daysOf(rows: Record<string, { kind: string }> | undefined, kind: DaysKind): DaysRow {
  let out: DaysRow = {};
  for (const [id, r] of Object.entries(rows ?? {})) if (isDaysRowId(kind, id) && r.kind === 'days') out = mergeDaysRow(out, (r as unknown as { days: DaysRow }).days);
  return out;
}

/** The rows that add these keys at `day` (keys already present keep their earlier day on merge). */
export function daysRows(kind: DaysKind, keys: readonly string[], day: number): Record<string, { kind: 'days'; days: DaysRow }> {
  const out: Record<string, { kind: 'days'; days: DaysRow }> = {};
  for (const k of keys) {
    const id = daysRowId(kind, k);
    out[id] = { kind: 'days', days: { ...(out[id]?.days ?? {}), [k]: day } };
  }
  return out;
}

/** yyyymmdd of a local day string `YYYY-MM-DD`. */
export const dayNumber = (day: string): number => Number(day.replace(/-/g, ''));

/** §6.3: unit-scoped ids name a unit's slot (u<n> as a `:` segment or after `~`); they are course-qualified. */
export const isUnitScoped = (stepId: string): boolean => /(^|:)u\d+(:|$)|~u\d+p\d+$/.test(stepId);
export const tickKey = (course: string, stepId: string): string => (isUnitScoped(stepId) ? `${course}/${stepId}` : stepId);
