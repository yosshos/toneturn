// L-024 follow-up (2026-12-09): the key index saved between visits, so a reload opens "By key" without generating the
// piano's 37 000 drills again (21 s of CPU in node, 13 s in the browser). The drills' written notes are 160 MB as JSON
// (cloning that back takes longer than building it), so the saved index keeps each drill without its heavy fields
// (notes, the grading goal, chart, listen, switches, along): about 7 % of the size. A restored drill carries those fields
// as getters that, on first read, take them from the drill generated afresh (its level's spec: specDrills, the same
// generation the build used), so every reader sees the full drill. The item target (it reads the notes) is saved and
// seeded, so the key cards' measures never generate anything.
//
// A save is stamped (app version, commit, build time, the settings key, the families' shape): any change reads as a
// miss and the index is built again.

import type { Drill, DrillSettings } from './types';
import type { FamilyDef, LevelDef } from './generate';
import { itemTargetBpm, seedItemTarget, specDrills } from './plan';
import { FACET_GROUPS, type FacetGroup, type FacetRole } from './keyFacet';
import { builtAt, type KeyEntry, type KeyIndex } from './keyIndex';

type Order = DrillSettings['keyOrder'];

/** A drill's fields not saved: read back from the generated drill on first use. */
export const HEAVY_KEYS = ['notes', 'goal', 'chart', 'listen', 'switches', 'along'] as const;
type HeavyKey = (typeof HEAVY_KEYS)[number];
const HEAVY = new Set<string>(HEAVY_KEYS);

/** One saved drill: its light fields, where it was generated (family, level, spec), its target and the heavy keys it had. */
interface SavedDrill {
  d: Record<string, unknown>;
  f: string;
  l: string;
  k: number;
  t: number;
  h: HeavyKey[];
}
/** One saved entry: root, group, role, family, level, the drills (indexes into `drills`). */
type SavedEntry = [number, FacetGroup, FacetRole, string, string, number[]];
interface SavedBody {
  general: string[];
  drills: SavedDrill[];
  entries: SavedEntry[];
}
/** What the store keeps: the stamp and the body as one JSON string (one string clones fast; JSON.parse is native). */
export interface SavedKeyIndex {
  stamp: string;
  body: string;
}

/** The families' shape (ids, level ids, spec counts): a catalogue change that kept the version still misses. */
export function familiesShape(fams: FamilyDef[]): string {
  let h = 2166136261;
  const add = (s: string) => {
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  };
  for (const f of fams) {
    add(`|${f.id}`);
    for (const l of f.levels) add(`:${l.id}/${l.specs.length}`);
  }
  return `${fams.length}.${(h >>> 0).toString(36)}`;
}

/** The stamp a save must carry to be read back. */
export const keyIndexStamp = (o: { version: string; key: string; fams: FamilyDef[] }): string => `v1|${o.version}|${familiesShape(o.fams)}|${o.key}`;

/**
 * The save, in steps (each a few hundred drills at most), so the background never holds the thread: drain the generator,
 * then read `out.saved`. Only for an index built here (its drills full): a restored index is never saved again.
 */
