// The stops in a row on each passage (docs/SPEC-STOPPED-TAKES.md rule 4), kept on the device so that a reload in the middle of
// a run keeps them. A handful of small records: one passage's leaves with the take that counted it, with a take played to its
// end, or after a session gap (engine/takes/stopped.ts liveTally).

import { liveTally, type StopTally } from '../engine/takes/stopped';

const KEY = 'toneturn.stopCounts.v1';
/** At most this many passages (the oldest go first). */
const MAX = 40;
/** Without a store (private mode, tests) the counts live for the page. */
let mem: Record<string, StopTally> = {};

function read(now: number): Record<string, StopTally> {
  let raw: unknown = mem;
  try {
    const s = typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null;
    if (s) raw = JSON.parse(s);
  } catch {
    /* the page's own copy */
  }
  const out: Record<string, StopTally> = {};
  for (const [k, v] of Object.entries((raw && typeof raw === 'object' ? raw : {}) as Record<string, StopTally>)) if (v && [v.n, v.err, v.of, v.at].every((x) => typeof x === 'number' && Number.isFinite(x)) && liveTally(v, now)) out[k] = v;
  return out;
}
export const stopTally = (passage: string, now = Date.now()): StopTally | null => read(now)[passage] ?? null;
/** Keep a passage's count (null: it is over). */
export function setStopTally(passage: string, t: StopTally | null, now = Date.now()): void {
  const all = read(now);
  if (!t && !all[passage]) return;
  if (t) all[passage] = t;
  else delete all[passage];
  mem = Object.fromEntries(Object.entries(all).sort((a, b) => b[1].at - a[1].at).slice(0, MAX));
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(KEY, JSON.stringify(mem));
  } catch {
    /* storage full / private mode: the count still holds for this page */
  }
}
