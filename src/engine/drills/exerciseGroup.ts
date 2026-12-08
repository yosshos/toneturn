// Owner 2026-12-08, retention at the exercise level across keys: once an exercise (its item id without the key) passed
// by the normal rule in one key, a key of it in the same fingering group passes on one day of clean takes at target
// (ladder.ts itemPass, `retainFrom`). The groups come from the scale fingering tables (generate.ts): the major / minor
// row of the key, the white-key row (C G D A E; A E D G C minor), B's, F's; the black keys by their left-hand row (the
// flat keys B♭ E♭ A♭ D♭ share one); for families with no fingering table, the key's accidentals: 0–3 or 4+.
// Pure; the take path stamps `retainFrom` (TakeOpts.retainFrom) from retentionFor, so every reader of itemPass sees
// the same pass.

import type { ItemState } from './types';
import { MAJOR_FINGERING, MINOR_FINGERING } from './generate';
import { itemPass } from './ladder';
import { localDayOf } from '../localDay';

const mod12 = (n: number) => ((n % 12) + 12) % 12;
/** Accidentals of a major key (the fewer of the two spellings). */
const MAJOR_ACC = [0, 5, 2, 3, 4, 1, 6, 1, 4, 3, 2, 5];
const MINOR_TYPES = new Set(['harmonic', 'melodic', 'natural']);

/** The item id's parts when it is a keyed item (generate.ts itemIdOf: family:kind:key:hands:…) in `key`; else null. */
function keyedParts(itemId: string, key: number): string[] | null {
  if (itemId.includes('~')) return null;
  const p = itemId.split(':');
  if (p.length < 4 || p[2] !== String(mod12(key))) return null;
  return p;
}

/** The exercise an item is a key of (its id without the key), or null for an item with no key in its id. */
export function exerciseOf(itemId: string, key: number): string | null {
  const p = keyedParts(itemId, key);
  return p ? [...p.slice(0, 2), '*', ...p.slice(2 + 1)].join(':') : null;
}

const rowSig = (r: { r: number[]; l: number[] }) => `${r.r.join('')}/${r.l.join('')}`;
const WHITE_SIG = rowSig(MAJOR_FINGERING[0]);
const B_SIG = rowSig(MAJOR_FINGERING[11]);
const F_SIG = rowSig(MAJOR_FINGERING[5]);

/** The fingering group of a keyed item (within its exercise). */
export function fingeringGroupOf(itemId: string, key: number): string | null {
  const p = keyedParts(itemId, key);
  if (!p) return null;
  const k = mod12(key);
  const minor = p.includes('m') || p.some((x) => MINOR_TYPES.has(x));
  const scale = p.includes('major') || p.some((x) => MINOR_TYPES.has(x));
  if (scale) {
    const row = (minor ? MINOR_FINGERING : MAJOR_FINGERING)[k];
    if (row) {
      const sig = rowSig(row);
      if (sig === WHITE_SIG) return 'white';
      if (sig === B_SIG) return 'b-row';
      if (sig === F_SIG) return 'f-row';
      return `black:${row.l.join('')}`;
    }
  }
  const acc = MAJOR_ACC[minor ? mod12(k + 3) : k];
  return acc <= 3 ? 'acc:0-3' : 'acc:4+';
}

/**
 * The earliest day another key of the item's exercise in the same fingering group passed by the normal rule (on or
 * before `today`), or undefined. `targetOf`: the item's target tempo (default its stored targetBpm).
 */
export function retentionFor(items: Record<string, ItemState | undefined>, itemId: string, key: number, targetOf: (st: ItemState) => number = (st) => st.targetBpm ?? 0): string | undefined {
  const ex = exerciseOf(itemId, key);
  const grp = fingeringGroupOf(itemId, key);
  if (!ex || !grp) return undefined;
  let best: string | undefined;
  for (const st of Object.values(items)) {
    if (!st || st.itemId === itemId || exerciseOf(st.itemId, st.key) !== ex || fingeringGroupOf(st.itemId, st.key) !== grp) continue;
    const t = targetOf(st);
    if (!(t > 0)) continue;
    const day = normalPassDay(st, t);
    if (day && (!best || day < best)) best = day;
  }
  return best;
}

/** The day an item first passed by the normal rule (replaying its pass log), or undefined. */
export function normalPassDay(st: ItemState, target: number): string | undefined {
  const p = itemPass(st, 0, target);
  if (!p.target || p.by !== 'normal') return undefined;
  const log = st.passLog ?? [];
  for (let k = 1; k <= log.length; k++) {
    const q = itemPass({ ...st, passLog: log.slice(0, k) }, 0, target);
    if (q.target && q.by === 'normal') return localDayOf(log[k - 1].at);
  }
  return st.last ? localDayOf(st.last) : undefined;
}
