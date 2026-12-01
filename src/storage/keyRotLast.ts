// SPEC-SCALE-SWITCHING §6.1 (P2): the key session's rotation stamps — the day each rotating block (C licks, D fingers and
// independence, E cadences, K the key linked to its neighbours) was last served as visit 2, per instrument ladder.
// Device-local in v1 (the spec's M1: never synced), so a cloud sync can never erase a stamp; kept in its own
// localStorage key rather than in Progress for the same reason. Every read and write is guarded: a private window or
// blocked storage reads as "never served" (the rotation then falls back to its day order).

import type { RotLast } from '../engine/drills/keyIndex';

const KEY = 'toneturn.keyRotLast';
type Stamps = Partial<Record<string, RotLast>>;

function readAll(): Stamps {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null;
    const v = raw ? (JSON.parse(raw) as unknown) : null;
    return v && typeof v === 'object' ? (v as Stamps) : {};
  } catch {
    return {};
  }
}

/** The stamps of one ladder ('piano', 'guitar', 'bass'). */
export function readKeyRotLast(ladder: string): RotLast {
  const v = readAll()[ladder];
  return v && typeof v === 'object' ? v : {};
}

/** Two stamp sets merged by `max` per block (§6.1 "merge by max"). */
export function mergeRotLast(a: RotLast, b: RotLast): RotLast {
  const out: RotLast = { ...a };
  for (const k of ['C', 'D', 'E', 'K'] as const) if (b[k] !== undefined) out[k] = Math.max(out[k] ?? -Infinity, b[k]!);
  return out;
}

/**
 * §6.1 the write rule, one condition: at the start of the visit-2 take, stamp `block` with today **only if no block
 * carries today's stamp** (a second key the same day, a rebuild, a merge: nothing is written). Returns whether it wrote.
 */
export function stampKeyRotLast(ladder: string, block: keyof RotLast, day: number): boolean {
  const all = readAll();
  const cur = all[ladder] ?? {};
  if (Object.values(cur).some((d) => d === day)) return false;
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...all, [ladder]: { ...cur, [block]: day } }));
    return true;
  } catch {
    return false;
  }
}
