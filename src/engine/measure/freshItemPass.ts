// Sight-reading and By ear measured like scales (docs/SPEC-SIGHT-READING-LADDER.md §1.2, §3.3, §9; owner 2026-12-12:
// "reading and by-ear are measured LIKE SCALES"). Pure.
//
//   • The item is the reading (or by-ear) step in a key: the item id a take is stored under (family · kind · key · hands
//     · option). Ids never change; the content of each take is new (the salt, storage/freshCall.ts).
//   • The item passes by the frozen scale rule (`itemPass`, through progressSources `stageAPasses`), at the item's own
//     target tempo: the at-tempo stage (stage c). Untimed and slower takes (stages a and b) never reach the target, so
//     they are the road and never the gate.
//   • Only a MEASURING take counts toward the pass: a take on new content — a salted take met at sight / heard fresh
//     (`takeLog[].fc` set, ladder.ts), or the item's first take on the fresh channel (`channels[ch].t0`). A take on
//     content met before (Listen, Show me, a demo, a reload after the verdict: the `page-known` / `ear-known` channel) is
//     practice; so is a by-ear take that used more hearings than its stage allows (practice/hearings.ts).
//   • The key coverage (K_R(L) for reading, K_E(L) for melody / harmony by ear, K_T(L) for transposition) is the one gate
//     every key-based sub-area has (practice/keyState.ts keyGatedReady); nothing here.
//
// READING_PASS and the per-pattern first-contact attempts (measure/readingRank.ts) stop gating: they stay for the "new
// music read" stat and the harness comparison. The promotion round is practice/freshRound.ts (2–3 sampled keys).

import type { ItemState } from '../drills/types';
import { overHearings } from '../practice/hearings';

const FRESH_CHANNELS = ['page-sight', 'ear-fresh'] as const;

/** The times (ms) of the item's measuring takes: salted takes on the fresh channel within the hearings allowance, and the
 *  item's first take on a fresh channel. */
export function measuringTimes(st: ItemState, allowance: number | null = null): Set<number> {
  const out = new Set<number>();
  for (const x of st.takeLog ?? []) {
    if (x.fc === undefined || overHearings(x.h, allowance)) continue;
    const t = Date.parse(x.at);
    if (Number.isFinite(t)) out.add(t);
  }
  for (const ch of FRESH_CHANNELS) {
    const t0 = st.channels?.[ch]?.t0;
    const t = t0 ? Date.parse(t0) : NaN;
    // (the first fresh take before the salt existed; a later take at the same instant is that one)
    if (Number.isFinite(t) && !(st.takeLog ?? []).some((x) => Date.parse(x.at) === t && overHearings(x.h, allowance))) out.add(t);
  }
  return out;
}

/** The item as the pass rule reads it: its pass log kept to the measuring takes (a take on known content, or over the
 *  hearings allowance, is practice). The cold record and every other field stay as stored. */
export function measuringItem(st: ItemState, allowance: number | null = null): ItemState {
  if (!st.passLog?.length) return st;
  const ok = measuringTimes(st, allowance);
  const passLog = st.passLog.filter((e) => ok.has(Date.parse(e.at)));
  return passLog.length === st.passLog.length ? st : { ...st, passLog };
}

/** One measuring take: when, clean or not, its tempo (the round's evidence, SPEC-SIGHT-READING-LADDER §3.4). */
export interface MeasuringTake {
  at: string;
  clean: boolean;
  bpm: number;
  /** Its salt (a promotion round take carries `rd<tier>-…`, practice/freshRound.ts). */
  sd?: string;
}

/** The item's measuring takes with their verdict and tempo: the salted fresh takes (`fc` / `fb`) within the hearings
 *  allowance, and the item's first fresh-channel take (`c0` / `b0`) when no salted take stands for it. */
export function measuringTakes(st: ItemState, allowance: number | null = null): MeasuringTake[] {
  const out: MeasuringTake[] = [];
  const seen = new Set<number>();
  for (const x of st.takeLog ?? []) {
    const t = Date.parse(x.at);
    if (!Number.isFinite(t)) continue;
    if (x.fc === undefined || overHearings(x.h, allowance)) {
      if (overHearings(x.h, allowance)) seen.add(t);
      continue;
    }
    seen.add(t);
    out.push({ at: x.at, clean: x.fc === 1, bpm: x.fb ?? 0, ...(x.sd ? { sd: x.sd } : {}) });
  }
  for (const ch of FRESH_CHANNELS) {
    const c = st.channels?.[ch];
    const t = c?.t0 ? Date.parse(c.t0) : NaN;
    if (c?.t0 && Number.isFinite(t) && !seen.has(t)) out.push({ at: c.t0, clean: !!c.c0, bpm: c.b0 ?? 0 });
  }
  return out.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
}