export function* saveKeyIndexSteps(idx: KeyIndex, order: Order, stamp: string, out: { saved?: SavedKeyIndex }): Generator<() => void> {
  // where each drill was generated: its level's spec (specDrills is kept by the build, so this reads the same objects),
  // read per level the first time one of its entries is saved
  const where = new Map<Drill, { f: string; l: string; k: number }>();
  const whereId = new Map<string, { f: string; l: string; k: number }>();
  const read = new Set<LevelDef>();
  const readLevel = (f: FamilyDef, l: LevelDef) => {
    if (read.has(l)) return;
    read.add(l);
    for (let k = 0; k < l.specs.length; k++)
      for (const d of specDrills(l, k, order)) {
        const w = { f: f.id, l: l.id, k };
        if (!where.has(d)) where.set(d, w);
        if (!whereId.has(`${l.id}|${d.itemId}`)) whereId.set(`${l.id}|${d.itemId}`, w);
      }
  };
  const drillAt = new Map<Drill, number>();
  const parts: string[] = [];
  const entries: SavedEntry[] = [];
  for (let r = 0; r < 12; r++)
    for (const g of FACET_GROUPS)
      for (const [role, es] of Object.entries(idx.pages[r][g]) as [FacetRole, KeyEntry[]][])
        for (const e of es)
          yield () => {
            // the build recorded where it generated each drill (keyIndex.ts builtAt); a drill it did not record: its
            // level generated again to find it
            if (e.drills.some((d) => !builtAt(d))) readLevel(e.family, e.level);
            const ids: number[] = [];
            for (const d of e.drills) {
              let i = drillAt.get(d);
              if (i === undefined) {
                // where it was generated: recorded by the build, else the same object, else the same item of the level (a
                // level whose drills are made afresh on every call: a lick rung); none: saved in full
                const w = builtAt(d) ?? where.get(d) ?? whereId.get(`${e.level.id}|${d.itemId}`);
                const light: Record<string, unknown> = {};
                const h: HeavyKey[] = [];
                for (const [key, v] of Object.entries(d)) {
                  if (w && HEAVY.has(key)) h.push(key as HeavyKey);
                  else light[key] = v;
                }
                const rec: SavedDrill = { d: light, f: w?.f ?? e.family.id, l: w?.l ?? e.level.id, k: w?.k ?? 0, t: itemTargetBpm(d), h };
                drillAt.set(d, (i = parts.length));
                parts.push(JSON.stringify(rec));
              }
              ids.push(i);
            }
            entries.push([r, g, role, e.family.id, e.level.id, ids]);
          };
  yield () => {
    const body = `{"general":${JSON.stringify(idx.general.map((f) => f.id))},"entries":${JSON.stringify(entries)},"drills":[${parts.join(',')}]}`;
    out.saved = { stamp, body };
  };
}

/** The save in one go (tests). */
export function saveKeyIndex(idx: KeyIndex, order: Order, stamp: string): SavedKeyIndex | null {
  const out: { saved?: SavedKeyIndex } = {};
  for (const step of saveKeyIndexSteps(idx, order, stamp, out)) step();
  return out.saved ?? null;
}

/** A restored drill's heavy fields, from the drill generated afresh (once; then plain fields). */
function hydrate(d: Drill, level: LevelDef, k: number, order: Order, keys: HeavyKey[]) {
  const full = specDrills(level, k, order).find((x) => x.itemId === d.itemId);
  for (const key of keys) Object.defineProperty(d, key, { value: full ? (full as unknown as Record<string, unknown>)[key] : undefined, writable: true, enumerable: true, configurable: true });
}

/**
 * The saved index for these families, or null (a stamp that differs, a family or level no longer there, a broken save).
 * Entries point at the families' own objects (shownFamilies' copies included), as a fresh build's do.
 */
export function restoreKeyIndex(saved: SavedKeyIndex | null | undefined, fams: FamilyDef[], order: Order, stamp: string): KeyIndex | null {
  if (!saved || saved.stamp !== stamp || typeof saved.body !== 'string') return null;
  let body: SavedBody;
  try {
    body = JSON.parse(saved.body) as SavedBody;
  } catch {
    return null;
  }
  const famOf = new Map(fams.map((f) => [f.id as string, f]));
  const levelOf = new Map<string, LevelDef>();
  for (const f of fams) for (const l of f.levels) levelOf.set(`${f.id}|${l.id}`, l);
  const drills: Drill[] = [];
  for (const rec of body.drills) {
    const level = levelOf.get(`${rec.f}|${rec.l}`);
    if (!level) return null;
    const d = rec.d as unknown as Drill;
    const keys = rec.h;
    if (keys.length) {
      let done = false;
      const fill = () => {
        if (!done) (done = true), hydrate(d, level, rec.k, order, keys);
      };
      for (const key of keys)
        Object.defineProperty(d, key, {
          get() {
            fill();
            return (d as unknown as Record<string, unknown>)[key];
          },
          set(v: unknown) {
            fill();
            (d as unknown as Record<string, unknown>)[key] = v;
          },
          enumerable: true,
          configurable: true,
        });
    }
    seedItemTarget(d, rec.t);
    drills.push(d);
  }
  const pages: KeyIndex['pages'] = {};
  for (let r = 0; r < 12; r++) pages[r] = { major: {}, minor: {}, mmhm: {}, symmetric: {} };
  for (const [r, g, role, fid, lid, ids] of body.entries) {
    const family = famOf.get(fid);
    const level = levelOf.get(`${fid}|${lid}`);
    if (!family || !level || !pages[r]?.[g]) return null;
    (pages[r][g][role] ??= []).push({ family, level, drills: ids.map((i) => drills[i]) });
  }
  const general: FamilyDef[] = [];
  for (const id of body.general) {
    const f = famOf.get(id);
    if (!f) return null;
    general.push(f);
  }
  return { pages, general };
}
