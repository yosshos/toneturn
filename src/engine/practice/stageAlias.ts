// A key session's stage items (drills/stages.ts: each hand alone, one octave, both hands, double notes …) are the by-key
// route into a catalogue level, but their ids are their own: `k-sharm:hl-3b:8:L:op0` (the left hand of the 3rds level) or
// `scales:scale:4:RL:o4` carry hands and octaves the catalogue item of that level (`k-sharm:hl-3b:8:R:op0`) does not, so
// no catalogue level read them and a row practised only through key sessions looked never played (owner 2026-12-17).
// The stage planner's ids are read as their level's: `catalogueIdOf` maps a staged id to the catalogue item of the level
// it belongs to (the same family, kind and option; the closest hands / octaves / scale marks), same key. It is read time
// only — stored ids are never rewritten — and for played-ness only: a pass stays the item's own and its exact twins'
// (practice/passUnion.ts; the pass rules are frozen). tests/stageAlias.test.ts: every id the planner emits resolves.

import { itemIdOf, type LevelDef } from '../drills/generate';
import { families } from '../drills/plan';

interface Entry { level: LevelDef; head: string; rest: string; tpl: string; toks: Set<string> }
let INDEX: Map<string, Entry[]> | null = null;
const KEYLESS = (id: string): { head: string; key: number; rest: string[] } | null => {
  const p = id.split(':');
  // (a kind may hold a colon of its own: the key is the first number followed by a hand)
  const i = p.findIndex((t, j) => j >= 2 && /^\d+$/.test(t) && /^(R|L|RL)$/.test(p[j + 1] ?? ''));
  return i < 0 ? null : { head: p.slice(0, i).join(':'), key: Number(p[i]), rest: p.slice(i + 1) };
};
const optOf = (rest: readonly string[]): string => rest.find((t) => /^op\d+$/.test(t)) ?? '';

function index(): Map<string, Entry[]> {
  if (INDEX) return INDEX;
  const m = new Map<string, Entry[]>();
  const seen = new Set<string>();
  for (const inst of ['piano', 'guitar', 'bass'] as const)
    for (const f of families(inst))
      for (const level of f.levels)
        for (const sp of level.specs) {
          const k = KEYLESS(itemIdOf({ ...sp, key: 0 } as never));
          if (!k) continue;
          const tpl = `${k.head}:${k.rest.join(':')}`;
          if (seen.has(`${level.id}|${tpl}`)) continue;
          seen.add(`${level.id}|${tpl}`);
          const key = `${k.head}:${optOf(k.rest)}`;
          (m.get(key) ?? m.set(key, []).get(key)!).push({ level, head: k.head, rest: k.rest.join(':'), tpl, toks: new Set(k.rest) });
        }
  INDEX = m;
  return m;
}

/** The catalogue item (same key) of the level a staged id belongs to; the id itself when it is a catalogue id; null when none. */
export function catalogueIdOf(id: string): string | null {
  const k = KEYLESS(id);
  if (!k) return null;
  const cands = index().get(`${k.head}:${optOf(k.rest)}`);
  if (!cands) return null;
  const mine = new Set(k.rest);
  let best: Entry | null = null;
  let bestScore = -Infinity;
  for (const c of cands) {
    let same = 0;
    for (const t of mine) if (c.toks.has(t)) same++;
    const score = same * 2 - (mine.size - same) - (c.toks.size - same);
    if (score > bestScore) (best = c), (bestScore = score);
  }
  if (!best) return null;
  return `${best.head}:${k.key}:${best.rest}`;
}

/** Is `id` one of the catalogue's own item ids (so not a staged form)? */
export const isCatalogueId = (id: string): boolean => {
  const k = KEYLESS(id);
  if (!k) return false;
  return !!index().get(`${k.head}:${optOf(k.rest)}`)?.some((c) => c.tpl === `${k.head}:${k.rest.join(':')}`);
};

/** The catalogue items the staged ids among `ids` stand for (a staged id that is not itself a catalogue id). */
export function stagedAsCatalogue(ids: readonly string[]): Set<string> {
  const out = new Set<string>();
  for (const id of ids) {
    const c = catalogueIdOf(id);
    if (c && c !== id) out.add(c);
  }
  return out;
}
